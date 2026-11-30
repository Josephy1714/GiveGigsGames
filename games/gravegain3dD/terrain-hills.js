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

function makeTerrainMaterial(BABYLON, scene, baseMat) {
  try {
    const mat = baseMat ? baseMat.clone('terrain-rolling-mat') : new BABYLON.StandardMaterial('terrain-rolling-mat', scene);
    if (!baseMat) {
      mat.diffuseColor = new BABYLON.Color3(0.14, 0.28, 0.18);
      mat.specularColor = new BABYLON.Color3(0.04, 0.06, 0.04);
    }
    mat.specularColor = new BABYLON.Color3(0.05, 0.07, 0.05);
    if (typeof mat.specularPower === 'number') mat.specularPower = 28;
    try {
      const tex = new BABYLON.DynamicTexture('terrain-noise-tex', { width: 256, height: 256 }, scene, false);
      const ctx = tex.getContext();
      const img = ctx.createImageData(256, 256);
      for (let y = 0; y < 256; y++) {
        for (let x = 0; x < 256; x++) {
          const i = (y * 256 + x) * 4;
          const n = ((x * 37 + y * 73) ^ (x * y * 13)) & 255;
          const shade = 110 + (n % 70);
          img.data[i] = shade * 0.55;
          img.data[i + 1] = shade * 0.78;
          img.data[i + 2] = shade * 0.48;
          img.data[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      tex.update();
      tex.uScale = 48;
      tex.vScale = 44;
      mat.diffuseTexture = tex;
      mat.diffuseColor = new BABYLON.Color3(0.72, 0.86, 0.68);
    } catch { /* headless: keep solid color */ }
    return mat;
  } catch {
    return baseMat || null;
  }
}

export function buildTerrainHills(api) {
  const { BABYLON, scene, M, addSphere, addCyl, addAABBCollider } = api;
  const rand = mulberry32(0x74657272);
  // Dense heightfield ground: samples terrainHeight with analytic-ish normals.
  const width = 2050, depth = 1900, subdivisions = 640;
  const terrain = BABYLON.MeshBuilder.CreateGround('generated-voxel-terrain', {
    width, height: depth, subdivisions,
  }, scene);
  const positions = terrain.getVerticesData('position');
  const normals = terrain.getVerticesData('normal');
  for (let i = 0; i < positions.length; i += 3) {
    positions[i + 1] = terrainHeight(positions[i], positions[i + 2]) - 0.065;
  }
  const rowSize = subdivisions + 1;
  const cellW = width / subdivisions;
  const cellD = depth / subdivisions;
  for (let row = 0; row < rowSize; row++) {
    const north = Math.max(0, row - 1), south = Math.min(subdivisions, row + 1);
    for (let col = 0; col < rowSize; col++) {
      const west = Math.max(0, col - 1), east = Math.min(subdivisions, col + 1);
      const i = (row * rowSize + col) * 3;
      const dx = (positions[(row * rowSize + east) * 3 + 1] - positions[(row * rowSize + west) * 3 + 1]) / ((east - west) * cellW);
      const dz = (positions[(north * rowSize + col) * 3 + 1] - positions[(south * rowSize + col) * 3 + 1]) / ((south - north) * cellD);
      const length = Math.hypot(dx, 1, dz) || 1;
      normals[i] = -dx / length;
      normals[i + 1] = 1 / length;
      normals[i + 2] = -dz / length;
    }
  }
  terrain.setVerticesData('position', positions);
  terrain.setVerticesData('normal', normals);
  terrain.material = makeTerrainMaterial(BABYLON, scene, M.grass) || M.grass;
  terrain.isPickable = false;
  terrain.receiveShadows = true;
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
      if (overlapsDrivableRoad(tx, tz, s, s, 0, 2)) continue;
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
      if (overlapsDrivableRoad(bx, bz, s * 2, s * 1.7, 0, 2)) continue;
      addSphere(M.marbleDark, bx, by + s * 0.2, bz, s * 2, s * 1.2, s * 1.7);
      addAABBCollider(bx, by + 0.6, bz, s * 1.4, 1.4, s * 1.4, { kind: 'boulder', vaultable: true });
      rocks++;
    }
  }

  return { domes: 1, voxelResolution: subdivisions, trees, rocks, hills: TERRAIN_HILLS.length };
}
