import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_ARTIFACT_IDS,
  advanceToNextDay,
  clearActiveRunState,
  computeCursorMoveDirection,
  computeDread,
  computeDisplayedCozy,
  computeFarmHarmony,
  computeMilestoneChoreography,
  computeRadialMenuOffset,
  computeShadowConfig,
  createShuffledTrackOrder,
  createStateForChapter,
  detectIsMobileViewport,
  fishInPond,
  getActiveHudObjective,
  getArtifactLoreEntry,
  getDayLoreEcho,
  getCarouselNextIndex,
  getCarouselPrevIndex,
  pickRandomTrackIndex,
  getDailyChoreSummary,
  getDailyQuotaSummary,
  getDefaultSaveProgress,
  getEveningEchoLine,
  getMeadowOmens,
  harvestPlot,
  interactWithChickens,
  knitSweaterRow,
  loadActiveRunState,
  mergeSaveProgress,
  normalizeWorldToMinimap,
  openDiary,
  paginateItems,
  plantPlot,
  resolveDay12EyeChoice,
  resolveDay14PondBlink,
  resolveDay20EyeChoice,
  resolveDay8SleepChoice,
  resolveEnding,
  resolveRadialSectorIndex,
  saveActiveRunState,
  visitMila,
  waterPlot,
} from './gameLogic';
import { buildApiaryInspectionDialogue, buildDialogueForSpeaker, selectNeighborHint } from './chapters';
import { SILENT_FARM_TRACKS } from '../audio/AudioEngine';

test('dread increases across days and harvests', () => {
  const s1 = createStateForChapter('ch_1', 'classic');
  const s7 = createStateForChapter('ch_7', 'classic');
  assert.ok(computeDread(s7) > computeDread(s1));
  assert.ok(computeDread(s1) < 0.15);
  assert.ok(computeDread(s7) > 0.6);
});

test('shadow formula matches scenario spec (20 + dread^2 * 130, 2x tree multiplier, & player turn after 0.55)', () => {
  const low = computeShadowConfig(0);
  assert.equal(low.shadowLength, 20);
  assert.equal(low.turnsTowardPlayer, false);
  assert.equal(low.treeShadowMultiplier, 1);
  assert.equal(low.glowEyesEnabled, false);

  const threshold = computeShadowConfig(0.55);
  assert.equal(threshold.turnsTowardPlayer, false);
  assert.equal(threshold.treeShadowMultiplier, 1);

  const mid = computeShadowConfig(0.6);
  assert.ok(Math.abs(mid.shadowLength - (20 + 0.36 * 130)) < 0.001);
  assert.equal(mid.turnsTowardPlayer, true);
  assert.equal(mid.glowEyesEnabled, true);

  const high = computeShadowConfig(1.0);
  assert.equal(high.shadowLength, 150);
  assert.equal(high.treeShadowMultiplier, 2);
  assert.equal(high.playerTurnFactor, 0.85);
  assert.ok(high.pupilShrink > 0);
});

test('lying cozy meter never drops below 42 and rises to 98 when Day 7+ hens whisper player name', () => {
  const s = createStateForChapter('ch_1', 'dread');
  s.cozyMeter = 0;
  assert.equal(computeDisplayedCozy(s), 42);

  const s7 = createStateForChapter('ch_3', 'dread'); // day 7, cozyMeter 74
  const fed7 = interactWithChickens(s7, false);
  assert.equal(fed7.fedChickensToday, true);
  assert.equal(computeDisplayedCozy(fed7), 98);
});

test('farm loop: 2 free actions then spends cozy meter, soil eye appears day 3+', () => {
  let state = createStateForChapter('ch_1', 'classic');
  const initialCozy = state.cozyMeter;

  // Action 1 (free): plant plot 0
  const p1 = plantPlot(state, 0, 'pink_bloom');
  assert.equal(p1.ok, true);
  state = p1.next;
  assert.equal(state.freeActionsLeft, 1);
  assert.equal(state.cozyMeter, initialCozy);

  // Action 2 (free): water plot 0 on day 1 (no soil eye)
  const w1 = waterPlot(state, 0, 0.01);
  assert.equal(w1.ok, true);
  assert.equal(w1.soilEyeAppeared, false);
  state = w1.next;
  assert.equal(state.freeActionsLeft, 0);

  // Action 3 (costs cozy): harvest plot 0
  const h1 = harvestPlot(state, 0);
  assert.equal(h1.ok, true);
  state = h1.next;
  assert.equal(state.totalHarvested, 1);

  // On Day 3, low random roll triggers soil eye
  state.day = 3;
  const p2 = plantPlot(state, 1, 'pink_bloom');
  state = p2.next;
  const w2 = waterPlot(state, 1, 0.1);
  assert.equal(w2.soilEyeAppeared, true);
});

