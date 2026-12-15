// scripts/gen-street-nav.mjs — Generator for games/_stream/gravegain3dD/megadetail/street-nav.js
// (deterministic, authoring-time only; run with: node scripts/gen-street-nav.mjs)
// SEED = 28470704 (mulberry32-style LCG below). Emitted geometry is derived from the
// live ROADS table imported from games/gravegain3dD/city-data.js, so the navigation
// layer always matches the world blueprint. Water clearance uses the same Potomac
// curve helpers (getPotomacCenterZ / getPotomacHalfWidth) plus the tidal basin and
// reflecting-pool rects: crosswalks, curb ramps, totems and gate arches are SKIPPED
// near water; flat road paint (dashes, arrows, studs) stays on bridge decks.
import { writeFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ROADS, WORLD_BOUNDS, DISTRICTS,
  getPotomacCenterZ, getPotomacHalfWidth, TIDAL_BASIN, REFLECTING_POOL,
} from '../games/gravegain3dD/city-data.js';

const SEED = 28470704;
let seed = SEED >>> 0;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outPath = path.join(repoRoot, 'games', 'gravegain3dD', 'megadetail', 'street-nav.js');

const F = (n) => (Math.round(n * 1000) / 1000).toFixed(3);
const clampX = (x) => Math.max(WORLD_BOUNDS.minX + 10, Math.min(WORLD_BOUNDS.maxX - 10, x));
const clampZ = (z) => Math.max(WORLD_BOUNDS.minZ + 10, Math.min(WORLD_BOUNDS.maxZ - 10, z));
const inBounds = (x, z) => x > WORLD_BOUNDS.minX + 8 && x < WORLD_BOUNDS.maxX - 8 &&
  z > WORLD_BOUNDS.minZ + 8 && z < WORLD_BOUNDS.maxZ - 8;

function isWater(x, z) {
  const potZ = getPotomacCenterZ(x);
  const potHW = getPotomacHalfWidth(x);
  if (Math.abs(z - potZ) < potHW + 3) return true;
  if (TIDAL_BASIN && Math.hypot(x - TIDAL_BASIN.x, z - TIDAL_BASIN.z) < TIDAL_BASIN.radius + 3) return true;
  if (REFLECTING_POOL && x > REFLECTING_POOL.x0 - 3 && x < REFLECTING_POOL.x1 + 3 &&
    z > REFLECTING_POOL.z0 - 3 && z < REFLECTING_POOL.z1 + 3) return true;
  return false;
}

const out = [];
const W = (s = '') => out.push(s);
let sn = 0;
const tag = () => 'SN-' + String(++sn).padStart(4, '0');

// Emitters: static KIT helper calls. H() wraps DETAIL-gated trim (no colliders inside H).
const B = (m, x, y, z, w, h, d, r = 0, c = false, meta = null, heavy = false) => {
  const call = `addBox(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}, ${F(r)}, ${c ? 'true' : 'false'}, ${meta || '{}'})`;
  W(heavy ? `  H(${call}); // ${tag()}` : `  ${call}; // ${tag()}`);
};
const C = (m, x, y, z, dia, h, c = false, meta = null, heavy = false) => {
  const call = `addCyl(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(dia)}, ${F(h)}, ${c ? 'true' : 'false'}, ${meta || '{}'})`;
  W(heavy ? `  H(${call}); // ${tag()}` : `  ${call}; // ${tag()}`);
};
const SB = (x, y, z, w, h, d, r = 0, meta = null) =>
  W(`  addSurfaceBox(${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}, ${F(r)}, ${meta || '{ kind: \'walk\' }'}); // ${tag()}`);
const AC = (x, y, z, w, h, d, meta) =>
  W(`  addAABBCollider(${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}, ${meta}); // ${tag()}`);

// ---------- road math (straight ROADS segments; points[0] -> points[1]) ----------
const seg = (r) => {
  const a = r.points ? r.points[0] : { x: r.x1, z: r.z1 };
  const b = r.points ? r.points[1] : { x: r.x2, z: r.z2 };
  const vx = b.x - a.x, vz = b.z - a.z;
  const len = Math.hypot(vx, vz);
  return { ax: a.x, az: a.z, ux: vx / len, uz: vz / len, len, heading: Math.atan2(vx, vz) };
};
const pointAt = (s, t) => ({ x: s.ax + s.ux * t, z: s.az + s.uz * t });

