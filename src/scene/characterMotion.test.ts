import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyBiomeAndProtagonistToPose,
  applySlopeToGaitPose,
  computeBeeSwarmBlend,
  computeBeeTargetCoords,
  computeBlinkEnvelope,
  computeFacialExpression,
  computeGaitProfile,
  computeNpcDialogueExpression,
  computeStereoPan,
  shouldSkipHighDetailLod,
} from './characterMotion';

test('computeGaitProfile blends idle, walk, and running stride mechanics cleanly', () => {
  const idle = computeGaitProfile(0, 0, 0, 1.2, true);
  assert.equal(idle.runBlend, 0);
  assert.ok(Math.abs(idle.thighSwingL) < 0.001);
  assert.ok(Math.abs(idle.chestLeanX) < 0.05);

  const walk = computeGaitProfile(0.75, Math.PI / 2, 0, 1.2, true);
  assert.equal(walk.runBlend, 0);
  assert.ok(Math.abs(walk.thighSwingL) > 0.25);
  assert.equal(Math.sign(walk.shoulderSwingL), -Math.sign(walk.thighSwingL));
  assert.equal(Math.sign(walk.chestTwistY), -Math.sign(walk.pelvisTwistY));

  const run = computeGaitProfile(1.25, Math.PI / 2, 1.5, 1.2, true);
  assert.ok(run.runBlend > 0.95);
  assert.ok(run.chestLeanX > walk.chestLeanX);
  assert.ok(run.elbowBendL > walk.elbowBendL);
  assert.ok(run.scarfFlowX > walk.scarfFlowX);
  assert.ok(run.spinePitchX > walk.spinePitchX);
  assert.ok(run.clavicleLiftL > 0);
  assert.ok(run.toePitchL >= 0 && run.toePitchR >= 0);

  const airborne = computeGaitProfile(1.0, 2.0, 0, 1.2, false);
  assert.ok(airborne.kneeBendL > 0.45 && airborne.kneeBendR > 0.3);
});

test('computeGaitProfile solves swim, fly, aim_shoot, and fence_lunge full-body poses accurately', () => {
  const swim = computeGaitProfile(0.65, 1.5, 0.2, 2.1, true, 'swim', 0);
  assert.ok(swim.bodyPitchX > 0.9, 'Swimmer torso leans horizontally across pond water');
  assert.ok(swim.headPitchX < -0.6, 'Swimmer lifts chin above water');
  assert.ok(swim.shoulderAbductL > 0.3 && swim.shoulderAbductR < -0.3);

  const fly = computeGaitProfile(1.1, 4.0, 2.2, 1.8, false, 'fly', 0);
  assert.ok(fly.shoulderAbductL > 1.0 && fly.shoulderAbductR < -1.0, 'Arms spread wide for wind glide');
  assert.ok(Math.abs(fly.bodyRollZ) > 0.05, 'Body banks smoothly into flight turns');
  assert.ok(fly.coatTailX > 0.4 && fly.scarfFlowX > 0.4);

  const aim = computeGaitProfile(0, 0, 0, 1.0, true, 'aim_shoot', 0.35);
  assert.ok(aim.shoulderSwingL < -1.2 && aim.elbowBendL < 0.25, 'Left arm extends forward bracing slingshot');
  assert.ok(aim.elbowBendR > 0.8 && aim.headTurnY > 0.15, 'Right arm draws back toward cheek while head aligns');
  assert.ok(aim.slingshotDrawPull > 0.8, 'Slingshot elastic band stretches during full draw');

  const lunge = computeGaitProfile(0.5, 1.0, 0, 1.0, true, 'fence_lunge', 0.32);
  assert.ok(lunge.shoulderSwingR < -1.2, 'Right fencing arm thrusts cane forward');
  assert.ok(lunge.thighSwingR < -0.5 && lunge.kneeBendR > 0.65, 'Front leg sinks into deep fencing lunge');
  assert.ok(lunge.shoulderAbductL > 0.8, 'Rear arm rises in fencing guard counterbalance');
});

test('computeFacialExpression and shouldSkipHighDetailLod produce calibrated facial kinematics and LOD cuts', () => {
  const idleFace = computeFacialExpression(0.1, false, false, 0.1, 0, 'none');
  const talkingFace = computeFacialExpression(0.1, false, false, 0.1, 0.95, 'none');
  const aimingFace = computeFacialExpression(1.2, false, false, 0.2, 0, 'aim_shoot');
  const dreadFace = computeFacialExpression(1.2, false, false, 0.72, 0, 'none');

  assert.ok(talkingFace.browLift > idleFace.browLift);
  assert.ok(talkingFace.lipPart > idleFace.lipPart);
  assert.ok(aimingFace.squint > 0.5 && aimingFace.browTilt > 0.1);
  assert.ok(aimingFace.lipPurse > 0.1);
  assert.ok(dreadFace.browInner > 0);
  assert.ok(idleFace.cheekLift >= 0);

  assert.equal(shouldSkipHighDetailLod(8.5, false), false);
  assert.equal(shouldSkipHighDetailLod(22.0, false), true);
  assert.equal(shouldSkipHighDetailLod(25.0, true), false);
});

