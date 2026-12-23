export type ExpressiveActionMode = 'none' | 'swim' | 'fly' | 'aim_shoot' | 'fence_lunge';

export interface GaitPose {
  runBlend: number;
  bobY: number;
  bodyPitchX: number;
  bodyRollZ: number;
  hipDropZ: number;
  pelvisTwistY: number;
  chestTwistY: number;
  chestLeanX: number;
  spinePitchX: number;
  spineTwistY: number;
  spineRollZ: number;
  clavicleLiftL: number;
  clavicleLiftR: number;
  clavicleSwingL: number;
  clavicleSwingR: number;
  neckTwistY: number;
  headPitchX: number;
  headTurnY: number;
  headTiltZ: number;
  hatTiltX: number;
  shoulderSwingL: number;
  shoulderSwingR: number;
  shoulderAbductL: number;
  shoulderAbductR: number;
  elbowBendL: number;
  elbowBendR: number;
  elbowOutL: number;
  elbowOutR: number;
  forearmRollL: number;
  forearmRollR: number;
  wristPitchL: number;
  wristPitchR: number;
  wristYawL: number;
  wristYawR: number;
  wristRollL: number;
  wristRollR: number;
  thumbCurlL: number;
  thumbCurlR: number;
  weightShiftX: number;
  fingerCurlL: number;
  fingerCurlR: number;
  fingerWave0: number;
  fingerWave1: number;
  fingerWave2: number;
  fingerWave3: number;
  thighSwingL: number;
  thighSwingR: number;
  kneeBendL: number;
  kneeBendR: number;
  anklePitchL: number;
  anklePitchR: number;
  toePitchL: number;
  toePitchR: number;
  slingshotDrawPull: number;
  lanternSwayZ: number;
  lanternSwayX: number;
  scarfFlowX: number;
  scarfFlowZ: number;
  coatTailX: number;
}

export interface FacialExpressionPose {
  eyeSaccadeX: number;
  eyeSaccadeY: number;
  blink: number;
  squint: number;
  browTilt: number;
  browLift: number;
  browInner: number;
  jawOpen: number;
  lipPart: number;
  cheekLift: number;
  mouthSmile: number;
  lipPurse: number;
}

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function shouldSkipHighDetailLod(distanceToCamera: number, isInterior = false): boolean {
  if (isInterior) return false;
  return distanceToCamera > 16.0;
}

/**
 * Computes organic eyelid blink closure (0 = wide open, 1 = closed) with smooth
 * asymmetric ease-in / ease-out and an occasional natural second follow-up blink.
 */
export function computeBlinkEnvelope(elapsed: number, period = 4.1, phaseOffset = 0): number {
  const safePeriod = Math.max(1.2, period);
  const t = (((elapsed + phaseOffset) % safePeriod) + safePeriod) % safePeriod;

  const evalSingleBlink = (localT: number, duration: number): number => {
    if (localT < 0 || localT > duration) return 0;
    const closeDur = duration * 0.36;
    if (localT <= closeDur) {
      const u = localT / closeDur;
      return u * u;
    }
    const u = 1 - (localT - closeDur) / (duration - closeDur);
    return u * u * (3 - 2 * u);
  };

  const primary = evalSingleBlink(t, 0.19);
  const cycleIdx = Math.floor((elapsed + phaseOffset) / safePeriod);
  const hasDoubleBlink = Math.abs(cycleIdx % 5) === 2;
  const secondary = hasDoubleBlink ? evalSingleBlink(t - 0.34, 0.16) : 0;
  return Math.max(primary, secondary);
}

/**
 * Procedural facial micro-expression solver:
 * Combines saccadic eye scanning, blinking, squint under wind/aim, brow emotion,
 * speech jaw-syllable cadence, and subtle mouth-corner smile/tension curves.
 */
