import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { Vector3, Quaternion } from '../../games/santa-race-war/vendor/babylon.js';
import { FIXED_DT, SURFACE_IDS, createVehicleInput } from '../../games/santa-race-war/src/contracts.js';
import { EventBus, EVENT_TYPES } from '../../games/santa-race-war/src/core/events.js';
import { createInputManager } from '../../games/santa-race-war/src/core/input.js';
import { InteractablesManager } from '../../games/santa-race-war/src/entities/interactables.js';
import { CombatManager } from '../../games/santa-race-war/src/combat/items.js';
import { SynthAudio } from '../../games/santa-race-war/src/audio/synth-audio.js';
import { HudController } from '../../games/santa-race-war/src/ui/hud.js';
import { VehicleController } from '../../games/santa-race-war/src/physics/vehicle.js';
import { computeChaseCameraTarget } from '../../games/santa-race-war/src/world/camera.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(__dirname, '../../games/santa-race-war');

function createMockElement(id) {
  const classes = new Set();
  const attrs = new Map();
  let listenerAddCount = 0;
  return {
    id,
    textContent: '',
    innerHTML: '',
    hidden: false,
    style: {},
    dataset: {},
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      toggle: (c, force) => {
        if (force === undefined) {
          if (classes.has(c)) { classes.delete(c); return false; }
          classes.add(c); return true;
        }
        if (force) classes.add(c); else classes.delete(c);
        return Boolean(force);
      },
      contains: (c) => classes.has(c),
    },
    setAttribute: (k, v) => attrs.set(k, String(v)),
    getAttribute: (k) => attrs.get(k) ?? null,
    addEventListener: () => { listenerAddCount += 1; },
    removeEventListener: () => {},
    getListenerAddCount: () => listenerAddCount,
  };
}

function createMockHudDoc() {
  const ids = [
    'hud', 'hud-mode-label', 'hud-place', 'hud-lap', 'hud-timer', 'hud-delta',
    'hud-speed', 'hud-speed-unit', 'hud-gear', 'hud-tach-wrap', 'hud-nitro-arc', 'hud-drift-arc',
    'hud-drift-badge', 'hud-item-slot', 'hud-item-icon', 'hud-item-name', 'hud-item-hint',
    'hud-coins', 'hud-combo', 'hud-scoreboard', 'hud-countdown', 'hud-countdown-hint',
    'hud-wrongway', 'hud-rear-threat', 'hud-toast', 'hud-speedlines', 'split-divider',
    'hud-p2', 'hud-p2-place', 'hud-p2-lap', 'hud-p2-wrongway', 'hud-p2-item-slot',
    'hud-p2-item-icon', 'hud-p2-item-name', 'hud-p2-item-hint', 'hud-p2-coins',
    'hud-p2-drift-badge', 'hud-p2-tach-box', 'hud-p2-speed', 'hud-p2-unit', 'hud-p2-gear',
    'hud-p2-nitro-fill', 'minimap-canvas', 'hud-btn-cam', 'hud-btn-pause',
    'touch-controls', 'touch-left', 'touch-right', 'touch-item', 'touch-drift',
    'touch-nitro', 'touch-brake', 'touch-gas',
  ];
  const map = new Map(ids.map((id) => [id, createMockElement(id)]));
  return {
    map,
    getElementById: (id) => map.get(id) || null,
  };
}

function makeTrackableAudioContext() {
  const gainNodes = [];
  class TrackableAudioContext {
    currentTime = 1.0;
    state = 'running';
    sampleRate = 8000;
    destination = {};
    createGain() {
      const history = [];
      const node = {
        history,
        gain: {
          value: 1,
          setValueAtTime: (v) => { node.gain.value = v; history.push(v); },
          linearRampToValueAtTime: (v) => { node.gain.value = v; history.push(v); },
          exponentialRampToValueAtTime: (v) => { node.gain.value = v; history.push(v); },
          setTargetAtTime: (v) => { node.gain.value = v; history.push(v); },
        },
        connect: () => {},
      };
      gainNodes.push(node);
      return node;
    }
    createOscillator() {
      return {
        type: 'sine',
        frequency: { value: 440, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} },
        connect() {},
        start() {},
        stop() {},
      };
    }
    createBiquadFilter() {
      return { type: 'lowpass', frequency: { value: 500, setValueAtTime() {}, setTargetAtTime() {} }, Q: { value: 1, setTargetAtTime() {} }, connect() {} };
    }
    createBuffer(_ch, len) {
      return { getChannelData: () => new Float32Array(len) };
    }
    createBufferSource() {
      return { buffer: null, loop: false, connect() {}, start() {}, stop() {} };
    }
    close() { return Promise.resolve(); }
  }
  return { TrackableAudioContext, gainNodes };
}

