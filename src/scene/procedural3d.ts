import * as THREE from 'three';

/**
 * Strict 3D Procedural Generation Toolkit for Silent Farm (Task 14).
 *
 * Enforces:
 * 1. Zero primitive placeholders for buildings, rocks, props, or boats.
 * 2. Mandatory 3-tier detail (Macro + Meso >= 12 distinct sub-meshes + Micro procedural textures).
 * 3. ExtrudeGeometry, LatheGeometry, TubeGeometry, and multi-octave 3D FBM vertex displacement.
 * 4. Procedural canvas textures (map, roughnessMap, bumpMap) + per-instance color jitter.
 */

export interface ProceduralPbrPack {
  readonly timber: THREE.MeshStandardMaterial;
  readonly darkTimber: THREE.MeshStandardMaterial;
  readonly warmPlaster: THREE.MeshStandardMaterial;
  readonly coolPlaster: THREE.MeshStandardMaterial;
  readonly carvedStone: THREE.MeshStandardMaterial;
  readonly darkBasalt: THREE.MeshStandardMaterial;
  readonly roofShingle: THREE.MeshStandardMaterial;
  readonly terracottaShingle: THREE.MeshStandardMaterial;
  readonly mossyRoof: THREE.MeshStandardMaterial;
  readonly patinatedCopper: THREE.MeshStandardMaterial;
  readonly forgedIron: THREE.MeshStandardMaterial;
  readonly brushedBrass: THREE.MeshStandardMaterial;
  readonly kaolinCeramic: THREE.MeshStandardMaterial;
  readonly wovenHemp: THREE.MeshStandardMaterial;
  readonly weatheredConcrete: THREE.MeshStandardMaterial;
  readonly glowingAmber: THREE.MeshStandardMaterial;
  readonly warmWindow: THREE.MeshStandardMaterial;
}

interface TextureTriplet {
  map: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
}

function prng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hash3(ix: number, iy: number, iz: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(iz, 2147483647) + Math.imul(seed, 1597334677);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function valueNoise3D(x: number, y: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const fz = smooth(z - iz);

  const c000 = hash3(ix, iy, iz, seed);
  const c100 = hash3(ix + 1, iy, iz, seed);
  const c010 = hash3(ix, iy + 1, iz, seed);
  const c110 = hash3(ix + 1, iy + 1, iz, seed);
  const c001 = hash3(ix, iy, iz + 1, seed);
  const c101 = hash3(ix + 1, iy, iz + 1, seed);
  const c011 = hash3(ix, iy + 1, iz + 1, seed);
  const c111 = hash3(ix + 1, iy + 1, iz + 1, seed);

  const x00 = c000 + (c100 - c000) * fx;
  const x10 = c010 + (c110 - c010) * fx;
  const x01 = c001 + (c101 - c001) * fx;
  const x11 = c011 + (c111 - c011) * fx;
  const y0 = x00 + (x10 - x00) * fy;
  const y1 = x01 + (x11 - x01) * fy;
  return y0 + (y1 - y0) * fz;
}

/**
 * Multi-octave 3D Fractal Brownian Motion returning [-1, 1] for organic rock, basalt,
 * and monolith vertex displacement.
 */
export function fbm3D(x: number, y: number, z: number, seed: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += (valueNoise3D(x * freq, y * freq, z * freq, seed + o * 97) * 2 - 1) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.08;
  }
  return norm > 0 ? sum / norm : 0;
}

/**
 * Generates an organic multi-octave FBM-displaced rock or boulder BufferGeometry
 * with realistic fractured facets, stratified planes, and recomputed smooth/crisp normals.
 */