export function computeFacialExpression(
  elapsed: number,
  isMoving: boolean,
  isSprinting: boolean,
  dread: number,
  talkIntensity: number,
  actionMode: ExpressiveActionMode = 'none',
  out?: FacialExpressionPose
): FacialExpressionPose {
  const blink = computeBlinkEnvelope(elapsed, actionMode === 'aim_shoot' ? 6.2 : 4.1, 0.3);
  const talk = clamp01(talkIntensity);

  // Quick organic eye saccades (micro-steps rather than robotic sine)
  const scanTime = elapsed * 1.32;
  const fixation = Math.floor(scanTime);
  const u = clamp01((scanTime - fixation) * 9);
  const ease = u * u * (3 - 2 * u);
  const scanStep = (1 - ease) * Math.sin(fixation * 2.38) + ease * Math.sin((fixation + 1) * 2.38);
  const dreadJitter = dread >= 0.48 ? Math.sin(elapsed * 4.6) * 0.085 : 0;
  const eyeSaccadeY =
    actionMode === 'aim_shoot'
      ? 0.02
      : actionMode === 'fence_lunge'
        ? 0.06
        : scanStep * (0.075 + dread * 0.11) + dreadJitter;
  const eyeSaccadeX =
    actionMode === 'fly'
      ? -0.07
      : actionMode === 'aim_shoot'
        ? -0.03
        : Math.sin(elapsed * 1.15) * 0.035;

  const squint = clamp01(
    (isSprinting ? 0.24 : 0) +
      (actionMode === 'aim_shoot' ? 0.55 : 0) +
      (actionMode === 'fly' ? 0.32 : 0) +
      (actionMode === 'swim' ? 0.22 : 0) +
      (actionMode === 'fence_lunge' ? 0.38 : 0)
  );

  const browTilt =
    actionMode === 'aim_shoot' || actionMode === 'fence_lunge'
      ? 0.19
      : dread > 0.5
        ? 0.15
        : -0.04 + Math.sin(elapsed * 1.1) * 0.03;
  const browLift =
    actionMode === 'fly'
      ? 0.012
      : actionMode === 'swim'
        ? 0.006 + Math.max(0, Math.sin(elapsed * 2.8)) * 0.004
        : talk * 0.009 + (isMoving && !isSprinting ? 0.002 : 0) + Math.sin(elapsed * 1.4) * 0.002;

  const phrase = talk > 0 ? clamp01(1.6 + 1.48 * Math.sin(elapsed * 2.17)) : 0;
  const speechCadence =
    talk > 0.01
      ? Math.max(0, Math.sin(elapsed * 11.5) * 0.55 + Math.sin(elapsed * 17.3) * 0.45) * talk * phrase
      : 0;
  const swimBreath = actionMode === 'swim' ? 0.035 * Math.max(0, Math.sin(elapsed * 2.8)) : 0;
  const breatheMouth = (isSprinting ? 0.045 : 0.015) * (0.5 + 0.5 * Math.sin(elapsed * (isSprinting ? 4.15 : 2.1) + .15 * Math.sin(elapsed * .76))) + swimBreath;
  const jawOpen = Math.min(0.28, 0.014 + breatheMouth + speechCadence * 0.21);

  const mouthSmile =
    actionMode === 'fence_lunge' || actionMode === 'aim_shoot'
      ? -0.04
      : actionMode === 'fly'
        ? 0.14
        : 0.045 - dread * 0.065 + talk * 0.04;
  const lipPurse = actionMode === 'aim_shoot' ? 0.25 : actionMode === 'swim' ? 0.12 : speechCadence * 0.3;
  const browInner = dread > 0.42 ? 0.008 : actionMode === 'aim_shoot' ? -0.005 : 0;
  const lipPart = Math.min(0.014, jawOpen * 0.048);
  const cheekLift = Math.max(0, mouthSmile) * 0.012 + squint * 0.004;

  if (out) {
    out.eyeSaccadeX = eyeSaccadeX;
    out.eyeSaccadeY = eyeSaccadeY;
    out.blink = blink;
    out.squint = squint;
    out.browTilt = browTilt;
    out.browLift = browLift;
    out.browInner = browInner;
    out.jawOpen = jawOpen;
    out.lipPart = lipPart;
    out.cheekLift = cheekLift;
    out.mouthSmile = mouthSmile;
    out.lipPurse = lipPurse;
    return out;
  }

  return {
    eyeSaccadeX,
    eyeSaccadeY,
    blink,
    squint,
    browTilt,
    browLift,
    browInner,
    jawOpen,
    lipPart,
    cheekLift,
    mouthSmile,
    lipPurse,
  };
}

/**
 * Procedural full-body human gait & expressive stance kinematics:
 * Handles idle breathing -> crisp walk -> athletic run -> jump arc -> swim strokes ->
 * glide flight -> seed-slingshot aim & shoot -> shepherd-cane fencing lunge/parry.
 */
