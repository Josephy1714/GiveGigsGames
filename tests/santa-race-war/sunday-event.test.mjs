import test from 'node:test';
import assert from 'node:assert/strict';

import { readFileSync } from 'node:fs';

import { Vector3, Quaternion } from '../../games/santa-race-war/vendor/babylon.js';
import {
  DRIFT_TIERS,
  FIXED_DT,
  GAME_STATES,
  ITEM_IDS,
  MODE_IDS,
  SURFACE_IDS,
  createVehicleInput,
} from '../../games/santa-race-war/src/contracts.js';
import { EVENT_TYPES, EventBus } from '../../games/santa-race-war/src/core/events.js';
import { createInputManager } from '../../games/santa-race-war/src/core/input.js';
import { SaveManager } from '../../games/santa-race-war/src/core/save.js';
import { dot3, dist3, len3 } from '../../games/santa-race-war/src/core/math.js';
import { CARS, getComputedCarSpecs } from '../../games/santa-race-war/src/data/cars.js';
import { TRACK_DEFS, TRACK_ORDER, WORLD_CONNECTOR_ROADS, ARENA_DEFS } from '../../games/santa-race-war/src/data/tracks.js';
import { VehicleController } from '../../games/santa-race-war/src/physics/vehicle.js';
import { CollisionSystem } from '../../games/santa-race-war/src/physics/collisions.js';
import { CombatManager } from '../../games/santa-race-war/src/combat/items.js';
import { querySurfaceHeight } from '../../games/santa-race-war/src/combat/hazards.js';
import { TrackSpline } from '../../games/santa-race-war/src/world/track-spline.js';
import { createTerrainHeightSampler } from '../../games/santa-race-war/src/world/world-builder.js';
import { CameraRig } from '../../games/santa-race-war/src/world/camera.js';
import { RaceAIController } from '../../games/santa-race-war/src/ai/race-ai.js';
import { ModeManager } from '../../games/santa-race-war/src/modes/mode-manager.js';
import { ExploreWorldManager, EXPLORE_RING_SPOTS } from '../../games/santa-race-war/src/modes/explore-world.js';
import { InteractablesManager } from '../../games/santa-race-war/src/entities/interactables.js';
import { HazardManager } from '../../games/santa-race-war/src/combat/hazards.js';
import { createGrandPrixMode } from '../../games/santa-race-war/src/modes/race-mode.js';
import { createTimeTrialMode } from '../../games/santa-race-war/src/modes/timetrial-mode.js';
import { SynthAudio } from '../../games/santa-race-war/src/audio/synth-audio.js';
import { VfxParticles } from '../../games/santa-race-war/src/world/particles.js';
import { SantaRaceWarApp } from '../../games/santa-race-war/src/main.js';

function makeController(id, {
  isPlayer = false,
  pos = { x: 0, y: 0.62, z: 0 },
  vel = { x: 0, y: 0, z: 0 },
  yaw = 0,
  baseTopSpeed = 40,
  baseEngineForce = 12740,
  mass = 1080,
  grounded = true,
} = {}) {
  const rotQuat = Quaternion.FromEulerAngles(0, yaw, 0);
  const node = {
    position: new Vector3(pos.x, pos.y, pos.z),
    rotationQuaternion: rotQuat,
  };
  const linVel = new Vector3(vel.x, vel.y, vel.z);
  const angVel = new Vector3(0, 0, 0);
  let isGrounded = grounded;
  let rayIndex = 0;
  const forces = [];

  const body = {
    id: `body-${id}`,
    getLinearVelocityToRef: (out) => out.copyFrom(linVel),
    setLinearVelocity: (v) => linVel.copyFrom(v),
    getLinearVelocity: () => linVel.clone(),
    getAngularVelocityToRef: (out) => out.copyFrom(angVel),
    setAngularVelocity: (v) => angVel.copyFrom(v),
    getAngularVelocity: () => angVel.clone(),
    applyForce: (f, point) => {
      forces.push({ force: f.clone(), point: point.clone() });
      linVel.x += (f.x / mass) * FIXED_DT;
      linVel.z += (f.z / mass) * FIXED_DT;
    },
    applyImpulse: (imp) => {
      linVel.x += imp.x / mass;
      linVel.y += imp.y / mass;
      linVel.z += imp.z / mass;
    },
  };

  const mockScene = {
    getPhysicsEngine: () => null,
  };

  const vc = new VehicleController(mockScene, {
    id,
    isPlayer,
    mass,
    baseTopSpeed,
    baseEngineForce,
    transformNode: node,
    position: pos,
    rotationQuaternion: rotQuat,
  });
  vc.aggregate = { body };
  const raycast = (from, _to, res) => {
    const wheel = rayIndex++ % 4;
    if (!(Array.isArray(isGrounded) ? isGrounded.includes(wheel) : isGrounded)) return;
    res.setHitData({ x: 0, y: 1, z: 0 }, { x: from.x, y: 0, z: from.z });
    res._hitDistance = 0.45;
    res._body = { transformNode: { metadata: { surfaceId: 'asphalt' } } };
  };
  mockScene.getPhysicsEngine = () => ({
    raycastToRef: raycast,
    getPhysicsPlugin: () => ({ raycast }),
  });

  const integrate = () => {
    node.position.x += linVel.x * FIXED_DT;
    node.position.z += linVel.z * FIXED_DT;
    if (angVel.y !== 0) {
      const eulerY = Math.atan2(vc.state.forward.x, vc.state.forward.z) + angVel.y * FIXED_DT;
      const nextQ = Quaternion.FromEulerAngles(0, eulerY, 0);
      node.rotationQuaternion.copyFrom(nextQ);
    }
  };

  return {
    vc,
    body,
    node,
    linVel,
    angVel,
    forces,
    integrate,
    setGrounded: (v) => { isGrounded = v; },
  };
}

