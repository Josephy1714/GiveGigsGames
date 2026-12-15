#!/usr/bin/env node
// Generator for games/_stream/gravegain3dD/megadetail/kstreet-canyon.js
// K-Street neon arcology canyon dressing along the K-Street corridor reserve.
// Deterministic: mulberry32 with fixed seed 28470135. No Date/Math.random.
// Run: node scripts/gen-kstreet-canyon.mjs  (prints bytes written)
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SEED = 28470135;
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(SEED);
const R = (a, b) => a + rnd() * (b - a);
const pick = (arr) => arr[Math.floor(rnd() * arr.length) % arr.length];

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outPath = path.join(repoRoot, "games", "gravegain3dD", "megadetail", "kstreet-canyon.js");

const L = [];
let seq = 0;
const f = (v) => (Math.round(v * 100) / 100).toFixed(2);
// plain: addBox(...); heavy: H(addBox(...));
function bx(mat, x, y, z, w, h, d, note, heavy, tail) {
  const call = `addBox(M.${mat}, ${f(x)}, ${f(y)}, ${f(z)}, ${f(w)}, ${f(h)}, ${f(d)}${tail || ""})`;
  L.push(heavy ? `  H(${call}); // KS-${String(seq++).padStart(4, "0")} ${note}` : `  ${call}; // KS-${String(seq++).padStart(4, "0")} ${note}`);
}
function cy(mat, x, y, z, diam, h, note, heavy, tail) {
  const call = `addCyl(M.${mat}, ${f(x)}, ${f(y)}, ${f(z)}, ${f(diam)}, ${f(h)}${tail || ""})`;
  L.push(heavy ? `  H(${call}); // KS-${String(seq++).padStart(4, "0")} ${note}` : `  ${call}; // KS-${String(seq++).padStart(4, "0")} ${note}`);
}
function sp(mat, x, y, z, sx, sy, sz, note, heavy) {
  const call = `addSphere(M.${mat}, ${f(x)}, ${f(y)}, ${f(z)}, ${f(sx)}, ${f(sy)}, ${f(sz)})`;
  L.push(heavy ? `  H(${call}); // KS-${String(seq++).padStart(4, "0")} ${note}` : `  ${call}; // KS-${String(seq++).padStart(4, "0")} ${note}`);
}
function col(x, y, z, w, h, d, vaultable, note, heavy) {
  const call = `addAABBCollider(${f(x)}, ${f(y)}, ${f(z)}, ${f(w)}, ${f(h)}, ${f(d)}, { kind: 'arcade', vaultable: ${vaultable} })`;
  L.push(heavy ? `  H(${call}); // KS-${String(seq++).padStart(4, "0")} ${note}` : `  ${call}; // KS-${String(seq++).padStart(4, "0")} ${note}`);
}
function surf(x, y, z, w, h, d, note, heavy) {
  const call = `addSurfaceBox(${f(x)}, ${f(y)}, ${f(z)}, ${f(w)}, ${f(h)}, ${f(d)})`;
  L.push(heavy ? `  H(${call}); // KS-${String(seq++).padStart(4, "0")} ${note}` : `  ${call}; // KS-${String(seq++).padStart(4, "0")} ${note}`);
}