test('computeBlinkEnvelope smoothly opens and closes eyelids cleanly', () => {
  assert.equal(computeBlinkEnvelope(2.0, 4.0, 0), 0);
  const closing = computeBlinkEnvelope(0.06, 4.0, 0);
  assert.ok(closing > 0.2 && closing <= 1.0);
  assert.equal(computeBlinkEnvelope(0.25, 4.0, 0), 0);
});

test('computeStereoPan computes left/right pan and distance attenuation accurately', () => {
  // Looking straight north (-Z): fwd=(0, -1) -> right vector is (+1, 0)
  const rightSrc = computeStereoPan(0, 0, 0, -1, 6, 0, 22);
  assert.ok(rightSrc.pan > 0.85);
  assert.ok(rightSrc.gain > 0.45 && rightSrc.gain < 0.7);

  const leftSrc = computeStereoPan(0, 0, 0, -1, -6, 0, 22);
  assert.ok(leftSrc.pan < -0.85);

  const farSrc = computeStereoPan(0, 0, 0, -1, 30, 0, 22);
  assert.equal(farSrc.gain, 0);
});

test('computeBeeSwarmBlend and computeBeeTargetCoords shift swarm from hives to player on approach', () => {
  assert.equal(computeBeeSwarmBlend(2.0, 0, 4.8), 1);
  assert.equal(computeBeeSwarmBlend(9.0, 1, 4.8), 0);
  const midBlend = computeBeeSwarmBlend(4.8, 0, 4.8);
  assert.ok(midBlend > 0.2 && midBlend < 0.9);

  // When blend=0, bees stay near hives (11.5, -4.5)
  const atHives = computeBeeTargetCoords(1, 1, 0.7, 2.2, 1.35, 0.4, 2.0, 0, 0, 0);
  assert.ok(Math.hypot(atHives.x - 11.5, atHives.z + 4.5) < 2.2);
  assert.ok(atHives.y > 0.9 && atHives.y < 2.1);

  // When blend=1, bees orbit around player (8.5, -1.5)
  const aroundPlayer = computeBeeTargetCoords(1, 1, 0.7, 2.2, 1.35, 0.4, 2.0, 8.5, -1.5, 1);
  const distToPlayer = Math.hypot(aroundPlayer.x - 8.5, aroundPlayer.z + 1.5);
  assert.ok(distToPlayer > 0.5 && distToPlayer < 1.8);
  assert.ok(aroundPlayer.y > 0.7 && aroundPlayer.y < 2.4);
});

test('zero-allocation out parameters match pure allocations identically', () => {
  const gaitScratch = computeGaitProfile(0, 0, 0, 0, true);
  const faceScratch = computeFacialExpression(0, false, false, 0, 0, 'none');
  const beeScratch = { x: 0, y: 0, z: 0, yaw: 0 };

  const modes = ['none', 'swim', 'fly', 'aim_shoot', 'fence_lunge'] as const;
  for (const mode of modes) {
    const pureGait = computeGaitProfile(1.15, 3.2, 1.4, 4.7, mode !== 'fly', mode, 0.22);
    const reusedGait = computeGaitProfile(1.15, 3.2, 1.4, 4.7, mode !== 'fly', mode, 0.22, gaitScratch);
    assert.equal(reusedGait, gaitScratch);
    assert.deepEqual(reusedGait, pureGait);

    const pureFace = computeFacialExpression(4.7, true, true, 0.65, 0.7, mode);
    const reusedFace = computeFacialExpression(4.7, true, true, 0.65, 0.7, mode, faceScratch);
    assert.equal(reusedFace, faceScratch);
    assert.deepEqual(reusedFace, pureFace);
  }

  const pureBee = computeBeeTargetCoords(3, 2, 0.85, 2.4, 1.4, 0.9, 5.5, 4.2, -1.8, 0.6);
  const reusedBee = computeBeeTargetCoords(3, 2, 0.85, 2.4, 1.4, 0.9, 5.5, 4.2, -1.8, 0.6, beeScratch);
  assert.equal(reusedBee, beeScratch);
  assert.deepEqual(reusedBee, pureBee);
});

