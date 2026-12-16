import {
  SAVE_KEY,
  GHOSTS_KEY,
  createDefaultSaveData,
} from '../contracts.js';
import {
  CARS,
  UPGRADE_PART_IDS,
  MAX_UPGRADE_LEVEL,
  getCarById,
  getUpgradeCost,
  getComputedCarSpecs,
} from '../data/cars.js';
import { DRIVERS } from '../data/drivers.js';

export { SAVE_KEY, GHOSTS_KEY };
export const MAX_GHOST_BYTES = 120 * 1024;

const memoryStore = new Map();

function resolveStorage(storage) {
  if (storage && typeof storage.getItem === 'function' && typeof storage.setItem === 'function') {
    return storage;
  }
  try {
    if (typeof localStorage !== 'undefined' && localStorage) {
      return localStorage;
    }
  } catch {
    // Fall back to in-memory store
  }
  return {
    getItem: (k) => (memoryStore.has(k) ? memoryStore.get(k) : null),
    setItem: (k, v) => memoryStore.set(k, String(v)),
    removeItem: (k) => memoryStore.delete(k),
  };
}

function byteLengthOf(str) {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str).byteLength;
  }
  return Buffer.byteLength(str, 'utf8');
}

const VALID_CAR_IDS = new Set(CARS.map((c) => c.id));
const VALID_DRIVER_IDS = new Set(DRIVERS.map((d) => d.id));
const FREE_STARTER_DRIVERS = [
  'nick-prime',
  'jingle-spark',
  'boulder-frost',
  'captain-walnut',
  'ss-santa',
  'ss-elf',
  'ss-reindeer',
  'ss-snowman',
  'ss-gingerbread',
  'ss-candycane',
  'ss-carol',
  'ss-nutcracker',
];

function safeSetItem(store, key, value) {
  try {
    store.setItem(key, value);
    return true;
  } catch {
    memoryStore.set(key, String(value));
    return false;
  }
}

