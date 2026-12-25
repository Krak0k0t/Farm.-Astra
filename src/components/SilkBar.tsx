import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Check, Compass, Droplet, Feather, Fish, MessageCircle, Moon, Sprout } from 'lucide-react';
import { audioEngine } from '../audio/AudioEngine';
import { DailyQuotaSummary } from '../game/gameLogic';
import { GuidancePlan } from '../game/guidance';
import { DailyQuotaTaskId } from '../game/types';
import { WORLD_REGISTRY, type RegionId } from '../world';

export interface HUDProps {
  day: number;
  dayTitle: string;
  currentRegion?: RegionId;
  cozy: number;
  sweaterRows: number;
  composure: number;
  questText: string;
  dayLabel: string;
  cozyLabel: string;
  sweaterLabel: string;
  diaryLabel: string;
  eveningLabel: string;
  isEvening: boolean;
  ru: boolean;
  hintsEnabled: boolean;
  quota: DailyQuotaSummary;
  guidancePlan: GuidancePlan;
  day12ClockText?: string | null;
  campaignBanner?: string | null;
  livingWarmthPercent?: number | null;
  carryingEmber?: boolean;
  onOpenDiary: () => void;
  onOpenEvening: () => void;
}

const TASK_ICONS: Record<DailyQuotaTaskId, React.ReactNode> = {
  beds: <Sprout className="w-3 h-3" />,
  hens: <Feather className="w-3 h-3" />,
  fishing: <Fish className="w-3 h-3" />,
  neighbor: <MessageCircle className="w-3 h-3" />,
};

