import {
  ArtifactId,
  CampaignMode,
  ChapterId,
  ChapterMeta,
  CropKind,
  DailyQuotaTaskId,
  Difficulty,
  EndingType,
  FarmPlot,
  GameSimulationState,
  MilaPrequelImpact,
  SaveProgress,
} from './types';
import {
  collectUnravelClue,
  getSideCampaignDayScript,
  MILA_PREQUEL_DAYS,
  LOWER_APIARIES_DAYS,
  WINTER_FROST_DAYS,
} from './expansions';

export const CHAPTERS: ChapterMeta[] = [
  { id: 'ch_1', act: 1, number: 1, startDay: 1, endDay: 3, rewardArtifact: 'pink_seedling' },
  { id: 'ch_2', act: 1, number: 2, startDay: 4, endDay: 6, rewardArtifact: 'seventh_feather' },
  { id: 'ch_3', act: 2, number: 3, startDay: 7, endDay: 9, rewardArtifact: 'aunt_ro_tape' },
  { id: 'ch_4', act: 2, number: 4, startDay: 10, endDay: 12, rewardArtifact: 'giant_tooth' },
  { id: 'ch_5', act: 2, number: 5, startDay: 13, endDay: 14, rewardArtifact: 'mask_ribbon' },
  { id: 'ch_6', act: 3, number: 6, startDay: 15, endDay: 17, rewardArtifact: 'cellar_key' },
  { id: 'ch_7', act: 3, number: 7, startDay: 18, endDay: 20, rewardArtifact: 'knitted_sweater' },
  { id: 'ch_8', act: 3, number: 8, startDay: 21, endDay: 21, rewardArtifact: 'meadow_eye' },
];

export const SAVE_STORAGE_KEY = 'silent_farm_progress_v1';

export function getChapterForDay(day: number): ChapterId {
  const clamped = Math.max(1, Math.min(21, Math.floor(day)));
  for (const ch of CHAPTERS) {
    if (clamped >= ch.startDay && clamped <= ch.endDay) {
      return ch.id;
    }
  }
  return 'ch_8';
}

export function getChapterMeta(id: ChapterId): ChapterMeta {
  return CHAPTERS.find((c) => c.id === id) ?? CHAPTERS[0];
}

export function createInitialPlots(day: number): FarmPlot[] {
  return Array.from({ length: 6 }, (_, i) => {
    if (day === 12) {
      // On Day 12: plots 0, 2, 3 are planted morning beds; Plot #2 (id=1) is the Large Bed waiting unwatered for noon
      return {
        id: i,
        state: i === 1 ? 'planted' : i < 4 ? 'planted' : 'empty',
        crop: i === 1 ? 'root_eye' : i < 4 ? 'pink_bloom' : null,
        growthDays: 0,
        wateredToday: false,
        eyePeekedToday: false,
      };
    }
    if (day > 1 && i < 3) {
      return {
        id: i,
        state: i === 0 ? 'ready' : 'planted',
        crop: i === 0 ? 'pink_bloom' : 'turnip',
        growthDays: i === 0 ? 2 : 1,
        wateredToday: false,
        eyePeekedToday: false,
      };
    }
    return {
      id: i,
      state: 'empty',
      crop: null,
      growthDays: 0,
      wateredToday: false,
      eyePeekedToday: false,
    };
  });
}

export function createStateForChapter(
  chapterId: ChapterId,
  difficulty: Difficulty = 'classic',
  playerName = 'Garr',
  existingArtifacts: ArtifactId[] = [],
  hintsEnabled = true,
  prequelImpact?: MilaPrequelImpact
): GameSimulationState {
  const meta = getChapterMeta(chapterId);
  const startDay = meta.startDay;

  // Initialize faithful state matching entry conditions of the chapter
  const idx = CHAPTERS.findIndex((c) => c.id === chapterId);
  const initialWarmth = idx >= 4 ? 2 : 0;
  const initialPurity = idx >= 4 ? 1 : 0;
  const initialSweaterRows = Math.max(0, startDay - 1);

  return {
    playerName: playerName.trim() || 'Garr',
    day: startDay,
    chapter: chapterId,
    phase: 'morning',
    difficulty,
    campaignMode: 'main',
    protagonist: 'garr',
    campaignDay: 1,
    warmth: initialWarmth,
    purity: initialPurity,
    totalHarvested: idx * 3,
    cozyMeter: difficulty === 'story' ? 100 : difficulty === 'classic' ? 88 : 74,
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
    sweaterRows: initialSweaterRows,
    sweaterMaterials: Array.from({ length: initialSweaterRows }, (_, i) =>
      i % 4 === 3 ? 'soft_ash' : 'pink_yarn'
    ),
    scaredChickens: false,
    blinkedPondDay14: startDay > 14,
    wavedAtEyeDay12: startDay > 12 ? true : null,
    lastPlayedHour: new Date().getHours(),
    unravelClues: [],
    sweaterUnraveled: false,
    milaTeacupsArranged: prequelImpact?.cupsCount ?? 24,
    milaMaskSeams: prequelImpact?.maskStyle === 'kintsugi' ? 3 : 0,
    milaCandlesPrepared: prequelImpact?.candlesBlessed ? 3 : 0,
    milaPlumJamCount: 0,
    postOfficeLetters: [],
    act2Choice: null,
    livingWarmth: 100,
    carryingEmber: false,
    pondThawed: false,
    rootGalleryVisions: [],
    plots: createInitialPlots(startDay),
    diary: [
      {
        day: startDay,
        text:
          startDay === 1
            ? 'Arrived in Quiet Meadow. The air smells like warm bread and wet clover.'
            : `Woke up on Day ${startDay}. The kettle was already warm.`,
      },
    ],
    unlockedArtifacts: [...existingArtifacts],
    ending: null,
    day12ClockMinutes: startDay === 12 ? 540 : 600, // 09:00 on Day 12
    day12EyeActive: false,
    day12EyeElapsed: 0,
    day12DreadOffset: 0,
    day12SixthClucked: false,
    day12ExtraWaterOffered: false,
    day12ExtraWaterDone: false,
    day12PondDarkened: startDay > 12,
    milaTalkCountToday: 0,
    pukhlyaTalkCountToday: 0,
    daysSinceDiaryOpened: 0,
    diaryOpenedToday: false,
    diaryTypoTriggered: false,
    greenhouseGrowth: startDay >= 9 ? 35 : 0,
    greenhouseLookedAt: false,
    day20EyeChoice: null,
    day21SeventhSpoken: false,
    visitedLateAtNight: (() => {
      const h = new Date().getHours();
      return h >= 23 || h < 5;
    })(),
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
    pukhlyaToothJar: startDay > 10 || existingArtifacts.includes('giant_tooth'),
    hintsEnabled,
  };
}

/**
 * Hidden dread scale (0.0 .. 1.0).
 * Driven by day progression, harvests (feeding The Eye), and Day 12 micro-deltas.
 */
export function computeDread(
  state: Pick<GameSimulationState, 'day' | 'totalHarvested' | 'warmth' | 'purity' | 'difficulty'> &
    Partial<Pick<GameSimulationState, 'day12DreadOffset'>>
): number {
  const dayFactor = (state.day - 1) / 20; // 0..1
  const harvestBoost = Math.min(0.22, state.totalHarvested * 0.012);
  const difficultyMul =
    state.difficulty === 'story' ? 0.8 : state.difficulty === 'dread' ? 1.18 : 1.0;
  let raw = (dayFactor * 0.78 + harvestBoost) * difficultyMul;
  if (state.day === 12) {
    // Day 12 Director's Plan starts at 0.52 and reaches ~0.61 by event resolution
    raw = 0.52 + (state.day12DreadOffset ?? 0);
  }
  return Math.max(0, Math.min(1, raw));
}

/**
 * Scenario formula:
 * shadowLen = 20 + dread^2 * 130
 * After 55% dread, shadows smoothly turn toward the player (factor 0.85).
 */
export function computeShadowConfig(dread: number): {
  shadowLength: number;
  turnsTowardPlayer: boolean;
  playerTurnFactor: number;
  treeShadowMultiplier: number;
  glowEyesEnabled: boolean;
  pupilShrink: number;
} {
  const d = Math.max(0, Math.min(1, dread));
  const shadowLength = 20 + d * d * 130;
  const turnsTowardPlayer = d > 0.55;
  const playerTurnFactor = turnsTowardPlayer
    ? d >= 1
      ? 0.85
      : Math.min(0.85, ((d - 0.55) / 0.45) * 0.85)
    : 0;
  // Trees stretch to 2x shadow length at high dread (>= 0.75)
  const treeShadowMultiplier =
    d >= 0.75 ? 2.0 : d > 0.55 ? 1.0 + ((d - 0.55) / 0.2) * 1.0 : 1.0;
  const glowEyesEnabled = d >= 0.6;
  const pupilShrink = d >= 0.75 ? Math.min(0.45, ((d - 0.75) / 0.25) * 0.45) : 0;
  return {
    shadowLength,
    turnsTowardPlayer,
    playerTurnFactor,
    treeShadowMultiplier,
    glowEyesEnabled,
    pupilShrink,
  };
}

/**
 * The visible "Cozy" bar always tries to look reassuringly high and sweet,
 * subtly lying even as dread climbs (and rising to 98 when hens whisper your name).
 */
export function computeDisplayedCozy(
  state: Pick<GameSimulationState, 'cozyMeter' | 'day'> &
    Partial<Pick<GameSimulationState, 'fedChickensToday'>>
): number {
  const choirBoost = state.day >= 7 && state.fedChickensToday ? 98 : 0;
  const baseline = Math.max(42, state.cozyMeter, choirBoost);
  return Math.round(Math.min(100, baseline));
}

