import {
  PhysicsAggregate,
  PhysicsShapeType,
} from '../../vendor/babylon.js';
import { SURFACE_IDS } from '../contracts.js';
import { clamp, lerp } from '../core/math.js';
import { ARENA_DEFS, TRACK_DEFS, WORLD_CONNECTOR_ROADS } from '../data/tracks.js';
import { buildChristmasMap, createCustomMesh } from './christmas-map.js';
import { buildChristmasProps } from './props-christmas.js';
import { getWorldMaterials } from './textures.js';
import { TrackSpline } from './track-spline.js';

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function projectToConnector(x, z, road) {
  const { nodes } = road;
  let bestDistSq = Infinity;
  let closest;
  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i];
    const b = nodes[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const lenSq = dx * dx + dz * dz || 1;
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / lenSq, 0, 1);
    const px = a.x + dx * t;
    const pz = a.z + dz * t;
    const dSq = (x - px) * (x - px) + (z - pz) * (z - pz);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      closest = { x: px, y: lerp(a.y, b.y, t), z: pz, yaw: Math.atan2(dx, dz) };
    }
  }
  return { ...closest, dist: Math.sqrt(bestDistSq) };
}

export function sampleArenaFloor(arena, x, z, refY) {
  if (!arena) return -Infinity;
  const sector = Math.PI / 4;
  const halfSector = sector / 2;
  const angle = Math.atan2(z, x);
  const localAngle = angle - Math.round(angle / sector) * sector;
  const octRadius = Math.hypot(x, z) * Math.cos(localAngle) / Math.cos(halfSector);
  return octRadius <= arena.tiers.midRing.outerRadius
    ? arena.getGroundHeightAt(x, z, refY)
    : -Infinity;
}

export function sampleRecoveryFloor(world, position) {
  const { x, y, z } = position;
  const terrain = world.meshHeightAt(x, z);
  let floor = Math.max(terrain, sampleArenaFloor(world.arenaData, x, z, -Infinity));
  if (x >= -315 && x <= 75 && z >= 127.5 && z <= 322.5) floor = Math.max(floor, 0.05);
  for (const road of world.connectorRoads) {
    const p = projectToConnector(x, z, road);
    if (p.dist < road.width * 0.5 - 0.5) floor = Math.max(floor, p.y);
  }
  // Only recover through supported roadbeds. There is intentional driveable space
  // below the viaduct, ramp crest and other elevated structures.
  if (y < terrain + 2.5) {
    const road = world.trackSpline.projectWithBranches(position);
    const { normal, pos, halfWidth, lateralOffset } = road;
    const roadY = pos.y - ((x - pos.x) * normal.x + (z - pos.z) * normal.z) / normal.y;
    if (Math.abs(lateralOffset) < halfWidth - 0.5 && roadY - terrain < 2.5) {
      floor = Math.max(floor, roadY);
    }
  }
  return floor;
}

/**
 * Pure analytical terrain heightfield function for the 1400m x 1400m North Pole valley.
 * Carves the Snowglobe Colosseum & Frozen Lake basins, sculpts roadbed clearance, and raises alpine perimeter ridges.
 * @param {TrackSpline} trackSpline
 * @param {{ carveConnectors?: boolean }} [options]
 */
function nearestBranchOnGround(branch, x, z) {
  const samples = branch?.samples;
  if (!samples || samples.length === 0) return null;
  let best = samples[0];
  let bestD = Infinity;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    const dx = x - s.pos.x;
    const dz = z - s.pos.z;
    const d = dx * dx + dz * dz;
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return { pos: best.pos, halfWidth: best.halfWidth, dist: Math.sqrt(bestD) };
}

