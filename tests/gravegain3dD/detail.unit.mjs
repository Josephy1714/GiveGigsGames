#!/usr/bin/env node
// Unit tests: vehicle-detail.js layout math (no Babylon needed).
import assert from 'node:assert/strict';
import {
  detailClassOf,
  exteriorDetailLayoutFor,
} from '../../games/gravegain3dD/vehicle-detail.js';

const sedan = { id: 'sedan', w: 2.25, h: 1.3, l: 4.8 };
const sports = { id: 'sports', w: 2.35, h: 1.05, l: 5.0 };
const van = { id: 'van', w: 2.6, h: 2.15, l: 5.8 };
const sky = { id: 'sky_coupe', w: 2.45, h: 1.15, l: 5.1, canFly: true };
const bike = { id: 'bike', w: 0.8, h: 1.4, l: 2.1, isMicro: true, microStyle: 'cycle' };

assert.equal(detailClassOf(sedan), 'car');
assert.equal(detailClassOf(van), 'van');
assert.equal(detailClassOf(sky), 'flyer');
assert.equal(detailClassOf(bike), null);
assert.equal(exteriorDetailLayoutFor(bike), null);

const kinds = (lay) => lay.parts.map((p) => p.part);
const car = exteriorDetailLayoutFor(sedan);
for (const k of ['grille', 'bumper-f', 'bumper-r', 'mirror', 'handle', 'exhaust', 'mudflap']) {
  assert.ok(kinds(car).includes(k), `sedan has ${k}`);
}
// Mirror symmetry: every mirrored part appears in +/-x pairs.
for (const p of car.parts) {
  if (Math.abs(p.pos[0]) < 1e-9) continue;
  const mirror = car.parts.some((q) => q.part === p.part && Math.abs(q.pos[0] + p.pos[0]) < 1e-9 &&
    Math.abs(q.pos[1] - p.pos[1]) < 1e-9 && Math.abs(q.pos[2] - p.pos[2]) < 1e-9);
  assert.ok(mirror, `${p.part} at x=${p.pos[0]} has a mirrored twin`);
}
// Spoiler gating: sports yes, sedan/van/flyer no (custom kits stack separately).
assert.ok(kinds(exteriorDetailLayoutFor(sports)).includes('spoiler-blade'));
assert.ok(!kinds(car).includes('spoiler-blade'));
assert.ok(!kinds(exteriorDetailLayoutFor(van)).includes('spoiler-blade'));
assert.ok(!kinds(exteriorDetailLayoutFor(sky)).includes('spoiler-blade'));
// Roof rails only on tall shells; grille sits on the nose.
assert.ok(kinds(exteriorDetailLayoutFor(van)).includes('roof-rail'));
assert.ok(!kinds(car).includes('roof-rail'));
const grille = car.parts.find((p) => p.part === 'grille');
assert.ok(grille.pos[2] > 0 && grille.size[1] < 0.25, 'grille is a low nose inset');

console.log('detail.unit: all assertions passed');
