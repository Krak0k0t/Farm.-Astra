import { ensureMysteryState } from './mysteryEngine';
import { NPC_REGISTRY } from './npcRegistry';
import type {
  GlobalWorldState,
  NpcId,
  RelationshipDelta,
  WorldEventId,
} from './types';

export interface RegionDialogueResult {
  speakerName: string;
  lines: string[];
  relationshipDelta: RelationshipDelta;
  unlockEventId?: WorldEventId;
  unlockSecret?: string;
  grantBoat?: boolean;
  decisionHook?: {
    decisionId:
      | 'village_belfry_restored'
      | 'letters_1994_fate'
      | 'forest_logging_pact'
      | 'mila_mask_fate'
      | 'southern_pass_fate'
      | 'act2_bus_choice'
      | 'park_carousel_restored'
      | 'shaft_4_policy';
    value: string;
    consequence:
      | 'belfry_rings_at_noon'
      | 'letters_delivered_to_families'
      | 'forest_pact_signed'
      | 'mila_unmasked'
      | 'pass_cleared'
      | 'eleven_released'
      | 'park_lights_restored'
      | 'shaft_4_opened';
  };
}

/**
 * Generates canonical, stateful RU/EN dialogue for all 9 R02 Old Village & R03 Great Forest NPCs,
 * responding dynamically to time of day, weather, season, Root Memory drift, and 5-axis relationships.
 */
export function buildRegionNpcDialogue(
  npcId: NpcId,
  world: GlobalWorldState,
  ru: boolean
): RegionDialogueResult {
  const base = buildBaseNpcDialogue(npcId, world, ru);
  const rel = world.relationships[npcId];
  const mystery = ensureMysteryState(world.mystery);
  const lines = [...base.lines];

  // Multi-axis relationship sensitivity (caution, secret, memory, warmth)
  if (rel && rel.caution >= 65 && rel.trust < 55) {
    lines.push(
      ru
        ? 'Собеседник на мгновение замолкает, приглядываясь к тебе: слишком многое в Долине держится на невысказанном.'
        : 'They pause and study you cautiously—too much in the Valley rests on what goes unspoken.'
    );
  } else if (rel && rel.secret >= 50 && rel.memory >= 45) {
    lines.push(
      ru
        ? '«Ты помнишь больше, чем положено приезжему… значит, земля действительно пустила тебя ближе остальных».'
        : '"You remember more than any newcomer should… the soil really has let you closer than the rest."'
    );
  } else if (rel && rel.warmth >= 60 && rel.trust >= 45) {
    lines.push(
      ru
        ? '«Если соберёшься спускаться глубже в Долину — знай, я на твоей стороне. Возьми с собой живое тепло».'
        : '"If you decide to go deeper into the Valley, know I’m on your side. Carry living warmth with you."'
    );
  }

  // Cross-region evidence synthesis reactivity
  if (
    mystery.unlockedSyntheses.includes('syn_1994_eleven_truth') &&
    (npcId === 'ignat_gromov' || npcId === 'klavdia_streltsova' || npcId === 'nikolay_conductor' || npcId === 'marfa_kovalchuk')
  ) {
    lines.push(
      ru
        ? '«Ты сложил воедино кенотафы, лодки и ведомость 1994 года… Значит, теперь ты понимаешь, почему в Долине так боятся пяти вечера».'
        : '"You pieced together the cenotaphs, the boats, and the 1994 manifest… Now you understand why this Valley fears five o’clock."'
    );
  }
  if (
    mystery.unlockedSyntheses.includes('syn_2016_mila_mask') &&
    (npcId === 'mila' || npcId === 'polina_zhemchugova' || npcId === 'inna_steklova')
  ) {
    lines.push(
      ru
        ? '«Значит, ты знаешь и про двадцать пятую чашку кинцуги, и про тесёмочку… Больше не нужно притворяться, что трещин не было».'
        : '"So you know about both the twenty-fifth kintsugi cup and the linen tie… There’s no need to pretend the cracks weren’t there."'
    );
  }
  if (
    mystery.unlockedSyntheses.includes('syn_1969_vera_and_seventh') &&
    (npcId === 'ksenia_lednyova' || npcId === 'lev_solovyov' || npcId === 'vera_vesnova' || npcId === 'aunt_ro')
  ) {
    lines.push(
      ru
        ? '«Плёнка 1966 года, катушка 1986-го и Седьмая курица — всё это нити одного прощания ноября 1969 года».'
        : '"The 1966 film reel, the 1986 tape, and the Seventh Hen—all threads of one November 1969 farewell."'
    );
  }
  if (
    mystery.unlockedSyntheses.includes('syn_karst_water_circuit') &&
    (npcId === 'oksana_beregovaya' || npcId === 'aglaya_mokhovaya' || npcId === 'ksenia_lednyova')
  ) {
    lines.push(
      ru
        ? '«Твой вывод о едином карстовом контуре подтвердился: пруд Поляны, Зеркальное озеро и штольня № 4 дышат в унисон».'
        : '"Your unified karst-circuit deduction holds: Quiet Meadow’s pond, Mirror Lake, and Shaft #4 breathe in unison."'
    );
  }

  return { ...base, lines };
}

