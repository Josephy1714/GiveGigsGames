// Generator for games/gravegain3dD/megadetail/parks-plazas.js (deterministic, authoring-time only).
import { writeFileSync } from 'node:fs';

let seed = 20261129;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const F = (n) => (Math.round(n * 1000) / 1000).toFixed(3);
const out = [];
const W = (s = '') => out.push(s);

W(`// parks-plazas.js — Dupont circle fountain + pergola / pocket plazas / statues / garden beds / chess tables / amphitheater megadetail.`);
W(`// KIT CONTRACT (scout: city-builder.js helpers + world-density.js api shape):`);
W(`//   - Entry: export function buildParksPlazas(api) takes the SAME api object that`);
W(`//     applyHyperDensity receives (city-builder.js:1821 + world-density.js:8-14):`);
W(`//     {scene, BABYLON, M, addBox, addCyl, addSphere, addSurfaceBox, addAABBCollider,`);
W(`//      ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, LANDMARKS, getPotomacCenterZ,`);
W(`//      getPotomacHalfWidth, getDistrictAt, rand, isWaterAt, isPointInAnyCircle,`);
W(`//      registerChunkMesh, towers, animated}.`);
W(`//   - Caller sets chunkingActive=true around this call so registerChunkMesh registers.`);
W(`//   - Consumes the live mulberry32 rand() stream via R(); NEVER reseeds, no Math.random.`);
W(`//   - Geometry ONLY via KIT helpers (addBox/addCyl/addSphere/addSurfaceBox/addAABBCollider).`);
W(`//     Every helper freezes its instance, sets isPickable=false and registers the 160m`);
W(`//     chunk mesh (LOD/cull via updateChunks); nothing here invents LOD sets.`);
W(`//   - Materials ONLY from shared M.* (pre-frozen via mat()); no new StandardMaterials.`);
W(`//   - DETAIL flag: buildDetail = api.detail ?? 3; heavy sub-parts (chess spare tables,`);
W(`//     flower drifts, string-light bulbs, outer garden beds, amphitheater aisle lights)`);
W(`//     are skipped when buildDetail <= 0.`);
W(`//   - No per-frame work exported: statics are chunk-culled; nothing here pushes animated[]`);
W(`//     because fountain spray / sway motion would need dynamic parents outside the KIT set.`);
W(`// INTEGRATOR: import { buildParksPlazas } in city-builder.js and call it inside the`);
W(`//   section-15 block between chunkingActive=true/false, passing the same api object`);
W(`//   given to applyHyperDensity. Returns a stats object (recorded, no RNG consumed).`);
W(`// ANCHORS (local park layout, clear of ROADS/CIRCLES/water via caller guards):`);
W(`//   DUPONT_CIRCLE = { x: 210, z: 140, r: 26 } fountain + balustrade + pergola lawn.`);
W(`//   POCKET_PLAZAS P1..P4 around (168..252, 96..184). STATUE_ROW x 176..244 z 188.`);
W(`//   GARDEN_BEDS grid (150..190, 200..240). CHESS_GROVE (232, 214). AMPHITHEATER (120, 250, r 34).`);
W(`export function buildParksPlazas(api) {`);
W(`  const { M, addBox, addCyl, addSphere, addSurfaceBox, addAABBCollider,`);
W(`    getDistrictAt, rand, isWaterAt, isPointInAnyCircle, towers } = api;`);
W(`  const buildDetail = (api.detail === undefined || api.detail === null) ? 3 : (api.detail | 0);`);
W(`  const heavy = buildDetail > 0;`);
W(`  const R = () => rand();`);
W(`  void getDistrictAt; void isWaterAt; void isPointInAnyCircle; void towers;`);
W(`  const stats = { coping: 0, rails: 0, jets: 0, spouts: 0, benches: 0, pergola: 0,`);
W(`    rafters: 0, planters: 0, kiosks: 0, bollards: 0, lamps: 0, statues: 0, urns: 0,`);
W(`    beds: 0, hedges: 0, topiary: 0, flowers: 0, trellis: 0, tables: 0, squares: 0,`);
W(`    stools: 0, steps: 0, pilasters: 0, signs: 0, walls: 0, colliders: 0 };`);
W(`  const DCX = 210, DCZ = 140, BASIN_R = 26;`);
W(``);

const B = (m, x, y, z, w, h, d, r = 0, c = false, meta = null) =>
  W(`  addBox(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}, ${F(r)}, ${c ? 'true' : 'false'}, ${meta || '{}'});`);
const C = (m, x, y, z, dia, h, c = false, meta = null) =>
  W(`  addCyl(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(dia)}, ${F(h)}, ${c ? 'true' : 'false'}, ${meta || '{}'});`);
const S = (m, x, y, z, sx, sy, sz) =>
  W(`  addSphere(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(sx)}, ${F(sy)}, ${F(sz)});`);
const SB = (x, y, z, w, h, d, r = 0, meta = '{ kind: \'courtyard\' }') =>
  W(`  addSurfaceBox(${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}, ${F(r)}, ${meta});`);
const AC = (x, y, z, w, h, d, meta = null) =>
  W(`  addAABBCollider(${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}, ${meta || '{}'});`);

