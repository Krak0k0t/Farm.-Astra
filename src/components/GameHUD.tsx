import React, { useEffect, useMemo, useState } from 'react';
import { Hand, Map as MapIcon, Maximize2, Minimize2, Pause, Settings, Volume2, VolumeX } from 'lucide-react';
import type { RegionId } from '../world/types';
import {
  computeDisplayedCozy,
  computeDread,
  getActiveHudObjective,
  getDailyQuotaSummary,
} from '../game/gameLogic';
import { computeGuidancePlan } from '../game/guidance';
import { getDayScript, isRussianFamily } from '../game/chapters';
import { getSideCampaignDayScript } from '../game/expansions';
import {
  GameSimulationState,
  HudPatternId,
  InputMode,
  InteractionTargetKind,
  LanguageCode,
  MinimapDot,
  WorldPromptData,
} from '../game/types';
import { UIStrings } from '../game/localization';
import { audioEngine } from '../audio/AudioEngine';
import { SilkBar } from './SilkBar';
import { WorldPrompt } from './WorldPrompt';
import { DesktopControls } from './DesktopControls';
import { MobileControls } from './MobileControls';

export interface NeighborHintOverlay {
  visible: boolean;
  speakerName: string;
  line: string;
  screenX: number;
  screenY: number;
}

