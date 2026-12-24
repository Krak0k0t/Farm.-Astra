import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Merges static non-excluded Mesh children inside a group by shared Material instance
 * via BufferGeometryUtils.mergeGeometries to cut draw calls cleanly while preserving
 * shadows, transforms, and PBR materials.
 */
export function mergeStaticGroupByMaterial(
  root: THREE.Group,
  excludeObjects: Set<THREE.Object3D> = new Set()
): THREE.Group {
  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const relMatrix = new THREE.Matrix4();

  const buckets = new Map<
    THREE.Material,
    { geos: THREE.BufferGeometry[]; castShadow: boolean; receiveShadow: boolean }
  >();
  const toRemove: THREE.Mesh[] = [];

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

    relMatrix.multiplyMatrices(rootInv, mesh.matrixWorld);
    geo.applyMatrix4(relMatrix);

    const existing = buckets.get(mesh.material);
    if (existing) {
      existing.geos.push(geo);
      existing.castShadow = existing.castShadow || mesh.castShadow;
      existing.receiveShadow = existing.receiveShadow || mesh.receiveShadow;
    } else {
      buckets.set(mesh.material, {
        geos: [geo],
        castShadow: mesh.castShadow,
        receiveShadow: mesh.receiveShadow,
      });
    }
    toRemove.push(mesh);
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
      for (let i = 0; i < toRemove.length; i++) {
        if (toRemove[i].material === mat) replaceableMeshes.add(toRemove[i]);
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
  extraExclude: Iterable<THREE.Object3D> = []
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
    mergeStaticGroupByMaterial(grp, exclude);
  }

  return root;
}
