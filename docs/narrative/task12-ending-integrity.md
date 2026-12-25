# Task 12 — Целостность шести канонических концовок и трёх дополнительных кампаний

Проверено по `src/game/gameLogic.ts`, `src/game/expansions.ts`, `src/components/Modals.tsx` и автотестам `src/world/mysteryEngine.test.ts`.

## 1. Сохранение точных канонических условий

Ни один ID концовки и ни одно условие достижения не изменялись:

| ID концовки | Точное условие в коде | Статус проверки |
| --- | --- | --- |
| `harvest` | `resolveEnding`: `purity >= warmth` (без срабатывания `seventh`) | PASS (`mysteryEngine.test.ts`) |
| `sweater` | `resolveEnding`: `warmth > purity` (без срабатывания `seventh`) | PASS (`mysteryEngine.test.ts`) |
| `seventh` | `resolveEnding`: `!scaredChickens && blinkedPondDay14 && sweaterRows >= 20` | PASS (`mysteryEngine.test.ts`) |
| `unraveled` | `performOldWellUnravel`: 5 улик распускания (`stone_cairn`, `cedar_dock`, `cellar`, `barn`, `old_well`) + ритуал у колодца | PASS (`mysteryEngine.test.ts`) |
| `lower_apiaries` | `advanceLowerApiariesAct2Choice`: сохранены оба канонических исхода (`return_for_mila` и `break_loop`) | PASS (`mysteryEngine.test.ts`) |
| `solstice` | `performWinterSolsticeEnding`: `livingWarmth > 35` и 4 откровения Галереи (`root_comb`, `seven_feathers_nest`, `warm_seed_heart`, `solstice_lantern`) | PASS (`mysteryEngine.test.ts`) |

## 2. Сквозное обогащение финалов без ломки условий

- Функция `buildEndingNarrativeEpilogue(ending, worldState, isRu)` в `src/world/mysteryEngine.ts` дополняет экран финала (`EndingScreen`) фактическим итогом расследования игрока: числом открытых свидетельств и сопоставлений, судьбой звонницы Марфы (`belfry_rings_at_noon`), освобождением Милы (`mila_unmasked`), покоем Одиннадцати (`eleven_released`) и прощанием Ро и Веры у Живого Семени (`syn_solstice_reconciliation`).
- Все 3 дополнительные кампании (`mila_prequel`, `lower_apiaries`, `winter_frost`) полностью сохранены (`EXPANSION_CAMPAIGNS.length === 3`).
