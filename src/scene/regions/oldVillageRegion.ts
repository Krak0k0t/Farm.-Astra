import * as THREE from 'three';
import type { MinimapDot } from '../../game/types';
import { resolveNpcScheduleSlot } from '../../world/npcRegistry';
import type { GlobalWorldState } from '../../world/types';
import type { RegionLoadContext } from '../../world/worldStreaming';
import { sharedTextureCache } from '../texturePipeline';
import { getVillageCommunityState } from '../../world/verticalSlicesEngine';
import {
  applyInstanceColorJitter,
  createFbmRockGeometry,
  createProceduralForgeStation,
  createProceduralMarketWell,
  createProceduralTimberBuilding,
  createProceduralVillageBelfry,
  getProceduralMaterialPack,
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

export const OLD_VILLAGE_BOUNDS = {
  minX: -330,
  maxX: -58,
  minZ: -152,
  maxZ: 118,
} as const;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Two-terrace Old Village (Berezhki) terrain:
 * - Lower Market & Craft Terrace around Y=1.8..2.6m (x in [-255, -60], z in [-28, 86])
 * - Upper Archive & Belfry Slope climbing smoothly to Y=10.5..13.2m (x < -250, z < -28)
 * - Northern timber pass to Great Forest (x ~ -195, z ~ -145, Y ~ 6m)
 * - Natural rolling Wolves' Ridges hills wrapping the far western & southern perimeter
 */
export function getOldVillageTerrainHeight(x: number, z: number): number {
  // Base lower terrace gentle roll
  let h = 1.9 + Math.sin(x * 0.025) * 0.28 + Math.cos(z * 0.03) * 0.24;

  // Flat cobblestone road from east gate (-64, 8) -> Market Square (-180, 10)
  const eastRoadDist = Math.abs(z - (8 + Math.sin((x + 64) * 0.035) * 4));
  if (x > -245 && eastRoadDist < 12) {
    const roadFlat = 1 - smoothstep(4, 12, eastRoadDist);
    h = THREE.MathUtils.lerp(h, 2.0, roadFlat * 0.88);
  }

  // Upper Terrace (Ignat Archive -270,-45 & Village Belfry -295,-72)
  const upperBlendX = smoothstep(-232, -268, x);
  const upperBlendZ = smoothstep(-16, -54, z);
  const upperTerrace = Math.max(upperBlendX * 0.85, upperBlendZ * smoothstep(-200, -250, x));
  h += upperTerrace * 8.8;

  // Belfry hill crown (-295, -72)
  const dBelfry = Math.hypot(x + 295, z + 72);
  h += (1 - smoothstep(10, 36, dBelfry)) * 2.5;

  // Northern timber road gentle climb toward R03 Great Forest (-195, -145)
  const northRoadT = smoothstep(-40, -145, z);
  const nearNorthRoad = 1 - smoothstep(10, 26, Math.abs(x + 195));
  h = THREE.MathUtils.lerp(h, 2.2 + northRoadT * 3.8, nearNorthRoad * northRoadT);

  // Village millpond depression near Tikhon's yard (-238, 12)
  const dPond = Math.hypot(x + 238, z - 12);
  if (dPond < 13) {
    h -= (1 - smoothstep(4, 13, dPond)) * 1.15;
  }

  // Natural perimeter ridge walls (Wolves' Ridges on west & southern embankment)
  if (x < -310) h += smoothstep(-310, -334, x) * 10.5;
  if (z > 92) h += smoothstep(92, 120, z) * 8.2;
  if (z < -134 && Math.abs(x + 195) > 18) h += smoothstep(-134, -155, z) * 9.0;

  return h;
}

const VILLAGE_NPC_SPECS: readonly RegionNpcOutfitSpec[] = [
  {
    npcId: 'marfa_kovalchuk',
    heightMeters: 1.73,
    coatColor: 0x4c3f39,
    trousersColor: 0x2b292c,
    hairColor: 0x3b2a22,
    skinColor: 0xe2b798,
    apronColor: 0x5c3622,
    hatColor: 0x7b3a2e,
  },
  {
    npcId: 'ignat_gromov',
    heightMeters: 1.68,
    coatColor: 0x384b68,
    trousersColor: 0x2c303a,
    hairColor: 0xd4d0c8,
    skinColor: 0xe6c4a8,
    scarfColor: 0xc2b392,
    isBearded: true,
  },
  {
    npcId: 'vera_sinitsyna',
    heightMeters: 1.65,
    coatColor: 0x4e6c4d,
    trousersColor: 0x3a4e39,
    hairColor: 0x6a442a,
    skinColor: 0xebc2a6,
    apronColor: 0xf0eadc,
    hatColor: 0xf4eee0,
  },
  {
    npcId: 'tihon_beryozov',
    heightMeters: 1.8,
    coatColor: 0x7a654a,
    trousersColor: 0x3c362f,
    hairColor: 0x9b948b,
    skinColor: 0xdfb493,
    hatColor: 0x52463a,
    isBearded: true,
  },
  {
    npcId: 'zoya_lapina',
    heightMeters: 1.67,
    coatColor: 0xd7d1c4,
    trousersColor: 0x395075,
    hairColor: 0x3f2d23,
    skinColor: 0xedc6ab,
    scarfColor: 0x35588a,
  },
];

interface HouseSpec {
  id: string;
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  yaw: number;
  wallHex: number;
  roofHex: number;
  trimHex: number;
  warmWindowHex: number;
  hasChimney?: boolean;
  hasPorch?: boolean;
}

function buildTimberHouse(
  spec: HouseSpec,
  groundY: number,
  windowMats: THREE.MeshStandardMaterial[]
): THREE.Group {
  const g = createProceduralTimberBuilding(
    {
      w: spec.w,
      h: spec.h,
      d: spec.d,
      wallHex: spec.wallHex,
      roofHex: spec.roofHex,
      trimHex: spec.trimHex,
      windowHex: spec.warmWindowHex,
      style: 'village_timber',
      hasChimney: spec.hasChimney,
      hasPorch: spec.hasPorch,
    },
    windowMats
  );
  g.position.set(spec.x, groundY, spec.z);
  g.rotation.y = spec.yaw;
  return g;
}

export async function createOldVillageRegion(ctx: RegionLoadContext): Promise<PlayableRegionHandle> {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'Region_R02_OldVillage';

  const windowMats: THREE.MeshStandardMaterial[] = [];
  const lanternLights: THREE.PointLight[] = [];
  const lanternGlowMats: THREE.MeshStandardMaterial[] = [];
  const banners: THREE.Mesh[] = [];
  const smokePuffs: { mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number; phase: number }[] = [];
  const collidersBox: RegionColliderBox[] = [];
  const collidersCircle: RegionColliderCircle[] = [];

  // 1. Custom sculpted two-terrace vertex-colored terrain mesh (108x96 segments)
  const w = OLD_VILLAGE_BOUNDS.maxX - OLD_VILLAGE_BOUNDS.minX;
  const d = OLD_VILLAGE_BOUNDS.maxZ - OLD_VILLAGE_BOUNDS.minZ;
  const cx = (OLD_VILLAGE_BOUNDS.minX + OLD_VILLAGE_BOUNDS.maxX) * 0.5;
  const cz = (OLD_VILLAGE_BOUNDS.minZ + OLD_VILLAGE_BOUNDS.maxZ) * 0.5;

  const terrainGeo = new THREE.PlaneGeometry(w, d, 92, 84);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const uvAttr = terrainGeo.attributes.uv as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const wx = posAttr.getX(i) + cx;
    const wz = posAttr.getZ(i) + cz;
    const wy = getOldVillageTerrainHeight(wx, wz);
    posAttr.setXYZ(i, wx, wy, wz);
    uvAttr.setXY(i, wx * 0.16, wz * 0.16);

    // Paint cobblestones along main street & Market Square, stone on upper slope, grass & autumn moss elsewhere
    const roadZ = 8 + Math.sin((wx + 64) * 0.035) * 4;
    const onMainRoad = wx > -250 && Math.abs(wz - roadZ) < 5.5;
    const onMarket = Math.hypot(wx + 180, wz - 10) < 18;
    const onNorthRoad = Math.abs(wx + 195) < 4.5 && wz < 5;
    const onUpperPath = Math.hypot(wx + 265, wz + 48) < 28 && wy > 8;

    if (onMarket || onMainRoad) {
      tmpColor.setHex(0xa89b84);
    } else if (onNorthRoad || onUpperPath) {
      tmpColor.setHex(0x95866f);
    } else if (wy > 9.5) {
      tmpColor.setHex(0x6d7d59);
    } else if (wy < 1.35) {
      tmpColor.setHex(0x526358);
    } else {
      tmpColor.setHex(0x7d925d);
    }
    const jitter = (Math.sin(wx * 0.23) * Math.cos(wz * 0.19)) * 0.04;
    colors[i * 3] = Math.max(0, Math.min(1, tmpColor.r + jitter));
    colors[i * 3 + 1] = Math.max(0, Math.min(1, tmpColor.g + jitter));
    colors[i * 3 + 2] = Math.max(0, Math.min(1, tmpColor.b + jitter));
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();
  const procTex =
    typeof document !== 'undefined' ? sharedTextureCache.acquireProceduralSetSync(4).textures : null;
  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: procTex?.grassColor ?? null,
    bumpMap: procTex?.grassBump ?? null,
    bumpScale: 0.14,
    roughness: 0.94,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  rootGroup.add(terrainMesh);

  // 2. Village millpond near Tikhon's joinery (-238, 12)
  const pondWater = new THREE.Mesh(
    new THREE.CircleGeometry(9.5, 22),
    new THREE.MeshStandardMaterial({
      color: 0x5c899e,
      roughness: 0.16,
      metalness: 0.2,
      transparent: true,
      opacity: 0.88,
    })
  );
  pondWater.rotation.x = -Math.PI / 2;
  pondWater.position.set(-238, 1.48, 12);
  rootGroup.add(pondWater);

  // 3. Handcrafted Distinctive Village Architecture (zero identical clone boxes!)
  const houses: HouseSpec[] = [
    // Marfa's Forge (heavy stone/dark timber, glowing forge hearth)
    { id: 'marfa_forge', x: -150, z: 62, w: 9.2, h: 4.1, d: 7.4, yaw: Math.PI, wallHex: 0x6c5e54, roofHex: 0x453b35, trimHex: 0x3b2e26, warmWindowHex: 0xff8c3a, hasChimney: true, hasPorch: true },
    // Vera's Bakery "Warm Loaf" (cream plaster, terracotta roof, warm inviting windows)
    { id: 'vera_bakery', x: -188, z: -12, w: 9.6, h: 4.4, d: 7.6, yaw: 0, wallHex: 0xe2d3ba, roofHex: 0x9b543b, trimHex: 0x6b472e, warmWindowHex: 0xffcf7a, hasChimney: true, hasPorch: true },
    // Zoya's Loom Workshop (sage-painted timber, indigo dye banners)
    { id: 'zoya_loom', x: -215, z: 26, w: 8.2, h: 4.0, d: 6.8, yaw: Math.PI * 0.85, wallHex: 0x90a391, roofHex: 0x4f5a67, trimHex: 0x5b4632, warmWindowHex: 0xffe4a8, hasPorch: true },
    // Tikhon's Joinery Yard (raw cedar timber workshop)
    { id: 'tihon_joinery', x: -245, z: -22, w: 10.4, h: 4.2, d: 7.2, yaw: Math.PI * 0.2, wallHex: 0xa47d54, roofHex: 0x5e4632, trimHex: 0x4a3423, warmWindowHex: 0xffd78c, hasChimney: false, hasPorch: true },
    // Ignat Gromov's Archive on the Upper Terrace (slate blue timber, tall study windows)
    { id: 'ignat_archive', x: -270, z: -45, w: 8.6, h: 4.6, d: 7.2, yaw: Math.PI * 0.28, wallHex: 0x64788c, roofHex: 0x3b444f, trimHex: 0xd8cbb4, warmWindowHex: 0xffe09c, hasChimney: true, hasPorch: true },
    // Abandoned House #3 (Morozov 1989 sketch secret — weathered silver-grey boards, dim shutters)
    { id: 'abandoned_house_3', x: -234, z: -76, w: 7.4, h: 3.6, d: 6.2, yaw: -0.25, wallHex: 0x777670, roofHex: 0x4c4a46, trimHex: 0x3b3835, warmWindowHex: 0x4b4a48, hasChimney: true, hasPorch: false },
    // Residential village cottages framing the lane from R01 into Market Square
    { id: 'cottage_east_1', x: -118, z: -10, w: 7.2, h: 3.7, d: 6.0, yaw: 0.12, wallHex: 0xc9b597, roofHex: 0x6e4a38, trimHex: 0x523929, warmWindowHex: 0xffd896, hasChimney: true, hasPorch: true },
    { id: 'cottage_east_2', x: -132, z: 32, w: 7.6, h: 3.8, d: 6.2, yaw: Math.PI - 0.15, wallHex: 0xb59f84, roofHex: 0x5a4c42, trimHex: 0x4a392c, warmWindowHex: 0xffd188, hasChimney: true, hasPorch: false },
  ];

  for (const hSpec of houses) {
    const gy = getOldVillageTerrainHeight(hSpec.x, hSpec.z);
    rootGroup.add(buildTimberHouse(hSpec, gy, windowMats));
    const pad = 0.65;
    collidersBox.push({
      minX: hSpec.x - hSpec.w * 0.5 - pad,
      maxX: hSpec.x + hSpec.w * 0.5 + pad,
      minZ: hSpec.z - hSpec.d * 0.5 - pad,
      maxZ: hSpec.z + hSpec.d * 0.5 + pad,
    });
    if (hSpec.hasChimney) {
      for (let s = 0; s < 3; s++) {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(0.55 + s * 0.2, 7, 6),
          new THREE.MeshBasicMaterial({ color: 0xe6e2dc, transparent: true, opacity: 0.28 })
        );
        rootGroup.add(puff);
        smokePuffs.push({
          mesh: puff,
          baseX: hSpec.x + 1.8,
          baseY: gy + hSpec.h + 4.0,
          baseZ: hSpec.z,
          phase: s * 2.1 + hSpec.x * 0.05,
        });
      }
    }
  }

  // 4. Market Square centerpiece (-180, 10): Procedural Timber Market Stalls, Stone Well & Props
  const marketY = getOldVillageTerrainHeight(-180, 10);
  const pbr = getProceduralMaterialPack();
  const woodMat = pbr.darkTimber;
  const stoneMat = pbr.carvedStone;
  const stallOffsets = [
    { x: -172, z: 4, yaw: -0.45, clothHex: 0xb64b3a },
    { x: -188, z: 16, yaw: 0.35, clothHex: 0x3b628c },
    { x: -170, z: 19, yaw: -2.4, clothHex: 0xc28a38 },
  ];
  for (let si = 0; si < stallOffsets.length; si++) {
    const st = stallOffsets[si];
    const sy = getOldVillageTerrainHeight(st.x, st.z);
    const stall = new THREE.Group();
    stall.position.set(st.x, sy, st.z);
    stall.rotation.y = st.yaw;
    // Layered counter top + front timber apron + side boards
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.14, 1.55), pbr.timber);
    counterTop.position.y = 0.96;
    counterTop.castShadow = true;
    const apron = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.88, 1.32), woodMat);
    apron.position.y = 0.45;
    apron.castShadow = true;
    const baseboard = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.16, 1.44), stoneMat);
    baseboard.position.y = 0.08;
    stall.add(counterTop, apron, baseboard);
    // 4 Corner posts + top eaves rail + ridge beam + striped awning panels
    for (const px of [-1.58, 1.58]) {
      for (const pz of [-0.6, 0.6]) {
        const postH = pz > 0 ? 2.65 : 2.38;
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, postH, 8), woodMat);
        p.position.set(px, postH * 0.5, pz);
        p.castShadow = true;
        stall.add(p);
      }
    }
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.1, 0.12), woodMat);
    ridge.position.set(0, 2.66, 0.6);
    stall.add(ridge);
    const clothPrimary = new THREE.MeshStandardMaterial({ color: st.clothHex, roughness: 0.88 });
    const clothCream = new THREE.MeshStandardMaterial({ color: 0xebd9b8, roughness: 0.9 });
    for (let stripe = 0; stripe < 5; stripe++) {
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.08, 1.95),
        stripe % 2 === 0 ? clothPrimary : clothCream
      );
      panel.position.set(-1.44 + stripe * 0.72, 2.52, 0.02);
      panel.rotation.x = 0.19;
      panel.castShadow = true;
      stall.add(panel);
    }
    // Wares on counter: wooden crate, warm loaf & 2 kaolin jars
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.34, 0.48), pbr.timber);
    crate.position.set(-0.95, 1.19, 0.05);
    const loaf = new THREE.Mesh(createFbmRockGeometry(0.24, 2, 2410 + si, [1.25, 0.55, 0.9]), pbr.timber);
    loaf.position.set(0.15, 1.14, 0.12);
    const jarGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.12, 0.03),
        new THREE.Vector2(0.14, 0.18),
        new THREE.Vector2(0.08, 0.28),
        new THREE.Vector2(0.1, 0.33),
      ],
      10
    );
    for (let j = 0; j < 2; j++) {
      const jar = new THREE.Mesh(jarGeo, pbr.kaolinCeramic);
      jar.position.set(0.85 + j * 0.32, 1.03, -0.05 + j * 0.14);
      stall.add(jar);
    }
    stall.add(crate, loaf);
    rootGroup.add(stall);
    collidersCircle.push({ x: st.x, z: st.z, r: 1.9 });
  }

  // Market Well (-180, 10) — Strict 3-Tier Procedural Stone Well, Warm Loaf & Square Tea Table (Slice C Hub!)
  const wellRig = createProceduralMarketWell();
  wellRig.group.position.set(-180, marketY, 10);
  rootGroup.add(wellRig.group);
  collidersCircle.push({ x: -180, z: 10, r: 1.6 });

  // 5. Marfa's Forge outdoor anvil, oak stump, glowing brazier & bronze bell mold (-146, 54)
  const forgeY = getOldVillageTerrainHeight(-146, 54);
  const forgeStation = createProceduralForgeStation();
  forgeStation.position.set(-146, forgeY, 54);
  rootGroup.add(forgeStation);

  const forgeGlow = new THREE.PointLight(0xff7b28, 3.2, 16);
  forgeGlow.position.set(-149, forgeY + 1.8, 56.5);
  rootGroup.add(forgeGlow);
  lanternLights.push(forgeGlow);

  // Bell casting pit behind Forge (-156, 70) — Hidden POI
  const pitY = getOldVillageTerrainHeight(-156, 70);
  const pitRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.32, 8, 18), pbr.darkBasalt);
  pitRing.rotation.x = Math.PI / 2;
  pitRing.position.set(-156, pitY + 0.14, 70);
  rootGroup.add(pitRing);

  // 6. Zoya's hanging indigo linen banners (-208, 22)
  const bannerMat = new THREE.MeshStandardMaterial({
    color: 0x35588a,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  for (let b = 0; b < 3; b++) {
    const bx = -207 - b * 2.2;
    const bz = 19.5;
    const by = getOldVillageTerrainHeight(bx, bz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.1, 6), woodMat);
    pole.position.set(bx, by + 1.55, bz);
    rootGroup.add(pole);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.0, 4, 4), bannerMat);
    cloth.position.set(bx + 0.72, by + 1.95, bz);
    rootGroup.add(cloth);
    banners.push(cloth);
  }

  // 7. Hilltop Village Belfry & 11 FBM Stone Cenotaphs (-295, -72) — Iconic Berezhki Silhouette!
  const belfryY = getOldVillageTerrainHeight(-295, -72);
  const belfryRig = createProceduralVillageBelfry();
  belfryRig.group.position.set(-295, belfryY, -72);
  const bronzeBell = belfryRig.bellPivot;
  bronzeBell.visible =
    ctx.world.consequences.includes('belfry_rings_at_noon') ||
    getVillageCommunityState(ctx.world).bellMountedOnBelfry;
  rootGroup.add(belfryRig.group);
  collidersBox.push({ minX: -298.5, maxX: -291.5, minZ: -75.5, maxZ: -68.5 });

  // 11 Weathered FBM-Sculpted Stone Cenotaphs with per-instance color variation
  const cenotaphGeo = createFbmRockGeometry(0.45, 2, 2294, [0.72, 1.85, 0.56], 0.18);
  const cenotaphInst = new THREE.InstancedMesh(cenotaphGeo, pbr.carvedStone, 11);
  const dummy = new THREE.Object3D();
  for (let k = 0; k < 11; k++) {
    const ang = -0.9 + (k / 10) * 1.8;
    const cxPos = -282 + Math.cos(ang) * 7.5;
    const czPos = -72 + Math.sin(ang) * 9.5;
    const cyPos = getOldVillageTerrainHeight(cxPos, czPos);
    dummy.position.set(cxPos, cyPos + 0.65, czPos);
    dummy.rotation.set(0, -ang + Math.PI / 2, (k % 3 - 1) * 0.04);
    dummy.scale.set(1, 0.9 + (k % 3) * 0.08, 1);
    dummy.updateMatrix();
    cenotaphInst.setMatrixAt(k, dummy.matrix);
  }
  cenotaphInst.instanceMatrix.needsUpdate = true;
  applyInstanceColorJitter(cenotaphInst, 11, 0xa8aba3, 2295, 0.02, 0.06, 0.14);
  cenotaphInst.castShadow = true;
  rootGroup.add(cenotaphInst);

  // Consequence Visual Token at Cenotaphs (warm ribbons / Vera's extra loaf & fox trail after Slice C!)
  const cenotaphTributeGroup = new THREE.Group();
  const tribY = getOldVillageTerrainHeight(-276.5, -72);
  const tributeLantern = new THREE.Mesh(createFbmRockGeometry(0.18, 1, 2299, [1, 1.25, 1]), pbr.glowingAmber);
  tributeLantern.position.set(-276.5, tribY + 0.35, -72);
  const tributeLoaf = new THREE.Mesh(createFbmRockGeometry(0.24, 2, 2300, [1.2, 0.55, 0.95]), pbr.timber);
  tributeLoaf.position.set(-276.1, tribY + 0.22, -71.2);
  cenotaphTributeGroup.add(tributeLantern, tributeLoaf);
  cenotaphTributeGroup.visible = false;
  rootGroup.add(cenotaphTributeGroup);

  // 8. Timber stairs climbing from Lower Terrace (-236, -26) to Upper Terrace (-262, -40)
  for (let step = 0; step < 12; step++) {
    const t = step / 11;
    const sx = THREE.MathUtils.lerp(-232, -260, t);
    const sz = THREE.MathUtils.lerp(-20, -40, t);
    const sy = getOldVillageTerrainHeight(sx, sz);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 1.25), woodMat);
    plank.position.set(sx, sy + 0.08, sz);
    plank.rotation.y = Math.atan2(-28, -20);
    plank.receiveShadow = true;
    rootGroup.add(plank);
  }

  // 9. Street Lantern Posts along the main cobblestone lane & Market Square
  const lanternCoords = [
    [-82, 9],
    [-112, 12],
    [-148, 14],
    [-176, 2],
    [-196, 18],
    [-226, 2],
    [-258, -36],
    [-282, -62],
  ];
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe2a2,
    emissive: new THREE.Color(0xffbe55),
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  lanternGlowMats.push(lanternGlowMat);
  for (let i = 0; i < lanternCoords.length; i++) {
    const [lx, lz] = lanternCoords[i];
    const ly = getOldVillageTerrainHeight(lx, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.6, 6), woodMat);
    pole.position.set(lx, ly + 1.8, lz);
    rootGroup.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), lanternGlowMat);
    bulb.position.set(lx, ly + 3.65, lz);
    rootGroup.add(bulb);
    if (i % 2 === 0) {
      const pt = new THREE.PointLight(0xffcb78, 1.6, 18);
      pt.position.set(lx, ly + 3.5, lz);
      rootGroup.add(pt);
      lanternLights.push(pt);
    }
  }

  // 10. Instanced Village Birch & Apple Trees + Perimeter Spruce (low draw calls!)
  const treePositions: { x: number; z: number; scale: number; kind: 'birch' | 'pine' }[] = [];
  for (let t = 0; t < 160; t++) {
    const hash1 = Math.abs(Math.sin(t * 43.17 + 1.2) * 10000) % 1;
    const hash2 = Math.abs(Math.sin(t * 71.89 + 5.7) * 10000) % 1;
    const tx = OLD_VILLAGE_BOUNDS.minX + 10 + hash1 * (w - 20);
    const tz = OLD_VILLAGE_BOUNDS.minZ + 10 + hash2 * (d - 20);
    // Keep streets, Market Square, pond, and building yards open
    const onMainRoad = tx > -255 && Math.abs(tz - (8 + Math.sin((tx + 64) * 0.035) * 4)) < 11;
    const onMarket = Math.hypot(tx + 180, tz - 10) < 26;
    const onNorthRoad = Math.abs(tx + 195) < 10 && tz < 10;
    const nearBuilding = houses.some((h) => Math.hypot(tx - h.x, tz - h.z) < 12.5);
    const nearBelfry = Math.hypot(tx + 290, tz + 72) < 22;
    const inPond = Math.hypot(tx + 238, tz - 12) < 12;
    if (onMainRoad || onMarket || onNorthRoad || nearBuilding || nearBelfry || inPond) continue;
    treePositions.push({
      x: tx,
      z: tz,
      scale: 0.8 + (hash1 * 0.55),
      kind: tx < -290 || tz < -95 || tz > 80 ? 'pine' : 'birch',
    });
  }

  // Lush realistic Valley foliage (`/valley/forest.webp` northern pines, leafy bushes, wild meadow tufts, swaying grass & mossy boulders)
  const villageFoliage = populateRegionValleyFoliage(rootGroup, {
    bounds: OLD_VILLAGE_BOUNDS,
    getTerrainHeight: getOldVillageTerrainHeight,
    seed: 2027,
    treesPerVariant: 170,
    bushCount: 420,
    tuftCount: 820,
    grassClusters: 4200,
    stoneCount: 160,
    treeScaleRange: [7.5, 15.5],
    isBlocked: (x, z, kind) => {
      if (Math.hypot(x + 185, z - 8) < (kind === 'tree' ? 30 : 20)) return true; // Market square
      if (Math.hypot(x + 170, z + 30) < (kind === 'tree' ? 20 : 13)) return true; // Village pond
      if (Math.abs(z - 8) < (kind === 'tree' ? 11 : 6.5) && x > -250 && x < -60) return true; // Main east-west village road
      if (Math.abs(x + 195) < (kind === 'tree' ? 11 : 6.5) && z < 0 && z > -150) return true; // North road to Forest
      for (const b of collidersBox) {
        const padB = kind === 'tree' ? 7 : 3;
        if (x >= b.minX - padB && x <= b.maxX + padB && z >= b.minZ - padB && z <= b.maxZ + padB) return true;
      }
      return false;
    },
  });

  // 11. Physical Transition Signposts matching WORLD_REGISTRY gates
  rootGroup.add(
    buildTransitionSignpost(-64, getOldVillageTerrainHeight(-64, 8), 8, Math.PI / 2, 0xffe49e)
  );
  rootGroup.add(
    buildTransitionSignpost(-195, getOldVillageTerrainHeight(-195, -145), -145, 0, 0x9ce3b4)
  );

  // 12. 5 Live Canonical Village NPCs executing real schedules from NPC_REGISTRY
  const actors: LiveRegionNpcActor[] = [];
  for (const spec of VILLAGE_NPC_SPECS) {
    const slot = resolveNpcScheduleSlot(spec.npcId, ctx.world.time, ctx.world.weather);
    const sx = slot.regionId === 'R02_OLD_VILLAGE' ? slot.position.x : -180;
    const sz = slot.regionId === 'R02_OLD_VILLAGE' ? slot.position.z : 10;
    const sy = getOldVillageTerrainHeight(sx, sz);
    const actor = buildRegionNpcActor(spec, sx, sy, sz);
    rootGroup.add(actor.rig.group);
    actors.push(actor);
  }

  // Dynamic collectible visual markers (glowing sealed letters of 1994!)
  const letterGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf6e6c2,
    emissive: new THREE.Color(0xffc864),
    emissiveIntensity: 1.2,
    roughness: 0.35,
  });
  const letterMarkers: { itemId: string; mesh: THREE.Mesh }[] = [
    { itemId: 'letter_1994_forge_pit', mesh: new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.38), letterGlowMat) },
    { itemId: 'letter_1994_archive_box', mesh: new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.38), letterGlowMat) },
    { itemId: 'letter_1994_morozov_attic', mesh: new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.38), letterGlowMat) },
  ];
  const letterPositions: [number, number][] = [
    [-156, 70],
    [-264, -40],
    [-230, -70],
  ];
  letterMarkers.forEach((lm, idx) => {
    const [lx, lz] = letterPositions[idx];
    lm.mesh.position.set(lx, getOldVillageTerrainHeight(lx, lz) + 0.5, lz);
    rootGroup.add(lm.mesh);
  });

  const staticInteractables: RegionInteractable[] = [
    {
      id: 'tp_village_to_meadow',
      kind: 'transition',
      transitionId: 'tp_village_to_meadow',
      labelRu: 'Вернуться на Тихую Поляну (R01)',
      labelEn: 'Return to Quiet Meadow (R01)',
      x: -64,
      y: getOldVillageTerrainHeight(-64, 8),
      z: 8,
      radius: 4.5,
    },
    {
      id: 'tp_village_to_forest',
      kind: 'transition',
      transitionId: 'tp_village_to_forest',
      labelRu: 'Войти в Большой лес (R03)',
      labelEn: 'Enter Great Forest (R03)',
      x: -195,
      y: getOldVillageTerrainHeight(-195, -145),
      z: -145,
      radius: 4.5,
    },
    {
      id: 'poi_village_belfry',
      kind: 'poi',
      eventId: 'evt_village_belfry_casting',
      labelRu: 'Звонница Бережков и 11 кенотафов',
      labelEn: 'Berezhki Belfry & 11 Cenotaphs',
      x: -288,
      y: getOldVillageTerrainHeight(-288, -72),
      z: -72,
      radius: 5.5,
      inspectRu: [
        'Пустая дубовая балка звонницы молчит с осени 1994 года — Марфа мечтает отлить для неё новый бронзовый колокол.',
        'Напротив стоят ровно одиннадцать каменных столбиков без дат смерти: память о последнем автобусе на 17:00.',
      ],
      inspectEn: [
        'The oak belfry beam has hung silent since autumn 1994—Marfa dreams of casting a new bronze bell for it.',
        'Opposite stand eleven stone cenotaphs with no death dates: memorials to the last 17:00 bus.',
      ],
    },
    {
      id: 'poi_belfry_niche_1954',
      kind: 'secret',
      secretId: 'village_1954_postmark_seal',
      labelRu: 'Ниша в фундаменте звонницы (тайник)',
      labelEn: 'Hidden Niche under Belfry Foundation',
      x: -295,
      y: getOldVillageTerrainHeight(-295, -67),
      z: -67,
      radius: 3.4,
      inspectRu: [
        'Под выветренным камнем фундамента спрятана латунная почтовая печать 1954 года — того самого года, когда открыли «Тихий Сквер».',
        'На обороте нацарапано: «Не ставь завтрашнее число, пока не вернулся вечерний рейс».',
      ],
      inspectEn: [
        'Tucked beneath a loose foundation stone lies a brass 1954 postal seal—the year Quiet Square Park opened.',
        'Scratched on its back: "Never stamp tomorrow’s date before the evening bus returns."',
      ],
    },
    {
      id: 'poi_forge_casting_pit',
      kind: 'collectible',
      collectionId: 'col_1994_letters',
      collectionItemId: 'letter_1994_forge_pit',
      labelRu: 'Колокольная яма Марфы (письмо 1994 г.)',
      labelEn: 'Marfa’s Casting Pit (1994 Letter)',
      x: -156,
      y: getOldVillageTerrainHeight(-156, 70),
      z: 70,
      radius: 3.8,
      inspectRu: [
        'В старой литейной форме 1924 года выбито: «Звони в полдень, чтобы Долгая земля не забыла счёт лет».',
        'Рядом в жестяном футляре лежит запечатанное письмо брата Марфы от 17 октября 1994 года (Коллекция «Письма 1994 года»).',
      ],
      inspectEn: [
        'Inscribed on the 1924 bell mold: "Ring at noon so the Long Earth never loses count of the years."',
        'Beside it rests a tin case holding Marfa’s brother’s sealed letter dated Oct 17, 1994 (1994 Letters Collection).',
      ],
    },
    {
      id: 'poi_ignat_archive_chest',
      kind: 'collectible',
      collectionId: 'col_1994_letters',
      collectionItemId: 'letter_1994_archive_box',
      eventId: 'evt_village_1994_letters',
      labelRu: 'Сортировочный ящик архива Игната',
      labelEn: 'Ignat’s Archive Mail Box',
      x: -264,
      y: getOldVillageTerrainHeight(-264, -40),
      z: -40,
      radius: 4.0,
      inspectRu: [
        'Пожелтевший реестр отправлений 17.10.1994: одиннадцать фамилий и пометка карандашом «обратного рейса нет».',
        'Вы сохраняете копию невыданного конверта № 4 в дневнике и коллекции Бережков.',
      ],
      inspectEn: [
        'A yellowed dispatch ledger from 17.10.1994: eleven names and a pencil note—"no return route."',
        'You record undelivered envelope #4 into your journal and Berezhki’s collection.',
      ],
    },
    {
      id: 'poi_morozov_house_1989',
      kind: 'collectible',
      collectionId: 'col_1994_letters',
      collectionItemId: 'letter_1994_morozov_attic',
      secretId: 'village_morozov_1989_sketches',
      labelRu: 'Заброшенный дом № 3 (чертежи 1989 г.)',
      labelEn: 'Abandoned House #3 (1989 Sketches)',
      x: -230,
      y: getOldVillageTerrainHeight(-230, -70),
      z: -70,
      radius: 4.2,
      inspectRu: [
        'Сквозь щель в ставне видны плотницкие обмеры дома Морозовых 1989 года — точь-в-точь планировка загадочного Третьего дома на Тихой Поляне.',
        'Под балкой лежит забытый конверт 1994 года с адресом «Тихая Поляна, до востребования».',
      ],
      inspectEn: [
        'Through the shutter gap lie 1989 carpenter sketches of the Morozov house—matching the mysterious Third House on Quiet Meadow.',
        'Tucked beneath a joist rests a 1994 envelope addressed "Quiet Meadow, General Delivery."',
      ],
    },
    {
      id: 'poi_market_board',
      kind: 'poi',
      eventId: 'evt_village_sunday_market',
      labelRu: 'Доска объявлений Воскресного рынка',
      labelEn: 'Sunday Market Notice Board',
      x: -173,
      y: getOldVillageTerrainHeight(-173, 15.5),
      z: 15.5,
      radius: 3.2,
      inspectRu: [
        'Объявления Бережков: «Вера меняет мёд и ягоды на караваи», «Тихону нужен сухой кедр из Бора», «Степан едет за перевал во вторник и субботу».',
        'Внизу мелом дописано рукой Зои: «Не бойтесь тропы на север — лисы нынче спокойны».',
      ],
      inspectEn: [
        'Berezhki notices: "Vera trades loaves for honey & berries," "Tikhon needs dry cedar from the Forest," "Stepan crosses the Pass Tuesdays & Saturdays."',
        'Chalked below in Zoya’s hand: "Don’t fear the north trail—the foxes are calm this week."',
      ],
    },
  ];

  let inspectedCount = Number(ctx.regionState.runtimeSnapshot.inspectedCount ?? 0);

  return {
    regionId: 'R02_OLD_VILLAGE',
    rootGroup,
    activeNpcIds: VILLAGE_NPC_SPECS.map((s) => s.npcId),
    bounds: OLD_VILLAGE_BOUNDS,
    getTerrainHeight: getOldVillageTerrainHeight,
    resolveCollision(x, z, playerRadius, out) {
      resolveStandardRegionCollisions(x, z, playerRadius, OLD_VILLAGE_BOUNDS, collidersBox, collidersCircle, out);
    },
    getInteractables(world) {
      const collected = world.regions.R02_OLD_VILLAGE.discoveredCollections.col_1994_letters ?? [];
      const village = getVillageCommunityState(world);
      const items: RegionInteractable[] = [
        {
          id: 'poi_village_square_scene',
          kind: 'poi',
          labelRu:
            village.stage === 'gathering'
              ? 'Рыночный колодец · Спор Веры, Игната и Марфы'
              : 'Рыночный колодец Бережков',
          labelEn:
            village.stage === 'gathering'
              ? 'Market Well · Vera, Ignat & Marfa'
              : 'Berezhki Market Well',
          x: -180,
          y: marketY,
          z: 10,
          radius: 4.5,
        },
        {
          id: 'poi_forge_bell_strike',
          kind: 'poi',
          labelRu: village.bellMountedOnBelfry
            ? 'Наковальня Марфы (колокол поднят на звонницу ★)'
            : 'Наковальня Марфы · Испытать бронзовый колокол',
          labelEn: village.bellMountedOnBelfry
            ? 'Marfa’s Anvil (Bell Mounted on Belfry ★)'
            : 'Marfa’s Anvil · Strike Bronze Bell',
          x: -146,
          y: forgeY,
          z: 54,
          radius: 4.2,
        },
      ];
      for (const st of staticInteractables) {
        if (st.collectionItemId && collected.includes(st.collectionItemId)) continue;
        items.push(st);
      }
      for (const actor of actors) {
        if (!actor.rig.group.visible) continue;
        const labelMap: Record<string, [string, string]> = {
          marfa_kovalchuk: ['Поговорить с Марфой Ковальчук', 'Talk to Marfa Kovalchuk'],
          ignat_gromov: ['Поговорить с Игнатом Громовым', 'Talk to Ignat Gromov'],
          vera_sinitsyna: ['Поговорить с Верой Синицыной', 'Talk to Vera Sinitsyna'],
          tihon_beryozov: ['Поговорить с Тихоном Берёзовым', 'Talk to Tikhon Beryozov'],
          zoya_lapina: ['Поговорить с Зоей Лапиной', 'Talk to Zoya Lapina'],
        };
        const [ru, en] = labelMap[actor.npcId] ?? [actor.npcId, actor.npcId];
        items.push({
          id: `npc_${actor.npcId}`,
          kind: 'npc',
          npcId: actor.npcId,
          labelRu: ru,
          labelEn: en,
          x: actor.x,
          y: getOldVillageTerrainHeight(actor.x, actor.z),
          z: actor.z,
          radius: 3.4,
        });
      }
      return items;
    },
    update(dt, elapsed, uCtx) {
      villageFoliage.update(elapsed);
      const atmo = computeRegionTimeAtmosphere(uCtx.world, {
        daySkyHex: 0xb8d4e8,
        dayZenithHex: 0x6f9cc4,
        fogDensity: 0.0032,
        fogColorHex: 0xc2d5e3,
        sunTintHex: 0xffe6c4,
      });

      // Dynamic lantern & warm window reactivity by time of day & weather
      for (let i = 0; i < windowMats.length; i++) {
        windowMats[i].emissiveIntensity = atmo.warmLanternStrength * 0.85;
      }
      for (let i = 0; i < lanternLights.length; i++) {
        lanternLights[i].intensity =
          (i === 0 ? 2.6 + Math.sin(elapsed * 9.5) * 0.45 : 1.5) * atmo.warmLanternStrength;
      }
      lanternGlowMat.emissiveIntensity = 0.8 + atmo.warmLanternStrength * 0.9;

      // Slice C (Living Community): Synchronize visible world consequences at the Well, Belfry, and Cenotaphs!
      const villageSlice = getVillageCommunityState(uCtx.world);
      wellRig.squareTeaTable.visible = villageSlice.resolutionPath === 'shared_tea';
      wellRig.warmLoafPlatter.visible =
        villageSlice.stage === 'gathering' || villageSlice.resolutionPath === 'shared_tea';
      cenotaphTributeGroup.visible =
        villageSlice.resolutionPath === 'ignat_empathy' || villageSlice.resolutionPath === 'quiet_observer';

      // Show & gently swing cast bronze bell dynamically once restored!
      bronzeBell.visible =
        villageSlice.bellMountedOnBelfry || uCtx.world.consequences.includes('belfry_rings_at_noon');
      if (bronzeBell.visible) {
        bronzeBell.rotation.z = Math.sin(elapsed * 1.45) * 0.11;
      }

      // Gentle breeze on Zoya's indigo banners & chimney smoke rise
      for (let i = 0; i < banners.length; i++) {
        banners[i].rotation.y = Math.sin(elapsed * 1.6 + i * 0.9) * 0.14;
      }
      for (let i = 0; i < smokePuffs.length; i++) {
        const sp = smokePuffs[i];
        const age = ((elapsed * 0.42 + sp.phase) % 5.0) / 5.0;
        sp.mesh.position.set(
          sp.baseX + Math.sin(elapsed * 0.7 + sp.phase) * 0.65 + age * 1.6,
          sp.baseY + age * 4.8,
          sp.baseZ + Math.cos(elapsed * 0.5 + sp.phase) * 0.45
        );
        sp.mesh.scale.setScalar(0.65 + age * 1.4);
      }

      // Hide already-collected 1994 letters; gently hover remaining ones
      const collected = uCtx.world.regions.R02_OLD_VILLAGE.discoveredCollections.col_1994_letters ?? [];
      for (let i = 0; i < letterMarkers.length; i++) {
        const lm = letterMarkers[i];
        const found = collected.includes(lm.itemId);
        lm.mesh.visible = !found;
        if (!found) {
          lm.mesh.rotation.y = elapsed * 1.1 + i;
        }
      }

      // REAL EXECUTED AUTONOMOUS NPC SCHEDULES + Live Slice C Gathering Choreography around Market Well!
      const activeSpeakerIdx = Math.floor(elapsed / 3.4) % 3;
      const gatheringCoords: Partial<Record<string, [number, number, number]>> = {
        vera_sinitsyna: [-182.8, 11.6, 0],
        ignat_gromov: [-177.2, 11.6, 1],
        marfa_kovalchuk: [-180.0, 13.1, 2],
      };

      for (let i = 0; i < actors.length; i++) {
        const actor = actors[i];
        const slot = resolveNpcScheduleSlot(actor.npcId, uCtx.world.time, uCtx.world.weather);
        const gatheringSpot =
          villageSlice.stage === 'gathering' ? gatheringCoords[actor.npcId] : undefined;
        const waitingAtForge =
          actor.npcId === 'marfa_kovalchuk' &&
          villageSlice.resolutionPath === 'marfa_bell' &&
          !villageSlice.bellMountedOnBelfry;
        const inVillage = Boolean(gatheringSpot) || waitingAtForge || slot.regionId === 'R02_OLD_VILLAGE';
        actor.rig.group.visible = inVillage;
        if (!inVillage) continue;

        let targetX = slot.position.x + Math.cos(i * 1.7) * 2.4;
        let targetZ = slot.position.z + Math.sin(i * 1.7) * 2.4;
        let lookX = uCtx.playerX;
        let lookZ = uCtx.playerZ;
        let isSpeaking = uCtx.speakingNpcId === actor.npcId;

        if (gatheringSpot) {
          targetX = gatheringSpot[0];
          targetZ = gatheringSpot[1];
          // Face each other around the well unless player steps very close
          const playerNearWell = Math.hypot(uCtx.playerX + 180, uCtx.playerZ - 10) < 5.5;
          if (!playerNearWell) {
            lookX = -180;
            lookZ = 10.6;
          }
          isSpeaking = isSpeaking || activeSpeakerIdx === gatheringSpot[2];
        } else if (waitingAtForge) {
          targetX = -147.8;
          targetZ = 53.5;
        }

        stepRegionNpcActor(
          actor,
          targetX,
          targetZ,
          getOldVillageTerrainHeight,
          dt,
          elapsed,
          lookX,
          lookZ,
          isSpeaking
        );
      }
      inspectedCount = Math.max(inspectedCount, collected.length);
    },
    getAtmosphere(world) {
      return computeRegionTimeAtmosphere(world, {
        daySkyHex: 0xb8d4e8,
        dayZenithHex: 0x6f9cc4,
        fogDensity: 0.0032,
        fogColorHex: 0xc2d5e3,
        sunTintHex: 0xffe6c4,
      });
    },
    fillMinimapDots(playerX, playerZ, _world, out) {
      out.length = 0;
      const midX = (OLD_VILLAGE_BOUNDS.minX + OLD_VILLAGE_BOUNDS.maxX) * 0.5;
      const midZ = (OLD_VILLAGE_BOUNDS.minZ + OLD_VILLAGE_BOUNDS.maxZ) * 0.5;
      const halfSpan = 140;
      const norm = (x: number, z: number) => ({
        nx: Math.max(-0.92, Math.min(0.92, (x - midX) / halfSpan)),
        nz: Math.max(-0.92, Math.min(0.92, (z - midZ) / halfSpan)),
      });
      out.push({ id: 'player', ...norm(playerX, playerZ), kind: 'player' });
      for (const a of actors) {
        if (!a.rig.group.visible) continue;
        out.push({ id: a.npcId, ...norm(a.x, a.z), kind: a.npcId === 'vera_sinitsyna' ? 'mila' : 'pukhlya' });
      }
      out.push({ id: 'tp_r01', ...norm(-64, 8), kind: 'mailbox' });
      out.push({ id: 'tp_r03', ...norm(-195, -145), kind: 'mailbox' });
      out.push({ id: 'belfry', ...norm(-295, -72), kind: 'landmark' });
      out.push({ id: 'market', ...norm(-180, 10), kind: 'landmark' });
      out.push({ id: 'forge', ...norm(-150, 62), kind: 'cellar' });
    },
    captureRuntimeSnapshot() {
      return {
        inspectedCount,
        marfaX: Math.round(actors[0]?.x ?? -150),
        ignatX: Math.round(actors[1]?.x ?? -270),
      };
    },
  };
}