export function createTerrainHeightSampler(trackSpline, options = {}) {
  const carveConnectors = Boolean(options.carveConnectors);
  return function heightAt(x, z) {
    // 1. Base rolling snow hills
    const hillA = Math.sin(x * 0.011) * Math.cos(z * 0.013) * 7.5;
    const hillB = Math.sin((x + z) * 0.023) * 3.2;
    const hillC = Math.cos(x * 0.041 - z * 0.037) * 1.4;
    let h = 3.5 + hillA + hillB + hillC;

    // 2. Alpine perimeter ridges (r > 430m rising up to +105m)
    const r = Math.hypot(x, z);
    const ridgeMask = smoothstep(420, 680, r);
    if (ridgeMask > 0) {
      const ang = Math.atan2(z, x);
      const peaks = 0.65 + 0.35 * Math.sin(ang * 7.0 + 0.4) * Math.cos(ang * 3.0 - 0.8);
      const jagged = Math.abs(Math.sin(x * 0.028) * Math.cos(z * 0.028)) * 26;
      h += ridgeMask * (42 + 46 * peaks + jagged);
    }

    // 3. Carve Frozen Lake basin underneath Sector 2 viaduct & Frozen Lake crossing
    const lakeDx = Math.max(0, Math.abs(x + 125) - 210);
    const lakeDz = Math.max(0, Math.abs(z - 220) - 85);
    const lakeDist = Math.hypot(lakeDx, lakeDz);
    const lakeCarve = 1.0 - smoothstep(0, 68, lakeDist);
    if (lakeCarve > 0) {
      h = lerp(h, -4.6, lakeCarve);
    }

    // 4. Carve Snowglobe Colosseum basin at (0, 0)
    const arenaCarve = 1.0 - smoothstep(78, 122, r);
    if (arenaCarve > 0) {
      h = lerp(h, lerp(-1.8, -0.65, smoothstep(38, 58, r)), arenaCarve);
    }

    // 5. Sculpt roadbed clearance for ground-level GP track & branches (bank-aware + smooth viaduct transition)
    const proj = trackSpline.projectPoint({ x, y: 0, z });
    const roadDist = Math.hypot(x - proj.pos.x, z - proj.pos.z);
    if (roadDist < proj.halfWidth + 36) {
      let spanFade = 1.0;
      if (proj.zone === 'glacier-viaduct') {
        spanFade = 1.0 - smoothstep(14.5, 21.0, proj.pos.y);
      } else if (proj.zone === 'starlight-ramp-crest' || proj.zone === 'starlight-ramp') {
        spanFade = 1.0 - smoothstep(16.0, 21.0, proj.pos.y);
      }
      if (spanFade > 0.001) {
        const bankDrop = Math.abs(proj.binormal?.y || 0) * (proj.halfWidth + 4.0);
        const w = (1.0 - smoothstep(proj.halfWidth + 8.5, proj.halfWidth + 34, roadDist)) * spanFade;
        const roadTarget = proj.pos.y - bankDrop - 0.95;
        h = lerp(h, roadTarget, w);
      }
    }

    for (const branch of trackSpline.getAllBranches()) {
      const bp = nearestBranchOnGround(branch, x, z);
      if (!bp) continue;
      const bDist = bp.dist;
      if (bDist < bp.halfWidth + 28 && bp.pos.y < 14.5) {
        const bed = bp.pos.y - 0.26;
        // Seat the snow up to the shortcut. A lower-only carve left the ribbon
        // hanging over pits, so the road looked like it was hovering.
        const seat = 1.0 - smoothstep(bp.halfWidth + 0.6, bp.halfWidth + 8.5, bDist);
        if (seat > 0.001) h = lerp(h, bed, seat);
        const ceiling = bp.pos.y - 0.18;
        if (bDist <= bp.halfWidth + 1.2 && h > ceiling) h = ceiling;
        if (roadDist < proj.halfWidth + 1.4) {
          const mainSurf = proj.pos.y + (proj.binormal?.y || 0) * (proj.lateralOffset || 0);
          if (h > mainSurf - 0.2) h = mainSurf - 0.2;
        }
      }
    }

    if (carveConnectors) {
      for (let i = 0; i < WORLD_CONNECTOR_ROADS.length; i++) {
        const road = WORLD_CONNECTOR_ROADS[i];
        const rp = projectToConnector(x, z, road);
        const hw = (road.width ?? 16) * 0.5;
        if (rp.dist < hw + 22) {
          const cw = 1.0 - smoothstep(hw + 5.5, hw + 21, rp.dist);
          h = Math.min(h, lerp(h, rp.y - 0.95, cw));
        }
      }
    }

    return h;
  };
}

