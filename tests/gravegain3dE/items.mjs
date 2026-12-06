import assert from 'node:assert/strict';
import { EXTRA_ITEMS, STOCK, TROPHY_DROPS } from '../../games/gravegain3dE/items.js';
import { enemyLoot, inventory, items, itemWeight, itemWorth, sellItem, slots } from '../../games/gravegain3dE/loot.js';
import { rosterIds } from '../../games/gravegain3dE/enemies.js';
import { attachChronicle, useItem } from '../../games/gravegain3dE/chronicle.js';
import { createWorld, maxHealth } from '../../games/gravegain3dE/simulation.js';

// The catalog holds 522+ new items on top of the 11 base goods (including skilling tools & harvests).
const baseIds = ['moonstone', 'fang', 'relic', 'crown', 'blade', 'hide', 'plate', 'mail', 'ring', 'amulet', 'charm'];
const ids = Object.keys(EXTRA_ITEMS);
assert(ids.length >= 522, 'expected >= 522 extra items, got ' + ids.length);
assert.equal(Object.keys(items).length, ids.length + baseIds.length);
for (const id of baseIds) assert(!Object.hasOwn(EXTRA_ITEMS, id), 'collision: ' + id);
for (const id of ids) {
  assert.match(id, /^[a-z0-9_]+$/, 'bad id: ' + id);
  assert.equal(typeof EXTRA_ITEMS[id].name, 'string', 'nameless: ' + id);
}

// Every entry is gear, a tonic (or cooked ration), a skilling tool, or a trophy/material.
const kinds = { weapon: 0, armor: 0, jewelry: 0, tonic: 0, trophy: 0, tool: 0 };
for (const [id, item] of Object.entries(EXTRA_ITEMS)) {
  const isGear = item.slot && slots.includes(item.slot);
  if (isGear) {
    kinds[item.slot]++;
    if (item.slot === 'weapon') assert(item.damage > 0, 'dmg: ' + id);
    if (item.slot === 'armor') assert(item.vitality > 0, 'vit: ' + id);
    if (item.slot === 'jewelry') assert(Number(item.haste) > 1 || item.vitality > 0, 'jewel: ' + id);
  } else if (item.tool) {
    kinds.tool++;
    assert(['axe', 'pick', 'rod'].includes(item.tool), 'bad tool: ' + id);
    assert(item.tier >= 0 && item.cost > 0, 'tool tier/cost: ' + id);
  } else if (item.heal) {
    kinds.tonic++;
    assert(item.heal > 0, 'heal: ' + id);
    assert(!item.slot && !item.damage, 'tonic has extra stats: ' + id);
    if (item.value !== undefined) assert(item.value > 0 && !item.cost, 'cooked ration invalid: ' + id);
  } else if (item.value) {
    kinds.trophy++;
    assert(item.value > 0, 'value: ' + id);
    assert(!item.slot && !item.heal && !item.cost, 'trophy has extra stats: ' + id);
  } else {
    assert.fail('unclassified item: ' + id);
  }
  if (item.cost !== undefined) assert(item.cost > 0, 'cost: ' + id);
}
assert.equal(kinds.weapon, 78);
assert.equal(kinds.armor, 60);
assert.equal(kinds.jewelry, 49);
assert(kinds.tonic >= 85);
assert(kinds.trophy >= 242);
assert(kinds.tool >= 8);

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

// Trophies sell at face, spare gear at half shop price; quest goods
// and coin itself are not for sale. Even the Bone Crown has a price.
assert.equal(itemWorth('w_goliathshard'), 288);
const purse = inventory({ moonstone: 10, m_boartusk: 3, fang: 2, blade: 1, crown: 1 });
assert.equal(sellItem(purse, 'm_boartusk'), 3);
assert.equal(purse.m_boartusk, 2);
assert.equal(purse.moonstone, 13);
assert.equal(sellItem(purse, 'blade'), 32, 'spare forged blade sells at half price');
assert.equal(purse.moonstone, 45);
assert.equal(sellItem(purse, 'fang'), 0, 'quest fangs stay put');
assert.equal(sellItem(purse, 'crown'), 112, 'a spare Bone Crown sells well');
assert.equal(sellItem(purse, 'moonstone'), 0, 'coin is not merchandise');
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

// Pack summaries: every item weighs something and is worth something sane.
for (const id of Object.keys(items)) {
  assert(itemWeight(id) >= 0, 'weight: ' + id);
  assert(itemWorth(id) >= 0, 'worth: ' + id);
}
assert.equal(itemWorth('moonstone'), 1);
assert.equal(itemWorth('m_boartusk'), 3);
assert.equal(itemWorth('fang'), 0);
assert.equal(itemWorth('relic'), 0);
assert.equal(itemWorth('blade'), 32);
assert(itemWeight('a_colossus') > itemWeight('j_sporecap'), 'plate outweighs rings');
assert(itemWorth('w_goliathshard') >= itemWorth('w_goblinshiv'), 'endgame arms outvalue starter arms');

console.log('500-item catalog verified: count, validity, stock, drops, trade, and tonics.');
