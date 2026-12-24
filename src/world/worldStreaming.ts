import * as THREE from 'three';
import { getActiveNpcsInRegion, syncAllNpcSchedules } from './npcRegistry';
import {
  evaluateRegionAccess,
  getRegionDefinition,
  getTransitionPoint,
} from './worldRegistry';
import type {
  GlobalWorldState,
  NpcPersistentState,
  RegionDefinition,
  RegionId,
  RegionState,
  RegionTransitionPoint,
  TransitionPointId,
} from './types';

export interface RegionRuntimeInstance {
  readonly regionId: RegionId;
  readonly rootGroup: THREE.Group;
  readonly activeNpcIds: readonly string[];
  captureRuntimeSnapshot?: () => Record<string, number | boolean | string>;
  onSyncNpcs?: (npcs: readonly NpcPersistentState[]) => void;
  dispose?: () => void;
}

export interface RegionLoadContext {
  readonly regionId: RegionId;
  readonly definition: RegionDefinition;
  readonly regionState: RegionState;
  readonly world: GlobalWorldState;
  readonly activeNpcs: readonly NpcPersistentState[];
  readonly signal: AbortSignal;
}

export type RegionFactory = (ctx: RegionLoadContext) => Promise<RegionRuntimeInstance>;

export interface DisposalStats {
  geometriesDisposed: number;
  materialsDisposed: number;
  texturesDisposed: number;
}

/**
 * Recursively disposes GPU geometries, materials, and non-shared textures owned by a region root.
 * Any resource tagged `userData.sharedResource === true` (e.g. from sharedTextureCache) is preserved.
 */
export function disposeRegionObject3D(root: THREE.Object3D): DisposalStats {
  const seenGeo = new Set<THREE.BufferGeometry>();
  const seenMat = new Set<THREE.Material>();
  const seenTex = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !mesh.geometry.userData?.sharedResource) {
      seenGeo.add(mesh.geometry);
    }
    const mats = Array.isArray(mesh.material)
      ? mesh.material
      : mesh.material
        ? [mesh.material]
        : [];
    for (let i = 0; i < mats.length; i++) {
      const mat = mats[i];
      if (!mat || mat.userData?.sharedResource) continue;
      seenMat.add(mat);
      const record = mat as unknown as Record<string, unknown>;
      for (const key of Object.keys(record)) {
        const val = record[key];
        if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
          const tex = val as THREE.Texture;
          if (!tex.userData?.sharedResource) {
            seenTex.add(tex);
          }
        }
      }
    }
  });

  for (const geo of seenGeo) geo.dispose();
  for (const tex of seenTex) tex.dispose();
  for (const mat of seenMat) mat.dispose();
  root.clear();

  return {
    geometriesDisposed: seenGeo.size,
    materialsDisposed: seenMat.size,
    texturesDisposed: seenTex.size,
  };
}

export interface StreamTransitionResult {
  ok: boolean;
  world: GlobalWorldState;
  activeRegionId: RegionId | null;
  status:
    | 'loaded'
    | 'already_active'
    | 'cancelled'
    | 'access_denied'
    | 'missing_factory'
    | 'load_error';
  error?: string;
  disposalStats?: DisposalStats;
}

export interface StreamingDiagnostics {
  activeRegionId: RegionId | null;
  mountedRootCount: number;
  loadCountByRegion: Partial<Record<RegionId, number>>;
  totalDisposedGeometries: number;
  totalDisposedMaterials: number;
  inFlightRegionId: RegionId | null;
}

/**
 * Finds the nearest triggered RegionTransitionPoint for the player's current position inside `regionId`.
 * Zero heap allocations per call.
 */
