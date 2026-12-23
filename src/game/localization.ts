import { ArtifactId, ChapterId, Difficulty, GraphicsQuality, LanguageCode } from './types';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  rtl?: boolean;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English' },
  { code: 'ru', label: 'Русский' },
  { code: 'uk', label: 'Українська' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'es', label: 'Español' },
  { code: 'pt', label: 'Português' },
  { code: 'zh', label: '中文' },
  { code: 'ja', label: '日本語' },
  { code: 'pl', label: 'Polski' },
  { code: 'it', label: 'Italiano' },
  { code: 'vi', label: 'Tiếng Việt' },
  { code: 'ar', label: 'العربية', rtl: true },
  { code: 'fa', label: 'فارسی', rtl: true },
  { code: 'elvish', label: 'Eldarin (Elvish)' },
  { code: 'orcish', label: 'Orkish (Black Speech)' },
];

export interface UIStrings {
  gameTitle: string;
  gameSubtitle: string;
  newGame: string;
  continueGame: string;
  chapterSelect: string;
  settings: string;
  fullscreen: string;
  exitFullscreen: string;
  difficultyLabel: string;
  graphicsLabel: string;
  languageLabel: string;
  controlsHint: string;
  dayLabel: string;
  cozyLabel: string;
  freeActions: string;
  sweaterRows: string;
  journal: string;
  pause: string;
  resume: string;
  restartChapter: string;
  mainMenu: string;
  recenterCam: string;
  plantAction: string;
  waterAction: string;
  harvestAction: string;
  fishAction: string;
  feedChickens: string;
  scareChickens: string;
  talkMila: string;
  talkPukhlya: string;
  readMail: string;
  visitCellar: string;
  visitGreenhouse: string;
  knitEvening: string;
  leaveBusStop: string;
  close: string;
  nextLabel: string;
  backLabel: string;
  creditsLabel: string;
  chorePlotsLabel: string;
  choreHensLabel: string;
  chorePondLabel: string;
  taskNeighborLabel: string;
  quotaLabel: string;
  taskWaitingLabel: string;
  taskDoneLabel: string;
  omenLabel: string;
  confirmChapterTitle: string;
  confirmChapterBody: string;
  confirmYes: string;
  confirmNo: string;
  statusCompleted: string;
  statusUnlocked: string;
  statusLocked: string;
  lockedSpoilerFree: string;
  artifactsShelf: string;
  keyBindings: string;
  pressKeyToBind: string;
  resetDefaults: string;
  audioPlayer: string;
  carouselMode: string;
  singleTrackMode: string;
  trackListLabel: string;
  radialMenuLabel: string;
  interactAction: string;
  jumpAction: string;
  reducedShakeLabel: string;
  uiScaleLabel: string;
  highContrastLabel: string;
  dreadTestLabel: string;
  dreadAutoLabel: string;
  soundLabel: string;
  musicVolume: string;
  ambientVolume: string;
  guideModeTitle: string;
  guideModeDesc: string;
  classicModeTitle: string;
  classicModeDesc: string;
  hintsLabel: string;
  hintsOnLabel: string;
  hintsOffLabel: string;
  eveningTitle: string;
  knitRowBtn: string;
  blowCandleBtn: string;
  endingHarvestTitle: string;
  endingHarvestBody: string;
  endingSweaterTitle: string;
  endingSweaterBody: string;
  endingSeventhTitle: string;
  endingSeventhBody: string;
  endingSeventhPost: string;
  endingUnraveledTitle: string;
  endingUnraveledBody: string;
  endingAct2Title: string;
  endingAct2Body: string;
  endingSolsticeTitle: string;
  endingSolsticeBody: string;
  expansionsTabLabel: string;
  warmthLabel: string;
  postOfficeLabel: string;
  rootGalleryLabel: string;
  playAgain: string;
  difficulties: Record<Difficulty, string>;
  graphics: Record<GraphicsQuality, string>;
  chapters: Record<ChapterId, { title: string; subtitle: string }>;
  artifacts: Record<ArtifactId, string>;
}