// ---- header ----
L.push(`// GraveGain 3dD - K-Street neon arcology canyon megadetail (generated, deterministic).`);
L.push(`// Seed ${SEED} (mulberry32). Corridor reserve z 478..508 south of the K-* tower belt`);
L.push(`// (K-W1, K-MID, K-C1-S, K-E1, K-E2, K-C-N, K-NE; towers start at z0 >= 512),`);
L.push(`// so every prop sits on street reserve/plaza, never inside tower volumes.`);
L.push(`// KIT contract: entry buildKStreetCanyon(api) takes the applyHyperDensity api object;`);
L.push(`// ONLY shared M.* materials; static instances via addBox/addCyl/addSphere (auto frozen,`);
L.push(`// unpickable, chunk-registered); seeded rand() stream only;`);
L.push(`// DETAIL gates heavy trim at build + runtime.`);
L.push(`export function buildKStreetCanyon(api) {`);
L.push(`  const { scene, BABYLON, M, addBox, addCyl, addSphere, addDynBox, addDynCyl, addSurfaceBox, addAABBCollider,`);
L.push(`    ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, LANDMARKS,`);
L.push(`    getPotomacCenterZ, getPotomacHalfWidth, getDistrictAt,`);
L.push(`    rand, isWaterAt, isPointInAnyCircle, registerChunkMesh, towers = [], animated = [] } = api;`);
L.push(`  const RR = () => rand();`);
L.push(`  const BD = (api && typeof api.detail === 'number') ? api.detail : 3;`);
L.push(`  const heavyDetail = [];`);
L.push(`  const H = (m) => { heavyDetail.push(m); return m; };`);
L.push(`  const stats = { colonnade: 0, signs: 0, canopies: 0, skybridges: 0, planters: 0, totems: 0, trim: 0, colliders: 0 };`);
L.push(`  void scene; void BABYLON; void addDynBox; void addDynCyl;`);
L.push(`  void ROADS; void CIRCLES; void DISTRICTS; void BUILDING_ZONES; void LANDMARKS;`);
L.push(`  void getPotomacCenterZ; void getPotomacHalfWidth; void getDistrictAt;`);
L.push(`  void isWaterAt; void isPointInAnyCircle; void registerChunkMesh; void towers; void RR; void BD;`);

// ---- corridor layout ----
// Street reserve rows: south colonnade z=483.5, north colonnade z=504.5, median z=494.
// Towers (K-* zones) start at z0 >= 512: props never enter tower volumes.
// Skybridges only where x falls inside a K-* zone x-range (visual tower-to-tower links).
const ZS = 483.5, ZN = 504.5, ZM = 494;
const X0 = -448, X1 = 756, STEP = 4;
const NEON = ["neonCyan", "neonGold", "neonPink", "neonGreen", "neonOrange", "neonPurple"];
const WIN = ["winCyan", "winGold", "winPink"];
const KXR = [[-408, -272], [-208, -80], [-32, 48], [144, 240], [336, 448], [384, 456], [544, 736]];
const inKX = (x) => KXR.some(([a, b]) => x >= a && x <= b);
const bays = [];
for (let x = X0; x <= X1; x += STEP) bays.push(Math.round(x * 100) / 100);

L.push(``);
L.push(`  // ============ 1. ARCADE COLUMN ROWS (both reserve edges, every bay) ============`);
for (const x of bays) {
  const jx = R(-0.35, 0.35);
  for (const [zc, side] of [[ZS, "S"], [ZN, "N"]]) {
    const z = zc + R(-0.2, 0.2);
    bx("concrete", x + jx, 0.4, z, 1.5, 0.8, 1.5, `col-${side} plinth`, false);
    col(x + jx, 3.6, z, 1.3, 7.2, 1.3, false, `col-${side} collider`);
    bx("marbleDark", x + jx, 4.4, z, 1.1, 7.2, 1.1, `col-${side} shaft`, false);
    for (const [ox, oz] of [[-0.62, 0], [0.62, 0], [0, -0.62], [0, 0.62]])
      bx("steel", x + jx + ox, 4.4, z + oz, 0.22, 7.2, 0.22, `col-${side} flute`, true);
    bx("marble", x + jx, 8.2, z, 1.7, 0.7, 1.7, `col-${side} capital`, false);
    bx(pick(NEON), x + jx, 7.75, z, 1.35, 0.28, 1.35, `col-${side} collar-glow`, true);
    bx(pick(WIN), x + jx, 9.0, z + (side === "S" ? 0.9 : -0.9), 0.9, 0.5, 0.18, `col-${side} keystone-lamp`, true);
  }
  // architrave beams spanning to next bay, both rows
  const xn = Math.round((x + STEP) * 100) / 100;
  if (xn <= X1) {
    const xm = (x + xn) / 2;
    bx("steel", xm, 8.85, ZS, STEP + 0.7, 0.9, 1.2, `architrave-S span`, false);
    bx("steel", xm, 8.85, ZN, STEP + 0.7, 0.9, 1.2, `architrave-N span`, false);
    bx(pick(NEON), xm, 8.32, ZS, STEP + 0.7, 0.18, 0.18, `architrave-S neon`, true);
    bx(pick(NEON), xm, 8.32, ZN, STEP + 0.7, 0.18, 0.18, `architrave-N neon`, true);
    bx(pick(WIN), xm, 9.45, ZS, 0.5, 0.3, 0.5, `architrave-S puck`, true);
    bx(pick(WIN), xm, 9.45, ZN, 0.5, 0.3, 0.5, `architrave-N puck`, true);
  }
}

