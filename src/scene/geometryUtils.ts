import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface StaticMergeOptions {
  /** Also merge untextured, non-emissive opaque solid-color meshes by baking material.color into vertex colors. */
  bakeSolidColors?: boolean;
  /** Materials whose properties (e.g. color/emissive) are mutated dynamically at runtime and must stay separate. */
  excludeMaterials?: Set<THREE.Material>;
}

/**
 * Merges static non-excluded Mesh children inside a group by shared Material instance
 * (and optionally merges untextured solid-color opaque materials via vertex-color baking)
 * via BufferGeometryUtils.mergeGeometries to cut draw calls cleanly while preserving
 * shadows, transforms, and PBR materials.
 */
export function mergeStaticGroupByMaterial(
  root: THREE.Group,
  excludeObjects: Set<THREE.Object3D> = new Set(),
  options: StaticMergeOptions = {}
): THREE.Group {
  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const relMatrix = new THREE.Matrix4();
  const { bakeSolidColors = false, excludeMaterials } = options;

  // Shared baked vertex-color materials (matte vs glossy) created lazily only if needed
  const bakedMatCache = new Map<string, THREE.MeshStandardMaterial>();
  const getBakedMaterial = (src: THREE.Material): THREE.MeshStandardMaterial | null => {
    if (!bakeSolidColors) return null;
    if (excludeMaterials?.has(src)) return null;
    if (
      src.transparent ||
      src.alphaTest > 0 ||
      src.side !== THREE.FrontSide ||
      src.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile
    ) {
      return null;
    }
    const std = src as THREE.MeshStandardMaterial & { color?: THREE.Color; emissive?: THREE.Color };
    if (!std.color) return null;
    if (std.map || std.normalMap || std.roughnessMap || std.metalnessMap || std.alphaMap || std.aoMap || std.emissiveMap) {
      return null;
    }
    if (std.emissive && (std.emissive.r > 0.001 || std.emissive.g > 0.001 || std.emissive.b > 0.001)) {
      return null;
    }
    const rough = typeof std.roughness === 'number' ? std.roughness : 0.85;
    const metal = typeof std.metalness === 'number' ? std.metalness : 0.0;
    const roughBin = rough < 0.45 ? 'gloss' : 'matte';
    const metalBin = metal > 0.35 ? 'metal' : 'dielectric';
    const key = `${roughBin}:${metalBin}`;
    let baked = bakedMatCache.get(key);
    if (!baked) {
      baked = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        roughness: roughBin === 'gloss' ? 0.32 : 0.82,
        metalness: metalBin === 'metal' ? 0.65 : 0.04,
      });
      bakedMatCache.set(key, baked);
    }
    return baked;
  };

  const buckets = new Map<
    THREE.Material,
    { geos: THREE.BufferGeometry[]; castShadow: boolean; receiveShadow: boolean; srcMeshes: THREE.Mesh[] }
  >();

  root.traverse((obj) => {
    if (!obj.visible || excludeObjects.has(obj)) return;
    // Skip descendants of excluded or hidden subtrees
    let p: THREE.Object3D | null = obj.parent;
    while (p && p !== root) {
      if (!p.visible || excludeObjects.has(p)) return;
      p = p.parent;
    }

    const mesh = obj as THREE.Mesh;
    if (
      !mesh.isMesh ||
      (mesh as THREE.InstancedMesh).isInstancedMesh ||
      (mesh as THREE.SkinnedMesh).isSkinnedMesh ||
      (mesh.morphTargetInfluences && mesh.morphTargetInfluences.length > 0) ||
      Array.isArray(mesh.material) ||
      !mesh.geometry
    ) {
      return;
    }

    let geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    if (!geo.getAttribute('normal')) {
      geo.computeVertexNormals();
    }
    if (!geo.getAttribute('uv')) {
      const count = geo.getAttribute('position').count;
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    // Keep a consistent attribute schema across merged meshes so mergeGeometries succeeds cleanly
    for (const attrName of Object.keys(geo.attributes)) {
      if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv' && attrName !== 'color') {
        geo.deleteAttribute(attrName);
      }
    }

    const bakedMat = getBakedMaterial(mesh.material);
    const targetMat = bakedMat ?? mesh.material;
    if (bakedMat) {
      const srcColor = (mesh.material as THREE.MeshStandardMaterial).color;
      const cnt = geo.getAttribute('position').count;
      const existingColor = geo.getAttribute('color') as THREE.BufferAttribute | undefined;
      const arr = new Float32Array(cnt * 3);
      if (existingColor) {
        for (let ci = 0; ci < cnt; ci++) {
          arr[ci * 3] = existingColor.getX(ci) * srcColor.r;
          arr[ci * 3 + 1] = existingColor.getY(ci) * srcColor.g;
          arr[ci * 3 + 2] = existingColor.getZ(ci) * srcColor.b;
        }
      } else {
        for (let ci = 0; ci < cnt; ci++) {
          arr[ci * 3] = srcColor.r;
          arr[ci * 3 + 1] = srcColor.g;
          arr[ci * 3 + 2] = srcColor.b;
        }
      }
      geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    }

    relMatrix.multiplyMatrices(rootInv, mesh.matrixWorld);
    geo.applyMatrix4(relMatrix);

    const existing = buckets.get(targetMat);
    if (existing) {
      existing.geos.push(geo);
      existing.castShadow = existing.castShadow || mesh.castShadow;
      existing.receiveShadow = existing.receiveShadow || mesh.receiveShadow;
      existing.srcMeshes.push(mesh);
    } else {
      buckets.set(targetMat, {
        geos: [geo],
        castShadow: mesh.castShadow,
        receiveShadow: mesh.receiveShadow,
        srcMeshes: [mesh],
      });
    }
  });

  // Build merged meshes; only replace meshes if merging succeeds cleanly for a bucket
  const replaceableMeshes = new Set<THREE.Mesh>();
  const mergedMeshes: THREE.Mesh[] = [];

  for (const [mat, bucket] of buckets.entries()) {
    if (bucket.geos.length < 2) {
      for (let i = 0; i < bucket.geos.length; i++) bucket.geos[i].dispose();
      continue;
    }
    // Harmonize optional vertex color attribute across all geometries in the bucket
    const hasAnyColor = bucket.geos.some((g) => Boolean(g.getAttribute('color')));
    if (hasAnyColor) {
      for (let i = 0; i < bucket.geos.length; i++) {
        const g = bucket.geos[i];
        if (!g.getAttribute('color')) {
          const cnt = g.getAttribute('position').count;
          const arr = new Float32Array(cnt * 3);
          arr.fill(1);
          g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
        }
      }
    }
    const merged = mergeGeometries(bucket.geos, false);
    for (let i = 0; i < bucket.geos.length; i++) bucket.geos[i].dispose();
    if (merged) {
      const m = new THREE.Mesh(merged, mat);
      m.castShadow = bucket.castShadow;
      m.receiveShadow = bucket.receiveShadow;
      mergedMeshes.push(m);
      for (let i = 0; i < bucket.srcMeshes.length; i++) {
        replaceableMeshes.add(bucket.srcMeshes[i]);
      }
    }
  }

  // Track geometries still used by non-replaced meshes so shared BufferGeometries aren't disposed early
  const retainedGeos = new Set<THREE.BufferGeometry>();
  root.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.isMesh && m.geometry && !replaceableMeshes.has(m)) {
      retainedGeos.add(m.geometry);
    }
  });

  const disposedSrcGeos = new Set<THREE.BufferGeometry>();
  for (const src of replaceableMeshes) {
    src.parent?.remove(src);
    if (!retainedGeos.has(src.geometry) && !disposedSrcGeos.has(src.geometry)) {
      disposedSrcGeos.add(src.geometry);
      src.geometry.dispose();
    }
  }
  for (let i = 0; i < mergedMeshes.length; i++) {
    root.add(mergedMeshes[i]);
  }

  return root;
}

