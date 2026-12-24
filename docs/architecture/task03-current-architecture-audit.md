# Task 03A — Аудит текущей архитектуры Silent Farm и план внедрения Global World Architecture

**Дата аудита:** Этап 03A (после утверждения World Bible в коммите `ae6cfcb`)  
**Базовый коммит:** `ae6cfcb` (включает переработку персонажей/лис `129740d` и World Bible `adf56b9`..`ae6cfcb`)  
**Ограничение этапа 03A:** ни одна игровая система ещё не переписана — документ фиксирует фактическое состояние кода, базовые замеры производительности, риски и точный план подэтапов 03B–03G.

---

## 1. Аудит десяти систем проекта (Task 03 · Часть 1)

### 1.1. World Bible (`docs/world-bible/`)
- 9 документов (1 217 строк, 22 982 слова), прошедших полную проверку соответствия игровому канону (47/47 якорей, 27/27 персонажей, 8/8 регионов).
- Сформирована полная матрица трассировки канона к программным модулям: [`./world-bible-systems-matrix.md`](./world-bible-systems-matrix.md).

### 1.2. Текущий ландшафт (`src/scene/worldLayout.ts`, 304 строки)
- Описывает **единственный** регион — Тихую Поляну (`WORLD_BOUNDS`: `minX=-64, maxX=64, minZ=-60, maxZ=62`, `homesteadFlatRadius=21.5`).
- Содержит чистые детерминированные функции высоты (`getMeadowTerrainHeight`), водной маски (`isInMeadowWater`), наклонов (`computeTerrainSlopeAngles`) и цветовой модуляции грунта (`computeMeadowGroundTint`), а также 6 ориентиров (`OUTER_LANDMARKS`), сад (`ORCHARD_POS`), почту (`POST_OFFICE_POS`) и остановку (`BUS_STOP_POS`).
- **Ограничение:** координаты и рельеф жёстко привязаны к `R01_QUIET_MEADOW`. При расширении до 8 регионов `worldLayout.ts` остаётся каноническим провайдером высоты/ориентиров именно для Тихой Поляны, а глобальная адресация, границы, ворота переходов и метаданные всех 8 регионов выносятся в `src/world/worldRegistry.ts`.

### 1.3. Игровой рендерер и зависимости (`src/scene/SilentFarmScene.ts`, ~6 800 строк)
- Создаёт `THREE.WebGLRenderer` (ACESFilmic, `SRGBColorSpace`), `EffectComposer` (`RenderPass`, `UnrealBloomPass`, `DreadPostShader`), `OrbitControls`, `RoomEnvironment` PMREM, процедурную сцену Тихой Поляны, 10 диорамных интерьеров, `livingValley` (52k инстансов травы, 640 камней, 18 птиц, 4 процедурные рыжие лисы из `foxRig.ts`), `trailGarden`, `guidanceVisuals`, `characters.ts` / `models.ts`.
- **Сильная сторона:** уже реализован подробный `dispose()` (строки 6647–6795), освобождающий геометрии, материалы, текстуры, тени и постобработку, а также паттерн zero-GC scratch-векторов (`_v1`, `_gaitPoseOut`, `_facePoseOut`, `_npcExprOut`).
- **Ограничение:** вся сцена Тихой Поляны собирается синхронно внутри одного замыкания `mountSilentFarmScene` и не разделена на монтируемый/выгружаемый `RegionSceneInstance`. Для 03F–03G необходимо аккуратно ввести интерфейс `WorldStreamingController` и адаптер `R01_QUIET_MEADOW` без разрушения работающей стартовой локации.

### 1.4. Игровая логика (`src/game/gameLogic.ts`, 2 065 строк)
- Содержит чистые функции симуляции (`GameSimulationState`), 8 глав (`CHAPTERS`), `computeDread` (0..1 от дня, урожая и дельт Дня 12), расчёт 3 базовых концовок (`resolveDay21Ending`: `seventh` / `sweater` / `harvest`) + 3 расширенные концовки в `expansions.ts` (`unraveled`, `lower_apiaries`, `solstice`).
- **Точка интеграции:** `computeDread(state)` используется повсеместно (постпроцессинг, аудио, диалоги, аномалии, тесты). **Критическое правило:** `computeDread` нельзя ломать или удалять — новый `RootMemoryEngine` должен принимать выход `computeDread` как один из входов и обеспечивать двустороннюю согласованность с 4 фазами дрейфа.

