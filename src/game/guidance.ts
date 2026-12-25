import { canUnravelAtOldWell } from './expansions';
import { getDailyQuotaSummary } from './gameLogic';
import type { UIStrings } from './localization';
import {
  DailyQuotaTaskId,
  GameSimulationState,
  InputMode,
  InteractionTargetKind,
} from './types';

export type GuidanceIconKind = 'sprout' | 'droplet' | 'grain' | 'yarn' | 'fish' | 'chat';

export interface GuidanceSubStep {
  id: 'plant_bed' | 'water_bed' | 'feed_hens' | 'fish_pond' | 'talk_neighbor' | 'knit_row';
  taskId: DailyQuotaTaskId | 'knitting';
  labelEn: string;
  labelRu: string;
  done: boolean;
  suggested: boolean;
  optionalAfterQuota: boolean;
}

export interface GuidanceTargetSpec {
  key: string;
  kind: InteractionTargetKind;
  plotId?: number;
  iconKind: GuidanceIconKind;
}

export interface GuidancePlan {
  subSteps: GuidanceSubStep[];
  suggestedSubStepId: GuidanceSubStep['id'] | null;
  activeTargets: GuidanceTargetSpec[];
  quotaMet: boolean;
}

/**
 * Computes pure task-card sub-steps and active 3D highlight targets
 * without altering any underlying quest, quota, or day progression logic.
 */
