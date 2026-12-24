import test from 'node:test';
import assert from 'node:assert/strict';
import { computeDread, createStateForChapter } from '../game/gameLogic';
import { createCampaignState } from '../game/expansions';
import {
  DAYS_PER_SEASON,
  getNextSeason,
  minuteToDayPhase,
  resolveEffectiveRegionAtmosphere,
  resolveSeasonForDay,
  selectDailyWeather,
} from './seasonEngine';
import {
  createInitialRootMemoryState,
  evaluateRootMemoryState,
  getEffectiveDreadForRenderer,
  resolveRootMemoryPhase,
} from './rootMemoryEngine';
import {
  advanceWorldClock,
  createInitialGlobalWorldState,
  recordWorldDecision,
  syncWorldStateFromLegacySim,
} from './globalWorldState';

test('Season Engine cycles all 4 seasons cleanly and resolves regional climates & seasonal unlocks', () => {
  assert.equal(getNextSeason('spring'), 'summer');
  assert.equal(getNextSeason('summer'), 'autumn');
  assert.equal(getNextSeason('autumn'), 'winter');
  assert.equal(getNextSeason('winter'), 'spring');

  assert.equal(resolveSeasonForDay(22, 'main'), 'winter');
  assert.equal(resolveSeasonForDay(1, 'winter_frost'), 'winter');
  assert.equal(resolveSeasonForDay(1, 'lower_apiaries'), 'autumn');

  assert.equal(minuteToDayPhase(450), 'morning');
  assert.equal(minuteToDayPhase(720), 'chores');
  assert.equal(minuteToDayPhase(1020), 'event');
  assert.equal(minuteToDayPhase(1260), 'evening');

  // Northern Lands winter requires warm gear; Root Gallery stays warm geothermal year-round
  const northWinter = resolveEffectiveRegionAtmosphere('R07_NORTHERN_LANDS', 'winter', 'snow');
  assert.equal(northWinter.requiresWarmGear, true);
  assert.equal(northWinter.waterState, 'frozen');

  const galleryWinter = resolveEffectiveRegionAtmosphere('R08_ROOT_GALLERY', 'winter', 'snow');
  assert.equal(galleryWinter.requiresWarmGear, false);
  assert.equal(galleryWinter.waterState, 'geothermal');
  assert.ok(galleryWinter.temperatureCelsius > 8);

  const weatherHigh = selectDailyWeather(17, 'autumn', 'R01_QUIET_MEADOW', 0.9, 'phase_3_indistinguishable');
  assert.ok(typeof weatherHigh === 'string' && weatherHigh.length > 0);
});

test('Root Memory Engine tracks 4 drift phases and stays strictly compatible with computeDread', () => {
  assert.equal(resolveRootMemoryPhase(0.1), 'phase_0_sleep');
  assert.equal(resolveRootMemoryPhase(0.32), 'phase_1_listening');
  assert.equal(resolveRootMemoryPhase(0.62), 'phase_2_bleeding');
  assert.equal(resolveRootMemoryPhase(0.88), 'phase_3_indistinguishable');

  const simDay1 = createStateForChapter('ch_1', 'classic');
  const simDay18 = { ...createStateForChapter('ch_1', 'classic'), day: 18, totalHarvested: 16 };
  const baseDread18 = computeDread(simDay18);

  const rm0 = createInitialRootMemoryState();
  const rmDay18 = evaluateRootMemoryState(rm0, { legacySim: simDay18 });
  assert.equal(rmDay18.legacyDreadBaseline, baseDread18);
  assert.equal(getEffectiveDreadForRenderer(simDay18, rmDay18), baseDread18);
  assert.ok(rmDay18.phase === 'phase_2_bleeding' || rmDay18.phase === 'phase_3_indistinguishable');

  // Healing consequences reduce drift smoothly; solstice & unraveled cap/zero anomalies
  const calmed = evaluateRootMemoryState(rmDay18, {
    legacySim: simDay18,
    consequences: ['belfry_rings_at_noon', 'letters_delivered_to_families', 'mila_unmasked'],
  });
  assert.ok(calmed.driftLevel < rmDay18.driftLevel);

  const healed = evaluateRootMemoryState(rmDay18, {
    legacySim: { ...simDay18, ending: 'solstice' },
  });
  assert.equal(healed.healed, true);
  assert.ok(healed.driftLevel <= 0.16);

  const severed = evaluateRootMemoryState(rmDay18, {
    legacySim: { ...simDay1, ending: 'unraveled' },
  });
  assert.equal(severed.severed, true);
  assert.equal(severed.driftLevel, 0);
  assert.deepEqual(severed.activeAnomalies, []);
});

test('GlobalWorldState advances clock across season/year rollovers, records decisions, and syncs legacy campaigns', () => {
  let world = createInitialGlobalWorldState();
  // Advance 2 full seasons + 1 day from autumn -> winter -> spring (year increments on winter->spring)
  world = advanceWorldClock(world, (DAYS_PER_SEASON * 2 + 1) * 1440);
  assert.equal(world.time.season, 'spring');
  assert.equal(world.time.year, 2);

  // Record decision with consequence + region modification
  world = recordWorldDecision(
    world,
    'village_belfry_restored',
    'recast_bronze',
    ['belfry_rings_at_noon'],
    { regionId: 'R02_OLD_VILLAGE', modificationId: 'belfry_bell_hung' }
  );
  assert.equal(world.decisions.village_belfry_restored, 'recast_bronze');
  assert.ok(world.consequences.includes('belfry_rings_at_noon'));
  assert.ok(world.regions.R02_OLD_VILLAGE.activeModifications.includes('belfry_bell_hung'));

  // Sync winter_frost legacy campaign
  const frostSim = createCampaignState('winter_frost', 'classic', ['cellar_key', 'knitted_sweater']);
  const synced = syncWorldStateFromLegacySim(world, frostSim);
  assert.equal(synced.act, 4);
  assert.equal(synced.time.season, 'winter');
  assert.equal(synced.inventory.hasWarmClothing, true);
  assert.equal(synced.regions.R08_ROOT_GALLERY.unlocked, true);
  assert.ok(synced.regions.R01_QUIET_MEADOW.discoveredCollections.col_meadow_artifacts?.includes('cellar_key'));
});

test('Continuous clock survives syncWorldStateFromLegacySim across day phase boundaries without rewinding', () => {
  const simDay1 = createStateForChapter('ch_1', 'classic');
  let world = createInitialGlobalWorldState();
  world = syncWorldStateFromLegacySim(world, simDay1);

  // Advance continuous clock from morning (08:00 = 480) into chores (12:20 = 740)
  world = advanceWorldClock(world, 260, simDay1);
  assert.equal(world.time.minuteOfDay, 740);
  assert.equal(world.time.phase, 'chores');

  // Re-sync with legacy sim still in 'morning' on day 1 must NOT rewind the clock
  const resynced = syncWorldStateFromLegacySim(world, simDay1);
  assert.equal(resynced.time.minuteOfDay, 740);
  assert.equal(resynced.time.phase, 'chores');

  // Advancing legacy sim explicitly to 'evening' moves clock forward to evening default
  const eveningSync = syncWorldStateFromLegacySim(resynced, { ...simDay1, phase: 'evening' });
  assert.ok(eveningSync.time.minuteOfDay >= 1200);
  assert.equal(eveningSync.time.phase, 'evening');
});
