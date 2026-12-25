import type { EndingType } from '../game/types';
import type {
  ActNumber,
  GlobalWorldState,
  NpcId,
  RegionId,
  WorldConsequenceId,
  WorldDecisionId,
} from './types';

export type EvidenceType =
  | 'document'
  | 'memory'
  | 'object'
  | 'photo'
  | 'audio'
  | 'observed_event'
  | 'environmental_trace'
  | 'npc_testimony'
  | 'anomaly'
  | 'synthesis';

export type EvidenceState = 'undiscovered' | 'discovered' | 'linked';

export type EvidenceReliability = 'verified' | 'partial' | 'contradicted';

export type MysteryStorylineId =
  | '1969_vera'
  | '1974_horizon4'
  | '1989_third_house'
  | '1994_eleven'
  | '2016_mila_mask'
  | 'root_memory_core';

export interface MysteryEvidenceDefinition {
  readonly id: string;
  readonly titleRu: string;
  readonly titleEn: string;
  readonly descriptionRu: string;
  readonly descriptionEn: string;
  readonly type: EvidenceType;
  readonly regionId: RegionId;
  readonly sourceRu: string;
  readonly sourceEn: string;
  readonly era: string;
  readonly storyline: MysteryStorylineId;
  readonly reliability: EvidenceReliability;
  readonly relatedIds: readonly string[];
  readonly contradictsIds: readonly string[];
  readonly alternativeSources: readonly string[];
  readonly actHint: ActNumber;
}

export interface MysterySynthesisDefinition {
  readonly id: string;
  readonly titleRu: string;
  readonly titleEn: string;
  readonly summaryRu: string;
  readonly summaryEn: string;
  readonly storyline: MysteryStorylineId;
  /** Alternative valid clue pairs — any one pair unlocks the synthesis cleanly without brute-force bottlenecks. */
  readonly validPairs: readonly (readonly [string, string])[];
  readonly producesEvidenceId: string;
  readonly unlocksFlag: string;
  readonly unlocksDialogueTopicRu: string;
  readonly unlocksDialogueTopicEn: string;
  readonly affectedRegions: readonly RegionId[];
  readonly minDrift?: number;
}

export interface StoryGraphNode {
  readonly id: string;
  readonly act: ActNumber;
  readonly titleRu: string;
  readonly titleEn: string;
  readonly regions: readonly RegionId[];
  readonly npcs: readonly NpcId[];
  readonly evidenceIds: readonly string[];
  readonly alternativeEntryPaths: readonly string[];
  readonly decisions: readonly WorldDecisionId[];
  readonly relatedEndings: readonly EndingType[];
  readonly optional: boolean;
}

export interface MysteryProgressState {
  evidenceStates: Record<string, EvidenceState>;
  discoveredVia: Record<string, string>;
  unlockedSyntheses: string[];
  playerHypotheses: Array<{ id: string; clueA: string; clueB: string; matched: boolean; noteRu: string; noteEn: string }>;
  activeStoryNodes: string[];
}

