import { discoverMysteryEvidence } from './mysteryEngine';
import { applyRelationshipChange } from './relationshipEngine';
import { recordWorldDecision } from './globalWorldState';
import type { GlobalWorldState, RegionId } from './types';

/* ============================================================================
 * VERTICAL SLICE A — RURAL LIFE (R01_QUIET_MEADOW)
 * ============================================================================ */

export type TactileCatchKind =
  | 'silver_minnow'
  | 'sweet_reed'
  | 'ferry_token'
  | 'amber_pebble';

export type HearthPrepId = 'currant_tea' | 'honey_bait' | 'amber_lantern';

export type PorchDecorId = 'none' | 'lavender_wreath' | 'brass_chimes' | 'kintsugi_lantern';

export interface RuralLifeSliceState {
  hearthTeaCount: number;
  honeyBaitCount: number;
  amberLanternCharged: boolean;
  porchDecor: PorchDecorId;
  fishingCatchesTotal: number;
  lastCatchKind: TactileCatchKind | '';
  cozyReturnPending: boolean;
  cozyReturnCompleted: boolean;
  coopFedWithHoney: boolean;
}

export function getRuralLifeState(world: GlobalWorldState): RuralLifeSliceState {
  const snap = world.regions.R01_QUIET_MEADOW.runtimeSnapshot;
  const decorRaw = String(snap.vsA_porchDecor ?? 'none');
  const porchDecor: PorchDecorId =
    decorRaw === 'lavender_wreath' || decorRaw === 'brass_chimes' || decorRaw === 'kintsugi_lantern'
      ? decorRaw
      : 'none';
  const catchRaw = String(snap.vsA_lastCatchKind ?? '');
  const lastCatchKind: TactileCatchKind | '' =
    catchRaw === 'silver_minnow' ||
    catchRaw === 'sweet_reed' ||
    catchRaw === 'ferry_token' ||
    catchRaw === 'amber_pebble'
      ? catchRaw
      : '';

  return {
    hearthTeaCount: Number(snap.vsA_hearthTeaCount ?? 0),
    honeyBaitCount: Number(snap.vsA_honeyBaitCount ?? 0),
    amberLanternCharged: Boolean(snap.vsA_amberLanternCharged ?? false),
    porchDecor,
    fishingCatchesTotal: Number(snap.vsA_fishingCatchesTotal ?? 0),
    lastCatchKind,
    cozyReturnPending: Boolean(snap.vsA_cozyReturnPending ?? false),
    cozyReturnCompleted: Boolean(snap.vsA_cozyReturnCompleted ?? false),
    coopFedWithHoney: Boolean(snap.vsA_coopFedWithHoney ?? false),
  };
}

function patchRegionSnapshot(
  world: GlobalWorldState,
  regionId: RegionId,
  patch: Record<string, number | boolean | string>
): GlobalWorldState {
  const cur = world.regions[regionId];
  return {
    ...world,
    regions: {
      ...world.regions,
      [regionId]: {
        ...cur,
        runtimeSnapshot: {
          ...cur.runtimeSnapshot,
          ...patch,
        },
      },
    },
  };
}

export interface TactileCatchDetails {
  readonly kind: TactileCatchKind;
  readonly titleRu: string;
  readonly titleEn: string;
  readonly detailRu: string;
  readonly detailEn: string;
}

export const TACTILE_CATCH_CATALOG: Record<TactileCatchKind, TactileCatchDetails> = {
  silver_minnow: {
    kind: 'silver_minnow',
    titleRu: 'Серебристый верховка-малёк',
    titleEn: 'Silver Meadow Minnow',
    detailRu: 'Живая, тёплая на ладони рыбка сверкнула и мягко ушла обратно в чистую воду.',
    detailEn: 'A lively silver minnow glinted across your palm before slipping smoothly back into clear water.',
  },
  sweet_reed: {
    kind: 'sweet_reed',
    titleRu: 'Душистый прибрежный аир',
    titleEn: 'Sweet Shoreline Flag-Reed',
    detailRu: 'Сладковатый корень аира пахнет летним лугом — отличный сбор для смородинового чая у крыльца.',
    detailEn: 'Fragrant flag-reed smelling of warm clover—perfect for brewing currant hearth tea on the porch.',
  },
  ferry_token: {
    kind: 'ferry_token',
    titleRu: 'Латунный жетон парома Зеркального',
    titleEn: 'Mirror Lake Brass Ferry Token',
    detailRu: 'На потёртой латуни выбит номер пристани Водова — будто вода Тихой Поляны и правда связана с Зеркальным озером.',
    detailEn: 'Worn brass stamped with Vodov’s pier number—hinting that Quiet Meadow’s pond truly shares water with Mirror Lake.',
  },
  amber_pebble: {
    kind: 'amber_pebble',
    titleRu: 'Тёплый янтарно-кварцевый камешек',
    titleEn: 'Warm Amber-Quartz Pebble',
    detailRu: 'Камешек держит слабое тепло и едва слышно гудит, если приложить к уху — как эхо донных ключей.',
    detailEn: 'The pebble holds faint warmth and hums softly beside your ear like subterranean spring water.',
  },
};

