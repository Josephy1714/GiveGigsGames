import { strict as assert } from 'node:assert';
import {
  GHOSTS_KEY,
  ITEM_IDS,
  MODE_IDS,
  createVehicleState,
} from '../../games/santa-race-war/src/contracts.js';
import { EventBus } from '../../games/santa-race-war/src/core/events.js';
import { SaveManager } from '../../games/santa-race-war/src/core/save.js';
import { ARENA_DEFS, TRACK_DEFS } from '../../games/santa-race-war/src/data/tracks.js';
import { TrackSpline } from '../../games/santa-race-war/src/world/track-spline.js';
import {
  ModeManager,
  REQUIRED_MODE_FIELDS,
  REQUIRED_MODE_METHODS,
} from '../../games/santa-race-war/src/modes/mode-manager.js';
import { GP_POINTS_TABLE } from '../../games/santa-race-war/src/modes/race-mode.js';
import {
  GhostPlayer,
  MEDAL_THRESHOLDS_MS,
  computeTimeTrialMedal,
  dequantizeGhostFrame,
  quantizeGhostFrame,
} from '../../games/santa-race-war/src/modes/timetrial-mode.js';
import {
  BLIZZARD_INITIAL_RADIUS,
  BLIZZARD_MIN_RADIUS,
  STAR_CROWN_SPEED_MULT,
} from '../../games/santa-race-war/src/modes/battle-mode.js';
import { RaceAIController } from '../../games/santa-race-war/src/ai/race-ai.js';
import {
  BATTLE_AI_STATES,
  BattleAIController,
} from '../../games/santa-race-war/src/ai/battle-ai.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`PASS: ${name}`);
}

function approx(actual, expected, eps = 1e-4, msg = '') {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `${msg ? msg + ': ' : ''}expected ${expected} ± ${eps}, got ${actual}`
  );
}

// 1. ModeManager registers all 9 modes and enforces unified interface
test('ModeManager registers all 9 MODE_IDS and enforces unified mode interface', () => {
  const manager = new ModeManager();
  const expectedIds = Object.values(MODE_IDS);
  assert.equal(expectedIds.length, 9);
  assert.equal(manager.getRegisteredIds().length, 9);

  for (const id of expectedIds) {
    assert.equal(manager.hasMode(id), true, `Missing mode ${id}`);
    const mode = manager.getMode(id);
    for (const f of REQUIRED_MODE_FIELDS) {
      assert.equal(typeof mode[f], 'string', `${id}.${f} must be string`);
      assert.ok(mode[f].length > 0, `${id}.${f} must be non-empty`);
    }
    for (const m of REQUIRED_MODE_METHODS) {
      assert.equal(typeof mode[m], 'function', `${id}.${m} must be function`);
    }
  }

  assert.throws(() => manager.registerMode({ id: 'broken' }), /missing required/i);
  assert.throws(() => manager.startMode('nonexistent'), /Unknown modeId/i);
});

// 2. Grand Prix lap & rank progression
test('Grand Prix ranks racers by totalProgress, tracks laps, and awards GP points', () => {
  const manager = new ModeManager();
  const cars = Array.from({ length: 8 }, (_, i) =>
    createVehicleState(`racer-${i}`, i === 0)
  );
  manager.startMode(MODE_IDS.GRAND_PRIX, {
    vehicles: cars,
    totalLaps: 3,
    difficulty: 'pro',
    events: new EventBus(),
  });

  // Advance progress on Lap 1
  cars[0].lap = 1; cars[0].splineS = 0.4;
  cars[1].lap = 1; cars[1].splineS = 0.75;
  cars[2].lap = 1; cars[2].splineS = 0.55;
  manager.step(1.0);

  assert.equal(cars[1].rank, 1);
  assert.equal(cars[2].rank, 2);
  assert.equal(cars[0].rank, 3);

  // Racer 0 completes 3 laps first
  manager.handleLap(cars[0]); // -> lap 2
  assert.equal(cars[0].lap, 2);
  assert.equal(cars[0].finished, false);
  manager.handleLap(cars[0]); // -> lap 3
  manager.handleLap(cars[0]); // -> finished!

  assert.equal(cars[0].finished, true);
  assert.equal(cars[0].rank, 1);
  assert.equal(manager.isFinished(), true);

  const res = manager.getEndResult();
  assert.equal(res.rank, 1);
  assert.equal(res.points, GP_POINTS_TABLE[0]);
  assert.equal(res.standings[0].id, 'racer-0');
});

