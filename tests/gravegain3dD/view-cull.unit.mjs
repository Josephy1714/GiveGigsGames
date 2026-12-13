// Unit tests for camera-front culling helpers.
import { strict as assert } from 'node:assert';
import {
  facingDot,
  shouldRenderInView,
  streamPriority,
  forwardFromYaw,
} from '../../games/gravegain3dD/view-cull.js';

{
  const fwd = forwardFromYaw(0); // +Z
  assert.ok(Math.abs(fwd.z - 1) < 1e-9 && Math.abs(fwd.x) < 1e-9, 'yaw 0 faces +Z');
  assert.ok(facingDot(0, 0, fwd.x, fwd.z, 0, 10) > 0.99, 'ahead is ~1');
  assert.ok(facingDot(0, 0, fwd.x, fwd.z, 0, -10) < -0.99, 'behind is ~-1');
  assert.ok(Math.abs(facingDot(0, 0, fwd.x, fwd.z, 10, 0)) < 0.05, 'side ~0');
}

{
  // Far behind must cull; close behind must keep.
  assert.equal(shouldRenderInView({
    distSq: 200 * 200, facing: -0.9, range: 180, visible: false,
    frontDot: -0.75,
  }), false, 'far behind culls');
  assert.equal(shouldRenderInView({
    distSq: 20 * 20, facing: -0.9, range: 180, visible: false,
  }), true, 'close behind keeps');
  assert.equal(shouldRenderInView({
    distSq: 100 * 100, facing: 0.8, range: 180, visible: false,
  }), true, 'ahead in range keeps');
  // Soft cone: slightly behind still keeps at mid range.
  assert.equal(shouldRenderInView({
    distSq: 100 * 100, facing: -0.5, range: 180, visible: false,
    frontDot: -0.75,
  }), true, 'soft cone keeps mid behind');
  // Hysteresis: already visible stays with slightly worse facing / range.
  assert.equal(shouldRenderInView({
    distSq: 190 * 190, facing: -0.5, range: 180, visible: true,
    keepDot: -0.55, rangeHysteresis: 30,
  }), true, 'visible hysteresis keeps');
}

{
  const ahead = streamPriority(100 * 100, 0.9);
  const behind = streamPriority(100 * 100, -0.9);
  assert.ok(ahead < behind, 'ahead streams before behind at equal distance');
  const nearBehind = streamPriority(40 * 40, -0.5);
  const farAhead = streamPriority(200 * 200, 0.9);
  assert.ok(nearBehind < farAhead, 'near still beats far-ahead for streaming');
}

console.log('view-cull.unit.mjs: camera-front cull helpers passed.');
