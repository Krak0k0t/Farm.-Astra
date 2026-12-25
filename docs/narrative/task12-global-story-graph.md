# Task 12 — Глобальный граф сюжетных зависимостей (Акты I–IV, Регионы R01–R08)

Реализован в `src/world/mysteryEngine.ts` (`STORY_GRAPH_NODES`, `MYSTERY_SYNTHESES`, `computeActiveStoryNodes`).

## 1. Связь четырёх актов в единую нелинейную историю

1. **Акт I (`act1_quiet_cracks`) — «Место, где всё хорошо»** (`R01`, `R02`):
   - *Улики:* `ev_r01_five_in_window`, `ev_r01_ro_away_letter`, `ev_r01_mila_ribbon`.
   - *Альтернативные входы:* наблюдения на ферме (окно/курятник/почта), диалог с Милой или Пухлей, визит к звоннице Бережков.
2. **Акт II (`act2_valley_layers`) — «Мир за пределами фермы»** (`R02`, `R03`, `R04`, `R05`):
   - *Три параллельных пласта правды:* 1994 год (`ev_r02_11_cenotaphs`, `ev_r04_empty_boats`, `ev_r05_timetable_1994`), 2016 и маска Милы (`ev_r04_25th_cup`), 1989 и Третий дом (`ev_r01_third_house_notch`, `ev_r02_tihon_blueprint`).
   - *Решения:* `letters_1994_fate`, `mila_mask_fate`, `southern_pass_fate`, `act2_bus_choice`.
3. **Акт III (`act3_horizon_and_reels`) — «За пределами знакомого»** (`R03`, `R06`, `R07`):
   - *Улики:* `ev_r03_mycelium_atlas`, `ev_r06_1966_cinema_reel`, `ev_r06_double_exposure`, `ev_r07_shaft4_core`, `ev_r07_ro_tape_1986`.
   - *Межрегиональные сопоставления:* `syn_1969_vera_and_seventh` (R01 + R06/R07), `syn_karst_water_circuit` (R04/R03 + R07).
   - *Решения:* `forest_logging_pact`, `park_carousel_restored`, `shaft_4_policy`.
4. **Акт IV (`act4_root_gallery_climax`) — «Корневая память»** (`R08`, `R01`):
   - *4 независимых физических входа в Галерею:* Проталина пруда, Погреб Ро, Карстовый грот R04, Буровая штольня № 4 R07.
   - *Улики:* `ev_r08_seven_feathers_altar`, `ev_r08_hall_1994`, `ev_r08_vera_echo` → синтез `syn_solstice_reconciliation`.
   - *Концовки:* все 6 канонических финалов (`harvest`, `sweater`, `seventh`, `unraveled`, `lower_apiaries`, `solstice`).

## 2. Защита от блокировки и альтернативные пути

- Ни одна критическая развязка не зависит от одного необязательного NPC:
  - `syn_1994_eleven_truth` открывается любой из **3 пар**: `R02+R05`, `R04+R05` или `R02+R04`.
  - `syn_2016_mila_mask` открывается любой из **3 пар**: `R01+R04`, `R01+R06` или `R04+R06`.
  - `syn_1969_vera_and_seventh` открывается любой из **3 пар**: `R01+R06`, `R01+R07` или `R06+R07`.
  - `syn_karst_water_circuit` открывается парой `R04+R07` или `R03+R07`.
- Ошибочная гипотеза сохраняется в `playerHypotheses` как неподтверждённая и никогда не ломает прохождение.
