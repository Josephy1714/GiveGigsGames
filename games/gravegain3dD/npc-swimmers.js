// GraveGain3dD: Water civilians — swimsuit spawns, shore/lap swim paths,
// and land-NPC street/water clearance helpers.
// Stroke posing: use realistic-animation.poseSwim (Agent 2) — do not reinvent.
import {
  overlapsDrivableRoad,
  TIDAL_BASIN,
  REFLECTING_POOL,
  GEORGETOWN_CANAL,
  ROCK_CREEK,
  getPotomacCenterZ,
  getPotomacHalfWidth,
  getAnacostiaCenterX,
  getAnacostiaHalfWidth,
  WORLD_BOUNDS
} from './city-data.js';
import { SWIM, swimBuoyantY, sampleWaterSurfaceY } from './swimming.js';

/** How many swimsuit civilians to seed across all Neo-DC water bodies. */
export const SWIMMER_COUNT = 36;

/** Re-export Agent 2 water heights so callers stay in sync with player swim. */
export const WATER_SURFACE_Y = SWIM.SURFACE_Y;
export const SWIM_ROOT_OFFSET = SWIM.ROOT_OFFSET;

/** Bright swimsuit palette (top/bottom pairs). Male uses darker bottoms. */
export const SWIM_SUIT_COLORS = [
  { top: [0.12, 0.62, 0.72], bottom: [0.08, 0.28, 0.42], emis: [0.02, 0.10, 0.12] },
  { top: [0.92, 0.32, 0.42], bottom: [0.72, 0.18, 0.28], emis: [0.12, 0.03, 0.04] },
  { top: [0.95, 0.72, 0.18], bottom: [0.18, 0.22, 0.32], emis: [0.10, 0.06, 0.01] },
  { top: [0.22, 0.78, 0.48], bottom: [0.10, 0.36, 0.28], emis: [0.02, 0.08, 0.04] },
  { top: [0.55, 0.28, 0.82], bottom: [0.28, 0.12, 0.42], emis: [0.05, 0.02, 0.08] },
  { top: [0.98, 0.55, 0.22], bottom: [0.12, 0.14, 0.18], emis: [0.10, 0.04, 0.01] },
  { top: [0.18, 0.42, 0.88], bottom: [0.10, 0.18, 0.48], emis: [0.02, 0.05, 0.12] },
  { top: [0.88, 0.88, 0.92], bottom: [0.08, 0.55, 0.62], emis: [0.06, 0.06, 0.07] }
];

const BODIES = ['tidal', 'reflect', 'canal', 'potomac', 'anacostia', 'rockcreek'];

function clamp(v, a, b) {
  return Math.min(b, Math.max(a, v));
}

function wet(city, x, z) {
  try {
    return !!(city && typeof city.isWaterAt === 'function' && city.isWaterAt(x, z).inWater);
  } catch {
    return false;
  }
}

/** True when a land ped should not stand here (asphalt or water). */
export function isIllegalLandFooting(x, z, city, margin = 0.6) {
  if (overlapsDrivableRoad(x, z, 1.1, 1.1, 0, margin)) return true;
  if (wet(city, x, z)) return true;
  return false;
}

/**
 * Nudge a point off drivable asphalt / out of water onto nearby sidewalk-ish ground.
 * Returns { x, z } (may be unchanged if already clear).
 */
export function nudgeOffStreet(x, z, city, opts = {}) {
  const maxR = opts.maxR ?? 14;
  const steps = opts.steps ?? 10;
  if (!isIllegalLandFooting(x, z, city, opts.margin ?? 0.55)) return { x, z };
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2 + (opts.seed || 0);
    const r = 2.2 + (i % 5) * (maxR / 5);
    const nx = x + Math.cos(a) * r;
    const nz = z + Math.sin(a) * r;
    if (nx < WORLD_BOUNDS.minX + 12 || nx > WORLD_BOUNDS.maxX - 12) continue;
    if (nz < WORLD_BOUNDS.minZ + 12 || nz > WORLD_BOUNDS.maxZ - 12) continue;
    if (!isIllegalLandFooting(nx, nz, city, opts.margin ?? 0.55)) return { x: nx, z: nz };
  }
  // Last resort: shove north/south of the nearest avenue band.
  const alt = [
    { x, z: z + 8 }, { x, z: z - 8 }, { x: x + 8, z }, { x: x - 8, z },
    { x: x + 6, z: z + 6 }, { x: x - 6, z: z - 6 }
  ];
  for (const p of alt) {
    if (!isIllegalLandFooting(p.x, p.z, city, 0.4)) return p;
  }
  return { x, z };
}

