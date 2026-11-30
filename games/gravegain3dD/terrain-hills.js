// GraveGain 3dD — 3D terrain hills (rolling domes ringing the flat core).
// Each TERRAIN_HILLS entry becomes: a grass dome with a dirt skirt ring,
// a summit tree grove (collidable trunks), and half-buried boulders.
// Ground height comes from the analytic terrainHeight() field, which
// getSurfaceHeight() folds in — so players, traffic, NPCs and wildlife all
// ride the hills with zero per-mesh logic. Seeded RNG: identical every boot.
import { TERRAIN_HILLS, terrainHeight } from './city-data.js';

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
  const { M, addSphere, addCyl, addAABBCollider } = api;
  const rand = mulberry32(0x74657272);
  let domes = 0;
  let trees = 0;
  let rocks = 0;

  for (const hill of TERRAIN_HILLS) {
    // Grass dome: unit sphere scaled so the top lands exactly on hill.h.
    const ry = hill.h * 1.12;
    const cy = hill.h - ry;
    addSphere(M.grass, hill.x, cy, hill.z, hill.r * 2, ry * 2, hill.r * 2);
    // Dirt skirt ring hugging the base so the dome meets the flat ground cleanly.
    addSphere(M.ground, hill.x, -0.4, hill.z, hill.r * 2.06, 3.4, hill.r * 2.06);
    domes += 2;

    // Summit grove: trunks rooted at the analytic height (never floating).
    const grove = 6;
    for (let i = 0; i < grove; i++) {
      const a = (i / grove) * Math.PI * 2 + rand() * 0.6;
      const d = hill.r * (0.12 + rand() * 0.3);
      const tx = hill.x + Math.cos(a) * d;
      const tz = hill.z + Math.sin(a) * d;
      const ty = terrainHeight(tx, tz);
      const blossom = rand() < 0.3;
      addCyl(M.trunk, tx, ty + 2.1, tz, 0.55, 4.2);
      addAABBCollider(tx, ty + 2.1, tz, 0.55, 4.2, 0.55, { kind: 'tree', vaultable: false });
      const leaf = blossom ? M.blossom : M.foliage;
      const s = 4.4 + rand() * 1.2;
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
      addSphere(M.marbleDark, bx, by + s * 0.2, bz, s * 2, s * 1.2, s * 1.7);
      addAABBCollider(bx, by + 0.6, bz, s * 1.4, 1.4, s * 1.4, { kind: 'boulder', vaultable: true });
      rocks++;
    }
  }

  return { domes, trees, rocks, hills: TERRAIN_HILLS.length };
}
