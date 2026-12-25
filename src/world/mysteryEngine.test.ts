import test from 'node:test';
import assert from 'node:assert/strict';
import { createStateForChapter, resolveEnding } from '../game/gameLogic';
import {
  canCompleteWinterSolstice,
  canTriggerAct2Finale,
  canUnravelAtOldWell,
  completeWinterSolstice,
  createCampaignState,
  EXPANSION_CAMPAIGNS,
  performOldWellUnravel,
  resolveAct2FinalChoice,
} from '../game/expansions';
import {
  buildEndingNarrativeEpilogue,
  combineMysteryEvidence,
  createInitialGlobalWorldState,
  discoverMysteryEvidence,
  ensureMysteryState,
  MYSTERY_EVIDENCE_CATALOG,
  MYSTERY_SYNTHESES,
  NPC_IDS,
  resolveEvidenceForWorldAction,
  STORY_GRAPH_NODES,
  WorldRuntimeSession,
} from './index';
import { buildRegionNpcDialogue } from './regionDialogues';
import type { StorageLike } from '../save/saveManager';

function makeMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

test('Task 12 #1–3: evidence discovery, duplicate protection, and cross-region synthesis', () => {
  let world = createInitialGlobalWorldState();
  assert.ok(MYSTERY_EVIDENCE_CATALOG.length >= 20, 'Catalog must span all 8 regions and syntheses');
  assert.equal(STORY_GRAPH_NODES.length, 4, 'All 4 acts must be connected in the global story graph');

  const d1 = discoverMysteryEvidence(world, 'ev_r02_11_cenotaphs', 'poi_village_belfry');
  assert.equal(d1.newlyDiscovered, true);
  assert.equal(d1.world.mystery?.evidenceStates.ev_r02_11_cenotaphs, 'discovered');

  // Duplicate discovery protection
  const d1Dup = discoverMysteryEvidence(d1.world, 'ev_r02_11_cenotaphs', 'npc_marfa_kovalchuk');
  assert.equal(d1Dup.newlyDiscovered, false);

  const d2 = discoverMysteryEvidence(d1.world, 'ev_r05_timetable_1994', 'npc_klavdia_streltsova');
  assert.equal(d2.newlyDiscovered, true);

  // Cross-region synthesis R02 + R05 -> 1994 Eleven Truth
  const syn = combineMysteryEvidence(d2.world, 'ev_r02_11_cenotaphs', 'ev_r05_timetable_1994');
  assert.equal(syn.matched, true);
  assert.equal(syn.synthesis?.id, 'syn_1994_eleven_truth');
  assert.equal(syn.world.mystery?.evidenceStates.ev_r02_11_cenotaphs, 'linked');
  assert.equal(syn.world.mystery?.evidenceStates.ev_syn_1994_truth, 'linked');
  assert.ok(syn.world.storyFlags.includes('mystery_1994_eleven_deduced'));

  // Never downgrade 'linked' back to 'discovered'
  const reDiscover = discoverMysteryEvidence(syn.world, 'ev_r02_11_cenotaphs', 'retry');
  assert.equal(reDiscover.newlyDiscovered, false);
  assert.equal(reDiscover.world.mystery?.evidenceStates.ev_r02_11_cenotaphs, 'linked');
});

test('Task 12 #4–7: contradictions, non-blocking wrong hypotheses, and alternative discovery paths', () => {
  let world = createInitialGlobalWorldState();
  world = discoverMysteryEvidence(world, 'ev_r01_ro_away_letter', 'poi_mailbox').world;
  world = discoverMysteryEvidence(world, 'ev_r01_five_in_window', 'poi_coop').world;
  world = discoverMysteryEvidence(world, 'ev_r04_empty_boats', 'npc_arseny_vodov').world;

  // Contradiction metadata exists between "Ro is away" and window/timetable evidence
  const roLetter = MYSTERY_EVIDENCE_CATALOG.find((e) => e.id === 'ev_r01_ro_away_letter');
  assert.ok(roLetter?.contradictsIds.includes('ev_r01_five_in_window'));

  // Wrong combination records a non-blocking hypothesis without corrupting state
  const badMix = combineMysteryEvidence(world, 'ev_r01_ro_away_letter', 'ev_r04_empty_boats');
  assert.equal(badMix.matched, false);
  assert.equal(badMix.world.mystery?.playerHypotheses.length, 1);
  assert.equal(badMix.world.mystery?.playerHypotheses[0].matched, false);

  // Alternative path: skipping R02 entirely, R04 empty boats + R05 timetable still solves 1994 Eleven Truth!
  const withR05 = discoverMysteryEvidence(badMix.world, 'ev_r05_timetable_1994', 'npc_nikolay_conductor').world;
  const altSyn = combineMysteryEvidence(withR05, 'ev_r04_empty_boats', 'ev_r05_timetable_1994');
  assert.equal(altSyn.matched, true);
  assert.equal(altSyn.synthesis?.id, 'syn_1994_eleven_truth');
});

