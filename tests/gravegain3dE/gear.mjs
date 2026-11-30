import assert from 'node:assert/strict';
import { chapters } from '../../games/gravegain3dE/campaign.js';
import { enemyKinds } from '../../games/gravegain3dE/enemies.js';
import { equipItem, gearDamage, gearVitality, unequipItem } from '../../games/gravegain3dE/loot.js';
import { createWorld, maxHealth, stepWorld } from '../../games/gravegain3dE/simulation.js';

const step = (world, input) => stepWorld(world, { x: 0, z: 0, ...input }, 1 / 60);

const world = createWorld('orc', { carried: { moonstone: 80, fang: 1, relic: 1, blade: 0 } });
Object.assign(world.player, { x: 0, z: -2 });
step(world, { craft: true });
assert.equal(world.carried.blade, 1);
assert.equal(gearDamage(world.carried, world.gear), 8);

assert(equipItem(world, 'blade'));
assert.equal(world.gear.weapon, 'blade');
assert.equal(world.carried.blade, 0);
assert.equal(gearDamage(world.carried, world.gear), 8);

world.carried.hide = 1;
const before = maxHealth(world);
assert(equipItem(world, 'hide'));
assert.equal(world.gear.armor, 'hide');
assert.equal(gearVitality(world.gear), 20);
assert.equal(maxHealth(world), before + 20);

assert(unequipItem(world, 'weapon'));
assert.equal(world.gear.weapon, null);
assert.equal(world.carried.blade, 1);
assert.equal(gearDamage(world.carried, world.gear), 8);

const kinds = chapters.flatMap(site => site.enemies.map(enemy => enemy.id));
assert(kinds.includes('tomb-spider'));
assert(kinds.includes('ash-boar'));
assert(kinds.includes('elf-ranger'));
assert(kinds.includes('orc-skirmisher'));
assert(kinds.includes('elven-necromancer'));
assert.equal(kinds.filter(id => enemyKinds[id]?.kind === 'necro').length, 2);
assert(kinds.filter(id => ['wildlife', 'monster', 'orc', 'elf', 'dwarf'].includes(enemyKinds[id]?.kind)).length >= 8);

console.log('Gear equip/unequip and living-heavy enemy roster verified.');
