import type { ArtifactId, GameSimulationState, SaveProgress } from '../game/types';
import { SaveManager, type StorageLike, type SlotLoadResult } from '../save/saveManager';
import type { SaveSlotId, SaveSlotSummary } from '../save/saveSchema';
import {
  advanceWorldClock,
  createInitialGlobalWorldState,
  recordWorldDecision,
  syncWorldStateFromLegacySim,
} from './globalWorldState';
import { syncAllNpcSchedules } from './npcRegistry';
import { applyRelationshipChange } from './relationshipEngine';
import { completeWorldEvent, refreshAvailableEvents, startWorldEvent } from './eventEngine';
import {
  combineMysteryEvidence,
  discoverMysteryEvidence,
  ensureMysteryState,
  type MysteryProgressState,
} from './mysteryEngine';
import type {
  GlobalWorldState,
  RegionId,
  RelationshipChangeEvent,
  WorldConsequenceId,
  WorldDecisionId,
  WorldEventId,
} from './types';

export * from './types';
export * from './worldRegistry';
export * from './seasonEngine';
export * from './rootMemoryEngine';
export * from './globalWorldState';
export * from './npcRegistry';
export * from './relationshipEngine';
export * from './eventEngine';
export * from './mysteryEngine';
export * from './livingMomentsEngine';
export * from './verticalSlicesEngine';
export * from './worldStreaming';

/**
 * High-level runtime coordinator integrating GlobalWorldState, SaveManager v2,
 * NPC schedules, 5-axis relationships, Root Memory, seasons, and Events with the live game.
 */
export class WorldRuntimeSession {
  private readonly saveManager: SaveManager;
  private activeSlotId: SaveSlotId;
  private world: GlobalWorldState;
  private loadedFromSlot: boolean;

  constructor(storage?: StorageLike, initialSlotId?: SaveSlotId) {
    this.saveManager = new SaveManager(storage);
    const meta = this.saveManager.loadMeta();
    this.activeSlotId = initialSlotId ?? meta.data.activeSlotId ?? 'slot_1';
    const loadedSlot = this.saveManager.loadSlot(this.activeSlotId);
    this.loadedFromSlot = Boolean(loadedSlot.data);
    this.world = loadedSlot.data
      ? syncAllNpcSchedules({
          ...loadedSlot.data.world,
          mystery: ensureMysteryState(loadedSlot.data.world.mystery),
        })
      : syncAllNpcSchedules(createInitialGlobalWorldState());
  }

  getMysteryState(): MysteryProgressState {
    return ensureMysteryState(this.world.mystery);
  }

  discoverEvidence(evidenceId: string, sourceTag: string): { world: GlobalWorldState; newlyDiscovered: boolean } {
    const res = discoverMysteryEvidence(this.world, evidenceId, sourceTag);
    this.world = res.world;
    return res;
  }

  combineEvidence(clueA: string, clueB: string) {
    const res = combineMysteryEvidence(this.world, clueA, clueB);
    this.world = res.world;
    return res;
  }

  hasLoadedSlot(): boolean {
    return this.loadedFromSlot;
  }

  resetForNewRun(freshSim?: GameSimulationState): GlobalWorldState {
    // Stage 13G critical fix: erase old Save v2 slot & backup so reload cannot resurrect old progress
    this.saveManager.deleteSlot(this.activeSlotId);
    this.loadedFromSlot = false;
    this.world = syncAllNpcSchedules(createInitialGlobalWorldState());
    if (freshSim) {
      this.saveCurrentSlot(freshSim);
    }
    return this.world;
  }

  getWorldState(): GlobalWorldState {
    return this.world;
  }

  getActiveSlotId(): SaveSlotId {
    return this.activeSlotId;
  }

  getSaveManager(): SaveManager {
    return this.saveManager;
  }

  syncFromLegacySim(sim: GameSimulationState): GlobalWorldState {
    let next = syncWorldStateFromLegacySim(this.world, sim);
    next = syncAllNpcSchedules(next);
    next = refreshAvailableEvents(next, sim.unlockedArtifacts);
    this.world = next;
    return this.world;
  }

  advanceTime(deltaMinutes: number, legacySim?: GameSimulationState | null): GlobalWorldState {
    let next = advanceWorldClock(this.world, deltaMinutes, legacySim);
    next = syncAllNpcSchedules(next);
    next = refreshAvailableEvents(next, legacySim?.unlockedArtifacts ?? []);
    this.world = next;
    return this.world;
  }

  applyDecision(
    decisionId: WorldDecisionId,
    choiceValue: string,
    consequences: readonly WorldConsequenceId[] = [],
    regionMod?: { regionId: RegionId; modificationId: string },
    legacySim?: GameSimulationState | null
  ): GlobalWorldState {
    this.world = recordWorldDecision(
      this.world,
      decisionId,
      choiceValue,
      consequences,
      regionMod,
      legacySim
    );
    this.world = refreshAvailableEvents(this.world, legacySim?.unlockedArtifacts ?? []);
    return this.world;
  }

  changeRelationship(event: RelationshipChangeEvent, artifacts: readonly ArtifactId[] = []): GlobalWorldState {
    const res = applyRelationshipChange(this.world, event);
    this.world = refreshAvailableEvents(res.world, artifacts);
    return this.world;
  }

  triggerAndCompleteEvent(eventId: WorldEventId, artifacts: readonly ArtifactId[] = []): GlobalWorldState {
    let next = startWorldEvent(this.world, eventId);
    next = completeWorldEvent(next, eventId);
    next = refreshAvailableEvents(next, artifacts);
    this.world = next;
    return this.world;
  }

  replaceWorldState(nextWorld: GlobalWorldState): void {
    this.world = nextWorld;
  }

  saveCurrentSlot(legacyRun: GameSimulationState, label?: string): boolean {
    const synced = this.syncFromLegacySim(legacyRun);
    const ok = this.saveManager.saveSlot(this.activeSlotId, synced, legacyRun, label).ok;
    if (ok) this.loadedFromSlot = true;
    return ok;
  }

  saveMetaProgress(progress: SaveProgress): boolean {
    const meta = this.saveManager.loadMeta();
    return this.saveManager.saveMeta({
      ...meta.data,
      activeSlotId: this.activeSlotId,
      progress,
    }).ok;
  }

  switchSlot(slotId: SaveSlotId): SlotLoadResult {
    this.activeSlotId = slotId;
    const loaded = this.saveManager.loadSlot(slotId);
    this.loadedFromSlot = Boolean(loaded.data);
    this.world = loaded.data
      ? syncAllNpcSchedules(loaded.data.world)
      : syncAllNpcSchedules(createInitialGlobalWorldState());
    return loaded;
  }

  listSlots(): Array<{ slotId: SaveSlotId; summary: SaveSlotSummary | null }> {
    return this.saveManager.listSlots().map((s) => ({ slotId: s.slotId, summary: s.summary }));
  }
}
