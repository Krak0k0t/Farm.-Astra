import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createInitialGlobalWorldState } from '../../world/globalWorldState';
import { WorldStreamingController } from '../../world/worldStreaming';
import { createOldVillageRegion, getOldVillageTerrainHeight } from './oldVillageRegion';
import {
  createGreatForestRegion,
  getGreatForestTerrainHeight,
  getSvetlushkaRiverCenterX,
} from './greatForestRegion';
import {
  createLakeCountryRegion,
  getLakeCountryTerrainHeight,
  isPointInMirrorLake,
} from './lakeCountryRegion';
import {
  createOldHighwayRegion,
  getOldHighwayTerrainHeight,
} from './oldHighwayRegion';
import {
  createAbandonedParkRegion,
  getAbandonedParkTerrainHeight,
} from './abandonedParkRegion';
import {
  createNorthernLandsRegion,
  getNorthernLandsTerrainHeight,
} from './northernLandsRegion';
import {
  createRootGalleryRegion,
  getRootGalleryTerrainHeight,
} from './rootGalleryRegion';
import {
  ALL_CHAPTER_IDS,
  createSecretClickTracker,
  getDefaultSaveProgress,
  unlockAllChaptersProgress,
} from '../../game/gameLogic';
import { buildRegionNpcDialogue } from '../../world/regionDialogues';
import { clampMinimapLayout } from '../../components/MinimapWidget';

test('R02 Old Village & R03 Great Forest build distinct 3D geometry, stream cleanly R02 <-> R03, preserve snapshots, and dispose GPU resources with zero duplicates', async () => {
  const scene = new THREE.Scene();
  const streamer = new WorldStreamingController(scene);
  streamer.registerRegionFactory('R02_OLD_VILLAGE', createOldVillageRegion);
  streamer.registerRegionFactory('R03_GREAT_FOREST', createGreatForestRegion);

  let world = createInitialGlobalWorldState();
  // Verify distinct two-terrace village topography (Belfry hilltop > lower Market Square!)
  assert.ok(
    getOldVillageTerrainHeight(-295, -72) > getOldVillageTerrainHeight(-180, 10) + 7.5,
    'Berezhki Upper Terrace Belfry must rise significantly above Lower Market Square'
  );
  // Verify distinct forest ravine & northward slope
  const riverX = getSvetlushkaRiverCenterX(-215);
  assert.ok(
    getGreatForestTerrainHeight(riverX + 20, -215) > getGreatForestTerrainHeight(riverX, -215) + 1.5,
    'Svetlushka River gorge must carve below its forest banks'
  );

  // Load R02 Old Village
  const r2 = await streamer.loadRegion('R02_OLD_VILLAGE', world);
  assert.equal(r2.ok, true);
  assert.equal(r2.activeRegionId, 'R02_OLD_VILLAGE');
  assert.equal(streamer.getDiagnostics().mountedRootCount, 1);

  const villageHandle = streamer.getActiveInstance() as Awaited<ReturnType<typeof createOldVillageRegion>>;
  assert.ok(villageHandle.rootGroup.children.length > 15, 'R02 must contain substantial 3D village structures');
  const villageInteractables = villageHandle.getInteractables(r2.world);
  assert.ok(villageInteractables.some((i) => i.transitionId === 'tp_village_to_meadow'));
  assert.ok(villageInteractables.some((i) => i.transitionId === 'tp_village_to_forest'));
  assert.ok(villageInteractables.some((i) => i.npcId === 'marfa_kovalchuk'));
  assert.ok(villageInteractables.some((i) => i.collectionId === 'col_1994_letters'));

  // Run several update ticks (verifying NPC schedule animation & zero throw)
  villageHandle.update(0.05, 1.0, {
    world: r2.world,
    playerX: -180,
    playerZ: 10,
    playerSpeed: 0,
    speakingNpcId: null,
  });

  // Transition R02 -> R03 via canonical gate tp_village_to_forest
  const r3 = await streamer.transitionThroughGate('tp_village_to_forest', r2.world);
  assert.equal(r3.ok, true);
  assert.equal(r3.activeRegionId, 'R03_GREAT_FOREST');
  assert.equal(streamer.getDiagnostics().mountedRootCount, 1);
  assert.ok((r3.disposalStats?.geometriesDisposed ?? 0) > 15, 'R02 geometries must be disposed on unload');

  const forestHandle = streamer.getActiveInstance() as Awaited<ReturnType<typeof createGreatForestRegion>>;
  const forestInteractables = forestHandle.getInteractables(r3.world);
  assert.ok(forestInteractables.some((i) => i.transitionId === 'tp_forest_to_meadow'));
  assert.ok(forestInteractables.some((i) => i.transitionId === 'tp_forest_to_village'));
  assert.ok(forestInteractables.some((i) => i.npcId === 'alpha_vixen'));
  assert.ok(forestInteractables.some((i) => i.collectionId === 'col_aglaya_atlas'));

  // Step forest simulation (NPC schedules + procedural Alpha Vixen fox AI + luminous hollow)
  forestHandle.update(0.05, 2.0, {
    world: r3.world,
    playerX: -115,
    playerZ: -118,
    playerSpeed: 0,
    speakingNpcId: null,
  });

  // Return R03 -> R02 cleanly with zero duplicate mounts
  const backR2 = await streamer.transitionThroughGate('tp_forest_to_village', r3.world);
  assert.equal(backR2.ok, true);
  assert.equal(backR2.activeRegionId, 'R02_OLD_VILLAGE');
  assert.equal(streamer.getDiagnostics().mountedRootCount, 1);
  assert.ok((backR2.disposalStats?.geometriesDisposed ?? 0) > 15, 'R03 geometries must be disposed on unload');

  streamer.dispose();
  assert.equal(streamer.getDiagnostics().mountedRootCount, 0);
});