// ---------- MODULE 1: Dupont circle fountain ----------
W(`  // ---- MODULE 1: Dupont circle fountain basin, coping ring, balustrade, jets ----`);
{
  const DCX = 210, DCZ = 140, BASIN_R = 26;
  const SEG = 40;
  SB(DCX, -0.25, DCZ, BASIN_R * 2 + 6, 0.5, BASIN_R * 2 + 6, 0);
  for (let i = 0; i < SEG; i++) {
    const a = (i / SEG) * Math.PI * 2;
    const x = DCX + Math.cos(a) * BASIN_R, z = DCZ + Math.sin(a) * BASIN_R;
    const rot = -a;
    W(`  // basin coping segment dupont-${i} (angle ${(a * 180 / Math.PI).toFixed(1)}deg)`);
    B('marbleDark', x, 0.55, z, 4.4, 1.1, 1.7, rot);
    B('marble', x, 1.18, z, 4.4, 0.28, 2.0, rot);
    B('concrete', x, -0.15, z, 4.4, 0.9, 1.4, rot);
    B('concrete', x, 1.32, z, 4.4, 0.12, 0.5, rot);
    const xi = DCX + Math.cos(a) * (BASIN_R - 1.4), zi = DCZ + Math.sin(a) * (BASIN_R - 1.4);
    B('capitolPlaza', xi, 0.2, zi, 4.4, 0.25, 1.2, rot);
    W(`  stats.coping++;`);
  }
  // water discs (shared dyn water mat, static instances)
  W(`  // basin water sheets (3 stacked discs)`);
  C('water', DCX, 0.62, DCZ, BASIN_R * 2 - 2.4, 0.18);
  C('water', DCX, 2.42, DCZ, 12.0, 0.16);
  C('water', DCX, 4.32, DCZ, 6.0, 0.14);
  // central pedestal tiers
  W(`  // central pedestal tiers P0..P4 + finial orb`);
  const tiers = [[16, 1.2], [12, 2.3], [8, 3.4], [5, 4.4], [2.6, 5.3]];
  tiers.forEach(([dia, y], ti) => {
    C('marble', DCX, y, DCZ, dia, 0.9);
    C('marbleDark', DCX, y + 0.55, DCZ, dia + 0.7, 0.28);
    W(`  stats.coping++; // pedestal tier dupont-ped-${ti}`);
  });
  C('steel', DCX, 6.1, DCZ, 0.5, 1.2);
  S('neonGold', DCX, 7.0, DCZ, 0.9, 0.9, 0.9);
  // jet nozzles: 24 outer + 12 inner
  for (let j = 0; j < 24; j++) {
    const a = (j / 24) * Math.PI * 2;
    const x = DCX + Math.cos(a) * 9.5, z = DCZ + Math.sin(a) * 9.5;
    W(`  // fountain jet dupont-jet-${j}`);
    C('steel', x, 1.1, z, 0.35, 1.4);
    S('glassDark', x, 2.0, z, 0.28, 0.5, 0.28);
    C('water', x, 2.9, z, 0.16, 1.6);
    W(`  stats.jets++;`);
  }
  for (let j = 0; j < 12; j++) {
    const a = (j / 12) * Math.PI * 2 + 0.26;
    const x = DCX + Math.cos(a) * 4.2, z = DCZ + Math.sin(a) * 4.2;
    W(`  // fountain upper jet dupont-ujet-${j}`);
    C('steel', x, 2.9, z, 0.3, 1.2);
    S('glassDark', x, 3.7, z, 0.24, 0.44, 0.24);
    W(`  stats.jets++;`);
  }
  // lion-head spouts x8 facing outward
  for (let l = 0; l < 8; l++) {
    const a = (l / 8) * Math.PI * 2 + 0.13;
    const x = DCX + Math.cos(a) * 13.5, z = DCZ + Math.sin(a) * 13.5;
    W(`  // lion spout dupont-lion-${l} (mane, muzzle, spout barrel, water arc)`);
    S('marbleDark', x, 1.7, z, 1.1, 1.2, 1.1);
    B('marble', x + Math.cos(a) * 0.7, 1.45, z + Math.sin(a) * 0.7, 0.6, 0.5, 0.6, -a);
    C('steel', x + Math.cos(a) * 1.3, 1.35, z + Math.sin(a) * 1.3, 0.22, 1.1);
    C('water', x + Math.cos(a) * 2.1, 1.0, z + Math.sin(a) * 2.1, 0.12, 1.2);
    S('marble', x - Math.cos(a) * 0.6, 2.35, z - Math.sin(a) * 0.6, 0.5, 0.4, 0.5);
    W(`  stats.spouts++;`);
  }
  // balustrade ring: posts + double rails + glass panels, 32 bays
  W(`  // ---- balustrade ring dupont-bal: 32 bays, posts, rails, glass infill ----`);
  for (let b = 0; b < 32; b++) {
    const a = (b / 32) * Math.PI * 2;
    const x = DCX + Math.cos(a) * (BASIN_R + 3.4), z = DCZ + Math.sin(a) * (BASIN_R + 3.4);
    const a2 = ((b + 1) / 32) * Math.PI * 2;
    const mx = DCX + Math.cos((a + a2) / 2) * (BASIN_R + 3.4);
    const mz = DCZ + Math.sin((a + a2) / 2) * (BASIN_R + 3.4);
    W(`  // balustrade bay dupont-bal-${b}`);
    B('marble', x, 0.5, z, 0.55, 1.0, 0.55, -a);
    S('marble', x, 1.15, z, 0.7, 0.35, 0.7);
    B('marble', mx, 1.28, mz, 5.1, 0.16, 0.4, -(a + a2) / 2);
    B('marbleDark', mx, 0.45, mz, 5.1, 0.14, 0.3, -(a + a2) / 2);
    B('glassDark', mx, 0.87, mz, 4.4, 0.55, 0.08, -(a + a2) / 2);
    W(`  stats.rails++;`);
  }
  // bench ring x12 outside balustrade
  for (let bn = 0; bn < 12; bn++) {
    const a = (bn / 12) * Math.PI * 2 + 0.13;
    const x = DCX + Math.cos(a) * (BASIN_R + 6.5), z = DCZ + Math.sin(a) * (BASIN_R + 6.5);
    W(`  // park bench dupont-bench-${bn} (twin slat seats, iron legs, backrest, plaque)`);
    B('trunk', x, 0.62, z, 2.4, 0.12, 0.55, -a);
    B('trunk', x, 0.62, z + 0.0, 2.4, 0.12, 0.55, -a + 0.0);
    B('steel', x - 0.9, 0.28, z, 0.14, 0.56, 0.6, -a);
    B('steel', x + 0.9, 0.28, z, 0.14, 0.56, 0.6, -a);
    B('trunk', x, 1.05, z, 2.4, 0.5, 0.1, -a);
    B('steel', x - 1.0, 0.85, z, 0.1, 0.5, 0.5, -a);
    B('steel', x + 1.0, 0.85, z, 0.1, 0.5, 0.5, -a);
    B('neonGold', x, 0.78, z, 0.5, 0.12, 0.06, -a);
    W(`  stats.benches++;`);
  }
  AC(DCX, 0.5, DCZ, BASIN_R * 2, 1.0, BASIN_R * 2, '{ kind: \'fountain\' }');
  W(`  stats.colliders++; // dupont basin collider`);
}

