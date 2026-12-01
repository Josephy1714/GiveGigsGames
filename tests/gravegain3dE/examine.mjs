import assert from 'node:assert/strict';
import { describeTarget } from '../../games/gravegain3dE/chronicle.js';

// Enemies show name, health, and striking power; bosses announce themselves.
assert.equal(
  describeTarget('enemy', { id: 'tomb-spider', hp: 54, maxHp: 54, damage: 8 }),
  'Tomb spider — 54/54 HP, strikes for 8.'
);
assert.equal(
  describeTarget('enemy', { id: 'bone-goliath', hp: 142, maxHp: 285, damage: 28, boss: true }),
  'Boss — Bone goliath — 142/285 HP, strikes for 28.'
);
assert.equal(describeTarget('enemy', { id: 'mystery', hp: 10 }), 'mystery — 10 HP.');
assert.equal(describeTarget('enemy', null), '');

// Townsfolk introduce themselves with home towns.
assert.equal(
  describeTarget('npc', { id: 'vessa', name: 'Vessa Roadwarden', race: 'elf', town: 'Three Roads' }),
  'Vessa Roadwarden — elf of Three Roads.'
);

// Loot piles state their appraised worth.
assert.equal(
  describeTarget('loot', { label: 'goblin teeth', contents: { moonstone: 40 } }),
  'goblin teeth — worth 40 moonstone.'
);
assert.equal(describeTarget('loot', null), '');
assert.equal(describeTarget('move', { x: 1 }), '');

console.log('All MoonRock examine checks passed.');
