import { OUTER_LANDMARKS, WORLD_BOUNDS } from '../scene/worldLayout';
import {
  COLLECTION_IDS,
  REGION_IDS,
  SEASON_IDS,
  type CollectionId,
  type GlobalWorldState,
  type RegionAccessCondition,
  type RegionDefinition,
  type RegionId,
  type RegionState,
  type RegionTransitionPoint,
  type SeasonId,
  type TransitionPointId,
} from './types';

function makeSeasonalProfiles(
  overrides: Record<SeasonId, { temp: number; tint: number; water: RegionDefinition['seasonalProfiles'][SeasonId]['waterState']; routes: string[]; activities: string[] }>
): RegionDefinition['seasonalProfiles'] {
  return {
    spring: {
      season: 'spring',
      tempOffsetCelsius: overrides.spring.temp,
      foliageTintHex: overrides.spring.tint,
      waterState: overrides.spring.water,
      unlockedRoutes: overrides.spring.routes,
      seasonalActivities: overrides.spring.activities,
    },
    summer: {
      season: 'summer',
      tempOffsetCelsius: overrides.summer.temp,
      foliageTintHex: overrides.summer.tint,
      waterState: overrides.summer.water,
      unlockedRoutes: overrides.summer.routes,
      seasonalActivities: overrides.summer.activities,
    },
    autumn: {
      season: 'autumn',
      tempOffsetCelsius: overrides.autumn.temp,
      foliageTintHex: overrides.autumn.tint,
      waterState: overrides.autumn.water,
      unlockedRoutes: overrides.autumn.routes,
      seasonalActivities: overrides.autumn.activities,
    },
    winter: {
      season: 'winter',
      tempOffsetCelsius: overrides.winter.temp,
      foliageTintHex: overrides.winter.tint,
      waterState: overrides.winter.water,
      unlockedRoutes: overrides.winter.routes,
      seasonalActivities: overrides.winter.activities,
    },
  };
}

