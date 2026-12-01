// GraveGain3dD battle-royale systems unit tests (Node, no browser/Babylon needed).
// Covers the pure exported helpers: BR_RARITIES tuning, brRollRarity banding,
// and steerToward yaw correction used by rival drivers.
// Run: node tests/gravegain3dD/br-systems.unit.mjs
import { strict as assert } from 'node:assert';
import {
  BR_RARITIES,
  brRollRarity,
  steerToward,
} from '../../games/gravegain3dD/battle-royale.js';

// --- Rarity table: five tiers, weights sum to a 0-100 roll, mults climb ---
const ids = Object.keys(BR_RARITIES);
assert.deepEqual(ids, ['common', 'uncommon', 'rare', 'epic', 'legendary'], 'rarity order');
const totalWeight = ids.reduce((a, id) => a + BR_RARITIES[id].weight, 0);
assert.equal(totalWeight, 100, 'weights sum to 100');
const mults = ids.map((id) => BR_RARITIES[id].mult);
assert.deepEqual([...mults].sort((a, b) => a - b), mults, 'multipliers ascend');
assert.ok(mults[0] === 1 && mults[mults.length - 1] > 1.5, 'common x1 to legendary top');
for (const id of ids) {
  assert.ok(/^#[0-9a-f]{6}$/i.test(BR_RARITIES[id].color), `${id} color hex`);
  assert.ok(BR_RARITIES[id].name.length > 0, `${id} name`);
}

// --- Roll banding is deterministic on the roll input ---
assert.equal(brRollRarity(0), 'common', 'roll 0');
assert.equal(brRollRarity(41.9), 'common', 'common top edge');
assert.equal(brRollRarity(42), 'uncommon', 'uncommon bottom edge');
assert.equal(brRollRarity(71.9), 'uncommon', 'uncommon top edge');
assert.equal(brRollRarity(72), 'rare', 'rare bottom edge');
assert.equal(brRollRarity(87.9), 'rare', 'rare top edge');
assert.equal(brRollRarity(88), 'epic', 'epic bottom edge');
assert.equal(brRollRarity(95.9), 'epic', 'epic top edge');
assert.equal(brRollRarity(96), 'legendary', 'legendary bottom edge');
assert.equal(brRollRarity(99.9), 'legendary', 'legendary top edge');
assert.equal(brRollRarity(100), 'common', 'roll 100 falls back to common');
assert.equal(brRollRarity(-5), 'common', 'negative roll falls back to common');

// --- steerToward: shortest signed correction, wrapped to [-PI, PI] ---
const approx = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ~= ${b}`);
approx(steerToward(0, 0), 0);
approx(steerToward(0, 1), 1);
approx(steerToward(1, 0), -1);
approx(steerToward(0, Math.PI), Math.PI);
approx(steerToward(0, -Math.PI), -Math.PI);
approx(steerToward(Math.PI - 0.1, -Math.PI + 0.1), 0.2); // wraps the short way
approx(steerToward(-Math.PI + 0.1, Math.PI - 0.1), -0.2); // wraps the short way
approx(steerToward(3, -3), -3 + 3 - 2 * Math.PI + 2 * Math.PI + (2 * Math.PI - 6), 1e-9);
const wrapped = steerToward(3, -3);
assert.ok(wrapped >= -Math.PI && wrapped <= Math.PI, 'output wrapped');
assert.ok(Math.abs(wrapped) < Math.PI - 1, 'short way around, not the long way');
for (const [from, to] of [[0.5, 2.1], [-2.4, 1.1], [2.9, -2.9], [-3.1, 3.1]]) {
  const d = steerToward(from, to);
  assert.ok(d >= -Math.PI && d <= Math.PI, `wrapped [${from}, ${to}]`);
  approx((from + d + Math.PI * 3) % (Math.PI * 2) - Math.PI, (to + Math.PI * 3) % (Math.PI * 2) - Math.PI);
}

console.log('br-systems.unit: all assertions passed');
