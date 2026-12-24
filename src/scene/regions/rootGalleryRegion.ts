import * as THREE from 'three';
import type { MinimapDot } from '../../game/types';
import type { GlobalWorldState } from '../../world/types';
import type { RegionLoadContext } from '../../world/worldStreaming';
import {
  buildRegionNpcActor,
  buildTransitionSignpost,
  resolveStandardRegionCollisions,
  stepRegionNpcActor,
  type LiveRegionNpcActor,
  type PlayableRegionHandle,
  type RegionColliderBox,
  type RegionColliderCircle,
  type RegionInteractable,
  type RegionNpcOutfitSpec,
} from './regionRuntime';

export const ROOT_GALLERY_BOUNDS = {
  minX: -190,
  maxX: 190,
  minZ: -180,
  maxZ: 180,
} as const;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Three-tier subterranean karst vault topography (`root_gallery_3tier_vault_heightmap`):
 * - Tier 3 Solstice Seed Core bowl at center (0, 0) sitting at Y = -28.0m
 * - Tier 2 Halls of the Unfinished mid-ring (radius 55..170m) around Y = -15..-18m
 *   (1994 Hall -45,68 at -18m; Lake Grotto exit 165,24 at -15m; Shaft #4 exit 48,-165 at -16m)
 * - Tier 1 Vestibule of Imprints shelf around Pond/Cellar entrances & Seven Feathers Altar (14, 12) at Y = -7..-10m
 */
export function getRootGalleryTerrainHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);

  // Base concentric descent from mid-tier (-15.5m) into deep Solstice Core (-28.0m)
  let h = -28.0 + smoothstep(18, 62, r) * 12.5 + Math.sin(x * 0.03) * 0.4 + Math.cos(z * 0.03) * 0.4;

  // Tier 1 Vestibule upper shelf near Cellar (-4, -7), Pond (8, 5), and Seven Feathers Altar (14, 12)
  const dVestibule = Math.hypot(x - 6, z - 4);
  if (dVestibule < 22 && (x > -10 && z > -14 && x < 24 && z < 20)) {
    const vestT = (1 - smoothstep(10, 22, dVestibule)) * smoothstep(2, 10, Math.hypot(x, z));
    h = THREE.MathUtils.lerp(h, -9.0, vestT * 0.72);
  }

  // Exact plateaus for canonical landmarks & exits
  const dHall1994 = Math.hypot(x + 45, z - 68);
  if (dHall1994 < 22) {
    h = THREE.MathUtils.lerp(h, -18.0, 1 - smoothstep(8, 22, dHall1994));
  }
  const dAltar = Math.hypot(x - 14, z - 12);
  if (dAltar < 12) {
    h = THREE.MathUtils.lerp(h, -10.0, 1 - smoothstep(4, 12, dAltar));
  }
  const dCellar = Math.hypot(x + 4, z + 7);
  if (dCellar < 6.5) {
    h = THREE.MathUtils.lerp(h, -7.0, 1 - smoothstep(2.5, 6.5, dCellar));
  }
  const dPond = Math.hypot(x - 8, z - 5);
  if (dPond < 6.5) {
    h = THREE.MathUtils.lerp(h, -8.0, 1 - smoothstep(2.5, 6.5, dPond));
  }
  const dGrotto = Math.hypot(x - 165, z - 24);
  if (dGrotto < 20) {
    h = THREE.MathUtils.lerp(h, -15.0, 1 - smoothstep(7, 20, dGrotto));
  }
  const dShaft = Math.hypot(x - 48, z + 165);
  if (dShaft < 20) {
    h = THREE.MathUtils.lerp(h, -16.0, 1 - smoothstep(7, 20, dShaft));
  }
  // Central Solstice Seed Core bowl takes priority at (0, 0)
  const dCore = Math.hypot(x, z);
  if (dCore < 14) {
    h = THREE.MathUtils.lerp(h, -28.0, 1 - smoothstep(6, 14, dCore));
  }

  return h;
}

