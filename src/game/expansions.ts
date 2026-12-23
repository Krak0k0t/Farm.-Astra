import {
  ArtifactId,
  CampaignMode,
  Difficulty,
  GameSimulationState,
  MilaPrequelImpact,
  SaveProgress,
} from './types';

export interface ExpansionCampaignMeta {
  id: Exclude<CampaignMode, 'main'>;
  numberLabel: string;
  daysRangeLabel: string;
  titleEn: string;
  titleRu: string;
  subtitleEn: string;
  subtitleRu: string;
  recommendedAfterEn: string;
  recommendedAfterRu: string;
}

export const EXPANSION_CAMPAIGNS: readonly ExpansionCampaignMeta[] = [
  {
    id: 'mila_prequel',
    numberLabel: 'Prequel',
    daysRangeLabel: '7 Days',
    titleEn: "Before Arrival · Through Mila's Eyes",
    titleRu: 'Неделя до приезда · Глазами Милы',
    subtitleEn: 'Arrange 25 teacups, gild kintsugi seams & prepare 3 tallow candles',
    subtitleRu: '25 фарфоровых чашек, золотые швы кинцуги и три восковые свечи',
    recommendedAfterEn: 'Playable anytime · shapes Garr’s main story',
    recommendedAfterRu: 'Доступно сразу · откликается в основном прохождении',
  },
  {
    id: 'lower_apiaries',
    numberLabel: 'Act II',
    daysRangeLabel: '7 Days',
    titleEn: 'Next Stop After 17:00 · Lower Apiaries',
    titleRu: 'Акт II · Следующая станция после 17:00 — Нижние Пасеки',
    subtitleEn: 'Board the abandoned valley bus, enter the buried post office & break or join the loop',
    subtitleRu: 'Рейс после третьего финала: старое почтовое отделение и тайна Третьего дома',
    recommendedAfterEn: 'Continues Secret Ending III · The Seventh',
    recommendedAfterRu: 'Прямое продолжение финала «Седьмая»',
  },
  {
    id: 'winter_frost',
    numberLabel: 'Frost',
    daysRangeLabel: 'Days 22–28',
    titleEn: 'Silent Frost · Root Gallery',
    titleRu: 'Тихий иней · Дни 22–28 и Галерея корней',
    subtitleEn: 'Carry living hearth embers beneath the frozen pond to meet the Seven Hens’ origin',
    subtitleRu: 'Переноси живое тепло очага и спустись под замёрзший пруд к началу Семи кур',
    recommendedAfterEn: 'Continues after Day 21 into Winter Solstice',
    recommendedAfterRu: 'Зимнее продолжение фермы после 21-го дня',
  },
] as const;

export interface SideDayScript {
  day: number;
  titleEn: string;
  titleRu: string;
  objectiveEn: string;
  objectiveRu: string;
  echoEn: string;
  echoRu: string;
}

export const MILA_PREQUEL_DAYS: readonly SideDayScript[] = [
  {
    day: 1,
    titleEn: 'Aunt Ro Packs Her Coat',
    titleRu: 'Тётушка Ро собирает пальто',
    objectiveEn: 'Arrange the teacup shelf inside your cottage & check the plum jam cellar.',
    objectiveRu: 'Расставь фарфоровые чашки на полке и проверь подвал со сливовым вареньем.',
    echoEn: 'Aunt Ro tied an indigo thread around the gate before boarding the morning train.',
    echoRu: 'Тётушка Ро повязала синюю нить на калитку и наказала ждать внука с города.',
  },
  {
    day: 2,
    titleEn: 'Twenty-Four Lace Cups',
    titleRu: 'Двадцать четыре чашки с кружевом',
    objectiveEn: 'Dust the porcelain cups (target 25) and mend the mask rim with kintsugi wax.',
    objectiveRu: 'Протри чашки на полке (к 25-й) и подклей трещину на маске золотым лаком кинцуги.',
    echoEn: 'A cracked cup keeps tea warmer than a whole one—so Pukhlya claims.',
    echoRu: '«Треснутая чашка держит тепло дольше целой», — повторяет дед Пухля за ульями.',
  },
  {
    day: 3,
    titleEn: 'Plum Jam Beneath the Latch',
    titleRu: 'Сливовое варенье под крючком',
    objectiveEn: 'Stir plum jam at the latched cellar door & visit Elder Pukhlya.',
    objectiveRu: 'Помешай сливовое варенье у двери подвала и загляни к деду Пухле за воском.',
    echoEn: 'If the jam keeps bubbling by itself, remember to latch it from the outside.',
    echoRu: 'Если варенье начинает дышать в темноте — лучше накинуть крючок снаружи.',
  },
  {
    day: 4,
    titleEn: 'Three Tallow Candles',
    titleRu: 'Три восковые свечи',
    objectiveEn: 'Prepare tallow candles at Pukhlya’s workshop & count the six hens—plus one.',
    objectiveRu: 'Сделай три восковые свечи у Пухли и пересчитай шесть куриц... и седьмую.',
    echoEn: 'All three wicks lean slightly toward Aunt Ro’s empty porch.',
    echoRu: 'Фитили всех трёх свечей тянутся строго к пустому крыльцу тётушки Ро.',
  },
  {
    day: 5,
    titleEn: 'The Twenty-Fifth Cup',
    titleRu: 'Двадцать пятая чашка',
    objectiveEn: 'Set the unpainted twenty-fifth cup on the shelf for the guest arriving soon.',
    objectiveRu: 'Поставь на полку двадцать пятую чашку без росписи — для будущего гостя.',
    echoEn: 'She never liked guests who stayed only one weekend.',
    echoRu: 'Она оставила место на полке для того, кто останется дольше, чем на выходные.',
  },
  {
    day: 6,
    titleEn: 'Gold Over Porcelain',
    titleRu: 'Золото поверх фарфора',
    objectiveEn: 'Seal the third kintsugi seam on your smiling mask and tidy the porch lantern.',
    objectiveRu: 'Проведи третий золотой шов по улыбке маски и протри фонарь у крыльца.',
    echoEn: 'Smiles stay steadier in the wind when brushed with warm gold.',
    echoRu: 'Улыбка не дрогнет на сентябрьском ветру, если проклеить трещины тёплым золотом.',
  },
  {
    day: 7,
    titleEn: 'The 17:00 Bus Dust',
    titleRu: 'Пыль автобуса на 17:00',
    objectiveEn: 'Complete any remaining preps & wait at the porch chair for Garr’s arrival.',
    objectiveRu: 'Заверши приготовления и встреть вечер перед самым приездом Гарра.',
    echoEn: 'Down the southern lane, headlights turn toward Quiet Meadow.',
    echoRu: 'На южной дороге уже показались фары автобуса: Тихая Поляна ждёт.',
  },
] as const;

