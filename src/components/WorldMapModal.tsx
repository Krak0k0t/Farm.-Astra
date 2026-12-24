import React, { useState } from 'react';
import { Compass, MapPin, Sparkles, Users, X } from 'lucide-react';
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
  const regDef = WORLD_REGISTRY[selectedRegion];
  const regState = world.regions[selectedRegion];
  const seasonDef = SEASON_DEFINITIONS[world.time.season];
  const phaseDef = ROOT_MEMORY_PHASES[world.rootMemory.phase];
  const activeNpcsHere = getActiveNpcsInRegion(world, selectedRegion);

  // Check if there is a direct physical transition gate from currentRegion -> selectedRegion (for R01/R02/R03)
  const currentDef = WORLD_REGISTRY[world.currentRegion];
  const directPlayableGate =
    selectedRegion !== world.currentRegion && REGION_MAP_COORDS[selectedRegion].playable
      ? currentDef.transitions.find((t) => t.toRegion === selectedRegion)
      : undefined;

  return (
    <div
      data-testid="world-map-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ru ? 'Карта Долины Silent Farm' : 'Silent Farm Valley Map'}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[90vh] overflow-hidden rounded-2xl border border-amber-300/35 bg-[#121918]/95 text-amber-100 shadow-2xl flex flex-col"
      >
        {/* Top Cartographic Status Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-amber-300/20 bg-amber-950/35">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-amber-300" />
            <div>
              <h2 className="font-display text-lg font-bold text-amber-200 leading-tight">
                {ru ? 'Карта Долины · Silent Farm' : 'Valley Map · Silent Farm'}
              </h2>
              <p className="text-[11px] text-amber-200/75">
                {ru
                  ? `День ${world.time.day} · ${formatClock(world.time.minuteOfDay)} · ${seasonDef.titleRu} (${seasonDef.subtitleRu}) · ${phaseDef.titleRu}`
                  : `Day ${world.time.day} · ${formatClock(world.time.minuteOfDay)} · ${seasonDef.titleEn} · ${phaseDef.titleEn}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="world-map-close"
            onClick={onClose}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-300/30 bg-black/35 text-xs hover:bg-amber-900/40"
          >
            <X className="w-4 h-4" />
            <span>{ru ? 'Закрыть (M)' : 'Close (M)'}</span>
          </button>
        </div>

        {/* Body: Left Interactive SVG Valley Map + Right Region Dossier */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] flex-1 overflow-y-auto">
          {/* Interactive Illustrated Valley Map */}
          <div className="p-4 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_center,rgba(36,54,44,0.65)_0%,rgba(12,18,18,0.95)_100%)] border-b lg:border-b-0 lg:border-r border-amber-300/15">
            <svg
              viewBox="0 0 490 420"
              className="w-full max-w-[540px] h-auto select-none"
              role="img"
              aria-label={ru ? 'Схема восьми регионов Долины' : 'Map of the eight Valley regions'}
            >
              {/* Subtle parchment frame & compass rose */}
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

              {/* Watershed: Cold Source -> Svetlushka River -> Mirror Lake -> Eastern Brook -> Farm Pond */}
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
                      r={pos.playable ? 22 : 17}
                      fill={
                        isCurrent
                          ? '#b45309'
                          : pos.playable
                            ? state.visited
                              ? '#2d5a47'
                              : '#24453a'
                            : '#1e293b'
                      }
                      stroke={isSelected ? '#fde68a' : pos.playable ? '#f59e0b' : '#64748b'}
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
                      y={pos.y + (pos.playable ? 37 : 31)}
                      textAnchor="middle"
                      fill={pos.playable ? '#fef3c7' : '#cbd5e1'}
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
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-800 border border-slate-500 inline-block" />
                {ru ? 'Будущий регион Долины (R08)' : 'Upcoming Valley Region (R08)'}
              </span>
            </div>
          </div>

          {/* Right Panel: Selected Region Details, Live NPCs, Collections & Transition Routes */}
          <div className="p-4 space-y-3.5 bg-slate-950/55">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-wider text-amber-300/80 font-display">
                  R0{regDef.index} · {REGION_MAP_COORDS[selectedRegion].playable ? (ru ? '3D открыт' : '3D Active') : (ru ? 'Зарегистрирован в World Bible' : 'World Bible Region')}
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
              <h3 className="font-display text-xl font-bold text-amber-100 mt-0.5">
                {ru ? regDef.nameRu : regDef.nameEn}
              </h3>
              <p className="text-xs text-amber-100/80 mt-1 leading-relaxed">
                {ru ? regDef.descriptionRu : regDef.descriptionEn}
              </p>
            </div>

            {/* Direct physical road shortcut note / gate jump for connected R01-R03 */}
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

            {/* Live NPCs currently in this region */}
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

            {/* Regional Collections & Events */}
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
      </div>
    </div>
  );
};