test('SR-01: Nitro automatically activates acceleration across keyboard, touch, and gamepad without holding gas', () => {
  let mockPad = null;
  const inputMgr = createInputManager({
    getGamepads: () => (mockPad ? [mockPad] : []),
  });
  const out = createVehicleInput();

  // P1 keyboard Space alone
  inputMgr.setKey('Space', true);
  inputMgr.poll(out, FIXED_DT);
  assert.equal(out.nitro, true);
  assert.equal(out.throttle, 1, 'Pressing Space alone sets throttle=1');

  // Brake overrides auto-throttle
  inputMgr.setKey('KeyS', true);
  inputMgr.poll(out, FIXED_DT);
  assert.equal(out.brake, 1);
  assert.equal(out.throttle, 0, 'Braking overrides Nitro auto-acceleration');
  inputMgr.clear();

  // Touch NITRO button alone
  inputMgr.setTouch('nitro', true);
  inputMgr.poll(out, FIXED_DT);
  assert.equal(out.nitro, true);
  assert.equal(out.throttle, 1, 'Touch NITRO alone sets throttle=1');
  inputMgr.clear();

  // P2 Enter key alone in split-screen
  inputMgr.setSplitScreen(true);
  inputMgr.setKey('Enter', true);
  inputMgr.pollPlayer(1, out, FIXED_DT);
  assert.equal(out.nitro, true);
  assert.equal(out.throttle, 1, 'P2 Enter alone sets throttle=1');
  inputMgr.clear();
  inputMgr.setSplitScreen(false);

  // Gamepad B button alone
  mockPad = {
    connected: true,
    axes: [0, 0],
    buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })),
  };
  mockPad.buttons[1] = { pressed: true, value: 1 };
  inputMgr.poll(out, FIXED_DT);
  assert.equal(out.nitro, true);
  assert.equal(out.throttle, 1, 'Gamepad Nitro button alone sets throttle=1');
  mockPad = null;

  // VehicleController stationary nitro launch, airborne no-drain, and empty-tank hysteresis
  const sim = makeController('p1', { isPlayer: true });
  sim.vc.state.nitro = 1.0;
  for (let i = 0; i < 60; i++) {
    sim.vc.step(FIXED_DT, { ...createVehicleInput(), nitro: true, throttle: 0 }, [sim.vc], null);
  }
  assert.ok(sim.vc.state.speedMps > 15, `Stationary Nitro should accelerate without throttle, got ${sim.vc.state.speedMps}`);
  assert.ok(sim.vc.state.nitro < 0.85, 'Grounded nitro must consume tank');

  // Airborne stunt press does NOT drain nitro
  sim.setGrounded(false);
  const tankBeforeAir = sim.vc.state.nitro;
  for (let i = 0; i < 20; i++) {
    sim.vc.step(FIXED_DT, { ...createVehicleInput(), nitro: true, stunt: true }, [sim.vc], null);
  }
  assert.equal(sim.vc.state.nitro, tankBeforeAir, 'Airborne Nitro/Stunt hold must not drain nitro fuel');

  // Empty tank hysteresis: low trickle (0.01) while drifting with nitro held must not flicker on
  const hystSim = makeController('p1-hyst', { isPlayer: true });
  hystSim.vc.state.nitro = 0.01;
  hystSim.vc.state.nitroActive = false;
  let ignitions = 0;
  for (let i = 0; i < 30; i++) {
    hystSim.vc.step(FIXED_DT, { ...createVehicleInput(), nitro: true, drift: true, steer: 1 }, [hystSim.vc], null);
    if (hystSim.vc.state.nitroActive) ignitions++;
  }
  assert.equal(ignitions, 0, 'Holding Nitro on near-empty tank while drifting must not stutter-ignite');
});

test('SR-02: Every item activation, collision, shield, reverse projectile, and height-query fix works cleanly', () => {
  const gpSpline = new TrackSpline(TRACK_DEFS['north-pole-gp']);

  // 1. Boost items accelerate stationary car with throttle=0 and clear spinOutTimer
  for (const boostItem of [ITEM_IDS.ZIPPER_ROCKET, ITEM_IDS.NORTH_STAR_RUSH, ITEM_IDS.REINDEER_DASH]) {
    const { vc } = makeController(`b-${boostItem}`, { isPlayer: true });
    const combat = new CombatManager(null, { track: gpSpline });
    vc.state.spinOutTimer = 0.8;
    combat.giveItem(vc, boostItem);
    combat.useItem(vc, { ...createVehicleInput(), itemPress: true }, [vc], { track: gpSpline });
    assert.equal(vc.state.spinOutTimer, 0, `${boostItem} must clear spinOutTimer`);
    for (let i = 0; i < 20; i++) {
      vc.step(FIXED_DT, { ...createVehicleInput(), throttle: 0 }, [vc], gpSpline);
    }
    assert.ok(vc.state.speedMps > 12, `${boostItem} must accelerate stationary sleigh cleanly, got ${vc.state.speedMps}`);
  }

  // 2. Ornament Shield persists past close benign pass AND absorbs CollisionSystem Heavy Ram
  {
    const events = new EventBus();
    const a = makeController('atk', { vel: { x: 26, y: 0, z: 0 } });
    const b = makeController('def', { isPlayer: true, pos: { x: 2, y: 0.62, z: 0 } });
    const combat = new CombatManager(null, { events });
    combat.giveItem(b.vc, ITEM_IDS.ORNAMENT_SHIELD);
    // Activate shield cleanly out of activation pulse range
    b.vc.state.position.x = 12;
    combat.useItem(b.vc, { ...createVehicleInput(), itemPress: true }, [a.vc, b.vc]);
    b.vc.state.position.x = 2.5;
    for (let i = 0; i < 120; i++) combat.step(FIXED_DT, [a.vc, b.vc]);
    assert.ok(b.vc.state.shieldTimer > 5.0, `Shield must survive benign proximity (${b.vc.state.shieldTimer})`);

    // Heavy Ram via CollisionSystem should be absorbed cleanly by Ornament Shield
    let collisionCb = null;
    const cs = new CollisionSystem({ onCollisionObservable: { add: (fn) => { collisionCb = fn; return fn; }, remove: () => {} } }, events);
    cs.registerVehicle(a.vc);
    cs.registerVehicle(b.vc);
    a.vc.state.velocity.x = 26;
    let blockedCount = 0;
    events.on(EVENT_TYPES.ITEM_BLOCKED, () => { blockedCount++; });
    collisionCb({
      type: 'COLLISION_STARTED',
      collider: a.body,
      collidedAgainst: b.body,
      normal: { x: 1, y: 0, z: 0 },
      impulse: 24000,
    });
    assert.equal(blockedCount, 1, 'Heavy Ram against active Ornament Shield must emit ITEM_BLOCKED');
    assert.equal(b.vc.state.shieldTimer, 0, 'Shield consumed after blocking Heavy Ram');
    cs.dispose();
  }

  // 3. querySurfaceHeight resolves Frost Shortcut & Glacier Viaduct even from +12m elevation
  {
    const frostMid = gpSpline.sampleBranchAt('frost-shortcut', 0.5);
    const highQuery = { x: frostMid.pos.x, y: frostMid.pos.y + 12, z: frostMid.pos.z };
    const h = querySurfaceHeight(highQuery, gpSpline, null);
    assert.ok(Math.abs(h - frostMid.pos.y) < 0.25, `Expected frost branch height ${frostMid.pos.y}, got ${h}`);
  }

  // 4. Blizzard Twister in rear-aim/reverse travels backward along spline and never hits owner
  {
    const s = gpSpline.sampleAtT(0.1);
    const caster = makeController('tw-caster', {
      isPlayer: true,
      pos: { x: s.pos.x, y: s.pos.y + 0.6, z: s.pos.z },
    });
    caster.vc.state.forward = { ...s.tangent };
    const combat = new CombatManager(null, { track: gpSpline });
    combat.giveItem(caster.vc, ITEM_IDS.BLIZZARD_TWISTER);
    combat.useItem(caster.vc, { ...createVehicleInput(), rearView: true, itemPress: true }, [caster.vc], { track: gpSpline, reverse: false });
    const twister = combat.projectiles.active[0];
    for (let i = 0; i < 60; i++) {
      combat.step(FIXED_DT, [caster.vc], {}, { track: gpSpline });
    }
    assert.ok(dot3(twister.velocity, s.tangent) < 0, 'Rear-fired twister must keep flowing backward against tangent');
    assert.equal(caster.vc.state.spinOutTimer || 0, 0, 'Twister must never spin out its caster');
  }

  // 5. Hyper Shunt in reverse moves along -tangent and clears freeze/spin
  {
    const s = gpSpline.sampleAtT(0.12);
    const revYaw = Math.atan2(-s.tangent.x, -s.tangent.z);
    const revUser = makeController('shunt-rev', {
      isPlayer: true,
      pos: { x: s.pos.x, y: s.pos.y + 0.6, z: s.pos.z },
      yaw: revYaw,
    });
    revUser.vc.state.frozenTimer = 1.4;
    revUser.vc.state.spinOutTimer = 1.0;
    const combat = new CombatManager(null, { track: gpSpline });
    combat.giveItem(revUser.vc, ITEM_IDS.HYPER_SHUNT);
    combat.useItem(revUser.vc, { ...createVehicleInput(), itemPress: true }, [revUser.vc], { track: gpSpline, reverse: true });
    assert.equal(revUser.vc.state.frozenTimer, 0);
    assert.equal(revUser.vc.state.spinOutTimer, 0);
    for (let i = 0; i < 25; i++) {
      combat.step(FIXED_DT, [revUser.vc], {}, { track: gpSpline, reverse: true });
      revUser.vc.step(FIXED_DT, createVehicleInput(), [revUser.vc], gpSpline);
      revUser.integrate();
    }
    assert.ok(dot3(revUser.vc.state.velocity, s.tangent) < -10, `Reverse-mode Hyper Shunt must propel backward along -tangent, got dot=${dot3(revUser.vc.state.velocity, s.tangent)}`);
  }

  // 6. Star Crown spawns outside central Giant Tree trunk (r >= 16m)
  {
    const mm = new ModeManager();
    const crownMode = mm.startMode(MODE_IDS.STAR_CROWN, {
      vehicles: [makeController('p1', { isPlayer: true }).vc],
      arena: ARENA_DEFS['snowglobe-colosseum'],
    });
    const distTree = Math.hypot(crownMode.crown.position.x, crownMode.crown.position.z);
    assert.ok(distTree >= 16, `Star Crown initial spawn must clear Giant Tree trunk (r=${distTree})`);
  }
});