export function getCozyActionCost(difficulty: Difficulty): number {
  if (difficulty === 'story') return 8;
  if (difficulty === 'dread') return 22;
  return 15;
}

export function canPerformFarmAction(state: GameSimulationState): boolean {
  if (state.freeActionsLeft > 0) return true;
  return state.cozyMeter >= getCozyActionCost(state.difficulty);
}

export function spendFarmAction(state: GameSimulationState): GameSimulationState {
  if (state.freeActionsLeft > 0) {
    return { ...state, freeActionsLeft: state.freeActionsLeft - 1 };
  }
  const cost = getCozyActionCost(state.difficulty);
  return { ...state, cozyMeter: Math.max(0, state.cozyMeter - cost) };
}

export function plantPlot(
  state: GameSimulationState,
  plotId: number,
  crop?: CropKind
): { next: GameSimulationState; ok: boolean } {
  const plot = state.plots.find((p) => p.id === plotId);
  if (!plot || plot.state !== 'empty' || !canPerformFarmAction(state)) {
    return { next: state, ok: false };
  }
  const chosenCrop: CropKind =
    crop ?? (state.day >= 10 && plotId % 2 === 1 ? 'root_eye' : 'pink_bloom');
  const spent = spendFarmAction(state);
  const plots = spent.plots.map((p) =>
    p.id === plotId
      ? { ...p, state: 'planted' as const, crop: chosenCrop, growthDays: 0, wateredToday: false }
      : p
  );
  return {
    next: {
      ...spent,
      plots,
      phase: spent.phase === 'morning' ? 'chores' : spent.phase,
    },
    ok: true,
  };
}

export function waterPlot(
  state: GameSimulationState,
  plotId: number,
  randomRoll = Math.random()
): { next: GameSimulationState; ok: boolean; soilEyeAppeared: boolean; blockedBeforeNoon?: boolean; startedDay12Eye?: boolean } {
  const plot = state.plots.find((p) => p.id === plotId);
  if (!plot || plot.state === 'empty' || plot.wateredToday || !canPerformFarmAction(state)) {
    return { next: state, ok: false, soilEyeAppeared: false };
  }

  // Day 12 Director's Cut: Large Bed (plotId === 1) waits until 12:00 Noon
  if (state.day === 12 && plotId === 1 && state.day12ClockMinutes < 720) {
    return { next: state, ok: false, soilEyeAppeared: false, blockedBeforeNoon: true };
  }

  // Day 3+: 25% base (40% on Day 12 small beds per Director's Plan)
  const eyeChance =
    state.day < 3
      ? 0
      : state.day === 12 && plotId !== 1
        ? 0.4
        : Math.min(0.65, 0.25 + (state.day - 3) * 0.022);
  const soilEyeAppeared = randomRoll < eyeChance;

  const spent = spendFarmAction(state);
  const nextGrowth = plot.growthDays + 1;
  const ready = nextGrowth >= 1;
  const plots = spent.plots.map((p) =>
    p.id === plotId
      ? {
          ...p,
          state: ready ? ('ready' as const) : ('watered' as const),
          growthDays: nextGrowth,
          wateredToday: true,
          eyePeekedToday: soilEyeAppeared,
        }
      : p
  );

  // Advance Day 12 morning clock (+60 mins per morning chore so 3 chores reach 12:00 Noon)
  const nextClock =
    spent.day === 12 && plotId !== 1 && spent.day12ClockMinutes < 720
      ? Math.min(720, spent.day12ClockMinutes + 60)
      : spent.day12ClockMinutes;

  const startedDay12Eye = spent.day === 12 && plotId === 1 && !spent.eventResolvedToday && !spent.day12EyeActive;

  const diary = [...spent.diary];
  if (soilEyeAppeared) {
    diary.push({
      day: spent.day,
      text:
        spent.day === 12
          ? 'Minor landslide in the furrow.'
          : spent.day === 3
            ? 'Watered the beds and tied a little ribbon on the stake. Tiny landslide in the soil.'
            : 'Soil shifted for half a second while watering. Just roots settling.',
      uncanny: true,
    });
  }

  const wasBedsTended = spent.bedsTendedToday;
  const nextBase: GameSimulationState = {
    ...spent,
    plots,
    diary,
    bedsTendedToday: true,
    purity: wasBedsTended ? spent.purity : spent.purity + 1,
    day12ClockMinutes: nextClock,
    day12EyeActive: startedDay12Eye ? true : spent.day12EyeActive,
    day12EyeElapsed: startedDay12Eye ? 0 : spent.day12EyeElapsed,
    day12DreadOffset:
      spent.day === 12
        ? spent.day12DreadOffset + (soilEyeAppeared ? 0.01 : 0) + (startedDay12Eye ? 0.03 : 0)
        : spent.day12DreadOffset,
    phase: startedDay12Eye ? 'event' : spent.phase === 'morning' ? 'chores' : spent.phase,
  };

  return {
    next: syncEveningDiaryEchoAndPhase(nextBase),
    ok: true,
    soilEyeAppeared,
    startedDay12Eye,
  };
}

export function harvestPlot(
  state: GameSimulationState,
  plotId: number
): { next: GameSimulationState; ok: boolean; harvestedCrop: CropKind | null } {
  const plot = state.plots.find((p) => p.id === plotId);
  if (!plot || plot.state !== 'ready' || !canPerformFarmAction(state)) {
    return { next: state, ok: false, harvestedCrop: null };
  }
  const harvestedCrop = plot.crop ?? 'pink_bloom';
  const spent = spendFarmAction(state);
  const plots = spent.plots.map((p) =>
    p.id === plotId
      ? { ...p, state: 'empty' as const, crop: null, growthDays: 0, wateredToday: false }
      : p
  );

  const wasBedsTended = spent.bedsTendedToday;
  const nextBase: GameSimulationState = {
    ...spent,
    plots,
    bedsTendedToday: true,
    purity: wasBedsTended ? spent.purity : spent.purity + 1,
    totalHarvested: spent.totalHarvested + 1,
    cozyMeter: Math.min(100, spent.cozyMeter + 12),
    sweaterMaterials: [...spent.sweaterMaterials, harvestedCrop],
    phase: spent.phase === 'morning' ? 'chores' : spent.phase,
  };

  return {
    next: syncEveningDiaryEchoAndPhase(nextBase),
    ok: true,
    harvestedCrop,
  };
}

export function interactWithChickens(
  state: GameSimulationState,
  scared: boolean
): GameSimulationState {
  if (scared) {
    return {
      ...state,
      scaredChickens: true,
      purity: state.purity + 1,
      diary: [
        ...state.diary,
        { day: state.day, text: 'Startled the hens. The seventh one did not scatter.', uncanny: true },
      ],
    };
  }
  if (state.fedChickensToday) return state;
  const nextClock =
    state.day === 12 && state.day12ClockMinutes < 720
      ? Math.min(720, state.day12ClockMinutes + 60)
      : state.day12ClockMinutes;
  return syncEveningDiaryEchoAndPhase({
    ...state,
    fedChickensToday: true,
    day12ClockMinutes: nextClock,
    cozyMeter: Math.min(100, state.cozyMeter + 10),
    warmth: state.day >= 7 ? state.warmth + 1 : state.warmth,
  });
}

export function visitMila(state: GameSimulationState): GameSimulationState {
  const firstVisitToday = !state.talkedMilaToday;
  return syncEveningDiaryEchoAndPhase({
    ...state,
    talkedMilaToday: true,
    milaTalkCountToday: state.milaTalkCountToday + 1,
    warmth: firstVisitToday ? state.warmth + 1 : state.warmth,
  });
}

export function visitPukhlya(state: GameSimulationState): GameSimulationState {
  return syncEveningDiaryEchoAndPhase({
    ...state,
    talkedPukhlyaToday: true,
    pukhlyaTalkCountToday: (state.pukhlyaTalkCountToday ?? 0) + 1,
  });
}

export function fishInPond(
  state: GameSimulationState
): {
  next: GameSimulationState;
  catchKind: 'fish' | 'boot' | 'giant_tooth' | 'blinking_pond' | 'sand_boot';
} {
  if (state.fishedToday) {
    return { next: state, catchKind: 'fish' };
  }
  let catchKind: 'fish' | 'boot' | 'giant_tooth' | 'blinking_pond' | 'sand_boot' =
    state.day % 3 === 0 ? 'boot' : 'fish';

  const artifacts = [...state.unlockedArtifacts];
  const diary = [...state.diary];
  let day12Offset = state.day12DreadOffset;
  let day12Darkened = state.day12PondDarkened;

  if (state.day === 10) {
    catchKind = 'giant_tooth';
    if (!artifacts.includes('giant_tooth')) artifacts.push('giant_tooth');
  } else if (state.day === 12) {
    catchKind = 'sand_boot';
    day12Darkened = true;
    day12Offset += 0.03;
    diary.push({
      day: 12,
      text: 'Rubber boot. Sand pouring out for way too long. Why is it warm?',
      uncanny: true,
    });
  } else if (state.day === 14) {
    catchKind = 'blinking_pond';
  }

  const nextClock =
    state.day === 12 && state.day12ClockMinutes < 720
      ? Math.min(720, state.day12ClockMinutes + 60)
      : state.day12ClockMinutes;

  const nextState = syncEveningDiaryEchoAndPhase({
    ...state,
    fishedToday: true,
    purity: state.purity + 1,
    day12ClockMinutes: nextClock,
    day12DreadOffset: day12Offset,
    day12PondDarkened: day12Darkened,
    diary,
    unlockedArtifacts: artifacts,
    pukhlyaToothJar: state.pukhlyaToothJar || catchKind === 'giant_tooth',
    sweaterMaterials:
      catchKind === 'giant_tooth'
        ? [...state.sweaterMaterials, 'tooth_enamel']
        : state.sweaterMaterials,
  });

  return {
    next: nextState,
    catchKind,
  };
}

