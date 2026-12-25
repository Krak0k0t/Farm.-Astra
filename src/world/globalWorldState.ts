import type { GameSimulationState } from '../game/types';
import {
  type ActNumber,
  type GlobalWorldState,
  type NpcId,
  type NpcPersistentState,
  type RegionId,
  type RelationshipRecord,
  type WorldConsequenceId,
  type WorldDecisionId,
  type WorldEventId,
  type WorldEventProgress,
} from './types';
import { createAllInitialRegionStates, getRegionDefinition } from './worldRegistry';
import {
  DAYS_PER_SEASON,
  dayPhaseToDefaultMinute,
  getNextSeason,
  minuteToDayPhase,
  resolveSeasonForDay,
  selectDailyWeather,
} from './seasonEngine';
import {
  createInitialRootMemoryState,
  evaluateRootMemoryState,
} from './rootMemoryEngine';
import { createAllInitialNpcStates } from './npcRegistry';
import { createAllInitialRelationships } from './relationshipEngine';
import { createAllInitialEventProgress } from './eventEngine';
import { createInitialMysteryState } from './mysteryEngine';

export interface WorldStateInitProviders {
  npcs?: Record<NpcId, NpcPersistentState>;
  relationships?: Record<NpcId, RelationshipRecord>;
  storyEvents?: Record<WorldEventId, WorldEventProgress>;
}

export function createInitialGlobalWorldState(
  providers?: WorldStateInitProviders
): GlobalWorldState {
  const rootMemory = createInitialRootMemoryState();
  const initialSeason = resolveSeasonForDay(1, 'main');
  return {
    currentRegion: 'R01_QUIET_MEADOW',
    playerPosition: { x: 0, y: 0, z: 2.0 },
    playerYaw: 0,
    act: 1,
    time: {
      day: 1,
      dayOfSeason: 1,
      season: initialSeason,
      year: 1,
      minuteOfDay: 480, // 08:00 arrival morning
      phase: 'morning',
    },
    weather: selectDailyWeather(1, initialSeason, 'R01_QUIET_MEADOW', rootMemory.driftLevel, rootMemory.phase),
    regions: createAllInitialRegionStates(),
    rootMemory,
    storyEvents: providers?.storyEvents ?? createAllInitialEventProgress(),
    decisions: {},
    consequences: [],
    storyFlags: [],
    discoveredSecrets: [],
    npcs: providers?.npcs ?? createAllInitialNpcStates(),
    relationships: providers?.relationships ?? createAllInitialRelationships(),
    inventory: {
      currency: 25,
      items: [
        { itemId: 'turnip_seed', quantity: 4, quality: 'common' },
        { itemId: 'hearth_lantern', quantity: 1, quality: 'heirloom' },
      ],
      tools: ['watering_can', 'knitting_needles', 'walking_cane'],
      unlockedRecipes: ['meadow_tea', 'turnip_stew'],
      hasBoat: false,
      hasWarmClothing: false,
    },
    mystery: createInitialMysteryState(),
    activeCampaign: 'main',
    ending: null,
  };
}

/**
 * Advances continuous Valley time by `deltaMinutes`, rolling over day, season, year,
 * daily weather, and Root Memory evaluation deterministically.
 */