const EN: UIStrings = {
  gameTitle: 'Silent Farm',
  gameSubtitle: 'Quiet Meadow · 21 Days with Aunt Ro',
  newGame: 'New Game',
  continueGame: 'Continue',
  chapterSelect: 'Chapters',
  settings: 'Settings',
  fullscreen: 'Fullscreen',
  exitFullscreen: 'Exit Fullscreen',
  difficultyLabel: 'Difficulty',
  graphicsLabel: 'Graphics',
  languageLabel: 'Language',
  controlsHint: 'WASD Move · LMB+RMB Move to Cursor · LMB Drag Orbit · RMB Jump · E Interact · C Reset Camera · Esc Pause',
  dayLabel: 'Day',
  cozyLabel: 'Cozy',
  freeActions: 'Free Chores',
  sweaterRows: 'Sweater',
  journal: 'Diary',
  pause: 'Pause',
  resume: 'Resume',
  restartChapter: 'Restart Chapter',
  mainMenu: 'Main Menu',
  recenterCam: 'Reset Camera',
  plantAction: 'Plant',
  waterAction: 'Water',
  harvestAction: 'Harvest',
  fishAction: 'Fish Pond',
  feedChickens: 'Feed Hens',
  scareChickens: 'Shoo Hens',
  talkMila: 'Mila',
  talkPukhlya: 'Pukhlya',
  readMail: 'Mailbox',
  visitCellar: 'Cellar',
  visitGreenhouse: 'Greenhouse',
  knitEvening: 'Evening & Knit',
  leaveBusStop: 'Bus Stop',
  close: 'Close',
  nextLabel: 'Next',
  backLabel: 'Back',
  creditsLabel: 'Meadow Credits & Epilogue',
  chorePlotsLabel: 'Beds',
  choreHensLabel: 'Hens',
  chorePondLabel: 'Pond',
  taskNeighborLabel: 'Neighbor',
  quotaLabel: 'Daily quota',
  taskWaitingLabel: 'waiting',
  taskDoneLabel: 'done',
  omenLabel: 'Meadow Whisper',
  confirmChapterTitle: 'Leave Current Chapter?',
  confirmChapterBody: 'Current unsaved progress in this chapter will be lost. Open Chapter Select?',
  confirmYes: 'Go to Chapters',
  confirmNo: 'Stay Here',
  statusCompleted: 'Completed',
  statusUnlocked: 'Available',
  statusLocked: 'Locked',
  lockedSpoilerFree: 'Hidden until you reach this chapter.',
  artifactsShelf: 'Testimony & Artifact Shelf',
  keyBindings: 'Controls & Rebinding',
  pressKeyToBind: 'Press any key or mouse button...',
  resetDefaults: 'Reset Defaults',
  audioPlayer: 'Meadow Gramophone',
  carouselMode: 'Carousel',
  singleTrackMode: 'Repeat',
  trackListLabel: 'Records',
  radialMenuLabel: 'Chores Wheel',
  interactAction: 'Use',
  jumpAction: 'Jump',
  reducedShakeLabel: 'Calm Camera',
  uiScaleLabel: 'UI Scale',
  highContrastLabel: 'High Contrast',
  dreadTestLabel: 'Dread Test (Shadows)',
  dreadAutoLabel: 'Auto',
  soundLabel: 'Sound',
  musicVolume: 'Music',
  ambientVolume: 'Ambient',
  guideModeTitle: 'Guide Mode',
  guideModeDesc: 'soft hints, highlights and paths',
  classicModeTitle: 'Classic Mode',
  classicModeDesc: 'no hints, for those who like to wander',
  hintsLabel: 'Hints',
  hintsOnLabel: 'On',
  hintsOffLabel: 'Off',
  eveningTitle: 'Evening by the Hearth',
  knitRowBtn: 'Knit Row',
  blowCandleBtn: 'Blow Out Candle',
  endingHarvestTitle: 'Ending I · The Harvest',
  endingHarvestBody:
    'You pluck the final pastel bloom. Beneath the soil, thousands of small polite eyes blink open in unison. Shadows stand straight under an immaculate farm sky. The hens never look at the camera again.',
  endingSweaterTitle: 'Ending II · The Sweater',
  endingSweaterBody:
    'You slip on the finished 21-row sweater. Mila unties her smiling mask to greet you—revealing a second smile drawn in red marker underneath. "Now you are part of the warmth." You stay in Quiet Meadow forever.',
  endingSeventhTitle: 'Secret Ending III · The Seventh',
  endingSeventhBody:
    'The seventh hen speaks clearly before dusk: "It is only a game, Garr. Yet you cared for us well. Leave before sunset." You walk down the gravel road to the waiting pastel bus and exhale.',
  endingSeventhPost: 'Post-credits: Aunt Ro is still knitting your second sweater.',
  endingUnraveledTitle: 'True Ending IV · The Unraveled Thread',
  endingUnraveledBody:
    'You drop the loose end into the Old Well. Stitch by stitch, every borrowed row untangles softly back into clover. Aunt Ro steps out onto the morning porch without masks or closed latches, smiling simply at dawn.',
  endingAct2Title: 'Ending V · Lower Apiaries',
  endingAct2Body:
    'At the buried Lower Apiaries post office, the 1994 bus loop releases its ink. Whether turning back up the ridge for Mila and Pukhlya or closing the timetable forever, autumn wind finally blows past the hills.',
  endingSolsticeTitle: 'Ending VI · Silent Solstice',
  endingSolsticeBody:
    'Living hearth embers kindle the Solstice Lantern beneath the frozen pond roots. Six straw plumes and Aunt Ro’s knitted seventh feather rest side by side as meadow rime softens into quiet spring thaw.',
  expansionsTabLabel: 'Expansions',
  warmthLabel: 'Warmth',
  postOfficeLabel: 'Post Office',
  rootGalleryLabel: 'Root Gallery',
  playAgain: 'Return to Title',
  difficulties: {
    story: 'Pastel',
    classic: 'Classic',
    dread: 'Deep Soil',
  },
  graphics: {
    low: 'Low',
    medium: 'Medium',
    high: 'High',
    ultra: 'Ultra',
  },
  chapters: {
    ch_1: { title: 'Chapter 1 · Arrival', subtitle: 'Days 1–3 · Warm Welcome' },
    ch_2: { title: 'Chapter 2 · The Coop', subtitle: 'Days 4–6 · Seven for Six' },
    ch_3: { title: 'Chapter 3 · Neighbors', subtitle: 'Days 7–9 · First Choir' },
    ch_4: { title: 'Chapter 4 · The Furrow', subtitle: 'Days 10–12 · Tooth & Gaze' },
    ch_5: { title: 'Chapter 5 · Cellar Door', subtitle: 'Days 13–14 · Still Water' },
    ch_6: { title: 'Chapter 6 · The Garden', subtitle: 'Days 15–17 · Shadows Home' },
    ch_7: { title: 'Chapter 7 · Wool & Dawn', subtitle: 'Days 18–20 · Before Sunrise' },
    ch_8: { title: 'Chapter 8 · Harvest', subtitle: 'Day 21 · The Final Stitch' },
  },
  artifacts: {
    pink_seedling: 'Pink Seedling',
    seventh_feather: 'Seventh Feather',
    aunt_ro_tape: "Aunt Ro's Tape",
    giant_tooth: 'Pond Tooth',
    mask_ribbon: "Mila's Ribbon",
    cellar_key: 'Cellar Glow',
    knitted_sweater: '21-Row Sweater',
    meadow_eye: 'Polite Seed',
  },
};