const VERA_SPEC: RegionNpcOutfitSpec = {
  npcId: 'vera_vesnova',
  heightMeters: 1.63,
  coatColor: 0x4b5c6e,
  trousersColor: 0x343f4d,
  hairColor: 0xb59574,
  skinColor: 0xf2dac4,
  scarfColor: 0x89b3d9,
};

/**
 * Builds the playable 3D subterranean region for R08 Root Gallery:
 * - Warm 2350K amber karst cathedral with arching luminous roots, geothermal pool ring,
 *   Seven Feathers Altar, 1994 Hall of Eleven Suitcases, and the pulsing Solstice Seed Core
 * - Vera Vesnova (Echo), col_amber_imprints collectibles, and all 4 canonical exits (R01 x2, R04, R07)
 */
export async function createRootGalleryRegion(
  ctx: RegionLoadContext
): Promise<PlayableRegionHandle> {
  if (ctx.signal.aborted) {
    throw new Error('Aborted R08 Root Gallery load');
  }

  const root = new THREE.Group();
  root.name = 'Region_R08_ROOT_GALLERY';

  const boxColliders: RegionColliderBox[] = [];
  const circleColliders: RegionColliderCircle[] = [];

  // 1. Subterranean Three-Tier Karst Floor
  const width = ROOT_GALLERY_BOUNDS.maxX - ROOT_GALLERY_BOUNDS.minX;
  const depth = ROOT_GALLERY_BOUNDS.maxZ - ROOT_GALLERY_BOUNDS.minZ;
  const terrainGeo = new THREE.PlaneGeometry(width, depth, 92, 88);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const wx = posAttr.getX(i);
    const wz = posAttr.getZ(i);
    const wy = getRootGalleryTerrainHeight(wx, wz);
    posAttr.setY(i, wy);

    if (wy < -24) {
      c.setHex(0x4a331f); // Warm amber-lit Solstice Core stone
    } else if (wy < -14) {
      c.setHex(0x3a2d24); // Deep karst cavern floor
    } else {
      c.setHex(0x4d3d2f); // Upper vestibule loam & wax
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.05,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);

  // 2. Cathedral Vault of Giant Luminous Amber Root Arches over the Solstice Core (0, -28, 0)
  const rootArchMat = new THREE.MeshStandardMaterial({
    color: 0x6b4728,
    emissive: 0xd9842b,
    emissiveIntensity: 0.48,
    roughness: 0.72,
  });
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(22, 1.35, 8, 22, Math.PI), rootArchMat);
    arch.position.set(0, -28.0, 0);
    arch.rotation.y = angle;
    root.add(arch);
  }

  // Warm Geothermal Pool Ring surrounding the Core
  const geoWater = new THREE.Mesh(
    new THREE.RingGeometry(11.5, 16.5, 32),
    new THREE.MeshStandardMaterial({
      color: 0x7a5c36,
      emissive: 0xe39b3b,
      emissiveIntensity: 0.45,
      roughness: 0.18,
      transparent: true,
      opacity: 0.85,
    })
  );
  geoWater.rotation.x = -Math.PI / 2;
  geoWater.position.set(0, -27.9, 0);
  root.add(geoWater);

  // 3. Solstice Seed Core (0, -28, 0) — pulsing golden-pink Living Seed!
  const seedCoreMat = new THREE.MeshStandardMaterial({
    color: 0xffd28a,
    emissive: 0xff9b42,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const seedCoreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(2.1, 1), seedCoreMat);
  seedCoreMesh.position.set(0, -24.6, 0);
  const seedPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 4.0, 1.4, 14),
    new THREE.MeshStandardMaterial({ color: 0x4f3926, roughness: 0.88 })
  );
  seedPedestal.position.set(0, -27.3, 0);
  root.add(seedPedestal, seedCoreMesh);
  circleColliders.push({ x: 0, z: 0, r: 3.6 });

  // 4. Seven Feathers Altar (14, -10, 12) on Tier 1
  const altarGroup = new THREE.Group();
  altarGroup.position.set(14, getRootGalleryTerrainHeight(14, 12), 12);
  const altarStone = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.6, 1.2, 7),
    new THREE.MeshStandardMaterial({ color: 0x6b6052, roughness: 0.88 })
  );
  altarStone.position.y = 0.6;
  const featherGlow = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 1.6, 6),
    new THREE.MeshStandardMaterial({
      color: 0xaed4f2,
      emissive: 0x6fa8dc,
      emissiveIntensity: 1.2,
      roughness: 0.3,
    })
  );
  featherGlow.position.y = 2.0;
  altarGroup.add(altarStone, featherGlow);
  root.add(altarGroup);
  circleColliders.push({ x: 14, z: 12, r: 2.5 });

  // 5. 1994 Hall of Eleven Suitcases (-45, -18, 68) on Tier 2
  const suitcaseMat = new THREE.MeshStandardMaterial({ color: 0x7c5838, roughness: 0.85 });
  const suitcaseGeo = new THREE.BoxGeometry(0.85, 0.55, 0.38);
  const suitcaseInst = new THREE.InstancedMesh(suitcaseGeo, suitcaseMat, 11);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const sx = -45 + Math.cos(a) * 5.2;
    const sz = 68 + Math.sin(a) * 5.2;
    dummy.position.set(sx, getRootGalleryTerrainHeight(sx, sz) + 0.28, sz);
    dummy.rotation.set(0, -a + 0.4, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    suitcaseInst.setMatrixAt(i, dummy.matrix);
  }
  root.add(suitcaseInst);

  // 6. Instanced Wax Honeycomb Pillars & Glowing Amber Spore Nodes
  let seed = 8089;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const pillarCoords: Array<[number, number, number]> = [];
  for (let i = 0; i < 160; i++) {
    const px = -175 + rand() * 350;
    const pz = -165 + rand() * 330;
    if (Math.hypot(px, pz) < 26) continue;
    if (Math.hypot(px + 45, pz - 68) < 14 || Math.hypot(px - 14, pz - 12) < 10) continue;
    if (Math.hypot(px - 165, pz - 24) < 14 || Math.hypot(px - 48, pz + 165) < 14) continue;
    pillarCoords.push([px, getRootGalleryTerrainHeight(px, pz), pz]);
    if (pillarCoords.length >= 88) break;
  }
  const pillarInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.85, 1.25, 14, 6),
    new THREE.MeshStandardMaterial({
      color: 0x5c4228,
      emissive: 0x8f551e,
      emissiveIntensity: 0.25,
      roughness: 0.85,
    }),
    pillarCoords.length
  );
  const sporeInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.32, 7, 7),
    new THREE.MeshStandardMaterial({
      color: 0xffe09c,
      emissive: 0xffaa38,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    }),
    pillarCoords.length
  );
  pillarCoords.forEach(([px, py, pz], idx) => {
    dummy.position.set(px, py + 6.8, pz);
    dummy.rotation.set(0, idx * 0.5, 0);
    dummy.scale.set(1, 0.85 + (idx % 4) * 0.12, 1);
    dummy.updateMatrix();
    pillarInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(px + 1.1, py + 2.4 + (idx % 3) * 0.8, pz);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    sporeInst.setMatrixAt(idx, dummy.matrix);
    if (idx % 2 === 0) circleColliders.push({ x: px, z: pz, r: 1.1 });
  });
  root.add(pillarInst, sporeInst);

  // 7. All 4 Canonical Exit Signposts (R01 Pond, R01 Cellar, R04 Karst Grotto, R07 Borehole Shaft #4)
  root.add(buildTransitionSignpost(8, getRootGalleryTerrainHeight(8, 5), 5, Math.PI, 0xffe49e));
  root.add(buildTransitionSignpost(-4, getRootGalleryTerrainHeight(-4, -7), -7, 0, 0xf2c98a));
  root.add(buildTransitionSignpost(165, getRootGalleryTerrainHeight(165, 24), 24, Math.PI / 2, 0x8cd4f5));
  root.add(buildTransitionSignpost(48, getRootGalleryTerrainHeight(48, -165), -165, 0, 0x9ce3ff));

  // 8. Canonical NPC: Vera Vesnova (Echo) at Solstice Core (0, -28, -4.5)
  const veraActor: LiveRegionNpcActor = buildRegionNpcActor(
    VERA_SPEC,
    0,
    getRootGalleryTerrainHeight(0, -4.5),
    -4.5
  );
  root.add(veraActor.rig.group);

  // 9. Collectibles (`col_amber_imprints`)
  const imprintSpecs = [
    {
      id: 'col_imprint_1969_scarf',
      itemId: 'imprint_1969_blue_scarf',
      x: 11,
      z: 14,
      labelRu: 'Янтарный отпечаток шарфа Веры (1969)',
      labelEn: 'Amber Imprint of Vera’s Scarf (1969)',
      ru: [
        'Тёплый восковой слепок сине-серебристой вязки у Алтаря Семи Перьев — отсюда родилась Седьмая курица.',
      ],
      en: [
        'A warm wax imprint of silver-blue wool beside the Seven Feathers Altar—where the Seventh Hen was born.',
      ],
    },
    {
      id: 'col_imprint_1978_horizon4',
      itemId: 'imprint_1978_horizon4_wax',
      x: 46,
      z: -158,
      labelRu: 'Восковой отпечаток экспедиции «Горизонт-4» (1978)',
      labelEn: '1978 Horizon-4 Wax Imprint',
      ru: [
        'Среди корней у выхода штольни № 4 сохранилась окаменелая запись первого контакта профессора Леднёва с микоризой.',
      ],
      en: [
        'Among the roots near Shaft #4 lies a fossilized wax trace of Prof. Lednyov’s first contact with the mycelium.',
      ],
    },
    {
      id: 'col_imprint_1989_third_house',
      itemId: 'imprint_1989_third_house_notch',
      x: -41,
      z: 64,
      labelRu: 'Отпечаток зарубок Третьего дома (1989)',
      labelEn: '1989 Third House Timber Notch Imprint',
      ru: [
        'Плотницкие мерки Тихона Берёзова, воспроизведённые подземной памятью в тёплом воске.',
      ],
      en: [
        'Tikhon Beryozov’s carpenter marks echoed faithfully in subterranean amber wax.',
      ],
    },
    {
      id: 'col_imprint_1994_eleven',
      itemId: 'imprint_1994_eleven_tickets',
      x: -45,
      z: 68,
      labelRu: 'Отпечаток одиннадцати билетов (1994)',
      labelEn: '1994 Eleven Tickets Imprint',
      ru: [
        'Одиннадцать восковых билетов на 17:00 в центре Зала 1994 года — тихое свидетельство того, что никто не был забыт.',
      ],
      en: [
        'Eleven amber-wax 17:00 tickets at the heart of the 1994 Hall—quiet proof that none were forgotten.',
      ],
    },
  ] as const;

  const imprintMeshes = new Map<string, THREE.Mesh>();
  const impGeo = new THREE.OctahedronGeometry(0.32, 0);
  const impMat = new THREE.MeshStandardMaterial({
    color: 0xffd78c,
    emissive: 0xff9d3b,
    emissiveIntensity: 1.2,
    roughness: 0.25,
  });
  for (const imp of imprintSpecs) {
    const m = new THREE.Mesh(impGeo, impMat);
    m.position.set(imp.x, getRootGalleryTerrainHeight(imp.x, imp.z) + 0.75, imp.z);
    root.add(m);
    imprintMeshes.set(imp.itemId, m);
  }

  return {
    regionId: 'R08_ROOT_GALLERY',
    rootGroup: root,
    activeNpcIds: ['vera_vesnova'],
    bounds: ROOT_GALLERY_BOUNDS,
    getTerrainHeight: getRootGalleryTerrainHeight,
    resolveCollision(x, z, playerRadius, out) {
      resolveStandardRegionCollisions(x, z, playerRadius, ROOT_GALLERY_BOUNDS, boxColliders, circleColliders, out);
    },
    getInteractables(world) {
      const collected = world.regions.R08_ROOT_GALLERY.discoveredCollections.col_amber_imprints ?? [];
      const items: RegionInteractable[] = [
        {
          id: 'tp_gallery_to_meadow_pond',
          kind: 'transition',
          transitionId: 'tp_gallery_to_meadow_pond',
          labelRu: 'Подъём к проталине пруда → Тихая Поляна (R01)',
          labelEn: 'Ascent to Pond Thaw → Quiet Meadow (R01)',
          x: 8,
          y: getRootGalleryTerrainHeight(8, 5),
          z: 5,
          radius: 4.0,
        },
        {
          id: 'tp_gallery_to_meadow_cellar',
          kind: 'transition',
          transitionId: 'tp_gallery_to_meadow_cellar',
          labelRu: 'Дверь в Погреб Ро → Тихая Поляна (R01)',
          labelEn: 'Door up to Ro’s Cellar → Quiet Meadow (R01)',
          x: -4,
          y: getRootGalleryTerrainHeight(-4, -7),
          z: -7,
          radius: 4.0,
        },
        {
          id: 'tp_gallery_to_lake_grotto',
          kind: 'transition',
          transitionId: 'tp_gallery_to_lake_grotto',
          labelRu: 'Выход в Карстовый грот → Озёрный край (R04)',
          labelEn: 'Exit to Karst Grotto → Lake Country (R04)',
          x: 165,
          y: getRootGalleryTerrainHeight(165, 24),
          z: 24,
          radius: 4.5,
        },
        {
          id: 'tp_gallery_to_north_shaft',
          kind: 'transition',
          transitionId: 'tp_gallery_to_north_shaft',
          labelRu: 'Подъём по штольне № 4 → Северные земли (R07)',
          labelEn: 'Ascent up Shaft #4 → Northern Lands (R07)',
          x: 48,
          y: getRootGalleryTerrainHeight(48, -165),
          z: -165,
          radius: 4.5,
        },
        {
          id: 'obj_seven_feathers_altar',
          kind: 'poi',
          labelRu: 'Алтарь Семи Перьев',
          labelEn: 'Altar of the Seven Feathers',
          x: 14,
          y: getRootGalleryTerrainHeight(14, 12),
          z: 12,
          radius: 4.2,
          eventId: 'evt_gallery_seven_feathers',
          inspectRu: [
            'Каменный алтарь с семью углублениями и сине-серебристым пером Седьмой курицы.',
            'Здесь Корневая память хранит тепло зимнего шарфа Веры Весновой.',
          ],
          inspectEn: [
            'A seven-sided stone altar crowned by the silver-blue feather of the Seventh Hen.',
            'Here Root Memory preserves the warmth of Vera Vesnova’s winter scarf.',
          ],
        },
        {
          id: 'obj_solstice_seed_core',
          kind: 'secret',
          labelRu: 'Сердцевина Живого Семени Солнцестояния',
          labelEn: 'Solstice Seed Core',
          x: 0,
          y: -28.0,
          z: 0,
          radius: 5.0,
          eventId: 'evt_gallery_solstice_core',
          secretId: 'solstice_seed_core_awakened',
          inspectRu: [
            'Сердце Долины: гигантские янтарные корни сходятся над Живым Семенем, согревающим землю даже в самую лютую зиму.',
            'Здесь тётушка Ро и Эхо её сестры Веры могут наконец проститься — превратив застывшую память в живое тепло.',
          ],
          inspectEn: [
            'The heart of the Valley: giant amber roots arch above the Living Seed that warms the soil through the deepest winter.',
            'Here Aunt Ro and Vera’s Echo can finally say farewell—turning frozen memory back into living warmth.',
          ],
        },
        {
          id: 'npc_vera_vesnova',
          kind: 'npc',
          npcId: 'vera_vesnova',
          labelRu: 'Поговорить с Эхом Веры Весновой',
          labelEn: 'Talk to Vera Vesnova (Echo)',
          x: veraActor.x,
          y: veraActor.rig.group.position.y,
          z: veraActor.z,
          radius: 3.8,
        },
      ];

      for (const imp of imprintSpecs) {
        if (collected.includes(imp.itemId)) continue;
        items.push({
          id: imp.id,
          kind: 'collectible',
          collectionId: 'col_amber_imprints',
          collectionItemId: imp.itemId,
          labelRu: imp.labelRu,
          labelEn: imp.labelEn,
          x: imp.x,
          y: getRootGalleryTerrainHeight(imp.x, imp.z),
          z: imp.z,
          radius: 3.2,
          inspectRu: [...imp.ru],
          inspectEn: [...imp.en],
        });
      }

      return items;
    },
    update(dt, elapsed, uCtx) {
      const collected = uCtx.world.regions.R08_ROOT_GALLERY.discoveredCollections.col_amber_imprints ?? [];

      // Pulse & gently rotate the Living Solstice Seed Core
      seedCoreMesh.rotation.y += dt * 0.45;
      seedCoreMesh.position.y = -24.6 + Math.sin(elapsed * 1.6) * 0.25;
      seedCoreMat.emissiveIntensity = 1.35 + Math.sin(elapsed * 2.2) * 0.3;

      for (const [itemId, mesh] of imprintMeshes) {
        const gone = collected.includes(itemId);
        mesh.visible = !gone;
        if (!gone) mesh.rotation.y = elapsed * 1.7;
      }

      stepRegionNpcActor(
        veraActor,
        0,
        -4.5,
        getRootGalleryTerrainHeight,
        dt,
        elapsed,
        uCtx.playerX,
        uCtx.playerZ,
        uCtx.speakingNpcId === 'vera_vesnova'
      );
    },
    getAtmosphere() {
      return {
        skyColorHex: 0x1b120c,
        zenithColorHex: 0x0f0906,
        fogColorHex: 0x2c1d12,
        fogDensity: 0.0085,
        sunIntensity: 0.55,
        ambientIntensity: 0.85,
        sunTintHex: 0xffb35c,
        warmLanternStrength: 1.0,
      };
    },
    fillMinimapDots(playerX, playerZ, _world, out) {
      out.length = 0;
      const range = 170;
      const norm = (x: number, z: number) => ({
        nx: Math.max(-0.92, Math.min(0.92, (x - playerX) / range)),
        nz: Math.max(-0.92, Math.min(0.92, (z - playerZ) / range)),
      });
      out.push({ id: 'player', nx: 0, nz: 0, kind: 'player' });
      out.push({ id: 'solstice_core', ...norm(0, 0), kind: 'cellar' });
      out.push({ id: 'seven_feathers', ...norm(14, 12), kind: 'landmark' });
      out.push({ id: 'hall_1994', ...norm(-45, 68), kind: 'landmark' });
      out.push({ id: 'tp_pond', ...norm(8, 5), kind: 'mailbox' });
      out.push({ id: 'tp_grotto', ...norm(165, 24), kind: 'mailbox' });
      out.push({ id: 'tp_shaft4', ...norm(48, -165), kind: 'mailbox' });
      out.push({ id: 'vera_vesnova', ...norm(veraActor.x, veraActor.z), kind: 'mila' });
    },
    captureRuntimeSnapshot() {
      return {
        lastVisitedRegion: 'R08_ROOT_GALLERY',
      };
    },
  };
}
