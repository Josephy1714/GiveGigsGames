import assert from 'node:assert/strict';
import { chapters } from '../../games/gravegain3dE/campaign.js';
import { city, canFight } from '../../games/gravegain3dE/loot.js';
import { createWorld, races, stepWorld } from '../../games/gravegain3dE/simulation.js';

const step = (world, input) => stepWorld(world, { x: 0, z: 0, ...input }, 1 / 60);

for (const race of Object.keys(races)) {
  const world = createWorld(race);
  for (const [index, site] of chapters.entries()) {
    Object.assign(world.player, { x: site.x, z: site.z });
    step(world, { interact: true });
    assert(world.active);
    for (let tick = 0; tick < 1800 && world.chapter === index && world.active; tick++) {
      step(world, { attack: true, special: true });
    }
    assert.equal(world.chapter, index + 1, race + ' chapter ' + (index + 1));
  }
  assert.equal(world.carried.moonstone, 180);
  assert(createWorld(race, world).complete);
}
assert.equal(createWorld('elf', { complete: true }).chapter, 1);

const world = createWorld('orc', { carried: { moonstone: 8 }, bank: { moonstone: 20 } });
step(world, { bank: true });
assert.equal(world.bank.moonstone, 28);
assert.equal(world.carried.moonstone, 0);
step(world, { withdraw: true });
assert.equal(world.carried.moonstone, 28);
assert.equal(world.bank.moonstone, 0);
world.carried.fang = 2;
world.bank.relic = 3;

const site = chapters[0];
Object.assign(world.player, { x: site.x, z: site.z });
assert(!canFight(city, site));
assert(!canFight(site, city));
assert(canFight(site, chapters[1]));
step(world, { bank: true, interact: true });
assert.equal(world.carried.moonstone, 28);
assert(world.active);
const enemy = world.enemies[0];
Object.assign(enemy, { x: site.x, z: site.z, windup: .01 });
world.player.hp = 1;
step(world, {});
assert.equal(world.player.x, city.x);
assert.equal(world.player.z, city.z);
assert.equal(world.bank.relic, 3);
assert.equal(world.carried.moonstone, 0);
assert.equal(world.carried.fang, 0);
assert.equal(world.piles.length, 1);
assert.equal(world.piles[0].contents.moonstone, 28);
assert.equal(world.piles[0].contents.fang, 2);
const resumed = createWorld('orc', world);
Object.assign(resumed.player, { x: site.x, z: site.z });
step(resumed, { interact: true });
assert.equal(resumed.carried.moonstone, 28);
assert.equal(resumed.carried.fang, 2);
assert.equal(resumed.piles.length, 0);
assert.equal(resumed.bank.relic, 3);
console.log('All MoonRock campaign, safe-zone, save, and full-loot checks passed.');

const crafter = createWorld('dwarf', { carried: { moonstone: 11, fang: 1, relic: 1 } });
Object.assign(crafter.player, { x: 330, z: -160 });
step(crafter, { craft: true });
assert.equal(crafter.carried.blade, 1);
assert.equal(crafter.carried.moonstone, 1);
assert.equal(crafter.carried.fang, 0);
assert.equal(crafter.carried.relic, 0);
step(crafter, { bank: true });
assert.equal(crafter.carried.blade, 0);
assert.equal(crafter.bank.blade, 1);

const dodger = createWorld('orc');
Object.assign(dodger.player, { x: site.x, z: site.z });
step(dodger, { interact: true });
const telegraph = dodger.enemies[0];
Object.assign(telegraph, { x: site.x, z: site.z, windup: .01 });
const beforeDodge = dodger.player.hp;
step(dodger, { dodge: true, attack: true });
assert.equal(dodger.player.hp, beforeDodge);
assert(dodger.player.z > site.z);
assert.equal(dodger.player.attack, 0);
const cooldown = dodger.player.dodgeCooldown;
step(dodger, { dodge: true });
assert(dodger.player.dodgeCooldown < cooldown);

const guardian = createWorld('elf', { chapter: chapters.length, carried: { moonstone: 7 } });
Object.assign(guardian.player, { x: site.x, z: site.z });
step(guardian, { interact: true });
assert.equal(guardian.hunt, 0);
assert(guardian.active);
for (let i = 0; guardian.active && i < 1200; i++) step(guardian, { attack: true, special: true });
assert.equal(guardian.hunt, null);
assert.equal(guardian.chapter, chapters.length);
assert.equal(guardian.carried.moonstone, 20);
assert.equal(guardian.piles.length, 3);
