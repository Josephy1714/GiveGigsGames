/**
 * Havok Physics Plugin boot — GDD §9.2 (60 Hz, sleeping distant colliders).
 */

import { HavokPlugin, MeshBuilder, PhysicsAggregate, PhysicsShapeType, Vector3 } from '../vendor/babylon-lda.js';
import { sampleElevation } from './env-terrain.js';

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

/**
 * Static collider matching displaced terrain mesh (heightfield approximation).
 * Falls back to elevated tile boxes when MESH shapes are unavailable.
 */
export function addDisplacedGroundCollider(scene, PhysicsAggregate, PhysicsShapeType, groundMesh, ox, oz, chunkSize = 64) {
  if (!scene.getPhysicsEngine?.()) return { mode: 'none', aggregates: [] };
  const meshType = PhysicsShapeType.MESH ?? PhysicsShapeType.CONVEX_HULL;
  try {
    const agg = new PhysicsAggregate(groundMesh, meshType, {
      mass: 0,
      friction: 0.92,
      restitution: 0,
    }, scene);
    return { mode: 'mesh', aggregates: [agg] };
  } catch (err) {
    console.warn('Terrain mesh physics unavailable — tile box fallback', err);
    return addGroundTileColliders(scene, PhysicsAggregate, PhysicsShapeType, ox, oz, chunkSize);
  }
}

/** 4×4 static boxes sampled at terrain height — safe fallback collider. */
export function addGroundTileColliders(scene, PhysicsAggregate, PhysicsShapeType, ox, oz, chunkSize = 64, tiles = 4) {
  if (!scene.getPhysicsEngine?.()) return { mode: 'none', aggregates: [] };
  const aggregates = [];
  const tileSize = chunkSize / tiles;
  const half = chunkSize / 2;
  for (let ti = 0; ti < tiles; ti++) {
    for (let tj = 0; tj < tiles; tj++) {
      const lx = -half + (ti + 0.5) * tileSize;
      const lz = -half + (tj + 0.5) * tileSize;
      const wx = ox + lx;
      const wz = oz + lz;
      const h = sampleElevation(wx, wz);
      const box = MeshBuilder.CreateBox(`phys_${Math.round(wx)}_${Math.round(wz)}`, {
        width: tileSize * 0.96,
        height: 0.45,
        depth: tileSize * 0.96,
      }, scene);
      box.position = new Vector3(wx, h - 0.12, wz);
      box.isVisible = false;
      box.isPickable = false;
      aggregates.push(new PhysicsAggregate(box, PhysicsShapeType.BOX, {
        mass: 0,
        friction: 0.9,
        restitution: 0,
      }, scene));
    }
  }
  return { mode: 'tiles', aggregates };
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