### 1.5. Существующая система сохранений (`gameLogic.ts`, `App.tsx`)
- 3 ключа `localStorage`:
  - `silent_farm_prefs_v1` (настройки графики/языка/управления в `App.tsx`);
  - `silent_farm_progress_v1` (`SaveProgress` — глобальные главы, артефакты, концовки, `milaPrequelImpact`);
  - `silent_farm_active_run_v1` (`GameSimulationState` — **единственный** активный забег).
- **Ограничения и риски:** нет `schemaVersion`, нет независимых слотов, нет контрольных сумм и резервной копии (при частичной порче JSON `loadSaveProgress` тихо сбрасывает прогресс к дефолту), нет места для 8 регионов, 27 NPC, 5 осей отношений, сезонов, инвентаря и последствий решений.
- **Точки вызова в `App.tsx`:** `loadSaveProgress`, `persistSaveProgress`, `saveActiveRunState`, `loadActiveRunState`, `clearActiveRunState` (плюс тесты в `gameLogic.test.ts`). Новый `SaveManager` (03D) обязан автоматически мигрировать v1 → v2 и сохранять полную обратную совместимость всех существующих экспортируемых функций.

### 1.6. Загрузка ресурсов (`src/scene/texturePipeline.ts`, 264 строки)
- Модульный `ProceduralTextureCache` (`sharedTextureCache`) кэширует `ProceduralTextureSet` и выполняет фоновый `ImageBitmap` warmup, предотвращая повторный синтез текстур.
- `createKtx2Pipeline` лениво инициализирует `KTX2Loader` только при явном запросе `.ktx2`.
- `AssetProgressTracker` отслеживает этапы `cache → ktx2 → scene → shaders → ready` и пишет `document.body.dataset.loadProgress`.
- **Точка интеграции:** `WorldStreamingController` (03F) использует `sharedTextureCache` как общий невыгружаемый пул базовых текстур (помечая общие ресурсы `userData.sharedResource = true`), освобождая при выгрузке региона только уникальные геометрии, материалы и локальные текстуры региона.

### 1.7. Управление игровым временем (`types.ts`, `gameLogic.ts`, `App.tsx`)
- Текущая модель дискретна: `day` (`1..21` / `22..28` / `1..7`), `phase: 'morning' | 'chores' | 'event' | 'evening'`, плюс единственные «часы» `day12ClockMinutes` (`540..840`) для режиссёрской сцены Дня 12.
- **Ограничение:** для 27 NPC с почасовыми расписаниями (`05:00`..`22:00`), 4 сезонов и событий по времени суток (`17:00` рейс, полуденный Глаз) нужна непрерывная/минутная шкала времени `WorldClock` (`minuteOfDay: 0..1439`, `dayOfSeason`, `season`, `year`, синхронизированная с `DayPhase`).

### 1.8. Существующая система NPC (`SilentFarmScene.ts`, `chapters.ts`, `characters.ts`, `livingValley.ts`)
- В сцене жёстко инстанцированы 3 наземных человеческих NPC (`mila`, `pukhlya`, `watcher`), 7 кур и 4 лисы (`foxRig.ts`). Диалоги и маршруты `neighborWalkBy` захардкожены в `SilentFarmScene.ts` и `chapters.ts`.
- **Ограничение:** невозможно масштабировать до 27 персонажей, 5 осей отношений и межрегиональных переходов без декларативного `NpcRegistry`, отделённого от 3D-рендеринга, и единого `RelationshipEngine`.

### 1.9. Существующие сюжетные флаги и концовки (`types.ts`, `gameLogic.ts`, `expansions.ts`)
- Более 30 флагов в `GameSimulationState` (`warmth`, `purity`, `sweaterRows`, `scaredChickens`, `blinkedPondDay14`, `wavedAtEyeDay12`, `unravelClues`, `postOfficeLetters`, `act2Choice`, `livingWarmth`, `pondThawed`, `rootGalleryVisions`, `day20EyeChoice`, `interiorVisits`, `unlockedArtifacts`, `ending`).
- **Инвариант:** все существующие флаги и 6 концовок сохраняются в целости, а `GlobalWorldState` умеет синхронизироваться с `GameSimulationState` (мост `syncWorldStateFromLegacySim` / `deriveLegacyMetricsFromWorld`), обеспечивая плавную эволюцию без регрессий.

