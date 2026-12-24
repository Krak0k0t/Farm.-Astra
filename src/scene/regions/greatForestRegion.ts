import * as THREE from 'three';
import type { MinimapDot } from '../../game/types';
import { resolveNpcScheduleSlot } from '../../world/npcRegistry';
import type { GlobalWorldState } from '../../world/types';
import type { RegionLoadContext } from '../../world/worldStreaming';
import { sharedTextureCache } from '../texturePipeline';
import {
  applyFoxPoseToRig,
  computeFoxPose,
  createCinematicFoxModel,
  createFoxAgent,
  stepFoxAgent,
  type FoxAgentState,
  type FoxPose,
  type FoxRig,
} from '../foxRig';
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

export const GREAT_FOREST_BOUNDS = {
  minX: -280,
  maxX: 115,
  minZ: -425,
  maxZ: -58,
} as const;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Center X coordinate of the winding Svetlushka River running north-to-south through Great Forest.
 */
export function getSvetlushkaRiverCenterX(z: number): number {
  return -22 + Math.sin(z * 0.019) * 30 + Math.cos(z * 0.008) * 10;
}

/**
 * Sloped multi-elevation Great Forest terrain:
 * - Southern meadow entrance (-28, -64) at Y ~ 4.2m
 * - Southwest Berezhki timber gate (-195, -152) at Y ~ 6.5m
 * - Carved Svetlushka River gorge dropping ~3.2m below adjacent banks
 * - Elevated Fox Ridge (-120, -120), Upper Springs Ruins (-245, -340), and Reverse Birches bowl (18, -365)
 * - Natural steep perimeter walls around non-gate borders
 */
export function getGreatForestTerrainHeight(x: number, z: number): number {
  // General northward slope rising toward Northern Lands
  const northT = smoothstep(-60, -420, z);
  let h = 4.2 + northT * 15.5 + Math.sin(x * 0.022) * 1.4 + Math.cos(z * 0.028) * 1.15;

  // Fox Ridge rocky outcrop (-120, -120)
  const dFox = Math.hypot(x + 120, z + 120);
  h += (1 - smoothstep(10, 32, dFox)) * 4.5;

  // Flat clearing around Fyodor's Charcoal Clearing (-165, -170)
  const dCharcoal = Math.hypot(x + 165, z + 170);
  if (dCharcoal < 26) {
    h = THREE.MathUtils.lerp(h, 8.2, 1 - smoothstep(11, 26, dCharcoal));
  }

  // Flat clearing around Efim's Lodge (-85, -195)
  const dEfim = Math.hypot(x + 85, z + 195);
  if (dEfim < 22) {
    h = THREE.MathUtils.lerp(h, 10.6, 1 - smoothstep(9, 22, dEfim));
  }

  // Shaded mossy basin around Aglaya's Cabin (42, -260) and Luminous Hollow (58, -295)
  const dAglaya = Math.hypot(x - 42, z + 260);
  if (dAglaya < 24) {
    h = THREE.MathUtils.lerp(h, 9.8, 1 - smoothstep(9, 24, dAglaya));
  }
  const dHollow = Math.hypot(x - 58, z + 295);
  if (dHollow < 22) {
    h -= (1 - smoothstep(6, 22, dHollow)) * 2.4;
  }

  // Flat glade inside Ring of Reverse Birches (18, -365)
  const dBirch = Math.hypot(x - 18, z + 365);
  if (dBirch < 24) {
    h = THREE.MathUtils.lerp(h, 15.2, 1 - smoothstep(10, 24, dBirch));
  }

  // Upper Springs Ruins plateau (-245, -340)
  const dRuins = Math.hypot(x + 245, z + 340);
  if (dRuins < 24) {
    h = THREE.MathUtils.lerp(h, 18.0, 1 - smoothstep(10, 24, dRuins));
  }

  // Smooth southern entrance (-28, -64) & southwest entrance (-195, -152)
  const dSouthGate = Math.hypot(x + 28, z + 64);
  if (dSouthGate < 22) {
    h = THREE.MathUtils.lerp(h, 4.2, 1 - smoothstep(8, 22, dSouthGate));
  }
  const dVillageGate = Math.hypot(x + 195, z + 152);
  if (dVillageGate < 22) {
    h = THREE.MathUtils.lerp(h, 6.5, 1 - smoothstep(8, 22, dVillageGate));
  }

  // Svetlushka River gorge carving (shallow gentle banks at bridge z ~ -215)
  const riverX = getSvetlushkaRiverCenterX(z);
  const distRiver = Math.abs(x - riverX);
  if (distRiver < 16 && z < -90) {
    const bankT = 1 - smoothstep(4.5, 16, distRiver);
    h -= bankT * 2.9;
  }

  // Natural perimeter ridge walls
  if (x < -264) h += smoothstep(-264, -284, x) * 9.5;
  if (x > 98) h += smoothstep(98, 118, x) * 9.0;
  if (z < -408) h += smoothstep(-408, -428, z) * 11.0;

  return h;
}

const FOREST_NPC_SPECS: readonly RegionNpcOutfitSpec[] = [
  {
    npcId: 'efim_voronov',
    heightMeters: 1.83,
    coatColor: 0x3f5440,
    trousersColor: 0x2f342d,
    hairColor: 0x4b4640,
    skinColor: 0xdcb290,
    hatColor: 0x334031,
    isBearded: true,
  },
  {
    npcId: 'aglaya_mokhovaya',
    heightMeters: 1.62,
    coatColor: 0x6f7d58,
    trousersColor: 0x4a4236,
    hairColor: 0xdad7d0,
    skinColor: 0xeac6ad,
    scarfColor: 0xb66c49,
  },
  {
    npcId: 'fyodor_smolin',
    heightMeters: 1.82,
    coatColor: 0x3d3835,
    trousersColor: 0x262425,
    hairColor: 0x382a22,
    skinColor: 0xd7ab89,
    apronColor: 0x4e423b,
    isBearded: true,
  },
];

