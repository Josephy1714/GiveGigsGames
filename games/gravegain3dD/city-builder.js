// GraveGain3dD: 2847 Neo-Washington, D.C. 3D City Builder (Babylon.js)
// Strict babylon-arena.entry.js compatibility + Rotated OBB / Spatial Hash / Vault / Occlusion / Water Physics
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import {
  WORLD_BOUNDS, ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, GARAGES, KIOSKS, LORE_SHARDS, SAFEHOUSES,
  LANDMARKS, POTOMAC_CURVE, GEORGETOWN_CANAL, TIDAL_BASIN, REFLECTING_POOL,
  ANACOSTIA_CURVE, ROCK_CREEK, ROAD_PROP_MARGIN,
  getPotomacCenterZ, getPotomacHalfWidth, getAnacostiaCenterX, getAnacostiaHalfWidth,
  isInRockCreek, getDistrictAt, getTrafficSignalPhase,
  terrainHeight, overlapsDrivableRoad
} from './city-data.js';
import { GROCERY_STORES } from './grocery.js';
import { applyHyperDensity } from './world-density.js';
import { buildTerrainHills } from './terrain-hills.js';
import { facingDot, streamPriority } from './view-cull.js';

// Deterministic PRNG for 2847 Neo-DC skyline
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const CITY_SEED = 0;
// Level 0 is for inspecting the base city. Level 1 keeps landmarks and
// interiors. Higher levels add street dressing and more architectural trim.
const DEFAULT_MEGA_DETAIL = 3;
export const getRampHeight = () => 0;

