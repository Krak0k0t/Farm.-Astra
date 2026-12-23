import * as T from 'three';
import type { ProceduralTextureSet } from './textures';

type Sample = [number, number, number, number];
// Rescale each ring around its own point on the centreline, not the world origin.
export function taper(samples: Sample[], steps = 18, sides = 9) {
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

export function panel(width: number, height: number, depth: number) {
  const w = width / 2 - 0.003,
    h = height / 2 - 0.003,
    r = Math.min(w, h) * 0.3;
  const s = new T.Shape();
  s.moveTo(-w, h);
  s.lineTo(w, h);
  s.lineTo(w, -h + r);
  s.quadraticCurveTo(w, -h, w - r, -h);
  s.lineTo(-w + r, -h);
  s.quadraticCurveTo(-w, -h, -w, -h + r);
  s.closePath();
  return new T.ExtrudeGeometry(s, {
    depth: depth - 0.006,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 3,
    curveSegments: 5,
  }).center();
}

// Per-scene keys let the renderer's normal traversal own disposal, including clones.
const caches = new WeakMap<ProceduralTextureSet, Map<string, T.BufferGeometry | T.Texture>>();
function cached<A extends T.BufferGeometry | T.Texture>(tex: ProceduralTextureSet, key: string, make: () => A): A {
  let cache = caches.get(tex);
  if (!cache) {
    cache = new Map();
    caches.set(tex, cache);
  }
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as A;
}

type Role = 'garr' | 'mila' | 'pukhlya';
function iris(role: Role) {
  const canvas =
    typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(128, 128) : document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, '#151219');
  glow.addColorStop(0.43, '#150f10');
  glow.addColorStop(0.46, '#bf9957');
  glow.addColorStop(0.67, role === 'mila' ? '#59978a' : role === 'garr' ? '#72814e' : '#a76733');
  glow.addColorStop(0.94, '#302724');
  glow.addColorStop(1, '#191517');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 128);
  ctx.translate(64, 64);
  for (let i = 0; i < 132; i++) {
    ctx.rotate(Math.PI / 66);
    ctx.fillStyle = i % 2 ? '#ffdf952b' : '#21191640';
    ctx.fillRect(30 + (i % 8), 0, 16 + 8 * Math.cos(i * 2.1), 1.2);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

// Continuous profile: jaw narrows below the zygoma; relief only affects the front hemisphere.
function sculpt(role: Role) {
  const geo = new T.SphereGeometry(1, 112, 84),
    p = geo.attributes.position;
  const tint = new Float32Array(3 * p.count);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) * 0.267,
      front = Math.max(0, p.getZ(i));
    const jaw = T.MathUtils.smoothstep(-y, 0, 0.245);
    const x = p.getX(i) * 0.238 * (1 - jaw * (role === 'pukhlya' ? 0.06 : role === 'garr' ? 0.16 : 0.23));
    const a = Math.abs(x);
    const g = (cx: number, cy: number, w: number, h: number) =>
      Math.exp(-(((a - cx) / w) ** 2 + ((y - cy) / h) ** 2));
    const cheek = g(0.118, -0.034, 0.072, 0.054),
      socket = g(0.085, 0.026, 0.053, 0.033);
    const ridge = g(0.083, 0.073, 0.068, 0.025),
      tip = g(0, -0.032, 0.027, 0.026);
    const z =
      0.245 * p.getZ(i) +
      jaw * 0.075 +
      front *
        (0.018 * cheek -
          0.023 * socket +
          0.013 * ridge +
          0.031 * g(0, 0.006, 0.02, 0.067) +
          (role === 'pukhlya' ? 0.048 : 0.032) * tip +
          0.022 * g(0.023, -0.043, 0.014, 0.012) +
          0.013 * g(0, -0.1, 0.081, 0.046) +
          0.026 * g(0, -0.181, 0.078, 0.046));
    p.setXYZ(i, x, y, z);
    tint[3 * i] = 1 - 0.16 * socket * front;
    tint[3 * i + 1] = 1 - (0.18 * cheek + 0.27 * socket + 0.12 * tip) * front;
    tint[3 * i + 2] = 1 - (0.14 * cheek + 0.25 * socket + 0.09 * tip) * front;
  }
  geo.setAttribute('color', new T.BufferAttribute(tint, 3));
  geo.computeVertexNormals();
  return geo;
}