export function computeGaitProfile(
  normSpeed: number,
  walkCycleDist: number,
  turnVelocity: number,
  elapsed: number,
  isGrounded: boolean,
  actionMode: ExpressiveActionMode = 'none',
  actionTimer = 0,
  out?: GaitPose,
  landingImpact = 0
): GaitPose {
  const moveBlend = clamp01(normSpeed);
  const runBlend = clamp01((normSpeed - 0.88) / 0.35);
  const impact = isGrounded ? clamp01(landingImpact) : 0;
  const phase = walkCycleDist * 3.35;
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  const doubleStep = s * s;

  const rawBreath = Math.sin(elapsed * 1.85);
  const idleBreath = rawBreath >= 0 ? Math.pow(rawBreath, 0.85) : -Math.pow(-rawBreath, 1.15);
  const idleMicroSway = Math.sin(elapsed * 0.92) * 0.65 + Math.sin(elapsed * 0.43 + 1.1) * 0.35;
  const idleWeightWave = Math.sin(elapsed * 0.58) * 0.72 + Math.sin(elapsed * 0.31 + 2.2) * 0.28;
  const weightShiftX = (1 - moveBlend) * idleWeightWave * 0.024;
  const decelSettle = moveBlend > 0.02 && moveBlend < 0.35 ? (0.35 - moveBlend) * 0.14 : 0;

  const bobAmp = isGrounded ? (0.036 + runBlend * 0.035) * moveBlend : 0;
  let bobY = isGrounded
    ? bobAmp * (doubleStep - 0.35) + (1 - moveBlend) * idleBreath * 0.014 - impact * 0.14
    : 0.015;

  const turnBank = Math.max(-0.22, Math.min(0.22, turnVelocity * 0.05)) * Math.max(0.25, moveBlend);
  let bodyPitchX = impact * 0.08;
  let bodyRollZ = -turnBank * (0.42 + runBlend * 0.24) + (1 - moveBlend) * idleWeightWave * 0.016;
  let hipDropZ = s * (0.036 + runBlend * 0.025) * moveBlend + turnBank * 0.38 + (1 - moveBlend) * idleWeightWave * 0.032;
  let pelvisTwistY = s * (0.095 + runBlend * 0.065) * moveBlend - turnBank * 0.24 + (1 - moveBlend) * idleWeightWave * 0.035;
  let chestTwistY = -s * (0.115 + runBlend * 0.08) * moveBlend + turnBank * 0.18 - (1 - moveBlend) * idleWeightWave * 0.030;
  let chestLeanX =
    (0.055 + runBlend * 0.145) * moveBlend +
    (1 - moveBlend) * idleBreath * 0.014 +
    impact * 0.16 -
    decelSettle * 0.35;
  let spinePitchX = (0.03 + runBlend * 0.08) * moveBlend + (1 - moveBlend) * idleBreath * 0.018 + impact * 0.11;
  let spineTwistY = -s * (0.068 + runBlend * 0.045) * moveBlend - (1 - moveBlend) * idleWeightWave * 0.022;
  let spineRollZ = -s * (0.025 + runBlend * 0.022) * moveBlend - turnBank * 0.34 - (1 - moveBlend) * idleWeightWave * 0.028;
  let clavicleLiftL = (1 - moveBlend) * (idleBreath * 0.018 - idleWeightWave * 0.012) + runBlend * 0.035 + impact * 0.06;
  let clavicleLiftR = (1 - moveBlend) * (idleBreath * 0.018 + idleWeightWave * 0.012) + runBlend * 0.035 + impact * 0.06;
  let clavicleSwingL = s * (0.065 + runBlend * 0.055) * moveBlend;
  let clavicleSwingR = -s * (0.065 + runBlend * 0.055) * moveBlend;
  let neckTwistY = turnBank * 1.25;
  let headPitchX = -chestLeanX * 0.65 + (1 - moveBlend) * (idleBreath * 0.016 + Math.sin(elapsed * 0.67) * 0.018);
  let headTurnY = turnBank * 1.65 + (1 - moveBlend) * Math.sin(elapsed * 0.48 + 0.6) * 0.055;
  let headTiltZ = -turnBank * 0.48 + (1 - moveBlend) * (idleMicroSway * 0.028 - idleWeightWave * 0.016);
  let hatTiltX = -0.06 - runBlend * 0.075 - (isGrounded ? 0 : 0.08) + Math.sin(elapsed * 2.4) * 0.012 + impact * 0.09;

  // Natural human pendulum arm swing with subtle forearm follow-through lag & organic idle asymmetry
  const sLag = Math.sin(phase - 0.52);
  const armAmp = (0.42 + runBlend * 0.34) * moveBlend;
  const idleHandFidgetL = (1 - moveBlend) * (Math.sin(elapsed * 0.78 + 0.4) * 0.045 + Math.sin(elapsed * 1.52) * 0.02);
  const idleHandFidgetR = (1 - moveBlend) * (Math.sin(elapsed * 0.66 + 1.9) * 0.035);
  let shoulderSwingL = s * armAmp + idleHandFidgetL;
  let shoulderSwingR = -s * armAmp + idleHandFidgetR;
  let shoulderAbductL = (1 - moveBlend) * (0.05 + idleBreath * 0.012) + runBlend * 0.08 + impact * 0.18;
  let shoulderAbductR = -((1 - moveBlend) * (0.05 + idleBreath * 0.012) + runBlend * 0.08 + impact * 0.18);
  let elbowOutL = 0.05 + runBlend * 0.14;
  let elbowOutR = -(0.05 + runBlend * 0.14);

  const baseElbow = 0.24 + moveBlend * 0.22 + runBlend * 0.52 + impact * 0.24;
  let elbowBendL = isGrounded
    ? baseElbow + (1 - moveBlend) * (0.04 + Math.sin(elapsed * 0.85) * 0.035) + Math.max(0, sLag) * (0.30 + runBlend * 0.26) * moveBlend
    : 0.68;
  let elbowBendR = isGrounded
    ? baseElbow + (1 - moveBlend) * (0.09 + Math.sin(elapsed * 0.72 + 1.2) * 0.028) + Math.max(0, -sLag) * (0.30 + runBlend * 0.26) * moveBlend
    : 0.62;

  // Forearm pronation/supination (natural inward palm turn in walk/idle, expressive open roll on gestures)
  let forearmRollL = (1 - moveBlend) * (0.14 + Math.sin(elapsed * 0.88) * 0.07) + (-sLag * 0.16 + runBlend * 0.22) * moveBlend;
  let forearmRollR = -((1 - moveBlend) * (0.12 + Math.sin(elapsed * 0.74 + 1.1) * 0.06) + (sLag * 0.16 + runBlend * 0.22) * moveBlend);

  if (!isGrounded && actionMode === 'none') {
    shoulderSwingL = -0.68;
    shoulderSwingR = -0.58;
    shoulderAbductL = 0.36;
    shoulderAbductR = -0.36;
    clavicleLiftL = 0.16;
    clavicleLiftR = 0.16;
  }

  let wristPitchL = -c * (0.13 + runBlend * 0.14) * moveBlend + (1 - moveBlend) * Math.sin(elapsed * 1.05 + 0.3) * 0.065;
  let wristPitchR = c * (0.13 + runBlend * 0.14) * moveBlend + (1 - moveBlend) * Math.sin(elapsed * 0.92 + 1.6) * 0.05;
  let wristYawL = (1 - moveBlend) * Math.sin(elapsed * 0.74) * 0.06 - sLag * 0.08 * moveBlend;
  let wristYawR = (1 - moveBlend) * Math.sin(elapsed * 0.68 + 1.4) * 0.05 + sLag * 0.08 * moveBlend;
  let wristRollL = (1 - moveBlend) * Math.cos(elapsed * 0.86) * 0.06 + c * 0.07 * moveBlend;
  let wristRollR = (1 - moveBlend) * Math.cos(elapsed * 0.78 + 1.5) * 0.05 - c * 0.07 * moveBlend;
  let thumbCurlL = 0.34 + (1 - moveBlend) * Math.sin(elapsed * 1.1) * 0.05 + runBlend * 0.32;
  let thumbCurlR = 0.42 + runBlend * 0.28;

  let fingerCurlL = 0.28 + (1 - moveBlend) * 0.08 * (0.5 + 0.5 * idleBreath) + runBlend * 0.42;
  let fingerCurlR = 0.36 + runBlend * 0.38;
  const fingerWaveBase = (1 - moveBlend) * 0.075;
  let fingerWave0 = Math.sin(elapsed * 1.45) * fingerWaveBase;
  let fingerWave1 = Math.sin(elapsed * 1.45 + 0.45) * fingerWaveBase;
  let fingerWave2 = Math.sin(elapsed * 1.45 + 0.9) * fingerWaveBase;
  let fingerWave3 = Math.sin(elapsed * 1.45 + 1.35) * fingerWaveBase;

  const legAmp = (0.54 + runBlend * 0.32) * moveBlend;
  let thighSwingL = isGrounded ? -s * legAmp - impact * 0.22 : -0.36;
  let thighSwingR = isGrounded ? s * legAmp - impact * 0.22 : 0.32;

  const swingRecoverL = Math.max(0, s);
  const swingRecoverR = Math.max(0, -s);
  let kneeBendL = isGrounded
    ? (0.06 + swingRecoverL * (0.56 + runBlend * 0.44)) * moveBlend + impact * 0.52 + decelSettle
    : 0.62;
  let kneeBendR = isGrounded
    ? (0.06 + swingRecoverR * (0.56 + runBlend * 0.44)) * moveBlend + impact * 0.52 + decelSettle
    : 0.42;

  let anklePitchL = isGrounded ? (-c * 0.26 + swingRecoverL * 0.18) * moveBlend - impact * 0.28 - decelSettle * 0.4 : 0.28;
  let anklePitchR = isGrounded ? (c * 0.26 + swingRecoverR * 0.18) * moveBlend - impact * 0.28 - decelSettle * 0.4 : 0.22;

  // Toe push-off flexion when trailing leg clears ground
  let toePitchL = isGrounded ? Math.max(0, -s) * (0.28 + runBlend * 0.22) * moveBlend + impact * 0.14 : 0.32;
  let toePitchR = isGrounded ? Math.max(0, s) * (0.28 + runBlend * 0.22) * moveBlend + impact * 0.14 : 0.32;
  let slingshotDrawPull = 0;

  let lanternSwayZ =
    s * (0.12 + runBlend * 0.11) * moveBlend +
    turnBank * 0.55 +
    (1 - moveBlend) * Math.sin(elapsed * 1.9) * 0.04;
  let lanternSwayX = (-0.08 - runBlend * 0.14 + c * (0.1 + runBlend * 0.09)) * moveBlend - impact * 0.12;

  let scarfFlowX =
    0.05 +
    (0.15 + runBlend * 0.26 + Math.abs(c) * 0.14) * moveBlend +
    (1 - moveBlend) * Math.sin(elapsed * 2.5) * 0.035 +
    impact * 0.16;
  let scarfFlowZ = -s * (0.08 + runBlend * 0.09) * moveBlend - turnBank * 0.45;
  let coatTailX = 0.04 + runBlend * 0.34 + moveBlend * 0.14 + Math.sin(elapsed * 3.1) * 0.03 + impact * 0.22;

  // Expressive specialized motion modes (preserving clean bone hierarchy)
  if (actionMode === 'swim') {
    const strokePhase = elapsed * (3.2 + moveBlend * 2.6);
    const strokeS = Math.sin(strokePhase);
    const strokeC = Math.cos(strokePhase);
    const glide = 0.5 + 0.5 * Math.sin(strokePhase - 0.55);
    const kick = Math.sin(strokePhase * 2.0);
    bobY = Math.sin(elapsed * 2.8) * 0.045 + glide * 0.018;
    bodyPitchX = 1.08 + Math.sin(strokePhase) * 0.06 - glide * 0.04; // leaned prone across water surface
    bodyRollZ = strokeS * 0.16 - turnBank * 0.35;
    hipDropZ = strokeS * 0.06;
    pelvisTwistY = -strokeS * 0.22;
    chestTwistY = strokeS * 0.28;
    chestLeanX = 0.12;
    spineTwistY = strokeS * 0.22;
    spineRollZ = strokeS * 0.12;
    clavicleLiftL = 0.18 + Math.max(0, strokeS) * 0.14;
    clavicleLiftR = 0.18 + Math.max(0, -strokeS) * 0.14;
    clavicleSwingL = -strokeC * 0.22;
    clavicleSwingR = strokeC * 0.22;
    headPitchX = -0.86 + Math.sin(elapsed * 2.8) * 0.06; // chin lifted out of water
    headTurnY = strokeS * 0.14;
    shoulderSwingL = -1.65 + strokeC * 0.95;
    shoulderSwingR = -1.65 - strokeC * 0.95;
    shoulderAbductL = 0.42 + Math.max(0, strokeS) * 0.68;
    shoulderAbductR = -(0.42 + Math.max(0, -strokeS) * 0.68);
    elbowBendL = 0.45 + Math.max(0, -strokeC) * 0.72;
    elbowBendR = 0.45 + Math.max(0, strokeC) * 0.72;
    wristPitchL = strokeS * 0.28 - glide * 0.12;
    wristPitchR = -strokeS * 0.28 - glide * 0.12;
    fingerCurlL = 0.12;
    fingerCurlR = 0.12;
    fingerWave0 = strokeC * 0.05;
    fingerWave1 = strokeC * 0.07;
    fingerWave2 = strokeC * 0.07;
    fingerWave3 = strokeC * 0.05;
    thighSwingL = kick * 0.44;
    thighSwingR = -kick * 0.44;
    kneeBendL = 0.22 + Math.max(0, kick) * 0.42;
    kneeBendR = 0.22 + Math.max(0, -kick) * 0.42;
    anklePitchL = 0.48 + kick * 0.14;
    anklePitchR = 0.48 - kick * 0.14;
    toePitchL = 0.36;
    toePitchR = 0.36;
    scarfFlowX = 0.38 + glide * 0.08;
    coatTailX = 0.52;
  } else if (actionMode === 'fly') {
    const wingBeat = Math.sin(elapsed * 4.4);
    const wingFeather = Math.cos(elapsed * 4.4);
    bobY = Math.sin(elapsed * 2.4) * 0.065;
    bodyPitchX = 0.26 + moveBlend * 0.28;
    bodyRollZ = -turnBank * 1.45;
    pelvisTwistY = -turnBank * 0.35;
    chestTwistY = -turnBank * 0.25;
    chestLeanX = 0.22;
    spinePitchX = 0.12;
    spineRollZ = -turnBank * 0.4;
    clavicleLiftL = 0.22 + wingBeat * 0.08;
    clavicleLiftR = 0.22 + wingBeat * 0.08;
    headPitchX = -0.26;
    headTiltZ = -turnBank * 0.6;
    hatTiltX = -0.14;
    shoulderSwingL = -0.35 + wingBeat * 0.14 + turnBank * 0.18;
    shoulderSwingR = -0.35 + wingBeat * 0.14 - turnBank * 0.18;
    shoulderAbductL = 1.24 + wingBeat * 0.18 + turnBank * 0.12;
    shoulderAbductR = -(1.24 + wingBeat * 0.18 - turnBank * 0.12);
    elbowBendL = 0.24 - wingBeat * 0.12;
    elbowBendR = 0.24 - wingBeat * 0.12;
    wristPitchL = -0.18 + wingFeather * 0.12;
    wristPitchR = -0.18 + wingFeather * 0.12;
    fingerCurlL = 0.08;
    fingerCurlR = 0.08;
    fingerWave0 = wingFeather * 0.12;
    fingerWave1 = wingFeather * 0.06;
    fingerWave2 = -wingFeather * 0.06;
    fingerWave3 = -wingFeather * 0.14;
    thighSwingL = 0.36 + Math.sin(elapsed * 2.1) * 0.08;
    thighSwingR = 0.24 - Math.sin(elapsed * 2.1) * 0.08;
    kneeBendL = 0.24;
    kneeBendR = 0.36;
    anklePitchL = 0.46;
    anklePitchR = 0.44;
    toePitchL = 0.42;
    toePitchR = 0.42;
    scarfFlowX = 0.52 + moveBlend * 0.24;
    coatTailX = 0.56 + moveBlend * 0.2;
    lanternSwayX = -0.34;
  } else if (actionMode === 'aim_shoot') {
    const recoil = actionTimer < 0.25 ? Math.sin((actionTimer / 0.25) * Math.PI) * 0.28 : 0;
    slingshotDrawPull = recoil > 0.05 ? Math.max(0, 1 - recoil * 3.4) : 1.0;
    pelvisTwistY = -0.52;
    chestTwistY = 0.44;
    chestLeanX = 0.06 - recoil * 0.12;
    spineTwistY = 0.26;
    clavicleSwingL = -0.18;
    clavicleSwingR = 0.24 + slingshotDrawPull * 0.08;
    clavicleLiftR = 0.12;
    neckTwistY = -0.24;
    headTurnY = 0.26;
    headTiltZ = 0.12;
    shoulderSwingL = -1.48;
    shoulderAbductL = 0.22;
    elbowBendL = 0.14;
    wristPitchL = 0.08;
    fingerCurlL = 0.62;
    fingerWave0 = 0.04;
    fingerWave1 = 0.02;
    fingerWave2 = -0.03;
    fingerWave3 = -0.06;
    shoulderSwingR = -1.32 + recoil * 0.65;
    shoulderAbductR = -0.45 - slingshotDrawPull * 0.06;
    elbowBendR = 1.48 - recoil * 0.95;
    elbowOutR = -0.32 - slingshotDrawPull * 0.08;
    wristPitchR = -0.22;
    fingerCurlR = recoil > 0.05 ? 0.14 : 0.85;
    thighSwingL = -0.24;
    thighSwingR = 0.28;
    kneeBendL = 0.26;
    kneeBendR = 0.2;
    lanternSwayZ = 0.18;
  } else if (actionMode === 'fence_lunge') {
    const ease=(v:number)=>{const x=clamp01(v);return x*x*(3-2*x)};
    const stance=ease(actionTimer/.105)*(1-ease((actionTimer-.43)/.22));
    const lungeEnv=ease((actionTimer-.105)/.135)*(1-ease((actionTimer-.32)/.28));
    const thrust=.28+.72*lungeEnv;
    bobY += (-0.14 * thrust - (bobY)) * stance;
    hipDropZ += (0.08 * thrust - (hipDropZ)) * stance;
    pelvisTwistY += (-0.68 - (pelvisTwistY)) * stance;
    chestTwistY += (0.46 - (chestTwistY)) * stance;
    chestLeanX += (0.22 * thrust - (chestLeanX)) * stance;
    spineTwistY += (0.34 * thrust - (spineTwistY)) * stance;
    spinePitchX += (0.14 * thrust - (spinePitchX)) * stance;
    clavicleSwingR += (-0.24 * thrust - (clavicleSwingR)) * stance;
    clavicleSwingL += (0.18 * thrust - (clavicleSwingL)) * stance;
    neckTwistY += (0.18 - (neckTwistY)) * stance;
    headTurnY += (0.28 - (headTurnY)) * stance;
    headPitchX += (-0.14 - (headPitchX)) * stance;
    shoulderSwingR += (-1.52 * thrust - (shoulderSwingR)) * stance;
    shoulderAbductR += (-0.12 - (shoulderAbductR)) * stance;
    elbowBendR += (0.12 + (1 - thrust) * 0.65 - (elbowBendR)) * stance;
    wristPitchR += (-0.24 - (wristPitchR)) * stance;
    fingerCurlR += (0.78 - (fingerCurlR)) * stance;
    shoulderSwingL += (0.58 * thrust - (shoulderSwingL)) * stance;
    shoulderAbductL += (1.02 - (shoulderAbductL)) * stance;
    elbowBendL += (1.05 - (elbowBendL)) * stance;
    wristPitchL += (-0.35 - lungeEnv * 0.12 - (wristPitchL)) * stance;
    fingerCurlL += (0.18 - (fingerCurlL)) * stance;
    fingerWave0 += (-0.22 - (fingerWave0)) * stance;
    fingerWave1 += (-0.12 - (fingerWave1)) * stance;
    fingerWave2 += (-0.22 - (fingerWave2)) * stance;
    fingerWave3 += (-0.34 - (fingerWave3)) * stance;
    thighSwingR += (-0.82 * thrust - (thighSwingR)) * stance;
    kneeBendR += (0.96 * thrust - (kneeBendR)) * stance;
    anklePitchR += (-0.22 - (anklePitchR)) * stance;
    toePitchR += (0.08 - (toePitchR)) * stance;
    thighSwingL += (0.58 * thrust - (thighSwingL)) * stance;
    kneeBendL += (0.12 - (kneeBendL)) * stance;
    anklePitchL += (0.32 - (anklePitchL)) * stance;
    toePitchL += (0.34 * thrust - (toePitchL)) * stance;
    scarfFlowX += (0.44 * thrust - (scarfFlowX)) * stance;
    coatTailX += (0.42 * thrust - (coatTailX)) * stance;
  }

  if (out) {
    out.runBlend = runBlend;
    out.bobY = bobY;
    out.bodyPitchX = bodyPitchX;
    out.bodyRollZ = bodyRollZ;
    out.hipDropZ = hipDropZ;
    out.pelvisTwistY = pelvisTwistY;
    out.chestTwistY = chestTwistY;
    out.chestLeanX = chestLeanX;
    out.spinePitchX = spinePitchX;
    out.spineTwistY = spineTwistY;
    out.spineRollZ = spineRollZ;
    out.clavicleLiftL = clavicleLiftL;
    out.clavicleLiftR = clavicleLiftR;
    out.clavicleSwingL = clavicleSwingL;
    out.clavicleSwingR = clavicleSwingR;
    out.neckTwistY = neckTwistY;
    out.headPitchX = headPitchX;
    out.headTurnY = headTurnY;
    out.headTiltZ = headTiltZ;
    out.hatTiltX = hatTiltX;
    out.shoulderSwingL = shoulderSwingL;
    out.shoulderSwingR = shoulderSwingR;
    out.shoulderAbductL = shoulderAbductL;
    out.shoulderAbductR = shoulderAbductR;
    out.elbowBendL = elbowBendL;
    out.elbowBendR = elbowBendR;
    out.elbowOutL = elbowOutL;
    out.elbowOutR = elbowOutR;
    out.forearmRollL = forearmRollL;
    out.forearmRollR = forearmRollR;
    out.wristPitchL = wristPitchL;
    out.wristPitchR = wristPitchR;
    out.wristYawL = wristYawL;
    out.wristYawR = wristYawR;
    out.wristRollL = wristRollL;
    out.wristRollR = wristRollR;
    out.thumbCurlL = thumbCurlL;
    out.thumbCurlR = thumbCurlR;
    out.weightShiftX = weightShiftX;
    out.fingerCurlL = fingerCurlL;
    out.fingerCurlR = fingerCurlR;
    out.fingerWave0 = fingerWave0;
    out.fingerWave1 = fingerWave1;
    out.fingerWave2 = fingerWave2;
    out.fingerWave3 = fingerWave3;
    out.thighSwingL = thighSwingL;
    out.thighSwingR = thighSwingR;
    out.kneeBendL = kneeBendL;
    out.kneeBendR = kneeBendR;
    out.anklePitchL = anklePitchL;
    out.anklePitchR = anklePitchR;
    out.toePitchL = toePitchL;
    out.toePitchR = toePitchR;
    out.slingshotDrawPull = slingshotDrawPull;
    out.lanternSwayZ = lanternSwayZ;
    out.lanternSwayX = lanternSwayX;
    out.scarfFlowX = scarfFlowX;
    out.scarfFlowZ = scarfFlowZ;
    out.coatTailX = coatTailX;
    return out;
  }

  return {
    runBlend,
    bobY,
    bodyPitchX,
    bodyRollZ,
    hipDropZ,
    pelvisTwistY,
    chestTwistY,
    chestLeanX,
    spinePitchX,
    spineTwistY,
    spineRollZ,
    clavicleLiftL,
    clavicleLiftR,
    clavicleSwingL,
    clavicleSwingR,
    neckTwistY,
    headPitchX,
    headTurnY,
    headTiltZ,
    hatTiltX,
    shoulderSwingL,
    shoulderSwingR,
    shoulderAbductL,
    shoulderAbductR,
    elbowBendL,
    elbowBendR,
    elbowOutL,
    elbowOutR,
    forearmRollL,
    forearmRollR,
    wristPitchL,
    wristPitchR,
    wristYawL,
    wristYawR,
    wristRollL,
    wristRollR,
    thumbCurlL,
    thumbCurlR,
    weightShiftX,
    fingerCurlL,
    fingerCurlR,
    fingerWave0,
    fingerWave1,
    fingerWave2,
    fingerWave3,
    thighSwingL,
    thighSwingR,
    kneeBendL,
    kneeBendR,
    anklePitchL,
    anklePitchR,
    toePitchL,
    toePitchR,
    slingshotDrawPull,
    lanternSwayZ,
    lanternSwayX,
    scarfFlowX,
    scarfFlowZ,
    coatTailX,
  };
}

