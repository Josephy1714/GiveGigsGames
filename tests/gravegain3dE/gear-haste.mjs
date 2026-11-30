import assert from 'node:assert/strict';
import { attachChronicle } from '../../games/gravegain3dE/chronicle.js';
import { equipItem } from '../../games/gravegain3dE/loot.js';
import { createWorld } from '../../games/gravegain3dE/simulation.js';

// Jewelry haste must reach the simulation: the ring and charm are sold
// for speed, so equipping them has to speed the hero up.
const hero = createWorld('orc');
attachChronicle(hero);
assert.equal(hero.haste, 1);

hero.carried.ring = 1;
assert.equal(equipItem(hero, 'ring'), true);
assert.equal(hero.gear.jewelry, 'ring');
import { chronicleAfter, chronicleBefore } from '../../games/gravegain3dE/chronicle.js';
chronicleAfter(hero, chronicleBefore(hero), 1 / 60, {});
assert.equal(hero.haste, 1.08);

// A hearth meal beats jewelry; the quicker bonus wins, they do not stack.
hero.carried.moonstone = 10;
import { useService } from '../../games/gravegain3dE/chronicle.js';
assert.equal(useService(hero, 'meal'), true);
assert.equal(hero.haste, 1.16);

// Swapping to the charm drops back to charm speed once the meal fades.
hero.carried.charm = 1;
assert.equal(equipItem(hero, 'charm'), true);
hero.chronicle.meal = 0;
chronicleAfter(hero, chronicleBefore(hero), 1 / 60, {});
assert.equal(hero.haste, 1.05);

console.log('Gear haste verified: ring, meal priority, and charm fallback.');
