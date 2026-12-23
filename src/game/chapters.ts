import { ActiveDialogue, LanguageCode } from './types';
import pukhlyaDialogues from './pukhlyaDialogues.json';

export interface DayScript {
  day: number;
  titleEn: string;
  titleRu: string;
  morningLetterEn?: string;
  morningLetterRu?: string;
  milaLineEn: string;
  milaLineRu: string;
  pukhlyaLineEn: string;
  pukhlyaLineRu: string;
  uncannyNoteEn: string;
  uncannyNoteRu: string;
  whisperWord?: string;
}

export const DAY_SCRIPTS: Record<number, DayScript> = {
  1: {
    day: 1,
    titleEn: 'Arrival in Quiet Meadow',
    titleRu: 'Приезд в Тихую Поляну',
    morningLetterEn: 'Garr, dear. Feed the hens. Do not forget the seventh.',
    morningLetterRu: 'Гарр, милый. Покорми куриц. Не забудь седьмую.',
    milaLineEn:
      'You arrived! The farm is yours while Aunt Ro is away. She is away. She is away I no longer walk there alone.',
    milaLineRu:
      'Ты приехал! Ферма твоя, пока тётушка в отъезде. Она в отъезде. Она в отъезде уже не хожу туда одна.',
    pukhlyaLineEn:
      'Newcomer! Elder Pukhlya, beekeeper. Water in the morning, watch before dusk—and water sincerely, they feel it with their proboscis.',
    pukhlyaLineRu:
      'Новенький! Дед Пухля, пчеловод. Поливай утром, смотри под вечер — поливай искренне, они это чувствуют хоботком.',
    uncannyNoteEn: 'In window outside five cluck. Inside the coop, seven sleep.',
    uncannyNoteRu: 'В окно кудахтают пять. В курятнике спят семь.',
  },
  2: {
    day: 2,
    titleEn: 'After the Rain',
    titleRu: 'После дождя',
    morningLetterEn: 'A postcard from Ro: a tiny cottage and one sun. The cottage casts one shadow, stretched far off the page.',
    morningLetterRu: 'Карточка от Ро: домик, солнце. У домика одна тень. Очень длинная, из кадра.',
    milaLineEn: 'Good morning! Did you hear the porch creak at night? That is the old house talking with its branches. Not the porch. The house.',
    milaLineRu: 'Доброе утро! Ты слышал, как ночью скрипело крыльцо? Это старый дом разговаривает ветками. Не крыльцо. Дом.',
    pukhlyaLineEn: 'Morning! The bees woke before you. Always first—except for the one who never sleeps.',
    pukhlyaLineRu: 'Утро доброе! Пчёлы проснулись раньше тебя. Всегда встают раньше всех — кроме того, кто не спит.',
    uncannyNoteEn: 'Cloudy, yet dry. Checked the watering can: full since evening, full since evening, strange since evening.',
    uncannyNoteRu: 'Пасмурно, но сухо. Проверил лейку: полная с вечера, полная с вечера, странно с вечера.',
  },
  3: {
    day: 3,
    titleEn: 'A Ribbon on the Bed',
    titleRu: 'Бантик на грядке',
    morningLetterEn: 'Do not go to the greenhouse at night. Inside the greenhouse at night it is simply dark.',
    morningLetterRu: 'Не ходи в теплицу в ночь. В теплице ночью просто темно.',
    milaLineEn: 'Good morning! Did you sleep well? The hens slept well. Up early today, watching early.',
    milaLineRu: 'Доброе утро! Хорошо спал? Куры хорошо спали. Они сегодня рано вставать, рано смотреть.',
    pukhlyaLineEn: 'The bees went quiet today. Either frost... or an audience. Usually an audience.',
    pukhlyaLineRu: 'Пчёлы сегодня притихли. Значит, ЛИБО похолодало, ЛИБО зритель. Обычно зритель.',
    uncannyNoteEn: 'Something blinked in the wet furrow. Diary entry: "landslide" — finer print underneath: "thank you for not looking back."',
    uncannyNoteRu: 'В мокрой борозде что-то моргнуло. Дневник пишет: «оползень» — а мельче снизу: «спасибо, что не смотрел в ответ».',
    whisperWord: '...милый',
  },
  4: {
    day: 4,
    titleEn: 'Soft Sky',
    titleRu: 'Мягкое небо',
    milaLineEn: "Good morning! You didn't get up last night, did you? Just a speck of dust wiped off a single stair.",
    milaLineRu: 'Доброе утро! Ночью ты не вставал? Просто на лестнице пыль на подступенке одна стёрлась.',
    pukhlyaLineEn: 'Morning! Hens are grazing near the woods today. I did not chase them out—they walk wherever it can be seen.',
    pukhlyaLineRu: 'Утро! Куры сегодня пасутся у леса. Я не выгонял. Они сами идут, куда видно.',
    uncannyNoteEn: 'Long cloud shadows drifted across the meadow. Clouds should not cast long ground shadows like walls.',
    uncannyNoteRu: 'Новая погода: «мягкое небо». По полю легли длинные тени от облаков.',
  },
  5: {
    day: 5,
    titleEn: 'Always Facing You',
    titleRu: 'Лицом к тебе',
    morningLetterEn: 'Do not be afraid of the hens. They are not afraid of you. That matters more.',
    morningLetterRu: 'Не пугайся кур. Они тебя не пугаются. Это важнее.',
    milaLineEn: "This way is easier. Not looking at weeds, looking at you. Weeds aren't going anywhere. Weeds aren't going anywhere.",
    milaLineRu: 'Так удобнее. Не смотрю на сорняки, смотрю на тебя. Сорняки никуда не денутся. Сорняки никуда не денутся.',
    pukhlyaLineEn: 'Do not walk behind Mila when she weeds. She does not turn away.',
    pukhlyaLineRu: 'Не заходи Миле за спину на прополке. Она не отворачивается.',
    uncannyNoteEn: 'Mila walked backwards down the path, keeping her painted smile aimed squarely at you.',
    uncannyNoteRu: 'Мила ушла по тропинке спиной вперёд, не отводя улыбки ни на секунду.',
  },
  6: {
    day: 6,
    titleEn: 'The Coop Circle',
    titleRu: 'Круг у курятника',
    morningLetterEn: 'Stay warm. The nights listen.',
    morningLetterRu: 'Держись в тепле. Ночи слушают.',
    milaLineEn: 'Early dusk today! The hens must be dreaming already.',
    milaLineRu: 'Рано темнеет! Куры, верно, уже сны видят.',
    pukhlyaLineEn: 'Seven birds in a yard meant for six. Do not startle them.',
    pukhlyaLineRu: 'Семь птиц на шесть мест. Не спугни их.',
    uncannyNoteEn: 'At twilight all seven hens stood in a silent ring outside the coop, scattering when you stepped close.',
    uncannyNoteRu: 'В сумерках все семь кур стояли молчаливым кругом у вольера и рассыпались при шаге.',
  },
  7: {
    day: 7,
    titleEn: 'The First Choir',
    titleRu: 'Первый хор',
    milaLineEn: "Did you hear the wind? It almost sounded like your name!",
    milaLineRu: 'Слышал ветер? Почти как твоё имя звучало!',
    pukhlyaLineEn: 'They learned it from you talking in your sleep.',
    pukhlyaLineRu: 'Они выучили его, пока ты говорил во сне.',
    uncannyNoteEn: 'The coop whispered your name in a three-voice choir. Their eyes never leave you now.',
    uncannyNoteRu: 'Куры прошептали твоё имя хором. С этого дня их глаза следят постоянно.',
    whisperWord: 'Гарр... мы не смогли остановиться',
  },
  8: {
    day: 8,
    titleEn: 'Sleepless Meadow',
    titleRu: 'Без сна',
    milaLineEn: "You didn't sleep today, did you? I saw your lantern behind the glass.",
    milaLineRu: 'Ты сегодня не спал, правда? Я видела огонёк за стеклом.',
    pukhlyaLineEn: 'Hives hum louder when someone keeps the game open past midnight.',
    pukhlyaLineRu: 'Ульи гудят громче, когда кто-то не спит.',
    uncannyNoteEn: 'She only says that once.',
    uncannyNoteRu: 'Она говорит это ровно один раз.',
  },
  9: {
    day: 9,
    titleEn: 'Honey and Ash',
    titleRu: 'Мёд и зола',
    morningLetterEn: 'Your stitches are getting even. Keep going.',
    morningLetterRu: 'Стежки становятся ровнее. Продолжай.',
    milaLineEn: 'Everything sweet in Quiet Meadow comes from deep underground.',
    milaLineRu: 'Всё сладкое в Тихой Поляне растёт глубоко под землёй.',
    pukhlyaLineEn: 'If the honey tastes like iron, spit it into the clover.',
    pukhlyaLineRu: 'Если мёд отдаёт железом — выплюнь в клевер.',
    uncannyNoteEn: 'The wool basket now holds fibers you do not remember harvesting.',
    uncannyNoteRu: 'В корзине для вязания появились нити, которых ты не помнишь.',
  },
  10: {
    day: 10,
    titleEn: 'The Catch in the Pond',
    titleRu: 'Улов из пруда',
    milaLineEn: 'Did Elder Pukhlya go fishing again? He gets so dramatic!',
    milaLineRu: 'Дед Пухля опять рыбачит? Вечно он пугается!',
    pukhlyaLineEn: "Don't tell Mila what you pulled from the pond. She's frightened of teeth.",
    pukhlyaLineRu: 'Не рассказывай Миле про улов. Она боится.',
    uncannyNoteEn: 'You reeled up a tooth the size of a boot. Later Mila asked: "Did the elder catch teeth again?"',
    uncannyNoteRu: 'Из пруда выловлен зуб размером с сапог. Мила спросила: «Дед опять зубы ловит?»',
  },
  11: {
    day: 11,
    titleEn: 'String Behind the Ear',
    titleRu: 'Тесёмочка за ухом',
    milaLineEn: 'Smile wide! Good neighbors never frown.',
    milaLineRu: 'Улыбайся шире! Хорошие соседи не хмурятся.',
    pukhlyaLineEn: 'Look closely at the knot behind her ear, if you dare.',
    pukhlyaLineRu: 'Приглядись к узелку у неё за ухом, если осмелишься.',
    uncannyNoteEn: 'A thin cotton string catches the morning light behind Mila’s cheek.',
    uncannyNoteRu: 'Тонкая ниточка блестит на солнце за щекой Милы.',
  },
  12: {
    day: 12,
    titleEn: 'The Garden Watches Back',
    titleRu: 'Взгляд из грядки',
    morningLetterEn:
      "Neighbor. Do not water the large bed BEFORE noon. Just don't water it. The bees told me, I believe them almost always.\n\nP.S. this isn't about the cellar. cellar is separate.",
    morningLetterRu:
      'Сосед. Не поливай большую грядку ДО полудня. Просто не поливай. Пчёлы сказали, я им верю почти всегда.\n\nP.S. это не про погреб. про погреб отдельно.',
    milaLineEn: 'Good morning. Good morning.',
    milaLineRu: 'Доброе утро. Доброе утро.',
    pukhlyaLineEn: 'Good bed. Dear bed. Mind it carefully. When noon strikes, the soil decides if it remembers your name.',
    pukhlyaLineRu: 'Хорошая грядка. Дорогая грядка. После полудня узнаешь, запомнила ли она тебя. Пчёлы ждут.',
    uncannyNoteEn: 'A colossal eye rose from the garden bed for forty-seven long seconds. Its gaze waited for a wave.',
    uncannyNoteRu: 'Из грядки поднялся огромный глаз. Он ждал сорок семь секунд, помашешь ли ты в ответ.',
    whisperWord: 'Гарр... проснись, Гарр...',
  },
  13: {
    day: 13,
    titleEn: 'Broken Gaze',
    titleRu: 'Сломанный взгляд',
    morningLetterEn: 'You are looking sideways now. Good.',
    morningLetterRu: 'Теперь ты тоже оглядываешься. Хорошо.',
    milaLineEn: 'Good mor— today per the forecast: warm, overcast, snowfall.',
    milaLineRu: 'Доброе у... сегодня, по сводке: тепло, облачно, снегопад.',
    pukhlyaLineEn: 'Bees today... today today today.',
    pukhlyaLineRu: 'Пчёлы сегодня... сегодня сегодня сегодня.',
    uncannyNoteEn: 'Row 12 knitted. Repeating letters on the stitches. None legible yet. Yet.',
    uncannyNoteRu: 'Ряд 12 связан. На стежках повторяю буквы. Пока ни одна не читается. Пока.',
  },
  14: {
    day: 14,
    titleEn: 'Do Not Open the Cellar',
    titleRu: 'Не открывай погреб',
    morningLetterEn: 'Do not open the cellar.',
    morningLetterRu: 'Не открывай погреб.',
    milaLineEn: 'Aunt Ro is not away on a trip. Aunt Ro is in the warmth.',
    milaLineRu: 'Тётушка не в отъезде. Тётушка в тепле.',
    pukhlyaLineEn: 'The pond remembers everyone. Politely releases what it took—except eleven.',
    pukhlyaLineRu: 'Пруд помнит всех. Пруд вежливый: отпускает то, что брал. Кроме одиннадцати.',
    uncannyNoteEn: 'Act II closes. The cellar was never locked. At the water’s edge, the pond blinked slowly.',
    uncannyNoteRu: 'Акт II кончился. Погреб был открыт всегда, и оттуда идёт тёплый свет. Пруд медленно моргнул.',
  },
  15: {
    day: 15,
    titleEn: 'Light Under the Hatch',
    titleRu: 'Свет под крышкой',
    morningLetterEn: 'Dinner soon. Wash your hands.',
    morningLetterRu: 'Ужин скоро. Помой руки.',
    milaLineEn: '[Wooden sign on post: "back soon"]',
    milaLineRu: '[Табличка на посту: «скоро вернусь»]',
    pukhlyaLineEn: '[Sign written in the exact same hand: "back soon"]',
    pukhlyaLineRu: '[Табличка тем же почерком: «скоро вернусь»]',
    uncannyNoteEn: 'The cellar glows warm orange from miles away. Dinner soon. Aunt Ro will come out. She will come out.',
    uncannyNoteRu: 'Погреб светится с другого конца карты. Тётушка выйдет. Она выйдет. Она выйдет.',
    whisperWord: 'Ужин скоро. Помой руки',
  },
  16: {
    day: 16,
    titleEn: 'Six Eat, Seventh Learns',
    titleRu: 'Седьмая учится',
    milaLineEn: 'Come see my parlor! Every teacup has a painted eyelid.',
    milaLineRu: 'Загляни ко мне! На каждой чашке нарисовано веко.',
    pukhlyaLineEn: 'Six hens eat. The seventh stands by the mailbox and watches. Learning, I suppose.',
    pukhlyaLineRu: 'Шесть куриц едят. Седьмая стоит у ящика и смотрит. Учится, наверное.',
    uncannyNoteEn: 'The coop whispered just once today, short and clear: "Garr... soon."',
    uncannyNoteRu: 'Куры прошептали хором только раз: «Гарр... скоро».',
    whisperWord: 'Гарр... скоро',
  },
  17: {
    day: 17,
    titleEn: 'All Shadows Point Home',
    titleRu: 'Все тени к дому',
    milaLineEn: 'Look how tidy the orchard is! Every tree shadow points straight to your porch.',
    milaLineRu: 'Смотри, как аккуратно! Все тени деревьев легли в одну сторону: к дому.',
    pukhlyaLineEn: "[From inside his locked house] Neighbor! Don't step out before sunrise! After sunrise everything is allowed!",
    pukhlyaLineRu: '[Изнутри запертого дома] Сосед! Не выходи до солнца! После солнца можно. После солнца всё можно!',
    uncannyNoteEn: 'Row 15. The yarn came from the basket on its own again. The basket is warm inside.',
    uncannyNoteRu: 'Ряд 15. Пряжа взялась из корзины снова сама. Корзина тёплая изнутри.',
  },
  18: {
    day: 18,
    titleEn: 'Silence II',
    titleRu: 'Тишина II',
    morningLetterEn: 'Garr. Two left. Stay. It is so warm here.',
    morningLetterRu: 'Гарр. Осталось два. Оставайся. Здесь так тепло.',
    milaLineEn: 'Look—butterflies, pastel sun, everything works seamlessly today!',
    milaLineRu: 'Бабочки, солнце, пастель. Всё работает идеально!',
    pukhlyaLineEn: 'Sent yesterday. Every crop harvested today matches the exact quota. No surplus.',
    pukhlyaLineRu: 'Отправлено вчера. Урожая ровно столько, сколько нужно. Ни больше, ни меньше.',
    uncannyNoteEn: 'The meadow waltz loops unevenly—the same second repeats itself gently.',
    uncannyNoteRu: 'Музыка мягкая, но зациклена неровно: одна и та же секунда повторяется.',
  },
  19: {
    day: 19,
    titleEn: 'Number Seventeen',
    titleRu: 'Число 17',
    milaLineEn: 'You are up early today. Good. We will finish before sleep.',
    milaLineRu: 'Ты сегодня рано. Хорошо. Успеем перед сном.',
    pukhlyaLineEn: 'The pattern repeats your steps from yesterday one-to-one.',
    pukhlyaLineRu: 'Орнамент на свитере повторяет твои шаги за вчерашний день. Один к одному.',
    uncannyNoteEn: 'Row 17 spells your initial. The hens count slowly: "Garr... Garr... two... two..."',
    uncannyNoteRu: 'Куры считают: «Гарр... Гарр... два... два...». Они почти досчитали.',
    whisperWord: 'Гарр... два... два...',
  },
  20: {
    day: 20,
    titleEn: 'One Hour Earlier',
    titleRu: 'Час раньше',
    morningLetterEn: 'A good farmer grows everything they planted. I planted you.',
    morningLetterRu: 'Хороший фермер вырастит всё, что посадил. Я посадила тебя.',
    milaLineEn:
      'Good morning, good morning, good morning. Final weeding? No? Then final watering. Very little left. Very little left. Very little left.',
    milaLineRu:
      'Доброе утро, доброе утро, доброе утро. Финальная прополка? Нет? Тогда финальный полив. Осталось мало. Осталось мало. Осталось мало.',
    pukhlyaLineEn: 'At noon IT rises to thank you in a warm parental voice.',
    pukhlyaLineRu: 'В полдень ОНО поднимется из грядки и заговорит тёплым родительским голосом.',
    uncannyNoteEn: 'Mila stood at the gate before dawn. From the furrow IT whispered: "thank you for watering."',
    uncannyNoteRu: 'Мила стояла у калитки раньше рассвета. ОНО сказало: «спасибо, что поливал».',
    whisperWord: 'спасибо, что поливал',
  },
  21: {
    day: 21,
    titleEn: 'Harvest Day',
    titleRu: 'День урожая',
    milaLineEn: 'Today everything blooms! Come, show us what you kept.',
    milaLineRu: 'Сегодня всё расцветает! Покажи, что ты вырастил.',
    pukhlyaLineEn: 'The road back to the bus stop is still open—if the seventh lets you go.',
    pukhlyaLineRu: 'Дорога на автовокзал ещё открыта — если седьмая отпустит.',
    uncannyNoteEn: 'Pastel sky. Soft breeze. Finish the final harvest, slip on the sweater, or listen to the seventh hen.',
    uncannyNoteRu: 'Пастельное небо. Мягкий ветер. Сними последний цветок, надень свитер или послушай седьмую курицу.',
  },
};

