import type {
  ArtifactId,
  CampaignMode,
  DayPhase,
  EndingType,
  GameSimulationState,
  InteriorId,
  SaveProgress,
} from '../game/types';

export const REGION_IDS = [
  'R01_QUIET_MEADOW',
  'R02_OLD_VILLAGE',
  'R03_GREAT_FOREST',
  'R04_LAKE_COUNTRY',
  'R05_OLD_HIGHWAY',
  'R06_ABANDONED_PARK',
  'R07_NORTHERN_LANDS',
  'R08_ROOT_GALLERY',
] as const;

export type RegionId = (typeof REGION_IDS)[number];

export const NPC_IDS = [
  // Group A — Quiet Meadow Core (6)
  'garr',
  'mila',
  'pukhlya',
  'aunt_ro',
  'watcher',
  'seventh_hen',
  // Group B — Old Village / Berezhki (5)
  'marfa_kovalchuk',
  'ignat_gromov',
  'vera_sinitsyna',
  'tihon_beryozov',
  'zoya_lapina',
  // Group C — Great Forest (4)
  'efim_voronov',
  'aglaya_mokhovaya',
  'fyodor_smolin',
  'alpha_vixen',
  // Group D — Lake Country (4)
  'arseny_vodov',
  'polina_zhemchugova',
  'danila_shchukin',
  'oksana_beregovaya',
  // Group E — Old Highway & Lower Apiaries (3)
  'klavdia_streltsova',
  'stepan_kolyosny',
  'nikolay_conductor',
  // Group F — Abandoned Park (3)
  'lev_solovyov',
  'inna_steklova',
  'boris_karuselny',
  // Group G — Northern Lands & Root Gallery (2)
  'ksenia_lednyova',
  'vera_vesnova',
] as const;

export type NpcId = (typeof NPC_IDS)[number];

export const SEASON_IDS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type SeasonId = (typeof SEASON_IDS)[number];

export const WEATHER_IDS = [
  'clear',
  'pastel_overcast',
  'rain',
  'morning_fog',
  'snow',
  // Root Memory anomaly weather
  'soft_sky',
  'shadows_home',
  'warm_frost',
  'stillness_1700',
] as const;

export type WeatherId = (typeof WEATHER_IDS)[number];

export const ROOT_MEMORY_PHASE_IDS = [
  'phase_0_sleep',
  'phase_1_listening',
  'phase_2_bleeding',
  'phase_3_indistinguishable',
] as const;

export type RootMemoryPhaseId = (typeof ROOT_MEMORY_PHASE_IDS)[number];

export const RELATIONSHIP_AXES = ['trust', 'warmth', 'secret', 'caution', 'memory'] as const;
export type RelationshipAxis = (typeof RELATIONSHIP_AXES)[number];