export function portrait(
  head: T.Group,
  role: Role,
  tex: ProceduralTextureSet,
  skin: T.MeshStandardMaterial,
  hair: T.Material,
  lip: T.Material,
) {
  const faceSkin = skin.clone();
  faceSkin.vertexColors = true;
  const skull = new T.Mesh(
    cached(tex, role + 'head', () => sculpt(role)),
    faceSkin,
  );
  skull.castShadow = true;
  head.add(skull);
  const sclera = new T.MeshPhysicalMaterial({ color: 0xede3d5, roughness: 0.28, clearcoat: 0.6 });
  const pigment = new T.MeshPhysicalMaterial({
    map: cached(tex, role + 'iris', () => iris(role)),
    roughness: 0.19,
    clearcoat: 1,
  });
  const shine = new T.MeshBasicMaterial({ color: 0xfff8e9 });
  const shadow = new T.MeshStandardMaterial({ color: 0x69332f, roughness: 0.8 });
  const ball = cached(tex, 'ball', () => new T.SphereGeometry(0.036, 28, 20));
  const lens = cached(tex, 'lens', () => {
    const geo = new T.RingGeometry(0, 0.018, 40, 7),
      p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i);
      p.setZ(i, Math.sqrt(0.0366 ** 2 - x * x - y * y) - 0.032);
    }
    geo.computeVertexNormals();
    return geo;
  });
  const cap = cached(tex, 'upper', () => new T.SphereGeometry(0.0375, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2));
  const bottom = cached(
    tex,
    'lower',
    () => new T.SphereGeometry(0.0374, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
  );
  function side(s: number) {
    const ear = new T.Mesh(
      cached(tex, 'ear', () => new T.SphereGeometry(0.05, 16, 12)),
      skin,
    );
    ear.scale.set(0.54, 1.18, 0.6);
    ear.position.set(s * 0.231, -0.018, 0.005);
    ear.rotation.z = -s * 0.19;
    const helix = new T.Mesh(
      taper([
        [s * 0.22, 0.004, 0.025, 0.007],
        [s * 0.245, 0.031, 0.02, 0.009],
        [s * 0.256, -0.002, 0.019, 0.008],
        [s * 0.24, -0.055, 0.024, 0.003],
      ]),
      skin,
    );
    const nostril = new T.Mesh(
      cached(tex, 'nostril', () => new T.SphereGeometry(0.006, 10, 8)),
      shadow,
    );
    nostril.position.set(s * 0.018, -0.049, 0.271);
    nostril.scale.y = 0.48;
    head.add(ear, helix, nostril);
    const socket = new T.Group();
    socket.position.set(0.083 * s, 0.023, 0.208);
    socket.rotation.y = s * 0.045;
    head.add(socket);
    const eyeGroup = new T.Group();
    socket.add(eyeGroup);
    const pupil = new T.Mesh(lens, pigment);
    pupil.position.z = 0.032;
    const glint = new T.Mesh(
      cached(tex, 'spark', () => new T.SphereGeometry(0.0037, 8, 6)),
      shine,
    );
    glint.position.set(-0.006, 0.006, 0.0358);
    eyeGroup.add(new T.Mesh(ball, sclera), pupil, glint);
    const upperLid = new T.Mesh(cap, skin);
    upperLid.rotation.x = -0.41;
    const lowerLid = new T.Mesh(bottom, skin);
    lowerLid.rotation.x = 0.34;
    const lash = new T.Mesh(
      cached(tex, 'lash', () =>
        taper([
          [-0.032, 0, 0.019, 0.0006],
          [-0.016, 0, 0.034, 0.002],
          [0, 0, 0.0376, 0.0024],
          [0.016, 0, 0.034, 0.002],
          [0.032, 0, 0.019, 0.0006],
        ]),
      ),
      hair,
    );
    upperLid.add(lash);
    socket.add(upperLid, lowerLid);
    const brow = new T.Mesh(
      taper([
        [-0.054 * s, -0.008, -0.002, 0.003],
        [-0.031 * s, 0.001, 0.001, 0.01],
        [0.01 * s, 0.008, 0, 0.011],
        [0.055 * s, -0.004, -0.014, 0.001],
      ]).rotateZ(-Math.PI / 2),
      hair,
    );
    brow.position.set(0.086 * s, 0.078, 0.228);
    brow.rotation.order = 'YXZ';
    brow.rotation.y = s * 0.36;
    brow.rotation.z = Math.PI / 2;
    head.add(brow);
    return { eyeGroup, pupil, upperLid, lowerLid, brow, lid: upperLid };
  }
  const jaw = new T.Group();
  jaw.position.set(0, -0.092, 0.157);
  head.add(jaw);
  const seam = new T.Mesh(
    taper([
      [-0.05, 0.006, 0.099, 0.001],
      [0, -0.003, 0.11, 0.004],
      [0.05, 0.006, 0.099, 0.001],
    ]),
    shadow,
  );
  const lower = new T.Mesh(
    taper([
      [-0.048, 0.004, 0.099, 0.001],
      [0, -0.011, 0.108, 0.008],
      [0.048, 0.004, 0.099, 0.001],
    ]),
    lip,
  );
  const upper = new T.Mesh(
    taper([
      [-0.05, -0.086, 0.256, 0.001],
      [-0.015, -0.088, 0.266, 0.006],
      [0, -0.09, 0.267, 0.005],
      [0.015, -0.088, 0.266, 0.006],
      [0.05, -0.086, 0.256, 0.001],
    ]),
    lip,
  );
  jaw.add(lower, seam);
  head.add(upper);
  // Bend the vermilion line at the corners, keeping the centre fixed during speech.
  for (const mesh of [upper, lower, seam]) {
    const position = mesh.geometry.attributes.position;
    const smile = position.clone();
    for (let i = 0; i < smile.count; i++) smile.setY(i, position.getY(i) + 0.014 * (position.getX(i) / 0.05) ** 2);
    mesh.geometry.morphAttributes.position = [smile];
    mesh.updateMorphTargets();
  }
  return { left: side(-1), right: side(1), jaw, upper, lower, seam };
}

