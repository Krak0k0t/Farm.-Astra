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

export const OLD_HIGHWAY_BOUNDS = {
  minX: -220,
  maxX: 240,
  minZ: 60,
  maxZ: 420,
} as const;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Southern Old Highway & Lower Apiaries terrain (`highway_pass_elevation_heightmap`):
 * - Flat valley road & Lower Apiaries basin (Z: 60..260, Y: 0.0..+1.8m)
 * - Sunny eastern rise for Overgrown Lower Hives (82, 4.5, 185)
 * - Steep Southern Pass ascent from Z=265 to Milepost "0" landslide (4, 17.5, 405)
 * - Western Mill Road (-135, 2.0, 168) and Eastern Lake Portage (145, 1.5, 256)
 */
export function getOldHighwayTerrainHeight(x: number, z: number): number {
  // Base dry steppe roll
  let h = 0.65 + Math.sin(x * 0.018) * 0.35 + Math.cos(z * 0.022) * 0.3;

  // Main north-south Old Highway roadbed ribbon (x ~ 0..4, flattened along centerline)
  const roadCenterX = smoothstep(220, 400, z) * 4;
  const distFromRoad = Math.abs(x - roadCenterX);
  const onRoad = 1 - smoothstep(6, 16, distFromRoad);

  // Southern Pass climb (Z: 265 -> 405 climbing to +17.5m)
  const passClimb = smoothstep(262, 405, z);
  h += passClimb * 16.8;

  // Flatten Lower Apiaries basin around Post Office (-18, 195), Klavdia's Diner (26, 215), Stepan's Garage (-45, 245)
  const basinFlat = 1 - smoothstep(235, 285, z);
  if (distFromRoad < 65) {
    const yardT = (1 - smoothstep(32, 65, distFromRoad)) * basinFlat;
    h = THREE.MathUtils.lerp(h, 0.45, yardT * 0.85);
  }

  // Smooth the main highway surface itself
  const highwayBase = passClimb * 17.2 + 0.15;
  h = THREE.MathUtils.lerp(h, highwayBase, onRoad * 0.92);

  // Overgrown Lower Hives sunny rise (82, 4.5, 185)
  const dHives = Math.hypot(x - 82, z - 185);
  if (dHives < 38) {
    h += (1 - smoothstep(10, 38, dHives)) * 4.1;
  }

  // Dry rain gully west of road (x ~ -95, z ~ 200..310)
  const dGully = Math.abs(x + 95);
  if (dGully < 18 && z > 190 && z < 320) {
    h -= (1 - smoothstep(4, 18, dGully)) * 2.1;
  }

  // Western Mill Road approach (-135, 2.0, 168)
  const dMill = Math.hypot(x + 135, z - 168);
  if (dMill < 24) {
    h = THREE.MathUtils.lerp(h, 2.0, 1 - smoothstep(8, 24, dMill));
  }

  // Eastern Lake Portage approach (145, 1.5, 256)
  const dPortage = Math.hypot(x - 145, z - 256);
  if (dPortage < 24) {
    h = THREE.MathUtils.lerp(h, 1.5, 1 - smoothstep(8, 24, dPortage));
  }

  // Perimeter canyon walls flanking Southern Pass
  if (z > 350 && distFromRoad > 24) {
    h += smoothstep(24, 90, distFromRoad) * 6.5;
  }
  if (x < -195) h += smoothstep(-195, -220, x) * 6.0;
  if (x > 215) h += smoothstep(215, 240, x) * 6.0;

  return h;
}

const HIGHWAY_NPC_SPECS: readonly RegionNpcOutfitSpec[] = [
  {
    npcId: 'klavdia_streltsova',
    heightMeters: 1.66,
    coatColor: 0x6e2d39,
    trousersColor: 0x353944,
    hairColor: 0xcbc7c0,
    skinColor: 0xebc6ac,
    apronColor: 0xe6dfd3,
    scarfColor: 0x8a2c3b,
  },
  {
    npcId: 'stepan_kolyosny',
    heightMeters: 1.79,
    coatColor: 0x4b382a,
    trousersColor: 0x2c3440,
    hairColor: 0x6d5239,
    skinColor: 0xe2b796,
  },
  {
    npcId: 'nikolay_conductor',
    heightMeters: 1.75,
    coatColor: 0x485666,
    trousersColor: 0x343d48,
    hairColor: 0x8b8e92,
    skinColor: 0xd9cfc6,
    hatColor: 0x2c3540,
  },
];

