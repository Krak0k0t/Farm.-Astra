import {
  arrangeMilaTeacups,
  blessPukhlyaCandle,
  canCompleteWinterSolstice,
  canTriggerAct2Finale,
  collectUnravelClue,
  inspectPostOfficeArchive,
  kindleEmberAtSource,
  mendMilaMaskKintsugi,
  prepareMilaPlumJam,
  uncoverRootGalleryVision,
} from './expansions';
import { isRussianFamily } from './chapters';
import { computeDread } from './gameLogic';
import { DiaryEntry, GameSimulationState, InteriorId, LanguageCode } from './types';

export type InteriorSpecialActionId =
  | 'play_ribbon'
  | 'sit_chair'
  | 'count_hens'
  | 'listen_jam'
  | 'pet_seventh'
  | 'arrange_cups'
  | 'mend_mask'
  | 'prepare_jam'
  | 'bless_candle'
  | 'collect_archive'
  | 'kindle_ember'
  | 'uncover_vision'
  | 'act2_finale'
  | 'solstice_ritual';

export interface InteriorItemSpec {
  id: string;
  label: string;
  /** 3-stage state tag: Day 1 / early, mid-season, finale */
  stage: 'early' | 'mid' | 'late';
  description: string;
  /** Numeric counter badge when item counts days, cups, socks, eggs, nails, etc. */
  counterLabel?: string;
  /** Optional secondary fidget / micro-action inside the room */
  specialActionLabel?: string;
  specialActionId?: InteriorSpecialActionId;
  /** Triggered visual feedback key for UI/3D effects */
  fxTag?: 'armchair_eject' | 'mirror_lag' | 'pantry_glimpse' | 'tea_lag' | 'needles_fast';
}

export interface InteriorSceneData {
  id: InteriorId;
  title: string;
  subtitle: string;
  warmthKelvin: number;
  ambientHex: string;
  accentHex: string;
  visitCount: number;
  isThirdVisitQuiet: boolean;
  exitOpen: boolean;
  exitLockReason?: string;
  hostName?: string;
  hostAlwaysSmiling?: boolean;
  hostLine?: string;
  dailyAtmosphereNote?: string;
  items: InteriorItemSpec[];
}

export interface InteriorArithmetic {
  teacupsCount: number;
  eggsMarkedCount: number;
  socksPairsCount: number;
  bigNailsCount: number;
  slippersCount: number;
  perchesCount: number;
  nestsCount: number;
  windowHensReflected: number;
  actualHensCount: number;
  coopWallScratches: number;
  hiveLetter: string | null;
  thirdHouseTeasCount: number;
}

export interface MailboxDetails {
  stampText: string;
  isTomorrowStamp: boolean;
  selfLetterDay20: string | null;
  roReplyToday: string | null;
  canSendLetterToRo: boolean;
}

export interface BusStopDetails {
  scheduleTimes: string[];
  lastBusNote: string;
  returnBusNote: string;
  benchNote: string;
  windDirectionNote: string;
  diaryDay1Note: string;
}

export function createDefaultInteriorVisits(): Record<InteriorId, number> {
  return {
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
  };
}

/**
 * Third House ("дом, которого нет на карте"):
 * - Days 1..14: empty meadow with an elderberry bush between Hero's farmhouse and Mila's cottage.
 * - Day 15+: Third House appears in place of the bush.
 * - Ending B ('sweater'): Third House vanishes cleanly and the bush returns.
 * - Ending A ('harvest') & Ending C ('seventh'): stays present on the yard.
 */
export function isThirdHouseVisible(
  state: Pick<GameSimulationState, 'day' | 'ending'>
): boolean {
  return state.day >= 15 && state.ending !== 'sweater';
}

/** Strictly omitted from all minimap dots across all 21 days & endings. */
export function isThirdHouseOnMinimap(): false {
  return false;
}

/** Exit is open (< 2s soft doors) in every room on every day EXCEPT Ending B Cellar! */
export function isInteriorExitOpen(
  state: Pick<GameSimulationState, 'ending'>,
  interiorId: InteriorId
): boolean {
  return !(interiorId === 'cellar' && state.ending === 'sweater');
}

export function isGreenhouseNightLocked(
  state: Pick<GameSimulationState, 'day' | 'phase' | 'visitedLateAtNight'>,
  hour = new Date().getHours()
): boolean {
  return state.phase === 'evening' && (hour >= 22 || hour < 5 || state.visitedLateAtNight);
}

export function getGreenhouseNightMessage(
  state: Pick<GameSimulationState, 'day'>,
  lang: LanguageCode
): string {
  const ru = isRussianFamily(lang);
  if (state.day >= 15) {
    return ru
      ? 'Ночью теплица заперта. В письме Ро: «в теплице ночью просто темно... остальное добавили после меня».'
      : 'Locked for the night. Aunt Ro’s letter continues: "Inside the greenhouse at night it is simply dark... the rest was added after me."';
  }
  return ru
    ? 'Ночью теплица заперта. На стекле записка тётушки Ро: «в теплице ночью просто темно».'
    : 'Locked at night. Aunt Ro’s note hangs by the latch: "Inside the greenhouse at night it is simply dark."';
}

export function getInteriorArithmetic(
  state: Pick<GameSimulationState, 'day' | 'phase'>
): InteriorArithmetic {
  const day = Math.max(1, Math.min(21, state.day));
  const teacupsCount = day >= 20 ? 25 : 24;
  const eggsMarkedCount = day;
  const socksPairsCount = day >= 18 ? 21 : 0;
  const bigNailsCount = day >= 17 ? 33 : 0;
  const slippersCount = day >= 19 ? 19 : 0;
  const perchesCount = 7;
  const nestsCount = 5;
  // Day 1-6 daytime shows 5 through kitchen window; Day 6 night flashes 7; Day 7+ window shows 5 ("two don't reflect in glass")
  const windowHensReflected = day === 6 && state.phase === 'evening' ? 7 : 5;
  const actualHensCount = 7;
  const coopWallScratches = day >= 7 ? 20 + (day - 6) : 20;

  let hiveLetter: string | null = null;
  if (day === 8) hiveLetter = 'Г';
  else if (day === 9) hiveLetter = 'А';
  else if (day === 10 || day === 11) hiveLetter = 'Р';
  else if (day >= 12 && day < 16) hiveLetter = 'Г А Р Р';
  else if (day >= 16) hiveLetter = 'Г…';

  return {
    teacupsCount,
    eggsMarkedCount,
    socksPairsCount,
    bigNailsCount,
    slippersCount,
    perchesCount,
    nestsCount,
    windowHensReflected,
    actualHensCount,
    coopWallScratches,
    hiveLetter,
    thirdHouseTeasCount: 2,
  };
}

function getStage(day: number): 'early' | 'mid' | 'late' {
  if (day <= 5) return 'early';
  if (day <= 14) return 'mid';
  return 'late';
}

export function getMailboxDetails(
  state: GameSimulationState,
  lang: LanguageCode
): MailboxDetails {
  const ru = isRussianFamily(lang);
  const isTomorrowStamp = state.day >= 13;
  const stampText = isTomorrowStamp
    ? ru
      ? 'Штемпель на конвертах: «ЗАВТРА»'
      : 'Postmark stamp on envelopes: "TOMORROW"'
    : ru
      ? `Штемпель почты: День ${state.day}`
      : `Postmark stamp: Day ${state.day}`;

  const selfLetterDay20 =
    state.day >= 20
      ? ru
        ? 'На дне ящика лежит конверт твоим собственным почерком: «не уходи до заката».'
        : 'At the bottom lies an envelope in your own handwriting: "do not leave before sunset".'
      : null;

  const roReplyToday =
    state.roReplyReceivedDay === state.day
      ? ru
        ? 'Утренний ответ от тётушки Ро (одна строка): «милый».'
        : 'Morning reply from Aunt Ro (one line): "dear".'
      : null;

  return {
    stampText,
    isTomorrowStamp,
    selfLetterDay20,
    roReplyToday,
    canSendLetterToRo: !state.roLetterSentToday && state.day < 21,
  };
}

export function sendLetterToRo(
  state: GameSimulationState,
  lang: LanguageCode
): GameSimulationState {
  if (state.roLetterSentToday) return state;
  const ru = isRussianFamily(lang);
  return {
    ...state,
    roLetterSentToday: true,
    roLetterReplyPending: true,
    warmth: state.warmth + 1,
    diary: [
      ...state.diary,
      {
        day: state.day,
        text: ru
          ? 'Опустил конверт в почтовый ящик для тётушки Ро. Ответ обещает прийти завтра утром.'
          : 'Dropped an envelope for Aunt Ro into the roadside mailbox. Her reply should arrive by morning.',
      },
    ],
  };
}