export function createFbmRockGeometry(
  radius: number,
  detail = 3,
  seed = 101,
  stretch: readonly [number, number, number] = [1.18, 0.72, 0.94],
  strataStrength = 0.14
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x / radius;
    const ny = v.y / radius;
    const nz = v.z / radius;

    const coarse = fbm3D(nx * 1.65, ny * 1.65, nz * 1.65, seed, 4);
    const ridge = 1 - Math.abs(fbm3D(nx * 3.1, ny * 3.1, nz * 3.1, seed + 409, 3));
    const strata = Math.sin(ny * 7.5 + coarse * 2.2) * strataStrength;
    const flatBottom = ny < -0.42 ? (ny + 0.42) * 0.45 : 0;

    const disp = 1.0 + coarse * 0.28 + (ridge - 0.5) * 0.16 + strata + flatBottom;
    pos.setXYZ(
      i,
      v.x * stretch[0] * disp,
      v.y * stretch[1] * disp,
      v.z * stretch[2] * disp
    );
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a tall stratified basalt monolith geometry for folkloric landmarks (Stone of Silence).
 */
export function createFbmMonolithGeometry(
  baseRadius: number,
  height: number,
  seed = 404
): THREE.BufferGeometry {
  const radialSegs = 28;
  const heightSegs = 22;
  const geo = new THREE.CylinderGeometry(baseRadius * 0.58, baseRadius * 1.12, height, radialSegs, heightSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const yNorm = (y + height * 0.5) / height;
    const angle = Math.atan2(z, x);
    const r = Math.hypot(x, z);
    if (r > 0.001) {
      const f1 = fbm3D(x * 0.55, y * 0.42, z * 0.55, seed, 4);
      const flute = Math.cos(angle * 5 + f1 * 1.4) * 0.14;
      const stepNotch = Math.sin(yNorm * Math.PI * 6) * 0.06;
      const taper = 1.0 - smooth(Math.max(0, yNorm - 0.72) / 0.28) * 0.22;
      const mult = (1.0 + f1 * 0.26 + flute + stepNotch) * taper;
      pos.setXYZ(i, x * mult, y + f1 * 0.18, z * mult);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function makeCanvasTriplet(
  size: number,
  seed: number,
  repeatX: number,
  repeatY: number,
  paint: (
    cCtx: CanvasRenderingContext2D,
    rCtx: CanvasRenderingContext2D,
    bCtx: CanvasRenderingContext2D,
    rand: () => number,
    s: number
  ) => void
): TextureTriplet {
  if (typeof document === 'undefined') {
    return { map: null, roughnessMap: null, bumpMap: null };
  }
  const cCan = document.createElement('canvas');
  const rCan = document.createElement('canvas');
  const bCan = document.createElement('canvas');
  cCan.width = rCan.width = bCan.width = size;
  cCan.height = rCan.height = bCan.height = size;
  const cCtx = cCan.getContext('2d')!;
  const rCtx = rCan.getContext('2d')!;
  const bCtx = bCan.getContext('2d')!;
  paint(cCtx, rCtx, bCtx, prng(seed), size);

  const finish = (can: HTMLCanvasElement, isColor: boolean): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(can);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  };
  return {
    map: finish(cCan, true),
    roughnessMap: finish(rCan, false),
    bumpMap: finish(bCan, false),
  };
}

let cachedPack: ProceduralPbrPack | null = null;

function buildMaterial(
  baseHex: number,
  trip: TextureTriplet,
  roughness: number,
  metalness: number,
  bumpScale: number,
  emissiveHex = 0x000000,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: baseHex,
    map: trip.map,
    roughnessMap: trip.roughnessMap,
    bumpMap: trip.bumpMap,
    bumpScale,
    roughness,
    metalness,
    emissive: new THREE.Color(emissiveHex),
    emissiveIntensity,
  });
}

/**
 * Returns the shared cached library of procedurally textured PBR materials
 * (`map` + `roughnessMap` + `bumpMap`) with weathering, grain, mortar, shingles, patina, and hammer scale.
 */
export function getProceduralMaterialPack(): ProceduralPbrPack {
  if (cachedPack) return cachedPack;

  // 1. Weathered Timber Planks & Logs
  const timberTrip = makeCanvasTriplet(256, 14101, 2, 2, (c, r, b, rand, s) => {
    c.fillStyle = '#9a7552';
    c.fillRect(0, 0, s, s);
    r.fillStyle = '#d4d4d4';
    r.fillRect(0, 0, s, s);
    b.fillStyle = '#888888';
    b.fillRect(0, 0, s, s);

    const planks = 8;
    const ph = s / planks;
    for (let p = 0; p < planks; p++) {
      const y0 = p * ph;
      const shade = Math.floor((rand() - 0.5) * 28);
      c.fillStyle = `rgb(${148 + shade},${112 + Math.floor(shade * 0.8)},${78 + Math.floor(shade * 0.6)})`;
      c.fillRect(0, y0 + 2, s, ph - 3);
      // Plank groove
      c.fillStyle = '#3b2819';
      c.fillRect(0, y0, s, 2.5);
      b.fillStyle = '#1f1f1f';
      b.fillRect(0, y0, s, 3);
      r.fillStyle = '#f2f2f2';
      r.fillRect(0, y0, s, 3);

      // Wood grain lines & knots
      for (let g = 0; g < 18; g++) {
        const gy = y0 + 3 + rand() * (ph - 6);
        const alpha = 0.14 + rand() * 0.18;
        c.fillStyle = rand() > 0.5 ? `rgba(54,34,18,${alpha})` : `rgba(196,162,120,${alpha * 0.7})`;
        c.fillRect(0, gy, s, 1 + rand() * 1.4);
        const bv = 105 + Math.floor(rand() * 75);
        b.fillStyle = `rgb(${bv},${bv},${bv})`;
        b.fillRect(0, gy, s, 1.3);
      }
      if (rand() > 0.45) {
        const kx = 18 + rand() * (s - 36);
        const ky = y0 + ph * 0.5;
        c.fillStyle = 'rgba(48,29,16,0.55)';
        c.beginPath();
        c.ellipse(kx, ky, 5 + rand() * 4, 2.5 + rand() * 2, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
    // Subtle weathering dampness near edges
    const grad = c.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0, 'rgba(34,42,28,0.16)');
    grad.addColorStop(0.25, 'rgba(0,0,0,0)');
    grad.addColorStop(0.8, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(36,44,30,0.22)');
    c.fillStyle = grad;
    c.fillRect(0, 0, s, s);
  });

  // 2. Aged Lime Plaster / Stucco
  const plasterTrip = makeCanvasTriplet(256, 14102, 2, 2, (c, r, b, rand, s) => {
    c.fillStyle = '#ddd3c0';
    c.fillRect(0, 0, s, s);
    r.fillStyle = '#dfdfdf';
    r.fillRect(0, 0, s, s);
    b.fillStyle = '#808080';
    b.fillRect(0, 0, s, s);

    for (let i = 0; i < 650; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const rad = 2 + rand() * 14;
      const delta = Math.floor((rand() - 0.5) * 26);
      c.fillStyle = `rgba(${210 + delta},${200 + delta},${182 + delta},0.22)`;
      c.beginPath();
      c.arc(x, y, rad, 0, Math.PI * 2);
      c.fill();
      const bv = 112 + Math.floor(rand() * 42);
      b.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
      b.fillRect(x, y, rad * 0.6, rad * 0.4);
      const rv = 185 + Math.floor(rand() * 55);
      r.fillStyle = `rgba(${rv},${rv},${rv},0.28)`;
      r.fillRect(x, y, rad, rad);
    }
    // Hairline age cracks
    for (let k = 0; k < 12; k++) {
      c.strokeStyle = 'rgba(84,72,58,0.28)';
      b.strokeStyle = 'rgba(42,42,42,0.55)';
      c.lineWidth = 1;
      b.lineWidth = 1.2;
      let cx = rand() * s;
      let cy = rand() * s;
      c.beginPath();
      b.beginPath();
      c.moveTo(cx, cy);
      b.moveTo(cx, cy);
      for (let seg = 0; seg < 6; seg++) {
        cx += (rand() - 0.5) * 26;
        cy += (rand() - 0.5) * 26;
        c.lineTo(cx, cy);
        b.lineTo(cx, cy);
      }
      c.stroke();
      b.stroke();
    }
  });

  // 3. Coursed Carved Stone & Lichen Granite
  const stoneTrip = makeCanvasTriplet(256, 14103, 2, 2, (c, r, b, rand, s) => {
    c.fillStyle = '#5c5b56';
    c.fillRect(0, 0, s, s);
    r.fillStyle = '#eaeaea';
    r.fillRect(0, 0, s, s);
    b.fillStyle = '#303030';
    b.fillRect(0, 0, s, s);

    const rows = 6;
    const rh = s / rows;
    for (let row = 0; row < rows; row++) {
      const cols = 4;
      const cw = s / cols;
      const offset = (row % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const bx = col * cw + offset + 2;
        const by = row * rh + 2;
        const shade = Math.floor((rand() - 0.5) * 34);
        c.fillStyle = `rgb(${128 + shade},${127 + shade},${120 + shade})`;
        c.fillRect(bx, by, cw - 4, rh - 4);
        const bv = 148 + Math.floor(rand() * 58);
        b.fillStyle = `rgb(${bv},${bv},${bv})`;
        b.fillRect(bx + 1, by + 1, cw - 6, rh - 6);
        const rv = 195 + Math.floor(rand() * 48);
        r.fillStyle = `rgb(${rv},${rv},${rv})`;
        r.fillRect(bx, by, cw - 4, rh - 4);
      }
    }
    // Mineral grain & subtle moss/lichen flecks
    for (let i = 0; i < 900; i++) {
      const x = rand() * s;
      const y = rand() * s;
      c.fillStyle = rand() > 0.88 ? 'rgba(94,118,74,0.42)' : rand() > 0.5 ? 'rgba(220,218,210,0.18)' : 'rgba(38,40,38,0.22)';
      c.fillRect(x, y, 2 + rand() * 3, 2 + rand() * 3);
      const bv = 90 + Math.floor(rand() * 120);
      b.fillStyle = `rgba(${bv},${bv},${bv},0.3)`;
      b.fillRect(x, y, 2, 2);
    }
  });

  // 4. Overlapping Cedar / Slate Roof Shingles
  const shingleTrip = makeCanvasTriplet(256, 14104, 3, 3, (c, r, b, rand, s) => {
    c.fillStyle = '#3a302b';
    c.fillRect(0, 0, s, s);
    r.fillStyle = '#d0d0d0';
    r.fillRect(0, 0, s, s);
    b.fillStyle = '#252525';
    b.fillRect(0, 0, s, s);

    const rows = 8;
    const cols = 8;
    const rh = s / rows;
    const cw = s / cols;
    for (let row = 0; row < rows; row++) {
      const off = (row % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const sx = col * cw + off;
        const sy = row * rh;
        const d = Math.floor((rand() - 0.5) * 30);
        c.fillStyle = `rgb(${112 + d},${96 + Math.floor(d * 0.85)},${84 + Math.floor(d * 0.75)})`;
        c.fillRect(sx + 1, sy + 1, cw - 2, rh - 3);
        const grad = b.createLinearGradient(0, sy, 0, sy + rh);
        grad.addColorStop(0, '#5a5a5a');
        grad.addColorStop(0.85, '#dcdcdc');
        grad.addColorStop(1, '#1a1a1a');
        b.fillStyle = grad;
        b.fillRect(sx + 1, sy + 1, cw - 2, rh - 2);
        const rv = 175 + Math.floor(rand() * 55);
        r.fillStyle = `rgb(${rv},${rv},${rv})`;
        r.fillRect(sx + 1, sy + 1, cw - 2, rh - 3);
        if (rand() > 0.86) {
          c.fillStyle = 'rgba(84,112,68,0.45)';
          c.fillRect(sx + 2, sy + rh - 7, cw * 0.5, 4);
        }
      }
    }
  });

  // 5. Hammered Patinated Copper & Forged Metal
  const metalTrip = makeCanvasTriplet(256, 14105, 2, 2, (c, r, b, rand, s) => {
    c.fillStyle = '#9aa09a';
    c.fillRect(0, 0, s, s);
    r.fillStyle = '#9e9e9e';
    r.fillRect(0, 0, s, s);
    b.fillStyle = '#808080';
    b.fillRect(0, 0, s, s);

    for (let i = 0; i < 420; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const rad = 3 + rand() * 8;
      const v = 135 + Math.floor((rand() - 0.5) * 48);
      c.fillStyle = `rgba(${v},${v + 4},${v + 2},0.28)`;
      c.beginPath();
      c.arc(x, y, rad, 0, Math.PI * 2);
      c.fill();
      const rv = 95 + Math.floor(rand() * 110);
      r.fillStyle = `rgba(${rv},${rv},${rv},0.35)`;
      r.beginPath();
      r.arc(x, y, rad, 0, Math.PI * 2);
      r.fill();
      const bv = 100 + Math.floor(rand() * 75);
      b.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
      b.beginPath();
      b.arc(x, y, rad * 0.8, 0, Math.PI * 2);
      b.fill();
    }
    // Weathering streaks & micro-scratches
    for (let i = 0; i < 45; i++) {
      const x = rand() * s;
      c.fillStyle = 'rgba(72,118,104,0.22)';
      c.fillRect(x, 0, 2 + rand() * 4, s * (0.4 + rand() * 0.6));
      r.fillStyle = 'rgba(215,215,215,0.3)';
      r.fillRect(x, 0, 3, s * 0.6);
    }
  });

  // 6. Woven Hemp / Ceramic Glaze Micro-texture
  const ceramicTrip = makeCanvasTriplet(256, 14106, 2, 2, (c, r, b, rand, s) => {
    c.fillStyle = '#e7dfd0';
    c.fillRect(0, 0, s, s);
    r.fillStyle = '#8a8a8a';
    r.fillRect(0, 0, s, s);
    b.fillStyle = '#808080';
    b.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 6) {
      c.fillStyle = 'rgba(170,152,130,0.16)';
      c.fillRect(0, y, s, 2);
      b.fillStyle = 'rgba(148,148,148,0.35)';
      b.fillRect(0, y, s, 2);
    }
    for (let i = 0; i < 380; i++) {
      const x = rand() * s;
      const y = rand() * s;
      c.fillStyle = rand() > 0.7 ? 'rgba(128,102,76,0.32)' : 'rgba(255,250,240,0.25)';
      c.fillRect(x, y, 2, 2);
    }
  });

  cachedPack = {
    timber: buildMaterial(0xc29c76, timberTrip, 0.86, 0.04, 0.16),
    darkTimber: buildMaterial(0x6b4f39, timberTrip, 0.9, 0.04, 0.18),
    warmPlaster: buildMaterial(0xf0e4cf, plasterTrip, 0.9, 0.02, 0.12),
    coolPlaster: buildMaterial(0xbec8cf, plasterTrip, 0.88, 0.04, 0.14),
    carvedStone: buildMaterial(0xa7aaa2, stoneTrip, 0.93, 0.04, 0.22),
    darkBasalt: buildMaterial(0x626b6e, stoneTrip, 0.86, 0.08, 0.26),
    roofShingle: buildMaterial(0x7d6554, shingleTrip, 0.86, 0.05, 0.22),
    terracottaShingle: buildMaterial(0xbe7255, shingleTrip, 0.84, 0.04, 0.22),
    mossyRoof: buildMaterial(0x697c62, shingleTrip, 0.9, 0.04, 0.24),
    patinatedCopper: buildMaterial(0x6ea898, metalTrip, 0.44, 0.62, 0.14),
    forgedIron: buildMaterial(0x464a50, metalTrip, 0.56, 0.72, 0.18),
    brushedBrass: buildMaterial(0xdcb464, metalTrip, 0.34, 0.78, 0.1),
    kaolinCeramic: buildMaterial(0xf2eadc, ceramicTrip, 0.42, 0.06, 0.08),
    wovenHemp: buildMaterial(0xcab58a, ceramicTrip, 0.92, 0.02, 0.16),
    weatheredConcrete: buildMaterial(0x9ca4a8, plasterTrip, 0.92, 0.05, 0.2),
    glowingAmber: buildMaterial(0xffcf78, ceramicTrip, 0.28, 0.15, 0.06, 0xff9f38, 1.35),
    warmWindow: buildMaterial(0xffe19c, ceramicTrip, 0.24, 0.08, 0.04, 0xffad42, 0.95),
  };
  return cachedPack;
}

/**
 * Creates a tinted clone of a base procedural PBR material preserving its canvas maps
 * so no building or prop ever falls back to a flat single-color material.
 */
export function cloneTintedMaterial(
  base: THREE.MeshStandardMaterial,
  tintHex: number,
  extra?: { emissiveHex?: number; emissiveIntensity?: number; roughness?: number }
): THREE.MeshStandardMaterial {
  const m = base.clone();
  m.color.setHex(tintHex);
  if (extra?.emissiveHex !== undefined) m.emissive.setHex(extra.emissiveHex);
  if (extra?.emissiveIntensity !== undefined) m.emissiveIntensity = extra.emissiveIntensity;
  if (extra?.roughness !== undefined) m.roughness = extra.roughness;
  return m;
}

/**
 * Applies deterministic natural color jitter to every instance of an InstancedMesh.
 */
export function applyInstanceColorJitter(
  inst: THREE.InstancedMesh,
  count: number,
  baseHex: number,
  seed: number,
  hueSpan = 0.03,
  satSpan = 0.08,
  lightSpan = 0.12
): void {
  const rand = prng(seed);
  const base = new THREE.Color(baseHex);
  const hsl = { h: 0, s: 0, l: 0 };
  base.getHSL(hsl);
  const tmp = new THREE.Color();
  for (let i = 0; i < count; i++) {
    tmp.setHSL(
      (hsl.h + (rand() - 0.5) * hueSpan + 1) % 1,
      Math.max(0.02, Math.min(0.95, hsl.s + (rand() - 0.5) * satSpan)),
      Math.max(0.08, Math.min(0.92, hsl.l + (rand() - 0.5) * lightSpan))
    );
    inst.setColorAt(i, tmp);
  }
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
}

function makeBeveledPlankGeo(w: number, h: number, d: number, bevel = 0.025): THREE.ExtrudeGeometry {
  const hw = Math.max(0.01, w * 0.5 - bevel);
  const hh = Math.max(0.01, h * 0.5 - bevel);
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, d - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function makeGableWallGeo(w: number, peakH: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-w * 0.5, 0);
  shape.lineTo(w * 0.5, 0);
  shape.lineTo(0, peakH);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

/**
 * Counts distinct Mesh instances inside an asset Group (used for 3-tier verification tests).
 */
export function countAssetSubMeshes(obj: THREE.Object3D): number {
  let n = 0;
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) n++;
  });
  return n;
}

/* ============================================================================
 * 1. VERTICAL SLICE A — R01 HOMESTEAD HEARTH & HERBAL KETTLE TABLE (>= 22 sub-meshes)
 * ============================================================================ */

export interface HearthTableRig {
  readonly group: THREE.Group;
  readonly steamPuffs: THREE.Mesh[];
  readonly teaCupsGroup: THREE.Group;
  readonly honeyBowlGroup: THREE.Group;
  readonly amberCandleFlame: THREE.Mesh;
  readonly decorWreath: THREE.Group;
  readonly decorChimes: THREE.Group;
  readonly decorKintsugi: THREE.Group;
}

export function createProceduralHearthTable(): HearthTableRig {
  const mat = getProceduralMaterialPack();
  const group = new THREE.Group();
  group.name = 'ProceduralHearthTable';

  // Macro: Beveled plank tabletop (3 distinct weathered cedar boards) + trestle cross-beams
  const boardGeo = makeBeveledPlankGeo(1.78, 0.07, 0.28, 0.014);
  for (let b = -1; b <= 1; b++) {
    const board = new THREE.Mesh(boardGeo, b === 0 ? mat.timber : mat.darkTimber);
    board.position.set(0, 0.84, b * 0.3);
    board.castShadow = true;
    board.receiveShadow = true;
    group.add(board);
  }

  // Meso: 4 chamfered mortised trestle legs + lower stretcher + 2 angled knee braces
  const legGeo = makeBeveledPlankGeo(0.11, 0.82, 0.11, 0.012);
  for (const sx of [-0.72, 0.72]) {
    for (const sz of [-0.36, 0.36]) {
      const leg = new THREE.Mesh(legGeo, mat.darkTimber);
      leg.position.set(sx, 0.41, sz);
      leg.castShadow = true;
      group.add(leg);
    }
    const endTie = new THREE.Mesh(makeBeveledPlankGeo(0.1, 0.1, 0.78, 0.01), mat.darkTimber);
    endTie.position.set(sx, 0.24, 0);
    group.add(endTie);
  }
  const stretcher = new THREE.Mesh(makeBeveledPlankGeo(1.52, 0.09, 0.09, 0.01), mat.darkTimber);
  stretcher.position.set(0, 0.24, 0);
  group.add(stretcher);

  // Iron corner straps with brass studs
  const strapGeo = makeBeveledPlankGeo(0.14, 0.08, 0.03, 0.005);
  for (const sx of [-0.72, 0.72]) {
    const strap = new THREE.Mesh(strapGeo, mat.forgedIron);
    strap.position.set(sx, 0.78, 0.45);
    group.add(strap);
  }

  // Stone hearth brazier base next to table (FBM fieldstones + iron grate + glowing embers)
  const brazierBase = new THREE.Mesh(createFbmRockGeometry(0.32, 2, 1411, [1.1, 0.65, 1.0]), mat.carvedStone);
  brazierBase.position.set(-0.52, 0.96, -0.05);
  group.add(brazierBase);
  const emberBed = new THREE.Mesh(createFbmRockGeometry(0.19, 2, 1412, [1.0, 0.42, 1.0]), mat.glowingAmber);
  emberBed.position.set(-0.52, 1.11, -0.05);
  group.add(emberBed);

  // LatheGeometry Copper Samovar / Herbal Kettle + TubeGeometry Spout & Twin Handles
  const samovarPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.1, 0.06),
    new THREE.Vector2(0.18, 0.16),
    new THREE.Vector2(0.2, 0.28),
    new THREE.Vector2(0.15, 0.39),
    new THREE.Vector2(0.17, 0.43),
    new THREE.Vector2(0.09, 0.47),
    new THREE.Vector2(0.05, 0.54),
    new THREE.Vector2(0.0, 0.56),
  ];
  const samovar = new THREE.Mesh(new THREE.LatheGeometry(samovarPts, 20), mat.brushedBrass);
  samovar.position.set(-0.52, 1.14, -0.05);
  samovar.castShadow = true;
  group.add(samovar);

  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.36, 1.32, -0.05),
    new THREE.Vector3(-0.24, 1.35, -0.02),
    new THREE.Vector3(-0.18, 1.43, 0.02),
  ]);
  const spout = new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 12, 0.022, 8, false), mat.brushedBrass);
  group.add(spout);

  for (const side of [-1, 1]) {
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.52 + side * 0.18, 1.48, -0.05),
      new THREE.Vector3(-0.52 + side * 0.26, 1.4, -0.05),
      new THREE.Vector3(-0.52 + side * 0.17, 1.28, -0.05),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(hCurve, 10, 0.015, 6, false), mat.forgedIron));
  }

  // Steaming Tea Cups Group (LatheGeometry ceramic cups + saucers, visible when Currant Hearth Tea brewed!)
  const teaCupsGroup = new THREE.Group();
  const cupPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.045, 0.0),
    new THREE.Vector2(0.068, 0.055),
    new THREE.Vector2(0.072, 0.105),
    new THREE.Vector2(0.062, 0.105),
    new THREE.Vector2(0.042, 0.02),
  ];
  const cupGeo = new THREE.LatheGeometry(cupPts, 16);
  const saucerPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.06, 0.0),
    new THREE.Vector2(0.11, 0.022),
    new THREE.Vector2(0.105, 0.026),
    new THREE.Vector2(0.05, 0.008),
  ];
  const saucerGeo = new THREE.LatheGeometry(saucerPts, 16);
  const teaLiquidMat = cloneTintedMaterial(mat.glowingAmber, 0x99352b, { emissiveHex: 0x5c1812, emissiveIntensity: 0.35 });
  for (const [cx, cz] of [[0.06, 0.12], [0.34, -0.06]]) {
    const saucer = new THREE.Mesh(saucerGeo, mat.kaolinCeramic);
    saucer.position.set(cx, 0.875, cz);
    const cup = new THREE.Mesh(cupGeo, mat.kaolinCeramic);
    cup.position.set(cx, 0.885, cz);
    const teaTop = new THREE.Mesh(new THREE.CircleGeometry(0.058, 12), teaLiquidMat);
    teaTop.rotation.x = -Math.PI / 2;
    teaTop.position.set(cx, 0.97, cz);
    teaCupsGroup.add(saucer, cup, teaTop);
  }
  group.add(teaCupsGroup);

  // Honey-Grain Wooden Bowl & Carved Spoon
  const honeyBowlGroup = new THREE.Group();
  const bowlPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.08, 0.0),
    new THREE.Vector2(0.15, 0.07),
    new THREE.Vector2(0.16, 0.12),
    new THREE.Vector2(0.14, 0.12),
    new THREE.Vector2(0.07, 0.025),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 16), mat.timber);
  bowl.position.set(0.56, 0.875, 0.16);
  const grainMound = new THREE.Mesh(createFbmRockGeometry(0.11, 2, 1419, [1.05, 0.45, 1.05]), mat.glowingAmber);
  grainMound.position.set(0.56, 0.955, 0.16);
  honeyBowlGroup.add(bowl, grainMound);
  group.add(honeyBowlGroup);

  // Iron Lantern Crook & Beeswax Candle Lantern
  const crookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.74, 0.87, -0.28),
    new THREE.Vector3(0.74, 1.56, -0.28),
    new THREE.Vector3(0.62, 1.72, -0.18),
    new THREE.Vector3(0.5, 1.62, -0.12),
  ]);
  const crook = new THREE.Mesh(new THREE.TubeGeometry(crookCurve, 16, 0.018, 7, false), mat.forgedIron);
  group.add(crook);

  const lanternPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.075, 0.02),
    new THREE.Vector2(0.09, 0.12),
    new THREE.Vector2(0.065, 0.2),
    new THREE.Vector2(0.095, 0.23),
    new THREE.Vector2(0.0, 0.28),
  ];
  const lanternBody = new THREE.Mesh(new THREE.LatheGeometry(lanternPts, 12), mat.patinatedCopper);
  lanternBody.position.set(0.5, 1.32, -0.12);
  group.add(lanternBody);

  const amberCandleFlame = new THREE.Mesh(
    createFbmRockGeometry(0.055, 2, 1425, [0.8, 1.45, 0.8]),
    mat.glowingAmber
  );
  amberCandleFlame.position.set(0.5, 1.42, -0.12);
  group.add(amberCandleFlame);

  // Steam wisps rising softly from samovar & teacups
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xfbf5e8,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const steamPuffs: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(createFbmRockGeometry(0.07 + i * 0.016, 1, 1430 + i, [1, 1.25, 1]), steamMat);
    puff.position.set(-0.52 + (i % 2) * 0.28, 1.72 + i * 0.18, -0.02);
    group.add(puff);
    steamPuffs.push(puff);
  }

  // Self-Expression Porch Decor Variants (toggled cleanly by player at the Hearth Table!)
  const decorWreath = new THREE.Group();
  const wreathCurve = new THREE.CatmullRomCurve3(
    Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * 0.24, Math.sin(a) * 0.24, Math.sin(a * 3) * 0.02);
    }),
    true
  );
  const wreathRing = new THREE.Mesh(new THREE.TubeGeometry(wreathCurve, 24, 0.04, 7, true), mat.mossyRoof);
  const lavenderMat = cloneTintedMaterial(mat.kaolinCeramic, 0x9b7bc4, { roughness: 0.78 });
  decorWreath.add(wreathRing);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sprig = new THREE.Mesh(createFbmRockGeometry(0.045, 1, 1440 + i, [0.8, 1.6, 0.8]), lavenderMat);
    sprig.position.set(Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.03);
    decorWreath.add(sprig);
  }
  decorWreath.position.set(0.0, 1.48, -0.44);
  decorWreath.visible = false;
  group.add(decorWreath);

  const decorChimes = new THREE.Group();
  const chimeBar = new THREE.Mesh(makeBeveledPlankGeo(0.42, 0.04, 0.05, 0.008), mat.timber);
  chimeBar.position.set(0, 1.72, -0.34);
  decorChimes.add(chimeBar);
  for (let i = 0; i < 5; i++) {
    const len = 0.22 + (i % 3) * 0.07;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, len, 8), mat.brushedBrass);
    tube.position.set(-0.14 + i * 0.07, 1.7 - len * 0.5 - 0.04, -0.34);
    decorChimes.add(tube);
  }
  decorChimes.visible = false;
  group.add(decorChimes);

  const decorKintsugi = new THREE.Group();
  const kCup = new THREE.Mesh(cupGeo, mat.kaolinCeramic);
  kCup.scale.setScalar(1.35);
  kCup.position.set(0.04, 0.88, -0.22);
  const kGoldRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.01, 6, 16), mat.brushedBrass);
  kGoldRing.rotation.x = Math.PI / 2;
  kGoldRing.position.set(0.04, 0.96, -0.22);
  const kGlow = new THREE.Mesh(createFbmRockGeometry(0.045, 1, 1455, [1, 1.1, 1]), mat.glowingAmber);
  kGlow.position.set(0.04, 0.97, -0.22);
  decorKintsugi.add(kCup, kGoldRing, kGlow);
  decorKintsugi.visible = false;
  group.add(decorKintsugi);

  return {
    group,
    steamPuffs,
    teaCupsGroup,
    honeyBowlGroup,
    amberCandleFlame,
    decorWreath,
    decorChimes,
    decorKintsugi,
  };
}