export function pickTactileCatchKind(catchIndex: number, hasAmberLantern: boolean): TactileCatchKind {
  const rotation: TactileCatchKind[] = hasAmberLantern
    ? ['sweet_reed', 'ferry_token', 'amber_pebble', 'silver_minnow']
    : ['sweet_reed', 'silver_minnow', 'ferry_token', 'amber_pebble'];
  return rotation[Math.abs(catchIndex) % rotation.length];
}

export function recordTactileFishingCatch(
  world: GlobalWorldState,
  catchKind?: TactileCatchKind
): { world: GlobalWorldState; catchDetails: TactileCatchDetails } {
  const cur = getRuralLifeState(world);
  const resolvedKind = catchKind ?? pickTactileCatchKind(cur.fishingCatchesTotal, cur.amberLanternCharged);
  let next = patchRegionSnapshot(world, 'R01_QUIET_MEADOW', {
    vsA_fishingCatchesTotal: cur.fishingCatchesTotal + 1,
    vsA_lastCatchKind: resolvedKind,
  });

  next = applyRelationshipChange(next, {
    npcId: 'danila_shchukin',
    delta: { warmth: 3, trust: 2 },
    reason: 'tactile_fishing',
    day: next.time.day,
    propagateToPeers: false,
  }).world;

  // Catching the brass ferry token or amber pebble naturally nudges karst water curiosity
  if (resolvedKind === 'ferry_token' || resolvedKind === 'amber_pebble') {
    const flags = new Set(next.storyFlags);
    flags.add('vsA_pond_lake_hint_seen');
    next = { ...next, storyFlags: Array.from(flags) };
  }

  return { world: next, catchDetails: TACTILE_CATCH_CATALOG[resolvedKind] };
}

export function brewHearthPreparation(
  world: GlobalWorldState,
  prepId: HearthPrepId
): { world: GlobalWorldState; messageRu: string; messageEn: string } {
  const cur = getRuralLifeState(world);
  let next = world;

  if (prepId === 'currant_tea') {
    next = patchRegionSnapshot(next, 'R01_QUIET_MEADOW', {
      vsA_hearthTeaCount: Math.min(5, cur.hearthTeaCount + 1),
    });
    next = applyRelationshipChange(next, {
      npcId: 'mila',
      delta: { warmth: 6, trust: 4 },
      reason: 'hearth_currant_tea',
      day: next.time.day,
      propagateToPeers: true,
    }).world;
    const flags = new Set(next.storyFlags);
    flags.add('vsA_brewed_currant_tea');
    next = { ...next, storyFlags: Array.from(flags) };
    return {
      world: next,
      messageRu:
        'На столе у крыльца дымятся две чашки смородинового чая. Его тёплый аромат разнёсся по двору — теперь можно разделить чай с Милой или принести к колодцу в Бережки.',
      messageEn:
        'Two mugs of currant hearth tea steam on the porch table. Its warm scent drifts across the yard—ready to share with Mila or bring to the Berezhki square.',
    };
  }

  if (prepId === 'honey_bait') {
    next = patchRegionSnapshot(next, 'R01_QUIET_MEADOW', {
      vsA_honeyBaitCount: Math.min(5, cur.honeyBaitCount + 1),
      vsA_coopFedWithHoney: true,
    });
    next = applyRelationshipChange(next, {
      npcId: 'seventh_hen',
      delta: { warmth: 6, trust: 6 },
      reason: 'honey_grain_bait',
      day: next.time.day,
      propagateToPeers: false,
    }).world;
    next = applyRelationshipChange(next, {
      npcId: 'pukhlya',
      delta: { warmth: 5, trust: 3 },
      reason: 'honey_grain_bait',
      day: next.time.day,
      propagateToPeers: false,
    }).world;
    const flags = new Set(next.storyFlags);
    flags.add('vsA_made_honey_bait');
    next = { ...next, storyFlags: Array.from(flags) };
    return {
      world: next,
      messageRu:
        'Золотистая медовая прикормка насыпана в плошку: куры успокоились, Седьмая одобрительно наклонила голову, а сладкий запах мёда пригодится и на тропах Бора с Зеркальным.',
      messageEn:
        'Golden honey-grain bait fills the carved bowl: the hens calm immediately, the Seventh tilts her head in quiet approval, and the scent carries cleanly toward the forest and lake.',
    };
  }

  // amber_lantern
  next = patchRegionSnapshot(next, 'R01_QUIET_MEADOW', {
    vsA_amberLanternCharged: true,
  });
  const flags = new Set(next.storyFlags);
  flags.add('vsA_amber_lantern_charged');
  next = { ...next, storyFlags: Array.from(flags) };
  return {
    world: next,
    messageRu:
      'Янтарный пчелиный воск наполнил твой фонарь ровным живым пламенем. Теперь на береговых буйках Зеркального озера будет заметнее тонкое резонансное мерцание.',
    messageEn:
      'Amber beeswax fills your lantern with a steady living flame. Along Mirror Lake, subtle acoustic resonance glints on the shoreline buoys will now stand out clearly.',
  };
}