export function getDayScript(day: number): DayScript {
  return DAY_SCRIPTS[Math.max(1, Math.min(21, day))] ?? DAY_SCRIPTS[1];
}

export function isRussianFamily(lang: LanguageCode): boolean {
  return lang === 'ru' || lang === 'uk';
}

export const COOP_WHISPER_POOL_RU = [
  'Гарр... проснись, Гарр...',
  'мы тебя слышали в четверг',
  'снег в этом году будет мягкий',
  'не гони кур. мы раньше дома бегаем',
  'ты хорошо пахнешь хорошим урожаем',
  'мало',
];

export const COOP_WHISPER_POOL_EN = [
  'Garr... awaken, Garr...',
  'we heard you on Thursday',
  'the snow will be soft this year',
  'do not chase the hens. we outrun the house',
  'you smell nicely of a good harvest',
  'not enough',
];

export function buildDialogueForSpeaker(
  speaker: 'mila' | 'pukhlya' | 'ro' | 'chickens' | 'eye' | 'seventh',
  day: number,
  lang: LanguageCode,
  playerName: string,
  extra?: {
    visitedLate?: boolean;
    toothCaught?: boolean;
    day12Resolved?: boolean;
    milaTalkCount?: number;
    pukhlyaTalkCount?: number;
    dread?: number;
    chickensFed?: boolean;
    isNight?: boolean;
    beesCirclingPlayer?: boolean;
    campaignMode?: string;
    milaPrequelKintsugi?: boolean;
    milaPrequel25Cups?: boolean;
    carryingEmber?: boolean;
  }
): ActiveDialogue {
  const script = getDayScript(day);
  const ru = isRussianFamily(lang);
  const dread = extra?.dread ?? 0;

  if (speaker === 'mila') {
    if (extra?.campaignMode === 'winter_frost' || day >= 22) {
      return {
        speakerId: 'mila',
        speakerName: ru ? 'Мила' : 'Mila',
        lines: [
          extra?.carryingEmber
            ? ru
              ? 'Ой, как светло от твоего фонаря! Не забудь про замёрзший пруд — под льдом тоже тепло.'
              : 'Oh, how bright your lantern glows! Do not forget the frozen pond—there is warmth beneath the ice too.'
            : ru
              ? 'Иней на ставнях такой тихий. Принесёшь живой уголёк из дома Ро или теплицы?'
              : 'Frost settles so quietly along the panes. Could you carry a hearth ember from Ro’s stove or the greenhouse?',
        ],
      };
    }
    if (extra?.campaignMode === 'mila_prequel') {
      return {
        speakerId: 'mila',
        speakerName: ru ? 'Мила (у зеркала)' : 'Mila (at Mirror)',
        lines: [
          ru
            ? 'Почти всё готово к приезду гостя: осталось довести полку до 25 чашек и проверить золотой шов на маске.'
            : 'Almost ready before Aunt Ro’s guest steps off the bus: align all 25 teacups and check our kintsugi mask seam.',
        ],
      };
    }
    // Day 5 third-talk trigger: "Привет, тётушка" at air behind player
    if (day === 5 && (extra?.milaTalkCount ?? 0) >= 2) {
      return {
        speakerId: 'mila',
        speakerName: ru ? 'Мила' : 'Mila',
        lines: [
          ru
            ? '*(смотрит мимо твоего плеча в пустой воздух)* Привет, тётушка.'
            : '*(smiles past your shoulder into empty air)* Hello, Auntie.',
        ],
      };
    }

    // Day 8 Night check / Day 9 fallback with [Т | Ч] choice
    if (day === 8) {
      return {
        speakerId: 'mila',
        speakerName: ru ? 'Мила' : 'Mila',
        lines: [
          extra?.visitedLate
            ? ru
              ? 'Ты сегодня не спал. Я слышала. Я всегда слышу. Ферма слышит вместе со мной.'
              : "You didn't sleep tonight. I heard. I always hear. The farm listens with me."
            : ru
              ? 'Ты сегодня хорошо спал. Я слышала. Ферма слышит вместе со мной.'
              : 'You slept deeply tonight. I heard. The farm listens with me.',
        ],
        choice: {
          prompt: ru ? 'Ответить Миле?' : 'Answer Mila?',
          optionA: {
            label: ru ? 'Кивнуть [Т]' : 'Nod [Warmth]',
            action: 'day8_nod',
          },
          optionB: {
            label: ru ? 'Сделать вид, что не расслышал [Ч]' : 'Pretend not to hear [Purity]',
            action: 'day8_ignore',
          },
        },
      };
    }

    // Appendix P3 Morning repeat rule when low/mid/high dread on Days without custom script override
    const lines = [
      day === 12 && extra?.day12Resolved
        ? ru
          ? 'Ах, это. Оно всегда поднималось в День 12. Просто раньше поднималось к тётушке.'
          : 'Oh, that. It always rose on Day 12. It just used to rise for your aunt.'
        : ru
          ? script.milaLineRu
          : script.milaLineEn,
    ];
    if (day === 1 && (extra?.milaPrequelKintsugi || extra?.milaPrequel25Cups)) {
      lines.push(
        extra.milaPrequelKintsugi
          ? ru
            ? 'Видишь золотой шов на маске? Это я успела заклеить до твоего автобуса.'
            : 'Notice the warm gold seam along my smile? I sealed it just before your 17:00 bus.'
          : ru
            ? 'На моей полке уже стоит белая двадцать пятая чашка — специально для тебя.'
            : 'The unpainted twenty-fifth cup already waits on my shelf—set just for you.'
      );
    }
    if (day !== 12 && day !== 15 && dread >= 0.72 && day !== 20) {
      lines.unshift(ru ? 'Доброе утро, доброе утро, доброе утро.' : 'Good morning, good morning, good morning.');
    } else if (day !== 12 && day !== 15 && dread >= 0.42 && day < 12) {
      lines.unshift(ru ? 'Доброе утро. Доброе утро.' : 'Good morning. Good morning.');
    }
    if (day === 10 && extra?.toothCaught) {
      lines.push(ru ? 'Дед опять зубы ловит? Кто брал, тот и вернёт. То есть наоборот.' : 'Did the elder catch teeth again? Whoever took will give back—or the reverse.');
    }
    return {
      speakerId: 'mila',
      speakerName: ru ? 'Мила' : 'Mila',
      lines,
    };
  }

  if (speaker === 'pukhlya') {
    const talkIdx = extra?.pukhlyaTalkCount ?? 0;
    const isLockedSignOrWindow = day === 15 || day === 17;
    const baseLine =
      day === 12 && extra?.day12Resolved
        ? ru
          ? 'Хорошая грядка. Дорогая грядка. Береги её. Она тебя уже, как, запомнила? А. Неважно. Пчёлы рады.'
          : 'Good bed. Dear bed. Look after it. Did it remember you yet? Ah. Never mind. The bees are happy.'
        : ru
          ? script.pukhlyaLineRu
          : script.pukhlyaLineEn;

    const lines: string[] = [];
    let beeEchoText: string | undefined;

    if (!isLockedSignOrWindow && talkIdx > 0) {
      const pool = pukhlyaDialogues.idleQuotes;
      const picked = pool[(talkIdx - 1) % pool.length];
      lines.push(ru ? picked.ru : picked.en);
      beeEchoText = ru ? picked.beeEchoRu : picked.beeEchoEn;
    } else {
      lines.push(baseLine);
      beeEchoText = baseLine;
    }

    if (!isLockedSignOrWindow) {
      if (extra?.beesCirclingPlayer) {
        lines.push(ru ? pukhlyaDialogues.contextNotes.beesCircling.ru : pukhlyaDialogues.contextNotes.beesCircling.en);
      } else if (extra?.isNight) {
        lines.push(ru ? pukhlyaDialogues.contextNotes.night.ru : pukhlyaDialogues.contextNotes.night.en);
      } else if (extra?.toothCaught && day >= 10) {
        lines.push(ru ? pukhlyaDialogues.contextNotes.toothCaught.ru : pukhlyaDialogues.contextNotes.toothCaught.en);
      } else if (extra?.chickensFed === false && talkIdx === 0 && day >= 2) {
        lines.push(ru ? pukhlyaDialogues.contextNotes.chickensUnfed.ru : pukhlyaDialogues.contextNotes.chickensUnfed.en);
      }
    }

    return {
      speakerId: 'pukhlya',
      speakerName:
        day === 15
          ? ru
            ? 'Пост пчеловода (табличка)'
            : 'Apiary Post (Sign)'
          : day === 17
            ? ru
              ? 'Дом Пухли (закрытая дверь)'
              : "Pukhlya's Locked Window"
            : ru
              ? 'Дед Пухля'
              : 'Elder Pukhlya',
      lines,
      beeEchoText,
    };
  }

  if (speaker === 'ro') {
    const letter =
      (ru ? script.morningLetterRu : script.morningLetterEn) ??
      (ru
        ? 'Оставайся. Здесь так тепло. Отправлено вчера.'
        : 'Stay. It is so warm here. Sent yesterday.');
    return {
      speakerId: 'ro',
      speakerName:
        day === 12
          ? ru
            ? 'Дед Пухля (Письмо)'
            : 'Elder Pukhlya (Handwritten Note)'
          : ru
            ? 'Тётушка Ро (Голосовое письмо)'
            : 'Aunt Ro (Voice Letter)',
      lines: [letter],
      isVoiceLetter: day !== 12,
    };
  }

  if (speaker === 'seventh') {
    return {
      speakerId: 'seventh',
      speakerName: ru ? 'Седьмая курица' : 'The Seventh Hen',
      lines: [
        ru
          ? `Это просто игра, ${playerName}. Но ты хорошо заботился. Уходи до заката. Дорога за домом — мы открытки не оставим: ты сам знаешь, как.`
          : `It's just a game, ${playerName}. But you took good care of us. Leave before sunset. The bus road behind the house—we won't leave postcards; you know the way.`,
      ],
    };
  }

  if (speaker === 'eye') {
    if (day === 12) {
      return {
        speakerId: 'eye',
        speakerName: ru ? 'Земля' : 'The Furrow',
        lines: [
          ru
            ? 'Из грядки медленно поднимается огромный тёплый глаз. Он молча смотрит на тебя.'
            : 'A colossal, patient eye rises from the soil bed and watches you without blinking.',
        ],
        choice: {
          prompt: ru ? 'Как ты ответишь взгляду?' : 'How do you answer its gaze?',
          optionA: { label: ru ? 'Помахать (Тепло)' : 'Wave Back (Warmth)', action: 'wave_eye' },
          optionB: { label: ru ? 'Отвернуться (Чистота)' : 'Look Away (Purity)', action: 'ignore_eye' },
        },
      };
    }
    return {
      speakerId: 'eye',
      speakerName: ru ? 'ОНО' : 'IT',
      lines: [ru ? 'спасибо, что поливал.' : 'thank you for watering.'],
      choice:
        day === 20
          ? {
              prompt: ru ? 'Ответить перед последним вечером?' : 'Answer before the last evening?',
              optionA: { label: ru ? 'Обнять [Т]' : 'Embrace [Warmth]', action: 'day20_hug' },
              optionB: { label: ru ? 'Шаг назад [Ч]' : 'Step Back [Purity]', action: 'day20_back' },
            }
          : undefined,
    };
  }

  // Chickens (Appendix P1 pool when day >= 7)
  if (day >= 7) {
    const pool = ru ? COOP_WHISPER_POOL_RU : COOP_WHISPER_POOL_EN;
    const whisperLine = pool[(day + (extra?.toothCaught ? 1 : 0)) % pool.length];
    return {
      speakerId: 'chickens',
      speakerName: ru ? 'Хор кур' : 'The Coop Choir',
      lines: [
        ru
          ? `${playerName}... ${playerName}... мы не смогли остановиться.`
          : `${playerName}... ${playerName}... we could not stop.`,
        `«${whisperLine}»`,
      ],
    };
  }
  return {
    speakerId: 'chickens',
    speakerName: ru ? 'Курятник' : 'Chicken Coop',
    lines: [
      ru
        ? 'Пять кур весело кудахчут. Шестая молчит. Седьмая смотрит прямо на тебя.'
        : 'Five hens cluck cheerfully. The sixth stays silent. The seventh stares straight at you.',
    ],
  };
}