function makeVehicleWithRaycast({ pos = { x: 0, y: 0.62, z: 0 }, yaw = 0, events = null } = {}) {
  const rotQuat = Quaternion.FromEulerAngles(0, yaw, 0);
  const node = {
    position: new Vector3(pos.x, pos.y, pos.z),
    rotationQuaternion: rotQuat,
    computeWorldMatrix: () => {},
  };
  const linVel = new Vector3(0, 0, 0);
  const angVel = new Vector3(0, 0, 0);
  const body = {
    id: 'body-player',
    getLinearVelocityToRef: (out) => out.copyFrom(linVel),
    setLinearVelocity: (v) => linVel.copyFrom(v),
    getAngularVelocityToRef: (out) => out.copyFrom(angVel),
    setAngularVelocity: (v) => angVel.copyFrom(v),
    applyForce: () => {},
    applyImpulse: () => {},
  };
  const mockScene = {
    getPhysicsEngine: () => null,
  };
  const vc = new VehicleController(mockScene, {
    id: 'player',
    isPlayer: true,
    transformNode: node,
    position: pos,
    rotationQuaternion: rotQuat,
    eventBus: events,
  });
  vc.aggregate = { body, transformNode: node };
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
  return { vc, node, linVel };
}

test('Bug #9: Pause silences music/engine/tires, resume restores music, and event audio/KO toasts avoid duplicates', () => {
  const { TrackableAudioContext } = makeTrackableAudioContext();
  const audio = new SynthAudio({ AudioContext: TrackableAudioContext, musicVol: 0.6, engineVol: 0.7 });
  audio.unlock();

  // Drive actively so engine/tire/turbo gains are non-zero
  audio.updateEngine({
    speedKmh: 160,
    throttle: 1,
    nitroActive: true,
    driftActive: true,
    grounded: true,
    surfaceId: SURFACE_IDS.ASPHALT,
    dt: FIXED_DT,
  });
  assert.ok(audio._engineOutGain.gain.value > 0, 'Engine gain should be active while driving');
  assert.ok(audio._tireGain.gain.value > 0, 'Tire gain should be active while drifting on ground');
  assert.ok(audio._musicGain.gain.value > 0, 'Music gain should be active unpaused');

  // Pause silences music and continuous engine/turbo/tire audio while preserving volume setting
  audio.setMusicState({ paused: true });
  assert.equal(audio._musicGain.gain.value, 0, 'Music gain must drop to 0 while paused');
  assert.equal(audio._engineOutGain.gain.value, 0, 'Engine gain must drop to 0 while paused');
  assert.equal(audio._turboGain.gain.value, 0, 'Turbo gain must drop to 0 while paused');
  assert.equal(audio._tireGain.gain.value, 0, 'Tire gain must drop to 0 while paused');
  assert.equal(audio.getVolumes().music, 0.6, 'Configured music volume setting must remain intact');

  // Resume restores music gain and clears paused flag
  audio.setMusicState({ paused: false, playing: true, inMenu: false });
  assert.ok(Math.abs(audio._musicGain.gain.value - 0.6 * 0.34) < 1e-4, 'Music gain should restore after resume');

  // Return to menu / finish silences engine & tires
  audio.updateEngine({ active: false, speedKmh: 0, dt: FIXED_DT });
  assert.equal(audio._engineOutGain.gain.value, 0);
  assert.equal(audio._tireGain.gain.value, 0);

  // Event ownership & duplicate prevention
  const bus = new EventBus();
  const counts = { lap: [], ram: 0, hit: 0, ko: 0, finish: 0, stunt: 0, drift: 0 };
  audio.playLapComplete = (isFinal) => counts.lap.push(isFinal);
  audio.playHeavyRam = () => { counts.ram += 1; };
  audio.playCombatHit = () => { counts.hit += 1; };
  audio.playKO = () => { counts.ko += 1; };
  audio.playRaceFinish = () => { counts.finish += 1; };
  audio.playStuntLand = () => { counts.stunt += 1; };
  audio.playDriftMiniTurbo = () => { counts.drift += 1; };

  audio.bindEvents(bus, { isPlayerId: (id) => id === 'player' });

  // AI lap completion (including finalLap: true) must NOT trigger player lap fanfare
  bus.emit(EVENT_TYPES.LAP_COMPLETE, { vehicleId: 'ai-2', isPlayer: false, lap: 2, finalLap: true });
  assert.equal(counts.lap.length, 0, 'AI LAP_COMPLETE must not fire player lap audio');

  // Player LAP_COMPLETE reads `finalLap` cleanly (not only `isFinalLap`)
  bus.emit(EVENT_TYPES.LAP_COMPLETE, { vehicleId: 'player', isPlayer: true, lap: 2, finalLap: true });
  assert.deepEqual(counts.lap, [true], 'Player finalLap should invoke playLapComplete(true) once');

  // Heavy Ram emits both VEHICLE_HIT(isHeavyRam:true) & HEAVY_RAM -> only 1 Heavy Ram sound, 0 combat hit sounds
  bus.emit(EVENT_TYPES.VEHICLE_HIT, { attackerId: 'player', victimId: 'ai-1', isHeavyRam: true, strength: 1 });
  bus.emit(EVENT_TYPES.HEAVY_RAM, { attackerId: 'player', victimId: 'ai-1', strength: 1 });
  assert.equal(counts.ram, 1, 'Heavy ram should play once');
  assert.equal(counts.hit, 0, 'Heavy ram VEHICLE_HIT must not double-trigger playCombatHit');

  // AI-vs-AI KO ignored; Player KO plays once; RACE_FINISH on bus does not duplicate _onMatchFinished
  bus.emit(EVENT_TYPES.KO, { attackerId: 'ai-1', attackerIsPlayer: false, victimId: 'ai-2' });
  assert.equal(counts.ko, 0);
  bus.emit(EVENT_TYPES.KO, { attackerId: 'player', attackerIsPlayer: true, victimId: 'ai-2', victimName: 'Grinch' });
  assert.equal(counts.ko, 1);
  bus.emit(EVENT_TYPES.RACE_FINISH, { vehicleId: 'ai-1', isPlayer: false, rank: 2 });
  assert.equal(counts.finish, 0, 'RACE_FINISH event must not fire playRaceFinish outside _onMatchFinished');

  // HudController does not duplicate KO toasts when handleKoToast is false (main.js owns KO streak toasts)
  const doc = createMockHudDoc();
  let mainKoToasts = 0;
  const hud = new HudController({ doc, eventBus: bus, handleKoToast: false });
  bus.on(EVENT_TYPES.KO, (p) => { if (p?.attackerIsPlayer) { mainKoToasts++; hud.showToast(`💥 KO! ${p.victimName}`, 'gold', 2.0); } });
  bus.emit(EVENT_TYPES.KO, { attackerId: 'player', attackerIsPlayer: true, victimId: 'ai-3', victimName: 'Yeti' });
  assert.equal(mainKoToasts, 1);
  hud.dispose();
  audio.dispose();
});

