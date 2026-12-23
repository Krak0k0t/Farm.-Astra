import * as THREE from 'three';
import { GuidanceIconKind, GuidanceTargetSpec, isTargetPointOnScreen } from '../game/guidance';
import type { ProceduralTextureSet } from './textures';

export interface GuidanceWorldTarget {
  key: string;
  position: THREE.Vector3;
  ringRadius: number;
  iconHeight: number;
}

export interface GuidanceRig {
  update: (params: {
    enabled: boolean;
    playing: boolean;
    inInterior: boolean;
    elapsed: number;
    playerPos: THREE.Vector3;
    camera: THREE.Camera;
    activeTargets: GuidanceTargetSpec[];
    resolveWorldTarget: (spec: GuidanceTargetSpec) => GuidanceWorldTarget | null;
  }) => {
    highlightCount: number;
    pointerVisible: boolean;
    pointerTargetKey: string;
  };
  dispose: () => void;
}

/**
 * Draws a cached 128x128 pastel medallion icon (beige, soft gold, muted sage/teal).
 * Strictly avoids red colors and exclamation marks.
 */
function createPastelIconTexture(kind: GuidanceIconKind): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Soft pastel parchment medallion
  ctx.clearRect(0, 0, 128, 128);
  ctx.save();
  ctx.beginPath();
  ctx.arc(64, 64, 48, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(12, 22, 22, 0.83)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#c89b52';
  ctx.stroke();

  // Inner delicate dashed stitch ring
  ctx.beginPath();
  ctx.arc(64, 64, 40, 0, Math.PI * 2);
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(138, 102, 66, 0.45)';
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'sprout') {
    // Muted sage leaf sprout
    ctx.strokeStyle = '#e9c987';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(64, 88);
    ctx.quadraticCurveTo(64, 64, 64, 52);
    ctx.stroke();

    ctx.fillStyle = '#eed095';
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.quadraticCurveTo(38, 58, 38, 38);
    ctx.quadraticCurveTo(56, 38, 64, 58);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(64, 56);
    ctx.quadraticCurveTo(90, 50, 90, 32);
    ctx.quadraticCurveTo(72, 32, 64, 52);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'droplet') {
    // Soft pond-blue/teal water droplet
    ctx.fillStyle = '#7db0ba';
    ctx.strokeStyle = '#4e7982';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(64, 30);
    ctx.quadraticCurveTo(90, 64, 86, 80);
    ctx.arc(64, 78, 22, 0.12, Math.PI - 0.12, false);
    ctx.quadraticCurveTo(38, 64, 64, 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 252, 244, 0.72)';
    ctx.beginPath();
    ctx.ellipse(55, 72, 4.5, 9, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'grain') {
    // Soft warm-gold wheat/grain stalk for feeder
    ctx.strokeStyle = '#9c7233';
    ctx.fillStyle = '#dfb563';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(64, 92);
    ctx.lineTo(64, 36);
    ctx.stroke();

    for (let i = 0; i < 3; i++) {
      const y = 72 - i * 15;
      ctx.beginPath();
      ctx.ellipse(52, y, 10, 5.5, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(76, y, 10, 5.5, 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (kind === 'yarn') {
    // Soft beige-gold & muted-sage yarn ball with knitting needles (zero red!)
    ctx.strokeStyle = '#7a522d';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(36, 90);
    ctx.lineTo(92, 34);
    ctx.moveTo(36, 38);
    ctx.lineTo(90, 90);
    ctx.stroke();

    ctx.fillStyle = '#e5c687';
    ctx.strokeStyle = '#8b6331';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(64, 66, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#6c8f68';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(60, 64, 15, -0.7, 1.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(68, 68, 13, 2.2, 4.6);
    ctx.stroke();
  } else if (kind === 'fish') {
    // Soft muted-teal pond minnow
    ctx.fillStyle = '#78a5ad';
    ctx.strokeStyle = '#476e75';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(58, 64, 24, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(80, 64);
    ctx.lineTo(96, 51);
    ctx.lineTo(96, 77);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f7eedb';
    ctx.beginPath();
    ctx.arc(46, 61, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Soft sage chat leaf bubble
    ctx.fillStyle = '#d8e4cf';
    ctx.strokeStyle = '#e9c987';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.roundRect(36, 40, 56, 38, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e9c987';
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.arc(64 + dx, 59, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Cozy wooden crate and copper watering can resting beside the garden beds.
 */
export function createYardWateringCanProp(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();

  const crateMat = new THREE.MeshStandardMaterial({
    color: 0x9c744c,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughness: 0.82,
  });
  const copperMat = new THREE.MeshPhysicalMaterial({
    color: 0xc98a5b,
    roughness: 0.34,
    metalness: 0.55,
    clearcoat: 0.25,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9b366,
    roughness: 0.3,
    metalness: 0.72,
  });

  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.26, 0.38), crateMat);
  crate.position.y = 0.13;
  crate.castShadow = true;
  crate.receiveShadow = true;
  const slatGeo = new THREE.BoxGeometry(0.46, 0.045, 0.03);
  [-0.19, 0.19].forEach((sz) => {
    [0.06, 0.2].forEach((sy) => {
      const slat = new THREE.Mesh(slatGeo, crateMat);
      slat.position.set(0, sy, sz);
      g.add(slat);
    });
  });

  const canBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.23, 14),
    copperMat
  );
  canBody.position.set(0, 0.375, 0);
  canBody.castShadow = true;

  const canRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.012, 6, 16),
    brassMat
  );
  canRim.rotation.x = Math.PI / 2;
  canRim.position.set(0, 0.49, 0);

  const canHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.1, 0.013, 6, 14, Math.PI * 1.15),
    copperMat
  );
  canHandle.position.set(0, 0.44, -0.08);
  canHandle.rotation.y = Math.PI / 2;

  const canSpout = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.032, 0.26, 10),
    copperMat
  );
  canSpout.position.set(0, 0.41, 0.18);
  canSpout.rotation.x = 0.88;
  canSpout.castShadow = true;

  const spoutCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.034, 0.008, 6, 12),
    brassMat
  );
  spoutCollar.position.set(0, 0.34, 0.105);
  spoutCollar.rotation.x = 0.88 - Math.PI / 2;

  const roseHead = new THREE.Mesh(
    new THREE.ConeGeometry(0.048, 0.055, 10),
    brassMat
  );
  roseHead.position.set(0, 0.49, 0.29);
  roseHead.rotation.x = -0.65;

  g.add(crate, canBody, canRim, canHandle, canSpout, spoutCollar, roseHead);
  return g;
}