export const LOWER_APIARIES_DAYS: readonly SideDayScript[] = [
  {
    day: 1,
    titleEn: 'Platform Zero · Lower Apiaries',
    titleRu: 'Полустанок Нижние Пасеки',
    objectiveEn: 'Step into the buried Post Office beside the southern stop and sort the first letters.',
    objectiveRu: 'Войди в старое почтовое отделение у остановки и разбери первые письма.',
    echoEn: 'The 17:00 bus drops you where the rails end under dry meadow sedge.',
    echoRu: 'Автобус высадил тебя у обрыва старой насыпи: дальше дороги нет — только Нижние Пасеки.',
  },
  {
    day: 2,
    titleEn: 'The 1994 Timetable',
    titleRu: 'Расписание 1994 года',
    objectiveEn: 'Inspect the 1994 bus timetable & Aunt Ro’s brass wool balance in the Post Office.',
    objectiveRu: 'Изучи расписание 1994 года и медные весы для пряжи на почте.',
    echoEn: 'Every outgoing bus route leaves Lower Apiaries—yet none ever marked a return column.',
    echoRu: 'В расписании девяносто четвёртого года отмечены все утренние рейсы «туда» и ни одного обратно.',
  },
  {
    day: 3,
    titleEn: "Ro's Apprentice Ledger",
    titleRu: 'Тетрадь юной тётушки Ро',
    objectiveEn: 'Read Aunt Ro’s earliest knitting ledger & visit the Watch Ridge sundial.',
    objectiveRu: 'Прочти первую тетрадь Ро на почте и сверь тени у солнечных часов на холме.',
    echoEn: 'Long before Quiet Meadow, Aunt Ro braided wool to calm a restless valley.',
    echoRu: 'Ещё до Тихой Поляны юная Ро училась убаюкивать тревожную почву двадцатью одним рядом.',
  },
  {
    day: 4,
    titleEn: 'Deed to the Third House',
    titleRu: 'Купчая на Третий дом',
    objectiveEn: 'Examine the Third House deed in the Post Office & inspect the Stone Cairn.',
    objectiveRu: 'Открой купчую Третьего дома в почтовом отделении и проверь Межевой каирн.',
    echoEn: 'The Third House belongs to whoever walks away—built out of their own unfinished echo.',
    echoRu: 'Третий дом всегда строится из эха того, кто уехал не попрощавшись, чтобы место не пустовало.',
  },
  {
    day: 5,
    titleEn: 'Origin of the Furrow Eye',
    titleRu: 'Откуда смотрит грядка',
    objectiveEn: 'Inspect the Old Well & uncover the Soil Eye archive inside the Post Office.',
    objectiveRu: 'Загляни в каменный колодец и прочти папку «Борозда» в почтовом архиве.',
    echoEn: 'The meadow watches only because someone once taught it to dread empty winters.',
    echoRu: 'Глаз под землёй научился смотреть лишь потому, что кто-то очень боялся остаться один.',
  },
  {
    day: 6,
    titleEn: 'Torn Return Ticket',
    titleRu: 'Надорванный обратный билет',
    objectiveEn: 'Gather the five Post Office archive clues before tomorrow’s final decision.',
    objectiveRu: 'Собери все пять архивных писем на почте перед завтрашним выбором.',
    echoEn: 'Behind the counter, a stamp still inks tomorrow’s date in rosewax.',
    echoRu: 'За стойкой почты штемпель до сих пор сам пробивает на конвертах слово «ЗАВТРА».',
  },
  {
    day: 7,
    titleEn: 'Last Train or Back to the Meadow',
    titleRu: 'Вернуться за своими или разорвать круг',
    objectiveEn: 'Visit the Bus Stop or Post Office counter to decide the fate of Quiet Meadow.',
    objectiveRu: 'Подойди к остановке или стойке почты, чтобы принять последнее решение.',
    echoEn: 'Two threads remain in your palm: one pulls home to Mila & Pukhlya, one snaps the loom forever.',
    echoRu: 'В ладони остались две нити: одна зовёт вернуться за Милой и Пухлей, другая рвёт цикл.',
  },
] as const;

