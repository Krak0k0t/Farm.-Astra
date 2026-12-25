import type { GameSimulationState } from '../game/types';
import {
  discoverMysteryEvidence,
  ensureMysteryState,
} from './mysteryEngine';
import { applyRelationshipChange } from './relationshipEngine';
import type {
  GlobalWorldState,
  NpcId,
  RegionId,
  RelationshipDelta,
  WorldConsequenceId,
} from './types';

export interface LivingMomentOption {
  readonly id: 'intervene' | 'observe';
  readonly labelRu: string;
  readonly labelEn: string;
  readonly outcomeRu: string;
  readonly outcomeEn: string;
  readonly discoverEvidenceId?: string;
  readonly npcId?: NpcId;
  readonly relationshipDelta?: RelationshipDelta;
  readonly addFlag?: string;
}

export interface LivingValleyMoment {
  readonly id: string;
  readonly regionId: RegionId;
  readonly titleRu: string;
  readonly titleEn: string;
  readonly sceneRu: string;
  readonly sceneEn: string;
  readonly options: readonly [LivingMomentOption, LivingMomentOption];
  readonly condition: (world: GlobalWorldState, sim?: GameSimulationState | null) => boolean;
}

export interface EvidenceTheories {
  readonly practicalRu: string;
  readonly practicalEn: string;
  readonly mysteryRu: string;
  readonly mysteryEn: string;
}

export const COMPETING_THEORIES: Record<string, EvidenceTheories> = {
  ev_r01_five_in_window: {
    practicalRu: 'Версия А (бытовая): кривое старое стекло дома съедает край двора.',
    practicalEn: 'Theory A (mundane): warped old window glass cuts off the edge of the yard.',
    mysteryRu: 'Версия Б (странная): шестая и Седьмая курицы привязаны к другому времени Долины.',
    mysteryEn: 'Theory B (uncanny): the sixth and Seventh hens belong to another era of the Valley.',
  },
  ev_r01_ro_away_letter: {
    practicalRu: 'Версия А: тётушка уехала в спешке и оставила печку тлеть внизу.',
    practicalEn: 'Theory A: Aunt Ro left in a hurry and left the lower hearth smoldering.',
    mysteryRu: 'Версия Б: тётушка Ро никуда не уезжала и по-прежнему «в тепле» за дверью погреба.',
    mysteryEn: 'Theory B: Aunt Ro never departed and still remains "in the warmth" beyond the cellar door.',
  },
  ev_r01_mila_ribbon: {
    practicalRu: 'Версия А: деревенский суеверный оберег от осенней хандры.',
    practicalEn: 'Theory A: a rustic folk charm against autumn melancholy.',
    mysteryRu: 'Версия Б: способ удержать собственную память от дрейфа после событий 2016 года.',
    mysteryEn: 'Theory B: a deliberate anchor keeping her own memory from drifting since 2016.',
  },
  ev_r02_11_cenotaphs: {
    practicalRu: 'Версия А: символический памятник тем, кто уехал в город после оползня 1994 года.',
    practicalEn: 'Theory A: a symbolic memorial for villagers who moved to the city after the 1994 landslide.',
    mysteryRu: 'Версия Б: одиннадцать человек исчезли прямо на рейсе 17:00 без прощания и следа.',
    mysteryEn: 'Theory B: eleven passengers vanished on the 17:00 bus without goodbye or trace.',
  },
  ev_r04_empty_boats: {
    practicalRu: 'Версия А: рыбаки плохо привязали вёсельные лодки перед штормом.',
    practicalEn: 'Theory A: fishermen tied their rowboats loosely before a squall.',
    mysteryRu: 'Версия Б: Зеркальное озеро до сих пор повторяет вечер 17 октября 1994 года.',
    mysteryEn: 'Theory B: Mirror Lake is still replaying the evening of October 17, 1994.',
  },
  ev_r05_timetable_1994: {
    practicalRu: 'Версия А: старое расписание просто забыли снять после закрытия перевала.',
    practicalEn: 'Theory A: an old timetable nobody bothered taking down after the pass closed.',
    mysteryRu: 'Версия Б: время на полустанке зациклилось вокруг непрожитого рейса в 17:00.',
    mysteryEn: 'Theory B: time at the whistle-stop looped around an uncompleted 17:00 departure.',
  },
  ev_r07_shaft4_core: {
    practicalRu: 'Версия А: редкая геотермальная микориза, нарушившая показания приборов.',
    practicalEn: 'Theory A: an unusual geothermal mycelium interfering with survey instruments.',
    mysteryRu: 'Версия Б: единая биологическая память Долины, которая слышит и запоминает людей.',
    mysteryEn: 'Theory B: a unified biological memory beneath the Valley that listens to and remembers people.',
  },
};