export function resolveDay12EyeChoice(
  state: GameSimulationState,
  waveBack: boolean,
  timedOut = false
): GameSimulationState {
  const newDiary = [...state.diary];
  if (waveBack) {
    newDiary.push(
      { day: state.day, text: 'Major landslide. Large bed. Everything is fine.', uncanny: true },
      { day: state.day, text: 'Wave of warmth. Probably just the noon sun.', uncanny: false },
      { day: state.day, text: 'Warmth.', uncanny: true }
    );
  } else {
    newDiary.push(
      { day: state.day, text: 'The garden bed lies impossibly smooth.', uncanny: true },
      ...(timedOut
        ? []
        : [{ day: state.day, text: 'The sun felt like it set. Though it is only noon.', uncanny: true }]),
      { day: state.day, text: 'warmth.', uncanny: true }
    );
  }

  return syncEveningDiaryEchoAndPhase({
    ...state,
    wavedAtEyeDay12: waveBack,
    eventResolvedToday: true,
    day12EyeActive: false,
    day12PondDarkened: true,
    day12ClockMinutes: Math.max(state.day12ClockMinutes, 740),
    day12DreadOffset: state.day12DreadOffset + (waveBack ? -0.02 : 0.04) + 0.05,
    phase: 'chores',
    warmth: waveBack ? state.warmth + 2 : state.warmth,
    purity: waveBack ? state.purity : state.purity + 2,
    diary: newDiary,
  });
}

export function resolveDay14PondBlink(
  state: GameSimulationState,
  blinkBack: boolean
): GameSimulationState {
  return syncEveningDiaryEchoAndPhase({
    ...state,
    blinkedPondDay14: blinkBack,
    eventResolvedToday: true,
    warmth: blinkBack ? state.warmth + 1 : state.warmth,
    purity: blinkBack ? state.purity : state.purity + 1,
  });
}

export function openDiary(state: GameSimulationState): GameSimulationState {
  const diary = [...state.diary];
  let typoTriggered = state.diaryTypoTriggered;

  // Appendix P4: If player ignored diary for 3+ days, inject eerie affection / permanent one-time typo
  if (!state.diaryOpenedToday && state.daysSinceDiaryOpened >= 3) {
    if (!typoTriggered) {
      diary.push({ day: state.day, text: 'днёвник · мы скучали', uncanny: true });
      typoTriggered = true;
    } else {
      diary.push({
        day: state.day,
        text: 'дневник честный. дневник всегда вёл себя честно.',
        uncanny: true,
      });
    }
  }

  return {
    ...state,
    diaryOpenedToday: true,
    daysSinceDiaryOpened: 0,
    diaryTypoTriggered: typoTriggered,
    diary,
  };
}

export function resolveDay8SleepChoice(
  state: GameSimulationState,
  nodded: boolean
): GameSimulationState {
  return syncEveningDiaryEchoAndPhase({
    ...state,
    talkedMilaToday: true,
    warmth: nodded ? state.warmth + 1 : state.warmth,
    purity: nodded ? state.purity : state.purity + 1,
    diary: [
      ...state.diary,
      {
        day: state.day,
        text: nodded
          ? 'The farm hears everything and does not judge. Almost never.'
          : 'Pretended not to hear. Anything can happen here.',
        uncanny: true,
      },
    ],
  });
}

export function resolveDay20EyeChoice(
  state: GameSimulationState,
  hug: boolean
): GameSimulationState {
  return syncEveningDiaryEchoAndPhase({
    ...state,
    day20EyeChoice: hug ? 'hug' : 'step_back',
    eventResolvedToday: true,
    warmth: hug ? state.warmth + 2 : state.warmth,
    purity: hug ? state.purity : state.purity + 2,
    diary: [
      ...state.diary,
      {
        day: 20,
        text: hug ? 'warm. all warm.' : 'until tomorrow. until tomorrow. until tomorrow.',
        uncanny: true,
      },
    ],
  });
}

export function knitSweaterRow(state: GameSimulationState): GameSimulationState {
  if (state.knittedToday || state.sweaterRows >= 21) return state;
  const nextRows = state.sweaterRows + 1;
  const artifacts = [...state.unlockedArtifacts];
  if (nextRows >= 21 && !artifacts.includes('knitted_sweater')) {
    artifacts.push('knitted_sweater');
  }
  const diary = [...state.diary];
  if (state.day === 12) {
    diary.push(
      { day: 12, text: 'Row 11. The yarn feels warm, though the color is not mine. Thank you for waiting.', uncanny: true },
      { day: 12, text: 'Roof creaks. No rain outside. No rain was forecast.', uncanny: false }
    );
  } else if (nextRows === 17) {
    const ch = (state.playerName[0] || 'G').toUpperCase();
    diary.push({
      day: state.day,
      text: `Row 17. The stitches trace the letter "${ch}" and repeat yesterday's footsteps one-to-one.`,
      uncanny: true,
    });
  } else if (nextRows === 21) {
    diary.push({
      day: state.day,
      text: 'Row 21. Finished. Mila says: ready? Put it on.',
      uncanny: true,
    });
  }
  return {
    ...state,
    knittedToday: true,
    sweaterRows: nextRows,
    unlockedArtifacts: artifacts,
    diary,
    cozyMeter: Math.min(100, state.cozyMeter + 8),
  };
}

export function resolveEnding(state: GameSimulationState): EndingType {
  // Secret Ending C: never scared chickens, blinked back to pond on Day 14, sweater knitted (>=20 rows)
  if (!state.scaredChickens && state.blinkedPondDay14 && state.sweaterRows >= 20) {
    return 'seventh';
  }
  // Ending B: Warmth dominates -> Sweater ending
  if (state.warmth > state.purity) {
    return 'sweater';
  }
  // Ending A: Purity dominates -> Harvest ending
  return 'harvest';
}

export function advanceToNextDay(state: GameSimulationState): {
  next: GameSimulationState;
  chapterCompleted: ChapterId | null;
  nextChapterUnlocked: ChapterId | null;
} {
  if (state.campaignMode === 'mila_prequel' || state.campaignMode === 'lower_apiaries') {
    const nextCampDay = Math.min(7, (state.campaignDay || 1) + 1);
    const nextDiary = [...state.diary];
    const sideArr = state.campaignMode === 'mila_prequel' ? MILA_PREQUEL_DAYS : LOWER_APIARIES_DAYS;
    const script = sideArr[nextCampDay - 1];
    if (script) {
      nextDiary.push({ day: nextCampDay, text: script.echoEn });
    }
    const plots = state.plots.map((p) =>
      p.state === 'planted' || p.state === 'watered'
        ? { ...p, growthDays: p.growthDays + 1, state: 'ready' as const, wateredToday: false }
        : { ...p, wateredToday: false }
    );
    return {
      next: {
        ...state,
        day: nextCampDay,
        campaignDay: nextCampDay,
        phase: 'morning',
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
        milaTalkCountToday: 0,
        pukhlyaTalkCountToday: 0,
        roLetterSentToday: false,
        plots,
        diary: nextDiary,
      },
      chapterCompleted: null,
      nextChapterUnlocked: null,
    };
  }

  if (state.campaignMode === 'winter_frost' || state.day >= 22) {
    const nextWinterDay = Math.min(28, Math.max(22, state.day + 1));
    const script = WINTER_FROST_DAYS[Math.max(0, Math.min(6, nextWinterDay - 22))];
    const nextDiary = [...state.diary];
    if (script) {
      nextDiary.push({ day: nextWinterDay, text: script.echoEn });
    }
    return {
      next: {
        ...state,
        day: nextWinterDay,
        campaignMode: 'winter_frost',
        campaignDay: nextWinterDay - 21,
        phase: 'morning',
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
        livingWarmth: Math.max(45, Math.min(100, (state.livingWarmth ?? 70) + 12)),
        milaTalkCountToday: 0,
        pukhlyaTalkCountToday: 0,
        roLetterSentToday: false,
        diary: nextDiary,
      },
      chapterCompleted: null,
      nextChapterUnlocked: null,
    };
  }

  const currentMeta = getChapterMeta(state.chapter);
  const nextDay = Math.min(21, state.day + 1);
  const nextChapter = getChapterForDay(nextDay);
  const chapterCompleted = state.day >= currentMeta.endDay ? state.chapter : null;
  const nextChapterUnlocked = nextChapter !== state.chapter ? nextChapter : null;

  const artifacts = [...state.unlockedArtifacts];
  if (chapterCompleted) {
    const reward = currentMeta.rewardArtifact;
    if (!artifacts.includes(reward)) artifacts.push(reward);
  }

  // Overnight crop growth
  const plots = state.plots.map((p) => {
    if (p.state === 'planted' || p.state === 'watered') {
      const g = p.growthDays + 1;
      return {
        ...p,
        growthDays: g,
        state: g >= 1 ? ('ready' as const) : ('planted' as const),
        wateredToday: false,
        eyePeekedToday: false,
      };
    }
    return { ...p, wateredToday: false, eyePeekedToday: false };
  });

  // On Day 12, if plotId 1 is ready for Day 12's Large Bed event
  if (nextDay === 12) {
    plots[1] = {
      id: 1,
      state: 'planted',
      crop: 'root_eye',
      growthDays: 0,
      wateredToday: false,
      eyePeekedToday: false,
    };
  }

  const quotaSummary = getDailyQuotaSummary(state);
  const unfinishedIds = quotaSummary.tasks.filter((t) => !t.done).map((t) => t.id);

  // Guarantee evening diary reflects any skipped tasks from the closing day
  const syncedClosingState = syncEveningDiaryEchoAndPhase({
    ...state,
    day12EyeActive: false,
    phase: 'evening',
  });
  const nextDiary = [...syncedClosingState.diary];
  const deliveredReplyDay = state.roLetterReplyPending ? nextDay : null;
  if (state.roLetterReplyPending) {
    nextDiary.push({
      day: nextDay,
      text: 'Утреннее письмо от Ро (одна строка): «милый».',
      uncanny: nextDay >= 13,
    });
  }

  const next: GameSimulationState = {
    ...state,
    day: nextDay,
    chapter: nextChapter,
    phase: 'morning',
    freeActionsLeft: 2,
    cozyMeter: Math.max(60, state.cozyMeter),
    bedsTendedToday: false,
    fishedToday: false,
    fedChickensToday: false,
    talkedMilaToday: false,
    talkedPukhlyaToday: false,
    eventResolvedToday: false,
    knittedToday: false,
    cellarVisitedToday: false,
    unfinishedTasksFromYesterday: unfinishedIds,
    skippedFeedingYesterday: !state.fedChickensToday,
    day12ClockMinutes: nextDay === 12 ? 540 : 600,
    day12EyeActive: false,
    day12EyeElapsed: 0,
    day12DreadOffset: 0,
    day12SixthClucked: false,
    day12ExtraWaterOffered: false,
    day12ExtraWaterDone: false,
    day12PondDarkened: nextDay > 12 || state.day12PondDarkened,
    milaTalkCountToday: 0,
    pukhlyaTalkCountToday: 0,
    daysSinceDiaryOpened: state.diaryOpenedToday ? 0 : state.daysSinceDiaryOpened + 1,
    diaryOpenedToday: false,
    greenhouseLookedAt: false,
    day20EyeChoice: null,
    roLetterSentToday: false,
    roLetterReplyPending: false,
    roReplyReceivedDay: deliveredReplyDay,
    diary: nextDiary,
    plots,
    unlockedArtifacts: artifacts,
  };

  return { next, chapterCompleted, nextChapterUnlocked };
}

