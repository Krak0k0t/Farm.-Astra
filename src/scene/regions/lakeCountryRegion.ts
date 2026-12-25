import * as THREE from 'three';
import type { MinimapDot } from '../../game/types';
import { resolveNpcScheduleSlot } from '../../world/npcRegistry';
import type { GlobalWorldState } from '../../world/types';
import type { RegionLoadContext } from '../../world/worldStreaming';
import { sharedTextureCache } from '../texturePipeline';
import { getLakeDiscoveryState, getRuralLifeState } from '../../world/verticalSlicesEngine';
import {
  createFbmRockGeometry,
  createProceduralAcousticBuoy,
  createProceduralClinkerSkiff,
  createProceduralStoneOfSilenceMonolith,
  createProceduralTimberBuilding,
  getProceduralMaterialPack,
  type AcousticBuoyRig,
} from '../procedural3d';
import { populateRegionValleyFoliage } from './regionFoliage';
import {
  buildRegionNpcActor,
  buildTransitionSignpost,
  computeRegionTimeAtmosphere,
  resolveStandardRegionCollisions,
  stepRegionNpcActor,
  type LiveRegionNpcActor,
  type PlayableRegionHandle,
  type RegionColliderBox,
  type RegionColliderCircle,
  type RegionInteractable,
  type RegionNpcOutfitSpec,
} from './regionRuntime';

export const LAKE_COUNTRY_BOUNDS = {
  minX: 60,
  maxX: 540,
  minZ: -160,
  maxZ: 260,
} as const;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Normalized radial distance from the Mirror Lake crescent basin center.
 * Values < 1.0 are inside the glacial lake footprint.
 */
function lakeBasinNormDist(x: number, z: number): number {
  const dx = (x - 305) / 138;
  const dz = (z - 22) / 96;
  const warp = Math.sin(z * 0.018) * 0.12 - Math.cos(x * 0.014) * 0.08;
  return Math.hypot(dx, dz) + warp;
}

/**
 * Returns true when (x, z) lies in open Mirror Lake water (excluding Alder Island and Stone of Silence).
 */
export function isPointInMirrorLake(x: number, z: number): boolean {
  if (Math.hypot(x - 290, z - 18) < 22) return false; // Alder Island
  if (Math.hypot(x - 395, z + 20) < 15) return false; // Stone of Silence
  return lakeBasinNormDist(x, z) < 0.96;
}

/**
 * Glacial Mirror Lake bathymetry & shoreline topography (`lake_bathymetry_heightmap`):
 * - Western reed shallows (X 60..165, Y +0.2..+1.5m) meeting Eastern Brook & R01 gate (64, 12)
 * - Crescent Mirror Lake basin dipping to Y = -3.6m with Alder Island (290, 18) & Stone of Silence (395, -20)
 * - Southern kaolin/pebble spit (Polina's Kiln 195, 165 & Danila's Fishing Cape 350, 145)
 * - Northeastern limestone cliffs climbing to +10.2..+11.2m at Oksana's Weather Station (320, -95)
 */
export function getLakeCountryTerrainHeight(x: number, z: number): number {
  // Base gentle lakeside undulation
  let h = 1.3 + Math.sin(x * 0.02) * 0.32 + Math.cos(z * 0.024) * 0.28;

  // Mirror Lake crescent depression
  const lakeD = lakeBasinNormDist(x, z);
  const lakeCarve = 1 - smoothstep(0.76, 1.06, lakeD);
  h -= lakeCarve * 4.8;

  // Alder Island (290, 18) rising cleanly above lake surface
  const dAlder = Math.hypot(x - 290, z - 18);
  if (dAlder < 30) {
    const islandT = 1 - smoothstep(14, 30, dAlder);
    h = THREE.MathUtils.lerp(h, 1.35 + Math.cos(dAlder * 0.14) * 0.25, islandT);
  }

  // Stone of Silence rocky islet (395, -20)
  const dSilence = Math.hypot(x - 395, z + 20);
  if (dSilence < 21) {
    const rockT = 1 - smoothstep(9, 21, dSilence);
    h = THREE.MathUtils.lerp(h, 2.55, rockT);
  }

  // Western entrance road & Vodov's Boatyard flat (64,12 -> 135,32)
  const dWestGate = Math.hypot(x - 64, z - 12);
  if (dWestGate < 26) {
    h = THREE.MathUtils.lerp(h, 0.35, 1 - smoothstep(8, 26, dWestGate));
  }
  const dVodov = Math.hypot(x - 135, z - 32);
  if (dVodov < 24) {
    h = THREE.MathUtils.lerp(h, 0.55, 1 - smoothstep(10, 24, dVodov));
  }

  // Southern pottery terrace (Polina's Kiln 195, 165) & kaolin clay pit (180, 178)
  const dPolina = Math.hypot(x - 195, z - 165);
  if (dPolina < 24) {
    h = THREE.MathUtils.lerp(h, 1.55, 1 - smoothstep(10, 24, dPolina));
  }
  const dClayPit = Math.hypot(x - 180, z - 178);
  if (dClayPit < 12) {
    h -= (1 - smoothstep(4, 12, dClayPit)) * 0.75;
  }

  // Danila's Fishing Cape (350, 145)
  const dDanila = Math.hypot(x - 350, z - 145);
  if (dDanila < 22) {
    h = THREE.MathUtils.lerp(h, 0.5, 1 - smoothstep(9, 22, dDanila));
  }

  // Northeastern limestone cliff plateau (Oksana's Weather Station 320, -95)
  const cliffX = smoothstep(245, 300, x) * (1 - smoothstep(465, 535, x));
  const cliffZ = smoothstep(-58, -92, z);
  h += cliffX * cliffZ * 9.2;

  // Smooth access ramp down to Oksana's water gauge (326, -78)
  const dGauge = Math.hypot(x - 326, z + 78);
  if (dGauge < 16) {
    h = THREE.MathUtils.lerp(h, 1.05, 1 - smoothstep(5, 16, dGauge));
  }

  // Karst Grotto cliff overhang on eastern Sunken Cape (465, 38)
  const dGrotto = Math.hypot(x - 465, z - 38);
  if (dGrotto < 24) {
    h = THREE.MathUtils.lerp(h, 0.15, 1 - smoothstep(8, 24, dGrotto));
  }

  // Northern promenade toward R06 Park (245, -155)
  const dParkGate = Math.hypot(x - 245, z + 155);
  if (dParkGate < 22) {
    h = THREE.MathUtils.lerp(h, 2.0, 1 - smoothstep(8, 22, dParkGate));
  }

  // Southern portage toward R05 Highway (145, 252)
  const dHwyGate = Math.hypot(x - 145, z - 252);
  if (dHwyGate < 22) {
    h = THREE.MathUtils.lerp(h, 1.5, 1 - smoothstep(8, 22, dHwyGate));
  }

  // Gentle natural perimeter hills
  if (x > 510) h += smoothstep(510, 540, x) * 6.5;
  if (z > 235 && Math.abs(x - 145) > 22) h += smoothstep(235, 260, z) * 5.0;
  if (z < -142 && Math.abs(x - 245) > 22) h += smoothstep(-142, -160, z) * 6.0;

  return h;
}