test('Bug #11A-E: Reverse gear R, spawn/teleport orientation + camera target, touch ownership, responsive CSS & landing-only stunts', () => {
  // 11A. Reverse gear displays 'R' for gear === 0 (P1 & P2) and G1..G6 otherwise
  const doc = createMockHudDoc();
  const hud = new HudController({ doc });
  hud.update({ visible: true, gear: 0, splitScreen: true, p2: { gear: 0, speedKmh: 12 } });
  assert.equal(doc.map.get('hud-gear').textContent, 'R', 'P1 reverse gear 0 must display R');
  assert.equal(doc.map.get('hud-p2-gear').textContent, 'R', 'P2 reverse gear 0 must display R');
  hud.update({ visible: true, gear: 3, splitScreen: true, p2: { gear: 5, speedKmh: 140 } });
  assert.equal(doc.map.get('hud-gear').textContent, 'G3');
  assert.equal(doc.map.get('hud-p2-gear').textContent, 'G5');

  // 11D. HudController must not attach duplicate touch button listeners (InputManager is single owner)
  for (const tid of ['touch-left', 'touch-right', 'touch-gas', 'touch-brake', 'touch-drift', 'touch-nitro', 'touch-item']) {
    assert.equal(doc.map.get(tid).getListenerAddCount(), 0, `HudController must not duplicate listeners on #${tid}`);
  }
  const inputMgr = createInputManager();
  assert.equal(typeof inputMgr.shouldShowTouchControls(), 'boolean');
  inputMgr.setTouchVisible(true);
  assert.equal(inputMgr.shouldShowTouchControls(), true);
  inputMgr.setTouchVisible(false);
  assert.equal(inputMgr.shouldShowTouchControls(), false);
  inputMgr.destroy();
  hud.dispose();

  // 11B. VehicleController spawn & teleport synchronize position + forward/right/up -> chase camera targets spawned pose
  const events = new EventBus();
  let stuntLandEvents = 0;
  events.on(EVENT_TYPES.STUNT_LAND, () => { stuntLandEvents += 1; });

  const { vc } = makeVehicleWithRaycast({
    pos: { x: 250, y: 0.62, z: -180 },
    yaw: Math.PI / 2,
    events,
  });
  const s0 = vc.getState();
  assert.ok(Math.abs(s0.forward.x - 1) < 1e-4 && Math.abs(s0.forward.z) < 1e-4, `Spawn forward must reflect yaw=PI/2, got (${s0.forward.x}, ${s0.forward.z})`);
  vc.teleport({ x: -120, y: 0.62, z: 340 }, Quaternion.FromEulerAngles(0, Math.PI, 0));
  const st = vc.getState();
  assert.equal(st.position.x, -120);
  assert.equal(st.position.z, 340);
  assert.ok(Math.abs(st.forward.z - (-1)) < 1e-4, `Teleport forward must reflect yaw=PI, got z=${st.forward.z}`);
  const snapCam = computeChaseCameraTarget({ pos: st.position, forward: st.forward, velocity: st.velocity, speed: 0 });
  assert.ok(snapCam.position.z > 340 && snapCam.target.z < 340, 'Chase camera must snap behind rotated teleport pose, not world origin');

  // 11E. Stunt counting: does NOT increment while airborne; ignores failed/short/spin-out landings; increments ONCE on clean landing
  // Launch high into the air & hold stunt
  vc.teleport({ x: 0, y: 4.0, z: 0 }, Quaternion.FromEulerAngles(0, 0, 0));
  const stuntInput = { ...createVehicleInput(), throttle: 1, stunt: true };
  for (let i = 0; i < 20; i++) {
    vc.step(FIXED_DT, stuntInput, []);
  }
  assert.equal(vc.state.stuntArmed, true, 'Stunt should arm after >= 0.16s airborne');
  assert.equal(vc.state.stuntCount, 0, 'stuntCount MUST NOT increment while still airborne');
  assert.equal(stuntLandEvents, 0);

  // Spin out midair -> failed stunt must disarm and NOT count upon landing
  vc.state.spinOutTimer = 0.6;
  vc.node.position.y = 0.62;
  vc.step(FIXED_DT, stuntInput, []);
  assert.equal(vc.state.stuntCount, 0, 'Spin-out disrupted stunt must not award stuntCount on landing');
  assert.equal(stuntLandEvents, 0);

  // Recover spin-out, perform clean jump & clean landing -> counts ONCE and stays 1 over 15 more grounded ticks
  vc.state.spinOutTimer = 0;
  vc.teleport({ x: 0, y: 4.0, z: 0 }, Quaternion.FromEulerAngles(0, 0, 0));
  for (let i = 0; i < 20; i++) {
    vc.step(FIXED_DT, stuntInput, []);
  }
  assert.equal(vc.state.stuntCount, 0, 'Must remain 0 while airborne before touchdown');
  vc.node.position.y = 0.62;
  for (let i = 0; i < 15; i++) {
    vc.step(FIXED_DT, stuntInput, []);
  }
  assert.equal(vc.state.stuntCount, 1, 'Clean stunt landing must increment stuntCount exactly once');
  assert.equal(stuntLandEvents, 1, 'STUNT_LAND must fire exactly once per clean landing');

  // 11C. Responsive 5-column match options grid in game.css
  const css = fs.readFileSync(path.join(gameDir, 'game.css'), 'utf8');
  assert.ok(/\.config-row\s*\{[^}]*grid-template-columns:\s*repeat\(5,\s*minmax\(0,\s*1fr\)\)/s.test(css), 'Desktop .config-row must use 5 columns for 5 match options');
  assert.ok(/\.field-group\s*\{[^}]*min-width:\s*0/s.test(css), '.field-group must specify min-width: 0 to prevent grid overflow');
});

