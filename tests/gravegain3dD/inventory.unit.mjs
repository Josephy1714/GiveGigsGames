// GraveGain3dD Hypercube inventory + food effect contract tests.
// Run: node tests/gravegain3dD/inventory.unit.mjs
import { strict as assert } from 'node:assert';
import {
  FOOD_CATALOG, FOOD_BY_ID, EFFECT_META, createEmptyInventory, addFood, removeFood,
  consumeFood, tickBuffs, serializeInventory, deserializeInventory, inventoryItemCount,
  describeFoodEffects, randomFoodId,
} from '../../games/gravegain3dD/inventory.js';

assert.equal(FOOD_CATALOG.length, 69, 'phase-1 ships exactly 69 food emojis');
assert.equal(new Set(FOOD_CATALOG.map((f) => f.id)).size, 69, 'food ids unique');
assert.equal(new Set(FOOD_CATALOG.map((f) => f.emoji)).size, 69, 'food emojis unique');

const usedEffects = new Set();
for (const food of FOOD_CATALOG) {
  assert.ok(food.emoji && food.name && food.effects, `${food.id} shape`);
  for (const [k, v] of Object.entries(food.effects)) {
    assert.ok(EFFECT_META[k], `${food.id} uses known effect ${k}`);
    assert.ok(Number.isFinite(v), `${food.id}.${k} is numeric`);
    usedEffects.add(k);
  }
}
for (const key of Object.keys(EFFECT_META)) {
  assert.ok(usedEffects.has(key), `effect ${key} appears on at least one food`);
}

const inv = createEmptyInventory();
assert.equal(inventoryItemCount(inv), 0);
assert.ok(addFood(inv, 'ramen', 2));
assert.equal(inv.slots.ramen, 2);
assert.ok(removeFood(inv, 'ramen', 1));
assert.equal(inv.slots.ramen, 1);

const instants = [];
const res = consumeFood(inv, 'ramen', 10, (k, v) => instants.push([k, v]));
assert.ok(res.ok, 'consume ramen');
assert.ok(instants.some(([k]) => k === 'heal'), 'ramen heals');
assert.ok((inv.buffs || []).length > 0, 'ramen applies timed buffs');
const active = tickBuffs(inv, 10.5);
assert.ok(active.maxHp > 0 || active.staminaRegen > 1, 'ramen buffs active');
assert.ok(describeFoodEffects(FOOD_BY_ID.ramen).length > 5);

const round = deserializeInventory(serializeInventory(inv));
assert.deepEqual(round.slots, inv.slots);

const id = randomFoodId(0.42);
assert.ok(FOOD_BY_ID[id], 'randomFoodId returns catalog id');

// Hypercube persistence contract: serialize never includes live buff timers
const ser = serializeInventory(inv);
assert.ok(!('buffs' in ser), 'save payload stores slots only (buffs are runtime)');

console.log(
  `inventory.unit.mjs: passed (69 foods, ${usedEffects.size} effect kinds, consume/buff/serialize ok).`,
);