export const WINTER_FROST_DAYS: readonly SideDayScript[] = [
  {
    day: 22,
    titleEn: 'First Rime Over Clover',
    titleRu: 'Первый иней на клевере',
    objectiveEn: 'Kindle a hearth ember inside the Farmhouse or Greenhouse to raise Living Warmth.',
    objectiveRu: 'Возьми живой уголёк в Доме Ро или Теплице, чтобы согреться среди первого инея.',
    echoEn: 'Silver frost blankets Quiet Meadow while the pond turns to pale sky-glass.',
    echoRu: 'Серебряный иней лёг на клевер, а пруд затянулся матовым голубым льдом.',
  },
  {
    day: 23,
    titleEn: 'Glass Over the Pond',
    titleRu: 'Лёд над тихой водой',
    objectiveEn: 'Carry a glowing ember to the Frozen Pond to thaw the descent to Root Gallery.',
    objectiveRu: 'Принеси живое тепло к замёрзшему пруду, чтобы растопить спуск в Галерею корней.',
    echoEn: 'Warm amber roots glimmer slowly beneath six inches of meadow ice.',
    echoRu: 'Под толстым льдом пруда просвечивают тёплые янтарные арки корней.',
  },
  {
    day: 24,
    titleEn: 'Embers Between Neighbors',
    titleRu: 'Огонь для соседей',
    objectiveEn: 'Bring hearth embers to warm Mila & Elder Pukhlya before descending underground.',
    objectiveRu: 'Поделись теплом очага с Милой и дедом Пухлей, чтобы иней не тронул их дома.',
    echoEn: 'Even through frost, Mila’s teacups chime softly when warmth steps across her threshold.',
    echoRu: 'Даже в мороз чашки Милы звонко отзываются, когда на порог ступает живой огонёк.',
  },
  {
    day: 25,
    titleEn: 'Root Gallery',
    titleRu: 'Подземная галерея корней',
    objectiveEn: 'Step through the thawed Pond opening into the underground Root Gallery.',
    objectiveRu: 'Спустись сквозь проталину пруда в подземную Галерею корней.',
    echoEn: 'Down below, roots weave cathedral arches lined with silent winter honeycombs.',
    echoRu: 'Внизу корни сплетают своды, в которых зимуют янтарные соты без единой пчелы.',
  },
  {
    day: 26,
    titleEn: 'Origin of Seven Hens',
    titleRu: 'Начало Семи кур',
    objectiveEn: 'Inspect the Seven Feathers Altar inside Root Gallery & check Pukhlya’s hives.',
    objectiveRu: 'Осмотри гнездо Седьмого пера в Галерее корней и ульи Пухли.',
    echoEn: 'Six hens were born of clay and straw; the seventh was knitted from a sister’s winter scarf.',
    echoRu: 'Шесть куриц вышли из соломы, а седьмая родилась из старого зимнего шарфа тётушки Ро.',
  },
  {
    day: 27,
    titleEn: 'Seed Core Beneath Frost',
    titleRu: 'Живое семя под снегом',
    objectiveEn: 'Awaken the Solstice Seed Core inside Root Gallery while keeping Living Warmth above 35%.',
    objectiveRu: 'Отогрей сердцевину семени в Галерее корней, удерживая тепло выше 35%.',
    echoEn: 'Every root hums in one patient note, waiting for the shortest day to turn.',
    echoRu: 'Все корни под фермой гудят в одну спокойную ноту, дожидаясь перелома зимы.',
  },
  {
    day: 28,
    titleEn: 'Silent Solstice',
    titleRu: 'Тихое солнцестояние',
    objectiveEn: 'Kindle the Solstice Lantern inside Root Gallery—or knit the winter row by the hearth.',
    objectiveRu: 'Зажги фонарь солнцестояния в Галерее корней или довяжи зимний ряд у очага.',
    echoEn: 'Beneath frost and soil alike, the longest night softens into pale spring dusk.',
    echoRu: 'Самая длинная ночь отступает: под инеем уже слышно тихое весеннее дыхание.',
  },
] as const;

export const UNRAVEL_CLUE_SOURCES = ['stone_cairn', 'cedar_dock', 'cellar', 'barn'] as const;

export function isWinterFrostState(
  state: Pick<GameSimulationState, 'campaignMode' | 'day'>
): boolean {
  return state.campaignMode === 'winter_frost' || state.day >= 22;
}

const CAMPAIGN_START_CONFIG: Record<
  CampaignMode,
  { startDiary: string; warmth: number; sweaterRows: number; pondDarkened: boolean; greenhouseGrowth: number }
