import assert from 'node:assert/strict';
import test from 'node:test';
import { createStateForChapter, resolveEnding } from '../game/gameLogic';
import {
  WorldRuntimeSession,
  brewHearthPreparation,
  createInitialGlobalWorldState,
  ensureMysteryState,
  getLakeDiscoveryState,
  getRuralLifeState,
  getVillageCommunityState,
  inspectPhantomSkiff,
  noteVillageRevisit,
  recordTactileFishingCatch,
  resolveStoneOfSilence,
  resolveVillageSquareScene,
  setFolkloreInterpretation,
  setPorchDecor,
  strikeMarfaForgeBell,
  triggerCozyReturnContrast,
  tuneAcousticBuoy,
} from './index';
import {
  countAssetSubMeshes,
  createFbmRockGeometry,
  createProceduralAcousticBuoy,
  createProceduralClinkerSkiff,
  createProceduralForgeStation,
  createProceduralHearthTable,
  createProceduralMarketWell,
  createProceduralObservatory,
  createProceduralStoneOfSilenceMonolith,
  createProceduralTimberBuilding,
  createProceduralVillageBelfry,
} from '../scene/procedural3d';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

test('Task 14D Slice A (R01 Rural Life): tactile fishing, hearth preparations, porch decor & cross-slice tokens', () => {
  let w = createInitialGlobalWorldState();
  assert.equal(getRuralLifeState(w).hearthTeaCount, 0);

  const catch1 = recordTactileFishingCatch(w);
  w = catch1.world;
  assert.equal(getRuralLifeState(w).fishingCatchesTotal, 1);
  assert.ok(catch1.catchDetails.titleRu.length > 0);

  w = brewHearthPreparation(w, 'currant_tea').world;
  w = brewHearthPreparation(w, 'honey_bait').world;
  w = brewHearthPreparation(w, 'amber_lantern').world;
  w = setPorchDecor(w, 'kintsugi_lantern').world;

  const rural = getRuralLifeState(w);
  assert.equal(rural.hearthTeaCount, 1);
  assert.equal(rural.honeyBaitCount, 1);
  assert.equal(rural.amberLanternCharged, true);
  assert.equal(rural.porchDecor, 'kintsugi_lantern');
  assert.equal(rural.coopFedWithHoney, true);
});

test('Task 14E Slice B (R04 Folklore Discovery): 3 acoustic buoys -> 17:00 Stillness fear peak -> Stone resolution -> R01 Cozy Return', () => {
  let w = createInitialGlobalWorldState();
  // Initial non-aligned pitches: vodov=1(target 0), danila=2(target 1), oksana=0(target 2)
  assert.equal(getLakeDiscoveryState(w).alignedCount, 0);
  assert.equal(getLakeDiscoveryState(w).stillness1700Active, false);

  // Tune Vodov: 1 -> 2 -> 0 (aligned!)
  w = tuneAcousticBuoy(w, 'buoy_vodov').world;
  let rVodov = tuneAcousticBuoy(w, 'buoy_vodov');
  w = rVodov.world;
  assert.equal(rVodov.alignedNow, true);
  assert.equal(rVodov.alignedCount, 1);

  // Tune Danila: 2 -> 0 -> 1 (aligned!)
  w = tuneAcousticBuoy(w, 'buoy_danila').world;
  let rDanila = tuneAcousticBuoy(w, 'buoy_danila');
  w = rDanila.world;
  assert.equal(rDanila.alignedNow, true);
  assert.equal(rDanila.alignedCount, 2);

  // Tune Oksana: 0 -> 1 -> 2 (aligned! -> triggers rare 17:00 Stillness fear episode!)
  w = tuneAcousticBuoy(w, 'buoy_oksana').world;
  let rOksana = tuneAcousticBuoy(w, 'buoy_oksana');
  w = rOksana.world;
  assert.equal(rOksana.alignedNow, true);
  assert.equal(rOksana.alignedCount, 3);
  assert.equal(rOksana.stillnessTriggeredNow, true);
  assert.equal(getLakeDiscoveryState(w).stillness1700Active, true);
  assert.equal(getRuralLifeState(w).cozyReturnPending, true);

  // Inspect Phantom Skiff & set personal ambiguity lens
  w = inspectPhantomSkiff(w).world;
  w = setFolkloreInterpretation(w, 'unexplained');
  assert.equal(getLakeDiscoveryState(w).skiffInspected, true);
  assert.equal(getLakeDiscoveryState(w).lakeLens, 'unexplained');

  // Resolve Stone of Silence with living warmth -> lifts Stillness, unlocks boat & evidence
  const resolved = resolveStoneOfSilence(w, 'warmth_answered');
  w = resolved.world;
  assert.equal(getLakeDiscoveryState(w).stillness1700Active, false);
  assert.equal(getLakeDiscoveryState(w).stoneResolution, 'warmth_answered');
  assert.equal(w.inventory.hasBoat, true);
  const myst = ensureMysteryState(w.mystery);
  assert.equal(myst.evidenceStates.ev_r04_empty_boats, 'discovered');
  assert.equal(myst.evidenceStates.ev_r04_karst_hydrophone, 'discovered');

  // Cozy Return Contrast triggers once upon returning to R01 Quiet Meadow!
  const cozy = triggerCozyReturnContrast(w);
  assert.equal(cozy.triggered, true);
  assert.equal(getRuralLifeState(cozy.world).cozyReturnCompleted, true);
  assert.equal(triggerCozyReturnContrast(cozy.world).triggered, false);
});

