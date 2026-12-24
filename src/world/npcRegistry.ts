import {
  NPC_IDS,
  type GlobalWorldState,
  type NpcDefinition,
  type NpcId,
  type NpcPersistentState,
  type NpcScheduleSlot,
  type RegionId,
  type WeatherId,
  type WorldClock,
} from './types';

function slot(
  startMinute: number,
  endMinute: number,
  regionId: RegionId,
  locationLabelRu: string,
  x: number,
  y: number,
  z: number,
  activity: string,
  extra?: Pick<NpcScheduleSlot, 'seasons' | 'daysOfWeek' | 'indoorOnRain'>
): NpcScheduleSlot {
  return {
    startMinute,
    endMinute,
    regionId,
    locationLabelRu,
    position: { x, y, z },
    activity,
    ...extra,
  };
}

export const NPC_REGISTRY: Readonly<Record<NpcId, NpcDefinition>> = {
  // ===== GROUP A: QUIET MEADOW CORE (6) =====
  garr: {
    id: 'garr',
    identity: {
      fullNameRu: 'Гарр',
      shortNameRu: 'Гарр',
      nameEn: 'Garr',
      roleRu: 'Протагонист, приезжий реставратор и внучатый племянник тётушки Ро',
      ageLabel: '29 лет',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.76,
      rigKey: 'createGarrModel',
      visualMotifsRu: 'Соломенная шляпа с лавандой, объёмный свитер, комбинезон, штормовой плащ, фонарь',
    },
    homeRegion: 'R01_QUIET_MEADOW',
    homeLocationRu: 'Дом Ро (Тихая Поляна)',
    spawnPosition: { x: 0, y: 0, z: 2.0 },
    schedule: [slot(0, 1440, 'R01_QUIET_MEADOW', 'Дом Ро', 0, 0, 2, 'player_controlled')],
    behavior: {
      speechStyleRu: 'Коротко, наблюдательно, без пафоса',
      habitsRu: 'Ведёт полевой дневник, бережно обращается с вещами и животными',
      driftReactionRu: 'Замечает арифметические швы и решает судьбу Долины',
    },
    peerLinks: [
      { peerId: 'mila', bondRu: 'Соседка и хранительница 25-й чашки', propagationWeight: 0.35 },
      { peerId: 'pukhlya', bondRu: 'Наставник по пасеке и Долине', propagationWeight: 0.35 },
    ],
    goalsRu: 'Найти покой, выяснить судьбу тётушки Ро и решить будущее Долины',
    secretRu: 'В 2003 году семилетний Гарр уехал из Долины без прощания, забыв детский рисунок на чердаке',
    personalStory: {
      arcTitleRu: 'Возвращение на Тихую Поляну',
      stages: ['arrival', 'beyond_meadow', 'truth_of_1969_1994', 'root_gallery_choice'],
      mysteryLinkRu: 'Сквозной субъект выбора всех шести концовок',
    },
    initialRelationships: { trust: 50, warmth: 50, secret: 10, caution: 0, memory: 20 },
  },

  mila: {
    id: 'mila',
    identity: {
      fullNameRu: 'Мила',
      shortNameRu: 'Мила',
      nameEn: 'Mila',
      roleRu: 'Реставратор фарфора, садовница и соседка по Тихой Поляне',
      ageLabel: '31 год',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.66,
      rigKey: 'createMilaModel',
      visualMotifsRu: 'Пастельно-розовое платье, кружевной передник, фарфоровая маска с кинцуги, медная лейка',
    },
    homeRegion: 'R01_QUIET_MEADOW',
    homeLocationRu: 'Домик Милы (Тихая Поляна)',
    spawnPosition: { x: -7.5, y: 0, z: 1.6 },
    schedule: [
      slot(390, 540, 'R01_QUIET_MEADOW', 'Грядки у домика Милы', -7.5, 0, 1.6, 'watering_garden', { indoorOnRain: true }),
      slot(540, 720, 'R01_QUIET_MEADOW', 'Домик Милы (полка 25 чашек)', -9.8, 0, 0.5, 'arranging_teacups'),
      slot(720, 930, 'R04_LAKE_COUNTRY', 'Гончарная Полины Жемчуговой', 195, 1.5, 165, 'pottery_visit', { daysOfWeek: [1, 4] }),
      slot(720, 930, 'R02_OLD_VILLAGE', 'Воскресный рынок Бережков', -180, 2.0, 10, 'sunday_market', { daysOfWeek: [6] }),
      slot(720, 1140, 'R01_QUIET_MEADOW', 'Двор и прополка на Поляне', -6.8, 0, 3.2, 'tending_flowers', { indoorOnRain: true }),
      slot(1140, 1440, 'R01_QUIET_MEADOW', 'Домик Милы (чай при свечах)', -9.8, 0, 0.5, 'evening_tea'),
    ],
    behavior: {
      speechStyleRu: 'Певуче, заботливо; при высоком дрейфе повторяет «Доброе утро»',
      habitsRu: 'Ухаживает за чашками, защёлкивает подвал со сливовым вареньем снаружи',
      driftReactionRu: 'Замирает улыбкой к игроку и говорит «Привет, тётушка» в пустой воздух',
    },
    peerLinks: [
      { peerId: 'polina_zhemchugova', bondRu: 'Наставница по фарфору и маске', propagationWeight: 0.45 },
      { peerId: 'pukhlya', bondRu: 'Сосед по Тихой Поляне', propagationWeight: 0.25 },
      { peerId: 'aunt_ro', bondRu: 'Покровительница', propagationWeight: 0.3 },
    ],
    goalsRu: 'Уберечь Поляну от срыва памяти и сохранить уют для нового гостя',
    secretRu: '25-я чашка предназначена Гарру; за подвальной дверью спрятано треснувшее зеркало 2016 года',
    personalStory: {
      arcTitleRu: 'Золотой шов',
      stages: ['porcelain_smile', 'string_behind_ear', 'kiln_truth_2016', 'unmasked_living_face'],
      mysteryLinkRu: 'Снятие маски снижает локальный дрейф и открывает мирную концовку Солнцестояния',
    },
    initialRelationships: { trust: 32, warmth: 48, secret: 8, caution: 18, memory: 42 },
  },

  pukhlya: {
    id: 'pukhlya',
    identity: {
      fullNameRu: 'Афанасий Игнатьевич Пухля',
      shortNameRu: 'Дед Пухля',
      nameEn: 'Elder Pukhlya',
      roleRu: 'Мастер-пчеловод, хранитель воска среды и ветеран экспедиции «Горизонт-4»',
      ageLabel: '76 лет',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.72,
      rigKey: 'createPukhlyaModel',
      visualMotifsRu: 'Шляпа с сеткой, латунные очки, седая борода, овчинная куртка, кожаный фартук, дымарь',
    },
    homeRegion: 'R01_QUIET_MEADOW',
    homeLocationRu: 'Пасека Пухли (Тихая Поляна)',
    spawnPosition: { x: 11.4, y: 0, z: -4.2 },
    schedule: [
      slot(330, 510, 'R01_QUIET_MEADOW', 'Ульи Тихой Поляны', 11.4, 0, -4.2, 'tending_hives'),
      slot(510, 780, 'R01_QUIET_MEADOW', 'Мастерская воска', 13.8, 0, -6.5, 'working_beeswax'),
      slot(810, 990, 'R02_OLD_VILLAGE', 'Кузница Марфы и дом Игната', -210, 4.0, 20, 'visiting_village', { daysOfWeek: [2, 6] }),
      slot(810, 1140, 'R01_QUIET_MEADOW', 'Пасека и берег пруда', 10.2, 0, 1.5, 'apiary_patrol', { indoorOnRain: true }),
      slot(1140, 1440, 'R01_QUIET_MEADOW', 'Дом Пухли (свечи и чай)', 13.8, 0, -6.5, 'evening_rest'),
    ],
    behavior: {
      speechStyleRu: 'Ворчливо, мудро, метафорами пчеловода',
      habitsRu: 'Считает вылеты пчёл, по средам раздаёт тёплый воск, держит дымарь наготове',
      driftReactionRu: 'Запирает ставни до рассвета и предостерегает не глотать «железный мёд»',
    },
    peerLinks: [
      { peerId: 'aglaya_mokhovaya', bondRu: 'Коллега по экспедиции 1974–1986 гг.', propagationWeight: 0.45 },
      { peerId: 'ignat_gromov', bondRu: 'Старый друг-спорщик из Бережков', propagationWeight: 0.3 },
      { peerId: 'ksenia_lednyova', bondRu: 'Дочь профессора Леднёва (настороженное уважение)', propagationWeight: 0.2 },
    ],
    goalsRu: 'Передать понимание тихого труда Гарру и не допустить бездумного вскрытия штольни № 4',
    secretRu: 'Спрятал катушку профессора Леднёва 1986 года под воском на старых Нижних Пасеках',
    personalStory: {
      arcTitleRu: 'Воск среды',
      stages: ['reading_comb_letters', 'horizon4_past', 'hidden_reel_apiaries', 'reconciliation_with_ksenia'],
      mysteryLinkRu: 'Связывает бытовую традицию Тихой Поляны с научной историей Северной обсерватории',
    },
    initialRelationships: { trust: 28, warmth: 35, secret: 12, caution: 30, memory: 45 },
  },

  aunt_ro: {
    id: 'aunt_ro',
    identity: {
      fullNameRu: 'Розалия Андреевна Веснова',
      shortNameRu: 'Тётушка Ро',
      nameEn: 'Aunt Ro',
      roleRu: 'Хозяйка Тихой Поляны и хранительница Договора 21 ряда',
      ageLabel: '88 лет',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.62,
      rigKey: 'aunt_ro_elder_rig',
      visualMotifsRu: 'Тёмно-синий кардиган 21 ряда, тёплая шаль, деревянные спицы, мягкий янтарный свет',
    },
    homeRegion: 'R01_QUIET_MEADOW',
    homeLocationRu: 'За дверью Погреба / Сердцевина Галереи корней',
    spawnPosition: { x: 0, y: -28, z: 2 },
    schedule: [slot(0, 1440, 'R08_ROOT_GALLERY', 'Зал тёплого очага (Сердцевина)', 0, -28, 2, 'holding_warmth_vigil')],
    behavior: {
      speechStyleRu: 'Нежно, терпеливо, с интонациями старой сказочницы',
      habitsRu: 'Отвечает одной строкой «милый», вяжет ровный ритм в подземном тепле',
      driftReactionRu: 'Удерживает ядро Корневой памяти, чтобы дать Гарру время на свободный выбор',
    },
    peerLinks: [
      { peerId: 'vera_vesnova', bondRu: 'Погибшая младшая сестра (1969)', propagationWeight: 0.6 },
      { peerId: 'pukhlya', bondRu: 'Союзник по Договору 21 ряда', propagationWeight: 0.35 },
      { peerId: 'mila', bondRu: 'Ученица и соседка', propagationWeight: 0.3 },
    ],
    goalsRu: 'Дать Гарру свободу выбора без принудительной привязки к ферме',
    secretRu: 'Добровольно ушла «в тепло» за погреб, чтобы притормозить срыв памяти после своей старости',
    personalStory: {
      arcTitleRu: 'Двадцать первый ряд',
      stages: ['morning_letters', 'ro_apprentice_ledger', 'decoded_tape_1969', 'core_reunion'],
      mysteryLinkRu: 'Центральный эмоциональный узел всех шести концовок',
    },
    initialRelationships: { trust: 45, warmth: 65, secret: 15, caution: 10, memory: 80 },
  },

  watcher: {
    id: 'watcher',
    identity: {
      fullNameRu: 'Семён Крайний (Наблюдатель)',
      shortNameRu: 'Наблюдатель',
      nameEn: 'The Watcher',
      roleRu: 'Бывший землемер 1994 года, пограничный силуэт на Дозорном гребне',
      ageLabel: '42 года (на 1994 г.)',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.98,
      rigKey: 'createEdgeSilhouetteGroup',
      visualMotifsRu: 'Высокое тёмно-угольное пальто с пелериной, широкополая шляпа, силуэт на кромке',
    },
    homeRegion: 'R01_QUIET_MEADOW',
    homeLocationRu: 'Дозорный гребень и границы Долины',
    spawnPosition: { x: -46, y: 2.15, z: -16 },
    schedule: [
      slot(0, 420, 'R01_QUIET_MEADOW', 'Дозорный гребень', -46, 2.15, -16, 'surveying_ridge'),
      slot(420, 960, 'R03_GREAT_FOREST', 'Кромка обратных берёз', 18, 15, -365, 'marking_boundary'),
      slot(960, 1140, 'R05_OLD_HIGHWAY', 'Оползень столба «0» (17:00)', 4, 17.5, 405, 'watching_pass'),
      slot(1140, 1440, 'R01_QUIET_MEADOW', 'Межевой каирн и гребень', -18, 0.85, 30, 'night_boundary_watch'),
    ],
    behavior: {
      speechStyleRu: 'Молчалив; в III–IV акте говорит тихим шёпотом, похожим на шорох кальки',
      habitsRu: 'Сверяет границы межи и отступает за деревья при резком приближении в Акте I',
      driftReactionRu: 'Удерживает Третий дом вне миникарты, отделяя реальность от эха',
    },
    peerLinks: [
      { peerId: 'nikolay_conductor', bondRu: 'Попутчик по рейсу 17:00 (1994)', propagationWeight: 0.4 },
      { peerId: 'efim_voronov', bondRu: 'Лесник, оставляющий ему компас', propagationWeight: 0.25 },
    ],
    goalsRu: 'Завершить карту реальных границ Долины, чтобы люди больше не пропадали на переходе',
    secretRu: 'Один из Одиннадцати, застрявший на границе восприятия со своим планшетом',
    personalStory: {
      arcTitleRu: 'Недочерченная межа',
      stages: ['ridge_sightings', 'six_survey_stakes', 'ridge_dialogue', 'boundary_release'],
      mysteryLinkRu: 'Объясняет оптическую границу Долины и отсутствие Третьего дома на миникарте',
    },
    initialRelationships: { trust: 10, warmth: 10, secret: 20, caution: 45, memory: 90 },
  },

  seventh_hen: {
    id: 'seventh_hen',
    identity: {
      fullNameRu: 'Седьмая («Пряденая»)',
      shortNameRu: 'Седьмая курица',
      nameEn: 'The Seventh Hen',
      roleRu: 'Живой пограничный якорь Тихой Поляны из зимнего шарфа Веры',
      ageLabel: 'Вне возраста',
      isHuman: false,
      isSecret: false,
    },
    appearance: {
      heightMeters: 0.48,
      rigKey: 'coop_seventh_hen',
      visualMotifsRu: 'Крупнее остальных шести кур, сине-серебристый отлив пера, не отражается в стекле',
    },
    homeRegion: 'R01_QUIET_MEADOW',
    homeLocationRu: 'Курятник и почтовый ящик Тихой Поляны',
    spawnPosition: { x: 8.6, y: 0, z: -0.8 },
    schedule: [
      slot(360, 1080, 'R01_QUIET_MEADOW', 'Двор у почтового ящика и пруда', 3.2, 0, 5.4, 'watching_lane'),
      slot(1080, 1440, 'R01_QUIET_MEADOW', 'Седьмой насест в курятнике', 9.5, 0, -1.5, 'coop_vigil'),
    ],
    behavior: {
      speechStyleRu: 'Немая; на пике дрейфа ведёт хоровой шёпот кур',
      habitsRu: 'Не убегает от Гарра, оставляет ежедневную царапину на стене курятника',
      driftReactionRu: 'Собирает шесть кур в тихий круг в сумерках и указывает путь к пруду',
    },
    peerLinks: [
      { peerId: 'aunt_ro', bondRu: 'Создательница якоря', propagationWeight: 0.5 },
      { peerId: 'vera_vesnova', bondRu: 'Шарф-первоисточник 1969 г.', propagationWeight: 0.5 },
    ],
    goalsRu: 'Оберегать границу между шестью живыми птицами и подземной памятью',
    secretRu: 'Сплетена вокруг зимнего шарфа погибшей Веры; её перо открывает Алтарь Семи Перьев',
    personalStory: {
      arcTitleRu: 'Семь на шесть мест',
      stages: ['window_count_five', 'seventh_feather_gift', 'pond_guidance', 'gate_release_choice'],
      mysteryLinkRu: 'Ключ к концовкам seventh и solstice',
    },
    initialRelationships: { trust: 25, warmth: 30, secret: 20, caution: 20, memory: 85 },
  },

  // ===== GROUP B: OLD VILLAGE / BEREZHKI (5) =====
  marfa_kovalchuk: {
    id: 'marfa_kovalchuk',
    identity: {
      fullNameRu: 'Марфа Ковальчук',
      shortNameRu: 'Марфа',
      nameEn: 'Marfa Kovalchuk',
      roleRu: 'Кузнец, слесарь и литейщица малых колоколов',
      ageLabel: '54 года',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.73,
      rigKey: 'npc_marfa_smith',
      visualMotifsRu: 'Кожаный кузнечный фартук, косынка, закалённые в саже рукава, крепкие руки',
    },
    homeRegion: 'R02_OLD_VILLAGE',
    homeLocationRu: 'Кузница на южном въезде в Бережки',
    spawnPosition: { x: -150, y: 2.0, z: 68 },
    schedule: [
      slot(420, 780, 'R02_OLD_VILLAGE', 'Горн кузницы', -150, 2.0, 68, 'forging_iron'),
      slot(780, 870, 'R02_OLD_VILLAGE', 'Пекарня Веры', -188, 2.2, -8, 'lunch_with_vera'),
      slot(870, 1110, 'R02_OLD_VILLAGE', 'Слесарня кузницы', -150, 2.0, 68, 'repairing_tools'),
      slot(600, 960, 'R02_OLD_VILLAGE', 'Воскресный рынок', -180, 2.0, 10, 'sunday_market', { daysOfWeek: [6] }),
      slot(1110, 1440, 'R02_OLD_VILLAGE', 'Крыльцо кузницы', -148, 2.0, 70, 'evening_rest'),
    ],
    behavior: {
      speechStyleRu: 'Прямолинейно, громко, без недомолвок',
      habitsRu: 'Вытирает ладони о фартук, бьёт в наковальню, разгоняя липкую тишину',
      driftReactionRu: 'Проверяет замки и ворчит на «фарфоровые игры» Поляны',
    },
    peerLinks: [
      { peerId: 'vera_sinitsyna', bondRu: 'Близкая подруга', propagationWeight: 0.4 },
      { peerId: 'tihon_beryozov', bondRu: 'Напарник по стройке', propagationWeight: 0.35 },
      { peerId: 'fyodor_smolin', bondRu: 'Поставщик древесного угля', propagationWeight: 0.3 },
    ],
    goalsRu: 'Укрепить хозяйство Бережков и отлить новый колокол для замолчавшей звонницы',
    secretRu: 'Её брат был среди Одиннадцати; 33 гвоздя в сарае Ро — её ежегодный счёт лет',
    personalStory: {
      arcTitleRu: 'Голос звонницы',
      stages: ['charcoal_order', '33_nails_confession', 'bronze_bell_casting', 'noon_chime_restored'],
      mysteryLinkRu: 'Полуденный звон колокола физически снижает дрейф Корневой памяти в Долине',
    },
    initialRelationships: { trust: 25, warmth: 25, secret: 5, caution: 20, memory: 25 },
  },

  ignat_gromov: {
    id: 'ignat_gromov',
    identity: {
      fullNameRu: 'Игнат Петрович Громов',
      shortNameRu: 'Игнат Громов',
      nameEn: 'Ignat Gromov',
      roleRu: 'Почтмейстер на пенсии и хранитель архива писем 1994 года',
      ageLabel: '79 лет',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.68,
      rigKey: 'npc_ignat_postmaster',
      visualMotifsRu: 'Синяя форменная жилетка, нарукавники, очки на цепочке, чернила штемпеля на пальцах',
    },
    homeRegion: 'R02_OLD_VILLAGE',
    homeLocationRu: 'Дом-хранилище на Верхней террасе Бережков',
    spawnPosition: { x: -270, y: 10.5, z: -45 },
    schedule: [
      slot(450, 660, 'R02_OLD_VILLAGE', 'Архив писем', -270, 10.5, -45, 'sorting_old_mail'),
      slot(660, 780, 'R02_OLD_VILLAGE', 'Обход почтовых ящиков', -190, 2.5, 12, 'checking_mailboxes'),
      slot(840, 1020, 'R05_OLD_HIGHWAY', 'Полустанок Нижние Пасеки', -18, 0, 195, 'visiting_klavdia', { daysOfWeek: [0, 3] }),
      slot(780, 1440, 'R02_OLD_VILLAGE', 'Архив при настольной лампе', -270, 10.5, -45, 'reading_ledgers'),
    ],
    behavior: {
      speechStyleRu: 'Педантично, канцелярскими оборотами («под расписку», «по описи»)',
      habitsRu: 'Сверяется с книжкой, при вопросах о 1994 годе прижимает папку к груди',
      driftReactionRu: 'Начинает пересчитывать билеты 17 октября, путая календарный день',
    },
    peerLinks: [
      { peerId: 'klavdia_streltsova', bondRu: 'Свидетельница вечера 17.10.1994', propagationWeight: 0.45 },
      { peerId: 'pukhlya', bondRu: 'Старый друг-спорщик', propagationWeight: 0.3 },
      { peerId: 'nikolay_conductor', bondRu: 'Пропавший ученик-почтарь', propagationWeight: 0.35 },
    ],
    goalsRu: 'Уберечь село от боли и дождаться весточки из города об Одиннадцати',
    secretRu: 'В сундуке хранит 11 неотправленных писем-прощаний, расписание 1994 года и купчую Третьего дома',
    personalStory: {
      arcTitleRu: 'До востребования',
      stages: ['mailbox_rounds', 'sealed_chest_1994', 'sorting_eleven_letters', 'deliver_or_seal_choice'],
      mysteryLinkRu: 'Ключ к судьбе Одиннадцати и конфликту «право знать правду vs бережное молчание»',
    },
    initialRelationships: { trust: 18, warmth: 20, secret: 5, caution: 40, memory: 60 },
  },

  vera_sinitsyna: {
    id: 'vera_sinitsyna',
    identity: {
      fullNameRu: 'Вера Синицына',
      shortNameRu: 'Вера',
      nameEn: 'Vera Sinitsyna',
      roleRu: 'Пекарь, травница и душа Воскресного рынка Бережков',
      ageLabel: '46 лет',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.65,
      rigKey: 'npc_vera_baker',
      visualMotifsRu: 'Белый поварской платок, льняной передник в муке, зелёная шерстяная юбка, плетёная корзина',
    },
    homeRegion: 'R02_OLD_VILLAGE',
    homeLocationRu: 'Пекарня «Тёплый каравай» (Бережки)',
    spawnPosition: { x: -188, y: 2.2, z: -8 },
    schedule: [
      slot(300, 540, 'R02_OLD_VILLAGE', 'Печь пекарни', -188, 2.2, -8, 'baking_bread'),
      slot(540, 960, 'R02_OLD_VILLAGE', 'Лавка пекарни', -186, 2.2, -6, 'running_bakery'),
      slot(600, 960, 'R02_OLD_VILLAGE', 'Воскресный рынок', -180, 2.0, 10, 'hosting_sunday_market', { daysOfWeek: [6] }),
      slot(990, 1110, 'R02_OLD_VILLAGE', 'Западные луга', -310, 6.0, 35, 'gathering_herbs', { indoorOnRain: true }),
      slot(1110, 1440, 'R02_OLD_VILLAGE', 'Пекарня (вечерний чай)', -188, 2.2, -8, 'evening_tea'),
    ],
    behavior: {
      speechStyleRu: 'Живо, тепло, с долинскими поговорками',
      habitsRu: 'Угощает Гарра тёплой булкой, замечает нестыковки в численности села',
      driftReactionRu: 'Собирает соседей на живой ужин, чтобы развеять тревогу',
    },
    peerLinks: [
      { peerId: 'marfa_kovalchuk', bondRu: 'Лучшая подруга', propagationWeight: 0.4 },
      { peerId: 'zoya_lapina', bondRu: 'Младшая подруга и союзница', propagationWeight: 0.35 },
      { peerId: 'danila_shchukin', bondRu: 'Поставщик рыбы для пирогов', propagationWeight: 0.2 },
    ],
    goalsRu: 'Возродить живые праздники, кулинарию и смех в Бережках',
    secretRu: 'По октябрьским субботам носит лишний каравай на кладбище для отца подруги (Семёна Крайнего)',
    personalStory: {
      arcTitleRu: 'Книга рецептов Долины',
      stages: ['first_loaf', 'regional_recipes', 'missing_october_loaf', 'autumn_feast_revived'],
      mysteryLinkRu: 'Раскрывает человеческую связь Бережков с Наблюдателем и укрепляет общину',
    },
    initialRelationships: { trust: 35, warmth: 55, secret: 10, caution: 12, memory: 25 },
  },

  tihon_beryozov: {
    id: 'tihon_beryozov',
    identity: {
      fullNameRu: 'Тихон Берёзов',
      shortNameRu: 'Тихон',
      nameEn: 'Tikhon Beryozov',
      roleRu: 'Плотник, столяр и строитель Долины',
      ageLabel: '61 год',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.8,
      rigKey: 'npc_tihon_carpenter',
      visualMotifsRu: 'Холщовый жилет, карандаш за ухом, пояс со стамесками и складным метром, кепка',
    },
    homeRegion: 'R02_OLD_VILLAGE',
    homeLocationRu: 'Столярная верфь (Бережки)',
    spawnPosition: { x: -245, y: 3.0, z: -20 },
    schedule: [
      slot(420, 720, 'R02_OLD_VILLAGE', 'Верстак столярки', -245, 3.0, -20, 'woodworking'),
      slot(750, 930, 'R01_QUIET_MEADOW', 'Осмотр построек Поляны', -6.5, 0, -4.5, 'inspecting_timber', { daysOfWeek: [1] }),
      slot(750, 930, 'R04_LAKE_COUNTRY', 'Верфь капитана Водова', 135, 0.4, 32, 'helping_boatyard', { daysOfWeek: [3] }),
      slot(750, 930, 'R06_ABANDONED_PARK', 'Карусель Бориса', 225, 6.5, -290, 'inspecting_carousel', { daysOfWeek: [5] }),
      slot(960, 1440, 'R02_OLD_VILLAGE', 'Мастерская Тихона', -245, 3.0, -20, 'taking_build_orders'),
    ],
    behavior: {
      speechStyleRu: 'Обстоятельно, неторопливо, через породы дерева и точность стыков',
      habitsRu: 'Проводит ладонью по срубу, при появлении Третьего дома измеряет венцы рулеткой',
      driftReactionRu: 'Узнаёт свои зарубки 1989 года и требует объяснения, откуда взялся дом',
    },
    peerLinks: [
      { peerId: 'arseny_vodov', bondRu: 'Старый товарищ по дереву и лодкам', propagationWeight: 0.35 },
      { peerId: 'marfa_kovalchuk', bondRu: 'Союзница по ремонту села', propagationWeight: 0.35 },
      { peerId: 'boris_karuselny', bondRu: 'Коллега-реставратор', propagationWeight: 0.25 },
    ],
    goalsRu: 'Починить пустующие дома Бережков, усадьбу Гарра и передать чертежи северных срубов',
    secretRu: 'В 1990 году разбирал брошенный дом Морозовых и хранит его обмеры — точно совпадающие с Третьим домом',
    personalStory: {
      arcTitleRu: 'Зарубки на венцах',
      stages: ['farm_repairs', 'village_renovation', 'third_house_blueprint_1989', 'living_threshold'],
      mysteryLinkRu: 'Физически доказывает механизм материализации Третьего дома из памяти 1989 года',
    },
    initialRelationships: { trust: 30, warmth: 32, secret: 8, caution: 18, memory: 22 },
  },

  zoya_lapina: {
    id: 'zoya_lapina',
    identity: {
      fullNameRu: 'Зоя Лапина',
      shortNameRu: 'Зоя',
      nameEn: 'Zoya Lapina',
      roleRu: 'Молодая ткачиха, красильщица и реформатор Бережков',
      ageLabel: '24 года',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.67,
      rigKey: 'npc_zoya_weaver',
      visualMotifsRu: 'Короткая стрижка, синие от вайды пальцы, вышитая льняная рубаха, сумка с пряжей',
    },
    homeRegion: 'R02_OLD_VILLAGE',
    homeLocationRu: 'Ткацкая мастерская (Бережки)',
    spawnPosition: { x: -215, y: 2.5, z: 22 },
    schedule: [
      slot(480, 720, 'R02_OLD_VILLAGE', 'Ткацкий станок', -215, 2.5, 22, 'weaving_loom'),
      slot(750, 960, 'R03_GREAT_FOREST', 'Сбор красильных трав в Бору', -110, 10, -140, 'foraging_dyes', { daysOfWeek: [1, 4], indoorOnRain: true }),
      slot(750, 960, 'R04_LAKE_COUNTRY', 'Озёрный берег (ольха и травы)', 160, 1.0, 90, 'foraging_dyes', { daysOfWeek: [2], indoorOnRain: true }),
      slot(990, 1440, 'R02_OLD_VILLAGE', 'Мастерская и красильня', -215, 2.5, 22, 'dyeing_wool'),
    ],
    behavior: {
      speechStyleRu: 'Энергично, современно, увлечённо',
      habitsRu: 'Показывает образцы нитей на свет, распускает по утрам лишние «ночные» стежки на станке',
      driftReactionRu: 'Упрямо сопротивляется застыванию села, придумывая новые живые орнаменты',
    },
    peerLinks: [
      { peerId: 'stepan_kolyosny', bondRu: 'Союзник за открытие перевала и торговлю', propagationWeight: 0.45 },
      { peerId: 'inna_steklova', bondRu: 'Подруга из Парка', propagationWeight: 0.35 },
      { peerId: 'oksana_beregovaya', bondRu: 'Подруга-ровесница', propagationWeight: 0.3 },
    ],
    goalsRu: 'Возродить ткачество, сшить тёплую одежду для Северных земель и оживить связь с внешним миром',
    secretRu: 'На её старом станке осталась основа 1994 года, по ночам повторяющая 21-рядный узор Гарра',
    personalStory: {
      arcTitleRu: 'Живая нить',
      stages: ['natural_dyes', 'northern_warm_coat', 'ghost_loom_pattern', 'new_valley_craft'],
      mysteryLinkRu: 'Показывает разницу между живым творческим ремеслом и механическим повтором памяти',
    },
    initialRelationships: { trust: 38, warmth: 45, secret: 10, caution: 8, memory: 15 },
  },

  // ===== GROUP C: GREAT FOREST (4) =====
  efim_voronov: {
    id: 'efim_voronov',
    identity: {
      fullNameRu: 'Ефим Воронов',
      shortNameRu: 'Лесник Ефим',
      nameEn: 'Forester Efim',
      roleRu: 'Лесничий, следопыт и хранитель границ Большого леса',
      ageLabel: '58 лет',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.83,
      rigKey: 'npc_efim_forester',
      visualMotifsRu: 'Болотная суконная куртка, шерстяная шапка, сучкорез, кожаная карта-планшет',
    },
    homeRegion: 'R03_GREAT_FOREST',
    homeLocationRu: 'Заимка лесника (Большой лес)',
    spawnPosition: { x: -85, y: 11, z: -195 },
    schedule: [
      slot(330, 690, 'R03_GREAT_FOREST', 'Обход просек и Лисьей гривы', -120, 13.5, -120, 'patrolling_forest'),
      slot(720, 870, 'R03_GREAT_FOREST', 'Заимка лесника', -85, 11, -195, 'mending_boardwalks'),
      slot(900, 1140, 'R03_GREAT_FOREST', 'Кольцо обратных берёз и северный склон', 18, 15, -365, 'boundary_patrol'),
      slot(1140, 1440, 'R03_GREAT_FOREST', 'Заимка (лесной журнал)', -85, 11, -195, 'writing_forest_log'),
    ],
    behavior: {
      speechStyleRu: 'Негромко, экономно, с глубоким уважением к тишине леса',
      habitsRu: 'Ходит бесшумно, прислушивается к птицам и указывает тропы коротким кивком',
      driftReactionRu: 'Усиливает обходы Кольца обратных берёз и следит за поведением лис',
    },
    peerLinks: [
      { peerId: 'alpha_vixen', bondRu: 'Взаимное уважение с вожаком лис', propagationWeight: 0.4 },
      { peerId: 'aglaya_mokhovaya', bondRu: 'Присматривает за её хижиной', propagationWeight: 0.35 },
      { peerId: 'fyodor_smolin', bondRu: 'Давний спор о границах вырубки', propagationWeight: -0.2 },
    ],
    goalsRu: 'Защитить лес, зверей и уберечь жителей от заблудившихся троп обратных берёз',
    secretRu: 'Оставляет Наблюдателю компас на пне у Дозорного гребня — стрелка всегда встаёт на Погреб Ро',
    personalStory: {
      arcTitleRu: 'Тропа, которой не было вчера',
      stages: ['fox_tracks', 'logging_compromise', 'watcher_compass', 'safe_northern_pass'],
      mysteryLinkRu: 'Открывает безопасный путь на Северные земли и подтверждает личность Наблюдателя',
    },
    initialRelationships: { trust: 22, warmth: 20, secret: 10, caution: 35, memory: 35 },
  },

  aglaya_mokhovaya: {
    id: 'aglaya_mokhovaya',
    identity: {
      fullNameRu: 'Аглая Моховая',
      shortNameRu: 'Аглая',
      nameEn: 'Aglaya Mokhovaya',
      roleRu: 'Миколог, ботанический иллюстратор, ветеран экспедиции «Горизонт-4»',
      ageLabel: '67 лет',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.62,
      rigKey: 'npc_aglaya_mycologist',
      visualMotifsRu: 'Седые кудри со спицей, круглые очки, вязаный жилет, этюдник, лупа и корзинка',
    },
    homeRegion: 'R03_GREAT_FOREST',
    homeLocationRu: 'Микологическая хижина (Большой лес)',
    spawnPosition: { x: 42, y: 9.5, z: -260 },
    schedule: [
      slot(420, 720, 'R03_GREAT_FOREST', 'Моховые лощины Бора', 30, 9.0, -240, 'collecting_fungi'),
      slot(750, 1020, 'R03_GREAT_FOREST', 'Хижина Аглаи (акварель)', 42, 9.5, -260, 'painting_atlas'),
      slot(1050, 1200, 'R03_GREAT_FOREST', 'Светящаяся грибная лощина', 58, 10.5, -295, 'observing_bioluminescence'),
      slot(1200, 1440, 'R03_GREAT_FOREST', 'Хижина Аглаи', 42, 9.5, -260, 'cataloging_spores'),
    ],
    behavior: {
      speechStyleRu: 'Поэтично-научно, увлечённо, чуть рассеянно',
      habitsRu: 'Сидит на корточках с лупой у коряг, забывая про дождь',
      driftReactionRu: 'Восхищается вспышками светящихся спор и спешит дорисовать живые корни',
    },
    peerLinks: [
      { peerId: 'pukhlya', bondRu: 'Соратник по 1978–1986 гг.', propagationWeight: 0.45 },
      { peerId: 'oksana_beregovaya', bondRu: 'Научная подопечная', propagationWeight: 0.35 },
      { peerId: 'ksenia_lednyova', bondRu: 'Дочь бывшего руководителя экспедиции', propagationWeight: 0.25 },
    ],
    goalsRu: 'Завершить «Атлас живых корней» и вылечить экосистему мирным симбиозом',
    secretRu: 'Нашла первый Розовый росток в 1983 г. и знает рецепт защитного настоя для Галереи корней',
    personalStory: {
      arcTitleRu: 'Атлас светящихся спор',
      stages: ['twelve_fungi', 'horizon4_memories', 'meeting_ksenia', 'symbiosis_tincture'],
      mysteryLinkRu: 'Даёт биологический ключ к исцелению Корневой памяти (концовка solstice)',
    },
    initialRelationships: { trust: 32, warmth: 42, secret: 15, caution: 15, memory: 50 },
  },

  fyodor_smolin: {
    id: 'fyodor_smolin',
    identity: {
      fullNameRu: 'Фёдор Смолин',
      shortNameRu: 'Фёдор',
      nameEn: 'Fyodor Smolin',
      roleRu: 'Углежог, дровосек и поставщик топлива для Долины',
      ageLabel: '49 лет',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.82,
      rigKey: 'npc_fyodor_charcoal',
      visualMotifsRu: 'Прокопчённая фуфайка, толстые рукавицы, щетина, сажа на скулах, топор',
    },
    homeRegion: 'R03_GREAT_FOREST',
    homeLocationRu: 'Угольная поляна (Большой лес)',
    spawnPosition: { x: -165, y: 8, z: -170 },
    schedule: [
      slot(360, 780, 'R03_GREAT_FOREST', 'Угольные кучи', -165, 8, -170, 'burning_charcoal'),
      slot(810, 1020, 'R02_OLD_VILLAGE', 'Доставка угля в кузницу Марфы', -150, 2.0, 68, 'delivering_charcoal', { daysOfWeek: [0, 2, 4] }),
      slot(810, 1020, 'R01_QUIET_MEADOW', 'Доставка дров на Поляну', -4, 0, -14, 'delivering_firewood', { daysOfWeek: [3] }),
      slot(1050, 1440, 'R03_GREAT_FOREST', 'Костёр на Угольной поляне', -165, 8, -170, 'tending_night_fire'),
    ],
    behavior: {
      speechStyleRu: 'Шумно, добродушно, чуть суеверно',
      habitsRu: 'Хлопает рукавицами, сбивая золу, никогда не гасит ночной костёр',
      driftReactionRu: 'Подкидывает побольше берёзовых поленьев, когда полые стволы «начинают шептать»',
    },
    peerLinks: [
      { peerId: 'marfa_kovalchuk', bondRu: 'Главный заказчик угля', propagationWeight: 0.35 },
      { peerId: 'stepan_kolyosny', bondRu: 'Приятель по перевозкам', propagationWeight: 0.25 },
      { peerId: 'efim_voronov', bondRu: 'Спор о вырубке у обратных берёз', propagationWeight: -0.2 },
    ],
    goalsRu: 'Обеспечить Долину топливом на зиму и избавиться от пугающих голосов в берёзах',
    secretRu: 'Нашёл в дупле у Верхних Ключей медную шкатулку 1848 года с первым описанием «Долгой земли»',
    personalStory: {
      arcTitleRu: 'Живой уголь',
      stages: ['safe_logging_zone', 'chronicle_1848_box', 'winter_live_embers'],
      mysteryLinkRu: 'Даёт древнейший письменный источник о Корневой памяти и живые угли для зимы',
    },
    initialRelationships: { trust: 28, warmth: 35, secret: 6, caution: 20, memory: 18 },
  },

  alpha_vixen: {
    id: 'alpha_vixen',
    identity: {
      fullNameRu: 'Лиска-Вожак («Рыжая с белым ухом»)',
      shortNameRu: 'Лиска-Вожак',
      nameEn: 'Alpha Vixen',
      roleRu: 'Вожак четырёх лисьих семей Долины и природный барометр',
      ageLabel: '5 лет',
      isHuman: false,
      isSecret: false,
    },
    appearance: {
      heightMeters: 0.48,
      rigKey: 'createCinematicFoxModel',
      visualMotifsRu: 'Огненно-рыжий мех (светлеет зимой), тёмные чулочки, янтарные глаза, белый кончик правого уха',
    },
    homeRegion: 'R03_GREAT_FOREST',
    homeLocationRu: 'Лисья грива (Большой лес)',
    spawnPosition: { x: -120, y: 13.5, z: -120 },
    schedule: [
      slot(300, 540, 'R01_QUIET_MEADOW', 'Клеверные опушки Поляны', -7.5, 0, 11.5, 'dawn_foraging'),
      slot(540, 1020, 'R03_GREAT_FOREST', 'Солнечные камни Лисьей гривы', -120, 13.5, -120, 'resting_den'),
      slot(1020, 1320, 'R04_LAKE_COUNTRY', 'Берег Восточного ручья', 82, 0.5, 22, 'dusk_hunting'),
      slot(1320, 1440, 'R03_GREAT_FOREST', 'Норы Лисьей гривы', -120, 13.5, -120, 'night_den'),
    ],
    behavior: {
      speechStyleRu: 'Тихое поскуливание, наклон головы, подвижные чёрноспинные уши',
      habitsRu: 'Убегает от бегущего человека, но при спокойном приседе подходит с любопытством',
      driftReactionRu: 'Садится напротив активных точек Корневой памяти и предупреждает игрока',
    },
    peerLinks: [
      { peerId: 'efim_voronov', bondRu: 'Лесник, охраняющий норы', propagationWeight: 0.35 },
      { peerId: 'seventh_hen', bondRu: 'Спокойное соседство у кромки двора', propagationWeight: 0.2 },
    ],
    goalsRu: 'Беречь выводок и обходить опасные карстовые срывы',
    secretRu: 'Знает тайные норы с потерянными вещами 1994 года и безопасные тропы сквозь пургу',
    personalStory: {
      arcTitleRu: 'Рыжий след',
      stages: ['calm_encounter', 'shared_fish', 'five_hidden_trails', 'blizzard_guide'],
      mysteryLinkRu: 'Выводит игрока к скрытым уликам 1994 года и природным аномалиям без карт',
    },
    initialRelationships: { trust: 15, warmth: 20, secret: 10, caution: 55, memory: 25 },
  },

  // ===== GROUP D: LAKE COUNTRY (4) =====
  arseny_vodov: {
    id: 'arseny_vodov',
    identity: {
      fullNameRu: 'Капитан Арсений Водов',
      shortNameRu: 'Капитан Водов',
      nameEn: 'Captain Arseny Vodov',
      roleRu: 'Лодочник, паромщик и корабел Озера Зеркального',
      ageLabel: '69 лет',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.77,
      rigKey: 'npc_vodov_ferryman',
      visualMotifsRu: 'Вязаная морская шапка, просмолённый бушлат, свитер грубой вязки, седая бородка',
    },
    homeRegion: 'R04_LAKE_COUNTRY',
    homeLocationRu: 'Лодочная верфь на западном берегу Зеркального',
    spawnPosition: { x: 135, y: 0.4, z: 32 },
    schedule: [
      slot(360, 660, 'R04_LAKE_COUNTRY', 'Эллинг верфи', 135, 0.4, 32, 'repairing_skiffs'),
      slot(660, 1020, 'R04_LAKE_COUNTRY', 'Паромный причал', 142, 0.3, 28, 'ferry_duty'),
      slot(1050, 1440, 'R04_LAKE_COUNTRY', 'Маячный столб у воды', 140, 0.4, 30, 'tending_beacon'),
    ],
    behavior: {
      speechStyleRu: 'Размеренно, по-морскому спокойно',
      habitsRu: 'Проверяет узлы швартовых и отказывается выходить в туман без живого фонаря',
      driftReactionRu: 'Вслушивается в штиль на озере, вспоминая две пустые лодки 1994 года',
    },
    peerLinks: [
      { peerId: 'klavdia_streltsova', bondRu: 'Тихая многолетняя близость и память о 1994 г.', propagationWeight: 0.4 },
      { peerId: 'tihon_beryozov', bondRu: 'Старый друг-плотник', propagationWeight: 0.35 },
      { peerId: 'oksana_beregovaya', bondRu: 'Отеческая забота', propagationWeight: 0.3 },
    ],
    goalsRu: 'Построить Гарру крепкую лодку и преодолеть давний страх перед осенним туманом',
    secretRu: 'Хранит на чердаке эллинга судовой журнал 1994 года и две бирки с Затонувшего мыса',
    personalStory: {
      arcTitleRu: 'Две пустые лодки',
      stages: ['cedar_for_skiff', 'alder_island_crossing', 'logbook_1994', 'karst_grotto_voyage'],
      mysteryLinkRu: 'Открывает водный путь в Карстовый грот Галереи корней и маршрут Одиннадцати',
    },
    initialRelationships: { trust: 26, warmth: 30, secret: 10, caution: 25, memory: 45 },
  },

  polina_zhemchugova: {
    id: 'polina_zhemchugova',
    identity: {
      fullNameRu: 'Полина Жемчугова',
      shortNameRu: 'Полина',
      nameEn: 'Polina Zhemchugova',
      roleRu: 'Мастер-гончар и фарфористка, наставница Милы',
      ageLabel: '52 года',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.69,
      rigKey: 'npc_polina_potter',
      visualMotifsRu: 'Тонкие пальцы в белой глине, низкий узел тёмных волос, холщовый сарафан и фартук',
    },
    homeRegion: 'R04_LAKE_COUNTRY',
    homeLocationRu: 'Гончарная слободка (южный берег Зеркального)',
    spawnPosition: { x: 195, y: 1.5, z: 165 },
    schedule: [
      slot(450, 690, 'R04_LAKE_COUNTRY', 'Каолиновый карьер', 180, 1.0, 178, 'digging_clay'),
      slot(720, 1020, 'R04_LAKE_COUNTRY', 'Гончарный круг и печь', 195, 1.5, 165, 'firing_kiln'),
      slot(1050, 1440, 'R04_LAKE_COUNTRY', 'Мастерская росписи', 195, 1.5, 165, 'glazing_porcelain'),
    ],
    behavior: {
      speechStyleRu: 'Сдержанно, точно, без пустой вежливости',
      habitsRu: 'При упоминании маски Милы сжимает пальцы в глине и отворачивается к печи',
      driftReactionRu: 'Проверяет, не треснула ли белая глазурь от подземных толчков',
    },
    peerLinks: [
      { peerId: 'mila', bondRu: 'Любимая ученица, за которую она чувствует вину', propagationWeight: 0.5 },
      { peerId: 'zoya_lapina', bondRu: 'Уважение к молодому мастеру', propagationWeight: 0.25 },
    ],
    goalsRu: 'Передать секрет «живого обжига» и помочь Миле снять фарфоровую маску',
    secretRu: 'Именно Полина обожгла маску Милы в 2016 году и нарочно оставила 25-ю чашку белой',
    personalStory: {
      arcTitleRu: 'Двадцать пятая чашка',
      stages: ['kaolin_craft', 'confession_2016', 'painting_25th_cup', 'mila_mask_removed'],
      mysteryLinkRu: 'Ключевой катализатор освобождения Милы и снижения дрейфа Тихой Поляны',
    },
    initialRelationships: { trust: 24, warmth: 26, secret: 12, caution: 24, memory: 38 },
  },

  danila_shchukin: {
    id: 'danila_shchukin',
    identity: {
      fullNameRu: 'Данила Щукин',
      shortNameRu: 'Данила',
      nameEn: 'Danila Shchukin',
      roleRu: 'Рыбак, коптильщик и собиратель донных находок',
      ageLabel: '41 год',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.75,
      rigKey: 'npc_danila_angler',
      visualMotifsRu: 'Вязаная безрукавка, болотные сапоги, соломенная кепка с блеснами, жестяная коробка',
    },
    homeRegion: 'R04_LAKE_COUNTRY',
    homeLocationRu: 'Рыбацкий мыс (восточная коса Зеркального)',
    spawnPosition: { x: 350, y: 0.3, z: 145 },
    schedule: [
      slot(270, 570, 'R04_LAKE_COUNTRY', 'Дальний рыбацкий пирс', 355, 0.3, 140, 'morning_fishing'),
      slot(600, 840, 'R04_LAKE_COUNTRY', 'Коптильня на мысе', 345, 0.5, 152, 'smoking_fish'),
      slot(900, 1140, 'R04_LAKE_COUNTRY', 'Камышовые плёсы', 310, 0.3, 170, 'reed_angling'),
      slot(1170, 1440, 'R04_LAKE_COUNTRY', 'Ночной пирс с фонарём', 355, 0.3, 140, 'night_relic_fishing'),
    ],
    behavior: {
      speechStyleRu: 'Неспешно, мечтательно, вполголоса',
      habitsRu: 'Делает плавный жест «тише» и долго вертит донные находки на свету',
      driftReactionRu: 'Показывает Гарру карманные часы, пошедшие в обратную сторону',
    },
    peerLinks: [
      { peerId: 'arseny_vodov', bondRu: 'Приятель по озеру', propagationWeight: 0.3 },
      { peerId: 'vera_sinitsyna', bondRu: 'Поставляет рыбу в пекарню', propagationWeight: 0.25 },
    ],
    goalsRu: 'Поймать Зеркального гольца и собрать коллекцию вещей со дна озера',
    secretRu: 'Хранит трое часов со дна, остановившихся на 17:00 и тикающих назад рядом с артефактами Поляны',
    personalStory: {
      arcTitleRu: 'Улов со дна памяти',
      stages: ['lake_angling', 'tooth_origin_clue', 'three_1700_watches', 'sunken_suitcase'],
      mysteryLinkRu: 'Объясняет происхождение зуба из пруда и приносит вещественные улики 1994 года',
    },
    initialRelationships: { trust: 32, warmth: 38, secret: 12, caution: 12, memory: 30 },
  },

  oksana_beregovaya: {
    id: 'oksana_beregovaya',
    identity: {
      fullNameRu: 'Оксана Береговая',
      shortNameRu: 'Оксана',
      nameEn: 'Oksana Beregovaya',
      roleRu: 'Гидролог и смотрительница озёрной метеостанции',
      ageLabel: '34 года',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.68,
      rigKey: 'npc_oksana_hydrologist',
      visualMotifsRu: 'Жёлтая непромокаемая ветровка, резиновые сапоги, полевой блокнот, карманный барометр',
    },
    homeRegion: 'R04_LAKE_COUNTRY',
    homeLocationRu: 'Озёрная метеостанция (северный утёс)',
    spawnPosition: { x: 320, y: 10.2, z: -95 },
    schedule: [
      slot(420, 540, 'R04_LAKE_COUNTRY', 'Водомерная рейка', 326, 1.0, -78, 'measuring_water'),
      slot(570, 840, 'R04_LAKE_COUNTRY', 'Флигель метеостанции', 320, 10.2, -95, 'logging_hydrophone'),
      slot(870, 1080, 'R01_QUIET_MEADOW', 'Замеры Восточного ручья', 33, 0.2, 12, 'brook_measurements', { daysOfWeek: [2, 5] }),
      slot(870, 1440, 'R04_LAKE_COUNTRY', 'Метеостанция (прогноз и радио)', 320, 10.2, -95, 'evening_forecast'),
    ],
    behavior: {
      speechStyleRu: 'Ясно, собрано, с опорой на приборы и цифры',
      habitsRu: 'Постукивает по стеклу барометра при «Мягком небе» и выходит слушать воду',
      driftReactionRu: 'Тревожно сверяет аномальные скачки влажности и подводную акустику',
    },
    peerLinks: [
      { peerId: 'ksenia_lednyova', bondRu: 'Научная наставница и партнёрша', propagationWeight: 0.45 },
      { peerId: 'zoya_lapina', bondRu: 'Подруга из Бережков', propagationWeight: 0.3 },
      { peerId: 'lev_solovyov', bondRu: 'Акустические замеры у Ротонды', propagationWeight: 0.25 },
    ],
    goalsRu: 'Составить карту подземного водообмена и научиться предсказывать сдвиги погоды',
    secretRu: 'Её гидрофон каждую полночь записывает под озером стук вязальных спиц и голос тётушки Ро',
    personalStory: {
      arcTitleRu: 'Голос под водой',
      stages: ['three_acoustic_buoys', 'midnight_hydrophone_log', 'karst_mapping'],
      mysteryLinkRu: 'Физически картирует подземную сеть Галереи корней и подтверждает присутствие Ро',
    },
    initialRelationships: { trust: 34, warmth: 36, secret: 14, caution: 14, memory: 22 },
  },

  // ===== GROUP E: OLD HIGHWAY & LOWER APIARIES (3) =====
  klavdia_streltsova: {
    id: 'klavdia_streltsova',
    identity: {
      fullNameRu: 'Клавдия Стрельцова',
      shortNameRu: 'Диспетчер Клавдия',
      nameEn: 'Dispatcher Klavdia',
      roleRu: 'Смотрительница бывшей автостанции и хозяйка закусочной «У Перевала»',
      ageLabel: '64 года',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.66,
      rigKey: 'npc_klavdia_dispatcher',
      visualMotifsRu: 'Бордовая шаль поверх форменного пиджака, связка латунных ключей, полосатый фартук',
    },
    homeRegion: 'R05_OLD_HIGHWAY',
    homeLocationRu: 'Закусочная «У Перевала» (Нижние Пасеки)',
    spawnPosition: { x: 26, y: 0.5, z: 215 },
    schedule: [
      slot(420, 720, 'R05_OLD_HIGHWAY', 'Кухня диспетчерской', 26, 0.5, 215, 'heating_samovar'),
      slot(720, 990, 'R05_OLD_HIGHWAY', 'Зал закусочной', 26, 0.5, 215, 'hosting_travelers'),
      slot(1010, 1035, 'R05_OLD_HIGHWAY', 'Платформа Нижние Пасеки (17:00)', -12, 0, 198, 'ritual_1700_watch'),
      slot(1035, 1440, 'R05_OLD_HIGHWAY', 'Закусочная (путевые листы)', 26, 0.5, 215, 'reading_waybills'),
    ],
    behavior: {
      speechStyleRu: 'Певуче, гостеприимно («путничек»), с тёплой тоской',
      habitsRu: 'Ровно в 16:50 выходит на платформу, заводит часы и смотрит на южную дорогу',
      driftReactionRu: 'Уверяет, что в тумане слышен знакомый дизель старого «ПАЗа»',
    },
    peerLinks: [
      { peerId: 'ignat_gromov', bondRu: 'Свидетель вечера 17 октября 1994 г.', propagationWeight: 0.45 },
      { peerId: 'arseny_vodov', bondRu: 'Старый друг с Озера', propagationWeight: 0.35 },
      { peerId: 'stepan_kolyosny', bondRu: 'Опекает как сына', propagationWeight: 0.35 },
    ],
    goalsRu: 'Дождаться правды о рейсе 1994 года и передать ключ от Погребённой почты достойному человеку',
    secretRu: 'Хранит в кассе надорванный обратный билет, возвращённый ей кондуктором Николаем в 1994 г.',
    personalStory: {
      arcTitleRu: 'Рейс на 17:00',
      stages: ['post_office_key', 'timetable_1994_truth', 'torn_return_ticket', 'stop_or_restart_route'],
      mysteryLinkRu: 'Центральная фигура арки Нижних Пасек и концовки lower_apiaries',
    },
    initialRelationships: { trust: 32, warmth: 48, secret: 14, caution: 15, memory: 55 },
  },

  stepan_kolyosny: {
    id: 'stepan_kolyosny',
    identity: {
      fullNameRu: 'Степан Колёсный',
      shortNameRu: 'Степан',
      nameEn: 'Stepan Kolyosny',
      roleRu: 'Механик, водитель единственного грузовика и торговец с «большой землёй»',
      ageLabel: '37 лет',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.79,
      rigKey: 'npc_stepan_mechanic',
      visualMotifsRu: 'Замасленный комбинезон, кожаная куртка-пилот, ветошь в кармане, гаечный ключ',
    },
    homeRegion: 'R05_OLD_HIGHWAY',
    homeLocationRu: 'Автодвор на Старом тракте',
    spawnPosition: { x: -45, y: 1.0, z: 245 },
    schedule: [
      slot(420, 1080, 'R05_OLD_HIGHWAY', 'Выездной рейс за перевал', 4, 17.5, 405, 'external_supply_run', { daysOfWeek: [1, 5] }),
      slot(540, 960, 'R02_OLD_VILLAGE', 'Воскресный рынок Бережков', -180, 2.0, 10, 'sunday_trade', { daysOfWeek: [6] }),
      slot(480, 1200, 'R05_OLD_HIGHWAY', 'Автодвор и торговая лавка', -45, 1.0, 245, 'repairing_truck'),
      slot(1200, 1440, 'R05_OLD_HIGHWAY', 'Закусочная Клавдии', 26, 0.5, 215, 'evening_supper'),
    ],
    behavior: {
      speechStyleRu: 'Бойко, практично, с автомобильными шутками',
      habitsRu: 'Опирается о крыло грузовика, но в тумане на перевале резко притихает',
      driftReactionRu: 'Находит в бардачке письма со штемпелем «ЗАВТРА» и нервно просит Гарра разобраться',
    },
    peerLinks: [
      { peerId: 'zoya_lapina', bondRu: 'Единомышленница по открытию перевала', propagationWeight: 0.45 },
      { peerId: 'klavdia_streltsova', bondRu: 'Заботится о ней на тракте', propagationWeight: 0.35 },
      { peerId: 'boris_karuselny', bondRu: 'Торговый партнёр', propagationWeight: 0.25 },
    ],
    goalsRu: 'Расчистить Южный перевал, починить старый автобус и оживить торговлю Долины',
    secretRu: 'Дважды подвозил в тумане молчаливого попутчика в кондукторской фуражке (Николая № 11)',
    personalStory: {
      arcTitleRu: 'За перевалом',
      stages: ['external_orders', 'phantom_passenger_confession', 'southern_pass_decision'],
      mysteryLinkRu: 'Определяет судьбу Южного перевала и доступность внешнего мира в эпилогах',
    },
    initialRelationships: { trust: 34, warmth: 38, secret: 8, caution: 12, memory: 18 },
  },

  nikolay_conductor: {
    id: 'nikolay_conductor',
    identity: {
      fullNameRu: 'Николай Почтарь (Архивариус № 11)',
      shortNameRu: 'Кондуктор № 11',
      nameEn: 'Conductor No. 11',
      roleRu: 'Секретный персонаж — кондуктор и одиннадцатый пассажир рейса 17:00 (1994 г.)',
      ageLabel: '28 лет (на 1994 г.)',
      isHuman: true,
      isSecret: true,
    },
    appearance: {
      heightMeters: 1.75,
      rigKey: 'npc_nikolay_echo',
      visualMotifsRu: 'Серо-синяя форма кондуктора 1990-х, фуражка, кожаная почтовая сумка, отсвет тумана',
    },
    homeRegion: 'R05_OLD_HIGHWAY',
    homeLocationRu: 'Оползень столба «0» и Погребённая почта (только в 17:00 / туман)',
    spawnPosition: { x: -16, y: 0, z: 196 },
    schedule: [
      slot(990, 1080, 'R05_OLD_HIGHWAY', 'Полустанок Нижние Пасеки (17:00)', -16, 0, 196, 'calling_1700_route'),
      slot(1080, 1440, 'R08_ROOT_GALLERY', 'Зал 1994 года (11 чемоданов)', -45, -18, 68, 'guarding_luggage'),
      slot(0, 990, 'R08_ROOT_GALLERY', 'Зал 1994 года', -45, -18, 68, 'waiting_for_waybill'),
    ],
    behavior: {
      speechStyleRu: 'Вежливо, спокойно, слегка отстранённо — словно рейс ещё в пути',
      habitsRu: 'Пересчитывает билеты и проверяет карманные часы',
      driftReactionRu: 'Проявляется чётче при дрейфе >= 0.38 и тумане в 17:00',
    },
    peerLinks: [
      { peerId: 'ignat_gromov', bondRu: 'Бывший наставник на почте', propagationWeight: 0.4 },
      { peerId: 'klavdia_streltsova', bondRu: 'Коллега-диспетчер', propagationWeight: 0.4 },
      { peerId: 'watcher', bondRu: 'Попутчик Семён Крайний', propagationWeight: 0.35 },
    ],
    goalsRu: 'Вручить последние 11 писем и закрыть ведомость рейса 17:00, чтобы отпустить Одиннадцать',
    secretRu: 'Его незавершённый долг удерживает весь узел 1994 года в Среднем ярусе Галереи',
    personalStory: {
      arcTitleRu: 'Последняя ведомость',
      stages: ['1700_fog_glimpse', 'ticket_from_klavdia', 'ignat_manifest', 'eleven_released'],
      mysteryLinkRu: 'Ключевой секретный узел освобождения Одиннадцати и концовки lower_apiaries',
    },
    initialRelationships: { trust: 20, warmth: 25, secret: 30, caution: 15, memory: 95 },
  },

  // ===== GROUP F: ABANDONED PARK (3) =====
  lev_solovyov: {
    id: 'lev_solovyov',
    identity: {
      fullNameRu: 'Маэстро Лев Соловьёв',
      shortNameRu: 'Маэстро Соловьёв',
      nameEn: 'Maestro Lev Solovyov',
      roleRu: 'Настройщик музыкального павильона, часовщик и хранитель Парка',
      ageLabel: '81 год',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.7,
      rigKey: 'npc_lev_maestro',
      visualMotifsRu: 'Пышные белые волосы, твидовый пиджак с заплатками, бабочка, камертон и трость',
    },
    homeRegion: 'R06_ABANDONED_PARK',
    homeLocationRu: 'Музыкальный павильон («Тихий Сквер»)',
    spawnPosition: { x: 175, y: 8.0, z: -255 },
    schedule: [
      slot(480, 720, 'R06_ABANDONED_PARK', 'Орган и карусель', 175, 8.0, -255, 'tuning_organ'),
      slot(750, 960, 'R06_ABANDONED_PARK', 'Ротонда над Зеркальным', 240, 5.0, -172, 'listening_to_echo'),
      slot(990, 1440, 'R06_ABANDONED_PARK', 'Павильон (музыкальные шкатулки)', 175, 8.0, -255, 'evening_music'),
    ],
    behavior: {
      speechStyleRu: 'Интеллигентно, музыкальными образами («у долины ре-минорный гул»)',
      habitsRu: 'Дирижирует кончиками пальцев, при фальшивом повторе вальса морщится и бьёт камертоном',
      driftReactionRu: 'Остро слышит зацикливание музыки и ищет чистый живой интервал для сброса петли',
    },
    peerLinks: [
      { peerId: 'inna_steklova', bondRu: 'Ученица и соседка по Парку', propagationWeight: 0.35 },
      { peerId: 'boris_karuselny', bondRu: 'Напарник с 1960-х', propagationWeight: 0.35 },
      { peerId: 'aunt_ro', bondRu: 'Помнит Ро и юную Веру в 1966 г.', propagationWeight: 0.3 },
    ],
    goalsRu: 'Починить карусель и вернуть Долине цельный, незацикленный вальс',
    secretRu: 'Открыл акустический закон размыкания заевшей петли Корневой памяти живым аккордом',
    personalStory: {
      arcTitleRu: 'Снятая игла',
      stages: ['five_music_reels', 'organ_pin_retuning', 'park_concert', 'waltz_unloop_key'],
      mysteryLinkRu: 'Даёт акустический ключ для снятия зацикливания времени в IV акте',
    },
    initialRelationships: { trust: 30, warmth: 40, secret: 15, caution: 12, memory: 60 },
  },

  inna_steklova: {
    id: 'inna_steklova',
    identity: {
      fullNameRu: 'Инна Стеклова',
      shortNameRu: 'Инна',
      nameEn: 'Inna Steklova',
      roleRu: 'Фотограф, реставратор старых плёнок и хранительница Оранжереи',
      ageLabel: '36 лет',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.68,
      rigKey: 'npc_inna_photographer',
      visualMotifsRu: 'Тёмное каре, винтажная камера на ремне, тёмный свитер, пятна проявителя на рукаве',
    },
    homeRegion: 'R06_ABANDONED_PARK',
    homeLocationRu: 'Стеклянная оранжерея и фотолаборатория',
    spawnPosition: { x: 290, y: 7.5, z: -320 },
    schedule: [
      slot(420, 660, 'R04_LAKE_COUNTRY', 'Утренний туман у Озера', 245, 2.0, -140, 'morning_photography', { daysOfWeek: [0, 3], indoorOnRain: true }),
      slot(420, 660, 'R06_ABANDONED_PARK', 'Аллеи Парка', 210, 6.0, -270, 'morning_photography', { indoorOnRain: true }),
      slot(690, 960, 'R06_ABANDONED_PARK', 'Красная фотолаборатория', 290, 7.5, -320, 'developing_film'),
      slot(990, 1440, 'R06_ABANDONED_PARK', 'Оранжерея роз', 286, 7.5, -316, 'tending_roses'),
    ],
    behavior: {
      speechStyleRu: 'Иронично, чутко, с острым вниманием к свету и деталям',
      habitsRu: 'Складывает пальцы «рамкой кадра», смотрит на тень за плечом дольше, чем на лицо',
      driftReactionRu: 'Прячет пугающие двойные экспозиции в красную папку, пока не доверится Гарру',
    },
    peerLinks: [
      { peerId: 'zoya_lapina', bondRu: 'Близкая подруга', propagationWeight: 0.35 },
      { peerId: 'oksana_beregovaya', bondRu: 'Подруга по наблюдениям', propagationWeight: 0.3 },
      { peerId: 'lev_solovyov', bondRu: 'Сосед и наставник', propagationWeight: 0.3 },
    ],
    goalsRu: 'Собрать фотоархив «Долина тогда и сейчас» и научить Гарра плёночной съёмке',
    secretRu: 'На её свежих плёнках уже проявляются юная Вера Веснова у пруда и Наблюдатель за спиной Гарра',
    personalStory: {
      arcTitleRu: 'Двойная экспозиция',
      stages: ['vintage_camera_gift', 'six_historical_rolls', 'red_folder_reveal', 'living_valley_exhibition'],
      mysteryLinkRu: 'Визуально фиксирует сдвиги памяти и помогает жителям различить прошлое и настоящее',
    },
    initialRelationships: { trust: 30, warmth: 36, secret: 18, caution: 18, memory: 40 },
  },

  boris_karuselny: {
    id: 'boris_karuselny',
    identity: {
      fullNameRu: 'Борис Карусельный',
      shortNameRu: 'Борис',
      nameEn: 'Boris Karuselny',
      roleRu: 'Бывший смотритель карусели, антиквар и резчик по дереву',
      ageLabel: '63 года',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.74,
      rigKey: 'npc_boris_antiquarian',
      visualMotifsRu: 'Жилет с карманами, кепка-восьмиклинка, монокль-лупа, кисточка и стамеска',
    },
    homeRegion: 'R06_ABANDONED_PARK',
    homeLocationRu: 'Мастерская у Карусели («Тихий Сквер»)',
    spawnPosition: { x: 225, y: 6.5, z: -290 },
    schedule: [
      slot(480, 780, 'R06_ABANDONED_PARK', 'Мастерская у Карусели', 225, 6.5, -290, 'restoring_carousel'),
      slot(540, 960, 'R02_OLD_VILLAGE', 'Антикварный прилавок на рынке', -174, 2.0, 14, 'sunday_antiques', { daysOfWeek: [6] }),
      slot(810, 1440, 'R06_ABANDONED_PARK', 'Лавка фонарей и декора', 225, 6.5, -290, 'trading_antiques'),
    ],
    behavior: {
      speechStyleRu: 'Словоохотливо, увлечённо, байками о 1960-х',
      habitsRu: 'Стирает пыль кисточкой, внезапно замолкает при разговоре о 1994 годе',
      driftReactionRu: 'Находит на полках предметы, которых вчера ещё не было в описи',
    },
    peerLinks: [
      { peerId: 'lev_solovyov', bondRu: 'Напарник по Парку', propagationWeight: 0.35 },
      { peerId: 'tihon_beryozov', bondRu: 'Друг-столяр', propagationWeight: 0.25 },
      { peerId: 'stepan_kolyosny', bondRu: 'Торговый партнёр', propagationWeight: 0.25 },
    ],
    goalsRu: 'Запустить хотя бы один круг старой карусели и собрать коллекцию фонарей Долины',
    secretRu: 'Спрятал найденный в 1994 году одиннадцатый чемодан, в котором позже проявился рисунок дома Гарра',
    personalStory: {
      arcTitleRu: 'Круг карусели',
      stages: ['carousel_parts', 'suitcase_11_reveal', 'summer_lantern_launch'],
      mysteryLinkRu: 'Оживляет Заброшенный парк и закрывает материальный след 11-го чемодана',
    },
    initialRelationships: { trust: 28, warmth: 35, secret: 10, caution: 20, memory: 35 },
  },

  // ===== GROUP G: NORTHERN LANDS & ROOT GALLERY (2) =====
  ksenia_lednyova: {
    id: 'ksenia_lednyova',
    identity: {
      fullNameRu: 'Профессор Ксения Леднёва',
      shortNameRu: 'Ксения Леднёва',
      nameEn: 'Prof. Ksenia Lednyova',
      roleRu: 'Гляциолог, геофизик и исследовательница Обсерватории «Горизонт-4»',
      ageLabel: '43 года',
      isHuman: true,
      isSecret: false,
    },
    appearance: {
      heightMeters: 1.72,
      rigKey: 'npc_ksenia_scientist',
      visualMotifsRu: 'Короткие тёмные волосы с серебряной прядью, горная парка, очки на лбу, планшет сейсмограмм',
    },
    homeRegion: 'R07_NORTHERN_LANDS',
    homeLocationRu: 'Северная обсерватория «Горизонт-4»',
    spawnPosition: { x: 45, y: 64, z: -690 },
    schedule: [
      slot(420, 720, 'R07_NORTHERN_LANDS', 'Ледник Холодного Истока', -42, 76, -835, 'glacier_measurements'),
      slot(750, 1020, 'R07_NORTHERN_LANDS', 'Лаборатория Обсерватории', 45, 64, -690, 'decoding_tapes'),
      slot(600, 960, 'R02_OLD_VILLAGE', 'Закупка провизии в Бережках', -188, 2.2, -8, 'resupply_trip', { daysOfWeek: [3] }),
      slot(1050, 1440, 'R07_NORTHERN_LANDS', 'Радиорубка Обсерватории', 45, 64, -690, 'radio_with_oksana'),
    ],
    behavior: {
      speechStyleRu: 'Чётко, энергично, как полевой учёный',
      habitsRu: 'Сверяет часы, делает пометки на полях сейсмограмм, загорается при живом диалоге',
      driftReactionRu: 'Усиливает мониторинг штольни № 4 и настаивает на научном контроле',
    },
    peerLinks: [
      { peerId: 'oksana_beregovaya', bondRu: 'Научная напарница на метеопосте', propagationWeight: 0.45 },
      { peerId: 'aglaya_mokhovaya', bondRu: 'Коллега покойного отца (скрывает архив)', propagationWeight: 0.2 },
      { peerId: 'pukhlya', bondRu: 'Проводник отца 1974–1986 гг.', propagationWeight: 0.2 },
    ],
    goalsRu: 'Расшифровать кассету Ро, открыть штольню № 4 и остановить опасный дрейф памяти',
    secretRu: 'В 1986 году прибор отца воспроизвёл голос взрослой Ксении — она боится, что её приезд предрешён',
    personalStory: {
      arcTitleRu: 'Горизонт-4',
      stages: ['seismograph_calibration', 'aunt_ro_tape_decode', 'reconcile_pukhlya_aglaya', 'shaft4_final_policy'],
      mysteryLinkRu: 'Открывает научный вход в Галерею и две ключевые концовки (unraveled / solstice)',
    },
    initialRelationships: { trust: 25, warmth: 24, secret: 22, caution: 28, memory: 30 },
  },

  vera_vesnova: {
    id: 'vera_vesnova',
    identity: {
      fullNameRu: 'Вера Веснова («Хранитель Тепла»)',
      shortNameRu: 'Эхо Веры',
      nameEn: 'Vera Vesnova (Echo)',
      roleRu: 'Секретный персонаж — кристаллизованная память младшей сестры тётушки Ро (1969 г.)',
      ageLabel: '17 лет (на 1969 г.)',
      isHuman: true,
      isSecret: true,
    },
    appearance: {
      heightMeters: 1.63,
      rigKey: 'npc_vera_vesnova_echo',
      visualMotifsRu: 'Старое зимнее пальто без шарфа, мягкое янтарное свечение корней вокруг силуэта',
    },
    homeRegion: 'R08_ROOT_GALLERY',
    homeLocationRu: 'Сердцевина Живого Семени (Галерея корней)',
    spawnPosition: { x: 0, y: -28, z: -2 },
    schedule: [
      slot(0, 1440, 'R08_ROOT_GALLERY', 'Сердцевина Живого Семени', 0, -28, -2, 'waiting_for_ro_farewell'),
    ],
    behavior: {
      speechStyleRu: 'Светло, тихо, без страха и злобы — словно всё ещё ноябрьский вечер 1969 года',
      habitsRu: 'Становится яснее рядом с живым очаговым огнём и Седьмым пером',
      driftReactionRu: 'Её тоска по незавершённому возвращению домой питает весь дрейф Корневой памяти',
    },
    peerLinks: [
      { peerId: 'aunt_ro', bondRu: 'Старшая сестра', propagationWeight: 0.6 },
      { peerId: 'seventh_hen', bondRu: 'Зимний шарф, ставший якорем', propagationWeight: 0.5 },
    ],
    goalsRu: 'Увидеть сестру Ро и спокойно проститься, чтобы дом больше не боялся пустых зим',
    secretRu: 'Первопричина человеческого сдвига Корневой памяти с ноября 1969 года',
    personalStory: {
      arcTitleRu: 'Ужин на двоих',
      stages: ['scarf_origin', 'seven_feathers_altar', 'sisters_farewell'],
      mysteryLinkRu: 'Финальное исцеление Корневой памяти в IV акте и концовке solstice',
    },
    initialRelationships: { trust: 40, warmth: 55, secret: 40, caution: 0, memory: 100 },
  },
};