/**
 * Computes stereo pan (-1 left .. +1 right) and proximity gain (0..1)
 * relative to camera position & horizontal look direction.
 */
export function computeStereoPan(
  camX: number,
  camZ: number,
  camFwdX: number,
  camFwdZ: number,
  srcX: number,
  srcZ: number,
  maxAudibleRadius = 22
): { pan: number; gain: number } {
  const dx = srcX - camX;
  const dz = srcZ - camZ;
  const dist = Math.hypot(dx, dz);
  if (dist >= maxAudibleRadius) {
    return { pan: 0, gain: 0 };
  }
  const fLen = Math.hypot(camFwdX, camFwdZ) || 1;
  const fx = camFwdX / fLen;
  const fz = camFwdZ / fLen;
  // Right vector in Three.js XZ plane (fwd x up(0,1,0) => (-fz, fx))
  const rx = -fz;
  const rz = fx;
  const dirLen = dist || 1;
  const dotRight = (dx / dirLen) * rx + (dz / dirLen) * rz;
  const pan = Math.max(-0.92, Math.min(0.92, dotRight));
  const rawAtten = 1 - dist / maxAudibleRadius;
  const gain = rawAtten * rawAtten;
  return { pan, gain };
}

/**
 * Smooth proximity blend (0 = hives orbit, 1 = swirling around Garr near Elder Pukhlya).
 * Engages smoothly when distance <= engageRadius and releases gradually past engageRadius + 1.1m.
 */