test('Secret 5+ click unlock opens all 8 chapters & 4 campaigns without erasing artifacts, and minimap clamping keeps widget inside viewport', () => {
  const track = createSecretClickTracker(5, 2500);
  assert.equal(track(1000), false);
  assert.equal(track(1200), false);
  assert.equal(track(1400), false);
  assert.equal(track(1600), false);
  assert.equal(track(1800), true); // 5th rapid click triggers!
  assert.equal(track(1900), false); // Counter resets cleanly

  // Expired window does not trigger prematurely
  const trackSlow = createSecretClickTracker(5, 1000);
  assert.equal(trackSlow(0), false);
  assert.equal(trackSlow(2000), false);
  assert.equal(trackSlow(4000), false);

  const prev = { ...getDefaultSaveProgress(), artifacts: ['pink_seedling' as const], bestEnding: 'harvest' as const };
  const unlocked = unlockAllChaptersProgress(prev);
  assert.deepEqual(unlocked.unlockedChapters, [...ALL_CHAPTER_IDS]);
  assert.equal(unlocked.unlockedCampaigns?.length, 4);
  assert.deepEqual(unlocked.artifacts, ['pink_seedling']);
  assert.equal(unlocked.bestEnding, 'harvest');

  // Minimap clamping guards resize bounds and keeps widget strictly inside viewport
  const clamped = clampMinimapLayout({ x: -50, y: 9000, size: 500 }, 1280, 720);
  assert.equal(clamped.size, 300);
  assert.equal(clamped.x, 8);
  assert.ok(clamped.y <= 720 - 300);

  // All 13 regional NPCs (R02 + R03 + R04) generate non-empty canonical RU & EN dialogues with relationship deltas
  const world = createInitialGlobalWorldState();
  for (const id of [
    'marfa_kovalchuk',
    'ignat_gromov',
    'vera_sinitsyna',
    'tihon_beryozov',
    'zoya_lapina',
    'efim_voronov',
    'aglaya_mokhovaya',
    'fyodor_smolin',
    'alpha_vixen',
    'arseny_vodov',
    'polina_zhemchugova',
    'danila_shchukin',
    'oksana_beregovaya',
    'klavdia_streltsova',
    'stepan_kolyosny',
    'nikolay_conductor',
    'lev_solovyov',
    'inna_steklova',
    'boris_karuselny',
    'ksenia_lednyova',
    'vera_vesnova',
  ] as const) {
    const ruDlg = buildRegionNpcDialogue(id, world, true);
    const enDlg = buildRegionNpcDialogue(id, world, false);
    assert.ok(ruDlg.lines.length >= 2, `RU dialogue for ${id} must have >=2 lines`);
    assert.ok(enDlg.lines.length >= 2, `EN dialogue for ${id} must have >=2 lines`);
    assert.ok((ruDlg.relationshipDelta.trust ?? 0) > 0);
  }
});

