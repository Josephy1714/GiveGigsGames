import assert from 'node:assert/strict';
import { createWorld, respawn, stepWorld } from '../../games/gravegain3dE/simulation.js';
import { PILE_BEAM_VALUE, PILE_LIFETIME, dropLoot, inventory, pileBeam, pileValue, stepPiles } from '../../games/gravegain3dE/loot.js';

assert.equal(PILE_LIFETIME, 300, 'piles last five minutes');
const step = (world, input) => stepWorld(world, { x: 0, z: 0, ...input }, 1 / 60);

// Fresh drops start at age zero and survive ordinary ticks.
const world = createWorld('orc');
world.carried.moonstone = 12;
dropLoot(world.piles, world.player, world.carried, 'goblin teeth');
assert.equal(world.piles.length, 1);
assert.equal(world.piles[0].age, 0);
assert.equal(stepPiles(world, 30), 0);
assert.equal(world.piles.length, 1);
assert.equal(world.piles[0].age, 30);

// Loot older than a lifetime crumbles silently; the hero's pack warns.
assert.equal(stepPiles(world, 269), 0);
assert.equal(world.piles.length, 1);
assert.equal(stepPiles(world, 2), 0);
assert.equal(world.piles.length, 0, 'enemy loot crumbles at five minutes');
world.carried.moonstone = 5;
dropLoot(world.piles, world.player, world.carried, "fallen adventurer's pack");
assert.equal(stepPiles(world, 301), 1);
assert.equal(world.piles.length, 0);
assert.match(world.notice, /crumbled to dust/);

// Degenerate worlds never crash the tick.
assert.equal(stepPiles({}, 1), 0);
assert.equal(stepPiles({ piles: [] }, 0), 0);
assert.equal(stepPiles({ piles: [] }, -3), 0);

// Dying starts the clock: the respawn notice names the timer and the pack
// can still be recovered before it crumbles.
const doomed = createWorld('orc');
doomed.carried.moonstone = 20;
doomed.player.hp = 0;
respawn(doomed);
assert.match(doomed.notice, /5 minutes/);
assert.equal(doomed.piles.length, 1);
step(doomed, {});
assert.equal(doomed.piles.length, 1, 'fresh packs survive ticks');
for (let i = 0; i < 10; i++) stepPiles(doomed, 30);
assert.equal(doomed.piles.length, 0, 'abandoned packs are lost');

// Save round-trips the fuse.
const w2 = createWorld('orc', doomed);
assert.equal(w2.piles.length, 0);
doomed.carried.moonstone = 7;
respawn(doomed);
stepPiles(doomed, 299);
const w3 = createWorld('orc', doomed);
assert.equal(w3.piles.length, 1);
assert.equal(w3.piles[0].age, 299);

// Loot beams fire only over genuinely valuable piles.
assert.equal(pileValue(null), 0);
assert.equal(pileValue({}), 0);
assert.equal(pileValue({ contents: { moonstone: 10 } }), 10);
assert.equal(pileBeam({ contents: { moonstone: PILE_BEAM_VALUE - 1 } }), false);
assert.equal(pileBeam({ contents: { moonstone: PILE_BEAM_VALUE } }), true);
assert.equal(pileBeam({ contents: { bogus_item_xyz: 99 } }), false, 'unknown items are worthless');

// Transfers never poison containers, no matter how sparse the inputs.
import { transferAll as _ta, transferBank as _tb } from '../../games/gravegain3dE/loot.js';
const sparse = { moonstone: 5 };
const empty = {};
assert.equal(_ta(sparse, empty), 5);
assert.equal(empty.moonstone, 5);
assert.equal(sparse.moonstone, 0);
assert(!Object.hasOwn(sparse, 'fang'), 'no zero-fill side effects');
assert(!Object.values(empty).some(v => typeof v === 'number' && Number.isNaN(v)), 'no NaN anywhere');
assert.equal(_ta(null, {}), 0);
assert.equal(_ta({}, null), 0);
assert.equal(_ta({}, {}), 0);
assert.equal(_tb({}, {}, 'moonstone'), 0);
assert.equal(_tb({ moonstone: -3 }, {}, 'moonstone'), 0, 'negatives stay put');
assert.equal(_tb({ moonstone: 7 }, {}, 'moonstone'), 7);

console.log('All MoonRock loot decay checks passed.');
