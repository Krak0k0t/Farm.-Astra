import React, { useEffect, useRef, useState } from 'react';
import { Compass, GripHorizontal, MapPin, RotateCcw, Sparkles, Users, X } from 'lucide-react';
import {
  NPC_REGISTRY,
  REGION_IDS,
  ROOT_MEMORY_PHASES,
  SEASON_DEFINITIONS,
  WORLD_EVENT_REGISTRY,
  WORLD_REGISTRY,
  getActiveNpcsInRegion,
  type GlobalWorldState,
  type RegionId,
  type TransitionPointId,
} from '../world';

interface MapNodeCoord {
  x: number;
  y: number;
  playable: boolean;
}

export interface WorldMapLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number;
}

export const WORLD_MAP_LAYOUT_STORAGE_KEY = 'silent_farm_world_map_layout_v1';

const MIN_MAP_W = 440;
const MIN_MAP_H = 340;

function getDefaultMapLayout(): WorldMapLayout {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  // Task 14G: Balanced non-intrusive 2-column default (~37.9% of 1280x720) showing all 8 regions + dossier cleanly
  const width = Math.min(720, Math.max(MIN_MAP_W, Math.round(vw * 0.5625)));
  const height = Math.min(485, Math.max(MIN_MAP_H, Math.round(vh * 0.674)));
  return {
    x: Math.max(8, vw - width - 24),
    y: Math.max(58, Math.round((vh - height) / 2)),
    width,
    height,
    opacity: 0.9,
  };
}

function clampMapLayout(layout: WorldMapLayout): WorldMapLayout {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const maxW = Math.max(MIN_MAP_W, vw - 16);
  const maxH = Math.max(MIN_MAP_H, vh - 16);
  const width = Math.min(maxW, Math.max(MIN_MAP_W, Math.round(layout.width)));
  const height = Math.min(maxH, Math.max(MIN_MAP_H, Math.round(layout.height)));
  const x = Math.min(Math.max(8, vw - width - 8), Math.max(8, Math.round(layout.x)));
  const y = Math.min(Math.max(8, vh - height - 8), Math.max(8, Math.round(layout.y)));
  const opacity = Math.min(1, Math.max(0.3, Number(layout.opacity) || 0.94));
  return { x, y, width, height, opacity };
}

function loadSavedMapLayout(): WorldMapLayout {
  try {
    const raw = window.localStorage.getItem(WORLD_MAP_LAYOUT_STORAGE_KEY);
    if (!raw) return getDefaultMapLayout();
    const parsed = JSON.parse(raw) as Partial<WorldMapLayout>;
    if (
      typeof parsed.x === 'number' &&
      typeof parsed.y === 'number' &&
      typeof parsed.width === 'number' &&
      typeof parsed.height === 'number' &&
      typeof parsed.opacity === 'number'
    ) {
      return clampMapLayout(parsed as WorldMapLayout);
    }
  } catch {
    // Ignore storage read errors
  }
  return getDefaultMapLayout();
}

/**
 * Spatial coordinates for the 8 Valley regions matching World Bible 01-geography-and-regions.md compass (-Z North).
 */
const REGION_MAP_COORDS: Record<RegionId, MapNodeCoord> = {
  R07_NORTHERN_LANDS: { x: 260, y: 58, playable: true },
  R03_GREAT_FOREST: { x: 185, y: 148, playable: true },
  R06_ABANDONED_PARK: { x: 350, y: 155, playable: true },
  R02_OLD_VILLAGE: { x: 96, y: 248, playable: true },
  R01_QUIET_MEADOW: { x: 235, y: 248, playable: true },
  R04_LAKE_COUNTRY: { x: 388, y: 256, playable: true },
  R05_OLD_HIGHWAY: { x: 235, y: 358, playable: true },
  R08_ROOT_GALLERY: { x: 358, y: 358, playable: true },
};

