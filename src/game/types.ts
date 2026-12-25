export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export type Difficulty = 'story' | 'classic' | 'dread';

export type LanguageCode =
  | 'en'
  | 'fr'
  | 'de'
  | 'es'
  | 'pt'
  | 'zh'
  | 'ar'
  | 'uk'
  | 'ru'
  | 'ja'
  | 'pl'
  | 'it'
  | 'vi'
  | 'fa'
  | 'elvish'
  | 'orcish';

export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type DayPhase = 'morning' | 'chores' | 'event' | 'evening';

export type ChapterId =
  | 'ch_1'
  | 'ch_2'
  | 'ch_3'
  | 'ch_4'
  | 'ch_5'
  | 'ch_6'
  | 'ch_7'
  | 'ch_8';

export type ArtifactId =
  | 'pink_seedling'
  | 'seventh_feather'
  | 'giant_tooth'
  | 'mask_ribbon'
  | 'aunt_ro_tape'
  | 'cellar_key'
  | 'knitted_sweater'
  | 'meadow_eye';

export type CampaignMode = 'main' | 'mila_prequel' | 'lower_apiaries' | 'winter_frost';

export type ProtagonistId = 'garr' | 'mila';

export type EndingType =
  | 'harvest'
  | 'sweater'
  | 'seventh'
  | 'unraveled'
  | 'lower_apiaries'
  | 'solstice';

export type InteriorId =
  | 'hero_house'
  | 'mila_house'
  | 'pukhlya_house'
  | 'cellar'
  | 'greenhouse'
  | 'coop_interior'
  | 'barn'
  | 'third_house'
  | 'post_office'
  | 'root_gallery';

export type PlotState = 'empty' | 'planted' | 'watered' | 'ready';

export type CropKind = 'turnip' | 'pink_bloom' | 'root_eye' | 'tooth_bulb';

export interface FarmPlot {
  id: number;
  state: PlotState;
  crop: CropKind | null;
  growthDays: number;
  wateredToday: boolean;
  eyePeekedToday: boolean;
}

export interface KeyBindings {
  moveForward: string;
  moveBackward: string;
  moveLeft: string;
  moveRight: string;
  jump: string; // 'MouseRight' or KeyboardEvent.code
  interact: string;
  recenterCamera: string;
  journal: string;
  pause: string;
}

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  moveForward: 'KeyW',
  moveBackward: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  jump: 'MouseRight',
  interact: 'KeyE',
  recenterCamera: 'KeyC',
  journal: 'KeyJ',
  pause: 'Escape',
};

export type DailyQuotaTaskId = 'beds' | 'hens' | 'fishing' | 'neighbor';

export interface DiaryEntry {
  day: number;
  text: string;
  uncanny?: boolean;
  echoTaskId?: DailyQuotaTaskId;
}

export interface MilaPrequelImpact {
  cupsCount: number;
  maskStyle: 'porcelain' | 'kintsugi';
  candlesBlessed: boolean;
}

export interface SaveProgress {
  unlockedChapters: ChapterId[];
  completedChapters: ChapterId[];
  artifacts: ArtifactId[];
  bestEnding: EndingType | null;
  unlockedCampaigns?: CampaignMode[];
  completedCampaigns?: CampaignMode[];
  discoveredEndings?: EndingType[];
  milaPrequelImpact?: MilaPrequelImpact;
}

export interface GameSimulationState {
  playerName: string;
  day: number; // 1..21 main, 1..7 side campaigns, 22..28 winter frost
  chapter: ChapterId;
  phase: DayPhase;
  difficulty: Difficulty;

  // Expansion campaign & protagonist tracking
  campaignMode: CampaignMode;
  protagonist: ProtagonistId;
  campaignDay: number;

  // Hidden scales
  warmth: number;
  purity: number;
  totalHarvested: number;

  // Visible "lying" Cozy meter (0..100)
  cozyMeter: number;

  // Daily allowances
  freeActionsLeft: number; // 2 free per day
  bedsTendedToday: boolean;
  fishedToday: boolean;
  fedChickensToday: boolean;
  talkedMilaToday: boolean;
  talkedPukhlyaToday: boolean;
  eventResolvedToday: boolean;
  knittedToday: boolean;
  cellarVisitedToday: boolean;
  unfinishedTasksFromYesterday: DailyQuotaTaskId[];
  skippedFeedingYesterday: boolean;