export function findTriggeredTransitionPoint(
  regionId: RegionId,
  playerX: number,
  playerZ: number
): RegionTransitionPoint | null {
  const def = getRegionDefinition(regionId);
  let best: RegionTransitionPoint | null = null;
  let bestDistSq = Infinity;
  for (let i = 0; i < def.transitions.length; i++) {
    const tp = def.transitions[i];
    const dx = playerX - tp.position.x;
    const dz = playerZ - tp.position.z;
    const dSq = dx * dx + dz * dz;
    const rSq = tp.triggerRadius * tp.triggerRadius;
    if (dSq <= rSq && dSq < bestDistSq) {
      bestDistSq = dSq;
      best = tp;
    }
  }
  return best;
}

/**
 * Asynchronous single-active-region World Streaming Controller:
 * - Never loads all 8 regions' geometry simultaneously;
 * - Guards against duplicate/re-entrant loads and supports AbortController cancellation;
 * - Preserves RegionState snapshots on unload & restores them on re-entry;
 * - Keeps all 27 NPCs synchronized seamlessly across region transitions;
 * - Disposes inactive GPU resources cleanly and prevents duplicate objects on re-entry.
 */
export class WorldStreamingController {
  private readonly mountContainer: THREE.Group;
  private readonly factories = new Map<RegionId, RegionFactory>();
  private activeInstance: RegionRuntimeInstance | null = null;
  private activeLoadController: AbortController | null = null;
  private inFlightRegionId: RegionId | null = null;
  private inFlightPromise: Promise<StreamTransitionResult> | null = null;
  private loadSequence = 0;
  private readonly loadCounts: Partial<Record<RegionId, number>> = {};
  private totalDisposedGeometries = 0;
  private totalDisposedMaterials = 0;

  constructor(parentScene?: THREE.Object3D) {
    this.mountContainer = new THREE.Group();
    this.mountContainer.name = 'WorldStreamingMountContainer';
    if (parentScene) {
      parentScene.add(this.mountContainer);
    }
  }

  getMountContainer(): THREE.Group {
    return this.mountContainer;
  }

  getActiveRegionId(): RegionId | null {
    return this.activeInstance?.regionId ?? null;
  }

  getActiveInstance(): RegionRuntimeInstance | null {
    return this.activeInstance;
  }

  registerRegionFactory(regionId: RegionId, factory: RegionFactory): void {
    this.factories.set(regionId, factory);
  }

  hasRegionFactory(regionId: RegionId): boolean {
    return this.factories.has(regionId);
  }

  /**
   * Attaches an already-constructed live region scene (such as Quiet Meadow in SilentFarmScene)
   * without duplicating objects or rebuilding its geometry.
   */
  adoptMountedRegion(instance: RegionRuntimeInstance): void {
    if (this.activeInstance && this.activeInstance.regionId === instance.regionId) {
      return;
    }
    if (this.activeInstance) {
      this.unloadActiveInstance();
    }
    this.purgeDuplicateRoots(instance.regionId);
    instance.rootGroup.userData.streamedRegionId = instance.regionId;
    if (!instance.rootGroup.parent) {
      this.mountContainer.add(instance.rootGroup);
    }
    this.activeInstance = instance;
    this.loadCounts[instance.regionId] = (this.loadCounts[instance.regionId] ?? 0) + 1;
  }

  cancelPendingLoad(): void {
    if (this.activeLoadController) {
      this.activeLoadController.abort();
      this.activeLoadController = null;
      this.inFlightRegionId = null;
      this.inFlightPromise = null;
    }
  }

  private purgeDuplicateRoots(regionId: RegionId): void {
    for (let i = this.mountContainer.children.length - 1; i >= 0; i--) {
      const child = this.mountContainer.children[i];
      if (child.userData?.streamedRegionId === regionId) {
        this.mountContainer.remove(child);
        const stats = disposeRegionObject3D(child);
        this.totalDisposedGeometries += stats.geometriesDisposed;
        this.totalDisposedMaterials += stats.materialsDisposed;
      }
    }
  }

