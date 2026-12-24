import * as THREE from 'three';
import type { MinimapDot } from '../../game/types';
import { resolveNpcScheduleSlot } from '../../world/npcRegistry';
import type { GlobalWorldState } from '../../world/types';
import type { RegionLoadContext } from '../../world/worldStreaming';
import { sharedTextureCache } from '../texturePipeline';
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

export const ABANDONED_PARK_BOUNDS = {
  minX: 60,
  maxX: 400,
  minZ: -450,
  maxZ: -150,
} as const;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Terraced amphitheater topography for R06 Abandoned Park ("Quiet Square"):
 * - Southern gates at Y ~ +2.2m (1954 Meadow Gate 66,-158 & Lake Rotunda Steps 245,-158)
 * - Middle terrace around Central Carousel (225, 6.5, -290), Music Pavilion (175, 8.0, -255), Conservatory (290, 7.5, -320)
 * - Upper terrace around Summer Cinema (165, 11.0, -365) climbing to Northern Stone Staircase (230, 15.8, -444)
 */
export function getAbandonedParkTerrainHeight(x: number, z: number): number {
  // Smooth south-to-north terraced amphitheater rise (-150 -> -450: +2.2m -> +15.8m)
  const northT = smoothstep(-155, -445, z);
  let h = 2.2 + northT * 13.6 + Math.sin(x * 0.022) * 0.35 + Math.cos(z * 0.026) * 0.3;

  // Flatten Central Carousel plaza (225, 6.5, -290)
  const dCarousel = Math.hypot(x - 225, z + 290);
  if (dCarousel < 32) {
    h = THREE.MathUtils.lerp(h, 6.5, 1 - smoothstep(14, 32, dCarousel));
  }

  // Music Pavilion terrace (175, 8.0, -255)
  const dPavilion = Math.hypot(x - 175, z + 255);
  if (dPavilion < 22) {
    h = THREE.MathUtils.lerp(h, 8.0, 1 - smoothstep(8, 22, dPavilion));
  }

  // Glass Conservatory terrace (290, 7.5, -320)
  const dConserv = Math.hypot(x - 290, z + 320);
  if (dConserv < 24) {
    h = THREE.MathUtils.lerp(h, 7.5, 1 - smoothstep(10, 24, dConserv));
  }

  // Summer Cinema upper terrace (165, 11.0, -365)
  const dCinema = Math.hypot(x - 165, z + 365);
  if (dCinema < 24) {
    h = THREE.MathUtils.lerp(h, 11.0, 1 - smoothstep(10, 24, dCinema));
  }

  // Overgrown fountain pond depression (240, -225)
  const dPond = Math.hypot(x - 240, z + 225);
  if (dPond < 16) {
    h -= (1 - smoothstep(6, 16, dPond)) * 1.4;
  }

  // Western Lantern Alley gate to Great Forest (66, 8.0, -205)
  const dForestGate = Math.hypot(x - 66, z + 205);
  if (dForestGate < 20) {
    h = THREE.MathUtils.lerp(h, 8.0, 1 - smoothstep(7, 20, dForestGate));
  }

  // Gentle perimeter park retaining walls
  if (x > 378) h += smoothstep(378, 400, x) * 4.5;
  if (x < 78 && Math.abs(z + 205) > 20 && Math.abs(z + 158) > 20) h += smoothstep(78, 60, x) * 4.0;

  return h;
}

const PARK_NPC_SPECS: readonly RegionNpcOutfitSpec[] = [
  {
    npcId: 'lev_solovyov',
    heightMeters: 1.7,
    coatColor: 0x6b5c4f,
    trousersColor: 0x3b3530,
    hairColor: 0xe6e4de,
    skinColor: 0xe8c4a8,
    scarfColor: 0x8f3a4a,
  },
  {
    npcId: 'inna_steklova',
    heightMeters: 1.68,
    coatColor: 0x2e3138,
    trousersColor: 0x23262c,
    hairColor: 0x26201d,
    skinColor: 0xedcab2,
    scarfColor: 0x9c3d3d,
  },
  {
    npcId: 'boris_karuselny',
    heightMeters: 1.74,
    coatColor: 0x5c4f3d,
    trousersColor: 0x36322d,
    hairColor: 0x8d857b,
    skinColor: 0xe2b99a,
    hatColor: 0x453d34,
  },
];