function buildForestLogCabin(
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  yaw: number,
  wallHex: number,
  roofHex: number,
  windowMats: THREE.MeshStandardMaterial[]
): THREE.Group {
  const gy = getGreatForestTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, gy, z);
  g.rotation.y = yaw;

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5c605b, roughness: 0.96 });
  const logMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.92 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.88 });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffd584,
    emissive: new THREE.Color(0xffb84d),
    emissiveIntensity: 1.1,
    roughness: 0.25,
  });
  windowMats.push(winMat);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 2.8, d + 0.5), stoneMat);
  plinth.position.y = -1.0;
  g.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), logMat);
  body.position.y = 0.4 + h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Steep mossy northern forest roof
  const peak = h * 0.65;
  const slopeLen = Math.hypot(w * 0.6, peak);
  const angle = Math.atan2(peak, w * 0.6);
  for (const s of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.24, d + 1.4), roofMat);
    roof.position.set(s * w * 0.3, 0.4 + h + peak * 0.5, 0);
    roof.rotation.z = -s * angle;
    roof.castShadow = true;
    g.add(roof);
  }
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 0.16), winMat);
  win.position.set(w * 0.24, 0.4 + h * 0.55, d * 0.5 + 0.05);
  g.add(win);
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 2.05, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x3f2d1e, roughness: 0.9 })
  );
  door.position.set(-w * 0.18, 1.45, d * 0.5 + 0.05);
  g.add(door);

  return g;
}

