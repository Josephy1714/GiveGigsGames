import test from 'node:test';
import assert from 'node:assert/strict';

import { Vector3, Quaternion } from '../../games/santa-race-war/vendor/babylon.js';
import {
  FIXED_DT,
  MODE_IDS,
  createVehicleInput,
} from '../../games/santa-race-war/src/contracts.js';
import {
  CARS,
  CAR_WRAPS,
  WHEEL_STYLES,
  UNDERGLOW_STYLES,
  getComputedCarSpecs,
} from '../../games/santa-race-war/src/data/cars.js';
import { DRIVERS, getDriverModifiers } from '../../games/santa-race-war/src/data/drivers.js';
import {
  WRAP_PALETTES,
  WHEEL_FINISHES,
  UNDERGLOW_PALETTES,
} from '../../games/santa-race-war/src/entities/car-mesh.js';
import {
  ACHIEVEMENTS,
  CHALLENGE_POOL,
  applyMatchProgression,
  generateSessionChallenges,
} from '../../games/santa-race-war/src/data/progression.js';
import { SaveManager } from '../../games/santa-race-war/src/core/save.js';
import { VehicleController } from '../../games/santa-race-war/src/physics/vehicle.js';
import { resolveCarCollisionImpulse } from '../../games/santa-race-war/src/physics/collisions.js';
import { ModeManager } from '../../games/santa-race-war/src/modes/mode-manager.js';
import {
  createEndlessMode,
  resolveEndlessTrafficCollisions,
} from '../../games/santa-race-war/src/modes/race-mode.js';
import { createTimeTrialMode } from '../../games/santa-race-war/src/modes/timetrial-mode.js';
import {
  createBlizzardDerbyMode,
  createOrnamentWarMode,
  createPresentRushMode,
} from '../../games/santa-race-war/src/modes/battle-mode.js';

function makeControllerWithBody(
  id,
  {
    isPlayer = false,
    pos = { x: 0, y: 0.62, z: 0 },
    vel = { x: 0, y: 0, z: 0 },
    yaw = 0,
    carSpec = null,
    driverId = null,
  } = {},
) {
  const rotQuat = Quaternion.FromEulerAngles(0, yaw, 0);
  const node = {
    position: new Vector3(pos.x, pos.y, pos.z),
    rotationQuaternion: rotQuat,
  };
  const linVel = new Vector3(vel.x, vel.y, vel.z);
  const angVel = new Vector3(0, 0, 0);
  const appliedForces = [];
  const appliedImpulses = [];
  const rawMass = carSpec ? carSpec.mass : 680;
  const driverMods = driverId ? getDriverModifiers(driverId) : null;
  const effectiveMass = rawMass * (driverMods ? driverMods.massMult : 1.0);

  const body = {
    id: `body-${id}`,
    getLinearVelocityToRef: (out) => { out.copyFrom(linVel); },
    setLinearVelocity: (v) => { linVel.copyFrom(v); },
    getLinearVelocity: () => linVel.clone(),
    getAngularVelocityToRef: (out) => { out.copyFrom(angVel); },
    setAngularVelocity: (v) => { angVel.copyFrom(v); },
    getAngularVelocity: () => angVel.clone(),
    applyForce: (f) => {
      appliedForces.push({ fx: f.x, fy: f.y, fz: f.z });
      linVel.x += (f.x / effectiveMass) * FIXED_DT;
      linVel.z += (f.z / effectiveMass) * FIXED_DT;
    },
    applyImpulse: (imp) => {
      appliedImpulses.push({ x: imp.x, y: imp.y, z: imp.z });
      linVel.x += imp.x / effectiveMass;
      linVel.y += imp.y / effectiveMass;
      linVel.z += imp.z / effectiveMass;
    },
  };

  const mockScene = {
    getPhysicsEngine: () => null,
  };

  const vc = new VehicleController(mockScene, {
    id,
    isPlayer,
    transformNode: node,
    position: pos,
    rotationQuaternion: rotQuat,
    physicsBody: body,
    mass: rawMass,
    baseTopSpeed: carSpec ? carSpec.topSpeedMps : 52,
    baseEngineForce: carSpec ? carSpec.accelForce : 7400,
    gripMult: carSpec ? carSpec.gripMult : 1.0,
    suspension: carSpec ? carSpec.suspension : null,
    suspensionStiffness: carSpec?.suspension?.stiffness,
    suspensionDamping: carSpec?.suspension?.damping,
    nitroCapacity: carSpec ? carSpec.nitroCapacity : 100,
    nitroPowerMult: carSpec ? carSpec.nitroPowerMult : 1.0,
    armorRating: carSpec ? carSpec.armorRating : 1.0,
    driverId,
    driverStats: driverMods,
    groundHeightSampler: () => 0,
  });
  vc.aggregate = { body };
  mockScene.getPhysicsEngine = () => ({
    raycastToRef: (_from, _to, res) => {
      res._hasHit = node.position.y <= 1.25;
      res._hitDistance = Math.max(0.2, node.position.y - 0.15);
      res._body = { transformNode: { metadata: { surfaceId: 'asphalt' } } };
    },
    getPhysicsPlugin: () => ({
      raycast: (_from, _to, res) => {
        res._hasHit = node.position.y <= 1.25;
        res._hitDistance = Math.max(0.2, node.position.y - 0.15);
        res._body = { transformNode: { metadata: { surfaceId: 'asphalt' } } };
      },
    }),
  });

  return { vc, body, node, linVel, angVel, appliedForces, appliedImpulses };
}

