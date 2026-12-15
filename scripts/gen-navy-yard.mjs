#!/usr/bin/env node
// GraveGain 3dD - Navy Yard megadetail emitter.
// Deterministic: mulberry32 seeded RNG, fixed SEED below. No Math.random, no Date.
// Run: `node scripts/gen-navy-yard.mjs` — emits games/_stream/gravegain3dD/megadetail/navy-yard.js
// and prints bytes written. Re-running yields a byte-identical file.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SEED = 28470119; // Anacostia charter day, 2847. Documented fixed seed.
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);
const R = (a, b) => a + rand() * (b - a);
const RI = (a, b) => Math.floor(a + rand() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const f2 = (n) => (Math.round(n * 100) / 100).toFixed(2);
const clampX = (v) => Math.max(-920, Math.min(920, v));
const clampZ = (v) => Math.max(-860, Math.min(860, v));

const BD = 3; // emit-time detail assumption: emit the full-detail module; runtime gates via heavyDetail.
const out = [];
let seq = 0;
const stats = { warehouse: 0, crane: 0, container: 0, fence: 0, floodlight: 0, hazard: 0, collider: 0, heavy: 0 };
const tag = (name) => 'NY-' + String(++seq).padStart(4, '0') + ' ' + name;
const L = (s) => out.push(s);
function box(mat, x, y, z, w, h, d, name, heavy) {
  x = clampX(x); z = clampZ(z);
  L('  ' + (heavy ? 'H(' : '') + 'addBox(M.' + mat + ', ' + f2(x) + ', ' + f2(y) + ', ' + f2(z) + ', ' + f2(w) + ', ' + f2(h) + ', ' + f2(d) + ')' + (heavy ? ')' : '') + '; // ' + tag(name));
  if (heavy) stats.heavy++;
}
function cyl(mat, x, y, z, dm, h, name, heavy, collide, meta) {
  x = clampX(x); z = clampZ(z);
  let s = 'addCyl(M.' + mat + ', ' + f2(x) + ', ' + f2(y) + ', ' + f2(z) + ', ' + f2(dm) + ', ' + f2(h);
  if (collide || meta) s += ', ' + (collide ? 'true' : 'false') + ', ' + (meta || '{}');
  s += ')';
  L('  ' + (heavy ? 'H(' : '') + s + (heavy ? ')' : '') + '; // ' + tag(name));
  if (heavy) stats.heavy++;
}
function sph(mat, x, y, z, rx, ry, rz, name, heavy) {
  x = clampX(x); z = clampZ(z);
  L('  ' + (heavy ? 'H(' : '') + 'addSphere(M.' + mat + ', ' + f2(x) + ', ' + f2(y) + ', ' + f2(z) + ', ' + f2(rx) + ', ' + f2(ry) + ', ' + f2(rz) + ')' + (heavy ? ')' : '') + '; // ' + tag(name));
  if (heavy) stats.heavy++;
}
function collider(x, y, z, w, h, d, kind, vaultable) {
  x = clampX(x); z = clampZ(z);
  L('  addAABBCollider(' + f2(x) + ', ' + f2(y) + ', ' + f2(z) + ', ' + f2(w) + ', ' + f2(h) + ', ' + f2(d) + ", { kind: '" + kind + "', vaultable: " + (vaultable ? 'true' : 'false') + ' }); // NY-COLLIDER');
  stats.collider++;
}

// ============ module header ============
L('// GraveGain 3dD - Navy Yard orbital-industrial megadetail (generated, deterministic).');
L('// SEED 28470119. KIT contract: entry buildNavyYard(api) takes the applyHyperDensity api object;');
L('// ONLY shared M.* materials; static instances via addBox/addCyl/addSphere (auto frozen,');
L('// unpickable, chunk-registered); seeded rand() stream only;');
L('// per-frame work pushed into animated[]; DETAIL flag gates heavy trim at build + runtime.');
L('export function buildNavyYard(api) {');
L("  const { scene, BABYLON, M, addBox, addCyl, addSphere, addDynBox, addDynCyl, addSurfaceBox, addAABBCollider,");
L('    ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, LANDMARKS,');
L('    getPotomacCenterZ, getPotomacHalfWidth, getDistrictAt,');
L('    rand, isWaterAt, isPointInAnyCircle, registerChunkMesh, towers = [], animated = [] } = api;');
L('  const BD = (api && typeof api.detail === \'number\') ? api.detail : 3;');
L('  const heavyDetail = [];');
L('  const H = (m) => { heavyDetail.push(m); return m; };');
L("  const stats = { warehouse: 0, crane: 0, container: 0, fence: 0, floodlight: 0, hazard: 0 };");

// ============ 1. WAREHOUSE ROWS (facade trim, dock doors, awnings) ============
L('');
L('  // ============ 1. WAREHOUSE SHELLS (orbital-industrial facades, SE blocks) ============');
const warehouseRows = [
  { z: -292, xs: [268, 332, 396, 460, 524] },
  { z: -398, xs: [300, 364, 428, 492, 556] },
];
const dockMats = ['armorDeck', 'blastPad', 'steel'];
for (let wi = 0; wi < 10; wi++) {
  const row = warehouseRows[wi < 5 ? 0 : 1];
  const wx = row.xs[wi % 5] + R(-3, 3);
  const wz = row.z + R(-3, 3);
  const ww = R(42, 50), wh = R(12, 15), wd = 26;
  const wallMat = pick(['concrete', 'concrete', 'brickNeo', 'pentagonWall']);
  box(wallMat, wx, wh / 2, wz, ww, wh, wd, 'warehouse-' + wi + ' massing-core', false);
  collider(wx, wh / 2, wz, ww, wh, wd, 'industrial', false);
  box('steel', wx, wh + 0.4, wz, ww + 1.2, 0.8, wd + 1.2, 'warehouse-' + wi + ' roof-cornice', false);
  box('marbleDark', wx, wh - 1.1, wz, ww + 0.6, 0.7, wd + 0.6, 'warehouse-' + wi + ' belt-course', false);
  const bays = 11;
  for (let b = 0; b < bays; b++) {
    const px = wx - ww / 2 + 2 + (b * (ww - 4)) / (bays - 1);
    box('steel', px, wh / 2, wz + wd / 2 + 0.15, 0.7, wh - 2, 0.3, 'warehouse-' + wi + ' pilaster-S-' + b, false);
    box('steel', px, wh / 2, wz - wd / 2 - 0.15, 0.7, wh - 2, 0.3, 'warehouse-' + wi + ' pilaster-N-' + b, false);
  }
  const doors = 6;
  for (let dd = 0; dd < doors; dd++) {
    const dx = wx - ww / 2 + 5 + (dd * (ww - 10)) / (doors - 1);
    box(pick(dockMats), dx, 2.6, wz + wd / 2 + 0.1, 4.2, 5.2, 0.25, 'warehouse-' + wi + ' dock-door-' + dd, false);
    box('concrete', dx, 0.5, wz + wd / 2 + 1.6, 4.6, 1.0, 2.6, 'warehouse-' + wi + ' dock-apron-' + dd, false);
    box('crosswalk', dx, 1.06, wz + wd / 2 + 1.6, 4.6, 0.08, 0.5, 'warehouse-' + wi + ' dock-edge-stripe-' + dd, false);
    stats.hazard++;
  }
  box('armorDeck', wx, wh - 3.4, wz + wd / 2 + 1.4, ww * 0.7, 0.35, 3.0, 'warehouse-' + wi + ' loading-awning', false);
  box('neonCyan', wx, wh - 1.9, wz + wd / 2 + 0.2, ww * 0.5, 0.9, 0.2, 'warehouse-' + wi + ' sign-band', true);
  box('neonOrange', wx - ww * 0.25, wh - 1.9, wz + wd / 2 + 0.2, 1.2, 0.9, 0.2, 'warehouse-' + wi + ' sign-tick', true);
  if (BD >= 1) {
    const vents = 3;
    for (let v = 0; v < vents; v++) {
      const vx = wx - ww / 4 + v * (ww / 4);
      cyl('steel', vx, wh + 1.6, wz + R(-6, 6), 1.4, 2.4, 'warehouse-' + wi + ' roof-vent-' + v, true);
    }
    sph('lampGlow', wx + ww / 2 - 1, wh + 1.2, wz + wd / 2 - 1, 0.5, 0.5, 0.5, 'warehouse-' + wi + ' corner-beacon', true);
  }
  stats.warehouse++;
}

// ============ 2. CONTAINER YARDS (stacks 1-3 high, colliders, H corner castings) ============
L('');
L('  // ============ 2. CONTAINER STACK YARDS (mag-drydock cargo rows) ============');
const yardOrigins = [
  { x: 620, z: -292 }, { x: 700, z: -292 }, { x: 780, z: -292 },
  { x: 640, z: -398 }, { x: 730, z: -398 }, { x: 815, z: -398 },
];
const boxMats = ['steel', 'armorDeck', 'blastPad', 'concrete', 'brickNeo', 'pentagonWall', 'neonGold'];
for (let yi = 0; yi < yardOrigins.length; yi++) {
  const yo = yardOrigins[yi];
  const cols = 20, rows = 13;
  for (let ci = 0; ci < cols; ci++) {
    for (let ri = 0; ri < rows; ri++) {
      const cx = clampX(yo.x + ci * 7.0 + R(-0.4, 0.4));
      const cz = clampZ(yo.z - 40 + ri * 6.6 + R(-0.4, 0.4));
      const levels = RI(1, 3);
      const cmat = pick(boxMats);
      for (let lv = 0; lv < levels; lv++) {
        box(cmat, cx, 1.35 + lv * 2.7, cz, 6.1, 2.6, 2.45, 'yard-' + yi + ' container-c' + ci + '-r' + ri + '-lv' + lv, false);
        stats.container++;
      }
      collider(cx, (levels * 2.7) / 2, cz, 6.1, levels * 2.7, 2.45, 'cargo', false);
      box('marbleDark', cx - 2.9, 1.35 + (levels - 1) * 2.7, cz, 0.3, 0.5, 2.45, 'yard-' + yi + ' corner-casting-W', true);
      box('marbleDark', cx + 2.9, 1.35 + (levels - 1) * 2.7, cz, 0.3, 0.5, 2.45, 'yard-' + yi + ' corner-casting-E', true);
    }
  }
}

// ============ 3. SECURITY FENCING (posts + panels + colliders, H top rails) ============
L('');
L('  // ============ 3. SECURITY FENCE LINES (yard + warehouse perimeters) ============');
function fenceRun(x0, z0, x1, z1, name) {
  const dx = x1 - x0, dz = z1 - z0;
  const len = Math.sqrt(dx * dx + dz * dz);
  const segs = Math.max(2, Math.round(len / 6));
  let prevX = x0, prevZ = z0;
  for (let s = 0; s < segs; s++) {
    const t = (s + 1) / segs;
    const nx = clampX(x0 + dx * t), nz = clampZ(z0 + dz * t);
    box('steel', nx, 1.5, nz, 0.28, 3.0, 0.28, name + ' post-' + s, false);
    stats.fence++;
    const mx = (prevX + nx) / 2, mz = (prevZ + nz) / 2;
    const segLen = Math.sqrt((nx - prevX) * (nx - prevX) + (nz - prevZ) * (nz - prevZ));
    const alongX = Math.abs(nx - prevX) >= Math.abs(nz - prevZ);
    const pw = alongX ? segLen : 0.1, pd = alongX ? 0.1 : segLen;
    box('concrete', mx, 1.4, mz, pw, 2.4, pd, name + ' mesh-panel-' + s, false);
    collider(mx, 1.4, mz, pw, 2.4, pd, 'fence', false);
    box('neonCyan', mx, 2.75, mz, pw, 0.14, pd, name + ' top-rail-' + s, true);
    prevX = nx; prevZ = nz;
  }
}
for (let yi = 0; yi < yardOrigins.length; yi++) {
  const yo = yardOrigins[yi];
  const x0 = yo.x - 8, x1 = yo.x + 19 * 7.0 + 8, z0 = yo.z - 48, z1 = yo.z - 40 + 12 * 6.6 + 8;
  fenceRun(x0, z0, x1, z0, 'yardfence-' + yi + '-N');
  fenceRun(x0, z1, x1, z1, 'yardfence-' + yi + '-S');
  fenceRun(x0, z0, x0, z1, 'yardfence-' + yi + '-W');
  fenceRun(x1, z0, x1, z1, 'yardfence-' + yi + '-E');
}
fenceRun(250, -262, 580, -262, 'perimeter-north-A');
fenceRun(250, -428, 580, -428, 'perimeter-south-B');
fenceRun(250, -428, 250, -262, 'perimeter-west-link');
fenceRun(880, -450, 880, -250, 'perimeter-east-quay');

// ============ 4. GANTRY CRANES (legs collide, rails + sleepers, H cables/beacons) ============
L('');
L('  // ============ 4. STATIC GANTRY CRANES (drydock lift frames) ============');
const craneSpots = [
  { x: 300, z: -345 }, { x: 380, z: -345 }, { x: 460, z: -345 }, { x: 540, z: -345 },
  { x: 660, z: -345 }, { x: 740, z: -345 }, { x: 820, z: -345 }, { x: 600, z: -250 },
];
for (let ci = 0; ci < craneSpots.length; ci++) {
  const cx = craneSpots[ci].x + R(-2, 2), cz = craneSpots[ci].z + R(-2, 2);
  const span = R(26, 32), legH = R(16, 19), topY = legH + 1.2;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const lx = cx + sx * span / 2, lz = cz + sz * 4;
      box('steel', lx, legH / 2, lz, 1.7, legH, 1.7, 'crane-' + ci + ' leg-' + sx + '-' + sz, false);
      collider(lx, legH / 2, lz, 1.7, legH, 1.7, 'industrial', false);
    }
  }
  box('armorDeck', cx, topY, cz, span + 3, 1.8, 2.2, 'crane-' + ci + ' crossbeam', false);
  collider(cx, topY, cz, span + 3, 1.8, 2.2, 'industrial', false);
  box('concrete', cx + R(-6, 6), topY - 1.6, cz, 3.2, 1.4, 2.0, 'crane-' + ci + ' trolley', false);
  box('glassDark', cx + span / 2 - 1, topY - 1.2, cz + 2.0, 2.6, 2.2, 2.0, 'crane-' + ci + ' operator-cab', false);
  box('steel', cx + R(-6, 6), topY - 6, cz, 4.4, 0.8, 1.6, 'crane-' + ci + ' spreader', false);
  for (const off of [-1.6, 1.6]) {
    box('marbleDark', cx + off, topY - 3.4, cz, 0.16, 5.6, 0.16, 'crane-' + ci + ' hoist-cable', true);
  }
  sph('lampGlow', cx - span / 2, topY + 1.4, cz, 0.55, 0.55, 0.55, 'crane-' + ci + ' beacon-W', true);
  sph('lampGlow', cx + span / 2, topY + 1.4, cz, 0.55, 0.55, 0.55, 'crane-' + ci + ' beacon-E', true);
  sph('neonOrange', cx, topY + 1.1, cz, 0.4, 0.4, 0.4, 'crane-' + ci + ' crown-lamp', true);
  for (const sz of [-4, 4]) {
    box('steel', cx, 0.25, cz + sz, span + 14, 0.5, 0.6, 'crane-' + ci + ' rail-' + sz, false);
  }
  const sleepers = 26;
  for (let s = 0; s < sleepers; s++) {
    const sx = cx - (span + 14) / 2 + 1 + (s * (span + 12)) / (sleepers - 1);
    box('concrete', sx, 0.12, cz, 1.1, 0.24, 10.4, 'crane-' + ci + ' sleeper-' + s, false);
  }
  stats.crane++;
}

