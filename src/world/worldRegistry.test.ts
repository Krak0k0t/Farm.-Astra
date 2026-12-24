import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLLECTION_IDS,
  NPC_IDS,
  REGION_IDS,
  SEASON_IDS,
} from './types';
import {
  WORLD_REGISTRY,
  createAllInitialRegionStates,
  evaluateRegionAccess,
  getAllRegionDefinitions,
  getTransitionPoint,
  validateWorldRegistryIntegrity,
} from './worldRegistry';

test('World Registry registers all 8 regions with symmetric transitions, unique render architectures, and full coverage', () => {
  const all = getAllRegionDefinitions();
  assert.equal(all.length, 8);
  assert.deepEqual(validateWorldRegistryIntegrity(), []);

  // All 27 World Bible NPCs are assigned to exactly one home region
  const assignedNpcs = all.flatMap((r) => r.npcs);
  assert.equal(assignedNpcs.length, 27);
  assert.equal(new Set(assignedNpcs).size, 27);
  for (const npcId of NPC_IDS) {
    assert.ok(assignedNpcs.includes(npcId), `NPC ${npcId} must belong to a region`);
  }

  // All 8 collections exist and every region has all 4 seasons
  const collections = all.flatMap((r) => r.collections.map((c) => c.id));
  assert.equal(collections.length, COLLECTION_IDS.length);
  for (const r of all) {
    for (const s of SEASON_IDS) {
      assert.equal(r.seasonalProfiles[s].season, s);
    }
  }
});

test('Region transitions resolve bidirectionally and enforce access conditions accurately', () => {
  const tpPond = getTransitionPoint('tp_meadow_pond_to_gallery');
  assert.ok(tpPond);
  assert.equal(tpPond.fromRegion, 'R01_QUIET_MEADOW');
  assert.equal(tpPond.toRegion, 'R08_ROOT_GALLERY');

  const baseWorld = {
    act: 1 as const,
    time: { day: 5, dayOfSeason: 5, season: 'summer' as const, year: 1, minuteOfDay: 600, phase: 'chores' as const },
    rootMemory: {
      driftLevel: 0.2,
      phase: 'phase_0_sleep' as const,
      legacyDreadBaseline: 0.2,
      valleyModifier: 0,
      activeAnomalies: [],
      healed: false,
      severed: false,
      lastUpdatedDay: 5,
    },
    consequences: [],
    storyFlags: [],
    inventory: { currency: 0, items: [], tools: [], unlockedRecipes: [], hasBoat: false, hasWarmClothing: false },
  };

  // Pond thaw blocked in summer without ember, allowed in winter with live ember
  assert.equal(evaluateRegionAccess(tpPond.accessCondition, baseWorld, { carryingEmber: false }).allowed, false);
  assert.equal(
    evaluateRegionAccess(
      tpPond.accessCondition,
      { ...baseWorld, time: { ...baseWorld.time, season: 'winter' } },
      { carryingEmber: true }
    ).allowed,
    true
  );

  // Karst grotto requires Act 2 + boat
  const tpGrotto = getTransitionPoint('tp_lake_grotto_to_gallery');
  assert.ok(tpGrotto);
  assert.equal(evaluateRegionAccess(tpGrotto.accessCondition, baseWorld).allowed, false);
  assert.equal(
    evaluateRegionAccess(tpGrotto.accessCondition, {
      ...baseWorld,
      act: 2,
      inventory: { ...baseWorld.inventory, hasBoat: true },
    }).allowed,
    true
  );
});

test('createAllInitialRegionStates initializes all 8 region states cleanly', () => {
  const states = createAllInitialRegionStates();
  assert.equal(Object.keys(states).length, REGION_IDS.length);
  assert.equal(states.R01_QUIET_MEADOW.visited, true);
  assert.equal(states.R01_QUIET_MEADOW.visitCount, 1);
  assert.equal(states.R07_NORTHERN_LANDS.unlocked, false);
  assert.equal(states.R08_ROOT_GALLERY.unlocked, false);
  assert.deepEqual(states.R02_OLD_VILLAGE.discoveredCollections.col_1994_letters, []);
  assert.equal(WORLD_REGISTRY.R01_QUIET_MEADOW.bounds.minX, -64);
});
