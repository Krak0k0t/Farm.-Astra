import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIVE_RUN_STORAGE_KEY,
  SAVE_STORAGE_KEY,
  createStateForChapter,
} from '../game/gameLogic';
import {
  createInitialGlobalWorldState,
  recordWorldDecision,
} from '../world/globalWorldState';
import { SaveManager, type StorageLike } from './saveManager';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  SAVE_V2_META_KEY,
  getSaveSlotKey,
} from './saveSchema';

function createMemoryStorage(): StorageLike & { raw: Map<string, string> } {
  const raw = new Map<string, string>();
  return {
    raw,
    getItem(k: string) {
      return raw.get(k) ?? null;
    },
    setItem(k: string, v: string) {
      raw.set(k, v);
    },
    removeItem(k: string) {
      raw.delete(k);
    },
  };
}

test('SaveManager maintains strict independence across multiple save slots', () => {
  const store = createMemoryStorage();
  const mgr = new SaveManager(store);

  const world1 = recordWorldDecision(
    createInitialGlobalWorldState(),
    'southern_pass_fate',
    'cleared',
    ['pass_cleared'],
    { regionId: 'R05_OLD_HIGHWAY', modificationId: 'pass_excavated' }
  );
  world1.relationships.mila.trust = 88;
  world1.inventory.currency = 420;
  const run1 = { ...createStateForChapter('ch_3', 'classic', 'Garr', ['pink_seedling']), day: 8 };

  const world2 = recordWorldDecision(
    createInitialGlobalWorldState(),
    'mila_mask_fate',
    'unmasked',
    ['mila_unmasked']
  );
  world2.currentRegion = 'R04_LAKE_COUNTRY';
  world2.inventory.hasBoat = true;
  world2.inventory.currency = 95;
  const run2 = { ...createStateForChapter('ch_6', 'dread', 'Mila', ['mask_ribbon', 'cellar_key']), day: 16 };

  assert.equal(mgr.saveSlot('slot_1', world1, run1, 'Autumn Homestead').ok, true);
  assert.equal(mgr.saveSlot('slot_2', world2, run2, 'Lake Investigation').ok, true);

  // Verify slot_1 and slot_2 are completely isolated
  const load1 = mgr.loadSlot('slot_1');
  const load2 = mgr.loadSlot('slot_2');
  assert.equal(load1.status, 'ok');
  assert.equal(load2.status, 'ok');
  assert.equal(load1.data?.world.decisions.southern_pass_fate, 'cleared');
  assert.equal(load1.data?.world.relationships.mila.trust, 88);
  assert.equal(load1.data?.world.inventory.currency, 420);
  assert.equal(load2.data?.world.currentRegion, 'R04_LAKE_COUNTRY');
  assert.equal(load2.data?.world.inventory.hasBoat, true);
  assert.equal(load2.data?.world.decisions.southern_pass_fate, undefined);

  // Deleting slot_2 must not touch slot_1
  mgr.deleteSlot('slot_2');
  assert.equal(mgr.loadSlot('slot_2').status, 'empty');
  assert.equal(mgr.loadSlot('slot_1').data?.world.inventory.currency, 420);
});

test('SaveManager migrates legacy v1 progress and active run without losing chapters, artifacts, or flags', () => {
  const store = createMemoryStorage();
  const legacyProgress = {
    unlockedChapters: ['ch_1', 'ch_2', 'ch_3', 'ch_4'],
    completedChapters: ['ch_1', 'ch_2', 'ch_3'],
    artifacts: ['pink_seedling', 'seventh_feather', 'aunt_ro_tape', 'giant_tooth'],
    bestEnding: 'seventh',
    unlockedCampaigns: ['main', 'mila_prequel', 'lower_apiaries', 'winter_frost'],
    completedCampaigns: ['mila_prequel'],
    discoveredEndings: ['harvest', 'seventh'],
    milaPrequelImpact: { cupsCount: 25, maskStyle: 'kintsugi', candlesBlessed: true },
  };
  const legacyRun = {
    ...createStateForChapter('ch_4', 'classic', 'Garr', ['pink_seedling', 'giant_tooth']),
    day: 11,
    sweaterRows: 11,
    warmth: 9,
    purity: 4,
    unravelClues: ['stone_cairn'],
  };
  store.setItem(SAVE_STORAGE_KEY, JSON.stringify(legacyProgress));
  store.setItem(ACTIVE_RUN_STORAGE_KEY, JSON.stringify(legacyRun));

  const mgr = new SaveManager(store);
  const metaRes = mgr.loadMeta();
  assert.equal(metaRes.status, 'migrated_from_v1');
  assert.equal(metaRes.data.migratedFromV1, true);
  assert.deepEqual(metaRes.data.progress.artifacts, legacyProgress.artifacts);
  assert.equal(metaRes.data.progress.bestEnding, 'seventh');
  assert.equal(metaRes.data.progress.milaPrequelImpact?.cupsCount, 25);

  const slot1 = mgr.loadSlot('slot_1');
  assert.equal(slot1.status, 'ok');
  assert.equal(slot1.data?.legacyRun.day, 11);
  assert.equal(slot1.data?.legacyRun.sweaterRows, 11);
  assert.equal(slot1.data?.world.act, 2);
  assert.ok(slot1.data?.world.discoveredSecrets.includes('unravel:stone_cairn'));
  assert.ok(slot1.data?.world.regions.R01_QUIET_MEADOW.discoveredCollections.col_meadow_artifacts?.includes('giant_tooth'));
});

test('SaveManager detects checksum tampering/corruption, recovers automatically from backup, and rejects future schema versions', () => {
  const store = createMemoryStorage();
  const mgr = new SaveManager(store);

  const world = createInitialGlobalWorldState();
  const runV1 = { ...createStateForChapter('ch_1', 'classic'), day: 3 };
  const runV2 = { ...createStateForChapter('ch_2', 'classic'), day: 5 };

  // Write twice so backup holds day 3 and primary holds day 5
  assert.equal(mgr.saveSlot('slot_3', world, runV1).ok, true);
  assert.equal(mgr.saveSlot('slot_3', world, runV2).ok, true);

  // Corrupt primary payload with truncated JSON
  store.setItem(getSaveSlotKey('slot_3'), '{"schemaVersion":2,"checksum":"deadbeef","payload":{BROKEN');
  const recovered = mgr.loadSlot('slot_3');
  assert.equal(recovered.status, 'recovered_from_backup');
  assert.equal(recovered.data?.legacyRun.day, 3);

  // Tamper checksum on a slot without valid backup -> reported as corrupted
  store.setItem(getSaveSlotKey('slot_4'), JSON.stringify({
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    checksum: '0000000000000000',
    payload: recovered.data,
  }));
  assert.equal(mgr.loadSlot('slot_4').status, 'corrupted');

  // Future unsupported schemaVersion -> rejected cleanly without overwriting
  store.setItem(SAVE_V2_META_KEY, JSON.stringify({
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION + 7,
    checksum: 'ffffffffffffffff',
    payload: {},
  }));
  assert.equal(mgr.loadMeta().status, 'version_unsupported');
});
