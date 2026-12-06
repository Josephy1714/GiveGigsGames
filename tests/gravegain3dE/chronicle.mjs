import assert from 'node:assert/strict';
import { npcs } from '../../games/gravegain3dE/chronicle.js';
import {
  attachChronicle, BOUNTY_MARKS, chronicleAfter, chronicleBefore, chronicleInput, travelTo, useService
} from '../../games/gravegain3dE/chronicle.js';
import { chapters } from '../../games/gravegain3dE/campaign.js';
import { createWorld, maxHealth, respawn, stepWorld } from '../../games/gravegain3dE/simulation.js';

const step = (world, input = {}) => {
  const before = chronicleBefore(world);
  const next = chronicleInput(world, { x: 0, z: 0, ...input });
  stepWorld(world, next, 1 / 60);
  chronicleAfter(world, before, 1 / 60, next);
  return next;
};

const plain = createWorld('orc');
const ridden = createWorld('orc');
ridden.mount = 'boar';
ridden.haste = 1.16;
for (let tick = 0; tick < 40; tick++) {
  stepWorld(plain, { x: 0, z: 1 }, 1 / 60);
  stepWorld(ridden, { x: 0, z: 1 }, 1 / 60);
}
assert(ridden.player.z > plain.player.z + 1, 'mounts and meals are faster than walking');

const hero = createWorld('orc', { carried: { moonstone: 40, fang: 2 } });
attachChronicle(hero);
assert.equal(useService(hero, 'mount-boar'), true);
assert.equal(hero.carried.moonstone, 22);
assert.equal(hero.mount, 'boar');
assert.equal(useService(hero, 'meal'), true);
assert.equal(hero.haste, 1.16);
assert.equal(hero.carried.moonstone, 18);
hero.player.x = 200;
hero.player.z = 200;
assert.equal(useService(hero, 'rest'), false);
hero.player.x = 0;
hero.player.z = -2;
assert.equal(useService(hero, 'bounty'), true);

hero.player.x = BOUNTY_MARKS[0].x;
hero.player.z = BOUNTY_MARKS[0].z;
let guard = 0;
while (hero.chronicle.mark && guard++ < 500) step(hero, { attack: true, special: true });
assert.equal(hero.chronicle.mark, null);
assert.equal(hero.chapter, 0);
assert.equal(hero.hunt, null);
assert.equal(hero.carried.moonstone, 36);

const smith = createWorld('dwarf', { carried: { moonstone: 3, fang: 2 } });
attachChronicle(smith);
const dora = npcs.find(npc => npc.id === 'dora');
smith.player.x = dora.x;
smith.player.z = dora.z;
assert.equal(step(smith, { interact: true }).interact, false);
assert.equal(smith.carried.fang, 1);
assert.equal(smith.carried.moonstone, 17);
assert.equal(smith.chronicle.quests.fang, 'done');
step(smith, { interact: true });
assert.equal(smith.carried.fang, 1);

const shrine = createWorld('orc');
attachChronicle(shrine);
shrine.player.x = chapters[0].x;
shrine.player.z = chapters[0].z;
assert.equal(chronicleInput(shrine, { interact: true }).interact, true);

const speaker = createWorld('elf');
attachChronicle(speaker);
for (const id of ['vessa', 'dora', 'lira']) {
  const npc = npcs.find(entry => entry.id === id);
  speaker.player.x = npc.x;
  speaker.player.z = npc.z;
  assert.equal(step(speaker, { interact: true }).interact, false);
}
assert.equal(speaker.chronicle.quests.oath, 'done');
assert.equal(speaker.carried.moonstone, 10);

const traveler = createWorld('elf');
attachChronicle(traveler);
traveler.player.x = -330;
traveler.player.z = -160;
step(traveler);
assert(traveler.chronicle.seenTowns.includes('Iron Hearth'));
traveler.player.x = 0;
traveler.player.z = -2;
assert.equal(travelTo(traveler, 'town:Iron Hearth'), true);
assert.equal(traveler.player.x, -330);
assert.equal(traveler.player.z, -160);

const fighter = createWorld('orc');
attachChronicle(fighter);
fighter.chronicle.seenTowns.push('Iron Hearth');
fighter.player.x = chapters[0].x;
fighter.player.z = chapters[0].z;
step(fighter, { interact: true });
assert(fighter.active);
assert.equal(travelTo(fighter, 'town:Iron Hearth'), false);
assert.equal(fighter.player.z, chapters[0].z);

const veteran = createWorld('orc');
attachChronicle(veteran);
veteran.chronicle.xp = 80;
chronicleAfter(veteran, chronicleBefore(veteran), 0, {});
assert.equal(veteran.chronicle.level, 3);
assert.equal(veteran.vitality, 16);
const beforeDeath = chronicleBefore(veteran);
veteran.player.hp = 0;
respawn(veteran);
chronicleAfter(veteran, beforeDeath, 0, {});
assert.equal(veteran.chronicle.level, 3);
assert.equal(veteran.vitality, 16);
assert.equal(veteran.player.hp, maxHealth(veteran));

const pilgrim = createWorld('orc', { chapter: chapters.length, carried: { moonstone: 1 } });
attachChronicle(pilgrim);
pilgrim.chronicle.shrines = [1, 1, 1, 0];
pilgrim.player.x = chapters[3].x;
pilgrim.player.z = chapters[3].z;
chronicleAfter(pilgrim, chronicleBefore(pilgrim), 0, {});
assert.equal(pilgrim.chronicle.quests.pilgrimage, 'done');
assert.equal(pilgrim.carried.moonstone, 31);

console.log('Chronicle verified mounts, meals, marks, wardens, waystones, renown, and the shrine circuit.');
