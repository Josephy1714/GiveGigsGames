import { strict as assert } from 'node:assert';
import { DRIFT_TIERS, FIXED_DT, FACTION_IDS, ROLE_IDS, SURFACE_IDS } from '../../games/santa-race-war/src/contracts.js';
import { EVENT_TYPES, EventBus } from '../../games/santa-race-war/src/core/events.js';
import { RAD2DEG } from '../../games/santa-race-war/src/core/math.js';
import {
  SURFACES,
  getSurfaceProps,
  resolveSurfaceFromMesh,
} from '../../games/santa-race-war/src/physics/surfaces.js';
import {
  computeCoinSpeedMultiplier,
  computeGearboxState,
  computePacejkaLateralForce,
  computeSlipstream,
  computeSteerAngleRad,
  computeSuspensionForce,
  updateDriftState,
} from '../../games/santa-race-war/src/physics/vehicle.js';
import {
  CollisionSystem,
  HEAVY_RAM_SPEED_THRESHOLD,
  resolveCarCollisionImpulse,
} from '../../games/santa-race-war/src/physics/collisions.js';
import { initHavok, stepPhysics, teleportBody } from '../../games/santa-race-war/src/physics/havok-init.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`PASS: ${name}`);
}

function approx(actual, expected, eps = 1e-6, msg = '') {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `${msg ? msg + ': ' : ''}expected ${expected} ± ${eps}, got ${actual}`
  );
}

// 1. Surface profiles
test('all 6 surface profiles match exact tuning table', () => {
  const expected = {
    asphalt: { grip: 1.00, drag: 1.00, maxSpeedCap: 1.00, driftBonus: 1.00, snowSpray: 0.05 },
    snow_dusted: { grip: 0.86, drag: 1.08, maxSpeedCap: 0.96, driftBonus: 1.05, snowSpray: 0.65 },
    black_ice: { grip: 0.42, drag: 0.94, maxSpeedCap: 1.02, driftBonus: 1.35, snowSpray: 0.25 },
    bridge_timber: { grip: 0.94, drag: 1.02, maxSpeedCap: 0.98, driftBonus: 1.00, snowSpray: 0.00 },
    rumble_curb: { grip: 0.92, drag: 1.04, maxSpeedCap: 0.98, driftBonus: 1.05, snowSpray: 0.10 },
    deep_snow_offroad: { grip: 0.55, drag: 2.40, maxSpeedCap: 0.62, driftBonus: 0.85, snowSpray: 1.00 },
  };

  assert.equal(Object.keys(SURFACES).length, 6);
  for (const [id, spec] of Object.entries(expected)) {
    const props = getSurfaceProps(id);
    assert.equal(props.id, id);
    approx(props.grip, spec.grip, 1e-9, `${id}.grip`);
    approx(props.drag, spec.drag, 1e-9, `${id}.drag`);
    approx(props.maxSpeedCap, spec.maxSpeedCap, 1e-9, `${id}.maxSpeedCap`);
    approx(props.driftBonus, spec.driftBonus, 1e-9, `${id}.driftBonus`);
    approx(props.snowSpray, spec.snowSpray, 1e-9, `${id}.snowSpray`);
  }

  assert.equal(getSurfaceProps('unknown_surface').id, SURFACE_IDS.ASPHALT);
  assert.equal(resolveSurfaceFromMesh(null), SURFACE_IDS.ASPHALT);
  assert.equal(resolveSurfaceFromMesh({ metadata: { surfaceId: 'black_ice' } }), SURFACE_IDS.BLACK_ICE);
  assert.equal(resolveSurfaceFromMesh({ metadata: { surfaceId: 'bogus' } }), SURFACE_IDS.ASPHALT);
});