function sanitizeFiniteNumber(v, fallback, min = 0, max = Infinity) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function mergeSaveWithDefaults(raw) {
  const defaults = createDefaultSaveData();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults;

  const unlockedCarsRaw = Array.isArray(raw.unlockedCars) ? raw.unlockedCars : [];
  const unlockedCars = Array.from(
    new Set([
      'sleigh-runner-90',
      ...unlockedCarsRaw.filter((id) => VALID_CAR_IDS.has(id)),
    ]),
  );

  const unlockedDriversRaw = Array.isArray(raw.unlockedDrivers) ? raw.unlockedDrivers : [];
  const unlockedDrivers = Array.from(
    new Set([
      ...FREE_STARTER_DRIVERS,
      ...unlockedDriversRaw.filter((id) => VALID_DRIVER_IDS.has(id)),
    ]),
  );

  const selectedCar = unlockedCars.includes(raw.selectedCar)
    ? raw.selectedCar
    : defaults.selectedCar;
  const selectedDriver = unlockedDrivers.includes(raw.selectedDriver)
    ? raw.selectedDriver
    : defaults.selectedDriver;

  const rawCareer = raw.career && typeof raw.career === 'object' ? raw.career : {};
  const rawSettings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};

  const merged = {
    ...defaults,
    ...raw,
    version: 1,
    coins: Number.isFinite(Number(raw.coins)) ? Math.max(0, Math.round(Number(raw.coins))) : defaults.coins,
    selectedCar,
    selectedDriver,
    unlockedCars,
    unlockedDrivers,
    unlockedCosmetics: Array.isArray(raw.unlockedCosmetics)
      ? Array.from(new Set(raw.unlockedCosmetics.filter((id) => typeof id === 'string')))
      : [...defaults.unlockedCosmetics],
    exploreDiscovered: Array.isArray(raw.exploreDiscovered)
      ? Array.from(new Set(raw.exploreDiscovered.filter((id) => typeof id === 'string')))
      : [...defaults.exploreDiscovered],
    carCustomizations: {
      ...defaults.carCustomizations,
      ...(raw.carCustomizations && typeof raw.carCustomizations === 'object' ? raw.carCustomizations : {}),
    },
    career: {
      racesPlayed: Math.floor(sanitizeFiniteNumber(rawCareer.racesPlayed, defaults.career.racesPlayed)),
      wins: Math.floor(sanitizeFiniteNumber(rawCareer.wins, defaults.career.wins)),
      podiums: Math.floor(sanitizeFiniteNumber(rawCareer.podiums, defaults.career.podiums)),
      battlesPlayed: Math.floor(sanitizeFiniteNumber(rawCareer.battlesPlayed, defaults.career.battlesPlayed)),
      battleWins: Math.floor(sanitizeFiniteNumber(rawCareer.battleWins, defaults.career.battleWins)),
      kos: Math.floor(sanitizeFiniteNumber(rawCareer.kos, defaults.career.kos)),
      hitsLanded: Math.floor(sanitizeFiniteNumber(rawCareer.hitsLanded, defaults.career.hitsLanded)),
      stunts: Math.floor(sanitizeFiniteNumber(rawCareer.stunts, defaults.career.stunts)),
      overtakes: Math.floor(sanitizeFiniteNumber(rawCareer.overtakes, defaults.career.overtakes)),
      driftsMagenta: Math.floor(sanitizeFiniteNumber(rawCareer.driftsMagenta, defaults.career.driftsMagenta)),
      itemsUsed: Math.floor(sanitizeFiniteNumber(rawCareer.itemsUsed, defaults.career.itemsUsed)),
      totalDistanceKm: sanitizeFiniteNumber(rawCareer.totalDistanceKm, defaults.career.totalDistanceKm),
      bestLapMs: Number.isFinite(Number(rawCareer.bestLapMs)) && Number(rawCareer.bestLapMs) > 0
        ? Math.round(Number(rawCareer.bestLapMs))
        : null,
      bestTimeTrialMs: Number.isFinite(Number(rawCareer.bestTimeTrialMs)) && Number(rawCareer.bestTimeTrialMs) > 0
        ? Math.round(Number(rawCareer.bestTimeTrialMs))
        : null,
    },
    achievements: {
      ...defaults.achievements,
      ...(raw.achievements && typeof raw.achievements === 'object' ? raw.achievements : {}),
    },
    challenges: {
      ...defaults.challenges,
      ...(raw.challenges && typeof raw.challenges === 'object' ? raw.challenges : {}),
      seed: Math.max(1, Math.floor(sanitizeFiniteNumber(raw.challenges?.seed, defaults.challenges.seed, 1))),
      progress: {
        ...defaults.challenges.progress,
        ...(raw.challenges?.progress && typeof raw.challenges.progress === 'object' ? raw.challenges.progress : {}),
      },
      completed: {
        ...defaults.challenges.completed,
        ...(raw.challenges?.completed && typeof raw.challenges.completed === 'object' ? raw.challenges.completed : {}),
      },
    },
    settings: {
      ...defaults.settings,
      ...rawSettings,
      masterVol: sanitizeFiniteNumber(rawSettings.masterVol, defaults.settings.masterVol, 0, 1),
      musicVol: sanitizeFiniteNumber(rawSettings.musicVol, defaults.settings.musicVol, 0, 1),
      engineVol: sanitizeFiniteNumber(rawSettings.engineVol, defaults.settings.engineVol, 0, 1),
      sfxVol: sanitizeFiniteNumber(rawSettings.sfxVol, defaults.settings.sfxVol, 0, 1),
    },
  };

  for (const carId of merged.unlockedCars) {
    ensureCarCustomization(merged, carId);
  }
  return merged;
}

function sanitizeUpgradeLevel(val) {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(MAX_UPGRADE_LEVEL, n);
}

function ensureCarCustomization(save, carId) {
  if (!save.carCustomizations) save.carCustomizations = {};
  const existing = save.carCustomizations[carId] || {};
  const upgrades = existing.upgrades || {};
  const carDef = getCarById(carId);
  save.carCustomizations[carId] = {
    wrapId: existing.wrapId || carDef?.defaultWrap || 'candy-crimson',
    wheelId: existing.wheelId || 'alloy-star',
    underglowId: existing.underglowId || 'frost-cyan',
    upgrades: {
      engine: sanitizeUpgradeLevel(upgrades.engine),
      tires: sanitizeUpgradeLevel(upgrades.tires),
      nitro: sanitizeUpgradeLevel(upgrades.nitro),
      suspension: sanitizeUpgradeLevel(upgrades.suspension),
      armor: sanitizeUpgradeLevel(upgrades.armor),
    },
  };
  return save.carCustomizations[carId];
}

export function loadSave(storage) {
  const store = resolveStorage(storage);
  try {
    const raw = store.getItem(SAVE_KEY);
    if (!raw) return createDefaultSaveData();
    return mergeSaveWithDefaults(JSON.parse(raw));
  } catch {
    return createDefaultSaveData();
  }
}

export function writeSave(saveData, storage) {
  const store = resolveStorage(storage);
  const normalized = mergeSaveWithDefaults(saveData);
  safeSetItem(store, SAVE_KEY, JSON.stringify(normalized));
  return normalized;
}

