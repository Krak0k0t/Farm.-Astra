import React from 'react';
import { Droplets, Moon, Sparkles, Sprout } from 'lucide-react';
import { HudPatternId } from '../game/types';

export interface RadialSectorMeta {
  index: number;
  pattern: HudPatternId;
  label: string;
  keyHint: string;
  icon: React.ReactNode;
}

interface RadialMenuProps {
  isOpen: boolean;
  centerX: number;
  centerY: number;
  hoveredSector: number;
  selectedPattern: HudPatternId;
  labels: {
    plant: string;
    water: string;
    harvest: string;
    evening: string;
  };
  onHoverSector: (idx: number) => void;
  onSelectSector: (pattern: HudPatternId, idx: number) => void;
}

function buildSectorPath(
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startDeg: number,
  endDeg: number
): string {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const a0 = toRad(startDeg);
  const a1 = toRad(endDeg);
  const x0 = cx + Math.cos(a0) * rOuter;
  const y0 = cy + Math.sin(a0) * rOuter;
  const x1 = cx + Math.cos(a1) * rOuter;
  const y1 = cy + Math.sin(a1) * rOuter;
  const x2 = cx + Math.cos(a1) * rInner;
  const y2 = cy + Math.sin(a1) * rInner;
  const x3 = cx + Math.cos(a0) * rInner;
  const y3 = cy + Math.sin(a0) * rInner;
  return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${rOuter} ${rOuter} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} A ${rInner} ${rInner} 0 0 0 ${x3.toFixed(1)} ${y3.toFixed(1)} Z`;
}

export const RadialMenu: React.FC<RadialMenuProps> = React.memo(({
  isOpen,
  centerX,
  centerY,
  hoveredSector,
  selectedPattern,
  labels,
  onHoverSector,
  onSelectSector,
}) => {
  if (!isOpen) return null;

  const size = 248;
  const half = size / 2;
  const sectors: Array<{
    idx: number;
    pattern: HudPatternId;
    label: string;
    startDeg: number;
    endDeg: number;
    lx: number;
    ly: number;
    icon: React.ReactNode;
  }> = [
    {
      idx: 0,
      pattern: 'circle',
      label: labels.plant,
      startDeg: -133,
      endDeg: -47,
      lx: half,
      ly: half - 75,
      icon: <Sprout className="w-4 h-4 text-[#356343]" />,
    },
    {
      idx: 1,
      pattern: 'star',
      label: labels.water,
      startDeg: -43,
      endDeg: 43,
      lx: half + 75,
      ly: half,
      icon: <Droplets className="w-4 h-4 text-[#306b82]" />,
    },
    {
      idx: 2,
      pattern: 'decoy',
      label: labels.harvest,
      startDeg: 47,
      endDeg: 133,
      lx: half,
      ly: half + 75,
      icon: <Sparkles className="w-4 h-4 text-[#9e475d]" />,
    },
    {
      idx: 3,
      pattern: 'triangle',
      label: labels.evening,
      startDeg: 137,
      endDeg: 223,
      lx: half - 75,
      ly: half,
      icon: <Moon className="w-4 h-4 text-[#8c5d26]" />,
    },
  ];

  return (
    <div
      data-testid="desktop-radial-menu"
      style={{
        left: `${centerX}px`,
        top: `${centerY}px`,
        transform: 'translate(-50%, -50%)',
      }}
      className="fixed z-30 pointer-events-auto select-none"
    >
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="drop-shadow-xl">
          {sectors.map((sec) => {
            const active = hoveredSector === sec.idx || selectedPattern === sec.pattern;
            return (
              <path
                key={sec.pattern}
                d={buildSectorPath(half, half, 34, 114, sec.startDeg, sec.endDeg)}
                fill={active ? 'rgba(246, 230, 198, 0.96)' : 'rgba(235, 218, 187, 0.88)'}
                stroke={active ? '#8c6239' : 'rgba(130, 96, 58, 0.55)'}
                strokeWidth={active ? 2.4 : 1.5}
                className="cursor-pointer transition-colors duration-100"
                onMouseEnter={() => onHoverSector(sec.idx)}
                onClick={() => onSelectSector(sec.pattern, sec.idx)}
              />
            );
          })}
          <circle
            cx={half}
            cy={half}
            r={28}
            fill="rgba(247, 238, 219, 0.96)"
            stroke="#8c6239"
            strokeWidth="1.8"
          />
        </svg>

        {sectors.map((sec) => (
          <div
            key={sec.pattern}
            style={{ left: `${sec.lx}px`, top: `${sec.ly}px`, transform: 'translate(-50%, -50%)' }}
            className="absolute pointer-events-none flex flex-col items-center justify-center text-center max-w-[68px]"
          >
            {sec.icon}
            <span className="font-hand text-[12px] font-bold text-[#3d2b1f] leading-[1.05] mt-0.5">
              {sec.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
});