test('Bug #3: 100% customization ID coverage across CAR_WRAPS, WHEEL_STYLES, UNDERGLOW_STYLES & valid P2 defaults', () => {
  for (const wrap of CAR_WRAPS) {
    assert.ok(WRAP_PALETTES[wrap.id], `Missing WRAP_PALETTES entry for ${wrap.id}`);
    assert.equal(typeof WRAP_PALETTES[wrap.id].primary, 'string');
    assert.equal(typeof WRAP_PALETTES[wrap.id].secondary, 'string');
    assert.equal(typeof WRAP_PALETTES[wrap.id].accent, 'string');
  }

  for (const wheel of WHEEL_STYLES) {
    assert.ok(WHEEL_FINISHES[wheel.id], `Missing WHEEL_FINISHES entry for ${wheel.id}`);
    assert.equal(typeof WHEEL_FINISHES[wheel.id].color, 'string');
    assert.equal(typeof WHEEL_FINISHES[wheel.id].tireColor, 'string');
  }

  for (const glow of UNDERGLOW_STYLES) {
    if (glow.id === 'none' || !glow.intensity) {
      assert.equal(UNDERGLOW_PALETTES[glow.id], null);
    } else {
      assert.ok(UNDERGLOW_PALETTES[glow.id], `Missing UNDERGLOW_PALETTES entry for ${glow.id}`);
      assert.equal(typeof UNDERGLOW_PALETTES[glow.id].color, 'string');
      assert.equal(typeof UNDERGLOW_PALETTES[glow.id].intensity, 'number');
    }
  }

  // Verify P2 defaults exist in both data and mesh tables
  const p2Defaults = {
    wrapId: 'evergreen-tactical',
    wheelId: 'alloy-star',
    underglowId: 'north-gold',
  };
  assert.ok(CAR_WRAPS.some((w) => w.id === p2Defaults.wrapId));
  assert.ok(WHEEL_STYLES.some((w) => w.id === p2Defaults.wheelId));
  assert.ok(UNDERGLOW_STYLES.some((g) => g.id === p2Defaults.underglowId));
  assert.ok(WRAP_PALETTES[p2Defaults.wrapId]);
  assert.ok(WHEEL_FINISHES[p2Defaults.wheelId]);
  assert.ok(UNDERGLOW_PALETTES[p2Defaults.underglowId]);
});

