/* Local Babylon.js 9.37.0 wrapper for Nitro Strikers + PhysicsEngineV2 scene integration. */
export * from './babylon-core.js';
import { Scene, Vector3 } from './babylon-core.js';

const _sampleQuat = new Vector3(0, 0, 0).toQuaternion();
export const Quaternion = _sampleQuat.constructor;

/**
 * Lightweight PhysicsRaycastResult matching Babylon PhysicsEngineV2 / HavokPlugin.raycast().
 */
export class PhysicsRaycastResult {
  constructor() {
    this._hasHit = false;
    this._hitNormal = Vector3.Zero();
    this._hitPoint = Vector3.Zero();
    this._triangleIndex = -1;
    this._hitDistance = 0;
    this._rayFromWorld = Vector3.Zero();
    this._rayToWorld = Vector3.Zero();
    this.body = undefined;
    this.bodyIndex = undefined;
    this.shape = undefined;
  }
  get hasHit() { return this._hasHit; }
  get hitDistance() { return this._hitDistance; }
  get hitNormalWorld() { return this._hitNormal; }
  get hitPointWorld() { return this._hitPoint; }
  get rayFromWorld() { return this._rayFromWorld; }
  get rayToWorld() { return this._rayToWorld; }
  get triangleIndex() { return this._triangleIndex; }
  setHitData(hitNormal, hitPoint, triangleIndex = -1) {
    this._hasHit = true;
    this._hitNormal.set(hitNormal.x, hitNormal.y, hitNormal.z);
    this._hitPoint.set(hitPoint.x, hitPoint.y, hitPoint.z);
    this._triangleIndex = triangleIndex ?? -1;
  }
  setHitDistance(distance) {
    this._hitDistance = distance;
  }
  calculateHitDistance() {
    this._hitDistance = Vector3.Distance(this._rayFromWorld, this._hitPoint);
  }
  reset(from = Vector3.Zero(), to = Vector3.Zero()) {
    this._hasHit = false;
    this._hitNormal.setAll(0);
    this._hitPoint.setAll(0);
    this._triangleIndex = -1;
    this.body = undefined;
    this.bodyIndex = undefined;
    this.shape = undefined;
    this._rayFromWorld.copyFrom(from);
    this._rayToWorld.copyFrom(to);
    this._hitDistance = 0;
  }
}

/**
 * Lightweight PhysicsEngineV2 bridge because the tree-shaken babylon-core bundle
 * exports HavokPlugin and PhysicsAggregate without physicsEngineComponent side-effects.
 */
class PhysicsEngineV2 {
  constructor(gravity, plugin) {
    this.gravity = gravity ? gravity.clone() : new Vector3(0, -9.81, 0);
    this._plugin = plugin;
    this._bodies = [];
    this._plugin.setGravity(this.gravity);
  }
  getPluginVersion() {
    return 2;
  }
  getPhysicsPlugin() {
    return this._plugin;
  }
  getBodies() {
    return this._bodies;
  }
  addBody(body) {
    if (body && !this._bodies.includes(body)) {
      this._bodies.push(body);
    }
  }
  removeBody(body) {
    const idx = this._bodies.indexOf(body);
    if (idx >= 0) this._bodies.splice(idx, 1);
  }
  setGravity(gravity) {
    this.gravity.copyFrom(gravity);
    this._plugin.setGravity(this.gravity);
  }
  getGravity() {
    return this.gravity;
  }
  setTimeStep(newTimeStep) {
    this._plugin.setTimeStep(newTimeStep);
  }
  getTimeStep() {
    return this._plugin.getTimeStep();
  }
  raycastToRef(from, to, result) {
    return this._plugin.raycast(from, to, result);
  }
  _step(dt) {
    if (this._bodies.length === 0) return;
    this._plugin.executeStep(dt, this._bodies);
  }
  dispose() {
    this._bodies.length = 0;
    if (this._plugin?.dispose) this._plugin.dispose();
  }
}

Scene.prototype.getPhysicsEngine = function () {
  return this._physicsEngine || null;
};

Scene.prototype.isPhysicsEnabled = function () {
  return !!this._physicsEngine && this.physicsEnabled !== false;
};

Scene.prototype.enablePhysics = function (gravity, plugin) {
  if (!plugin || plugin.getPluginVersion?.() !== 2) {
    return false;
  }
  if (this._physicsEngine) {
    this.disablePhysicsEngine();
  }
  this._physicsEngine = new PhysicsEngineV2(gravity, plugin);
  this.physicsEnabled = true;
  this._physicsStepObserver = this.onBeforeAnimationsObservable.add(() => {
    if (!this._physicsEngine || this.physicsEnabled === false) return;
    const rawMs = this.getEngine?.()?.getDeltaTime?.() || 16.67;
    const dt = Math.min(1 / 30, Math.max(0.001, rawMs / 1000));
    this._physicsEngine._step(dt);
  });
  return true;
};

Scene.prototype.disablePhysicsEngine = function () {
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
