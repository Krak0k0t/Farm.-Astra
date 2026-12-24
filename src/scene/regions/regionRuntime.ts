import * as THREE from 'three';
import type { MinimapDot } from '../../game/types';
import type {
  CollectionId,
  GlobalWorldState,
  NpcId,
  RegionId,
  TransitionPointId,
  WorldEventId,
} from '../../world/types';
import type { RegionRuntimeInstance } from '../../world/worldStreaming';
import {
  computeGaitProfile,
  computeNpcDialogueExpression,
  type GaitPose,
  type NpcDialogueExpression,
} from '../characterMotion';
import { sculptOrganicTube } from '../humanoid';

export interface RegionColliderBox {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface RegionColliderCircle {
  readonly x: number;
  readonly z: number;
  readonly r: number;
}

export interface RegionInteractable {
  readonly id: string;
  readonly kind: 'npc' | 'poi' | 'secret' | 'collectible' | 'transition';
  readonly labelRu: string;
  readonly labelEn: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly radius: number;
  readonly npcId?: NpcId;
  readonly transitionId?: TransitionPointId;
  readonly collectionId?: CollectionId;
  readonly collectionItemId?: string;
  readonly eventId?: WorldEventId;
  readonly secretId?: string;
  readonly inspectRu?: string[];
  readonly inspectEn?: string[];
  readonly localTravelTarget?: {
    readonly x: number;
    readonly z: number;
    readonly yaw: number;
    readonly requiresBoat?: boolean;
    readonly bannerRu?: string;
    readonly bannerEn?: string;
    readonly lockedRu?: string[];
    readonly lockedEn?: string[];
  };
}

export interface RegionAtmosphereTarget {
  readonly skyColorHex: number;
  readonly zenithColorHex: number;
  readonly fogColorHex: number;
  readonly fogDensity: number;
  readonly sunIntensity: number;
  readonly ambientIntensity: number;
  readonly sunTintHex: number;
  readonly warmLanternStrength: number;
}

export interface RegionUpdateContext {
  readonly world: GlobalWorldState;
  readonly playerX: number;
  readonly playerZ: number;
  readonly playerSpeed: number;
  readonly speakingNpcId: string | null;
}

export interface PlayableRegionHandle extends RegionRuntimeInstance {
  readonly bounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  };
  getTerrainHeight(x: number, z: number): number;
  resolveCollision(x: number, z: number, playerRadius: number, out: { x: number; z: number }): void;
  getInteractables(world: GlobalWorldState): readonly RegionInteractable[];
  update(dt: number, elapsed: number, ctx: RegionUpdateContext): void;
  getAtmosphere(world: GlobalWorldState): RegionAtmosphereTarget;
  fillMinimapDots(playerX: number, playerZ: number, world: GlobalWorldState, out: MinimapDot[]): void;
}

export interface ArticulatedVillagerRig {
  readonly group: THREE.Group;
  readonly torso: THREE.Group;
  readonly head: THREE.Group;
  readonly leftArm: THREE.Group;
  readonly rightArm: THREE.Group;
  readonly leftLeg: THREE.Group;
  readonly rightLeg: THREE.Group;
}

export interface LiveRegionNpcActor {
  readonly npcId: NpcId;
  readonly rig: ArticulatedVillagerRig;
  x: number;
  z: number;
  yaw: number;
  walkCycle: number;
  speed: number;
  readonly gaitOut: GaitPose;
  readonly exprOut: NpcDialogueExpression;
}

export interface RegionNpcOutfitSpec {
  readonly npcId: NpcId;
  readonly heightMeters: number;
  readonly coatColor: number;
  readonly trousersColor: number;
  readonly hairColor: number;
  readonly skinColor: number;
  readonly hatColor?: number;
  readonly apronColor?: number;
  readonly scarfColor?: number;
  readonly isBearded?: boolean;
}