export function clothFinish(tex: ProceduralTextureSet, ...materials: T.MeshStandardMaterial[]) {
  for (const mat of materials) {
    const grain = mat.map === tex.denimColor ? 'denim' : mat.map === tex.leatherColor ? 'leather' : 'wool';
    mat.roughnessMap = cached(tex, grain + 'grain', () => {
      const bytes = new Uint8Array(128 * 128 * 4);
      for (let i = 0; i < bytes.length; i += 4) {
        const x = (i / 4) % 128,
          y = i >> 9;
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
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `outgoingLight += vec3(0.085,0.066,0.044)*pow(1.0-clamp(dot(normalize(vViewPosition),normalize(vNormal)),0.0,1.0),3.0);\n#include <opaque_fragment>`,
      );
    };
  }
}

// Project a perforated porcelain shell and the inlay onto the same convex surface.
export function porcelain(material: T.Material, brass: T.Material) {
  const group = new T.Group();
  const dark = new T.MeshStandardMaterial({ color: 0x633d39, roughness: 0.39 });
  const rose = new T.MeshPhysicalMaterial({ color: 0xd77b79, clearcoat: 0.46 });
  const red = new T.MeshPhysicalMaterial({ color: 0xa43243, clearcoat: 0.65 });
  const depth = (x: number, y: number) =>
    0.156 +
    0.155 * Math.sqrt(Math.max(0, 1 - (x / 0.231) ** 2 - ((y + 0.018) / 0.253) ** 2)) +
    0.017 * Math.exp(-((x / 0.029) ** 2 + ((y + 0.017) / 0.056) ** 2));
  const outline = new T.Shape();
  outline.moveTo(0, 0.156);
  outline.bezierCurveTo(0.134, 0.156, 0.215, 0.104, 0.207, -0.003);
  outline.bezierCurveTo(0.2, -0.115, 0.112, -0.246, 0, -0.246);
  outline.bezierCurveTo(-0.112, -0.246, -0.2, -0.115, -0.207, -0.003);
  outline.bezierCurveTo(-0.215, 0.104, -0.134, 0.156, 0, 0.156);
  function edge(path: T.Path, r: number, mat: T.Material) {
    const points = path
      .getSpacedPoints(64)
      .slice(0, -1)
      .map((p) => new T.Vector3(p.x, p.y, depth(p.x, p.y) + 0.001));
    group.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points, true), 72, r, 6, true), mat));
  }
  edge(outline, 0.004, brass);
  for (const sign of [-1, 1]) {
    const x = sign * 0.083;
    const hole = new T.Path();
    hole.absellipse(x, 0.024, 0.06, 0.038, 0, Math.PI * 2, false, 0);
    outline.holes.push(hole);
    edge(hole, 0.003, dark);
    const brow = new T.Mesh(
      taper([
        [sign * 0.032, 0.083, depth(0.032, 0.083), 0.002],
        [x, 0.099, depth(x, 0.099) + 0.002, 0.007],
        [sign * 0.141, 0.079, depth(0.141, 0.079), 0.001],
      ]),
      dark,
    );
    const cheek = new T.Mesh(new T.SphereGeometry(0.026, 18, 12), rose);
    cheek.scale.set(1.24, 0.78, 0.15);
    cheek.position.set(sign * 0.129, -0.042, depth(0.129, -0.042));
    cheek.rotation.y = sign * 0.43;
    group.add(cheek, brow);
  }
  // Subdivide the planar triangles before curving them; long chords otherwise cut into the nose.
  const flat = new T.ShapeGeometry(outline, 16),
    coords = flat.attributes.position,
    idx = flat.index!;
  const vertices: number[] = [];
  function split(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, n: number) {
    if (!n) {
      vertices.push(ax, ay, depth(ax, ay), bx, by, depth(bx, by), cx, cy, depth(cx, cy));
      return;
    }
    const x = (ax + bx) / 2,
      y = (ay + by) / 2,
      u = (bx + cx) / 2,
      v = (by + cy) / 2,
      w = (cx + ax) / 2,
      h = (cy + ay) / 2;
    split(ax, ay, x, y, w, h, n - 1);
    split(bx, by, u, v, x, y, n - 1);
    split(cx, cy, w, h, u, v, n - 1);
    split(x, y, u, v, w, h, n - 1);
  }
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i),
      b = idx.getX(i + 1),
      c = idx.getX(i + 2);
    split(coords.getX(a), coords.getY(a), coords.getX(b), coords.getY(b), coords.getX(c), coords.getY(c), 3);
  }
  flat.dispose();
  const shell = new T.BufferGeometry(),
    p = new T.Float32BufferAttribute(vertices, 3),
    uv = [],
    normals = [];
  const normal = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i);
    uv.push(0.5 + 2 * x, 0.5 + 2 * y);
    normal
      .set(depth(x - 0.001, y) - depth(x + 0.001, y), depth(x, y - 0.001) - depth(x, y + 0.001), 0.002)
      .normalize();
    normals.push(normal.x, normal.y, normal.z);
  }
  shell.setAttribute('position', p);
  shell.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  shell.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  const plate = new T.Mesh(shell, material);
  plate.castShadow = true;
  group.add(plate);
  const smile = new T.Mesh(
    taper([
      [-0.065, -0.085, depth(0.065, -0.085), 0.002],
      [0, -0.11, depth(0, -0.11) + 0.003, 0.007],
      [0.065, -0.085, depth(0.065, -0.085), 0.002],
    ]),
    red,
  );
  const inlay = new T.Mesh(
    taper([
      [0.17, 0.09, depth(0.17, 0.09), 0.002],
      [0.15, 0.06, depth(0.15, 0.06) + 0.002, 0.003],
      [0.167, 0.02, depth(0.167, 0.02) + 0.002, 0.002],
      [0.16, -0.012, depth(0.16, -0.012) + 0.002, 0.001],
    ]),
    brass,
  );
  group.add(smile, inlay);
  return { group, smile };
}