export function getBusStopDetails(lang: LanguageCode): BusStopDetails {
  const ru = isRussianFamily(lang);
  return {
    scheduleTimes: ['08:00', '12:00', '17:00'],
    lastBusNote: ru ? 'Последний автобус: «когда придёт».' : 'Last bus: "when it arrives".',
    returnBusNote: ru
      ? 'Все рейсы 8:00, 12:00, 17:00 идут «из города». Обратных в расписании нет.'
      : '8:00, 12:00, and 17:00 all run "from town". None return on the timetable.',
    benchNote: ru
      ? 'Деревянная лавка под навесом тёплая. Даже глубокой ночью.'
      : 'The slatted bench is warm to the touch. Even late at night.',
    windDirectionNote: ru
      ? 'Ветер на остановке всегда дует В город.'
      : 'The wind at the shelter always blows toward town.',
    diaryDay1Note: ru
      ? 'Дневник Дня 1: «приехал(а). обратных не нашёл(а). бывает».'
      : 'Day 1 note: "arrived. found no return buses. happens."',
  };
}

export function enterInteriorState(
  state: GameSimulationState,
  id: InteriorId,
  lang: LanguageCode
): GameSimulationState {
  const ru = isRussianFamily(lang);
  const nextCount = (state.interiorVisits?.[id] ?? 0) + 1;
  const diary = [...state.diary];

  if (id === 'third_house' && nextCount <= 3) {
    diary.push({
      day: state.day,
      text: ru ? 'был(а) в гостях. гостеприимно' : 'went visiting. hospitable.',
      uncanny: true,
    });
  }

  return {
    ...state,
    cellarVisitedToday: id === 'cellar' ? true : state.cellarVisitedToday,
    interiorVisits: {
      ...(state.interiorVisits ?? createDefaultInteriorVisits()),
      [id]: nextCount,
    },
    diary,
  };
}