test('Day 10 tooth, Day 12 Wave choice, Day 14 pond blink, and 3 endings resolve properly', () => {
  // Secret Ending C: Seventh
  let sC = createStateForChapter('ch_5', 'classic');
  sC.day = 14;
  sC.scaredChickens = false;
  sC = resolveDay14PondBlink(sC, true);
  sC.sweaterRows = 20;
  assert.equal(resolveEnding(sC), 'seventh');

  // Ending B: Sweater (Warmth > Purity, missed secret condition)
  let sB = createStateForChapter('ch_4', 'classic');
  sB = interactWithChickens(sB, false);
  sB = resolveDay12EyeChoice(sB, true);
  sB.blinkedPondDay14 = false;
  assert.equal(resolveEnding(sB), 'sweater');

  // Ending A: Harvest (Purity >= Warmth)
  let sA = createStateForChapter('ch_4', 'classic');
  sA.warmth = 0;
  sA = resolveDay12EyeChoice(sA, false);
  sA.blinkedPondDay14 = false;
  assert.equal(resolveEnding(sA), 'harvest');

  // Day 10 Giant Tooth
  let s10 = createStateForChapter('ch_4', 'classic');
  s10.day = 10;
  const catch10 = fishInPond(s10);
  assert.equal(catch10.catchKind, 'giant_tooth');
  assert.ok(catch10.next.unlockedArtifacts.includes('giant_tooth'));
});

test('knitting 21 rows & advancing chapters preserves non-destructive save progress', () => {
  let state = createStateForChapter('ch_1', 'classic');
  state.day = 3;
  state = knitSweaterRow(state);
  assert.equal(state.sweaterRows, 1);

  const adv = advanceToNextDay(state);
  assert.equal(adv.next.day, 4);
  assert.equal(adv.chapterCompleted, 'ch_1');
  assert.equal(adv.nextChapterUnlocked, 'ch_2');

  let save = getDefaultSaveProgress();
  save = mergeSaveProgress(save, {
    completed: adv.chapterCompleted,
    unlocked: adv.nextChapterUnlocked,
    artifacts: adv.next.unlockedArtifacts,
  });
  assert.ok(save.unlockedChapters.includes('ch_2'));
  assert.ok(save.completedChapters.includes('ch_1'));
  assert.ok(save.artifacts.includes('pink_seedling'));

  // Replaying ch_1 later does NOT revoke ch_2
  const replay = mergeSaveProgress(save, { unlocked: 'ch_1' });
  assert.ok(replay.unlockedChapters.includes('ch_2'));
});

test('Day 12 Director Cut: pre-noon large bed lock, noon unlock, Wave vs Step Back dread & diary casing', () => {
  let d12 = createStateForChapter('ch_4', 'classic');
  d12.day = 12;
  d12.day12ClockMinutes = 540; // 09:00
  d12.plots[1] = { id: 1, state: 'planted', crop: 'root_eye', growthDays: 0, wateredToday: false, eyePeekedToday: false };
  d12.plots[0] = { id: 0, state: 'planted', crop: 'pink_bloom', growthDays: 0, wateredToday: false, eyePeekedToday: false };

  // Large bed (id 1) is blocked before 12:00 Noon
  const preNoon = waterPlot(d12, 1, 0.99);
  assert.equal(preNoon.ok, false);
  assert.equal(preNoon.blockedBeforeNoon, true);

  // Reach Noon via chores / clock
  d12.day12ClockMinutes = 720;
  const noonWater = waterPlot(d12, 1, 0.99);
  assert.equal(noonWater.ok, true);
  assert.equal(noonWater.startedDay12Eye, true);
  assert.equal(noonWater.next.day12EyeActive, true);
  assert.ok(computeDread(noonWater.next) >= 0.55);

  // Wave branch adds Warmth & capitalized "Warmth." diary entry
  const waved = resolveDay12EyeChoice(noonWater.next, true);
  assert.equal(waved.day12EyeActive, false);
  assert.ok(waved.diary.some((e) => e.text === 'Warmth.'));

  // Step Back branch adds Purity, +4% dread shift, & lowercase "warmth." diary entry
  const stepped = resolveDay12EyeChoice(noonWater.next, false, false);
  assert.ok(computeDread(stepped) > computeDread(waved));
  assert.ok(stepped.diary.some((e) => e.text === 'warmth.'));

  // Row 11 evening knitting records roof creak note
  const knitted = knitSweaterRow(waved);
  assert.ok(knitted.diary.some((e) => e.text.includes('Row 11')));
});

