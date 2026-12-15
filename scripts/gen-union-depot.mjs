// Generator for games/_stream/gravegain3dD/megadetail/union-depot.js (deterministic, authoring-time only).
// Seed 2847713 (mulberry32). Run: node scripts/gen-union-depot.mjs
// Emits Union Station transit-hub dressing south of the headhouse: concourse deck,
// entry stairs, ticket kiosks, departure boards, benches, luggage carts, island
// platforms with column canopies, running tracks, catenary masts, taxi rank, fence.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SEED0 = 2847713;
let seed = SEED0;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const F = (n) => (Math.round(n * 100) / 100).toFixed(2);
const J = (amt) => (rnd() * 2 - 1) * amt;
const out = [];
let seq = 0;
const tag = (p) => `${p}-${String(++seq).padStart(4, '0')}`;
const W = (s = '') => out.push(s);

const B = (m, x, y, z, w, h, d, o = {}) =>
  W(`  ${o.heavy ? 'H(' : ''}addBox(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}${o.rot ? `, ${F(o.rot)}` : ''}${o.collide ? `, 0, true, ${o.meta}` : ''}${o.heavy ? '))' : ')'}; // ${tag('UD')} ${o.c || m}`);
const C = (m, x, y, z, dia, h, o = {}) =>
  W(`  ${o.heavy ? 'H(' : ''}addCyl(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(dia)}, ${F(h)}${o.collide ? `, true, ${o.meta}` : ''}${o.heavy ? '))' : ')'}; // ${tag('UD')} ${o.c || m}`);
const SB = (x, y, z, w, h, d, c, meta = "{ kind: 'plaza_walk' }") =>
  W(`  addSurfaceBox(${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}, 0, ${meta}); // ${tag('UD')} ${c}`);
const AC = (x, y, z, w, h, d, c, meta) =>
  W(`  addAABBCollider(${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}, ${meta}); // ${tag('UD')} ${c}`);

W(`// GraveGain 3dD - Union Depot transit-hub dressing (generated, deterministic seed ${SEED0}).`);
W(`// KIT contract: entry buildUnionDepot(api) takes the applyHyperDensity api object;`);
W(`// ONLY shared M.* materials; static instances via addBox/addCyl/addSphere (auto frozen,`);
W(`// unpickable, chunk-registered); repeats via instancing; seeded rand() stream only;`);
W(`// per-frame work pushed into animated[]; DETAIL flag gates heavy trim at build + runtime.`);
W(`// ANCHORS (Union / mag-rail hub south yard, Neo-DC 2847 satire, civilian-safe):`);
W(`//   concourse deck x 112..268, z -404..-388 (top y 1.1) with 3 entry stairs;`);
W(`//   4 island platforms (z -420/-450/-480/-510, x 108..272) with column canopies;`);
W(`//   5 running tracks (z -405/-435/-465/-495/-525); taxi rank west strip x 100..132;`);
W(`//   fence rect x 104..276, z -386..-532 with 3 north gates.`);
W(`// ROAD CLEARANCES (city-data.js ROADS): south_bank z -560 (fence -532, 20m clear);`);
W(`// 7th_st x 288 w14 (fence 276, 5m clear); 14th_st x 88 w16 (fence 104, 8m clear);`);
W(`// indep_ave z -152, md_sw_1 diagonal (z >= -288) both north of site;`);
W(`// building zones SE-1/NY-W (z0 -384) avoided: all structures z <= -386 except taxi rank`);
W(`// (x 100..132, west of SE-1 x0 136) and stair nosings at z -384.`);
W(`export function buildUnionDepot(api) {`);
W(`  const { scene, BABYLON, M, addBox, addCyl, addSphere, addSurfaceBox, addAABBCollider,`);
W(`    ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, LANDMARKS,`);
W(`    getPotomacCenterZ, getPotomacHalfWidth, getDistrictAt,`);
W(`    rand, isWaterAt, isPointInAnyCircle, registerChunkMesh, towers = [], animated = [] } = api;`);
W(`  const R = () => rand();`);
W(`  const DETAIL = (api && typeof api.detail === 'number') ? api.detail : 3;`);
W(`  const heavyDetail = [];`);
W(`  const H = (m) => { heavyDetail.push(m); return m; };`);
W(`  const stats = { concourse: 0, stairs: 0, kiosks: 0, boards: 0, benches: 0, carts: 0, platforms: 0, canopies: 0, tracks: 0, catenary: 0, taxi: 0, fence: 0, lamps: 0, totems: 0, trim: 0 };`);
W(`  const flicker = [];`);
W(`  function skip(x, z) { return isWaterAt(x, z).inWater || isPointInAnyCircle(x, z); }`);
W(`  void scene; void BABYLON; void R;`);
W(`  if (!skip(190, -460)) {`);