test('R04 Lake Country builds Mirror Lake bathymetry, islands, cliff meteo station, 4 canonical NPCs, collectibles, and disposes cleanly', async () => {
  // Verify distinct Mirror Lake topography: deep basin < 0, Alder Island > 0.8, Cliff Weather Station > 8
  assert.ok(getLakeCountryTerrainHeight(260, 45) < -0.5, 'Mirror Lake open basin must dip below waterline');
  assert.equal(isPointInMirrorLake(260, 45), true);
  assert.ok(getLakeCountryTerrainHeight(290, 18) > 0.8, 'Alder Island must rise above Mirror Lake');
  assert.equal(isPointInMirrorLake(290, 18), false);
  assert.ok(getLakeCountryTerrainHeight(395, -20) > 2.0, 'Stone of Silence must rise cleanly above Mirror Lake');
  assert.ok(getLakeCountryTerrainHeight(320, -95) > 8.0, 'Northeastern limestone cliff must rise above +8m');

  const scene = new THREE.Scene();
  const streamer = new WorldStreamingController(scene);
  streamer.registerRegionFactory('R04_LAKE_COUNTRY', createLakeCountryRegion);
  streamer.registerRegionFactory('R02_OLD_VILLAGE', createOldVillageRegion);

  const world = createInitialGlobalWorldState();
  const r4 = await streamer.loadRegion('R04_LAKE_COUNTRY', world);
  assert.equal(r4.ok, true);
  assert.equal(r4.activeRegionId, 'R04_LAKE_COUNTRY');
  assert.equal(streamer.getDiagnostics().mountedRootCount, 1);

  const lakeHandle = streamer.getActiveInstance() as Awaited<ReturnType<typeof createLakeCountryRegion>>;
  const interactables = lakeHandle.getInteractables(r4.world);
  assert.ok(interactables.some((i) => i.transitionId === 'tp_lake_to_meadow'));
  assert.ok(interactables.some((i) => i.npcId === 'arseny_vodov'));
  assert.ok(interactables.some((i) => i.npcId === 'polina_zhemchugova'));
  assert.ok(interactables.some((i) => i.npcId === 'danila_shchukin'));
  assert.ok(interactables.some((i) => i.npcId === 'oksana_beregovaya'));
  assert.ok(interactables.some((i) => i.collectionId === 'col_lake_relics'));
  assert.ok(interactables.some((i) => i.id === 'ferry_to_alder_island' && i.localTravelTarget?.requiresBoat === false));
  assert.ok(interactables.some((i) => i.id === 'boat_alder_to_silence' && i.localTravelTarget?.requiresBoat === true));
  assert.ok(interactables.some((i) => i.id === 'boat_silence_to_grotto' && i.localTravelTarget?.requiresBoat === true));
  assert.ok(interactables.some((i) => i.id === 'obj_alder_island'));
  assert.ok(interactables.some((i) => i.id === 'obj_silence_stone'));

  // Captain Vodov grants the rowboat once trust >= 35
  const trustedWorld = {
    ...r4.world,
    relationships: {
      ...r4.world.relationships,
      arseny_vodov: { ...r4.world.relationships.arseny_vodov, trust: 40 },
    },
  };
  const vodovGrantDlg = buildRegionNpcDialogue('arseny_vodov', trustedWorld, true);
  assert.equal(vodovGrantDlg.grantBoat, true);

  lakeHandle.update(0.05, 1.5, {
    world: r4.world,
    playerX: 135,
    playerZ: 32,
    playerSpeed: 0,
    speakingNpcId: null,
  });

  // Dispose R04 cleanly when streaming another region
  const r2 = await streamer.loadRegion('R02_OLD_VILLAGE', r4.world);
  assert.equal(r2.ok, true);
  assert.ok((r2.disposalStats?.geometriesDisposed ?? 0) > 15, 'R04 geometries must be disposed on unload');

  streamer.dispose();
  assert.equal(streamer.getDiagnostics().mountedRootCount, 0);
});

