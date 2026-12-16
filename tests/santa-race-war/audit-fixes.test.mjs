import test from 'node:test';
import assert from 'node:assert/strict';

import { FIXED_DT, ITEM_IDS, MODE_IDS, createVehicleInput, createVehicleState } from '../../games/santa-race-war/src/contracts.js';
import { DRIVERS, getDriverById } from '../../games/santa-race-war/src/data/drivers.js';
import { CARS, getComputedCarSpecs } from '../../games/santa-race-war/src/data/cars.js';
import { applyMatchProgression } from '../../games/santa-race-war/src/data/progression.js';
import { wrapAngle, buildParallelTransportFrames } from '../../games/santa-race-war/src/core/math.js';
import { SaveManager } from '../../games/santa-race-war/src/core/save.js';
import { createInputManager } from '../../games/santa-race-war/src/core/input.js';
import { CombatManager } from '../../games/santa-race-war/src/combat/items.js';
import { resolveCombatHit } from '../../games/santa-race-war/src/combat/hazards.js';
import { createEndlessMode } from '../../games/santa-race-war/src/modes/race-mode.js';
import { createOrnamentWarMode, createBlizzardDerbyMode } from '../../games/santa-race-war/src/modes/battle-mode.js';
import { createTimeTrialMode } from '../../games/santa-race-war/src/modes/timetrial-mode.js';
import { RaceAIController } from '../../games/santa-race-war/src/ai/race-ai.js';
import { BattleAIController } from '../../games/santa-race-war/src/ai/battle-ai.js';
import { HudController } from '../../games/santa-race-war/src/ui/hud.js';
import { SynthAudio } from '../../games/santa-race-war/src/audio/synth-audio.js';
import { TRACK_DEFS } from '../../games/santa-race-war/src/data/tracks.js';
import { TrackSpline } from '../../games/santa-race-war/src/world/track-spline.js';

function createMemStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('Audit 1: holly-claus unlockCost, per-car defaultWrap & clamped [0..100] car ratings', () => {
  const holly = getDriverById('holly-claus');
  assert.equal(Number.isFinite(holly.unlockCost), true);
  assert.equal(holly.unlockCost, 480);

  for (const driver of DRIVERS) {
    assert.equal(Number.isFinite(driver.unlockCost), true, `${driver.id} must have numeric unlockCost`);
  }

  for (const car of CARS) {
    assert.ok(typeof car.defaultWrap === 'string' && car.defaultWrap.length > 0, `${car.id} missing defaultWrap`);
    const { ratings } = getComputedCarSpecs(car.id, { engine: 5, tires: 5, nitro: 5, suspension: 5, armor: 5 });
    for (const [k, v] of Object.entries(ratings)) {
      assert.ok(v >= 0 && v <= 100, `Rating ${k} out of [0,100]: ${v}`);
    }
  }
});

test('Audit 2: O(1) wrapAngle with huge/non-finite inputs & inward banking frame normal/binormal', () => {
  assert.equal(wrapAngle(NaN), 0);
  assert.equal(wrapAngle(Infinity), 0);
  const big = wrapAngle(1e12);
  assert.ok(big >= -Math.PI && big <= Math.PI);

  // CCW horizontal circle (center at origin, tangent +Z at (+R, 0, 0)):
  // Inner edge (left) points -X, outer edge (right) points +X.
  // Positive banking (+20 deg) must tilt binormal (outer edge) upward (binormal.y > 0) and normal inward (normal.x < 0).
  const samples = [];
  const N = 32;
  const R = 50;
  for (let i = 0; i < N; i++) {
    const theta = (i / N) * Math.PI * 2;
    const x = Math.cos(theta) * R;
    const z = Math.sin(theta) * R;
    // CCW around +Y seen from above? Let's define tangent d/d(-theta) so at theta=0 tangent = (0,0,1)
    const tx = Math.sin(theta);
    const tz = Math.cos(theta);
    samples.push({
      pos: { x: Math.cos(-theta) * R, y: 0, z: Math.sin(theta) * R },
      tangent: { x: -Math.sin(theta), y: 0, z: Math.cos(theta) },
      bankRad: (20 * Math.PI) / 180,
      curv: 1 / R,
    });
  }
  buildParallelTransportFrames(samples);
  const s0 = samples[0];
  assert.ok(s0.binormal.y > 0.25, `Outer binormal must tilt upward for positive bank, got ${s0.binormal.y}`);
  assert.ok(s0.normal.x < -0.25, `Road normal must tilt inward toward center, got ${s0.normal.x}`);
});