test('Bug #4: Driver stats apply ONCE, suspension/nitro/armor/perks & Yeti heavy-ram wire to VehicleController and combat', () => {
  // Choose stock vs Lv 5 upgraded car
  const carId = CARS[0].id;
  const stockSpec = getComputedCarSpecs(carId, {
    engine: 1,
    tires: 1,
    suspension: 1,
    nitro: 1,
    armor: 1,
  });
  const upgradedSpec = getComputedCarSpecs(carId, {
    engine: 5,
    tires: 5,
    suspension: 5,
    nitro: 5,
    armor: 5,
  });

  // Striker has launchAccelMult, Yeti has heavyRamKnockbackMult, Santa has slipstreamMult, Tinkerer has nitroDurationMult
  const driverIds = DRIVERS.map((d) => d.id);
  const santaId = driverIds.find((id) => getDriverModifiers(id).slipstreamMult > 1.0);
  const yetiId = driverIds.find((id) => getDriverModifiers(id).heavyRamKnockbackMult > 1.0);
  const strikerId = driverIds.find((id) => getDriverModifiers(id).launchAccelMult > 1.0);
  const tinkererId = driverIds.find((id) => getDriverModifiers(id).nitroDurationMult > 1.0);
  assert.ok(santaId && yetiId && strikerId && tinkererId, 'All 4 perk archetypes must exist in DRIVERS');

  // Verify single application of topSpeedMult & accelMult (including defaults)
  const fastDriverId = driverIds.find((id) => (getDriverModifiers(id).topSpeedMult ?? 1) !== 1) || santaId;
  const fastMods = getDriverModifiers(fastDriverId);
  const { vc: fastVc } = makeControllerWithBody('fast-drv', {
    carSpec: stockSpec,
    driverId: fastDriverId,
  });
  assert.ok(
    Math.abs(fastVc.baseTopSpeed - stockSpec.topSpeedMps * (fastMods.topSpeedMult ?? 1.0)) < 1e-4,
    `Expected single topSpeedMult (${stockSpec.topSpeedMps * (fastMods.topSpeedMult ?? 1.0)}), got ${fastVc.baseTopSpeed}`,
  );
  assert.ok(
    Math.abs(fastVc.baseEngineForce - stockSpec.accelForce * (fastMods.accelMult ?? 1.0)) < 1e-3,
    `Expected single accelMult (${stockSpec.accelForce * (fastMods.accelMult ?? 1.0)}), got ${fastVc.baseEngineForce}`,
  );

  // Verify suspension, grip, nitro capacity/power, armor wiring
  const { vc: upgVc } = makeControllerWithBody('upg', {
    carSpec: upgradedSpec,
    driverId: tinkererId,
  });
  assert.equal(upgVc.springStiffness, upgradedSpec.suspension.stiffness);
  assert.equal(upgVc.damperCompression, upgradedSpec.suspension.damping);
  assert.ok(upgVc.nitroCapacity > stockSpec.nitroCapacity);
  assert.ok(upgVc.nitroPowerMult > stockSpec.nitroPowerMult);
  assert.ok(upgVc.armorRating > stockSpec.armorRating);
  assert.ok(upgVc.state.knockbackResist < 1.0);

  // Verify Tinkerer nitroDurationMult reduces nitro drain rate vs baseline
  const { vc: baseNitroVc } = makeControllerWithBody('base-n', {
    carSpec: stockSpec,
    driverId: santaId,
  });
  const { vc: tinkNitroVc } = makeControllerWithBody('tink-n', {
    carSpec: stockSpec,
    driverId: tinkererId,
  });
  baseNitroVc.state.nitro = 1.0;
  tinkNitroVc.state.nitro = 1.0;
  const nitroInput = { ...createVehicleInput(), throttle: 1, nitro: true };
  for (let i = 0; i < 60; i++) {
    baseNitroVc.step(FIXED_DT, nitroInput, []);
    tinkNitroVc.step(FIXED_DT, nitroInput, []);
  }
  assert.ok(
    tinkNitroVc.state.nitro > baseNitroVc.state.nitro && baseNitroVc.state.nitro < 0.99,
    `Tinkerer nitro (${tinkNitroVc.state.nitro}) should last longer than baseline (${baseNitroVc.state.nitro})`,
  );

  // Verify Striker launchAccelMult boosts launch drive force at low speed
  const { vc: baseLaunchVc, appliedForces: baseForces } = makeControllerWithBody('base-l', {
    carSpec: stockSpec,
    driverId: tinkererId, // launchAccelMult === 1.0
  });
  const { vc: strikerLaunchVc, appliedForces: strikerForces } = makeControllerWithBody('str-l', {
    carSpec: stockSpec,
    driverId: strikerId,
  });
  const accelInput = { ...createVehicleInput(), throttle: 1 };
  baseLaunchVc.step(FIXED_DT, accelInput, []);
  strikerLaunchVc.step(FIXED_DT, accelInput, []);
  const baseDriveFz = baseForces.reduce((sum, f) => sum + f.fz, 0);
  const strikerDriveFz = strikerForces.reduce((sum, f) => sum + f.fz, 0);
  assert.ok(
    strikerDriveFz / (getDriverModifiers(strikerId).accelMult ?? 1.0) >
      baseDriveFz / (getDriverModifiers(tinkererId).accelMult ?? 1.0),
    `Striker launchAccelMult should boost low-speed launch force (${strikerDriveFz} vs ${baseDriveFz})`,
  );

  // Verify Santa slipstreamMult increases slipstream speed bonus
  const { vc: leadCar } = makeControllerWithBody('lead', {
    pos: { x: 0, y: 0.62, z: 12 },
    vel: { x: 0, y: 0, z: 30 },
  });
  leadCar.state.speedMps = 30;
  leadCar.state.speed = 30;
  const { vc: santaFollow } = makeControllerWithBody('santa-follow', {
    pos: { x: 0, y: 0.62, z: 0 },
    vel: { x: 0, y: 0, z: 30 },
    carSpec: stockSpec,
    driverId: santaId,
  });
  const { vc: normalFollow } = makeControllerWithBody('norm-follow', {
    pos: { x: 0, y: 0.62, z: 0 },
    vel: { x: 0, y: 0, z: 30 },
    carSpec: stockSpec,
    driverId: tinkererId,
  });
  for (let i = 0; i < 100; i++) {
    santaFollow.step(FIXED_DT, { ...createVehicleInput(), throttle: 1 }, [leadCar]);
    normalFollow.step(FIXED_DT, { ...createVehicleInput(), throttle: 1 }, [leadCar]);
  }
  assert.ok(
    santaFollow.state.slipstreamCharge > normalFollow.state.slipstreamCharge ||
      (santaFollow.state.slipstreamActive && santaFollow._smoothedTopSpeed > normalFollow._smoothedTopSpeed),
    `Santa slipstream (${santaFollow.state.slipstreamCharge}, top=${santaFollow._smoothedTopSpeed}) should exceed normal (${normalFollow.state.slipstreamCharge}, top=${normalFollow._smoothedTopSpeed})`,
  );

  // Verify Yeti ramPower & heavyRamKnockbackMult + armor knockbackResist
  const yetiMods = getDriverModifiers(yetiId);
  const { vc: yetiVc } = makeControllerWithBody('yeti', {
    carSpec: upgradedSpec,
    driverId: yetiId,
    pos: { x: 0, y: 0.62, z: 0 },
    vel: { x: 0, y: 0, z: 25 },
  });
  assert.ok(
    yetiVc.ramPower >= yetiMods.heavyRamKnockbackMult,
    `Yeti ramPower (${yetiVc.ramPower}) should reflect heavyRamKnockbackMult (${yetiMods.heavyRamKnockbackMult})`,
  );
  assert.equal(yetiVc.state.ramPower, yetiVc.ramPower);

  const { vc: lightVictim } = makeControllerWithBody('victim-light', {
    carSpec: stockSpec,
    pos: { x: 0, y: 0.62, z: 1.5 },
    vel: { x: 0, y: 0, z: 0 },
  });
  const { vc: armoredVictim } = makeControllerWithBody('victim-armored', {
    carSpec: upgradedSpec,
    pos: { x: 0, y: 0.62, z: 1.5 },
    vel: { x: 0, y: 0, z: 0 },
  });
  lightVictim.state.mass = stockSpec.mass;
  armoredVictim.state.mass = upgradedSpec.mass;
  yetiVc.state.mass = upgradedSpec.mass;

  const impLight = resolveCarCollisionImpulse(yetiVc.state, lightVictim.state, { x: 0, y: 0, z: 1 }, 25);
  const impArmor = resolveCarCollisionImpulse(yetiVc.state, armoredVictim.state, { x: 0, y: 0, z: 1 }, 25);
  assert.ok(impLight.isHeavyRam && impArmor.isHeavyRam, '25 m/s should classify as Heavy Ram');
  const lightDeltaV = impLight.impulseMagnitudeB / stockSpec.mass;
  const armorDeltaV = impArmor.impulseMagnitudeB / upgradedSpec.mass;
  assert.ok(lightDeltaV > armorDeltaV, `Armor upgrade should reduce incoming knockback delta-V (${lightDeltaV} vs ${armorDeltaV})`);

  // Verify Blizzard Derby armor mitigation
  const derbyMode = createBlizzardDerbyMode();
  const stockFighter = { id: 'f-stock', health: 100, armorRating: stockSpec.armorRating, eliminated: false };
  const armorFighter = { id: 'f-armor', health: 100, armorRating: upgradedSpec.armorRating, eliminated: false };
  derbyMode.ctx = {
    vehicles: [yetiVc.state, stockFighter, armorFighter],
    state: { scores: {} },
    emit: () => {},
  };
  derbyMode.onVehicleHit(yetiVc.state, stockFighter, { type: 'projectile', instantKO: false });
  derbyMode.onVehicleHit(yetiVc.state, armorFighter, { type: 'projectile', instantKO: false });
  const stockDmg = 100 - stockFighter.health;
  const armorDmg = 100 - armorFighter.health;
  assert.ok(stockDmg > armorDmg, `Armored fighter damage (${armorDmg}) should be less than stock (${stockDmg})`);
});