export const WORLD_REGISTRY: Readonly<Record<RegionId, RegionDefinition>> = {
  R01_QUIET_MEADOW: {
    id: 'R01_QUIET_MEADOW',
    index: 1,
    nameRu: 'Тихая Поляна',
    nameEn: 'Quiet Meadow',
    subtitleRu: 'Усадьба тётушки Ро · Сердце котловины',
    descriptionRu:
      'Тёплая центральная усадьба Долины с домом Ро, домиком Милы, пасекой Пухли, фермерским прудом и шестью внешними ориентирами.',
    descriptionEn:
      'Warm central homestead of the Valley with Aunt Ro’s farmhouse, Mila’s cottage, Pukhlya’s apiary, farm pond, and six outer landmarks.',
    bounds: {
      minX: WORLD_BOUNDS.minX,
      maxX: WORLD_BOUNDS.maxX,
      minZ: WORLD_BOUNDS.minZ,
      maxZ: WORLD_BOUNDS.maxZ,
      minY: -0.5,
      maxY: 4.5,
      widthMeters: 220,
      depthMeters: 220,
    },
    transitions: [
      {
        id: 'tp_meadow_to_village',
        fromRegion: 'R01_QUIET_MEADOW',
        toRegion: 'R02_OLD_VILLAGE',
        targetTransitionId: 'tp_village_to_meadow',
        labelRu: 'Тропа в Бережки (у Старого колодца)',
        labelEn: 'Path to Old Village (by Old Well)',
        mode: 'seamless_path',
        position: { x: -58, y: 1.0, z: 8 },
        arrivalYaw: Math.PI / 2,
        triggerRadius: 3.5,
      },
      {
        id: 'tp_meadow_to_forest',
        fromRegion: 'R01_QUIET_MEADOW',
        toRegion: 'R03_GREAT_FOREST',
        targetTransitionId: 'tp_forest_to_meadow',
        labelRu: 'Просека в Большой лес (у Мельницы)',
        labelEn: 'Trail to Great Forest (by Windmill)',
        mode: 'seamless_path',
        position: { x: -28, y: 1.55, z: -56 },
        arrivalYaw: 0,
        triggerRadius: 3.5,
      },
      {
        id: 'tp_meadow_to_lake',
        fromRegion: 'R01_QUIET_MEADOW',
        toRegion: 'R04_LAKE_COUNTRY',
        targetTransitionId: 'tp_lake_to_meadow',
        labelRu: 'Дорога через Восточный ручей к Озёрному краю',
        labelEn: 'Brook Bridge Road to Lake Country',
        mode: 'seamless_path',
        position: { x: 58, y: 0.2, z: 12 },
        arrivalYaw: -Math.PI / 2,
        triggerRadius: 3.5,
      },
      {
        id: 'tp_meadow_to_highway',
        fromRegion: 'R01_QUIET_MEADOW',
        toRegion: 'R05_OLD_HIGHWAY',
        targetTransitionId: 'tp_highway_to_meadow',
        labelRu: 'Южный просёлок к Старому тракту',
        labelEn: 'Southern Lane to Old Highway',
        mode: 'seamless_path',
        position: { x: 0, y: 0, z: 56 },
        arrivalYaw: Math.PI,
        triggerRadius: 3.8,
      },
      {
        id: 'tp_meadow_to_park',
        fromRegion: 'R01_QUIET_MEADOW',
        toRegion: 'R06_ABANDONED_PARK',
        targetTransitionId: 'tp_park_to_meadow',
        labelRu: 'Калитка 1954 года за Яблоневым садом',
        labelEn: '1954 Gate beyond Apple Orchard',
        mode: 'seamless_path',
        position: { x: 46, y: 1.15, z: -48 },
        arrivalYaw: Math.PI * 0.75,
        triggerRadius: 3.2,
      },
      {
        id: 'tp_meadow_pond_to_gallery',
        fromRegion: 'R01_QUIET_MEADOW',
        toRegion: 'R08_ROOT_GALLERY',
        targetTransitionId: 'tp_gallery_to_meadow_pond',
        labelRu: 'Проталина под замёрзшим прудом',
        labelEn: 'Thawed Aperture beneath Farm Pond',
        mode: 'vertical_descent',
        position: { x: 7.6, y: 0, z: 4.6 },
        arrivalYaw: 0,
        triggerRadius: 2.6,
        accessCondition: {
          requiredSeasons: ['winter'],
          requiresLiveEmber: true,
          descriptionRu: 'Требуется зимняя проталина и живой уголёк очага',
          descriptionEn: 'Requires winter thaw and a live hearth ember',
        },
      },
      {
        id: 'tp_meadow_cellar_to_gallery',
        fromRegion: 'R01_QUIET_MEADOW',
        toRegion: 'R08_ROOT_GALLERY',
        targetTransitionId: 'tp_gallery_to_meadow_cellar',
        labelRu: 'Глубинная дверь за Погребом Ро',
        labelEn: 'Deep Door beyond Ro’s Cellar',
        mode: 'vertical_descent',
        position: { x: -4.2, y: 0, z: -6.8 },
        arrivalYaw: 0,
        triggerRadius: 2.2,
        accessCondition: {
          minAct: 3,
          requiredArtifacts: ['cellar_key'],
          descriptionRu: 'Открывается в III акте ключом от погреба',
          descriptionEn: 'Unlocks in Act III with the Cellar Key',
        },
      },
    ],
    connectedRegions: [
      'R02_OLD_VILLAGE',
      'R03_GREAT_FOREST',
      'R04_LAKE_COUNTRY',
      'R05_OLD_HIGHWAY',
      'R06_ABANDONED_PARK',
      'R08_ROOT_GALLERY',
    ],
    climate: {
      baseTempCelsius: 14,
      fogDensity: 0.008,
      windStrength: 0.35,
      humidity: 0.65,
      ambientLightHex: 0xffe6cc,
      skyTintHex: 0xbfd8ec,
      geothermalWarmth: 0.85,
    },
    seasonalProfiles: makeSeasonalProfiles({
      spring: { temp: -2, tint: 0x86c478, water: 'flowing', routes: ['orchard_bloom'], activities: ['early_planting', 'coop_care', 'beekeeping'] },
      summer: { temp: 6, tint: 0x6ea858, water: 'flowing', routes: ['noon_furrow'], activities: ['full_farming', 'honey_wednesday', 'meadow_fishing'] },
      autumn: { temp: -3, tint: 0xc98b42, water: 'flowing', routes: ['third_house_echo'], activities: ['apple_harvest', 'knitting_21', 'jam_preserving'] },
      winter: { temp: -14, tint: 0xd9e8f2, water: 'frozen', routes: ['pond_thaw_gallery'], activities: ['greenhouse_growing', 'hearth_embers', 'winter_solstice'] },
    }),
    objects: [
      { id: 'obj_hero_house', kind: 'interior_door', labelRu: 'Дом Ро', labelEn: 'Aunt Ro’s Farmhouse', position: { x: 0, y: 0, z: -8 }, interiorId: 'hero_house' },
      { id: 'obj_mila_house', kind: 'interior_door', labelRu: 'Домик Милы', labelEn: 'Mila’s Cottage', position: { x: -9.8, y: 0, z: 0.5 }, interiorId: 'mila_house' },
      { id: 'obj_pukhlya_house', kind: 'interior_door', labelRu: 'Пасека Пухли', labelEn: 'Pukhlya’s Apiary', position: { x: 13.8, y: 0, z: -6.5 }, interiorId: 'pukhlya_house' },
      { id: 'obj_greenhouse', kind: 'interior_door', labelRu: 'Теплица', labelEn: 'Greenhouse', position: { x: -11.5, y: 0, z: -9.5 }, interiorId: 'greenhouse' },
      { id: 'obj_coop', kind: 'interior_door', labelRu: 'Курятник', labelEn: 'Chicken Coop', position: { x: 9.5, y: 0, z: -1.5 }, interiorId: 'coop_interior' },
      { id: 'obj_cellar', kind: 'interior_door', labelRu: 'Погреб', labelEn: 'Cellar', position: { x: -4.2, y: 0, z: -6.8 }, interiorId: 'cellar' },
      { id: 'obj_third_house', kind: 'secret', labelRu: 'Третий дом', labelEn: 'Third House', position: { x: -6.5, y: 0, z: -4.5 }, interiorId: 'third_house' },
      ...OUTER_LANDMARKS.map((lm) => ({
        id: `obj_${lm.id}`,
        kind: 'landmark' as const,
        labelRu: lm.id,
        labelEn: lm.id,
        position: { x: lm.x, y: lm.elevation, z: lm.z },
      })),
    ],
    npcs: ['garr', 'mila', 'pukhlya', 'aunt_ro', 'watcher', 'seventh_hen'],
    events: ['evt_act1_arrival', 'evt_meadow_coop_choir', 'evt_meadow_noon_eye', 'evt_meadow_third_house'],
    storyLinks: ['21_row_pact', 'seventh_hen_anchor', 'day12_furrow_eye', 'ro_in_warmth', 'mila_mask_arc'],
    collections: [
      {
        id: 'col_meadow_artifacts',
        titleRu: 'Следы усадьбы',
        titleEn: 'Homestead Relics',
        totalItems: 8,
        rewardSummaryRu: 'Полный кабинет артефактов Тихой Поляны и ключи к финальным концовкам',
      },
    ],
    renderArchitecture: {
      geometryBuilderKey: 'quiet_meadow_live_scene',
      terrainProviderKey: 'meadow_world_layout',
      atmospherePreset: 'warm_pastoral_valley',
      activeSystems: ['farming', 'coop', 'apiary', 'knitting', 'pond_fishing', 'fox_ai', 'verlet_cloak', 'dread_post'],
      maxActiveDecorInstances: 52000,
    },
  },

  R02_OLD_VILLAGE: {
    id: 'R02_OLD_VILLAGE',
    index: 2,
    nameRu: 'Старая деревня (Бережки)',
    nameEn: 'Old Village (Berezhki)',
    subtitleRu: 'Жилой, торговый и ремесленный центр Долины',
    descriptionRu:
      'Двухтеррасный посёлок с кузницей, пекарней, ткацкой, столярной верфью, архивом писем 1994 года, звонницей и Воскресным рынком.',
    descriptionEn:
      'Two-terrace village housing the forge, bakery, loom workshop, joinery yard, 1994 mail archive, belfry, and Sunday market.',
    bounds: {
      minX: -420,
      maxX: -60,
      minZ: -150,
      maxZ: 170,
      minY: 1.0,
      maxY: 14.0,
      widthMeters: 360,
      depthMeters: 320,
    },
    transitions: [
      {
        id: 'tp_village_to_meadow',
        fromRegion: 'R02_OLD_VILLAGE',
        toRegion: 'R01_QUIET_MEADOW',
        targetTransitionId: 'tp_meadow_to_village',
        labelRu: 'Восточный выезд на Тихую Поляну',
        labelEn: 'Eastern Lane to Quiet Meadow',
        mode: 'seamless_path',
        position: { x: -64, y: 1.5, z: 8 },
        arrivalYaw: -Math.PI / 2,
        triggerRadius: 3.5,
      },
      {
        id: 'tp_village_to_forest',
        fromRegion: 'R02_OLD_VILLAGE',
        toRegion: 'R03_GREAT_FOREST',
        targetTransitionId: 'tp_forest_to_village',
        labelRu: 'Лесовозная просека в Большой лес',
        labelEn: 'Timber Track to Great Forest',
        mode: 'seamless_path',
        position: { x: -195, y: 6.0, z: -145 },
        arrivalYaw: 0,
        triggerRadius: 3.8,
      },
      {
        id: 'tp_village_to_highway',
        fromRegion: 'R02_OLD_VILLAGE',
        toRegion: 'R05_OLD_HIGHWAY',
        targetTransitionId: 'tp_highway_to_village',
        labelRu: 'Мельничный просёлок к Старому тракту',
        labelEn: 'Mill Road to Old Highway',
        mode: 'seamless_path',
        position: { x: -135, y: 2.0, z: 164 },
        arrivalYaw: Math.PI,
        triggerRadius: 3.8,
      },
    ],
    connectedRegions: ['R01_QUIET_MEADOW', 'R03_GREAT_FOREST', 'R05_OLD_HIGHWAY'],
    climate: {
      baseTempCelsius: 13,
      fogDensity: 0.006,
      windStrength: 0.45,
      humidity: 0.58,
      ambientLightHex: 0xffe2be,
      skyTintHex: 0xb8d4e8,
      geothermalWarmth: 0.45,
    },
    seasonalProfiles: makeSeasonalProfiles({
      spring: { temp: -2, tint: 0x8dc77b, water: 'flowing', routes: ['blue_linen_fair'], activities: ['smithing', 'weaving_dyes', 'sunday_market'] },
      summer: { temp: 6, tint: 0x73aa5c, water: 'flowing', routes: ['upper_terrace_belfry'], activities: ['carpentry_builds', 'herb_bakery', 'sunday_market'] },
      autumn: { temp: -3, tint: 0xd18a3f, water: 'flowing', routes: ['oct17_vigil'], activities: ['harvest_feast', 'archive_sorting', 'belfry_casting'] },
      winter: { temp: -15, tint: 0xd6e4f0, water: 'frozen', routes: ['ember_exchange'], activities: ['indoor_crafts', 'winter_baking', 'warm_clothing'] },
    }),
    objects: [
      { id: 'obj_village_market', kind: 'landmark', labelRu: 'Рыночная площадь', labelEn: 'Market Square', position: { x: -180, y: 2.0, z: 10 } },
      { id: 'obj_marfa_forge', kind: 'building', labelRu: 'Кузница Марфы', labelEn: 'Marfa’s Forge', position: { x: -150, y: 2.0, z: 68 } },
      { id: 'obj_vera_bakery', kind: 'building', labelRu: 'Пекарня Веры', labelEn: 'Vera’s Bakery', position: { x: -188, y: 2.2, z: -8 } },
      { id: 'obj_zoya_loom', kind: 'building', labelRu: 'Ткацкая Зои', labelEn: 'Zoya’s Loom', position: { x: -215, y: 2.5, z: 22 } },
      { id: 'obj_tihon_yard', kind: 'building', labelRu: 'Столярка Тихона', labelEn: 'Tikhon’s Joinery', position: { x: -245, y: 3.0, z: -20 } },
      { id: 'obj_ignat_archive', kind: 'building', labelRu: 'Архив Игната', labelEn: 'Ignat’s Mail Archive', position: { x: -270, y: 10.5, z: -45 } },
      { id: 'obj_village_belfry', kind: 'puzzle', labelRu: 'Звонница и 11 кенотафов', labelEn: 'Belfry & Eleven Cenotaphs', position: { x: -295, y: 13.0, z: -72 } },
    ],
    npcs: ['marfa_kovalchuk', 'ignat_gromov', 'vera_sinitsyna', 'tihon_beryozov', 'zoya_lapina'],
    events: ['evt_village_sunday_market', 'evt_village_belfry_casting', 'evt_village_1994_letters'],
    storyLinks: ['1994_eleven_letters', '33_nails_origin', 'third_house_1989_blueprints', 'living_loom_pattern'],
    collections: [
      {
        id: 'col_1994_letters',
        titleRu: 'Невыданные письма 1994 года',
        titleEn: 'Undelivered 1994 Letters',
        totalItems: 11,
        rewardSummaryRu: 'Закрытие кенотафов, снижение дрейфа Бережков и уникальные чертежи мастеров',
      },
    ],
    renderArchitecture: {
      geometryBuilderKey: 'village_terraced_timber_builder',
      terrainProviderKey: 'village_two_terrace_heightmap',
      atmospherePreset: 'hearth_smoke_village',
      activeSystems: ['trading_market', 'smithing', 'carpentry', 'weaving', 'cooking', 'npc_schedules'],
      maxActiveDecorInstances: 24000,
    },
  },

  R03_GREAT_FOREST: {
    id: 'R03_GREAT_FOREST',
    index: 3,
    nameRu: 'Большой лес (Шумящий Бор)',
    nameEn: 'Great Forest (Whispering Pinewood)',
    subtitleRu: 'Хвойный массив, река Светлушка и руины Верхних Ключей',
    descriptionRu:
      'Многоярусный бор с заимкой лесника, микологической хижиной Аглаи, угольной поляной, Кольцом обратных берёз и логовом лис.',
    descriptionEn:
      'Multi-canopy conifer forest with the forester’s lodge, Aglaya’s mycology cabin, charcoal clearing, Reverse Birches, and fox dens.',
    bounds: {
      minX: -360,
      maxX: 160,
      minZ: -500,
      maxZ: -60,
      minY: 4.0,
      maxY: 34.0,
      widthMeters: 520,
      depthMeters: 440,
    },
    transitions: [
      {
        id: 'tp_forest_to_meadow',
        fromRegion: 'R03_GREAT_FOREST',
        toRegion: 'R01_QUIET_MEADOW',
        targetTransitionId: 'tp_meadow_to_forest',
        labelRu: 'Южная просека к Мельнице Тихой Поляны',
        labelEn: 'Southern Track to Quiet Meadow Windmill',
        mode: 'seamless_path',
        position: { x: -28, y: 4.2, z: -64 },
        arrivalYaw: Math.PI,
        triggerRadius: 3.5,
      },
      {
        id: 'tp_forest_to_village',
        fromRegion: 'R03_GREAT_FOREST',
        toRegion: 'R02_OLD_VILLAGE',
        targetTransitionId: 'tp_village_to_forest',
        labelRu: 'Лесовозная дорога в Бережки',
        labelEn: 'Logging Track to Old Village',
        mode: 'seamless_path',
        position: { x: -195, y: 6.5, z: -152 },
        arrivalYaw: Math.PI,
        triggerRadius: 3.8,
      },
      {
        id: 'tp_forest_to_park',
        fromRegion: 'R03_GREAT_FOREST',
        toRegion: 'R06_ABANDONED_PARK',
        targetTransitionId: 'tp_park_to_forest',
        labelRu: 'Старая аллея фонарей в Заброшенный парк',
        labelEn: 'Old Lantern Alley to Abandoned Park',
        mode: 'seamless_path',
        position: { x: 152, y: 8.0, z: -195 },
        arrivalYaw: -Math.PI / 2,
        triggerRadius: 3.5,
      },
      {
        id: 'tp_forest_to_north',
        fromRegion: 'R03_GREAT_FOREST',
        toRegion: 'R07_NORTHERN_LANDS',
        targetTransitionId: 'tp_north_to_forest',
        labelRu: 'Тропа Лесника на Седой Хребет',
        labelEn: 'Forester’s Trail to Northern Lands',
        mode: 'seamless_path',
        position: { x: -65, y: 29.0, z: -494 },
        arrivalYaw: 0,
        triggerRadius: 4.0,
        accessCondition: {
          minAct: 2,
          descriptionRu: 'Горный проход открывается после разведки с лесником или с II акта',
          descriptionEn: 'Mountain trail opens in Act II or after scouting with Forester Efim',
        },
      },
    ],
    connectedRegions: ['R01_QUIET_MEADOW', 'R02_OLD_VILLAGE', 'R06_ABANDONED_PARK', 'R07_NORTHERN_LANDS'],
    climate: {
      baseTempCelsius: 9.5,
      fogDensity: 0.013,
      windStrength: 0.3,
      humidity: 0.78,
      ambientLightHex: 0xcbe0c8,
      skyTintHex: 0x9bb8b0,
      geothermalWarmth: 0.35,
    },
    seasonalProfiles: makeSeasonalProfiles({
      spring: { temp: -2, tint: 0x6ea864, water: 'high_water', routes: ['morel_hollow'], activities: ['foraging_spring', 'fox_tracking'] },
      summer: { temp: 5, tint: 0x4f874b, water: 'flowing', routes: ['luminous_spores_rain'], activities: ['mushroom_atlas', 'charcoal_burning', 'timber_hauling'] },
      autumn: { temp: -4, tint: 0xb87633, water: 'flowing', routes: ['porcini_peak'], activities: ['autumn_foraging', 'upper_springs_dig'] },
      winter: { temp: -17, tint: 0xcbdde8, water: 'frozen', routes: ['snow_tracks_fox'], activities: ['winter_embers_supply', 'ice_crossing_svetlushka'] },
    }),
    objects: [
      { id: 'obj_efim_lodge', kind: 'building', labelRu: 'Заимка Ефима', labelEn: 'Efim’s Lodge', position: { x: -85, y: 11, z: -195 } },
      { id: 'obj_aglaya_cabin', kind: 'building', labelRu: 'Хижина Аглаи', labelEn: 'Aglaya’s Cabin', position: { x: 42, y: 9.5, z: -260 } },
      { id: 'obj_fyodor_charcoal', kind: 'resource_node', labelRu: 'Угольная поляна Фёдора', labelEn: 'Fyodor’s Charcoal Clearing', position: { x: -165, y: 8, z: -170 } },
      { id: 'obj_upper_springs_ruins', kind: 'secret', labelRu: 'Руины Верхних Ключей (1841)', labelEn: 'Upper Springs Ruins (1841)', position: { x: -245, y: 18, z: -340 } },
      { id: 'obj_reverse_birches', kind: 'puzzle', labelRu: 'Кольцо обратных берёз', labelEn: 'Ring of Reverse Birches', position: { x: 18, y: 15, z: -365 } },
      { id: 'obj_fox_ridge', kind: 'landmark', labelRu: 'Лисья грива', labelEn: 'Fox Ridge', position: { x: -120, y: 13.5, z: -120 } },
    ],
    npcs: ['efim_voronov', 'aglaya_mokhovaya', 'fyodor_smolin', 'alpha_vixen'],
    events: ['evt_forest_glowing_spores', 'evt_forest_fox_trail'],
    storyLinks: ['1848_chronicle', 'pink_seedling_origin', 'mycorrhizal_cure_solstice', 'fox_anomaly_barometer'],
    collections: [
      {
        id: 'col_aglaya_atlas',
        titleRu: 'Атлас Аглаи: грибы и мхи Бора',
        titleEn: 'Aglaya’s Atlas of Fungi & Moss',
        totalItems: 12,
        rewardSummaryRu: 'Мирный грибной настой защиты для глубоких ярусов Галереи корней',
      },
    ],
    renderArchitecture: {
      geometryBuilderKey: 'conifer_ravine_forest_builder',
      terrainProviderKey: 'forest_sloped_watershed_heightmap',
      atmospherePreset: 'emerald_dappled_pinewood',
      activeSystems: ['foraging', 'fox_ai', 'charcoal_woodcraft', 'spore_bioluminescence', 'npc_schedules'],
      maxActiveDecorInstances: 38000,
    },
  },

  R04_LAKE_COUNTRY: {
    id: 'R04_LAKE_COUNTRY',
    index: 4,
    nameRu: 'Озёрный край (Зеркальные Плёсы)',
    nameEn: 'Lake Country (Mirror Shallows)',
    subtitleRu: 'Озеро Зеркальное, верфь, гончарня и Карстовый грот',
    descriptionRu:
      'Восточный озёрный край с глубоким ледниковым озером, островами, паромной верфью, гончарной слободкой, рыбацкими пирсами и метеостанцией.',
    descriptionEn:
      'Eastern lake basin featuring glacial Mirror Lake, islands, ferry boatyard, pottery kilns, fishing piers, and hydrological station.',
    bounds: {
      minX: 60,
      maxX: 540,
      minZ: -160,
      maxZ: 260,
      minY: -4.0,
      maxY: 11.0,
      widthMeters: 480,
      depthMeters: 420,
    },
    transitions: [
      {
        id: 'tp_lake_to_meadow',
        fromRegion: 'R04_LAKE_COUNTRY',
        toRegion: 'R01_QUIET_MEADOW',
        targetTransitionId: 'tp_meadow_to_lake',
        labelRu: 'Арочный мостик к Тихой Поляне',
        labelEn: 'Brook Bridge to Quiet Meadow',
        mode: 'seamless_path',
        position: { x: 64, y: 0.2, z: 12 },
        arrivalYaw: Math.PI / 2,
        triggerRadius: 3.5,
      },
      {
        id: 'tp_lake_to_park',
        fromRegion: 'R04_LAKE_COUNTRY',
        toRegion: 'R06_ABANDONED_PARK',
        targetTransitionId: 'tp_park_to_lake',
        labelRu: 'Северная набережная к Ротонде Парка',
        labelEn: 'Northern Promenade to Park Rotunda',
        mode: 'seamless_path',
        position: { x: 245, y: 2.0, z: -155 },
        arrivalYaw: 0,
        triggerRadius: 3.8,
      },
      {
        id: 'tp_lake_to_highway',
        fromRegion: 'R04_LAKE_COUNTRY',
        toRegion: 'R05_OLD_HIGHWAY',
        targetTransitionId: 'tp_highway_to_lake',
        labelRu: 'Озёрный волок к Нижним Пасекам',
        labelEn: 'Lake Portage to Lower Apiaries',
        mode: 'seamless_path',
        position: { x: 145, y: 1.5, z: 252 },
        arrivalYaw: Math.PI * 0.75,
        triggerRadius: 4.0,
      },
      {
        id: 'tp_lake_grotto_to_gallery',
        fromRegion: 'R04_LAKE_COUNTRY',
        toRegion: 'R08_ROOT_GALLERY',
        targetTransitionId: 'tp_gallery_to_lake_grotto',
        labelRu: 'Карстовый грот под Затонувшим мысом',
        labelEn: 'Karst Grotto beneath Sunken Cape',
        mode: 'boat_crossing',
        position: { x: 465, y: -0.2, z: 38 },
        arrivalYaw: -Math.PI / 2,
        triggerRadius: 4.0,
        accessCondition: {
          minAct: 2,
          requiresBoat: true,
          descriptionRu: 'Доступно на лодке с фонарём или при осеннем спаде воды',
          descriptionEn: 'Accessible by rowboat with lantern or during autumn low water',
        },
      },
    ],
    connectedRegions: ['R01_QUIET_MEADOW', 'R05_OLD_HIGHWAY', 'R06_ABANDONED_PARK', 'R08_ROOT_GALLERY'],
    climate: {
      baseTempCelsius: 12,
      fogDensity: 0.015,
      windStrength: 0.55,
      humidity: 0.88,
      ambientLightHex: 0xd9ecff,
      skyTintHex: 0xa9cde6,
      geothermalWarmth: 0.5,
    },
    seasonalProfiles: makeSeasonalProfiles({
      spring: { temp: -3, tint: 0x82bf85, water: 'high_water', routes: ['first_stream_day'], activities: ['ferry_launch', 'clay_digging', 'spring_angling'] },
      summer: { temp: 6, tint: 0x6ca86e, water: 'flowing', routes: ['alder_island_boat'], activities: ['boat_navigation', 'pottery_kiln', 'hydrophone_buoys'] },
      autumn: { temp: -2, tint: 0xc88a45, water: 'low_water', routes: ['karst_grotto_low_water'], activities: ['relic_dredging', 'karst_exploration', 'smoked_fish'] },
      winter: { temp: -14, tint: 0xdcebf5, water: 'frozen', routes: ['black_ice_walk_island'], activities: ['ice_fishing', 'frozen_island_walk', 'under_ice_glimpse'] },
    }),
    objects: [
      { id: 'obj_vodov_yard', kind: 'building', labelRu: 'Лодочная верфь Водова', labelEn: 'Vodov’s Boatyard', position: { x: 135, y: 0.4, z: 32 } },
      { id: 'obj_polina_kiln', kind: 'building', labelRu: 'Гончарная слободка Полины', labelEn: 'Polina’s Pottery Kiln', position: { x: 195, y: 1.5, z: 165 } },
      { id: 'obj_danila_pier', kind: 'landmark', labelRu: 'Рыбацкий мыс Данилы', labelEn: 'Danila’s Fishing Pier', position: { x: 350, y: 0.3, z: 145 } },
      { id: 'obj_oksana_meteo', kind: 'building', labelRu: 'Метеостанция Оксаны', labelEn: 'Oksana’s Weather Station', position: { x: 320, y: 10.2, z: -95 } },
      { id: 'obj_alder_island', kind: 'secret', labelRu: 'Остров Ольховый', labelEn: 'Alder Island', position: { x: 290, y: 1.2, z: 18 } },
      { id: 'obj_silence_stone', kind: 'puzzle', labelRu: 'Камень Тишины', labelEn: 'Stone of Silence', position: { x: 395, y: 2.5, z: -20 } },
    ],
    npcs: ['arseny_vodov', 'polina_zhemchugova', 'danila_shchukin', 'oksana_beregovaya'],
    events: ['evt_lake_first_stream_day', 'evt_lake_karst_low_water', 'evt_lake_frozen_crossing'],
    storyLinks: ['1994_empty_boats', 'mila_25th_cup_and_mask', 'giant_tooth_origin', 'hydrophone_knitting_signal'],
    collections: [
      {
        id: 'col_lake_relics',
        titleRu: 'Дно Зеркального (рыбы и реликвии)',
        titleEn: 'Mirror Lake Catch & Relics',
        totalItems: 20,
        rewardSummaryRu: 'Зеркальный голец, трое часов на 17:00 и маршрут пустых лодок 1994 года',
      },
    ],
    renderArchitecture: {
      geometryBuilderKey: 'lake_basin_shores_and_islands_builder',
      terrainProviderKey: 'lake_bathymetry_heightmap',
      atmospherePreset: 'reflective_mist_lake',
      activeSystems: ['advanced_fishing', 'boat_navigation', 'pottery_craft', 'hydrophone_acoustics', 'water_level_seasons'],
      maxActiveDecorInstances: 22000,
    },
  },

  R05_OLD_HIGHWAY: {
    id: 'R05_OLD_HIGHWAY',
    index: 5,
    nameRu: 'Старый тракт и Нижние Пасеки',
    nameEn: 'Old Highway & Lower Apiaries',
    subtitleRu: 'Погребённая почта, диспетчерская и Южный перевал',
    descriptionRu:
      'Южный выезд из котловины с полустанком Нижние Пасеки, расписанием 1994 года, закусочной Клавдии, автодвором Степана и оползнем на перевале.',
    descriptionEn:
      'Southern valley road with Lower Apiaries stop, 1994 timetable, Klavdia’s diner, Stepan’s garage, and the Southern Pass landslide.',
    bounds: {
      minX: -220,
      maxX: 240,
      minZ: 60,
      maxZ: 420,
      minY: -2.0,
      maxY: 18.0,
      widthMeters: 460,
      depthMeters: 360,
    },
    transitions: [
      {
        id: 'tp_highway_to_meadow',
        fromRegion: 'R05_OLD_HIGHWAY',
        toRegion: 'R01_QUIET_MEADOW',
        targetTransitionId: 'tp_meadow_to_highway',
        labelRu: 'Северный просёлок к Тихой Поляне',
        labelEn: 'Northern Lane to Quiet Meadow',
        mode: 'seamless_path',
        position: { x: 0, y: 0, z: 64 },
        arrivalYaw: 0,
        triggerRadius: 3.8,
      },
      {
        id: 'tp_highway_to_village',
        fromRegion: 'R05_OLD_HIGHWAY',
        toRegion: 'R02_OLD_VILLAGE',
        targetTransitionId: 'tp_village_to_highway',
        labelRu: 'Мельничный просёлок в Бережки',
        labelEn: 'Mill Road to Old Village',
        mode: 'seamless_path',
        position: { x: -135, y: 2.0, z: 168 },
        arrivalYaw: 0,
        triggerRadius: 3.8,
      },
      {
        id: 'tp_highway_to_lake',
        fromRegion: 'R05_OLD_HIGHWAY',
        toRegion: 'R04_LAKE_COUNTRY',
        targetTransitionId: 'tp_lake_to_highway',
        labelRu: 'Озёрный волок к южному берегу Зеркального',
        labelEn: 'Lake Portage to Mirror Lake South Shore',
        mode: 'seamless_path',
        position: { x: 145, y: 1.5, z: 256 },
        arrivalYaw: -Math.PI * 0.25,
        triggerRadius: 4.0,
      },
    ],
    connectedRegions: ['R01_QUIET_MEADOW', 'R02_OLD_VILLAGE', 'R04_LAKE_COUNTRY'],
    climate: {
      baseTempCelsius: 13.5,
      fogDensity: 0.011,
      windStrength: 0.72,
      humidity: 0.45,
      ambientLightHex: 0xf7dfc2,
      skyTintHex: 0xc2cfd8,
      geothermalWarmth: 0.2,
    },
    seasonalProfiles: makeSeasonalProfiles({
      spring: { temp: -1, tint: 0xa4b87c, water: 'flowing', routes: ['pass_mud_track'], activities: ['external_supply_orders', 'vehicle_repair'] },
      summer: { temp: 7, tint: 0x9aa368, water: 'low_water', routes: ['pass_overlook_trail'], activities: ['trade_shipments', 'lower_hive_search'] },
      autumn: { temp: -3, tint: 0xc79250, water: 'flowing', routes: ['oct17_1700_manifestation'], activities: ['post_office_archive', '1700_watch'] },
      winter: { temp: -16, tint: 0xd0dce6, water: 'frozen', routes: ['snowbound_pass'], activities: ['diner_warmth', 'winter_mail_sorting'] },
    }),
    objects: [
      { id: 'obj_buried_post_office', kind: 'interior_door', labelRu: 'Погребённое почтовое отделение', labelEn: 'Buried Post Office', position: { x: -18, y: 0, z: 195 }, interiorId: 'post_office' },
      { id: 'obj_klavdia_diner', kind: 'building', labelRu: 'Закусочная «У Перевала»', labelEn: 'Klavdia’s Roadside Diner', position: { x: 26, y: 0.5, z: 215 } },
      { id: 'obj_stepan_garage', kind: 'building', labelRu: 'Автодвор Степана', labelEn: 'Stepan’s Garage', position: { x: -45, y: 1.0, z: 245 } },
      { id: 'obj_lower_apiaries_ruin', kind: 'secret', labelRu: 'Заросшие Нижние ульи', labelEn: 'Overgrown Lower Hives', position: { x: 82, y: 4.5, z: 185 } },
      { id: 'obj_southern_pass_landslide', kind: 'puzzle', labelRu: 'Оползень на столбе «0»', labelEn: 'Milepost 0 Landslide', position: { x: 4, y: 17.5, z: 405 } },
    ],
    npcs: ['klavdia_streltsova', 'stepan_kolyosny', 'nikolay_conductor'],
    events: ['evt_highway_1700_bus_echo', 'evt_highway_conductor_11'],
    storyLinks: ['lower_apiaries_arc', '1994_timetable_ro_hand', 'conductor_11_ledger', 'southern_pass_conflict'],
    collections: [
      {
        id: 'col_highway_stamps',
        titleRu: 'Штемпели и билеты эпох',
        titleEn: 'Stamps & Tickets of the Eras',
        totalItems: 9,
        rewardSummaryRu: 'Доступ к скрытой сортировочной и закрытие ведомости рейса 17:00',
      },
    ],
    renderArchitecture: {
      geometryBuilderKey: 'old_highway_bus_depot_builder',
      terrainProviderKey: 'highway_pass_elevation_heightmap',
      atmospherePreset: 'windswept_dusk_road',
      activeSystems: ['external_trade', 'mail_archive', '1700_echo_trigger', 'pass_state_evolution', 'npc_schedules'],
      maxActiveDecorInstances: 16000,
    },
  },

  R06_ABANDONED_PARK: {
    id: 'R06_ABANDONED_PARK',
    index: 6,
    nameRu: 'Заброшенный парк («Тихий Сквер»)',
    nameEn: 'Abandoned Park (Quiet Square)',
    subtitleRu: 'Карусель 1954 года, музыкальный павильон и фотолаборатория',
    descriptionRu:
      'Заросший сиренью и плющом террасный парк с музыкальным павильоном маэстро Соловьёва, стеклянной оранжереей Инны и мастерской Бориса.',
    descriptionEn:
      'Overgrown 1954 terraced park with Solovyov’s music pavilion, Inna’s glass conservatory darkroom, and Boris’s carousel workshop.',
    bounds: {
      minX: 60,
      maxX: 400,
      minZ: -450,
      maxZ: -150,
      minY: 2.0,
      maxY: 16.0,
      widthMeters: 340,
      depthMeters: 300,
    },
    transitions: [
      {
        id: 'tp_park_to_meadow',
        fromRegion: 'R06_ABANDONED_PARK',
        toRegion: 'R01_QUIET_MEADOW',
        targetTransitionId: 'tp_meadow_to_park',
        labelRu: 'Калитка 1954 года к Яблоневому саду',
        labelEn: '1954 Gate to Quiet Meadow Orchard',
        mode: 'seamless_path',
        position: { x: 66, y: 2.2, z: -158 },
        arrivalYaw: -Math.PI * 0.25,
        triggerRadius: 3.2,
      },
      {
        id: 'tp_park_to_forest',
        fromRegion: 'R06_ABANDONED_PARK',
        toRegion: 'R03_GREAT_FOREST',
        targetTransitionId: 'tp_forest_to_park',
        labelRu: 'Западная аллея фонарей в Большой лес',
        labelEn: 'Lantern Alley to Great Forest',
        mode: 'seamless_path',
        position: { x: 66, y: 8.0, z: -205 },
        arrivalYaw: Math.PI / 2,
        triggerRadius: 3.5,
      },
      {
        id: 'tp_park_to_lake',
        fromRegion: 'R06_ABANDONED_PARK',
        toRegion: 'R04_LAKE_COUNTRY',
        targetTransitionId: 'tp_lake_to_park',
        labelRu: 'Спуск от Ротонды к Озеру Зеркальному',
        labelEn: 'Rotunda Steps to Mirror Lake',
        mode: 'seamless_path',
        position: { x: 245, y: 2.2, z: -158 },
        arrivalYaw: Math.PI,
        triggerRadius: 3.8,
      },
      {
        id: 'tp_park_to_north',
        fromRegion: 'R06_ABANDONED_PARK',
        toRegion: 'R07_NORTHERN_LANDS',
        targetTransitionId: 'tp_north_to_park',
        labelRu: 'Каменная лестница в предгорья Седого Хребта',
        labelEn: 'Stone Staircase to Northern Foothills',
        mode: 'seamless_path',
        position: { x: 230, y: 15.8, z: -444 },
        arrivalYaw: 0,
        triggerRadius: 3.8,
        accessCondition: {
          minAct: 2,
          descriptionRu: 'Северный подъём расчищается во II акте',
          descriptionEn: 'Northern stair becomes accessible in Act II',
        },
      },
    ],
    connectedRegions: ['R01_QUIET_MEADOW', 'R03_GREAT_FOREST', 'R04_LAKE_COUNTRY', 'R07_NORTHERN_LANDS'],
    climate: {
      baseTempCelsius: 12.5,
      fogDensity: 0.009,
      windStrength: 0.25,
      humidity: 0.72,
      ambientLightHex: 0xffe4d6,
      skyTintHex: 0xb7cde0,
      geothermalWarmth: 0.4,
    },
    seasonalProfiles: makeSeasonalProfiles({
      spring: { temp: -2, tint: 0x9987c2, water: 'flowing', routes: ['lilac_gazebo'], activities: ['conservatory_roses', 'film_photography'] },
      summer: { temp: 6, tint: 0x6ca36b, water: 'flowing', routes: ['lantern_carousel_night'], activities: ['carousel_restore', 'summer_cinema', 'music_tuning'] },
      autumn: { temp: -3, tint: 0xd48e48, water: 'flowing', routes: ['gold_linden_alleys'], activities: ['darkroom_archive', 'antique_trading'] },
      winter: { temp: -15, tint: 0xd7e3ee, water: 'frozen', routes: ['warm_conservatory_pipe'], activities: ['conservatory_sanctuary', 'music_box_craft'] },
    }),
    objects: [
      { id: 'obj_park_carousel', kind: 'puzzle', labelRu: 'Центральная карусель', labelEn: 'Central Carousel', position: { x: 225, y: 6.5, z: -290 } },
      { id: 'obj_music_pavilion', kind: 'building', labelRu: 'Музыкальный павильон Соловьёва', labelEn: 'Solovyov’s Music Pavilion', position: { x: 175, y: 8.0, z: -255 } },
      { id: 'obj_glass_conservatory', kind: 'building', labelRu: 'Оранжерея и фотолаборатория Инны', labelEn: 'Inna’s Conservatory & Darkroom', position: { x: 290, y: 7.5, z: -320 } },
      { id: 'obj_summer_cinema', kind: 'secret', labelRu: 'Летний кинотеатр (плёнка 1966)', labelEn: 'Summer Cinema (1966 Reel)', position: { x: 165, y: 11.0, z: -365 } },
    ],
    npcs: ['lev_solovyov', 'inna_steklova', 'boris_karuselny'],
    events: ['evt_park_lantern_festival', 'evt_park_waltz_retune'],
    storyLinks: ['waltz_loop_cure', '1966_vera_film_reel', 'double_exposure_photos', 'suitcase_11_secret'],
    collections: [
      {
        id: 'col_park_reels',
        titleRu: 'Старые пластинки и плёнки Сквера',
        titleEn: 'Park Records & Film Reels',
        totalItems: 10,
        rewardSummaryRu: 'Размыкающая мелодия вальса и фотовыставка «Живая Долина»',
      },
    ],
    renderArchitecture: {
      geometryBuilderKey: 'terrace_park_wrought_iron_builder',
      terrainProviderKey: 'park_amphitheater_heightmap',
      atmospherePreset: 'melancholic_lilac_amber',
      activeSystems: ['film_photography', 'music_tuning', 'interior_antiques', 'projection_echoes', 'npc_schedules'],
      maxActiveDecorInstances: 20000,
    },
  },

  R07_NORTHERN_LANDS: {
    id: 'R07_NORTHERN_LANDS',
    index: 7,
    nameRu: 'Северные земли (Седой Хребет)',
    nameEn: 'Northern Lands (Hoarfrost Ridge)',
    subtitleRu: 'Обсерватория «Горизонт-4», ледник и буровая штольня № 4',
    descriptionRu:
      'Высокогорное плато с панорамным обзором всей Долины, обсерваторией Ксении Леднёвой, ледником Холодного Истока и законсервированной штольней 1978 года.',
    descriptionEn:
      'High-altitude plateau overlooking the whole Valley, housing Ksenia’s Observatory, Cold Source glacier, and the sealed 1978 Borehole Shaft #4.',
    bounds: {
      minX: -180,
      maxX: 260,
      minZ: -880,
      maxZ: -500,
      minY: 28.0,
      maxY: 82.0,
      widthMeters: 440,
      depthMeters: 380,
    },
    transitions: [
      {
        id: 'tp_north_to_forest',
        fromRegion: 'R07_NORTHERN_LANDS',
        toRegion: 'R03_GREAT_FOREST',
        targetTransitionId: 'tp_forest_to_north',
        labelRu: 'Спуск по Тропе Лесника в Большой лес',
        labelEn: 'Forester’s Trail down to Great Forest',
        mode: 'seamless_path',
        position: { x: -65, y: 29.5, z: -506 },
        arrivalYaw: Math.PI,
        triggerRadius: 4.0,
      },
      {
        id: 'tp_north_to_park',
        fromRegion: 'R07_NORTHERN_LANDS',
        toRegion: 'R06_ABANDONED_PARK',
        targetTransitionId: 'tp_park_to_north',
        labelRu: 'Каменная лестница к Заброшенному парку',
        labelEn: 'Stone Staircase down to Abandoned Park',
        mode: 'seamless_path',
        position: { x: 230, y: 31.0, z: -506 },
        arrivalYaw: Math.PI,
        triggerRadius: 3.8,
      },
      {
        id: 'tp_north_shaft_to_gallery',
        fromRegion: 'R07_NORTHERN_LANDS',
        toRegion: 'R08_ROOT_GALLERY',
        targetTransitionId: 'tp_gallery_to_north_shaft',
        labelRu: 'Буровая штольня № 4 (1978)',
        labelEn: 'Borehole Shaft #4 (1978)',
        mode: 'tunnel_gate',
        position: { x: 112, y: 52.0, z: -740 },
        arrivalYaw: Math.PI,
        triggerRadius: 3.2,
        accessCondition: {
          minAct: 3,
          requiredConsequences: ['shaft_4_opened'],
          descriptionRu: 'Штольня № 4 открывается в III акте решением с Ксенией Леднёвой',
          descriptionEn: 'Shaft #4 opens in Act III via Ksenia Lednyova’s research line',
        },
      },
    ],
    connectedRegions: ['R03_GREAT_FOREST', 'R06_ABANDONED_PARK', 'R08_ROOT_GALLERY'],
    accessCondition: {
      minAct: 2,
      descriptionRu: 'Доступно со II акта (в холодные сезоны рекомендуется тёплая одежда или свитер)',
      descriptionEn: 'Accessible from Act II (warm clothing or knitted sweater recommended in cold seasons)',
    },
    climate: {
      baseTempCelsius: 3,
      fogDensity: 0.005,
      windStrength: 0.88,
      humidity: 0.52,
      ambientLightHex: 0xdceeff,
      skyTintHex: 0x89b3d9,
      geothermalWarmth: 0.05,
    },
    seasonalProfiles: makeSeasonalProfiles({
      spring: { temp: -5, tint: 0x8da199, water: 'high_water', routes: ['meltwater_cascades'], activities: ['seismic_calibration', 'crystal_gathering'] },
      summer: { temp: 6, tint: 0x7b9e78, water: 'flowing', routes: ['cold_source_ice_niche'], activities: ['glacier_excavation', 'tape_decoding', 'valley_panorama'] },
      autumn: { temp: -8, tint: 0xa68963, water: 'low_water', routes: ['clear_shadow_triangulation'], activities: ['stone_circle_alignment', 'archive_research'] },
      winter: { temp: -22, tint: 0xe6f2fa, water: 'frozen', routes: ['arctic_expedition'], activities: ['cold_survival_sweater', 'deep_shaft_descent'] },
    }),
    objects: [
      { id: 'obj_observatory_h4', kind: 'building', labelRu: 'Обсерватория «Горизонт-4»', labelEn: 'Horizon-4 Observatory', position: { x: 45, y: 64, z: -690 } },
      { id: 'obj_borehole_shaft_4', kind: 'puzzle', labelRu: 'Буровая штольня № 4', labelEn: 'Borehole Shaft #4', position: { x: 112, y: 52, z: -740 } },
      { id: 'obj_cold_source_grotto', kind: 'secret', labelRu: 'Ледниковый грот «Холодный Исток»', labelEn: 'Cold Source Ice Grotto', position: { x: -42, y: 76, z: -835 } },
      { id: 'obj_ancient_stone_circle', kind: 'landmark', labelRu: 'Каменный круг межевых знаков', labelEn: 'Ancient Boundary Stone Circle', position: { x: 165, y: 58, z: -610 } },
    ],
    npcs: ['ksenia_lednyova'],
    events: ['evt_north_summer_glacier_niche', 'evt_north_tape_decode'],
    storyLinks: ['horizon4_1974_1986_logs', 'aunt_ro_tape_decode', 'scientific_unravel_or_symbiosis'],
    collections: [
      {
        id: 'col_horizon4_cores',
        titleRu: 'Керны и кристаллы Горизонта-4',
        titleEn: 'Horizon-4 Cores & Crystals',
        totalItems: 8,
        rewardSummaryRu: 'Точная карта границ корневой сети и научные ключи IV акта',
      },
    ],
    renderArchitecture: {
      geometryBuilderKey: 'alpine_ridge_observatory_builder',
      terrainProviderKey: 'northern_glacier_heightmap',
      atmospherePreset: 'crisp_alpine_panorama',
      activeSystems: ['cold_exposure', 'tape_decoder', 'seismograph', 'glacier_seasons', 'npc_schedules'],
      maxActiveDecorInstances: 14000,
    },
  },

  R08_ROOT_GALLERY: {
    id: 'R08_ROOT_GALLERY',
    index: 8,
    nameRu: 'Галерея корней',
    nameEn: 'Root Gallery',
    subtitleRu: 'Подземное сердце Долины · Трёхъярусная корневая сводня',
    descriptionRu:
      'Тёплые подземные карстовые залы под Тихой Поляной и Озером с янтарными корневыми арками, Алтарём Семи Перьев, залами 1994 года и Сердцевиной Семени.',
    descriptionEn:
      'Warm subterranean karst vaults beneath Quiet Meadow and Mirror Lake with amber root arches, Seven Feathers Altar, 1994 halls, and the Solstice Seed Core.',
    bounds: {
      minX: -190,
      maxX: 190,
      minZ: -180,
      maxZ: 180,
      minY: -32.0,
      maxY: -6.0,
      widthMeters: 380,
      depthMeters: 360,
    },
    transitions: [
      {
        id: 'tp_gallery_to_meadow_pond',
        fromRegion: 'R08_ROOT_GALLERY',
        toRegion: 'R01_QUIET_MEADOW',
        targetTransitionId: 'tp_meadow_pond_to_gallery',
        labelRu: 'Подъём к проталине Фермерского пруда',
        labelEn: 'Ascent to Farm Pond Thaw',
        mode: 'vertical_descent',
        position: { x: 8, y: -8, z: 5 },
        arrivalYaw: Math.PI,
        triggerRadius: 2.8,
      },
      {
        id: 'tp_gallery_to_meadow_cellar',
        fromRegion: 'R08_ROOT_GALLERY',
        toRegion: 'R01_QUIET_MEADOW',
        targetTransitionId: 'tp_meadow_cellar_to_gallery',
        labelRu: 'Дверь в Погреб Дома Ро',
        labelEn: 'Door up to Ro’s Cellar',
        mode: 'vertical_descent',
        position: { x: -4, y: -7, z: -7 },
        arrivalYaw: 0,
        triggerRadius: 2.5,
      },
      {
        id: 'tp_gallery_to_lake_grotto',
        fromRegion: 'R08_ROOT_GALLERY',
        toRegion: 'R04_LAKE_COUNTRY',
        targetTransitionId: 'tp_lake_grotto_to_gallery',
        labelRu: 'Подводный выход к Карстовому гроту Зеркального',
        labelEn: 'Exit to Mirror Lake Karst Grotto',
        mode: 'boat_crossing',
        position: { x: 165, y: -15, z: 24 },
        arrivalYaw: Math.PI / 2,
        triggerRadius: 3.5,
      },
      {
        id: 'tp_gallery_to_north_shaft',
        fromRegion: 'R08_ROOT_GALLERY',
        toRegion: 'R07_NORTHERN_LANDS',
        targetTransitionId: 'tp_north_shaft_to_gallery',
        labelRu: 'Подъём по буровой штольне № 4',
        labelEn: 'Ascent up Borehole Shaft #4',
        mode: 'tunnel_gate',
        position: { x: 48, y: -16, z: -165 },
        arrivalYaw: 0,
        triggerRadius: 3.2,
      },
    ],
    connectedRegions: ['R01_QUIET_MEADOW', 'R04_LAKE_COUNTRY', 'R07_NORTHERN_LANDS'],
    accessCondition: {
      descriptionRu: 'Доступно через любой из 4 физических входов (Пруд, Погреб, Карстовый грот, Штольня № 4)',
      descriptionEn: 'Accessible via any of 4 entrances (Pond Thaw, Cellar, Karst Grotto, Shaft #4)',
    },
    climate: {
      baseTempCelsius: 13.5,
      fogDensity: 0.022,
      windStrength: 0.08,
      humidity: 0.9,
      ambientLightHex: 0xffb366,
      skyTintHex: 0x261a12,
      geothermalWarmth: 1.0,
    },
    seasonalProfiles: makeSeasonalProfiles({
      spring: { temp: 0, tint: 0xd99b4e, water: 'geothermal', routes: ['tier1_vestibule'], activities: ['root_exploration', 'ember_braziers'] },
      summer: { temp: 1, tint: 0xe3a654, water: 'geothermal', routes: ['tier2_unfinished_halls'], activities: ['imprint_rooms', 'amber_harvest'] },
      autumn: { temp: 0, tint: 0xcf8c3c, water: 'geothermal', routes: ['chamber_11_1994'], activities: ['eleven_release_path', 'grotto_entry'] },
      winter: { temp: -1, tint: 0xf0b86b, water: 'geothermal', routes: ['tier3_solstice_core'], activities: ['winter_solstice_ritual', 'seven_feathers_altar'] },
    }),
    objects: [
      { id: 'obj_seven_feathers_altar', kind: 'puzzle', labelRu: 'Алтарь Семи Перьев', labelEn: 'Seven Feathers Altar', position: { x: 14, y: -10, z: 12 }, interiorId: 'root_gallery' },
      { id: 'obj_hall_1994_suitcases', kind: 'secret', labelRu: 'Зал 1994 года (11 чемоданов)', labelEn: '1994 Hall (Eleven Suitcases)', position: { x: -45, y: -18, z: 68 } },
      { id: 'obj_solstice_seed_core', kind: 'landmark', labelRu: 'Сердцевина Живого Семени', labelEn: 'Solstice Seed Core', position: { x: 0, y: -28, z: 0 } },
    ],
    npcs: ['vera_vesnova'],
    events: ['evt_gallery_seven_feathers', 'evt_gallery_solstice_core'],
    storyLinks: ['1969_vera_farewell', 'seven_hens_origin', 'eleven_release', 'all_six_endings_climax'],
    collections: [
      {
        id: 'col_amber_imprints',
        titleRu: 'Янтарные отпечатки семи эпох',
        titleEn: 'Amber Imprints of Seven Eras',
        totalItems: 7,
        rewardSummaryRu: 'Полная хроника Долины в янтарном воске и глубокое понимание финала',
      },
    ],
    renderArchitecture: {
      geometryBuilderKey: 'subterranean_root_cathedral_builder',
      terrainProviderKey: 'root_gallery_3tier_vault_heightmap',
      atmospherePreset: 'warm_amber_subterranean_2350k',
      activeSystems: ['living_warmth_embers', 'brazier_puzzle', 'imprint_halls', 'solstice_core'],
      maxActiveDecorInstances: 10000,
    },
  },
};