export function mergeSaveProgress(
  prev: SaveProgress,
  update: {
    unlocked?: ChapterId | null;
    completed?: ChapterId | null;
    artifacts?: ArtifactId[];
    ending?: EndingType | null;
    unlockedCampaign?: CampaignMode | null;
    completedCampaign?: CampaignMode | null;
    milaPrequelImpact?: MilaPrequelImpact;
  }
): SaveProgress {
  const unlockedChapters = [...prev.unlockedChapters];
  if (update.unlocked && !unlockedChapters.includes(update.unlocked)) {
    unlockedChapters.push(update.unlocked);
  }

  const completedChapters = [...prev.completedChapters];
  if (update.completed && !completedChapters.includes(update.completed)) {
    completedChapters.push(update.completed);
  }

  const artifacts = [...prev.artifacts];
  if (update.artifacts) {
    for (const a of update.artifacts) {
      if (!artifacts.includes(a)) artifacts.push(a);
    }
  }

  const unlockedCampaigns: CampaignMode[] = [...(prev.unlockedCampaigns ?? ['main', 'mila_prequel', 'lower_apiaries', 'winter_frost'])];
  if (update.unlockedCampaign && !unlockedCampaigns.includes(update.unlockedCampaign)) {
    unlockedCampaigns.push(update.unlockedCampaign);
  }

  const completedCampaigns: CampaignMode[] = [...(prev.completedCampaigns ?? [])];
  if (update.completedCampaign && !completedCampaigns.includes(update.completedCampaign)) {
    completedCampaigns.push(update.completedCampaign);
  }

  const discoveredEndings: EndingType[] = [...(prev.discoveredEndings ?? [])];
  if (prev.bestEnding && !discoveredEndings.includes(prev.bestEnding)) {
    discoveredEndings.push(prev.bestEnding);
  }
  if (update.ending && !discoveredEndings.includes(update.ending)) {
    discoveredEndings.push(update.ending);
  }

  return {
    unlockedChapters,
    completedChapters,
    artifacts,
    bestEnding: update.ending ?? prev.bestEnding,
    unlockedCampaigns,
    completedCampaigns,
    discoveredEndings,
    milaPrequelImpact: update.milaPrequelImpact ?? prev.milaPrequelImpact,
  };
}

export function getDefaultSaveProgress(): SaveProgress {
  return {
    unlockedChapters: ['ch_1'],
    completedChapters: [],
    artifacts: [],
    bestEnding: null,
    unlockedCampaigns: ['main', 'mila_prequel', 'lower_apiaries', 'winter_frost'],
    completedCampaigns: [],
    discoveredEndings: [],
  };
}

export const ALL_CHAPTER_IDS: readonly ChapterId[] = [
  'ch_1',
  'ch_2',
  'ch_3',
  'ch_4',
  'ch_5',
  'ch_6',
  'ch_7',
  'ch_8',
];

/**
 * Unlocks all 8 story chapters and all 4 campaigns cleanly without erasing artifacts,
 * completed chapters, or discovered endings (invoked via secret 5+ click trigger).
 */
export function unlockAllChaptersProgress(prev: SaveProgress): SaveProgress {
  const unlockedChapters: ChapterId[] = [...ALL_CHAPTER_IDS];
  const unlockedCampaigns: CampaignMode[] = [
    'main',
    'mila_prequel',
    'lower_apiaries',
    'winter_frost',
  ];
  return {
    ...prev,
    unlockedChapters,
    unlockedCampaigns,
  };
}

/**
 * Counts rapid clicks inside a rolling window; triggers once count reaches `threshold` (default 5).
 */
export function createSecretClickTracker(threshold = 5, windowMs = 2600): (nowMs?: number) => boolean {
  let clicks: number[] = [];
  return (nowMs = Date.now()) => {
    clicks = clicks.filter((t) => nowMs - t <= windowMs);
    clicks.push(nowMs);
    if (clicks.length >= threshold) {
      clicks = [];
      return true;
    }
    return false;
  };
}

export function loadSaveProgress(storage?: Pick<Storage, 'getItem'>): SaveProgress {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
    if (!store) return getDefaultSaveProgress();
    const raw = store.getItem(SAVE_STORAGE_KEY);
    if (!raw) return getDefaultSaveProgress();
    const parsed = JSON.parse(raw) as Partial<SaveProgress>;
    return {
      unlockedChapters:
        Array.isArray(parsed.unlockedChapters) && parsed.unlockedChapters.length > 0
          ? (parsed.unlockedChapters as ChapterId[])
          : ['ch_1'],
      completedChapters: Array.isArray(parsed.completedChapters)
        ? (parsed.completedChapters as ChapterId[])
        : [],
      artifacts: Array.isArray(parsed.artifacts) ? (parsed.artifacts as ArtifactId[]) : [],
      bestEnding: parsed.bestEnding ?? null,
      unlockedCampaigns: Array.isArray(parsed.unlockedCampaigns)
        ? (parsed.unlockedCampaigns as CampaignMode[])
        : ['main', 'mila_prequel', 'lower_apiaries', 'winter_frost'],
      completedCampaigns: Array.isArray(parsed.completedCampaigns)
        ? (parsed.completedCampaigns as CampaignMode[])
        : [],
      discoveredEndings: Array.isArray(parsed.discoveredEndings)
        ? (parsed.discoveredEndings as EndingType[])
        : [],
      milaPrequelImpact: parsed.milaPrequelImpact,
    };
  } catch {
    return getDefaultSaveProgress();
  }
}

export function persistSaveProgress(
  progress: SaveProgress,
  storage?: Pick<Storage, 'setItem'>
): void {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
    if (!store) return;
    store.setItem(SAVE_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Computes normalized XZ movement direction from player world position toward cursor ground target.
 * Returns active=false inside deadzone so Garr stands still cleanly under cursor.
 */
export function computeCursorMoveDirection(
  playerX: number,
  playerZ: number,
  targetX: number,
  targetZ: number,
  deadzone = 0.28
): { x: number; z: number; distance: number; active: boolean } {
  const dx = targetX - playerX;
  const dz = targetZ - playerZ;
  const distance = Math.hypot(dx, dz);
  if (!Number.isFinite(distance) || distance <= deadzone) {
    return { x: 0, z: 0, distance: Number.isFinite(distance) ? distance : 0, active: false };
  }
  return {
    x: dx / distance,
    z: dz / distance,
    distance,
    active: true,
  };
}

export function getCarouselNextIndex(currentIndex: number, trackCount: number): number {
  if (trackCount <= 0) return 0;
  const safe = ((Math.floor(currentIndex) % trackCount) + trackCount) % trackCount;
  return (safe + 1) % trackCount;
}

export function getCarouselPrevIndex(currentIndex: number, trackCount: number): number {
  if (trackCount <= 0) return 0;
  const safe = ((Math.floor(currentIndex) % trackCount) + trackCount) % trackCount;
  return (safe - 1 + trackCount) % trackCount;
}

export function createShuffledTrackOrder(
  trackCount: number,
  rng: () => number = Math.random
): number[] {
  if (trackCount <= 0) return [];
  const order = Array.from({ length: trackCount }, (_, idx) => idx);
  for (let i = order.length - 1; i > 0; i--) {
    const raw = rng();
    const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(0.999999, raw)) : 0;
    const j = Math.floor(clamped * (i + 1));
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }
  return order;
}

export function pickRandomTrackIndex(
  indices: readonly number[],
  rng: () => number = Math.random
): number {
  if (indices.length === 0) return 0;
  const raw = rng();
  const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(0.999999, raw)) : 0;
  return indices[Math.floor(clamped * indices.length)] ?? indices[0];
}

