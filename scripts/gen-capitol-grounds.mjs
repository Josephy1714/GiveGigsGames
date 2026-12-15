// scripts/gen-capitol-grounds.mjs — deterministic generator for
// games/_stream/gravegain3dD/megadetail/capitol-grounds.js (Capitol marble plaza + approaches).
// Authoring-time only. Run: node scripts/gen-capitol-grounds.mjs (repo root CWD).
// RNG: mulberry32, SEED = 28470704. Fixed loop order, no Math.random/Date —
// identical bytes on every run. Canon: Neo-DC 2847 satire, civilian-safe.
// Layout avoids capitol-complex plaza (x 522..742, z -85..85) and landmark masses.
import { writeFileSync } from 'node:fs';

let seed = 28470704 >>> 0;
const rnd = () => {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const F = (n) => (Math.round(n * 1000) / 1000).toFixed(3);
const out = [];
const W = (s = '') => out.push(s);
let cg = 0;
const id = (slug) => 'CG-' + String(++cg).padStart(4, '0') + ' ' + slug;

W(`// GraveGain 3dD - Capitol Grounds megadetail (generated, deterministic).`);
W(`// Generator: scripts/gen-capitol-grounds.mjs (mulberry32 seed 28470704).`);
W(`// KIT contract: entry buildCapitolGrounds(api) takes the applyHyperDensity api object;`);
W(`// ONLY shared M.* materials; static instances via addBox/addCyl/addSphere (auto frozen,`);
W(`// unpickable, chunk-registered); seeded rand() stream only; per-frame work pushed into`);
W(`// animated[]; DETAIL flag gates heavy trim at build + runtime.`);
W(`// DISTRICT: Capitol marble plaza approaches — north/south memorial promenades`);
W(`// (x 488..860, z +/-92..178), west stair-ribbon apron (x 484..522), east reflection`);
W(`// terrace (x 744..812, z -60..60). Clear of capitol-complex plaza (x 522..742 z +-85),`);
W(`// Capitol masses, Supreme Court (872,16) and Library (872,-124).`);
W(`export function buildCapitolGrounds(api) {`);
W(`  const { scene, BABYLON, M, addBox, addCyl, addSphere, addDynBox, addDynCyl, addSurfaceBox, addAABBCollider,`);
W(`    ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, LANDMARKS,`);
W(`    getPotomacCenterZ, getPotomacHalfWidth, getDistrictAt,`);
W(`    rand, isWaterAt, isPointInAnyCircle, registerChunkMesh, towers = [], animated = [] } = api;`);
W(`  const R = () => rand();`);
W(`  const BD = (api && typeof api.detail === 'number') ? api.detail : 3;`);
W(`  const heavyDetail = [];`);
W(`  const H = (m) => { heavyDetail.push(m); return m; };`);
W(`  void scene; void BABYLON; void addDynBox; void addDynCyl;`);
W(`  void ROADS; void CIRCLES; void DISTRICTS; void BUILDING_ZONES; void LANDMARKS;`);
W(`  void getPotomacCenterZ; void getPotomacHalfWidth; void getDistrictAt;`);
W(`  void isWaterAt; void isPointInAnyCircle; void registerChunkMesh; void towers; void R;`);
W(`  const stats = { pavers: 0, stairs: 0, rails: 0, flags: 0, statues: 0, beds: 0, blooms: 0,`);
W(`    benches: 0, lamps: 0, planters: 0, surfaces: 0, colliders: 0, trim: 0 };`);
W(``);

const B = (m, x, y, z, w, h, d, slug, r = 0, c = false, meta = null) =>
  W(`  addBox(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}, ${F(r)}, ${c ? 'true' : 'false'}, ${meta || '{}'}); // ${id(slug)}`);
const HB = (m, x, y, z, w, h, d, slug, r = 0, meta = null) =>
  W(`  H(addBox(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}, ${F(r)}, false, ${meta || '{}'})); // ${id(slug)}`);
const C = (m, x, y, z, dia, h, slug, c = false, meta = null) =>
  W(`  addCyl(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(dia)}, ${F(h)}, ${c ? 'true' : 'false'}, ${meta || '{}'}); // ${id(slug)}`);
const S = (m, x, y, z, sx, sy, sz, slug) =>
  W(`  addSphere(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(sx)}, ${F(sy)}, ${F(sz)}); // ${id(slug)}`);
const HS = (m, x, y, z, sx, sy, sz, slug) =>
  W(`  H(addSphere(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(sx)}, ${F(sy)}, ${F(sz)})); // ${id(slug)}`);
const SB = (x, y, z, w, h, d, slug, r = 0, meta = '{ kind: \'plaza\' }') =>
  W(`  addSurfaceBox(${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}, ${F(r)}, ${meta}); // ${id(slug)}`);
const AC = (x, y, z, w, h, d, slug, meta) =>
  W(`  addAABBCollider(${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}, ${meta}); // ${id(slug)}`);

// ---------- MODULE 1: north/south promenade paver fields (walkable ashlar) ----------
W(`  // ============ 1. PROMENADE PAVER FIELDS (walkable ashlar, grounded slabs) ============`);
for (const side of [1, -1]) {
  const z0 = side > 0 ? 94 : -176;
  for (let ix = 0; ix < 141; ix++) {
    const x = 491.3 + ix * 2.6;
    for (let iz = 0; iz < 32; iz++) {
      const z = z0 + 1.3 + iz * 2.6;
      const tone = ((ix + iz) % 2 === 0) ? 'marble' : 'capitolPlaza';
      const mat = rnd() < 0.05 ? 'sidewalk' : tone;
      B(mat, x, 0.02, z, 2.5, 0.12, 2.5, `promenade-paver-${side > 0 ? 'N' : 'S'}-${ix}-${iz}`);
    }
  }
  W(`  stats.pavers += 4512; // 141 x 32 ashlar field ${side > 0 ? 'N' : 'S'}`);
}

// ---------- MODULE 2: west stair ribbons (low ceremonial steps, each tread walkable) ----------
W(`  // ============ 2. WEST STAIR RIBBONS (3-step terraces over the apron) ============`);
for (const side of [1, -1]) {
  const zc = side * 40;
  for (let k = 0; k < 3; k++) {
    const top = 0.5 - k * 0.15;
    const x = 489 + k * 7;
    for (let seg = 0; seg < 6; seg++) {
      const z = zc - 12.5 + seg * 5;
      B('marble', x, top / 2, z, 7, top, 5, `stair-ribbon-${side > 0 ? 'N' : 'S'}-${k}-${seg}`);
      SB(x, top / 2, z, 7, top, 5, `stair-ribbon-${side > 0 ? 'N' : 'S'}-${k}-${seg}-walk`, 0, `{ kind: 'steps' }`);
      W(`  stats.stairs++; stats.surfaces++;`);
    }
  }
}

// ---------- MODULE 3: flag pole rows (west apron + east terrace) ----------
W(`  // ============ 3. FLAG POLE ROWS (plinth mass + pole + finial + colors) ============`);
const flagSpots = [];
for (let i = 0; i < 6; i++) {
  flagSpots.push([492 + i * 4, 72, 0]);
  flagSpots.push([492 + i * 4, -72, 0]);
}
for (let i = 0; i < 11; i++) flagSpots.push([748, -50 + i * 10, 2.4]);
for (const [fx, fz, base] of flagSpots) {
  B('marbleDark', fx, base + 0.5, fz, 1.2, 1.0, 1.2, `flag-plinth-${fx}-${fz}`, 0, true, `{ kind: 'civic', vaultable: false }`);
  AC(fx, base + 0.5, fz, 1.2, 1.0, 1.2, `flag-plinth-${fx}-${fz}`, `{ kind: 'civic', vaultable: false }`);
  C('steel', fx, base + 1.0 + 4.5, fz, 0.28, 9, `flag-pole-${fx}-${fz}`);
  S('neonGold', fx, base + 10.25, fz, 0.55, 0.55, 0.55, `flag-finial-${fx}-${fz}`);
  B('steel', fx + 0.15, base + 4.7, fz, 0.1, 7.4, 0.1, `flag-batten-${fx}-${fz}`);
  B('neonCyan', fx + 1.1, base + 9.0, fz, 2.0, 1.2, 0.1, `flag-colors-${fx}-${fz}`);
  HB('winGold', fx + 1.1, base + 8.3, fz, 2.0, 0.18, 0.12, `flag-fringe-${fx}-${fz}`);
  W(`  stats.flags++; stats.colliders++;`);
}

// ---------- MODULE 4: statue court (plinths with colliders + seated figures) ----------
W(`  // ============ 4. STATUE COURT (heroes of the 2847 charter, plinths + figures) ============`);
const statueSpots = [
  [560, 150, 0.08], [700, 150, 0.08], [820, 150, 0.08],
  [560, -150, 0.08], [700, -150, 0.08], [820, -150, 0.08],
  [752, 55, 2.4], [752, -55, 2.4],
];
for (const [sx, sz, sy] of statueSpots) {
  B('marbleDark', sx, sy + 0.5, sz, 3.2, 1.0, 3.2, `statue-base-${sx}-${sz}`, 0, true, `{ kind: 'civic', vaultable: false }`);
  AC(sx, sy + 0.5, sz, 3.2, 1.0, 3.2, `statue-base-${sx}-${sz}`, `{ kind: 'civic', vaultable: false }`);
  B('marble', sx, sy + 1.8, sz, 2.4, 1.6, 2.4, `statue-shaft-${sx}-${sz}`, 0, true, `{ kind: 'civic', vaultable: false }`);
  AC(sx, sy + 1.8, sz, 2.4, 1.6, 2.4, `statue-shaft-${sx}-${sz}`, `{ kind: 'civic', vaultable: false }`);
  B('marbleDark', sx, sy + 2.8, sz, 2.8, 0.4, 2.8, `statue-cap-${sx}-${sz}`);
  B('marble', sx, sy + 3.6, sz, 0.8, 1.2, 0.6, `statue-legs-${sx}-${sz}`);
  B('marble', sx, sy + 4.85, sz, 1.0, 1.3, 0.7, `statue-torso-${sx}-${sz}`);
  B('marble', sx - 0.65, sy + 4.85, sz, 0.25, 1.1, 0.25, `statue-armL-${sx}-${sz}`);
  B('marble', sx + 0.65, sy + 4.85, sz, 0.25, 1.1, 0.25, `statue-armR-${sx}-${sz}`);
  S('marbleDark', sx, sy + 5.85, sz, 0.65, 0.65, 0.65, `statue-head-${sx}-${sz}`);
  HB('winGold', sx, sy + 1.8, sz + 1.25, 1.2, 0.5, 0.1, `statue-plaque-${sx}-${sz}`);
  C('marbleDark', sx - 2.2, sy + 0.7, sz + 2.2, 0.55, 1.4, `statue-urnL-${sx}-${sz}`);
  C('marbleDark', sx + 2.2, sy + 0.7, sz + 2.2, 0.55, 1.4, `statue-urnR-${sx}-${sz}`);
  W(`  stats.statues++; stats.colliders += 2;`);
}

// ---------- MODULE 5: flowerbed rings (coping + soil + seated blooms) ----------
W(`  // ============ 5. FLOWERBED RINGS (coping ring, soil, seated bloom drifts) ============`);
for (const [bx, bz] of [[620, 135], [720, 135], [810, 135], [620, -135], [720, -135], [810, -135]]) {
  const SEG = 30, RR = 8;
  for (let i = 0; i < SEG; i++) {
    const a = (i / SEG) * Math.PI * 2;
    const x = bx + Math.cos(a) * RR, z = bz + Math.sin(a) * RR;
    B('marbleDark', x, 0.5, z, 2.0, 1.0, 0.9, `bed-coping-${bx}-${bz}-${i}`, -a);
    HB('marble', x, 1.1, z, 2.1, 0.2, 1.0, `bed-cap-${bx}-${bz}-${i}`, -a);
    if (i % 2 === 0) HS('lampGlow', x, 1.32, z, 0.25, 0.25, 0.25, `bed-stud-${bx}-${bz}-${i}`);
  }
  C('concrete', bx, 0.3, bz, RR * 2 - 1.6, 0.5, `bed-soil-${bx}-${bz}`);
  for (let i = 0; i < SEG; i++) {
    for (let b = 0; b < 4; b++) {
      const a = (i / SEG) * Math.PI * 2 + rnd() * 0.2;
      const rad = 1 + rnd() * 5.5;
      const x = bx + Math.cos(a) * rad, z = bz + Math.sin(a) * rad;
      const bloomMat = rnd() < 0.6 ? 'blossom' : (rnd() < 0.5 ? 'foliage' : 'neonPink');
      const sz2 = 0.45 + rnd() * 0.35;
      S(bloomMat, x, 0.55 + sz2 * 0.32, z, sz2, sz2, sz2, `bed-bloom-${bx}-${bz}-${i}-${b}`);
    }
  }
  W(`  stats.blooms += 120; // 30 segments x 4 seated blooms`);
  W(`  stats.beds++;`);
}

// ---------- MODULE 6: reflecting rills (basin + water sheets + edge benches) ----------
W(`  // ============ 6. REFLECTING RILLS (still water, coping, bench edges) ============`);
for (const side of [1, -1]) {
  const zc = side * 112, x0 = 540, len = 120, nseg = 15, segL = len / nseg;
  B('concrete', x0 + len / 2, 0.0, zc, len, 0.3, 5, `rill-floor-${side > 0 ? 'N' : 'S'}`);
  for (let s = 0; s < nseg; s++) {
    const x = x0 + segL * (s + 0.5);
    B('marble', x, 0.45, zc + 2.75, segL, 0.9, 0.5, `rill-wallN-${side > 0 ? 'N' : 'S'}-${s}`);
    B('marble', x, 0.45, zc - 2.75, segL, 0.9, 0.5, `rill-wallS-${side > 0 ? 'N' : 'S'}-${s}`);
    HB('marbleDark', x, 0.98, zc + 2.75, segL + 0.1, 0.16, 0.6, `rill-capN-${side > 0 ? 'N' : 'S'}-${s}`);
    HB('marbleDark', x, 0.98, zc - 2.75, segL + 0.1, 0.16, 0.6, `rill-capS-${side > 0 ? 'N' : 'S'}-${s}`);
    B('water', x, 0.35, zc, segL - 0.2, 0.15, 4.2, `rill-water-${side > 0 ? 'N' : 'S'}-${s}`);
  }
  AC(x0 + len / 2, 0.45, zc + 2.75, len, 0.9, 0.5, `rill-wallN-${side > 0 ? 'N' : 'S'}`, `{ kind: 'civic', vaultable: false }`);
  AC(x0 + len / 2, 0.45, zc - 2.75, len, 0.9, 0.5, `rill-wallS-${side > 0 ? 'N' : 'S'}`, `{ kind: 'civic', vaultable: false }`);
  B('marbleDark', x0, 0.45, zc, 0.5, 0.9, 5.5, `rill-capW-${side > 0 ? 'N' : 'S'}`);
  B('marbleDark', x0 + len, 0.45, zc, 0.5, 0.9, 5.5, `rill-capE-${side > 0 ? 'N' : 'S'}`);
  W(`  stats.colliders += 2;`);
  for (let bIdx = 0; bIdx < 10; bIdx++) {
    const x = x0 + 6 + bIdx * 12;
    const z = zc + side * -4.5;
    B('marbleDark', x - 0.9, 0.28, z, 0.4, 0.45, 1.8, `rill-bench-legL-${side > 0 ? 'N' : 'S'}-${bIdx}`);
    B('marbleDark', x + 0.9, 0.28, z, 0.4, 0.45, 1.8, `rill-bench-legR-${side > 0 ? 'N' : 'S'}-${bIdx}`);
    B('marble', x, 0.55, z, 2.2, 0.15, 0.7, `rill-bench-seat-${side > 0 ? 'N' : 'S'}-${bIdx}`);
    AC(x, 0.55, z, 2.2, 0.9, 0.7, `rill-bench-seat-${side > 0 ? 'N' : 'S'}-${bIdx}`, `{ kind: 'bench', vaultable: true }`);
    B('marble', x, 1.0, z + side * 0.35, 2.2, 0.6, 0.12, `rill-bench-back-${side > 0 ? 'N' : 'S'}-${bIdx}`);
    W(`  stats.benches++; stats.colliders++;`);
  }
}

// ---------- MODULE 7: bench groves (seeded, clear of beds + rills) ----------
W(`  // ============ 7. BENCH GROVES (rest stops along the promenades) ============`);
{
  const bedC = [[620, 135], [720, 135], [810, 135], [620, -135], [720, -135], [810, -135]];
  let placed = 0, guard = 0;
  while (placed < 40 && guard++ < 400) {
    const north = placed % 2 === 0;
    const x = 505 + rnd() * 345;
    const z = (north ? 1 : -1) * (100 + rnd() * 65);
    if (Math.abs(z) > 176 || x < 488 || x > 858) continue;
    let clash = false;
    for (const [bx2, bz2] of bedC) {
      const dx = x - bx2, dz = z - bz2;
      if (dx * dx + dz * dz < 121) { clash = true; break; }
    }
    if (!clash && Math.abs(Math.abs(z) - 112) < 5.5 && x > 535 && x < 665) clash = true;
    if (clash) continue;
    B('marbleDark', x - 0.9, 0.28, z, 0.4, 0.45, 1.8, `grove-bench-legL-${placed}`);
    B('marbleDark', x + 0.9, 0.28, z, 0.4, 0.45, 1.8, `grove-bench-legR-${placed}`);
    B('marble', x, 0.55, z, 2.2, 0.15, 0.7, `grove-bench-seat-${placed}`);
    AC(x, 0.55, z, 2.2, 0.9, 0.7, `grove-bench-seat-${placed}`, `{ kind: 'bench', vaultable: true }`);
    B('marble', x, 1.0, z + (north ? 0.35 : -0.35), 2.2, 0.6, 0.12, `grove-bench-back-${placed}`);
    W(`  stats.benches++; stats.colliders++;`);
    placed++;
  }
}

// ---------- MODULE 8: promenade lamps ----------
W(`  // ============ 8. PROMENADE LAMPS (pools of warm light) ============`);
for (const side of [1, -1]) {
  for (let i = 0; i < 24; i++) {
    const x = 496 + i * 15.5;
    for (const z of [side * 92, side * 176]) {
      B('marbleDark', x, 0.25, z, 0.6, 0.5, 0.6, `lamp-base-${x}-${z}`);
      C('steel', x, 3.0, z, 0.22, 5.5, `lamp-pole-${x}-${z}`);
      B('signalHousing', x, 5.9, z, 0.7, 0.3, 0.7, `lamp-head-${x}-${z}`);
      HS('lampGlow', x, 5.6, z, 0.5, 0.5, 0.5, `lamp-glow-${x}-${z}`);
      W(`  stats.lamps++;`);
    }
  }
}

// ---------- MODULE 9: planters (vaultable civic greenery) ----------
W(`  // ============ 9. PLANTERS (hedge boxes with colliders) ============`);
for (const side of [1, -1]) {
  for (let i = 0; i < 30; i++) {
    const x = 500 + i * 12;
    const z = side * (100 + (i % 2) * 68);
    B('concrete', x, 0.45, z, 2.2, 0.9, 1.1, `planter-box-${x}-${z}`, 0, true, `{ kind: 'planter', vaultable: true }`);
    AC(x, 0.45, z, 2.2, 0.9, 1.1, `planter-box-${x}-${z}`, `{ kind: 'planter', vaultable: true }`);
    B('concrete', x, 0.95, z, 2.0, 0.2, 0.9, `planter-soil-${x}-${z}`);
    S('foliage', x - 0.5, 1.5, z, 0.9, 0.9, 0.9, `planter-shrubL-${x}-${z}`);
    S('foliage', x + 0.5, 1.5, z, 0.9, 0.9, 0.9, `planter-shrubR-${x}-${z}`);
    W(`  stats.planters++; stats.colliders++;`);
  }
}

// ---------- MODULE 10: promenade balustrades (posts + rails + colliders) ----------
W(`  // ============ 10. PROMENADE BALUSTRADES (inner rails with colliders) ============`);
for (const side of [1, -1]) {
  const z = side * 89;
  const n = 124;
  for (let i = 0; i < n; i++) {
    const x = 488 + i * 3;
    B('marbleDark', x, 0.15, z, 0.5, 0.3, 0.5, `rail-post-base-${side > 0 ? 'N' : 'S'}-${i}`);
    C('marble', x, 0.75, z, 0.28, 0.9, `rail-post-${side > 0 ? 'N' : 'S'}-${i}`);
    HB('marbleDark', x, 1.27, z, 0.45, 0.15, 0.45, `rail-cap-${side > 0 ? 'N' : 'S'}-${i}`);
    if (i % 4 === 0) HS('lampGlow', x, 1.45, z, 0.22, 0.22, 0.22, `rail-stud-${side > 0 ? 'N' : 'S'}-${i}`);
    W(`  stats.rails++;`);
  }
  const runs = 31;
  for (let rI = 0; rI < runs; rI++) {
    const x = 488 + rI * 12 + 6;
    B('marble', x, 1.0, z, 12, 0.18, 0.3, `rail-bar-${side > 0 ? 'N' : 'S'}-${rI}`);
    AC(x, 0.55, z, 12, 1.1, 0.3, `rail-bar-${side > 0 ? 'N' : 'S'}-${rI}`, `{ kind: 'civic', vaultable: false }`);
    W(`  stats.colliders++;`);
  }
}

// ---------- MODULE 11: east reflection terrace (platform + grand stairs + colonnade) ----------
W(`  // ============ 11. EAST REFLECTION TERRACE (platform, stairs, colonnade) ============`);
B('capitolPlaza', 767, 1.2, 0, 46, 2.4, 120, `terrace-deck`);
AC(767, 1.2, 0, 46, 2.4, 120, `terrace-deck`, `{ kind: 'plaza', vaultable: false }`);
SB(767, 1.2, 0, 46, 2.4, 120, `terrace-deck-walk`, 0, `{ kind: 'plaza' }`);
W(`  stats.surfaces++; stats.colliders++;`);
for (const side of [1, -1]) {
  const zc = side * 30;
  for (let k = 0; k < 8; k++) {
    const top = 2.4 - (k + 1) * 0.27;
    const x = 791.375 + k * 2.75;
    B('marble', x, top / 2, zc, 2.75, top, 24, `terrace-stair-${side > 0 ? 'N' : 'S'}-${k}`);
    SB(x, top / 2, zc, 2.75, top, 24, `terrace-stair-${side > 0 ? 'N' : 'S'}-${k}-walk`, 0, `{ kind: 'steps' }`);
    W(`  stats.stairs++; stats.surfaces++;`);
    if (k % 2 === 0) HS('neonGold', x, top + 0.15, zc - 11, 0.3, 0.3, 0.3, `terrace-rosette-${side > 0 ? 'N' : 'S'}-${k}`);
  }
  B('marbleDark', 791.375 - 1.6, 1.2, zc - 13.5, 25, 2.4, 1.0, `terrace-cheek-in-${side > 0 ? 'N' : 'S'}`, 0, true, `{ kind: 'civic', vaultable: false }`);
  AC(791.375 - 1.6, 1.2, zc - 13.5, 25, 2.4, 1.0, `terrace-cheek-in-${side > 0 ? 'N' : 'S'}`, `{ kind: 'civic', vaultable: false }`);
  B('marbleDark', 791.375 - 1.6, 1.2, zc + 13.5, 25, 2.4, 1.0, `terrace-cheek-out-${side > 0 ? 'N' : 'S'}`, 0, true, `{ kind: 'civic', vaultable: false }`);
  AC(791.375 - 1.6, 1.2, zc + 13.5, 25, 2.4, 1.0, `terrace-cheek-out-${side > 0 ? 'N' : 'S'}`, `{ kind: 'civic', vaultable: false }`);
  W(`  stats.colliders += 2;`);
}
for (let i = 0; i < 10; i++) {
  const z = -45 + i * 10;
  C('marble', 746, 2.4 + 4.5, z, 1.0, 9, `terrace-column-${i}`);
  HB('neonGold', 746, 2.4 + 9.2, z, 1.3, 0.25, 1.3, `terrace-colcap-${i}`);
}
B('marbleDark', 746, 2.4 + 9.6, 0, 2.0, 1.2, 100, `terrace-entablature`);
W(`  stats.trim++;`);

// ---------- MODULE 12: gateway arch + motto medallion (H-gated civic trim) ----------
W(`  // ============ 12. GATEWAY ARCH + MOTTO MEDALLION (DETAIL-gated civic trim) ============`);
for (const zs of [6, -6]) {
  B('marble', 486, 4.0, zs, 3.0, 8.0, 3.0, `gate-pylon-${zs}`, 0, true, `{ kind: 'civic', vaultable: false }`);
  AC(486, 4.0, zs, 3.0, 8.0, 3.0, `gate-pylon-${zs}`, `{ kind: 'civic', vaultable: false }`);
  S('neonGold', 486, 8.4, zs, 0.9, 0.9, 0.9, `gate-orb-${zs}`);
  W(`  stats.colliders++;`);
}
HB('marbleDark', 486, 8.6, 0, 3.2, 1.2, 15.0, `gate-lintel`);
HB('neonCyan', 486, 8.6, 0, 3.4, 0.35, 14.0, `gate-motto-band`);
HB('winGold', 486, 7.8, 0, 0.25, 0.4, 12.0, `gate-motto-etch`);
W(`  stats.trim += 3;`);
W(`  if (BD >= 2) {`);
for (let ring = 0; ring < 5; ring++) {
  const rr = 12 - ring * 2;
  HB('marbleDark', 505, 0.1, 0, rr * 2, 0.12, 1.2, `medallion-ring-${ring}-a`);
  HB('marbleDark', 505, 0.1, 0, 1.2, 0.12, rr * 2, `medallion-ring-${ring}-b`);
  W(`  stats.trim += 2;`);
}
W(`  }`);

// ---------- footer: DETAIL gating + return ----------
W(``);
W(`  // ============ PER-FRAME DETAIL GATING (heavy trim follows detail level) ============`);
W(`  let cgLastDetail = -2;`);
W(`  animated.push((t, dt, view, detail) => {`);
W(`    const d = (typeof detail === 'number') ? detail : ((view && typeof view.detail === 'number') ? view.detail : 3);`);
W(`    if (d !== cgLastDetail) {`);
W(`      cgLastDetail = d;`);
W(`      const show = d >= 1;`);
W(`      for (let i = 0; i < heavyDetail.length; i++) heavyDetail[i].setEnabled(show);`);
W(`    }`);
W(`  });`);
W(`  return { district: 'capitol-grounds', structures: stats, heavy: heavyDetail.length };`);
W(`}`);
W(``);
W(`export default buildCapitolGrounds;`);
W(``);

const bytes = Buffer.byteLength(out.join('\n') + '\n', 'utf8');
writeFileSync('games/_stream/gravegain3dD/megadetail/capitol-grounds.js', out.join('\n') + '\n');
console.log('wrote bytes=' + bytes);


