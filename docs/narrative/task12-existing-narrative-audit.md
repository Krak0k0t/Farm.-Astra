# Task 12 — Аудит существующей повествовательной системы Silent Farm

**Базовая ревизия аудита:** `main` @ `d146a00` (все 8 3D-регионов `R01–R08` играбельны, 93/93 тестов).  
**Источники канона:** `docs/world-bible/01..08`, `src/game/{types,gameLogic,chapters,expansions,interiors}.ts`, `src/world/{types,worldRegistry,npcRegistry,eventEngine,relationshipEngine,rootMemoryEngine,regionDialogues,globalWorldState,index}.ts`, `src/save/{saveSchema,saveManager}.ts`.

---

## 1. Сводная карта существующей истории

| Категория | В данных (TS) | В живой игре (3D/UI) | Сохраняется (Save v2) | Последствия / Связи (до → после Task 12) |
| --- | --- | --- | --- | --- |
| **4 акта (`ActNumber 1..4`)** | `GlobalWorldState.act` | В `WorldMapModal` и `DiaryModal` | Да | До: привязано к дню; После: обновляется по сквозным сопоставлениям и `STORY_GRAPH_NODES` |
| **Главы (`CHAPTERS`)** | `src/game/chapters.ts` | `ChapterSelectModal` + секретная разблокировка (5+ кликов) | Да (`SaveProgress`) | Сохранены без изменений |
| **3 доп. кампании** | `mila_prequel`, `lower_apiaries`, `winter_frost` (`expansions.ts`) | Запуск из выбора глав и экрана концовки | Да | Сохранены полностью + связаны с общими уликами `ev_r01_mila_ribbon`, `ev_r04_25th_cup`, `ev_r05_timetable_1994` |
| **6 канонических концовок** | `harvest`, `sweater`, `seventh`, `unraveled`, `lower_apiaries` (2 исхода), `solstice` | `EndingScreen` | Да | Условия не изменены; эпилог дополняется `buildEndingNarrativeEpilogue()` |
| **9 канонических решений (`WORLD_DECISION_IDS`)** | `southern_pass_fate`, `letters_1994_fate`, `mila_mask_fate`, `forest_logging_pact`, `shaft_4_policy`, `village_belfry_restored`, `park_carousel_restored`, `third_house_status`, `act2_bus_choice` | Диалоги NPC + `recordWorldDecision` | Да | Отображаются в Журнале расследований и влияют на диалоги, мир и эпилог |
| **27 канонических NPC (`NPC_IDS`)** | `src/world/npcRegistry.ts` (Группы A–G) | R01–R08 живые акторы + расписания | Да (5 осей) | После Task 12 все **27/27** имеют канонические диалоги RU/EN в `regionDialogues.ts`, реакцию на 5 осей и синтез улик |
| **8 канонических артефактов** | `ALL_ARTIFACT_IDS` (`gameLogic.ts`) | Дневник + интеракции | Да | Связаны с альтернативными путями получения улик в `MYSTERY_EVIDENCE_CATALOG` |
| **8 региональных коллекций** | `COLLECTION_IDS` (`worldRegistry.ts`) | Кристаллы/артефакты во всех 8 регионах | Да (`discoveredCollections`) | Подбор ключевых предметов автоматически заносит свидетельства в журнал расследований |
| **10 интерьеров** | `src/game/interiors.ts` | `InteriorOverlay` | Да | Сохранены без изменений |
| **20 сюжетных событий (`WORLD_EVENT_IDS`)** | `src/world/eventEngine.ts` | Запускаются из POI, NPC и часов мира | Да | Завершение событий открывает соответствующие улики и последствия |
| **Тайны 8 регионов** | `discoveredSecrets` + `MYSTERY_EVIDENCE_CATALOG` | R01–R08 + `DiaryModal` (вкладка «Расследование») | Да (`world.mystery`) | Объединены в 6 межрегиональных сопоставлений (`MYSTERY_SYNTHESES`) |

## 2. Проверка канонических опор (расхождений с World Bible не выявлено)

Все обязательные опоры сверены с `docs/world-bible/` и сохранены без искажения дат и имён:
- трагедия Веры Весновой **1969** года и рождение Седьмой курицы из её сине-серебристого шарфа;
- экспедиция «Горизонт-4» **1974–1986** (керн 1978, катушка 1986);
- Третий дом **1989** года (чертежи Тихона Берёзова, бузина);
- события **17 октября 1994 года**, рейс в **17:00**, «кроме одиннадцати», **11 чемоданов** и **11 кенотафов**;
- семь отражений (пять в окне), **25-я чашка** кинцуги 2016 года, восковая среда, 4 культуры, Теплица «Ноль глаз», маска Милы и 4 фазы дрейфа Корневой памяти.