test('Regression Audit Fixes: Single immediate Item Box pickup SFX, Coin/Present SFX, and landing-only Stunt lifecycle', () => {
  const bus = new EventBus();
  const audio = new SynthAudio();
  const pickupCalls = [];
  const stuntAudioCalls = [];
  audio.playPickup = (t) => { pickupCalls.push(t); };
  audio.playStuntLand = () => { stuntAudioCalls.push(1); };
  audio.bindEvents(bus, { isPlayerId: (id) => id === 'player' });

  const { vc } = makeVehicleWithRaycast({ pos: { x: 0, y: 0.62, z: 0 }, events: bus });
  const combat = new CombatManager(null, { events: bus });
  const interactables = new InteractablesManager(null, { events: bus });

  // 1. Item Box collection: exactly 1 immediate pickup SFX on contact, roulette resolves separately later
  const box = interactables.spawnItemBox(12, 0.62, 0);
  vc.teleport({ x: 12, y: 0.62, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
  interactables.update(FIXED_DT, [vc], {
    onItemBox: (veh) => combat.pickupItemBox(veh, { modeId: 'grand-prix', isBattle: false, totalRacers: 8 }),
  });
  assert.equal(box.active, false);
  assert.equal(pickupCalls.length, 1, 'Item Box contact must fire exactly 1 immediate pickup SFX');
  assert.ok((vc.getState().rouletteTimer || 0) > 0, 'Item Box contact must start item roulette');

  // Step roulette to resolution -> grants heldItem and emits 1 roulette-resolve pickup event (no extra duplicate)
  for (let i = 0; i < 80; i++) {
    combat.step(FIXED_DT, [vc], {}, { modeId: 'grand-prix' });
  }
  assert.ok(Boolean(vc.getState().heldItem), 'Roulette resolution should award heldItem');
  assert.equal(pickupCalls.length, 2, 'Total pickup calls after roulette resolution = 1 immediate + 1 resolve');

  // Coin & Present callback SFX still work once each
  const coin = interactables.spawnCoin(24, 0.62, 0, 'coin', 1);
  vc.teleport({ x: 24, y: 0.62, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
  interactables.update(FIXED_DT, [vc], {
    onCoinPickup: (veh, pr) => { veh.addCoins(pr?.value || 1); audio.playPickup('coin'); },
  });
  assert.equal(coin.active, false);
  assert.equal(pickupCalls[pickupCalls.length - 1], 'coin');

  const present = interactables.spawnCoin(32, 0.62, 0, 'present', 1);
  vc.teleport({ x: 32, y: 0.62, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
  interactables.update(FIXED_DT, [vc], {
    onPresentPickup: () => { audio.playPickup('coin'); },
  });
  assert.equal(present.active, false);
  assert.equal(pickupCalls[pickupCalls.length - 1], 'coin');

  // 2. Stunt Ramp emits STUNT_LAUNCH cleanly, never STUNT_LAND; 1 valid landing = 1 STUNT_LAND + 1 audio + 1 toast + 1 matchStunts
  let launchEvents = 0;
  let landEvents = 0;
  let toastCount = 0;
  let matchStunts = 0;
  bus.on(EVENT_TYPES.STUNT_LAUNCH, () => { launchEvents += 1; });
  bus.on(EVENT_TYPES.STUNT_LAND, () => {
    landEvents += 1;
    matchStunts += 1;
    toastCount += 1;
  });

  const ramp = interactables.spawnStuntRamp(48, 0.62, 0, 0);
  vc.teleport({ x: 48, y: 0.62, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
  vc.getState().speedMps = 24;
  interactables.update(FIXED_DT, [vc], {
    onStuntRamp: (veh) => {
      veh.applyBoost(1.2, 1.24);
      veh.applyImpulse({ x: 0, y: 1850, z: 0 });
    },
  });
  assert.equal(launchEvents, 1, 'Ramp takeoff should emit STUNT_LAUNCH once');
  assert.equal(landEvents, 0, 'Ramp takeoff must NOT emit STUNT_LAND');
  assert.equal(matchStunts, 0);
  assert.equal(stuntAudioCalls.length, 0);
  assert.equal(toastCount, 0);

  // Short failed jump (< 0.22s air) does not count
  const stuntInput = { ...createVehicleInput(), throttle: 1, stunt: true };
  vc.node.position.y = 4.0;
  for (let i = 0; i < 8; i++) vc.step(FIXED_DT, stuntInput, []); // 0.13s < 0.16s
  vc.node.position.y = 0.62;
  vc.step(FIXED_DT, stuntInput, []);
  assert.equal(vc.state.stuntCount, 0);
  assert.equal(landEvents, 0);

  // Proper jump + clean touchdown -> exact 1 STUNT_LAND, 1 audio, 1 toast, 1 matchStunts across repeated grounded ticks
  vc.node.position.y = 4.0;
  for (let i = 0; i < 20; i++) vc.step(FIXED_DT, stuntInput, []);
  assert.equal(landEvents, 0, 'Still airborne -> 0 STUNT_LAND');
  vc.node.position.y = 0.62;
  for (let i = 0; i < 20; i++) vc.step(FIXED_DT, stuntInput, []);
  assert.equal(vc.state.stuntCount, 1);
  assert.equal(landEvents, 1, 'Clean landing must emit STUNT_LAND once');
  assert.equal(matchStunts, 1);
  assert.equal(stuntAudioCalls.length, 1);
  assert.equal(toastCount, 1);

  audio.dispose();
});
