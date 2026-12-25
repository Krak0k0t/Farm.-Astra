# Task 12 — Система свидетельств, противоречий и сопоставления (`mysteryEngine.ts`)

## 1. Структура свидетельства (`MysteryEvidenceDefinition`)

Каждое из 25 записей каталога (`19` первичных улик по всем 8 регионам + `6` синтезированных выводов) содержит:
- `id`, `titleRu/En`, `descriptionRu/En`, `type` (все 10 канонических типов: `document`, `memory`, `object`, `photo`, `audio`, `observed_event`, `environmental_trace`, `npc_testimony`, `anomaly`, `synthesis`);
- `regionId`, `sourceRu/En`, `era`, `storyline` (6 сквозных линий), `reliability` (`verified | partial | contradicted`);
- `relatedIds`, `contradictsIds` (явная подсветка противоречий в журнале, например `ev_r01_ro_away_letter` ↔ `ev_r01_five_in_window` / `ev_r05_timetable_1994`);
- `alternativeSources` и `actHint`.

## 2. Жизненный цикл и сохранение (Save v2)

- **3 состояния (`EvidenceState`):** `undiscovered` (не показывается в журнале) → `discovered` (найдено при взаимодействии в мире/диалоге) → `linked` (изучено и соединено через сопоставление).
- **Защита от дублирования:** повторное обнаружение идемпотентно и не понижает статус `linked`.
- **Обратная совместимость Save v2:** поле `world.mystery?: MysteryProgressState` хранится внутри `GlobalWorldState` и безопасно инициализируется через `ensureMysteryState()` при загрузке старых слотов.

## 3. Журнал расследований (`DiaryModal`)

Интегрирован второй вкладкой **«Расследование / Investigation»** прямо внутри существующего `DiaryModal` (`src/components/Modals.tsx`):
- отображает только фактически найденные игроком улики, метки региона, статуса и противоречий;
- позволяет выбрать любые 2 найденные улики и нажать **«Сопоставить»** — при совпадении открывает сквозной вывод (`synthesis`), флаг мира и новые реплики NPC; при несовпадении фиксирует безопасную гипотезу;
- отображает активные акты истории и принятые решения (`worldState.decisions`).