export function setPorchDecor(
  world: GlobalWorldState,
  decor: PorchDecorId
): { world: GlobalWorldState; labelRu: string; labelEn: string } {
  const next = patchRegionSnapshot(world, 'R01_QUIET_MEADOW', {
    vsA_porchDecor: decor,
  });
  const labels: Record<PorchDecorId, { ru: string; en: string }> = {
    none: { ru: 'Крыльцо оставлено строгим и чистым.', en: 'The porch is kept simple and uncluttered.' },
    lavender_wreath: {
      ru: 'У стола очага повешен венок из дикого клевера и лаванды.',
      en: 'A braided wreath of wild clover and lavender now hangs beside the hearth table.',
    },
    brass_chimes: {
      ru: 'Над очагом закреплены латунные ветряные колокольчики — они тихо звенят на сквозняке.',
      en: 'Brass wind-chimes now hang above the hearth table, singing softly in the meadow breeze.',
    },
    kintsugi_lantern: {
      ru: 'На столе загорелась чашка-фонарь с золотым швом кинцуги.',
      en: 'A warm kintsugi teacup lantern now glows gently on your porch table.',
    },
  };
  return { world: next, labelRu: labels[decor].ru, labelEn: labels[decor].en };
}

export function triggerCozyReturnContrast(
  world: GlobalWorldState
): { world: GlobalWorldState; triggered: boolean; titleRu: string; titleEn: string; textRu: string; textEn: string } {
  const rural = getRuralLifeState(world);
  if (!rural.cozyReturnPending || rural.cozyReturnCompleted) {
    return { world, triggered: false, titleRu: '', titleEn: '', textRu: '', textEn: '' };
  }
  let next = patchRegionSnapshot(world, 'R01_QUIET_MEADOW', {
    vsA_cozyReturnPending: false,
    vsA_cozyReturnCompleted: true,
  });
  next = applyRelationshipChange(next, {
    npcId: 'mila',
    delta: { warmth: 6, memory: 4 },
    reason: 'cozy_return_after_stillness',
    day: next.time.day,
    propagateToPeers: false,
  }).world;
  const flags = new Set(next.storyFlags);
  flags.add('vsA_cozy_return_completed');
  next = { ...next, storyFlags: Array.from(flags) };

  return {
    world: next,
    triggered: true,
    titleRu: 'Возвращение к тёплому очагу',
    titleEn: 'Returning to the Warm Hearth',
    textRu:
      'После ледяной тишины 17:00 над Зеркальным озером знакомый пар самовара, квохтанье кур и золотой свет окон Дома Ро ощущаются по-настоящему живыми. Здесь дышится свободно — и тайна Долины становится не ужасом, а вопросом, с которым можно жить.',
    textEn:
      'After the chilling 17:00 stillness over Mirror Lake, the samovar’s warm steam, gentle hens, and sunlit windows of Aunt Ro’s house feel unmistakably alive. Here you can breathe again—and the Valley’s mystery shifts from dread into understanding.',
  };
}

/* ============================================================================
 * VERTICAL SLICE B — FOLKLORE DISCOVERY & RARE FEAR PEAK (R04_LAKE_COUNTRY)
 * ============================================================================ */

export type AcousticBuoyId = 'buoy_vodov' | 'buoy_danila' | 'buoy_oksana';
export type StoneResolutionId = 'unresolved' | 'warmth_answered' | 'karst_mapped' | 'buoys_dampened';
export type FolkloreLensId = 'undecided' | 'mundane' | 'perception' | 'folklore' | 'unexplained';

export const ACOUSTIC_BUOY_ORDER: readonly AcousticBuoyId[] = [
  'buoy_vodov',
  'buoy_danila',
  'buoy_oksana',
];

/** Canonical harmonic targets matching the three Mirror Lake shore clues:
 *  0 = Low Karst (Vodov's deep pier mooring), 1 = Mid Shore (Danila's 17:00 watch), 2 = High Wind (Oksana's cliff hydrophone). */
export const ACOUSTIC_BUOY_TARGETS: Record<AcousticBuoyId, number> = {
  buoy_vodov: 0,
  buoy_danila: 1,
  buoy_oksana: 2,
};

export const BUOY_PITCH_LABELS: readonly { ru: string; en: string; freqHz: number }[] = [
  { ru: 'Низкий карстовый тон (196 Гц)', en: 'Low Karst Tone (196 Hz)', freqHz: 196.0 },
  { ru: 'Средний прибрежный тон (293 Гц)', en: 'Mid Shore Tone (293.7 Hz)', freqHz: 293.66 },
  { ru: 'Высокий ветровой тон (392 Гц)', en: 'High Wind Tone (392 Hz)', freqHz: 392.0 },
];