// Segment-segment intersection (excludes shared-endpoint touches between collinear
// continuations via dedupe on rounded coords).
function segIntersect(s1, s2) {
  const dx = s2.ax - s1.ax, dz = s2.az - s1.az;
  const denom = s1.ux * s2.uz - s1.uz * s2.ux;
  if (Math.abs(denom) < 1e-9) return null;
  const t = (dx * s2.uz - dz * s2.ux) / denom;
  const u = (dx * s1.uz - dz * s1.ux) / denom;
  if (t < -0.5 || t > s1.len + 0.5 || u < -0.5 || u > s2.len + 0.5) return null;
  return pointAt(s1, t);
}

// ---------- module header ----------
W(`// GraveGain 3dD - street-nav megadetail (generated, deterministic).`);
W(`// Citywide navigation layer driven by the ROADS table (city-data.js): crosswalk`);
W(`// zebra stripes + stop bars + lane arrows as flat quads at y≈0.02-0.04 above the`);
W(`// road surface (no z-fighting: stacked paint layers use +0.01 y steps, never`);
W(`// overlapping coplanar quads), curb-ramp wedges with walkable surfaces at`);
W(`// crossings, wayfinding totems with colliders at major intersections, district`);
W(`// gate arches spanning boulevards (footings collide, span clears 6 m).`);
W(`// KIT contract: entry buildStreetNav(api) takes the applyHyperDensity api object;`);
W(`// ONLY shared M.* materials; statics via addBox/addCyl/addSphere (auto frozen,`);
W(`// unpickable, chunk-registered); seeded rand() stream only (R()); DETAIL flag gates`);
W(`// heavy trim (studs, gantry panels, totem glow, arch trim) at build + runtime.`);
W(`// Canon: Neo-DC 2847 satire, civilian-safe. Generator: scripts/gen-street-nav.mjs`);
W(`// (SEED ${SEED}); water/bridge spans pre-cleared at generation time via the`);
W(`// Potomac curve + tidal basin + reflecting-pool test (see generator isWater).`);
W(`// Runtime terrain drape: generated Y values assume grade≈0; wrap addBox/addCyl/`);
W(`// addSurfaceBox/addAABBCollider with terrainHeight(x,z) so paint/ramps/totems`);
W(`// sit on Agent 1 hills without regenerating the entire SN coordinate table.`);
W(`import { terrainHeight } from '../city-data.js';`);
W(``);
W(`export function buildStreetNav(api) {`);
W(`  const {`);
W(`    M,`);
W(`    addBox: _addBox,`);
W(`    addCyl: _addCyl,`);
W(`    addSphere,`);
W(`    addSurfaceBox: _addSurfaceBox,`);
W(`    addAABBCollider: _addAABBCollider,`);
W(`    ROADS, CIRCLES, DISTRICTS, getDistrictAt, rand, isWaterAt, isPointInAnyCircle,`);
W(`    registerChunkMesh, towers, animated`);
W(`  } = api;`);
W(`  const liftY = (x, z, y) => (Number.isFinite(y) ? y : 0) + (terrainHeight(x, z) || 0);`);
W(`  const addBox = (mat, x, y, z, w, h, d, rotY = 0, collide = false, meta = {}) =>`);
W(`    _addBox(mat, x, liftY(x, z, y), z, w, h, d, rotY, collide, meta);`);
W(`  const addCyl = (mat, x, y, z, dia, h, collide = false, meta = {}) =>`);
W(`    _addCyl(mat, x, liftY(x, z, y), z, dia, h, collide, meta);`);
W(`  const addSurfaceBox = (x, y, z, w, h, d, rotY = 0, meta = {}) =>`);
W(`    _addSurfaceBox(x, liftY(x, z, y), z, w, h, d, rotY, meta);`);
W(`  const addAABBCollider = (x, y, z, w, h, d, meta) =>`);
W(`    _addAABBCollider(x, liftY(x, z, y), z, w, h, d, meta);`);
W(`  const BD = (api && typeof api.detail === 'number') ? api.detail : 3;`);
W(`  const heavyDetail = [];`);
W(`  const H = (m) => { heavyDetail.push(m); return m; };`);
W(`  const R = () => rand();`);
W(`  void CIRCLES; void DISTRICTS; void getDistrictAt; void isWaterAt; void isPointInAnyCircle;`);
W(`  void registerChunkMesh; void towers; void BD; void addSphere;`);
W(`  const roadCount = ROADS.length;`);
W(`  const stats = { dashes: 0, edges: 0, arrows: 0, zebras: 0, stopbars: 0, ramps: 0,`);
W(`    totems: 0, gates: 0, gantries: 0, studs: 0, colliders: 0 };`);
W(`  const ACCENTS = [M.neonCyan, M.neonGold, M.neonPurple];`);
W(`  const accent = ACCENTS[(R() * ACCENTS.length) | 0];`);
W(``);

