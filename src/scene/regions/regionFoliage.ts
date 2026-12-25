import * as THREE from 'three';
import {
  applyInstanceColorJitter,
  createFbmRockGeometry,
  getProceduralMaterialPack,
} from '../procedural3d';

export interface RegionFoliageOptions {
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  getTerrainHeight: (x: number, z: number) => number;
  /** Return true if (x, z) is blocked by a road, building, plaza, or water body. */
  isBlocked: (x: number, z: number, kind: 'tree' | 'bush' | 'grass') => boolean;
  seed: number;
  /** Count of crossed-plane realistic northern trees per variant (x3 variants total). */
  treesPerVariant?: number;
  /** Count of lush crossed-plane bushes. */
  bushCount?: number;
  /** Count of crossed-plane wildflower / meadow fern tufts per variant (x2 variants). */
  tuftCount?: number;
  /** Count of 20-blade swaying grass clusters (InstancedMesh). */
  grassClusters?: number;
  /** Count of mossy granite boulders. */
  stoneCount?: number;
  /** Tree scale range [minMeters, maxMeters]. */
  treeScaleRange?: [number, number];
  /** Tint hex for trees (matches R01 misty pine palette by default). */
  treeTintHex?: number;
  /** Tint hex for bushes/tufts. */
  bushTintHex?: number;
  /** Optional min/max elevation filter for trees (e.g., alpine snowline or shoreline). */
  minTreeY?: number;
  maxTreeY?: number;
  minGrassY?: number;
  maxGrassY?: number;
  /** Optional grass hue center (default 0.20 olive-meadow). */
  grassHue?: number;
}

let cachedForestAtlas: THREE.Texture | null = null;
function getSharedForestAtlas(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  if (!cachedForestAtlas) {
    const tex = new THREE.TextureLoader().load('/valley/forest.webp');
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    cachedForestAtlas = tex;
  }
  return cachedForestAtlas;
}

/**
 * Populates any Valley region (R02–R07) with the exact same lush, realistic
 * crossed-plane northern pine forest (`/valley/forest.webp`), leafy bushes,
 * wild meadow tufts, 20-blade wind-swaying grass clusters, and mossy granite stones
 * that define R01 Quiet Meadow — replacing all primitive cone trees with only ~8 draw calls.
 */