// ============ 5. FLOODLIGHT POLES (pole colliders, H lamp heads) ============
L('');
L('  // ============ 5. FLOODLIGHT POLES (yard apron lighting) ============');
const poleSpots = [];
for (let i = 0; i < 60; i++) {
  poleSpots.push({ x: 255 + i * 10.6, z: i % 2 === 0 ? -258 : -432 });
}
for (let yi = 0; yi < yardOrigins.length; yi++) {
  const yo = yardOrigins[yi];
  for (let k = 0; k < 10; k++) {
    poleSpots.push({ x: yo.x - 8 + k * 15.4, z: k % 2 === 0 ? yo.z - 52 : yo.z + 44 });
  }
}
for (let pi = 0; pi < poleSpots.length; pi++) {
  const px = clampX(poleSpots[pi].x + R(-1, 1)), pz = clampZ(poleSpots[pi].z + R(-1, 1));
  cyl('steel', px, 6, pz, 0.55, 12, 'floodlight-' + pi + ' pole', false, true, { kind: 'industrial' });
  collider(px, 6, pz, 0.7, 12, 0.7, 'industrial', false);
  box('steel', px, 12.2, pz, 2.6, 0.5, 0.8, 'floodlight-' + pi + ' head-bar', false);
  sph('lampGlow', px - 0.8, 11.9, pz, 0.45, 0.45, 0.45, 'floodlight-' + pi + ' lamp-L', true);
  sph('lampGlow', px + 0.8, 11.9, pz, 0.45, 0.45, 0.45, 'floodlight-' + pi + ' lamp-R', true);
  box('neonGold', px, 12.55, pz, 2.6, 0.12, 0.8, 'floodlight-' + pi + ' glare-strip', true);
  stats.floodlight++;
}