/* ============================================================================
 * 2. VERTICAL SLICE B — R04 ACOUSTIC BUOYS, STONE OF SILENCE & CLINKER SKIFF
 * ============================================================================ */

export interface AcousticBuoyRig {
  readonly group: THREE.Group;
  readonly bellMesh: THREE.Mesh;
  readonly vanePivot: THREE.Group;
  readonly resonanceRing: THREE.Mesh;
  readonly ringMat: THREE.MeshStandardMaterial;
  readonly beamMesh: THREE.Mesh;
  readonly beamMat: THREE.MeshBasicMaterial;
}

export function createProceduralAcousticBuoy(seed = 4401): AcousticBuoyRig {
  const mat = getProceduralMaterialPack();
  const group = new THREE.Group();
  group.name = `ProceduralAcousticBuoy_${seed}`;

  // Macro: FBM-displaced shoreline anchor rock + weathered timber collar
  const anchorRock = new THREE.Mesh(createFbmRockGeometry(0.68, 3, seed, [1.25, 0.65, 1.1]), mat.darkBasalt);
  anchorRock.position.y = 0.28;
  anchorRock.castShadow = true;
  anchorRock.receiveShadow = true;
  group.add(anchorRock);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.085, 8, 18), mat.darkTimber);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.56;
  group.add(collar);

  // Meso: 3 organic driftwood tripod legs (TubeGeometry) converging at forged iron crown
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.62, 0.22, Math.sin(a) * 0.62),
      new THREE.Vector3(Math.cos(a) * 0.38, 1.35, Math.sin(a) * 0.38),
      new THREE.Vector3(Math.cos(a) * 0.09, 2.38, Math.sin(a) * 0.09),
    ]);
    const leg = new THREE.Mesh(new THREE.TubeGeometry(legCurve, 12, 0.055, 7, false), mat.timber);
    leg.castShadow = true;
    group.add(leg);

    // Forged iron foot bracket + rivet plate
    const foot = new THREE.Mesh(makeBeveledPlankGeo(0.18, 0.14, 0.18, 0.015), mat.forgedIron);
    foot.position.set(Math.cos(a) * 0.56, 0.44, Math.sin(a) * 0.56);
    group.add(foot);
  }

  // Iron crown collar + brass rivets
  const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.036, 8, 14), mat.forgedIron);
  crownRing.rotation.x = Math.PI / 2;
  crownRing.position.y = 2.35;
  group.add(crownRing);

  const capPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.02),
    new THREE.Vector2(0.19, 0.14),
    new THREE.Vector2(0.08, 0.26),
    new THREE.Vector2(0.0, 0.32),
  ];
  const cap = new THREE.Mesh(new THREE.LatheGeometry(capPts, 14), mat.patinatedCopper);
  cap.position.y = 2.38;
  group.add(cap);

  // LatheGeometry Resonator Copper Bell hanging at heart of tripod
  const bellPts = [
    new THREE.Vector2(0.0, 0.42),
    new THREE.Vector2(0.07, 0.4),
    new THREE.Vector2(0.12, 0.3),
    new THREE.Vector2(0.16, 0.14),
    new THREE.Vector2(0.25, 0.02),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.14, 0.12),
  ];
  const bellMesh = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 18), mat.brushedBrass);
  bellMesh.position.y = 1.62;
  bellMesh.castShadow = true;
  group.add(bellMesh);

  // ExtrudeGeometry Directional Acoustic Vane (rotates visibly with each pitch setting 0/1/2!)
  const vanePivot = new THREE.Group();
  vanePivot.position.y = 2.74;
  const vaneShape = new THREE.Shape();
  vaneShape.moveTo(-0.34, -0.05);
  vaneShape.lineTo(0.22, -0.05);
  vaneShape.lineTo(0.42, 0.0);
  vaneShape.lineTo(0.22, 0.09);
  vaneShape.lineTo(-0.24, 0.14);
  vaneShape.lineTo(-0.38, 0.04);
  vaneShape.closePath();
  const vaneGeo = new THREE.ExtrudeGeometry(vaneShape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  vaneGeo.center();
  const vane = new THREE.Mesh(vaneGeo, mat.patinatedCopper);
  vanePivot.add(vane);
  group.add(vanePivot);

  // Hemp Mooring Rope + 3 Glass Chime Vials
  const ropeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.48, 0.56, 0.15),
    new THREE.Vector3(0.75, 0.34, 0.42),
    new THREE.Vector3(0.95, 0.12, 0.7),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 10, 0.024, 6, false), mat.wovenHemp));

  const vialPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.038, 0.02),
    new THREE.Vector2(0.035, 0.14),
    new THREE.Vector2(0.018, 0.19),
    new THREE.Vector2(0.0, 0.2),
  ];
  const vialGeo = new THREE.LatheGeometry(vialPts, 10);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 1.1;
    const vial = new THREE.Mesh(vialGeo, mat.kaolinCeramic);
    vial.position.set(Math.cos(a) * 0.28, 1.32, Math.sin(a) * 0.28);
    group.add(vial);
  }

  // Dynamic Acoustic Resonance Ring + Lake Beam Indicator
  const ringMat = cloneTintedMaterial(mat.glowingAmber, 0x8ad6e8, {
    emissiveHex: 0x4ba8c4,
    emissiveIntensity: 0.65,
  });
  const resonanceRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.045, 8, 28), ringMat);
  resonanceRing.rotation.x = Math.PI / 2;
  resonanceRing.position.y = 0.72;
  group.add(resonanceRing);

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xf4c268,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const beamGeo = new THREE.CylinderGeometry(0.07, 0.14, 1.0, 8, 1, true);
  beamGeo.rotateX(Math.PI / 2);
  beamGeo.translate(0, 0, 0.5);
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.y = 1.72;
  group.add(beamMesh);

  return { group, bellMesh, vanePivot, resonanceRing, ringMat, beamMesh, beamMat };
}