function createZeroGaitPose(): GaitPose {
  return {
    runBlend: 0,
    bobY: 0,
    bodyPitchX: 0,
    bodyRollZ: 0,
    hipDropZ: 0,
    pelvisTwistY: 0,
    chestTwistY: 0,
    chestLeanX: 0,
    spinePitchX: 0,
    spineTwistY: 0,
    spineRollZ: 0,
    clavicleLiftL: 0,
    clavicleLiftR: 0,
    clavicleSwingL: 0,
    clavicleSwingR: 0,
    neckTwistY: 0,
    headPitchX: 0,
    headTurnY: 0,
    headTiltZ: 0,
    hatTiltX: 0,
    shoulderSwingL: 0,
    shoulderSwingR: 0,
    shoulderAbductL: 0,
    shoulderAbductR: 0,
    elbowBendL: 0,
    elbowBendR: 0,
    elbowOutL: 0,
    elbowOutR: 0,
    forearmRollL: 0,
    forearmRollR: 0,
    wristPitchL: 0,
    wristPitchR: 0,
    wristYawL: 0,
    wristYawR: 0,
    wristRollL: 0,
    wristRollR: 0,
    thumbCurlL: 0,
    thumbCurlR: 0,
    weightShiftX: 0,
    fingerCurlL: 0,
    fingerCurlR: 0,
    fingerWave0: 0,
    fingerWave1: 0,
    fingerWave2: 0,
    fingerWave3: 0,
    thighSwingL: 0,
    thighSwingR: 0,
    kneeBendL: 0,
    kneeBendR: 0,
    anklePitchL: 0,
    anklePitchR: 0,
    toePitchL: 0,
    toePitchR: 0,
    slingshotDrawPull: 0,
    lanternSwayZ: 0,
    lanternSwayX: 0,
    scarfFlowX: 0,
    scarfFlowZ: 0,
    coatTailX: 0,
  };
}

/**
 * Sculpts a 1:1 metric regional NPC using Task 01 anatomical proportions (`sculptOrganicTube` +
 * warm physical skin shading), distinctive regional attire, and clean limb/head pivots.
 */