export function buildApiaryInspectionDialogue(
  day: number,
  lang: LanguageCode,
  frameSeed = 0
): ActiveDialogue {
  const ru = isRussianFamily(lang);
  const frames = pukhlyaDialogues.apiaryFrames;
  const idx = Math.abs(day + frameSeed) % frames.length;
  const selected = frames[idx] ?? frames[0];
  const carvedMark =
    day === 8
      ? 'Г'
      : day === 9
        ? 'А'
        : day === 10
          ? 'Р'
          : day >= 12 && day <= 15
            ? 'Г А Р Р'
            : null;
  const lines = [ru ? selected.ru : selected.en];
  if (carvedMark) {
    lines.push(
      ru
        ? `На деревянном бруске рамки воском продавлена буква: «${carvedMark}».`
        : `Pressed softly into the top cedar bar with warm beeswax is a mark: "${carvedMark}".`
    );
  }
  return {
    speakerId: 'pukhlya',
    speakerName: ru ? 'Стойка с сотами (3 рамки)' : 'Apiary Stand (3 Honeycomb Frames)',
    lines,
    beeEchoText: ru ? 'тёплый воск... считаем вылеты...' : 'warm wax... counting flights...',
  };
}

export interface NeighborHintPayload {
  speaker: 'mila' | 'pukhlya';
  speakerName: string;
  line: string;
}

