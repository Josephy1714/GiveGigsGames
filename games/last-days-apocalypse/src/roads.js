/**
 * Macro road corridors linking New Haven Valley districts.
 */

import { Color3, MeshBuilder, StandardMaterial, Vector3 } from '../vendor/babylon-lda.js';
import { LANDMARK_SITES } from './landmarks.js';

const LINKS = [
  ['oakridge', 'downtown'],
  ['oakridge', 'harbor'],
  ['oakridge', 'farmland'],
  ['oakridge', 'campVance'],
  ['harbor', 'pinecrest'],
  ['campVance', 'pinecrest'],
  ['downtown', 'harbor'],
];

export function createRoadNetwork(scene) {
  const mat = new StandardMaterial('roadMat', scene);
  mat.diffuseColor = new Color3(0.18, 0.18, 0.2);
  mat.specularColor = new Color3(0.02, 0.02, 0.02);
  const meshes = [];
  const built = new Set();

  function segment(ax, az, bx, bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 1) return;
    const road = MeshBuilder.CreateBox(`road_${meshes.length}`, {
      width: 6,
      height: 0.08,
      depth: len,
    }, scene);
    road.position = new Vector3((ax + bx) / 2, 0.04, (az + bz) / 2);
    road.rotation.y = Math.atan2(dx, dz);
    road.material = mat;
    meshes.push(road);
  }

  function ensureNear(px, pz, radius = 500) {
    for (const [a, b] of LINKS) {
      const key = `${a}-${b}`;
      if (built.has(key)) continue;
      const A = LANDMARK_SITES[a];
      const B = LANDMARK_SITES[b];
      const midX = (A.x + B.x) / 2;
      const midZ = (A.z + B.z) / 2;
      if (Math.hypot(midX - px, midZ - pz) > radius
        && Math.hypot(A.x - px, A.z - pz) > radius
        && Math.hypot(B.x - px, B.z - pz) > radius) continue;
      // Polyline via mid jog so roads aren't one infinite slab in memory for far links —
      // still one segment for simplicity within package budget.
      segment(A.x, A.z, B.x, B.z);
      built.add(key);
    }
  }

  ensureNear(0, 0, 200);
  return { ensureNear, meshes, built };
}