export function buildRegionNpcActor(
  spec: RegionNpcOutfitSpec,
  spawnX: number,
  spawnY: number,
  spawnZ: number
): LiveRegionNpcActor {
  const s = spec.heightMeters / 1.72;
  const group = new THREE.Group();
  group.position.set(spawnX, spawnY, spawnZ);
  group.userData.npcId = spec.npcId;

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: spec.skinColor,
    roughness: 0.56,
    metalness: 0,
    sheen: 0.3,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xf6aa90),
  });
  const coatMat = new THREE.MeshStandardMaterial({ color: spec.coatColor, roughness: 0.86 });
  const trousersMat = new THREE.MeshStandardMaterial({ color: spec.trousersColor, roughness: 0.9 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x2f231b, roughness: 0.84 });
  const hairMat = new THREE.MeshStandardMaterial({ color: spec.hairColor, roughness: 0.78 });

  // Torso (hips at 0.88*s -> shoulders at 1.40*s)
  const torso = new THREE.Group();
  torso.position.y = 0.88 * s;
  group.add(torso);

  const torsoGeo = sculptOrganicTube(
    [
      { y: 0.0, rx: 0.165 * s, rz: 0.12 * s },
      { y: 0.18 * s, rx: 0.155 * s, rz: 0.115 * s },
      { y: 0.42 * s, rx: 0.195 * s, rz: 0.13 * s },
      { y: 0.52 * s, rx: 0.145 * s, rz: 0.105 * s },
    ],
    12,
    true
  );
  const torsoMesh = new THREE.Mesh(torsoGeo, coatMat);
  torsoMesh.castShadow = true;
  torso.add(torsoMesh);

  // Coat hem / skirt flare
  const hem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * s, 0.215 * s, 0.26 * s, 10),
    coatMat
  );
  hem.position.y = -0.06 * s;
  hem.castShadow = true;
  torso.add(hem);

  if (spec.apronColor !== undefined) {
    const apronMat = new THREE.MeshStandardMaterial({ color: spec.apronColor, roughness: 0.84 });
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.24 * s, 0.46 * s, 0.05 * s), apronMat);
    apron.position.set(0, 0.11 * s, 0.122 * s);
    torso.add(apron);
  }

  if (spec.scarfColor !== undefined) {
    const scarfMat = new THREE.MeshStandardMaterial({ color: spec.scarfColor, roughness: 0.88 });
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.105 * s, 0.036 * s, 7, 14), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.505 * s;
    torso.add(scarf);
  }

  // Head & facial detail
  const head = new THREE.Group();
  head.position.y = 0.56 * s;
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052 * s, 0.062 * s, 0.1 * s, 8), skinMat);
  neck.position.y = 0.02 * s;
  head.add(neck);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.112 * s, 12, 10), skinMat);
  cranium.scale.set(0.92, 1.08, 0.96);
  cranium.position.y = 0.145 * s;
  cranium.castShadow = true;
  head.add(cranium);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x221d1a, roughness: 0.35 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.015 * s, 6, 6), eyeMat);
    eye.position.set(side * 0.038 * s, 0.155 * s, 0.095 * s);
    head.add(eye);
  }

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.118 * s, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hairCap.position.set(0, 0.158 * s, -0.01 * s);
  head.add(hairCap);

  if (spec.isBearded) {
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.072 * s, 8, 6), hairMat);
    beard.scale.set(1.0, 1.15, 0.72);
    beard.position.set(0, 0.078 * s, 0.058 * s);
    head.add(beard);
  }

  if (spec.hatColor !== undefined) {
    const hatMat = new THREE.MeshStandardMaterial({ color: spec.hatColor, roughness: 0.85 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.17 * s, 0.18 * s, 0.025 * s, 12), hatMat);
    brim.position.y = 0.225 * s;
    head.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.105 * s, 0.125 * s, 0.095 * s, 10), hatMat);
    crown.position.y = 0.275 * s;
    head.add(crown);
  }

  // Arms
  const makeArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.215 * s, 0.44 * s, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.048 * s, 0.04 * s, 0.48 * s, 8), coatMat);
    sleeve.position.y = -0.24 * s;
    sleeve.castShadow = true;
    arm.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042 * s, 8, 6), skinMat);
    hand.position.y = -0.5 * s;
    arm.add(hand);
    torso.add(arm);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Legs
  const makeLeg = (side: -1 | 1): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.088 * s, 0.88 * s, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.064 * s, 0.052 * s, 0.68 * s, 8), trousersMat);
    thigh.position.y = -0.34 * s;
    thigh.castShadow = true;
    leg.add(thigh);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.105 * s, 0.22 * s, 0.21 * s), bootMat);
    boot.position.set(0, -0.77 * s, 0.035 * s);
    boot.castShadow = true;
    leg.add(boot);
    group.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  return {
    npcId: spec.npcId,
    rig: { group, torso, head, leftArm, rightArm, leftLeg, rightLeg },
    x: spawnX,
    z: spawnZ,
    yaw: 0,
    walkCycle: Math.abs(Math.sin(spawnX * 0.31 + spawnZ * 0.17)) * Math.PI * 2,
    speed: 0,
    gaitOut: createZeroGaitPose(),
    exprOut: {
      jawOpen: 0,
      browLift: 0,
      headNodX: 0,
      gesturePulse: 0,
      armLiftX: 0,
      armSpreadZ: 0,
      forearmBendX: 0,
      forearmSupinateY: 0,
      wristPitchX: 0,
      wristRollZ: 0,
      fingerOpen: 0,
      torsoLeanX: 0,
      torsoTurnY: 0,
      headTiltZ: 0,
    },
  };
}

/**
 * Advances a region NPC smoothly toward its active scheduled location from NPC_REGISTRY,
 * executing real walking animations, terrain conformance, and natural dialogue gestures.
 */