export function getCompetingTheoriesForEvidence(evidenceId: string): EvidenceTheories | undefined {
  return COMPETING_THEORIES[evidenceId];
}

/**
 * Rare, memorable, autonomous Living Valley Moments (Stages 13B, 13D, 13E).
 * Each moment fires at most once per run (tracked via `storyFlags`), never hijacks
 * player movement, and always lets the player either intervene or simply observe.
 */
export const LIVING_VALLEY_MOMENTS: readonly LivingValleyMoment[] = [
  {
    id: 'lm_day1_five_shadows',
    regionId: 'R01_QUIET_MEADOW',
    titleRu: 'Тихая нестыковка у окна',
    titleEn: 'A Quiet Discrepancy at the Window',
    sceneRu:
      'Утренний свет падает на стекло дома тётушки Ро. Во дворе у курятника клюют зерно семь кур, но в стекле чётко отражаются только пять — а одна белая курица с синеватым пером смотрит прямо на тебя.',
    sceneEn:
      'Morning light catches Aunt Ro’s windowpane. Seven hens peck beside the coop, yet the glass reflects only five—and one white hen with a bluish feather tilts her head straight toward you.',
    condition: (w) => w.currentRegion === 'R01_QUIET_MEADOW' && w.time.day === 1,
    options: [
      {
        id: 'intervene',
        labelRu: 'Пересчитать кур и запомнить отражение',
        labelEn: 'Count the hens and note the reflection',
        outcomeRu: 'Семь живых птиц во дворе, пять теней в стекле. Ты молча делаешь пометку в памяти — в этом спокойном месте что-то не сходится.',
        outcomeEn: 'Seven living birds in the yard, five shadows in the glass. You keep the detail quietly—something in this peaceful yard does not add up.',
        discoverEvidenceId: 'ev_r01_five_in_window',
        npcId: 'seventh_hen',
        relationshipDelta: { trust: 8, memory: 6 },
        addFlag: 'lm_seen_lm_day1_five_shadows',
      },
      {
        id: 'observe',
        labelRu: 'Отвести взгляд и заняться двором',
        labelEn: 'Look away and tend the yard',
        outcomeRu: 'Возможно, это просто игра старого стекла. Но ощущение, что дом за тобой присматривает, не уходит.',
        outcomeEn: 'Perhaps it is just warped glass. Still, the feeling that the house is watching you lingers.',
        addFlag: 'lm_seen_lm_day1_five_shadows',
      },
    ],
  },
  {
    id: 'lm_day1_mila_gesture',
    regionId: 'R01_QUIET_MEADOW',
    titleRu: 'Кружка тёплого чая у калитки',
    titleEn: 'A Warm Cup by the Gate',
    sceneRu:
      'Мила сама подходит к калитке с двумя кружками смородинового чая. Когда она наклоняет голову, за ухом мелькает тонкая льняная тесёмочка, а на фарфоре блестит свежий золотой шов.',
    sceneEn:
      'Mila walks over on her own with two mugs of currant tea. As she tilts her head, a thin linen tie glints behind her ear, matching a fresh gold seam along the porcelain.',
    condition: (w) =>
      w.currentRegion === 'R01_QUIET_MEADOW' &&
      w.storyFlags.includes('lm_seen_lm_day1_five_shadows') &&
      !w.storyFlags.includes('lm_seen_lm_day1_mila_gesture'),
    options: [
      {
        id: 'intervene',
        labelRu: 'Принять чай и спросить про золотой шов',
        labelEn: 'Accept the tea and ask about the gold seam',
        outcomeRu: 'Мила на секунду замирает, затем мягко улыбается: «Полина у озера учила чинить трещины так, чтобы они не прятались».',
        outcomeEn: 'Mila pauses a beat, then smiles softly: "Polina down by the lake taught me to mend cracks without hiding them."',
        discoverEvidenceId: 'ev_r01_mila_ribbon',
        npcId: 'mila',
        relationshipDelta: { trust: 8, warmth: 10, secret: 6 },
        addFlag: 'lm_seen_lm_day1_mila_gesture',
      },
      {
        id: 'observe',
        labelRu: 'Поблагодарить молча, не задавая вопросов',
        labelEn: 'Thank her quietly without asking',
        outcomeRu: 'Мила заметно расслабляется и ставит тёплую кружку на столбик калитки: «Хорошо, когда рядом не торопят».',
        outcomeEn: 'Mila visibly relaxes and sets the warm mug on the gatepost: "It’s nice when someone doesn’t rush you."',
        npcId: 'mila',
        relationshipDelta: { warmth: 12, caution: -8 },
        addFlag: 'lm_seen_lm_day1_mila_gesture',
      },
    ],
  },
  {
    id: 'lm_r02_noon_belfry_echo',
    regionId: 'R02_OLD_VILLAGE',
    titleRu: 'Полуденный звон над Бережками',
    titleEn: 'Noon Bell Over Berezhki',
    sceneRu:
      'Новый бронзовый колокол Марфы мягко ударяет в полдень. На площади останавливаются Зоя и Игнат — впервые за тридцать лет тишина в Бережках звучит живой, а не застывшей.',
    sceneEn:
      'Marfa’s new bronze bell strikes cleanly at noon. Zoya and Ignat pause across the square—for the first time in thirty years, Berezhki’s quiet feels alive rather than frozen.',
    condition: (w) =>
      w.currentRegion === 'R02_OLD_VILLAGE' &&
      w.consequences.includes('belfry_rings_at_noon') &&
      !w.storyFlags.includes('lm_seen_lm_r02_noon_belfry_echo'),
    options: [
      {
        id: 'intervene',
        labelRu: 'Подойти к Марфе у звонницы',
        labelEn: 'Join Marfa beneath the belfry',
        outcomeRu: 'Марфа кивает на одиннадцать камней у ограды: «Слышишь? Теперь их помнят не страхом, а голосом».',
        outcomeEn: 'Marfa nods toward the eleven stones by the fence: "Hear that? Now they are remembered with a voice instead of fear."',
        discoverEvidenceId: 'ev_r02_11_cenotaphs',
        npcId: 'marfa_kovalchuk',
        relationshipDelta: { trust: 10, warmth: 12 },
        addFlag: 'lm_seen_lm_r02_noon_belfry_echo',
      },
      {
        id: 'observe',
        labelRu: 'Послушать эхо колокола в стороне',
        labelEn: 'Listen to the bell’s echo from the square',
        outcomeRu: 'Густая бронзовая волна уходит к лесу и озеру, словно возвращая Долине живой отсчёт дней.',
        outcomeEn: 'A warm bronze ripple rolls toward the forest and lake, returning a living measure of days to the Valley.',
        addFlag: 'lm_seen_lm_r02_noon_belfry_echo',
      },
    ],
  },
  {
    id: 'lm_r04_fog_empty_boat',
    regionId: 'R04_LAKE_COUNTRY',
    titleRu: 'Пустая лодка из озёрного тумана',
    titleEn: 'An Empty Skiff From the Lake Mist',
    sceneRu:
      'Со стороны Ольхового острова к причалу бесшумно прибивает пустую деревянную лодку с сухими вёслами. Капитан Водов хмурится у верфи: «Снова пришла сама — как в девяносто четвёртом».',
    sceneEn:
      'From Alder Island an empty wooden skiff drifts silently up to the pier with dry oars. Captain Vodov frowns by the boatyard: "Came in on her own again—just like in ’94."',
    condition: (w) =>
      w.currentRegion === 'R04_LAKE_COUNTRY' &&
      !w.storyFlags.includes('lm_seen_lm_r04_fog_empty_boat'),
    options: [
      {
        id: 'intervene',
        labelRu: 'Помочь капитану Водову подтянуть лодку',
        labelEn: 'Help Captain Vodov haul the skiff in',
        outcomeRu: 'На дне лодки лежит потемневший карманный циферблат, застывший на 17:00. Водов уважительно жмёт тебе руку.',
        outcomeEn: 'On the floorboards rests a tarnished pocket watch stopped at 17:00. Vodov shakes your hand with quiet respect.',
        discoverEvidenceId: 'ev_r04_empty_boats',
        npcId: 'arseny_vodov',
        relationshipDelta: { trust: 10, warmth: 8, secret: 6 },
        addFlag: 'lm_seen_lm_r04_fog_empty_boat',
      },
      {
        id: 'observe',
        labelRu: 'Наблюдать с берега, не касаясь воды',
        labelEn: 'Watch from shore without touching the water',
        outcomeRu: 'Лодка мягко тычется в сваи и замирает — словно ждёт пассажира, который давно не сходит на берег.',
        outcomeEn: 'The skiff bumps softly against the pilings and rests still, as if waiting for a passenger who never steps ashore.',
        discoverEvidenceId: 'ev_r04_empty_boats',
        addFlag: 'lm_seen_lm_r04_fog_empty_boat',
      },
    ],
  },
  {
    id: 'lm_r05_stillness_1700',
    regionId: 'R05_OLD_HIGHWAY',
    titleRu: 'Тишина без десяти пять',
    titleEn: 'Stillness Before Five O’Clock',
    sceneRu:
      'На Старом тракте ветер внезапно стихает, сосны замирают, а по гравию бежит далёкий гул мотора ПАЗа — хотя перевал закрыт тридцать лет.',
    sceneEn:
      'Along the Old Highway the wind suddenly drops, the pines freeze, and a distant PAZ bus hum rolls across the gravel—though the pass has been closed for thirty years.',
    condition: (w) =>
      w.currentRegion === 'R05_OLD_HIGHWAY' &&
      !w.storyFlags.includes('lm_seen_lm_r05_stillness_1700'),
    options: [
      {
        id: 'intervene',
        labelRu: 'Выйти на обочину у столба «17:00»',
        labelEn: 'Step out beside the 17:00 stop post',
        outcomeRu: 'У твоих ног ветер приносит обрывок билетной ведомости 17 октября 1994 года с пометкой «кроме одиннадцати».',
        outcomeEn: 'A gust drops a torn slip from the October 17, 1994 manifest at your boots, marked "except eleven."',
        discoverEvidenceId: 'ev_r05_timetable_1994',
        npcId: 'nikolay_conductor',
        relationshipDelta: { trust: 8, memory: 10 },
        addFlag: 'lm_seen_lm_r05_stillness_1700',
      },
      {
        id: 'observe',
        labelRu: 'Остаться под соснами и переждать гул',
        labelEn: 'Stay under the pines until the hum fades',
        outcomeRu: 'Через минуту ветер возвращается, но в кармане надолго остаётся запах старого бензина и мокрой шерсти.',
        outcomeEn: 'A minute later the breeze returns, leaving behind the faint scent of old petrol and wet wool.',
        addFlag: 'lm_seen_lm_r05_stillness_1700',
      },
    ],
  },
  {
    id: 'lm_r01_revisit_new_eyes',
    regionId: 'R01_QUIET_MEADOW',
    titleRu: 'Возвращение на Поляну с новым взглядом',
    titleEn: 'Returning to Quiet Meadow With New Eyes',
    sceneRu:
      'После находок в других краях Долины привычная Тихая Поляна больше не кажется простой дачей. Дом Ро, дверь погреба, пруд и курятник складываются в центр единой живой истории.',
    sceneEn:
      'After what you uncovered across the Valley, Quiet Meadow no longer looks like a simple homestead. Ro’s house, cellar latch, pond, and coop now read as the center of one living story.',
    condition: (w) =>
      w.currentRegion === 'R01_QUIET_MEADOW' &&
      ensureMysteryState(w.mystery).unlockedSyntheses.length >= 1 &&
      !w.storyFlags.includes('lm_seen_lm_r01_revisit_new_eyes'),
    options: [
      {
        id: 'intervene',
        labelRu: 'Осмотреться у крыльца и погреба Ро',
        labelEn: 'Take a closer look at Ro’s porch and cellar',
        outcomeRu: 'Тёплый воздух из-под досок пахнет тем же янтарным воском и живым теплом, о котором шепчут в Бережках и на озере.',
        outcomeEn: 'Warm air beneath the boards carries the very same amber beeswax and living warmth whispered of in Berezhki and by the lake.',
        discoverEvidenceId: 'ev_r01_ro_away_letter',
        npcId: 'pukhlya',
        relationshipDelta: { trust: 8, memory: 8 },
        addFlag: 'lm_seen_lm_r01_revisit_new_eyes',
      },
      {
        id: 'observe',
        labelRu: 'Просто перевести дух дома',
        labelEn: 'Simply catch your breath at home',
        outcomeRu: 'Даже среди тайн Тихая Поляна остаётся местом, куда хочется возвращаться вечером.',
        outcomeEn: 'Even surrounded by mysteries, Quiet Meadow remains a place you want to come home to at dusk.',
        addFlag: 'lm_seen_lm_r01_revisit_new_eyes',
      },
    ],
  },
];

