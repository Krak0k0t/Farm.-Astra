import React, { useEffect, useRef, useState } from 'react';
import { GripHorizontal, Map as MapIcon, Minus, Plus, RotateCcw } from 'lucide-react';
import type { MinimapDot } from '../game/types';
import type { RegionId } from '../world/types';
import { getRegionDefinition } from '../world/worldRegistry';

export const MINIMAP_PREFS_KEY = 'silent_farm_minimap_v1';

export interface MinimapLayoutPrefs {
  x: number;
  y: number;
  size: number;
}

const MIN_SIZE = 116;
const MAX_SIZE = 300;
const DEFAULT_SIZE = 148;

const DOT_COLORS: Record<MinimapDot['kind'], string> = {
  player: 'bg-amber-300 ring-2 ring-amber-950/90 w-2.5 h-2.5 z-20',
  plot: 'bg-emerald-500 w-1.5 h-1.5',
  pond: 'bg-sky-400 w-2 h-2',
  coop: 'bg-orange-400 w-2 h-2',
  mila: 'bg-rose-400 w-2 h-2 z-10',
  pukhlya: 'bg-amber-400 w-2 h-2 z-10',
  mailbox: 'bg-cyan-300 ring-1 ring-slate-900 w-2 h-2 z-10',
  cellar: 'bg-violet-400 w-2 h-2 z-10',
  landmark: 'bg-yellow-200 ring-1 ring-amber-900/70 w-2 h-2',
};

export function clampMinimapLayout(
  layout: MinimapLayoutPrefs,
  viewportW: number,
  viewportH: number
): MinimapLayoutPrefs {
  const size = Math.max(MIN_SIZE, Math.min(MAX_SIZE, Math.round(layout.size)));
  const maxX = Math.max(8, viewportW - size - 8);
  const maxY = Math.max(8, viewportH - size - 36);
  return {
    x: Math.max(8, Math.min(maxX, Math.round(layout.x))),
    y: Math.max(8, Math.min(maxY, Math.round(layout.y))),
    size,
  };
}

function getDefaultLayout(): MinimapLayoutPrefs {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  return clampMinimapLayout({ x: 16, y: vh - DEFAULT_SIZE - 44, size: DEFAULT_SIZE }, vw, vh);
}

function loadMinimapLayout(): MinimapLayoutPrefs {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(MINIMAP_PREFS_KEY) : null;
    if (!raw) return getDefaultLayout();
    const parsed = JSON.parse(raw) as Partial<MinimapLayoutPrefs>;
    if (
      typeof parsed.x === 'number' &&
      typeof parsed.y === 'number' &&
      typeof parsed.size === 'number'
    ) {
      return clampMinimapLayout(
        { x: parsed.x, y: parsed.y, size: parsed.size },
        window.innerWidth,
        window.innerHeight
      );
    }
  } catch {
    // Ignore storage read errors
  }
  return getDefaultLayout();
}