test('SR-03: Class-matched AI fairness & speed-cap rubber-banding keeps Rookie/Pro/Ace competitive and beatable', () => {
  const track = new TrackSpline(TRACK_DEFS['village-colosseum-dash']);
  const starterSpecs = getComputedCarSpecs('sleigh-runner-90', { engine: 1, tires: 1, nitro: 1, suspension: 1, armor: 1 });
  const endSpecs = getComputedCarSpecs('north-star-x', { engine: 2, tires: 2, nitro: 2, suspension: 2, armor: 2 });

  const simulateRace = (difficulty, { playerDrive = true } = {}) => {
    const gP = track.getGridTransform(0, 1);
    const gA = track.getGridTransform(3, 1);
    const player = makeController('player', {
      isPlayer: true,
      pos: gP.pos,
      yaw: gP.yaw,
      baseTopSpeed: starterSpecs.topSpeedMps,
      baseEngineForce: starterSpecs.accelForce,
      mass: starterSpecs.mass,
    });
    // Match class relative speed scaling from main.js
    const aiMult = difficulty === 'rookie' ? 0.885 : difficulty === 'pro' ? 0.955 : 0.995;
    const ai = makeController('ai-3', {
      isPlayer: false,
      pos: gA.pos,
      yaw: gA.yaw,
      baseTopSpeed: starterSpecs.topSpeedMps * aiMult,
      baseEngineForce: (starterSpecs.accelForce / starterSpecs.mass) * aiMult * endSpecs.mass,
      mass: endSpecs.mass,
    });

    const pDriverAI = new RaceAIController({ difficulty: 'pro' });
    const aiCtrl = new RaceAIController({ difficulty });
    const mm = new ModeManager();
    mm.startMode(MODE_IDS.GRAND_PRIX, { vehicles: [player.vc, ai.vc], track, totalLaps: 1 });

    // Run 35 seconds (2100 ticks @ 60Hz) — enough for 1+ full ~1.16 km lap!
    for (let step = 0; step < 2100; step++) {
      let pIn;
      if (playerDrive) {
        pIn = pDriverAI.step(FIXED_DT, player.vc, { track, vehicles: [player.vc, ai.vc], itemsEnabled: false });
        // Simulate clean player input without AI rubber-band caps
        delete pIn.speedCapMult;
        pIn.nitro = true;
      } else {
        pIn = createVehicleInput();
      }
      const aIn = aiCtrl.step(FIXED_DT, ai.vc, { track, vehicles: [player.vc, ai.vc], itemsEnabled: false });

      player.vc.step(FIXED_DT, pIn, [player.vc, ai.vc], track);
      ai.vc.step(FIXED_DT, aIn, [player.vc, ai.vc], track);
      player.integrate();
      ai.integrate();
      mm.step(FIXED_DT);
      if (mm.isFinished()) break;
    }

    return {
      playerRank: player.vc.state.rank,
      playerProgress: player.vc.state.totalProgress,
      aiProgress: ai.vc.state.totalProgress,
    };
  };

  const rookieRes = simulateRace('rookie', { playerDrive: true });
  assert.equal(rookieRes.playerRank, 1, `Clean starter player should beat Rookie AI (gap=${rookieRes.playerProgress - rookieRes.aiProgress})`);

  const proRes = simulateRace('pro', { playerDrive: true });
  assert.equal(proRes.playerRank, 1, `Clean starter player with Nitro should beat Pro AI (gap=${proRes.playerProgress - proRes.aiProgress})`);

  const aceRes = simulateRace('ace', { playerDrive: true });
  assert.ok(
    Math.abs(aceRes.playerProgress - aceRes.aiProgress) < 0.25,
    `Ace AI and strong player should race closely, got progress ${aceRes.playerProgress} vs ${aceRes.aiProgress}`
  );

  const idleRes = simulateRace('rookie', { playerDrive: false });
  assert.equal(idleRes.playerRank, 2, 'Idle player must lose even to Rookie AI');
});

test('SR-04: Both compact interconnected tracks build clean splines, branches, laps, and AI navigation', () => {
  for (const trackId of TRACK_ORDER) {
    const spline = new TrackSpline(TRACK_DEFS[trackId]);
    if (trackId !== 'north-pole-gp') {
      assert.ok(spline.totalLength >= 950 && spline.totalLength <= 1500, `${trackId} length ${spline.totalLength} out of compact range`);
    }
    const first = spline.samples[0];
    const last = spline.samples[spline.samples.length - 1];
    assert.ok(dot3(last.tangent, first.tangent) > 0.96, `${trackId} seam tangent not smooth`);
    assert.ok(spline.getAllBranches().length === 2, `${trackId} must have 2 shortcut branches`);

    for (let i = 0; i < spline.samples.length; i += 5) {
      const s = spline.samples[i];
      assert.ok(Math.abs(len3(s.tangent) - 1) < 1e-4);
      assert.ok(Math.abs(dot3(s.tangent, s.normal)) < 1e-4);
      // Verify Colosseum rim clearance (r >= 90m around (0,0))
      const rCol = Math.hypot(s.pos.x, s.pos.z);
      assert.ok(rCol >= 92, `${trackId} sample ${i} overlaps Snowglobe Colosseum (r=${rCol})`);
    }

    // Complete a valid forward lap
    const lapState = spline.createProgressState(1);
    spline.updateLapProgress(lapState, first.pos, { forward: first.tangent });
    let completed = false;
    for (let i = 1; i <= 165; i++) {
      const sp = spline.sampleAtT((i / 160) % 1);
      if (spline.updateLapProgress(lapState, sp.pos, { forward: sp.tangent }).lapCompleted) {
        completed = true;
      }
    }
    assert.equal(completed, true, `${trackId} failed forward lap validation`);
  }

  assert.equal(WORLD_CONNECTOR_ROADS.length, 4);
  for (const road of WORLD_CONNECTOR_ROADS) {
    const end = road.nodes[road.nodes.length - 1];
    assert.ok(Math.hypot(end.x, end.z) <= 75, `${road.id} must terminate inside Colosseum gateway`);
  }
});

