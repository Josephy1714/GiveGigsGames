import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CARS,
  CAR_WRAPS,
  WHEEL_STYLES,
  UNDERGLOW_STYLES,
  UPGRADE_PART_IDS,
  UPGRADE_TRACKS,
  MAX_UPGRADE_LEVEL,
  getCarById,
  getUpgradeCost,
  getComputedCarSpecs,
} from '../../games/santa-race-war/src/data/cars.js';

import {
  DRIVERS,
  FACTIONS,
  ROLES,
  getDriverById,
  getDriverModifiers,
} from '../../games/santa-race-war/src/data/drivers.js';

import {
  ACHIEVEMENTS,
  generateSessionChallenges,
  computeMatchRewards,
  evaluateAchievements,
} from '../../games/santa-race-war/src/data/progression.js';

import {
  SaveManager,
  MAX_GHOST_BYTES,
  loadSave,
  writeSave,
  resetSave,
  loadGhosts,
  saveGhost,
  awardCoins,
  unlockCar,
  upgradeCarPart,
  computeGarageStats,
} from '../../games/santa-race-war/src/core/save.js';

import { createInputManager } from '../../games/santa-race-war/src/core/input.js';
import {
  clampPixelCeiling,
  createQualityScaler,
  QUALITY_PRESETS,
} from '../../games/santa-race-war/src/core/engine.js';
import { FACTION_IDS, ROLE_IDS, createVehicleInput } from '../../games/santa-race-war/src/contracts.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('Vehicles: 6 cars, 12 wraps, 5 upgrade tracks Lv 1-5, and computed spec curves', () => {
  assert.equal(CARS.length, 6);
  assert.deepEqual(
    CARS.map((c) => [c.id, c.price]),
    [
      ['sleigh-runner-90', 0],
      ['tinsel-turbo-s', 700],
      ['krampus-gt', 1700],
      ['polar-prototype', 3400],
      ['blizzard-v12', 5200],
      ['north-star-x', 7800],
    ],
  );

  for (const car of CARS) {
    assert.ok(car.chassis.width > 1 && car.chassis.height > 0.5 && car.chassis.length > 3);
    assert.ok(car.mass >= 900);
    assert.ok(car.suspension.restLength > 0 && car.suspension.stiffness > 0 && car.suspension.damping > 0);
    assert.ok(car.topSpeedMps >= 40 && car.accelForce > 10000 && car.gripMult >= 1.0);
    assert.ok(car.nitroCapacity >= 100 && car.armorRating > 0.8);
    assert.ok(typeof car.visualArchetype === 'string' && car.visualArchetype.length > 0);
  }

  assert.equal(CAR_WRAPS.length, 12);
  assert.ok(WHEEL_STYLES.length >= 4);
  assert.ok(UNDERGLOW_STYLES.length >= 5);
  assert.equal(UPGRADE_PART_IDS.length, 5);

  for (const part of UPGRADE_PART_IDS) {
    assert.equal(UPGRADE_TRACKS[part].costs.length, MAX_UPGRADE_LEVEL);
    assert.ok(getUpgradeCost(part, 1) > 0);
    assert.equal(getUpgradeCost(part, MAX_UPGRADE_LEVEL), null);
  }

  const stock = getComputedCarSpecs('sleigh-runner-90', { engine: 1, tires: 1, nitro: 1, suspension: 1, armor: 1 });
  const maxed = getComputedCarSpecs('sleigh-runner-90', { engine: 5, tires: 5, nitro: 5, suspension: 5, armor: 5 });

  assert.ok(maxed.topSpeedMps > stock.topSpeedMps);
  assert.ok(maxed.accelForce > stock.accelForce);
  assert.ok(maxed.gripMult > stock.gripMult);
  assert.ok(maxed.nitroCapacity > stock.nitroCapacity);
  assert.ok(maxed.armorRating > stock.armorRating);
  assert.ok(maxed.suspension.stiffness > stock.suspension.stiffness);
  assert.equal(getCarById('missing-car').id, 'sleigh-runner-90');
});