// ---------- 1. CONCOURSE DECK ----------
W(`  // ===== 1. CONCOURSE DECK (x 112..268, z -404..-388, top y 1.1) =====`);
for (let ix = 0; ix < 39; ix++) {
  for (let iz = 0; iz < 4; iz++) {
    const x = 114 + ix * 4, z = -402 + iz * 4;
    B(ix % 2 ? 'capitolPlaza' : 'sidewalk', x, 0.55, z, 3.9, 1.1, 3.9, { c: `deck-slab-${ix}-${iz}` });
    W(`  stats.concourse++;`);
  }
}
B('marbleDark', 190, 1.15, -388.3, 156, 0.25, 0.6, { c: 'deck-north-edge-beam' });
B('marbleDark', 190, 1.15, -403.7, 156, 0.25, 0.6, { c: 'deck-south-edge-beam' });
B('marbleDark', 112.3, 1.15, -396, 0.6, 0.25, 16, { c: 'deck-west-edge-beam' });
B('marbleDark', 267.7, 1.15, -396, 0.6, 0.25, 16, { c: 'deck-east-edge-beam' });
SB(190, 1.12, -396, 156, 0.15, 16, 'deck-walk-top');
AC(190, 0.55, -396, 156, 1.1, 16, 'deck-mass', "{ kind: 'civic', vaultable: true }");
W(`  if (DETAIL >= 1) {`);
for (let ix = 0; ix <= 39; ix++) B('steel', 112 + ix * 4, 1.14, -396, 0.12, 0.06, 15.6, { heavy: true, c: `deck-seam-x-${ix}` });
for (let iz = 0; iz <= 4; iz++) B('steel', 190, 1.14, -404 + iz * 4, 155.6, 0.06, 0.12, { heavy: true, c: `deck-seam-z-${iz}` });
W(`  }`);

// ---------- 2. ENTRY STAIRS x3 ----------
W(`  // ===== 2. ENTRY STAIRS (3 runs, street z -384 up to deck y 1.1) =====`);
for (const sx of [140, 190, 240]) {
  for (let s = 0; s < 8; s++) {
    const z = -384.4 - s * 0.5, y = 0.14 + s * 0.1375;
    B('capitolPlaza', sx, y, z, 7.0, 0.14, 0.55, { c: `stair-${sx}-tread-${s}` });
  }
  B('marble', sx - 3.7, 0.6, -386.2, 0.5, 1.2, 4.4, { c: `stair-${sx}-cheek-W mass` });
  B('marble', sx + 3.7, 0.6, -386.2, 0.5, 1.2, 4.4, { c: `stair-${sx}-cheek-E mass` });
  B('steel', sx - 3.3, 1.5, -386.2, 0.18, 0.18, 4.4, { c: `stair-${sx}-rail-W` });
  B('steel', sx + 3.3, 1.5, -386.2, 0.18, 0.18, 4.4, { c: `stair-${sx}-rail-E` });
  for (let b = 0; b < 8; b++) B('steel', sx - 3.3, 1.0, -388 + b * 0.5, 0.12, 1.0, 0.12, { heavy: true, c: `stair-${sx}-bal-W-${b}` });
  for (let b = 0; b < 8; b++) B('steel', sx + 3.3, 1.0, -388 + b * 0.5, 0.12, 1.0, 0.12, { heavy: true, c: `stair-${sx}-bal-E-${b}` });
  SB(sx, 0.62, -386.2, 7.0, 0.12, 4.2, `stair-${sx}-walk`, "{ kind: 'steps' }");
  W(`  stats.stairs++;`);
}

// ---------- 3. TICKET KIOSKS x8 ----------
W(`  // ===== 3. TICKET KIOSKS (deck row z -393, counter h 1.3 vaultable) =====`);
for (let k = 0; k < 8; k++) {
  const x = 130 + k * 17.2;
  B('concrete', x, 1.75, -393, 3.2, 1.3, 1.6, { c: `kiosk-${k}-counter mass` });
  AC(x, 1.75, -393, 3.2, 1.3, 1.6, `kiosk-${k}-counter`, "{ kind: 'civic', vaultable: true }");
  for (const [px, pz] of [[-1.4, -0.6], [1.4, -0.6], [-1.4, 0.6], [1.4, 0.6]])
    C('steel', x + px, 3.1, -393 + pz, 0.22, 3.6, { c: `kiosk-${k}-post` });
  B('marbleDark', x, 5.0, -393, 3.8, 0.35, 2.2, { c: `kiosk-${k}-roof` });
  B('neonGold', x, 4.55, -393, 3.4, 0.3, 0.2, { heavy: true, c: `kiosk-${k}-fascia-gilt` });
  B('glassDark', x, 3.0, -393.85, 2.4, 1.2, 0.15, { c: `kiosk-${k}-screen` });
  B('holoBlue', x, 3.0, -393.65, 2.0, 0.8, 0.1, { heavy: true, c: `kiosk-${k}-holo-fare` });
  B('winGold', x, 2.2, -392.15, 1.2, 0.5, 0.12, { heavy: true, c: `kiosk-${k}-slot-glow` });
  B('steel', x - 1.7, 2.4, -393, 0.18, 1.4, 1.6, { c: `kiosk-${k}-side-W` });
  B('steel', x + 1.7, 2.4, -393, 0.18, 1.4, 1.6, { c: `kiosk-${k}-side-E` });
  W(`  stats.kiosks++;`);
}