test('Task 14F Slice C (R02 Living Community): Cross-slice Hearth Tea -> Shared Tea -> Lake Clue & Marfa Forge Bell', () => {
  // Path 1: Shared Tea using Slice A's brewed Currant Hearth Tea
  let wTea = createInitialGlobalWorldState();
  wTea = brewHearthPreparation(wTea, 'currant_tea').world;
  assert.equal(getRuralLifeState(wTea).hearthTeaCount, 1);

  const teaRes = resolveVillageSquareScene(wTea, 'shared_tea');
  assert.equal(teaRes.usedHearthTea, true);
  assert.equal(getRuralLifeState(teaRes.world).hearthTeaCount, 0);
  assert.equal(getVillageCommunityState(teaRes.world).stage, 'resolved');
  assert.ok(teaRes.world.storyFlags.includes('vsC_ignat_lake_clue'));
  const revisited = noteVillageRevisit(teaRes.world);
  assert.equal(getVillageCommunityState(revisited).revisitsAfterResolution, 1);

  // Path 2: Marfa Bell -> Forge Anvil Strike -> canonical belfry_rings_at_noon consequence!
  let wBell = createInitialGlobalWorldState();
  wBell = resolveVillageSquareScene(wBell, 'marfa_bell').world;
  const struck = strikeMarfaForgeBell(wBell);
  assert.equal(struck.newlyMounted, true);
  assert.equal(getVillageCommunityState(struck.world).bellMountedOnBelfry, true);
  assert.ok(struck.world.consequences.includes('belfry_rings_at_noon'));

  // Path 3 & 4: Ignat empathy and Quiet observer work cleanly
  const wIgnat = resolveVillageSquareScene(createInitialGlobalWorldState(), 'ignat_empathy').world;
  assert.ok(wIgnat.consequences.includes('letters_delivered_to_families'));
  assert.ok(wIgnat.storyFlags.includes('vsC_ignat_lake_clue'));

  const wObs = resolveVillageSquareScene(createInitialGlobalWorldState(), 'quiet_observer').world;
  assert.equal(getVillageCommunityState(wObs).resolutionPath, 'quiet_observer');
});