/**
 * Low cedar grain feed trough outside the chicken coop.
 */
export function createCoopFeederProp(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xa67e53,
    map: tex.woodColor,
    normalMap: tex.woodNormal,
    roughness: 0.84,
  });
  const grainMat = new THREE.MeshStandardMaterial({
    color: 0xe6c87a,
    roughness: 0.78,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.3), woodMat);
  base.position.y = 0.1;
  base.castShadow = true;
  base.receiveShadow = true;

  const legGeo = new THREE.BoxGeometry(0.055, 0.24, 0.34);
  [-0.36, 0.36].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, woodMat);
    leg.position.set(lx, 0.12, 0);
    leg.castShadow = true;
    g.add(leg);
  });

  const perchDowel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, 0.78, 8),
    woodMat
  );
  perchDowel.rotation.z = Math.PI / 2;
  perchDowel.position.y = 0.235;
  perchDowel.castShadow = true;

  const grainMound = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.12, 0.64, 8),
    grainMat
  );
  grainMound.rotation.z = Math.PI / 2;
  grainMound.scale.set(0.6, 1, 0.9);
  grainMound.position.y = 0.16;

  g.add(base, perchDowel, grainMound);
  return g;
}

/**
 * Builds and manages pastel object highlights, floating icons, and off-screen firefly/dot pointer.
 */