// 3. Knockout 35s elimination gate after Lap 1
test('Knockout eliminates lowest-ranked active racer at each 35s gate after Lap 1', () => {
  const manager = new ModeManager();
  const cars = [
    createVehicleState('player', true),
    createVehicleState('ai-1', false),
    createVehicleState('ai-2', false),
  ];
  const bus = new EventBus();
  const kos = [];
  bus.on('combat:ko', (p) => kos.push(p));

  manager.startMode(MODE_IDS.KNOCKOUT, { vehicles: cars, events: bus });

  // Before Lap 1 completes, stepping 35s should NOT eliminate anyone
  cars[0].splineS = 0.8;
  cars[1].splineS = 0.5;
  cars[2].splineS = 0.2;
  manager.step(35);
  assert.equal(kos.length, 0);
  assert.equal(cars.every((c) => !c.eliminated), true);

  // Leader completes Lap 1
  manager.handleLap(cars[0]);
  assert.equal(cars[0].lap, 2);

  // First 35s gate after Lap 1 eliminates lowest-ranked (ai-2)
  manager.step(35);
  assert.equal(cars[2].eliminated, true);
  assert.equal(cars[1].eliminated, false);
  assert.equal(cars[0].eliminated, false);
  assert.equal(manager.isFinished(), false);

  // Second 35s gate eliminates ai-1, leaving player as winner
  manager.step(35);
  assert.equal(cars[1].eliminated, true);
  assert.equal(cars[0].eliminated, false);
  assert.equal(manager.isFinished(), true);
  assert.equal(manager.getEndResult().rank, 1);
});

// 4. Endless & Free Roam sanity
test('Endless refills clock on overtake (+4s) & lap (+12s), Free Roam never auto-finishes', () => {
  const manager = new ModeManager();
  const player = createVehicleState('player', true);
  const endless = manager.startMode(MODE_IDS.ENDLESS, { vehicles: [player] });

  assert.equal(endless.timeRemaining, 60);
  manager.step(10); // 50s left
  approx(endless.timeRemaining, 50, 1e-6);

  endless.registerOvertake(player); // +4s -> 54s
  approx(endless.timeRemaining, 54, 1e-6);

  manager.handleLap(player); // +12s -> 66s
  approx(endless.timeRemaining, 66, 1e-6);

  manager.step(66);
  assert.equal(manager.isFinished(), true);

  // Free Roam
  manager.startMode(MODE_IDS.FREE_ROAM, { vehicles: [player] });
  manager.step(300);
  assert.equal(manager.isFinished(), false);
});

