import * as T from 'three';
import type { ProceduralTextureSet } from './textures';

export type HumanRole = 'garr' | 'mila' | 'pukhlya';

/** Resting Y offset of articulated eyebrows in metric headPivot local space. */
export const BROW_BASE_Y: Record<HumanRole, number> = {
  garr: 0.025,
  mila: 0.024,
  pukhlya: 0.025,
};

type Sample = [number, number, number, number];

/**
 * Rescales each ring around its own point on the centerline, producing
 * smooth organic tapered tubes (locks of hair, lapels, straps, tendons, limbs).
 */
export function taper(samples: Sample[], steps = 18, sides = 10): T.TubeGeometry {
  const path = new T.CatmullRomCurve3(samples.map(([x, y, z]) => new T.Vector3(x, y, z)));
  const geo = new T.TubeGeometry(path, steps, 1, sides, false);
  const p = geo.attributes.position;
  const center = new T.Vector3();
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    path.getPointAt(u, center);
    const t = path.getUtoTmapping(u, 0) * (samples.length - 1);
    const k = Math.min(samples.length - 2, Math.floor(t));
    const r = T.MathUtils.lerp(samples[k][3], samples[k + 1][3], t - k);
    for (let j = 0; j <= sides; j++) {
      const v = i * (sides + 1) + j;
      p.setXYZ(
        v,
        center.x + (p.getX(v) - center.x) * r,
        center.y + (p.getY(v) - center.y) * r,
        center.z + (p.getZ(v) - center.z) * r,
      );
    }
  }
  geo.computeVertexNormals();
  return geo;
}

export interface OrganicRing {
  y: number;
  rx: number;
  rz: number;
  ox?: number;
  oz?: number;
  foldAmp?: number;
  foldFreq?: number;
  foldPhase?: number;
  /** Optional anterior/posterior asymmetry (>0 flattens back slightly or adds chest fullness) */
  frontBulge?: number;
  backBulge?: number;
}

/**
 * Builds a smooth elliptical anatomical mesh along Y (torsos, sleeves, trousers, skirts, calves, palms)
 * with realistic non-circular cross-sections, spinal S-curve offsets, and cloth-fold modulation.
 */