const MAP_EDGES: readonly [RegionId, RegionId][] = [
  ['R01_QUIET_MEADOW', 'R02_OLD_VILLAGE'],
  ['R01_QUIET_MEADOW', 'R03_GREAT_FOREST'],
  ['R01_QUIET_MEADOW', 'R04_LAKE_COUNTRY'],
  ['R01_QUIET_MEADOW', 'R05_OLD_HIGHWAY'],
  ['R01_QUIET_MEADOW', 'R06_ABANDONED_PARK'],
  ['R02_OLD_VILLAGE', 'R03_GREAT_FOREST'],
  ['R02_OLD_VILLAGE', 'R05_OLD_HIGHWAY'],
  ['R03_GREAT_FOREST', 'R06_ABANDONED_PARK'],
  ['R03_GREAT_FOREST', 'R07_NORTHERN_LANDS'],
  ['R04_LAKE_COUNTRY', 'R06_ABANDONED_PARK'],
  ['R04_LAKE_COUNTRY', 'R05_OLD_HIGHWAY'],
  ['R06_ABANDONED_PARK', 'R07_NORTHERN_LANDS'],
  ['R01_QUIET_MEADOW', 'R08_ROOT_GALLERY'],
  ['R04_LAKE_COUNTRY', 'R08_ROOT_GALLERY'],
];