const LAKE_NPC_SPECS: readonly RegionNpcOutfitSpec[] = [
  {
    npcId: 'arseny_vodov',
    heightMeters: 1.77,
    coatColor: 0x2a3b4c,
    trousersColor: 0x232a33,
    hairColor: 0xcfd3d6,
    skinColor: 0xdfb696,
    hatColor: 0x22303d,
    scarfColor: 0x8f6e49,
    isBearded: true,
  },
  {
    npcId: 'polina_zhemchugova',
    heightMeters: 1.69,
    coatColor: 0x8d7b6b,
    trousersColor: 0x4d433b,
    hairColor: 0x2f2520,
    skinColor: 0xe9c4aa,
    apronColor: 0xebe6dd,
  },
  {
    npcId: 'danila_shchukin',
    heightMeters: 1.75,
    coatColor: 0x5c6848,
    trousersColor: 0x353c2f,
    hairColor: 0x5e4733,
    skinColor: 0xdfb490,
    hatColor: 0xc5a874,
  },
  {
    npcId: 'oksana_beregovaya',
    heightMeters: 1.68,
    coatColor: 0xd9a834,
    trousersColor: 0x2e3b46,
    hairColor: 0xcbb07b,
    skinColor: 0xedcab0,
    scarfColor: 0x3b637c,
  },
];

function createLakeBuilding(
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  rotY: number,
  wallColor: number,
  roofColor: number,
  colliders: RegionColliderBox[],
  withPilings = false
): THREE.Group {
  const y = Math.max(0.25, getLakeCountryTerrainHeight(x, z));
  const grp = createProceduralTimberBuilding({
    w,
    h,
    d,
    wallHex: wallColor,
    roofHex: roofColor,
    trimHex: 0x4a3b2e,
    windowHex: 0xffdf99,
    style: 'lake_boatyard',
    hasChimney: !withPilings,
    hasPorch: true,
    withPilings,
  });
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;

  const radX = (Math.abs(Math.cos(rotY)) * w + Math.abs(Math.sin(rotY)) * d) * 0.5 + 0.35;
  const radZ = (Math.abs(Math.sin(rotY)) * w + Math.abs(Math.cos(rotY)) * d) * 0.5 + 0.35;
  colliders.push({ minX: x - radX, maxX: x + radX, minZ: z - radZ, maxZ: z + radZ });
  return grp;
}

function createWoodenPier(
  x: number,
  z: number,
  length: number,
  width: number,
  rotY: number,
  woodMat: THREE.Material
): THREE.Group {
  const grp = new THREE.Group();
  grp.position.set(x, 0.38, z);
  grp.rotation.y = rotY;

  const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.18, length), woodMat);
  deck.position.set(0, 0, length * 0.5);
  deck.receiveShadow = true;
  grp.add(deck);

  const pileGeo = new THREE.CylinderGeometry(0.11, 0.13, 2.4, 7);
  const steps = Math.max(2, Math.floor(length / 3.2));
  for (let i = 0; i <= steps; i++) {
    const pz = (i / steps) * length;
    for (const px of [-width * 0.42, width * 0.42]) {
      const pile = new THREE.Mesh(pileGeo, woodMat);
      pile.position.set(px, -0.95, pz);
      grp.add(pile);
    }
  }
  return grp;
}

function createRowboatMesh(_woodMat: THREE.Material, _accentMat: THREE.Material, withWatchGlint = false): THREE.Group {
  return createProceduralClinkerSkiff(withWatchGlint);
}

/**
 * Builds the complete playable 3D region for R04 Lake Country (Mirror Shallows):
 * - Glacial Mirror Lake crescent basin with seasonal water level & winter black ice
 * - 4 shore settlements (Vodov's Boatyard, Polina's Kiln, Danila's Fishing Cape, Oksana's Weather Station)
 * - 2 islands (Alder Island & Stone of Silence) and Karst Grotto on Sunken Cape
 * - 4 canonical NPCs with live schedules & RU/EN dialogues, col_lake_relics collectibles, and R01 transition gate
 */