// ---------- 4. DEPARTURE BOARDS x6 ----------
W(`  // ===== 4. DEPARTURE BOARD FRAMES (deck z -400.5, pylons vaultable false) =====`);
for (let b = 0; b < 6; b++) {
  const x = 125 + b * 25;
  B('steel', x - 2.2, 2.6, -400.5, 0.6, 3.0, 0.6, { c: `board-${b}-pylon-W mass` });
  B('steel', x + 2.2, 2.6, -400.5, 0.6, 3.0, 0.6, { c: `board-${b}-pylon-E mass` });
  AC(x, 2.6, -400.5, 5.0, 3.0, 0.6, `board-${b}-pylons`, "{ kind: 'civic', vaultable: false }");
  B('marbleDark', x, 4.4, -400.5, 6.4, 2.6, 0.7, { c: `board-${b}-frame mass` });
  B('neonCyan', x, 5.85, -400.5, 6.4, 0.22, 0.75, { heavy: true, c: `board-${b}-crown-light` });
  B('neonCyan', x, 2.95, -400.5, 6.4, 0.22, 0.75, { heavy: true, c: `board-${b}-sill-light` });
  W(`  flicker.push(H(addBox(M.holoBlue, ${F(x)}, 4.40, -400.10, 5.60, 1.80, 0.12))); // ${tag('UD')} board-${b}-holo-face-S`);
  W(`  flicker.push(H(addBox(M.holoBlue, ${F(x)}, 4.40, -400.90, 5.60, 1.80, 0.12))); // ${tag('UD')} board-${b}-holo-face-N`);
  for (let r = 0; r < 6; r++) {
    B('winGold', x - 2.3 + J(0.05), 3.6 + r * 0.32, -400.02, 0.9, 0.12, 0.08, { heavy: true, c: `board-${b}-row-S-${r}` });
    B('winGold', x - 2.3 + J(0.05), 3.6 + r * 0.32, -400.98, 0.9, 0.12, 0.08, { heavy: true, c: `board-${b}-row-N-${r}` });
  }
  B('marbleDark', x - 3.35, 4.4, -400.5, 0.3, 2.6, 0.7, { c: `board-${b}-cap-W` });
  B('marbleDark', x + 3.35, 4.4, -400.5, 0.3, 2.6, 0.7, { c: `board-${b}-cap-E` });
  W(`  stats.boards++;`);
}

// ---------- 5. BENCH ROWS x10 ----------
W(`  // ===== 5. BENCH ROWS (deck z -396.5, seat h 0.45 vaultable) =====`);
for (let b = 0; b < 10; b++) {
  const x = 125 + (b % 5) * 32.5, z = b < 5 ? -395.5 : -397.5;
  B('steel', x - 0.9, 1.32, z, 0.25, 0.45, 0.7, { c: `bench-${b}-leg-W` });
  B('steel', x + 0.9, 1.32, z, 0.25, 0.45, 0.7, { c: `bench-${b}-leg-E` });
  for (let s = 0; s < 3; s++) B('trunk', x, 1.58, z - 0.28 + s * 0.28, 2.4, 0.09, 0.22, { c: `bench-${b}-seat-${s}` });
  for (let s = 0; s < 2; s++) B('trunk', x, 1.95 + s * 0.3, z + (b < 5 ? 0.42 : -0.42), 2.4, 0.28, 0.09, { c: `bench-${b}-back-${s}` });
  AC(x, 1.55, z, 2.4, 0.9, 0.9, `bench-${b}`, "{ kind: 'civic', vaultable: true }");
  W(`  stats.benches++;`);
}