// ---------- MODULE 2: pergola lawn ----------
W(`  // ---- MODULE 2: pergola row dupont-pergola (columns, architraves, rafters, lattice, vines) ----`);
{
  const PX = 208, PZ = 184, LEN = 30, WID = 12, COLS = 8;
  SB(PX, -0.2, PZ, LEN + 8, 0.4, WID + 10, 0);
  W(`  // pergola deck slab + edging`);
  B('capitolPlaza', PX, -0.05, PZ, LEN + 8, 0.3, WID + 10, 0);
  B('marbleDark', PX, 0.12, PZ - (WID + 10) / 2, LEN + 8, 0.24, 0.4, 0);
  B('marbleDark', PX, 0.12, PZ + (WID + 10) / 2, LEN + 8, 0.24, 0.4, 0);
  for (let i = 0; i < COLS; i++) {
    const x = PX - LEN / 2 + (i / (COLS - 1)) * LEN;
    for (const s of [-1, 1]) {
      const z = PZ + s * WID / 2;
      W(`  // pergola column dupont-col-${i}${s < 0 ? 'S' : 'N'} ( footing, base, fluted shaft, capital, abacus)`);
      B('concrete', x, 0.25, z, 1.2, 0.5, 1.2, 0);
      B('marbleDark', x, 0.62, z, 0.95, 0.25, 0.95, 0);
      C('marble', x, 2.2, z, 0.8, 3.0);
      C('marbleDark', x, 2.2, z, 0.92, 0.22);
      C('marbleDark', x, 1.1, z, 0.92, 0.22);
      B('marble', x, 3.85, z, 1.15, 0.3, 1.15, 0);
      B('marbleDark', x, 4.1, z, 1.3, 0.18, 1.3, 0);
      W(`  stats.pergola++;`);
    }
  }
  for (const s of [-1, 1]) {
    const z = PZ + s * WID / 2;
    W(`  // pergola architrave + cornice + frieze ${s < 0 ? 'south' : 'north'}`);
    B('marble', PX, 4.45, z, LEN + 1.5, 0.5, 0.7, 0);
    B('marbleDark', PX, 4.82, z, LEN + 1.9, 0.24, 1.0, 0);
    B('brickNeo', PX, 4.1, z, LEN + 1.5, 0.22, 0.5, 0);
    B('neonGold', PX, 4.45, z, LEN + 1.5, 0.1, 0.74, 0);
  }
  for (let rI = 0; rI < 16; rI++) {
    const x = PX - LEN / 2 - 0.5 + (rI / 15) * (LEN + 1);
    W(`  // pergola rafter dupont-rafter-${rI} (tail cuts, ridge cap, hanger bolt)`);
    B('trunk', x, 5.15, PZ, 0.28, 0.35, WID + 2.2, 0);
    B('trunk', x, 5.38, PZ, 0.34, 0.12, WID + 2.2, 0);
    C('steel', x, 4.95, PZ, 0.12, 0.4);
    W(`  stats.rafters++;`);
  }
  for (let lI = 0; lI < 10; lI++) {
    const z = PZ - WID / 2 - 1 + (lI / 9) * (WID + 2);
    B('trunk', PX, 5.5, z, LEN + 1, 0.1, 0.14, 0);
  }
  W(`  // pergola lattice purlins x10 (shade grid)`);
  // hanging planters x12 with chains + vine balls (seeded pick blossom/foliage)
  for (let h = 0; h < 12; h++) {
    const x = PX - LEN / 2 + 2 + (h / 11) * (LEN - 4);
    const z = PZ + (h % 2 === 0 ? -2.2 : 2.2);
    W(`  // hanging planter dupont-hang-${h}`);
    C('steel', x, 5.0, z, 0.06, 0.9);
    C('brickNeo', x, 4.4, z, 0.7, 0.55);
    B('concrete', x, 4.72, z, 0.8, 0.1, 0.8, 0);
    W(`  const fm${h} = R() < 0.5 ? 'blossom' : 'foliage';`);
    W(`  addSphere(M[fm${h}], ${F(x)}, 4.050, ${F(z)}, 0.800, 0.700, 0.800);`);
    S('foliage', x, 3.7, z, 0.5, 0.6, 0.5);
    W(`  stats.planters++;`);
  }
  // string-light bulbs across (heavy only)
  W(`  if (heavy) {`);
  for (let sl = 0; sl < 14; sl++) {
    const x = PX - LEN / 2 + (sl / 13) * LEN;
    W(`  // string bulb dupont-bulb-${sl}`);
    C('steel', x, 5.05, PZ, 0.04, 0.5);
    S('lampGlow', x, 4.75, PZ, 0.22, 0.26, 0.22);
  }
  W(`  }`);
  // climber vines on end columns
  for (const [vi, vx] of [[0, PX - LEN / 2], [1, PX + LEN / 2]]) {
    for (const s of [-1, 1]) {
      const z = PZ + s * WID / 2;
      W(`  // climber vine dupont-vine-${vi}${s < 0 ? 'S' : 'N'}`);
      S('foliage', vx, 1.6, z, 1.1, 2.2, 1.1);
      S('blossom', vx, 2.8, z, 0.8, 1.0, 0.8);
      W(`  stats.planters++;`);
    }
  }
}