function createParkPavilion(
  x: number,
  z: number,
  radius: number,
  wallColor: number,
  roofColor: number,
  colliders: RegionColliderCircle[]
): THREE.Group {
  const y = getAbandonedParkTerrainHeight(x, z);
  const grp = new THREE.Group();
  grp.position.set(x, y, z);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.9 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.82 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.35, 0.65, 16), stoneMat);
  base.position.y = 0.32;
  grp.add(base);

  const pillarGeo = new THREE.CylinderGeometry(0.14, 0.16, 3.8, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = new THREE.Mesh(pillarGeo, pillarMat);
    p.position.set(Math.cos(a) * (radius - 0.45), 2.5, Math.sin(a) * (radius - 0.45));
    grp.add(p);
  }

  const dome = new THREE.Mesh(new THREE.ConeGeometry(radius + 0.6, 2.4, 16), roofMat);
  dome.position.y = 5.5;
  grp.add(dome);

  colliders.push({ x, z, r: radius * 0.45 });
  return grp;
}

/**
 * Builds the playable 3D region for R06 Abandoned Park ("Quiet Square"):
 * - Terraced amphitheater with 1954 Central Carousel (animated horses), Solovyov's Music Pavilion,
 *   Inna's Glass Conservatory & Red Darkroom, Summer Cinema, overgrown fountain pond, and lilac/linden alleys
 * - 3 canonical NPCs (Lev, Inna, Boris), col_park_reels collectibles, and R01/R03/R04 transitions
 */