export function getNpcDefinition(npcId: NpcId): NpcDefinition {
  return NPC_REGISTRY[npcId];
}

export function getAllNpcDefinitions(): readonly NpcDefinition[] {
  return NPC_IDS.map((id) => NPC_REGISTRY[id]);
}

export function getNpcsForRegion(regionId: RegionId): readonly NpcDefinition[] {
  return NPC_IDS.map((id) => NPC_REGISTRY[id]).filter((npc) => npc.homeRegion === regionId);
}

export function createInitialNpcState(npcId: NpcId): NpcPersistentState {
  const def = NPC_REGISTRY[npcId];
  return {
    npcId,
    currentRegion: def.homeRegion,
    position: { ...def.spawnPosition },
    yaw: 0,
    currentActivity: def.schedule[0]?.activity ?? 'idle',
    personalStoryStage: 0,
    knownSecrets: [],
    memoryFlags: [],
    customFlags: {},
    metPlayer: npcId === 'garr',
    lastTalkDay: null,
  };
}

export function createAllInitialNpcStates(): Record<NpcId, NpcPersistentState> {
  const out = {} as Record<NpcId, NpcPersistentState>;
  for (const id of NPC_IDS) {
    out[id] = createInitialNpcState(id);
  }
  return out;
}

/**
 * Resolves the highest-priority active schedule slot for an NPC given current WorldClock & weather.
 * Day-of-week specific slots override generic daily slots cleanly.
 */