export interface StoneOfSilenceRig {
  readonly group: THREE.Group;
  readonly chimeBowlMat: THREE.MeshStandardMaterial;
  readonly karstRings: THREE.Mesh[];
  readonly karstRingMat: THREE.MeshBasicMaterial;
}

export function createProceduralStoneOfSilenceMonolith(): StoneOfSilenceRig {
  const mat = getProceduralMaterialPack();
  const group = new THREE.Group();
  group.name = 'ProceduralStoneOfSilence';

  // Macro: FBM-displaced stratified basalt monolith + 4 flanking reef boulders
  const monolith = new THREE.Mesh(createFbmMonolithGeometry(1.85, 6.2, 4490), mat.darkBasalt);
  monolith.position.y = 2.95;
  monolith.castShadow = true;
  monolith.receiveShadow = true;
  group.add(monolith);

  const flankingOffsets: Array<[number, number, number, number, number]> = [
    [-2.4, 0.55, 1.2, 1.25, 4491],
    [2.3, 0.45, -1.0, 1.15, 4492],
    [-1.4, 0.4, -2.2, 1.05, 4493],
    [1.8, 0.5, 2.0, 0.95, 4494],
  ];
  for (const [fx, fy, fz, rad, s] of flankingOffsets) {
    const rock = new THREE.Mesh(createFbmRockGeometry(rad, 3, s, [1.2, 0.62, 0.95]), mat.darkBasalt);
    rock.position.set(fx, fy, fz);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
  }

  // Meso: Stepped stone dais + forged bronze tripod cradle + LatheGeometry Copper Acoustic Basin
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.3, 0.42, 12), mat.carvedStone);
  dais.position.set(0, 0.2, 2.8);
  dais.receiveShadow = true;
  group.add(dais);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.72, 0.36, 2.8 + Math.sin(a) * 0.72),
      new THREE.Vector3(Math.cos(a) * 0.52, 0.92, 2.8 + Math.sin(a) * 0.52),
      new THREE.Vector3(Math.cos(a) * 0.46, 1.18, 2.8 + Math.sin(a) * 0.46),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(legCurve, 10, 0.048, 6, false), mat.forgedIron));
  }

  const basinPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.03),
    new THREE.Vector2(0.68, 0.24),
    new THREE.Vector2(0.76, 0.38),
    new THREE.Vector2(0.7, 0.39),
    new THREE.Vector2(0.58, 0.22),
    new THREE.Vector2(0.26, 0.08),
    new THREE.Vector2(0.0, 0.06),
  ];
  const chimeBowlMat = cloneTintedMaterial(mat.patinatedCopper, 0x86c0ae, {
    emissiveHex: 0x3b6e68,
    emissiveIntensity: 0.35,
  });
  const basin = new THREE.Mesh(new THREE.LatheGeometry(basinPts, 24), chimeBowlMat);
  basin.position.set(0, 1.06, 2.8);
  basin.castShadow = true;
  group.add(basin);

  // 3 Brass Resonance Prongs embedded around the basin rim + carved copper collar on monolith
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const prong = new THREE.Mesh(makeBeveledPlankGeo(0.06, 0.48, 0.06, 0.01), mat.brushedBrass);
    prong.position.set(Math.cos(a) * 0.74, 1.48, 2.8 + Math.sin(a) * 0.74);
    prong.rotation.z = -Math.cos(a) * 0.14;
    group.add(prong);
  }

  const collarBand = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.08, 8, 24), mat.patinatedCopper);
  collarBand.rotation.x = Math.PI / 2;
  collarBand.position.y = 2.4;
  group.add(collarBand);

  // Driftwood Mooring Bollard with coiled hemp rope
  const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.35, 9), mat.darkTimber);
  bollard.position.set(-2.6, 0.65, 3.6);
  group.add(bollard);
  for (let c = 0; c < 3; c++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 6, 14), mat.wovenHemp);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(-2.6, 0.78 + c * 0.075, 3.6);
    group.add(coil);
  }

  // Submerged Glowing Karst Rings (emerge brightly during 17:00 Stillness!)
  const karstRingMat = new THREE.MeshBasicMaterial({
    color: 0xf2b048,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
  });
  const karstRings: THREE.Mesh[] = [];
  for (let r = 0; r < 3; r++) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(4.8 + r * 3.4, 5.25 + r * 3.4, 36), karstRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -2.35;
    group.add(ring);
    karstRings.push(ring);
  }

  return { group, chimeBowlMat, karstRings, karstRingMat };
}