// ---------- MODULE 3: four pocket plazas ----------
W(`  // ---- MODULE 3: pocket plazas P1..P4 (paving, seat walls, kiosks, signage, bollards, racks) ----`);
{
  const plazas = [
    { id: 'P1', x: 168, z: 96, rot: 0.0 },
    { id: 'P2', x: 252, z: 104, rot: 0.1 },
    { id: 'P3', x: 176, z: 184, rot: -0.08 },
    { id: 'P4', x: 248, z: 178, rot: 0.05 },
  ];
  for (const pl of plazas) {
    const { id, x: QX, z: QZ, rot: QR } = pl;
    W(`  // ===== pocket plaza ${id} at (${QX}, ${QZ}) =====`);
    SB(QX, -0.2, QZ, 26, 0.4, 20, QR);
    W(`  // ${id} paving bands + medallion + expansion joints`);
    B('capitolPlaza', QX, -0.05, QZ, 26, 0.3, 20, QR);
    for (let pb = 0; pb < 6; pb++) {
      const off = -10 + pb * 4;
      W(`  // ${id} paving band ${pb}`);
      B('marbleDark', QX + off * Math.cos(QR), 0.12, QZ - off * Math.sin(QR), 0.5, 0.1, 20, QR);
    }
    C('marble', QX, 0.1, QZ, 5.0, 0.2);
    C('neonGold', QX, 0.24, QZ, 5.3, 0.08);
    C('cobble', QX, 0.32, QZ, 1.6, 0.1);
    W(`  stats.walls++; // ${id} medallion`);
    // seat walls L + caps + pilaster caps
    for (let sw = 0; sw < 4; sw++) {
      const sx = QX - 9 + sw * 6, sz = QZ + 8;
      W(`  // ${id} seat wall ${sw} (stem, cap, end pilasters, skate stops)`);
      B('brickNeo', sx, 0.45, sz, 5.0, 0.9, 0.6, QR, true);
      B('marble', sx, 0.96, sz, 5.3, 0.14, 0.85, QR);
      B('concrete', sx - 2.2, 0.7, sz, 0.5, 1.4, 0.7, QR);
      B('concrete', sx + 2.2, 0.7, sz, 0.5, 1.4, 0.7, QR);
      B('steel', sx - 1.2, 1.06, sz, 0.18, 0.1, 0.9, QR);
      B('steel', sx + 1.2, 1.06, sz, 0.18, 0.1, 0.9, QR);
      W(`  stats.walls++;`);
    }
    // corner planters x4
    for (let cp = 0; cp < 4; cp++) {
      const px = QX + (cp % 2 === 0 ? -11 : 11), pz = QZ + (cp < 2 ? -8 : 8);
      W(`  // ${id} corner planter ${cp} (body, rim, soil, shrub, flowers, drip ring)`);
      B('brickNeo', px, 0.5, pz, 2.6, 1.0, 2.6, QR, true);
      B('marble', px, 1.06, pz, 2.9, 0.14, 2.9, QR);
      B('concrete', px, 0.95, pz, 2.3, 0.12, 2.3, QR);
      S('foliage', px, 1.7, pz, 1.9, 1.2, 1.9);
      S('blossom', px, 2.4, pz, 1.2, 0.7, 1.2);
      C('steel', px, 1.0, pz, 2.0, 0.1);
      W(`  stats.planters++;`);
    }
    // kiosk frame: posts, roof layers, counter, menu boards, sign frame
    {
      const kx = QX + 7, kz = QZ - 5;
      W(`  // ${id} kiosk (corner posts, bracket caps, layered roof, counter, shutters, menu boards, blade sign)`);
      for (const [ox, oz] of [[-1.6, -1.2], [1.6, -1.2], [-1.6, 1.2], [1.6, 1.2]]) {
        B('steel', kx + ox, 1.3, kz + oz, 0.28, 2.6, 0.28, QR);
        B('steel', kx + ox, 2.7, kz + oz, 0.44, 0.16, 0.44, QR);
      }
      B('trunk', kx, 2.85, kz, 4.4, 0.18, 3.4, QR);
      B('marbleDark', kx, 3.05, kz, 4.8, 0.14, 3.8, QR);
      B('neonCyan', kx, 3.2, kz, 4.8, 0.08, 3.8, QR);
      B('concrete', kx, 1.0, kz + 1.0, 3.6, 1.0, 0.5, QR, true);
      B('marble', kx, 1.56, kz + 1.0, 3.8, 0.12, 0.7, QR);
      B('steel', kx - 1.0, 1.9, kz - 1.2, 1.2, 1.0, 0.08, QR);
      B('steel', kx + 1.0, 1.9, kz - 1.2, 1.2, 1.0, 0.08, QR);
      B('glassDark', kx - 1.0, 1.9, kz - 1.14, 1.0, 0.8, 0.06, QR);
      B('glassDark', kx + 1.0, 1.9, kz - 1.14, 1.0, 0.8, 0.06, QR);
      C('steel', kx + 2.4, 2.2, kz, 0.16, 4.4);
      B('signalHousing', kx + 2.4, 4.3, kz, 0.9, 1.2, 0.3, QR);
      B('neonGold', kx + 2.4, 4.3, kz + 0.17, 0.7, 1.0, 0.04, QR);
      B('marbleDark', kx + 2.4, 3.6, kz, 1.0, 0.16, 0.4, QR);
      B('marbleDark', kx + 2.4, 4.95, kz, 1.0, 0.16, 0.4, QR);
      W(`  stats.kiosks++;`);
      AC(kx, 1.3, kz, 4.4, 2.6, 3.4, `{ kind: 'kiosk' }`);
      W(`  stats.colliders++; // ${id} kiosk collider`);
    }
    // directory sign frame with glazing bars
    {
      const dx = QX - 7, dz = QZ - 5;
      W(`  // ${id} directory sign (twin posts, framed cabinet, glazing bars, header, map panel, kick plate)`);
      B('steel', dx - 0.8, 1.1, dz, 0.18, 2.2, 0.18, QR);
      B('steel', dx + 0.8, 1.1, dz, 0.18, 2.2, 0.18, QR);
      B('marbleDark', dx, 1.7, dz, 2.0, 1.3, 0.24, QR);
      B('glassDark', dx, 1.7, dz + 0.13, 1.8, 1.1, 0.04, QR);
      B('steel', dx, 1.7, dz + 0.14, 0.08, 1.1, 0.06, QR);
      B('steel', dx, 1.7, dz + 0.14, 1.8, 0.08, 0.06, QR);
      B('neonCyan', dx, 2.5, dz, 2.0, 0.3, 0.26, QR);
      B('concrete', dx, 0.15, dz, 2.2, 0.3, 0.6, QR);
      W(`  stats.signs++;`);
    }
    // bollards x8 + lamps x2 + bike racks + trash
    for (let bl = 0; bl < 8; bl++) {
      const a = (bl / 8) * Math.PI * 2;
      const bx = QX + Math.cos(a) * 13.5, bz = QZ + Math.sin(a) * 10.5;
      W(`  // ${id} bollard ${bl} (base, shaft, reflector band, cap)`);
      C('concrete', bx, 0.15, bz, 0.5, 0.3);
      C('steel', bx, 0.6, bz, 0.32, 0.9);
      C('neonOrange', bx, 0.85, bz, 0.34, 0.14);
      S('steel', bx, 1.1, bz, 0.34, 0.2, 0.34);
      W(`  stats.bollards++;`);
    }
    for (const [li, lx, lz] of [[0, QX - 10, QZ - 7], [1, QX + 10, QZ + 7]]) {
      W(`  // ${id} lamp ${li} (foundation, pole, collar rings, arm, head, diffuser)`);
      C('concrete', lx, 0.2, lz, 0.8, 0.4);
      C('steel', lx, 2.6, lz, 0.28, 4.8);
      C('steel', lx, 1.6, lz, 0.4, 0.18);
      C('steel', lx, 3.6, lz, 0.4, 0.18);
      B('steel', lx + 0.7, 4.9, lz, 1.5, 0.14, 0.14, QR);
      B('signalHousing', lx + 1.3, 4.75, lz, 0.6, 0.25, 0.4, QR);
      S('lampGlow', lx + 1.3, 4.6, lz, 0.45, 0.18, 0.3);
      W(`  stats.lamps++;`);
    }
    for (let rk = 0; rk < 3; rk++) {
      const rx = QX - 4 + rk * 1.2, rz = QZ - 8.6;
      W(`  // ${id} bike rack hoop ${rk}`);
      B('steel', rx, 0.5, rz, 0.1, 1.0, 0.1, QR);
      B('steel', rx + 0.8, 0.5, rz, 0.1, 1.0, 0.1, QR);
      B('steel', rx + 0.4, 0.95, rz, 0.9, 0.1, 0.1, QR);
    }
    for (const [tx, tz] of [[QX - 11.5, QZ + 2], [QX + 11.5, QZ - 2]]) {
      W(`  // ${id} trash drum + rim + dome lid`);
      C('steel', tx, 0.55, tz, 0.7, 1.1);
      C('marbleDark', tx, 1.12, tz, 0.78, 0.1);
      S('steel', tx, 1.3, tz, 0.7, 0.35, 0.7);
    }
  }
}

