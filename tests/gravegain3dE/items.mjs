import assert from 'node:assert/strict';
import { EXTRA_ITEMS, STOCK, TROPHY_DROPS } from '../../games/gravegain3dE/items.js';
import { enemyLoot, inventory, items, sellItem, slots } from '../../games/gravegain3dE/loot.js';
import { rosterIds } from '../../games/gravegain3dE/enemies.js';
import { attachChronicle, useItem } from '../../games/gravegain3dE/chronicle.js';
import { createWorld, maxHealth } from '../../games/gravegain3dE/simulation.js';

// The catalog holds exactly 500 new items on top of the 11 base goods.
const baseIds = ['moonstone', 'fang', 'relic', 'crown', 'blade', 'hide', 'plate', 'mail', 'ring', 'amulet', 'charm'];
const ids = Object.keys(EXTRA_ITEMS);
assert.equal(ids.length, 500);
assert.equal(Object.keys(items).length, 511);
for (const id of baseIds) assert(!Object.hasOwn(EXTRA_ITEMS, id), 'collision: ' + id);
for (const id of ids) {
  assert.match(id, /^[a-z0-9_]+$/, 'bad id: ' + id);
  assert.equal(typeof EXTRA_ITEMS[id].name, 'string', 'nameless: ' + id);
}

// Every entry is exactly one thing: gear, a tonic, or a trophy.
const kinds = { weapon: 0, armor: 0, jewelry: 0, tonic: 0, trophy: 0 };
for (const [id, item] of Object.entries(EXTRA_ITEMS)) {
  const isGear = item.slot && slots.includes(item.slot);
  if (isGear) {
    kinds[item.slot]++;
    if (item.slot === 'weapon') assert(item.damage > 0, 'dmg: ' + id);
    if (item.slot === 'armor') assert(item.vitality > 0, 'vit: ' + id);
    if (item.slot === 'jewelry') assert(Number(item.haste) > 1 || item.vitality > 0, 'jewel: ' + id);
  } else if (item.heal) {
    kinds.tonic++;
    assert(item.heal > 0, 'heal: ' + id);
    assert(!item.slot && !item.value && !item.damage, 'tonic has extra stats: ' + id);
  } else if (item.value) {
    kinds.trophy++;
    assert(item.value > 0, 'value: ' + id);
    assert(!item.slot && !item.heal && !item.cost, 'trophy has extra stats: ' + id);
  } else {
    assert.fail('unclassified item: ' + id);
  }
  if (item.cost !== undefined) assert(item.cost > 0, 'cost: ' + id);
}
assert.deepEqual(kinds, { weapon: 78, armor: 60, jewelry: 49, tonic: 82, trophy: 231 });

// Every priced item is stocked in at least one ward; every shelf entry is priced.
const priced = ids.filter(id => EXTRA_ITEMS[id].cost > 0);
for (const [town, list] of Object.entries(STOCK)) {
  for (const id of list) {
    assert(items[id], 'unknown stock: ' + town + ' ' + id);
    assert(items[id].cost > 0, 'unpriced stock: ' + town + ' ' + id);
  }
}
const unstocked = priced.filter(id => !Object.values(STOCK).some(list => list.includes(id)));
assert.equal(unstocked.length, 0, 'unsellable priced items: ' + unstocked.join(','));

// Every living kind drops trophies; base drop economy is untouched.
assert.deepEqual(new Set(Object.keys(TROPHY_DROPS)), new Set(rosterIds));
for (const table of Object.values(TROPHY_DROPS)) {
  for (const id of Object.keys(table)) assert(items[id], 'unknown drop: ' + id);
}
assert.deepEqual(enemyLoot('tomb-spider').fang, 1);
assert.deepEqual(enemyLoot('tomb-spider').moonstone, 3);
assert.deepEqual(enemyLoot('bone-goliath').crown, 1);
assert.deepEqual(enemyLoot('elven-necromancer').relic, 1);
assert.deepEqual(enemyLoot('elven-necromancer').moonstone, 5);
assert.deepEqual(enemyLoot('crystal-moth').moonstone, 4);
assert.deepEqual(enemyLoot('crystal-moth').fang || 0, 0);
assert.deepEqual(enemyLoot('orc-skirmisher').relic, 1);
assert.deepEqual(enemyLoot('orc-skirmisher').moonstone, 3);
assert(Object.keys(enemyLoot('ash-boar')).length > 2, 'boar drops only base loot');

// Trophies sell for their value; gear and quest goods are not for sale.
const purse = inventory({ moonstone: 10, m_boartusk: 3, fang: 2, blade: 1 });
assert.equal(sellItem(purse, 'm_boartusk'), 3);
assert.equal(purse.m_boartusk, 2);
assert.equal(purse.moonstone, 13);
assert.equal(sellItem(purse, 'blade'), 0);
assert.equal(sellItem(purse, 'fang'), 0);
assert.equal(sellItem(purse, 'm_boartusk'), 3);
assert.equal(sellItem(purse, 'm_boartusk'), 3);
assert.equal(sellItem(purse, 'm_boartusk'), 0);

// Tonics heal from the pack up to max health, anywhere.
const hero = createWorld('orc');
attachChronicle(hero);
hero.player.hp = 40;
hero.carried.t_apple = 2;
assert.equal(useItem(hero, 't_apple'), true);
assert.equal(hero.carried.t_apple, 1);
assert.equal(hero.player.hp, 40 + 12);
assert.equal(useItem(hero, 'knife_worn'), false);
hero.player.hp = maxHealth(hero);
assert.equal(useItem(hero, 't_apple'), false);
assert.equal(hero.carried.t_apple, 1);

console.log('500-item catalog verified: count, validity, stock, drops, trade, and tonics.');