export function computeBeeSwarmBlend(
  distToPukhlya: number,
  prevBlend = 0,
  engageRadius = 4.8
): number {
  const inner = Math.max(1.2, engageRadius - 1.4);
  const outer = engageRadius + 1.1;
  if (distToPukhlya <= inner) return 1;
  if (distToPukhlya >= outer) return 0;
  const t = clamp01(1 - (distToPukhlya - inner) / (outer - inner));
  const smooth = t * t * (3 - 2 * t);
  return prevBlend * 0.25 + smooth * 0.75;
}

/**
 * Computes zero-allocation-friendly orbital bee coordinates blended between
 * the wooden apiary skeps (11.5, -4.5) and Garr's shoulders/lantern halo.
 */
export function computeBeeTargetCoords(
  beeIndex: number,
  hiveIdx: number,
  radius: number,
  speed: number,
  yBase: number,
  phase: number,
  elapsed: number,
  playerX: number,
  playerZ: number,
  playerOrbitBlend: number,
  out?: { x: number; y: number; z: number; yaw: number }
): { x: number; y: number; z: number; yaw: number } {
  const blend = clamp01(playerOrbitBlend);
  const hiveX = 11.5 + (hiveIdx - 1) * 1.1;
  const hiveZ = -4.5 + (hiveIdx % 2) * 0.4;
  const hiveAngle = elapsed * speed + phase;

  const hX = hiveX + Math.cos(hiveAngle) * radius;
  const hY = yBase + Math.sin(elapsed * 4.5 + phase) * 0.14;
  const hZ = hiveZ + Math.sin(hiveAngle) * radius;

  const pRadius = 0.72 + (beeIndex % 5) * 0.14;
  const pSpeed = speed * 1.35;
  const pAngle = elapsed * pSpeed + phase * 1.25;
  const pX = playerX + Math.cos(pAngle) * pRadius;
  const pY = 0.85 + (beeIndex % 4) * 0.22 + Math.sin(elapsed * 5.2 + phase) * 0.18;
  const pZ = playerZ + Math.sin(pAngle) * pRadius;

  const x = hX + (pX - hX) * blend;
  const y = hY + (pY - hY) * blend;
  const z = hZ + (pZ - hZ) * blend;
  const yaw = -(hiveAngle + (pAngle - hiveAngle) * blend) + Math.PI / 2;

  if (out) {
    out.x = x;
    out.y = y;
    out.z = z;
    out.yaw = yaw;
    return out;
  }

  return { x, y, z, yaw };
}

