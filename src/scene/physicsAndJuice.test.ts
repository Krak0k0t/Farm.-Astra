import test from 'node:test';
import assert from 'node:assert/strict';
import { VerletClothSolver } from './clothPhysics';
import { CameraShakeRig, evaluateParryWindow, HitStopController } from './combatJuice';
import { AssetLoadProgress, AssetProgressTracker, ProceduralTextureCache } from './texturePipeline';

test('VerletClothSolver keeps collar pinned and billows backward cleanly under run and flight', () => {
  const solver = new VerletClothSolver();
  assert.equal(solver.count, 42);

  const geo = solver.createGeometry();
  const posAttr = geo.attributes.position;
  assert.equal(posAttr.count, 42);
  assert.equal(geo.index?.count, 180);

  const pinRestZ0 = solver.restZ[0];
  const hemIdx = 5 * solver.cfg.cols + 3; // bottom center vertex
  const hemRestY = solver.restY[hemIdx];
  const hemRestZ = solver.restZ[hemIdx];

  // Run forward sprint for 20 steps
  for (let i = 0; i < 20; i++) {
    solver.step({
      dt: 0.016,
      elapsed: i * 0.016,
      forwardSpeed: 7.2,
      verticalVel: 0,
      yawDelta: 0,
      isGrounded: true,
      isFlying: false,
      isSwimming: false,
      isFencing: false,
    });
  }
  solver.syncGeometry(geo);

  // Top collar row remains strictly pinned
  assert.equal(solver.cur[2], pinRestZ0);
  // Bottom center vertex billows behind restZ cleanly and remains finite
  assert.ok(Number.isFinite(solver.cur[hemIdx * 3 + 1]));
  assert.ok(solver.cur[hemIdx * 3 + 2] < hemRestZ - 0.02);

  // Flight lifts the cloak hem upward relative to standing sprint
  const sprintHemY = solver.cur[hemIdx * 3 + 1];
  for (let i = 0; i < 25; i++) {
    solver.step({
      dt: 0.016,
      elapsed: 0.4 + i * 0.016,
      forwardSpeed: 7.5,
      verticalVel: 0,
      yawDelta: 0.06,
      isGrounded: false,
      isFlying: true,
      isSwimming: false,
      isFencing: false,
    });
  }
  const flyHemY = solver.cur[hemIdx * 3 + 1];
  assert.ok(flyHemY > sprintHemY);
  assert.ok(flyHemY > hemRestY - 0.15);

  // Swimming floats hem high near water surface without NaN blowup
  for (let i = 0; i < 20; i++) {
    solver.step({
      dt: 0.016,
      elapsed: 0.8 + i * 0.016,
      forwardSpeed: 2.2,
      verticalVel: 0,
      yawDelta: -0.05,
      isGrounded: true,
      isFlying: false,
      isSwimming: true,
      isFencing: false,
    });
  }
  const swimHemX = solver.cur[hemIdx * 3];
  const swimHemY = solver.cur[hemIdx * 3 + 1];
  assert.ok(Number.isFinite(swimHemX) && Number.isFinite(swimHemY));
  assert.ok(swimHemY > hemRestY + 0.02);

  geo.dispose();
});

test('HitStopController clamps duration to 50-100ms, freezes simDt, and recovers cleanly', () => {
  const hitStop = new HitStopController();
  hitStop.trigger(15); // clamped up to 50ms
  const s1 = hitStop.step(0.03);
  assert.equal(s1.hitStopActive, true);
  assert.equal(s1.simDt, 0);
  assert.ok(s1.hitStopRemaining >= 0.015);

  const s2 = hitStop.step(0.03);
  assert.equal(s2.hitStopActive, false);
  assert.ok(s2.simDt > 0);

  hitStop.trigger(400); // clamped down to 100ms
  const s3 = hitStop.step(0.08);
  assert.equal(s3.hitStopActive, true);
  assert.equal(s3.simDt, 0);
  const s4 = hitStop.step(0.03);
  assert.equal(s4.hitStopActive, false);
});