export function populateRegionValleyFoliage(
  root: THREE.Group,
  opts: RegionFoliageOptions
): { update: (elapsed: number) => void } {
  let seed = opts.seed >>> 0;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

  const { minX, maxX, minZ, maxZ } = opts.bounds;
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;
  const pad = 6;

  const atlas = getSharedForestAtlas();
  const bushMat = new THREE.MeshBasicMaterial({
    map: atlas,
    alphaTest: 0.46,
    side: THREE.DoubleSide,
    color: opts.bushTintHex ?? 0xcdc4a3,
  });
  const treeMat = new THREE.MeshBasicMaterial({
    map: atlas,
    alphaTest: 0.46,
    side: THREE.DoubleSide,
    color: opts.treeTintHex ?? 0x899a90,
  });

  const treesPerVariant = opts.treesPerVariant ?? 180;
  const bushCount = opts.bushCount ?? 380;
  const tuftCount = opts.tuftCount ?? 700;
  const [minTreeScale, maxTreeScale] = opts.treeScaleRange ?? [7.0, 15.0];
  const minTreeY = opts.minTreeY ?? -1000;
  const maxTreeY = opts.maxTreeY ?? 1000;
  const minGrassY = opts.minGrassY ?? -1000;
  const maxGrassY = opts.maxGrassY ?? 1000;

  const dummy = new THREE.Object3D();

  // 1. Crossed-plane realistic trees (k = 0..2), lush bushes (k = 4), and meadow/fern tufts (k = 3, 5)
  for (let k = 0; k < 6; k++) {
    const isTree = k < 3;
    const isBush = k === 4;
    const variant = k % 3;

    const geo = new THREE.PlaneGeometry(1, 1);
    geo.translate(0, 0.49, 0);
    const uv = geo.attributes.uv;
    for (let i = 0; i < 4; i++) {
      uv.setXY(
        i,
        (variant + 0.01 + uv.getX(i) * 0.98) / 3,
        isTree ? 0.39 + uv.getY(i) * 0.61 : 0.048 + uv.getY(i) * 0.315
      );
    }

    const target = isTree ? treesPerVariant : isBush ? bushCount : tuftCount;
    const inst = new THREE.InstancedMesh(geo, isTree ? treeMat : bushMat, Math.max(2, target * 2));
    let count = 0;
    const maxAttempts = target * 3;
    const kind: 'tree' | 'bush' | 'grass' = isTree ? 'tree' : isBush ? 'bush' : 'grass';

    for (let attempt = 0; attempt < maxAttempts && count < target * 2; attempt++) {
      const x = minX + pad + rnd() * Math.max(1, spanX - pad * 2);
      const z = minZ + pad + rnd() * Math.max(1, spanZ - pad * 2);
      const y = opts.getTerrainHeight(x, z);
      if (isTree && (y < minTreeY || y > maxTreeY)) continue;
      if (!isTree && (y < minGrassY || y > maxGrassY)) continue;
      if (opts.isBlocked(x, z, kind)) continue;

      const size = isTree
        ? minTreeScale + rnd() * (maxTreeScale - minTreeScale)
        : isBush
          ? 0.85 + rnd() * 1.15
          : 0.34 + rnd() * 0.56;
      const widthScale = isTree ? size * 0.59 : size * 1.28;
      const yaw = rnd() * Math.PI;
      dummy.position.set(x, y - size * 0.02, z);
      dummy.scale.set(widthScale, size, 1);

      for (let j = 0; j < 2; j++) {
        dummy.rotation.set(0, yaw + j * Math.PI * 0.5, 0);
        dummy.updateMatrix();
        inst.setMatrixAt(count++, dummy.matrix);
      }
    }
    inst.count = count;
    inst.instanceMatrix.needsUpdate = true;
    root.add(inst);
  }

  // 2. Dense 20-blade swaying meadow grass clusters (same signature look as R01 livingValley)
  const grassLimit = opts.grassClusters ?? 3800;
  const positions: number[] = [];
  const colors: number[] = [];
  for (let i = 0; i < 20; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 0.52;
    const gx = r * Math.cos(a);
    const gz = r * Math.sin(a);
    const gh = 0.2 + rnd() * 0.32;
    const w = 0.015 + rnd() * 0.018;
    const dx = Math.cos(a) * w;
    const dz = Math.sin(a) * w;
    positions.push(gx - dz, 0, gz + dx, gx + dz, 0, gz - dx, gx * 1.44 + 0.04, gh, gz * 1.44);
    colors.push(0.12, 0.16, 0.07, 0.18, 0.22, 0.1, 0.96, 0.94, 0.58);
  }
  const grassGeo = new THREE.BufferGeometry();
  grassGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  grassGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  grassGeo.computeVertexNormals();

  const windUniform = { value: 0 };
  const grassMat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true });
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.tWind = windUniform;
    shader.vertexShader =
      'uniform float tWind;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec2 gCenter = instanceMatrix[3].xz;
        float gBreeze = sin(tWind * 1.55 + gCenter.x * 0.45 + gCenter.y * 0.55) + 0.4 * sin(gCenter.y * 2.3 + tWind * 2.6);
        transformed.x += 0.12 * gBreeze * position.y;
        transformed.z += 0.05 * gBreeze * position.y;`
      );
  };

  const grassField = new THREE.InstancedMesh(grassGeo, grassMat, Math.max(1, grassLimit));
  grassField.receiveShadow = true;
  const tint = new THREE.Color();
  const hueBase = opts.grassHue ?? 0.2;
  let grassCount = 0;
  for (let i = 0; i < grassLimit * 2 && grassCount < grassLimit; i++) {
    const x = minX + pad + rnd() * Math.max(1, spanX - pad * 2);
    const z = minZ + pad + rnd() * Math.max(1, spanZ - pad * 2);
    const y = opts.getTerrainHeight(x, z);
    if (y < minGrassY || y > maxGrassY) continue;
    if (opts.isBlocked(x, z, 'grass')) continue;

    const meadow = Math.sin(x * 0.09) * Math.cos(z * 0.09);
    const h = 0.8 + meadow * 0.2 + rnd() * 0.65;
    dummy.position.set(x, y - 0.02, z);
    dummy.rotation.set(0, rnd() * Math.PI * 2, 0);
    dummy.scale.set(1.25, h, 1.25);
    dummy.updateMatrix();
    grassField.setMatrixAt(grassCount, dummy.matrix);
    grassField.setColorAt(
      grassCount++,
      tint.setHSL(hueBase + meadow * 0.025 + rnd() * 0.04, 0.34, 0.31 + rnd() * 0.18)
    );
  }
  grassField.count = grassCount;
  grassField.instanceMatrix.needsUpdate = true;
  if (grassField.instanceColor) grassField.instanceColor.needsUpdate = true;
  root.add(grassField);

  // 3. Natural FBM-sculpted mossy granite boulders with procedural PBR stone texture & per-instance color jitter
  const pbr = getProceduralMaterialPack();
  const stoneLimit = opts.stoneCount ?? 180;
  const stoneInst = new THREE.InstancedMesh(
    createFbmRockGeometry(1.0, 2, opts.seed + 313, [1.18, 0.62, 0.92], 0.16),
    pbr.carvedStone,
    Math.max(1, stoneLimit)
  );
  let stones = 0;
  for (let i = 0; i < stoneLimit * 3 && stones < stoneLimit; i++) {
    const x = minX + pad + rnd() * Math.max(1, spanX - pad * 2);
    const z = minZ + pad + rnd() * Math.max(1, spanZ - pad * 2);
    const y = opts.getTerrainHeight(x, z);
    if (y < minGrassY || y > maxGrassY) continue;
    if (opts.isBlocked(x, z, 'bush')) continue;
    const s = 0.3 + rnd() * rnd() * 1.2;
    dummy.position.set(x, y - s * 0.12, z);
    dummy.rotation.set(rnd() * 0.35, rnd() * Math.PI * 2, rnd() * 0.35);
    dummy.scale.set(s * 1.12, s * 0.85, s * 0.94);
    dummy.updateMatrix();
    stoneInst.setMatrixAt(stones++, dummy.matrix);
  }
  stoneInst.count = stones;
  stoneInst.instanceMatrix.needsUpdate = true;
  applyInstanceColorJitter(stoneInst, stones, 0xa8afa5, opts.seed + 719, 0.03, 0.08, 0.16);
  root.add(stoneInst);

  return {
    update(elapsed: number) {
      windUniform.value = elapsed;
    },
  };
}