export const MYSTERY_EVIDENCE_CATALOG: readonly MysteryEvidenceDefinition[] = [
  // R01 — Quiet Meadow
  {
    id: 'ev_r01_five_in_window',
    titleRu: 'Пять отражений вместо семи кур',
    titleEn: 'Five Reflections Instead of Seven Hens',
    descriptionRu: 'В курятнике ходят семь кур, но в оконном стекле дома тётушки Ро отражаются лишь пять — шестая и Седьмая словно не принадлежат текущему дню.',
    descriptionEn: 'Seven hens peck in the yard, yet Aunt Ro’s windowpane reflects only five—the sixth and Seventh seem unmoored from today.',
    type: 'observed_event',
    regionId: 'R01_QUIET_MEADOW',
    sourceRu: 'Окно дома Ро и курятник (Тихая Поляна)',
    sourceEn: 'Aunt Ro’s Window & Coop (Quiet Meadow)',
    era: 'Настоящее / 1969',
    storyline: '1969_vera',
    reliability: 'contradicted',
    relatedIds: ['ev_r06_1966_cinema_reel', 'ev_r08_seven_feathers_altar'],
    contradictsIds: ['ev_r01_ro_away_letter'],
    alternativeSources: ['poi_coop', 'npc_seventh_hen', 'diary_day4'],
    actHint: 1,
  },
  {
    id: 'ev_r01_ro_away_letter',
    titleRu: 'Письмо Ро с одной строкой «милый»',
    titleEn: 'Ro’s Letter With One Line: "Dear"',
    descriptionRu: 'Жители уверяют, что тётушка Ро «уехала по делам», но на столе осталась записка без даты и обратного адреса, а из-под двери погреба тянет живым теплом.',
    descriptionEn: 'Neighbors insist Aunt Ro is away on errands, yet her undated note has no return address and warm cellar air rises beneath the floorboards.',
    type: 'document',
    regionId: 'R01_QUIET_MEADOW',
    sourceRu: 'Почтовый ящик и погреб дома Ро',
    sourceEn: 'Farmhouse Mailbox & Cellar',
    era: 'Настоящее',
    storyline: 'root_memory_core',
    reliability: 'contradicted',
    relatedIds: ['ev_r01_five_in_window', 'ev_r07_ro_tape_1986'],
    contradictsIds: ['ev_r01_five_in_window', 'ev_r05_timetable_1994'],
    alternativeSources: ['poi_mailbox', 'npc_pukhlya', 'poi_cellar'],
    actHint: 1,
  },
  {
    id: 'ev_r01_mila_ribbon',
    titleRu: 'Тесёмочка маски за ухом Милы',
    titleEn: 'Mask Ribbon Behind Mila’s Ear',
    descriptionRu: 'Под тёплой улыбкой Милы мелькает тонкая льняная тесёмочка и золотой шов кинцуги — маска держится на ней не ради игры, а чтобы удержать память от распада.',
    descriptionEn: 'Beneath Mila’s gentle smile glints a linen tie and gold kintsugi seam—worn not as a game, but to hold a fractured memory together.',
    type: 'npc_testimony',
    regionId: 'R01_QUIET_MEADOW',
    sourceRu: 'Разговор с Милой / Коттедж Милы',
    sourceEn: 'Conversation with Mila / Mila’s Cottage',
    era: '2016 — Настоящее',
    storyline: '2016_mila_mask',
    reliability: 'partial',
    relatedIds: ['ev_r04_25th_cup', 'ev_r06_double_exposure'],
    contradictsIds: [],
    alternativeSources: ['npc_mila', 'artifact_mask_ribbon', 'campaign_mila_prequel'],
    actHint: 1,
  },
  {
    id: 'ev_r01_third_house_notch',
    titleRu: 'Третий дом на месте куста бузины',
    titleEn: 'Third House Over the Elderberry Bush',
    descriptionRu: 'На месте сгоревшего в 1989 году фундамента возникает сруб без дыма из трубы — плотницкие зарубки на брёвнах повторяют руку Тихона Берёзова.',
    descriptionEn: 'An unsmoked timber house rises where the 1989 foundation burned—its beam notches mirror Tikhon Beryozov’s handiwork.',
    type: 'anomaly',
    regionId: 'R01_QUIET_MEADOW',
    sourceRu: 'Южная опушка Тихой Поляны',
    sourceEn: 'Southern Edge of Quiet Meadow',
    era: '1989',
    storyline: '1989_third_house',
    reliability: 'verified',
    relatedIds: ['ev_r02_tihon_blueprint', 'ev_r08_hall_1994'],
    contradictsIds: [],
    alternativeSources: ['evt_meadow_third_house', 'npc_tihon_beryozov', 'poi_third_house'],
    actHint: 2,
  },
  {
    id: 'ev_r01_greenhouse_zero_eyes',
    titleRu: 'Загадка Теплицы «Ноль глаз»',
    titleEn: 'Greenhouse "Zero Eyes" Puzzle',
    descriptionRu: 'Четыре культуры и розовый росток в Теплице показывают, что Корневая память отзывается на равновесие живого ухода и ясности, а не на слепое повторение.',
    descriptionEn: 'Four crops and the pink seedling in the Greenhouse show Root Memory answers living care and clarity rather than blind repetition.',
    type: 'environmental_trace',
    regionId: 'R01_QUIET_MEADOW',
    sourceRu: 'Теплица Тихой Поляны',
    sourceEn: 'Quiet Meadow Greenhouse',
    era: 'Настоящее',
    storyline: 'root_memory_core',
    reliability: 'verified',
    relatedIds: ['ev_r03_mycelium_atlas', 'ev_r08_seven_feathers_altar'],
    contradictsIds: [],
    alternativeSources: ['poi_greenhouse', 'artifact_pink_seedling', 'npc_aglaya_mokhovaya'],
    actHint: 2,
  },

  // R02 — Old Village
  {
    id: 'ev_r02_11_cenotaphs',
    titleRu: 'Одиннадцать пустых кенотафов Бережков',
    titleEn: 'Eleven Empty Cenotaphs of Berezhki',
    descriptionRu: 'У звонницы Старой деревни стоят одиннадцать памятных камней с одной датой — 17 октября 1994 года — и тридцать три кованых гвоздя Марфы.',
    descriptionEn: 'Beside Berezhki’s belfry stand eleven memorial stones sharing one date—October 17, 1994—alongside Marfa’s thirty-three forged nails.',
    type: 'environmental_trace',
    regionId: 'R02_OLD_VILLAGE',
    sourceRu: 'Звонница Бережков / Архив Игната',
    sourceEn: 'Berezhki Belfry / Ignat’s Archive',
    era: '17.10.1994',
    storyline: '1994_eleven',
    reliability: 'verified',
    relatedIds: ['ev_r05_timetable_1994', 'ev_r04_empty_boats'],
    contradictsIds: ['ev_r01_ro_away_letter'],
    alternativeSources: ['poi_village_belfry', 'npc_marfa_kovalchuk', 'npc_ignat_gromov'],
    actHint: 1,
  },
  {
    id: 'ev_r02_tihon_blueprint',
    titleRu: 'Чертёж Третьего дома (1989)',
    titleEn: 'Third House Blueprint (1989)',
    descriptionRu: 'В столярной мастерской Тихона хранится чертёж сруба 1989 года, который так и не успели достроить: земля запомнила его форму лучше людей.',
    descriptionEn: 'Tikhon’s carpentry shop holds the unfinished 1989 house blueprint—the Valley soil remembered its timber lines better than people did.',
    type: 'document',
    regionId: 'R02_OLD_VILLAGE',
    sourceRu: 'Мастерская Тихона Берёзова (R02)',
    sourceEn: 'Tikhon Beryozov’s Workshop (R02)',
    era: '1989',
    storyline: '1989_third_house',
    reliability: 'verified',
    relatedIds: ['ev_r01_third_house_notch'],
    contradictsIds: [],
    alternativeSources: ['npc_tihon_beryozov', 'col_1994_letters'],
    actHint: 2,
  },

  // R03 — Great Forest
  {
    id: 'ev_r03_mycelium_atlas',
    titleRu: 'Атлас светящейся микоризы Аглаи',
    titleEn: 'Aglaya’s Luminous Mycelium Atlas',
    descriptionRu: 'Акварели Аглаи и тропы Лиски-Вожака доказывают: под всей Долиной проходит единая живая грибница, реагирующая на тепло очага и восковую среду.',
    descriptionEn: 'Aglaya’s watercolors and the Alpha Vixen’s trails prove a single living mycelium links the whole Valley, responding to hearth warmth and wax.',
    type: 'document',
    regionId: 'R03_GREAT_FOREST',
    sourceRu: 'Хижина Аглаи / Лисья грива (R03)',
    sourceEn: 'Aglaya’s Hut / Fox Ridge (R03)',
    era: '1848 — Настоящее',
    storyline: 'root_memory_core',
    reliability: 'verified',
    relatedIds: ['ev_r01_greenhouse_zero_eyes', 'ev_r07_shaft4_core'],
    contradictsIds: [],
    alternativeSources: ['npc_aglaya_mokhovaya', 'npc_alpha_vixen', 'col_aglaya_atlas'],
    actHint: 2,
  },

  // R04 — Lake Country
  {
    id: 'ev_r04_25th_cup',
    titleRu: 'Двадцать пятая чашка кинцуги',
    titleEn: 'The Twenty-Fifth Kintsugi Cup',
    descriptionRu: 'В гончарне Полины стоит двадцать пятая чашка с золотым швом 2016 года — сделанная для Милы в неделю перед приездом Гарра.',
    descriptionEn: 'In Polina’s pottery kiln sits the twenty-fifth cup mended with gold in 2016—crafted for Mila the week before Garr arrived.',
    type: 'object',
    regionId: 'R04_LAKE_COUNTRY',
    sourceRu: 'Гончарная мастерская Полины (R04)',
    sourceEn: 'Polina’s Pottery Kiln (R04)',
    era: '2016',
    storyline: '2016_mila_mask',
    reliability: 'verified',
    relatedIds: ['ev_r01_mila_ribbon', 'ev_r06_double_exposure'],
    contradictsIds: [],
    alternativeSources: ['npc_polina_zhemchugova', 'col_lake_relics', 'campaign_mila_prequel'],
    actHint: 2,
  },
  {
    id: 'ev_r04_empty_boats',
    titleRu: 'Две пустые лодки и три часа на 17:00',
    titleEn: 'Two Empty Boats & Three Clocks at 17:00',
    descriptionRu: 'Судовой журнал капитана Водова фиксирует две пустые лодки у Ольхового острова и трое часов, остановившихся на 17:00 после оползня 1994 года.',
    descriptionEn: 'Captain Vodov’s logbook notes two empty boats by Alder Island and three clocks stopped at 17:00 after the 1994 landslide.',
    type: 'document',
    regionId: 'R04_LAKE_COUNTRY',
    sourceRu: 'Пристань Водова / Зеркальное озеро (R04)',
    sourceEn: 'Vodov’s Pier / Mirror Lake (R04)',
    era: '17.10.1994',
    storyline: '1994_eleven',
    reliability: 'verified',
    relatedIds: ['ev_r02_11_cenotaphs', 'ev_r05_timetable_1994'],
    contradictsIds: [],
    alternativeSources: ['npc_arseny_vodov', 'npc_danila_shchukin', 'col_lake_relics'],
    actHint: 2,
  },
  {
    id: 'ev_r04_karst_hydrophone',
    titleRu: 'Голос под водой и карстовый пульс',
    titleEn: 'Voice Beneath the Water & Karst Pulse',
    descriptionRu: 'Гидрофон Оксаны на Метеопосте ловит под Зеркальным озером тот же ритмичный импульс, что идёт от Фермерского пруда и северной буровой.',
    descriptionEn: 'Oksana’s hydrophone at the Weather Post captures an underwater pulse matching Quiet Meadow’s pond and the northern borehole.',
    type: 'audio',
    regionId: 'R04_LAKE_COUNTRY',
    sourceRu: 'Метеопост Оксаны / Карстовый грот (R04)',
    sourceEn: 'Oksana’s Weather Post / Karst Grotto (R04)',
    era: 'Настоящее',
    storyline: '1974_horizon4',
    reliability: 'verified',
    relatedIds: ['ev_r07_shaft4_core', 'ev_r08_seven_feathers_altar'],
    contradictsIds: [],
    alternativeSources: ['npc_oksana_beregovaya', 'evt_lake_karst_low_water'],
    actHint: 2,
  },

  // R05 — Old Highway & Lower Apiaries
  {
    id: 'ev_r05_timetable_1994',
    titleRu: 'Расписание 17:00 «кроме одиннадцати»',
    titleEn: '17:00 Timetable: "Except Eleven"',
    descriptionRu: 'На полустанке Нижних Пасек и в штемпеле «ЗАВТРА» Клавдии сохранилась ведомость рейса 17 октября 1994 года: одиннадцать пассажиров уехали без обратного билета.',
    descriptionEn: 'At Lower Apiaries and Klavdia’s "TOMORROW" stamp lies the Oct 17, 1994 manifest: eleven passengers departed with no return ticket.',
    type: 'document',
    regionId: 'R05_OLD_HIGHWAY',
    sourceRu: 'Полустанок Нижние Пасеки / Кондуктор № 11 (R05)',
    sourceEn: 'Lower Apiaries Station / Conductor No. 11 (R05)',
    era: '17.10.1994',
    storyline: '1994_eleven',
    reliability: 'verified',
    relatedIds: ['ev_r02_11_cenotaphs', 'ev_r04_empty_boats', 'ev_r08_hall_1994'],
    contradictsIds: ['ev_r01_ro_away_letter'],
    alternativeSources: ['npc_klavdia_streltsova', 'npc_nikolay_conductor', 'col_highway_stamps', 'campaign_lower_apiaries'],
    actHint: 2,
  },

  // R06 — Abandoned Park
  {
    id: 'ev_r06_1966_cinema_reel',
    titleRu: 'Киноплёнка летнего кинотеатра (1966)',
    titleEn: '1966 Open-Air Cinema Reel',
    descriptionRu: 'На киноплёнке 1966 года в Заброшенном парке сняты две сестры — тётушка Ро и юная Вера Веснова в сине-серебристом шарфе, смеющиеся у карусели.',
    descriptionEn: 'A 1966 reel in the Abandoned Park captures two sisters—Aunt Ro and young Vera Vesnova in a silver-blue scarf, laughing by the carousel.',
    type: 'photo',
    regionId: 'R06_ABANDONED_PARK',
    sourceRu: 'Летний кинотеатр / Маэстро Соловьёв (R06)',
    sourceEn: 'Open-Air Cinema / Maestro Solovyov (R06)',
    era: '1966',
    storyline: '1969_vera',
    reliability: 'verified',
    relatedIds: ['ev_r01_five_in_window', 'ev_r07_ro_tape_1986', 'ev_r08_vera_echo'],
    contradictsIds: [],
    alternativeSources: ['col_park_reels', 'npc_lev_solovyov', 'npc_boris_karuselny'],
    actHint: 3,
  },
  {
    id: 'ev_r06_double_exposure',
    titleRu: 'Двойная экспозиция фотолаборатории Инны',
    titleEn: 'Inna’s Double-Exposure Darkroom Print',
    descriptionRu: 'На серебряной пластине Инны Стекловой один и тот же кадр проявляет два времени сразу: Милу без маски и силуэт за стеклом 1969 года.',
    descriptionEn: 'Inna Steklova’s silver plate exposes two eras at once: Mila without her mask alongside a 1969 silhouette behind glass.',
    type: 'photo',
    regionId: 'R06_ABANDONED_PARK',
    sourceRu: 'Фотолаборатория Инны Стекловой (R06)',
    sourceEn: 'Inna Steklova’s Darkroom (R06)',
    era: '1969 / 2016',
    storyline: '2016_mila_mask',
    reliability: 'partial',
    relatedIds: ['ev_r01_mila_ribbon', 'ev_r04_25th_cup'],
    contradictsIds: [],
    alternativeSources: ['npc_inna_steklova', 'col_park_reels'],
    actHint: 3,
  },

  // R07 — Northern Lands
  {
    id: 'ev_r07_shaft4_core',
    titleRu: 'Буровой керн «Горизонт-4» (1978)',
    titleEn: 'Horizon-4 Borehole Core #4 (1978)',
    descriptionRu: 'Керн 1978 года с глубины 24 метра содержит живое янтарное волокно и пометку профессора Бориса Леднёва: «Биологический резонатор — бурение остановить».',
    descriptionEn: 'The 1978 core from 24m depth holds living amber fiber labeled by Prof. Boris Lednyov: "Biological resonator—halt drilling."',
    type: 'object',
    regionId: 'R07_NORTHERN_LANDS',
    sourceRu: 'Буровая штольня № 4 / Обсерватория (R07)',
    sourceEn: 'Borehole Shaft #4 / Observatory (R07)',
    era: '1978',
    storyline: '1974_horizon4',
    reliability: 'verified',
    relatedIds: ['ev_r04_karst_hydrophone', 'ev_r03_mycelium_atlas'],
    contradictsIds: [],
    alternativeSources: ['col_horizon4_cores', 'npc_ksenia_lednyova', 'obj_borehole_shaft_4'],
    actHint: 3,
  },
  {
    id: 'ev_r07_ro_tape_1986',
    titleRu: 'Расшифровка катушки «Горизонт-4» (1986)',
    titleEn: 'Decoded 1986 Horizon-4 Magnetic Reel',
    descriptionRu: 'На второй дорожке магнитной катушки 1986 года слышен голос тётушки Ро, умоляющей не будить эхо Веры под погребом.',
    descriptionEn: 'Track two of the 1986 magnetic reel preserves Aunt Ro’s voice pleading not to awaken Vera’s echo beneath the cellar.',
    type: 'audio',
    regionId: 'R07_NORTHERN_LANDS',
    sourceRu: 'Обсерватория Ксении Леднёвой (R07)',
    sourceEn: 'Ksenia Lednyova’s Observatory (R07)',
    era: '1986',
    storyline: '1969_vera',
    reliability: 'verified',
    relatedIds: ['ev_r06_1966_cinema_reel', 'ev_r08_vera_echo'],
    contradictsIds: ['ev_r01_ro_away_letter'],
    alternativeSources: ['npc_ksenia_lednyova', 'evt_north_tape_decode', 'col_horizon4_cores'],
    actHint: 3,
  },

  // R08 — Root Gallery
  {
    id: 'ev_r08_seven_feathers_altar',
    titleRu: 'Алтарь Семи Перьев и шарф Веры',
    titleEn: 'Seven Feathers Altar & Vera’s Scarf',
    descriptionRu: 'У Алтаря Семи Перьев в Галерее корней становится ясно: Седьмая курица родилась из сине-серебристого зимнего шарфа Веры Весновой.',
    descriptionEn: 'At the Seven Feathers Altar it becomes clear: the Seventh Hen was born from Vera Vesnova’s silver-blue winter scarf.',
    type: 'memory',
    regionId: 'R08_ROOT_GALLERY',
    sourceRu: 'Алтарь Семи Перьев (R08)',
    sourceEn: 'Seven Feathers Altar (R08)',
    era: '1969',
    storyline: '1969_vera',
    reliability: 'verified',
    relatedIds: ['ev_r01_five_in_window', 'ev_r08_vera_echo'],
    contradictsIds: [],
    alternativeSources: ['obj_seven_feathers_altar', 'evt_gallery_seven_feathers', 'col_amber_imprints'],
    actHint: 4,
  },
  {
    id: 'ev_r08_hall_1994',
    titleRu: 'Зал 1994 года — одиннадцать чемоданов',
    titleEn: '1994 Hall — Eleven Wax Suitcases',
    descriptionRu: 'Одиннадцать восковых чемоданов на втором ярусе Галереи доказывают, что Корневая память берегла ушедших не со зла, а из страха пустоты.',
    descriptionEn: 'Eleven wax suitcases on Tier 2 prove Root Memory preserved the departed not out of malice, but out of fear of emptiness.',
    type: 'environmental_trace',
    regionId: 'R08_ROOT_GALLERY',
    sourceRu: 'Зал 1994 года (R08)',
    sourceEn: '1994 Hall (R08)',
    era: '17.10.1994',
    storyline: '1994_eleven',
    reliability: 'verified',
    relatedIds: ['ev_r05_timetable_1994', 'ev_r02_11_cenotaphs'],
    contradictsIds: [],
    alternativeSources: ['col_amber_imprints', 'obj_hall_1994_suitcases'],
    actHint: 4,
  },
  {
    id: 'ev_r08_vera_echo',
    titleRu: 'Прощание Веры Весновой у Сердцевины',
    titleEn: 'Vera Vesnova’s Farewell at the Core',
    descriptionRu: 'Эхо Веры у Живого Семени Солнцестояния просит передать Ро: дом больше не обязан бояться пустых зим — память должна греть, а не заменять жизнь.',
    descriptionEn: 'Vera’s Echo at the Solstice Seed Core asks you to tell Ro the house need no longer fear empty winters—memory should warm life, not replace it.',
    type: 'memory',
    regionId: 'R08_ROOT_GALLERY',
    sourceRu: 'Сердцевина Живого Семени / Эхо Веры (R08)',
    sourceEn: 'Solstice Seed Core / Vera’s Echo (R08)',
    era: '1969 — Настоящее',
    storyline: '1969_vera',
    reliability: 'verified',
    relatedIds: ['ev_r08_seven_feathers_altar', 'ev_r07_ro_tape_1986'],
    contradictsIds: [],
    alternativeSources: ['npc_vera_vesnova', 'obj_solstice_seed_core', 'evt_gallery_solstice_core'],
    actHint: 4,
  },

  // Synthesis evidence records (created via Evidence Combination)
  {
    id: 'ev_syn_1994_truth',
    titleRu: 'Вывод: Правда о рейсе 17:00 «кроме одиннадцати»',
    titleEn: 'Deduction: Truth of the 17:00 "Except Eleven" Bus',
    descriptionRu: 'Сопоставление кенотафов Бережков, судового журнала и ведомости Нижних Пасек раскрывает: 17 октября 1994 года Долина потеряла 11 человек без прощания, что и запустило петлю 17:00.',
    descriptionEn: 'Cross-referencing Berezhki’s cenotaphs, the lake logbook, and Lower Apiaries’ manifest proves 11 people departed Oct 17, 1994 without farewell, triggering the 17:00 loop.',
    type: 'synthesis',
    regionId: 'R05_OLD_HIGHWAY',
    sourceRu: 'Сопоставление свидетельств (R02/R04 + R05)',
    sourceEn: 'Evidence Synthesis (R02/R04 + R05)',
    era: '17.10.1994',
    storyline: '1994_eleven',
    reliability: 'verified',
    relatedIds: ['ev_r02_11_cenotaphs', 'ev_r04_empty_boats', 'ev_r05_timetable_1994'],
    contradictsIds: [],
    alternativeSources: ['synthesis:syn_1994_eleven_truth'],
    actHint: 2,
  },
  {
    id: 'ev_syn_mila_mask_truth',
    titleRu: 'Вывод: Тайна маски Милы и 25-й чашки',
    titleEn: 'Deduction: Mila’s Mask & the 25th Cup',
    descriptionRu: 'Тесёмочка маски и 25-я чашка кинцуги 2016 года связаны: Мила надела улыбку, чтобы пережить утрату и не дать дрейфу стереть память о доме.',
    descriptionEn: 'The linen mask tie and 2016 kintsugi 25th cup connect: Mila wore a painted smile to survive grief and keep drift from erasing home.',
    type: 'synthesis',
    regionId: 'R04_LAKE_COUNTRY',
    sourceRu: 'Сопоставление свидетельств (R01 + R04/R06)',
    sourceEn: 'Evidence Synthesis (R01 + R04/R06)',
    era: '2016',
    storyline: '2016_mila_mask',
    reliability: 'verified',
    relatedIds: ['ev_r01_mila_ribbon', 'ev_r04_25th_cup', 'ev_r06_double_exposure'],
    contradictsIds: [],
    alternativeSources: ['synthesis:syn_2016_mila_mask'],
    actHint: 2,
  },
  {
    id: 'ev_syn_third_house_truth',
    titleRu: 'Вывод: Эхо Третьего дома 1989 года',
    titleEn: 'Deduction: Echo of the 1989 Third House',
    descriptionRu: 'Чертежи Тихона и сруб на Тихой Поляне доказывают, что земля воспроизводит незавершённые постройки людей как материальные воспоминания.',
    descriptionEn: 'Tikhon’s blueprints and the phantom meadow house prove the Valley soil reconstructs unfinished human homes as living memory.',
    type: 'synthesis',
    regionId: 'R01_QUIET_MEADOW',
    sourceRu: 'Сопоставление свидетельств (R01 + R02)',
    sourceEn: 'Evidence Synthesis (R01 + R02)',
    era: '1989',
    storyline: '1989_third_house',
    reliability: 'verified',
    relatedIds: ['ev_r01_third_house_notch', 'ev_r02_tihon_blueprint'],
    contradictsIds: [],
    alternativeSources: ['synthesis:syn_1989_third_house'],
    actHint: 2,
  },
  {
    id: 'ev_syn_vera_seventh_truth',
    titleRu: 'Вывод: Вера Веснова и Седьмая курица (1969)',
    titleEn: 'Deduction: Vera Vesnova & the Seventh Hen (1969)',
    descriptionRu: 'Киноплёнка 1966 года, катушка 1986 года и пять отражений в окне складываются в единую правду: тётушка Ро ушла «в тепло», чтобы не отпускать сестру Веру.',
    descriptionEn: 'The 1966 reel, 1986 tape, and five window reflections unite: Aunt Ro descended into the warmth because she could not let go of her sister Vera.',
    type: 'synthesis',
    regionId: 'R07_NORTHERN_LANDS',
    sourceRu: 'Сопоставление свидетельств (R01 + R06/R07)',
    sourceEn: 'Evidence Synthesis (R01 + R06/R07)',
    era: '1969',
    storyline: '1969_vera',
    reliability: 'verified',
    relatedIds: ['ev_r01_five_in_window', 'ev_r06_1966_cinema_reel', 'ev_r07_ro_tape_1986'],
    contradictsIds: [],
    alternativeSources: ['synthesis:syn_1969_vera_and_seventh'],
    actHint: 3,
  },
  {
    id: 'ev_syn_karst_circuit',
    titleRu: 'Вывод: Единый карстовый контур Долины',
    titleEn: 'Deduction: Unified Valley Karst Circuit',
    descriptionRu: 'Гидрофон Зеркального озера и буровой керн 1978 года подтверждают: пруд Поляны, озеро и штольня № 4 — ветви одной подземной Галереи корней.',
    descriptionEn: 'Mirror Lake’s hydrophone and the 1978 borehole core confirm the farm pond, lake, and Shaft #4 are branches of one subterranean Root Gallery.',
    type: 'synthesis',
    regionId: 'R07_NORTHERN_LANDS',
    sourceRu: 'Сопоставление свидетельств (R04 + R07)',
    sourceEn: 'Evidence Synthesis (R04 + R07)',
    era: '1978 — Настоящее',
    storyline: '1974_horizon4',
    reliability: 'verified',
    relatedIds: ['ev_r04_karst_hydrophone', 'ev_r07_shaft4_core'],
    contradictsIds: [],
    alternativeSources: ['synthesis:syn_karst_water_circuit'],
    actHint: 3,
  },
  {
    id: 'ev_syn_solstice_healing',
    titleRu: 'Вывод: Исцеление Корневой памяти',
    titleEn: 'Deduction: Healing Root Memory',
    descriptionRu: 'Соединение Алтаря Семи Перьев и прощания Веры раскрывает истинный смысл Солнцестояния: Корневая память не враг, а раненая хранительница тепла.',
    descriptionEn: 'Uniting the Seven Feathers Altar and Vera’s farewell reveals Solstice’s truth: Root Memory is not an enemy, but a wounded keeper of warmth.',
    type: 'synthesis',
    regionId: 'R08_ROOT_GALLERY',
    sourceRu: 'Сопоставление свидетельств (R08 + R07)',
    sourceEn: 'Evidence Synthesis (R08 + R07)',
    era: '1969 — Финал',
    storyline: 'root_memory_core',
    reliability: 'verified',
    relatedIds: ['ev_r08_seven_feathers_altar', 'ev_r08_vera_echo', 'ev_r07_ro_tape_1986'],
    contradictsIds: [],
    alternativeSources: ['synthesis:syn_solstice_reconciliation'],
    actHint: 4,
  },
];

