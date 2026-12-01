/**
 * Havok Physics Plugin boot — GDD §9.2 (60 Hz, sleeping distant colliders).
 */

import { HavokPlugin, PhysicsAggregate, PhysicsShapeType, Vector3 } from '../vendor/babylon-lda.js';

export async function enableHavok(scene) {
  try {
    const mod = await import('../vendor/havok/HavokPhysics.js');
    const HavokPhysics = mod.default || mod;
    const wasmUrl = new URL('../vendor/havok/HavokPhysics.wasm', import.meta.url).href;
    const havok = await HavokPhysics({
      locateFile: (path) => (path.endsWith('.wasm') ? wasmUrl : path),
    });
    const plugin = new HavokPlugin(true, havok);
    scene.enablePhysics(new Vector3(0, -9.81, 0), plugin);
    return { ok: true, plugin, PhysicsAggregate, PhysicsShapeType };
  } catch (err) {
    console.warn('Havok init failed — continuing without physics plugin', err);
    return { ok: false, plugin: null, PhysicsAggregate, PhysicsShapeType, error: String(err) };
  }
}

export function addStaticGround(scene, PhysicsAggregate, PhysicsShapeType, groundMesh) {
  if (!scene.getPhysicsEngine?.()) return null;
  return new PhysicsAggregate(groundMesh, PhysicsShapeType.BOX, { mass: 0, friction: 0.9 }, scene);
}

export function addDynamicBox(scene, PhysicsAggregate, PhysicsShapeType, mesh, mass = 40) {
  if (!scene.getPhysicsEngine?.()) return null;
  return new PhysicsAggregate(mesh, PhysicsShapeType.BOX, { mass, restitution: 0.1, friction: 0.7 }, scene);
}

export function addCharacterCapsule(scene, PhysicsAggregate, PhysicsShapeType, mesh) {
  if (!scene.getPhysicsEngine?.()) return null;
  return new PhysicsAggregate(mesh, PhysicsShapeType.CAPSULE, {
    mass: 80,
    friction: 0.8,
    restitution: 0,
  }, scene);
}
