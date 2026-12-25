import React from 'react';
import { Coffee, Compass, Feather, Fish, Flame, Sparkles, Users, Waves, X } from 'lucide-react';
import { audioEngine } from '../audio/AudioEngine';
import {
  getLakeDiscoveryState,
  getRuralLifeState,
  getVillageCommunityState,
  type FolkloreLensId,
  type GlobalWorldState,
  type HearthPrepId,
  type PorchDecorId,
  type StoneResolutionId,
  type VillageResolutionPath,
} from '../world';

/* ---------- 1. Slice A — Non-blocking Tactile Fishing HUD over the 3D Pond ---------- */
export const TactileFishingHUD: React.FC<{
  phase: 'casting' | 'bite';
  ru: boolean;
  onPull: () => void;
  onCancel: () => void;
}> = ({ phase, ru, onPull, onCancel }) => {
  return (
    <div
      data-testid="tactile-fishing-hud"
      className="fixed bottom-24 left-1/2 -translate-x-1/2 z-30 pointer-events-auto"
    >
      <div className="df-panel rounded-xl px-4 py-3 border border-sky-300/40 shadow-xl flex flex-wrap items-center gap-3 max-w-md">
        <Fish
          className={`w-5 h-5 shrink-0 ${
            phase === 'bite' ? 'text-amber-300 animate-bounce' : 'text-sky-300 animate-pulse'
          }`}
        />
        <div className="min-w-[160px] flex-1">
          <p className="font-display text-xs sm:text-sm font-bold text-amber-100 leading-tight">
            {phase === 'bite'
              ? ru
                ? 'Поклёвка! Поплавок ушёл под воду!'
                : 'A Bite! The bobber dips beneath the ripple!'
              : ru
                ? 'Поплавок на воде… прислушайся к ряби'
                : 'Bobber afloat… watch the concentric ripples'}
          </p>
          <p className="text-[11px] text-amber-200/75">
            {phase === 'bite'
              ? ru
                ? 'Нажми [E] / [Пробел] или «Подсечь»'
                : 'Press [E] / [Space] or click Reel In'
              : ru
                ? 'Тихий пруд отзывается на спокойствие'
                : 'The quiet pond answers calm patience'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="fishing-reel-btn"
            onClick={onPull}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-display font-bold transition-colors ${
              phase === 'bite'
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-md'
                : 'bg-sky-900/60 hover:bg-sky-800/70 text-sky-100 border border-sky-300/35'
            }`}
          >
            {phase === 'bite'
              ? ru
                ? 'Подсечь!'
                : 'Reel In!'
              : ru
                ? 'Потянуть'
                : 'Tug Line'}
          </button>
          <button
            type="button"
            data-testid="fishing-cancel-btn"
            onClick={onCancel}
            className="p-1.5 rounded-lg border border-amber-200/25 bg-black/35 text-amber-100/75 hover:text-amber-100"
            aria-label={ru ? 'Смотать удочку' : 'Pack Rod'}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------- 2. Slice A — R01 Homestead Hearth & Tea Table Modal ---------- */
export const HearthTableModal: React.FC<{
  world: GlobalWorldState;
  ru: boolean;
  feedback: string | null;
  onBrew: (prepId: HearthPrepId) => void;
  onSelectDecor: (decor: PorchDecorId) => void;
  onClose: () => void;
}> = ({ world, ru, feedback, onBrew, onSelectDecor, onClose }) => {
  const rural = getRuralLifeState(world);

  const decorOptions: Array<{ id: PorchDecorId; ru: string; en: string }> = [
    { id: 'none', ru: 'Строгое крыльцо', en: 'Simple Porch' },
    { id: 'lavender_wreath', ru: 'Венок лаванды', en: 'Lavender Wreath' },
    { id: 'brass_chimes', ru: 'Колокольчики', en: 'Brass Chimes' },
    { id: 'kintsugi_lantern', ru: 'Чашка кинцуги', en: 'Kintsugi Lantern' },
  ];

  return (
    <div
      data-testid="hearth-table-modal"
      className="fixed inset-0 z-30 flex items-center justify-center p-3 bg-black/45"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ru ? 'Стол очага и самовар' : 'Hearth & Tea Table'}
        className="df-panel rounded-xl max-w-lg w-full p-4 space-y-3 border border-amber-300/35"
      >
        <div className="flex items-center justify-between border-b border-amber-200/15 pb-2">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-300" />
            <h2 className="font-display text-base sm:text-lg text-amber-200 font-bold">
              {ru ? 'Стол очага и самовар тётушки Ро' : 'Aunt Ro’s Hearth & Tea Table'}
            </h2>
          </div>
          <button
            type="button"
            data-testid="hearth-modal-close"
            onClick={() => {
              audioEngine.playUiClick();
              onClose();
            }}
            className="df-btn p-1 rounded text-amber-100/75"
            aria-label={ru ? 'Закрыть' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-amber-100/85 leading-relaxed">
          {ru
            ? 'Уютные дела по твоему выбору — без сроков и обязанностей. Завари чай, смешай прикормку для двора или заправь фонарь янтарным воском перед дорогой в Долину.'
            : 'Voluntary rural craft at your own pace—zero timers or obligations. Brew tea, mix yard bait, or trim your lantern with beeswax before heading out across the Valley.'}
        </p>

        {/* Three Tactile Preparations */}
        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            data-testid="hearth-brew-currant_tea"
            onClick={() => onBrew('currant_tea')}
            className="text-left rounded-lg border border-amber-300/30 bg-amber-950/35 hover:bg-amber-900/45 p-2.5 flex items-start justify-between gap-2 transition-colors"
          >
            <div className="flex items-start gap-2">
              <Coffee className="w-4 h-4 text-rose-300 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-display font-bold text-amber-100">
                  {ru ? 'Смородиновый чай согревания' : 'Currant Hearth Tea'}
                </div>
                <div className="text-[11px] text-amber-200/75">
                  {ru
                    ? 'Ставит 2 дымящиеся чашки в 3D; радует Милу и помогает примирить спор у колодца в Бережках (R02).'
                    : 'Sets 2 steaming cups in 3D; warms Mila and reconciles the Berezhki square argument (R02).'}
                </div>
              </div>
            </div>
            <span className="shrink-0 px-1.5 py-0.5 rounded bg-black/40 text-[10px] font-mono text-amber-200">
              {rural.hearthTeaCount}
            </span>
          </button>

          <button
            type="button"
            data-testid="hearth-brew-honey_bait"
            onClick={() => onBrew('honey_bait')}
            className="text-left rounded-lg border border-amber-300/30 bg-amber-950/35 hover:bg-amber-900/45 p-2.5 flex items-start justify-between gap-2 transition-colors"
          >
            <div className="flex items-start gap-2">
              <Feather className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-display font-bold text-amber-100">
                  {ru ? 'Медовая прикормка двора' : 'Honey-Grain Yard Bait'}
                </div>
                <div className="text-[11px] text-amber-200/75">
                  {ru
                    ? 'Наполняет резную плошку; успокаивает 7 кур (и Седьмую), радует деда Пухлю.'
                    : 'Fills the carved bowl in 3D; calms all 7 hens (including the Seventh) and pleases Pukhlya.'}
                </div>
              </div>
            </div>
            <span className="shrink-0 px-1.5 py-0.5 rounded bg-black/40 text-[10px] font-mono text-amber-200">
              {rural.honeyBaitCount}
            </span>
          </button>

          <button
            type="button"
            data-testid="hearth-brew-amber_lantern"
            onClick={() => onBrew('amber_lantern')}
            className="text-left rounded-lg border border-amber-300/30 bg-amber-950/35 hover:bg-amber-900/45 p-2.5 flex items-start justify-between gap-2 transition-colors"
          >
            <div className="flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-display font-bold text-amber-100">
                  {ru ? 'Янтарная восковая свеча-фонарь' : 'Amber Beeswax Lantern Trim'}
                </div>
                <div className="text-[11px] text-amber-200/75">
                  {ru
                    ? 'Зажигает тёплое янтарное пламя и усиливает резонансный отклик на буйках Зеркального озера (R04).'
                    : 'Kindles a steady amber flame that highlights acoustic resonance on Mirror Lake’s buoys (R04).'}
                </div>
              </div>
            </div>
            <span className="shrink-0 px-1.5 py-0.5 rounded bg-black/40 text-[10px] font-mono text-emerald-200">
              {rural.amberLanternCharged ? (ru ? 'Горит' : 'Lit') : (ru ? 'Выкл' : 'Off')}
            </span>
          </button>
        </div>

        {/* Lightweight 3D Porch Expression Selector */}
        <div className="pt-2 border-t border-amber-200/15 space-y-1.5">
          <div className="text-[11px] font-display uppercase tracking-wide text-amber-200/80">
            {ru ? 'Убранство крыльца (видно в 3D)' : 'Porch Accent (Visible in 3D)'}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {decorOptions.map((opt) => {
              const active = rural.porchDecor === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`hearth-decor-${opt.id}`}
                  onClick={() => onSelectDecor(opt.id)}
                  className={`px-2 py-1.5 rounded-md text-[11px] border transition-colors ${
                    active
                      ? 'bg-amber-400/25 border-amber-300 text-amber-100 font-bold'
                      : 'bg-black/30 border-amber-200/20 text-amber-100/75 hover:bg-amber-950/50'
                  }`}
                >
                  {ru ? opt.ru : opt.en}
                </button>
              );
            })}
          </div>
        </div>

        {feedback && (
          <div
            data-testid="hearth-feedback"
            className="rounded-lg border border-emerald-400/30 bg-emerald-950/40 px-3 py-2 text-xs text-emerald-100 leading-snug"
          >
            {feedback}
          </div>
        )}

        <div className="flex items-center justify-between text-[11px] text-amber-200/70 pt-1">
          <span>
            {ru
              ? `Уловов с поплавком: ${rural.fishingCatchesTotal}`
              : `Bobber catches: ${rural.fishingCatchesTotal}`}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="df-btn df-btn-primary px-3.5 py-1.5 rounded-md text-xs"
          >
            {ru ? 'Вернуться во двор' : 'Back to Yard'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------- 3. Slice B — R04 Stone of Silence Resolution & Folklore Interpretation ---------- */
export const StoneOfSilenceModal: React.FC<{
  world: GlobalWorldState;
  ru: boolean;
  onResolve: (choice: Exclude<StoneResolutionId, 'unresolved'>) => void;
  onChooseLens: (lens: Exclude<FolkloreLensId, 'undecided'>) => void;
  onClose: () => void;
}> = ({ world, ru, onResolve, onChooseLens, onClose }) => {
  const lake = getLakeDiscoveryState(world);
  const rural = getRuralLifeState(world);

  const lenses: Array<{ id: Exclude<FolkloreLensId, 'undecided'>; ru: string; en: string }> = [
    { id: 'mundane', ru: 'Бытовое (ключи и эхо скал)', en: 'Mundane (springs & cliff echo)' },
    { id: 'perception', ru: 'Ошибка восприятия / туман', en: 'Perception / mist & memory' },
    { id: 'folklore', ru: 'Поверье Долины («Долгая земля»)', en: 'Valley Folklore ("Long Earth")' },
    { id: 'unexplained', ru: 'Необъяснимое совпадение 17:00', en: 'Unexplained 17:00 Resonance' },
  ];

  return (
    <div
      data-testid="stone-of-silence-modal"
      className="fixed inset-0 z-30 flex items-center justify-center p-3 bg-black/55"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ru ? 'Камень Тишины · Акустическая чаша' : 'Stone of Silence · Acoustic Basin'}
        className="df-panel rounded-xl max-w-lg w-full p-4 space-y-3 border border-sky-300/35"
      >
        <div className="flex items-center justify-between border-b border-amber-200/15 pb-2">
          <div className="flex items-center gap-2">
            <Waves className="w-4 h-4 text-sky-300" />
            <h2 className="font-display text-base sm:text-lg text-amber-100 font-bold">
              {lake.stillness1700Active
                ? ru
                  ? 'Тишина 17:00 · Медная чаша Камня Тишины'
                  : '17:00 Stillness · Stone of Silence Basin'
                : ru
                  ? 'Камень Тишины · Акустический фокус'
                  : 'Stone of Silence · Acoustic Focus'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="df-btn p-1 rounded text-amber-100/75"
            aria-label={ru ? 'Закрыть' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-amber-50/90 leading-relaxed">
          {lake.stillness1700Active
            ? ru
              ? 'Все три береговых буйка сошлись в унисон. Над озером стоит безветренная тишина, сквозь чёрную воду светятся янтарные кольца, а пустая лодка замерла у самых камней. Медная чаша перед тобой мелко дрожит — как ты ответишь озеру?'
              : 'All three shoreline buoys lock in unison. Windless stillness blankets Mirror Lake, amber rings glow beneath black water, and the empty skiff rests beside the rocks. The copper basin trembles softly—how will you answer?'
            : ru
              ? `Резонансных буйков настроено: ${lake.alignedCount}/3. От медной чаши к берегам уходят слабые звуковые круги. Попробуй настроить буйки у верфи Водова, мыса Данилы и утёса Оксаны — или проверь свою догадку прямо здесь.`
              : `Shoreline buoys aligned: ${lake.alignedCount}/3. Faint acoustic ripples pulse from the copper basin toward shore. Tune the buoys at Vodov’s pier, Danila’s cape, and Oksana’s cliff—or record your interpretation here.`}
        </p>

        {(lake.stillness1700Active || lake.alignedCount >= 2 || lake.stoneResolution !== 'unresolved') && (
          <div className="space-y-1.5">
            <button
              type="button"
              data-testid="stone-resolve-warmth_answered"
              onClick={() => onResolve('warmth_answered')}
              className="w-full text-left rounded-lg border border-amber-300/40 bg-amber-900/35 hover:bg-amber-800/45 px-3 py-2 text-xs text-amber-100"
            >
              <div className="font-display font-bold">
                {ru ? 'Откликнуться живым теплом фонаря' : 'Answer With Living Warmth'}
                {rural.amberLanternCharged ? (ru ? ' ★ (Янтарная свеча)' : ' ★ (Amber Wax)') : ''}
              </div>
              <div className="text-[11px] text-amber-200/80">
                {ru
                  ? 'Смягчает тишину 17:00, открывает спокойную лодочную переправу к Карстовому гроту.'
                  : 'Lifts the 17:00 stillness and opens safe rowboat passage to the Karst Grotto.'}
              </div>
            </button>

            <button
              type="button"
              data-testid="stone-resolve-karst_mapped"
              onClick={() => onResolve('karst_mapped')}
              className="w-full text-left rounded-lg border border-sky-300/35 bg-sky-950/45 hover:bg-sky-900/50 px-3 py-2 text-xs text-sky-100"
            >
              <div className="font-display font-bold">
                {ru ? 'Зафиксировать карстовую схему Долины' : 'Record the Subterranean Karst Map'}
              </div>
              <div className="text-[11px] text-sky-200/80">
                {ru
                  ? 'Связывает пруд Тихой Поляны, озеро и штольню № 4; открывает буй 1978 года и улики расследования.'
                  : 'Links Quiet Meadow’s pond, Mirror Lake, and Shaft #4; reveals the 1978 buoy and investigation clues.'}
              </div>
            </button>

            <button
              type="button"
              data-testid="stone-resolve-buoys_dampened"
              onClick={() => onResolve('buoys_dampened')}
              className="w-full text-left rounded-lg border border-emerald-300/30 bg-emerald-950/40 hover:bg-emerald-900/45 px-3 py-2 text-xs text-emerald-100"
            >
              <div className="font-display font-bold">
                {ru ? 'Бережно заглушить чашу и оставить озеро в покое' : 'Gently Dampen the Basin & Leave the Lake in Peace'}
              </div>
              <div className="text-[11px] text-emerald-200/80">
                {ru
                  ? 'Снижает локальный дрейф Корневой памяти и приносит искреннее доверие капитана Водова.'
                  : 'Reduces local Root Memory drift and earns Captain Vodov’s deep gratitude and boat keys.'}
              </div>
            </button>
          </div>
        )}

        {/* Personal Folklore Ambiguity Lens */}
        <div className="pt-2 border-t border-amber-200/15 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-display text-amber-200/80">
            <Compass className="w-3.5 h-3.5" />
            <span>{ru ? 'Твоя личная версия произошедшего (без штрафов):' : 'Your personal interpretation (no right/wrong penalty):'}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {lenses.map((l) => (
              <button
                key={l.id}
                type="button"
                data-testid={`folklore-lens-${l.id}`}
                onClick={() => onChooseLens(l.id)}
                className={`px-2.5 py-1.5 rounded text-left text-[11px] border ${
                  lake.lakeLens === l.id
                    ? 'bg-amber-400/25 border-amber-300 text-amber-100 font-bold'
                    : 'bg-black/30 border-amber-200/20 text-amber-100/75 hover:bg-slate-900/60'
                }`}
              >
                {ru ? l.ru : l.en}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------- 4. Slice C — R02 Berezhki Market Well Community Scene ---------- */
export const VillageSquareModal: React.FC<{
  world: GlobalWorldState;
  ru: boolean;
  onSelectPath: (path: Exclude<VillageResolutionPath, 'none'>) => void;
  onClose: () => void;
}> = ({ world, ru, onSelectPath, onClose }) => {
  const rural = getRuralLifeState(world);
  const village = getVillageCommunityState(world);

  return (
    <div
      data-testid="village-square-modal"
      className="fixed inset-0 z-30 flex items-center justify-center p-3 bg-black/50"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ru ? 'Спор у колодца Бережков' : 'Gathering at Berezhki Well'}
        className="df-panel rounded-xl max-w-lg w-full p-4 space-y-3 border border-amber-300/35"
      >
        <div className="flex items-center justify-between border-b border-amber-200/15 pb-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-amber-300" />
            <h2 className="font-display text-base sm:text-lg text-amber-200 font-bold">
              {ru ? 'Рыночный колодец · Вера, Игнат и Марфа' : 'Market Well · Vera, Ignat & Marfa'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="df-btn p-1 rounded text-amber-100/75"
            aria-label={ru ? 'Закрыть' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {village.stage === 'gathering' ? (
          <>
            <div className="space-y-1.5 text-xs text-amber-50/90 leading-relaxed">
              <p>
                {ru
                  ? 'На каменном краю колодца дымится лишний яблочно-мятный каравай Веры Синицыной, а прямо поверх него бывший почтмейстер Игнат Петрович положил синюю канцелярскую «опись невостребованных посылок».'
                  : 'On the stone well ledge steams Vera Sinitsyna’s extra apple-mint loaf—and squarely atop its linen cloth, retired postmaster Ignat Petrovich has pinned a blue "unclaimed parcel receipt."'}
              </p>
              <p className="italic text-amber-200/85">
                {ru
                  ? 'Вера смеётся сквозь вздох: «Игнат, пирог остынет под твоими печатями!» — а Марфа Ковальчук с молотом на плече ворчит: «Если снова начнёшь прятать девяносто четвёртый в бумаги, я отолью колокол погромче и повешу его прямо над твоим крыльцом!»'
                  : 'Vera laughs with a sigh: "Ignat, the pie will go cold beneath your stamps!"—while Marfa Kovalchuk rests her hammer on her shoulder: "Keep burying ’94 in ledgers and I’ll cast a bell loud enough to rattle your roof!"'}
              </p>
            </div>

            <div className="space-y-1.5">
              <button
                type="button"
                data-testid="village-path-shared_tea"
                onClick={() => onSelectPath('shared_tea')}
                className="w-full text-left rounded-lg border border-amber-300/40 bg-amber-950/45 hover:bg-amber-900/50 px-3 py-2 text-xs text-amber-100"
              >
                <div className="font-display font-bold">
                  {rural.hearthTeaCount > 0
                    ? ru
                      ? `Угостить всех смородиновым чаем с Поляны ★ (в запасе: ${rural.hearthTeaCount})`
                      : `Share Quiet Meadow Currant Tea ★ (${rural.hearthTeaCount} ready)`
                    : ru
                      ? 'Помочь Вере разлить чай у колодца'
                      : 'Help Vera Pour Tea Beside the Well'}
                </div>
                <div className="text-[11px] text-amber-200/75">
                  {ru
                    ? 'Переводит спор в тёплое чаепитие, ставит столик у колодца и открывает подсказку Игната об озере (R04).'
                    : 'Turns the squabble into warm tea, sets a lantern tea table by the well, and unlocks Ignat’s Lake clue (R04).'}
                </div>
              </button>

              <button
                type="button"
                data-testid="village-path-marfa_bell"
                onClick={() => onSelectPath('marfa_bell')}
                className="w-full text-left rounded-lg border border-orange-300/35 bg-orange-950/35 hover:bg-orange-900/45 px-3 py-2 text-xs text-amber-100"
              >
                <div className="font-display font-bold">
                  {ru ? 'Поддержать Марфу и испытать бронзовый колокол в кузнице' : 'Back Marfa & Test the Cast Bronze Bell at the Forge'}
                </div>
                <div className="text-[11px] text-amber-200/75">
                  {ru
                    ? 'Открывает пробу колокола на наковальне Марфы — и реально поднимает живой 3D-колокол на звонницу.'
                    : 'Unlocks striking the bronze casting at Marfa’s anvil, visibly hoisting the real 3D bell onto the belfry.'}
                </div>
              </button>

              <button
                type="button"
                data-testid="village-path-ignat_empathy"
                onClick={() => onSelectPath('ignat_empathy')}
                className="w-full text-left rounded-lg border border-sky-300/30 bg-sky-950/40 hover:bg-sky-900/45 px-3 py-2 text-xs text-sky-100"
              >
                <div className="font-display font-bold">
                  {ru ? 'Спокойно выслушать Игната без насмешек' : 'Listen Quietly to Ignat Without Shaming Him'}
                </div>
                <div className="text-[11px] text-sky-200/75">
                  {ru
                    ? 'Игнат решается вернуть письма 1994 года семьям и делится схемой настройки буйков на Зеркальном (R04).'
                    : 'Ignat agrees to return the 1994 letters to families and shares his acoustic buoy note for Mirror Lake (R04).'}
                </div>
              </button>

              <button
                type="button"
                data-testid="village-path-quiet_observer"
                onClick={() => onSelectPath('quiet_observer')}
                className="w-full text-left rounded-lg border border-amber-200/20 bg-black/35 hover:bg-slate-900/55 px-3 py-2 text-xs text-amber-100/85"
              >
                <div className="font-display font-bold">
                  {ru ? 'Остаться тихим наблюдателем у колодца' : 'Remain a Quiet Observer by the Well'}
                </div>
                <div className="text-[11px] text-amber-200/65">
                  {ru
                    ? 'Не вмешиваться: жители мирятся сами, Вера оставляет тёплый ломоть, а при возвращении появятся следы лисы у камней.'
                    : 'Step back: the neighbors reach their own truce, Vera leaves a warm slice, and fox tracks appear on revisit.'}
                </div>
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-2 text-xs text-amber-100/90 leading-relaxed">
            <p>
              {village.resolutionPath === 'shared_tea' &&
                (ru
                  ? 'После вашего чаепития у колодца остаётся тёплый столик с фонарём — соседи поглядывают сюда с улыбкой.'
                  : 'Since you shared tea here, a warm lantern tea bench remains by the well—neighbors pass it with easy smiles.')}
              {village.resolutionPath === 'marfa_bell' &&
                (village.bellMountedOnBelfry
                  ? ru
                    ? 'Новый бронзовый колокол Марфы уже покачивается наверху на звоннице, возвращая Бережкам живой полуденный голос.'
                    : 'Marfa’s cast bronze bell now sways atop the hilltop belfry, giving Berezhki back its living noon voice.'
                  : ru
                    ? 'Марфа ждёт тебя у кузнечной наковальни на юге площади — ударь в бронзовую отливку, чтобы поднять колокол на звонницу.'
                    : 'Marfa is waiting by the forge anvil south of the square—strike the bronze casting to hoist the bell onto the belfry.')}
              {village.resolutionPath === 'ignat_empathy' &&
                (ru
                  ? 'Игнат разобрал старый мешок 1994 года и повязал ленты у кенотафов. В Бережках стало легче дышать.'
                  : 'Ignat unsealed the 1994 mailbag and tied ribbons by the cenotaphs. Berezhki breathes a little easier now.')}
              {village.resolutionPath === 'quiet_observer' &&
                (ru
                  ? 'У колодца тихо: Вера отнесла лишний каравай наверх к одиннадцати камням, а наутро у самого края лежали аккуратные лисьи следы.'
                  : 'Quiet returns to the well: Vera carried her extra loaf up to the eleven stones, and by morning neat fox tracks circled its crumbs.')}
            </p>
            <div className="flex justify-end">
              <button type="button" onClick={onClose} className="df-btn df-btn-primary px-3.5 py-1.5 rounded-md text-xs">
                {ru ? 'Закрыть' : 'Close'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