> = {
  main: {
    startDiary: 'Arrived in Quiet Meadow.',
    warmth: 2,
    sweaterRows: 0,
    pondDarkened: false,
    greenhouseGrowth: 20,
  },
  mila_prequel: {
    startDiary: 'Aunt Ro boarded the early train. Six days until her nephew arrives.',
    warmth: 2,
    sweaterRows: 0,
    pondDarkened: false,
    greenhouseGrowth: 20,
  },
  lower_apiaries: {
    startDiary: 'Stepped off the 17:00 bus at Lower Apiaries. The old rural post office door leans ajar.',
    warmth: 4,
    sweaterRows: 21,
    pondDarkened: true,
    greenhouseGrowth: 20,
  },
  winter_frost: {
    startDiary: 'Day 22. White rime settled across Quiet Meadow overnight, sealing the pond under pale ice.',
    warmth: 5,
    sweaterRows: 21,
    pondDarkened: true,
    greenhouseGrowth: 55,
  },
};

export function getCampaignArtifactReflection(
  campaign: CampaignMode,
  artifacts: readonly ArtifactId[],
  ru = false
): string | null {
  if (!artifacts.length || (campaign !== 'lower_apiaries' && campaign !== 'winter_frost')) {
    return null;
  }
  const has = (id: ArtifactId) => artifacts.includes(id);
  if (campaign === 'lower_apiaries') {
    if (has('aunt_ro_tape')) {
      return ru
        ? 'Нагрудный диктофон тёти Ро в кармане слегка гудит на 17:00 — словно узнаёт расписание Нижних Пасек.'
        : "Aunt Ro's pocket tape hums faintly at 17:00—as if recognizing the handwriting inside Lower Apiaries.";
    }
    if (has('seventh_feather')) {
      return ru
        ? 'Седьмое перо из сарая теплится в ладони, указывая на дверь занесённого почтового отделения.'
        : "The Seventh Hen's heavy feather warms against your pocket, pointing straight toward the post office door.";
    }
    if (has('cellar_key') || has('knitted_sweater')) {
      return ru
        ? 'Даже за границей усадьбы ключ погреба и петля свитера отзываются эхом на каждый поворот автобуса.'
        : 'Even past the valley rim, the cellar brass key and sweater hem echo softly with every bus turn.';
    }
    return null;
  }
  if (has('seventh_feather')) {
    return ru
      ? 'Тёплое перо в кармане шевелится само: под коркой пруда всё ещё слышно кудахтанье начала.'
      : "The warm Seventh Feather stirs in your pocket—listening to the muffled cluck beneath the pond's ice shelf.";
  }
  if (has('meadow_eye') || has('pink_seedling')) {
    return ru
      ? 'Память луга и розовый росток хранят слабый жар под первым инеем.'
      : 'Both Meadow Eye glass and the pink seedling preserve a steady ember beneath the first December frost.';
  }
  if (has('mask_ribbon') || has('giant_tooth')) {
    return ru
      ? 'Лента от маски Милы и восковая память Пухли не дают холоду погасить дорогу к пруду.'
      : "Mila's satin mask ribbon and Pukhlya's wax token steady your lantern along the frosted lane.";
  }
  return null;
}

export function createCampaignState(
  campaign: CampaignMode,
  difficulty: Difficulty = 'classic',
  existingArtifacts: ArtifactId[] = [],
  hintsEnabled = true,
  prequelImpact?: MilaPrequelImpact
): GameSimulationState {
  const baseDay = campaign === 'winter_frost' ? 22 : 1;
  const protagonist = campaign === 'mila_prequel' ? 'mila' : 'garr';
  const playerName = campaign === 'mila_prequel' ? 'Mila' : 'Garr';
  const cfg = CAMPAIGN_START_CONFIG[campaign];
  const presetSweater = cfg.sweaterRows > 0;
  const artifactEcho = getCampaignArtifactReflection(campaign, existingArtifacts, false);
  const startDiary = artifactEcho
    ? [
        { day: baseDay, text: cfg.startDiary },
        { day: baseDay, text: artifactEcho },
      ]
    : [{ day: baseDay, text: cfg.startDiary }];

  return {
    playerName,
    day: baseDay,
    chapter: campaign === 'winter_frost' ? 'ch_8' : 'ch_1',
    phase: 'morning',
    difficulty,
    campaignMode: campaign,
    protagonist,
    campaignDay: 1,
    warmth: cfg.warmth,
    purity: 1,
    totalHarvested: campaign === 'winter_frost' ? 14 : 0,
    cozyMeter: difficulty === 'story' ? 100 : difficulty === 'classic' ? 88 : 76,
    freeActionsLeft: 2,
    bedsTendedToday: false,
    fishedToday: false,
    fedChickensToday: false,
    talkedMilaToday: false,
    talkedPukhlyaToday: false,
    eventResolvedToday: false,
    knittedToday: false,
    cellarVisitedToday: false,
    unfinishedTasksFromYesterday: [],
    skippedFeedingYesterday: false,
    sweaterRows: cfg.sweaterRows,
    sweaterMaterials: presetSweater ? Array(cfg.sweaterRows).fill('pink_yarn') : [],
    scaredChickens: false,
    blinkedPondDay14: campaign !== 'mila_prequel',
    wavedAtEyeDay12: presetSweater ? true : null,
    lastPlayedHour: new Date().getHours(),
    unravelClues: [],
    sweaterUnraveled: false,
    milaTeacupsArranged: prequelImpact?.cupsCount && campaign !== 'mila_prequel' ? prequelImpact.cupsCount : campaign === 'mila_prequel' ? 5 : 24,
    milaMaskSeams: prequelImpact?.maskStyle === 'kintsugi' ? 3 : 0,
    milaCandlesPrepared: prequelImpact?.candlesBlessed ? 3 : 0,
    milaPlumJamCount: 0,
    postOfficeLetters: [],
    act2Choice: null,
    livingWarmth: campaign === 'winter_frost' ? 86 : 100,
    carryingEmber: campaign === 'winter_frost',
    pondThawed: false,
    rootGalleryVisions: [],
    plots: Array.from({ length: 6 }, (_, i) => ({
      id: i,
      state: i < 2 ? 'planted' : 'empty',
      crop: i < 2 ? 'pink_bloom' : null,
      growthDays: 0,
      wateredToday: false,
      eyePeekedToday: false,
    })),
    diary: startDiary,
    unlockedArtifacts: [...existingArtifacts],
    ending: null,
    day12ClockMinutes: 600,
    day12EyeActive: false,
    day12EyeElapsed: 0,
    day12DreadOffset: 0,
    day12SixthClucked: false,
    day12ExtraWaterOffered: false,
    day12ExtraWaterDone: false,
    day12PondDarkened: cfg.pondDarkened,
    milaTalkCountToday: 0,
    pukhlyaTalkCountToday: 0,
    daysSinceDiaryOpened: 0,
    diaryOpenedToday: false,
    diaryTypoTriggered: false,
    greenhouseGrowth: cfg.greenhouseGrowth,
    greenhouseLookedAt: false,
    day20EyeChoice: null,
    day21SeventhSpoken: false,
    visitedLateAtNight: false,
    interiorVisits: {
      hero_house: 0,
      mila_house: 0,
      pukhlya_house: 0,
      cellar: 0,
      greenhouse: 0,
      coop_interior: 0,
      barn: 0,
      third_house: 0,
      post_office: 0,
      root_gallery: 0,
    },
    inspectedInteriorItems: [],
    roLetterSentToday: false,
    roLetterReplyPending: false,
    roReplyReceivedDay: null,
    pukhlyaToothJar: campaign === 'winter_frost',
    hintsEnabled,
  };
}