// ---------- A. center-line dashes + B. edge lines + C. lane arrows + H. studs ----------
for (const r of ROADS) {
  const s = seg(r);
  const w = r.width || 14;
  const px = -s.uz, pz = s.ux; // road-left perpendicular
  const roadTag = r.id || r.name || 'road';
  W(`  // ---- road ${roadTag} (${F(s.len)} m, w ${F(w)}) ----`);
  let nDash = 0, nEdge = 0, nArrow = 0, nStud = 0;
  // center dashes every 12 m (flat quad y=0.02, long axis along road)
  for (let t = 6; t < s.len - 3; t += 12) {
    const p = pointAt(s, t);
    if (!inBounds(p.x, p.z)) continue;
    const jx = (rnd() - 0.5) * 0.1, jz = (rnd() - 0.5) * 0.1;
    B('laneDash', p.x + jx, 0.02, p.z + jz, 0.35, 0.025, 3.0, s.heading);
    nDash++;
    // reflective studs (DETAIL-gated): lane offsets on alternating stations
    if (Math.round(t) % 24 < 12) {
      for (const side of [-1, 1]) {
        const sx = p.x + px * side * w * 0.25, sz = p.z + pz * side * w * 0.25;
        if (!inBounds(sx, sz)) continue;
        B(rnd() < 0.85 ? 'laneDash' : 'neonGold', sx, 0.035, sz, 0.28, 0.06, 0.28, s.heading, false, null, true);
        nStud++;
      }
    }
  }
  // edge lines every 24 m (thin, y=0.02, inset 0.6 m from each curb)
  for (let t = 12; t < s.len - 6; t += 24) {
    const p = pointAt(s, t);
    for (const side of [-1, 1]) {
      const ex = p.x + px * side * (w / 2 - 0.6), ez = p.z + pz * side * (w / 2 - 0.6);
      if (!inBounds(ex, ez) || isWater(ex, ez)) continue;
      B('crosswalk', ex, 0.02, ez, 0.28, 0.025, 5.0, s.heading);
      nEdge++;
    }
  }
  // lane arrows every 72 m per travel side (shaft + 2 head bars, y=0.03/0.04 layering)
  for (let t = 36; t < s.len - 18; t += 72) {
    const p = pointAt(s, t);
    for (const side of [-1, 1]) {
      const ox = p.x + px * side * w * 0.22, oz = p.z + pz * side * w * 0.22;
      if (!inBounds(ox, oz) || isWater(ox, oz)) continue;
      const dir = side > 0 ? 1 : -1; // arrowhead points along travel dir
      const hx = ox + s.ux * dir * 2.2, hz = oz + s.uz * dir * 2.2;
      B('laneDash', ox, 0.03, oz, 0.5, 0.025, 3.4, s.heading);
      nArrow++;
      for (const hs of [-1, 1]) {
        // head bars angled off the shaft axis around the tip
        const bx = hx + (px * hs * 0.75 - s.ux * dir * 0.9);
        const bz = hz + (pz * hs * 0.75 - s.uz * dir * 0.9);
        if (!inBounds(bx, bz)) continue;
        B('laneDash', bx, 0.04, bz, 0.45, 0.025, 1.5, s.heading + hs * 0.61 * dir);
        nArrow++;
      }
    }
  }
  W(`  stats.dashes += ${nDash}; stats.studs += ${nStud}; stats.edges += ${nEdge}; stats.arrows += ${nArrow};`);
}