test('Drivers: 16 faction/role drivers + 8 Santa Survivors crossover characters (24 total) and perk modifiers', () => {
  assert.equal(DRIVERS.length, 24);
  const factionList = Object.values(FACTION_IDS);
  const roleList = Object.values(ROLE_IDS);
  assert.equal(factionList.length, 4);
  assert.equal(roleList.length, 4);

  const coreDrivers = DRIVERS.filter((d) => d.origin !== 'santa-survivors');
  const survivorDrivers = DRIVERS.filter((d) => d.origin === 'santa-survivors');
  assert.equal(coreDrivers.length, 16);
  assert.equal(survivorDrivers.length, 8);

  const expectedSurvivors = ['santa', 'elf', 'reindeer', 'snowman', 'gingerbread', 'candycane', 'carol', 'nutcracker'];
  for (const sid of expectedSurvivors) {
    assert.ok(survivorDrivers.some((d) => d.survivorClassId === sid), `Missing Santa Survivors character: ${sid}`);
  }

  const combos = new Set();
  for (const d of coreDrivers) {
    assert.ok(FACTIONS[d.faction]);
    assert.ok(ROLES[d.role]);
    const key = `${d.faction}:${d.role}`;
    assert.ok(!combos.has(key), `Duplicate combo: ${key}`);
    combos.add(key);
  }
  assert.equal(combos.size, 16);

  const elfStriker = getDriverModifiers('jingle-spark');
  assert.equal(elfStriker.driftChargeMult, 1.18);
  assert.equal(elfStriker.launchAccelMult, 1.12);

  const santaStriker = getDriverModifiers('nick-prime');
  assert.equal(santaStriker.slipstreamMult, 1.15);
  assert.equal(santaStriker.launchAccelMult, 1.12);

  const yetiBruiser = getDriverModifiers('boulder-frost');
  assert.equal(yetiBruiser.heavyRamKnockbackMult, 1.22);
  assert.equal(yetiBruiser.battleShieldBonusSec, 1.0);
  assert.equal(yetiBruiser.massMult, 1.12);

  const nutcrackerTinkerer = getDriverModifiers('captain-walnut');
  assert.equal(nutcrackerTinkerer.stunDurationMult, 0.75);
  assert.equal(nutcrackerTinkerer.nitroDurationMult, 1.24);

  const scout = DRIVERS.find((d) => d.role === ROLE_IDS.SCOUT);
  assert.equal(getDriverModifiers(scout.id).pickupRadiusMult, 1.25);
  assert.equal(getDriverById('nonexistent').id, DRIVERS[0].id);
});

test('Progression: 18 achievements, deterministic challenges, match rewards, evaluation', () => {
  assert.equal(ACHIEVEMENTS.length, 18);
  const categories = new Set(ACHIEVEMENTS.map((a) => a.category));
  assert.deepEqual([...categories].sort(), ['battle', 'holiday', 'racing', 'stunt']);

  const chA = generateSessionChallenges(42);
  const chB = generateSessionChallenges(42);
  const chC = generateSessionChallenges(99);
  assert.equal(chA.length, 3);
  assert.deepEqual(chA, chB);
  assert.ok(chC.length === 3);

  const rewards = computeMatchRewards({
    rank: 1,
    isBattle: false,
    difficulty: 'ace',
    reverse: true,
    kos: 2,
    hitsLanded: 3,
    stunts: 2,
    driftsMagenta: 1,
    overtakes: 5,
    coinsCollected: 10,
  });
  assert.ok(rewards.total > 500);
  assert.equal(rewards.breakdown.diffMult, 1.45);
  assert.equal(rewards.breakdown.reverseBonusMult, 1.15);

  const save = resetSave(createMemoryStorage());
  const startingCoins = save.coins;
  save.career.racesPlayed = 1;
  save.career.wins = 1;
  save.career.kos = 3;
  save.career.stunts = 4;

  const evalRes = evaluateAchievements(save, {
    rank: 1,
    isBattle: false,
    difficulty: 'ace',
    reverse: true,
    kos: 3,
    stunts: 4,
  });
  assert.ok(evalRes.unlocked.length >= 6);
  assert.ok(evalRes.rewardCoins > 0);
  assert.equal(save.coins, startingCoins + evalRes.rewardCoins);

  // Re-evaluating same state unlocks 0 duplicates
  const evalRepeat = evaluateAchievements(save, { rank: 1, difficulty: 'ace', reverse: true });
  assert.equal(evalRepeat.unlocked.length, 0);
});