test('Day 8 sleep choice, Day 20 Hug vs Step Back, and Appendix P4 3-day diary neglect typo', () => {
  let state = createStateForChapter('ch_3', 'classic'); // starts Day 7
  state.day = 8;

  // Day 8 choice: [T] nod vs [P] ignore
  const nodded = resolveDay8SleepChoice(state, true);
  assert.equal(nodded.warmth, state.warmth + 1);
  const ignored = resolveDay8SleepChoice(state, false);
  assert.equal(ignored.purity, state.purity + 1);

  // Advance 3 days without opening diary -> triggers permanent "днёвник" typo once
  let s1 = state;
  for (let i = 0; i < 3; i++) {
    s1 = advanceToNextDay(s1).next;
  }
  assert.equal(s1.daysSinceDiaryOpened, 3);
  const opened1 = openDiary(s1);
  assert.equal(opened1.diaryTypoTriggered, true);
  assert.equal(opened1.daysSinceDiaryOpened, 0);
  assert.ok(opened1.diary.some((e) => e.text.includes('днёвник')));

  // Day 20 Hug vs Step Back
  let d20 = createStateForChapter('ch_7', 'classic');
  d20.day = 20;
  const hugged = resolveDay20EyeChoice(d20, true);
  assert.equal(hugged.day20EyeChoice, 'hug');
  assert.equal(hugged.warmth, d20.warmth + 2);
  assert.ok(hugged.diary.some((e) => e.text === 'warm. all warm.'));

  const stepped = resolveDay20EyeChoice(d20, false);
  assert.equal(stepped.day20EyeChoice, 'step_back');
  assert.equal(stepped.purity, d20.purity + 2);
});

test('RMB+LMB cursor steering computes unit direction outside deadzone and stops inside deadzone', () => {
  const activeDir = computeCursorMoveDirection(0, 2, 3, 6);
  assert.equal(activeDir.active, true);
  assert.ok(Math.abs(activeDir.x - 0.6) < 0.001);
  assert.ok(Math.abs(activeDir.z - 0.8) < 0.001);
  assert.ok(Math.abs(Math.hypot(activeDir.x, activeDir.z) - 1) < 0.0001);

  const insideDeadzone = computeCursorMoveDirection(1.0, 2.0, 1.12, 2.1, 0.28);
  assert.equal(insideDeadzone.active, false);
  assert.equal(insideDeadzone.x, 0);
  assert.equal(insideDeadzone.z, 0);
});

test('GitHub OGG tracklist, carousel wrap-around, radial offsets, and mobile viewport detection', () => {
  assert.equal(SILENT_FARM_TRACKS.length, 6);
  for (const track of SILENT_FARM_TRACKS) {
    assert.ok(track.url.startsWith('./audio/') && track.url.endsWith('.ogg'));
    assert.ok(track.titleRu.length > 4 && track.titleEn.length > 4);
    assert.ok(track.moodRu.length > 4 && track.moodEn.length > 4);
  }

  assert.equal(getCarouselNextIndex(0, 6), 1);
  assert.equal(getCarouselNextIndex(5, 6), 0);
  assert.equal(getCarouselPrevIndex(0, 6), 5);
  assert.equal(getCarouselPrevIndex(3, 6), 2);

  const firstOffset = computeRadialMenuOffset(0, 8, 124, -176, -86);
  const lastOffset = computeRadialMenuOffset(7, 8, 124, -176, -86);
  assert.ok(Number.isFinite(firstOffset.x) && Number.isFinite(firstOffset.y));
  assert.ok(Math.abs(Math.hypot(firstOffset.x, firstOffset.y) - 124) < 0.5);
  assert.notEqual(Math.round(firstOffset.x), Math.round(lastOffset.x));

  assert.equal(detectIsMobileViewport(1440, false, 0), false);
  assert.equal(detectIsMobileViewport(390, false, 0), true);
  assert.equal(detectIsMobileViewport(1280, false, 5), true);
  assert.equal(detectIsMobileViewport(1280, true, 0), true);
});

test('Radial sector resolver & minimap coordinate normalizer map cleanly', () => {
  assert.equal(resolveRadialSectorIndex(4, -5), -1); // inside deadzone
  assert.equal(resolveRadialSectorIndex(0, -45), 0); // Top
  assert.equal(resolveRadialSectorIndex(45, 0), 1);  // Right
  assert.equal(resolveRadialSectorIndex(0, 45), 2);  // Bottom
  assert.equal(resolveRadialSectorIndex(-45, 0), 3); // Left

  const center = normalizeWorldToMinimap(0, 0, 15);
  assert.deepEqual(center, { nx: 0, nz: 0 });
  const clamped = normalizeWorldToMinimap(40, -40, 15);
  assert.equal(clamped.nx, 0.92);
  assert.equal(clamped.nz, -0.92);
});

import {
  enterInteriorState,
  getBusStopDetails,
  getGreenhouseNightMessage,
  getInteriorArithmetic,
  getInteriorSceneData,
  getMailboxDetails,
  inspectInteriorItem,
  isGreenhouseNightLocked,
  isInteriorExitOpen,
  isThirdHouseOnMinimap,
  isThirdHouseVisible,
  sendLetterToRo,
} from './interiors';