// ---------- 6. LUGGAGE CART CLUSTERS x40 ----------
W(`  // ===== 6. LUGGAGE CART CLUSTERS (3 stair heads + platforms P0/P2) =====`);
const cartSpots = [];
for (const sx of [140, 190, 240]) for (let i = 0; i < 8; i++) cartSpots.push([sx - 6 + (i % 4) * 3.4 + J(0.3), -390.5 - Math.floor(i / 4) * 1.8 + J(0.2), `head-${sx}`]);
for (let i = 0; i < 8; i++) cartSpots.push([120 + i * 5 + J(0.4), -418 + J(0.5), 'plat-P0']);
for (let i = 0; i < 8; i++) cartSpots.push([150 + i * 5 + J(0.4), -478 + J(0.5), 'plat-P2']);
for (let i = 0; i < cartSpots.length; i++) {
  const [x, z, where] = cartSpots[i];
  const y0 = where.startsWith('plat') ? 1.1 : 1.1;
  B('steel', x, y0 + 0.55, z, 1.1, 0.15, 0.8, { c: `cart-${i}-tub-base ${where}` });
  B('steel', x, y0 + 0.95, z - 0.35, 1.1, 0.7, 0.12, { c: `cart-${i}-tub-wall-N` });
  B('steel', x, y0 + 0.95, z + 0.35, 1.1, 0.7, 0.12, { c: `cart-${i}-tub-wall-S` });
  B('neonOrange', x, y0 + 1.32, z, 1.1, 0.1, 0.8, { heavy: true, c: `cart-${i}-rim-glow` });
  B('steel', x + 0.65, y0 + 1.0, z, 0.12, 0.5, 0.8, { c: `cart-${i}-handle` });
  for (const [wx, wz] of [[-0.4, -0.3], [0.4, -0.3], [-0.4, 0.3], [0.4, 0.3]])
    C('concrete', x + wx, y0 + 0.18, z + wz, 0.28, 0.22, { heavy: true, c: `cart-${i}-wheel` });
  AC(x, y0 + 0.7, z, 1.2, 1.4, 0.9, `cart-${i}`, "{ kind: 'civic', vaultable: true }");
  W(`  stats.carts++;`);
}