export function getRegionDefinition(regionId: RegionId): RegionDefinition {
  return WORLD_REGISTRY[regionId];
}

export function getAllRegionDefinitions(): readonly RegionDefinition[] {
  return REGION_IDS.map((id) => WORLD_REGISTRY[id]);
}

export function getTransitionPoint(transitionId: TransitionPointId): RegionTransitionPoint | undefined {
  for (let i = 0; i < REGION_IDS.length; i++) {
    const region = WORLD_REGISTRY[REGION_IDS[i]];
    for (let j = 0; j < region.transitions.length; j++) {
      if (region.transitions[j].id === transitionId) {
        return region.transitions[j];
      }
    }
  }
  return undefined;
}

export function createInitialRegionState(regionId: RegionId): RegionState {
  const def = WORLD_REGISTRY[regionId];
  const discoveredCollections: Partial<Record<CollectionId, string[]>> = {};
  for (const col of def.collections) {
    discoveredCollections[col.id] = [];
  }
  return {
    regionId,
    unlocked: regionId === 'R01_QUIET_MEADOW' || regionId === 'R02_OLD_VILLAGE' || regionId === 'R03_GREAT_FOREST' || regionId === 'R04_LAKE_COUNTRY' || regionId === 'R05_OLD_HIGHWAY' || regionId === 'R06_ABANDONED_PARK',
    visited: regionId === 'R01_QUIET_MEADOW',
    visitCount: regionId === 'R01_QUIET_MEADOW' ? 1 : 0,
    localDriftOffset: 0,
    discoveredObjects: [],
    discoveredCollections,
    solvedPuzzles: [],
    activeModifications: [],
    lastVisitedDay: regionId === 'R01_QUIET_MEADOW' ? 1 : null,
    runtimeSnapshot: {},
  };
}