export function getSideCampaignDayScript(state: GameSimulationState): SideDayScript | null {
  if (state.campaignMode === 'mila_prequel') {
    const idx = Math.max(0, Math.min(MILA_PREQUEL_DAYS.length - 1, (state.campaignDay || 1) - 1));
    return MILA_PREQUEL_DAYS[idx];
  }
  if (state.campaignMode === 'lower_apiaries') {
    const idx = Math.max(0, Math.min(LOWER_APIARIES_DAYS.length - 1, (state.campaignDay || 1) - 1));
    return LOWER_APIARIES_DAYS[idx];
  }
  if (isWinterFrostState(state)) {
    const idx = Math.max(0, Math.min(WINTER_FROST_DAYS.length - 1, state.day - 22));
    return WINTER_FROST_DAYS[idx];
  }
  return null;
}

function appendUniqueCollectionEntry<K extends 'unravelClues' | 'postOfficeLetters' | 'rootGalleryVisions'>(
  state: GameSimulationState,
  field: K,
  entryId: string,
  text: string,
  uncanny: boolean,
  extra?: Partial<GameSimulationState>
): { next: GameSimulationState; newlyFound: boolean } {
  const existing = state[field] ?? [];
  if (existing.includes(entryId)) {
    return { next: state, newlyFound: false };
  }
  return {
    next: {
      ...state,
      ...extra,
      [field]: [...existing, entryId],
      diary: [
        ...state.diary,
        {
          day: state.day,
          text,
          uncanny,
        },
      ],
    },
    newlyFound: true,
  };
}

/* ---------- Expansion 2: Unraveled Thread (Days 15-21 + Ending IV) ---------- */
export function collectUnravelClue(
  state: GameSimulationState,
  sourceId: string,
  ru: boolean
): { next: GameSimulationState; newlyFound: boolean } {
  if (state.campaignMode !== 'main' || state.day < 15) {
    return { next: state, newlyFound: false };
  }
  const clueLineMap: Record<string, { ru: string; en: string }> = {
    stone_cairn: {
      ru: '[Нить I] Под нижним камнем межи найдена распущенная нить с запиской Ро: «двадцать первый ряд закрывает нас обоих».',
      en: '[Thread I] Under the cairn slate lies an unraveled indigo thread and Ro’s slip: "row 21 binds us both."',
    },
    cedar_dock: {
      ru: '[Нить II] В уключине кедровой лодки спрятана медная шпулька с обратным ходом — нить расплетает петлю, если тянуть у колодца.',
      en: '[Thread II] Inside the cedar skiff oarlock hides a reverse-wound brass spool—designed to undo the pattern at the Old Well.',
    },
    cellar: {
      ru: '[Нить III] Под биркой «сезон 21» в погребе вшит узелок распускания: «не связывай конец, отпусти его».',
      en: '[Thread III] Tucked beneath the "season 21" sock tag is an unbinding slipknot: "never bind the final stitch."',
    },
    barn: {
      ru: '[Нить IV] Под стружкой верстака в сарае найдена старая схема станка: «Колодец на западе возвращает чужую шерсть земле».',
      en: '[Thread IV] Under barn bench shavings lies a loom diagram: "The western stone well returns borrowed wool to the loam."',
    },
    old_well: {
      ru: '[Нить V] Вокруг сруба колодца вырезаны шаги распускания — семь витков против солнца.',
      en: '[Thread V] Carved into the stone well rim are seven counter-clockwise unwinding steps.',
    },
  };
  const note = clueLineMap[sourceId] ?? {
    ru: `[Нить] Скрытый кончик пряжи найден (${sourceId}).`,
    en: `[Thread] Recovered an untraced thread end (${sourceId}).`,
  };
  return appendUniqueCollectionEntry(state, 'unravelClues', sourceId, ru ? note.ru : note.en, true);
}