function createHighwayBuilding(
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  rotY: number,
  wallColor: number,
  roofColor: number,
  colliders: RegionColliderBox[]
): THREE.Group {
  const y = getOldHighwayTerrainHeight(x, z);
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;

  const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.85 });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffdf99,
    emissive: 0xffa83e,
    emissiveIntensity: 0.58,
    roughness: 0.3,
  });

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.35, 0.5, d + 0.35),
    new THREE.MeshStandardMaterial({ color: 0x7a7873, roughness: 0.95 })
  );
  plinth.position.y = 0.2;
  grp.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = 0.4 + h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  grp.add(body);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.42, d + 0.7), roofMat);
  roof.position.y = 0.4 + h + 0.2;
  roof.castShadow = true;
  grp.add(roof);

  for (const sx of [-w * 0.28, w * 0.28]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.95, 0.1), winMat);
    win.position.set(sx, 0.4 + h * 0.56, d * 0.5 + 0.03);
    grp.add(win);
  }

  const radX = (Math.abs(Math.cos(rotY)) * w + Math.abs(Math.sin(rotY)) * d) * 0.5 + 0.35;
  const radZ = (Math.abs(Math.sin(rotY)) * w + Math.abs(Math.cos(rotY)) * d) * 0.5 + 0.35;
  colliders.push({ minX: x - radX, maxX: x + radX, minZ: z - radZ, maxZ: z + radZ });
  return grp;
}

function createRoadVehicle(
  x: number,
  z: number,
  rotY: number,
  bodyColor: number,
  isBus: boolean,
  colliders: RegionColliderBox[]
): { group: THREE.Group; headlights: THREE.MeshStandardMaterial } {
  const y = getOldHighwayTerrainHeight(x, z);
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.78, metalness: 0.18 });
  const rustMat = new THREE.MeshStandardMaterial({ color: 0x5c3c29, roughness: 0.92 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x202226, roughness: 0.9 });
  const headlights = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xffb347,
    emissiveIntensity: 0.6,
    roughness: 0.25,
  });

  const w = isBus ? 2.4 : 2.2;
  const h = isBus ? 2.25 : 1.75;
  const l = isBus ? 6.8 : 5.4;

  if (isBus) {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), bodyMat);
    hull.position.y = 0.65 + h * 0.5;
    hull.castShadow = true;
    grp.add(hull);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.32, l + 0.04), rustMat);
    stripe.position.y = 1.3;
    grp.add(stripe);
  } else {
    // Flatbed truck: cab + wooden cargo bed
    const cab = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2.0), bodyMat);
    cab.position.set(0, 0.65 + h * 0.5, 1.55);
    cab.castShadow = true;
    grp.add(cab);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.9, 3.2), rustMat);
    bed.position.set(0, 1.15, -1.05);
    bed.castShadow = true;
    grp.add(bed);
  }

  const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.32, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const wx of [-w * 0.48, w * 0.48]) {
    for (const wz of [-l * 0.32, l * 0.32]) {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.position.set(wx, 0.46, wz);
      grp.add(wheel);
    }
  }
  for (const hx of [-w * 0.32, w * 0.32]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), headlights);
    lamp.position.set(hx, 1.1, l * 0.5 + 0.04);
    grp.add(lamp);
  }

  const radX = (Math.abs(Math.cos(rotY)) * w + Math.abs(Math.sin(rotY)) * l) * 0.5 + 0.4;
  const radZ = (Math.abs(Math.sin(rotY)) * w + Math.abs(Math.cos(rotY)) * l) * 0.5 + 0.4;
  colliders.push({ minX: x - radX, maxX: x + radX, minZ: z - radZ, maxZ: z + radZ });
  return { group: grp, headlights };
}

