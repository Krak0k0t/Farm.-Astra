import type { CampaignMode, DayPhase } from '../game/types';
import { getRegionDefinition } from './worldRegistry';
import {
  SEASON_IDS,
  type RegionId,
  type RootMemoryPhaseId,
  type SeasonId,
  type WeatherId,
} from './types';

export const DAYS_PER_SEASON = 21;

export interface SeasonWildlifeProfile {
  readonly foxWinterCoat: boolean;
  readonly beesActive: boolean;
  readonly migratoryBirdsPresent: boolean;
  readonly fishActivityMultiplier: number;
}

export interface SeasonDefinition {
  readonly id: SeasonId;
  readonly titleRu: string;
  readonly titleEn: string;
  readonly subtitleRu: string;
  readonly vegetationGrowthMultiplier: number;
  readonly ambientTempOffsetCelsius: number;
  readonly skyLightKelvin: number;
  readonly foliageTintHex: number;
  readonly wildlife: SeasonWildlifeProfile;
  readonly weatherPool: readonly WeatherId[];
  readonly festivalsRu: readonly string[];
  readonly enabledActivities: readonly string[];
  readonly frozenWaterBodies: boolean;
  readonly lakeLowWater: boolean;
  readonly glacierNicheExposed: boolean;
}

export const SEASON_DEFINITIONS: Readonly<Record<SeasonId, SeasonDefinition>> = {
  spring: {
    id: 'spring',
    titleRu: 'Весна',
    titleEn: 'Spring',
    subtitleRu: 'Время Талой Воды',
    vegetationGrowthMultiplier: 1.15,
    ambientTempOffsetCelsius: -2,
    skyLightKelvin: 5600,
    foliageTintHex: 0x86c478,
    wildlife: {
      foxWinterCoat: false,
      beesActive: true,
      migratoryBirdsPresent: true,
      fishActivityMultiplier: 1.1,
    },
    weatherPool: ['clear', 'pastel_overcast', 'rain', 'morning_fog'],
    festivalsRu: ['День Первого Ручья', 'Ярмарка Синего Полотна'],
    enabledActivities: ['early_planting', 'foraging_spring', 'ferry_launch', 'weaving_dyes', 'coop_care'],
    frozenWaterBodies: false,
    lakeLowWater: false,
    glacierNicheExposed: false,
  },
  summer: {
    id: 'summer',
    titleRu: 'Лето',
    titleEn: 'Summer',
    subtitleRu: 'Янтарный Полдень',
    vegetationGrowthMultiplier: 1.35,
    ambientTempOffsetCelsius: 6,
    skyLightKelvin: 5200,
    foliageTintHex: 0x6ea858,
    wildlife: {
      foxWinterCoat: false,
      beesActive: true,
      migratoryBirdsPresent: true,
      fishActivityMultiplier: 1.25,
    },
    weatherPool: ['clear', 'pastel_overcast', 'clear', 'rain'],
    festivalsRu: ['Вечер Фонарей и Карусели', 'Медовая Среда'],
    enabledActivities: ['full_farming', 'boat_navigation', 'glacier_excavation', 'music_tuning', 'beekeeping'],
    frozenWaterBodies: false,
    lakeLowWater: false,
    glacierNicheExposed: true,
  },
  autumn: {
    id: 'autumn',
    titleRu: 'Осень',
    titleEn: 'Autumn',
    subtitleRu: 'Медовая и Туманная',
    vegetationGrowthMultiplier: 0.9,
    ambientTempOffsetCelsius: -3,
    skyLightKelvin: 4500,
    foliageTintHex: 0xc98b42,
    wildlife: {
      foxWinterCoat: false,
      beesActive: true,
      migratoryBirdsPresent: false,
      fishActivityMultiplier: 1.0,
    },
    weatherPool: ['pastel_overcast', 'morning_fog', 'rain', 'clear'],
    festivalsRu: ['День Урожая и Длинного Стола', 'Вечер Семнадцати Часов (17 октября)'],
    enabledActivities: ['apple_harvest', 'karst_exploration', 'relic_dredging', 'knitting_21', 'post_office_archive'],
    frozenWaterBodies: false,
    lakeLowWater: true,
    glacierNicheExposed: false,
  },
  winter: {
    id: 'winter',
    titleRu: 'Зима',
    titleEn: 'Winter',
    subtitleRu: 'Тихий Иней',
    vegetationGrowthMultiplier: 0.25,
    ambientTempOffsetCelsius: -15,
    skyLightKelvin: 6400,
    foliageTintHex: 0xd9e8f2,
    wildlife: {
      foxWinterCoat: true,
      beesActive: false,
      migratoryBirdsPresent: false,
      fishActivityMultiplier: 0.7,
    },
    weatherPool: ['snow', 'pastel_overcast', 'clear', 'morning_fog'],
    festivalsRu: ['Ночь Живых Угольков', 'Тихое Солнцестояние'],
    enabledActivities: ['greenhouse_growing', 'hearth_embers', 'ice_fishing', 'frozen_island_walk', 'winter_solstice'],
    frozenWaterBodies: true,
    lakeLowWater: false,
    glacierNicheExposed: false,
  },
};

export function getSeasonDefinition(season: SeasonId): SeasonDefinition {
  return SEASON_DEFINITIONS[season];
}