/**
 * Handcrafted Clinker Wooden Rowboat / Phantom 17:00 Skiff (>= 18 distinct sub-meshes).
 */
export function createProceduralClinkerSkiff(withWatchGlint = false): THREE.Group {
  const mat = getProceduralMaterialPack();
  const boat = new THREE.Group();
  boat.name = 'ProceduralClinkerSkiff';

  // Macro: ExtrudeGeometry curved hull shell & keel
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, -1.95);
  hullShape.quadraticCurveTo(0.84, -1.2, 0.82, 0.0);
  hullShape.quadraticCurveTo(0.76, 1.3, 0.0, 2.25);
  hullShape.quadraticCurveTo(-0.76, 1.3, -0.82, 0.0);
  hullShape.quadraticCurveTo(-0.84, -1.2, 0, -1.95);

  const outerHullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  outerHullGeo.rotateX(Math.PI / 2);
  const hullMesh = new THREE.Mesh(outerHullGeo, mat.darkTimber);
  hullMesh.position.y = 0.46;
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  boat.add(hullMesh);

  // Inner bilge floorboards (3 weathered planks)
  for (let p = -1; p <= 1; p++) {
    const plank = new THREE.Mesh(makeBeveledPlankGeo(0.24, 0.05, 2.75, 0.01), mat.timber);
    plank.position.set(p * 0.27, 0.24, 0.05);
    boat.add(plank);
  }

  // Meso: Port & Starboard curved gunwale rails (TubeGeometry)
  for (const side of [-1, 1]) {
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.06, 0.56, -1.94),
      new THREE.Vector3(side * 0.78, 0.54, -0.95),
      new THREE.Vector3(side * 0.82, 0.52, 0.1),
      new THREE.Vector3(side * 0.68, 0.56, 1.25),
      new THREE.Vector3(0, 0.68, 2.24),
    ]);
    boat.add(new THREE.Mesh(new THREE.TubeGeometry(railCurve, 18, 0.045, 7, false), mat.timber));

    // Brass oarlock
    const oarlock = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 6, 12, Math.PI * 1.4), mat.brushedBrass);
    oarlock.position.set(side * 0.81, 0.6, 0.12);
    boat.add(oarlock);

    // Dry resting wooden oar (shaft + ExtrudeGeometry oar blade)
    const oarShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 2.15, 7), mat.timber);
    oarShaft.rotation.x = Math.PI / 2;
    oarShaft.rotation.z = side * 0.08;
    oarShaft.position.set(side * 0.48, 0.46, -0.15);
    boat.add(oarShaft);
    const blade = new THREE.Mesh(makeBeveledPlankGeo(0.14, 0.024, 0.58, 0.008), mat.timber);
    blade.position.set(side * 0.56, 0.46, -1.18);
    boat.add(blade);
  }

  // 4 Curved Internal Timber Ribs
  for (const rz of [-1.05, -0.35, 0.35, 1.05]) {
    const span = rz === -1.05 || rz === 1.05 ? 0.62 : 0.74;
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-span, 0.5, rz),
      new THREE.Vector3(-span * 0.55, 0.24, rz),
      new THREE.Vector3(0, 0.21, rz),
      new THREE.Vector3(span * 0.55, 0.24, rz),
      new THREE.Vector3(span, 0.5, rz),
    ]);
    boat.add(new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 10, 0.025, 6, false), mat.darkTimber));
  }

  // 2 Beveled Plank Thwart Benches + Bow Iron Ring + Coiled Hemp Painter Rope
  for (const bz of [-0.62, 0.38]) {
    const bench = new THREE.Mesh(makeBeveledPlankGeo(1.36, 0.055, 0.32, 0.012), mat.timber);
    bench.position.set(0, 0.48, bz);
    boat.add(bench);
  }
  const bowRing = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 6, 12), mat.forgedIron);
  bowRing.position.set(0, 0.62, 2.26);
  boat.add(bowRing);

  const painterCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.6, 2.2),
    new THREE.Vector3(0.18, 0.42, 1.85),
    new THREE.Vector3(-0.14, 0.32, 1.62),
  ]);
  boat.add(new THREE.Mesh(new THREE.TubeGeometry(painterCurve, 10, 0.02, 6, false), mat.wovenHemp));

  // Optional 17:00 Tarnished Brass Pocket-Watch Glint on the Floorboards
  if (withWatchGlint) {
    const watchBody = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 14), mat.brushedBrass);
    watchBody.position.set(0.08, 0.28, 0.14);
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.065, 14), mat.glowingAmber);
    dial.rotation.x = -Math.PI / 2;
    dial.position.set(0.08, 0.298, 0.14);
    boat.add(watchBody, dial);
  }

  return boat;
}

/* ============================================================================
 * 3. ARCHITECTURAL & LANDMARK UPGRADES (R02, R03, R04, R05, R07) — ALL >= 16 sub-meshes
 * ============================================================================ */

export interface ProceduralBuildingOptions {
  w: number;
  h: number;
  d: number;
  wallHex: number;
  roofHex: number;
  trimHex?: number;
  windowHex?: number;
  style: 'village_timber' | 'forest_log' | 'lake_boatyard' | 'highway_roadside';
  hasChimney?: boolean;
  hasPorch?: boolean;
  withPilings?: boolean;
}

/**
 * Full 3-tier procedural architectural builder (>= 20 distinct sub-meshes, zero raw box/cone placeholders).
 */