export function advanceWorldClock(
  world: GlobalWorldState,
  deltaMinutes: number,
  legacySim?: GameSimulationState | null
): GlobalWorldState {
  if (!Number.isFinite(deltaMinutes) || deltaMinutes <= 0) return world;

  const totalMinutes = world.time.minuteOfDay + deltaMinutes;
  const daysElapsed = Math.floor(totalMinutes / 1440);
  const minuteOfDay = Math.floor(((totalMinutes % 1440) + 1440) % 1440);
  const phase = minuteToDayPhase(minuteOfDay);

  if (daysElapsed === 0) {
    return {
      ...world,
      time: { ...world.time, minuteOfDay, phase },
    };
  }

  let day = world.time.day + daysElapsed;
  let dayOfSeason = world.time.dayOfSeason + daysElapsed;
  let season = world.time.season;
  let year = world.time.year;

  while (dayOfSeason > DAYS_PER_SEASON) {
    dayOfSeason -= DAYS_PER_SEASON;
    const prevSeason = season;
    season = getNextSeason(season);
    if (prevSeason === 'winter' && season === 'spring') {
      year += 1;
    }
  }

  const rootMemory = evaluateRootMemoryState(world.rootMemory, {
    legacySim,
    consequences: world.consequences,
    day,
  });
  const weather = selectDailyWeather(day, season, world.currentRegion, rootMemory.driftLevel, rootMemory.phase);

  return {
    ...world,
    time: { day, dayOfSeason, season, year, minuteOfDay, phase },
    weather,
    rootMemory,
  };
}

/**
 * Records a major player decision, activates its derived world consequences,
 * updates affected region modifications, and recomputes Root Memory drift.
 */
export function recordWorldDecision(
  world: GlobalWorldState,
  decisionId: WorldDecisionId,
  choiceValue: string,
  addedConsequences: readonly WorldConsequenceId[] = [],
  regionMod?: { regionId: RegionId; modificationId: string },
  legacySim?: GameSimulationState | null
): GlobalWorldState {
  const consequences = [...world.consequences];
  for (const c of addedConsequences) {
    if (!consequences.includes(c)) consequences.push(c);
  }

  const regions = { ...world.regions };
  if (regionMod) {
    const cur = regions[regionMod.regionId];
    if (cur && !cur.activeModifications.includes(regionMod.modificationId)) {
      regions[regionMod.regionId] = {
        ...cur,
        activeModifications: [...cur.activeModifications, regionMod.modificationId],
      };
    }
  }

  // Unlock Northern Lands / Root Gallery automatically when relevant consequences happen
  if (consequences.includes('shaft_4_opened') && !regions.R08_ROOT_GALLERY.unlocked) {
    regions.R08_ROOT_GALLERY = { ...regions.R08_ROOT_GALLERY, unlocked: true };
  }

  const rootMemory = evaluateRootMemoryState(world.rootMemory, {
    legacySim,
    consequences,
    day: world.time.day,
  });

  return {
    ...world,
    decisions: { ...world.decisions, [decisionId]: choiceValue },
    consequences,
    regions,
    rootMemory,
  };
}

export function deriveActFromLegacySim(sim: GameSimulationState): ActNumber {
  if (sim.campaignMode === 'winter_frost' || sim.day >= 22) return 4;
  if (sim.day >= 15) return 3;
  if (sim.day >= 7 || sim.campaignMode === 'lower_apiaries') return 2;
  return 1;
}

/**
 * Synchronizes GlobalWorldState cleanly with an existing `GameSimulationState`
 * so legacy Days 1-21, side campaigns, endings, sweater, and `computeDread` stay 100% consistent.
 */
