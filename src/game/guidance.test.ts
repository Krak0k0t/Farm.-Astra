import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createStateForChapter,
  fishInPond,
  interactWithChickens,
  knitSweaterRow,
  plantPlot,
  waterPlot,
} from './gameLogic';
import {
  computeGuidancePlan,
  formatInteractionGlyph,
  getContextualPromptText,
  isTargetPointOnScreen,
} from './guidance';
import { getStrings } from './localization';

test('Day 1 guidance plan marks beds, watering can, hens, pond, neighbor, and porch knitting spot', () => {
  const s1 = createStateForChapter('ch_1', 'classic', 'Garr', [], true);
  const plan = computeGuidancePlan(s1);

  assert.equal(plan.quotaMet, false);
  assert.equal(plan.suggestedSubStepId, 'plant_bed');
  assert.deepEqual(
    plan.subSteps.map((s) => s.id),
    ['plant_bed', 'water_bed', 'feed_hens', 'fish_pond', 'talk_neighbor', 'knit_row']
  );

  const keys = new Set(plan.activeTargets.map((t) => t.key));
  assert.ok(keys.has('plot_1'));
  assert.ok(keys.has('plot_3'));
  assert.ok(keys.has('watering_can'));
  assert.ok(keys.has('coop'));
  assert.ok(keys.has('pond'));
  assert.ok(keys.has('mila'));
  assert.ok(keys.has('porch_chair'));
});

test('Planting and watering one bed updates sub-step checkmarks and moves suggestion forward', () => {
  let sim = createStateForChapter('ch_1', 'classic', 'Garr', [], true);
  sim = plantPlot(sim, 3, 'pink_bloom').next;

  const afterPlant = computeGuidancePlan(sim);
  const plantStep = afterPlant.subSteps.find((s) => s.id === 'plant_bed');
  const waterStep = afterPlant.subSteps.find((s) => s.id === 'water_bed');
  assert.equal(plantStep?.done, true);
  assert.equal(waterStep?.done, false);
  assert.equal(afterPlant.suggestedSubStepId, 'water_bed');
  assert.ok(afterPlant.activeTargets.some((t) => t.key === 'plot_3' && t.iconKind === 'droplet'));
  assert.ok(afterPlant.activeTargets.some((t) => t.key === 'watering_can'));

  sim = waterPlot(sim, 3, 0.99).next;
  const afterWater = computeGuidancePlan(sim);
  assert.equal(afterWater.subSteps.find((s) => s.id === 'water_bed')?.done, true);
  assert.equal(afterWater.suggestedSubStepId, 'feed_hens');
  assert.ok(!afterWater.activeTargets.some((t) => t.kind === 'plot' || t.kind === 'watering_can'));

  // Complete 2/4 quota -> quota targets disappear, knitting spot stays highlighted
  sim = interactWithChickens(sim, false);
  const afterQuota = computeGuidancePlan(sim);
  assert.equal(afterQuota.quotaMet, true);
  assert.equal(afterQuota.suggestedSubStepId, 'knit_row');
  assert.deepEqual(
    afterQuota.activeTargets.map((t) => t.key),
    ['porch_chair']
  );

  // Knit evening row -> no remaining active highlight targets
  sim = knitSweaterRow(sim);
  const afterKnit = computeGuidancePlan(sim);
  assert.equal(afterKnit.subSteps.find((s) => s.id === 'knit_row')?.done, true);
  assert.equal(afterKnit.activeTargets.length, 0);
});

test('hintsEnabled=false suppresses all 3D active targets while preserving pure state tracking', () => {
  let sim = createStateForChapter('ch_1', 'classic', 'Garr', [], false);
  const offPlan = computeGuidancePlan(sim);
  assert.equal(offPlan.activeTargets.length, 0);

  sim = fishInPond(sim).next;
  const afterFishOff = computeGuidancePlan(sim);
  assert.equal(afterFishOff.activeTargets.length, 0);
  assert.equal(afterFishOff.subSteps.find((s) => s.id === 'fish_pond')?.done, true);
});