export const MYSTERY_SYNTHESES: readonly MysterySynthesisDefinition[] = [
  {
    id: 'syn_1994_eleven_truth',
    titleRu: 'Тайна 17 октября 1994 года («кроме одиннадцати»)',
    titleEn: 'Mystery of October 17, 1994 ("Except Eleven")',
    summaryRu: 'Кенотафы Бережков, пустые лодки и расписание 17:00 складываются в историю одиннадцати уехавших без прощания.',
    summaryEn: 'Berezhki’s cenotaphs, empty boats, and the 17:00 manifest unite into the story of the eleven who left without farewell.',
    storyline: '1994_eleven',
    validPairs: [
      ['ev_r02_11_cenotaphs', 'ev_r05_timetable_1994'],
      ['ev_r04_empty_boats', 'ev_r05_timetable_1994'],
      ['ev_r02_11_cenotaphs', 'ev_r04_empty_boats'],
    ],
    producesEvidenceId: 'ev_syn_1994_truth',
    unlocksFlag: 'mystery_1994_eleven_deduced',
    unlocksDialogueTopicRu: 'Открыта тема «17 октября 1994» в диалогах с Игнатом, Клавдией и Кондуктором № 11.',
    unlocksDialogueTopicEn: 'Unlocked "Oct 17, 1994" dialogue topic with Ignat, Klavdia, and Conductor No. 11.',
    affectedRegions: ['R02_OLD_VILLAGE', 'R04_LAKE_COUNTRY', 'R05_OLD_HIGHWAY', 'R08_ROOT_GALLERY'],
  },
  {
    id: 'syn_2016_mila_mask',
    titleRu: 'Зачем Мила носит маску (2016)',
    titleEn: 'Why Mila Wears the Mask (2016)',
    summaryRu: 'Тесёмочка маски, 25-я чашка кинцуги и двойная экспозиция Инны раскрывают личную боль Милы и путь к её освобождению.',
    summaryEn: 'The mask ribbon, 25th kintsugi cup, and Inna’s double exposure reveal Mila’s grief and the path to freeing her.',
    storyline: '2016_mila_mask',
    validPairs: [
      ['ev_r01_mila_ribbon', 'ev_r04_25th_cup'],
      ['ev_r01_mila_ribbon', 'ev_r06_double_exposure'],
      ['ev_r04_25th_cup', 'ev_r06_double_exposure'],
    ],
    producesEvidenceId: 'ev_syn_mila_mask_truth',
    unlocksFlag: 'mystery_mila_mask_deduced',
    unlocksDialogueTopicRu: 'Открыта тема «25-я чашка и маска» в диалогах с Милой, Полиной и Инной.',
    unlocksDialogueTopicEn: 'Unlocked "25th Cup & Mask" topic with Mila, Polina, and Inna.',
    affectedRegions: ['R01_QUIET_MEADOW', 'R04_LAKE_COUNTRY', 'R06_ABANDONED_PARK'],
  },
  {
    id: 'syn_1989_third_house',
    titleRu: 'Природа Третьего дома (1989)',
    titleEn: 'Nature of the Third House (1989)',
    summaryRu: 'Чертёж Тихона и сруб на Тихой Поляне доказывают, что земля материализует незавершённую память.',
    summaryEn: 'Tikhon’s blueprint and the meadow phantom prove the Valley soil materializes unfinished memory.',
    storyline: '1989_third_house',
    validPairs: [['ev_r01_third_house_notch', 'ev_r02_tihon_blueprint']],
    producesEvidenceId: 'ev_syn_third_house_truth',
    unlocksFlag: 'mystery_third_house_deduced',
    unlocksDialogueTopicRu: 'Открыта тема «Третий дом 1989» в диалогах с Тихоном и Пухлей.',
    unlocksDialogueTopicEn: 'Unlocked "1989 Third House" topic with Tikhon and Pukhlya.',
    affectedRegions: ['R01_QUIET_MEADOW', 'R02_OLD_VILLAGE'],
  },
  {
    id: 'syn_1969_vera_and_seventh',
    titleRu: 'Трагедия 1969 года: Вера и Седьмая',
    titleEn: '1969 Tragedy: Vera & the Seventh Hen',
    summaryRu: 'Пять отражений, киноплёнка 1966 года и катушка 1986 года раскрывают связь тётушки Ро с погибшей сестрой Верой.',
    summaryEn: 'Five reflections, the 1966 film reel, and the 1986 tape reveal Aunt Ro’s bond with her lost sister Vera.',
    storyline: '1969_vera',
    validPairs: [
      ['ev_r01_five_in_window', 'ev_r06_1966_cinema_reel'],
      ['ev_r01_five_in_window', 'ev_r07_ro_tape_1986'],
      ['ev_r06_1966_cinema_reel', 'ev_r07_ro_tape_1986'],
    ],
    producesEvidenceId: 'ev_syn_vera_seventh_truth',
    unlocksFlag: 'mystery_1969_vera_deduced',
    unlocksDialogueTopicRu: 'Открыта тема «Сестра Вера (1969)» в диалогах с Ксенией, Львом и Эхом Веры.',
    unlocksDialogueTopicEn: 'Unlocked "Sister Vera (1969)" topic with Ksenia, Lev, and Vera’s Echo.',
    affectedRegions: ['R01_QUIET_MEADOW', 'R06_ABANDONED_PARK', 'R07_NORTHERN_LANDS', 'R08_ROOT_GALLERY'],
  },
  {
    id: 'syn_karst_water_circuit',
    titleRu: 'Подземный карстовый контур (1978)',
    titleEn: 'Subterranean Karst Circuit (1978)',
    summaryRu: 'Гидрофон Зеркального озера и буровой керн № 4 связывают пруд, озеро и штольню в единую Галерею корней.',
    summaryEn: 'Mirror Lake’s hydrophone and Borehole Core #4 link pond, lake, and Shaft #4 into one Root Gallery.',
    storyline: '1974_horizon4',
    validPairs: [
      ['ev_r04_karst_hydrophone', 'ev_r07_shaft4_core'],
      ['ev_r03_mycelium_atlas', 'ev_r07_shaft4_core'],
    ],
    producesEvidenceId: 'ev_syn_karst_circuit',
    unlocksFlag: 'mystery_karst_circuit_deduced',
    unlocksDialogueTopicRu: 'Открыта тема «Единый контур Галереи» в диалогах с Оксаной, Аглаей и Ксенией.',
    unlocksDialogueTopicEn: 'Unlocked "Unified Gallery Circuit" topic with Oksana, Aglaya, and Ksenia.',
    affectedRegions: ['R03_GREAT_FOREST', 'R04_LAKE_COUNTRY', 'R07_NORTHERN_LANDS', 'R08_ROOT_GALLERY'],
  },
  {
    id: 'syn_solstice_reconciliation',
    titleRu: 'Прощание сестёр и Живое Семя',
    titleEn: 'Sisters’ Farewell & Living Seed',
    summaryRu: 'Алтарь Семи Перьев и голос Веры открывают путь к исцелению Корневой памяти без разрушения Долины.',
    summaryEn: 'The Seven Feathers Altar and Vera’s voice open the path to healing Root Memory without breaking the Valley.',
    storyline: 'root_memory_core',
    validPairs: [
      ['ev_r08_seven_feathers_altar', 'ev_r08_vera_echo'],
      ['ev_r07_ro_tape_1986', 'ev_r08_vera_echo'],
    ],
    producesEvidenceId: 'ev_syn_solstice_healing',
    unlocksFlag: 'mystery_solstice_healing_deduced',
    unlocksDialogueTopicRu: 'Открыт глубокий контекст финального выбора в Сердцевине Солнцестояния.',
    unlocksDialogueTopicEn: 'Unlocked deeper final-choice context at the Solstice Seed Core.',
    affectedRegions: ['R01_QUIET_MEADOW', 'R07_NORTHERN_LANDS', 'R08_ROOT_GALLERY'],
  },
];

