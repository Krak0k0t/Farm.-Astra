import * as T from 'three';
import { taper } from './humanoid';

export type FoxBehaviorState = 'trot' | 'stalk' | 'survey' | 'sit' | 'curious' | 'flee';

export interface FoxPose {
  bodyDropY: number;
  bodyPitchX: number;
  bodyRollZ: number;
  spineFlexX: number;
  spineYawY: number;
  neckPitchX: number;
  neckYawY: number;
  headPitchX: number;
  headYawY: number;
  headRollZ: number;
  earPitchL: number;
  earPitchR: number;
  earSwivelL: number;
  earSwivelR: number;
  blink: number;
  breathScale: number;
  frontShoulderL: number;
  frontElbowL: number;
  frontWristL: number;
  frontShoulderR: number;
  frontElbowR: number;
  frontWristR: number;
  hindHipL: number;
  hindStifleL: number;
  hindHockL: number;
  hindHipR: number;
  hindStifleR: number;
  hindHockR: number;
  tailPitch0: number;
  tailYaw0: number;
  tailPitch1: number;
  tailYaw1: number;
  tailYaw2: number;
  tailYaw3: number;
}

export interface FoxAgentState {
  x: number;
  z: number;
  yaw: number;
  speed: number;
  homeX: number;
  homeZ: number;
  roamRadius: number;
  targetX: number;
  targetZ: number;
  state: FoxBehaviorState;
  stateTimer: number;
  stridePhase: number;
  curiosity: number;
  alertness: number;
  seed: number;
}

export interface FoxLegRig {
  upperPivot: T.Group;
  midPivot: T.Group;
  lowerPivot: T.Group;
}