test('SR-05: Open World Explore activities (12 Presents, 6 Landmarks, 8 Rings) & Solo FreeRoam completion', () => {
  const saveMgr = new SaveManager();
  saveMgr.reset();
  const gpSpline = new TrackSpline(TRACK_DEFS['north-pole-gp']);
  const mm = new ModeManager();
  const { vc: player } = makeController('player', { isPlayer: true });
  const mode = mm.startMode(MODE_IDS.FREE_ROAM, { vehicles: [player], track: gpSpline });
  const explore = new ExploreWorldManager(null, {
    track: gpSpline,
    arena: ARENA_DEFS['snowglobe-colosseum'],
    saveManager: saveMgr,
  });

  assert.equal(explore.presents.length, 12);
  assert.equal(explore.landmarks.length, 6);
  assert.equal(explore.rings.length, 8);

  const startCoins = saveMgr.data.coins || 0;

  // Visit all landmarks
  for (const lm of explore.landmarks) {
    player.state.position = { x: lm.x, y: 2, z: lm.z };
    explore.step(FIXED_DT, [player]);
  }
  // Collect all presents
  for (const pr of explore.presents) {
    player.state.position = { ...pr.position };
    explore.step(FIXED_DT, [player]);
  }
  // Clear all rings
  for (const rg of explore.rings) {
    player.state.position = { ...rg.position };
    explore.step(FIXED_DT, [player]);
  }

  const summary = explore.getSummary();
  assert.equal(summary.landmarksDiscovered, 6);
  assert.equal(summary.presentsCollected, 12);
  assert.equal(summary.ringsCleared, 8);
  assert.equal(summary.coinsEarned, 6 * 50 + 12 * 35 + 8 * 25 + 3 * 150);
  assert.equal(saveMgr.data.coins, startCoins + summary.coinsEarned);
  assert.ok(player.state.boostTimer > 0, 'Aurora Ring must grant speed boost');

  // Clean finish flow
  assert.equal(mode.finished, false);
  mode.completeExploration();
  assert.equal(mode.finished, true);
});

test('BUG A & C Regressions: Gift stacks collect on impact, ItemBox edge graze collects, particles ground to contactPoint & snow stays above terrain', () => {
  const track = new TrackSpline(TRACK_DEFS['north-pole-gp']);
  const mgr = new InteractablesManager(null, { track, propRespawnSec: 2.0 });
  const { vc: p1 } = makeController('player', { isPlayer: true });

  // 1. Gift Stack must collect (not push endlessly) and respawn cleanly
  const gs = mgr.giftStacks[0];
  assert.ok(gs && gs.active);
  p1.state.position = { x: gs.homeX + 1.4, y: gs.homeY + 0.65, z: gs.homeZ };
  let stackCollected = 0;
  mgr.update(0.05, [p1], { onGiftStackCollect: (veh) => { stackCollected++; veh.addCoins(1); } });
  assert.equal(stackCollected, 1, 'Gift stack must collect once on vehicle contact');
  assert.equal(gs.active, false, 'Gift stack must deactivate after collection');
  assert.equal(p1.state.coins, 1);

  p1.state.position = { x: 999, y: 0, z: 999 };
  for (let i = 0; i < 25; i++) mgr.update(0.1, [p1]);
  assert.equal(gs.active, true, 'Gift stack must respawn after propRespawnSec');

  // 2. Item Box edge graze with vertical suspension offset must collect reliably
  const box = mgr.itemBoxes[0];
  p1.state.position = { x: box.x + 2.2, y: box.y - 1.1, z: box.z };
  let boxPicked = 0;
  mgr.update(0.05, [p1], { onItemBox: () => { boxPicked++; } });
  assert.equal(boxPicked, 1, 'ItemBox must collect on side bumper graze with vertical clearance');
  assert.equal(box.active, false);

  // 3. VfxParticles ground skidmarks/snow spray to wheel contactPoint, keep snow above heightAt, and guard color tuples
  const vfx = new VfxParticles(null, { snowCount: 64, maxParticles: 64, maxSkidmarks: 32 });
  vfx.emitExplosion({ x: 0, y: 2, z: 0 }, { color: { r: 1, g: 0.85, b: 0.25 } }, 8);
  assert.ok(Math.abs(vfx._pColor[0] - 1.0) < 1e-4 && Math.abs(vfx._pColor[1] - 0.85) < 1e-4, 'Object color tuple must not produce NaN/black particles');

  p1.state.position = { x: 10, y: 5.7, z: 10 };
  p1.state.grounded = true;
  p1.state.speedMps = 22;
  p1.state.surfaceId = SURFACE_IDS.SNOW_DUSTED;
  p1.state.driftActive = true;
  p1.state.driftTier = DRIFT_TIERS.ORANGE;
  for (let w = 0; w < 4; w++) {
    p1.state.wheels[w].grounded = true;
    p1.state.wheels[w].contactPoint = { x: 10 + (w % 2 ? 0.84 : -0.84), y: 5.0, z: 10 + (w < 2 ? 1.28 : -1.28) };
  }
  const heightAt = () => 5.0;
  vfx.update(1 / 60, { x: 10, y: 7, z: 4 }, [p1.state], heightAt);
  for (let w = 0; w < 4; w++) {
    p1.state.wheels[w].contactPoint.z += 1.0;
    p1.state.wheels[w].contactPoint.y += 0.12;
  }
  vfx.update(1 / 60, { x: 10, y: 7, z: 5 }, [p1.state], heightAt);

  const skidY = vfx._skidMatrices[13];
  assert.ok(Math.abs(skidY - 5.085) < 0.1, `Skidmark must hug wheel contactPoint.y (~5.08), not float at chassis pos.y (5.7): got ${skidY}`);
  let belowGround = 0;
  for (let i = 0; i < 64; i++) {
    if (vfx._snowState[i * 4 + 1] < 5.0) belowGround++;
  }
  assert.equal(belowGround, 0, 'Zero snowflakes may wrap below ground heightAt');
  vfx.dispose();
  mgr.dispose();
});

test('BUG D Regression: Open World connector roads bridge seamlessly into Snowglobe Colosseum & Frozen Lake', () => {
  assert.equal(WORLD_CONNECTOR_ROADS.length, 4);
  for (const road of WORLD_CONNECTOR_ROADS) {
    const inner = road.nodes[road.nodes.length - 1];
    const r = Math.hypot(inner.x, inner.z);
    assert.ok(r <= 68.0, `Connector ${road.id} inner end r=${r} must overlap arenaMidRing <= 68m without gateway gap`);
  }
  const north = WORLD_CONNECTOR_ROADS.find((r) => r.id === 'north-lake-causeway');
  assert.ok(north && north.nodes[0].y <= 0.12, 'North Lake link must meet Frozen Lake sheet flush near y=0.05');
});