export const EVENT_CATEGORIES = ['story', 'seasonal', 'weather', 'social', 'hidden'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const COLLECTION_IDS = [
  'col_meadow_artifacts',
  'col_1994_letters',
  'col_aglaya_atlas',
  'col_lake_relics',
  'col_highway_stamps',
  'col_park_reels',
  'col_horizon4_cores',
  'col_amber_imprints',
] as const;

export type CollectionId = (typeof COLLECTION_IDS)[number];

export const TRANSITION_POINT_IDS = [
  // R01 <-> R02
  'tp_meadow_to_village',
  'tp_village_to_meadow',
  // R01 <-> R03
  'tp_meadow_to_forest',
  'tp_forest_to_meadow',
  // R01 <-> R04
  'tp_meadow_to_lake',
  'tp_lake_to_meadow',
  // R01 <-> R05
  'tp_meadow_to_highway',
  'tp_highway_to_meadow',
  // R01 <-> R06
  'tp_meadow_to_park',
  'tp_park_to_meadow',
  // R01 <-> R08 (2 entrances: Pond thaw + Cellar)
  'tp_meadow_pond_to_gallery',
  'tp_gallery_to_meadow_pond',
  'tp_meadow_cellar_to_gallery',
  'tp_gallery_to_meadow_cellar',
  // R02 <-> R03
  'tp_village_to_forest',
  'tp_forest_to_village',
  // R02 <-> R05
  'tp_village_to_highway',
  'tp_highway_to_village',
  // R03 <-> R06
  'tp_forest_to_park',
  'tp_park_to_forest',
  // R03 <-> R07
  'tp_forest_to_north',
  'tp_north_to_forest',
  // R04 <-> R05
  'tp_lake_to_highway',
  'tp_highway_to_lake',
  // R04 <-> R06
  'tp_lake_to_park',
  'tp_park_to_lake',
  // R04 <-> R08 (Karst grotto)
  'tp_lake_grotto_to_gallery',
  'tp_gallery_to_lake_grotto',
  // R06 <-> R07
  'tp_park_to_north',
  'tp_north_to_park',
  // R07 <-> R08 (Borehole Shaft #4)
  'tp_north_shaft_to_gallery',
  'tp_gallery_to_north_shaft',
] as const;

export type TransitionPointId = (typeof TRANSITION_POINT_IDS)[number];

export const WORLD_DECISION_IDS = [
  'southern_pass_fate',
  'letters_1994_fate',
  'mila_mask_fate',
  'forest_logging_pact',
  'shaft_4_policy',
  'village_belfry_restored',
  'park_carousel_restored',
  'third_house_status',
  'act2_bus_choice',
] as const;

export type WorldDecisionId = (typeof WORLD_DECISION_IDS)[number];

export const WORLD_CONSEQUENCE_IDS = [
  'pass_cleared',
  'pass_kept_quiet',
  'letters_delivered_to_families',
  'letters_kept_sealed',
  'mila_unmasked',
  'belfry_rings_at_noon',
  'park_lights_restored',
  'forest_pact_signed',
  'shaft_4_opened',
  'shaft_4_sealed',
  'eleven_released',
  'root_memory_healed',
  'root_memory_severed',
] as const;

export type WorldConsequenceId = (typeof WORLD_CONSEQUENCE_IDS)[number];

export const WORLD_EVENT_IDS = [
  'evt_act1_arrival',
  'evt_meadow_coop_choir',
  'evt_meadow_noon_eye',
  'evt_meadow_third_house',
  'evt_village_sunday_market',
  'evt_village_belfry_casting',
  'evt_village_1994_letters',
  'evt_forest_glowing_spores',
  'evt_forest_fox_trail',
  'evt_lake_first_stream_day',
  'evt_lake_karst_low_water',
  'evt_lake_frozen_crossing',
  'evt_highway_1700_bus_echo',
  'evt_highway_conductor_11',
  'evt_park_lantern_festival',
  'evt_park_waltz_retune',
  'evt_north_summer_glacier_niche',
  'evt_north_tape_decode',
  'evt_gallery_seven_feathers',
  'evt_gallery_solstice_core',
] as const;

export type WorldEventId = (typeof WORLD_EVENT_IDS)[number];

export type ActNumber = 1 | 2 | 3 | 4;

export interface Vec3Tuple {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface RegionBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly minY: number;
  readonly maxY: number;
  readonly widthMeters: number;
  readonly depthMeters: number;
}

export interface RegionAccessCondition {
  readonly minAct?: ActNumber;
  readonly requiredSeasons?: readonly SeasonId[];
  readonly requiredFlags?: readonly string[];
  readonly requiredConsequences?: readonly WorldConsequenceId[];
  readonly requiredArtifacts?: readonly ArtifactId[];
  readonly minRootMemoryDrift?: number;
  readonly requiresBoat?: boolean;
  readonly requiresWarmClothing?: boolean;
  readonly requiresLiveEmber?: boolean;
  readonly descriptionRu: string;
  readonly descriptionEn: string;
}

export interface RegionTransitionPoint {
  readonly id: TransitionPointId;
  readonly fromRegion: RegionId;
  readonly toRegion: RegionId;
  readonly targetTransitionId: TransitionPointId;
  readonly labelRu: string;
  readonly labelEn: string;
  readonly mode: 'seamless_path' | 'boat_crossing' | 'vertical_descent' | 'tunnel_gate';
  readonly position: Vec3Tuple;
  readonly arrivalYaw: number;
  readonly triggerRadius: number;
  readonly accessCondition?: RegionAccessCondition;
}

export interface RegionClimateProfile {
  readonly baseTempCelsius: number;
  readonly fogDensity: number;
  readonly windStrength: number;
  readonly humidity: number;
  readonly ambientLightHex: number;
  readonly skyTintHex: number;
  readonly geothermalWarmth: number;
}

export interface RegionSeasonalProfile {
  readonly season: SeasonId;
  readonly tempOffsetCelsius: number;
  readonly foliageTintHex: number;
  readonly waterState: 'flowing' | 'high_water' | 'low_water' | 'frozen' | 'geothermal';
  readonly unlockedRoutes: readonly string[];
  readonly seasonalActivities: readonly string[];
}

export interface RegionObjectSpec {
  readonly id: string;
  readonly kind: 'landmark' | 'building' | 'interior_door' | 'resource_node' | 'puzzle' | 'secret';
  readonly labelRu: string;
  readonly labelEn: string;
  readonly position: Vec3Tuple;
  readonly interiorId?: InteriorId;
}

export interface RegionCollectionSpec {
  readonly id: CollectionId;
  readonly titleRu: string;
  readonly titleEn: string;
  readonly totalItems: number;
  readonly rewardSummaryRu: string;
}

export interface RegionRenderArchitecture {
  readonly geometryBuilderKey: string;
  readonly terrainProviderKey: string;
  readonly atmospherePreset: string;
  readonly activeSystems: readonly string[];
  readonly maxActiveDecorInstances: number;
}

export interface RegionDefinition {
  readonly id: RegionId;
  readonly index: number;
  readonly nameRu: string;
  readonly nameEn: string;
  readonly subtitleRu: string;
  readonly descriptionRu: string;
  readonly descriptionEn: string;
  readonly bounds: RegionBounds;
  readonly transitions: readonly RegionTransitionPoint[];
  readonly connectedRegions: readonly RegionId[];
  readonly accessCondition?: RegionAccessCondition;
  readonly climate: RegionClimateProfile;
  readonly seasonalProfiles: Record<SeasonId, RegionSeasonalProfile>;
  readonly objects: readonly RegionObjectSpec[];
  readonly npcs: readonly NpcId[];
  readonly events: readonly WorldEventId[];
  readonly storyLinks: readonly string[];
  readonly collections: readonly RegionCollectionSpec[];
  readonly renderArchitecture: RegionRenderArchitecture;
}

export interface RegionState {
  regionId: RegionId;
  unlocked: boolean;
  visited: boolean;
  visitCount: number;
  localDriftOffset: number;
  discoveredObjects: string[];
  discoveredCollections: Partial<Record<CollectionId, string[]>>;
  solvedPuzzles: string[];
  activeModifications: string[];
  lastVisitedDay: number | null;
  runtimeSnapshot: Record<string, number | boolean | string>;
}

export interface WorldClock {
  day: number;
  dayOfSeason: number;
  season: SeasonId;
  year: number;
  minuteOfDay: number; // 0..1439
  phase: DayPhase;
}

export interface RootMemoryState {
  driftLevel: number; // 0..1 unified drift (synchronized with computeDread)
  phase: RootMemoryPhaseId;
  legacyDreadBaseline: number;
  valleyModifier: number;
  activeAnomalies: string[];
  healed: boolean;
  severed: boolean;
  lastUpdatedDay: number;
}

export interface RelationshipScores {
  trust: number;
  warmth: number;
  secret: number;
  caution: number;
  memory: number;
}

export interface RelationshipRecord extends RelationshipScores {
  npcId: NpcId;
  unlockedMilestones: string[];
  lastInteractionDay: number | null;
}

export interface RelationshipDelta {
  trust?: number;
  warmth?: number;
  secret?: number;
  caution?: number;
  memory?: number;
}

export interface RelationshipChangeEvent {
  npcId: NpcId;
  reason: string;
  delta: RelationshipDelta;
  day: number;
  propagateToPeers?: boolean;
}

export interface NpcScheduleSlot {
  readonly startMinute: number; // inclusive, 0..1439
  readonly endMinute: number;   // exclusive, 1..1440
  readonly regionId: RegionId;
  readonly locationLabelRu: string;
  readonly position: Vec3Tuple;
  readonly activity: string;
  readonly seasons?: readonly SeasonId[];
  readonly daysOfWeek?: readonly number[]; // 0=Mon..6=Sun
  readonly indoorOnRain?: boolean;
}

export interface NpcDefinition {
  readonly id: NpcId;
  readonly identity: {
    readonly fullNameRu: string;
    readonly shortNameRu: string;
    readonly nameEn: string;
    readonly roleRu: string;
    readonly ageLabel: string;
    readonly isHuman: boolean;
    readonly isSecret: boolean;
  };
  readonly appearance: {
    readonly heightMeters: number;
    readonly rigKey: string;
    readonly visualMotifsRu: string;
  };
  readonly homeRegion: RegionId;
  readonly homeLocationRu: string;
  readonly spawnPosition: Vec3Tuple;
  readonly schedule: readonly NpcScheduleSlot[];
  readonly behavior: {
    readonly speechStyleRu: string;
    readonly habitsRu: string;
    readonly driftReactionRu: string;
  };
  readonly peerLinks: readonly { readonly peerId: NpcId; readonly bondRu: string; readonly propagationWeight: number }[];
  readonly goalsRu: string;
  readonly secretRu: string;
  readonly personalStory: {
    readonly arcTitleRu: string;
    readonly stages: readonly string[];
    readonly mysteryLinkRu: string;
  };
  readonly initialRelationships: RelationshipScores;
}

export interface NpcPersistentState {
  npcId: NpcId;
  currentRegion: RegionId;
  position: { x: number; y: number; z: number };
  yaw: number;
  currentActivity: string;
  personalStoryStage: number;
  knownSecrets: string[];
  memoryFlags: string[];
  customFlags: Record<string, boolean | number | string>;
  metPlayer: boolean;
  lastTalkDay: number | null;
}

export interface EventCondition {
  readonly minAct?: ActNumber;
  readonly maxAct?: ActNumber;
  readonly seasons?: readonly SeasonId[];
  readonly weathers?: readonly WeatherId[];
  readonly minMinute?: number;
  readonly maxMinute?: number;
  readonly minDrift?: number;
  readonly maxDrift?: number;
  readonly requiredConsequences?: readonly WorldConsequenceId[];
  readonly forbiddenConsequences?: readonly WorldConsequenceId[];
  readonly requiredCompletedEvents?: readonly WorldEventId[];
  readonly requiredArtifacts?: readonly ArtifactId[];
  readonly minRelationship?: { readonly npcId: NpcId; readonly axis: RelationshipAxis; readonly value: number };
}

export interface EventConsequenceSpec {
  readonly addConsequences?: readonly WorldConsequenceId[];
  readonly setDecisions?: Partial<Record<WorldDecisionId, string>>;
  readonly driftDelta?: number;
  readonly relationshipChanges?: readonly { readonly npcId: NpcId; readonly delta: RelationshipDelta; readonly reason: string }[];
  readonly unlockRegions?: readonly RegionId[];
  readonly storyFlag?: string;
}

export interface WorldEventDefinition {
  readonly id: WorldEventId;
  readonly category: EventCategory;
  readonly titleRu: string;
  readonly titleEn: string;
  readonly regionId: RegionId;
  readonly repeatable: boolean;
  readonly activation: EventCondition;
  readonly completionConditionRu: string;
  readonly consequences: EventConsequenceSpec;
}

export interface WorldEventProgress {
  eventId: WorldEventId;
  status: 'locked' | 'available' | 'active' | 'completed';
  progressStep: number;
  timesCompleted: number;
  lastTriggeredDay: number | null;
}

export interface InventoryItemStack {
  itemId: string;
  quantity: number;
  quality?: 'common' | 'fine' | 'heirloom' | 'anomalous';
}

export interface PlayerInventoryState {
  currency: number;
  items: InventoryItemStack[];
  tools: string[];
  unlockedRecipes: string[];
  hasBoat: boolean;
  hasWarmClothing: boolean;
}

import type { MysteryProgressState } from './mysteryEngine';

export interface GlobalWorldState {
  currentRegion: RegionId;
  playerPosition: { x: number; y: number; z: number };
  playerYaw: number;
  act: ActNumber;
  time: WorldClock;
  weather: WeatherId;
  regions: Record<RegionId, RegionState>;
  rootMemory: RootMemoryState;
  storyEvents: Record<WorldEventId, WorldEventProgress>;
  decisions: Partial<Record<WorldDecisionId, string>>;
  consequences: WorldConsequenceId[];
  storyFlags: string[];
  discoveredSecrets: string[];
  npcs: Record<NpcId, NpcPersistentState>;
  relationships: Record<NpcId, RelationshipRecord>;
  inventory: PlayerInventoryState;
  /** Non-linear investigation evidence, syntheses, hypotheses, and 4-act story graph state (Save v2 compatible) */
  mystery?: MysteryProgressState;
  /** Preserved bridge fields for seamless compatibility with existing Days 1-21 / expansions */
  activeCampaign: CampaignMode;
  ending: EndingType | null;
}

export interface LegacyBridgeSnapshot {
  saveProgress: SaveProgress;
  activeRun: GameSimulationState | null;
}
