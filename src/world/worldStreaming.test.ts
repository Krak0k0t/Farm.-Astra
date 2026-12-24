import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createInitialGlobalWorldState } from './globalWorldState';
import {
  WorldStreamingController,
  findTriggeredTransitionPoint,
  type RegionLoadContext,
  type RegionRuntimeInstance,
} from './worldStreaming';
import type { RegionId } from './types';

function makeMockRegionFactory(options?: {
  delayMs?: number;
  shouldFail?: boolean;
  sharedTex?: THREE.Texture;
  onBuild?: (ctx: RegionLoadContext) => void;
}) {
  return async (ctx: RegionLoadContext): Promise<RegionRuntimeInstance> => {
    options?.onBuild?.(ctx);
    if (options?.delayMs) {
      await new Promise((resolve) => setTimeout(resolve, options.delayMs));
    }
    if (options?.shouldFail) {
      throw new Error(`Simulated load failure for ${ctx.regionId}`);
    }
    const rootGroup = new THREE.Group();
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x88aa77,
      map: options?.sharedTex ?? null,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = `region_mesh_${ctx.regionId}`;
    rootGroup.add(mesh);

    let localCounter = Number(ctx.regionState.runtimeSnapshot.visitToken ?? 0) + 1;
    return {
      regionId: ctx.regionId,
      rootGroup,
      activeNpcIds: ctx.activeNpcs.map((n) => n.npcId),
      captureRuntimeSnapshot: () => ({ visitToken: localCounter }),
    };
  };
}

test('WorldStreaming loads single active region, preserves state across unload/re-entry, prevents duplicates, and disposes GPU resources', async () => {
  const scene = new THREE.Scene();
  const sharedTex = new THREE.Texture();
  sharedTex.userData.sharedResource = true;
  let sharedTexDisposed = false;
  sharedTex.dispose = () => {
    sharedTexDisposed = true;
  };

  const streamer = new WorldStreamingController(scene);
  streamer.registerRegionFactory('R01_QUIET_MEADOW', makeMockRegionFactory({ sharedTex }));
  streamer.registerRegionFactory('R02_OLD_VILLAGE', makeMockRegionFactory({ sharedTex }));

  let world = createInitialGlobalWorldState();
  world.npcs.marfa_kovalchuk.memoryFlags.push('forged_first_nail');

  // 1. Initial load into Quiet Meadow
  const r1 = await streamer.loadRegion('R01_QUIET_MEADOW', world);
  assert.equal(r1.ok, true);
  assert.equal(r1.status, 'loaded');
  assert.equal(streamer.getDiagnostics().mountedRootCount, 1);
  world = r1.world;

  // 2. Duplicate load of active region returns already_active without duplicating meshes
  const r1Dup = await streamer.loadRegion('R01_QUIET_MEADOW', world);
  assert.equal(r1Dup.status, 'already_active');
  assert.equal(streamer.getDiagnostics().mountedRootCount, 1);

  // 3. Trigger seamless transition gate from Quiet Meadow -> Old Village
  const gate = findTriggeredTransitionPoint('R01_QUIET_MEADOW', -58, 8);
  assert.ok(gate);
  assert.equal(gate.id, 'tp_meadow_to_village');

  const r2 = await streamer.transitionThroughGate(gate.id, world);
  assert.equal(r2.ok, true);
  assert.equal(r2.activeRegionId, 'R02_OLD_VILLAGE');
  assert.equal(streamer.getDiagnostics().mountedRootCount, 1);
  assert.ok((r2.disposalStats?.geometriesDisposed ?? 0) >= 1, 'Inactive Quiet Meadow geometry disposed');
  assert.equal(sharedTexDisposed, false, 'Shared cached texture must NEVER be disposed on region unload');
  // Outgoing Quiet Meadow runtime snapshot was saved
  assert.equal(r2.world.regions.R01_QUIET_MEADOW.runtimeSnapshot.visitToken, 1);
  // NPC memory survived region switch intact
  assert.deepEqual(r2.world.npcs.marfa_kovalchuk.memoryFlags, ['forged_first_nail']);
  world = r2.world;

  // 4. Re-enter Quiet Meadow -> restores snapshot (visitToken increments to 2) with zero duplicate objects
  const r1Back = await streamer.transitionThroughGate('tp_village_to_meadow', world);
  assert.equal(r1Back.ok, true);
  assert.equal(r1Back.activeRegionId, 'R01_QUIET_MEADOW');
  assert.equal(streamer.getDiagnostics().mountedRootCount, 1);

  const r2Again = await streamer.transitionThroughGate('tp_meadow_to_village', r1Back.world);
  assert.equal(r2Again.world.regions.R01_QUIET_MEADOW.runtimeSnapshot.visitToken, 2);

  streamer.dispose();
  assert.equal(streamer.getDiagnostics().mountedRootCount, 0);
});

test('WorldStreaming enforces gate access conditions, handles load errors with clean rollback, and supports load cancellation', async () => {
  const streamer = new WorldStreamingController();
  streamer.registerRegionFactory('R01_QUIET_MEADOW', makeMockRegionFactory());
  streamer.registerRegionFactory('R03_GREAT_FOREST', makeMockRegionFactory({ delayMs: 40 }));
  streamer.registerRegionFactory('R04_LAKE_COUNTRY', makeMockRegionFactory({ shouldFail: true }));
  streamer.registerRegionFactory('R08_ROOT_GALLERY', makeMockRegionFactory());

  let world = createInitialGlobalWorldState();
  world = (await streamer.loadRegion('R01_QUIET_MEADOW', world)).world;

  // Access denied on winter pond descent during autumn
  const denied = await streamer.transitionThroughGate('tp_meadow_pond_to_gallery', world, { carryingEmber: false });
  assert.equal(denied.ok, false);
  assert.equal(denied.status, 'access_denied');
  assert.equal(streamer.getActiveRegionId(), 'R01_QUIET_MEADOW');

  // Error rollback on failing Lake Country factory preserves Quiet Meadow cleanly
  const failed = await streamer.transitionThroughGate('tp_meadow_to_lake', world);
  assert.equal(failed.ok, false);
  assert.equal(failed.status, 'load_error');
  assert.equal(streamer.getActiveRegionId(), 'R01_QUIET_MEADOW');
  assert.equal(streamer.getDiagnostics().mountedRootCount, 1);

  // Cancellation mid-flight aborts and disposes late-arriving region cleanly
  const pendingLoad = streamer.transitionThroughGate('tp_meadow_to_forest', world);
  streamer.cancelPendingLoad();
  const cancelledRes = await pendingLoad;
  assert.equal(cancelledRes.ok, false);
  assert.equal(cancelledRes.status, 'cancelled');
  assert.equal(streamer.getActiveRegionId(), 'R01_QUIET_MEADOW');
  assert.equal(streamer.getDiagnostics().mountedRootCount, 1);

  // Coalesced duplicate concurrent loads for the exact same target invoke factory only once
  let buildCalls = 0;
  streamer.registerRegionFactory('R05_OLD_HIGHWAY', makeMockRegionFactory({ delayMs: 25, onBuild: () => { buildCalls++; } }));
  const [c1, c2] = await Promise.all([
    streamer.loadRegion('R05_OLD_HIGHWAY', world),
    streamer.loadRegion('R05_OLD_HIGHWAY', world),
  ]);
  assert.equal(buildCalls, 1);
  assert.equal(c1.ok, true);
  assert.equal(c2.ok, true);
  assert.equal(streamer.getActiveRegionId(), 'R05_OLD_HIGHWAY');
  streamer.dispose();
});