export interface LakeDiscoverySliceState {
  buoyPitches: Record<AcousticBuoyId, number>;
  buoyAligned: Record<AcousticBuoyId, boolean>;
  alignedCount: number;
  skiffInspected: boolean;
  stillness1700Active: boolean;
  stillness1700Experienced: boolean;
  stoneResolution: StoneResolutionId;
  lakeLens: FolkloreLensId;
}

export function getLakeDiscoveryState(world: GlobalWorldState): LakeDiscoverySliceState {
  const snap = world.regions.R04_LAKE_COUNTRY.runtimeSnapshot;
  // Initial non-aligned pitches so the player actively explores & tunes them:
  // Vodov starts at 1 (target 0), Danila starts at 2 (target 1), Oksana starts at 0 (target 2)
  const pVodov = Number(snap.vsB_pitch_buoy_vodov ?? 1) % 3;
  const pDanila = Number(snap.vsB_pitch_buoy_danila ?? 2) % 3;
  const pOksana = Number(snap.vsB_pitch_buoy_oksana ?? 0) % 3;
  const buoyPitches: Record<AcousticBuoyId, number> = {
    buoy_vodov: pVodov,
    buoy_danila: pDanila,
    buoy_oksana: pOksana,
  };
  const buoyAligned: Record<AcousticBuoyId, boolean> = {
    buoy_vodov: pVodov === ACOUSTIC_BUOY_TARGETS.buoy_vodov,
    buoy_danila: pDanila === ACOUSTIC_BUOY_TARGETS.buoy_danila,
    buoy_oksana: pOksana === ACOUSTIC_BUOY_TARGETS.buoy_oksana,
  };
  const alignedCount =
    (buoyAligned.buoy_vodov ? 1 : 0) +
    (buoyAligned.buoy_danila ? 1 : 0) +
    (buoyAligned.buoy_oksana ? 1 : 0);

  const resRaw = String(snap.vsB_stoneResolution ?? 'unresolved');
  const stoneResolution: StoneResolutionId =
    resRaw === 'warmth_answered' || resRaw === 'karst_mapped' || resRaw === 'buoys_dampened'
      ? resRaw
      : 'unresolved';

  const lensRaw = String(snap.vsB_lakeLens ?? 'undecided');
  const lakeLens: FolkloreLensId =
    lensRaw === 'mundane' ||
    lensRaw === 'perception' ||
    lensRaw === 'folklore' ||
    lensRaw === 'unexplained'
      ? lensRaw
      : 'undecided';

  return {
    buoyPitches,
    buoyAligned,
    alignedCount,
    skiffInspected: Boolean(snap.vsB_skiffInspected ?? false),
    stillness1700Active: Boolean(snap.vsB_stillness1700Active ?? false),
    stillness1700Experienced: Boolean(snap.vsB_stillness1700Experienced ?? false),
    stoneResolution,
    lakeLens,
  };
}

export function tuneAcousticBuoy(
  world: GlobalWorldState,
  buoyId: AcousticBuoyId
): {
  world: GlobalWorldState;
  newPitch: number;
  alignedNow: boolean;
  alignedCount: number;
  stillnessTriggeredNow: boolean;
  freqHz: number;
  messageRu: string;
  messageEn: string;
} {
  const before = getLakeDiscoveryState(world);
  const newPitch = (before.buoyPitches[buoyId] + 1) % 3;
  const target = ACOUSTIC_BUOY_TARGETS[buoyId];
  const alignedNow = newPitch === target;

  let next = patchRegionSnapshot(world, 'R04_LAKE_COUNTRY', {
    [`vsB_pitch_${buoyId}`]: newPitch,
  });

  const after = getLakeDiscoveryState(next);
  let stillnessTriggeredNow = false;

  // Trigger the rare prepared fear episode ("Тишина 17:00") when all 3 buoys lock in resonance!
  if (
    after.alignedCount === 3 &&
    after.stoneResolution === 'unresolved' &&
    !after.stillness1700Active
  ) {
    stillnessTriggeredNow = true;
    next = patchRegionSnapshot(next, 'R04_LAKE_COUNTRY', {
      vsB_stillness1700Active: true,
      vsB_stillness1700Experienced: true,
    });
    next = patchRegionSnapshot(next, 'R01_QUIET_MEADOW', {
      vsA_cozyReturnPending: true,
    });
    const flags = new Set(next.storyFlags);
    flags.add('vsB_stillness_1700_triggered');
    next = { ...next, storyFlags: Array.from(flags) };
  }

  const pitchMeta = BUOY_PITCH_LABELS[newPitch];
  const lanternNoteRu = getRuralLifeState(next).amberLanternCharged
    ? ' Твой янтарный фонарь отразился в латунном колоколе тёплым отблеском.'
    : '';
  const lanternNoteEn = getRuralLifeState(next).amberLanternCharged
    ? ' Your amber beeswax lantern answers with a warm glint across the copper bell.'
    : '';

  let messageRu = '';
  let messageEn = '';

  if (stillnessTriggeredNow) {
    messageRu =
      'Третий медный буёк встал в унисон. Над всем Зеркальным озером внезапно оборвалось пение птиц — вода потемнела, на дне проступили янтарные кольца, а пустая лодка с сухими вёслами сама отчалила в сторону Камня Тишины.';
    messageEn:
      'The third copper buoy locks into unison. Every bird around Mirror Lake falls dead silent—the water turns black glass, amber rings glow beneath the surface, and the empty skiff glides of its own accord toward the Stone of Silence.';
  } else if (alignedNow) {
    messageRu = `${pitchMeta.ru}. Медный звон отозвался чистым эхом с Камня Тишины — по глади озера прошёл ровный янтарный след (${after.alignedCount}/3).${lanternNoteRu}`;
    messageEn = `${pitchMeta.en}. The copper bell rings back cleanly from the Stone of Silence, drawing an amber shimmer line across the water (${after.alignedCount}/3).${lanternNoteEn}`;
  } else {
    messageRu = `${pitchMeta.ru}. Звук быстро угас в камышах — кажется, Камень Тишины ждёт другую высоту тона (${after.alignedCount}/3 настроено).`;
    messageEn = `${pitchMeta.en}. The tone fades quickly into the reeds—the Stone of Silence seems tuned to another pitch (${after.alignedCount}/3 aligned).`;
  }

  return {
    world: next,
    newPitch,
    alignedNow,
    alignedCount: after.alignedCount,
    stillnessTriggeredNow,
    freqHz: pitchMeta.freqHz,
    messageRu,
    messageEn,
  };
}

