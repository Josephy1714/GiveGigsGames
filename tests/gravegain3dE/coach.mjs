import assert from 'node:assert/strict';
import {
  attachChronicle, chronicleAfter, chronicleBefore, chronicleInput, coachLine
} from '../../games/gravegain3dE/chronicle.js';
import { createWorld } from '../../games/gravegain3dE/simulation.js';
import { stepWorld } from '../../games/gravegain3dE/simulation.js';

const step = (world, input = {}) => {
  const before = chronicleBefore(world);
  const next = chronicleInput(world, { x: 0, z: 0, ...input });
  stepWorld(world, next, 1 / 60);
  chronicleAfter(world, before, 1 / 60, next);
  return next;
};

const world = createWorld('orc');
attachChronicle(world);
assert.equal(world.chronicle.coach, 0, 'fresh heroes start the tutorial');
const tip0 = coachLine(world);
assert(tip0.length > 10, 'first tip is visible text');

step(world, { x: 0, z: 1 });
assert.equal(world.chronicle.coach, 1, 'moving advances the coach');
assert.notEqual(coachLine(world), tip0);

step(world, { attack: true });
assert.equal(world.chronicle.coach, 2, 'fighting advances the coach');
for (let i = 0; i < 60; i++) step(world, {});
step(world, { attack: true });
assert.equal(world.chronicle.coach, 3, 'landing a fresh swing advances the coach');

Object.assign(world.player, { x: 0, z: -2 });
step(world, { bank: true });
assert.equal(world.chronicle.coach, 4, 'banking retires the coach');
assert.equal(coachLine(world), '', 'retired coach shows nothing');

// Veterans never see the tutorial.
const vet = createWorld('orc', { chapter: 2 });
attachChronicle(vet);
assert.equal(vet.chronicle.coach, 4);

console.log('All MoonRock coach tutorial checks passed.');