export async function createGreatForestRegion(ctx: RegionLoadContext): Promise<PlayableRegionHandle> {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'Region_R03_GreatForest';

  const windowMats: THREE.MeshStandardMaterial[] = [];
  const glowingMushMats: THREE.MeshStandardMaterial[] = [];
  const emberLights: THREE.PointLight[] = [];
  const sporeOrbs: { mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number; phase: number }[] = [];
  const collidersBox: RegionColliderBox[] = [];
  const collidersCircle: RegionColliderCircle[] = [];

  // 1. Sculpted Sloped Ravine Forest Terrain (96x96 vertex-colored segments)
  const w = GREAT_FOREST_BOUNDS.maxX - GREAT_FOREST_BOUNDS.minX;
  const d = GREAT_FOREST_BOUNDS.maxZ - GREAT_FOREST_BOUNDS.minZ;
  const cx = (GREAT_FOREST_BOUNDS.minX + GREAT_FOREST_BOUNDS.maxX) * 0.5;
  const cz = (GREAT_FOREST_BOUNDS.minZ + GREAT_FOREST_BOUNDS.maxZ) * 0.5;

  const terrainGeo = new THREE.PlaneGeometry(w, d, 96, 92);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const uvAttr = terrainGeo.attributes.uv as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const wx = posAttr.getX(i) + cx;
    const wz = posAttr.getZ(i) + cz;
    const wy = getGreatForestTerrainHeight(wx, wz);
    posAttr.setXYZ(i, wx, wy, wz);
    uvAttr.setXY(i, wx * 0.14, wz * 0.14);

    const riverDist = Math.abs(wx - getSvetlushkaRiverCenterX(wz));
    const onTrailSouth = Math.hypot(wx + 28 + (wz + 64) * 0.35, 0) < 6 && wz > -205;
    const onTrailVillage = Math.abs((wx + 195) - (wz + 152) * -0.55) < 6 && wx < -80 && wz > -210;
    const inCharcoal = Math.hypot(wx + 165, wz + 170) < 16;
    const inHollow = Math.hypot(wx - 58, wz + 295) < 18;
    const inBirchRing = Math.hypot(wx - 18, wz + 365) < 18;

    if (riverDist < 6.5 && wz < -90) {
      tmpColor.setHex(0x4a5e5c);
    } else if (inCharcoal) {
      tmpColor.setHex(0x48423c);
    } else if (inHollow) {
      tmpColor.setHex(0x2f5448);
    } else if (inBirchRing) {
      tmpColor.setHex(0x889968);
    } else if (onTrailSouth || onTrailVillage) {
      tmpColor.setHex(0x866f53);
    } else if (wy > 16) {
      tmpColor.setHex(0x4a6345);
    } else {
      tmpColor.setHex(0x3f5e3e);
    }
    const noise = Math.sin(wx * 0.17 + wz * 0.13) * 0.045;
    colors[i * 3] = Math.max(0, Math.min(1, tmpColor.r + noise));
    colors[i * 3 + 1] = Math.max(0, Math.min(1, tmpColor.g + noise));
    colors[i * 3 + 2] = Math.max(0, Math.min(1, tmpColor.b + noise));
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();
  const procTex =
    typeof document !== 'undefined' ? sharedTextureCache.acquireProceduralSetSync(4).textures : null;
  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: procTex?.grassColor ?? null,
      bumpMap: procTex?.grassBump ?? null,
      bumpScale: 0.14,
      roughness: 0.95,
    })
  );
  terrainMesh.receiveShadow = true;
  rootGroup.add(terrainMesh);

  // 2. Winding Svetlushka River ribbon + Wooden Footbridge at z = -215
  const riverSegs = 48;
  const riverPositions: number[] = [];
  const riverIndices: number[] = [];
  for (let i = 0; i <= riverSegs; i++) {
    const z = -95 - (i / riverSegs) * 320;
    const rx = getSvetlushkaRiverCenterX(z);
    const ry = getGreatForestTerrainHeight(rx, z) + 0.95;
    riverPositions.push(rx - 5.2, ry, z, rx + 5.2, ry, z);
    if (i < riverSegs) {
      const a = i * 2;
      riverIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const riverGeo = new THREE.BufferGeometry();
  riverGeo.setAttribute('position', new THREE.Float32BufferAttribute(riverPositions, 3));
  riverGeo.setIndex(riverIndices);
  riverGeo.computeVertexNormals();
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x3b8698,
    roughness: 0.18,
    metalness: 0.25,
    transparent: true,
    opacity: 0.86,
  });
  const riverMesh = new THREE.Mesh(riverGeo, riverMat);
  rootGroup.add(riverMesh);

  // Timber footbridge over Svetlushka at z = -215
  const bridgeZ = -215;
  const bridgeX = getSvetlushkaRiverCenterX(bridgeZ);
  const bridgeY = getGreatForestTerrainHeight(bridgeX + 10, bridgeZ) + 0.2;
  const bridgeWoodMat = new THREE.MeshStandardMaterial({ color: 0x6b4c32, roughness: 0.9 });
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(bridgeX, bridgeY, bridgeZ);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(16, 0.35, 3.6), bridgeWoodMat);
  deck.castShadow = true;
  deck.receiveShadow = true;
  bridgeGroup.add(deck);
  for (const sz of [-1.65, 1.65]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(16, 0.14, 0.14), bridgeWoodMat);
    rail.position.set(0, 1.05, sz);
    bridgeGroup.add(rail);
    for (let px = -7; px <= 7; px += 3.5) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.3, 6), bridgeWoodMat);
      post.position.set(px, 0.55, sz);
      bridgeGroup.add(post);
    }
  }
  rootGroup.add(bridgeGroup);

  // 3. Key Forest Buildings & Structures
  // Efim's Forester Lodge (-85, -195)
  rootGroup.add(buildForestLogCabin(-85, -195, 7.6, 3.8, 6.2, 0.35, 0x6b4d35, 0x3b4d39, windowMats));
  collidersBox.push({ minX: -89.4, maxX: -80.6, minZ: -198.6, maxZ: -191.4 });

  // Aglaya's Mycology Cabin (42, -260)
  rootGroup.add(buildForestLogCabin(42, -260, 6.8, 3.5, 5.8, -0.5, 0x7b6548, 0x4b5c43, windowMats));
  collidersBox.push({ minX: 38, maxX: 46, minZ: -263.5, maxZ: -256.5 });

  // Fyodor's Smoldering Charcoal Clearing (-165, -170): 3 domed earthen charcoal kilns with glowing embers
  const kilnMat = new THREE.MeshStandardMaterial({ color: 0x3f3a36, roughness: 0.96 });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xff6e24,
    emissive: new THREE.Color(0xff5a12),
    emissiveIntensity: 2.0,
    roughness: 0.4,
  });
  const kilnOffsets = [
    [-168, -174],
    [-159, -166],
    [-172, -163],
  ];
  for (const [kx, kz] of kilnOffsets) {
    const ky = getGreatForestTerrainHeight(kx, kz);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.3, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), kilnMat);
    dome.position.set(kx, ky - 0.1, kz);
    dome.castShadow = true;
    rootGroup.add(dome);
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.3, 8), emberMat);
    vent.position.set(kx, ky + 0.35, kz + 1.9);
    rootGroup.add(vent);
    collidersCircle.push({ x: kx, z: kz, r: 2.4 });
  }
  const charcoalLight = new THREE.PointLight(0xff7728, 3.0, 22);
  charcoalLight.position.set(-165, getGreatForestTerrainHeight(-165, -170) + 2.4, -170);
  rootGroup.add(charcoalLight);
  emberLights.push(charcoalLight);

  // 4. Ruins of Upper Springs (1841–1848) at (-245, -340): Mossy stone walls + collapsed brick stove + spring
  const ruinY = getGreatForestTerrainHeight(-245, -340);
  const ruinStoneMat = new THREE.MeshStandardMaterial({ color: 0x676b64, roughness: 0.96 });
  const wallSpecs = [
    { x: -249, z: -340, w: 0.7, h: 2.6, d: 8.4 },
    { x: -245, z: -344, w: 8.2, h: 2.2, d: 0.7 },
    { x: -241, z: -338, w: 0.7, h: 1.5, d: 5.2 },
  ];
  for (const ws of wallSpecs) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(ws.w, ws.h, ws.d), ruinStoneMat);
    wall.position.set(ws.x, ruinY + ws.h * 0.45, ws.z);
    wall.castShadow = true;
    rootGroup.add(wall);
  }
  // Spring basin 1841
  const springBasin = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.3, 0.65, 14),
    ruinStoneMat
  );
  springBasin.position.set(-244, ruinY + 0.25, -335);
  rootGroup.add(springBasin);
  const springWater = new THREE.Mesh(
    new THREE.CircleGeometry(1.75, 14),
    new THREE.MeshStandardMaterial({ color: 0x66c4cc, emissive: 0x1a4a52, emissiveIntensity: 0.45, roughness: 0.15 })
  );
  springWater.rotation.x = -Math.PI / 2;
  springWater.position.set(-244, ruinY + 0.6, -335);
  rootGroup.add(springWater);

  // 5. Ring of Reverse Birches (18, -365) — 14 pale birches leaning inward around an ancient mossy boundary stone!
  const birchRingCenterY = getGreatForestTerrainHeight(18, -365);
  const paleBarkMat = new THREE.MeshStandardMaterial({ color: 0xedeae2, roughness: 0.84 });
  const goldenLeafMat = new THREE.MeshStandardMaterial({ color: 0xd0b86c, roughness: 0.86 });
  for (let b = 0; b < 14; b++) {
    const ang = (b / 14) * Math.PI * 2;
    const rad = 12.5 + (b % 2) * 1.4;
    const bx = 18 + Math.cos(ang) * rad;
    const bz = -365 + Math.sin(ang) * rad;
    const by = getGreatForestTerrainHeight(bx, bz);
    const tree = new THREE.Group();
    tree.position.set(bx, by, bz);
    // Subtle inward lean toward the center of the ring!
    tree.rotation.set(Math.sin(ang) * -0.16, -ang, Math.cos(ang) * 0.16);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 9.2, 7), paleBarkMat);
    trunk.position.y = 4.5;
    trunk.castShadow = true;
    tree.add(trunk);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 1), goldenLeafMat);
    crown.position.y = 9.0;
    tree.add(crown);
    rootGroup.add(tree);
  }
  const ringStone = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.45, 0),
    new THREE.MeshStandardMaterial({ color: 0x6f7a6c, roughness: 0.94 })
  );
  ringStone.scale.set(1.0, 1.5, 0.85);
  ringStone.position.set(18, birchRingCenterY + 1.1, -365);
  rootGroup.add(ringStone);

  // 6. Luminous Spore Hollow (58, -295) — Bioluminescent mushrooms + floating spore orbs!
  const mushGlowMat = new THREE.MeshStandardMaterial({
    color: 0x8ef5dc,
    emissive: new THREE.Color(0x42e0c4),
    emissiveIntensity: 1.8,
    roughness: 0.3,
  });
  glowingMushMats.push(mushGlowMat);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0xd9e8df, roughness: 0.8 });
  for (let m = 0; m < 18; m++) {
    const ang = m * 2.399;
    const rad = 2.0 + Math.sqrt(m) * 2.7;
    const mx = 58 + Math.cos(ang) * rad;
    const mz = -295 + Math.sin(ang) * rad;
    const my = getGreatForestTerrainHeight(mx, mz);
    const sc = 0.65 + (m % 4) * 0.22;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * sc, 0.14 * sc, 0.75 * sc, 6), stemMat);
    stem.position.set(mx, my + 0.36 * sc, mz);
    rootGroup.add(stem);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.45 * sc, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), mushGlowMat);
    cap.position.set(mx, my + 0.72 * sc, mz);
    rootGroup.add(cap);
  }
  const hollowLight = new THREE.PointLight(0x4ce8ce, 2.4, 24);
  hollowLight.position.set(58, getGreatForestTerrainHeight(58, -295) + 2.8, -295);
  rootGroup.add(hollowLight);
  emberLights.push(hollowLight);

  // Floating spore orbs in Luminous Hollow & Reverse Birches
  const orbMat = new THREE.MeshBasicMaterial({ color: 0x9efae2, transparent: true, opacity: 0.75 });
  const orbGeo = new THREE.SphereGeometry(0.13, 6, 6);
  for (let s = 0; s < 16; s++) {
    const inBirches = s >= 8;
    const cxOrb = inBirches ? 18 : 58;
    const czOrb = inBirches ? -365 : -295;
    const ox = cxOrb + Math.cos(s * 1.4) * (4 + (s % 5) * 1.8);
    const oz = czOrb + Math.sin(s * 1.4) * (4 + (s % 5) * 1.8);
    const oy = getGreatForestTerrainHeight(ox, oz) + 1.4 + (s % 3) * 0.8;
    const orb = new THREE.Mesh(orbGeo, orbMat);
    orb.position.set(ox, oy, oz);
    rootGroup.add(orb);
    sporeOrbs.push({ mesh: orb, baseX: ox, baseY: oy, baseZ: oz, phase: s * 0.9 });
  }

  // 7. Diverse Multi-Species Forest Flora (InstancedMesh: Dark Spruces, Tall Red-Barked Pines, Mossy Boulders!)
  const spruces: { x: number; z: number; s: number }[] = [];
  const tallPines: { x: number; z: number; s: number }[] = [];
  const boulders: { x: number; z: number; s: number }[] = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < 420; i++) {
    const h1 = Math.abs(Math.sin(i * 37.91 + 0.8) * 10000) % 1;
    const h2 = Math.abs(Math.sin(i * 63.17 + 4.3) * 10000) % 1;
    const tx = GREAT_FOREST_BOUNDS.minX + 8 + h1 * (w - 16);
    const tz = GREAT_FOREST_BOUNDS.minZ + 8 + h2 * (d - 16);

    // Keep paths, river channel, clearings, cabins, and glades open
    if (Math.abs(tx - getSvetlushkaRiverCenterX(tz)) < 9.5) continue;
    if (Math.hypot(tx + 85, tz + 195) < 15) continue;
    if (Math.hypot(tx - 42, tz + 260) < 15) continue;
    if (Math.hypot(tx + 165, tz + 170) < 20) continue;
    if (Math.hypot(tx - 18, tz + 365) < 22) continue;
    if (Math.hypot(tx + 245, tz + 340) < 16) continue;
    if (Math.hypot(tx - 58, tz + 295) < 14) continue;
    if (Math.hypot(tx + 28, tz + 64) < 14 || Math.hypot(tx + 195, tz + 152) < 14) continue;
    if (Math.hypot(tx + 120, tz + 120) < 12) continue;

    if (i % 5 === 0) {
      boulders.push({ x: tx, z: tz, s: 0.7 + h1 * 1.4 });
    } else if (i % 2 === 0) {
      spruces.push({ x: tx, z: tz, s: 0.85 + h2 * 0.8 });
    } else {
      tallPines.push({ x: tx, z: tz, s: 0.9 + h1 * 0.85 });
    }
  }

  // Tall Dark Spruces (2-tier crowns)
  const spruceTrunk = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.18, 0.34, 7.2, 6),
    new THREE.MeshStandardMaterial({ color: 0x453123, roughness: 0.94 }),
    Math.max(1, spruces.length)
  );
  const spruceLow = new THREE.InstancedMesh(
    new THREE.ConeGeometry(3.2, 7.4, 7),
    new THREE.MeshStandardMaterial({ color: 0x264431, roughness: 0.92 }),
    Math.max(1, spruces.length)
  );
  const spruceTop = new THREE.InstancedMesh(
    new THREE.ConeGeometry(2.1, 6.2, 7),
    new THREE.MeshStandardMaterial({ color: 0x2f533c, roughness: 0.9 }),
    Math.max(1, spruces.length)
  );
  spruces.forEach((t, i) => {
    const ty = getGreatForestTerrainHeight(t.x, t.z);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.setScalar(t.s);
    dummy.position.set(t.x, ty + 3.4 * t.s, t.z);
    dummy.updateMatrix();
    spruceTrunk.setMatrixAt(i, dummy.matrix);
    dummy.position.set(t.x, ty + 6.4 * t.s, t.z);
    dummy.updateMatrix();
    spruceLow.setMatrixAt(i, dummy.matrix);
    dummy.position.set(t.x, ty + 10.6 * t.s, t.z);
    dummy.updateMatrix();
    spruceTop.setMatrixAt(i, dummy.matrix);
  });
  spruceTrunk.instanceMatrix.needsUpdate = true;
  spruceLow.instanceMatrix.needsUpdate = true;
  spruceTop.instanceMatrix.needsUpdate = true;
  rootGroup.add(spruceTrunk, spruceLow, spruceTop);

  // Red-barked Tall Scots Pines (high canopy crowns creating light shafts!)
  const pineTrunk = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.2, 0.32, 11.0, 6),
    new THREE.MeshStandardMaterial({ color: 0x8a5236, roughness: 0.9 }),
    Math.max(1, tallPines.length)
  );
  const pineCanopy = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(3.1, 1),
    new THREE.MeshStandardMaterial({ color: 0x3b6240, roughness: 0.88 }),
    Math.max(1, tallPines.length)
  );
  tallPines.forEach((t, i) => {
    const ty = getGreatForestTerrainHeight(t.x, t.z);
    dummy.rotation.set(0, i * 1.3, 0);
    dummy.scale.set(t.s, t.s, t.s);
    dummy.position.set(t.x, ty + 5.2 * t.s, t.z);
    dummy.updateMatrix();
    pineTrunk.setMatrixAt(i, dummy.matrix);
    dummy.position.set(t.x, ty + 10.9 * t.s, t.z);
    dummy.scale.set(t.s * 1.15, t.s * 0.65, t.s * 1.15);
    dummy.updateMatrix();
    pineCanopy.setMatrixAt(i, dummy.matrix);
  });
  pineTrunk.instanceMatrix.needsUpdate = true;
  pineCanopy.instanceMatrix.needsUpdate = true;
  rootGroup.add(pineTrunk, pineCanopy);

  // Mossy Boulders & Fox Ridge Granite Outcrop
  const boulderInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1.15, 0),
    new THREE.MeshStandardMaterial({ color: 0x61695f, roughness: 0.95 }),
    Math.max(1, boulders.length + 3)
  );
  boulders.forEach((b, i) => {
    const by = getGreatForestTerrainHeight(b.x, b.z);
    dummy.position.set(b.x, by + 0.45 * b.s, b.z);
    dummy.rotation.set(i * 0.3, i * 0.8, i * 0.2);
    dummy.scale.set(b.s * 1.25, b.s * 0.72, b.s);
    dummy.updateMatrix();
    boulderInst.setMatrixAt(i, dummy.matrix);
  });
  // Fox Ridge Granite Overhang (-120, -120)
  const foxRidgeRocks: [number, number, number][] = [
    [-122, -123, 2.8],
    [-117, -121, 2.2],
    [-125, -118, 1.9],
  ];
  foxRidgeRocks.forEach(([rx, rz, rs], idx) => {
    const ry = getGreatForestTerrainHeight(rx, rz);
    dummy.position.set(rx, ry + rs * 0.5, rz);
    dummy.rotation.set(0.1, idx * 1.1, 0);
    dummy.scale.set(rs * 1.3, rs * 0.85, rs);
    dummy.updateMatrix();
    boulderInst.setMatrixAt(boulders.length + idx, dummy.matrix);
  });
  boulderInst.instanceMatrix.needsUpdate = true;
  rootGroup.add(boulderInst);

  // 8. Physical Transition Signposts matching WORLD_REGISTRY
  rootGroup.add(
    buildTransitionSignpost(-28, getGreatForestTerrainHeight(-28, -64), -64, Math.PI, 0xffe49e)
  );
  rootGroup.add(
    buildTransitionSignpost(-195, getGreatForestTerrainHeight(-195, -152), -152, Math.PI, 0xc7e0ff)
  );

  // 9. 3 Human Forest Residents (Efim, Aglaya, Fyodor) + Alpha Vixen procedural fox wildlife AI!
  const actors: LiveRegionNpcActor[] = [];
  for (const spec of FOREST_NPC_SPECS) {
    const slot = resolveNpcScheduleSlot(spec.npcId, ctx.world.time, ctx.world.weather);
    const sx = slot.regionId === 'R03_GREAT_FOREST' ? slot.position.x : -85;
    const sz = slot.regionId === 'R03_GREAT_FOREST' ? slot.position.z : -195;
    const sy = getGreatForestTerrainHeight(sx, sz);
    const actor = buildRegionNpcActor(spec, sx, sy, sz);
    rootGroup.add(actor.rig.group);
    actors.push(actor);
  }

  // Alpha Vixen ("Рыжая с белым ухом") using Task 01 createCinematicFoxModel + real 6-state wildlife AI!
  const foxRig: FoxRig = createCinematicFoxModel(ctx.world.time.season === 'winter');
  const foxHomeX = -118;
  const foxHomeZ = -118;
  const foxState: FoxAgentState = createFoxAgent(foxHomeX, foxHomeZ, 20, 17);
  const foxPoseOut: FoxPose = computeFoxPose(foxState, 0, foxHomeX, foxHomeZ);
  foxRig.group.position.set(foxHomeX, getGreatForestTerrainHeight(foxHomeX, foxHomeZ), foxHomeZ);
  rootGroup.add(foxRig.group);

  // Collectible markers for Aglaya's Atlas (`col_aglaya_atlas`)
  const atlasGlowMat = new THREE.MeshStandardMaterial({
    color: 0x9cf7de,
    emissive: new THREE.Color(0x40dfc0),
    emissiveIntensity: 1.5,
    roughness: 0.3,
  });
  const atlasMarkers: { itemId: string; mesh: THREE.Mesh }[] = [
    { itemId: 'atlas_luminous_spore', mesh: new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), atlasGlowMat) },
    { itemId: 'atlas_reverse_birch_moss', mesh: new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), atlasGlowMat) },
    { itemId: 'atlas_upper_springs_chronicle', mesh: new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), atlasGlowMat) },
  ];
  const atlasPositions: [number, number][] = [
    [58, -295],
    [18, -365],
    [-245, -340],
  ];
  atlasMarkers.forEach((am, idx) => {
    const [ax, az] = atlasPositions[idx];
    am.mesh.position.set(ax, getGreatForestTerrainHeight(ax, az) + 0.8, az);
    rootGroup.add(am.mesh);
  });

  const staticInteractables: RegionInteractable[] = [
    {
      id: 'tp_forest_to_meadow',
      kind: 'transition',
      transitionId: 'tp_forest_to_meadow',
      labelRu: 'Вернуться на Тихую Поляну (R01)',
      labelEn: 'Return to Quiet Meadow (R01)',
      x: -28,
      y: getGreatForestTerrainHeight(-28, -64),
      z: -64,
      radius: 4.5,
    },
    {
      id: 'tp_forest_to_village',
      kind: 'transition',
      transitionId: 'tp_forest_to_village',
      labelRu: 'Спуститься в Старую деревню (R02)',
      labelEn: 'Descend to Old Village (R02)',
      x: -195,
      y: getGreatForestTerrainHeight(-195, -152),
      z: -152,
      radius: 4.5,
    },
    {
      id: 'poi_luminous_hollow',
      kind: 'collectible',
      collectionId: 'col_aglaya_atlas',
      collectionItemId: 'atlas_luminous_spore',
      eventId: 'evt_forest_glowing_spores',
      labelRu: 'Светящаяся грибная лощина (Атлас Аглаи)',
      labelEn: 'Luminous Spore Hollow (Aglaya’s Atlas)',
      x: 58,
      y: getGreatForestTerrainHeight(58, -295),
      z: -295,
      radius: 4.6,
      inspectRu: [
        'Шляпки редких долинских грибов мягко светятся бирюзовым теплом прямо над жилой корневой сети.',
        'Вы бережно собираете образец биолюминесцентных спор для «Атласа Аглаи» — основа будущего защитного настоя для Галереи корней.',
      ],
      inspectEn: [
        'Caps of rare valley fungi glow soft turquoise directly above a live root-memory vein.',
        'You carefully gather a bioluminescent spore sample for Aglaya’s Atlas—the basis of a calming tincture for Root Gallery.',
      ],
    },
    {
      id: 'poi_reverse_birches',
      kind: 'collectible',
      collectionId: 'col_aglaya_atlas',
      collectionItemId: 'atlas_reverse_birch_moss',
      secretId: 'forest_reverse_birches_compass',
      labelRu: 'Кольцо обратных берёз (аномалия и мох)',
      labelEn: 'Ring of Reverse Birches (Anomaly & Moss)',
      x: 18,
      y: getGreatForestTerrainHeight(18, -365),
      z: -365,
      radius: 5.0,
      inspectRu: [
        'Четырнадцать белых берёз наклонены внутрь круга, а карманный компас здесь упрямо поворачивается на юг — ровно к погребу Тихой Поляны.',
        'Со ствола у центрального камня вы снимаете редкий серебристый лишайник памяти для Атласа Аглаи.',
      ],
      inspectEn: [
        'Fourteen white birches lean gently inward while any compass needle turns stubbornly south—straight toward Aunt Ro’s cellar.',
        'From the central stone you gather rare silver memory-lichen for Aglaya’s Atlas.',
      ],
    },
    {
      id: 'poi_upper_springs_ruins',
      kind: 'collectible',
      collectionId: 'col_aglaya_atlas',
      collectionItemId: 'atlas_upper_springs_chronicle',
      secretId: 'forest_chronicle_1848',
      labelRu: 'Руины Верхних Ключей 1841–1848 гг. (тайник)',
      labelEn: 'Upper Springs Ruins 1841–1848 (Hidden Cache)',
      x: -245,
      y: getGreatForestTerrainHeight(-245, -340),
      z: -340,
      radius: 5.0,
      inspectRu: [
        'Под обрушенной кладкой печи лежит медная шкатулка 1848 года: «Земля в котловине помнит добро, но если уйти без прощания, она зовёт назад».',
        'У живого родника 1841 года растёт дикий розовый мох — старейший родственник розовой рассады из теплицы тётушки Ро.',
      ],
      inspectEn: [
        'Beneath collapsed hearth bricks lies an 1848 copper box: "Valley loam remembers kindness, yet whoever leaves without farewell is called back."',
        'Beside the 1841 spring grows wild pink moss—an ancient cousin of the pink seedlings inside Aunt Ro’s greenhouse.',
      ],
    },
    {
      id: 'poi_fox_ridge_stash',
      kind: 'secret',
      secretId: 'forest_fox_1994_trinkets',
      eventId: 'evt_forest_fox_trail',
      labelRu: 'Лисья грива — тайник Рыжей с белым ухом',
      labelEn: 'Fox Ridge — White-Eared Vixen’s Stash',
      x: -120,
      y: getGreatForestTerrainHeight(-120, -120),
      z: -120,
      radius: 4.5,
      inspectRu: [
        'Под гранитным козырьком блестят вещи, которые рыжие лисы годами стаскивали с лесных троп: латунная пуговица кондуктора, обломок расчёски и ключ-бирка «17:00».',
        'Лиска-Вожак наблюдает со скалы спокойно и без страха — лес принимает тех, кто идёт тихо.',
      ],
      inspectEn: [
        'Beneath the granite overhang glint trinkets gathered by red foxes over decades: a conductor’s brass button, a comb, and a tag stamped "17:00."',
        'The Alpha Vixen watches calmly from the stone—this forest welcomes those who walk gently.',
      ],
    },
    {
      id: 'poi_charcoal_kilns',
      kind: 'poi',
      labelRu: 'Угольная поляна Фёдора Смолина',
      labelEn: 'Fyodor’s Smoldering Charcoal Clearing',
      x: -165,
      y: getGreatForestTerrainHeight(-165, -170),
      z: -170,
      radius: 4.8,
      inspectRu: [
        'Три купольные угольные кучи тлеют ровным тёплым жаром, пахнет берёзовым дымом и смолой.',
        'На чурбаке лежит записка Фёдора: «Если полые берёзы на севере начинают шептать — не слушай, подкинь сухого жару».',
      ],
      inspectEn: [
        'Three domed earthen charcoal kilns glow with steady warmth, smelling of birch smoke and pine resin.',
        'Pinned to a chopping block is Fyodor’s note: "If the hollow birches north start whispering, pay no mind—feed the live coals."',
      ],
    },
  ];

  let discoveredSpecimens = Number(ctx.regionState.runtimeSnapshot.discoveredSpecimens ?? 0);

  return {
    regionId: 'R03_GREAT_FOREST',
    rootGroup,
    activeNpcIds: ['efim_voronov', 'aglaya_mokhovaya', 'fyodor_smolin', 'alpha_vixen'],
    bounds: GREAT_FOREST_BOUNDS,
    getTerrainHeight: getGreatForestTerrainHeight,
    resolveCollision(x, z, playerRadius, out) {
      resolveStandardRegionCollisions(x, z, playerRadius, GREAT_FOREST_BOUNDS, collidersBox, collidersCircle, out);
    },
    getInteractables(world) {
      const collected = world.regions.R03_GREAT_FOREST.discoveredCollections.col_aglaya_atlas ?? [];
      const items: RegionInteractable[] = [];
      for (const st of staticInteractables) {
        if (st.collectionItemId && collected.includes(st.collectionItemId)) continue;
        items.push(st);
      }
      for (const actor of actors) {
        if (!actor.rig.group.visible) continue;
        const labelMap: Record<string, [string, string]> = {
          efim_voronov: ['Поговорить с лесником Ефимом', 'Talk to Forester Efim'],
          aglaya_mokhovaya: ['Поговорить с Аглаей Моховой', 'Talk to Aglaya Mokhovaya'],
          fyodor_smolin: ['Поговорить с Фёдором Смолиным', 'Talk to Fyodor Smolin'],
        };
        const [ru, en] = labelMap[actor.npcId] ?? [actor.npcId, actor.npcId];
        items.push({
          id: `npc_${actor.npcId}`,
          kind: 'npc',
          npcId: actor.npcId,
          labelRu: ru,
          labelEn: en,
          x: actor.x,
          y: getGreatForestTerrainHeight(actor.x, actor.z),
          z: actor.z,
          radius: 3.6,
        });
      }
      // Alpha Vixen interactive encounter!
      items.push({
        id: 'npc_alpha_vixen',
        kind: 'npc',
        npcId: 'alpha_vixen',
        labelRu: 'Понаблюдать за Лиской-Вожаком',
        labelEn: 'Observe the Alpha Vixen',
        x: foxState.x,
        y: getGreatForestTerrainHeight(foxState.x, foxState.z),
        z: foxState.z,
        radius: 4.5,
      });
      return items;
    },
    update(dt, elapsed, uCtx) {
      const atmo = computeRegionTimeAtmosphere(uCtx.world, {
        daySkyHex: 0x9bb8b0,
        dayZenithHex: 0x527572,
        fogDensity: 0.0055,
        fogColorHex: 0x8ea99e,
        sunTintHex: 0xffe9c2,
      });

      const isNightOrWet =
        uCtx.world.time.minuteOfDay >= 1040 ||
        uCtx.world.time.minuteOfDay < 360 ||
        uCtx.world.weather === 'rain' ||
        uCtx.world.weather === 'morning_fog';
      const glowBoost = (isNightOrWet ? 2.4 : 1.0) + uCtx.world.rootMemory.driftLevel * 1.1;

      for (let i = 0; i < windowMats.length; i++) {
        windowMats[i].emissiveIntensity = atmo.warmLanternStrength * 0.95;
      }
      for (let i = 0; i < glowingMushMats.length; i++) {
        glowingMushMats[i].emissiveIntensity = glowBoost * (0.85 + Math.sin(elapsed * 2.2) * 0.2);
      }
      for (let i = 0; i < emberLights.length; i++) {
        emberLights[i].intensity = (i === 0 ? 2.8 + Math.sin(elapsed * 8.4) * 0.35 : 1.6 * glowBoost);
      }

      // Gently drift luminous spores & golden pollen
      for (let i = 0; i < sporeOrbs.length; i++) {
        const sp = sporeOrbs[i];
        sp.mesh.position.set(
          sp.baseX + Math.sin(elapsed * 0.7 + sp.phase) * 0.9,
          sp.baseY + Math.sin(elapsed * 1.25 + sp.phase) * 0.45,
          sp.baseZ + Math.cos(elapsed * 0.65 + sp.phase) * 0.9
        );
      }

      // Hide collected Atlas specimens
      const collected = uCtx.world.regions.R03_GREAT_FOREST.discoveredCollections.col_aglaya_atlas ?? [];
      for (let i = 0; i < atlasMarkers.length; i++) {
        const am = atlasMarkers[i];
        const found = collected.includes(am.itemId);
        am.mesh.visible = !found;
        if (!found) {
          am.mesh.rotation.y = elapsed * 1.4 + i;
          am.mesh.position.y = getGreatForestTerrainHeight(atlasPositions[i][0], atlasPositions[i][1]) + 0.8 + Math.sin(elapsed * 2.5 + i) * 0.12;
        }
      }

      // Execute real schedules for Efim, Aglaya, Fyodor
      for (let i = 0; i < actors.length; i++) {
        const actor = actors[i];
        const slot = resolveNpcScheduleSlot(actor.npcId, uCtx.world.time, uCtx.world.weather);
        const inForest = slot.regionId === 'R03_GREAT_FOREST';
        actor.rig.group.visible = inForest;
        if (!inForest) continue;
        stepRegionNpcActor(
          actor,
          slot.position.x + Math.cos(i * 1.9) * 2.2,
          slot.position.z + Math.sin(i * 1.9) * 2.2,
          getGreatForestTerrainHeight,
          dt,
          elapsed,
          uCtx.playerX,
          uCtx.playerZ,
          uCtx.speakingNpcId === actor.npcId
        );
      }

      // Autonomous 6-state wildlife AI for Alpha Vixen!
      stepFoxAgent(
        foxState,
        dt,
        elapsed,
        uCtx.playerX,
        uCtx.playerZ,
        uCtx.playerSpeed,
        (rx: number, rz: number) => Math.abs(rx - getSvetlushkaRiverCenterX(rz)) < 7.5
      );
      computeFoxPose(foxState, elapsed, uCtx.playerX, uCtx.playerZ, foxPoseOut);
      const fy = getGreatForestTerrainHeight(foxState.x, foxState.z);
      const fwdX = Math.sin(foxState.yaw) * 0.45;
      const fwdZ = Math.cos(foxState.yaw) * 0.45;
      const slopePitch = Math.atan2(fy - getGreatForestTerrainHeight(foxState.x + fwdX, foxState.z + fwdZ), 0.45);
      const slopeRoll = Math.atan2(getGreatForestTerrainHeight(foxState.x + fwdZ, foxState.z - fwdX) - fy, 0.45);
      foxRig.group.position.set(foxState.x, fy, foxState.z);
      foxRig.group.rotation.y = foxState.yaw;
      applyFoxPoseToRig(foxRig, foxPoseOut, slopePitch, slopeRoll, dt);

      discoveredSpecimens = Math.max(discoveredSpecimens, collected.length);
    },
    getAtmosphere(world) {
      return computeRegionTimeAtmosphere(world, {
        daySkyHex: 0x9bb8b0,
        dayZenithHex: 0x527572,
        fogDensity: 0.0055,
        fogColorHex: 0x8ea99e,
        sunTintHex: 0xffe9c2,
      });
    },
    fillMinimapDots(playerX, playerZ, _world, out) {
      out.length = 0;
      const midX = (GREAT_FOREST_BOUNDS.minX + GREAT_FOREST_BOUNDS.maxX) * 0.5;
      const midZ = (GREAT_FOREST_BOUNDS.minZ + GREAT_FOREST_BOUNDS.maxZ) * 0.5;
      const halfSpan = 195;
      const norm = (x: number, z: number) => ({
        nx: Math.max(-0.92, Math.min(0.92, (x - midX) / halfSpan)),
        nz: Math.max(-0.92, Math.min(0.92, (z - midZ) / halfSpan)),
      });
      out.push({ id: 'player', ...norm(playerX, playerZ), kind: 'player' });
      for (const a of actors) {
        if (!a.rig.group.visible) continue;
        out.push({ id: a.npcId, ...norm(a.x, a.z), kind: a.npcId === 'aglaya_mokhovaya' ? 'mila' : 'pukhlya' });
      }
      out.push({ id: 'alpha_vixen', ...norm(foxState.x, foxState.z), kind: 'coop' });
      out.push({ id: 'tp_r01', ...norm(-28, -64), kind: 'mailbox' });
      out.push({ id: 'tp_r02', ...norm(-195, -152), kind: 'mailbox' });
      out.push({ id: 'birches', ...norm(18, -365), kind: 'landmark' });
      out.push({ id: 'ruins', ...norm(-245, -340), kind: 'cellar' });
      out.push({ id: 'hollow', ...norm(58, -295), kind: 'pond' });
    },
    captureRuntimeSnapshot() {
      return {
        discoveredSpecimens,
        foxX: Math.round(foxState.x),
        foxZ: Math.round(foxState.z),
      };
    },
  };
}