export const TERRAIN_MESH_SIZE = 1400;
export const TERRAIN_MESH_SEGS = 176;

function terrainGridMetrics(segs = TERRAIN_MESH_SEGS) {
  const size = TERRAIN_MESH_SIZE;
  const half = size * 0.5;
  const cols = segs + 1;
  const step = size / segs;
  return { size, half, segs, cols, step };
}

function sampleTerrainGrid(positions, cols, segs, half, step, x, z) {
  const gx = clamp((x + half) / step, 0, segs);
  const gz = clamp((z + half) / step, 0, segs);
  const col = Math.min(Math.floor(gx), segs - 1);
  const row = Math.min(Math.floor(gz), segs - 1);
  const u = gx - col;
  const v = gz - row;
  const a = (row * cols + col) * 3 + 1;
  const b = a + cols * 3;
  const c = b + 3;
  const d = a + 3;
  return positions[a] * (1 - Math.max(u, v)) + positions[c] * Math.min(u, v) +
    (u > v ? positions[d] * (u - v) : positions[b] * (v - u));
}

function triangleVertices(cols, segs, half, step, x, z) {
  const gx = clamp((x + half) / step, 0, segs);
  const gz = clamp((z + half) / step, 0, segs);
  const col = Math.min(Math.floor(gx), segs - 1);
  const row = Math.min(Math.floor(gz), segs - 1);
  const u = gx - col;
  const v = gz - row;
  const a = row * cols + col;
  const b = a + cols;
  const c = b + 1;
  const d = a + 1;
  return u > v ? [a, d, c] : [a, b, c];
}

function roadSurfaceY(sample, lat) {
  return sample.pos.y + (sample.binormal?.y || 0) * lat;
}

function collectRoadClearanceSamples(trackSpline) {
  const out = [];
  const pushSample = (sample) => {
    if (!sample?.pos) return;
    out.push(sample);
  };
  for (const sample of trackSpline.samples || []) pushSample(sample);
  for (const branch of trackSpline.getAllBranches?.() || []) {
    for (const sample of branch.samples || []) pushSample(sample);
  }
  return out;
}

/**
 * The coarse snow mesh interpolates between carved roadbed vertices and nearby
 * hills. That interpolation can rise through a shortcut edge, or leave the
 * rendered snow well below the road. Pull the covering triangle down wherever
 * the mesh would otherwise cut through the drivable surface.
 */
function seatTerrainUnderRoads(positions, trackSpline, metrics) {
  if (!trackSpline) return;
  const { cols, segs, half, step } = metrics;
  const samples = collectRoadClearanceSamples(trackSpline);
  const clearance = 0.1;
  for (let iter = 0; iter < 5; iter++) {
    let changed = false;
    for (let i = 0; i < samples.length; i++) {
      const sample = samples[i];
      const halfW = sample.halfWidth || 8;
      for (const lat of [-halfW, 0, halfW]) {
        const x = sample.pos.x + (sample.binormal?.x || 0) * lat;
        const z = sample.pos.z + (sample.binormal?.z || 0) * lat;
        const roadY = roadSurfaceY(sample, lat);
        const meshY = sampleTerrainGrid(positions, cols, segs, half, step, x, z);
        const limit = roadY - clearance;
        if (meshY <= limit) continue;
        const drop = meshY - limit;
        const verts = triangleVertices(cols, segs, half, step, x, z);
        for (let v = 0; v < verts.length; v++) {
          positions[verts[v] * 3 + 1] -= drop;
        }
        changed = true;
      }
    }
    if (!changed) break;
  }
}

export function createTerrainMeshSampler(heightAt, trackSpline) {
  const metrics = terrainGridMetrics();
  const { cols, segs, half, step } = metrics;
  const positions = new Array(cols * cols * 3);
  for (let i = 0; i <= segs; i++) {
    const z = -half + i * step;
    for (let j = 0; j <= segs; j++) {
      const x = -half + j * step;
      const vIdx = i * cols + j;
      positions[vIdx * 3] = x;
      positions[vIdx * 3 + 1] = heightAt(x, z);
      positions[vIdx * 3 + 2] = z;
    }
  }
  seatTerrainUnderRoads(positions, trackSpline, metrics);
  return function meshHeightAt(x, z) {
    return sampleTerrainGrid(positions, cols, segs, half, step, x, z);
  };
}