/**
 * Bone-safe hierarchical static mesh merger for articulated character/animal rigs.
 * Collects every Object3D referenced on the rig object (pivots, morph meshes, visibility toggles)
 * and merges static sub-meshes by shared material INSIDE each individual bone/group while
 * excluding all child bones/pivots so every animation, cloth solver, and toggle works identically.
 */
export function mergeRigHierarchyByMaterial(
  rig: object,
  root: THREE.Group,
  extraExclude: Iterable<THREE.Object3D> = [],
  options: StaticMergeOptions = { bakeSolidColors: true }
): THREE.Group {
  const animated = new Set<THREE.Object3D>(extraExclude);
  const visited = new Set<unknown>();

  const collect = (val: unknown) => {
    if (!val || typeof val !== 'object' || visited.has(val)) return;
    visited.add(val);
    if ((val as THREE.Object3D).isObject3D) {
      animated.add(val as THREE.Object3D);
      return;
    }
    if (Array.isArray(val)) {
      for (let i = 0; i < val.length; i++) collect(val[i]);
      return;
    }
    // Only recurse into plain record containers (e.g. FoxLegRig)
    const proto = Object.getPrototypeOf(val);
    if (proto === Object.prototype || proto === null) {
      for (const v of Object.values(val as Record<string, unknown>)) collect(v);
    }
  };
  collect(rig);

  // Merge inside every Group bone (plus root), excluding all other animated objects
  const groupsToMerge: THREE.Group[] = [];
  if (root.isGroup) groupsToMerge.push(root);
  for (const obj of animated) {
    if (obj !== root && (obj as THREE.Group).isGroup) {
      groupsToMerge.push(obj as THREE.Group);
    }
  }

  for (let i = 0; i < groupsToMerge.length; i++) {
    const grp = groupsToMerge[i];
    const exclude = new Set<THREE.Object3D>();
    for (const a of animated) {
      if (a !== grp) exclude.add(a);
    }
    mergeStaticGroupByMaterial(grp, exclude, options);
  }

  return root;
}

/**
 * Creates a low-draw-call merged static proxy clone of an articulated rig's bodyPivot
 * for distant rendering (> threshold meters from camera).
 * Toggling `bodyPivot.visible = !useProxy; proxy.visible = useProxy;` inside `rig.group`
 * inherits world position/yaw automatically with zero per-frame matrix work.
 */
export function createMergedLodProxy(sourceGroup: THREE.Group): THREE.Group {
  sourceGroup.updateMatrixWorld(true);
  const proxy = sourceGroup.clone(true);
  proxy.name = `${sourceGroup.name || 'rig'}_lod_proxy`;
  proxy.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.morphTargetInfluences) {
      m.geometry = m.geometry.clone();
      m.geometry.morphAttributes = {};
      m.morphTargetInfluences = undefined;
      m.morphTargetDictionary = undefined;
    }
  });
  mergeStaticGroupByMaterial(proxy, new Set(), { bakeSolidColors: true });
  proxy.visible = false;
  return proxy;
}