test('Task 14H Save v2 round-trip persistence & New Game clean reset across all 3 Vertical Slices', () => {
  const storage = createMemoryStorage();
  const sess1 = new WorldRuntimeSession(storage, 'slot_1');
  const sim = createStateForChapter('ch_1', 'classic', 'Garr');

  let w = sess1.getWorldState();
  w = brewHearthPreparation(w, 'currant_tea').world;
  w = setPorchDecor(w, 'brass_chimes').world;
  w = resolveVillageSquareScene(w, 'marfa_bell').world;
  w = strikeMarfaForgeBell(w).world;
  w = resolveStoneOfSilence(w, 'karst_mapped').world;
  sess1.replaceWorldState(w);
  assert.equal(sess1.saveCurrentSlot(sim), true);

  // Reload into a brand-new session
  const sess2 = new WorldRuntimeSession(storage, 'slot_1');
  const restored = sess2.getWorldState();
  assert.equal(getRuralLifeState(restored).hearthTeaCount, 1);
  assert.equal(getRuralLifeState(restored).porchDecor, 'brass_chimes');
  assert.equal(getVillageCommunityState(restored).bellMountedOnBelfry, true);
  assert.equal(getLakeDiscoveryState(restored).stoneResolution, 'karst_mapped');

  // New Game clean reset wipes all 3 slices back to pristine Day 1 R01 state!
  const freshSim = createStateForChapter('ch_1', 'classic', 'Garr');
  sess2.resetForNewRun(freshSim);
  const sess3 = new WorldRuntimeSession(storage, 'slot_1');
  const clean = sess3.getWorldState();
  assert.equal(clean.currentRegion, 'R01_QUIET_MEADOW');
  assert.equal(clean.time.day, 1);
  assert.equal(getRuralLifeState(clean).hearthTeaCount, 0);
  assert.equal(getRuralLifeState(clean).porchDecor, 'none');
  assert.equal(getVillageCommunityState(clean).stage, 'gathering');
  assert.equal(getLakeDiscoveryState(clean).stoneResolution, 'unresolved');
});

test('Task 14 Strict 3D Procedural Generation Rules: >= 12 distinct sub-meshes per asset & non-uniform FBM rock displacement', () => {
  const assets: Array<[string, number]> = [
    ['HearthTable', countAssetSubMeshes(createProceduralHearthTable().group)],
    ['AcousticBuoy', countAssetSubMeshes(createProceduralAcousticBuoy(4401).group)],
    ['StoneOfSilence', countAssetSubMeshes(createProceduralStoneOfSilenceMonolith().group)],
    ['ClinkerSkiff', countAssetSubMeshes(createProceduralClinkerSkiff(true))],
    ['TimberBuilding', countAssetSubMeshes(createProceduralTimberBuilding({ w: 8, h: 4, d: 6.5, wallHex: 0xd9c9b0, roofHex: 0x8b4d38, style: 'village_timber', hasChimney: true, hasPorch: true }))],
    ['MarketWell', countAssetSubMeshes(createProceduralMarketWell().group)],
    ['VillageBelfry', countAssetSubMeshes(createProceduralVillageBelfry().group)],
    ['ForgeStation', countAssetSubMeshes(createProceduralForgeStation())],
    ['Horizon4Observatory', countAssetSubMeshes(createProceduralObservatory())],
  ];

  for (const [name, subMeshes] of assets) {
    assert.ok(subMeshes >= 12, `${name} must have >= 12 distinct sub-meshes, got ${subMeshes}`);
  }

  // Verify FBM rock vertices actually displace unevenly (never a smooth uniform sphere)
  const rockGeo = createFbmRockGeometry(1.0, 2, 1414);
  const pos = rockGeo.attributes.position;
  let minR = Infinity;
  let maxR = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getY(i), pos.getZ(i));
    if (r < minR) minR = r;
    if (r > maxR) maxR = r;
  }
  assert.ok(maxR - minR > 0.35, `FBM rock radial variation should exceed 0.35, got ${maxR - minR}`);

  // Canon ending checks remain strictly untouched
  const base21 = createStateForChapter('ch_8', 'classic', 'Garr');
  assert.equal(resolveEnding({ ...base21, purity: 5, warmth: 3, scaredChickens: true }), 'harvest');
  assert.equal(resolveEnding({ ...base21, purity: 2, warmth: 6, scaredChickens: true }), 'sweater');
  assert.equal(
    resolveEnding({ ...base21, scaredChickens: false, blinkedPondDay14: true, sweaterRows: 21 }),
    'seventh'
  );
});
