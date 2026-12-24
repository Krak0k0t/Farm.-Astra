import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  ACTIVE_RUN_STORAGE_KEY,
  SAVE_STORAGE_KEY,
  computeDread,
  createStateForChapter,
  resolveEnding,
} from '../game/gameLogic';
import { createCampaignState } from '../game/expansions';
import type { StorageLike } from '../save/saveManager';
import {
  NPC_IDS,
  REGION_IDS,
  WorldRuntimeSession,
  WorldStreamingController,
  getEffectiveDreadForRenderer,
  type RegionLoadContext,
  type RegionRuntimeInstance,
} from './index';

function makeMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

function makeSimpleFactory() {
  return async (ctx: RegionLoadContext): Promise<RegionRuntimeInstance> => {
    const rootGroup = new THREE.Group();
    rootGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()));
    return {
      regionId: ctx.regionId,
      rootGroup,
      activeNpcIds: ctx.activeNpcs.map((n) => n.npcId),
      captureRuntimeSnapshot: () => ({ visitedAtDay: ctx.world.time.day }),
    };
  };
}

test('End-to-end Task 03 integration: v1 migration -> live world state -> streaming -> relationships -> events -> multi-slot reload -> legacy endings preserved', async () => {
  const storage = makeMemoryStorage();

  // Seed a realistic pre-Task03 v1 save
  const v1Run = {
    ...createStateForChapter('ch_5', 'classic', 'Garr', ['pink_seedling', 'aunt_ro_tape', 'seventh_feather']),
    day: 14,
    warmth: 12,
    purity: 8,
    sweaterRows: 20,
    scaredChickens: false,
    blinkedPondDay14: true,
  };
  storage.setItem(
    SAVE_STORAGE_KEY,
    JSON.stringify({
      unlockedChapters: ['ch_1', 'ch_2', 'ch_3', 'ch_4', 'ch_5'],
      completedChapters: ['ch_1', 'ch_2', 'ch_3', 'ch_4'],
      artifacts: ['pink_seedling', 'aunt_ro_tape', 'seventh_feather'],
      bestEnding: 'harvest',
    })
  );
  storage.setItem(ACTIVE_RUN_STORAGE_KEY, JSON.stringify(v1Run));

  // 1. Hydrate WorldRuntimeSession (auto-migrates v1 -> v2 slot_1)
  const session = new WorldRuntimeSession(storage);
  assert.equal(session.getActiveSlotId(), 'slot_1');
  assert.equal(Object.keys(session.getWorldState().regions).length, REGION_IDS.length);
  assert.equal(Object.keys(session.getWorldState().npcs).length, NPC_IDS.length);
  assert.equal(session.getWorldState().time.day, 14);

  // Legacy ending resolution & computeDread remain 100% intact
  assert.equal(resolveEnding(v1Run), 'seventh');
  assert.equal(
    getEffectiveDreadForRenderer(v1Run, session.getWorldState().rootMemory),
    computeDread(v1Run)
  );

  // 2. Build relationships, trigger & complete story event, and record decision
  session.changeRelationship({
    npcId: 'mila',
    reason: 'shared_truth_2016',
    delta: { trust: 40, warmth: 30, secret: 45 },
    day: 14,
  });
  session.applyDecision(
    'mila_mask_fate',
    'unmasked',
    ['mila_unmasked'],
    { regionId: 'R01_QUIET_MEADOW', modificationId: 'mila_living_face' },
    v1Run
  );

  // 3. Stream from Quiet Meadow -> Old Village -> Northern Lands (Act 3)
  const streamer = new WorldStreamingController();
  streamer.registerRegionFactory('R01_QUIET_MEADOW', makeSimpleFactory());
  streamer.registerRegionFactory('R02_OLD_VILLAGE', makeSimpleFactory());
  streamer.registerRegionFactory('R07_NORTHERN_LANDS', makeSimpleFactory());

  const mountedMeadow = await streamer.loadRegion('R01_QUIET_MEADOW', session.getWorldState());
  assert.equal(mountedMeadow.ok, true);
  session.replaceWorldState(mountedMeadow.world);

  const movedVillage = await streamer.transitionThroughGate('tp_meadow_to_village', session.getWorldState());
  assert.equal(movedVillage.ok, true);
  assert.equal(movedVillage.activeRegionId, 'R02_OLD_VILLAGE');
  session.replaceWorldState(movedVillage.world);

  // Save slot_1 and verify independent slot_2 winter_frost run does not collide
  assert.equal(session.saveCurrentSlot(v1Run, 'Main Valley Save'), true);

  session.switchSlot('slot_2');
  const winterRun = createCampaignState('winter_frost', 'classic', ['cellar_key', 'knitted_sweater']);
  session.syncFromLegacySim(winterRun);
  assert.equal(session.getWorldState().time.season, 'winter');
  assert.equal(session.saveCurrentSlot(winterRun, 'Winter Frost Slot'), true);

  // 4. Reload fresh session instance from storage and verify slot_1 persisted every detail
  const reloadedSession = new WorldRuntimeSession(storage);
  const slot1 = reloadedSession.switchSlot('slot_1');
  assert.equal(slot1.status, 'ok');
  assert.equal(slot1.data?.world.currentRegion, 'R02_OLD_VILLAGE');
  assert.equal(slot1.data?.world.decisions.mila_mask_fate, 'unmasked');
  assert.ok(slot1.data?.world.relationships.mila.unlockedMilestones.includes('mila_ready_to_unmask'));
  assert.equal(slot1.data?.world.regions.R01_QUIET_MEADOW.runtimeSnapshot.visitedAtDay, 14);
  assert.equal(slot1.data?.legacyRun.day, 14);

  const slot2 = reloadedSession.switchSlot('slot_2');
  assert.equal(slot2.status, 'ok');
  assert.equal(slot2.data?.world.time.season, 'winter');
  assert.equal(slot2.data?.world.decisions.mila_mask_fate, undefined);

  streamer.dispose();
});

test('Save v2 tracks loaded slot state and preserves exact R01 player position & yaw across reload, resetting on new run', () => {
  const storage = makeMemoryStorage();
  const fresh = new WorldRuntimeSession(storage);
  assert.equal(fresh.hasLoadedSlot(), false);

  const simDay1 = createStateForChapter('ch_1', 'classic');
  fresh.replaceWorldState({
    ...fresh.getWorldState(),
    currentRegion: 'R01_QUIET_MEADOW',
    playerPosition: { x: 14.5, y: 0.2, z: -11.75 },
    playerYaw: 1.35,
  });
  assert.equal(fresh.saveCurrentSlot(simDay1, 'R01 Exact Position'), true);
  assert.equal(fresh.hasLoadedSlot(), true);

  const reloaded = new WorldRuntimeSession(storage);
  assert.equal(reloaded.hasLoadedSlot(), true);
  assert.equal(reloaded.getWorldState().currentRegion, 'R01_QUIET_MEADOW');
  assert.deepEqual(reloaded.getWorldState().playerPosition, { x: 14.5, y: 0.2, z: -11.75 });
  assert.equal(reloaded.getWorldState().playerYaw, 1.35);

  const resetWorld = reloaded.resetForNewRun();
  assert.equal(reloaded.hasLoadedSlot(), false);
  assert.equal(resetWorld.currentRegion, 'R01_QUIET_MEADOW');
  assert.deepEqual(resetWorld.playerPosition, { x: 0, y: 0, z: 2.0 });
});
