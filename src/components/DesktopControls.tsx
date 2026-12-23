import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Droplets, Moon, Sparkles, Sprout } from 'lucide-react';
import { audioEngine } from '../audio/AudioEngine';
import { resolveRadialSectorIndex } from '../game/gameLogic';
import {
  FarmPlot,
  GameSimulationState,
  HudPatternId,
  InteractionTargetKind,
  MinimapDot,
} from '../game/types';
import { UIStrings } from '../game/localization';
import { useAutoHide } from '../hooks/useAutoHide';
import { RadialMenu } from './RadialMenu';

interface DesktopControlsProps {
  sim: GameSimulationState;
  strings: UIStrings;
  selectedPattern: HudPatternId;
  minimapDots: MinimapDot[];
  firstEmptyPlot?: FarmPlot;
  firstWaterablePlot?: FarmPlot;
  firstReadyPlot?: FarmPlot;
  onSelectPattern: (p: HudPatternId) => void;
  onTriggerPattern: () => void;
  onAction: (kind: InteractionTargetKind, id?: number) => void;
  onOpenEvening: () => void;
}

const SECTOR_TO_PATTERN: HudPatternId[] = ['circle', 'star', 'decoy', 'triangle'];

const DOT_COLORS: Record<MinimapDot['kind'], string> = {
  player: 'bg-[#3d2b1f] w-2.5 h-2.5 ring-2 ring-[#f4d28b] z-10',
  plot: 'bg-[#9e475d] w-2 h-2',
  pond: 'bg-[#3f8296] w-2.5 h-2.5',
  coop: 'bg-[#b88635] w-2 h-2',
  mila: 'bg-[#c96f8b] w-2 h-2',
  pukhlya: 'bg-[#d49a35] w-2 h-2',
  mailbox: 'bg-[#8c6239] w-1.5 h-1.5',
  cellar: 'bg-[#5c3d2e] w-2 h-2',
  landmark: 'bg-[#738a5a] w-1.5 h-1.5',
};

