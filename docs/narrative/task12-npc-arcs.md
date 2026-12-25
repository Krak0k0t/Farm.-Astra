# Task 12 — Интеграция 27 канонических NPC и 5 осей отношений

Реализовано в `src/world/npcRegistry.ts`, `src/world/relationshipEngine.ts` и `src/world/regionDialogues.ts`.

## 1. Покрытие всех 27 канонических персонажей (Группы A–G)

Все 27 персонажей из `NPC_IDS` имеют полную запись в `NPC_REGISTRY` (цели, секреты, арки, связи `peerLinks`, расписания) и собственные RU/EN диалоги в `buildRegionNpcDialogue()`:
- **Группа A (Тихая Поляна, 6):** `garr`, `mila`, `pukhlya`, `aunt_ro`, `watcher`, `seventh_hen`.
- **Группа B (Старая деревня / Бережки, 5):** `marfa_kovalchuk`, `ignat_gromov`, `vera_sinitsyna`, `tihon_beryozov`, `zoya_lapina`.
- **Группа C (Большой лес, 4):** `efim_voronov`, `aglaya_mokhovaya`, `fyodor_smolin`, `alpha_vixen` (процедурная лиса с ИИ).
- **Группа D (Озёрный край, 4):** `arseny_vodov`, `polina_zhemchugova`, `danila_shchukin`, `oksana_beregovaya`.
- **Группа E (Старый тракт / Нижние Пасеки, 3):** `klavdia_streltsova`, `stepan_kolyosny`, `nikolay_conductor`.
- **Группа F (Заброшенный парк, 3):** `lev_solovyov`, `inna_steklova`, `boris_karuselny`.
- **Группа G (Северные земли и Галерея корней, 2):** `ksenia_lednyova`, `vera_vesnova`.

## 2. Поведение 5 осей отношений (`trust`, `warmth`, `secret`, `caution`, `memory`)

- **`caution >= 65` (при `trust < 55`):** персонаж отвечает настороженно и уклончиво.
- **`trust`:** открывает личные признания, решения (`decisionHook`) и помощь (например, выдача лодки у капитана Водова или открытие штольни № 4 у Ксении).
- **`secret >= 50` + `memory >= 45`:** открывает скрытые признания о прошлом Долины и общих воспоминаниях.
- **`warmth >= 60` + `trust >= 45`:** персонаж добровольно предлагает поддержку перед спуском в Галерею.
- **Реакция на межрегиональный синтез:** после сопоставления улик (`syn_1994_eleven_truth`, `syn_2016_mila_mask`, `syn_1969_vera_and_seventh`, `syn_karst_water_circuit`) ключевые персонажи соответствующих регионов автоматически дополняют свои реплики новым контекстом.