// 2. Suspension spring-damper force clamping
test('suspension spring-damper computes force and clamps to [0, maxForce]', () => {
  const miss = computeSuspensionForce({ hit: false, hitDistance: 0.5 });
  assert.equal(miss.grounded, false);
  assert.equal(miss.force, 0);

  const tooFar = computeSuspensionForce({ hit: true, hitDistance: 1.2, restLength: 0.6, wheelRadius: 0.34 });
  assert.equal(tooFar.grounded, false);
  assert.equal(tooFar.force, 0);

  const steady = computeSuspensionForce({
    hit: true,
    hitDistance: 0.64,
    restLength: 0.6,
    wheelRadius: 0.34,
    springStiffness: 20000,
    prevCompression: 0.3,
    dt: FIXED_DT,
    maxForce: 22000,
  });
  assert.equal(steady.grounded, true);
  approx(steady.compression, 0.3, 1e-6);
  approx(steady.force, 6000, 1e-3);

  const slam = computeSuspensionForce({
    hit: true,
    hitDistance: 0.34,
    restLength: 0.6,
    wheelRadius: 0.34,
    springStiffness: 30000,
    damperCompression: 4000,
    prevCompression: 0.0,
    dt: FIXED_DT,
    maxForce: 22000,
  });
  assert.equal(slam.force, 22000);

  const rebound = computeSuspensionForce({
    hit: true,
    hitDistance: 0.89,
    restLength: 0.6,
    wheelRadius: 0.34,
    springStiffness: 10000,
    damperRebound: 5000,
    prevCompression: 0.55,
    dt: FIXED_DT,
    maxForce: 22000,
  });
  assert.equal(rebound.force, 0);
});

// 3. Pacejka lateral force curve & slip angle symmetry
test('Pacejka lateral force is symmetric in slip angle and scales with grip/load', () => {
  assert.equal(computePacejkaLateralForce(0, 6000, 1.0), 0);
  assert.equal(computePacejkaLateralForce(0.2, 0, 1.0), 0);

  for (const alpha of [0.04, 0.12, 0.25, 0.55, 1.1]) {
    const pos = computePacejkaLateralForce(alpha, 6000, 1.0);
    const neg = computePacejkaLateralForce(-alpha, 6000, 1.0);
    assert.ok(pos > 0, `positive slip angle ${alpha} should yield positive force`);
    approx(neg, -pos, 1e-9, `symmetry at ${alpha}`);
  }

  const asphalt = computePacejkaLateralForce(0.15, 6000, SURFACES.asphalt.grip);
  const ice = computePacejkaLateralForce(0.15, 6000, SURFACES.black_ice.grip);
  approx(ice / asphalt, 0.42, 1e-6, 'black ice ratio');

  const smallSlip = computePacejkaLateralForce(0.03, 6000, 1.0);
  const peakSlip = computePacejkaLateralForce(0.2, 6000, 1.0);
  assert.ok(peakSlip > smallSlip);
});

// 4. 6-speed gearbox shifts
test('6-speed gearbox shifts cleanly across gears 1..6 and handles reverse', () => {
  const speeds = [2, 10, 18, 26, 34, 42];
  const gears = speeds.map((v) => computeGearboxState(v, 1, { topSpeed: 44 }));

  assert.deepEqual(
    gears.map((g) => g.gear),
    [1, 2, 3, 4, 5, 6]
  );

  for (let i = 0; i < gears.length - 1; i++) {
    assert.ok(
      gears[i].torqueMultiplier > gears[i + 1].torqueMultiplier,
      'torque multiplier decreases in higher gears'
    );
    assert.ok(gears[i].rpm >= 1800 && gears[i].rpm <= 8600);
    assert.ok(gears[i].rpmNorm >= 0 && gears[i].rpmNorm <= 1);
  }

  const rev = computeGearboxState(-6, -1, { topSpeed: 44 });
  assert.equal(rev.isReverse, true);
  assert.equal(rev.gear, 0);
});