export function syncWorldStateFromLegacySim(
  world: GlobalWorldState,
  sim: GameSimulationState
): GlobalWorldState {
  const nextAct = Math.max(world.act, deriveActFromLegacySim(sim)) as ActNumber;
  const season = resolveSeasonForDay(sim.day, sim.campaignMode);
  const phaseDefaultMinute = dayPhaseToDefaultMinute(sim.phase);
  const sameDayAndCampaign =
    sim.day === world.time.day && sim.campaignMode === world.activeCampaign;
  const minuteOfDay =
    sim.day === 12 && Number.isFinite(sim.day12ClockMinutes)
      ? Math.max(0, Math.min(1439, sim.day12ClockMinutes))
      : sameDayAndCampaign
        ? Math.max(world.time.minuteOfDay, phaseDefaultMinute)
        : phaseDefaultMinute;
  const effectivePhase =
    sim.day === 12 && Number.isFinite(sim.day12ClockMinutes)
      ? sim.phase
      : sameDayAndCampaign
        ? minuteToDayPhase(minuteOfDay)
        : sim.phase;

  const consequences = [...world.consequences];
  if (sim.ending === 'solstice' && !consequences.includes('root_memory_healed')) {
    consequences.push('root_memory_healed');
  }
  if (sim.ending === 'unraveled' && !consequences.includes('root_memory_severed')) {
    consequences.push('root_memory_severed');
  }

  const rootMemory = evaluateRootMemoryState(world.rootMemory, {
    legacySim: sim,
    consequences,
    day: sim.day,
  });

  const regions = { ...world.regions };
  if (nextAct >= 2 && !regions.R07_NORTHERN_LANDS.unlocked) {
    regions.R07_NORTHERN_LANDS = { ...regions.R07_NORTHERN_LANDS, unlocked: true };
  }
  if ((sim.pondThawed || sim.unlockedArtifacts.includes('cellar_key') || nextAct >= 4) && !regions.R08_ROOT_GALLERY.unlocked) {
    regions.R08_ROOT_GALLERY = { ...regions.R08_ROOT_GALLERY, unlocked: true };
  }

  // Sync canonical homestead artifacts into Quiet Meadow's discovered collection
  const meadowCol = Array.from(
    new Set([
      ...(regions.R01_QUIET_MEADOW.discoveredCollections.col_meadow_artifacts ?? []),
      ...sim.unlockedArtifacts,
    ])
  );
  regions.R01_QUIET_MEADOW = {
    ...regions.R01_QUIET_MEADOW,
    discoveredCollections: {
      ...regions.R01_QUIET_MEADOW.discoveredCollections,
      col_meadow_artifacts: meadowCol,
    },
  };

  const hasWarmClothing =
    world.inventory.hasWarmClothing ||
    sim.sweaterRows >= 21 ||
    sim.unlockedArtifacts.includes('knitted_sweater');

  const weather =
    sim.day !== world.time.day || season !== world.time.season
      ? selectDailyWeather(sim.day, season, world.currentRegion, rootMemory.driftLevel, rootMemory.phase)
      : world.weather;

  const discoveredSecrets = Array.from(
    new Set([
      ...world.discoveredSecrets,
      ...(sim.unravelClues ?? []).map((id) => `unravel:${id}`),
      ...(sim.postOfficeLetters ?? []).map((id) => `post:${id}`),
      ...(sim.rootGalleryVisions ?? []).map((id) => `gallery:${id}`),
    ])
  );

  // Keep player region aligned if campaign explicitly starts in Lower Apiaries or Root Gallery
  const currentRegion: RegionId =
    sim.campaignMode === 'lower_apiaries' && world.currentRegion === 'R01_QUIET_MEADOW'
      ? 'R05_OLD_HIGHWAY'
      : world.currentRegion;

  // Ensure current region is always marked visited
  if (!regions[currentRegion].visited) {
    regions[currentRegion] = {
      ...regions[currentRegion],
      unlocked: true,
      visited: true,
      visitCount: Math.max(1, regions[currentRegion].visitCount),
      lastVisitedDay: sim.day,
    };
  }

  // Touch getRegionDefinition so registry link remains active
  getRegionDefinition(currentRegion);

  return {
    ...world,
    currentRegion,
    act: nextAct,
    time: {
      ...world.time,
      day: sim.day,
      dayOfSeason: ((Math.max(1, sim.day) - 1) % DAYS_PER_SEASON) + 1,
      season,
      minuteOfDay,
      phase: effectivePhase,
    },
    weather,
    regions,
    rootMemory,
    consequences,
    discoveredSecrets,
    inventory: {
      ...world.inventory,
      hasWarmClothing,
    },
    activeCampaign: sim.campaignMode,
    ending: sim.ending,
  };
}