test('SaveManager: round-trip persistence, car unlock, part upgrade, and ghost < 120 KB cap', () => {
  const storage = createMemoryStorage();
  const mgr = new SaveManager(storage);
  assert.equal(mgr.data.selectedCar, 'sleigh-runner-90');

  mgr.awardCoins(1000);
  assert.equal(loadSave(storage).coins, 1350);

  const unlockFail = mgr.unlockCar('north-star-x');
  assert.equal(unlockFail.ok, false);
  assert.equal(unlockFail.reason, 'insufficient-coins');

  const unlockOk = mgr.unlockCar('tinsel-turbo-s');
  assert.equal(unlockOk.ok, true);
  assert.ok(loadSave(storage).unlockedCars.includes('tinsel-turbo-s'));

  const upg = mgr.upgradeCarPart('tinsel-turbo-s', 'engine');
  assert.equal(upg.ok, true);
  assert.equal(upg.level, 2);

  const stats = mgr.computeGarageStats('tinsel-turbo-s');
  assert.equal(stats.unlockedCars, 2);
  assert.equal(stats.specs.upgradeLevels.engine, 2);

  // Standalone helpers also work cleanly
  const s2 = writeSave(awardCoins(loadSave(storage), 5000), storage);
  assert.equal(unlockCar(s2, 'krampus-gt').ok, true);
  assert.equal(upgradeCarPart(s2, 'krampus-gt', 'armor').level, 2);
  assert.ok(computeGarageStats(s2, 'krampus-gt').totalUpgradeLevels >= 2);

  // Ghost persistence: best per mode/direction + strictly < 120 KB even with huge frame array
  const hugeFrames = Array.from({ length: 12000 }, (_, i) => [
    i * 0.016,
    Math.sin(i * 0.01) * 100,
    2.5,
    Math.cos(i * 0.01) * 100,
    i * 0.002,
  ]);

  const g1 = saveGhost({ modeId: 'time-trial', reverse: false, timeMs: 88420, frames: hugeFrames }, storage);
  assert.equal(g1.saved, true);
  assert.ok(g1.bytes < MAX_GHOST_BYTES, `Expected ghost bytes (${g1.bytes}) < ${MAX_GHOST_BYTES}`);

  // Slower ghost should NOT replace faster ghost
  const gSlower = saveGhost({ modeId: 'time-trial', reverse: false, timeMs: 92000, frames: [[0, 0, 0, 0, 0]] }, storage);
  assert.equal(gSlower.saved, false);

  // Faster ghost replaces existing
  const gFaster = saveGhost({ modeId: 'time-trial', reverse: false, timeMs: 81200, frames: hugeFrames }, storage);
  assert.equal(gFaster.saved, true);
  assert.equal(gFaster.replaced, true);
  assert.ok(gFaster.bytes < MAX_GHOST_BYTES);
  assert.equal(loadGhosts(storage)['time-trial:1'].timeMs, 81200);

  // Reverse direction stored independently
  const gRev = saveGhost({ modeId: 'time-trial', reverse: true, timeMs: 85000, frames: hugeFrames }, storage);
  assert.equal(gRev.saved, true);
  assert.ok(gRev.bytes < MAX_GHOST_BYTES);
  assert.equal(Object.keys(loadGhosts(storage)).length, 2);
});

