import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  ALL_ARTIFACT_IDS,
  CHAPTERS,
  computeFarmHarmony,
  getArtifactLoreEntry,
  getDailyChoreSummary,
  getDailyQuotaSummary,
  getDayLoreEcho,
  getEveningEchoLine,
  getMeadowOmens,
  paginateItems,
} from '../game/gameLogic';
import {
  ActiveDialogue,
  ArtifactId,
  CampaignMode,
  ChapterId,
  DEFAULT_KEY_BINDINGS,
  Difficulty,
  EndingType,
  GameSimulationState,
  GraphicsQuality,
  KeyBindings,
  LanguageCode,
  SaveProgress,
} from '../game/types';
import { EXPANSION_CAMPAIGNS, saveHasCompletedCampaign } from '../game/expansions';
import { LANGUAGES, UIStrings } from '../game/localization';
import { audioEngine } from '../audio/AudioEngine';
import type { GlobalWorldState } from '../world/types';
import {
  buildEndingNarrativeEpilogue,
  ensureMysteryState,
  getEvidenceDefinition,
  MYSTERY_SYNTHESES,
  STORY_GRAPH_NODES,
} from '../world/mysteryEngine';
import { getCompetingTheoriesForEvidence } from '../world/livingMomentsEngine';

/* ---------- 1. Dialogue & Choice Modal (Single-Window Paginated) ---------- */
export const DialogueModal: React.FC<{
  dialogue: ActiveDialogue;
  strings: UIStrings;
  isMobile?: boolean;
  onChoice?: (action: string) => void;
  onClose: () => void;
}> = ({ dialogue, strings, isMobile = false, onChoice, onClose }) => {
  const [page, setPage] = useState(0);

  useEffect(() => {
    setPage(0);
  }, [dialogue.speakerName, dialogue.lines]);

  const pageSlice = paginateItems(dialogue.lines, page, 3);

  return (
    <div
      className={`fixed inset-0 z-30 flex justify-center p-2.5 sm:p-4 bg-black/45 ${
        isMobile ? 'items-start pt-16' : 'items-end sm:items-center'
      }`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={dialogue.speakerName}
        className="df-panel rounded-lg max-w-lg w-full p-3.5 sm:p-4 space-y-2.5"
      >
        <div className="flex items-center justify-between border-b border-amber-200/15 pb-2">
          <div className="flex items-center gap-2">
            {dialogue.isVoiceLetter && <Volume2 className="w-3.5 h-3.5 text-rose-300" />}
            <h2 className="font-display text-base sm:text-lg text-amber-200 leading-tight">
              {dialogue.speakerName}
            </h2>
            {pageSlice.totalPages > 1 && (
              <span className="text-[11px] font-mono text-amber-200/70 tabular-nums">
                {pageSlice.page + 1}/{pageSlice.totalPages}
              </span>
            )}
          </div>
          {!dialogue.choice && (
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                onClose();
              }}
              className="df-btn p-1 rounded text-amber-100/70 hover:text-amber-100"
              aria-label={strings.close}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="space-y-1.5 text-xs sm:text-sm leading-snug text-amber-50/95">
          {pageSlice.items.map((line, i) => (
            <p key={i} className={dialogue.isVoiceLetter ? 'italic text-rose-100/90' : ''}>
              {line}
            </p>
          ))}
          {dialogue.beeEchoText && pageSlice.page === 0 && (
            <p
              data-testid="bee-echo-whisper"
              className="text-[11px] italic text-amber-300/75 border-l-2 border-amber-400/35 pl-2"
            >
              …{dialogue.beeEchoText}
            </p>
          )}
        </div>

        {dialogue.choice && !pageSlice.hasNext ? (
          <div className="pt-1.5 space-y-2 border-t border-amber-200/10">
            <p className="text-xs text-amber-200/85 font-display">{dialogue.choice.prompt}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  onChoice?.(dialogue.choice!.optionA.action);
                }}
                className="df-btn df-btn-primary rounded-md py-2 px-3 text-xs"
              >
                {dialogue.choice.optionA.label}
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  onChoice?.(dialogue.choice!.optionB.action);
                }}
                className="df-btn rounded-md py-2 px-3 text-xs border border-amber-300/40 bg-black/35 text-amber-100"
              >
                {dialogue.choice.optionB.label}
              </button>
            </div>
            {pageSlice.hasPrev && (
              <div className="flex justify-start">
                <button
                  type="button"
                  data-testid="modal-back-btn"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setPage((p) => Math.max(0, p - 1));
                  }}
                  className="df-btn rounded-md py-1 px-2.5 text-[11px] border border-amber-200/20 bg-black/30 text-amber-100/80 flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  {strings.backLabel}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-amber-200/10">
            <div>
              {pageSlice.hasPrev && (
                <button
                  type="button"
                  data-testid="modal-back-btn"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setPage((p) => Math.max(0, p - 1));
                  }}
                  className="df-btn rounded-md py-1.5 px-3 text-xs border border-amber-200/25 bg-black/35 text-amber-100 flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  {strings.backLabel}
                </button>
              )}
            </div>
            <div>
              {pageSlice.hasNext ? (
                <button
                  type="button"
                  data-testid="modal-next-btn"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setPage((p) => p + 1);
                  }}
                  className="df-btn df-btn-primary rounded-md py-1.5 px-4 text-xs flex items-center gap-1"
                >
                  {strings.nextLabel}
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    onClose();
                  }}
                  className="df-btn df-btn-primary rounded-md py-1.5 px-4 text-xs"
                >
                  {strings.close}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------- 2. Diary / Journal Modal (Paginated + Compact Chore Tracker) ---------- */