export function inspectPhantomSkiff(world: GlobalWorldState): {
  world: GlobalWorldState;
  linesRu: string[];
  linesEn: string[];
} {
  let next = patchRegionSnapshot(world, 'R04_LAKE_COUNTRY', {
    vsB_skiffInspected: true,
  });
  next = discoverMysteryEvidence(next, 'ev_r04_empty_boats', 'vsB_phantom_skiff').world;
  const st = getLakeDiscoveryState(next);
  const villageHint = next.storyFlags.includes('vsC_ignat_lake_clue');

  const linesRu = [
    'Деревянная клинкерная лодка покачивается у свай, но оба весла на уключинах абсолютно сухие — будто её привела сюда сама вода.',
    'На дне лежит потёртый латунный циферблат, застывший на 17:00. От середины озера, со стороны Камня Тишины, по воде бежит слабая круговая рябь.',
    villageHint
      ? 'Ты вспоминаешь записку Игната из Бережков: «Настрой три береговых буйка — низкий у пристани Водова, средний у мыса Данилы, высокий под утёсом Оксаны».'
      : `Сейчас три береговых акустических буйка настроены на ${st.alignedCount}/3. Попробуй проверить их по слуху и ряби на воде.`,
  ];
  const linesEn = [
    'The clinker wooden skiff rocks softly against the pilings, yet both oars in their brass locks are completely dry—as if the water itself brought her in.',
    'On the floorboards glints a tarnished pocket dial frozen at 17:00. Faint concentric ripples roll outward from the Stone of Silence across the lake.',
    villageHint
      ? 'You recall Ignat’s note from Berezhki: "Tune the three shore buoys—Low at Vodov’s pier, Mid at Danila’s cape, High beneath Oksana’s cliff."'
      : `Right now ${st.alignedCount}/3 shoreline acoustic buoys ring in resonance. Test them along the shore by ear and ripple.`,
  ];
  return { world: next, linesRu, linesEn };
}

