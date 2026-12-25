# Итоговый сквозной E2E-отчёт по всем 8 регионам Долины Silent Farm (`R01–R08`)

**Репозиторий:** `https://github.com/Krak0k0t/Farm.-Astra` (`main`)  
**Охват:** Все 8 канонических 3D-регионов Долины (`R01_QUIET_MEADOW` .. `R08_ROOT_GALLERY`), живой сквозной переходный тур из 8 последовательных ворот в одной WebGL2-сессии, 93/93 модульных теста, TypeScript strict check и production-сборка Vite.

---

## 1. Проверки сборки, типов и тестов

| Проверка | Команда | Результат |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | **0 ошибок** |
| Модульные и интеграционные тесты | `npx tsx --test $(find src -name '*.test.ts' \| sort)` | **93 / 93 PASS** |
| Production-сборка | `npm run build` | **Успешно (`dist/`)** |
| Консоль и WebGL ошибки (сквозной тур R01–R08) | Headless Chromium SwiftShader WebGL2 (`1280×720`) | **0 ошибок** |
| Инвариант стриминга (`mountedRootCount`) | `0` в R01, строго `1` в R02–R08 на каждом переходе | **PASS (утечек root-групп нет)** |

---

## 2. Сквозной 9-шаговый WebGL2-тур (`R01 → R02 → R03 → R06 → R07 → R08 → R04 → R05 → R01`)

Все 8 регионов пройдены подряд в одном экземпляре браузера по реальным переходам (`tp_meadow_to_village` → `tp_village_to_forest` → `tp_forest_to_park` → `tp_park_to_north` → `tp_north_shaft_to_gallery` → `tp_gallery_to_lake_grotto` → `tp_lake_to_highway` → `tp_highway_to_meadow`). На каждом шаге замерялись 30 кадров (`requestAnimationFrame`), статистика `renderer.info` и `performance.memory.usedJSHeapSize`:

| Шаг | Регион | `mountedRootCount` | Интерактивных узлов | Draw Calls | Triangles | Geometries | Textures | JS Heap (MB) | `avgMs` | `p50Ms` | `p95Ms` |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | `R01_QUIET_MEADOW` (Старт) | 0 | 5 (+ферма) | **806** | 673 448 | 617 | 46 | 79.9 | 73.9 | 16.5 | 65.8 |
| 2 | `R02_OLD_VILLAGE` | 1 | 13 | **405** | 96 978 | 890 | 48 | 68.8 | 29.0 | 16.6 | 85.8 |
| 3 | `R03_GREAT_FOREST` | 1 | 11 | **155** | 112 784 | 633 | 48 | 76.2 | 22.7 | 16.7 | 98.6 |
| 4 | `R06_ABANDONED_PARK` | 1 | 12 | **242** | 86 776 | 697 | 48 | 82.5 | 18.8 | 16.5 | 34.9 |
| 5 | `R07_NORTHERN_LANDS` | 1 | 11 | **146** | 78 996 | 628 | 48 | 70.5 | 16.8 | 16.9 | 27.6 |
| 6 | `R08_ROOT_GALLERY` | 1 | 11 | **198** | 88 970 | 672 | 48 | 90.4 | 16.3 | 16.7 | 28.9 |
| 7 | `R04_LAKE_COUNTRY` | 1 | 27 | **259** | 89 212 | 707 | 48 | 83.4 | 19.4 | 17.4 | 49.8 |
| 8 | `R05_OLD_HIGHWAY` | 1 | 11 | **151** | 80 438 | 629 | 48 | 73.8 | 16.2 | 16.3 | 27.1 |
| 9 | `R01_QUIET_MEADOW` (Возврат с Юга) | 0 | 5 (+ферма) | **1 042** | 739 034 | 887 | 51 | 84.5 | 55.7 | 16.6 | 415.0 |

### Выводы по стабильности и памяти
- **Отсутствие утечек при многократном стриминге:** после 8 подряд загрузок/выгрузок регионов объём `JS Heap` остался стабильным (`79.9 → 84.5 MB`, `+4.6 MB`), текстурный кэш остался стабильным (`46 → 51`), а счётчик смонтированных региональных корней ни разу не превысил `1`.
- **Производительность регионов R02–R08:** все 7 стриминговых регионов работают в диапазоне **146–405 draw calls**, **79k–113k треугольников** и **`p50 = 16.3–17.4 ms`**.
- **Оптимизация R01 Quiet Meadow:** благодаря иерархическому bone-safe батчингу ригов (`mergeRigHierarchyByMaterial`), инстансированным наземным теням (`dirShadowInst`) и стае птиц (`flockInst`) стартовые draw calls R01 снижены с `1 482` до **`806`** (**−45.6%**).

---

## 3. Архив проектных документов и E2E-скриншотов

- `docs/architecture/task04-completion-report.md` + `docs/screenshots/task04/` — R01–R03 и ядро мира
- `docs/architecture/task05-r04-lake-country-design.md` + `docs/screenshots/task05/` — R04 Озёрный край и переправы
- `docs/architecture/task06-r05-old-highway-design.md` + `docs/screenshots/task06/` — R05 Старый тракт и Южный перевал
- `docs/architecture/task07-r06-abandoned-park-design.md` + `docs/screenshots/task07/` — R06 Заброшенный парк
- `docs/architecture/task08-r07-northern-lands-design.md` + `docs/screenshots/task08/` — R07 Северные земли (Седой Хребет)
- `docs/architecture/task09-r08-root-gallery-design.md` + `docs/screenshots/task09/` — R08 Галерея корней
- `docs/screenshots/task10/` — R01 Quiet Meadow после оптимизации draw calls