export const DiaryModal: React.FC<{
  sim: GameSimulationState;
  worldState?: GlobalWorldState | null;
  onCombineEvidence?: (
    clueA: string,
    clueB: string
  ) => { matched: boolean; messageRu: string; messageEn: string };
  strings: UIStrings;
  language?: LanguageCode;
  onClose: () => void;
}> = ({ sim, worldState, onCombineEvidence, strings, language, onClose }) => {
  const [tab, setTab] = useState<'diary' | 'investigation'>('diary');
  const [page, setPage] = useState(0);
  const [selectedClues, setSelectedClues] = useState<string[]>([]);
  const [combineFeedback, setCombineFeedback] = useState<{ matched: boolean; text: string } | null>(null);
  const reversedEntries = [...sim.diary].reverse();
  const pageSlice = paginateItems(reversedEntries, page, 3);
  const chores = getDailyChoreSummary(sim);
  const quota = getDailyQuotaSummary(sim);
  const omen = getMeadowOmens(sim);
  const harmony = computeFarmHarmony(sim);
  const isRu = language ? language === 'ru' || language === 'uk' : strings.newGame === 'Новая игра';
  const loreEcho = getDayLoreEcho(sim, isRu);
  const mystery = ensureMysteryState(worldState?.mystery);
  const discoveredEvidence = Object.entries(mystery.evidenceStates)
    .map(([id, state]) => {
      const def = getEvidenceDefinition(id);
      return def ? { def, state } : null;
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const toggleSelectClue = (id: string) => {
    setCombineFeedback(null);
    setSelectedClues((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleRunCombine = () => {
    if (selectedClues.length !== 2 || !onCombineEvidence) return;
    audioEngine.playUiClick();
    const res = onCombineEvidence(selectedClues[0], selectedClues[1]);
    setCombineFeedback({ matched: res.matched, text: isRu ? res.messageRu : res.messageEn });
    if (res.matched) setSelectedClues([]);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-4 bg-black/55">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={strings.journal}
        className="df-panel rounded-lg max-w-lg w-full p-3.5 sm:p-4 space-y-2"
      >
        <div className="flex items-center justify-between border-b border-amber-200/15 pb-1.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h2 className="font-display text-lg text-amber-200 leading-tight">{strings.journal}</h2>
            <span className="text-[11px] font-mono text-amber-200/70 tabular-nums">
              {pageSlice.page + 1}/{pageSlice.totalPages}
            </span>
            <span
              data-testid="farm-harmony-badge"
              className="px-1.5 py-0.5 rounded bg-emerald-950/50 border border-emerald-400/25 text-[10px] font-mono text-emerald-200 tabular-nums"
            >
              {isRu ? harmony.labelRu : harmony.labelEn} · {harmony.score}%
            </span>
            <span className="px-1.5 py-0.5 rounded bg-black/30 border border-amber-200/15 text-[10px] font-mono text-amber-200 tabular-nums">
              ★ {chores.artifactsUnlocked}/8
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              onClose();
            }}
            className="df-btn p-1 rounded text-amber-100/75"
            aria-label={strings.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Diary vs Mystery Investigation Tab Switcher */}
        <div className="flex items-center gap-1.5" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'diary'}
            data-testid="diary-tab-diary"
            onClick={() => {
              audioEngine.playUiClick();
              setTab('diary');
            }}
            className={`px-2.5 py-1 rounded text-xs font-medium border ${
              tab === 'diary'
                ? 'bg-amber-500/25 border-amber-300/50 text-amber-100'
                : 'bg-black/25 border-amber-200/15 text-amber-100/70'
            }`}
          >
            {isRu ? 'Дневник' : 'Diary'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'investigation'}
            data-testid="diary-tab-investigation"
            onClick={() => {
              audioEngine.playUiClick();
              setTab('investigation');
            }}
            className={`px-2.5 py-1 rounded text-xs font-medium border flex items-center gap-1.5 ${
              tab === 'investigation'
                ? 'bg-amber-500/25 border-amber-300/50 text-amber-100'
                : 'bg-black/25 border-amber-200/15 text-amber-100/70'
            }`}
          >
            <span>{isRu ? 'Расследование' : 'Investigation'}</span>
            <span className="font-mono text-[10px] px-1 rounded bg-black/35 tabular-nums">
              {discoveredEvidence.length}
            </span>
          </button>
        </div>

        {tab === 'investigation' ? (
          <div data-testid="investigation-panel" className="space-y-2 max-h-[60vh] overflow-y-auto pr-0.5">
            <div className="flex items-center justify-between text-[11px] text-amber-100/80 bg-black/30 border border-amber-200/15 rounded px-2.5 py-1.5">
              <span>
                {isRu ? 'Активные акты истории:' : 'Active Story Acts:'}{' '}
                <strong className="text-amber-200">
                  {mystery.activeStoryNodes
                    .map((nid) => STORY_GRAPH_NODES.find((n) => n.id === nid)?.act)
                    .filter(Boolean)
                    .join(' · ')}
                </strong>
              </span>
              <span className="font-mono text-emerald-200 tabular-nums">
                {isRu ? 'Выводы' : 'Deductions'}: {mystery.unlockedSyntheses.length}/{MYSTERY_SYNTHESES.length}
              </span>
            </div>

            {discoveredEvidence.length === 0 ? (
              <div className="p-3 rounded bg-black/30 border border-amber-200/15 text-xs text-amber-100/75 leading-relaxed">
                {isRu
                  ? 'Пока не зафиксировано ни одного свидетельства. Говорите с жителями разных регионов Долины, осматривайте памятники, архивы и аномалии — факты появятся здесь автоматически.'
                  : 'No evidence recorded yet. Speak with residents across Valley regions and inspect landmarks, archives, and anomalies—discovered facts will appear here automatically.'}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 text-[11px] text-amber-100/80">
                  <span>
                    {isRu
                      ? 'Выберите 2 свидетельства, чтобы проверить связь или гипотезу:'
                      : 'Select 2 pieces of evidence to test a connection or hypothesis:'}
                  </span>
                  <button
                    type="button"
                    data-testid="combine-evidence-btn"
                    disabled={selectedClues.length !== 2}
                    onClick={handleRunCombine}
                    className={`px-2.5 py-1 rounded text-xs font-medium border ${
                      selectedClues.length === 2
                        ? 'bg-amber-500/35 border-amber-300/60 text-amber-50'
                        : 'bg-black/25 border-amber-200/15 text-amber-100/40 cursor-not-allowed'
                    }`}
                  >
                    {isRu ? `Сопоставить (${selectedClues.length}/2)` : `Combine (${selectedClues.length}/2)`}
                  </button>
                </div>

                {combineFeedback && (
                  <div
                    data-testid="combine-feedback"
                    className={`p-2 rounded border text-xs leading-snug ${
                      combineFeedback.matched
                        ? 'bg-emerald-950/50 border-emerald-400/40 text-emerald-100'
                        : 'bg-amber-950/40 border-amber-300/30 text-amber-100/90'
                    }`}
                  >
                    {combineFeedback.text}
                  </div>
                )}

                <div className="space-y-1.5">
                  {discoveredEvidence.map(({ def, state }) => {
                    const isSelected = selectedClues.includes(def.id);
                    const hasContradiction = def.contradictsIds.some((cid) => Boolean(mystery.evidenceStates[cid]));
                    return (
                      <button
                        key={def.id}
                        type="button"
                        data-testid={`evidence-card-${def.id}`}
                        onClick={() => toggleSelectClue(def.id)}
                        className={`w-full text-left p-2 rounded border transition-colors ${
                          isSelected
                            ? 'bg-amber-500/20 border-amber-300/70'
                            : 'bg-black/30 border-amber-200/15 hover:border-amber-200/35'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5 mb-0.5">
                          <span className="text-xs font-semibold text-amber-100">
                            {isRu ? def.titleRu : def.titleEn}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {hasContradiction && (
                              <span className="px-1 py-0.5 rounded bg-rose-950/70 border border-rose-400/40 text-[9px] text-rose-200">
                                {isRu ? 'Противоречие' : 'Contradiction'}
                              </span>
                            )}
                            <span className="px-1 py-0.5 rounded bg-black/40 border border-amber-200/20 text-[9px] font-mono text-amber-200/80">
                              {def.regionId.slice(0, 3)} · {state === 'linked' ? (isRu ? 'связано' : 'linked') : (isRu ? 'найдено' : 'found')}
                            </span>
                          </div>
                        </div>
                        <p className="text-[11px] text-amber-50/80 leading-snug">
                          {isRu ? def.descriptionRu : def.descriptionEn}
                        </p>
                        {(() => {
                          const theories = getCompetingTheoriesForEvidence(def.id);
                          if (!theories) return null;
                          return (
                            <div className="mt-1.5 pt-1 border-t border-amber-200/10 space-y-0.5 text-[10px] text-amber-200/70">
                              <div>• {isRu ? theories.practicalRu : theories.practicalEn}</div>
                              <div>• {isRu ? theories.mysteryRu : theories.mysteryEn}</div>
                            </div>
                          );
                        })()}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {worldState && Object.keys(worldState.decisions).length > 0 && (
              <div className="p-2 rounded bg-black/30 border border-amber-200/15 space-y-1">
                <div className="text-[10.5px] font-semibold text-amber-200">
                  {isRu ? 'Принятые сюжетные решения' : 'Recorded World Decisions'}
                </div>
                <div className="flex flex-wrap gap-1">
                  {Object.entries(worldState.decisions).map(([decId, val]) => (
                    <span
                      key={decId}
                      className="px-1.5 py-0.5 rounded bg-emerald-950/40 border border-emerald-400/25 text-[10px] font-mono text-emerald-100"
                    >
                      {decId}: {val}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
        <>
        {/* All 4 Daily Quota Tasks Shown at Once (Carried-over unfinished tasks first, any 2/4 completes day) */}
        <div className="rounded bg-black/30 border border-amber-200/15 px-2.5 py-1.5 space-y-1">
          <div className="flex items-center justify-between text-[10.5px] font-mono text-amber-200/85 tabular-nums">
            <span>{strings.quotaLabel}</span>
            <span data-testid="diary-quota-counter">
              {Math.min(quota.completedCount, quota.requiredCount)}/{quota.requiredCount} ({quota.completedCount}/4)
            </span>
          </div>
          <ol data-testid="diary-quota-list" className="grid grid-cols-2 gap-1 text-[11px] font-mono tabular-nums">
            {quota.tasks.map((task, idx) => (
              <li
                key={task.id}
                data-testid={`diary-quota-item-${task.id}`}
                data-order={idx + 1}
                data-done={task.done ? 'true' : 'false'}
                className={`px-2 py-1 rounded border flex items-center justify-between gap-1 ${
                  task.done
                    ? 'bg-emerald-950/35 border-emerald-400/30 text-emerald-100'
                    : 'bg-black/25 border-amber-200/15 text-amber-100/85'
                }`}
              >
                <span className="truncate">
                  {idx + 1}. {isRu ? task.labelRu : task.labelEn}
                </span>
                <span className="shrink-0 text-[10px] opacity-80">
                  {task.done ? '✓' : strings.taskWaitingLabel}
                </span>
              </li>
            ))}
          </ol>
        </div>

        {/* Compact Meadow Omen / Quest Whisper */}
        <div
          data-testid="meadow-omen-banner"
          className="px-2.5 py-1.5 rounded bg-amber-950/35 border border-amber-300/20 text-[11px] text-amber-100/90 leading-snug flex items-start gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
          <span>
            <strong className="text-amber-200 font-semibold">{strings.omenLabel}:</strong>{' '}
            {isRu ? omen.textRu : omen.textEn}
          </span>
        </div>

        <div
          data-testid="lore-echo-strip"
          className="px-2.5 py-1 rounded bg-black/25 border border-amber-200/10 text-[10.5px] italic text-amber-100/75 leading-snug"
        >
          {loreEcho}
        </div>

        <div className="space-y-1.5">
          {pageSlice.items.map((entry, idx) => {
            const displayText = entry.echoTaskId ? getEveningEchoLine(entry.echoTaskId, isRu) : entry.text;
            return (
              <div key={idx} className="p-2 rounded-md bg-black/30 border border-amber-200/15">
                <div className="text-[11px] font-display text-amber-300/85 mb-0.5 tabular-nums">
                  {strings.dayLabel} {entry.day}
                </div>
                <p
                  className={`text-xs sm:text-sm leading-snug ${
                    entry.day === 12 && entry.text.includes('Thank you for waiting')
                      ? 'italic font-display text-rose-200'
                      : entry.echoTaskId
                        ? 'italic text-amber-100/85'
                        : entry.uncanny
                          ? 'text-rose-100/90'
                          : 'text-amber-50/90'
                  }`}
                >
                  {displayText}
                </p>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-amber-200/15">
          <div className="flex items-center gap-1.5">
            {pageSlice.hasPrev && (
              <button
                type="button"
                data-testid="modal-back-btn"
                onClick={() => {
                  audioEngine.playUiClick();
                  setPage((p) => Math.max(0, p - 1));
                }}
                className="df-btn rounded-md py-1.5 px-3 text-xs border border-amber-300/30 bg-black/35 text-amber-100 flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                {strings.backLabel}
              </button>
            )}
            {pageSlice.hasNext && (
              <button
                type="button"
                data-testid="modal-next-btn"
                onClick={() => {
                  audioEngine.playUiClick();
                  setPage((p) => p + 1);
                }}
                className="df-btn df-btn-primary rounded-md py-1.5 px-3 text-xs flex items-center gap-1"
              >
                {strings.nextLabel}
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              onClose();
            }}
            className="df-btn rounded-md py-1.5 px-3.5 text-xs border border-amber-300/30 bg-black/35 text-amber-100"
          >
            {strings.close}
          </button>
        </div>
        </>
        )}
      </div>
    </div>
  );
};

/* ---------- 3. Evening Knitting & Candle Modal (Compact Single-Screen) ---------- */
export const KnittingModal: React.FC<{
  sim: GameSimulationState;
  strings: UIStrings;
  onKnitRow: () => void;
  onFinishEvening: () => void;
  onClose: () => void;
}> = ({ sim, strings, onKnitRow, onFinishEvening, onClose }) => {
  const rows = Array.from({ length: 21 }, (_, i) => i);
  const initialChar = (sim.playerName[0] || 'G').toUpperCase();

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-4 bg-black/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={strings.eveningTitle}
        className="df-panel rounded-lg max-w-md w-full p-3.5 sm:p-4 space-y-2.5"
      >
        <div className="flex items-center justify-between border-b border-amber-200/15 pb-2">
          <h2 className="font-display text-lg text-amber-200">{strings.eveningTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            className="df-btn p-1 rounded text-amber-100/70"
            aria-label={strings.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 21-Row Compact Sweater Grid */}
        <div className="p-2.5 rounded-lg bg-black/35 border border-amber-200/20 space-y-1.5">
          <div className="flex justify-between text-xs text-amber-200/85 tabular-nums">
            <span>{strings.sweaterRows}</span>
            <span>{sim.sweaterRows} / 21</span>
          </div>
          <div className="flex flex-col-reverse gap-[2px]">
            {rows.map((r) => {
              const knitted = r < sim.sweaterRows;
              const mat = sim.sweaterMaterials[r];
              const isBorrowedRow11 = r === 10 && sim.day >= 12;
              const isWeird = mat === 'root_eye' || mat === 'tooth_enamel' || mat === 'soft_ash';
              const showInitial = sim.sweaterRows >= 17 && r === 16;
              return (
                <div
                  key={r}
                  className={`h-1.5 rounded-sm transition-all flex items-center justify-center text-[8px] leading-none font-display ${
                    knitted
                      ? isBorrowedRow11
                        ? 'bg-indigo-300/80 border border-indigo-200/45 text-black font-bold'
                        : isWeird
                          ? 'bg-rose-400/80 border border-rose-200/40 text-black font-bold'
                          : 'bg-amber-200/80 border border-amber-100/40 text-black font-bold'
                      : 'bg-white/5 border border-white/10'
                  }`}
                >
                  {showInitial ? initialChar : ''}
                </div>
              );
            })}
          </div>
          {sim.sweaterRows >= 21 ? (
            <p className="text-[11px] italic text-amber-200/95 text-center">
              Row 21 · Mila says: “Ready? Put it on.”
            </p>
          ) : (
            sim.sweaterRows >= 17 && (
              <p className="text-[11px] italic text-rose-200/85 text-center">
                Row 17 spells “{initialChar}” in the stitches.
              </p>
            )
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={sim.knittedToday || sim.sweaterRows >= 21}
            onClick={() => {
              audioEngine.playActionSfx('knit');
              onKnitRow();
            }}
            className="df-btn rounded-md py-2 px-3 text-xs border border-rose-300/45 bg-rose-950/45 text-rose-100 flex items-center justify-center gap-1.5 disabled:opacity-40"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {strings.knitRowBtn}
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              onFinishEvening();
            }}
            className="df-btn df-btn-primary rounded-md py-2 px-3 text-xs flex items-center justify-center gap-1.5"
          >
            <Flame className="w-3.5 h-3.5" />
            {strings.blowCandleBtn}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------- 4. Chapter Select, Expansion Campaigns & Artifact Shelf (3-Page Switch) ---------- */
export const ChapterSelectModal: React.FC<{
  strings: UIStrings;
  saveProgress: SaveProgress;
  onSelectChapter: (ch: ChapterId) => void;
  onSelectCampaign?: (campaign: Exclude<CampaignMode, 'main'>) => void;
  onClose: () => void;
}> = ({ strings, saveProgress, onSelectChapter, onSelectCampaign, onClose }) => {
  const [page, setPage] = useState(0);
  const [selectedArtifact, setSelectedArtifact] = useState<ArtifactId>(ALL_ARTIFACT_IDS[0]);
  const isRu = /[а-яё]/i.test(strings.artifactsShelf);
  const selectedOwned = saveProgress.artifacts.includes(selectedArtifact);
  const selectedLore = getArtifactLoreEntry(selectedArtifact, isRu);
  const pageTitle =
    page === 0
      ? strings.chapterSelect
      : page === 1
        ? strings.expansionsTabLabel
        : strings.artifactsShelf;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-black/65">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={strings.chapterSelect}
        className="df-panel rounded-lg max-w-2xl w-full p-3.5 sm:p-4 space-y-2.5"
      >
        <div className="flex items-center justify-between border-b border-amber-200/15 pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="font-display text-lg sm:text-xl text-amber-200 leading-tight truncate">
              {pageTitle}
            </h2>
            <span className="text-[11px] font-mono text-amber-200/70 tabular-nums shrink-0">
              {page + 1}/3
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="hidden sm:flex items-center border border-amber-200/20 rounded-md overflow-hidden text-[11px]">
              {[strings.chapterSelect, strings.expansionsTabLabel, strings.artifactsShelf].map(
                (tabLabel, idx) => (
                  <button
                    key={tabLabel}
                    type="button"
                    data-testid={`chapters-tab-${idx}`}
                    onClick={() => {
                      audioEngine.playUiClick();
                      setPage(idx);
                    }}
                    className={`px-2 py-1 transition-colors ${
                      page === idx
                        ? 'bg-amber-300/25 text-amber-100 font-semibold'
                        : 'bg-black/25 text-amber-100/65 hover:text-amber-100'
                    }`}
                  >
                    {tabLabel}
                  </button>
                )
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                onClose();
              }}
              className="df-btn p-1 rounded text-amber-100/75"
              aria-label={strings.close}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid sm:hidden grid-cols-3 gap-1 border border-amber-200/20 rounded-md p-0.5 text-[11px]">
          {[strings.chapterSelect, strings.expansionsTabLabel, strings.artifactsShelf].map(
            (tabLabel, idx) => (
              <button
                key={`mob-${tabLabel}`}
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setPage(idx);
                }}
                className={`px-1.5 py-1 rounded truncate transition-colors ${
                  page === idx
                    ? 'bg-amber-300/25 text-amber-100 font-semibold'
                    : 'text-amber-100/65'
                }`}
              >
                {tabLabel}
              </button>
            )
          )}
        </div>

        {page === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {CHAPTERS.map((ch) => {
              const unlocked = saveProgress.unlockedChapters.includes(ch.id);
              const completed = saveProgress.completedChapters.includes(ch.id);
              const meta = strings.chapters[ch.id];

              return (
                <button
                  key={ch.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    audioEngine.playStartChime();
                    onSelectChapter(ch.id);
                  }}
                  className={`text-left p-2.5 rounded-md border transition-colors duration-150 ${
                    unlocked
                      ? 'df-btn border-amber-300/35 bg-black/35 hover:bg-amber-950/35'
                      : 'border-white/10 bg-black/25 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-display text-xs sm:text-sm text-amber-100 truncate">
                      {unlocked ? meta.title : `${strings.statusLocked} · ${ch.number}`}
                    </span>
                    {completed ? (
                      <span className="text-[10px] text-emerald-300 flex items-center gap-0.5 shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        {strings.statusCompleted}
                      </span>
                    ) : unlocked ? (
                      <span className="text-[10px] text-amber-300 shrink-0">{strings.statusUnlocked}</span>
                    ) : (
                      <Lock className="w-3 h-3 text-amber-100/40 shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-amber-100/65 mt-0.5 truncate">
                    {unlocked ? meta.subtitle : strings.lockedSpoilerFree}
                  </p>
                </button>
              );
            })}
          </div>
        ) : page === 1 ? (
          <div data-testid="expansions-campaign-list" className="space-y-2">
            {EXPANSION_CAMPAIGNS.map((camp) => {
              const completed = saveHasCompletedCampaign(saveProgress, camp.id);
              const title = isRu ? camp.titleRu : camp.titleEn;
              const subtitle = isRu ? camp.subtitleRu : camp.subtitleEn;
              const note = isRu ? camp.recommendedAfterRu : camp.recommendedAfterEn;

              return (
                <button
                  key={camp.id}
                  type="button"
                  data-testid={`launch-campaign-${camp.id}`}
                  onClick={() => {
                    audioEngine.playStartChime();
                    onSelectCampaign?.(camp.id);
                  }}
                  className="w-full text-left p-3 rounded-md border border-amber-300/35 bg-black/35 hover:bg-amber-950/35 transition-colors flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-1.5 py-0.5 rounded bg-amber-300/20 text-[10px] font-mono text-amber-200 uppercase shrink-0">
                        {camp.numberLabel} · {camp.daysRangeLabel}
                      </span>
                      <span className="font-display text-sm text-amber-100 truncate">
                        {title}
                      </span>
                    </div>
                    {completed ? (
                      <span className="text-[10px] text-emerald-300 flex items-center gap-0.5 shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        {strings.statusCompleted}
                      </span>
                    ) : (
                      <span className="text-[11px] text-amber-300 flex items-center gap-1 shrink-0 font-display">
                        <Play className="w-3 h-3 fill-current" />
                        {strings.statusUnlocked}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-amber-50/85 leading-snug">{subtitle}</p>
                  <p className="text-[11px] text-amber-200/65 italic">{note}</p>
                </button>
              );
            })}
            <p className="text-[11px] text-amber-100/70 px-1 pt-0.5">
              {isRu
                ? 'Секретный Финал IV («Распущенная нить») открывается в основном прохождении с 15-го дня при поиске скрытых нитей на поляне, в погребе и сарае.'
                : 'Secret Ending IV ("Unraveled Thread") unlocks inside the main story from Day 15 onward by recovering hidden thread ends across landmarks, cellar, and barn.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-amber-200/80">
              <span className="flex items-center gap-1.5 font-display">
                <Award className="w-3.5 h-3.5 text-amber-300" />
                {strings.artifactsShelf}
              </span>
              <span className="font-mono text-[11px] tabular-nums">
                {saveProgress.artifacts.length} / {ALL_ARTIFACT_IDS.length}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {ALL_ARTIFACT_IDS.map((art) => {
                const owned = saveProgress.artifacts.includes(art);
                const selected = selectedArtifact === art;
                return (
                  <button
                    key={art}
                    type="button"
                    data-testid={`artifact-tile-${art}`}
                    onClick={() => {
                      audioEngine.playUiClick();
                      setSelectedArtifact(art);
                    }}
                    className={`p-2 rounded-md border text-xs text-center transition-colors duration-150 ${
                      selected
                        ? 'border-amber-300 bg-amber-900/40 text-amber-50 ring-1 ring-amber-300/60'
                        : owned
                        ? 'border-amber-300/40 bg-amber-950/25 text-amber-100 hover:bg-amber-950/40'
                        : 'border-white/10 bg-black/25 text-amber-100/45 hover:border-amber-200/25'
                    }`}
                  >
                    <span className="block truncate">{owned ? strings.artifacts[art] : '???'}</span>
                  </button>
                );
              })}
            </div>
            <div
              data-testid="artifact-lore-card"
              className="rounded-md border border-amber-200/20 bg-black/35 px-3 py-2 text-xs leading-snug"
            >
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <span className="font-display text-amber-200">
                  {selectedOwned ? strings.artifacts[selectedArtifact] : '???'}
                </span>
                <span
                  className={`text-[10px] uppercase tracking-wider font-mono ${
                    selectedOwned ? 'text-emerald-300/90' : 'text-amber-300/75'
                  }`}
                >
                  {selectedOwned
                    ? isRu
                      ? 'найдено'
                      : 'found'
                    : isRu
                    ? 'подсказка'
                    : 'clue'}
                </span>
              </div>
              <p className="text-[11px] text-amber-100/80">
                {selectedOwned ? selectedLore.lore : selectedLore.hint}
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-amber-200/15">
          <div className="flex items-center gap-1.5">
            {page > 0 && (
              <button
                type="button"
                data-testid="modal-back-btn"
                onClick={() => {
                  audioEngine.playUiClick();
                  setPage((p) => Math.max(0, p - 1));
                }}
                className="df-btn df-btn-primary rounded-md py-1.5 px-3 text-xs flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                {strings.backLabel}
              </button>
            )}
            {page < 2 && (
              <button
                type="button"
                data-testid="modal-next-btn"
                onClick={() => {
                  audioEngine.playUiClick();
                  setPage((p) => Math.min(2, p + 1));
                }}
                className="df-btn df-btn-primary rounded-md py-1.5 px-3 text-xs flex items-center gap-1"
              >
                {strings.nextLabel}
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              onClose();
            }}
            className="df-btn rounded-md py-1.5 px-3.5 text-xs border border-amber-300/30 bg-black/35 text-amber-100"
          >
            {strings.close}
          </button>
        </div>
      </div>
    </div>
  );
};

export interface UnifiedPauseControls {
  onResume: () => void;
  onOpenChapters: () => void;
  onRestartChapter: () => void;
  onReturnTitle: () => void;
  onSecretPauseClick?: () => void;
}

/* ---------- 5. Unified Pause & Settings Modal (Compact 2-Page Switch) ---------- */
export const SettingsModal: React.FC<{
  strings: UIStrings;
  language: LanguageCode;
  difficulty: Difficulty;
  graphics: GraphicsQuality;
  bindings: KeyBindings;
  reducedShake: boolean;
  uiScale: number;
  highContrast: boolean;
  hintsEnabled: boolean;
  dreadOverride: number | null;
  pauseControls?: UnifiedPauseControls;
  onChangeLanguage: (l: LanguageCode) => void;
  onChangeDifficulty: (d: Difficulty) => void;
  onChangeGraphics: (g: GraphicsQuality) => void;
  onChangeBindings: (b: KeyBindings) => void;
  onChangeReducedShake: (v: boolean) => void;
  onChangeUiScale: (v: number) => void;
  onChangeHighContrast: (v: boolean) => void;
  onToggleHints: (v: boolean) => void;
  onChangeDreadOverride: (v: number | null) => void;
  onClose: () => void;
}> = ({
  strings,
  language,
  difficulty,
  graphics,
  bindings,
  reducedShake,
  uiScale,
  highContrast,
  hintsEnabled,
  dreadOverride,
  pauseControls,
  onChangeLanguage,
  onChangeDifficulty,
  onChangeGraphics,
  onChangeBindings,
  onChangeReducedShake,
  onChangeUiScale,
  onChangeHighContrast,
  onToggleHints,
  onChangeDreadOverride,
  onClose,
}) => {
  const [page, setPage] = useState(0);
  const [confirmChapters, setConfirmChapters] = useState(false);
  const [listeningField, setListeningField] = useState<keyof KeyBindings | null>(null);
  const [audioState, setAudioState] = useState(() => audioEngine.getState());

  useEffect(() => {
    return audioEngine.subscribe(() => setAudioState(audioEngine.getState()));
  }, []);

  useEffect(() => {
    if (!listeningField) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      onChangeBindings({ ...bindings, [listeningField]: e.code });
      setListeningField(null);
    };
    const onMouse = (e: MouseEvent) => {
      if (e.button === 2 || e.button === 1) {
        e.preventDefault();
        const code = e.button === 2 ? 'MouseRight' : 'MouseMiddle';
        onChangeBindings({ ...bindings, [listeningField]: code });
        setListeningField(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('mousedown', onMouse, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('mousedown', onMouse, true);
    };
  }, [listeningField, bindings, onChangeBindings]);

  const bindingRows: Array<{ key: keyof KeyBindings; label: string }> = [
    { key: 'moveForward', label: 'Fwd' },
    { key: 'moveBackward', label: 'Back' },
    { key: 'moveLeft', label: 'Left' },
    { key: 'moveRight', label: 'Right' },
    { key: 'jump', label: strings.jumpAction },
    { key: 'interact', label: strings.interactAction },
    { key: 'recenterCamera', label: strings.recenterCam },
    { key: 'journal', label: strings.journal },
    { key: 'pause', label: strings.pause },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-black/65">
      <div
        role="dialog"
        aria-modal="true"
        data-testid="unified-pause-settings-modal"
        aria-label={pauseControls ? `${strings.pause} · ${strings.settings}` : strings.settings}
        className="wi-panel rounded-lg max-w-xl w-full max-h-[92vh] overflow-y-auto p-3.5 sm:p-4 space-y-2.5"
      >
        <div className="flex items-center justify-between border-b border-amber-200/15 pb-2">
          <div className="flex items-center gap-2">
            <h2
              data-testid={pauseControls ? 'secret-pause-unlock' : undefined}
              onClick={pauseControls?.onSecretPauseClick}
              className={`font-display text-lg text-amber-200 wi-text-shadow leading-tight ${pauseControls ? 'cursor-pointer select-none' : ''}`}
            >
              {pauseControls ? `${strings.pause} · ${strings.settings}` : strings.settings}
            </h2>
            <span className="text-[11px] font-mono text-amber-200/70 tabular-nums">
              {page + 1}/2
            </span>
          </div>
          <button
            type="button"
            data-testid="pause-settings-close"
            onClick={() => {
              audioEngine.playUiClick();
              onClose();
            }}
            className="wi-btn p-1 rounded text-amber-100/75"
            aria-label={strings.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Unified In-Game Pause Actions Bar */}
        {pauseControls && (
          <div className="rounded-md bg-black/30 border border-amber-200/20 p-2 space-y-2">
            {confirmChapters ? (
              <div className="space-y-1.5">
                <div className="text-xs font-display text-amber-200">{strings.confirmChapterTitle}</div>
                <p className="text-[11px] text-amber-100/80 leading-snug">{strings.confirmChapterBody}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playUiClick();
                      setConfirmChapters(false);
                      pauseControls.onOpenChapters();
                    }}
                    className="df-btn df-btn-primary rounded-md py-1.5 px-2.5 text-xs"
                  >
                    {strings.confirmYes}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playUiClick();
                      setConfirmChapters(false);
                    }}
                    className="df-btn rounded-md py-1.5 px-2.5 text-xs border border-amber-300/35 bg-black/35 text-amber-100"
                  >
                    {strings.confirmNo}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                <button
                  type="button"
                  data-testid="pause-resume-btn"
                  onClick={() => {
                    audioEngine.playUiClick();
                    pauseControls.onResume();
                  }}
                  className="df-btn df-btn-primary rounded-md py-1.5 px-2 text-xs font-medium"
                >
                  {strings.resume}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setConfirmChapters(true);
                  }}
                  className="df-btn rounded-md py-1.5 px-2 text-xs border border-amber-300/35 bg-black/35 text-amber-100"
                >
                  {strings.chapterSelect}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    pauseControls.onRestartChapter();
                  }}
                  className="df-btn rounded-md py-1.5 px-2 text-xs border border-amber-300/35 bg-black/35 text-amber-100"
                >
                  {strings.restartChapter}
                </button>
                <button
                  type="button"
                  data-testid="pause-return-title-btn"
                  onClick={() => {
                    audioEngine.playUiClick();
                    pauseControls.onReturnTitle();
                  }}
                  className="df-btn rounded-md py-1.5 px-2 text-xs border border-rose-300/35 bg-rose-950/35 text-rose-100"
                >
                  {strings.mainMenu}
                </button>
              </div>
            )}
          </div>
        )}

        {page === 0 ? (
          <div className="space-y-2.5">
            {/* Language & Graphics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-display text-amber-200/80 block">
                  {strings.languageLabel}
                </label>
                <select
                  value={language}
                  onChange={(e) => {
                    audioEngine.playUiClick();
                    onChangeLanguage(e.target.value as LanguageCode);
                  }}
                  className="w-full wi-panel-soft rounded-md px-2.5 py-1.5 text-xs text-amber-100 border border-amber-300/35"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code} className="bg-[#181526]">
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <div className="text-[11px] font-display text-amber-200/80">
                  {strings.graphicsLabel}
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {(['low', 'medium', 'high', 'ultra'] as GraphicsQuality[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        audioEngine.playUiClick();
                        onChangeGraphics(g);
                      }}
                      className={`py-1.5 px-1 rounded text-[11px] font-display border ${
                        graphics === g
                          ? 'bg-amber-500/25 border-amber-300 text-amber-100'
                          : 'border-amber-200/15 bg-black/30 text-amber-100/65'
                      }`}
                    >
                      {strings.graphics[g]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Audio Volumes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-amber-200/15">
              <div className="space-y-0.5">
                <div className="text-[11px] text-amber-200/80 flex justify-between">
                  <span>{strings.musicVolume}</span>
                  <span className="tabular-nums">{Math.round(audioState.musicVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={audioState.musicVolume}
                  onChange={(e) => {
                    audioEngine.playSliderRustle();
                    audioEngine.setMusicVolume(Number(e.target.value));
                  }}
                  className="w-full accent-amber-400"
                />
              </div>

              <div className="space-y-0.5">
                <div className="text-[11px] text-amber-200/80 flex justify-between">
                  <span>{strings.ambientVolume}</span>
                  <span className="tabular-nums">{Math.round(audioState.ambientVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={audioState.ambientVolume}
                  onChange={(e) => {
                    audioEngine.playSliderRustle();
                    audioEngine.setAmbientVolume(Number(e.target.value));
                  }}
                  className="w-full accent-amber-400"
                />
              </div>
            </div>

            {/* Difficulty & Quick Accessibility Toggles */}
            <div className="space-y-2 pt-2 border-t border-amber-200/15">
              <div className="grid grid-cols-3 gap-1.5">
                {(['story', 'classic', 'dread'] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      audioEngine.playUiClick();
                      onChangeDifficulty(d);
                    }}
                    className={`py-1.5 px-2 rounded text-xs font-display border ${
                      difficulty === d
                        ? 'bg-amber-500/25 border-amber-300 text-amber-100'
                        : 'border-amber-200/15 bg-black/30 text-amber-100/65'
                    }`}
                  >
                    {strings.difficulties[d]}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    onChangeReducedShake(!reducedShake);
                  }}
                  className={`wi-btn flex items-center justify-between px-2.5 py-1.5 rounded-md border text-[11px] ${
                    reducedShake
                      ? 'border-emerald-300/60 bg-emerald-950/50 text-emerald-100'
                      : 'border-amber-200/20 bg-black/30 text-amber-100/80'
                  }`}
                >
                  <span className="truncate">{strings.reducedShakeLabel}</span>
                  <span className="font-display text-[10px] uppercase ml-1">
                    {reducedShake ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    onChangeHighContrast(!highContrast);
                  }}
                  className={`wi-btn flex items-center justify-between px-2.5 py-1.5 rounded-md border text-[11px] ${
                    highContrast
                      ? 'border-amber-300/65 bg-amber-950/50 text-amber-100'
                      : 'border-amber-200/20 bg-black/30 text-amber-100/80'
                  }`}
                >
                  <span className="truncate">{strings.highContrastLabel}</span>
                  <span className="font-display text-[10px] uppercase ml-1">
                    {highContrast ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>

              <button
                type="button"
                data-testid="settings-hints-toggle"
                onClick={() => {
                  audioEngine.playUiClick();
                  onToggleHints(!hintsEnabled);
                }}
                className={`w-full wi-btn flex items-center justify-between px-3 py-1.5 rounded-md border text-xs ${
                  hintsEnabled
                    ? 'border-emerald-300/60 bg-emerald-950/45 text-emerald-100'
                    : 'border-amber-200/20 bg-black/30 text-amber-100/80'
                }`}
              >
                <span className="truncate">{strings.hintsLabel}</span>
                <span className="font-display text-[11px] uppercase ml-2">
                  {hintsEnabled ? strings.hintsOnLabel : strings.hintsOffLabel}
                </span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {/* UI Scale & Dread Test */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <div className="text-[11px] text-amber-200/80 flex justify-between">
                  <span>{strings.uiScaleLabel}</span>
                  <span className="tabular-nums">{Math.round(uiScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={1.5}
                  step={0.05}
                  value={uiScale}
                  aria-label={strings.uiScaleLabel}
                  onChange={(e) => onChangeUiScale(Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-amber-200/85">
                  <span className="font-display">{strings.dreadTestLabel}</span>
                  <span className="tabular-nums font-mono text-amber-100">
                    {dreadOverride === null ? strings.dreadAutoLabel : dreadOverride.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={dreadOverride ?? 0}
                  aria-label={strings.dreadTestLabel}
                  onChange={(e) => onChangeDreadOverride(Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
                <div className="grid grid-cols-5 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playUiClick();
                      onChangeDreadOverride(null);
                    }}
                    className={`py-0.5 px-1 rounded text-[10px] font-display border ${
                      dreadOverride === null
                        ? 'bg-amber-500/25 border-amber-300 text-amber-100'
                        : 'border-amber-200/15 bg-black/30 text-amber-100/70'
                    }`}
                  >
                    {strings.dreadAutoLabel}
                  </button>
                  {[0, 0.55, 0.85, 1].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        audioEngine.playUiClick();
                        onChangeDreadOverride(preset);
                      }}
                      className={`py-0.5 px-1 rounded text-[10px] font-mono border ${
                        dreadOverride !== null && Math.abs(dreadOverride - preset) < 0.01
                          ? 'bg-amber-500/25 border-amber-300 text-amber-100'
                          : 'border-amber-200/15 bg-black/30 text-amber-100/70'
                      }`}
                    >
                      {preset.toFixed(2)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Key & Mouse Rebinding (Compact 3-Col Grid) */}
            <div className="space-y-1.5 pt-2 border-t border-amber-200/15">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xs text-amber-200">{strings.keyBindings}</h3>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    onChangeBindings(DEFAULT_KEY_BINDINGS);
                  }}
                  className="text-[11px] text-amber-300/80 hover:text-amber-200 flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  {strings.resetDefaults}
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {bindingRows.map((row) => {
                  const isListening = listeningField === row.key;
                  return (
                    <div
                      key={row.key}
                      className="flex items-center justify-between px-2 py-1 rounded bg-black/30 border border-amber-200/15 text-[11px]"
                    >
                      <span className="text-amber-100/80 truncate mr-1">{row.label}</span>
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playUiClick();
                          setListeningField(row.key);
                        }}
                        className={`px-1.5 py-0.5 rounded border font-mono text-[10px] shrink-0 ${
                          isListening
                            ? 'border-rose-300 bg-rose-900/40 text-rose-100'
                            : 'border-amber-300/35 bg-amber-950/35 text-amber-200'
                        }`}
                      >
                        {isListening ? '...' : bindings[row.key]}
                      </button>
                    </div>
                  );
                })}
              </div>
              {listeningField && (
                <p className="text-[11px] text-rose-200 text-center">{strings.pressKeyToBind}</p>
              )}
            </div>
          </div>
        )}

        {/* Pagination & Close Bar */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-200/15">
          <div>
            {page === 0 ? (
              <button
                type="button"
                data-testid="modal-next-btn"
                onClick={() => {
                  audioEngine.playUiClick();
                  setPage(1);
                }}
                className="df-btn df-btn-primary rounded-md py-1.5 px-3 text-xs flex items-center gap-1"
              >
                {strings.nextLabel}
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                data-testid="modal-back-btn"
                onClick={() => {
                  audioEngine.playUiClick();
                  setPage(0);
                }}
                className="df-btn df-btn-primary rounded-md py-1.5 px-3 text-xs flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                {strings.backLabel}
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              onClose();
            }}
            className="df-btn rounded-md py-1.5 px-3.5 text-xs border border-amber-300/30 bg-black/35 text-amber-100"
          >
            {strings.close}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------- 6. Pause Modal (Tight Compact Stack) ---------- */
export const PauseModal: React.FC<{
  strings: UIStrings;
  hintsEnabled: boolean;
  onToggleHints: (enabled: boolean) => void;
  onResume: () => void;
  onOpenChapters: () => void;
  onOpenSettings: () => void;
  onRestartChapter: () => void;
  onReturnTitle: () => void;
  onSecretPauseClick?: () => void;
}> = ({
  strings,
  hintsEnabled,
  onToggleHints,
  onResume,
  onOpenChapters,
  onOpenSettings,
  onRestartChapter,
  onReturnTitle,
  onSecretPauseClick,
}) => {
  const [confirmChapters, setConfirmChapters] = useState(false);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-4 bg-black/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={strings.pause}
        className="df-panel rounded-lg max-w-xs w-full p-3.5 sm:p-4 space-y-2.5"
      >
        {confirmChapters ? (
          <>
            <h2 className="font-display text-base text-amber-200">{strings.confirmChapterTitle}</h2>
            <p className="text-xs text-amber-100/80 leading-snug">{strings.confirmChapterBody}</p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setConfirmChapters(false);
                  onOpenChapters();
                }}
                className="df-btn df-btn-primary rounded-md py-2 px-3 text-xs"
              >
                {strings.confirmYes}
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setConfirmChapters(false);
                }}
                className="df-btn rounded-md py-2 px-3 text-xs border border-amber-300/35 bg-black/35 text-amber-100"
              >
                {strings.confirmNo}
              </button>
            </div>
          </>
        ) : (
          <>
            <h2
              data-testid="secret-pause-unlock"
              onClick={onSecretPauseClick}
              className="font-display text-xl text-amber-200 text-center select-none cursor-pointer"
            >
              {strings.pause}
            </h2>
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  onResume();
                }}
                className="df-btn df-btn-primary rounded-md py-2 px-3 text-xs"
              >
                {strings.resume}
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setConfirmChapters(true);
                }}
                className="df-btn rounded-md py-2 px-3 text-xs border border-amber-300/35 bg-black/35 text-amber-100"
              >
                {strings.chapterSelect}
              </button>
              <button
                type="button"
                data-testid="pause-hints-toggle"
                onClick={() => {
                  audioEngine.playUiClick();
                  onToggleHints(!hintsEnabled);
                }}
                className={`df-btn rounded-md py-2 px-3 text-xs border flex items-center justify-between ${
                  hintsEnabled
                    ? 'border-emerald-300/45 bg-emerald-950/35 text-emerald-100'
                    : 'border-amber-300/25 bg-black/35 text-amber-100/80'
                }`}
              >
                <span>{strings.hintsLabel}</span>
                <span className="font-display uppercase text-[11px]">
                  {hintsEnabled ? strings.hintsOnLabel : strings.hintsOffLabel}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  onOpenSettings();
                }}
                className="df-btn rounded-md py-2 px-3 text-xs border border-amber-300/35 bg-black/35 text-amber-100"
              >
                {strings.settings}
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  onRestartChapter();
                }}
                className="df-btn rounded-md py-2 px-3 text-xs border border-amber-300/35 bg-black/35 text-amber-100"
              >
                {strings.restartChapter}
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  onReturnTitle();
                }}
                className="df-btn rounded-md py-2 px-3 text-xs border border-rose-300/30 bg-rose-950/35 text-rose-100"
              >
                {strings.mainMenu}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