// ---------- 7+8. ISLAND PLATFORMS + COLUMN CANOPIES x4 ----------
W(`  // ===== 7/8. ISLAND PLATFORMS + CANOPIES (z -420/-450/-480/-510, x 108..272) =====`);
for (let p = 0; p < 4; p++) {
  const pz = -420 - p * 30;
  for (let ix = 0; ix < 41; ix++) {
    for (let iz = 0; iz < 3; iz++) {
      const x = 110 + ix * 4, z = pz - 4 + iz * 4;
      B(ix % 2 ? 'sidewalk' : 'capitolPlaza', x, 0.55, z + J(0.02), 3.9, 1.1, 3.9, { c: `plat-P${p}-deck-${ix}-${iz}` });
    }
  }
  B('marbleDark', 190, 1.12, pz - 5.2, 164, 0.2, 0.5, { c: `plat-P${p}-edge-N` });
  B('marbleDark', 190, 1.12, pz + 5.2, 164, 0.2, 0.5, { c: `plat-P${p}-edge-S` });
  SB(190, 1.12, pz, 164, 0.15, 10, `plat-P${p}-walk-top`);
  AC(190, 0.55, pz, 164, 1.1, 10, `plat-P${p}-mass`, "{ kind: 'civic', vaultable: true }");
  W(`  if (DETAIL >= 1) {`);
  for (let s = 0; s < 400; s++) {
    const x = 108.4 + s * 0.41;
    B('winGold', x, 1.16, pz - 4.55 + J(0.03), 0.22, 0.08, 0.22, { heavy: true, c: `plat-P${p}-stud-N-${s}` });
    B('winGold', x, 1.16, pz + 4.55 + J(0.03), 0.22, 0.08, 0.22, { heavy: true, c: `plat-P${p}-stud-S-${s}` });
  }
  for (let s = 0; s < 82; s++) {
    const x = 108.8 + s * 2.0;
    B('neonCyan', x, 1.25, pz - 4.9, 0.5, 0.1, 0.18, { heavy: true, c: `plat-P${p}-edgelight-N-${s}` });
    B('neonCyan', x, 1.25, pz + 4.9, 0.5, 0.1, 0.18, { heavy: true, c: `plat-P${p}-edgelight-S-${s}` });
  }
  for (let ix = 0; ix <= 41; ix++) B('steel', 108 + ix * 4, 1.13, pz, 0.1, 0.05, 9.6, { heavy: true, c: `plat-P${p}-seam-x-${ix}` });
  W(`  }`);
  // canopy columns (colliders on columns) + beams
  for (let cCol = 0; cCol < 11; cCol++) {
    const x = 116 + cCol * 14.8;
    C('marbleDark', x, 1.6, pz, 1.1, 1.0, { c: `canopy-P${p}-col-${cCol}-plinth` });
    C('steel', x, 3.9, pz, 0.7, 3.8, { c: `canopy-P${p}-col-${cCol}-shaft` });
    B('marbleDark', x, 5.9, pz, 1.3, 0.4, 1.3, { c: `canopy-P${p}-col-${cCol}-cap` });
    AC(x, 3.4, pz, 0.9, 4.6, 0.9, `canopy-P${p}-col-${cCol}`, "{ kind: 'civic', vaultable: false }");
    B('steel', x + 7.4, 6.15, pz, 14.8, 0.35, 0.5, { c: `canopy-P${p}-beam-${cCol}` });
    for (let bIdx = 0; bIdx < 8; bIdx++)
      B('concrete', x + J(0.05), 2.6 + bIdx * 0.28, pz + 0.48, 0.5, 0.1, 0.08, { heavy: true, c: `canopy-P${p}-bolt-${cCol}-${bIdx}` });
  }
  // roof panels + purlins + valance + ridge lights (DETAIL-gated trim)
  W(`  if (DETAIL >= 1) {`);
  for (let ix = 0; ix < 37; ix++) {
    const x = 118 + ix * 4;
    B('glassDark', x, 6.45, pz - 3.0, 3.9, 0.15, 5.8, { heavy: true, c: `canopy-P${p}-roof-W-${ix}` });
    B('glassDark', x, 6.45, pz + 3.0, 3.9, 0.15, 5.8, { heavy: true, c: `canopy-P${p}-roof-E-${ix}` });
    B('neonGold', x, 6.62, pz, 3.9, 0.1, 0.3, { heavy: true, c: `canopy-P${p}-ridge-${ix}` });
  }
  for (let ix = 0; ix < 74; ix++) {
    const x = 116.5 + ix * 2.0;
    B('steel', x, 6.3, pz - 5.9, 0.18, 0.18, 0.5, { heavy: true, c: `canopy-P${p}-purlin-N-${ix}` });
    B('steel', x, 6.3, pz + 5.9, 0.18, 0.18, 0.5, { heavy: true, c: `canopy-P${p}-purlin-S-${ix}` });
    B('marbleDark', x, 5.95, pz - 6.15, 1.9, 0.7, 0.15, { heavy: true, c: `canopy-P${p}-valance-N-${ix}` });
    B('marbleDark', x, 5.95, pz + 6.15, 1.9, 0.7, 0.15, { heavy: true, c: `canopy-P${p}-valance-S-${ix}` });
    if (ix % 2 === 0) B('lampGlow', x, 5.6, pz, 0.35, 0.25, 0.35, { heavy: true, c: `canopy-P${p}-hung-N-${ix}` });
  }
  // poster boards between columns (alternating bays)
  for (let bIdx = 0; bIdx < 5; bIdx++) {
    const x = 123.4 + bIdx * 29.6;
    B('marbleDark', x, 3.2, pz - 0.9, 4.2, 2.4, 0.25, { heavy: true, c: `canopy-P${p}-poster-${bIdx}-back` });
    B('holoPink', x, 3.2, pz - 0.72, 3.6, 1.8, 0.12, { heavy: true, c: `canopy-P${p}-poster-${bIdx}-face` });
    B('winCyan', x, 4.55, pz - 0.72, 3.6, 0.2, 0.12, { heavy: true, c: `canopy-P${p}-poster-${bIdx}-strip` });
  }
  W(`  }`);
  B('steel', 190, 6.7, pz, 150, 0.3, 0.6, { c: `canopy-P${p}-ridge-beam` });
  // platform end lamps (always visible)
  for (const lx of [110, 270]) {
    C('steel', lx, 3.0, pz - 3.5, 0.3, 4.0, { c: `plat-P${p}-lamp-${lx}-pole` });
    B('steel', lx, 5.0, pz - 3.0, 0.25, 0.25, 1.2, { c: `plat-P${p}-lamp-${lx}-arm` });
    B('lampGlow', lx, 4.85, pz - 2.5, 0.5, 0.3, 0.5, { c: `plat-P${p}-lamp-${lx}-head` });
    W(`  stats.lamps++;`);
    AC(lx, 3.0, pz - 3.5, 0.4, 4.0, 0.4, `plat-P${p}-lamp-${lx}`, "{ kind: 'civic', vaultable: false }");
  }
  W(`  stats.platforms++; stats.canopies++;`);
}

