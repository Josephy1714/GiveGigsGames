import test from 'node:test';
import assert from 'node:assert/strict';

import { Vector3, Quaternion } from '../../games/santa-race-war/vendor/babylon.js';
import {
  DRIFT_TIERS,
  FIXED_DT,
  ITEM_IDS,
  MODE_IDS,
  createVehicleInput,
} from '../../games/santa-race-war/src/contracts.js';
import { EVENT_TYPES, EventBus } from '../../games/santa-race-war/src/core/events.js';
import { ARENA_DEFS } from '../../games/santa-race-war/src/data/tracks.js';
import { VehicleController } from '../../games/santa-race-war/src/physics/vehicle.js';
import { CollisionSystem } from '../../games/santa-race-war/src/physics/collisions.js';
import { InteractablesManager, DEFAULT_TRAIN_CYCLE } from '../../games/santa-race-war/src/entities/interactables.js';
import { CombatManager } from '../../games/santa-race-war/src/combat/items.js';
import { HazardManager, querySurfaceHeight, resolveCombatHit } from '../../games/santa-race-war/src/combat/hazards.js';
import { ModeManager } from '../../games/santa-race-war/src/modes/mode-manager.js';
import { VfxParticles } from '../../games/santa-race-war/src/world/particles.js';

function makeControllerWithBody(id, { isPlayer = false, pos = { x: 0, y: 0.62, z: 0 }, vel = { x: 0, y: 0, z: 0 }, yaw = 0 } = {}) {
  const rotQuat = Quaternion.FromEulerAngles(0, yaw, 0);
  const node = {
    position: new Vector3(pos.x, pos.y, pos.z),
    rotationQuaternion: rotQuat,
  };
  const linVel = new Vector3(vel.x, vel.y, vel.z);
  const angVel = new Vector3(0, 0, 0);
  const appliedForces = [];
  const appliedImpulses = [];
  const body = {
    id: `body-${id}`,
    getLinearVelocityToRef: (out) => { out.copyFrom(linVel); },
    setLinearVelocity: (v) => { linVel.copyFrom(v); },
    getLinearVelocity: () => linVel.clone(),
    getAngularVelocityToRef: (out) => { out.copyFrom(angVel); },
    setAngularVelocity: (v) => { angVel.copyFrom(v); },
    getAngularVelocity: () => angVel.clone(),
    applyForce: (f, p) => {
      appliedForces.push({ fx: f.x, fy: f.y, fz: f.z });
      linVel.x += (f.x / 650) * FIXED_DT;
      linVel.z += (f.z / 650) * FIXED_DT;
    },
    applyImpulse: (imp) => {
      appliedImpulses.push({ x: imp.x, y: imp.y, z: imp.z });
      linVel.x += imp.x / 650;
      linVel.y += imp.y / 650;
      linVel.z += imp.z / 650;
    },
  };
  // Grounded mock scene raycast at y=0
  const mockScene = {
    getPhysicsEngine: () => null,
    _raycastHitsFloor: true,
  };
  const vc = new VehicleController(mockScene, {
    id,
    isPlayer,
    transformNode: node,
    position: pos,
    rotationQuaternion: rotQuat,
  });
  vc.aggregate = { body };
  // Provide grounded physics raycast engine stub on scene so VehicleController.step can drive cleanly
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
  vc.state.velocity.x = vel.x;
  vc.state.velocity.y = vel.y;
  vc.state.velocity.z = vel.z;
  return { vc, body, linVel, angVel, appliedForces, appliedImpulses };
}

function wireMainHitRouter(events, modeManager, vehicles) {
  let handling = false;
  return events.on(EVENT_TYPES.VEHICLE_HIT, (p) => {
    if (!p || handling || p.fromMode || p.absorbed) return;
    const atk = vehicles.find((v) => v.id === p.attackerId) || null;
    const vic = vehicles.find((v) => v.id === (p.victimId ?? p.targetId)) || null;
    if (!vic) return;
    handling = true;
    try {
      const srcObj = p.source && typeof p.source === 'object'
        ? { ...p.source, fromEvent: true }
        : {
            type: p.source || p.type || 'combat',
            isHeavyRam: Boolean(p.isHeavyRam),
            relSpeed: p.relSpeed || 0,
            instantKO: Boolean(p.instantKO),
            fromEvent: true,
          };
      modeManager.handleHit(atk, vic, srcObj);
    } finally {
      handling = false;
    }
  });
}