test('InputManager: unified keyboard, touch, gamepad, settings, and Node-safe execution', () => {
  let mockGamepad = null;
  const inputMgr = createInputManager({
    getGamepads: () => (mockGamepad ? [mockGamepad] : []),
  });

  const out = createVehicleInput();
  inputMgr.poll(out, 1 / 60);
  assert.equal(out.throttle, 0);
  assert.equal(out.steer, 0);

  // Keyboard mapping
  inputMgr.setKey('KeyW', true);
  inputMgr.setKey('KeyA', true);
  inputMgr.setKey('Space', true);
  inputMgr.setKey('KeyC', true);
  inputMgr.setKey('KeyE', true);
  inputMgr.setKey('KeyQ', true);
  inputMgr.setKey('KeyV', true);
  inputMgr.setKey('KeyP', true);

  inputMgr.poll(out, 0.05);
  assert.equal(out.throttle, 1);
  assert.equal(out.steer, -1);
  assert.equal(out.nitro, true);
  assert.equal(out.stunt, true);
  assert.equal(out.drift, true);
  assert.equal(out.itemPress, true);
  assert.equal(out.itemHold, false);
  assert.equal(out.rearView, true);
  assert.equal(out.cameraToggle, true);
  assert.equal(inputMgr.consumeCameraToggle(), true);
  assert.equal(inputMgr.consumeCameraToggle(), false);
  assert.equal(inputMgr.consumePauseToggle(), true);
  assert.equal(inputMgr.consumePauseToggle(), false);

  // Holding E transitions itemPress -> false, itemHold -> true after >= 0.2s
  inputMgr.poll(out, 0.22);
  assert.equal(out.itemPress, false);
  assert.equal(out.itemHold, true);

  inputMgr.clear();
  inputMgr.poll(out, 1 / 60);
  assert.equal(out.throttle, 0);
  assert.equal(out.steer, 0);

  // Touch + Auto-Accelerate
  inputMgr.setTouch('right', true);
  inputMgr.setSettings({ autoAccelerate: true });
  inputMgr.poll(out, 1 / 60);
  assert.equal(out.throttle, 1);
  assert.equal(out.steer, 1);

  // Brake overrides auto-accelerate
  inputMgr.setTouch('brake', true);
  inputMgr.poll(out, 1 / 60);
  assert.equal(out.brake, 1);
  assert.equal(out.throttle, 0);
  inputMgr.clear();
  inputMgr.setSettings({ autoAccelerate: false });

  // 2-Player Split-Screen: WASD -> P1 only, Arrow Keys -> P2 only
  inputMgr.setSplitScreen(true);
  inputMgr.setKey('KeyW', true);
  inputMgr.setKey('KeyA', true);
  inputMgr.setKey('Space', true);
  inputMgr.setKey('ArrowUp', true);
  inputMgr.setKey('ArrowRight', true);
  inputMgr.setKey('Enter', true);
  inputMgr.setKey('Period', true);

  const p1Out = createVehicleInput();
  const p2Out = createVehicleInput();
  inputMgr.pollPlayer(0, p1Out, 1 / 60);
  inputMgr.pollPlayer(1, p2Out, 1 / 60);

  assert.equal(p1Out.throttle, 1);
  assert.equal(p1Out.steer, -1);
  assert.equal(p1Out.nitro, true);
  assert.equal(p1Out.itemPress, false);

  assert.equal(p2Out.throttle, 1);
  assert.equal(p2Out.steer, 1);
  assert.equal(p2Out.nitro, true);
  assert.equal(p2Out.itemPress, true);

  // Release P1 keys; ArrowUp must NOT move P1 in split-screen mode
  inputMgr.setKey('KeyW', false);
  inputMgr.setKey('KeyA', false);
  inputMgr.setKey('Space', false);
  inputMgr.pollPlayer(0, p1Out, 1 / 60);
  assert.equal(p1Out.throttle, 0);
  assert.equal(p1Out.steer, 0);

  inputMgr.setSplitScreen(false);
  inputMgr.clear();

  // Native gamepad mapping
  mockGamepad = {
    connected: true,
    axes: [0.65, 0],
    buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })),
  };
  mockGamepad.buttons[7] = { pressed: true, value: 0.9 }; // RT
  mockGamepad.buttons[1] = { pressed: true, value: 1 };   // B -> Nitro
  mockGamepad.buttons[4] = { pressed: true, value: 1 };   // LB -> Drift

  inputMgr.poll(out, 1 / 60);
  assert.ok(out.throttle > 0.85);
  assert.ok(out.steer > 0.5 && out.steer < 0.7);
  assert.equal(out.nitro, true);
  assert.equal(out.drift, true);

  inputMgr.destroy();
});

test('Engine helpers: 4M pixel backing-store ceiling and hysteresis quality auto-scaler', () => {
  assert.equal(QUALITY_PRESETS.low.dprCap, 1.0);
  assert.equal(QUALITY_PRESETS.medium.shadowSize, 512);
  assert.equal(QUALITY_PRESETS.high.shadowSize, 1024);

  const clamped = clampPixelCeiling(3840, 2160, 1.75, 2.0);
  assert.ok(clamped.totalPixels <= 4_000_000);
  assert.ok(clamped.effectiveDpr < 1.0);

  const scaler = createQualityScaler({ initialPreset: 'high' });
  assert.equal(scaler.getQuality(), 'high');
  for (let i = 0; i < 60; i++) scaler.recordFrameTime(32);
  assert.equal(scaler.getQuality(), 'medium');
  for (let i = 0; i < 190; i++) scaler.recordFrameTime(10);
  assert.equal(scaler.getQuality(), 'high');
});