function buildSculptedTerrain(scene, heightAt, mats, trackSpline) {
  const { half, segs, cols, step } = terrainGridMetrics();

  const positions = new Array(cols * cols * 3);
  const normals = new Array(cols * cols * 3);
  const uvs = new Array(cols * cols * 2);
  const colors = new Array(cols * cols * 4);
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const z = -half + i * step;
    for (let j = 0; j <= segs; j++) {
      const x = -half + j * step;
      const y = heightAt(x, z);
      const vIdx = i * cols + j;
      positions[vIdx * 3 + 0] = x;
      positions[vIdx * 3 + 1] = y;
      positions[vIdx * 3 + 2] = z;
      uvs[vIdx * 2 + 0] = j / segs;
      uvs[vIdx * 2 + 1] = i / segs;
    }
  }

  seatTerrainUnderRoads(positions, trackSpline, { cols, segs, half, step });

  // Central-difference terrain normals + alpine ridge snow-sparkle & lakeside frosted shoreline shading
  for (let i = 0; i <= segs; i++) {
    const z = -half + i * step;
    for (let j = 0; j <= segs; j++) {
      const x = -half + j * step;
      const vIdx = i * cols + j;
      const y = positions[vIdx * 3 + 1];
      const iL = i * cols + Math.max(0, j - 1);
      const iR = i * cols + Math.min(segs, j + 1);
      const iD = Math.max(0, i - 1) * cols + j;
      const iU = Math.min(segs, i + 1) * cols + j;
      const spanX = Math.max(step, (Math.min(segs, j + 1) - Math.max(0, j - 1)) * step);
      const spanZ = Math.max(step, (Math.min(segs, i + 1) - Math.max(0, i - 1)) * step);
      let nx = positions[iL * 3 + 1] - positions[iR * 3 + 1];
      let ny = spanX;
      let nz = positions[iD * 3 + 1] - positions[iU * 3 + 1];
      ny = Math.max(ny, spanZ);
      const inv = 1 / (Math.hypot(nx, ny, nz) || 1);
      nx *= inv;
      ny *= inv;
      nz *= inv;
      normals[vIdx * 3 + 0] = nx;
      normals[vIdx * 3 + 1] = ny;
      normals[vIdx * 3 + 2] = nz;

      // Base soft twilight snow tint
      let cr = 0.89;
      let cg = 0.94;
      let cb = 1.0;

      // Lakeside frosted shoreline & submerged basin tint
      const lakeDx = Math.max(0, Math.abs(x + 125) - 210);
      const lakeDz = Math.max(0, Math.abs(z - 220) - 85);
      const lakeDist = Math.hypot(lakeDx, lakeDz);
      const shoreMask = (1.0 - smoothstep(8, 76, lakeDist)) * (1.0 - smoothstep(1.2, 6.2, y));
      if (shoreMask > 0) {
        const deepFactor = smoothstep(0.4, -3.5, y);
        const shoreR = lerp(0.72, 0.45, deepFactor);
        const shoreG = lerp(0.91, 0.72, deepFactor);
        const shoreB = lerp(1.0, 0.94, deepFactor);
        cr = lerp(cr, shoreR, shoreMask);
        cg = lerp(cg, shoreG, shoreMask);
        cb = lerp(cb, shoreB, shoreMask);
      }

      // Cool blue-slate cliff shading on steep alpine ridge slopes
      const steepMask = smoothstep(0.92, 0.68, ny);
      if (steepMask > 0) {
        cr = lerp(cr, 0.67, steepMask * 0.85);
        cg = lerp(cg, 0.78, steepMask * 0.75);
        cb = lerp(cb, 0.96, steepMask * 0.55);
      }

      // High alpine ridge snow-sparkle crests
      const ridgeCrest = smoothstep(16, 54, y) * smoothstep(0.7, 0.92, ny);
      if (ridgeCrest > 0) {
        const glint = 0.5 + 0.5 * Math.sin(x * 0.47 + z * 0.53);
        const sparkleBoost = 0.96 + glint * 0.04;
        cr = lerp(cr, sparkleBoost, ridgeCrest);
        cg = lerp(cg, sparkleBoost, ridgeCrest);
        cb = lerp(cb, 1.0, ridgeCrest);
      }

      colors[vIdx * 4 + 0] = clamp(cr, 0, 1);
      colors[vIdx * 4 + 1] = clamp(cg, 0, 1);
      colors[vIdx * 4 + 2] = clamp(cb, 0, 1);
      colors[vIdx * 4 + 3] = 1.0;
    }
  }

  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < segs; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, c, b, a, d, c);
    }
  }

  const terrainMesh = createCustomMesh('sculptedAlpineTerrain', { positions, normals, uvs, indices }, scene);
  terrainMesh.setVerticesData('color', colors, false);
  terrainMesh.material = mats.snowTerrain;
  terrainMesh.receiveShadows = true;
  terrainMesh.metadata = {
    surfaceId: SURFACE_IDS.DEEP_SNOW_OFFROAD,
    surfaceZone: 'alpine-terrain',
  };

  let terrainCollider = null;
  if (scene.isPhysicsEnabled?.()) {
    terrainCollider = new PhysicsAggregate(
      terrainMesh,
      PhysicsShapeType.MESH,
      { mass: 0, friction: 0.45, restitution: 0.02 },
      scene
    );
  }

  function meshHeightAt(x, z) {
    return sampleTerrainGrid(positions, cols, segs, half, step, x, z);
  }
  return { terrainMesh, terrainCollider, meshHeightAt };
}

