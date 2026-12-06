import assert from 'node:assert/strict';
import { createWorld } from '../../games/gravegain3dE/simulation.js';
import {
  attachChronicle, chronicleAfter, chronicleBefore, chronicleSave, takeEvents
} from '../../games/gravegain3dE/chronicle.js';
import { REGIONS, REGION_TUNES } from '../../games/gravegain3dE/world.js';
import { createAudio } from '../../games/gravegain3dE/audio.js';

// REGION_TUNES covers all six regions with unique ids and titles.
assert.equal(REGIONS.length, 6);
const ids = new Set();
const titles = new Set();
for (const region of REGIONS) {
  const tune = REGION_TUNES[region.id];
  assert(tune && typeof tune.id === 'string' && typeof tune.title === 'string',
    'missing tune for region: ' + region.id);
  assert(!ids.has(tune.id), 'duplicate tune id: ' + tune.id);
  assert(!titles.has(tune.title), 'duplicate tune title: ' + tune.title);
  ids.add(tune.id);
  titles.add(tune.title);
}

const visit = (world, x, z) => {
  world.player.x = x;
  world.player.z = z;
  chronicleAfter(world, chronicleBefore(world), 0, {});
};

const world = createWorld('elf');
attachChronicle(world);

// First entry into the vale unlocks its tune with a fanfare event.
visit(world, 0, -2);
assert(world.chronicle.seenRegions.includes('vale'));
assert.equal(world.chronicle.tunes.length, 1);
assert.equal(world.chronicle.tunes[0], REGION_TUNES.vale.id);
assert.match(world.notice, /Music unlocked: .* \(1\/6\)/);
let events = takeEvents(world);
assert(events.includes('tune'), 'unlock pushes a tune fanfare event');
assert(events.includes('travel'), 'region entry still pushes its travel event');

// Re-entering the same region unlocks nothing new.
const noticeBefore = world.notice;
visit(world, 0, -2);
assert.equal(world.chronicle.tunes.length, 1);
assert.equal(takeEvents(world).length, 0);
assert.equal(world.notice, noticeBefore);

// All six region tunes are collectible.
for (const region of REGIONS) visit(world, region.x, region.z);
assert.equal(world.chronicle.tunes.length, 6);
assert.deepEqual([...world.chronicle.tunes].sort(), [...ids].sort());
assert.deepEqual([...world.chronicle.seenRegions].sort(), REGIONS.map(r => r.id).sort());
assert.match(world.notice, /\(6\/6\)/);

// Save/restore round-trips the collection alongside seenRegions.
const saved = chronicleSave(world);
assert.deepEqual([...saved.tunes].sort(), [...ids].sort());
const restored = createWorld('elf');
attachChronicle(restored, saved);
assert.deepEqual(restored.chronicle.tunes, world.chronicle.tunes);
assert.deepEqual(restored.chronicle.seenRegions, world.chronicle.seenRegions);
assert.deepEqual(restored.chronicle.seenTowns, world.chronicle.seenTowns);
// No re-unlock after restore: entering a known region stays silent.
visit(restored, 0, -2);
assert.equal(restored.chronicle.tunes.length, 6);
assert.equal(takeEvents(restored).length, 0);

// Unknown tune ids in a save are dropped on restore.
const tampered = createWorld('elf');
attachChronicle(tampered, { ...saved, tunes: ['lantern-road', 'no-such-tune'] });
assert.deepEqual(tampered.chronicle.tunes, ['lantern-road']);

// The fanfare cue plays through the same audio.play path as the old cues.
// Stub AudioContext so the cues run headless in node.
const played = [];
globalThis.AudioContext = class {
  constructor() { this.state = 'running'; this.currentTime = 0; }
  resume() {}
  createGain() {
    return { gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, connect() {} };
  }
  createOscillator() {
    return {
      type: '', frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
      connect() {}, start() { played.push('osc'); }, stop() {}
    };
  }
};
const audio = createAudio();
for (const name of ['swing', 'special', 'hurt', 'clear', 'quest', 'travel', 'town', 'level', 'tune']) {
  audio.play(name);
}
assert(played.length > 0, 'audio cues still drive oscillators');
audio.play('no-such-cue');

console.log('Tunes verified: one unlock per region, all 6 collectible, save/restore round-trips, tune fanfare emitted, prior cues intact.');
