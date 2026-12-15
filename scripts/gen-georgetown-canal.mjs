// scripts/gen-georgetown-canal.mjs — deterministic authoring-time generator for
// games/_stream/gravegain3dD/megadetail/georgetown-canal.js (canal-quarter rowhouse dressing).
// Authored style: explicit addBox/addCyl/addSphere/addSurfaceBox/addAABBCollider calls
// with MM-xxxx comments, deterministic mulberry32 RNG (fixed seed 2847 = canon year
// Neo-DC 2847), DETAIL-gated extras via H()/heavyDetail/BD pattern, NO new materials
// (shared M.* only), stats counters. Canon: Neo-DC 2847 satire, civilian-safe.
// Anchors (from games/gravegain3dD/city-data.js:139):
//   GEORGETOWN_CANAL = { x0: -904, x1: -504, z: 264, halfW: 9.6 } (water z 254.4-273.6).
// GT-* BUILDING_ZONES (city-data.js ~997-1024): GT-S-W/GT-W-S z1 = 232 (south of site),
// GT-W-M/GT-W-N z0 = 296 (north of site). ALL props live in the canal corridor
// x -900..-508, z 248..278, clear of every GT tower volume by construction; each block
// is additionally wrapped in a runtime towerHit() guard (api.towers = slice6Towers
// { bx, bz, bw, bd }) so future towers still win. South house-face line z = 277.6 comes
// from megadetail/georgetown-row.js ROWHOUSE faces (center z 284.10, depth 13).
// Usage: node scripts/gen-georgetown-canal.mjs  (prints bytes written)
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// ---- deterministic RNG (mulberry32, fixed seed 2847; no Math.random, no Date) ----
let seed = 2847 >>> 0;
const rnd = () => {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (arr) => arr[Math.floor(rnd() * arr.length) % arr.length];
const F = (n) => (Math.round(n * 1000) / 1000).toFixed(3);
const out = [];
const W = (s = '') => out.push(s);
let mm = 0;
const tag = (label) => `// MM-${String(++mm).padStart(4, '0')} ${label}`;

// ---- emit helpers (collide always false; blockers get explicit addAABBCollider) ----
const B = (m, x, y, z, w, h, d, label, meta = null) =>
  W(`    addBox(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}, 0.000, false, ${meta || '{}'}); ${tag(label)}`);
const HB = (m, x, y, z, w, h, d, label, meta = null) =>
  W(`    H(addBox(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}, 0.000, false, ${meta || '{}'})); ${tag(label)}`);
const C = (m, x, y, z, dia, h, label, meta = null) =>
  W(`    addCyl(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(dia)}, ${F(h)}, false, ${meta || '{}'}); ${tag(label)}`);
const HC = (m, x, y, z, dia, h, label, meta = null) =>
  W(`    H(addCyl(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(dia)}, ${F(h)}, false, ${meta || '{}'})); ${tag(label)}`);
const S = (m, x, y, z, sx, sy, sz, label) =>
  W(`    addSphere(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(sx)}, ${F(sy)}, ${F(sz)}); ${tag(label)}`);
const HS = (m, x, y, z, sx, sy, sz, label) =>
  W(`    H(addSphere(M.${m}, ${F(x)}, ${F(y)}, ${F(z)}, ${F(sx)}, ${F(sy)}, ${F(sz)})); ${tag(label)}`);
const SB = (x, y, z, w, h, d, label) =>
  W(`    addSurfaceBox(${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}, 0.000, { kind: 'steps' }); ${tag(label)}`);
const AC = (x, y, z, w, h, d, label, kind, vaultable) =>
  W(`    addAABBCollider(${F(x)}, ${F(y)}, ${F(z)}, ${F(w)}, ${F(h)}, ${F(d)}, { kind: '${kind}', vaultable: ${vaultable ? 'true' : 'false'} }); ${tag(label)}`);
const GUARD = (x, z, pad) => W(`  if (!towerHit(${F(x)}, ${F(z)}, ${F(pad)})) {`);
const END = () => W('  }');

// ---- module header ----
W('// georgetown-canal.js — Georgetown canal-quarter dressing: stoops, awnings, window trim,');
W('// canal-edge railings + colliders, 3 footbridges, lamp rows, moored barges (generated, deterministic).');
W('// KIT contract: entry export function buildGeorgetownCanal(api) takes the SAME api object that');
W('// applyHyperDensity receives (city-builder.js megadetail section):');
W('//   { scene, BABYLON, M, addBox, addCyl, addSphere, addDynBox, addSurfaceBox, addAABBCollider,');
W('//     ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, LANDMARKS, getPotomacCenterZ,');
W('//     getPotomacHalfWidth, getDistrictAt, rand, isWaterAt, isPointInAnyCircle,');
W('//     registerChunkMesh, towers, animated }. Caller sets chunkingActive=true around the call.');
W('// RULES HONORED: shared M.* materials only (pre-frozen via mat()/dynMat()); static instances');
W('// frozen + isPickable=false inside helpers (shared instanced sources); chunk-registered;');
W('// NO Math.random at runtime (all numbers baked by scripts/gen-georgetown-canal.mjs, seed 2847);');
W('// DETAIL flag gates heavy trim at build (BD) + runtime (heavyDetail via animated[]).');
W('// INTEGRATOR: import { buildGeorgetownCanal } in city-builder.js and call it inside a');
W('// chunkingActive=true/false block, passing the same megaApi given to other megadetail builders.');
W('// ANCHORS: GEORGETOWN_CANAL { x0: -904, x1: -504, z: 264, halfW: 9.6 } (city-data.js:139).');
W('// GT-S-W/GT-W-S z1=232 south, GT-W-M/GT-W-N z0=296 north; corridor x -900..-508 z 248..278.');
W('// Regenerate: node scripts/gen-georgetown-canal.mjs (mulberry32 seed 2847, byte-identical).');
W('export function buildGeorgetownCanal(api) {');
W('  const { scene, BABYLON, M, addBox, addCyl, addSphere, addDynBox, addSurfaceBox, addAABBCollider,');
W('    ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, LANDMARKS,');
W('    getPotomacCenterZ, getPotomacHalfWidth, getDistrictAt,');
W('    rand, isWaterAt, isPointInAnyCircle, registerChunkMesh, towers = [], animated = [] } = api;');
W('  void scene; void BABYLON; void addDynBox;');
W('  void ROADS; void CIRCLES; void DISTRICTS; void BUILDING_ZONES; void LANDMARKS;');
W('  void getPotomacCenterZ; void getPotomacHalfWidth; void getDistrictAt;');
W('  void rand; void isWaterAt; void isPointInAnyCircle; void registerChunkMesh;');
W('  const BD = (api && typeof api.detail === \'number\') ? api.detail : 3;');
W('  const heavyDetail = [];');
W('  const H = (m) => { heavyDetail.push(m); return m; };');
W('  // Runtime tower guard: slice6Towers records { bx, bz, bw, bd } (city-builder.js:1442).');
W('  // Conservative AABB test (ignores rotY); corridor placement already clears all GT zones.');
W('  const towerHit = (x, z, pad) => {');
W('    for (let i = 0; i < towers.length; i++) {');
W('      const tw = towers[i]; if (!tw) continue;');
W('      const hw = (tw.bw || 0) * 0.5 + pad, hd = (tw.bd || 0) * 0.5 + pad;');
W('      if (Math.abs(x - tw.bx) < hw && Math.abs(z - tw.bz) < hd) return true;');
W('    }');
W('    return false;');
W('  };');
W('  const stats = { coping: 0, piles: 0, balusters: 0, rails: 0, railColliders: 0, bollards: 0,');
W('    rings: 0, ladders: 0, slabs: 0, setts: 0, bays: 0, steps: 0, stepSurfaces: 0, doors: 0,');
W('    awnings: 0, windows: 0, muntins: 0, shutters: 0, dentils: 0, flowers: 0, signs: 0,');
W('    chimneys: 0, stringWires: 0, bulbs: 0, lamps: 0, halos: 0, benches: 0, planters: 0,');
W('    barges: 0, bridges: 0, deckSurfaces: 0, colliders: 0, surfaces: 0 };');
W('');
// ============ 1. CANAL-EDGE LINEAR DRESSING (both banks, 8 m stretches) ============
// South bank: coping z 274.2, railing z 275.15, towpath slabs z 276.3, sett bands z 275.7/277.0.
// North bank: coping z 253.8, railing z 252.85, towpath slabs z 251.7, sett bands z 252.3/251.0.
// Water faces: south coping water edge 273.6, north coping water edge 254.4.
for (let sx = -900; sx < -508; sx += 8) {
  for (const side of [1, -1]) {
    const sName = side === 1 ? 'S' : 'N';
    const copeZ = side === 1 ? 274.2 : 253.8;
    const railZ = side === 1 ? 275.15 : 252.85;
    const slabZ = side === 1 ? 276.3 : 251.7;
    const cx = sx + 4;
    W(`  // ---- canal-${sName}-stretch x ${sx}..${sx + 8} ----`);
    GUARD(cx, (copeZ + railZ) / 2, 6.0);
    // coping wall: 8 one-metre segments x base + cap + water-side nosing
    for (let k = 0; k < 8; k++) {
      const segX = sx + 0.5 + k;
      B('concrete', segX, 0.05, copeZ, 1.0, 1.3, 1.2, `canal-coping-${sName}-base`);
      B('marble', segX, 0.80, copeZ, 1.0, 0.3, 1.4, `canal-coping-${sName}-cap`);
      B('marbleDark', segX, 0.62, copeZ - side * 0.45, 1.0, 0.12, 0.5, `canal-coping-${sName}-nosing`);
      W('    stats.coping += 3;');
    }
    // fender piles on the water face every 4 m
    for (let k = 0; k < 2; k++) {
      const px = sx + 2 + k * 4;
      C('trunk', px, 0.2, copeZ - side * 1.2, 0.35, 2.2, `canal-fender-${sName}`);
      W('    stats.piles++;');
    }
    // railing balusters every 0.5 m + double rails in 2 m runs
    for (let k = 0; k < 16; k++) {
      const bx = sx + 0.25 + k * 0.5;
      B('marble', bx, 0.5, railZ, 0.14, 0.8, 0.14, `canal-baluster-${sName}`);
      W('    stats.balusters++;');
    }
    for (let k = 0; k < 4; k++) {
      const rx = sx + 1 + k * 2;
      B('steel', rx, 0.95, railZ, 2.0, 0.1, 0.12, `canal-rail-${sName}-top`);
      B('steel', rx, 0.55, railZ, 2.0, 0.08, 0.1, `canal-rail-${sName}-mid`);
      W('    stats.rails += 2;');
    }
    AC(cx, 0.6, railZ, 8.0, 1.0, 0.3, `canal-rail-${sName}-collider`, 'rail', false);
    W('    stats.railColliders++; stats.colliders++;');
    // towpath slabs every 2 m + two cobble sett bands
    for (let k = 0; k < 4; k++) {
      const tx = sx + 1 + k * 2;
      B('sidewalk', tx, 0.0, slabZ, 2.0, 0.2, 1.6, `canal-towpath-${sName}-slab`);
      B('cobble', tx, 0.02, slabZ + (side === 1 ? -0.6 : 0.6), 2.0, 0.16, 0.5, `canal-sett-${sName}-a`);
      B('cobble', tx, 0.02, slabZ + (side === 1 ? 0.7 : -0.7), 2.0, 0.16, 0.5, `canal-sett-${sName}-b`);
      W('    stats.slabs++; stats.setts += 2;');
    }
    // bollard every 12 m (stretch-aligned), mooring ring (HEAVY) every ~10 m
    if (((sx + 900) / 8) % 3 === 0) {
      const qx = sx + 4;
      C('marbleDark', qx, 0.45, copeZ + side * 0.7, 0.4, 0.9, `canal-bollard-${sName}`);
      S('marble', qx, 0.95, copeZ + side * 0.7, 0.5, 0.25, 0.5, `canal-bollard-${sName}-cap`);
      W('    stats.bollards++;');
    }
    if (((sx + 900) / 8) % 2 === 0) {
      W('  if (BD >= 1) {');
      HC('steel', sx + 6, 0.75, copeZ - side * 0.15, 0.3, 0.5, `canal-moorring-${sName}`);
      W('    stats.rings++;');
      W('  }');
    }
    // recessed canal ladder every 24 m: side rails + 5 rungs (non-swimmer satire: "NO SWIM" city)
    if (((sx + 900) / 8) % 6 === 0) {
      const lx = sx + 1;
      B('steel', lx - 0.3, 0.1, copeZ - side * 0.55, 0.08, 2.0, 0.08, `canal-ladder-${sName}-railL`);
      B('steel', lx + 0.3, 0.1, copeZ - side * 0.55, 0.08, 2.0, 0.08, `canal-ladder-${sName}-railR`);
      for (let r = 0; r < 5; r++)
        B('steel', lx, -0.6 + r * 0.35, copeZ - side * 0.55, 0.68, 0.06, 0.06, `canal-ladder-${sName}-rung${r}`);
      W('    stats.ladders++;');
    }
    END();
    W('');
  }
}

// ============ 2. SOUTH ROWHOUSE STOOP BAYS (24 bays, face line z = 277.6) ============
// Each bay: 3 steps + platform (walkable surfaces) + cheek walls + door + fanlight +
// stepped awning + ground windows + 3 upper window rows + basement light + area rails.
// Heavy extras (BD + H): dentil cornice row, flower box blooms, hanging sign, chimney pots.
const bayNames = ['Muleteer', 'Lockkeeper', 'Towpath', 'Bargewright', 'Ropemaker', 'Chandler',
  'Packet', 'Waybill', 'Tollhouse', 'Spillway', 'Headgate', 'Tailrace', 'Cullvert', 'Sluice',
  'Paddle', 'Mooring', 'Gunwale', 'Tholepin', 'Wicket', 'Pound', 'Reach', 'Cut', 'Weighlock', 'Drydock'];
for (let bi = 0; bi < 24; bi++) {
  const bx = -892 + bi * 16;
  const bay = bayNames[bi];
  const awnMat = pick(['neonPink', 'winGold', 'neonCyan', 'brickNeo']);
  const glassMat = pick(['winCyan', 'winGold', 'glassDark']);
  W(`  // ---- stoop-bay-${bi} '${bay}' x ${bx} ----`);
  GUARD(bx, 276.6, 9.0);
  // steps up to the door: 3 treads with walkable surfaces + landing platform + surface
  const stepTops = [0.3, 0.6, 0.9];
  const stepZ = [275.9, 276.5, 277.1];
  for (let s = 0; s < 3; s++) {
    B('sidewalk', bx, stepTops[s] / 2, stepZ[s], 3.0, stepTops[s], 0.6, `stoop-${bay}-step${s}`);
    SB(bx, stepTops[s] + 0.02, stepZ[s], 3.0, 0.08, 0.6, `stoop-${bay}-step${s}-walk`);
    W('    stats.steps++; stats.stepSurfaces++; stats.surfaces++;');
  }
  B('sidewalk', bx, 0.525, 277.35, 3.0, 1.05, 0.6, `stoop-${bay}-landing`);
  SB(bx, 1.07, 277.35, 3.0, 0.08, 0.6, `stoop-${bay}-landing-walk`);
  W('    stats.steps++; stats.stepSurfaces++; stats.surfaces++;');
  // cheek walls flanking the steps
  B('brickNeo', bx - 1.7, 0.55, 276.5, 0.4, 1.1, 2.6, `stoop-${bay}-cheekL`);
  B('brickNeo', bx + 1.7, 0.55, 276.5, 0.4, 1.1, 2.6, `stoop-${bay}-cheekR`);
  B('marble', bx - 1.7, 1.15, 276.5, 0.5, 0.12, 2.7, `stoop-${bay}-cheekcapL`);
  B('marble', bx + 1.7, 1.15, 276.5, 0.5, 0.12, 2.7, `stoop-${bay}-cheekcapR`);
  // door + jambs + lintel + fanlight (door mass blocks: vaultable false)
  B('marble', bx - 1.15, 2.1, 277.5, 0.35, 2.6, 0.3, `stoop-${bay}-jambL`);
  B('marble', bx + 1.15, 2.1, 277.5, 0.35, 2.6, 0.3, `stoop-${bay}-jambR`);
  B('marbleDark', bx, 3.55, 277.5, 2.65, 0.3, 0.35, `stoop-${bay}-lintel`);
  B('trunk', bx, 2.05, 277.52, 1.9, 2.5, 0.18, `stoop-${bay}-door`);
  B('winGold', bx, 3.0, 277.5, 1.5, 0.5, 0.2, `stoop-${bay}-fanlight`);
  AC(bx, 2.0, 277.5, 2.4, 2.6, 0.5, `stoop-${bay}-door-mass`, 'building', false);
  W('    stats.doors++; stats.colliders++;');
  // stepped awning (canvas bars in satire-neon rotation) + brackets + valance
  B(awnMat, bx, 3.35, 276.85, 4.2, 0.1, 1.0, `stoop-${bay}-awn-slope1`);
  B(awnMat, bx, 3.1, 276.15, 4.2, 0.1, 0.9, `stoop-${bay}-awn-slope2`);
  B('marbleDark', bx, 2.9, 275.75, 4.2, 0.28, 0.08, `stoop-${bay}-awn-valance`);
  B('steel', bx - 1.9, 2.9, 276.4, 0.1, 1.1, 0.9, `stoop-${bay}-awn-bracketL`);
  B('steel', bx + 1.9, 2.9, 276.4, 0.1, 1.1, 0.9, `stoop-${bay}-awn-bracketR`);
  W('    stats.awnings++;');
  // ground-floor windows: sill + header + glass + 4 muntins + shutters
  for (const wx of [bx - 3.4, bx + 3.4]) {
    B('marble', wx, 1.7, 277.52, 1.9, 0.22, 0.3, `stoop-${bay}-gwin-sill`);
    B('marbleDark', wx, 3.6, 277.52, 2.0, 0.24, 0.32, `stoop-${bay}-gwin-header`);
    B(glassMat, wx, 2.65, 277.55, 1.5, 1.6, 0.12, `stoop-${bay}-gwin-glass`);
    B('steel', wx - 0.25, 2.65, 277.5, 0.06, 1.6, 0.06, `stoop-${bay}-gwin-mullV0`);
    B('steel', wx + 0.25, 2.65, 277.5, 0.06, 1.6, 0.06, `stoop-${bay}-gwin-mullV1`);
    B('steel', wx, 2.4, 277.5, 1.5, 0.06, 0.06, `stoop-${bay}-gwin-mullH0`);
    B('steel', wx, 2.9, 277.5, 1.5, 0.06, 0.06, `stoop-${bay}-gwin-mullH1`);
    B('trunk', wx - 1.15, 2.65, 277.5, 0.4, 1.7, 0.1, `stoop-${bay}-gwin-shutL`);
    B('trunk', wx + 1.15, 2.65, 277.5, 0.4, 1.7, 0.1, `stoop-${bay}-gwin-shutR`);
    W('    stats.windows++; stats.muntins += 4; stats.shutters += 2;');
  }
  // three upper window rows: sill + header + glass + 6 muntins + shutters
  for (let f = 0; f < 3; f++) {
    const wy = 5.2 + f * 3.2;
    for (const wx of [bx - 3.4, bx + 3.4]) {
      B('marble', wx, wy - 0.95, 277.52, 1.9, 0.22, 0.3, `stoop-${bay}-f${f}-sill`);
      B('marbleDark', wx, wy + 0.95, 277.52, 2.0, 0.24, 0.32, `stoop-${bay}-f${f}-header`);
      B(glassMat, wx, wy, 277.55, 1.5, 1.6, 0.12, `stoop-${bay}-f${f}-glass`);
      for (let mv = -1; mv <= 1; mv++)
        B('steel', wx + mv * 0.375, wy, 277.5, 0.05, 1.6, 0.05, `stoop-${bay}-f${f}-mullV${mv + 1}`);
      for (let mh = 0; mh < 3; mh++)
        B('steel', wx, wy - 0.53 + mh * 0.53, 277.5, 1.5, 0.05, 0.05, `stoop-${bay}-f${f}-mullH${mh}`);
      B('trunk', wx - 1.15, wy, 277.5, 0.4, 1.7, 0.1, `stoop-${bay}-f${f}-shutL`);
      B('trunk', wx + 1.15, wy, 277.5, 0.4, 1.7, 0.1, `stoop-${bay}-f${f}-shutR`);
      W('    stats.windows++; stats.muntins += 6; stats.shutters += 2;');
    }
  }
  // basement vent + area railing stubs at pavement level
  B('glassDark', bx + 2.6, 0.45, 277.55, 1.0, 0.6, 0.12, `stoop-${bay}-basement`);
  B('steel', bx + 2.0, 0.75, 276.9, 0.07, 0.7, 0.07, `stoop-${bay}-arearail0`);
  B('steel', bx + 3.2, 0.75, 276.9, 0.07, 0.7, 0.07, `stoop-${bay}-arearail1`);
  B('steel', bx + 2.6, 1.05, 276.9, 1.3, 0.07, 0.07, `stoop-${bay}-arearail-top`);
  W('    stats.bays++;');
  // ---- HEAVY bay extras (build-gated + runtime-gated; decor only, no colliders) ----
  W('  if (BD >= 1) {');
  for (let d = 0; d < 10; d++)
    HB('marbleDark', bx - 4.5 + d * 1.0, 13.1, 277.45, 0.5, 0.35, 0.4, `stoop-${bay}-dentil${d}`);
  W('    stats.dentils += 10;');
  HB('trunk', bx - 2.4, 1.35, 277.3, 1.6, 0.35, 0.4, `stoop-${bay}-flowerbox`);
  HB('concrete', bx - 2.4, 1.5, 277.3, 1.5, 0.12, 0.3, `stoop-${bay}-flowersoil`);
  for (let fl = 0; fl < 6; fl++)
    HS(pick(['blossom', 'foliage', 'neonPink']), bx - 3.0 + fl * 0.25, 1.75 + (fl % 2) * 0.12, 277.3, 0.22, 0.22, 0.22, `stoop-${bay}-bloom${fl}`);
  W('    stats.flowers += 6;');
  HB('steel', bx + 2.4, 3.6, 276.9, 0.08, 0.8, 0.08, `stoop-${bay}-signarm`);
  HB('marbleDark', bx + 2.4, 3.0, 276.9, 1.1, 0.7, 0.12, `stoop-${bay}-signboard`);
  HB('neonGold', bx + 2.4, 3.0, 276.82, 0.9, 0.12, 0.05, `stoop-${bay}-signtube`);
  W('    stats.signs++;');
  for (let cp = 0; cp < 4; cp++)
    HB('brickNeo', bx - 3 + cp * 2.0, 14.6, 279.5, 0.7, 1.6, 0.7, `stoop-${bay}-chimney${cp}`);
  W('    stats.chimneys += 4;');
  W('  }');
  END();
  W('');
}

// ============ 3. STRING LIGHTS ACROSS THE CANAL (25 spans, bulbs HEAVY) ============
// Catenary approximated by 3 straight runs; wire non-H, bulbs + drops BD/H-gated.
for (let si = 0; si < 25; si++) {
  const wx = -896 + si * 16;
  W(`  // ---- string-span-${si} x ${wx} ----`);
  GUARD(wx, 264, 12.0);
  B('steel', wx, 6.4, 258.5, 0.1, 0.1, 8.0, `string-${si}-runN`);
  B('steel', wx, 6.1, 264.0, 0.1, 0.1, 4.0, `string-${si}-runMid`);
  B('steel', wx, 6.4, 269.5, 0.1, 0.1, 8.0, `string-${si}-runS`);
  B('marbleDark', wx, 6.6, 254.6, 0.3, 0.5, 0.3, `string-${si}-anchorN`);
  B('marbleDark', wx, 6.6, 273.4, 0.3, 0.5, 0.3, `string-${si}-anchorS`);
  W('    stats.stringWires++;');
  W('  if (BD >= 1) {');
  for (let b = 0; b < 9; b++) {
    const bz = 256.5 + b * 2.0;
    const sag = 6.35 - Math.abs(b - 4) * 0.09;
    HC('steel', wx, sag + 0.25, bz, 0.04, 0.5, `string-${si}-drop${b}`);
    HS(pick(['winGold', 'winPink', 'winCyan']), wx, sag - 0.1, bz, 0.22, 0.28, 0.22, `string-${si}-bulb${b}`);
    W('    stats.bulbs++;');
  }
  W('  }');
  END();
  W('');
}

// ============ 4. LAMP ROWS (halos HEAVY) ============
// North towpath has room (z 251.8, step 24 m). South towpath is only 2 m wide, so south
// lamps share planter gaps (odd gi, offset +1.8 m), skipping the gi=19 gap (bridge x -580).
const lampParts = (lx, lz, armDir, sName, li) => {
  C('marbleDark', lx, 0.3, lz, 0.7, 0.6, `lamp-${sName}-${li}-base`);
  C('steel', lx, 2.6, lz, 0.28, 4.6, `lamp-${sName}-${li}-post`);
  C('marbleDark', lx, 4.4, lz, 0.4, 0.3, `lamp-${sName}-${li}-collar`);
  B('steel', lx, 4.95, lz + armDir * 0.5, 0.14, 0.14, 1.1, `lamp-${sName}-${li}-arm`);
  B('marbleDark', lx, 4.8, lz + armDir * 1.0, 0.5, 0.35, 0.5, `lamp-${sName}-${li}-head`);
  B('lampGlow', lx, 4.55, lz + armDir * 1.0, 0.34, 0.3, 0.34, `lamp-${sName}-${li}-glow`);
  W('    stats.lamps++;');
  W('  if (BD >= 1) {');
  HS('lampGlow', lx, 4.55, lz + armDir * 1.0, 0.8, 0.8, 0.8, `lamp-${sName}-${li}-halo`);
  W('    stats.halos++;');
  W('  }');
};
for (let li = 0; li < 16; li++) {
  const lx = -896 + li * 24;
  W(`  // ---- lamp-N-${li} x ${lx} ----`);
  GUARD(lx, 251.8, 3.0);
  lampParts(lx, 251.8, -1, 'N', li);
  END();
  W('');
}
let sli = 0;
for (let gi = 1; gi < 23; gi += 2) {
  if (gi === 11 || gi === 19) continue; // bridge landings x -708 / -580
  const lx = Math.round((-884 + gi * 16 + 1.8) * 1000) / 1000;
  W(`  // ---- lamp-S-${sli} x ${lx} (planter gap ${gi}) ----`);
  GUARD(lx, 276.9, 3.0);
  lampParts(lx, 276.9, -1, 'S', sli);
  sli++;
  END();
  W('');
}

// ============ 5. GAP BENCHES + PLANTERS (south towpath gaps between bays) ============
// Benches/planters sit under 1.5 m: blocking mass gets vaultable-true colliders.
for (let gi = 0; gi < 23; gi++) {
  // Footbridge decks land in gaps gi=4 (x -820), gi=11 (x -708), gi=19 (x -580): keep clear.
  if (gi === 4 || gi === 11 || gi === 19) continue;
  const gx = -884 + gi * 16;
  const gz = 276.5;
  if (gi % 2 === 0) {
    W(`  // ---- bench-gap-${gi} x ${gx} ----`);
    GUARD(gx, gz, 3.0);
    B('trunk', gx, 0.55, gz, 2.2, 0.12, 0.7, `bench-${gi}-seat`);
    B('trunk', gx, 0.95, gz + 0.3, 2.2, 0.5, 0.1, `bench-${gi}-back`);
    B('marbleDark', gx - 0.9, 0.25, gz, 0.15, 0.5, 0.6, `bench-${gi}-legL`);
    B('marbleDark', gx + 0.9, 0.25, gz, 0.15, 0.5, 0.6, `bench-${gi}-legR`);
    AC(gx, 0.6, gz, 2.2, 1.2, 0.8, `bench-${gi}-mass`, 'bench', true);
    W('    stats.benches++; stats.colliders++;');
    END();
  } else {
    W(`  // ---- planter-gap-${gi} x ${gx} ----`);
    GUARD(gx, gz, 3.0);
    B('concrete', gx, 0.4, gz, 1.6, 0.8, 0.9, `planter-${gi}-box`);
    B('marbleDark', gx, 0.85, gz, 1.7, 0.1, 1.0, `planter-${gi}-rim`);
    B('concrete', gx, 0.75, gz, 1.4, 0.12, 0.7, `planter-${gi}-soil`);
    S('foliage', gx, 1.35, gz, 0.9, 0.7, 0.7, `planter-${gi}-shrub`);
    S(pick(['blossom', 'foliage']), gx, 1.8, gz, 0.5, 0.4, 0.5, `planter-${gi}-top`);
    AC(gx, 0.5, gz, 1.6, 1.0, 0.9, `planter-${gi}-mass`, 'planter', true);
    W('    stats.planters++; stats.colliders++;');
    END();
  }
  W('');
}

// ============ 6. MOORED BARGES (8 hulls riding the canal water) ============
// Hulls float with waterline ~y 0: hull mass blocks (vaultable false, kind 'boat').
const bargeX = [-872, -836, -760, -724, -676, -640, -604, -568];
const bargeNames = ['Damn Lobbyist', 'Filbuster', 'Porkbarrel', 'Quorum Call', 'Rider Bill',
  'Veto Proof', 'Heck-No', 'Second Reading'];
for (let bi = 0; bi < 8; bi++) {
  const hx = bargeX[bi];
  const hz = bi % 2 === 0 ? 260.5 : 267.5;
  const hullMat = pick(['pentagonWall', 'trunk', 'marbleDark']);
  W(`  // ---- barge-${bi} '${bargeNames[bi]}' x ${hx} z ${hz} ----`);
  GUARD(hx, hz, 8.0);
  B(hullMat, hx, 0.1, hz, 10.0, 1.6, 3.6, `barge-${bi}-hull`);
  B('trunk', hx - 5.2, 0.35, hz, 1.2, 1.1, 3.0, `barge-${bi}-bow`);
  B('trunk', hx + 5.2, 0.35, hz, 1.2, 1.1, 3.0, `barge-${bi}-stern`);
  for (let st = 0; st < 3; st++)
    B('marbleDark', hx, 0.55 + st * 0.28, hz, 10.2, 0.1, 3.8, `barge-${bi}-strake${st}`);
  B('marble', hx, 1.0, hz - 1.7, 10.2, 0.18, 0.25, `barge-${bi}-gunwaleN`);
  B('marble', hx, 1.0, hz + 1.7, 10.2, 0.18, 0.25, `barge-${bi}-gunwaleS`);
  B('brickNeo', hx + 1.5, 1.9, hz, 3.0, 1.6, 2.4, `barge-${bi}-cabin`);
  B('marbleDark', hx + 1.5, 2.8, hz, 3.4, 0.2, 2.8, `barge-${bi}-cabinroof`);
  B('winGold', hx + 0.1, 1.9, hz, 0.16, 1.0, 0.8, `barge-${bi}-cabindoor`);
  B(pick(['cobble', 'concrete']), hx - 2.5, 1.15, hz, 2.6, 0.5, 2.6, `barge-${bi}-cargo`);
  C('trunk', hx - 3.5, 2.2, hz, 0.22, 4.0, `barge-${bi}-mast`);
  B('trunk', hx - 2.0, 3.6, hz, 3.2, 0.14, 0.14, `barge-${bi}-boom`);
  B('steel', hx - 4.5, 0.9, hz - 1.2, 2.2, 0.06, 0.06, `barge-${bi}-ropeN`);
  B('steel', hx - 4.5, 0.9, hz + 1.2, 2.2, 0.06, 0.06, `barge-${bi}-ropeS`);
  AC(hx, 0.6, hz, 11.4, 2.4, 3.8, `barge-${bi}-hull-mass`, 'boat', false);
  W('    stats.barges++; stats.colliders++;');
  END();
  W('');
}

// ============ 7. FOOTBRIDGES (3 spans with walkable decks + rail colliders) ============
// Deck z 250..277 (d 27, center 263.5), top y 1.3; steps land on both towpaths.
for (let bri = 0; bri < 3; bri++) {
  const BX = [-820, -708, -580][bri];
  const bName = ['Wicket', 'Quorum', 'Pork'][bri];
  W(`  // ---- footbridge-${bri} '${bName}' x ${BX} ----`);
  GUARD(BX, 264, 16.0);
  // piers + arch band + keystone
  B('concrete', BX, -0.2, 258.0, 4.6, 1.6, 1.2, `bridge-${bName}-pierN`);
  B('concrete', BX, -0.2, 270.0, 4.6, 1.6, 1.2, `bridge-${bName}-pierS`);
  for (let a = 0; a < 3; a++)
    B('marble', BX, 0.35, 258.5 + a * 5.5, 4.4, 0.5, 2.2, `bridge-${bName}-arch${a}`);
  B('winGold', BX, 0.62, 264.0, 4.4, 0.12, 0.6, `bridge-${bName}-keystone`);
  // deck + edge trim + walkable deck surface
  B('concrete', BX, 0.85, 263.5, 4.2, 0.9, 27.0, `bridge-${bName}-deck`);
  B('marble', BX - 1.95, 1.15, 263.5, 0.4, 0.5, 27.0, `bridge-${bName}-trimW`);
  B('marble', BX + 1.95, 1.15, 263.5, 0.4, 0.5, 27.0, `bridge-${bName}-trimE`);
  SB(BX, 1.32, 263.5, 4.2, 0.1, 27.0, `bridge-${bName}-deck-walk`);
  W('    stats.deckSurfaces++; stats.surfaces++;');
  // landing steps both ends with surfaces: south steps descend toward towpath (z 277.4 max)
  const stepRows = [
    [277.0, 1.0], [276.2, 0.7], [275.4, 0.4],
    [250.0, 1.0], [249.2, 0.7], [248.4, 0.4],
  ];
  for (let s = 0; s < stepRows.length; s++) {
    B('sidewalk', BX, stepRows[s][1] / 2, stepRows[s][0], 4.2, stepRows[s][1], 0.8, `bridge-${bName}-step${s}`);
    SB(BX, stepRows[s][1] + 0.02, stepRows[s][0], 4.2, 0.08, 0.8, `bridge-${bName}-step${s}-walk`);
    W('    stats.steps++; stats.stepSurfaces++; stats.surfaces++;');
  }
  // balusters + double rails both edges + rail colliders (vaultable false)
  for (const ex of [BX - 1.95, BX + 1.95]) {
    for (let k = 0; k < 27; k++)
      B('marble', ex, 1.7, 251.0 + k * 1.0, 0.12, 0.7, 0.12, `bridge-${bName}-bal${k}`);
    for (let k = 0; k < 7; k++) {
      const rz = 252.0 + k * 3.6;
      B('steel', ex, 2.1, rz, 0.1, 0.1, 3.6, `bridge-${bName}-railtop`);
      B('steel', ex, 1.7, rz, 0.08, 0.08, 3.6, `bridge-${bName}-railmid`);
    }
    AC(ex, 1.85, 263.5, 0.25, 1.1, 27.0, `bridge-${bName}-railmass`, 'rail', false);
    W('    stats.rails += 14; stats.balusters += 27; stats.railColliders++; stats.colliders++;');
  }
  // bridge lamps + satire sign board (HEAVY)
  C('steel', BX + 1.6, 2.6, 251.5, 0.24, 3.6, `bridge-${bName}-lampN-post`);
  B('lampGlow', BX + 1.6, 4.5, 251.5, 0.4, 0.35, 0.4, `bridge-${bName}-lampN-glow`);
  C('steel', BX + 1.6, 2.6, 275.9, 0.24, 3.6, `bridge-${bName}-lampS-post`);
  B('lampGlow', BX + 1.6, 4.5, 275.9, 0.4, 0.35, 0.4, `bridge-${bName}-lampS-glow`);
  W('    stats.lamps += 2;');
  W('  if (BD >= 1) {');
  HB('marbleDark', BX, 3.4, 263.5, 0.16, 0.9, 2.6, `bridge-${bName}-signboard`);
  HB('neonGold', BX - 0.1, 3.4, 263.5, 0.06, 0.12, 2.2, `bridge-${bName}-signtube0`);
  HB('neonCyan', BX - 0.1, 3.1, 263.5, 0.06, 0.12, 2.2, `bridge-${bName}-signtube1`);
  W('    stats.signs++;');
  W('  }');
  W('    stats.bridges++;');
  END();
  W('');
}

// ============ PER-FRAME DETAIL GATE (chunk culling runs first; this wins for heavy) ============
W('  // ============ PER-FRAME HOOKS (DETAIL gating for heavy trim) ============');
W('  let gcLastDetail = -2;');
W('  animated.push((t, dt, view, detail) => {');
W('    void t; void dt;');
W('    const d = (typeof detail === \'number\') ? detail : ((view && typeof view.detail === \'number\') ? view.detail : 3);');
W('    if (d !== gcLastDetail) {');
W('      gcLastDetail = d;');
W('      const show = d >= 1;');
W('      for (let i = 0; i < heavyDetail.length; i++) heavyDetail[i].setEnabled(show);');
W('    }');
W('  });');
W('  return { district: \'georgetown-canal\', structures: stats, heavy: heavyDetail.length };');
W('}');
W('');
W('export default buildGeorgetownCanal;');
W('');

// ---- write output + report bytes ----
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outPath = path.join(repoRoot, 'games', 'gravegain3dD', 'megadetail', 'georgetown-canal.js');
writeFileSync(outPath, out.join('\n'));
const bytes = out.join('\n').length;
console.log(`wrote ${outPath} (${bytes} bytes, ${mm} MM entries)`);