// ---------- 9. RUNNING TRACKS x5 ----------
W(`  // ===== 9. RUNNING TRACKS (z -405/-435/-465/-495/-525, x 104..276) =====`);
for (let t = 0; t < 5; t++) {
  const tz = -405 - t * 30;
  for (let ix = 0; ix < 43; ix++) B('concrete', 106 + ix * 4, 0.1, tz, 3.9, 0.2, 3.4, { c: `track-T${t}-ballast-${ix}` });
  B('steel', 190, 0.32, tz - 0.9, 172, 0.18, 0.22, { c: `track-T${t}-rail-N` });
  B('steel', 190, 0.32, tz + 0.9, 172, 0.18, 0.22, { c: `track-T${t}-rail-S` });
  B('neonPink', 190, 0.44, tz, 172, 0.06, 0.3, { heavy: true, c: `track-T${t}-guide-glow` });
  W(`  if (DETAIL >= 1) {`);
  for (let s = 0; s < 280; s++) B('trunk', 104.6 + s * 0.614 + J(0.05), 0.22, tz + J(0.04), 0.4, 0.1, 2.6, { heavy: true, c: `track-T${t}-tie-${s}` });
  for (let s = 0; s < 86; s++) {
    B('concrete', 105.5 + s * 2.0, 0.3, tz - 0.9, 0.3, 0.12, 0.4, { heavy: true, c: `track-T${t}-chair-N-${s}` });
    B('concrete', 105.5 + s * 2.0, 0.3, tz + 0.9, 0.3, 0.12, 0.4, { heavy: true, c: `track-T${t}-chair-S-${s}` });
  }
  W(`  }`);
  W(`  stats.tracks++;`);
}

// ---------- 10. CATENARY MAST ROWS x3 ----------
W(`  // ===== 10. CATENARY MASTS (rows z -410/-460/-500, 12 masts each) =====`);
for (const mz of [-410, -460, -500]) {
  for (let mIdx = 0; mIdx < 12; mIdx++) {
    const x = 112 + mIdx * 14 + J(0.2);
    C('steel', x, 2.5, mz, 0.5, 5.0, { c: `catenary-${mz}-mast-${mIdx}` });
    AC(x, 2.5, mz, 0.6, 5.0, 0.6, `catenary-${mz}-mast-${mIdx}`, "{ kind: 'civic', vaultable: false }");
    B('steel', x, 5.1, mz, 0.3, 0.3, 7.0, { c: `catenary-${mz}-arm-${mIdx}` });
    B('concrete', x, 4.4, mz - 2.5, 0.15, 1.4, 0.15, { heavy: true, c: `catenary-${mz}-drop-N-${mIdx}` });
    B('concrete', x, 4.4, mz + 2.5, 0.15, 1.4, 0.15, { heavy: true, c: `catenary-${mz}-drop-S-${mIdx}` });
    B('neonCyan', x + 7.0, 5.1, mz, 14.0, 0.08, 0.08, { heavy: true, c: `catenary-${mz}-wire-${mIdx}` });
    W(`  stats.catenary++;`);
  }
}

// ---------- 11. TAXI RANK (west strip x 100..132, z -382..-360) ----------
W(`  // ===== 11. TAXI RANK MARKINGS (west service strip, clear of SE-1 x0 136) =====`);
B('asphalt', 116, 0.1, -371, 32, 0.2, 22, { c: 'taxi-rank-apron mass' });
SB(116, 0.22, -371, 32, 0.1, 22, 'taxi-rank-roll', "{ kind: 'plaza_walk' }");
for (let d = 0; d < 8; d++) B('laneDash', 108, 0.24, -380 + d * 2.6, 0.5, 0.08, 1.5, { c: `taxi-lane-dash-${d}` });
for (let d = 0; d < 8; d++) B('laneDash', 124, 0.24, -380 + d * 2.6, 0.5, 0.08, 1.5, { c: `taxi-lane-dash-E-${d}` });
for (let cab = 0; cab < 5; cab++) {
  const z = -378 + cab * 3.6;
  B('crosswalk', 116, 0.23, z, 10, 0.06, 0.7, { c: `taxi-cab-mark-${cab}` });
  B('neonGold', 116, 0.28, z + 1.1, 2.2, 0.05, 0.35, { heavy: true, c: `taxi-cab-num-${cab}` });
}
B('concrete', 132.5, 0.35, -371, 1.2, 0.5, 22, { c: 'taxi-curb mass' });
for (let bIdx = 0; bIdx < 12; bIdx++) {
  const z = -380.5 + bIdx * 1.8;
  C('steel', 131.5, 0.7, z, 0.35, 1.0, { c: `taxi-bollard-${bIdx}` });
  AC(131.5, 0.7, z, 0.4, 1.0, 0.4, `taxi-bollard-${bIdx}`, "{ kind: 'civic', vaultable: true }");
}
for (const [qx, lever] of [[106, 'queue-rail-W'], [126, 'queue-rail-E']]) {
  B('steel', qx, 1.0, -371, 0.15, 0.15, 20, { c: `taxi-${lever}-bar` });
  for (let q = 0; q < 6; q++) C('steel', qx, 0.5, -380 + q * 3.6, 0.15, 1.0, { heavy: true, c: `taxi-${lever}-post-${q}` });
}
for (let l = 0; l < 3; l++) {
  const z = -378 + l * 7;
  C('steel', 102, 2.0, z, 0.35, 4.0, { c: `taxi-lamp-${l}-pole` });
  B('lampGlow', 102, 4.1, z, 0.6, 0.35, 0.6, { c: `taxi-lamp-${l}-head` });
  AC(102, 2.0, z, 0.4, 4.0, 0.4, `taxi-lamp-${l}`, "{ kind: 'civic', vaultable: false }");
}
B('marbleDark', 116, 1.6, -359.5, 8, 3.2, 0.6, { c: 'taxi-sign-board mass' });
B('neonGold', 116, 2.2, -359.1, 7, 0.9, 0.15, { heavy: true, c: 'taxi-sign-gilt' });
AC(116, 1.6, -359.5, 8, 3.2, 0.6, 'taxi-sign', "{ kind: 'civic', vaultable: false }");
W(`  stats.taxi = 5;`);