/**
 * Modulates a GaitPose in-place (zero allocation) for uphill/downhill terrain slope & ridge banking:
 * adds forward chest lean + uphill knee clearance + ankle dorsi/plantar-flexion when climbing or descending.
 */
export function applySlopeToGaitPose(
  pose: GaitPose,
  forwardSlopePitch: number,
  lateralRoll: number,
  isGrounded: boolean
): GaitPose {
  if (!isGrounded) return pose;
  const pitch = Math.max(-0.36, Math.min(0.36, forwardSlopePitch));
  const roll = Math.max(-0.26, Math.min(0.26, lateralRoll));
  if (Math.abs(pitch) > 0.002) {
    const uphill = Math.max(0, pitch);
    const downhill = Math.max(0, -pitch);
    pose.chestLeanX += uphill * 0.42 - downhill * 0.26;
    pose.spinePitchX += uphill * 0.24 - downhill * 0.14;
    pose.headPitchX -= uphill * 0.22 - downhill * 0.12;
    pose.kneeBendL += uphill * 0.36 + downhill * 0.22;
    pose.kneeBendR += uphill * 0.36 + downhill * 0.22;
    pose.anklePitchL += -uphill * 0.34 + downhill * 0.26;
    pose.anklePitchR += -uphill * 0.34 + downhill * 0.26;
    pose.coatTailX += uphill * 0.18;
  }
  if (Math.abs(roll) > 0.002) {
    pose.hipDropZ += roll * 0.32;
    pose.spineRollZ -= roll * 0.24;
  }
  return pose;
}

