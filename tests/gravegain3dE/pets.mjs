import assert from 'node:assert/strict';
import { createWorld } from '../../games/gravegain3dE/simulation.js';
import { attachChronicle } from '../../games/gravegain3dE/chronicle.js';
import { attachProfessions, maybeSkillingEvent } from '../../games/gravegain3dE/professions.js';
import { attachTalents } from '../../games/gravegain3dE/talents.js';
import { PETS, petById, petJoinText, unlockPet } from '../../games/gravegain3dE/enemies.js';
import {
  attachWilderness, recordKill, setActivePet, stepPet, wildernessSave
} from '../../games/gravegain3dE/wilderness.js';

const fresh = () => {
  const world = createWorld('orc');
  attachChronicle(world, 'orc');
  attachProfessions(world);
  attachTalents(world);
  attachWilderness(world);
  Object.assign(world.player, { x: 0, z: -290 });
  return world;
};

// Table covers wild, boss, and skilling sources with sane odds.
assert(PETS.length >= 7);
for (const pet of PETS) {
  assert(pet.id && pet.name && pet.source, 'pet shape: ' + JSON.stringify(pet));
  assert(pet.rate > 0 && pet.rate <= 1, 'pet rate: ' + pet.id);
  assert(['wild', 'boss', 'skilling'].includes(pet.source), 'pet source: ' + pet.id);
}
assert(petById('tomb-spider')?.name, 'lookup works');
assert.equal(petById('nope'), null);
assert.match(petJoinText(petById('tomb-spider')), /taken a liking/);

// Unlocking collects, auto-summons the first, never duplicates.
const w = fresh();
assert.equal(unlockPet(w, 'tomb-spider')?.id, 'tomb-spider');
assert.deepEqual(w.wilderness.petsUnlocked, ['tomb-spider']);
assert.equal(w.wilderness.pet.id, 'tomb-spider');
assert.equal(unlockPet(w, 'tomb-spider'), null, 'no duplicates');
assert.equal(unlockPet(w, 'bogus-pet'), null);
assert.equal(unlockPet({}, 'tomb-spider'), null, 'needs wilderness');
assert.equal(unlockPet(w, 'grave-wolf')?.id, 'grave-wolf');
assert.equal(w.wilderness.pet.id, 'tomb-spider', 'second pet does not steal the active slot');

// Call and dismiss cycle through the collection only.
assert.equal(setActivePet(w, 'grave-wolf'), true);
assert.equal(w.wilderness.pet.id, 'grave-wolf');
assert.equal(setActivePet(w, 'void-overlord'), false, 'locked pets stay locked');
assert.equal(setActivePet(w, null), true);
assert.equal(w.wilderness.pet, null);
assert.equal(setActivePet({}, 'tomb-spider'), false);

// Boss kills can drop pets; wild kills of matching species can too.
const b = fresh();
recordKill(b, 'dwarven-thane', true, () => 0);
assert.deepEqual(b.wilderness.petsUnlocked, ['dwarven-thane']);
assert.match(b.notice, /Mini Thane/);
assert(b.chronicle.events.includes('quest'), 'pet fanfare emitted');
const b2 = fresh();
recordKill(b2, 'dwarven-thane', true, () => 0.999);
assert.deepEqual(b2.wilderness.petsUnlocked, []);
const wild = fresh();
recordKill(wild, 'tomb-spider', false, () => 0);
assert.deepEqual(wild.wilderness.petsUnlocked, ['tomb-spider']);
recordKill(wild, 'ash-boar', false, () => 0);
assert.deepEqual(wild.wilderness.petsUnlocked, ['tomb-spider'], 'non-pet species stay plain');

// Skilling has its own whisper-thin chance, silent once owned.
const g = fresh();
assert.equal(maybeSkillingEvent(g, 'mining', () => 0.061), 'pet!');
assert.deepEqual(g.wilderness.petsUnlocked, ['spore-bat']);
assert.match(g.notice, /Squeaks/);
assert.equal(maybeSkillingEvent(g, 'mining', () => 0.061), null, 'owned pets stay silent');

// The follower trails the hero and catches up across the map.
const f = fresh();
unlockPet(f, 'grave-wolf');
Object.assign(f.player, { x: 100, z: 100, yaw: 1, hp: 120 });
f.wilderness.pet.x = undefined;
stepPet(f, 0.05);
assert(Math.hypot(f.wilderness.pet.x - 100, f.wilderness.pet.z - 100) < 3, 'first tick plants the pet');
Object.assign(f.player, { x: 110, z: 100 });
stepPet(f, 0.05);
assert(f.wilderness.pet.x > 100 && f.wilderness.pet.x < 110, 'pet closes distance');
assert(f.wilderness.pet.moving, 'pet animates while moving');
Object.assign(f.player, { x: 500, z: 500 });
stepPet(f, 0.05);
assert(f.wilderness.pet.x > 400, 'far pets teleport after their hero');
const idle = fresh();
unlockPet(idle, 'grave-wolf');
Object.assign(idle.player, { x: 50, z: 50, yaw: 0, hp: 120 });
idle.wilderness.pet.x = 50 - Math.sin(0) * 2.4;
idle.wilderness.pet.z = 50 - Math.cos(0) * 2.4;
stepPet(idle, 0.05);
assert.equal(idle.wilderness.pet.moving, false, 'close pets rest');

// Collection and active pet survive saves, one generation only.
const saved = wildernessSave(f);
const f2 = createWorld('orc');
attachWilderness(f2, saved);
assert.deepEqual(f2.wilderness.petsUnlocked, ['grave-wolf']);
assert.equal(f2.wilderness.pet.id, 'grave-wolf');
const f3 = createWorld('orc');
attachWilderness(f3, { petsUnlocked: ['bogus', 'fang'], pet: { id: 'nope' } });
assert.deepEqual(f3.wilderness.petsUnlocked, []);
assert.equal(f3.wilderness.pet, null);

console.log('All MoonRock pet checks passed.');