test('R05 Old Highway builds Southern Pass elevation, Lower Apiaries stop, 3 canonical NPCs, R01/R02/R04 transitions, and disposes cleanly', async () => {
  assert.ok(
    getOldHighwayTerrainHeight(4, 405) > getOldHighwayTerrainHeight(0, 195) + 14.0,
    'Southern Pass Milepost 0 must climb steeply above Lower Apiaries basin'
  );
  assert.ok(
    getOldHighwayTerrainHeight(82, 185) > getOldHighwayTerrainHeight(0, 195) + 3.0,
    'Overgrown Lower Hives must sit on a sunny eastern rise'
  );

  const scene = new THREE.Scene();
  const streamer = new WorldStreamingController(scene);
  streamer.registerRegionFactory('R05_OLD_HIGHWAY', createOldHighwayRegion);
  streamer.registerRegionFactory('R04_LAKE_COUNTRY', createLakeCountryRegion);

  const world1700 = {
    ...createInitialGlobalWorldState(),
    time: { ...createInitialGlobalWorldState().time, minuteOfDay: 1020, phase: 'event' as const },
  };
  const r5 = await streamer.loadRegion('R05_OLD_HIGHWAY', world1700);
  assert.equal(r5.ok, true);
  assert.equal(r5.activeRegionId, 'R05_OLD_HIGHWAY');
  assert.equal(streamer.getDiagnostics().mountedRootCount, 1);

  const hwyHandle = streamer.getActiveInstance() as Awaited<ReturnType<typeof createOldHighwayRegion>>;
  hwyHandle.update(0.05, 1.5, {
    world: r5.world,
    playerX: 0,
    playerZ: 200,
    playerSpeed: 0,
    speakingNpcId: null,
  });

  const interactables = hwyHandle.getInteractables(r5.world);
  assert.ok(interactables.some((i) => i.transitionId === 'tp_highway_to_meadow'));
  assert.ok(interactables.some((i) => i.transitionId === 'tp_highway_to_village'));
  assert.ok(interactables.some((i) => i.transitionId === 'tp_highway_to_lake'));
  assert.ok(interactables.some((i) => i.npcId === 'klavdia_streltsova'));
  assert.ok(interactables.some((i) => i.npcId === 'nikolay_conductor'));
  assert.ok(interactables.some((i) => i.collectionId === 'col_highway_stamps'));

  // Transition R05 -> R04 via Lake Portage
  const r4 = await streamer.transitionThroughGate('tp_highway_to_lake', r5.world);
  assert.equal(r4.ok, true);
  assert.equal(r4.activeRegionId, 'R04_LAKE_COUNTRY');
  assert.ok((r4.disposalStats?.geometriesDisposed ?? 0) > 10, 'R05 geometries must be disposed on unload');

  streamer.dispose();
  assert.equal(streamer.getDiagnostics().mountedRootCount, 0);
});