test('applySlopeToGaitPose adapts uphill knees/torso and computeNpcDialogueExpression animates active speech', () => {
  const baseWalk = computeGaitProfile(0.75, Math.PI / 2, 0, 1.0, true);
  const baseChest = baseWalk.chestLeanX;
  const baseKnee = baseWalk.kneeBendL;
  applySlopeToGaitPose(baseWalk, 0.25, 0.08, true);
  assert.ok(baseWalk.chestLeanX > baseChest, 'Uphill climb leans torso forward');
  assert.ok(baseWalk.kneeBendL > baseKnee, 'Uphill climb adds knee clearance');

  const silentNpc = computeNpcDialogueExpression(0.12, false, 0);
  const speakingNpc = computeNpcDialogueExpression(0.12, true, 0);
  assert.ok(speakingNpc.jawOpen > silentNpc.jawOpen, 'Speaking NPC opens jaw rhythmically');
  assert.ok(speakingNpc.browLift > silentNpc.browLift);
  assert.ok(speakingNpc.gesturePulse > 0);
});

test('computeGaitProfile absorbs landing impact through knees/ankles and banks smoothly into sharp turns', () => {
  const flatWalk = computeGaitProfile(0.85, 1.0, 0, 1.5, true, 'none', 0, undefined, 0);
  const landed = computeGaitProfile(0.85, 1.0, 0, 1.5, true, 'none', 0, undefined, 0.8);
  assert.ok(landed.kneeBendL > flatWalk.kneeBendL + 0.3, 'Landing compresses knees proportionally');
  assert.ok(landed.bobY < flatWalk.bobY - 0.05, 'Landing lowers center of mass smoothly');
  assert.ok(landed.chestLeanX > flatWalk.chestLeanX, 'Landing leans chest forward cleanly');

  const sharpTurn = computeGaitProfile(1.25, 1.0, 4.0, 1.5, true);
  assert.ok(Math.abs(sharpTurn.bodyRollZ) > Math.abs(flatWalk.bodyRollZ) + 0.06);
  assert.ok(Math.abs(sharpTurn.pelvisTwistY) > 0.01);

  const swimFace = computeFacialExpression(0.5, true, false, 0, 0, 'swim');
  assert.ok(swimFace.squint >= 0.2 && swimFace.lipPurse > 0.1);
  const bankedFly = computeGaitProfile(1.0, 2.0, 3.0, 1.2, false, 'fly', 0);
  assert.notEqual(bankedFly.shoulderSwingL, bankedFly.shoulderSwingR);
});

test('applyBiomeAndProtagonistToPose adapts Mila poise and Winter Frost cold posture without allocations', () => {
  const garrPose = computeGaitProfile(0.6, 1.2, 0, 1.4, true);
  const milaPose = computeGaitProfile(0.6, 1.2, 0, 1.4, true);
  applyBiomeAndProtagonistToPose(milaPose, 1.4, 'mila', 0, 'none');
  assert.ok(milaPose.elbowBendL > garrPose.elbowBendL, 'Mila adopts graceful lifted forearm poise');
  assert.ok(milaPose.scarfFlowX > garrPose.scarfFlowX);

  const warmPose = computeGaitProfile(0, 0, 0, 0.8, true);
  const coldPose = computeGaitProfile(0, 0, 0, 0.8, true);
  applyBiomeAndProtagonistToPose(coldPose, 0.8, 'garr', 0.9, 'none');
  assert.ok(coldPose.clavicleLiftL > warmPose.clavicleLiftL, 'Cold weather hunches shoulders');
  assert.ok(coldPose.chestLeanX > warmPose.chestLeanX, 'Cold weather tucks chest forward');
  assert.ok(coldPose.elbowBendL > warmPose.elbowBendL + 0.1, 'Cold weather pulls arms inward');
});

test('human forearm pronation, wrist articulation, weight shift, and conversational NPC hands animate naturally with zero-GC parity', () => {
  const idle = computeGaitProfile(0, 0, 0, 3.2, true);
  assert.ok(Math.abs(idle.weightShiftX) > 0.002, 'Standing human subtly shifts weight side-to-side');
  assert.ok(Math.abs(idle.forearmRollL) > 0.05 && Math.abs(idle.forearmRollR) > 0.05, 'Natural inward forearm pronation');
  assert.ok(idle.thumbCurlL > 0.15 && idle.thumbCurlR > 0.15);

  const walk = computeGaitProfile(0.85, 1.3, 0, 2.0, true);
  assert.ok(Math.abs(walk.wristYawL) + Math.abs(walk.wristRollL) > 0.01, 'Walking produces secondary wrist lag');

  const scratchNpc = computeNpcDialogueExpression(0, false, 0);
  const pureSpeak = computeNpcDialogueExpression(1.25, true, 0.4);
  const reusedSpeak = computeNpcDialogueExpression(1.25, true, 0.4, scratchNpc);
  assert.equal(reusedSpeak, scratchNpc);
  assert.deepEqual(reusedSpeak, pureSpeak);
  assert.ok(pureSpeak.armLiftX > 0.25, 'Speaking NPC raises gesturing arm');
  assert.ok(pureSpeak.forearmSupinateY > 0.4, 'Speaking NPC opens palm via forearm supination');
  assert.ok(pureSpeak.fingerOpen > 0.3, 'Speaking NPC opens fingers expressively');
});