export function resolveStoneOfSilence(
  world: GlobalWorldState,
  choice: Exclude<StoneResolutionId, 'unresolved'>
): { world: GlobalWorldState; outcomeRu: string; outcomeEn: string } {
  let next = patchRegionSnapshot(world, 'R04_LAKE_COUNTRY', {
    vsB_stoneResolution: choice,
    vsB_stillness1700Active: false,
    vsB_stillness1700Experienced: true,
  });
  next = patchRegionSnapshot(next, 'R01_QUIET_MEADOW', {
    vsA_cozyReturnPending: true,
  });

  next = discoverMysteryEvidence(next, 'ev_r04_empty_boats', 'vsB_stone_of_silence').world;
  next = discoverMysteryEvidence(next, 'ev_r04_karst_hydrophone', 'vsB_stone_of_silence').world;

  const flags = new Set(next.storyFlags);
  flags.add(`vsB_stone_${choice}`);
  next = { ...next, storyFlags: Array.from(flags) };

  if (choice === 'warmth_answered') {
    next = {
      ...next,
      inventory: { ...next.inventory, hasBoat: true },
    };
    next = applyRelationshipChange(next, {
      npcId: 'arseny_vodov',
      delta: { trust: 14, warmth: 12, memory: 8 },
      reason: 'stone_of_silence_warmth',
      day: next.time.day,
      propagateToPeers: true,
    }).world;
    next = applyRelationshipChange(next, {
      npcId: 'oksana_beregovaya',
      delta: { trust: 10, warmth: 10 },
      reason: 'stone_of_silence_warmth',
      day: next.time.day,
      propagateToPeers: false,
    }).world;
    return {
      world: next,
      outcomeRu:
        'Ты подносишь живой свет к медной чаше Камня Тишины. Густое оцепенение 17:00 мягко отступает: вода светлеет, птицы возвращаются к камышам, а пустая лодка спокойно пристаёт к берегу — теперь переправа к Карстовому гроту открыта и безопасна. Пора вернуться домой к очагу Поляны и осмыслить услышанное.',
      outcomeEn:
        'You hold living warmth over the Stone of Silence’s copper basin. The 17:00 hush lifts gently: water brightens, shorebirds return, and the empty skiff settles calmly beside the rocks—opening safe boat passage to the Karst Grotto. Return to Quiet Meadow’s hearth whenever you want to breathe it in.',
    };
  }

  if (choice === 'karst_mapped') {
    next = {
      ...next,
      inventory: { ...next.inventory, hasBoat: true },
    };
    // Also record the silence buoy collectible cleanly
    const r04 = next.regions.R04_LAKE_COUNTRY;
    const prevCol = r04.discoveredCollections.col_lake_relics ?? [];
    if (!prevCol.includes('silence_buoy_1978')) {
      next = {
        ...next,
        regions: {
          ...next.regions,
          R04_LAKE_COUNTRY: {
            ...r04,
            discoveredCollections: {
              ...r04.discoveredCollections,
              col_lake_relics: [...prevCol, 'silence_buoy_1978'],
            },
          },
        },
      };
    }
    next = applyRelationshipChange(next, {
      npcId: 'oksana_beregovaya',
      delta: { trust: 16, secret: 14, memory: 12 },
      reason: 'stone_of_silence_mapped',
      day: next.time.day,
      propagateToPeers: true,
    }).world;
    return {
      world: next,
      outcomeRu:
        'Тройной резонанс нанёс на твои заметки точную карстовую дугу между прудом Тихой Поляны, дном Зеркального и северной штольней № 4. Когда гул стихает, у подножия камня обнаруживается старый акустический буй 1978 года. Теперь в дневнике есть прочная основа для синтеза карстового контура.',
      outcomeEn:
        'The triple resonance maps the exact subterranean karst arc connecting Quiet Meadow’s pond, Mirror Lake, and Northern Shaft #4. As the hum fades, an old 1978 acoustic buoy surfaces beside the basalt plinth—giving your Investigation journal the missing piece for the karst circuit.',
    };
  }

  // buoys_dampened
  next = {
    ...next,
    inventory: { ...next.inventory, hasBoat: true },
    rootMemory: {
      ...next.rootMemory,
      valleyModifier: Math.max(-0.2, next.rootMemory.valleyModifier - 0.06),
      driftLevel: Math.max(0, next.rootMemory.driftLevel - 0.05),
    },
  };
  next = applyRelationshipChange(next, {
    npcId: 'arseny_vodov',
    delta: { trust: 18, warmth: 14, caution: -12 },
    reason: 'stone_of_silence_dampened',
    day: next.time.day,
    propagateToPeers: true,
  }).world;
  return {
    world: next,
    outcomeRu:
      'Ты мягко приглушаешь медную чашу ладонью, оставляя Зеркальное озеро в покое. Гул 17:00 растворяется без следа, локальный дрейф Долины слабеет, а капитан Водов с уважением отдаёт тебе ключи от вёсельной лодки: «Не каждую глубину нужно тревожить до дна».',
    outcomeEn:
      'You lay a calm hand across the copper rim, letting Mirror Lake keep its silence. The 17:00 hum dissolves, local Valley drift eases, and Captain Vodov hands you the rowboat keys with quiet respect: "Not every deep needs stirring."',
  };
}

export function setFolkloreInterpretation(
  world: GlobalWorldState,
  lens: Exclude<FolkloreLensId, 'undecided'>
): GlobalWorldState {
  const next = patchRegionSnapshot(world, 'R04_LAKE_COUNTRY', {
    vsB_lakeLens: lens,
  });
  const flags = new Set(next.storyFlags);
  flags.add(`folklore_lens_lake_${lens}`);
  return { ...next, storyFlags: Array.from(flags) };
}

/* ============================================================================
 * VERTICAL SLICE C — LIVING COMMUNITY (R02_OLD_VILLAGE)
 * ============================================================================ */

export type VillageResolutionPath =
  | 'none'
  | 'shared_tea'
  | 'marfa_bell'
  | 'ignat_empathy'
  | 'quiet_observer';

export interface VillageCommunitySliceState {
  stage: 'gathering' | 'resolved';
  resolutionPath: VillageResolutionPath;
  bellStruckAtForge: boolean;
  bellMountedOnBelfry: boolean;
  revisitsAfterResolution: number;
}

