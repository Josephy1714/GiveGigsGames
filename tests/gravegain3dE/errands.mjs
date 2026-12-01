import assert from 'node:assert/strict';
import { createWorld } from '../../games/gravegain3dE/simulation.js';
import {
  attachChronicle, chronicleInput, journalEntries
} from '../../games/gravegain3dE/chronicle.js';
import { attachProfessions } from '../../games/gravegain3dE/professions.js';
import { attachTalents } from '../../games/gravegain3dE/talents.js';
import { attachWilderness } from '../../games/gravegain3dE/wilderness.js';

function heroAt(x, z) {
  const world = createWorld('orc');
  attachChronicle(world);
  attachProfessions(world);
  attachTalents(world);
  attachWilderness(world);
  Object.assign(world.player, { x, z });
  return world;
}
const talk = world => chronicleInput(world, { interact: true });

// Vessa's stores: dialogue first, then the turn-in.
const v = heroAt(0, 20);
talk(v);
assert.match(v.chronicle.line, /timber/);
assert.equal(v.chronicle.quests.stores, 'open');
v.carried.log_oak = 3;
const coinBefore = v.carried.moonstone;
talk(v);
assert.equal(v.chronicle.quests.stores, 'done');
assert.equal(v.carried.log_oak, 0);
assert.equal(v.carried.moonstone, coinBefore + 18);
assert.match(v.chronicle.line, /palisade/);
assert.match(v.notice, /palisade/);
talk(v);
assert.equal(v.chronicle.quests.stores, 'done', 'no double turn-in');

// Pell's catch: same shape, different town and fish. Pell leads with the
// older Halfway-words errand, but the turn-in below still lands.
const p = heroAt(202, -24);
talk(p);
assert.match(p.chronicle.line, /Sella/);
p.carried.raw_trout = 1;
talk(p);
assert.equal(p.chronicle.quests.catch, 'open', 'one trout is not enough');
p.carried.raw_trout = 2;
talk(p);
assert.equal(p.chronicle.quests.catch, 'done');
assert.equal(p.carried.raw_trout, 0);
assert.equal(p.carried.moonstone, 20);
assert.match(p.notice, /smokehouse/);

// Journal tracks both errands open and done.
const rows = journalEntries(v);
assert(rows.some(r => r.title === 'Vessa’s stores' && /stocked/.test(r.detail)));
const freshRows = journalEntries(heroAt(0, 20));
assert(freshRows.some(r => r.title === 'Vessa’s stores' && /oak logs/.test(r.detail)));
assert(freshRows.some(r => r.title === 'Pell’s catch' && /trout/.test(r.detail)));

console.log('All MoonRock side-errand checks passed.');