// ---------- D/E. intersections: crosswalks + stop bars + curb ramps ----------
{
  const seen = new Set();
  const pairs = [];
  for (let i = 0; i < ROADS.length; i++) {
    for (let j = i + 1; j < ROADS.length; j++) {
      const s1 = seg(ROADS[i]), s2 = seg(ROADS[j]);
      const p = segIntersect(s1, s2);
      if (!p) continue;
      const key = Math.round(p.x) + ':' + Math.round(p.z);
      if (seen.has(key)) continue;
      seen.add(key);
      pairs.push({ a: ROADS[i], b: ROADS[j], s1, s2, p });
    }
  }
  W(`  // ---- ${pairs.length} road-graph intersections ----`);
  let nZebra = 0, nStop = 0, nRamp = 0;
  for (const { a, b, s1, s2, p } of pairs) {
    if (!inBounds(p.x, p.z) || isWater(p.x, p.z)) continue;
    // cross the WIDER road; pedestrians walk along the narrower road's axis
    const crossA = (a.width || 14) >= (b.width || 14);
    const cs = crossA ? s1 : s2; // crossed road (stripes parallel to its traffic)
    const cw = crossA ? (a.width || 14) : (b.width || 14);
    const along = crossA ? s2 : s1; // pedestrian travel axis
    const tagBase = `${a.id || 'a'}-x-${b.id || 'b'}`;
    W(`  // crossing ${tagBase} at (${F(p.x)}, ${F(p.z)})`);
    const n = Math.max(3, Math.floor(cw / 1.4));
    for (let k = 0; k < n; k++) {
      const off = (k - (n - 1) / 2) * 1.4;
      // stripes parallel to crossed-road traffic, arrayed across its width
      const zx = p.x + (-cs.uz) * off, zz = p.z + (cs.ux) * off;
      if (!inBounds(zx, zz) || isWater(zx, zz)) continue;
      B('crosswalk', zx, k % 2 ? 0.025 : 0.02, zz, 0.65, 0.025, 3.2, cs.heading);
      nZebra++;
    }
    // stop bars on both approaches of the crossed road
    for (const dir of [-1, 1]) {
      const bx = p.x + cs.ux * dir * 3.4, bz = p.z + cs.uz * dir * 3.4;
      if (!inBounds(bx, bz) || isWater(bx, bz)) continue;
      B('crosswalk', bx, 0.03, bz, cw * 0.42, 0.025, 0.55, cs.heading);
      nStop++;
    }
    // curb ramps: 4 corners, wedge box + walkable surface top
    for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
      const rx = p.x + (-cs.uz) * sa * (cw / 2 + 0.9) + along.ux * sb * 2.6;
      const rz = p.z + (cs.ux) * sa * (cw / 2 + 0.9) + along.uz * sb * 2.6;
      if (!inBounds(rx, rz) || isWater(rx, rz)) continue;
      B('sidewalk', rx, 0.09, rz, 1.7, 0.18, 1.7, along.heading);
      SB(rx, 0.2, rz, 1.7, 0.06, 1.7, along.heading);
      nRamp++;
    }
  }
  W(`  stats.zebras += ${nZebra}; stats.stopbars += ${nStop}; stats.ramps += ${nRamp};`);
}