export function getVillageCommunityState(world: GlobalWorldState): VillageCommunitySliceState {
  const snap = world.regions.R02_OLD_VILLAGE.runtimeSnapshot;
  const pathRaw = String(snap.vsC_resolutionPath ?? 'none');
  const resolutionPath: VillageResolutionPath =
    pathRaw === 'shared_tea' ||
    pathRaw === 'marfa_bell' ||
    pathRaw === 'ignat_empathy' ||
    pathRaw === 'quiet_observer'
      ? pathRaw
      : 'none';
  const stage = resolutionPath === 'none' ? 'gathering' : 'resolved';
  const bellMountedOnBelfry =
    Boolean(snap.vsC_bellMountedOnBelfry ?? false) ||
    world.consequences.includes('belfry_rings_at_noon');

  return {
    stage,
    resolutionPath,
    bellStruckAtForge: Boolean(snap.vsC_bellStruckAtForge ?? false),
    bellMountedOnBelfry,
    revisitsAfterResolution: Number(snap.vsC_revisitsAfterResolution ?? 0),
  };
}

export function resolveVillageSquareScene(
  world: GlobalWorldState,
  path: Exclude<VillageResolutionPath, 'none'>
): { world: GlobalWorldState; outcomeRu: string; outcomeEn: string; usedHearthTea: boolean } {
  const rural = getRuralLifeState(world);
  let next = patchRegionSnapshot(world, 'R02_OLD_VILLAGE', {
    vsC_resolutionPath: path,
  });
  let usedHearthTea = false;
  const flags = new Set(next.storyFlags);
  flags.add(`vsC_resolved_${path}`);

  if (path === 'shared_tea') {
    if (rural.hearthTeaCount > 0) {
      usedHearthTea = true;
      next = patchRegionSnapshot(next, 'R01_QUIET_MEADOW', {
        vsA_hearthTeaCount: rural.hearthTeaCount - 1,
      });
    }
    flags.add('vsC_ignat_lake_clue');
    next = { ...next, storyFlags: Array.from(flags) };
    next = discoverMysteryEvidence(next, 'ev_r02_11_cenotaphs', 'vsC_square_tea').world;
    for (const npcId of ['vera_sinitsyna', 'ignat_gromov', 'marfa_kovalchuk'] as const) {
      next = applyRelationshipChange(next, {
        npcId,
        delta: { warmth: usedHearthTea ? 14 : 9, trust: 10, caution: -10 },
        reason: 'village_square_tea',
        day: next.time.day,
        propagateToPeers: true,
      }).world;
    }
    return {
      world: next,
      usedHearthTea,
      outcomeRu: usedHearthTea
        ? 'Ты ставишь на край колодца смородиновый чай с Тихой Поляны рядом с тёплым караваем Веры. Марфа рассмеялась, Игнат нехотя убрал опись и шепнул тебе подсказку про Зеркальное озеро: три береговых буйка — низкий у Водова, средний у Данилы, высокий у Оксаны. У колодца появился уютный столик с фонарём.'
        : 'Ты помогаешь Вере разлить чай из её самовара прямо у колодца. Спор стихает за общим ломтём пирога: Игнат смягчается и делится пометкой о трёх береговых буйках на Зеркальном озере (низкий у Водова, средний у Данилы, высокий у Оксаны).',
      outcomeEn: usedHearthTea
        ? 'You set Quiet Meadow’s currant hearth tea beside Vera’s warm loaf on the well ledge. Marfa laughs, Ignat folds away his ledger, and he quietly passes you a note about Mirror Lake’s three shore buoys: Low at Vodov’s, Mid at Danila’s, High beneath Oksana’s cliff. A warm lantern tea bench now stays by the well.'
        : 'You help Vera pour tea right beside the well. Over warm slices of pie, the squabble melts into laughter—and Ignat shares his 1994 note on Mirror Lake’s three shore buoys (Low at Vodov’s, Mid at Danila’s, High at Oksana’s).',
    };
  }

  if (path === 'marfa_bell') {
    next = { ...next, storyFlags: Array.from(flags) };
    next = applyRelationshipChange(next, {
      npcId: 'marfa_kovalchuk',
      delta: { trust: 14, warmth: 12, secret: 10 },
      reason: 'village_marfa_bell_plan',
      day: next.time.day,
      propagateToPeers: true,
    }).world;
    return {
      world: next,
      usedHearthTea: false,
      outcomeRu:
        'Марфа довольно стучит молотом о ладонь: «Вот дельный разговор! Пойдём ко мне к кузнице — испытаем бронзовую отливку на наковальне, и к полудню звонница на холме снова оживёт». Подойди к кузнечной наковальне Марфы, чтобы ударить в пробный колокол.',
      outcomeEn:
        'Marfa grins and taps her hammer against her palm: "Now that’s plain sense! Meet me by the forge anvil—strike the cast bronze bell once and we’ll hoist it straight onto the hilltop belfry." Walk over to Marfa’s forge anvil to test the bronze chime.',
    };
  }

  if (path === 'ignat_empathy') {
    flags.add('vsC_ignat_lake_clue');
    next = { ...next, storyFlags: Array.from(flags) };
    next = discoverMysteryEvidence(next, 'ev_r02_11_cenotaphs', 'vsC_ignat_empathy').world;
    next = recordWorldDecision(
      next,
      'letters_1994_fate',
      'delivered',
      ['letters_delivered_to_families'],
      { regionId: 'R02_OLD_VILLAGE', modificationId: 'cenotaph_ribbons' }
    );
    next = applyRelationshipChange(next, {
      npcId: 'ignat_gromov',
      delta: { trust: 18, warmth: 10, secret: 16, caution: -18 },
      reason: 'village_ignat_empathy',
      day: next.time.day,
      propagateToPeers: true,
    }).world;
    return {
      world: next,
      usedHearthTea: false,
      outcomeRu:
        'Ты спокойно выслушиваешь старого почтмейстера, не стыдя его на площади. Плечи Игната опускаются: он решает наконец передать письма 1994 года семьям Бережков и отдаёт тебе схему акустики Зеркального озера — «низкий у верфи Водова, средний у мыса Данилы, высокий у метеопоста Оксаны».',
      outcomeEn:
        'You listen calmly to the retired postmaster without shaming him in the square. Ignat’s shoulders finally soften: he agrees to return the 1994 letters to Berezhki’s families and gives you his Mirror Lake acoustic slip—"Low at Vodov’s pier, Mid at Danila’s cape, High below Oksana’s post."',
    };
  }

  // quiet_observer
  next = { ...next, storyFlags: Array.from(flags) };
  next = applyRelationshipChange(next, {
    npcId: 'vera_sinitsyna',
    delta: { warmth: 8, trust: 4 },
    reason: 'village_quiet_observer',
    day: next.time.day,
    propagateToPeers: false,
  }).world;
  return {
    world: next,
    usedHearthTea: false,
    outcomeRu:
      'Ты остаёшься у края колодца тихим наблюдателем. Без чужого вмешательства соседи сами ворчливо мирятся: Игнат смущённо прячет опись, Марфа качает головой, а Вера оставляет на камне тёплый ломоть для тебя — и уносит остаток каравая вверх, к одиннадцати камням.',
    outcomeEn:
      'You linger quietly by the well without interfering. Left to themselves, the neighbors grumble into an affectionate truce: Ignat tucks his ledger away, Marfa shakes her head, and Vera leaves a warm slice on the well coping for you before carrying the rest up toward the eleven stones.',
  };
}