export const STORY_GRAPH_NODES: readonly StoryGraphNode[] = [
  {
    id: 'act1_quiet_cracks',
    act: 1,
    titleRu: 'Акт I · Первые трещины на Тихой Поляне',
    titleEn: 'Act I · First Cracks on Quiet Meadow',
    regions: ['R01_QUIET_MEADOW', 'R02_OLD_VILLAGE'],
    npcs: ['garr', 'mila', 'pukhlya', 'seventh_hen', 'marfa_kovalchuk'],
    evidenceIds: ['ev_r01_five_in_window', 'ev_r01_ro_away_letter', 'ev_r01_mila_ribbon'],
    alternativeEntryPaths: ['farm_observation', 'mila_dialogue', 'berezhki_belfry'],
    decisions: ['village_belfry_restored'],
    relatedEndings: ['harvest', 'sweater', 'seventh'],
    optional: false,
  },
  {
    id: 'act2_valley_layers',
    act: 2,
    titleRu: 'Акт II · Три пласта правды Долины (1989 / 1994 / 2016)',
    titleEn: 'Act II · Three Layers of Valley Truth (1989 / 1994 / 2016)',
    regions: ['R02_OLD_VILLAGE', 'R03_GREAT_FOREST', 'R04_LAKE_COUNTRY', 'R05_OLD_HIGHWAY'],
    npcs: ['ignat_gromov', 'tihon_beryozov', 'arseny_vodov', 'polina_zhemchugova', 'klavdia_streltsova', 'nikolay_conductor'],
    evidenceIds: ['ev_r02_11_cenotaphs', 'ev_r02_tihon_blueprint', 'ev_r04_25th_cup', 'ev_r04_empty_boats', 'ev_r05_timetable_1994'],
    alternativeEntryPaths: ['village_archive', 'lake_boat_log', 'highway_1700_bus'],
    decisions: ['letters_1994_fate', 'mila_mask_fate', 'southern_pass_fate', 'act2_bus_choice'],
    relatedEndings: ['lower_apiaries', 'unraveled'],
    optional: false,
  },
  {
    id: 'act3_horizon_and_reels',
    act: 3,
    titleRu: 'Акт III · Наследие «Горизонта-4» и эхо 1969 года',
    titleEn: 'Act III · Legacy of Horizon-4 & Echo of 1969',
    regions: ['R03_GREAT_FOREST', 'R06_ABANDONED_PARK', 'R07_NORTHERN_LANDS'],
    npcs: ['aglaya_mokhovaya', 'lev_solovyov', 'inna_steklova', 'ksenia_lednyova', 'oksana_beregovaya'],
    evidenceIds: ['ev_r03_mycelium_atlas', 'ev_r06_1966_cinema_reel', 'ev_r06_double_exposure', 'ev_r07_shaft4_core', 'ev_r07_ro_tape_1986'],
    alternativeEntryPaths: ['park_cinema_reel', 'north_tape_decode', 'forest_mycelium_study'],
    decisions: ['forest_logging_pact', 'park_carousel_restored', 'shaft_4_policy'],
    relatedEndings: ['unraveled', 'solstice'],
    optional: false,
  },
  {
    id: 'act4_root_gallery_climax',
    act: 4,
    titleRu: 'Акт IV · Галерея корней и шесть канонических финалов',
    titleEn: 'Act IV · Root Gallery & Six Canonical Endings',
    regions: ['R08_ROOT_GALLERY', 'R01_QUIET_MEADOW'],
    npcs: ['aunt_ro', 'vera_vesnova', 'watcher', 'seventh_hen'],
    evidenceIds: ['ev_r08_seven_feathers_altar', 'ev_r08_hall_1994', 'ev_r08_vera_echo'],
    alternativeEntryPaths: ['pond_thaw_entry', 'cellar_entry', 'lake_grotto_entry', 'shaft4_entry'],
    decisions: ['third_house_status'],
    relatedEndings: ['harvest', 'sweater', 'seventh', 'unraveled', 'lower_apiaries', 'solstice'],
    optional: false,
  },
];

