/**
 * Procedural island height, coast, rivers — no binary assets.
 */

import { MeshBuilder, Vector3 } from '../vendor/babylon-lda.js';
import { WORLD_HALF } from './zones.js';

/** NW highlands + NE upland + forest ridge (map mountain anchors). */
const MOUNTAINS = [
  { x: -2100, z: 1750, r: 950, peak: 22 },
  { x: -1200, z: 2100, r: 650, peak: 14 },
  { x: 2100, z: 2200, r: 720, peak: 16 },
  { x: 1500, z: -1500, r: 480, peak: 9 },
];

/** River polylines (world XZ). */
export const RIVER_SEGMENTS = [
  { ax: -2350, az: 1500, bx: -2100, bz: 1100, width: 14 },
  { ax: -2100, az: 1100, bx: -1850, bz: 650, width: 16 },
  { ax: -1850, az: 650, bx: -1680, bz: 280, width: 14 },
  { ax: 1680, az: -400, bx: 980, bz: -1200, width: 11 },
];

export function sampleElevation(x, z) {
  let h = 0;
  for (const m of MOUNTAINS) {
    const d = Math.hypot(x - m.x, z - m.z);
    if (d < m.r) {
      const t = 1 - d / m.r;
      h += m.peak * t * t;
    }
  }
  h += Math.sin(x * 0.016) * Math.cos(z * 0.013) * 1.4;
  h += Math.sin(x * 0.0065 + z * 0.009) * 2.2;
  h += Math.sin((x + z) * 0.004) * 1.0;
  return Math.max(0, h);
}

/** Eye/feet logical Y used by gameplay (0.9 = flat plane at elev 0). */
export const STAND_REF_Y = 0.9;

/** Player / agent standing height at outdoor world XZ. */
export function standYAt(x, z) {
  return STAND_REF_Y + sampleElevation(x, z);
}

/** Zombie root Y (feet on displaced ground). */
export function feetYAt(x, z) {
  return sampleElevation(x, z);
}

/** Vehicle / prop root sits on ground at world XZ. */
export function groundMeshY(x, z) {
  return sampleElevation(x, z);
}

/** Add terrain height under an already-placed mesh (local Y = height above flat Y=0). */
export function snapMeshToTerrain(mesh) {
  if (!mesh?.position) return;
  mesh.position.y += sampleElevation(mesh.position.x, mesh.position.z);
}

export function snapMeshesToTerrain(meshes) {
  if (!meshes?.length) return;
  for (const m of meshes) snapMeshToTerrain(m);
}

/** Transform node origin tracks ground (children use local Y offsets). */
export function snapNodeToTerrain(node) {
  if (!node?.position) return;
  const wx = node.position.x;
  const wz = node.position.z;
  node.position.y = sampleElevation(wx, wz);
}

/** 0 = interior, 1 = at/near island shore (elliptical falloff). */
export function coastProximity(x, z) {
  const nx = x / (WORLD_HALF * 0.92);
  const nz = z / (WORLD_HALF * 0.88);
  const edge = Math.max(Math.abs(nx), Math.abs(nz));
  if (edge < 0.68) return 0;
  return Math.min(1, (edge - 0.68) / 0.32);
}

/** Nearest river channel distance (m). */
export function riverProximity(x, z) {
  let best = Infinity;
  for (const seg of RIVER_SEGMENTS) {
    const dx = seg.bx - seg.ax;
    const dz = seg.bz - seg.az;
    const len2 = dx * dx + dz * dz;
    if (len2 < 1) continue;
    const t = Math.max(0, Math.min(1, ((x - seg.ax) * dx + (z - seg.az) * dz) / len2));
    const px = seg.ax + t * dx;
    const pz = seg.az + t * dz;
    best = Math.min(best, Math.hypot(x - px, z - pz));
  }
  return best;
}

export function pickGroundMaterial(zone, wx, wz, elev, mats, coast) {
  const nearRiver = riverProximity(wx, wz) < 18;
  if (nearRiver) return mats.shore || mats.sand;
  if (coast > 0.28 && coast < 0.62 && elev < 4) return mats.shore || mats.sand;
  if (coast > 0.5) return mats.sand;
  if (elev > 16) return mats.snowGrass;
  if (elev > 9) return mats.rock;
  const id = zone?.id || 'wilds';
  if (id === 'downtown' || id === 'harbor') {
    const grid = Math.floor(wx / 18) + Math.floor(wz / 18);
    return grid % 3 === 0 ? mats.asphalt : mats.concrete;
  }
  if (id === 'industrial') return (Math.floor(wx / 12) % 2) ? mats.asphalt : mats.concrete;
  if (id === 'farmland') {
    const row = Math.floor(wz / 7) % 2;
    return row ? mats.field : mats.dirt;
  }
  if (id === 'campVance') return elev > 3 || Math.floor(wx / 20) % 3 === 0 ? mats.rock : mats.dirt;
  if (id === 'pinecrest') return mats.forestFloor;
  if (id === 'wildsWest') return coast > 0.2 ? mats.sand : mats.grass;
  if (id === 'oakridge') return Math.floor((wx + wz) / 14) % 3 === 0 ? mats.dirt : mats.grass;
  return coast > 0.35 ? mats.sand : mats.grass;
}

export function treeDensityForZone(zone, wx, wz, coast) {
  const id = zone?.id || 'wilds';
  if (coast > 0.55) return 0.35;
  if (id === 'pinecrest') return 2.4;
  if (id === 'campVance' && sampleElevation(wx, wz) < 8) return 0.5;
  if (id === 'farmland') return 0.45;
  if (id === 'downtown' || id === 'harbor' || id === 'industrial') return 0.25;
  if (id === 'wildsWest') return 0.9;
  return 1;
}