const RU: UIStrings = {
  ...EN,
  gameTitle: 'Тихая Ферма',
  gameSubtitle: 'Тихая Поляна · 21 день у тётушки Ро',
  newGame: 'Новая игра',
  continueGame: 'Продолжить',
  chapterSelect: 'Выбор главы',
  settings: 'Настройки',
  fullscreen: 'Полный экран',
  exitFullscreen: 'Оконный режим',
  difficultyLabel: 'Сложность',
  graphicsLabel: 'Графика',
  languageLabel: 'Язык',
  controlsHint: 'WASD Ходьба · ПКМ+ЛКМ Движение к курсору · ЛКМ Камера · ПКМ Прыжок · E Действие · C Центр камеры · Esc Пауза',
  dayLabel: 'День',
  cozyLabel: 'Уют',
  freeActions: 'Бесплатно',
  sweaterRows: 'Свитер',
  journal: 'Дневник',
  pause: 'Пауза',
  resume: 'Продолжить',
  restartChapter: 'Переиграть главу',
  mainMenu: 'Главное меню',
  recenterCam: 'Центр камеры',
  plantAction: 'Посадить',
  waterAction: 'Полить',
  harvestAction: 'Собрать',
  fishAction: 'Рыбалка',
  feedChickens: 'Покормить кур',
  scareChickens: 'Спугнуть кур',
  talkMila: 'Мила',
  talkPukhlya: 'Пухля',
  readMail: 'Почта',
  visitCellar: 'Погреб',
  visitGreenhouse: 'Теплица',
  knitEvening: 'Вечер и вязание',
  leaveBusStop: 'Автовокзал',
  close: 'Закрыть',
  nextLabel: 'Дальше',
  backLabel: 'Назад',
  creditsLabel: 'Титры Поляны и эпилог',
  chorePlotsLabel: 'Грядки',
  choreHensLabel: 'Куры',
  chorePondLabel: 'Пруд',
  taskNeighborLabel: 'Сосед',
  quotaLabel: 'Дела дня',
  taskWaitingLabel: 'ждёт',
  taskDoneLabel: 'готово',
  omenLabel: 'Шёпот поляны',
  confirmChapterTitle: 'Перейти к выбору главы?',
  confirmChapterBody: 'Текущий прогресс в этой главе будет потерян. Перейти к выбору главы?',
  confirmYes: 'К главам',
  confirmNo: 'Остаться',
  statusCompleted: 'Пройдено',
  statusUnlocked: 'Доступно',
  statusLocked: 'Закрыто',
  lockedSpoilerFree: 'Глава откроется по мере прохождения.',
  artifactsShelf: 'Стеллаж наград и показаний',
  keyBindings: 'Клавиши и мышь',
  pressKeyToBind: 'Нажмите клавишу или кнопку мыши...',
  resetDefaults: 'Сбросить',
  audioPlayer: 'Граммофон Поляны',
  carouselMode: 'Карусель',
  singleTrackMode: 'Повтор',
  trackListLabel: 'Пластинки',
  radialMenuLabel: 'Колесо дел',
  interactAction: 'Действие',
  jumpAction: 'Прыжок',
  reducedShakeLabel: 'Спокойная камера',
  uiScaleLabel: 'Масштаб HUD',
  highContrastLabel: 'Высокий контраст',
  dreadTestLabel: 'Тест страха (Тени)',
  dreadAutoLabel: 'Авто',
  soundLabel: 'Звук',
  musicVolume: 'Музыка',
  ambientVolume: 'Эмбиент',
  guideModeTitle: 'С подсказками',
  guideModeDesc: 'мягкие подсказки, подсветка и тропинки',
  classicModeTitle: 'Классический',
  classicModeDesc: 'без подсказок, для тех, кто любит гулять сам',
  hintsLabel: 'Подсказки',
  hintsOnLabel: 'Вкл',
  hintsOffLabel: 'Выкл',
  eveningTitle: 'Вечер у очага',
  knitRowBtn: 'Связать ряд',
  blowCandleBtn: 'Задуть свечу',
  endingHarvestTitle: 'Финал I · Урожай',
  endingHarvestBody:
    'Ты снимаешь последний цветок. Под землёй тысячи маленьких вежливых глаз открываются одновременно. Тени стоят ровно. Титры плывут по идеальному небу, и куры больше никогда не смотрят в камеру.',
  endingSweaterTitle: 'Финал II · Свитер',
  endingSweaterBody:
    'Ты надеваешь готовый свитер из 21 ряда. Мила снимает маску поприветствовать: под ней вторая улыбка, нарисованная детским маркером. «Теперь ты часть тепла». Ты остаёшься навсегда.',
  endingSeventhTitle: 'Секретный финал III · Седьмая',
  endingSeventhBody:
    'Седьмая курица произносит ясно: «Это просто игра, Гарр. Но ты хорошо заботился. Уходи до заката». Ты уходишь к пастельному автобусу и выдыхаешь.',
  endingSeventhPost: 'После титров: Тётушка Ро до сих пор вяжет твой второй свитер.',
  endingUnraveledTitle: 'Истинный финал IV · Распущенная нить',
  endingUnraveledBody:
    'Ты опускаешь кончик нити в старый каменный колодец. Ряд за рядом чужие стежки распускаются обратно в мягкий клевер. На рассвете тётушка Ро выходит на крыльцо без масок и закрытых крючков — просто встретить утро.',
  endingAct2Title: 'Финал V · Нижние Пасеки',
  endingAct2Body:
    'На заброшенном полустанке запечатанное расписание 1994 года теряет силу. Возвращаешься ли ты в долину за Милой и Пухлей или обрываешь маршрут навсегда — ветер впервые перешагивает за холмы.',
  endingSolsticeTitle: 'Финал VI · Тихое солнцестояние',
  endingSolsticeBody:
    'Живой уголь зажигает фонарь солнцестояния в подземной Галерее корней. Шесть соломенных перьев и седьмое вязаное перо ложатся рядом, а зимний иней над поляной тает в тёплую росу.',
  expansionsTabLabel: 'Дополнения',
  warmthLabel: 'Тепло',
  postOfficeLabel: 'Почта',
  rootGalleryLabel: 'Галерея корней',
  playAgain: 'В главное меню',
  difficulties: {
    story: 'Пастель',
    classic: 'Классика',
    dread: 'Глубина',
  },
  graphics: {
    low: 'Низкая',
    medium: 'Средняя',
    high: 'Высокая',
    ultra: 'Ультра',
  },
  chapters: {
    ch_1: { title: 'Глава 1 · Приезд', subtitle: 'Дни 1–3 · Тёплый приём' },
    ch_2: { title: 'Глава 2 · Вольер', subtitle: 'Дни 4–6 · Семь на шесть' },
    ch_3: { title: 'Глава 3 · Соседи', subtitle: 'Дни 7–9 · Первый хор' },
    ch_4: { title: 'Глава 4 · Борозда', subtitle: 'Дни 10–12 · Зуб и взгляд' },
    ch_5: { title: 'Глава 5 · Погреб', subtitle: 'Дни 13–14 · Тихая вода' },
    ch_6: { title: 'Глава 6 · Сад', subtitle: 'Дни 15–17 · Тени к дому' },
    ch_7: { title: 'Глава 7 · Шерсть', subtitle: 'Дни 18–20 · До рассвета' },
    ch_8: { title: 'Глава 8 · Урожай', subtitle: 'День 21 · Финальный стежок' },
  },
  artifacts: {
    pink_seedling: 'Розовый росток',
    seventh_feather: 'Седьмое перо',
    aunt_ro_tape: 'Кассета Ро',
    giant_tooth: 'Зуб из пруда',
    mask_ribbon: 'Тесёмка Милы',
    cellar_key: 'Свет погреба',
    knitted_sweater: 'Свитер 21 ряд',
    meadow_eye: 'Вежливое семя',
  },
};