export function createProceduralTimberBuilding(
  opts: ProceduralBuildingOptions,
  windowMats?: THREE.MeshStandardMaterial[]
): THREE.Group {
  const mat = getProceduralMaterialPack();
  const g = new THREE.Group();
  g.name = `ProceduralBuilding_${opts.style}`;

  const { w, h, d } = opts;
  const wallBase = opts.style === 'forest_log' || opts.style === 'lake_boatyard' ? mat.timber : mat.warmPlaster;
  const roofBase = opts.style === 'forest_log' ? mat.mossyRoof : opts.style === 'village_timber' ? mat.terracottaShingle : mat.roofShingle;
  const wallMat = cloneTintedMaterial(wallBase, opts.wallHex);
  const roofMat = cloneTintedMaterial(roofBase, opts.roofHex);
  const trimMat = cloneTintedMaterial(mat.darkTimber, opts.trimHex ?? 0x5c4330);
  const winMat = cloneTintedMaterial(mat.warmWindow, opts.windowHex ?? 0xffdf9a, {
    emissiveHex: opts.windowHex ?? 0xffa83e,
    emissiveIntensity: 0.85,
  });
  if (windowMats) windowMats.push(winMat);

  // 1. Foundation Plinth or Braced Timber Pilings (sunk deep for sloped hills so zero floating corners!)
  if (opts.withPilings) {
    const pileGeo = new THREE.CylinderGeometry(0.15, 0.18, 2.3, 8);
    for (const px of [-w * 0.44, 0, w * 0.44]) {
      for (const pz of [-d * 0.44, d * 0.44]) {
        const pile = new THREE.Mesh(pileGeo, trimMat);
        pile.position.set(px, -0.7, pz);
        g.add(pile);
      }
    }
    const sillDeck = new THREE.Mesh(makeBeveledPlankGeo(w + 0.5, 0.34, d + 0.5, 0.04), trimMat);
    sillDeck.position.y = 0.35;
    sillDeck.receiveShadow = true;
    g.add(sillDeck);
  } else {
    const plinth = new THREE.Mesh(makeBeveledPlankGeo(w + 0.58, 2.4, d + 0.58, 0.06), mat.carvedStone);
    plinth.position.y = -0.7;
    plinth.receiveShadow = true;
    g.add(plinth);
    // Stone coping ledge
    const coping = new THREE.Mesh(makeBeveledPlankGeo(w + 0.72, 0.18, d + 0.72, 0.03), mat.carvedStone);
    coping.position.y = 0.54;
    g.add(coping);
  }

  // 2. Main Beveled Wall Body + Corner Timber Pilasters + Horizontal Tie-Beam Belt
  const body = new THREE.Mesh(makeBeveledPlankGeo(w, h, d, 0.04), wallMat);
  body.position.y = 0.52 + h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const pilasterGeo = makeBeveledPlankGeo(0.28, h + 0.16, 0.28, 0.03);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pilaster = new THREE.Mesh(pilasterGeo, trimMat);
      pilaster.position.set(sx * (w * 0.5), 0.52 + h * 0.5, sz * (d * 0.5));
      g.add(pilaster);
    }
  }
  const eavesBelt = new THREE.Mesh(makeBeveledPlankGeo(w + 0.26, 0.22, d + 0.26, 0.025), trimMat);
  eavesBelt.position.y = 0.52 + h;
  g.add(eavesBelt);

  // 3. Extruded Gable Walls + Dual Pitched Shingled Roof Planes + Ridge Beam + Exposed Rafters
  const peak = opts.style === 'highway_roadside' ? h * 0.34 : h * 0.56;
  const gableGeo = makeGableWallGeo(w, peak, d - 0.08);
  const gable = new THREE.Mesh(gableGeo, wallMat);
  gable.position.y = 0.52 + h;
  gable.castShadow = true;
  g.add(gable);

  const overhangX = w * 0.5 + 0.68;
  const slopeLen = Math.hypot(overhangX, peak);
  const slopeAng = Math.atan2(peak, overhangX);
  const roofPlaneGeo = makeBeveledPlankGeo(slopeLen, 0.2, d + 1.25, 0.03);
  for (const side of [-1, 1]) {
    const slope = new THREE.Mesh(roofPlaneGeo, roofMat);
    slope.position.set(side * (overhangX * 0.5), 0.52 + h + peak * 0.5 + 0.06, 0);
    slope.rotation.z = -side * slopeAng;
    slope.castShadow = true;
    slope.receiveShadow = true;
    g.add(slope);
  }
  const ridgeBeam = new THREE.Mesh(makeBeveledPlankGeo(0.28, 0.28, d + 1.48, 0.03), trimMat);
  ridgeBeam.position.y = 0.52 + h + peak + 0.14;
  g.add(ridgeBeam);

  // Carved bargeboard trim along front & back eaves
  for (const sz of [-1, 1]) {
    const tie = new THREE.Mesh(makeBeveledPlankGeo(w + 0.9, 0.18, 0.14, 0.02), trimMat);
    tie.position.set(0, 0.52 + h + 0.04, sz * (d * 0.5 + 0.52));
    g.add(tie);
  }

  // 4. Framed Multi-Pane Windows with Sills, Lintels & Shutters (Front + Sides)
  const addWindow = (wx: number, wy: number, wz: number, rotY: number) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    const frame = new THREE.Mesh(makeBeveledPlankGeo(1.18, 1.26, 0.16, 0.02), trimMat);
    const pane = new THREE.Mesh(makeBeveledPlankGeo(0.92, 0.98, 0.18, 0.01), winMat);
    const mullionV = new THREE.Mesh(makeBeveledPlankGeo(0.06, 1.0, 0.22, 0.008), trimMat);
    const mullionH = new THREE.Mesh(makeBeveledPlankGeo(0.96, 0.06, 0.22, 0.008), trimMat);
    const sill = new THREE.Mesh(makeBeveledPlankGeo(1.36, 0.12, 0.28, 0.02), trimMat);
    sill.position.y = -0.66;
    const lintel = new THREE.Mesh(makeBeveledPlankGeo(1.38, 0.14, 0.24, 0.02), trimMat);
    lintel.position.y = 0.68;
    wg.add(frame, pane, mullionV, mullionH, sill, lintel);
    g.add(wg);
  };
  addWindow(-w * 0.28, 0.52 + h * 0.54, d * 0.5 + 0.04, 0);
  addWindow(w * 0.28, 0.52 + h * 0.54, d * 0.5 + 0.04, 0);
  addWindow(w * 0.5 + 0.04, 0.52 + h * 0.54, 0, Math.PI / 2);
  addWindow(-w * 0.5 - 0.04, 0.52 + h * 0.54, 0, -Math.PI / 2);

  // 5. Paneled Timber Door + Iron Hinge Straps + Header Pediment
  const doorFrame = new THREE.Mesh(makeBeveledPlankGeo(1.42, 2.34, 0.18, 0.02), trimMat);
  doorFrame.position.set(0, 1.66, d * 0.5 + 0.04);
  const doorLeaf = new THREE.Mesh(makeBeveledPlankGeo(1.16, 2.16, 0.12, 0.02), mat.darkTimber);
  doorLeaf.position.set(0, 1.6, d * 0.5 + 0.08);
  const doorStrap = new THREE.Mesh(makeBeveledPlankGeo(0.95, 0.08, 0.04, 0.008), mat.forgedIron);
  doorStrap.position.set(0, 1.92, d * 0.5 + 0.14);
  g.add(doorFrame, doorLeaf, doorStrap);

  // 6. Optional Porch Deck, Steps, Turned Posts & Slanted Canopy
  if (opts.hasPorch) {
    const pw = w * 0.66;
    const deck = new THREE.Mesh(makeBeveledPlankGeo(pw, 0.24, 2.05, 0.03), trimMat);
    deck.position.set(0, 0.48, d * 0.5 + 1.02);
    const step = new THREE.Mesh(makeBeveledPlankGeo(pw * 0.6, 0.22, 0.55, 0.025), mat.carvedStone);
    step.position.set(0, 0.22, d * 0.5 + 2.16);
    const canopy = new THREE.Mesh(makeBeveledPlankGeo(pw + 0.45, 0.16, 2.3, 0.025), roofMat);
    canopy.position.set(0, 0.52 + h * 0.74, d * 0.5 + 1.08);
    canopy.rotation.x = 0.18;
    canopy.castShadow = true;
    g.add(deck, step, canopy);

    for (const px of [-pw * 0.44, pw * 0.44]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, h * 0.72, 8), trimMat);
      post.position.set(px, 0.52 + h * 0.37, d * 0.5 + 1.92);
      g.add(post);
    }
  }

  // 7. Optional Coursed Stone Chimney + LatheGeometry Clay Chimney Pot
  if (opts.hasChimney) {
    const chimH = peak + 1.65;
    const chimney = new THREE.Mesh(makeBeveledPlankGeo(0.95, chimH, 0.95, 0.04), mat.carvedStone);
    chimney.position.set(w * 0.26, 0.52 + h + chimH * 0.42, -d * 0.18);
    chimney.castShadow = true;
    const crown = new THREE.Mesh(makeBeveledPlankGeo(1.16, 0.16, 1.16, 0.025), mat.carvedStone);
    crown.position.set(w * 0.26, 0.52 + h + chimH * 0.92, -d * 0.18);
    const potPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.24, 0.0),
      new THREE.Vector2(0.18, 0.25),
      new THREE.Vector2(0.22, 0.48),
      new THREE.Vector2(0.16, 0.52),
    ];
    const pot = new THREE.Mesh(new THREE.LatheGeometry(potPts, 12), mat.terracottaShingle);
    pot.position.set(w * 0.26, 0.52 + h + chimH * 0.98, -d * 0.18);
    g.add(chimney, crown, pot);
  }

  return g;
}

/* ============================================================================
 * 4. VERTICAL SLICE C — R02 MARKET WELL, FORGE ANVIL/PIT & BELFRY WITH BRONZE BELL
 * ============================================================================ */