function buildBaseNpcDialogue(
  npcId: NpcId,
  world: GlobalWorldState,
  ru: boolean
): RegionDialogueResult {
  const def = NPC_REGISTRY[npcId];
  const rel = world.relationships[npcId];
  const trust = rel?.trust ?? 25;
  const isEvening = world.time.minuteOfDay >= 1080 || world.time.minuteOfDay < 360;
  const isWet = world.weather === 'rain' || world.weather === 'morning_fog';
  const highDrift = world.rootMemory.driftLevel >= 0.45;
  const speakerName = ru ? def.identity.shortNameRu : def.identity.nameEn;

  switch (npcId) {
    case 'marfa_kovalchuk': {
      if (world.consequences.includes('belfry_rings_at_noon')) {
        return {
          speakerName,
          lines: ru
            ? [
                'Слышишь, как звонница в полдень отзывается? В Бережках впервые за тридцать лет тишина перестала давить на плечи.',
                'Спасибо тебе, племянник Ро. Приходи к горну в любое время — инструмент наточу без платы.',
              ]
            : [
                'Hear the belfry answering at noon? For the first time in thirty years, silence no longer presses down on Berezhki.',
                'Thank you, Ro’s nephew. Bring your tools to my forge anytime—no charge.',
              ],
          relationshipDelta: { trust: 5, warmth: 6 },
        };
      }
      if (trust >= 50) {
        return {
          speakerName,
          lines: ru
            ? [
                'Раз уж ты нашёл мою старую форму у кузницы — скажу начистоту. Тридцать три больших гвоздя в сарае Ро я ковала сама, по одному на каждый год с девяносто четвёртого.',
                'Мой брат уехал тем автобусом на 17:00. Помоги поднять новый бронзовый колокол на звонницу — пусть Долина снова держит живой счёт времени.',
              ]
            : [
                'Since you found my old casting pit—I’ll speak plain. I forged those thirty-three iron nails in Ro’s barn myself, one for each year since ’94.',
                'My brother took that 17:00 bus. Help me raise a new bronze bell onto the belfry so the Valley keeps honest time again.',
              ],
          relationshipDelta: { trust: 14, warmth: 10, secret: 18 },
          unlockEventId: 'evt_village_belfry_casting',
          unlockSecret: 'marfa_33_nails_origin',
          decisionHook: {
            decisionId: 'village_belfry_restored',
            value: 'recast_bronze',
            consequence: 'belfry_rings_at_noon',
          },
        };
      }
      return {
        speakerName,
        lines: ru
          ? [
              isEvening
                ? 'Горн притушен на ночь, но железо ещё тёплое. Ты, значит, тот самый Гарр с Тихой Поляны?'
                : 'Заходи, не мнись у порога! Я Марфа Ковальчук. Звон молота — единственное, что в Бережках не сбивается со счёта.',
              highDrift
                ? 'Земля у вас на Поляне нынче слишком тихая. Когда под ногами так мягко, лучше чаще бить по наковальне.'
                : 'Если заглянешь за кузницу, увидишь старую колокольную яму. А на холме над деревней — нашу замолчавшую звонницу.',
            ]
          : [
              isEvening
                ? 'The hearth is banked for the night, though the iron holds heat. You must be Garr from Quiet Meadow?'
                : 'Step in, don’t linger at the gate! I’m Marfa Kovalchuk. My hammer is the one clock in Berezhki that never drifts.',
              highDrift
                ? 'Your meadow feels too hushed lately. Whenever the ground turns soft like that, strike iron louder.'
                : 'Look behind the forge and you’ll see the old bell-casting pit—and up on the ridge, our silent belfry.',
            ],
        relationshipDelta: { trust: 14, warmth: 8, secret: 6 },
      };
    }

    case 'ignat_gromov': {
      const lettersFound = world.regions.R02_OLD_VILLAGE.discoveredCollections.col_1994_letters?.length ?? 0;
      if (lettersFound >= 2 || trust >= 50) {
        return {
          speakerName,
          lines: ru
            ? [
                'Ты собрал следы 1994 года аккуратнее иных ревизоров... Хорошо. Я открою тебе сундук «До востребования».',
                '17 октября я сам выдал одиннадцать билетов в один конец — а весной девяносто пятого Ро принесла переписанное расписание, чтобы больше никто не терялся в тумане.',
                'Пора вернуть эти письма семьям Бережков. Прошлое должно лежать на столе, а не под полом.',
              ]
            : [
                'You gathered the 1994 traces more carefully than any inspector… Very well. I will unseal the General Delivery chest.',
                'On October 17 I issued eleven one-way tickets myself—and next spring Aunt Ro rewrote the timetable so no traveler would vanish cold again.',
                'It is time to return those letters to Berezhki’s families. The past belongs in daylight, not beneath the floorboards.',
              ],
          relationshipDelta: { trust: 16, secret: 22, caution: -15 },
          unlockEventId: 'evt_village_1994_letters',
          unlockSecret: 'ignat_1994_chest_opened',
          decisionHook: {
            decisionId: 'letters_1994_fate',
            value: 'delivered',
            consequence: 'letters_delivered_to_families',
          },
        };
      }
      return {
        speakerName,
        lines: ru
          ? [
              'По описи, молодой человек, строго по описи! Игнат Петрович Громов, бывший почтмейстер.',
              isWet
                ? 'В такую сырость бумага 1994 года ведёт себя беспокойно — чернила будто проступают заново.'
                : 'Почты официальной давно нет, но я каждый день проверяю ящики. Осмотри мой сортировочный ящик снаружи, если ищешь следы Одиннадцати.',
            ]
          : [
              'By ledger and receipt, young man! Ignat Petrovich Gromov, retired postmaster.',
              isWet
                ? 'In damp weather like this, 1994 paper grows restless—as if the ink rises back through the fibers.'
                : 'Official mail stopped decades ago, yet I still check the boxes daily. Inspect the sorting crate outside if you seek the Eleven.',
            ],
        relationshipDelta: { trust: 16, secret: 10, caution: -6 },
      };
    }

    case 'vera_sinitsyna':
      return {
        speakerName,
        lines: ru
          ? [
              isEvening
                ? 'Караваи уже остыли, но яблочный пирог с мятой ещё тёплый! Присаживайся, Гарр, лицо у тебя с дороги усталое.'
                : 'Добро пожаловать в «Тёплый каравай»! В Бережках все уже знают, что племянник Ро приехал оживить усадьбу.',
              trust >= 45
                ? 'Признаюсь по секрету: каждую осень я ношу лишний каравай наверх, к одиннадцати камням. Там пропал отец моей подруги — землемер Семён Крайний. Говорят, его силуэт всё ещё ходит по Дозорному гребню...'
                : 'Загляни на доску объявлений у колодца, а если соберёшь мёд у Пухли или лесные ягоды у Бора — приноси, испечём лучший пирог в Долине!',
            ]
          : [
              isEvening
                ? 'The loaves have cooled, yet my apple-mint pie is still warm! Sit down, Garr—you look road-weary.'
                : 'Welcome to the Warm Loaf Bakery! Everyone in Berezhki heard Ro’s nephew came to bring the homestead back to life.',
              trust >= 45
                ? 'A quiet confession: each October I carry an extra loaf up to the eleven stones. My friend’s father—surveyor Semyon Krainy—vanished on that bus. People say his silhouette still walks Watch Ridge…'
                : 'Check the Market Square board by the well, and if you bring honey from Pukhlya or forest berries, I’ll bake the finest pie in the Valley!',
            ],
        relationshipDelta: { trust: 12, warmth: 16, secret: 8 },
        unlockEventId: 'evt_village_sunday_market',
      };

    case 'tihon_beryozov':
      return {
        speakerName,
        lines: ru
          ? [
              'Тихон Берёзов, плотник. Дерево не врёт: как срубил, так и стоит.',
              trust >= 40 || world.discoveredSecrets.includes('village_morozov_1989_sketches')
                ? 'Видел заброшенный дом № 3 наверху? В восемьдесят девятом я ставил такой же сруб Морозовым у вашей Поляны — они уехали за одну ночь, оставив две тёплые чашки. Если на Поляне снова вырос дом из ниоткуда — это земля повторяет мои старые зарубки.'
                : 'Пройдёшь на север мимо лесовозной дороги — попадёшь прямо в Большой лес к Фёдору и Ефиму. Там лучший сухой кедр для ремонта усадьбы.',
            ]
          : [
              'Tikhon Beryozov, carpenter. Timber never lies: how you notch it is how it stands.',
              trust >= 40 || world.discoveredSecrets.includes('village_morozov_1989_sketches')
                ? 'Seen Abandoned House #3 up the slope? In ’89 I framed an identical cabin for the Morozovs beside Quiet Meadow—they fled overnight leaving two warm teacups. If a house grew back from nothing, the earth is repeating my old axe marks.'
                : 'Follow the northern timber road past my yard and you’ll step straight into Great Forest toward Fyodor and Efim—best seasoned cedar in the Valley.',
            ],
        relationshipDelta: { trust: 14, warmth: 8, secret: 12 },
        unlockSecret: trust >= 40 ? 'tihon_1989_third_house_link' : undefined,
      };

    case 'zoya_lapina':
      return {
        speakerName,
        lines: ru
          ? [
              'Привет! Я Зоя. Не пугайся синих рук — сегодня красила лён лесной вайдой.',
              highDrift || trust >= 45
                ? 'Знаешь, что странно? На старом станке моей бабушки по ночам сама довязывается кромка — ровно в двадцать один стежок, как твой свитер. Я её распускаю каждое утро: ткань должна рождаться руками живого человека, а не эхом.'
                : 'Если пойдёшь на север к обсерватории в холода, приходи — сошью тебе тёплую куртку из долинской шерсти!',
            ]
          : [
              'Hi! I’m Zoya. Don’t mind the blue hands—been dyeing linen with forest woad all morning.',
              highDrift || trust >= 45
                ? 'Want to hear something uncanny? Overnight my grandmother’s loom weaves extra selvage by itself—twenty-one stitches wide, just like your sweater. I unravel it every dawn: cloth belongs to living hands, not echoes.'
                : 'Before you ever climb north to the Observatory in cold weather, visit me—I’ll tailor a proper warm valley coat!',
            ],
        relationshipDelta: { trust: 12, warmth: 14, secret: 10 },
      };

    case 'efim_voronov':
      return {
        speakerName,
        lines: ru
          ? [
              'Тише ступай — у Светлушки нынче лисица с выводком. Лесник Ефим Воронов.',
              trust >= 38
                ? 'Оставляю на пне у Дозорного гребня старый компас для того высокого силуэта... Семёна Крайнего. Стрелка в Кольце обратных берёз всегда показывает прямо на погреб Ро — так лес напоминает, где центр котловины.'
                : 'Перейдёшь мост через Светлушку — выйдешь к хижине Аглаи и светящейся лощине. Только не беги напролом: в Бору спешка сбивает тропу.',
            ]
          : [
              'Tread softly—there’s a vixen near the Svetlushka bank. Forester Efim Voronov.',
              trust >= 38
                ? 'I leave an old brass compass on a stump at Watch Ridge for that tall silhouette—Semyon Krainy. Inside the Ring of Reverse Birches every needle points straight to Ro’s cellar, marking the basin’s heart.'
                : 'Cross the timber bridge over the Svetlushka to reach Aglaya’s cabin and the luminous hollow. Never rush through Pinewood; haste bends the trails.',
            ],
        relationshipDelta: { trust: 14, warmth: 8, secret: 14, caution: -8 },
        decisionHook: trust >= 38 ? { decisionId: 'forest_logging_pact', value: 'protected_grove', consequence: 'forest_pact_signed' } : undefined,
      };

    case 'aglaya_mokhovaya': {
      const specimens = world.regions.R03_GREAT_FOREST.discoveredCollections.col_aglaya_atlas?.length ?? 0;
      return {
        speakerName,
        lines: ru
          ? [
              specimens > 0
                ? `О, бесценные образцы! У тебя уже ${specimens} из находок для моего «Атласа живых корней»!`
                : 'Осторожнее под ногами — там редкий жёлтый мох! Аглая Моховая, миколог. Мы с дедом Пухлей ещё в «Горизонте-4» изучали здешнюю грибницу.',
              isWet || isEvening
                ? 'Посмотри на восток, в лощину! В сырость и сумерки биолюминесцентные споры горят ярче фонарей — Корневая память не чудовище, Гарр, а древний симбиоз, которому нужна живая забота.'
                : 'Загляни в Светящуюся лощину за моей хижиной, к Кольцу обратных берёз и на руины Верхних Ключей — там корни выходят ближе всего к солнцу.',
            ]
          : [
              specimens > 0
                ? `Oh, priceless specimens! You’ve already gathered ${specimens} entries for my Atlas of Living Roots!`
                : 'Watch your step—rare golden moss right there! Aglaya Mokhovaya, mycologist. Elder Pukhlya and I studied this mycelium back during Horizon-4.',
              isWet || isEvening
                ? 'Look east into the hollow! In dusk and dampness the bioluminescent spores glow brighter than lanterns—Root Memory is no monster, Garr, only an ancient symbiosis waiting to be healed.'
                : 'Explore the Luminous Hollow past my cabin, the Reverse Birches, and Upper Springs Ruins—that’s where the roots surface closest to daylight.',
            ],
        relationshipDelta: { trust: 14, warmth: 14, secret: 16 },
        unlockEventId: 'evt_forest_glowing_spores',
      };
    }

    case 'fyodor_smolin':
      return {
        speakerName,
        lines: ru
          ? [
              'Эй, береги сапоги — угольные кучи жаркие! Фёдор Смолин. Весь уголь для кузницы Марфы и пекарни Веры отсюда идёт.',
              trust >= 40
                ? 'В прошлом году нашёл у руин Верхних Ключей медную шкатулку 1848 года — там про «Долгую землю» написано. Отдам живых углей для зимнего фонаря, когда мороз сожмёт пруд!'
                : 'На юго-запад отсюда прямая лесовозная дорога в Старую деревню, а на юг за Лисьей гривой выйдешь к мельнице на Тихой Поляне.',
            ]
          : [
              'Watch your boots—the charcoal kilns run hot! Fyodor Smolin. Every sack of coal for Marfa’s forge and Vera’s ovens comes from right here.',
              trust >= 40
                ? 'Last autumn I found an 1848 copper box near Upper Springs Ruins speaking of the "Long Earth." Come winter, I’ll supply live hearth embers whenever frost seals your pond!'
                : 'Southwest leads straight down the logging road into Old Village, while south past Fox Ridge returns to Quiet Meadow’s windmill.',
            ],
        relationshipDelta: { trust: 14, warmth: 12, secret: 10 },
      };

    case 'alpha_vixen':
      return {
        speakerName,
        lines: ru
          ? [
              'Лиска с белым кончиком правого уха замирает на мшистом камне, настороженно шевелит ушами и тихо наклоняет голову, глядя прямо на тебя.',
              trust >= 35
                ? 'Не спеша она отходит на два шага к гранитному козырьку, открывая блестящий тайник с пуговицей кондуктора и старой биркой «17:00».'
                : 'Если не бежать и не делать резких движений, лесная стая перестаёт бояться и выводит к скрытым тропам.',
            ]
          : [
              'The red vixen with the white-tipped right ear pauses on a mossy boulder, swivels her ears, and tilts her head calmly toward you.',
              trust >= 35
                ? 'Unhurried, she steps aside from the granite overhang, revealing a glinting stash containing a conductor’s brass button and an old tag stamped "17:00."'
                : 'Walk calmly without sprinting and the forest pack learns to trust you, guiding you toward hidden trails.',
            ],
        relationshipDelta: { trust: 16, warmth: 14, caution: -14, secret: 10 },
        unlockEventId: 'evt_forest_fox_trail',
      };

    case 'arseny_vodov': {
      const grantsBoatNow = !world.inventory.hasBoat && trust >= 35;
      return {
        speakerName,
        lines: ru
          ? grantsBoatNow
            ? [
                'Держи ключи от причальной цепи и пару кедровых вёсел — твоя вёсельная лодка готова и просмолена на совесть!',
                'Теперь можешь идти не только паромом на Остров Ольховый, но и сам — к Камню Тишины и под Затонувший мыс, к Карстовому гроту.',
              ]
            : [
                isEvening
                  ? 'Зажигаю маячный фонарь на столбе — в осенний туман без живого огня на Зеркальное лучше не соваться.'
                  : 'Озеро не торопится, и ты не спеши. Я Арсений Водов, строю лодки и держу паром к Острову Ольховому.',
                trust >= 45
                  ? 'Вечером 17 октября 1994 года я слышал плеск вёсел в тумане — но нашёл две пустые лодки с сухими вёслами. На чердаке эллинга лежит судовой журнал с их маршрутом к Карстовому гроту.'
                  : highDrift
                    ? 'Слышишь, какой сегодня неестественный штиль? В такую тишину разговор с другого берега доносится за триста метров.'
                    : 'Можешь переправиться моим тросовым паромом на Остров Ольховый с причала. А как заслужишь доверие — соберу для тебя крепкую вёсельную лодку до Затонувшего мыса.',
              ]
          : grantsBoatNow
            ? [
                'Here is the mooring key and a pair of cedar oars—your tarred rowboat is ready on the water!',
                'Now you can cross not only by ferry to Alder Island, but row yourself to the Stone of Silence and Sunken Cape’s Karst Grotto.',
              ]
            : [
                isEvening
                  ? 'Lighting the beacon lantern—never push off onto Mirror Lake in autumn fog without a living flame.'
                  : 'The lake never hurries, so neither should you. I’m Captain Arseny Vodov—shipwright and ferryman to Alder Island.',
                trust >= 45
                  ? 'On October 17, 1994 I heard oars in the fog, yet found two empty skiffs with dry blades. Upstairs in my boathouse lies the logbook tracing their course to the Karst Grotto.'
                  : highDrift
                    ? 'Notice how unnatural the calm is today? On water this still, a whisper carries three hundred meters shore to shore.'
                    : 'Take my cable ferry from the pier to Alder Island anytime. Earn my trust and I’ll build you a sturdy rowboat for Sunken Cape.',
              ],
        relationshipDelta: { trust: 14, warmth: 12, secret: 10 },
        grantBoat: grantsBoatNow,
        unlockEventId: 'evt_lake_first_stream_day',
        unlockSecret: trust >= 45 ? 'vodov_1994_logbook' : undefined,
      };
    }

    case 'polina_zhemchugova':
      if (world.consequences.includes('mila_unmasked')) {
        return {
          speakerName,
          lines: ru
            ? [
                'Двадцать пятая чашка наконец обрела живую роспись, и Мила впервые за годы дышит без фарфоровой маски.',
                'Спасибо тебе, Гарр. Живой обжиг хранит тепло — а не застывшее горе.',
              ]
            : [
                'The twenty-fifth cup finally carries living glaze, and for the first time in years Mila breathes without her porcelain mask.',
                'Thank you, Garr. Living clay holds warmth—not frozen grief.',
              ],
          relationshipDelta: { trust: 6, warmth: 8 },
        };
      }
      return {
        speakerName,
        lines: ru
          ? [
              'Не стой на сквозняке у печи — сырая глина треснет. Полина Жемчугова. Из нашего каолина я лепила все двадцать четыре чашки для Милы.',
              trust >= 48
                ? 'Признаюсь тебе одному: фарфоровую маску Милы в 2016 году обожгла я — из жалости. Но 25-ю чашку оставила чисто-белой, чтобы ты помог ей снять маску навсегда.'
                : 'Мила — способная ученица, но за идеальной фарфоровой улыбкой человек задыхается. Загляни на сушильный стеллаж, там ждёт двадцать пятая чашка.',
            ]
          : [
              'Step out of the kiln draft or the wet clay will crack. Polina Zhemchugova. I threw all twenty-four cups on Mila’s shelf from this kaolin.',
              trust >= 48
                ? 'I’ll tell you alone: I fired Mila’s porcelain mask in 2016 out of pity. Yet I left the 25th cup pure white so you might help her take it off for good.'
                : 'Mila is gifted, yet behind a flawless porcelain smile a living person suffocates. Check my drying rack—the twenty-fifth cup waits there.',
            ],
        relationshipDelta: { trust: 14, warmth: 10, secret: 14 },
        unlockSecret: trust >= 48 ? 'polina_2016_mask_confession' : undefined,
        decisionHook:
          trust >= 48
            ? {
                decisionId: 'mila_mask_fate',
                value: 'unmasked',
                consequence: 'mila_unmasked',
              }
            : undefined,
      };

    case 'danila_shchukin':
      return {
        speakerName,
        lines: ru
          ? [
              'Тише, не спугни клёв... Я Данила Щукин. Знаю каждую яму и отмель Зеркального, от камышовых плёсов до карстового разлома.',
              trust >= 42
                ? 'На полке в коптильне у меня лежат трое карманных часов со дна — все встали на 17:00, но рядом с вещами с Тихой Поляны стрелки идут назад. Оттуда же, из глубины, вынесло и огромный зуб в ваш пруд.'
                : isWet
                  ? 'В туман и дождь со дна поднимаются странные вещи — старые ключи, бирки, часы. Приходи на дальний пирс с фонарём.'
                  : 'Мечтаю поймать Зеркального гольца над разломом. Загляни на косу — озеро сегодня чистое, как стекло.',
            ]
          : [
              'Easy now, don’t spook the bite… Danila Shchukin. I know every trench and shoal in Mirror Lake from the reed beds to the karst rift.',
              trust >= 42
                ? 'On my smokehouse shelf sit three pocket watches dredged from the bottom—all stopped at 17:00, ticking backward whenever artifacts from Quiet Meadow come near. That same deep current carried the giant tooth into your pond.'
                : isWet
                  ? 'Fog and rain stir up strange keepsakes from the lakebed—keys, tags, watches. Come out to the far pier with a lantern.'
                  : 'I still hope to hook the Mirror Char above the rift. Walk out along the spit—the lake is clear as glass today.',
            ],
        relationshipDelta: { trust: 14, warmth: 12, secret: 10 },
        unlockEventId: world.time.season === 'winter' ? 'evt_lake_frozen_crossing' : undefined,
        unlockSecret: trust >= 42 ? 'danila_three_1700_watches' : undefined,
      };

    case 'oksana_beregovaya':
      return {
        speakerName,
        lines: ru
          ? [
              'Добрый день, Гарр! Оксана Береговая, гидролог. Я измеряю уровень Зеркального, Восточного ручья и аномальные оттепели по всей Долине.',
              trust >= 44
                ? 'Только никому пока не говори: каждую полночь мой подводный гидрофон записывает подо дном ритмичный стук вязальных спиц и мягкий женский голос. Под Затонувшим мысом точно есть ход в Галерею корней.'
                : highDrift
                  ? 'Барометр снова падает при чистом небе — верный признак «Мягкого неба». Озеро, ручей и ваш пруд связаны под землёй напрямую.'
                  : 'На восточном обрыве при осеннем спаде воды обнажается Карстовый грот — если найдёшь лодку Водова, сможем нанести его на карту.',
            ]
          : [
              'Good day, Garr! Oksana Beregovaya, hydrologist. I track Mirror Lake’s water table, Eastern Brook, and the Valley’s anomalous thaws.',
              trust >= 44
                ? 'Keep this between us for now: every midnight my underwater hydrophone picks up the steady click of knitting needles and a gentle woman’s voice beneath the lakebed. There is definitely a passage under Sunken Cape into the Root Gallery.'
                : highDrift
                  ? 'The barometer is dropping under a clear sky again—classic "Soft Sky." The lake, brook, and your farm pond are hydraulically linked underground.'
                  : 'Along the eastern cliff, autumn low water exposes the Karst Grotto—once you have Vodov’s boat, we can chart it.',
            ],
        relationshipDelta: { trust: 14, warmth: 12, secret: 14 },
        unlockEventId: 'evt_lake_karst_low_water',
        unlockSecret: trust >= 44 ? 'oksana_midnight_hydrophone' : undefined,
      };

    case 'klavdia_streltsova':
      return {
        speakerName,
        lines: ru
          ? [
              'Проходи к самовару, путничек! Я Клавдия Стрельцова, бывший диспетчер Нижних Пасек. Закусочная «У Перевала» не закрывалась ни на один день с девяносто четвёртого.',
              trust >= 46
                ? 'В кассе у меня до сих пор лежит надорванный обратный билет — Николай сунул мне его 17 октября со словами «передай, если дорога закроется». Покажи его на платформе в пять часов.'
                : isEvening
                  ? 'Без десяти пять я всегда выхожу на платформу и завожу настенные часы. Иногда кажется, что за оползнем ещё гудит дизель старого «ПАЗа».'
                  : 'Отсюда на север — твоя Тихая Поляна, на запад по Мельничному — Бережки, а на восток по Озёрному волоку — Зеркальное озеро.',
            ]
          : [
              'Step up to the samovar, traveler! I’m Klavdia Streltsova, former dispatcher of Lower Apiaries. The diner hasn’t closed a single day since ’94.',
              trust >= 46
                ? 'Inside my register still sits the torn return ticket Conductor Nikolay pressed into my hand on October 17—"Pass this on if the road closes." Show it on the platform at 17:00.'
                : isEvening
                  ? 'At ten to five I always step onto the platform and wind the wall clock. Sometimes I swear I hear that old PAZ diesel behind the landslide.'
                  : 'North leads to your Quiet Meadow, west along Mill Road to Berezhki, and east over Lake Portage to Mirror Lake.',
            ],
        relationshipDelta: { trust: 14, warmth: 14, secret: 10 },
        unlockEventId: 'evt_highway_1700_bus_echo',
        unlockSecret: trust >= 46 ? 'klavdia_torn_return_ticket' : undefined,
      };

    case 'stepan_kolyosny':
      return {
        speakerName,
        lines: ru
          ? [
              'О, сосед с Поляны! Степан Колёсный, главный по гайкам, резине и единственному грузовику в Долине.',
              trust >= 46
                ? 'Скажу по секрету: дважды в густой туман на Южном перевале я подвозил молчаливого попутчика в кондукторской фуражке. Поможешь расчистить столб «0» — вернём Долине живую дорогу!'
                : 'Без моего бортового сюда ни соли, ни батареек не довезёшь. По вторникам и субботам пробиваюсь объездом за перевал — а по воскресеньям торгую на рынке в Бережках.',
            ]
          : [
              'Hey there, Meadow neighbor! Stepan Kolyosny—mechanic, trader, and driver of the Valley’s only truck.',
              trust >= 46
                ? 'Between us: twice in thick fog on Southern Pass I gave a lift to a silent passenger in a conductor’s cap. Help me clear Milepost "0" and we’ll reopen the road!'
                : 'Without my flatbed, nobody gets salt or batteries in here. Tuesdays and Saturdays I squeeze past the landslide—Sundays I trade on Berezhki square.',
            ],
        relationshipDelta: { trust: 14, warmth: 12, secret: 8 },
        unlockSecret: trust >= 46 ? 'stepan_phantom_passenger' : undefined,
        decisionHook:
          trust >= 46
            ? {
                decisionId: 'southern_pass_fate',
                value: 'cleared',
                consequence: 'pass_cleared',
              }
            : undefined,
      };

    case 'nikolay_conductor':
      return {
        speakerName,
        lines: ru
          ? [
              'Добрый вечер, пассажир. Билеты по описи 17:00 проверяет Николай Почтарь — рейс ещё не закрыт.',
              trust >= 32
                ? 'Одиннадцать фамилий в ведомости, одиннадцать писем до востребования. Если ты передашь весточку родным и закроешь путевой лист — Одиннадцать смогут наконец сойти с рейса.'
                : 'Не пугайся тумана на платформе. Мы просто ждём, пока кто-то живой честно поставит последний штемпель.',
            ]
          : [
              'Good evening, passenger. Conductor Nikolay checking the 17:00 manifest—the route is not yet closed.',
              trust >= 32
                ? 'Eleven names on the waybill, eleven letters held in trust. Deliver their farewells and close the ledger, and the Eleven may finally step off the bus.'
                : 'Do not fear the platform mist. We are only waiting for someone living to stamp the final waybill.',
            ],
        relationshipDelta: { trust: 16, warmth: 10, secret: 18 },
        unlockEventId: 'evt_highway_conductor_11',
        unlockSecret: 'conductor_11_manifest_truth',
        decisionHook:
          trust >= 32
            ? {
                decisionId: 'act2_bus_choice',
                value: 'release_eleven',
                consequence: 'eleven_released',
              }
            : undefined,
      };

    case 'lev_solovyov':
      return {
        speakerName,
        lines: ru
          ? [
              'Тише, послушай акустику каменной чаши... Я Лев Соловьёв. У всей Долины нынче затяжной ре-минорный гул — словно игла застряла на старой пластинке.',
              trust >= 44
                ? 'Я нашёл акустический закон снятия петли: если в орган-шарманку вставить живой интервал без повтора, Корневая память перестаёт крутить один и тот же такт.'
                : 'Настрой со мной барабан органа и собери старые пластинки Сквера — вернём Долине честный финал вальса.',
            ]
          : [
              'Listen to the stone amphitheater’s acoustics… I’m Maestro Lev Solovyov. The whole Valley hums in a stuck D-minor loop, like a needle caught in a groove.',
              trust >= 44
                ? 'I discovered how to lift the needle: place one living, non-repeating chord into the barrel organ and Root Memory stops looping the same bar.'
                : 'Help me tune the organ barrel and gather Quiet Square’s records so the waltz can finally end cleanly.',
            ],
        relationshipDelta: { trust: 14, warmth: 12, secret: 12 },
        unlockEventId: 'evt_park_waltz_retune',
        unlockSecret: trust >= 44 ? 'solovyov_waltz_unloop_key' : undefined,
      };

    case 'inna_steklova':
      return {
        speakerName,
        lines: ru
          ? [
              'Не двигайся секунду — свет в оранжерее сегодня как на плёнке 1966 года. Инна Стеклова, фотограф.',
              trust >= 44
                ? 'Покажу тебе красную папку из тёмной комнаты: на свежих кадрах за твоим плечом проявляется Наблюдатель, а у пруда — юная Вера Веснова. Это не призраки, а двойная экспозиция памяти.'
                : 'Загляни в Стеклянную оранжерею и Летний кинотеатр — старые кадры помнят то, о чём старожилы предпочитают молчать.',
            ]
          : [
              'Hold still a moment—the conservatory light looks straight out of 1966. Inna Steklova, photographer.',
              trust >= 44
                ? 'I’ll show you my red darkroom folder: fresh negatives reveal the Watcher behind you and young Vera by the pond. Not ghosts—double exposures of memory.'
                : 'Visit the Glass Conservatory and Summer Cinema—old film remembers what the elders keep quiet.',
            ],
        relationshipDelta: { trust: 14, warmth: 12, secret: 14 },
        unlockSecret: trust >= 44 ? 'inna_red_folder_exposures' : undefined,
      };

    case 'boris_karuselny':
      return {
        speakerName,
        lines: ru
          ? [
              'Эх, какая карусель была в пятьдесят четвёртом! Борис Карусельный — смотритель, резчик и хранитель старых фонарей «Тихого Сквера».',
              trust >= 42
                ? 'Зажжём фонари Сквера и запустим карусель на один живой круг! А заодно покажу тебе спрятанный в 1994 году одиннадцатый чемодан — в нём проявился рисунок твоего дома.'
                : 'Помоги восстановить ярмарочные фонари у карусели — пусть Сквер снова светится тёплым янтарём, а не сырым туманом.',
            ]
          : [
              'Ah, what a carousel she was back in ’54! Boris Karuselny—caretaker, woodcarver, and keeper of Quiet Square’s lanterns.',
              trust >= 42
                ? 'Let’s light the park lanterns and spin one living turn of the carousel! And I’ll show you the hidden eleventh suitcase from ’94—with a sketch of your house inside.'
                : 'Help restore the fairground lanterns around the carousel so Quiet Square glows warm again.',
            ],
        relationshipDelta: { trust: 14, warmth: 14, secret: 10 },
        unlockEventId: 'evt_park_lantern_festival',
        unlockSecret: trust >= 42 ? 'boris_suitcase_11_secret' : undefined,
        decisionHook:
          trust >= 42
            ? {
                decisionId: 'park_carousel_restored',
                value: 'lit',
                consequence: 'park_lights_restored',
              }
            : undefined,
      };

    case 'ksenia_lednyova':
      return {
        speakerName,
        lines: ru
          ? [
              'Ты поднялся на Седой Хребет! Я Ксения Леднёва, гляциолог и руководитель станции «Горизонт-4». Отсюда вся Долина видна как единая замкнутая система.',
              trust >= 40
                ? 'Я расшифровала вторую дорожку катушки 1986 года: прибор отца записал голос тётушки Ро из-под погреба. Открываю решётку Буровой штольни № 4 — теперь путь в Галерею корней (R08) свободен.'
                : 'Сейсмограф фиксирует ритмичный импульс под озером и твоей фермой. Собери керны 1978 года и кристалл Холодного Истока — и решим, что делать со штольней № 4.',
            ]
          : [
              'You made it up Hoarfrost Ridge! I’m Prof. Ksenia Lednyova, glaciologist at Horizon-4 Observatory. Up here the whole Valley reads like one living circuit.',
              trust >= 40
                ? 'I decoded the second track on the 1986 reel—my father’s recorder caught Aunt Ro’s voice beneath the cellar. I’m unlocking Borehole Shaft #4 so the northern way into the Root Gallery (R08) is open.'
                : 'My seismograph tracks a rhythmic pulse under Mirror Lake and your farm. Gather the 1978 cores and the Cold Source crystal and we’ll decide Shaft #4’s fate.',
            ],
        relationshipDelta: { trust: 16, warmth: 12, secret: 16 },
        unlockEventId: 'evt_north_tape_decode',
        unlockSecret: trust >= 40 ? 'ksenia_1986_voice_recording' : undefined,
        decisionHook:
          trust >= 40
            ? {
                decisionId: 'shaft_4_policy',
                value: 'opened',
                consequence: 'shaft_4_opened',
              }
            : undefined,
      };

    case 'vera_vesnova':
      return {
        speakerName,
        lines: ru
          ? [
              'Не бойся янтарного света, Гарр... Я Вера. Тётушка Ро всегда оставляла ужин на двоих, даже когда зима 1969 года закрыла лёд на Зеркальном.',
              'Спасибо, что дошёл до Сердцевины Живого Семени с живым теплом. Передай Ро, что дом больше не обязан бояться пустых зим — пора отпустить застывшую память и жить дальше.',
            ]
          : [
              'Do not fear the amber light, Garr… I am Vera. Aunt Ro always set supper for two, even after the winter of 1969 closed Mirror Lake’s ice.',
              'Thank you for bringing living warmth down to the Solstice Seed Core. Tell Ro the house no longer needs to fear empty winters—it is time to let frozen memory rest and live on.',
            ],
        relationshipDelta: { trust: 18, warmth: 20, secret: 20 },
        unlockEventId: 'evt_gallery_solstice_core',
        unlockSecret: 'vera_1969_sisters_farewell',
      };

    case 'garr':
      return {
        speakerName,
        lines: ru
          ? ['Спицы в кармане, двадцать один ряд на примете — и целая Долина вокруг, в которой у каждой тишины есть своя дата.']
          : ['Needles in pocket, twenty-one rows ahead—and a whole Valley where every silence carries a date.'],
        relationshipDelta: { trust: 2, memory: 4 },
      };

    case 'mila':
      return {
        speakerName,
        lines: ru
          ? [
              world.consequences.includes('mila_unmasked')
                ? 'Без маски воздух на Поляне пахнет иначе — и трава, и воск, и твоя репа кажутся настоящими. Спасибо, что не отвернулся.'
                : 'Улыбка держится на тонкой льняной тесёмочке, Гарр. Если доберёшься до гончарни Полины у озера — спроси её про двадцать пятую чашку.',
            ]
          : [
              world.consequences.includes('mila_unmasked')
                ? 'Without the mask the Meadow smells real—grass, beeswax, even your turnips. Thank you for staying.'
                : 'This smile hangs on a thin linen tie, Garr. If you reach Polina’s kiln by the lake, ask about the twenty-fifth cup.',
            ],
        relationshipDelta: { trust: 12, warmth: 14, secret: 10 },
      };

    case 'pukhlya':
      return {
        speakerName,
        lines: ru
          ? [
              'По средам воск в сотах шепчет громче обычного. Я ходил проводником ещё в семьдесят восьмом с отцом Ксении — и знал, что под погребом Ро хранится не зло, а незавершённое прощание.',
            ]
          : [
              'On Wednesdays the honeycomb whispers louder. I guided Ksenia’s father back in ’78—what lies beneath Ro’s cellar isn’t evil, only an unfinished goodbye.',
            ],
        relationshipDelta: { trust: 12, warmth: 10, secret: 12, memory: 8 },
      };

    case 'aunt_ro':
      return {
        speakerName,
        lines: ru
          ? [
              'Милый… я никуда не уезжала. Просто спустилась в тепло под погребом, чтобы зима 1969 года больше никого не забрала. Если ты здесь с живым светом — значит, пора выходить на крыльцо.',
            ]
          : [
              'Dear… I never left. I only went down into the cellar’s warmth so the winter of 1969 could take no one else. If you brought living light here, it is time to step back onto the porch.',
            ],
        relationshipDelta: { trust: 18, warmth: 20, memory: 20 },
      };

    case 'watcher':
      return {
        speakerName,
        lines: ru
          ? [
              'Тень на кромке леса не преследует тебя — она ждёт, вернётся ли хоть один автобус после 17:00 или Долина сама разомкнёт круг.',
            ]
          : [
              'The shadow at the treeline does not hunt you—it waits to see whether a single bus returns after 17:00 or whether the Valley breaks the circle itself.',
            ],
        relationshipDelta: { trust: 8, secret: 16, memory: 12 },
      };

    case 'seventh_hen':
      return {
        speakerName,
        lines: ru
          ? [
              'Седьмая курица склоняет голову — на кончиках её перьев мерцает сине-серебристая пряжа зимнего шарфа 1969 года.',
            ]
          : [
              'The Seventh Hen tilts her head—at the tips of her feathers glints the silver-blue wool of a 1969 winter scarf.',
            ],
        relationshipDelta: { trust: 10, warmth: 14, memory: 12 },
      };

    default:
      return {
        speakerName,
        lines: ru ? [def.identity.roleRu] : [def.identity.nameEn],
        relationshipDelta: { trust: 4, warmth: 4 },
      };
  }
}