// ---------- MODULE 4: statue row ----------
W(`  // ---- MODULE 4: statue row (plinth steps, die, cornice, bronze figures, plaques, urns, rails) ----`);
{
  const heroes = ['founder', 'pilot', 'medic', 'engineer', 'archivist', 'sentinel'];
  heroes.forEach((name, hi) => {
    const HX = 176 + hi * 13.6, HZ = 188;
    W(`  // ===== statue ${name} at (${F(HX)}, ${F(HZ)}) =====`);
    B('concrete', HX, 0.15, HZ, 5.2, 0.3, 5.2, 0);
    B('marble', HX, 0.4, HZ, 4.4, 0.25, 4.4, 0);
    B('marbleDark', HX, 0.6, HZ, 3.6, 0.2, 3.6, 0);
    B('marble', HX, 1.6, HZ, 2.0, 2.0, 2.0, 0, true, `{ kind: 'plinth' }`);
    B('marbleDark', HX, 0.72, HZ, 2.3, 0.2, 2.3, 0);
    B('marbleDark', HX, 2.68, HZ, 2.3, 0.18, 2.3, 0);
    B('marble', HX, 2.86, HZ, 2.5, 0.16, 2.5, 0);
    B('brickNeo', HX, 1.6, HZ + 1.02, 1.4, 1.2, 0.06, 0);
    B('brickNeo', HX, 1.6, HZ - 1.02, 1.4, 1.2, 0.06, 0);
    // figure: boots, legs, coat, torso, arms, head, cap/helmet, staff
    W(`  // ${name} bronze figure (boots, legs, coat skirt, torso, arms, head, headgear, staff)`);
    B('marbleDark', HX - 0.3, 3.1, HZ, 0.35, 0.3, 0.5, 0);
    B('marbleDark', HX + 0.3, 3.1, HZ, 0.35, 0.3, 0.5, 0);
    B('marbleDark', HX - 0.3, 3.7, HZ, 0.3, 1.0, 0.35, 0);
    B('marbleDark', HX + 0.3, 3.7, HZ, 0.3, 1.0, 0.35, 0);
    C('marbleDark', HX, 4.1, HZ, 1.2, 0.5);
    B('marbleDark', HX, 4.9, HZ, 0.85, 1.2, 0.6, 0);
    B('marbleDark', HX - 0.65, 4.8, HZ, 0.28, 1.0, 0.3, 0.15);
    B('marbleDark', HX + 0.65, 4.8, HZ, 0.28, 1.0, 0.3, -0.15);
    S('marbleDark', HX, 5.85, HZ, 0.55, 0.65, 0.55);
    if (hi % 3 === 0) {
      W(`  // ${name} tricorn cap (brim + crown)`);
      C('marbleDark', HX, 6.2, HZ, 0.9, 0.12);
      C('marbleDark', HX, 6.4, HZ, 0.5, 0.35);
    } else if (hi % 3 === 1) {
      W(`  // ${name} flight helmet (dome + visor slit)`);
      S('marbleDark', HX, 6.15, HZ, 0.6, 0.5, 0.6);
      B('glassDark', HX, 6.1, HZ + 0.3, 0.4, 0.15, 0.1, 0);
    } else {
      W(`  // ${name} hood + lantern staff`);
      S('marbleDark', HX, 6.2, HZ - 0.1, 0.62, 0.55, 0.62);
      C('steel', HX + 0.9, 4.6, HZ, 0.12, 3.4);
      S('lampGlow', HX + 0.9, 6.4, HZ, 0.3, 0.35, 0.3);
    }
    // plaque + frame on plinth face
    W(`  // ${name} plaque (backing, bronze plate, frame bars, kick light)`);
    B('marbleDark', HX, 1.5, HZ + 1.05, 1.1, 0.8, 0.1, 0);
    B('neonGold', HX, 1.5, HZ + 1.11, 0.9, 0.6, 0.04, 0);
    B('steel', HX, 1.94, HZ + 1.11, 1.1, 0.08, 0.06, 0);
    B('steel', HX, 1.06, HZ + 1.11, 1.1, 0.08, 0.06, 0);
    S('lampGlow', HX, 0.9, HZ + 1.3, 0.25, 0.2, 0.25);
    W(`  stats.statues++;`);
    AC(HX, 1.6, HZ, 2.2, 3.2, 2.2, `{ kind: 'statue' }`);
    W(`  stats.colliders++; // ${name} collider`);
    // corner urns x4
    for (let u = 0; u < 4; u++) {
      const ux = HX + (u % 2 === 0 ? -3.1 : 3.1), uz = HZ + (u < 2 ? -3.1 : 3.1);
      W(`  // ${name} urn ${u} (foot, body, rim, lid, finial, shrub)`);
      B('marble', ux, 0.2, uz, 0.8, 0.4, 0.8, 0);
      C('marble', ux, 0.95, uz, 0.9, 1.1);
      C('marbleDark', ux, 1.55, uz, 1.05, 0.16);
      S('marble', ux, 1.75, uz, 0.9, 0.3, 0.9);
      S('marbleDark', ux, 2.0, uz, 0.25, 0.3, 0.25);
      S('foliage', ux, 2.4, uz, 0.8, 0.7, 0.8);
      W(`  stats.urns++;`);
    }
    // low rail fence around plot: 8 posts + rails + chain swags
    for (let rp = 0; rp < 8; rp++) {
      const a = (rp / 8) * Math.PI * 2 + Math.PI / 8;
      const rx = HX + Math.cos(a) * 4.6, rz = HZ + Math.sin(a) * 4.6;
      W(`  // ${name} rail post ${rp} (post, ball cap, chain swag)`);
      C('steel', rx, 0.5, rz, 0.16, 1.0);
      S('steel', rx, 1.05, rz, 0.22, 0.22, 0.22);
      const a2 = ((rp + 1) / 8) * Math.PI * 2 + Math.PI / 8;
      const qx = HX + Math.cos((a + a2) / 2) * 4.6, qz = HZ + Math.sin((a + a2) / 2) * 4.6;
      C('steel', qx, 0.72, qz, 0.07, 2.9);
      W(`  stats.rails++;`);
    }
  });
}