export async function createAbandonedParkRegion(
  ctx: RegionLoadContext
): Promise<PlayableRegionHandle> {
  if (ctx.signal.aborted) {
    throw new Error('Aborted R06 Abandoned Park load');
  }

  const root = new THREE.Group();
  root.name = 'Region_R06_ABANDONED_PARK';

  const boxColliders: RegionColliderBox[] = [];
  const circleColliders: RegionColliderCircle[] = [];

  // 1. Terraced Park Amphitheater Terrain
  const width = ABANDONED_PARK_BOUNDS.maxX - ABANDONED_PARK_BOUNDS.minX;
  const depth = ABANDONED_PARK_BOUNDS.maxZ - ABANDONED_PARK_BOUNDS.minZ;
  const centerX = (ABANDONED_PARK_BOUNDS.minX + ABANDONED_PARK_BOUNDS.maxX) * 0.5;
  const centerZ = (ABANDONED_PARK_BOUNDS.minZ + ABANDONED_PARK_BOUNDS.maxZ) * 0.5;

  const terrainGeo = new THREE.PlaneGeometry(width, depth, 92, 84);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const wx = posAttr.getX(i) + centerX;
    const wz = posAttr.getZ(i) + centerZ;
    const wy = getAbandonedParkTerrainHeight(wx, wz);
    posAttr.setY(i, wy);

    const onCentralAlley = Math.abs(wx - 225) < 6.5 || Math.abs(wz + 290) < 6.0;
    if (Math.hypot(wx - 240, wz + 225) < 13) {
      c.setHex(0x3a5d5c); // Overgrown fountain pond
    } else if (onCentralAlley || Math.hypot(wx - 225, wz + 290) < 18) {
      c.setHex(0x9a917e); // Mossy gravel alleys & carousel plaza
    } else {
      c.setHex(0x4c6848); // Overgrown park lawns & ivy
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
    roughness: 0.92,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.position.set(centerX, 0, centerZ);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);

  // 2. Central 1954 Carousel (225, 6.5, -290) with rotating carved wooden horses!
  const carouselGroup = createParkPavilion(225, -290, 6.4, 0x5c9694, 0x7d3b3f, circleColliders);
  const carouselSpinner = new THREE.Group();
  carouselSpinner.position.y = 0.65;
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4ad5a, roughness: 0.35, metalness: 0.65 });
  const horseMat = new THREE.MeshStandardMaterial({ color: 0xebe0cc, roughness: 0.72 });
  const centerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 3.8, 12), brassMat);
  centerHub.position.y = 1.9;
  carouselSpinner.add(centerHub);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 6), brassMat);
    pole.position.set(Math.cos(a) * 3.8, 1.7, Math.sin(a) * 3.8);
    const horse = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 1.35), horseMat);
    horse.position.set(Math.cos(a) * 3.8, 1.45, Math.sin(a) * 3.8);
    horse.rotation.y = -a;
    carouselSpinner.add(pole, horse);
  }
  carouselGroup.add(carouselSpinner);
  root.add(carouselGroup);

  // 3. Solovyov's Music Pavilion (175, 8.0, -255) & Barrel Organ
  const musicPav = createParkPavilion(175, -255, 4.4, 0xded5c2, 0x4b7775, circleColliders);
  const organ = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 2.2, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x5c3c28, roughness: 0.78 })
  );
  organ.position.set(0, 1.75, 0);
  musicPav.add(organ);
  root.add(musicPav);

  // 4. Inna's Glass Conservatory & Red Darkroom (290, 7.5, -320)
  const consY = getAbandonedParkTerrainHeight(290, -320);
  const consGroup = new THREE.Group();
  consGroup.position.set(290, consY, -320);
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xaad4d0,
    roughness: 0.25,
    metalness: 0.2,
    transparent: true,
    opacity: 0.58,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x35403d, roughness: 0.75 });
  const consBase = new THREE.Mesh(new THREE.BoxGeometry(10.0, 1.1, 7.2), ironMat);
  consBase.position.y = 0.55;
  const consWalls = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.2, 6.8), glassMat);
  consWalls.position.y = 2.7;
  const consRoof = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 9.6, 12, 1, false, 0, Math.PI), glassMat);
  consRoof.rotation.z = Math.PI / 2;
  consRoof.position.y = 4.3;
  const darkroomGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xd93838 })
  );
  darkroomGlow.position.set(-2.5, 2.4, 0);
  consGroup.add(consBase, consWalls, consRoof, darkroomGlow);
  root.add(consGroup);
  boxColliders.push({ minX: 284.5, maxX: 295.5, minZ: -324, maxZ: -316 });

  // 5. Summer Cinema Open-Air Screen (165, 11.0, -365)
  const cinY = getAbandonedParkTerrainHeight(165, -365);
  const cinemaGroup = new THREE.Group();
  cinemaGroup.position.set(165, cinY, -365);
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0xeae5d9,
    emissive: 0xffe4b5,
    emissiveIntensity: 0.22,
    roughness: 0.85,
  });
  const screen = new THREE.Mesh(new THREE.BoxGeometry(9.2, 4.8, 0.35), screenMat);
  screen.position.y = 3.2;
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.6, 0.55), ironMat);
  frameL.position.set(-4.7, 2.8, 0);
  const frameR = frameL.clone();
  frameR.position.x = 4.7;
  cinemaGroup.add(screen, frameL, frameR);
  root.add(cinemaGroup);
  boxColliders.push({ minX: 160, maxX: 170, minZ: -366, maxZ: -364 });

  // 6. Lake Rotunda Overlook (240, 5.0, -172) & Overgrown Fountain Pond (240, -225)
  root.add(createParkPavilion(240, -172, 3.6, 0xe3dcd0, 0x62807a, circleColliders));
  const pondWater = new THREE.Mesh(
    new THREE.CircleGeometry(11.5, 24),
    new THREE.MeshStandardMaterial({ color: 0x426e6b, roughness: 0.22, transparent: true, opacity: 0.85 })
  );
  pondWater.rotation.x = -Math.PI / 2;
  pondWater.position.set(240, getAbandonedParkTerrainHeight(240, -225) + 0.55, -225);
  root.add(pondWater);

  // 7. Instanced Lindens, Lilac Bushes & Wrought-Iron Globe Lanterns
  let seed = 6067;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const treeCoords: Array<[number, number, number]> = [];
  for (let i = 0; i < 220; i++) {
    const tx = 70 + rand() * 318;
    const tz = -440 + rand() * 280;
    if (Math.abs(tx - 225) < 10 || Math.abs(tz + 290) < 10) continue;
    if (Math.hypot(tx - 225, tz + 290) < 22 || Math.hypot(tx - 175, tz + 255) < 14 || Math.hypot(tx - 290, tz + 320) < 16 || Math.hypot(tx - 165, tz + 365) < 16 || Math.hypot(tx - 240, tz + 225) < 15) continue;
    treeCoords.push([tx, getAbandonedParkTerrainHeight(tx, tz), tz]);
    if (treeCoords.length >= 110) break;
  }
  const dummy = new THREE.Object3D();
  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.18, 0.26, 3.6, 6),
    new THREE.MeshStandardMaterial({ color: 0x4c4036, roughness: 0.92 }),
    treeCoords.length
  );
  const canopyInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(2.2, 0),
    new THREE.MeshStandardMaterial({ color: 0x5c7552, roughness: 0.88 }),
    treeCoords.length
  );
  treeCoords.forEach(([tx, ty, tz], idx) => {
    const s = 0.85 + (idx % 4) * 0.14;
    dummy.position.set(tx, ty + 1.8 * s, tz);
    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, idx * 0.6, 0);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(tx, ty + 4.3 * s, tz);
    dummy.updateMatrix();
    canopyInst.setMatrixAt(idx, dummy.matrix);
  });
  root.add(trunkInst, canopyInst);

  // Park Globe Lanterns along alleys
  const lanternCoords: Array<[number, number]> = [
    [216, -270], [234, -270], [216, -310], [234, -310],
    [195, -290], [255, -290], [185, -255], [278, -316],
    [172, -356], [236, -182], [85, -205], [120, -205],
  ];
  const lPoleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.1, 3.2, 6), ironMat, lanternCoords.length);
  const lGlobeMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c2,
    emissive: 0xffb854,
    emissiveIntensity: 1.1,
    roughness: 0.25,
  });
  const lGlobeInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 8, 8), lGlobeMat, lanternCoords.length);
  lanternCoords.forEach(([lx, lz], idx) => {
    const ly = getAbandonedParkTerrainHeight(lx, lz);
    dummy.position.set(lx, ly + 1.6, lz);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    lPoleInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(lx, ly + 3.3, lz);
    dummy.updateMatrix();
    lGlobeInst.setMatrixAt(idx, dummy.matrix);
  });
  root.add(lPoleInst, lGlobeInst);

  // 8. Transition Signposts (R01 Meadow, R03 Forest, R04 Lake + future R07 North stair)
  root.add(buildTransitionSignpost(66, getAbandonedParkTerrainHeight(66, -158), -158, -Math.PI * 0.25, 0xffe49e));
  root.add(buildTransitionSignpost(66, getAbandonedParkTerrainHeight(66, -205), -205, Math.PI / 2, 0x9ce3b4));
  root.add(buildTransitionSignpost(245, getAbandonedParkTerrainHeight(245, -158), -158, Math.PI, 0x8cd4f5));
  root.add(buildTransitionSignpost(230, getAbandonedParkTerrainHeight(230, -444), -444, 0, 0xc7d8f0));

  // 9. Three Canonical Park NPCs
  const actors: LiveRegionNpcActor[] = PARK_NPC_SPECS.map((spec) => {
    const slot = resolveNpcScheduleSlot(spec.npcId, ctx.world.time, ctx.world.weather);
    const sx = slot.regionId === 'R06_ABANDONED_PARK' ? slot.position.x : spec.npcId === 'lev_solovyov' ? 175 : spec.npcId === 'inna_steklova' ? 290 : 225;
    const sz = slot.regionId === 'R06_ABANDONED_PARK' ? slot.position.z : spec.npcId === 'lev_solovyov' ? -255 : spec.npcId === 'inna_steklova' ? -320 : -290;
    const actor = buildRegionNpcActor(spec, sx, getAbandonedParkTerrainHeight(sx, sz), sz);
    root.add(actor.rig.group);
    return actor;
  });

  // 10. Collectibles (`col_park_reels`)
  const reelSpecs = [
    {
      id: 'col_reel_1966_vera',
      itemId: 'reel_1966_vera_waltz',
      x: 165,
      z: -361,
      labelRu: 'Киноплёнка лета 1966 года',
      labelEn: '1966 Summer Film Reel',
      ru: [
        'Жестяная коробка с 16-миллиметровой плёнкой у скамейки Летнего кинотеатра.',
        'На кадрах — юная Ро и её сестра Вера смеются у карусели в сине-серебристом шарфе за три года до зимы на льду.',
      ],
      en: [
        'A 16mm tin film canister beside the Summer Cinema benches.',
        'Its frames capture young Ro and her sister Vera laughing by the carousel in a silver-blue scarf.',
      ],
    },
    {
      id: 'col_reel_double_exposure',
      itemId: 'reel_double_exposure_1994',
      x: 286,
      z: -315,
      labelRu: 'Красная папка двойных экспозиций',
      labelEn: 'Red Folder of Double Exposures',
      ru: [
        'Снимки из фотолаборатории Инны: на свежих кадрах Тихой Поляны проступает силуэт Наблюдателя за спиной Гарра.',
        'Инна подписала на полях: «Плёнка видит не то, что есть, а то, что земля не сумела забыть».',
      ],
      en: [
        'Prints from Inna’s darkroom: fresh Meadow negatives reveal the Watcher standing behind Garr.',
        'Inna wrote in the margin: "Film records what the soil could not forget."',
      ],
    },
    {
      id: 'col_reel_carousel_pin',
      itemId: 'reel_carousel_brass_pin',
      x: 220,
      z: -286,
      labelRu: 'Латунный штифт органа-шарманки',
      labelEn: 'Brass Barrel-Organ Pin',
      ru: [
        'Тонкий настроечный штифт, выпавший из барабана вальса в 1994 году.',
        'Маэстро Соловьёв уверен: стоит вернуть живой интервал в мелодию, и зацикленность Долины дрогнет.',
      ],
      en: [
        'A fine brass tuning pin missing from the waltz barrel since 1994.',
        'Maestro Solovyov believes restoring a living chord will break the Valley’s looping melody.',
      ],
    },
    {
      id: 'col_reel_suitcase_11_sketch',
      itemId: 'reel_suitcase_11_sketch',
      x: 179,
      z: -253,
      labelRu: 'Пластинка «Живой вальс Сквера»',
      labelEn: '"Living Waltz of Quiet Square" Record',
      ru: [
        'Шеллачная пластинка 1954 года из коллекции Музыкального павильона — единственная, у которой мелодия имеет честный финал.',
      ],
      en: [
        'A 1954 shellac record from the Music Pavilion—the only pressing whose waltz ends instead of looping.',
      ],
    },
  ] as const;

  const reelMeshes = new Map<string, THREE.Mesh>();
  const reelGeo = new THREE.OctahedronGeometry(0.28, 0);
  const reelMat = new THREE.MeshStandardMaterial({
    color: 0xe8c7f5,
    emissive: 0xc278e8,
    emissiveIntensity: 0.85,
    roughness: 0.3,
  });
  for (const r of reelSpecs) {
    const m = new THREE.Mesh(reelGeo, reelMat);
    m.position.set(r.x, getAbandonedParkTerrainHeight(r.x, r.z) + 0.65, r.z);
    root.add(m);
    reelMeshes.set(r.itemId, m);
  }

  return {
    regionId: 'R06_ABANDONED_PARK',
    rootGroup: root,
    activeNpcIds: ['lev_solovyov', 'inna_steklova', 'boris_karuselny'],
    bounds: ABANDONED_PARK_BOUNDS,
    getTerrainHeight: getAbandonedParkTerrainHeight,
    resolveCollision(x, z, playerRadius, out) {
      resolveStandardRegionCollisions(x, z, playerRadius, ABANDONED_PARK_BOUNDS, boxColliders, circleColliders, out);
    },
    getInteractables(world) {
      const collected = world.regions.R06_ABANDONED_PARK.discoveredCollections.col_park_reels ?? [];
      const items: RegionInteractable[] = [
        {
          id: 'tp_park_to_meadow',
          kind: 'transition',
          transitionId: 'tp_park_to_meadow',
          labelRu: 'Калитка 1954 года → Тихая Поляна (R01)',
          labelEn: '1954 Gate → Quiet Meadow (R01)',
          x: 66,
          y: getAbandonedParkTerrainHeight(66, -158),
          z: -158,
          radius: 4.5,
        },
        {
          id: 'tp_park_to_forest',
          kind: 'transition',
          transitionId: 'tp_park_to_forest',
          labelRu: 'Аллея фонарей → Большой лес (R03)',
          labelEn: 'Lantern Alley → Great Forest (R03)',
          x: 66,
          y: getAbandonedParkTerrainHeight(66, -205),
          z: -205,
          radius: 4.5,
        },
        {
          id: 'tp_park_to_lake',
          kind: 'transition',
          transitionId: 'tp_park_to_lake',
          labelRu: 'Спуск от Ротонды → Озёрный край (R04)',
          labelEn: 'Rotunda Steps → Lake Country (R04)',
          x: 245,
          y: getAbandonedParkTerrainHeight(245, -158),
          z: -158,
          radius: 4.5,
        },
        {
          id: 'tp_park_to_north',
          kind: 'transition',
          transitionId: 'tp_park_to_north',
          labelRu: 'Каменная лестница → Северные земли (R07)',
          labelEn: 'Stone Staircase → Northern Lands (R07)',
          x: 230,
          y: getAbandonedParkTerrainHeight(230, -444),
          z: -444,
          radius: 4.5,
        },
        {
          id: 'obj_park_carousel',
          kind: 'poi',
          labelRu: 'Центральная карусель 1954 года',
          labelEn: '1954 Central Carousel',
          x: 225,
          y: getAbandonedParkTerrainHeight(225, -290),
          z: -290,
          radius: 5.5,
          eventId: 'evt_park_lantern_festival',
          inspectRu: [
            'Кованый шатёр с резными деревянными лошадками — сердце старого «Тихого Сквера».',
            'Когда фонари Сквера зажигаются, карусель оживает мягким кругом под незацикленный вальс Соловьёва.',
          ],
          inspectEn: [
            'A wrought-iron pavilion with hand-carved wooden horses—the heart of Quiet Square.',
            'When the park lanterns glow, the carousel turns gently to Solovyov’s living waltz.',
          ],
        },
        {
          id: 'obj_summer_cinema',
          kind: 'secret',
          labelRu: 'Летний кинотеатр (проекция 1966)',
          labelEn: 'Summer Cinema (1966 Projection)',
          x: 165,
          y: getAbandonedParkTerrainHeight(165, -365),
          z: -365,
          radius: 5.0,
          secretId: 'park_1966_cinema_reel',
          inspectRu: [
            'Облупившийся белый экран под открытым небом тихо мерцает в сумерках.',
            'На полотне проступают немые тени праздников 1966 года — ещё до трагедии на льду Зеркального.',
          ],
          inspectEn: [
            'The weathered outdoor cinema screen shimmers softly in the twilight.',
            'Silent silhouettes of the 1966 summer festival flicker across the plaster.',
          ],
        },
      ];

      const npcLabels: Record<string, [string, string]> = {
        lev_solovyov: ['Поговорить с маэстро Соловьёвым', 'Talk to Maestro Solovyov'],
        inna_steklova: ['Поговорить с Инной Стекловой', 'Talk to Inna Steklova'],
        boris_karuselny: ['Поговорить с Борисом Карусельным', 'Talk to Boris Karuselny'],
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
          radius: 3.4,
        });
      }

      for (const r of reelSpecs) {
        if (collected.includes(r.itemId)) continue;
        items.push({
          id: r.id,
          kind: 'collectible',
          collectionId: 'col_park_reels',
          collectionItemId: r.itemId,
          labelRu: r.labelRu,
          labelEn: r.labelEn,
          x: r.x,
          y: getAbandonedParkTerrainHeight(r.x, r.z),
          z: r.z,
          radius: 3.2,
          inspectRu: [...r.ru],
          inspectEn: [...r.en],
        });
      }

      return items;
    },
    update(dt, elapsed, uCtx) {
      const collected = uCtx.world.regions.R06_ABANDONED_PARK.discoveredCollections.col_park_reels ?? [];
      const lit = uCtx.world.consequences.includes('park_lights_restored');

      // Rotate carousel gently when restored (or subtle breeze sway before)
      carouselSpinner.rotation.y += dt * (lit ? 0.35 : 0.04);
      screenMat.emissiveIntensity = 0.18 + Math.sin(elapsed * 4.5) * 0.07;

      for (const [itemId, mesh] of reelMeshes) {
        const gone = collected.includes(itemId);
        mesh.visible = !gone;
        if (!gone) mesh.rotation.y = elapsed * 1.8;
      }

      for (const a of actors) {
        const slot = resolveNpcScheduleSlot(a.npcId, uCtx.world.time, uCtx.world.weather);
        const inPark = slot.regionId === 'R06_ABANDONED_PARK';
        a.rig.group.visible = inPark;
        if (!inPark) continue;
        stepRegionNpcActor(
          a,
          slot.position.x,
          slot.position.z,
          getAbandonedParkTerrainHeight,
          dt,
          elapsed,
          uCtx.playerX,
          uCtx.playerZ,
          uCtx.speakingNpcId === a.npcId
        );
      }
    },
    getAtmosphere(world) {
      return computeRegionTimeAtmosphere(world, {
        daySkyHex: 0xb7cde0,
        dayZenithHex: 0x7a8cb0,
        fogColorHex: 0xd8cce0,
        fogDensity: 0.0042,
        sunTintHex: 0xffe4d6,
      });
    },
    fillMinimapDots(playerX, playerZ, _world, out) {
      out.length = 0;
      const range = 165;
      const norm = (x: number, z: number) => ({
        nx: Math.max(-0.92, Math.min(0.92, (x - playerX) / range)),
        nz: Math.max(-0.92, Math.min(0.92, (z - playerZ) / range)),
      });
      out.push({ id: 'player', nx: 0, nz: 0, kind: 'player' });
      out.push({ id: 'tp_meadow', ...norm(66, -158), kind: 'mailbox' });
      out.push({ id: 'tp_forest', ...norm(66, -205), kind: 'mailbox' });
      out.push({ id: 'tp_lake', ...norm(245, -158), kind: 'mailbox' });
      out.push({ id: 'carousel', ...norm(225, -290), kind: 'landmark' });
      out.push({ id: 'music_pavilion', ...norm(175, -255), kind: 'landmark' });
      out.push({ id: 'conservatory', ...norm(290, -320), kind: 'landmark' });
      out.push({ id: 'cinema', ...norm(165, -365), kind: 'cellar' });
      for (const a of actors) {
        if (!a.rig.group.visible) continue;
        out.push({
          id: a.npcId,
          ...norm(a.x, a.z),
          kind: a.npcId === 'inna_steklova' ? 'mila' : 'pukhlya',
        });
      }
    },
    captureRuntimeSnapshot() {
      return {
        lastVisitedRegion: 'R06_ABANDONED_PARK',
      };
    },
  };
}