L.push(``);
L.push(`  // ============ 2. HANGING SHOP SIGNS (alternate sides, every bay) ============`);
bays.forEach((x, i) => {
  const south = i % 2 === 0;
  const zc = south ? ZS : ZN;
  const dir = south ? 1 : -1; // arm reaches toward median
  const nm = pick(NEON);
  bx("steel", x, 7.6, zc + dir * 1.1, 0.24, 0.24, 2.4, `sign arm`, false);
  cy("steel", x - 0.8, 6.6, zc + dir * 2.1, 0.09, 2.0, `sign drop-rod-a`, false);
  cy("steel", x + 0.8, 6.6, zc + dir * 2.1, 0.09, 2.0, `sign drop-rod-b`, false);
  bx(nm, x, 5.4, zc + dir * 2.1, 2.6, 1.5, 0.35, `sign cabinet`, false);
  bx(pick(WIN), x, 5.4, zc + dir * 2.32, 2.2, 1.1, 0.1, `sign face-glow`, true);
  bx(nm, x, 6.3, zc + dir * 2.1, 2.7, 0.16, 0.4, `sign top-trim`, true);
  bx(nm, x, 4.5, zc + dir * 2.1, 2.7, 0.16, 0.4, `sign bottom-trim`, true);
});

L.push(``);
L.push(`  // ============ 3. CURB PLANTERS + SEATED FOLIAGE (median, every 2nd bay) ============`);
bays.forEach((x, i) => {
  if (i % 2 !== 0) return;
  const z = ZM + R(-0.6, 0.6);
  const w = R(3.0, 3.6);
  bx("marbleDark", x, 0.45, z, w, 0.9, 1.7, `planter box`, false);
  col(x, 0.45, z, w, 0.9, 1.7, true, `planter collider`);
  bx("concrete", x, 0.92, z, w - 0.3, 0.14, 1.4, `planter soil`, false);
  const nLeaf = 3 + (Math.floor(rnd() * 2) % 2); // 3..4 crowns
  for (let k = 0; k < nLeaf; k++) {
    const lx = x - w / 2 + 0.6 + (k * (w - 1.2)) / Math.max(1, nLeaf - 1) + R(-0.15, 0.15);
    const sy = R(1.1, 1.5), sx = R(1.0, 1.4);
    const soilTop = 0.99;
    const cyy = soilTop + sy * 0.15; // crown bottom buried below soil top, never floating
    sp(pick(["foliage", "foliage", "blossom"]), lx, cyy, z + R(-0.3, 0.3), sx, sy, R(1.0, 1.3), `planter crown`, false);
    cy("trunk", lx, soilTop + 0.25, z, 0.16, 0.5, `planter trunk`, false);
  }
  bx(pick(NEON), x, 0.18, z + 0.92, w, 0.14, 0.12, `planter toe-glow`, true);
  bx(pick(NEON), x, 0.18, z - 0.92, w, 0.14, 0.12, `planter toe-glow-b`, true);
});

L.push(``);
L.push(`  // ============ 4. CURB EDGING + GROUND PUCKS (every bay) ============`);
for (const x of bays) {
  bx("sidewalk", x, 0.12, ZS - 2.2, STEP + 0.2, 0.24, 1.6, `curb-S edging`, false);
  bx("sidewalk", x, 0.12, ZN + 2.2, STEP + 0.2, 0.24, 1.6, `curb-N edging`, false);
  bx(pick(NEON), x - 1, 0.1, ZM, 0.5, 0.2, 0.5, `median puck-a`, true);
  bx(pick(NEON), x + 1, 0.1, ZM, 0.5, 0.2, 0.5, `median puck-b`, true);
  bx(pick(WIN), x, 0.1, ZS - 1.1, 0.45, 0.2, 0.45, `curb-S puck`, true);
  bx(pick(WIN), x, 0.1, ZN + 1.1, 0.45, 0.2, 0.45, `curb-N puck`, true);
}