/**
 * Computes orbital pixel offsets (x, y) for radial menu items around an anchor button.
 * Default arc spans upward-left quadrant from bottom-right toggle (-170 deg to -95 deg).
 */
export function computeRadialMenuOffset(
  index: number,
  total: number,
  radiusPx = 112,
  startAngleDeg = -175,
  endAngleDeg = -85
): { x: number; y: number } {
  if (total <= 1) {
    const rad = (startAngleDeg * Math.PI) / 180;
    return {
      x: Math.round(Math.cos(rad) * radiusPx),
      y: Math.round(Math.sin(rad) * radiusPx),
    };
  }
  const t = index / (total - 1);
  const angleDeg = startAngleDeg + (endAngleDeg - startAngleDeg) * t;
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Math.round(Math.cos(rad) * radiusPx),
    y: Math.round(Math.sin(rad) * radiusPx),
  };
}

export function detectIsMobileViewport(
  innerWidth: number,
  hasTouchEvent: boolean,
  maxTouchPoints: number
): boolean {
  return innerWidth < 1024 || hasTouchEvent || maxTouchPoints > 0;
}

/**
 * Resolves 4-quadrant SVG radial menu sector index from pointer offset (dx, dy):
 * 0 = Top, 1 = Right, 2 = Bottom, 3 = Left, -1 = inside deadzone.
 */
export function resolveRadialSectorIndex(dx: number, dy: number, deadzone = 18): number {
  const dist = Math.hypot(dx, dy);
  if (!Number.isFinite(dist) || dist < deadzone) return -1;
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI; // -180..180
  if (deg >= -135 && deg < -45) return 0; // Top
  if (deg >= -45 && deg < 45) return 1;   // Right
  if (deg >= 45 && deg < 135) return 2;   // Bottom
  return 3;                                // Left
}

export function normalizeWorldToMinimap(
  x: number,
  z: number,
  worldRadius = 15,
  out?: { nx: number; nz: number }
): { nx: number; nz: number } {
  const safeR = Math.max(1, worldRadius);
  const nx = Math.max(-0.92, Math.min(0.92, x / safeR));
  const nz = Math.max(-0.92, Math.min(0.92, z / safeR));
  if (out) {
    out.nx = nx;
    out.nz = nz;
    return out;
  }
  return { nx, nz };
}

export const ACTIVE_RUN_STORAGE_KEY = 'silent_farm_active_run_v1';