export function createAllInitialRegionStates(): Record<RegionId, RegionState> {
  const out = {} as Record<RegionId, RegionState>;
  for (const id of REGION_IDS) {
    out[id] = createInitialRegionState(id);
  }
  return out;
}

export interface AccessEvaluationResult {
  allowed: boolean;
  reasonRu?: string;
  reasonEn?: string;
}

/**
 * Evaluates whether a region or transition gate is currently passable given GlobalWorldState
 * and optional legacy artifacts/ember state.
 */
export function evaluateRegionAccess(
  condition: RegionAccessCondition | undefined,
  world: Pick<GlobalWorldState, 'act' | 'time' | 'rootMemory' | 'consequences' | 'storyFlags' | 'inventory'>,
  extra?: { artifacts?: readonly string[]; carryingEmber?: boolean }
): AccessEvaluationResult {
  if (!condition) return { allowed: true };

  if (condition.minAct !== undefined && world.act < condition.minAct) {
    return { allowed: false, reasonRu: condition.descriptionRu, reasonEn: condition.descriptionEn };
  }
  if (condition.requiredSeasons && !condition.requiredSeasons.includes(world.time.season)) {
    return { allowed: false, reasonRu: condition.descriptionRu, reasonEn: condition.descriptionEn };
  }
  if (condition.minRootMemoryDrift !== undefined && world.rootMemory.driftLevel < condition.minRootMemoryDrift) {
    return { allowed: false, reasonRu: condition.descriptionRu, reasonEn: condition.descriptionEn };
  }
  if (condition.requiredConsequences) {
    for (const c of condition.requiredConsequences) {
      if (!world.consequences.includes(c)) {
        return { allowed: false, reasonRu: condition.descriptionRu, reasonEn: condition.descriptionEn };
      }
    }
  }
  if (condition.requiredFlags) {
    for (const f of condition.requiredFlags) {
      if (!world.storyFlags.includes(f)) {
        return { allowed: false, reasonRu: condition.descriptionRu, reasonEn: condition.descriptionEn };
      }
    }
  }
  if (condition.requiredArtifacts) {
    const owned = extra?.artifacts ?? [];
    for (const art of condition.requiredArtifacts) {
      if (!owned.includes(art)) {
        return { allowed: false, reasonRu: condition.descriptionRu, reasonEn: condition.descriptionEn };
      }
    }
  }
  if (condition.requiresBoat && !world.inventory.hasBoat) {
    return { allowed: false, reasonRu: condition.descriptionRu, reasonEn: condition.descriptionEn };
  }
  if (condition.requiresWarmClothing && !world.inventory.hasWarmClothing) {
    return { allowed: false, reasonRu: condition.descriptionRu, reasonEn: condition.descriptionEn };
  }
  if (condition.requiresLiveEmber && !extra?.carryingEmber) {
    return { allowed: false, reasonRu: condition.descriptionRu, reasonEn: condition.descriptionEn };
  }

  return { allowed: true };
}