function formatClock(minuteOfDay: number): string {
  const m = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export const WorldMapModal: React.FC<{
  world: GlobalWorldState;
  ru: boolean;
  onClose: () => void;
  onTravelTransition?: (transitionId: TransitionPointId) => void;
}> = ({ world, ru, onClose, onTravelTransition }) => {
  const [selectedRegion, setSelectedRegion] = useState<RegionId>(world.currentRegion);
  const [layout, setLayout] = useState<WorldMapLayout>(() => loadSavedMapLayout());
  const dragRef = useRef<{
    mode: 'drag' | 'resize';
    startX: number;
    startY: number;
    orig: WorldMapLayout;
  } | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(WORLD_MAP_LAYOUT_STORAGE_KEY, JSON.stringify(layout));
    } catch {
      // Ignore storage write errors
    }
  }, [layout]);

  useEffect(() => {
    const onResize = () => setLayout((prev) => clampMapLayout(prev));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const active = dragRef.current;
      if (!active) return;
      const dx = e.clientX - active.startX;
      const dy = e.clientY - active.startY;
      if (active.mode === 'drag') {
        setLayout(
          clampMapLayout({
            ...active.orig,
            x: active.orig.x + dx,
            y: active.orig.y + dy,
          })
        );
      } else {
        setLayout(
          clampMapLayout({
            ...active.orig,
            width: active.orig.width + dx,
            height: active.orig.height + dy,
          })
        );
      }
    };
    const onPointerUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  const regDef = WORLD_REGISTRY[selectedRegion];
  const regState = world.regions[selectedRegion];
  const seasonDef = SEASON_DEFINITIONS[world.time.season];
  const phaseDef = ROOT_MEMORY_PHASES[world.rootMemory.phase];
  const activeNpcsHere = getActiveNpcsInRegion(world, selectedRegion);

  const currentDef = WORLD_REGISTRY[world.currentRegion];
  const directPlayableGate =
    selectedRegion !== world.currentRegion && REGION_MAP_COORDS[selectedRegion].playable
      ? currentDef.transitions.find((t) => t.toRegion === selectedRegion)
      : undefined;

  const isCompactWidth = layout.width < 700;

  return (
    <div
      data-testid="world-map-modal"
      className="fixed inset-0 z-40 pointer-events-none"
    >
      <div
        role="dialog"
        aria-modal="false"
        aria-label={ru ? 'Карта Долины Silent Farm' : 'Silent Farm Valley Map'}
        data-testid="world-map-window"
        style={{
          left: `${layout.x}px`,
          top: `${layout.y}px`,
          width: `${layout.width}px`,
          height: `${layout.height}px`,
          opacity: layout.opacity,
        }}
        className="pointer-events-auto fixed overflow-hidden rounded-2xl border border-amber-300/40 bg-[#121918]/95 text-amber-100 shadow-2xl flex flex-col select-none"
      >
        {/* Top Draggable Cartographic Status Header + Opacity & Layout Controls */}
        <div
          data-testid="world-map-drag-handle"
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('button, input, label')) return;
            dragRef.current = {
              mode: 'drag',
              startX: e.clientX,
              startY: e.clientY,
              orig: layout,
            };
          }}
          className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-amber-300/20 bg-amber-950/45 cursor-move touch-none"
        >
          <div className="flex items-center gap-2 min-w-0">
            <GripHorizontal className="w-4 h-4 text-amber-300/70 shrink-0" />
            <Compass className="w-4 h-4 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-amber-200 leading-tight truncate">
                {ru ? 'Карта Долины · Silent Farm' : 'Valley Map · Silent Farm'}
              </h2>
              <p className="text-[10.5px] text-amber-200/75 truncate">
                {ru
                  ? `День ${world.time.day} · ${formatClock(world.time.minuteOfDay)} · ${seasonDef.titleRu} · ${phaseDef.titleRu}`
                  : `Day ${world.time.day} · ${formatClock(world.time.minuteOfDay)} · ${seasonDef.titleEn} · ${phaseDef.titleEn}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label
              className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/35 border border-amber-300/25 text-[10.5px] text-amber-200/90"
              title={ru ? 'Прозрачность окна карты' : 'Map window opacity'}
            >
              <span>{ru ? 'Прозр.' : 'Opacity'}</span>
              <input
                type="range"
                min={30}
                max={100}
                step={2}
                value={Math.round(layout.opacity * 100)}
                data-testid="world-map-opacity-slider"
                aria-label={ru ? 'Прозрачность карты' : 'Map opacity'}
                onChange={(e) => {
                  const pct = Number(e.target.value);
                  setLayout((prev) => clampMapLayout({ ...prev, opacity: pct / 100 }));
                }}
                className="w-16 sm:w-20 accent-amber-400 cursor-pointer"
              />
              <span data-testid="world-map-opacity-value" className="font-mono tabular-nums w-8 text-right">
                {Math.round(layout.opacity * 100)}%
              </span>
            </label>

            <button
              type="button"
              data-testid="world-map-reset-layout"
              title={ru ? 'Сбросить размер, позицию и прозрачность' : 'Reset map size, position, and opacity'}
              onClick={() => setLayout(getDefaultMapLayout())}
              className="p-1.5 rounded-lg border border-amber-300/25 bg-black/35 text-amber-200/80 hover:bg-amber-900/40"
              aria-label={ru ? 'Сбросить карту' : 'Reset map layout'}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              data-testid="world-map-close"
              onClick={onClose}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-300/30 bg-black/35 text-xs hover:bg-amber-900/40"
            >
              <X className="w-3.5 h-3.5" />
              <span>{ru ? 'Закрыть (M)' : 'Close (M)'}</span>
            </button>
          </div>
        </div>

        {/* Body: Left Interactive SVG Valley Map + Right Region Dossier */}
        <div
          className={`grid flex-1 min-h-0 overflow-y-auto ${
            isCompactWidth ? 'grid-cols-1' : 'grid-cols-[1.35fr_1fr]'
          }`}
        >
          {/* Interactive Illustrated Valley Map */}
          <div className="p-3 sm:p-4 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_center,rgba(36,54,44,0.65)_0%,rgba(12,18,18,0.92)_100%)] border-b lg:border-b-0 lg:border-r border-amber-300/15">
            <svg
              viewBox="0 0 490 420"
              preserveAspectRatio="xMidYMid meet"
              className="w-full max-w-[440px] max-h-[385px] h-auto select-none"
              role="img"
              aria-label={ru ? 'Схема восьми регионов Долины' : 'Map of the eight Valley regions'}
            >
              <rect
                x="8"
                y="8"
                width="474"
                height="404"
                rx="14"
                fill="rgba(26,35,31,0.72)"
                stroke="rgba(245,204,132,0.28)"
                strokeWidth="1.5"
              />
              <text x="454" y="34" textAnchor="middle" fill="#fcd34d" fontSize="12" fontWeight="700">
                {ru ? 'С ↑' : 'N ↑'}
              </text>

              {/* Watershed */}
              <path
                d="M 248 76 Q 210 112 204 152 T 288 212 Q 345 234 388 256"
                fill="none"
                stroke="rgba(96, 186, 214, 0.45)"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <ellipse cx="388" cy="256" rx="44" ry="26" fill="rgba(64, 152, 184, 0.28)" stroke="rgba(125,211,252,0.4)" />
              <path
                d="M 344 256 Q 294 258 242 252"
                fill="none"
                stroke="rgba(96, 186, 214, 0.4)"
                strokeWidth="3"
                strokeDasharray="4 3"
              />

              {/* Regional Road & Path Connections */}
              {MAP_EDGES.map(([a, b]) => {
                const pa = REGION_MAP_COORDS[a];
                const pb = REGION_MAP_COORDS[b];
                const bothPlayable = pa.playable && pb.playable;
                const isUnderground = a === 'R08_ROOT_GALLERY' || b === 'R08_ROOT_GALLERY';
                return (
                  <line
                    key={`${a}-${b}`}
                    x1={pa.x}
                    y1={pa.y}
                    x2={pb.x}
                    y2={pb.y}
                    stroke={
                      bothPlayable
                        ? 'rgba(251, 191, 36, 0.72)'
                        : isUnderground
                          ? 'rgba(217, 119, 6, 0.35)'
                          : 'rgba(203, 213, 225, 0.26)'
                    }
                    strokeWidth={bothPlayable ? 2.6 : 1.5}
                    strokeDasharray={isUnderground ? '3 4' : bothPlayable ? undefined : '5 4'}
                  />
                );
              })}

              {/* 8 Interactive Region Nodes */}
              {REGION_IDS.map((rId) => {
                const def = WORLD_REGISTRY[rId];
                const state = world.regions[rId];
                const pos = REGION_MAP_COORDS[rId];
                const isCurrent = world.currentRegion === rId;
                const isSelected = selectedRegion === rId;
                const shortName = ru ? def.nameRu.split(' (')[0] : def.nameEn.split(' (')[0];

                return (
                  <g
                    key={rId}
                    data-testid={`world-map-node-${rId}`}
                    onClick={() => setSelectedRegion(rId)}
                    className="cursor-pointer"
                  >
                    {isCurrent && (
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={30}
                        fill="none"
                        stroke="#fbbf24"
                        strokeWidth="2"
                        strokeDasharray="5 3"
                        opacity="0.85"
                      />
                    )}
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={22}
                      fill={isCurrent ? '#b45309' : state.visited ? '#2d5a47' : '#24453a'}
                      stroke={isSelected ? '#fde68a' : '#f59e0b'}
                      strokeWidth={isSelected ? 3 : 1.8}
                    />
                    <text
                      x={pos.x}
                      y={pos.y + 4}
                      textAnchor="middle"
                      fill="#fef3c7"
                      fontSize="11"
                      fontWeight="700"
                    >
                      R0{def.index}
                    </text>
                    <text
                      x={pos.x}
                      y={pos.y + 37}
                      textAnchor="middle"
                      fill="#fef3c7"
                      fontSize="10.5"
                      fontWeight={isCurrent || isSelected ? '700' : '500'}
                    >
                      {shortName}
                    </text>
                    {isCurrent && (
                      <text
                        x={pos.x}
                        y={pos.y - 28}
                        textAnchor="middle"
                        fill="#fde047"
                        fontSize="9.5"
                        fontWeight="700"
                      >
                        {ru ? '● ВЫ ЗДЕСЬ' : '● YOU ARE HERE'}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-[11px] text-amber-200/75">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" />
                {ru ? 'Текущий регион' : 'Current Region'}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-700 border border-amber-400 inline-block" />
                {ru ? 'Все 8 регионов Долины доступны в 3D (R01–R08)' : 'All 8 Valley 3D Regions Playable (R01–R08)'}
              </span>
            </div>
          </div>

          {/* Right Panel: Selected Region Details, Live NPCs, Collections & Transition Routes */}
          <div className="p-3.5 sm:p-4 space-y-3 bg-slate-950/60 select-text">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-wider text-amber-300/80 font-display">
                  R0{regDef.index} · {ru ? '3D открыт' : '3D Active'}
                </span>
                <span className="text-[11px] text-emerald-300/85">
                  {regState.visited
                    ? ru
                      ? `Посещений: ${regState.visitCount}`
                      : `Visits: ${regState.visitCount}`
                    : ru
                      ? 'Ещё не посещён'
                      : 'Unvisited'}
                </span>
              </div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-amber-100 mt-0.5">
                {ru ? regDef.nameRu : regDef.nameEn}
              </h3>
              <p className="text-xs text-amber-100/80 mt-1 leading-relaxed">
                {ru ? regDef.descriptionRu : regDef.descriptionEn}
              </p>
            </div>

            {directPlayableGate && onTravelTransition && (
              <div className="rounded-lg border border-amber-400/40 bg-amber-900/25 p-2.5 space-y-1.5">
                <p className="text-[11px] text-amber-200">
                  {ru
                    ? `Прямой переход открыт: ${directPlayableGate.labelRu}`
                    : `Direct route open: ${directPlayableGate.labelEn}`}
                </p>
                <button
                  type="button"
                  data-testid={`world-map-travel-${selectedRegion}`}
                  onClick={() => {
                    onTravelTransition(directPlayableGate.id);
                    onClose();
                  }}
                  className="w-full py-1.5 px-3 rounded-md bg-amber-500/85 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs transition-colors"
                >
                  {ru
                    ? `Отправиться по тропе в ${regDef.nameRu.split(' (')[0]}`
                    : `Travel along trail to ${regDef.nameEn.split(' (')[0]}`}
                </button>
              </div>
            )}

            <div className="rounded-lg border border-amber-300/15 bg-black/30 p-2.5">
              <div className="flex items-center gap-1.5 text-xs font-display text-amber-300 mb-1.5">
                <Users className="w-3.5 h-3.5" />
                <span>
                  {ru
                    ? `Жители в регионе сейчас (${activeNpcsHere.length})`
                    : `Residents currently here (${activeNpcsHere.length})`}
                </span>
              </div>
              {activeNpcsHere.length === 0 ? (
                <p className="text-[11px] text-amber-100/55">
                  {ru ? 'Сейчас персонажи на выезде по расписанию.' : 'No residents currently scheduled here.'}
                </p>
              ) : (
                <ul className="space-y-1 text-xs">
                  {activeNpcsHere.map((npc) => {
                    const def = NPC_REGISTRY[npc.npcId];
                    const rel = world.relationships[npc.npcId];
                    return (
                      <li key={npc.npcId} className="flex items-center justify-between gap-2 text-amber-100/90">
                        <span className="truncate">
                          • {ru ? def.identity.shortNameRu : def.identity.nameEn}
                        </span>
                        <span className="text-[10px] text-amber-300/75 shrink-0">
                          {ru ? `Доверие ${Math.round(rel?.trust ?? 0)}` : `Trust ${Math.round(rel?.trust ?? 0)}`}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="rounded-lg border border-amber-300/15 bg-black/30 p-2.5 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-display text-amber-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ru ? 'Коллекция и события региона' : 'Collection & Regional Events'}</span>
              </div>
              {regDef.collections.map((col) => {
                const found = regState.discoveredCollections[col.id]?.length ?? 0;
                return (
                  <div key={col.id} className="text-xs flex items-center justify-between text-amber-100/85">
                    <span>{ru ? col.titleRu : col.titleEn}</span>
                    <span className="font-mono text-amber-300">
                      {found} / {col.totalItems}
                    </span>
                  </div>
                );
              })}
              <div className="pt-1 border-t border-amber-300/10 space-y-1">
                {regDef.events.map((evtId) => {
                  const eDef = WORLD_EVENT_REGISTRY[evtId];
                  const eProg = world.storyEvents[evtId];
                  return (
                    <div key={evtId} className="text-[11px] flex items-center justify-between text-amber-100/75">
                      <span className="flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-amber-400/70 shrink-0" />
                        <span className="truncate">{ru ? eDef.titleRu : eDef.titleEn}</span>
                      </span>
                      <span className="text-[10px] uppercase tracking-wider shrink-0 ml-2 text-emerald-300/80">
                        {eProg?.status ?? 'locked'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom-Right Resize Handle */}
        <div
          data-testid="world-map-resize-handle"
          title={ru ? 'Потяните, чтобы изменить размер карты' : 'Drag to resize map'}
          onPointerDown={(e) => {
            e.stopPropagation();
            dragRef.current = {
              mode: 'resize',
              startX: e.clientX,
              startY: e.clientY,
              orig: layout,
            };
          }}
          className="absolute bottom-0 right-0 w-5 h-5 cursor-nwse-resize touch-none flex items-end justify-end p-1 text-amber-300/75 hover:text-amber-200"
        >
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M2 9 L9 2 M5 9 L9 5 M8 9 L9 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
      </div>
    </div>
  );
};
