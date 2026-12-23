import test from 'node:test';
import assert from 'node:assert/strict';
import {
  arrangeMilaTeacups,
  blessPukhlyaCandle,
  buildMilaPrequelImpact,
  canCompleteWinterSolstice,
  canTriggerAct2Finale,
  canUnravelAtOldWell,
  collectUnravelClue,
  completeWinterSolstice,
  createCampaignState,
  deliverWarmthToTarget,
  EXPANSION_CAMPAIGNS,
  getCampaignArtifactReflection,
  kindleEmberAtSource,
  mendMilaMaskKintsugi,
  performOldWellUnravel,
  prepareMilaPlumJam,
  resolveAct2FinalChoice,
  saveHasCompletedCampaign,
  stepWinterWarmthDecay,
  uncoverRootGalleryVision,
} from './expansions';
import {
  advanceToNextDay,
  discoverOuterLandmarkLore,
  getActiveHudObjective,
  getDefaultSaveProgress,
  mergeSaveProgress,
} from './gameLogic';
import {
  getInteriorSceneData,
  inspectInteriorItem,
  isThirdHouseOnMinimap,
} from './interiors';

test('all four expansions exist and Third House remains off minimap', () => {
  assert.equal(EXPANSION_CAMPAIGNS.length, 3);
  assert.equal(isThirdHouseOnMinimap(), false);
});

test('Expansion 1 (Act II Lower Apiaries): Post Office archive, 7-day cycle, and Finale V choices', () => {
  let state = createCampaignState('lower_apiaries', 'classic');
  assert.equal(state.campaignMode, 'lower_apiaries');
  assert.equal(state.protagonist, 'garr');
  assert.equal(state.campaignDay, 1);

  const postScene = getInteriorSceneData(state, 'post_office', 'ru');
  assert.ok(postScene.warmthKelvin >= 2200 && postScene.warmthKelvin <= 2900);
  assert.equal(postScene.items.length, 5);

  const archiveIds = [
    'timetable_1994',
    'ro_first_skein',
    'third_house_deed',
    'eye_origin',
    'return_ticket',
  ];
  for (const id of archiveIds) {
    const res = inspectInteriorItem(state, 'post_office', id, 'en', 'collect_archive');
    state = res.next;
  }
  assert.equal(state.postOfficeLetters.length, 5);
  assert.equal(canTriggerAct2Finale(state), true);

  const chosenReturn = resolveAct2FinalChoice(state, 'return_for_mila', false);
  assert.equal(chosenReturn.ending, 'lower_apiaries');
  assert.equal(chosenReturn.act2Choice, 'return_for_mila');

  const chosenBreak = resolveAct2FinalChoice(state, 'break_loop', true);
  assert.equal(chosenBreak.ending, 'lower_apiaries');
  assert.equal(chosenBreak.act2Choice, 'break_loop');

  // Verify 7-day campaign progression caps cleanly at campaignDay 7
  let d = createCampaignState('lower_apiaries', 'classic');
  for (let i = 0; i < 6; i++) {
    d = advanceToNextDay(d).next;
  }
  assert.equal(d.campaignDay, 7);
});

test('Expansion 2 (Unraveled Thread): Day 15+ clues from landmarks & interiors unlock True Ending IV at Old Well', () => {
  let state = createCampaignState('main', 'classic');
  state.day = 16;
  assert.equal(canUnravelAtOldWell(state), false);

  state = discoverOuterLandmarkLore(state, 'stone_cairn', false).next;
  state = discoverOuterLandmarkLore(state, 'cedar_dock', false).next;
  state = inspectInteriorItem(state, 'cellar', 'cellar_shelves', 'en').next;
  assert.ok(state.unravelClues.length >= 3);
  assert.equal(canUnravelAtOldWell(state), true);

  // Explicit collectUnravelClue helper deduplicates safely
  const dup = collectUnravelClue(state, 'stone_cairn', false);
  assert.equal(dup.newlyFound, false);

  const unraveled = performOldWellUnravel(state, false);
  assert.equal(unraveled.ending, 'unraveled');
  assert.equal(unraveled.sweaterUnraveled, true);
  assert.equal(unraveled.sweaterRows, 0);
});

