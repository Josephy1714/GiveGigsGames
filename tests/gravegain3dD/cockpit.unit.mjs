#!/usr/bin/env node
// Unit tests: vehicle-cockpit.js pure logic (layout, routing, pursuit, streaming).
import assert from 'node:assert/strict';
import {
  cockpitClassOf,
  cockpitLayoutFor,
  nearestGraphNode,
  findRouteOnGraph,
  followRouteStep,
  cockpitStreamDecision,
  drawCockpitDash,
} from '../../games/gravegain3dD/vehicle-cockpit.js';

const carSpec = { id: 'sedan', w: 2.25, h: 1.3, l: 4.8, glow: [0.15, 0.75, 1.0] };
const flyerSpec = { id: 'sky_coupe', w: 2.45, h: 1.15, l: 5.1, canFly: true, glow: [0.14, 0.96, 1.0] };
const bikeSpec = { id: 'bike', w: 0.8, h: 1.4, l: 2.1, isMicro: true, microStyle: 'cycle' };

// Layouts
assert.equal(cockpitClassOf(carSpec), 'car');
assert.equal(cockpitClassOf(flyerSpec), 'flyer');
assert.equal(cockpitClassOf(bikeSpec), null);
assert.equal(cockpitLayoutFor(bikeSpec), null);
const lay = cockpitLayoutFor(carSpec);
assert.ok(lay.eye.y > lay.floorY, 'eye above floor');
assert.ok(lay.wheel.z > lay.seatZ && lay.dash.z > lay.wheel.z, 'wheel then dash ahead of seat');
assert.ok(lay.dash.w > 0.5 && lay.cluster.w > 0.2, 'dash + cluster sized');
const vlay = cockpitLayoutFor({ id: 'van', w: 2.6, h: 2.15, l: 5.8 });
assert.ok(vlay.eye.y > lay.eye.y, 'van eye sits higher than sedan');

// Routing on a synthetic square graph
const graph = {
  nodes: [
    { x: 0, z: 0 }, { x: 100, z: 0 }, { x: 100, z: 100 }, { x: 0, z: 100 },
  ],
  adj: [
    [{ to: 1, len: 100 }, { to: 3, len: 100 }],
    [{ to: 0, len: 100 }, { to: 2, len: 100 }],
    [{ to: 1, len: 100 }, { to: 3, len: 100 }],
    [{ to: 2, len: 100 }, { to: 0, len: 100 }],
  ],
};
assert.equal(nearestGraphNode(graph, 5, 5), 0);
const route = findRouteOnGraph(graph, 0, 0, 100, 100);
assert.ok(route && route.nodes.length >= 3, 'route has waypoints');
assert.deepEqual(route.nodes[route.nodes.length - 1], { x: 100, z: 100 });
const direct = findRouteOnGraph(graph, 2, 2, 3, 3);
assert.ok(direct && direct.direct, 'same-node route is direct');
const island = {
  nodes: [{ x: 0, z: 0 }, { x: 5000, z: 5000 }],
  adj: [[], []],
};
assert.equal(findRouteOnGraph(island, 0, 0, 5000, 5000), null);

// Pursuit
const r2 = { nodes: [{ x: 0, z: 50 }, { x: 0, z: 100 }], idx: 0 };
const step = followRouteStep({ x: 0, z: 0 }, 0, 0, r2, { maxSpeed: 24 });
assert.equal(step.arrived, false);
assert.equal(step.throttle, 1);
assert.ok(Math.abs(step.steer) < 0.05, 'straight ahead: no steer');
const left = followRouteStep({ x: 0, z: 0 }, 0, 10, { nodes: [{ x: -50, z: 50 }], idx: 0 }, {});
assert.ok(left.steer < -0.2, 'target left steers left');
const fast = followRouteStep({ x: 0, z: 0 }, 0, 30, { nodes: [{ x: 0, z: 10 }, { x: 0, z: 200 }], idx: 0 }, {});
assert.equal(fast.arrived, false, 'fast car looks past the near node, no orbit');
// L-corner: the lookahead walks around the bend instead of beelining it.
const corner = followRouteStep({ x: 0, z: 90 }, 0, 25,
  { nodes: [{ x: 0, z: 0 }, { x: 0, z: 100 }, { x: 100, z: 100 }], idx: 0 }, {});
assert.ok(corner.steer > 0.5, 'pursuit target rounds the corner, hugging the road');
// arrival still works when close
const there = followRouteStep({ x: 0, z: 97 }, 0, 2, { nodes: [{ x: 0, z: 100 }], idx: 0 }, { arriveRadius: 8 });
assert.equal(there.arrived, true);
const brake = followRouteStep({ x: 0, z: 0 }, 0, 40, { nodes: [{ x: 0, z: 400 }], idx: 0 }, { cruiseSpeed: 10, maxSpeed: 40 });
assert.ok(brake.throttle <= 0, 'overspeed coasts/brakes');

// Streaming decisions
const mkV = (id, x, z, cockpit) => ({ id, spec: carSpec, root: {}, pos: { x, z }, cockpit });
const pv = mkV(1, 0, 0, null);
const near = mkV(2, 10, 0, null);
const far = mkV(3, 500, 0, { root: {} });
const micro = { id: 4, spec: bikeSpec, root: {}, pos: { x: 5, z: 0 }, cockpit: null };
const dec = cockpitStreamDecision([pv, near, far, micro], { x: 0, z: 0 }, pv);
assert.ok(dec.build.includes(pv), 'player car gets interior');
assert.ok(dec.build.includes(near), 'nearby car gets interior');
assert.ok(!dec.build.includes(micro), 'micros never get interiors');
assert.ok(dec.drop.includes(far), 'distant interior is dropped');
assert.ok(!dec.drop.includes(pv), 'player interior never dropped');

// Dash draw with a stub canvas context
const calls = [];
const stubCtx = new Proxy({}, {
  get: (t, p) => {
    if (p === 'canvas') return {};
    return (...a) => { calls.push(p); return stubCtx; };
  },
  set: () => true,
});
const fakeTex = { getContext: () => stubCtx, update: () => calls.push('update') };
const iv = { tex: fakeTex, accents: [0.2, 0.7, 1.0], taxi: true, police: false, lastDraw: -1 };
assert.equal(drawCockpitDash(iv, { speed: 20, boost: 0.5, wpAngle: 0.3, wpDist: 312, autopilot: true, t: 1 }), true);
assert.ok(calls.includes('fillText') && calls.includes('update'), 'dash draws text + commits texture');

console.log('cockpit.unit: all assertions passed');
