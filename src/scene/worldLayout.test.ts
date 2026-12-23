import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUS_STOP_POS,
  computeMeadowGroundTint,
  computeTerrainSlopeAngles,
  getEasternBrookCenterX,
  getMeadowTerrainHeight,
  isInMeadowWater,
  ORCHARD_POS,
  OUTER_LANDMARKS,
  POST_OFFICE_POS,
  WORLD_BOUNDS,
} from './worldLayout';

test('homestead inner circle and southern bus lane remain strictly flat at y = 0', () => {
  assert.equal(getMeadowTerrainHeight(0, 0), 0);
  assert.equal(getMeadowTerrainHeight(-14.2, -4.4), 0);
  assert.equal(getMeadowTerrainHeight(13.8, -6.5), 0);
  assert.equal(getMeadowTerrainHeight(7.6, 4.6), 0);
  assert.equal(getMeadowTerrainHeight(2.4, 17.5), 0);
  assert.equal(getMeadowTerrainHeight(0, 25), 0);
});

test('outer landmarks and orchard rest cleanly on calibrated pads and terrain expands smoothly', () => {
  assert.ok(WORLD_BOUNDS.maxX >= 60 && WORLD_BOUNDS.groundRadius >= 200);

  const windmill = OUTER_LANDMARKS.find((l) => l.id === 'windmill');
  assert.ok(windmill);
  assert.ok(Math.abs(getMeadowTerrainHeight(windmill.x, windmill.z) - windmill.elevation) < 0.05);

  const well = OUTER_LANDMARKS.find((l) => l.id === 'old_well');
  assert.ok(well);
  assert.ok(Math.abs(getMeadowTerrainHeight(well.x, well.z) - well.elevation) < 0.05);

  const ridge = OUTER_LANDMARKS.find((l) => l.id === 'watch_ridge');
  assert.ok(ridge);
  assert.ok(Math.abs(getMeadowTerrainHeight(ridge.x, ridge.z) - ridge.elevation) < 0.05);

  assert.ok(Math.abs(getMeadowTerrainHeight(ORCHARD_POS.x, ORCHARD_POS.z) - ORCHARD_POS.elevation) < 0.05);
});

test('eastern meadow brook carves water channel while arched bridge and cedar dock stay dry', () => {
  const brookAt0 = getEasternBrookCenterX(0);
  assert.ok(getMeadowTerrainHeight(brookAt0, 0) < -0.2);
  assert.equal(isInMeadowWater(brookAt0, 0), true);

  // Pond water also detects swimming
  assert.equal(isInMeadowWater(7.6, 4.6), true);

  // Standing squarely on the arched footbridge deck (33, 12) stays dry and elevated
  assert.equal(isInMeadowWater(33.0, 12.0), false);
  assert.ok(getMeadowTerrainHeight(33.0, 12.0) > 0.35);

  // Standing on the cedar dock planks stays dry while outer cove basin is swimmable water
  assert.equal(isInMeadowWater(36.5, 36.5), false);
  assert.equal(isInMeadowWater(40.2, 36.5), true);
});

test('terrain slope angles stay zero on flat ground and detect uphill climb toward windmill', () => {
  const flatSlope = computeTerrainSlopeAngles(0, 9.2, 0);
  assert.equal(flatSlope.forwardSlopePitch, 0);
  assert.equal(flatSlope.lateralRoll, 0);

  // Climbing the eastern brook bridge ramp (x = 30.8 -> 33.0 facing +X) produces positive pitch
  const bridgeRamp = computeTerrainSlopeAngles(31.2, 12.0, Math.PI / 2);
  assert.ok(bridgeRamp.forwardSlopePitch > 0.04, 'Climbing arched bridge yields uphill pitch');
});

test('per-vertex biome ground tint enriches soil lanes, mossy brook banks, and orchard warmth', () => {
  const roadTint = computeMeadowGroundTint(0, 12);
  const brookX = getEasternBrookCenterX(0);
  const brookTint = computeMeadowGroundTint(brookX, 0);
  const orchardTint = computeMeadowGroundTint(ORCHARD_POS.x, ORCHARD_POS.z);

  assert.ok(roadTint[0] > brookTint[0], 'Gravel/loam lane stays warmer in red channel than mossy brook');
  assert.ok(orchardTint[0] > brookTint[0] && orchardTint[1] >= 0.98, 'Orchard grass holds sunlit warmth');
});

test('southern Act II Post Office plinth and Bus Stop stay strictly flat, dry, and well-spaced across lane', () => {
  const boothSamples: Array<[number, number]> = [
    [POST_OFFICE_POS.x, POST_OFFICE_POS.z],
    [POST_OFFICE_POS.x - 1.15, POST_OFFICE_POS.z - 0.95],
    [POST_OFFICE_POS.x + 1.15, POST_OFFICE_POS.z + 0.95],
    [POST_OFFICE_POS.interactX, POST_OFFICE_POS.interactZ],
    [BUS_STOP_POS.x, BUS_STOP_POS.z],
  ];
  for (const [sx, sz] of boothSamples) {
    assert.equal(getMeadowTerrainHeight(sx, sz), 0, `Expected flat ground at (${sx}, ${sz})`);
    assert.equal(isInMeadowWater(sx, sz), false, `Expected dry footing at (${sx}, ${sz})`);
  }
  const slope = computeTerrainSlopeAngles(POST_OFFICE_POS.x, POST_OFFICE_POS.z, Math.PI / 2);
  assert.equal(slope.forwardSlopePitch, 0);
  assert.equal(slope.lateralRoll, 0);

  const crossLaneSpacing = Math.hypot(
    BUS_STOP_POS.x - POST_OFFICE_POS.x,
    BUS_STOP_POS.z - POST_OFFICE_POS.z
  );
  assert.ok(crossLaneSpacing >= 4.5, 'Post Office booth and Bus Stop shelter leave wide cobblestone walkway between them');

  const postApronTint = computeMeadowGroundTint(POST_OFFICE_POS.x, POST_OFFICE_POS.z);
  const brookTint = computeMeadowGroundTint(getEasternBrookCenterX(0), 0);
  assert.ok(postApronTint[0] > brookTint[0], 'Post Office apron receives compacted earthen warmth');
});