test('Expansion 3 (Mila Prequel): 25 teacups, 3 kintsugi seams, jam, candles & export impact to main save', () => {
  let mila = createCampaignState('mila_prequel', 'story');
  assert.equal(mila.protagonist, 'mila');
  assert.equal(mila.playerName, 'Mila');

  for (let i = 0; i < 4; i++) {
    mila = arrangeMilaTeacups(mila, true);
  }
  assert.equal(mila.milaTeacupsArranged, 25);

  for (let i = 0; i < 3; i++) {
    mila = mendMilaMaskKintsugi(mila, false);
    mila = blessPukhlyaCandle(mila, false);
  }
  mila = prepareMilaPlumJam(mila, true);
  assert.equal(mila.milaMaskSeams, 3);
  assert.equal(mila.milaCandlesPrepared, 3);
  assert.equal(mila.milaPlumJamCount, 1);

  const impact = buildMilaPrequelImpact(mila);
  assert.equal(impact.cupsCount, 25);
  assert.equal(impact.maskStyle, 'kintsugi');
  assert.equal(impact.candlesBlessed, true);

  let save = getDefaultSaveProgress();
  save = mergeSaveProgress(save, {
    completedCampaign: 'mila_prequel',
    milaPrequelImpact: impact,
  });
  assert.equal(saveHasCompletedCampaign(save, 'mila_prequel'), true);
  assert.equal(save.milaPrequelImpact?.maskStyle, 'kintsugi');

  const garrRun = createCampaignState('main', 'classic', [], true, save.milaPrequelImpact);
  assert.equal(garrRun.milaTeacupsArranged, 25);
  assert.equal(garrRun.milaMaskSeams, 3);
});

test('Expansion 4 (Winter Frost Days 22-28): Living Warmth, pond thaw, Root Gallery & Ending VI Solstice', () => {
  let frost = createCampaignState('winter_frost', 'classic');
  assert.equal(frost.day, 22);
  assert.equal(frost.pondThawed, false);

  frost = stepWinterWarmthDecay(frost, 25);
  assert.ok(frost.livingWarmth < 86);

  frost = kindleEmberAtSource(frost, 'hero_house', false);
  assert.equal(frost.carryingEmber, true);

  const thawed = deliverWarmthToTarget(frost, 'pond', true);
  assert.equal(thawed.thawedPondNow, true);
  assert.equal(thawed.next.pondThawed, true);
  frost = thawed.next;

  const rootScene = getInteriorSceneData(frost, 'root_gallery', 'en');
  assert.ok(rootScene.warmthKelvin >= 2200 && rootScene.warmthKelvin <= 2900);
  assert.equal(rootScene.items.length, 4);

  // Advance to Day 26 & uncover 3 visions -> solstice ready
  frost.day = 26;
  frost = uncoverRootGalleryVision(frost, 'root_comb', false).next;
  frost = uncoverRootGalleryVision(frost, 'seven_feathers_nest', false).next;
  frost = uncoverRootGalleryVision(frost, 'warm_seed_heart', false).next;
  assert.equal(canCompleteWinterSolstice(frost), true);

  const endingState = completeWinterSolstice(frost, false);
  assert.equal(endingState.ending, 'solstice');
  assert.ok(getActiveHudObjective(frost, false).length > 0);
});

test('unlocked base artifacts surface resonant diary reflections in Act II and Winter Frost without altering empty starts', () => {
  const act2Plain = createCampaignState('lower_apiaries', 'classic', []);
  assert.equal(act2Plain.diary.length, 1);
  assert.equal(getCampaignArtifactReflection('main', ['seventh_feather'], false), null);

  const act2WithTape = createCampaignState('lower_apiaries', 'classic', ['aunt_ro_tape', 'cellar_key']);
  assert.equal(act2WithTape.diary.length, 2);
  assert.ok(act2WithTape.diary[1].text.includes('17:00'));

  const frostWithFeather = createCampaignState('winter_frost', 'classic', ['seventh_feather']);
  assert.equal(frostWithFeather.diary.length, 2);
  assert.ok(getCampaignArtifactReflection('winter_frost', ['seventh_feather'], true)?.includes('перо'));
});