test('Universal interior rules: warm 2200K-2900K light, 3rd-visit quiet rule, and exit open except Ending B Cellar', () => {
  let state = createStateForChapter('ch_5', 'classic');
  state.day = 16;

  // All interiors strictly warm 2200K..2900K
  for (const id of [
    'hero_house',
    'mila_house',
    'pukhlya_house',
    'cellar',
    'greenhouse',
    'coop_interior',
    'barn',
    'third_house',
  ] as const) {
    const data = getInteriorSceneData(state, id, 'en');
    assert.ok(data.warmthKelvin >= 2200 && data.warmthKelvin <= 2900, `${id} kelvin out of warm range`);
    assert.equal(isInteriorExitOpen(state, id), true);
  }

  // Rule #2: Every 3rd visit inside any interior is calm/quiet
  state = enterInteriorState(state, 'hero_house', 'en');
  assert.equal(getInteriorSceneData(state, 'hero_house', 'en').isThirdVisitQuiet, false);
  state = enterInteriorState(state, 'hero_house', 'en');
  assert.equal(getInteriorSceneData(state, 'hero_house', 'en').isThirdVisitQuiet, false);
  state = enterInteriorState(state, 'hero_house', 'en'); // 3rd visit
  assert.equal(state.interiorVisits.hero_house, 3);
  assert.equal(getInteriorSceneData(state, 'hero_house', 'en').isThirdVisitQuiet, true);

  // Rule #3: Ending B locks ONLY the Cellar
  const endingBSim = { ...state, day: 21, ending: 'sweater' as const };
  assert.equal(isInteriorExitOpen(endingBSim, 'cellar'), false);
  assert.equal(isInteriorExitOpen(endingBSim, 'hero_house'), true);
  assert.equal(isInteriorExitOpen(endingBSim, 'mila_house'), true);
});

test('Arithmetic counters match spec across Days 1-21 (cups, eggs, socks, nails, slippers, hens, bees)', () => {
  const s6e = { day: 6, phase: 'evening' as const };
  assert.equal(getInteriorArithmetic(s6e).windowHensReflected, 7);
  assert.equal(getInteriorArithmetic({ day: 6, phase: 'morning' }).windowHensReflected, 5);
  assert.equal(getInteriorArithmetic({ day: 7, phase: 'morning' }).coopWallScratches, 21);

  const s8 = getInteriorArithmetic({ day: 8, phase: 'morning' });
  assert.equal(s8.hiveLetter, 'Г');
  assert.equal(getInteriorArithmetic({ day: 9, phase: 'morning' }).hiveLetter, 'А');
  assert.equal(getInteriorArithmetic({ day: 10, phase: 'morning' }).hiveLetter, 'Р');
  assert.equal(getInteriorArithmetic({ day: 12, phase: 'morning' }).hiveLetter, 'Г А Р Р');
  assert.equal(getInteriorArithmetic({ day: 16, phase: 'morning' }).hiveLetter, 'Г…');

  const s19 = getInteriorArithmetic({ day: 19, phase: 'morning' });
  assert.equal(s19.socksPairsCount, 21);
  assert.equal(s19.bigNailsCount, 33);
  assert.equal(s19.slippersCount, 19);
  assert.equal(s19.teacupsCount, 24);
  assert.equal(s19.eggsMarkedCount, 19);

  const s20 = getInteriorArithmetic({ day: 20, phase: 'morning' });
  assert.equal(s20.teacupsCount, 25);
  assert.equal(s20.eggsMarkedCount, 20);
  assert.equal(getInteriorArithmetic({ day: 21, phase: 'morning' }).eggsMarkedCount, 21);
});

test('Third House appears Day 15+, never on minimap, and vanishes cleanly in Ending B', () => {
  assert.equal(isThirdHouseOnMinimap(), false);
  assert.equal(isThirdHouseVisible({ day: 14, ending: null }), false);
  assert.equal(isThirdHouseVisible({ day: 15, ending: null }), true);
  assert.equal(isThirdHouseVisible({ day: 21, ending: 'harvest' }), true);
  assert.equal(isThirdHouseVisible({ day: 21, ending: 'seventh' }), true);
  assert.equal(isThirdHouseVisible({ day: 21, ending: 'sweater' }), false);

  const mila20 = getInteriorSceneData(createStateForChapter('ch_8', 'classic'), 'mila_house', 'en');
  assert.equal(mila20.hostAlwaysSmiling, true);
});

