import { MODE_IDS } from '../contracts.js';
import {
  createGrandPrixMode,
  createKnockoutMode,
  createEndlessMode,
  createFreeRoamMode,
} from './race-mode.js';
import { createTimeTrialMode } from './timetrial-mode.js';
import {
  createOrnamentWarMode,
  createPresentRushMode,
  createStarCrownMode,
  createBlizzardDerbyMode,
} from './battle-mode.js';

export const REQUIRED_MODE_FIELDS = Object.freeze([
  'id',
  'name',
  'category',
  'worldType',
]);

export const REQUIRED_MODE_METHODS = Object.freeze([
  'init',
  'onFixedStep',
  'onVehicleHit',
  'onPickup',
  'onLapComplete',
  'getScoreboard',
  'getEndResult',
]);

export function validateModeInterface(mode) {
  if (!mode || typeof mode !== 'object') {
    throw new Error('Mode must be a non-null object.');
  }
  for (const field of REQUIRED_MODE_FIELDS) {
    if (typeof mode[field] !== 'string' || mode[field].length === 0) {
      throw new Error(`Mode "${mode.id || 'unknown'}" is missing required string field "${field}".`);
    }
  }
  for (const method of REQUIRED_MODE_METHODS) {
    if (typeof mode[method] !== 'function') {
      throw new Error(`Mode "${mode.id}" is missing required method "${method}()".`);
    }
  }
  return true;
}

export class ModeManager {
  constructor(options = {}) {
    this._modes = new Map();
    this.activeMode = null;
    this.activeModeId = null;
    this.activeContext = null;

    if (options.registerDefaults !== false) {
      this.registerBuiltInModes();
    }
  }

  registerBuiltInModes() {
    const builtIns = [
      createGrandPrixMode(),
      createTimeTrialMode(),
      createKnockoutMode(),
      createEndlessMode(),
      createFreeRoamMode(),
      createOrnamentWarMode(),
      createPresentRushMode(),
      createStarCrownMode(),
      createBlizzardDerbyMode(),
    ];
    for (const mode of builtIns) {
      this.registerMode(mode);
    }
    return this;
  }

  registerMode(mode) {
    validateModeInterface(mode);
    this._modes.set(mode.id, mode);
    return this;
  }

  hasMode(modeId) {
    return this._modes.has(modeId);
  }

  getMode(modeId) {
    return this._modes.get(modeId) || null;
  }

  getAllModes() {
    return Array.from(this._modes.values());
  }

  getRegisteredIds() {
    return Array.from(this._modes.keys());
  }

  getActiveMode() {
    return this.activeMode;
  }

  startMode(modeId, ctx = {}) {
    const mode = this._modes.get(modeId);
    if (!mode) {
      throw new Error(`Unknown modeId "${modeId}". Registered modes: ${this.getRegisteredIds().join(', ')}`);
    }
    validateModeInterface(mode);
    this.activeMode = mode;
    this.activeModeId = mode.id;
    mode.init(ctx);
    this.activeContext = mode.ctx || ctx;
    return mode;
  }

  step(dt) {
    if (!this.activeMode) return null;
    return this.activeMode.onFixedStep(dt);
  }

  handleHit(attacker, victim, source = null) {
    if (!this.activeMode) return null;
    return this.activeMode.onVehicleHit(attacker, victim, source);
  }

  handlePickup(car, item) {
    if (!this.activeMode) return null;
    return this.activeMode.onPickup(car, item);
  }

  handleLap(car) {
    if (!this.activeMode) return null;
    return this.activeMode.onLapComplete(car);
  }

  getScoreboard() {
    if (!this.activeMode) return [];
    return this.activeMode.getScoreboard();
  }

  getEndResult() {
    if (!this.activeMode) return null;
    return this.activeMode.getEndResult();
  }

  isFinished() {
    return Boolean(this.activeMode?.finished);
  }
}

export { MODE_IDS };
