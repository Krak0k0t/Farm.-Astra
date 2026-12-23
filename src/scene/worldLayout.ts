export interface WorldBoundsConfig {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  groundRadius: number;
  skyRadius: number;
  homesteadFlatRadius: number;
}

export const WORLD_BOUNDS: WorldBoundsConfig = {
  minX: -64,
  maxX: 64,
  minZ: -60,
  maxZ: 62,
  groundRadius: 215,
  skyRadius: 265,
  homesteadFlatRadius: 21.5,
};

export interface OuterLandmarkDef {
  id: 'windmill' | 'old_well' | 'brook_bridge' | 'stone_cairn' | 'cedar_dock' | 'watch_ridge';
  x: number;
  z: number;
  padRadius: number;
  elevation: number;
}

export const OUTER_LANDMARKS: readonly OuterLandmarkDef[] = [
  { id: 'windmill', x: -28, z: -30, padRadius: 7.2, elevation: 1.55 },
  { id: 'old_well', x: -36, z: 8, padRadius: 5.5, elevation: 1.05 },
  { id: 'brook_bridge', x: 33, z: 12, padRadius: 4.8, elevation: 0.0 },
  { id: 'stone_cairn', x: -18, z: 30, padRadius: 5.2, elevation: 0.85 },
  { id: 'cedar_dock', x: 35.5, z: 36.5, padRadius: 5.6, elevation: 0.04 },
  { id: 'watch_ridge', x: -46, z: -16, padRadius: 6.0, elevation: 2.15 },
] as const;

export const ORCHARD_POS = { x: 28, z: -26, padRadius: 7.5, elevation: 1.15 } as const;
export const POST_OFFICE_POS = { x: -2.75, z: 17.2, interactX: -1.5, interactZ: 17.2 } as const;
export const BUS_STOP_POS = { x: 2.4, z: 17.5 } as const;

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 === edge0) return x < edge0 ? 0 : 1;
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Center X of the serpentine eastern meadow brook as a function of Z.
 */
export function getEasternBrookCenterX(z: number): number {
  return 33.0 + Math.sin((z - 12) * 0.08) * 3.1;
}

/**
 * Pure deterministic terrain height field for Silent Farm's expanded countryside.
 * Guarantees strictly y = 0 inside the central homestead (r <= 21.5m), southern bus lane,
 * and flattened landmark pads so all Days 1-21 props and camera targets sit cleanly.
 */