test('Mailbox tomorrow stamp, self-letter D20, Send Letter to Ro next-morning reply, and Greenhouse night lock', () => {
  let sim = createStateForChapter('ch_4', 'classic'); // Day 10
  sim.day = 13;
  const mb13 = getMailboxDetails(sim, 'ru');
  assert.equal(mb13.isTomorrowStamp, true);
  assert.equal(mb13.canSendLetterToRo, true);

  sim = sendLetterToRo(sim, 'ru');
  assert.equal(sim.roLetterSentToday, true);
  assert.equal(sim.roLetterReplyPending, true);

  const nextDay = advanceToNextDay(sim).next;
  assert.equal(nextDay.day, 14);
  assert.equal(nextDay.roReplyReceivedDay, 14);
  const mb14 = getMailboxDetails(nextDay, 'ru');
  assert.ok(mb14.roReplyToday && mb14.roReplyToday.includes('милый'));

  const d20 = { ...nextDay, day: 20 };
  const mb20 = getMailboxDetails(d20, 'en');
  assert.ok(mb20.selfLetterDay20 && mb20.selfLetterDay20.includes('do not leave before sunset'));

  assert.equal(isGreenhouseNightLocked({ day: 3, phase: 'evening', visitedLateAtNight: false }, 23), true);
  assert.ok(getGreenhouseNightMessage({ day: 16 }, 'en').includes('after me'));

  const bs = getBusStopDetails('en');
  assert.deepEqual(bs.scheduleTimes, ['08:00', '12:00', '17:00']);

  // Pantry inspection on Day 19 writes unique diary entry & armchair Day 10 ejects
  const inspectPantry = inspectInteriorItem({ ...d20, day: 19 }, 'hero_house', 'pantry_door', 'ru');
  assert.ok(inspectPantry.next.diary.some((d) => d.text.includes('прибрано')));
  const ejectArmchair = inspectInteriorItem({ ...d20, day: 10 }, 'hero_house', 'armchair', 'en', 'sit_chair');
  assert.equal(ejectArmchair.fxTag, 'armchair_eject');
});

test('Active run persistence saves, restores mid-run progress safely, and clears cleanly', () => {
  const memStore = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => memStore.get(k) ?? null,
    setItem: (k: string, v: string) => {
      memStore.set(k, v);
    },
    removeItem: (k: string) => {
      memStore.delete(k);
    },
  };

  let sim = createStateForChapter('ch_4', 'classic', 'Garr', [], false);
  sim.day = 14;
  sim.sweaterRows = 13;
  sim = enterInteriorState(sim, 'pukhlya_house', 'en');
  saveActiveRunState(sim, mockStorage);

  const restored = loadActiveRunState(mockStorage);
  assert.ok(restored !== null);
  assert.equal(restored.day, 14);
  assert.equal(restored.sweaterRows, 13);
  assert.equal(restored.hintsEnabled, false);
  assert.equal(restored.interiorVisits.pukhlya_house, 1);
  assert.equal(restored.plots.length, 6);

  clearActiveRunState(mockStorage);
  assert.equal(loadActiveRunState(mockStorage), null);
});

test('Milestone choreographies activate accurately for Day 1, Day 6, Day 14, and Day 20', () => {
  const d1Morning = createStateForChapter('ch_1', 'classic');
  assert.equal(computeMilestoneChoreography(d1Morning).isDay1Arrival, true);
  assert.equal(computeMilestoneChoreography(d1Morning).isDay6ChickenRing, false);

  const d6Morning = { ...d1Morning, day: 6, phase: 'morning' as const };
  assert.equal(computeMilestoneChoreography(d6Morning).isDay6ChickenRing, false);
  const d6Evening = { ...d1Morning, day: 6, phase: 'evening' as const };
  assert.equal(computeMilestoneChoreography(d6Evening).isDay6ChickenRing, true);

  const d14 = { ...d1Morning, day: 14, phase: 'morning' as const, eventResolvedToday: false };
  assert.equal(computeMilestoneChoreography(d14).isDay14PondEyeVisible, true);

  const d20Before = {
    ...d1Morning,
    day: 20,
    phase: 'morning' as const,
    eventResolvedToday: false,
    day20EyeChoice: null,
  };
  const m20 = computeMilestoneChoreography(d20Before);
  assert.equal(m20.isDay20EarlyMilaAtGate, true);
  assert.equal(m20.isDay20PlotEyePulsing, true);

  const d20After = { ...d20Before, eventResolvedToday: true, day20EyeChoice: 'hug' as const };
  assert.equal(computeMilestoneChoreography(d20After).isDay20EarlyMilaAtGate, false);
  assert.equal(computeMilestoneChoreography(d20After).isDay20PlotEyePulsing, false);
});