interface GameHUDProps {
  sim: GameSimulationState;
  strings: UIStrings;
  language: LanguageCode;
  isMobile: boolean;
  interactBinding: string;
  inputMode: InputMode;
  worldPrompt: WorldPromptData;
  minimapDots: MinimapDot[];
  currentRegion: RegionId;
  onOpenWorldMap: () => void;
  selectedPattern: HudPatternId;
  onSelectPattern: (p: HudPatternId) => void;
  onTriggerPattern: () => void;
  onAction: (kind: InteractionTargetKind, id?: number) => void;
  onOpenDiary: () => void;
  onOpenEvening: () => void;
  onOpenPause: () => void;
  onOpenSettings: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onNearestInteract: () => void;
  onVirtualMove: (x: number, z: number) => void;
  neighborHint?: NeighborHintOverlay | null;
  day12WaveReady?: boolean;
  onDay12Wave?: () => void;
  onDay12StepBack?: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = React.memo(({
  sim,
  strings,
  language,
  isMobile,
  interactBinding,
  inputMode,
  worldPrompt,
  minimapDots,
  currentRegion,
  onOpenWorldMap,
  selectedPattern,
  onSelectPattern,
  onTriggerPattern,
  onAction,
  onOpenDiary,
  onOpenEvening,
  onOpenPause,
  onOpenSettings,
  isFullscreen,
  onToggleFullscreen,
  onNearestInteract,
  onVirtualMove,
  neighborHint,
  day12WaveReady,
  onDay12Wave,
  onDay12StepBack,
}) => {
  const [audioState, setAudioState] = useState(() => audioEngine.getState());
  const [waveFlash, setWaveFlash] = useState(false);

  useEffect(() => {
    return audioEngine.subscribe(() => setAudioState(audioEngine.getState()));
  }, []);

  const ru = isRussianFamily(language);

  const {
    cozyValue,
    composure,
    dayTitle,
    displayedDay,
    campaignBanner,
    livingWarmthPercent,
    questLine,
    quota,
    guidancePlan,
    firstEmptyPlot,
    firstWaterablePlot,
    firstReadyPlot,
    clockText,
  } = useMemo(() => {
    const nextCozy = computeDisplayedCozy(sim);
    const dread = computeDread(sim);
    const nextComposure = Math.max(1, Math.min(3, Math.ceil((1 - dread * 0.65) * 3)));
    const sideScript = getSideCampaignDayScript(sim);
    const script = getDayScript(sim.day);
    const nextDayTitle = sideScript
      ? ru
        ? sideScript.titleRu
        : sideScript.titleEn
      : ru
        ? script.titleRu
        : script.titleEn;
    const nextDisplayedDay =
      sim.campaignMode === 'mila_prequel' || sim.campaignMode === 'lower_apiaries'
        ? sim.campaignDay || sim.day
        : sim.day;
    let nextCampaignBanner: string | null = null;
    if (sim.campaignMode === 'winter_frost' || sim.day >= 22) {
      const warmthVal = Math.round(sim.livingWarmth ?? 70);
      const emberNote = sim.carryingEmber
        ? ru
          ? ' · Уголёк'
          : ' · Ember'
        : '';
      nextCampaignBanner = ru
        ? `Живое тепло: ${warmthVal}%${emberNote}`
        : `Living Warmth: ${warmthVal}%${emberNote}`;
    } else if (sim.campaignMode === 'mila_prequel') {
      const cups = sim.milaTeacupsArranged ?? 0;
      const seams = sim.milaMaskSeams ?? 0;
      const candles = sim.milaCandlesPrepared ?? 0;
      nextCampaignBanner = ru
        ? `Чашки ${cups}/25 · Швы ${seams}/3 · Свечи ${candles}/3`
        : `Cups ${cups}/25 · Mask ${seams}/3 · Wax ${candles}/3`;
    } else if (sim.campaignMode === 'lower_apiaries') {
      const files = (sim.postOfficeLetters ?? []).length;
      nextCampaignBanner = ru
        ? `Нижние Пасеки · Архив ${files}/5`
        : `Lower Apiaries · Files ${files}/5`;
    } else if ((sim.unravelClues?.length ?? 0) > 0) {
      const clues = sim.unravelClues?.length ?? 0;
      nextCampaignBanner = ru ? `Нити распускания: ${clues}/4` : `Loose Threads: ${clues}/4`;
    }

    const nextQuestLine = getActiveHudObjective(sim, ru);
    const nextQuota = getDailyQuotaSummary(sim);
    const nextGuidancePlan = computeGuidancePlan(sim, nextQuota);

    const emptyPlot = sim.plots.find((p) => p.state === 'empty');
    const avoidEye = sim.day === 12 && sim.day12ClockMinutes < 720;
    const waterablePlot = sim.plots.find(p => !p.wateredToday &&
      (avoidEye ? p.id !== 1 && p.state !== 'empty' : p.id === 1)) ??
      sim.plots.find(p => p.state !== 'empty' && !p.wateredToday);
    const readyPlot = sim.plots.find((p) => p.state === 'ready');

    const clockHrs = Math.floor(sim.day12ClockMinutes / 60);
    const clockMins = sim.day12ClockMinutes % 60;
    const nextClockText =
      sim.day === 12
        ? `${String(clockHrs).padStart(2, '0')}:${String(clockMins).padStart(2, '0')}`
        : null;

    const nextLivingWarmthPercent =
      sim.campaignMode === 'winter_frost' || sim.day >= 22
        ? Math.max(0, Math.min(100, Math.round(sim.livingWarmth ?? 70)))
        : null;

    return {
      cozyValue: nextCozy,
      composure: nextComposure,
      dayTitle: nextDayTitle,
      displayedDay: nextDisplayedDay,
      campaignBanner: nextCampaignBanner,
      livingWarmthPercent: nextLivingWarmthPercent,
      questLine: nextQuestLine,
      quota: nextQuota,
      guidancePlan: nextGuidancePlan,
      firstEmptyPlot: emptyPlot,
      firstWaterablePlot: waterablePlot,
      firstReadyPlot: readyPlot,
      clockText: nextClockText,
    };
  }, [sim, ru]);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 sm:p-5">
      {/* Top Perimeter Row: Left Embroidered SilkBar + Right Brass Gears/Mute (Zero Media Player Icons) */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <SilkBar
          day={displayedDay}
          dayTitle={dayTitle}
          cozy={cozyValue}
          sweaterRows={sim.sweaterRows}
          composure={composure}
          questText={questLine}
          dayLabel={strings.dayLabel}
          cozyLabel={strings.cozyLabel}
          sweaterLabel={strings.sweaterRows}
          diaryLabel={strings.journal}
          eveningLabel={strings.knitEvening}
          isEvening={sim.phase === 'evening'}
          ru={ru}
          hintsEnabled={sim.hintsEnabled}
          quota={quota}
          guidancePlan={guidancePlan}
          day12ClockText={clockText}
          campaignBanner={campaignBanner}
          livingWarmthPercent={livingWarmthPercent}
          carryingEmber={Boolean(sim.carryingEmber)}
          onOpenDiary={onOpenDiary}
          onOpenEvening={onOpenEvening}
        />

        {/* Top-Right: Brass Map (M), Sound, Settings Gear & Pause Gear */}
        <div className="flex items-center gap-2 pointer-events-auto hud-scalable-tr">
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-world-map-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.playUiClick();
              onOpenWorldMap();
            }}
            className="cozy-brass-btn px-2.5 h-9 rounded-full flex items-center justify-center gap-1 text-xs font-display font-bold"
            aria-label={ru ? 'Карта Долины (M)' : 'Valley Map (M)'}
            title={ru ? 'Карта Долины (M)' : 'Valley Map (M)'}
          >
            <MapIcon className="w-4 h-4" />
            <span>M</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.playUiClick();
              audioEngine.setMuted(!audioState.isMuted);
            }}
            className="cozy-brass-btn w-9 h-9 rounded-full flex items-center justify-center"
            aria-label={strings.soundLabel}
            title={strings.soundLabel}
          >
            {audioState.isMuted ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.playUiClick();
              onOpenSettings();
            }}
            className="cozy-brass-btn w-9 h-9 rounded-full flex items-center justify-center"
            aria-label={strings.settings}
            title={strings.settings}
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.playUiClick();
              onOpenPause();
            }}
            className="cozy-brass-btn w-9 h-9 rounded-full flex items-center justify-center"
            aria-label={strings.pause}
            title={`${strings.pause} [Esc]`}
          >
            <Pause className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="fullscreen-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.playUiClick();
              onToggleFullscreen();
            }}
            className="cozy-brass-btn w-9 h-9 rounded-full flex items-center justify-center"
            aria-label={isFullscreen ? strings.exitFullscreen : strings.fullscreen}
            title={isFullscreen ? strings.exitFullscreen : strings.fullscreen}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* World-Space Floating Interaction Prompt over 3D Objects */}
      <WorldPrompt
        prompt={worldPrompt}
        sim={sim}
        strings={strings}
        ru={ru}
        isMobile={isMobile}
        interactBinding={interactBinding}
        inputMode={inputMode}
        onTrigger={onNearestInteract}
      />

      {/* Neighbor Walk-By Existing-Dialogue Hint (30s no progress) */}
      {neighborHint?.visible && (
        <div
          data-testid="neighbor-hint-bubble"
          style={{
            left: `${neighborHint.screenX}px`,
            top: `${neighborHint.screenY}px`,
            transform: 'translate(-50%, -100%)',
          }}
          className="fixed z-15 pointer-events-none cozy-parchment rounded-xl px-2.5 py-1.5 max-w-[260px] shadow-md"
        >
          <div className="font-hand text-xs font-bold text-[#7a4b25] leading-none mb-0.5">
            {neighborHint.speakerName}
          </div>
          <p className="font-hand text-xs sm:text-[13px] text-[#3d2b1f] leading-snug">
            {neighborHint.line}
          </p>
        </div>
      )}

      {/* Bottom Perimeter: Day 12 Beige Round Wave Button (30ms hover) + Desktop / Mobile Controls */}
      <div className="flex flex-col items-center gap-2">
        {sim.day === 12 && sim.day12EyeActive && day12WaveReady && (
          <div className="self-start ml-2 sm:ml-24 mb-2 flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onMouseEnter={() => {
                setWaveFlash(true);
                window.setTimeout(() => setWaveFlash(false), 30);
              }}
              onClick={() => onDay12Wave?.()}
              className={`rounded-full px-5 py-2.5 text-[#3d2b1f] border border-[#b89763] font-hand text-lg font-bold shadow-md flex items-center gap-2 transition-none active:scale-95 ${
                waveFlash ? 'bg-[#fffaf0]' : 'bg-[#f3e5cc]'
              }`}
            >
              <Hand className="w-4 h-4 text-[#7a522d]" />
              <span>{ru ? 'Помахать' : 'Wave'}</span>
            </button>
            <button
              type="button"
              onClick={() => onDay12StepBack?.()}
              className="rounded-full px-4 py-2 cozy-parchment font-hand text-base text-[#5e4432] hover:bg-[#fcf5e6] transition-colors duration-[30ms]"
            >
              {ru ? 'Отойти' : 'Step Back'}
            </button>
          </div>
        )}

        {isMobile ? (
          <MobileControls
            sim={sim}
            strings={strings}
            ru={ru}
            firstEmptyPlot={firstEmptyPlot}
            firstWaterablePlot={firstWaterablePlot}
            firstReadyPlot={firstReadyPlot}
            onAction={onAction}
            onOpenEvening={onOpenEvening}
            onNearestInteract={onNearestInteract}
            onVirtualMove={onVirtualMove}
          />
        ) : (
          <DesktopControls
            sim={sim}
            strings={strings}
            ru={ru}
            currentRegion={currentRegion}
            selectedPattern={selectedPattern}
            minimapDots={minimapDots}
            firstEmptyPlot={firstEmptyPlot}
            firstWaterablePlot={firstWaterablePlot}
            firstReadyPlot={firstReadyPlot}
            onSelectPattern={onSelectPattern}
            onTriggerPattern={onTriggerPattern}
            onAction={onAction}
            onOpenEvening={onOpenEvening}
            onOpenWorldMap={onOpenWorldMap}
          />
        )}
      </div>
    </div>
  );
});
