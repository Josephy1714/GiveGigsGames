/**
 * Babylon Physics V2 + Havok. The wasm lives with the other arcade games so this
 * package stays small; the world, player, zombies, and grenades are Havok bodies.
 */

import {
  Scene,
  Vector3,
  HavokPlugin,
  PhysicsAggregate,
  PhysicsShapeType,
} from "../../last-days-apocalypse/vendor/babylon-lda.js";

function installPhysicsV2() {
  if (Scene.prototype.__zccPhysics) return;
  class PhysicsEngineV2 {
    constructor(gravity, plugin) {
      this.gravity = gravity ? gravity.clone() : new Vector3(0, -24, 0);
      this._plugin = plugin;
      this._bodies = [];
      this._accumulator = 0;
      this._maxCatchUpSteps = 3;
      this._timeStep = this._plugin.getTimeStep?.() || 1 / 60;
      this._plugin.setGravity(this.gravity);
    }
    getPluginVersion() { return 2; }
    getPhysicsPlugin() { return this._plugin; }
    getBodies() { return this._bodies; }
    addBody(body) {
      if (body && !this._bodies.includes(body)) this._bodies.push(body);
    }
    removeBody(body) {
      const idx = this._bodies.indexOf(body);
      if (idx >= 0) this._bodies.splice(idx, 1);
    }
    setGravity(gravity) {
      this.gravity.copyFrom(gravity);
      this._plugin.setGravity(this.gravity);
    }
    getGravity() { return this.gravity; }
    setTimeStep(step) {
      if (!Number.isFinite(step) || step <= 0) return;
      this._timeStep = step;
      this._plugin.setTimeStep?.(step);
    }
    getTimeStep() { return this._timeStep; }
    _step(dt) {
      if (!this._bodies.length || !Number.isFinite(dt) || dt <= 0) return;
      const step = this.getTimeStep();
      if (!Number.isFinite(step) || step <= 0) return;
      // Match the game's 50 ms simulation cap and preserve sub-frame time.
      // A bounded catch-up avoids passing a huge delta to Havok after a stall.
      this._accumulator += Math.min(dt, 0.05);
      let count = 0;
      while (this._accumulator >= step && count < this._maxCatchUpSteps) {
        this._plugin.executeStep(step, this._bodies);
        this._accumulator -= step;
        count++;
      }
      if (count === this._maxCatchUpSteps && this._accumulator >= step) {
        this._accumulator %= step;
      }
    }
    dispose() {
      this._bodies.length = 0;
      this._plugin.dispose?.();
    }
  }

  Scene.prototype.getPhysicsEngine = function getPhysicsEngine() {
    return this._physicsEngine || null;
  };
  Scene.prototype.isPhysicsEnabled = function isPhysicsEnabled() {
    return !!this._physicsEngine && this.physicsEnabled !== false;
  };
  Scene.prototype.enablePhysics = function enablePhysics(gravity, plugin) {
    if (!plugin || plugin.getPluginVersion?.() !== 2) return false;
    if (this._physicsEngine) this.disablePhysicsEngine();
    this._physicsEngine = new PhysicsEngineV2(gravity, plugin);
    this.physicsEnabled = true;
    this._physicsStepObserver = this.onBeforeAnimationsObservable.add(() => {
      if (!this._physicsEngine || this.physicsEnabled === false) return;
      const raw = this.getEngine?.()?.getDeltaTime?.() || 16.67;
      const dt = Math.min(1 / 30, Math.max(0.001, raw / 1000));
      this._physicsEngine._step(dt);
    });
    return true;
  };
  Scene.prototype.disablePhysicsEngine = function disablePhysicsEngine() {
    if (this._physicsStepObserver) {
      this.onBeforeAnimationsObservable.remove(this._physicsStepObserver);
      this._physicsStepObserver = null;
    }
    if (this._physicsEngine) {
      this._physicsEngine.dispose();
      this._physicsEngine = null;
    }
    this.physicsEnabled = false;
  };
  Scene.prototype.__zccPhysics = true;
}

export async function enableHavok(scene) {
  const mod = await import("../../last-days-apocalypse/vendor/havok/HavokPhysics.js");
  const HavokPhysics = mod.default || mod;
  const wasmUrl = new URL("../../last-days-apocalypse/vendor/havok/HavokPhysics.wasm", import.meta.url).href;
  let wasmBinary = null;
  try {
    const resp = await fetch(wasmUrl);
    if (resp.ok) wasmBinary = await resp.arrayBuffer();
  } catch {
    /* Havok will try locateFile. */
  }
  const havok = await HavokPhysics({
    ...(wasmBinary ? { wasmBinary } : {}),
    locateFile: (path) => (path.endsWith(".wasm") ? wasmUrl : path),
  });
  const plugin = new HavokPlugin(true, havok);
  const gravity = new Vector3(0, -24, 0);
  if (typeof scene.enablePhysics !== "function") installPhysicsV2();
  const ok = scene.enablePhysics(gravity, plugin);
  if (!ok || !scene.getPhysicsEngine?.()) {
    installPhysicsV2();
    scene.enablePhysics(gravity, plugin);
  }
  try {
    plugin.setVelocityLimits?.(60, 30);
    if (plugin._hknp?.HP_World_SetSpeedLimit && plugin.world) {
      plugin._hknp.HP_World_SetSpeedLimit(plugin.world, 60, 30);
    }
  } catch {
    /* speed cap is a nicety */
  }
  scene.physicsEnabled = false;
  return { plugin, PhysicsAggregate, PhysicsShapeType, gravity };
}

export function disposeAggregate(agg) {
  if (!agg) return;
  const mesh = agg.transformNode;
  try { agg.dispose(); } catch { /* already released */ }
  if (mesh && mesh.isDisposed?.() !== true) {
    try { mesh.dispose(); } catch { /* already released */ }
  }
}