export const DesktopControls: React.FC<DesktopControlsProps> = React.memo(({
  strings,
  selectedPattern,
  minimapDots,
  firstEmptyPlot,
  firstWaterablePlot,
  firstReadyPlot,
  onSelectPattern,
  onTriggerPattern,
  onAction,
  onOpenEvening,
}) => {
  const { isVisible, triggerVisible } = useAutoHide(1500);
  const [radialOpen, setRadialOpen] = useState(false);
  const [radialCenter, setRadialCenter] = useState({ x: 640, y: 420 });
  const [hoveredSector, setHoveredSector] = useState(-1);
  const pointerRef = useRef({ x: 640, y: 420 });
  const hoveredSectorRef = useRef(-1);
  const radialOpenRef = useRef(false);
  const radialCenterRef = useRef({ x: 640, y: 420 });
  const latestRef = useRef({
    firstEmptyPlot,
    firstWaterablePlot,
    firstReadyPlot,
    onSelectPattern,
    onTriggerPattern,
    onAction,
    onOpenEvening,
    triggerVisible,
  });
  latestRef.current = {
    firstEmptyPlot,
    firstWaterablePlot,
    firstReadyPlot,
    onSelectPattern,
    onTriggerPattern,
    onAction,
    onOpenEvening,
    triggerVisible,
  };

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      pointerRef.current = { x: e.clientX, y: e.clientY };
      if (radialOpenRef.current) {
        const sec = resolveRadialSectorIndex(
          e.clientX - radialCenterRef.current.x,
          e.clientY - radialCenterRef.current.y
        );
        if (sec !== hoveredSectorRef.current) {
          hoveredSectorRef.current = sec;
          setHoveredSector(sec);
          if (sec >= 0 && sec < 4) {
            latestRef.current.onSelectPattern(SECTOR_TO_PATTERN[sec]);
          }
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Tab') {
        e.preventDefault();
        const nextCenter = { ...pointerRef.current };
        radialCenterRef.current = nextCenter;
        radialOpenRef.current = true;
        setRadialCenter(nextCenter);
        hoveredSectorRef.current = -1;
        setHoveredSector(-1);
        setRadialOpen(true);
      } else if (e.code === 'Digit1') {
        latestRef.current.onSelectPattern('circle');
        latestRef.current.triggerVisible();
      } else if (e.code === 'Digit2') {
        latestRef.current.onSelectPattern('star');
        latestRef.current.triggerVisible();
      } else if (e.code === 'Digit3') {
        latestRef.current.onSelectPattern('decoy');
        latestRef.current.triggerVisible();
      } else if (e.code === 'Digit4') {
        latestRef.current.onSelectPattern('triangle');
        latestRef.current.triggerVisible();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Tab' && radialOpenRef.current) {
        e.preventDefault();
        radialOpenRef.current = false;
        setRadialOpen(false);
        const sec = hoveredSectorRef.current;
        const {
          firstEmptyPlot: emptyPlot,
          firstWaterablePlot: waterPlot,
          firstReadyPlot: readyPlot,
          onAction: act,
          onOpenEvening: openEv,
          onTriggerPattern: trigPat,
        } = latestRef.current;
        if (sec === 0 && emptyPlot) {
          act('plot', emptyPlot.id);
        } else if (sec === 1 && waterPlot) {
          act('plot', waterPlot.id);
        } else if (sec === 2 && readyPlot) {
          act('plot', readyPlot.id);
        } else if (sec === 3) {
          openEv();
        } else {
          trigPat();
        }
      }
    };

    const onBlur = () => {
      if (radialOpenRef.current) {
        radialOpenRef.current = false;
        setRadialOpen(false);
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const quickButtons: Array<{
    key: string;
    pattern: HudPatternId;
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
  }> = [
    {
      key: '1',
      pattern: 'circle',
      label: strings.plantAction,
      icon: <Sprout className="w-3.5 h-3.5 text-[#356343]" />,
      onClick: () => {
        onSelectPattern('circle');
        if (firstEmptyPlot) onAction('plot', firstEmptyPlot.id);
      },
    },
    {
      key: '2',
      pattern: 'star',
      label: strings.waterAction,
      icon: <Droplets className="w-3.5 h-3.5 text-[#306b82]" />,
      onClick: () => {
        onSelectPattern('star');
        if (firstWaterablePlot) onAction('plot', firstWaterablePlot.id);
      },
    },
    {
      key: '3',
      pattern: 'decoy',
      label: strings.harvestAction,
      icon: <Sparkles className="w-3.5 h-3.5 text-[#9e475d]" />,
      onClick: () => {
        onSelectPattern('decoy');
        if (firstReadyPlot) onAction('plot', firstReadyPlot.id);
      },
    },
    {
      key: '4',
      pattern: 'triangle',
      label: strings.knitEvening,
      icon: <Moon className="w-3.5 h-3.5 text-[#8c5d26]" />,
      onClick: () => {
        onSelectPattern('triangle');
        onOpenEvening();
      },
    },
  ];

  const radialLabels = useMemo(
    () => ({
      plant: strings.plantAction,
      water: strings.waterAction,
      harvest: strings.harvestAction,
      evening: strings.knitEvening,
    }),
    [strings.plantAction, strings.waterAction, strings.harvestAction, strings.knitEvening]
  );

  const handleRadialHoverSector = useCallback((sec: number) => {
    hoveredSectorRef.current = sec;
    setHoveredSector(sec);
    if (sec >= 0 && sec < 4) {
      latestRef.current.onSelectPattern(SECTOR_TO_PATTERN[sec]);
    }
  }, []);

  const handleRadialSelectSector = useCallback((pat: HudPatternId, sec: number) => {
    audioEngine.playLeafRustle();
    latestRef.current.onSelectPattern(pat);
    radialOpenRef.current = false;
    setRadialOpen(false);
    const {
      firstEmptyPlot: emptyPlot,
      firstWaterablePlot: waterPlot,
      firstReadyPlot: readyPlot,
      onAction: act,
      onOpenEvening: openEv,
      onTriggerPattern: trigPat,
    } = latestRef.current;
    if (sec === 0 && emptyPlot) act('plot', emptyPlot.id);
    else if (sec === 1 && waterPlot) act('plot', waterPlot.id);
    else if (sec === 2 && readyPlot) act('plot', readyPlot.id);
    else if (sec === 3) openEv();
    else trigPat();
  }, []);

  return (
    <div data-testid="desktop-controls" className="w-full relative pointer-events-none">
      {/* Bottom-Left: Circular Hand-Drawn Linen Minimap */}
      <div
        data-testid="desktop-minimap"
        className="fixed bottom-4 left-4 w-20 h-20 rounded-full cozy-parchment overflow-hidden pointer-events-auto hud-scalable-bl"
        aria-label="Farm Map"
      >
        <div className="absolute inset-1.5 rounded-full border border-[#8c6239]/25 pointer-events-none" />
        <div className="absolute inset-x-0 top-1/2 h-px bg-[#8c6239]/15 pointer-events-none" />
        <div className="absolute inset-y-0 left-1/2 w-px bg-[#8c6239]/15 pointer-events-none" />
        {minimapDots.map((d) => (
          <span
            key={d.id}
            style={{
              left: `${(d.nx * 0.44 + 0.5) * 100}%`,
              top: `${(d.nz * 0.44 + 0.5) * 100}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className={`absolute rounded-full transition-all duration-150 ${DOT_COLORS[d.kind]}`}
          />
        ))}
      </div>

      {/* Auto-Hiding Quick Chore Strip (wakes for 1.5s on keys 1-4, zero static clutter!) */}
      <div
        data-testid="auto-hide-bar"
        className={`mx-auto w-fit cozy-parchment rounded-full px-3 py-1.5 flex items-center gap-2 transition-opacity duration-500 ${
          isVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        {quickButtons.map((btn) => {
          const active = selectedPattern === btn.pattern;
          return (
            <button
              key={btn.key}
              type="button"
              onClick={() => {
                audioEngine.playLeafRustle();
                btn.onClick();
              }}
              className={`px-2.5 py-1 rounded-full font-hand text-sm font-bold flex items-center gap-1 border transition-colors ${
                active
                  ? 'bg-[#e7cf9e] border-[#8c6239] text-[#3d2b1f]'
                  : 'border-transparent text-[#59402e] hover:bg-[#efe0c4]'
              }`}
            >
              <span className="text-[10px] font-display opacity-65">{btn.key}</span>
              {btn.icon}
              <span>{btn.label}</span>
            </button>
          );
        })}
      </div>

      {/* Hold Q or Tab SVG Radial Menu centered at pointer */}
      <RadialMenu
        isOpen={radialOpen}
        centerX={radialCenter.x}
        centerY={radialCenter.y}
        hoveredSector={hoveredSector}
        selectedPattern={selectedPattern}
        labels={radialLabels}
        onHoverSector={handleRadialHoverSector}
        onSelectSector={handleRadialSelectSector}
      />
    </div>
  );
});