// 5. Time Trial: 10 Hz ghost quantization/dequantization + GhostPlayer + SaveManager + medals + starter nitros
test('Time Trial handles 10 Hz ghost round-trip, SaveManager v1 storage, medals, and starter Nitros', () => {
  const rawFrame = { t: 1.2, position: { x: 12.346, y: 4.561, z: -88.912 }, yaw: 1.573, progress: 0.42 };
  const q = quantizeGhostFrame(rawFrame);
  assert.ok(Array.isArray(q));
  const dq = dequantizeGhostFrame(q);
  approx(dq.t, 1.2, 0.01);
  approx(dq.x, 12.35, 0.01);
  approx(dq.y, 4.56, 0.01);
  approx(dq.z, -88.91, 0.01);
  approx(dq.yaw, 1.57, 0.01);
  approx(dq.progress, 0.42, 0.01);

  // Medal thresholds
  assert.equal(computeTimeTrialMedal(MEDAL_THRESHOLDS_MS.platinum - 1000), 'platinum');
  assert.equal(computeTimeTrialMedal(MEDAL_THRESHOLDS_MS.gold), 'gold');
  assert.equal(computeTimeTrialMedal(MEDAL_THRESHOLDS_MS.silver), 'silver');
  assert.equal(computeTimeTrialMedal(MEDAL_THRESHOLDS_MS.bronze), 'bronze');
  assert.equal(computeTimeTrialMedal(MEDAL_THRESHOLDS_MS.bronze + 5000), null);

  // SaveManager compatibility
  const memMap = new Map();
  const storage = {
    getItem: (k) => (memMap.has(k) ? memMap.get(k) : null),
    setItem: (k, v) => memMap.set(k, String(v)),
    removeItem: (k) => memMap.delete(k),
  };
  const saveMgr = new SaveManager(storage);

  const manager = new ModeManager();
  const player = createVehicleState('player', true);
  const tt = manager.startMode(MODE_IDS.TIME_TRIAL, {
    vehicles: [player],
    saveManager: saveMgr,
  });

  assert.equal(tt.starterNitros, 3);
  assert.equal(tt.consumeStarterNitro(player), true);
  assert.equal(tt.starterNitros, 2);

  // Step 2.0s at 60 Hz -> should record 10 Hz frames (~21 frames incl t=0)
  for (let i = 0; i < 120; i++) {
    player.position.x = i * 0.5;
    player.position.z = i * 1.2;
    player.splineS = (i + 1) / 150;
    manager.step(1 / 60);
  }
  assert.ok(tt.recordedFrames.length >= 20 && tt.recordedFrames.length <= 23);

  // Complete Lap 1 -> starterNitros refills to 3
  manager.handleLap(player);
  assert.equal(tt.starterNitros, 3);
  assert.equal(player.nitro, 1.0);

  // Complete Laps 2 and 3
  manager.step(10);
  manager.handleLap(player);
  manager.step(10);
  manager.handleLap(player);

  assert.equal(manager.isFinished(), true);
  const endRes = manager.getEndResult();
  assert.equal(endRes.medal, 'platinum');
  assert.ok(memMap.has(GHOSTS_KEY));

  // Playback via GhostPlayer from SaveManager
  const gp = new GhostPlayer();
  assert.equal(gp.loadFromStorage(saveMgr, MODE_IDS.TIME_TRIAL, false), true);
  const sample = gp.sample(1.0);
  assert.ok(sample && Number.isFinite(sample.x) && Number.isFinite(sample.z));
});

// 6. Battle Modes: Ornament War, Present Rush, Star Crown, Blizzard Derby
test('Star Crown awards +1 pt/s, applies -6% top speed, knocks crown loose on hit, and wins at 45 pts', () => {
  const manager = new ModeManager();
  const c1 = { state: createVehicleState('c1', true), baseTopSpeed: 44, getState() { return this.state; } };
  const c2 = { state: createVehicleState('c2', false), baseTopSpeed: 44, getState() { return this.state; } };

  const mode = manager.startMode(MODE_IDS.STAR_CROWN, { vehicles: [c1, c2] });
  manager.handlePickup(c1, 'star-crown');

  assert.equal(c1.state.hasCrown, true);
  approx(c1.state.topSpeedMult, STAR_CROWN_SPEED_MULT, 1e-6);
  approx(c1.baseTopSpeed, 44 * 0.94, 1e-4);

  // Hold for 10s -> +10 pts
  manager.step(10);
  approx(c1.state.crownScore, 10, 1e-4);

  // Hit knocks crown loose and restores top speed
  const hitRes = manager.handleHit(c2, c1, { type: 'weapon' });
  assert.equal(hitRes.knockedCrown, true);
  assert.equal(c1.state.hasCrown, false);
  assert.equal(mode.crown.holderId, null);
  approx(c1.baseTopSpeed, 44, 1e-4);

  // c2 picks up crown after cooldown and holds for 45s to win
  manager.step(1.3);
  manager.handlePickup(c2, 'star-crown');
  assert.equal(c2.state.hasCrown, true);
  manager.step(45);
  assert.equal(manager.isFinished(), true);
  assert.equal(c2.state.score, 45);
  assert.equal(c2.state.rank, 1);
});