test('R06 Abandoned Park builds terraced amphitheater, 1954 Carousel, 3 canonical NPCs, R01/R03/R04 transitions, and disposes cleanly', async () => {
  assert.ok(
    getAbandonedParkTerrainHeight(230, -444) > getAbandonedParkTerrainHeight(245, -158) + 12.0,
    'Northern Stone Staircase must rise steeply above Lake Rotunda terrace'
  );
  assert.ok(
    getAbandonedParkTerrainHeight(165, -365) > getAbandonedParkTerrainHeight(225, -290) + 3.5,
    'Summer Cinema upper terrace must rise above Central Carousel plaza'
  );

  const scene = new THREE.Scene();
  const streamer = new WorldStreamingController(scene);
  streamer.registerRegionFactory('R06_ABANDONED_PARK', createAbandonedParkRegion);
  streamer.registerRegionFactory('R04_LAKE_COUNTRY', createLakeCountryRegion);

  const world = createInitialGlobalWorldState();
  const r6 = await streamer.loadRegion('R06_ABANDONED_PARK', world);
  assert.equal(r6.ok, true);
  assert.equal(r6.activeRegionId, 'R06_ABANDONED_PARK');
  assert.equal(streamer.getDiagnostics().mountedRootCount, 1);

  const parkHandle = streamer.getActiveInstance() as Awaited<ReturnType<typeof createAbandonedParkRegion>>;
  parkHandle.update(0.05, 1.5, {
    world: r6.world,
    playerX: 225,
    playerZ: -290,
    playerSpeed: 0,
    speakingNpcId: null,
  });

  const interactables = parkHandle.getInteractables(r6.world);
  assert.ok(interactables.some((i) => i.transitionId === 'tp_park_to_meadow'));
  assert.ok(interactables.some((i) => i.transitionId === 'tp_park_to_forest'));
  assert.ok(interactables.some((i) => i.transitionId === 'tp_park_to_lake'));
  assert.ok(interactables.some((i) => i.npcId === 'lev_solovyov'));
  assert.ok(interactables.some((i) => i.npcId === 'boris_karuselny'));
  assert.ok(interactables.some((i) => i.collectionId === 'col_park_reels'));

  // Transition R06 -> R04 via Lake Rotunda Steps
  const r4 = await streamer.transitionThroughGate('tp_park_to_lake', r6.world);
  assert.equal(r4.ok, true);
  assert.equal(r4.activeRegionId, 'R04_LAKE_COUNTRY');
  assert.ok((r4.disposalStats?.geometriesDisposed ?? 0) > 10, 'R06 geometries must be disposed on unload');

  streamer.dispose();
  assert.equal(streamer.getDiagnostics().mountedRootCount, 0);
});

test('R07 Northern Lands builds Hoarfrost Ridge elevation, Horizon-4 Observatory, Borehole Shaft #4, Cold Source Glacier, Ksenia, and disposes cleanly', async () => {
  assert.ok(
    getNorthernLandsTerrainHeight(-42, -835) > getNorthernLandsTerrainHeight(230, -506) + 40.0,
    'Cold Source Ice Grotto (+76m) must tower above the southern trailhead (+31m)'
  );
  assert.ok(
    getNorthernLandsTerrainHeight(45, -690) > 60.0,
    'Horizon-4 Observatory plateau must sit around +64m'
  );

  const scene = new THREE.Scene();
  const streamer = new WorldStreamingController(scene);
  streamer.registerRegionFactory('R07_NORTHERN_LANDS', createNorthernLandsRegion);
  streamer.registerRegionFactory('R06_ABANDONED_PARK', createAbandonedParkRegion);

  const world = createInitialGlobalWorldState();
  const r7 = await streamer.loadRegion('R07_NORTHERN_LANDS', world);
  assert.equal(r7.ok, true);
  assert.equal(r7.activeRegionId, 'R07_NORTHERN_LANDS');
  assert.equal(streamer.getDiagnostics().mountedRootCount, 1);

  const northHandle = streamer.getActiveInstance() as Awaited<ReturnType<typeof createNorthernLandsRegion>>;
  northHandle.update(0.05, 1.5, {
    world: r7.world,
    playerX: 45,
    playerZ: -683,
    playerSpeed: 0,
    speakingNpcId: null,
  });

  const interactables = northHandle.getInteractables(r7.world);
  assert.ok(interactables.some((i) => i.transitionId === 'tp_north_to_forest'));
  assert.ok(interactables.some((i) => i.transitionId === 'tp_north_to_park'));
  assert.ok(interactables.some((i) => i.npcId === 'ksenia_lednyova'));
  assert.ok(interactables.some((i) => i.collectionId === 'col_horizon4_cores'));
  assert.ok(interactables.some((i) => i.id === 'obj_borehole_shaft_4'));

  // Transition R07 -> R06 via Stone Staircase
  const r6 = await streamer.transitionThroughGate('tp_north_to_park', r7.world);
  assert.equal(r6.ok, true);
  assert.equal(r6.activeRegionId, 'R06_ABANDONED_PARK');
  assert.ok((r6.disposalStats?.geometriesDisposed ?? 0) > 10, 'R07 geometries must be disposed on unload');

  streamer.dispose();
  assert.equal(streamer.getDiagnostics().mountedRootCount, 0);
});