export function resolveNpcScheduleSlot(
  npcId: NpcId,
  clock: WorldClock,
  weather: WeatherId
): NpcScheduleSlot {
  const def = NPC_REGISTRY[npcId];
  const dayOfWeek = ((Math.max(1, clock.day) - 1) % 7);
  const minute = ((clock.minuteOfDay % 1440) + 1440) % 1440;
  const isHarshWeather = weather === 'rain' || weather === 'snow';

  let bestSlot: NpcScheduleSlot | null = null;
  let bestSpecificity = -1;

  for (let i = 0; i < def.schedule.length; i++) {
    const s = def.schedule[i];
    if (minute < s.startMinute || minute >= s.endMinute) continue;
    if (s.seasons && !s.seasons.includes(clock.season)) continue;
    if (s.daysOfWeek && !s.daysOfWeek.includes(dayOfWeek)) continue;

    let specificity = 0;
    if (s.daysOfWeek) specificity += 2;
    if (s.seasons) specificity += 1;
    if (isHarshWeather && s.indoorOnRain) specificity -= 1;

    if (specificity > bestSpecificity) {
      bestSpecificity = specificity;
      bestSlot = s;
    }
  }

  return bestSlot ?? def.schedule[0];
}

/**
 * Synchronizes all 27 NPCs' region placement and activity according to current time & weather,
 * preserving each NPC's memory, flags, and story progress cleanly across region switches.
 */