export function canUnravelAtOldWell(state: GameSimulationState): boolean {
  if (state.campaignMode !== 'main' || state.ending) return false;
  if (state.day < 15) return false;
  const clueCount = (state.unravelClues ?? []).length;
  return clueCount >= 3 || (state.day >= 20 && clueCount >= 2);
}

export function performOldWellUnravel(
  state: GameSimulationState,
  ru: boolean
): GameSimulationState {
  return {
    ...state,
    sweaterUnraveled: true,
    sweaterRows: 0,
    ending: 'unraveled',
    diary: [
      ...state.diary,
      {
        day: state.day,
        text: ru
          ? 'Ты опустил конец распущенной нити в тёплый колодец. Две минуты — и весь свитер вернулся землёй. Тётушка Ро вышла на крыльцо без загадок.'
          : 'You lowered the loose tail into the warm well. Row by row the sweater dissolved softly back into meadow clover, and Aunt Ro stepped onto the porch unmasked.',
        uncanny: false,
      },
    ],
  };
}

/* ---------- Expansion 3: Mila Prequel Actions ---------- */
export function arrangeMilaTeacups(state: GameSimulationState, ru: boolean): GameSimulationState {
  const nextCount = Math.min(25, (state.milaTeacupsArranged ?? 0) + 5);
  return {
    ...state,
    milaTeacupsArranged: nextCount,
    talkedMilaToday: true,
    warmth: state.warmth + 1,
    diary: [
      ...state.diary,
      {
        day: state.day,
        text: ru
          ? `Выставила на полку ${nextCount}/25 фарфоровых чашек. Двадцать пятая остаётся белой до приезда гостя.`
          : `Aligned ${nextCount}/25 lace teacups on the parlor shelf. The twenty-fifth stays bare until our guest arrives.`,
      },
    ],
  };
}

export function mendMilaMaskKintsugi(state: GameSimulationState, ru: boolean): GameSimulationState {
  const nextSeams = Math.min(3, (state.milaMaskSeams ?? 0) + 1);
  return {
    ...state,
    milaMaskSeams: nextSeams,
    warmth: state.warmth + 1,
    diary: [
      ...state.diary,
      {
        day: state.day,
        text: ru
          ? `Закрепила золотой шов кинцуги на фарфоровой маске (${nextSeams}/3). Улыбка держится ровно.`
          : `Sealed a golden kintsugi seam along the porcelain mask (${nextSeams}/3). The smile holds steady in the breeze.`,
      },
    ],
  };
}

export function prepareMilaPlumJam(state: GameSimulationState, ru: boolean): GameSimulationState {
  const nextJam = (state.milaPlumJamCount ?? 0) + 1;
  return {
    ...state,
    milaPlumJamCount: nextJam,
    bedsTendedToday: true,
    diary: [
      ...state.diary,
      {
        day: state.day,
        text: ru
          ? `Помешала сливовое варенье за подвальной дверью (#${nextJam}) и осторожно накинула крючок снаружи.`
          : `Stirred the plum jam beyond the basement stairs (#${nextJam}) and fastened the outer latch cleanly.`,
        uncanny: true,
      },
    ],
  };
}

export function blessPukhlyaCandle(state: GameSimulationState, ru: boolean): GameSimulationState {
  const nextCandles = Math.min(3, (state.milaCandlesPrepared ?? 0) + 1);
  return {
    ...state,
    milaCandlesPrepared: nextCandles,
    talkedPukhlyaToday: true,
    cozyMeter: Math.min(100, state.cozyMeter + 6),
    diary: [
      ...state.diary,
      {
        day: state.day,
        text: ru
          ? `Отлили с дедом Пухлей восковую свечу (${nextCandles}/3). Пламя тянется к дому тётушки Ро.`
          : `Dipped a beeswax tallow candle with Elder Pukhlya (${nextCandles}/3). Its flame leans gently toward Aunt Ro's porch.`,
      },
    ],
  };
}

export function buildMilaPrequelImpact(state: GameSimulationState): MilaPrequelImpact {
  return {
    cupsCount: Math.max(24, Math.min(25, state.milaTeacupsArranged ?? 24)),
    maskStyle: (state.milaMaskSeams ?? 0) >= 2 ? 'kintsugi' : 'porcelain',
    candlesBlessed: (state.milaCandlesPrepared ?? 0) >= 3,
  };
}

