/**
 * 64m chunk ring + Oakridge 2-story test house with cutaway — Phase 0.
 */

import {
  Color3, MeshBuilder, StandardMaterial, Vector3,
} from '../vendor/babylon-lda.js';
import { createZombie, ARCHETYPES } from './zombies.js';
import { rollLoot } from './materials.js';
import { zoneAt } from './zones.js';

export const CHUNK_SIZE = 64;
export const ACTIVE_RING = 1; // 3×3

export function chunkKey(cx, cz) {
  return `${cx},${cz}`;
}

export function worldToChunk(x, z) {
  return {
    cx: Math.floor(x / CHUNK_SIZE),
    cz: Math.floor(z / CHUNK_SIZE),
  };
}

function mat(scene, name, color, opts = {}) {
  const m = new StandardMaterial(name, scene);
  m.diffuseColor = color;
  if (opts.alpha != null) m.alpha = opts.alpha;
  if (opts.specular) m.specularColor = opts.specular;
  else m.specularColor = new Color3(0.05, 0.05, 0.05);
  return m;
}

export function createWorld(scene) {
  const groundMat = mat(scene, 'asphalt', new Color3(0.22, 0.23, 0.22));
  const grassMat = mat(scene, 'grass', new Color3(0.28, 0.36, 0.22));
  const wallMat = mat(scene, 'wall', new Color3(0.62, 0.58, 0.5));
  const floorMat = mat(scene, 'floor', new Color3(0.45, 0.38, 0.28));
  const roofMat = mat(scene, 'roof', new Color3(0.35, 0.2, 0.18));
  const woodMat = mat(scene, 'wood', new Color3(0.4, 0.28, 0.16));
  const scrapMat = mat(scene, 'scrap', new Color3(0.55, 0.5, 0.35));

  const chunks = new Map();
  const lootPiles = [];
  const zombies = [];
  const placedBuilds = [];

  function buildHouse(originX, originZ) {
    const root = { meshes: [], doors: [], windows: [], floors: [] };

    // Foundation / ground floor slab
    const slab = MeshBuilder.CreateBox('slab', { width: 10, height: 0.25, depth: 8 }, scene);
    slab.position = new Vector3(originX, 0.125, originZ);
    slab.material = floorMat;
    root.meshes.push(slab);
    root.floors.push({ y: 0.25, mesh: slab });

    // Walls ground floor (with doorway gap on +Z)
    const wallSpecs = [
      { w: 10, d: 0.25, x: 0, z: -4, y: 1.5 },
      { w: 10, d: 0.25, x: 0, z: 4, y: 1.5, door: true },
      { w: 0.25, d: 8, x: -5, z: 0, y: 1.5 },
      { w: 0.25, d: 8, x: 5, z: 0, y: 1.5 },
    ];
    for (const s of wallSpecs) {
      if (s.door) {
        const left = MeshBuilder.CreateBox('doorL', { width: 3.5, height: 3, depth: 0.25 }, scene);
        left.position = new Vector3(originX - 3.25, 1.5, originZ + 4);
        left.material = wallMat;
        const right = MeshBuilder.CreateBox('doorR', { width: 3.5, height: 3, depth: 0.25 }, scene);
        right.position = new Vector3(originX + 3.25, 1.5, originZ + 4);
        right.material = wallMat;
        root.meshes.push(left, right);
        root.doors.push({ x: originX, z: originZ + 4, open: true });
        continue;
      }
      const wall = MeshBuilder.CreateBox('wall', { width: s.w, height: 3, depth: s.d }, scene);
      wall.position = new Vector3(originX + s.x, s.y, originZ + s.z);
      wall.material = wallMat;
      root.meshes.push(wall);
    }

    // Interior stairs (simple boxes)
    for (let i = 0; i < 8; i++) {
      const step = MeshBuilder.CreateBox('step', { width: 1.2, height: 0.2, depth: 0.4 }, scene);
      step.position = new Vector3(originX + 3.5, 0.2 + i * 0.35, originZ - 2 + i * 0.35);
      step.material = woodMat;
      root.meshes.push(step);
    }

    // Second floor
    const floor2 = MeshBuilder.CreateBox('floor2', { width: 10, height: 0.2, depth: 8 }, scene);
    floor2.position = new Vector3(originX, 3.1, originZ);
    floor2.material = floorMat;
    floor2.metadata = { cutaway: 'upper' };
    root.meshes.push(floor2);
    root.floors.push({ y: 3.2, mesh: floor2 });

    const upperWalls = [
      { w: 10, d: 0.25, x: 0, z: -4 },
      { w: 10, d: 0.25, x: 0, z: 4 },
      { w: 0.25, d: 8, x: -5, z: 0 },
      { w: 0.25, d: 8, x: 5, z: 0 },
    ];
    for (const s of upperWalls) {
      const wall = MeshBuilder.CreateBox('uwall', { width: s.w, height: 2.8, depth: s.d }, scene);
      wall.position = new Vector3(originX + s.x, 4.5, originZ + s.z);
      wall.material = wallMat;
      wall.metadata = { cutaway: 'upper' };
      root.meshes.push(wall);
    }

    // Roof (cutaway)
    const roof = MeshBuilder.CreateBox('roof', { width: 11, height: 0.3, depth: 9 }, scene);
    roof.position = new Vector3(originX, 6.0, originZ);
    roof.material = roofMat;
    roof.metadata = { cutaway: 'roof' };
    root.meshes.push(roof);

    // Mattress (sleep quality)
    const bed = MeshBuilder.CreateBox('bed', { width: 2, height: 0.4, depth: 1.4 }, scene);
    bed.position = new Vector3(originX - 2.5, 3.4, originZ - 2);
    bed.material = mat(scene, 'mattress', new Color3(0.55, 0.55, 0.7));
    bed.metadata = { cutaway: 'upper', interact: 'sleep', surfaceMod: 1.15 };
    root.meshes.push(bed);

    // Workbench for Infinite Creation
    const bench = MeshBuilder.CreateBox('bench', { width: 1.8, height: 0.9, depth: 0.8 }, scene);
    bench.position = new Vector3(originX + 2.5, 0.55, originZ - 2.5);
    bench.material = woodMat;
    bench.metadata = { interact: 'craft' };
    root.meshes.push(bench);

    return root;
  }

  function spawnChunk(cx, cz) {
    const key = chunkKey(cx, cz);
    if (chunks.has(key)) return chunks.get(key);

    const ox = cx * CHUNK_SIZE + CHUNK_SIZE / 2;
    const oz = cz * CHUNK_SIZE + CHUNK_SIZE / 2;
    const ground = MeshBuilder.CreateGround(`g_${key}`, { width: CHUNK_SIZE, height: CHUNK_SIZE, subdivisions: 2 }, scene);
    ground.position = new Vector3(ox, 0, oz);
    ground.material = (cx === 0 && cz === 0) ? grassMat : ((cx + cz) % 2 === 0 ? grassMat : groundMat);

    const props = [];
    // Trees / debris thin-instance stand-ins
    const treeCount = 8 + ((cx * 17 + cz * 31) % 7);
    for (let i = 0; i < treeCount; i++) {
      const seed = Math.abs(Math.sin(cx * 12.3 + cz * 7.1 + i * 3.7));
      const tx = ox + (seed - 0.5) * (CHUNK_SIZE - 6);
      const tz = oz + (Math.abs(Math.sin(seed * 40)) - 0.5) * (CHUNK_SIZE - 6);
      if (cx === 0 && cz === 0 && Math.hypot(tx, tz) < 12) continue;
      const trunk = MeshBuilder.CreateCylinder(`t_${key}_${i}`, { height: 2.5, diameter: 0.35, tessellation: 6 }, scene);
      trunk.position = new Vector3(tx, 1.25, tz);
      trunk.material = woodMat;
      const canopy = MeshBuilder.CreateSphere(`c_${key}_${i}`, { diameter: 2.2, segments: 4 }, scene);
      canopy.position = new Vector3(tx, 2.8, tz);
      canopy.material = grassMat;
      props.push(trunk, canopy);
    }

    let house = null;
    if (cx === 0 && cz === 0) {
      house = buildHouse(0, -2);
    }

    // Loot piles
    const lootN = cx === 0 && cz === 0 ? 10 : 4 + ((cx + cz * 3) % 5);
    for (let i = 0; i < lootN; i++) {
      const seed = Math.abs(Math.sin(cx * 9.1 + cz * 4.4 + i * 2.2));
      const lx = ox + (seed - 0.5) * (CHUNK_SIZE - 8);
      const lz = oz + (Math.abs(Math.cos(seed * 20)) - 0.5) * (CHUNK_SIZE - 8);
      if (cx === 0 && cz === 0 && Math.hypot(lx, lz + 2) < 6) continue;
      const pile = MeshBuilder.CreateBox(`loot_${key}_${i}`, { width: 0.4, height: 0.25, depth: 0.4 }, scene);
      pile.position = new Vector3(lx, 0.15, lz);
      pile.material = scrapMat;
      const defId = rollLoot(() => Math.abs(Math.sin(seed * 100 + i)));
      const entry = { mesh: pile, x: lx, z: lz, defId, taken: false };
      lootPiles.push(entry);
      props.push(pile);
    }

    // Light ambient spawns; Meta-Director activates the bulk of the population.
    const zone = zoneAt(ox, oz);
    if (cx === 0 && cz === 0) {
      const showcase = [
        [14, 8, 'shambler'], [18, -6, 'shambler'], [-12, 10, 'sprinter'], [8, 16, 'stalker'],
        [22, 12, 'screamer'], [16, -14, 'bloater'], [-18, -8, 'mimic'], [10, 22, 'alpha'],
        [28, 4, 'brute'],
      ];
      for (const [zx, zz, type] of showcase) {
        props.push(attachZombie(spawnActiveZombie(type, zx, zz)));
      }
    } else if (zone.density > 0.3) {
      const zn = Math.min(3, 1 + Math.floor(zone.density));
      for (let i = 0; i < zn; i++) {
        const seed = Math.abs(Math.sin(cx * 3.3 + cz * 8.8 + i));
        const zx = ox + (seed - 0.5) * (CHUNK_SIZE - 10);
        const zz = oz + (Math.abs(Math.sin(seed * 15)) - 0.5) * (CHUNK_SIZE - 10);
        const type = zone.archetypes[(cx + cz + i) % zone.archetypes.length];
        props.push(attachZombie(spawnActiveZombie(type, zx, zz)));
      }
    }

    const chunk = { cx, cz, ground, props, house, key, zoneId: zone.id };
    chunks.set(key, chunk);
    return chunk;
  }

  function attachZombie(z) {
    return z.mesh;
  }

  function spawnActiveZombie(archetypeId, x, z) {
    const a = ARCHETYPES[archetypeId] || ARCHETYPES.shambler;
    const zom = createZombie(archetypeId, x, z);
    const height = archetypeId === 'stalker' ? 0.9 : 1.7 * (a.scale || 1);
    const body = MeshBuilder.CreateCapsule(`z_${zom.id}`, {
      height,
      radius: 0.28 * (a.scale || 1),
    }, scene);
    body.position = new Vector3(x, archetypeId === 'stalker' ? 0.4 : 0.9 * (a.scale || 1), z);
    body.material = mat(scene, `zm_${zom.id}`, new Color3(...a.color));
    zom.mesh = body;
    zombies.push(zom);
    return zom;
  }

  function ensureRing(px, pz) {
    const { cx, cz } = worldToChunk(px, pz);
    const needed = new Set();
    for (let dz = -ACTIVE_RING; dz <= ACTIVE_RING; dz++) {
      for (let dx = -ACTIVE_RING; dx <= ACTIVE_RING; dx++) {
        const k = chunkKey(cx + dx, cz + dz);
        needed.add(k);
        spawnChunk(cx + dx, cz + dz);
      }
    }
    // Keep outer LOD ring as empty ground only (5×5)
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (Math.abs(dx) <= ACTIVE_RING && Math.abs(dz) <= ACTIVE_RING) continue;
        spawnChunk(cx + dx, cz + dz);
      }
    }
    return needed;
  }

  function updateCutaway(playerY) {
    for (const chunk of chunks.values()) {
      if (!chunk.house) continue;
      for (const mesh of chunk.house.meshes) {
        const kind = mesh.metadata?.cutaway;
        if (!kind) continue;
        // Hide roof/upper when player is on ground floor
        const hideUpper = playerY < 2.5 && (kind === 'upper' || kind === 'roof');
        const hideRoofOnly = playerY >= 2.5 && playerY < 5 && kind === 'roof';
        mesh.isVisible = !(hideUpper || hideRoofOnly);
      }
    }
  }

  function syncZombieMeshes() {
    for (const z of zombies) {
      if (!z.mesh) continue;
      z.mesh.position.x = z.x;
      z.mesh.position.z = z.z;
      z.mesh.rotation.y = z.yaw;
      z.mesh.isVisible = z.hp > 0;
    }
  }

  // Kickstart origin
  ensureRing(0, 0);

  return {
    chunks,
    lootPiles,
    zombies,
    placedBuilds,
    ensureRing,
    updateCutaway,
    syncZombieMeshes,
    spawnActiveZombie,
    mats: { woodMat, scrapMat, wallMat },
  };
}
