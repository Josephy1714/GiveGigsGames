import assert from 'node:assert/strict';
import {
  BOUNTY_MARKS, attachChronicle, bountyHp, bountyLevel, bountyReward, bountySpot,
  chronicleAfter, chronicleBefore, useService
} from '../../games/gravegain3dE/chronicle.js';
import { isSafe } from '../../games/gravegain3dE/loot.js';
import { createWorld, stepWorld } from '../../games/gravegain3dE/simulation.js';

const step = (world, input = {}) => {
  const before = chronicleBefore(world);
  const next = { x: 0, z: 0, ...input };
  stepWorld(world, next, 1 / 60);
  chronicleAfter(world, before, 1 / 60, next);
  return next;
};

const inTown = (world, x, z) => {
  world.player.x = x;
  world.player.z = z;
  assert.equal(isSafe(world.player), true, 'bounty spot must be reachable test ground');
};

// Tier 0 matches the original single mark exactly.
assert.equal(bountyLevel({}), 0);
assert.deepEqual(bountySpot({}), BOUNTY_MARKS[0]);
assert.equal(bountyHp({}), 70);
assert.equal(bountyReward({}), 18);

// Every bounty spot sits outside every town ward.
import { towns } from '../../games/gravegain3dE/loot.js';
for (const spot of BOUNTY_MARKS) {
  for (const town of towns) {
    const d = Math.hypot(spot.x - town.x, spot.z - town.z);
    assert(d > town.radius, `${spot.where} inside ${town.name} ward`);
  }
}

const hero = createWorld('orc', { carried: { moonstone: 40 } });
attachChronicle(hero);
inTown(hero, 0, -2);

// First mark: the classic spider north of the beacon.
assert.equal(useService(hero, 'bounty'), true);
assert.equal(hero.chronicle.mark.hp, 70);
assert.equal(hero.chronicle.mark.tier, 0);
assert.equal(hero.chronicle.mark.where, 'north of the beacon');

// Kill it and check the classic payout. The mark waits in the wilds.
hero.player.x = BOUNTY_MARKS[0].x;
hero.player.z = BOUNTY_MARKS[0].z;
assert.equal(isSafe(hero.player), false, 'mark ground must be wild');
let guard = 0;
while (hero.chronicle.mark && guard++ < 2000) step(hero, { attack: true, special: true });
assert.equal(hero.chronicle.mark, null);
assert.equal(hero.chronicle.bounties, 1);
assert.equal(hero.carried.moonstone, 40 + 18);

// Second mark escalates and moves.
inTown(hero, 0, -2);
assert.equal(useService(hero, 'bounty'), true);
assert.equal(hero.chronicle.mark.hp, 90);
assert.equal(hero.chronicle.mark.tier, 1);
assert.equal(hero.chronicle.mark.where, BOUNTY_MARKS[1].where);
assert.notEqual(hero.chronicle.mark.where, 'north of the beacon');

// Saved progress round-trips the bounty count and pending mark.
const savedMark = JSON.parse(JSON.stringify(hero.chronicle.mark));
const hero2 = createWorld('orc', {});
attachChronicle(hero2, { bounties: 3, mark: savedMark });
assert.equal(hero2.chronicle.bounties, 3);
assert.equal(bountyLevel(hero2.chronicle), 3);
assert.equal(hero2.chronicle.mark.where, savedMark.where);

console.log('Bounty tiers verified: escalation, rotation, payout, and save round-trip.');