// ============ 6. HAZARD STRIPE QUADS (ground decals, NO colliders) ============
L('');
L('  // ============ 6. HAZARD STRIPE GROUND QUADS (paint, no colliders) ============');
for (let wi = 0; wi < 10; wi++) {
  const row = warehouseRows[wi < 5 ? 0 : 1];
  const wx = row.xs[wi % 5], wz = row.z;
  for (let q = 0; q < 24; q++) {
    const qx = wx - 24 + q * 2.1;
    const hz = wz + 14.6 + (q % 2) * 0.9;
    box(q % 2 === 0 ? 'neonGold' : 'asphalt', qx, 0.08, hz, 1.1, 0.1, 0.7, 'dockstripe-wh' + wi + '-' + q, false);
    stats.hazard++;
  }
}
for (let ci = 0; ci < 90; ci++) {
  const qx = 250 + (ci * 7.13) % 630;
  for (const qz of [-270, -345, -420]) {
    box(ci % 2 === 0 ? 'crosswalk' : 'laneDash', qx, 0.07, qz + R(-1, 1), 2.4, 0.08, 0.55, 'crosswalk-stripe-' + ci, false);
    stats.hazard++;
  }
}
for (let qi = 0; qi < 900; qi++) {
  const qx = R(250, 880), qz = R(-450, -250);
  box(qi % 3 === 0 ? 'neonGold' : 'asphalt', qx, 0.06, qz, R(1.4, 2.6), 0.08, R(0.4, 0.7), 'yardscatter-' + qi, false);
  stats.hazard++;
}
if (BD >= 2) {
  for (let qi = 0; qi < 700; qi++) {
    const qx = R(250, 880), qz = R(-450, -250);
    box(qi % 2 === 0 ? 'laneDash' : 'sidewalk', qx, 0.05, qz, R(0.8, 1.6), 0.07, R(0.3, 0.5), 'yardedgedetail-' + qi, true);
    stats.hazard++;
  }
}

// ============ footer: DETAIL gating + return ============
L('');
L('  // ============ PER-FRAME HOOK (DETAIL gating for heavy trim) ============');
L('  let nyLastDetail = -2;');
L('  animated.push((t, dt, view, detail) => {');
L("    const d = (typeof detail === 'number') ? detail : ((view && typeof view.detail === 'number') ? view.detail : 3);");
L('    if (d !== nyLastDetail) {');
L('      nyLastDetail = d;');
L('      const show = d >= 1;');
L('      for (let i = 0; i < heavyDetail.length; i++) heavyDetail[i].setEnabled(show);');
L('    }');
L('  });');
L("  return { district: 'navyyard', structures: stats, heavy: heavyDetail.length };");
L('}');
L('');
L('export default buildNavyYard;');
L('');

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outPath = path.join(repoRoot, 'games', 'gravegain3dD', 'megadetail', 'navy-yard.js');
writeFileSync(outPath, out.join('\n'));
console.log('wrote ' + out.join('\n').length + ' bytes to ' + outPath + ' (' + seq + ' entries, seed ' + SEED + ')');