export interface FoxRig {
  group: T.Group;
  bodyPivot: T.Group;
  pelvisGroup: T.Group;
  spinePivot: T.Group;
  chestGroup: T.Group;
  neckPivot: T.Group;
  headPivot: T.Group;
  jawPivot: T.Group;
  leftEarPivot: T.Group;
  rightEarPivot: T.Group;
  leftLid: T.Mesh;
  rightLid: T.Mesh;
  frontLeft: FoxLegRig;
  frontRight: FoxLegRig;
  hindLeft: FoxLegRig;
  hindRight: FoxLegRig;
  tailPivots: [T.Group, T.Group, T.Group, T.Group];
  furMaterials: T.MeshPhysicalMaterial[];
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function wrapAngle(a: number): number {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

function seededRand(seed: number): number {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Generates high-detail directional brushed fur albedo + normal maps for Vulpes vulpes.
 */
function createFoxFurTextures(): { furMap: T.CanvasTexture; furNormal: T.CanvasTexture; eyeMap: T.CanvasTexture } {
  if (typeof OffscreenCanvas !== 'function' && typeof document === 'undefined') {
    const stub = () => new T.DataTexture(new Uint8Array([212, 203, 192, 255]), 1, 1) as unknown as T.CanvasTexture;
    return { furMap: stub(), furNormal: stub(), eyeMap: stub() };
  }
  const makeCanvas = (size: number) => {
    const c =
      typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(size, size) : document.createElement('canvas');
    c.width = c.height = size;
    return [c, c.getContext('2d')!] as const;
  };

  // Directional soft guard-hair streaks
  const [fCan, fCtx] = makeCanvas(256);
  const [hCan, hCtx] = makeCanvas(256);
  fCtx.fillStyle = '#d4cbc0';
  fCtx.fillRect(0, 0, 256, 256);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, 256, 256);

  let s = 918273;
  const rnd = () => (((s = (Math.imul(s, 1664525) + 1013904223) >>> 0)) / 4294967296);
  for (let i = 0; i < 3600; i++) {
    const x = rnd() * 256;
    const y = rnd() * 256;
    const len = 8 + rnd() * 18;
    const tilt = (rnd() - 0.5) * 3.5;
    const tone = Math.floor(175 + rnd() * 75);
    fCtx.strokeStyle =
      i % 7 === 0
        ? `rgba(${Math.max(110, tone - 65)},${Math.max(95, tone - 75)},${Math.max(85, tone - 80)},0.45)`
        : `rgba(${tone},${Math.floor(tone * 0.96)},${Math.floor(tone * 0.92)},0.42)`;
    fCtx.lineWidth = 0.8 + rnd() * 1.1;
    fCtx.beginPath();
    fCtx.moveTo(x, y);
    fCtx.lineTo(x + tilt, y + len);
    fCtx.stroke();

    const hv = Math.floor(95 + rnd() * 130);
    hCtx.strokeStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.lineWidth = 1.2;
    hCtx.beginPath();
    hCtx.moveTo(x, y);
    hCtx.lineTo(x + tilt, y + len);
    hCtx.stroke();
  }

  // Convert height canvas into tangent-space normal map
  const srcData = hCtx.getImageData(0, 0, 256, 256).data;
  const [nCan, nCtx] = makeCanvas(256);
  const outImg = nCtx.createImageData(256, 256);
  const dst = outImg.data;
  for (let y = 0; y < 256; y++) {
    const yU = ((y === 0 ? 255 : y - 1) * 256) << 2;
    const yC = (y * 256) << 2;
    const yD = ((y === 255 ? 0 : y + 1) * 256) << 2;
    for (let x = 0; x < 256; x++) {
      const xL = (x === 0 ? 255 : x - 1) << 2;
      const xC = x << 2;
      const xR = (x === 255 ? 0 : x + 1) << 2;
      const dx = (srcData[yC + xL] - srcData[yC + xR]) * (2.2 / 255);
      const dy = (srcData[yU + xC] - srcData[yD + xC]) * (2.2 / 255);
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const idx = yC + xC;
      dst[idx] = ((dx * inv) * 0.5 + 0.5) * 255;
      dst[idx + 1] = ((dy * inv) * 0.5 + 0.5) * 255;
      dst[idx + 2] = (inv * 0.5 + 0.5) * 255;
      dst[idx + 3] = 255;
    }
  }
  nCtx.putImageData(outImg, 0, 0);

  // Golden-amber vulpine eye with vertical elliptical slit pupil
  const [eCan, eCtx] = makeCanvas(128);
  const eg = eCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  eg.addColorStop(0, '#c77f1d');
  eg.addColorStop(0.55, '#d98f24');
  eg.addColorStop(0.84, '#8c4410');
  eg.addColorStop(0.95, '#2b160c');
  eg.addColorStop(1, '#120a07');
  eCtx.fillStyle = eg;
  eCtx.fillRect(0, 0, 128, 128);
  // Subtle iris fibers
  eCtx.save();
  eCtx.translate(64, 64);
  for (let i = 0; i < 64; i++) {
    eCtx.rotate((Math.PI * 2) / 64);
    eCtx.fillStyle = i % 2 ? 'rgba(255,214,118,0.22)' : 'rgba(65,28,8,0.22)';
    eCtx.fillRect(14, -0.7, 36, 1.4);
  }
  // Vertical elliptical fox pupil
  eCtx.fillStyle = '#090707';
  eCtx.beginPath();
  eCtx.ellipse(0, 0, 10, 30, 0, 0, Math.PI * 2);
  eCtx.fill();
  eCtx.restore();

  const furMap = new T.CanvasTexture(fCan as unknown as HTMLCanvasElement);
  furMap.colorSpace = T.SRGBColorSpace;
  furMap.wrapS = furMap.wrapT = T.RepeatWrapping;
  furMap.repeat.set(3, 3);

  const furNormal = new T.CanvasTexture(nCan as unknown as HTMLCanvasElement);
  furNormal.wrapS = furNormal.wrapT = T.RepeatWrapping;
  furNormal.repeat.set(3, 3);

  const eyeMap = new T.CanvasTexture(eCan as unknown as HTMLCanvasElement);
  eyeMap.colorSpace = T.SRGBColorSpace;

  return { furMap, furNormal, eyeMap };
}

function attachFurRimShader(mat: T.MeshPhysicalMaterial, rimHex: number): void {
  const c = new T.Color(rimHex);
  mat.customProgramCacheKey = () => `fox_fur_rim_${rimHex.toString(16)}`;
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      // Soft backlit vulpine guard-hair rim fuzz
      float furNdv = clamp(dot(normalize(vViewPosition), normalize(normal)), 0.0, 1.0);
      float furHalo = pow(1.0 - furNdv, 2.8) * 0.24;
      outgoingLight += vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)}) * furHalo;
      #include <opaque_fragment>
      `,
    );
  };
}

/**
 * Builds an organic lofted mesh along Z (for canine torso, haunches, tail brush, neck)
 * with anatomical vertex-color coat markings (russet dorsal ridge, golden flanks, cream underbelly).
 */
function sculptCanineSegmentAlongZ(
  rings: ReadonlyArray<{
    z: number;
    rx: number;
    ry: number;
    oy: number;
    /** 0 = pure russet coat, 1 = pure snow-cream belly/tip */
    bellyWhite?: number;
    dorsalDark?: number;
    ruffFlare?: number;
  }>,
  radialSegs = 24,
  capBack = true,
  capFront = true,
): T.BufferGeometry {
  const cols = radialSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const russet = new T.Color(0xc45621);
  const goldenFlank = new T.Color(0xd97a38);
  const dorsalAuburn = new T.Color(0x8c3413);
  const creamBelly = new T.Color(0xf2e7d8);
  const tmp = new T.Color();

  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r];
    const v = rings.length > 1 ? r / (rings.length - 1) : 0;
    const bellyW = ring.bellyWhite ?? 0.55;
    const dorsalD = ring.dorsalDark ?? 0.38;
    const ruff = ring.ruffFlare ?? 0;

    for (let s = 0; s <= radialSegs; s++) {
      const u = s / radialSegs;
      const a = u * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a); // +1 top (back), -1 bottom (belly)
      const furRipple = 1 + (ruff * 0.08 + 0.015) * Math.sin(a * 9 + v * 5.0);
      const x = ca * ring.rx * furRipple;
      const y = ring.oy + sa * ring.ry * furRipple;
      positions.push(x, y, ring.z);
      uvs.push(u, v);

      // Coat color transition: dorsal dark stripe -> russet -> golden flank -> soft cream underside
      const topMask = T.MathUtils.smoothstep(sa, 0.35, 0.98) * dorsalD;
      const flankMask = Math.exp(-(((sa + 0.05) / 0.45) ** 2)) * 0.45;
      const bellyMask = T.MathUtils.smoothstep(-sa, 0.25, 0.88) * bellyW;
      tmp.copy(russet).lerp(goldenFlank, flankMask).lerp(dorsalAuburn, topMask).lerp(creamBelly, bellyMask);
      colors.push(tmp.r, tmp.g, tmp.b);
    }
  }

  for (let r = 0; r < rings.length - 1; r++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = r * cols + s;
      const b = a + 1;
      const c = (r + 1) * cols + s;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  if (capBack) {
    const first = rings[0];
    const center = positions.length / 3;
    positions.push(0, first.oy, first.z);
    uvs.push(0.5, 0);
    colors.push(russet.r, russet.g, russet.b);
    for (let s = 0; s < radialSegs; s++) {
      indices.push(center, s + 1, s);
    }
  }
  if (capFront) {
    const last = rings[rings.length - 1];
    const base = (rings.length - 1) * cols;
    const center = positions.length / 3;
    positions.push(0, last.oy, last.z);
    uvs.push(0.5, 1);
    colors.push(creamBelly.r, creamBelly.g, creamBelly.b);
    for (let s = 0; s < radialSegs; s++) {
      indices.push(center, base + s, base + s + 1);
    }
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts a smooth anatomically realistic Red Fox head:
 * broad domed cranium, fluffy white cheek ruffs, slender tapered muzzle,
 * recessed eye orbits, dark tear-markings along snout sides, creamy chin & upper lip border.
 */
function sculptFoxHeadGeo(): T.BufferGeometry {
  const geo = new T.SphereGeometry(1, 56, 42);
  const p = geo.attributes.position;
  const colors = new Float32Array(p.count * 3);

  const russet = new T.Color(0xc85923);
  const crownDark = new T.Color(0x9a3a14);
  const cheekCream = new T.Color(0xf5ece0);
  const darkMark = new T.Color(0x281c17);
  const tmp = new T.Color();

  for (let i = 0; i < p.count; i++) {
    const nx = p.getX(i);
    const ny = p.getY(i);
    const nz = p.getZ(i);

    const front = Math.max(0, nz);
    const snoutT = T.MathUtils.smoothstep(nz, 0.22, 0.98);
    const muzzlePinch = T.MathUtils.smoothstep(nz, 0.18, 0.95);

    // Broad triangular fox cheek ruffs on sides, slender long tapering snout forward
    const cheekRuff =
      Math.exp(-(((Math.abs(nx) - 0.76) / 0.34) ** 2 + ((ny + 0.16) / 0.42) ** 2 + ((nz - 0.02) / 0.46) ** 2)) * 0.026;
    const x = nx * (0.064 * (1 - muzzlePinch * 0.72) + cheekRuff);
    const y =
      ny * 0.056 * (1 - snoutT * 0.58) -
      snoutT * 0.022 + // crisp vulpine stop descending from forehead onto sleek muzzle bridge
      Math.exp(-(((Math.abs(nx) - 0.35) / 0.22) ** 2 + ((ny - 0.38) / 0.22) ** 2)) * front * 0.005;
    const z = nz >= 0 ? nz * 0.164 : nz * 0.072;

    // Subtle orbital hollow around fox eyes
    const ax = Math.abs(x);
    const socket = Math.exp(-(((ax - 0.027) / 0.015) ** 2 + ((y - 0.010) / 0.012) ** 2)) * front * 0.005;

    p.setXYZ(i, x, y, z - socket);

    // Anatomical fox facial mask: russet forehead/bridge, snowy cheek ruffs & lower muzzle, dark tear-stripes!
    const whiteMask =
      T.MathUtils.smoothstep(-ny, 0.08, 0.58) * (0.78 + 0.22 * front) +
      cheekRuff * 38.0 * T.MathUtils.smoothstep(-ny, -0.15, 0.35);
    const crownMask = T.MathUtils.smoothstep(ny, 0.35, 0.92) * 0.48;
    // Signature dark vulpine tear-marks running from inner eye corners down sides of snout
    const tearStripe =
      Math.exp(-(((ax - 0.019) / 0.009) ** 2 + ((z - 0.085) / 0.032) ** 2 + ((y + 0.004) / 0.011) ** 2)) * 0.72;
    // Dark lip edge along muzzle bottom
    const lipLine =
      Math.exp(-(((y + 0.022) / 0.005) ** 2)) * T.MathUtils.smoothstep(z, 0.065, 0.135) * 0.52;

    tmp
      .copy(russet)
      .lerp(crownDark, clamp(crownMask, 0, 1))
      .lerp(cheekCream, clamp(whiteMask, 0, 1))
      .lerp(darkMark, clamp(tearStripe + lipLine, 0, 0.85));

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a sculpted concave triangular fox ear with dark velvety back, auburn edge, and cream inner fur tufts.
 */
function buildFoxEar(
  side: -1 | 1,
  outerMat: T.Material,
  darkBackMat: T.Material,
  creamMat: T.Material,
): T.Group {
  const ear = new T.Group();

  // Concave outer pinna shell (sculpted triangular cup)
  const earShape = new T.Shape();
  earShape.moveTo(-0.024, 0);
  earShape.quadraticCurveTo(-0.029, 0.048, -0.004, 0.094);
  earShape.quadraticCurveTo(0.0, 0.100, 0.004, 0.094);
  earShape.quadraticCurveTo(0.029, 0.048, 0.024, 0);
  earShape.closePath();

  const outerGeo = new T.ExtrudeGeometry(earShape, {
    depth: 0.009,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 10,
  });
  const op = outerGeo.attributes.position;
  for (let i = 0; i < op.count; i++) {
    const gx = op.getX(i);
    const gy = op.getY(i);
    const gz = op.getZ(i);
    // Curve into an authentic concave listening cup
    const cup = (gx * gx) * 16.0;
    op.setZ(i, gz - cup - gy * 0.06);
  }
  outerGeo.computeVertexNormals();

  // Dark velvety ear back (signature red fox black-backed ears!)
  const backMesh = new T.Mesh(outerGeo, darkBackMat);
  backMesh.position.z = -0.005;
  backMesh.castShadow = true;

  // Warm auburn rim base
  const rimBase = new T.Mesh(new T.ConeGeometry(0.026, 0.042, 10), outerMat);
  rimBase.scale.set(1.0, 1.0, 0.55);
  rimBase.position.set(0, 0.015, -0.002);

  // Soft cream inner ear fur tufts
  const tuft1 = new T.Mesh(
    taper(
      [
        [side * -0.008, 0.005, 0.005, 0.006],
        [side * 0.002, 0.032, 0.007, 0.008],
        [side * 0.006, 0.062, 0.004, 0.002],
      ],
      10,
      6,
    ),
    creamMat,
  );
  const tuft2 = new T.Mesh(
    taper(
      [
        [side * 0.006, 0.004, 0.005, 0.005],
        [side * -0.003, 0.028, 0.006, 0.006],
        [side * -0.006, 0.052, 0.003, 0.0015],
      ],
      10,
      6,
    ),
    creamMat,
  );

  ear.add(backMesh, rimBase, tuft1, tuft2);
  return ear;
}

let cachedFoxTextures: { furMap: T.CanvasTexture; furNormal: T.CanvasTexture; eyeMap: T.CanvasTexture } | null = null;
function getFoxTextures() {
  if (!cachedFoxTextures) cachedFoxTextures = createFoxFurTextures();
  return cachedFoxTextures;
}

/**
 * Builds a high-craft cinematic procedural Red Fox (*Vulpes vulpes*) with full
 * digitigrade skeleton, blinking amber eyes, swiveling ears, whiskers, and 4-segment fluffy brush tail.
 */
export function createCinematicFoxModel(winter = false): FoxRig {
  const { furMap, furNormal, eyeMap } = getFoxTextures();

  const coatMat = new T.MeshPhysicalMaterial({
    color: winter ? 0xf5e5d8 : 0xffffff,
    map: furMap,
    normalMap: furNormal,
    normalScale: new T.Vector2(1.05, 1.05),
    roughness: 0.88,
    sheen: 0.92,
    sheenRoughness: 0.56,
    sheenColor: new T.Color(winter ? 0xffeede : 0xffbe88),
    vertexColors: true,
  });
  attachFurRimShader(coatMat, winter ? 0xfff0dc : 0xffb36b);

  const russetSolidMat = new T.MeshPhysicalMaterial({
    color: winter ? 0xd26a32 : 0xc2541f,
    map: furMap,
    normalMap: furNormal,
    normalScale: new T.Vector2(0.95, 0.95),
    roughness: 0.88,
    sheen: 0.88,
    sheenRoughness: 0.56,
    sheenColor: new T.Color(0xffbd80),
  });
  attachFurRimShader(russetSolidMat, 0xffb068);

  const creamMat = new T.MeshPhysicalMaterial({
    color: 0xf4ebe0,
    map: furMap,
    normalMap: furNormal,
    normalScale: new T.Vector2(0.85, 0.85),
    roughness: 0.90,
    sheen: 0.92,
    sheenRoughness: 0.52,
    sheenColor: new T.Color(0xffffff),
  });
  attachFurRimShader(creamMat, 0xfff6ea);

  const darkStockingMat = new T.MeshPhysicalMaterial({
    color: 0x221b18,
    map: furMap,
    normalMap: furNormal,
    normalScale: new T.Vector2(0.75, 0.75),
    roughness: 0.84,
    sheen: 0.55,
    sheenColor: new T.Color(0x5c483d),
  });

  const noseMat = new T.MeshPhysicalMaterial({
    color: 0x151212,
    roughness: 0.24,
    clearcoat: 0.82,
    clearcoatRoughness: 0.18,
  });

  const eyeMat = new T.MeshPhysicalMaterial({
    map: eyeMap,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
  });

  const whiskerMat = new T.MeshStandardMaterial({ color: 0x2a221e, roughness: 0.65 });

  const group = new T.Group();
  const bodyPivot = new T.Group();
  group.add(bodyPivot);

  // 1. Pelvis & Haunches (centered at y = 0.35, z = -0.18)
  const pelvisGroup = new T.Group();
  pelvisGroup.position.set(0, 0.35, -0.18);
  bodyPivot.add(pelvisGroup);

  const haunchMesh = new T.Mesh(
    sculptCanineSegmentAlongZ(
      [
        { z: -0.125, rx: 0.042, ry: 0.045, oy: 0.012, bellyWhite: 0.25, dorsalDark: 0.45 },
        { z: -0.075, rx: 0.082, ry: 0.080, oy: 0.008, bellyWhite: 0.38, dorsalDark: 0.42 },
        { z: -0.015, rx: 0.086, ry: 0.084, oy: 0.002, bellyWhite: 0.48, dorsalDark: 0.38 },
        { z: 0.055, rx: 0.068, ry: 0.068, oy: 0.008, bellyWhite: 0.58, dorsalDark: 0.35 },
      ],
      24,
      true,
      false,
    ),
    coatMat,
  );
  haunchMesh.castShadow = true;
  haunchMesh.receiveShadow = true;
  pelvisGroup.add(haunchMesh);

  // 2. Digitigrade Hind Legs (Hip -> Stifle -> Hock -> Cushioned Paw flush at y = 0)
  const buildHindLeg = (side: -1 | 1): FoxLegRig => {
    const upperPivot = new T.Group();
    upperPivot.position.set(side * 0.062, -0.015, -0.015); // world y = 0.335

    const thighGeo = taper(
      [
        [0, 0.025, 0, 0.046],
        [side * 0.004, -0.042, 0.018, 0.039],
        [side * 0.002, -0.105, 0.038, 0.026],
        [0, -0.135, 0.048, 0.020],
      ],
      14,
      12,
    );
    const thigh = new T.Mesh(thighGeo, russetSolidMat);
    thigh.castShadow = true;
    upperPivot.add(thigh);

    const midPivot = new T.Group();
    midPivot.position.set(0, -0.135, 0.048); // world y = 0.200
    upperPivot.add(midPivot);

    // Sculpted angled tibia transitioning into signature dark stocking
    const upperShin = new T.Mesh(
      taper(
        [
          [0, 0.008, 0, 0.021],
          [0, -0.048, -0.024, 0.0165],
          [0, -0.072, -0.036, 0.0145],
        ],
        10,
        10,
      ),
      russetSolidMat,
    );
    upperShin.castShadow = true;
    const lowerShin = new T.Mesh(
      taper(
        [
          [0, -0.068, -0.034, 0.0145],
          [0, -0.118, -0.058, 0.0128],
        ],
        8,
        10,
      ),
      darkStockingMat,
    );
    lowerShin.castShadow = true;
    midPivot.add(upperShin, lowerShin);

    const lowerPivot = new T.Group();
    lowerPivot.position.set(0, -0.118, -0.058); // world y = 0.082
    midPivot.add(lowerPivot);

    const metatarsal = new T.Mesh(
      taper(
        [
          [0, 0.008, 0, 0.013],
          [0, -0.036, 0.004, 0.0112],
          [0, -0.068, 0.010, 0.0105],
        ],
        10,
        10,
      ),
      darkStockingMat,
    );
    metatarsal.castShadow = true;

    const paw = new T.Mesh(new T.SphereGeometry(0.0155, 12, 8), darkStockingMat);
    paw.scale.set(0.88, 0.56, 1.48);
    paw.position.set(0, -0.073, 0.019);
    paw.castShadow = true;
    lowerPivot.add(metatarsal, paw);

    pelvisGroup.add(upperPivot);
    return { upperPivot, midPivot, lowerPivot };
  };

  const hindLeft = buildHindLeg(-1);
  const hindRight = buildHindLeg(1);

  // 3. Multi-Segment Articulated Plumed Fox Brush Tail (Russet -> Dark Guard Ridge -> Snow-White Tip)
  const tail0 = new T.Group();
  tail0.position.set(0, 0.022, -0.115);
  pelvisGroup.add(tail0);
  const tailSeg0 = new T.Mesh(
    sculptCanineSegmentAlongZ(
      [
        { z: -0.125, rx: 0.048, ry: 0.050, oy: -0.004, bellyWhite: 0.18, dorsalDark: 0.52, ruffFlare: 0.5 },
        { z: -0.055, rx: 0.040, ry: 0.042, oy: 0.0, bellyWhite: 0.14, dorsalDark: 0.48, ruffFlare: 0.3 },
        { z: 0.015, rx: 0.025, ry: 0.026, oy: 0.0, bellyWhite: 0.10, dorsalDark: 0.40 },
      ],
      18,
      false,
      true,
    ),
    coatMat,
  );
  tailSeg0.castShadow = true;
  tail0.add(tailSeg0);

  const tail1 = new T.Group();
  tail1.position.set(0, -0.004, -0.120);
  tail0.add(tail1);
  const tailSeg1 = new T.Mesh(
    sculptCanineSegmentAlongZ(
      [
        { z: -0.130, rx: 0.058, ry: 0.060, oy: -0.003, bellyWhite: 0.25, dorsalDark: 0.55, ruffFlare: 0.8 },
        { z: -0.060, rx: 0.056, ry: 0.058, oy: -0.002, bellyWhite: 0.20, dorsalDark: 0.52, ruffFlare: 0.7 },
        { z: 0.010, rx: 0.047, ry: 0.049, oy: 0.0, bellyWhite: 0.18, dorsalDark: 0.50 },
      ],
      18,
      false,
      false,
    ),
    coatMat,
  );
  tailSeg1.castShadow = true;
  tail1.add(tailSeg1);

  const tail2 = new T.Group();
  tail2.position.set(0, -0.003, -0.125);
  tail1.add(tail2);
  const tailSeg2 = new T.Mesh(
    sculptCanineSegmentAlongZ(
      [
        { z: -0.115, rx: 0.044, ry: 0.046, oy: 0.0, bellyWhite: 0.85, dorsalDark: 0.18, ruffFlare: 0.9 },
        { z: -0.055, rx: 0.056, ry: 0.058, oy: 0.0, bellyWhite: 0.42, dorsalDark: 0.44, ruffFlare: 0.85 },
        { z: 0.010, rx: 0.056, ry: 0.058, oy: 0.0, bellyWhite: 0.24, dorsalDark: 0.52 },
      ],
      18,
      false,
      false,
    ),
    coatMat,
  );
  tailSeg2.castShadow = true;
  tail2.add(tailSeg2);

  const tail3 = new T.Group();
  tail3.position.set(0, 0, -0.110);
  tail2.add(tail3);
  const tailTipMesh = new T.Mesh(
    sculptCanineSegmentAlongZ(
      [
        { z: -0.105, rx: 0.006, ry: 0.007, oy: 0.0, bellyWhite: 1.0, dorsalDark: 0.0 },
        { z: -0.068, rx: 0.029, ry: 0.031, oy: 0.0, bellyWhite: 1.0, dorsalDark: 0.0, ruffFlare: 0.8 },
        { z: -0.025, rx: 0.042, ry: 0.044, oy: 0.0, bellyWhite: 0.98, dorsalDark: 0.05, ruffFlare: 0.7 },
        { z: 0.010, rx: 0.044, ry: 0.046, oy: 0.0, bellyWhite: 0.88, dorsalDark: 0.12 },
      ],
      16,
      true,
      false,
    ),
    creamMat,
  );
  tailTipMesh.castShadow = true;
  tail3.add(tailTipMesh);

  // 4. Flexible Lumbar Spine & Deep Lithe Ribcage
  const spinePivot = new T.Group();
  spinePivot.position.set(0, 0.005, 0.055); // world (0, 0.355, -0.125)
  pelvisGroup.add(spinePivot);

  const chestGroup = new T.Group();
  spinePivot.add(chestGroup);

  const torsoMesh = new T.Mesh(
    sculptCanineSegmentAlongZ(
      [
        { z: -0.02, rx: 0.068, ry: 0.067, oy: 0.006, bellyWhite: 0.62, dorsalDark: 0.38 },
        { z: 0.05, rx: 0.064, ry: 0.065, oy: 0.010, bellyWhite: 0.68, dorsalDark: 0.42 }, // tucked sleek waist
        { z: 0.13, rx: 0.078, ry: 0.092, oy: -0.005, bellyWhite: 0.72, dorsalDark: 0.46, ruffFlare: 0.2 }, // deep ribcage
        { z: 0.21, rx: 0.084, ry: 0.096, oy: -0.004, bellyWhite: 0.80, dorsalDark: 0.48, ruffFlare: 0.35 }, // muscular shoulders
        { z: 0.27, rx: 0.066, ry: 0.074, oy: 0.012, bellyWhite: 0.92, dorsalDark: 0.38, ruffFlare: 0.45 }, // fluffy chest bib
        { z: 0.305, rx: 0.036, ry: 0.040, oy: 0.020, bellyWhite: 0.96, dorsalDark: 0.20 },
      ],
      26,
      false,
      true,
    ),
    coatMat,
  );
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  chestGroup.add(torsoMesh);

  // Soft feathered creamy chest bib merging smoothly into brisket
  const chestBib = new T.Mesh(
    sculptCanineSegmentAlongZ(
      [
        { z: 0.21, rx: 0.052, ry: 0.062, oy: -0.022, bellyWhite: 1.0, dorsalDark: 0.0 },
        { z: 0.265, rx: 0.058, ry: 0.066, oy: -0.016, bellyWhite: 1.0, dorsalDark: 0.0, ruffFlare: 0.55 },
        { z: 0.305, rx: 0.032, ry: 0.036, oy: -0.006, bellyWhite: 1.0, dorsalDark: 0.0 },
      ],
      18,
      true,
      true,
    ),
    creamMat,
  );
  chestGroup.add(chestBib);

  // 5. Slender Articulated Forelegs (Shoulder -> Elbow -> Wrist -> Cushioned Paw flush at y = 0)
  const buildFrontLeg = (side: -1 | 1): FoxLegRig => {
    const upperPivot = new T.Group();
    upperPivot.position.set(side * 0.052, -0.018, 0.215); // sleek canine stance integrated cleanly into chest

    const shoulderCap = new T.Mesh(new T.SphereGeometry(0.038, 14, 10), russetSolidMat);
    shoulderCap.scale.set(0.85, 1.15, 1.05);
    shoulderCap.position.set(-side * 0.006, 0.012, 0.004);
    const humerus = new T.Mesh(
      taper(
        [
          [0, 0.026, 0.006, 0.034],
          [0, -0.045, -0.008, 0.024],
          [0, -0.125, -0.018, 0.017],
        ],
        12,
        10,
      ),
      russetSolidMat,
    );
    humerus.castShadow = true;
    upperPivot.add(shoulderCap, humerus);

    const midPivot = new T.Group();
    midPivot.position.set(0, -0.125, -0.018); // world y = 0.210
    upperPivot.add(midPivot);

    const upperForearm = new T.Mesh(
      taper(
        [
          [0, 0.010, 0, 0.019],
          [0, -0.055, 0.004, 0.015],
        ],
        8,
        10,
      ),
      russetSolidMat,
    );
    upperForearm.castShadow = true;
    // Signature dark charcoal fox stocking on lower forearm & paw
    const lowerForearm = new T.Mesh(
      taper(
        [
          [0, -0.050, 0.004, 0.015],
          [0, -0.145, 0.008, 0.0118],
        ],
        10,
        10,
      ),
      darkStockingMat,
    );
    lowerForearm.castShadow = true;
    midPivot.add(upperForearm, lowerForearm);

    const lowerPivot = new T.Group();
    lowerPivot.position.set(0, -0.145, 0.008); // world y = 0.065
    midPivot.add(lowerPivot);

    const pastern = new T.Mesh(
      taper(
        [
          [0, 0.006, 0, 0.012],
          [0, -0.052, 0.008, 0.0105],
        ],
        8,
        8,
      ),
      darkStockingMat,
    );
    pastern.castShadow = true;
    const paw = new T.Mesh(new T.SphereGeometry(0.015, 12, 8), darkStockingMat);
    paw.scale.set(0.86, 0.56, 1.44);
    paw.position.set(0, -0.057, 0.016);
    paw.castShadow = true;
    lowerPivot.add(pastern, paw);

    chestGroup.add(upperPivot);
    return { upperPivot, midPivot, lowerPivot };
  };

  const frontLeft = buildFrontLeg(-1);
  const frontRight = buildFrontLeg(1);

  // 6. Graceful Arched Vulpine Neck & Cinematic Fox Head
  const neckPivot = new T.Group();
  neckPivot.position.set(0, 0.036, 0.255); // world y = 0.391, z = 0.13
  chestGroup.add(neckPivot);

  const neckGeo = sculptCanineSegmentAlongZ(
    [
      { z: -0.02, rx: 0.056, ry: 0.060, oy: 0.0, bellyWhite: 0.85, dorsalDark: 0.38 },
      { z: 0.04, rx: 0.049, ry: 0.054, oy: 0.036, bellyWhite: 0.88, dorsalDark: 0.34, ruffFlare: 0.3 },
      { z: 0.095, rx: 0.045, ry: 0.048, oy: 0.072, bellyWhite: 0.82, dorsalDark: 0.30 },
    ],
    20,
    false,
    true,
  );
  const neckMesh = new T.Mesh(neckGeo, coatMat);
  neckMesh.castShadow = true;
  neckPivot.add(neckMesh);

  const headPivot = new T.Group();
  headPivot.position.set(0, 0.088, 0.105); // world y = 0.479, z = 0.235
  neckPivot.add(headPivot);

  const skullMesh = new T.Mesh(sculptFoxHeadGeo(), coatMat);
  skullMesh.castShadow = true;
  skullMesh.receiveShadow = true;
  headPivot.add(skullMesh);

  // Soft feathered cheek-ruff tufts sweeping naturally backward along jawline
  for (const s of [-1, 1] as const) {
    const cheekSweep = new T.Mesh(new T.SphereGeometry(0.026, 14, 10), creamMat);
    cheekSweep.scale.set(0.68, 0.85, 1.35);
    cheekSweep.position.set(s * 0.056, -0.018, -0.004);
    cheekSweep.rotation.y = s * 0.36;
    headPivot.add(cheekSweep);
  }

  // Dark wet rhinarium (fox nose pad) at tip of sleek muzzle
  const nosePad = new T.Mesh(new T.SphereGeometry(0.012, 14, 10), noseMat);
  nosePad.scale.set(1.06, 0.82, 0.88);
  nosePad.position.set(0, -0.021, 0.161);
  headPivot.add(nosePad);

  // Delicate dark vulpine muzzle whiskers
  for (const s of [-1, 1] as const) {
    for (let w = 0; w < 3; w++) {
      const wh = new T.Mesh(
        taper(
          [
            [s * 0.013, -0.022 - w * 0.003, 0.132 - w * 0.007, 0.00055],
            [s * 0.050, -0.024 - w * 0.005, 0.118 - w * 0.010, 0.00025],
          ],
          6,
          4,
        ),
        whiskerMat,
      );
      headPivot.add(wh);
    }
  }

  // Subtle lower jaw
  const jawPivot = new T.Group();
  jawPivot.position.set(0, -0.026, 0.052);
  const lowerJaw = new T.Mesh(
    taper(
      [
        [0, 0.0, 0.0, 0.017],
        [0, -0.004, 0.050, 0.013],
        [0, -0.002, 0.094, 0.0075],
      ],
      10,
      8,
    ),
    creamMat,
  );
  jawPivot.add(lowerJaw);
  headPivot.add(jawPivot);

  // Expressive Luminous Golden-Amber Vulpine Eyes seated deep beneath sleek russet brow hood
  const eyeBallGeo = new T.SphereGeometry(0.0096, 18, 14);
  const eyeLidGeo = new T.SphereGeometry(0.0106, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.50);
  const buildFoxEye = (s: -1 | 1) => {
    const socket = new T.Group();
    socket.position.set(s * 0.0282, 0.0095, 0.0835);
    socket.rotation.set(0.08, s * 0.36, -s * 0.14);
    const ball = new T.Mesh(eyeBallGeo, eyeMat);
    ball.rotation.y = -Math.PI / 2;
    const irisDisc = new T.Mesh(new T.CircleGeometry(0.0090, 22), eyeMat);
    irisDisc.position.z = 0.0080;
    const glint = new T.Mesh(
      new T.SphereGeometry(0.0018, 8, 6),
      new T.MeshBasicMaterial({ color: 0xfff8e6 }),
    );
    glint.position.set(-0.0024, 0.0030, 0.0090);
    const eyeDarkRim = new T.Mesh(new T.TorusGeometry(0.0094, 0.0015, 6, 18), noseMat);
    eyeDarkRim.position.z = 0.0066;
    const lid = new T.Mesh(eyeLidGeo, russetSolidMat);
    lid.rotation.x = -0.34;
    socket.add(ball, irisDisc, glint, eyeDarkRim, lid);
    headPivot.add(socket);
    return lid;
  };
  const leftLid = buildFoxEye(-1);
  const rightLid = buildFoxEye(1);

  // Large Independently Swiveling Triangular Ears
  const leftEarPivot = buildFoxEar(-1, russetSolidMat, darkStockingMat, creamMat);
  leftEarPivot.position.set(-0.040, 0.044, -0.012);
  leftEarPivot.rotation.set(0.10, -0.26, 0.24);
  const rightEarPivot = buildFoxEar(1, russetSolidMat, darkStockingMat, creamMat);
  rightEarPivot.position.set(0.040, 0.044, -0.012);
  rightEarPivot.rotation.set(0.10, 0.26, -0.24);
  headPivot.add(leftEarPivot, rightEarPivot);

  return {
    group,
    bodyPivot,
    pelvisGroup,
    spinePivot,
    chestGroup,
    neckPivot,
    headPivot,
    jawPivot,
    leftEarPivot,
    rightEarPivot,
    leftLid,
    rightLid,
    frontLeft,
    frontRight,
    hindLeft,
    hindRight,
    tailPivots: [tail0, tail1, tail2, tail3],
    furMaterials: [coatMat, russetSolidMat, creamMat, darkStockingMat],
  };
}

/**
 * Creates an initial living Fox wildlife agent with its natural meadow territory.
 */
export function createFoxAgent(homeX: number, homeZ: number, roamRadius: number, seed: number): FoxAgentState {
  const ang = seededRand(seed) * Math.PI * 2;
  const dist = roamRadius * 0.45;
  return {
    x: homeX + Math.cos(ang) * dist,
    z: homeZ + Math.sin(ang) * dist,
    yaw: ang + Math.PI / 2,
    speed: 0.9,
    homeX,
    homeZ,
    roamRadius,
    targetX: homeX + Math.cos(ang + 1.1) * roamRadius * 0.7,
    targetZ: homeZ + Math.sin(ang + 1.1) * roamRadius * 0.7,
    state: seed % 2 === 0 ? 'trot' : 'survey',
    stateTimer: 3.5 + seededRand(seed + 7) * 4.0,
    stridePhase: seededRand(seed + 13) * Math.PI * 2,
    curiosity: 0,
    alertness: 0,
    seed,
  };
}

/**
 * Steps a living Red Fox wildlife agent: organic territory wandering, sitting rest,
 * cautious stalking, curious observation when player stands calmly, and agile bounding flee
 * when player sprints close. Zero allocations per frame.
 */
export function stepFoxAgent(
  agent: FoxAgentState,
  dt: number,
  elapsed: number,
  heroX: number,
  heroZ: number,
  heroSpeed: number,
  isBlocked?: (x: number, z: number) => boolean,
): void {
  const safeDt = clamp(dt, 0, 0.08);
  if (safeDt <= 0) return;

  const dxHero = heroX - agent.x;
  const dzHero = heroZ - agent.z;
  const distHero = Math.hypot(dxHero, dzHero);

  // Evaluate player threat vs calm curiosity
  const startled = distHero < 3.4 || (distHero < 5.6 && heroSpeed > 3.6);
  const calmObserve = !startled && distHero < 9.5 && distHero >= 3.4;

  agent.alertness += (clamp(1 - (distHero - 3.0) / 10.0, 0, 1) - agent.alertness) * Math.min(1, safeDt * 4.5);
  agent.curiosity += ((calmObserve && heroSpeed < 1.6 ? 1 : 0) - agent.curiosity) * Math.min(1, safeDt * 2.5);
  agent.stateTimer -= safeDt;

  if (startled && agent.state !== 'flee') {
    agent.state = 'flee';
    agent.stateTimer = 2.6 + seededRand(agent.seed + elapsed) * 1.4;
    // Choose a curving escape waypoint away from hero, gently biased back toward territory
    const awayYaw = Math.atan2(-dxHero, -dzHero) + (seededRand(agent.seed + Math.floor(elapsed)) - 0.5) * 0.7;
    const fleeDist = 7.5 + seededRand(agent.seed + 31) * 4.5;
    let fx = agent.x + Math.sin(awayYaw) * fleeDist;
    let fz = agent.z + Math.cos(awayYaw) * fleeDist;
    const dHome = Math.hypot(fx - agent.homeX, fz - agent.homeZ);
    if (dHome > agent.roamRadius * 1.6) {
      const pull = (agent.roamRadius * 1.45) / dHome;
      fx = agent.homeX + (fx - agent.homeX) * pull;
      fz = agent.homeZ + (fz - agent.homeZ) * pull;
    }
    agent.targetX = fx;
    agent.targetZ = fz;
  } else if (agent.state === 'flee' && (agent.stateTimer <= 0 || distHero > 12.0)) {
    agent.state = 'survey';
    agent.stateTimer = 2.8 + seededRand(agent.seed + elapsed * 1.3) * 2.5;
  } else if (agent.state !== 'flee' && calmObserve && heroSpeed < 1.4 && agent.state === 'trot' && distHero < 6.8) {
    agent.state = distHero > 4.6 ? 'curious' : 'survey';
    agent.stateTimer = 3.6 + seededRand(agent.seed + elapsed) * 2.4;
  } else if (agent.stateTimer <= 0) {
    // Organic natural state transition across forage_trot -> survey -> sit -> stalk
    const roll = seededRand(agent.seed + Math.floor(elapsed * 0.7) * 17.3);
    if (agent.state === 'trot' || agent.state === 'stalk') {
      agent.state = roll < 0.45 ? 'survey' : roll < 0.78 ? 'sit' : 'trot';
      agent.stateTimer = agent.state === 'sit' ? 5.5 + roll * 4.5 : 2.6 + roll * 3.0;
    } else if (agent.state === 'sit') {
      agent.state = roll < 0.35 ? 'survey' : 'trot';
      agent.stateTimer = 3.2 + roll * 3.5;
    } else {
      agent.state = roll < 0.28 ? 'stalk' : roll < 0.46 ? 'sit' : 'trot';
      agent.stateTimer = agent.state === 'stalk' ? 3.0 + roll * 2.5 : 4.5 + roll * 4.0;
    }
    if (agent.state === 'trot' || agent.state === 'stalk') {
      for (let attempt = 0; attempt < 5; attempt++) {
        const a = seededRand(agent.seed + elapsed * 3.1 + attempt * 19.7) * Math.PI * 2;
        const r = (0.3 + seededRand(agent.seed + elapsed * 5.3 + attempt * 7.1) * 0.75) * agent.roamRadius;
        const candX = agent.homeX + Math.cos(a) * r;
        const candZ = agent.homeZ + Math.sin(a) * r;
        if (!isBlocked || !isBlocked(candX, candZ)) {
          agent.targetX = candX;
          agent.targetZ = candZ;
          break;
        }
      }
    }
  }

  // Target speed by behavior state
  const goalSpeed =
    agent.state === 'flee'
      ? 4.6
      : agent.state === 'trot'
        ? 1.65
        : agent.state === 'stalk'
          ? 0.72
          : agent.state === 'curious'
            ? distHero > 4.2
              ? 0.62
              : 0
            : 0;

  agent.speed += (goalSpeed - agent.speed) * Math.min(1, safeDt * 6.0);

  // Compute heading
  let desiredYaw = agent.yaw;
  if (agent.state === 'curious' || (agent.state === 'survey' && distHero < 11.5)) {
    desiredYaw = Math.atan2(dxHero, dzHero);
  } else if (agent.speed > 0.08) {
    const dx = agent.targetX - agent.x;
    const dz = agent.targetZ - agent.z;
    const distGoal = Math.hypot(dx, dz);
    if (distGoal < 0.65 && agent.state !== 'flee') {
      agent.stateTimer = Math.min(agent.stateTimer, 0.05);
    } else if (distGoal > 0.05) {
      desiredYaw = Math.atan2(dx, dz);
    }
  }

  const turnSpeed = agent.state === 'flee' ? 7.5 : agent.state === 'sit' ? 1.2 : 3.6;
  agent.yaw = wrapAngle(agent.yaw + wrapAngle(desiredYaw - agent.yaw) * Math.min(1, safeDt * turnSpeed));

  if (agent.speed > 0.02) {
    const nextX = agent.x + Math.sin(agent.yaw) * agent.speed * safeDt;
    const nextZ = agent.z + Math.cos(agent.yaw) * agent.speed * safeDt;
    if (!isBlocked || !isBlocked(nextX, nextZ)) {
      agent.x = nextX;
      agent.z = nextZ;
    } else {
      // Gently steer away from water or house wall
      agent.yaw = wrapAngle(agent.yaw + 1.15);
      agent.targetX = agent.homeX;
      agent.targetZ = agent.homeZ;
    }
    const freqScale = agent.state === 'flee' ? 3.2 : agent.state === 'stalk' ? 4.4 : 3.8;
    agent.stridePhase += agent.speed * safeDt * freqScale;
  }
}

/**
 * Pure zero-GC vulpine biomechanical pose solver:
 * Translates fox state (`trot`, `stalk`, `survey`, `sit`, `curious`, `flee`) into organic
 * multi-joint spine flexion, digitigrade limb cycles, curious head tilts, independent ear swivels,
 * eye blinks, and flowing 4-segment tail physics.
 */
export function computeFoxPose(
  agent: FoxAgentState,
  elapsed: number,
  heroX: number,
  heroZ: number,
  out?: FoxPose,
): FoxPose {
  const p = agent.stridePhase;
  const speedNorm = clamp(agent.speed / 1.7, 0, 1);
  const gallopBlend = clamp((agent.speed - 2.2) / 2.2, 0, 1);
  const sitBlend = agent.state === 'sit' ? 1 : 0;
  const stalkBlend = agent.state === 'stalk' ? 1 : 0;
  const curiousBlend = agent.state === 'curious' || (agent.state === 'survey' && agent.alertness > 0.35) ? 1 : 0;

  // Compute bearing to player in fox's local head frame for natural eye/head/ear tracking
  const dxH = heroX - agent.x;
  const dzH = heroZ - agent.z;
  const relBearing = wrapAngle(Math.atan2(dxH, dzH) - agent.yaw);
  const lookYaw = curiousBlend > 0.1 ? clamp(relBearing, -0.78, 0.78) : Math.sin(elapsed * 0.7 + agent.seed) * 0.24;

  // Diagonal vulpine trot (FL+HR in phase, FR+HL opposite) blending into rotary bounding gallop!
  const trotFL = Math.sin(p);
  const trotFR = Math.sin(p + Math.PI);
  const trotHL = Math.sin(p + Math.PI + 0.18);
  const trotHR = Math.sin(p + 0.18);

  const galF1 = Math.sin(p * 1.15);
  const galF2 = Math.sin(p * 1.15 + 0.55);
  const galH1 = Math.sin(p * 1.15 + Math.PI);
  const galH2 = Math.sin(p * 1.15 + Math.PI + 0.55);

  const fl = trotFL * (1 - gallopBlend) + galF1 * gallopBlend;
  const fr = trotFR * (1 - gallopBlend) + galF2 * gallopBlend;
  const hl = trotHL * (1 - gallopBlend) + galH1 * gallopBlend;
  const hr = trotHR * (1 - gallopBlend) + galH2 * gallopBlend;

  const amp = (0.48 + gallopBlend * 0.44 - stalkBlend * 0.18) * clamp(agent.speed / 1.1, 0, 1.35);

  const breath = Math.sin(elapsed * (2.6 + gallopBlend * 4.5) + agent.seed);
  const breathScale = 1 + breath * (0.018 + gallopBlend * 0.022);

  // Sitting drops pelvis smoothly onto haunches while pitching chest upright
  const bodyDropY =
    sitBlend * -0.145 +
    stalkBlend * -0.068 +
    Math.abs(Math.sin(p * (1 + gallopBlend * 0.15))) * (0.018 + gallopBlend * 0.065) * speedNorm;
  const bodyPitchX =
    sitBlend * -0.46 +
    stalkBlend * 0.08 +
    Math.cos(p * 1.15) * 0.19 * gallopBlend;
  const bodyRollZ = Math.sin(p) * 0.04 * speedNorm * (1 - sitBlend);

  const spineFlexX = sitBlend * 0.24 + stalkBlend * 0.06 + Math.sin(p * 1.15) * 0.24 * gallopBlend;
  const spineYawY = Math.sin(p) * 0.09 * speedNorm * (1 - gallopBlend * 0.6);

  const neckPitchX = sitBlend * 0.34 + stalkBlend * 0.36 + gallopBlend * 0.28 + breath * 0.02;
  const neckYawY = lookYaw * 0.45;
  const headPitchX =
    sitBlend * 0.10 +
    stalkBlend * -0.26 +
    (curiousBlend ? -0.06 + Math.sin(elapsed * 1.3 + agent.seed) * 0.05 : Math.sin(elapsed * 0.9 + agent.seed) * 0.04);
  const headYawY = lookYaw * 0.55;
  // Signature endearing fox curious head-cock!
  const headRollZ =
    curiousBlend * Math.sin(elapsed * 0.85 + agent.seed * 1.7) * 0.24 +
    (1 - curiousBlend) * Math.sin(elapsed * 0.6 + agent.seed) * 0.04;

  // Independent acoustic ear swivels (pinned back slightly during flee, forward when curious/stalking!)
  const earTwitchL = Math.pow(Math.max(0, Math.sin(elapsed * 1.9 + agent.seed * 2.1)), 12) * 0.28;
  const earTwitchR = Math.pow(Math.max(0, Math.sin(elapsed * 2.3 + agent.seed * 3.7 + 1.4)), 14) * 0.26;
  const earPitchL = 0.10 - gallopBlend * 0.42 + stalkBlend * 0.18 + curiousBlend * 0.12 - earTwitchL;
  const earPitchR = 0.10 - gallopBlend * 0.42 + stalkBlend * 0.18 + curiousBlend * 0.12 - earTwitchR;
  const earSwivelL = -0.24 + clamp(relBearing * 0.35, -0.35, 0.35) + earTwitchL * 0.6;
  const earSwivelR = 0.24 + clamp(relBearing * 0.35, -0.35, 0.35) - earTwitchR * 0.6;

  // Organic periodic blink
  const blinkCycle = (((elapsed + agent.seed * 0.73) % 4.6) + 4.6) % 4.6;
  const blink = blinkCycle < 0.16 ? Math.sin((blinkCycle / 0.16) * Math.PI) : 0;

  // Limb kinematics (standing/trotting/galloping vs graceful sitting pose)
  const frontShoulderL = sitBlend ? 0.36 : fl * amp;
  const frontElbowL = sitBlend ? 0.10 : Math.max(0, -fl) * (0.52 + gallopBlend * 0.45) * speedNorm + stalkBlend * 0.38;
  const frontWristL = sitBlend ? 0.08 : -Math.max(0, -fl) * 0.38 * speedNorm;

  const frontShoulderR = sitBlend ? 0.34 : fr * amp;
  const frontElbowR = sitBlend ? 0.10 : Math.max(0, -fr) * (0.52 + gallopBlend * 0.45) * speedNorm + stalkBlend * 0.38;
  const frontWristR = sitBlend ? 0.08 : -Math.max(0, -fr) * 0.38 * speedNorm;

  const hindHipL = sitBlend ? -1.05 : hl * amp;
  const hindStifleL = sitBlend ? 1.55 : Math.max(0, -hl) * (0.55 + gallopBlend * 0.48) * speedNorm + stalkBlend * 0.34;
  const hindHockL = sitBlend ? -0.95 : -Math.max(0, -hl) * 0.42 * speedNorm;

  const hindHipR = sitBlend ? -1.05 : hr * amp;
  const hindStifleR = sitBlend ? 1.55 : Math.max(0, -hr) * (0.55 + gallopBlend * 0.48) * speedNorm + stalkBlend * 0.34;
  const hindHockR = sitBlend ? -0.95 : -Math.max(0, -hr) * 0.42 * speedNorm;

  // 4-segment plush brush tail wave (wraps softly around paws when sitting, streams horizontally when running!)
  const tailWaveSpeed = 2.1 + speedNorm * 2.6 + gallopBlend * 2.0;
  const tailAmp = sitBlend ? 0.08 : 0.14 + speedNorm * 0.12;
  const tailPitch0 = sitBlend ? 0.32 : stalkBlend ? -0.06 : gallopBlend ? 0.06 : -0.18 + Math.sin(elapsed * 1.6) * 0.05;
  const tailYaw0 = sitBlend ? 0.65 : Math.sin(elapsed * tailWaveSpeed + agent.seed) * tailAmp;
  const tailPitch1 = sitBlend ? -0.08 : -0.08 + gallopBlend * 0.10;
  const tailYaw1 = sitBlend ? 0.58 : Math.sin(elapsed * tailWaveSpeed - 0.55 + agent.seed) * tailAmp * 1.25;
  const tailYaw2 = sitBlend ? 0.48 : Math.sin(elapsed * tailWaveSpeed - 1.15 + agent.seed) * tailAmp * 1.45;
  const tailYaw3 = sitBlend ? 0.32 : Math.sin(elapsed * tailWaveSpeed - 1.75 + agent.seed) * tailAmp * 1.6;

  if (out) {
    out.bodyDropY = bodyDropY;
    out.bodyPitchX = bodyPitchX;
    out.bodyRollZ = bodyRollZ;
    out.spineFlexX = spineFlexX;
    out.spineYawY = spineYawY;
    out.neckPitchX = neckPitchX;
    out.neckYawY = neckYawY;
    out.headPitchX = headPitchX;
    out.headYawY = headYawY;
    out.headRollZ = headRollZ;
    out.earPitchL = earPitchL;
    out.earPitchR = earPitchR;
    out.earSwivelL = earSwivelL;
    out.earSwivelR = earSwivelR;
    out.blink = blink;
    out.breathScale = breathScale;
    out.frontShoulderL = frontShoulderL;
    out.frontElbowL = frontElbowL;
    out.frontWristL = frontWristL;
    out.frontShoulderR = frontShoulderR;
    out.frontElbowR = frontElbowR;
    out.frontWristR = frontWristR;
    out.hindHipL = hindHipL;
    out.hindStifleL = hindStifleL;
    out.hindHockL = hindHockL;
    out.hindHipR = hindHipR;
    out.hindStifleR = hindStifleR;
    out.hindHockR = hindHockR;
    out.tailPitch0 = tailPitch0;
    out.tailYaw0 = tailYaw0;
    out.tailPitch1 = tailPitch1;
    out.tailYaw1 = tailYaw1;
    out.tailYaw2 = tailYaw2;
    out.tailYaw3 = tailYaw3;
    return out;
  }

  return {
    bodyDropY,
    bodyPitchX,
    bodyRollZ,
    spineFlexX,
    spineYawY,
    neckPitchX,
    neckYawY,
    headPitchX,
    headYawY,
    headRollZ,
    earPitchL,
    earPitchR,
    earSwivelL,
    earSwivelR,
    blink,
    breathScale,
    frontShoulderL,
    frontElbowL,
    frontWristL,
    frontShoulderR,
    frontElbowR,
    frontWristR,
    hindHipL,
    hindStifleL,
    hindHockL,
    hindHipR,
    hindStifleR,
    hindHockR,
    tailPitch0,
    tailYaw0,
    tailPitch1,
    tailYaw1,
    tailYaw2,
    tailYaw3,
  };
}

/**
 * Applies a computed FoxPose smoothly onto a FoxRig with terrain slope alignment.
 */
export function applyFoxPoseToRig(
  rig: FoxRig,
  pose: FoxPose,
  slopePitch: number,
  slopeRoll: number,
  dt: number,
): void {
  const k = Math.min(1, dt * 11);
  const lerp = (cur: number, dst: number, alpha = k) => cur + (dst - cur) * alpha;

  rig.bodyPivot.position.y = lerp(rig.bodyPivot.position.y, pose.bodyDropY, k);
  rig.bodyPivot.rotation.x = lerp(rig.bodyPivot.rotation.x, pose.bodyPitchX + slopePitch * 0.72, k);
  rig.bodyPivot.rotation.z = lerp(rig.bodyPivot.rotation.z, pose.bodyRollZ + slopeRoll * 0.65, k);

  rig.spinePivot.rotation.x = lerp(rig.spinePivot.rotation.x, pose.spineFlexX, k);
  rig.spinePivot.rotation.y = lerp(rig.spinePivot.rotation.y, pose.spineYawY, k);
  rig.chestGroup.scale.set(pose.breathScale, 1 + (pose.breathScale - 1) * 0.7, 1);

  rig.neckPivot.rotation.x = lerp(rig.neckPivot.rotation.x, pose.neckPitchX, k);
  rig.neckPivot.rotation.y = lerp(rig.neckPivot.rotation.y, pose.neckYawY, k);

  rig.headPivot.rotation.x = lerp(rig.headPivot.rotation.x, pose.headPitchX, k);
  rig.headPivot.rotation.y = lerp(rig.headPivot.rotation.y, pose.headYawY, k);
  rig.headPivot.rotation.z = lerp(rig.headPivot.rotation.z, pose.headRollZ, k);

  rig.leftEarPivot.rotation.x = lerp(rig.leftEarPivot.rotation.x, pose.earPitchL, k * 1.3);
  rig.rightEarPivot.rotation.x = lerp(rig.rightEarPivot.rotation.x, pose.earPitchR, k * 1.3);
  rig.leftEarPivot.rotation.y = lerp(rig.leftEarPivot.rotation.y, pose.earSwivelL, k * 1.3);
  rig.rightEarPivot.rotation.y = lerp(rig.rightEarPivot.rotation.y, pose.earSwivelR, k * 1.3);

  const lidAngle = T.MathUtils.lerp(-0.34, 0.30, pose.blink);
  rig.leftLid.rotation.x = lidAngle;
  rig.rightLid.rotation.x = lidAngle;

  rig.frontLeft.upperPivot.rotation.x = lerp(rig.frontLeft.upperPivot.rotation.x, pose.frontShoulderL, k * 1.4);
  rig.frontLeft.midPivot.rotation.x = lerp(rig.frontLeft.midPivot.rotation.x, pose.frontElbowL, k * 1.4);
  rig.frontLeft.lowerPivot.rotation.x = lerp(rig.frontLeft.lowerPivot.rotation.x, pose.frontWristL, k * 1.4);

  rig.frontRight.upperPivot.rotation.x = lerp(rig.frontRight.upperPivot.rotation.x, pose.frontShoulderR, k * 1.4);
  rig.frontRight.midPivot.rotation.x = lerp(rig.frontRight.midPivot.rotation.x, pose.frontElbowR, k * 1.4);
  rig.frontRight.lowerPivot.rotation.x = lerp(rig.frontRight.lowerPivot.rotation.x, pose.frontWristR, k * 1.4);

  rig.hindLeft.upperPivot.rotation.x = lerp(rig.hindLeft.upperPivot.rotation.x, pose.hindHipL, k * 1.4);
  rig.hindLeft.midPivot.rotation.x = lerp(rig.hindLeft.midPivot.rotation.x, pose.hindStifleL, k * 1.4);
  rig.hindLeft.lowerPivot.rotation.x = lerp(rig.hindLeft.lowerPivot.rotation.x, pose.hindHockL, k * 1.4);

  rig.hindRight.upperPivot.rotation.x = lerp(rig.hindRight.upperPivot.rotation.x, pose.hindHipR, k * 1.4);
  rig.hindRight.midPivot.rotation.x = lerp(rig.hindRight.midPivot.rotation.x, pose.hindStifleR, k * 1.4);
  rig.hindRight.lowerPivot.rotation.x = lerp(rig.hindRight.lowerPivot.rotation.x, pose.hindHockR, k * 1.4);

  rig.tailPivots[0].rotation.x = lerp(rig.tailPivots[0].rotation.x, pose.tailPitch0, k);
  rig.tailPivots[0].rotation.y = lerp(rig.tailPivots[0].rotation.y, pose.tailYaw0, k);
  rig.tailPivots[1].rotation.x = lerp(rig.tailPivots[1].rotation.x, pose.tailPitch1, k);
  rig.tailPivots[1].rotation.y = lerp(rig.tailPivots[1].rotation.y, pose.tailYaw1, k);
  rig.tailPivots[2].rotation.y = lerp(rig.tailPivots[2].rotation.y, pose.tailYaw2, k);
  rig.tailPivots[3].rotation.y = lerp(rig.tailPivots[3].rotation.y, pose.tailYaw3, k);
}