test('Bug #7: applyMatchProgression tracks all 9 challenge metrics, career stats, bestTimeTrialMs, reverse & idempotent rewards', () => {
  const mgr = new SaveManager();
  const save = mgr.reset();

  const startCoins = save.coins;
  const summary1 = {
    modeId: MODE_IDS.TIME_TRIAL,
    trackId: 'north-pole-gp',
    reverse: true,
    rank: 1,
    totalRacers: 6,
    coinsCollected: 30,
    hitsLanded: 5,
    kos: 2,
    itemsUsed: 4,
    stunts: 3,
    overtakes: 7,
    driftsMagenta: 2,
    distanceKm: 2.5,
    bestLapMs: 42000,
    timeMs: 125000,
    noOffroad: true,
    isBattle: false,
  };

  applyMatchProgression(save, summary1);
  assert.equal(save.career.racesPlayed, 1);
  assert.equal(save.career.wins, 1);
  assert.equal(save.career.podiums, 1);
  assert.equal(save.career.kos, 2);
  assert.equal(save.career.hitsLanded, 5);
  assert.equal(save.career.itemsUsed, 4);
  assert.equal(save.career.stunts, 3);
  assert.equal(save.career.overtakes, 7);
  assert.equal(save.career.driftsMagenta, 2);
  assert.ok(Math.abs(save.career.totalDistanceKm - 2.5) < 1e-6);
  assert.equal(save.career.bestLapMs, 42000);
  assert.equal(save.career.bestTimeTrialMs, 125000);
  assert.ok(save.coins > startCoins, 'Match coins + achievements/challenges should credit wallet');

  // Verify every single one of the 9 CHALLENGE_POOL metrics advances when seeded
  const flatPool = CHALLENGE_POOL.flat();
  const seenMetrics = new Set();
  for (let i = 1; i <= 200 && seenMetrics.size < flatPool.length; i++) {
    const seed = i * 100000007;
    const s = mgr.reset();
    s.challenges.seed = seed;
    applyMatchProgression(s, summary1);
    for (const ch of generateSessionChallenges(seed)) {
      seenMetrics.add(ch.metric);
      assert.ok((s.challenges.progress[ch.id] || 0) > 0, `Challenge metric "${ch.metric}" did not advance on seed ${seed}`);
    }
  }
  assert.equal(seenMetrics.size, flatPool.length, 'All 9 challenge metrics must be covered and advance');

  // Verify slower TT time does NOT overwrite bestTimeTrialMs, and achievements aren't re-awarded
  const coinsAfterFirst = save.coins;
  const summary2 = {
    ...summary1,
    rank: 2,
    bestLapMs: 45000,
    timeMs: 135000,
    coinsCollected: 0,
    hitsLanded: 0,
    kos: 0,
    itemsUsed: 0,
    stunts: 0,
    overtakes: 0,
    driftsMagenta: 0,
  };
  const res2 = applyMatchProgression(save, summary2);
  assert.equal(save.career.bestLapMs, 42000);
  assert.equal(save.career.bestTimeTrialMs, 125000);
  assert.equal(res2.achievements.unlocked.filter((a) => a.id === 'reverse-master').length, 0);

  // Verify faster TT time DOES update bestTimeTrialMs
  applyMatchProgression(save, { ...summary2, timeMs: 118000 });
  assert.equal(save.career.bestTimeTrialMs, 118000);
  assert.ok(save.coins >= coinsAfterFirst);
  assert.ok(ACHIEVEMENTS.some((a) => a.id === 'reverse-master') && Boolean(save.achievements['reverse-master']));
});