/** Landmark seed candidates — then validated with city.isWaterAt. */
function seedCandidates(body, i, n) {
  const t = (i + 0.5) / Math.max(1, n);
  if (body === 'tidal') {
    const ang = t * Math.PI * 2;
    // Outer ring of the basin (shallow edge), clear of Jefferson island.
    const r = TIDAL_BASIN.radius * (0.72 + (i % 3) * 0.07);
    return {
      x: TIDAL_BASIN.x + Math.cos(ang) * r,
      z: TIDAL_BASIN.z + Math.sin(ang) * r,
      lapKind: 'basin'
    };
  }
  if (body === 'reflect') {
    const x = REFLECTING_POOL.x0 + 18 + t * (REFLECTING_POOL.x1 - REFLECTING_POOL.x0 - 36);
    const z = (REFLECTING_POOL.z0 + REFLECTING_POOL.z1) * 0.5 + ((i % 2) * 2 - 1) * 6;
    return { x, z, lapKind: 'pool' };
  }
  if (body === 'canal') {
    const x = GEORGETOWN_CANAL.x0 + 24 + t * (GEORGETOWN_CANAL.x1 - GEORGETOWN_CANAL.x0 - 48);
    const z = GEORGETOWN_CANAL.z + ((i % 2) * 2 - 1) * (GEORGETOWN_CANAL.halfW * 0.45);
    return { x, z, lapKind: 'canal' };
  }
  if (body === 'anacostia') {
    const z = 720 - t * 1100;
    const cx = getAnacostiaCenterX(z);
    const hw = getAnacostiaHalfWidth(z);
    const shore = (i % 2 === 0 ? 1 : -1);
    return { x: cx + shore * hw * 0.72, z, lapKind: 'anacostia', shore };
  }
  if (body === 'rockcreek') {
    const z = ROCK_CREEK.z0 + 40 + t * (ROCK_CREEK.z1 - ROCK_CREEK.z0 - 80);
    const shore = (i % 2 === 0 ? 1 : -1);
    return { x: ROCK_CREEK.x + shore * ROCK_CREEK.halfW * 0.55, z, lapKind: 'rockcreek', shore };
  }
  // Potomac shallow banks — sample along the curve near north/south shore.
  const x = -880 + t * 1680;
  const cz = getPotomacCenterZ(x);
  const hw = getPotomacHalfWidth(x);
  const shore = (i % 2 === 0 ? 1 : -1);
  const z = cz + shore * (hw * 0.78);
  return { x, z, lapKind: 'potomac', shore };
}

/**
 * Find a shallow in-water spawn near a landmark seed using isWaterAt.
 * Prefers points that are wet; falls back along the bank inward.
 */
export function findShallowWaterNear(city, seed, attempts = 12) {
  const base = seedCandidates(seed.body, seed.i, seed.n);
  for (let a = 0; a < attempts; a++) {
    const jitter = a === 0 ? 0 : 3 + a * 1.4;
    const ang = a * 1.7;
    const x = base.x + Math.cos(ang) * jitter;
    const z = base.z + Math.sin(ang) * jitter;
    if (wet(city, x, z)) {
      return { x, z, lapKind: base.lapKind, shore: base.shore ?? 0 };
    }
  }
  // Probe toward basin/pool/canal center from the seed.
  for (let k = 0; k < 8; k++) {
    const u = (k + 1) / 9;
    let x = base.x;
    let z = base.z;
    if (base.lapKind === 'basin') {
      const ang = Math.atan2(base.z - TIDAL_BASIN.z, base.x - TIDAL_BASIN.x);
      const r = TIDAL_BASIN.radius * (0.55 + u * 0.3);
      x = TIDAL_BASIN.x + Math.cos(ang) * r;
      z = TIDAL_BASIN.z + Math.sin(ang) * r;
    } else if (base.lapKind === 'pool') {
      z = (REFLECTING_POOL.z0 + REFLECTING_POOL.z1) * 0.5;
    } else if (base.lapKind === 'canal') {
      z = GEORGETOWN_CANAL.z;
    } else if (base.lapKind === 'anacostia') {
      const cx = getAnacostiaCenterX(base.z);
      x = cx + (base.shore || 1) * getAnacostiaHalfWidth(base.z) * (0.45 + u * 0.3);
    } else if (base.lapKind === 'rockcreek') {
      x = ROCK_CREEK.x + (base.shore || 1) * ROCK_CREEK.halfW * (0.35 + u * 0.35);
    } else {
      const cz = getPotomacCenterZ(base.x);
      z = cz + (base.shore || 1) * getPotomacHalfWidth(base.x) * (0.5 + u * 0.3);
    }
    if (wet(city, x, z)) return { x, z, lapKind: base.lapKind, shore: base.shore ?? 0 };
  }
  return null;
}