test('Audit 3: Free Roam & solo Time Trial never inflate wins, podiums, or gp-champion', () => {
  const mgr = new SaveManager(createMemStorage());
  mgr.reset();

  const exploreRes = applyMatchProgression(mgr.data, {
    modeId: MODE_IDS.FREE_ROAM,
    isBattle: false,
    rank: 1,
    totalRacers: 1,
    difficulty: 'ace',
    reverse: true,
    distanceKm: 2.5,
  });
  assert.equal(mgr.data.career.wins, 0);
  assert.equal(mgr.data.career.podiums, 0);
  assert.equal(Boolean(mgr.data.achievements['gp-champion']), false);
  assert.equal(Boolean(mgr.data.achievements['ace-podium']), false);
  assert.equal(Boolean(mgr.data.achievements['reverse-master']), false);
  assert.ok(exploreRes.rewards.total >= 0);

  applyMatchProgression(mgr.data, {
    modeId: MODE_IDS.TIME_TRIAL,
    isBattle: false,
    rank: 1,
    totalRacers: 1,
    difficulty: 'ace',
    reverse: true,
    timeMs: 150000,
    bestLapMs: 49000,
  });
  assert.equal(mgr.data.career.wins, 0);
  assert.equal(mgr.data.career.podiums, 0);
  assert.equal(Boolean(mgr.data.achievements['gp-champion']), false);
  assert.equal(mgr.data.career.bestTimeTrialMs, 150000);
});

test('Audit 4: Track-keyed Time Trial ghosts (4-decimal progress) & InputManager pause edge + touch clear', () => {
  const mgr = new SaveManager(createMemStorage());
  mgr.reset();
  mgr.saveGhost({
    modeId: MODE_IDS.TIME_TRIAL,
    trackId: 'village-colosseum-dash',
    reverse: false,
    timeMs: 71000,
    frames: [
      [0, 1, 2, 3, 0, 0.0012],
      [0.1, 4, 2, 6, 0.25, 0.1234],
    ],
  });
  const ghosts = mgr.loadGhosts();
  assert.ok(ghosts['time-trial:village-colosseum-dash:1']);
  assert.equal(ghosts['time-trial:village-colosseum-dash:1'].frames[1][5], 0.1234);

  const tt = createTimeTrialMode();
  const p = createVehicleState('player', true);
  tt.init({ vehicles: [p], trackId: 'village-colosseum-dash', saveManager: mgr });
  assert.equal(tt.ghostPlayer.hasFrames(), true);

  // InputManager rising-edge pause toggle & touch clearing
  const input = createInputManager();
  input.setKey('KeyP', true);
  assert.equal(input.consumePauseToggle(), true);
  assert.equal(input.consumePauseToggle(), false);
  input.setKey('KeyP', false);
  assert.equal(input.consumePauseToggle(), false);
  input.setKey('KeyP', true);
  assert.equal(input.consumePauseToggle(), true);

  input.setTouch('gas', true);
  input.setTouch('item', true);
  input.clear();
  const out = createVehicleInput();
  input.poll(out, FIXED_DT);
  assert.equal(out.throttle, 0);
  assert.equal(out.itemDown, false);
  assert.equal(input.consumePauseToggle(), false);
  input.destroy();
});

test('Audit 5: spinOutGraceTimer does not cancel weapon hits; shield grants i-frames; Dash cooldown & Slick arming', () => {
  const defender = createVehicleState('def', false);
  defender.shieldTimer = 4.0;
  defender.ornaments = 3;
  const shieldRes = resolveCombatHit(defender, {
    type: ITEM_IDS.CANDY_CANE_MISSILE,
    attackerId: 'atk',
    spinOutDuration: 1.2,
  });
  assert.equal(shieldRes.absorbed, true);
  assert.ok(defender.invulnTimer >= 0.5, 'Shield absorption should grant brief post-absorb invuln frames');

  // spinOutGraceTimer blocks ground eggnog_slick stunlock, NOT weapon hits / KO damage
  const target = createVehicleState('vic', false);
  target.spinOutGraceTimer = 0.7;
  target.ornaments = 1;
  const slickBlocked = resolveCombatHit(target, {
    type: 'eggnog_slick',
    attackerId: 'atk',
    spinOutDuration: 1.3,
  });
  assert.equal(slickBlocked.immune, true);

  const weaponHit = resolveCombatHit(
    target,
    {
      type: ITEM_IDS.CANDY_CANE_MISSILE,
      attackerId: 'atk',
      spinOutDuration: 1.25,
      velocityDelta: { x: 0, y: 6.5, z: 0 },
    },
    { modeId: MODE_IDS.ORNAMENT_WAR }
  );
  assert.equal(weaponHit.hit, true);
  assert.equal(target.eliminated, true);

  // Reindeer Dash anti-mash cooldown across consecutive step() frames
  const combat = new CombatManager(null);
  const p = createVehicleState('p', true);
  p.forward = { x: 0, y: 0, z: 1 };
  combat.giveItem(p, ITEM_IDS.REINDEER_DASH);
  assert.equal(p.dashCharges, 3);
  combat.step(FIXED_DT, [p], { p: { ...createVehicleInput(), itemPress: true } });
  assert.equal(p.dashCharges, 2);
  combat.step(FIXED_DT, [p], { p: { ...createVehicleInput(), itemPress: true } });
  assert.equal(p.dashCharges, 2, '0.35s dash cooldown must prevent immediate second drain inside step()');

  // Thrown ahead Eggnog Slick stays unarmed until landing
  combat.hazards.spawnSlick({
    ownerId: 'p',
    position: { x: 0, y: 1, z: 0 },
    forward: { x: 0, y: 0, z: 1 },
    velocity: { x: 0, y: 0, z: 20 },
    throwAhead: true,
    radius: 4.5,
  });
  const slick = combat.hazards.slicks[0];
  const victim = createVehicleState('v', false);
  victim.position = { x: slick.position.x, y: 1.5, z: slick.position.z + 4 };
  for (let i = 0; i < 12; i++) {
    victim.position.x = slick.position.x;
    victim.position.z = slick.position.z;
    combat.hazards.step(FIXED_DT, [victim]);
  }
  assert.equal(slick.settled, false);
  assert.equal(victim.spinOutTimer || 0, 0, 'Airborne thrown slick must not arm mid-air before landing');
});