  private unloadActiveInstance(world?: GlobalWorldState): {
    world: GlobalWorldState | undefined;
    disposalStats?: DisposalStats;
  } {
    if (!this.activeInstance) return { world };
    const prev = this.activeInstance;
    let nextWorld = world;

    if (nextWorld) {
      const snapshot = prev.captureRuntimeSnapshot?.() ?? {};
      const prevRegionState = nextWorld.regions[prev.regionId];
      if (prevRegionState) {
        nextWorld = {
          ...nextWorld,
          regions: {
            ...nextWorld.regions,
            [prev.regionId]: {
              ...prevRegionState,
              runtimeSnapshot: {
                ...prevRegionState.runtimeSnapshot,
                ...snapshot,
              },
            },
          },
        };
      }
    }

    if (prev.rootGroup.parent === this.mountContainer) {
      this.mountContainer.remove(prev.rootGroup);
    }
    prev.dispose?.();
    const disposalStats = disposeRegionObject3D(prev.rootGroup);
    this.totalDisposedGeometries += disposalStats.geometriesDisposed;
    this.totalDisposedMaterials += disposalStats.materialsDisposed;
    this.activeInstance = null;

    return { world: nextWorld, disposalStats };
  }

  /**
   * Streams into `targetRegionId` asynchronously with duplicate-load protection,
   * cancellation support, state preservation, NPC continuity, and safe rollback on failure.
   */
  async loadRegion(
    targetRegionId: RegionId,
    world: GlobalWorldState,
    arrival?: { position: { x: number; y: number; z: number }; yaw: number }
  ): Promise<StreamTransitionResult> {
    // 1. Duplicate guard: already mounted & active
    if (this.activeInstance?.regionId === targetRegionId && !this.inFlightRegionId) {
      const synced = syncAllNpcSchedules({
        ...world,
        currentRegion: targetRegionId,
        playerPosition: arrival ? { ...arrival.position } : world.playerPosition,
        playerYaw: arrival ? arrival.yaw : world.playerYaw,
      });
      this.activeInstance.onSyncNpcs?.(getActiveNpcsInRegion(synced, targetRegionId));
      return {
        ok: true,
        world: synced,
        activeRegionId: targetRegionId,
        status: 'already_active',
      };
    }

    // 2. Coalesce concurrent requests for the exact same in-flight region
    if (this.inFlightRegionId === targetRegionId && this.inFlightPromise) {
      return this.inFlightPromise;
    }

    // 3. Cancel any different in-flight region load cleanly
    if (this.activeLoadController) {
      this.activeLoadController.abort();
    }

    const factory = this.factories.get(targetRegionId);
    if (!factory) {
      return {
        ok: false,
        world,
        activeRegionId: this.activeInstance?.regionId ?? null,
        status: 'missing_factory',
        error: `No RegionFactory registered for ${targetRegionId}`,
      };
    }

    const seq = ++this.loadSequence;
    const controller = new AbortController();
    this.activeLoadController = controller;
    this.inFlightRegionId = targetRegionId;

    const promise = (async (): Promise<StreamTransitionResult> => {
      try {
        const def = getRegionDefinition(targetRegionId);
        // Update NPC schedules before building destination region so active NPCs are placed accurately
        const preWorld = syncAllNpcSchedules({
          ...world,
          currentRegion: targetRegionId,
          playerPosition: arrival ? { ...arrival.position } : world.playerPosition,
          playerYaw: arrival ? arrival.yaw : world.playerYaw,
        });
        const activeNpcs = getActiveNpcsInRegion(preWorld, targetRegionId);

        const built = await factory({
          regionId: targetRegionId,
          definition: def,
          regionState: preWorld.regions[targetRegionId],
          world: preWorld,
          activeNpcs,
          signal: controller.signal,
        });

        // If cancelled or superseded by a newer transition while awaiting async load -> dispose immediately!
        if (controller.signal.aborted || seq !== this.loadSequence) {
          built.dispose?.();
          const stats = disposeRegionObject3D(built.rootGroup);
          this.totalDisposedGeometries += stats.geometriesDisposed;
          this.totalDisposedMaterials += stats.materialsDisposed;
          return {
            ok: false,
            world,
            activeRegionId: this.activeInstance?.regionId ?? null,
            status: 'cancelled',
          };
        }

        // Save outgoing region runtime snapshot & dispose inactive GPU resources
        const unloaded = this.unloadActiveInstance(preWorld);
        let nextWorld = unloaded.world ?? preWorld;

        // Guarantee zero duplicate root groups for this region inside mountContainer
        this.purgeDuplicateRoots(targetRegionId);

        built.rootGroup.userData.streamedRegionId = targetRegionId;
        this.mountContainer.add(built.rootGroup);
        this.activeInstance = built;
        this.loadCounts[targetRegionId] = (this.loadCounts[targetRegionId] ?? 0) + 1;

        const targetState = nextWorld.regions[targetRegionId];
        nextWorld = {
          ...nextWorld,
          currentRegion: targetRegionId,
          regions: {
            ...nextWorld.regions,
            [targetRegionId]: {
              ...targetState,
              unlocked: true,
              visited: true,
              visitCount: targetState.visitCount + 1,
              lastVisitedDay: nextWorld.time.day,
            },
          },
        };

        built.onSyncNpcs?.(getActiveNpcsInRegion(nextWorld, targetRegionId));

        return {
          ok: true,
          world: nextWorld,
          activeRegionId: targetRegionId,
          status: 'loaded',
          disposalStats: unloaded.disposalStats,
        };
      } catch (err) {
        // Error rollback: previous active region stays intact and world state is unchanged
        return {
          ok: false,
          world,
          activeRegionId: this.activeInstance?.regionId ?? null,
          status: controller.signal.aborted ? 'cancelled' : 'load_error',
          error: err instanceof Error ? err.message : String(err),
        };
      } finally {
        if (this.activeLoadController === controller) {
          this.activeLoadController = null;
          this.inFlightRegionId = null;
          this.inFlightPromise = null;
        }
      }
    })();

    this.inFlightPromise = promise;
    return promise;
  }