test('paginateItems clamps page boundaries and slices items deterministically for modal Next/Back flow', () => {
  const items = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7'];
  const p0 = paginateItems(items, 0, 3);
  assert.deepEqual(p0.items, ['L1', 'L2', 'L3']);
  assert.equal(p0.page, 0);
  assert.equal(p0.totalPages, 3);
  assert.equal(p0.hasPrev, false);
  assert.equal(p0.hasNext, true);

  const p2 = paginateItems(items, 99, 3);
  assert.deepEqual(p2.items, ['L7']);
  assert.equal(p2.page, 2);
  assert.equal(p2.hasPrev, true);
  assert.equal(p2.hasNext, false);

  const empty = paginateItems([], 0, 3);
  assert.equal(empty.totalPages, 1);
  assert.equal(empty.hasNext, false);
});

test('getDailyChoreSummary tracks plots tended, hens, pond, knitting, and core completion', () => {
  let sim = createStateForChapter('ch_1', 'classic');
  sim = plantPlot(sim, 0, 'pink_bloom').next;
  sim = waterPlot(sim, 0, 0.9).next;
  const sPartial = getDailyChoreSummary(sim);
  assert.equal(sPartial.wateredOrReadyPlots, 1);
  assert.equal(sPartial.totalPlantedPlots, 1);
  assert.equal(sPartial.allCoreChoresDone, false);

  sim = interactWithChickens(sim, false);
  sim = fishInPond(sim).next;
  sim = knitSweaterRow(sim);
  const sDone = getDailyChoreSummary(sim);
  assert.equal(sDone.fedChickens, true);
  assert.equal(sDone.fishedPond, true);
  assert.equal(sDone.knittedToday, true);
  assert.equal(sDone.allCoreChoresDone, true);
});

test('getMeadowOmens returns contextual quest and lore whispers without regressions', () => {
  const day6 = createStateForChapter('ch_2', 'classic');
  day6.day = 6;
  day6.fedChickensToday = false;
  assert.equal(getMeadowOmens(day6).category, 'coop');
  assert.ok(getMeadowOmens(day6).textEn.toLowerCase().includes('hens'));

  const day14 = createStateForChapter('ch_5', 'classic');
  day14.day = 14;
  day14.fishedToday = false;
  assert.equal(getMeadowOmens(day14).category, 'cellar');

  const day16Third = createStateForChapter('ch_6', 'classic');
  day16Third.day = 16;
  assert.equal(getMeadowOmens(day16Third).category, 'third_house');
  day16Third.interiorVisits = { ...day16Third.interiorVisits, third_house: 1 };
  assert.equal(getMeadowOmens(day16Third).category, 'cellar');

  const day21Sweater = createStateForChapter('ch_8', 'classic');
  day21Sweater.day = 21;
  day21Sweater.sweaterRows = 21;
  assert.equal(getMeadowOmens(day21Sweater).category, 'finale');
  assert.ok(getMeadowOmens(day21Sweater).textRu.includes('Свитер довязан'));

  day21Sweater.ending = 'seventh';
  assert.equal(getMeadowOmens(day21Sweater).category, 'epilogue');
});

test('getActiveHudObjective returns accurate concise RU/EN objectives for key milestones', () => {
  const s1 = createStateForChapter('ch_1', 'classic');
  assert.ok(getActiveHudObjective(s1, true).includes('первый ряд'));
  assert.ok(getActiveHudObjective(s1, false).includes('first row'));

  const s6e = { ...s1, day: 6, phase: 'evening' as const, fedChickensToday: false };
  assert.ok(getActiveHudObjective(s6e, true).includes('круг'));

  const s12Pre = { ...s1, day: 12, day12ClockMinutes: 660, day12EyeActive: false };
  assert.ok(getActiveHudObjective(s12Pre, false).includes('Before noon'));
  const s12Eye = { ...s1, day: 12, day12ClockMinutes: 740, day12EyeActive: true };
  assert.ok(getActiveHudObjective(s12Eye, true).includes('помаши'));

  const s14 = { ...s1, day: 14, fishedToday: false };
  assert.ok(getActiveHudObjective(s14, false).includes('pier'));

  const s16 = { ...s1, day: 16 };
  assert.ok(getActiveHudObjective(s16, true).includes('Третий дом'));

  const s20 = { ...s1, day: 20, day20EyeChoice: null };
  assert.ok(getActiveHudObjective(s20, false).includes('dawn'));

  const s21 = { ...s1, day: 21, sweaterRows: 21 };
  assert.ok(getActiveHudObjective(s21, true).includes('Свитер готов'));
});

test('ALL_ARTIFACT_IDS and getArtifactLoreEntry provide RU/EN lore and discovery hints for all 8 artifacts', () => {
  assert.equal(ALL_ARTIFACT_IDS.length, 8);
  assert.equal(new Set(ALL_ARTIFACT_IDS).size, 8);

  for (const id of ALL_ARTIFACT_IDS) {
    const ru = getArtifactLoreEntry(id, true);
    const en = getArtifactLoreEntry(id, false);
    assert.ok(ru.lore.length > 10 && ru.hint.length > 10, `Missing RU lore/hint for ${id}`);
    assert.ok(en.lore.length > 10 && en.hint.length > 10, `Missing EN lore/hint for ${id}`);
    assert.notEqual(ru.lore, en.lore);
  }
});