test('Bug Group 1: All 6 interactable types work with real VehicleController without duplicate coin awards', () => {
  const events = new EventBus();
  const { vc, appliedImpulses } = makeControllerWithBody('player', { isPlayer: true, pos: { x: 0, y: 1, z: 0 } });
  const mgr = new InteractablesManager(null, {
    events,
    trainConfig: { ...DEFAULT_TRAIN_CYCLE, startOffsetSec: 17.6 },
  });

  // 1. Item Box via onItemBox callback
  const box = mgr.spawnItemBox(10, 1, 0);
  vc.teleport({ x: 10, y: 1, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
  let boxTriggered = 0;
  mgr.update(FIXED_DT, [vc], {
    onItemBox: () => { boxTriggered++; },
  });
  assert.equal(boxTriggered, 1, 'onItemBox callback should fire for VehicleController');
  assert.equal(box.active, false);

  // 2. Coin awards exactly once through callback (and once standalone without callback)
  const coin1 = mgr.spawnCoin(20, 1, 0, 'coin', 1);
  vc.teleport({ x: 20, y: 1, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
  mgr.update(FIXED_DT, [vc], {
    onCoinPickup: (veh, p) => { veh.addCoins(p?.value || 1); },
  });
  assert.equal(coin1.active, false);
  assert.equal(vc.getState().coins, 1, 'Coin callback must award exactly 1 coin, not 2');
  assert.equal(vc.coins, undefined, 'Must not write stale .coins on VehicleController wrapper');

  const coin2 = mgr.spawnCoin(25, 1, 0, 'coin', 1);
  vc.teleport({ x: 25, y: 1, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
  mgr.update(FIXED_DT, [vc]);
  assert.equal(coin2.active, false);
  assert.equal(vc.getState().coins, 2, 'Standalone Coin fallback must update vc.state.coins cleanly');

  // 3. Present awards Present Rush value via callback
  const pres = mgr.spawnCoin(30, 1, 0, 'present', 5);
  vc.teleport({ x: 30, y: 1, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
  let presentVal = 0;
  mgr.update(FIXED_DT, [vc], {
    onPresentPickup: (_veh, p) => { presentVal += p?.value || 1; },
  });
  assert.equal(pres.active, false);
  assert.equal(presentVal, 5);

  // 4. Boost Pad applies boost + nitro
  mgr.spawnBoostPad(40, 1, 0, 0);
  vc.getState().nitro = 0.5;
  vc.teleport({ x: 40, y: 1, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
  mgr.update(FIXED_DT, [vc], {
    onBoostPad: (veh) => {
      veh.applyBoost(1.0, 1.32);
      veh.getState().nitro = Math.min(1, veh.getState().nitro + 0.16);
    },
  });
  assert.ok(vc.getState().boostTimer >= 1.0);
  assert.ok(vc.getState().nitro > 0.65);

  // 5. Stunt Ramp launches and emits STUNT_LAUNCH (NOT premature STUNT_LAND) when speedMps > 10
  mgr.spawnStuntRamp(50, 1, 0, 0);
  vc.teleport({ x: 50, y: 1, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
  vc.getState().speedMps = 22;
  let stuntLaunches = 0;
  let stuntLands = 0;
  events.on(EVENT_TYPES.STUNT_LAUNCH, () => { stuntLaunches++; });
  events.on(EVENT_TYPES.STUNT_LAND, () => { stuntLands++; });
  mgr.update(FIXED_DT, [vc], {
    onStuntRamp: (veh) => { veh.applyImpulse({ x: 0, y: 1850, z: 0 }); },
  });
  assert.equal(stuntLaunches, 1);
  assert.equal(stuntLands, 0);
  assert.ok(appliedImpulses.some((i) => i.y >= 1850));

  // 6. Holiday Express train crossing triggers hit with VehicleController
  mgr.spawnTrainCrossing({
    pos: { x: 60, y: 1, z: 0 },
    tangent: { x: 0, y: 0, z: 1 },
    binormal: { x: 1, y: 0, z: 0 },
  });
  const trainState = mgr.getTrainState();
  assert.equal(trainState.phase, 'crossing');
  const wx = mgr.train.origin.x + mgr.train.axisX * (trainState.lateralOffset + mgr.train.carOffsets[0]);
  const wy = mgr.train.origin.y + 1.2;
  const wz = mgr.train.origin.z + mgr.train.axisZ * (trainState.lateralOffset + mgr.train.carOffsets[0]);
  vc.teleport({ x: wx, y: wy, z: wz }, { x: 0, y: 0, z: 0, w: 1 });
  let trainHits = 0;
  mgr.update(FIXED_DT, [vc], {
    onTrainHit: () => { trainHits++; },
  });
  assert.equal(trainHits, 1, 'Crossing train car must trigger onTrainHit for VehicleController');
});

test('Bug Group 2: Gentle bump vs Heavy Ram vs Weapon hit routing and Blizzard Derby damage without double-counting', () => {
  // Part A: CollisionSystem + ModeManager across all 4 battle modes
  for (const modeId of [MODE_IDS.ORNAMENT_WAR, MODE_IDS.PRESENT_RUSH, MODE_IDS.STAR_CROWN, MODE_IDS.BLIZZARD_DERBY]) {
    const events = new EventBus();
    const { vc: atk } = makeControllerWithBody('atk', { isPlayer: true, vel: { x: 4, y: 0, z: 0 } });
    const { vc: vic } = makeControllerWithBody('vic', { vel: { x: 0, y: 0, z: 0 } });
    const mm = new ModeManager();
    mm.startMode(modeId, { vehicles: [atk, vic], events, arena: ARENA_DEFS['snowglobe-colosseum'] });
    const unsub = wireMainHitRouter(events, mm, [atk, vic]);

    let collisionCb = null;
    const plugin = { onCollisionObservable: { add: (fn) => { collisionCb = fn; return fn; }, remove: () => {} } };
    const cs = new CollisionSystem(plugin, events);
    const bodyA = atk.aggregate.body;
    const bodyB = vic.aggregate.body;
    cs.registerVehicle(atk);
    cs.registerVehicle(vic);

    if (modeId === MODE_IDS.PRESENT_RUSH) vic.getState().presents = 10;
    if (modeId === MODE_IDS.STAR_CROWN) mm.handlePickup(vic, 'star-crown');

    // Gentle bump (4 m/s < 18 m/s)
    collisionCb({ type: 'COLLISION_STARTED', collider: bodyA, collidedAgainst: bodyB, normal: { x: 1, y: 0, z: 0 }, impulse: 100 });
    assert.equal(atk.getState().hits, 0, `${modeId}: gentle bump must not count as hit`);
    if (modeId === MODE_IDS.ORNAMENT_WAR) assert.equal(vic.getState().ornaments, 3);
    if (modeId === MODE_IDS.PRESENT_RUSH) assert.equal(vic.getState().presents, 10);
    if (modeId === MODE_IDS.STAR_CROWN) assert.equal(vic.getState().hasCrown, true);
    if (modeId === MODE_IDS.BLIZZARD_DERBY) assert.equal(vic.getState().health, 100);

    // Clear pair cooldown & simulate Heavy Ram (25 m/s > 22 m/s)
    cs.step(1.0);
    atk.getState().velocity.x = 25;
    collisionCb({ type: 'COLLISION_STARTED', collider: bodyA, collidedAgainst: bodyB, normal: { x: 1, y: 0, z: 0 }, impulse: 25000 });
    assert.equal(atk.getState().hits, 1, `${modeId}: heavy ram must count once`);
    if (modeId === MODE_IDS.ORNAMENT_WAR) {
      assert.equal(vic.getState().ornaments, 2);
      assert.equal(atk.getState().ornaments, 4, 'Heavy Ram must steal ornament in Ornament War');
    } else if (modeId === MODE_IDS.PRESENT_RUSH) {
      assert.equal(vic.getState().presents, 6);
    } else if (modeId === MODE_IDS.STAR_CROWN) {
      assert.equal(vic.getState().hasCrown, false);
    } else if (modeId === MODE_IDS.BLIZZARD_DERBY) {
      assert.equal(vic.getState().health, 76, 'Heavy Ram deals 24 HP damage in Blizzard Derby');
    }

    cs.dispose();
    unsub();
  }

  // Part B: resolveCombatHit with deferModeRules -> Blizzard Derby weapon damage (16 dmg) & Ornament War single-pop
  {
    const events = new EventBus();
    const { vc: atk } = makeControllerWithBody('atk', { isPlayer: true });
    const { vc: vic } = makeControllerWithBody('vic');
    const mm = new ModeManager();
    mm.startMode(MODE_IDS.BLIZZARD_DERBY, { vehicles: [atk, vic], events, arena: ARENA_DEFS['snowglobe-colosseum'] });
    const combat = new CombatManager(null, { events, modeId: MODE_IDS.BLIZZARD_DERBY, arena: ARENA_DEFS['snowglobe-colosseum'], deferModeRules: true });
    const unsub = wireMainHitRouter(events, mm, [atk, vic]);

    resolveCombatHit(vic, { type: ITEM_IDS.CANDY_CANE_MISSILE, attackerId: 'atk', spinOutDuration: 1.0 }, { events, modeId: MODE_IDS.BLIZZARD_DERBY, hazards: combat.hazards, attackerVehicle: atk, deferModeRules: true });
    assert.equal(vic.getState().health, 84, 'Missile must deal 16 HP damage in Blizzard Derby');
    assert.equal(atk.getState().hits, 1, 'Missile hit must count exactly once');

    // Absorbed hit via Ornament Shield must NOT damage Blizzard Derby HP
    vic.getState().invulnTimer = 0;
    vic.getState().shieldTimer = 4.0;
    resolveCombatHit(vic, { type: ITEM_IDS.CANDY_CANE_MISSILE, attackerId: 'atk', spinOutDuration: 1.0 }, { events, modeId: MODE_IDS.BLIZZARD_DERBY, hazards: combat.hazards, attackerVehicle: atk, deferModeRules: true });
    assert.equal(vic.getState().health, 84, 'Shield-absorbed hit must not deal Blizzard Derby damage');
    unsub();
  }

  {
    const events = new EventBus();
    const { vc: atk } = makeControllerWithBody('atk', { isPlayer: true });
    const { vc: vic } = makeControllerWithBody('vic');
    const mm = new ModeManager();
    mm.startMode(MODE_IDS.ORNAMENT_WAR, { vehicles: [atk, vic], events, arena: ARENA_DEFS['snowglobe-colosseum'] });
    const combat = new CombatManager(null, { events, modeId: MODE_IDS.ORNAMENT_WAR, arena: ARENA_DEFS['snowglobe-colosseum'], deferModeRules: true });
    const unsub = wireMainHitRouter(events, mm, [atk, vic]);

    resolveCombatHit(vic, { type: ITEM_IDS.CANDY_CANE_MISSILE, attackerId: 'atk', spinOutDuration: 1.0 }, { events, modeId: MODE_IDS.ORNAMENT_WAR, hazards: combat.hazards, attackerVehicle: atk, deferModeRules: true });
    assert.equal(vic.getState().ornaments, 2, 'Weapon hit must pop 1 ornament (3 -> 2), not double-pop');
    assert.equal(atk.getState().hits, 1, 'Weapon hit must increment hits exactly once');
    unsub();
  }
});

test('Bug Group 3: VehicleController.step enforces spinOutTimer authority loss and recovers smoothly', () => {
  const { vc, angVel, appliedForces } = makeControllerWithBody('spin', {
    isPlayer: true,
    pos: { x: 0, y: 0.62, z: 0 },
    vel: { x: 0, y: 0, z: 22 },
  });
  angVel.set(0, 7.0, 0);
  vc.state.spinOutTimer = 0.5;
  vc.state.nitro = 1.0;

  // Step while spinning out even though throttle=1, steer=1, nitro=true, drift=true
  const lockedInput = { ...createVehicleInput(), throttle: 1, steer: 1, nitro: true, drift: true };
  vc.step(FIXED_DT, lockedInput, [vc], null);
  assert.equal(vc.state.steerAngle, 0, 'Steering angle must lock to 0 while spinning out');
  assert.equal(vc.state.nitroActive, false, 'Nitro must be disabled while spinning out');
  assert.equal(vc.state.driftActive, false, 'Drift must cancel while spinning out');
  assert.ok(vc.state.spinOutTimer < 0.5, 'spinOutTimer must decrement inside VehicleController.step');
  // Longitudinal force should only reflect rolling drag (negative against forward speed), not engine throttle
  assert.ok(appliedForces.every((f) => f.fz <= 0), 'Throttle drive force must be suppressed during spin-out');

  // Step remaining duration until timer expires (~0.55s = 33 steps)
  for (let i = 0; i < 34; i++) {
    vc.step(FIXED_DT, lockedInput, [vc], null);
  }
  assert.equal(vc.state.spinOutTimer, 0, 'spinOutTimer must expire cleanly');
  assert.ok(vc.state.steerAngle !== 0, 'Steering authority must restore after spinOutTimer expires');
  assert.equal(vc.state.nitroActive, true, 'Nitro authority must restore after spinOutTimer expires');
});

test('Bug Group 4: CollisionSystem wall-scrape .point emits pooled VfxParticles.emitWallSparks', () => {
  const events = new EventBus();
  const vfx = new VfxParticles(null, { snowCount: 32, maxParticles: 64, maxSkidmarks: 16 });
  const initialBufLen = vfx._pMatrices.length;

  let collisionCb = null;
  const plugin = { onCollisionObservable: { add: (fn) => { collisionCb = fn; return fn; }, remove: () => {} } };
  const cs = new CollisionSystem(plugin, events);
  const { vc } = makeControllerWithBody('wallracer', { vel: { x: 25, y: 0, z: 4 } });
  const wallBody = { id: 'wall-guardrail' };
  cs.registerVehicle(vc);

  collisionCb({
    type: 'COLLISION_STARTED',
    collider: vc.aggregate.body,
    collidedAgainst: wallBody,
    normal: { x: -1, y: 0, z: 0 },
    point: { x: 12, y: 0.7, z: 3 },
    impulse: 4500,
  });

  const scrapes = cs.consumeWallScrapes();
  assert.equal(scrapes.length, 1);
  assert.ok(scrapes[0].point && !scrapes[0].pos, 'CollisionSystem wall-scrape uses .point');

  vfx.emitWallSparks(scrapes[0].point, scrapes[0].normal, scrapes[0].intensity, scrapes[0].tangentDir);
  const activeParticles = vfx._pLife.reduce((cnt, life) => cnt + (life > 0 ? 1 : 0), 0);
  assert.ok(activeParticles >= 4, `Expected pooled wall sparks emitted, got ${activeParticles}`);
  assert.equal(vfx._pMatrices.length, initialBufLen, 'Pooled particle buffer size must stay fixed');
  vfx.update(FIXED_DT, { x: 0, y: 3, z: 0 }, [vc.getState()]);
  cs.dispose();
  vfx.dispose();
});

test('Bug Group 5: Snowglobe Colosseum height sampler, octagonal bounds & Sleigh Magnet collectibles integration', () => {
  const arena = ARENA_DEFS['snowglobe-colosseum'];
  assert.equal(arena.radius, 74);
  assert.equal(arena.floorY, 0);
  assert.equal(typeof arena.getGroundHeightAt, 'function');

  // Verify tier floor heights
  assert.equal(querySurfaceHeight({ x: 8, y: 5, z: 0 }, null, arena), 2.5, 'Central turntable = 2.5m');
  assert.equal(querySurfaceHeight({ x: 27, y: 2, z: 0 }, null, arena), 0, 'Lower black ice rink = 0m');
  assert.equal(querySurfaceHeight({ x: 52, y: 3, z: 0 }, null, arena), 1.2, 'Mid snow-cobblestone ring = 1.2m');

  const deck = arena.tiers.cornerGiftDecks[0];
  assert.equal(querySurfaceHeight({ x: deck.x, y: 7.0, z: deck.z }, null, arena), 6.5, 'Above corner gift deck = 6.5m');
  assert.equal(querySurfaceHeight({ x: deck.x, y: 1.5, z: deck.z }, null, arena), 1.2, 'Underneath corner gift deck = 1.2m midRing');

  // Ramp height interpolates smoothly between 1.2 and 6.5
  const ramp = arena.ramps[0];
  const midRamp = {
    x: (ramp.start.x + ramp.end.x) * 0.5,
    y: 4.5,
    z: (ramp.start.z + ramp.end.z) * 0.5,
  };
  const rampY = querySurfaceHeight(midRamp, null, arena);
  assert.ok(rampY > 2.5 && rampY < 5.5, `Expected interpolated ramp height, got ${rampY}`);

  // Snowball stays above midRing & inside Colosseum octagonal perimeter
  const hazards = new HazardManager(null, { arena });
  const sb = hazards.spawnBouncingSnowball({
    position: { x: 67, y: 1.5, z: 0 },
    velocity: { x: 40, y: -5, z: 0 },
  });
  for (let i = 0; i < 20; i++) hazards.step(FIXED_DT, []);
  const sbR = Math.hypot(sb.position.x, sb.position.z);
  assert.ok(sbR <= 69, `Snowball must bounce off octagon cardinal face (~68.4m), got r=${sbR}`);
  assert.ok(sb.position.y >= arena.tiers.midRing.y, 'Snowball must bounce off midRing floor (1.2m)');

  // Sleigh Magnet pulls world coin from InteractablesManager, updates .node / .x / .z, and collects via VehicleController
  const events = new EventBus();
  const { vc } = makeControllerWithBody('mag-racer', { isPlayer: true, pos: { x: 0, y: 1.2, z: 0 } });
  const interactables = new InteractablesManager(null, { events });
  const coin = interactables.spawnCoin(0, 1.2, 16, 'coin', 1);
  const combat = new CombatManager(null, { events, arena, deferModeRules: true });
  vc.getState().magnetTimer = 6.0;

  for (let i = 0; i < 40; i++) {
    combat.step(FIXED_DT, [vc], {}, { collectibles: interactables.coins, arena, deferModeRules: true });
    interactables.update(FIXED_DT, [vc], {
      onCoinPickup: (veh, p) => veh.addCoins(p?.value || 1),
    });
  }
  assert.equal(coin.active, false, 'Sleigh Magnet must pull & collect world coin within 22m');
  assert.equal(vc.getState().coins, 1, 'Collected magnetized coin must award 1 coin cleanly');

  // Verify loose Star Crown is pullable by Sleigh Magnet
  const mm = new ModeManager();
  const starCrown = mm.startMode(MODE_IDS.STAR_CROWN, { vehicles: [vc], events, arena });
  starCrown.crown.holderId = null;
  starCrown.crown.pickupCooldown = 0;
  starCrown.crown.position = { x: 14, y: 2.0, z: 0 };
  vc.teleport({ x: 0, y: 1.2, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
  vc.getState().magnetTimer = 6.0;
  for (let i = 0; i < 45; i++) {
    const collectibles = !starCrown.crown.holderId && starCrown.crown.pickupCooldown <= 0 ? [starCrown.crown] : [];
    combat.step(FIXED_DT, [vc], {}, { collectibles, arena, modeId: MODE_IDS.STAR_CROWN, deferModeRules: true });
    mm.step(FIXED_DT);
  }
  assert.equal(vc.getState().hasCrown, true, 'Sleigh Magnet must pull loose Star Crown into VehicleController');
});