const EVIDENCE_MAP = new Map(MYSTERY_EVIDENCE_CATALOG.map((e) => [e.id, e]));

export function getEvidenceDefinition(evidenceId: string): MysteryEvidenceDefinition | undefined {
  return EVIDENCE_MAP.get(evidenceId);
}

export function createInitialMysteryState(): MysteryProgressState {
  return {
    evidenceStates: {},
    discoveredVia: {},
    unlockedSyntheses: [],
    playerHypotheses: [],
    activeStoryNodes: ['act1_quiet_cracks'],
  };
}

/**
 * Ensures backward compatibility for older Save v2 payloads created before Task 12.
 */
export function ensureMysteryState(existing?: MysteryProgressState | null): MysteryProgressState {
  if (!existing || typeof existing !== 'object') {
    return createInitialMysteryState();
  }
  return {
    evidenceStates: { ...(existing.evidenceStates ?? {}) },
    discoveredVia: { ...(existing.discoveredVia ?? {}) },
    unlockedSyntheses: Array.isArray(existing.unlockedSyntheses) ? [...existing.unlockedSyntheses] : [],
    playerHypotheses: Array.isArray(existing.playerHypotheses) ? [...existing.playerHypotheses] : [],
    activeStoryNodes:
      Array.isArray(existing.activeStoryNodes) && existing.activeStoryNodes.length > 0
        ? [...existing.activeStoryNodes]
        : ['act1_quiet_cracks'],
  };
}