test('computeFarmHarmony and getDayLoreEcho scale accurately across days and endings', () => {
  const s1 = createStateForChapter('ch_1', 'classic');
  const hLow = computeFarmHarmony(s1);
  assert.ok(hLow.score >= 0 && hLow.score <= 100);

  s1.plots = s1.plots.map((p) => ({ ...p, state: 'watered', wateredToday: true }));
  s1.fedChickensToday = true;
  s1.fishedToday = true;
  s1.sweaterRows = 21;
  s1.unlockedArtifacts = [...ALL_ARTIFACT_IDS];
  const hHigh = computeFarmHarmony(s1);
  assert.ok(hHigh.score >= 85 && hHigh.score <= 100);
  assert.equal(hHigh.labelEn, 'Lucid Calm');

  const echoEarly = getDayLoreEcho(s1, true);
  assert.ok(echoEarly.includes('Эхо тёти Ро'));
  const echoThird = getDayLoreEcho({ ...s1, day: 16 }, false);
  assert.ok(echoThird.includes('elderberry'));
  const echoSweater = getDayLoreEcho({ ...s1, ending: 'sweater' }, false);
  assert.ok(echoSweater.includes('Twenty-first row'));
});

test('Pukhlya dialogues resolve JSON lore quotes, beeEchoText, context notes, and reset pukhlyaTalkCountToday on new day', () => {
  const firstRu = buildDialogueForSpeaker('pukhlya', 1, 'ru', 'Гарр', {
    pukhlyaTalkCount: 0,
    beesCirclingPlayer: false,
  });
  assert.equal(firstRu.speakerId, 'pukhlya');
  assert.ok(firstRu.beeEchoText && firstRu.beeEchoText.length > 5);

  const secondRu = buildDialogueForSpeaker('pukhlya', 1, 'ru', 'Гарр', {
    pukhlyaTalkCount: 1,
    beesCirclingPlayer: true,
  });
  assert.ok(secondRu.lines[0].includes('Пчёлы сегодня притихли'));
  assert.ok(secondRu.lines.some((line) => line.includes('прямо к твоим плечам')));
  assert.ok(secondRu.beeEchoText && secondRu.beeEchoText.includes('зритель'));

  const secondEn = buildDialogueForSpeaker('pukhlya', 1, 'en', 'Garr', {
    pukhlyaTalkCount: 1,
    beesCirclingPlayer: true,
  });
  assert.ok(secondEn.lines[0].includes('bees went quiet today'));

  let sim = createStateForChapter('ch_1', 'classic');
  sim.pukhlyaTalkCountToday = 3;
  const adv = advanceToNextDay(sim);
  assert.equal(adv.next.pukhlyaTalkCountToday, 0);
});

test('buildApiaryInspectionDialogue rotates 3 honeycomb frames and reveals Day 8-15 wax marks', () => {
  const f1 = buildApiaryInspectionDialogue(1, 'ru', 0);
  const f2 = buildApiaryInspectionDialogue(1, 'ru', 1);
  assert.notEqual(f1.lines[0], f2.lines[0]);
  assert.ok(f1.beeEchoText && f1.beeEchoText.includes('тёплый воск'));

  const d8 = buildApiaryInspectionDialogue(8, 'ru', 0);
  assert.ok(d8.lines.some((line) => line.includes('«Г»')));

  const d12 = buildApiaryInspectionDialogue(12, 'en', 2);
  assert.ok(d12.lines.some((line) => line.includes('"Г А Р Р"')));
});