export function saveActiveRunState(
  state: GameSimulationState,
  storage?: Pick<Storage, 'setItem'>
): boolean {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
    if (!store) return false;
    store.setItem(ACTIVE_RUN_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveRunState(
  storage?: Pick<Storage, 'getItem'>
): GameSimulationState | null {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
    if (!store) return null;
    const raw = store.getItem(ACTIVE_RUN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GameSimulationState>;
    if (!parsed || typeof parsed.day !== 'number' || parsed.day < 1 || parsed.day > 28) {
      return null;
    }
    const base = createStateForChapter(
      parsed.chapter ?? getChapterForDay(Math.min(21, parsed.day)),
      parsed.difficulty ?? 'classic',
      parsed.playerName ?? 'Garr',
      Array.isArray(parsed.unlockedArtifacts) ? parsed.unlockedArtifacts : []
    );
    return {
      ...base,
      ...parsed,
      interiorVisits: {
        ...base.interiorVisits,
        ...(parsed.interiorVisits ?? {}),
      },
      plots: Array.isArray(parsed.plots) && parsed.plots.length === 6 ? parsed.plots : base.plots,
      diary: Array.isArray(parsed.diary) ? parsed.diary : base.diary,
      inspectedInteriorItems: Array.isArray(parsed.inspectedInteriorItems)
        ? parsed.inspectedInteriorItems
        : [],
      unravelClues: Array.isArray(parsed.unravelClues) ? parsed.unravelClues : [],
      postOfficeLetters: Array.isArray(parsed.postOfficeLetters) ? parsed.postOfficeLetters : [],
      rootGalleryVisions: Array.isArray(parsed.rootGalleryVisions) ? parsed.rootGalleryVisions : [],
      unfinishedTasksFromYesterday: Array.isArray(parsed.unfinishedTasksFromYesterday)
        ? (parsed.unfinishedTasksFromYesterday as DailyQuotaTaskId[])
        : [],
      skippedFeedingYesterday: Boolean(parsed.skippedFeedingYesterday),
      bedsTendedToday: Boolean(parsed.bedsTendedToday),
      hintsEnabled: typeof parsed.hintsEnabled === 'boolean' ? parsed.hintsEnabled : true,
    };
  } catch {
    return null;
  }
}

export function clearActiveRunState(storage?: Pick<Storage, 'removeItem'>): void {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
    store?.removeItem(ACTIVE_RUN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export interface MilestoneChoreography {
  isDay1Arrival: boolean;
  isDay6ChickenRing: boolean;
  isDay14PondEyeVisible: boolean;
  isDay20EarlyMilaAtGate: boolean;
  isDay20PlotEyePulsing: boolean;
}

export function computeMilestoneChoreography(
  state: Pick<
    GameSimulationState,
    'day' | 'phase' | 'blinkedPondDay14' | 'day20EyeChoice' | 'eventResolvedToday' | 'ending'
  >
): MilestoneChoreography {
  return {
    isDay1Arrival: state.day === 1 && state.phase === 'morning',
    isDay6ChickenRing: state.day === 6 && state.phase === 'evening',
    isDay14PondEyeVisible: state.day === 14 && (!state.eventResolvedToday || state.blinkedPondDay14),
    isDay20EarlyMilaAtGate: state.day === 20 && !state.eventResolvedToday,
    isDay20PlotEyePulsing: state.day === 20 && !state.eventResolvedToday && !state.day20EyeChoice,
  };
}

export interface PageSlice<T> {
  items: T[];
  page: number;
  totalPages: number;
  hasPrev: boolean;
  hasNext: boolean;
}

export function paginateItems<T>(items: readonly T[], page: number, pageSize: number): PageSlice<T> {
  const safeSize = Math.max(1, Math.floor(pageSize));
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));
  const safePage = Math.max(0, Math.min(totalPages - 1, Math.floor(page)));
  const start = safePage * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    page: safePage,
    totalPages,
    hasPrev: safePage > 0,
    hasNext: safePage < totalPages - 1,
  };
}

export const DAILY_QUOTA_ORDER: readonly DailyQuotaTaskId[] = [
  'beds',
  'hens',
  'fishing',
  'neighbor',
] as const;

export interface DailyQuotaTaskStatus {
  id: DailyQuotaTaskId;
  done: boolean;
  carriedOver: boolean;
  labelEn: string;
  labelRu: string;
}

export interface DailyQuotaSummary {
  tasks: DailyQuotaTaskStatus[];
  completedCount: number;
  requiredCount: number;
  quotaMet: boolean;
}

const QUOTA_TASK_LABELS: Record<DailyQuotaTaskId, { en: string; ru: string }> = {
  beds: { en: 'Water beds', ru: 'Полить грядки' },
  hens: { en: 'Feed hens', ru: 'Покормить кур' },
  fishing: { en: 'Fish pond', ru: 'Порыбачить' },
  neighbor: { en: 'Visit neighbor', ru: 'Заглянуть к соседу' },
};

export function getEveningEchoLine(taskId: DailyQuotaTaskId, ru: boolean): string {
  switch (taskId) {
    case 'beds':
      return ru
        ? 'грядка осталась сухой. ферма не обиделась. ферма ждёт'
        : 'the bed stayed dry. the farm is not offended. the farm waits';
    case 'hens':
      return ru
        ? 'куры остались без корма. ферма не обиделась. ферма ждёт'
        : 'the hens stayed unfed. the farm is not offended. the farm waits';
    case 'fishing':
      return ru
        ? 'пруд остался тихим. ферма не обиделась. ферма ждёт'
        : 'the pond stayed still. the farm is not offended. the farm waits';
    case 'neighbor':
      return ru
        ? 'соседи ждали тихо. ферма не обиделась. ферма ждёт'
        : 'the neighbor waited quietly. the farm is not offended. the farm waits';
  }
}

export function getDailyQuotaSummary(
  state: Pick<
    GameSimulationState,
    | 'plots'
    | 'bedsTendedToday'
    | 'fedChickensToday'
    | 'fishedToday'
    | 'talkedMilaToday'
    | 'talkedPukhlyaToday'
    | 'unfinishedTasksFromYesterday'
  >
): DailyQuotaSummary {
  const doneMap: Record<DailyQuotaTaskId, boolean> = {
    beds: Boolean(state.bedsTendedToday) || state.plots.some((p) => p.wateredToday),
    hens: state.fedChickensToday,
    fishing: state.fishedToday,
    neighbor: state.talkedMilaToday || state.talkedPukhlyaToday,
  };

  const carried = state.unfinishedTasksFromYesterday ?? [];
  const orderedIds: DailyQuotaTaskId[] = [
    ...carried.filter((id): id is DailyQuotaTaskId => DAILY_QUOTA_ORDER.includes(id)),
    ...DAILY_QUOTA_ORDER.filter((id) => !carried.includes(id)),
  ];

  const tasks: DailyQuotaTaskStatus[] = orderedIds.map((id) => ({
    id,
    done: doneMap[id],
    carriedOver: carried.includes(id),
    labelEn: QUOTA_TASK_LABELS[id].en,
    labelRu: QUOTA_TASK_LABELS[id].ru,
  }));

  const completedCount = tasks.filter((t) => t.done).length;
  return {
    tasks,
    completedCount,
    requiredCount: 2,
    quotaMet: completedCount >= 2,
  };
}

export function syncEveningDiaryEchoAndPhase(state: GameSimulationState): GameSimulationState {
  const quota = getDailyQuotaSummary(state);
  const nextPhase = !state.day12EyeActive && quota.quotaMet ? 'evening' : state.phase;
  if (nextPhase !== 'evening') {
    return state;
  }

  // Replace any current-day evening echo entries so completed tasks drop out cleanly
  const keptDiary = state.diary.filter((entry) => !(entry.day === state.day && entry.echoTaskId));
  const echoEntries = quota.tasks
    .filter((task) => !task.done)
    .map((task) => ({
      day: state.day,
      text: getEveningEchoLine(task.id, false),
      echoTaskId: task.id,
      uncanny: false,
    }));

  return {
    ...state,
    phase: nextPhase,
    diary: [...keptDiary, ...echoEntries],
  };
}

export interface DailyChoreSummary {
  wateredOrReadyPlots: number;
  totalPlantedPlots: number;
  fedChickens: boolean;
  fishedPond: boolean;
  knittedToday: boolean;
  artifactsUnlocked: number;
  allCoreChoresDone: boolean;
}

export function getDailyChoreSummary(
  state: Pick<
    GameSimulationState,
    'plots' | 'fedChickensToday' | 'fishedToday' | 'knittedToday' | 'unlockedArtifacts'
  >
): DailyChoreSummary {
  const planted = state.plots.filter((p) => p.state !== 'empty');
  const tended = planted.filter((p) => p.wateredToday || p.state === 'ready').length;
  return {
    wateredOrReadyPlots: tended,
    totalPlantedPlots: planted.length,
    fedChickens: state.fedChickensToday,
    fishedPond: state.fishedToday,
    knittedToday: state.knittedToday,
    artifactsUnlocked: state.unlockedArtifacts.length,
    allCoreChoresDone:
      (planted.length === 0 || tended === planted.length) &&
      state.fedChickensToday &&
      state.knittedToday,
  };
}

export interface MeadowOmen {
  category: 'arrival' | 'coop' | 'neighbor' | 'furrow' | 'cellar' | 'third_house' | 'finale' | 'epilogue';
  textEn: string;
  textRu: string;
  secretsFound: number;
  totalSecrets: number;
}

export function getMeadowOmens(
  state: Pick<
    GameSimulationState,
    | 'day'
    | 'phase'
    | 'ending'
    | 'unlockedArtifacts'
    | 'interiorVisits'
    | 'fedChickensToday'
    | 'fishedToday'
    | 'knittedToday'
    | 'sweaterRows'
    | 'day12EyeActive'
    | 'day20EyeChoice'
  > &
    Partial<Pick<GameSimulationState, 'campaignMode' | 'campaignDay'>>
): MeadowOmen {
  const visitedCount = Object.values(state.interiorVisits).filter((v) => v > 0).length;
  const secretsFound = state.unlockedArtifacts.length;
  const totalSecrets = 8;

  if (state.campaignMode === 'mila_prequel') {
    const script = getSideCampaignDayScript(state as GameSimulationState);
    return {
      category: 'neighbor',
      textEn: script?.echoEn ?? 'Mila tidies 25 lace cups before Garr’s bus arrives.',
      textRu: script?.echoRu ?? 'Мила расставляет 25 кружевных чашек перед приездом гостя.',
      secretsFound,
      totalSecrets,
    };
  }
  if (state.campaignMode === 'lower_apiaries') {
    const script = getSideCampaignDayScript(state as GameSimulationState);
    return {
      category: 'epilogue',
      textEn: script?.echoEn ?? 'Lower Apiaries post office holds the 1994 loop timetable.',
      textRu: script?.echoRu ?? 'В архиве Нижних Пасек лежит расписание петли 1994 года.',
      secretsFound,
      totalSecrets,
    };
  }
  if (state.campaignMode === 'winter_frost' || state.day >= 22) {
    const script = getSideCampaignDayScript(state as GameSimulationState);
    return {
      category: 'cellar',
      textEn: script?.echoEn ?? 'Carry living hearth embers to thaw the pond descent into Root Gallery.',
      textRu: script?.echoRu ?? 'Донеси живое тепло очага до пруда, чтобы открыть спуск в Галерею корней.',
      secretsFound,
      totalSecrets,
    };
  }

  if (state.ending) {
    return {
      category: 'epilogue',
      textEn: 'All fences stand quiet; only the brass tape and pressed wool remember.',
      textRu: 'Ограды стихли; лишь старая кассета и тёплая шерсть хранят память.',
      secretsFound,
      totalSecrets,
    };
  }

  if (state.day >= 21) {
    if (state.sweaterRows >= 21) {
      return {
        category: 'finale',
        textEn: 'The wool is complete. Hearth light invites you—or the waiting road south.',
        textRu: 'Свитер довязан. Очаг зовёт домой — или дорога ведёт к южному автобусу.',
        secretsFound,
        totalSecrets,
      };
    }
    return {
      category: 'finale',
      textEn: 'Three paths converge today: the fields, the knitting needles, or the quiet bus stop.',
      textRu: 'Три тропы сходятся сегодня: грядки, спицы у очага или тихий автовокзал.',
      secretsFound,
      totalSecrets,
    };
  }

  if (state.day === 20 && !state.day20EyeChoice) {
    return {
      category: 'furrow',
      textEn: 'The great plot pulses softly before dawn. Look closely before choosing.',
      textRu: 'Большая грядка тихо бьётся до рассвета. Подойди и сделай выбор.',
      secretsFound,
      totalSecrets,
    };
  }

  if (state.day >= 15 && (state.interiorVisits.third_house || 0) === 0) {
    return {
      category: 'third_house',
      textEn: 'Behind the elderberry thicket stands a third roof no map remembers.',
      textRu: 'За бузиной укрылся Третий дом, которого нет ни на одной карте.',
      secretsFound,
      totalSecrets,
    };
  }

  if (state.day >= 15 && !state.unlockedArtifacts.includes('cellar_key')) {
    return {
      category: 'cellar',
      textEn: 'Warm amber spills beneath the farmhouse cellar hatch—step down inside.',
      textRu: 'Из-под крышки погреба струится тёплый янтарный свет — загляни внутрь.',
      secretsFound,
      totalSecrets,
    };
  }

  if (state.day === 14 && !state.fishedToday) {
    return {
      category: 'cellar',
      textEn: 'Still water by the pier mirrors something patient beneath the lily pads.',
      textRu: 'Тихая гладь у пирса отражает чей-то терпеливый взгляд под кувшинками.',
      secretsFound,
      totalSecrets,
    };
  }

  if (state.day === 12 && state.day12EyeActive) {
    return {
      category: 'furrow',
      textEn: 'The second plot stirs with ancient roots. Offer kindness or step back.',
      textRu: 'Вторая грядка шевелится корнями. Ответь лаской или отступи.',
      secretsFound,
      totalSecrets,
    };
  }

  if (state.day >= 9 && (state.interiorVisits.greenhouse || 0) === 0) {
    return {
      category: 'neighbor',
      textEn: 'Past Mila’s cottage, glass panes breathe gently when you look away.',
      textRu: 'За домом Милы старая теплица дышит теплом, пока ты отводишь взгляд.',
      secretsFound,
      totalSecrets,
    };
  }

  if (state.day === 6 && !state.fedChickensToday) {
    return {
      category: 'coop',
      textEn: 'Count the hens carefully at the coop—one always faces you with stillness.',
      textRu: 'Пересчитай кур в вольере — одна из них смотрит слишком внимательно.',
      secretsFound,
      totalSecrets,
    };
  }

  if (state.day >= 4 && visitedCount < 2) {
    return {
      category: 'neighbor',
      textEn: 'Neighbors keep warm hearths: Mila, Elder Pukhlya, and the barn workshop await.',
      textRu: 'В домах соседей и в сарае теплятся семейные тайны — загляни к каждому.',
      secretsFound,
      totalSecrets,
    };
  }

  if (state.phase === 'evening' && !state.knittedToday) {
    return {
      category: 'arrival',
      textEn: 'Dusk settles over Quiet Meadow. Warm your hands with a row on the porch.',
      textRu: 'Сумерки ложатся на поляну. Свяжи вечерний ряд у крыльца.',
      secretsFound,
      totalSecrets,
    };
  }

  return {
    category: 'arrival',
    textEn: 'Tend soil, gather feathers, and listen—every house holds a quiet keepsake.',
    textRu: 'Ухаживай за грядками и прислушивайся — в каждом доме хранится своя память.',
    secretsFound,
    totalSecrets,
  };
}

/**
 * Computes concise, milestone-aware daily objective guidance for the top-left HUD bar
 * without altering any progression gates or endings.
 */
export function getActiveHudObjective(
  state: Pick<
    GameSimulationState,
    | 'day'
    | 'phase'
    | 'knittedToday'
    | 'fedChickensToday'
    | 'fishedToday'
    | 'day12ClockMinutes'
    | 'day12EyeActive'
    | 'eventResolvedToday'
    | 'day20EyeChoice'
    | 'unlockedArtifacts'
    | 'interiorVisits'
    | 'sweaterRows'
    | 'ending'
  > &
    Partial<
      Pick<
        GameSimulationState,
        | 'campaignMode'
        | 'campaignDay'
        | 'unravelClues'
        | 'livingWarmth'
        | 'carryingEmber'
        | 'pondThawed'
        | 'rootGalleryVisions'
        | 'postOfficeLetters'
      >
    >,
  ru: boolean
): string {
  if (state.campaignMode === 'mila_prequel' || state.campaignMode === 'lower_apiaries' || state.campaignMode === 'winter_frost' || state.day >= 22) {
    const side = getSideCampaignDayScript(state as GameSimulationState);
    if (side) {
      return ru ? side.objectiveRu : side.objectiveEn;
    }
  }

  if (state.ending) {
    return ru
      ? 'Путь завершён. Загляни в дневник или начни новую главу.'
      : 'Path complete. Review the diary or begin another chapter.';
  }

  if (state.day === 21) {
    if (state.sweaterRows >= 21) {
      return ru
        ? 'Свитер готов. Очаг ждёт у крыльца — или автобус на юге.'
        : 'Sweater finished. Hearth awaits on the porch—or the southern bus.';
    }
    return ru
      ? 'День выбора: грядки, спицы у крыльца или тихая остановка.'
      : 'Day of choice: tend beds, knit by the porch, or check the bus stop.';
  }

  if (state.day === 20 && !state.day20EyeChoice) {
    return ru
      ? 'Рассвет: подойди к большой грядке и сделай выбор.'
      : 'Before dawn: approach the large soil bed and choose.';
  }

  if (state.day === 12) {
    if (state.day12EyeActive) {
      return ru
        ? 'Грядка смотрит: помаши рукой или тихо отступи.'
        : 'The bed is watching: wave gently or step back.';
    }
    if (state.day12ClockMinutes < 720) {
      return ru
        ? 'До полудня полей малые грядки и проверь Милу.'
        : 'Before noon, water the smaller beds and check on Mila.';
    }
    return ru
      ? 'После полудня подойди к большой грядке.'
      : 'Approach the large soil bed after noon.';
  }

  if (state.day === 14 && !state.fishedToday) {
    return ru
      ? 'Подойди к пирсу у пруда и вглядись в тихую воду.'
      : 'Walk to the pond pier and look into the still water.';
  }

  if (state.day >= 15 && (state.interiorVisits.third_house || 0) === 0) {
    return ru
      ? 'За бузиной открылся Третий дом — войди и осмотрись.'
      : 'Behind the elderberry stands a Third House—step inside.';
  }

  if (state.day >= 15 && !state.unlockedArtifacts.includes('cellar_key')) {
    return ru
      ? 'Щель погреба светится янтарём — спустись вниз.'
      : 'Warm amber leaks from the cellar hatch—step down inside.';
  }

  if (state.day === 9 && (state.interiorVisits.greenhouse || 0) === 0) {
    return ru
      ? 'Теплица за домом Милы тянется к тебе, пока не смотришь.'
      : 'Visit the greenhouse past Mila’s cottage—watch what moves.';
  }

  if (state.day === 6 && state.phase === 'evening' && !state.fedChickensToday) {
    return ru
      ? 'Куры встали в молчаливый круг — подойди к вольеру.'
      : 'The hens formed a quiet ring—step near the coop.';
  }

  if (state.knittedToday) {
    return ru
      ? 'Ряд связан. Задуй свечу на крыльце.'
      : 'Row stitched. Blow out the porch candle.';
  }

  if (state.day === 1) {
    return ru
      ? 'Посади грядки, покорми кур и свяжи первый ряд.'
      : 'Plant the beds, feed the hens, and knit your first row.';
  }

  return ru
    ? 'Полей грядки, проведай кур и свяжи ряд.'
    : 'Tend the beds, check the hens, and knit a row.';
}

export const ALL_ARTIFACT_IDS: readonly ArtifactId[] = [
  'pink_seedling',
  'seventh_feather',
  'aunt_ro_tape',
  'giant_tooth',
  'mask_ribbon',
  'cellar_key',
  'knitted_sweater',
  'meadow_eye',
] as const;

export function getArtifactLoreEntry(id: ArtifactId, ru: boolean): { lore: string; hint: string } {
  switch (id) {
    case 'pink_seedling':
      return {
        lore: ru
          ? 'Росток пахнет тёплой шерстью и отзывается дрожью на полив по утрам.'
          : 'The shoot smells of warm wool and shivers faintly when watered at dawn.',
        hint: ru
          ? 'Заверши первую главу (Дни 1–3) и не бросай грядки без воды.'
          : 'Complete Chapter 1 (Days 1–3) and keep watering the soil beds.',
      };
    case 'seventh_feather':
      return {
        lore: ru
          ? 'Седьмая курица не счёту, но её перо тяжелее свинца и не мокнет под дождём.'
          : 'The seventh hen escapes count; her feather weighs like lead and sheds rain.',
        hint: ru
          ? 'Загляни к вольеру на закате 6-го дня или заверши Главу 2.'
          : 'Visit the coop ring at sunset on Day 6 or complete Chapter 2.',
      };
    case 'aunt_ro_tape':
      return {
        lore: ru
          ? 'Плёнка шуршит дыханием тёти Ро между вдохами; конец дорожки стёрт.'
          : 'Ribbon tape humming with Aunt Ro’s breathing; the final seconds are wiped.',
        hint: ru
          ? 'Переживи Дни 7–9 или проверь вещи в сарае и почтовый ящик.'
          : 'Reach Days 7–9 and check the barn shelf or Aunt Ro’s mailbox trail.',
      };
    case 'giant_tooth':
      return {
        lore: ru
          ? 'Огромный корень зуба, выуженный из стоячей воды; эмаль тёплая на ощупь.'
          : 'An oversized root tooth pulled from still pond water; warm to the touch.',
        hint: ru
          ? 'Порыбачь на пирсе пруда на 10-й день.'
          : 'Cast a line from the wooden pond pier on Day 10.',
      };
    case 'mask_ribbon':
      return {
        lore: ru
          ? 'Тугой алый шнурок, державший фарфоровую улыбку Милы без единой складки.'
          : 'A taut crimson cord that held Mila’s porcelain smile fast against the wind.',
        hint: ru
          ? 'Дождись Дней 13–14 и присмотрись к переменам у калитки соседки.'
          : 'Reach Days 13–14 and observe what changes beside Mila’s gate.',
      };
    case 'cellar_key':
      return {
        lore: ru
          ? 'Латунный ключ с бороздкой в виде глаза — отпирает янтарную щель под полом.'
          : 'Brass bit cut in the shape of an eyelid—opens the amber crack beneath floor.',
        hint: ru
          ? 'Спустись в погреб на Днях 15–17, когда дверь за бузиной уже открыта.'
          : 'Step down into the cellar on Days 15–17 once the elderberry path opens.',
      };
    case 'knitted_sweater':
      return {
        lore: ru
          ? 'Двадцать один плотный ряд: шерсть, волосы, сухие травы и тихое обещание.'
          : 'Twenty-one tight rows of wool, hair, dried stems, and an unspoken promise.',
        hint: ru
          ? 'Свяжи все ряды свитера к 20–21 дню перед финальным вечером.'
          : 'Finish all sweater rows by Days 20–21 before the final dusk.',
      };
    case 'meadow_eye':
    default:
      return {
        lore: ru
          ? 'Трава запомнила форму твоего шага; зрачок луга моргает лишь на рассвете.'
          : 'The meadow remembers every step; its iris only blinks right before dawn.',
        hint: ru
          ? 'Дойди до 21-го дня и раскрой финал Тихой Фермы.'
          : 'Reach Day 21 and uncover Silent Farm’s final truth.',
      };
  }
}

/**
 * Computes calm farm harmony (0..100) from completed daily chores, artifacts, and calm restraint.
 */
export function computeFarmHarmony(state: GameSimulationState): {
  score: number;
  labelRu: string;
  labelEn: string;
} {
  const wateredRatio =
    state.plots.filter((p) => p.state !== 'empty').length > 0
      ? state.plots.filter((p) => p.wateredToday || p.state === 'ready').length /
        state.plots.filter((p) => p.state !== 'empty').length
      : 0;
  let score = 22;
  score += Math.round(wateredRatio * 24);
  if (state.fedChickensToday) score += 14;
  if (state.fishedToday) score += 10;
  score += Math.min(20, Math.round((state.sweaterRows / 21) * 20));
  score += Math.min(16, state.unlockedArtifacts.length * 2);
  if (state.scaredChickens) score -= 12;
  if (state.ending === 'sweater') score += 8;
  const clamped = Math.max(0, Math.min(100, score));

  if (clamped >= 80) {
    return { score: clamped, labelRu: 'Ясный покой', labelEn: 'Lucid Calm' };
  }
  if (clamped >= 55) {
    return { score: clamped, labelRu: 'Тихий лад', labelEn: 'Steady Meadow' };
  }
  if (clamped >= 35) {
    return { score: clamped, labelRu: 'Тревожная тишь', labelEn: 'Restless Quiet' };
  }
  return { score: clamped, labelRu: 'Тонкий лёд', labelEn: 'Thin Frost' };
}

/**
 * Concise 1-line lore echo tied to progression chapter, Aunt Ro's notes, and ending trajectory.
 */
export function getDayLoreEcho(state: GameSimulationState, ru: boolean): string {
  if (state.ending === 'unraveled') {
    return ru
      ? 'Эхо поляны: Двадцать первый ряд распущен в тёплом колодце; тётушка Ро улыбается на пороге без шерстяной загадки.'
      : 'Meadow Echo: Row 21 unraveled inside the warm well; Aunt Ro steps onto the porch with nothing hidden behind her wool.';
  }
  if (state.ending === 'lower_apiaries') {
    return ru
      ? 'Эхо Нижних Пасек: Архив девяносто четвёртого года больше не прячет обратную дорогу.'
      : 'Lower Apiaries Echo: The 1994 archive no longer conceals the return platform.';
  }
  if (state.ending === 'solstice') {
    return ru
      ? 'Эхо солнцестояния: Корни под замёрзшим прудом согрелись, и все семь кур встретили ясный рассвет.'
      : 'Solstice Echo: Warm roots beneath the ice breathed winter out, and all seven hens greeted lucid frost.';
  }
  if (state.campaignMode === 'mila_prequel') {
    return ru
      ? 'Неделя Милы: «Поставь двадцать пятую чашку чистой — гость сам выберет, как на неё смотреть».'
      : 'Mila’s Week: “Leave the twenty-fifth cup bare—the coming guest will decide what fills it.”';
  }
  if (state.campaignMode === 'lower_apiaries') {
    return ru
      ? 'Нижние Пасеки: «Сначала была почта, потом автобус, и только потом тётушка Ро посадила первый росток».'
      : 'Lower Apiaries: “First came the buried post office, then the bus loop, and only then Aunt Ro’s first pink shoot.”';
  }
  if (state.campaignMode === 'winter_frost' || state.day >= 22) {
    return ru
      ? 'Тихий иней: «Тепло очага дольше всего хранится не в камине, а в ладонях между тремя домами».'
      : 'Silent Frost: “Hearth warmth lasts longest not beside the grate, but carried cleanly between all three homes.”';
  }
  if (state.ending === 'sweater') {
    return ru
      ? 'Эхо поляны: Двадцать первый ряд закрыт; тепло свитера заглушило шёпот под половицами.'
      : 'Meadow Echo: Twenty-first row bound; the wool sweater hushed the whisper beneath the planks.';
  }
  if (state.ending === 'seventh') {
    return ru
      ? 'Эхо поляны: Седьмая осталась у почтового ящика, пока автобус увозил тебя к трассе.'
      : 'Meadow Echo: The Seventh stood beside the mailbox while the bus carried you toward the highway.';
  }
  if (state.ending === 'harvest') {
    return ru
      ? 'Эхо поляны: Все шесть грядок глядят в небо, а под землёй поют вежливые голоса.'
      : 'Meadow Echo: Every garden bed looks skyward while polite voices hum beneath the loam.';
  }
  if (state.day >= 15) {
    return ru
      ? 'Эхо тёти Ро: «Не считай дома с крыльца — лишняя крыша всегда стоит на месте бузины».'
      : 'Aunt Ro’s Echo: “Do not count roofs from the porch—the extra gable always takes the elderberry’s place.”';
  }
  if (state.day >= 12) {
    return ru
      ? 'Эхо тёти Ро: «Когда вторая грядка приоткроет веко, улыбнись, как будто так и надо».'
      : 'Aunt Ro’s Echo: “When the second bed parts its lid, smile gently as though it were rain.”';
  }
  if (state.day >= 7) {
    return ru
      ? 'Эхо тёти Ро: «У Милы нитка завязана туже к полудню, а седьмая курица не сбивается со счёта».'
      : 'Aunt Ro’s Echo: “Mila knots her cord tighter toward noon, and the Seventh hen keeps an extra count.”';
  }
  return ru
    ? 'Эхо тёти Ро: «Поливай кромки утром, не буди пруд камнем и вяжи по ряду к ночи».'
    : 'Aunt Ro’s Echo: “Water the edges at dawn, leave the pond unrippled, and knit one honest row by night.”';
}

export type OuterLandmarkInteractionId =
  | 'windmill'
  | 'old_well'
  | 'brook_bridge'
  | 'stone_cairn'
  | 'cedar_dock'
  | 'watch_ridge';

export function discoverOuterLandmarkLore(
  state: GameSimulationState,
  landmark: OuterLandmarkInteractionId,
  ru: boolean
): { next: GameSimulationState; title: string; lines: string[]; newlyRecorded: boolean } {
  const tagMap: Record<OuterLandmarkInteractionId, { tag: string; titleRu: string; titleEn: string; linesRu: string[]; linesEn: string[]; uncanny?: boolean }> = {
    windmill: {
      tag: '[Ветряк]',
      titleRu: 'Старая мельница',
      titleEn: 'Old Windmill',
      linesRu: [
        'Лопасти крутятся ровно, хотя ветер на поляне сегодня еле дышит.',
        'На дубовой балке мелом выведено: «зерно не кончается, пока кто-то ждёт у калитки».',
      ],
      linesEn: [
        'The sails turn steadily even though the meadow breeze barely stirs a leaf.',
        'Chalked along the oak beam: "the grain never runs dry while someone waits by the gate."',
      ],
    },
    old_well: {
      tag: '[Колодец]',
      titleRu: 'Каменный колодец',
      titleEn: 'Old Stone Well',
      linesRu: [
        'Вместо студёной воды из глубины поднимается тёплый запах печёного яблока и мокрой шерсти.',
        'На крышке аккуратно сложены семь камешков — ровно по числу кур во дворе.',
      ],
      linesEn: [
        'Instead of cold water, warmth scented with baked apple and damp wool rises from below.',
        'Seven smooth pebbles rest neatly along the rim—one for every hen in the yard.',
      ],
      uncanny: true,
    },
    brook_bridge: {
      tag: '[Мостик]',
      titleRu: 'Мост через ручей',
      titleEn: 'Brook Bridge',
      linesRu: [
        'Ручей несёт прошлогодние листья строго на север, обратно в сторону сарая.',
        'Под настилом сухо, словно вода обходит мост стороной.',
      ],
      linesEn: [
        'The brook carries last autumn’s leaves strictly north, drifting back toward the barn.',
        'The timbers underneath stay bone-dry, as if the current steps politely around them.',
      ],
    },
    stone_cairn: {
      tag: '[Каирн]',
      titleRu: 'Межевой каирн',
      titleEn: 'Stone Cairn',
      linesRu: [
        'Межевые камни уложены так плотно, что тень от пирамидки не меняется с утра до вечера.',
        'Под нижним камнем зажат обрывок синей пряжи тётушки Ро.',
      ],
      linesEn: [
        'The boundary stones sit so tightly their shadow scarcely shifts from dawn till dusk.',
        'Caught under the lowest slate is a neat snippet of Aunt Ro’s indigo yarn.',
      ],
    },
    cedar_dock: {
      tag: '[Причал]',
      titleRu: 'Кедровый причал в бухте',
      titleEn: 'Cedar Cove Dock',
      linesRu: [
        'Старая кедровая плоскодонка покачивается у кромки бухты — весло уложено так, будто тётя Ро отплыла на минуту.',
        'В воде поблёскивает латунный колокольчик поплавка с инициалами «Р. и Г.».',
      ],
      linesEn: [
        'An old cedar skiff rocks gently beside the cove planks—its oar tucked neatly as if Aunt Ro stepped ashore a minute ago.',
        'Along the jetty pilings gleams a brass float bell stamped "R. & G."',
      ],
    },
    watch_ridge: {
      tag: '[Холм]',
      titleRu: 'Смотровой холм и солнечные часы',
      titleEn: 'Watch Ridge Sundial',
      linesRu: [
        'С высокого западного гребня видны все крыши Тихой Поляны и излучина восточного ручья.',
        'Медный гномон солнечных часов отбрасывает две тени: одну от солнца, другую в сторону твоего крыльца.',
      ],
      linesEn: [
        'From the western ridge you can trace every roof of Quiet Meadow down to the eastern brook bend.',
        'The brass gnomon casts two crisp shadows: one from the sun, and a second pointing softly toward your porch.',
      ],
      uncanny: true,
    },
  };

  const entry = tagMap[landmark];
  const noteText = `${entry.tag} ${ru ? entry.linesRu[0] : entry.linesEn[0]}`;
  const alreadyRecorded = state.diary.some((d) => d.text.startsWith(entry.tag));

  let working = state;
  let clueNewlyFound = false;
  if (
    state.campaignMode === 'main' &&
    state.day >= 15 &&
    (landmark === 'stone_cairn' || landmark === 'cedar_dock' || landmark === 'old_well')
  ) {
    const clueRes = collectUnravelClue(working, landmark, ru);
    working = clueRes.next;
    clueNewlyFound = clueRes.newlyFound;
  }

  if (alreadyRecorded && !clueNewlyFound) {
    return {
      next: working,
      title: ru ? entry.titleRu : entry.titleEn,
      lines: ru ? entry.linesRu : entry.linesEn,
      newlyRecorded: false,
    };
  }

  if (alreadyRecorded && clueNewlyFound) {
    return {
      next: working,
      title: ru ? entry.titleRu : entry.titleEn,
      lines: ru ? entry.linesRu : entry.linesEn,
      newlyRecorded: true,
    };
  }

  return {
    next: {
      ...working,
      cozyMeter: Math.min(100, working.cozyMeter + 2),
      diary: [
        ...working.diary,
        { day: working.day, text: noteText, uncanny: Boolean(entry.uncanny) },
      ],
    },
    title: ru ? entry.titleRu : entry.titleEn,
    lines: ru ? entry.linesRu : entry.linesEn,
    newlyRecorded: true,
  };
}









