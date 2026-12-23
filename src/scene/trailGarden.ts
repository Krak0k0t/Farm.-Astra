import * as T from 'three';
import type { ProceduralTextureSet } from './textures';

export function trailGarden(
  tex: ProceduralTextureSet,
  height: (x: number, z: number) => number,
) {
  const root = new T.Group();
  const wind = { value: 0 };
  const dusk = { value: 0 };
  const patches = [
    [1.64, 8.5],
    [-1.82, 10.6],
    [2.24, 7.25],
  ];
  function surface(color: number, glow = 0) {
    const mat = new T.MeshStandardMaterial({
      color,
      side: T.DoubleSide,
      normalMap: tex.porcelainNormal,
      normalScale: new T.Vector2(0.22, 0.22),
      roughnessMap: tex.woodRoughness,
      roughness: 0.84,
      emissive: glow,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.breeze = wind;
      shader.uniforms.dusk = dusk;
      shader.vertexShader =
        'attribute float rootLevel; uniform float breeze;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
        vec3 p = (instanceMatrix * vec4(transformed,1.)).xyz;
        float h = max(0.,p.y-rootLevel);
        float wave = sin(breeze*1.7+p.z*1.4-h*1.1) + .32*cos(breeze*3.2+p.x*2.);
        p.x += wave*h*h*.09;
        p.z += .035*h*h*sin(breeze+p.x);
        vec4 mvPosition = modelViewMatrix * vec4(p,1.);
        gl_Position = projectionMatrix * mvPosition;`,
        );
      shader.fragmentShader =
        'uniform float dusk;\n' +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
        totalEmissiveRadiance *= (.04 + dusk*.85);`,
        );
    };
    return mat;
  }
  const poses = patches.map(([x, z]) => {
    const pose = new T.Object3D();
    const transforms: T.Matrix4[] = [];
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i) * 0.16;
      const px = x + Math.sin(a) * r,
        pz = z + Math.cos(a) * r;
      pose.position.set(px, height(px, pz) - 0.025, pz);
      pose.rotation.y = a;
      if (x < 0) pose.rotation.x = 0.19 * Math.cos(a);
      pose.scale.setScalar(0.98 - i * 0.055);
      pose.updateMatrix();
      transforms.push(pose.matrix.clone());
    }
    return transforms;
  });
  const identity = [new T.Matrix4()];
  function plant(
    id: number,
    geometry: T.BufferGeometry,
    material: T.Material,
    parts = identity,
  ) {
    const roots = id < 0 ? poses.flat() : poses[id];
    const mesh = new T.InstancedMesh(
      geometry,
      material,
      roots.length * parts.length,
    );
    const tmp = new T.Matrix4();
    const levels = new Float32Array(mesh.count);
    roots.forEach((root, i) =>
      parts.forEach((part, j) => {
        const index = i * parts.length + j;
        levels[index] = root.elements[13];
        mesh.setMatrixAt(index, tmp.multiplyMatrices(root, part));
      }),
    );
    geometry.setAttribute(
      'rootLevel',
      new T.InstancedBufferAttribute(levels, 1),
    );
    mesh.computeBoundingSphere();
    mesh.boundingSphere!.radius += 0.2;
    mesh.matrixAutoUpdate = false;
    root.add(mesh);
  }
  const leaf = new T.Shape();
  leaf.moveTo(0, 0);
  leaf.bezierCurveTo(-0.09, 0.12, -0.04, 0.22, 0, 0.29);
  leaf.bezierCurveTo(0.065, 0.15, 0.055, 0.07, 0, 0);
  const base = new T.ExtrudeGeometry(leaf, {
    depth: 0.003,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
  });
  const foliage = surface(0x679844);
  const rosette = Array.from({ length: 6 }, (_, i) =>
    new T.Matrix4()
      .makeRotationY(i * 2.4)
      .multiply(new T.Matrix4().makeRotationX(0.65 + i * 0.13)),
  );
  plant(-1, base, foliage, rosette);
  const V = T.Vector3;
  function shoot(nodes: number[][], radius: number) {
    return new T.TubeGeometry(
      new T.CatmullRomCurve3(nodes.map(([x, y, z]) => new V(x, y, z))),
      24,
      radius,
      7,
      false,
    );
  }
  function sculpt(
    cols: number,
    rows: number,
    point: (u: number, v: number) => T.Vector3,
  ) {
    const geo = new T.PlaneGeometry(1, 1, cols, rows);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const v = point(
        (i % (cols + 1)) / cols,
        Math.floor(i / (cols + 1)) / rows,
      );
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  }
  // Campanula: fluted throat opens into five recurved points.
  plant(
    0,
    shoot(
      [
        [0, 0, 0],
        [-0.04, 0.31, 0],
        [0, 0.6, 0.03],
        [0.125, 0.67, 0.045],
        [0.175, 0.63, 0.05],
      ],
      0.011,
    ),
    foliage,
  );
  const bell = sculpt(50, 16, (u, t) => {
    const a = u * Math.PI * 2,
      lobe = Math.cos(5 * a);
    const r =
      0.011 +
      0.088 * Math.sin(t * 2.3) +
      (0.046 + 0.016 * lobe) * t ** 5 +
      0.006 * lobe * t;
    return new V(
      0.175 + 0.05 * t + r * Math.cos(a),
      0.636 - 0.19 * t - 0.037 * lobe * t ** 5 + 0.22 * r * Math.cos(a),
      0.05 + r * Math.sin(a),
    );
  });
  plant(0, bell, surface(0x958cea, 0x7168ee));
  const stamens = Array.from({ length: 5 }, (_, i) =>
    new T.Matrix4().makeTranslation(
      0.018 * Math.cos(i * 1.257),
      0,
      0.018 * Math.sin(i * 1.257),
    ),
  );
  plant(
    0,
    shoot(
      [
        [0.175, 0.62, 0.05],
        [0.21, 0.5, 0.05],
        [0.24, 0.407, 0.05],
      ],
      0.006,
    ),
    surface(0xffd65b, 0xffc450),
    stamens,
  );
  // Papaver: thin overlapping fans with pleats widening towards the rim.
  plant(
    1,
    shoot(
      [
        [0, 0, 0],
        [0.052, 0.22, 0.01],
        [0.014, 0.41, -0.025],
        [0, 0.535, 0],
      ],
      0.009,
    ),
    foliage,
  );
  const silk = sculpt(48, 14, (u, t) => {
    const a = (u - 0.5) * (1.25 + 0.72 * t),
      edge = Math.sin(9 * a + 0.38) * 0.004 + Math.sin(17 * a) * 0.0015;
    const r = 0.009 + 0.17 * t * (1 - 0.37 * (u - 0.5) ** 2) + edge * t;
    const fold = t * t * (0.041 + edge * 1.3 + 0.022 * Math.cos(a * 3));
    return new V(
      r * Math.cos(a),
      0.527 + fold + 0.015 * t + 0.025 * t * (u - 0.5),
      r * Math.sin(a),
    );
  });
  const petals = Array.from({ length: 5 }, (_, i) =>
    new T.Matrix4()
      .makeRotationY((i * 2 * Math.PI) / 5)
      .scale(new V(i % 2 ? 0.88 : 1, 1, 1)),
  );
  plant(1, silk, surface(0xf43a20, 0x741402), petals);
  const pod = sculpt(48, 12, (u, t) => {
    const a = 2 * Math.PI * u,
      r = 0.035 * Math.sin(t * Math.PI) ** 0.44 * (1 + 0.06 * Math.cos(a * 12));
    return new V(r * Math.cos(a), 0.516 + 0.085 * t, r * Math.sin(a));
  });
  plant(1, pod, surface(0x352338));
  const anther = shoot(
    [
      [0.023, 0.53, 0],
      [0.046, 0.56, 0],
      [0.05, 0.581, 0],
      [0.046, 0.586, 0],
    ],
    0.0038,
  );
  plant(
    1,
    anther,
    surface(0xffb42e),
    Array.from({ length: 21 }, (_, i) =>
      new T.Matrix4().makeRotationY((i * 2 * Math.PI) / 21),
    ),
  );
  // Fiddlehead: a tapered spiral rising from the same root as the side fronds.
  const curl = [
    [0, 0, 0],
    [-0.04, 0.24, 0.01],
    [-0.065, 0.46, 0],
  ];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36,
      a = Math.PI - t * Math.PI * 2.5,
      radius = 0.135 - 0.109 * t;
    curl.push([
      0.07 + radius * Math.cos(a),
      0.565 + radius * Math.sin(a),
      t * 0.045,
    ]);
  }
  const coil = new T.TubeGeometry(
    new T.CatmullRomCurve3(curl.map((p) => new V(...p))),
    96,
    0.014,
    9,
    false,
  );
  plant(2, coil, surface(0x94bb45));
  const frond = new T.CatmullRomCurve3([
    new V(),
    new V(0.08, 0.22, 0),
    new V(0.23, 0.4, 0),
    new V(0.41, 0.425, 0),
  ]);
  const spokes = Array.from({ length: 3 }, (_, j) =>
    new T.Matrix4().makeRotationY((j * Math.PI * 2) / 3),
  );
  plant(2, new T.TubeGeometry(frond, 24, 0.006, 6, false), foliage, spokes);
  const pinna = sculpt(8, 10, (u, t) => {
    const w = Math.sin(t * Math.PI) ** 0.8 * (1 + 0.12 * Math.cos(24 * t)),
      side = 2 * u - 1;
    return new V(
      0.044 * t + side * 0.022 * w,
      0.03 * Math.sin(t * 2.55) - 0.009 * Math.abs(side) * w,
      0.113 * t,
    );
  });
  const pairs: T.Matrix4[] = [];
  for (const spoke of spokes)
    for (let n = 0; n < 10; n++)
      for (const side of [-1, 1]) {
        const t = 0.24 + n * 0.077 + (side === 1 ? 0.021 : 0),
          anchor = frond.getPointAt(t);
        const slope = frond.getTangentAt(t),
          size = 1.28 - 0.88 * t * t;
        const local = new T.Matrix4().makeRotationZ(
          Math.atan2(slope.y, slope.x),
        );
        local.scale(new V(size, size, size * side)).setPosition(anchor);
        pairs.push(new T.Matrix4().multiplyMatrices(spoke, local));
      }
  plant(2, pinna, surface(0x60a84c), pairs);
  return {
    root,
    update(time: number, evening: boolean, winter: boolean) {
      root.visible = !winter;
      wind.value = time;
      dusk.value = evening ? 1 : 0;
    },
  };
}