L.push(``);
L.push(`  // ============ 5. ENTRANCE CANOPIES + STEPS (every 8th bay, median plaza) ============`);
bays.forEach((x, i) => {
  if (i % 8 !== 3) return;
  const z = ZM + R(-1, 1);
  for (const px of [x - 2.6, x + 2.6]) {
    bx("steel", px, 2.1, z - 1.6, 0.35, 4.2, 0.35, `canopy post`, false);
    col(px, 2.1, z - 1.6, 0.5, 4.2, 0.5, false, `canopy post collider`);
    bx("steel", px, 2.1, z + 1.6, 0.35, 4.2, 0.35, `canopy post-b`, false);
    col(px, 2.1, z + 1.6, 0.5, 4.2, 0.5, false, `canopy post-b collider`);
  }
  bx("glassDark", x, 4.35, z, 6.4, 0.3, 4.6, `canopy slab`, false);
  bx(pick(NEON), x, 4.12, z - 2.32, 6.4, 0.22, 0.18, `canopy fascia`, true);
  bx(pick(NEON), x, 4.12, z + 2.32, 6.4, 0.22, 0.18, `canopy fascia-b`, true);
  bx(pick(WIN), x, 4.14, z, 5.6, 0.12, 3.6, `canopy under-glow`, true);
  // entry steps (walkable tops)
  bx("marbleDark", x, 0.2, z + 4.4, 5.2, 0.4, 1.4, `canopy step-1`, false);
  surf(x, 0.2, z + 4.4, 5.2, 0.4, 1.4, `canopy step-1 top`);
  col(x, 0.2, z + 4.4, 5.2, 0.4, 1.4, true, `canopy step-1 collider`);
  bx("marble", x, 0.55, z + 3.2, 5.2, 0.35, 1.2, `canopy step-2`, false);
  surf(x, 0.55, z + 3.2, 5.2, 0.35, 1.2, `canopy step-2 top`);
  col(x, 0.55, z + 3.2, 5.2, 0.35, 1.2, true, `canopy step-2 collider`);
});

L.push(``);
L.push(`  // ============ 6. METRO TOTEMS (every 10th bay, median) ============`);
bays.forEach((x, i) => {
  if (i % 10 !== 5) return;
  const z = ZM + R(-0.8, 0.8);
  bx("concrete", x, 0.3, z, 1.6, 0.6, 1.6, `totem base`, false);
  col(x, 0.3, z, 1.6, 0.6, 1.6, true, `totem base collider`);
  bx("steel", x, 3.0, z, 1.1, 5.4, 1.1, `totem pylon`, false);
  col(x, 3.0, z, 1.2, 5.4, 1.2, false, `totem pylon collider`);
  bx("holoBlue", x, 4.6, z, 1.3, 1.0, 1.3, `totem holo-band`, false);
  bx(pick(NEON), x, 5.85, z, 1.25, 0.3, 1.25, `totem cap`, true);
  sp("lampGlow", x, 6.3, z, 0.5, 0.5, 0.5, `totem beacon`, true);
  bx(pick(WIN), x, 1.6, z + 0.62, 0.8, 1.4, 0.12, `totem face-S`, true);
  bx(pick(WIN), x, 1.6, z - 0.62, 0.8, 1.4, 0.12, `totem face-N`, true);
});

