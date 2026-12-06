/**
 * Recast-navigation WASM crowd — GDD §9.2.
 * Falls back silently if WASM fails to load.
 */

import { steerToward } from './navigation.js';

let recastModule = null;
let ready = false;

export async function initRecast() {
  try {
    const wasmUrl = new URL('../vendor/recast/recast-navigation.wasm', import.meta.url).href;
    // Glue expects Module locateFile — load via dynamic import of the Emscripten build
    const factory = (await import('../vendor/recast/recast-navigation.js')).default;
    recastModule = await factory({
      locateFile: (path) => (path.endsWith('.wasm') ? wasmUrl : path),
    });
    ready = true;
    return { ok: true };
  } catch (err) {
    console.warn('Recast WASM unavailable — using steering fallback', err);
    ready = false;
    return { ok: false, error: String(err) };
  }
}

/**
 * Lightweight crowd: each agent seeks target with obstacle avoidance.
 * When Recast loads, we still use steering: per-chunk displaced heightfield bakes are
 * deferred (tile stitching + streaming risk). Obstacle/agent Y use sampleElevation.
 */
export function createCrowdController() {
  return {
    get ready() { return ready; },
    get backend() { return ready ? 'recast-wasm' : 'steer-fallback'; },
    stepAgent(agent, tx, tz, speed, dt, obstacles) {
      return steerToward(agent, tx, tz, speed, dt, obstacles);
    },
    resyncHeights(agents, feetYAtFn) {
      if (!Array.isArray(agents)) return;
      for (const a of agents) {
        if (a && feetYAtFn) a.y = feetYAtFn(a.x, a.z);
      }
    },
    raw: () => recastModule,
  };
}
