import assert from 'node:assert/strict';
import { chapters } from '../../games/gravegain3dE/campaign.js';
import { attachChronicle, BOUNTY_MARKS, codexEntries, npcs } from '../../games/gravegain3dE/chronicle.js';
import { heightAt } from '../../games/gravegain3dE/geometry.js';
import { STOCK } from '../../games/gravegain3dE/items.js';
import { isSafe, towns } from '../../games/gravegain3dE/loot.js';
import { createWorld } from '../../games/gravegain3dE/simulation.js';
import { PLACES, REGIONS, WORLD_HALF } from '../../games/gravegain3dE/world.js';
import { roadFactor } from '../../games/gravegain3dE/world-roads.js';

assert.equal(WORLD_HALF, 480);
assert.equal(towns.length, 7);
assert.equal(REGIONS.length, 6);
assert.equal(chapters.length, 4);
const landmarks = PLACES.filter(p => p.kind === 'landmark');
assert.equal(landmarks.length, 16);
assert.equal(npcs.length, 17);

const inBounds = p => Math.abs(p.x) <= WORLD_HALF && Math.abs(p.z) <= WORLD_HALF;
for (const r of REGIONS) assert(inBounds(r), 'region out of bounds: ' + r.id);
for (const p of PLACES) assert(inBounds(p), 'place out of bounds: ' + p.id);
for (const t of towns) assert(inBounds(t), 'town out of bounds: ' + t.name);
for (const n of npcs) {
  assert(inBounds(n), 'npc out of bounds: ' + n.id);
  assert.equal(isSafe(n), true, 'npc outside ward: ' + n.id);
}
for (const site of chapters) {
  assert(inBounds(site), 'shrine out of bounds: ' + site.name);
  assert.equal(isSafe(site), false, 'shrine inside town ward: ' + site.name);
  for (const enemy of site.enemies) {
    assert(inBounds(enemy), 'enemy out of bounds: ' + enemy.id);
    assert.equal(isSafe(enemy), false, 'enemy inside town ward: ' + enemy.id);
  }
}
for (const spot of BOUNTY_MARKS) {
  assert(inBounds(spot), 'bounty mark out of bounds: ' + spot.where);
  assert.equal(isSafe(spot), false, 'bounty mark inside town ward: ' + spot.where);
}

// Terrain relief across the full 1 km² grid [-500, 500].
let minH = Infinity;
let maxH = -Infinity;
for (let i = 0; i <= 20; i++) {
  for (let j = 0; j <= 20; j++) {
    const x = -500 + i * 50;
    const z = -500 + j * 50;
    const h = heightAt(x, z);
    assert(Number.isFinite(h), `non-finite heightAt(${x}, ${z})`);
    minH = Math.min(minH, h);
    maxH = Math.max(maxH, h);
  }
}
assert(maxH - minH > 15, `expected relief > 15m across 1 km², got ${(maxH - minH).toFixed(2)}m`);

// Roads match known trails and clear wilds.
assert(roadFactor(0, 100) > 0.9, 'north road factor should be near 1 at (0, 100)');
assert.equal(roadFactor(400, 400), 0, 'far wilderness road factor should be 0 at (400, 400)');

// Codex covers all 7 towns and all 16 landmarks without duplicates.
const world = createWorld('orc');
attachChronicle(world);
const norm = s => s.replaceAll('’', "'");
const entries = codexEntries(world);
const titles = entries.map(e => norm(e.title));
assert.equal(new Set(titles).size, titles.length, 'duplicate codex titles found');
for (const t of towns) assert(titles.includes(norm(t.name)), 'codex missing town: ' + t.name);
for (const l of landmarks) assert(titles.includes(norm(l.name)), 'codex missing landmark: ' + l.name);

// Every town has curated shop stock.
for (const t of towns) {
  assert(Array.isArray(STOCK[t.name]) && STOCK[t.name].length > 0, 'missing STOCK shelf for ' + t.name);
}

console.log('1 km² world verified: topography, roads, 7 towns, 16 landmarks, 17 NPCs, codex, and shop shelves.');
