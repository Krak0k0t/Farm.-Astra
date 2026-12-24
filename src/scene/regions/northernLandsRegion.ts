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

export const NORTHERN_LANDS_BOUNDS = {
  minX: -180,
  maxX: 260,
  minZ: -880,
  maxZ: -500,
} as const;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Alpine plateau & glacial ridge topography (`northern_glacier_heightmap`):
 * - Southern trailheads at Y ~ +29.5..+31m (-65,-506 Forester's Trail & 230,-506 Stone Staircase)
 * - Mid-alpine ridge plateau: Stone Circle (165, 58, -610), Horizon-4 Observatory (45, 64, -690), Borehole Shaft #4 (112, 52, -740)
 * - High glacial crest: Cold Source Ice Grotto (-42, 76, -835) climbing to +82m snow line
 */
export function getNorthernLandsTerrainHeight(x: number, z: number): number {
  // Base dramatic alpine climb from Z=-500 (+29.5m) to Z=-880 (+79m)
  const northT = smoothstep(-500, -875, z);
  let h = 29.5 + northT * 49.5 + Math.sin(x * 0.017) * 1.8 + Math.cos(z * 0.02) * 1.6;

  // Flatten Observatory Horizon-4 plateau (45, 64, -690)
  const dObs = Math.hypot(x - 45, z + 690);
  if (dObs < 34) {
    h = THREE.MathUtils.lerp(h, 64.0, 1 - smoothstep(14, 34, dObs));
  }

  // Borehole Shaft #4 recessed rock cut (112, 52, -740)
  const dShaft = Math.hypot(x - 112, z + 740);
  if (dShaft < 30) {
    h = THREE.MathUtils.lerp(h, 52.0, 1 - smoothstep(10, 30, dShaft));
  }

  // Cold Source Ice Grotto glacial shelf (-42, 76, -835)
  const dGlacier = Math.hypot(x + 42, z + 835);
  if (dGlacier < 32) {
    h = THREE.MathUtils.lerp(h, 76.0, 1 - smoothstep(12, 32, dGlacier));
  }

  // Ancient Boundary Stone Circle overlook (165, 58, -610)
  const dCircle = Math.hypot(x - 165, z + 610);
  if (dCircle < 28) {
    h = THREE.MathUtils.lerp(h, 58.0, 1 - smoothstep(12, 28, dCircle));
  }

  // Smooth southern trailheads
  const dForestGate = Math.hypot(x + 65, z + 506);
  if (dForestGate < 24) {
    h = THREE.MathUtils.lerp(h, 29.5, 1 - smoothstep(8, 24, dForestGate));
  }
  const dParkGate = Math.hypot(x - 230, z + 506);
  if (dParkGate < 24) {
    h = THREE.MathUtils.lerp(h, 31.0, 1 - smoothstep(8, 24, dParkGate));
  }

  return h;
}

const NORTH_NPC_SPECS: readonly RegionNpcOutfitSpec[] = [
  {
    npcId: 'ksenia_lednyova',
    heightMeters: 1.72,
    coatColor: 0x2e4f68,
    trousersColor: 0x262f38,
    hairColor: 0x2e2a29,
    skinColor: 0xebd0bc,
    scarfColor: 0xc95a42,
  },
];

/**
 * Builds the playable 3D region for R07 Northern Lands (Hoarfrost Ridge):
 * - High-altitude glacial plateau (+29.5m..+82m) with Horizon-4 Observatory (copper dome + radio mast),
 *   1978 Borehole Shaft #4 portal, Cold Source Ice Grotto, and 11-stone Ancient Boundary Circle
 * - Prof. Ksenia Lednyova with live schedule & RU/EN dialogues, col_horizon4_cores collectibles, and R03/R06 transitions
 */
export async function createNorthernLandsRegion(
  ctx: RegionLoadContext
): Promise<PlayableRegionHandle> {
  if (ctx.signal.aborted) {
    throw new Error('Aborted R07 Northern Lands load');
  }

  const root = new THREE.Group();
  root.name = 'Region_R07_NORTHERN_LANDS';

  const boxColliders: RegionColliderBox[] = [];
  const circleColliders: RegionColliderCircle[] = [];

  // 1. Alpine & Glacial Plateau Terrain
  const width = NORTHERN_LANDS_BOUNDS.maxX - NORTHERN_LANDS_BOUNDS.minX;
  const depth = NORTHERN_LANDS_BOUNDS.maxZ - NORTHERN_LANDS_BOUNDS.minZ;
  const centerX = (NORTHERN_LANDS_BOUNDS.minX + NORTHERN_LANDS_BOUNDS.maxX) * 0.5;
  const centerZ = (NORTHERN_LANDS_BOUNDS.minZ + NORTHERN_LANDS_BOUNDS.maxZ) * 0.5;

  const terrainGeo = new THREE.PlaneGeometry(width, depth, 96, 88);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const wx = posAttr.getX(i) + centerX;
    const wz = posAttr.getZ(i) + centerZ;
    const wy = getNorthernLandsTerrainHeight(wx, wz);
    posAttr.setY(i, wy);

    if (wy > 71) {
      c.setHex(0xdcebf7); // Eternal glacial snowfield
    } else if (wy > 56) {
      c.setHex(0x88939c); // High alpine granite & lichen
    } else if (wy > 42) {
      c.setHex(0x6e7869); // Sub-alpine scree & moss
    } else {
      c.setHex(0x556950); // Lower timberline meadow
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
    roughness: 0.9,
    metalness: 0.04,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.position.set(centerX, 0, centerZ);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);

  // 2. Horizon-4 Observatory (45, 64, -690) — 1974 stone functionalism + patinated copper dome + radio mast
  const obsY = getNorthernLandsTerrainHeight(45, -690);
  const obsGroup = new THREE.Group();
  obsGroup.position.set(45, obsY, -690);

  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x8f9496, roughness: 0.92 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0x4b8779, roughness: 0.45, metalness: 0.55 });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a0,
    emissive: 0xffb347,
    emissiveIntensity: 0.72,
    roughness: 0.25,
  });

  const obsBase = new THREE.Mesh(new THREE.BoxGeometry(12.5, 4.4, 9.5), concreteMat);
  obsBase.position.y = 2.2;
  obsBase.castShadow = true;
  const obsDrum = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 2.8, 16), concreteMat);
  obsDrum.position.set(0, 5.6, 0);
  const obsDome = new THREE.Mesh(
    new THREE.SphereGeometry(4.25, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    copperMat
  );
  obsDome.position.set(0, 7.0, 0);
  const obsMast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.14, 9.5, 6),
    new THREE.MeshStandardMaterial({ color: 0x4d5459, roughness: 0.7 })
  );
  obsMast.position.set(5.4, 6.2, -3.2);
  for (const wx of [-3.6, 0, 3.6]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 0.14), winMat);
    w.position.set(wx, 2.6, 4.8);
    obsGroup.add(w);
  }
  obsGroup.add(obsBase, obsDrum, obsDome, obsMast);
  root.add(obsGroup);
  boxColliders.push({ minX: 38.2, maxX: 51.8, minZ: -695.2, maxZ: -684.8 });

  // 3. Borehole Shaft #4 Portal (1978) at (112, 52, -740)
  const shaftY = getNorthernLandsTerrainHeight(112, -740);
  const shaftGroup = new THREE.Group();
  shaftGroup.position.set(112, shaftY, -740);
  const portalArch = new THREE.Mesh(new THREE.BoxGeometry(6.8, 5.2, 3.4), concreteMat);
  portalArch.position.y = 2.6;
  const shaftMouthMat = new THREE.MeshStandardMaterial({
    color: 0x1a1e24,
    emissive: 0xe6a145,
    emissiveIntensity: 0.15,
    roughness: 0.8,
  });
  const shaftMouth = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.6, 3.6), shaftMouthMat);
  shaftMouth.position.y = 1.9;
  shaftGroup.add(portalArch, shaftMouth);
  root.add(shaftGroup);
  boxColliders.push({ minX: 108.5, maxX: 115.5, minZ: -742, maxZ: -738 });

  // 4. Cold Source Ice Grotto (-42, 76, -835)
  const iceY = getNorthernLandsTerrainHeight(-42, -835);
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0x9ed8f2,
    emissive: 0x3b7899,
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.15,
  });
  const glacierArch = new THREE.Mesh(new THREE.TorusGeometry(6.5, 2.2, 8, 16, Math.PI), iceMat);
  glacierArch.position.set(-42, iceY + 1.0, -835);
  root.add(glacierArch);
  circleColliders.push({ x: -48.5, z: -835, r: 2.2 }, { x: -35.5, z: -835, r: 2.2 });

  // 5. Ancient Boundary Stone Circle (165, 58, -610) — 11 weathered standing stones
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6f757a, roughness: 0.94 });
  const stoneGeo = new THREE.BoxGeometry(0.95, 2.8, 0.65);
  const stoneInst = new THREE.InstancedMesh(stoneGeo, stoneMat, 11);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const sx = 165 + Math.cos(a) * 9.5;
    const sz = -610 + Math.sin(a) * 9.5;
    const sy = getNorthernLandsTerrainHeight(sx, sz);
    dummy.position.set(sx, sy + 1.3, sz);
    dummy.rotation.set(0, -a, (i % 2 === 0 ? 1 : -1) * 0.06);
    dummy.scale.set(1, 0.85 + (i % 3) * 0.15, 1);
    dummy.updateMatrix();
    stoneInst.setMatrixAt(i, dummy.matrix);
    circleColliders.push({ x: sx, z: sz, r: 0.75 });
  }
  root.add(stoneInst);

  // 6. Instanced Alpine Krummholz Pines & Granite Boulders
  let seed = 7079;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const pineCoords: Array<[number, number, number]> = [];
  for (let i = 0; i < 200; i++) {
    const px = -168 + rand() * 415;
    const pz = -720 + rand() * 208;
    const py = getNorthernLandsTerrainHeight(px, pz);
    if (py > 62) continue; // Above timberline
    if (Math.hypot(px - 45, pz + 690) < 22 || Math.hypot(px - 112, pz + 740) < 18 || Math.hypot(px - 165, pz + 610) < 16) continue;
    pineCoords.push([px, py, pz]);
    if (pineCoords.length >= 90) break;
  }
  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.15, 0.24, 2.8, 6),
    new THREE.MeshStandardMaterial({ color: 0x4b3f35, roughness: 0.94 }),
    Math.max(1, pineCoords.length)
  );
  const canopyInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.55, 3.9, 7),
    new THREE.MeshStandardMaterial({ color: 0x2f4d3b, roughness: 0.9 }),
    Math.max(1, pineCoords.length)
  );
  pineCoords.forEach(([px, py, pz], idx) => {
    const s = 0.75 + (idx % 4) * 0.14;
    dummy.position.set(px, py + 1.4 * s, pz);
    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(px, py + 3.6 * s, pz);
    dummy.updateMatrix();
    canopyInst.setMatrixAt(idx, dummy.matrix);
  });
  root.add(trunkInst, canopyInst);

  // 7. Transition Signposts (R03 Forest southwest, R06 Park southeast)
  root.add(buildTransitionSignpost(-65, getNorthernLandsTerrainHeight(-65, -506), -506, Math.PI, 0x9ce3b4));
  root.add(buildTransitionSignpost(230, getNorthernLandsTerrainHeight(230, -506), -506, Math.PI, 0xd8a8f0));

  // 8. Canonical NPC: Prof. Ksenia Lednyova
  const actors: LiveRegionNpcActor[] = NORTH_NPC_SPECS.map((spec) => {
    const slot = resolveNpcScheduleSlot(spec.npcId, ctx.world.time, ctx.world.weather);
    const sx = slot.regionId === 'R07_NORTHERN_LANDS' ? slot.position.x : 45;
    const sz = slot.regionId === 'R07_NORTHERN_LANDS' ? slot.position.z : -683;
    const actor = buildRegionNpcActor(spec, sx, getNorthernLandsTerrainHeight(sx, sz), sz);
    root.add(actor.rig.group);
    return actor;
  });

  // 9. Collectibles (`col_horizon4_cores`)
  const coreSpecs = [
    {
      id: 'col_core_1978_shaft4',
      itemId: 'core_1978_shaft4',
      x: 109,
      z: -735,
      labelRu: 'Буровой керн № 4 (1978 г.)',
      labelEn: '1978 Borehole Core #4',
      ru: [
        'Стеклянный цилиндр с окаменелым янтарным корневым волокном из глубины 24 метра.',
        'На этикетке почерк профессора Бориса Леднёва: «Биологический резонатор — бурение остановить немедленно».',
      ],
      en: [
        'A glass core tube holding fossilized amber root fiber from 24 meters below.',
        'Labeled in Prof. Boris Lednyov’s hand: "Biological resonator—halt drilling immediately."',
      ],
    },
    {
      id: 'col_crystal_cold_source',
      itemId: 'crystal_cold_source',
      x: -42,
      z: -830,
      labelRu: 'Резонансный кристалл Холодного Истока',
      labelEn: 'Cold Source Resonance Crystal',
      ru: [
        'Прозрачный ледниковый кристалл из проталины Холодного Истока — чистый камертон подземных вод Долины.',
      ],
      en: [
        'A clear glacial crystal from the Cold Source thaw—a pure tuning fork for the Valley’s subterranean waters.',
      ],
    },
    {
      id: 'col_tape_lednyov_1986',
      itemId: 'tape_lednyov_1986',
      x: 50,
      z: -684,
      labelRu: 'Архивная катушка «Горизонт-4» (1986)',
      labelEn: '1986 Horizon-4 Archive Reel',
      ru: [
        'Магнитная лента последнего года экспедиции — на второй дорожке слышен голос молодой Ро и предупреждение об эхе.',
      ],
      en: [
        'A magnetic reel from the expedition’s final year—its second track holds young Ro’s voice warning of memory echo.',
      ],
    },
    {
      id: 'col_stone_circle_rune',
      itemId: 'marker_stone_circle_rune',
      x: 165,
      z: -610,
      labelRu: 'Межевой камень одиннадцати теней',
      labelEn: 'Boundary Stone of Eleven Shadows',
      ru: [
        'Древний геодезический знак в центре каменного круга: все одиннадцать камней указывают точно на Погреб Дома Ро.',
      ],
      en: [
        'An ancient survey marker at the circle’s center—all eleven stones align straight toward Aunt Ro’s cellar.',
      ],
    },
  ] as const;

  const coreMeshes = new Map<string, THREE.Mesh>();
  const coreGeo = new THREE.OctahedronGeometry(0.3, 0);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x9ce3ff,
    emissive: 0x4fb3e8,
    emissiveIntensity: 0.95,
    roughness: 0.22,
  });
  for (const r of coreSpecs) {
    const m = new THREE.Mesh(coreGeo, coreMat);
    m.position.set(r.x, getNorthernLandsTerrainHeight(r.x, r.z) + 0.7, r.z);
    root.add(m);
    coreMeshes.set(r.itemId, m);
  }

  return {
    regionId: 'R07_NORTHERN_LANDS',
    rootGroup: root,
    activeNpcIds: ['ksenia_lednyova'],
    bounds: NORTHERN_LANDS_BOUNDS,
    getTerrainHeight: getNorthernLandsTerrainHeight,
    resolveCollision(x, z, playerRadius, out) {
      resolveStandardRegionCollisions(x, z, playerRadius, NORTHERN_LANDS_BOUNDS, boxColliders, circleColliders, out);
    },
    getInteractables(world) {
      const collected = world.regions.R07_NORTHERN_LANDS.discoveredCollections.col_horizon4_cores ?? [];
      const items: RegionInteractable[] = [
        {
          id: 'tp_north_to_forest',
          kind: 'transition',
          transitionId: 'tp_north_to_forest',
          labelRu: 'Тропа Лесника → Большой лес (R03)',
          labelEn: 'Forester’s Trail → Great Forest (R03)',
          x: -65,
          y: getNorthernLandsTerrainHeight(-65, -506),
          z: -506,
          radius: 4.5,
        },
        {
          id: 'tp_north_to_park',
          kind: 'transition',
          transitionId: 'tp_north_to_park',
          labelRu: 'Каменная лестница → Заброшенный парк (R06)',
          labelEn: 'Stone Staircase → Abandoned Park (R06)',
          x: 230,
          y: getNorthernLandsTerrainHeight(230, -506),
          z: -506,
          radius: 4.5,
        },
        {
          id: 'tp_north_shaft_to_gallery',
          kind: 'transition',
          transitionId: 'tp_north_shaft_to_gallery',
          labelRu: 'Буровая штольня № 4 → Галерея корней (R08)',
          labelEn: 'Borehole Shaft #4 → Root Gallery (R08)',
          x: 112,
          y: getNorthernLandsTerrainHeight(112, -736),
          z: -736,
          radius: 4.5,
        },
        {
          id: 'obj_observatory_h4',
          kind: 'poi',
          labelRu: 'Обсерватория «Горизонт-4» (сейсмограф 1974)',
          labelEn: 'Horizon-4 Observatory (1974 Seismograph)',
          x: 45,
          y: getNorthernLandsTerrainHeight(45, -684),
          z: -684,
          radius: 4.5,
          eventId: 'evt_north_tape_decode',
          inspectRu: [
            'Станция 1974 года под медным куполом: сейсмограф рисует ровную янтарную волну, совпадающую с пульсом пруда на Тихой Поляне.',
            'Отсюда видна вся Долина — от Бережков и Зеркального озера до Южного перевала.',
          ],
          inspectEn: [
            'The 1974 copper-domed station: its seismograph traces a steady amber wave matching Quiet Meadow’s pond.',
            'From this ridge the entire Valley unfolds from Berezhki and Mirror Lake to Southern Pass.',
          ],
        },
        {
          id: 'obj_borehole_shaft_4',
          kind: 'secret',
          labelRu: 'Буровая штольня № 4 (1978)',
          labelEn: 'Borehole Shaft #4 (1978)',
          x: 112,
          y: getNorthernLandsTerrainHeight(112, -736),
          z: -736,
          radius: 4.8,
          secretId: 'horizon4_shaft4_portal',
          inspectRu: [
            'Законсервированный бетонный портал буровой штольни 1978 года — из глубины тянет тёплым геотермальным воздухом Галереи корней (R08).',
          ],
          inspectEn: [
            'The sealed concrete portal of 1978 Borehole Shaft #4—warm geothermal air rises from the Root Gallery (R08) below.',
          ],
        },
        {
          id: 'obj_cold_source_grotto',
          kind: 'poi',
          labelRu: 'Ледниковый грот «Холодный Исток»',
          labelEn: 'Cold Source Ice Grotto',
          x: -42,
          y: getNorthernLandsTerrainHeight(-42, -833),
          z: -833,
          radius: 5.0,
          eventId: 'evt_north_summer_glacier_niche',
          inspectRu: [
            'Ледяной свод на высоте +76 м, откуда берёт начало река Светлушка.',
            'В прозрачном голубом льду видны древние растительные волокна и золотистые прожилки.',
          ],
          inspectEn: [
            'A blue ice vault at +76m elevation where the Svetlushka River is born.',
            'Ancient root fibers and golden veins shimmer frozen inside the glacier wall.',
          ],
        },
      ];

      for (const a of actors) {
        if (!a.rig.group.visible) continue;
        items.push({
          id: `npc_${a.npcId}`,
          kind: 'npc',
          npcId: a.npcId,
          labelRu: 'Поговорить с профессором Ксенией Леднёвой',
          labelEn: 'Talk to Prof. Ksenia Lednyova',
          x: a.x,
          y: a.rig.group.position.y,
          z: a.z,
          radius: 3.5,
        });
      }

      for (const r of coreSpecs) {
        if (collected.includes(r.itemId)) continue;
        items.push({
          id: r.id,
          kind: 'collectible',
          collectionId: 'col_horizon4_cores',
          collectionItemId: r.itemId,
          labelRu: r.labelRu,
          labelEn: r.labelEn,
          x: r.x,
          y: getNorthernLandsTerrainHeight(r.x, r.z),
          z: r.z,
          radius: 3.2,
          inspectRu: [...r.ru],
          inspectEn: [...r.en],
        });
      }

      return items;
    },
    update(dt, elapsed, uCtx) {
      const collected = uCtx.world.regions.R07_NORTHERN_LANDS.discoveredCollections.col_horizon4_cores ?? [];
      const shaftOpen = uCtx.world.consequences.includes('shaft_4_opened');
      shaftMouthMat.emissiveIntensity = shaftOpen ? 1.1 + Math.sin(elapsed * 2.5) * 0.25 : 0.12;

      for (const [itemId, mesh] of coreMeshes) {
        const gone = collected.includes(itemId);
        mesh.visible = !gone;
        if (!gone) mesh.rotation.y = elapsed * 1.9;
      }

      for (const a of actors) {
        const slot = resolveNpcScheduleSlot(a.npcId, uCtx.world.time, uCtx.world.weather);
        const inNorth = slot.regionId === 'R07_NORTHERN_LANDS';
        a.rig.group.visible = inNorth;
        if (!inNorth) continue;
        // Keep Ksenia slightly in front of Observatory door when stationed at lab
        const tx = Math.abs(slot.position.x - 45) < 2 ? 45 : slot.position.x;
        const tz = Math.abs(slot.position.z + 690) < 2 ? -683 : slot.position.z;
        stepRegionNpcActor(
          a,
          tx,
          tz,
          getNorthernLandsTerrainHeight,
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
        daySkyHex: 0x89b3d9,
        dayZenithHex: 0x4b77a6,
        fogColorHex: 0xcbe0f0,
        fogDensity: 0.0032,
        sunTintHex: 0xf4f9ff,
      });
    },
    fillMinimapDots(playerX, playerZ, _world, out) {
      out.length = 0;
      const range = 190;
      const norm = (x: number, z: number) => ({
        nx: Math.max(-0.92, Math.min(0.92, (x - playerX) / range)),
        nz: Math.max(-0.92, Math.min(0.92, (z - playerZ) / range)),
      });
      out.push({ id: 'player', nx: 0, nz: 0, kind: 'player' });
      out.push({ id: 'tp_forest', ...norm(-65, -506), kind: 'mailbox' });
      out.push({ id: 'tp_park', ...norm(230, -506), kind: 'mailbox' });
      out.push({ id: 'observatory', ...norm(45, -690), kind: 'landmark' });
      out.push({ id: 'shaft_4', ...norm(112, -740), kind: 'cellar' });
      out.push({ id: 'cold_source', ...norm(-42, -835), kind: 'pond' });
      out.push({ id: 'stone_circle', ...norm(165, -610), kind: 'landmark' });
      for (const a of actors) {
        if (!a.rig.group.visible) continue;
        out.push({ id: a.npcId, ...norm(a.x, a.z), kind: 'mila' });
      }
    },
    captureRuntimeSnapshot() {
      return {
        lastVisitedRegion: 'R07_NORTHERN_LANDS',
      };
    },
  };
}