export function sculptOrganicTube(
  rings: readonly OrganicRing[],
  radialSegs = 28,
  capBottom = false,
  capTop = false,
): T.BufferGeometry {
  const ringCount = rings.length;
  const cols = radialSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < ringCount; r++) {
    const ring = rings[r];
    const v = ringCount > 1 ? r / (ringCount - 1) : 0;
    const ox = ring.ox ?? 0;
    const oz = ring.oz ?? 0;
    const foldAmp = ring.foldAmp ?? 0;
    const foldFreq = ring.foldFreq ?? 6;
    const foldPhase = ring.foldPhase ?? 0;
    const frontBulge = ring.frontBulge ?? 0;
    const backBulge = ring.backBulge ?? 0;

    for (let s = 0; s <= radialSegs; s++) {
      const u = s / radialSegs;
      const a = u * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const fold = foldAmp !== 0 ? 1 + foldAmp * Math.sin(a * foldFreq + foldPhase + v * 2.2) : 1;
      const zSign = sa >= 0 ? 1 + frontBulge * sa : 1 + backBulge * -sa;
      const x = ox + ca * ring.rx * fold;
      const z = oz + sa * ring.rz * fold * zSign;
      positions.push(x, ring.y, z);
      uvs.push(u, v);
    }
  }

  for (let r = 0; r < ringCount - 1; r++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = r * cols + s;
      const b = a + 1;
      const c = (r + 1) * cols + s;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  if (capBottom && ringCount > 0) {
    const bottom = rings[0];
    const centerIdx = positions.length / 3;
    positions.push(bottom.ox ?? 0, bottom.y, bottom.oz ?? 0);
    uvs.push(0.5, 0);
    for (let s = 0; s < radialSegs; s++) {
      indices.push(centerIdx, s, s + 1);
    }
  }

  if (capTop && ringCount > 0) {
    const top = rings[ringCount - 1];
    const base = (ringCount - 1) * cols;
    const centerIdx = positions.length / 3;
    positions.push(top.ox ?? 0, top.y, top.oz ?? 0);
    uvs.push(0.5, 1);
    for (let s = 0; s < radialSegs; s++) {
      indices.push(centerIdx, base + s + 1, base + s);
    }
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function panel(width: number, height: number, depth: number): T.ExtrudeGeometry {
  const w = Math.max(0.004, width / 2 - 0.002);
  const h = Math.max(0.004, height / 2 - 0.002);
  const r = Math.min(w, h) * 0.28;
  const s = new T.Shape();
  s.moveTo(-w, h);
  s.lineTo(w, h);
  s.lineTo(w, -h + r);
  s.quadraticCurveTo(w, -h, w - r, -h);
  s.lineTo(-w + r, -h);
  s.quadraticCurveTo(-w, -h, -w, -h + r);
  s.closePath();
  return new T.ExtrudeGeometry(s, {
    depth: Math.max(0.002, depth - 0.004),
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 3,
    curveSegments: 5,
  }).center() as T.ExtrudeGeometry;
}

// Per-scene WeakMap caches let renderer disposal clean up scene-bound resources cleanly.
const caches = new WeakMap<ProceduralTextureSet, Map<string, T.BufferGeometry | T.Texture>>();
function cached<A extends T.BufferGeometry | T.Texture>(
  tex: ProceduralTextureSet,
  key: string,
  make: () => A,
): A {
  let cache = caches.get(tex);
  if (!cache) {
    cache = new Map();
    caches.set(tex, cache);
  }
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as A;
}

/**
 * Injects warm skin subsurface wrap-lighting & subtle translucent back-rim glow
 * so human faces and hands read as living skin rather than painted plastic.
 */
export function createLivingSkinMaterial(
  tex: ProceduralTextureSet,
  role: HumanRole,
  vertexColors = false,
): T.MeshPhysicalMaterial {
  const baseHex = role === 'mila' ? 0xf6dfd2 : role === 'pukhlya' ? 0xe7bfa7 : 0xf0cdb8;
  const mat = new T.MeshPhysicalMaterial({
    color: baseHex,
    map: tex.skinColor,
    normalMap: tex.skinNormal,
    normalScale: new T.Vector2(role === 'pukhlya' ? 0.58 : 0.32, role === 'pukhlya' ? 0.58 : 0.32),
    roughnessMap: tex.heroSkinRoughness,
    roughness: role === 'pukhlya' ? 0.64 : 0.54,
    metalness: 0.0,
    sheen: 0.35,
    sheenRoughness: 0.72,
    sheenColor: new T.Color(role === 'mila' ? 0xffc6b8 : 0xf7a88e),
    clearcoat: 0.06,
    clearcoatRoughness: 0.62,
    vertexColors,
  });
  mat.customProgramCacheKey = () => `living_skin_sss_${role}_${vertexColors ? 1 : 0}`;
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      // Warm dermal subsurface scattering wrap & translucent ear/cheek grazing glow
      vec3 sssView = normalize(vViewPosition);
      vec3 sssNorm = normalize(normal);
      float ndv = clamp(dot(sssView, sssNorm), 0.0, 1.0);
      float fresnelSSS = pow(1.0 - ndv, 2.6);
      float warmScatter = 0.045 + 0.085 * fresnelSSS;
      outgoingLight += diffuseColor.rgb * vec3(0.95, 0.38, 0.24) * warmScatter;
      #include <opaque_fragment>
      `,
    );
  };
  return mat;
}

/**
 * Generates a high-resolution, organically detailed human iris with dark limbal ring,
 * fibrous radial stroma, warm peripupillary collarette, and subtle upper-eyelid shadow.
 */
function buildRealisticIrisTexture(role: HumanRole): T.CanvasTexture {
  const size = 256;
  const canvas =
    typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(size, size) : document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const palette =
    role === 'mila'
      ? { outer: '#223836', mid: '#486f68', inner: '#9e8855', limbal: '#172322' }
      : role === 'pukhlya'
        ? { outer: '#3b3328', mid: '#6e5c42', inner: '#a6854d', limbal: '#231e19' }
        : { outer: '#2a3322', mid: '#586942', inner: '#b08644', limbal: '#1a1f16' };

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, '#070607');
  grad.addColorStop(0.31, '#0b090a');
  grad.addColorStop(0.36, palette.inner);
  grad.addColorStop(0.62, palette.mid);
  grad.addColorStop(0.86, palette.outer);
  grad.addColorStop(0.96, palette.limbal);
  grad.addColorStop(1.0, '#100e10');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(half, half);
  // Radial iris crypts & stromal fibers
  for (let i = 0; i < 180; i++) {
    const angle = (i / 180) * Math.PI * 2;
    ctx.save();
    ctx.rotate(angle);
    const len = 46 + 24 * Math.sin(i * 3.7);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 224, 168, 0.16)' : i % 2 === 0 ? 'rgba(18, 16, 14, 0.24)' : 'rgba(210, 190, 150, 0.10)';
    ctx.fillRect(42 + (i % 9), -0.9, len, 1.8);
    ctx.restore();
  }
  // Soft irregular collarette ring around pupil
  ctx.strokeStyle = 'rgba(218, 178, 108, 0.30)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Subtle ambient shadow from the upper eyelid across the top of the iris
  const lidShadow = ctx.createLinearGradient(0, 0, 0, size * 0.55);
  lidShadow.addColorStop(0, 'rgba(14, 10, 12, 0.52)');
  lidShadow.addColorStop(0.55, 'rgba(14, 10, 12, 0.12)');
  lidShadow.addColorStop(1, 'rgba(14, 10, 12, 0.0)');
  ctx.fillStyle = lidShadow;
  ctx.fillRect(0, 0, size, size * 0.55);

  const texture = new T.CanvasTexture(canvas as unknown as HTMLCanvasElement);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

/**
 * Generates warm organic sclera shading with soft pink inner/outer canthus tint
 * and subtle upper-lid ambient shadow so eyes never look bright-white or staring.
 */
function buildScleraTexture(): T.CanvasTexture {
  const size = 128;
  const canvas =
    typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(size, size) : document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ece6de';
  ctx.fillRect(0, 0, size, size);
  const topShadow = ctx.createLinearGradient(0, 0, 0, size);
  topShadow.addColorStop(0, 'rgba(92, 74, 72, 0.36)');
  topShadow.addColorStop(0.4, 'rgba(235, 224, 212, 0.05)');
  topShadow.addColorStop(0.85, 'rgba(182, 134, 128, 0.18)');
  topShadow.addColorStop(1, 'rgba(125, 86, 84, 0.34)');
  ctx.fillStyle = topShadow;
  ctx.fillRect(0, 0, size, size);
  const tex = new T.CanvasTexture(canvas as unknown as HTMLCanvasElement);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export interface HeadMetrics {
  rx: number;
  ry: number;
  rzFront: number;
  rzBack: number;
  eyeX: number;
  eyeY: number;
  eyeZ: number;
  eyeRadius: number;
  browY: number;
  mouthY: number;
  mouthZ: number;
  mouthHalfW: number;
  jawPivotY: number;
  jawPivotZ: number;
  earX: number;
}

export function getHeadMetrics(role: HumanRole): HeadMetrics {
  if (role === 'mila') {
    return {
      rx: 0.071,
      ry: 0.107,
      rzFront: 0.085,
      rzBack: 0.102,
      eyeX: 0.0295,
      eyeY: 0.007,
      eyeZ: 0.0605,
      eyeRadius: 0.0118,
      browY: BROW_BASE_Y.mila,
      mouthY: -0.0535,
      mouthZ: 0.0755,
      mouthHalfW: 0.0215,
      jawPivotY: -0.030,
      jawPivotZ: 0.004,
      earX: 0.070,
    };
  }
  if (role === 'pukhlya') {
    return {
      rx: 0.079,
      ry: 0.114,
      rzFront: 0.091,
      rzBack: 0.106,
      eyeX: 0.032,
      eyeY: 0.007,
      eyeZ: 0.0655,
      eyeRadius: 0.0118,
      browY: BROW_BASE_Y.pukhlya,
      mouthY: -0.056,
      mouthZ: 0.082,
      mouthHalfW: 0.024,
      jawPivotY: -0.032,
      jawPivotZ: 0.005,
      earX: 0.078,
    };
  }
  // Garr (young adult male)
  return {
    rx: 0.075,
    ry: 0.113,
    rzFront: 0.089,
    rzBack: 0.105,
    eyeX: 0.031,
    eyeY: 0.008,
    eyeZ: 0.0638,
    eyeRadius: 0.012,
    browY: BROW_BASE_Y.garr,
    mouthY: -0.0555,
    mouthZ: 0.0802,
    mouthHalfW: 0.023,
    jawPivotY: -0.032,
    jawPivotZ: 0.005,
    earX: 0.074,
  };
}

/**
 * True-metric realistic human craniofacial sculpt:
 * Deep cranial occiput, temporal hollows, supraorbital brow arch, recessed eye orbits,
 * defined zygomatic cheekbones & submalar taper, sculpted nasal bridge/tip/wings,
 * philtrum, dental cylinder, mentolabial crease, distinct chin & mandibular angle,
 * and portrait three-zone living skin vertex color + anatomical AO.
 */
function sculptAnatomicalHead(role: HumanRole): T.BufferGeometry {
  const m = getHeadMetrics(role);
  const geo = new T.SphereGeometry(1, 88, 68);
  const p = geo.attributes.position;
  const colors = new Float32Array(p.count * 3);

  const isMila = role === 'mila';
  const isElder = role === 'pukhlya';

  const gauss = (ax: number, y: number, cx: number, cy: number, wx: number, wy: number) =>
    Math.exp(-(((ax - cx) / wx) ** 2 + ((y - cy) / wy) ** 2));

  for (let i = 0; i < p.count; i++) {
    const nx = p.getX(i);
    const ny = p.getY(i);
    const nz = p.getZ(i);

    const front = Math.max(0, nz);
    const frontSoft = T.MathUtils.smoothstep(nz, -0.15, 0.45);
    const back = Math.max(0, -nz);

    // Base metric ellipsoid with fuller human posterior cranium (occiput)
    let y = ny * m.ry;
    const jawTaper = T.MathUtils.smoothstep(-ny, 0.05, 0.94);
    const lowerChinTaper = T.MathUtils.smoothstep(-ny, 0.55, 0.98);
    const crownTaper = T.MathUtils.smoothstep(ny, 0.35, 1.0);

    // Width profile: wider at parietal skull & zygoma, angular jaw taper below
    const jawNarrowFactor = isMila ? 0.32 : isElder ? 0.16 : 0.24;
    const templePinch = Math.exp(-(((ny - 0.22) / 0.26) ** 2)) * frontSoft * 0.055;
    const gonionFlare =
      Math.exp(-(((ny + 0.52) / 0.18) ** 2)) *
      Math.exp(-(((nz + 0.05) / 0.45) ** 2)) *
      (isMila ? 0.025 : isElder ? 0.065 : 0.055);
    let x =
      nx *
      m.rx *
      (1 - jawTaper * jawNarrowFactor - lowerChinTaper * 0.14 - crownTaper * 0.05 - templePinch + gonionFlare);

    // Depth profile: natural cranial vault back + subtly flattened face plane front
    let z = nz >= 0 ? nz * m.rzFront : nz * m.rzBack;
    // Occipital curve rises slightly above neck nape and tucks cleanly at skull base
    z -= back * T.MathUtils.smoothstep(-ny, 0.32, 0.92) * 0.024;
    z += back * Math.exp(-(((ny - 0.05) / 0.42) ** 2)) * 0.008;
    // Forehead subtle backward slope toward crown
    z -= front * T.MathUtils.smoothstep(ny, 0.38, 0.92) * 0.011;
    // Submental tuck under chin into neck
    y += T.MathUtils.smoothstep(-ny, 0.72, 1.0) * back * 0.018;

    const ax = Math.abs(x);

    // Anatomical front facial relief (all in meters!)
    const browRidge = gauss(ax, y, 0.024, 0.025, 0.028, 0.010) * (isMila ? 0.0028 : isElder ? 0.0072 : 0.0055);
    const glabella = gauss(ax, y, 0.0, 0.022, 0.013, 0.010) * (isMila ? 0.0015 : 0.0042);
    const nasionDip = gauss(ax, y, 0.0, 0.011, 0.009, 0.006) * -0.0042;

    // Deep recessed eye orbits so eyeballs nestle inside skull beneath brow
    const orbitSocket = gauss(ax, y, m.eyeX, m.eyeY, 0.0195, 0.014) * -0.0155;
    const upperOrbitShadow = gauss(ax, y, m.eyeX, m.eyeY + 0.008, 0.018, 0.0075);
    const tearTrough = gauss(ax, y, m.eyeX - 0.004, m.eyeY - 0.0135, 0.016, 0.006) * -0.0032;

    // Zygomatic cheekbones & sculpted submalar planes
    const cheekbone = gauss(ax, y, 0.044, -0.014, 0.022, 0.016) * (isMila ? 0.0088 : isElder ? 0.0076 : 0.0082);
    const submalarHollow = gauss(ax, y, 0.041, -0.048, 0.018, 0.018) * (isMila ? -0.0024 : isElder ? -0.0018 : -0.0042);
    const nasolabialCrease =
      gauss(ax, y, 0.023 + Math.max(0, -y - 0.025) * 0.25, -0.044, 0.007, 0.019) *
      (isElder ? -0.0036 : isMila ? -0.0008 : -0.0015);

    // Sculpted human nose: bridge + dorsum + rounded tip + alar wings + columella undercut
    const noseBridge = gauss(ax, y, 0.0, -0.006, 0.0082, 0.019) * (isMila ? 0.0125 : isElder ? 0.0155 : 0.0145);
    const noseTip = gauss(ax, y, 0.0, -0.024, 0.0095, 0.009) * (isMila ? 0.0115 : isElder ? 0.0155 : 0.0128);
    const noseWings = gauss(ax, y, 0.011, -0.0285, 0.0068, 0.0052) * (isMila ? 0.0065 : isElder ? 0.0095 : 0.0078);
    const subnasalCut = gauss(ax, y, 0.0, -0.0355, 0.014, 0.0055) * -0.0045;

    // Dental cylinder (mouth barrel), philtrum, mentolabial sulcus, and firm chin boss
    const mouthBarrel = gauss(ax, y, 0.0, -0.055, 0.027, 0.017) * 0.0078;
    const philtrumGroove = gauss(ax, y, 0.0, -0.0435, 0.0038, 0.0065) * -0.0022;
    const mouthSeamIndent = gauss(ax, y, 0.0, m.mouthY, m.mouthHalfW * 0.95, 0.0045) * -0.0038;
    const mentolabialDip = gauss(ax, y, 0.0, -0.075, 0.017, 0.0075) * -0.0048;
    const chinBoss = gauss(ax, y, 0.0, -0.094, isMila ? 0.018 : 0.023, 0.014) * (isMila ? 0.0095 : isElder ? 0.0115 : 0.0122);

    const reliefZ =
      browRidge +
      glabella +
      nasionDip +
      orbitSocket +
      tearTrough +
      cheekbone +
      submalarHollow +
      nasolabialCrease +
      noseBridge +
      noseTip +
      noseWings +
      subnasalCut +
      mouthBarrel +
      philtrumGroove +
      mouthSeamIndent +
      mentolabialDip +
      chinBoss;

    z += front * reliefZ;
    // Slight lateral cheekbone definition in X
    x += Math.sign(x || 1) * cheekbone * 0.35 * frontSoft;
    // Nose tip gently projects slightly downward as well as forward
    y -= noseTip * 0.16 * front;

    p.setXYZ(i, x, y, z);

    // Three-Zone Portrait Color Theory + Subtle Anatomical Ambient Occlusion
    const foreheadZone = T.MathUtils.smoothstep(y, 0.02, 0.085) * frontSoft;
    const cheekFlush =
      gauss(ax, y, 0.039, -0.018, 0.026, 0.020) * frontSoft * (isMila ? 0.85 : isElder ? 0.95 : 0.65);
    const noseWarmth =
      gauss(ax, y, 0.0, -0.024, 0.016, 0.015) * frontSoft * (isElder ? 0.95 : 0.55);
    const jawCoolZone = T.MathUtils.smoothstep(-y, 0.042, 0.105) * frontSoft;
    const stubbleShade = role === 'garr' ? jawCoolZone * Math.exp(-((ax / 0.056) ** 2)) * 0.055 : 0;

    // Anatomical crevice AO (sockets, under nose, under lower lip, neck/submental shadow)
    const socketAO = (upperOrbitShadow * 0.20 + Math.abs(orbitSocket) * 9.5) * front;
    const underNoseAO = gauss(ax, y, 0.0, -0.034, 0.014, 0.005) * front * 0.14;
    const lipCreaseAO = gauss(ax, y, 0.0, m.mouthY, m.mouthHalfW, 0.004) * front * 0.16;
    const underLipAO = gauss(ax, y, 0.0, -0.072, 0.016, 0.0065) * front * 0.12;
    const submentalAO = T.MathUtils.smoothstep(-y, 0.088, 0.114) * (1 - front * 0.35) * 0.18;
    const nasolabialAO = Math.abs(nasolabialCrease) * 18.0 * front;

    let cr = 1.0 + foreheadZone * 0.025 + cheekFlush * 0.055 + noseWarmth * 0.05 - stubbleShade * 0.9;
    let cg = 1.0 + foreheadZone * 0.012 - cheekFlush * 0.085 - noseWarmth * 0.085 - stubbleShade * 0.7;
    let cb = 1.0 - foreheadZone * 0.025 - cheekFlush * 0.095 - noseWarmth * 0.09 - stubbleShade * 0.45 + jawCoolZone * 0.015;

    const totalAO = Math.min(0.36, socketAO + underNoseAO + lipCreaseAO + underLipAO + submentalAO + nasolabialAO);
    cr *= 1 - totalAO * 0.85;
    cg *= 1 - totalAO * 1.02;
    cb *= 1 - totalAO * 0.98;

    colors[i * 3] = T.MathUtils.clamp(cr, 0.5, 1.15);
    colors[i * 3 + 1] = T.MathUtils.clamp(cg, 0.45, 1.15);
    colors[i * 3 + 2] = T.MathUtils.clamp(cb, 0.42, 1.15);
  }

  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

export interface PortraitRig {
  left: {
    eyeGroup: T.Group;
    pupil: T.Mesh;
    upperLid: T.Mesh;
    lowerLid: T.Mesh;
    brow: T.Mesh;
    lid: T.Mesh;
  };
  right: {
    eyeGroup: T.Group;
    pupil: T.Mesh;
    upperLid: T.Mesh;
    lowerLid: T.Mesh;
    brow: T.Mesh;
    lid: T.Mesh;
  };
  jaw: T.Group;
  upper: T.Mesh;
  lower: T.Mesh;
  seam: T.Mesh;
}

/**
 * Assembles a cinematic metric human head onto `head` (scale 1:1:1):
 * sculpted skull with SSS vertex-colored skin, realistic anatomical ears,
 * recessed corneal eyes with living irises & curved eyelids, feathered eyebrows,
 * sculpted natural lips with smile morphs, and articulated lower jaw.
 */
export function portrait(
  head: T.Group,
  role: HumanRole,
  tex: ProceduralTextureSet,
  skin: T.MeshStandardMaterial,
  hair: T.Material,
  lip: T.Material,
): PortraitRig {
  const m = getHeadMetrics(role);
  const faceSkin = createLivingSkinMaterial(tex, role, true);

  const skull = new T.Mesh(
    cached(tex, `${role}_anat_head_v2`, () => sculptAnatomicalHead(role)),
    faceSkin,
  );
  skull.castShadow = true;
  skull.receiveShadow = true;
  head.add(skull);

  const scleraMat = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    map: cached(tex, 'sclera_living_v2', () => buildScleraTexture()),
    roughness: 0.16,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
  });
  const irisMat = new T.MeshPhysicalMaterial({
    map: cached(tex, `${role}_iris_v2`, () => buildRealisticIrisTexture(role)),
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const corneaMat = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.03,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  const shadowCreaseMat = new T.MeshStandardMaterial({
    color: role === 'mila' ? 0x5c302f : 0x4c2825,
    roughness: 0.88,
  });
  const lidSkinMat = createLivingSkinMaterial(tex, role, false);
  const lashMat = new T.MeshStandardMaterial({
    color: role === 'pukhlya' ? 0x7d766d : 0x221712,
    roughness: 0.72,
  });

  const R = m.eyeRadius;
  const ballGeo = cached(tex, `eye_ball_${role}_v3`, () => new T.SphereGeometry(R, 28, 22));
  const corneaGeo = cached(tex, `cornea_${role}_v3`, () =>
    new T.SphereGeometry(R * 1.035, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.38).rotateX(Math.PI / 2),
  );
  const irisGeo = cached(tex, `iris_disc_${role}_v3`, () => {
    const irisR = R * 0.56;
    const geo = new T.RingGeometry(0, irisR, 36, 6);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const gx = pos.getX(i);
      const gy = pos.getY(i);
      pos.setZ(i, Math.sqrt(Math.max(0.000001, (R * 1.015) ** 2 - gx * gx - gy * gy)));
    }
    geo.computeVertexNormals();
    return geo;
  });
  const upperLidGeo = cached(tex, `upper_lid_${role}_v4`, () =>
    new T.SphereGeometry(R * 1.09, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.50),
  );
  const lowerLidGeo = cached(tex, `lower_lid_${role}_v4`, () =>
    new T.SphereGeometry(R * 1.08, 26, 14, 0, Math.PI * 2, Math.PI * 0.50, Math.PI * 0.50),
  );
  const lashGeo = cached(tex, `lash_${role}_v2`, () => {
    const rL = R * 1.11;
    return taper(
      [
        [-rL * 0.86, 0.0, rL * 0.46, 0.00035],
        [-rL * 0.46, 0.0007, rL * 0.90, 0.00095],
        [0.0, 0.001, rL * 1.01, 0.00115],
        [rL * 0.46, 0.0007, rL * 0.90, 0.00095],
        [rL * 0.86, 0.0, rL * 0.46, 0.00035],
      ],
      16,
      6,
    );
  });

  function buildSide(s: -1 | 1) {
    // Sculpted anatomical ear (helix, concha, tragus, lobule — properly proportioned & angled back)
    const earGroup = new T.Group();
    earGroup.position.set(s * (m.earX - 0.003), -0.008, -0.006);
    earGroup.rotation.set(0.06, -s * 0.34, -s * 0.12);
    const earPinna = new T.Mesh(
      cached(tex, 'ear_pinna_v2', () => new T.SphereGeometry(0.0175, 16, 12)),
      lidSkinMat,
    );
    earPinna.scale.set(0.32, 1.55, 0.72);
    earPinna.castShadow = true;
    const earHelix = new T.Mesh(
      taper(
        [
          [0, 0.008, 0.008, 0.0022],
          [s * 0.0055, 0.024, 0.002, 0.0032],
          [s * 0.008, 0.004, -0.008, 0.003],
          [s * 0.0045, -0.021, -0.004, 0.0028],
          [s * 0.001, -0.025, 0.005, 0.0022],
        ],
        16,
        7,
      ),
      lidSkinMat,
    );
    const earConcha = new T.Mesh(
      cached(tex, 'ear_concha_v2', () => new T.SphereGeometry(0.008, 10, 8)),
      shadowCreaseMat,
    );
    earConcha.scale.set(0.35, 1.15, 0.65);
    earConcha.position.set(s * 0.003, -0.002, 0.001);
    earGroup.add(earPinna, earHelix, earConcha);
    head.add(earGroup);

    // Subtle recessed nostril opening beneath alar wing
    const nostril = new T.Mesh(
      cached(tex, 'nostril_v2', () => new T.SphereGeometry(0.0028, 10, 8)),
      shadowCreaseMat,
    );
    nostril.scale.set(1.25, 0.42, 0.85);
    nostril.position.set(s * 0.0068, -0.0315, m.mouthZ + 0.0095);
    head.add(nostril);

    // Orbital Eye Socket Group
    const socket = new T.Group();
    socket.position.set(s * m.eyeX, m.eyeY, m.eyeZ);
    socket.rotation.y = s * 0.055;
    head.add(socket);

    const eyeGroup = new T.Group();
    socket.add(eyeGroup);

    const eyeball = new T.Mesh(ballGeo, scleraMat);
    const pupil = new T.Mesh(irisGeo, irisMat);
    const cornea = new T.Mesh(corneaGeo, corneaMat);
    eyeGroup.add(eyeball, pupil, cornea);

    // Articulated curved eyelids + natural lash line (calm awake human gaze: upper lid gently touches top of iris)
    const upperLid = new T.Mesh(upperLidGeo, lidSkinMat);
    upperLid.rotation.x = -0.43;
    const lash = new T.Mesh(lashGeo, lashMat);
    upperLid.add(lash);

    const lowerLid = new T.Mesh(lowerLidGeo, lidSkinMat);
    lowerLid.rotation.x = 0.34;
    socket.add(upperLid, lowerLid);

    // Sculpted layered human eyebrow following real supraorbital curve
    const browThickness = role === 'pukhlya' ? 0.0042 : role === 'mila' ? 0.0022 : 0.0033;
    const browArch = role === 'mila' ? 0.0048 : role === 'pukhlya' ? 0.0024 : 0.0030;
    const browGeo = taper(
      [
        [-0.017 * s, -0.0018, 0.002, browThickness * 0.72],
        [-0.008 * s, 0.0015, 0.0035, browThickness * 1.05],
        [0.005 * s, browArch, 0.0012, browThickness * 0.92],
        [0.0185 * s, -0.0018, -0.0065, browThickness * 0.25],
      ],
      16,
      7,
    ).rotateZ(-Math.PI / 2);
    const brow = new T.Mesh(browGeo, hair);
    brow.position.set(s * (m.eyeX + 0.0015), m.browY, m.eyeZ + 0.0155);
    brow.rotation.order = 'YXZ';
    brow.rotation.y = s * 0.28;
    brow.rotation.z = Math.PI / 2;
    head.add(brow);

    return { eyeGroup, pupil, upperLid, lowerLid, brow, lid: upperLid };
  }

  // Articulated Jaw Group pivoted around the realistic jaw hinge (TMJ)
  const jaw = new T.Group();
  jaw.position.set(0, m.jawPivotY, m.jawPivotZ);
  head.add(jaw);

  const mw = m.mouthHalfW;
  const lipFull = role === 'mila' ? 0.0042 : role === 'pukhlya' ? 0.0036 : 0.0039;
  const localMouthY = m.mouthY - m.jawPivotY;
  const localMouthZ = m.mouthZ - m.jawPivotZ;

  // Inner mouth line shadow (in jawPivot)
  const seam = new T.Mesh(
    taper(
      [
        [-mw, localMouthY + 0.0012, localMouthZ - 0.0065, 0.0005],
        [-mw * 0.45, localMouthY - 0.0004, localMouthZ - 0.0008, 0.0014],
        [0, localMouthY - 0.0009, localMouthZ + 0.001, 0.0018],
        [mw * 0.45, localMouthY - 0.0004, localMouthZ - 0.0008, 0.0014],
        [mw, localMouthY + 0.0012, localMouthZ - 0.0065, 0.0005],
      ],
      18,
      7,
    ),
    shadowCreaseMat,
  );

  // Soft sculpted lower lip (in jawPivot)
  const lower = new T.Mesh(
    taper(
      [
        [-mw * 0.94, localMouthY + 0.0008, localMouthZ - 0.006, 0.0006],
        [-mw * 0.44, localMouthY - 0.0036, localMouthZ + 0.0008, lipFull * 0.92],
        [0, localMouthY - 0.0046, localMouthZ + 0.0026, lipFull * 1.12],
        [mw * 0.44, localMouthY - 0.0036, localMouthZ + 0.0008, lipFull * 0.92],
        [mw * 0.94, localMouthY + 0.0008, localMouthZ - 0.006, 0.0006],
      ],
      20,
      9,
    ),
    lip,
  );
  jaw.add(lower, seam);

  // Upper lip with Cupid's bow M-arch & subtle central tubercle (attached to maxilla / head)
  const upper = new T.Mesh(
    taper(
      [
        [-mw, m.mouthY + 0.0014, m.mouthZ - 0.006, 0.0005],
        [-mw * 0.48, m.mouthY + 0.0028, m.mouthZ + 0.0005, lipFull * 0.80],
        [-mw * 0.22, m.mouthY + 0.0036, m.mouthZ + 0.0022, lipFull * 0.90],
        [0, m.mouthY + 0.0024, m.mouthZ + 0.0029, lipFull * 0.85],
        [mw * 0.22, m.mouthY + 0.0036, m.mouthZ + 0.0022, lipFull * 0.90],
        [mw * 0.48, m.mouthY + 0.0028, m.mouthZ + 0.0005, lipFull * 0.80],
        [mw, m.mouthY + 0.0014, m.mouthZ - 0.006, 0.0005],
      ],
      22,
      9,
    ),
    lip,
  );
  head.add(upper);

  // Subtle natural smile morph target: lifts mouth corners organically without exaggerating into a grin
  for (const mesh of [upper, lower, seam]) {
    const pos = mesh.geometry.attributes.position;
    const smile = pos.clone();
    for (let i = 0; i < smile.count; i++) {
      const gx = pos.getX(i);
      const u = gx / mw;
      smile.setY(i, pos.getY(i) + 0.0046 * u * u);
      smile.setZ(i, pos.getZ(i) - 0.0018 * u * u);
    }
    mesh.geometry.morphAttributes.position = [smile];
    mesh.updateMorphTargets();
  }

  return { left: buildSide(-1), right: buildSide(1), jaw, upper, lower, seam };
}

export interface ArticulatedHandRig {
  handPivot: T.Group;
  fingers: T.Group[];
  distalFingers: T.Group[];
  thumbPivot: T.Group;
  thumbDistal: T.Group;
  fingersGroup: T.Group;
}

/**
 * Builds an anatomically accurate metric 5-finger articulated human hand:
 * tapered palm with thenar/hypothenar muscle pads, naturally opposed 2-joint thumb,
 * and 4 individually scaled 2-joint fingers (index/middle/ring/pinky) with natural resting cascade.
 */
export function createHumanHand(
  side: -1 | 1,
  mat: T.Material,
  nailMat: T.Material | null,
  scale = 1.0,
): ArticulatedHandRig {
  const handPivot = new T.Group();
  const s = scale;

  // Sculpted anatomical palm (wrist oval -> wide metacarpal knuckle arch)
  const palmGeo = sculptOrganicTube(
    [
      { y: 0.002 * s, rx: 0.0115 * s, rz: 0.025 * s },
      { y: -0.022 * s, rx: 0.0135 * s, rz: 0.032 * s, oz: 0.002 * s },
      { y: -0.056 * s, rx: 0.0128 * s, rz: 0.0385 * s, oz: 0.001 * s },
      { y: -0.084 * s, rx: 0.0108 * s, rz: 0.039 * s, oz: 0.0 },
    ],
    18,
    true,
    true,
  );
  const palm = new T.Mesh(palmGeo, mat);
  palm.castShadow = true;
  palm.receiveShadow = true;
  handPivot.add(palm);

  // Thenar eminence (thumb muscle pad on inner/front palm) & hypothenar heel pad
  const thenar = new T.Mesh(new T.SphereGeometry(0.017 * s, 12, 10), mat);
  thenar.scale.set(0.75, 1.35, 0.92);
  thenar.position.set(-side * 0.0075 * s, -0.032 * s, 0.022 * s);
  const hypothenar = new T.Mesh(new T.SphereGeometry(0.013 * s, 10, 8), mat);
  hypothenar.scale.set(0.68, 1.45, 0.72);
  hypothenar.position.set(-side * 0.005 * s, -0.036 * s, -0.024 * s);
  handPivot.add(thenar, hypothenar);

  // Articulated 2-joint Opposable Thumb tucked seamlessly into thenar palm muscle
  const thumbPivot = new T.Group();
  thumbPivot.position.set(-side * 0.005 * s, -0.032 * s, 0.029 * s);
  thumbPivot.rotation.order = 'YXZ';
  thumbPivot.rotation.set(0.38, side * 0.32, side * 0.24);

  const thumbProx = new T.Mesh(new T.CapsuleGeometry(0.0082 * s, 0.024 * s, 6, 10), mat);
  thumbProx.position.y = -0.015 * s;
  thumbProx.castShadow = true;
  thumbPivot.add(thumbProx);

  const thumbDistal = new T.Group();
  thumbDistal.position.set(0, -0.031 * s, 0);
  thumbDistal.rotation.x = 0.22;
  const thumbDistMesh = new T.Mesh(new T.CapsuleGeometry(0.0068 * s, 0.018 * s, 6, 10), mat);
  thumbDistMesh.position.y = -0.011 * s;
  thumbDistMesh.castShadow = true;
  thumbDistal.add(thumbDistMesh);
  if (nailMat) {
    const tNail = new T.Mesh(new T.BoxGeometry(0.009 * s, 0.009 * s, 0.0025 * s), nailMat);
    tNail.position.set(side * 0.004 * s, -0.017 * s, 0.003 * s);
    thumbDistal.add(tNail);
  }
  thumbPivot.add(thumbDistal);
  handPivot.add(thumbPivot);

  // 4 Individually Proportioned Fingers (Index, Middle, Ring, Pinky)
  const fingerSpecs = [
    { z: 0.0285, y: -0.083, proxLen: 0.036, distLen: 0.030, r: 0.0072, splay: 0.055 }, // Index
    { z: 0.0095, y: -0.086, proxLen: 0.041, distLen: 0.034, r: 0.0074, splay: 0.012 }, // Middle
    { z: -0.0095, y: -0.084, proxLen: 0.037, distLen: 0.031, r: 0.0070, splay: -0.025 }, // Ring
    { z: -0.0275, y: -0.078, proxLen: 0.028, distLen: 0.024, r: 0.0060, splay: -0.075 }, // Pinky
  ];

  const fingersGroup = new T.Group();
  handPivot.add(fingersGroup);

  const fingers: T.Group[] = [];
  const distalFingers: T.Group[] = [];

  for (let i = 0; i < fingerSpecs.length; i++) {
    const sp = fingerSpecs[i];
    const knuckle = new T.Mesh(new T.SphereGeometry(sp.r * 1.15 * s, 8, 8), mat);
    knuckle.position.set(-side * 0.002 * s, sp.y * s, sp.z * s);
    fingersGroup.add(knuckle);

    const fRoot = new T.Group();
    fRoot.position.set(-side * 0.002 * s, sp.y * s, sp.z * s);
    fRoot.rotation.order = 'YXZ';
    // Orient finger local +X curl axis inward toward palm (+X curls finger into grip for both left & right)
    fRoot.rotation.y = side * (Math.PI / 2);
    fRoot.rotation.z = side * sp.splay;

    const proxMesh = new T.Mesh(
      new T.CapsuleGeometry(sp.r * s, sp.proxLen * s, 6, 10),
      mat,
    );
    proxMesh.position.y = -(sp.proxLen * 0.5 + sp.r * 0.35) * s;
    proxMesh.castShadow = true;
    fRoot.add(proxMesh);

    const pipJoint = new T.Mesh(new T.SphereGeometry(sp.r * 0.96 * s, 7, 7), mat);
    pipJoint.position.y = -(sp.proxLen + sp.r * 0.55) * s;
    fRoot.add(pipJoint);

    const distalGroup = new T.Group();
    distalGroup.position.y = -(sp.proxLen + sp.r * 0.55) * s;

    const distMesh = new T.Mesh(
      new T.CapsuleGeometry(sp.r * 0.84 * s, sp.distLen * s, 6, 10),
      mat,
    );
    distMesh.position.y = -(sp.distLen * 0.5 + sp.r * 0.25) * s;
    distMesh.castShadow = true;
    distalGroup.add(distMesh);

    if (nailMat) {
      const fNail = new T.Mesh(
        new T.BoxGeometry(sp.r * 1.3 * s, 0.0085 * s, 0.002 * s),
        nailMat,
      );
      fNail.position.set(0, -(sp.distLen + sp.r * 0.1) * s, -sp.r * 0.72 * s);
      distalGroup.add(fNail);
    }

    fRoot.add(distalGroup);
    fingersGroup.add(fRoot);
    fingers.push(fRoot);
    distalFingers.push(distalGroup);
  }

  return { handPivot, fingers, distalFingers, thumbPivot, thumbDistal, fingersGroup };
}

/**
 * Adds micro-weave roughness grain and soft rim grazing sheen to cloth & leather materials.
 */
export function clothFinish(tex: ProceduralTextureSet, ...materials: T.MeshStandardMaterial[]): void {
  for (const mat of materials) {
    const grain = mat.map === tex.denimColor ? 'denim' : mat.map === tex.leatherColor ? 'leather' : 'wool';
    mat.roughnessMap = cached(tex, grain + 'grain', () => {
      const bytes = new Uint8Array(128 * 128 * 4);
      for (let i = 0; i < bytes.length; i += 4) {
        const x = (i / 4) % 128;
        const y = i >> 9;
        const thread =
          grain === 'denim'
            ? Math.cos(((x + y) * Math.PI) / 2)
            : grain === 'wool'
              ? Math.sin(x * 2) * Math.cos(y)
              : Math.sin(x * 0.4 + y * 0.15);
        bytes[i + 1] = 226 + 13 * thread + 14 * Math.sin(i * 5.711);
        bytes[i + 3] = 255;
      }
      const t = new T.DataTexture(bytes, 128, 128);
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(3, 3);
      t.generateMipmaps = true;
      t.minFilter = T.LinearMipmapLinearFilter;
      t.needsUpdate = true;
      return t;
    });
    mat.customProgramCacheKey = () => `cloth_rim_${grain}`;
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `outgoingLight += vec3(0.062,0.050,0.036)*pow(1.0-clamp(dot(normalize(vViewPosition),normalize(vNormal)),0.0,1.0),3.2);\n#include <opaque_fragment>`,
      );
    };
  }
}