export function createGuidanceVisualRig(scene: THREE.Scene): GuidanceRig {
  const iconTextures: Record<GuidanceIconKind, THREE.CanvasTexture> = {
    sprout: createPastelIconTexture('sprout'),
    droplet: createPastelIconTexture('droplet'),
    grain: createPastelIconTexture('grain'),
    yarn: createPastelIconTexture('yarn'),
    fish: createPastelIconTexture('fish'),
    chat: createPastelIconTexture('chat'),
  };

  const ringGeo = new THREE.RingGeometry(0.84, 1.0, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const innerRingGeo = new THREE.RingGeometry(0.68, 0.74, 32);
  innerRingGeo.rotateX(-Math.PI / 2);

  const MAX_SLOTS = 8;
  const slots: Array<{
    group: THREE.Group;
    ring: THREE.Mesh;
    innerRing: THREE.Mesh;
    ringMat: THREE.MeshBasicMaterial;
    sprite: THREE.Sprite;
    spriteMat: THREE.SpriteMaterial;
  }> = [];

  for (let i = 0; i < MAX_SLOTS; i++) {
    const group = new THREE.Group();
    group.visible = false;

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xe6c97a,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.065;
    const innerRing = new THREE.Mesh(innerRingGeo, ringMat);
    innerRing.position.y = 0.068;

    const spriteMat = new THREE.SpriteMaterial({
      map: iconTextures.sprout,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(0.49, 0.49, 1);
    sprite.position.y = 1.65;
    sprite.renderOrder = 25;

    group.add(ring, innerRing, sprite);
    scene.add(group);
    slots.push({ group, ring, innerRing, ringMat, sprite, spriteMat });
  }

  // Pastel ground dotted path (7 dots) + 3 drifting pastel fireflies
  const DOT_COUNT = 7;
  const dotGeo = new THREE.SphereGeometry(0.085, 10, 8);
  const dotMat = new THREE.MeshBasicMaterial({
    color: 0xf4dfa2,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const pathDots: THREE.Mesh[] = [];
  for (let i = 0; i < DOT_COUNT; i++) {
    const dot = new THREE.Mesh(dotGeo, dotMat);
    dot.scale.set(1, 0.35, 1);
    dot.visible = false;
    scene.add(dot);
    pathDots.push(dot);
  }

  const FIREFLY_COUNT = 3;
  const fireflyGeo = new THREE.SphereGeometry(0.068, 10, 8);
  const fireflyHaloGeo = new THREE.SphereGeometry(0.145, 10, 8);
  const fireflyMatGold = new THREE.MeshBasicMaterial({
    color: 0xf9eaab,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const fireflyMatSage = new THREE.MeshBasicMaterial({
    color: 0xcbe5b3,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
  });
  const fireflyHaloMat = new THREE.MeshBasicMaterial({
    color: 0xf9e69f,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const fireflies: THREE.Mesh[] = [];
  for (let i = 0; i < FIREFLY_COUNT; i++) {
    const ff = new THREE.Mesh(
      fireflyGeo,
      i === 1 ? fireflyMatSage : fireflyMatGold
    );
    const halo = new THREE.Mesh(fireflyHaloGeo, fireflyHaloMat);
    ff.add(halo);
    ff.visible = false;
    scene.add(ff);
    fireflies.push(ff);
  }

  const projVec = new THREE.Vector3();
  const nearestPos = new THREE.Vector3();
  let nearestKey = 'none';
  let wasActive = false;
  let wasPointerVisible = false;
  const statusOut = {
    highlightCount: 0,
    pointerVisible: false,
    pointerTargetKey: 'none',
  };

  return {
    update({
      enabled,
      playing,
      inInterior,
      elapsed,
      playerPos,
      camera,
      activeTargets,
      resolveWorldTarget,
    }) {
      if (!enabled || !playing || inInterior || activeTargets.length === 0) {
        if (wasActive) {
          for (let i = 0; i < slots.length; i++) slots[i].group.visible = false;
          wasActive = false;
        }
        if (wasPointerVisible) {
          for (let i = 0; i < pathDots.length; i++) pathDots[i].visible = false;
          for (let i = 0; i < fireflies.length; i++) fireflies[i].visible = false;
          wasPointerVisible = false;
        }
        statusOut.highlightCount = 0;
        statusOut.pointerVisible = false;
        statusOut.pointerTargetKey = 'none';
        return statusOut;
      }

      wasActive = true;
      camera.updateMatrixWorld();

      let usedSlots = 0;
      let anyTargetOnScreen = false;
      let hasNearest = false;
      let nearestDist = Infinity;

      for (let i = 0; i < activeTargets.length && usedSlots < MAX_SLOTS; i++) {
        const spec = activeTargets[i];
        const worldTarget = resolveWorldTarget(spec);
        if (!worldTarget) continue;

        const slot = slots[usedSlots++];
        slot.group.visible = true;
        slot.group.position.copy(worldTarget.position);

        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.4 + i * 0.9);
        const radiusScale = worldTarget.ringRadius * (0.95 + pulse * 0.09);
        slot.ring.scale.set(radiusScale, 1, radiusScale);
        const innerScale = worldTarget.ringRadius * (1.03 - pulse * 0.07);
        slot.innerRing.scale.set(innerScale, 1, innerScale);
        slot.ringMat.opacity = 0.36 + pulse * 0.34;
        slot.ringMat.color.setHex(
          spec.iconKind === 'sprout' || spec.iconKind === 'chat'
            ? 0x99ba8b
            : spec.iconKind === 'droplet' || spec.iconKind === 'fish'
              ? 0x8dbec4
              : 0xe7ca82
        );

        slot.spriteMat.map = iconTextures[spec.iconKind];
        slot.sprite.position.y =
          worldTarget.iconHeight + Math.sin(elapsed * 2.1 + i * 1.1) * 0.085;

        // Check if this active task object is currently visible on screen
        projVec
          .set(
            worldTarget.position.x,
            worldTarget.position.y + 0.65,
            worldTarget.position.z
          )
          .project(camera);
        if (isTargetPointOnScreen(projVec.x, projVec.y, projVec.z, 0.9)) {
          anyTargetOnScreen = true;
        }

        const dx = worldTarget.position.x - playerPos.x;
        const dz = worldTarget.position.z - playerPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < nearestDist) {
          nearestDist = dist;
          hasNearest = true;
          nearestPos.copy(worldTarget.position);
          nearestKey = worldTarget.key;
        }
      }

      for (let i = usedSlots; i < MAX_SLOTS; i++) {
        slots[i].group.visible = false;
      }

      // Direction Hint: only when NO active task object is currently on screen
      const showPointer = !anyTargetOnScreen && hasNearest && nearestDist > 1.8;
      if (showPointer) {
        wasPointerVisible = true;
        const dx = nearestPos.x - playerPos.x;
        const dz = nearestPos.z - playerPos.z;
        const dist = Math.max(0.01, Math.hypot(dx, dz));
        const dirX = dx / dist;
        const dirZ = dz / dist;
        const perpX = -dirZ;
        const perpZ = dirX;
        const span = Math.min(5.6, Math.max(2.4, dist - 1.1));

        dotMat.opacity = 0.45 + 0.25 * (0.5 + 0.5 * Math.sin(elapsed * 2.8));
        for (let i = 0; i < DOT_COUNT; i++) {
          const t = (i + 1) / (DOT_COUNT + 0.5);
          const stepDist = 1.05 + t * span;
          const dot = pathDots[i];
          dot.visible = true;
          dot.position.set(
            playerPos.x + dirX * stepDist,
            playerPos.y + 0.06,
            playerPos.z + dirZ * stepDist
          );
          const s = 0.72 + (1 - t) * 0.35;
          dot.scale.set(s, 0.35, s);
        }

        for (let i = 0; i < FIREFLY_COUNT; i++) {
          const ff = fireflies[i];
          ff.visible = true;
          const cycle = (elapsed * 0.42 + i / FIREFLY_COUNT) % 1;
          const travel = 1.1 + cycle * span;
          const sway = Math.sin(elapsed * 3.1 + i * 2.1) * 0.26;
          const bob = 0.78 + Math.sin(elapsed * 4.2 + i * 1.7) * 0.16;
          ff.position.set(
            playerPos.x + dirX * travel + perpX * sway,
            playerPos.y + bob,
            playerPos.z + dirZ * travel + perpZ * sway
          );
          const glowScale = 0.85 + Math.sin(elapsed * 5.0 + i) * 0.2;
          ff.scale.setScalar(glowScale);
        }

        statusOut.highlightCount = usedSlots;
        statusOut.pointerVisible = true;
        statusOut.pointerTargetKey = nearestKey;
        return statusOut;
      }

      if (wasPointerVisible) {
        for (let i = 0; i < pathDots.length; i++) pathDots[i].visible = false;
        for (let i = 0; i < fireflies.length; i++) fireflies[i].visible = false;
        wasPointerVisible = false;
      }
      statusOut.highlightCount = usedSlots;
      statusOut.pointerVisible = false;
      statusOut.pointerTargetKey = 'onscreen';
      return statusOut;
    },
    dispose() {
      ringGeo.dispose();
      innerRingGeo.dispose();
      dotGeo.dispose();
      dotMat.dispose();
      fireflyGeo.dispose();
      fireflyHaloGeo.dispose();
      fireflyMatGold.dispose();
      fireflyMatSage.dispose();
      fireflyHaloMat.dispose();
      for (const s of slots) {
        s.ringMat.dispose();
        s.spriteMat.dispose();
      }
      for (const tex of Object.values(iconTextures)) {
        tex.dispose();
      }
    },
  };
}