test('Task 12 #8–10: 5-axis relationships, synthesis-reactive dialogue, and all 27/27 canonical NPCs', () => {
  let world = createInitialGlobalWorldState();
  assert.equal(NPC_IDS.length, 27);

  // All 27 NPCs return canonical RU and EN dialogues
  for (const npcId of NPC_IDS) {
    const ruDlg = buildRegionNpcDialogue(npcId, world, true);
    const enDlg = buildRegionNpcDialogue(npcId, world, false);
    assert.ok(ruDlg.lines.length >= 1, `${npcId} must have RU dialogue`);
    assert.ok(enDlg.lines.length >= 1, `${npcId} must have EN dialogue`);
  }

  // High caution axis triggers guarded deflection
  const cautiousWorld = {
    ...world,
    relationships: {
      ...world.relationships,
      ignat_gromov: { ...world.relationships.ignat_gromov, caution: 72, trust: 30 },
    },
  };
  const guardedDlg = buildRegionNpcDialogue('ignat_gromov', cautiousWorld, true);
  assert.ok(guardedDlg.lines.some((l) => l.includes('невысказанном')));

  // Unlocking 1994 synthesis dynamically enriches Ignat's and Klavdia's dialogue
  world = discoverMysteryEvidence(world, 'ev_r02_11_cenotaphs', 'poi_belfry').world;
  world = discoverMysteryEvidence(world, 'ev_r05_timetable_1994', 'npc_klavdia').world;
  world = combineMysteryEvidence(world, 'ev_r02_11_cenotaphs', 'ev_r05_timetable_1994').world;
  const enrichedKlavdia = buildRegionNpcDialogue('klavdia_streltsova', world, true);
  assert.ok(enrichedKlavdia.lines.some((l) => l.includes('1994')));

  // Action -> Evidence mapping works across regions
  assert.ok(resolveEvidenceForWorldAction({ npcId: 'polina_zhemchugova' }).includes('ev_r04_25th_cup'));
  assert.ok(resolveEvidenceForWorldAction({ npcId: 'ksenia_lednyova' }).includes('ev_r07_ro_tape_1986'));
  assert.ok(resolveEvidenceForWorldAction({ npcId: 'vera_vesnova' }).includes('ev_r08_vera_echo'));
});

test('Task 12 #11–13: Save v2 persistence of mystery state & backward compatibility with legacy v2 saves', () => {
  const storage = makeMemoryStorage();
  const sess1 = new WorldRuntimeSession(storage, 'slot_1');
  const sim = createStateForChapter('ch_1', 'classic');

  sess1.discoverEvidence('ev_r01_mila_ribbon', 'r01_mila');
  sess1.discoverEvidence('ev_r04_25th_cup', 'npc_polina_zhemchugova');
  const comb = sess1.combineEvidence('ev_r01_mila_ribbon', 'ev_r04_25th_cup');
  assert.equal(comb.matched, true);
  sess1.applyDecision('mila_mask_fate', 'unmasked', ['mila_unmasked']);
  sess1.saveCurrentSlot(sim);

  // Reload in a fresh session and verify full mystery + decision + 5-axis relationship recovery
  const sess2 = new WorldRuntimeSession(storage, 'slot_1');
  const restored = sess2.getWorldState();
  assert.equal(restored.mystery?.evidenceStates.ev_r01_mila_ribbon, 'linked');
  assert.ok(restored.mystery?.unlockedSyntheses.includes('syn_2016_mila_mask'));
  assert.equal(restored.decisions.mila_mask_fate, 'unmasked');
  assert.equal(typeof restored.relationships.mila.caution, 'number');

  // Backward compatibility: ensureMysteryState safely migrates an older save lacking `mystery`
  const migrated = ensureMysteryState(undefined);
  assert.deepEqual(migrated.unlockedSyntheses, []);
  assert.deepEqual(migrated.activeStoryNodes, ['act1_quiet_cracks']);
});