export function stepRegionNpcActor(
  actor: LiveRegionNpcActor,
  targetX: number,
  targetZ: number,
  getTerrainHeight: (x: number, z: number) => number,
  dt: number,
  elapsed: number,
  playerX: number,
  playerZ: number,
  isSpeaking: boolean
): void {
  const dx = targetX - actor.x;
  const dz = targetZ - actor.z;
  const dist = Math.hypot(dx, dz);

  const maxSpeed = dist > 35 ? 6.5 : 2.3;
  let speedNorm = 0;
  if (dist > 0.4 && !isSpeaking) {
    const step = Math.min(dist, maxSpeed * dt);
    actor.x += (dx / dist) * step;
    actor.z += (dz / dist) * step;
    const desiredYaw = Math.atan2(dx, dz);
    let diff = desiredYaw - actor.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    actor.yaw += diff * Math.min(1, dt * 6);
    actor.speed = Math.min(1, step / Math.max(0.001, dt * 2.4));
    actor.walkCycle += dt * (1.5 + actor.speed * 1.4);
    speedNorm = actor.speed;
  } else {
    actor.speed = Math.max(0, actor.speed - dt * 5);
    speedNorm = actor.speed;
    const pdx = playerX - actor.x;
    const pdz = playerZ - actor.z;
    const pDist = Math.hypot(pdx, pdz);
    if (isSpeaking || pDist < 7.0) {
      const lookYaw = Math.atan2(pdx, pdz);
      let diff = lookYaw - actor.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      actor.yaw += diff * Math.min(1, dt * 4.5);
    }
  }

  const groundY = getTerrainHeight(actor.x, actor.z);
  computeGaitProfile(speedNorm, actor.walkCycle, 0, elapsed, true, 'none', 0, actor.gaitOut);
  computeNpcDialogueExpression(elapsed, isSpeaking, actor.x * 0.13, actor.exprOut);

  actor.rig.group.position.set(actor.x, groundY + actor.gaitOut.bobY, actor.z);
  actor.rig.group.rotation.y = actor.yaw;
  actor.rig.leftLeg.rotation.x = actor.gaitOut.thighSwingL;
  actor.rig.rightLeg.rotation.x = actor.gaitOut.thighSwingR;
  actor.rig.leftArm.rotation.x = actor.gaitOut.shoulderSwingL - actor.exprOut.armLiftX * 0.65;
  actor.rig.rightArm.rotation.x = actor.gaitOut.shoulderSwingR - actor.exprOut.armLiftX * 0.65;
  actor.rig.head.rotation.x = actor.gaitOut.headPitchX + actor.exprOut.headNodX;
  actor.rig.head.rotation.z = actor.exprOut.headTiltZ;
  actor.rig.torso.rotation.y = actor.gaitOut.chestTwistY + actor.exprOut.torsoTurnY;
}

export function resolveStandardRegionCollisions(
  x: number,
  z: number,
  radius: number,
  bounds: { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number },
  boxes: readonly RegionColliderBox[],
  circles: readonly RegionColliderCircle[],
  out: { x: number; z: number }
): void {
  let rx = Math.max(bounds.minX + 2.5, Math.min(bounds.maxX - 2.5, x));
  let rz = Math.max(bounds.minZ + 2.5, Math.min(bounds.maxZ - 2.5, z));

  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    const cx = Math.max(b.minX, Math.min(b.maxX, rx));
    const cz = Math.max(b.minZ, Math.min(b.maxZ, rz));
    const dx = rx - cx;
    const dz = rz - cz;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      if (distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        rx += (dx / dist) * push;
        rz += (dz / dist) * push;
      } else {
        const dLeft = Math.abs(rx - b.minX);
        const dRight = Math.abs(b.maxX - rx);
        const dTop = Math.abs(rz - b.minZ);
        const dBottom = Math.abs(b.maxZ - rz);
        const minD = Math.min(dLeft, dRight, dTop, dBottom);
        if (minD === dLeft) rx = b.minX - radius;
        else if (minD === dRight) rx = b.maxX + radius;
        else if (minD === dTop) rz = b.minZ - radius;
        else rz = b.maxZ + radius;
      }
    }
  }

  for (let i = 0; i < circles.length; i++) {
    const c = circles[i];
    const dx = rx - c.x;
    const dz = rz - c.z;
    const minDist = radius + c.r;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDist * minDist && distSq > 0.0001) {
      const dist = Math.sqrt(distSq);
      const push = minDist - dist;
      rx += (dx / dist) * push;
      rz += (dz / dist) * push;
    }
  }

  out.x = rx;
  out.z = rz;
}

