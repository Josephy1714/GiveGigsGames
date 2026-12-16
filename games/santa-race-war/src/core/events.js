/**
 * Lightweight typed event bus for Santa Race War.
 */
export class EventBus {
  constructor() {
    this._listeners = new Map();
  }

  /**
   * Subscribe to an event. Returns an unsubscribe function.
   * @param {string} type
   * @param {(payload: any) => void} handler
   * @returns {() => void}
   */
  on(type, handler) {
    if (typeof handler !== 'function') return () => {};
    let set = this._listeners.get(type);
    if (!set) {
      set = new Set();
      this._listeners.set(type, set);
    }
    set.add(handler);
    return () => this.off(type, handler);
  }

  /**
   * @param {string} type
   * @param {(payload: any) => void} handler
   */
  off(type, handler) {
    const set = this._listeners.get(type);
    if (set) {
      set.delete(handler);
      if (set.size === 0) this._listeners.delete(type);
    }
  }

  /**
   * @param {string} type
   * @param {any} [payload]
   */
  emit(type, payload) {
    const set = this._listeners.get(type);
    if (!set || set.size === 0) return;
    for (const handler of Array.from(set)) {
      try {
        handler(payload);
      } catch (err) {
        console?.warn?.(`EventBus listener error for "${type}":`, err);
      }
    }
  }

  clear() {
    this._listeners.clear();
  }
}

export const EVENT_TYPES = Object.freeze({
  LAP_COMPLETE: 'lap:complete',
  RACE_FINISH: 'race:finish',
  VEHICLE_HIT: 'vehicle:hit',
  HEAVY_RAM: 'vehicle:heavy_ram',
  OVERTAKE: 'vehicle:overtake',
  STUNT_LAUNCH: 'vehicle:stunt_launch',
  STUNT_LAND: 'vehicle:stunt',
  DRIFT_TURBO: 'vehicle:drift_turbo',
  ITEM_PICKUP: 'item:pickup',
  ITEM_USE: 'item:use',
  ITEM_BLOCKED: 'item:blocked',
  ITEM_ROULETTE_TICK: 'item:roulette_tick',
  KO: 'combat:ko',
  CROWN_CHANGE: 'battle:crown',
  ACHIEVEMENT: 'career:achievement',
  TOAST: 'ui:toast',
});