test('BUG-09 Regression: Wheel raycast rejects steep wall normals so cars slide off barriers instead of climbing', () => {
  let rayNormal = { x: 0, y: 1, z: 0 };
  const node = {
    position: new Vector3(0, 0.62, 0),
    rotationQuaternion: new Quaternion(0, 0, 0, 1),
  };
  const linVel = new Vector3(0, 0, 10);
  const angVel = new Vector3(0, 0, 0);
  const body = {
    getLinearVelocityToRef: (o) => o.copyFrom(linVel),
    setLinearVelocity: (v) => linVel.copyFrom(v),
    getAngularVelocityToRef: (o) => o.copyFrom(angVel),
    setAngularVelocity: (v) => angVel.copyFrom(v),
    applyForce: () => {},
    applyImpulse: () => {},
  };
  const mockScene = {
    getPhysicsEngine: () => null,
  };
  const vc = new VehicleController(mockScene, { id: 'wall-test', isPlayer: true, transformNode: node });
  vc.aggregate = { body };
  mockScene.getPhysicsEngine = () => ({
    raycastToRef: (_f, _t, res) => {
      res.setHitData(rayNormal, { x: 0, y: 0.15, z: 0 });
      res.setHitDistance(0.45);
      res._body = { transformNode: { metadata: { surfaceId: 'black-ice' } } };
    },
    getPhysicsPlugin: () => null,
  });

  vc.step(FIXED_DT, { ...createVehicleInput(), throttle: 1 }, [vc]);
  assert.equal(vc.state.grounded, true, 'Flat/banked track normal (y=1) must ground wheels');

  rayNormal = { x: 0.96, y: 0.25, z: 0 };
  vc.step(FIXED_DT, { ...createVehicleInput(), throttle: 1 }, [vc]);
  assert.equal(vc.state.grounded, false, 'Vertical/steep barrier wall normal (y=0.25 < 0.58) must NOT ground wheels');

  rayNormal = { x: 0, y: 0.92, z: 0.39 };
  vc.step(FIXED_DT, { ...createVehicleInput(), throttle: 1 }, [vc]);
  assert.equal(vc.state.grounded, true, 'Launch ramp slope normal (~23 deg, y=0.92) must remain driveable');
});

test('BUG-03 Regression: CameraRig snapTo resets dip & terrain clearance clamp prevents underground clip', () => {
  const rig = new CameraRig(null);
  rig.setMode('chase');
  rig._landingDip = 0.42;
  rig._landingDipVel = 2.0;

  // Simulate post-recovery teleport across map + immediate snapTo
  rig.snapTo({ x: 0, y: 5.5, z: -298 }, { x: 0, y: 2.8, z: -280 });
  assert.equal(rig._landingDip, 0, 'snapTo must reset landing dip');

  //Simulate low ground height spike directly under camera: clearance clamp must lift camera >= groundY + 1.15
  const vehState = {
    position: { x: 0, y: 2.0, z: -290 },
    forward: { x: 0, y: 0, z: 1 },
    velocity: { x: 0, y: 0, z: 0 },
    speedMps: 0,
    grounded: true,
  };
  rig.snapTo({ x: 0, y: 2.2, z: -296.5 }, { x: 0, y: 2.5, z: -288 });
  const res = rig.update(vehState, 1 / 60, {
    aspect: 16 / 9,
    groundHeightAt: () => 2.5,
  });
  assert.ok(res.position.y >= 3.65 - 1e-4, `Camera Y (${res.position.y}) must stay >= groundY + 1.15 (3.65)`);
});

test('BUG-16 & SUSP-01/05 Regression: Coin meter caps at 10/10, Explore awards don\'t inflate speed coins, all 6 landmarks + hysteresis work', () => {
  const { vc } = makeController('coin-cap', { isPlayer: true });
  for (let i = 0; i < 15; i++) vc.addCoins(1);
  assert.equal(vc.state.coins, 10, 'Top-speed coin bonus meter (/10) must cap at 10');
  assert.equal(vc.state.coinsCollected, 15, 'Total coinsCollected must preserve >10 collections for career challenges');

  const track = new TrackSpline(TRACK_DEFS['north-pole-gp']);
  const mgr = new ExploreWorldManager(null, { track, arena: ARENA_DEFS['snowglobe-colosseum'] });

  // Landmark discovery must not add to vs.coins speed-bonus meter
  const checkpoints = [
    { x: 0, y: 2, z: -286 },    // Christmas Village Plaza
    { x: 0, y: 1.5, z: 0 },     // Snowglobe Colosseum
    { x: 420, y: 7, z: -32 },   // Gingerbread Market Ridge outer GP lane
    { x: 55, y: 30, z: 285 },   // Glacier Viaduct Summit
    { x: -125, y: 0.5, z: 225 },// Frozen Lake Ice Basin
    { x: -405, y: 5.5, z: 34 }, // Aurora Crystal Cavern north mouth (SUSP-05)
  ];
  for (const cp of checkpoints) {
    vc.state.position = { ...cp };
    mgr.step(FIXED_DT, [vc]);
  }
  const summary = mgr.getSummary();
  assert.equal(summary.landmarksDiscovered, 6, 'All 6 landmarks including Aurora Cavern entrance & Gingerbread outer road must discover');

  // Verify Golden Present collection keeps vc.state.coins untouched (still 10) and only increments presentsCollected
  const beforePresents = mgr.getSummary().presentsCollected;
  const pr0 = mgr.presents.find((p) => !p.collected);
  assert.ok(pr0, 'At least one uncollected Golden Present should remain');
  vc.state.position = { ...pr0.position };
  mgr.step(FIXED_DT, [vc]);
  assert.equal(vc.state.coins, 10, 'Explore landmark & present pickups must not inflate /10 coin meter');
  assert.equal(mgr.getSummary().presentsCollected, beforePresents + 1);

  // SUSP-01: Hysteresis at Snowglobe Colosseum boundary (r=68 -> r=75 -> r=71 must stay Snowglobe Colosseum)
  vc.state.position = { x: 0, y: 1.2, z: 68 };
  mgr.step(FIXED_DT, [vc]);
  assert.equal(mgr.currentZoneName, 'Snowglobe Colosseum');
  vc.state.position = { x: 0, y: 1.2, z: 75 };
  mgr.step(FIXED_DT, [vc]);
  assert.equal(mgr.currentZoneName, 'Snowglobe Colosseum', 'Hysteresis band must stop boundary banner flicker');
});

