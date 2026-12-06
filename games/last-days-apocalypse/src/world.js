/**
 * 64m chunk ring + Oakridge house — textured grounds, better trees, loot markers.
 */

import {
  Color3, MeshBuilder, Vector3,
} from '../vendor/babylon-lda.js';
import { createZombie, ARCHETYPES } from './zombies.js';
import { rollLoot } from './materials.js';
import { zoneAt } from './zones.js';
import {
  createMaterialLibrary,
  buildImprovedTree,
  buildPineTree,
  buildLootMarker,
  createZombieVisual,
  castShadow,
  receiveShadow,
} from './visuals.js';
import {
  coastProximity,
  displaceGroundMesh,
  pickGroundMaterial,
  treeDensityForZone,
  usePineCanopy,
  buildGlobalWater,
  spawnBeachDressing,
  sampleElevation,
  riverProximity,
  feetYAt,
} from './env-terrain.js';
import { addDisplacedGroundCollider } from './physics.js';
import { dressChunkEnvironment, dressOakridgeRing } from './dense-env.js';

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

export function createWorld(scene, atmo = null) {
  const mats = createMaterialLibrary(scene);
  const groundMat = mats.asphalt;
  const grassMat = mats.grass;
  const wallMat = mats.wall;
  const floorMat = mats.floor;
  const roofMat = mats.roof;
  const woodMat = mats.wood;
  const scrapMat = mats.scrap;

  const chunks = new Map();
  const lootPiles = [];
  const zombies = [];
  const placedBuilds = [];
  const lootMarkers = [];
  const craftStations = [];
  const scavengeFx = [];
  const barricadeFx = [];
  let physicsApi = null;

  let starterInterior = null;
  const globalWater = buildGlobalWater(scene, mats);

  function buildHouse(originX, originZ) {
    const root = { meshes: [], doors: [], windows: [], floors: [] };
    const cutawayMeshes = [];
    const interactives = [];
    const baseY = sampleElevation(originX, originZ);

    const slab = MeshBuilder.CreateBox('slab', { width: 10, height: 0.25, depth: 8 }, scene);
    slab.position = new Vector3(originX, 0.125, originZ);
    slab.material = floorMat;
    receiveShadow(slab);
    root.meshes.push(slab);
    root.floors.push({ y: 0.25, mesh: slab });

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
        castShadow(atmo, left);
        castShadow(atmo, right);
        root.meshes.push(left, right);
        root.doors.push({ x: originX, z: originZ + 4, open: true });

        // Door frame lintel
        const lintel = MeshBuilder.CreateBox('lintel', { width: 3.2, height: 0.25, depth: 0.3 }, scene);
        lintel.position = new Vector3(originX, 2.9, originZ + 4);
        lintel.material = woodMat;
        root.meshes.push(lintel);
        continue;
      }
      const wall = MeshBuilder.CreateBox('wall', { width: s.w, height: 3, depth: s.d }, scene);
      wall.position = new Vector3(originX + s.x, s.y, originZ + s.z);
      wall.material = wallMat;
      castShadow(atmo, wall);
      root.meshes.push(wall);

      // Window cutouts as dark panes on side walls
      if (Math.abs(s.x) > 1) {
        for (const wz of [-1.5, 1.5]) {
          const pane = MeshBuilder.CreateBox('win', { width: 0.08, height: 1.1, depth: 1.2 }, scene);
          pane.position = new Vector3(originX + s.x * 0.98, 1.6, originZ + wz);
          pane.material = mats.glass;
          root.meshes.push(pane);
          root.windows.push(pane);
        }
      }
    }

    for (let i = 0; i < 8; i++) {
      const step = MeshBuilder.CreateBox('step', { width: 1.2, height: 0.2, depth: 0.4 }, scene);
      step.position = new Vector3(originX + 3.5, 0.2 + i * 0.35, originZ - 2 + i * 0.35);
      step.material = woodMat;
      root.meshes.push(step);
    }

    // Stair rail
    const rail = MeshBuilder.CreateBox('rail', { width: 0.08, height: 2.6, depth: 0.08 }, scene);
    rail.position = new Vector3(originX + 2.8, 1.4, originZ - 0.5);
    rail.material = woodMat;
    root.meshes.push(rail);

    const floor2 = MeshBuilder.CreateBox('floor2', { width: 10, height: 0.2, depth: 8 }, scene);
    floor2.position = new Vector3(originX, 3.1, originZ);
    floor2.material = floorMat;
    floor2.metadata = { cutaway: 'upper' };
    cutawayMeshes.push(floor2);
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
      wall.material = mats.plaster;
      wall.metadata = { cutaway: 'upper' };
      cutawayMeshes.push(wall);
      castShadow(atmo, wall);
      root.meshes.push(wall);
    }

    // Pitched roof (two slabs)
    for (const side of [-1, 1]) {
      const roof = MeshBuilder.CreateBox('roof', { width: 11, height: 0.18, depth: 5.2 }, scene);
      roof.position = new Vector3(originX, 6.35, originZ + side * 2.2);
      roof.rotation.x = side * 0.38;
      roof.material = roofMat;
      roof.metadata = { cutaway: 'roof' };
      cutawayMeshes.push(roof);
      castShadow(atmo, roof);
      root.meshes.push(roof);
    }

    const bed = MeshBuilder.CreateBox('bed', { width: 2, height: 0.35, depth: 1.4 }, scene);
    bed.position = new Vector3(originX - 2.5, 3.4, originZ - 2);
    bed.material = mats.mattress;
    bed.metadata = { cutaway: 'upper', interact: 'sleep', surfaceMod: 1.15 };
    cutawayMeshes.push(bed);
    root.meshes.push(bed);
    interactives.push({
      mesh: bed,
      x: bed.position.x,
      z: bed.position.z,
      y: bed.position.y,
      interact: 'sleep',
      surfaceMod: 1.15,
    });
    const pillow = MeshBuilder.CreateBox('pillow', { width: 0.6, height: 0.15, depth: 0.4 }, scene);
    pillow.position = new Vector3(originX - 2.5, 3.65, originZ - 2.4);
    pillow.material = mats.plaster;
    pillow.metadata = { cutaway: 'upper' };
    cutawayMeshes.push(pillow);
    root.meshes.push(pillow);

    const bench = MeshBuilder.CreateBox('bench', { width: 1.8, height: 0.85, depth: 0.75 }, scene);
    bench.position = new Vector3(originX + 2.5, 0.5, originZ - 2.5);
    bench.material = woodMat;
    bench.metadata = { interact: 'craft' };
    root.meshes.push(bench);
    const vise = MeshBuilder.CreateBox('vise', { width: 0.3, height: 0.25, depth: 0.3 }, scene);
    vise.position = new Vector3(originX + 2.9, 1.05, originZ - 2.5);
    vise.material = mats.metal;
    root.meshes.push(vise);
    craftStations.push({
      id: 'oakridge_workbench',
      label: 'Oakridge Workbench',
      x: originX + 2.5,
      z: originZ - 2.5,
      mesh: bench,
    });

    // Interior clutter
    for (const [cx, cz, w, d] of [[-3, 1, 0.9, 0.5], [1.5, 2, 1.1, 0.4]]) {
      const crate = MeshBuilder.CreateBox('icrate', { width: w, height: 0.5, depth: d }, scene);
      crate.position = new Vector3(originX + cx, 0.35, originZ + cz);
      crate.material = woodMat;
      root.meshes.push(crate);
    }

    // Front porch slab + posts
    const porch = MeshBuilder.CreateBox('porch', { width: 4.2, height: 0.18, depth: 1.8 }, scene);
    porch.position = new Vector3(originX, 0.12, originZ + 5.0);
    porch.material = woodMat;
    receiveShadow(porch);
    root.meshes.push(porch);
    for (const px of [-1.7, 1.7]) {
      const post = MeshBuilder.CreateCylinder('porchPost', { height: 2.4, diameter: 0.14, tessellation: 6 }, scene);
      post.position = new Vector3(originX + px, 1.3, originZ + 5.7);
      post.material = woodMat;
      castShadow(atmo, post);
      root.meshes.push(post);
    }
    const porchRoof = MeshBuilder.CreateBox('porchRoof', { width: 4.4, height: 0.12, depth: 2.0 }, scene);
    porchRoof.position = new Vector3(originX, 2.55, originZ + 5.05);
    porchRoof.material = roofMat;
    castShadow(atmo, porchRoof);
    root.meshes.push(porchRoof);

    // Chimney
    const chimney = MeshBuilder.CreateBox('chimney', { width: 0.7, height: 2.2, depth: 0.7 }, scene);
    chimney.position = new Vector3(originX - 3.2, 6.8, originZ - 1.5);
    chimney.material = wallMat;
    chimney.metadata = { cutaway: 'roof' };
    castShadow(atmo, chimney);
    root.meshes.push(chimney);

    // Driveway strip to the road
    const drive = MeshBuilder.CreateBox('drive', { width: 3.2, height: 0.06, depth: 7 }, scene);
    drive.position = new Vector3(originX + 7.5, 0.03, originZ + 2);
    drive.material = mats.asphalt;
    receiveShadow(drive);
    root.meshes.push(drive);

    // Yard fence (partial)
    for (let i = 0; i < 8; i++) {
      const fx = originX - 7 + i * 2;
      const post = MeshBuilder.CreateBox(`fenceP_${i}`, { width: 0.12, height: 1.0, depth: 0.12 }, scene);
      post.position = new Vector3(fx, 0.5, originZ - 6.5);
      post.material = woodMat;
      root.meshes.push(post);
      if (i < 7) {
        const rail = MeshBuilder.CreateBox(`fenceR_${i}`, { width: 1.9, height: 0.1, depth: 0.06 }, scene);
        rail.position = new Vector3(fx + 1, 0.7, originZ - 6.5);
        rail.material = woodMat;
        root.meshes.push(rail);
      }
    }

    // Mailbox
    const mailPost = MeshBuilder.CreateCylinder('mailPost', { height: 1.1, diameter: 0.1, tessellation: 5 }, scene);
    mailPost.position = new Vector3(originX + 5.5, 0.55, originZ + 5.5);
    mailPost.material = mats.metal;
    root.meshes.push(mailPost);
    const mailBox = MeshBuilder.CreateBox('mailBox', { width: 0.35, height: 0.25, depth: 0.2 }, scene);
    mailBox.position = new Vector3(originX + 5.5, 1.15, originZ + 5.5);
    mailBox.material = mats.scrap;
    root.meshes.push(mailBox);

    for (const mesh of root.meshes) {
      mesh.position.y += baseY;
    }
    for (const it of interactives) {
      it.y = (it.y ?? 0) + baseY;
    }

    root.interior = {
      id: 'oakridge_starter',
      meshes: root.meshes,
      cutawayMeshes,
      interactives,
      bounds: {
        minX: originX - 5,
        maxX: originX + 5,
        minZ: originZ - 4,
        maxZ: originZ + 4,
        floors: 2,
        floorH: 3,
      },
      stair: { sx: originX + 3.5, sz0: originZ - 2, run: 2.9, halfW: 0.65 },
      door: { x: originX, z: originZ + 4 },
    };
    return root;
  }

  function spawnChunk(cx, cz) {
    const key = chunkKey(cx, cz);
    if (chunks.has(key)) return chunks.get(key);

    const ox = cx * CHUNK_SIZE + CHUNK_SIZE / 2;
    const oz = cz * CHUNK_SIZE + CHUNK_SIZE / 2;
    const ground = MeshBuilder.CreateGround(`g_${key}`, {
      width: CHUNK_SIZE,
      height: CHUNK_SIZE,
      subdivisions: 8,
    }, scene);
    ground.position = new Vector3(ox, 0, oz);
    const zone = zoneAt(ox, oz);
    const coast = coastProximity(ox, oz);
    const elevMid = sampleElevation(ox, oz);
    displaceGroundMesh(ground, ox, oz);
    ground.material = cx === 0 && cz === 0
      ? grassMat
      : pickGroundMaterial(zone, ox, oz, elevMid, mats, coast);
    receiveShadow(ground);

    const props = [];
    const nearOak = Math.abs(cx) <= 1 && Math.abs(cz) <= 1;
    const densMul = treeDensityForZone(zone, ox, oz, coast);
    const treeCount = Math.floor((12 + ((cx * 17 + cz * 31) % 12)) * densMul * (nearOak ? 1.45 : 1));
    for (let i = 0; i < treeCount; i++) {
      const seed = Math.abs(Math.sin(cx * 12.3 + cz * 7.1 + i * 3.7));
      const tx = ox + (seed - 0.5) * (CHUNK_SIZE - 6);
      const tz = oz + (Math.abs(Math.sin(seed * 40)) - 0.5) * (CHUNK_SIZE - 6);
      // Keep a clear yard around the starter house, but ring it with canopy.
      if (cx === 0 && cz === 0 && Math.hypot(tx, tz + 2) < 11) continue;
      const ty = sampleElevation(tx, tz);
      const pine = usePineCanopy(zone, tx, tz);
      const tree = pine
        ? buildPineTree(scene, tx, tz, mats, seed)
        : buildImprovedTree(scene, tx, tz, mats, seed);
      for (const m of tree) {
        m.position.y += ty;
        castShadow(atmo, m);
      }
      props.push(...tree);

      // Undergrowth
      if (seed > 0.28) {
        const bush = MeshBuilder.CreateSphere(`bush_${key}_${i}`, { diameter: 0.7 + seed * 0.5, segments: 4 }, scene);
        bush.position = new Vector3(tx + 1.2, ty + 0.3, tz - 0.8);
        bush.scaling.y = 0.6;
        bush.material = seed > 0.7 ? mats.foliageDry : mats.foliage;
        castShadow(atmo, bush);
        props.push(bush);
      }
    }

    // Tree clusters (read as groves, not uniform scatter)
    if (nearOak || densMul > 0.85) {
      const groves = nearOak ? 6 : 2;
      for (let g = 0; g < groves; g++) {
        const gSeed = Math.abs(Math.sin(cx * 3.1 + cz * 5.7 + g * 2.3));
        const gx = ox + (gSeed - 0.5) * 50;
        const gz = oz + (Math.abs(Math.cos(gSeed * 19)) - 0.5) * 50;
        if (cx === 0 && cz === 0 && Math.hypot(gx, gz + 2) < 9) continue;
        for (let t = 0; t < 3 + Math.floor(gSeed * 2); t++) {
          const ang = (t / 4) * Math.PI * 2 + gSeed;
          const tx = gx + Math.cos(ang) * (1.2 + gSeed);
          const tz = gz + Math.sin(ang) * (1.2 + gSeed);
          const pine = usePineCanopy(zone, tx, tz);
          const tree = pine
            ? buildPineTree(scene, tx, tz, mats, gSeed + t * 0.1)
            : buildImprovedTree(scene, tx, tz, mats, gSeed + t * 0.07);
          const te = sampleElevation(tx, tz);
          for (const m of tree) {
            m.position.y += te;
            castShadow(atmo, m);
          }
          props.push(...tree);
        }
      }
    }

    // Starter yard hedges (readable silhouette from iso cam)
    if (cx === 0 && cz === 0) {
      const hedgeSpots = [
        [-8, -8], [8, -9], [-9, 4], [11, 6], [-6, 9], [6, -11], [-12, -3], [13, -5],
      ];
      for (const [hx, hz] of hedgeSpots) {
        const hedge = MeshBuilder.CreateBox(`hedge_${hx}_${hz}`, {
          width: 1.6 + Math.abs(hx) * 0.02,
          height: 1.1,
          depth: 0.7,
        }, scene);
        const hElev = sampleElevation(hx, hz);
        hedge.position = new Vector3(hx, hElev + 0.55, hz);
        hedge.material = mats.foliage;
        castShadow(atmo, hedge);
        props.push(hedge);
      }
      // Accent trees framing the lot
      for (const [tx, tz, seed] of [[-10, 8, 0.3], [12, -10, 0.55], [-14, -10, 0.2], [15, 10, 0.7]]) {
        const tElev = sampleElevation(tx, tz);
        const tree = buildImprovedTree(scene, tx, tz, mats, seed);
        for (const m of tree) {
          m.position.y += tElev;
          castShadow(atmo, m);
        }
        props.push(...tree);
      }
    }

    dressChunkEnvironment(scene, cx, cz, ox, oz, zone, mats, atmo, props, castShadow);

    // Debris / rocks — rockier at elevation or campVance
    const rockN = zone.id === 'campVance' || elevMid > 8 ? 11 : nearOak ? 8 : 5;
    for (let i = 0; i < rockN; i++) {
      const seed = Math.abs(Math.cos(cx * 5.5 + cz * 2.1 + i));
      const rx = ox + (seed - 0.5) * (CHUNK_SIZE - 10);
      const rz = oz + (Math.abs(Math.sin(seed * 9)) - 0.5) * (CHUNK_SIZE - 10);
      if (cx === 0 && cz === 0 && Math.hypot(rx, rz) < 10) continue;
      const rh = sampleElevation(rx, rz);
      const rock = MeshBuilder.CreateSphere(`rk_${key}_${i}`, { diameter: 0.4 + seed * 0.65, segments: 3 }, scene);
      rock.position = new Vector3(rx, rh + 0.15, rz);
      rock.scaling.y = 0.45;
      rock.material = rh > 6 || zone.id === 'campVance' ? mats.rock : mats.metal;
      props.push(rock);
    }

    spawnBeachDressing(scene, ox, oz, mats, coast, props, atmo);

    if (riverProximity(ox, oz) < 22 && zone.id !== 'downtown') {
      const reeds = MeshBuilder.CreateBox(`reed_${key}`, { width: CHUNK_SIZE * 0.4, height: 0.08, depth: 4 }, scene);
      reeds.position = new Vector3(ox, elevMid + 0.12, oz);
      reeds.material = mats.shore;
      props.push(reeds);
    }

    let house = null;
    if (cx === 0 && cz === 0) {
      house = buildHouse(0, -2);
      if (house?.interior) starterInterior = house.interior;
    }

    const lootN = cx === 0 && cz === 0 ? 12 : 4 + ((cx + cz * 3) % 5);
    for (let i = 0; i < lootN; i++) {
      const seed = Math.abs(Math.sin(cx * 9.1 + cz * 4.4 + i * 2.2));
      const lx = ox + (seed - 0.5) * (CHUNK_SIZE - 8);
      const lz = oz + (Math.abs(Math.cos(seed * 20)) - 0.5) * (CHUNK_SIZE - 8);
      if (cx === 0 && cz === 0 && Math.hypot(lx, lz + 2) < 6) continue;
      const lElev = sampleElevation(lx, lz);
      const marker = buildLootMarker(scene, lx, lz, mats, lElev);
      if (atmo?.glow) {
        try { atmo.glow.addIncludedOnlyMesh(marker.flag); } catch { /* */ }
      }
      const defId = rollLoot(() => Math.abs(Math.sin(seed * 100 + i)));
      const entry = {
        mesh: marker.crate,
        flag: marker.flag,
        flagMat: marker.flagMat,
        baseY: marker.baseY,
        x: lx,
        z: lz,
        defId,
        taken: false,
        bobPhase: seed * 6,
      };
      lootPiles.push(entry);
      lootMarkers.push(entry);
      props.push(marker.crate, marker.flag);
    }

    if (cx === 0 && cz === 0) {
      // Keep the opening yard readable — showcase types ring the block, not the porch.
      const showcase = [
        [26, 18, 'shambler'], [32, -12, 'shambler'], [-24, 20, 'sprinter'], [18, 28, 'stalker'],
        [36, 16, 'screamer'], [28, -24, 'bloater'], [-30, -16, 'mimic'], [22, 34, 'alpha'],
        [40, 8, 'brute'],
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
    if (physicsApi?.ok) attachChunkPhysics(chunk);
    chunks.set(key, chunk);
    return chunk;
  }

  function attachChunkPhysics(chunk) {
    if (!physicsApi?.ok || chunk.physics) return;
    const ox = chunk.cx * CHUNK_SIZE + CHUNK_SIZE / 2;
    const oz = chunk.cz * CHUNK_SIZE + CHUNK_SIZE / 2;
    chunk.physics = addDisplacedGroundCollider(
      scene,
      physicsApi.PhysicsAggregate,
      physicsApi.PhysicsShapeType,
      chunk.ground,
      ox,
      oz,
      CHUNK_SIZE,
    );
  }

  function setPhysicsApi(api) {
    physicsApi = api;
    if (!api?.ok) return;
    for (const chunk of chunks.values()) attachChunkPhysics(chunk);
  }

  function attachZombie(z) {
    return z.mesh;
  }

  function spawnActiveZombie(archetypeId, x, z) {
    const a = ARCHETYPES[archetypeId] || ARCHETYPES.shambler;
    const zom = createZombie(archetypeId, x, z);
    const vis = createZombieVisual(scene, archetypeId, a, mats);
    vis.root.position = new Vector3(x, feetYAt(x, z), z);
    castShadow(atmo, vis.root.getChildMeshes?.()[0] || vis.root);
    for (const m of vis.root.getChildMeshes?.() || []) castShadow(atmo, m);
    zom.mesh = vis.root;
    zom.bodyMat = vis.bodyMat;
    if (vis.root.metadata) vis.root.metadata.bodyMat = vis.bodyMat;
    zom.visualHeight = vis.height;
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
        const hideUpper = playerY < 2.5 && (kind === 'upper' || kind === 'roof');
        const hideRoofOnly = playerY >= 2.5 && playerY < 5 && kind === 'roof';
        mesh.isVisible = !(hideUpper || hideRoofOnly);
      }
    }
  }

  function syncZombieMeshes(dt = 0.016) {
    for (const z of zombies) {
      if (!z.mesh) continue;
      if (z.hp <= 0) {
        // Brief corpse collapse before despawn
        z.corpseT = (z.corpseT ?? 0.9) - dt;
        const t = Math.max(0, z.corpseT);
        z.mesh.rotation.x = (1 - t / 0.9) * 1.35;
        z.mesh.position.y = feetYAt(z.x, z.z) - 0.15 * (1 - t / 0.9);
        const hide = t <= 0;
        z.mesh.setEnabled?.(!hide);
        if (z.mesh.isVisible != null) z.mesh.isVisible = !hide;
        for (const c of z.mesh.getChildMeshes?.() || []) {
          c.isVisible = !hide;
          if (c.material?.alpha != null) c.material.alpha = Math.min(1, t / 0.5);
        }
        continue;
      }
      z.mesh.position.x = z.x;
      z.mesh.position.z = z.z;
      const strideBob = Math.sin(performance.now() * 0.0035 + z.x * 0.2) * 0.045;
      const chaseBob = z.state === 'chase' ? strideBob * 1.6 : strideBob * 0.6;
      z.mesh.position.y = feetYAt(z.x, z.z) + chaseBob;
      z.mesh.rotation.x = chaseBob * 0.8;
      z.mesh.rotation.y = z.yaw;
      if (z.attackWindup > 0 && z.state === 'chase') {
        const u = Math.min(1, z.attackWindup / 0.38);
        z.mesh.rotation.x = -0.15 - u * 0.55;
        z.mesh.scaling.x = 1 + u * 0.06;
        z.mesh.scaling.z = 1 + u * 0.06;
        const telegraph = z.bodyMat || z.mesh.metadata?.bodyMat;
        if (telegraph?.emissiveColor) {
          telegraph.emissiveColor = new Color3(0.08 + u * 0.35, u * 0.04, u * 0.02);
        }
      } else if (z.mesh.scaling) {
        z.mesh.scaling.x = 1;
        z.mesh.scaling.z = 1;
      }
      if (z.hitReact > 0) {
        z.hitReact = Math.max(0, z.hitReact - dt);
        const kick = Math.sin((z.hitReact / 0.22) * Math.PI) * 0.35;
        z.mesh.position.x -= Math.sin(z.yaw) * kick;
        z.mesh.position.z -= Math.cos(z.yaw) * kick;
        z.mesh.rotation.x = -kick * 0.4;
      }
      z.mesh.setEnabled?.(true);
      if (z.mesh.isVisible != null) z.mesh.isVisible = true;
      for (const c of z.mesh.getChildMeshes?.() || []) c.isVisible = true;
    }
  }

  function pushScavengeFx(fx) {
    if (fx) scavengeFx.push(fx);
  }

  function updateScavengeFx(dt) {
    for (let i = scavengeFx.length - 1; i >= 0; i--) {
      if (!scavengeFx[i].update(dt)) scavengeFx.splice(i, 1);
    }
  }

  function pushBarricadeFx(fx) {
    if (fx) barricadeFx.push(fx);
  }

  function updateBarricadeFx(dt) {
    for (let i = barricadeFx.length - 1; i >= 0; i--) {
      if (!barricadeFx[i].update(dt)) barricadeFx.splice(i, 1);
    }
  }

  function updateLootVisuals(t) {
    for (const loot of lootMarkers) {
      if (!loot.flag) continue;
      if (loot.taken) {
        loot.flag.isVisible = false;
        if (loot.mesh) loot.mesh.isVisible = false;
        continue;
      }
      loot.flag.position.y = loot.baseY + Math.sin(t * 2.2 + loot.bobPhase) * 0.12;
      if (loot.flagMat) {
        const pulse = 0.25 + Math.sin(t * 3 + loot.bobPhase) * 0.12;
        loot.flagMat.emissiveColor = new Color3(pulse + 0.1, pulse * 0.8, 0.02);
      }
    }
  }

  ensureRing(0, 0);
  dressOakridgeRing(scene, atmo, castShadow);

  return {
    chunks,
    lootPiles,
    zombies,
    placedBuilds,
    craftStations,
    starterInterior,
    globalWater,
    ensureRing,
    updateCutaway,
    syncZombieMeshes,
    spawnActiveZombie,
    updateLootVisuals,
    pushScavengeFx,
    updateScavengeFx,
    pushBarricadeFx,
    updateBarricadeFx,
    setPhysicsApi,
    mats: { woodMat, scrapMat, wallMat, ...mats },
  };
}
