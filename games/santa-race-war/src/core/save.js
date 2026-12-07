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

function mergeSaveWithDefaults(raw) {
  const defaults = createDefaultSaveData();
  if (!raw || typeof raw !== 'object') return defaults;

  const merged = {
    ...defaults,
    ...raw,
    version: 1,
    coins: Number.isFinite(raw.coins) ? Math.max(0, Math.round(raw.coins)) : defaults.coins,
    unlockedCars: Array.isArray(raw.unlockedCars) && raw.unlockedCars.length > 0
      ? Array.from(new Set(raw.unlockedCars))
      : [...defaults.unlockedCars],
    unlockedDrivers: Array.isArray(raw.unlockedDrivers) && raw.unlockedDrivers.length > 0
      ? Array.from(new Set([
          ...raw.unlockedDrivers,
          'ss-santa',
          'ss-elf',
          'ss-reindeer',
          'ss-snowman',
          'ss-gingerbread',
          'ss-candycane',
          'ss-carol',
          'ss-nutcracker',
        ]))
      : [...defaults.unlockedDrivers],
    carCustomizations: {
      ...defaults.carCustomizations,
      ...(raw.carCustomizations || {}),
    },
    career: {
      ...defaults.career,
      ...(raw.career || {}),
    },
    achievements: {
      ...defaults.achievements,
      ...(raw.achievements || {}),
    },
    challenges: {
      ...defaults.challenges,
      ...(raw.challenges || {}),
      progress: {
        ...defaults.challenges.progress,
        ...(raw.challenges?.progress || {}),
      },
      completed: {
        ...defaults.challenges.completed,
        ...(raw.challenges?.completed || {}),
      },
    },
    settings: {
      ...defaults.settings,
      ...(raw.settings || {}),
    },
  };

  for (const carId of merged.unlockedCars) {
    ensureCarCustomization(merged, carId);
  }
  return merged;
}

function ensureCarCustomization(save, carId) {
  if (!save.carCustomizations) save.carCustomizations = {};
  const existing = save.carCustomizations[carId] || {};
  const upgrades = existing.upgrades || {};
  save.carCustomizations[carId] = {
    wrapId: existing.wrapId || 'candy-crimson',
    wheelId: existing.wheelId || 'alloy-star',
    underglowId: existing.underglowId || 'frost-cyan',
    upgrades: {
      engine: Math.min(MAX_UPGRADE_LEVEL, Math.max(1, upgrades.engine || 1)),
      tires: Math.min(MAX_UPGRADE_LEVEL, Math.max(1, upgrades.tires || 1)),
      nitro: Math.min(MAX_UPGRADE_LEVEL, Math.max(1, upgrades.nitro || 1)),
      suspension: Math.min(MAX_UPGRADE_LEVEL, Math.max(1, upgrades.suspension || 1)),
      armor: Math.min(MAX_UPGRADE_LEVEL, Math.max(1, upgrades.armor || 1)),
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
  store.setItem(SAVE_KEY, JSON.stringify(normalized));
  return normalized;
}

export function resetSave(storage) {
  const store = resolveStorage(storage);
  const fresh = createDefaultSaveData();
  store.setItem(SAVE_KEY, JSON.stringify(fresh));
  return fresh;
}

export function loadGhosts(storage) {
  const store = resolveStorage(storage);
  try {
    const raw = store.getItem(GHOSTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function compactGhostFrames(frames) {
  if (!Array.isArray(frames)) return [];
  return frames.map((f) => {
    if (Array.isArray(f)) {
      return f.map((n) => (typeof n === 'number' ? Math.round(n * 100) / 100 : n));
    }
    if (f && typeof f === 'object') {
      return [
        Math.round((f.t || 0) * 100) / 100,
        Math.round((f.x || 0) * 100) / 100,
        Math.round((f.y || 0) * 100) / 100,
        Math.round((f.z || 0) * 100) / 100,
        Math.round((f.yaw || 0) * 1000) / 1000,
      ];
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
  const key = `${mode}:${dir}`;

  const existing = ghosts[key];
  if (existing && Number.isFinite(existing.timeMs) && existing.timeMs <= ghost.timeMs) {
    const bytes = byteLengthOf(JSON.stringify(ghosts));
    return { saved: false, replaced: false, key, bytes, ghosts };
  }

  ghosts[key] = {
    key,
    modeId: mode,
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

  store.setItem(GHOSTS_KEY, serialized);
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
  const cost = costOverride !== null ? costOverride : car.price;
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
  const currentLevel = custom.upgrades[part] || 1;
  if (currentLevel >= MAX_UPGRADE_LEVEL) {
    return { ok: false, reason: 'max-level', level: currentLevel, save };
  }
  const cost = costOverride !== null ? costOverride : getUpgradeCost(part, currentLevel);
  if (cost === null || (save.coins || 0) < cost) {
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
  const unlockedCount = (save?.unlockedCars || []).length;
  let totalUpgradeLevels = 0;
  const maxUpgradeLevels = totalCars * UPGRADE_PART_IDS.length * (MAX_UPGRADE_LEVEL - 1);

  for (const c of CARS) {
    const u = save?.carCustomizations?.[c.id]?.upgrades;
    if (!u) continue;
    for (const part of UPGRADE_PART_IDS) {
      totalUpgradeLevels += Math.max(0, (u[part] || 1) - 1);
    }
  }

  return {
    carId: targetCarId,
    specs,
    unlockedCars: unlockedCount,
    totalCars,
    totalUpgradeLevels,
    maxUpgradeLevels,
    completionPct: Math.round(((unlockedCount + totalUpgradeLevels) / (totalCars + maxUpgradeLevels)) * 100),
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