/**
 * Zero-GC biomechanical refinement for playable protagonist silhouette & winter chill:
 * - Mila walks with lighter forearm poise, gentler hip roll, and brisker ribbon sway.
 * - Low Living Warmth in Winter Frost induces subtle shoulder hunch and rapid chill tremor.
 */
export function applyBiomeAndProtagonistToPose(
  pose: GaitPose,
  elapsed: number,
  protagonist: 'garr' | 'mila',
  coldFactor: number,
  actionMode: ExpressiveActionMode = 'none'
): GaitPose {
  if (protagonist === 'mila' && actionMode === 'none') {
    pose.elbowBendL += 0.08;
    pose.elbowBendR += 0.09;
    pose.shoulderAbductL += 0.03;
    pose.shoulderAbductR -= 0.03;
    pose.wristPitchL *= 0.85;
    pose.wristPitchR *= 0.85;
    pose.scarfFlowX += 0.04 + Math.sin(elapsed * 3.4) * 0.02;
    pose.coatTailX += 0.05;
  }
  const chill = clamp01(coldFactor);
  if (chill > 0.05 && actionMode === 'none') {
    const shiver = Math.sin(elapsed * 22.0) * 0.016 * chill;
    pose.clavicleLiftL += 0.055 * chill;
    pose.clavicleLiftR += 0.055 * chill;
    pose.chestLeanX += 0.055 * chill;
    pose.elbowBendL += 0.14 * chill + shiver;
    pose.elbowBendR += 0.14 * chill - shiver;
    pose.spineRollZ += shiver * 0.8;
    pose.headPitchX += 0.04 * chill;
  }
  return pose;
}