export function usePineCanopy(zone, wx, wz) {
  const id = zone?.id || 'wilds';
  if (id === 'pinecrest') return true;
  if (id === 'campVance' && sampleElevation(wx, wz) > 6) return true;
  return false;
}

export function displaceGroundMesh(ground, ox, oz) {
  const positions = ground.getVerticesData?.('position');
  if (!positions) return 0;
  let maxH = 0;
  for (let i = 0; i < positions.length; i += 3) {
    const wx = ox + positions[i];
    const wz = oz + positions[i + 2];
    const h = sampleElevation(wx, wz);
    positions[i + 1] = h;
    maxH = Math.max(maxH, h);
  }
  ground.setVerticesData?.('position', positions);
  ground.refreshBoundingInfo?.();
  try {
    ground.createNormals?.(true);
  } catch { /* optional */ }
  return maxH;
}

/** World XZ from a mesh-local vertex (Y-rotation only). */
function localToWorldXZ(mesh, lx, lz) {
  const ry = mesh.rotation?.y || 0;
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  const wx = mesh.position.x + lx * c + lz * s;
  const wz = mesh.position.z - lx * s + lz * c;
  return { wx, wz };
}

/**
 * Sink a water ground mesh into local valleys along its footprint.
 * @param {number} sinkM - meters below sampled ground (channel depth)
 * @param {number} [bankTrim] - shave peaks above lowest neighbor along width
 */
export function drapeWaterMesh(mesh, sinkM = 0.32, bankTrim = 0.18) {
  const positions = mesh.getVerticesData?.('position');
  if (!positions) return;
  const cornerHeights = [];
  for (let i = 0; i < positions.length; i += 3) {
    const { wx, wz } = localToWorldXZ(mesh, positions[i], positions[i + 2]);
    cornerHeights.push(sampleElevation(wx, wz));
  }
  let gmin = Infinity;
  for (const h of cornerHeights) gmin = Math.min(gmin, h);
  const waterTable = Math.max(0.04, gmin - sinkM);
  for (let i = 0; i < positions.length; i += 3) {
    const { wx, wz } = localToWorldXZ(mesh, positions[i], positions[i + 2]);
    let y = sampleElevation(wx, wz) - sinkM;
    if (bankTrim > 0 && y > waterTable + bankTrim) y = waterTable + bankTrim * 0.35;
    positions[i + 1] = Math.max(0.03, Math.min(y, waterTable + 0.08));
  }
  mesh.setVerticesData?.('position', positions);
  mesh.refreshBoundingInfo?.();
  try {
    mesh.createNormals?.(true);
  } catch { /* optional */ }
}

/**
 * One-shot river strips + coastal lake disc (streamed with world boot).
 */
export function buildGlobalWater(scene, mats) {
  const meshes = [];
  for (let i = 0; i < RIVER_SEGMENTS.length; i++) {
    const seg = RIVER_SEGMENTS[i];
    const dx = seg.bx - seg.ax;
    const dz = seg.bz - seg.az;
    const len = Math.hypot(dx, dz);
    const pad = seg.width;
    const subs = Math.max(3, Math.min(8, Math.ceil(len / 28)));
    const strip = MeshBuilder.CreateGround(`river_${i}`, { width: pad, height: len, subdivisions: subs }, scene);
    strip.position = new Vector3((seg.ax + seg.bx) / 2, 0, (seg.az + seg.bz) / 2);
    strip.rotation.y = Math.atan2(dx, dz);
    drapeWaterMesh(strip, 0.38, 0.22);
    strip.material = mats.water;
    strip.receiveShadows = true;
    strip.isPickable = false;
    meshes.push(strip);
  }
  const lagoon = MeshBuilder.CreateGround('coast_lagoon', { width: 55, height: 38, subdivisions: 4 }, scene);
  lagoon.position = new Vector3(-2680, 0, -120);
  drapeWaterMesh(lagoon, 0.28, 0.15);
  lagoon.material = mats.water;
  lagoon.receiveShadows = true;
  lagoon.isPickable = false;
  meshes.push(lagoon);
  return meshes;
}

/** Sandy shelf along coast-facing chunks. */
export function spawnBeachDressing(scene, ox, oz, mats, coast, props, atmo) {
  if (coast < 0.45) return;
  const count = 3 + Math.floor(coast * 6);
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const r = 22 + (i % 3) * 4;
    const bx = ox + Math.cos(angle) * r;
    const bz = oz + Math.sin(angle) * r;
    const berm = MeshBuilder.CreateBox(`beach_${ox}_${i}`, {
      width: 4 + (i % 2),
      height: 0.12,
      depth: 2.5,
    }, scene);
    const bh = sampleElevation(bx, bz);
    berm.position = new Vector3(bx, bh + 0.04, bz);
    berm.rotation.y = angle;
    berm.material = mats.sand;
    berm.receiveShadows = true;
    props.push(berm);
    if (coast > 0.65 && i % 2 === 0) {
      const drift = MeshBuilder.CreateCylinder(`drift_${ox}_${i}`, { height: 0.35, diameter: 0.5, tessellation: 5 }, scene);
      const dx = bx + 1.2;
      const dz = bz;
      drift.position = new Vector3(dx, sampleElevation(dx, dz) + 0.1, dz);
      drift.rotation.z = 0.4;
      drift.material = mats.wood;
      props.push(drift);
    }
  }
}