const PARTIAL_TRANSLATIONS: Record<LanguageCode, Partial<UIStrings>> = {
  en: EN,
  ru: RU,
  uk: {
    gameTitle: 'Тиха Ферма',
    gameSubtitle: 'Тиха Галявина · 21 день у тітоньки Ро',
    newGame: 'Нова гра',
    continueGame: 'Продовжити',
    chapterSelect: 'Вибір глави',
    settings: 'Налаштування',
    fullscreen: 'На весь екран',
    dayLabel: 'День',
    cozyLabel: 'Затишок',
    sweaterRows: 'Светр',
    journal: 'Щоденник',
    pause: 'Пауза',
    resume: 'Продовжити',
    mainMenu: 'Головне меню',
    plantAction: 'Посадити',
    waterAction: 'Полити',
    harvestAction: 'Зібрати',
    fishAction: 'Риболовля',
    knitEvening: 'Вечір і в’язання',
    close: 'Закрити',
    nextLabel: 'Далі',
    backLabel: 'Назад',
    difficulties: { story: 'Пастель', classic: 'Класика', dread: 'Глибина' },
    graphics: { low: 'Низька', medium: 'Середня', high: 'Висока', ultra: 'Ультра' },
  },
  fr: {
    gameTitle: 'Ferme Silencieuse',
    gameSubtitle: 'Pré Tranquille · 21 jours chez Tante Ro',
    newGame: 'Nouvelle Partie',
    continueGame: 'Continuer',
    chapterSelect: 'Chapitres',
    settings: 'Paramètres',
    fullscreen: 'Plein Écran',
    dayLabel: 'Jour',
    cozyLabel: 'Confort',
    sweaterRows: 'Pull',
    journal: 'Journal',
    pause: 'Pause',
    resume: 'Reprendre',
    mainMenu: 'Menu Principal',
    plantAction: 'Planter',
    waterAction: 'Arroser',
    harvestAction: 'Récolter',
    fishAction: 'Pêcher',
    knitEvening: 'Soirée & Tricot',
    difficulties: { story: 'Pastel', classic: 'Classique', dread: 'Profondeur' },
  },
  de: {
    gameTitle: 'Stille Farm',
    gameSubtitle: 'Stille Wiese · 21 Tage bei Tante Ro',
    newGame: 'Neues Spiel',
    continueGame: 'Fortsetzen',
    chapterSelect: 'Kapitel',
    settings: 'Einstellungen',
    fullscreen: 'Vollbild',
    dayLabel: 'Tag',
    cozyLabel: 'Gemütlich',
    sweaterRows: 'Pullover',
    journal: 'Tagebuch',
    pause: 'Pause',
    resume: 'Weiter',
    mainMenu: 'Hauptmenü',
    plantAction: 'Pflanzen',
    waterAction: 'Gießen',
    harvestAction: 'Ernten',
    fishAction: 'Angeln',
    knitEvening: 'Abend & Stricken',
    difficulties: { story: 'Pastell', classic: 'Klassik', dread: 'Tiefe' },
  },
  es: {
    gameTitle: 'Granja Silenciosa',
    gameSubtitle: 'Prado Tranquilo · 21 días con Tía Ro',
    newGame: 'Nueva Partida',
    continueGame: 'Continuar',
    chapterSelect: 'Capítulos',
    settings: 'Ajustes',
    fullscreen: 'Pantalla Completa',
    dayLabel: 'Día',
    cozyLabel: 'Calidez',
    sweaterRows: 'Suéter',
    journal: 'Diario',
    pause: 'Pausa',
    resume: 'Reanudar',
    mainMenu: 'Menú Principal',
    plantAction: 'Plantar',
    waterAction: 'Regar',
    harvestAction: 'Cosechar',
    fishAction: 'Pescar',
    knitEvening: 'Noche y Tejido',
    difficulties: { story: 'Pastel', classic: 'Clásico', dread: 'Sombra' },
  },
  pt: {
    gameTitle: 'Fazenda Silenciosa',
    gameSubtitle: 'Prado Calmo · 21 dias com Tia Ro',
    newGame: 'Novo Jogo',
    continueGame: 'Continuar',
    chapterSelect: 'Capítulos',
    settings: 'Configurações',
    fullscreen: 'Tela Cheia',
    dayLabel: 'Dia',
    cozyLabel: 'Aconchego',
    sweaterRows: 'Suéter',
    journal: 'Diário',
    pause: 'Pausa',
    resume: 'Retomar',
    mainMenu: 'Menu Principal',
    plantAction: 'Plantar',
    waterAction: 'Regar',
    harvestAction: 'Colher',
    fishAction: 'Pescar',
    knitEvening: 'Noite e Tricô',
    difficulties: { story: 'Pastel', classic: 'Clássico', dread: 'Profundo' },
  },
  zh: {
    gameTitle: '寂静农场',
    gameSubtitle: '宁静草甸 · 罗姨妈的21天',
    newGame: '新游戏',
    continueGame: '继续游戏',
    chapterSelect: '章节选择',
    settings: '设置',
    fullscreen: '全屏',
    dayLabel: '第',
    cozyLabel: '温馨度',
    sweaterRows: '毛衣',
    journal: '日记',
    pause: '暂停',
    resume: '继续',
    mainMenu: '主菜单',
    plantAction: '播种',
    waterAction: '浇水',
    harvestAction: '收获',
    fishAction: '钓鱼',
    knitEvening: '夜晚与编织',
    difficulties: { story: '柔和', classic: '经典', dread: '深土' },
    graphics: { low: '低', medium: '中', high: '高', ultra: '极高' },
  },
  ja: {
    gameTitle: 'サイレント・ファーム',
    gameSubtitle: '静かな牧草地 · ロ叔母さんとの21日間',
    newGame: 'はじめから',
    continueGame: 'つづきから',
    chapterSelect: 'チャプター選択',
    settings: '設定',
    fullscreen: '全画面',
    dayLabel: '日目',
    cozyLabel: '心地よさ',
    sweaterRows: 'セーター',
    journal: '日記',
    pause: 'ポーズ',
    resume: '再開',
    mainMenu: 'タイトルへ',
    plantAction: '植える',
    waterAction: '水やり',
    harvestAction: '収穫',
    fishAction: '釣り',
    knitEvening: '夜と編み物',
    difficulties: { story: 'パステル', classic: 'クラシック', dread: '深層' },
    graphics: { low: '低', medium: '中', high: '高', ultra: '最高' },
  },
  pl: {
    gameTitle: 'Cicha Farma',
    gameSubtitle: 'Spokojna Łąka · 21 dni u Cioci Ro',
    newGame: 'Nowa Gra',
    continueGame: 'Kontynuuj',
    chapterSelect: 'Rozdziały',
    settings: 'Ustawienia',
    fullscreen: 'Pełny ekran',
    dayLabel: 'Dzień',
    cozyLabel: 'Przytulność',
    sweaterRows: 'Sweter',
    journal: 'Dziennik',
    pause: 'Pauza',
    resume: 'Wznów',
    mainMenu: 'Menu Główne',
    plantAction: 'Sadź',
    waterAction: 'Podlej',
    harvestAction: 'Zbierz',
    fishAction: 'Łów',
    knitEvening: 'Wieczór i Sweter',
  },
  it: {
    gameTitle: 'Fattoria Silenziosa',
    gameSubtitle: 'Prato Quieto · 21 giorni da Zia Ro',
    newGame: 'Nuova Partita',
    continueGame: 'Continua',
    chapterSelect: 'Capitoli',
    settings: 'Impostazioni',
    fullscreen: 'Schermo Intero',
    dayLabel: 'Giorno',
    cozyLabel: 'Conforto',
    sweaterRows: 'Maglione',
    journal: 'Diario',
    pause: 'Pausa',
    resume: 'Riprendi',
    mainMenu: 'Menu Principale',
    plantAction: 'Pianta',
    waterAction: 'Annaffia',
    harvestAction: 'Raccogli',
    fishAction: 'Pesca',
    knitEvening: 'Sera e Maglia',
  },
  vi: {
    gameTitle: 'Nông Trại Tĩnh Lặng',
    gameSubtitle: 'Đồng Cỏ Yên Ả · 21 ngày cùng Dì Ro',
    newGame: 'Chơi Mới',
    continueGame: 'Tiếp Tục',
    chapterSelect: 'Chọn Chương',
    settings: 'Cài Đặt',
    fullscreen: 'Toàn Màn Hình',
    dayLabel: 'Ngày',
    cozyLabel: 'Ấm Áp',
    sweaterRows: 'Áo Len',
    journal: 'Nhật Ký',
    pause: 'Tạm Dừng',
    resume: 'Tiếp Tục',
    mainMenu: 'Menu Chính',
    plantAction: 'Gieo Hạt',
    waterAction: 'Tưới Nước',
    harvestAction: 'Thu Hoạch',
    fishAction: 'Câu Cá',
    knitEvening: 'Đêm & Đan Len',
  },
  ar: {
    gameTitle: 'المزرعة الصامتة',
    gameSubtitle: 'المرج الهادئ · ٢١ يوماً مع العمة رو',
    newGame: 'لعبة جديدة',
    continueGame: 'استمرار',
    chapterSelect: 'اختيار الفصل',
    settings: 'الإعدادات',
    fullscreen: 'ملء الشاشة',
    dayLabel: 'اليوم',
    cozyLabel: 'الدفء',
    sweaterRows: 'السترة',
    journal: 'المذكرات',
    pause: 'إيقاف مؤقت',
    resume: 'استئناف',
    mainMenu: 'القائمة الرئيسية',
    plantAction: 'زراعة',
    waterAction: 'سقي',
    harvestAction: 'حصاد',
    fishAction: 'صيد',
    knitEvening: 'المساء والحياكة',
  },
  fa: {
    gameTitle: 'مزرعه خاموش',
    gameSubtitle: 'چمنزار آرام · ۲۱ روز با خاله رو',
    newGame: 'بازی جدید',
    continueGame: 'ادامه',
    chapterSelect: 'انتخاب فصل',
    settings: 'تنظیمات',
    fullscreen: 'تمام صفحه',
    dayLabel: 'روز',
    cozyLabel: 'آرامش',
    sweaterRows: 'ژاکت',
    journal: 'دفترچه',
    pause: 'توقف',
    resume: 'ادامه',
    mainMenu: 'منوی اصلی',
    plantAction: 'کاشتن',
    waterAction: 'آبیاری',
    harvestAction: 'برداشت',
    fishAction: 'ماهیگیری',
    knitEvening: 'شب و بافتنی',
  },
  elvish: {
    gameTitle: 'Dîn Mar · Silent Farm',
    gameSubtitle: 'Nand Quenië · 21 Aurë ar Ro',
    newGame: 'Yesta',
    continueGame: 'Vorima',
    chapterSelect: 'Parmen',
    settings: 'Cermë',
    fullscreen: 'Calad Palan',
    dayLabel: 'Aurë',
    cozyLabel: 'Lairë',
    sweaterRows: 'Lanë',
    journal: 'Quenta',
    pause: 'Pusta',
    resume: 'Lelya',
    mainMenu: 'Menel',
    plantAction: 'Yavë',
    waterAction: 'Nén',
    harvestAction: 'Yávië',
    fishAction: 'Lingwë',
    knitEvening: 'Lómë',
  },
  orcish: {
    gameTitle: 'Ghash-Bûrz Farm',
    gameSubtitle: 'Lug-Krimp · 21 Ashdurb',
    newGame: 'Bûrz-Start',
    continueGame: 'Gimb-More',
    chapterSelect: 'Durb-List',
    settings: 'Krimpatul',
    fullscreen: 'Wide-Eye',
    dayLabel: 'Ash',
    cozyLabel: 'Warm-Rot',
    sweaterRows: 'Skin-Weave',
    journal: 'Scratch-Book',
    pause: 'Halt',
    resume: 'March',
    mainMenu: 'Pit-Gate',
    plantAction: 'Bury',
    waterAction: 'Pour',
    harvestAction: 'Rip',
    fishAction: 'Hook',
    knitEvening: 'Dusk-Weave',
  },
};

export function getStrings(lang: LanguageCode): UIStrings {
  const base = lang === 'ru' ? RU : EN;
  const override = PARTIAL_TRANSLATIONS[lang] ?? {};
  return {
    ...base,
    ...override,
    difficulties: { ...base.difficulties, ...(override.difficulties ?? {}) },
    graphics: { ...base.graphics, ...(override.graphics ?? {}) },
    chapters: { ...base.chapters, ...(override.chapters ?? {}) },
    artifacts: { ...base.artifacts, ...(override.artifacts ?? {}) },
  };
}

export function isRtlLanguage(lang: LanguageCode): boolean {
  return lang === 'ar' || lang === 'fa';
}
