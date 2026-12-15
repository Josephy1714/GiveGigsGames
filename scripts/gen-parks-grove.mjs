// Generator for games/_stream/gravegain3dD/megadetail/parks-grove.js (deterministic, authoring-time only).
// Seed: 28470417 (mulberry32). Run: node scripts/gen-parks-grove.mjs
// Emits: games/_stream/gravegain3dD/megadetail/parks-grove.js (~1.2-1.6MB), entry buildParksGrove(api).
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SEED = 28470417;
let seed = SEED >>> 0;
function rnd() {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const F = (n) => (Math.round(n * 1000) / 1000).toFixed(3);
const out = [];
const W = (s = '') => out.push(s);
let serial = 0;
const tag = (label) => `PG-${String(serial++).padStart(4, '0')} ${label}`;

// ---- module header (authored style: KIT contract, shared M.* only, DETAIL-gated extras) ----
W(`// GraveGain 3dD - parks-grove megadetail (generated, deterministic).`);
W(`// Seed ${SEED} (mulberry32, authoring-time). Generator: scripts/gen-parks-grove.mjs.`);
W(`// KIT contract: entry buildParksGrove(api) takes the applyHyperDensity api object;`);
W(`// ONLY shared M.* materials; static instances via addBox/addCyl/addSphere (auto frozen,`);
W(`// unpickable, chunk-registered); DETAIL flag gates heavy trim at build + runtime.`);
W(`// Pocket parks + plaza greenery: one park per major district, fixed rectangles,`);
W(`// tree rings, bench rings, fountain basins, path slabs, planter boxes, lamp posts.`);
W(`// Canon: Neo-DC 2847 satire, civilian-safe. No swim logic; ponds are shallow discs.`);
W(`export function buildParksGrove(api) {`);
W(`  const { scene, BABYLON, M, addBox, addCyl, addSphere, addDynBox, addDynCyl, addSurfaceBox, addAABBCollider,`);
W(`    ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, LANDMARKS,`);
W(`    getPotomacCenterZ, getPotomacHalfWidth, getDistrictAt,`);
W(`    rand, isWaterAt, isPointInAnyCircle, registerChunkMesh, towers = [], animated = [] } = api;`);
W(`  void scene; void BABYLON; void addDynBox; void addDynCyl;`);
W(`  void ROADS; void CIRCLES; void DISTRICTS; void BUILDING_ZONES; void LANDMARKS;`);
W(`  void getPotomacCenterZ; void getPotomacHalfWidth; void getDistrictAt;`);
W(`  void rand; void isWaterAt; void isPointInAnyCircle; void registerChunkMesh; void towers;`);
W(`  const R = () => rand();`);
W(`  void R;`);
W(`  const BD = (api && typeof api.detail === 'number') ? api.detail : 3;`);
W(`  const heavyDetail = [];`);
W(`  const H = (m) => { heavyDetail.push(m); return m; };`);
W(`  const heavy = BD > 0;`);
W(`  const stats = { lawns: 0, paths: 0, trees: 0, canopies: 0, benches: 0, fountains: 0, planters: 0, shrubs: 0, lamps: 0, hedges: 0, flowers: 0, topiary: 0, colliders: 0 };`);
W(``);

const B = (m, x, y, z, w, h, d, extra = '') =>
  W(`  addBox(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}${extra}); // ${tag(m)}`);
const Bh = (m, x, y, z, w, h, d, extra = '') =>
  W(`  H(addBox(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}${extra})); // ${tag(m + '-heavy')}`);
const C = (m, x, y, z, dia, h, extra = '') =>
  W(`  addCyl(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(dia)}, ${F(h)}${extra}); // ${tag(m)}`);
const Ch = (m, x, y, z, dia, h, extra = '') =>
  W(`  H(addCyl(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(dia)}, ${F(h)}${extra})); // ${tag(m + '-heavy')}`);
const S = (m, x, y, z, sx, sy, sz) =>
  W(`  addSphere(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(sx)}, ${F(sy)}, ${F(sz)}); // ${tag(m)}`);
const Sh = (m, x, y, z, sx, sy, sz) =>
  W(`  H(addSphere(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(sx)}, ${F(sy)}, ${F(sz)})); // ${tag(m + '-heavy')}`);
const SB = (x, y, z, w, h, d, extra = '') =>
  W(`  addSurfaceBox(${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}${extra}); // ${tag('walkable')}`);
const AC = (x, y, z, w, h, d, vault) =>
  W(`  addAABBCollider(${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}, { kind: 'park', vaultable: ${vault} }); // ${tag('collider')}`);

// ---- fixed park rectangles: one per major district (all inside WORLD_BOUNDS) ----
const PARKS = [
  { id: 'founders-green', cx: -680, cz: -560, w: 110, d: 80 },
  { id: 'kstreet-grove', cx: -380, cz: -540, w: 110, d: 80 },
  { id: 'noma-hollow', cx: -80, cz: -580, w: 120, d: 80 },
  { id: 'union-lawn', cx: 220, cz: -560, w: 110, d: 80 },
  { id: 'anacostia-overlook', cx: 520, cz: -540, w: 110, d: 80 },
  { id: 'navyyard-ferns', cx: 740, cz: -520, w: 100, d: 80 },
  { id: 'georgetown-shade', cx: -620, cz: 420, w: 120, d: 90 },
  { id: 'capitol-south-court', cx: 300, cz: 480, w: 120, d: 90 },
];
const FLOWERS_PER_PARK = 850;
const TOPIARY_PER_PARK = 48;
const TREES_PER_PARK = 36;
const BENCHES_PER_PARK = 14;
const PLANTERS_PER_PARK = 14;
const LAMPS_PER_PARK = 10;

for (const p of PARKS) {
  const { id, cx, cz, w, d } = p;
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  W(`  // ============ PARK ${id} rect (${x0}..${x1}, ${z0}..${z1}) ============`);
  // lawn base (walkable)
  W(`  // ${id} lawn base`);
  B('grass', cx, -0.25, cz, w, 0.5, d);
  SB(cx, -0.25, cz, w, 0.5, d, `, { kind: 'park-lawn' }`);
  W(`  stats.lawns++;`);
  // plaza slab grid (checker of sidewalk / capitolPlaza), walkable every 4th
  W(`  // ${id} plaza checker slabs`);
  const cols = 8, rows = 6;
  for (let ix = 0; ix < cols; ix++) {
    for (let iz = 0; iz < rows; iz++) {
      const px = x0 + 6 + ix * ((w - 12) / (cols - 1));
      const pz = z0 + 6 + iz * ((d - 12) / (rows - 1));
      const m = (ix + iz) % 2 === 0 ? 'sidewalk' : 'capitolPlaza';
      B(m, px, 0.08, pz, 5.2, 0.16, 4.2);
      W(`  stats.paths++;`);
      if ((ix * rows + iz) % 4 === 0) SB(px, 0.08, pz, 5.2, 0.16, 4.2, `, { kind: 'park-path' }`);
    }
  }
  // crossing paths (N-S + E-W), walkable
  W(`  // ${id} crossing paths`);
  for (let i = 0; i < 10; i++) {
    const px = x0 + 8 + i * ((w - 16) / 9);
    B('cobble', px, 0.06, cz, 3.0, 0.12, d - 10);
    SB(px, 0.06, cz, 3.0, 0.12, d - 10, `, { kind: 'park-path' }`);
    W(`  stats.paths++;`);
  }
  for (let i = 0; i < 8; i++) {
    const pz = z0 + 8 + i * ((d - 16) / 7);
    B('cobble', cx, 0.06, pz, w - 12, 0.12, 3.0);
    SB(cx, 0.06, pz, w - 12, 0.12, 3.0, `, { kind: 'park-path' }`);
    W(`  stats.paths++;`);
  }
  // tree grove: ring + jittered grid (trunk collider, canopy bottoms buried into trunk tops)
  W(`  // ${id} tree grove (trunk + buried-seat canopy)`);
  for (let t = 0; t < TREES_PER_PARK; t++) {
    const a = (t / TREES_PER_PARK) * Math.PI * 2 + (rnd() - 0.5) * 0.2;
    const rr = Math.min(w, d) * 0.5 * (0.55 + rnd() * 0.35);
    const tx = cx + Math.cos(a) * rr * (w / Math.min(w, d)) * 0.62;
    const tz = cz + Math.sin(a) * rr * (d / Math.min(w, d)) * 0.62;
    const th = 3.6 + rnd() * 1.4;
    const td = 0.7 + rnd() * 0.4;
    W(`  // ${id} tree-${t}`);
    C('trunk', tx, th / 2, tz, td, th);
    AC(tx, th / 2, tz, td + 0.4, th, td + 0.4, 'false');
    W(`  stats.trees++; stats.colliders++;`);
    const lobes = 3;
    for (let l = 0; l < lobes; l++) {
      const la = (l / lobes) * Math.PI * 2 + rnd() * 0.8;
      const lx = tx + Math.cos(la) * (0.9 + rnd() * 0.9);
      const lz = tz + Math.sin(la) * (0.9 + rnd() * 0.9);
      const ly = th - 0.9 + rnd() * 1.2; // seated: canopy bottom buried below trunk top
      const ls = 2.4 + rnd() * 1.6;
      const fm = rnd() < 0.22 ? 'blossom' : 'foliage';
      if (l === 2 && rnd() < 0.5) { Sh(fm, lx, ly, lz, ls, ls * 0.85, ls); W(`  stats.flowers++;`); }
      else { S(fm, lx, ly, lz, ls, ls * 0.85, ls); W(`  stats.canopies++;`); }
    }
  }
  // bench ring around fountain plaza
  W(`  // ${id} bench ring`);
  for (let b = 0; b < BENCHES_PER_PARK; b++) {
    const a = (b / BENCHES_PER_PARK) * Math.PI * 2;
    const bx = cx + Math.cos(a) * 20, bz = cz + Math.sin(a) * 20;
    const rot = -a + Math.PI / 2;
    W(`  // ${id} bench-${b}`);
    B('brickNeo', bx, 0.55, bz, 2.4, 0.18, 0.7, `, ${F(rot)}, false, { kind: 'bench' }`);
    B('brickNeo', bx - Math.cos(a) * 0.35, 0.95, bz - Math.sin(a) * 0.35, 2.4, 0.7, 0.16, `, ${F(rot)}, false, { kind: 'bench' }`);
    B('concrete', bx, 0.2, bz, 2.0, 0.4, 0.5, `, ${F(rot)}`);
    AC(bx, 0.55, bz, 2.4, 1.1, 0.9, 'true');
    W(`  stats.benches++; stats.colliders++;`);
  }
  // fountain basin: rim segments + caps, water discs, pedestal, rim colliders
  W(`  // ${id} fountain basin`);
  {
    const FR = 12, SEG = 24;
    for (let i = 0; i < SEG; i++) {
      const a = (i / SEG) * Math.PI * 2;
      const fx = cx + Math.cos(a) * FR, fz = cz + Math.sin(a) * FR;
      const rot = -a;
      W(`  // ${id} fountain-rim-${i}`);
      B('marbleDark', fx, 0.45, fz, 3.4, 0.9, 1.3, `, ${F(rot)}`);
      B('marble', fx, 0.98, fz, 3.4, 0.22, 1.6, `, ${F(rot)}`);
      if (i % 2 === 0) { AC(fx, 0.55, fz, 3.4, 1.1, 1.6, 'true'); W(`  stats.colliders++;`); }
      W(`  stats.fountains++;`);
    }
    C('water', cx, 0.42, cz, FR * 2 - 1.6, 0.16);
    C('water', cx, 2.1, cz, 7.0, 0.14);
    C('marble', cx, 1.1, cz, 3.2, 1.6);
    C('marbleDark', cx, 2.1, cz, 3.9, 0.3);
    S('neonCyan', cx, 2.9, cz, 1.0, 1.0, 1.0);
    AC(cx, 1.2, cz, 3.4, 2.4, 3.4, 'false');
    W(`  stats.fountains++; stats.colliders++;`);
  }
  // planter boxes with seated shrubs
  W(`  // ${id} planter boxes`);
  for (let k = 0; k < PLANTERS_PER_PARK; k++) {
    const a = (k / PLANTERS_PER_PARK) * Math.PI * 2 + 0.22;
    const px = cx + Math.cos(a) * 30, pz = cz + Math.sin(a) * 30;
    const rot = -a;
    W(`  // ${id} planter-${k}`);
    B('concrete', px, 0.5, pz, 3.0, 1.0, 1.4, `, ${F(rot)}`);
    B('blossomGround', px, 0.95, pz, 2.6, 0.2, 1.0, `, ${F(rot)}`);
    S('foliage', px, 1.7, pz, 1.5, 1.2, 1.1);
    S('foliage', px + 0.7, 1.4, pz + 0.3, 1.0, 0.9, 0.9);
    AC(px, 0.5, pz, 3.0, 1.0, 1.4, 'true');
    W(`  stats.planters++; stats.shrubs++; stats.colliders++;`);
  }
  // lamp posts (pole collider, glow H-gated)
  W(`  // ${id} lamp posts`);
  for (let l = 0; l < LAMPS_PER_PARK; l++) {
    const a = (l / LAMPS_PER_PARK) * Math.PI * 2 + 0.31;
    const lx = cx + Math.cos(a) * 38, lz = cz + Math.sin(a) * 38;
    W(`  // ${id} lamp-${l}`);
    C('steel', lx, 2.6, lz, 0.35, 5.2);
    B('steel', lx, 5.1, lz, 0.25, 0.25, 1.4);
    B('lampGlow', lx, 4.95, lz + 0.6, 0.5, 0.3, 0.5);
    W(`  H(addSphere(M.lampGlow, ${F(lx)}, 4.950, ${F(lz + 0.6)}, 0.700, 0.700, 0.700)); // ${tag('lampGlow-heavy')}`);
    AC(lx, 2.6, lz, 0.6, 5.2, 0.6, 'false');
    W(`  stats.lamps++; stats.colliders++;`);
  }
  // hedge border ring (leafy, vaultable)
  W(`  // ${id} hedge border`);
  {
    const per = 2 * (w + d);
    const n = Math.floor(per / 3);
    for (let h = 0; h < n; h++) {
      const t = (h / n) * per;
      let hx, hz;
      if (t < w) { hx = x0 + t; hz = z0 + 2; }
      else if (t < w + d) { hx = x1 - 2; hz = z0 + (t - w); }
      else if (t < 2 * w + d) { hx = x1 - (t - w - d); hz = z1 - 2; }
      else { hx = x0 + 2; hz = z1 - (t - 2 * w - d); }
      const hs = 1.6 + rnd() * 0.8;
      W(`  // ${id} hedge-${h}`);
      B('foliage', hx, 0.6, hz, 2.6, 1.2, 1.2);
      if (h % 3 === 0) { AC(hx, 0.6, hz, 2.6, 1.2, 1.2, 'true'); W(`  stats.colliders++;`); }
      W(`  stats.hedges++;`);
      void hs;
    }
  }
  // flower drifts (DETAIL-gated, no colliders)
  W(`  // ${id} flower drifts (DETAIL-gated)`);
  for (let f = 0; f < FLOWERS_PER_PARK; f++) {
    const fx = x0 + 4 + rnd() * (w - 8);
    const fz = z0 + 4 + rnd() * (d - 8);
    const fm = rnd() < 0.3 ? 'blossom' : rnd() < 0.5 ? 'neonPink' : 'neonGold';
    const fs = 0.25 + rnd() * 0.45;
    Sh(fm, fx, 0.25, fz, fs, fs * 0.8, fs);
    if (f % 10 === 0) W(`  stats.flowers++;`);
  }
  W(`  stats.flowers += ${FLOWERS_PER_PARK - Math.ceil(FLOWERS_PER_PARK / 10)};`);
  // topiary court (DETAIL-gated meshes AND colliders together)
  W(`  // ${id} topiary court (DETAIL-gated, mesh + collider together)`);
  W(`  if (heavy) {`);
  for (let t = 0; t < TOPIARY_PER_PARK; t++) {
    const tx = x0 + 8 + (t % 12) * ((w - 16) / 11);
    const tz = z0 + 10 + Math.floor(t / 12) * ((d - 20) / 3);
    W(`    // ${id} topiary-${t}`);
    W(`    addCyl(M.marbleDark, ${F(tx)}, 0.400, ${F(tz)}, 1.100, 0.800); // ${tag('topiary-pot')}`);
    W(`    addSphere(M.foliage, ${F(tx)}, 1.600, ${F(tz)}, 1.300, 1.500, 1.300); // ${tag('topiary-ball')}`);
    W(`    addSphere(M.blossom, ${F(tx)}, 2.500, ${F(tz)}, 0.700, 0.700, 0.700); // ${tag('topiary-crown')}`);
    W(`    addAABBCollider(${F(tx)}, 0.900, ${F(tz)}, 1.200, 1.800, 1.200, { kind: 'park', vaultable: true }); // ${tag('topiary-collider')}`);
    W(`    stats.topiary++; stats.colliders++;`);
  }
  W(`  }`);
  W(``);
}

// ---- per-frame DETAIL gating (heavy trim only; chunk culling still applies) ----
W(`  // ============ DETAIL gating ============`);
W(`  let pgLastDetail = -2;`);
W(`  animated.push((t, dt, view, detail) => {`);
W(`    void t; void dt; void view;`);
W(`    const d = (typeof detail === 'number') ? detail : ((view && typeof view.detail === 'number') ? view.detail : 3);`);
W(`    if (d !== pgLastDetail) {`);
W(`      pgLastDetail = d;`);
W(`      const show = d >= 1;`);
W(`      for (let i = 0; i < heavyDetail.length; i++) heavyDetail[i].setEnabled(show);`);
W(`    }`);
W(`  });`);
W(`  return { district: 'parks-grove', structures: stats, heavy: heavyDetail.length };`);
W(`}`);
W(``);
W(`export default buildParksGrove;`);
W(``);

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outPath = path.join(repoRoot, 'games', 'gravegain3dD', 'megadetail', 'parks-grove.js');
writeFileSync(outPath, out.join('\n'));
console.log(`wrote ${outPath} bytes=${out.join('\n').length}`);