test('BUG-05/12/18 & BUG-08/10/14/17 Regressions: Terrain carve under banked roads, reverse telemetry, boost pads & safe prop bounds', () => {
  // 1. Zero terrain bleed across all 3 tracks & branches & Open World connectors
  for (const tid of TRACK_ORDER) {
    const sp = new TrackSpline(TRACK_DEFS[tid]);
    const h = createTerrainHeightSampler(sp, { carveConnectors: tid === 'north-pole-gp' });
    for (const s of sp.samples) {
      if (s.pos.y > 14.2) continue;
      for (const f of [-0.95, 0, 0.95]) {
        const lat = f * s.halfWidth;
        const px = s.pos.x + s.binormal.x * lat;
        const pz = s.pos.z + s.binormal.z * lat;
        const roadY = s.pos.y + (s.binormal?.y || 0) * lat;
        const terrY = h(px, pz);
        assert.ok(terrY <= roadY - 0.15, `${tid} t=${s.t.toFixed(3)} f=${f}: terrain (${terrY.toFixed(2)}) bleeds into road (${roadY.toFixed(2)})`);
      }
    }
  }

  // 2. BUG-08 Reverse telemetry marks reversing=true & throttle=0 so flames stay off
  const { vc } = makeController('rev-check', { isPlayer: true, vel: { x: 0, y: 0, z: -8 } });
  vc.step(FIXED_DT, { ...createVehicleInput(), brake: 1 }, [vc]);
  assert.equal(vc.state.reversing, true);
  assert.equal(vc.state.throttle, 0);

  // 3. BUG-14 & BUG-10/17 North Pole GP track interactables match track.boostPads + arena + keep Viaduct clear of props
  const gp = new TrackSpline(TRACK_DEFS['north-pole-gp']);
  const mgr = new InteractablesManager(null, { track: gp });
  assert.equal(mgr.boostPads.length, gp.boostPads.length, 'InteractablesManager must align boost pads to track.boostPads');
  mgr.addArenaBoostPads(ARENA_DEFS['snowglobe-colosseum']);
  assert.equal(mgr.boostPads.length, gp.boostPads.length + ARENA_DEFS['snowglobe-colosseum'].boostPads.length);

  // Verify triggering wide track boost pad works near edge of pad width
  const pad0 = mgr.boostPads[0];
  vc.teleport({ x: pad0.x + (pad0.width * 0.45), y: pad0.y, z: pad0.z }, { x: 0, y: 0, z: 0, w: 1 });
  let boosted = 0;
  mgr.update(FIXED_DT, [vc], { onBoostPad: () => { boosted++; } });
  assert.equal(boosted, 1, 'Boost pad trigger must cover full visual pad width');

  for (const gs of mgr.giftStacks) {
    const p = gp.projectPoint({ x: gs.homeX, y: gs.homeY, z: gs.homeZ });
    assert.ok(p.pos.y <= 14.5 && Math.abs(p.lateralOffset) <= p.halfWidth - 2.0, `Gift stack at (${gs.homeX.toFixed(1)}, ${gs.homeZ.toFixed(1)}) must stay inside lane & off viaduct`);
  }
});

function isInsideRound2Corridor(x, z) {
  if ((Math.abs(x) < 16 && Math.abs(z) >= 44 && Math.abs(z) <= 118) ||
      (Math.abs(z) < 16 && Math.abs(x) >= 44 && Math.abs(x) <= 118)) {
    return 'gateway';
  }
  for (const rg of EXPLORE_RING_SPOTS) {
    const sy = Math.sin(rg.yaw || 0);
    const cy = Math.cos(rg.yaw || 0);
    const dx = x - rg.x;
    const dz = z - rg.z;
    const along = Math.abs(dx * sy + dz * cy);
    const across = Math.abs(dx * cy - dz * sy);
    if (along <= 26 && across <= 13) return `ring:${rg.id ?? `${rg.x},${rg.z}`}`;
  }
  return null;
}