/**
 * Build the complete 3D North Pole Christmas World (terrain, textures, GP circuit,
 * Snowglobe Colosseum arena, ThinInstance props, sky dome, and aurora ribbons).
 * @param {import('../../vendor/babylon.js').Scene} scene
 * @param {{ trackId?: string, arenaId?: string, quality?: string }} [options]
 */
export function buildWorld(scene, options = {}) {
  const trackId = options.trackId || 'north-pole-gp';
  const arenaId = options.arenaId || 'snowglobe-colosseum';
  const openWorld = Boolean(options.openWorld);
  const trackDef = TRACK_DEFS[trackId] || TRACK_DEFS['north-pole-gp'];
  const arenaData = ARENA_DEFS[arenaId] || ARENA_DEFS['snowglobe-colosseum'];

  const trackSpline = new TrackSpline(trackDef);
  const mats = getWorldMaterials(scene);
  trackSpline.clampBranchHeightsToTerrain(createTerrainHeightSampler(trackSpline, { carveConnectors: openWorld }));
  const heightAt = createTerrainHeightSampler(trackSpline, { carveConnectors: openWorld });
  trackSpline.heightAt = heightAt;

  const { terrainMesh, terrainCollider, meshHeightAt } = buildSculptedTerrain(scene, heightAt, mats, trackSpline);
  const mapHandle = buildChristmasMap(scene, trackSpline, arenaData, { openWorld, heightAt, meshHeightAt });
  const propsHandle = buildChristmasProps(scene, trackSpline, heightAt, { ...options, openWorld });

  let elapsed = 0;

  return {
    trackId: trackDef.id,
    openWorld,
    trackSpline,
    arenaData,
    connectorRoads: openWorld ? WORLD_CONNECTOR_ROADS : [],
    terrainMesh,
    heightAt,
    meshHeightAt,
    skyDome: propsHandle.skyDome,
    moonMesh: propsHandle.moonMesh,
    auroraMeshes: propsHandle.auroraMeshes,
    update(dt) {
      elapsed += dt;
      mapHandle.update(dt, elapsed);
      propsHandle.update(dt, elapsed);
    },
    dispose() {
      propsHandle.dispose();
      mapHandle.dispose();
      terrainCollider?.dispose?.();
      terrainMesh.dispose?.();
    },
  };
}