/* ---------- Expansion 1: Act II Lower Apiaries Actions ---------- */
export function inspectPostOfficeArchive(
  state: GameSimulationState,
  letterId: string,
  ru: boolean
): { next: GameSimulationState; newlyFound: boolean } {
  const labels: Record<string, { ru: string; en: string }> = {
    timetable_1994: {
      ru: 'Расписание 1994 г.: все автобусы 08:00, 12:00 и 17:00 вписаны почерком тётушки Ро — как петля возврата.',
      en: '1994 Timetable: 08:00, 12:00, and 17:00 were inked in Aunt Ro’s neat hand—looped so travelers always arrive before sunset.',
    },
    ro_first_skein: {
      ru: 'Первая тетрадь Ро: она связала первый 21-рядный свитер, чтобы примирить почву долины с зимой.',
      en: "Ro's First Ledger: she knitted the original 21-row sweater to soothe the sleeping earth below Lower Apiaries.",
    },
    third_house_deed: {
      ru: 'Купчая Третьего дома: «Возводится автоматически для ушедшего в Финал III — чтобы его место за столом не остыло».',
      en: 'Third House Deed: "Raised automatically when a guest boards the 17:00 bus—so two cups remain warm."',
    },
    eye_origin: {
      ru: 'Архив «Борозда»: взгляд под землёй — не хищник, а древний корень памяти, боящийся одиночества.',
      en: 'Furrow File: the buried Eye is no predator, only an ancient memory-root terrified of an empty winter.',
    },
    return_ticket: {
      ru: 'Обратный билет без штемпеля: открывает выбор — вернуться за Милой и Пухлей или оборвать маршрут навсегда.',
      en: 'Unstamped Return Ticket: lets you return for Mila and Pukhlya or tear the timetable forever.',
    },
  };
  const info = labels[letterId] ?? {
    ru: `Архивная запись: ${letterId}`,
    en: `Archive file: ${letterId}`,
  };
  return appendUniqueCollectionEntry(
    state,
    'postOfficeLetters',
    letterId,
    ru ? info.ru : info.en,
    letterId === 'third_house_deed' || letterId === 'eye_origin'
  );
}

export function canTriggerAct2Finale(state: GameSimulationState): boolean {
  if (state.campaignMode !== 'lower_apiaries' || state.ending) return false;
  return state.campaignDay >= 7 || (state.postOfficeLetters ?? []).length >= 4;
}

export function resolveAct2FinalChoice(
  state: GameSimulationState,
  choice: 'return_for_mila' | 'break_loop',
  ru: boolean
): GameSimulationState {
  return {
    ...state,
    act2Choice: choice,
    ending: 'lower_apiaries',
    diary: [
      ...state.diary,
      {
        day: state.day,
        text:
          choice === 'return_for_mila'
            ? ru
              ? 'Ты развернул автобус обратно к Тихой Поляне — чтобы вывести Милу, Пухлю и Седьмую из зацикленного октября.'
              : 'You flagged the 17:00 bus back up the ridge—returning to bring Mila, Pukhlya, and the Seventh out of the October loop.'
            : ru
              ? 'Ты сжёг расписание 1994 года в печке Нижних Пасек. За окном впервые за тридцать лет пошёл настоящий ветер.'
              : 'You burned the 1994 timetable in the post office stove. Outside, wind shifted north for the first time in thirty autumns.',
      },
    ],
  };
}

/* ---------- Expansion 4: Winter Frost Days 22-28 & Living Warmth ---------- */
export function kindleEmberAtSource(
  state: GameSimulationState,
  source: 'hero_house' | 'greenhouse' | 'pukhlya_house',
  ru: boolean
): GameSimulationState {
  const boost = source === 'hero_house' ? 38 : source === 'greenhouse' ? 30 : 34;
  const nextWarmth = Math.min(100, (state.livingWarmth ?? 60) + boost);
  const label =
    source === 'hero_house'
      ? ru
        ? 'очага в доме тётушки Ро'
        : "Aunt Ro's kitchen hearth"
      : source === 'greenhouse'
        ? ru
          ? 'тёплого стекла теплицы'
          : 'the steaming greenhouse stove'
        : ru
          ? 'медовых свечей деда Пухли'
          : "Elder Pukhlya's tallow candles";

  return {
    ...state,
    livingWarmth: nextWarmth,
    carryingEmber: true,
    diary: [
      ...state.diary,
      {
        day: state.day,
        text: ru
          ? `Взял живой уголёк у ${label}. Живое тепло: ${nextWarmth}%.`
          : `Kindled a carrying ember from ${label}. Living Warmth: ${nextWarmth}%.`,
      },
    ],
  };
}