/* ---------- 7. Ending Screen (2-Page Compact Epilogue & Credits Roll, Endings I-VI) ---------- */
export const EndingScreen: React.FC<{
  ending: EndingType;
  sim: GameSimulationState;
  worldState?: GlobalWorldState | null;
  strings: UIStrings;
  onPlayAgain: () => void;
  onOpenChapters: () => void;
  onStartCampaign?: (campaign: Exclude<CampaignMode, 'main'>) => void;
}> = ({ ending, sim, worldState, strings, onPlayAgain, onOpenChapters, onStartCampaign }) => {
  const [page, setPage] = useState(0);

  const title =
    ending === 'seventh'
      ? strings.endingSeventhTitle
      : ending === 'sweater'
        ? strings.endingSweaterTitle
        : ending === 'unraveled'
          ? strings.endingUnraveledTitle
          : ending === 'lower_apiaries'
            ? strings.endingAct2Title
            : ending === 'solstice'
              ? strings.endingSolsticeTitle
              : strings.endingHarvestTitle;

  const body =
    ending === 'seventh'
      ? strings.endingSeventhBody
      : ending === 'sweater'
        ? strings.endingSweaterBody
        : ending === 'unraveled'
          ? strings.endingUnraveledBody
          : ending === 'lower_apiaries'
            ? strings.endingAct2Body
            : ending === 'solstice'
              ? strings.endingSolsticeBody
              : strings.endingHarvestBody;

  const isRu = /[^\x00-\x7F]/.test(strings.gameTitle) && strings.gameTitle.includes('Тиха');

  const epilogueSubtitle =
    ending === 'seventh'
      ? isRu
        ? 'Автобус 17:00 тронулся вовремя. Воздух за окном пахнет настоящей травой.'
        : 'The 17:00 bus departs on time. Beyond the glass, the meadow air smells faintly of clover.'
      : ending === 'sweater'
        ? isRu
          ? 'Дверь погреба плотно притворена. Мила приколола маркерную улыбку на полочку.'
          : 'The cellar latch rests warm and shut. Mila hung her marker-drawn smile beside the door.'
        : ending === 'unraveled'
          ? isRu
            ? 'Последняя петля распустилась в тёплой воде. Третий дом исчез как утренний туман.'
            : 'The last stitch dissolved into clear well-water. The Third House faded like morning mist.'
          : ending === 'lower_apiaries'
            ? sim.act2Choice === 'return_for_mila'
              ? isRu
                ? 'Обратный рейс поднялся на холм — забрать Милу, Пухлю и Седьмую домой.'
                : 'The return coach climbed back up the ridge to bring Mila, Pukhlya, and the Seventh home.'
              : isRu
                ? 'Пепел расписания 1994 года развеялся над платформой. Цикл оборван.'
                : 'The ashes of the 1994 timetable scattered past Platform Zero. The loop is broken.'
            : ending === 'solstice'
              ? isRu
                ? 'Под проталиной пруда соты и корни согрелись до самой весны.'
                : 'Beneath the thawed pond, winter honeycombs and clover roots rest warm until spring.'
              : isRu
                ? 'Ни одна тень больше не тянется к калитке. Урожай убран до последнего стебелька.'
                : 'Every shadow stands dutifully straight. The beds yield one final, attentive bloom.';

  const dayStatValue =
    sim.campaignMode === 'lower_apiaries' || sim.campaignMode === 'mila_prequel'
      ? `${sim.campaignDay || sim.day}/7`
      : ending === 'solstice' || sim.day >= 22
        ? `${sim.day}/28`
        : `${sim.day}/21`;

  const creditsEntries = [
    {
      role: isRu ? 'Тётушка Ро' : 'Aunt Ro',
      note:
        ending === 'seventh'
          ? isRu
            ? 'Довязывает второй свитер (ряд 3 из 21)'
            : 'Still knitting your second sweater (Row 3 of 21)'
          : ending === 'unraveled'
            ? isRu
              ? 'Наливает чай из настоящей мяты без спиц'
              : 'Pouring fresh mint tea without needles in sight'
            : ending === 'solstice'
              ? isRu
                ? 'Хранит очаг до оттепели'
                : 'Keeping the kitchen hearth lit until thaw'
              : isRu
                ? 'Ждёт к чаю у очага'
                : 'Waiting beside the warm kettle',
    },
    {
      role: isRu ? 'Мила (соседка)' : 'Mila Next Door',
      note:
        ending === 'sweater' || ending === 'unraveled'
          ? isRu
            ? 'Улыбается без маски'
            : 'Smiling without the porcelain mask'
          : isRu
            ? `${sim.milaTeacupsArranged ?? 25} фарфоровых чашек на полке`
            : `${sim.milaTeacupsArranged ?? 25} porcelain cups aligned on her shelf`,
    },
    {
      role: isRu ? 'Дед Пухля' : 'Elder Pukhlya',
      note: isRu ? '3 свечи и 3 улья в медовом углу' : 'Three tallow candles & three singing hives',
    },
    {
      role: isRu ? 'Седьмая курица' : 'The Seventh Hen',
      note:
        ending === 'seventh'
          ? isRu
            ? 'Стояла у самой калитки автовокзала'
            : 'Stood guard beside the pastel bus stop'
          : ending === 'solstice'
            ? isRu
              ? 'Греет гнездо из зимнего шарфа'
              : 'Warming the winter scarf nest beneath the pond'
            : isRu
              ? 'Больше не смотрит в камеру'
              : 'Never turns toward the lens again',
    },
    {
      role: isRu ? 'Пластинки Поляны' : 'Meadow Gramophone',
      note: 'Shadows Over the Fields · Something in the Dark · The Silent Farm · Garden Bounty',
    },
    ...(worldState
      ? buildEndingNarrativeEpilogue(ending, worldState, isRu).map((line, i) => ({
          role: i === 0 ? (isRu ? 'Итог расследования' : 'Investigation Summary') : isRu ? 'Последствие в Долине' : 'Valley Consequence',
          note: line,
        }))
      : []),
  ];

  const continuationAction: { label: string; campaign: Exclude<CampaignMode, 'main'> } | null =
    ending === 'seventh' && onStartCampaign
      ? {
          label: isRu ? 'Продолжить: Акт II — Нижние Пасеки' : 'Continue: Act II — Lower Apiaries',
          campaign: 'lower_apiaries',
        }
      : (ending === 'harvest' || ending === 'sweater' || ending === 'unraveled') && onStartCampaign
        ? {
            label: isRu ? 'Продолжить: Тихий иней (Дни 22–28)' : 'Continue: Silent Frost (Days 22–28)',
            campaign: 'winter_frost',
          }
        : null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-4 bg-black/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-testid="ending-screen"
        data-ending={ending}
        className="df-panel rounded-lg max-w-lg w-full p-3.5 sm:p-5 space-y-3 text-center"
      >
        <div className="flex items-center justify-between border-b border-amber-200/15 pb-2 text-left">
          <div>
            <h2 className="font-display text-lg sm:text-xl text-amber-200 leading-tight">{title}</h2>
            <p className="text-[11px] italic text-amber-200/75">{epilogueSubtitle}</p>
          </div>
          <span className="text-[11px] font-mono text-amber-200/70 tabular-nums shrink-0 ml-2">
            {page + 1}/2
          </span>
        </div>

        {page === 0 ? (
          <div className="space-y-2.5">
            <p className="text-xs sm:text-sm leading-relaxed text-amber-50/90 text-left">{body}</p>

            {ending === 'seventh' && (
              <p className="text-[11px] italic text-rose-200/90 border-t border-amber-200/15 pt-2 text-left">
                {strings.endingSeventhPost}
              </p>
            )}

            <div className="grid grid-cols-4 gap-1.5 pt-1 text-[11px] tabular-nums">
              <div className="p-2 rounded-md bg-black/35 border border-amber-200/15">
                <div className="text-amber-200/60">{strings.dayLabel}</div>
                <div className="font-display text-sm text-amber-100">{dayStatValue}</div>
              </div>
              <div className="p-2 rounded-md bg-black/35 border border-amber-200/15">
                <div className="text-amber-200/60">{strings.sweaterRows}</div>
                <div className="font-display text-sm text-amber-100">{sim.sweaterRows}/21</div>
              </div>
              <div className="p-2 rounded-md bg-black/35 border border-amber-200/15">
                <div className="text-amber-200/60">{strings.harvestAction}</div>
                <div className="font-display text-sm text-amber-100">{sim.totalHarvested}</div>
              </div>
              <div className="p-2 rounded-md bg-black/35 border border-amber-200/15">
                <div className="text-amber-200/60">{strings.journal}</div>
                <div className="font-display text-sm text-amber-100">{sim.diary.length}</div>
              </div>
            </div>

            {continuationAction && (
              <button
                type="button"
                data-testid={`ending-continue-${continuationAction.campaign}`}
                onClick={() => {
                  audioEngine.playStartChime();
                  onStartCampaign?.(continuationAction.campaign);
                }}
                className="w-full df-btn df-btn-primary rounded-md py-2 px-3 text-xs flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{continuationAction.label}</span>
              </button>
            )}
          </div>
        ) : (
          <div
            data-testid="ending-credits-roll"
            className="p-2.5 rounded-md bg-black/40 border border-amber-200/20 text-left space-y-1.5"
          >
            {creditsEntries.map((c) => (
              <div
                key={c.role}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 text-xs border-b border-amber-200/10 pb-1 last:border-b-0 last:pb-0"
              >
                <span className="font-display text-amber-200">{c.role}</span>
                <span className="text-amber-50/75 text-[11px]">{c.note}</span>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-amber-200/15">
          <button
            type="button"
            data-testid="toggle-credits-btn"
            onClick={() => {
              audioEngine.playUiClick();
              setPage((p) => (p === 0 ? 1 : 0));
            }}
            className="df-btn rounded-md py-2 px-2 text-xs border border-amber-300/35 bg-black/35 text-amber-200 flex items-center justify-center gap-1"
          >
            {page === 0 ? (
              <>
                {strings.nextLabel}
                <ChevronRight className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <ChevronLeft className="w-3.5 h-3.5" />
                {strings.backLabel}
              </>
            )}
          </button>

          <button
            type="button"
            data-start="true"
            onClick={() => {
              audioEngine.playStartChime();
              onPlayAgain();
            }}
            className="df-btn df-btn-primary rounded-md py-2 px-2 text-xs flex items-center justify-center gap-1"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            {strings.playAgain}
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              onOpenChapters();
            }}
            className="df-btn rounded-md py-2 px-2 text-xs border border-amber-300/35 bg-black/35 text-amber-100"
          >
            {strings.chapterSelect}
          </button>
        </div>
      </div>
    </div>
  );
};
