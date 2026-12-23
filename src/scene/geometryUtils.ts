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
    if (!mesh.isMesh || Array.isArray(mesh.material) || !mesh.geometry) {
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
    if (geo.getAttribute('tangent')) {
      geo.deleteAttribute('tangent');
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