test('Task 12 #14–16: all 6 canonical ending conditions & 3 expansion campaigns preserved intact', () => {
  // 1. harvest (purity >= warmth)
  const simHarvest = { ...createStateForChapter('ch_1', 'classic'), purity: 40, warmth: 30, scaredChickens: true };
  assert.equal(resolveEnding(simHarvest), 'harvest');

  // 2. sweater (warmth > purity)
  const simSweater = { ...createStateForChapter('ch_1', 'classic'), purity: 20, warmth: 45, scaredChickens: true };
  assert.equal(resolveEnding(simSweater), 'sweater');

  // 3. seventh (!scaredChickens && blinkedPondDay14 && sweaterRows >= 20)
  const simSeventh = {
    ...createStateForChapter('ch_1', 'classic'),
    scaredChickens: false,
    blinkedPondDay14: true,
    sweaterRows: 21,
  };
  assert.equal(resolveEnding(simSeventh), 'seventh');

  // 4. unraveled (unravelClues + Old Well ritual on Day 15+)
  const simUnraveledReady = {
    ...createStateForChapter('ch_1', 'classic'),
    day: 16,
    unravelClues: ['stone_cairn', 'cedar_dock', 'cellar', 'barn', 'old_well'],
  };
  assert.equal(canUnravelAtOldWell(simUnraveledReady), true);
  const unravelRes = performOldWellUnravel(simUnraveledReady, false);
  assert.equal(unravelRes.ending, 'unraveled');

  // 5. lower_apiaries (both return_for_mila and break_loop outcomes preserved)
  const simAct2 = {
    ...createCampaignState('lower_apiaries', 'classic'),
    campaignDay: 7,
    postOfficeLetters: ['timetable_1994', 'ro_first_skein', 'third_house_deed', 'eye_origin', 'return_ticket'],
  };
  assert.equal(canTriggerAct2Finale(simAct2), true);
  const resReturn = resolveAct2FinalChoice(simAct2, 'return_for_mila', false);
  assert.equal(resReturn.ending, 'lower_apiaries');
  assert.equal(resReturn.act2Choice, 'return_for_mila');
  const resBreak = resolveAct2FinalChoice(simAct2, 'break_loop', false);
  assert.equal(resBreak.ending, 'lower_apiaries');
  assert.equal(resBreak.act2Choice, 'break_loop');

  // 6. solstice (livingWarmth > 35 && 4 Gallery revelations on Day 26+)
  const simSolstice = {
    ...createCampaignState('winter_frost', 'classic'),
    day: 27,
    livingWarmth: 60,
    rootGalleryVisions: ['root_comb', 'seven_feathers_nest', 'warm_seed_heart', 'solstice_lantern'],
  };
  assert.equal(canCompleteWinterSolstice(simSolstice), true);
  const solsticeRes = completeWinterSolstice(simSolstice, false);
  assert.equal(solsticeRes.ending, 'solstice');

  // All 3 expansion campaigns intact
  assert.equal(EXPANSION_CAMPAIGNS.length, 3);
  assert.equal(MYSTERY_SYNTHESES.length, 6);

  // Enriched ending epilogue reflects cross-region discoveries without mutating ending conditions
  let world = createInitialGlobalWorldState();
  world = discoverMysteryEvidence(world, 'ev_r08_seven_feathers_altar', 'obj_seven_feathers_altar').world;
  world = discoverMysteryEvidence(world, 'ev_r08_vera_echo', 'npc_vera_vesnova').world;
  world = combineMysteryEvidence(world, 'ev_r08_seven_feathers_altar', 'ev_r08_vera_echo').world;
  const epilogue = buildEndingNarrativeEpilogue('solstice', world, true);
  assert.ok(epilogue.some((l) => l.includes('Живого Семени')));
});
