import { computeDread } from '../game/gameLogic';
import type { GameSimulationState } from '../game/types';
import type {
  RootMemoryPhaseId,
  RootMemoryState,
  WorldConsequenceId,
} from './types';

export interface RootMemoryPhaseSpec {
  readonly id: RootMemoryPhaseId;
  readonly index: 0 | 1 | 2 | 3;
  readonly minDrift: number;
  readonly maxDrift: number;
  readonly titleRu: string;
  readonly titleEn: string;
  readonly summaryRu: string;
  readonly enabledAnomalies: readonly string[];
}

export const ROOT_MEMORY_PHASES: Readonly<Record<RootMemoryPhaseId, RootMemoryPhaseSpec>> = {
  phase_0_sleep: {
    id: 'phase_0_sleep',
    index: 0,
    minDrift: 0.0,
    maxDrift: 0.25,
    titleRu: 'Фаза 0 — Тихое равновесие',
    titleEn: 'Phase 0 — Quiet Equilibrium',
    summaryRu: 'Идиллия котловины: богатый урожай, спокойные лисы, едва заметные детали памяти.',
    enabledAnomalies: ['warm_wax_wednesday'],
  },
  phase_1_listening: {
    id: 'phase_1_listening',
    index: 1,
    minDrift: 0.25,
    maxDrift: 0.5,
    titleRu: 'Фаза I — Подслушивание',
    titleEn: 'Phase I — Listening',
    summaryRu: 'Смещение отражений: 5 кур в окне из 7, двойные тени на плёнке, штемпель «ЗАВТРА».',
    enabledAnomalies: [
      'warm_wax_wednesday',
      'coop_reflection_mismatch',
      'tomorrow_postmark',
      'hive_letter_imprint',
    ],
  },
  phase_2_bleeding: {
    id: 'phase_2_bleeding',
    index: 2,
    minDrift: 0.5,
    maxDrift: 0.78,
    titleRu: 'Фаза II — Просачивание прошлого',
    titleEn: 'Phase II — Bleeding Past',
    summaryRu: 'Швы времени: появление Третьего дома, полуденный Глаз борозды, эхо рейса 17:00.',
    enabledAnomalies: [
      'warm_wax_wednesday',
      'coop_reflection_mismatch',
      'tomorrow_postmark',
      'hive_letter_imprint',
      'third_house_echo',
      'noon_furrow_eye',
      'highway_1700_echo',
      'iron_honey_taste',
    ],
  },
  phase_3_indistinguishable: {
    id: 'phase_3_indistinguishable',
    index: 3,
    minDrift: 0.78,
    maxDrift: 1.0,
    titleRu: 'Фаза III — Неразличимость',
    titleEn: 'Phase III — Indistinguishable Present',
    summaryRu: 'Вечный тёплый полдень: тени к дому, зацикленный вальс, размытие границы прошлого и жизни.',
    enabledAnomalies: [
      'warm_wax_wednesday',
      'coop_reflection_mismatch',
      'tomorrow_postmark',
      'hive_letter_imprint',
      'third_house_echo',
      'noon_furrow_eye',
      'highway_1700_echo',
      'iron_honey_taste',
      'shadows_toward_house',
      'waltz_loop_stutter',
      'lying_cozy_peak',
    ],
  },
};

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

export function resolveRootMemoryPhase(driftLevel: number): RootMemoryPhaseId {
  const d = clamp01(driftLevel);
  if (d >= 0.78) return 'phase_3_indistinguishable';
  if (d >= 0.5) return 'phase_2_bleeding';
  if (d >= 0.25) return 'phase_1_listening';
  return 'phase_0_sleep';
}

export function createInitialRootMemoryState(): RootMemoryState {
  return {
    driftLevel: 0.04,
    phase: 'phase_0_sleep',
    legacyDreadBaseline: 0.04,
    valleyModifier: 0,
    activeAnomalies: [...ROOT_MEMORY_PHASES.phase_0_sleep.enabledAnomalies],
    healed: false,
    severed: false,
    lastUpdatedDay: 1,
  };
}

/**
 * Computes net drift offset contributed by global Valley choices & social resolutions
 * (reconciling World Bible social arcs directly into Root Memory stability).
 */
export function computeConsequenceDriftModifier(consequences: readonly WorldConsequenceId[]): number {
  let delta = 0;
  for (let i = 0; i < consequences.length; i++) {
    switch (consequences[i]) {
      case 'belfry_rings_at_noon':
        delta -= 0.08;
        break;
      case 'letters_delivered_to_families':
        delta -= 0.09;
        break;
      case 'mila_unmasked':
        delta -= 0.07;
        break;
      case 'eleven_released':
        delta -= 0.14;
        break;
      case 'park_lights_restored':
        delta -= 0.05;
        break;
      case 'forest_pact_signed':
        delta -= 0.04;
        break;
      case 'pass_cleared':
        delta += 0.06;
        break;
      case 'shaft_4_opened':
        delta += 0.08;
        break;
      default:
        break;
    }
  }
  return Math.max(-0.45, Math.min(0.25, delta));
}

/**
 * Evaluates unified Root Memory state while strictly preserving backward compatibility
 * with existing `computeDread(legacySim)`.
 */
export function evaluateRootMemoryState(
  prev: RootMemoryState,
  options: {
    legacySim?: GameSimulationState | null;
    consequences?: readonly WorldConsequenceId[];
    manualDelta?: number;
    day?: number;
  }
): RootMemoryState {
  const consequences = options.consequences ?? [];
  const healed = prev.healed || consequences.includes('root_memory_healed') || options.legacySim?.ending === 'solstice';
  const severed = prev.severed || consequences.includes('root_memory_severed') || options.legacySim?.ending === 'unraveled';
  const day = options.day ?? options.legacySim?.day ?? prev.lastUpdatedDay;

  const legacyDreadBaseline = options.legacySim ? computeDread(options.legacySim) : prev.legacyDreadBaseline;
  const consequenceMod = computeConsequenceDriftModifier(consequences);
  const valleyModifier = Math.max(-0.5, Math.min(0.5, prev.valleyModifier + (options.manualDelta ?? 0)));

  let driftLevel: number;
  if (severed) {
    driftLevel = 0;
  } else if (healed) {
    // Peaceful symbiosis: retains warm geothermal equilibrium without bleeding past into present
    driftLevel = Math.min(0.16, clamp01(legacyDreadBaseline * 0.25));
  } else {
    driftLevel = clamp01(legacyDreadBaseline + consequenceMod + valleyModifier);
  }

  const phase = resolveRootMemoryPhase(driftLevel);
  const activeAnomalies = severed
    ? []
    : healed
      ? ['warm_wax_wednesday']
      : [...ROOT_MEMORY_PHASES[phase].enabledAnomalies];

  return {
    driftLevel,
    phase,
    legacyDreadBaseline,
    valleyModifier,
    activeAnomalies,
    healed,
    severed,
    lastUpdatedDay: day,
  };
}

/**
 * Zero-allocation runtime bridge for SilentFarmScene post-processing and audio:
 * returns legacy `computeDread` when world state has no global overrides, or the unified Root Memory drift.
 */
export function getEffectiveDreadForRenderer(
  legacySim: GameSimulationState,
  rootMemory?: RootMemoryState | null
): number {
  const base = computeDread(legacySim);
  if (!rootMemory) return base;
  if (rootMemory.severed) return 0;
  if (rootMemory.healed) return Math.min(base, 0.16);
  return clamp01(base + rootMemory.valleyModifier);
}
