import { FIXED_DT } from '../contracts.js';
import { HavokPlugin, Quaternion, Vector3 } from '../../vendor/babylon.js';
import HavokPhysics from '../../vendor/havok/HavokPhysics.js';

const DEFAULT_LINEAR_VELOCITY_LIMIT = 220;
const DEFAULT_ANGULAR_VELOCITY_LIMIT = 60;

/**
 * Initialize Havok WASM physics on a Babylon Scene and detach Babylon's
 * built-in per-frame physics observer so main.js can drive deterministic 1/60 steps.
 *
 * @param {import('../../vendor/babylon.js').Scene} scene
 * @param {number} [gravityY=-22.0]
 * @returns {Promise<{ hk: any, plugin: HavokPlugin, physicsEngine: any }>}
 */
export async function initHavok(scene, gravityY = -22.0) {
  if (!scene) {
    throw new Error('initHavok requires a valid Babylon Scene');
  }

  const wasmUrl = new URL('../../vendor/havok/HavokPhysics.wasm', import.meta.url);
  let wasmBinary;

  if (typeof fetch === 'function') {
    try {
      const response = await fetch(wasmUrl);
      if (response.ok) {
        wasmBinary = new Uint8Array(await response.arrayBuffer());
      }
    } catch {
      // Fall back to locateFile inside HavokPhysics loader
    }
  }

  const hk = await HavokPhysics({
    ...(wasmBinary ? { wasmBinary } : {}),
    locateFile: (file) => new URL(`../../vendor/havok/${file}`, import.meta.url).href,
  });

  // Fixed-step mode (useDeltaForWorldStep = false) keeps applyForce() and HP_World_Step() aligned at 1/60s.
  const plugin = new HavokPlugin(false, hk);
  const enabled = scene.enablePhysics(new Vector3(0, gravityY, 0), plugin);
  if (!enabled) {
    throw new Error('scene.enablePhysics failed for HavokPlugin');
  }

  plugin.setVelocityLimits(DEFAULT_LINEAR_VELOCITY_LIMIT, DEFAULT_ANGULAR_VELOCITY_LIMIT);
  plugin.setTimeStep(FIXED_DT);

  if (scene._physicsStepObserver) {
    scene.onBeforeAnimationsObservable.remove(scene._physicsStepObserver);
    scene._physicsStepObserver = null;
  }

  return {
    hk,
    plugin,
    physicsEngine: scene.getPhysicsEngine(),
  };
}

/**
 * Advance Havok physics deterministically by dt seconds.
 *
 * @param {import('../../vendor/babylon.js').Scene} scene
 * @param {number} [dt=1/60]
 */
export function stepPhysics(scene, dt = FIXED_DT) {
  const engine = scene?.getPhysicsEngine?.();
  if (!engine || scene.physicsEnabled === false) return;
  engine._step(dt);
}

/**
 * Teleport a Havok PhysicsAggregate / PhysicsBody directly using HP_Body_SetQTransform
 * with a disablePreStep guard so the transform node and physics body stay synchronized.
 *
 * @param {HavokPlugin} plugin
 * @param {any} aggregate - PhysicsAggregate or PhysicsBody
 * @param {{x:number,y:number,z:number}} pos
 * @param {{x:number,y:number,z:number,w:number}} [quat]
 * @param {{x:number,y:number,z:number}} [linVel]
 * @param {{x:number,y:number,z:number}} [angVel]
 */
export function teleportBody(plugin, aggregate, pos, quat, linVel, angVel) {
  const body = aggregate?.body ?? aggregate;
  if (!body || !pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y) || !Number.isFinite(pos.z)) return;

  const rawQuat = quat ?? { x: 0, y: 0, z: 0, w: 1 };
  const qx = Number.isFinite(rawQuat.x) ? rawQuat.x : 0;
  const qy = Number.isFinite(rawQuat.y) ? rawQuat.y : 0;
  const qz = Number.isFinite(rawQuat.z) ? rawQuat.z : 0;
  const qw = Number.isFinite(rawQuat.w) ? rawQuat.w : 1;
  const qLen = Math.hypot(qx, qy, qz, qw);
  const targetQuat = qLen > 1e-6
    ? { x: qx / qLen, y: qy / qLen, z: qz / qLen, w: qw / qLen }
    : { x: 0, y: 0, z: 0, w: 1 };
  const targetLinVel = linVel && Number.isFinite(linVel.x) && Number.isFinite(linVel.y) && Number.isFinite(linVel.z)
    ? linVel
    : { x: 0, y: 0, z: 0 };
  const targetAngVel = angVel && Number.isFinite(angVel.x) && Number.isFinite(angVel.y) && Number.isFinite(angVel.z)
    ? angVel
    : { x: 0, y: 0, z: 0 };

  const prevDisablePreStep = body.disablePreStep;
  const hpBodyId = body._pluginData?.hpBodyId;
  const hknp = plugin?._hknp;
  const hasDirectHp = Boolean(hpBodyId && hknp?.HP_Body_SetQTransform);
  if (hasDirectHp) {
    body.disablePreStep = true;
  }

  try {
    const node = body.transformNode ?? aggregate?.transformNode;
    if (node) {
      if (node.position?.set) {
        node.position.set(pos.x, pos.y, pos.z);
      } else {
        node.position = new Vector3(pos.x, pos.y, pos.z);
      }
      if (!node.rotationQuaternion) {
        node.rotationQuaternion = new Quaternion(
          targetQuat.x,
          targetQuat.y,
          targetQuat.z,
          targetQuat.w
        );
      } else {
        node.rotationQuaternion.set(
          targetQuat.x,
          targetQuat.y,
          targetQuat.z,
          targetQuat.w
        );
      }
    }

    if (hasDirectHp) {
      const origin = body._pluginData?.worldRegion?.floatingOrigin ?? { x: 0, y: 0, z: 0 };
      const qTransform = [
        [pos.x - origin.x, pos.y - origin.y, pos.z - origin.z],
        [targetQuat.x, targetQuat.y, targetQuat.z, targetQuat.w],
      ];
      hknp.HP_Body_SetQTransform(hpBodyId, qTransform);
      hknp.HP_Body_SetLinearVelocity(hpBodyId, [targetLinVel.x, targetLinVel.y, targetLinVel.z]);
      hknp.HP_Body_SetAngularVelocity(hpBodyId, [targetAngVel.x, targetAngVel.y, targetAngVel.z]);
    } else {
      body.disablePreStep = false;
      body.setTargetTransform?.(
        new Vector3(pos.x, pos.y, pos.z),
        new Quaternion(targetQuat.x, targetQuat.y, targetQuat.z, targetQuat.w)
      );
      body.setLinearVelocity?.(new Vector3(targetLinVel.x, targetLinVel.y, targetLinVel.z));
      body.setAngularVelocity?.(new Vector3(targetAngVel.x, targetAngVel.y, targetAngVel.z));
    }
  } finally {
    if (hasDirectHp) {
      body.disablePreStep = prevDisablePreStep;
    }
  }
}