// ---------- F. wayfinding totems at major intersections ----------
// Major = both roads carry >=4 lanes or are wide (w>=14) boulevards/bridges.
{
  const seen = new Set();
  let nTotem = 0;
  W(`  // ---- wayfinding totems (major intersections) ----`);
  for (let i = 0; i < ROADS.length; i++) {
    for (let j = i + 1; j < ROADS.length; j++) {
      const a = ROADS[i], b = ROADS[j];
      if ((a.lanes || 2) + (b.lanes || 2) < 8 && (a.width || 14) < 14 && (b.width || 14) < 14) continue;
      const s1 = seg(a), s2 = seg(b);
      const p = segIntersect(s1, s2);
      if (!p) continue;
      const key = Math.round(p.x / 4) + ':' + Math.round(p.z / 4);
      if (seen.has(key)) continue;
      seen.add(key);
      const w1 = a.width || 14, w2 = b.width || 14;
      // corner plinth clear of both carriageways
      const tx = p.x + (-s1.uz) * (w1 / 2 + 2.6) + (-s2.uz) * (w2 / 2 + 2.6);
      const tz = p.z + (s1.ux) * (w1 / 2 + 2.6) + (s2.ux) * (w2 / 2 + 2.6);
      if (!inBounds(tx, tz) || isWater(tx, tz)) continue;
      const face = Math.atan2(s1.ux + s2.ux, s1.uz + s2.uz);
      const nm = `${a.id || 'a'}-totem-${b.id || 'b'}`;
      W(`  // totem ${nm} at (${F(tx)}, ${F(tz)})`);
      B('sidewalk', tx, 0.15, tz, 2.2, 0.3, 2.2, face); // plinth pad
      B('concrete', tx, 0.55, tz, 1.3, 0.55, 1.3, face, true, `{ kind: 'civic', vaultable: false }`); // base mass
      C('steel', tx, 3.1, tz, 0.36, 5.2); // pole
      const panels = ['winCyan', 'winGold', 'glassDark'];
      for (let pi = 0; pi < 3; pi++) {
        const py = 3.4 + pi * 1.15;
        B(panels[pi], tx, py, tz, 1.7, 0.85, 0.18, face);
      }
      B('marbleDark', tx, 6.05, tz, 1.9, 0.3, 0.5, face); // cap
      // DETAIL-gated glow fins (no colliders) use the runtime accent pick
      W(`  H(addBox(accent, ${F(tx)}, 4.55, ${F(tz)}, 0.16, 2.6, 0.16, ${F(face)})); // ${tag()} totem-glow-0`);
      W(`  H(addBox(M.signalHousing, ${F(tx)}, 6.35, ${F(tz)}, 0.5, 0.3, 0.5, ${F(face)})); // ${tag()} totem-beacon`);
      AC(tx, 3.0, tz, 1.5, 6.0, 1.5, `{ kind: 'civic', vaultable: false }`);
      W(`  stats.totems++; stats.colliders++;`);
      nTotem++;
    }
  }
  void 0;
}

// ---------- G. district gate arches spanning boulevards ----------
// Sites: wide (w>=14) non-bridge avenues near a district edge midpoint; footings
// collide (vaultable false), span beam bottom clears 6 m (center 7.0, h 1.0).
{
  const cands = [];
  for (const r of ROADS) {
    if ((r.width || 0) < 14 || r.type === 'bridge') continue;
    const s = seg(r);
    for (const t of [s.len * 0.3, s.len * 0.62]) {
      const p = pointAt(s, t);
      cands.push({ r, s, p });
    }
  }
  // deterministic shuffle, take 10 spread sites
  for (let i = cands.length - 1; i > 0; i--) {
    const k = (rnd() * (i + 1)) | 0;
    [cands[i], cands[k]] = [cands[k], cands[i]];
  }
  const sites = cands.filter((c) => inBounds(c.p.x, c.p.z) && !isWater(c.p.x, c.p.z)).slice(0, 10);
  W(`  // ---- ${sites.length} district gate arches ----`);
  let nGate = 0;
  for (const { r, s, p } of sites) {
    const w = r.width || 14;
    const px = -s.uz, pz = s.ux;
    const lx = p.x + px * (w / 2 + 1.4), lz = p.z + pz * (w / 2 + 1.4);
    const rx = p.x - px * (w / 2 + 1.4), rz = p.z - pz * (w / 2 + 1.4);
    if (!inBounds(lx, lz) || !inBounds(rx, rz) || isWater(lx, lz) || isWater(rx, rz)) continue;
    W(`  // gate ${r.id || 'gate'} arch at (${F(p.x)}, ${F(p.z)})`);
    for (const [fx, fz, side] of [[lx, lz, 'L'], [rx, rz, 'R']]) {
      B('sidewalk', fx, 0.15, fz, 2.6, 0.3, 2.6, s.heading);
      B('marble', fx, 3.9, fz, 1.7, 7.5, 1.7, s.heading, true, `{ kind: 'civic', vaultable: false }`);
      B('marbleDark', fx, 7.85, fz, 2.1, 0.4, 2.1, s.heading);
      B('winGold', fx, 5.6, fz, 1.78, 1.1, 0.2, s.heading, false, null, true);
      AC(fx, 3.9, fz, 1.8, 7.6, 1.8, `{ kind: 'civic', vaultable: false }`);
      void side;
    }
    // span: bottom at 6.5 m (clears 6 m), no collider (high above traffic)
    const spanLen = w + 2.8 + 1.7;
    const mx = (lx + rx) / 2, mz = (lz + rz) / 2;
    B('steel', mx, 7.0, mz, 0.9, 1.0, spanLen, s.heading + Math.PI / 2);
    B('concrete', mx, 7.62, mz, 0.5, 0.25, spanLen, s.heading + Math.PI / 2, false, null, true);
    W(`  H(addBox(M.neonCyan, ${F(mx)}, 6.42, ${F(mz)}, 0.22, 0.18, ${F(spanLen)}, ${F(s.heading + Math.PI / 2)})); // ${tag()} gate-neon`);
    for (let bi = 0; bi < 3; bi++) {
      // banner hangs below the beam, offset along the beam (cross-road) axis
      const bo = (bi - 1) * (spanLen / 3.6);
      const hx2 = mx + px * bo, hz2 = mz + pz * bo;
      B(bi % 2 ? 'neonPurple' : 'winCyan', hx2, 5.7, hz2, 1.5, 1.1, 0.12, s.heading + Math.PI / 2, false, null, true);
    }
    W(`  stats.gates++; stats.colliders += 2;`);
    nGate++;
  }
  void nGate;
}