export function computeGuidancePlan(
  state: Pick<
    GameSimulationState,
    | 'day'
    | 'day12ClockMinutes'
    | 'plots'
    | 'bedsTendedToday'
    | 'fedChickensToday'
    | 'fishedToday'
    | 'talkedMilaToday'
    | 'talkedPukhlyaToday'
    | 'knittedToday'
    | 'sweaterRows'
    | 'unfinishedTasksFromYesterday'
    | 'hintsEnabled'
  > &
    Partial<
      Pick<
        GameSimulationState,
        | 'campaignMode'
        | 'campaignDay'
        | 'milaTeacupsArranged'
        | 'milaMaskSeams'
        | 'milaCandlesPrepared'
        | 'postOfficeLetters'
        | 'act2Choice'
        | 'unravelClues'
        | 'ending'
        | 'carryingEmber'
        | 'pondThawed'
        | 'rootGalleryVisions'
      >
    >,
  quota = getDailyQuotaSummary(state)
): GuidancePlan {
  const anyPlantedOrTended =
    Boolean(state.bedsTendedToday) || state.plots.some((p) => p.state !== 'empty');
  const anyWatered =
    Boolean(state.bedsTendedToday) || state.plots.some((p) => p.wateredToday);

  const subSteps: GuidanceSubStep[] = [];

  for (const task of quota.tasks) {
    if (task.id === 'beds') {
      subSteps.push(
        {
          id: 'plant_bed',
          taskId: 'beds',
          labelEn: 'Plant bed',
          labelRu: 'Посадить',
          done: anyPlantedOrTended,
          suggested: false,
          optionalAfterQuota: quota.quotaMet,
        },
        {
          id: 'water_bed',
          taskId: 'beds',
          labelEn: 'Water bed',
          labelRu: 'Полить',
          done: anyWatered,
          suggested: false,
          optionalAfterQuota: quota.quotaMet,
        }
      );
    } else if (task.id === 'hens') {
      subSteps.push({
        id: 'feed_hens',
        taskId: 'hens',
        labelEn: 'Feed hens',
        labelRu: 'Покормить кур',
        done: state.fedChickensToday,
        suggested: false,
        optionalAfterQuota: quota.quotaMet,
      });
    } else if (task.id === 'fishing') {
      subSteps.push({
        id: 'fish_pond',
        taskId: 'fishing',
        labelEn: 'Fish pond',
        labelRu: 'Порыбачить',
        done: state.fishedToday,
        suggested: false,
        optionalAfterQuota: quota.quotaMet,
      });
    } else if (task.id === 'neighbor') {
      subSteps.push({
        id: 'talk_neighbor',
        taskId: 'neighbor',
        labelEn: 'Visit neighbor',
        labelRu: 'К соседу',
        done: state.talkedMilaToday || state.talkedPukhlyaToday,
        suggested: false,
        optionalAfterQuota: quota.quotaMet,
      });
    }
  }

  const knittingDone = state.knittedToday || state.sweaterRows >= 21;
  subSteps.push({
    id: 'knit_row',
    taskId: 'knitting',
    labelEn: 'Knit row',
    labelRu: 'Связать ряд',
    done: knittingDone,
    suggested: false,
    optionalAfterQuota: false,
  });

  // Determine the single highlighted suggested sub-step
  let suggestedSubStepId: GuidanceSubStep['id'] | null = null;
  if (!quota.quotaMet) {
    const firstQuotaPending = subSteps.find(
      (s) => s.taskId !== 'knitting' && !s.done
    );
    suggestedSubStepId = firstQuotaPending?.id ?? null;
  } else if (!knittingDone) {
    suggestedSubStepId = 'knit_row';
  }

  for (const step of subSteps) {
    step.suggested = step.id === suggestedSubStepId;
  }

  // Determine active 3D highlight targets when hintsEnabled is true
  const activeTargets: GuidanceTargetSpec[] = [];
  const pushTargetUnique = (spec: GuidanceTargetSpec) => {
    if (!activeTargets.some((t) => t.key === spec.key)) {
      activeTargets.push(spec);
    }
  };

  if (state.hintsEnabled) {
    if (!quota.quotaMet) {
      // Beds & Watering Can
      if (!anyWatered) {
        const isDay12PreNoon = state.day === 12 && state.day12ClockMinutes < 720;
        const candidatePlots = state.plots.filter(
          (p) => !(isDay12PreNoon && p.id === 1)
        );
        const readyPlots = candidatePlots.filter((p) => p.state === 'ready');
        const unwateredPlots = candidatePlots.filter(
          (p) => p.state !== 'empty' && !p.wateredToday
        );

        if (readyPlots.length > 0) {
          for (const p of readyPlots.slice(0, 2)) {
            pushTargetUnique({
              key: `plot_${p.id}`,
              kind: 'plot',
              plotId: p.id,
              iconKind: 'sprout',
            });
          }
        } else if (unwateredPlots.length > 0) {
          for (const p of unwateredPlots.slice(0, 2)) {
            pushTargetUnique({
              key: `plot_${p.id}`,
              kind: 'plot',
              plotId: p.id,
              iconKind: 'droplet',
            });
          }
          pushTargetUnique({
            key: 'watering_can',
            kind: 'watering_can',
            iconKind: 'droplet',
          });
        } else {
          // Empty beds on Day 1: highlight path-side beds right in front of the player + watering can
          const preferredIds = isDay12PreNoon ? [2, 3] : [1, 3];
          const pathSideIds = preferredIds.filter((id) =>
            candidatePlots.some((p) => p.id === id)
          );
          const pickIds =
            pathSideIds.length > 0
              ? pathSideIds
              : candidatePlots.slice(0, 2).map((p) => p.id);
          for (const id of pickIds) {
            pushTargetUnique({
              key: `plot_${id}`,
              kind: 'plot',
              plotId: id,
              iconKind: 'sprout',
            });
          }
          pushTargetUnique({
            key: 'watering_can',
            kind: 'watering_can',
            iconKind: 'droplet',
          });
        }
      }

      // Hens / Feeder
      if (!state.fedChickensToday) {
        pushTargetUnique({
          key: 'coop',
          kind: 'coop',
          iconKind: 'grain',
        });
      }

      // Pond Fishing
      if (!state.fishedToday) {
        pushTargetUnique({
          key: 'pond',
          kind: 'pond',
          iconKind: 'fish',
        });
      }

      // Neighbor visit
      if (!state.talkedMilaToday && !state.talkedPukhlyaToday) {
        pushTargetUnique({
          key: 'mila',
          kind: 'mila',
          iconKind: 'chat',
        });
      }
    }

    // Knitting spot on porch is outside quota and stays marked until knitted
    if (!knittingDone) {
      pushTargetUnique({
        key: 'porch_chair',
        kind: 'porch_chair',
        iconKind: 'yarn',
      });
    }

    // Story expansion & Day 15+ Unravel targets
    const campaign = state.campaignMode ?? 'main';
    if (campaign === 'mila_prequel') {
      if ((state.milaTeacupsArranged ?? 0) < 25 || (state.milaMaskSeams ?? 0) < 3) {
        pushTargetUnique({
          key: 'mila_house',
          kind: 'mila_house',
          iconKind: 'yarn',
        });
      }
      if ((state.milaCandlesPrepared ?? 0) < 3) {
        pushTargetUnique({
          key: 'pukhlya_house',
          kind: 'pukhlya_house',
          iconKind: 'sprout',
        });
      }
    } else if (campaign === 'lower_apiaries') {
      if ((state.postOfficeLetters?.length ?? 0) < 5) {
        pushTargetUnique({
          key: 'post_office',
          kind: 'post_office',
          iconKind: 'chat',
        });
      } else if (!state.act2Choice && (state.campaignDay ?? 1) >= 7) {
        pushTargetUnique({
          key: 'post_office',
          kind: 'post_office',
          iconKind: 'chat',
        });
        pushTargetUnique({
          key: 'bus_stop',
          kind: 'bus_stop',
          iconKind: 'yarn',
        });
      }
    } else if (campaign === 'winter_frost' || state.day >= 22) {
      if (!state.carryingEmber) {
        pushTargetUnique({
          key: 'hero_house',
          kind: 'hero_house',
          iconKind: 'sprout',
        });
      } else if (!state.pondThawed) {
        pushTargetUnique({
          key: 'pond',
          kind: 'pond',
          iconKind: 'droplet',
        });
      } else if ((state.rootGalleryVisions?.length ?? 0) < 3) {
        pushTargetUnique({
          key: 'pond',
          kind: 'pond',
          iconKind: 'sprout',
        });
      }
    } else if (canUnravelAtOldWell(state as GameSimulationState)) {
      pushTargetUnique({
        key: 'old_well',
        kind: 'old_well',
        iconKind: 'yarn',
      });
    } else if (campaign === 'main' && state.day >= 15 && !state.ending && quota.quotaMet) {
      const clues = state.unravelClues ?? [];
      if (!clues.includes('stone_cairn')) {
        pushTargetUnique({
          key: 'stone_cairn',
          kind: 'stone_cairn',
          iconKind: 'yarn',
        });
      } else if (!clues.includes('cedar_dock')) {
        pushTargetUnique({
          key: 'cedar_dock',
          kind: 'cedar_dock',
          iconKind: 'yarn',
        });
      }
    }
  }

  return {
    subSteps,
    suggestedSubStepId,
    activeTargets,
    quotaMet: quota.quotaMet,
  };
}