test('Ornament War & Present Rush rules work accurately', () => {
  const manager = new ModeManager();
  const a = createVehicleState('a', true);
  const b = createVehicleState('b', false);

  // Ornament War: light ram (<= 22 m/s) ignored; heavy ram (> 22 m/s) steals ornament
  manager.startMode(MODE_IDS.ORNAMENT_WAR, { vehicles: [a, b] });
  assert.equal(a.ornaments, 3);
  assert.equal(b.ornaments, 3);

  const light = manager.handleHit(a, b, { type: 'ram', relSpeed: 18 });
  assert.equal(light.hit, false);
  assert.equal(b.ornaments, 3);

  const heavy = manager.handleHit(a, b, { type: 'ram', relSpeed: 25 });
  assert.equal(heavy.hit, true);
  assert.equal(heavy.stolen, true);
  assert.equal(b.ornaments, 2);
  assert.equal(a.ornaments, 4);

  // Present Rush: regular (+1) & Golden (+5) presents, hit blasts 40% outward
  manager.startMode(MODE_IDS.PRESENT_RUSH, { vehicles: [a, b] });
  manager.handlePickup(b, { type: 'golden-present' });
  manager.handlePickup(b, { type: 'golden-present' });
  assert.equal(b.presents, 10);

  const prHit = manager.handleHit(a, b, { type: 'weapon' });
  assert.equal(prHit.droppedCount, 4); // 40% of 10
  assert.equal(b.presents, 6);
});

test('Blizzard Derby shrinks cyan Blizzard Dome every 20s from 78m to 18m and eliminates cars outside storm', () => {
  const manager = new ModeManager();
  const inside = createVehicleState('inside', true);
  const outside = createVehicleState('outside', false);
  inside.position = { x: 5, y: 1, z: 5 };
  outside.position = { x: 75, y: 1, z: 0 };

  const mode = manager.startMode(MODE_IDS.BLIZZARD_DERBY, { vehicles: [inside, outside] });
  assert.equal(mode.stormRadius, BLIZZARD_INITIAL_RADIUS); // 78m

  // Step 20s -> shrinks from 78m to 63m; outside car (at 75m) is now outside storm!
  manager.step(20);
  assert.ok(mode.stormRadius < 78);
  assert.equal(mode.stormRadius, 63);

  // Step 5s more -> outside car takes storm damage & freeze and gets eliminated
  for (let i = 0; i < 5; i++) manager.step(1);
  assert.equal(outside.outsideStorm, true);
  assert.ok(outside.frozenTimer > 0);
  assert.equal(outside.eliminated, true);
  assert.equal(manager.isFinished(), true);

  // Verify radius floor stops at 18m even after 100s+
  const m2 = manager.startMode(MODE_IDS.BLIZZARD_DERBY, {
    vehicles: [createVehicleState('x', true), createVehicleState('y', false)],
  });
  m2.stormShrinkTimer = 0;
  for (let i = 0; i < 6; i++) {
    m2.onFixedStep(20);
  }
  assert.equal(m2.stormRadius, BLIZZARD_MIN_RADIUS);
});

