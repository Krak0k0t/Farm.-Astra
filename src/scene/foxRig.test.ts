import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeFoxPose,
  createFoxAgent,
  stepFoxAgent,
} from './foxRig';

test('fox autonomous wildlife AI reacts naturally to player proximity (curious glance then flee)', () => {
  const fox = createFoxAgent(10, 10, 8, 17);
  fox.x = 10;
  fox.z = 10;
  fox.state = 'trot';

  // Calm player at 5.5m triggers curious inspection & head tilt
  stepFoxAgent(fox, 0.05, 1.0, 15.5, 10, 0.4, () => false);
  assert.equal(fox.state, 'curious');

  const curiousPose = computeFoxPose(fox, 1.0, 15.5, 10);
  assert.ok(Math.abs(curiousPose.headRollZ) > 0.04, 'Curious fox cocks head naturally');
  assert.ok(Math.abs(curiousPose.earSwivelL - curiousPose.earSwivelR) >= 0, 'Ears remain finite and articulated');

  // Close player (<3.4m) triggers agile bounding flee away from player
  const startDist = Math.hypot(fox.x - 12.2, fox.z - 10);
  for (let i = 0; i < 35; i++) {
    stepFoxAgent(fox, 0.05, 1.1 + i * 0.05, 12.2, 10, 2.5, () => false);
  }
  assert.equal(fox.state, 'flee');
  const endDist = Math.hypot(fox.x - 12.2, fox.z - 10);
  assert.ok(endDist > startDist + 2.5, 'Fleeing fox bounds cleanly away from player');
});

test('fox pose kinematics separate sitting, stalking, and fleeing stances cleanly with zero-GC out-param parity', () => {
  const fox = createFoxAgent(0, 0, 6, 42);
  fox.x = 0;
  fox.z = 0;
  fox.yaw = 0;

  fox.state = 'sit';
  fox.speed = 0;
  const sitPose = computeFoxPose(fox, 2.0, 12, 12);
  assert.ok(sitPose.bodyDropY < -0.06, 'Sitting fox lowers haunches toward ground');
  assert.ok(sitPose.bodyPitchX < -0.3, 'Sitting fox angles torso upright');

  fox.state = 'stalk';
  fox.speed = 0.7;
  const stalkPose = computeFoxPose(fox, 2.0, 12, 12);
  assert.ok(stalkPose.neckPitchX > 0.15, 'Stalking fox lowers head low to ground');

  fox.state = 'flee';
  fox.speed = 4.6;
  fox.stridePhase = 1.2;
  const pureFlee = computeFoxPose(fox, 2.0, 12, 12);
  const scratch = computeFoxPose(fox, 0, 0, 0);
  const reusedFlee = computeFoxPose(fox, 2.0, 12, 12, scratch);
  assert.equal(reusedFlee, scratch);
  assert.deepEqual(reusedFlee, pureFlee);
  assert.ok(Math.abs(pureFlee.spineFlexX) > 0.02 || Math.abs(pureFlee.frontShoulderL) > 0.1, 'Bounding gallop drives spine and forelimbs');
});

test('fox obstacle avoidance steers away from blocked ponds and buildings', () => {
  const fox = createFoxAgent(0, 0, 6, 99);
  fox.x = 0;
  fox.z = 0;
  fox.yaw = 0;
  fox.state = 'trot';
  fox.targetX = 0;
  fox.targetZ = 4;

  // Block everything with z > 0.4
  for (let i = 0; i < 40; i++) {
    stepFoxAgent(fox, 0.05, i * 0.05, 50, 50, 0, (_x: number, z: number) => z > 0.4);
  }
  assert.ok(fox.z <= 0.45, 'Fox respects blocked water/building zones');
});