export function resetSave(storage) {
  const store = resolveStorage(storage);
  const fresh = createDefaultSaveData();
  safeSetItem(store, SAVE_KEY, JSON.stringify(fresh));
  return fresh;
}

export function loadGhosts(storage) {
  const store = resolveStorage(storage);
  try {
    const raw = store.getItem(GHOSTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function safeRound(n, factor = 100) {
  const num = Number(n);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * factor) / factor;
}

function compactGhostFrames(frames) {
  if (!Array.isArray(frames)) return [];
  return frames.map((f) => {
    if (Array.isArray(f)) {
      return f.map((n, idx) => (typeof n === 'number' ? safeRound(n, idx === 5 ? 10000 : idx === 4 ? 1000 : 100) : n));
    }
    if (f && typeof f === 'object') {
      const out = [
        safeRound(f.t, 100),
        safeRound(f.x, 100),
        safeRound(f.y, 100),
        safeRound(f.z, 100),
        safeRound(f.yaw, 1000),
      ];
      if (Number.isFinite(Number(f.progress))) {
        out.push(safeRound(f.progress, 10000));
      }
      return out;
    }
    return f;
  });
}

function downsampleArray(arr, maxLen) {
  if (!Array.isArray(arr) || arr.length <= 2) return arr;
  if (maxLen && arr.length <= maxLen) return arr;
  const target = maxLen || Math.max(2, Math.floor(arr.length / 2));
  const out = [];
  const step = (arr.length - 1) / (target - 1);
  for (let i = 0; i < target; i++) {
    out.push(arr[Math.round(i * step)]);
  }
  return out;
}

/**
 * Save a Time Trial ghost replay keeping only the best time per mode/direction
 * and enforcing total serialized storage strictly under 120 KB.
 * @param {object} ghost
 * @param {Storage} [storage]
 */
export function saveGhost(ghost, storage) {
  if (!ghost || !Number.isFinite(ghost.timeMs) || ghost.timeMs <= 0) {
    const current = loadGhosts(storage);
    return { saved: false, replaced: false, bytes: byteLengthOf(JSON.stringify(current)), ghosts: current };
  }

  const store = resolveStorage(storage);
  const ghosts = loadGhosts(storage);
  const mode = ghost.modeId || ghost.mode || 'time-trial';
  const dir = ghost.reverse || ghost.direction === -1 ? -1 : 1;
  const trackId = typeof ghost.trackId === 'string' && ghost.trackId.length > 0 ? ghost.trackId : null;
  const key = trackId ? `${mode}:${trackId}:${dir}` : `${mode}:${dir}`;

  const existing = ghosts[key];
  if (existing && Number.isFinite(existing.timeMs) && existing.timeMs <= ghost.timeMs) {
    const bytes = byteLengthOf(JSON.stringify(ghosts));
    return { saved: false, replaced: false, key, bytes, ghosts };
  }

  ghosts[key] = {
    key,
    modeId: mode,
    ...(trackId ? { trackId } : {}),
    direction: dir,
    timeMs: Math.round(ghost.timeMs),
    carId: ghost.carId || 'sleigh-runner-90',
    driverId: ghost.driverId || 'nick-prime',
    recordedAt: ghost.recordedAt || Date.now(),
    frames: compactGhostFrames(ghost.frames),
  };

  let serialized = JSON.stringify(ghosts);
  let bytes = byteLengthOf(serialized);

  // Enforce < 120 KB ceiling by downsampling largest ghosts first
  let guard = 0;
  while (bytes >= MAX_GHOST_BYTES && guard < 16) {
    guard += 1;
    let largestKey = null;
    let largestLen = 0;
    for (const [k, entry] of Object.entries(ghosts)) {
      const len = entry?.frames?.length || 0;
      if (len > largestLen) {
        largestLen = len;
        largestKey = k;
      }
    }
    if (!largestKey || largestLen <= 4) break;
    ghosts[largestKey].frames = downsampleArray(ghosts[largestKey].frames, Math.max(4, Math.floor(largestLen * 0.5)));
    serialized = JSON.stringify(ghosts);
    bytes = byteLengthOf(serialized);
  }

  // Last-resort trim if metadata/frames still exceed limit
  if (bytes >= MAX_GHOST_BYTES && ghosts[key]?.frames?.length > 2) {
    ghosts[key].frames = ghosts[key].frames.slice(0, 2);
    serialized = JSON.stringify(ghosts);
    bytes = byteLengthOf(serialized);
  }

  const stored = safeSetItem(store, GHOSTS_KEY, serialized);
  if (!stored) {
    return { saved: false, replaced: false, reason: 'storage-error', key, bytes, ghosts };
  }
  return { saved: true, replaced: !!existing, key, bytes, ghosts };
}

export function awardCoins(save, amount) {
  const add = Math.max(0, Math.round(Number(amount) || 0));
  save.coins = Math.max(0, Math.round((save.coins || 0) + add));
  return save;
}

export function unlockCar(save, carId, costOverride = null) {
  const car = getCarById(carId);
  if (!car || car.id !== carId) {
    return { ok: false, reason: 'unknown-car', save };
  }
  if (!Array.isArray(save.unlockedCars)) save.unlockedCars = [];
  if (save.unlockedCars.includes(carId)) {
    return { ok: false, reason: 'already-unlocked', save };
  }
  const cost = costOverride !== null ? Number(costOverride) : car.price;
  if (!Number.isFinite(cost) || cost < 0) {
    return { ok: false, reason: 'invalid-cost', save };
  }
  if ((save.coins || 0) < cost) {
    return { ok: false, reason: 'insufficient-coins', cost, save };
  }
  save.coins -= cost;
  save.unlockedCars.push(carId);
  ensureCarCustomization(save, carId);
  return { ok: true, cost, save };
}

export function upgradeCarPart(save, carId, part, costOverride = null) {
  if (!UPGRADE_PART_IDS.includes(part)) {
    return { ok: false, reason: 'invalid-part', save };
  }
  if (!save.unlockedCars?.includes(carId)) {
    return { ok: false, reason: 'car-locked', save };
  }
  const custom = ensureCarCustomization(save, carId);
  const currentLevel = sanitizeUpgradeLevel(custom.upgrades[part]);
  if (currentLevel >= MAX_UPGRADE_LEVEL) {
    return { ok: false, reason: 'max-level', level: currentLevel, save };
  }
  const cost = costOverride !== null ? Number(costOverride) : getUpgradeCost(part, currentLevel);
  if (cost === null || !Number.isFinite(cost) || cost < 0) {
    return { ok: false, reason: 'invalid-cost', cost, level: currentLevel, save };
  }
  if ((save.coins || 0) < cost) {
    return { ok: false, reason: 'insufficient-coins', cost, level: currentLevel, save };
  }
  save.coins -= cost;
  custom.upgrades[part] = currentLevel + 1;
  return { ok: true, level: custom.upgrades[part], cost, save };
}

export function computeGarageStats(save, carId = null) {
  const targetCarId = carId || save?.selectedCar || 'sleigh-runner-90';
  const custom = save?.carCustomizations?.[targetCarId] || { upgrades: {} };
  const specs = getComputedCarSpecs(targetCarId, custom.upgrades);

  const totalCars = CARS.length;
  const unlockedSet = new Set((save?.unlockedCars || []).filter((id) => VALID_CAR_IDS.has(id)));
  const unlockedCount = unlockedSet.size;
  let totalUpgradeLevels = 0;
  const maxUpgradeLevels = totalCars * UPGRADE_PART_IDS.length * (MAX_UPGRADE_LEVEL - 1);

  for (const c of CARS) {
    const u = save?.carCustomizations?.[c.id]?.upgrades;
    if (!u) continue;
    for (const part of UPGRADE_PART_IDS) {
      totalUpgradeLevels += Math.max(0, sanitizeUpgradeLevel(u[part]) - 1);
    }
  }

  return {
    carId: targetCarId,
    specs,
    unlockedCars: unlockedCount,
    totalCars,
    totalUpgradeLevels,
    maxUpgradeLevels,
    completionPct: Math.min(100, Math.round(((unlockedCount + totalUpgradeLevels) / (totalCars + maxUpgradeLevels)) * 100)),
  };
}

export class SaveManager {
  constructor(storage = null) {
    this._storage = resolveStorage(storage);
    this.data = loadSave(this._storage);
  }

  load() {
    this.data = loadSave(this._storage);
    return this.data;
  }

  save() {
    this.data = writeSave(this.data, this._storage);
    return this.data;
  }

  reset() {
    this.data = resetSave(this._storage);
    return this.data;
  }

  awardCoins(amount) {
    awardCoins(this.data, amount);
    return this.save();
  }

  unlockCar(carId, costOverride = null) {
    const res = unlockCar(this.data, carId, costOverride);
    if (res.ok) this.save();
    return res;
  }

  upgradeCarPart(carId, part, costOverride = null) {
    const res = upgradeCarPart(this.data, carId, part, costOverride);
    if (res.ok) this.save();
    return res;
  }

  computeGarageStats(carId = null) {
    return computeGarageStats(this.data, carId);
  }

  loadGhosts() {
    return loadGhosts(this._storage);
  }

  saveGhost(ghost) {
    return saveGhost(ghost, this._storage);
  }
}
