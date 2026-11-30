// GraveGain3dD death-pose contract tests (Node, no browser).
// Bodies must come to rest ON the ground — root y settles near +0.35 so the
// ~0.3-thick prone torso clears the dirt instead of sinking through it.
// Run: node tests/gravegain3dD/death-ground.unit.mjs
import { strict as assert } from 'node:assert';
import { ensureAnim, startDeath, updateDeath, poseGetUp, resetAnim } from '../../games/gravegain3dD/realistic-animation.js';

import { startEntityRagdoll, updateRagdoll, vehicleRagdollSurface } from '../../games/gravegain3dD/ragdoll.js';

function stubRig() {
  const node = () => ({ rotation: { x: 0, y: 0, z: 0 }, position: { x: 0, y: 0.12, z: 0 }, scaling: { x: 1, y: 1, z: 1 } });
  return {
    root: { rotation: { x: 0, y: 0, z: 0 }, position: { x: 0, y: 0.12, z: 0 } },
    torso: node(), legL: node(), legR: node(), kneeL: node(), kneeR: node(),
    armL: node(), armR: node(),
    face: { jaw: { rotation: { x: 0 } }, lidL: { scaling: { x: 1 } }, lidR: { scaling: { x: 1 } } },
  };
}

const rig = stubRig();
const st = ensureAnim(rig);
startDeath(st, 0, -1);
assert.equal(st.deathT, 0, 'startDeath arms the timeline');
assert.equal(st.dead, false, 'not dead at start');

let minY = Infinity;
let settled = false;
for (let i = 0; i < 160; i++) {
  const done = updateDeath(rig, st, 1 / 60);
  minY = Math.min(minY, rig.root.position.y);
  if (done) { settled = true; break; }
}
assert.ok(settled, 'death timeline settles');
assert.ok(st.dead, 'dead flag set at rest');
assert.ok(minY >= -0.02, `root never sinks meaningfully (min y=${minY.toFixed(3)})`);
const restY = rig.root.position.y;
assert.ok(restY >= 0.2 && restY <= 0.6, `body rests on the ground (y=${restY.toFixed(3)})`);
assert.ok(
  Math.abs(rig.root.rotation.x - (Math.PI / 2 + 0.18)) < 0.15,
  `body lies flat (rot.x=${rig.root.rotation.x.toFixed(3)})`
);

// resetAnim clears the timeline for the next life.
resetAnim(rig, st);
assert.equal(st.deathT, -1, 'reset clears deathT');
assert.equal(st.dead, false, 'reset clears dead flag');
assert.equal(rig.root.rotation.x, 0, 'reset levels the root');

const survivor = stubRig();
const hillside = 6.12;
assert.equal(poseGetUp(survivor, 0.48, hillside), false);
assert.ok(survivor.root.rotation.x < -1.4);
assert.ok(survivor.root.position.y > hillside);
assert.equal(poseGetUp(survivor, 1.03, hillside), false);
assert.ok(survivor.kneeL.rotation.x < -1);
assert.equal(poseGetUp(survivor, 1.5, hillside), true);
assert.equal(survivor.root.position.y, hillside);
assert.equal(survivor.root.rotation.x, 0);
assert.equal(survivor.kneeL.rotation.x, 0);

const car = { pos: { x: 0, y: 6, z: 0 }, rotY: Math.PI / 2, spec: { w: 2, h: 1.4, l: 4.8 } };
const carSurface = vehicleRagdollSurface(car);
assert.ok(carSurface(0, 0) > carSurface(2.3, 0), 'cabin supports the body above the hood');
assert.equal(carSurface(0, 1.2), -Infinity, 'rotated car does not support points outside its width');
const struck = { pos: { x: 0, y: 6.12, z: 0 }, rotY: 0, rig: stubRig() };
const body = startEntityRagdoll(struck, 1, 0, 9);
for (let i = 0; i < 5; i++) updateRagdoll(struck, 1 / 30, (x, z) => Math.max(6, carSurface(x, z)));
assert.ok(body.particles.find((particle) => particle.name === 'hips').y >= carSurface(0, 0));
assert.ok(struck.rig.root.position.y > 6, 'ragdoll renders at the elevated car and terrain');
assert.ok(struck.pos.x > 0, 'impact carries momentum');

console.log(`death-ground.unit.mjs: passed (min y=${minY.toFixed(2)}, rest y=${restY.toFixed(2)}).`);
