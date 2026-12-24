# Матрица соответствия World Bible ↔ программных систем Silent Farm

**Назначение:** Сквозная трассировка каждого канонического элемента из `docs/world-bible/` к конкретным программным модулям, типам данных, полям сохранений и этапам реализации. Ни одна деталь World Bible не теряется при переходе к коду.

---

## 1. Главная матрица соответствия

| Канонический элемент World Bible | Источник в World Bible | Программная система | Целевые модули в `src/` | Сохранение (`SaveSlotV2`) | Статус в Task 03 |
| --- | --- | --- | --- | --- | --- |
| **8 регионов Долины** (`R01..R08`), границы, высоты, переходы, климат, объекты, коллекции | `01-geography-and-regions.md`, `06-exploration-...md` | **World Registry** | `src/world/types.ts`, `src/world/worldRegistry.ts` | `world.regions[RegionId]` | Реализуется в **03B** |
| **Бесшовные и условные переходы, загрузка/выгрузка, очистка GPU** | `01-geography-and-regions.md` §2 | **World Streaming** | `src/world/worldStreaming.ts` | `world.currentRegion`, `world.regions[id].runtimeSnapshot` | Реализуется в **03F** |
| **4 фазы дрейфа Корневой памяти** (`0.00–1.00`), 6 носителей, 6 ограничений | `03-root-memory-mythology.md` | **Root Memory Engine** | `src/world/rootMemoryEngine.ts` (совместим с `computeDread`) | `world.rootMemory` | Реализуется в **03C** |
| **4 сезона** (`spring`, `summer`, `autumn`, `winter`), погода, «Мягкое небо», доступность маршрутов (лёд/спад воды/таяние ледника) | `07-living-world-cycles.md` §§1–3 | **Season & Weather Engine** | `src/world/seasonEngine.ts` | `world.time.season`, `world.weather` | Реализуется в **03C** |
| **Глобальное состояние Долины** (время, день, год, решения, последствия, флаги актов I–IV) | `07-living-world-cycles.md` §6, `08-narrative-web-and-acts.md` | **Global World State** | `src/world/globalWorldState.ts` | `world` (единый сериализуемый снимок) | Реализуется в **03C** |
| **27 персонажей** (6 ядра Поляны + 19 жителей + 2 секретных), биография, расписания, поведение, секреты, личные дуги | `04-characters-cast.md` | **NPC Registry & Schedule Resolver** | `src/world/npcRegistry.ts` | `world.npcs[NpcId]` | Реализуется в **03E** |
| **5 осей отношений** (`trust`, `warmth`, `secret`, `caution`, `memory`) + граф связей между NPC + последствия порогов | `05-social-structure-and-economy.md` §6 | **Relationship Engine** | `src/world/relationshipEngine.ts` | `world.relationships[NpcId]` | Реализуется в **03E** |
| **Сюжетные, сезонные, погодные, социальные и скрытые события** (включая 8 праздников и редкие встречи) | `07-living-world-cycles.md` §§4–5, `08-narrative-web-and-acts.md` | **Event Engine** | `src/world/eventEngine.ts` | `world.events[EventId]` | Реализуется в **03E** |
| **6 концовок** (`harvest`, `sweater`, `seventh`, `unraveled`, `lower_apiaries` [2 варианта], `solstice`) + 4 акта + 3 доп. кампании | `08-narrative-web-and-acts.md` §§1, 3, 5 | **Narrative State & Ending Bridge** | `src/game/gameLogic.ts` + `src/game/expansions.ts` + `src/world/globalWorldState.ts` | `campaign`, `legacyRun`, `meta.discoveredEndings` | Интегрируется в **03C + 03G** |
| **8 канонических артефактов** + 8 региональных коллекций (письма 1994, Атлас Аглаи, Дно Зеркального, Штемпели, Плёнки, Керны, Янтарные отпечатки) | `06-exploration-...md`, `08-narrative-web-and-acts.md` §3 | **Artifact & Discovery System** | `src/world/worldRegistry.ts`, `src/world/globalWorldState.ts`, `src/save/saveSchema.ts` | `inventory`, `discoveredSecrets`, `regions[id].discoveredCollections` | Данные и хранение в **03B–03D**; UI/контент в Этапах 3–5 |
| **Двойная экономика** (монеты + бартер), ремёсла, инвентарь, 4 культуры Тихой Поляны + сезонные культуры | `05-social-structure-and-economy.md` §§2–3, `03-...md` §7 | **Inventory & Economy Schema** | `src/save/saveSchema.ts`, `src/world/globalWorldState.ts` | `inventory` (`currency`, `items`, `tools`, `recipes`) | Контракт и сохранение в **03D**; UI/крафт в Этапе 3 |
| **Версионированные сохранения, 5 независимых слотов, миграция v1 → v2, контрольные суммы и бэкап** | `Gllobal.txt` §9, `Task03.txt` Часть 5 | **Save Architecture v2** | `src/save/saveSchema.ts`, `src/save/saveManager.ts` | `localStorage` (`silent_farm_save_v2_*` + бэкап) | Реализуется в **03D** |
| **5 социальных конфликтов и эволюция территорий** (перевал, письма 1994, маска Милы, звонница, вырубка) | `05-...md` §4, `07-...md` §6 | **World Decisions & Consequences** | `src/world/globalWorldState.ts` (`WorldDecisionId`, `WorldConsequenceId`) | `world.decisions`, `world.consequences` | Реализуется в **03C + 03E** |
| **Рыжие лисы (4 стаи) и сезонная смена меха** | `04-...md` (#15), `07-...md` §3 | **Fox Autonomous Wildlife Rig** | `src/scene/foxRig.ts`, `src/scene/livingValley.ts` | Синхронизация с `SeasonEngine` (`isWinter`) | Сохраняется + интегрируется в **03G** |
| **10 существующих интерьеров, арифметика, Теплица «Ноль глаз», Третий дом** | `03-...md` §7, `interiors.ts` | **Interior & Arithmetic System** | `src/game/interiors.ts` + `src/scene/SilentFarmScene.ts` | `legacyRun.interiorVisits`, `world.regions.R01_QUIET_MEADOW` | Полная совместимость в **03G** |

---

## 2. Таблица соответствия 8 регионов и 27 NPC (контроль нулевых потерь)

| Регион (`RegionId`) | Приписанные NPC (`NpcId`) | Коллекция (`CollectionId`) | Ключевой вход в Галерею / сюжетный узел |
| --- | --- | --- | --- |
| `R01_QUIET_MEADOW` | `garr`, `mila`, `pukhlya`, `aunt_ro`, `watcher`, `seventh_hen` (6) | `col_meadow_artifacts` (8) | Проталина Пруда + Погреб Ро; 21-рядный цикл |
| `R02_OLD_VILLAGE` | `marfa_kovalchuk`, `ignat_gromov`, `vera_sinitsyna`, `tihon_beryozov`, `zoya_lapina` (5) | `col_1994_letters` (11) | Архив 1994 года, звонница, чертежи 1989 г. |
| `R03_GREAT_FOREST` | `efim_voronov`, `aglaya_mokhovaya`, `fyodor_smolin`, `alpha_vixen` (4) | `col_aglaya_atlas` (12) | Хроника 1848 г., Розовый росток, настой спор |
| `R04_LAKE_COUNTRY` | `arseny_vodov`, `polina_zhemchugova`, `danila_shchukin`, `oksana_beregovaya` (4) | `col_lake_relics` (20) | Карстовый грот, 25-я чашка, гидрофон |
| `R05_OLD_HIGHWAY` | `klavdia_streltsova`, `stepan_kolyosny`, `nikolay_conductor` (3) | `col_highway_stamps` (9) | Нижние Пасеки, рейс 17:00, перевал |
| `R06_ABANDONED_PARK` | `lev_solovyov`, `inna_steklova`, `boris_karuselny` (3) | `col_park_reels` (10) | Вальс-ключ, киноплёнка 1966 г., фотоархив |
| `R07_NORTHERN_LANDS` | `ksenia_lednyova` (1) | `col_horizon4_cores` (8) | Буровая штольня № 4 (1978 г.), кассета Ро |
| `R08_ROOT_GALLERY` | `vera_vesnova` (1) *(+ встреча с `aunt_ro`)* | `col_amber_imprints` (7) | Сердцевина Семени, Алтарь Семи Перьев |

**Итого:** 8/8 регионов, 27/27 персонажей, 8/8 региональных коллекций, 4/4 сезона, 4/4 фазы Корневой памяти, 5/5 осей отношений, 6/6 концовок, 3/3 дополнительных кампании, 10/10 интерьеров — 100% покрытие без пробелов.