  // Sweater & Secrets
  sweaterRows: number; // 0..21
  sweaterMaterials: string[];
  scaredChickens: boolean; // For Ending C: must stay false
  blinkedPondDay14: boolean; // For Ending C: must be true
  wavedAtEyeDay12: boolean | null;
  lastPlayedHour: number;

  // Expansion 2: Unraveled Thread (Days 15-21 + Ending IV)
  unravelClues: string[];
  sweaterUnraveled: boolean;

  // Expansion 3: Mila Prequel (7 days)
  milaTeacupsArranged: number; // 0..25
  milaMaskSeams: number; // 0..3
  milaCandlesPrepared: number; // 0..3
  milaPlumJamCount: number;

  // Expansion 1: Act II Lower Apiaries (7 days post-Ending III)
  postOfficeLetters: string[];
  act2Choice: 'return_for_mila' | 'break_loop' | null;

  // Expansion 4: Winter Frost (Days 22-28) & Root Gallery
  livingWarmth: number; // 0..100
  carryingEmber: boolean;
  pondThawed: boolean;
  rootGalleryVisions: string[];

  // World entities
  plots: FarmPlot[];
  diary: DiaryEntry[];
  unlockedArtifacts: ArtifactId[];
  ending: EndingType | null;

  // Day 12 Director's Cut state
  day12ClockMinutes: number; // 540 (09:00) -> 720 (12:00 Noon) -> 840 (14:00)
  day12EyeActive: boolean;
  day12EyeElapsed: number; // 0..47s real-time script
  day12DreadOffset: number; // exact Day 12 micro-deltas
  day12SixthClucked: boolean;
  day12ExtraWaterOffered: boolean;
  day12ExtraWaterDone: boolean;
  day12PondDarkened: boolean;

  // Full 21-Day Dialogue & Appendix P1-P5 tracking
  milaTalkCountToday: number;
  pukhlyaTalkCountToday: number;
  daysSinceDiaryOpened: number;
  diaryOpenedToday: boolean;
  diaryTypoTriggered: boolean;
  greenhouseGrowth: number; // 0..100 (Day 9+: grows only while looking away!)
  greenhouseLookedAt: boolean;
  day20EyeChoice: 'hug' | 'step_back' | null;
  day21SeventhSpoken: boolean;
  visitedLateAtNight: boolean;

  // Interiors, Post & Third House specification state
  interiorVisits: Record<InteriorId, number>;
  inspectedInteriorItems: string[];
  roLetterSentToday: boolean;
  roLetterReplyPending: boolean;
  roReplyReceivedDay: number | null;
  pukhlyaToothJar: boolean;
  hintsEnabled: boolean;
}

export type InputMode = 'keyboard' | 'touch' | 'gamepad';

export interface ChapterMeta {
  id: ChapterId;
  act: 1 | 2 | 3;
  number: number;
  startDay: number;
  endDay: number;
  rewardArtifact: ArtifactId;
}

export type InteractionTargetKind =
  | 'plot'
  | 'watering_can'
  | 'coop'
  | 'pond'
  | 'mila'
  | 'pukhlya'
  | 'mailbox'
  | 'porch_chair'
  | 'hearth_table'
  | 'cellar'
  | 'bus_stop'
  | 'greenhouse'
  | 'hero_house'
  | 'mila_house'
  | 'pukhlya_house'
  | 'barn'
  | 'third_house'
  | 'post_office'
  | 'root_gallery'
  | 'apiary_rack'
  | 'giant_eye'
  | 'windmill'
  | 'old_well'
  | 'brook_bridge'
  | 'stone_cairn'
  | 'cedar_dock'
  | 'watch_ridge';

export interface ActiveDialogue {
  speakerId: 'ro' | 'mila' | 'pukhlya' | 'chickens' | 'eye' | 'narrator' | 'seventh';
  speakerName: string;
  lines: string[];
  isVoiceLetter?: boolean;
  beeEchoText?: string;
  choice?: {
    prompt: string;
    optionA: { label: string; action: string };
    optionB: { label: string; action: string };
  };
}

export type HudPatternId = 'triangle' | 'star' | 'circle' | 'decoy';

export interface WorldPromptData {
  visible: boolean;
  screenX: number;
  screenY: number;
  label: string;
  kind?: InteractionTargetKind;
  id?: number;
}

export interface MinimapDot {
  id: string;
  nx: number; // -1..1
  nz: number; // -1..1
  kind: 'player' | 'plot' | 'pond' | 'coop' | 'mila' | 'pukhlya' | 'mailbox' | 'cellar' | 'landmark';
}