export const SilkBar: React.FC<HUDProps> = React.memo(({
  day,
  dayTitle,
  currentRegion = 'R01_QUIET_MEADOW',
  cozy,
  sweaterRows,
  composure,
  questText,
  dayLabel,
  cozyLabel,
  sweaterLabel,
  diaryLabel,
  eveningLabel,
  isEvening,
  ru,
  hintsEnabled,
  quota,
  guidancePlan,
  day12ClockText,
  campaignBanner,
  livingWarmthPercent,
  carryingEmber = false,
  onOpenDiary,
  onOpenEvening,
}) => {
  const [shaking, setShaking] = useState(false);
  const prevCozyRef = useRef(cozy);
  const [typedText, setTypedText] = useState('');

  // Damage / Dread drop shake animation
  useEffect(() => {
    if (cozy < prevCozyRef.current) {
      setShaking(true);
      const t = window.setTimeout(() => setShaking(false), 360);
      prevCozyRef.current = cozy;
      return () => window.clearTimeout(t);
    }
    prevCozyRef.current = cozy;
  }, [cozy]);

  // Typewriter quest whisper effect
  useEffect(() => {
    let idx = 0;
    setTypedText('');
    if (!questText) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTypedText(questText);
      return;
    }
    const timer = window.setInterval(() => {
      idx += 1;
      setTypedText(questText.slice(0, idx));
      if (idx >= questText.length) {
        window.clearInterval(timer);
      }
    }, 24);
    return () => window.clearInterval(timer);
  }, [questText]);

  const pct = Math.max(0, Math.min(100, cozy));

  return (
    <div
      data-testid="hud-silkbar"
      className={`cozy-parchment rounded-xl px-2 py-1 sm:px-2.5 sm:py-1.5 pointer-events-auto w-[40vw] min-w-[152px] max-w-[190px] sm:w-auto sm:min-w-[224px] sm:max-w-[264px] hud-scalable-tl ${
        shaking ? 'animate-hud-shake' : ''
      }`}
    >
      {/* Header Row: Compact Handwritten Day + Title + Day 12 Small Clock */}
      <div className="flex items-center justify-between gap-1">
        <div className="flex items-baseline gap-1 min-w-0">
          <span className="font-hand text-sm sm:text-base font-bold text-[#3d2b1f] cozy-ink-shadow leading-none whitespace-nowrap">
            {dayLabel} {day}
          </span>
          <span className="font-hand text-[11px] sm:text-xs text-[#5e4432] truncate leading-none">
            · {dayTitle}
          </span>
        </div>

        {day12ClockText && (
          <div
            className="shrink-0 w-5 h-5 sm:w-6 sm:h-6 rounded-full border border-[#8c6239]/55 bg-[#f7eedc] flex items-center justify-center text-[8px] sm:text-[9px] font-display text-[#3d2b1f] tabular-nums"
            title={day12ClockText}
          >
            {day12ClockText}
          </div>
        )}
      </div>

      {/* Embroidered Cozy Fabric Strip + Small Water/Composure Drops */}
      <div className="mt-0.5 flex items-center gap-1.5">
        <span className="font-hand text-[11px] sm:text-xs font-semibold text-[#5a3c2a] whitespace-nowrap leading-none">
          {cozyLabel}
        </span>
        <div className="embroidery-track flex-1 h-1.5 sm:h-2 rounded-full overflow-hidden p-[1px] min-w-[28px]">
          <div
            className="embroidery-fill h-full rounded-full transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="font-hand text-[11px] sm:text-xs font-bold text-[#3d2b1f] tabular-nums leading-none">
          {pct}
        </span>

        {/* 3 Compact Composure Dewdrops */}
        <div className="hidden sm:flex items-center gap-0.5 shrink-0" aria-label="Composure">
          {[0, 1, 2].map((idx) => (
            <Droplet
              key={idx}
              className={`w-2.5 h-2.5 sm:w-3 sm:h-3 transition-opacity duration-300 ${
                idx < composure ? 'text-[#5b8792] fill-[#82b5bf]' : 'text-[#8c6e54]/35'
              }`}
            />
          ))}
        </div>
      </div>

      {/* 4 Daily Quota Task Icons (soft pulse only when Hints On) */}
      <div
        data-testid="hud-quota-icons"
        className="mt-1 flex items-center justify-between gap-1"
      >
        <div className="flex items-center gap-1">
          {quota.tasks.map((task) => {
            const label = ru ? task.labelRu : task.labelEn;
            return (
              <button
                key={task.id}
                type="button"
                data-testid={`hud-task-icon-${task.id}`}
                data-done={task.done ? 'true' : 'false'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  audioEngine.playLeafRustle();
                  onOpenDiary();
                }}
                title={label}
                aria-label={task.done ? `${label} — ${ru?'выполнено':'done'}` : label}
                className={`relative w-5 h-5 sm:w-[22px] sm:h-[22px] rounded-full border flex items-center justify-center transition-colors duration-200 ${
                  task.done
                    ? 'bg-[#dce7d5] border-[#64875b]/70 text-[#2f5236]'
                    : hintsEnabled
                      ? 'animate-task-soft-pulse bg-[#f6e6c9] border-[#a87b42]/75 text-[#5b3b1e]'
                      : 'bg-[#f3e6cf]/70 border-[#a87b42]/45 text-[#5b3b1e]/80'
                }`}
              >
                {TASK_ICONS[task.id]}
                {task.done && <span aria-hidden="true" className="absolute -bottom-1 -right-1 rounded-full bg-green-900 text-white text-[9px] leading-3 w-3">✓</span>}
              </button>
            );
          })}
        </div>
        <span
          data-testid="hud-quota-count" role="status" aria-atomic="true"
          className="font-mono text-[10px] sm:text-[11px] font-bold text-[#5a3c2a] tabular-nums leading-none"
        >
          <span className="sr-only">{ru?'Дела на сегодня':'Daily tasks'}: </span>
          {Math.min(quota.completedCount, quota.requiredCount)}/{quota.requiredCount}
        </span>
      </div>

      {/* Sub-step Checklist with Checkmarks (shown in R01 Guide Mode; outer regions show clean exploration badge!) */}
      {hintsEnabled && currentRegion === 'R01_QUIET_MEADOW' && (
        <div
          data-testid="hud-task-substeps"
          className="mt-1 pt-1 border-t border-[#8c6239]/20 grid grid-cols-2 gap-1"
        >
          {guidancePlan.subSteps.map((step) => {
            const label = ru ? step.labelRu : step.labelEn;
            return (
              <div
                key={step.id}
                data-testid={`hud-substep-${step.id}`}
                data-done={step.done ? 'true' : 'false'}
                data-suggested={step.suggested ? 'true' : 'false'}
                className={`px-1.5 py-0.5 rounded-md border flex items-center gap-1 text-[10px] sm:text-[11px] font-hand leading-tight transition-colors ${
                  step.done
                    ? 'bg-[#dde8d6]/85 border-[#6b9162]/50 text-[#2d5233]'
                    : step.suggested
                      ? 'bg-[#f4e4bc] border-[#b48943]/80 text-[#3d2b1f] font-bold shadow-xs'
                      : step.optionalAfterQuota
                        ? 'bg-[#f7eedc]/45 border-[#8c6239]/20 text-[#6e5440]/70'
                        : 'bg-[#f7eedc]/75 border-[#8c6239]/30 text-[#523b2a]'
                }`}
              >
                <span
                  className={`w-3 h-3 rounded-full flex items-center justify-center shrink-0 border ${
                    step.done
                      ? 'bg-[#64875b] border-[#4e6d46] text-[#fbf8ef]'
                      : step.suggested
                        ? 'bg-[#e7ca82]/45 border-[#a67b38]'
                        : 'border-[#8c6239]/40'
                  }`}
                >
                  {step.done && <Check className="w-2 h-2 stroke-[3]" />}
                </span>
                <span className="truncate">{label}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Outer-region clean exploration badge */}
      {currentRegion !== 'R01_QUIET_MEADOW' && (
        <div
          data-testid="hud-outer-region-badge"
          className="mt-1 pt-1 border-t border-[#8c6239]/20 flex items-center gap-1.5 text-[11px] font-hand font-semibold text-[#4a3320]"
        >
          <Compass className="w-3 h-3 shrink-0 text-[#7a522d]" />
          <span className="truncate">
            {ru ? WORLD_REGISTRY[currentRegion].nameRu : WORLD_REGISTRY[currentRegion].nameEn}
          </span>
        </div>
      )}

      {/* Typewriter Quest Line */}
      {typedText && currentRegion === 'R01_QUIET_MEADOW' && (
        <p className="mt-0.5 font-hand text-[11px] sm:text-xs text-[#4a3425] leading-tight line-clamp-1 sm:line-clamp-2">
          {typedText}
        </p>
      )}

      {/* Compact Expansion / Warmth / Prequel Status Strip */}
      {campaignBanner && (
        <div
          data-testid="hud-campaign-banner"
          className="mt-0.5 px-1.5 py-0.5 rounded bg-[#ecd9b8]/85 border border-[#a87b42]/45 text-[10px] sm:text-[11px] font-mono font-semibold text-[#4e341c] space-y-0.5"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="truncate">{campaignBanner}</span>
            {carryingEmber && (
              <span
                data-testid="hud-ember-indicator"
                className="shrink-0 w-2 h-2 rounded-full bg-[#e86a24] shadow-[0_0_6px_rgba(232,106,36,0.75)]"
                aria-hidden="true"
              />
            )}
          </div>
          {livingWarmthPercent != null && (
            <div
              data-testid="hud-living-warmth-bar"
              className="h-1.5 w-full rounded-full bg-[#3a2618]/20 border border-[#8c6239]/35 overflow-hidden"
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(0, Math.min(100, livingWarmthPercent))}%`,
                  background: livingWarmthPercent < 30 ? '#b84a32' : '#d9822b',
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Footer: Compact Sweater Progress & Neat Inner Diary/Evening Stamps */}
      <div className="mt-1 flex items-center justify-between gap-1 text-[11px] sm:text-xs text-[#59402e]">
        <span className="font-hand text-[11px] sm:text-xs tabular-nums whitespace-nowrap leading-none">
          {sweaterLabel}: <strong className="text-[#6b5a3e]">{sweaterRows}/21</strong>
        </span>

        <div className="flex items-center gap-1 shrink-0">
          {isEvening && (
            <button
              type="button"
              data-testid="hud-evening-knit-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                audioEngine.playLeafRustle();
                onOpenEvening();
              }}
              className="cozy-brass-btn px-1.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-hand font-bold leading-none flex items-center gap-0.5 whitespace-nowrap"
              aria-label={eveningLabel}
              title={eveningLabel}
            >
              <Moon className="w-2.5 h-2.5" />
            </button>
          )}
          <button
            type="button"
            data-testid="hud-diary-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.playLeafRustle();
              onOpenDiary();
            }}
            className="cozy-brass-btn px-1.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-hand font-bold leading-none flex items-center gap-1 whitespace-nowrap shrink-0"
            aria-label={diaryLabel}
            title={diaryLabel}
          >
            <BookOpen className="w-2.5 h-2.5" />
            <span>{diaryLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
});