export function getInteriorSceneData(
  state: GameSimulationState,
  id: InteriorId,
  lang: LanguageCode
): InteriorSceneData {
  const ru = isRussianFamily(lang);
  const stage = getStage(state.day);
  const arith = getInteriorArithmetic(state);
  const visits = Math.max(1, state.interiorVisits?.[id] ?? 1);
  // Universal Rule #2: Every 3rd visit inside any interior is calm & quiet
  const isThirdVisitQuiet = visits > 0 && visits % 3 === 0;
  const exitOpen = isInteriorExitOpen(state, id);
  const dread = computeDread(state);

  if (id === 'hero_house') {
    const atmosphereNotes: string[] = [];
    if (state.day === 9) {
      atmosphereNotes.push(
        ru
          ? 'В прихожей пахнет свежей выпечкой. Печь холодная, источник не находится.'
          : 'Warm baking scent fills the hallway. The stove is cold; no source can be found.'
      );
    } else if (state.day === 13) {
      atmosphereNotes.push(
        ru
          ? 'Зеркало в прихожей отражает с задержкой в один кадр. Только сегодня.'
          : 'The hallway mirror lags by one frame today. Tomorrow it will reflect normally.'
      );
    }

    const items: InteriorItemSpec[] = [
      {
        id: 'kettle',
        label: ru ? 'Чайник на плите' : 'Stove Kettle',
        stage,
        description:
          state.day >= 13
            ? ru
              ? '«тёплый. спасибо»'
              : '"warm. thank you"'
            : state.day >= 6
              ? ru
                ? '«тёплый. я не ставил(а)»'
                : '"warm. I didn’t put it on"'
              : ru
                ? '«тёплый. свежий»'
                : '"warm. fresh"',
      },
      {
        id: 'armchair',
        label: ru ? 'Кресло Ро у печки' : "Ro's Armchair",
        stage,
        description:
          state.day >= 16
            ? ru
              ? 'На кресле свёрток, перевязанный лентой: «пока не надо». Распаковать нельзя, но с лентой можно поиграть.'
              : 'A ribbon-tied parcel rests on the cushion: "not yet". You cannot unwrap it, only toy with the ribbon.'
            : ru
              ? '«мягкое. садиться неудобно» — если присесть, герой тут же встаёт сам.'
              : '"soft. uncomfortable to sit" — trying to sit makes Garr stand back up within two frames.',
        specialActionLabel:
          state.day >= 16
            ? ru
              ? 'Поиграть с лентой'
              : 'Toy with Ribbon'
            : ru
              ? 'Присесть в кресло'
              : 'Try Sitting',
        specialActionId: state.day >= 16 ? 'play_ribbon' : 'sit_chair',
      },
      {
        id: 'calendar',
        label: ru ? 'Календарь на кухне' : 'Kitchen Calendar',
        stage,
        description:
          state.day >= 19
            ? ru
              ? 'Календарь кем-то перелистнут на текущий месяц аккуратным почерком Ро. Крестик на «завтра» всё ещё равен Дню 21.'
              : 'Someone flipped the calendar to the current month in Aunt Ro’s neat handwriting. Tomorrow is still crossed onto Day 21.'
            : state.day >= 6
              ? ru
                ? 'Прошлогодний лист, но крестик стоит на «завтра» — и по календарю Ро это День 21.'
                : 'Last year’s sheet, yet the cross sits on "tomorrow" — which matches Day 21.'
              : ru
                ? 'Бумажный календарь за прошлый год. В углу аккуратно выведено «завтра» на 21-м числе.'
                : 'Paper calendar from last year. Day 21 is neatly marked "tomorrow" in the corner.',
      },
      {
        id: 'knitting_basket',
        label: ru ? 'Вязальная корзина' : 'Knitting Basket',
        stage,
        description:
          state.day >= 19
            ? ru
              ? 'Пряжа в корзине не кончается с Дня 11. На самом дне лежит клубок цвета, которого не бывает — еле заметный сдвиг оттенка.'
              : 'Yarn never runs out since Day 11. At the bottom rests a skein of an impossible hue — a hair-thin shift in color.'
            : state.day >= 11
              ? ru
                ? 'Нити тёплые на ощупь. С Дня 11 пряжа в корзине больше не убывает.'
                : 'Warm skeins neatly wound. Since Day 11 the yarn inside never runs low.'
              : ru
                ? 'Льняная корзина со спицами и мягкими пастельными клубками для свитера.'
                : 'Linen basket holding wooden needles and pastel yarn skeins for your sweater.',
      },
      {
        id: 'kitchen_window',
        label: ru ? 'Окно на курятник' : 'Window to Coop',
        stage,
        counterLabel: `${arith.windowHensReflected} / ${arith.actualHensCount}`,
        description:
          state.day >= 7
            ? ru
              ? `Через стекло видно ${arith.windowHensReflected} куриц, хотя во дворе их ${arith.actualHensCount}. Две «не отражаются в стекле».`
              : `Through the glass you count ${arith.windowHensReflected} hens, even though ${arith.actualHensCount} stand outside. Two do not reflect.`
            : state.day === 6 && state.phase === 'evening'
              ? ru
                ? 'Сумерки за стеклом: в кругу стоят все 7.'
                : 'Dusk beyond the pane: all 7 stand in a quiet ring.'
              : ru
                ? 'Через кухонное стекло во дворе видны пять аккуратных куриц.'
                : 'Through the kitchen pane five tidy hens peck across the yard.',
        specialActionLabel: ru ? 'Пересчитать через стекло' : 'Count Through Glass',
        specialActionId: 'count_hens',
      },
      {
        id: 'pantry_door',
        label: ru ? 'Кладовая наверху' : 'Upstairs Pantry',
        stage,
        counterLabel: state.day >= 19 ? `${arith.slippersCount}` : undefined,
        description:
          state.day >= 19
            ? ru
              ? `Дверь приоткрыта на ладонь. Внутри перевязана вся твоя пряжа и аккуратно стоят ${arith.slippersCount} пар вязаных тапочек ровно твоего размера.`
              : `Cracked open a hand’s width. All the yarn you ever gathered sits bound on shelves beside ${arith.slippersCount} pairs of knitted slippers in your exact size.`
            : ru
              ? 'Тяжёлая дверь наверху лестницы заперта на старый замок.'
              : 'The heavy door at the top of the stairs is locked tight.',
      },
      ...(state.campaignMode === 'winter_frost' || state.day >= 22
        ? [
            {
              id: 'hearth_ember',
              label: ru ? 'Живой уголь очага' : 'Live Kitchen Hearth Ember',
              stage: 'late' as const,
              counterLabel: `${state.livingWarmth ?? 80}%`,
              description: ru
                ? 'Угли в печке тётушки Ро не гаснут всю зиму. Возьми живой уголёк в фонарь, чтобы отогреть пруд или дома соседей.'
                : "Embers in Aunt Ro's stove stay aglow through deep frost. Carry a live coal inside your lantern to thaw the pond or warm neighbors.",
              specialActionLabel: ru ? 'Взять уголёк (+тепло)' : 'Take Ember (+Warmth)',
              specialActionId: 'kindle_ember' as InteriorSpecialActionId,
            },
          ]
        : []),
    ];

    return {
      id,
      title: ru ? 'Дом героя (ферма Ро)' : "Hero's Farmhouse (Aunt Ro's)",
      subtitle: ru ? 'Мёд, лён, тёплый свет 2700K' : 'Honey, linen, 2700K lamp warmth',
      warmthKelvin: 2700,
      ambientHex: '#f5d29c',
      accentHex: '#c98548',
      visitCount: visits,
      isThirdVisitQuiet,
      exitOpen,
      dailyAtmosphereNote: isThirdVisitQuiet
        ? ru
          ? 'Третий визит всегда тихий. Всё на своих местах, чайник просто молчит.'
          : 'Third visit — everything stays completely quiet and still.'
        : atmosphereNotes[0],
      items,
    };
  }

  if (id === 'third_house') {
    const row11Note =
      state.sweaterRows >= 11
        ? ru
          ? 'Цвет 11-го ряда — ровно тот самый чужой оттенок.'
          : 'Row 11 carries that exact borrowed hue.'
        : ru
          ? 'Ряд 11 уже связан в тон, которого ты ещё не выбирал.'
          : 'Row 11 already shows the shade you have not stitched yet.';

    const endingNote =
      state.ending === 'seventh'
        ? ru
          ? 'С дороги в тёплом окне видно силуэт за вязанием. Он машет — самой обычной рукой.'
          : 'From the road a warm window silhouette knits inside — waving back with an ordinary hand.'
        : state.ending === 'harvest'
          ? ru
            ? 'Дом стоит во дворе. На карте его по-прежнему нет, и никто на него не смотрит.'
            : 'It stands calmly in the yard. Still missing from every map, and no one looks at it.'
          : undefined;

    return {
      id,
      title: ru ? 'Третий дом' : 'The Third House',
      subtitle: ru ? 'Его нет на карте · Свет 2700K' : 'Not on the map · 2700K warmth',
      warmthKelvin: 2700,
      ambientHex: '#f5d29c',
      accentHex: '#c98548',
      visitCount: visits,
      isThirdVisitQuiet,
      exitOpen: true,
      dailyAtmosphereNote:
        endingNote ??
        (isThirdVisitQuiet
          ? ru
            ? 'Третий визит тихий. Нитки и чашки просто ждут без слов.'
            : 'Quiet third visit. The cups and needles wait silently.'
          : ru
            ? 'Точная копия твоего дома. Между двором и Милой раньше рос только куст бузины.'
            : 'An exact 100% mirror of your farmhouse where only an elderberry bush grew for fourteen days.'),
      items: [
        {
          id: 'third_sweater',
          label: ru ? 'Свитер на стуле' : 'Sweater on Chair',
          stage,
          counterLabel: '21 / 21',
          description: ru
            ? `Готовый свитер 21/21 аккуратно сложен на стуле. ${row11Note}`
            : `A finished 21/21 sweater rests folded on the chair. ${row11Note}`,
        },
        {
          id: 'third_teas',
          label: ru ? 'Два чая на столе' : 'Two Teas on Table',
          stage,
          counterLabel: `${arith.thirdHouseTeasCount}`,
          fxTag: 'tea_lag',
          description: ru
            ? 'На столе две чашки. Обе остывают — вторая остывает ровно с задержкой в 40 секунд после первой.'
            : 'Two steaming mugs cool on the table — the second cools exactly forty seconds behind the first.',
        },
        {
          id: 'third_calendar',
          label: ru ? 'Календарь на стене' : 'Crossed Calendar',
          stage,
          counterLabel: '21 / 21',
          description: ru
            ? 'Все даты месяца зачёркнуты наперёд по всем 21 дням. Включая «завтра».'
            : 'Every date of the entire 21-day cycle is crossed out cleanly — including tomorrow.',
        },
        {
          id: 'third_bedroom_door',
          label: ru ? 'Дверь в комнату героя' : 'Ajar Bedroom Door',
          stage,
          description: ru
            ? 'Дверь приоткрыта: внутри тёплый свет, край кресла и ровный звук спиц. Войти нельзя, выход наружу открыт.'
            : 'Cracked ajar: warm light, the edge of an armchair, and calm knitting clicks. You cannot step inside; the front door stays open.',
        },
      ],
    };
  }

  if (id === 'mila_house') {
    const milaPoolRu =
      dread >= 0.6
        ? 'Оставайся на ужин. Осталось мало дней. Осталось совсем мало. Осталось мало.'
        : visits % 2 === 1
          ? 'Чайку? Две? Ты ведь один(одна). Ну, две.'
          : 'Рассаживайся. Вон кресло твоё. Оно твоё. Оно всегда твоё было.';
    const milaPoolEn =
      dread >= 0.6
        ? 'Stay for supper. Only a few days left. Very few days left. So few days.'
        : visits % 2 === 1
          ? 'Tea? Two cups? Of course, you are alone. Well—two then.'
          : 'Sit down, neighbor. There is your armchair. Yours—it was always yours.';

    return {
      id,
      title: ru ? 'Дом Милы' : "Mila's Cottage",
      subtitle: ru ? 'Розовый чай, кружево, свет 2900K' : 'Rose tea, lace, 2900K all lamps lit',
      warmthKelvin: 2900,
      ambientHex: '#ffd7cf',
      accentHex: '#d68295',
      visitCount: visits,
      isThirdVisitQuiet,
      exitOpen,
      hostName: ru ? 'Мила (улыбается)' : 'Mila (smiling)',
      hostAlwaysSmiling: true,
      hostLine: isThirdVisitQuiet
        ? ru
          ? 'Мила молча наливает чай, не переставая улыбаться ни на миг.'
          : 'Mila pours quietly without stopping her smile for a single frame.'
        : ru
          ? milaPoolRu
          : milaPoolEn,
      items: [
        {
          id: 'teacups',
          label: ru ? 'Полка с чашками' : 'Teacup Shelf',
          stage,
          counterLabel:
            state.campaignMode === 'mila_prequel'
              ? `${state.milaTeacupsArranged ?? 5} / 25`
              : `${arith.teacupsCount}`,
          description:
            state.campaignMode === 'mila_prequel'
              ? ru
                ? `На полке уже выставлено ${state.milaTeacupsArranged ?? 5} из 25 чашек. Двадцать пятую нужно поставить чистой к приезду внука Ро.`
                : `${state.milaTeacupsArranged ?? 5} of 25 porcelain cups aligned so far. Leave the twenty-fifth pure white for Aunt Ro's arriving nephew.`
              : state.day >= 20
                ? ru
                  ? 'На полке 25 чашек — двадцать пятая стоит без росписи. Та, что с трещиной, всё так же налита первой и полной. Дневник больше не считает.'
                  : 'There are 25 cups now — the twenty-fifth sits bare and unpainted. The cracked one is still poured first and full. Your diary refuses to count.'
                : ru
                  ? 'Ровно 24 одинаковые кружевные чашки. У одной тонкая трещина — её наливают всегда первой и полной. Пить нельзя.'
                  : 'Exactly 24 matching lace teacups. One cracked cup is always poured first and brim-full.',
          specialActionLabel:
            state.campaignMode === 'mila_prequel' && (state.milaTeacupsArranged ?? 0) < 25
              ? ru
                ? 'Расставить чашки (+5)'
                : 'Arrange Cups (+5)'
              : undefined,
          specialActionId:
            state.campaignMode === 'mila_prequel' && (state.milaTeacupsArranged ?? 0) < 25
              ? 'arrange_cups'
              : undefined,
        },
        ...(state.campaignMode === 'mila_prequel'
          ? [
              {
                id: 'kintsugi_mask',
                label: ru ? 'Фарфоровая маска (кинцуги)' : 'Porcelain Mask (Kintsugi)',
                stage,
                counterLabel: `${state.milaMaskSeams ?? 0} / 3`,
                description: ru
                  ? 'Тонкая фарфоровая улыбка на тумбочке у зеркала. Пролей трещины тёплым золотым лаком, чтобы маска выдержала ветер поляны.'
                  : 'A delicate porcelain smile resting beside the mirror. Brush its hairline cracks with golden kintsugi lacquer before the guest arrives.',
                specialActionLabel:
                  (state.milaMaskSeams ?? 0) < 3
                    ? ru
                      ? 'Проклеить золотом (+1)'
                      : 'Gild Seam (+1)'
                    : undefined,
                specialActionId:
                  (state.milaMaskSeams ?? 0) < 3 ? ('mend_mask' as InteriorSpecialActionId) : undefined,
              },
            ]
          : []),
        {
          id: 'photo_album',
          label: ru ? 'Альбом на тумбочке' : 'Photo Album',
          stage,
          description:
            state.day >= 16
              ? ru
                ? 'На свежем снимке ты уже в готовом свитере 21/21, хотя у тебя связано меньше. Мила говорит: «Снимки не врут. Врут кружева».'
                : 'A fresh snapshot shows you wearing a finished 21/21 sweater even before you finished knitting. Mila beams: "Photos never lie. Lace does."'
              : state.day >= 14
                ? ru
                  ? 'Ты есть на снимке ярмарки трёхлетней давности — в свитере, которого ещё не связал. У всех детей и взрослых на фото одинаковая ширина улыбки.'
                  : 'You stand in the fairground crowd from three years ago wearing your unknitted sweater. Everyone in every photo shares the exact same smile width.'
                : state.day >= 5
                  ? ru
                    ? 'Появилось фото вчерашней прополки, хотя камер в долине нет. У всех на страницах одинаковая ширина улыбки.'
                    : 'A snapshot of yesterday’s weeding sits inside, though no camera exists in the meadow. Every face shares the identical smile.'
                  : ru
                    ? 'Семейные снимки. У всех взрослых и даже детей на старых фото абсолютно одинаковая ширина улыбки.'
                    : 'Family albums. Every adult and child on the oldest prints wears the exact same width of smile.',
        },
        {
          id: 'lace_curtains',
          label: ru ? 'Кружевные шторы' : 'Lace Curtains',
          stage,
          description:
            state.day >= 12
              ? ru
                ? 'Иногда за кружевом на две секунды замирает силуэт, хотя за окном только двор, который не смотрит. Штора не колышется.'
                : 'Now and then a silhouette pauses for two seconds behind the lace while the empty yard refuses to watch back.'
              : ru
                ? 'Накрахмаленное кружево. Все лампы горят на полную даже в солнечный полдень.'
                : 'Starched lace panels. Every parlor lamp burns warm 2900K even at midday.',
        },
        {
          id: 'basement_door',
          label: ru ? 'Дверь в подвал (крючок снаружи)' : 'Basement Door (Outside Latch)',
          stage,
          counterLabel:
            state.campaignMode === 'mila_prequel'
              ? `${state.milaPlumJamCount ?? 0}`
              : undefined,
          description:
            state.campaignMode === 'mila_prequel'
              ? ru
                ? 'Сливовое варенье за дубовой дверью тихо закипает само по себе. Перемешай его и сразу накинь железный крючок СНАРУЖИ.'
                : 'Plum jam behind the oak door simmers softly on its own. Stir the kettle cleanly and fasten the latch from the OUTSIDE.'
              : state.day >= 16
                ? ru
                  ? 'Крючок накинут СНАРУЖИ. Из-под щели тянется тёплый свет, а «варенье» за дверью булькает ровно в такт твоим рядам вязания.'
                  : 'Latched from the OUTSIDE. Warm light spills under the threshold while "jam" bubbles inside at your exact knitting tempo.'
                : ru
                  ? 'Крючок СНАРУЖИ. Мила шепчет: «Там варенье. Оно варится само. Не смотрите на него, оно стесняется».'
                  : 'Hook latch bolted from the OUTSIDE. Mila giggles: "Jam boiling itself. Do not stare, it is shy."',
          specialActionLabel:
            state.campaignMode === 'mila_prequel'
              ? ru
                ? 'Помешать варенье'
                : 'Stir Plum Jam'
              : ru
                ? 'Прислушаться у двери'
                : 'Listen at Latch',
          specialActionId: state.campaignMode === 'mila_prequel' ? 'prepare_jam' : 'listen_jam',
        },
      ],
    };
  }

  if (id === 'pukhlya_house') {
    const pukhlyaPool =
      dread >= 0.6
        ? ru
          ? 'Не ходи в третий дом. Ты его не видел(а). Он тоже.'
          : 'Do not go into the third house. You did not see it. Neither did it.'
        : state.day === 10 && state.pukhlyaToothJar
          ? ru
            ? 'Зуб отдал(а) правильно. Он в банке спокойный. Пока вода не поднимется. Пока.'
            : 'Wise to hand over that tooth. It sleeps calmer in the jar. Until the water rises.'
          : ru
            ? 'Присядь. Чаю? Мёду! Чай без мёду это вода с привычкой.'
            : 'Sit down! Honeyed tea! Plain tea is only hot water with a habit.';

    return {
      id,
      title: ru ? 'Дом деда Пухли' : "Elder Pukhlya's Workshop",
      subtitle: ru ? 'Воск, медь, живое пламя 2200K' : 'Beeswax, copper, 2200K live candlelight',
      warmthKelvin: 2200,
      ambientHex: '#f0b86e',
      accentHex: '#b36b2c',
      visitCount: visits,
      isThirdVisitQuiet,
      exitOpen,
      hostName: ru ? 'Дед Пухля' : 'Elder Pukhlya',
      hostLine: isThirdVisitQuiet
        ? ru
          ? 'Пухля молча поправляет воск на верстаке. Ни звука о банках.'
          : 'Pukhlya trims a candlewick in quiet concentration.'
        : pukhlyaPool,
      items: [
        {
          id: 'honey_shelves',
          label: ru ? 'Полки с банками мёда' : 'Seasonal Honey Jars',
          stage,
          counterLabel: state.day >= 19 ? 'Гарр. 1' : '40',
          description:
            state.day >= 19
              ? ru
                ? 'Подписи за 40 лет подряд: «осень 1»... «весна 3». На пустой нижней полке появилась пустая закрученная банка «Гарр. 1». Пухля о ней молчит.'
                : 'Forty straight years labeled "autumn 1" to "spring 3". On the bottom shelf rests an empty sealed jar marked "Garr. 1". Pukhlya never mentions it.'
              : ru
                ? 'Сорок лет сборов без единого пропуска. Самая нижняя полка пока пустая и протёрта насухо.'
                : 'Forty consecutive seasons jarred without skipping one. Only the bottom shelf remains empty.',
        },
        {
          id: 'tooth_jar',
          label: ru ? 'Банка «пруд. вернул»' : 'Jar: "pond. returned"',
          stage,
          description: state.pukhlyaToothJar || state.unlockedArtifacts.includes('giant_tooth')
            ? ru
              ? 'Внутри мутная вода и твой улов из пруда. Мёда в банке нет. К вечеру уровень воды поднимается на 2 мм.'
              : 'Inside cloudy water rests the pond molar. No honey inside — and every dusk the waterline rises two millimeters.'
            : ru
              ? 'На полке стоит подготовленная пустая банка с бумажной наклейкой «пруд. вернул».'
              : 'An empty glass jar waits on the shelf already tagged "pond. returned".',
        },
        {
          id: 'beekeeper_suit',
          label: ru ? 'Костюм пчеловода' : 'Hanging Beekeeper Suit',
          stage,
          description:
            state.day >= 17
              ? ru
                ? 'Внутри шляпы тепло — как будто из неё только что вылезли. Пухля машет рукой: «Это пчёлы греют. Они добрые».'
                : 'Inside the hat lining it feels warm — as if someone just stepped out of it. "Only bees keeping it cozy," Pukhlya insists.'
              : ru
                ? 'Запах прополиса и льняной сетки, аккуратно повешенной у двери.'
                : 'Heavy canvas veil smelling of propolis and woodsmoke.',
        },
        {
          id: 'pukhlya_candles',
          label: ru ? 'Свечи на верстаке' : 'Workbench Candles',
          stage,
          counterLabel:
            state.campaignMode === 'mila_prequel'
              ? `${state.milaCandlesPrepared ?? 0} / 3`
              : state.campaignMode === 'winter_frost' || state.day >= 22
                ? `${state.livingWarmth ?? 80}%`
                : undefined,
          description:
            state.campaignMode === 'mila_prequel'
              ? ru
                ? 'Свечи из чистого пчелиного воска. Окуни ещё одну свечу — их пламя всегда наклоняется в сторону дома тётушки Ро.'
                : 'Pure beeswax candles cast by hand. Dip another wick—their flames lean gently toward Aunt Ro’s empty porch.'
              : ru
                ? 'Все свечи оплавлены в одну сторону — строго в сторону фермы тётушки Ро. В погребе свечи текут в обратную.'
                : 'Every wax drip leans toward Aunt Ro’s farmhouse — the exact opposite angle of the candles down in the cellar.',
          specialActionLabel:
            state.campaignMode === 'mila_prequel' && (state.milaCandlesPrepared ?? 0) < 3
              ? ru
                ? 'Отлить свечу (+1)'
                : 'Dip Candle (+1)'
              : state.campaignMode === 'winter_frost' || state.day >= 22
                ? ru
                  ? 'Зажечь уголёк у свечей'
                  : 'Light Carrying Ember'
                : undefined,
          specialActionId:
            state.campaignMode === 'mila_prequel' && (state.milaCandlesPrepared ?? 0) < 3
              ? 'bless_candle'
              : state.campaignMode === 'winter_frost' || state.day >= 22
                ? 'kindle_ember'
                : undefined,
        },
        {
          id: 'hive_window',
          label: ru ? 'Окошко в улей' : 'Built-in Hive Window',
          stage,
          counterLabel: arith.hiveLetter ?? undefined,
          description:
            state.day >= 16
              ? ru
                ? 'Соты вычищены до блеска, и пчёлы снова выводят первую дорожку заново. Каждый раз заново.'
                : 'The comb has been scraped clean, and the bees start tracing the first stroke all over again.'
              : state.day >= 8
                ? ru
                  ? `Пчёлы ходят строем по сотам, складывая буквы: сейчас читается «${arith.hiveLetter}». На четыре дня — целое имя.`
                  : `Workers march along the wax comb tracing letters in sequence: "${arith.hiveLetter}". Over four days they spell out a name.`
                : ru
                  ? 'Тёплое смотровое стекло в стене: за ним спокойно гудит улей.'
                  : 'Warm glass pane set into timber where golden bees tend neat geometric comb.',
        },
      ],
    };
  }

  if (id === 'cellar') {
    return {
      id,
      title: ru ? 'Погреб' : 'The Cellar',
      subtitle:
        state.day >= 14
          ? ru
            ? 'Тёплый свет изнутри · Спицы 1 уд/сек'
            : 'Warm cellar glow · Steady 1 beat/sec needles'
          : ru
            ? 'Земляная тишина · Открыт всегда'
            : 'Earthen quiet · Never locked',
      warmthKelvin: 2400,
      ambientHex: '#e6a564',
      accentHex: '#b8632a',
      visitCount: visits,
      isThirdVisitQuiet,
      exitOpen,
      exitLockReason: !exitOpen
        ? ru
          ? 'Дверь погреба впервые закрыта снаружи. За ней радостно и быстро стучат спицы.'
          : 'For the first time the cellar hatch shuts tight. Behind it, knitting needles click fast and bright.'
        : undefined,
      dailyAtmosphereNote:
        state.ending === 'sweater'
          ? ru
            ? 'Финал B: спицы больше не соблюдают метроном — они спешат радостно, словно закончили всё вовремя.'
            : 'Ending B: the needles break away from their steady 1/sec beat — clicking faster and joyfully.'
          : state.day >= 16
            ? ru
              ? 'Все банки на стеллажах повёрнуты этикетками ровно к двери: «чтобы читать было удобно, когда зайдёшь».'
              : 'Every jar along both shelves now faces label-out toward the stairs: "so it is easier to read when you come down."'
            : state.day >= 14
              ? ru
                ? 'Из глубины льётся тёплый янтарный свет. Ровные спицы звучат как самый спокойный метроном в мире.'
                : 'Warm amber light rises from within. Steady needles tick once per second — the calmest room on the farm.'
              : ru
                ? 'Дверь не была заперта. Пахнет сухими яблоками и прогретым воском. Свечи оплавлены к выходу.'
                : 'Never locked. Smells of dried apples and warm wax; every candle drips outward toward the stairs.',
      items: [
        {
          id: 'cellar_shelves',
          label: ru ? 'Стеллажи с заготовками и носками' : 'Preserve & Sock Shelves',
          stage,
          counterLabel: state.day >= 18 ? `${arith.socksPairsCount}` : undefined,
          description:
            state.day >= 18
              ? ru
                ? `На последней полке лежат 21 пара вязаных носков с бирками «сезон 1»... «сезон 21» — связаны наперёд на всё расписание.`
                : `Along the bottom rack sit 21 pairs of wool socks tagged "season 1" through "season 21" — knitted ahead for every turn.`
              : ru
                ? 'Два ряда солений и варенья с аккуратными бирками тётушки Ро.'
                : 'Two neat timber rows of preserves labeled by season in Aunt Ro’s script.',
        },
        {
          id: 'cellar_table',
          label: ru ? 'Стол в глубине' : 'Deep Cellar Table',
          stage,
          counterLabel: state.day >= 20 ? '2' : '1',
          description:
            state.day >= 20
              ? ru
                ? 'На столе теперь второй чай. Налитый, горячий, и два блюдца с тем же ободком глазури.'
                : 'A second mug waits steaming on the table today. Two matching saucers ring the saucer glaze.'
              : ru
                ? 'Недопитый чай остывает ровно с той скоростью, с какой ты пьёшь вечерний чай. Ободок блюдца совпадает с твоим до миллиметра.'
                : 'Half-drunk tea cools at the exact speed you sip your evening mug. Its saucer ring matches your cup’s glaze edge.',
        },
        {
          id: 'cellar_chair',
          label: ru ? 'Тёплый стул' : 'Warm Chair',
          stage,
          description:
            state.day >= 16
              ? ru
                ? '«тёплый. только что вставали». Можно сесть — сидится уютно, и видно на миг, как наверху приоткрывается кладовая.'
                : '"warm. someone just stood up." Sitting here feels calm; for a frame you glimpse the upstairs pantry crack open.'
              : ru
                ? '«тёплый. только что вставали». Рядом лежат спицы и свежий клубок.'
                : '"warm. someone just stood up." Knitting needles rest beside a neatly wound ball of wool.',
          specialActionLabel: state.day >= 16 ? (ru ? 'Присесть на стул' : 'Sit in Chair') : undefined,
          specialActionId: state.day >= 16 ? 'sit_chair' : undefined,
        },
      ],
    };
  }

  if (id === 'greenhouse') {
    return {
      id,
      title: ru ? 'Теплица' : 'Greenhouse',
      subtitle: ru ? 'Рассеянный тёплый свет · Ноль глаз' : 'Soft diffuse light · Zero eyes ever',
      warmthKelvin: 2800,
      ambientHex: '#d9ebd2',
      accentHex: '#6d9c76',
      visitCount: visits,
      isThirdVisitQuiet,
      exitOpen,
      dailyAtmosphereNote:
        state.day >= 15
          ? ru
            ? 'Единственное чистое место без единого глаза. В письме Ро дописано: «остальное добавили после меня».'
            : 'The one clean zone where eyes keep their distance. Ro’s night letter continues: "the rest was added after me."'
          : ru
            ? 'Растения тянутся только когда ты стоишь к ним спиной. Глаз здесь нет — только тихий рост.'
            : 'Seedlings only surge when your back is turned. Zero eyes ever enter here — only quiet growth.',
      items: [
        {
          id: 'rain_barrel',
          label: ru ? 'Дождевая бочка' : 'Rain Barrel',
          stage,
          counterLabel: '+15%',
          description:
            state.day >= 15
              ? ru
                ? 'Уровень воды на 15% выше, чем наливали. Вода тёплая. «дождь сегодня был тёплый. Дождя не было».'
                : 'Water sits 15% higher than poured and feels warm inside: "the rain today was warm. There was no rain."'
              : ru
                ? 'Воды в бочке примерно на 15% больше, чем было вчера вечером.'
                : 'The water level stands roughly 15% fuller than you left it last evening.',
        },
        {
          id: 'watering_chart',
          label: ru ? 'Таблица полива Ро' : "Ro's Watering Chart",
          stage,
          counterLabel: ru ? 'День 21' : 'Day 21',
          description: ru
            ? 'Колонки «утро / вечер» расписаны ровным почерком до Дня 21 будущего года. В клетке Дня 21 вместо «полив» написано «встреча».'
            : 'Morning and evening columns are filled neatly through Day 21 next year. Inside the Day 21 square it reads "meeting" instead of watering.',
        },
        {
          id: 'pink_seedlings',
          label: ru ? 'Розовая рассада' : 'Pink Seedlings',
          stage,
          description:
            state.day >= 19
              ? ru
                ? 'Три грядки и медная лейка Ро. Пряди рассады стоят идеально вертикально, «по струне», не реагируя ни на какой ветер.'
                : 'Three warm beds and Ro’s copper can. Every pink stem stands plumb-straight like taut string, ignoring the wind.'
              : ru
                ? 'Три тёплые грядки с нежно-розовой рассадой. Стоит отвернуться — стебли тянутся к стеклу.'
                : 'Three tidy beds of pastel pink shoots. The moment you turn your back, they stretch silently.',
        },
        ...(state.campaignMode === 'winter_frost' || state.day >= 22
          ? [
              {
                id: 'greenhouse_stove',
                label: ru ? 'Печурка теплицы' : 'Greenhouse Steam Stove',
                stage: 'late' as const,
                counterLabel: `${state.livingWarmth ?? 80}%`,
                description: ru
                  ? 'Медная печь под стеклом собирает зимнее тепло без единого глаза вокруг. Можно набрать живой уголь в фонарь.'
                  : 'Copper stove beneath glass preserves living warmth with zero eyes around. Kindle an ember for your lantern.',
                specialActionLabel: ru ? 'Набрать живой огонь' : 'Kindle Greenhouse Ember',
                specialActionId: 'kindle_ember' as InteriorSpecialActionId,
              },
            ]
          : []),
      ],
    };
  }

  if (id === 'coop_interior') {
    return {
      id,
      title: ru ? 'Курятник (внутри)' : 'Chicken Coop (Interior)',
      subtitle: ru ? 'Солома, тёплая медь 2600K' : 'Straw, timber, 2600K copper lamp',
      warmthKelvin: 2600,
      ambientHex: '#f5cfa0',
      accentHex: '#b37a3b',
      visitCount: visits,
      isThirdVisitQuiet,
      exitOpen,
      items: [
        {
          id: 'nests',
          label: ru ? 'Пять гнёзд' : 'Five Nests',
          stage,
          counterLabel: `${arith.eggsMarkedCount} / 21`,
          description: ru
            ? `Пять гнёзд с тёплыми яйцами. Каждый день помечено одно яйцо царапинкой-счётом: сегодня их ${arith.eggsMarkedCount} из 21. Мила и Пухля говорят «так надо».`
            : `Five warm straw nests. One egg per day carries a scratched tally mark: ${arith.eggsMarkedCount} of 21 so far. Both neighbors say "that is how it must be."`,
        },
        {
          id: 'perch_sixth',
          label: ru ? 'Насест шестой (короткий)' : 'Sixth Perch (Short)',
          stage,
          counterLabel: `${arith.perchesCount}`,
          description: ru
            ? 'Из семи насестов шестой короче остальных и заметно стёрт годами — хотя шестая курица ни разу на него не садилась.'
            : 'Of the seven perches, the sixth is carved shorter and worn smooth with age — yet the sixth hen never once sits upon it.',
        },
        {
          id: 'perch_seventh',
          label: ru ? 'Седьмой насест и царапины' : 'Seventh Perch & Wall',
          stage,
          counterLabel: state.day >= 7 ? `${arith.coopWallScratches}` : undefined,
          description:
            state.day >= 7
              ? ru
                ? `Насест у стены был абсолютно чистым до Дня 7. Теперь седьмая сидит здесь и смотрит на ${arith.coopWallScratches} царапин на уровне её глаз (+1 каждый вечер).`
                : `Spotless and unused until Day 7. Now the seventh hen faces the timber wall counting ${arith.coopWallScratches} eye-level scratches (+1 each dusk).`
              : ru
                ? 'Седьмой насест у самой стены пуст и абсолютно чист, будто им никогда не пользовались.'
                : 'The seventh perch along the door wall looks untouched, without wear or dust.',
        },
        {
          id: 'feeder_trough',
          label: ru ? 'Кормушка у лаза' : 'Feed Trough',
          stage,
          description:
            state.day >= 12
              ? ru
                ? 'Под боковым светом лампы в ровном зерне кормушки отчётливо виден отпечаток твоей ладони. Никто из соседей об этом не упоминает.'
                : 'Caught at a low angle beneath the copper lamp, a clear imprint of your own palm rests pressed into the grain.'
              : ru
                ? 'Полная деревянная кормушка и аккуратный лаз в уличный вольер.'
                : 'Timber feed trough beside the low coop door leading to the pasture.',
        },
      ],
    };
  }

  if (id === 'post_office') {
    const collected = state.postOfficeLetters ?? [];
    const archiveSpecs: Array<{
      id: string;
      labelRu: string;
      labelEn: string;
      descRu: string;
      descEn: string;
      isFinaleTrigger?: boolean;
    }> = [
      {
        id: 'timetable_1994',
        labelRu: 'Расписание автобусов 1994 г.',
        labelEn: '1994 Bus Timetable',
        descRu:
          'Выцветший график рейсов 08:00, 12:00 и 17:00. Обратные графы заклеены рукой тётушки Ро — чтобы приезжающие не уезжали пустыми.',
        descEn:
          'Faded timetable listing 08:00, 12:00, and 17:00 arrivals. All return columns are pasted over in Aunt Ro’s neat cursive.',
      },
      {
        id: 'ro_first_skein',
        labelRu: 'Первая тетрадь Ро',
        labelEn: "Ro's Apprentice Ledger",
        descRu:
          'Шерстяная бирка вложена в гроссбух: 21 ряд убаюкивает беспокойную землю долины перед глубокой осенью.',
        descEn:
          'Ledger stamped with a wool swatch: 21 stitched rows soothe the valley soil each autumn so winter does not crack it open.',
      },
      {
        id: 'third_house_deed',
        labelRu: 'Купчая Третьего дома',
        labelEn: 'Third House Deed',
        descRu:
          'Межевой чертёж с пустым именем владельца. «Когда гость уезжает до ужина, пустой стол поднимается на краю поля сам».',
        descEn:
          'Unassigned survey parchment: "Whenever a guest rides away before supper, a second warm room stands waiting in the clover."',
      },
      {
        id: 'eye_origin',
        labelRu: 'Папка «Борозда»',
        labelEn: 'Archive File: Furrow',
        descRu:
          'Старые свидетельства мелиораторов: под почвой спит не чудовище, а корень памяти, который боится тишины и учится узнавать имена.',
        descEn:
          'Survey notes from forty years back: nothing cruel sleeps under the meadow—only an old memory-root that dreads silent winters.',
      },
      {
        id: 'return_ticket',
        labelRu: 'Обратный билет без штемпеля',
        labelEn: 'Unstamped Return Ticket',
        descRu:
          'Розовый картонный билет у стойки сортировки. На обороте две дороги: вернуться за Милой и Пухлей — или закрыть маршрут 1994 года.',
        descEn:
          'Clean pastel stub resting beside the rosewax stamp. Two routes lie open: go back for Mila and Pukhlya, or close the 1994 timetable forever.',
        isFinaleTrigger: true,
      },
    ];

    const readyFinale = canTriggerAct2Finale(state);
    return {
      id,
      title: ru ? 'Почтовое отделение «Нижние Пасеки»' : 'Lower Apiaries Post Office',
      subtitle: ru ? 'Сургуч, ячейки писем, 2500K' : 'Rosewax stamps, letter pigeonholes, 2500K',
      warmthKelvin: 2500,
      ambientHex: '#efd09e',
      accentHex: '#b37442',
      visitCount: visits,
      isThirdVisitQuiet,
      exitOpen: true,
      dailyAtmosphereNote:
        readyFinale
          ? ru
            ? `Архив собран (${collected.length}/5). Можно принять решение на билете у стойки.`
            : `Archive assembled (${collected.length}/5). Examine the Return Ticket to make your final choice.`
          : ru
            ? `Заброшенный полустанок. Собери архивные письма (${collected.length}/5), чтобы понять, кто нарисовал маршрут 17:00.`
            : `Buried valley post office. Gather archive clues (${collected.length}/5) to uncover why the 17:00 bus never returns.`,
      items: archiveSpecs.map((spec) => {
        const isDone = collected.includes(spec.id);
        return {
          id: spec.id,
          label: ru ? spec.labelRu : spec.labelEn,
          stage: 'late',
          counterLabel: isDone ? (ru ? 'изучено' : 'read') : undefined,
          description: ru ? spec.descRu : spec.descEn,
          specialActionLabel:
            spec.isFinaleTrigger && readyFinale
              ? ru
                ? 'Решить судьбу рейса 17:00'
                : 'Decide Route 17:00'
              : !isDone
                ? ru
                  ? 'Записать в дневник'
                  : 'Record Clue'
                : undefined,
          specialActionId:
            spec.isFinaleTrigger && readyFinale
              ? 'act2_finale'
              : !isDone
                ? 'collect_archive'
                : undefined,
        };
      }),
    };
  }

  if (id === 'root_gallery') {
    const visions = state.rootGalleryVisions ?? [];
    const canSolstice = canCompleteWinterSolstice(state);
    const rootSpecs: Array<{
      id: string;
      labelRu: string;
      labelEn: string;
      descRu: string;
      descEn: string;
      isSolstice?: boolean;
    }> = [
      {
        id: 'root_comb',
        labelRu: 'Свод зимних сот',
        labelEn: 'Subterranean Root Comb',
        descRu:
          'Арки под замёрзшим прудом сплетены из корней клевера и тёплой золотой шерсти, удерживающей мороз снаружи.',
        descEn:
          'Arches beneath the pond ice braid meadow clover roots together with warm wool strands to shelter winter bees.',
      },
      {
        id: 'seven_feathers_nest',
        labelRu: 'Гнездо Седьмой курицы',
        labelEn: 'Seventh Feather Roost',
        descRu:
          'Шесть белых перьев из соломы лежат рядом с седьмым — тяжёлым, вязаным из старого зимнего шарфа тётушки Ро.',
        descEn:
          'Six white straw plumes rest beside a seventh heavier feather spun cleanly out of Aunt Ro’s old wool winter scarf.',
      },
      {
        id: 'warm_seed_heart',
        labelRu: 'Живая сердцевина луга',
        labelEn: 'Warm Seed Core',
        descRu:
          'Светящийся янтарный корень бьётся ровно раз в секунду — именно он грел погреб и грядки всю осень.',
        descEn:
          'Glowing amber root beating once per second—the calm pulse that warmed both cellar stairs and garden soil all autumn.',
      },
      {
        id: 'solstice_lantern',
        labelRu: 'Фонарь солнцестояния',
        labelEn: 'Solstice Lantern',
        descRu:
          'Кованый фонарь в самом центре зала. Когда соберёшь три видения или дойдёшь до Дня 28, зажги его, чтобы привести тихую весну.',
        descEn:
          'Forged brass lantern standing beneath the roots. Light it after three visions or on Day 28 to welcome quiet thaw.',
        isSolstice: true,
      },
    ];

    return {
      id,
      title: ru ? 'Подземная галерея корней' : 'Underground Root Gallery',
      subtitle: ru ? 'Янтарные корни под прудом, 2350K' : 'Warm amber arches beneath the pond, 2350K',
      warmthKelvin: 2350,
      ambientHex: '#f2c484',
      accentHex: '#c97e3b',
      visitCount: visits,
      isThirdVisitQuiet,
      exitOpen: true,
      dailyAtmosphereNote:
        canSolstice
          ? ru
            ? `Откровений: ${visions.length}/4. Фонарь солнцестояния готов зажечься.`
            : `Visions uncovered: ${visions.length}/4. The Solstice Lantern is ready to ignite.`
          : ru
            ? `Ты в глубине под прудом (${visions.length}/4). Осмотри своды корней, чтобы узнать начало Семи кур.`
            : `Deep beneath the frozen pond (${visions.length}/4). Inspect the root visions to trace the Seven Hens’ origin.`,
      items: rootSpecs.map((spec) => {
        const seen = visions.includes(spec.id);
        return {
          id: spec.id,
          label: ru ? spec.labelRu : spec.labelEn,
          stage: 'late',
          counterLabel: seen ? (ru ? 'открыто' : 'seen') : undefined,
          description: ru ? spec.descRu : spec.descEn,
          specialActionLabel:
            spec.isSolstice && canSolstice
              ? ru
                ? 'Зажечь фонарь солнцестояния'
                : 'Light Solstice Lantern'
              : !seen
                ? ru
                  ? 'Отогреть корни'
                  : 'Warm & Inspect'
                : undefined,
          specialActionId:
            spec.isSolstice && canSolstice
              ? 'solstice_ritual'
              : !seen
                ? 'uncover_vision'
                : undefined,
        };
      }),
    };
  }

  // id === 'barn'
  return {
    id: 'barn',
    title: ru ? 'Сарай (мастерская)' : 'The Barn (Workshop)',
    subtitle: ru ? 'Дерево, патина, окно на закат' : 'Timber, rust patina, sunset window',
    warmthKelvin: 2500,
    ambientHex: '#f0be82',
    accentHex: '#9c6238',
    visitCount: visits,
    isThirdVisitQuiet,
    exitOpen,
    items: [
      {
        id: 'tool_wall',
        label: ru ? 'Силуэты инструментов' : 'Tool Silhouettes',
        stage,
        description:
          state.day >= 11
            ? ru
              ? 'Каждый инструмент висит в своём контуре на стене — кроме напильника. С Дня 11 напильник блестит на верстаке «свежим после работы», хотя работы не было.'
              : 'Every tool fits its painted wall outline except the rasp. Since Day 11 the rasp gleams fresh on the workbench as if newly used.'
            : ru
              ? 'Все инструменты аккуратно развешаны по нарисованным силуэтам на стене, и лишь место напильника пустое.'
              : 'All tools hang cleanly inside chalked wall outlines, except one empty outline shaped for a rasp.',
      },
      {
        id: 'bicycle',
        label: ru ? 'Велосипед Ро' : "Aunt Ro's Bicycle",
        stage,
        description:
          state.day >= 18
            ? ru
              ? 'Трёхлетняя пыль лежит ТОЛЬКО на раме. Седло и руль протёрты до блеска, шины туго накачаны: «готова к поездке». Под верстаком свежая стружка.'
              : 'Three years of dust coat ONLY the frame. Saddle and grips are wiped clean, tires pumped firm: "ready to ride." Fresh shavings curl beneath the bench.'
            : ru
              ? 'Трёхлетняя пыль покрывает раму, но седло и руль чистые, а шины накачаны как перед выездом.'
              : 'Dust settles across the frame alone, while saddle and handlebars stay clean and tires are freshly pumped.',
      },
      {
        id: 'nails_shelf',
        label: ru ? 'Полка с гвоздями' : 'Sorted Nail Shelf',
        stage,
        counterLabel: state.day >= 17 ? `${arith.bigNailsCount}` : undefined,
        description:
          state.day >= 17
            ? ru
              ? `Гвозди разложены по размерам от мелких к крупным. Добавился новый ряд самых длинных — ровно ${arith.bigNailsCount} штуки, «для чего-то длинного».`
              : `Nails sorted strictly small to large. A new row of extra-long spikes sits beside them — ${arith.bigNailsCount} of them, "for something long."`
            : ru
              ? 'Железные гвозди рассортированы по размерам от маленьких к большим.'
              : 'Iron nails arranged in tidy rows from shortest tacks to framing spikes.',
      },
    ],
  };
}