/**
 * Checks whether an unseen Living Valley Moment fits the current world state.
 * Designed to be called on discrete events (region entry, clock tick, milestone) — zero per-frame work.
 */
export function evaluateNextLivingMoment(
  world: GlobalWorldState,
  sim?: GameSimulationState | null
): LivingValleyMoment | null {
  for (let i = 0; i < LIVING_VALLEY_MOMENTS.length; i++) {
    const moment = LIVING_VALLEY_MOMENTS[i];
    if (world.storyFlags.includes(`lm_seen_${moment.id}`)) continue;
    if (moment.condition(world, sim)) {
      return moment;
    }
  }
  return null;
}

/**
 * Resolves a player's choice (intervene vs observe) in a Living Valley Moment,
 * updating flags, optional evidence discovery, and 5-axis NPC relationships.
 */
export function resolveLivingMomentChoice(
  world: GlobalWorldState,
  momentId: string,
  optionId: 'intervene' | 'observe'
): { world: GlobalWorldState; outcomeRu: string; outcomeEn: string } {
  const moment = LIVING_VALLEY_MOMENTS.find((m) => m.id === momentId);
  if (!moment) {
    return { world, outcomeRu: '', outcomeEn: '' };
  }
  const opt = moment.options.find((o) => o.id === optionId) ?? moment.options[0];
  let nextWorld: GlobalWorldState = world;

  const seenFlag = `lm_seen_${moment.id}`;
  const flags = new Set(nextWorld.storyFlags);
  flags.add(seenFlag);
  if (opt.addFlag) flags.add(opt.addFlag);
  nextWorld = { ...nextWorld, storyFlags: Array.from(flags) };

  if (opt.discoverEvidenceId) {
    nextWorld = discoverMysteryEvidence(nextWorld, opt.discoverEvidenceId, `living_moment:${moment.id}`).world;
  }
  if (opt.npcId && opt.relationshipDelta) {
    nextWorld = applyRelationshipChange(nextWorld, {
      npcId: opt.npcId,
      delta: opt.relationshipDelta,
      reason: `living_moment_${moment.id}`,
      day: nextWorld.time.day,
      propagateToPeers: true,
    }).world;
  }

  return {
    world: nextWorld,
    outcomeRu: opt.outcomeRu,
    outcomeEn: opt.outcomeEn,
  };
}