test('Audit 6: Battle all-player elimination finish, Endless player-only lap bonus, & Eliminated/180-deg AI', () => {
  // Ornament War ends when sole human player is eliminated despite 2+ AI remaining
  const ow = createOrnamentWarMode();
  const p = createVehicleState('player', true);
  const ai1 = createVehicleState('ai-1', false);
  const ai2 = createVehicleState('ai-2', false);
  ow.init({ vehicles: [p, ai1, ai2] });
  ow.onVehicleHit(ai1, p, { type: 'missile', instantKO: true });
  assert.equal(p.eliminated, true);
  assert.equal(ow.finished, true);

  // Blizzard Derby ends when human player is eliminated
  const bd = createBlizzardDerbyMode();
  const bp = createVehicleState('player', true);
  const ba1 = createVehicleState('ai-1', false);
  const ba2 = createVehicleState('ai-2', false);
  bd.init({ vehicles: [bp, ba1, ba2] });
  bd.onVehicleHit(ba1, bp, { type: 'missile', instantKO: true });
  assert.equal(bd.finished, true);

  // Endless mode only gives lap time bonus to human players
  const endless = createEndlessMode();
  const ep = createVehicleState('player', true);
  const ghostAi = createVehicleState('ai-1', false);
  endless.init({ vehicles: [ep, ghostAi], initialClockSec: 40 });
  // Simulate track lap completion by non-player vs player: use onFixedStep with mock track
  let aiCompleted = false;
  let playerCompleted = false;
  endless.ctx.track = {
    totalLength: 1000,
    sampleAtS: () => ({ pos: { x: 0, y: 0, z: 0 }, tangent: { x: 0, y: 0, z: 1 }, binormal: { x: 1, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } }),
    createProgressState: () => ({ lap: 1, lapProgress: 0, totalProgress: 0, wrongWay: false, lastS: 0 }),
    updateLapProgress: (ps) => {
      if (!aiCompleted) { aiCompleted = true; ps.lap = 2; return { lapCompleted: true }; }
      return { lapCompleted: false };
    },
  };
  endless.onFixedStep(0.01);
  // Reset and run so specifically only ghostAi triggers lapCompleted
  endless.init({ vehicles: [ep, ghostAi], initialClockSec: 40 });
  endless.ctx.track = {
    totalLength: 1000,
    sampleAtS: () => ({ pos: { x: 0, y: 0, z: 0 }, tangent: { x: 0, y: 0, z: 1 }, binormal: { x: 1, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } }),
    createProgressState: () => ({ lap: 1, lapProgress: 0, totalProgress: 0, wrongWay: false, lastS: 0 }),
    updateLapProgress: (_ps, _pos, _opt) => {
      // Only ghostAi triggers on its turn
      if (playerCompleted) { return { lapCompleted: true }; }
      playerCompleted = true;
      return { lapCompleted: false };
    },
  };
  endless.onFixedStep(1.0);
  assert.ok(endless.timeRemaining <= 39.01, `AI lap must not add +12s to player clock (got ${endless.timeRemaining})`);

  // Eliminated AI outputs zeros
  const track = new TrackSpline(TRACK_DEFS['village-colosseum-dash']);
  const rAi = new RaceAIController({ difficulty: 'pro' });
  const rState = createVehicleState('ai-race', false);
  rState.eliminated = true;
  const elimOut = rAi.step(FIXED_DT, rState, { track, vehicles: [rState] });
  assert.equal(elimOut.throttle, 0);
  assert.equal(elimOut.steer, 0);

  // BattleAI facing 180 deg away from target steers full lock & zeroed when eliminated
  const bAi = new BattleAIController({ difficulty: 'pro' });
  const bState = createVehicleState('ai-b', false);
  bState.position = { x: 20, y: 1.2, z: 0 };
  bState.forward = { x: 0, y: 0, z: -1 };
  bState.right = { x: -1, y: 0, z: 0 };
  bState.heldItem = ITEM_IDS.CANDY_CANE_MISSILE;
  const rival = createVehicleState('rival', true);
  rival.position = { x: 21, y: 1.2, z: 30 };
  const turnOut = bAi.step(FIXED_DT, bState, { modeId: MODE_IDS.ORNAMENT_WAR, vehicles: [bState, rival], itemBoxes: [] });
  assert.ok(Math.abs(turnOut.steer) > 0.9, `Expected full-lock turn when target behind, got steer=${turnOut.steer}`);

  bState.eliminated = true;
  const bElimOut = bAi.step(FIXED_DT, bState, { modeId: MODE_IDS.ORNAMENT_WAR, vehicles: [bState, rival] });
  assert.equal(bElimOut.throttle, 0);
  assert.equal(bElimOut.steer, 0);
});