/**
 * Selects an existing dialogue line from chapters.ts / pukhlyaDialogues.json
 * when a neighbor walks by after 30s without progress.
 */
export function selectNeighborHint(
  state: {
    day: number;
    bedsTendedToday?: boolean;
    fedChickensToday: boolean;
    fishedToday: boolean;
    talkedMilaToday: boolean;
    talkedPukhlyaToday: boolean;
  },
  lang: LanguageCode
): NeighborHintPayload | null {
  // Respect Days 15 & 17 wooden-sign / locked-house scripts without altering Days 7+ lore
  if (state.day === 15 || state.day === 17) {
    return null;
  }

  const ru = isRussianFamily(lang);
  const script = getDayScript(state.day);

  // If hens aren't fed yet and beds/other chores wait, Elder Pukhlya's existing coop hint fits directly
  if (!state.fedChickensToday && state.bedsTendedToday) {
    return {
      speaker: 'pukhlya',
      speakerName: ru ? 'Дед Пухля' : 'Elder Pukhlya',
      line: ru
        ? pukhlyaDialogues.contextNotes.chickensUnfed.ru
        : pukhlyaDialogues.contextNotes.chickensUnfed.en,
    };
  }

  // Alternate or favor Elder Pukhlya on Day 1 (his existing line hints watering in morning) and Mila otherwise
  const preferPukhlya = !state.bedsTendedToday || state.talkedMilaToday;
  if (preferPukhlya) {
    return {
      speaker: 'pukhlya',
      speakerName: ru ? 'Дед Пухля' : 'Elder Pukhlya',
      line: ru ? script.pukhlyaLineRu : script.pukhlyaLineEn,
    };
  }

  return {
    speaker: 'mila',
    speakerName: ru ? 'Мила' : 'Mila',
    line: ru ? script.milaLineRu : script.milaLineEn,
  };
}