/** Allocate body slots across Neo-DC water landmarks (incl. Anacostia + Rock Creek). */
export function allocateSwimmerSlots(count = SWIMMER_COUNT) {
  const slots = [];
  const weights = [0.26, 0.16, 0.16, 0.18, 0.14, 0.10]; // tidal…rockcreek
  const per = weights.map((w) => Math.floor(count * w));
  let used = per.reduce((a, b) => a + b, 0);
  while (used < count) {
    per[used % per.length]++;
    used++;
  }
  let idx = 0;
  for (let b = 0; b < BODIES.length; b++) {
    const n = per[b];
    for (let i = 0; i < n; i++) {
      const mode = (idx % 5 < 2) ? 'shore' : 'lap';
      slots.push({ body: BODIES[b], i, n, mode, index: idx });
      idx++;
    }
  }
  return slots.slice(0, count);
}

/** Next lap waypoint for ring / length swims. */
export function swimLapWaypoint(civ, t = 0) {
  const kind = civ.swimLapKind || 'basin';
  const phase = (civ.swimPhase || 0) + (civ.swimDir || 1) * 0.015;
  civ.swimPhase = phase;
  if (kind === 'basin') {
    // swimRadius may be a 0..1 fraction of basin radius, or an absolute world radius.
    let r = civ.swimRadius;
    if (!(r > 0)) r = TIDAL_BASIN.radius * 0.78;
    else if (r <= 1.5) r = TIDAL_BASIN.radius * r;
    const ang = phase;
    return {
      x: TIDAL_BASIN.x + Math.cos(ang) * r,
      z: TIDAL_BASIN.z + Math.sin(ang) * r
    };
  }
  if (kind === 'pool') {
    const x0 = REFLECTING_POOL.x0 + 20;
    const x1 = REFLECTING_POOL.x1 - 20;
    const span = x1 - x0;
    const u = (Math.sin(phase) * 0.5 + 0.5);
    return {
      x: x0 + u * span,
      z: (REFLECTING_POOL.z0 + REFLECTING_POOL.z1) * 0.5 + Math.sin(phase * 0.5 + (civ.phase || 0)) * 5
    };
  }
  if (kind === 'canal') {
    const x0 = GEORGETOWN_CANAL.x0 + 30;
    const x1 = GEORGETOWN_CANAL.x1 - 30;
    const u = (Math.sin(phase) * 0.5 + 0.5);
    return {
      x: x0 + u * (x1 - x0),
      z: GEORGETOWN_CANAL.z + Math.sin(phase * 0.7 + (civ.phase || 0)) * (GEORGETOWN_CANAL.halfW * 0.4)
    };
  }
  if (kind === 'anacostia') {
    const z0 = clamp((civ.homePos?.z ?? -200) - 70, -440, 780);
    const z1 = clamp(z0 + 140, -440, 780);
    const u = (Math.sin(phase) * 0.5 + 0.5);
    const z = z0 + u * (z1 - z0);
    const cx = getAnacostiaCenterX(z);
    const hw = getAnacostiaHalfWidth(z);
    const shore = civ.swimShore || 1;
    return { x: cx + shore * hw * 0.7, z };
  }
  if (kind === 'rockcreek') {
    const z0 = clamp((civ.homePos?.z ?? 200) - 60, ROCK_CREEK.z0 + 30, ROCK_CREEK.z1 - 30);
    const z1 = clamp(z0 + 120, ROCK_CREEK.z0 + 30, ROCK_CREEK.z1 - 30);
    const u = (Math.sin(phase) * 0.5 + 0.5);
    const z = z0 + u * (z1 - z0);
    const shore = civ.swimShore || 1;
    return { x: ROCK_CREEK.x + shore * ROCK_CREEK.halfW * 0.5, z };
  }
  // Potomac: swim parallel to the bank along X.
  const x0 = clamp((civ.homePos?.x ?? -200) - 80, -920, 920);
  const x1 = clamp(x0 + 160, -920, 920);
  const u = (Math.sin(phase) * 0.5 + 0.5);
  const x = x0 + u * (x1 - x0);
  const cz = getPotomacCenterZ(x);
  const hw = getPotomacHalfWidth(x);
  const shore = civ.swimShore || 1;
  return { x, z: cz + shore * hw * 0.72 };
}

