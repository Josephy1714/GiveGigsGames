import { TERRAIN_HILLS, terrainHeight, overlapsDrivableRoad } from './city-data.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildTerrainHills(api) {
  const { BABYLON, scene, M, addSphere, addCyl, addAABBCollider } = api;
  const rand = mulberry32(0x74657272);
  // The terrain surface is a smooth isosurface sampled on a fixed voxel grid.
  // A dense height-density slice keeps the city playable while allowing the
  // surrounding generated land to roll continuously instead of using blocks.
  const width = 2050, depth = 1900, subdivisions = 320;
  const terrain = BABYLON.MeshBuilder.CreateGround('generated-voxel-terrain', {
    width, height: depth, subdivisions,
  }, scene);
  const positions = terrain.getVerticesData('position');
  const normals = terrain.getVerticesData('normal');
  for (let i = 0; i < positions.length; i += 3) {
    positions[i + 1] = terrainHeight(positions[i], positions[i + 2]) - 0.065;
  }
  const rowSize = subdivisions + 1;
  for (let row = 0; row < rowSize; row++) {
    const north = Math.max(0, row - 1), south = Math.min(subdivisions, row + 1);
    for (let col = 0; col < rowSize; col++) {
      const west = Math.max(0, col - 1), east = Math.min(subdivisions, col + 1);
      const i = (row * rowSize + col) * 3;
      const dx = (positions[(row * rowSize + east) * 3 + 1] - positions[(row * rowSize + west) * 3 + 1]) / ((east - west) * width / subdivisions);
      const dz = (positions[(north * rowSize + col) * 3 + 1] - positions[(south * rowSize + col) * 3 + 1]) / ((south - north) * depth / subdivisions);
      const length = Math.hypot(dx, 1, dz);
      normals[i] = -dx / length;
      normals[i + 1] = 1 / length;
      normals[i + 2] = -dz / length;
    }
  }
  terrain.setVerticesData('position', positions);
  terrain.setVerticesData('normal', normals);
  terrain.material = M.grass;
  terrain.isPickable = false;
  terrain.freezeWorldMatrix();

  let trees = 0;
  let rocks = 0;

  for (const hill of TERRAIN_HILLS) {
    // Summit grove: trunks rooted at the analytic height (never floating).
    const grove = 6;
    for (let i = 0; i < grove; i++) {
      const a = (i / grove) * Math.PI * 2 + rand() * 0.6;
      const d = hill.r * (0.12 + rand() * 0.3);
      const tx = hill.x + Math.cos(a) * d;
      const tz = hill.z + Math.sin(a) * d;
      const ty = terrainHeight(tx, tz);
      const blossom = rand() < 0.3;
      const s = 4.4 + rand() * 1.2;
      if (overlapsDrivableRoad(tx, tz, s, s)) continue;
      addCyl(M.trunk, tx, ty + 2.1, tz, 0.55, 4.2);
      addAABBCollider(tx, ty + 2.1, tz, 0.55, 4.2, 0.55, { kind: 'tree', vaultable: false });
      const leaf = blossom ? M.blossom : M.foliage;
      addSphere(leaf, tx, ty + 5.3, tz, s, s * 0.78, s);
      trees++;
    }

    // Half-buried boulders on the flanks.
    for (let i = 0; i < 3; i++) {
      const a = rand() * Math.PI * 2;
      const d = hill.r * (0.55 + rand() * 0.3);
      const bx = hill.x + Math.cos(a) * d;
      const bz = hill.z + Math.sin(a) * d;
      const by = terrainHeight(bx, bz);
      const s = 1.6 + rand() * 1.2;
      if (overlapsDrivableRoad(bx, bz, s * 2, s * 1.7)) continue;
      addSphere(M.marbleDark, bx, by + s * 0.2, bz, s * 2, s * 1.2, s * 1.7);
      addAABBCollider(bx, by + 0.6, bz, s * 1.4, 1.4, s * 1.4, { kind: 'boulder', vaultable: true });
      rocks++;
    }
  }

  return { domes: 1, voxelResolution: 320, trees, rocks, hills: TERRAIN_HILLS.length };
}