export function getMeadowTerrainHeight(x: number, z: number): number {
  const distFromCenter = Math.hypot(x, z);
  if (distFromCenter <= WORLD_BOUNDS.homesteadFlatRadius) {
    return 0;
  }

  // Keep the southern country lane to the bus stop flat at y = 0
  const roadDist = Math.abs(x);
  if (roadDist <= 4.4 && z >= 8 && z <= 32) {
    return 0;
  }

  // Smooth ramp up from flat homestead edge
  const outerBlend = smoothstep(WORLD_BOUNDS.homesteadFlatRadius, 31.0, distFromCenter);

  // Rolling countryside hills around the expanded perimeter (out to +-64m)
  let hill =
    (Math.sin(x * 0.055 + 0.4) * Math.cos(z * 0.048 - 0.3) * 1.35 +
      Math.sin((x + z) * 0.036) * 1.1 +
      Math.max(0, distFromCenter - 44) * 0.068) *
    outerBlend;

  // Flatten slightly around southern road sides
  if (z >= 8 && z <= 34 && roadDist < 8.5) {
    const roadBlend = smoothstep(4.4, 8.5, roadDist);
    hill *= roadBlend;
  }

  // Smoothly blend landmark pads to crisp flat resting levels
  for (let i = 0; i < OUTER_LANDMARKS.length; i++) {
    const lm = OUTER_LANDMARKS[i];
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < lm.padRadius + 6.0) {
      const padBlend = 1 - smoothstep(lm.padRadius * 0.68, lm.padRadius + 6.0, d);
      hill = hill * (1 - padBlend) + lm.elevation * padBlend;
    }
  }

  // Apple orchard plateau
  const orchardDist = Math.hypot(x - ORCHARD_POS.x, z - ORCHARD_POS.z);
  if (orchardDist < ORCHARD_POS.padRadius + 6.5) {
    const oBlend = 1 - smoothstep(ORCHARD_POS.padRadius * 0.68, ORCHARD_POS.padRadius + 6.5, orchardDist);
    hill = hill * (1 - oBlend) + ORCHARD_POS.elevation * oBlend;
  }

  // Eastern brook channel carving across z in [-40..46] into Cedar Dock cove
  if (z >= -40 && z <= 46) {
    const brookX = getEasternBrookCenterX(z);
    const dx = Math.abs(x - brookX);
    if (dx < 4.2) {
      const channelFactor = 1 - smoothstep(1.3, 4.2, dx);
      const endFade = smoothstep(-40, -28, z) * (1 - smoothstep(37, 46, z));
      const carvedTarget = -0.44;
      hill = hill * (1 - channelFactor * endFade) + carvedTarget * (channelFactor * endFade);
    }
  }

  // Cedar Dock cove shallow basin around (39.5, 36.5) with dry timber pier approach at (35.5, 36.5)
  const dockCoveDist = Math.hypot((x - 40.2) / 4.2, (z - 36.5) / 3.8);
  if (dockCoveDist < 1.35) {
    const coveBlend = 1 - smoothstep(0.6, 1.35, dockCoveDist);
    hill = hill * (1 - coveBlend) + -0.42 * coveBlend;
  }

  // Arched footbridge deck lift when standing squarely over the bridge crossing (33, 12)
  const dxBridge = Math.abs(x - 33.0);
  const dzBridge = Math.abs(z - 12.0);
  if (dxBridge <= 3.1 && dzBridge <= 1.25) {
    const archT = 1 - Math.min(1, dxBridge / 3.1);
    const bridgeDeckY = 0.08 + archT * archT * 0.42;
    return Math.max(hill, bridgeDeckY);
  }

  // Dry cedar dock boardwalk planks extending over the eastern cove edge
  if (x >= 34.4 && x <= 39.2 && Math.abs(z - 36.5) <= 1.15) {
    return Math.max(hill, 0.22);
  }

  return Math.max(-0.5, hill);
}

/**
 * Checks whether world coordinate (x, z) lies inside swim-depth meadow water
 * (either the central farm pond, expanded eastern stone brook, or outer cedar cove).
 */
export function isInMeadowWater(x: number, z: number): boolean {
  const pondDistNorm = Math.hypot((x - 7.6) / 3.15, (z - 4.6) / 2.45);
  if (pondDistNorm < 0.94) return true;

  // Standing on the cedar dock jetty keeps boots dry
  if (x >= 34.4 && x <= 39.2 && Math.abs(z - 36.5) <= 1.15) {
    return false;
  }

  if (Math.hypot((x - 40.2) / 3.8, (z - 36.5) / 3.4) < 0.9) {
    return true;
  }

  if (z >= -34 && z <= 40) {
    // Stepping across the wooden bridge keeps boots dry!
    if (Math.abs(x - 33.0) <= 3.1 && Math.abs(z - 12.0) <= 1.25) {
      return false;
    }
    const brookX = getEasternBrookCenterX(z);
    if (Math.abs(x - brookX) <= 1.9) {
      return true;
    }
  }
  return false;
}

export interface TerrainSlopeAngles {
  forwardSlopePitch: number;
  lateralRoll: number;
}

/**
 * Computes terrain pitch along an actor's heading (`yaw`) and lateral bank across their feet
 * so characters lean naturally uphill/downhill and roll gently across ridges while staying crisp at 0 on flat ground.
 */
export function computeTerrainSlopeAngles(
  x: number,
  z: number,
  yaw: number,
  eps = 0.45,
  out?: TerrainSlopeAngles
): TerrainSlopeAngles {
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  const hFront = getMeadowTerrainHeight(x + fwdX * eps, z + fwdZ * eps);
  const hBack = getMeadowTerrainHeight(x - fwdX * eps, z - fwdZ * eps);
  const hRight = getMeadowTerrainHeight(x + rightX * eps, z + rightZ * eps);
  const hLeft = getMeadowTerrainHeight(x - rightX * eps, z - rightZ * eps);

  const span = Math.max(0.2, eps * 2);
  // Positive slope uphill tilts torso slightly forward (+X), downhill tilts slightly back
  const rawPitch = Math.atan2(hFront - hBack, span);
  const rawRoll = Math.atan2(hLeft - hRight, span);
  const forwardSlopePitch = Math.max(-0.36, Math.min(0.36, rawPitch));
  const lateralRoll = Math.max(-0.26, Math.min(0.26, rawRoll));
  if (out) {
    out.forwardSlopePitch = forwardSlopePitch;
    out.lateralRoll = lateralRoll;
    return out;
  }
  return { forwardSlopePitch, lateralRoll };
}