/**
 * Stage 13F: Connects voluntary free activities (harvesting, fishing, knitting) to subtle
 * Valley warmth & NPC appreciation without ever forcing chores to advance the story.
 */
export function applyFreeActivityWorldRipple(
  world: GlobalWorldState,
  activity: 'harvest' | 'fish' | 'knit'
): { world: GlobalWorldState; noteRu: string | null; noteEn: string | null } {
  const flag = `free_ripple_${activity}_day_${world.time.day}`;
  if (world.storyFlags.includes(flag)) {
    return { world, noteRu: null, noteEn: null };
  }
  let next = { ...world, storyFlags: [...world.storyFlags, flag] };
  if (activity === 'harvest') {
    next = applyRelationshipChange(next, {
      npcId: 'pukhlya',
      delta: { warmth: 4, trust: 2 },
      reason: 'shared_harvest',
      day: world.time.day,
      propagateToPeers: false,
    }).world;
    return {
      world: next,
      noteRu: 'Запах свежего урожая разнёсся к пасеке — дед Пухля одобрительно махнул с тропинки.',
      noteEn: 'The scent of fresh harvest drifted to the apiary—Elder Pukhlya waved approvingly from the path.',
    };
  }
  if (activity === 'fish') {
    next = applyRelationshipChange(next, {
      npcId: 'danila_shchukin',
      delta: { warmth: 4, trust: 3 },
      reason: 'pond_catch',
      day: world.time.day,
      propagateToPeers: false,
    }).world;
    return {
      world: next,
      noteRu: 'Тихий пруд откликнулся уловом — рыбаки Зеркального оценили бы такую удачу.',
      noteEn: 'The quiet pond answered with a catch—Mirror Lake’s anglers would respect that patience.',
    };
  }
  next = applyRelationshipChange(next, {
    npcId: 'zoya_lapina',
    delta: { warmth: 4, memory: 3 },
    reason: 'living_knit',
    day: world.time.day,
    propagateToPeers: false,
  }).world;
  return {
    world: next,
    noteRu: 'Ровный ряд живой шерсти — в Бережках говорят, что тёплый свитер хранит память честнее камня.',
    noteEn: 'An even row of living wool—in Berezhki they say warm knitting keeps memory more honestly than stone.',
  };
}