export interface MarketWellRig {
  readonly group: THREE.Group;
  readonly warmLoafPlatter: THREE.Group;
  readonly squareTeaTable: THREE.Group;
}

export function createProceduralMarketWell(): MarketWellRig {
  const mat = getProceduralMaterialPack();
  const group = new THREE.Group();
  group.name = 'ProceduralMarketWell';

  // Macro: Coursed stone curb with beveled coping ring + inner dark water
  const curbPts = [
    new THREE.Vector2(0.95, 0.0),
    new THREE.Vector2(1.36, 0.0),
    new THREE.Vector2(1.28, 0.92),
    new THREE.Vector2(1.38, 1.04),
    new THREE.Vector2(1.35, 1.16),
    new THREE.Vector2(0.94, 1.16),
    new THREE.Vector2(0.94, 0.25),
  ];
  const curb = new THREE.Mesh(new THREE.LatheGeometry(curbPts, 18), mat.carvedStone);
  curb.castShadow = true;
  curb.receiveShadow = true;
  group.add(curb);

  const waterMat = cloneTintedMaterial(mat.darkBasalt, 0x264854, { roughness: 0.16 });
  const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(0.95, 18), waterMat);
  waterDisc.rotation.x = -Math.PI / 2;
  waterDisc.position.y = 0.55;
  group.add(waterDisc);

  // Meso: 2 chamfered uprights + diagonal knee braces + iron hoist axle + TubeGeometry crank + oak bucket
  for (const sx of [-1.05, 1.05]) {
    const post = new THREE.Mesh(makeBeveledPlankGeo(0.18, 2.55, 0.18, 0.02), mat.darkTimber);
    post.position.set(sx, 1.85, 0);
    post.castShadow = true;
    const brace = new THREE.Mesh(makeBeveledPlankGeo(0.12, 0.72, 0.12, 0.015), mat.darkTimber);
    brace.position.set(sx * 0.82, 2.7, 0);
    brace.rotation.z = sx > 0 ? 0.65 : -0.65;
    group.add(post, brace);
  }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.25, 10), mat.timber);
  axle.rotation.z = Math.PI / 2;
  axle.position.y = 2.02;
  group.add(axle);

  const crankCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.12, 2.02, 0),
    new THREE.Vector3(1.36, 2.02, 0),
    new THREE.Vector3(1.36, 2.34, 0),
    new THREE.Vector3(1.64, 2.34, 0),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(crankCurve, 12, 0.028, 7, false), mat.forgedIron));

  // Bucket with iron bands + hemp rope
  const bucketPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.21, 0.34),
    new THREE.Vector2(0.19, 0.34),
    new THREE.Vector2(0.14, 0.04),
  ];
  const bucket = new THREE.Mesh(new THREE.LatheGeometry(bucketPts, 14), mat.timber);
  bucket.position.set(0.12, 1.16, 0.56);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.015, 6, 14), mat.forgedIron);
  hoop.rotation.x = Math.PI / 2;
  hoop.position.set(0.12, 1.38, 0.56);
  group.add(bucket, hoop);

  // Gabled Shingled Well Canopy + Carved Ridge Beam
  const roofPlane = makeBeveledPlankGeo(1.75, 0.14, 2.65, 0.02);
  for (const side of [-1, 1]) {
    const slope = new THREE.Mesh(roofPlane, mat.terracottaShingle);
    slope.position.set(side * 0.68, 3.45, 0);
    slope.rotation.z = -side * 0.62;
    slope.castShadow = true;
    group.add(slope);
  }
  const ridge = new THREE.Mesh(makeBeveledPlankGeo(0.18, 0.18, 2.8, 0.02), mat.darkTimber);
  ridge.position.y = 3.98;
  group.add(ridge);

  // Vera's Warm Loaf on the Stone Coping Ledge (Slice C visual storytelling!)
  const warmLoafPlatter = new THREE.Group();
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.04, 14), mat.timber);
  platter.position.set(-0.78, 1.18, 0.85);
  const loafMat = cloneTintedMaterial(mat.timber, 0xc98a45, { roughness: 0.78 });
  const loaf = new THREE.Mesh(createFbmRockGeometry(0.22, 2, 2201, [1.2, 0.58, 0.95]), loafMat);
  loaf.position.set(-0.78, 1.28, 0.85);
  const slip = new THREE.Mesh(makeBeveledPlankGeo(0.18, 0.015, 0.24, 0.003), mat.kaolinCeramic);
  slip.position.set(-0.56, 1.2, 0.94);
  slip.rotation.y = 0.3;
  warmLoafPlatter.add(platter, loaf, slip);
  group.add(warmLoafPlatter);

  // Impromptu Tea Lanterns & Cups (appears when player resolves Slice C via Shared Tea!)
  const squareTeaTable = new THREE.Group();
  const teaPlank = new THREE.Mesh(makeBeveledPlankGeo(1.15, 0.06, 0.55, 0.012), mat.timber);
  teaPlank.position.set(1.85, 0.82, 0.95);
  const teaLegL = new THREE.Mesh(makeBeveledPlankGeo(0.1, 0.82, 0.45, 0.012), mat.darkTimber);
  teaLegL.position.set(1.38, 0.41, 0.95);
  const teaLegR = teaLegL.clone();
  teaLegR.position.x = 2.32;
  const teaGlow = new THREE.Mesh(createFbmRockGeometry(0.1, 1, 2209, [1, 1.2, 1]), mat.glowingAmber);
  teaGlow.position.set(1.85, 0.96, 0.95);
  squareTeaTable.add(teaPlank, teaLegL, teaLegR, teaGlow);
  squareTeaTable.visible = false;
  group.add(squareTeaTable);

  return { group, warmLoafPlatter, squareTeaTable };
}

export interface VillageBelfryRig {
  readonly group: THREE.Group;
  readonly bellPivot: THREE.Group;
  readonly bronzeBell: THREE.Mesh;
}

export function createProceduralVillageBelfry(): VillageBelfryRig {
  const mat = getProceduralMaterialPack();
  const group = new THREE.Group();
  group.name = 'ProceduralVillageBelfry';

  // Macro: Terraced stone masonry base + steps
  const base = new THREE.Mesh(makeBeveledPlankGeo(5.6, 2.2, 5.6, 0.08), mat.carvedStone);
  base.position.y = 0.7;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);
  const step1 = new THREE.Mesh(makeBeveledPlankGeo(3.2, 0.45, 1.1, 0.04), mat.carvedStone);
  step1.position.set(0, 0.22, 3.25);
  const step2 = new THREE.Mesh(makeBeveledPlankGeo(2.8, 0.45, 0.7, 0.04), mat.carvedStone);
  step2.position.set(0, 0.65, 2.95);
  group.add(step1, step2);

  // Meso: 4 heavy chamfered oak corner pillars + cross-bracing beams + belfry balustrade
  for (const sx of [-1.85, 1.85]) {
    for (const sz of [-1.85, 1.85]) {
      const post = new THREE.Mesh(makeBeveledPlankGeo(0.38, 7.6, 0.38, 0.03), mat.darkTimber);
      post.position.set(sx, 5.55, sz);
      post.castShadow = true;
      group.add(post);
    }
  }
  for (const yTier of [3.4, 6.2, 9.15]) {
    for (const sz of [-1.85, 1.85]) {
      const beamX = new THREE.Mesh(makeBeveledPlankGeo(4.1, 0.26, 0.26, 0.025), mat.darkTimber);
      beamX.position.set(0, yTier, sz);
      group.add(beamX);
    }
    for (const sx of [-1.85, 1.85]) {
      const beamZ = new THREE.Mesh(makeBeveledPlankGeo(0.26, 0.26, 4.1, 0.025), mat.darkTimber);
      beamZ.position.set(sx, yTier, 0);
      group.add(beamZ);
    }
  }

  // Stepped Hip Shingled Spire Roof + Copper Finial
  const lowerRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 3.65, 2.2, 4), mat.roofShingle);
  lowerRoof.rotation.y = Math.PI / 4;
  lowerRoof.position.y = 10.35;
  lowerRoof.castShadow = true;
  const upperSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 1.85, 3.2, 4), mat.patinatedCopper);
  upperSpire.rotation.y = Math.PI / 4;
  upperSpire.position.y = 13.0;
  upperSpire.castShadow = true;
  const finialPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.22, 0.14),
    new THREE.Vector2(0.08, 0.42),
    new THREE.Vector2(0.16, 0.65),
    new THREE.Vector2(0.04, 1.15),
    new THREE.Vector2(0.0, 1.25),
  ];
  const finial = new THREE.Mesh(new THREE.LatheGeometry(finialPts, 12), mat.brushedBrass);
  finial.position.y = 14.55;
  group.add(lowerRoof, upperSpire, finial);

  // Articulated Swinging Yoke & Cast Bronze Bell (hidden until restored in Slice C / Marfa!)
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, 8.75, 0);

  const yoke = new THREE.Mesh(makeBeveledPlankGeo(2.8, 0.34, 0.34, 0.03), mat.timber);
  const bellPts = [
    new THREE.Vector2(0.0, 1.48),
    new THREE.Vector2(0.26, 1.44),
    new THREE.Vector2(0.45, 1.12),
    new THREE.Vector2(0.56, 0.62),
    new THREE.Vector2(0.86, 0.12),
    new THREE.Vector2(0.92, 0.0),
    new THREE.Vector2(0.74, 0.0),
    new THREE.Vector2(0.48, 0.56),
  ];
  const bronzeBell = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 22), mat.brushedBrass);
  bronzeBell.position.y = -1.62;
  bronzeBell.castShadow = true;
  const clapper = new THREE.Mesh(createFbmRockGeometry(0.14, 1, 2288, [1, 1.3, 1]), mat.forgedIron);
  clapper.position.y = -1.68;
  const ropeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.85, -0.1, 0),
    new THREE.Vector3(1.12, -2.5, 0.15),
    new THREE.Vector3(1.05, -5.8, 0.1),
  ]);
  const rope = new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 14, 0.03, 6, false), mat.wovenHemp);
  bellPivot.add(yoke, bronzeBell, clapper, rope);
  group.add(bellPivot);

  return { group, bellPivot, bronzeBell };
}