L.push(``);
L.push(`  // ============ 7. SKYBRIDGE TRIM BANDS (K-* aligned bays only, high above street) ============`);
bays.forEach((x, i) => {
  if (i % 6 !== 0 || !inKX(x)) return;
  const y = 21 + (i % 3) * 2.5;
  bx("concrete", x, y, ZM, 4.6, 1.6, ZN - ZS + 2.0, `skybridge deck`, false, `, 0, true, { kind: 'bridge', vaultable: false }`);
  bx("steel", x - 2.1, y + 1.2, ZM, 0.35, 1.4, ZN - ZS + 2.0, `skybridge rail-W`, false);
  bx("steel", x + 2.1, y + 1.2, ZM, 0.35, 1.4, ZN - ZS + 2.0, `skybridge rail-E`, false);
  bx(pick(NEON), x, y - 0.95, ZS - 0.6, 4.6, 0.3, 0.3, `skybridge trim-S`, true);
  bx(pick(NEON), x, y - 0.95, ZN + 0.6, 4.6, 0.3, 0.3, `skybridge trim-N`, true);
  bx(pick(WIN), x - 2.1, y + 2.0, ZM, 0.25, 0.25, ZN - ZS + 2.0, `skybridge rail-glow-W`, true);
  bx(pick(WIN), x + 2.1, y + 2.0, ZM, 0.25, 0.25, ZN - ZS + 2.0, `skybridge rail-glow-E`, true);
  cy("steel", x - 1.5, y + 4.0, ZS - 0.6, 0.18, 6.0, `skybridge hanger-S`, true);
  cy("steel", x + 1.5, y + 4.0, ZN + 0.6, 0.18, 6.0, `skybridge hanger-N`, true);
});

L.push(``);
L.push(`  // ============ 8. OVERHEAD CATENARY BANDS (every 4th bay) ============`);
bays.forEach((x, i) => {
  if (i % 4 !== 1) return;
  const y = R(11.5, 13.5);
  const nm = pick(NEON);
  bx("steel", x, y + 0.8, ZM, 0.3, 0.3, ZN - ZS, `catenary crossbar`, false);
  bx(nm, x, y, ZM, 0.22, 0.22, ZN - ZS, `catenary band`, true);
  for (const dz of [-4, 0, 4]) {
    sp(pick(WIN), x + R(-0.3, 0.3), y - 0.5, ZM + dz, 0.4, 0.4, 0.4, `catenary droplet`, true);
    cy("steel", x, y - 0.2, ZM + dz, 0.06, 0.7, `catenary drop-wire`, true);
  }
});

// ---- footer: stats, DETAIL gating, return ----
L.push(``);
L.push(`  // ============ PER-FRAME HOOKS (holo pulse + DETAIL gating) ============`);
L.push(`  const pulseMats = [M.holoBlue, M.lampGlow, M.neonCyan];`);
L.push(`  void pulseMats;`);
L.push(`  let ksLastDetail = -2;`);
L.push(`  animated.push((t, dt, view, detail) => {`);
L.push(`    void t; void dt; void view;`);
L.push(`    const d = (typeof detail === 'number') ? detail : ((view && typeof view.detail === 'number') ? view.detail : 3);`);
L.push(`    if (d !== ksLastDetail) {`);
L.push(`      ksLastDetail = d;`);
L.push(`      const show = d >= 1;`);
L.push(`      for (let i = 0; i < heavyDetail.length; i++) heavyDetail[i].setEnabled(show);`);
L.push(`    }`);
L.push(`  });`);
L.push(`  stats.colonnade = ${bays.length * 2};`);
L.push(`  stats.signs = ${bays.length};`);
L.push(`  stats.canopies = ${Math.floor(bays.length / 8)};`);
L.push(`  stats.skybridges = 'K-aligned';`);
L.push(`  stats.planters = ${Math.ceil(bays.length / 2)};`);
L.push(`  stats.totems = ${Math.floor(bays.length / 10)};`);
L.push(`  stats.trim = heavyDetail.length;`);
L.push(`  stats.colliders = 'see-MM-COLLIDER-lines';`);
L.push(`  return { district: 'kstreet', structures: stats, heavy: heavyDetail.length };`);
L.push(`}`);
L.push(``);
L.push(`export default buildKStreetCanyon;`);
L.push(``);

const body = L.join("\n");
writeFileSync(outPath, body, "utf8");
console.log(`wrote ${outPath} (${body.length} bytes, ${seq} KS items, seed ${SEED})`);