// 7. Race AI: lookahead, steering toward lookahead, curvature braking, 5-lane obstacle avoidance, difficulty scaling
test('RaceAIController scales lookahead (12-38m), steers toward curve, brakes on high curvature, and avoids obstacles', () => {
  const track = new TrackSpline(TRACK_DEFS['north-pole-gp']);
  const aiRookie = new RaceAIController({ difficulty: 'rookie' });
  const aiAce = new RaceAIController({ difficulty: 'ace' });

  // Place car at start straight facing +X (track goes +X at s=0)
  const start = track.sampleAtS(20);
  const car = createVehicleState('ai-1', false);
  car.position = { ...start.pos };
  car.forward = { ...start.tangent };
  car.right = { ...start.binormal };
  car.speedMps = 40;

  const inputStraight = aiAce.step(1 / 60, car, { track });
  assert.ok(aiAce.lastLookaheadDist >= 12 && aiAce.lastLookaheadDist <= 38);
  assert.ok(inputStraight.throttle > 0.9);
  assert.equal(inputStraight.brake, 0);

  // Rookie caps throttle lower than Ace
  const inputRookie = aiRookie.step(1 / 60, car, { track });
  assert.ok(inputRookie.throttle < inputStraight.throttle);

  // Misalign heading left of track -> AI should steer right (+steer) toward lookahead
  car.forward = { x: 0, y: 0, z: 1 };
  car.right = { x: 1, y: 0, z: 0 };
  const inputTurn = aiAce.step(1 / 60, car, { track });
  assert.ok(inputTurn.steer > 0.3, `Expected positive steer toward +X road, got ${inputTurn.steer}`);

  // High curvature hairpin at high speed -> curvature lookahead braking triggers
  const hairpin = track.samples.reduce((best, s) =>
    Math.abs(s.curvature) > Math.abs(best.curvature) ? s : best
  );
  const approach = track.sampleAtS(hairpin.s - 20);
  car.position = { ...approach.pos };
  car.forward = { ...approach.tangent };
  car.right = { ...approach.binormal };
  car.speedMps = 45;
  const inputBrake = aiAce.step(1 / 60, car, { track });
  assert.ok(inputBrake.brake > 0, `Expected curvature braking at hairpin, got brake=${inputBrake.brake}`);

  // 5-lane obstacle avoidance: place obstacle dead center ahead on straight
  const straightSample = track.sampleAtS(30);
  const obsSample = track.sampleAtS(30 + aiAce.lastLookaheadDist);
  car.position = { ...straightSample.pos };
  car.forward = { ...straightSample.tangent };
  car.right = { ...straightSample.binormal };
  car.speedMps = 25;
  aiAce.step(1 / 60, car, {
    track,
    obstacles: [{ position: { ...obsSample.pos }, radius: 4.0 }],
  });
  assert.notEqual(aiAce.lastBestLane, 2, 'Center lane (index 2) should be penalized by obstacle');

  const cut = track.sampleBranchAt('frost-shortcut', 0.45);
  car.position = { ...cut.pos };
  car.forward = { ...cut.tangent };
  car.right = { ...cut.binormal };
  car.speedMps = 22;
  aiAce.step(1 / 60, car, { track });
  const aim = aiAce.lastTargetPos;
  const aimOnCut = track.projectToBranch('frost-shortcut', aim);
  assert.ok(aimOnCut && aimOnCut.distanceToCenterline < 8, `AI on Frost Shortcut aimed ${aimOnCut?.distanceToCenterline}m off the cut`);
});