/**
 * Idempotently discovers a piece of evidence (never downgrades 'linked' -> 'discovered',
 * protects against duplicate discovery, and updates active story graph nodes).
 */
export function discoverMysteryEvidence(
  world: GlobalWorldState,
  evidenceId: string,
  sourceTag: string
): { world: GlobalWorldState; newlyDiscovered: boolean } {
  const def = EVIDENCE_MAP.get(evidenceId);
  if (!def) return { world, newlyDiscovered: false };

  const cur = ensureMysteryState(world.mystery);
  const existingState = cur.evidenceStates[evidenceId];
  if (existingState === 'discovered' || existingState === 'linked') {
    return { world, newlyDiscovered: false };
  }

  const nextEvidenceStates: Record<string, EvidenceState> = {
    ...cur.evidenceStates,
    [evidenceId]: 'discovered',
  };
  const nextDiscoveredVia: Record<string, string> = {
    ...cur.discoveredVia,
    [evidenceId]: sourceTag,
  };

  const nextNodes = computeActiveStoryNodes(nextEvidenceStates, cur.unlockedSyntheses, world.act);
  const nextWorld: GlobalWorldState = {
    ...world,
    mystery: {
      ...cur,
      evidenceStates: nextEvidenceStates,
      discoveredVia: nextDiscoveredVia,
      activeStoryNodes: nextNodes,
    },
  };
  return { world: nextWorld, newlyDiscovered: true };
}