/**
 * Builds the playable 3D region for R05 Old Highway & Lower Apiaries:
 * - Cracked valley highway climbing to Southern Pass Milepost "0" landslide (+17.5m)
 * - Buried Post Office, rusted PAZ "17:00" bus, Klavdia's Diner, Stepan's Garage & truck, Lower Hives
 * - 3 canonical NPCs (Klavdia, Stepan, secret Conductor No. 11), col_highway_stamps, and R01/R02/R04 gates
 */
export async function createOldHighwayRegion(
  ctx: RegionLoadContext
): Promise<PlayableRegionHandle> {
  if (ctx.signal.aborted) {
    throw new Error('Aborted R05 Old Highway load');
  }

  const root = new THREE.Group();
  root.name = 'Region_R05_OLD_HIGHWAY';

  const boxColliders: RegionColliderBox[] = [];
  const circleColliders: RegionColliderCircle[] = [];

  // 1. Displaced Old Highway & Southern Pass Terrain
  const width = OLD_HIGHWAY_BOUNDS.maxX - OLD_HIGHWAY_BOUNDS.minX;
  const depth = OLD_HIGHWAY_BOUNDS.maxZ - OLD_HIGHWAY_BOUNDS.minZ;
  const centerX = (OLD_HIGHWAY_BOUNDS.minX + OLD_HIGHWAY_BOUNDS.maxX) * 0.5;
  const centerZ = (OLD_HIGHWAY_BOUNDS.minZ + OLD_HIGHWAY_BOUNDS.maxZ) * 0.5;

  const terrainGeo = new THREE.PlaneGeometry(width, depth, 96, 88);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const wx = posAttr.getX(i) + centerX;
    const wz = posAttr.getZ(i) + centerZ;
    const wy = getOldHighwayTerrainHeight(wx, wz);
    posAttr.setY(i, wy);

    const roadCenterX = smoothstep(220, 400, wz) * 4;
    const dRoad = Math.abs(wx - roadCenterX);
    if (dRoad < 5.5) {
      c.setHex(0x555659); // Cracked provincial asphalt highway
    } else if (dRoad < 9.5) {
      c.setHex(0x887a62); // Gravel roadside shoulder
    } else if (wy > 9.5) {
      c.setHex(0x7d7a72); // Rocky Southern Pass scree
    } else {
      c.setHex(0x6e734b); // Dry wormwood & steppe grass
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
    roughness: 0.94,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.position.set(centerX, 0, centerZ);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);

  // 2. Five Key Landmarks & Settlements
  // (A) Buried Post Office & Mosaic Bus Shelter (-18, 0, 195) + Rusted PAZ "17:00" Bus
  root.add(createHighwayBuilding(-18, 195, 8.2, 3.3, 6.2, Math.PI * 0.5, 0x8e928f, 0x4f5659, boxColliders));
  const pazBus = createRoadVehicle(-10, 204, 0.08, 0x997c52, true, boxColliders);
  root.add(pazBus.group);

  // (B) Klavdia's Roadside Diner "У Перевала" (26, 0.5, 215)
  root.add(createHighwayBuilding(26, 215, 9.0, 3.5, 6.6, -Math.PI * 0.48, 0x8c6449, 0x5c362e, boxColliders));

  // (C) Stepan's Garage & Flatbed Supply Truck (-45, 1.0, 245)
  root.add(createHighwayBuilding(-45, 245, 9.4, 3.8, 6.8, Math.PI * 0.42, 0x626b6e, 0x3b4045, boxColliders));
  const stepanTruck = createRoadVehicle(-34, 246, Math.PI * 0.35, 0x486658, false, boxColliders);
  root.add(stepanTruck.group);

  // (D) Overgrown Lower Hives on eastern sunny rise (82, 4.5, 185)
  const hiveMat = new THREE.MeshStandardMaterial({ color: 0x7b6346, roughness: 0.92 });
  const hiveGeo = new THREE.CylinderGeometry(0.42, 0.48, 1.35, 8);
  for (let i = 0; i < 6; i++) {
    const hx = 79 + (i % 3) * 2.8;
    const hz = 183 + Math.floor(i / 3) * 3.1;
    const hive = new THREE.Mesh(hiveGeo, hiveMat);
    hive.position.set(hx, getOldHighwayTerrainHeight(hx, hz) + 0.65, hz);
    hive.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.08;
    root.add(hive);
    circleColliders.push({ x: hx, z: hz, r: 0.6 });
  }

  // (E) Southern Pass Landslide & Milepost "0" (4, 17.5, 405)
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x6d6a64, roughness: 0.95 });
  const screeGroup = new THREE.Group();
  screeGroup.position.set(4, getOldHighwayTerrainHeight(4, 405), 405);
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2 + (i % 3) * 0.9, 0), rockMat);
    b.position.set(-7 + i * 2.4, 1.2 + (i % 2) * 1.1, 2.5 + (i % 3) * 1.2);
    screeGroup.add(b);
  }
  const milepost = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 1.6, 0.35),
    new THREE.MeshStandardMaterial({ color: 0xdedbd2, roughness: 0.85 })
  );
  milepost.position.set(-3.2, 0.8, -2.5);
  screeGroup.add(milepost);
  root.add(screeGroup);
  boxColliders.push({ minX: -5, maxX: 13, minZ: 405, maxZ: 414 });

  // 3. Instanced Telegraph Poles along Old Highway + Steppe Pines/Shrubs
  const poleCoords: Array<[number, number, number]> = [];
  for (let z = 78; z <= 392; z += 26) {
    const px = smoothstep(220, 400, z) * 4 + 9.5;
    poleCoords.push([px, getOldHighwayTerrainHeight(px, z), z]);
  }
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.14, 6.2, 6);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x52453a, roughness: 0.93 });
  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, poleCoords.length);
  const dummy = new THREE.Object3D();
  poleCoords.forEach(([px, py, pz], idx) => {
    dummy.position.set(px, py + 3.0, pz);
    dummy.rotation.set(0, 0, (idx % 2 === 0 ? 1 : -1) * 0.06);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(idx, dummy.matrix);
    circleColliders.push({ x: px, z: pz, r: 0.35 });
  });
  root.add(poleInst);

  // Sparse wind-bent pines & sea-buckthorn bushes off the highway
  let seed = 5059;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const treeCoords: Array<[number, number, number]> = [];
  for (let i = 0; i < 200; i++) {
    const tx = -205 + rand() * 430;
    const tz = 72 + rand() * 320;
    const rc = smoothstep(220, 400, tz) * 4;
    if (Math.abs(tx - rc) < 16) continue;
    if (Math.hypot(tx - 26, tz - 215) < 16 || Math.hypot(tx + 45, tz - 245) < 18 || Math.hypot(tx + 18, tz - 195) < 16) continue;
    if (Math.hypot(tx + 135, tz - 168) < 14 || Math.hypot(tx - 145, tz - 256) < 14) continue;
    treeCoords.push([tx, getOldHighwayTerrainHeight(tx, tz), tz]);
    if (treeCoords.length >= 105) break;
  }
  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.16, 0.25, 3.4, 6),
    poleMat,
    treeCoords.length
  );
  const canopyInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.75, 4.8, 7),
    new THREE.MeshStandardMaterial({ color: 0x455a3b, roughness: 0.9 }),
    treeCoords.length
  );
  treeCoords.forEach(([tx, ty, tz], idx) => {
    const s = 0.8 + (idx % 5) * 0.12;
    dummy.position.set(tx, ty + 1.65 * s, tz);
    dummy.rotation.set(0, idx * 0.8, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(tx, ty + 4.4 * s, tz);
    dummy.updateMatrix();
    canopyInst.setMatrixAt(idx, dummy.matrix);
  });
  root.add(trunkInst, canopyInst);

  // 4. Three Active Transition Signposts (R01 North, R02 Northwest, R04 East)
  root.add(buildTransitionSignpost(0, getOldHighwayTerrainHeight(0, 64), 64, 0, 0xffe49e));
  root.add(buildTransitionSignpost(-135, getOldHighwayTerrainHeight(-135, 168), 168, -Math.PI * 0.25, 0xf2c98a));
  root.add(buildTransitionSignpost(145, getOldHighwayTerrainHeight(145, 256), 256, Math.PI * 0.4, 0x8cd4f5));

  // 5. Three Canonical Highway NPCs (Klavdia, Stepan, Secret Conductor No. 11)
  const actors: LiveRegionNpcActor[] = HIGHWAY_NPC_SPECS.map((spec) => {
    const slot = resolveNpcScheduleSlot(spec.npcId, ctx.world.time, ctx.world.weather);
    const sx = slot.regionId === 'R05_OLD_HIGHWAY' ? slot.position.x : spec.npcId === 'stepan_kolyosny' ? -45 : spec.npcId === 'nikolay_conductor' ? -16 : 26;
    const sz = slot.regionId === 'R05_OLD_HIGHWAY' ? slot.position.z : spec.npcId === 'stepan_kolyosny' ? 245 : spec.npcId === 'nikolay_conductor' ? 196 : 215;
    const actor = buildRegionNpcActor(spec, sx, getOldHighwayTerrainHeight(sx, sz), sz);
    root.add(actor.rig.group);
    return actor;
  });

  // 6. Collectibles (`col_highway_stamps`)
  const stampSpecs = [
    {
      id: 'col_stamp_1994_postmark',
      itemId: 'stamp_1994_postmark',
      x: -14,
      z: 199,
      labelRu: 'Латунный штемпель «17.10.1994»',
      labelEn: 'Brass Postmark "17.10.1994"',
      ru: [
        'Тяжёлый почтовый штемпель с датой последнего рейса на скамье полустанка.',
        'На металле ещё держится синяя мастика — дата на колёсике заклинила навсегда.',
      ],
      en: [
        'A heavy brass postal stamp resting on the bus shelter bench.',
        'Blue ink still clings to its date wheel, jammed permanently on October 17, 1994.',
      ],
    },
    {
      id: 'col_ticket_1700_return',
      itemId: 'ticket_1700_return',
      x: 22,
      z: 213,
      labelRu: 'Надорванный обратный билет на 17:00',
      labelEn: 'Torn 17:00 Return Ticket',
      ru: [
        'Выцветший автобусный билет, который кондуктор Николай передал Клавдии перед уходом в туман.',
        'На обороте карандашом выведено: «Передай, если дорога закроется».',
      ],
      en: [
        'A faded bus ticket Conductor Nikolay handed to Klavdia before stepping into the fog.',
        'Penciled on the back: "Pass this on if the road closes."',
      ],
    },
    {
      id: 'col_stamp_lower_hives',
      itemId: 'stamp_lower_apiaries_wax',
      x: 82,
      z: 185,
      labelRu: 'Восковая печать Нижних Пасек',
      labelEn: 'Lower Apiaries Wax Seal',
      ru: [
        'Под крышкой старого улья-колоды спрятана восковая печать с почерком молодой тётушки Ро.',
        'Именно здесь дед Пухля и Ро когда-то учились отличать живой мёд от «долгой» земли.',
      ],
      en: [
        'Hidden beneath an old log hive lies a wax seal bearing young Aunt Ro’s handwriting.',
        'Here Pukhlya and Ro first learned to tell living honey from the long earth.',
      ],
    },
    {
      id: 'col_waybill_milepost_zero',
      itemId: 'waybill_milepost_zero',
      x: 2,
      z: 400,
      labelRu: 'Путевой лист у столба «0»',
      labelEn: 'Milepost "0" Waybill',
      ru: [
        'Путевой лист рейса «Бережки — Город» с одиннадцатью фамилиями, зажатый под камнем у обвала.',
        'Напротив одиннадцатой строки стоит аккуратная подпись кондуктора Николая.',
      ],
      en: [
        'The Berezhki–City waybill listing eleven names, tucked beneath a stone at the landslide.',
        'Beside the eleventh line sits Conductor Nikolay’s neat signature.',
      ],
    },
  ] as const;

  const stampMeshes = new Map<string, THREE.Mesh>();
  const stampGeo = new THREE.OctahedronGeometry(0.28, 0);
  const stampMat = new THREE.MeshStandardMaterial({
    color: 0xf4cf84,
    emissive: 0xd99236,
    emissiveIntensity: 0.85,
    roughness: 0.35,
  });
  for (const s of stampSpecs) {
    const m = new THREE.Mesh(stampGeo, stampMat);
    m.position.set(s.x, getOldHighwayTerrainHeight(s.x, s.z) + 0.65, s.z);
    root.add(m);
    stampMeshes.set(s.itemId, m);
  }

  return {
    regionId: 'R05_OLD_HIGHWAY',
    rootGroup: root,
    activeNpcIds: ['klavdia_streltsova', 'stepan_kolyosny', 'nikolay_conductor'],
    bounds: OLD_HIGHWAY_BOUNDS,
    getTerrainHeight: getOldHighwayTerrainHeight,
    resolveCollision(x, z, playerRadius, out) {
      resolveStandardRegionCollisions(x, z, playerRadius, OLD_HIGHWAY_BOUNDS, boxColliders, circleColliders, out);
    },
    getInteractables(world) {
      const collected = world.regions.R05_OLD_HIGHWAY.discoveredCollections.col_highway_stamps ?? [];
      const items: RegionInteractable[] = [
        {
          id: 'tp_highway_to_meadow',
          kind: 'transition',
          transitionId: 'tp_highway_to_meadow',
          labelRu: 'Вернуться на Тихую Поляну (R01)',
          labelEn: 'Return to Quiet Meadow (R01)',
          x: 0,
          y: getOldHighwayTerrainHeight(0, 64),
          z: 64,
          radius: 4.5,
        },
        {
          id: 'tp_highway_to_village',
          kind: 'transition',
          transitionId: 'tp_highway_to_village',
          labelRu: 'Мельничный просёлок → Бережки (R02)',
          labelEn: 'Mill Road → Old Village (R02)',
          x: -135,
          y: getOldHighwayTerrainHeight(-135, 168),
          z: 168,
          radius: 4.5,
        },
        {
          id: 'tp_highway_to_lake',
          kind: 'transition',
          transitionId: 'tp_highway_to_lake',
          labelRu: 'Озёрный волок → Озёрный край (R04)',
          labelEn: 'Lake Portage → Lake Country (R04)',
          x: 145,
          y: getOldHighwayTerrainHeight(145, 256),
          z: 256,
          radius: 4.5,
        },
        {
          id: 'obj_buried_post_office',
          kind: 'poi',
          labelRu: 'Полустанок Нижние Пасеки и автобус «17:00»',
          labelEn: 'Lower Apiaries Stop & "17:00" Bus',
          x: -12,
          y: getOldHighwayTerrainHeight(-12, 198),
          z: 198,
          radius: 4.5,
          eventId: 'evt_highway_1700_bus_echo',
          inspectRu: [
            'Старая будка Погребённой почты с выцветшим расписанием 1994 года и ржавый «ПАЗ» с табличкой «17:00».',
            'Каждый вечер без десяти пять Клавдия выходит сюда с часами, вслушиваясь в тишину южной дороги.',
          ],
          inspectEn: [
            'The Buried Post Office booth with its 1994 timetable beside a rusted PAZ bus marked "17:00."',
            'Every day at 16:50 Klavdia steps onto this platform, listening into the southern road.',
          ],
        },
        {
          id: 'obj_southern_pass_landslide',
          kind: 'secret',
          labelRu: 'Оползень на столбе «0» (Южный перевал)',
          labelEn: 'Milepost "0" Landslide (Southern Pass)',
          x: 4,
          y: getOldHighwayTerrainHeight(4, 403),
          z: 403,
          radius: 5.0,
          secretId: 'southern_pass_milepost_zero',
          inspectRu: [
            'Каменный обвал на нулевом километре — единственная дорога из Долины в большой мир.',
            'В тумане сквозь камни будто мерцают габаритные огни, а Степан и Зоя спорят с Пухлей, стоит ли расчищать перевал.',
          ],
          inspectEn: [
            'The rockslide at Milepost "0"—the Valley’s sole road to the outside world.',
            'In fog, amber marker lights seem to flicker behind the boulders while Stepan and Zoya debate clearing the pass.',
          ],
        },
      ];

      const npcLabels: Record<string, [string, string]> = {
        klavdia_streltsova: ['Поговорить с диспетчером Клавдией', 'Talk to Dispatcher Klavdia'],
        stepan_kolyosny: ['Поговорить со Степаном Колёсным', 'Talk to Stepan Kolyosny'],
        nikolay_conductor: ['Поговорить с Кондуктором № 11', 'Talk to Conductor No. 11'],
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

      for (const s of stampSpecs) {
        if (collected.includes(s.itemId)) continue;
        items.push({
          id: s.id,
          kind: 'collectible',
          collectionId: 'col_highway_stamps',
          collectionItemId: s.itemId,
          labelRu: s.labelRu,
          labelEn: s.labelEn,
          x: s.x,
          y: getOldHighwayTerrainHeight(s.x, s.z),
          z: s.z,
          radius: 3.2,
          inspectRu: [...s.ru],
          inspectEn: [...s.en],
        });
      }

      return items;
    },
    update(dt, elapsed, uCtx) {
      const collected = uCtx.world.regions.R05_OLD_HIGHWAY.discoveredCollections.col_highway_stamps ?? [];
      const is1700Window = uCtx.world.time.minuteOfDay >= 990 && uCtx.world.time.minuteOfDay <= 1080;

      // Flicker PAZ bus headlights during 17:00 echo window or dusk
      pazBus.headlights.emissiveIntensity = is1700Window
        ? 1.4 + Math.sin(elapsed * 6.0) * 0.4
        : 0.25;

      for (const [itemId, mesh] of stampMeshes) {
        const gone = collected.includes(itemId);
        mesh.visible = !gone;
        if (!gone) mesh.rotation.y = elapsed * 1.8;
      }

      for (const a of actors) {
        if (a.npcId === 'nikolay_conductor') {
          // Conductor No. 11 manifests during 17:00 window or elevated Root Memory drift
          const manifest = is1700Window || uCtx.world.rootMemory.driftLevel >= 0.35;
          a.rig.group.visible = manifest;
          if (!manifest) continue;
          stepRegionNpcActor(
            a,
            -16,
            196,
            getOldHighwayTerrainHeight,
            dt,
            elapsed,
            uCtx.playerX,
            uCtx.playerZ,
            uCtx.speakingNpcId === a.npcId
          );
          continue;
        }
        const slot = resolveNpcScheduleSlot(a.npcId, uCtx.world.time, uCtx.world.weather);
        const inHighway = slot.regionId === 'R05_OLD_HIGHWAY';
        a.rig.group.visible = inHighway;
        if (!inHighway) continue;
        stepRegionNpcActor(
          a,
          slot.position.x,
          slot.position.z,
          getOldHighwayTerrainHeight,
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
        daySkyHex: 0xc2cfd8,
        dayZenithHex: 0x7b8f9e,
        fogColorHex: 0xd1c7b8,
        fogDensity: 0.0044,
        sunTintHex: 0xffe2be,
      });
    },
    fillMinimapDots(playerX, playerZ, _world, out) {
      out.length = 0;
      const range = 185;
      const norm = (x: number, z: number) => ({
        nx: Math.max(-0.92, Math.min(0.92, (x - playerX) / range)),
        nz: Math.max(-0.92, Math.min(0.92, (z - playerZ) / range)),
      });
      out.push({ id: 'player', nx: 0, nz: 0, kind: 'player' });
      out.push({ id: 'tp_meadow', ...norm(0, 64), kind: 'mailbox' });
      out.push({ id: 'tp_village', ...norm(-135, 168), kind: 'mailbox' });
      out.push({ id: 'tp_lake', ...norm(145, 256), kind: 'mailbox' });
      out.push({ id: 'post_office', ...norm(-18, 195), kind: 'landmark' });
      out.push({ id: 'klavdia_diner', ...norm(26, 215), kind: 'landmark' });
      out.push({ id: 'stepan_garage', ...norm(-45, 245), kind: 'landmark' });
      out.push({ id: 'lower_hives', ...norm(82, 185), kind: 'coop' });
      out.push({ id: 'milepost_zero', ...norm(4, 405), kind: 'cellar' });
      for (const a of actors) {
        if (!a.rig.group.visible) continue;
        out.push({
          id: a.npcId,
          ...norm(a.x, a.z),
          kind: a.npcId === 'klavdia_streltsova' ? 'mila' : 'pukhlya',
        });
      }
    },
    captureRuntimeSnapshot() {
      return {
        lastVisitedRegion: 'R05_OLD_HIGHWAY',
      };
    },
  };
}