/**
 * Curved artisan porcelain mask fitted precisely over Mila's metric adult face:
 * thin glazed convex shell with cleanly cut almond eye openings showing her real eyes beneath,
 * subtle painted brow arches, warm ceramic rose blush, refined crimson smile & kintsugi gold crack.
 */
export function porcelain(material: T.Material, brass: T.Material): { group: T.Group; smile: T.Mesh } {
  const group = new T.Group();
  const dark = new T.MeshStandardMaterial({ color: 0x4c2f2c, roughness: 0.42 });
  const rose = new T.MeshPhysicalMaterial({ color: 0xd68482, roughness: 0.35, clearcoat: 0.5 });
  const red = new T.MeshPhysicalMaterial({ color: 0x9b3140, roughness: 0.25, clearcoat: 0.72 });

  const m = getHeadMetrics('mila');

  // Convex depth closely hugging Mila's sculpted facial plane with clean clearance over nose & cheekbones
  const depth = (x: number, y: number) => {
    const base =
      0.041 +
      0.050 * Math.sqrt(Math.max(0, 1 - (x / 0.078) ** 2 - ((y + 0.008) / 0.106) ** 2));
    const noseBridge =
      0.0145 * Math.exp(-((x / 0.0105) ** 2 + ((y + 0.015) / 0.022) ** 2));
    const chinContour =
      0.003 * Math.exp(-((x / 0.022) ** 2 + ((y + 0.088) / 0.016) ** 2));
    return base + noseBridge + chinContour;
  };

  const outline = new T.Shape();
  outline.moveTo(0, 0.068);
  outline.bezierCurveTo(0.046, 0.067, 0.072, 0.040, 0.069, -0.006);
  outline.bezierCurveTo(0.065, -0.054, 0.036, -0.104, 0, -0.107);
  outline.bezierCurveTo(-0.036, -0.104, -0.065, -0.054, -0.069, -0.006);
  outline.bezierCurveTo(-0.072, 0.040, -0.046, 0.067, 0, 0.068);

  function edge(path: T.Path, r: number, mat: T.Material) {
    const points = path
      .getSpacedPoints(56)
      .slice(0, -1)
      .map((pt) => new T.Vector3(pt.x, pt.y, depth(pt.x, pt.y) + 0.0005));
    group.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points, true), 64, r, 6, true), mat));
  }
  edge(outline, 0.0014, brass);

  for (const sign of [-1, 1] as const) {
    const ex = sign * m.eyeX;
    const ey = m.eyeY;
    const hole = new T.Path();
    hole.absellipse(ex, ey, 0.0155, 0.0092, 0, Math.PI * 2, false, sign * 0.05);
    outline.holes.push(hole);
    edge(hole, 0.0009, dark);

    const brow = new T.Mesh(
      taper(
        [
          [sign * 0.013, 0.025, depth(0.013, 0.025) + 0.0007, 0.0007],
          [ex, 0.031, depth(ex, 0.031) + 0.001, 0.0016],
          [sign * 0.048, 0.023, depth(0.048, 0.023) + 0.0007, 0.0004],
        ],
        14,
        6,
      ),
      dark,
    );
    const cheek = new T.Mesh(new T.SphereGeometry(0.011, 16, 12), rose);
    cheek.scale.set(1.25, 0.72, 0.08);
    cheek.position.set(sign * 0.042, -0.020, depth(0.042, -0.020) + 0.0004);
    cheek.rotation.y = sign * 0.48;
    group.add(cheek, brow);
  }

  const flat = new T.ShapeGeometry(outline, 16);
  const coords = flat.attributes.position;
  const idx = flat.index!;
  const vertices: number[] = [];

  function split(
    ax: number,
    ay: number,
    bx: number,
    by: number,
    cx: number,
    cy: number,
    n: number,
  ) {
    if (!n) {
      vertices.push(ax, ay, depth(ax, ay), bx, by, depth(bx, by), cx, cy, depth(cx, cy));
      return;
    }
    const x = (ax + bx) / 2;
    const y = (ay + by) / 2;
    const u = (bx + cx) / 2;
    const v = (by + cy) / 2;
    const w = (cx + ax) / 2;
    const h = (cy + ay) / 2;
    split(ax, ay, x, y, w, h, n - 1);
    split(bx, by, u, v, x, y, n - 1);
    split(cx, cy, w, h, u, v, n - 1);
    split(x, y, u, v, w, h, n - 1);
  }
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i);
    const b = idx.getX(i + 1);
    const c = idx.getX(i + 2);
    split(coords.getX(a), coords.getY(a), coords.getX(b), coords.getY(b), coords.getX(c), coords.getY(c), 3);
  }
  flat.dispose();

  const shell = new T.BufferGeometry();
  const posAttr = new T.Float32BufferAttribute(vertices, 3);
  const uv: number[] = [];
  const normals: number[] = [];
  const normal = new T.Vector3();
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    uv.push(0.5 + x * 6.5, 0.5 + y * 5.2);
    normal
      .set(depth(x - 0.0008, y) - depth(x + 0.0008, y), depth(x, y - 0.0008) - depth(x, y + 0.0008), 0.0016)
      .normalize();
    normals.push(normal.x, normal.y, normal.z);
  }
  shell.setAttribute('position', posAttr);
  shell.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  shell.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));

  const plate = new T.Mesh(shell, material);
  plate.castShadow = true;
  group.add(plate);

  const smile = new T.Mesh(
    taper(
      [
        [-0.022, -0.050, depth(0.022, -0.050) + 0.0007, 0.0007],
        [0, -0.057, depth(0, -0.057) + 0.0014, 0.0022],
        [0.022, -0.050, depth(0.022, -0.050) + 0.0007, 0.0007],
      ],
      16,
      7,
    ),
    red,
  );
  const inlay = new T.Mesh(
    taper(
      [
        [0.054, 0.036, depth(0.054, 0.036) + 0.0008, 0.0006],
        [0.048, 0.021, depth(0.048, 0.021) + 0.0011, 0.0011],
        [0.053, 0.003, depth(0.053, 0.003) + 0.0010, 0.0009],
        [0.049, -0.015, depth(0.049, -0.015) + 0.0008, 0.0005],
      ],
      16,
      6,
    ),
    brass,
  );
  group.add(smile, inlay);
  return { group, smile };
}