/**
 * Attempts to combine two discovered evidence items into a cross-region synthesis.
 * Non-matching pairs record a safe, non-blocking player hypothesis without punishing or locking progress.
 */
export function combineMysteryEvidence(
  world: GlobalWorldState,
  clueA: string,
  clueB: string
): {
  world: GlobalWorldState;
  matched: boolean;
  synthesis?: MysterySynthesisDefinition;
  alreadyUnlocked?: boolean;
  messageRu: string;
  messageEn: string;
} {
  const cur = ensureMysteryState(world.mystery);
  if (clueA === clueB) {
    return {
      world,
      matched: false,
      messageRu: 'Выберите два разных свидетельства для сопоставления.',
      messageEn: 'Choose two distinct pieces of evidence to compare.',
    };
  }
  if (!cur.evidenceStates[clueA] || !cur.evidenceStates[clueB]) {
    return {
      world,
      matched: false,
      messageRu: 'Оба свидетельства должны быть сначала обнаружены в мире.',
      messageEn: 'Both pieces of evidence must be discovered in the world first.',
    };
  }

  const matchedSyn = MYSTERY_SYNTHESES.find((syn) => {
    if (syn.minDrift !== undefined && world.rootMemory.driftLevel < syn.minDrift) return false;
    return syn.validPairs.some(
      ([a, b]) => (a === clueA && b === clueB) || (a === clueB && b === clueA)
    );
  });

  if (!matchedSyn) {
    const defA = EVIDENCE_MAP.get(clueA);
    const defB = EVIDENCE_MAP.get(clueB);
    const noteRu = `Гипотеза не подтвердилась: «${defA?.titleRu ?? clueA}» и «${defB?.titleRu ?? clueB}» пока не дают прямой связи — возможно, не хватает промежуточного звена.`;
    const noteEn = `Unconfirmed hypothesis: "${defA?.titleEn ?? clueA}" and "${defB?.titleEn ?? clueB}" do not directly connect yet—an intermediate clue may still be missing.`;
    const hypId = `hyp_${[clueA, clueB].sort().join('__')}`;
    const alreadyRecorded = cur.playerHypotheses.some((h) => h.id === hypId);
    const nextHypotheses = alreadyRecorded
      ? cur.playerHypotheses
      : [...cur.playerHypotheses, { id: hypId, clueA, clueB, matched: false, noteRu, noteEn }];
    return {
      world: { ...world, mystery: { ...cur, playerHypotheses: nextHypotheses } },
      matched: false,
      messageRu: noteRu,
      messageEn: noteEn,
    };
  }

  const alreadyUnlocked = cur.unlockedSyntheses.includes(matchedSyn.id);
  const nextEvidenceStates: Record<string, EvidenceState> = {
    ...cur.evidenceStates,
    [clueA]: 'linked',
    [clueB]: 'linked',
    [matchedSyn.producesEvidenceId]: 'linked',
  };
  const nextDiscoveredVia: Record<string, string> = {
    ...cur.discoveredVia,
    [matchedSyn.producesEvidenceId]: `synthesis:${matchedSyn.id}`,
  };
  const nextSyntheses = alreadyUnlocked
    ? cur.unlockedSyntheses
    : [...cur.unlockedSyntheses, matchedSyn.id];
  const nextFlags = world.storyFlags.includes(matchedSyn.unlocksFlag)
    ? world.storyFlags
    : [...world.storyFlags, matchedSyn.unlocksFlag];

  const hypId = `syn_${matchedSyn.id}`;
  const nextHypotheses = cur.playerHypotheses.some((h) => h.id === hypId)
    ? cur.playerHypotheses
    : [
        ...cur.playerHypotheses,
        {
          id: hypId,
          clueA,
          clueB,
          matched: true,
          noteRu: matchedSyn.summaryRu,
          noteEn: matchedSyn.summaryEn,
        },
      ];

  const nextAct = Math.max(world.act, inferActFromSyntheses(nextSyntheses)) as ActNumber;
  const nextNodes = computeActiveStoryNodes(nextEvidenceStates, nextSyntheses, nextAct);

  return {
    world: {
      ...world,
      act: nextAct,
      storyFlags: nextFlags,
      mystery: {
        ...cur,
        evidenceStates: nextEvidenceStates,
        discoveredVia: nextDiscoveredVia,
        unlockedSyntheses: nextSyntheses,
        playerHypotheses: nextHypotheses,
        activeStoryNodes: nextNodes,
      },
    },
    matched: true,
    synthesis: matchedSyn,
    alreadyUnlocked,
    messageRu: `${matchedSyn.titleRu}: ${matchedSyn.summaryRu}`,
    messageEn: `${matchedSyn.titleEn}: ${matchedSyn.summaryEn}`,
  };
}