test('CameraShakeRig decays quadratic trauma smoothly and honors reducedShake', () => {
  const fullRig = new CameraShakeRig();
  const reducedRig = new CameraShakeRig();
  fullRig.addTrauma(0.8);
  reducedRig.addTrauma(0.8);

  const fullStep = fullRig.step(0.016, 1.25, false);
  const reducedStep = reducedRig.step(0.016, 1.25, true);

  assert.equal(fullStep.active, true);
  assert.ok(
    Math.hypot(fullStep.offsetX, fullStep.offsetY) >
      Math.hypot(reducedStep.offsetX, reducedStep.offsetY)
  );

  // Decay over 1 second settles trauma to zero
  let settled = fullStep;
  for (let i = 0; i < 60; i++) {
    settled = fullRig.step(0.02, 2.0 + i * 0.02, false);
  }
  assert.equal(settled.active, false);
  assert.equal(fullRig.trauma, 0);
});

test('AssetProgressTracker and ProceduralTextureCache track real loading milestones and cache hits', () => {
  const updates: AssetLoadProgress[] = [];
  const tracker = new AssetProgressTracker(5, (p) => updates.push(p));

  const p1 = tracker.advance('cache', 'Texture cache ready');
  assert.equal(p1.percent, 20);
  const p2 = tracker.advance('ktx2', 'Basis KTX2 ready');
  assert.equal(p2.percent, 40);
  const p3 = tracker.advance('scene', 'World built');
  assert.equal(p3.percent, 60);
  const p4 = tracker.advance('shaders', 'Compiling shaders');
  assert.equal(p4.percent, 80);
  assert.equal(p4.phase, 'shaders');
  const p5 = tracker.complete('Ready');
  assert.equal(p5.percent, 100);
  assert.equal(p5.phase, 'ready');
  assert.equal(updates.length, 5);

  const cache = new ProceduralTextureCache();
  cache.setEntry('skinColor', { bitmap: null, colorSpace: 'srgb', repeatX: 1, repeatY: 1 });
  assert.equal(cache.has('skinColor'), true);
  assert.equal(cache.getStats().size, 1);
  assert.equal(cache.getStats().bitmapCount, 0);
  cache.clear();
  assert.equal(cache.getStats().size, 0);
});

test('evaluateParryWindow distinguishes standard hits from Perfect Parry timing within 50-100ms HitStop', () => {
  const normalHit = evaluateParryWindow(0.1, 0, true);
  assert.equal(normalHit.isParry, false);
  assert.equal(normalHit.hitStopMs, 72);

  const parryByTelegraph = evaluateParryWindow(0.75, 0, true);
  assert.equal(parryByTelegraph.isParry, true);
  assert.ok(parryByTelegraph.hitStopMs >= 50 && parryByTelegraph.hitStopMs <= 100);
  assert.ok(parryByTelegraph.trauma > normalHit.trauma);

  const parryByCounterSwing = evaluateParryWindow(0, -3.1, true);
  assert.equal(parryByCounterSwing.isParry, true);

  const slingshotNonParry = evaluateParryWindow(0.95, 5.0, false);
  assert.equal(slingshotNonParry.isParry, false);
});

test('CameraShakeRig supports directional recoil bias and zero-allocation scratch output', () => {
  const rig = new CameraShakeRig();
  rig.addDirectionalTrauma(0.65, 1, 0);
  const scratch = { offsetX: 0, offsetY: 0, offsetZ: 0, rotZ: 0, pitchX: 0, active: false };
  const out = rig.step(0.016, 0, false, scratch);
  assert.equal(out, scratch);
  assert.equal(out.active, true);
  assert.ok(out.offsetX > 0.04, 'Positive X recoil bias pushes camera cleanly along +X');
});

test('VerletClothSolver winterGust stays bounded under extreme wind and drives finite apron/bow metrics', () => {
  const solver = new VerletClothSolver();
  for (let i = 0; i < 15; i++) {
    solver.step({
      dt: 0.016,
      elapsed: i * 0.016,
      forwardSpeed: 4.5,
      verticalVel: 0,
      yawDelta: 0.02,
      isGrounded: true,
      isFlying: false,
      isSwimming: false,
      isFencing: false,
      windStrength: 99,
      winterGust: 99,
    });
  }
  const hemIdx = 5 * solver.cfg.cols + 3;
  assert.ok(Number.isFinite(solver.cur[hemIdx * 3]));
  assert.ok(Number.isFinite(solver.lastApronFlutter) && solver.lastApronFlutter > 0);
  assert.ok(Number.isFinite(solver.lastBowTilt) && solver.lastBowTilt < 0);
  assert.equal(solver.cur[2], solver.restZ[0]);
});