export function buildFuturisticDC(scene, seed = CITY_SEED, options = {}) {
  const MEGA_DETAIL = Number.isFinite(options?.megaDetail)
    ? Math.max(0, Math.min(3, options.megaDetail | 0))
    : DEFAULT_MEGA_DETAIL;
  const previewSection = options?.previewSection;
  const previewMeshes = previewSection ? [] : null;
  let sectionStart = previewSection ? scene.meshes.length : 0;
  const recordSection = (id) => {
    const matches = previewSection === id;
    if (matches) {
      for (let i = sectionStart; i < scene.meshes.length; i++) previewMeshes.push(scene.meshes[i]);
    }
    sectionStart = scene.meshes.length;
    return matches;
  };
  const rand = mulberry32(seed);
  const colliders = []; // All horizontal/vertical blocking colliders (AABB + rotated OBB)
  const obbs = [];      // Subset of rotated OBB colliders
  const surfaces = [];  // Walkable floor/deck surfaces (bridges, plazas, steps)
  const bridges = [];   // Water-exempt bridge/pier footprints
  const movingPlatforms = [];
  const animated = [];  // update(t, dt, view, detail) callbacks
  const megaLOD = [];   // collected megadetail setDetail(d) handles (15b pass)
  let lastMegaDetail = -1;
  const shardMeshes = [];

  // ---- Material Palette ----
  const mat = (name, diff, emis = [0, 0, 0], spec = [0.15, 0.18, 0.22], alpha = 1) => {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = new BABYLON.Color3(...diff);
    m.emissiveColor = new BABYLON.Color3(...emis);
    m.specularColor = new BABYLON.Color3(...spec);
    if (alpha < 1) m.alpha = alpha;
    m.freeze();
    return m;
  };

  const dynMat = (name, diff, emis = [0, 0, 0], spec = [0.2, 0.25, 0.3], alpha = 1) => {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = new BABYLON.Color3(...diff);
    m.emissiveColor = new BABYLON.Color3(...emis);
    m.specularColor = new BABYLON.Color3(...spec);
    if (alpha < 1) m.alpha = alpha;
    return m;
  };

  const M = {
    ground: mat('dc-ground', [0.10, 0.12, 0.16], [0.015, 0.02, 0.028]),
    grass: mat('dc-grass', [0.10, 0.36, 0.21], [0.015, 0.06, 0.03]),
    arcologyFloor: mat('dc-arcology-fl', [0.07, 0.09, 0.14], [0.015, 0.02, 0.045], [0.35, 0.4, 0.5]),
    blossomGround: mat('dc-blossom-fl', [0.12, 0.24, 0.22], [0.04, 0.04, 0.05]),
    cobble: mat('dc-cobble', [0.22, 0.18, 0.20], [0.025, 0.02, 0.025]),
    blastPad: mat('dc-blastpad', [0.11, 0.13, 0.17], [0.010, 0.018, 0.028]),
    armorDeck: mat('dc-armordeck', [0.15, 0.14, 0.16], [0.03, 0.02, 0.015]),
    capitolPlaza: mat('dc-capplaza', [0.19, 0.21, 0.25], [0.02, 0.024, 0.032]),
    asphalt: mat('dc-asphalt', [0.09, 0.10, 0.13], [0.01, 0.012, 0.018], [0.22, 0.24, 0.28]),
    sidewalk: mat('dc-sidewalk', [0.26, 0.29, 0.33], [0.03, 0.035, 0.04]),
    laneDash: mat('dc-lane', [0.65, 0.85, 1.0], [0.25, 0.48, 0.65]),
    crosswalk: mat('dc-crosswalk', [0.82, 0.86, 0.92], [0.12, 0.15, 0.20]),
    marble: mat('dc-marble', [0.84, 0.86, 0.89], [0.08, 0.09, 0.11], [0.35, 0.35, 0.38]),
    marbleDark: mat('dc-marble-dk', [0.58, 0.62, 0.68], [0.05, 0.06, 0.08]),
    glassDark: mat('dc-glass', [0.08, 0.14, 0.22], [0.03, 0.08, 0.14], [0.6, 0.7, 0.8]),
    steel: mat('dc-steel', [0.22, 0.26, 0.32], [0.03, 0.04, 0.06], [0.45, 0.5, 0.55]),
    brickNeo: mat('dc-brick', [0.44, 0.21, 0.19], [0.05, 0.02, 0.02]),
    concrete: mat('dc-concrete', [0.34, 0.37, 0.42], [0.03, 0.035, 0.04]),
    pentagonWall: mat('dc-pentagon', [0.28, 0.30, 0.34], [0.04, 0.035, 0.03]),
    water: dynMat('dc-water', [0.04, 0.24, 0.42], [0.03, 0.16, 0.30], [0.7, 0.85, 1.0], 0.92),
    neonCyan: mat('dc-cyan', [0.1, 0.85, 1.0], [0.15, 0.85, 1.0]),
    neonGold: mat('dc-gold', [1.0, 0.78, 0.22], [0.95, 0.68, 0.15]),
    neonPink: mat('dc-pink', [1.0, 0.36, 0.68], [0.85, 0.22, 0.52]),
    neonGreen: mat('dc-green', [0.18, 0.95, 0.48], [0.12, 0.82, 0.38]),
    neonOrange: mat('dc-orange', [1.0, 0.45, 0.12], [0.95, 0.35, 0.06]),
    neonPurple: mat('dc-purple', [0.65, 0.32, 1.0], [0.55, 0.22, 0.95]),
    lampGlow: dynMat('dc-lamp', [0.85, 0.95, 1.0], [0.6, 0.85, 1.0]),
    winCyan: dynMat('dc-win-c', [0.15, 0.62, 0.85], [0.16, 0.58, 0.82]),
    winGold: dynMat('dc-win-g', [0.95, 0.78, 0.42], [0.68, 0.52, 0.22]),
    winPink: dynMat('dc-win-p', [0.92, 0.42, 0.72], [0.58, 0.20, 0.44]),
    trunk: mat('dc-trunk', [0.24, 0.16, 0.12], [0.02, 0.015, 0.01]),
    foliage: mat('dc-foliage', [0.10, 0.42, 0.24], [0.02, 0.09, 0.05]),
    blossom: mat('dc-blossom', [1.0, 0.66, 0.82], [0.42, 0.16, 0.30]),
    holoBlue: mat('dc-holo', [0.15, 0.9, 1.0], [0.2, 0.9, 1.0], [0.1, 0.1, 0.1], 0.42),
    holoPink: mat('dc-holo-p', [1.0, 0.45, 0.78], [0.85, 0.3, 0.6], [0.1, 0.1, 0.1], 0.22),
    signalHousing: mat('dc-signal-housing', [0.06, 0.075, 0.10], [0.015, 0.018, 0.025])
  };

  // ---- Spatial Hash Grid Helpers (CELL = 24) ----
  const CELL = 24;
  const cellKey = (gx, gz) => (gx + 32768) * 65536 + (gz + 32768);
  const colliderGrid = new Map();
  const surfaceGrid = new Map();
  let nextColliderId = 1;
  let visitCounter = 0;
  // Shared (reused) dry-land result — must be initialized before any
  // isWaterAt() call during the build (intersection poles run early).
  const _dryWaterResult = { inWater: false, bankPos: new BABYLON.Vector3(0, 0.12, 0) };

  function forEachGridCell(item, visit) {
    const gx0 = Math.floor(item.minX / CELL);
    const gx1 = Math.floor(item.maxX / CELL);
    const gz0 = Math.floor(item.minZ / CELL);
    const gz1 = Math.floor(item.maxZ / CELL);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        visit(cellKey(gx, gz));
      }
    }
  }

  function insertIntoGrid(gridMap, item) {
    forEachGridCell(item, (key) => {
      let list = gridMap.get(key);
      if (!list) gridMap.set(key, list = []);
      list.push(item);
    });
  }

  function removeFromGrid(gridMap, item) {
    forEachGridCell(item, (key) => {
      const list = gridMap.get(key);
      if (!list) return;
      const index = list.indexOf(item);
      if (index !== -1) list.splice(index, 1);
      if (!list.length) gridMap.delete(key);
    });
  }

  function removeChunkColliders(removed) {
    for (const collider of removed) removeFromGrid(colliderGrid, collider);
    // The vehicle grind probe holds a reference to this array.
    let kept = 0;
    for (const collider of colliders) {
      if (!removed.has(collider)) colliders[kept++] = collider;
    }
    colliders.length = kept;
  }

  function addOBB(cx, cz, halfW, halfD, rotY, minY, maxY, meta = {}) {
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const worldHalfX = halfW * Math.abs(cosY) + halfD * Math.abs(sinY);
    const worldHalfZ = halfW * Math.abs(sinY) + halfD * Math.abs(cosY);
    const c = {
      cid: nextColliderId++,
      isOBB: true,
      cx, cz,
      halfW, halfD,
      rotY, cosY, sinY,
      minX: cx - worldHalfX,
      maxX: cx + worldHalfX,
      minZ: cz - worldHalfZ,
      maxZ: cz + worldHalfZ,
      minY,
      maxY,
      kind: meta.kind || 'obb',
      vaultable: meta.vaultable !== false,
      visited: 0
    };
    colliders.push(c);
    obbs.push(c);
    insertIntoGrid(colliderGrid, c);
    return c;
  }

  function removeOBB(collider) {
    const index = obbs.indexOf(collider);
    if (index === -1) return;
    obbs.splice(index, 1);
    colliders.splice(colliders.indexOf(collider), 1);
    removeFromGrid(colliderGrid, collider);
  }

  function addAABBCollider(x, y, z, w, h, d, meta = {}) {
    const c = {
      cid: nextColliderId++,
      isOBB: false,
      minX: x - w * 0.5,
      maxX: x + w * 0.5,
      minZ: z - d * 0.5,
      maxZ: z + d * 0.5,
      minY: y - h * 0.5,
      maxY: y + h * 0.5,
      kind: meta.kind || 'box',
      vaultable: meta.vaultable !== false,
      visited: 0
    };
    colliders.push(c);
    insertIntoGrid(colliderGrid, c);
    return c;
  }

  function createMovingPlatform(root, kind, positionAt) {
    positionAt(root.position, 0);
    const platform = { root, kind, positionAt, bodies: [], dx: 0, dy: 0, dz: 0 };
    movingPlatforms.push(platform);
    return platform;
  }

  function addMovingPlatformCollider(platform, x, y, z, w, h, d) {
    const pos = platform.root.position;
    platform.bodies.push(addAABBCollider(pos.x + x, pos.y + y, pos.z + z, w, h, d,
      { kind: platform.kind, vaultable: false }));
  }

  function updateMovingPlatforms(t) {
    for (const platform of movingPlatforms) {
      const pos = platform.root.position;
      const previousX = pos.x, previousY = pos.y, previousZ = pos.z;
      platform.positionAt(pos, t);
      const dx = platform.dx = pos.x - previousX;
      const dy = platform.dy = pos.y - previousY;
      const dz = platform.dz = pos.z - previousZ;
      if (!dx && !dy && !dz) continue;
      for (const body of platform.bodies) {
        if (dx || dz) removeFromGrid(colliderGrid, body);
        body.minX += dx; body.maxX += dx;
        body.minY += dy; body.maxY += dy;
        body.minZ += dz; body.maxZ += dz;
        if (dx || dz) insertIntoGrid(colliderGrid, body);
      }
    }
  }

  function carryPlatformRider(pos, footOffset) {
    const feet = pos.y - footOffset;
    for (const { bodies, dx, dy, dz } of movingPlatforms) {
      if (!dx && !dy && !dz) continue;
      for (const body of bodies) {
        if (Math.abs(feet - (body.maxY - dy)) > 0.08 ||
          pos.x < body.minX - dx || pos.x > body.maxX - dx ||
          pos.z < body.minZ - dz || pos.z > body.maxZ - dz) continue;
        pos.x += dx; pos.y += dy; pos.z += dz;
        return true;
      }
    }
    return false;
  }

  function addSurfaceBox(x, y, z, w, h, d, rotY = 0, meta = {}) {
    const halfW = w * 0.5;
    const halfD = d * 0.5;
    const minY = y - h * 0.5;
    const maxY = y + h * 0.5;
    let s;
    if (Math.abs(rotY) >= 0.001) {
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const worldHalfX = halfW * Math.abs(cosY) + halfD * Math.abs(sinY);
      const worldHalfZ = halfW * Math.abs(sinY) + halfD * Math.abs(cosY);
      s = {
        cid: nextColliderId++,
        isOBB: true,
        cx: x, cz: z,
        halfW, halfD,
        rotY, cosY, sinY,
        minX: x - worldHalfX,
        maxX: x + worldHalfX,
        minZ: z - worldHalfZ,
        maxZ: z + worldHalfZ,
        minY, maxY,
        kind: meta.kind || 'surface',
        visited: 0
      };
    } else {
      s = {
        cid: nextColliderId++,
        isOBB: false,
        minX: x - halfW, maxX: x + halfW,
        minZ: z - halfD, maxZ: z + halfD,
        minY, maxY,
        kind: meta.kind || 'surface',
        visited: 0
      };
    }
    surfaces.push(s);
    insertIntoGrid(surfaceGrid, s);
    return s;
  }

  function addRoundSurface(x, y, z, diameter, height, kind) {
    const surface = addSurfaceBox(x, y, z, diameter, height, diameter, 0, { kind });
    surface.cx = x;
    surface.cz = z;
    surface.radius = diameter * 0.5;
  }

  function registerBridgeFootprint(cx, cz, halfW, halfD, rotY = 0) {
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    bridges.push({
      cx, cz, halfW, halfD, rotY, cosY, sinY,
      minX: cx - (halfW * Math.abs(cosY) + halfD * Math.abs(sinY)),
      maxX: cx + (halfW * Math.abs(cosY) + halfD * Math.abs(sinY)),
      minZ: cz - (halfW * Math.abs(sinY) + halfD * Math.abs(cosY)),
      maxZ: cz + (halfW * Math.abs(sinY) + halfD * Math.abs(cosY))
    });
  }

  // ---- Instanced Primitive Pool (high-performance rendering) ----
  const boxSources = new Map();
  const cylSources = new Map();
  const sphSources = new Map();

  function createPrimitive(shape, name) {
    if (shape === 'box') return BABYLON.MeshBuilder.CreateBox(name, { size: 1 }, scene);
    if (shape === 'cyl') return BABYLON.MeshBuilder.CreateCylinder(name, { diameter: 1, height: 1, tessellation: 10 }, scene);
    return BABYLON.MeshBuilder.CreateSphere(name, { diameter: 1, segments: 8 }, scene);
  }

  function getSource(map, shape, material) {
    const key = material.name;
    let src = map.get(key);
    if (!src) {
      src = createPrimitive(shape, `src_${shape[0]}_${key}`);
      src.material = material;
      src.isVisible = false;
      src.isPickable = false;
      src.setEnabled(false);
      src.doNotSyncBoundingInfo = true;
      src.freezeWorldMatrix();
      map.set(key, src);
    }
    return src;
  }

  // ---- Spatial Chunking Pool (160m x 160m streaming chunks for 4x DC) ----
  const CHUNK_SIZE = 160;
  // Distance rings for outer streaming. Generation order is still front-biased;
  // enable/disable stays omnidirectional so set dressing doesn't vanish behind you.
  const chunkRadii = [320, 390, 460, 520];
  const chunks = new Map();
  const megaBatches = new Map();
  let megaBatchIndex = 0;
  const _thinNoop = () => {};
  let chunkingActive = false;
  let batchCityBuildings = false;
  let lastChunkViewX = Infinity;
  let lastChunkViewZ = Infinity;
  let lastChunkRadius = 0;
  let chunkRadius = 0;
  let pendingOuterChunks = [];
  let chunkViewFx = 0;
  let chunkViewFz = 1;
  let fadeFrame = 0;

  function registerChunkMesh(mesh, x, z, fade = false) {
    if (!chunkingActive) return;
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const k = `${cx},${cz}`;
    let ch = chunks.get(k);
    if (!ch) {
      ch = { cx, cz, x: (cx + 0.5) * CHUNK_SIZE, z: (cz + 0.5) * CHUNK_SIZE, meshes: [], fadingMeshes: [], active: true };
      chunks.set(k, ch);
    }
    ch.meshes.push(mesh);
    if (fade) ch.fadingMeshes.push(mesh);
    if (!ch.active) mesh.setEnabled(false);
  }

  function chunkHash(s, cx, cz) {
    let h = (s | 0) ^ Math.imul(cx | 0, 374761393) ^ Math.imul(cz | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }

  function isCoreChunk(cx, cz) {
    // Chunks that already received authored meshes during build stay locked.
    // Empty in-bounds cells may stream neighborhood fill (was: entire WORLD_BOUNDS
    // treated as core, so Dupont/Navy Yard/Capitol flanks stayed blank plates).
    const k = `${cx},${cz}`;
    if (chunks.has(k)) return true;
    const midX = (cx + 0.5) * CHUNK_SIZE;
    const midZ = (cz + 0.5) * CHUNK_SIZE;
    // Protect National Mall corridor + Reflecting Pool (mall now extends toward Capitol ~600)
    if (Math.abs(midZ) < 170 && midX > -720 && midX < 640) return true;
    // Protect Potomac water band
    const potZ = getPotomacCenterZ(midX);
    if (Math.abs(midZ - potZ) < getPotomacHalfWidth(midX) + 48) return true;
    // Protect Anacostia water band
    if (Math.abs(midX - getAnacostiaCenterX(midZ)) < getAnacostiaHalfWidth(midZ) + 40) return true;
    // Protect Rock Creek corridor
    if (isInRockCreek(midX, midZ, 28)) return true;
    // Protect Tidal Basin
    if (Math.hypot(midX - TIDAL_BASIN.x, midZ - TIDAL_BASIN.z) < TIDAL_BASIN.radius + 60) return true;
    // Protect landmark plazas
    for (let i = 0; i < LANDMARKS.length; i++) {
      const lm = LANDMARKS[i];
      if (Math.hypot(midX - lm.x, midZ - lm.z) < 95) return true;
    }
    // Protect traffic circle interiors
    for (let i = 0; i < CIRCLES.length; i++) {
      const c = CIRCLES[i];
      if (Math.hypot(midX - c.x, midZ - c.z) < c.outerR + 40) return true;
    }
    // Gameplay POIs are built with chunking off (never registered); block procedural
    // outer fill from spawning duplicate blocks on garages, kiosks, shards, safehouses.
    for (let i = 0; i < GARAGES.length; i++) {
      const p = GARAGES[i];
      if (Math.hypot(midX - p.x, midZ - p.z) < 88) return true;
    }
    for (let i = 0; i < KIOSKS.length; i++) {
      const p = KIOSKS[i];
      if (Math.hypot(midX - p.x, midZ - p.z) < 56) return true;
    }
    for (let i = 0; i < LORE_SHARDS.length; i++) {
      const p = LORE_SHARDS[i];
      if (Math.hypot(midX - p.x, midZ - p.z) < 48) return true;
    }
    for (let i = 0; i < SAFEHOUSES.length; i++) {
      const p = SAFEHOUSES[i];
      if (Math.hypot(midX - p.x, midZ - p.z) < 72) return true;
    }
    for (let i = 0; i < GROCERY_STORES.length; i++) {
      const p = GROCERY_STORES[i];
      if (Math.hypot(midX - p.x, midZ - p.z) < 72) return true;
    }
    return false;
  }

  function chunkIntersectsWorld(cx, cz) {
    const x0 = cx * CHUNK_SIZE;
    const z0 = cz * CHUNK_SIZE;
    const x1 = x0 + CHUNK_SIZE;
    const z1 = z0 + CHUNK_SIZE;
    return x1 >= WORLD_BOUNDS.minX && x0 <= WORLD_BOUNDS.maxX &&
      z1 >= WORLD_BOUNDS.minZ && z0 <= WORLD_BOUNDS.maxZ;
  }

  function generateOuterChunk(cx, cz, viewX, viewZ, radius) {
    const k = `${cx},${cz}`;
    const x0 = cx * CHUNK_SIZE;
    const z0 = cz * CHUNK_SIZE;
    const midX = x0 + CHUNK_SIZE * 0.5;
    const midZ = z0 + CHUNK_SIZE * 0.5;
    const crand = mulberry32(chunkHash(seed, cx, cz));
    const meshes = [];
    const ch = { cx, cz, x: midX, z: midZ, meshes, fadingMeshes: meshes, colliders: [], lawns: [], active: true, isOuter: true };
    const box = (material, x, y, z, w, h, d) => {
      if (material === M.grass) ch.lawns.push({ x, z, w, d });
      // Always drape onto the heightfield — roads used to stay at y≈0 and
      // vanish under rolling terrain (or z-fight the mesh at the seams).
      const groundY = terrainHeight(x, z) || 0;
      if (!blocksRoad(x, y, z, w, h, d)) pushMegaThin('box', material, x, y + groundY, z, w, h, d);
    };
    const sphere = (material, x, y, z, w, h, d) => {
      if (!blocksRoad(x, y, z, w, h, d)) pushMegaThin('sph', material, x, y + terrainHeight(x, z), z, w, h, d);
    };
    const solidBox = (material, x, y, z, w, h, d, kind, vaultable = false) => {
      if (blocksRoad(x, y, z, w, h, d)) return;
      const groundY = terrainHeight(x, z);
      box(material, x, y, z, w, h, d);
      ch.colliders.push(addAABBCollider(x, y + groundY, z, w, h, d, { kind, vaultable }));
    };
    const solidCyl = (material, x, y, z, diam, h, kind, vaultable = false) => {
      if (blocksRoad(x, y, z, diam, h, diam)) return;
      const groundY = terrainHeight(x, z);
      pushMegaThin('cyl', material, x, y + groundY, z, diam, h, diam);
      ch.colliders.push(addAABBCollider(x, y + groundY, z, diam, h, diam, { kind, vaultable }));
    };

    // Ground & cross avenues
    box(M.ground, midX, -0.05, midZ, CHUNK_SIZE, 0.08, CHUNK_SIZE);
    box(M.sidewalk, midX, 0.05, midZ, CHUNK_SIZE, 0.12, 16);
    box(M.asphalt, midX, 0.11, midZ, CHUNK_SIZE, 0.12, 12);
    box(M.sidewalk, midX, 0.05, midZ, 16, 0.12, CHUNK_SIZE);
    box(M.asphalt, midX, 0.11, midZ, 12, 0.12, CHUNK_SIZE);

    // 4 quadrants: DC neoclassical blocks, brick rowhouses, or pocket parks (+ street clutter)
    const qOff = CHUNK_SIZE * 0.25;
    const quads = [
      [midX - qOff, midZ - qOff],
      [midX + qOff, midZ - qOff],
      [midX - qOff, midZ + qOff],
      [midX + qOff, midZ + qOff]
    ];
    const chunkOnWater = isWaterAt(midX, midZ).inWater;
    for (const [qx, qz] of quads) {
      if (isWaterAt(qx, qz).inWater) {
        if (chunkOnWater) {
          box(M.sidewalk, qx, 0.08, qz, 28, 0.14, 28);
          solidCyl(M.steel, qx - 8, 3.2, qz, 0.22, 6.4, 'streetlight');
          box(M.lampGlow, qx - 8, 6.5, qz, 0.55, 0.18, 0.55);
        }
        continue;
      }
      const roll = crand();
      if (roll < 0.22) {
        // Pocket Park with trees / cherry blossoms
        box(M.grass, qx, 0.04, qz, 54, 0.08, 54);
        const isBlossom = crand() < 0.35;
        for (let t = 0; t < 7; t++) {
          const tx = qx + (crand() - 0.5) * 38;
          const tz = qz + (crand() - 0.5) * 38;
          solidCyl(M.trunk, tx, 2.2, tz, 0.5, 4.4, 'tree');
          sphere(isBlossom ? M.blossom : M.foliage, tx, 5.2, tz, 4.5, 3.6, 4.5);
        }
        for (let b = 0; b < 3; b++) {
          const bx = qx + (crand() - 0.5) * 30;
          const bz = qz + (crand() - 0.5) * 30;
          solidBox(M.steel, bx, 0.4, bz, 2.4, 0.8, 0.7, 'bench', true);
          solidBox(M.marbleDark, bx + 3.5, 0.4, bz, 1.6, 0.8, 1.0, 'planter', true);
          sphere(M.foliage, bx + 3.5, 1.0, bz, 1.3, 0.8, 1.3);
        }
      } else if (roll < 0.58) {
        // DC Brick Rowhouses with stoops, awnings, and alley clutter
        for (const rx of [-15, 15]) {
          for (const rz of [-14, 14]) {
            const h = 10 + crand() * 10;
            if (overlapsDrivableRoad(qx + rx, qz + rz, 22, 22, 0, ROAD_PROP_MARGIN)) continue;
            solidBox(M.brickNeo, qx + rx, h * 0.5, qz + rz, 20, h, 20, 'building');
            solidBox(M.marbleDark, qx + rx, h + 0.6, qz + rz, 21, 1.2, 21, 'roof');
            box(M.glassDark, qx + rx, 1.6, qz + rz + 10.2, 3.2, 2.8, 0.3);
            box(M.neonPink, qx + rx, 3.2, qz + rz + 10.4, 4.0, 0.2, 0.2);
            box(M.winGold, qx + rx, h * 0.55, qz + rz + 10.15, 14, 1.0, 0.2);
          }
        }
        solidBox(M.concrete, qx, 0.55, qz, 1.4, 1.1, 1.4, 'planter', true);
        solidBox(M.steel, qx + 4, 0.5, qz - 3, 0.7, 1.0, 0.7, 'bollard', true);
      } else {
        // Neoclassical Federal / Office Building with facade bands & plaza props
        const h = 16 + crand() * 26;
        const w = 36 + crand() * 14;
        const d = 36 + crand() * 14;
        const matBody = crand() < 0.6 ? M.marble : M.concrete;
        if (overlapsDrivableRoad(qx, qz, w + 2, d + 2, 0, ROAD_PROP_MARGIN)) continue;
        solidBox(matBody, qx, h * 0.5, qz, w, h, d, 'building');
        solidBox(M.marbleDark, qx, h + 1.0, qz, w + 1.5, 2.0, d + 1.5, 'roof');
        box(M.neonCyan, qx, h + 2.2, qz, w * 0.7, 0.4, d * 0.7);
        for (let band = 1; band <= 3; band++) {
          box(M.winCyan, qx, 4 + band * (h / 5), qz + d * 0.5 + 0.15, w * 0.7, 1.0, 0.2);
        }
        solidBox(M.steel, qx - w * 0.35, 0.4, qz - d * 0.55, 2.4, 0.8, 0.7, 'bench', true);
        box(M.holoBlue, qx + w * 0.4, 2.2, qz - d * 0.55, 1.2, 1.6, 0.12);
      }
      // Corner streetlight + curb clutter
      solidCyl(M.steel, qx - 24, 3.5, qz - 24, 0.25, 7.0, 'streetlight');
      box(M.lampGlow, qx - 24, 7.1, qz - 24, 0.7, 0.2, 0.7);
      solidCyl(M.neonOrange, qx - 20, 0.45, qz - 24, 0.35, 0.9, 'bollard', true);
      solidBox(M.steel, qx - 24, 0.55, qz - 20, 0.65, 1.1, 0.65, 'bollard', true);
      solidBox(M.marbleDark, qx - 18, 0.4, qz - 18, 1.5, 0.8, 1.0, 'planter', true);
      sphere(M.foliage, qx - 18, 1.0, qz - 18, 1.2, 0.8, 1.2);
    }

    flushMegaThinInstances((mesh) => meshes.push(mesh));
    fadeChunk(ch, (midX - viewX) ** 2 + (midZ - viewZ) ** 2, radius);
    chunks.set(k, ch);
  }

  function fadeChunk(chunk, distanceSq, radius) {
    if (!chunk.active || !chunk.fadingMeshes.length) return;
    const edge = Math.max(0, Math.min(1, (radius - Math.sqrt(distanceSq)) / 150));
    const opacity = edge * edge * (3 - 2 * edge);
    for (const mesh of chunk.fadingMeshes) {
      if (Math.abs((mesh.visibility || 0) - opacity) > 0.04) mesh.visibility = opacity;
      if (mesh.isEnabled() !== (opacity > 0.01)) mesh.setEnabled(opacity > 0.01);
    }
  }

  // Never freezeActiveMeshes while streaming — a frozen active list ignores
  // later setEnabled(true) on cars/set-dressing (looked like "water shows more"
  // because swimming bounced the freeze arm more often).
  function bumpActiveList() {
    if (scene.isActiveMeshesFrozen) {
      try { scene.unfreezeActiveMeshes(); } catch { /* ignore */ }
    }
  }

  let hasChunksToUnload = false;
  function updateChunks(view, detail, dt) {
    const vx = view.x || 0;
    const vz = view.z || 0;
    const fx = Number.isFinite(view.fx) ? view.fx : chunkViewFx;
    const fz = Number.isFinite(view.fz) ? view.fz : chunkViewFz;
    chunkViewFx = fx;
    chunkViewFz = fz;
    fadeFrame = (fadeFrame + 1) & 3;

    const desiredRadius = chunkRadii[detail] ?? chunkRadii[0];
    const radiusStep = 64 * dt;
    chunkRadius = chunkRadius
      ? chunkRadius + Math.max(-radiusStep, Math.min(radiusStep, desiredRadius - chunkRadius))
      : desiredRadius;
    const baseRadius = Math.round(chunkRadius / 8) * 8;
    const dxv = vx - lastChunkViewX;
    const dzv = vz - lastChunkViewZ;

    // Steady cruise: only stream the next pending chunk (front-biased queue).
    if (!hasChunksToUnload && baseRadius === lastChunkRadius && dxv * dxv + dzv * dzv < 64) {
      const next = pendingOuterChunks.pop();
      if (next) {
        generateOuterChunk(next.cx, next.cz, vx, vz, baseRadius);
        bumpActiveList();
      }
      return;
    }
    lastChunkViewX = vx;
    lastChunkViewZ = vz;
    lastChunkRadius = baseRadius;

    const onSq = baseRadius * baseRadius;
    const offSq = (baseRadius + 60) * (baseRadius + 60);
    const unloadSq = (baseRadius + 220) * (baseRadius + 220);

    // Front-first generation only — every in-range cell still streams eventually.
    pendingOuterChunks = [];
    const cRad = Math.ceil(baseRadius / CHUNK_SIZE);
    const vcx = Math.floor(vx / CHUNK_SIZE);
    const vcz = Math.floor(vz / CHUNK_SIZE);
    for (let cx = vcx - cRad; cx <= vcx + cRad; cx++) {
      for (let cz = vcz - cRad; cz <= vcz + cRad; cz++) {
        const k = `${cx},${cz}`;
        if (!chunkIntersectsWorld(cx, cz)) continue;
        if (chunks.has(k) || isCoreChunk(cx, cz)) continue;
        const midX = (cx + 0.5) * CHUNK_SIZE;
        const midZ = (cz + 0.5) * CHUNK_SIZE;
        const dSq = (midX - vx) * (midX - vx) + (midZ - vz) * (midZ - vz);
        if (dSq > onSq) continue;
        const facing = facingDot(vx, vz, fx, fz, midX, midZ);
        pendingOuterChunks.push({
          cx, cz, dSq,
          score: streamPriority(dSq, facing),
        });
      }
    }
    pendingOuterChunks.sort((a, b) => b.score - a.score);
    const next = pendingOuterChunks.pop();
    if (next) {
      generateOuterChunk(next.cx, next.cz, vx, vz, baseRadius);
      bumpActiveList();
    }

    let changed = false;
    const removedColliders = new Set();
    let unloadedChunk = false;
    let toggles = 0;
    const MAX_TOGGLES = 12;
    hasChunksToUnload = false;
    for (const [k, ch] of chunks.entries()) {
      const dx = ch.x - vx;
      const dz = ch.z - vz;
      const dSq = dx * dx + dz * dz;

      if (ch.isOuter && dSq > unloadSq && unloadedChunk) hasChunksToUnload = true;
      if (ch.isOuter && dSq > unloadSq && !unloadedChunk) {
        unloadedChunk = true;
        for (let i = 0; i < ch.meshes.length; i++) ch.meshes[i].dispose();
        for (const collider of ch.colliders) removedColliders.add(collider);
        chunks.delete(k);
        changed = true;
        continue;
      }

      // Omnidirectional show/hide — set dressing must stay up beside/behind you.
      if (ch.active && dSq > offSq) {
        if (toggles >= MAX_TOGGLES) { hasChunksToUnload = true; continue; }
        toggles++;
        ch.active = false;
        for (let i = 0; i < ch.meshes.length; i++) ch.meshes[i].setEnabled(false);
        changed = true;
      } else if (!ch.active && dSq < onSq) {
        if (toggles >= MAX_TOGGLES) { hasChunksToUnload = true; continue; }
        toggles++;
        ch.active = true;
        for (let i = 0; i < ch.meshes.length; i++) ch.meshes[i].setEnabled(true);
        changed = true;
      }
      if (fadeFrame === 0) fadeChunk(ch, dSq, baseRadius);
    }
    if (removedColliders.size) removeChunkColliders(removedColliders);
    if (changed) bumpActiveList();
  }

  const landscapedGround = [];
  let instCount = 0;
  function addBox(material, x, y, z, w, h, d, rotY = 0, collide = false, meta = {}) {
    if (material === M.grass || material === M.blossomGround) landscapedGround.push({ x, z, w, d });
    if (collide) {
      if (Math.abs(rotY) >= 0.001) {
        addOBB(x, z, w * 0.5, d * 0.5, rotY, y - h * 0.5, y + h * 0.5, meta);
      } else {
        addAABBCollider(x, y, z, w, h, d, meta);
      }
    }
    if (batchCityBuildings) return pushMegaThin('box', material, x, y, z, w, h, d, rotY, !!meta.skyline);
    const m = getSource(boxSources, 'box', material).createInstance('b' + (instCount++));
    m.position.set(x, y, z);
    m.scaling.set(w, h, d);
    if (rotY) m.rotation.y = rotY;
    m.isPickable = false;
    m.freezeWorldMatrix();
    if (!meta.skyline) registerChunkMesh(m, x, z);
    return m;
  }

  function addCyl(material, x, y, z, diam, h, collide = false, meta = {}) {
    const m = getSource(cylSources, 'cyl', material).createInstance('c' + (instCount++));
    m.position.set(x, y, z);
    m.scaling.set(diam, h, diam);
    m.isPickable = false;
    m.freezeWorldMatrix();
    registerChunkMesh(m, x, z);
    if (collide) {
      addAABBCollider(x, y, z, diam, h, diam, meta);
    }
    return m;
  }

  function addSphere(material, x, y, z, sx, sy, sz) {
    const m = getSource(sphSources, 'sph', material).createInstance('s' + (instCount++));
    m.position.set(x, y, z);
    m.scaling.set(sx, sy, sz);
    m.isPickable = false;
    m.freezeWorldMatrix();
    registerChunkMesh(m, x, z);
    return m;
  }

  function addDynBox(material, parent, x, y, z, w, h, d, rotY = 0, rotX = 0, rotZ = 0) {
    const m = getSource(boxSources, 'box', material).createInstance('db' + (instCount++));
    m.position.set(x, y, z);
    m.scaling.set(w, h, d);
    if (rotY) m.rotation.y = rotY;
    if (rotX) m.rotation.x = rotX;
    if (rotZ) m.rotation.z = rotZ;
    m.isPickable = false;
    m.parent = parent;
    return m;
  }

  function addDynCyl(material, parent, x, y, z, diam, h, rotX = 0, rotZ = 0) {
    const m = getSource(cylSources, 'cyl', material).createInstance('dc' + (instCount++));
    m.position.set(x, y, z);
    m.scaling.set(diam, h, diam);
    if (rotX) m.rotation.x = rotX;
    if (rotZ) m.rotation.z = rotZ;
    m.isPickable = false;
    m.parent = parent;
    return m;
  }

  // ---- 1. Base Ground, Distinct Biome Plates & Curved Water Bodies (4x Massive DC) ----
  // Biome plates + base ground sit well below the draped terrain mesh (buildTerrainHills).
  // Keeping them near y≈0 used to z-fight the heightfield wherever terrainHeight≈0–0.4.
  // landscapedGround still records footprints for soft/hard footstep queries.
  const baseGround = BABYLON.MeshBuilder.CreateGround('base-ground', { width: 2050, height: 1900 }, scene);
  baseGround.material = M.ground;
  baseGround.position.set(0, -2.4, 0);
  baseGround.isPickable = false;
  baseGround.freezeWorldMatrix();
  try { baseGround.isVisible = false; } catch { /* optional */ }

  // Distinct ground plates for each 2847 biome (condensed Neo-DC, clear of rivers & Reflecting Pool)
  // Buried under the heightfield — footprint-only for soft ground; not rendered.
  const BIOME_PLATE_Y = -2.2;
  // (1) Eco-Mall & Executive Quarter Lawns — mall soft-extends toward Capitol (~600)
  addBox(M.grass, -50, BIOME_PLATE_Y, 0, 1300, 0.07, 272);
  addBox(M.grass, -68, BIOME_PLATE_Y, 312, 264, 0.07, 272);
  // (2) Capitol Marble Plaza (seam softens where mall maxX meets capitol minX ≈ 600)
  addBox(M.capitolPlaza, 760, BIOME_PLATE_Y, 0, 320, 0.07, 368);
  // (3) K Street / Logan / U Street Neon Arcology (no longer swallows all of NE)
  addBox(M.arcologyFloor, 244, BIOME_PLATE_Y, 556, 312, 0.07, 168);
  addBox(M.arcologyFloor, 244, BIOME_PLATE_Y, 700, 312, 0.07, 120);
  addBox(M.arcologyFloor, 244, BIOME_PLATE_Y, 810, 312, 0.07, 100);
  // (3b) NoMa + Northeast plates
  addBox(M.concrete, 550, BIOME_PLATE_Y, 586, 300, 0.07, 228);
  addBox(M.concrete, 660, BIOME_PLATE_Y, 780, 520, 0.07, 160);
  // (4) Georgetown Canal Quarter Cobblestone
  addBox(M.cobble, -684, BIOME_PLATE_Y, 504, 472, 0.07, 704);
  // (4b) Rock Creek Park lawn strip
  addBox(M.grass, ROCK_CREEK.x, BIOME_PLATE_Y, (ROCK_CREEK.z0 + ROCK_CREEK.z1) * 0.5, ROCK_CREEK.halfW * 2 + 18, 0.06, ROCK_CREEK.z1 - ROCK_CREEK.z0);
  // (5) Tidal Basin Blossom Bio-Dome Promenade (north of curved Potomac)
  addBox(M.blossomGround, TIDAL_BASIN.x, BIOME_PLATE_Y, TIDAL_BASIN.z + 16, 480, 0.07, 240);
  // (6) Neo-Pentagon Fortified Defense Deck (south of South Bank Pkwy)
  addBox(M.armorDeck, -488, BIOME_PLATE_Y, -700, 800, 0.07, 304);
  // (7) Pad 420 Spaceport Blast Concrete
  addBox(M.blastPad, 512, BIOME_PLATE_Y, -672, 784, 0.07, 352);

  // (8) 3D terrain hills ringing the flat monumental core (analytic height
  // field + instanced dome meshes; ground queries ride them automatically).
  buildTerrainHills({ BABYLON, scene, M, addSphere, addCyl, addAABBCollider });

  // Reflecting Pool (driven by REFLECTING_POOL from city-data.js)
  {
    const rpW = REFLECTING_POOL.x1 - REFLECTING_POOL.x0;
    const rpD = REFLECTING_POOL.z1 - REFLECTING_POOL.z0;
    const rpCx = (REFLECTING_POOL.x0 + REFLECTING_POOL.x1) * 0.5;
    const rpCz = (REFLECTING_POOL.z0 + REFLECTING_POOL.z1) * 0.5;
    addBox(M.marbleDark, rpCx, 0.055, rpCz, rpW + 8, 0.13, rpD + 4);
    addBox(M.water, rpCx, 0.11, rpCz, rpW, 0.12, rpD);
    addBox(M.neonCyan, rpCx, 0.16, rpCz + rpD * 0.5 + 0.8, rpW, 0.08, 0.5);
    addBox(M.neonCyan, rpCx, 0.16, rpCz - rpD * 0.5 - 0.8, rpW, 0.08, 0.5);
  }

  // Tidal Basin circular water body + Jefferson Bio-Dome island causeway
  addCyl(M.marbleDark, TIDAL_BASIN.x, 0.05, TIDAL_BASIN.z, TIDAL_BASIN.radius * 2 + 8, 0.12);
  addCyl(M.water, TIDAL_BASIN.x, 0.10, TIDAL_BASIN.z, TIDAL_BASIN.radius * 2, 0.12);
  // North-side pedestrian causeway across Tidal Basin to Jefferson Rotunda
  {
    const causewayZ = (TIDAL_BASIN.z + TIDAL_BASIN.islandZ) * 0.5 + 28;
    const causewayLen = Math.max(40, TIDAL_BASIN.radius * 1.15);
    addBox(M.marbleDark, TIDAL_BASIN.x, 0.22, causewayZ, 12, 0.36, causewayLen);
    addSurfaceBox(TIDAL_BASIN.x, 0.22, causewayZ, 12, 0.36, causewayLen, 0, { kind: 'bridge' });
    registerBridgeFootprint(TIDAL_BASIN.x, causewayZ, 6.5, causewayLen * 0.5 + 2, 0);
  }

  // Georgetown Canal + vaultable stone parapets + 4 footbridges
  {
    const cLen = GEORGETOWN_CANAL.x1 - GEORGETOWN_CANAL.x0;
    const cCx = (GEORGETOWN_CANAL.x0 + GEORGETOWN_CANAL.x1) * 0.5;
    addBox(M.marbleDark, cCx, 0.04, GEORGETOWN_CANAL.z, cLen + 4, 0.12, GEORGETOWN_CANAL.halfW * 2 + 2.4);
    addBox(M.water, cCx, 0.09, GEORGETOWN_CANAL.z, cLen, 0.14, GEORGETOWN_CANAL.halfW * 2);
    const canalBridgeCount = 4;
    for (let i = 0; i < canalBridgeCount; i++) {
      const bx = GEORGETOWN_CANAL.x0 + cLen * ((i + 0.5) / canalBridgeCount);
      addBox(M.brickNeo, bx, 0.28, GEORGETOWN_CANAL.z, 7.5, 0.32, GEORGETOWN_CANAL.halfW * 2 + 3.2);
      addSurfaceBox(bx, 0.28, GEORGETOWN_CANAL.z, 7.5, 0.32, GEORGETOWN_CANAL.halfW * 2 + 3.2, 0, { kind: 'bridge' });
      registerBridgeFootprint(bx, GEORGETOWN_CANAL.z, 4.0, GEORGETOWN_CANAL.halfW + 1.8, 0);
      addBox(M.neonPink, bx - 3.5, 0.72, GEORGETOWN_CANAL.z, 0.3, 0.65, GEORGETOWN_CANAL.halfW * 2 + 3.2, 0, true, { kind: 'railing', vaultable: true });
      addBox(M.neonPink, bx + 3.5, 0.72, GEORGETOWN_CANAL.z, 0.3, 0.65, GEORGETOWN_CANAL.halfW * 2 + 3.2, 0, true, { kind: 'railing', vaultable: true });
    }
  }

  // Curved Potomac River (64 chained rotated segments along POTOMAC_CURVE + segmented vaultable seawalls)
  const bridgeRoads = ROADS.filter(r => r.bridgeZ);
  const nearBridgeX = (x) => {
    for (let i = 0; i < bridgeRoads.length; i++) {
      const br = bridgeRoads[i];
      const bx = (br.x1 + br.x2) * 0.5;
      if (Math.abs(x - bx) <= (br.width * 0.5 + 8)) return true;
    }
    return false;
  };
  {
    const segCount = 64;
    const xStart = -960;
    const xEnd = 960;
    const step = (xEnd - xStart) / segCount;
    for (let i = 0; i < segCount; i++) {
      const x0 = xStart + i * step;
      const x1 = x0 + step;
      const z0 = getPotomacCenterZ(x0);
      const z1 = getPotomacCenterZ(x1);
      const xm = (x0 + x1) * 0.5;
      const zm = (z0 + z1) * 0.5;
      const hw = getPotomacHalfWidth(xm);
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz) + 4.0;
      const rotY = Math.atan2(dx, dz) - Math.PI * 0.5;

      // Water slab aligned along curve tangent
      addBox(M.water, xm, -0.01, zm, len, 0.18, hw * 2, rotY, false);

      // Segmented vaultable seawalls on both riverbanks (leaving gaps where bridges cross!)
      if (!nearBridgeX(xm)) {
        const nx = -dz / Math.hypot(dx, dz);
        const nz = dx / Math.hypot(dx, dz);
        for (const side of [-1, 1]) {
          const sx = xm + nx * side * (hw + 1.0);
          const sz = zm + nz * side * (hw + 1.0);
          addBox(M.concrete, sx, 0.375, sz, len * 0.94, 0.75, 1.5, rotY, true, { kind: 'seawall', vaultable: true });
          addBox(M.neonCyan, sx, 0.78, sz, len * 0.94, 0.12, 0.3, rotY, false);
        }
      }
    }
  }

  // Anacostia River (N→S then SW into Potomac at Navy Yard) — second water curve for SE waterfront read.
  {
    const segCount = 40;
    const zStart = ANACOSTIA_CURVE[0].z;
    const zEnd = ANACOSTIA_CURVE[ANACOSTIA_CURVE.length - 1].z;
    const step = (zEnd - zStart) / segCount;
    for (let i = 0; i < segCount; i++) {
      const z0 = zStart + i * step;
      const z1 = z0 + step;
      const x0 = getAnacostiaCenterX(z0);
      const x1 = getAnacostiaCenterX(z1);
      const xm = (x0 + x1) * 0.5;
      const zm = (z0 + z1) * 0.5;
      const hw = getAnacostiaHalfWidth(zm);
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz) + 3.0;
      const rotY = Math.atan2(dx, dz) - Math.PI * 0.5;
      addBox(M.water, xm, -0.01, zm, len, 0.16, hw * 2, rotY, false);
      if (!nearBridgeX(xm)) {
        const nx = -dz / Math.max(1e-6, Math.hypot(dx, dz));
        const nz = dx / Math.max(1e-6, Math.hypot(dx, dz));
        for (const side of [-1, 1]) {
          const sx = xm + nx * side * (hw + 0.9);
          const sz = zm + nz * side * (hw + 0.9);
          addBox(M.concrete, sx, 0.32, sz, len * 0.92, 0.64, 1.3, rotY, true, { kind: 'seawall', vaultable: true });
          addBox(M.neonCyan, sx, 0.68, sz, len * 0.92, 0.1, 0.26, rotY, false);
        }
      }
    }
  }

  // Rock Creek corridor — narrow N–S park water strip
  {
    const rcLen = ROCK_CREEK.z1 - ROCK_CREEK.z0;
    const rcCz = (ROCK_CREEK.z0 + ROCK_CREEK.z1) * 0.5;
    addBox(M.water, ROCK_CREEK.x, 0.02, rcCz, ROCK_CREEK.halfW * 2, 0.12, rcLen);
    addBox(M.foliage, ROCK_CREEK.x - ROCK_CREEK.halfW - 6, 0.08, rcCz, 10, 0.1, rcLen * 0.98);
    addBox(M.foliage, ROCK_CREEK.x + ROCK_CREEK.halfW + 6, 0.08, rcCz, 10, 0.1, rcLen * 0.98);
  }

  const streetlightPositions = [];

  if (previewSection && recordSection('terrain')) return { previewMeshes, detailReady: Promise.resolve() };
  // ---- 2. Road Network (Orthogonal + Diagonal Avenues), Bridges & Traffic Circles ----
  const isPointInAnyCircle = (px, pz, margin = 0) => {
    for (const c of CIRCLES) {
      if (Math.hypot(px - c.x, pz - c.z) < c.outerR + margin) return true;
    }
    return false;
  };

  for (const r of ROADS) {
    const dx = r.x2 - r.x1;
    const dz = r.z2 - r.z1;
    const len = Math.hypot(dx, dz);
    const cx = (r.x1 + r.x2) * 0.5;
    const cz = (r.z1 + r.z2) * 0.5;
    const isDiag = r.type === 'diagonal';
    const rotY = Math.atan2(dx, dz); // local +Z points along road vector (dx, dz)
    // Drape sidewalk/asphalt onto the heightfield in short segments. A single
    // flat slab at y≈0.11 used to sit under rolling terrain (cars drove on
    // invisible green hills with buried grey roads).
    const ySide0 = isDiag ? 0.055 : 0.050;
    const yAsph0 = isDiag ? 0.118 : 0.110;
    const yDash0 = isDiag ? 0.188 : 0.180;
    const SEG = 18;
    const segs = Math.max(1, Math.ceil(len / SEG));
    const segLen = len / segs;
    for (let s = 0; s < segs; s++) {
      const t = (s + 0.5) / segs;
      const sx = r.x1 + dx * t;
      const sz = r.z1 + dz * t;
      const lift = terrainHeight(sx, sz) || 0;
      addBox(M.sidewalk, sx, ySide0 + lift, sz, r.width + 4.4, 0.13, segLen + 0.35, rotY, false);
      addBox(M.asphalt, sx, yAsph0 + lift, sz, r.width, 0.12, segLen + 0.25, rotY, false);
    }

    // Center glowing lane dashes (also terrain-draped)
    const dashStep = 14;
    const count = Math.floor(len / dashStep);
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const px = r.x1 + dx * t;
      const pz = r.z1 + dz * t;
      if (isPointInAnyCircle(px, pz, 1)) continue;
      const lift = terrainHeight(px, pz) || 0;
      addBox(M.laneDash, px, yDash0 + lift, pz, 0.35, 0.03, 5.2, rotY, false);
    }

    // Streetlamps perpendicular to road direction
    const lampStep = 36;
    const lampCount = Math.floor(len / lampStep);
    const ux = dx / len;
    const uz = dz / len;
    const perpX = uz;
    const perpZ = -ux;
    for (let i = 1; i < lampCount; i++) {
      const t = i / lampCount;
      const px = r.x1 + dx * t;
      const pz = r.z1 + dz * t;
      if (isPointInAnyCircle(px, pz, 3.5)) continue;
      const potZ = getPotomacCenterZ(px);
      const potHW = getPotomacHalfWidth(px);
      if (!r.bridgeZ && Math.abs(pz - potZ) < potHW + 3) continue;
      const off = r.width * 0.5 + 1.5;
      const side = (i % 2 === 0) ? 1 : -1;
      const lx = px + perpX * side * off;
      const lz = pz + perpZ * side * off;
      if (isPointInAnyCircle(lx, lz, 1.5)) continue;
      const lampLift = terrainHeight(lx, lz) || 0;
      addCyl(M.steel, lx, 3.6 + lampLift, lz, 0.28, 7.2);
      addBox(M.steel, lx - perpX * side * 0.9, 7.1 + lampLift, lz - perpZ * side * 0.9, 0.22, 0.22, 2.0, rotY + Math.PI * 0.5);
      const lightX = lx - perpX * side * 1.6;
      const lightZ = lz - perpZ * side * 1.6;
      addBox(M.lampGlow, lightX, 6.95 + lampLift, lightZ, 0.7, 0.16, 0.7, rotY);
      streetlightPositions.push({ x: lightX - perpX * side * 1.2, z: lightZ - perpZ * side * 1.2, rotation: rotY });
    }

    // Illuminated Cable-Stayed Bridges over curved Potomac (walkable surfaces + water exemption + vaultable guardrails)
    if (r.bridgeZ) {
      const bz = (r.bridgeZ[0] + r.bridgeZ[1]) * 0.5;
      const bLen = Math.abs(r.bridgeZ[1] - r.bridgeZ[0]) + 10;
      addBox(M.marbleDark, cx, 0.22, bz, r.width + 3, 0.34, bLen);
      addBox(M.asphalt, cx, 0.41, bz, r.width, 0.12, bLen);
      // Walkable bridge deck surface + gentle approach ramps
      addSurfaceBox(cx, 0.41, bz, r.width + 2.4, 0.12, bLen, 0, { kind: 'bridge' });
      addSurfaceBox(cx, 0.26, bz - bLen * 0.5 - 2.0, r.width + 2, 0.20, 4.0, 0, { kind: 'bridge' });
      addSurfaceBox(cx, 0.26, bz + bLen * 0.5 + 2.0, r.width + 2, 0.20, 4.0, 0, { kind: 'bridge' });
      registerBridgeFootprint(cx, bz, r.width * 0.5 + 1.8, bLen * 0.5 + 3.0, 0);

      for (const side of [-1, 1]) {
        const rx = cx + side * (r.width * 0.5 + 1.1);
        addBox(M.steel, rx, 0.98, bz, 0.45, 1.1, bLen, 0, true, { kind: 'guardrail', vaultable: true });
        addBox(M.neonCyan, rx, 1.56, bz, 0.2, 0.14, bLen);
        addBox(M.marble, rx, 9.5, bz, 1.4, 19, 1.8);
        addBox(M.neonCyan, rx, 19.2, bz, 0.6, 0.8, 0.6);
      }
      addBox(M.marble, cx, 16.5, bz, r.width + 3.2, 1.2, 1.2);
      addBox(M.neonGold, cx, 15.8, bz, r.width + 2.4, 0.25, 0.4);
    }
  }

  // L'Enfant Traffic Circles (4 circular ring roads + central monument islands)
  for (const c of CIRCLES) {
    const circleLift = terrainHeight(c.x, c.z) || 0;
    // Outer ring asphalt & sidewalk border (draped onto heightfield)
    addCyl(M.sidewalk, c.x, 0.06 + circleLift, c.z, c.outerR * 2 + 2.4, 0.12);
    addCyl(M.asphalt, c.x, 0.125 + circleLift, c.z, c.outerR * 2, 0.12);
    // Dashed orbital lane ring
    const ringSegs = 24;
    const rMid = (c.innerR + c.outerR) * 0.5;
    for (let k = 0; k < ringSegs; k++) {
      const a = (k / ringSegs) * Math.PI * 2;
      const dx = Math.cos(a) * rMid, dz = Math.sin(a) * rMid;
      const lift = terrainHeight(c.x + dx, c.z + dz) || 0;
      addBox(M.laneDash, c.x + dx, 0.195 + lift, c.z + dz, 0.35, 0.03, 2.2, -a);
    }
    if (c.id !== 'lincoln_circle') {
      // Inner monument island + vaultable low rim + 2847 monument
      addCyl(M.grass, c.x, 0.24, c.z, c.innerR * 2, 0.34, true, { kind: 'circle_island', vaultable: true });
      addCyl(M.neonCyan, c.x, 0.42, c.z, c.innerR * 2 + 0.3, 0.08);
      if (c.id === 'washington_circle') {
        addBox(M.marble, c.x, 1.4, c.z, 3.2, 2.0, 3.2, 0, true, { kind: 'monument', vaultable: false });
        addBox(M.neonGold, c.x, 3.2, c.z, 1.4, 2.2, 2.8);
        addSphere(M.neonCyan, c.x, 4.9, c.z, 1.2, 1.2, 1.2);
      } else if (c.id === 'dupont_circle') {
        addCyl(M.marbleDark, c.x, 0.9, c.z, 5.4, 1.0, true, { kind: 'fountain', vaultable: true });
        addCyl(M.water, c.x, 1.45, c.z, 4.4, 0.2);
        addCyl(M.holoBlue, c.x, 3.2, c.z, 1.1, 3.6);
        addSphere(M.neonPink, c.x, 5.3, c.z, 1.4, 1.4, 1.4);
      } else {
        addCyl(M.marble, c.x, 1.3, c.z, 3.6, 1.8, true, { kind: 'monument', vaultable: false });
        addCyl(M.steel, c.x, 3.4, c.z, 1.1, 2.6);
        addSphere(M.neonGold, c.x, 5.1, c.z, 1.3, 1.3, 1.3);
      }
    }
  }

  // Orthogonal intersection crosswalks & cycling traffic lights (skipping circle centers!)
  const signalPositions = new Set();
  const crosswalkEntries = [];
  const signalColors = { red: [1, 0.08, 0.05], amber: [1, 0.54, 0.04], green: [0.10, 0.95, 0.30] };
  const signalMaterials = [false, true].map(eastWest => Object.fromEntries(
    Object.keys(signalColors).map(phase => [phase,
      dynMat('dc-signal-' + Number(eastWest) + '-' + phase, [0.035, 0.04, 0.05])
    ])
  ));
  const lastSignalPhases = [null, null];
  animated.push(t => {
    for (let i = 0; i < signalMaterials.length; i++) {
      const phase = getTrafficSignalPhase(t, i === 1);
      if (phase === lastSignalPhases[i]) continue;
      lastSignalPhases[i] = phase;
      for (const [name, material] of Object.entries(signalMaterials[i])) {
        material.emissiveColor.set(...(name === phase ? signalColors[name] : [0.015, 0.015, 0.02]));
      }
    }
  });
  const eastWestRoads = ROADS.filter((r) => r.z1 === r.z2);
  const northSouthRoads = ROADS.filter((r) => r.x1 === r.x2 && r.type !== 'diagonal');
  for (const ns of northSouthRoads) {
    const ix = ns.x1;
    for (const ew of eastWestRoads) {
      const iz = ew.z1;
      const [west, east] = [Math.min(ew.x1, ew.x2), Math.max(ew.x1, ew.x2)];
      const [south, north] = [Math.min(ns.z1, ns.z2), Math.max(ns.z1, ns.z2)];
      if (ix < west || ix > east || iz < south || iz > north) continue;
      if (isPointInAnyCircle(ix, iz, 2) || isWaterAt(ix, iz).inWater) continue;
      const curbX = ns.width * 0.5 + 1.2;
      const curbZ = ew.width * 0.5 + 1.2;
      const poleX = ix + (east - ix >= curbX ? curbX : -curbX);
      const poleZ = iz + (north - iz >= curbZ ? curbZ : -curbZ);
      addCyl(M.steel, poleX, 3.3, poleZ, 0.3, 6.6);
      addBox(M.steel, (ix + poleX) * 0.5, 6.3, poleZ, curbX, 0.24, 0.24);
      addBox(M.steel, poleX, 6.3, (iz + poleZ) * 0.5, 0.24, 0.24, curbZ);
      signalPositions.add(ix + ',' + iz);
      for (const side of [-1, 1]) {
        const x = ix + side * curbX;
        const z = iz + side * curbZ;
        const crossesNS = z - 1.1 >= south && z + 1.1 <= north;
        const crossesEW = x - 1.1 >= west && x + 1.1 <= east;
        for (let s = -4; s <= 4; s += 2) {
          if (crossesNS) addBox(M.crosswalk, ix + s, 0.19, z, 0.8, 0.03, 2.2);
          if (crossesEW) addBox(M.crosswalk, x, 0.19, iz + s, 2.2, 0.03, 0.8);
        }
        for (const direction of [-1, 1]) {
          if (crossesNS) crosswalkEntries.push({
            x: ix + direction * curbX, z, exitX: ix - direction * curbX, exitZ: z, eastWest: true
          });
          if (crossesEW) crosswalkEntries.push({
            x, z: iz + direction * curbZ, exitX: x, exitZ: iz - direction * curbZ, eastWest: false
          });
        }
      }
      for (let i = 0; i < signalMaterials.length; i++) {
        const x = i ? poleX : ix;
        const z = i ? iz : poleZ;
        addBox(M.signalHousing, x, 5.8, z, 0.65, 1.8, 0.65);
        let y = 6.34;
        for (const material of Object.values(signalMaterials[i])) {
          addBox(material, x, y, z, i ? 0.76 : 0.48, 0.35, i ? 0.48 : 0.76);
          y -= 0.54;
        }
      }
    }
  }

  if (previewSection && recordSection('roads')) return { previewMeshes, detailReady: Promise.resolve() };
  // ---- 3. ICONIC 2847 WASHINGTON, D.C. LANDMARKS (4x MASSIVE DC) ----

  // (A) THE WASHINGTON SPIRE (Center of National Mall, X=0, Z=0)
  {
    addCyl(M.marbleDark, 0, 0.45, 0, 56, 0.9);
    addRoundSurface(0, 0.45, 0, 56, 0.9, 'plaza');
    addCyl(M.marble, 0, 0.72, 0, 38, 0.45);
    addRoundSurface(0, 0.72, 0, 38, 0.45, 'plaza');
    // Tall 115m Obelisk Shaft
    addBox(M.marble, 0, 58, 0, 11, 114, 11, 0, true, { kind: 'landmark', vaultable: false });
    addBox(M.neonCyan, 0, 58, 5.6, 0.7, 108, 0.2);
    addBox(M.neonCyan, 0, 58, -5.6, 0.7, 108, 0.2);
    addBox(M.neonCyan, 5.6, 58, 0, 0.2, 108, 0.7);
    addBox(M.neonCyan, -5.6, 58, 0, 0.2, 108, 0.7);
    // Pyramidion Apex
    addBox(M.marble, 0, 117.5, 0, 8.8, 5.5, 8.8);
    addBox(M.marble, 0, 122.5, 0, 6.0, 5.0, 6.0);
    addBox(M.neonCyan, 0, 127, 0, 3.2, 4.5, 3.2);
    addBox(M.neonGold, 0, 131, 0, 1.1, 4.0, 1.1);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      addCyl(M.steel, Math.cos(a) * 24, 5.0, Math.sin(a) * 24, 0.25, 9.0);
      addBox(M.neonCyan, Math.cos(a) * 24 + 0.8, 8.8, Math.sin(a) * 24, 1.8, 0.9, 0.1);
    }
    const ring1 = BABYLON.MeshBuilder.CreateTorus('spire-ring-1', { diameter: 20, thickness: 0.55, tessellation: 28 }, scene);
    ring1.material = M.neonCyan;
    ring1.position.set(0, 78, 0);
    ring1.isPickable = false;
    const ring2 = BABYLON.MeshBuilder.CreateTorus('spire-ring-2', { diameter: 26, thickness: 0.45, tessellation: 28 }, scene);
    ring2.material = M.neonGold;
    ring2.position.set(0, 96, 0);
    ring2.isPickable = false;
    animated.push((t) => {
      ring1.rotation.x = Math.sin(t * 0.7) * 0.35;
      ring1.rotation.z = Math.cos(t * 0.7) * 0.35;
      ring2.rotation.x = Math.cos(t * 0.5) * 0.4;
      ring2.rotation.y = t * 0.8;
    });
  }

  // (B) THE US CAPITOL DOME + SENATE/HOUSE WINGS (East End of Mall, X=632, Z=0)
  {
    const cx = 632, cz = 0;
    addBox(M.marbleDark, cx, 0.85, cz, 76, 1.7, 148, 0, true, { kind: 'plaza', vaultable: true });
    addSurfaceBox(cx, 0.85, cz, 76, 1.7, 148, 0, { kind: 'plaza' });
    // West approach pad: closes the mall↔capitol biome seam where the rotunda portal sits.
    addBox(M.marbleDark, 598, 0.42, cz, 28, 0.84, 42, 0, true, { kind: 'plaza', vaultable: true });
    addSurfaceBox(598, 0.42, cz, 28, 0.84, 42, 0, { kind: 'plaza' });
    // Central Building + North (Senate) & South (House) Wings
    addBox(M.marble, cx, 10.5, cz, 42, 18, 60, 0, true, { kind: 'landmark', vaultable: false });
    addBox(M.marble, cx + 4, 9.0, cz - 50, 34, 15, 36, 0, true, { kind: 'landmark', vaultable: false });
    addBox(M.marble, cx + 4, 9.0, cz + 50, 34, 15, 36, 0, true, { kind: 'landmark', vaultable: false });
    // West Facade Colonnade
    for (let z = -62; z <= 62; z += 7.5) {
      addCyl(M.marble, cx - 22.5, 10.0, cz + z, 1.5, 17.5);
    }
    addBox(M.neonGold, cx - 21.2, 19.5, cz, 0.7, 0.6, 136);
    addBox(M.neonCyan, cx, 19.5, cz, 44, 0.45, 62);
    // Drum + Peristyle Columns + Dome
    addCyl(M.marble, cx, 29, cz, 34, 18);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      addCyl(M.marble, cx + Math.cos(a) * 16.5, 29, cz + Math.sin(a) * 16.5, 1.1, 17);
      addBox(M.neonCyan, cx + Math.cos(a) * 17.0, 29, cz + Math.sin(a) * 17.0, 0.3, 15, 0.3);
    }
    addCyl(M.marble, cx, 41, cz, 28.0, 8.0);
    addSphere(M.marble, cx, 45, cz, 29.0, 26, 29.0);
    const domeRing = BABYLON.MeshBuilder.CreateTorus('capitol-halo', { diameter: 33, thickness: 0.55, tessellation: 32 }, scene);
    domeRing.material = M.neonCyan;
    domeRing.position.set(cx, 44, cz);
    domeRing.isPickable = false;
    addCyl(M.marble, cx, 60, cz, 8.0, 8.0);
    addCyl(M.neonGold, cx, 60, cz, 6.2, 6.2);
    addCyl(M.steel, cx, 71, cz, 0.9, 16);
    addSphere(M.neonCyan, cx, 80, cz, 2.4, 2.4, 2.4);
    // Grand West Steps
    for (let s = 0; s < 6; s++) {
      const stepY = 0.2 + (5 - s) * 0.30;
      const sx = cx - 39 - s * 1.8;
      addBox(M.marble, sx, stepY * 0.5, cz, 2.0, stepY, 36);
      addSurfaceBox(sx, stepY * 0.5, cz, 2.0, stepY, 36, 0, { kind: 'steps' });
    }
  }

  // (C) LINCOLN MEMORIAL (Inside Lincoln Circle, X=-584, Z=0)
  {
    const lx = -584, lz = 0;
    addBox(M.marbleDark, lx, 1.0, lz, 38, 2.0, 54, 0, true, { kind: 'plaza', vaultable: true });
    addSurfaceBox(lx, 1.0, lz, 38, 2.0, 54, 0, { kind: 'plaza' });
    for (let s = 0; s < 6; s++) {
      const stepY = 0.22 + (5 - s) * 0.34;
      const sx = lx + 20.5 + s * 1.8;
      addBox(M.marble, sx, stepY * 0.5, lz, 2.0, stepY, 28);
      addSurfaceBox(sx, stepY * 0.5, lz, 2.0, stepY, 28, 0, { kind: 'steps' });
    }
    addBox(M.marble, lx - 3, 11.0, lz, 20, 17, 36, 0, true, { kind: 'landmark', vaultable: false });
    for (let z = -22; z <= 22; z += 5.5) {
      addCyl(M.marble, lx + 14.5, 11.2, lz + z, 1.6, 17.5);
      addCyl(M.marble, lx - 15.5, 11.2, lz + z, 1.6, 17.5);
    }
    addBox(M.marble, lx, 21.0, lz, 36, 3.4, 52);
    addBox(M.neonGold, lx + 18.2, 20.8, lz, 0.4, 1.0, 48);
    addBox(M.marble, lx, 24.0, lz, 28, 2.6, 42);
    addBox(M.marbleDark, lx + 5.0, 4.6, lz, 5.5, 3.6, 6.2);
    addBox(M.holoBlue, lx + 5.0, 10.2, lz, 4.2, 8.0, 4.5);
    addSphere(M.neonCyan, lx + 5.0, 15.2, lz, 2.2, 2.4, 2.2);
  }

  // (D) THE WHITE HOUSE / EXECUTIVE CITADEL (X=-68, Z=312)
  {
    const wx = -68, wz = 312;
    addBox(M.marble, wx, 8.5, wz, 54, 17, 30, 0, true, { kind: 'landmark', vaultable: false });
    addBox(M.marble, wx - 36, 5.5, wz, 22, 11, 18, 0, true, { kind: 'landmark', vaultable: false });
    addBox(M.marble, wx + 36, 5.5, wz, 22, 11, 18, 0, true, { kind: 'landmark', vaultable: false });
    // South Semicircular Portico
    addCyl(M.marble, wx, 8.4, wz - 16, 18, 16.4);
    for (let i = 0; i < 8; i++) {
      const a = Math.PI + (i / 7) * Math.PI;
      addCyl(M.marble, wx + Math.cos(a) * 9.8, 8.4, wz - 16 + Math.sin(a) * 9.8, 1.1, 16.0);
    }
    // North Portico
    for (let x = -11; x <= 11; x += 4.4) {
      addCyl(M.marble, wx + x, 8.4, wz + 17.5, 1.1, 16.0);
    }
    addBox(M.marble, wx, 17.6, wz + 16, 24, 2.2, 7.5);
    addBox(M.neonCyan, wx, 17.3, wz, 55, 0.45, 31);
    addCyl(M.steel, wx, 22, wz, 0.35, 9);
    addBox(M.neonGold, wx + 2.0, 25.5, wz, 4.0, 2.0, 0.16);
    // South Lawn Fountain
    addCyl(M.concrete, wx, 0.16, wz - 42, 18, 0.25);
    addCyl(M.neonCyan, wx, 0.30, wz - 42, 16, 0.08);
    // Perimeter bollards along South Gate
    for (let x = wx - 48; x <= wx + 48; x += 8) {
      addCyl(M.steel, x, 0.65, wz - 68, 0.45, 1.3, true, { kind: 'bollard', vaultable: true });
      addBox(M.neonCyan, x, 1.35, wz - 68, 0.34, 0.22, 0.34);
    }
  }

  // (E) JEFFERSON BIO-DOME ROTUNDA & CHERRY BLOSSOM TIDAL BASIN
  {
    const jx = TIDAL_BASIN.islandX, jz = TIDAL_BASIN.islandZ;
    addCyl(M.marbleDark, jx, 0.75, jz, 32, 1.5, true, { kind: 'plaza', vaultable: true });
    addSurfaceBox(jx, 0.75, jz, 26, 1.5, 26, 0, { kind: 'plaza' });
    addCyl(M.marble, jx, 7.5, jz, 20, 12, true, { kind: 'landmark', vaultable: false });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      addCyl(M.marble, jx + Math.cos(a) * 12.8, 7.8, jz + Math.sin(a) * 12.8, 1.1, 12.6);
    }
    addSphere(M.marble, jx, 14.5, jz, 23, 15, 23);
    addBox(M.neonPink, jx, 14.2, jz, 24, 0.4, 24);

    // 2847 Tidal Basin Geodesic Bio-Dome Arch Ribs & Translucent Canopy
    const domeDiam = TIDAL_BASIN.radius * 2 + 18;
    for (let i = 0; i < 4; i++) {
      const rot = (i / 4) * Math.PI;
      const arch = BABYLON.MeshBuilder.CreateTorus('biodome-arch-' + i, { diameter: domeDiam, thickness: 0.75, tessellation: 32 }, scene);
      arch.material = M.neonPink;
      arch.position.set(TIDAL_BASIN.x, 6, TIDAL_BASIN.z);
      arch.rotation.y = rot;
      arch.rotation.x = Math.PI * 0.5;
      arch.scaling.set(1, 0.55, 1);
      arch.isPickable = false;
      arch.freezeWorldMatrix();
    }

    // 40 Glowing Cherry Blossom Trees ringing the Tidal Basin
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const r = TIDAL_BASIN.radius + 7 + (i % 3) * 5.0;
      const tx = TIDAL_BASIN.x + Math.cos(a) * r;
      const tz = TIDAL_BASIN.z + Math.sin(a) * r;
      addCyl(M.trunk, tx, 2.4, tz, 0.6, 4.8);
      addSphere(M.blossom, tx, 5.6, tz, 5.2, 3.6, 5.2);
      addSphere(M.neonPink, tx + 1.0, 6.2, tz - 0.8, 2.8, 2.2, 2.8);
      if (i % 4 === 0) {
        addBox(M.marbleDark, tx, 0.42, tz, 2.8, 0.84, 2.8, 0, true, { kind: 'planter', vaultable: true });
      }
    }
  }

  // (F) THE NEO-PENTAGON — single fortress anchor (−488, −700) matching megadetail + armorDeck
  {
    const px = -488, pz = -700;
    const sides = 5;
    const outerR = 46;
    const innerR = 26;
    for (let i = 0; i < sides; i++) {
      const a1 = (i / sides) * Math.PI * 2 - Math.PI / 2;
      const a2 = ((i + 1) / sides) * Math.PI * 2 - Math.PI / 2;
      const mx = px + (Math.cos(a1) + Math.cos(a2)) * 0.5 * outerR;
      const mz = pz + (Math.sin(a1) + Math.sin(a2)) * 0.5 * outerR;
      const rot = Math.atan2(Math.cos(a2) - Math.cos(a1), Math.sin(a2) - Math.sin(a1));
      const edgeLen = 2 * outerR * Math.sin(Math.PI / sides) + 6.0;
      addBox(M.pentagonWall, mx, 8.0, mz, 9.0, 16, edgeLen, rot, true, { kind: 'pentagon_wall', vaultable: false });
      addBox(M.neonOrange, mx, 16.2, mz, 9.4, 0.45, edgeLen, rot);
      const imx = px + (Math.cos(a1) + Math.cos(a2)) * 0.5 * innerR;
      const imz = pz + (Math.sin(a1) + Math.sin(a2)) * 0.5 * innerR;
      const iLen = 2 * innerR * Math.sin(Math.PI / sides) + 3.0;
      addBox(M.steel, imx, 6.0, imz, 5.2, 12, iLen, rot, true, { kind: 'pentagon_inner', vaultable: false });
    }
    addCyl(M.steel, px, 12, pz, 10, 24, true, { kind: 'landmark', vaultable: false });
    const radar = BABYLON.MeshBuilder.CreateBox('pentagon-radar', { width: 14, height: 2.2, depth: 0.8 }, scene);
    radar.material = M.neonOrange;
    radar.position.set(px, 25.5, pz);
    radar.isPickable = false;
    animated.push((t) => { radar.rotation.y = t * 1.4; });
  }

  // (G) LUCKYSTARSHIP 420 MEMORIAL LAUNCHPAD & ORBITAL TETHER BASE (X=632, Z=-668)
  {
    const sx = 632, sz = -668;
    addCyl(M.concrete, sx, 0.4, sz, 44, 0.8);
    addSurfaceBox(sx, 0.4, sz, 36, 0.8, 36, 0, { kind: 'plaza' });
    addCyl(M.steel, sx, 0.9, sz, 28, 0.35);
    addCyl(M.neonCyan, sx, 1.12, sz, 24, 0.12);
    for (const side of [-1, 1]) {
      const gx = sx + side * 16;
      addBox(M.steel, gx, 22, sz, 4.5, 44, 5.5, 0, true, { kind: 'gantry', vaultable: false });
      addBox(M.neonOrange, gx, 44.5, sz, 5.0, 1.2, 6.0);
      addBox(M.steel, sx + side * 10, 26, sz, 10, 1.2, 1.8);
      addBox(M.steel, sx + side * 10, 36, sz, 10, 1.2, 1.8);
    }
    // Cryo-fuel spheres flanking Pad 420
    for (const cxOff of [-25, 25]) {
      addCyl(M.steel, sx + cxOff, 1.2, sz + 14, 5.2, 2.4, true, { kind: 'cryo_base', vaultable: true });
      addSphere(M.marble, sx + cxOff, 4.8, sz + 14, 5.6, 5.6, 5.6);
      addCyl(M.neonCyan, sx + cxOff, 4.8, sz + 14, 5.8, 0.35);
    }
    // Vaultable Spaceport cargo crates & blast deflectors
    addBox(M.neonOrange, sx - 20, 1.0, sz - 16, 4.4, 2.0, 2.2, 0.25, true, { kind: 'cargo', vaultable: true });
    addBox(M.steel, sx + 20, 0.95, sz - 16, 4.6, 1.9, 2.2, -0.25, true, { kind: 'cargo', vaultable: true });

    const shipRoot = new BABYLON.TransformNode('holo-starship', scene);
    shipRoot.position.set(sx, 22, sz);
    const hull = BABYLON.MeshBuilder.CreateCylinder('holo-hull', { diameterTop: 2.2, diameterBottom: 7.5, height: 22, tessellation: 8 }, scene);
    hull.material = M.holoBlue;
    hull.isPickable = false;
    hull.parent = shipRoot;
    const ring = BABYLON.MeshBuilder.CreateTorus('holo-drive', { diameter: 11, thickness: 0.6, tessellation: 20 }, scene);
    ring.material = M.neonCyan;
    ring.position.y = -6;
    ring.isPickable = false;
    ring.parent = shipRoot;
    animated.push((t) => {
      shipRoot.position.y = 22 + Math.sin(t * 1.1) * 2.2;
      shipRoot.rotation.y = t * 0.45;
    });
  }

  // (H) SMITHSONIAN HOLO-MUSEUMS (Flanking the National Mall — X=208, Z=-80)
  // Split west façade into north/south wings so the Holo-Hall vestibule at
  // (208,-94) has a ~7 m door gap for megadetail/interiors.js entry.
  {
    addBox(M.marble, 208, 5.5, -102.5, 38, 11, 5.5, 0, true, { kind: 'landmark', vaultable: false });
    addBox(M.marble, 208, 5.5, -89.5, 38, 11, 5.5, 0, true, { kind: 'landmark', vaultable: false });
    addBox(M.marble, 219, 5.5, -96, 12, 11, 14, 0, true, { kind: 'landmark', vaultable: false });
    addBox(M.glassDark, 208, 5.5, -88.7, 26, 8, 0.8);
    addSphere(M.holoBlue, 208, 12.5, -96, 14, 7, 11);
    addBox(M.neonPurple, 208, 11.2, -89, 38, 0.4, 0.4);

    {
      const sx = 208, sz = -80.5;
      addCyl(M.marbleDark, sx, 0.35, sz, 9.2, 0.7, true, { kind: 'plinth', vaultable: true });
      addCyl(M.marble, sx, 0.85, sz, 6.8, 0.5);
      addCyl(M.neonPurple, sx, 1.12, sz, 6.2, 0.12);
      addCyl(M.holoBlue, sx, 1.22, sz, 4.4, 0.10);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const px = sx + Math.cos(a) * 3.8;
        const pz = sz + Math.sin(a) * 3.8;
        addCyl(M.steel, px, 1.4, pz, 0.36, 1.5);
        addSphere(M.neonCyan, px, 2.25, pz, 0.45, 0.45, 0.45);
      }
      const sculpRoot = new BABYLON.TransformNode('smithsonian-starship-sculpture', scene);
      sculpRoot.position.set(sx, 5.8, sz);
      addDynBox(M.marble, sculpRoot, 0, 0, 0, 1.5, 0.9, 6.6);
      addDynBox(M.steel, sculpRoot, 0, -0.1, 3.8, 0.85, 0.55, 2.0);
      addDynBox(M.neonCyan, sculpRoot, 0, 0.05, 4.85, 0.45, 0.25, 0.5);
      addDynBox(M.holoBlue, sculpRoot, 0, 0.58, 1.3, 1.05, 0.48, 2.4);
      addDynBox(M.glassDark, sculpRoot, -2.3, -0.05, -0.6, 3.6, 0.22, 3.2, 0.32);
      addDynBox(M.glassDark, sculpRoot, 2.3, -0.05, -0.6, 3.6, 0.22, 3.2, -0.32);
      addDynBox(M.neonCyan, sculpRoot, -2.4, -0.02, 0.95, 3.6, 0.14, 0.24, 0.32);
      addDynBox(M.neonCyan, sculpRoot, 2.4, -0.02, 0.95, 3.6, 0.14, 0.24, -0.32);
      addDynBox(M.steel, sculpRoot, -1.0, 0.85, -2.4, 0.18, 1.5, 1.6, 0, 0, 0.28);
      addDynBox(M.steel, sculpRoot, 1.0, 0.85, -2.4, 0.18, 1.5, 1.6, 0, 0, -0.28);
      addDynBox(M.neonPurple, sculpRoot, -1.2, 1.55, -2.5, 0.22, 0.22, 1.3);
      addDynBox(M.neonPurple, sculpRoot, 1.2, 1.55, -2.5, 0.22, 0.22, 1.3);
      addDynCyl(M.neonGold, sculpRoot, -0.55, -0.05, -3.45, 0.55, 0.55, Math.PI / 2);
      addDynCyl(M.neonGold, sculpRoot, 0.55, -0.05, -3.45, 0.55, 0.55, Math.PI / 2);
      const sculpHalo = BABYLON.MeshBuilder.CreateTorus('smithsonian-sculp-halo', { diameter: 7.4, thickness: 0.18, tessellation: 24 }, scene);
      sculpHalo.material = M.neonPurple;
      sculpHalo.isPickable = false;
      sculpHalo.parent = sculpRoot;
      animated.push((t) => {
        sculpRoot.position.y = 5.8 + Math.sin(t * 1.4) * 0.55;
        sculpRoot.rotation.y = t * 0.5;
        sculpRoot.rotation.z = Math.sin(t * 0.9) * 0.12;
        sculpHalo.rotation.x = Math.PI / 3 + Math.sin(t * 0.8) * 0.25;
        sculpHalo.rotation.y = -t * 1.1;
      });
    }

    addBox(M.marble, 208, 6.0, -64, 36, 12, 14, 0, true, { kind: 'landmark', vaultable: false });
    addSphere(M.marbleDark, 208, 13.5, -64, 13, 8, 13);
    addBox(M.neonCyan, 208, 12.2, -71, 36, 0.4, 0.4);
  }

  if (previewSection && recordSection('monuments')) return { previewMeshes, detailReady: Promise.resolve() };
  // ---- 3B. MORE WASHINGTON, D.C. CIVIC LANDMARKS (aligned to LANDMARKS 4x coords) ----
  // Union Station: monumental Beaux-Arts concourse with a bright 2847 arrival canopy.
  {
    const x = 704, z = 404;
    addBox(M.marbleDark, x, 0.32, z, 38, 0.64, 24, 0, true, { kind: 'plaza', vaultable: true });
    addBox(M.marble, x, 5.4, z, 30, 10.2, 17, 0, true, { kind: 'landmark', vaultable: false });
    addBox(M.marble, x, 10.7, z, 25, 1.0, 14);
    addSphere(M.marble, x, 12.8, z, 10, 5.2, 10);
    addCyl(M.neonGold, x, 15.4, z, 2.6, 1.0);
    for (let i = -5; i <= 5; i++) {
      const px = x + i * 2.35;
      addBox(M.glassDark, px, 4.7, z - 8.65, 1.25, 6.5, 0.28);
      addBox(M.marble, px, 5.3, z - 8.9, 1.5, 7.7, 0.38);
    }
    addBox(M.neonCyan, x, 9.6, z - 9.15, 28, 0.34, 0.22);
    addBox(M.marble, x, 0.35, z - 14, 18, 0.7, 3, 0, true, { kind: 'steps', vaultable: true });
  }

  // Supreme Court: a classical temple front facing the Capitol district (west of Anacostia).
  {
    const x = 696, z = 40;
    addBox(M.marbleDark, x, 0.30, z, 30, 0.6, 22, 0, true, { kind: 'plaza', vaultable: true });
    addBox(M.marble, x, 5.0, z + 3, 23, 9, 14, 0, true, { kind: 'landmark', vaultable: false });
    addBox(M.marble, x, 10.1, z - 5.3, 28, 1.2, 8);
    addBox(M.marble, x, 11.5, z - 8.2, 28, 1.8, 2.4);
    for (let i = -5; i <= 5; i++) {
      addCyl(M.marble, x + i * 2.35, 5.2, z - 7.1, 0.72, 9.6);
    }
    addBox(M.marble, x, 12.8, z - 7.2, 29, 0.45, 3.0);
    for (let s = 0; s < 4; s++) {
      addBox(M.marble, x, 0.22 + s * 0.33, z - 14 + s * 1.05, 22 + s * 2.0, 0.44, 1.15, 0, true, { kind: 'steps', vaultable: true });
    }
    addBox(M.neonGold, x, 13.2, z - 8.8, 16, 0.18, 0.18);
  }

  // Library of Congress: a copper-lit reading-room dome and broad marble wings (west of Anacostia).
  {
    const x = 696, z = -112;
    addBox(M.marbleDark, x, 0.28, z, 31, 0.56, 22, 0, true, { kind: 'plaza', vaultable: true });
    addBox(M.marble, x, 4.5, z, 24, 8.2, 17, 0, true, { kind: 'landmark', vaultable: false });
    addBox(M.marble, x - 13, 3.2, z, 7, 5.8, 14, 0, true, { kind: 'landmark', vaultable: false });
    addBox(M.marble, x + 13, 3.2, z, 7, 5.8, 14, 0, true, { kind: 'landmark', vaultable: false });
    addCyl(M.marble, x, 9.4, z, 14, 2.1);
    addSphere(M.marble, x, 12.3, z, 13.2, 8.2, 13.2);
    addCyl(M.neonGold, x, 16.6, z, 3.1, 1.0);
    addSphere(M.neonGold, x, 18.1, z, 1.2, 1.2, 1.2);
    for (let i = -4; i <= 4; i++) {
      addBox(M.glassDark, x + i * 2.4, 3.8, z - 8.65, 1.15, 5.4, 0.25);
    }
    addBox(M.neonCyan, x, 7.0, z - 8.85, 22, 0.28, 0.2);
  }

  // National Archives: restrained marble facade and a luminous Declaration vault.
  {
    const x = -56, z = 72;
    addBox(M.marbleDark, x, 0.24, z, 32, 0.48, 18, 0, true, { kind: 'plaza', vaultable: true });
    addBox(M.marble, x, 4.2, z + 2.0, 24, 7.2, 12, 0, true, { kind: 'landmark', vaultable: false });
    addBox(M.marble, x, 8.0, z - 5.0, 29, 1.1, 6);
    for (let i = -5; i <= 5; i++) {
      addCyl(M.marble, x + i * 2.35, 4.5, z - 5.0, 0.64, 7.8);
    }
    addBox(M.neonGold, x, 9.2, z - 7.7, 28, 0.22, 0.24);
    addBox(M.holoBlue, x, 3.2, z + 8.2, 6.2, 4.4, 0.35);
    addBox(M.neonCyan, x, 5.7, z + 8.0, 7.0, 0.20, 0.45);
    for (let s = 0; s < 3; s++) addBox(M.marble, x, 0.2 + s * 0.32, z - 12 + s * 1.1, 24 + s * 2, 0.4, 1.1, 0, true, { kind: 'steps', vaultable: true });
  }

  // National Cathedral: Georgetown's neo-Gothic twin towers and rose window.
  {
    const x = -816, z = 660;
    addBox(M.cobble, x, 0.26, z, 32, 0.52, 48, 0, true, { kind: 'plaza', vaultable: true });
    addBox(M.marble, x, 7.0, z + 5, 19, 13, 30, 0, true, { kind: 'landmark', vaultable: false });
    addBox(M.marble, x, 12.9, z - 9, 27, 2.2, 11, 0, true, { kind: 'landmark', vaultable: false });
    for (const side of [-1, 1]) {
      const tx = x + side * 9;
      addBox(M.marble, tx, 12, z - 11, 6, 24, 7, 0, true, { kind: 'landmark', vaultable: false });
      addBox(M.marble, tx, 26, z - 11, 4.6, 6, 5.4);
      addCyl(M.marble, tx, 30, z - 11, 1.0, 4.2);
      addCyl(M.neonPurple, tx, 32.6, z - 11, 0.22, 1.2);
    }
    addCyl(M.neonPurple, x, 12, z - 14.8, 4.5, 0.24);
    addCyl(M.marble, x, 12, z - 15.0, 2.5, 0.28);
    addBox(M.marble, x, 0.4, z - 21, 16, 0.8, 4, 0, true, { kind: 'steps', vaultable: true });
  }

  // Kennedy Center: Potomac north-bank performing arts pavilion (west of Tidal Basin).
  {
    const x = -420, z = -392;
    addBox(M.marbleDark, x, 0.25, z, 34, 0.5, 27, 0, true, { kind: 'plaza', vaultable: true });
    addBox(M.marble, x, 5.2, z, 27, 9.4, 18, 0, true, { kind: 'landmark', vaultable: false });
    addBox(M.marble, x, 10.2, z, 30, 1.0, 21);
    addBox(M.glassDark, x, 4.6, z - 9.2, 23, 6.5, 0.28);
    for (let i = -5; i <= 5; i++) {
      addCyl(M.marble, x + i * 2.5, 5.0, z - 10.3, 0.62, 10.0);
    }
    addBox(M.neonPink, x, 10.8, z - 10.7, 27, 0.26, 0.26);
    addBox(M.neonGold, x, 12.2, z + 11.4, 10, 0.3, 0.3);
  }

  // FDR and MLK memorial gardens: low stone walls, water channels, and illuminated inscriptions.
  for (const site of [
    { id: 'fdr', x: -336, z: -260, color: M.neonGreen },
    { id: 'mlk', x: -32, z: -252, color: M.neonGold }
  ]) {
    addCyl(M.marbleDark, site.x, 0.24, site.z, 21, 0.48, true, { kind: 'plaza', vaultable: true });
    addCyl(M.water, site.x, 0.42, site.z, 12, 0.12);
    for (let i = 0; i < 4; i++) {
      const a = Math.PI * 0.25 + i * Math.PI * 0.5;
      const px = site.x + Math.cos(a) * 8.2;
      const pz = site.z + Math.sin(a) * 8.2;
      addBox(M.marble, px, 1.8, pz, 5.2, 3.2, 2.0, a, true, { kind: 'memorial_stone', vaultable: false });
      addBox(site.color, px, 3.5, pz, 2.4, 0.14, 0.14, a);
    }
    addCyl(M.marble, site.x, 1.6, site.z, 2.2, 2.8, true, { kind: 'monument', vaultable: false });
    addSphere(site.color, site.x, 3.4, site.z, 1.1, 1.1, 1.1);
  }

  if (previewSection && recordSection('civic-landmarks')) return { previewMeshes, detailReady: Promise.resolve() };
  // ---- 4. ELEVATED MAG-RAIL MONORAIL ALONG K STREET (Z = 472) ----
  {
    const railY = 10.5;
    const kz = 472;
    addBox(M.steel, 0, railY, kz, 1560, 1.1, 2.2, 0, true, { kind: 'monorail_track', vaultable: false });
    addBox(M.neonCyan, 0, railY + 0.6, kz, 1560, 0.16, 1.8);
    for (let x = -720; x <= 720; x += 60) {
      if (Math.abs(x - (-472)) < 36) continue; // Keep Washington Circle clear
      addBox(M.concrete, x, railY * 0.5, kz - 7.8, 1.6, railY, 1.6, 0, true, { kind: 'pillar', vaultable: false });
      addBox(M.steel, x, railY - 0.5, kz - 4.0, 1.4, 1.1, 9.2);
    }
    const trainRoot = new BABYLON.TransformNode('magrail-train', scene);
    const train = createMovingPlatform(trainRoot, 'monorail_car', (pos, t) => {
      pos.set(Math.sin(t * 0.08) * 700, railY + 1.8, kz);
    });
    for (let c = -1; c <= 1; c++) {
      const car = BABYLON.MeshBuilder.CreateBox('mcar' + c, { width: 11, height: 2.6, depth: 2.5 }, scene);
      car.material = M.marble;
      car.position.x = c * 12;
      car.isPickable = false;
      car.parent = trainRoot;
      addMovingPlatformCollider(train, car.position.x, 0, 0, 11, 2.6, 2.5);
      const strip = BABYLON.MeshBuilder.CreateBox('mstrip' + c, { width: 10.6, height: 0.7, depth: 2.65 }, scene);
      strip.material = M.neonCyan;
      strip.position.set(c * 12, 0.25, 0);
      strip.isPickable = false;
      strip.parent = trainRoot;
    }
  }

  if (previewSection && recordSection('monorail')) return { previewMeshes, detailReady: Promise.resolve() };
  // ---- 5. PROCEDURAL 2847 BIOME-STYLED DC SKYLINE & NEIGHBORHOODS ----
  chunkingActive = true;
  batchCityBuildings = true;
  const neonPalette = [M.neonCyan, M.neonGold, M.neonPink, M.neonPurple, M.neonGreen];
  const winPalette = [M.winCyan, M.winGold, M.winPink];
  const slice6Towers = []; // Slice 6 registry (record-only: no RNG consumed here)

  for (const zone of BUILDING_ZONES) {
    const zW = zone.x1 - zone.x0;
    const zD = zone.z1 - zone.z0;
    const cols = zW >= zD ? Math.max(1, Math.ceil(Math.sqrt(zone.count * (zW / zD)))) : Math.max(1, Math.floor(Math.sqrt(zone.count)));
    const rows = Math.max(1, Math.ceil(zone.count / cols));
    const cellW = zW / cols;
    const cellD = zD / rows;
    let built = 0;

    for (let r = 0; r < rows && built < zone.count; r++) {
      for (let c = 0; c < cols && built < zone.count; c++) {
        built++;
        const bw = Math.max(6.0, Math.min(cellW * 0.78, cellW * (0.64 + rand() * 0.14)));
        const bd = Math.max(6.0, Math.min(cellD * 0.78, cellD * (0.64 + rand() * 0.14)));
        const maxJx = Math.max(0, (cellW - bw) * 0.38);
        const maxJz = Math.max(0, (cellD - bd) * 0.38);
        const bx = zone.x0 + (c + 0.5) * cellW + (rand() - 0.5) * 2 * maxJx;
        const bz = zone.z0 + (r + 0.5) * cellD + (rand() - 0.5) * 2 * maxJz;
        const bh = zone.minH + rand() * (zone.maxH - zone.minH);

        const bodyMat =
          zone.style === 'skyscraper' ? (rand() > 0.35 ? M.glassDark : M.steel) :
          zone.style === 'federal' ? M.marble :
          zone.style === 'georgetown' ? (rand() > 0.35 ? M.brickNeo : M.marbleDark) :
          zone.style === 'industrial' ? M.concrete : M.steel;

        const accent =
          zone.biome === 'neon_arcology' ? (rand() > 0.5 ? M.neonPurple : M.neonCyan) :
          zone.biome === 'canal_quarter' ? (rand() > 0.5 ? M.neonPink : M.neonGold) :
          zone.biome === 'orbital_industrial' ? (rand() > 0.5 ? M.neonOrange : M.neonCyan) :
          zone.biome === 'fortified_defense' ? M.neonOrange :
          neonPalette[Math.floor(rand() * neonPalette.length)];
        const winMat = winPalette[Math.floor(rand() * winPalette.length)];
        const rotY = (zone.id === 'K-C1-S' || zone.id === 'K-E1') ? 0.18 : 0;
        // Include facade and storefront overhangs in the lot footprint.
        if (overlapsDrivableRoad(bx, bz, bw + 2, bd + 2, rotY, ROAD_PROP_MARGIN)) continue;
        slice6Towers.push({ bx, bz, bw, bd, bh, rotY, style: zone.style, winMat, accent });

        // Main building tower (OBB if rotated, AABB otherwise)
        addBox(bodyMat, bx, bh * 0.5, bz, bw, bh, bd, rotY, true, { kind: 'building', vaultable: false, skyline: true });

        // Ground-floor storefront awning / base plinth
        addBox(M.concrete, bx, 1.8, bz, bw + 0.6, 3.6, bd + 0.6, rotY);
        addBox(accent, bx, 3.7, bz, bw + 0.8, 0.25, bd + 0.8, rotY);

        // Glowing architectural window bands
        const bands = Math.min(6, Math.max(2, Math.floor(bh / 7)));
        for (let b = 1; b <= bands; b++) {
          const wy = 4.5 + (b / (bands + 0.4)) * (bh - 6);
          addBox(winMat, bx, wy, bz, bw + 0.22, 1.1, bd + 0.22, rotY);
        }

        // Biome-distinct rooftop crowns & silhouettes
        addBox(accent, bx, bh + 0.22, bz, bw * 0.96, 0.35, bd * 0.96, rotY);
        if (zone.style === 'skyscraper' && bh > 28) {
          addBox(M.steel, bx, bh + 3.2, bz, bw * 0.55, 6.0, bd * 0.55, rotY);
          addCyl(M.steel, bx, bh + 9.5, bz, 0.45, 8.0);
          addSphere(accent, bx, bh + 13.8, bz, 1.0, 1.0, 1.0);
        } else if (zone.style === 'georgetown') {
          addBox(M.glassDark, bx, bh + 1.1, bz, bw * 0.84, 2.0, bd * 0.84, rotY);
        } else if (zone.style === 'industrial') {
          addCyl(M.steel, bx - bw * 0.22, bh + 2.2, bz, 2.2, 4.2);
          addSphere(M.neonOrange, bx + bw * 0.22, bh + 1.4, bz, 1.6, 1.6, 1.6);
        } else if (zone.style === 'federal') {
          addBox(M.marbleDark, bx, bh + 1.0, bz, bw * 0.72, 1.8, bd * 0.72, rotY);
        }

        // Holo-Billboard & Vertical Neon Fins on K Street & Tech towers
        if ((zone.style === 'skyscraper' || zone.style === 'tech') && rand() > 0.4 && rotY === 0) {
          const sideZ = bz > 118 ? -1 : 1;
          const bbW = Math.max(6, bw * 0.72);
          const bbY = Math.min(bh - 4.5, 16);
          const bbZ = bz + sideZ * (bd * 0.5 + 0.52);
          const altAccent = neonPalette[(Math.floor(rand() * neonPalette.length) + 2) % neonPalette.length];
          addBox(M.glassDark, bx, bbY, bbZ, bbW, 4.2, 0.32);
          addBox(accent, bx, bbY + 2.0, bbZ + sideZ * 0.14, bbW + 0.3, 0.28, 0.18);
          addBox(accent, bx, bbY - 2.0, bbZ + sideZ * 0.14, bbW + 0.3, 0.28, 0.18);
          addBox(altAccent, bx, bbY + 0.65, bbZ + sideZ * 0.18, bbW * 0.72, 0.7, 0.12);
          addBox(M.neonCyan, bx, bbY - 0.65, bbZ + sideZ * 0.18, bbW * 0.52, 0.45, 0.12);
        }
        if (zone.style === 'skyscraper' && bh > 32 && rotY === 0) {
          for (const sx of [-1, 1]) {
            addBox(accent, bx + sx * (bw * 0.5 + 0.1), bh * 0.5 + 2, bz + (bz > 118 ? -1 : 1) * (bd * 0.5 + 0.1), 0.28, bh - 4, 0.28);
          }
        }
      }
    }
  }

  if (previewSection) {
    flushMegaThinInstances();
    if (recordSection('neighborhoods')) return { previewMeshes, detailReady: Promise.resolve() };
  }
  // ---- 5b. SLICE 6: block infill, window planes, rooftop props, neon trim (additive) ----
  // Runs strictly AFTER the zone loop, so the mulberry32(28470420) stream leaves every
  // existing tower byte-identical. Adds no colliders/OBBs (rooftop props sit above 3m),
  // no surfaces beyond flat walkable filler quads, no shard changes, no new animated
  // entries, and no new materials (all sources reuse existing M.* mats).
  {
    const trimPalette = [M.neonCyan, M.neonGold, M.neonPurple];
    // District-template ground pick: reuse an existing ground mat per district groundColor family.
    const districtGroundMat = (d) => {
      switch (d ? d.biome : '') {
        case 'eco_mall': return M.grass;
        case 'capitol_marble': return M.capitolPlaza;
        case 'executive_citadel': return M.grass;
        case 'magrail_hub': return M.concrete;
        case 'neon_arcology': return M.arcologyFloor;
        case 'canal_quarter': return M.cobble;
        case 'blossom_biodome': return M.blossomGround;
        case 'fortified_defense': return M.armorDeck;
        case 'orbital_industrial': return M.blastPad;
        default: return M.concrete;
      }
    };
    const quadOnRoad = (cx, cz, pad) =>
      overlapsDrivableRoad(cx, cz, Math.max(2, pad), Math.max(2, pad), 0, ROAD_PROP_MARGIN);

    // (a) Courtyard / parking filler quads in gaps around BUILDING_ZONES (flat => walkable).
    let fillerCount = 0;
    for (const zone of BUILDING_ZONES) {
      const zW = zone.x1 - zone.x0;
      const zD = zone.z1 - zone.z0;
      for (let k = 0; k < 2; k++) {
        const parking = k === 1;
        const qw = Math.min(20, Math.max(6, zW * (0.22 + rand() * 0.12)));
        const qd = Math.min(20, Math.max(6, zD * (0.22 + rand() * 0.12)));
        const qx = zone.x0 + zW * 0.5 + (rand() - 0.5) * Math.max(0, zW - qw);
        const qz = zone.z0 + zD * 0.5 + (rand() - 0.5) * Math.max(0, zD - qd);
        if (quadOnRoad(qx, qz, Math.max(qw, qd) * 0.5)) continue;
        if (isWaterAt(qx, qz).inWater) continue;
        if (isPointInAnyCircle(qx, qz, Math.max(qw, qd) * 0.5)) continue;
        const qmat = parking ? M.asphalt : districtGroundMat(getDistrictAt(qx, qz));
        const qy = 0.06;
        const qh = 0.06;
        addBox(qmat, qx, qy, qz, qw, qh, qd);
        addSurfaceBox(qx, qy, qz, qw, qh, qd, 0, { kind: parking ? 'parking' : 'courtyard' });
        fillerCount++;
      }
    }

    // (b) Window strips: 2 emissive planes per tower, one shared plane source per win color.
    const winPlaneSources = new Map();
    const winPlaneSource = (material) => {
      let src = winPlaneSources.get(material.name);
      if (!src) {
        src = BABYLON.MeshBuilder.CreatePlane('slice6-win-' + material.name, { width: 1, height: 1 }, scene);
        src.material = material;
        src.isVisible = false;
        src.isPickable = false;
        src.setEnabled(false);
        src.doNotSyncBoundingInfo = true;
        src.freezeWorldMatrix();
        winPlaneSources.set(material.name, src);
      }
      return src;
    };
    for (const wm of winPalette) winPlaneSource(wm);
    let winPlaneCount = 0;
    for (const tw of slice6Towers) {
      const src = winPlaneSource(tw.winMat);
      const wy = tw.bh * 0.55;
      const pw = Math.max(2.5, tw.bw * 0.66);
      const ph = Math.min(2.4, Math.max(1.0, tw.bh * 0.10));
      const off = tw.bd * 0.5 + 0.18;
      const cosY = Math.cos(tw.rotY);
      const sinY = Math.sin(tw.rotY);
      for (const side of [1, -1]) {
        const m = src.createInstance('slice6-win-i' + (winPlaneCount++));
        m.position.set(tw.bx + sinY * off * side, wy, tw.bz + cosY * off * side);
        m.scaling.set(pw, ph, 1);
        m.rotation.y = tw.rotY + (side < 0 ? Math.PI : 0);
        m.isPickable = false;
        m.freezeWorldMatrix();
        registerChunkMesh(m, tw.bx, tw.bz);
      }
    }

    // (c) Rooftop props: 3 shared instanced meshes (AC box, antenna cyl tess 8, holo plane).
    const acSrc = BABYLON.MeshBuilder.CreateBox('slice6-ac', { size: 1 }, scene);
    acSrc.material = M.steel;
    const antSrc = BABYLON.MeshBuilder.CreateCylinder('slice6-ant', { diameter: 0.5, height: 6, tessellation: 8 }, scene);
    antSrc.material = M.steel;
    const bbSrc = BABYLON.MeshBuilder.CreatePlane('slice6-bb', { width: 1, height: 1 }, scene);
    bbSrc.material = M.holoBlue;
    for (const s of [acSrc, antSrc, bbSrc]) { s.isVisible = false; s.isPickable = false; s.setEnabled(false); s.doNotSyncBoundingInfo = true; s.freezeWorldMatrix(); }
    let acCount = 0;
    let antCount = 0;
    let bbCount = 0;
    for (const tw of slice6Towers) {
      const cosY = Math.cos(tw.rotY);
      const sinY = Math.sin(tw.rotY);
      const toWorld = (lx, lz) => [tw.bx + lx * cosY + lz * sinY, tw.bz - lx * sinY + lz * cosY];
      if (rand() < 0.65) {
        const m = acSrc.createInstance('slice6-ac-i' + (acCount++));
        const [px, pz] = toWorld((rand() - 0.5) * tw.bw * 0.5, (rand() - 0.5) * tw.bd * 0.5);
        m.position.set(px, tw.bh + 0.85, pz);
        m.scaling.set(1.5, 0.9, 1.2);
        m.rotation.y = tw.rotY;
        m.isPickable = false;
        m.freezeWorldMatrix();
        registerChunkMesh(m, px, pz);
      }
      if (tw.bh > 24 && rand() < 0.5) {
        const m = antSrc.createInstance('slice6-ant-i' + (antCount++));
        const [px, pz] = toWorld((rand() - 0.5) * tw.bw * 0.3, (rand() - 0.5) * tw.bd * 0.3);
        m.position.set(px, tw.bh + 3.4, pz);
        m.scaling.set(1, 1, 1);
        m.isPickable = false;
        m.freezeWorldMatrix();
        registerChunkMesh(m, px, pz);
      }
      if ((tw.style === 'tech' || tw.style === 'skyscraper') && rand() < 0.5) {
        const m = bbSrc.createInstance('slice6-bb-i' + (bbCount++));
        const [px, pz] = toWorld(0, tw.bd * 0.25);
        m.position.set(px, tw.bh + 1.5, pz);
        m.scaling.set(Math.min(6, Math.max(2.5, tw.bw * 0.6)), 2.2, 1);
        m.rotation.y = tw.rotY;
        m.isPickable = false;
        m.freezeWorldMatrix();
        registerChunkMesh(m, px, pz);
      }
    }

    // (d) Ground-floor neon trim strips (skip Georgetown brick rowhouses).
    let trimCount = 0;
    for (let i = 0; i < slice6Towers.length; i++) {
      const tw = slice6Towers[i];
      if (tw.style === 'georgetown') continue;
      const tm = (tw.accent === M.neonCyan || tw.accent === M.neonGold || tw.accent === M.neonPurple)
        ? tw.accent : trimPalette[i % trimPalette.length];
      addBox(tm, tw.bx, 0.35, tw.bz, tw.bw + 0.75, 0.18, tw.bd + 0.75, tw.rotY);
      trimCount++;
    }

    const slice6Dev = (typeof process !== 'undefined' && process.env && process.env.NODE_ENV !== 'production') ||
      (typeof window !== 'undefined' && window.location && /localhost|127\.0\.0\.1/.test(window.location.hostname || ''));
    if (slice6Dev) {
      console.log('[slice6] fillers=' + fillerCount + ' winPlanes=' + winPlaneCount +
        ' ac=' + acCount + ' antennas=' + antCount + ' billboards=' + bbCount + ' trims=' + trimCount);
    }
  }

  if (previewSection) {
    flushMegaThinInstances();
    if (recordSection('block-infill')) return { previewMeshes, detailReady: Promise.resolve() };
  }
  // ---- 6. NATIONAL MALL TREES, SOLID VAULTABLE BENCHES & PLANTERS ----
  for (let x = -440; x <= 480; x += 44) {
    if (Math.abs(x) < 42) continue;
    for (const z of [-96, 96]) {
      addCyl(M.trunk, x, 2.0, z, 0.55, 4.2, true, { kind: 'tree', vaultable: false });
      addSphere(M.foliage, x, 5.4, z, 4.8, 4.0, 4.8);
      // Solid vaultable Mall bench (0.76m height, collide=true)
      addBox(M.steel, x + 5.0, 0.38, z + (z > 0 ? -2.5 : 2.5), 3.0, 0.76, 0.9, 0, true, { kind: 'bench', vaultable: true });
      addBox(M.neonCyan, x + 5.0, 0.78, z + (z > 0 ? -2.5 : 2.5), 3.0, 0.08, 0.2);
    }
  }
  // Vaultable Eco-Mall low stone planters flanking the Reflecting Pool promenade
  for (let px = REFLECTING_POOL.x0 + 30; px <= REFLECTING_POOL.x1 - 30; px += 60) {
    for (const pz of [REFLECTING_POOL.z0 - 12, REFLECTING_POOL.z1 + 12]) {
      addBox(M.marbleDark, px, 0.45, pz, 5.2, 0.90, 1.2, 0, true, { kind: 'planter', vaultable: true });
      addBox(M.foliage, px, 1.05, pz, 4.6, 0.45, 0.85);
    }
  }

  batchCityBuildings = false;
  flushMegaThinInstances();
  if (previewSection && recordSection('mall-furniture')) return { previewMeshes, detailReady: Promise.resolve() };
  // ---- 7. PAY 'N' CLOAK GARAGES ----
  chunkingActive = false;
  for (const g of GARAGES) {
    addBox(M.asphalt, g.x, 0.11 + (terrainHeight(g.x, g.z) || 0), g.z, 15, 0.12, 15, g.rotY);
    addSurfaceBox(g.x, 0.14, g.z, 14, 0.22, 14, g.rotY, { kind: 'garage_bay' });
    addBox(M.steel, g.x, 3.4, g.z, 12, 6.8, 12, g.rotY, false, { kind: 'garage', vaultable: false });
    addBox(M.neonGreen, g.x, 7.0, g.z, 12.6, 0.55, 12.6, g.rotY);
    addBox(M.holoBlue, g.x, 2.5, g.z, 9.5, 5.0, 9.5, g.rotY);
    addBox(M.neonGold, g.x, 1.15, g.z + 7.2, 3.2, 0.45, 0.18, g.rotY);
  }
  const garageHalos = [];
  for (const g of GARAGES) {
    const halo = BABYLON.MeshBuilder.CreateTorus('gar-' + g.id, { diameter: 5.5, thickness: 0.35, tessellation: 18 }, scene);
    halo.material = M.neonGreen;
    halo.position.set(g.x, 9.5, g.z);
    halo.isPickable = false;
    garageHalos.push(halo);
  }
  animated.push((t) => {
    for (let i = 0; i < garageHalos.length; i++) {
      const halo = garageHalos[i];
      halo.rotation.y = t * 1.8;
      halo.rotation.x = Math.sin(t * 1.5 + i * 0.7) * 0.4;
    }
  });

  if (previewSection && recordSection('garages')) return { previewMeshes, detailReady: Promise.resolve() };
  // ---- 8. BLACK-MARKET GEAR KIOSKS ----
  for (const k of KIOSKS) {
    addBox(M.sidewalk, k.x, 0.06, k.z, 7.2, 0.12, 5.6);
    addSurfaceBox(k.x, 0.08, k.z, 6.8, 0.14, 5.2, 0, { kind: 'kiosk_pad' });
    addBox(M.steel, k.x, 1.8, k.z, 3.8, 3.6, 2.6, 0, true, { kind: 'kiosk', vaultable: false });
    addBox(M.neonOrange, k.x, 3.8, k.z, 4.2, 0.45, 3.0);
    addBox(M.neonGold, k.x, 2.1, k.z + 1.38, 2.8, 1.4, 0.15);
    addBox(M.holoPink, k.x, 3.55, k.z - 1.42, 2.4, 1.0, 0.12);
  }

  if (previewSection && recordSection('kiosks')) return { previewMeshes, detailReady: Promise.resolve() };
  // ---- 9. (Static STUNT_JUMPS removed — replaced by Moving Ramp Trucks in M2) ----

  // ---- 10. 8 COLLECTIBLE GRAVEGAIN 2847 LORE SHARDS ----
  for (const s of LORE_SHARDS) {
    const mesh = BABYLON.MeshBuilder.CreateBox('shard-' + s.id, { size: 1.15 }, scene);
    mesh.material = M.neonCyan;
    mesh.position.set(s.x, 1.9, s.z);
    mesh.rotation.set(Math.PI / 4, 0, Math.PI / 4);
    mesh.isPickable = false;
    shardMeshes.push({ data: s, mesh, collected: false });
  }
  animated.push((t) => {
    for (const item of shardMeshes) {
      if (item.collected) continue;
      item.mesh.rotation.y = t * 2.2 + item.data.id;
      item.mesh.position.y = 1.9 + Math.sin(t * 3 + item.data.id) * 0.35;
    }
  });

  if (previewSection && recordSection('lore-shards')) return { previewMeshes, detailReady: Promise.resolve() };
  // ---- 11. ELEVATED PEDESTRIAN SKYBRIDGES (Y = 20..25) ----
  {
    const skybridges = [
      { x: -86, z: 118, y: 20, span: 28, axis: 'z', accent: M.neonCyan },
      { x: 48, z: 118, y: 22, span: 28, axis: 'z', accent: M.neonGold },
      { x: 98, z: 118, y: 24, span: 28, axis: 'z', accent: M.neonPurple },
      { x: -56, z: 148, y: 21, span: 30, axis: 'x', accent: M.neonCyan },
      { x: 22, z: 146, y: 25, span: 30, axis: 'x', accent: M.neonPink }
    ];
    for (const sb of skybridges) {
      const alongX = sb.axis === 'x';
      const w = alongX ? sb.span : 4.2;
      const d = alongX ? 4.2 : sb.span;
      addBox(M.steel, sb.x, sb.y, sb.z, w, 0.55, d, 0, true, { kind: 'skybridge', vaultable: false });
      addBox(M.steel, sb.x, sb.y + 3.4, sb.z, w, 0.45, d);
      if (alongX) {
        addBox(M.holoBlue, sb.x, sb.y + 1.7, sb.z - 1.95, sb.span - 1.0, 2.8, 0.18);
        addBox(M.holoBlue, sb.x, sb.y + 1.7, sb.z + 1.95, sb.span - 1.0, 2.8, 0.18);
        addBox(sb.accent, sb.x, sb.y - 0.32, sb.z - 2.0, sb.span, 0.16, 0.22);
        addBox(sb.accent, sb.x, sb.y - 0.32, sb.z + 2.0, sb.span, 0.16, 0.22);
        addBox(sb.accent, sb.x, sb.y + 3.7, sb.z, sb.span, 0.16, 0.35);
      } else {
        addBox(M.holoBlue, sb.x - 1.95, sb.y + 1.7, sb.z, 0.18, 2.8, sb.span - 1.0);
        addBox(M.holoBlue, sb.x + 1.95, sb.y + 1.7, sb.z, 0.18, 2.8, sb.span - 1.0);
        addBox(sb.accent, sb.x - 2.0, sb.y - 0.32, sb.z, 0.22, 0.16, sb.span);
        addBox(sb.accent, sb.x + 2.0, sb.y - 0.32, sb.z, 0.22, 0.16, sb.span);
        addBox(sb.accent, sb.x, sb.y + 3.7, sb.z, 0.35, 0.16, sb.span);
      }
      const ribStep = 5.5;
      for (let off = -sb.span * 0.45; off <= sb.span * 0.45; off += ribStep) {
        const rx = alongX ? sb.x + off : sb.x;
        const rz = alongX ? sb.z : sb.z + off;
        addBox(M.steel, rx, sb.y + 1.7, rz, alongX ? 0.32 : 4.5, 3.6, alongX ? 4.5 : 0.32);
      }
      for (const end of [-1, 1]) {
        const ex = alongX ? sb.x + end * (sb.span * 0.5) : sb.x;
        const ez = alongX ? sb.z : sb.z + end * (sb.span * 0.5);
        addBox(M.concrete, ex, sb.y * 0.5, ez, 2.8, sb.y, 2.8, 0, true, { kind: 'pillar', vaultable: false });
        addBox(M.concrete, ex, sb.y + 1.7, ez, alongX ? 1.4 : 5.2, 4.4, alongX ? 5.2 : 1.4);
      }
    }
  }

  if (previewSection && recordSection('skybridges')) return { previewMeshes, detailReady: Promise.resolve() };
  // ---- 12. FLYING SKY-TRAFFIC LANES (12 ANIMATED HOVER-CARS, Y = 27..41) ----
  {
    const skyCorridors = [
      { axis: 'x', fixed: 115, y: 31, min: -215, max: 215, dir: 1, speed: 36, count: 2 },
      { axis: 'x', fixed: 121, y: 36, min: -215, max: 215, dir: -1, speed: 40, count: 2 },
      { axis: 'x', fixed: 28, y: 27, min: -215, max: 215, dir: 1, speed: 34, count: 2 },
      { axis: 'x', fixed: -28, y: 32, min: -215, max: 215, dir: -1, speed: 38, count: 2 },
      { axis: 'z', fixed: 124, y: 38, min: -200, max: 200, dir: 1, speed: 35, count: 2 },
      { axis: 'z', fixed: 22, y: 41, min: -200, max: 200, dir: -1, speed: 42, count: 2 }
    ];
    const hullMats = [M.marble, M.steel, M.glassDark];
    const headMats = [M.neonCyan, M.neonGold];
    const tailMats = [M.neonPink, M.neonOrange];
    const skyCars = [];
    let carIdx = 0;

    for (const lane of skyCorridors) {
      const span = lane.max - lane.min;
      for (let i = 0; i < lane.count; i++) {
        const root = new BABYLON.TransformNode('sky-car-' + carIdx, scene);
        const hullMat = hullMats[carIdx % hullMats.length];
        const headMat = headMats[carIdx % headMats.length];
        const tailMat = tailMats[carIdx % tailMats.length];

        addDynBox(hullMat, root, 0, 0, 0, 2.0, 0.72, 4.6);
        addDynBox(M.glassDark, root, 0, 0.48, 0.15, 1.55, 0.48, 2.2);
        addDynBox(M.steel, root, -1.18, -0.1, -0.2, 0.42, 0.45, 3.2);
        addDynBox(M.steel, root, 1.18, -0.1, -0.2, 0.42, 0.45, 3.2);
        addDynBox(headMat, root, 0, -0.38, 0, 1.85, 0.12, 3.8);
        addDynBox(headMat, root, 0, 0.05, 2.35, 1.65, 0.24, 0.18);
        addDynBox(tailMat, root, 0, 0.05, -2.35, 1.8, 0.28, 0.22);

        if (lane.axis === 'x') {
          root.rotation.y = lane.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          root.rotation.y = lane.dir > 0 ? 0 : Math.PI;
        }

        skyCars.push({
          root, lane, span,
          offset: (i / lane.count) * span + (carIdx * 37) % span,
          phase: carIdx * 1.37
        });
        carIdx++;
      }
    }

    animated.push((t) => {
      for (let i = 0; i < skyCars.length; i++) {
        const c = skyCars[i];
        const raw = (c.offset + t * c.lane.speed) % c.span;
        const pos = c.lane.dir > 0 ? c.lane.min + raw : c.lane.max - raw;
        const bobY = c.lane.y + Math.sin(t * 2.6 + c.phase) * 0.4;
        if (c.lane.axis === 'x') c.root.position.set(pos, bobY, c.lane.fixed);
        else c.root.position.set(c.lane.fixed, bobY, pos);
      }
    });
  }

  if (previewSection && recordSection('sky-traffic')) return { previewMeshes, detailReady: Promise.resolve() };
  // ---- 13. CURVED POTOMAC HOVER-FERRIES & CARGO BARGE ----
  {
    const vessels = [
      { name: 'potomac-ferry-1', zOff: 3.5, xMin: -102, xMax: 6, omega: 0.15, phase: 0, accent: M.neonCyan, barge: false },
      { name: 'potomac-ferry-2', zOff: -3.5, xMin: -102, xMax: 6, omega: 0.13, phase: Math.PI, accent: M.neonGold, barge: false },
      { name: 'potomac-barge-1', zOff: 0, xMin: 142, xMax: 180, omega: 0.22, phase: 1.1, accent: M.neonOrange, barge: true }
    ];
    for (const v of vessels) {
      const root = new BABYLON.TransformNode(v.name, scene);
      const mid = (v.xMin + v.xMax) * 0.5;
      const range = (v.xMax - v.xMin) * 0.5;
      const platform = createMovingPlatform(root, 'river_vessel', (pos, t) => {
        const x = mid + Math.sin(t * v.omega + v.phase) * range;
        pos.set(x, 0.15 + Math.sin(t * 2.2 + v.phase) * 0.12, getPotomacCenterZ(x) + v.zOff);
      });
      // Double-ended boats reverse along the same course and stay upright.
      // Riders and collision bodies share the hull's translation and bob.
      const solidBox = (material, x, y, z, w, h, d) => {
        addDynBox(material, root, x, y, z, w, h, d);
        addMovingPlatformCollider(platform, x, y, z, w, h, d);
      };
      const len = v.barge ? 11.5 : 10.2;
      const wid = v.barge ? 4.4 : 3.6;
      addDynBox(M.holoBlue, root, 0, 0.35, 0, len + 0.6, 0.28, wid + 0.5);
      solidBox(M.steel, 0, 0.85, 0, len, 0.85, wid);
      solidBox(v.accent, 0, 1.32, 0, len + 0.15, 0.18, wid + 0.15);

      if (v.barge) {
        solidBox(M.concrete, -3.6, 2.35, 0, 2.8, 2.1, 3.4);
        addDynBox(M.neonCyan, root, -2.15, 2.65, 0, 0.2, 0.75, 2.8);
        solidBox(M.neonOrange, 0.4, 2.1, -0.9, 3.2, 1.5, 1.4);
        solidBox(M.neonCyan, 0.4, 2.1, 0.9, 3.2, 1.5, 1.4);
        solidBox(M.neonGold, 3.6, 1.95, 0, 2.4, 1.2, 2.6);
      } else {
        solidBox(M.marble, -0.3, 1.95, 0, 6.8, 1.35, 2.9);
        addDynBox(M.winCyan, root, -0.2, 2.0, 0, 6.2, 0.65, 3.02);
        solidBox(M.glassDark, 3.4, 1.6, 0, 1.6, 0.75, 2.2);
        addDynCyl(M.steel, root, -1.6, 3.2, 0, 0.22, 1.6);
        addDynBox(v.accent, root, -1.6, 4.1, 0, 0.45, 0.35, 0.45);
      }
      addDynBox(M.neonGold, root, len * 0.5 + 0.12, 1.05, 0, 0.22, 0.32, 1.2);
      addDynBox(M.neonPink, root, -len * 0.5 - 0.12, 1.05, 0, 0.22, 0.26, 1.4);

    }
  }

  if (previewSection && recordSection('ferries')) return { previewMeshes, detailReady: Promise.resolve() };
  // ---- 14. STREET-LEVEL URBAN COVER (VAULTABLE BARRIERS, SHELTERS, BOLLARDS, PIERS & CAFES) ----
  {
    // The Mall's shelters and benches front pedestrian promenades inside the lawns.
    addBox(M.sidewalk, -14, 0.045, 38, 334, 0.06, 23);
    addBox(M.sidewalk, 24, 0.045, 118, 310, 0.06, 23);
    addBox(M.sidewalk, 22, 0.046, 95, 7, 0.06, 114);
    const shelters = [
      { x: -88, z: 47.8, face: -1, accent: M.neonCyan },
      { x: 46, z: 47.8, face: -1, accent: M.neonGold },
      { x: 96, z: 47.8, face: -1, accent: M.neonCyan },
      { x: -88, z: 28.2, face: 1, accent: M.neonCyan },
      { x: -84, z: 127.8, face: -1, accent: M.neonPurple },
      { x: -22, z: 127.8, face: -1, accent: M.neonCyan },
      { x: 96, z: 127.8, face: -1, accent: M.neonGold },
      { x: 158, z: 127.8, face: -1, accent: M.neonCyan }
    ];
    for (const s of shelters) {
      const backZ = s.z - s.face * 0.85;
      addCyl(M.steel, s.x - 2.3, 1.55, backZ, 0.22, 3.1);
      addCyl(M.steel, s.x + 2.3, 1.55, backZ, 0.22, 3.1);
      addBox(M.holoBlue, s.x, 1.6, backZ, 4.4, 2.4, 0.24, 0, true, { kind: 'shelter_wall', vaultable: true });
      addBox(M.steel, s.x, 3.18, s.z, 5.4, 0.24, 2.1);
      addBox(s.accent, s.x, 3.2, s.z + s.face * 1.05, 5.4, 0.18, 0.16);
      // Vaultable bench
      addBox(M.steel, s.x - 0.3, 0.42, backZ + s.face * 0.55, 3.0, 0.84, 0.72, 0, true, { kind: 'bench', vaultable: true });
      addBox(M.neonGold, s.x - 0.3, 0.86, backZ + s.face * 0.85, 2.8, 0.08, 0.08);
      addBox(M.steel, s.x + 3.0, 1.85, s.z, 0.55, 3.7, 0.45);
      addBox(s.accent, s.x + 3.0, 3.5, s.z, 0.62, 0.45, 0.52);
    }

    // Solid vaultable sidewalk jersey barriers & street planters along K Street & Constitution Ave
    const barriers = [
      { x: -72, z: 127.5, rotY: 0, mat: M.concrete, accent: M.neonPurple },
      { x: -10, z: 127.5, rotY: 0, mat: M.concrete, accent: M.neonCyan },
      { x: 64, z: 127.5, rotY: 0, mat: M.concrete, accent: M.neonGold },
      { x: -72, z: 28.5, rotY: 0, mat: M.marbleDark, accent: M.neonCyan },
      { x: 96, z: 28.5, rotY: 0, mat: M.marbleDark, accent: M.neonGold },
      { x: 96, z: -47.5, rotY: 0, mat: M.concrete, accent: M.neonOrange },
      { x: 148, z: -130.5, rotY: 0, mat: M.concrete, accent: M.neonCyan }
    ];
    for (const b of barriers) {
      addBox(b.mat, b.x, 0.52, b.z, 4.6, 1.04, 0.85, b.rotY, true, { kind: 'jersey_barrier', vaultable: true });
      addBox(b.accent, b.x, 1.06, b.z, 4.6, 0.1, 0.25, b.rotY);
    }

    const holoSigns = [
      { x: -148, z: 46.9, accent: M.neonPink },
      { x: -148, z: 29.1, accent: M.neonCyan },
      { x: -24, z: 46.9, accent: M.neonGold },
      { x: 152, z: 46.9, accent: M.neonCyan },
      { x: -148, z: 126.9, accent: M.neonPink },
      { x: 4, z: 109.1, accent: M.neonPurple },
      { x: 146, z: 109.1, accent: M.neonCyan },
      { x: -86, z: -29.1, accent: M.neonGold },
      { x: 96, z: -46.9, accent: M.neonCyan },
      { x: 158, z: -46.9, accent: M.neonOrange }
    ];
    for (const h of holoSigns) {
      addBox(M.steel, h.x, 0.55, h.z, 0.85, 1.1, 0.42, 0, true, { kind: 'sign_base', vaultable: true });
      addBox(M.holoBlue, h.x, 2.15, h.z, 1.25, 2.0, 0.14);
      addBox(h.accent, h.x, 3.22, h.z, 1.35, 0.22, 0.26);
    }

    const bollardZones = [
      { ix: -118, iz: 38 }, { ix: -56, iz: 38 }, { ix: 22, iz: 38 }, { ix: 124, iz: 38 },
      { ix: -56, iz: 118 }, { ix: 22, iz: 118 }, { ix: 124, iz: 118 }
    ];
    for (const bz of bollardZones) {
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const bx = bz.ix + sx * 9.8;
          const bzz = bz.iz + sz * 9.8;
          addCyl(M.steel, bx, 0.55, bzz, 0.34, 1.1, true, { kind: 'bollard', vaultable: true });
          addBox(M.neonCyan, bx, 1.12, bzz, 0.28, 0.14, 0.28);
        }
      }
    }

    // Georgetown Waterfront Piers aligned dynamically with curved Potomac north bank!
    const pierXs = [-205, -158, -140];
    for (let i = 0; i < pierXs.length; i++) {
      const px = pierXs[i];
      const bankZ = getPotomacCenterZ(px) + getPotomacHalfWidth(px);
      const pierZ = bankZ - 4.4;
      addBox(M.brickNeo, px, 0.45, pierZ, 4.0, 0.32, 9.8, 0, false);
      addSurfaceBox(px, 0.45, pierZ, 4.0, 0.32, 9.8, 0, { kind: 'pier' });
      registerBridgeFootprint(px, pierZ, 2.1, 5.0, 0);
      addBox(M.neonGold, px - 1.85, 0.66, pierZ, 0.12, 0.1, 9.5);
      addBox(M.neonGold, px + 1.85, 0.66, pierZ, 0.12, 0.1, 9.5);
      for (const pzOff of [-2.8, 0.5, 3.8]) {
        addCyl(M.steel, px - 1.65, 0.55, pierZ + pzOff, 0.34, 1.8);
        addCyl(M.steel, px + 1.65, 0.55, pierZ + pzOff, 0.34, 1.8);
        addBox(M.neonCyan, px - 1.65, 1.5, pierZ + pzOff, 0.26, 0.18, 0.26);
        addBox(M.neonCyan, px + 1.65, 1.5, pierZ + pzOff, 0.26, 0.18, 0.26);
      }
      const boatX = px + (i % 2 === 0 ? 3.2 : -3.2);
      addBox(M.marble, boatX, 0.38, pierZ - 1.4, 1.9, 0.55, 4.6);
      addBox(M.glassDark, boatX, 0.78, pierZ - 1.0, 1.4, 0.42, 2.0);
      addBox(M.neonCyan, boatX, 0.68, pierZ - 1.4, 1.98, 0.1, 4.4);
    }

    // Georgetown Waterfront & Rowhouse Cafe Awnings + Solid Patio Tables (vaultable)
    const cafes = [
      { x: -158, z: getPotomacCenterZ(-158) + getPotomacHalfWidth(-158) + 4.2, rotY: 0, awning: M.neonPink },
      { x: -145, z: getPotomacCenterZ(-145) + getPotomacHalfWidth(-145) + 4.2, rotY: 0, awning: M.neonGold },
      { x: -133, z: getPotomacCenterZ(-133) + getPotomacHalfWidth(-133) + 4.2, rotY: 0, awning: M.neonOrange },
      { x: -126.8, z: 58, rotY: Math.PI / 2, awning: M.neonPink },
      { x: -126.8, z: 76, rotY: Math.PI / 2, awning: M.neonGold },
      { x: -126.8, z: 94, rotY: Math.PI / 2, awning: M.neonCyan },
      { x: -169.4, z: 60, rotY: -Math.PI / 2, awning: M.neonOrange },
      { x: -169.4, z: 80, rotY: -Math.PI / 2, awning: M.neonPink },
      { x: -169.4, z: 100, rotY: -Math.PI / 2, awning: M.neonGold }
    ];
    for (const c of cafes) {
      const cos = Math.cos(c.rotY), sin = Math.sin(c.rotY);
      const local = (lx, lz) => [c.x + lx * cos + lz * sin, c.z - lx * sin + lz * cos];
      addBox(M.brickNeo, c.x, 3.1, c.z, 5.2, 0.24, 2.4, c.rotY);
      const [tx, tz] = local(0, -1.2);
      addBox(c.awning, tx, 2.95, tz, 5.3, 0.22, 0.22, c.rotY);
      for (const px of [-2.3, 2.3]) {
        const [p1x, p1z] = local(px, -1.0);
        const [p2x, p2z] = local(px, 1.0);
        addCyl(M.steel, p1x, 1.5, p1z, 0.14, 3.0);
        addCyl(M.steel, p2x, 1.5, p2z, 0.14, 3.0);
      }
      for (const txOff of [-1.25, 1.25]) {
        const [tbx, tbz] = local(txOff, -0.15);
        addCyl(M.steel, tbx, 0.45, tbz, 0.2, 0.9);
        addCyl(M.marble, tbx, 0.92, tbz, 1.15, 0.14, true, { kind: 'table', vaultable: true });
        addBox(M.neonGold, tbx, 1.08, tbz, 0.2, 0.24, 0.2);
      }
    }
  }

  if (previewSection && recordSection('street-cover')) return { previewMeshes, detailReady: Promise.resolve() };
  // ---- 15. HYPER-DENSITY PASS (street furniture, canopy, facades, micro-POIs) ----
  chunkingActive = true;
  function makeThinProxy(x, y, z, sx, sy, sz, rotY = 0) {
    return {
      _thin: true,
      isVisible: true,
      isPickable: false,
      position: { x, y, z },
      rotation: { x: 0, y: rotY, z: 0 },
      scaling: { x: sx, y: sy, z: sz },
      setEnabled: _thinNoop
    };
  }
  function pushMegaThin(shape, material, x, y, z, sx, sy, sz, rotY = 0, skyline = false) {
    if (!material) return makeThinProxy(x, y, z, sx, sy, sz, rotY);
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const key = `${cx},${cz}|${shape}|${material.name}|${skyline}`;
    let batch = megaBatches.get(key);
    if (!batch) {
      batch = { cx, cz, shape, material, matrices: [], skyline };
      megaBatches.set(key, batch);
    }
    const arr = batch.matrices;
    if (rotY) {
      const c = Math.cos(rotY);
      const s = Math.sin(rotY);
      arr.push(
        c * sx, 0, -s * sx, 0,
        0, sy, 0, 0,
        s * sz, 0, c * sz, 0,
        x, y, z, 1
      );
    } else {
      arr.push(
        sx, 0, 0, 0,
        0, sy, 0, 0,
        0, 0, sz, 0,
        x, y, z, 1
      );
    }
    return makeThinProxy(x, y, z, sx, sy, sz, rotY);
  }
  const megaAddBox = (material, x, y, z, w, h, d, rotY = 0, collide = false, meta = {}) => {
    if (material === M.grass || material === M.blossomGround) landscapedGround.push({ x, z, w, d });
    if (collide) {
      if (Math.abs(rotY) >= 0.001) {
        addOBB(x, z, w * 0.5, d * 0.5, rotY, y - h * 0.5, y + h * 0.5, meta);
      } else {
        addAABBCollider(x, y, z, w, h, d, meta);
      }
    }
    return pushMegaThin('box', material, x, y, z, w, h, d, rotY);
  };
  const megaAddCyl = (material, x, y, z, diam, h, collide = false, meta = {}) => {
    if (collide) {
      addAABBCollider(x, y, z, diam, h, diam, meta);
    }
    return pushMegaThin('cyl', material, x, y, z, diam, h, diam, 0);
  };
  const megaAddSphere = (material, x, y, z, sx, sy, sz) => {
    return pushMegaThin('sph', material, x, y, z, sx, sy, sz, 0);
  };
  // Preserve thin pavement markings and overhead structures with vehicle clearance.
  // ROAD_PROP_MARGIN keeps megadetail/density clutter off drivable asphalt; road paint
  // (laneDash/crosswalk/asphalt) is authored via addBox directly, not detailAddBox.
  const blocksRoad = (x, y, z, w, h, d, yaw = 0) =>
    y - h * 0.5 < 4.5 && y + h * 0.5 > 0.28 && overlapsDrivableRoad(x, z, w, d, yaw, ROAD_PROP_MARGIN);
  const detailAddBox = (material, x, y, z, w, h, d, yaw = 0, collide = false, meta = {}) =>
    blocksRoad(x, y, z, w, h, d, yaw)
      ? makeThinProxy(x, y, z, w, h, d, yaw)
      : megaAddBox(material, x, y, z, w, h, d, yaw, collide, meta);
  const detailAddCyl = (material, x, y, z, diam, h, collide = false, meta = {}) =>
    blocksRoad(x, y, z, diam, h, diam)
      ? makeThinProxy(x, y, z, diam, h, diam)
      : megaAddCyl(material, x, y, z, diam, h, collide, meta);
  const detailAddSphere = (material, x, y, z, w, h, d) =>
    blocksRoad(x, y, z, w, h, d) ? makeThinProxy(x, y, z, w, h, d) : megaAddSphere(material, x, y, z, w, h, d);
  const detailAddAABB = (x, y, z, w, h, d, meta) =>
    blocksRoad(x, y, z, w, h, d) ? null : addAABBCollider(x, y, z, w, h, d, meta);

  function flushMegaThinInstances(onBatch = null) {
    for (const batch of megaBatches.values()) {
      if (!batch.matrices.length) continue;
      // Babylon stores thin-instance transforms on the geometry's vertex buffers.
      // Give each batch its own geometry so another batch cannot replace those transforms.
      const m = createPrimitive(batch.shape, `mt_${batch.shape[0]}_${megaBatchIndex++}`);
      m.material = batch.material;
      m.isPickable = false;
      m.thinInstanceSetBuffer('matrix', new Float32Array(batch.matrices), 16, true);
      m.doNotSyncBoundingInfo = true;
      m.cullingStrategy = m.constructor?.CULLINGSTRATEGY_BOUNDINGSPHERE_ONLY ?? 1;
      m.freezeWorldMatrix();
      if (onBatch) onBatch(m);
      else if (!batch.skyline) registerChunkMesh(m, (batch.cx + 0.5) * CHUNK_SIZE, (batch.cz + 0.5) * CHUNK_SIZE, true);
    }
    megaBatches.clear();
  }
  // Soft-GL / lite boots (megaDetail 0) skip the 7k+ instance density pass —
  // it is the main SwiftShader hang / multi-minute first-frame source.
  if (MEGA_DETAIL > 0 && (!previewSection || previewSection === 'density')) {
    applyHyperDensity({
      scene, BABYLON, M,
      addBox: detailAddBox, addCyl: detailAddCyl, addSphere: detailAddSphere,
      pushThin: pushMegaThin,
      addSurfaceBox, addAABBCollider: detailAddAABB,
      ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, LANDMARKS,
      getPotomacCenterZ, getPotomacHalfWidth, getAnacostiaCenterX, getAnacostiaHalfWidth,
      isInRockCreek, getDistrictAt, overlapsDrivableRoad, ROAD_PROP_MARGIN,
      rand, isWaterAt, isPointInAnyCircle,
      registerChunkMesh, towers: slice6Towers, animated
    });
    flushMegaThinInstances();
  }
  if (previewSection && recordSection('density')) return { previewMeshes, detailReady: Promise.resolve() };
  chunkingActive = false;
  for (const ch of chunks.values()) {
    if (ch.x * ch.x + ch.z * ch.z > 480 * 480) {
      ch.active = false;
      for (let i = 0; i < ch.meshes.length; i++) ch.meshes[i].setEnabled(false);
    }
  }
  // ---- 15b. MEGADETAIL PASS (16 authored district/landmark modules, lazy-loaded) ----
  // Keep decorative modules out of the low detail load. The title screen
  // waits for this build so landings and entrances use the finished city.
  const landmarkInteriors = [];
  let detailReady = Promise.resolve();
  if (MEGA_DETAIL > 0) {
    const megaApi = {
      scene, BABYLON, M,
      addBox: detailAddBox, addCyl: detailAddCyl, addSphere: detailAddSphere,
      addDynBox, addDynCyl, addSurfaceBox, addAABBCollider: detailAddAABB,
      ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, LANDMARKS,
      getPotomacCenterZ, getPotomacHalfWidth, getAnacostiaCenterX, getAnacostiaHalfWidth,
      isInRockCreek, getDistrictAt, overlapsDrivableRoad, ROAD_PROP_MARGIN,
      rand, isWaterAt, isPointInAnyCircle,
      registerChunkMesh, towers: slice6Towers, animated,
      detail: MEGA_DETAIL
    };
    const degreeApi = {
      ...megaApi,
      addBox(material, x, y, z, w, h, d, heading = 0, collide = false, meta) {
        return detailAddBox(material, x, y, z, w, h, d, heading * Math.PI / 180, collide, meta);
      }
    };
    const runMega = (name, fn, api = megaApi) => {
      try {
        if (typeof fn !== 'function') return;
        if (previewSection && name !== previewSection) return;
        const sectionApi = previewSection === 'union-depot-10mb'
          ? { ...api, isWaterAt: () => ({ inWater: false }) }
          : api;
        const res = fn(sectionApi);
        if (previewSection) {
          res?.setDetail?.(MEGA_DETAIL);
          flushMegaThinInstances();
          recordSection(name);
        }
        if (res && typeof res.setDetail === 'function') megaLOD.push(res.setDetail);
        if (name === 'interiors' && res && Array.isArray(res.landmarkInteriors)) {
          landmarkInteriors.push(...res.landmarkInteriors);
        }
      } catch (err) {
        if (typeof console !== 'undefined' && console.warn) console.warn('[megadetail] ' + name + ' skipped:', err && err.message ? err.message : err);
      }
    };
    const loadMegaDetail = async () => {
      try {
        const specs = [
          ['mall-monuments', () => import('../_stream/gravegain3dD/megadetail/mall-monuments.js'), (m) => [m.buildMallMonuments]],
          ['capitol-complex', () => import('../_stream/gravegain3dD/megadetail/capitol-complex.js'), (m) => [
            ['capitol-complex', m.buildCapitolComplex],
            ['capitol-boulevard', m.buildCapitolBoulevard],
            ['capitol-annex1', m.buildCapitolAnnex1],
            ['capitol-annex2', m.buildCapitolAnnex2],
            ['capitol-annex3', m.buildCapitolAnnex3],
            ['capitol-annex4', m.buildCapitolAnnex4],
          ]],
          ['kstreet-canyon', () => import('../_stream/gravegain3dD/megadetail/kstreet-canyon.js'), (m) => [m.buildKStreetCanyon]],
          ['georgetown-row', () => import('../_stream/gravegain3dD/megadetail/georgetown-row.js'), (m) => [(a) => m.buildGeorgetownRow(a, { detail: MEGA_DETAIL })]],
          ['tidal-basin', () => import('../_stream/gravegain3dD/megadetail/tidal-basin.js'), (m) => [m.buildTidalBasin]],
          ['pentagon-fortress', () => import('../_stream/gravegain3dD/megadetail/pentagon-fortress.js'), (m) => [m.buildPentagonFortress]],
          ['union-station', () => import('../_stream/gravegain3dD/megadetail/union-station.js'), (m) => [m.buildUnionStation]],
          ['waterways', () => import('../_stream/gravegain3dD/megadetail/waterways.js'), (m) => [(a) => m.buildWaterways(a, { detail: MEGA_DETAIL })]],
          ['spaceport-pad', () => import('../_stream/gravegain3dD/megadetail/spaceport-pad.js'), (m) => [(a) => m.buildSpaceportPad(a, MEGA_DETAIL)]],
          ['interiors', () => import('../_stream/gravegain3dD/megadetail/interiors.js'), (m) => [m.buildInteriors]],
          ...(MEGA_DETAIL >= 2 ? [
            ['streetlife', () => import('../_stream/gravegain3dD/megadetail/streetlife.js'), (m) => [m.buildStreetlife], degreeApi],
          ] : []),
          ['parks-plazas', () => import('../_stream/gravegain3dD/megadetail/parks-plazas.js'), (m) => [m.buildParksPlazas]],
          ...(MEGA_DETAIL >= 2 ? [
            ['nightdressing', () => import('../_stream/gravegain3dD/megadetail/nightdressing.js'), (m) => [m.buildNightDressing], degreeApi],
            ['fleet-variety', () => import('../_stream/gravegain3dD/megadetail/fleet-variety.js'), (m) => [m.buildFleetVariety], degreeApi],
            ['crowd-props', () => import('../_stream/gravegain3dD/megadetail/crowd-props.js'), (m) => [m.buildCrowdProps], degreeApi],
          ] : []),
          ['skyline', () => import('../_stream/gravegain3dD/megadetail/skyline.js'), (m) => [(a) => m.buildSkyline(a, MEGA_DETAIL)]],
        ['georgetown-canal-10mb', () => import('../_stream/gravegain3dD/megadetail/georgetown-canal.js'), (m) => [m.buildGeorgetownCanal]],
        ['capitol-grounds-10mb', () => import('../_stream/gravegain3dD/megadetail/capitol-grounds.js'), (m) => [m.buildCapitolGrounds]],
        ['union-depot-10mb', () => import('../_stream/gravegain3dD/megadetail/union-depot.js'), (m) => [m.buildUnionDepot]],
        ['navy-yard-10mb', () => import('../_stream/gravegain3dD/megadetail/navy-yard.js'), (m) => [m.buildNavyYard]],
        ['street-nav-10mb', () => import('../_stream/gravegain3dD/megadetail/street-nav.js'), (m) => [m.buildStreetNav]],
        ['parks-grove-10mb', () => import('../_stream/gravegain3dD/megadetail/parks-grove.js'), (m) => [m.buildParksGrove]],
        ];
        const selected = previewSection ? specs.filter(([name]) =>
          name === previewSection || (name === 'capitol-complex' && previewSection.startsWith('capitol-') && previewSection !== 'capitol-grounds-10mb')
        ) : specs;
        const settled = await Promise.allSettled(selected.map(([, load]) => load()));
        chunkingActive = true;
        if (previewSection) sectionStart = scene.meshes.length;
        let sliceStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
        for (let i = 0; i < selected.length; i++) {
          const [name, , extract, apiOverride] = selected[i];
          const st = settled[i];
          if (st.status !== 'fulfilled') {
            if (typeof console !== 'undefined' && console.warn) {
              console.warn('[megadetail] ' + name + ' import skipped:', st.reason?.message || st.reason);
            }
            continue;
          }
          const items = extract(st.value);
          for (const item of items) {
            if (Array.isArray(item)) runMega(item[0], item[1], apiOverride || megaApi);
            else runMega(name, item, apiOverride || megaApi);
          }
          const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
          if (nowMs - sliceStart >= 10 && i + 1 < selected.length) {
            await new Promise((resolve) => setTimeout(resolve, 0));
            sliceStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
          }
        }
        flushMegaThinInstances();
        chunkingActive = false;
        lastChunkRadius = 0; // Apply the current camera and quality radius on the next update.
        lastMegaDetail = -1;
        bumpActiveList();
      } catch (err) {
        chunkingActive = false;
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[megadetail] async load skipped:', err && err.message ? err.message : err);
        }
      }
    };
    detailReady = loadMegaDetail();
  }

  // ---- Traffic light cycling animation ----

  // ---- Physics & World Query APIs (AABB + Rotated OBB) ----
  function toLocal(x, z, b) {
    const dx = x - b.cx;
    const dz = z - b.cz;
    return [dx * b.cosY - dz * b.sinY, dx * b.sinY + dz * b.cosY];
  }

  function toWorldDelta(lx, lz, b) {
    return [lx * b.cosY + lz * b.sinY, -lx * b.sinY + lz * b.cosY];
  }

  function pointInsideColliderFootprint(x, z, b, pad = 0) {
    if (b.radius !== undefined) return (x - b.cx) ** 2 + (z - b.cz) ** 2 <= (b.radius + pad) ** 2;
    if (b.isOBB) {
      const [lx, lz] = toLocal(x, z, b);
      return Math.abs(lx) <= b.halfW + pad && Math.abs(lz) <= b.halfD + pad;
    }
    return x >= b.minX - pad && x <= b.maxX + pad && z >= b.minZ - pad && z <= b.maxZ + pad;
  }

  function resolveCircleCollision(pos, radius, height = 2.0, opts = null) {
    const skipLowVaultable = !!(opts && opts.skipLowVaultable);
    let hit = false;
    for (let pass = 0; pass < 2; pass++) {
      const vid = ++visitCounter;
      const gx0 = Math.floor((pos.x - radius) / CELL);
      const gx1 = Math.floor((pos.x + radius) / CELL);
      const gz0 = Math.floor((pos.z - radius) / CELL);
      const gz1 = Math.floor((pos.z + radius) / CELL);
      let passHit = false;
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const list = colliderGrid.get(cellKey(gx, gz));
          if (!list) continue;
          for (let i = 0; i < list.length; i++) {
            const b = list[i];
            if (b.visited === vid) continue;
            b.visited = vid;
            if (opts && opts.ignoreCollider && b === opts.ignoreCollider) continue;
            // Vehicles can clear low vaultable street furniture (bollards, jersey barriers, benches).
            if (skipLowVaultable && b.vaultable !== false && b.maxY <= 1.45) continue;
            if (pos.y >= b.maxY - 0.05 || pos.y + height <= b.minY + 0.05) continue;

            if (b.isOBB) {
              const [lx, lz] = toLocal(pos.x, pos.z, b);
              const clx = Math.max(-b.halfW, Math.min(lx, b.halfW));
              const clz = Math.max(-b.halfD, Math.min(lz, b.halfD));
              const dlx = lx - clx;
              const dlz = lz - clz;
              const d2 = dlx * dlx + dlz * dlz;
              if (d2 < radius * radius) {
                hit = true;
                passHit = true;
                let plx = 0, plz = 0;
                const d = Math.sqrt(d2);
                if (d > 0.0001) {
                  const push = radius - d;
                  plx = (dlx / d) * push;
                  plz = (dlz / d) * push;
                } else {
                  const penL = lx + b.halfW;
                  const penR = b.halfW - lx;
                  const penB = lz + b.halfD;
                  const penF = b.halfD - lz;
                  const m = Math.min(penL, penR, penB, penF);
                  if (m === penL) plx = -(penL + radius);
                  else if (m === penR) plx = penR + radius;
                  else if (m === penB) plz = -(penB + radius);
                  else plz = penF + radius;
                }
                const [wx, wz] = toWorldDelta(plx, plz, b);
                pos.x += wx;
                pos.z += wz;
              }
            } else {
              const cx = Math.max(b.minX, Math.min(pos.x, b.maxX));
              const cz = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
              const dx = pos.x - cx;
              const dz = pos.z - cz;
              const d2 = dx * dx + dz * dz;
              if (d2 < radius * radius) {
                hit = true;
                passHit = true;
                const d = Math.sqrt(d2);
                if (d > 0.0001) {
                  const push = radius - d;
                  pos.x += (dx / d) * push;
                  pos.z += (dz / d) * push;
                } else {
                  const penL = pos.x - b.minX;
                  const penR = b.maxX - pos.x;
                  const penB = pos.z - b.minZ;
                  const penF = b.maxZ - pos.z;
                  const m = Math.min(penL, penR, penB, penF);
                  if (m === penL) pos.x -= (penL + radius);
                  else if (m === penR) pos.x += (penR + radius);
                  else if (m === penB) pos.z -= (penB + radius);
                  else pos.z += (penF + radius);
                }
              }
            }
          }
        }
      }
      if (!passHit) break;
    }
    return hit;
  }

  function resolveCircleMotion(pos, fromX, fromZ, radius, height, opts) {
    const dx = pos.x - fromX;
    const dz = pos.z - fromZ;
    const steps = Math.ceil(Math.hypot(dx, dz) / radius);
    if (steps <= 1) return resolveCircleCollision(pos, radius, height, opts);

    // Advance by at most the footprint radius so a thin wall cannot fall
    // between two otherwise clear vehicle positions.
    for (let step = 1; step <= steps; step++) {
      pos.x = fromX + dx * step / steps;
      pos.z = fromZ + dz * step / steps;
      if (resolveCircleCollision(pos, radius, height, opts)) return true;
    }
    return false;
  }

  // 3D Kay-Kajiya slab ray vs box [minX..maxX, minY..maxY, minZ..maxZ]
  function raySlab3D(ox, oy, oz, dx, dy, dz, minX, maxX, minY, maxY, minZ, maxZ) {
    let tMin = 0;
    let tMax = 1;
    let entryAxis = -1;
    const axes = [
      [ox, dx, minX, maxX],
      [oy, dy, minY, maxY],
      [oz, dz, minZ, maxZ]
    ];
    for (let a = 0; a < 3; a++) {
      const o = axes[a][0], d = axes[a][1], lo = axes[a][2], hi = axes[a][3];
      if (Math.abs(d) < 1e-7) {
        if (o < lo || o > hi) return null;
      } else {
        let t1 = (lo - o) / d;
        let t2 = (hi - o) / d;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        if (t1 >= 0 && (t1 > tMin || entryAxis < 0)) {
          tMin = t1;
          entryAxis = a;
        }
        tMax = Math.min(tMax, t2);
        if (tMin > tMax) return null;
      }
    }
    return { tMin, tMax, entryAxis };
  }

  function firstColliderContact(origin, target, forCamera, radius = 0) {
    const dx = target.x - origin.x;
    const dy = target.y - origin.y;
    const dz = target.z - origin.z;
    const vid = ++visitCounter;
    const gx0 = Math.floor((Math.min(origin.x, target.x) - radius) / CELL);
    const gx1 = Math.floor((Math.max(origin.x, target.x) + radius) / CELL);
    const gz0 = Math.floor((Math.min(origin.z, target.z) - radius) / CELL);
    const gz1 = Math.floor((Math.max(origin.z, target.z) + radius) / CELL);

    let contact = null;
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const list = colliderGrid.get(cellKey(gx, gz));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          if (b.visited === vid) continue;
          b.visited = vid;
          if (forCamera && b.maxY <= 2.0) continue;

          let lx = origin.x;
          let lz = origin.z;
          let ldx = dx;
          let ldz = dz;
          if (b.isOBB) {
            [lx, lz] = toLocal(origin.x, origin.z, b);
            ldx = dx * b.cosY - dz * b.sinY;
            ldz = dx * b.sinY + dz * b.cosY;
          }
          const hit = raySlab3D(lx, origin.y, lz, ldx, dy, ldz,
            (b.isOBB ? -b.halfW : b.minX) - radius,
            (b.isOBB ? b.halfW : b.maxX) + radius,
            b.minY - radius, b.maxY + radius,
            (b.isOBB ? -b.halfD : b.minZ) - radius,
            (b.isOBB ? b.halfD : b.maxZ) + radius);
          if (!hit || (radius === 0 && hit.tMin <= (forCamera ? 0.01 : 0)) ||
            (contact && hit.tMin >= contact.t)) continue;
          const nx = hit.entryAxis === 0 ? -Math.sign(ldx) : 0;
          const ny = hit.entryAxis === 1 ? -Math.sign(dy) : 0;
          const nz = hit.entryAxis === 2 ? -Math.sign(ldz) : 0;
          const [normalX, normalZ] = b.isOBB ? toWorldDelta(nx, nz, b) : [nx, nz];
          contact = { t: hit.tMin, normalX, normalY: ny, normalZ };
        }
      }
    }

    return contact;
  }

  function sweepProjectile(origin, target, radius) {
    return firstColliderContact(origin, target, false, radius);
  }

  function raycastOcclusion(origin, target, margin = 0.45, forCamera = true) {
    const dx = target.x - origin.x;
    const dy = target.y - origin.y;
    const dz = target.z - origin.z;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.001) return target.clone();

    const contact = firstColliderContact(origin, target, forCamera);
    if (contact && contact.t < 1) {
      const clampedDist = Math.max(forCamera ? 0.6 : 0, contact.t * len - margin);
      const s = clampedDist / len;
      return new BABYLON.Vector3(origin.x + dx * s, origin.y + dy * s, origin.z + dz * s);
    }
    return target.clone();
  }

  function getFootstepSurface(pos) {
    for (const circle of CIRCLES) {
      const distance = Math.hypot(pos.x - circle.x, pos.z - circle.z);
      if (distance <= circle.innerR && Math.abs(pos.y - 0.53) < 0.12) return 'soft';
      if (distance <= circle.outerR) return 'hard';
    }
    if (pos.y > 0.24) return 'hard';
    for (const road of ROADS) {
      const dx = road.x2 - road.x1;
      const dz = road.z2 - road.z1;
      const t = ((pos.x - road.x1) * dx + (pos.z - road.z1) * dz) / (dx * dx + dz * dz);
      if (t >= 0 && t <= 1 && Math.hypot(pos.x - road.x1 - dx * t, pos.z - road.z1 - dz * t) <= road.width * 0.5 + 1.6) {
        return 'hard';
      }
    }
    const overlaps = ({ x, z, w, d }) => Math.abs(pos.x - x) <= w * 0.5 && Math.abs(pos.z - z) <= d * 0.5;
    const chunk = chunks.get(`${Math.floor(pos.x / CHUNK_SIZE)},${Math.floor(pos.z / CHUNK_SIZE)}`);
    return landscapedGround.some(overlaps) || chunk?.lawns?.some(overlaps) ? 'soft' : 'hard';
  }

  // Floor queries must not treat tall props (arcade shafts, pillars, towers) as
  // walkable decks — that used to report K Street at y≈11 and lift cars onto
  // column tops. Ceilings still see every collider for headroom / occlusion.
  function isWalkableFloorCollider(b) {
    if (!b) return false;
    const kind = String(b.kind || '');
    if (/^(surface|bridge|plaza|steps|parking|courtyard|garage_bay|kiosk_pad|pier|walk|park-path|circle_island|deck|pad|road)$/i.test(kind)) {
      return true;
    }
    const thickness = (b.maxY || 0) - (b.minY || 0);
    if (b.vaultable && thickness < 2.6 && (b.maxY || 0) < 6) return true;
    if (thickness < 1.35 && (b.maxY || 0) < 3.2) return true;
    return false;
  }

  function findSurfaceHeight(x, z, radius, limitY, ceiling) {
    let bestY = ceiling ? Infinity : 0;
    const vid = ++visitCounter;
    const gx0 = Math.floor((x - radius) / CELL);
    const gx1 = Math.floor((x + radius) / CELL);
    const gz0 = Math.floor((z - radius) / CELL);
    const gz1 = Math.floor((z + radius) / CELL);

    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const key = cellKey(gx, gz);
        for (const grid of [surfaceGrid, colliderGrid]) {
          const list = grid.get(key);
          if (!list) continue;
          for (const b of list) {
            if (b.visited === vid) continue;
            b.visited = vid;
            if (!ceiling && grid === colliderGrid && !isWalkableFloorCollider(b)) continue;
            const y = ceiling ? b.minY : b.maxY;
            const isCloser = ceiling ? y >= limitY && y < bestY : y <= limitY && y > bestY;
            if (isCloser && pointInsideColliderFootprint(x, z, b, radius)) bestY = y;
          }
        }
      }
    }
    return bestY;
  }

  function getSurfaceHeight(x, z, currentY = 100, radius = 0.55, stepHeight = 0.45) {
    const found = findSurfaceHeight(x, z, radius, currentY + stepHeight, false);
    // 3D terrain: analytic hill domes count as walkable ground when nothing
    // built sits above them (roads/terraces keep priority via the grid).
    return Math.max(found, terrainHeight(x, z));
  }

  function getCeilingHeight(x, z, headY, radius) {
    return findSurfaceHeight(x, z, radius, headY, true);
  }

  function isWaterAt(x, z) {
    // Exempt bridges & waterfront piers
    for (let i = 0; i < bridges.length; i++) {
      const br = bridges[i];
      if (x < br.minX || x > br.maxX || z < br.minZ || z > br.maxZ) continue;
      if (Math.abs(br.rotY) < 0.001) {
        _dryWaterResult.bankPos.set(x, 0.44, z);
        return _dryWaterResult;
      }
      const [lx, lz] = toLocal(x, z, br);
      if (Math.abs(lx) <= br.halfW && Math.abs(lz) <= br.halfD) {
        _dryWaterResult.bankPos.set(x, 0.44, z);
        return _dryWaterResult;
      }
    }

    // Curved Potomac River
    const potZ = getPotomacCenterZ(x);
    const potHW = getPotomacHalfWidth(x);
    if (Math.abs(z - potZ) < potHW) {
      const bankZ = z >= potZ ? potZ + potHW + 2.6 : potZ - potHW - 2.6;
      return { inWater: true, bankPos: new BABYLON.Vector3(x, 0.18, bankZ) };
    }

    // Anacostia River (Navy Yard / SE waterfront) — clamped to authored curve span
    {
      const a0 = ANACOSTIA_CURVE[0].z, a1 = ANACOSTIA_CURVE[ANACOSTIA_CURVE.length - 1].z;
      if (z <= a0 && z >= a1) {
        const anaX = getAnacostiaCenterX(z);
        const anaHW = getAnacostiaHalfWidth(z);
        if (Math.abs(x - anaX) < anaHW) {
          const bankX = x >= anaX ? anaX + anaHW + 2.6 : anaX - anaHW - 2.6;
          return { inWater: true, bankPos: new BABYLON.Vector3(bankX, 0.18, z) };
        }
      }
    }

    // Rock Creek corridor
    if (isInRockCreek(x, z)) {
      const bankX = x >= ROCK_CREEK.x ? ROCK_CREEK.x + ROCK_CREEK.halfW + 2.0 : ROCK_CREEK.x - ROCK_CREEK.halfW - 2.0;
      return { inWater: true, bankPos: new BABYLON.Vector3(bankX, 0.18, z) };
    }

    // Georgetown Canal
    if (x >= GEORGETOWN_CANAL.x0 && x <= GEORGETOWN_CANAL.x1 && Math.abs(z - GEORGETOWN_CANAL.z) < GEORGETOWN_CANAL.halfW) {
      const bankZ = z >= GEORGETOWN_CANAL.z ? GEORGETOWN_CANAL.z + GEORGETOWN_CANAL.halfW + 1.8 : GEORGETOWN_CANAL.z - GEORGETOWN_CANAL.halfW - 1.8;
      return { inWater: true, bankPos: new BABYLON.Vector3(x, 0.18, bankZ) };
    }

    // Tidal Basin (minus Jefferson Rotunda island)
    const dBasin = Math.hypot(x - TIDAL_BASIN.x, z - TIDAL_BASIN.z);
    const dIsland = Math.hypot(x - TIDAL_BASIN.islandX, z - TIDAL_BASIN.islandZ);
    if (dBasin < TIDAL_BASIN.radius && dIsland > TIDAL_BASIN.islandR) {
      const ang = Math.atan2(z - TIDAL_BASIN.z, x - TIDAL_BASIN.x);
      return {
        inWater: true,
        bankPos: new BABYLON.Vector3(
          TIDAL_BASIN.x + Math.cos(ang) * (TIDAL_BASIN.radius + 2.2),
          0.18,
          TIDAL_BASIN.z + Math.sin(ang) * (TIDAL_BASIN.radius + 2.2)
        )
      };
    }

    // Reflecting Pool
    if (x >= REFLECTING_POOL.x0 && x <= REFLECTING_POOL.x1 && z >= REFLECTING_POOL.z0 && z <= REFLECTING_POOL.z1) {
      const bankZ = z >= 0 ? REFLECTING_POOL.z1 + 2.0 : REFLECTING_POOL.z0 - 2.0;
      return { inWater: true, bankPos: new BABYLON.Vector3(x, 0.18, bankZ) };
    }

    _dryWaterResult.bankPos.set(x, 0.12, z);
    return _dryWaterResult;
  }

  function hasHeadroomAt(x, baseY, z, radius = 0.45) {
    const vid = ++visitCounter;
    const gx0 = Math.floor((x - radius) / CELL);
    const gx1 = Math.floor((x + radius) / CELL);
    const gz0 = Math.floor((z - radius) / CELL);
    const gz1 = Math.floor((z + radius) / CELL);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const list = colliderGrid.get(cellKey(gx, gz));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          if (b.visited === vid) continue;
          b.visited = vid;
          if (b.maxY <= baseY + 0.1 || b.minY >= baseY + 1.85) continue;
          if (pointInsideColliderFootprint(x, z, b, radius)) return false;
        }
      }
    }
    return true;
  }

  function probeVaultOrMantle(pos, forwardDir, playerRadius = 0.65) {
    const fLen = Math.hypot(forwardDir.x, forwardDir.z);
    if (fLen < 1e-4) return null;
    const fx = forwardDir.x / fLen;
    const fz = forwardDir.z / fLen;

    const maxScan = 2.55;
    const vid = ++visitCounter;
    const endX = pos.x + fx * (maxScan + playerRadius);
    const endZ = pos.z + fz * (maxScan + playerRadius);
    const gx0 = Math.floor((Math.min(pos.x, endX) - playerRadius) / CELL);
    const gx1 = Math.floor((Math.max(pos.x, endX) + playerRadius) / CELL);
    const gz0 = Math.floor((Math.min(pos.z, endZ) - playerRadius) / CELL);
    const gz1 = Math.floor((Math.max(pos.z, endZ) + playerRadius) / CELL);

    let bestCandidate = null;
    let bestT = Infinity;
    const pad = playerRadius * 0.45;

    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const list = colliderGrid.get(cellKey(gx, gz));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          if (b.visited === vid) continue;
          b.visited = vid;
          if (b.vaultable === false) continue;

          const relTop = b.maxY - pos.y;
          if (relTop < 0.45 || relTop > 2.65) continue;

          // Ray-slab in horizontal XZ expanded by pad over probeSpan so exit depth is exact
          const probeSpan = 8.0;
          let slab = null;
          if (b.isOBB) {
            const [lox, loz] = toLocal(pos.x, pos.z, b);
            const ldx = (fx * probeSpan) * b.cosY - (fz * probeSpan) * b.sinY;
            const ldz = (fx * probeSpan) * b.sinY + (fz * probeSpan) * b.cosY;
            slab = raySlab3D(lox, 0, loz, ldx, 0, ldz, -b.halfW - pad, b.halfW + pad, -1, 1, -b.halfD - pad, b.halfD + pad);
          } else {
            slab = raySlab3D(pos.x, 0, pos.z, fx * probeSpan, 0, fz * probeSpan, b.minX - pad, b.maxX + pad, -1, 1, b.minZ - pad, b.maxZ + pad);
          }
          if (!slab || slab.tMax <= 0.01) continue;
          const tEnterDist = slab.tMin * probeSpan;
          if (tEnterDist > maxScan) continue;

          if (tEnterDist < bestT) {
            let unpadded = null;
            if (b.isOBB) {
              const [lox, loz] = toLocal(pos.x, pos.z, b);
              const ldx = (fx * probeSpan) * b.cosY - (fz * probeSpan) * b.sinY;
              const ldz = (fx * probeSpan) * b.sinY + (fz * probeSpan) * b.cosY;
              unpadded = raySlab3D(lox, 0, loz, ldx, 0, ldz, -b.halfW, b.halfW, -1, 1, -b.halfD, b.halfD);
            } else {
              unpadded = raySlab3D(pos.x, 0, pos.z, fx * probeSpan, 0, fz * probeSpan, b.minX, b.maxX, -1, 1, b.minZ, b.maxZ);
            }
            const rawEnter = unpadded ? unpadded.tMin * probeSpan : tEnterDist;
            const exitDist = unpadded ? unpadded.tMax * probeSpan : slab.tMax * probeSpan;
            const obstacleDepth = Math.max(0.25, exitDist - rawEnter);
            bestT = tEnterDist;
            bestCandidate = { b, relTop, tEnterDist: rawEnter, exitDist, obstacleDepth };
          }
        }
      }
    }

    if (!bestCandidate) return null;
    const { b, relTop, tEnterDist, exitDist, obstacleDepth } = bestCandidate;

    if (relTop <= 1.55 && obstacleDepth <= 2.2) {
      const landDist = exitDist + playerRadius + 0.45;
      const lx = pos.x + fx * landDist;
      const lz = pos.z + fz * landDist;
      if (!isWaterAt(lx, lz).inWater && hasHeadroomAt(lx, pos.y, lz, playerRadius * 0.6)) {
        const landY = getSurfaceHeight(lx, lz, b.maxY, playerRadius);
        return {
          kind: 'hurdle',
          obstacleTopY: b.maxY,
          relTop,
          landPos: new BABYLON.Vector3(lx, landY, lz),
          obstacleDepth,
          collider: b
        };
      }
    }

    // Mantle onto top surface
    const mantleDist = tEnterDist + Math.min(obstacleDepth * 0.5, playerRadius + 0.45);
    const mx = pos.x + fx * mantleDist;
    const mz = pos.z + fz * mantleDist;
    if (!hasHeadroomAt(mx, b.maxY, mz, playerRadius * 0.55)) return null;
    return {
      kind: 'mantle',
      obstacleTopY: b.maxY,
      relTop,
      landPos: new BABYLON.Vector3(mx, b.maxY, mz),
      obstacleDepth,
      collider: b
    };
  }

  // ---- Dynamic Day/Sunset/Night + Biome-Reactive Lighting ----
  // One shared mesh gives lamp pools a soft edge without adding a light per streetlamp.
  const streetlightPoolMat = new BABYLON.StandardMaterial('streetlight-pool-material', scene);
  streetlightPoolMat.disableLighting = true;
  streetlightPoolMat.emissiveColor = new BABYLON.Color3(0.25, 0.36, 0.44);
  streetlightPoolMat.alpha = 0;
  streetlightPoolMat.alphaMode = BABYLON.Engine.ALPHA_ADD;
  streetlightPoolMat.disableDepthWrite = true;
  const poolSource = BABYLON.MeshBuilder.CreateCylinder('streetlight-pool-source', {
    diameter: 2, height: 0.008, tessellation: 24
  }, scene);
  const vertices = poolSource.getVerticesData('position');
  const colors = [];
  for (let i = 0; i < vertices.length; i += 3) {
    const distance = Math.hypot(vertices[i], vertices[i + 2]);
    colors.push(1, 1, 1, Math.max(0, 1 - distance));
  }
  poolSource.setVerticesData('color', colors);
  poolSource.hasVertexAlpha = true;
  poolSource.material = streetlightPoolMat;
  poolSource.isVisible = false;
  poolSource.isPickable = false;
  poolSource.setEnabled(false);
  poolSource.doNotSyncBoundingInfo = true;
  poolSource.freezeWorldMatrix();
  const streetlightPools = [];
  for (const [i, light] of streetlightPositions.entries()) {
    const pool = poolSource.createInstance('streetlight-pool-' + i);
    const surface = getSurfaceHeight(light.x, light.z, 1, 0.2);
    pool.position.set(light.x, Math.max(0.184, surface + 0.018), light.z);
    pool.rotation.y = light.rotation;
    pool.scaling.set(5.1, 1, 6.8);
    pool.isVisible = true;
    pool.isPickable = false;
    // NOTE: no per-instance freeze, and instances start ENABLED — this fork
    // never renders instances that were disabled at build; the culler below
    // owns visibility from the first frame.
    streetlightPools.push(pool);
  }

  // Neon spill decals: colored light-bleed quads under lamps (cyan/pink/amber
  // round-robin). Plain material alpha — no vertex colors — riding 5cm above
  // the surface so they survive grazing angles. Culled with the lamp pools.
  const spillTintDefs = [
    { name: 'spill-cyan', emis: [0.10, 0.55, 0.75], alpha: 0.28 },
    { name: 'spill-pink', emis: [0.65, 0.15, 0.45], alpha: 0.26 },
    { name: 'spill-amber', emis: [0.70, 0.45, 0.12], alpha: 0.26 },
  ];
  // Neon spills: crossed vertical glow cards that hop between the nearest
  // lamp/road positions. Ground quads never rasterize in this fork, but
  // vertical planes do (ad banners prove it) — a crossed pair reads as a
  // neon halo from every angle. Keep them additive + depth-write-off so they
  // don't cut opaque cars/trees into translucent shards.
  const SPILL_FOLLOW_N = 12;
  const spillDecals = [];
  for (let i = 0; i < SPILL_FOLLOW_N; i++) {
    const def = spillTintDefs[i % spillTintDefs.length];
    const mat = new BABYLON.StandardMaterial(def.name + '-mat', scene);
    mat.disableLighting = true;
    mat.emissiveColor = new BABYLON.Color3(...def.emis);
    mat.diffuseColor = new BABYLON.Color3(...def.emis);
    mat.alpha = def.alpha;
    mat.disableDepthWrite = true;
    mat.backFaceCulling = false;
    mat.alphaMode = BABYLON.Engine.ALPHA_ADD;
    for (let arm = 0; arm < 2; arm++) {
      const m = BABYLON.MeshBuilder.CreatePlane('neon-spill-' + i + '-' + arm, { width: 5, height: 6 }, scene);
      m.material = mat;
      m.rotation.y = arm * Math.PI / 2;
      m.renderingGroupId = 1;
      m.isVisible = false;
      m.isPickable = false;
      spillDecals.push(m);
    }
  }
  let spillAssigned = false;
  function refreshSpills(view, radius) {
    // Fill the ring with lamp positions near the view (road-ordered scan).
    // Each spot takes a crossed pair (two arms), so step the mesh list by 2.
    let n = 0;
    const r2 = radius * radius;
    const placeSpill = (idx, x, z) => {
      const surface = getSurfaceHeight(x, z, 1, 0.2);
      // Halo base sits on the road deck; lamp samples can catch rails above
      // the street, so clamp absurd heights back to street level.
      const deck = Math.max(0.24, surface + 0.05);
      const y = (deck > 1.5 ? 0.24 : deck) + 2.6;
      for (let arm = 0; arm < 2; arm++) {
        const m = spillDecals[idx * 2 + arm];
        if (!m) continue;
        m.position.set(x, y, z);
        m.isVisible = true;
      }
    };
    const spots = [];
    for (let i = 0; i < streetlightPositions.length && spots.length < SPILL_FOLLOW_N; i++) {
      const lamp = streetlightPositions[i];
      const dx = lamp.x - view.x;
      const dz = lamp.z - view.z;
      if (dx * dx + dz * dz > r2) continue;
      spots.push([lamp.x, lamp.z]);
    }
    // Top up from road centerlines so parks/plazas without lamps still glow.
    if (spots.length < SPILL_FOLLOW_N && typeof ROADS !== 'undefined') {
      const rr2 = Math.min(r2, 60 * 60);
      for (let i = 0; i < ROADS.length && spots.length < SPILL_FOLLOW_N; i++) {
        const r = ROADS[i];
        const dx = r.x2 - r.x1;
        const dz = r.z2 - r.z1;
        const len2 = dx * dx + dz * dz;
        if (len2 < 1) continue;
        let t = ((view.x - r.x1) * dx + (view.z - r.z1) * dz) / len2;
        t = Math.max(0.02, Math.min(0.98, t));
        // Spread along the road so halos don't stack on one point.
        for (let k = -1; k <= 1 && spots.length < SPILL_FOLLOW_N; k++) {
          const tk = Math.max(0.02, Math.min(0.98, t + k * 0.08));
          const px = r.x1 + dx * tk;
          const pz = r.z1 + dz * tk;
          const ddx = px - view.x;
          const ddz = pz - view.z;
          if (ddx * ddx + ddz * ddz > rr2) continue;
          if (ddx * ddx + ddz * ddz < 49) continue;
          spots.push([px, pz]);
        }
      }
    }
    for (let i = 0; i < SPILL_FOLLOW_N; i++) {
      if (i < spots.length) placeSpill(i, spots[i][0], spots[i][1]);
      else for (let arm = 0; arm < 2; arm++) spillDecals[i * 2 + arm].isVisible = false;
    }
    spillAssigned = spots.length > 0;
    return spillAssigned;
  }

  let poolsAtNight = false;
  let poolLevel = -1;
  let poolViewX = Infinity;
  let poolViewZ = Infinity;

  function updateStreetlightPools(view, detail) {
    const night = streetlightPoolMat.alpha > 0.004;
    if (!night) {
      if (poolsAtNight) {
        for (const pool of streetlightPools) pool.setEnabled(false);
        for (const spill of spillDecals) spill.setEnabled(false);
        spillAssigned = false;
      }
      poolsAtNight = false;
      return;
    }
    if (poolsAtNight && poolLevel === detail &&
        (view.x - poolViewX) ** 2 + (view.z - poolViewZ) ** 2 < 8 ** 2) return;
    const radius = [105, 135, 165, 195][detail] ?? 105;
    for (let pi = 0; pi < streetlightPools.length; pi++) {
      const pool = streetlightPools[pi];
      const threshold = radius + (poolLevel === detail && pool.isEnabled() ? 14 : 0);
      const distance = (pool.position.x - view.x) ** 2 + (pool.position.z - view.z) ** 2;
      const visible = distance < threshold ** 2;
      if (pool.isEnabled() !== visible) pool.setEnabled(visible);
    }
    refreshSpills(view, radius);
    poolsAtNight = true;
    poolLevel = detail;
    poolViewX = view.x;
    poolViewZ = view.z;
  }

  let cachedHemi = null;
  let cachedDirLight = null;

  function applyAtmosphere(dayPhase, hemi, dirLight, biomeTint, sunIntensityOverride = null, districtHaze = 0, stormCover = 0, camY = 0, indoors = false) {
    if (hemi) cachedHemi = hemi;
    if (dirLight) cachedDirLight = dirLight;
    const hLight = hemi || cachedHemi;
    const dLight = dirLight || cachedDirLight;

    const sunAngle = dayPhase * Math.PI * 2;
    const sunY = Math.sin(sunAngle);
    const daylight = Math.max(0, Math.min(1, (sunY + 0.25) / 1.1));
    const sunset = Math.max(0, 1 - Math.abs(sunY) * 4.5);

    let skyR = 0.03 + daylight * 0.22 + sunset * 0.42;
    let skyG = 0.05 + daylight * 0.44 + sunset * 0.14;
    let skyB = 0.12 + daylight * 0.68 + sunset * 0.12;

    if (biomeTint) {
      const tint = Array.isArray(biomeTint) ? biomeTint : biomeTint.fogTint;
      if (Array.isArray(tint) && tint.length >= 3) {
        skyR = skyR * 0.78 + tint[0] * 0.28;
        skyG = skyG * 0.78 + tint[1] * 0.28;
        skyB = skyB * 0.78 + tint[2] * 0.28;
      }
    }

    skyR += (0.105 + daylight * 0.04 - skyR) * stormCover * 0.65;
    skyG += (0.135 + daylight * 0.06 - skyG) * stormCover * 0.65;
    skyB += (0.19 + daylight * 0.08 - skyB) * stormCover * 0.65;
    scene.clearColor.set(skyR, skyG, skyB, 1);
    scene.fogColor.set(skyR * 0.9, skyG * 0.9, skyB * 0.95);
    // Fog with altitude falloff (thin air reads clear from a spinner), tight
    // interiors, and clearer night air so distant windows punch through.
    const airK = Math.max(0, Math.min(1, ((camY || 0) - 8) / 120));
    let fogStart = 115 + airK * 205;
    let fogEnd = 1175 + airK * 425 + (1 - daylight) * 120;
    if (indoors) { fogStart = 8; fogEnd = 95; }
    scene.fogStart = fogStart - stormCover * 65;
    scene.fogEnd = fogEnd - districtHaze * 100000 - stormCover * 250;

    if (hLight) hLight.intensity = 0.42 + daylight * 0.58;
    if (dLight) {
      dLight.intensity = sunIntensityOverride !== null ? sunIntensityOverride : (0.28 + daylight * 0.85) * (1 - stormCover * 0.58);
      dLight.direction.set(Math.cos(sunAngle) * 0.6, -Math.max(0.25, Math.abs(sunY)), -0.35);
    }

    const nightBoost = 0.35 + (1 - daylight) * 0.85;
    streetlightPoolMat.alpha = (1 - daylight) ** 2 * (0.33 + lastRoadWetness * 0.11);
    M.lampGlow.emissiveColor.set(0.65 * nightBoost, 0.88 * nightBoost, 1.0 * nightBoost);
    M.winCyan.emissiveColor.set(0.14 * nightBoost, 0.55 * nightBoost, 0.85 * nightBoost);
    M.winGold.emissiveColor.set(0.75 * nightBoost, 0.54 * nightBoost, 0.20 * nightBoost);
    M.winPink.emissiveColor.set(0.65 * nightBoost, 0.22 * nightBoost, 0.48 * nightBoost);
  }

  const dryAsphaltPower = M.asphalt.specularPower;
  let lastRoadWetness = -1;
  let lastRoadNight = -1;
  function setRoadWetness(wetness, nightF = 0) {
    if (wetness === lastRoadWetness && nightF === lastRoadNight) return;
    lastRoadWetness = wetness;
    lastRoadNight = nightF;
    // Night gloss: streets read damp and reflective under neon even when dry.
    const gloss = Math.min(1, wetness + nightF * 0.45);
    M.asphalt.diffuseColor.set(0.09 - gloss * 0.035, 0.10 - gloss * 0.035, 0.13 - gloss * 0.026);
    M.asphalt.specularColor.set(0.22 + gloss * 0.38, 0.24 + gloss * 0.42, 0.28 + gloss * 0.48);
    M.asphalt.specularPower = dryAsphaltPower + gloss * 64;
  }

  function updateTimeOfDay(dayPhase, hemi, dirLight, biomeTint = null, districtHaze = 0, stormCover = 0, camY = 0, indoors = false) {
    applyAtmosphere(dayPhase, hemi, dirLight, biomeTint, null, districtHaze, stormCover, camY, indoors);
  }

  function setTimeOfDay(phase, sunIntensity, biomeTint = null) {
    applyAtmosphere(phase, cachedHemi, cachedDirLight, biomeTint, typeof sunIntensity === 'number' ? sunIntensity : null);
  }

  // Static placement helpers freeze their own meshes. Moving city geometry uses live transforms.
  for (const mat of scene.materials) {
    if (!mat || typeof mat.freeze !== 'function') continue;
    const mn = mat.name || '';
    if (mn.includes('water') || mn.includes('road') || mn.includes('sky') || mn.includes('emissive')) continue;
    mat.freeze();
  }

  function getLandmarkPlaque(x, z, radius = 18) {
    let best = null;
    let bestDist = radius;
    for (const lm of LANDMARKS) {
      const d = Math.hypot(x - lm.x, z - lm.z);
      if (d < bestDist) {
        bestDist = d;
        best = lm;
      }
    }
    return best ? { id: best.id, name: best.name, icon: best.icon, plaque: best.plaque || best.name, dist: bestDist } : null;
  }

  function getDistrictWeatherBias(x, z) {
    const d = getDistrictAt(x, z);
    return (d && d.weatherBias) ? d.weatherBias : 'clear';
  }

  return {
    colliders,
    obbs,
    surfaces,
    bridges,
    shardMeshes,
    landmarkInteriors,
    detailReady,
    previewMeshes,
    addOBB,
    removeOBB,
    resolveCircleCollision,
    resolveCircleMotion,
    raycastOcclusion,
    sweepProjectile,
    probeVaultOrMantle,
    getRampHeight,
    getSurfaceHeight,
    getCeilingHeight,
    carryPlatformRider,
    getFootstepSurface,
    isWaterAt,
    getDistrictAt,
    getDistrictWeatherBias,
    getLandmarkPlaque,
    updateTimeOfDay,
    setRoadWetness,
    debugPools: (x, z) => {
      let on = 0;
      let best = Infinity;
      let bx = 0, bz = 0;
      for (const pool of streetlightPools) {
        try {
          if (pool.isEnabled()) on++;
          const d = Math.hypot(pool.position.x - x, pool.position.z - z);
          if (d < best) { best = d; bx = pool.position.x; bz = pool.position.z; }
        } catch { /* ignore */ }
      }
      let sOn = 0;
      let sbest = Infinity;
      let sx = 0, sz = 0, sy = 0;
      for (const m of spillDecals) {
        try {
          if (m.isVisible) sOn++;
          const d = Math.hypot(m.position.x - x, m.position.z - z);
          if (d < sbest) { sbest = d; sx = m.position.x; sy = m.position.y; sz = m.position.z; }
        } catch { /* ignore */ }
      }
      return { total: streetlightPools.length, on, nearest: +best.toFixed(1), nx: +bx.toFixed(1), nz: +bz.toFixed(1), alpha: +streetlightPoolMat.alpha.toFixed(3), spills: spillDecals.length, spillsOn: sOn, sNear: +sbest.toFixed(1), sx: +sx.toFixed(1), sy: +sy.toFixed(2), sz: +sz.toFixed(1) };
    },
    findCrosswalk(pos) {
      let nearest = null;
      let distance = 11;
      for (const entry of crosswalkEntries) {
        const next = Math.hypot(pos.x - entry.x, pos.z - entry.z);
        if (next < distance) { nearest = entry; distance = next; }
      }
      return nearest;
    },
    hasTrafficSignal: (x, z) => signalPositions.has(x + ',' + z),
    setTimeOfDay,
    update(t, dt, view = null, detail = 0, platformTime = t) {
      if (view) {
        // view may be a Vector3 or {x,y,z,fx,fz} — forward optional.
        updateChunks(view, detail, dt);
        updateStreetlightPools(view, detail);
      }
      // Per-frame megadetail LOD: run setDetail handles once per detail change,
      // forward (view, detail) so module animated callbacks can LOD-gate too.
      // Extra args are harmless to legacy (t, dt) callbacks.
      if (detail !== lastMegaDetail) {
        lastMegaDetail = detail;
        for (let i = 0; i < megaLOD.length; i++) {
          try { megaLOD[i](detail); } catch (err) { /* guarded: LOD never breaks the frame */ }
        }
      }
      for (let i = 0; i < animated.length; i++) animated[i](t, dt, view, detail);
      updateMovingPlatforms(platformTime);
    }
  };
}

export const buildCity = buildFuturisticDC;