export const MinimapWidget: React.FC<{
  minimapDots: MinimapDot[];
  currentRegion: RegionId;
  ru: boolean;
  onOpenWorldMap: () => void;
}> = ({ minimapDots, currentRegion, ru, onOpenWorldMap }) => {
  const [layout, setLayout] = useState<MinimapLayoutPrefs>(() => loadMinimapLayout());
  const dragModeRef = useRef<'move' | 'resize' | null>(null);
  const startPtrRef = useRef<{ px: number; py: number; x: number; y: number; size: number }>({
    px: 0,
    py: 0,
    x: 16,
    y: 500,
    size: DEFAULT_SIZE,
  });

  useEffect(() => {
    try {
      localStorage.setItem(MINIMAP_PREFS_KEY, JSON.stringify(layout));
    } catch {
      // Ignore quota errors
    }
  }, [layout]);

  useEffect(() => {
    const onResize = () => {
      setLayout((prev) => clampMinimapLayout(prev, window.innerWidth, window.innerHeight));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const beginDrag = (mode: 'move' | 'resize', e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    dragModeRef.current = mode;
    startPtrRef.current = {
      px: e.clientX,
      py: e.clientY,
      x: layout.x,
      y: layout.y,
      size: layout.size,
    };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const mode = dragModeRef.current;
    if (!mode) return;
    e.stopPropagation();
    const dx = e.clientX - startPtrRef.current.px;
    const dy = e.clientY - startPtrRef.current.py;
    if (mode === 'move') {
      setLayout(
        clampMinimapLayout(
          {
            x: startPtrRef.current.x + dx,
            y: startPtrRef.current.y + dy,
            size: startPtrRef.current.size,
          },
          window.innerWidth,
          window.innerHeight
        )
      );
    } else {
      const delta = Math.max(dx, dy);
      setLayout(
        clampMinimapLayout(
          {
            x: startPtrRef.current.x,
            y: startPtrRef.current.y,
            size: startPtrRef.current.size + delta,
          },
          window.innerWidth,
          window.innerHeight
        )
      );
    }
  };

  const endDrag = (e: React.PointerEvent) => {
    if (!dragModeRef.current) return;
    dragModeRef.current = null;
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
  };

  const regDef = getRegionDefinition(currentRegion);
  const regionTitle = ru ? regDef.nameRu.split(' (')[0] : regDef.nameEn.split(' (')[0];

  const adjustSize = (delta: number) => {
    setLayout((prev) =>
      clampMinimapLayout({ ...prev, size: prev.size + delta }, window.innerWidth, window.innerHeight)
    );
  };

  return (
    <div
      data-testid="desktop-minimap"
      style={{
        left: `${layout.x}px`,
        top: `${layout.y}px`,
        width: `${layout.size}px`,
      }}
      className="fixed z-20 pointer-events-auto select-none rounded-xl border border-amber-300/35 bg-slate-950/80 backdrop-blur-md shadow-xl overflow-hidden text-amber-100"
      aria-label={ru ? 'Мини-карта' : 'Minimap'}
    >
      {/* Draggable Header Bar */}
      <div
        data-testid="minimap-drag-handle"
        onPointerDown={(e) => beginDrag('move', e)}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        title={ru ? 'Перетащите мини-карту в удобное место' : 'Drag to move minimap'}
        className="flex items-center justify-between gap-1 px-2 py-1 bg-amber-950/60 border-b border-amber-300/20 cursor-move text-[10px]"
      >
        <span className="flex items-center gap-1 truncate font-display font-semibold text-amber-200">
          <GripHorizontal className="w-3 h-3 shrink-0 opacity-70" />
          <span className="truncate">{regionTitle}</span>
        </span>
        <div
          className="flex items-center gap-0.5 shrink-0"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            data-testid="minimap-zoom-out"
            onClick={() => adjustSize(-24)}
            className="p-0.5 rounded hover:bg-amber-200/15"
            aria-label={ru ? 'Уменьшить мини-карту' : 'Shrink minimap'}
          >
            <Minus className="w-3 h-3" />
          </button>
          <button
            type="button"
            data-testid="minimap-zoom-in"
            onClick={() => adjustSize(24)}
            className="p-0.5 rounded hover:bg-amber-200/15"
            aria-label={ru ? 'Увеличить мини-карту' : 'Enlarge minimap'}
          >
            <Plus className="w-3 h-3" />
          </button>
          <button
            type="button"
            data-testid="minimap-reset"
            onClick={() => setLayout(getDefaultLayout())}
            className="p-0.5 rounded hover:bg-amber-200/15"
            aria-label={ru ? 'Сбросить позицию мини-карты' : 'Reset minimap position'}
          >
            <RotateCcw className="w-2.5 h-2.5" />
          </button>
        </div>
      </div>

      {/* Interactive Radar Canvas */}
      <div
        style={{ height: `${layout.size}px` }}
        className="relative w-full bg-[radial-gradient(circle_at_center,rgba(45,66,52,0.55)_0%,rgba(16,24,22,0.92)_100%)]"
      >
        {/* Grid & Compass */}
        <div className="absolute inset-2 rounded-full border border-amber-200/15 pointer-events-none" />
        <div className="absolute inset-x-0 top-1/2 h-px bg-amber-200/12 pointer-events-none" />
        <div className="absolute inset-y-0 left-1/2 w-px bg-amber-200/12 pointer-events-none" />
        <span className="absolute top-1 left-1/2 -translate-x-1/2 text-[9px] font-display text-amber-300/75 pointer-events-none">
          {ru ? 'С' : 'N'}
        </span>
        <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[9px] font-display text-amber-200/45 pointer-events-none">
          {ru ? 'Ю' : 'S'}
        </span>
        <span className="absolute left-1.5 top-1/2 -translate-y-1/2 text-[9px] font-display text-amber-200/45 pointer-events-none">
          {ru ? 'З' : 'W'}
        </span>
        <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[9px] font-display text-amber-200/45 pointer-events-none">
          {ru ? 'В' : 'E'}
        </span>

        {/* Live Region Dots */}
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

        {/* Quick Open Full Map Button [M] */}
        <button
          type="button"
          data-testid="minimap-open-world-map"
          onClick={onOpenWorldMap}
          className="absolute bottom-1.5 left-1.5 flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900/85 border border-amber-300/35 text-[10px] font-display text-amber-200 hover:bg-amber-900/50 transition-colors"
          title={ru ? 'Открыть карту Долины (M)' : 'Open Valley Map (M)'}
        >
          <MapIcon className="w-2.5 h-2.5" />
          <span>M</span>
        </button>

        {/* Bottom-Right Drag Resize Corner Handle */}
        <div
          data-testid="minimap-resize-handle"
          onPointerDown={(e) => beginDrag('resize', e)}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          title={ru ? 'Потяните, чтобы изменить размер мини-карты' : 'Drag corner to resize minimap'}
          className="absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize flex items-end justify-end p-0.5 text-amber-300/75 hover:text-amber-200"
        >
          <svg viewBox="0 0 12 12" className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M3 11L11 3M7 11L11 7" />
          </svg>
        </div>
      </div>
    </div>
  );
};