test('5-point Quota system: 4 Day-1 tasks, any 2/4 triggers evening, knitting outside quota, diary echo + item-1 carryover & hidden states', () => {
  // 1. Day 1 morning shows all 4 tasks at once
  let s1 = createStateForChapter('ch_1', 'classic');
  const q1 = getDailyQuotaSummary(s1);
  assert.equal(q1.tasks.length, 4);
  assert.deepEqual(
    q1.tasks.map((t) => t.id),
    ['beds', 'hens', 'fishing', 'neighbor']
  );
  assert.equal(q1.completedCount, 0);
  assert.equal(q1.quotaMet, false);

  const initialPurity = s1.purity;
  const initialWarmth = s1.warmth;

  // 2 & Hidden Purity: Complete only beds + fishing on Day 1 -> evening comes normally, Purity +2 (solo bed + fishing)
  s1 = plantPlot(s1, 0, 'pink_bloom').next;
  s1 = waterPlot(s1, 0, 0.9).next;
  assert.equal(s1.purity, initialPurity + 1);
  assert.equal(s1.phase, 'chores');

  s1 = fishInPond(s1).next;
  assert.equal(s1.purity, initialPurity + 2);
  const qDone2 = getDailyQuotaSummary(s1);
  assert.equal(qDone2.completedCount, 2);
  assert.equal(qDone2.quotaMet, true);
  assert.equal(s1.phase, 'evening');

  // 3. Knitting outside quota: quota 2/4 filled, sweater row still increments 0 -> 1
  const sKnitted = knitSweaterRow(s1);
  assert.equal(sKnitted.sweaterRows, 1);
  assert.equal(sKnitted.knittedToday, true);

  // 5 & Hidden skipped feeding: skip hens -> evening diary has soft echo line; Day 2 puts hens as item 1 & skippedFeedingYesterday=true
  assert.ok(
    sKnitted.diary.some(
      (e) => e.day === 1 && e.text.includes('the farm is not offended. the farm waits')
    )
  );
  assert.equal(
    getEveningEchoLine('beds', false),
    'the bed stayed dry. the farm is not offended. the farm waits'
  );

  const day2 = advanceToNextDay(sKnitted).next;
  assert.equal(day2.day, 2);
  assert.equal(day2.skippedFeedingYesterday, true);
  const q2 = getDailyQuotaSummary(day2);
  assert.equal(q2.tasks.length, 4);
  assert.equal(q2.tasks[0].id, 'hens'); // feeding hens is item 1 next morning
  assert.equal(q2.tasks[0].carriedOver, true);

  // Hidden Warmth: visit to Mila adds Warmth +1 once per day
  const afterMila = visitMila(day2);
  assert.equal(afterMila.warmth, initialWarmth + 1);
  const afterMila2 = visitMila(afterMila);
  assert.equal(afterMila2.warmth, initialWarmth + 1);
});

test('selectNeighborHint returns existing DAY_SCRIPTS / pukhlyaDialogues lines and stays silent on Day 15/17 sign scripts', () => {
  const s1 = createStateForChapter('ch_1', 'classic');
  const h1 = selectNeighborHint(s1, 'en');
  assert.ok(h1 !== null && h1.line.length > 10);
  assert.ok(h1.line.includes('Elder Pukhlya'));

  const s1BedsDone = { ...s1, bedsTendedToday: true };
  const hHens = selectNeighborHint(s1BedsDone, 'en');
  assert.ok(hHens !== null && hHens.line.includes('Scatter grain'));

  const s15 = { ...s1, day: 15 };
  assert.equal(selectNeighborHint(s15, 'en'), null);
});

import { discoverOuterLandmarkLore } from './gameLogic';

test('discoverOuterLandmarkLore records cedar_dock and watch_ridge lore once without mutating core quota', () => {
  const s1 = createStateForChapter('ch_1', 'classic');
  const dDock = discoverOuterLandmarkLore(s1, 'cedar_dock', true);
  assert.equal(dDock.newlyRecorded, true);
  assert.ok(dDock.next.diary.some((d) => d.text.includes('[Причал]')));
  assert.equal(dDock.next.unlockedArtifacts.length, 0);

  const dDockRepeat = discoverOuterLandmarkLore(dDock.next, 'cedar_dock', true);
  assert.equal(dDockRepeat.newlyRecorded, false);
  assert.equal(dDockRepeat.next.diary.length, dDock.next.diary.length);

  const dRidge = discoverOuterLandmarkLore(dDock.next, 'watch_ridge', false);
  assert.equal(dRidge.newlyRecorded, true);
  assert.ok(dRidge.lines.some((line) => line.includes('gnomon')));
});

test('createShuffledTrackOrder produces valid random permutations and pickRandomTrackIndex respects RNG', () => {
  const orderA = createShuffledTrackOrder(6, () => 0.12);
  const orderB = createShuffledTrackOrder(6, () => 0.87);
  assert.equal(orderA.length, 6);
  assert.equal(orderB.length, 6);
  assert.deepEqual([...orderA].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual([...orderB].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5]);
  assert.notDeepEqual(orderA, orderB);
  assert.deepEqual(createShuffledTrackOrder(0), []);

  assert.equal(pickRandomTrackIndex([1, 3], () => 0.1), 1);
  assert.equal(pickRandomTrackIndex([1, 3], () => 0.9), 3);
});

test('active run reports storage failure and supports retry', () => {
  const sim = createStateForChapter('ch_1', 'classic', 'Garr', []);
  assert.equal(saveActiveRunState(sim, {setItem(){throw new Error('quota');}}), false);
  let payload = '';
  assert.equal(saveActiveRunState(sim, {setItem(_,value){payload=value;}}), true);
  assert.equal(JSON.parse(payload).day, sim.day);
});