test('formatInteractionGlyph and getContextualPromptText adapt cleanly to input mode and context', () => {
  assert.deepEqual(formatInteractionGlyph('KeyE', 'keyboard'), { text: 'E', isGamepad: false });
  assert.deepEqual(formatInteractionGlyph('Space', 'keyboard'), { text: 'Space', isGamepad: false });
  assert.deepEqual(formatInteractionGlyph('KeyE', 'gamepad'), { text: 'A', isGamepad: true });
  assert.equal(formatInteractionGlyph('KeyE', 'touch'), null);

  const en = getStrings('en');
  const ru = getStrings('ru');
  let sim = createStateForChapter('ch_1', 'classic');
  assert.equal(getContextualPromptText('plot', 4, sim, en, false), en.plantAction);
  assert.equal(getContextualPromptText('watering_can', undefined, sim, en, false), en.plantAction);

  sim = plantPlot(sim, 4, 'pink_bloom').next;
  assert.equal(getContextualPromptText('plot', 4, sim, en, false), en.waterAction);
  assert.equal(getContextualPromptText('watering_can', undefined, sim, en, false), en.waterAction);
  assert.equal(getContextualPromptText('coop', undefined, sim, ru, true), ru.feedChickens);
  assert.equal(getContextualPromptText('porch_chair', undefined, sim, en, false), en.knitRowBtn);
});

test('isTargetPointOnScreen respects NDC frustum and margin', () => {
  assert.equal(isTargetPointOnScreen(0, 0, 0.5), true);
  assert.equal(isTargetPointOnScreen(0.85, -0.8, 0.9), true);
  assert.equal(isTargetPointOnScreen(1.05, 0, 0.5), false);
  assert.equal(isTargetPointOnScreen(0, 0, 1.2), false);
  assert.equal(isTargetPointOnScreen(Number.NaN, 0, 0.5), false);
});

test('Expansion campaigns and Day 15+ unravel unlock surface dedicated 3D guidance targets', () => {
  let base = createStateForChapter('ch_7', 'classic', 'Garr', [], true);
  base = {
    ...base,
    day: 16,
    unravelClues: ['stone_cairn', 'cedar_dock', 'cellar'],
  };
  const wellPlan = computeGuidancePlan(base);
  assert.ok(wellPlan.activeTargets.some((t) => t.key === 'old_well' && t.kind === 'old_well'));

  const milaPlan = computeGuidancePlan({
    ...base,
    campaignMode: 'mila_prequel',
    milaTeacupsArranged: 10,
    milaMaskSeams: 1,
    milaCandlesPrepared: 1,
  });
  assert.ok(milaPlan.activeTargets.some((t) => t.key === 'mila_house'));
  assert.ok(milaPlan.activeTargets.some((t) => t.key === 'pukhlya_house'));

  const act2Plan = computeGuidancePlan({
    ...base,
    campaignMode: 'lower_apiaries',
    postOfficeLetters: ['a'],
  });
  assert.ok(act2Plan.activeTargets.some((t) => t.key === 'post_office'));

  const frostState = {
    ...base,
    day: 23,
    campaignMode: 'winter_frost' as const,
    carryingEmber: false,
    pondThawed: false,
  };
  const frostNoEmber = computeGuidancePlan(frostState);
  assert.ok(frostNoEmber.activeTargets.some((t) => t.key === 'hero_house'));

  const frostWithEmber = computeGuidancePlan({
    ...frostState,
    bedsTendedToday: true,
    fedChickensToday: true,
    fishedToday: true,
    carryingEmber: true,
    pondThawed: false,
  });
  assert.equal(
    frostWithEmber.activeTargets.filter((t) => t.key === 'pond').length,
    1
  );
});