/** Shore linger: wade / swim parallel to bank, gently reversing. */
export function swimShoreWaypoint(civ, city) {
  const kind = civ.swimLapKind || 'basin';
  if (!civ.swimTarget || civ.timer <= 0) {
    const jitter = 8 + Math.random() * 14;
    const a = Math.random() * Math.PI * 2;
    let x = (civ.pos?.x ?? 0) + Math.cos(a) * jitter;
    let z = (civ.pos?.z ?? 0) + Math.sin(a) * jitter;
    if (kind === 'basin') {
      const ang = Math.atan2(z - TIDAL_BASIN.z, x - TIDAL_BASIN.x);
      const r = TIDAL_BASIN.radius * (0.7 + Math.random() * 0.18);
      x = TIDAL_BASIN.x + Math.cos(ang) * r;
      z = TIDAL_BASIN.z + Math.sin(ang) * r;
    } else if (kind === 'pool') {
      x = clamp(x, REFLECTING_POOL.x0 + 12, REFLECTING_POOL.x1 - 12);
      z = clamp(z, REFLECTING_POOL.z0 + 4, REFLECTING_POOL.z1 - 4);
    } else if (kind === 'canal') {
      x = clamp(x, GEORGETOWN_CANAL.x0 + 20, GEORGETOWN_CANAL.x1 - 20);
      z = GEORGETOWN_CANAL.z + (Math.random() - 0.5) * GEORGETOWN_CANAL.halfW * 1.2;
    } else if (kind === 'anacostia') {
      const cx = getAnacostiaCenterX(z);
      const hw = getAnacostiaHalfWidth(z);
      const shore = civ.swimShore || 1;
      x = cx + shore * hw * (0.6 + Math.random() * 0.2);
    } else if (kind === 'rockcreek') {
      const shore = civ.swimShore || 1;
      x = ROCK_CREEK.x + shore * ROCK_CREEK.halfW * (0.4 + Math.random() * 0.25);
      z = clamp(z, ROCK_CREEK.z0 + 20, ROCK_CREEK.z1 - 20);
    } else {
      const cz = getPotomacCenterZ(x);
      const hw = getPotomacHalfWidth(x);
      const shore = civ.swimShore || 1;
      z = cz + shore * hw * (0.65 + Math.random() * 0.2);
    }
    // Keep in water if possible.
    if (!wet(city, x, z) && civ.pos) {
      x = civ.pos.x + (Math.random() - 0.5) * 6;
      z = civ.pos.z + (Math.random() - 0.5) * 6;
    }
    civ.swimTarget = { x, z };
    civ.timer = 4 + Math.random() * 6;
  }
  return civ.swimTarget;
}

/** Integrate one swim step; returns desired speed. */
export function stepSwimmer(civ, dt, city, t) {
  if (!civ?.pos) return 0;
  const mode = civ.swimMode || 'shore';
  const tgt = mode === 'lap' ? swimLapWaypoint(civ, t) : swimShoreWaypoint(civ, city);
  if (!tgt) return 0;
  const dx = tgt.x - civ.pos.x;
  const dz = tgt.z - civ.pos.z;
  const dist = Math.hypot(dx, dz);
  if (dist > 0.15) {
    civ.rotY = Math.atan2(dx, dz);
  }
  const spd = mode === 'lap' ? (civ.speed * 0.85) : (civ.speed * 0.55);
  if (dist > 0.4) {
    civ.pos.x += Math.sin(civ.rotY) * spd * dt;
    civ.pos.z += Math.cos(civ.rotY) * spd * dt;
  }
  // If we drifted onto dry land, pull back toward last wet home.
  if (!wet(city, civ.pos.x, civ.pos.z) && civ.homePos) {
    civ.pos.x += (civ.homePos.x - civ.pos.x) * Math.min(1, dt * 2.5);
    civ.pos.z += (civ.homePos.z - civ.pos.z) * Math.min(1, dt * 2.5);
    civ.swimTarget = null;
  }
  // Buoyant root Y from Agent 2 swimming.js (same as player).
  let surfaceY = SWIM.SURFACE_Y;
  try {
    const info = city?.isWaterAt?.(civ.pos.x, civ.pos.z);
    if (info?.inWater) surfaceY = sampleWaterSurfaceY(info);
  } catch { /* nominal */ }
  civ.pos.y = swimBuoyantY(surfaceY);
  return dist > 0.4 ? spd : Math.min(spd, SWIM.MOVE_EPS * 0.5);
}

/** Buoyant feet/root Y matching player swim (Agent 2 SWIM tuning). */
export function waterRootY(waterInfo = null) {
  return swimBuoyantY(sampleWaterSurfaceY(waterInfo));
}