function inferActFromSyntheses(unlockedSyntheses: readonly string[]): ActNumber {
  if (unlockedSyntheses.includes('syn_solstice_reconciliation')) return 4;
  if (
    unlockedSyntheses.includes('syn_1969_vera_and_seventh') ||
    unlockedSyntheses.includes('syn_karst_water_circuit')
  ) {
    return 3;
  }
  if (unlockedSyntheses.length > 0) return 2;
  return 1;
}

function computeActiveStoryNodes(
  evidenceStates: Record<string, EvidenceState>,
  unlockedSyntheses: readonly string[],
  act: ActNumber
): string[] {
  const nodes = new Set<string>(['act1_quiet_cracks']);
  const discoveredIds = Object.keys(evidenceStates);
  if (
    act >= 2 ||
    discoveredIds.some((id) =>
      ['ev_r02_11_cenotaphs', 'ev_r02_tihon_blueprint', 'ev_r04_25th_cup', 'ev_r04_empty_boats', 'ev_r05_timetable_1994'].includes(id)
    )
  ) {
    nodes.add('act2_valley_layers');
  }
  if (
    act >= 3 ||
    unlockedSyntheses.length >= 2 ||
    discoveredIds.some((id) =>
      ['ev_r06_1966_cinema_reel', 'ev_r07_shaft4_core', 'ev_r07_ro_tape_1986'].includes(id)
    )
  ) {
    nodes.add('act3_horizon_and_reels');
  }
  if (
    act >= 4 ||
    discoveredIds.some((id) =>
      ['ev_r08_seven_feathers_altar', 'ev_r08_hall_1994', 'ev_r08_vera_echo'].includes(id)
    )
  ) {
    nodes.add('act4_root_gallery_climax');
  }
  return Array.from(nodes);
}

/**
 * Automatically maps region NPC dialogues, POIs, secrets, and collectibles to their canonical
 * mystery evidence IDs so normal exploration naturally feeds the investigation journal.
 */
export function resolveEvidenceForWorldAction(action: {
  npcId?: NpcId;
  interactableId?: string;
  collectionItemId?: string;
  eventId?: string;
}): string[] {
  const found: string[] = [];
  if (action.npcId === 'mila') found.push('ev_r01_mila_ribbon');
  if (action.npcId === 'pukhlya') found.push('ev_r01_ro_away_letter');
  if (action.npcId === 'seventh_hen') found.push('ev_r01_five_in_window');
  if (action.npcId === 'marfa_kovalchuk' || action.npcId === 'ignat_gromov') found.push('ev_r02_11_cenotaphs');
  if (action.npcId === 'tihon_beryozov') found.push('ev_r02_tihon_blueprint');
  if (action.npcId === 'aglaya_mokhovaya' || action.npcId === 'alpha_vixen') found.push('ev_r03_mycelium_atlas');
  if (action.npcId === 'polina_zhemchugova') found.push('ev_r04_25th_cup');
  if (action.npcId === 'arseny_vodov' || action.npcId === 'danila_shchukin') found.push('ev_r04_empty_boats');
  if (action.npcId === 'oksana_beregovaya') found.push('ev_r04_karst_hydrophone');
  if (action.npcId === 'klavdia_streltsova' || action.npcId === 'nikolay_conductor') found.push('ev_r05_timetable_1994');
  if (action.npcId === 'lev_solovyov' || action.npcId === 'boris_karuselny') found.push('ev_r06_1966_cinema_reel');
  if (action.npcId === 'inna_steklova') found.push('ev_r06_double_exposure');
  if (action.npcId === 'ksenia_lednyova') found.push('ev_r07_ro_tape_1986');
  if (action.npcId === 'vera_vesnova') found.push('ev_r08_vera_echo');

  if (action.interactableId === 'poi_village_belfry') found.push('ev_r02_11_cenotaphs');
  if (action.interactableId === 'obj_borehole_shaft_4' || action.collectionItemId === 'core_1978_shaft4') {
    found.push('ev_r07_shaft4_core');
  }
  if (action.interactableId === 'obj_seven_feathers_altar') found.push('ev_r08_seven_feathers_altar');
  if (action.interactableId === 'obj_solstice_seed_core') found.push('ev_r08_vera_echo');
  if (action.collectionItemId === 'imprint_1994_eleven_tickets') found.push('ev_r08_hall_1994');
  if (action.collectionItemId === 'tape_lednyov_1986' || action.eventId === 'evt_north_tape_decode') {
    found.push('ev_r07_ro_tape_1986');
  }
  if (action.collectionItemId === 'reel_1966_vera') found.push('ev_r06_1966_cinema_reel');

  return Array.from(new Set(found));
}

/**
 * Enriches the epilogue of any of the 6 canonical endings with the player's actual
 * cross-region discoveries, syntheses, and world consequences — without altering ending conditions.
 */
export function buildEndingNarrativeEpilogue(
  ending: EndingType,
  world: GlobalWorldState,
  ru: boolean
): string[] {
  const mystery = ensureMysteryState(world.mystery);
  const lines: string[] = [];

  const synCount = mystery.unlockedSyntheses.length;
  const evCount = Object.keys(mystery.evidenceStates).length;

  if (ru) {
    lines.push(`Открыто свидетельств Долины: ${evCount}, сквозных сопоставлений: ${synCount}.`);
  } else {
    lines.push(`Valley evidence uncovered: ${evCount}, cross-region deductions: ${synCount}.`);
  }

  const hasConseq = (c: WorldConsequenceId) => world.consequences.includes(c);

  if (hasConseq('belfry_rings_at_noon')) {
    lines.push(
      ru
        ? 'Над Бережками снова бьёт бронзовая звонница Марфы — деревня больше не боится тишины.'
        : 'Marfa’s bronze belfry rings over Berezhki once more—the village no longer fears silence.'
    );
  }
  if (hasConseq('mila_unmasked') || mystery.unlockedSyntheses.includes('syn_2016_mila_mask')) {
    lines.push(
      ru
        ? 'Мила сняла фарфоровую маску и хранит 25-ю чашку кинцуги на свету.'
        : 'Mila laid aside her porcelain mask and keeps the 25th kintsugi cup in the daylight.'
    );
  }
  if (hasConseq('eleven_released') || mystery.unlockedSyntheses.includes('syn_1994_eleven_truth')) {
    lines.push(
      ru
        ? 'Ведомость рейса 17:00 закрыта: память об Одиннадцати 1994 года обрела покой.'
        : 'The 17:00 manifest is closed: the memory of the Eleven from 1994 rests in peace.'
    );
  }
  if (ending === 'solstice' && mystery.unlockedSyntheses.includes('syn_solstice_reconciliation')) {
    lines.push(
      ru
        ? 'Тётушка Ро и Эхо Веры простились у Живого Семени — иней над Поляной тает тёплой весенней росой.'
        : 'Aunt Ro and Vera’s Echo said their farewell at the Living Seed—frost over Quiet Meadow melts into spring dew.'
    );
  }

  return lines;
}