export interface NpcDialogueExpression {
  jawOpen: number;
  browLift: number;
  headNodX: number;
  gesturePulse: number;
  armLiftX: number;
  armSpreadZ: number;
  forearmBendX: number;
  forearmSupinateY: number;
  wristPitchX: number;
  wristRollZ: number;
  fingerOpen: number;
  torsoLeanX: number;
  torsoTurnY: number;
  headTiltZ: number;
}

/**
 * Natural multi-phrase conversational kinematics & expressive hand articulation for speaking humans:
 * Blends incommensurate speech phrasing rhythms so arm elevation, forearm supination (open-palm offer),
 * wrist follow-through, cascading finger opening, torso engagement, and head accents read like a living person.
 */
export function computeNpcDialogueExpression(
  elapsed: number,
  isSpeaking: boolean,
  phaseOffset = 0,
  out?: NpcDialogueExpression
): NpcDialogueExpression {
  const active = isSpeaking ? 1 : 0;
  const t = elapsed + phaseOffset;

  // Speech phrase envelope (natural pauses between sentences instead of nonstop flapping)
  const phraseEnv = active ? clamp01(0.68 + 0.55 * Math.sin(t * 1.15) + 0.30 * Math.cos(t * 0.57 + 0.9)) : 0;
  const syllable = active
    ? Math.max(0, Math.sin(t * 11.2) * 0.55 + Math.sin(t * 16.8) * 0.45) * (0.45 + 0.55 * phraseEnv)
    : 0;
  const jawOpen = 0.014 + syllable * 0.21;
  const browLift = active * (0.002 + Math.max(0, Math.sin(t * 3.1)) * 0.004 * phraseEnv);
  const headNodX = active * (Math.sin(t * 3.6) * 0.048 + Math.sin(t * 1.45) * 0.025) * phraseEnv;
  const gesturePulse = active * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.45 + Math.sin(t * 0.85) * 0.8))) * phraseEnv;

  // Layered non-repetitive conversational hand & forearm articulation
  const beatPrimary = Math.sin(t * 2.35 + 0.4) * 0.65 + Math.sin(t * 1.28 + 1.8) * 0.35;
  const beatLag = Math.sin(t * 2.35 - 0.35) * 0.65 + Math.sin(t * 1.28 + 1.1) * 0.35;
  const openOffer = active * clamp01(0.5 + 0.5 * beatPrimary) * phraseEnv;

  const armLiftX = active * (0.28 + 0.36 * openOffer + Math.max(0, beatPrimary) * 0.14);
  const armSpreadZ = active * (0.12 + 0.18 * openOffer);
  const forearmBendX = active * (0.42 + 0.34 * openOffer + beatLag * 0.10);
  // Natural human palm-up/open supination during explanation
  const forearmSupinateY = active * (0.45 + 0.42 * openOffer);
  const wristPitchX = active * (0.12 * beatLag - 0.14 * openOffer);
  const wristRollZ = active * (0.16 * beatLag + 0.10 * openOffer);
  const fingerOpen = active * clamp01(0.35 + 0.55 * openOffer);
  const torsoLeanX = active * (0.045 + 0.03 * openOffer);
  const torsoTurnY = active * (Math.sin(t * 0.95) * 0.09 * phraseEnv);
  const headTiltZ = active * (Math.sin(t * 1.35 + 0.5) * 0.075 * phraseEnv);

  if (out) {
    out.jawOpen = jawOpen;
    out.browLift = browLift;
    out.headNodX = headNodX;
    out.gesturePulse = gesturePulse;
    out.armLiftX = armLiftX;
    out.armSpreadZ = armSpreadZ;
    out.forearmBendX = forearmBendX;
    out.forearmSupinateY = forearmSupinateY;
    out.wristPitchX = wristPitchX;
    out.wristRollZ = wristRollZ;
    out.fingerOpen = fingerOpen;
    out.torsoLeanX = torsoLeanX;
    out.torsoTurnY = torsoTurnY;
    out.headTiltZ = headTiltZ;
    return out;
  }
  return {
    jawOpen,
    browLift,
    headNodX,
    gesturePulse,
    armLiftX,
    armSpreadZ,
    forearmBendX,
    forearmSupinateY,
    wristPitchX,
    wristRollZ,
    fingerOpen,
    torsoLeanX,
    torsoTurnY,
    headTiltZ,
  };
}