test('Bug #8: Endless countdown + traffic collisions & Time Trial ghost key, starter nitro, and splitDeltaSec', () => {
  // 1. Endless mode countdown sync & traffic collision with real VehicleController
  const endless = createEndlessMode();
  const { vc: playerVc, body: pBody } = makeControllerWithBody('player', {
    isPlayer: true,
    pos: { x: 0, y: 0.62, z: 0 },
    vel: { x: 0, y: 0, z: 30 },
  });
  endless.init({
    vehicles: [playerVc.state],
    track: {
      totalLength: 2000,
      sampleAtS: (s) => ({
        pos: { x: 0, y: 0, z: s },
        tangent: { x: 0, y: 0, z: 1 },
        binormal: { x: 1, y: 0, z: 0 },
        normal: { x: 0, y: 1, z: 0 },
      }),
    },
    emit: () => {},
  });
  endless.onFixedStep(0.5);
  assert.ok(
    endless.ctx.timeRemaining < 60 && endless.ctx.timeRemaining > 59,
    `Endless ctx.timeRemaining should count down, got ${endless.ctx.timeRemaining}`,
  );

  // Put first truck right in front of player and verify collision triggers impulse + speed drop
  assert.ok(endless.traffic.length > 0);
  const truck = endless.traffic[0];
  truck.pos = { x: 0, y: 0.75, z: 1.0 };
  truck.tangent = { x: 0, y: 0, z: 1 };
  let hitCount = 0;
  const cooldowns = new Map();
  const hits1 = resolveEndlessTrafficCollisions([playerVc], endless.traffic, cooldowns, FIXED_DT, {
    onCollision: () => { hitCount += 1; },
  });
  assert.equal(hits1.length, 1);
  assert.equal(hitCount, 1, 'Endless traffic collision should register exactly once on initial impact');
  assert.ok(pBody.getLinearVelocity().z < 30, 'Endless traffic impact should damp player forward speed');

  // Cooldown prevents per-frame duplicate hit
  const hits2 = resolveEndlessTrafficCollisions([playerVc], endless.traffic, cooldowns, FIXED_DT, {
    onCollision: () => { hitCount += 1; },
  });
  assert.equal(hits2.length, 0);
  assert.equal(hitCount, 1, 'Endless traffic cooldown should prevent immediate duplicate hits');

  // 2. Time Trial ghost round-trip key, splitDeltaSec, and consumeStarterNitro
  const mgr = new SaveManager();
  mgr.reset();
  const sampleFrames = [
    [0, 0, 0, 0, 0, 0],
    [0.1, 0, 0, 4, 0, 0.05],
    [0.2, 0, 0, 8, 0, 0.10],
  ];
  mgr.saveGhost({ modeId: 'time-trial', reverse: true, frames: sampleFrames, timeMs: 41000 });
  const ghosts = mgr.loadGhosts();
  assert.ok(ghosts['time-trial:-1'], 'SaveManager should persist under time-trial:-1 key');

  const tt = createTimeTrialMode();
  const ttPlayer = {
    id: 'p1',
    isPlayer: true,
    trackDist: 100,
    totalProgress: 0.05,
    lap: 1,
    finished: false,
    speed: 35,
    nitro: 40,
    boostTimer: 0,
    position: new Vector3(0, 0.62, 100),
    quaternion: new Quaternion(),
  };
  const ttCtx = {
    vehicles: [ttPlayer],
    track: { length: 1000 },
    savedGhost: ghosts['time-trial:-1'],
    bestTimeMs: 41000,
    emit: () => {},
  };
  tt.init(ttCtx);
  assert.ok(tt.ghostPlayer.frames.length === 3, 'Time Trial should load ctx.savedGhost frames');
  tt.onFixedStep(0.15);
  assert.ok(tt.ghostSample, 'Time Trial should expose interpolated ghostSample');
  assert.equal(typeof ttPlayer.splitDeltaSec, 'number', 'Time Trial should sync player.splitDeltaSec');
  assert.equal(tt.starterNitros, 3);
  assert.equal(tt.consumeStarterNitro(), true);
  assert.equal(tt.starterNitros, 2);
  assert.ok(ttPlayer.nitro >= 0.9);

  // 3. Battle timer sync check for Ornament War & Present Rush
  const ow = createOrnamentWarMode();
  ow.init({
    vehicles: [{ id: 'p1', isPlayer: true, ornaments: 5 }],
    emit: () => {},
  });
  ow.onFixedStep(1.0);
  assert.equal(Math.round(ow.ctx.timeRemaining), 119);

  const pr = createPresentRushMode();
  pr.init({
    vehicles: [{ id: 'p1', isPlayer: true, presents: 0 }],
    emit: () => {},
  });
  pr.onFixedStep(1.0);
  assert.equal(Math.round(pr.ctx.timeRemaining), 119);
});
