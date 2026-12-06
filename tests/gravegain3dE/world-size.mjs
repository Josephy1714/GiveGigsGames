import assert from 'node:assert/strict';
import { WORLD_HALF, PLACES, REGIONS, placeById } from '../../games/gravegain3dE/world.js';
import { towns } from '../../games/gravegain3dE/loot.js';
import { chapters } from '../../games/gravegain3dE/campaign.js';
import { BOUNTY_MARKS, attachChronicle, chronicleAfter, chronicleBefore, npcs } from '../../games/gravegain3dE/chronicle.js';
import { createWorld } from '../../games/gravegain3dE/simulation.js';

// MoonRock is a full square kilometre: the playable clamp reaches nearly
// edge to edge, and the world bible actually uses the space.
assert.equal(WORLD_HALF, 480);
const xs = PLACES.map(p => p.x);
const zs = PLACES.map(p => p.z);
assert(Math.max(...xs) - Math.min(...xs) >= 700, 'world too narrow east-west');
assert(Math.max(...zs) - Math.min(...zs) >= 700, 'world too narrow north-south');
for (const place of PLACES) {
  assert(Math.abs(place.x) <= WORLD_HALF && Math.abs(place.z) <= WORLD_HALF, 'place out of bounds: ' + place.id);
}

// Seven warded towns with non-overlapping wards.
assert.equal(towns.length, 7);
for (let i = 0; i < towns.length; i++) {
  for (let j = i + 1; j < towns.length; j++) {
    const d = Math.hypot(towns[i].x - towns[j].x, towns[i].z - towns[j].z);
    assert(d > towns[i].radius + towns[j].radius, towns[i].name + ' overlaps ' + towns[j].name);
  }
}

// Every campaign shrine matches its bible entry and sits outside every ward.
assert.equal(chapters.length, 4);
const shrines = PLACES.filter(p => p.kind === 'shrine');
assert.equal(shrines.length, 4);
for (const site of chapters) {
  const bible = shrines.find(p => p.name === site.location + '' || p.x === site.x && p.z === site.z);
  assert(bible, 'shrine missing from bible: ' + site.name);
  for (const town of towns) {
    const d = Math.hypot(site.x - town.x, site.z - town.z);
    assert(d > town.radius + 4, `${site.name} inside ${town.name} ward`);
  }
}

// Every townsfolk stands inside their home ward; every bounty mark is wild.
for (const npc of npcs) {
  const town = towns.find(t => t.name === npc.town);
  assert(town, 'homeless npc: ' + npc.id);
  assert(Math.hypot(npc.x - town.x, npc.z - town.z) <= town.radius, `${npc.id} outside ${town.name}`);
}
for (const spot of BOUNTY_MARKS) {
  assert(Math.abs(spot.x) <= WORLD_HALF && Math.abs(spot.z) <= WORLD_HALF, 'bounty out of bounds');
  for (const town of towns) {
    assert(Math.hypot(spot.x - town.x, spot.z - town.z) > town.radius, `${spot.where} inside ${town.name}`);
  }
}

// The codex bible entry exists for every shrine the campaign walks.
for (const site of chapters) {
  assert(placeById(shrines.find(p => p.x === site.x && p.z === site.z).id), 'bible lookup failed');
}

// Every landmark carries a blurb, sits wild, and gets mapped with XP.
const landmarks = PLACES.filter(p => p.kind === 'landmark');
assert(landmarks.length >= 24, 'thin landmark layer: ' + landmarks.length);
for (const place of landmarks) {
  assert(place.blurb && place.blurb.length > 12, 'blurb-less landmark: ' + place.id);
  for (const town of towns) {
    assert(Math.hypot(place.x - town.x, place.z - town.z) > town.radius + 3, `${place.id} inside ${town.name}`);
  }
}
const surveyor = createWorld('elf');
attachChronicle(surveyor);
surveyor.player.x = 90;
surveyor.player.z = 200;
chronicleAfter(surveyor, chronicleBefore(surveyor), 1 / 60, {});
assert(surveyor.chronicle.sights.includes('foxfire-grove'), 'foxfire grove maps on approach');
assert(surveyor.chronicle.seenRegions.includes('vale'), 'vale discovery toasts');

// Six regions with blurbs; entering a new one toasts once and pays XP.
assert.equal(REGIONS.length, 6);
for (const region of REGIONS) {
  assert(region.blurb && region.blurb.length > 12, 'blurb-less region: ' + region.id);
}
const pioneer = createWorld('orc');
attachChronicle(pioneer);
assert.deepEqual(pioneer.chronicle.seenRegions, []);
pioneer.player.x = -280;
pioneer.player.z = 0;
const xpBefore = pioneer.chronicle.xp;
chronicleAfter(pioneer, chronicleBefore(pioneer), 1 / 60, {});
assert(pioneer.chronicle.seenRegions.includes('highlands'), 'highlands discovery toasts');
assert(pioneer.chronicle.xp > xpBefore, 'discovery pays XP');
chronicleAfter(pioneer, chronicleBefore(pioneer), 1 / 60, {});
assert.equal(pioneer.chronicle.seenRegions.filter(id => id === 'highlands').length, 1, 'discovery toasts once');

console.log('Kilometre verified: 7 towns, 4 shrines, ' + PLACES.length + ' places, ' + npcs.length + ' townsfolk, all in bounds.');