export function computeRegionTimeAtmosphere(
  world: GlobalWorldState,
  base: {
    daySkyHex: number;
    dayZenithHex: number;
    fogDensity: number;
    fogColorHex: number;
    sunTintHex: number;
  }
): RegionAtmosphereTarget {
  const m = world.time.minuteOfDay;
  const sunAngle = ((m - 360) / 720) * Math.PI;
  const daylight = Math.max(0.2, Math.min(1, Math.sin(sunAngle) * 1.15 + 0.15));
  const isEvening = m >= 1060 || m < 340;
  const isFoggy = world.weather === 'morning_fog' || world.weather === 'soft_sky';
  const isRainOrSnow = world.weather === 'rain' || world.weather === 'snow';
  const isWinter = world.time.season === 'winter';
  const isAutumn = world.time.season === 'autumn';

  const sky = new THREE.Color(base.daySkyHex);
  const zenith = new THREE.Color(base.dayZenithHex);
  const fog = new THREE.Color(base.fogColorHex);
  const sun = new THREE.Color(base.sunTintHex);

  if (isWinter) {
    sky.lerp(new THREE.Color(0xd2e4f0), 0.35);
    fog.lerp(new THREE.Color(0xd8e6f0), 0.35);
  } else if (isAutumn) {
    sky.lerp(new THREE.Color(0xdcc7a8), 0.22);
    sun.lerp(new THREE.Color(0xffcfa0), 0.3);
  }
  if (isRainOrSnow) {
    sky.lerp(new THREE.Color(0x8899a8), 0.38);
    fog.lerp(new THREE.Color(0x8f9fad), 0.4);
  }
  if (isEvening) {
    sky.lerp(new THREE.Color(0x283044), 0.58);
    zenith.lerp(new THREE.Color(0x161b2c), 0.65);
    fog.lerp(new THREE.Color(0x2b3246), 0.55);
    sun.lerp(new THREE.Color(0xffa466), 0.45);
  }
  if (world.rootMemory.driftLevel > 0.35) {
    const t = Math.min(0.32, (world.rootMemory.driftLevel - 0.35) * 0.48);
    fog.lerp(new THREE.Color(0x8b6e7f), t);
  }

  const fogMul = isFoggy ? 1.85 : isRainOrSnow ? 1.35 : 1.0;

  return {
    skyColorHex: sky.getHex(),
    zenithColorHex: zenith.getHex(),
    fogColorHex: fog.getHex(),
    fogDensity: base.fogDensity * fogMul,
    sunIntensity: (isEvening ? 0.55 : 1.35) * daylight * (isRainOrSnow ? 0.72 : 1.0),
    ambientIntensity: isEvening ? 0.55 : 0.85,
    sunTintHex: sun.getHex(),
    warmLanternStrength: isEvening ? 1.95 : isFoggy || isRainOrSnow ? 1.2 : 0.6,
  };
}

export function buildTransitionSignpost(
  x: number,
  y: number,
  z: number,
  yaw: number,
  accentHex = 0xffe0a6
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c412a, roughness: 0.9 });
  const boardMat = new THREE.MeshStandardMaterial({ color: 0xd9c298, roughness: 0.82 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2d3036, roughness: 0.6, metalness: 0.45 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.75, 7), woodMat);
  post.position.y = 1.37;
  post.castShadow = true;
  g.add(post);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 0.08), boardMat);
  arm.position.set(0.45, 2.25, 0);
  arm.castShadow = true;
  g.add(arm);

  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.05, 0.05), ironMat);
  bracket.position.set(-0.24, 2.52, 0);
  g.add(bracket);

  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), glowMat);
  lantern.position.set(-0.46, 2.34, 0);
  g.add(lantern);

  const stoneBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.72, 0.3, 8),
    new THREE.MeshStandardMaterial({ color: 0x777672, roughness: 0.95 })
  );
  stoneBase.position.y = 0.12;
  g.add(stoneBase);

  return g;
}

export type _RegionIdUsage = RegionId;