// 5. 3-tier drift mini-turbo timing (0.55 / 1.25 / 2.15s)
test('3-tier drift mini-turbo transitions at 0.55s Blue, 1.25s Orange, 2.15s Magenta', () => {
  let state = {};
  state = updateDriftState(state, { drift: true, steer: 1 }, { dt: 0.01, speed: 25, grounded: true });
  assert.equal(state.hopTriggered, true);
  assert.equal(state.isDrifting, true);
  assert.equal(state.driftTier, DRIFT_TIERS.NONE);

  // Just before 0.55s
  state = updateDriftState(state, { drift: true, steer: 1 }, { dt: 0.50, speed: 25, grounded: true });
  assert.equal(state.driftTier, DRIFT_TIERS.NONE);

  // Cross 0.55s -> Blue
  state = updateDriftState(state, { drift: true, steer: 1 }, { dt: 0.05, speed: 25, grounded: true });
  assert.equal(state.driftTier, DRIFT_TIERS.BLUE);

  // Cross 1.25s -> Orange
  state = updateDriftState(state, { drift: true, steer: 1 }, { dt: 0.70, speed: 25, grounded: true });
  assert.equal(state.driftTier, DRIFT_TIERS.ORANGE);

  // Cross 2.15s -> Magenta
  state = updateDriftState(state, { drift: true, steer: 1 }, { dt: 0.90, speed: 25, grounded: true });
  assert.equal(state.driftTier, DRIFT_TIERS.MAGENTA);

  // Release -> Magenta turbo reward
  const released = updateDriftState(state, { drift: false, steer: 1 }, { dt: FIXED_DT, speed: 25, grounded: true });
  assert.equal(released.isDrifting, false);
  assert.equal(released.releasedTurbo?.tier, DRIFT_TIERS.MAGENTA);
  assert.equal(released.releasedTurbo?.name, 'magenta');

  // Early release (< 0.55s) yields no turbo
  let shortDrift = updateDriftState({}, { drift: true, steer: -1 }, { dt: 0.30, speed: 25, grounded: true });
  shortDrift = updateDriftState(shortDrift, { drift: false, steer: -1 }, { dt: FIXED_DT, speed: 25, grounded: true });
  assert.equal(shortDrift.releasedTurbo, null);
});

// 6. 3D Slipstream Cone detection
test('3D slipstream detects 4-28m cone, dot > 0.95, |yDiff| < 3.5m, 1.4s build -> +14% top speed', () => {
  const self = { id: 'p1', position: { x: 0, y: 0, z: 0 }, forward: { x: 0, y: 0, z: 1 }, speedMps: 25 };

  // Valid target 14m ahead
  const validTarget = [{ id: 'ai1', position: { x: 1.5, y: 1.0, z: 14 }, speedMps: 25 }];
  let slip = computeSlipstream(self, validTarget, 0, 0.7);
  assert.equal(slip.inCone, true);
  assert.equal(slip.active, false);
  approx(slip.charge, 0.5, 1e-6);
  assert.equal(slip.topSpeedMult, 1.0);

  slip = computeSlipstream(self, validTarget, slip.charge, 0.7);
  assert.equal(slip.inCone, true);
  assert.equal(slip.active, true);
  approx(slip.charge, 1.0, 1e-6);
  approx(slip.topSpeedMult, 1.14, 1e-6);

  // Reject too close (< 4m), too far (> 28m), too wide (dot <= 0.95), and too high (|yDiff| >= 3.5m)
  assert.equal(computeSlipstream(self, [{ id: 'a', position: { x: 0, y: 0, z: 3.5 }, speedMps: 25 }], 0, 0.1).inCone, false);
  assert.equal(computeSlipstream(self, [{ id: 'b', position: { x: 0, y: 0, z: 29 }, speedMps: 25 }], 0, 0.1).inCone, false);
  assert.equal(computeSlipstream(self, [{ id: 'c', position: { x: 8, y: 0, z: 15 }, speedMps: 25 }], 0, 0.1).inCone, false);
  assert.equal(computeSlipstream(self, [{ id: 'd', position: { x: 0, y: 3.6, z: 15 }, speedMps: 25 }], 0, 0.1).inCone, false);
});

// 7. Speed-sensitive steering & coin bonus
test('steering scales from 32 deg low to 11 deg high and coin bonus caps at +12%', () => {
  approx(computeSteerAngleRad(1, 0, 44) * RAD2DEG, 32, 1e-6);
  approx(computeSteerAngleRad(1, 44, 44) * RAD2DEG, 11, 1e-6);
  approx(computeCoinSpeedMultiplier(0), 1.0, 1e-9);
  approx(computeCoinSpeedMultiplier(5), 1.06, 1e-9);
  approx(computeCoinSpeedMultiplier(10), 1.12, 1e-9);
  approx(computeCoinSpeedMultiplier(25), 1.12, 1e-9);
});

