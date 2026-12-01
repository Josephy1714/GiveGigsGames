import assert from 'node:assert/strict';
import { attachChronicle, mounts, serviceList, useService } from '../../games/gravegain3dE/chronicle.js';
import { createWorld, maxHealth, stepWorld } from '../../games/gravegain3dE/simulation.js';

// Six beasts in the pen, each faster than boots.
assert.equal(Object.keys(mounts).length, 6);
for (const [id, offer] of Object.entries(mounts)) {
  assert(offer.name && offer.cost > 0, 'mount offer: ' + id);
  assert(offer.speed > 1, 'mount speed: ' + id);
  assert(typeof offer.model === 'string' && offer.model.length > 0, 'mount model: ' + id);
}
assert(mounts.tiger.speed > mounts.stag.speed, 'tiger outruns the stag');
assert(mounts.bear.vitality > 0, 'bear carries ward-health');

// Hiring wires speed and vitality into the world.
const hero = createWorld('orc', { carried: { moonstone: 200 } });
attachChronicle(hero);
assert.equal(useService(hero, 'mount-tiger'), true);
assert.equal(hero.chronicle.mount, 'tiger');
assert.equal(hero.mountSpeed, mounts.tiger.speed);
assert.equal(useService(hero, 'mount-bear'), true);
const bare = createWorld('orc');
attachChronicle(bare);
assert(maxHealth(hero) > maxHealth(bare), 'bear bulk raises max health');
assert.equal(useService(hero, 'mount-dragon'), false);
assert.equal(useService(hero, 'dismiss'), true);
assert.equal(hero.chronicle.mount, null);
assert.equal(useService(hero, 'dismiss'), false);

// Tiger outruns the boar over open ground.
const step = (world, input = {}) => stepWorld(world, { x: 0, z: 1, ...input }, 1 / 60);
const swift = createWorld('orc');
attachChronicle(swift);
swift.carried.moonstone = 200;
swift.player.x = 0; swift.player.z = -2;
assert.equal(useService(swift, 'mount-tiger'), true);
const steady = createWorld('orc');
attachChronicle(steady);
steady.carried.moonstone = 200;
steady.player.x = 0; steady.player.z = -2;
assert.equal(useService(steady, 'mount-boar'), true);
for (let i = 0; i < 120; i++) { step(swift); step(steady); }
assert(swift.player.z > steady.player.z + 1, 'tiger beats boar over distance');

// Services list the whole stable; saves remember the mount.
const stocked = serviceList(hero).map(s => s.id);
for (const id of Object.keys(mounts)) assert(stocked.includes('mount-' + id), 'stable lists ' + id);
const resume = createWorld('orc', {});
attachChronicle(resume, { mount: 'tiger' });
assert.equal(resume.chronicle.mount, 'tiger');
const stray = createWorld('orc', {});
attachChronicle(stray, { mount: 'dragon' });
assert.equal(stray.chronicle.mount, null);

console.log('Mounts verified: six beasts, speeds, bear bulk, dismissal, and saved saddles.');