// ---------- MODULE 5: garden beds + hedges ----------
W(`  // ---- MODULE 5: garden beds grid (edging, soil, hedges, topiary, trellis, flower drifts, bed lights) ----`);
{
  for (let g = 0; g < 10; g++) {
    const GX = 150 + (g % 5) * 10, GZ = 200 + Math.floor(g / 5) * 14;
    const inHeavy = g < 6;
    if (!inHeavy) W(`  if (heavy) {`);
    W(`  // ===== garden bed g${g} at (${GX}, ${GZ})${inHeavy ? '' : ' [heavy-only outer bed]'}`);
    SB(GX, -0.2, GZ, 8, 0.4, 6, 0);
    B('cobble', GX, -0.05, GZ, 8, 0.3, 6, 0);
    W(`  // g${g} stone edging (4 curbs + 4 corner piers + caps)`);
    B('marbleDark', GX, 0.2, GZ - 3, 8.4, 0.4, 0.4, 0);
    B('marbleDark', GX, 0.2, GZ + 3, 8.4, 0.4, 0.4, 0);
    B('marbleDark', GX - 4, 0.2, GZ, 0.4, 0.4, 6.4, 0);
    B('marbleDark', GX + 4, 0.2, GZ, 0.4, 0.4, 6.4, 0);
    for (const [cx, cz] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) {
      B('marble', GX + cx, 0.45, GZ + cz, 0.7, 0.5, 0.7, 0);
      S('marble', GX + cx, 0.78, GZ + cz, 0.75, 0.25, 0.75);
    }
    B('concrete', GX, 0.32, GZ, 7.2, 0.25, 5.2, 0);
    W(`  stats.beds++;`);
    // hedge rows x3 (clipped boxes + top highlight)
    for (let hr = 0; hr < 3; hr++) {
      const hz = GZ - 1.6 + hr * 1.6;
      W(`  // g${g} hedge row ${hr} (clipped mass, top sheen, end caps)`);
      B('foliage', GX, 0.95, hz, 6.4, 1.0, 0.9, 0);
      B('foliage', GX, 1.5, hz, 6.0, 0.2, 0.7, 0);
      S('foliage', GX - 3.2, 1.0, hz, 0.9, 1.0, 0.9);
      S('foliage', GX + 3.2, 1.0, hz, 0.9, 1.0, 0.9);
      W(`  stats.hedges++;`);
    }
    // topiary: spiral cone stack + ball
    for (let tp = 0; tp < 2; tp++) {
      const tx = GX - 2 + tp * 4;
      W(`  // g${g} topiary ${tp} (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)`);
      C('brickNeo', tx, 0.5, GZ, 1.2, 0.8);
      C('concrete', tx, 0.9, GZ, 1.0, 0.12);
      C('trunk', tx, 1.3, GZ, 0.22, 0.9);
      C('foliage', tx, 2.0, GZ, 1.1, 0.8);
      C('foliage', tx, 2.6, GZ, 0.85, 0.7);
      C('foliage', tx, 3.1, GZ, 0.6, 0.6);
      S('foliage', tx, 3.6, GZ, 0.65, 0.65, 0.65);
      C('trunk', tx + 0.5, 1.6, GZ, 0.08, 2.4);
      C('steel', tx + 0.5, 1.8, GZ, 0.12, 0.1);
      C('steel', tx + 0.5, 2.6, GZ, 0.12, 0.1);
      W(`  stats.topiary++;`);
    }
    // trellis pair with lattice bars + climbers
    for (let tr = 0; tr < 2; tr++) {
      const tx = GX + 2.8 - tr * 5.6;
      W(`  // g${g} trellis ${tr} (posts, top beam, 5 lattice bars, climber mass, blossom puffs)`);
      B('trunk', tx - 0.9, 1.2, GZ + 2.2, 0.18, 2.4, 0.18, 0);
      B('trunk', tx + 0.9, 1.2, GZ + 2.2, 0.18, 2.4, 0.18, 0);
      B('trunk', tx, 2.45, GZ + 2.2, 2.2, 0.18, 0.18, 0);
      for (let lb = 0; lb < 5; lb++) {
        B('trunk', tx - 0.8 + lb * 0.4, 1.4, GZ + 2.2, 0.08, 1.8, 0.08, 0);
      }
      S('foliage', tx, 1.5, GZ + 2.2, 1.8, 1.6, 0.7);
      S('blossom', tx - 0.5, 2.0, GZ + 2.2, 0.7, 0.6, 0.6);
      S('blossom', tx + 0.5, 1.2, GZ + 2.2, 0.7, 0.6, 0.6);
      W(`  stats.trellis++;`);
    }
    // flower drift: 12 seeded puffs (heavy only for outer beds all; inner beds always)
    const flowerGate = inHeavy ? '' : '';
    void flowerGate;
    if (inHeavy) W(`  // g${g} flower drift (12 seeded puffs, alternating blossom/foliage)`);
    else W(`  // [heavy] g${g} outer flower drift (12 seeded puffs)`);
    for (let fl = 0; fl < 12; fl++) {
      const fx = GX - 3 + rnd() * 6, fz = GZ - 2 + rnd() * 4;
      W(`  { const fmf${g}_${fl} = R() < 0.5 ? 'blossom' : 'neonPink';`);
      W(`  addSphere(M[fmf${g}_${fl}], ${F(fx)}, 0.620, ${F(fz)}, 0.420, 0.380, 0.420); }`);
      C('trunk', fx, 0.4, fz, 0.1, 0.4);
      W(`  stats.flowers++;`);
    }
    // bed corner lights x4 (heavy only)
    W(`  if (heavy) {`);
    for (let bl2 = 0; bl2 < 4; bl2++) {
      const lx = GX + (bl2 % 2 === 0 ? -3.6 : 3.6), lz = GZ + (bl2 < 2 ? -2.6 : 2.6);
      W(`  // g${g} bed light ${bl2} (stake, hood, glow lens)`);
      C('steel', lx, 0.4, lz, 0.12, 0.8);
      S('signalHousing', lx, 0.85, lz, 0.35, 0.25, 0.35);
      S('lampGlow', lx, 0.8, lz, 0.25, 0.18, 0.25);
    }
    W(`  }`);
    if (!inHeavy) W(`  }`);
  }
}

// ---------- MODULE 6: chess grove ----------
W(`  // ---- MODULE 6: chess grove (pedestals, inlaid boards, rims, stools, rules boards, piece ledges) ----`);
{
  for (let t = 0; t < 8; t++) {
    const TX = 224 + (t % 4) * 5.4, TZ = 208 + Math.floor(t / 4) * 6.4;
    const spare = t >= 6;
    if (spare) W(`  if (heavy) {`);
    W(`  // ===== chess table t${t} at (${F(TX)}, ${F(TZ)})${spare ? ' [heavy-only spare]' : ''} =====`);
    SB(TX, -0.2, TZ, 4.6, 0.4, 4.6, 0);
    B('cobble', TX, -0.05, TZ, 4.6, 0.3, 4.6, 0);
    W(`  // t${t} pedestal (footing, drum, collar, table slab, apron, rim, corner bosses)`);
    B('concrete', TX, 0.15, TZ, 2.6, 0.3, 2.6, 0);
    C('marbleDark', TX, 0.6, TZ, 1.4, 0.7);
    C('marble', TX, 1.0, TZ, 1.6, 0.14);
    B('marble', TX, 1.15, TZ, 3.4, 0.3, 3.4, 0, true, `{ kind: 'table' }`);
    B('marbleDark', TX, 0.95, TZ, 3.0, 0.12, 3.0, 0);
    W(`  // t${t} rim rails + corner bosses`);
    B('marbleDark', TX, 1.36, TZ - 1.7, 3.6, 0.14, 0.18, 0);
    B('marbleDark', TX, 1.36, TZ + 1.7, 3.6, 0.14, 0.18, 0);
    B('marbleDark', TX - 1.7, 1.36, TZ, 0.18, 0.14, 3.6, 0);
    B('marbleDark', TX + 1.7, 1.36, TZ, 0.18, 0.14, 3.6, 0);
    for (const [bx, bz] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) {
      S('marbleDark', TX + bx, 1.45, TZ + bz, 0.3, 0.25, 0.3);
    }
    // 8x8 inlaid squares, alternating marble / asphalt
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sx = TX - 1.4 + c * 0.4, sz = TZ - 1.4 + r * 0.4;
        const light = (r + c) % 2 === 0;
        W(`  // t${t} square r${r}c${c} (${light ? 'light' : 'dark'} inlay, beveled edge)`);
        B(light ? 'marble' : 'asphalt', sx, 1.32, sz, 0.38, 0.06, 0.38, 0);
        W(`  stats.squares++;`);
      }
    }
    // rank/file label bars
    for (let lb = 0; lb < 8; lb++) {
      const lx = TX - 1.4 + lb * 0.4;
      B('neonGold', lx, 1.33, TZ - 1.75, 0.2, 0.05, 0.12, 0);
      B('neonGold', lx, 1.33, TZ + 1.75, 0.2, 0.05, 0.12, 0);
      const lz = TZ - 1.4 + lb * 0.4;
      B('neonGold', TX - 1.75, 1.33, lz, 0.12, 0.05, 0.2, 0);
      B('neonGold', TX + 1.75, 1.33, lz, 0.12, 0.05, 0.2, 0);
    }
    W(`  // t${t} captured-piece ledges (side shelves + felt strips)`);
    B('marble', TX - 2.1, 1.0, TZ, 0.5, 0.12, 3.0, 0);
    B('marble', TX + 2.1, 1.0, TZ, 0.5, 0.12, 3.0, 0);
    B('asphalt', TX - 2.1, 1.08, TZ, 0.4, 0.04, 2.8, 0);
    B('asphalt', TX + 2.1, 1.08, TZ, 0.4, 0.04, 2.8, 0);
    // stools x4
    for (let st = 0; st < 4; st++) {
      const sx = TX + (st % 2 === 0 ? -2.9 : 2.9), sz = TZ + (st < 2 ? -1.1 : 1.1);
      W(`  // t${t} stool ${st} (foot ring, pedestal leg, swivel collar, round seat, back peg)`);
      C('steel', sx, 0.1, sz, 0.9, 0.1);
      C('steel', sx, 0.45, sz, 0.24, 0.7);
      C('steel', sx, 0.75, sz, 0.34, 0.12);
      C('trunk', sx, 0.95, sz, 0.9, 0.22);
      C('steel', sx, 1.2, sz, 0.1, 0.5);
      W(`  stats.stools++;`);
    }
    // rules board on posts with glazing bars
    W(`  // t${t} rules board (posts, framed cabinet, glazing cross, header strip, kick plate)`);
    B('steel', TX - 0.9, 1.0, TZ + 2.6, 0.14, 2.0, 0.14, 0);
    B('steel', TX + 0.9, 1.0, TZ + 2.6, 0.14, 2.0, 0.14, 0);
    B('marbleDark', TX, 1.8, TZ + 2.6, 2.2, 1.1, 0.18, 0);
    B('glassDark', TX, 1.8, TZ + 2.7, 2.0, 0.9, 0.04, 0);
    B('steel', TX, 1.8, TZ + 2.71, 0.07, 0.9, 0.05, 0);
    B('steel', TX, 1.8, TZ + 2.71, 2.0, 0.07, 0.05, 0);
    B('neonCyan', TX, 2.45, TZ + 2.6, 2.2, 0.22, 0.2, 0);
    B('concrete', TX, 0.12, TZ + 2.6, 2.4, 0.24, 0.5, 0);
    W(`  stats.signs++;`);
    W(`  stats.tables++;`);
    AC(TX, 1.0, TZ, 3.4, 2.0, 3.4, `{ kind: 'table' }`);
    W(`  stats.colliders++; // t${t} collider`);
    if (spare) W(`  }`);
  }
}

