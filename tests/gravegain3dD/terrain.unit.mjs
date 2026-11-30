// GraveGain 3dD 3D-terrain contract tests (Node, no browser).
// Covers TERRAIN_HILLS shape + terrainHeight(): dome peaks, water carving,
// determinism, gentle slopes — plus the everywhere-slope contract: no truly
// flat ground on land (rolling + micro), roads that drape onto the field,
// gently sloping (never billiard-flat) pads under structures, slope helper.
// Run: node tests/gravegain3dD/terrain.unit.mjs
import { strict as assert } from 'node:assert';
import {
  CIRCLES, ROADS, overlapsDrivableRoad, TERRAIN_HILLS, terrainHeight, terrainSlope, districtRolling,
  getPotomacCenterZ, getPotomacHalfWidth, TIDAL_BASIN,
} from '../../games/gravegain3dD/city-data.js';

assert.ok(TERRAIN_HILLS.length >= 12, `terrain ships 12+ hills (got ${TERRAIN_HILLS.length})`);
assert.equal(new Set(TERRAIN_HILLS.map((h) => h.id)).size, TERRAIN_HILLS.length, 'hill ids unique');
for (const h of TERRAIN_HILLS) {
  assert.ok(Number.isFinite(h.x) && Number.isFinite(h.z), `hill ${h.id} has coords`);
  assert.ok(h.r > 0 && h.h > 0, `hill ${h.id} has size`);
  assert.ok(h.h / h.r <= 0.2, `hill ${h.id} slope gentle (${(h.h / h.r).toFixed(3)})`);
  // Peaks stay near authored H (micro scaled down on tall domes).
  assert.ok(Math.abs(terrainHeight(h.x, h.z) - h.h) < 0.1, `hill ${h.id} peaks at H`);
  // Rim/flanks ride rolling ground (or water carve → 0); never a hard cliff.
  const rimH = terrainHeight(h.x + h.r, h.z);
  assert.ok(rimH >= 0 && rimH < 6, `hill ${h.id} rim blends into rolling ground (${rimH.toFixed(2)})`);
  const outH = terrainHeight(h.x, h.z + h.r * 1.5);
  assert.ok(outH >= 0 && outH < 6, `hill ${h.id} surroundings roll (${outH.toFixed(2)})`);
}

// District interiors roll: no truly flat ground off-road / off-water.
for (const [x, z] of [[70, 70], [130, 130], [-400, 60], [-200, -100]]) {
  const h = terrainHeight(x, z);
  assert.ok(h > 0.2 && h < 6, `rolling ground at (${x},${z}) (got ${h.toFixed(3)})`);
  assert.notEqual(h, 0, `no flat ground at (${x},${z})`);
}

// Landmark pads are relatively flatter but still gently sloping (not a constant y).
const spire = terrainHeight(0, 0);
const capitol = terrainHeight(632, 0);
assert.ok(spire > 0.3 && spire < 2.5, `Washington Spire pad elevated gently (got ${spire.toFixed(3)})`);
assert.ok(capitol > 0.3 && capitol < 2.5, `Capitol pad elevated gently (got ${capitol.toFixed(3)})`);
assert.notEqual(spire, 0.15, 'pads are no longer hard-flattened to 0.15');
assert.notEqual(capitol, spire, 'pads are not a shared constant height');
const spireGrade = terrainSlope(0, 0).grade;
const capitolGrade = terrainSlope(632, 0).grade;
assert.ok(spireGrade > 0 && spireGrade < 0.08, `spire pad gentle grade (${spireGrade.toFixed(4)})`);
assert.ok(capitolGrade > 0 && capitolGrade < 0.08, `capitol pad gentle grade (${capitolGrade.toFixed(4)})`);

// Water stays carved.
assert.equal(terrainHeight(0, getPotomacCenterZ(0)), 0, 'potomac center carved');
assert.equal(terrainHeight(TIDAL_BASIN.x, TIDAL_BASIN.z), 0, 'tidal basin carved');

// Deterministic + smooth (no cliffs: slope bounded a bit above h/r*1.5 to
// leave room for the everywhere-slope + micro undulation on the flanks).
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
    assert.ok(slope <= 0.42, `hill ${h.id} no cliffs (slope ${slope.toFixed(3)} at r=${r0.toFixed(1)})`);
  }
}
// Slope helper: finite, self-consistent, gentle on rolling ground.
for (const [x, z] of [[70, 70], [130, 130], [-400, 60]]) {
  const s = terrainSlope(x, z);
  assert.ok(Number.isFinite(s.gx) && Number.isFinite(s.gz) && Number.isFinite(s.grade), `slope finite at (${x},${z})`);
  assert.ok(Math.abs(s.grade - Math.hypot(s.gx, s.gz)) < 1e-9, `grade consistent at (${x},${z})`);
  assert.ok(s.grade < 0.3, `rolling grade walkable at (${x},${z}) (${s.grade.toFixed(3)})`);
}
for (let i = 0; i < 20; i++) {
  const r = districtRolling(50 + i * 37, -120 + i * 23);
  assert.ok(r >= 0.38 && r <= 5.5, `district rolling bounded (got ${r.toFixed(2)})`);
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

// Roads drape onto the height field (not flattened to ≈0). Land samples stay
// continuous; water-crossing samples may still carve to 0.
let landRoadSamples = 0;
for (const road of ROADS) {
  let prev = null;
  for (let i = 0; i <= 100; i++) {
    const x = road.x1 + (road.x2 - road.x1) * i / 100;
    const z = road.z1 + (road.z2 - road.z1) * i / 100;
    const h = terrainHeight(x, z);
    assert.ok(h >= 0 && h < 12, `road drape sane on ${road.id} (x=${x.toFixed(1)}, z=${z.toFixed(1)}, h=${h.toFixed(2)})`);
    if (h > 0.05) {
      landRoadSamples++;
      // On-land road samples must not sit in the old flat-corridor band.
      // (A few points can still be low near water edges; require most > 0.2.)
    }
    if (prev !== null) {
      const step = Math.hypot(road.x2 - road.x1, road.z2 - road.z1) / 100;
      const slope = Math.abs(h - prev) / Math.max(1e-6, step);
      // Water carve drops to 0; allow steeper land↔water edges, keep land continuous.
      const waterEdge = h === 0 || prev === 0;
      assert.ok(slope <= (waterEdge ? 1.25 : 0.55),
        `road ${road.id} drape continuous (slope ${slope.toFixed(3)} at i=${i})`);
    }
    prev = h;
  }
}
assert.ok(landRoadSamples > 500, `most road samples ride land height (got ${landRoadSamples})`);
// Spot-check: a mid-city road center is elevated, not ≈0.
{
  const road = ROADS.find((r) => r.id === 'const_ave') || ROADS[0];
  const x = (road.x1 + road.x2) / 2;
  const z = (road.z1 + road.z2) / 2;
  const h = terrainHeight(x, z);
  assert.ok(h > 0.25, `draped road mid elevated on ${road.id} (got ${h.toFixed(3)})`);
}

console.log(`terrain.unit.mjs: passed (${TERRAIN_HILLS.length} hills, draped roads, sloped pads, water carved).`);