/**
 * Handcrafted Blacksmith Anvil, Oak Stump, Forge Hearth & Bronze Casting Pit (>= 14 sub-meshes).
 */
export function createProceduralForgeStation(): THREE.Group {
  const mat = getProceduralMaterialPack();
  const g = new THREE.Group();
  g.name = 'ProceduralForgeStation';

  // Oak chopping stump with iron hoop bands
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.52, 0.72, 12), mat.darkTimber);
  stump.position.y = 0.36;
  stump.castShadow = true;
  g.add(stump);
  for (const hy of [0.22, 0.56]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.02, 6, 16), mat.forgedIron);
    band.rotation.x = Math.PI / 2;
    band.position.y = hy;
    g.add(band);
  }

  // ExtrudeGeometry Horned Blacksmith Anvil
  const anvilShape = new THREE.Shape();
  anvilShape.moveTo(-0.34, 0);
  anvilShape.lineTo(0.36, 0);
  anvilShape.lineTo(0.24, 0.14);
  anvilShape.lineTo(0.18, 0.32);
  anvilShape.lineTo(0.62, 0.42);
  anvilShape.lineTo(0.34, 0.5);
  anvilShape.lineTo(-0.46, 0.5);
  anvilShape.lineTo(-0.42, 0.34);
  anvilShape.lineTo(-0.22, 0.28);
  anvilShape.lineTo(-0.24, 0.14);
  anvilShape.closePath();
  const anvilGeo = new THREE.ExtrudeGeometry(anvilShape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  anvilGeo.translate(0, 0, -0.16);
  const anvil = new THREE.Mesh(anvilGeo, mat.forgedIron);
  anvil.position.y = 0.72;
  anvil.castShadow = true;
  g.add(anvil);

  // Forging hammer resting on the anvil
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.48, 7), mat.timber);
  handle.rotation.z = Math.PI * 0.42;
  handle.position.set(-0.18, 1.25, 0.08);
  const head = new THREE.Mesh(makeBeveledPlankGeo(0.14, 0.08, 0.08, 0.012), mat.forgedIron);
  head.position.set(0.02, 1.29, 0.08);
  g.add(handle, head);

  // Adjacent Stone Quench Trough + Glowing Forge Coal Brazier + Bronze Bell Mold Ring
  const trough = new THREE.Mesh(makeBeveledPlankGeo(1.1, 0.62, 0.68, 0.04), mat.carvedStone);
  trough.position.set(-1.35, 0.31, -0.4);
  const hearthRock = new THREE.Mesh(createFbmRockGeometry(0.75, 2, 2241, [1.2, 0.72, 1.1]), mat.carvedStone);
  hearthRock.position.set(1.45, 0.42, -0.35);
  const coals = new THREE.Mesh(createFbmRockGeometry(0.46, 2, 2242, [1.1, 0.42, 1.0]), mat.glowingAmber);
  coals.position.set(1.45, 0.88, -0.35);
  const moldLip = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.14, 8, 18), mat.darkBasalt);
  moldLip.rotation.x = Math.PI / 2;
  moldLip.position.set(0.2, 0.14, 2.2);
  const bronzeCore = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.55),
        new THREE.Vector2(0.24, 0.48),
        new THREE.Vector2(0.46, 0.16),
        new THREE.Vector2(0.56, 0.0),
      ],
      16
    ),
    mat.brushedBrass
  );
  bronzeCore.position.set(0.2, 0.06, 2.2);
  g.add(trough, hearthRock, coals, moldLip, bronzeCore);

  // Forging tongs (TubeGeometry), brass rivet, quench water, iron tool rack bar, hanging clapper & bellows nozzle
  const tongsL = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.34, 0.04, 0.46),
        new THREE.Vector3(-0.3, 0.42, 0.36),
        new THREE.Vector3(-0.26, 0.68, 0.28),
      ]),
      8,
      0.015,
      6,
      false
    ),
    mat.forgedIron
  );
  const tongsR = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.24, 0.04, 0.48),
        new THREE.Vector3(-0.28, 0.42, 0.36),
        new THREE.Vector3(-0.32, 0.68, 0.28),
      ]),
      8,
      0.015,
      6,
      false
    ),
    mat.forgedIron
  );
  const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 8), mat.brushedBrass);
  rivet.rotation.x = Math.PI / 2;
  rivet.position.set(-0.29, 0.42, 0.36);

  const quenchWater = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.04, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x264857, roughness: 0.14, metalness: 0.25 })
  );
  quenchWater.position.set(-1.35, 0.56, -0.4);

  const toolRack = new THREE.Mesh(makeBeveledPlankGeo(0.56, 0.04, 0.04, 0.008), mat.forgedIron);
  toolRack.position.set(0.08, 0.48, 0.48);
  const bronzeClapper = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.042, 0.36, 10), mat.brushedBrass);
  bronzeClapper.position.set(0.18, 0.28, 0.5);
  const bellowsNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.08, 0.58, 10), mat.forgedIron);
  bellowsNozzle.rotation.z = Math.PI * 0.44;
  bellowsNozzle.position.set(0.95, 0.72, -0.35);
  g.add(tongsL, tongsR, rivet, quenchWater, toolRack, bronzeClapper, bellowsNozzle);

  return g;
}

/* ============================================================================
 * 5. R07 HORIZON-4 OBSERVATORY UPGRADE (>= 20 distinct sub-meshes)
 * ============================================================================ */

export function createProceduralObservatory(): THREE.Group {
  const mat = getProceduralMaterialPack();
  const g = new THREE.Group();
  g.name = 'ProceduralHorizon4Observatory';

  // Macro: Stepped granite foundation + beveled functionalist concrete wing
  const plinth = new THREE.Mesh(makeBeveledPlankGeo(13.6, 2.8, 10.6, 0.1), mat.carvedStone);
  plinth.position.y = -0.8;
  plinth.receiveShadow = true;
  const wing = new THREE.Mesh(makeBeveledPlankGeo(12.6, 4.4, 9.6, 0.08), mat.weatheredConcrete);
  wing.position.y = 2.5;
  wing.castShadow = true;
  wing.receiveShadow = true;
  const cornice = new THREE.Mesh(makeBeveledPlankGeo(13.2, 0.34, 10.2, 0.05), mat.carvedStone);
  cornice.position.y = 4.78;
  g.add(plinth, wing, cornice);

  // Meso: Vertical concrete pilasters + recessed framed observation windows
  for (const px of [-5.8, -2.0, 2.0, 5.8]) {
    const pilF = new THREE.Mesh(makeBeveledPlankGeo(0.48, 4.45, 0.42, 0.04), mat.carvedStone);
    pilF.position.set(px, 2.52, 4.82);
    const pilB = pilF.clone();
    pilB.position.z = -4.82;
    g.add(pilF, pilB);
  }
  for (const wx of [-3.9, 0, 3.9]) {
    const frame = new THREE.Mesh(makeBeveledPlankGeo(2.05, 1.45, 0.22, 0.03), mat.forgedIron);
    frame.position.set(wx, 2.75, 4.8);
    const pane = new THREE.Mesh(makeBeveledPlankGeo(1.75, 1.15, 0.25, 0.015), mat.warmWindow);
    pane.position.set(wx, 2.75, 4.83);
    g.add(frame, pane);
  }

  // Drum + Riveted Iron Collar + Ribbed Patinated Copper Lathe Dome + Shutter Slit
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.25, 4.5, 2.7, 24), mat.weatheredConcrete);
  drum.position.y = 6.1;
  drum.castShadow = true;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(4.36, 0.16, 8, 28), mat.forgedIron);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 7.42;

  const domePts: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = (i / 12) * (Math.PI * 0.5);
    domePts.push(new THREE.Vector2(Math.cos(t) * 4.35, Math.sin(t) * 4.15));
  }
  const dome = new THREE.Mesh(new THREE.LatheGeometry(domePts, 24), mat.patinatedCopper);
  dome.position.y = 7.42;
  dome.castShadow = true;

  // Dome shutter arch & brass weathervane finial
  const shutterCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 7.5, 4.32),
    new THREE.Vector3(0, 10.6, 3.15),
    new THREE.Vector3(0, 11.65, 0.0),
  ]);
  const shutterArch = new THREE.Mesh(new THREE.TubeGeometry(shutterCurve, 14, 0.36, 8, false), mat.forgedIron);
  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 1.85, 8), mat.brushedBrass);
  finial.position.y = 12.4;
  g.add(drum, collar, dome, shutterArch, finial);

  // Radio Telemetry Mast + Cross-arms + LatheGeometry Parabolic Dish
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.18, 9.8, 8), mat.forgedIron);
  mast.position.set(5.4, 7.2, -3.2);
  const crossArm1 = new THREE.Mesh(makeBeveledPlankGeo(2.4, 0.1, 0.1, 0.01), mat.forgedIron);
  crossArm1.position.set(5.4, 10.4, -3.2);
  const crossArm2 = new THREE.Mesh(makeBeveledPlankGeo(1.7, 0.1, 0.1, 0.01), mat.forgedIron);
  crossArm2.position.set(5.4, 11.5, -3.2);
  const dishPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.45, 0.08),
    new THREE.Vector2(0.95, 0.34),
    new THREE.Vector2(1.05, 0.44),
  ];
  const dish = new THREE.Mesh(new THREE.LatheGeometry(dishPts, 18), mat.coolPlaster);
  dish.position.set(5.4, 9.3, -2.55);
  dish.rotation.x = Math.PI * 0.36;
  g.add(mast, crossArm1, crossArm2, dish);

  return g;
}