// ---------- 12. PERIMETER FENCE (x 104..276, z -386..-532, 3 north gates) ----------
W(`  // ===== 12. PERIMETER FENCE (gates at stairs x 140/190/240) =====`);
const gateSpans = [[136, 144], [186, 194], [236, 244]];
const inGate = (x) => gateSpans.some(([a, b]) => x > a - 1 && x < b + 1);
for (let x = 104; x <= 276; x += 4) {
  if (!inGate(x)) {
    B('steel', x, 1.5, -386, 0.35, 3.0, 0.35, { c: `fence-N-post-${x}` });
    W(`  stats.fence++;`);
  }
  B('steel', x, 1.5, -532, 0.35, 3.0, 0.35, { c: `fence-S-post-${x}` });
  W(`  stats.fence++;`);
}
for (let z = -386; z <= -532; z += 4) {
  B('steel', 104, 1.5, z, 0.35, 3.0, 0.35, { c: `fence-W-post-${z}` });
  B('steel', 276, 1.5, z, 0.35, 3.0, 0.35, { c: `fence-E-post-${z}` });
  W(`  stats.fence += 2;`);
}
B('steel', 190, 2.6, -386, 172, 0.25, 0.25, { c: 'fence-N-rail-top' });
B('steel', 190, 0.6, -386, 172, 0.25, 0.25, { c: 'fence-N-rail-low' });
B('steel', 190, 2.6, -532, 172, 0.25, 0.25, { c: 'fence-S-rail-top' });
B('steel', 190, 0.6, -532, 172, 0.25, 0.25, { c: 'fence-S-rail-low' });
B('steel', 104, 2.6, -459, 0.25, 0.25, 146, { c: 'fence-W-rail-top' });
B('steel', 276, 2.6, -459, 0.25, 0.25, 146, { c: 'fence-E-rail-top' });
for (const [gx] of [[140], [190], [240]]) {
  B('marble', gx - 4.5, 1.75, -386, 1.0, 3.5, 1.0, { c: `gate-${gx}-pier-W mass` });
  B('marble', gx + 4.5, 1.75, -386, 1.0, 3.5, 1.0, { c: `gate-${gx}-pier-E mass` });
  AC(gx - 4.5, 1.75, -386, 1.0, 3.5, 1.0, `gate-${gx}-pier-W`, "{ kind: 'civic', vaultable: false }");
  AC(gx + 4.5, 1.75, -386, 1.0, 3.5, 1.0, `gate-${gx}-pier-E`, "{ kind: 'civic', vaultable: false }");
  B('neonCyan', gx, 3.9, -386, 10, 0.3, 0.3, { heavy: true, c: `gate-${gx}-lintel-light` });
}
AC(190, 1.5, -532, 172, 3.0, 0.5, 'fence-S-run', "{ kind: 'civic', vaultable: false }");
AC(104, 1.5, -459, 0.5, 3.0, 146, 'fence-W-run', "{ kind: 'civic', vaultable: false }");
AC(276, 1.5, -459, 0.5, 3.0, 146, 'fence-E-run', "{ kind: 'civic', vaultable: false }");
W(`  if (DETAIL >= 1) {`);
for (let x = 104.5; x <= 276; x += 0.9) {
  if (inGate(x)) continue;
  B('steel', x + J(0.05), 1.5, -386, 0.09, 2.2, 0.09, { heavy: true, c: `fence-N-picket-${Math.round(x * 10)}` });
}
for (let x = 104.5; x <= 276; x += 0.9) B('steel', x + J(0.05), 1.5, -532, 0.09, 2.2, 0.09, { heavy: true, c: `fence-S-picket-${Math.round(x * 10)}` });
W(`  }`);

