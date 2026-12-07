import {
  PhysicsAggregate,
  PhysicsShapeType,
} from '../../vendor/babylon.js';
import { SURFACE_IDS } from '../contracts.js';
import { clamp, lerp } from '../core/math.js';
import { ARENA_DEFS, TRACK_DEFS } from '../data/tracks.js';
import { buildChristmasMap, createCustomMesh } from './christmas-map.js';
import { buildChristmasProps } from './props-christmas.js';
import { getWorldMaterials } from './textures.js';
import { TrackSpline } from './track-spline.js';

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Pure analytical terrain heightfield function for the 1400m x 1400m North Pole valley.
 * Carves the Snowglobe Colosseum & Frozen Lake basins, sculpts roadbed clearance, and raises alpine perimeter ridges.
 * @param {TrackSpline} trackSpline
 */
export function createTerrainHeightSampler(trackSpline) {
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
      h = lerp(h, -1.8, arenaCarve);
    }

    // 5. Sculpt roadbed clearance for ground-level GP track & branches (skip elevated viaduct & ramp jump)
    const proj = trackSpline.projectPoint({ x, y: 0, z });
    const roadDist = Math.hypot(x - proj.pos.x, z - proj.pos.z);
    if (roadDist < proj.halfWidth + 32) {
      const isViaductSpan = proj.zone === 'glacier-viaduct' && proj.pos.y > 14;
      const isRampAir = proj.zone === 'starlight-ramp-crest' && proj.pos.y > 16;
      if (!isViaductSpan && !isRampAir) {
        const w = 1.0 - smoothstep(proj.halfWidth + 3, proj.halfWidth + 30, roadDist);
        const roadTarget = proj.pos.y - 0.72;
        h = lerp(h, roadTarget, w);
      }
    }

    for (const branch of trackSpline.getAllBranches()) {
      const bp = trackSpline.projectToBranch(branch.id, { x, y: 0, z });
      if (!bp) continue;
      const bDist = Math.hypot(x - bp.pos.x, z - bp.pos.z);
      if (bDist < bp.halfWidth + 24 && bp.pos.y < 14) {
        const bw = 1.0 - smoothstep(bp.halfWidth + 2, bp.halfWidth + 22, bDist);
        h = lerp(h, bp.pos.y - 0.72, bw);
      }
    }

    return h;
  };
}

function buildSculptedTerrain(scene, heightAt, mats) {
  const size = 1400;
  const half = size * 0.5;
  const segs = 112;
  const cols = segs + 1;
  const step = size / segs;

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

  // Central-difference terrain normals + alpine ridge snow-sparkle & lakeside frosted shoreline shading
  const eps = step;
  for (let i = 0; i <= segs; i++) {
    const z = -half + i * step;
    for (let j = 0; j <= segs; j++) {
      const x = -half + j * step;
      const vIdx = i * cols + j;
      const y = positions[vIdx * 3 + 1];
      const hL = heightAt(x - eps, z);
      const hR = heightAt(x + eps, z);
      const hD = heightAt(x, z - eps);
      const hU = heightAt(x, z + eps);
      let nx = hL - hR;
      let ny = 2 * eps;
      let nz = hD - hU;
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

  return { terrainMesh, terrainCollider };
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
  const trackDef = TRACK_DEFS[trackId] || TRACK_DEFS['north-pole-gp'];
  const arenaData = ARENA_DEFS[arenaId] || ARENA_DEFS['snowglobe-colosseum'];

  const trackSpline = new TrackSpline(trackDef);
  const mats = getWorldMaterials(scene);
  const heightAt = createTerrainHeightSampler(trackSpline);

  const { terrainMesh, terrainCollider } = buildSculptedTerrain(scene, heightAt, mats);
  const mapHandle = buildChristmasMap(scene, trackSpline, arenaData);
  const propsHandle = buildChristmasProps(scene, trackSpline, heightAt, options);

  let elapsed = 0;

  return {
    trackSpline,
    arenaData,
    terrainMesh,
    heightAt,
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
