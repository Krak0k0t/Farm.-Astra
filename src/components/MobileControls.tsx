import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Compass,
  Droplets,
  Fish,
  Hand,
  Mail,
  Moon,
  Sparkles,
  Sprout,
  X,
} from 'lucide-react';
import { audioEngine } from '../audio/AudioEngine';
import { FarmPlot, GameSimulationState, InteractionTargetKind } from '../game/types';
import { UIStrings } from '../game/localization';

interface MobileControlsProps {
  sim: GameSimulationState;
  strings: UIStrings;
  ru: boolean;
  firstEmptyPlot?: FarmPlot;
  firstWaterablePlot?: FarmPlot;
  firstReadyPlot?: FarmPlot;
  onAction: (kind: InteractionTargetKind, id?: number) => void;
  onOpenEvening: () => void;
  onNearestInteract: () => void;
  onVirtualMove: (x: number, z: number) => void;
}

export const MobileControls: React.FC<MobileControlsProps> = React.memo(({
  sim,
  strings,
  ru,
  firstEmptyPlot,
  firstWaterablePlot,
  firstReadyPlot,
  onAction,
  onOpenEvening,
  onNearestInteract,
  onVirtualMove,
}) => {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [stickOffset, setStickOffset] = useState({ x: 0, y: 0 });
  const stickRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);

  const updateStickFromPointer = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxR, dist);
    const angle = Math.atan2(dy, dx);
    const ox = dist > 2 ? Math.cos(angle) * clampedDist : 0;
    const oy = dist > 2 ? Math.sin(angle) * clampedDist : 0;
    setStickOffset({ x: ox, y: oy });

    const norm = dist > 6 ? Math.min(1, dist / maxR) : 0;
    onVirtualMove(
      norm > 0 ? Math.cos(angle) * norm : 0,
      norm > 0 ? Math.sin(angle) * norm : 0
    );
  };

  const resetStick = useCallback(() => {
    activePointerId.current = null;
    setStickOffset({ x: 0, y: 0 });
    onVirtualMove(0, 0);
  }, [onVirtualMove]);

  useEffect(() => {
    window.addEventListener('blur', resetStick);
    return () => window.removeEventListener('blur', resetStick);
  }, [resetStick]);

  const sheetActions = [
    {
      id: 'plant',
      label: strings.plantAction,
      icon: <Sprout className="w-5 h-5 text-[#356343]" />,
      disabled: !firstEmptyPlot,
      onTrigger: () => firstEmptyPlot && onAction('plot', firstEmptyPlot.id),
    },
    {
      id: 'water',
      label: strings.waterAction,
      icon: <Droplets className="w-5 h-5 text-[#306b82]" />,
      disabled: !firstWaterablePlot,
      onTrigger: () => firstWaterablePlot && onAction('plot', firstWaterablePlot.id),
    },
    {
      id: 'harvest',
      label: strings.harvestAction,
      icon: <Sparkles className="w-5 h-5 text-[#9e475d]" />,
      disabled: !firstReadyPlot,
      onTrigger: () => firstReadyPlot && onAction('plot', firstReadyPlot.id),
    },
    {
      id: 'pond',
      label: strings.fishAction,
      icon: <Fish className="w-5 h-5 text-[#326b78]" />,
      disabled: sim.fishedToday,
      onTrigger: () => onAction('pond'),
    },
    {
      id: 'coop',
      label: strings.feedChickens,
      icon: <span className="font-hand text-lg font-bold text-[#8c5d26]">7</span>,
      onTrigger: () => onAction('coop'),
    },
    {
      id: 'mila',
      label: strings.talkMila,
      icon: <span className="font-hand text-lg font-bold text-[#9e475d]">M</span>,
      onTrigger: () => onAction('mila'),
    },
    {
      id: 'mail',
      label: strings.readMail,
      icon: <Mail className="w-5 h-5 text-[#7a522d]" />,
      onTrigger: () => onAction('mailbox'),
    },
    {
      id: 'evening',
      label: ru ? 'Вечер и вязание' : strings.knitEvening,
      icon: <Moon className="w-5 h-5 text-[#8c5d26]" />,
      onTrigger: () => onOpenEvening(),
    },
  ];

  return (
    <div
      data-testid="mobile-controls"
      className="w-full flex items-end justify-between gap-3 pointer-events-none select-none pb-1"
    >
      {/* Bottom-Left: Soft Translucent Beige Analog Joystick (~60% opacity so it blends gently) */}
      <div
        ref={stickRef}
        data-testid="mobile-joystick"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          activePointerId.current = e.pointerId;
          updateStickFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          updateStickFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        onLostPointerCapture={resetStick}
        className="pointer-events-auto relative w-20 h-20 rounded-full bg-[#f5ead4]/60 border border-[#c8b28c]/45 opacity-60 active:opacity-90 transition-opacity flex items-center justify-center touch-none shadow-sm hud-scalable-bl"
        aria-label="Movement Joystick"
      >
        <div
          className="w-8 h-8 rounded-full bg-[#e6d1aa]/90 border border-[#b4905b]/50 shadow-sm pointer-events-none transition-transform duration-75"
          style={{
            transform: `translate(${stickOffset.x}px, ${stickOffset.y}px)`,
          }}
        />
      </div>

      {/* Bottom-Right: Vertical Chores Bottom-Sheet Trigger + Circular Beige Hand USE Button (~60% opacity) */}
      <div className="flex items-end gap-2 pointer-events-auto opacity-60 active:opacity-90 transition-opacity hud-scalable-br">
        <button
          type="button"
          data-testid="radial-menu-toggle"
          onClick={(e) => {
            e.currentTarget.blur();
            audioEngine.playLeafRustle();
            setSheetOpen((prev) => !prev);
          }}
          aria-expanded={sheetOpen}
          aria-label={strings.radialMenuLabel}
          className="min-w-[44px] min-h-[44px] rounded-full bg-[#f5ead4]/85 border border-[#b89763]/55 text-[#3d2b1f] flex items-center justify-center shadow-sm active:scale-95 transition-transform"
        >
          {sheetOpen ? <X className="w-4 h-4" /> : <Compass className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            audioEngine.playLeafRustle();
            onNearestInteract();
          }}
          aria-label={strings.interactAction}
          className="min-w-[52px] min-h-[52px] rounded-full bg-[#f3e3c6]/90 border border-[#a8824e]/65 text-[#3d2b1f] flex items-center justify-center shadow-md active:scale-95 transition-transform"
        >
          <Hand className="w-5 h-5" />
        </button>
      </div>

      {/* Finger-Friendly Vertical Bottom Sheet for Chores */}
      {sheetOpen && (
        <div
          data-testid="mobile-bottom-sheet"
          className="fixed inset-x-2.5 bottom-20 z-30 pointer-events-auto cozy-parchment rounded-xl p-2.5 shadow-2xl"
        >
          <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-[#8c6239]/25">
            <span className="font-hand text-base font-bold text-[#3d2b1f]">
              {strings.radialMenuLabel}
            </span>
            <button
              type="button"
              onClick={() => setSheetOpen(false)}
              className="p-1 rounded-full text-[#5e4432]"
              aria-label={strings.close}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {sheetActions.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={item.disabled}
                onClick={() => {
                  audioEngine.playLeafRustle();
                  setSheetOpen(false);
                  item.onTrigger();
                }}
                className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[#fbf4e6]/85 border border-[#b89763]/50 flex items-center gap-2 text-left font-hand text-sm font-bold text-[#3d2b1f] disabled:opacity-40 active:scale-97 transition-transform"
              >
                {item.icon}
                <span className="leading-tight truncate">{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});