export function inspectInteriorItem(
  state: GameSimulationState,
  interiorId: InteriorId,
  itemId: string,
  lang: LanguageCode,
  actionOverride?: InteriorSpecialActionId
): {
  next: GameSimulationState;
  feedbackText: string;
  fxTag?: InteriorItemSpec['fxTag'];
} {
  const ru = isRussianFamily(lang);

  // Expansion interactive room actions
  if (actionOverride === 'arrange_cups') {
    const next = arrangeMilaTeacups(state, ru);
    return {
      next,
      feedbackText: ru
        ? `На полке теперь ${next.milaTeacupsArranged ?? 0}/25 фарфоровых чашек.`
        : `${next.milaTeacupsArranged ?? 0}/25 lace teacups aligned on the parlor shelf.`,
    };
  }
  if (actionOverride === 'mend_mask') {
    const next = mendMilaMaskKintsugi(state, ru);
    return {
      next,
      feedbackText: ru
        ? `Золотой шов кинцуги на маске: ${next.milaMaskSeams ?? 0}/3.`
        : `Golden kintsugi seam cured on the mask: ${next.milaMaskSeams ?? 0}/3.`,
    };
  }
  if (actionOverride === 'prepare_jam') {
    const next = prepareMilaPlumJam(state, ru);
    return {
      next,
      feedbackText: ru
        ? `Сливовое варенье перемешано (#${next.milaPlumJamCount ?? 1}), крючок накинут снаружи.`
        : `Plum jam stirred cleanly (#${next.milaPlumJamCount ?? 1}), outside latch secured.`,
    };
  }
  if (actionOverride === 'bless_candle') {
    const next = blessPukhlyaCandle(state, ru);
    return {
      next,
      feedbackText: ru
        ? `Отлита восковая свеча: ${next.milaCandlesPrepared ?? 0}/3.`
        : `Beeswax tallow candle finished: ${next.milaCandlesPrepared ?? 0}/3.`,
    };
  }
  if (actionOverride === 'collect_archive') {
    const res = inspectPostOfficeArchive(state, itemId, ru);
    return {
      next: res.next,
      feedbackText: res.newlyFound
        ? ru
          ? `Архивная запись сохранена (${(res.next.postOfficeLetters ?? []).length}/5).`
          : `Archive file logged (${(res.next.postOfficeLetters ?? []).length}/5).`
        : ru
          ? 'Эта папка уже записана в дневник.'
          : 'Already recorded in your diary.',
    };
  }
  if (actionOverride === 'kindle_ember') {
    const src =
      interiorId === 'greenhouse'
        ? 'greenhouse'
        : interiorId === 'pukhlya_house'
          ? 'pukhlya_house'
          : 'hero_house';
    const next = kindleEmberAtSource(state, src, ru);
    return {
      next,
      feedbackText: ru
        ? `Живое тепло фонаря: ${next.livingWarmth ?? 80}%. Неси огонёк к пруду или соседям!`
        : `Lantern ember aglow · Living Warmth ${next.livingWarmth ?? 80}%. Carry it to the pond or neighbors!`,
    };
  }
  if (actionOverride === 'uncover_vision') {
    const res = uncoverRootGalleryVision(state, itemId, ru);
    return {
      next: res.next,
      feedbackText: res.newlyFound
        ? ru
          ? `Откровение корней открыто (${(res.next.rootGalleryVisions ?? []).length}/4). Живое тепло +10%.`
          : `Root Gallery vision uncovered (${(res.next.rootGalleryVisions ?? []).length}/4). Living Warmth +10%.`
        : ru
          ? 'Свод уже согрет и изучен.'
          : 'Already warmed and studied.',
    };
  }

  const key = `${interiorId}:${itemId}:${getStage(state.day)}:${actionOverride ?? 'view'}`;
  const inspected = [...(state.inspectedInteriorItems ?? [])];
  const diary: DiaryEntry[] = [...state.diary];

  const pushUniqueDiary = (milestoneKey: string, textRu: string, textEn: string, uncanny = true) => {
    if (!inspected.includes(milestoneKey)) {
      inspected.push(milestoneKey);
      diary.push({ day: state.day, text: ru ? textRu : textEn, uncanny });
    }
  };

  let warmth = state.warmth;
  let fxTag: InteriorItemSpec['fxTag'];
  let feedbackText = '';

  if (interiorId === 'hero_house') {
    if (itemId === 'calendar' && state.day >= 19) {
      pushUniqueDiary('hero_cal_d19', 'прибралась', 'tidied up.', false);
    } else if (itemId === 'pantry_door' && state.day >= 19) {
      pushUniqueDiary(
        'hero_pantry_d19',
        'прибрано. никто не заходил. хорошо, что прибрано',
        'tidied up. no one came in. good that it is tidy.'
      );
    } else if (itemId === 'armchair' && actionOverride === 'sit_chair' && state.day < 16) {
      fxTag = 'armchair_eject';
      feedbackText = ru
        ? 'Мягкое, но садиться неудобно — встаёшь сам через два кадра.'
        : 'Soft wool cushion, yet sitting feels wrong — you stand right back up.';
    } else if (itemId === 'armchair' && actionOverride === 'play_ribbon' && state.day >= 16) {
      warmth += 1;
      feedbackText = ru
        ? 'Ты поправил шёлковую ленту на свёртке. Под рукой она удивительно тёплая.'
        : 'You smooth the silk ribbon on the parcel. It stays strangely warm beneath your fingers.';
    } else if (itemId === 'kitchen_window' && actionOverride === 'count_hens') {
      const arith = getInteriorArithmetic(state);
      feedbackText = ru
        ? `Пересчёт через стекло: видно ${arith.windowHensReflected} (во дворе ${arith.actualHensCount}).`
        : `Counted through the pane: ${arith.windowHensReflected} reflected (${arith.actualHensCount} outside).`;
    }
  } else if (interiorId === 'pukhlya_house') {
    if (itemId === 'honey_shelves' && state.day >= 19) {
      pushUniqueDiary('pukhlya_garr_d19', 'нарезал(а) мёду впрок', 'cut honey ahead for winter.');
    } else if (itemId === 'hive_window' && state.day >= 16) {
      pushUniqueDiary('pukhlya_bees_d16', 'пчёлы трудятся', 'the bees keep working.', false);
    }
  } else if (interiorId === 'cellar') {
    if (itemId === 'cellar_shelves' && state.day >= 18) {
      pushUniqueDiary('cellar_socks_d18', 'бабушка вязала впрок', 'grandmother knitted ahead.');
    } else if (itemId === 'cellar_chair' && actionOverride === 'sit_chair' && state.day >= 16) {
      fxTag = 'pantry_glimpse';
      warmth += 1;
      pushUniqueDiary('cellar_sit_d16', 'проветривают', 'airing the rooms out.');
      feedbackText = ru
        ? 'На миг видно, как наверху в прихожей приоткрывается дверь кладовой.'
        : 'For one frame you glimpse the upstairs pantry door drifting open a crack.';
    }
  } else if (interiorId === 'greenhouse') {
    if (itemId === 'pink_seedlings' && state.day >= 19) {
      pushUniqueDiary('greenhouse_tall_d19', 'вытянулись. молодцы', 'stretched tall. good work.');
    }
  } else if (interiorId === 'coop_interior') {
    if (itemId === 'perch_seventh' && state.day >= 7) {
      pushUniqueDiary('coop_tally_d7', 'обои обновляют', 'updating the wallpaper markings.');
    }
  } else if (interiorId === 'barn') {
    if (itemId === 'bicycle' && state.day >= 18) {
      pushUniqueDiary(
        'barn_bike_d18',
        'в сарае работали ночью. стружка свежая. молодцы',
        'someone worked in the barn overnight. fresh wood shavings.'
      );
    } else if (itemId === 'nails_shelf' && state.day >= 17) {
      pushUniqueDiary('barn_nails_d17', 'купили с запасом', 'bought plenty to spare.');
    }
  } else if (interiorId === 'mila_house' && itemId === 'basement_door' && actionOverride === 'listen_jam') {
    feedbackText = ru
      ? 'Из-за закрытого снаружи крючка слышно тихое бульканье — ровно в ритм твоим рядам спицами.'
      : 'Behind the outer latch, soft bubbling keeps exact time with your knitting rows.';
  }

  if (!inspected.includes(key)) {
    inspected.push(key);
  }

  let nextState: GameSimulationState = {
    ...state,
    warmth,
    inspectedInteriorItems: inspected,
    diary,
  };

  // Expansion 2 hook: inspecting cellar shelves or barn tool silhouettes on main Day 15+ uncovers unraveling threads
  if (
    state.campaignMode === 'main' &&
    state.day >= 15 &&
    ((interiorId === 'cellar' && itemId === 'cellar_shelves') ||
      (interiorId === 'barn' && itemId === 'tool_wall'))
  ) {
    const clueRes = collectUnravelClue(nextState, interiorId, ru);
    if (clueRes.newlyFound) {
      nextState = clueRes.next;
      feedbackText = ru
        ? 'Найдена нить распускания! Загляни в дневник и к западному колодцу.'
        : 'Recovered an unraveling thread clue! Check your diary and the Old Well.';
    }
  }

  if (!feedbackText) {
    const data = getInteriorSceneData(nextState, interiorId, lang);
    const match = data.items.find((i) => i.id === itemId);
    feedbackText = match?.description ?? '';
    fxTag = fxTag ?? match?.fxTag;
  }

  return {
    next: nextState,
    feedbackText,
    fxTag,
  };
}