// ---------- 13. TOTEMS + STRING LIGHTS ----------
W(`  // ===== 13. WAYFINDING TOTEMS + CANOPY STRING LIGHTS =====`);
for (let tIdx = 0; tIdx < 6; tIdx++) {
  const x = 120 + tIdx * 28, z = tIdx % 2 ? -408 : -528;
  B('marbleDark', x, 2.0, z, 1.4, 4.0, 0.8, { c: `totem-${tIdx}-monolith mass` });
  AC(x, 2.0, z, 1.4, 4.0, 0.8, `totem-${tIdx}`, "{ kind: 'civic', vaultable: false }");
  B('holoBlue', x, 2.8, z + 0.45, 1.0, 1.6, 0.1, { heavy: true, c: `totem-${tIdx}-face-N` });
  B('holoBlue', x, 2.8, z - 0.45, 1.0, 1.6, 0.1, { heavy: true, c: `totem-${tIdx}-face-S` });
  B('neonGold', x, 4.2, z, 1.4, 0.25, 0.8, { heavy: true, c: `totem-${tIdx}-cap` });
  W(`  stats.totems++;`);
}
W(`  if (DETAIL >= 1) {`);
for (let p = 0; p < 4; p++) {
  const pz = -420 - p * 30;
  for (let ix = 0; ix < 74; ix++) {
    const x = 116.5 + ix * 2.0;
    B('winGold', x + J(0.08), 5.35 + J(0.06), pz - 6.15, 0.22, 0.22, 0.22, { heavy: true, c: `string-P${p}-N-${ix}` });
    B('winGold', x + J(0.08), 5.35 + J(0.06), pz + 6.15, 0.22, 0.22, 0.22, { heavy: true, c: `string-P${p}-S-${ix}` });
  }
}
W(`  }`);

// ---------- FOOTER ----------
W(`  // Gameplay-distance silhouette: depot ridge lights + gate beacons (always on)`);
W(`  addBox(M.neonCyan, 190, 7.40, -420, 150.00, 0.40, 0.40); // ${tag('UD')} hero-canopy-ridge-P0`);
W(`  addBox(M.neonCyan, 190, 7.40, -480, 150.00, 0.40, 0.40); // ${tag('UD')} hero-canopy-ridge-P2`);
W(`  addBox(M.neonGold, 140, 4.60, -386, 10.00, 0.35, 0.35); // ${tag('UD')} hero-gate-140`);
W(`  addBox(M.neonGold, 190, 4.60, -386, 10.00, 0.35, 0.35); // ${tag('UD')} hero-gate-190`);
W(`  addBox(M.neonGold, 240, 4.60, -386, 10.00, 0.35, 0.35); // ${tag('UD')} hero-gate-240`);
W(`  if (DETAIL >= 1) {`);
W(`    animated.push((t) => { const on = (t % 2.4) < 2.0; for (let k = 0; k < flicker.length; k++) { const m = flicker[k]; if (m) m.isVisible = on || (k % 4 !== 0); } });`);
W(`  }`);
W(`  let udLastDetail = -2;`);
W(`  animated.push((t, dt, view, detail) => {`);
W(`    const d = (typeof detail === 'number') ? detail : ((view && typeof view.detail === 'number') ? view.detail : DETAIL);`);
W(`    if (d !== udLastDetail) {`);
W(`      udLastDetail = d;`);
W(`      const showHeavy = d >= 1;`);
W(`      for (let i = 0; i < heavyDetail.length; i++) heavyDetail[i].setEnabled(showHeavy);`);
W(`    }`);
W(`  });`);
W(`  stats.anchor = { x: 190, z: -460 };`);
W(`  } // end skip guard`);
W(`  void ROADS; void CIRCLES; void DISTRICTS; void BUILDING_ZONES;`);
W(`  void LANDMARKS; void getDistrictAt; void registerChunkMesh; void towers;`);
W(`  void getPotomacCenterZ; void getPotomacHalfWidth;`);
W(`  return {`);
W(`    ...stats,`);
W(`    heavy: heavyDetail.length,`);
W(`    setDetail(d) {`);
W(`      const showHeavy = d >= 1;`);
W(`      for (let i = 0; i < heavyDetail.length; i++) heavyDetail[i].setEnabled(showHeavy);`);
W(`    }`);
W(`  };`);
W(`}`);
W(``);

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outPath = path.join(repoRoot, 'games', 'gravegain3dD', 'megadetail', 'union-depot.js');
seed = SEED0;
writeFileSync(outPath, out.join('\n'));
const bytes = out.join('\n').length;
console.log(`wrote ${outPath} (${bytes} bytes, ${out.length} lines)`);