/**
 * Formats a KeyBinding code or active input mode into a concise button glyph label.
 */
export function formatInteractionGlyph(
  interactBinding: string,
  inputMode: InputMode
): { text: string; isGamepad: boolean } | null {
  if (inputMode === 'touch') return null;
  if (inputMode === 'gamepad') {
    return { text: 'A', isGamepad: true };
  }
  if (interactBinding.startsWith('Key')) {
    return { text: interactBinding.slice(3).toUpperCase(), isGamepad: false };
  }
  if (interactBinding.startsWith('Digit')) {
    return { text: interactBinding.slice(5), isGamepad: false };
  }
  if (interactBinding === 'Space') {
    return { text: 'Space', isGamepad: false };
  }
  if (interactBinding === 'Enter') {
    return { text: 'Enter', isGamepad: false };
  }
  if (interactBinding === 'MouseRight') {
    return { text: 'RMB', isGamepad: false };
  }
  return { text: interactBinding, isGamepad: false };
}

/**
 * Returns a gentle, concise action verb for the floating interaction prompt near 3D objects.
 */
export function getContextualPromptText(
  kind: InteractionTargetKind,
  plotId: number | undefined,
  state: Pick<
    GameSimulationState,
    'day' | 'plots' | 'fedChickensToday' | 'fishedToday' | 'knittedToday' | 'sweaterRows'
  > &
    Partial<
      Pick<
        GameSimulationState,
        'campaignMode' | 'unravelClues' | 'ending' | 'carryingEmber' | 'pondThawed'
      >
    >,
  strings: UIStrings,
  ru: boolean
): string {
  if (kind === 'plot' && typeof plotId === 'number') {
    const plot = state.plots.find((p) => p.id === plotId);
    if (!plot || plot.state === 'empty') return strings.plantAction;
    if (plot.state === 'ready') return strings.harvestAction;
    if (!plot.wateredToday) return strings.waterAction;
    return strings.chorePlotsLabel;
  }
  if (kind === 'watering_can') {
    const hasWaterable = state.plots.some(
      (p) => p.state !== 'empty' && !p.wateredToday
    );
    if (hasWaterable) return strings.waterAction;
    const hasEmpty = state.plots.some((p) => p.state === 'empty');
    if (hasEmpty) return strings.plantAction;
    return strings.waterAction;
  }
  if (kind === 'coop') {
    return !state.fedChickensToday
      ? strings.feedChickens
      : ru
        ? 'Осмотреть курятник'
        : 'Inspect Coop';
  }
  if (kind === 'porch_chair') {
    return !state.knittedToday && state.sweaterRows < 21
      ? strings.knitRowBtn
      : strings.knitEvening;
  }
  if (kind === 'hearth_table') {
    return ru ? 'Стол очага и самовар' : 'Hearth & Tea Table';
  }
  if (kind === 'pond') {
    if (state.campaignMode === 'winter_frost' || state.day >= 22) {
      if (state.pondThawed) return strings.rootGalleryLabel;
      if (state.carryingEmber) return ru ? 'Растопить лёд' : 'Thaw Pond Ice';
      return ru ? 'Замёрзший пруд' : 'Frozen Pond';
    }
    return !state.fishedToday ? strings.fishAction : strings.chorePondLabel;
  }
  if (kind === 'mila') {
    return ru ? `Поговорить: ${strings.talkMila}` : `Talk to ${strings.talkMila}`;
  }
  if (kind === 'pukhlya') {
    return ru
      ? `Поговорить: ${strings.talkPukhlya}`
      : `Talk to ${strings.talkPukhlya}`;
  }
  if (kind === 'mailbox') return strings.readMail;
  if (kind === 'cellar') return strings.visitCellar;
  if (kind === 'greenhouse') return strings.visitGreenhouse;
  if (kind === 'bus_stop') {
    return state.campaignMode === 'lower_apiaries' ? strings.postOfficeLabel : strings.leaveBusStop;
  }
  if (kind === 'post_office') return strings.postOfficeLabel;
  if (kind === 'root_gallery') return strings.rootGalleryLabel;
  if (
    kind === 'hero_house' ||
    kind === 'mila_house' ||
    kind === 'pukhlya_house' ||
    kind === 'barn' ||
    kind === 'third_house'
  ) {
    return ru ? 'Войти' : 'Enter';
  }
  if (kind === 'apiary_rack') return ru ? 'Осмотреть соты' : 'Inspect Comb';
  if (kind === 'windmill') return ru ? 'Мельница' : 'Windmill';
  if (kind === 'old_well') {
    if (canUnravelAtOldWell(state as GameSimulationState)) {
      return ru ? 'Распустить у колодца' : 'Unravel at Well';
    }
    return ru ? 'Колодец' : 'Old Well';
  }
  if (kind === 'brook_bridge') return ru ? 'Мостик' : 'Brook Bridge';
  if (kind === 'stone_cairn') return ru ? 'Каирн' : 'Stone Cairn';
  if (kind === 'cedar_dock') return ru ? 'Кедровый причал' : 'Cedar Dock';
  if (kind === 'watch_ridge') return ru ? 'Смотровой холм' : 'Watch Ridge';
  return strings.interactAction;
}

/**
 * Pure NDC camera frustum visibility test used to show/hide direction fireflies/path.
 */
export function isTargetPointOnScreen(
  ndcX: number,
  ndcY: number,
  ndcZ: number,
  margin = 0.9
): boolean {
  if (!Number.isFinite(ndcX) || !Number.isFinite(ndcY) || !Number.isFinite(ndcZ)) {
    return false;
  }
  return (
    ndcZ >= -1 &&
    ndcZ <= 1 &&
    Math.abs(ndcX) <= margin &&
    Math.abs(ndcY) <= margin
  );
}