export function strikeMarfaForgeBell(
  world: GlobalWorldState
): { world: GlobalWorldState; newlyMounted: boolean; outcomeRu: string; outcomeEn: string } {
  const cur = getVillageCommunityState(world);
  if (cur.bellMountedOnBelfry) {
    return {
      world,
      newlyMounted: false,
      outcomeRu: 'Бронзовый колокол уже висит на звоннице Бережков и мерно покачивается над деревней.',
      outcomeEn: 'The cast bronze bell already hangs on Berezhki’s hilltop belfry, swaying gently over the square.',
    };
  }
  let next = patchRegionSnapshot(world, 'R02_OLD_VILLAGE', {
    vsC_resolutionPath: cur.resolutionPath === 'none' ? 'marfa_bell' : cur.resolutionPath,
    vsC_bellStruckAtForge: true,
    vsC_bellMountedOnBelfry: true,
  });
  next = recordWorldDecision(
    next,
    'village_belfry_restored',
    'recast_bronze',
    ['belfry_rings_at_noon'],
    { regionId: 'R02_OLD_VILLAGE', modificationId: 'bronze_bell_mounted' }
  );
  next = discoverMysteryEvidence(next, 'ev_r02_11_cenotaphs', 'vsC_forge_bell').world;
  next = applyRelationshipChange(next, {
    npcId: 'marfa_kovalchuk',
    delta: { trust: 16, warmth: 14, secret: 12 },
    reason: 'forge_bell_mounted',
    day: next.time.day,
    propagateToPeers: true,
  }).world;
  const flags = new Set(next.storyFlags);
  flags.add('vsC_belfry_bell_mounted');
  next = { ...next, storyFlags: Array.from(flags) };

  return {
    world: next,
    newlyMounted: true,
    outcomeRu:
      'Чистый, долгий бронзовый звон разносится над Бережками! Новый колокол Марфы поднят на звонницу на холме — впервые за тридцать лет деревня снова слышит живой счёт времени.',
    outcomeEn:
      'A clear, resonant bronze ring sweeps across Berezhki! Marfa’s new bell is hoisted onto the hilltop belfry—for the first time in thirty years, the village hears honest living time again.',
  };
}

export function noteVillageRevisit(world: GlobalWorldState): GlobalWorldState {
  const cur = getVillageCommunityState(world);
  if (cur.stage !== 'resolved') return world;
  return patchRegionSnapshot(world, 'R02_OLD_VILLAGE', {
    vsC_revisitsAfterResolution: cur.revisitsAfterResolution + 1,
  });
}
