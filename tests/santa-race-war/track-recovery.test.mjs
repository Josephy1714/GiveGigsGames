import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrackRecovery, updateTrackRecovery } from '../../games/santa-race-war/src/core/track-recovery.js';

const road = { source: 'main', s: 120, halfWidth: 6, distanceToCenterline: 2,
  pos: { x: 0, y: 0, z: 0 }, tangent: { x: 0, y: 0, z: 1 } };
const position = { x: 0, y: 1, z: 0 };
const forward = { x: 0, y: 0, z: 1 };
const backward = { x: 0, y: 0, z: -1 };

test('sustained wrong-way driving returns to the last safe position', () => {
  const recovery = createTrackRecovery();
  assert.equal(updateTrackRecovery(recovery, road, position, forward, 1, 0.25), false);
  assert.equal(recovery.safeS, 120);
  for (let i = 0; i < 15; i++) {
    assert.equal(updateTrackRecovery(recovery, { ...road, s: 150 }, position, backward, 1, 0.25), false);
  }
  assert.equal(updateTrackRecovery(recovery, road, position, backward, 1, 0.25), true);
  assert.equal(recovery.safeS, 120);
});

test('brief excursions reset; sustained off-track driving recovers', () => {
  const recovery = createTrackRecovery();
  const outside = { ...road, distanceToCenterline: 20 };
  for (let i = 0; i < 8; i++) assert.equal(updateTrackRecovery(recovery, outside, position, forward, 1, 0.25), false);
  updateTrackRecovery(recovery, road, position, forward, 1, 0.25);
  for (let i = 0; i < 9; i++) assert.equal(updateTrackRecovery(recovery, outside, position, forward, 1, 0.25), false);
  assert.equal(updateTrackRecovery(recovery, outside, position, forward, 1, 0.25), true);
});

test('reverse circuits and backwards travel use the active direction', () => {
  const recovery = createTrackRecovery();
  updateTrackRecovery(recovery, road, position, backward, -1, 0.25);
  assert.equal(recovery.safeS, 120);
  for (let i = 0; i < 16; i++) {
    assert.equal(updateTrackRecovery(recovery, road, position, backward, -1, 0.25, { x: 0, y: 0, z: 5 }), i === 15);
  }
});