export function getNextSeason(season: SeasonId): SeasonId {
  const idx = SEASON_IDS.indexOf(season);
  return SEASON_IDS[(idx + 1) % SEASON_IDS.length];
}

/**
 * Resolves season cleanly for both the open-world multi-season clock and legacy Days 1-28 / winter_frost.
 */
export function resolveSeasonForDay(day: number, campaignMode: CampaignMode = 'main'): SeasonId {
  if (campaignMode === 'winter_frost' || (campaignMode === 'main' && day >= 22 && day <= 28)) {
    return 'winter';
  }
  if (campaignMode === 'lower_apiaries') {
    return 'autumn';
  }
  const zeroBased = Math.max(0, Math.floor(day) - 1);
  // Legacy Days 1-21 start in gentle autumn/late-summer transition; open calendar cycles spring -> summer -> autumn -> winter
  if (zeroBased < DAYS_PER_SEASON) {
    return 'autumn';
  }
  const seasonIdx = Math.floor(zeroBased / DAYS_PER_SEASON) % SEASON_IDS.length;
  return SEASON_IDS[seasonIdx];
}

export function minuteToDayPhase(minuteOfDay: number): DayPhase {
  const m = ((minuteOfDay % 1440) + 1440) % 1440;
  if (m < 540) return 'morning'; // 00:00..08:59
  if (m < 960) return 'chores';  // 09:00..15:59
  if (m < 1140) return 'event';  // 16:00..18:59 (includes 17:00 bus window!)
  return 'evening';              // 19:00..23:59
}

export function dayPhaseToDefaultMinute(phase: DayPhase): number {
  switch (phase) {
    case 'morning':
      return 450; // 07:30
    case 'chores':
      return 660; // 11:00
    case 'event':
      return 1020; // 17:00
    case 'evening':
      return 1200; // 20:00
  }
}

export interface EffectiveRegionAtmosphere {
  regionId: RegionId;
  season: SeasonId;
  weather: WeatherId;
  temperatureCelsius: number;
  fogDensity: number;
  windStrength: number;
  foliageTintHex: number;
  waterState: 'flowing' | 'high_water' | 'low_water' | 'frozen' | 'geothermal';
  requiresWarmGear: boolean;
  isAnomalyWeather: boolean;
}

export function resolveEffectiveRegionAtmosphere(
  regionId: RegionId,
  season: SeasonId,
  weather: WeatherId
): EffectiveRegionAtmosphere {
  const region = getRegionDefinition(regionId);
  const seasonal = region.seasonalProfiles[season];
  const isAnomalyWeather =
    weather === 'soft_sky' ||
    weather === 'shadows_home' ||
    weather === 'warm_frost' ||
    weather === 'stillness_1700';

  const weatherTempDelta =
    weather === 'rain' ? -2 : weather === 'snow' ? -4 : weather === 'warm_frost' ? 3 : 0;
  const temperatureCelsius =
    region.climate.baseTempCelsius + seasonal.tempOffsetCelsius + weatherTempDelta;

  const fogMul =
    weather === 'morning_fog'
      ? 2.1
      : weather === 'rain' || weather === 'snow'
        ? 1.45
        : weather === 'soft_sky'
          ? 1.25
          : 1.0;

  const windMul =
    weather === 'stillness_1700'
      ? 0.05
      : weather === 'snow' || weather === 'rain'
        ? 1.35
        : 1.0;

  return {
    regionId,
    season,
    weather,
    temperatureCelsius,
    fogDensity: region.climate.fogDensity * fogMul,
    windStrength: region.climate.windStrength * windMul,
    foliageTintHex: seasonal.foliageTintHex,
    waterState: seasonal.waterState,
    requiresWarmGear: temperatureCelsius <= -4 && regionId !== 'R08_ROOT_GALLERY',
    isAnomalyWeather,
  };
}

/**
 * Deterministic daily weather selector integrating natural seasonal probabilities
 * with Root Memory anomaly weather in Drift Phases I-III.
 */
export function selectDailyWeather(
  day: number,
  season: SeasonId,
  regionId: RegionId,
  driftLevel: number,
  phase: RootMemoryPhaseId
): WeatherId {
  if (regionId === 'R08_ROOT_GALLERY') {
    return 'pastel_overcast';
  }
  const hash = Math.abs(Math.sin(day * 12.9898 + regionId.length * 78.233) * 43758.5453) % 1;

  // Canonical Day 4 Soft Sky & Day 17 Shadows Home echoes plus high-drift anomaly weather
  if (phase === 'phase_3_indistinguishable' && hash < 0.42) {
    if (season === 'winter') return 'warm_frost';
    return regionId === 'R05_OLD_HIGHWAY' ? 'stillness_1700' : 'shadows_home';
  }
  if (phase === 'phase_2_bleeding' && hash < 0.24) {
    return season === 'winter' ? 'warm_frost' : 'soft_sky';
  }
  if (phase === 'phase_1_listening' && driftLevel >= 0.3 && hash < 0.1) {
    return 'soft_sky';
  }

  const pool = SEASON_DEFINITIONS[season].weatherPool;
  return pool[Math.floor(hash * pool.length) % pool.length] ?? 'pastel_overcast';
}