// ---------- I. overhead gantry sign frames on avenues (DETAIL-mixed) ----------
// Posts off-carriageway (collide, vaultable false); panels high (no collider).
{
  W(`  // ---- avenue gantry sign frames ----`);
  let nGantry = 0;
  for (const r of ROADS) {
    if ((r.width || 0) < 14 || r.type === 'diagonal') continue;
    const s = seg(r);
    const w = r.width || 14;
    const px = -s.uz, pz = s.ux;
    for (let t = 110; t < s.len - 60; t += 220) {
      const p = pointAt(s, t);
      const lx = p.x + px * (w / 2 + 1.1), lz = p.z + pz * (w / 2 + 1.1);
      const rx = p.x - px * (w / 2 + 1.1), rz = p.z - pz * (w / 2 + 1.1);
      if (!inBounds(lx, lz) || !inBounds(rx, rz) || isWater(lx, lz) || isWater(rx, rz)) continue;
      W(`  // gantry ${r.id || 'g'}@${Math.round(t)}m`);
      for (const [gx, gz] of [[lx, lz], [rx, rz]]) {
        B('steel', gx, 3.25, gz, 0.5, 6.5, 0.5, s.heading, true, `{ kind: 'street', vaultable: false }`);
        AC(gx, 3.25, gz, 0.6, 6.5, 0.6, `{ kind: 'street', vaultable: false }`);
      }
      const mx = (lx + rx) / 2, mz = (lz + rz) / 2;
      B('steel', mx, 6.7, mz, 0.45, 0.45, w + 2.2, s.heading + Math.PI / 2);
      B('signalHousing', mx, 5.6, mz, 0.35, 1.7, Math.min(w - 2, 10), s.heading + Math.PI / 2, false, null, true);
      B('winCyan', mx, 5.6, mz, 0.2, 1.2, Math.min(w - 3, 8), s.heading + Math.PI / 2, false, null, true);
      W(`  stats.gantries++; stats.colliders += 2;`);
      nGantry++;
    }
  }
  void nGantry;
}

// ---------- footer: LOD hook + return ----------
W(``);
W(`  // ---- per-frame DETAIL gating (heavy trim chunk-culled first, this wins) ----`);
W(`  let snLastDetail = -2;`);
W(`  animated.push((t, dt, view, detail) => {`);
W(`    void t; void dt; void view;`);
W(`    const d = (typeof detail === 'number') ? detail : 3;`);
W(`    if (d !== snLastDetail) {`);
W(`      snLastDetail = d;`);
W(`      const show = d >= 1;`);
W(`      for (let i = 0; i < heavyDetail.length; i++) heavyDetail[i].setEnabled(show);`);
W(`    }`);
W(`  });`);
W(`  stats.roads = roadCount;`);
W(`  return { district: 'citywide-nav', structures: stats, heavy: heavyDetail.length };`);
W(`}`);
W(``);
W(`export default buildStreetNav;`);
W(``);

const text = out.join('\n');
writeFileSync(outPath, text);
const bytes = statSync(outPath).size;
console.log(`wrote ${outPath} (${bytes} bytes, ${sn} SN parts, seed ${SEED})`);