test('Audit 7: HUD Time Trial heldItemMeta fallback & SynthAudio pause/0-gain safety', () => {
  const els = new Map();
  const makeEl = (id) => {
    const classes = new Set();
    return {
      id,
      textContent: '',
      innerHTML: '',
      hidden: false,
      style: {},
      classList: {
        toggle: (c, f) => (f ? classes.add(c) : classes.delete(c)),
        contains: (c) => classes.has(c),
      },
      setAttribute() {},
      addEventListener() {},
      removeEventListener() {},
    };
  };
  const doc = {
    getElementById: (id) => {
      if (!els.has(id)) els.set(id, makeEl(id));
      return els.get(id);
    },
  };
  const hud = new HudController({ doc });
  hud.update({
    dt: FIXED_DT,
    visible: true,
    heldItem: null,
    heldItemMeta: { icon: '⚡', name: 'Starter Nitro ×3', hint: 'Press E for burst boost' },
  });
  assert.equal(els.get('hud-item-name').textContent, 'Starter Nitro ×3');
  assert.equal(els.get('hud-item-icon').textContent, '⚡');
  assert.equal(els.get('hud-item-slot').classList.contains('has-item'), true);
  hud.dispose();

  // SynthAudio: 0 gainVal clamps cleanly without RangeError & paused updateEngine skips upshift noise
  const makeParam = (val = 0) => ({
    value: val,
    setValueAtTime(v) { assert.ok(v > 0 || val === 0); this.value = v; },
    linearRampToValueAtTime(v) { this.value = v; },
    exponentialRampToValueAtTime(v) { assert.ok(v > 0, 'exponentialRamp target must be > 0'); this.value = v; },
    setTargetAtTime(v) { this.value = v; },
  });
  let noiseBurstCalls = 0;
  class FakeAudioContext {
    constructor() {
      this.state = 'running';
      this.currentTime = 1;
      this.sampleRate = 44100;
      this.destination = {};
    }
    createGain() { return { gain: makeParam(1), connect() {}, disconnect() {} }; }
    createOscillator() { return { type: 'sine', frequency: makeParam(440), connect() {}, disconnect() {}, start() {}, stop() {}, onended: null }; }
    createBiquadFilter() { return { type: 'lowpass', frequency: makeParam(500), Q: makeParam(1), connect() {}, disconnect() {} }; }
    createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
    createBufferSource() {
      noiseBurstCalls++;
      return { buffer: null, loop: false, connect() {}, disconnect() {}, start() {}, stop() {}, onended: null };
    }
    resume() { return Promise.resolve(); }
    close() { return Promise.resolve(); }
  }
  const audio = new SynthAudio({ AudioContext: FakeAudioContext });
  audio.unlock();
  const baseBursts = noiseBurstCalls;
  audio._tone(440, 0.1, 'sine', 0, null, 'sfx', 0);
  audio.setMusicState({ paused: true });
  audio.updateEngine({ speedKmh: 160, throttle: 1, dt: FIXED_DT, active: true });
  assert.equal(noiseBurstCalls, baseBursts, 'Paused updateEngine must not fire upshift noise burst');
  audio.dispose();
});
