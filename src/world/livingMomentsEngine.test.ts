import test from 'node:test';
import assert from 'node:assert/strict';
import { createStateForChapter } from '../game/gameLogic';
import {
  applyFreeActivityWorldRipple,
  createInitialGlobalWorldState,
  evaluateNextLivingMoment,
  getCompetingTheoriesForEvidence,
  resolveLivingMomentChoice,
  WorldRuntimeSession,
} from './index';
import type { StorageLike } from '../save/saveManager';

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

test('Task 13G: resetForNewRun erases old Save v2 progress, persists clean Day-1 R01 state across reload, and keeps other slots intact', () => {
  const storage = makeMemoryStorage();
  const simDay9 = { ...createStateForChapter('ch_1', 'classic'), day: 9 };

  // Save rich progress in slot_1 and slot_2
  const slot2Sess = new WorldRuntimeSession(storage, 'slot_2');
  slot2Sess.discoverEvidence('ev_r02_11_cenotaphs', 'test_slot2');
  slot2Sess.saveCurrentSlot(simDay9);

  const sess1 = new WorldRuntimeSession(storage, 'slot_1');
  sess1.replaceWorldState({
    ...sess1.getWorldState(),
    currentRegion: 'R07_NORTHERN_LANDS',
    playerPosition: { x: 108, y: 52, z: -730 },
    act: 3,
  });
  sess1.discoverEvidence('ev_r01_mila_ribbon', 'r01_mila');
  sess1.discoverEvidence('ev_r04_25th_cup', 'npc_polina');
  sess1.combineEvidence('ev_r01_mila_ribbon', 'ev_r04_25th_cup');
  sess1.applyDecision('mila_mask_fate', 'unmasked', ['mila_unmasked']);
  sess1.changeRelationship({ npcId: 'mila', delta: { trust: 40, warmth: 30 }, reason: 'deep_bond', day: 9 });
  sess1.saveCurrentSlot(simDay9);

  // Trigger clean New Game reset on slot_1
  const freshSim = createStateForChapter('ch_1', 'classic');
  const resetWorld = sess1.resetForNewRun(freshSim);
  assert.equal(resetWorld.currentRegion, 'R01_QUIET_MEADOW');
  assert.equal(resetWorld.time.day, 1);
  assert.equal(resetWorld.act, 1);
  assert.deepEqual(resetWorld.decisions, {});
  assert.deepEqual(resetWorld.consequences, []);
  assert.deepEqual(resetWorld.mystery?.evidenceStates, {});
  assert.deepEqual(resetWorld.mystery?.unlockedSyntheses, []);

  // Reload in a brand-new session (simulating full browser page reload!) -> old state MUST NOT return
  const reloadedSess1 = new WorldRuntimeSession(storage, 'slot_1');
  const reloaded = reloadedSess1.getWorldState();
  assert.equal(reloaded.currentRegion, 'R01_QUIET_MEADOW');
  assert.equal(reloaded.playerPosition.x, 0);
  assert.equal(reloaded.playerPosition.z, 2.0);
  assert.equal(reloaded.time.day, 1);
  assert.equal(Object.keys(reloaded.mystery?.evidenceStates ?? {}).length, 0);
  assert.equal(reloaded.consequences.length, 0);
  assert.equal(reloaded.relationships.mila.trust, createInitialGlobalWorldState().relationships.mila.trust);

  // Slot 2 must remain completely untouched
  const reloadedSlot2 = new WorldRuntimeSession(storage, 'slot_2');
  assert.equal(reloadedSlot2.getWorldState().mystery?.evidenceStates.ev_r02_11_cenotaphs, 'discovered');
});

test('Task 13B–13E: Living Valley Moments fire cleanly once, respect intervene vs observe choices, and react to consequences & revisits', () => {
  let world = createInitialGlobalWorldState();

  // Opening beat 1: five shadows at the coop window on Day 1
  const m1 = evaluateNextLivingMoment(world);
  assert.equal(m1?.id, 'lm_day1_five_shadows');
  const r1 = resolveLivingMomentChoice(world, 'lm_day1_five_shadows', 'intervene');
  world = r1.world;
  assert.equal(world.mystery?.evidenceStates.ev_r01_five_in_window, 'discovered');

  // Opening beat 2: Mila's autonomous tea gesture
  const m2 = evaluateNextLivingMoment(world);
  assert.equal(m2?.id, 'lm_day1_mila_gesture');
  const r2 = resolveLivingMomentChoice(world, 'lm_day1_mila_gesture', 'observe');
  world = r2.world;
  assert.ok(world.relationships.mila.warmth > createInitialGlobalWorldState().relationships.mila.warmth);

  // No infinite spam once seen
  assert.equal(evaluateNextLivingMoment(world), null);

  // Consequence moment in R02 after belfry restored
  const r02World = {
    ...world,
    currentRegion: 'R02_OLD_VILLAGE' as const,
    consequences: ['belfry_rings_at_noon' as const],
  };
  const mBelfry = evaluateNextLivingMoment(r02World);
  assert.equal(mBelfry?.id, 'lm_r02_noon_belfry_echo');

  // Revisit R01 with new eyes after unlocking a synthesis
  const revisitWorld = {
    ...world,
    currentRegion: 'R01_QUIET_MEADOW' as const,
    mystery: {
      evidenceStates: { ev_syn_mila_mask_truth: 'linked' as const },
      discoveredVia: {},
      unlockedSyntheses: ['syn_2016_mila_mask'],
      playerHypotheses: [],
      activeStoryNodes: ['act1_quiet_cracks', 'act2_valley_layers'],
    },
  };
  const mRevisit = evaluateNextLivingMoment(revisitWorld);
  assert.equal(mRevisit?.id, 'lm_r01_revisit_new_eyes');
});

test('Task 13C & 13F: Competing theories exist for major clues & voluntary free activities ripple softly without gating', () => {
  const theories = getCompetingTheoriesForEvidence('ev_r01_five_in_window');
  assert.ok(theories?.practicalRu && theories?.mysteryRu);
  assert.ok(getCompetingTheoriesForEvidence('ev_r05_timetable_1994')?.mysteryEn);

  const w0 = createInitialGlobalWorldState();
  const r1 = applyFreeActivityWorldRipple(w0, 'knit');
  assert.ok(r1.noteRu);
  assert.ok(r1.world.relationships.zoya_lapina.warmth > w0.relationships.zoya_lapina.warmth);

  // Same activity on same day does not spam notifications
  const r2 = applyFreeActivityWorldRipple(r1.world, 'knit');
  assert.equal(r2.noteRu, null);
});