  /**
   * Executes a validated transition through a canonical `TransitionPointId`
   * (checks access conditions, resolves destination spawn coordinates & yaw, and streams destination region).
   */
  async transitionThroughGate(
    transitionId: TransitionPointId,
    world: GlobalWorldState,
    extra?: { artifacts?: readonly string[]; carryingEmber?: boolean }
  ): Promise<StreamTransitionResult> {
    const tp = getTransitionPoint(transitionId);
    if (!tp) {
      return {
        ok: false,
        world,
        activeRegionId: this.activeInstance?.regionId ?? null,
        status: 'load_error',
        error: `Unknown transition point: ${transitionId}`,
      };
    }

    const access = evaluateRegionAccess(tp.accessCondition, world, extra);
    if (!access.allowed) {
      return {
        ok: false,
        world,
        activeRegionId: this.activeInstance?.regionId ?? null,
        status: 'access_denied',
        error: access.reasonRu ?? access.reasonEn ?? 'Region access denied',
      };
    }

    const destGate = getTransitionPoint(tp.targetTransitionId);
    const arrival = destGate
      ? {
          position: { ...destGate.position },
          yaw: destGate.arrivalYaw,
        }
      : undefined;

    return this.loadRegion(tp.toRegion, world, arrival);
  }

  getDiagnostics(): StreamingDiagnostics {
    return {
      activeRegionId: this.activeInstance?.regionId ?? null,
      mountedRootCount: this.mountContainer.children.length,
      loadCountByRegion: { ...this.loadCounts },
      totalDisposedGeometries: this.totalDisposedGeometries,
      totalDisposedMaterials: this.totalDisposedMaterials,
      inFlightRegionId: this.inFlightRegionId,
    };
  }

  dispose(): void {
    this.cancelPendingLoad();
    this.unloadActiveInstance();
    this.mountContainer.clear();
  }
}