/**
 * Validates static structural integrity of WORLD_REGISTRY:
 * - all 8 regions present and uniquely indexed
 * - every transition target exists and points symmetrically back
 * - every connectedRegion matches transition destinations
 * - all 8 collections and 4 seasons exist across regions
 * - each region specifies a distinct geometryBuilderKey & terrainProviderKey (no cloned scenes)
 */
export function validateWorldRegistryIntegrity(): string[] {
  const errors: string[] = [];
  const builderKeys = new Set<string>();
  const terrainKeys = new Set<string>();
  const seenCollections = new Set<CollectionId>();

  for (const id of REGION_IDS) {
    const def = WORLD_REGISTRY[id];
    if (!def) {
      errors.push(`Missing region definition: ${id}`);
      continue;
    }
    if (builderKeys.has(def.renderArchitecture.geometryBuilderKey)) {
      errors.push(`Duplicate geometryBuilderKey on ${id}`);
    }
    builderKeys.add(def.renderArchitecture.geometryBuilderKey);
    if (terrainKeys.has(def.renderArchitecture.terrainProviderKey)) {
      errors.push(`Duplicate terrainProviderKey on ${id}`);
    }
    terrainKeys.add(def.renderArchitecture.terrainProviderKey);

    for (const season of SEASON_IDS) {
      if (!def.seasonalProfiles[season]) {
        errors.push(`Missing seasonal profile ${season} on ${id}`);
      }
    }
    for (const col of def.collections) {
      seenCollections.add(col.id);
    }

    const transitionTargets = new Set<RegionId>();
    for (const tp of def.transitions) {
      if (tp.fromRegion !== id) {
        errors.push(`Transition ${tp.id} has mismatched fromRegion ${tp.fromRegion} != ${id}`);
      }
      transitionTargets.add(tp.toRegion);
      const target = getTransitionPoint(tp.targetTransitionId);
      if (!target) {
        errors.push(`Transition ${tp.id} references missing target ${tp.targetTransitionId}`);
      } else if (target.fromRegion !== tp.toRegion || target.toRegion !== id || target.targetTransitionId !== tp.id) {
        errors.push(`Transition pair mismatch: ${tp.id} <-> ${tp.targetTransitionId}`);
      }
    }

    for (const conn of def.connectedRegions) {
      if (!transitionTargets.has(conn)) {
        errors.push(`Region ${id} declares connectedRegion ${conn} without any transition point`);
      }
    }
  }

  for (const colId of COLLECTION_IDS) {
    if (!seenCollections.has(colId)) {
      errors.push(`Collection ${colId} not registered in any region`);
    }
  }

  return errors;
}