/**
 * Deterministic per-vertex biome tint [r, g, b] for the meadow ground mesh (zero extra draw calls):
 * blends warm loam around homestead paths & landmark pads, lush mossy emerald along the brook/pond,
 * sunlit orchard clover warmth, and cool heather horizon beyond outer bounds.
 */
export function computeMeadowGroundTint(
  x: number,
  z: number,
  out?: [number, number, number]
): [number, number, number] {
  // Base meadow sage-green tint
  let r = 0.94;
  let g = 1.0;
  let b = 0.91;

  // Warm compacted loam along southern gravel lane, Post Office / Bus Stop apron & barnyard
  const laneDist = Math.abs(x);
  if (z >= -8 && z <= 28 && laneDist < 4.5) {
    const laneMask = 1 - smoothstep(1.4, 4.5, laneDist);
    r += laneMask * 0.12;
    g += laneMask * 0.02;
    b -= laneMask * 0.09;
  }
  const postPadDist = Math.hypot(x - POST_OFFICE_POS.x, z - POST_OFFICE_POS.z);
  if (postPadDist < 3.2) {
    const padGlow = 1 - smoothstep(1.1, 3.2, postPadDist);
    r += padGlow * 0.07;
    g += padGlow * 0.015;
    b -= padGlow * 0.05;
  }

  // Damp moss & cool mineral banks near pond (7.6, 4.6) and eastern brook
  const pondDist = Math.hypot((x - 7.6) / 3.8, (z - 4.6) / 3.1);
  if (pondDist < 1.55) {
    const pondBank = 1 - smoothstep(0.85, 1.55, pondDist);
    r -= pondBank * 0.14;
    g += pondBank * 0.06;
    b += pondBank * 0.04;
  }

  if (z >= -40 && z <= 44) {
    const bx = getEasternBrookCenterX(z);
    const bDist = Math.abs(x - bx);
    if (bDist < 5.5) {
      const bank = 1 - smoothstep(1.2, 5.5, bDist);
      r -= bank * 0.15;
      g += bank * 0.05;
      b += bank * 0.05;
    }
  }

  // Sunlit golden clover plateau in Northeastern Apple Orchard
  const orchardDist = Math.hypot(x - ORCHARD_POS.x, z - ORCHARD_POS.z);
  if (orchardDist < ORCHARD_POS.padRadius + 6) {
    const oGlow = 1 - smoothstep(3.5, ORCHARD_POS.padRadius + 6, orchardDist);
    r += oGlow * 0.11;
    g += oGlow * 0.06;
    b -= oGlow * 0.08;
  }

  // Subtle earthen clearing around outer landmarks
  for (let i = 0; i < OUTER_LANDMARKS.length; i++) {
    const lm = OUTER_LANDMARKS[i];
    if (lm.id === 'brook_bridge') continue;
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < lm.padRadius) {
      const lmFactor = 1 - smoothstep(1.4, lm.padRadius, d);
      r += lmFactor * 0.08;
      g += lmFactor * 0.01;
      b -= lmFactor * 0.06;
    }
  }

  // Outer misty heather fade toward terrain horizon
  const distCenter = Math.hypot(x, z);
  if (distCenter > 46) {
    const mist = smoothstep(46, 125, distCenter);
    r = r * (1 - mist) + 0.78 * mist;
    g = g * (1 - mist) + 0.85 * mist;
    b = b * (1 - mist) + 0.88 * mist;
  }

  const cr = Math.max(0.65, Math.min(1.15, r));
  const cg = Math.max(0.65, Math.min(1.15, g));
  const cb = Math.max(0.65, Math.min(1.15, b));
  if (out) {
    out[0] = cr;
    out[1] = cg;
    out[2] = cb;
    return out;
  }
  return [cr, cg, cb];
}

