import assert from 'node:assert/strict';
import { createWorld } from '../../games/gravegain3dE/simulation.js';
import { stepTravelers } from '../../games/gravegain3dE/chronicle.js';
import { TRAVEL_ROUTES } from '../../games/gravegain3dE/world.js';
import { roadFactor } from '../../games/gravegain3dE/world-roads.js';

// Five routes, all on real roads, all inside the playable map.
assert.equal(TRAVEL_ROUTES.length, 5);
for (const route of TRAVEL_ROUTES) {
  assert(route.id && route.race && route.speed > 0, 'route shape: ' + route.id);
  assert(route.path.length >= 2, 'route needs waypoints: ' + route.id);
  for (const [x, z] of route.path) {
    assert(Math.abs(x) <= 465 && Math.abs(z) <= 465, 'in bounds: ' + route.id);
    assert(roadFactor(x, z) > 0.5, 'on a road: ' + route.id);
  }
}

// Walkers spawn at their route starts and advance along the leg.
const world = createWorld('orc');
stepTravelers(world, 0);
assert.equal(world.travelers.length, 5);
const pilgrim = world.travelers.find(t => t.id === 'pilgrim');
assert.deepEqual([pilgrim.x, pilgrim.z], [0, 20]);
stepTravelers(world, 1);
assert(pilgrim.z > 20 && pilgrim.z <= 22.01, 'pilgrim walks north');
assert.equal(pilgrim.yaw, 0, 'faces travel direction');
assert.equal(pilgrim.leg, 0);

// Reaching the end turns the walker around.
const quick = createWorld('orc');
stepTravelers(quick, 0);
const p2 = quick.travelers.find(t => t.id === 'pilgrim');
for (let i = 0; i < 5000 && !(p2.leg === 1 && p2.dir === 1); i++) stepTravelers(quick, 1 / 60);
assert.equal(p2.leg, 1, 'arrives at the far waypoint');
assert.equal(p2.dir, 1, 'still outbound on arrival');
const zArrived = p2.z;
stepTravelers(quick, 1 / 60);
assert(p2.z <= zArrived, 'heads home after arriving');

// Unknown routes and still time never crash the loop.
const odd = createWorld('orc');
stepTravelers(odd, 0);
odd.travelers.push({ id: 'ghost', x: 0, z: 0, leg: 0, dir: 1, speed: 2, yaw: 0 });
stepTravelers(odd, 1);
stepTravelers(odd, 0);
stepTravelers(odd, -5);

console.log('All MoonRock road traveler checks passed.');