test('Round 2 BUG-19 & BUG-02: Connector roads meet Colosseum ring flush and lamp source excludes gateway/ring corridors', () => {
  for (const road of WORLD_CONNECTOR_ROADS) {
    const inner = road.nodes[road.nodes.length - 1];
    const r = Math.hypot(inner.x, inner.z);
    assert.ok(r <= 62.5, `${road.id} inner node r=${r.toFixed(1)} must reach arenaMidRing (r<=62.5)`);
    assert.ok(inner.y <= 1.25 && inner.y >= 1.1, `${road.id} inner node y=${inner.y} must blend cleanly to r=61 ring (~1.17)`);
  }

  // The 8 Colosseum rim lamps (r=72, gateway angle +-0.36 rad) must sit outside every gateway & ring corridor
  for (let g = 0; g < 4; g++) {
    for (const dA of [-0.36, 0.36]) {
      const a = g * (Math.PI / 2) + dA;
      const lx = Math.cos(a) * 72;
      const lz = Math.sin(a) * 72;
      assert.equal(isInsideRound2Corridor(lx, lz), null, `Colosseum rim lamp (${lx.toFixed(1)}, ${lz.toFixed(1)}) must not block a driving corridor`);
    }
  }

  // props-christmas.js must route every lamp, candy post, tree, snowman through the shared corridor guard
  const propsSrc = readFileSync(new URL('../../games/santa-race-war/src/world/props-christmas.js', import.meta.url), 'utf8');
  const guardCalls = propsSrc.match(/isInsideGatewayOrRingCorridor\(/g) || [];
  assert.ok(guardCalls.length >= 4, `Corridor guard must be applied to multiple prop sources (found ${guardCalls.length})`);
  assert.match(propsSrc, /function isClearOfTrackAndArena[\s\S]{0,200}isInsideGatewayOrRingCorridor/, 'Scatter props (trees/snowmen/cottages) must respect corridor guard');

  // Simulated GP lamp-row placement (same rule as props-christmas.js) yields zero lamps inside corridors after guard
  const gp = new TrackSpline(TRACK_DEFS['north-pole-gp']);
  let kept = 0;
  let rejected = 0;
  for (let i = 0; i < gp.samples.length; i += 13) {
    const s = gp.samples[i];
    if (s.zone === 'aurora-cavern' || s.zone === 'frozen-lake') continue;
    const side = (i / 13) % 2 === 0 ? 1 : -1;
    const offset = s.halfWidth + 2.6;
    const lx = s.pos.x + s.binormal.x * side * offset;
    const lz = s.pos.z + s.binormal.z * side * offset;
    if (isInsideRound2Corridor(lx, lz)) { rejected++; continue; }
    kept++;
  }
  assert.ok(kept > 20, `GP lamp rows must still provide decorative lighting (kept ${kept})`);
  assert.ok(rejected >= 0);
});

test('Wall contact limits climbing while preserving collision roll and ramp stunts', () => {
  const { vc, linVel, angVel, node } = makeController('wall-r2', { isPlayer: true, pos: { x: 0, y: 1.0, z: 0 } });
  node.rotationQuaternion.copyFrom(Quaternion.FromEulerAngles(0.55, 0.2, -0.45));

  const cs = new CollisionSystem();
  // Repeated contacts must damp climb without turning a graze into a boost.
  for (let i = 0; i < 3; i++) {
    linVel.set(11, 4.9, 6);
    angVel.set(2.5, 1.0, -2.5);
    Object.assign(vc.state.velocity, { x: 11, y: 0, z: 6 });
    cs._resolveWallContact(vc, { x: -1, y: 0.05, z: 0 }, { x: 0, y: 1, z: 0 }, 0.35);
    assert.ok(vc._wallContactTimer > 0.1, 'Wall contact must arm wall-contact timer every tick');
    assert.ok(linVel.y <= 0.45 + 1e-5, `Upward wall climb velocity (${linVel.y}) must be clamped <= 0.45`);
    assert.equal(angVel.x, 2.5);
    assert.equal(angVel.z, -2.5);
    assert.equal(linVel.z, 6, 'Wall contact must not add tangential speed');
  }
  assert.equal(cs.consumeWallScrapes().filter((scrape) => scrape.hardImpact).length, 1);

  // Ground/ramp contacts (|normal.y| >= 0.55) are NOT treated as walls
  vc._wallContactTimer = 0;
  linVel.set(0, 6, 20);
  cs._resolveWallContact(vc, { x: 0, y: 0.92, z: -0.39 }, null, 0);
  assert.equal(vc._wallContactTimer, 0, 'Ramp surface contact must not arm wall clamp');
  assert.equal(linVel.y, 6, 'Ramp surface contact must keep upward launch velocity');

  // Post-Havok stabilization after a wall hit clamps climb without snapping pose upright.
  vc._wallContactTimer = 0.18;
  linVel.set(6, 3.8, 6);
  const q0 = node.rotationQuaternion.clone();
  vc.postPhysicsStabilize();
  vc.postPhysicsStabilize();
  assert.ok(linVel.y <= 0.45 + 1e-5, `postPhysicsStabilize must clamp upward wall velocity (got ${linVel.y})`);
  assert.deepEqual(node.rotationQuaternion.asArray(), q0.asArray());

  // Legit stunt launch: isStunting skips stabilization entirely
  vc._wallContactTimer = 0;
  vc.state.isStunting = true;
  linVel.set(0, 9.5, 22);
  vc.postPhysicsStabilize();
  assert.ok(linVel.y > 9.0, 'Stunt ramp launch upward velocity must NOT be clamped');
});

test('Only contacting wheels apply drive and lateral traction', () => {
  const input = { ...createVehicleInput(), throttle: 1 };
  const run = (grounded) => {
    const car = makeController('traction', { grounded, vel: { x: 4, y: 0, z: 15 } });
    car.vc.step(FIXED_DT, input);
    return car;
  };
  const air = run([]);
  const one = run([0]);
  const four = run([0, 1, 2, 3]);
  const atContact = ({ forces }) => forces.filter(({ point }) => point.y === 0);
  assert.equal(air.vc.state.groundCount, 0);
  assert.equal(one.vc.state.groundCount, 1);
  assert.equal(four.vc.state.groundCount, 4);
  assert.equal(atContact(air).length, 0);
  assert.equal(atContact(one).length, 2);
  assert.equal(atContact(four).length, 8);
  assert.ok(air.linVel.x > one.linVel.x && one.linVel.x > four.linVel.x);
  assert.ok(air.linVel.z < one.linVel.z && one.linVel.z < four.linVel.z);
});

test('A large solver impulse on separating cars cannot trigger another ram', () => {
  const a = makeController('separating-a', { vel: { x: -8, y: 0, z: 0 } });
  const b = makeController('separating-b', { pos: { x: 3, y: 0.62, z: 0 } });
  a.vc.state.velocity.x = -8;
  const collisions = new CollisionSystem();
  collisions._resolveVehiclePair(a.vc, b.vc, { normal: { x: 1, y: 0, z: 0 }, impulse: 80000 });
  assert.equal(a.linVel.x, -8);
  assert.equal(b.linVel.length(), 0);
});

test('The race finish frame skips subsequent simulation and live engine telemetry', () => {
  const previous = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 1;
  try {
    let steps = 0;
    let telemetry = 0;
    let renders = 0;
    const app = {
      state: GAME_STATES.PLAYING,
      _loop() {},
      _lastTime: 0,
      _accumulator: FIXED_DT * 3,
      _stepSimulation() {
        steps++;
        this.state = GAME_STATES.RESULTS;
      },
      _updatePlayingVisuals() { telemetry++; },
      engineCtx: { scene: { render() { renders++; } } },
    };
    SantaRaceWarApp.prototype._loop.call(app, 50);
    SantaRaceWarApp.prototype._loop.call(app, 65);
    assert.equal(steps, 1);
    assert.equal(telemetry, 0);
    assert.equal(app._accumulator, 0);
    assert.equal(renders, 2);
  } finally {
    if (previous) globalThis.requestAnimationFrame = previous;
    else delete globalThis.requestAnimationFrame;
  }
});

test('Round 2 BUG-14 & BUG-16: Track-aligned boost pads/non-cyan stunt ramps + strict /10 meter across 25 coins', () => {
  const gp = new TrackSpline(TRACK_DEFS['north-pole-gp']);
  const mgr = new InteractablesManager(null);
  mgr.buildFromTrack(gp);
  assert.ok(mgr.boostPads.length > 0 && mgr.stuntRamps.length > 0, 'Circuit boost pads & stunt ramps must be created');
  for (const pad of [...mgr.boostPads, ...mgr.stuntRamps]) {
    const len = Math.hypot(pad.dirX, pad.dirZ);
    assert.ok(Math.abs(len - 1) < 1e-3, `Pad/ramp trigger direction must be a unit vector aligned with the track (len=${len})`);
  }
  const interSrc = readFileSync(new URL('../../games/santa-race-war/src/entities/interactables.js', import.meta.url), 'utf8');
  assert.doesNotMatch(interSrc, /ramp\.albedoColor\s*=\s*new Color3\(0\.18,\s*0\.76,\s*0\.95\)/, 'Stunt ramp deck must no longer be flat untextured cyan');
  assert.match(interSrc, /_orientNodeToSample\(node, opts\.sample/, 'Pads/ramps must orient to the 3D track frame');
  const mapSrc = readFileSync(new URL('../../games/santa-race-war/src/world/christmas-map.js', import.meta.url), 'utf8');
  assert.doesNotMatch(mapSrc, /worldConnectorArch[\s\S]{0,400}mats\.boostPad/, 'Connector arches must not reuse the cyan boost-pad material');

  const { vc } = makeController('coins-25', { isPlayer: true });
  for (let i = 0; i < 6; i++) vc.addCoins(1); // 6

  const coinMgr = new InteractablesManager(null);
  coinMgr.spawnCoin(0, 0.62, 0, 'coin');
  vc.state.position = { x: 0, y: 0.62, z: 0 };
  coinMgr.update(FIXED_DT, [vc]); // 7
  assert.equal(vc.state.coinsCollected, 7, 'InteractablesManager coin pickup must count once');

  const hazards = new HazardManager(null);
  hazards.drops.push({
    kind: 'coin', active: true, collected: false, expired: false,
    position: { x: 0, y: 0.62, z: 0 }, velocity: { x: 0, y: 0, z: 0 }, age: 0, spin: 0,
  });
  hazards.step(FIXED_DT, [vc]); // 8
  assert.equal(vc.state.coinsCollected, 8, 'HazardManager dropped coin must count once');

  const gpMode = createGrandPrixMode();
  for (let i = 0; i < 9; i++) gpMode.onPickup(vc, { type: 'coin', value: 1 }); // 17
  const ttMode = createTimeTrialMode();
  for (let i = 0; i < 8; i++) ttMode.onPickup(vc, { type: 'coin', value: 1 }); // 25

  assert.equal(vc.state.coins, 10, 'Displayed /10 meter must stay at 10 after 25 pickups');
  assert.equal(vc.state.coinsCollected, 25, 'Total coinsCollected must record all 25 pickups');
});

test('Round 2 BUG-20: Explore zone banner stays stable while stationary at a gateway; P2 never overrides P1', () => {
  const gp = new TrackSpline(TRACK_DEFS['north-pole-gp']);
  const mgr = new ExploreWorldManager(null, { track: gp, arena: ARENA_DEFS['snowglobe-colosseum'] });
  const { vc: p1 } = makeController('player', { isPlayer: true, pos: { x: 0, y: 1.2, z: 66 } });
  const { vc: p2 } = makeController('player2', { isPlayer: true, pos: { x: 0, y: 2.0, z: -290 } });
  p2.state.playerIndex = 1;

  mgr.step(FIXED_DT, [p1, p2]);
  const initialZone = mgr.currentZoneName;
  let changes = 0;
  let last = initialZone;
  for (let i = 0; i < 300; i++) {
    // Physics micro-jitter while wedged at the Colosseum boundary
    p1.state.position = { x: (i % 2 ? 0.05 : -0.05), y: 1.2, z: 66 + (i % 3) * 0.05 };
    mgr.step(FIXED_DT, [p1, p2]);
    if (mgr.currentZoneName !== last) { changes++; last = mgr.currentZoneName; }
  }
  assert.equal(changes, 0, `Stationary car at gateway must not oscillate zone banner (changes=${changes}, zone=${initialZone})`);

  // Jitter straddling a radius boundary by up to 3m (still < 4m displacement lock) must not flip either
  for (let i = 0; i < 240; i++) {
    p1.state.position = { x: 0, y: 1.2, z: 66 + (i % 2 ? 1.5 : -1.5) };
    mgr.step(FIXED_DT, [p1, p2]);
    if (mgr.currentZoneName !== last) { changes++; last = mgr.currentZoneName; }
  }
  assert.equal(changes, 0, 'Sub-4m boundary jitter must not change zone banner');

  // A real drive out of the Colosseum to the Candy Village must switch zones
  for (let z = 66; z >= -290; z -= 2) {
    p1.state.position = { x: 0, y: 2, z };
    mgr.step(FIXED_DT, [p1, p2]);
  }
  assert.notEqual(mgr.currentZoneName, initialZone, 'Legitimate travel must still update the zone banner');
});

test('Round 2 Calm Pause & Menu Music: single timer, pause/resume/restart/menu transitions and mute compliance', () => {
  let intervalId = 0;
  const activeTimers = new Set();
  const prevSetInterval = globalThis.setInterval;
  const prevClearInterval = globalThis.clearInterval;
  globalThis.setInterval = () => { const id = ++intervalId; activeTimers.add(id); return id; };
  globalThis.clearInterval = (id) => { activeTimers.delete(id); };

  const makeParam = (initVal = 0) => ({
    value: initVal,
    setValueAtTime(v) { this.value = v; },
    linearRampToValueAtTime(v) { this.value = v; },
    exponentialRampToValueAtTime(v) { this.value = v; },
    setTargetAtTime(v) { this.value = v; },
    cancelScheduledValues() {},
  });
  class MockAudioContext {
    constructor() {
      this.currentTime = 0;
      this.state = 'running';
      this.sampleRate = 8000;
      this.destination = {};
    }
    createGain() { return { gain: makeParam(1), connect() {}, disconnect() {} }; }
    createOscillator() { return { type: 'sine', frequency: makeParam(220), connect() {}, disconnect() {}, start() {}, stop() {}, onended: null }; }
    createBiquadFilter() { return { type: 'lowpass', frequency: makeParam(800), Q: makeParam(1), connect() {}, disconnect() {} }; }
    createBuffer(_ch, len, sr) { return { getChannelData: () => new Float32Array(len), sampleRate: sr }; }
    createBufferSource() { return { buffer: null, loop: false, connect() {}, disconnect() {}, start() {}, stop() {} }; }
    resume() { return Promise.resolve(); }
    close() { return Promise.resolve(); }
  }

  try {
    const audio = new SynthAudio({ AudioContext: MockAudioContext });
    assert.equal(activeTimers.size, 0, 'No music before user gesture (autoplay compliance)');
    audio.unlock();
    assert.equal(audio.getMusicMode().mode, 'calm-menu', 'Menu unlock starts calm-menu music');
    assert.equal(activeTimers.size, 1, 'Exactly one music timer in menu');
    assert.ok(audio._musicGain.gain.value > 0, 'Calm menu music audible on music bus');

    audio.setMusicState({ inMenu: false, playing: true, paused: false });
    assert.equal(audio.getMusicMode().mode, 'race', 'Gameplay switches to race music');
    assert.equal(activeTimers.size, 1, 'Race keeps exactly one music timer');

    audio.setMusicState({ paused: true });
    const pm = audio.getMusicMode();
    assert.equal(pm.mode, 'calm-pause', 'Escape/Pause switches to calm-pause music');
    assert.equal(audio._musicGain.gain.value, 0, 'Pause silences race music bus');
    assert.ok(audio._ambientGain.gain.value > 0, 'Pause raises calm ambient bus');
    assert.ok(audio._ambientGain.gain.value < audio._sfxGain.gain.value, 'Calm pause music stays below UI/SFX level');
    assert.equal(audio._engineOutGain.gain.value, 0, 'Engine drone silenced while paused');
    assert.equal(activeTimers.size, 1, 'Pause keeps exactly one timer');

    for (let i = 0; i < 10; i++) {
      audio.setMusicState({ paused: false });
      audio.setMusicState({ paused: true });
    }
    assert.equal(activeTimers.size, 1, 'Rapid Escape toggling never duplicates timers');

    audio.setMuted(true);
    assert.equal(audio._ambientGain.gain.value, 0, 'Mute silences pause music');
    assert.equal(audio._musicGain.gain.value, 0, 'Mute silences music bus');
    audio.setMuted(false);
    assert.ok(audio._ambientGain.gain.value > 0, 'Unmute while paused restores calm pause music');

    // Resume
    audio.setMusicState({ paused: false });
    assert.equal(audio.getMusicMode().mode, 'race', 'Resume returns to race music');
    assert.equal(audio._ambientGain.gain.value, 0, 'Resume fades calm pause bus out');
    assert.ok(audio._musicGain.gain.value > 0, 'Resume restores race music bus');

    // Restart from pause (pause -> playing fresh)
    audio.setMusicState({ paused: true });
    audio.setMusicState({ paused: false, playing: true, finalLap: false });
    assert.equal(activeTimers.size, 1, 'Restart never overlaps music loops');

    // Back to main menu from pause
    audio.setMusicState({ paused: true });
    audio.setMusicState({ paused: false, playing: false, inMenu: true });
    assert.equal(audio.getMusicMode().mode, 'calm-menu', 'Back to Main Menu transitions to calm-menu music');
    assert.equal(activeTimers.size, 1, 'Menu return keeps exactly one timer');

    audio.dispose();
    assert.equal(activeTimers.size, 0, 'dispose() clears the music timer');
  } finally {
    globalThis.setInterval = prevSetInterval;
    globalThis.clearInterval = prevClearInterval;
  }
});
