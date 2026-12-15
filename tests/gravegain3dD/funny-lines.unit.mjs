// GraveGain3dD funny-lines 25k contract tests.
// Run: node tests/gravegain3dD/funny-lines.unit.mjs
import { strict as assert } from 'node:assert';
import { FUNNY_LINES_META } from '../../games/gravegain3dD/funny-lines-meta.js';
import { FUNNY_TALK_OPENERS_5K } from '../../games/_stream/gravegain3dD/funny-talk-openers-5k.js';
import { FUNNY_NPC_LINES, FUNNY_NPC_META } from '../../games/_stream/gravegain3dD/funny-npc-5k.js';
import { FUNNY_RADIO_DJ_3K } from '../../games/_stream/gravegain3dD/funny-radio-3k.js';
import { FUNNY_TAXI_2K } from '../../games/_stream/gravegain3dD/funny-taxi-2k.js';
import { FUNNY_FOOD_2K } from '../../games/_stream/gravegain3dD/funny-food-2k.js';
import { FUNNY_WANTED_2K } from '../../games/_stream/gravegain3dD/funny-wanted-2k.js';
import { FUNNY_VEHICLE_2K } from '../../games/_stream/gravegain3dD/funny-vehicle-2k.js';
import { FUNNY_WORLD_3K } from '../../games/_stream/gravegain3dD/funny-world-3k.js';
import { FUNNY_ARREST_1K } from '../../games/_stream/gravegain3dD/funny-arrest-1k.js';
import { FUNNY_PLAYER_BARK_TEXT } from '../../games/_stream/gravegain3dD/funny-player-bark-1k.js';
import {
  ensureFunnyLines, pickFunnyRadio, pickFunnyFood, mergeFunnyNpcInto, funnyMeta,
} from '../../games/gravegain3dD/funny-lines.js';

assert.equal(FUNNY_LINES_META.total, 25000, 'meta total is 25000');
assert.equal(FUNNY_LINES_META.unique, 25000, 'meta unique is 25000');

const banks = [
  ['talkOpeners', FUNNY_TALK_OPENERS_5K, 4000],
  ['radio', FUNNY_RADIO_DJ_3K, 3000],
  ['taxi', FUNNY_TAXI_2K, 2000],
  ['food', FUNNY_FOOD_2K, 2000],
  ['wanted', FUNNY_WANTED_2K, 2000],
  ['vehicle', FUNNY_VEHICLE_2K, 2000],
  ['world', FUNNY_WORLD_3K, 2500],
  ['arrest', FUNNY_ARREST_1K, 1000],
  ['playerBark', FUNNY_PLAYER_BARK_TEXT, 1000],
];

let sum = 0;
const all = new Set();
for (const [name, arr, n] of banks) {
  assert.equal(arr.length, n, `${name} count`);
  for (const line of arr) {
    assert.ok(typeof line === 'string' && line.length >= 12, `${name} line length`);
    assert.ok(!/\{[A-Za-z]+\}/.test(line), `${name} leftover token`);
    all.add(line);
  }
  sum += arr.length;
}

const npcSum = Object.values(FUNNY_NPC_LINES).reduce((a, b) => a + b.length, 0);
assert.equal(npcSum, 5500, 'npc expansion is 5500');
for (const [cat, n] of Object.entries(FUNNY_NPC_META)) {
  assert.equal(FUNNY_NPC_LINES[cat].length, n, `npc ${cat}`);
  for (const line of FUNNY_NPC_LINES[cat]) all.add(line);
}
sum += npcSum;
assert.equal(sum, 25000, 'all banks sum to 25000');
assert.equal(all.size, 25000, 'all 25000 lines unique across banks');

await ensureFunnyLines();
assert.ok(pickFunnyRadio().length > 10, 'radio picker works after load');
assert.ok(pickFunnyFood().length > 10, 'food picker works after load');

const stub = { greet: ['hi'], mad: ['hey'] };
mergeFunnyNpcInto(stub);
assert.ok(stub.greet.length > 100, 'merge appends greet lines');
assert.equal(funnyMeta().total, 25000);

console.log(
  `funny-lines.unit.mjs: passed (25000 unique lines across ${banks.length}+npc channels; router ok).`,
);