// 8. Battle AI: 5 states, 3-ray whiskers (-35, 0, +35), ramp aiming, 1.0s stuck recovery
test('BattleAIController exercises all 5 states, 3-ray whiskers, corner ramp aiming, and 1.0s stuck recovery', () => {
  const ai = new BattleAIController();
  const arena = ARENA_DEFS['snowglobe-colosseum'];
  const self = createVehicleState('bot', false);
  const rival = createVehicleState('rival', true);
  self.position = { x: 0, y: 1.2, z: -45 };
  self.forward = { x: 0, y: 0, z: 1 };
  self.right = { x: 1, y: 0, z: 0 };
  self.speedMps = 20;

  rival.position = { x: 10, y: 1.2, z: -25 };

  // State 1: SEEK_ITEM (no item, no objective)
  ai.step(1 / 60, self, { modeId: MODE_IDS.ORNAMENT_WAR, arena, vehicles: [self, rival] });
  assert.equal(ai.lastState, BATTLE_AI_STATES.SEEK_ITEM);

  // State 2: HUNT_RIVAL (holding offensive weapon)
  self.heldItem = ITEM_IDS.ZIPPER_ROCKET;
  ai.step(1 / 60, self, { modeId: MODE_IDS.ORNAMENT_WAR, arena, vehicles: [self, rival] });
  assert.equal(ai.lastState, BATTLE_AI_STATES.HUNT_RIVAL);

  // State 3: CHASE_OBJECTIVE (loose Star Crown)
  self.heldItem = null;
  ai.step(1 / 60, self, {
    modeId: MODE_IDS.STAR_CROWN,
    arena,
    vehicles: [self, rival],
    arenaState: { crown: { holderId: null, position: { x: 0, y: 2.5, z: 0 } } },
  });
  assert.equal(ai.lastState, BATTLE_AI_STATES.CHASE_OBJECTIVE);

  // State 4: EVADE (holding Star Crown with close rival)
  self.hasCrown = true;
  rival.position = { x: 4, y: 1.2, z: -40 };
  ai.step(1 / 60, self, {
    modeId: MODE_IDS.STAR_CROWN,
    arena,
    vehicles: [self, rival],
    arenaState: { crown: { holderId: self.id, position: self.position } },
  });
  assert.equal(ai.lastState, BATTLE_AI_STATES.EVADE);
  self.hasCrown = false;

  // State 5: RETREAT_TO_SAFE_ZONE (outside Blizzard Derby storm)
  self.position = { x: 68, y: 1.2, z: 0 };
  ai.step(1 / 60, self, {
    modeId: MODE_IDS.BLIZZARD_DERBY,
    arena,
    vehicles: [self, rival],
    arenaState: { stormRadius: 48, stormCenter: { x: 0, y: 0, z: 0 } },
  });
  assert.equal(ai.lastState, BATTLE_AI_STATES.RETREAT_TO_SAFE_ZONE);

  // 3-ray whiskers (-35, 0, +35) detect central pillar directly ahead
  const whiskers = ai.castWhiskers({ x: 0, y: 1.2, z: -12 }, { x: 0, y: 0, z: 1 }, 20, { arena });
  assert.ok(whiskers.center < 0.5, `Center whisker should hit pillar, got ${whiskers.center}`);
  assert.ok(whiskers.left > whiskers.center && whiskers.right > whiskers.center);

  // Ramp aiming for elevated corner deck objective
  const deckTarget = arena.itemBoxes.find((b) => b.tier === 'cornerDeck');
  const rampAim = ai.resolveRampTarget({ x: 45, y: 1.2, z: 20 }, deckTarget, { arena });
  assert.ok(ai.lastRampUsed !== null, 'Expected ramp selection for elevated corner deck target');
  assert.ok(rampAim.y <= 6.5);

  // 1.0s stuck recovery reverse-and-turn
  const stuckAi = new BattleAIController({ stuckThresholdSec: 1.0 });
  self.position = { x: 0, y: 1.2, z: -45 };
  self.speedMps = 0.2;
  for (let i = 0; i < 60; i++) {
    stuckAi.step(1 / 60, self, { modeId: MODE_IDS.ORNAMENT_WAR, arena, vehicles: [self, rival] });
  }
  const recoverInput = stuckAi.step(1 / 60, self, {
    modeId: MODE_IDS.ORNAMENT_WAR,
    arena,
    vehicles: [self, rival],
  });
  assert.equal(recoverInput.throttle, 0);
  assert.equal(recoverInput.brake, 1.0);
  assert.ok(Math.abs(recoverInput.steer) === 1);
});

console.log(`\nAll ${passed} modes & AI tests passed!`);