### 1.10. Ключевые архитектурные ограничения и риски

| Риск | Вероятность | Последствие | Мера снижения в Task 03 |
| --- | --- | --- | --- |
| Поломка существующих 69 тестов или концовок при введении v2-сохранений | Высокая при резкой замене | Потеря регрессионной защиты | Фасадная совместимость в `gameLogic.ts`, сохранение всех сигнатур, автоматические тесты миграции v1→v2 |
| Утечка GPU-памяти или дублирование мешей при многократных переходах между регионами | Высокая | Рост VRAM и двойные коллайдеры | Строгий `AbortController`, таблица `inFlight`, явный `disposeRegionResources()` с защитой `sharedResource`, тест повторных входов/выходов |
| Ухудшение производительности Тихой Поляны из-за новых систем | Средняя | Просадка FPS на стартовой локации | Нулевые аллокации в `tick()`, ленивое обновление неактивных регионов/NPC по расписанию (throttled), сравнение бенчмарка ДО/ПОСЛЕ |
| Конфликт `computeDread` и 4 фаз Корневой памяти | Средняя | Рассогласование визуальных эффектов и сюжета | `RootMemoryEngine` объединяет базовый `computeDread` и глобальные модификаторы Долины в единый монотонно предсказуемый `driftLevel` |

---

## 2. Базовые замеры производительности ДО изменений (Baseline · коммит `ae6cfcb`)

Зафиксировано на неизменённой сборке `farm-astra/dist/` (Node + headless Chromium SwiftShader WebGL, viewport `1280×720`, canvas `896×503`):

| Метрика | Базовое значение (ДО Task 03) |
| --- | --- |
| TypeScript (`npx tsc --noEmit`) | 0 ошибок |
| Модульные тесты (`npx tsx --test`) | **69 / 69 pass** (~1 195 ms) |
| Главный JS-бандл (`vite build`) | **1 629.27 kB** (`481.41 kB` gzip) |
| Время до интерактивного стартового экрана | **463 ms** |
| Статус загрузки WebGL-сцены | `100:ready` |
| Медианное время кадра (`p50`, gameplay) | **16.7 ms** |
| Использованная куча JS (`usedJSHeapSize`) | **64.8 MB** |
| Исключения и ошибки консоли в WebGL | **0** |

---

## 3. План реализации подэтапов 03B–03G

- **03B — World Registry:** `src/world/types.ts`, `src/world/worldRegistry.ts`, `src/world/worldRegistry.test.ts` — строго типизированные ID и регистрация всех 8 регионов из World Bible.
- **03C — Global World State:** `src/world/seasonEngine.ts`, `src/world/rootMemoryEngine.ts`, `src/world/globalWorldState.ts`, `src/world/globalWorldState.test.ts` — сезоны, 4-фазная Корневая память (совместимая с `computeDread`) и централизованное состояние Долины.
- **03D — Save Architecture:** `src/save/saveSchema.ts`, `src/save/saveManager.ts`, `src/save/saveManager.test.ts` — `schemaVersion: 2`, 5 независимых слотов, миграция v1→v2, контрольные суммы, защита от порчи и бэкапы.
- **03E — Entity Architecture:** `src/world/npcRegistry.ts`, `src/world/relationshipEngine.ts`, `src/world/eventEngine.ts`, `src/world/entityArchitecture.test.ts` — 27 NPC + расписания, 5-осевые отношения с последствиями, централизованная система событий.
- **03F — World Streaming:** `src/world/worldStreaming.ts`, `src/world/worldStreaming.test.ts` — асинхронный стриминг, точки перехода, защита от дубликатов/гонок, отмена, очистка GPU-ресурсов, сохранение состояния региона и непрерывность NPC.
- **03G — Интеграция, замеры ДО/ПОСЛЕ и пуш:** подключение в `gameLogic.ts`, `SilentFarmScene.ts`, `App.tsx` без разрушения существующей игры, повторный замер WebGL-производительности, полный прогон тестов/сборки, обновление документации и пуш на GitHub.