export function deliverWarmthToTarget(
  state: GameSimulationState,
  target: 'mila' | 'pukhlya' | 'pond' | 'coop',
  ru: boolean
): { next: GameSimulationState; thawedPondNow: boolean } {
  const hadEmber = state.carryingEmber || (state.livingWarmth ?? 0) >= 45;
  if (!hadEmber) {
    return { next: state, thawedPondNow: false };
  }
  const nextWarmth = Math.max(25, (state.livingWarmth ?? 70) - 12);
  let pondThawed = state.pondThawed;
  let thawedPondNow = false;
  let diaryText = '';

  if (target === 'pond') {
    if (!pondThawed) {
      pondThawed = true;
      thawedPondNow = true;
      diaryText = ru
        ? 'Приложил фонарь с живым углём ко льду пруда: проталина раскрыла ступени вниз, в Галерею корней.'
        : 'Pressed the ember lantern onto the pond ice—a circular thaw opened earthen stairs down into Root Gallery.';
    } else {
      diaryText = ru
        ? 'Осветил проталину на замёрзшем пруду. Проход в Галерею корней тёплый.'
        : 'Warmed the thawed aperture over the frozen pond. The descent into Root Gallery stays clear.';
    }
  } else if (target === 'mila') {
    diaryText = ru
      ? 'Поделился теплом очага с Милой. На её фарфоровой чашке растаяли ледяные узоры.'
      : "Shared living hearth warmth with Mila. Frost patterns melted cleanly off her tea shelf.";
  } else if (target === 'pukhlya') {
    diaryText = ru
      ? 'Согрел ульи Пухли угольком из дома Ро; сонные пчёлы загудели ровнее.'
      : "Warmed Pukhlya's winter hives with a live hearth ember; drowsy bees answered in a calm hum.";
  } else {
    diaryText = ru
      ? 'Осветил курятник угольком. Шесть кур прижались к соломе, а седьмая кивнула к пруду.'
      : 'Brought an ember beside the coop. Six hens nestled warmly while the seventh nodded toward the pond.';
  }

  return {
    next: {
      ...state,
      livingWarmth: nextWarmth,
      carryingEmber: target === 'pond' ? false : state.carryingEmber,
      pondThawed,
      talkedMilaToday: target === 'mila' ? true : state.talkedMilaToday,
      talkedPukhlyaToday: target === 'pukhlya' ? true : state.talkedPukhlyaToday,
      fedChickensToday: target === 'coop' ? true : state.fedChickensToday,
      fishedToday: target === 'pond' ? true : state.fishedToday,
      diary: [...state.diary, { day: state.day, text: diaryText }],
    },
    thawedPondNow,
  };
}

export function uncoverRootGalleryVision(
  state: GameSimulationState,
  visionId: string,
  ru: boolean
): { next: GameSimulationState; newlyFound: boolean } {
  const visionNotes: Record<string, { ru: string; en: string }> = {
    root_comb: {
      ru: 'Свод корней: соты здесь сложены не пчёлами, а переплетёнными нитями старой шали.',
      en: 'Root Arches: the subterranean honeycombs are woven not from wax alone, but braided winter shawl yarn.',
    },
    seven_feathers_nest: {
      ru: 'Алтарь Седьмой курицы: шесть белых перьев из соломы — и седьмое тяжёлое перо из шерстяного шарфа Ро.',
      en: "Seventh Hen's Roost: six white feathers spun from barn straw—and a seventh heavy plume spun from Aunt Ro's scarf.",
    },
    warm_seed_heart: {
      ru: 'Семя под инеем: сердцевина луга бьётся ровно раз в секунду — в такт спицам погреба.',
      en: 'Warm Seed Core: the valley heart pulses once per second—keeping exact time with the cellar knitting needles.',
    },
    solstice_lantern: {
      ru: 'Фонарь солнцестояния: живое тепло из теплицы, ульев и очага объединяет три дома без страха.',
      en: 'Solstice Lantern: combined embers from greenhouse, hives, and hearth bind every home without dread.',
    },
  };
  const note = visionNotes[visionId] ?? {
    ru: `Откровение корней: ${visionId}`,
    en: `Root Gallery vision: ${visionId}`,
  };
  return appendUniqueCollectionEntry(
    state,
    'rootGalleryVisions',
    visionId,
    ru ? note.ru : note.en,
    false,
    { livingWarmth: Math.min(100, (state.livingWarmth ?? 70) + 10) }
  );
}

export function canCompleteWinterSolstice(state: GameSimulationState): boolean {
  if (!isWinterFrostState(state)) return false;
  if (state.ending && state.ending !== 'harvest' && state.ending !== 'sweater' && state.ending !== 'unraveled') {
    return state.day >= 28;
  }
  const visions = (state.rootGalleryVisions ?? []).length;
  return state.day >= 28 || (state.day >= 26 && visions >= 3);
}

export function completeWinterSolstice(
  state: GameSimulationState,
  ru: boolean
): GameSimulationState {
  return {
    ...state,
    ending: 'solstice',
    diary: [
      ...state.diary,
      {
        day: state.day,
        text: ru
          ? 'В сердцевине Галереи корней зажёгся фонарь солнцестояния. Снег над Тихой Поляной стал тёплой весенней росой.'
          : 'The Solstice Lantern caught beneath the pond roots. Outside, meadow rime softened into quiet spring dew.',
      },
    ],
  };
}

export function stepWinterWarmthDecay(
  state: GameSimulationState,
  amount = 8
): GameSimulationState {
  if (!isWinterFrostState(state)) return state;
  const nextWarmth = Math.max(12, (state.livingWarmth ?? 80) - amount);
  return {
    ...state,
    livingWarmth: nextWarmth,
  };
}

export function saveHasCompletedCampaign(
  save: SaveProgress,
  campaign: CampaignMode
): boolean {
  return Boolean(save.completedCampaigns?.includes(campaign));
}