export async function createLakeCountryRegion(
  ctx: RegionLoadContext
): Promise<PlayableRegionHandle> {
  if (ctx.signal.aborted) {
    throw new Error('Aborted R04 Lake Country load');
  }

  const root = new THREE.Group();
  root.name = 'Region_R04_LAKE_COUNTRY';

  const boxColliders: RegionColliderBox[] = [];
  const circleColliders: RegionColliderCircle[] = [];

  // 1. Displaced Glacial Lake & Shore Terrain
  const width = LAKE_COUNTRY_BOUNDS.maxX - LAKE_COUNTRY_BOUNDS.minX;
  const depth = LAKE_COUNTRY_BOUNDS.maxZ - LAKE_COUNTRY_BOUNDS.minZ;
  const centerX = (LAKE_COUNTRY_BOUNDS.minX + LAKE_COUNTRY_BOUNDS.maxX) * 0.5;
  const centerZ = (LAKE_COUNTRY_BOUNDS.minZ + LAKE_COUNTRY_BOUNDS.maxZ) * 0.5;

  const terrainGeo = new THREE.PlaneGeometry(width, depth, 108, 94);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const wx = posAttr.getX(i) + centerX;
    const wz = posAttr.getZ(i) + centerZ;
    const wy = getLakeCountryTerrainHeight(wx, wz);
    posAttr.setY(i, wy);

    if (wy < -0.3) {
      c.setHex(0x20353b); // Deep glacial lakebed
    } else if (Math.hypot(wx - 180, wz - 178) < 13) {
      c.setHex(0xc9c6bd); // White/blue kaolin clay pit
    } else if (wy > 6.5) {
      c.setHex(0x7e837a); // Northeastern limestone cliffs
    } else if (wy < 0.55) {
      c.setHex(0x756d57); // Wet pebble & reed shoreline
    } else {
      c.setHex(0x4b6842); // Lakeside meadow grass
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const procTex =
    typeof document !== 'undefined' ? sharedTextureCache.acquireProceduralSetSync(4).textures : null;
  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: procTex?.grassColor ?? null,
    roughness: 0.93,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.position.set(centerX, 0, centerZ);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);

  // 2. Mirror Lake Water Surface (adapts level & appearance by season: high water / flowing / low water / black ice)
  const waterGeo = new THREE.PlaneGeometry(310, 220, 1, 1);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x3b768f,
    roughness: 0.14,
    metalness: 0.22,
    transparent: true,
    opacity: 0.86,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(305, 0.0, 22);
  waterMesh.receiveShadow = true;
  root.add(waterMesh);

  // Subtle amber submerged root-memory veins visible through winter black ice
  const iceVeinMat = new THREE.MeshBasicMaterial({
    color: 0xe6a145,
    transparent: true,
    opacity: 0.0,
  });
  const iceVeinMesh = new THREE.Mesh(new THREE.RingGeometry(18, 20.5, 28), iceVeinMat);
  iceVeinMesh.rotation.x = -Math.PI / 2;
  iceVeinMesh.position.set(290, -0.18, 18);
  root.add(iceVeinMesh);

  // Shared materials for docks & settlements (backed by procedural PBR pack)
  const pbr = getProceduralMaterialPack();
  const larchWoodMat = pbr.darkTimber;
  const tarredBoatMat = pbr.darkTimber;
  const limestoneMat = pbr.carvedStone;
  const kilnGlowMat = pbr.glowingAmber;

  // 3. Four Canonical Shore Settlements
  // (A) Vodov's Boatyard & Ferry Dock (135, 32)
  root.add(createLakeBuilding(135, 32, 8.6, 3.8, 6.2, Math.PI * 0.45, 0x8f7f6e, 0x4b4744, boxColliders, true));
  root.add(createWoodenPier(141, 28, 16, 2.8, Math.PI * 0.48, larchWoodMat));
  // Phantom 17:00 Clinker Skiff (moored at Vodov's pier, glides on its own toward Stone of Silence during 17:00 Stillness!)
  const dockedBoat = createRowboatMesh(tarredBoatMat, larchWoodMat, true);
  dockedBoat.position.set(150, 0.02, 24.5);
  dockedBoat.rotation.y = Math.PI * 0.35;
  root.add(dockedBoat);
  let phantomSkiffGlideT = 0;

  // Vodov's Beacon Lantern Post (140, 30)
  const beaconGroup = new THREE.Group();
  beaconGroup.position.set(140, getLakeCountryTerrainHeight(140, 30), 30);
  const beaconPole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 5.2, 8), larchWoodMat);
  beaconPole.position.y = 2.6;
  const beaconLensMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a0,
    emissive: 0xffb347,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const beaconLens = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), beaconLensMat);
  beaconLens.position.y = 5.3;
  beaconGroup.add(beaconPole, beaconLens);
  root.add(beaconGroup);
  circleColliders.push({ x: 140, z: 30, r: 0.55 });

  // (B) Polina's Pottery Kiln & Workshop (195, 165)
  root.add(createLakeBuilding(195, 165, 7.6, 3.4, 5.8, Math.PI * 0.9, 0xe3ddd2, 0x7a4834, boxColliders));
  const kilnGroup = new THREE.Group();
  kilnGroup.position.set(203, getLakeCountryTerrainHeight(203, 165), 163);
  const kilnDome = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.55, 2.3, 12),
    new THREE.MeshStandardMaterial({ color: 0xd8cec0, roughness: 0.9 })
  );
  kilnDome.position.y = 1.15;
  const kilnMouth = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.65, 0.3), kilnGlowMat);
  kilnMouth.position.set(0, 0.6, 1.4);
  const kilnChimney = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 2.1, 8), limestoneMat);
  kilnChimney.position.y = 3.1;
  kilnGroup.add(kilnDome, kilnMouth, kilnChimney);
  root.add(kilnGroup);
  circleColliders.push({ x: 203, z: 163, r: 1.7 });

  // (C) Danila's Fishing Cape & Three Piers (350, 145)
  root.add(createLakeBuilding(345, 152, 5.6, 3.0, 4.6, -Math.PI * 0.75, 0x5c4a3a, 0x3b352f, boxColliders));
  root.add(createWoodenPier(352, 141, 14, 2.2, Math.PI * 0.95, larchWoodMat));
  root.add(createWoodenPier(359, 143, 12, 1.9, Math.PI * 0.85, larchWoodMat));
  root.add(createWoodenPier(345, 140, 10, 1.8, -Math.PI * 0.92, larchWoodMat));

  // (D) Oksana's Cliffside Weather Station (320, -95)
  root.add(createLakeBuilding(320, -95, 6.8, 3.3, 5.4, 0.12, 0xc7d2d9, 0x3c5669, boxColliders));
  const anemometerPivot = new THREE.Group();
  anemometerPivot.position.set(324.5, getLakeCountryTerrainHeight(324.5, -93) + 4.4, -93);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.5, 6), limestoneMat);
  mast.position.set(324.5, getLakeCountryTerrainHeight(324.5, -93) + 2.25, -93);
  root.add(mast);
  const cupGeo = new THREE.SphereGeometry(0.14, 6, 6);
  const armMat = new THREE.MeshStandardMaterial({ color: 0xe6e9ec, roughness: 0.5, metalness: 0.4 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.04, 0.04), armMat);
    arm.position.set(Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36);
    arm.rotation.y = -a;
    const cup = new THREE.Mesh(cupGeo, armMat);
    cup.position.set(Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72);
    anemometerPivot.add(arm, cup);
  }
  root.add(anemometerPivot);
  // Water gauge pier below cliff (326, -78)
  root.add(createWoodenPier(326, -76, 8, 1.6, 0, larchWoodMat));

  // 4. Two Islands & Karst Grotto on Sunken Cape
  // Alder Island ruined boathouse (290, 18), ferry dock (276, 20), and cable line to Vodov's pier
  root.add(createLakeBuilding(290, 18, 6.2, 2.8, 4.8, -0.4, 0x56544e, 0x3a3e38, boxColliders, true));
  root.add(createWoodenPier(276, 20, 7, 2.2, -Math.PI * 0.5, larchWoodMat));
  const alderBoat = createRowboatMesh(tarredBoatMat, larchWoodMat);
  alderBoat.position.set(274, 0.02, 23);
  alderBoat.rotation.y = Math.PI * 0.55;
  root.add(alderBoat);

  const ferryCableGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(153, 1.35, 26),
    new THREE.Vector3(214, 0.95, 23),
    new THREE.Vector3(275, 1.35, 20),
  ]);
  const ferryCable = new THREE.Line(
    ferryCableGeo,
    new THREE.LineBasicMaterial({ color: 0x3d3832 })
  );
  root.add(ferryCable);

  // Stone of Silence FBM Basalt Monolith, Copper Acoustic Basin & Submerged Karst Rings (395, -20)
  const silenceRig = createProceduralStoneOfSilenceMonolith();
  silenceRig.group.position.set(395, getLakeCountryTerrainHeight(395, -20), -20);
  root.add(silenceRig.group);
  circleColliders.push({ x: 395, z: -20, r: 3.4 });
  const silenceBoat = createRowboatMesh(tarredBoatMat, larchWoodMat);
  silenceBoat.position.set(383, 0.02, -17);
  silenceBoat.rotation.y = -Math.PI * 0.2;
  root.add(silenceBoat);

  // Watcher's Distant Misty Silhouette on the far ledge of the Stone of Silence (only during rare 17:00 Stillness!)
  const watcherMistMat = new THREE.MeshStandardMaterial({
    color: 0x161b24,
    roughness: 0.92,
    transparent: true,
    opacity: 0.0,
  });
  const watcherGroup = new THREE.Group();
  watcherGroup.position.set(400.5, getLakeCountryTerrainHeight(400.5, -23.5), -23.5);
  watcherGroup.visible = false;
  const cloakPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.38, 0.9),
    new THREE.Vector2(0.34, 1.55),
    new THREE.Vector2(0.18, 1.72),
    new THREE.Vector2(0.0, 1.78),
  ];
  const watcherCloak = new THREE.Mesh(new THREE.LatheGeometry(cloakPts, 14), watcherMistMat);
  const hatPts = [
    new THREE.Vector2(0.0, 1.88),
    new THREE.Vector2(0.36, 1.86),
    new THREE.Vector2(0.16, 1.92),
    new THREE.Vector2(0.14, 2.06),
    new THREE.Vector2(0.0, 2.08),
  ];
  const watcherHat = new THREE.Mesh(new THREE.LatheGeometry(hatPts, 14), watcherMistMat);
  watcherGroup.add(watcherCloak, watcherHat);
  root.add(watcherGroup);

  // Vertical Slice B: Three Shoreline Acoustic Resonance Buoys pointing across Mirror Lake toward (395, -20)
  const buoyPlacement = [
    { id: 'buoy_vodov' as const, x: 155, z: 22, seed: 4401 },
    { id: 'buoy_danila' as const, x: 342, z: 134, seed: 4402 },
    { id: 'buoy_oksana' as const, x: 328, z: -72, seed: 4403 },
  ];
  const buoyRigs: Record<'buoy_vodov' | 'buoy_danila' | 'buoy_oksana', AcousticBuoyRig> = {} as Record<
    'buoy_vodov' | 'buoy_danila' | 'buoy_oksana',
    AcousticBuoyRig
  >;
  for (const bp of buoyPlacement) {
    const rig = createProceduralAcousticBuoy(bp.seed);
    const by = Math.max(0.25, getLakeCountryTerrainHeight(bp.x, bp.z));
    rig.group.position.set(bp.x, by, bp.z);
    // Aim directional resonance shimmer beam straight toward Stone of Silence (395, -20)
    const dx = 395 - bp.x;
    const dz = -20 - bp.z;
    const dist = Math.hypot(dx, dz);
    rig.beamMesh.rotation.y = Math.atan2(dx, dz);
    rig.beamMesh.scale.set(1, 1, dist);
    root.add(rig.group);
    buoyRigs[bp.id] = rig;
    circleColliders.push({ x: bp.x, z: bp.z, r: 0.9 });
  }

  // Karst Grotto FBM limestone arch & flanking boulders (465, 38)
  const grottoGroup = new THREE.Group();
  grottoGroup.position.set(465, 0.2, 38);
  const grottoArch = new THREE.Mesh(new THREE.TorusGeometry(4.2, 1.35, 10, 20, Math.PI), limestoneMat);
  grottoArch.rotation.y = Math.PI / 2;
  grottoArch.position.y = 0.6;
  const grottoBoulderL = new THREE.Mesh(createFbmRockGeometry(2.2, 3, 4461, [1.1, 1.3, 1.0]), limestoneMat);
  grottoBoulderL.position.set(0.2, 1.2, -4.1);
  const grottoBoulderR = new THREE.Mesh(createFbmRockGeometry(2.1, 3, 4462, [1.15, 1.2, 1.05]), limestoneMat);
  grottoBoulderR.position.set(0.2, 1.1, 4.1);
  const grottoGlow = new THREE.Mesh(
    createFbmRockGeometry(1.1, 2, 4463, [1.0, 1.1, 1.0]),
    new THREE.MeshBasicMaterial({ color: 0xe8a848, transparent: true, opacity: 0.55 })
  );
  grottoGlow.position.set(2.2, 1.4, 0);
  grottoGroup.add(grottoArch, grottoBoulderL, grottoBoulderR, grottoGlow);
  root.add(grottoGroup);

  // 5. Instanced Lakeside Trees (Alders & Pines), Shoreline Reeds, and Boulders (keeping draw calls low!)
  const treeCoords: Array<[number, number, number]> = [];
  let seed = 4047;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const keepClear = [
    [64, 12, 14],
    [135, 32, 18],
    [195, 165, 18],
    [180, 178, 13],
    [350, 145, 18],
    [320, -95, 16],
    [245, -155, 14],
    [145, 252, 14],
    [465, 38, 14],
  ] as const;

  const dummy = new THREE.Object3D();
  const lakeFoliage = populateRegionValleyFoliage(root, {
    bounds: LAKE_COUNTRY_BOUNDS,
    getTerrainHeight: getLakeCountryTerrainHeight,
    seed: 4049,
    treesPerVariant: 185,
    bushCount: 400,
    tuftCount: 780,
    grassClusters: 4000,
    stoneCount: 160,
    treeScaleRange: [7.5, 16.0],
    minTreeY: 0.75,
    minGrassY: 0.45,
    isBlocked: (x, z, kind) => {
      const mul = kind === 'tree' ? 1.0 : 0.6;
      return keepClear.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r * mul);
    },
  });

  // Shoreline Reeds InstancedMesh
  const reedCoords: Array<[number, number, number]> = [];
  for (let i = 0; i < 420; i++) {
    const rx = 80 + rand() * 380;
    const rz = -110 + rand() * 310;
    const ry = getLakeCountryTerrainHeight(rx, rz);
    if (ry > -0.25 && ry < 0.65) {
      reedCoords.push([rx, ry, rz]);
      if (reedCoords.length >= 180) break;
    }
  }
  const reedGeo = new THREE.CylinderGeometry(0.035, 0.06, 1.45, 5);
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x6f7e48, roughness: 0.9 });
  const reedInst = new THREE.InstancedMesh(reedGeo, reedMat, Math.max(1, reedCoords.length));
  reedCoords.forEach(([rx, ry, rz], idx) => {
    dummy.position.set(rx, ry + 0.65, rz);
    dummy.scale.set(1, 0.75 + (idx % 4) * 0.18, 1);
    dummy.rotation.set((rand() - 0.5) * 0.2, rand() * Math.PI, (rand() - 0.5) * 0.2);
    dummy.updateMatrix();
    reedInst.setMatrixAt(idx, dummy.matrix);
  });
  root.add(reedInst);

  // 6. Physical Transition Signposts
  // Active playable gate back to R01 Quiet Meadow (64, 0.2, 12)
  root.add(buildTransitionSignpost(64, getLakeCountryTerrainHeight(64, 12), 12, Math.PI / 2, 0xffe49e));
  // Future-region boundary signposts (R06 Park north, R05 Highway south)
  root.add(buildTransitionSignpost(245, getLakeCountryTerrainHeight(245, -155), -155, 0, 0x99d6f2));
  root.add(buildTransitionSignpost(145, getLakeCountryTerrainHeight(145, 252), 252, Math.PI * 0.75, 0xf2c98a));

  // 7. Four Canonical Lake Country NPCs
  const actors: LiveRegionNpcActor[] = LAKE_NPC_SPECS.map((spec) => {
    const slot = resolveNpcScheduleSlot(spec.npcId, ctx.world.time, ctx.world.weather);
    const sx = slot.regionId === 'R04_LAKE_COUNTRY' ? slot.position.x : 135;
    const sz = slot.regionId === 'R04_LAKE_COUNTRY' ? slot.position.z : 32;
    const sy = Math.max(0.25, getLakeCountryTerrainHeight(sx, sz));
    const actor = buildRegionNpcActor(spec, sx, sy, sz);
    root.add(actor.rig.group);
    return actor;
  });

  // 8. Collectible Shore Relics (`col_lake_relics`) with subtle golden shimmer markers
  const relicSpecs = [
    {
      id: 'col_lake_watch_1700',
      itemId: 'relic_pocket_watch_1700',
      x: 348,
      z: 147,
      labelRu: 'Остановившиеся часы на 17:00',
      labelEn: 'Stopped 17:00 Pocket Watch',
      ru: [
        'Карманные часы со дна Зеркального, которые Данила выловил у камышового мыса.',
        'Стрелки застыли ровно на 17:00 — но в ладони Гарра секундная стрелка тихо дёргается назад.',
      ],
      en: [
        'A pocket watch dredged from Mirror Lake by Danila near the reed cape.',
        'Its hands rest at 17:00—yet in Garr’s palm, the second hand ticks backward.',
      ],
    },
    {
      id: 'col_lake_ferry_tags_1994',
      itemId: 'relic_1994_ferry_tags',
      x: 138,
      z: 35,
      labelRu: 'Две спасжилетные бирки 1994 года',
      labelEn: 'Two 1994 Lifejacket Tags',
      ru: [
        'Старые бирки с номерами рейса 17 октября 1994 года у причала капитана Водова.',
        'Обе лодки, найденные Арсением посреди туманного озера, были пустыми — вёсла внутри остались сухими.',
      ],
      en: [
        'Weathered lifejacket tags from October 17, 1994 beside Captain Vodov’s dock.',
        'Both skiffs Arseny found in the fog were empty, their oars completely dry inside.',
      ],
    },
    {
      id: 'col_lake_25th_cup_blank',
      itemId: 'relic_kaolin_25th_cup',
      x: 190,
      z: 169,
      labelRu: 'Нерасписанная 25-я чашка из каолина',
      labelEn: 'Unpainted 25th Kaolin Cup',
      ru: [
        'Чистая белая фарфоровая чашка тонкого обжига на сушильном стеллаже Полины.',
        'Полина нарочно оставила её без золотой росписи — чтобы новый человек на Поляне нарушил застывшую симметрию полки Милы.',
      ],
      en: [
        'A pure white porcelain cup on Polina’s drying rack, left unglazed by design.',
        'Polina kept it unpainted so a newcomer on Quiet Meadow might break the frozen symmetry of Mila’s shelf.',
      ],
    },
    {
      id: 'col_lake_hydrophone_spool',
      itemId: 'relic_midnight_hydrophone_tape',
      x: 322,
      z: -91,
      labelRu: 'Катушка полуночного гидрофона',
      labelEn: 'Midnight Hydrophone Tape',
      ru: [
        'Запись подводного микрофона Оксаны, снятая ровно в 00:00 над глубоким разломом озера.',
        'Сквозь толщу воды отчётливо слышен мерный стук деревянных спиц и тихий, тёплый женский голос.',
      ],
      en: [
        'Oksana’s underwater hydrophone recording captured at 00:00 above the glacial trench.',
        'Through the water comes the steady click of wooden knitting needles and a gentle woman’s voice.',
      ],
    },
    {
      id: 'col_lake_alder_logbook',
      itemId: 'relic_1994_boat_logbook',
      x: 287,
      z: 14,
      labelRu: 'Судовой журнал 1994 года на Острове Ольховом',
      labelEn: '1994 Boathouse Logbook on Alder Island',
      ru: [
        'Промокший, но читаемый судовой журнал в старом эллинге Острова Ольхового.',
        'Последняя запись от 17 октября 1994 года отмечает две отвязанные лодки, ушедшие в штиль на восток — к Затонувшему мысу.',
      ],
      en: [
        'A damp yet legible boathouse logbook inside Alder Island’s flooded shed.',
        'Its final entry on October 17, 1994 notes two untied skiffs drifting east in dead calm toward Sunken Cape.',
      ],
    },
    {
      id: 'col_lake_silence_buoy',
      itemId: 'relic_acoustic_buoy_echo',
      x: 391,
      z: -17,
      labelRu: 'Акустический буёк у Камня Тишины',
      labelEn: 'Acoustic Buoy at the Stone of Silence',
      ru: [
        'Латунный буёк-резонатор Оксаны у скального останца посреди Зеркального.',
        'Стрелка прибора мягко откликается на подземный гул — прямо отсюда идёт прямая водная дорога к Карстовому гроту.',
      ],
      en: [
        'Oksana’s brass acoustic resonator buoy anchored beside the Stone of Silence.',
        'Its needle hums in resonance with the subterranean current leading straight to the Karst Grotto.',
      ],
    },
  ] as const;

  const relicMeshes = new Map<string, THREE.Mesh>();
  const relicGeo = new THREE.OctahedronGeometry(0.28, 0);
  const relicMat = new THREE.MeshStandardMaterial({
    color: 0xf7d788,
    emissive: 0xe3a03b,
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });
  for (const r of relicSpecs) {
    const m = new THREE.Mesh(relicGeo, relicMat);
    m.position.set(r.x, Math.max(0.4, getLakeCountryTerrainHeight(r.x, r.z)) + 0.65, r.z);
    root.add(m);
    relicMeshes.set(r.itemId, m);
  }

  let currentSeason: GlobalWorldState['time']['season'] = ctx.world.time.season;

  return {
    regionId: 'R04_LAKE_COUNTRY',
    rootGroup: root,
    activeNpcIds: ['arseny_vodov', 'polina_zhemchugova', 'danila_shchukin', 'oksana_beregovaya'],
    bounds: LAKE_COUNTRY_BOUNDS,
    getTerrainHeight: getLakeCountryTerrainHeight,
    resolveCollision(x, z, playerRadius, out) {
      resolveStandardRegionCollisions(x, z, playerRadius, LAKE_COUNTRY_BOUNDS, boxColliders, circleColliders, out);
      // Prevent walking into open Mirror Lake water unless frozen in winter or on Vodov/Danila piers
      if (currentSeason !== 'winter') {
        const onVodovPier = out.x >= 139 && out.x <= 159 && out.z >= 25 && out.z <= 32;
        const onDanilaPier = out.x >= 342 && out.x <= 363 && out.z >= 126 && out.z <= 146;
        if (!onVodovPier && !onDanilaPier && isPointInMirrorLake(out.x, out.z)) {
          // Gently push back radially toward shore
          const dx = out.x - 305;
          const dz = out.z - 22;
          const len = Math.max(0.001, Math.hypot(dx, dz));
          out.x = x + (dx / len) * 0.45;
          out.z = z + (dz / len) * 0.45;
        }
      }
    },
    getInteractables(world) {
      const collected = world.regions.R04_LAKE_COUNTRY.discoveredCollections.col_lake_relics ?? [];
      const lakeSlice = getLakeDiscoveryState(world);
      const canCrossToSilence =
        world.inventory.hasBoat ||
        world.time.season === 'winter' ||
        lakeSlice.alignedCount >= 2 ||
        lakeSlice.stillness1700Active;
      const items: RegionInteractable[] = [
        {
          id: 'poi_buoy_vodov',
          kind: 'poi',
          labelRu: `Акустический буёк Водова (${lakeSlice.buoyAligned.buoy_vodov ? 'в унисоне ★' : 'настроить тон'})`,
          labelEn: `Vodov’s Acoustic Buoy (${lakeSlice.buoyAligned.buoy_vodov ? 'aligned ★' : 'tune pitch'})`,
          x: 155,
          y: Math.max(0.25, getLakeCountryTerrainHeight(155, 22)),
          z: 22,
          radius: 4.2,
        },
        {
          id: 'poi_buoy_danila',
          kind: 'poi',
          labelRu: `Акустический буёк Данилы (${lakeSlice.buoyAligned.buoy_danila ? 'в унисоне ★' : 'настроить тон'})`,
          labelEn: `Danila’s Acoustic Buoy (${lakeSlice.buoyAligned.buoy_danila ? 'aligned ★' : 'tune pitch'})`,
          x: 342,
          y: Math.max(0.25, getLakeCountryTerrainHeight(342, 134)),
          z: 134,
          radius: 4.2,
        },
        {
          id: 'poi_buoy_oksana',
          kind: 'poi',
          labelRu: `Акустический буёк Оксаны (${lakeSlice.buoyAligned.buoy_oksana ? 'в унисоне ★' : 'настроить тон'})`,
          labelEn: `Oksana’s Acoustic Buoy (${lakeSlice.buoyAligned.buoy_oksana ? 'aligned ★' : 'tune pitch'})`,
          x: 328,
          y: Math.max(0.25, getLakeCountryTerrainHeight(328, -72)),
          z: -72,
          radius: 4.2,
        },
        {
          id: 'poi_phantom_skiff_1700',
          kind: 'secret',
          labelRu: 'Осмотреть пустую клинкерную лодку (сухие вёсла)',
          labelEn: 'Inspect Empty Clinker Skiff (Dry Oars)',
          x: 150,
          y: 0.45,
          z: 24.5,
          radius: 4.2,
        },
        {
          id: 'boat_yard_to_silence_echo',
          kind: 'poi',
          labelRu: lakeSlice.stillness1700Active
            ? 'Переправиться в тишине → Камень Тишины'
            : 'Лодка → Камень Тишины',
          labelEn: lakeSlice.stillness1700Active
            ? 'Cross in Stillness → Stone of Silence'
            : 'Skiff → Stone of Silence',
          x: 152,
          y: 0.45,
          z: 28,
          radius: 4.2,
          localTravelTarget: {
            x: 388,
            z: -16,
            yaw: Math.PI * 0.35,
            requiresBoat: !canCrossToSilence,
            bannerRu: lakeSlice.stillness1700Active
              ? 'Тишина 17:00 · Камень Тишины'
              : 'Переправа → Камень Тишины',
            bannerEn: lakeSlice.stillness1700Active
              ? '17:00 Stillness · Stone of Silence'
              : 'Crossing → Stone of Silence',
            lockedRu: [
              'Настрой хотя бы два береговых акустических буйка (или получи лодку у Водова), чтобы пойти к Камню Тишины.',
            ],
            lockedEn: [
              'Tune at least two shoreline acoustic buoys (or earn Vodov’s rowboat) before crossing to the Stone of Silence.',
            ],
          },
        },
        {
          id: 'tp_lake_to_meadow',
          kind: 'transition',
          transitionId: 'tp_lake_to_meadow',
          labelRu: 'Вернуться на Тихую Поляну (R01)',
          labelEn: 'Return to Quiet Meadow (R01)',
          x: 64,
          y: getLakeCountryTerrainHeight(64, 12),
          z: 12,
          radius: 4.5,
        },
        {
          id: 'tp_lake_to_highway',
          kind: 'transition',
          transitionId: 'tp_lake_to_highway',
          labelRu: 'Озёрный волок → Старый тракт (R05)',
          labelEn: 'Lake Portage → Old Highway (R05)',
          x: 145,
          y: getLakeCountryTerrainHeight(145, 252),
          z: 252,
          radius: 4.5,
        },
        {
          id: 'tp_lake_to_park',
          kind: 'transition',
          transitionId: 'tp_lake_to_park',
          labelRu: 'Северная набережная → Заброшенный парк (R06)',
          labelEn: 'Northern Promenade → Abandoned Park (R06)',
          x: 245,
          y: getLakeCountryTerrainHeight(245, -155),
          z: -155,
          radius: 4.5,
        },
        {
          id: 'tp_lake_grotto_to_gallery',
          kind: 'transition',
          transitionId: 'tp_lake_grotto_to_gallery',
          labelRu: 'Карстовый грот → Галерея корней (R08)',
          labelEn: 'Karst Grotto → Root Gallery (R08)',
          x: 465,
          y: 0.4,
          z: 38,
          radius: 4.8,
        },
        {
          id: 'obj_vodov_yard',
          kind: 'poi',
          labelRu: 'Лодочная верфь и маячный столб Водова',
          labelEn: 'Vodov’s Boatyard & Beacon',
          x: 140,
          y: getLakeCountryTerrainHeight(140, 30),
          z: 30,
          radius: 4.0,
          eventId: 'evt_lake_first_stream_day',
          inspectRu: [
            'Дощатый эллинг из посеревшей лиственницы и старый тросовый паром, смотрящий на Остров Ольховый.',
            'Керосиновая линза на маячном столбе зажигается каждый вечер — капитан Водов не верит осеннему штилю.',
          ],
          inspectEn: [
            'A weathered larch boathouse and cable ferry facing Alder Island across Mirror Lake.',
            'The kerosene beacon lights every dusk—Captain Vodov never trusts an autumn calm.',
          ],
        },
        {
          id: 'obj_polina_kiln',
          kind: 'poi',
          labelRu: 'Обжиговая печь Полины Жемчуговой',
          labelEn: 'Polina’s Porcelain Kiln',
          x: 203,
          y: getLakeCountryTerrainHeight(203, 163),
          z: 163,
          radius: 4.0,
          inspectRu: [
            'Белёная кирпичная печь-горн хранит ровный жар; рядом на стеллажах сохнет тонкая каолиновая посуда.',
            'В 2016 году именно здесь Полина обожгла фарфоровую маску для Милы — и до сих пор винит себя за эту симметрию.',
          ],
          inspectEn: [
            'A whitewashed brick kiln radiating steady warmth beside racks of fine kaolin porcelain.',
            'Here in 2016 Polina fired Mila’s porcelain mask—a mercy she still regrets.',
          ],
        },
        {
          id: 'obj_danila_pier',
          kind: 'poi',
          labelRu: 'Рыбацкий мыс и полка донных находок',
          labelEn: 'Danila’s Fishing Cape & Relic Shelf',
          x: 352,
          y: getLakeCountryTerrainHeight(352, 141),
          z: 141,
          radius: 4.0,
          inspectRu: [
            'Три длинных пирса уходят в прозрачную глубину Зеркального, где под водой блестят старые сети и камни.',
            'Данила говорит, что озеро возвращает вещи 1994 года только тем, кто слушает воду в тишине.',
          ],
          inspectEn: [
            'Three timber piers reach into Mirror Lake’s clear depths over submerged stones and nets.',
            'Danila says the lake only returns 1994 keepsakes to those who listen in silence.',
          ],
        },
        {
          id: 'obj_oksana_meteo',
          kind: 'poi',
          labelRu: 'Метеостанция и подводный гидрофон',
          labelEn: 'Weather Station & Underwater Hydrophone',
          x: 320,
          y: getLakeCountryTerrainHeight(320, -95),
          z: -95,
          radius: 4.2,
          inspectRu: [
            'Флигель на известняковом утёсе с вращающимся анемометром и кабелем, уходящим в ледниковый разлом.',
            'По данным Оксаны, Зеркальное озеро, Восточный ручей и пруд на Тихой Поляне образуют единый подземный контур.',
          ],
          inspectEn: [
            'A cliffside station with a spinning anemometer and a hydrophone cable descending into the trench.',
            'Oksana’s logs prove Mirror Lake, Eastern Brook, and Quiet Meadow’s pond share one subterranean basin.',
          ],
        },
        {
          id: 'poi_karst_grotto',
          kind: 'secret',
          labelRu: 'Карстовый грот под Затонувшим мысом',
          labelEn: 'Karst Grotto beneath Sunken Cape',
          x: 465,
          y: 0.4,
          z: 38,
          radius: 5.0,
          eventId: 'evt_lake_karst_low_water',
          secretId: 'lake_karst_grotto_entrance',
          inspectRu: [
            'Полузатопленная известняковая арка дышит тёплым янтарным паром из глубины Долины.',
            'Это водный вход в Галерею корней (R08) — путь, которым в октябре 1994 года ушли две пустые лодки.',
          ],
          inspectEn: [
            'A half-submerged limestone arch exhaling warm amber mist from beneath the Valley.',
            'This is the water gate to the Root Gallery (R08)—where the two empty boats drifted in October 1994.',
          ],
        },
        {
          id: 'obj_alder_island',
          kind: 'poi',
          labelRu: 'Затопленный эллинг Острова Ольхового',
          labelEn: 'Alder Island Flooded Boathouse',
          x: 290,
          y: getLakeCountryTerrainHeight(290, 18),
          z: 18,
          radius: 4.5,
          eventId: 'evt_lake_frozen_crossing',
          inspectRu: [
            'Старые свайные мостки Острова Ольхового помнят вечер 17 октября 1994 года.',
            'На внутренней балке вырезаны одиннадцать зарубок — ровно по числу пассажиров последнего рейса.',
          ],
          inspectEn: [
            'Alder Island’s sunken timber pilings remember the evening of October 17, 1994.',
            'Eleven notches are carved into the inner beam—one for each passenger of the final bus.',
          ],
        },
        {
          id: 'obj_silence_stone',
          kind: 'poi',
          labelRu: 'Камень Тишины (акустический останец)',
          labelEn: 'Stone of Silence (Acoustic Monolith)',
          x: 395,
          y: getLakeCountryTerrainHeight(395, -20),
          z: -20,
          radius: 4.8,
          inspectRu: [
            'Отвесный известняковый останец посреди озера, где штиль отражает малейший шёпот с берегов.',
            'Если приложить ладонь к камню, ощущается ровное тёплое биение со стороны Карстового грота.',
          ],
          inspectEn: [
            'A sheer limestone monolith in mid-lake where calm water reflects the faintest shore whisper.',
            'Press a palm to the stone and you feel a steady warm pulse from the Karst Grotto.',
          ],
        },
        {
          id: 'ferry_to_alder_island',
          kind: 'poi',
          labelRu: 'Паром Водова → Остров Ольховый',
          labelEn: 'Vodov’s Cable Ferry → Alder Island',
          x: 151,
          y: 0.45,
          z: 26,
          radius: 4.2,
          localTravelTarget: {
            x: 280,
            z: 20,
            yaw: Math.PI * 0.5,
            requiresBoat: false,
            bannerRu: 'Переправа паромом → Остров Ольховый',
            bannerEn: 'Cable Ferry Crossing → Alder Island',
          },
        },
        {
          id: 'ferry_alder_to_boatyard',
          kind: 'poi',
          labelRu: 'Паром → Лодочная верфь Водова',
          labelEn: 'Cable Ferry → Vodov’s Boatyard',
          x: 277,
          y: 1.0,
          z: 20,
          radius: 4.2,
          localTravelTarget: {
            x: 146,
            z: 28,
            yaw: -Math.PI * 0.5,
            requiresBoat: false,
            bannerRu: 'Возвращение паромом → Лодочная верфь',
            bannerEn: 'Ferry Return → Vodov’s Boatyard',
          },
        },
        {
          id: 'boat_alder_to_silence',
          kind: 'poi',
          labelRu: 'Вёсельная лодка → Камень Тишины',
          labelEn: 'Rowboat → Stone of Silence',
          x: 304,
          y: 1.0,
          z: 14,
          radius: 4.2,
          localTravelTarget: {
            x: 386,
            z: -18,
            yaw: Math.PI * 0.35,
            requiresBoat: true,
            bannerRu: 'Вёсельная лодка → Камень Тишины',
            bannerEn: 'Rowboat Crossing → Stone of Silence',
            lockedRu: [
              'До Камня Тишины паромный трос не дотягивается — нужна собственная вёсельная лодка.',
              'Поговори с капитаном Арсением Водовым на верфи, чтобы получить ключи от лодки.',
            ],
            lockedEn: [
              'The ferry cable does not reach the Stone of Silence—you need your own rowboat.',
              'Talk to Captain Arseny Vodov at the boatyard to earn your skiff.',
            ],
          },
        },
        {
          id: 'boat_silence_to_grotto',
          kind: 'poi',
          labelRu: 'Вёсельная лодка → Карстовый грот',
          labelEn: 'Rowboat → Karst Grotto (Sunken Cape)',
          x: 403,
          y: 2.0,
          z: -15,
          radius: 4.5,
          localTravelTarget: {
            x: 458,
            z: 38,
            yaw: Math.PI * 0.5,
            requiresBoat: true,
            bannerRu: 'Вёсельная лодка → Карстовый грот',
            bannerEn: 'Rowboat Voyage → Karst Grotto',
          },
        },
        {
          id: 'boat_yard_to_grotto',
          kind: 'poi',
          labelRu: 'Вёсельная лодка → Карстовый грот',
          labelEn: 'Rowboat → Karst Grotto (Sunken Cape)',
          x: 148,
          y: 0.45,
          z: 31,
          radius: 3.8,
          localTravelTarget: {
            x: 458,
            z: 38,
            yaw: Math.PI * 0.5,
            requiresBoat: true,
            bannerRu: 'Вёсельная лодка → Карстовый грот',
            bannerEn: 'Rowboat Voyage → Karst Grotto',
            lockedRu: [
              'Без вёсельной лодки к Затонувшему мысу не подойти — сначала поговори с капитаном Водовым.',
            ],
            lockedEn: [
              'You cannot reach Sunken Cape without a rowboat—talk to Captain Vodov first.',
            ],
          },
        },
        {
          id: 'boat_grotto_to_boatyard',
          kind: 'poi',
          labelRu: 'Вернуться на лодке → Верфь Водова',
          labelEn: 'Row Back → Vodov’s Boatyard',
          x: 456,
          y: 0.35,
          z: 38,
          radius: 4.5,
          localTravelTarget: {
            x: 146,
            z: 28,
            yaw: -Math.PI * 0.5,
            requiresBoat: false,
            bannerRu: 'Возвращение на лодке → Верфь Водова',
            bannerEn: 'Rowboat Return → Vodov’s Boatyard',
          },
        },
      ];

      const npcLabels: Record<string, [string, string]> = {
        arseny_vodov: ['Поговорить с капитаном Водовым', 'Talk to Captain Vodov'],
        polina_zhemchugova: ['Поговорить с Полиной Жемчуговой', 'Talk to Polina Zhemchugova'],
        danila_shchukin: ['Поговорить с Данилой Щукиным', 'Talk to Danila Shchukin'],
        oksana_beregovaya: ['Поговорить с Оксаной Береговой', 'Talk to Oksana Beregovaya'],
      };

      for (const a of actors) {
        if (!a.rig.group.visible) continue;
        const [ruL, enL] = npcLabels[a.npcId] ?? [a.npcId, a.npcId];
        items.push({
          id: `npc_${a.npcId}`,
          kind: 'npc',
          npcId: a.npcId,
          labelRu: ruL,
          labelEn: enL,
          x: a.x,
          y: a.rig.group.position.y,
          z: a.z,
          radius: 3.3,
        });
      }

      for (const r of relicSpecs) {
        if (collected.includes(r.itemId)) continue;
        items.push({
          id: r.id,
          kind: 'collectible',
          collectionId: 'col_lake_relics',
          collectionItemId: r.itemId,
          labelRu: r.labelRu,
          labelEn: r.labelEn,
          x: r.x,
          y: Math.max(0.4, getLakeCountryTerrainHeight(r.x, r.z)),
          z: r.z,
          radius: 3.0,
          inspectRu: [...r.ru],
          inspectEn: [...r.en],
        });
      }

      return items;
    },
    update(dt, elapsed, uCtx) {
      lakeFoliage.update(elapsed);
      currentSeason = uCtx.world.time.season;
      const collected = uCtx.world.regions.R04_LAKE_COUNTRY.discoveredCollections.col_lake_relics ?? [];
      const lakeSlice = getLakeDiscoveryState(uCtx.world);
      const ruralSlice = getRuralLifeState(uCtx.world);
      const stillness = lakeSlice.stillness1700Active;

      // Seasonal water surface adaptation + dramatic dark-glass shift during 17:00 Stillness!
      if (stillness) {
        waterMesh.position.y = -0.04;
        waterMat.color.setHex(0x13222b);
        waterMat.roughness = 0.05;
        waterMat.metalness = 0.38;
        waterMat.opacity = 0.94;
        iceVeinMat.opacity = 0.55 + Math.sin(elapsed * 1.1) * 0.14;
      } else if (currentSeason === 'winter') {
        waterMesh.position.y = 0.04;
        waterMat.color.setHex(0x88b4c9);
        waterMat.roughness = 0.08;
        waterMat.metalness = 0.22;
        waterMat.opacity = 0.92;
        iceVeinMat.opacity = 0.35 + Math.sin(elapsed * 1.4) * 0.12;
      } else if (currentSeason === 'spring') {
        waterMesh.position.y = 0.32 + Math.sin(elapsed * 0.9) * 0.03;
        waterMat.color.setHex(0x3a7c96);
        waterMat.roughness = 0.16;
        waterMat.metalness = 0.22;
        waterMat.opacity = 0.88;
        iceVeinMat.opacity = 0;
      } else if (currentSeason === 'autumn') {
        waterMesh.position.y = -0.35 + Math.sin(elapsed * 0.7) * 0.02;
        waterMat.color.setHex(0x2e5e73);
        waterMat.roughness = 0.14;
        waterMat.metalness = 0.22;
        waterMat.opacity = 0.86;
        iceVeinMat.opacity = 0;
      } else {
        waterMesh.position.y = 0.0 + Math.sin(elapsed * 0.8) * 0.025;
        waterMat.color.setHex(0x3b768f);
        waterMat.roughness = 0.13;
        waterMat.metalness = 0.22;
        waterMat.opacity = 0.88;
        iceVeinMat.opacity = 0;
      }

      // Spin Oksana's anemometer (stops dead still during 17:00 Stillness!)
      if (!stillness) {
        anemometerPivot.rotation.y += dt * (2.2 + (uCtx.world.weather === 'rain' ? 2.4 : 0));
      }

      // Animate Phantom 17:00 Skiff gliding autonomously toward the Stone of Silence during 17:00 Stillness!
      const targetGlide = stillness ? 1 : 0;
      phantomSkiffGlideT += (targetGlide - phantomSkiffGlideT) * Math.min(1, dt * 0.35);
      dockedBoat.position.x = THREE.MathUtils.lerp(150, 376, phantomSkiffGlideT);
      dockedBoat.position.z = THREE.MathUtils.lerp(24.5, -16, phantomSkiffGlideT);
      dockedBoat.position.y =
        waterMesh.position.y + 0.02 + Math.sin(elapsed * (stillness ? 0.55 : 1.6)) * (stillness ? 0.012 : 0.04);
      dockedBoat.rotation.y = THREE.MathUtils.lerp(Math.PI * 0.35, Math.PI * 0.58, phantomSkiffGlideT);
      dockedBoat.rotation.z = Math.sin(elapsed * 1.3) * (stillness ? 0.008 : 0.03);

      // Update the 3 Shoreline Acoustic Buoys (vane pitch rotation, amber lock ring & directional lake beam!)
      for (const bId of ['buoy_vodov', 'buoy_danila', 'buoy_oksana'] as const) {
        const rig = buoyRigs[bId];
        const pitch = lakeSlice.buoyPitches[bId];
        const aligned = lakeSlice.buoyAligned[bId];
        rig.vanePivot.rotation.y = pitch * (Math.PI * 0.65) + Math.sin(elapsed * (stillness ? 0.3 : 1.2)) * 0.04;
        rig.bellMesh.rotation.z = Math.sin(elapsed * (aligned ? 3.2 : 1.1)) * (aligned ? 0.09 : 0.025);
        if (aligned) {
          rig.ringMat.color.setHex(0xffcf72);
          rig.ringMat.emissive.setHex(0xffa438);
          rig.ringMat.emissiveIntensity = 1.45 + Math.sin(elapsed * 3.2) * 0.35;
          rig.beamMat.opacity = stillness ? 0.48 : ruralSlice.amberLanternCharged ? 0.34 : 0.22;
        } else {
          rig.ringMat.color.setHex(ruralSlice.amberLanternCharged ? 0xd9c28a : 0x76b8c9);
          rig.ringMat.emissive.setHex(ruralSlice.amberLanternCharged ? 0x9c7b38 : 0x366c82);
          rig.ringMat.emissiveIntensity = ruralSlice.amberLanternCharged ? 0.85 : 0.45;
          rig.beamMat.opacity = 0;
        }
      }

      // Stone of Silence submerged karst rings & distant Watcher silhouette during rare 17:00 Stillness
      silenceRig.karstRingMat.opacity = stillness
        ? 0.58 + Math.sin(elapsed * 1.6) * 0.16
        : lakeSlice.alignedCount > 0
          ? 0.14 + lakeSlice.alignedCount * 0.08
          : 0.05;
      silenceRig.chimeBowlMat.emissiveIntensity = stillness
        ? 1.5 + Math.sin(elapsed * 2.4) * 0.35
        : lakeSlice.stoneResolution === 'warmth_answered'
          ? 0.95
          : 0.32;
      for (let kr = 0; kr < silenceRig.karstRings.length; kr++) {
        const ring = silenceRig.karstRings[kr];
        const pulse = 1 + Math.sin(elapsed * 1.35 - kr * 0.9) * 0.06;
        ring.scale.set(pulse, pulse, 1);
      }

      // Watcher silhouette stands motionless at mist edge during 17:00 Stillness and fades quietly if approached
      watcherGroup.visible = stillness;
      if (stillness) {
        const distToWatcher = Math.hypot(uCtx.playerX - watcherGroup.position.x, uCtx.playerZ - watcherGroup.position.z);
        const fade = THREE.MathUtils.clamp((distToWatcher - 10) / 14, 0, 0.78);
        watcherMistMat.opacity = fade;
        watcherGroup.lookAt(uCtx.playerX, watcherGroup.position.y, uCtx.playerZ);
      }

      for (const [itemId, mesh] of relicMeshes) {
        const gone = collected.includes(itemId);
        mesh.visible = !gone;
        if (!gone) {
          mesh.rotation.y = elapsed * 1.8;
        }
      }

      // Step all 4 canonical NPCs along their live schedules
      for (const a of actors) {
        const slot = resolveNpcScheduleSlot(a.npcId, uCtx.world.time, uCtx.world.weather);
        const inLake = slot.regionId === 'R04_LAKE_COUNTRY';
        a.rig.group.visible = inLake;
        if (!inLake) continue;
        stepRegionNpcActor(
          a,
          slot.position.x,
          slot.position.z,
          (gx, gz) => Math.max(0.25, getLakeCountryTerrainHeight(gx, gz)),
          dt,
          elapsed,
          uCtx.playerX,
          uCtx.playerZ,
          uCtx.speakingNpcId === a.npcId
        );
      }
    },
    getAtmosphere(world) {
      if (getLakeDiscoveryState(world).stillness1700Active) {
        return {
          skyColorHex: 0x263240,
          zenithColorHex: 0x121924,
          fogColorHex: 0x2c3844,
          fogDensity: 0.0086,
          sunIntensity: 0.42,
          ambientIntensity: 0.5,
          sunTintHex: 0xe6a86a,
          warmLanternStrength: 2.15,
        };
      }
      return computeRegionTimeAtmosphere(world, {
        daySkyHex: 0xa9cde6,
        dayZenithHex: 0x6291ba,
        fogColorHex: 0xc2d9e8,
        fogDensity: 0.0046,
        sunTintHex: 0xffe8c9,
      });
    },
    fillMinimapDots(playerX, playerZ, _world, out) {
      out.length = 0;
      const range = 175;
      const norm = (x: number, z: number) => ({
        nx: Math.max(-0.92, Math.min(0.92, (x - playerX) / range)),
        nz: Math.max(-0.92, Math.min(0.92, (z - playerZ) / range)),
      });
      out.push({ id: 'player', nx: 0, nz: 0, kind: 'player' });
      out.push({ id: 'tp_meadow', ...norm(64, 12), kind: 'mailbox' });
      out.push({ id: 'vodov_yard', ...norm(135, 32), kind: 'landmark' });
      out.push({ id: 'polina_kiln', ...norm(195, 165), kind: 'landmark' });
      out.push({ id: 'danila_pier', ...norm(350, 145), kind: 'pond' });
      out.push({ id: 'oksana_meteo', ...norm(320, -95), kind: 'landmark' });
      out.push({ id: 'alder_island', ...norm(290, 18), kind: 'pond' });
      out.push({ id: 'karst_grotto', ...norm(465, 38), kind: 'cellar' });
      for (const a of actors) {
        if (!a.rig.group.visible) continue;
        out.push({
          id: a.npcId,
          ...norm(a.x, a.z),
          kind: a.npcId === 'polina_zhemchugova' || a.npcId === 'oksana_beregovaya' ? 'mila' : 'pukhlya',
        });
      }
    },
    captureRuntimeSnapshot() {
      return {
        lastVisitedRegion: 'R04_LAKE_COUNTRY',
        season: currentSeason,
      };
    },
  };
}