export function syncAllNpcSchedules(world: GlobalWorldState): GlobalWorldState {
  const nextNpcs = { ...world.npcs };
  for (let i = 0; i < NPC_IDS.length; i++) {
    const id = NPC_IDS[i];
    if (id === 'garr') {
      nextNpcs.garr = {
        ...nextNpcs.garr,
        currentRegion: world.currentRegion,
        position: { ...world.playerPosition },
        yaw: world.playerYaw,
      };
      continue;
    }
    const activeSlot = resolveNpcScheduleSlot(id, world.time, world.weather);
    const cur = nextNpcs[id] ?? createInitialNpcState(id);
    nextNpcs[id] = {
      ...cur,
      currentRegion: activeSlot.regionId,
      position: { ...activeSlot.position },
      currentActivity: activeSlot.activity,
    };
  }
  return {
    ...world,
    npcs: nextNpcs,
  };
}

export function getActiveNpcsInRegion(world: GlobalWorldState, regionId: RegionId): NpcPersistentState[] {
  const result: NpcPersistentState[] = [];
  for (let i = 0; i < NPC_IDS.length; i++) {
    const npc = world.npcs[NPC_IDS[i]];
    if (npc && npc.npcId !== 'garr' && npc.currentRegion === regionId) {
      result.push(npc);
    }
  }
  return result;
}
