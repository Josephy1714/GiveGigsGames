// georgetown-row.js - Georgetown canal-front megadetail: brick rowhouses + canal locks + footbridges + gas lamps + garden walls + church spire.
// KIT CONTRACT (scout result 1): entry export function buildGeorgetownRow(api, opts) takes the same api object
// applyHyperDensity receives: { scene, BABYLON, M, addBox, addCyl, addSphere, addDynBox, addSurfaceBox, addAABBCollider,
// ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, LANDMARKS, getPotomacCenterZ, getPotomacHalfWidth, getDistrictAt,
// rand, isWaterAt, isPointInAnyCircle, registerChunkMesh, towers, animated }. CALLER sets chunkingActive=true
// around the call so registerChunkMesh registers (helpers call it internally on every instance).
// RULES HONORED: shared M.* materials only (no new materials); static instances frozen+isPickable=false inside
// helpers (shared instanced sources); seeded api.rand() only (no Math.random); LOD/cull via registerChunkMesh +
// returned setDetail(d) handle for HEAVY meshes; DETAIL flag gates MED (detail>=1) and HEAVY (detail>=2) blocks;
// per-frame sign sway pushed into animated[] (consumed by city update); module exports no update of its own.
import { GEORGETOWN_CANAL } from '../../../gravegain3dD/city-data.js';
const CANAL = GEORGETOWN_CANAL || { x0: -904, x1: -504, z: 264, halfW: 9.6 };
export function buildGeorgetownRow(api, opts) {
  opts = opts || {};
  const { scene, BABYLON, M, addBox, addCyl, addSphere, addDynBox, addSurfaceBox, addAABBCollider, rand, animated } = api;
  const isWaterAt = api.isWaterAt; const isPointInAnyCircle = api.isPointInAnyCircle;
  const detail = (opts && typeof opts.detail === 'number') ? opts.detail : 3;
  const MED = detail >= 1; const HEAVY = detail >= 2;
  const R = () => rand();
  let n = 0;
  const heavyMeshes = [];
  const swayers = []; let swayerId = 0;
  const canalZ = CANAL.z; const halfW = CANAL.halfW;
  void halfW;
  function waterSkip(x, z) {
    if (typeof isWaterAt === 'function') { try { const w = isWaterAt(x, z); if (w && w.inWater) return true; } catch (e) {} }
    if (typeof isPointInAnyCircle === 'function') { try { if (isPointInAnyCircle(x, z)) return true; } catch (e) {} }
    return false;
  }
  // ROWHOUSE N-00 - 'Muleteer Row' - floors=4 bay=True shop=False garden=True
  if (!waterSkip(-897.83, 284.10)) {
  addBox(M.marbleDark, -897.83, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -897.83, 7.80, 284.10, 16.00, 13.40, 13.00, 0, false); n++;
  addBox(M.brickNeo, -905.53, 7.80, 277.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.brickNeo, -890.13, 7.80, 277.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.marble, -897.83, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -897.83, 13.90, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -897.83, 14.22, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -897.83, 14.48, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -897.83, 14.95, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -897.83, 15.48, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -897.83, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -897.83, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -897.83, 10.75, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -897.83, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-897.83, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -897.83, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -897.83, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -897.83, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -897.83, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -897.83, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -899.48, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -896.18, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -899.48, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -896.18, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -899.48, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -896.18, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -899.48, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -896.18, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -899.48, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -896.18, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -899.48, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -896.18, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -899.48, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -896.18, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -899.48, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -896.18, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -899.48, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -896.18, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -898.78, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -896.88, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -897.83, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -897.83, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winCyan, -897.83, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -897.83, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -897.33, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -902.03, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -902.03, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -902.03, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -902.03, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -902.03, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -902.03, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -903.03, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -901.03, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -893.63, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -893.63, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -893.63, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -893.63, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -893.63, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -893.63, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -894.63, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -892.63, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -902.03, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -902.03, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -902.03, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -902.03, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -902.03, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -902.03, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -903.03, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -901.03, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -893.63, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -893.63, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -893.63, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -893.63, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -893.63, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -893.63, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -894.63, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -892.63, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -902.03, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -902.03, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -902.03, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -902.03, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -902.03, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -902.03, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -897.83, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -897.83, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -897.83, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -897.83, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -897.83, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -897.83, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -893.63, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -893.63, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -893.63, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -893.63, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -893.63, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -893.63, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -902.03, 16.10, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -902.03, 13.95, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -902.03, 15.00, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -902.03, 15.00, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -902.03, 15.30, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -902.03, 14.65, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -897.83, 16.10, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -897.83, 13.95, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -897.83, 15.00, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -897.83, 15.00, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -897.83, 15.30, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -897.83, 14.65, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -893.63, 16.10, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -893.63, 13.95, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -893.63, 15.00, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -893.63, 15.00, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -893.63, 15.30, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -893.63, 14.65, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -897.83, 2.20, 276.75, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -897.83, 2.85, 276.75, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -897.83, 4.10, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -899.58, 4.10, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -896.08, 4.10, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -899.15, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -896.51, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -897.83, 7.20, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -899.58, 7.20, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -896.08, 7.20, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -899.15, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -896.51, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -897.83, 9.00, 276.65, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -897.83, 9.35, 276.85, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -899.13, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -897.83, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -896.53, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -892.03, 15.70, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -892.03, 17.45, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -892.31, 18.00, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -891.75, 18.00, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -892.03, 16.10, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -901.03, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -894.63, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -900.23, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -899.03, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -897.83, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -896.63, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -895.43, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -897.83, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.brickNeo, -903.03, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -892.63, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -903.03, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -892.63, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -905.53, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -905.53, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -900.53, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -900.53, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -895.13, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -895.13, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -890.13, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -890.13, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -905.03, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -904.41, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -903.79, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -903.17, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -902.55, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -901.93, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -901.31, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -900.69, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -903.03, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -892.63, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -903.03, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -892.63, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -903.03, 2.1, 272.80, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -892.63, 2.1, 272.80, 0.8, 0.6, 0.8)); n++; }
  }
  // ROWHOUSE N-01 - 'Lockkeeper Federal' - floors=3 bay=False shop=False garden=False
  if (!waterSkip(-880.35, 284.10)) {
  addBox(M.marbleDark, -880.35, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -880.35, 6.20, 284.10, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -888.05, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -872.65, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -880.35, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -880.35, 10.70, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -880.35, 11.02, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -880.35, 11.28, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -880.35, 11.75, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -880.35, 12.28, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -880.35, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -880.35, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -880.35, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-880.35, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -880.35, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -880.35, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -880.35, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -880.35, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -880.35, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -882.00, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -878.70, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -882.00, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -878.70, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -882.00, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -878.70, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -882.00, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -878.70, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -882.00, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -878.70, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -882.00, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -878.70, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -882.00, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -878.70, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -882.00, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -878.70, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -882.00, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -878.70, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -881.30, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -879.40, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -880.35, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -880.35, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -880.35, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -880.35, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -879.85, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -884.55, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -884.55, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -884.55, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -884.55, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -884.55, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -884.55, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -885.55, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -883.55, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -880.35, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -880.35, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -880.35, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -880.35, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -880.35, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -880.35, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -881.35, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -879.35, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -876.15, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -876.15, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -876.15, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -876.15, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -876.15, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -876.15, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -877.15, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -875.15, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -884.55, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -884.55, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -884.55, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -884.55, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -884.55, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -884.55, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -885.55, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -883.55, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -880.35, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -880.35, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -880.35, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -880.35, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -880.35, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -880.35, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -881.35, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -879.35, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -876.15, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -876.15, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -876.15, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -876.15, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -876.15, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -876.15, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -877.15, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -875.15, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -884.55, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -884.55, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -884.55, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -884.55, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -884.55, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -884.55, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -880.35, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -880.35, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -880.35, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -880.35, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -880.35, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -880.35, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -876.15, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -876.15, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -876.15, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -876.15, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -876.15, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -876.15, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -874.55, 12.50, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -874.55, 14.25, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -874.83, 14.80, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -874.27, 14.80, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -874.55, 12.90, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -883.55, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -877.15, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -882.75, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -881.55, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -880.35, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -879.15, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -877.95, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -880.35, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addCyl(M.marbleDark, -873.55, 0.25, 273.00, 0.70, 0.50, false); n++;
  addCyl(M.steel, -873.55, 2.60, 273.00, 0.22, 4.60, false); n++;
  addCyl(M.steel, -873.55, 4.60, 273.00, 0.30, 0.25, false); n++;
  addBox(M.lampGlow, -873.55, 5.10, 273.00, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.steel, -873.55, 5.55, 273.00, 0.70, 0.15, 0.70, 0, false); n++;
  addSphere(M.steel, -873.55, 5.75, 273.00, 0.12, 0.14, 0.12); n++;
  addBox(M.steel, -873.55, 3.40, 273.00, 0.50, 0.08, 0.08, 0, false); n++;
  }
  // ROWHOUSE N-02 - 'Towpath Colonial' - floors=3 bay=False shop=False garden=True
  if (!waterSkip(-861.94, 284.10)) {
  addBox(M.marbleDark, -861.94, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -861.94, 6.20, 284.10, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -869.64, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -854.24, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -861.94, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -861.94, 10.70, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -861.94, 11.02, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -861.94, 11.28, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -861.94, 11.75, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -861.94, 12.28, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -861.94, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -861.94, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -861.94, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-861.94, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -861.94, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -861.94, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -861.94, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -861.94, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -861.94, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -863.59, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -860.29, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -863.59, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -860.29, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -863.59, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -860.29, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -863.59, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -860.29, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -863.59, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -860.29, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -863.59, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -860.29, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -863.59, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -860.29, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -863.59, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -860.29, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -863.59, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -860.29, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -862.89, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -860.99, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -861.94, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -861.94, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -861.94, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -861.94, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -861.44, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -866.14, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -866.14, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -866.14, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -866.14, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -866.14, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -866.14, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -867.14, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -865.14, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -861.94, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -861.94, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -861.94, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -861.94, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -861.94, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -861.94, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -862.94, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -860.94, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -857.74, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -857.74, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -857.74, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -857.74, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -857.74, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -857.74, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -858.74, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -856.74, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -866.14, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -866.14, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -866.14, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -866.14, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -866.14, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -866.14, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -867.14, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -865.14, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -861.94, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -861.94, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -861.94, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -861.94, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -861.94, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -861.94, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -862.94, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -860.94, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -857.74, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -857.74, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -857.74, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -857.74, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -857.74, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -857.74, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -858.74, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -856.74, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -866.14, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -866.14, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -866.14, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -866.14, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -866.14, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -866.14, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -861.94, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -861.94, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -861.94, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -861.94, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -861.94, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -861.94, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -857.74, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -857.74, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -857.74, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -857.74, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -857.74, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -857.74, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -856.14, 12.50, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -856.14, 14.25, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -856.42, 14.80, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -855.86, 14.80, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -856.14, 12.90, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -865.14, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -858.74, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -864.34, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -863.14, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -861.94, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -860.74, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -859.54, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -861.94, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.brickNeo, -867.14, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -856.74, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -867.14, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -856.74, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -869.64, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -869.64, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -864.64, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -864.64, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -859.24, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -859.24, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -854.24, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -854.24, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -869.14, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -868.52, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -867.90, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -867.28, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -866.66, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -866.04, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -865.42, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -864.80, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -867.14, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -856.74, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -867.14, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -856.74, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -867.14, 2.1, 272.80, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -856.74, 2.1, 272.80, 0.8, 0.6, 0.8)); n++; }
  }
  // ROWHOUSE N-03 - 'Towpath Colonial' - floors=3 bay=False shop=False garden=False
  if (!waterSkip(-843.76, 284.10)) {
  addBox(M.marbleDark, -843.76, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -843.76, 6.20, 284.10, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -851.46, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -836.06, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -843.76, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -843.76, 10.70, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -843.76, 11.02, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -843.76, 11.28, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -843.76, 11.75, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -843.76, 12.28, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -843.76, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -843.76, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -843.76, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-843.76, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -843.76, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -843.76, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -843.76, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -843.76, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -843.76, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -845.41, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -842.11, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -845.41, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -842.11, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -845.41, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -842.11, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -845.41, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -842.11, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -845.41, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -842.11, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -845.41, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -842.11, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -845.41, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -842.11, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -845.41, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -842.11, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -845.41, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -842.11, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -844.71, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -842.81, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -843.76, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -843.76, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -843.76, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -843.76, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -843.26, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -847.96, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -847.96, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -847.96, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -847.96, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -847.96, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -847.96, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -848.96, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -846.96, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -843.76, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -843.76, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -843.76, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -843.76, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -843.76, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -843.76, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -844.76, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -842.76, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -839.56, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -839.56, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -839.56, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -839.56, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -839.56, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -839.56, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -840.56, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -838.56, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -847.96, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -847.96, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -847.96, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -847.96, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -847.96, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -847.96, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -848.96, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -846.96, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -843.76, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -843.76, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -843.76, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -843.76, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -843.76, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -843.76, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -844.76, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -842.76, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -839.56, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -839.56, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -839.56, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -839.56, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -839.56, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -839.56, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -840.56, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -838.56, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -847.96, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -847.96, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -847.96, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -847.96, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -847.96, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -847.96, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -843.76, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -843.76, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -843.76, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -843.76, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -843.76, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -843.76, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -839.56, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -839.56, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -839.56, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -839.56, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -839.56, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -839.56, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -837.96, 12.50, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -837.96, 14.25, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -838.24, 14.80, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -837.68, 14.80, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -837.96, 12.90, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -846.96, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -840.56, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -846.16, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -844.96, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -843.76, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -842.56, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -841.36, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -843.76, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  }
  // ROWHOUSE N-04 - 'Coal Yard Duplex' - floors=3 bay=True shop=True garden=True
  if (!waterSkip(-825.64, 284.10)) {
  addBox(M.marbleDark, -825.64, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -825.64, 6.20, 284.10, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -833.34, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -817.94, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -825.64, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -825.64, 10.70, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -825.64, 11.02, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -825.64, 11.28, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -825.64, 11.75, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -825.64, 12.28, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -825.64, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -825.64, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -825.64, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-825.64, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -825.64, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -825.64, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -825.64, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -825.64, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -825.64, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -827.29, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -823.99, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -827.29, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -823.99, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -827.29, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -823.99, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -827.29, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -823.99, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -827.29, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -823.99, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -827.29, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -823.99, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -827.29, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -823.99, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -827.29, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -823.99, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -827.29, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -823.99, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -826.59, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -824.69, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -825.64, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -825.64, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -825.64, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -825.64, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -825.14, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -829.84, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -829.84, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -829.84, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -829.84, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -829.84, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -829.84, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -830.84, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -828.84, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -821.44, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -821.44, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -821.44, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -821.44, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -821.44, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -821.44, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -822.44, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -820.44, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -829.84, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -829.84, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -829.84, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -829.84, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -829.84, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -829.84, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -830.84, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -828.84, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -821.44, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -821.44, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -821.44, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -821.44, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -821.44, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -821.44, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -822.44, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -820.44, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -829.84, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -829.84, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -829.84, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -829.84, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -829.84, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -829.84, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -825.64, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -825.64, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -825.64, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -825.64, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -825.64, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -825.64, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -821.44, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -821.44, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -821.44, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -821.44, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -821.44, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -821.44, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -825.64, 2.20, 276.75, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -825.64, 2.85, 276.75, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -825.64, 4.10, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -827.39, 4.10, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -823.89, 4.10, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -826.96, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -824.32, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -825.64, 7.20, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -827.39, 7.20, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -823.89, 7.20, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -826.96, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -824.32, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -825.64, 9.00, 276.65, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -825.64, 9.35, 276.85, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -826.94, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -825.64, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -824.34, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -819.84, 12.50, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -819.84, 14.25, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -820.12, 14.80, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -819.56, 14.80, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -819.84, 12.90, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -828.84, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -822.44, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -828.04, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -826.84, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -825.64, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -824.44, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -823.24, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -825.64, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.marbleDark, -828.14, 2.20, 277.25, 5.50, 2.60, 0.30, 0, false); n++;
  addBox(M.glassDark, -828.14, 2.10, 277.15, 4.60, 1.80, 0.16, 0, false); n++;
  addBox(M.neonGold, -828.14, 3.75, 277.10, 5.70, 0.28, 0.20, 0, false); n++;
  addBox(M.marble, -828.14, 4.15, 277.20, 5.90, 0.35, 0.40, 0, false); n++;
  { const px = -822.24, py = 4.6, pz = 276.00;
    const pivot = new BABYLON.TransformNode('gr-sign-' + (swayerId++), scene);
    pivot.position.set(px, py, pz);
  addBox(M.steel, -822.24, 5.10, 276.80, 0.14, 0.14, 1.80, 0, false); n++;
    addDynBox(M.marbleDark, pivot, 0, -0.55, 0, 0.18, 0.9, 1.4); n++;
    addDynBox(M.neonGold, pivot, 0.11, -0.55, 0, 0.04, 0.7, 1.2); n++;
    addDynBox(M.neonGold, pivot, -0.11, -0.55, 0, 0.04, 0.7, 1.2); n++;
    swayers.push({ node: pivot, phase: R() * 6.28 }); }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -828.14, 1.15, 277.10, 4.6, 0.14, 0.12, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -831.04, 2.2, 277.10, 0.12, 2.6, 0.12, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -825.24, 2.2, 277.10, 0.12, 2.6, 0.12, 0, false)); n++; }
  addBox(M.brickNeo, -830.84, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -820.44, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -830.84, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -820.44, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -833.34, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -833.34, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -828.34, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -828.34, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -822.94, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -822.94, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -817.94, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -817.94, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -832.84, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -832.22, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -831.60, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -830.98, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -830.36, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -829.74, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -829.12, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -828.50, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -830.84, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -820.44, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -830.84, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -820.44, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -830.84, 2.1, 272.80, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -820.44, 2.1, 272.80, 0.8, 0.6, 0.8)); n++; }
  addCyl(M.marbleDark, -818.84, 0.25, 273.00, 0.70, 0.50, false); n++;
  addCyl(M.steel, -818.84, 2.60, 273.00, 0.22, 4.60, false); n++;
  addCyl(M.steel, -818.84, 4.60, 273.00, 0.30, 0.25, false); n++;
  addBox(M.lampGlow, -818.84, 5.10, 273.00, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.steel, -818.84, 5.55, 273.00, 0.70, 0.15, 0.70, 0, false); n++;
  addSphere(M.steel, -818.84, 5.75, 273.00, 0.12, 0.14, 0.12); n++;
  addBox(M.steel, -818.84, 3.40, 273.00, 0.50, 0.08, 0.08, 0, false); n++;
  }
  // ROWHOUSE N-05 - 'Canal Merchant Triple' - floors=3 bay=True shop=False garden=False
  if (!waterSkip(-808.27, 284.10)) {
  addBox(M.marbleDark, -808.27, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -808.27, 6.20, 284.10, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -815.97, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -800.57, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -808.27, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -808.27, 10.70, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -808.27, 11.02, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -808.27, 11.28, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -808.27, 11.75, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -808.27, 12.28, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -808.27, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -808.27, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -808.27, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-808.27, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -808.27, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -808.27, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -808.27, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -808.27, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -808.27, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -809.92, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -806.62, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -809.92, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -806.62, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -809.92, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -806.62, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -809.92, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -806.62, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -809.92, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -806.62, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -809.92, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -806.62, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -809.92, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -806.62, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -809.92, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -806.62, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -809.92, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -806.62, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -809.22, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -807.32, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -808.27, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -808.27, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -808.27, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -808.27, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -807.77, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -812.47, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -812.47, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -812.47, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -812.47, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -812.47, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -812.47, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -813.47, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -811.47, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -804.07, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -804.07, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -804.07, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -804.07, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -804.07, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -804.07, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -805.07, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -803.07, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -812.47, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -812.47, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -812.47, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -812.47, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -812.47, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -812.47, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -813.47, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -811.47, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -804.07, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -804.07, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -804.07, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -804.07, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -804.07, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -804.07, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -805.07, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -803.07, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -812.47, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -812.47, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -812.47, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -812.47, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -812.47, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -812.47, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -808.27, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -808.27, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -808.27, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -808.27, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -808.27, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -808.27, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -804.07, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -804.07, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -804.07, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -804.07, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -804.07, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -804.07, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -808.27, 2.20, 276.75, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -808.27, 2.85, 276.75, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -808.27, 4.10, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -810.02, 4.10, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -806.52, 4.10, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -809.59, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -806.95, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -808.27, 7.20, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -810.02, 7.20, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -806.52, 7.20, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -809.59, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -806.95, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -808.27, 9.00, 276.65, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -808.27, 9.35, 276.85, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -809.57, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -808.27, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -806.97, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -802.47, 12.50, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -802.47, 14.25, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -802.75, 14.80, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -802.19, 14.80, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -802.47, 12.90, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -811.47, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -805.07, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -810.67, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -809.47, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -808.27, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -807.07, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -805.87, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -808.27, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  }
  // ROWHOUSE N-06 - 'Flour Mill House' - floors=3 bay=True shop=False garden=True
  if (!waterSkip(-789.88, 284.10)) {
  addBox(M.marbleDark, -789.88, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -789.88, 6.20, 284.10, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -797.58, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -782.18, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -789.88, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -789.88, 10.70, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -789.88, 11.02, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -789.88, 11.28, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -789.88, 11.75, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -789.88, 12.28, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -789.88, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -789.88, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -789.88, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-789.88, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -789.88, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -789.88, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -789.88, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -789.88, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -789.88, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -791.53, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -788.23, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -791.53, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -788.23, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -791.53, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -788.23, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -791.53, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -788.23, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -791.53, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -788.23, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -791.53, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -788.23, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -791.53, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -788.23, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -791.53, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -788.23, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -791.53, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -788.23, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -790.83, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -788.93, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -789.88, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -789.88, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -789.88, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -789.88, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -789.38, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -794.08, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -794.08, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -794.08, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -794.08, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -794.08, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -794.08, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -795.08, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -793.08, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -785.68, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -785.68, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -785.68, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -785.68, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -785.68, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -785.68, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -786.68, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -784.68, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -794.08, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -794.08, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -794.08, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -794.08, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -794.08, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -794.08, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -795.08, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -793.08, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -785.68, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -785.68, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -785.68, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -785.68, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -785.68, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -785.68, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -786.68, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -784.68, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -794.08, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -794.08, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -794.08, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -794.08, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -794.08, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -794.08, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -789.88, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -789.88, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -789.88, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -789.88, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -789.88, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -789.88, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -785.68, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -785.68, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -785.68, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -785.68, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -785.68, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -785.68, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -789.88, 2.20, 276.75, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -789.88, 2.85, 276.75, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -789.88, 4.10, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -791.63, 4.10, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -788.13, 4.10, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -791.20, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -788.56, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -789.88, 7.20, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -791.63, 7.20, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -788.13, 7.20, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -791.20, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -788.56, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -789.88, 9.00, 276.65, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -789.88, 9.35, 276.85, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -791.18, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -789.88, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -788.58, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -784.08, 12.50, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -784.08, 14.25, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -784.36, 14.80, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -783.80, 14.80, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -784.08, 12.90, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -793.08, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -786.68, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -792.28, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -791.08, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -789.88, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -788.68, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -787.48, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -789.88, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.brickNeo, -795.08, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -784.68, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -795.08, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -784.68, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -797.58, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -797.58, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -792.58, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -792.58, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -787.18, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -787.18, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -782.18, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -782.18, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -797.08, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -796.46, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -795.84, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -795.22, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -794.60, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -793.98, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -793.36, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -792.74, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -795.08, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -784.68, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -795.08, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -784.68, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -795.08, 2.1, 272.80, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -784.68, 2.1, 272.80, 0.8, 0.6, 0.8)); n++; }
  }
  // ROWHOUSE N-07 - 'Packet Boat House' - floors=3 bay=True shop=False garden=False
  if (!waterSkip(-772.15, 284.10)) {
  addBox(M.marbleDark, -772.15, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -772.15, 6.20, 284.10, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -779.85, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -764.45, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -772.15, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -772.15, 10.70, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -772.15, 11.02, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -772.15, 11.28, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -772.15, 11.75, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -772.15, 12.28, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -772.15, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -772.15, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -772.15, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-772.15, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -772.15, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -772.15, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -772.15, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -772.15, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -772.15, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -773.80, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -770.50, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -773.80, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -770.50, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -773.80, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -770.50, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -773.80, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -770.50, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -773.80, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -770.50, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -773.80, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -770.50, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -773.80, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -770.50, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -773.80, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -770.50, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -773.80, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -770.50, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -773.10, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -771.20, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -772.15, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -772.15, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -772.15, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -772.15, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -771.65, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -776.35, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -776.35, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -776.35, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -776.35, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -776.35, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -776.35, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -777.35, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -775.35, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -767.95, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -767.95, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -767.95, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -767.95, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -767.95, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -767.95, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -768.95, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -766.95, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -776.35, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -776.35, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -776.35, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -776.35, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -776.35, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -776.35, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -777.35, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -775.35, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -767.95, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -767.95, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -767.95, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -767.95, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -767.95, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -767.95, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -768.95, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -766.95, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -776.35, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -776.35, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -776.35, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -776.35, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -776.35, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -776.35, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -772.15, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -772.15, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -772.15, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -772.15, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -772.15, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -772.15, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -767.95, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -767.95, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -767.95, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -767.95, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -767.95, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -767.95, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -772.15, 2.20, 276.75, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -772.15, 2.85, 276.75, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -772.15, 4.10, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -773.90, 4.10, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -770.40, 4.10, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -773.47, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -770.83, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -772.15, 7.20, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -773.90, 7.20, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -770.40, 7.20, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -773.47, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -770.83, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -772.15, 9.00, 276.65, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -772.15, 9.35, 276.85, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -773.45, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -772.15, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -770.85, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -766.35, 12.50, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -766.35, 14.25, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -766.63, 14.80, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -766.07, 14.80, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -766.35, 12.90, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -775.35, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -768.95, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -774.55, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -773.35, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -772.15, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -770.95, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -769.75, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -772.15, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addCyl(M.marbleDark, -765.35, 0.25, 273.00, 0.70, 0.50, false); n++;
  addCyl(M.steel, -765.35, 2.60, 273.00, 0.22, 4.60, false); n++;
  addCyl(M.steel, -765.35, 4.60, 273.00, 0.30, 0.25, false); n++;
  addBox(M.lampGlow, -765.35, 5.10, 273.00, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.steel, -765.35, 5.55, 273.00, 0.70, 0.15, 0.70, 0, false); n++;
  addSphere(M.steel, -765.35, 5.75, 273.00, 0.12, 0.14, 0.12); n++;
  addBox(M.steel, -765.35, 3.40, 273.00, 0.50, 0.08, 0.08, 0, false); n++;
  }
  // ROWHOUSE N-08 - 'Lockkeeper Federal' - floors=4 bay=False shop=False garden=True
  if (!waterSkip(-753.69, 284.10)) {
  addBox(M.marbleDark, -753.69, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -753.69, 7.80, 284.10, 16.00, 13.40, 13.00, 0, false); n++;
  addBox(M.brickNeo, -761.39, 7.80, 277.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.brickNeo, -745.99, 7.80, 277.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.marble, -753.69, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -753.69, 13.90, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -753.69, 14.22, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -753.69, 14.48, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -753.69, 14.95, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -753.69, 15.48, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -753.69, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -753.69, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -753.69, 10.75, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -753.69, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-753.69, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -753.69, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -753.69, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -753.69, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -753.69, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -753.69, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -755.34, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -752.04, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -755.34, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -752.04, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -755.34, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -752.04, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -755.34, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -752.04, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -755.34, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -752.04, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -755.34, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -752.04, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -755.34, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -752.04, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -755.34, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -752.04, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -755.34, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -752.04, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -754.64, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -752.74, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -753.69, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -753.69, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -753.69, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -753.69, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -753.19, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -757.89, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -757.89, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -757.89, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -757.89, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -757.89, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -757.89, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -758.89, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -756.89, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -753.69, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -753.69, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -753.69, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -753.69, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -753.69, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -753.69, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -754.69, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -752.69, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -749.49, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -749.49, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -749.49, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -749.49, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -749.49, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -749.49, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -750.49, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -748.49, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -757.89, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -757.89, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -757.89, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -757.89, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -757.89, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -757.89, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -758.89, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -756.89, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -753.69, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -753.69, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -753.69, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -753.69, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -753.69, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -753.69, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -754.69, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -752.69, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -749.49, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -749.49, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -749.49, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -749.49, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -749.49, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -749.49, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -750.49, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -748.49, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -757.89, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -757.89, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -757.89, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -757.89, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -757.89, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -757.89, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -753.69, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -753.69, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -753.69, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -753.69, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -753.69, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -753.69, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -749.49, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -749.49, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -749.49, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -749.49, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -749.49, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -749.49, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -757.89, 16.10, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -757.89, 13.95, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -757.89, 15.00, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -757.89, 15.00, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -757.89, 15.30, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -757.89, 14.65, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -753.69, 16.10, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -753.69, 13.95, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -753.69, 15.00, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -753.69, 15.00, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -753.69, 15.30, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -753.69, 14.65, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -749.49, 16.10, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -749.49, 13.95, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -749.49, 15.00, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -749.49, 15.00, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -749.49, 15.30, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -749.49, 14.65, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -747.89, 15.70, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -747.89, 17.45, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -748.17, 18.00, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -747.61, 18.00, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -747.89, 16.10, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -756.89, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -750.49, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -756.09, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -754.89, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -753.69, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -752.49, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -751.29, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -753.69, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.brickNeo, -758.89, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -748.49, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -758.89, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -748.49, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -761.39, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -761.39, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -756.39, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -756.39, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -750.99, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -750.99, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -745.99, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -745.99, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -760.89, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -760.27, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -759.65, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -759.03, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -758.41, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -757.79, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -757.17, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -756.55, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -758.89, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -748.49, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -758.89, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -748.49, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -758.89, 2.1, 272.80, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -748.49, 2.1, 272.80, 0.8, 0.6, 0.8)); n++; }
  }
  // ROWHOUSE N-09 - 'Canal Merchant Triple' - floors=3 bay=True shop=True garden=False
  if (!waterSkip(-736.17, 284.10)) {
  addBox(M.marbleDark, -736.17, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -736.17, 6.20, 284.10, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -743.87, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -728.47, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -736.17, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -736.17, 10.70, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -736.17, 11.02, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -736.17, 11.28, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -736.17, 11.75, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -736.17, 12.28, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -736.17, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -736.17, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -736.17, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-736.17, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -736.17, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -736.17, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -736.17, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -736.17, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -736.17, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -737.82, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -734.52, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -737.82, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -734.52, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -737.82, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -734.52, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -737.82, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -734.52, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -737.82, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -734.52, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -737.82, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -734.52, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -737.82, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -734.52, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -737.82, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -734.52, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -737.82, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -734.52, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -737.12, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -735.22, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -736.17, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -736.17, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -736.17, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -736.17, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -735.67, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -740.37, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -740.37, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -740.37, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -740.37, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -740.37, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -740.37, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -741.37, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -739.37, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -731.97, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -731.97, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -731.97, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -731.97, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -731.97, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -731.97, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -732.97, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -730.97, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -740.37, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -740.37, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -740.37, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -740.37, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -740.37, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -740.37, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -741.37, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -739.37, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -731.97, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -731.97, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -731.97, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -731.97, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -731.97, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -731.97, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -732.97, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -730.97, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -740.37, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -740.37, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -740.37, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -740.37, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -740.37, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -740.37, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -736.17, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -736.17, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -736.17, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -736.17, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -736.17, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -736.17, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -731.97, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -731.97, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -731.97, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -731.97, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -731.97, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -731.97, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -736.17, 2.20, 276.75, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -736.17, 2.85, 276.75, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -736.17, 4.10, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -737.92, 4.10, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -734.42, 4.10, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -737.49, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -734.85, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -736.17, 7.20, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -737.92, 7.20, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -734.42, 7.20, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -737.49, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -734.85, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -736.17, 9.00, 276.65, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -736.17, 9.35, 276.85, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -737.47, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -736.17, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -734.87, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -730.37, 12.50, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -730.37, 14.25, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -730.65, 14.80, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -730.09, 14.80, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -730.37, 12.90, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -739.37, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -732.97, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -738.57, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -737.37, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -736.17, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -734.97, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -733.77, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -736.17, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.marbleDark, -738.67, 2.20, 277.25, 5.50, 2.60, 0.30, 0, false); n++;
  addBox(M.glassDark, -738.67, 2.10, 277.15, 4.60, 1.80, 0.16, 0, false); n++;
  addBox(M.neonGold, -738.67, 3.75, 277.10, 5.70, 0.28, 0.20, 0, false); n++;
  addBox(M.marble, -738.67, 4.15, 277.20, 5.90, 0.35, 0.40, 0, false); n++;
  { const px = -732.77, py = 4.6, pz = 276.00;
    const pivot = new BABYLON.TransformNode('gr-sign-' + (swayerId++), scene);
    pivot.position.set(px, py, pz);
  addBox(M.steel, -732.77, 5.10, 276.80, 0.14, 0.14, 1.80, 0, false); n++;
    addDynBox(M.marbleDark, pivot, 0, -0.55, 0, 0.18, 0.9, 1.4); n++;
    addDynBox(M.neonGold, pivot, 0.11, -0.55, 0, 0.04, 0.7, 1.2); n++;
    addDynBox(M.neonGold, pivot, -0.11, -0.55, 0, 0.04, 0.7, 1.2); n++;
    swayers.push({ node: pivot, phase: R() * 6.28 }); }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -738.67, 1.15, 277.10, 4.6, 0.14, 0.12, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -741.57, 2.2, 277.10, 0.12, 2.6, 0.12, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -735.77, 2.2, 277.10, 0.12, 2.6, 0.12, 0, false)); n++; }
  }
  // ROWHOUSE N-10 - 'Coal Yard Duplex' - floors=3 bay=True shop=False garden=True
  if (!waterSkip(-717.63, 284.10)) {
  addBox(M.marbleDark, -717.63, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -717.63, 6.20, 284.10, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -725.33, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -709.93, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -717.63, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -717.63, 10.70, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -717.63, 11.02, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -717.63, 11.28, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -717.63, 11.75, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -717.63, 12.28, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -717.63, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -717.63, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -717.63, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-717.63, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -717.63, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -717.63, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -717.63, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -717.63, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -717.63, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -719.28, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -715.98, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -719.28, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -715.98, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -719.28, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -715.98, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -719.28, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -715.98, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -719.28, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -715.98, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -719.28, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -715.98, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -719.28, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -715.98, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -719.28, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -715.98, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -719.28, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -715.98, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -718.58, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -716.68, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -717.63, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -717.63, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winCyan, -717.63, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -717.63, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -717.13, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -721.83, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -721.83, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -721.83, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -721.83, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -721.83, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -721.83, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -722.83, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -720.83, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -713.43, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -713.43, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -713.43, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -713.43, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -713.43, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -713.43, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -714.43, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -712.43, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -721.83, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -721.83, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -721.83, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -721.83, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -721.83, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -721.83, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -722.83, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -720.83, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -713.43, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -713.43, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -713.43, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -713.43, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -713.43, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -713.43, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -714.43, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -712.43, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -721.83, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -721.83, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -721.83, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -721.83, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -721.83, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -721.83, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -717.63, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -717.63, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -717.63, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -717.63, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -717.63, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -717.63, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -713.43, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -713.43, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -713.43, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -713.43, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -713.43, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -713.43, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -717.63, 2.20, 276.75, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -717.63, 2.85, 276.75, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -717.63, 4.10, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -719.38, 4.10, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -715.88, 4.10, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -718.95, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -716.31, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -717.63, 7.20, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -719.38, 7.20, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -715.88, 7.20, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -718.95, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -716.31, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -717.63, 9.00, 276.65, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -717.63, 9.35, 276.85, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -718.93, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -717.63, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -716.33, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -711.83, 12.50, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -711.83, 14.25, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -712.11, 14.80, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -711.55, 14.80, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -711.83, 12.90, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -720.83, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -714.43, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -720.03, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -718.83, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -717.63, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -716.43, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -715.23, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -717.63, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.brickNeo, -722.83, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -712.43, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -722.83, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -712.43, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -725.33, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -725.33, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -720.33, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -720.33, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -714.93, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -714.93, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -709.93, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -709.93, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -724.83, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -724.21, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -723.59, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -722.97, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -722.35, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -721.73, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -721.11, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -720.49, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -722.83, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -712.43, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -722.83, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -712.43, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -722.83, 2.1, 272.80, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -712.43, 2.1, 272.80, 0.8, 0.6, 0.8)); n++; }
  addCyl(M.marbleDark, -710.83, 0.25, 273.00, 0.70, 0.50, false); n++;
  addCyl(M.steel, -710.83, 2.60, 273.00, 0.22, 4.60, false); n++;
  addCyl(M.steel, -710.83, 4.60, 273.00, 0.30, 0.25, false); n++;
  addBox(M.lampGlow, -710.83, 5.10, 273.00, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.steel, -710.83, 5.55, 273.00, 0.70, 0.15, 0.70, 0, false); n++;
  addSphere(M.steel, -710.83, 5.75, 273.00, 0.12, 0.14, 0.12); n++;
  addBox(M.steel, -710.83, 3.40, 273.00, 0.50, 0.08, 0.08, 0, false); n++;
  }
  // ROWHOUSE N-11 - 'Canal Merchant Triple' - floors=3 bay=True shop=False garden=False
  if (!waterSkip(-700.26, 284.10)) {
  addBox(M.marbleDark, -700.26, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -700.26, 6.20, 284.10, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -707.96, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -692.56, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -700.26, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -700.26, 10.70, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -700.26, 11.02, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -700.26, 11.28, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -700.26, 11.75, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -700.26, 12.28, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -700.26, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -700.26, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -700.26, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-700.26, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -700.26, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -700.26, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -700.26, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -700.26, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -700.26, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -701.91, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -698.61, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -701.91, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -698.61, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -701.91, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -698.61, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -701.91, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -698.61, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -701.91, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -698.61, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -701.91, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -698.61, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -701.91, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -698.61, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -701.91, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -698.61, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -701.91, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -698.61, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -701.21, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -699.31, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -700.26, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -700.26, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -700.26, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -700.26, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -699.76, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -704.46, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -704.46, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -704.46, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -704.46, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -704.46, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -704.46, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -705.46, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -703.46, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -696.06, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -696.06, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -696.06, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -696.06, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -696.06, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -696.06, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -697.06, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -695.06, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -704.46, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -704.46, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -704.46, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -704.46, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -704.46, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -704.46, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -705.46, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -703.46, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -696.06, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -696.06, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -696.06, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -696.06, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -696.06, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -696.06, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -697.06, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -695.06, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -704.46, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -704.46, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -704.46, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -704.46, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -704.46, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -704.46, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -700.26, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -700.26, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -700.26, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -700.26, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -700.26, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -700.26, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -696.06, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -696.06, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -696.06, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -696.06, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -696.06, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -696.06, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -700.26, 2.20, 276.75, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -700.26, 2.85, 276.75, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -700.26, 4.10, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -702.01, 4.10, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -698.51, 4.10, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -701.58, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -698.94, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -700.26, 7.20, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -702.01, 7.20, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -698.51, 7.20, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -701.58, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -698.94, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -700.26, 9.00, 276.65, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -700.26, 9.35, 276.85, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -701.56, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -700.26, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -698.96, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -694.46, 12.50, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -694.46, 14.25, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -694.74, 14.80, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -694.18, 14.80, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -694.46, 12.90, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -703.46, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -697.06, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -702.66, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -701.46, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -700.26, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -699.06, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -697.86, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -700.26, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  }
  // ROWHOUSE N-12 - 'Packet Boat House' - floors=3 bay=True shop=False garden=True
  if (!waterSkip(-681.69, 284.10)) {
  addBox(M.marbleDark, -681.69, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -681.69, 6.20, 284.10, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -689.39, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -673.99, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -681.69, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -681.69, 10.70, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -681.69, 11.02, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -681.69, 11.28, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -681.69, 11.75, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -681.69, 12.28, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -681.69, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -681.69, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -681.69, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-681.69, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -681.69, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -681.69, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -681.69, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -681.69, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -681.69, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -683.34, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -680.04, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -683.34, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -680.04, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -683.34, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -680.04, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -683.34, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -680.04, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -683.34, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -680.04, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -683.34, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -680.04, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -683.34, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -680.04, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -683.34, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -680.04, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -683.34, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -680.04, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -682.64, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -680.74, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -681.69, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -681.69, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winCyan, -681.69, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -681.69, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -681.19, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -685.89, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -685.89, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -685.89, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -685.89, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -685.89, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -685.89, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -686.89, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -684.89, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -677.49, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -677.49, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -677.49, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -677.49, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -677.49, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -677.49, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -678.49, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -676.49, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -685.89, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -685.89, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -685.89, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -685.89, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -685.89, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -685.89, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -686.89, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -684.89, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -677.49, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -677.49, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -677.49, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -677.49, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -677.49, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -677.49, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -678.49, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -676.49, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -685.89, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -685.89, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -685.89, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -685.89, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -685.89, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -685.89, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -681.69, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -681.69, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -681.69, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -681.69, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -681.69, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -681.69, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -677.49, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -677.49, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -677.49, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -677.49, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -677.49, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -677.49, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -681.69, 2.20, 276.75, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -681.69, 2.85, 276.75, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -681.69, 4.10, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -683.44, 4.10, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -679.94, 4.10, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -683.01, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -680.37, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -681.69, 7.20, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -683.44, 7.20, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -679.94, 7.20, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -683.01, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -680.37, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -681.69, 9.00, 276.65, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -681.69, 9.35, 276.85, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -682.99, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -681.69, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -680.39, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -675.89, 12.50, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -675.89, 14.25, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -676.17, 14.80, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -675.61, 14.80, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -675.89, 12.90, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -684.89, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -678.49, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -684.09, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -682.89, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -681.69, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -680.49, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -679.29, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -681.69, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.brickNeo, -686.89, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -676.49, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -686.89, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -676.49, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -689.39, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -689.39, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -684.39, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -684.39, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -678.99, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -678.99, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -673.99, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -673.99, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -688.89, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -688.27, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -687.65, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -687.03, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -686.41, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -685.79, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -685.17, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -684.55, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -686.89, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -676.49, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -686.89, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -676.49, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -686.89, 2.1, 272.80, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -676.49, 2.1, 272.80, 0.8, 0.6, 0.8)); n++; }
  }
  // ROWHOUSE N-13 - 'Boathouse Brick' - floors=3 bay=True shop=False garden=False
  if (!waterSkip(-664.19, 284.10)) {
  addBox(M.marbleDark, -664.19, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -664.19, 6.20, 284.10, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -671.89, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -656.49, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -664.19, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -664.19, 10.70, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -664.19, 11.02, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -664.19, 11.28, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -664.19, 11.75, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -664.19, 12.28, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -664.19, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -664.19, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -664.19, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-664.19, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -664.19, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -664.19, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -664.19, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -664.19, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -664.19, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -665.84, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -662.54, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -665.84, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -662.54, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -665.84, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -662.54, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -665.84, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -662.54, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -665.84, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -662.54, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -665.84, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -662.54, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -665.84, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -662.54, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -665.84, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -662.54, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -665.84, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -662.54, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -665.14, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -663.24, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -664.19, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -664.19, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -664.19, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -664.19, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -663.69, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -668.39, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -668.39, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -668.39, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -668.39, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -668.39, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -668.39, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -669.39, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -667.39, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -659.99, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -659.99, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -659.99, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -659.99, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -659.99, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -659.99, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -660.99, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -658.99, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -668.39, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -668.39, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -668.39, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -668.39, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -668.39, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -668.39, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -669.39, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -667.39, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -659.99, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -659.99, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -659.99, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -659.99, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -659.99, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -659.99, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -660.99, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -658.99, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -668.39, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -668.39, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -668.39, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -668.39, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -668.39, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -668.39, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -664.19, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -664.19, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -664.19, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -664.19, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -664.19, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -664.19, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -659.99, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -659.99, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -659.99, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -659.99, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -659.99, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -659.99, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -664.19, 2.20, 276.75, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -664.19, 2.85, 276.75, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -664.19, 4.10, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -665.94, 4.10, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -662.44, 4.10, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -665.51, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -662.87, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -664.19, 7.20, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -665.94, 7.20, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -662.44, 7.20, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -665.51, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -662.87, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -664.19, 9.00, 276.65, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -664.19, 9.35, 276.85, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -665.49, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -664.19, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -662.89, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -658.39, 12.50, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -658.39, 14.25, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -658.67, 14.80, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -658.11, 14.80, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -658.39, 12.90, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -667.39, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -660.99, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -666.59, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -665.39, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -664.19, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -662.99, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -661.79, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -664.19, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addCyl(M.marbleDark, -657.39, 0.25, 273.00, 0.70, 0.50, false); n++;
  addCyl(M.steel, -657.39, 2.60, 273.00, 0.22, 4.60, false); n++;
  addCyl(M.steel, -657.39, 4.60, 273.00, 0.30, 0.25, false); n++;
  addBox(M.lampGlow, -657.39, 5.10, 273.00, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.steel, -657.39, 5.55, 273.00, 0.70, 0.15, 0.70, 0, false); n++;
  addSphere(M.steel, -657.39, 5.75, 273.00, 0.12, 0.14, 0.12); n++;
  addBox(M.steel, -657.39, 3.40, 273.00, 0.50, 0.08, 0.08, 0, false); n++;
  }
  // ROWHOUSE N-14 - 'Towpath Colonial' - floors=3 bay=False shop=True garden=True
  if (!waterSkip(-645.72, 284.10)) {
  addBox(M.marbleDark, -645.72, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -645.72, 6.20, 284.10, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -653.42, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -638.02, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -645.72, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -645.72, 10.70, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -645.72, 11.02, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -645.72, 11.28, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -645.72, 11.75, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -645.72, 12.28, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -645.72, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -645.72, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -645.72, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-645.72, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -645.72, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -645.72, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -645.72, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -645.72, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -645.72, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -647.37, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -644.07, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -647.37, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -644.07, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -647.37, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -644.07, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -647.37, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -644.07, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -647.37, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -644.07, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -647.37, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -644.07, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -647.37, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -644.07, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -647.37, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -644.07, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -647.37, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -644.07, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -646.67, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -644.77, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -645.72, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -645.72, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -645.72, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -645.72, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -645.22, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -649.92, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -649.92, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -649.92, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -649.92, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -649.92, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -649.92, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -650.92, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -648.92, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -645.72, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -645.72, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -645.72, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -645.72, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -645.72, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -645.72, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -646.72, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -644.72, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -641.52, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -641.52, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -641.52, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -641.52, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -641.52, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -641.52, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -642.52, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -640.52, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -649.92, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -649.92, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -649.92, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -649.92, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -649.92, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -649.92, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -650.92, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -648.92, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -645.72, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -645.72, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -645.72, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -645.72, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -645.72, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -645.72, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -646.72, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -644.72, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -641.52, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -641.52, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -641.52, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -641.52, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -641.52, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -641.52, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -642.52, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -640.52, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -649.92, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -649.92, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -649.92, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -649.92, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -649.92, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -649.92, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -645.72, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -645.72, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -645.72, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -645.72, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -645.72, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -645.72, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -641.52, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -641.52, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -641.52, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -641.52, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -641.52, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -641.52, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -639.92, 12.50, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -639.92, 14.25, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -640.20, 14.80, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -639.64, 14.80, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -639.92, 12.90, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -648.92, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -642.52, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -648.12, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -646.92, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -645.72, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -644.52, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -643.32, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -645.72, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.marbleDark, -648.22, 2.20, 277.25, 5.50, 2.60, 0.30, 0, false); n++;
  addBox(M.glassDark, -648.22, 2.10, 277.15, 4.60, 1.80, 0.16, 0, false); n++;
  addBox(M.neonGold, -648.22, 3.75, 277.10, 5.70, 0.28, 0.20, 0, false); n++;
  addBox(M.marble, -648.22, 4.15, 277.20, 5.90, 0.35, 0.40, 0, false); n++;
  { const px = -642.32, py = 4.6, pz = 276.00;
    const pivot = new BABYLON.TransformNode('gr-sign-' + (swayerId++), scene);
    pivot.position.set(px, py, pz);
  addBox(M.steel, -642.32, 5.10, 276.80, 0.14, 0.14, 1.80, 0, false); n++;
    addDynBox(M.marbleDark, pivot, 0, -0.55, 0, 0.18, 0.9, 1.4); n++;
    addDynBox(M.neonGold, pivot, 0.11, -0.55, 0, 0.04, 0.7, 1.2); n++;
    addDynBox(M.neonGold, pivot, -0.11, -0.55, 0, 0.04, 0.7, 1.2); n++;
    swayers.push({ node: pivot, phase: R() * 6.28 }); }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -648.22, 1.15, 277.10, 4.6, 0.14, 0.12, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -651.12, 2.2, 277.10, 0.12, 2.6, 0.12, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -645.32, 2.2, 277.10, 0.12, 2.6, 0.12, 0, false)); n++; }
  addBox(M.brickNeo, -650.92, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -640.52, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -650.92, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -640.52, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -653.42, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -653.42, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -648.42, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -648.42, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -643.02, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -643.02, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -638.02, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -638.02, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -652.92, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -652.30, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -651.68, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -651.06, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -650.44, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -649.82, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -649.20, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -648.58, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -650.92, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -640.52, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -650.92, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -640.52, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -650.92, 2.1, 272.80, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -640.52, 2.1, 272.80, 0.8, 0.6, 0.8)); n++; }
  }
  // ROWHOUSE N-15 - 'Tidewater Federal' - floors=4 bay=False shop=False garden=False
  if (!waterSkip(-627.70, 284.10)) {
  addBox(M.marbleDark, -627.70, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -627.70, 7.80, 284.10, 16.00, 13.40, 13.00, 0, false); n++;
  addBox(M.brickNeo, -635.40, 7.80, 277.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.brickNeo, -620.00, 7.80, 277.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.marble, -627.70, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -627.70, 13.90, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -627.70, 14.22, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -627.70, 14.48, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -627.70, 14.95, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -627.70, 15.48, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -627.70, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -627.70, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -627.70, 10.75, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -627.70, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-627.70, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -627.70, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -627.70, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -627.70, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -627.70, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -627.70, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -629.35, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -626.05, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -629.35, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -626.05, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -629.35, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -626.05, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -629.35, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -626.05, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -629.35, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -626.05, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -629.35, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -626.05, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -629.35, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -626.05, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -629.35, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -626.05, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -629.35, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -626.05, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -628.65, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -626.75, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -627.70, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -627.70, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winCyan, -627.70, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -627.70, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -627.20, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -631.90, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -631.90, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -631.90, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -631.90, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -631.90, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -631.90, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -632.90, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -630.90, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -627.70, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -627.70, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -627.70, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -627.70, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -627.70, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -627.70, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -628.70, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -626.70, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -623.50, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -623.50, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -623.50, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -623.50, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -623.50, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -623.50, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -624.50, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -622.50, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -631.90, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -631.90, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -631.90, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -631.90, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -631.90, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -631.90, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -632.90, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -630.90, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -627.70, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -627.70, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -627.70, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -627.70, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -627.70, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -627.70, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -628.70, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -626.70, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -623.50, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -623.50, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -623.50, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -623.50, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -623.50, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -623.50, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -624.50, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -622.50, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -631.90, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -631.90, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -631.90, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -631.90, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -631.90, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -631.90, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -627.70, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -627.70, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -627.70, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -627.70, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -627.70, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -627.70, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -623.50, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -623.50, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -623.50, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -623.50, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -623.50, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -623.50, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -631.90, 16.10, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -631.90, 13.95, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -631.90, 15.00, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -631.90, 15.00, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -631.90, 15.30, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -631.90, 14.65, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -627.70, 16.10, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -627.70, 13.95, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -627.70, 15.00, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -627.70, 15.00, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -627.70, 15.30, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -627.70, 14.65, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -623.50, 16.10, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -623.50, 13.95, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -623.50, 15.00, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -623.50, 15.00, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -623.50, 15.30, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -623.50, 14.65, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -621.90, 15.70, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -621.90, 17.45, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -622.18, 18.00, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -621.62, 18.00, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -621.90, 16.10, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -630.90, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -624.50, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -630.10, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -628.90, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -627.70, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -626.50, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -625.30, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -627.70, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  }
  // ROWHOUSE N-16 - 'Flour Mill House' - floors=3 bay=True shop=False garden=True
  if (!waterSkip(-609.68, 284.10)) {
  addBox(M.marbleDark, -609.68, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -609.68, 6.20, 284.10, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -617.38, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -601.98, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -609.68, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -609.68, 10.70, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -609.68, 11.02, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -609.68, 11.28, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -609.68, 11.75, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -609.68, 12.28, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -609.68, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -609.68, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -609.68, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-609.68, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -609.68, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -609.68, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -609.68, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -609.68, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -609.68, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -611.33, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -608.03, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -611.33, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -608.03, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -611.33, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -608.03, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -611.33, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -608.03, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -611.33, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -608.03, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -611.33, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -608.03, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -611.33, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -608.03, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -611.33, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -608.03, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -611.33, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -608.03, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -610.63, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -608.73, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -609.68, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -609.68, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -609.68, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -609.68, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -609.18, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -613.88, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -613.88, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -613.88, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -613.88, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -613.88, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -613.88, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -614.88, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -612.88, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -605.48, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -605.48, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -605.48, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -605.48, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -605.48, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -605.48, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -606.48, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -604.48, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -613.88, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -613.88, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -613.88, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -613.88, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -613.88, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -613.88, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -614.88, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -612.88, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -605.48, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -605.48, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -605.48, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -605.48, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -605.48, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -605.48, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -606.48, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -604.48, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -613.88, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -613.88, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -613.88, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -613.88, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -613.88, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -613.88, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -609.68, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -609.68, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -609.68, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -609.68, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -609.68, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -609.68, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -605.48, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -605.48, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -605.48, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -605.48, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -605.48, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -605.48, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -609.68, 2.20, 276.75, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -609.68, 2.85, 276.75, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -609.68, 4.10, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -611.43, 4.10, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -607.93, 4.10, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -611.00, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -608.36, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -609.68, 7.20, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -611.43, 7.20, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -607.93, 7.20, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -611.00, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -608.36, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -609.68, 9.00, 276.65, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -609.68, 9.35, 276.85, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -610.98, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -609.68, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -608.38, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -603.88, 12.50, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -603.88, 14.25, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -604.16, 14.80, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -603.60, 14.80, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -603.88, 12.90, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -612.88, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -606.48, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -612.08, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -610.88, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -609.68, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -608.48, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -607.28, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -609.68, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.brickNeo, -614.88, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -604.48, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -614.88, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -604.48, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -617.38, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -617.38, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -612.38, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -612.38, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -606.98, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -606.98, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -601.98, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -601.98, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -616.88, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -616.26, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -615.64, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -615.02, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -614.40, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -613.78, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -613.16, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -612.54, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -614.88, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -604.48, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -614.88, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -604.48, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -614.88, 2.1, 272.80, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -604.48, 2.1, 272.80, 0.8, 0.6, 0.8)); n++; }
  addCyl(M.marbleDark, -602.88, 0.25, 273.00, 0.70, 0.50, false); n++;
  addCyl(M.steel, -602.88, 2.60, 273.00, 0.22, 4.60, false); n++;
  addCyl(M.steel, -602.88, 4.60, 273.00, 0.30, 0.25, false); n++;
  addBox(M.lampGlow, -602.88, 5.10, 273.00, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.steel, -602.88, 5.55, 273.00, 0.70, 0.15, 0.70, 0, false); n++;
  addSphere(M.steel, -602.88, 5.75, 273.00, 0.12, 0.14, 0.12); n++;
  addBox(M.steel, -602.88, 3.40, 273.00, 0.50, 0.08, 0.08, 0, false); n++;
  }
  // ROWHOUSE N-17 - 'Packet Boat House' - floors=4 bay=True shop=False garden=False
  if (!waterSkip(-592.38, 284.10)) {
  addBox(M.marbleDark, -592.38, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -592.38, 7.80, 284.10, 16.00, 13.40, 13.00, 0, false); n++;
  addBox(M.brickNeo, -600.08, 7.80, 277.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.brickNeo, -584.68, 7.80, 277.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.marble, -592.38, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -592.38, 13.90, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -592.38, 14.22, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -592.38, 14.48, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -592.38, 14.95, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -592.38, 15.48, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -592.38, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -592.38, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -592.38, 10.75, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -592.38, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-592.38, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -592.38, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -592.38, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -592.38, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -592.38, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -592.38, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -594.03, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -590.73, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -594.03, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -590.73, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -594.03, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -590.73, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -594.03, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -590.73, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -594.03, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -590.73, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -594.03, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -590.73, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -594.03, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -590.73, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -594.03, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -590.73, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -594.03, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -590.73, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -593.33, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -591.43, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -592.38, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -592.38, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -592.38, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -592.38, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -591.88, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -596.58, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -596.58, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -596.58, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -596.58, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -596.58, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -596.58, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -597.58, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -595.58, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -588.18, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -588.18, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -588.18, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -588.18, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -588.18, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -588.18, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -589.18, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -587.18, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -596.58, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -596.58, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -596.58, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -596.58, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -596.58, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -596.58, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -597.58, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -595.58, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -588.18, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -588.18, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -588.18, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -588.18, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -588.18, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -588.18, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -589.18, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -587.18, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -596.58, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -596.58, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -596.58, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -596.58, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -596.58, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -596.58, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -592.38, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -592.38, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -592.38, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -592.38, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -592.38, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -592.38, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -588.18, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -588.18, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -588.18, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -588.18, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -588.18, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -588.18, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -596.58, 16.10, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -596.58, 13.95, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -596.58, 15.00, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -596.58, 15.00, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -596.58, 15.30, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -596.58, 14.65, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -592.38, 16.10, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -592.38, 13.95, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -592.38, 15.00, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -592.38, 15.00, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -592.38, 15.30, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -592.38, 14.65, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -588.18, 16.10, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -588.18, 13.95, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -588.18, 15.00, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -588.18, 15.00, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -588.18, 15.30, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -588.18, 14.65, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -592.38, 2.20, 276.75, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -592.38, 2.85, 276.75, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -592.38, 4.10, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -594.13, 4.10, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -590.63, 4.10, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -593.70, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -591.06, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -592.38, 7.20, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -594.13, 7.20, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -590.63, 7.20, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -593.70, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -591.06, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -592.38, 9.00, 276.65, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -592.38, 9.35, 276.85, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -593.68, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -592.38, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -591.08, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -586.58, 15.70, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -586.58, 17.45, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -586.86, 18.00, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -586.30, 18.00, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -586.58, 16.10, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -595.58, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -589.18, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -594.78, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -593.58, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -592.38, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -591.18, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -589.98, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -592.38, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  }
  // ROWHOUSE N-18 - 'Towpath Colonial' - floors=3 bay=True shop=False garden=True
  if (!waterSkip(-573.72, 284.10)) {
  addBox(M.marbleDark, -573.72, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -573.72, 6.20, 284.10, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -581.42, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -566.02, 6.20, 277.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -573.72, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -573.72, 10.70, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -573.72, 11.02, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -573.72, 11.28, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -573.72, 11.75, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -573.72, 12.28, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -573.72, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -573.72, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -573.72, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-573.72, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -573.72, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -573.72, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -573.72, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -573.72, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -573.72, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -575.37, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -572.07, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -575.37, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -572.07, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -575.37, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -572.07, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -575.37, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -572.07, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -575.37, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -572.07, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -575.37, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -572.07, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -575.37, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -572.07, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -575.37, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -572.07, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -575.37, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -572.07, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -574.67, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -572.77, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -573.72, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -573.72, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -573.72, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -573.72, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -573.22, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -577.92, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -577.92, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -577.92, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -577.92, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -577.92, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -577.92, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -578.92, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -576.92, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -569.52, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -569.52, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -569.52, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -569.52, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -569.52, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -569.52, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -570.52, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -568.52, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -577.92, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -577.92, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -577.92, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -577.92, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -577.92, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -577.92, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -578.92, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -576.92, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -569.52, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -569.52, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -569.52, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -569.52, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -569.52, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -569.52, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -570.52, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -568.52, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -577.92, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -577.92, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -577.92, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -577.92, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -577.92, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -577.92, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -573.72, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -573.72, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -573.72, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -573.72, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -573.72, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -573.72, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -569.52, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -569.52, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -569.52, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -569.52, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -569.52, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -569.52, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -573.72, 2.20, 276.75, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -573.72, 2.85, 276.75, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -573.72, 4.10, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -575.47, 4.10, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -571.97, 4.10, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -575.04, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -572.40, 4.10, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -573.72, 7.20, 276.15, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -575.47, 7.20, 276.75, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -571.97, 7.20, 276.75, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -575.04, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -572.40, 7.20, 276.20, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -573.72, 9.00, 276.65, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -573.72, 9.35, 276.85, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -575.02, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -573.72, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -572.42, 8.75, 276.15, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -567.92, 12.50, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -567.92, 14.25, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -568.20, 14.80, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -567.64, 14.80, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -567.92, 12.90, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -576.92, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -570.52, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -576.12, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -574.92, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -573.72, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -572.52, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -571.32, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -573.72, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.brickNeo, -578.92, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -568.52, 0.55, 272.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -578.92, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -568.52, 1.18, 272.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -581.42, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -581.42, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -576.42, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -576.42, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -571.02, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -571.02, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -566.02, 0.80, 272.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -566.02, 1.75, 272.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -580.92, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -580.30, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -579.68, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -579.06, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -578.44, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -577.82, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -577.20, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -576.58, 1.35, 272.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -578.92, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -568.52, 1.75, 272.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -578.92, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -568.52, 1.50, 272.80, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -578.92, 2.1, 272.80, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -568.52, 2.1, 272.80, 0.8, 0.6, 0.8)); n++; }
  }
  // ROWHOUSE N-19 - 'Canal Merchant Triple' - floors=4 bay=False shop=True garden=False
  if (!waterSkip(-556.05, 284.10)) {
  addBox(M.marbleDark, -556.05, 0.55, 284.10, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -556.05, 7.80, 284.10, 16.00, 13.40, 13.00, 0, false); n++;
  addBox(M.brickNeo, -563.75, 7.80, 277.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.brickNeo, -548.35, 7.80, 277.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.marble, -556.05, 1.24, 277.42, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -556.05, 13.90, 277.30, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -556.05, 14.22, 277.25, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -556.05, 14.48, 277.18, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -556.05, 14.95, 277.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -556.05, 15.48, 277.48, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -556.05, 4.35, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -556.05, 7.55, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -556.05, 10.75, 277.52, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -556.05, 1.52, 275.90, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-556.05, 1.72, 275.90, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -556.05, 1.35, 274.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -556.05, 1.08, 273.38, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -556.05, 0.81, 272.76, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -556.05, 0.54, 272.14, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -556.05, 0.27, 271.52, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -557.70, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -554.40, 1.10, 274.70, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -557.70, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -554.40, 1.98, 274.70, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -557.70, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -554.40, 2.62, 274.70, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -557.70, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -554.40, 2.20, 276.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -557.70, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -554.40, 2.20, 275.35, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -557.70, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -554.40, 2.20, 274.20, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -557.70, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -554.40, 2.20, 273.05, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -557.70, 2.90, 276.90, 0.22, 1.10, false); n++;
  addCyl(M.steel, -554.40, 2.90, 276.90, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -557.70, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -554.40, 3.55, 276.90, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -557.00, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -555.10, 2.90, 277.48, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -556.05, 4.50, 277.48, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -556.05, 2.85, 277.43, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -556.05, 4.05, 277.43, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -556.05, 2.20, 277.32, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -555.55, 2.80, 277.28, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -560.25, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -560.25, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -560.25, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -560.25, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -560.25, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -560.25, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -561.25, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -559.25, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -556.05, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -556.05, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -556.05, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -556.05, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -556.05, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -556.05, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -557.05, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -555.05, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -551.85, 7.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -551.85, 4.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -551.85, 5.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -551.85, 5.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -551.85, 6.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -551.85, 5.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -552.85, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -550.85, 5.90, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -560.25, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -560.25, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -560.25, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -560.25, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -560.25, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -560.25, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -561.25, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -559.25, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -556.05, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -556.05, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -556.05, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -556.05, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -556.05, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -556.05, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -557.05, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -555.05, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -551.85, 9.90, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -551.85, 7.75, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -551.85, 8.80, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -551.85, 8.80, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -551.85, 9.10, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -551.85, 8.45, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -552.85, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -550.85, 8.80, 277.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -560.25, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -560.25, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -560.25, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -560.25, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -560.25, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -560.25, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -556.05, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -556.05, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -556.05, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -556.05, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -556.05, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -556.05, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -551.85, 13.00, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -551.85, 10.85, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -551.85, 11.90, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -551.85, 11.90, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -551.85, 12.20, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -551.85, 11.55, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -560.25, 16.10, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -560.25, 13.95, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -560.25, 15.00, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -560.25, 15.00, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -560.25, 15.30, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -560.25, 14.65, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -556.05, 16.10, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -556.05, 13.95, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -556.05, 15.00, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -556.05, 15.00, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -556.05, 15.30, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -556.05, 14.65, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -551.85, 16.10, 277.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -551.85, 13.95, 277.45, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -551.85, 15.00, 277.48, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -551.85, 15.00, 277.38, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -551.85, 15.30, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -551.85, 14.65, 277.38, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -550.25, 15.70, 287.60, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -550.25, 17.45, 287.60, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -550.53, 18.00, 287.60, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -549.97, 18.00, 287.60, 0.35, 0.90, false); n++;
  addBox(M.steel, -550.25, 16.10, 286.95, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -559.25, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -552.85, 0.50, 275.40, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -558.45, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -557.25, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -556.05, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -554.85, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -553.65, 1.20, 273.70, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -556.05, 1.62, 273.70, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.marbleDark, -558.55, 2.20, 277.25, 5.50, 2.60, 0.30, 0, false); n++;
  addBox(M.glassDark, -558.55, 2.10, 277.15, 4.60, 1.80, 0.16, 0, false); n++;
  addBox(M.neonGold, -558.55, 3.75, 277.10, 5.70, 0.28, 0.20, 0, false); n++;
  addBox(M.marble, -558.55, 4.15, 277.20, 5.90, 0.35, 0.40, 0, false); n++;
  { const px = -552.65, py = 4.6, pz = 276.00;
    const pivot = new BABYLON.TransformNode('gr-sign-' + (swayerId++), scene);
    pivot.position.set(px, py, pz);
  addBox(M.steel, -552.65, 5.10, 276.80, 0.14, 0.14, 1.80, 0, false); n++;
    addDynBox(M.marbleDark, pivot, 0, -0.55, 0, 0.18, 0.9, 1.4); n++;
    addDynBox(M.neonGold, pivot, 0.11, -0.55, 0, 0.04, 0.7, 1.2); n++;
    addDynBox(M.neonGold, pivot, -0.11, -0.55, 0, 0.04, 0.7, 1.2); n++;
    swayers.push({ node: pivot, phase: R() * 6.28 }); }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -558.55, 1.15, 277.10, 4.6, 0.14, 0.12, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -561.45, 2.2, 277.10, 0.12, 2.6, 0.12, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -555.65, 2.2, 277.10, 0.12, 2.6, 0.12, 0, false)); n++; }
  addCyl(M.marbleDark, -549.25, 0.25, 273.00, 0.70, 0.50, false); n++;
  addCyl(M.steel, -549.25, 2.60, 273.00, 0.22, 4.60, false); n++;
  addCyl(M.steel, -549.25, 4.60, 273.00, 0.30, 0.25, false); n++;
  addBox(M.lampGlow, -549.25, 5.10, 273.00, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.steel, -549.25, 5.55, 273.00, 0.70, 0.15, 0.70, 0, false); n++;
  addSphere(M.steel, -549.25, 5.75, 273.00, 0.12, 0.14, 0.12); n++;
  addBox(M.steel, -549.25, 3.40, 273.00, 0.50, 0.08, 0.08, 0, false); n++;
  }
  // ROWHOUSE S-00 - 'Canal Merchant Triple' - floors=3 bay=True shop=False garden=False
  if (!waterSkip(-898.01, 243.90)) {
  addBox(M.marbleDark, -898.01, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -898.01, 6.20, 243.90, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -905.71, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -890.31, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -898.01, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -898.01, 10.70, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -898.01, 11.02, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -898.01, 11.28, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -898.01, 11.75, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -898.01, 12.28, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -898.01, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -898.01, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -898.01, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-898.01, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -898.01, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -898.01, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -898.01, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -898.01, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -898.01, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -899.66, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -896.36, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -899.66, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -896.36, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -899.66, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -896.36, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -899.66, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -896.36, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -899.66, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -896.36, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -899.66, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -896.36, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -899.66, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -896.36, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -899.66, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -896.36, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -899.66, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -896.36, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -898.96, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -897.06, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -898.01, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -898.01, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -898.01, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -898.01, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -897.51, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -902.21, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -902.21, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -902.21, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -902.21, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -902.21, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -902.21, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -903.21, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -901.21, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -893.81, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -893.81, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -893.81, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -893.81, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -893.81, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -893.81, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -894.81, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -892.81, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -902.21, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -902.21, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -902.21, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -902.21, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -902.21, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -902.21, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -903.21, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -901.21, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -893.81, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -893.81, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -893.81, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -893.81, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -893.81, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -893.81, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -894.81, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -892.81, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -902.21, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -902.21, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -902.21, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -902.21, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -902.21, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -902.21, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -898.01, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -898.01, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -898.01, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -898.01, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -898.01, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -898.01, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -893.81, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -893.81, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -893.81, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -893.81, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -893.81, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -893.81, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -898.01, 2.20, 251.25, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -898.01, 2.85, 251.25, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -898.01, 4.10, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -899.76, 4.10, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -896.26, 4.10, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -899.33, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -896.69, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -898.01, 7.20, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -899.76, 7.20, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -896.26, 7.20, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -899.33, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -896.69, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -898.01, 9.00, 251.35, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -898.01, 9.35, 251.15, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -899.31, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -898.01, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -896.71, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -892.21, 12.50, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -892.21, 14.25, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -892.49, 14.80, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -891.93, 14.80, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -892.21, 12.90, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -901.21, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -894.81, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -900.41, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -899.21, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -898.01, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -896.81, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -895.61, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -898.01, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  }
  // ROWHOUSE S-01 - 'Lockkeeper Federal' - floors=3 bay=True shop=False garden=True
  if (!waterSkip(-880.10, 243.90)) {
  addBox(M.marbleDark, -880.10, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -880.10, 6.20, 243.90, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -887.80, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -872.40, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -880.10, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -880.10, 10.70, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -880.10, 11.02, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -880.10, 11.28, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -880.10, 11.75, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -880.10, 12.28, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -880.10, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -880.10, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -880.10, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-880.10, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -880.10, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -880.10, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -880.10, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -880.10, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -880.10, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -881.75, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -878.45, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -881.75, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -878.45, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -881.75, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -878.45, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -881.75, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -878.45, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -881.75, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -878.45, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -881.75, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -878.45, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -881.75, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -878.45, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -881.75, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -878.45, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -881.75, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -878.45, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -881.05, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -879.15, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -880.10, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -880.10, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -880.10, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -880.10, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -879.60, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -884.30, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -884.30, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -884.30, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -884.30, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -884.30, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -884.30, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -885.30, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -883.30, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -875.90, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -875.90, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -875.90, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -875.90, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -875.90, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -875.90, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -876.90, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -874.90, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -884.30, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -884.30, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -884.30, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -884.30, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -884.30, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -884.30, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -885.30, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -883.30, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -875.90, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -875.90, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -875.90, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -875.90, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -875.90, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -875.90, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -876.90, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -874.90, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -884.30, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -884.30, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -884.30, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -884.30, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -884.30, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -884.30, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -880.10, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -880.10, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -880.10, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -880.10, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -880.10, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -880.10, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -875.90, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -875.90, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -875.90, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -875.90, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -875.90, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -875.90, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -880.10, 2.20, 251.25, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -880.10, 2.85, 251.25, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -880.10, 4.10, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -881.85, 4.10, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -878.35, 4.10, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -881.42, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -878.78, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -880.10, 7.20, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -881.85, 7.20, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -878.35, 7.20, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -881.42, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -878.78, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -880.10, 9.00, 251.35, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -880.10, 9.35, 251.15, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -881.40, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -880.10, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -878.80, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -874.30, 12.50, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -874.30, 14.25, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -874.58, 14.80, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -874.02, 14.80, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -874.30, 12.90, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -883.30, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -876.90, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -882.50, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -881.30, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -880.10, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -878.90, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -877.70, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -880.10, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.brickNeo, -885.30, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -874.90, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -885.30, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -874.90, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -887.80, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -887.80, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -882.80, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -882.80, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -877.40, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -877.40, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -872.40, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -872.40, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -887.30, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -886.68, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -886.06, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -885.44, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -884.82, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -884.20, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -883.58, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -882.96, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -885.30, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -874.90, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -885.30, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -874.90, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -885.30, 2.1, 255.20, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -874.90, 2.1, 255.20, 0.8, 0.6, 0.8)); n++; }
  addCyl(M.marbleDark, -873.30, 0.25, 255.00, 0.70, 0.50, false); n++;
  addCyl(M.steel, -873.30, 2.60, 255.00, 0.22, 4.60, false); n++;
  addCyl(M.steel, -873.30, 4.60, 255.00, 0.30, 0.25, false); n++;
  addBox(M.lampGlow, -873.30, 5.10, 255.00, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.steel, -873.30, 5.55, 255.00, 0.70, 0.15, 0.70, 0, false); n++;
  addSphere(M.steel, -873.30, 5.75, 255.00, 0.12, 0.14, 0.12); n++;
  addBox(M.steel, -873.30, 3.40, 255.00, 0.50, 0.08, 0.08, 0, false); n++;
  }
  // ROWHOUSE S-02 - 'Muleteer Row' - floors=3 bay=True shop=False garden=False
  if (!waterSkip(-861.79, 243.90)) {
  addBox(M.marbleDark, -861.79, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -861.79, 6.20, 243.90, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -869.49, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -854.09, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -861.79, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -861.79, 10.70, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -861.79, 11.02, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -861.79, 11.28, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -861.79, 11.75, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -861.79, 12.28, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -861.79, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -861.79, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -861.79, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-861.79, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -861.79, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -861.79, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -861.79, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -861.79, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -861.79, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -863.44, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -860.14, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -863.44, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -860.14, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -863.44, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -860.14, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -863.44, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -860.14, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -863.44, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -860.14, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -863.44, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -860.14, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -863.44, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -860.14, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -863.44, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -860.14, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -863.44, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -860.14, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -862.74, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -860.84, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -861.79, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -861.79, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -861.79, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -861.79, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -861.29, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -865.99, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -865.99, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -865.99, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -865.99, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -865.99, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -865.99, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -866.99, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -864.99, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -857.59, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -857.59, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -857.59, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -857.59, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -857.59, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -857.59, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -858.59, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -856.59, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -865.99, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -865.99, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -865.99, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -865.99, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -865.99, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -865.99, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -866.99, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -864.99, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -857.59, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -857.59, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -857.59, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -857.59, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -857.59, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -857.59, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -858.59, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -856.59, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -865.99, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -865.99, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -865.99, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -865.99, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -865.99, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -865.99, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -861.79, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -861.79, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -861.79, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -861.79, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -861.79, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -861.79, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -857.59, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -857.59, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -857.59, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -857.59, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -857.59, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -857.59, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -861.79, 2.20, 251.25, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -861.79, 2.85, 251.25, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -861.79, 4.10, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -863.54, 4.10, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -860.04, 4.10, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -863.11, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -860.47, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -861.79, 7.20, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -863.54, 7.20, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -860.04, 7.20, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -863.11, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -860.47, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -861.79, 9.00, 251.35, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -861.79, 9.35, 251.15, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -863.09, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -861.79, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -860.49, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -855.99, 12.50, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -855.99, 14.25, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -856.27, 14.80, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -855.71, 14.80, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -855.99, 12.90, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -864.99, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -858.59, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -864.19, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -862.99, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -861.79, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -860.59, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -859.39, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -861.79, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  }
  // ROWHOUSE S-03 - 'Canal Merchant Triple' - floors=4 bay=True shop=False garden=True
  if (!waterSkip(-844.36, 243.90)) {
  addBox(M.marbleDark, -844.36, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -844.36, 7.80, 243.90, 16.00, 13.40, 13.00, 0, false); n++;
  addBox(M.brickNeo, -852.06, 7.80, 250.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.brickNeo, -836.66, 7.80, 250.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.marble, -844.36, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -844.36, 13.90, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -844.36, 14.22, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -844.36, 14.48, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -844.36, 14.95, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -844.36, 15.48, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -844.36, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -844.36, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -844.36, 10.75, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -844.36, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-844.36, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -844.36, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -844.36, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -844.36, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -844.36, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -844.36, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -846.01, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -842.71, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -846.01, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -842.71, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -846.01, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -842.71, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -846.01, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -842.71, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -846.01, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -842.71, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -846.01, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -842.71, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -846.01, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -842.71, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -846.01, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -842.71, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -846.01, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -842.71, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -845.31, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -843.41, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -844.36, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -844.36, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -844.36, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -844.36, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -843.86, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -848.56, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -848.56, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -848.56, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -848.56, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -848.56, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -848.56, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -849.56, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -847.56, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -840.16, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -840.16, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -840.16, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -840.16, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -840.16, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -840.16, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -841.16, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -839.16, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -848.56, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -848.56, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -848.56, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -848.56, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -848.56, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -848.56, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -849.56, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -847.56, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -840.16, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -840.16, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -840.16, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -840.16, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -840.16, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -840.16, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -841.16, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -839.16, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -848.56, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -848.56, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -848.56, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -848.56, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -848.56, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -848.56, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -844.36, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -844.36, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -844.36, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -844.36, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -844.36, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -844.36, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -840.16, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -840.16, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -840.16, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -840.16, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -840.16, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -840.16, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -848.56, 16.10, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -848.56, 13.95, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -848.56, 15.00, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -848.56, 15.00, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -848.56, 15.30, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -848.56, 14.65, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -844.36, 16.10, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -844.36, 13.95, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -844.36, 15.00, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -844.36, 15.00, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -844.36, 15.30, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -844.36, 14.65, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -840.16, 16.10, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -840.16, 13.95, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -840.16, 15.00, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -840.16, 15.00, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -840.16, 15.30, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -840.16, 14.65, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -844.36, 2.20, 251.25, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -844.36, 2.85, 251.25, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -844.36, 4.10, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -846.11, 4.10, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -842.61, 4.10, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -845.68, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -843.04, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -844.36, 7.20, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -846.11, 7.20, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -842.61, 7.20, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -845.68, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -843.04, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -844.36, 9.00, 251.35, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -844.36, 9.35, 251.15, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -845.66, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -844.36, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -843.06, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -838.56, 15.70, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -838.56, 17.45, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -838.84, 18.00, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -838.28, 18.00, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -838.56, 16.10, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -847.56, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -841.16, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -846.76, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -845.56, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -844.36, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -843.16, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -841.96, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -844.36, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.brickNeo, -849.56, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -839.16, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -849.56, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -839.16, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -852.06, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -852.06, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -847.06, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -847.06, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -841.66, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -841.66, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -836.66, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -836.66, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -851.56, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -850.94, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -850.32, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -849.70, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -849.08, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -848.46, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -847.84, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -847.22, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -849.56, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -839.16, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -849.56, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -839.16, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -849.56, 2.1, 255.20, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -839.16, 2.1, 255.20, 0.8, 0.6, 0.8)); n++; }
  }
  // ROWHOUSE S-04 - 'Aqueduct View' - floors=3 bay=False shop=True garden=False
  if (!waterSkip(-825.97, 243.90)) {
  addBox(M.marbleDark, -825.97, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -825.97, 6.20, 243.90, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -833.67, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -818.27, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -825.97, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -825.97, 10.70, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -825.97, 11.02, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -825.97, 11.28, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -825.97, 11.75, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -825.97, 12.28, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -825.97, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -825.97, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -825.97, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-825.97, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -825.97, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -825.97, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -825.97, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -825.97, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -825.97, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -827.62, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -824.32, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -827.62, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -824.32, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -827.62, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -824.32, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -827.62, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -824.32, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -827.62, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -824.32, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -827.62, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -824.32, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -827.62, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -824.32, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -827.62, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -824.32, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -827.62, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -824.32, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -826.92, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -825.02, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -825.97, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -825.97, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -825.97, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -825.97, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -825.47, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -830.17, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -830.17, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -830.17, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -830.17, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -830.17, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -830.17, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -831.17, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -829.17, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -825.97, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -825.97, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -825.97, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -825.97, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -825.97, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -825.97, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -826.97, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -824.97, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -821.77, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -821.77, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -821.77, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -821.77, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -821.77, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -821.77, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -822.77, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -820.77, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -830.17, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -830.17, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -830.17, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -830.17, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -830.17, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -830.17, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -831.17, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -829.17, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -825.97, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -825.97, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -825.97, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -825.97, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -825.97, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -825.97, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -826.97, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -824.97, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -821.77, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -821.77, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -821.77, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -821.77, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -821.77, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -821.77, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -822.77, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -820.77, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -830.17, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -830.17, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -830.17, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -830.17, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -830.17, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -830.17, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -825.97, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -825.97, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -825.97, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -825.97, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -825.97, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -825.97, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -821.77, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -821.77, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -821.77, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -821.77, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -821.77, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -821.77, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -820.17, 12.50, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -820.17, 14.25, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -820.45, 14.80, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -819.89, 14.80, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -820.17, 12.90, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -829.17, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -822.77, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -828.37, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -827.17, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -825.97, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -824.77, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -823.57, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -825.97, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.marbleDark, -828.47, 2.20, 250.75, 5.50, 2.60, 0.30, 0, false); n++;
  addBox(M.glassDark, -828.47, 2.10, 250.85, 4.60, 1.80, 0.16, 0, false); n++;
  addBox(M.neonGold, -828.47, 3.75, 250.90, 5.70, 0.28, 0.20, 0, false); n++;
  addBox(M.marble, -828.47, 4.15, 250.80, 5.90, 0.35, 0.40, 0, false); n++;
  { const px = -822.57, py = 4.6, pz = 252.00;
    const pivot = new BABYLON.TransformNode('gr-sign-' + (swayerId++), scene);
    pivot.position.set(px, py, pz);
  addBox(M.steel, -822.57, 5.10, 251.20, 0.14, 0.14, 1.80, 0, false); n++;
    addDynBox(M.marbleDark, pivot, 0, -0.55, 0, 0.18, 0.9, 1.4); n++;
    addDynBox(M.neonGold, pivot, 0.11, -0.55, 0, 0.04, 0.7, 1.2); n++;
    addDynBox(M.neonGold, pivot, -0.11, -0.55, 0, 0.04, 0.7, 1.2); n++;
    swayers.push({ node: pivot, phase: R() * 6.28 }); }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -828.47, 1.15, 250.90, 4.6, 0.14, 0.12, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -831.37, 2.2, 250.90, 0.12, 2.6, 0.12, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -825.57, 2.2, 250.90, 0.12, 2.6, 0.12, 0, false)); n++; }
  addCyl(M.marbleDark, -819.17, 0.25, 255.00, 0.70, 0.50, false); n++;
  addCyl(M.steel, -819.17, 2.60, 255.00, 0.22, 4.60, false); n++;
  addCyl(M.steel, -819.17, 4.60, 255.00, 0.30, 0.25, false); n++;
  addBox(M.lampGlow, -819.17, 5.10, 255.00, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.steel, -819.17, 5.55, 255.00, 0.70, 0.15, 0.70, 0, false); n++;
  addSphere(M.steel, -819.17, 5.75, 255.00, 0.12, 0.14, 0.12); n++;
  addBox(M.steel, -819.17, 3.40, 255.00, 0.50, 0.08, 0.08, 0, false); n++;
  }
  // ROWHOUSE S-05 - 'Flour Mill House' - floors=3 bay=True shop=False garden=True
  if (!waterSkip(-807.82, 243.90)) {
  addBox(M.marbleDark, -807.82, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -807.82, 6.20, 243.90, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -815.52, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -800.12, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -807.82, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -807.82, 10.70, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -807.82, 11.02, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -807.82, 11.28, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -807.82, 11.75, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -807.82, 12.28, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -807.82, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -807.82, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -807.82, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-807.82, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -807.82, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -807.82, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -807.82, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -807.82, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -807.82, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -809.47, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -806.17, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -809.47, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -806.17, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -809.47, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -806.17, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -809.47, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -806.17, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -809.47, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -806.17, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -809.47, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -806.17, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -809.47, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -806.17, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -809.47, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -806.17, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -809.47, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -806.17, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -808.77, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -806.87, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -807.82, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -807.82, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -807.82, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -807.82, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -807.32, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -812.02, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -812.02, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -812.02, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -812.02, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -812.02, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -812.02, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -813.02, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -811.02, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -803.62, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -803.62, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -803.62, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -803.62, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -803.62, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -803.62, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -804.62, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -802.62, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -812.02, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -812.02, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -812.02, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -812.02, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -812.02, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -812.02, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -813.02, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -811.02, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -803.62, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -803.62, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -803.62, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -803.62, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -803.62, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -803.62, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -804.62, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -802.62, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -812.02, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -812.02, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -812.02, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -812.02, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -812.02, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -812.02, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -807.82, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -807.82, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -807.82, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -807.82, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -807.82, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -807.82, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -803.62, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -803.62, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -803.62, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -803.62, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -803.62, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -803.62, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -807.82, 2.20, 251.25, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -807.82, 2.85, 251.25, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -807.82, 4.10, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -809.57, 4.10, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -806.07, 4.10, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -809.14, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -806.50, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -807.82, 7.20, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -809.57, 7.20, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -806.07, 7.20, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -809.14, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -806.50, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -807.82, 9.00, 251.35, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -807.82, 9.35, 251.15, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -809.12, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -807.82, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -806.52, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -802.02, 12.50, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -802.02, 14.25, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -802.30, 14.80, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -801.74, 14.80, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -802.02, 12.90, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -811.02, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -804.62, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -810.22, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -809.02, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -807.82, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -806.62, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -805.42, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -807.82, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.brickNeo, -813.02, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -802.62, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -813.02, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -802.62, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -815.52, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -815.52, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -810.52, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -810.52, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -805.12, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -805.12, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -800.12, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -800.12, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -815.02, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -814.40, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -813.78, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -813.16, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -812.54, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -811.92, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -811.30, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -810.68, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -813.02, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -802.62, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -813.02, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -802.62, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -813.02, 2.1, 255.20, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -802.62, 2.1, 255.20, 0.8, 0.6, 0.8)); n++; }
  }
  // ROWHOUSE S-06 - 'Coal Yard Duplex' - floors=3 bay=False shop=False garden=False
  if (!waterSkip(-789.93, 243.90)) {
  addBox(M.marbleDark, -789.93, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -789.93, 6.20, 243.90, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -797.63, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -782.23, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -789.93, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -789.93, 10.70, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -789.93, 11.02, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -789.93, 11.28, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -789.93, 11.75, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -789.93, 12.28, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -789.93, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -789.93, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -789.93, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-789.93, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -789.93, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -789.93, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -789.93, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -789.93, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -789.93, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -791.58, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -788.28, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -791.58, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -788.28, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -791.58, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -788.28, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -791.58, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -788.28, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -791.58, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -788.28, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -791.58, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -788.28, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -791.58, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -788.28, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -791.58, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -788.28, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -791.58, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -788.28, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -790.88, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -788.98, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -789.93, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -789.93, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winCyan, -789.93, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -789.93, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -789.43, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -794.13, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -794.13, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -794.13, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -794.13, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -794.13, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -794.13, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -795.13, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -793.13, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -789.93, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -789.93, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -789.93, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -789.93, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -789.93, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -789.93, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -790.93, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -788.93, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -785.73, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -785.73, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -785.73, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -785.73, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -785.73, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -785.73, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -786.73, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -784.73, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -794.13, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -794.13, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -794.13, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -794.13, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -794.13, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -794.13, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -795.13, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -793.13, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -789.93, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -789.93, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -789.93, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -789.93, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -789.93, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -789.93, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -790.93, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -788.93, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -785.73, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -785.73, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -785.73, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -785.73, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -785.73, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -785.73, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -786.73, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -784.73, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -794.13, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -794.13, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -794.13, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -794.13, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -794.13, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -794.13, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -789.93, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -789.93, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -789.93, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -789.93, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -789.93, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -789.93, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -785.73, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -785.73, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -785.73, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -785.73, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -785.73, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -785.73, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -784.13, 12.50, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -784.13, 14.25, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -784.41, 14.80, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -783.85, 14.80, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -784.13, 12.90, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -793.13, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -786.73, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -792.33, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -791.13, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -789.93, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -788.73, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -787.53, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -789.93, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  }
  // ROWHOUSE S-07 - 'Lockkeeper Federal' - floors=3 bay=False shop=False garden=True
  if (!waterSkip(-771.89, 243.90)) {
  addBox(M.marbleDark, -771.89, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -771.89, 6.20, 243.90, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -779.59, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -764.19, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -771.89, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -771.89, 10.70, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -771.89, 11.02, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -771.89, 11.28, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -771.89, 11.75, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -771.89, 12.28, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -771.89, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -771.89, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -771.89, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-771.89, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -771.89, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -771.89, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -771.89, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -771.89, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -771.89, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -773.54, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -770.24, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -773.54, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -770.24, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -773.54, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -770.24, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -773.54, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -770.24, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -773.54, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -770.24, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -773.54, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -770.24, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -773.54, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -770.24, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -773.54, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -770.24, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -773.54, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -770.24, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -772.84, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -770.94, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -771.89, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -771.89, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -771.89, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -771.89, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -771.39, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -776.09, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -776.09, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -776.09, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -776.09, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -776.09, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -776.09, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -777.09, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -775.09, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -771.89, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -771.89, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -771.89, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -771.89, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -771.89, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -771.89, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -772.89, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -770.89, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -767.69, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -767.69, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -767.69, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -767.69, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -767.69, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -767.69, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -768.69, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -766.69, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -776.09, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -776.09, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -776.09, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -776.09, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -776.09, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -776.09, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -777.09, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -775.09, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -771.89, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -771.89, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -771.89, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -771.89, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -771.89, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -771.89, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -772.89, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -770.89, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -767.69, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -767.69, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -767.69, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -767.69, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -767.69, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -767.69, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -768.69, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -766.69, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -776.09, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -776.09, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -776.09, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -776.09, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -776.09, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -776.09, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -771.89, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -771.89, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -771.89, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -771.89, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -771.89, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -771.89, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -767.69, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -767.69, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -767.69, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -767.69, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -767.69, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -767.69, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -766.09, 12.50, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -766.09, 14.25, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -766.37, 14.80, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -765.81, 14.80, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -766.09, 12.90, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -775.09, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -768.69, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -774.29, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -773.09, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -771.89, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -770.69, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -769.49, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -771.89, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.brickNeo, -777.09, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -766.69, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -777.09, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -766.69, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -779.59, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -779.59, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -774.59, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -774.59, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -769.19, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -769.19, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -764.19, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -764.19, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -779.09, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -778.47, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -777.85, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -777.23, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -776.61, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -775.99, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -775.37, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -774.75, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -777.09, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -766.69, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -777.09, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -766.69, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -777.09, 2.1, 255.20, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -766.69, 2.1, 255.20, 0.8, 0.6, 0.8)); n++; }
  addCyl(M.marbleDark, -765.09, 0.25, 255.00, 0.70, 0.50, false); n++;
  addCyl(M.steel, -765.09, 2.60, 255.00, 0.22, 4.60, false); n++;
  addCyl(M.steel, -765.09, 4.60, 255.00, 0.30, 0.25, false); n++;
  addBox(M.lampGlow, -765.09, 5.10, 255.00, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.steel, -765.09, 5.55, 255.00, 0.70, 0.15, 0.70, 0, false); n++;
  addSphere(M.steel, -765.09, 5.75, 255.00, 0.12, 0.14, 0.12); n++;
  addBox(M.steel, -765.09, 3.40, 255.00, 0.50, 0.08, 0.08, 0, false); n++;
  }
  // ROWHOUSE S-08 - 'Towpath Colonial' - floors=3 bay=False shop=False garden=False
  if (!waterSkip(-753.72, 243.90)) {
  addBox(M.marbleDark, -753.72, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -753.72, 6.20, 243.90, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -761.42, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -746.02, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -753.72, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -753.72, 10.70, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -753.72, 11.02, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -753.72, 11.28, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -753.72, 11.75, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -753.72, 12.28, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -753.72, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -753.72, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -753.72, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-753.72, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -753.72, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -753.72, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -753.72, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -753.72, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -753.72, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -755.37, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -752.07, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -755.37, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -752.07, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -755.37, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -752.07, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -755.37, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -752.07, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -755.37, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -752.07, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -755.37, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -752.07, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -755.37, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -752.07, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -755.37, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -752.07, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -755.37, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -752.07, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -754.67, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -752.77, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -753.72, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -753.72, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winCyan, -753.72, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -753.72, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -753.22, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -757.92, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -757.92, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -757.92, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -757.92, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -757.92, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -757.92, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -758.92, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -756.92, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -753.72, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -753.72, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -753.72, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -753.72, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -753.72, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -753.72, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -754.72, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -752.72, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -749.52, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -749.52, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -749.52, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -749.52, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -749.52, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -749.52, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -750.52, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -748.52, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -757.92, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -757.92, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -757.92, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -757.92, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -757.92, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -757.92, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -758.92, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -756.92, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -753.72, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -753.72, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -753.72, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -753.72, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -753.72, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -753.72, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -754.72, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -752.72, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -749.52, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -749.52, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -749.52, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -749.52, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -749.52, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -749.52, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -750.52, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -748.52, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -757.92, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -757.92, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -757.92, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -757.92, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -757.92, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -757.92, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -753.72, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -753.72, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -753.72, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -753.72, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -753.72, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -753.72, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -749.52, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -749.52, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -749.52, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -749.52, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -749.52, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -749.52, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -747.92, 12.50, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -747.92, 14.25, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -748.20, 14.80, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -747.64, 14.80, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -747.92, 12.90, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -756.92, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -750.52, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -756.12, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -754.92, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -753.72, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -752.52, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -751.32, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -753.72, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  }
  // ROWHOUSE S-09 - 'Muleteer Row' - floors=3 bay=True shop=True garden=True
  if (!waterSkip(-736.07, 243.90)) {
  addBox(M.marbleDark, -736.07, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -736.07, 6.20, 243.90, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -743.77, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -728.37, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -736.07, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -736.07, 10.70, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -736.07, 11.02, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -736.07, 11.28, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -736.07, 11.75, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -736.07, 12.28, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -736.07, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -736.07, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -736.07, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-736.07, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -736.07, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -736.07, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -736.07, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -736.07, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -736.07, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -737.72, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -734.42, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -737.72, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -734.42, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -737.72, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -734.42, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -737.72, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -734.42, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -737.72, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -734.42, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -737.72, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -734.42, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -737.72, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -734.42, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -737.72, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -734.42, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -737.72, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -734.42, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -737.02, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -735.12, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -736.07, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -736.07, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -736.07, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -736.07, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -735.57, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -740.27, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -740.27, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -740.27, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -740.27, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -740.27, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -740.27, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -741.27, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -739.27, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -731.87, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -731.87, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -731.87, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -731.87, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -731.87, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -731.87, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -732.87, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -730.87, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -740.27, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -740.27, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -740.27, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -740.27, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -740.27, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -740.27, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -741.27, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -739.27, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -731.87, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -731.87, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -731.87, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -731.87, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -731.87, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -731.87, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -732.87, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -730.87, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -740.27, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -740.27, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -740.27, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -740.27, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -740.27, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -740.27, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -736.07, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -736.07, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -736.07, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -736.07, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -736.07, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -736.07, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -731.87, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -731.87, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -731.87, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -731.87, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -731.87, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -731.87, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -736.07, 2.20, 251.25, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -736.07, 2.85, 251.25, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -736.07, 4.10, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -737.82, 4.10, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -734.32, 4.10, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -737.39, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -734.75, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -736.07, 7.20, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -737.82, 7.20, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -734.32, 7.20, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -737.39, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -734.75, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -736.07, 9.00, 251.35, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -736.07, 9.35, 251.15, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -737.37, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -736.07, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -734.77, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -730.27, 12.50, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -730.27, 14.25, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -730.55, 14.80, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -729.99, 14.80, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -730.27, 12.90, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -739.27, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -732.87, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -738.47, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -737.27, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -736.07, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -734.87, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -733.67, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -736.07, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.marbleDark, -738.57, 2.20, 250.75, 5.50, 2.60, 0.30, 0, false); n++;
  addBox(M.glassDark, -738.57, 2.10, 250.85, 4.60, 1.80, 0.16, 0, false); n++;
  addBox(M.neonGold, -738.57, 3.75, 250.90, 5.70, 0.28, 0.20, 0, false); n++;
  addBox(M.marble, -738.57, 4.15, 250.80, 5.90, 0.35, 0.40, 0, false); n++;
  { const px = -732.67, py = 4.6, pz = 252.00;
    const pivot = new BABYLON.TransformNode('gr-sign-' + (swayerId++), scene);
    pivot.position.set(px, py, pz);
  addBox(M.steel, -732.67, 5.10, 251.20, 0.14, 0.14, 1.80, 0, false); n++;
    addDynBox(M.marbleDark, pivot, 0, -0.55, 0, 0.18, 0.9, 1.4); n++;
    addDynBox(M.neonGold, pivot, 0.11, -0.55, 0, 0.04, 0.7, 1.2); n++;
    addDynBox(M.neonGold, pivot, -0.11, -0.55, 0, 0.04, 0.7, 1.2); n++;
    swayers.push({ node: pivot, phase: R() * 6.28 }); }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -738.57, 1.15, 250.90, 4.6, 0.14, 0.12, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -741.47, 2.2, 250.90, 0.12, 2.6, 0.12, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -735.67, 2.2, 250.90, 0.12, 2.6, 0.12, 0, false)); n++; }
  addBox(M.brickNeo, -741.27, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -730.87, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -741.27, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -730.87, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -743.77, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -743.77, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -738.77, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -738.77, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -733.37, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -733.37, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -728.37, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -728.37, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -743.27, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -742.65, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -742.03, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -741.41, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -740.79, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -740.17, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -739.55, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -738.93, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -741.27, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -730.87, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -741.27, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -730.87, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -741.27, 2.1, 255.20, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -730.87, 2.1, 255.20, 0.8, 0.6, 0.8)); n++; }
  }
  // ROWHOUSE S-10 - 'Coal Yard Duplex' - floors=4 bay=True shop=False garden=False
  if (!waterSkip(-718.14, 243.90)) {
  addBox(M.marbleDark, -718.14, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -718.14, 7.80, 243.90, 16.00, 13.40, 13.00, 0, false); n++;
  addBox(M.brickNeo, -725.84, 7.80, 250.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.brickNeo, -710.44, 7.80, 250.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.marble, -718.14, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -718.14, 13.90, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -718.14, 14.22, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -718.14, 14.48, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -718.14, 14.95, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -718.14, 15.48, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -718.14, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -718.14, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -718.14, 10.75, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -718.14, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-718.14, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -718.14, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -718.14, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -718.14, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -718.14, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -718.14, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -719.79, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -716.49, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -719.79, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -716.49, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -719.79, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -716.49, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -719.79, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -716.49, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -719.79, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -716.49, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -719.79, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -716.49, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -719.79, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -716.49, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -719.79, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -716.49, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -719.79, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -716.49, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -719.09, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -717.19, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -718.14, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -718.14, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winCyan, -718.14, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -718.14, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -717.64, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -722.34, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -722.34, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -722.34, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -722.34, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -722.34, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -722.34, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -723.34, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -721.34, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -713.94, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -713.94, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -713.94, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -713.94, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -713.94, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -713.94, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -714.94, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -712.94, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -722.34, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -722.34, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -722.34, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -722.34, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -722.34, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -722.34, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -723.34, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -721.34, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -713.94, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -713.94, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -713.94, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -713.94, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -713.94, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -713.94, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -714.94, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -712.94, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -722.34, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -722.34, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -722.34, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -722.34, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -722.34, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -722.34, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -718.14, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -718.14, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -718.14, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -718.14, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -718.14, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -718.14, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -713.94, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -713.94, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -713.94, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -713.94, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -713.94, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -713.94, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -722.34, 16.10, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -722.34, 13.95, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -722.34, 15.00, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -722.34, 15.00, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -722.34, 15.30, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -722.34, 14.65, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -718.14, 16.10, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -718.14, 13.95, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -718.14, 15.00, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -718.14, 15.00, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -718.14, 15.30, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -718.14, 14.65, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -713.94, 16.10, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -713.94, 13.95, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -713.94, 15.00, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -713.94, 15.00, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -713.94, 15.30, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -713.94, 14.65, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -718.14, 2.20, 251.25, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -718.14, 2.85, 251.25, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -718.14, 4.10, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -719.89, 4.10, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -716.39, 4.10, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -719.46, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -716.82, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -718.14, 7.20, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -719.89, 7.20, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -716.39, 7.20, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -719.46, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -716.82, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -718.14, 9.00, 251.35, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -718.14, 9.35, 251.15, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -719.44, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -718.14, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -716.84, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -712.34, 15.70, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -712.34, 17.45, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -712.62, 18.00, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -712.06, 18.00, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -712.34, 16.10, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -721.34, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -714.94, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -720.54, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -719.34, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -718.14, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -716.94, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -715.74, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -718.14, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addCyl(M.marbleDark, -711.34, 0.25, 255.00, 0.70, 0.50, false); n++;
  addCyl(M.steel, -711.34, 2.60, 255.00, 0.22, 4.60, false); n++;
  addCyl(M.steel, -711.34, 4.60, 255.00, 0.30, 0.25, false); n++;
  addBox(M.lampGlow, -711.34, 5.10, 255.00, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.steel, -711.34, 5.55, 255.00, 0.70, 0.15, 0.70, 0, false); n++;
  addSphere(M.steel, -711.34, 5.75, 255.00, 0.12, 0.14, 0.12); n++;
  addBox(M.steel, -711.34, 3.40, 255.00, 0.50, 0.08, 0.08, 0, false); n++;
  }
  // ROWHOUSE S-11 - 'Lockkeeper Federal' - floors=4 bay=True shop=False garden=True
  if (!waterSkip(-700.38, 243.90)) {
  addBox(M.marbleDark, -700.38, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -700.38, 7.80, 243.90, 16.00, 13.40, 13.00, 0, false); n++;
  addBox(M.brickNeo, -708.08, 7.80, 250.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.brickNeo, -692.68, 7.80, 250.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.marble, -700.38, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -700.38, 13.90, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -700.38, 14.22, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -700.38, 14.48, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -700.38, 14.95, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -700.38, 15.48, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -700.38, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -700.38, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -700.38, 10.75, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -700.38, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-700.38, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -700.38, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -700.38, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -700.38, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -700.38, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -700.38, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -702.03, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -698.73, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -702.03, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -698.73, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -702.03, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -698.73, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -702.03, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -698.73, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -702.03, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -698.73, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -702.03, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -698.73, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -702.03, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -698.73, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -702.03, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -698.73, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -702.03, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -698.73, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -701.33, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -699.43, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -700.38, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -700.38, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winCyan, -700.38, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -700.38, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -699.88, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -704.58, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -704.58, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -704.58, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -704.58, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -704.58, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -704.58, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -705.58, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -703.58, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -696.18, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -696.18, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -696.18, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -696.18, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -696.18, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -696.18, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -697.18, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -695.18, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -704.58, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -704.58, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -704.58, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -704.58, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -704.58, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -704.58, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -705.58, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -703.58, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -696.18, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -696.18, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -696.18, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -696.18, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -696.18, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -696.18, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -697.18, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -695.18, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -704.58, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -704.58, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -704.58, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -704.58, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -704.58, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -704.58, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -700.38, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -700.38, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -700.38, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -700.38, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -700.38, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -700.38, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -696.18, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -696.18, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -696.18, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -696.18, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -696.18, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -696.18, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -704.58, 16.10, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -704.58, 13.95, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -704.58, 15.00, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -704.58, 15.00, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -704.58, 15.30, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -704.58, 14.65, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -700.38, 16.10, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -700.38, 13.95, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -700.38, 15.00, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -700.38, 15.00, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -700.38, 15.30, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -700.38, 14.65, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -696.18, 16.10, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -696.18, 13.95, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -696.18, 15.00, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -696.18, 15.00, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -696.18, 15.30, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -696.18, 14.65, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -700.38, 2.20, 251.25, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -700.38, 2.85, 251.25, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -700.38, 4.10, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -702.13, 4.10, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -698.63, 4.10, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -701.70, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -699.06, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -700.38, 7.20, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -702.13, 7.20, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -698.63, 7.20, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -701.70, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -699.06, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -700.38, 9.00, 251.35, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -700.38, 9.35, 251.15, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -701.68, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -700.38, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -699.08, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -694.58, 15.70, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -694.58, 17.45, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -694.86, 18.00, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -694.30, 18.00, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -694.58, 16.10, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -703.58, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -697.18, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -702.78, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -701.58, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -700.38, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -699.18, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -697.98, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -700.38, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.brickNeo, -705.58, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -695.18, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -705.58, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -695.18, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -708.08, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -708.08, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -703.08, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -703.08, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -697.68, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -697.68, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -692.68, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -692.68, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -707.58, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -706.96, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -706.34, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -705.72, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -705.10, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -704.48, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -703.86, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -703.24, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -705.58, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -695.18, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -705.58, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -695.18, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -705.58, 2.1, 255.20, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -695.18, 2.1, 255.20, 0.8, 0.6, 0.8)); n++; }
  }
  // ROWHOUSE S-12 - 'Coal Yard Duplex' - floors=3 bay=False shop=False garden=False
  if (!waterSkip(-682.22, 243.90)) {
  addBox(M.marbleDark, -682.22, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -682.22, 6.20, 243.90, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -689.92, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -674.52, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -682.22, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -682.22, 10.70, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -682.22, 11.02, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -682.22, 11.28, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -682.22, 11.75, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -682.22, 12.28, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -682.22, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -682.22, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -682.22, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-682.22, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -682.22, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -682.22, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -682.22, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -682.22, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -682.22, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -683.87, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -680.57, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -683.87, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -680.57, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -683.87, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -680.57, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -683.87, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -680.57, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -683.87, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -680.57, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -683.87, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -680.57, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -683.87, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -680.57, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -683.87, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -680.57, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -683.87, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -680.57, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -683.17, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -681.27, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -682.22, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -682.22, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winCyan, -682.22, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -682.22, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -681.72, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -686.42, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -686.42, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -686.42, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -686.42, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -686.42, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -686.42, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -687.42, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -685.42, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -682.22, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -682.22, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -682.22, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -682.22, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -682.22, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -682.22, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -683.22, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -681.22, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -678.02, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -678.02, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -678.02, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -678.02, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -678.02, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -678.02, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -679.02, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -677.02, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -686.42, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -686.42, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -686.42, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -686.42, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -686.42, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -686.42, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -687.42, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -685.42, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -682.22, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -682.22, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -682.22, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -682.22, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -682.22, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -682.22, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -683.22, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -681.22, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -678.02, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -678.02, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -678.02, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -678.02, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -678.02, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -678.02, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -679.02, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -677.02, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -686.42, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -686.42, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -686.42, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -686.42, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -686.42, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -686.42, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -682.22, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -682.22, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -682.22, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -682.22, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -682.22, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -682.22, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -678.02, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -678.02, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -678.02, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -678.02, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -678.02, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -678.02, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -676.42, 12.50, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -676.42, 14.25, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -676.70, 14.80, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -676.14, 14.80, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -676.42, 12.90, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -685.42, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -679.02, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -684.62, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -683.42, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -682.22, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -681.02, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -679.82, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -682.22, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  }
  // ROWHOUSE S-13 - 'Boathouse Brick' - floors=4 bay=True shop=False garden=True
  if (!waterSkip(-664.02, 243.90)) {
  addBox(M.marbleDark, -664.02, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -664.02, 7.80, 243.90, 16.00, 13.40, 13.00, 0, false); n++;
  addBox(M.brickNeo, -671.72, 7.80, 250.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.brickNeo, -656.32, 7.80, 250.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.marble, -664.02, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -664.02, 13.90, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -664.02, 14.22, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -664.02, 14.48, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -664.02, 14.95, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -664.02, 15.48, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -664.02, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -664.02, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -664.02, 10.75, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -664.02, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-664.02, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -664.02, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -664.02, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -664.02, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -664.02, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -664.02, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -665.67, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -662.37, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -665.67, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -662.37, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -665.67, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -662.37, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -665.67, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -662.37, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -665.67, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -662.37, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -665.67, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -662.37, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -665.67, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -662.37, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -665.67, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -662.37, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -665.67, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -662.37, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -664.97, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -663.07, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -664.02, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -664.02, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -664.02, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -664.02, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -663.52, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -668.22, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -668.22, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -668.22, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -668.22, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -668.22, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -668.22, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -669.22, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -667.22, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -659.82, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -659.82, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -659.82, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -659.82, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -659.82, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -659.82, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -660.82, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -658.82, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -668.22, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -668.22, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -668.22, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -668.22, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -668.22, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -668.22, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -669.22, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -667.22, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -659.82, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -659.82, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -659.82, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -659.82, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -659.82, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -659.82, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -660.82, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -658.82, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -668.22, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -668.22, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -668.22, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -668.22, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -668.22, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -668.22, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -664.02, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -664.02, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -664.02, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -664.02, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -664.02, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -664.02, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -659.82, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -659.82, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -659.82, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -659.82, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -659.82, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -659.82, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -668.22, 16.10, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -668.22, 13.95, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -668.22, 15.00, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -668.22, 15.00, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -668.22, 15.30, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -668.22, 14.65, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -664.02, 16.10, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -664.02, 13.95, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -664.02, 15.00, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -664.02, 15.00, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -664.02, 15.30, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -664.02, 14.65, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -659.82, 16.10, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -659.82, 13.95, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -659.82, 15.00, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -659.82, 15.00, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -659.82, 15.30, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -659.82, 14.65, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -664.02, 2.20, 251.25, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -664.02, 2.85, 251.25, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -664.02, 4.10, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -665.77, 4.10, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -662.27, 4.10, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -665.34, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -662.70, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -664.02, 7.20, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -665.77, 7.20, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -662.27, 7.20, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -665.34, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -662.70, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -664.02, 9.00, 251.35, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -664.02, 9.35, 251.15, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -665.32, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -664.02, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -662.72, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -658.22, 15.70, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -658.22, 17.45, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -658.50, 18.00, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -657.94, 18.00, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -658.22, 16.10, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -667.22, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -660.82, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -666.42, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -665.22, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -664.02, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -662.82, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -661.62, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -664.02, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.brickNeo, -669.22, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -658.82, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -669.22, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -658.82, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -671.72, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -671.72, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -666.72, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -666.72, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -661.32, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -661.32, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -656.32, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -656.32, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -671.22, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -670.60, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -669.98, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -669.36, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -668.74, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -668.12, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -667.50, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -666.88, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -669.22, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -658.82, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -669.22, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -658.82, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -669.22, 2.1, 255.20, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -658.82, 2.1, 255.20, 0.8, 0.6, 0.8)); n++; }
  addCyl(M.marbleDark, -657.22, 0.25, 255.00, 0.70, 0.50, false); n++;
  addCyl(M.steel, -657.22, 2.60, 255.00, 0.22, 4.60, false); n++;
  addCyl(M.steel, -657.22, 4.60, 255.00, 0.30, 0.25, false); n++;
  addBox(M.lampGlow, -657.22, 5.10, 255.00, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.steel, -657.22, 5.55, 255.00, 0.70, 0.15, 0.70, 0, false); n++;
  addSphere(M.steel, -657.22, 5.75, 255.00, 0.12, 0.14, 0.12); n++;
  addBox(M.steel, -657.22, 3.40, 255.00, 0.50, 0.08, 0.08, 0, false); n++;
  }
  // ROWHOUSE S-14 - 'Lockkeeper Federal' - floors=3 bay=True shop=True garden=False
  if (!waterSkip(-645.98, 243.90)) {
  addBox(M.marbleDark, -645.98, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -645.98, 6.20, 243.90, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -653.68, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -638.28, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -645.98, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -645.98, 10.70, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -645.98, 11.02, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -645.98, 11.28, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -645.98, 11.75, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -645.98, 12.28, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -645.98, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -645.98, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -645.98, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-645.98, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -645.98, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -645.98, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -645.98, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -645.98, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -645.98, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -647.63, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -644.33, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -647.63, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -644.33, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -647.63, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -644.33, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -647.63, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -644.33, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -647.63, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -644.33, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -647.63, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -644.33, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -647.63, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -644.33, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -647.63, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -644.33, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -647.63, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -644.33, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -646.93, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -645.03, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -645.98, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -645.98, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -645.98, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -645.98, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -645.48, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -650.18, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -650.18, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -650.18, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -650.18, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -650.18, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -650.18, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -651.18, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -649.18, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -641.78, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -641.78, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -641.78, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -641.78, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -641.78, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -641.78, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -642.78, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -640.78, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -650.18, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -650.18, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -650.18, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -650.18, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -650.18, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -650.18, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -651.18, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -649.18, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -641.78, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -641.78, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -641.78, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -641.78, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -641.78, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -641.78, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -642.78, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -640.78, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -650.18, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -650.18, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -650.18, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -650.18, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -650.18, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -650.18, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -645.98, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -645.98, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -645.98, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -645.98, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -645.98, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -645.98, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -641.78, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -641.78, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -641.78, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -641.78, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -641.78, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -641.78, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -645.98, 2.20, 251.25, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -645.98, 2.85, 251.25, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -645.98, 4.10, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -647.73, 4.10, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -644.23, 4.10, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -647.30, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -644.66, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -645.98, 7.20, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -647.73, 7.20, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -644.23, 7.20, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -647.30, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -644.66, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -645.98, 9.00, 251.35, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -645.98, 9.35, 251.15, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -647.28, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -645.98, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -644.68, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -640.18, 12.50, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -640.18, 14.25, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -640.46, 14.80, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -639.90, 14.80, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -640.18, 12.90, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -649.18, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -642.78, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -648.38, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -647.18, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -645.98, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -644.78, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -643.58, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -645.98, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.marbleDark, -648.48, 2.20, 250.75, 5.50, 2.60, 0.30, 0, false); n++;
  addBox(M.glassDark, -648.48, 2.10, 250.85, 4.60, 1.80, 0.16, 0, false); n++;
  addBox(M.neonGold, -648.48, 3.75, 250.90, 5.70, 0.28, 0.20, 0, false); n++;
  addBox(M.marble, -648.48, 4.15, 250.80, 5.90, 0.35, 0.40, 0, false); n++;
  { const px = -642.58, py = 4.6, pz = 252.00;
    const pivot = new BABYLON.TransformNode('gr-sign-' + (swayerId++), scene);
    pivot.position.set(px, py, pz);
  addBox(M.steel, -642.58, 5.10, 251.20, 0.14, 0.14, 1.80, 0, false); n++;
    addDynBox(M.marbleDark, pivot, 0, -0.55, 0, 0.18, 0.9, 1.4); n++;
    addDynBox(M.neonGold, pivot, 0.11, -0.55, 0, 0.04, 0.7, 1.2); n++;
    addDynBox(M.neonGold, pivot, -0.11, -0.55, 0, 0.04, 0.7, 1.2); n++;
    swayers.push({ node: pivot, phase: R() * 6.28 }); }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -648.48, 1.15, 250.90, 4.6, 0.14, 0.12, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -651.38, 2.2, 250.90, 0.12, 2.6, 0.12, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -645.58, 2.2, 250.90, 0.12, 2.6, 0.12, 0, false)); n++; }
  }
  // ROWHOUSE S-15 - 'Packet Boat House' - floors=4 bay=False shop=False garden=True
  if (!waterSkip(-627.83, 243.90)) {
  addBox(M.marbleDark, -627.83, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -627.83, 7.80, 243.90, 16.00, 13.40, 13.00, 0, false); n++;
  addBox(M.brickNeo, -635.53, 7.80, 250.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.brickNeo, -620.13, 7.80, 250.50, 0.60, 13.40, 0.35, 0, false); n++;
  addBox(M.marble, -627.83, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -627.83, 13.90, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -627.83, 14.22, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -627.83, 14.48, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -627.83, 14.95, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -627.83, 15.48, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -627.83, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -627.83, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -627.83, 10.75, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -627.83, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-627.83, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -627.83, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -627.83, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -627.83, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -627.83, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -627.83, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -629.48, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -626.18, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -629.48, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -626.18, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -629.48, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -626.18, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -629.48, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -626.18, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -629.48, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -626.18, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -629.48, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -626.18, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -629.48, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -626.18, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -629.48, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -626.18, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -629.48, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -626.18, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -628.78, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -626.88, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -627.83, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -627.83, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winCyan, -627.83, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -627.83, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -627.33, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -632.03, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -632.03, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -632.03, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -632.03, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -632.03, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -632.03, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -633.03, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -631.03, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -627.83, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -627.83, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -627.83, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -627.83, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -627.83, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -627.83, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -628.83, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -626.83, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -623.63, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -623.63, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -623.63, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -623.63, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -623.63, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -623.63, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -624.63, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -622.63, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -632.03, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -632.03, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -632.03, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -632.03, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -632.03, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -632.03, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -633.03, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -631.03, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -627.83, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -627.83, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -627.83, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -627.83, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -627.83, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -627.83, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -628.83, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -626.83, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -623.63, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -623.63, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -623.63, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -623.63, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -623.63, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -623.63, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -624.63, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -622.63, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -632.03, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -632.03, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -632.03, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -632.03, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -632.03, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -632.03, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -627.83, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -627.83, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -627.83, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -627.83, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -627.83, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -627.83, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -623.63, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -623.63, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -623.63, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -623.63, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -623.63, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -623.63, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -632.03, 16.10, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -632.03, 13.95, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -632.03, 15.00, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -632.03, 15.00, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -632.03, 15.30, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -632.03, 14.65, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -627.83, 16.10, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -627.83, 13.95, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -627.83, 15.00, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -627.83, 15.00, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -627.83, 15.30, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -627.83, 14.65, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -623.63, 16.10, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -623.63, 13.95, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -623.63, 15.00, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -623.63, 15.00, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -623.63, 15.30, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -623.63, 14.65, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -622.03, 15.70, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -622.03, 17.45, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -622.31, 18.00, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -621.75, 18.00, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -622.03, 16.10, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -631.03, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -624.63, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -630.23, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -629.03, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -627.83, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -626.63, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -625.43, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -627.83, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.brickNeo, -633.03, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -622.63, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -633.03, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -622.63, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -635.53, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -635.53, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -630.53, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -630.53, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -625.13, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -625.13, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -620.13, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -620.13, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -635.03, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -634.41, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -633.79, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -633.17, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -632.55, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -631.93, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -631.31, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -630.69, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -633.03, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -622.63, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -633.03, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -622.63, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -633.03, 2.1, 255.20, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -622.63, 2.1, 255.20, 0.8, 0.6, 0.8)); n++; }
  }
  // ROWHOUSE S-16 - 'Muleteer Row' - floors=3 bay=True shop=False garden=False
  if (!waterSkip(-609.95, 243.90)) {
  addBox(M.marbleDark, -609.95, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -609.95, 6.20, 243.90, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -617.65, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -602.25, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -609.95, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -609.95, 10.70, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -609.95, 11.02, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -609.95, 11.28, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -609.95, 11.75, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -609.95, 12.28, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -609.95, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -609.95, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -609.95, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-609.95, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -609.95, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -609.95, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -609.95, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -609.95, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -609.95, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -611.60, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -608.30, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -611.60, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -608.30, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -611.60, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -608.30, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -611.60, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -608.30, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -611.60, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -608.30, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -611.60, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -608.30, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -611.60, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -608.30, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -611.60, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -608.30, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -611.60, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -608.30, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -610.90, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -609.00, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -609.95, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -609.95, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -609.95, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -609.95, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -609.45, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -614.15, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -614.15, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -614.15, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -614.15, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -614.15, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -614.15, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -615.15, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -613.15, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -605.75, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -605.75, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -605.75, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -605.75, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -605.75, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -605.75, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -606.75, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -604.75, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -614.15, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -614.15, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -614.15, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -614.15, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -614.15, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -614.15, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -615.15, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -613.15, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -605.75, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -605.75, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -605.75, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -605.75, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -605.75, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -605.75, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -606.75, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -604.75, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -614.15, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -614.15, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -614.15, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -614.15, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -614.15, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -614.15, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -609.95, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -609.95, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -609.95, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -609.95, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -609.95, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -609.95, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -605.75, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -605.75, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -605.75, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -605.75, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -605.75, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -605.75, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -609.95, 2.20, 251.25, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -609.95, 2.85, 251.25, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -609.95, 4.10, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -611.70, 4.10, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -608.20, 4.10, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -611.27, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -608.63, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -609.95, 7.20, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -611.70, 7.20, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -608.20, 7.20, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -611.27, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -608.63, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -609.95, 9.00, 251.35, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -609.95, 9.35, 251.15, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -611.25, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -609.95, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -608.65, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -604.15, 12.50, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -604.15, 14.25, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -604.43, 14.80, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -603.87, 14.80, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -604.15, 12.90, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -613.15, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -606.75, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -612.35, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -611.15, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -609.95, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -608.75, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -607.55, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -609.95, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addCyl(M.marbleDark, -603.15, 0.25, 255.00, 0.70, 0.50, false); n++;
  addCyl(M.steel, -603.15, 2.60, 255.00, 0.22, 4.60, false); n++;
  addCyl(M.steel, -603.15, 4.60, 255.00, 0.30, 0.25, false); n++;
  addBox(M.lampGlow, -603.15, 5.10, 255.00, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.steel, -603.15, 5.55, 255.00, 0.70, 0.15, 0.70, 0, false); n++;
  addSphere(M.steel, -603.15, 5.75, 255.00, 0.12, 0.14, 0.12); n++;
  addBox(M.steel, -603.15, 3.40, 255.00, 0.50, 0.08, 0.08, 0, false); n++;
  }
  // ROWHOUSE S-17 - 'Towpath Colonial' - floors=3 bay=True shop=False garden=True
  if (!waterSkip(-592.02, 243.90)) {
  addBox(M.marbleDark, -592.02, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -592.02, 6.20, 243.90, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -599.72, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -584.32, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -592.02, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -592.02, 10.70, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -592.02, 11.02, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -592.02, 11.28, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -592.02, 11.75, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -592.02, 12.28, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -592.02, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -592.02, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -592.02, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-592.02, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -592.02, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -592.02, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -592.02, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -592.02, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -592.02, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -593.67, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -590.37, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -593.67, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -590.37, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -593.67, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -590.37, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -593.67, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -590.37, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -593.67, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -590.37, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -593.67, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -590.37, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -593.67, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -590.37, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -593.67, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -590.37, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -593.67, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -590.37, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -592.97, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -591.07, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -592.02, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -592.02, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winGold, -592.02, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -592.02, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -591.52, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -596.22, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -596.22, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -596.22, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -596.22, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -596.22, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -596.22, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -597.22, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -595.22, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -587.82, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -587.82, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -587.82, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -587.82, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -587.82, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -587.82, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -588.82, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -586.82, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -596.22, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -596.22, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -596.22, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -596.22, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -596.22, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -596.22, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -597.22, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -595.22, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -587.82, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -587.82, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -587.82, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -587.82, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -587.82, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -587.82, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -588.82, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -586.82, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -596.22, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -596.22, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -596.22, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -596.22, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -596.22, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -596.22, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -592.02, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -592.02, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -592.02, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -592.02, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -592.02, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -592.02, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -587.82, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -587.82, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -587.82, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -587.82, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -587.82, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -587.82, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -592.02, 2.20, 251.25, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -592.02, 2.85, 251.25, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -592.02, 4.10, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -593.77, 4.10, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -590.27, 4.10, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -593.34, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -590.70, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -592.02, 7.20, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -593.77, 7.20, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -590.27, 7.20, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -593.34, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -590.70, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -592.02, 9.00, 251.35, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -592.02, 9.35, 251.15, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -593.32, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -592.02, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -590.72, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -586.22, 12.50, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -586.22, 14.25, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -586.50, 14.80, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -585.94, 14.80, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -586.22, 12.90, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -595.22, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -588.82, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -594.42, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -593.22, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -592.02, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -590.82, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -589.62, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -592.02, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.brickNeo, -597.22, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -586.82, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -597.22, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -586.82, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -599.72, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -599.72, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -594.72, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -594.72, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -589.32, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -589.32, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -584.32, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -584.32, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -599.22, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -598.60, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -597.98, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -597.36, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -596.74, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -596.12, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -595.50, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -594.88, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -597.22, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -586.82, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -597.22, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -586.82, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -597.22, 2.1, 255.20, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -586.82, 2.1, 255.20, 0.8, 0.6, 0.8)); n++; }
  }
  // ROWHOUSE S-18 - 'Towpath Colonial' - floors=3 bay=True shop=False garden=False
  if (!waterSkip(-573.74, 243.90)) {
  addBox(M.marbleDark, -573.74, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -573.74, 6.20, 243.90, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -581.44, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -566.04, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -573.74, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -573.74, 10.70, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -573.74, 11.02, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -573.74, 11.28, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -573.74, 11.75, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -573.74, 12.28, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -573.74, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -573.74, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -573.74, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-573.74, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -573.74, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -573.74, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -573.74, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -573.74, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -573.74, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -575.39, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -572.09, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -575.39, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -572.09, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -575.39, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -572.09, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -575.39, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -572.09, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -575.39, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -572.09, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -575.39, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -572.09, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -575.39, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -572.09, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -575.39, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -572.09, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -575.39, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -572.09, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -574.69, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -572.79, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -573.74, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -573.74, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winCyan, -573.74, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -573.74, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -573.24, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -577.94, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -577.94, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -577.94, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -577.94, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -577.94, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -577.94, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -578.94, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -576.94, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -569.54, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -569.54, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -569.54, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -569.54, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -569.54, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -569.54, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -570.54, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -568.54, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -577.94, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -577.94, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -577.94, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -577.94, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -577.94, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -577.94, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -578.94, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -576.94, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -569.54, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -569.54, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -569.54, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -569.54, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -569.54, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -569.54, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -570.54, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -568.54, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -577.94, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -577.94, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -577.94, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -577.94, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -577.94, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -577.94, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -573.74, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -573.74, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -573.74, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -573.74, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -573.74, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -573.74, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -569.54, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -569.54, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winGold, -569.54, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -569.54, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -569.54, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -569.54, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -573.74, 2.20, 251.25, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -573.74, 2.85, 251.25, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -573.74, 4.10, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -575.49, 4.10, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -571.99, 4.10, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -575.06, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -572.42, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -573.74, 7.20, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -575.49, 7.20, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -571.99, 7.20, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -575.06, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -572.42, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -573.74, 9.00, 251.35, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -573.74, 9.35, 251.15, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -575.04, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -573.74, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -572.44, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -567.94, 12.50, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -567.94, 14.25, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -568.22, 14.80, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -567.66, 14.80, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -567.94, 12.90, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -576.94, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -570.54, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -576.14, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -574.94, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -573.74, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -572.54, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -571.34, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -573.74, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  }
  // ROWHOUSE S-19 - 'Coal Yard Duplex' - floors=3 bay=True shop=True garden=True
  if (!waterSkip(-556.23, 243.90)) {
  addBox(M.marbleDark, -556.23, 0.55, 243.90, 16.00, 1.10, 13.00, 0, false); n++;
  addBox(M.brickNeo, -556.23, 6.20, 243.90, 16.00, 10.20, 13.00, 0, false); n++;
  addBox(M.brickNeo, -563.93, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.brickNeo, -548.53, 6.20, 250.50, 0.60, 10.20, 0.35, 0, false); n++;
  addBox(M.marble, -556.23, 1.24, 250.58, 16.30, 0.25, 0.55, 0, false); n++;
  addBox(M.marbleDark, -556.23, 10.70, 250.70, 16.60, 0.28, 0.70, 0, false); n++;
  addBox(M.marble, -556.23, 11.02, 250.75, 16.70, 0.22, 0.80, 0, false); n++;
  addBox(M.marbleDark, -556.23, 11.28, 250.82, 16.90, 0.30, 1.00, 0, false); n++;
  addBox(M.brickNeo, -556.23, 11.75, 250.50, 16.00, 0.90, 0.50, 0, false); n++;
  addBox(M.marble, -556.23, 12.28, 250.52, 16.20, 0.18, 0.70, 0, false); n++;
  addBox(M.marbleDark, -556.23, 4.35, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.marbleDark, -556.23, 7.55, 250.48, 16.15, 0.22, 0.30, 0, false); n++;
  addBox(M.sidewalk, -556.23, 1.52, 252.10, 3.00, 0.35, 3.40, 0, true, { kind: 'steps' }); n++;
  addSurfaceBox(-556.23, 1.72, 252.10, 3.00, 0.10, 3.40, 0, { kind: 'steps' }); n++;
  addBox(M.sidewalk, -556.23, 1.35, 254.00, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -556.23, 1.08, 254.62, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -556.23, 0.81, 255.24, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -556.23, 0.54, 255.86, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.sidewalk, -556.23, 0.27, 256.48, 2.60, 0.27, 0.66, 0, false); n++;
  addBox(M.brickNeo, -557.88, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.brickNeo, -554.58, 1.10, 253.30, 0.35, 1.60, 4.40, 0, false); n++;
  addBox(M.marble, -557.88, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.marble, -554.58, 1.98, 253.30, 0.45, 0.16, 4.50, 0, false); n++;
  addBox(M.steel, -557.88, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -554.58, 2.62, 253.30, 0.12, 0.12, 4.40, 0, false); n++;
  addBox(M.steel, -557.88, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -554.58, 2.20, 251.50, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -557.88, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -554.58, 2.20, 252.65, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -557.88, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -554.58, 2.20, 253.80, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -557.88, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addBox(M.steel, -554.58, 2.20, 254.95, 0.09, 0.85, 0.09, 0, false); n++;
  addCyl(M.steel, -557.88, 2.90, 251.10, 0.22, 1.10, false); n++;
  addCyl(M.steel, -554.58, 2.90, 251.10, 0.22, 1.10, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -557.88, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -554.58, 3.55, 251.10, 0.16, 0.16, 0.16, 0, false)); n++; }
  addBox(M.marble, -557.18, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -555.28, 2.90, 250.52, 0.35, 2.90, 0.50, 0, false); n++;
  addBox(M.marble, -556.23, 4.50, 250.52, 2.30, 0.40, 0.50, 0, false); n++;
  addBox(M.trunk, -556.23, 2.85, 250.57, 1.50, 2.70, 0.18, 0, false); n++;
  addBox(M.winCyan, -556.23, 4.05, 250.57, 1.50, 0.60, 0.16, 0, false); n++;
  addBox(M.steel, -556.23, 2.20, 250.68, 1.50, 0.10, 0.06, 0, false); n++;
  addSphere(M.steel, -555.73, 2.80, 250.72, 0.09, 0.09, 0.09); n++;
  addBox(M.marble, -560.43, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -560.43, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -560.43, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -560.43, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -560.43, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -560.43, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -561.43, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -559.43, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -552.03, 7.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -552.03, 4.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -552.03, 5.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -552.03, 5.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -552.03, 6.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -552.03, 5.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -553.03, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -551.03, 5.90, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -560.43, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -560.43, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -560.43, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -560.43, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -560.43, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -560.43, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -561.43, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -559.43, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -552.03, 9.90, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -552.03, 7.75, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -552.03, 8.80, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -552.03, 8.80, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -552.03, 9.10, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -552.03, 8.45, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.trunk, -553.03, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  addBox(M.trunk, -551.03, 8.80, 250.50, 0.55, 1.90, 0.08, 0, false); n++;
  }
  addBox(M.marble, -560.43, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -560.43, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.glassDark, -560.43, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -560.43, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -560.43, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -560.43, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -556.23, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -556.23, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -556.23, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -556.23, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -556.23, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -556.23, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.marble, -552.03, 13.00, 250.50, 1.70, 0.28, 0.30, 0, false); n++;
  addBox(M.marbleDark, -552.03, 10.85, 250.55, 1.80, 0.18, 0.40, 0, false); n++;
  addBox(M.winCyan, -552.03, 11.90, 250.52, 1.40, 1.90, 0.14, 0, false); n++;
  if (MED) {
  addBox(M.steel, -552.03, 11.90, 250.62, 0.07, 1.90, 0.06, 0, false); n++;
  addBox(M.steel, -552.03, 12.20, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  addBox(M.steel, -552.03, 11.55, 250.62, 1.40, 0.07, 0.06, 0, false); n++;
  }
  addBox(M.brickNeo, -556.23, 2.20, 251.25, 3.80, 1.20, 1.30, 0, false); n++;
  addBox(M.marbleDark, -556.23, 2.85, 251.25, 4.00, 0.22, 1.50, 0, false); n++;
  addBox(M.winCyan, -556.23, 4.10, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -557.98, 4.10, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -554.48, 4.10, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -557.55, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -554.91, 4.10, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.winCyan, -556.23, 7.20, 251.85, 2.60, 2.00, 0.14, 0, false); n++;
  addBox(M.winGold, -557.98, 7.20, 251.25, 1.10, 2.00, 0.14, 0.45, false); n++;
  addBox(M.winGold, -554.48, 7.20, 251.25, 1.10, 2.00, 0.14, -0.45, false); n++;
  addBox(M.steel, -557.55, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.steel, -554.91, 7.20, 251.80, 0.09, 2.00, 0.09, 0, false); n++;
  addBox(M.marble, -556.23, 9.00, 251.35, 4.10, 0.30, 1.60, 0, false); n++;
  addBox(M.brickNeo, -556.23, 9.35, 251.15, 3.90, 0.45, 1.20, 0, false); n++;
  addBox(M.marbleDark, -557.53, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -556.23, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.marbleDark, -554.93, 8.75, 251.85, 0.25, 0.35, 0.25, 0, false); n++;
  addBox(M.brickNeo, -550.43, 12.50, 240.40, 1.20, 3.40, 1.20, 0, false); n++;
  addBox(M.marble, -550.43, 14.25, 240.40, 1.50, 0.25, 1.50, 0, false); n++;
  addCyl(M.marbleDark, -550.71, 14.80, 240.40, 0.35, 0.90, false); n++;
  addCyl(M.marbleDark, -550.15, 14.80, 240.40, 0.35, 0.90, false); n++;
  addBox(M.steel, -550.43, 12.90, 241.05, 1.30, 0.18, 0.12, 0, false); n++;
  addBox(M.marbleDark, -559.43, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  addBox(M.marbleDark, -553.03, 0.50, 252.60, 0.40, 1.00, 4.00, 0, false); n++;
  if (MED) {
  addBox(M.steel, -558.63, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -557.43, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -556.23, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -555.03, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -553.83, 1.20, 254.30, 0.08, 0.90, 0.08, 0, false); n++;
  addBox(M.steel, -556.23, 1.62, 254.30, 5.20, 0.09, 0.09, 0, false); n++;
  }
  addBox(M.marbleDark, -558.73, 2.20, 250.75, 5.50, 2.60, 0.30, 0, false); n++;
  addBox(M.glassDark, -558.73, 2.10, 250.85, 4.60, 1.80, 0.16, 0, false); n++;
  addBox(M.neonGold, -558.73, 3.75, 250.90, 5.70, 0.28, 0.20, 0, false); n++;
  addBox(M.marble, -558.73, 4.15, 250.80, 5.90, 0.35, 0.40, 0, false); n++;
  { const px = -552.83, py = 4.6, pz = 252.00;
    const pivot = new BABYLON.TransformNode('gr-sign-' + (swayerId++), scene);
    pivot.position.set(px, py, pz);
  addBox(M.steel, -552.83, 5.10, 251.20, 0.14, 0.14, 1.80, 0, false); n++;
    addDynBox(M.marbleDark, pivot, 0, -0.55, 0, 0.18, 0.9, 1.4); n++;
    addDynBox(M.neonGold, pivot, 0.11, -0.55, 0, 0.04, 0.7, 1.2); n++;
    addDynBox(M.neonGold, pivot, -0.11, -0.55, 0, 0.04, 0.7, 1.2); n++;
    swayers.push({ node: pivot, phase: R() * 6.28 }); }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -558.73, 1.15, 250.90, 4.6, 0.14, 0.12, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -561.63, 2.2, 250.90, 0.12, 2.6, 0.12, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -555.83, 2.2, 250.90, 0.12, 2.6, 0.12, 0, false)); n++; }
  addBox(M.brickNeo, -561.43, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.brickNeo, -551.03, 0.55, 256.00, 5.00, 1.10, 0.40, 0, false); n++;
  addBox(M.marble, -561.43, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.marble, -551.03, 1.18, 256.00, 5.20, 0.16, 0.55, 0, false); n++;
  addBox(M.brickNeo, -563.93, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -563.93, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -558.93, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -558.93, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -553.53, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -553.53, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  addBox(M.brickNeo, -548.53, 0.80, 256.00, 0.60, 1.60, 0.60, 0, false); n++;
  addSphere(M.marble, -548.53, 1.75, 256.00, 0.42, 0.42, 0.42); n++;
  if (MED) {
  addBox(M.steel, -563.43, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -562.81, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -562.19, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -561.57, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -560.95, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -560.33, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -559.71, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -559.09, 1.35, 256.00, 0.07, 0.90, 0.07, 0, false); n++;
  addBox(M.steel, -561.43, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  addBox(M.steel, -551.03, 1.75, 256.00, 5.00, 0.08, 0.08, 0, false); n++;
  }
  addBox(M.foliage, -561.43, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  addBox(M.foliage, -551.03, 1.50, 255.20, 3.60, 0.70, 1.20, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.blossom, -561.43, 2.1, 255.20, 0.8, 0.6, 0.8)); n++;
  heavyMeshes.push(addSphere(M.blossom, -551.03, 2.1, 255.20, 0.8, 0.6, 0.8)); n++; }
  addCyl(M.marbleDark, -549.43, 0.25, 255.00, 0.70, 0.50, false); n++;
  addCyl(M.steel, -549.43, 2.60, 255.00, 0.22, 4.60, false); n++;
  addCyl(M.steel, -549.43, 4.60, 255.00, 0.30, 0.25, false); n++;
  addBox(M.lampGlow, -549.43, 5.10, 255.00, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.steel, -549.43, 5.55, 255.00, 0.70, 0.15, 0.70, 0, false); n++;
  addSphere(M.steel, -549.43, 5.75, 255.00, 0.12, 0.14, 0.12); n++;
  addBox(M.steel, -549.43, 3.40, 255.00, 0.50, 0.08, 0.08, 0, false); n++;
  }
  // CANAL LOCKS - six chambers with mitre gates, bollards, ladders
  // LOCK CHAMBER L-0 at x=-880.00
  addBox(M.marbleDark, -880.00, 0.50, 275.00, 24.00, 2.20, 1.60, 0, false); n++;
  addBox(M.marbleDark, -880.00, 0.50, 253.00, 24.00, 2.20, 1.60, 0, false); n++;
  addBox(M.marble, -880.00, 1.68, 275.00, 24.40, 0.22, 1.90, 0, false); n++;
  addBox(M.marble, -880.00, 1.68, 253.00, 24.40, 0.22, 1.90, 0, false); n++;
  addBox(M.trunk, -889.00, 1.30, 269.00, 5.20, 2.40, 0.50, 0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.trunk, -889.00, 1.30, 259.00, 5.20, 2.40, 0.50, -0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.trunk, -871.00, 1.30, 269.00, 5.20, 2.40, 0.50, -0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.trunk, -871.00, 1.30, 259.00, 5.20, 2.40, 0.50, 0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.steel, -889.00, 2.70, 269.00, 5.20, 0.16, 0.20, 0, false); n++;
  addBox(M.steel, -871.00, 2.70, 259.00, 5.20, 0.16, 0.20, 0, false); n++;
  addCyl(M.marbleDark, -891.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -891.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -884.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -884.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -876.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -876.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -869.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -869.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addBox(M.sidewalk, -880.00, 1.85, 275.00, 24.00, 0.14, 1.90, 0, false); n++;
  addBox(M.sidewalk, -880.00, 1.85, 253.00, 24.00, 0.14, 1.90, 0, false); n++;
  addBox(M.steel, -886.00, 1.20, 274.20, 0.10, 2.00, 0.10, 0, false); n++;
  addBox(M.steel, -886.00, 1.20, 253.80, 0.10, 2.00, 0.10, 0, false); n++;
  addBox(M.steel, -886.00, 0.60, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -886.00, 0.60, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -886.00, 1.05, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -886.00, 1.05, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -886.00, 1.50, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -886.00, 1.50, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -886.00, 1.95, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -886.00, 1.95, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  if (MED) {
  addBox(M.marbleDark, -867.50, 2.20, 275.00, 0.90, 1.60, 0.25, 0, false); n++;
  addBox(M.winGold, -867.50, 2.35, 275.00, 0.70, 0.80, 0.28, 0, false); n++;
  addBox(M.marble, -867.50, 3.10, 275.00, 1.10, 0.20, 0.35, 0, false); n++;
  }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -892.50, 2.5, 252.90, 1.4, 0.5, 0.14, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -893.20, 1.9, 252.90, 0.1, 1.4, 0.1, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -891.80, 1.9, 252.90, 0.1, 1.4, 0.1, 0, false)); n++; }
  // LOCK CHAMBER L-1 at x=-810.00
  addBox(M.marbleDark, -810.00, 0.50, 275.00, 24.00, 2.20, 1.60, 0, false); n++;
  addBox(M.marbleDark, -810.00, 0.50, 253.00, 24.00, 2.20, 1.60, 0, false); n++;
  addBox(M.marble, -810.00, 1.68, 275.00, 24.40, 0.22, 1.90, 0, false); n++;
  addBox(M.marble, -810.00, 1.68, 253.00, 24.40, 0.22, 1.90, 0, false); n++;
  addBox(M.trunk, -819.00, 1.30, 269.00, 5.20, 2.40, 0.50, 0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.trunk, -819.00, 1.30, 259.00, 5.20, 2.40, 0.50, -0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.trunk, -801.00, 1.30, 269.00, 5.20, 2.40, 0.50, -0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.trunk, -801.00, 1.30, 259.00, 5.20, 2.40, 0.50, 0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.steel, -819.00, 2.70, 269.00, 5.20, 0.16, 0.20, 0, false); n++;
  addBox(M.steel, -801.00, 2.70, 259.00, 5.20, 0.16, 0.20, 0, false); n++;
  addCyl(M.marbleDark, -821.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -821.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -814.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -814.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -806.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -806.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -799.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -799.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addBox(M.sidewalk, -810.00, 1.85, 275.00, 24.00, 0.14, 1.90, 0, false); n++;
  addBox(M.sidewalk, -810.00, 1.85, 253.00, 24.00, 0.14, 1.90, 0, false); n++;
  addBox(M.steel, -816.00, 1.20, 274.20, 0.10, 2.00, 0.10, 0, false); n++;
  addBox(M.steel, -816.00, 1.20, 253.80, 0.10, 2.00, 0.10, 0, false); n++;
  addBox(M.steel, -816.00, 0.60, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -816.00, 0.60, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -816.00, 1.05, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -816.00, 1.05, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -816.00, 1.50, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -816.00, 1.50, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -816.00, 1.95, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -816.00, 1.95, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  if (MED) {
  addBox(M.marbleDark, -797.50, 2.20, 275.00, 0.90, 1.60, 0.25, 0, false); n++;
  addBox(M.winGold, -797.50, 2.35, 275.00, 0.70, 0.80, 0.28, 0, false); n++;
  addBox(M.marble, -797.50, 3.10, 275.00, 1.10, 0.20, 0.35, 0, false); n++;
  }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -822.50, 2.5, 252.90, 1.4, 0.5, 0.14, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -823.20, 1.9, 252.90, 0.1, 1.4, 0.1, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -821.80, 1.9, 252.90, 0.1, 1.4, 0.1, 0, false)); n++; }
  // LOCK CHAMBER L-2 at x=-740.00
  addBox(M.marbleDark, -740.00, 0.50, 275.00, 24.00, 2.20, 1.60, 0, false); n++;
  addBox(M.marbleDark, -740.00, 0.50, 253.00, 24.00, 2.20, 1.60, 0, false); n++;
  addBox(M.marble, -740.00, 1.68, 275.00, 24.40, 0.22, 1.90, 0, false); n++;
  addBox(M.marble, -740.00, 1.68, 253.00, 24.40, 0.22, 1.90, 0, false); n++;
  addBox(M.trunk, -749.00, 1.30, 269.00, 5.20, 2.40, 0.50, 0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.trunk, -749.00, 1.30, 259.00, 5.20, 2.40, 0.50, -0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.trunk, -731.00, 1.30, 269.00, 5.20, 2.40, 0.50, -0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.trunk, -731.00, 1.30, 259.00, 5.20, 2.40, 0.50, 0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.steel, -749.00, 2.70, 269.00, 5.20, 0.16, 0.20, 0, false); n++;
  addBox(M.steel, -731.00, 2.70, 259.00, 5.20, 0.16, 0.20, 0, false); n++;
  addCyl(M.marbleDark, -751.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -751.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -744.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -744.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -736.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -736.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -729.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -729.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addBox(M.sidewalk, -740.00, 1.85, 275.00, 24.00, 0.14, 1.90, 0, false); n++;
  addBox(M.sidewalk, -740.00, 1.85, 253.00, 24.00, 0.14, 1.90, 0, false); n++;
  addBox(M.steel, -746.00, 1.20, 274.20, 0.10, 2.00, 0.10, 0, false); n++;
  addBox(M.steel, -746.00, 1.20, 253.80, 0.10, 2.00, 0.10, 0, false); n++;
  addBox(M.steel, -746.00, 0.60, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -746.00, 0.60, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -746.00, 1.05, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -746.00, 1.05, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -746.00, 1.50, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -746.00, 1.50, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -746.00, 1.95, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -746.00, 1.95, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  if (MED) {
  addBox(M.marbleDark, -727.50, 2.20, 275.00, 0.90, 1.60, 0.25, 0, false); n++;
  addBox(M.winGold, -727.50, 2.35, 275.00, 0.70, 0.80, 0.28, 0, false); n++;
  addBox(M.marble, -727.50, 3.10, 275.00, 1.10, 0.20, 0.35, 0, false); n++;
  }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -752.50, 2.5, 252.90, 1.4, 0.5, 0.14, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -753.20, 1.9, 252.90, 0.1, 1.4, 0.1, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -751.80, 1.9, 252.90, 0.1, 1.4, 0.1, 0, false)); n++; }
  // LOCK CHAMBER L-3 at x=-670.00
  addBox(M.marbleDark, -670.00, 0.50, 275.00, 24.00, 2.20, 1.60, 0, false); n++;
  addBox(M.marbleDark, -670.00, 0.50, 253.00, 24.00, 2.20, 1.60, 0, false); n++;
  addBox(M.marble, -670.00, 1.68, 275.00, 24.40, 0.22, 1.90, 0, false); n++;
  addBox(M.marble, -670.00, 1.68, 253.00, 24.40, 0.22, 1.90, 0, false); n++;
  addBox(M.trunk, -679.00, 1.30, 269.00, 5.20, 2.40, 0.50, 0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.trunk, -679.00, 1.30, 259.00, 5.20, 2.40, 0.50, -0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.trunk, -661.00, 1.30, 269.00, 5.20, 2.40, 0.50, -0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.trunk, -661.00, 1.30, 259.00, 5.20, 2.40, 0.50, 0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.steel, -679.00, 2.70, 269.00, 5.20, 0.16, 0.20, 0, false); n++;
  addBox(M.steel, -661.00, 2.70, 259.00, 5.20, 0.16, 0.20, 0, false); n++;
  addCyl(M.marbleDark, -681.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -681.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -674.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -674.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -666.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -666.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -659.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -659.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addBox(M.sidewalk, -670.00, 1.85, 275.00, 24.00, 0.14, 1.90, 0, false); n++;
  addBox(M.sidewalk, -670.00, 1.85, 253.00, 24.00, 0.14, 1.90, 0, false); n++;
  addBox(M.steel, -676.00, 1.20, 274.20, 0.10, 2.00, 0.10, 0, false); n++;
  addBox(M.steel, -676.00, 1.20, 253.80, 0.10, 2.00, 0.10, 0, false); n++;
  addBox(M.steel, -676.00, 0.60, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -676.00, 0.60, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -676.00, 1.05, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -676.00, 1.05, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -676.00, 1.50, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -676.00, 1.50, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -676.00, 1.95, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -676.00, 1.95, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  if (MED) {
  addBox(M.marbleDark, -657.50, 2.20, 275.00, 0.90, 1.60, 0.25, 0, false); n++;
  addBox(M.winGold, -657.50, 2.35, 275.00, 0.70, 0.80, 0.28, 0, false); n++;
  addBox(M.marble, -657.50, 3.10, 275.00, 1.10, 0.20, 0.35, 0, false); n++;
  }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -682.50, 2.5, 252.90, 1.4, 0.5, 0.14, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -683.20, 1.9, 252.90, 0.1, 1.4, 0.1, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -681.80, 1.9, 252.90, 0.1, 1.4, 0.1, 0, false)); n++; }
  // LOCK CHAMBER L-4 at x=-600.00
  addBox(M.marbleDark, -600.00, 0.50, 275.00, 24.00, 2.20, 1.60, 0, false); n++;
  addBox(M.marbleDark, -600.00, 0.50, 253.00, 24.00, 2.20, 1.60, 0, false); n++;
  addBox(M.marble, -600.00, 1.68, 275.00, 24.40, 0.22, 1.90, 0, false); n++;
  addBox(M.marble, -600.00, 1.68, 253.00, 24.40, 0.22, 1.90, 0, false); n++;
  addBox(M.trunk, -609.00, 1.30, 269.00, 5.20, 2.40, 0.50, 0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.trunk, -609.00, 1.30, 259.00, 5.20, 2.40, 0.50, -0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.trunk, -591.00, 1.30, 269.00, 5.20, 2.40, 0.50, -0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.trunk, -591.00, 1.30, 259.00, 5.20, 2.40, 0.50, 0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.steel, -609.00, 2.70, 269.00, 5.20, 0.16, 0.20, 0, false); n++;
  addBox(M.steel, -591.00, 2.70, 259.00, 5.20, 0.16, 0.20, 0, false); n++;
  addCyl(M.marbleDark, -611.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -611.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -604.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -604.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -596.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -596.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -589.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -589.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addBox(M.sidewalk, -600.00, 1.85, 275.00, 24.00, 0.14, 1.90, 0, false); n++;
  addBox(M.sidewalk, -600.00, 1.85, 253.00, 24.00, 0.14, 1.90, 0, false); n++;
  addBox(M.steel, -606.00, 1.20, 274.20, 0.10, 2.00, 0.10, 0, false); n++;
  addBox(M.steel, -606.00, 1.20, 253.80, 0.10, 2.00, 0.10, 0, false); n++;
  addBox(M.steel, -606.00, 0.60, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -606.00, 0.60, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -606.00, 1.05, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -606.00, 1.05, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -606.00, 1.50, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -606.00, 1.50, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -606.00, 1.95, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -606.00, 1.95, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  if (MED) {
  addBox(M.marbleDark, -587.50, 2.20, 275.00, 0.90, 1.60, 0.25, 0, false); n++;
  addBox(M.winGold, -587.50, 2.35, 275.00, 0.70, 0.80, 0.28, 0, false); n++;
  addBox(M.marble, -587.50, 3.10, 275.00, 1.10, 0.20, 0.35, 0, false); n++;
  }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -612.50, 2.5, 252.90, 1.4, 0.5, 0.14, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -613.20, 1.9, 252.90, 0.1, 1.4, 0.1, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -611.80, 1.9, 252.90, 0.1, 1.4, 0.1, 0, false)); n++; }
  // LOCK CHAMBER L-5 at x=-530.00
  addBox(M.marbleDark, -530.00, 0.50, 275.00, 24.00, 2.20, 1.60, 0, false); n++;
  addBox(M.marbleDark, -530.00, 0.50, 253.00, 24.00, 2.20, 1.60, 0, false); n++;
  addBox(M.marble, -530.00, 1.68, 275.00, 24.40, 0.22, 1.90, 0, false); n++;
  addBox(M.marble, -530.00, 1.68, 253.00, 24.40, 0.22, 1.90, 0, false); n++;
  addBox(M.trunk, -539.00, 1.30, 269.00, 5.20, 2.40, 0.50, 0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.trunk, -539.00, 1.30, 259.00, 5.20, 2.40, 0.50, -0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.trunk, -521.00, 1.30, 269.00, 5.20, 2.40, 0.50, -0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.trunk, -521.00, 1.30, 259.00, 5.20, 2.40, 0.50, 0.35, false, { kind: 'lockgate' }); n++;
  addBox(M.steel, -539.00, 2.70, 269.00, 5.20, 0.16, 0.20, 0, false); n++;
  addBox(M.steel, -521.00, 2.70, 259.00, 5.20, 0.16, 0.20, 0, false); n++;
  addCyl(M.marbleDark, -541.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -541.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -534.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -534.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -526.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -526.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -519.00, 1.90, 275.00, 0.45, 0.70, false); n++;
  addCyl(M.marbleDark, -519.00, 1.90, 253.00, 0.45, 0.70, false); n++;
  addBox(M.sidewalk, -530.00, 1.85, 275.00, 24.00, 0.14, 1.90, 0, false); n++;
  addBox(M.sidewalk, -530.00, 1.85, 253.00, 24.00, 0.14, 1.90, 0, false); n++;
  addBox(M.steel, -536.00, 1.20, 274.20, 0.10, 2.00, 0.10, 0, false); n++;
  addBox(M.steel, -536.00, 1.20, 253.80, 0.10, 2.00, 0.10, 0, false); n++;
  addBox(M.steel, -536.00, 0.60, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -536.00, 0.60, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -536.00, 1.05, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -536.00, 1.05, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -536.00, 1.50, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -536.00, 1.50, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -536.00, 1.95, 274.20, 0.50, 0.07, 0.07, 0, false); n++;
  addBox(M.steel, -536.00, 1.95, 253.80, 0.50, 0.07, 0.07, 0, false); n++;
  if (MED) {
  addBox(M.marbleDark, -517.50, 2.20, 275.00, 0.90, 1.60, 0.25, 0, false); n++;
  addBox(M.winGold, -517.50, 2.35, 275.00, 0.70, 0.80, 0.28, 0, false); n++;
  addBox(M.marble, -517.50, 3.10, 275.00, 1.10, 0.20, 0.35, 0, false); n++;
  }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -542.50, 2.5, 252.90, 1.4, 0.5, 0.14, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -543.20, 1.9, 252.90, 0.1, 1.4, 0.1, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -541.80, 1.9, 252.90, 0.1, 1.4, 0.1, 0, false)); n++; }
  // FOOTBRIDGE F-0 at x=-860.00
  addBox(M.brickNeo, -860.00, 1.60, 264.00, 3.40, 0.40, 27.00, 0, false); n++;
  addSurfaceBox(-860.00, 1.85, 264.00, 3.40, 0.14, 27.00, 0, { kind: 'bridge' }); n++;
  addBox(M.marble, -860.00, 1.35, 264.00, 3.80, 0.25, 27.40, 0, false); n++;
  addBox(M.steel, -861.55, 2.50, 252.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -858.45, 2.50, 252.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -861.55, 2.50, 256.80, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -858.45, 2.50, 256.80, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -861.55, 2.50, 261.60, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -858.45, 2.50, 261.60, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -861.55, 2.50, 266.40, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -858.45, 2.50, 266.40, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -861.55, 2.50, 271.20, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -858.45, 2.50, 271.20, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -861.55, 2.50, 276.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -858.45, 2.50, 276.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.neonPink, -861.55, 3.10, 264.00, 0.18, 0.14, 26.50, 0, true, { kind: 'railing', vaultable: true }); n++;
  addBox(M.neonPink, -858.45, 3.10, 264.00, 0.18, 0.14, 26.50, 0, true, { kind: 'railing', vaultable: true }); n++;
  addBox(M.steel, -861.55, 2.55, 264.00, 0.10, 0.10, 26.50, 0, false); n++;
  addBox(M.steel, -858.45, 2.55, 264.00, 0.10, 0.10, 26.50, 0, false); n++;
  addCyl(M.steel, -861.90, 3.20, 251.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -861.90, 4.90, 251.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -861.90, 5.28, 251.50, 0.62, 0.14, 0.62, 0, false); n++;
  addCyl(M.steel, -858.10, 3.20, 251.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -858.10, 4.90, 251.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -858.10, 5.28, 251.50, 0.62, 0.14, 0.62, 0, false); n++;
  addCyl(M.steel, -861.90, 3.20, 276.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -861.90, 4.90, 276.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -861.90, 5.28, 276.50, 0.62, 0.14, 0.62, 0, false); n++;
  addCyl(M.steel, -858.10, 3.20, 276.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -858.10, 4.90, 276.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -858.10, 5.28, 276.50, 0.62, 0.14, 0.62, 0, false); n++;
  if (MED) {
  addSphere(M.foliage, -861.55, 2.90, 258.00, 0.55, 0.55, 0.55); n++;
  addSphere(M.foliage, -858.45, 2.90, 270.00, 0.55, 0.55, 0.55); n++;
  addSphere(M.blossom, -861.55, 3.30, 258.00, 0.30, 0.30, 0.30); n++;
  addSphere(M.blossom, -858.45, 3.30, 270.00, 0.30, 0.30, 0.30); n++;
  }
  // FOOTBRIDGE F-1 at x=-780.00
  addBox(M.brickNeo, -780.00, 1.60, 264.00, 3.40, 0.40, 27.00, 0, false); n++;
  addSurfaceBox(-780.00, 1.85, 264.00, 3.40, 0.14, 27.00, 0, { kind: 'bridge' }); n++;
  addBox(M.marble, -780.00, 1.35, 264.00, 3.80, 0.25, 27.40, 0, false); n++;
  addBox(M.steel, -781.55, 2.50, 252.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -778.45, 2.50, 252.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -781.55, 2.50, 256.80, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -778.45, 2.50, 256.80, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -781.55, 2.50, 261.60, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -778.45, 2.50, 261.60, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -781.55, 2.50, 266.40, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -778.45, 2.50, 266.40, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -781.55, 2.50, 271.20, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -778.45, 2.50, 271.20, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -781.55, 2.50, 276.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -778.45, 2.50, 276.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.neonPink, -781.55, 3.10, 264.00, 0.18, 0.14, 26.50, 0, true, { kind: 'railing', vaultable: true }); n++;
  addBox(M.neonPink, -778.45, 3.10, 264.00, 0.18, 0.14, 26.50, 0, true, { kind: 'railing', vaultable: true }); n++;
  addBox(M.steel, -781.55, 2.55, 264.00, 0.10, 0.10, 26.50, 0, false); n++;
  addBox(M.steel, -778.45, 2.55, 264.00, 0.10, 0.10, 26.50, 0, false); n++;
  addCyl(M.steel, -781.90, 3.20, 251.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -781.90, 4.90, 251.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -781.90, 5.28, 251.50, 0.62, 0.14, 0.62, 0, false); n++;
  addCyl(M.steel, -778.10, 3.20, 251.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -778.10, 4.90, 251.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -778.10, 5.28, 251.50, 0.62, 0.14, 0.62, 0, false); n++;
  addCyl(M.steel, -781.90, 3.20, 276.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -781.90, 4.90, 276.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -781.90, 5.28, 276.50, 0.62, 0.14, 0.62, 0, false); n++;
  addCyl(M.steel, -778.10, 3.20, 276.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -778.10, 4.90, 276.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -778.10, 5.28, 276.50, 0.62, 0.14, 0.62, 0, false); n++;
  if (MED) {
  addSphere(M.foliage, -781.55, 2.90, 258.00, 0.55, 0.55, 0.55); n++;
  addSphere(M.foliage, -778.45, 2.90, 270.00, 0.55, 0.55, 0.55); n++;
  addSphere(M.blossom, -781.55, 3.30, 258.00, 0.30, 0.30, 0.30); n++;
  addSphere(M.blossom, -778.45, 3.30, 270.00, 0.30, 0.30, 0.30); n++;
  }
  // FOOTBRIDGE F-2 at x=-700.00
  addBox(M.brickNeo, -700.00, 1.60, 264.00, 3.40, 0.40, 27.00, 0, false); n++;
  addSurfaceBox(-700.00, 1.85, 264.00, 3.40, 0.14, 27.00, 0, { kind: 'bridge' }); n++;
  addBox(M.marble, -700.00, 1.35, 264.00, 3.80, 0.25, 27.40, 0, false); n++;
  addBox(M.steel, -701.55, 2.50, 252.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -698.45, 2.50, 252.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -701.55, 2.50, 256.80, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -698.45, 2.50, 256.80, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -701.55, 2.50, 261.60, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -698.45, 2.50, 261.60, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -701.55, 2.50, 266.40, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -698.45, 2.50, 266.40, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -701.55, 2.50, 271.20, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -698.45, 2.50, 271.20, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -701.55, 2.50, 276.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -698.45, 2.50, 276.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.neonPink, -701.55, 3.10, 264.00, 0.18, 0.14, 26.50, 0, true, { kind: 'railing', vaultable: true }); n++;
  addBox(M.neonPink, -698.45, 3.10, 264.00, 0.18, 0.14, 26.50, 0, true, { kind: 'railing', vaultable: true }); n++;
  addBox(M.steel, -701.55, 2.55, 264.00, 0.10, 0.10, 26.50, 0, false); n++;
  addBox(M.steel, -698.45, 2.55, 264.00, 0.10, 0.10, 26.50, 0, false); n++;
  addCyl(M.steel, -701.90, 3.20, 251.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -701.90, 4.90, 251.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -701.90, 5.28, 251.50, 0.62, 0.14, 0.62, 0, false); n++;
  addCyl(M.steel, -698.10, 3.20, 251.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -698.10, 4.90, 251.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -698.10, 5.28, 251.50, 0.62, 0.14, 0.62, 0, false); n++;
  addCyl(M.steel, -701.90, 3.20, 276.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -701.90, 4.90, 276.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -701.90, 5.28, 276.50, 0.62, 0.14, 0.62, 0, false); n++;
  addCyl(M.steel, -698.10, 3.20, 276.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -698.10, 4.90, 276.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -698.10, 5.28, 276.50, 0.62, 0.14, 0.62, 0, false); n++;
  if (MED) {
  addSphere(M.foliage, -701.55, 2.90, 258.00, 0.55, 0.55, 0.55); n++;
  addSphere(M.foliage, -698.45, 2.90, 270.00, 0.55, 0.55, 0.55); n++;
  addSphere(M.blossom, -701.55, 3.30, 258.00, 0.30, 0.30, 0.30); n++;
  addSphere(M.blossom, -698.45, 3.30, 270.00, 0.30, 0.30, 0.30); n++;
  }
  // FOOTBRIDGE F-3 at x=-620.00
  addBox(M.brickNeo, -620.00, 1.60, 264.00, 3.40, 0.40, 27.00, 0, false); n++;
  addSurfaceBox(-620.00, 1.85, 264.00, 3.40, 0.14, 27.00, 0, { kind: 'bridge' }); n++;
  addBox(M.marble, -620.00, 1.35, 264.00, 3.80, 0.25, 27.40, 0, false); n++;
  addBox(M.steel, -621.55, 2.50, 252.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -618.45, 2.50, 252.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -621.55, 2.50, 256.80, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -618.45, 2.50, 256.80, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -621.55, 2.50, 261.60, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -618.45, 2.50, 261.60, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -621.55, 2.50, 266.40, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -618.45, 2.50, 266.40, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -621.55, 2.50, 271.20, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -618.45, 2.50, 271.20, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -621.55, 2.50, 276.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -618.45, 2.50, 276.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.neonPink, -621.55, 3.10, 264.00, 0.18, 0.14, 26.50, 0, true, { kind: 'railing', vaultable: true }); n++;
  addBox(M.neonPink, -618.45, 3.10, 264.00, 0.18, 0.14, 26.50, 0, true, { kind: 'railing', vaultable: true }); n++;
  addBox(M.steel, -621.55, 2.55, 264.00, 0.10, 0.10, 26.50, 0, false); n++;
  addBox(M.steel, -618.45, 2.55, 264.00, 0.10, 0.10, 26.50, 0, false); n++;
  addCyl(M.steel, -621.90, 3.20, 251.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -621.90, 4.90, 251.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -621.90, 5.28, 251.50, 0.62, 0.14, 0.62, 0, false); n++;
  addCyl(M.steel, -618.10, 3.20, 251.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -618.10, 4.90, 251.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -618.10, 5.28, 251.50, 0.62, 0.14, 0.62, 0, false); n++;
  addCyl(M.steel, -621.90, 3.20, 276.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -621.90, 4.90, 276.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -621.90, 5.28, 276.50, 0.62, 0.14, 0.62, 0, false); n++;
  addCyl(M.steel, -618.10, 3.20, 276.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -618.10, 4.90, 276.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -618.10, 5.28, 276.50, 0.62, 0.14, 0.62, 0, false); n++;
  if (MED) {
  addSphere(M.foliage, -621.55, 2.90, 258.00, 0.55, 0.55, 0.55); n++;
  addSphere(M.foliage, -618.45, 2.90, 270.00, 0.55, 0.55, 0.55); n++;
  addSphere(M.blossom, -621.55, 3.30, 258.00, 0.30, 0.30, 0.30); n++;
  addSphere(M.blossom, -618.45, 3.30, 270.00, 0.30, 0.30, 0.30); n++;
  }
  // FOOTBRIDGE F-4 at x=-540.00
  addBox(M.brickNeo, -540.00, 1.60, 264.00, 3.40, 0.40, 27.00, 0, false); n++;
  addSurfaceBox(-540.00, 1.85, 264.00, 3.40, 0.14, 27.00, 0, { kind: 'bridge' }); n++;
  addBox(M.marble, -540.00, 1.35, 264.00, 3.80, 0.25, 27.40, 0, false); n++;
  addBox(M.steel, -541.55, 2.50, 252.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -538.45, 2.50, 252.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -541.55, 2.50, 256.80, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -538.45, 2.50, 256.80, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -541.55, 2.50, 261.60, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -538.45, 2.50, 261.60, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -541.55, 2.50, 266.40, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -538.45, 2.50, 266.40, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -541.55, 2.50, 271.20, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -538.45, 2.50, 271.20, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -541.55, 2.50, 276.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.steel, -538.45, 2.50, 276.00, 0.15, 1.10, 0.15, 0, false); n++;
  addBox(M.neonPink, -541.55, 3.10, 264.00, 0.18, 0.14, 26.50, 0, true, { kind: 'railing', vaultable: true }); n++;
  addBox(M.neonPink, -538.45, 3.10, 264.00, 0.18, 0.14, 26.50, 0, true, { kind: 'railing', vaultable: true }); n++;
  addBox(M.steel, -541.55, 2.55, 264.00, 0.10, 0.10, 26.50, 0, false); n++;
  addBox(M.steel, -538.45, 2.55, 264.00, 0.10, 0.10, 26.50, 0, false); n++;
  addCyl(M.steel, -541.90, 3.20, 251.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -541.90, 4.90, 251.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -541.90, 5.28, 251.50, 0.62, 0.14, 0.62, 0, false); n++;
  addCyl(M.steel, -538.10, 3.20, 251.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -538.10, 4.90, 251.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -538.10, 5.28, 251.50, 0.62, 0.14, 0.62, 0, false); n++;
  addCyl(M.steel, -541.90, 3.20, 276.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -541.90, 4.90, 276.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -541.90, 5.28, 276.50, 0.62, 0.14, 0.62, 0, false); n++;
  addCyl(M.steel, -538.10, 3.20, 276.50, 0.20, 3.00, false); n++;
  addBox(M.lampGlow, -538.10, 4.90, 276.50, 0.50, 0.60, 0.50, 0, false); n++;
  addBox(M.steel, -538.10, 5.28, 276.50, 0.62, 0.14, 0.62, 0, false); n++;
  if (MED) {
  addSphere(M.foliage, -541.55, 2.90, 258.00, 0.55, 0.55, 0.55); n++;
  addSphere(M.foliage, -538.45, 2.90, 270.00, 0.55, 0.55, 0.55); n++;
  addSphere(M.blossom, -541.55, 3.30, 258.00, 0.30, 0.30, 0.30); n++;
  addSphere(M.blossom, -538.45, 3.30, 270.00, 0.30, 0.30, 0.30); n++;
  }
  // GAS-LAMP ROWS along both canal banks
  addCyl(M.marbleDark, -900.00, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -900.00, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -900.00, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -900.00, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -900.00, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -900.00, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -900.00, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -900.00, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -900.00, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -900.00, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -900.00, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -900.00, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -900.00, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -900.00, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -900.00, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -900.00, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -883.80, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -883.80, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -883.80, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -883.80, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -883.80, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -883.80, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -883.80, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -883.80, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -883.80, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -883.80, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -883.80, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -883.80, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -883.80, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -883.80, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -883.80, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -883.80, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -867.60, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -867.60, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -867.60, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -867.60, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -867.60, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -867.60, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -867.60, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -867.60, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -867.60, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -867.60, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -867.60, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -867.60, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -867.60, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -867.60, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -867.60, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -867.60, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -851.40, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -851.40, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -851.40, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -851.40, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -851.40, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -851.40, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -851.40, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -851.40, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -851.40, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -851.40, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -851.40, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -851.40, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -851.40, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -851.40, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -851.40, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -851.40, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -835.20, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -835.20, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -835.20, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -835.20, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -835.20, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -835.20, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -835.20, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -835.20, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -835.20, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -835.20, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -835.20, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -835.20, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -835.20, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -835.20, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -835.20, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -835.20, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -819.00, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -819.00, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -819.00, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -819.00, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -819.00, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -819.00, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -819.00, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -819.00, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -819.00, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -819.00, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -819.00, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -819.00, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -819.00, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -819.00, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -819.00, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -819.00, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -802.80, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -802.80, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -802.80, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -802.80, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -802.80, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -802.80, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -802.80, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -802.80, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -802.80, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -802.80, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -802.80, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -802.80, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -802.80, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -802.80, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -802.80, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -802.80, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -786.60, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -786.60, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -786.60, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -786.60, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -786.60, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -786.60, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -786.60, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -786.60, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -786.60, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -786.60, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -786.60, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -786.60, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -786.60, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -786.60, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -786.60, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -786.60, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -770.40, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -770.40, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -770.40, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -770.40, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -770.40, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -770.40, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -770.40, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -770.40, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -770.40, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -770.40, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -770.40, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -770.40, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -770.40, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -770.40, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -770.40, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -770.40, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -754.20, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -754.20, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -754.20, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -754.20, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -754.20, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -754.20, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -754.20, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -754.20, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -754.20, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -754.20, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -754.20, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -754.20, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -754.20, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -754.20, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -754.20, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -754.20, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -738.00, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -738.00, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -738.00, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -738.00, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -738.00, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -738.00, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -738.00, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -738.00, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -738.00, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -738.00, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -738.00, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -738.00, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -738.00, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -738.00, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -738.00, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -738.00, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -721.80, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -721.80, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -721.80, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -721.80, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -721.80, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -721.80, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -721.80, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -721.80, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -721.80, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -721.80, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -721.80, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -721.80, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -721.80, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -721.80, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -721.80, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -721.80, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -705.60, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -705.60, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -705.60, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -705.60, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -705.60, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -705.60, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -705.60, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -705.60, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -705.60, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -705.60, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -705.60, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -705.60, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -705.60, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -705.60, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -705.60, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -705.60, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -689.40, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -689.40, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -689.40, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -689.40, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -689.40, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -689.40, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -689.40, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -689.40, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -689.40, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -689.40, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -689.40, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -689.40, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -689.40, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -689.40, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -689.40, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -689.40, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -673.20, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -673.20, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -673.20, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -673.20, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -673.20, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -673.20, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -673.20, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -673.20, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -673.20, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -673.20, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -673.20, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -673.20, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -673.20, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -673.20, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -673.20, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -673.20, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -657.00, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -657.00, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -657.00, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -657.00, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -657.00, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -657.00, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -657.00, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -657.00, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -657.00, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -657.00, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -657.00, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -657.00, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -657.00, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -657.00, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -657.00, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -657.00, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -640.80, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -640.80, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -640.80, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -640.80, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -640.80, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -640.80, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -640.80, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -640.80, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -640.80, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -640.80, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -640.80, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -640.80, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -640.80, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -640.80, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -640.80, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -640.80, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -624.60, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -624.60, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -624.60, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -624.60, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -624.60, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -624.60, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -624.60, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -624.60, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -624.60, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -624.60, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -624.60, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -624.60, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -624.60, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -624.60, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -624.60, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -624.60, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -608.40, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -608.40, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -608.40, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -608.40, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -608.40, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -608.40, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -608.40, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -608.40, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -608.40, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -608.40, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -608.40, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -608.40, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -608.40, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -608.40, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -608.40, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -608.40, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -592.20, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -592.20, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -592.20, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -592.20, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -592.20, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -592.20, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -592.20, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -592.20, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -592.20, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -592.20, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -592.20, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -592.20, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -592.20, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -592.20, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -592.20, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -592.20, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -576.00, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -576.00, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -576.00, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -576.00, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -576.00, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -576.00, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -576.00, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -576.00, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -576.00, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -576.00, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -576.00, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -576.00, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -576.00, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -576.00, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -576.00, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -576.00, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -559.80, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -559.80, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -559.80, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -559.80, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -559.80, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -559.80, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -559.80, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -559.80, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -559.80, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -559.80, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -559.80, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -559.80, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -559.80, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -559.80, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -559.80, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -559.80, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -543.60, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -543.60, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -543.60, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -543.60, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -543.60, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -543.60, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -543.60, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -543.60, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -543.60, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -543.60, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -543.60, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -543.60, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -543.60, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -543.60, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -543.60, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -543.60, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -527.40, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -527.40, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -527.40, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -527.40, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -527.40, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -527.40, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -527.40, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -527.40, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -527.40, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -527.40, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -527.40, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -527.40, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -527.40, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -527.40, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -527.40, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -527.40, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -511.20, 0.25, 278.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -511.20, 2.60, 278.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -511.20, 4.45, 278.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -511.20, 3.30, 278.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -511.20, 5.00, 278.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -511.20, 5.00, 278.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -511.20, 5.45, 278.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -511.20, 5.66, 278.50, 0.13, 0.15, 0.13); n++;
  addCyl(M.marbleDark, -511.20, 0.25, 249.50, 0.70, 0.50, false); n++;
  addCyl(M.steel, -511.20, 2.60, 249.50, 0.22, 4.60, false); n++;
  addCyl(M.steel, -511.20, 4.45, 249.50, 0.32, 0.28, false); n++;
  addBox(M.steel, -511.20, 3.30, 249.50, 0.55, 0.09, 0.09, 0, false); n++;
  addBox(M.lampGlow, -511.20, 5.00, 249.50, 0.55, 0.70, 0.55, 0, false); n++;
  addBox(M.glassDark, -511.20, 5.00, 249.80, 0.40, 0.50, 0.05, 0, false); n++;
  addBox(M.steel, -511.20, 5.45, 249.50, 0.72, 0.16, 0.72, 0, false); n++;
  addSphere(M.steel, -511.20, 5.66, 249.50, 0.13, 0.15, 0.13); n++;
  // GARDEN WALL SQUARES - two communal greens
  // GARDEN SQUARE G-0 at (-820.00, 302.00)
  if (!waterSkip(-820.00, 302.00)) {
  addBox(M.grass, -820.00, 0.12, 302.00, 46.00, 0.24, 26.00, 0, false); n++;
  addBox(M.brickNeo, -820.00, 0.65, 289.00, 46.00, 1.30, 0.45, 0, false); n++;
  addBox(M.marble, -820.00, 1.38, 289.00, 46.30, 0.18, 0.60, 0, false); n++;
  addBox(M.brickNeo, -843.00, 0.65, 302.00, 0.45, 1.30, 26.00, 0, false); n++;
  addBox(M.brickNeo, -797.00, 0.65, 302.00, 0.45, 1.30, 26.00, 0, false); n++;
  addBox(M.brickNeo, -820.00, 0.65, 315.00, 46.00, 1.30, 0.45, 0, false); n++;
  addBox(M.marble, -820.00, 1.38, 315.00, 46.30, 0.18, 0.60, 0, false); n++;
  addBox(M.brickNeo, -843.00, 0.65, 302.00, 0.45, 1.30, 26.00, 0, false); n++;
  addBox(M.brickNeo, -797.00, 0.65, 302.00, 0.45, 1.30, 26.00, 0, false); n++;
  addBox(M.brickNeo, -843.00, 0.95, 289.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -843.00, 2.05, 289.00, 0.50, 0.50, 0.50); n++;
  addBox(M.brickNeo, -843.00, 0.95, 315.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -843.00, 2.05, 315.00, 0.50, 0.50, 0.50); n++;
  addBox(M.brickNeo, -831.50, 0.95, 289.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -831.50, 2.05, 289.00, 0.50, 0.50, 0.50); n++;
  addBox(M.brickNeo, -831.50, 0.95, 315.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -831.50, 2.05, 315.00, 0.50, 0.50, 0.50); n++;
  addBox(M.brickNeo, -820.00, 0.95, 289.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -820.00, 2.05, 289.00, 0.50, 0.50, 0.50); n++;
  addBox(M.brickNeo, -820.00, 0.95, 315.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -820.00, 2.05, 315.00, 0.50, 0.50, 0.50); n++;
  addBox(M.brickNeo, -808.50, 0.95, 289.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -808.50, 2.05, 289.00, 0.50, 0.50, 0.50); n++;
  addBox(M.brickNeo, -808.50, 0.95, 315.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -808.50, 2.05, 315.00, 0.50, 0.50, 0.50); n++;
  addBox(M.brickNeo, -797.00, 0.95, 289.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -797.00, 2.05, 289.00, 0.50, 0.50, 0.50); n++;
  addBox(M.brickNeo, -797.00, 0.95, 315.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -797.00, 2.05, 315.00, 0.50, 0.50, 0.50); n++;
  if (MED) {
  addBox(M.steel, -840.00, 1.50, 289.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -840.00, 1.50, 315.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -836.40, 1.50, 289.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -836.40, 1.50, 315.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -832.80, 1.50, 289.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -832.80, 1.50, 315.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -829.20, 1.50, 289.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -829.20, 1.50, 315.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -825.60, 1.50, 289.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -825.60, 1.50, 315.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -822.00, 1.50, 289.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -822.00, 1.50, 315.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -818.40, 1.50, 289.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -818.40, 1.50, 315.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -814.80, 1.50, 289.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -814.80, 1.50, 315.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -811.20, 1.50, 289.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -811.20, 1.50, 315.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -807.60, 1.50, 289.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -807.60, 1.50, 315.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -804.00, 1.50, 289.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -804.00, 1.50, 315.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -800.40, 1.50, 289.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -800.40, 1.50, 315.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -820.00, 1.95, 289.00, 44.00, 0.09, 0.09, 0, false); n++;
  addBox(M.steel, -820.00, 1.95, 315.00, 44.00, 0.09, 0.09, 0, false); n++;
  }
  addCyl(M.trunk, -835.00, 1.60, 296.00, 0.50, 3.20, false); n++;
  addSphere(M.foliage, -835.00, 3.90, 296.00, 2.20, 2.00, 2.20); n++;
  addCyl(M.trunk, -833.00, 1.40, 309.00, 0.40, 2.80, false); n++;
  addSphere(M.blossom, -833.00, 3.40, 309.00, 1.80, 1.60, 1.80); n++;
  addCyl(M.trunk, -825.00, 1.60, 296.00, 0.50, 3.20, false); n++;
  addSphere(M.foliage, -825.00, 3.90, 296.00, 2.20, 2.00, 2.20); n++;
  addCyl(M.trunk, -823.00, 1.40, 309.00, 0.40, 2.80, false); n++;
  addSphere(M.blossom, -823.00, 3.40, 309.00, 1.80, 1.60, 1.80); n++;
  addCyl(M.trunk, -815.00, 1.60, 296.00, 0.50, 3.20, false); n++;
  addSphere(M.foliage, -815.00, 3.90, 296.00, 2.20, 2.00, 2.20); n++;
  addCyl(M.trunk, -813.00, 1.40, 309.00, 0.40, 2.80, false); n++;
  addSphere(M.blossom, -813.00, 3.40, 309.00, 1.80, 1.60, 1.80); n++;
  addCyl(M.trunk, -805.00, 1.60, 296.00, 0.50, 3.20, false); n++;
  addSphere(M.foliage, -805.00, 3.90, 296.00, 2.20, 2.00, 2.20); n++;
  addCyl(M.trunk, -803.00, 1.40, 309.00, 0.40, 2.80, false); n++;
  addSphere(M.blossom, -803.00, 3.40, 309.00, 1.80, 1.60, 1.80); n++;
  addBox(M.marbleDark, -820.00, 1.10, 289.00, 3.00, 1.40, 0.30, 0, false); n++;
  addBox(M.winGold, -820.00, 1.25, 289.00, 2.40, 0.70, 0.34, 0, false); n++;
  addBox(M.marble, -820.00, 1.95, 289.00, 3.20, 0.20, 0.40, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -820.00, 2.35, 289.00, 2.4, 0.22, 0.14, 0, false)); n++;
  heavyMeshes.push(addSphere(M.foliage, -840.00, 0.8, 302.00, 1.4, 1.0, 1.4)); n++;
  heavyMeshes.push(addSphere(M.foliage, -800.00, 0.8, 302.00, 1.4, 1.0, 1.4)); n++;
  heavyMeshes.push(addSphere(M.blossom, -838.00, 1.6, 305.00, 0.9, 0.7, 0.9)); n++;
  heavyMeshes.push(addSphere(M.blossom, -802.00, 1.6, 299.00, 0.9, 0.7, 0.9)); n++; }
  }
  // GARDEN SQUARE G-1 at (-660.00, 226.00)
  if (!waterSkip(-660.00, 226.00)) {
  addBox(M.grass, -660.00, 0.12, 226.00, 46.00, 0.24, 26.00, 0, false); n++;
  addBox(M.brickNeo, -660.00, 0.65, 213.00, 46.00, 1.30, 0.45, 0, false); n++;
  addBox(M.marble, -660.00, 1.38, 213.00, 46.30, 0.18, 0.60, 0, false); n++;
  addBox(M.brickNeo, -683.00, 0.65, 226.00, 0.45, 1.30, 26.00, 0, false); n++;
  addBox(M.brickNeo, -637.00, 0.65, 226.00, 0.45, 1.30, 26.00, 0, false); n++;
  addBox(M.brickNeo, -660.00, 0.65, 239.00, 46.00, 1.30, 0.45, 0, false); n++;
  addBox(M.marble, -660.00, 1.38, 239.00, 46.30, 0.18, 0.60, 0, false); n++;
  addBox(M.brickNeo, -683.00, 0.65, 226.00, 0.45, 1.30, 26.00, 0, false); n++;
  addBox(M.brickNeo, -637.00, 0.65, 226.00, 0.45, 1.30, 26.00, 0, false); n++;
  addBox(M.brickNeo, -683.00, 0.95, 213.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -683.00, 2.05, 213.00, 0.50, 0.50, 0.50); n++;
  addBox(M.brickNeo, -683.00, 0.95, 239.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -683.00, 2.05, 239.00, 0.50, 0.50, 0.50); n++;
  addBox(M.brickNeo, -671.50, 0.95, 213.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -671.50, 2.05, 213.00, 0.50, 0.50, 0.50); n++;
  addBox(M.brickNeo, -671.50, 0.95, 239.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -671.50, 2.05, 239.00, 0.50, 0.50, 0.50); n++;
  addBox(M.brickNeo, -660.00, 0.95, 213.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -660.00, 2.05, 213.00, 0.50, 0.50, 0.50); n++;
  addBox(M.brickNeo, -660.00, 0.95, 239.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -660.00, 2.05, 239.00, 0.50, 0.50, 0.50); n++;
  addBox(M.brickNeo, -648.50, 0.95, 213.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -648.50, 2.05, 213.00, 0.50, 0.50, 0.50); n++;
  addBox(M.brickNeo, -648.50, 0.95, 239.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -648.50, 2.05, 239.00, 0.50, 0.50, 0.50); n++;
  addBox(M.brickNeo, -637.00, 0.95, 213.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -637.00, 2.05, 213.00, 0.50, 0.50, 0.50); n++;
  addBox(M.brickNeo, -637.00, 0.95, 239.00, 0.70, 1.90, 0.70, 0, false); n++;
  addSphere(M.marble, -637.00, 2.05, 239.00, 0.50, 0.50, 0.50); n++;
  if (MED) {
  addBox(M.steel, -680.00, 1.50, 213.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -680.00, 1.50, 239.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -676.40, 1.50, 213.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -676.40, 1.50, 239.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -672.80, 1.50, 213.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -672.80, 1.50, 239.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -669.20, 1.50, 213.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -669.20, 1.50, 239.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -665.60, 1.50, 213.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -665.60, 1.50, 239.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -662.00, 1.50, 213.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -662.00, 1.50, 239.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -658.40, 1.50, 213.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -658.40, 1.50, 239.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -654.80, 1.50, 213.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -654.80, 1.50, 239.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -651.20, 1.50, 213.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -651.20, 1.50, 239.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -647.60, 1.50, 213.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -647.60, 1.50, 239.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -644.00, 1.50, 213.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -644.00, 1.50, 239.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -640.40, 1.50, 213.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -640.40, 1.50, 239.00, 0.08, 1.00, 0.08, 0, false); n++;
  addBox(M.steel, -660.00, 1.95, 213.00, 44.00, 0.09, 0.09, 0, false); n++;
  addBox(M.steel, -660.00, 1.95, 239.00, 44.00, 0.09, 0.09, 0, false); n++;
  }
  addCyl(M.trunk, -675.00, 1.60, 220.00, 0.50, 3.20, false); n++;
  addSphere(M.foliage, -675.00, 3.90, 220.00, 2.20, 2.00, 2.20); n++;
  addCyl(M.trunk, -673.00, 1.40, 233.00, 0.40, 2.80, false); n++;
  addSphere(M.blossom, -673.00, 3.40, 233.00, 1.80, 1.60, 1.80); n++;
  addCyl(M.trunk, -665.00, 1.60, 220.00, 0.50, 3.20, false); n++;
  addSphere(M.foliage, -665.00, 3.90, 220.00, 2.20, 2.00, 2.20); n++;
  addCyl(M.trunk, -663.00, 1.40, 233.00, 0.40, 2.80, false); n++;
  addSphere(M.blossom, -663.00, 3.40, 233.00, 1.80, 1.60, 1.80); n++;
  addCyl(M.trunk, -655.00, 1.60, 220.00, 0.50, 3.20, false); n++;
  addSphere(M.foliage, -655.00, 3.90, 220.00, 2.20, 2.00, 2.20); n++;
  addCyl(M.trunk, -653.00, 1.40, 233.00, 0.40, 2.80, false); n++;
  addSphere(M.blossom, -653.00, 3.40, 233.00, 1.80, 1.60, 1.80); n++;
  addCyl(M.trunk, -645.00, 1.60, 220.00, 0.50, 3.20, false); n++;
  addSphere(M.foliage, -645.00, 3.90, 220.00, 2.20, 2.00, 2.20); n++;
  addCyl(M.trunk, -643.00, 1.40, 233.00, 0.40, 2.80, false); n++;
  addSphere(M.blossom, -643.00, 3.40, 233.00, 1.80, 1.60, 1.80); n++;
  addBox(M.marbleDark, -660.00, 1.10, 213.00, 3.00, 1.40, 0.30, 0, false); n++;
  addBox(M.winGold, -660.00, 1.25, 213.00, 2.40, 0.70, 0.34, 0, false); n++;
  addBox(M.marble, -660.00, 1.95, 213.00, 3.20, 0.20, 0.40, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -660.00, 2.35, 213.00, 2.4, 0.22, 0.14, 0, false)); n++;
  heavyMeshes.push(addSphere(M.foliage, -680.00, 0.8, 226.00, 1.4, 1.0, 1.4)); n++;
  heavyMeshes.push(addSphere(M.foliage, -640.00, 0.8, 226.00, 1.4, 1.0, 1.4)); n++;
  heavyMeshes.push(addSphere(M.blossom, -678.00, 1.6, 229.00, 0.9, 0.7, 0.9)); n++;
  heavyMeshes.push(addSphere(M.blossom, -642.00, 1.6, 223.00, 0.9, 0.7, 0.9)); n++; }
  }
  // CHURCH OF THE TOWPATH - spire landmark east of the locks
  if (!waterSkip(-486, 300)) {
  addBox(M.marbleDark, -486.00, 0.40, 300.00, 16.00, 0.80, 16.00, 0, false); n++;
  addBox(M.marble, -486.00, 3.40, 300.00, 9.00, 6.00, 9.00, 0, false); n++;
  addBox(M.marbleDark, -486.00, 7.60, 300.00, 7.50, 2.40, 7.50, 0, false); n++;
  addBox(M.marble, -486.00, 10.40, 300.00, 6.00, 3.20, 6.00, 0, false); n++;
  addBox(M.marbleDark, -490.20, 2.60, 295.80, 1.40, 5.20, 1.40, 0, false); n++;
  addBox(M.marble, -490.20, 5.50, 295.80, 1.70, 0.40, 1.70, 0, false); n++;
  addBox(M.marbleDark, -490.20, 2.60, 304.20, 1.40, 5.20, 1.40, 0, false); n++;
  addBox(M.marble, -490.20, 5.50, 304.20, 1.70, 0.40, 1.70, 0, false); n++;
  addBox(M.marbleDark, -481.80, 2.60, 295.80, 1.40, 5.20, 1.40, 0, false); n++;
  addBox(M.marble, -481.80, 5.50, 295.80, 1.70, 0.40, 1.70, 0, false); n++;
  addBox(M.marbleDark, -481.80, 2.60, 304.20, 1.40, 5.20, 1.40, 0, false); n++;
  addBox(M.marble, -481.80, 5.50, 304.20, 1.70, 0.40, 1.70, 0, false); n++;
  addBox(M.winGold, -486.00, 2.20, 295.40, 1.60, 2.40, 0.20, 0, false); n++;
  addBox(M.marble, -486.00, 3.55, 295.40, 2.00, 0.30, 0.30, 0, false); n++;
  addBox(M.marbleDark, -486.00, 0.85, 295.40, 2.00, 0.25, 0.35, 0, false); n++;
  addBox(M.winGold, -486.00, 5.00, 295.40, 1.60, 2.40, 0.20, 0, false); n++;
  addBox(M.marble, -486.00, 6.35, 295.40, 2.00, 0.30, 0.30, 0, false); n++;
  addBox(M.marbleDark, -486.00, 3.65, 295.40, 2.00, 0.25, 0.35, 0, false); n++;
  addBox(M.marbleDark, -486.00, 10.40, 296.90, 3.00, 3.00, 0.30, 0, false); n++;
  addBox(M.winGold, -486.00, 10.90, 296.90, 2.20, 0.50, 0.34, 0, false); n++;
  addBox(M.winGold, -486.00, 9.90, 296.90, 0.50, 2.20, 0.34, 0, false); n++;
  addBox(M.steel, -486.00, 10.40, 297.00, 2.40, 0.12, 0.10, 0, false); n++;
  addBox(M.steel, -486.40, 10.90, 297.00, 0.12, 1.20, 0.10, 0, false); n++;
  addBox(M.trunk, -488.20, 10.40, 300.00, 1.40, 2.60, 0.20, 0, false); n++;
  addBox(M.trunk, -483.80, 10.40, 300.00, 1.40, 2.60, 0.20, 0, false); n++;
  addBox(M.trunk, -486.00, 10.40, 297.80, 0.20, 2.60, 1.40, 0, false); n++;
  addBox(M.trunk, -486.00, 10.40, 302.20, 0.20, 2.60, 1.40, 0, false); n++;
  addBox(M.marbleDark, -486.00, 12.40, 300.00, 5.20, 1.50, 5.20, 0, false); n++;
  addBox(M.marbleDark, -486.00, 13.90, 300.00, 4.60, 1.50, 4.60, 0, false); n++;
  addBox(M.marbleDark, -486.00, 15.40, 300.00, 4.00, 1.50, 4.00, 0, false); n++;
  addBox(M.marbleDark, -486.00, 16.90, 300.00, 3.40, 1.50, 3.40, 0, false); n++;
  addBox(M.marbleDark, -486.00, 18.40, 300.00, 2.80, 1.50, 2.80, 0, false); n++;
  addBox(M.marbleDark, -486.00, 19.90, 300.00, 2.20, 1.50, 2.20, 0, false); n++;
  addBox(M.marbleDark, -486.00, 21.40, 300.00, 1.60, 1.50, 1.60, 0, false); n++;
  addBox(M.marbleDark, -486.00, 22.90, 300.00, 1.00, 1.50, 1.00, 0, false); n++;
  addCyl(M.steel, -486.00, 25.20, 300.00, 0.30, 1.60, false); n++;
  addBox(M.neonGold, -486.00, 25.90, 300.00, 0.90, 0.18, 0.18, 0, false); n++;
  addBox(M.neonGold, -486.00, 26.30, 300.00, 0.18, 1.00, 0.18, 0, false); n++;
  addBox(M.brickNeo, -486.00, 0.75, 291.50, 20.00, 1.50, 0.50, 0, false); n++;
  addBox(M.marble, -486.00, 1.60, 291.50, 20.30, 0.20, 0.65, 0, false); n++;
  addBox(M.brickNeo, -495.00, 1.10, 291.50, 0.70, 2.20, 0.70, 0, false); n++;
  addSphere(M.marble, -495.00, 2.40, 291.50, 0.52, 0.52, 0.52); n++;
  addBox(M.brickNeo, -490.50, 1.10, 291.50, 0.70, 2.20, 0.70, 0, false); n++;
  addSphere(M.marble, -490.50, 2.40, 291.50, 0.52, 0.52, 0.52); n++;
  addBox(M.brickNeo, -486.00, 1.10, 291.50, 0.70, 2.20, 0.70, 0, false); n++;
  addSphere(M.marble, -486.00, 2.40, 291.50, 0.52, 0.52, 0.52); n++;
  addBox(M.brickNeo, -481.50, 1.10, 291.50, 0.70, 2.20, 0.70, 0, false); n++;
  addSphere(M.marble, -481.50, 2.40, 291.50, 0.52, 0.52, 0.52); n++;
  addBox(M.brickNeo, -477.00, 1.10, 291.50, 0.70, 2.20, 0.70, 0, false); n++;
  addSphere(M.marble, -477.00, 2.40, 291.50, 0.52, 0.52, 0.52); n++;
  addCyl(M.steel, -495.00, 2.20, 291.50, 0.20, 4.00, false); n++;
  addBox(M.lampGlow, -495.00, 4.40, 291.50, 0.50, 0.60, 0.50, 0, false); n++;
  addCyl(M.steel, -477.00, 2.20, 291.50, 0.20, 4.00, false); n++;
  addBox(M.lampGlow, -477.00, 4.40, 291.50, 0.50, 0.60, 0.50, 0, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.marbleDark, -486, 2.0, 291.7, 4.0, 1.2, 0.2, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonPink, -486, 2.1, 291.75, 3.4, 0.4, 0.1, 0, false)); n++; }
  }
  // WALL SIGN FRAMES (HEAVY) - chandlery, ropewalk, coal, packet office
  if (HEAVY && !waterSkip(-892.00, 277.20)) {
  heavyMeshes.push(addBox(M.marbleDark, -892.00, 6.8, 277.20, 3.2, 1.1, 0.22, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -892.00, 6.8, 277.32, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -892.00, 6.35, 277.32, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -893.70, 6.8, 277.20, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -890.30, 6.8, 277.20, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -893.70, 7.55, 277.20, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -890.30, 7.55, 277.20, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addSphere(M.winGold, -892.00, 7.5, 277.20, 0.3, 0.3, 0.3)); n++; }
  if (HEAVY && !waterSkip(-862.00, 250.80)) {
  heavyMeshes.push(addBox(M.marbleDark, -862.00, 6.8, 250.80, 3.2, 1.1, 0.22, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -862.00, 6.8, 250.92, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -862.00, 6.35, 250.92, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -863.70, 6.8, 250.80, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -860.30, 6.8, 250.80, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -863.70, 7.55, 250.80, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -860.30, 7.55, 250.80, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addSphere(M.winGold, -862.00, 7.5, 250.80, 0.3, 0.3, 0.3)); n++; }
  if (HEAVY && !waterSkip(-832.00, 277.20)) {
  heavyMeshes.push(addBox(M.marbleDark, -832.00, 6.8, 277.20, 3.2, 1.1, 0.22, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -832.00, 6.8, 277.32, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -832.00, 6.35, 277.32, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -833.70, 6.8, 277.20, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -830.30, 6.8, 277.20, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -833.70, 7.55, 277.20, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -830.30, 7.55, 277.20, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addSphere(M.winGold, -832.00, 7.5, 277.20, 0.3, 0.3, 0.3)); n++; }
  if (HEAVY && !waterSkip(-802.00, 250.80)) {
  heavyMeshes.push(addBox(M.marbleDark, -802.00, 6.8, 250.80, 3.2, 1.1, 0.22, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -802.00, 6.8, 250.92, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -802.00, 6.35, 250.92, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -803.70, 6.8, 250.80, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -800.30, 6.8, 250.80, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -803.70, 7.55, 250.80, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -800.30, 7.55, 250.80, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addSphere(M.winGold, -802.00, 7.5, 250.80, 0.3, 0.3, 0.3)); n++; }
  if (HEAVY && !waterSkip(-772.00, 277.20)) {
  heavyMeshes.push(addBox(M.marbleDark, -772.00, 6.8, 277.20, 3.2, 1.1, 0.22, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -772.00, 6.8, 277.32, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -772.00, 6.35, 277.32, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -773.70, 6.8, 277.20, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -770.30, 6.8, 277.20, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -773.70, 7.55, 277.20, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -770.30, 7.55, 277.20, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addSphere(M.winGold, -772.00, 7.5, 277.20, 0.3, 0.3, 0.3)); n++; }
  if (HEAVY && !waterSkip(-742.00, 250.80)) {
  heavyMeshes.push(addBox(M.marbleDark, -742.00, 6.8, 250.80, 3.2, 1.1, 0.22, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -742.00, 6.8, 250.92, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -742.00, 6.35, 250.92, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -743.70, 6.8, 250.80, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -740.30, 6.8, 250.80, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -743.70, 7.55, 250.80, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -740.30, 7.55, 250.80, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addSphere(M.winGold, -742.00, 7.5, 250.80, 0.3, 0.3, 0.3)); n++; }
  if (HEAVY && !waterSkip(-712.00, 277.20)) {
  heavyMeshes.push(addBox(M.marbleDark, -712.00, 6.8, 277.20, 3.2, 1.1, 0.22, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -712.00, 6.8, 277.32, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -712.00, 6.35, 277.32, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -713.70, 6.8, 277.20, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -710.30, 6.8, 277.20, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -713.70, 7.55, 277.20, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -710.30, 7.55, 277.20, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addSphere(M.winGold, -712.00, 7.5, 277.20, 0.3, 0.3, 0.3)); n++; }
  if (HEAVY && !waterSkip(-682.00, 250.80)) {
  heavyMeshes.push(addBox(M.marbleDark, -682.00, 6.8, 250.80, 3.2, 1.1, 0.22, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -682.00, 6.8, 250.92, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -682.00, 6.35, 250.92, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -683.70, 6.8, 250.80, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -680.30, 6.8, 250.80, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -683.70, 7.55, 250.80, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -680.30, 7.55, 250.80, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addSphere(M.winGold, -682.00, 7.5, 250.80, 0.3, 0.3, 0.3)); n++; }
  if (HEAVY && !waterSkip(-652.00, 277.20)) {
  heavyMeshes.push(addBox(M.marbleDark, -652.00, 6.8, 277.20, 3.2, 1.1, 0.22, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -652.00, 6.8, 277.32, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -652.00, 6.35, 277.32, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -653.70, 6.8, 277.20, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -650.30, 6.8, 277.20, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -653.70, 7.55, 277.20, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -650.30, 7.55, 277.20, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addSphere(M.winGold, -652.00, 7.5, 277.20, 0.3, 0.3, 0.3)); n++; }
  if (HEAVY && !waterSkip(-622.00, 250.80)) {
  heavyMeshes.push(addBox(M.marbleDark, -622.00, 6.8, 250.80, 3.2, 1.1, 0.22, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -622.00, 6.8, 250.92, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -622.00, 6.35, 250.92, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -623.70, 6.8, 250.80, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -620.30, 6.8, 250.80, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -623.70, 7.55, 250.80, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -620.30, 7.55, 250.80, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addSphere(M.winGold, -622.00, 7.5, 250.80, 0.3, 0.3, 0.3)); n++; }
  if (HEAVY && !waterSkip(-592.00, 277.20)) {
  heavyMeshes.push(addBox(M.marbleDark, -592.00, 6.8, 277.20, 3.2, 1.1, 0.22, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -592.00, 6.8, 277.32, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -592.00, 6.35, 277.32, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -593.70, 6.8, 277.20, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -590.30, 6.8, 277.20, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -593.70, 7.55, 277.20, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -590.30, 7.55, 277.20, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addSphere(M.winGold, -592.00, 7.5, 277.20, 0.3, 0.3, 0.3)); n++; }
  if (HEAVY && !waterSkip(-562.00, 250.80)) {
  heavyMeshes.push(addBox(M.marbleDark, -562.00, 6.8, 250.80, 3.2, 1.1, 0.22, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -562.00, 6.8, 250.92, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.neonGold, -562.00, 6.35, 250.92, 2.8, 0.14, 0.06, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -563.70, 6.8, 250.80, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.steel, -560.30, 6.8, 250.80, 0.12, 1.3, 0.3, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -563.70, 7.55, 250.80, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addBox(M.marble, -560.30, 7.55, 250.80, 0.35, 0.2, 0.35, 0, false)); n++;
  heavyMeshes.push(addSphere(M.winGold, -562.00, 7.5, 250.80, 0.3, 0.3, 0.3)); n++; }
  animated.push((t) => {
    for (let i = 0; i < swayers.length; i++) {
      const sw = swayers[i];
      sw.node.rotation.x = Math.sin(t * 1.4 + sw.phase) * 0.08;
    }
  });
  return { houses: 40, locks: 6, bridges: 5, streetLamps: 50, gardens: 2, parts: n, heavy: heavyMeshes.length,
    setDetail(d) { const on = d >= 2; for (let i = 0; i < heavyMeshes.length; i++) heavyMeshes[i].setEnabled(on); } };
}