// 8. Heavy Ram impulse calculation & CollisionSystem event emissions
test('Heavy Ram (>18 m/s), mass ratio, Yeti/Bruiser scaling, and CollisionSystem events', () => {
  assert.equal(HEAVY_RAM_SPEED_THRESHOLD, 18);

  const light = { id: 'elf', position: { x: 2, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 }, mass: 520 };
  const yeti = {
    id: 'yeti',
    position: { x: 0, y: 0, z: 0 },
    velocity: { x: 24, y: 0, z: 0 },
    mass: 860,
    factionId: FACTION_IDS.YETIS,
    roleId: ROLE_IDS.BRUISER,
  };

  const gentle = resolveCarCollisionImpulse(yeti, light, { x: 1, y: 0, z: 0 }, 18);
  assert.equal(gentle.isHeavyRam, false);

  const ram = resolveCarCollisionImpulse(yeti, light, { x: 1, y: 0, z: 0 }, 24);
  assert.equal(ram.isHeavyRam, true);
  assert.ok(ram.impulseMagnitudeB > ram.impulseMagnitudeA, 'Yeti Bruiser pushes light racer harder');
  assert.ok(ram.impulseOnB.x > 0 && ram.impulseOnB.y > 0, 'radial knockback includes slight upward pop');
  assert.ok(ram.damageToB > ram.damageToA);

  // CollisionSystem observable integration test with mock plugin
  const bus = new EventBus();
  const hits = [];
  const rams = [];
  bus.on(EVENT_TYPES.VEHICLE_HIT, (p) => hits.push(p));
  bus.on(EVENT_TYPES.HEAVY_RAM, (p) => rams.push(p));

  let collisionCb = null;
  const mockPlugin = {
    onCollisionObservable: {
      add: (fn) => {
        collisionCb = fn;
        return fn;
      },
      remove: () => {
        collisionCb = null;
      },
    },
  };

  const cs = new CollisionSystem(mockPlugin, bus);
  const bodyA = { id: 'bodyA' };
  const bodyB = { id: 'bodyB' };
  const impulsesA = [];
  const impulsesB = [];

  const vehA = {
    id: 'yeti',
    body: bodyA,
    getState: () => yeti,
    applyImpulse: (v) => impulsesA.push(v),
  };
  const vehB = {
    id: 'elf',
    body: bodyB,
    getState: () => light,
    applyImpulse: (v) => impulsesB.push(v),
  };

  cs.registerVehicle(vehA);
  cs.registerVehicle(vehB);

  collisionCb({
    type: 'COLLISION_STARTED',
    collider: bodyA,
    collidedAgainst: bodyB,
    normal: { x: 1, y: 0, z: 0 },
    point: { x: 1, y: 0.5, z: 0 },
    impulse: 15000,
  });

  assert.equal(hits.length, 1);
  assert.equal(rams.length, 1);
  assert.equal(rams[0].isHeavyRam, true);
  assert.equal(impulsesA.length, 1);
  assert.equal(impulsesB.length, 1);

  // Wall-scrape spark detection
  collisionCb({
    type: 'COLLISION_STARTED',
    collider: bodyA,
    collidedAgainst: { id: 'wall' },
    normal: { x: 0, y: 0, z: 1 },
    point: { x: 0, y: 0.5, z: 5 },
    impulse: 4000,
  });
  const scrapes = cs.consumeWallScrapes();
  assert.equal(scrapes.length, 1);
  assert.equal(scrapes[0].vehicleId, 'yeti');
  assert.ok(scrapes[0].scrapeSpeed >= 24);

  cs.dispose();
});

// 9. havok-init helpers smoke check
test('havok-init exports expected API and safe no-ops without active engine', () => {
  assert.equal(typeof initHavok, 'function');
  assert.equal(typeof stepPhysics, 'function');
  assert.equal(typeof teleportBody, 'function');
  stepPhysics(null, FIXED_DT);
  teleportBody(null, null, { x: 0, y: 0, z: 0 });
});

console.log(`\nAll ${passed} Santa Race War physics tests passed!`);
