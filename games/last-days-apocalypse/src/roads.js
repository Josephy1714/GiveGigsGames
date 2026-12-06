/**
 * Island road network — Estrada Principal loop + secondary spurs (map ref).
 */

import { Color3, MeshBuilder, StandardMaterial, Vector3 } from '../vendor/babylon-lda.js';
import { LANDMARK_SITES } from './landmarks.js';
import { sampleElevation } from './env-terrain.js';

const ROAD_STEP_M = 12;
const ROAD_HALF_W = 3.6;

/** Main ring + bridge links between district anchors (see landmarks map comments). */
const LINKS = [
  ['oakridge', 'farmland'],
  ['farmland', 'wildsWest'],
  ['wildsWest', 'campVance'],
  ['campVance', 'downtown'],
  ['downtown', 'harbor'],
  ['harbor', 'pinecrest'],
  ['pinecrest', 'industrial'],
  ['industrial', 'oakridge'],
  // secondary estrada
  ['oakridge', 'downtown'],
  ['farmland', 'harbor'],
  ['campVance', 'pinecrest'],
];

export function createRoadNetwork(scene, asphaltMat = null) {
  const mat = asphaltMat || (() => {
    const m = new StandardMaterial('roadMat', scene);
    m.diffuseColor = new Color3(0.22, 0.22, 0.24);
    m.specularColor = new Color3(0.08, 0.08, 0.08);
    m.emissiveColor = new Color3(0.02, 0.02, 0.025);
    return m;
  })();
  const meshes = [];
  const built = new Set();

  function roadSurfaceY(mx, mz, perpX, perpZ) {
    const yC = sampleElevation(mx, mz);
    const yL = sampleElevation(mx + perpX * ROAD_HALF_W, mz + perpZ * ROAD_HALF_W);
    const yR = sampleElevation(mx - perpX * ROAD_HALF_W, mz - perpZ * ROAD_HALF_W);
    return (yC + yL + yR) / 3;
  }

  function segment(ax, az, bx, bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 1) return;
    const steps = Math.max(1, Math.ceil(len / ROAD_STEP_M));
    const ux = dx / len;
    const uz = dz / len;
    const perpX = -uz;
    const perpZ = ux;
    const segLen = len / steps;
    const yaw = Math.atan2(dx, dz);

    for (let s = 0; s < steps; s++) {
      const t0 = s / steps;
      const t1 = (s + 1) / steps;
      const mx0 = ax + dx * t0;
      const mz0 = az + dz * t0;
      const mx1 = ax + dx * t1;
      const mz1 = az + dz * t1;
      const midX = (mx0 + mx1) / 2;
      const midZ = (mz0 + mz1) / 2;
      const y0 = roadSurfaceY(mx0, mz0, perpX, perpZ);
      const y1 = roadSurfaceY(mx1, mz1, perpX, perpZ);
      const yMid = (y0 + y1) / 2;
      const tilt = Math.atan2(y1 - y0, segLen);

      const road = MeshBuilder.CreateBox(`road_${meshes.length}`, {
        width: 7.2,
        height: 0.09,
        depth: segLen + 0.15,
      }, scene);
      road.position = new Vector3(midX, yMid + 0.045, midZ);
      road.rotation.y = yaw;
      road.rotation.x = tilt;
      road.material = mat;
      road.receiveShadows = true;
      meshes.push(road);

      const shoulder = MeshBuilder.CreateBox(`road_sh_${meshes.length}`, {
        width: 9.4,
        height: 0.05,
        depth: segLen + 0.15,
      }, scene);
      shoulder.position = new Vector3(midX, yMid + 0.02, midZ);
      shoulder.rotation.y = yaw;
      shoulder.rotation.x = tilt;
      const shoulderMat = new StandardMaterial(`road_sh_mat_${meshes.length}`, scene);
      shoulderMat.diffuseColor = new Color3(0.32, 0.28, 0.2);
      shoulderMat.specularColor = new Color3(0.02, 0.02, 0.02);
      shoulder.material = shoulderMat;
      shoulder.receiveShadows = true;
      meshes.push(shoulder);
    }
  }

  function ensureNear(px, pz, radius = 700) {
    for (const [a, b] of LINKS) {
      const key = `${a}-${b}`;
      if (built.has(key)) continue;
      const A = LANDMARK_SITES[a];
      const B = LANDMARK_SITES[b];
      if (!A || !B) continue;
      const midX = (A.x + B.x) / 2;
      const midZ = (A.z + B.z) / 2;
      if (Math.hypot(midX - px, midZ - pz) > radius
        && Math.hypot(A.x - px, A.z - pz) > radius
        && Math.hypot(B.x - px, B.z - pz) > radius) continue;
      segment(A.x, A.z, B.x, B.z);
      built.add(key);
    }
  }

  ensureNear(0, 0, 650);
  return { ensureNear, meshes, built };
}