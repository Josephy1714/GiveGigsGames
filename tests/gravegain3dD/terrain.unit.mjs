// GraveGain 3dD 3D-terrain contract tests (Node, no browser).
// Covers TERRAIN_HILLS shape + terrainHeight(): flat core, dome peaks,
// water carving, determinism, gentle slopes.
// Run: node tests/gravegain3dD/terrain.unit.mjs
import { strict as assert } from 'node:assert';
import {
  CIRCLES, ROADS, overlapsDrivableRoad, TERRAIN_HILLS, terrainHeight, getPotomacCenterZ, getPotomacHalfWidth, TIDAL_BASIN,
} from '../../games/gravegain3dD/city-data.js';

assert.ok(TERRAIN_HILLS.length >= 8, `terrain ships 8+ hills (got ${TERRAIN_HILLS.length})`);
assert.equal(new Set(TERRAIN_HILLS.map((h) => h.id)).size, TERRAIN_HILLS.length, 'hill ids unique');
for (const h of TERRAIN_HILLS) {
  assert.ok(Number.isFinite(h.x) && Number.isFinite(h.z), `hill ${h.id} has coords`);
  assert.ok(h.r > 0 && h.h > 0, `hill ${h.id} has size`);
  assert.ok(h.h / h.r <= 0.2, `hill ${h.id} slope gentle (${(h.h / h.r).toFixed(3)})`);
  assert.equal(terrainHeight(h.x, h.z), h.h, `hill ${h.id} peaks at H`);
  assert.equal(terrainHeight(h.x + h.r, h.z), 0, `hill ${h.id} reaches 0 at rim`);
  assert.equal(terrainHeight(h.x, h.z + h.r * 1.5), 0, `hill ${h.id} flat outside`);
}

// The monumental core stays dead flat (roads/buildings assume y=0).
for (const [x, z] of [[0, 0], [-400, 60], [300, -100], [-100, 100], [500, 0], [-600, -40]]) {
  assert.equal(terrainHeight(x, z), 0, `core flat at (${x},${z})`);
}

// Water stays carved.
assert.equal(terrainHeight(0, getPotomacCenterZ(0)), 0, 'potomac center carved');
assert.equal(terrainHeight(TIDAL_BASIN.x, TIDAL_BASIN.z), 0, 'tidal basin carved');

// Deterministic + smooth (no cliffs: slope bounded by h/r*1.5 + margin).
for (const h of TERRAIN_HILLS) {
  assert.equal(terrainHeight(h.x, h.z), terrainHeight(h.x, h.z), `hill ${h.id} deterministic`);
  const steps = 24;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r0 = (h.r * i) / steps;
    const r1 = (h.r * (i + 1)) / steps;
    const y0 = terrainHeight(h.x + Math.cos(a) * r0, h.z + Math.sin(a) * r0);
    const y1 = terrainHeight(h.x + Math.cos(a) * r1, h.z + Math.sin(a) * r1);
    const slope = Math.abs(y1 - y0) / Math.max(1e-6, r1 - r0);
    assert.ok(slope <= 0.35, `hill ${h.id} no cliffs (slope ${slope.toFixed(3)} at r=${r0.toFixed(1)})`);
  }
}
assert.equal(terrainHeight(NaN, 0), 0, 'NaN x -> 0');
assert.equal(terrainHeight(0, Infinity), 0, 'infinite z -> 0');
assert.ok(TERRAIN_HILLS.every((h) => terrainHeight(h.x, h.z) <= 20), 'peaks sane');

// A building can cross a lane even when its center misses the roadway.
assert.ok(overlapsDrivableRoad(-100, 162, 16, 6, Math.PI / 4));
assert.ok(!overlapsDrivableRoad(-100, 166, 10, 6));
const diagonal = ROADS.find((road) => road.id === 'pa_se_1');
assert.ok(overlapsDrivableRoad((diagonal.x1 + diagonal.x2) / 2, (diagonal.z1 + diagonal.z2) / 2, 8, 10));
const circle = CIRCLES[0];
assert.ok(overlapsDrivableRoad(circle.x + (circle.innerR + circle.outerR) / 2, circle.z, 4, 4));
assert.ok(!overlapsDrivableRoad(circle.x, circle.z, 4, 4));
for (const road of ROADS) {
  for (let i = 0; i <= 100; i++) {
    const x = road.x1 + (road.x2 - road.x1) * i / 100;
    const z = road.z1 + (road.z2 - road.z1) * i / 100;
    assert.equal(terrainHeight(x, z), 0, `clear terrain on ${road.id}`);
  }
}

console.log(`terrain.unit.mjs: passed (${TERRAIN_HILLS.length} hills, core flat, water carved, slopes gentle).`);