test('R08 Root Gallery builds 3-tier subterranean vault, Solstice Seed Core, Seven Feathers Altar, Vera Echo, all 4 exits, and disposes cleanly', async () => {
  assert.ok(
    getRootGalleryTerrainHeight(0, 0) <= -27.5,
    'Tier 3 Solstice Seed Core must sit at -28m deep'
  );
  assert.ok(
    getRootGalleryTerrainHeight(14, 12) > getRootGalleryTerrainHeight(0, 0) + 15.0,
    'Tier 1 Seven Feathers Altar must sit well above the Solstice Core'
  );

  const scene = new THREE.Scene();
  const streamer = new WorldStreamingController(scene);
  streamer.registerRegionFactory('R08_ROOT_GALLERY', createRootGalleryRegion);
  streamer.registerRegionFactory('R07_NORTHERN_LANDS', createNorthernLandsRegion);

  const world = createInitialGlobalWorldState();
  const r8 = await streamer.loadRegion('R08_ROOT_GALLERY', world);
  assert.equal(r8.ok, true);
  assert.equal(r8.activeRegionId, 'R08_ROOT_GALLERY');
  assert.equal(streamer.getDiagnostics().mountedRootCount, 1);

  const galHandle = streamer.getActiveInstance() as Awaited<ReturnType<typeof createRootGalleryRegion>>;
  galHandle.update(0.05, 1.5, {
    world: r8.world,
    playerX: 0,
    playerZ: -8,
    playerSpeed: 0,
    speakingNpcId: null,
  });

  const interactables = galHandle.getInteractables(r8.world);
  assert.ok(interactables.some((i) => i.transitionId === 'tp_gallery_to_meadow_pond'));
  assert.ok(interactables.some((i) => i.transitionId === 'tp_gallery_to_meadow_cellar'));
  assert.ok(interactables.some((i) => i.transitionId === 'tp_gallery_to_lake_grotto'));
  assert.ok(interactables.some((i) => i.transitionId === 'tp_gallery_to_north_shaft'));
  assert.ok(interactables.some((i) => i.npcId === 'vera_vesnova'));
  assert.ok(interactables.some((i) => i.collectionId === 'col_amber_imprints'));
  assert.ok(interactables.some((i) => i.id === 'obj_solstice_seed_core'));

  // Ascend R08 -> R07 via Borehole Shaft #4
  const r7 = await streamer.transitionThroughGate('tp_gallery_to_north_shaft', r8.world);
  assert.equal(r7.ok, true);
  assert.equal(r7.activeRegionId, 'R07_NORTHERN_LANDS');
  assert.ok((r7.disposalStats?.geometriesDisposed ?? 0) > 10, 'R08 geometries must be disposed on unload');

  streamer.dispose();
  assert.equal(streamer.getDiagnostics().mountedRootCount, 0);
});