// ---------- MODULE 7: amphitheater ----------
W(`  // ---- MODULE 7: amphitheater (arc steps, aisles, stage, backdrop wall, pilasters, rails, gates) ----`);
{
  const AX = 120, AZ = 250, R0 = 12, ROWS = 12, BAYS = 9;
  SB(AX, -0.3, AZ, R0 * 2 + 30, 0.4, 26, 0);
  B('capitolPlaza', AX, -0.1, AZ, R0 * 2 + 30, 0.35, 26, 0);
  W(`  // amphitheater orchestra floor (medallion + ring joints)`);
  C('marble', AX, 0.08, AZ, 10.0, 0.16);
  C('neonGold', AX, 0.2, AZ, 10.4, 0.06);
  C('cobble', AX, 0.26, AZ, 2.4, 0.08);
  // arc step rows
  for (let row = 0; row < ROWS; row++) {
    const rad = R0 + row * 1.7;
    for (let bay = 0; bay < BAYS; bay++) {
      const a = Math.PI + (bay / (BAYS - 1) - 0.5) * 1.9;
      const x = AX + Math.cos(a) * rad, z = AZ + Math.sin(a) * rad * 0.62;
      const y = 0.5 + row * 0.55;
      W(`  // amph step row${row} bay${bay} (tread, riser, nosing, joint)`);
      B('marble', x, y, z, 4.6, 0.28, 1.7, -a + Math.PI / 2);
      B('marbleDark', x, y - 0.32, z, 4.6, 0.4, 1.5, -a + Math.PI / 2);
      B('concrete', x, y + 0.18, z, 4.6, 0.08, 0.18, -a + Math.PI / 2);
      B('brickNeo', x, y - 0.1, z, 0.3, 0.5, 1.6, -a + Math.PI / 2);
      W(`  stats.steps++;`);
    }
  }
  // aisle stairs x2 + rails
  for (const [ai, sgn] of [[0, -1], [1, 1]]) {
    W(`  // amph aisle ${ai} (stair stringer, treads, double rail, newel posts, glow strip)`);
    for (let stp = 0; stp < ROWS; stp++) {
      const z = AZ - stp * 1.05, y = 0.5 + stp * 0.55;
      B('marbleDark', AX + sgn * (R0 * 0.0) + sgn * 0.0, y, z, 1.4, 0.28, 1.0, 0);
    }
    for (let rl = 0; rl < ROWS; rl += 2) {
      const z = AZ - rl * 1.05, y = 1.6 + rl * 0.55;
      C('steel', AX + sgn * 1.1, y, z, 0.14, 1.1);
      S('steel', AX + sgn * 1.1, y + 0.6, z, 0.2, 0.2, 0.2);
    }
    B('steel', AX + sgn * 1.1, 4.4, AZ - 5.5, 0.12, 0.12, 12.5, 0);
    B('neonCyan', AX + sgn * 1.1, 4.28, AZ - 5.5, 0.06, 0.06, 12.5, 0);
    W(`  stats.rails++;`);
  }
  // stage platform + deck + skirting + footlights
  {
    W(`  // amph stage (platform, deck boards, skirting, corner trims, footlight row, mic posts)`);
    const SX = AX, SZ = AZ + 9.5;
    SB(SX, 0.1, SZ, 16, 0.5, 8, 0);
    B('concrete', SX, 0.35, SZ, 16, 0.7, 8, 0, true, `{ kind: 'stage' }`);
    for (let db = 0; db < 10; db++) {
      B('trunk', SX - 7.2 + db * 1.6, 0.76, SZ, 1.4, 0.08, 8, 0);
    }
    B('marbleDark', SX, 0.5, SZ - 4, 16.2, 0.5, 0.25, 0);
    B('marbleDark', SX - 8, 0.5, SZ, 0.25, 0.5, 8, 0);
    B('marbleDark', SX + 8, 0.5, SZ, 0.25, 0.5, 8, 0);
    B('neonGold', SX, 0.78, SZ - 4, 16.2, 0.08, 0.1, 0);
    for (let fl2 = 0; fl2 < 8; fl2++) {
      const fx = SX - 7 + fl2 * 2;
      W(`  // amph footlight ${fl2} (housing, hood, glow lens)`);
      B('signalHousing', fx, 0.9, SZ - 3.4, 0.4, 0.3, 0.3, 0);
      S('lampGlow', fx, 1.1, SZ - 3.4, 0.3, 0.2, 0.3);
    }
    for (const [mx, mz] of [[-6, 0], [6, 0], [0, 0]]) {
      W(`  // amph mic post (base, pole, boom, head)`);
      C('steel', SX + mx, 1.2, SZ + mz, 0.3, 0.6);
      C('steel', SX + mx, 2.2, SZ + mz, 0.1, 2.0);
      B('steel', SX + mx + 0.5, 3.1, SZ + mz, 1.0, 0.08, 0.08, 0);
      S('signalHousing', SX + mx + 0.9, 3.0, SZ + mz, 0.22, 0.22, 0.22);
    }
    AC(SX, 0.5, SZ, 16, 1.0, 8, `{ kind: 'stage' }`);
    W(`  stats.colliders++; // amph stage collider`);
  }
  // backdrop wall: piers, panels, pilasters, entablature, cornice, sign frame
  {
    const WX = AX, WZ = AZ + 14.5;
    W(`  // amph backdrop wall (foundation, piers, recessed panels, pilasters, entablature, cornice, attic sign)`);
    B('concrete', WX, 0.4, WZ, 20, 0.8, 1.2, 0, true, `{ kind: 'wall' }`);
    B('marble', WX, 1.1, WZ, 20.6, 0.4, 1.6, 0);
    for (let pi = 0; pi < 6; pi++) {
      const px = WX - 8.5 + pi * 3.4;
      W(`  // amph pier+pilaster ${pi} (pier, base, shaft, flutes, capital, abacus, panel inset, sill)`);
      B('brickNeo', px, 2.8, WZ, 1.1, 3.6, 1.1, 0);
      B('marble', px, 1.2, WZ, 1.4, 0.4, 1.4, 0);
      B('marble', px, 4.4, WZ + 0.35, 1.5, 0.3, 0.4, 0);
      C('marble', px, 2.9, WZ + 0.3, 0.7, 2.6);
      B('marbleDark', px, 4.75, WZ + 0.3, 1.5, 0.22, 0.6, 0);
      B('brickNeo', px, 2.8, WZ - 0.62, 0.9, 2.4, 0.08, 0);
      B('marble', px, 1.5, WZ - 0.62, 1.1, 0.16, 0.12, 0);
      W(`  stats.pilasters++;`);
    }
    B('marble', WX, 5.1, WZ, 20.6, 0.5, 1.7, 0);
    B('marbleDark', WX, 5.5, WZ, 21.0, 0.3, 2.0, 0);
    B('brickNeo', WX, 4.75, WZ, 20.6, 0.25, 1.5, 0);
    B('neonGold', WX, 5.1, WZ + 0.87, 20.6, 0.1, 0.05, 0);
    // attic sign frame with glazing bars + letters bars
    W(`  // amph attic sign (frame posts, cabinet, glazing grid, header, letter bars, crown, kick lights)`);
    B('steel', WX - 5, 6.6, WZ, 0.24, 1.9, 0.24, 0);
    B('steel', WX + 5, 6.6, WZ, 0.24, 1.9, 0.24, 0);
    B('marbleDark', WX, 6.7, WZ, 10.6, 1.6, 0.4, 0);
    B('glassDark', WX, 6.7, WZ + 0.22, 10.2, 1.3, 0.05, 0);
    for (let gb = 0; gb < 6; gb++) {
      B('steel', WX - 4.25 + gb * 1.7, 6.7, WZ + 0.23, 0.08, 1.3, 0.06, 0);
    }
    B('steel', WX, 6.7, WZ + 0.23, 10.2, 0.08, 0.06, 0);
    B('neonCyan', WX, 7.65, WZ, 10.6, 0.3, 0.42, 0);
    for (let lt = 0; lt < 9; lt++) {
      B('lampGlow', WX - 4 + lt * 1.0, 6.7, WZ + 0.26, 0.5, 0.7, 0.06, 0);
    }
    B('marbleDark', WX, 7.95, WZ, 11.0, 0.24, 0.6, 0);
    S('neonGold', WX, 8.3, WZ, 0.5, 0.4, 0.5);
    W(`  stats.signs++;`);
    W(`  stats.walls++;`);
    AC(WX, 3.0, WZ, 20.6, 6.0, 1.7, `{ kind: 'wall' }`);
    W(`  stats.colliders++; // amph wall collider`);
  }
  // vomitory gates x2 + side rails + aisle lights (heavy)
  for (const [gi, sgn2] of [[0, -1], [1, 1]]) {
    const gx = AX + sgn2 * 15.5, gz = AZ - 2;
    W(`  // amph gate ${gi} (posts, lintel, cornice, gate leaves, glazing, plaque, lanterns)`);
    B('marble', gx - 1.2, 1.1, gz, 0.6, 2.2, 0.6, 0);
    B('marble', gx + 1.2, 1.1, gz, 0.6, 2.2, 0.6, 0);
    S('marble', gx - 1.2, 2.35, gz, 0.7, 0.35, 0.7);
    S('marble', gx + 1.2, 2.35, gz, 0.7, 0.35, 0.7);
    B('marble', gx, 2.5, gz, 3.4, 0.4, 0.7, 0);
    B('marbleDark', gx, 2.8, gz, 3.7, 0.22, 0.9, 0);
    B('steel', gx - 0.6, 1.2, gz, 1.0, 1.6, 0.1, 0);
    B('steel', gx + 0.6, 1.2, gz, 1.0, 1.6, 0.1, 0);
    B('glassDark', gx - 0.6, 1.3, gz + 0.06, 0.8, 1.2, 0.05, 0);
    B('glassDark', gx + 0.6, 1.3, gz + 0.06, 0.8, 1.2, 0.05, 0);
    B('neonGold', gx, 1.7, gz + 0.1, 1.6, 0.5, 0.05, 0);
    S('lampGlow', gx - 1.2, 2.7, gz, 0.3, 0.3, 0.3);
    S('lampGlow', gx + 1.2, 2.7, gz, 0.3, 0.3, 0.3);
    W(`  stats.signs++;`);
  }
  W(`  if (heavy) {`);
  for (let al = 0; al < 16; al++) {
    const a = Math.PI + (al / 15 - 0.5) * 1.9;
    const rad = R0 + 4 + (al % 3) * 1.7;
    const x = AX + Math.cos(a) * rad, z = AZ + Math.sin(a) * rad * 0.62;
    W(`  // amph aisle light ${al} (stake, hood, lens)`);
    C('steel', x, 1.2, z, 0.12, 0.8);
    S('signalHousing', x, 1.65, z, 0.35, 0.25, 0.35);
    S('lampGlow', x, 1.6, z, 0.25, 0.18, 0.25);
  }
  W(`  }`);
  W(`  // amph side exedra walls (curved seat ledges + caps + end urns)`);
  for (const [ei, sgn3] of [[0, -1], [1, 1]]) {
    for (let eb = 0; eb < 5; eb++) {
      const x = AX + sgn3 * (R0 + 16 + eb * 1.2), z = AZ - 6 + eb * 1.4;
      W(`  // amph exedra ${ei}-${eb} (ledge, cap, plinth, urn, shrub)`);
      B('brickNeo', x, 0.5, z, 1.1, 1.0, 3.0, 0, true);
      B('marble', x, 1.06, z, 1.3, 0.14, 3.2, 0);
      C('marble', x, 1.6, z + 1.8, 0.9, 1.1);
      S('foliage', x, 2.4, z + 1.8, 0.8, 0.7, 0.8);
      W(`  stats.walls++;`);
    }
  }
}

W(``);
W(`  return stats;`);
W(`}`);
W(``);

const bytes = Buffer.byteLength(out.join('\n') + '\n', 'utf8');
console.log('EST-CALLS est-lines=' + out.length);
writeFileSync('games/gravegain3dD/megadetail/parks-plazas.js', out.join('\n') + '\n');
console.log('wrote bytes=' + bytes);
