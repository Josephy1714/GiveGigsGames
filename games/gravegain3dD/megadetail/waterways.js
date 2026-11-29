// waterways.js - Potomac waterways megadetail: arch + suspension bridges, channel buoys,
// marina docks + pilings, canal locks, riverside promenades.
// KIT CONTRACT (scout result 1): entry export function buildWaterways(api, opts) takes the same api
// object applyHyperDensity receives: { scene, BABYLON, M, addBox, addCyl, addSphere, addSurfaceBox,
// addAABBCollider, ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, LANDMARKS, getPotomacCenterZ,
// getPotomacHalfWidth, getDistrictAt, rand, isWaterAt, isPointInAnyCircle, registerChunkMesh,
// towers, animated }. CALLER sets chunkingActive=true around the call so registerChunkMesh registers
// (helpers call it internally on every instance = LOD/cull hooks via updateChunks; nothing here
// invents LOD sets). RULES HONORED: shared M.* materials only (no new materials, no StandardMaterial);
// every static mesh frozen + isPickable=false inside helpers (shared instanced sources); instancing for
// repeats via the helpers' per-material source pools; seeded api.rand() only (no Math.random);
// DETAIL flag (opts.detail ?? api.detail ?? 3): MED (detail>=1) gates trim/panels/glazing bars,
// HEAVY (detail>=2) gates beacons/neon strips/spare trim, collected in heavyMeshes with a
// setDetail(d) handle. No per-frame work: statics are chunk-culled (tidal-basin.js precedent);
// nothing is pushed into animated[] because water motion would need dynamic parents outside the
// KIT helper set. Anchor nodes verified against city-data.js POTOMAC_CURVE nodes:
// (-712,-376,hw52) (-328,-488,hw52) (88,-464,hw52) (-472,-456,hw56) (288,-448,hw48).
// INTEGRATOR: import { buildWaterways } in city-builder.js and call it inside the section-15 block
// between chunkingActive=true/false, passing the same api object given to applyHyperDensity.
// Returns a stats object (recorded, no RNG consumed at runtime: all coordinates are literals).
export function buildWaterways(api, opts) {
  opts = opts || {};
  const { M, addBox, addCyl, addSphere, addSurfaceBox, addAABBCollider, rand } = api;
  const getPotomacCenterZ = api.getPotomacCenterZ; const getPotomacHalfWidth = api.getPotomacHalfWidth;
  const getDistrictAt = api.getDistrictAt; const isWaterAt = api.isWaterAt;
  const isPointInAnyCircle = api.isPointInAnyCircle;
  const animated = api.animated || [];
  void getPotomacCenterZ; void getPotomacHalfWidth; void getDistrictAt; void isWaterAt;
  void isPointInAnyCircle;
  const detail = (opts && typeof opts.detail === 'number') ? opts.detail :
    ((api.detail === undefined || api.detail === null) ? 3 : (api.detail | 0));
  const MED = detail >= 1; const HEAVY = detail >= 2;
  const R = () => rand();
  void R;
  let n = 0;
  const heavyMeshes = [];
  const stats = { bridges: 0, arch: 0, susp: 0, buoys: 0, marinas: 0, docks: 0, locks: 0,
    promenades: 0, kiosks: 0, flags: 0, overlooks: 0, parts: 0, heavy: 0 };
  // memorial stone arch bridge x=-712 z -462.00..-290.00 deckY=8.0
  addSurfaceBox(-712.00, 8.05, -376.00, 14.00, 0.30, 172.00, 0.00); n++;
  addBox(M.concrete, -712.00, 7.65, -376.00, 14.00, 0.60, 172.00, 0.00, false); n++;
  addBox(M.marble, -718.70, 8.35, -376.00, 0.60, 0.50, 172.00, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -718.70, 8.72, -376.00, 0.80, 0.24, 172.00, 0.00, false); n++; }
  addBox(M.concrete, -718.70, 7.25, -376.00, 0.50, 0.30, 172.00, 0.00, false); n++;
  addBox(M.marbleDark, -718.70, 8.05, -376.00, 0.34, 0.20, 172.00, 0.00, false); n++;
  addBox(M.marble, -705.30, 8.35, -376.00, 0.60, 0.50, 172.00, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -705.30, 8.72, -376.00, 0.80, 0.24, 172.00, 0.00, false); n++; }
  addBox(M.concrete, -705.30, 7.25, -376.00, 0.50, 0.30, 172.00, 0.00, false); n++;
  addBox(M.marbleDark, -705.30, 8.05, -376.00, 0.34, 0.20, 172.00, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -458.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -450.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -442.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -434.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -426.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -418.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -410.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -402.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -394.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -386.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -378.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -370.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -362.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -354.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -346.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -338.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -330.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -322.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -314.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -306.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -712.00, 8.22, -298.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.crosswalk, -716.00, 8.22, -459.00, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -716.00, 8.22, -456.80, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -716.00, 8.22, -454.60, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -716.00, 8.22, -452.40, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -716.00, 8.22, -450.20, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -716.00, 8.22, -448.00, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -716.00, 8.22, -293.00, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -716.00, 8.22, -295.20, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -716.00, 8.22, -297.40, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -716.00, 8.22, -299.60, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -716.00, 8.22, -301.80, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -716.00, 8.22, -304.00, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.concrete, -712.00, 2.00, -460.50, 20.00, 4.00, 5.00, 0.00, false); n++;
  addBox(M.marbleDark, -712.00, 4.20, -460.50, 20.60, 0.50, 5.60, 0.00, false); n++;
  addBox(M.marble, -712.00, 4.60, -460.50, 21.00, 0.30, 6.00, 0.00, false); n++;
  if (MED) { addBox(M.concrete, -712.00, 5.00, -460.50, 19.00, 0.50, 4.20, 0.00, false); n++; }
  addBox(M.concrete, -722.40, 1.60, -460.50, 3.00, 3.20, 7.00, -0.60, false); n++;
  addBox(M.marbleDark, -722.40, 3.40, -460.50, 3.20, 0.40, 7.20, -0.60, false); n++;
  addBox(M.steel, -720.20, 9.20, -460.50, 0.40, 2.40, 0.40, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -720.20, 10.60, -460.50, 0.70, 0.50, 0.70, 0.00, false)); n++; }
  addBox(M.concrete, -701.60, 1.60, -460.50, 3.00, 3.20, 7.00, 0.60, false); n++;
  addBox(M.marbleDark, -701.60, 3.40, -460.50, 3.20, 0.40, 7.20, 0.60, false); n++;
  addBox(M.steel, -703.80, 9.20, -460.50, 0.40, 2.40, 0.40, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -703.80, 10.60, -460.50, 0.70, 0.50, 0.70, 0.00, false)); n++; }
  addBox(M.marbleDark, -712.00, 3.00, -460.50, 4.00, 1.60, 0.40, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonCyan, -712.00, 3.00, -460.50, 3.20, 0.18, 0.10, 0.00, false)); n++; }
  addAABBCollider(-712.00, 2.00, -460.50, 20.00, 4.00, 5.00); n++;
  addBox(M.concrete, -712.00, 2.00, -291.50, 20.00, 4.00, 5.00, 0.00, false); n++;
  addBox(M.marbleDark, -712.00, 4.20, -291.50, 20.60, 0.50, 5.60, 0.00, false); n++;
  addBox(M.marble, -712.00, 4.60, -291.50, 21.00, 0.30, 6.00, 0.00, false); n++;
  if (MED) { addBox(M.concrete, -712.00, 5.00, -291.50, 19.00, 0.50, 4.20, 0.00, false); n++; }
  addBox(M.concrete, -722.40, 1.60, -291.50, 3.00, 3.20, 7.00, -0.60, false); n++;
  addBox(M.marbleDark, -722.40, 3.40, -291.50, 3.20, 0.40, 7.20, -0.60, false); n++;
  addBox(M.steel, -720.20, 9.20, -291.50, 0.40, 2.40, 0.40, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -720.20, 10.60, -291.50, 0.70, 0.50, 0.70, 0.00, false)); n++; }
  addBox(M.concrete, -701.60, 1.60, -291.50, 3.00, 3.20, 7.00, 0.60, false); n++;
  addBox(M.marbleDark, -701.60, 3.40, -291.50, 3.20, 0.40, 7.20, 0.60, false); n++;
  addBox(M.steel, -703.80, 9.20, -291.50, 0.40, 2.40, 0.40, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -703.80, 10.60, -291.50, 0.70, 0.50, 0.70, 0.00, false)); n++; }
  addBox(M.marbleDark, -712.00, 3.00, -291.50, 4.00, 1.60, 0.40, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonCyan, -712.00, 3.00, -291.50, 3.20, 0.18, 0.10, 0.00, false)); n++; }
  addAABBCollider(-712.00, 2.00, -291.50, 20.00, 4.00, 5.00); n++;
  addBox(M.concrete, -712.00, 0.50, -404.67, 5.00, 5.00, 3.40, 0.00, false); n++;
  addBox(M.marbleDark, -712.00, 3.20, -404.67, 5.60, 0.50, 4.00, 0.00, false); n++;
  addBox(M.concrete, -712.00, 1.00, -407.87, 3.00, 4.00, 2.20, 0.50, false); n++;
  addBox(M.concrete, -712.00, 1.00, -401.47, 3.00, 4.00, 2.20, -0.50, false); n++;
  if (MED) { addBox(M.marble, -712.00, 3.60, -404.67, 4.60, 0.30, 3.20, 0.00, false); n++; }
  addBox(M.steel, -712.00, 5.20, -404.67, 0.50, 3.40, 0.50, 0.00, false); n++;
  addBox(M.concrete, -712.00, 0.50, -347.33, 5.00, 5.00, 3.40, 0.00, false); n++;
  addBox(M.marbleDark, -712.00, 3.20, -347.33, 5.60, 0.50, 4.00, 0.00, false); n++;
  addBox(M.concrete, -712.00, 1.00, -350.53, 3.00, 4.00, 2.20, 0.50, false); n++;
  addBox(M.concrete, -712.00, 1.00, -344.13, 3.00, 4.00, 2.20, -0.50, false); n++;
  if (MED) { addBox(M.marble, -712.00, 3.60, -347.33, 4.60, 0.30, 3.20, 0.00, false); n++; }
  addBox(M.steel, -712.00, 5.20, -347.33, 0.50, 3.40, 0.50, 0.00, false); n++;
  addBox(M.marbleDark, -718.40, 1.00, -462.00, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.95, 1.10, -462.00, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -718.40, 3.12, -456.27, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -718.40, 4.78, -450.53, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.95, 4.88, -450.53, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -718.40, 5.96, -444.80, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -718.40, 6.66, -439.07, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.95, 6.76, -439.07, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -718.40, 6.90, -433.33, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -718.40, 6.66, -427.60, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.95, 6.76, -427.60, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -718.40, 5.96, -421.87, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -718.40, 4.78, -416.13, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.95, 4.88, -416.13, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -718.40, 3.12, -410.40, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -718.40, 1.00, -404.67, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.95, 1.10, -404.67, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marble, -718.40, 7.05, -433.33, 1.20, 0.70, 1.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -718.40, 7.50, -433.33, 0.50, 0.18, 0.50, 0.00, false)); n++; }
  addBox(M.concrete, -718.40, 2.20, -462.00, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.concrete, -718.40, 2.20, -404.67, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -718.40, 6.41, -447.67, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -718.40, 7.30, -447.67, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -718.40, 7.15, -433.33, 0.90, 0.50, 1.10, 0.00, false); n++;
  addBox(M.marble, -718.40, 7.30, -433.33, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -718.40, 6.41, -419.00, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -718.40, 7.30, -419.00, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -718.40, 5.60, -433.33, 0.70, 3.00, 53.33, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.80, 5.60, -433.33, 0.20, 2.60, 51.33, 0.00, false); n++; }
  addBox(M.marbleDark, -705.60, 1.00, -462.00, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.05, 1.10, -462.00, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -705.60, 3.12, -456.27, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -705.60, 4.78, -450.53, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.05, 4.88, -450.53, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -705.60, 5.96, -444.80, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -705.60, 6.66, -439.07, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.05, 6.76, -439.07, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -705.60, 6.90, -433.33, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -705.60, 6.66, -427.60, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.05, 6.76, -427.60, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -705.60, 5.96, -421.87, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -705.60, 4.78, -416.13, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.05, 4.88, -416.13, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -705.60, 3.12, -410.40, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -705.60, 1.00, -404.67, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.05, 1.10, -404.67, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marble, -705.60, 7.05, -433.33, 1.20, 0.70, 1.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -705.60, 7.50, -433.33, 0.50, 0.18, 0.50, 0.00, false)); n++; }
  addBox(M.concrete, -705.60, 2.20, -462.00, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.concrete, -705.60, 2.20, -404.67, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -705.60, 6.41, -447.67, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -705.60, 7.30, -447.67, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -705.60, 7.15, -433.33, 0.90, 0.50, 1.10, 0.00, false); n++;
  addBox(M.marble, -705.60, 7.30, -433.33, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -705.60, 6.41, -419.00, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -705.60, 7.30, -419.00, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -705.60, 5.60, -433.33, 0.70, 3.00, 53.33, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.20, 5.60, -433.33, 0.20, 2.60, 51.33, 0.00, false); n++; }
  addBox(M.marbleDark, -718.40, 1.00, -404.67, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.95, 1.10, -404.67, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -718.40, 3.12, -398.93, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -718.40, 4.78, -393.20, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.95, 4.88, -393.20, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -718.40, 5.96, -387.47, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -718.40, 6.66, -381.73, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.95, 6.76, -381.73, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -718.40, 6.90, -376.00, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -718.40, 6.66, -370.27, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.95, 6.76, -370.27, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -718.40, 5.96, -364.53, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -718.40, 4.78, -358.80, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.95, 4.88, -358.80, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -718.40, 3.12, -353.07, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -718.40, 1.00, -347.33, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.95, 1.10, -347.33, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marble, -718.40, 7.05, -376.00, 1.20, 0.70, 1.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -718.40, 7.50, -376.00, 0.50, 0.18, 0.50, 0.00, false)); n++; }
  addBox(M.concrete, -718.40, 2.20, -404.67, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.concrete, -718.40, 2.20, -347.33, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -718.40, 6.41, -390.33, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -718.40, 7.30, -390.33, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -718.40, 7.15, -376.00, 0.90, 0.50, 1.10, 0.00, false); n++;
  addBox(M.marble, -718.40, 7.30, -376.00, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -718.40, 6.41, -361.67, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -718.40, 7.30, -361.67, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -718.40, 5.60, -376.00, 0.70, 3.00, 53.33, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.80, 5.60, -376.00, 0.20, 2.60, 51.33, 0.00, false); n++; }
  addBox(M.marbleDark, -705.60, 1.00, -404.67, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.05, 1.10, -404.67, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -705.60, 3.12, -398.93, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -705.60, 4.78, -393.20, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.05, 4.88, -393.20, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -705.60, 5.96, -387.47, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -705.60, 6.66, -381.73, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.05, 6.76, -381.73, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -705.60, 6.90, -376.00, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -705.60, 6.66, -370.27, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.05, 6.76, -370.27, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -705.60, 5.96, -364.53, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -705.60, 4.78, -358.80, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.05, 4.88, -358.80, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -705.60, 3.12, -353.07, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -705.60, 1.00, -347.33, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.05, 1.10, -347.33, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marble, -705.60, 7.05, -376.00, 1.20, 0.70, 1.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -705.60, 7.50, -376.00, 0.50, 0.18, 0.50, 0.00, false)); n++; }
  addBox(M.concrete, -705.60, 2.20, -404.67, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.concrete, -705.60, 2.20, -347.33, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -705.60, 6.41, -390.33, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -705.60, 7.30, -390.33, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -705.60, 7.15, -376.00, 0.90, 0.50, 1.10, 0.00, false); n++;
  addBox(M.marble, -705.60, 7.30, -376.00, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -705.60, 6.41, -361.67, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -705.60, 7.30, -361.67, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -705.60, 5.60, -376.00, 0.70, 3.00, 53.33, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.20, 5.60, -376.00, 0.20, 2.60, 51.33, 0.00, false); n++; }
  addBox(M.marbleDark, -718.40, 1.00, -347.33, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.95, 1.10, -347.33, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -718.40, 3.12, -341.60, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -718.40, 4.78, -335.87, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.95, 4.88, -335.87, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -718.40, 5.96, -330.13, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -718.40, 6.66, -324.40, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.95, 6.76, -324.40, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -718.40, 6.90, -318.67, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -718.40, 6.66, -312.93, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.95, 6.76, -312.93, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -718.40, 5.96, -307.20, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -718.40, 4.78, -301.47, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.95, 4.88, -301.47, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -718.40, 3.12, -295.73, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -718.40, 1.00, -290.00, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.95, 1.10, -290.00, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marble, -718.40, 7.05, -318.67, 1.20, 0.70, 1.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -718.40, 7.50, -318.67, 0.50, 0.18, 0.50, 0.00, false)); n++; }
  addBox(M.concrete, -718.40, 2.20, -347.33, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.concrete, -718.40, 2.20, -290.00, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -718.40, 6.41, -333.00, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -718.40, 7.30, -333.00, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -718.40, 7.15, -318.67, 0.90, 0.50, 1.10, 0.00, false); n++;
  addBox(M.marble, -718.40, 7.30, -318.67, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -718.40, 6.41, -304.33, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -718.40, 7.30, -304.33, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -718.40, 5.60, -318.67, 0.70, 3.00, 53.33, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.80, 5.60, -318.67, 0.20, 2.60, 51.33, 0.00, false); n++; }
  addBox(M.marbleDark, -705.60, 1.00, -347.33, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.05, 1.10, -347.33, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -705.60, 3.12, -341.60, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -705.60, 4.78, -335.87, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.05, 4.88, -335.87, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -705.60, 5.96, -330.13, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -705.60, 6.66, -324.40, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.05, 6.76, -324.40, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -705.60, 6.90, -318.67, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -705.60, 6.66, -312.93, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.05, 6.76, -312.93, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -705.60, 5.96, -307.20, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -705.60, 4.78, -301.47, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.05, 4.88, -301.47, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -705.60, 3.12, -295.73, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -705.60, 1.00, -290.00, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.05, 1.10, -290.00, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marble, -705.60, 7.05, -318.67, 1.20, 0.70, 1.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -705.60, 7.50, -318.67, 0.50, 0.18, 0.50, 0.00, false)); n++; }
  addBox(M.concrete, -705.60, 2.20, -347.33, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.concrete, -705.60, 2.20, -290.00, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -705.60, 6.41, -333.00, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -705.60, 7.30, -333.00, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -705.60, 7.15, -318.67, 0.90, 0.50, 1.10, 0.00, false); n++;
  addBox(M.marble, -705.60, 7.30, -318.67, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -705.60, 6.41, -304.33, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -705.60, 7.30, -304.33, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -705.60, 5.60, -318.67, 0.70, 3.00, 53.33, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.20, 5.60, -318.67, 0.20, 2.60, 51.33, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -462.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -462.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -462.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -462.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -456.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -456.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -456.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -456.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -450.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -450.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -450.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -450.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -444.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -444.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -444.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -444.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -438.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -438.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -438.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -438.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -432.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -432.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -432.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -432.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -426.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -426.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -426.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -426.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -420.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -420.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -420.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -420.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -414.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -414.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -414.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -414.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -408.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -408.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -408.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -408.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -402.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -402.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -402.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -402.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -396.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -396.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -396.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -396.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -390.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -390.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -390.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -390.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -384.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -384.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -384.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -384.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -378.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -378.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -378.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -378.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -372.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -372.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -372.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -372.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -366.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -366.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -366.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -366.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -360.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -360.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -360.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -360.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -354.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -354.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -354.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -354.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -348.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -348.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -348.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -348.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -342.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -342.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -342.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -342.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -336.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -336.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -336.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -336.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -330.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -330.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -330.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -330.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -324.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -324.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -324.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -324.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -318.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -318.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -318.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -318.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -312.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -312.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -312.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -312.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -306.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -306.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -306.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -306.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -300.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -300.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -300.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -300.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.10, -294.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -718.50, 9.95, -294.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.10, -294.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -705.50, 9.95, -294.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -718.50, 9.75, -454.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.25, -454.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -718.50, 9.50, -454.83, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.75, -454.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -705.50, 9.25, -454.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -705.50, 9.50, -454.83, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.marble, -712.00, 9.90, -454.83, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.75, -440.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.25, -440.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.steel, -705.50, 9.75, -440.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -705.50, 9.25, -440.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.marble, -712.00, 9.90, -440.50, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.75, -426.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.25, -426.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -718.50, 9.50, -426.17, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.75, -426.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -705.50, 9.25, -426.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -705.50, 9.50, -426.17, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.marble, -712.00, 9.90, -426.17, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.75, -411.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.25, -411.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.steel, -705.50, 9.75, -411.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -705.50, 9.25, -411.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.marble, -712.00, 9.90, -411.83, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.75, -397.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.25, -397.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -718.50, 9.50, -397.50, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.75, -397.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -705.50, 9.25, -397.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -705.50, 9.50, -397.50, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.marble, -712.00, 9.90, -397.50, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.75, -383.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.25, -383.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.steel, -705.50, 9.75, -383.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -705.50, 9.25, -383.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.marble, -712.00, 9.90, -383.17, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.75, -368.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.25, -368.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -718.50, 9.50, -368.83, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.75, -368.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -705.50, 9.25, -368.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -705.50, 9.50, -368.83, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.marble, -712.00, 9.90, -368.83, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.75, -354.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.25, -354.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.steel, -705.50, 9.75, -354.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -705.50, 9.25, -354.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.marble, -712.00, 9.90, -354.50, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.75, -340.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.25, -340.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -718.50, 9.50, -340.17, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.75, -340.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -705.50, 9.25, -340.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -705.50, 9.50, -340.17, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.marble, -712.00, 9.90, -340.17, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.75, -325.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.25, -325.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.steel, -705.50, 9.75, -325.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -705.50, 9.25, -325.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.marble, -712.00, 9.90, -325.83, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.75, -311.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.25, -311.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -718.50, 9.50, -311.50, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.steel, -705.50, 9.75, -311.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -705.50, 9.25, -311.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -705.50, 9.50, -311.50, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.marble, -712.00, 9.90, -311.50, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.75, -297.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -718.50, 9.25, -297.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.steel, -705.50, 9.75, -297.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -705.50, 9.25, -297.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.marble, -712.00, 9.90, -297.17, 14.00, 0.18, 13.83, 0.00, false); n++;
  addCyl(M.steel, -706.00, 8.60, -456.00, 0.50, 1.20, false); n++;
  addCyl(M.steel, -706.00, 11.20, -456.00, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -706.00, 13.80, -456.00, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -706.80, 13.70, -456.00, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -707.60, 13.50, -456.00, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -707.60, 13.20, -456.00, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -706.00, 12.40, -456.00, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -718.00, 8.60, -441.45, 0.50, 1.20, false); n++;
  addCyl(M.steel, -718.00, 11.20, -441.45, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -718.00, 13.80, -441.45, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -717.20, 13.70, -441.45, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -716.40, 13.50, -441.45, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -716.40, 13.20, -441.45, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -718.00, 12.40, -441.45, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -706.00, 8.60, -426.91, 0.50, 1.20, false); n++;
  addCyl(M.steel, -706.00, 11.20, -426.91, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -706.00, 13.80, -426.91, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -706.80, 13.70, -426.91, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -707.60, 13.50, -426.91, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -707.60, 13.20, -426.91, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -706.00, 12.40, -426.91, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -718.00, 8.60, -412.36, 0.50, 1.20, false); n++;
  addCyl(M.steel, -718.00, 11.20, -412.36, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -718.00, 13.80, -412.36, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -717.20, 13.70, -412.36, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -716.40, 13.50, -412.36, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -716.40, 13.20, -412.36, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -718.00, 12.40, -412.36, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -706.00, 8.60, -397.82, 0.50, 1.20, false); n++;
  addCyl(M.steel, -706.00, 11.20, -397.82, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -706.00, 13.80, -397.82, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -706.80, 13.70, -397.82, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -707.60, 13.50, -397.82, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -707.60, 13.20, -397.82, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -706.00, 12.40, -397.82, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -718.00, 8.60, -383.27, 0.50, 1.20, false); n++;
  addCyl(M.steel, -718.00, 11.20, -383.27, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -718.00, 13.80, -383.27, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -717.20, 13.70, -383.27, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -716.40, 13.50, -383.27, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -716.40, 13.20, -383.27, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -718.00, 12.40, -383.27, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -706.00, 8.60, -368.73, 0.50, 1.20, false); n++;
  addCyl(M.steel, -706.00, 11.20, -368.73, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -706.00, 13.80, -368.73, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -706.80, 13.70, -368.73, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -707.60, 13.50, -368.73, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -707.60, 13.20, -368.73, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -706.00, 12.40, -368.73, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -718.00, 8.60, -354.18, 0.50, 1.20, false); n++;
  addCyl(M.steel, -718.00, 11.20, -354.18, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -718.00, 13.80, -354.18, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -717.20, 13.70, -354.18, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -716.40, 13.50, -354.18, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -716.40, 13.20, -354.18, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -718.00, 12.40, -354.18, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -706.00, 8.60, -339.64, 0.50, 1.20, false); n++;
  addCyl(M.steel, -706.00, 11.20, -339.64, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -706.00, 13.80, -339.64, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -706.80, 13.70, -339.64, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -707.60, 13.50, -339.64, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -707.60, 13.20, -339.64, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -706.00, 12.40, -339.64, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -718.00, 8.60, -325.09, 0.50, 1.20, false); n++;
  addCyl(M.steel, -718.00, 11.20, -325.09, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -718.00, 13.80, -325.09, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -717.20, 13.70, -325.09, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -716.40, 13.50, -325.09, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -716.40, 13.20, -325.09, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -718.00, 12.40, -325.09, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -706.00, 8.60, -310.55, 0.50, 1.20, false); n++;
  addCyl(M.steel, -706.00, 11.20, -310.55, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -706.00, 13.80, -310.55, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -706.80, 13.70, -310.55, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -707.60, 13.50, -310.55, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -707.60, 13.20, -310.55, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -706.00, 12.40, -310.55, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -718.00, 8.60, -296.00, 0.50, 1.20, false); n++;
  addCyl(M.steel, -718.00, 11.20, -296.00, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -718.00, 13.80, -296.00, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -717.20, 13.70, -296.00, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -716.40, 13.50, -296.00, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -716.40, 13.20, -296.00, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -718.00, 12.40, -296.00, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, -719.40, 10.50, -454.00, 0.50, 5.00, 0.50, 0.00, false); n++;
  addBox(M.marble, -719.40, 13.10, -454.00, 0.80, 0.30, 0.80, 0.00, false); n++;
  addBox(M.steel, -704.60, 10.50, -454.00, 0.50, 5.00, 0.50, 0.00, false); n++;
  addBox(M.marble, -704.60, 13.10, -454.00, 0.80, 0.30, 0.80, 0.00, false); n++;
  addBox(M.steel, -712.00, 12.60, -454.00, 15.50, 0.80, 0.40, 0.00, false); n++;
  addBox(M.marbleDark, -712.00, 11.60, -454.00, 8.00, 1.60, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -712.00, 11.60, -453.80, 8.40, 0.20, 0.12, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -714.50, 11.60, -453.78, 2.20, 0.16, 0.08, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -709.50, 11.60, -453.78, 2.20, 0.16, 0.08, 0.00, false)); n++; }
  addBox(M.marbleDark, -712.00, 10.60, -454.00, 3.00, 0.70, 0.25, 0.00, false); n++;
  addBox(M.steel, -719.40, 10.50, -298.00, 0.50, 5.00, 0.50, 0.00, false); n++;
  addBox(M.marble, -719.40, 13.10, -298.00, 0.80, 0.30, 0.80, 0.00, false); n++;
  addBox(M.steel, -704.60, 10.50, -298.00, 0.50, 5.00, 0.50, 0.00, false); n++;
  addBox(M.marble, -704.60, 13.10, -298.00, 0.80, 0.30, 0.80, 0.00, false); n++;
  addBox(M.steel, -712.00, 12.60, -298.00, 15.50, 0.80, 0.40, 0.00, false); n++;
  addBox(M.marbleDark, -712.00, 11.60, -298.00, 8.00, 1.60, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -712.00, 11.60, -297.80, 8.40, 0.20, 0.12, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -714.50, 11.60, -297.78, 2.20, 0.16, 0.08, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -709.50, 11.60, -297.78, 2.20, 0.16, 0.08, 0.00, false)); n++; }
  addBox(M.marbleDark, -712.00, 10.60, -298.00, 3.00, 0.70, 0.25, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, -715.00, 7.00, -433.33, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, -709.00, 7.00, -433.33, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addSphere(M.winCyan, -712.00, 6.80, -433.33, 0.40, 0.40, 0.40)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, -715.00, 7.00, -395.49, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, -709.00, 7.00, -395.49, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addSphere(M.winCyan, -712.00, 6.80, -395.49, 0.40, 0.40, 0.40)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, -715.00, 7.00, -357.65, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, -709.00, 7.00, -357.65, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addSphere(M.winCyan, -712.00, 6.80, -357.65, 0.40, 0.40, 0.40)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, -715.00, 7.00, -319.81, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, -709.00, 7.00, -319.81, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addSphere(M.winCyan, -712.00, 6.80, -319.81, 0.40, 0.40, 0.40)); n++; }
  stats.bridges++; stats.arch++;
  // arlington stone arch bridge x=-328 z -574.00..-402.00 deckY=8.0
  addSurfaceBox(-328.00, 8.05, -488.00, 14.00, 0.30, 172.00, 0.00); n++;
  addBox(M.concrete, -328.00, 7.65, -488.00, 14.00, 0.60, 172.00, 0.00, false); n++;
  addBox(M.marble, -334.70, 8.35, -488.00, 0.60, 0.50, 172.00, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -334.70, 8.72, -488.00, 0.80, 0.24, 172.00, 0.00, false); n++; }
  addBox(M.concrete, -334.70, 7.25, -488.00, 0.50, 0.30, 172.00, 0.00, false); n++;
  addBox(M.marbleDark, -334.70, 8.05, -488.00, 0.34, 0.20, 172.00, 0.00, false); n++;
  addBox(M.marble, -321.30, 8.35, -488.00, 0.60, 0.50, 172.00, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -321.30, 8.72, -488.00, 0.80, 0.24, 172.00, 0.00, false); n++; }
  addBox(M.concrete, -321.30, 7.25, -488.00, 0.50, 0.30, 172.00, 0.00, false); n++;
  addBox(M.marbleDark, -321.30, 8.05, -488.00, 0.34, 0.20, 172.00, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -570.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -562.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -554.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -546.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -538.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -530.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -522.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -514.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -506.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -498.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -490.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -482.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -474.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -466.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -458.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -450.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -442.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -434.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -426.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -418.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, -328.00, 8.22, -410.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.crosswalk, -332.00, 8.22, -571.00, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -332.00, 8.22, -568.80, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -332.00, 8.22, -566.60, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -332.00, 8.22, -564.40, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -332.00, 8.22, -562.20, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -332.00, 8.22, -560.00, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -332.00, 8.22, -405.00, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -332.00, 8.22, -407.20, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -332.00, 8.22, -409.40, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -332.00, 8.22, -411.60, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -332.00, 8.22, -413.80, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, -332.00, 8.22, -416.00, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.concrete, -328.00, 2.00, -572.50, 20.00, 4.00, 5.00, 0.00, false); n++;
  addBox(M.marbleDark, -328.00, 4.20, -572.50, 20.60, 0.50, 5.60, 0.00, false); n++;
  addBox(M.marble, -328.00, 4.60, -572.50, 21.00, 0.30, 6.00, 0.00, false); n++;
  if (MED) { addBox(M.concrete, -328.00, 5.00, -572.50, 19.00, 0.50, 4.20, 0.00, false); n++; }
  addBox(M.concrete, -338.40, 1.60, -572.50, 3.00, 3.20, 7.00, -0.60, false); n++;
  addBox(M.marbleDark, -338.40, 3.40, -572.50, 3.20, 0.40, 7.20, -0.60, false); n++;
  addBox(M.steel, -336.20, 9.20, -572.50, 0.40, 2.40, 0.40, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -336.20, 10.60, -572.50, 0.70, 0.50, 0.70, 0.00, false)); n++; }
  addBox(M.concrete, -317.60, 1.60, -572.50, 3.00, 3.20, 7.00, 0.60, false); n++;
  addBox(M.marbleDark, -317.60, 3.40, -572.50, 3.20, 0.40, 7.20, 0.60, false); n++;
  addBox(M.steel, -319.80, 9.20, -572.50, 0.40, 2.40, 0.40, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -319.80, 10.60, -572.50, 0.70, 0.50, 0.70, 0.00, false)); n++; }
  addBox(M.marbleDark, -328.00, 3.00, -572.50, 4.00, 1.60, 0.40, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonCyan, -328.00, 3.00, -572.50, 3.20, 0.18, 0.10, 0.00, false)); n++; }
  addAABBCollider(-328.00, 2.00, -572.50, 20.00, 4.00, 5.00); n++;
  addBox(M.concrete, -328.00, 2.00, -403.50, 20.00, 4.00, 5.00, 0.00, false); n++;
  addBox(M.marbleDark, -328.00, 4.20, -403.50, 20.60, 0.50, 5.60, 0.00, false); n++;
  addBox(M.marble, -328.00, 4.60, -403.50, 21.00, 0.30, 6.00, 0.00, false); n++;
  if (MED) { addBox(M.concrete, -328.00, 5.00, -403.50, 19.00, 0.50, 4.20, 0.00, false); n++; }
  addBox(M.concrete, -338.40, 1.60, -403.50, 3.00, 3.20, 7.00, -0.60, false); n++;
  addBox(M.marbleDark, -338.40, 3.40, -403.50, 3.20, 0.40, 7.20, -0.60, false); n++;
  addBox(M.steel, -336.20, 9.20, -403.50, 0.40, 2.40, 0.40, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -336.20, 10.60, -403.50, 0.70, 0.50, 0.70, 0.00, false)); n++; }
  addBox(M.concrete, -317.60, 1.60, -403.50, 3.00, 3.20, 7.00, 0.60, false); n++;
  addBox(M.marbleDark, -317.60, 3.40, -403.50, 3.20, 0.40, 7.20, 0.60, false); n++;
  addBox(M.steel, -319.80, 9.20, -403.50, 0.40, 2.40, 0.40, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -319.80, 10.60, -403.50, 0.70, 0.50, 0.70, 0.00, false)); n++; }
  addBox(M.marbleDark, -328.00, 3.00, -403.50, 4.00, 1.60, 0.40, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonCyan, -328.00, 3.00, -403.50, 3.20, 0.18, 0.10, 0.00, false)); n++; }
  addAABBCollider(-328.00, 2.00, -403.50, 20.00, 4.00, 5.00); n++;
  addBox(M.concrete, -328.00, 0.50, -516.67, 5.00, 5.00, 3.40, 0.00, false); n++;
  addBox(M.marbleDark, -328.00, 3.20, -516.67, 5.60, 0.50, 4.00, 0.00, false); n++;
  addBox(M.concrete, -328.00, 1.00, -519.87, 3.00, 4.00, 2.20, 0.50, false); n++;
  addBox(M.concrete, -328.00, 1.00, -513.47, 3.00, 4.00, 2.20, -0.50, false); n++;
  if (MED) { addBox(M.marble, -328.00, 3.60, -516.67, 4.60, 0.30, 3.20, 0.00, false); n++; }
  addBox(M.steel, -328.00, 5.20, -516.67, 0.50, 3.40, 0.50, 0.00, false); n++;
  addBox(M.concrete, -328.00, 0.50, -459.33, 5.00, 5.00, 3.40, 0.00, false); n++;
  addBox(M.marbleDark, -328.00, 3.20, -459.33, 5.60, 0.50, 4.00, 0.00, false); n++;
  addBox(M.concrete, -328.00, 1.00, -462.53, 3.00, 4.00, 2.20, 0.50, false); n++;
  addBox(M.concrete, -328.00, 1.00, -456.13, 3.00, 4.00, 2.20, -0.50, false); n++;
  if (MED) { addBox(M.marble, -328.00, 3.60, -459.33, 4.60, 0.30, 3.20, 0.00, false); n++; }
  addBox(M.steel, -328.00, 5.20, -459.33, 0.50, 3.40, 0.50, 0.00, false); n++;
  addBox(M.marbleDark, -334.40, 1.00, -574.00, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.95, 1.10, -574.00, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -334.40, 3.12, -568.27, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -334.40, 4.78, -562.53, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.95, 4.88, -562.53, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -334.40, 5.96, -556.80, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -334.40, 6.66, -551.07, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.95, 6.76, -551.07, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -334.40, 6.90, -545.33, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -334.40, 6.66, -539.60, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.95, 6.76, -539.60, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -334.40, 5.96, -533.87, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -334.40, 4.78, -528.13, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.95, 4.88, -528.13, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -334.40, 3.12, -522.40, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -334.40, 1.00, -516.67, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.95, 1.10, -516.67, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marble, -334.40, 7.05, -545.33, 1.20, 0.70, 1.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -334.40, 7.50, -545.33, 0.50, 0.18, 0.50, 0.00, false)); n++; }
  addBox(M.concrete, -334.40, 2.20, -574.00, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.concrete, -334.40, 2.20, -516.67, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -334.40, 6.41, -559.67, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -334.40, 7.30, -559.67, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -334.40, 7.15, -545.33, 0.90, 0.50, 1.10, 0.00, false); n++;
  addBox(M.marble, -334.40, 7.30, -545.33, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -334.40, 6.41, -531.00, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -334.40, 7.30, -531.00, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -334.40, 5.60, -545.33, 0.70, 3.00, 53.33, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.80, 5.60, -545.33, 0.20, 2.60, 51.33, 0.00, false); n++; }
  addBox(M.marbleDark, -321.60, 1.00, -574.00, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.05, 1.10, -574.00, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -321.60, 3.12, -568.27, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -321.60, 4.78, -562.53, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.05, 4.88, -562.53, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -321.60, 5.96, -556.80, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -321.60, 6.66, -551.07, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.05, 6.76, -551.07, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -321.60, 6.90, -545.33, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -321.60, 6.66, -539.60, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.05, 6.76, -539.60, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -321.60, 5.96, -533.87, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -321.60, 4.78, -528.13, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.05, 4.88, -528.13, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -321.60, 3.12, -522.40, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -321.60, 1.00, -516.67, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.05, 1.10, -516.67, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marble, -321.60, 7.05, -545.33, 1.20, 0.70, 1.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -321.60, 7.50, -545.33, 0.50, 0.18, 0.50, 0.00, false)); n++; }
  addBox(M.concrete, -321.60, 2.20, -574.00, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.concrete, -321.60, 2.20, -516.67, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -321.60, 6.41, -559.67, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -321.60, 7.30, -559.67, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -321.60, 7.15, -545.33, 0.90, 0.50, 1.10, 0.00, false); n++;
  addBox(M.marble, -321.60, 7.30, -545.33, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -321.60, 6.41, -531.00, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -321.60, 7.30, -531.00, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -321.60, 5.60, -545.33, 0.70, 3.00, 53.33, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.20, 5.60, -545.33, 0.20, 2.60, 51.33, 0.00, false); n++; }
  addBox(M.marbleDark, -334.40, 1.00, -516.67, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.95, 1.10, -516.67, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -334.40, 3.12, -510.93, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -334.40, 4.78, -505.20, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.95, 4.88, -505.20, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -334.40, 5.96, -499.47, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -334.40, 6.66, -493.73, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.95, 6.76, -493.73, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -334.40, 6.90, -488.00, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -334.40, 6.66, -482.27, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.95, 6.76, -482.27, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -334.40, 5.96, -476.53, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -334.40, 4.78, -470.80, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.95, 4.88, -470.80, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -334.40, 3.12, -465.07, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -334.40, 1.00, -459.33, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.95, 1.10, -459.33, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marble, -334.40, 7.05, -488.00, 1.20, 0.70, 1.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -334.40, 7.50, -488.00, 0.50, 0.18, 0.50, 0.00, false)); n++; }
  addBox(M.concrete, -334.40, 2.20, -516.67, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.concrete, -334.40, 2.20, -459.33, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -334.40, 6.41, -502.33, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -334.40, 7.30, -502.33, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -334.40, 7.15, -488.00, 0.90, 0.50, 1.10, 0.00, false); n++;
  addBox(M.marble, -334.40, 7.30, -488.00, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -334.40, 6.41, -473.67, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -334.40, 7.30, -473.67, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -334.40, 5.60, -488.00, 0.70, 3.00, 53.33, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.80, 5.60, -488.00, 0.20, 2.60, 51.33, 0.00, false); n++; }
  addBox(M.marbleDark, -321.60, 1.00, -516.67, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.05, 1.10, -516.67, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -321.60, 3.12, -510.93, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -321.60, 4.78, -505.20, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.05, 4.88, -505.20, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -321.60, 5.96, -499.47, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -321.60, 6.66, -493.73, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.05, 6.76, -493.73, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -321.60, 6.90, -488.00, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -321.60, 6.66, -482.27, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.05, 6.76, -482.27, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -321.60, 5.96, -476.53, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -321.60, 4.78, -470.80, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.05, 4.88, -470.80, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -321.60, 3.12, -465.07, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -321.60, 1.00, -459.33, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.05, 1.10, -459.33, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marble, -321.60, 7.05, -488.00, 1.20, 0.70, 1.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -321.60, 7.50, -488.00, 0.50, 0.18, 0.50, 0.00, false)); n++; }
  addBox(M.concrete, -321.60, 2.20, -516.67, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.concrete, -321.60, 2.20, -459.33, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -321.60, 6.41, -502.33, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -321.60, 7.30, -502.33, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -321.60, 7.15, -488.00, 0.90, 0.50, 1.10, 0.00, false); n++;
  addBox(M.marble, -321.60, 7.30, -488.00, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -321.60, 6.41, -473.67, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -321.60, 7.30, -473.67, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -321.60, 5.60, -488.00, 0.70, 3.00, 53.33, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.20, 5.60, -488.00, 0.20, 2.60, 51.33, 0.00, false); n++; }
  addBox(M.marbleDark, -334.40, 1.00, -459.33, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.95, 1.10, -459.33, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -334.40, 3.12, -453.60, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -334.40, 4.78, -447.87, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.95, 4.88, -447.87, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -334.40, 5.96, -442.13, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -334.40, 6.66, -436.40, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.95, 6.76, -436.40, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -334.40, 6.90, -430.67, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -334.40, 6.66, -424.93, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.95, 6.76, -424.93, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -334.40, 5.96, -419.20, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -334.40, 4.78, -413.47, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.95, 4.88, -413.47, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -334.40, 3.12, -407.73, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -334.40, 1.00, -402.00, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.95, 1.10, -402.00, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marble, -334.40, 7.05, -430.67, 1.20, 0.70, 1.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -334.40, 7.50, -430.67, 0.50, 0.18, 0.50, 0.00, false)); n++; }
  addBox(M.concrete, -334.40, 2.20, -459.33, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.concrete, -334.40, 2.20, -402.00, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -334.40, 6.41, -445.00, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -334.40, 7.30, -445.00, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -334.40, 7.15, -430.67, 0.90, 0.50, 1.10, 0.00, false); n++;
  addBox(M.marble, -334.40, 7.30, -430.67, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -334.40, 6.41, -416.33, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -334.40, 7.30, -416.33, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -334.40, 5.60, -430.67, 0.70, 3.00, 53.33, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.80, 5.60, -430.67, 0.20, 2.60, 51.33, 0.00, false); n++; }
  addBox(M.marbleDark, -321.60, 1.00, -459.33, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.05, 1.10, -459.33, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -321.60, 3.12, -453.60, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -321.60, 4.78, -447.87, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.05, 4.88, -447.87, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -321.60, 5.96, -442.13, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -321.60, 6.66, -436.40, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.05, 6.76, -436.40, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -321.60, 6.90, -430.67, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -321.60, 6.66, -424.93, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.05, 6.76, -424.93, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -321.60, 5.96, -419.20, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -321.60, 4.78, -413.47, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.05, 4.88, -413.47, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, -321.60, 3.12, -407.73, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, -321.60, 1.00, -402.00, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.05, 1.10, -402.00, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marble, -321.60, 7.05, -430.67, 1.20, 0.70, 1.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -321.60, 7.50, -430.67, 0.50, 0.18, 0.50, 0.00, false)); n++; }
  addBox(M.concrete, -321.60, 2.20, -459.33, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.concrete, -321.60, 2.20, -402.00, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -321.60, 6.41, -445.00, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -321.60, 7.30, -445.00, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -321.60, 7.15, -430.67, 0.90, 0.50, 1.10, 0.00, false); n++;
  addBox(M.marble, -321.60, 7.30, -430.67, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -321.60, 6.41, -416.33, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, -321.60, 7.30, -416.33, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, -321.60, 5.60, -430.67, 0.70, 3.00, 53.33, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.20, 5.60, -430.67, 0.20, 2.60, 51.33, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -574.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -574.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -574.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -574.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -568.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -568.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -568.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -568.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -562.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -562.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -562.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -562.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -556.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -556.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -556.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -556.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -550.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -550.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -550.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -550.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -544.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -544.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -544.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -544.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -538.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -538.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -538.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -538.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -532.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -532.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -532.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -532.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -526.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -526.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -526.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -526.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -520.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -520.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -520.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -520.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -514.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -514.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -514.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -514.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -508.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -508.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -508.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -508.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -502.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -502.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -502.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -502.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -496.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -496.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -496.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -496.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -490.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -490.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -490.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -490.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -484.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -484.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -484.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -484.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -478.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -478.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -478.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -478.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -472.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -472.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -472.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -472.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -466.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -466.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -466.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -466.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -460.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -460.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -460.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -460.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -454.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -454.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -454.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -454.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -448.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -448.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -448.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -448.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -442.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -442.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -442.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -442.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -436.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -436.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -436.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -436.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -430.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -430.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -430.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -430.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -424.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -424.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -424.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -424.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -418.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -418.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -418.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -418.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -412.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -412.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -412.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -412.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.10, -406.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.50, 9.95, -406.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.10, -406.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.50, 9.95, -406.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, -334.50, 9.75, -566.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.25, -566.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -334.50, 9.50, -566.83, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.75, -566.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -321.50, 9.25, -566.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -321.50, 9.50, -566.83, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.marble, -328.00, 9.90, -566.83, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.75, -552.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.25, -552.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.steel, -321.50, 9.75, -552.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -321.50, 9.25, -552.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.marble, -328.00, 9.90, -552.50, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.75, -538.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.25, -538.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -334.50, 9.50, -538.17, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.75, -538.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -321.50, 9.25, -538.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -321.50, 9.50, -538.17, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.marble, -328.00, 9.90, -538.17, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.75, -523.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.25, -523.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.steel, -321.50, 9.75, -523.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -321.50, 9.25, -523.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.marble, -328.00, 9.90, -523.83, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.75, -509.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.25, -509.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -334.50, 9.50, -509.50, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.75, -509.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -321.50, 9.25, -509.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -321.50, 9.50, -509.50, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.marble, -328.00, 9.90, -509.50, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.75, -495.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.25, -495.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.steel, -321.50, 9.75, -495.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -321.50, 9.25, -495.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.marble, -328.00, 9.90, -495.17, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.75, -480.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.25, -480.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -334.50, 9.50, -480.83, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.75, -480.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -321.50, 9.25, -480.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -321.50, 9.50, -480.83, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.marble, -328.00, 9.90, -480.83, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.75, -466.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.25, -466.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.steel, -321.50, 9.75, -466.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -321.50, 9.25, -466.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.marble, -328.00, 9.90, -466.50, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.75, -452.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.25, -452.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -334.50, 9.50, -452.17, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.75, -452.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -321.50, 9.25, -452.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -321.50, 9.50, -452.17, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.marble, -328.00, 9.90, -452.17, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.75, -437.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.25, -437.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.steel, -321.50, 9.75, -437.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -321.50, 9.25, -437.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.marble, -328.00, 9.90, -437.83, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.75, -423.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.25, -423.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -334.50, 9.50, -423.50, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.steel, -321.50, 9.75, -423.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -321.50, 9.25, -423.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -321.50, 9.50, -423.50, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.marble, -328.00, 9.90, -423.50, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.75, -409.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -334.50, 9.25, -409.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.steel, -321.50, 9.75, -409.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, -321.50, 9.25, -409.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.marble, -328.00, 9.90, -409.17, 14.00, 0.18, 13.83, 0.00, false); n++;
  addCyl(M.steel, -322.00, 8.60, -568.00, 0.50, 1.20, false); n++;
  addCyl(M.steel, -322.00, 11.20, -568.00, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -322.00, 13.80, -568.00, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -322.80, 13.70, -568.00, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -323.60, 13.50, -568.00, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -323.60, 13.20, -568.00, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -322.00, 12.40, -568.00, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -334.00, 8.60, -553.45, 0.50, 1.20, false); n++;
  addCyl(M.steel, -334.00, 11.20, -553.45, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -334.00, 13.80, -553.45, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -333.20, 13.70, -553.45, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -332.40, 13.50, -553.45, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -332.40, 13.20, -553.45, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -334.00, 12.40, -553.45, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -322.00, 8.60, -538.91, 0.50, 1.20, false); n++;
  addCyl(M.steel, -322.00, 11.20, -538.91, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -322.00, 13.80, -538.91, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -322.80, 13.70, -538.91, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -323.60, 13.50, -538.91, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -323.60, 13.20, -538.91, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -322.00, 12.40, -538.91, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -334.00, 8.60, -524.36, 0.50, 1.20, false); n++;
  addCyl(M.steel, -334.00, 11.20, -524.36, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -334.00, 13.80, -524.36, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -333.20, 13.70, -524.36, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -332.40, 13.50, -524.36, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -332.40, 13.20, -524.36, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -334.00, 12.40, -524.36, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -322.00, 8.60, -509.82, 0.50, 1.20, false); n++;
  addCyl(M.steel, -322.00, 11.20, -509.82, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -322.00, 13.80, -509.82, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -322.80, 13.70, -509.82, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -323.60, 13.50, -509.82, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -323.60, 13.20, -509.82, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -322.00, 12.40, -509.82, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -334.00, 8.60, -495.27, 0.50, 1.20, false); n++;
  addCyl(M.steel, -334.00, 11.20, -495.27, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -334.00, 13.80, -495.27, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -333.20, 13.70, -495.27, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -332.40, 13.50, -495.27, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -332.40, 13.20, -495.27, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -334.00, 12.40, -495.27, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -322.00, 8.60, -480.73, 0.50, 1.20, false); n++;
  addCyl(M.steel, -322.00, 11.20, -480.73, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -322.00, 13.80, -480.73, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -322.80, 13.70, -480.73, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -323.60, 13.50, -480.73, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -323.60, 13.20, -480.73, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -322.00, 12.40, -480.73, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -334.00, 8.60, -466.18, 0.50, 1.20, false); n++;
  addCyl(M.steel, -334.00, 11.20, -466.18, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -334.00, 13.80, -466.18, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -333.20, 13.70, -466.18, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -332.40, 13.50, -466.18, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -332.40, 13.20, -466.18, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -334.00, 12.40, -466.18, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -322.00, 8.60, -451.64, 0.50, 1.20, false); n++;
  addCyl(M.steel, -322.00, 11.20, -451.64, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -322.00, 13.80, -451.64, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -322.80, 13.70, -451.64, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -323.60, 13.50, -451.64, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -323.60, 13.20, -451.64, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -322.00, 12.40, -451.64, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -334.00, 8.60, -437.09, 0.50, 1.20, false); n++;
  addCyl(M.steel, -334.00, 11.20, -437.09, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -334.00, 13.80, -437.09, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -333.20, 13.70, -437.09, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -332.40, 13.50, -437.09, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -332.40, 13.20, -437.09, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -334.00, 12.40, -437.09, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -322.00, 8.60, -422.55, 0.50, 1.20, false); n++;
  addCyl(M.steel, -322.00, 11.20, -422.55, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -322.00, 13.80, -422.55, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -322.80, 13.70, -422.55, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -323.60, 13.50, -422.55, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -323.60, 13.20, -422.55, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -322.00, 12.40, -422.55, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -334.00, 8.60, -408.00, 0.50, 1.20, false); n++;
  addCyl(M.steel, -334.00, 11.20, -408.00, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, -334.00, 13.80, -408.00, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, -333.20, 13.70, -408.00, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, -332.40, 13.50, -408.00, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -332.40, 13.20, -408.00, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, -334.00, 12.40, -408.00, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, -335.40, 10.50, -566.00, 0.50, 5.00, 0.50, 0.00, false); n++;
  addBox(M.marble, -335.40, 13.10, -566.00, 0.80, 0.30, 0.80, 0.00, false); n++;
  addBox(M.steel, -320.60, 10.50, -566.00, 0.50, 5.00, 0.50, 0.00, false); n++;
  addBox(M.marble, -320.60, 13.10, -566.00, 0.80, 0.30, 0.80, 0.00, false); n++;
  addBox(M.steel, -328.00, 12.60, -566.00, 15.50, 0.80, 0.40, 0.00, false); n++;
  addBox(M.marbleDark, -328.00, 11.60, -566.00, 8.00, 1.60, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -328.00, 11.60, -565.80, 8.40, 0.20, 0.12, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -330.50, 11.60, -565.78, 2.20, 0.16, 0.08, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -325.50, 11.60, -565.78, 2.20, 0.16, 0.08, 0.00, false)); n++; }
  addBox(M.marbleDark, -328.00, 10.60, -566.00, 3.00, 0.70, 0.25, 0.00, false); n++;
  addBox(M.steel, -335.40, 10.50, -410.00, 0.50, 5.00, 0.50, 0.00, false); n++;
  addBox(M.marble, -335.40, 13.10, -410.00, 0.80, 0.30, 0.80, 0.00, false); n++;
  addBox(M.steel, -320.60, 10.50, -410.00, 0.50, 5.00, 0.50, 0.00, false); n++;
  addBox(M.marble, -320.60, 13.10, -410.00, 0.80, 0.30, 0.80, 0.00, false); n++;
  addBox(M.steel, -328.00, 12.60, -410.00, 15.50, 0.80, 0.40, 0.00, false); n++;
  addBox(M.marbleDark, -328.00, 11.60, -410.00, 8.00, 1.60, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -328.00, 11.60, -409.80, 8.40, 0.20, 0.12, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -330.50, 11.60, -409.78, 2.20, 0.16, 0.08, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, -325.50, 11.60, -409.78, 2.20, 0.16, 0.08, 0.00, false)); n++; }
  addBox(M.marbleDark, -328.00, 10.60, -410.00, 3.00, 0.70, 0.25, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, -331.00, 7.00, -545.33, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, -325.00, 7.00, -545.33, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addSphere(M.winCyan, -328.00, 6.80, -545.33, 0.40, 0.40, 0.40)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, -331.00, 7.00, -507.49, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, -325.00, 7.00, -507.49, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addSphere(M.winCyan, -328.00, 6.80, -507.49, 0.40, 0.40, 0.40)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, -331.00, 7.00, -469.65, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, -325.00, 7.00, -469.65, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addSphere(M.winCyan, -328.00, 6.80, -469.65, 0.40, 0.40, 0.40)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, -331.00, 7.00, -431.81, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, -325.00, 7.00, -431.81, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addSphere(M.winCyan, -328.00, 6.80, -431.81, 0.40, 0.40, 0.40)); n++; }
  stats.bridges++; stats.arch++;
  // Thompson stone arch bridge x=88 z -550.00..-378.00 deckY=8.0
  addSurfaceBox(88.00, 8.05, -464.00, 14.00, 0.30, 172.00, 0.00); n++;
  addBox(M.concrete, 88.00, 7.65, -464.00, 14.00, 0.60, 172.00, 0.00, false); n++;
  addBox(M.marble, 81.30, 8.35, -464.00, 0.60, 0.50, 172.00, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 81.30, 8.72, -464.00, 0.80, 0.24, 172.00, 0.00, false); n++; }
  addBox(M.concrete, 81.30, 7.25, -464.00, 0.50, 0.30, 172.00, 0.00, false); n++;
  addBox(M.marbleDark, 81.30, 8.05, -464.00, 0.34, 0.20, 172.00, 0.00, false); n++;
  addBox(M.marble, 94.70, 8.35, -464.00, 0.60, 0.50, 172.00, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 94.70, 8.72, -464.00, 0.80, 0.24, 172.00, 0.00, false); n++; }
  addBox(M.concrete, 94.70, 7.25, -464.00, 0.50, 0.30, 172.00, 0.00, false); n++;
  addBox(M.marbleDark, 94.70, 8.05, -464.00, 0.34, 0.20, 172.00, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -546.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -538.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -530.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -522.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -514.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -506.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -498.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -490.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -482.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -474.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -466.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -458.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -450.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -442.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -434.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -426.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -418.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -410.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -402.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -394.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.laneDash, 88.00, 8.22, -386.00, 0.35, 0.06, 3.20, 0.00, false); n++;
  addBox(M.crosswalk, 84.00, 8.22, -547.00, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, 84.00, 8.22, -544.80, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, 84.00, 8.22, -542.60, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, 84.00, 8.22, -540.40, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, 84.00, 8.22, -538.20, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, 84.00, 8.22, -536.00, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, 84.00, 8.22, -381.00, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, 84.00, 8.22, -383.20, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, 84.00, 8.22, -385.40, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, 84.00, 8.22, -387.60, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, 84.00, 8.22, -389.80, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.crosswalk, 84.00, 8.22, -392.00, 9.00, 0.06, 1.10, 0.00, false); n++;
  addBox(M.concrete, 88.00, 2.00, -548.50, 20.00, 4.00, 5.00, 0.00, false); n++;
  addBox(M.marbleDark, 88.00, 4.20, -548.50, 20.60, 0.50, 5.60, 0.00, false); n++;
  addBox(M.marble, 88.00, 4.60, -548.50, 21.00, 0.30, 6.00, 0.00, false); n++;
  if (MED) { addBox(M.concrete, 88.00, 5.00, -548.50, 19.00, 0.50, 4.20, 0.00, false); n++; }
  addBox(M.concrete, 77.60, 1.60, -548.50, 3.00, 3.20, 7.00, -0.60, false); n++;
  addBox(M.marbleDark, 77.60, 3.40, -548.50, 3.20, 0.40, 7.20, -0.60, false); n++;
  addBox(M.steel, 79.80, 9.20, -548.50, 0.40, 2.40, 0.40, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 79.80, 10.60, -548.50, 0.70, 0.50, 0.70, 0.00, false)); n++; }
  addBox(M.concrete, 98.40, 1.60, -548.50, 3.00, 3.20, 7.00, 0.60, false); n++;
  addBox(M.marbleDark, 98.40, 3.40, -548.50, 3.20, 0.40, 7.20, 0.60, false); n++;
  addBox(M.steel, 96.20, 9.20, -548.50, 0.40, 2.40, 0.40, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 96.20, 10.60, -548.50, 0.70, 0.50, 0.70, 0.00, false)); n++; }
  addBox(M.marbleDark, 88.00, 3.00, -548.50, 4.00, 1.60, 0.40, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonCyan, 88.00, 3.00, -548.50, 3.20, 0.18, 0.10, 0.00, false)); n++; }
  addAABBCollider(88.00, 2.00, -548.50, 20.00, 4.00, 5.00); n++;
  addBox(M.concrete, 88.00, 2.00, -379.50, 20.00, 4.00, 5.00, 0.00, false); n++;
  addBox(M.marbleDark, 88.00, 4.20, -379.50, 20.60, 0.50, 5.60, 0.00, false); n++;
  addBox(M.marble, 88.00, 4.60, -379.50, 21.00, 0.30, 6.00, 0.00, false); n++;
  if (MED) { addBox(M.concrete, 88.00, 5.00, -379.50, 19.00, 0.50, 4.20, 0.00, false); n++; }
  addBox(M.concrete, 77.60, 1.60, -379.50, 3.00, 3.20, 7.00, -0.60, false); n++;
  addBox(M.marbleDark, 77.60, 3.40, -379.50, 3.20, 0.40, 7.20, -0.60, false); n++;
  addBox(M.steel, 79.80, 9.20, -379.50, 0.40, 2.40, 0.40, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 79.80, 10.60, -379.50, 0.70, 0.50, 0.70, 0.00, false)); n++; }
  addBox(M.concrete, 98.40, 1.60, -379.50, 3.00, 3.20, 7.00, 0.60, false); n++;
  addBox(M.marbleDark, 98.40, 3.40, -379.50, 3.20, 0.40, 7.20, 0.60, false); n++;
  addBox(M.steel, 96.20, 9.20, -379.50, 0.40, 2.40, 0.40, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 96.20, 10.60, -379.50, 0.70, 0.50, 0.70, 0.00, false)); n++; }
  addBox(M.marbleDark, 88.00, 3.00, -379.50, 4.00, 1.60, 0.40, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonCyan, 88.00, 3.00, -379.50, 3.20, 0.18, 0.10, 0.00, false)); n++; }
  addAABBCollider(88.00, 2.00, -379.50, 20.00, 4.00, 5.00); n++;
  addBox(M.concrete, 88.00, 0.50, -492.67, 5.00, 5.00, 3.40, 0.00, false); n++;
  addBox(M.marbleDark, 88.00, 3.20, -492.67, 5.60, 0.50, 4.00, 0.00, false); n++;
  addBox(M.concrete, 88.00, 1.00, -495.87, 3.00, 4.00, 2.20, 0.50, false); n++;
  addBox(M.concrete, 88.00, 1.00, -489.47, 3.00, 4.00, 2.20, -0.50, false); n++;
  if (MED) { addBox(M.marble, 88.00, 3.60, -492.67, 4.60, 0.30, 3.20, 0.00, false); n++; }
  addBox(M.steel, 88.00, 5.20, -492.67, 0.50, 3.40, 0.50, 0.00, false); n++;
  addBox(M.concrete, 88.00, 0.50, -435.33, 5.00, 5.00, 3.40, 0.00, false); n++;
  addBox(M.marbleDark, 88.00, 3.20, -435.33, 5.60, 0.50, 4.00, 0.00, false); n++;
  addBox(M.concrete, 88.00, 1.00, -438.53, 3.00, 4.00, 2.20, 0.50, false); n++;
  addBox(M.concrete, 88.00, 1.00, -432.13, 3.00, 4.00, 2.20, -0.50, false); n++;
  if (MED) { addBox(M.marble, 88.00, 3.60, -435.33, 4.60, 0.30, 3.20, 0.00, false); n++; }
  addBox(M.steel, 88.00, 5.20, -435.33, 0.50, 3.40, 0.50, 0.00, false); n++;
  addBox(M.marbleDark, 81.60, 1.00, -550.00, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.05, 1.10, -550.00, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 81.60, 3.12, -544.27, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 81.60, 4.78, -538.53, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.05, 4.88, -538.53, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 81.60, 5.96, -532.80, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 81.60, 6.66, -527.07, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.05, 6.76, -527.07, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 81.60, 6.90, -521.33, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 81.60, 6.66, -515.60, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.05, 6.76, -515.60, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 81.60, 5.96, -509.87, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 81.60, 4.78, -504.13, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.05, 4.88, -504.13, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 81.60, 3.12, -498.40, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 81.60, 1.00, -492.67, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.05, 1.10, -492.67, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marble, 81.60, 7.05, -521.33, 1.20, 0.70, 1.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 81.60, 7.50, -521.33, 0.50, 0.18, 0.50, 0.00, false)); n++; }
  addBox(M.concrete, 81.60, 2.20, -550.00, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.concrete, 81.60, 2.20, -492.67, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 81.60, 6.41, -535.67, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, 81.60, 7.30, -535.67, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 81.60, 7.15, -521.33, 0.90, 0.50, 1.10, 0.00, false); n++;
  addBox(M.marble, 81.60, 7.30, -521.33, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 81.60, 6.41, -507.00, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, 81.60, 7.30, -507.00, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 81.60, 5.60, -521.33, 0.70, 3.00, 53.33, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.20, 5.60, -521.33, 0.20, 2.60, 51.33, 0.00, false); n++; }
  addBox(M.marbleDark, 94.40, 1.00, -550.00, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.95, 1.10, -550.00, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 94.40, 3.12, -544.27, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 94.40, 4.78, -538.53, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.95, 4.88, -538.53, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 94.40, 5.96, -532.80, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 94.40, 6.66, -527.07, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.95, 6.76, -527.07, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 94.40, 6.90, -521.33, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 94.40, 6.66, -515.60, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.95, 6.76, -515.60, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 94.40, 5.96, -509.87, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 94.40, 4.78, -504.13, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.95, 4.88, -504.13, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 94.40, 3.12, -498.40, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 94.40, 1.00, -492.67, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.95, 1.10, -492.67, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marble, 94.40, 7.05, -521.33, 1.20, 0.70, 1.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 94.40, 7.50, -521.33, 0.50, 0.18, 0.50, 0.00, false)); n++; }
  addBox(M.concrete, 94.40, 2.20, -550.00, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.concrete, 94.40, 2.20, -492.67, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 94.40, 6.41, -535.67, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, 94.40, 7.30, -535.67, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 94.40, 7.15, -521.33, 0.90, 0.50, 1.10, 0.00, false); n++;
  addBox(M.marble, 94.40, 7.30, -521.33, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 94.40, 6.41, -507.00, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, 94.40, 7.30, -507.00, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 94.40, 5.60, -521.33, 0.70, 3.00, 53.33, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.80, 5.60, -521.33, 0.20, 2.60, 51.33, 0.00, false); n++; }
  addBox(M.marbleDark, 81.60, 1.00, -492.67, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.05, 1.10, -492.67, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 81.60, 3.12, -486.93, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 81.60, 4.78, -481.20, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.05, 4.88, -481.20, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 81.60, 5.96, -475.47, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 81.60, 6.66, -469.73, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.05, 6.76, -469.73, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 81.60, 6.90, -464.00, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 81.60, 6.66, -458.27, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.05, 6.76, -458.27, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 81.60, 5.96, -452.53, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 81.60, 4.78, -446.80, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.05, 4.88, -446.80, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 81.60, 3.12, -441.07, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 81.60, 1.00, -435.33, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.05, 1.10, -435.33, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marble, 81.60, 7.05, -464.00, 1.20, 0.70, 1.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 81.60, 7.50, -464.00, 0.50, 0.18, 0.50, 0.00, false)); n++; }
  addBox(M.concrete, 81.60, 2.20, -492.67, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.concrete, 81.60, 2.20, -435.33, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 81.60, 6.41, -478.33, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, 81.60, 7.30, -478.33, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 81.60, 7.15, -464.00, 0.90, 0.50, 1.10, 0.00, false); n++;
  addBox(M.marble, 81.60, 7.30, -464.00, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 81.60, 6.41, -449.67, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, 81.60, 7.30, -449.67, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 81.60, 5.60, -464.00, 0.70, 3.00, 53.33, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.20, 5.60, -464.00, 0.20, 2.60, 51.33, 0.00, false); n++; }
  addBox(M.marbleDark, 94.40, 1.00, -492.67, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.95, 1.10, -492.67, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 94.40, 3.12, -486.93, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 94.40, 4.78, -481.20, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.95, 4.88, -481.20, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 94.40, 5.96, -475.47, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 94.40, 6.66, -469.73, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.95, 6.76, -469.73, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 94.40, 6.90, -464.00, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 94.40, 6.66, -458.27, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.95, 6.76, -458.27, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 94.40, 5.96, -452.53, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 94.40, 4.78, -446.80, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.95, 4.88, -446.80, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 94.40, 3.12, -441.07, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 94.40, 1.00, -435.33, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.95, 1.10, -435.33, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marble, 94.40, 7.05, -464.00, 1.20, 0.70, 1.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 94.40, 7.50, -464.00, 0.50, 0.18, 0.50, 0.00, false)); n++; }
  addBox(M.concrete, 94.40, 2.20, -492.67, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.concrete, 94.40, 2.20, -435.33, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 94.40, 6.41, -478.33, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, 94.40, 7.30, -478.33, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 94.40, 7.15, -464.00, 0.90, 0.50, 1.10, 0.00, false); n++;
  addBox(M.marble, 94.40, 7.30, -464.00, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 94.40, 6.41, -449.67, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, 94.40, 7.30, -449.67, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 94.40, 5.60, -464.00, 0.70, 3.00, 53.33, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.80, 5.60, -464.00, 0.20, 2.60, 51.33, 0.00, false); n++; }
  addBox(M.marbleDark, 81.60, 1.00, -435.33, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.05, 1.10, -435.33, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 81.60, 3.12, -429.60, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 81.60, 4.78, -423.87, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.05, 4.88, -423.87, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 81.60, 5.96, -418.13, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 81.60, 6.66, -412.40, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.05, 6.76, -412.40, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 81.60, 6.90, -406.67, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 81.60, 6.66, -400.93, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.05, 6.76, -400.93, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 81.60, 5.96, -395.20, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 81.60, 4.78, -389.47, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.05, 4.88, -389.47, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 81.60, 3.12, -383.73, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 81.60, 1.00, -378.00, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.05, 1.10, -378.00, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marble, 81.60, 7.05, -406.67, 1.20, 0.70, 1.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 81.60, 7.50, -406.67, 0.50, 0.18, 0.50, 0.00, false)); n++; }
  addBox(M.concrete, 81.60, 2.20, -435.33, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.concrete, 81.60, 2.20, -378.00, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 81.60, 6.41, -421.00, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, 81.60, 7.30, -421.00, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 81.60, 7.15, -406.67, 0.90, 0.50, 1.10, 0.00, false); n++;
  addBox(M.marble, 81.60, 7.30, -406.67, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 81.60, 6.41, -392.33, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, 81.60, 7.30, -392.33, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 81.60, 5.60, -406.67, 0.70, 3.00, 53.33, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.20, 5.60, -406.67, 0.20, 2.60, 51.33, 0.00, false); n++; }
  addBox(M.marbleDark, 94.40, 1.00, -435.33, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.95, 1.10, -435.33, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 94.40, 3.12, -429.60, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 94.40, 4.78, -423.87, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.95, 4.88, -423.87, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 94.40, 5.96, -418.13, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 94.40, 6.66, -412.40, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.95, 6.76, -412.40, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 94.40, 6.90, -406.67, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 94.40, 6.66, -400.93, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.95, 6.76, -400.93, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 94.40, 5.96, -395.20, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 94.40, 4.78, -389.47, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.95, 4.88, -389.47, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marbleDark, 94.40, 3.12, -383.73, 1.00, 1.10, 6.43, 0.00, false); n++;
  addBox(M.marbleDark, 94.40, 1.00, -378.00, 1.00, 1.10, 6.43, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.95, 1.10, -378.00, 0.24, 0.90, 6.13, 0.00, false); n++; }
  addBox(M.marble, 94.40, 7.05, -406.67, 1.20, 0.70, 1.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 94.40, 7.50, -406.67, 0.50, 0.18, 0.50, 0.00, false)); n++; }
  addBox(M.concrete, 94.40, 2.20, -435.33, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.concrete, 94.40, 2.20, -378.00, 1.10, 2.60, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 94.40, 6.41, -421.00, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, 94.40, 7.30, -421.00, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 94.40, 7.15, -406.67, 0.90, 0.50, 1.10, 0.00, false); n++;
  addBox(M.marble, 94.40, 7.30, -406.67, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 94.40, 6.41, -392.33, 0.90, 1.97, 1.10, 0.00, false); n++;
  addBox(M.marble, 94.40, 7.30, -392.33, 1.20, 0.25, 1.40, 0.00, false); n++;
  addBox(M.brickNeo, 94.40, 5.60, -406.67, 0.70, 3.00, 53.33, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.80, 5.60, -406.67, 0.20, 2.60, 51.33, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -550.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -550.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -550.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -550.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -544.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -544.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -544.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -544.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -538.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -538.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -538.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -538.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -532.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -532.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -532.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -532.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -526.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -526.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -526.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -526.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -520.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -520.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -520.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -520.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -514.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -514.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -514.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -514.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -508.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -508.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -508.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -508.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -502.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -502.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -502.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -502.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -496.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -496.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -496.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -496.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -490.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -490.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -490.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -490.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -484.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -484.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -484.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -484.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -478.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -478.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -478.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -478.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -472.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -472.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -472.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -472.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -466.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -466.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -466.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -466.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -460.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -460.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -460.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -460.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -454.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -454.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -454.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -454.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -448.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -448.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -448.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -448.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -442.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -442.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -442.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -442.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -436.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -436.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -436.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -436.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -430.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -430.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -430.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -430.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -424.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -424.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -424.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -424.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -418.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -418.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -418.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -418.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -412.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -412.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -412.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -412.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -406.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -406.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -406.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -406.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -400.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -400.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -400.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -400.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -394.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -394.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -394.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -394.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -388.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -388.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -388.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -388.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.10, -382.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 81.50, 9.95, -382.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.10, -382.00, 0.22, 1.60, 0.22, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.50, 9.95, -382.00, 0.34, 0.16, 0.34, 0.00, false); n++; }
  addBox(M.steel, 81.50, 9.75, -542.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.25, -542.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, 81.50, 9.50, -542.83, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.75, -542.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 94.50, 9.25, -542.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, 94.50, 9.50, -542.83, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.marble, 88.00, 9.90, -542.83, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.75, -528.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.25, -528.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.steel, 94.50, 9.75, -528.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 94.50, 9.25, -528.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.marble, 88.00, 9.90, -528.50, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.75, -514.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.25, -514.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, 81.50, 9.50, -514.17, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.75, -514.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 94.50, 9.25, -514.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, 94.50, 9.50, -514.17, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.marble, 88.00, 9.90, -514.17, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.75, -499.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.25, -499.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.steel, 94.50, 9.75, -499.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 94.50, 9.25, -499.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.marble, 88.00, 9.90, -499.83, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.75, -485.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.25, -485.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, 81.50, 9.50, -485.50, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.75, -485.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 94.50, 9.25, -485.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, 94.50, 9.50, -485.50, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.marble, 88.00, 9.90, -485.50, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.75, -471.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.25, -471.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.steel, 94.50, 9.75, -471.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 94.50, 9.25, -471.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.marble, 88.00, 9.90, -471.17, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.75, -456.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.25, -456.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, 81.50, 9.50, -456.83, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.75, -456.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 94.50, 9.25, -456.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, 94.50, 9.50, -456.83, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.marble, 88.00, 9.90, -456.83, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.75, -442.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.25, -442.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.steel, 94.50, 9.75, -442.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 94.50, 9.25, -442.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.marble, 88.00, 9.90, -442.50, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.75, -428.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.25, -428.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, 81.50, 9.50, -428.17, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.75, -428.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 94.50, 9.25, -428.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, 94.50, 9.50, -428.17, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.marble, 88.00, 9.90, -428.17, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.75, -413.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.25, -413.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.steel, 94.50, 9.75, -413.83, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 94.50, 9.25, -413.83, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.marble, 88.00, 9.90, -413.83, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.75, -399.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.25, -399.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, 81.50, 9.50, -399.50, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.steel, 94.50, 9.75, -399.50, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 94.50, 9.25, -399.50, 0.12, 0.12, 13.83, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, 94.50, 9.50, -399.50, 0.08, 0.40, 12.83, 0.00, false); n++; }
  addBox(M.marble, 88.00, 9.90, -399.50, 14.00, 0.18, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.75, -385.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 81.50, 9.25, -385.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.steel, 94.50, 9.75, -385.17, 0.16, 0.14, 13.83, 0.00, false); n++;
  addBox(M.steel, 94.50, 9.25, -385.17, 0.12, 0.12, 13.83, 0.00, false); n++;
  addBox(M.marble, 88.00, 9.90, -385.17, 14.00, 0.18, 13.83, 0.00, false); n++;
  addCyl(M.steel, 94.00, 8.60, -544.00, 0.50, 1.20, false); n++;
  addCyl(M.steel, 94.00, 11.20, -544.00, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, 94.00, 13.80, -544.00, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, 93.20, 13.70, -544.00, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, 92.40, 13.50, -544.00, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 92.40, 13.20, -544.00, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, 94.00, 12.40, -544.00, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, 82.00, 8.60, -529.45, 0.50, 1.20, false); n++;
  addCyl(M.steel, 82.00, 11.20, -529.45, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, 82.00, 13.80, -529.45, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, 82.80, 13.70, -529.45, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, 83.60, 13.50, -529.45, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 83.60, 13.20, -529.45, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, 82.00, 12.40, -529.45, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, 94.00, 8.60, -514.91, 0.50, 1.20, false); n++;
  addCyl(M.steel, 94.00, 11.20, -514.91, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, 94.00, 13.80, -514.91, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, 93.20, 13.70, -514.91, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, 92.40, 13.50, -514.91, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 92.40, 13.20, -514.91, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, 94.00, 12.40, -514.91, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, 82.00, 8.60, -500.36, 0.50, 1.20, false); n++;
  addCyl(M.steel, 82.00, 11.20, -500.36, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, 82.00, 13.80, -500.36, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, 82.80, 13.70, -500.36, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, 83.60, 13.50, -500.36, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 83.60, 13.20, -500.36, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, 82.00, 12.40, -500.36, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, 94.00, 8.60, -485.82, 0.50, 1.20, false); n++;
  addCyl(M.steel, 94.00, 11.20, -485.82, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, 94.00, 13.80, -485.82, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, 93.20, 13.70, -485.82, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, 92.40, 13.50, -485.82, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 92.40, 13.20, -485.82, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, 94.00, 12.40, -485.82, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, 82.00, 8.60, -471.27, 0.50, 1.20, false); n++;
  addCyl(M.steel, 82.00, 11.20, -471.27, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, 82.00, 13.80, -471.27, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, 82.80, 13.70, -471.27, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, 83.60, 13.50, -471.27, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 83.60, 13.20, -471.27, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, 82.00, 12.40, -471.27, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, 94.00, 8.60, -456.73, 0.50, 1.20, false); n++;
  addCyl(M.steel, 94.00, 11.20, -456.73, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, 94.00, 13.80, -456.73, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, 93.20, 13.70, -456.73, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, 92.40, 13.50, -456.73, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 92.40, 13.20, -456.73, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, 94.00, 12.40, -456.73, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, 82.00, 8.60, -442.18, 0.50, 1.20, false); n++;
  addCyl(M.steel, 82.00, 11.20, -442.18, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, 82.00, 13.80, -442.18, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, 82.80, 13.70, -442.18, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, 83.60, 13.50, -442.18, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 83.60, 13.20, -442.18, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, 82.00, 12.40, -442.18, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, 94.00, 8.60, -427.64, 0.50, 1.20, false); n++;
  addCyl(M.steel, 94.00, 11.20, -427.64, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, 94.00, 13.80, -427.64, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, 93.20, 13.70, -427.64, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, 92.40, 13.50, -427.64, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 92.40, 13.20, -427.64, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, 94.00, 12.40, -427.64, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, 82.00, 8.60, -413.09, 0.50, 1.20, false); n++;
  addCyl(M.steel, 82.00, 11.20, -413.09, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, 82.00, 13.80, -413.09, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, 82.80, 13.70, -413.09, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, 83.60, 13.50, -413.09, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 83.60, 13.20, -413.09, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, 82.00, 12.40, -413.09, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, 94.00, 8.60, -398.55, 0.50, 1.20, false); n++;
  addCyl(M.steel, 94.00, 11.20, -398.55, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, 94.00, 13.80, -398.55, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, 93.20, 13.70, -398.55, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, 92.40, 13.50, -398.55, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 92.40, 13.20, -398.55, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, 94.00, 12.40, -398.55, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addCyl(M.steel, 82.00, 8.60, -384.00, 0.50, 1.20, false); n++;
  addCyl(M.steel, 82.00, 11.20, -384.00, 0.28, 5.00, false); n++;
  addBox(M.marbleDark, 82.00, 13.80, -384.00, 0.40, 0.30, 0.40, 0.00, false); n++;
  addBox(M.steel, 82.80, 13.70, -384.00, 1.80, 0.18, 0.18, 0.00, false); n++;
  addBox(M.marbleDark, 83.60, 13.50, -384.00, 0.70, 0.35, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 83.60, 13.20, -384.00, 0.45, 0.35, 0.45)); n++; }
  if (MED) { addBox(M.neonCyan, 82.00, 12.40, -384.00, 0.34, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, 80.60, 10.50, -542.00, 0.50, 5.00, 0.50, 0.00, false); n++;
  addBox(M.marble, 80.60, 13.10, -542.00, 0.80, 0.30, 0.80, 0.00, false); n++;
  addBox(M.steel, 95.40, 10.50, -542.00, 0.50, 5.00, 0.50, 0.00, false); n++;
  addBox(M.marble, 95.40, 13.10, -542.00, 0.80, 0.30, 0.80, 0.00, false); n++;
  addBox(M.steel, 88.00, 12.60, -542.00, 15.50, 0.80, 0.40, 0.00, false); n++;
  addBox(M.marbleDark, 88.00, 11.60, -542.00, 8.00, 1.60, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 88.00, 11.60, -541.80, 8.40, 0.20, 0.12, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, 85.50, 11.60, -541.78, 2.20, 0.16, 0.08, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, 90.50, 11.60, -541.78, 2.20, 0.16, 0.08, 0.00, false)); n++; }
  addBox(M.marbleDark, 88.00, 10.60, -542.00, 3.00, 0.70, 0.25, 0.00, false); n++;
  addBox(M.steel, 80.60, 10.50, -386.00, 0.50, 5.00, 0.50, 0.00, false); n++;
  addBox(M.marble, 80.60, 13.10, -386.00, 0.80, 0.30, 0.80, 0.00, false); n++;
  addBox(M.steel, 95.40, 10.50, -386.00, 0.50, 5.00, 0.50, 0.00, false); n++;
  addBox(M.marble, 95.40, 13.10, -386.00, 0.80, 0.30, 0.80, 0.00, false); n++;
  addBox(M.steel, 88.00, 12.60, -386.00, 15.50, 0.80, 0.40, 0.00, false); n++;
  addBox(M.marbleDark, 88.00, 11.60, -386.00, 8.00, 1.60, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 88.00, 11.60, -385.80, 8.40, 0.20, 0.12, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, 85.50, 11.60, -385.78, 2.20, 0.16, 0.08, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonPink, 90.50, 11.60, -385.78, 2.20, 0.16, 0.08, 0.00, false)); n++; }
  addBox(M.marbleDark, 88.00, 10.60, -386.00, 3.00, 0.70, 0.25, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, 85.00, 7.00, -521.33, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, 91.00, 7.00, -521.33, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addSphere(M.winCyan, 88.00, 6.80, -521.33, 0.40, 0.40, 0.40)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, 85.00, 7.00, -483.49, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, 91.00, 7.00, -483.49, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addSphere(M.winCyan, 88.00, 6.80, -483.49, 0.40, 0.40, 0.40)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, 85.00, 7.00, -445.65, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, 91.00, 7.00, -445.65, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addSphere(M.winCyan, 88.00, 6.80, -445.65, 0.40, 0.40, 0.40)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, 85.00, 7.00, -407.81, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGreen, 91.00, 7.00, -407.81, 0.50, 0.30, 0.50, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addSphere(M.winCyan, 88.00, 6.80, -407.81, 0.40, 0.40, 0.40)); n++; }
  stats.bridges++; stats.arch++;
  // roosevelt suspension bridge x=-472 z -552.00..-360.00 towers -486.80/-425.20
  addSurfaceBox(-472.00, 9.05, -456.00, 12.00, 0.30, 192.00, 0.00); n++;
  addBox(M.asphalt, -472.00, 8.70, -456.00, 12.00, 0.50, 192.00, 0.00, false); n++;
  addBox(M.sidewalk, -479.10, 8.85, -456.00, 2.00, 0.40, 192.00, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -479.10, 9.15, -456.00, 2.20, 0.20, 192.00, 0.00, false); n++; }
  addBox(M.sidewalk, -464.90, 8.85, -456.00, 2.00, 0.40, 192.00, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -464.90, 9.15, -456.00, 2.20, 0.20, 192.00, 0.00, false); n++; }
  addBox(M.laneDash, -474.20, 9.05, -548.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -548.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -540.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -540.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -532.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -532.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -524.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -524.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -516.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -516.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -508.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -508.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -500.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -500.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -492.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -492.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -484.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -484.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -476.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -476.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -468.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -468.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -460.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -460.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -452.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -452.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -444.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -444.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -436.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -436.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -428.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -428.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -420.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -420.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -412.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -412.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -404.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -404.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -396.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -396.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -388.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -388.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -380.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -380.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -372.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -372.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -474.20, 9.05, -364.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, -469.80, 9.05, -364.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.concrete, -479.00, 1.00, -486.80, 3.40, 6.00, 3.40, 0.00, false); n++;
  addBox(M.marbleDark, -479.00, 4.20, -486.80, 3.80, 0.50, 3.80, 0.00, false); n++;
  addBox(M.steel, -479.00, 6.50, -486.80, 2.60, 8.00, 2.60, 0.00, false); n++;
  addBox(M.marble, -479.00, 10.50, -486.80, 3.00, 0.40, 3.00, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -479.00, 8.50, -485.45, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, -479.00, 14.50, -486.80, 2.35, 8.00, 2.35, 0.00, false); n++;
  addBox(M.marble, -479.00, 18.50, -486.80, 2.75, 0.40, 2.75, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -479.00, 16.50, -485.57, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, -479.00, 22.50, -486.80, 2.10, 8.00, 2.10, 0.00, false); n++;
  addBox(M.marble, -479.00, 26.50, -486.80, 2.50, 0.40, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -479.00, 24.50, -485.69, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, -479.00, 30.50, -486.80, 1.85, 8.00, 1.85, 0.00, false); n++;
  addBox(M.marble, -479.00, 34.50, -486.80, 2.25, 0.40, 2.25, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -479.00, 32.50, -485.81, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, -479.00, 40.50, -486.80, 2.20, 1.00, 2.20, 0.00, false); n++;
  addBox(M.marbleDark, -479.00, 41.20, -486.80, 2.60, 0.40, 2.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.neonPink, -479.00, 41.80, -486.80, 0.50, 0.50, 0.50)); n++; }
  if (MED) { addBox(M.marble, -479.00, 8.00, -486.80, 3.40, 0.30, 3.40, 0.00, false); n++; }
  addBox(M.concrete, -465.00, 1.00, -486.80, 3.40, 6.00, 3.40, 0.00, false); n++;
  addBox(M.marbleDark, -465.00, 4.20, -486.80, 3.80, 0.50, 3.80, 0.00, false); n++;
  addBox(M.steel, -465.00, 6.50, -486.80, 2.60, 8.00, 2.60, 0.00, false); n++;
  addBox(M.marble, -465.00, 10.50, -486.80, 3.00, 0.40, 3.00, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -465.00, 8.50, -485.45, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, -465.00, 14.50, -486.80, 2.35, 8.00, 2.35, 0.00, false); n++;
  addBox(M.marble, -465.00, 18.50, -486.80, 2.75, 0.40, 2.75, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -465.00, 16.50, -485.57, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, -465.00, 22.50, -486.80, 2.10, 8.00, 2.10, 0.00, false); n++;
  addBox(M.marble, -465.00, 26.50, -486.80, 2.50, 0.40, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -465.00, 24.50, -485.69, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, -465.00, 30.50, -486.80, 1.85, 8.00, 1.85, 0.00, false); n++;
  addBox(M.marble, -465.00, 34.50, -486.80, 2.25, 0.40, 2.25, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -465.00, 32.50, -485.81, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, -465.00, 40.50, -486.80, 2.20, 1.00, 2.20, 0.00, false); n++;
  addBox(M.marbleDark, -465.00, 41.20, -486.80, 2.60, 0.40, 2.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.neonPink, -465.00, 41.80, -486.80, 0.50, 0.50, 0.50)); n++; }
  if (MED) { addBox(M.marble, -465.00, 8.00, -486.80, 3.40, 0.30, 3.40, 0.00, false); n++; }
  addBox(M.steel, -472.00, 13.00, -486.80, 16.50, 1.60, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -472.00, 14.00, -486.80, 16.90, 0.40, 2.00, 0.00, false); n++;
  if (MED) { addBox(M.marble, -472.00, 12.00, -486.80, 16.90, 0.30, 2.00, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -472.00, 14.35, -485.80, 4.00, 0.16, 0.10, 0.00, false)); n++; }
  addBox(M.steel, -472.00, 25.00, -486.80, 16.50, 1.60, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -472.00, 26.00, -486.80, 16.90, 0.40, 2.00, 0.00, false); n++;
  if (MED) { addBox(M.marble, -472.00, 24.00, -486.80, 16.90, 0.30, 2.00, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -472.00, 26.35, -485.80, 4.00, 0.16, 0.10, 0.00, false)); n++; }
  addBox(M.steel, -472.00, 36.00, -486.80, 16.50, 1.60, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -472.00, 37.00, -486.80, 16.90, 0.40, 2.00, 0.00, false); n++;
  if (MED) { addBox(M.marble, -472.00, 35.00, -486.80, 16.90, 0.30, 2.00, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -472.00, 37.35, -485.80, 4.00, 0.16, 0.10, 0.00, false)); n++; }
  addBox(M.marbleDark, -472.00, 30.00, -486.80, 6.00, 1.20, 0.40, 0.00, false); n++;
  if (MED) { addBox(M.neonPink, -472.00, 30.00, -486.55, 5.20, 0.20, 0.10, 0.00, false); n++; }
  addBox(M.concrete, -472.00, 0.00, -491.30, 16.00, 2.00, 3.00, 0.00, false); n++;
  addBox(M.concrete, -472.00, 0.00, -482.30, 16.00, 2.00, 3.00, 0.00, false); n++;
  addBox(M.concrete, -479.00, 1.00, -425.20, 3.40, 6.00, 3.40, 0.00, false); n++;
  addBox(M.marbleDark, -479.00, 4.20, -425.20, 3.80, 0.50, 3.80, 0.00, false); n++;
  addBox(M.steel, -479.00, 6.50, -425.20, 2.60, 8.00, 2.60, 0.00, false); n++;
  addBox(M.marble, -479.00, 10.50, -425.20, 3.00, 0.40, 3.00, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -479.00, 8.50, -423.85, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, -479.00, 14.50, -425.20, 2.35, 8.00, 2.35, 0.00, false); n++;
  addBox(M.marble, -479.00, 18.50, -425.20, 2.75, 0.40, 2.75, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -479.00, 16.50, -423.97, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, -479.00, 22.50, -425.20, 2.10, 8.00, 2.10, 0.00, false); n++;
  addBox(M.marble, -479.00, 26.50, -425.20, 2.50, 0.40, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -479.00, 24.50, -424.09, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, -479.00, 30.50, -425.20, 1.85, 8.00, 1.85, 0.00, false); n++;
  addBox(M.marble, -479.00, 34.50, -425.20, 2.25, 0.40, 2.25, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -479.00, 32.50, -424.21, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, -479.00, 40.50, -425.20, 2.20, 1.00, 2.20, 0.00, false); n++;
  addBox(M.marbleDark, -479.00, 41.20, -425.20, 2.60, 0.40, 2.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.neonPink, -479.00, 41.80, -425.20, 0.50, 0.50, 0.50)); n++; }
  if (MED) { addBox(M.marble, -479.00, 8.00, -425.20, 3.40, 0.30, 3.40, 0.00, false); n++; }
  addBox(M.concrete, -465.00, 1.00, -425.20, 3.40, 6.00, 3.40, 0.00, false); n++;
  addBox(M.marbleDark, -465.00, 4.20, -425.20, 3.80, 0.50, 3.80, 0.00, false); n++;
  addBox(M.steel, -465.00, 6.50, -425.20, 2.60, 8.00, 2.60, 0.00, false); n++;
  addBox(M.marble, -465.00, 10.50, -425.20, 3.00, 0.40, 3.00, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -465.00, 8.50, -423.85, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, -465.00, 14.50, -425.20, 2.35, 8.00, 2.35, 0.00, false); n++;
  addBox(M.marble, -465.00, 18.50, -425.20, 2.75, 0.40, 2.75, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -465.00, 16.50, -423.97, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, -465.00, 22.50, -425.20, 2.10, 8.00, 2.10, 0.00, false); n++;
  addBox(M.marble, -465.00, 26.50, -425.20, 2.50, 0.40, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -465.00, 24.50, -424.09, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, -465.00, 30.50, -425.20, 1.85, 8.00, 1.85, 0.00, false); n++;
  addBox(M.marble, -465.00, 34.50, -425.20, 2.25, 0.40, 2.25, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -465.00, 32.50, -424.21, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, -465.00, 40.50, -425.20, 2.20, 1.00, 2.20, 0.00, false); n++;
  addBox(M.marbleDark, -465.00, 41.20, -425.20, 2.60, 0.40, 2.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.neonPink, -465.00, 41.80, -425.20, 0.50, 0.50, 0.50)); n++; }
  if (MED) { addBox(M.marble, -465.00, 8.00, -425.20, 3.40, 0.30, 3.40, 0.00, false); n++; }
  addBox(M.steel, -472.00, 13.00, -425.20, 16.50, 1.60, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -472.00, 14.00, -425.20, 16.90, 0.40, 2.00, 0.00, false); n++;
  if (MED) { addBox(M.marble, -472.00, 12.00, -425.20, 16.90, 0.30, 2.00, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -472.00, 14.35, -424.20, 4.00, 0.16, 0.10, 0.00, false)); n++; }
  addBox(M.steel, -472.00, 25.00, -425.20, 16.50, 1.60, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -472.00, 26.00, -425.20, 16.90, 0.40, 2.00, 0.00, false); n++;
  if (MED) { addBox(M.marble, -472.00, 24.00, -425.20, 16.90, 0.30, 2.00, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -472.00, 26.35, -424.20, 4.00, 0.16, 0.10, 0.00, false)); n++; }
  addBox(M.steel, -472.00, 36.00, -425.20, 16.50, 1.60, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -472.00, 37.00, -425.20, 16.90, 0.40, 2.00, 0.00, false); n++;
  if (MED) { addBox(M.marble, -472.00, 35.00, -425.20, 16.90, 0.30, 2.00, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -472.00, 37.35, -424.20, 4.00, 0.16, 0.10, 0.00, false)); n++; }
  addBox(M.marbleDark, -472.00, 30.00, -425.20, 6.00, 1.20, 0.40, 0.00, false); n++;
  if (MED) { addBox(M.neonPink, -472.00, 30.00, -424.95, 5.20, 0.20, 0.10, 0.00, false); n++; }
  addBox(M.concrete, -472.00, 0.00, -429.70, 16.00, 2.00, 3.00, 0.00, false); n++;
  addBox(M.concrete, -472.00, 0.00, -420.70, 16.00, 2.00, 3.00, 0.00, false); n++;
  addBox(M.steel, -479.50, 35.85, -484.88, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -479.50, 30.16, -481.03, 0.55, 0.55, 4.75, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.marbleDark, -479.50, 30.66, -481.03, 0.75, 0.30, 0.90, 0.00, false)); n++; }
  addBox(M.steel, -479.50, 25.29, -477.18, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -479.50, 21.23, -473.32, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -479.50, 17.98, -469.48, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -479.50, 15.54, -465.62, 0.55, 0.55, 4.75, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.marbleDark, -479.50, 16.04, -465.62, 0.75, 0.30, 0.90, 0.00, false)); n++; }
  addBox(M.steel, -479.50, 13.91, -461.77, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -479.50, 13.10, -457.93, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -479.50, 13.10, -454.07, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -479.50, 13.91, -450.23, 0.55, 0.55, 4.75, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.marbleDark, -479.50, 14.41, -450.23, 0.75, 0.30, 0.90, 0.00, false)); n++; }
  addBox(M.steel, -479.50, 15.54, -446.38, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -479.50, 17.98, -442.52, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -479.50, 21.23, -438.68, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -479.50, 25.29, -434.82, 0.55, 0.55, 4.75, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.marbleDark, -479.50, 25.79, -434.82, 0.75, 0.30, 0.90, 0.00, false)); n++; }
  addBox(M.steel, -479.50, 30.16, -430.98, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -479.50, 35.85, -427.12, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -479.50, 12.42, -541.07, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -479.50, 17.25, -531.20, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -479.50, 22.08, -521.33, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -479.50, 26.92, -511.47, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -479.50, 31.75, -501.60, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -479.50, 36.58, -491.73, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -479.50, 36.58, -420.27, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -479.50, 31.75, -410.40, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -479.50, 26.92, -400.53, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -479.50, 22.08, -390.67, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -479.50, 17.25, -380.80, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -479.50, 12.42, -370.93, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -479.50, 24.20, -486.80, 0.18, 29.60, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -479.50, 38.70, -486.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -479.50, 21.04, -482.80, 0.18, 23.29, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, -479.50, 32.39, -482.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, -479.50, 18.32, -478.80, 0.18, 17.85, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -479.50, 26.95, -478.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -479.50, 16.04, -474.80, 0.18, 13.29, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, -479.50, 22.39, -474.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, -479.50, 14.20, -470.80, 0.18, 9.60, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -479.50, 18.70, -470.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -479.50, 12.80, -466.80, 0.18, 6.80, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, -479.50, 15.90, -466.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, -479.50, 11.83, -462.80, 0.18, 4.87, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -479.50, 13.97, -462.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -479.50, 11.31, -458.80, 0.18, 3.81, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, -479.50, 12.91, -458.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, -479.50, 11.22, -454.80, 0.18, 3.64, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -479.50, 12.74, -454.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -479.50, 11.57, -450.80, 0.18, 4.34, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, -479.50, 13.44, -450.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, -479.50, 12.36, -446.80, 0.18, 5.92, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -479.50, 15.02, -446.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -479.50, 13.59, -442.80, 0.18, 8.38, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, -479.50, 17.48, -442.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, -479.50, 15.25, -438.80, 0.18, 11.71, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -479.50, 20.81, -438.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -479.50, 17.36, -434.80, 0.18, 15.92, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, -479.50, 25.02, -434.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, -479.50, 19.90, -430.80, 0.18, 21.00, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -479.50, 30.10, -430.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -479.50, 22.88, -426.80, 0.18, 26.97, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, -479.50, 36.07, -426.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, -464.50, 35.85, -484.88, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -464.50, 30.16, -481.03, 0.55, 0.55, 4.75, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.marbleDark, -464.50, 30.66, -481.03, 0.75, 0.30, 0.90, 0.00, false)); n++; }
  addBox(M.steel, -464.50, 25.29, -477.18, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -464.50, 21.23, -473.32, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -464.50, 17.98, -469.48, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -464.50, 15.54, -465.62, 0.55, 0.55, 4.75, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.marbleDark, -464.50, 16.04, -465.62, 0.75, 0.30, 0.90, 0.00, false)); n++; }
  addBox(M.steel, -464.50, 13.91, -461.77, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -464.50, 13.10, -457.93, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -464.50, 13.10, -454.07, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -464.50, 13.91, -450.23, 0.55, 0.55, 4.75, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.marbleDark, -464.50, 14.41, -450.23, 0.75, 0.30, 0.90, 0.00, false)); n++; }
  addBox(M.steel, -464.50, 15.54, -446.38, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -464.50, 17.98, -442.52, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -464.50, 21.23, -438.68, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -464.50, 25.29, -434.82, 0.55, 0.55, 4.75, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.marbleDark, -464.50, 25.79, -434.82, 0.75, 0.30, 0.90, 0.00, false)); n++; }
  addBox(M.steel, -464.50, 30.16, -430.98, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -464.50, 35.85, -427.12, 0.55, 0.55, 4.75, 0.00, false); n++;
  addBox(M.steel, -464.50, 12.42, -541.07, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -464.50, 17.25, -531.20, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -464.50, 22.08, -521.33, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -464.50, 26.92, -511.47, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -464.50, 31.75, -501.60, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -464.50, 36.58, -491.73, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -464.50, 36.58, -420.27, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -464.50, 31.75, -410.40, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -464.50, 26.92, -400.53, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -464.50, 22.08, -390.67, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -464.50, 17.25, -380.80, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -464.50, 12.42, -370.93, 0.50, 0.50, 10.77, 0.00, false); n++;
  addBox(M.steel, -464.50, 24.20, -486.80, 0.18, 29.60, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -464.50, 38.70, -486.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -464.50, 21.04, -482.80, 0.18, 23.29, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, -464.50, 32.39, -482.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, -464.50, 18.32, -478.80, 0.18, 17.85, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -464.50, 26.95, -478.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -464.50, 16.04, -474.80, 0.18, 13.29, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, -464.50, 22.39, -474.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, -464.50, 14.20, -470.80, 0.18, 9.60, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -464.50, 18.70, -470.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -464.50, 12.80, -466.80, 0.18, 6.80, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, -464.50, 15.90, -466.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, -464.50, 11.83, -462.80, 0.18, 4.87, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -464.50, 13.97, -462.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -464.50, 11.31, -458.80, 0.18, 3.81, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, -464.50, 12.91, -458.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, -464.50, 11.22, -454.80, 0.18, 3.64, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -464.50, 12.74, -454.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -464.50, 11.57, -450.80, 0.18, 4.34, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, -464.50, 13.44, -450.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, -464.50, 12.36, -446.80, 0.18, 5.92, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -464.50, 15.02, -446.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -464.50, 13.59, -442.80, 0.18, 8.38, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, -464.50, 17.48, -442.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, -464.50, 15.25, -438.80, 0.18, 11.71, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -464.50, 20.81, -438.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -464.50, 17.36, -434.80, 0.18, 15.92, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, -464.50, 25.02, -434.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, -464.50, 19.90, -430.80, 0.18, 21.00, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -464.50, 30.10, -430.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -464.50, 22.88, -426.80, 0.18, 26.97, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, -464.50, 36.07, -426.80, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, -478.40, 11.20, -540.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  addBox(M.steel, -478.40, 9.90, -540.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, -478.40, 10.55, -540.00, 0.15, 1.00, 23.60, 0.00, false); n++; }
  addBox(M.steel, -478.40, 11.20, -516.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  addBox(M.steel, -478.40, 9.90, -516.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, -478.40, 10.55, -516.00, 0.15, 1.00, 23.60, 0.00, false); n++; }
  addBox(M.steel, -478.40, 11.20, -492.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  addBox(M.steel, -478.40, 9.90, -492.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, -478.40, 10.55, -492.00, 0.15, 1.00, 23.60, 0.00, false); n++; }
  addBox(M.steel, -478.40, 11.20, -468.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  addBox(M.steel, -478.40, 9.90, -468.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, -478.40, 10.55, -468.00, 0.15, 1.00, 23.60, 0.00, false); n++; }
  addBox(M.steel, -478.40, 11.20, -444.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  addBox(M.steel, -478.40, 9.90, -444.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, -478.40, 10.55, -444.00, 0.15, 1.00, 23.60, 0.00, false); n++; }
  addBox(M.steel, -478.40, 11.20, -420.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  addBox(M.steel, -478.40, 9.90, -420.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, -478.40, 10.55, -420.00, 0.15, 1.00, 23.60, 0.00, false); n++; }
  addBox(M.steel, -478.40, 11.20, -396.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  addBox(M.steel, -478.40, 9.90, -396.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, -478.40, 10.55, -396.00, 0.15, 1.00, 23.60, 0.00, false); n++; }
  addBox(M.steel, -478.40, 11.20, -372.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  addBox(M.steel, -478.40, 9.90, -372.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, -478.40, 10.55, -372.00, 0.15, 1.00, 23.60, 0.00, false); n++; }
  addBox(M.steel, -478.40, 12.40, -549.00, 0.50, 0.50, 9.44, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -478.40, 13.40, -532.09, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, -478.40, 12.40, -515.18, 0.50, 0.50, 9.44, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -478.40, 13.40, -498.27, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, -478.40, 12.40, -481.36, 0.50, 0.50, 9.44, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -478.40, 13.40, -464.45, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, -478.40, 12.40, -447.55, 0.50, 0.50, 9.44, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -478.40, 13.40, -430.64, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, -478.40, 12.40, -413.73, 0.50, 0.50, 9.44, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -478.40, 13.40, -396.82, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, -478.40, 12.40, -379.91, 0.50, 0.50, 9.44, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -478.40, 13.40, -363.00, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, -465.60, 11.20, -540.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  addBox(M.steel, -465.60, 9.90, -540.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, -465.60, 10.55, -540.00, 0.15, 1.00, 23.60, 0.00, false); n++; }
  addBox(M.steel, -465.60, 11.20, -516.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  addBox(M.steel, -465.60, 9.90, -516.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, -465.60, 10.55, -516.00, 0.15, 1.00, 23.60, 0.00, false); n++; }
  addBox(M.steel, -465.60, 11.20, -492.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  addBox(M.steel, -465.60, 9.90, -492.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, -465.60, 10.55, -492.00, 0.15, 1.00, 23.60, 0.00, false); n++; }
  addBox(M.steel, -465.60, 11.20, -468.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  addBox(M.steel, -465.60, 9.90, -468.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, -465.60, 10.55, -468.00, 0.15, 1.00, 23.60, 0.00, false); n++; }
  addBox(M.steel, -465.60, 11.20, -444.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  addBox(M.steel, -465.60, 9.90, -444.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, -465.60, 10.55, -444.00, 0.15, 1.00, 23.60, 0.00, false); n++; }
  addBox(M.steel, -465.60, 11.20, -420.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  addBox(M.steel, -465.60, 9.90, -420.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, -465.60, 10.55, -420.00, 0.15, 1.00, 23.60, 0.00, false); n++; }
  addBox(M.steel, -465.60, 11.20, -396.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  addBox(M.steel, -465.60, 9.90, -396.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, -465.60, 10.55, -396.00, 0.15, 1.00, 23.60, 0.00, false); n++; }
  addBox(M.steel, -465.60, 11.20, -372.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  addBox(M.steel, -465.60, 9.90, -372.00, 0.30, 0.30, 23.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, -465.60, 10.55, -372.00, 0.15, 1.00, 23.60, 0.00, false); n++; }
  addBox(M.steel, -465.60, 12.40, -549.00, 0.50, 0.50, 9.44, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -465.60, 13.40, -532.09, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, -465.60, 12.40, -515.18, 0.50, 0.50, 9.44, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -465.60, 13.40, -498.27, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, -465.60, 12.40, -481.36, 0.50, 0.50, 9.44, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -465.60, 13.40, -464.45, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, -465.60, 12.40, -447.55, 0.50, 0.50, 9.44, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -465.60, 13.40, -430.64, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, -465.60, 12.40, -413.73, 0.50, 0.50, 9.44, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -465.60, 13.40, -396.82, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, -465.60, 12.40, -379.91, 0.50, 0.50, 9.44, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -465.60, 13.40, -363.00, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, -478.20, 10.00, -552.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -552.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -546.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -546.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -540.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -540.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -534.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -534.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -528.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -528.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -522.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -522.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -516.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -516.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -510.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -510.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -504.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -504.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -498.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -498.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -492.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -492.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -486.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -486.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -480.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -480.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -474.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -474.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -468.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -468.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -462.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -462.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -456.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -456.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -450.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -450.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -444.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -444.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -438.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -438.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -432.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -432.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -426.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -426.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -420.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -420.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -414.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -414.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -408.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -408.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -402.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -402.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -396.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -396.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -390.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -390.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -384.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -384.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -378.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -378.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -372.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -372.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -366.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -366.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -478.20, 10.00, -360.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, -465.80, 10.00, -360.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addCyl(M.steel, -466.80, 9.50, -544.00, 0.45, 1.00, false); n++;
  addCyl(M.steel, -466.80, 12.00, -544.00, 0.26, 5.00, false); n++;
  addBox(M.steel, -467.50, 14.40, -544.00, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -468.20, 14.10, -544.00, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, -466.80, 14.60, -544.00, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addCyl(M.steel, -477.20, 9.50, -524.44, 0.45, 1.00, false); n++;
  addCyl(M.steel, -477.20, 12.00, -524.44, 0.26, 5.00, false); n++;
  addBox(M.steel, -476.50, 14.40, -524.44, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -475.80, 14.10, -524.44, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, -477.20, 14.60, -524.44, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addCyl(M.steel, -466.80, 9.50, -504.89, 0.45, 1.00, false); n++;
  addCyl(M.steel, -466.80, 12.00, -504.89, 0.26, 5.00, false); n++;
  addBox(M.steel, -467.50, 14.40, -504.89, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -468.20, 14.10, -504.89, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, -466.80, 14.60, -504.89, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addCyl(M.steel, -477.20, 9.50, -485.33, 0.45, 1.00, false); n++;
  addCyl(M.steel, -477.20, 12.00, -485.33, 0.26, 5.00, false); n++;
  addBox(M.steel, -476.50, 14.40, -485.33, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -475.80, 14.10, -485.33, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, -477.20, 14.60, -485.33, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addCyl(M.steel, -466.80, 9.50, -465.78, 0.45, 1.00, false); n++;
  addCyl(M.steel, -466.80, 12.00, -465.78, 0.26, 5.00, false); n++;
  addBox(M.steel, -467.50, 14.40, -465.78, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -468.20, 14.10, -465.78, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, -466.80, 14.60, -465.78, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addCyl(M.steel, -477.20, 9.50, -446.22, 0.45, 1.00, false); n++;
  addCyl(M.steel, -477.20, 12.00, -446.22, 0.26, 5.00, false); n++;
  addBox(M.steel, -476.50, 14.40, -446.22, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -475.80, 14.10, -446.22, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, -477.20, 14.60, -446.22, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addCyl(M.steel, -466.80, 9.50, -426.67, 0.45, 1.00, false); n++;
  addCyl(M.steel, -466.80, 12.00, -426.67, 0.26, 5.00, false); n++;
  addBox(M.steel, -467.50, 14.40, -426.67, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -468.20, 14.10, -426.67, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, -466.80, 14.60, -426.67, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addCyl(M.steel, -477.20, 9.50, -407.11, 0.45, 1.00, false); n++;
  addCyl(M.steel, -477.20, 12.00, -407.11, 0.26, 5.00, false); n++;
  addBox(M.steel, -476.50, 14.40, -407.11, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -475.80, 14.10, -407.11, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, -477.20, 14.60, -407.11, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addCyl(M.steel, -466.80, 9.50, -387.56, 0.45, 1.00, false); n++;
  addCyl(M.steel, -466.80, 12.00, -387.56, 0.26, 5.00, false); n++;
  addBox(M.steel, -467.50, 14.40, -387.56, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -468.20, 14.10, -387.56, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, -466.80, 14.60, -387.56, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addCyl(M.steel, -477.20, 9.50, -368.00, 0.45, 1.00, false); n++;
  addCyl(M.steel, -477.20, 12.00, -368.00, 0.26, 5.00, false); n++;
  addBox(M.steel, -476.50, 14.40, -368.00, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -475.80, 14.10, -368.00, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, -477.20, 14.60, -368.00, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addBox(M.concrete, -472.00, 2.50, -549.00, 18.00, 5.00, 7.00, 0.00, false); n++;
  addBox(M.marbleDark, -472.00, 5.20, -549.00, 18.60, 0.50, 7.60, 0.00, false); n++;
  if (MED) { addBox(M.marble, -472.00, 5.60, -549.00, 19.00, 0.30, 8.00, 0.00, false); n++; }
  addBox(M.concrete, -478.00, 6.50, -549.00, 3.00, 3.00, 4.00, 0.40, false); n++;
  addBox(M.concrete, -466.00, 6.50, -549.00, 3.00, 3.00, 4.00, -0.40, false); n++;
  addBox(M.steel, -480.00, 6.00, -549.00, 0.25, 2.50, 6.00, 0.00, false); n++;
  addBox(M.steel, -480.00, 7.30, -549.00, 0.20, 0.20, 6.00, 0.00, false); n++;
  addBox(M.steel, -464.00, 6.00, -549.00, 0.25, 2.50, 6.00, 0.00, false); n++;
  addBox(M.steel, -464.00, 7.30, -549.00, 0.20, 0.20, 6.00, 0.00, false); n++;
  addBox(M.marbleDark, -472.00, 4.00, -549.00, 5.00, 1.80, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonOrange, -472.00, 4.00, -548.70, 4.20, 0.20, 0.10, 0.00, false)); n++; }
  addAABBCollider(-472.00, 2.50, -549.00, 18.00, 5.00, 7.00); n++;
  addBox(M.concrete, -472.00, 2.50, -363.00, 18.00, 5.00, 7.00, 0.00, false); n++;
  addBox(M.marbleDark, -472.00, 5.20, -363.00, 18.60, 0.50, 7.60, 0.00, false); n++;
  if (MED) { addBox(M.marble, -472.00, 5.60, -363.00, 19.00, 0.30, 8.00, 0.00, false); n++; }
  addBox(M.concrete, -478.00, 6.50, -363.00, 3.00, 3.00, 4.00, 0.40, false); n++;
  addBox(M.concrete, -466.00, 6.50, -363.00, 3.00, 3.00, 4.00, -0.40, false); n++;
  addBox(M.steel, -480.00, 6.00, -363.00, 0.25, 2.50, 6.00, 0.00, false); n++;
  addBox(M.steel, -480.00, 7.30, -363.00, 0.20, 0.20, 6.00, 0.00, false); n++;
  addBox(M.steel, -464.00, 6.00, -363.00, 0.25, 2.50, 6.00, 0.00, false); n++;
  addBox(M.steel, -464.00, 7.30, -363.00, 0.20, 0.20, 6.00, 0.00, false); n++;
  addBox(M.marbleDark, -472.00, 4.00, -363.00, 5.00, 1.80, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonOrange, -472.00, 4.00, -362.70, 4.20, 0.20, 0.10, 0.00, false)); n++; }
  addAABBCollider(-472.00, 2.50, -363.00, 18.00, 5.00, 7.00); n++;
  stats.bridges++; stats.susp++;
  // navy-yard suspension bridge x=288 z -536.00..-360.00 towers -474.40/-421.60
  addSurfaceBox(288.00, 9.05, -448.00, 12.00, 0.30, 176.00, 0.00); n++;
  addBox(M.asphalt, 288.00, 8.70, -448.00, 12.00, 0.50, 176.00, 0.00, false); n++;
  addBox(M.sidewalk, 280.90, 8.85, -448.00, 2.00, 0.40, 176.00, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 280.90, 9.15, -448.00, 2.20, 0.20, 176.00, 0.00, false); n++; }
  addBox(M.sidewalk, 295.10, 8.85, -448.00, 2.00, 0.40, 176.00, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 295.10, 9.15, -448.00, 2.20, 0.20, 176.00, 0.00, false); n++; }
  addBox(M.laneDash, 285.80, 9.05, -532.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -532.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -524.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -524.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -516.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -516.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -508.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -508.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -500.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -500.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -492.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -492.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -484.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -484.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -476.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -476.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -468.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -468.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -460.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -460.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -452.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -452.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -444.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -444.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -436.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -436.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -428.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -428.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -420.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -420.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -412.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -412.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -404.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -404.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -396.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -396.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -388.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -388.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -380.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -380.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -372.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -372.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 285.80, 9.05, -364.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.laneDash, 290.20, 9.05, -364.00, 0.30, 0.06, 3.00, 0.00, false); n++;
  addBox(M.concrete, 281.00, 1.00, -474.40, 3.40, 6.00, 3.40, 0.00, false); n++;
  addBox(M.marbleDark, 281.00, 4.20, -474.40, 3.80, 0.50, 3.80, 0.00, false); n++;
  addBox(M.steel, 281.00, 6.50, -474.40, 2.60, 8.00, 2.60, 0.00, false); n++;
  addBox(M.marble, 281.00, 10.50, -474.40, 3.00, 0.40, 3.00, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 281.00, 8.50, -473.05, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, 281.00, 14.50, -474.40, 2.35, 8.00, 2.35, 0.00, false); n++;
  addBox(M.marble, 281.00, 18.50, -474.40, 2.75, 0.40, 2.75, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 281.00, 16.50, -473.17, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, 281.00, 22.50, -474.40, 2.10, 8.00, 2.10, 0.00, false); n++;
  addBox(M.marble, 281.00, 26.50, -474.40, 2.50, 0.40, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 281.00, 24.50, -473.29, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, 281.00, 30.50, -474.40, 1.85, 8.00, 1.85, 0.00, false); n++;
  addBox(M.marble, 281.00, 34.50, -474.40, 2.25, 0.40, 2.25, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 281.00, 32.50, -473.41, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, 281.00, 40.50, -474.40, 2.20, 1.00, 2.20, 0.00, false); n++;
  addBox(M.marbleDark, 281.00, 41.20, -474.40, 2.60, 0.40, 2.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.neonPink, 281.00, 41.80, -474.40, 0.50, 0.50, 0.50)); n++; }
  if (MED) { addBox(M.marble, 281.00, 8.00, -474.40, 3.40, 0.30, 3.40, 0.00, false); n++; }
  addBox(M.concrete, 295.00, 1.00, -474.40, 3.40, 6.00, 3.40, 0.00, false); n++;
  addBox(M.marbleDark, 295.00, 4.20, -474.40, 3.80, 0.50, 3.80, 0.00, false); n++;
  addBox(M.steel, 295.00, 6.50, -474.40, 2.60, 8.00, 2.60, 0.00, false); n++;
  addBox(M.marble, 295.00, 10.50, -474.40, 3.00, 0.40, 3.00, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 295.00, 8.50, -473.05, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, 295.00, 14.50, -474.40, 2.35, 8.00, 2.35, 0.00, false); n++;
  addBox(M.marble, 295.00, 18.50, -474.40, 2.75, 0.40, 2.75, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 295.00, 16.50, -473.17, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, 295.00, 22.50, -474.40, 2.10, 8.00, 2.10, 0.00, false); n++;
  addBox(M.marble, 295.00, 26.50, -474.40, 2.50, 0.40, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 295.00, 24.50, -473.29, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, 295.00, 30.50, -474.40, 1.85, 8.00, 1.85, 0.00, false); n++;
  addBox(M.marble, 295.00, 34.50, -474.40, 2.25, 0.40, 2.25, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 295.00, 32.50, -473.41, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, 295.00, 40.50, -474.40, 2.20, 1.00, 2.20, 0.00, false); n++;
  addBox(M.marbleDark, 295.00, 41.20, -474.40, 2.60, 0.40, 2.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.neonPink, 295.00, 41.80, -474.40, 0.50, 0.50, 0.50)); n++; }
  if (MED) { addBox(M.marble, 295.00, 8.00, -474.40, 3.40, 0.30, 3.40, 0.00, false); n++; }
  addBox(M.steel, 288.00, 13.00, -474.40, 16.50, 1.60, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, 288.00, 14.00, -474.40, 16.90, 0.40, 2.00, 0.00, false); n++;
  if (MED) { addBox(M.marble, 288.00, 12.00, -474.40, 16.90, 0.30, 2.00, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 288.00, 14.35, -473.40, 4.00, 0.16, 0.10, 0.00, false)); n++; }
  addBox(M.steel, 288.00, 25.00, -474.40, 16.50, 1.60, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, 288.00, 26.00, -474.40, 16.90, 0.40, 2.00, 0.00, false); n++;
  if (MED) { addBox(M.marble, 288.00, 24.00, -474.40, 16.90, 0.30, 2.00, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 288.00, 26.35, -473.40, 4.00, 0.16, 0.10, 0.00, false)); n++; }
  addBox(M.steel, 288.00, 36.00, -474.40, 16.50, 1.60, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, 288.00, 37.00, -474.40, 16.90, 0.40, 2.00, 0.00, false); n++;
  if (MED) { addBox(M.marble, 288.00, 35.00, -474.40, 16.90, 0.30, 2.00, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 288.00, 37.35, -473.40, 4.00, 0.16, 0.10, 0.00, false)); n++; }
  addBox(M.marbleDark, 288.00, 30.00, -474.40, 6.00, 1.20, 0.40, 0.00, false); n++;
  if (MED) { addBox(M.neonPink, 288.00, 30.00, -474.15, 5.20, 0.20, 0.10, 0.00, false); n++; }
  addBox(M.concrete, 288.00, 0.00, -478.90, 16.00, 2.00, 3.00, 0.00, false); n++;
  addBox(M.concrete, 288.00, 0.00, -469.90, 16.00, 2.00, 3.00, 0.00, false); n++;
  addBox(M.concrete, 281.00, 1.00, -421.60, 3.40, 6.00, 3.40, 0.00, false); n++;
  addBox(M.marbleDark, 281.00, 4.20, -421.60, 3.80, 0.50, 3.80, 0.00, false); n++;
  addBox(M.steel, 281.00, 6.50, -421.60, 2.60, 8.00, 2.60, 0.00, false); n++;
  addBox(M.marble, 281.00, 10.50, -421.60, 3.00, 0.40, 3.00, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 281.00, 8.50, -420.25, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, 281.00, 14.50, -421.60, 2.35, 8.00, 2.35, 0.00, false); n++;
  addBox(M.marble, 281.00, 18.50, -421.60, 2.75, 0.40, 2.75, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 281.00, 16.50, -420.37, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, 281.00, 22.50, -421.60, 2.10, 8.00, 2.10, 0.00, false); n++;
  addBox(M.marble, 281.00, 26.50, -421.60, 2.50, 0.40, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 281.00, 24.50, -420.49, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, 281.00, 30.50, -421.60, 1.85, 8.00, 1.85, 0.00, false); n++;
  addBox(M.marble, 281.00, 34.50, -421.60, 2.25, 0.40, 2.25, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 281.00, 32.50, -420.61, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, 281.00, 40.50, -421.60, 2.20, 1.00, 2.20, 0.00, false); n++;
  addBox(M.marbleDark, 281.00, 41.20, -421.60, 2.60, 0.40, 2.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.neonPink, 281.00, 41.80, -421.60, 0.50, 0.50, 0.50)); n++; }
  if (MED) { addBox(M.marble, 281.00, 8.00, -421.60, 3.40, 0.30, 3.40, 0.00, false); n++; }
  addBox(M.concrete, 295.00, 1.00, -421.60, 3.40, 6.00, 3.40, 0.00, false); n++;
  addBox(M.marbleDark, 295.00, 4.20, -421.60, 3.80, 0.50, 3.80, 0.00, false); n++;
  addBox(M.steel, 295.00, 6.50, -421.60, 2.60, 8.00, 2.60, 0.00, false); n++;
  addBox(M.marble, 295.00, 10.50, -421.60, 3.00, 0.40, 3.00, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 295.00, 8.50, -420.25, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, 295.00, 14.50, -421.60, 2.35, 8.00, 2.35, 0.00, false); n++;
  addBox(M.marble, 295.00, 18.50, -421.60, 2.75, 0.40, 2.75, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 295.00, 16.50, -420.37, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, 295.00, 22.50, -421.60, 2.10, 8.00, 2.10, 0.00, false); n++;
  addBox(M.marble, 295.00, 26.50, -421.60, 2.50, 0.40, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 295.00, 24.50, -420.49, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, 295.00, 30.50, -421.60, 1.85, 8.00, 1.85, 0.00, false); n++;
  addBox(M.marble, 295.00, 34.50, -421.60, 2.25, 0.40, 2.25, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 295.00, 32.50, -420.61, 2.00, 0.14, 0.10, 0.00, false); n++; }
  addBox(M.steel, 295.00, 40.50, -421.60, 2.20, 1.00, 2.20, 0.00, false); n++;
  addBox(M.marbleDark, 295.00, 41.20, -421.60, 2.60, 0.40, 2.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.neonPink, 295.00, 41.80, -421.60, 0.50, 0.50, 0.50)); n++; }
  if (MED) { addBox(M.marble, 295.00, 8.00, -421.60, 3.40, 0.30, 3.40, 0.00, false); n++; }
  addBox(M.steel, 288.00, 13.00, -421.60, 16.50, 1.60, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, 288.00, 14.00, -421.60, 16.90, 0.40, 2.00, 0.00, false); n++;
  if (MED) { addBox(M.marble, 288.00, 12.00, -421.60, 16.90, 0.30, 2.00, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 288.00, 14.35, -420.60, 4.00, 0.16, 0.10, 0.00, false)); n++; }
  addBox(M.steel, 288.00, 25.00, -421.60, 16.50, 1.60, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, 288.00, 26.00, -421.60, 16.90, 0.40, 2.00, 0.00, false); n++;
  if (MED) { addBox(M.marble, 288.00, 24.00, -421.60, 16.90, 0.30, 2.00, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 288.00, 26.35, -420.60, 4.00, 0.16, 0.10, 0.00, false)); n++; }
  addBox(M.steel, 288.00, 36.00, -421.60, 16.50, 1.60, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, 288.00, 37.00, -421.60, 16.90, 0.40, 2.00, 0.00, false); n++;
  if (MED) { addBox(M.marble, 288.00, 35.00, -421.60, 16.90, 0.30, 2.00, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 288.00, 37.35, -420.60, 4.00, 0.16, 0.10, 0.00, false)); n++; }
  addBox(M.marbleDark, 288.00, 30.00, -421.60, 6.00, 1.20, 0.40, 0.00, false); n++;
  if (MED) { addBox(M.neonPink, 288.00, 30.00, -421.35, 5.20, 0.20, 0.10, 0.00, false); n++; }
  addBox(M.concrete, 288.00, 0.00, -426.10, 16.00, 2.00, 3.00, 0.00, false); n++;
  addBox(M.concrete, 288.00, 0.00, -417.10, 16.00, 2.00, 3.00, 0.00, false); n++;
  addBox(M.steel, 280.50, 35.85, -472.75, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 280.50, 30.16, -469.45, 0.55, 0.55, 4.20, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.marbleDark, 280.50, 30.66, -469.45, 0.75, 0.30, 0.90, 0.00, false)); n++; }
  addBox(M.steel, 280.50, 25.29, -466.15, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 280.50, 21.23, -462.85, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 280.50, 17.98, -459.55, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 280.50, 15.54, -456.25, 0.55, 0.55, 4.20, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.marbleDark, 280.50, 16.04, -456.25, 0.75, 0.30, 0.90, 0.00, false)); n++; }
  addBox(M.steel, 280.50, 13.91, -452.95, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 280.50, 13.10, -449.65, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 280.50, 13.10, -446.35, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 280.50, 13.91, -443.05, 0.55, 0.55, 4.20, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.marbleDark, 280.50, 14.41, -443.05, 0.75, 0.30, 0.90, 0.00, false)); n++; }
  addBox(M.steel, 280.50, 15.54, -439.75, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 280.50, 17.98, -436.45, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 280.50, 21.23, -433.15, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 280.50, 25.29, -429.85, 0.55, 0.55, 4.20, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.marbleDark, 280.50, 25.79, -429.85, 0.75, 0.30, 0.90, 0.00, false)); n++; }
  addBox(M.steel, 280.50, 30.16, -426.55, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 280.50, 35.85, -423.25, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 280.50, 12.42, -525.37, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 280.50, 17.25, -516.10, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 280.50, 22.08, -506.83, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 280.50, 26.92, -497.57, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 280.50, 31.75, -488.30, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 280.50, 36.58, -479.03, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 280.50, 36.58, -416.97, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 280.50, 31.75, -407.70, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 280.50, 26.92, -398.43, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 280.50, 22.08, -389.17, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 280.50, 17.25, -379.90, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 280.50, 12.42, -370.63, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 280.50, 24.20, -474.40, 0.18, 29.60, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 280.50, 38.70, -474.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 280.50, 20.56, -470.40, 0.18, 22.32, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, 280.50, 31.42, -470.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, 280.50, 17.51, -466.40, 0.18, 16.23, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 280.50, 25.33, -466.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 280.50, 15.07, -462.40, 0.18, 11.34, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, 280.50, 20.44, -462.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, 280.50, 13.22, -458.40, 0.18, 7.63, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 280.50, 16.73, -458.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 280.50, 11.96, -454.40, 0.18, 5.13, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, 280.50, 14.23, -454.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, 280.50, 11.31, -450.40, 0.18, 3.81, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 280.50, 12.91, -450.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 280.50, 11.25, -446.40, 0.18, 3.70, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, 280.50, 12.80, -446.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, 280.50, 11.78, -442.40, 0.18, 4.77, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 280.50, 13.87, -442.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 280.50, 12.92, -438.40, 0.18, 7.04, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, 280.50, 16.14, -438.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, 280.50, 14.65, -434.40, 0.18, 10.50, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 280.50, 19.60, -434.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 280.50, 16.98, -430.40, 0.18, 15.16, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, 280.50, 24.26, -430.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, 280.50, 19.90, -426.40, 0.18, 21.00, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 280.50, 30.10, -426.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 280.50, 23.42, -422.40, 0.18, 28.05, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, 280.50, 37.15, -422.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, 295.50, 35.85, -472.75, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 295.50, 30.16, -469.45, 0.55, 0.55, 4.20, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.marbleDark, 295.50, 30.66, -469.45, 0.75, 0.30, 0.90, 0.00, false)); n++; }
  addBox(M.steel, 295.50, 25.29, -466.15, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 295.50, 21.23, -462.85, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 295.50, 17.98, -459.55, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 295.50, 15.54, -456.25, 0.55, 0.55, 4.20, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.marbleDark, 295.50, 16.04, -456.25, 0.75, 0.30, 0.90, 0.00, false)); n++; }
  addBox(M.steel, 295.50, 13.91, -452.95, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 295.50, 13.10, -449.65, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 295.50, 13.10, -446.35, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 295.50, 13.91, -443.05, 0.55, 0.55, 4.20, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.marbleDark, 295.50, 14.41, -443.05, 0.75, 0.30, 0.90, 0.00, false)); n++; }
  addBox(M.steel, 295.50, 15.54, -439.75, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 295.50, 17.98, -436.45, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 295.50, 21.23, -433.15, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 295.50, 25.29, -429.85, 0.55, 0.55, 4.20, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.marbleDark, 295.50, 25.79, -429.85, 0.75, 0.30, 0.90, 0.00, false)); n++; }
  addBox(M.steel, 295.50, 30.16, -426.55, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 295.50, 35.85, -423.25, 0.55, 0.55, 4.20, 0.00, false); n++;
  addBox(M.steel, 295.50, 12.42, -525.37, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 295.50, 17.25, -516.10, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 295.50, 22.08, -506.83, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 295.50, 26.92, -497.57, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 295.50, 31.75, -488.30, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 295.50, 36.58, -479.03, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 295.50, 36.58, -416.97, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 295.50, 31.75, -407.70, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 295.50, 26.92, -398.43, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 295.50, 22.08, -389.17, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 295.50, 17.25, -379.90, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 295.50, 12.42, -370.63, 0.50, 0.50, 10.17, 0.00, false); n++;
  addBox(M.steel, 295.50, 24.20, -474.40, 0.18, 29.60, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 295.50, 38.70, -474.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 295.50, 20.56, -470.40, 0.18, 22.32, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, 295.50, 31.42, -470.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, 295.50, 17.51, -466.40, 0.18, 16.23, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 295.50, 25.33, -466.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 295.50, 15.07, -462.40, 0.18, 11.34, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, 295.50, 20.44, -462.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, 295.50, 13.22, -458.40, 0.18, 7.63, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 295.50, 16.73, -458.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 295.50, 11.96, -454.40, 0.18, 5.13, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, 295.50, 14.23, -454.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, 295.50, 11.31, -450.40, 0.18, 3.81, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 295.50, 12.91, -450.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 295.50, 11.25, -446.40, 0.18, 3.70, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, 295.50, 12.80, -446.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, 295.50, 11.78, -442.40, 0.18, 4.77, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 295.50, 13.87, -442.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 295.50, 12.92, -438.40, 0.18, 7.04, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, 295.50, 16.14, -438.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, 295.50, 14.65, -434.40, 0.18, 10.50, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 295.50, 19.60, -434.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 295.50, 16.98, -430.40, 0.18, 15.16, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, 295.50, 24.26, -430.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, 295.50, 19.90, -426.40, 0.18, 21.00, 0.18, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 295.50, 30.10, -426.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 295.50, 23.42, -422.40, 0.18, 28.05, 0.18, 0.00, false)); n++; }
  if (MED) { addBox(M.marbleDark, 295.50, 37.15, -422.40, 0.40, 0.25, 0.40, 0.00, false); n++; }
  addBox(M.steel, 281.60, 11.20, -525.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  addBox(M.steel, 281.60, 9.90, -525.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, 281.60, 10.55, -525.00, 0.15, 1.00, 21.60, 0.00, false); n++; }
  addBox(M.steel, 281.60, 11.20, -503.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  addBox(M.steel, 281.60, 9.90, -503.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, 281.60, 10.55, -503.00, 0.15, 1.00, 21.60, 0.00, false); n++; }
  addBox(M.steel, 281.60, 11.20, -481.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  addBox(M.steel, 281.60, 9.90, -481.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, 281.60, 10.55, -481.00, 0.15, 1.00, 21.60, 0.00, false); n++; }
  addBox(M.steel, 281.60, 11.20, -459.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  addBox(M.steel, 281.60, 9.90, -459.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, 281.60, 10.55, -459.00, 0.15, 1.00, 21.60, 0.00, false); n++; }
  addBox(M.steel, 281.60, 11.20, -437.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  addBox(M.steel, 281.60, 9.90, -437.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, 281.60, 10.55, -437.00, 0.15, 1.00, 21.60, 0.00, false); n++; }
  addBox(M.steel, 281.60, 11.20, -415.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  addBox(M.steel, 281.60, 9.90, -415.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, 281.60, 10.55, -415.00, 0.15, 1.00, 21.60, 0.00, false); n++; }
  addBox(M.steel, 281.60, 11.20, -393.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  addBox(M.steel, 281.60, 9.90, -393.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, 281.60, 10.55, -393.00, 0.15, 1.00, 21.60, 0.00, false); n++; }
  addBox(M.steel, 281.60, 11.20, -371.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  addBox(M.steel, 281.60, 9.90, -371.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, 281.60, 10.55, -371.00, 0.15, 1.00, 21.60, 0.00, false); n++; }
  addBox(M.steel, 281.60, 12.40, -533.00, 0.50, 0.50, 8.64, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 281.60, 13.40, -517.55, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, 281.60, 12.40, -502.09, 0.50, 0.50, 8.64, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 281.60, 13.40, -486.64, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, 281.60, 12.40, -471.18, 0.50, 0.50, 8.64, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 281.60, 13.40, -455.73, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, 281.60, 12.40, -440.27, 0.50, 0.50, 8.64, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 281.60, 13.40, -424.82, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, 281.60, 12.40, -409.36, 0.50, 0.50, 8.64, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 281.60, 13.40, -393.91, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, 281.60, 12.40, -378.45, 0.50, 0.50, 8.64, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 281.60, 13.40, -363.00, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, 294.40, 11.20, -525.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  addBox(M.steel, 294.40, 9.90, -525.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, 294.40, 10.55, -525.00, 0.15, 1.00, 21.60, 0.00, false); n++; }
  addBox(M.steel, 294.40, 11.20, -503.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  addBox(M.steel, 294.40, 9.90, -503.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, 294.40, 10.55, -503.00, 0.15, 1.00, 21.60, 0.00, false); n++; }
  addBox(M.steel, 294.40, 11.20, -481.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  addBox(M.steel, 294.40, 9.90, -481.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, 294.40, 10.55, -481.00, 0.15, 1.00, 21.60, 0.00, false); n++; }
  addBox(M.steel, 294.40, 11.20, -459.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  addBox(M.steel, 294.40, 9.90, -459.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, 294.40, 10.55, -459.00, 0.15, 1.00, 21.60, 0.00, false); n++; }
  addBox(M.steel, 294.40, 11.20, -437.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  addBox(M.steel, 294.40, 9.90, -437.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, 294.40, 10.55, -437.00, 0.15, 1.00, 21.60, 0.00, false); n++; }
  addBox(M.steel, 294.40, 11.20, -415.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  addBox(M.steel, 294.40, 9.90, -415.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, 294.40, 10.55, -415.00, 0.15, 1.00, 21.60, 0.00, false); n++; }
  addBox(M.steel, 294.40, 11.20, -393.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  addBox(M.steel, 294.40, 9.90, -393.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, 294.40, 10.55, -393.00, 0.15, 1.00, 21.60, 0.00, false); n++; }
  addBox(M.steel, 294.40, 11.20, -371.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  addBox(M.steel, 294.40, 9.90, -371.00, 0.30, 0.30, 21.60, 0.00, false); n++;
  if (MED) { addBox(M.steel, 294.40, 10.55, -371.00, 0.15, 1.00, 21.60, 0.00, false); n++; }
  addBox(M.steel, 294.40, 12.40, -533.00, 0.50, 0.50, 8.64, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 294.40, 13.40, -517.55, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, 294.40, 12.40, -502.09, 0.50, 0.50, 8.64, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 294.40, 13.40, -486.64, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, 294.40, 12.40, -471.18, 0.50, 0.50, 8.64, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 294.40, 13.40, -455.73, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, 294.40, 12.40, -440.27, 0.50, 0.50, 8.64, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 294.40, 13.40, -424.82, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, 294.40, 12.40, -409.36, 0.50, 0.50, 8.64, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 294.40, 13.40, -393.91, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, 294.40, 12.40, -378.45, 0.50, 0.50, 8.64, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 294.40, 13.40, -363.00, 0.40, 1.50, 0.40, 0.00, false)); n++; }
  addBox(M.steel, 281.80, 10.00, -536.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -536.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -530.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -530.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -524.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -524.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -518.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -518.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -512.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -512.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -506.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -506.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -500.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -500.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -494.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -494.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -488.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -488.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -482.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -482.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -476.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -476.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -470.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -470.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -464.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -464.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -458.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -458.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -452.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -452.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -446.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -446.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -440.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -440.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -434.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -434.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -428.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -428.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -422.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -422.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -416.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -416.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -410.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -410.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -404.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -404.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -398.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -398.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -392.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -392.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -386.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -386.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -380.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -380.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -374.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -374.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -368.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -368.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 281.80, 10.00, -362.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addBox(M.steel, 294.20, 10.00, -362.00, 0.20, 1.50, 0.20, 0.00, false); n++;
  addCyl(M.steel, 293.20, 9.50, -528.00, 0.45, 1.00, false); n++;
  addCyl(M.steel, 293.20, 12.00, -528.00, 0.26, 5.00, false); n++;
  addBox(M.steel, 292.50, 14.40, -528.00, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 291.80, 14.10, -528.00, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, 293.20, 14.60, -528.00, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addCyl(M.steel, 282.80, 9.50, -510.22, 0.45, 1.00, false); n++;
  addCyl(M.steel, 282.80, 12.00, -510.22, 0.26, 5.00, false); n++;
  addBox(M.steel, 283.50, 14.40, -510.22, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 284.20, 14.10, -510.22, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, 282.80, 14.60, -510.22, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addCyl(M.steel, 293.20, 9.50, -492.44, 0.45, 1.00, false); n++;
  addCyl(M.steel, 293.20, 12.00, -492.44, 0.26, 5.00, false); n++;
  addBox(M.steel, 292.50, 14.40, -492.44, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 291.80, 14.10, -492.44, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, 293.20, 14.60, -492.44, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addCyl(M.steel, 282.80, 9.50, -474.67, 0.45, 1.00, false); n++;
  addCyl(M.steel, 282.80, 12.00, -474.67, 0.26, 5.00, false); n++;
  addBox(M.steel, 283.50, 14.40, -474.67, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 284.20, 14.10, -474.67, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, 282.80, 14.60, -474.67, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addCyl(M.steel, 293.20, 9.50, -456.89, 0.45, 1.00, false); n++;
  addCyl(M.steel, 293.20, 12.00, -456.89, 0.26, 5.00, false); n++;
  addBox(M.steel, 292.50, 14.40, -456.89, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 291.80, 14.10, -456.89, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, 293.20, 14.60, -456.89, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addCyl(M.steel, 282.80, 9.50, -439.11, 0.45, 1.00, false); n++;
  addCyl(M.steel, 282.80, 12.00, -439.11, 0.26, 5.00, false); n++;
  addBox(M.steel, 283.50, 14.40, -439.11, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 284.20, 14.10, -439.11, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, 282.80, 14.60, -439.11, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addCyl(M.steel, 293.20, 9.50, -421.33, 0.45, 1.00, false); n++;
  addCyl(M.steel, 293.20, 12.00, -421.33, 0.26, 5.00, false); n++;
  addBox(M.steel, 292.50, 14.40, -421.33, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 291.80, 14.10, -421.33, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, 293.20, 14.60, -421.33, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addCyl(M.steel, 282.80, 9.50, -403.56, 0.45, 1.00, false); n++;
  addCyl(M.steel, 282.80, 12.00, -403.56, 0.26, 5.00, false); n++;
  addBox(M.steel, 283.50, 14.40, -403.56, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 284.20, 14.10, -403.56, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, 282.80, 14.60, -403.56, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addCyl(M.steel, 293.20, 9.50, -385.78, 0.45, 1.00, false); n++;
  addCyl(M.steel, 293.20, 12.00, -385.78, 0.26, 5.00, false); n++;
  addBox(M.steel, 292.50, 14.40, -385.78, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 291.80, 14.10, -385.78, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, 293.20, 14.60, -385.78, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addCyl(M.steel, 282.80, 9.50, -368.00, 0.45, 1.00, false); n++;
  addCyl(M.steel, 282.80, 12.00, -368.00, 0.26, 5.00, false); n++;
  addBox(M.steel, 283.50, 14.40, -368.00, 1.60, 0.16, 0.16, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 284.20, 14.10, -368.00, 0.40, 0.40, 0.40)); n++; }
  if (MED) { addBox(M.marble, 282.80, 14.60, -368.00, 0.36, 0.20, 0.36, 0.00, false); n++; }
  addBox(M.concrete, 288.00, 2.50, -533.00, 18.00, 5.00, 7.00, 0.00, false); n++;
  addBox(M.marbleDark, 288.00, 5.20, -533.00, 18.60, 0.50, 7.60, 0.00, false); n++;
  if (MED) { addBox(M.marble, 288.00, 5.60, -533.00, 19.00, 0.30, 8.00, 0.00, false); n++; }
  addBox(M.concrete, 282.00, 6.50, -533.00, 3.00, 3.00, 4.00, 0.40, false); n++;
  addBox(M.concrete, 294.00, 6.50, -533.00, 3.00, 3.00, 4.00, -0.40, false); n++;
  addBox(M.steel, 280.00, 6.00, -533.00, 0.25, 2.50, 6.00, 0.00, false); n++;
  addBox(M.steel, 280.00, 7.30, -533.00, 0.20, 0.20, 6.00, 0.00, false); n++;
  addBox(M.steel, 296.00, 6.00, -533.00, 0.25, 2.50, 6.00, 0.00, false); n++;
  addBox(M.steel, 296.00, 7.30, -533.00, 0.20, 0.20, 6.00, 0.00, false); n++;
  addBox(M.marbleDark, 288.00, 4.00, -533.00, 5.00, 1.80, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonOrange, 288.00, 4.00, -532.70, 4.20, 0.20, 0.10, 0.00, false)); n++; }
  addAABBCollider(288.00, 2.50, -533.00, 18.00, 5.00, 7.00); n++;
  addBox(M.concrete, 288.00, 2.50, -363.00, 18.00, 5.00, 7.00, 0.00, false); n++;
  addBox(M.marbleDark, 288.00, 5.20, -363.00, 18.60, 0.50, 7.60, 0.00, false); n++;
  if (MED) { addBox(M.marble, 288.00, 5.60, -363.00, 19.00, 0.30, 8.00, 0.00, false); n++; }
  addBox(M.concrete, 282.00, 6.50, -363.00, 3.00, 3.00, 4.00, 0.40, false); n++;
  addBox(M.concrete, 294.00, 6.50, -363.00, 3.00, 3.00, 4.00, -0.40, false); n++;
  addBox(M.steel, 280.00, 6.00, -363.00, 0.25, 2.50, 6.00, 0.00, false); n++;
  addBox(M.steel, 280.00, 7.30, -363.00, 0.20, 0.20, 6.00, 0.00, false); n++;
  addBox(M.steel, 296.00, 6.00, -363.00, 0.25, 2.50, 6.00, 0.00, false); n++;
  addBox(M.steel, 296.00, 7.30, -363.00, 0.20, 0.20, 6.00, 0.00, false); n++;
  addBox(M.marbleDark, 288.00, 4.00, -363.00, 5.00, 1.80, 0.50, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonOrange, 288.00, 4.00, -362.70, 4.20, 0.20, 0.10, 0.00, false)); n++; }
  addAABBCollider(288.00, 2.50, -363.00, 18.00, 5.00, 7.00); n++;
  stats.bridges++; stats.susp++;
  // potomac channel buoys
  // buoy 0 at -880.00,-301.56
  addCyl(M.concrete, -880.00, -0.60, -301.56, 2.60, 1.00, false); n++;
  addCyl(M.neonGreen, -880.00, 0.30, -301.56, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, -880.00, 1.10, -301.56, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonGreen, -880.00, 1.70, -301.56, 1.50, 1.20, false); n++;
  addCyl(M.steel, -880.00, 2.60, -301.56, 0.90, 0.80, false); n++;
  addCyl(M.steel, -880.00, 3.60, -301.56, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, -880.00, 4.80, -301.56, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, -880.00, 4.30, -301.56, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, -880.00, 2.40, -300.71, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -880.00, 2.40, -300.63, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -880.00, 3.10, -302.26, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, -880.00, -1.40, -301.56, 0.12, 1.80, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addSphere(M.neonPink, -880.00, 5.10, -301.56, 0.22, 0.22, 0.22)); n++; }
  stats.buoys++;
  // buoy 1 at -817.00,-319.56
  addCyl(M.concrete, -817.00, -0.60, -319.56, 2.60, 1.00, false); n++;
  addCyl(M.neonOrange, -817.00, 0.30, -319.56, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, -817.00, 1.10, -319.56, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonOrange, -817.00, 1.70, -319.56, 1.50, 1.20, false); n++;
  addCyl(M.steel, -817.00, 2.60, -319.56, 0.90, 0.80, false); n++;
  addCyl(M.steel, -817.00, 3.60, -319.56, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, -817.00, 4.80, -319.56, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, -817.00, 4.30, -319.56, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, -817.00, 2.40, -318.71, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -817.00, 2.40, -318.63, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -817.00, 3.10, -320.26, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, -817.00, -1.40, -319.56, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 2 at -754.00,-341.29
  addCyl(M.concrete, -754.00, -0.60, -341.29, 2.60, 1.00, false); n++;
  addCyl(M.neonGreen, -754.00, 0.30, -341.29, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, -754.00, 1.10, -341.29, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonGreen, -754.00, 1.70, -341.29, 1.50, 1.20, false); n++;
  addCyl(M.steel, -754.00, 2.60, -341.29, 0.90, 0.80, false); n++;
  addCyl(M.steel, -754.00, 3.60, -341.29, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, -754.00, 4.80, -341.29, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, -754.00, 4.30, -341.29, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, -754.00, 2.40, -340.44, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -754.00, 2.40, -340.36, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -754.00, 3.10, -341.99, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, -754.00, -1.40, -341.29, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 3 at -691.00,-393.64
  addCyl(M.concrete, -691.00, -0.60, -393.64, 2.60, 1.00, false); n++;
  addCyl(M.neonOrange, -691.00, 0.30, -393.64, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, -691.00, 1.10, -393.64, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonOrange, -691.00, 1.70, -393.64, 1.50, 1.20, false); n++;
  addCyl(M.steel, -691.00, 2.60, -393.64, 0.90, 0.80, false); n++;
  addCyl(M.steel, -691.00, 3.60, -393.64, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, -691.00, 4.80, -393.64, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, -691.00, 4.30, -393.64, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, -691.00, 2.40, -392.79, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -691.00, 2.40, -392.71, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -691.00, 3.10, -394.34, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, -691.00, -1.40, -393.64, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 4 at -628.00,-406.55
  addCyl(M.concrete, -628.00, -0.60, -406.55, 2.60, 1.00, false); n++;
  addCyl(M.neonGreen, -628.00, 0.30, -406.55, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, -628.00, 1.10, -406.55, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonGreen, -628.00, 1.70, -406.55, 1.50, 1.20, false); n++;
  addCyl(M.steel, -628.00, 2.60, -406.55, 0.90, 0.80, false); n++;
  addCyl(M.steel, -628.00, 3.60, -406.55, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, -628.00, 4.80, -406.55, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, -628.00, 4.30, -406.55, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, -628.00, 2.40, -405.70, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -628.00, 2.40, -405.62, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -628.00, 3.10, -407.25, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, -628.00, -1.40, -406.55, 0.12, 1.80, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addSphere(M.neonPink, -628.00, 5.10, -406.55, 0.22, 0.22, 0.22)); n++; }
  stats.buoys++;
  // buoy 5 at -565.00,-418.44
  addCyl(M.concrete, -565.00, -0.60, -418.44, 2.60, 1.00, false); n++;
  addCyl(M.neonOrange, -565.00, 0.30, -418.44, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, -565.00, 1.10, -418.44, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonOrange, -565.00, 1.70, -418.44, 1.50, 1.20, false); n++;
  addCyl(M.steel, -565.00, 2.60, -418.44, 0.90, 0.80, false); n++;
  addCyl(M.steel, -565.00, 3.60, -418.44, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, -565.00, 4.80, -418.44, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, -565.00, 4.30, -418.44, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, -565.00, 2.40, -417.59, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -565.00, 2.40, -417.51, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -565.00, 3.10, -419.14, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, -565.00, -1.40, -418.44, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 6 at -502.00,-457.11
  addCyl(M.concrete, -502.00, -0.60, -457.11, 2.60, 1.00, false); n++;
  addCyl(M.neonGreen, -502.00, 0.30, -457.11, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, -502.00, 1.10, -457.11, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonGreen, -502.00, 1.70, -457.11, 1.50, 1.20, false); n++;
  addCyl(M.steel, -502.00, 2.60, -457.11, 0.90, 0.80, false); n++;
  addCyl(M.steel, -502.00, 3.60, -457.11, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, -502.00, 4.80, -457.11, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, -502.00, 4.30, -457.11, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, -502.00, 2.40, -456.26, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -502.00, 2.40, -456.18, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -502.00, 3.10, -457.81, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, -502.00, -1.40, -457.11, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 7 at -439.00,-463.33
  addCyl(M.concrete, -439.00, -0.60, -463.33, 2.60, 1.00, false); n++;
  addCyl(M.neonOrange, -439.00, 0.30, -463.33, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, -439.00, 1.10, -463.33, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonOrange, -439.00, 1.70, -463.33, 1.50, 1.20, false); n++;
  addCyl(M.steel, -439.00, 2.60, -463.33, 0.90, 0.80, false); n++;
  addCyl(M.steel, -439.00, 3.60, -463.33, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, -439.00, 4.80, -463.33, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, -439.00, 4.30, -463.33, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, -439.00, 2.40, -462.48, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -439.00, 2.40, -462.40, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -439.00, 3.10, -464.03, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, -439.00, -1.40, -463.33, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 8 at -376.00,-467.33
  addCyl(M.concrete, -376.00, -0.60, -467.33, 2.60, 1.00, false); n++;
  addCyl(M.neonGreen, -376.00, 0.30, -467.33, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, -376.00, 1.10, -467.33, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonGreen, -376.00, 1.70, -467.33, 1.50, 1.20, false); n++;
  addCyl(M.steel, -376.00, 2.60, -467.33, 0.90, 0.80, false); n++;
  addCyl(M.steel, -376.00, 3.60, -467.33, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, -376.00, 4.80, -467.33, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, -376.00, 4.30, -467.33, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, -376.00, 2.40, -466.48, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -376.00, 2.40, -466.40, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -376.00, 3.10, -468.03, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, -376.00, -1.40, -467.33, 0.12, 1.80, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addSphere(M.neonPink, -376.00, 5.10, -467.33, 0.22, 0.22, 0.22)); n++; }
  stats.buoys++;
  // buoy 9 at -313.00,-499.67
  addCyl(M.concrete, -313.00, -0.60, -499.67, 2.60, 1.00, false); n++;
  addCyl(M.neonOrange, -313.00, 0.30, -499.67, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, -313.00, 1.10, -499.67, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonOrange, -313.00, 1.70, -499.67, 1.50, 1.20, false); n++;
  addCyl(M.steel, -313.00, 2.60, -499.67, 0.90, 0.80, false); n++;
  addCyl(M.steel, -313.00, 3.60, -499.67, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, -313.00, 4.80, -499.67, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, -313.00, 4.30, -499.67, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, -313.00, 2.40, -498.82, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -313.00, 2.40, -498.74, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -313.00, 3.10, -500.37, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, -313.00, -1.40, -499.67, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 10 at -250.00,-496.67
  addCyl(M.concrete, -250.00, -0.60, -496.67, 2.60, 1.00, false); n++;
  addCyl(M.neonGreen, -250.00, 0.30, -496.67, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, -250.00, 1.10, -496.67, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonGreen, -250.00, 1.70, -496.67, 1.50, 1.20, false); n++;
  addCyl(M.steel, -250.00, 2.60, -496.67, 0.90, 0.80, false); n++;
  addCyl(M.steel, -250.00, 3.60, -496.67, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, -250.00, 4.80, -496.67, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, -250.00, 4.30, -496.67, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, -250.00, 2.40, -495.82, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -250.00, 2.40, -495.74, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -250.00, 3.10, -497.37, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, -250.00, -1.40, -496.67, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 11 at -187.00,-493.67
  addCyl(M.concrete, -187.00, -0.60, -493.67, 2.60, 1.00, false); n++;
  addCyl(M.neonOrange, -187.00, 0.30, -493.67, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, -187.00, 1.10, -493.67, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonOrange, -187.00, 1.70, -493.67, 1.50, 1.20, false); n++;
  addCyl(M.steel, -187.00, 2.60, -493.67, 0.90, 0.80, false); n++;
  addCyl(M.steel, -187.00, 3.60, -493.67, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, -187.00, 4.80, -493.67, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, -187.00, 4.30, -493.67, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, -187.00, 2.40, -492.82, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -187.00, 2.40, -492.74, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -187.00, 3.10, -494.37, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, -187.00, -1.40, -493.67, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 12 at -124.00,-507.33
  addCyl(M.concrete, -124.00, -0.60, -507.33, 2.60, 1.00, false); n++;
  addCyl(M.neonGreen, -124.00, 0.30, -507.33, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, -124.00, 1.10, -507.33, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonGreen, -124.00, 1.70, -507.33, 1.50, 1.20, false); n++;
  addCyl(M.steel, -124.00, 2.60, -507.33, 0.90, 0.80, false); n++;
  addCyl(M.steel, -124.00, 3.60, -507.33, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, -124.00, 4.80, -507.33, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, -124.00, 4.30, -507.33, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, -124.00, 2.40, -506.48, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -124.00, 2.40, -506.40, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -124.00, 3.10, -508.03, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, -124.00, -1.40, -507.33, 0.12, 1.80, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addSphere(M.neonPink, -124.00, 5.10, -507.33, 0.22, 0.22, 0.22)); n++; }
  stats.buoys++;
  // buoy 13 at -61.00,-490.33
  addCyl(M.concrete, -61.00, -0.60, -490.33, 2.60, 1.00, false); n++;
  addCyl(M.neonOrange, -61.00, 0.30, -490.33, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, -61.00, 1.10, -490.33, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonOrange, -61.00, 1.70, -490.33, 1.50, 1.20, false); n++;
  addCyl(M.steel, -61.00, 2.60, -490.33, 0.90, 0.80, false); n++;
  addCyl(M.steel, -61.00, 3.60, -490.33, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, -61.00, 4.80, -490.33, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, -61.00, 4.30, -490.33, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, -61.00, 2.40, -489.48, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -61.00, 2.40, -489.40, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, -61.00, 3.10, -491.03, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, -61.00, -1.40, -490.33, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 14 at 2.00,-470.12
  addCyl(M.concrete, 2.00, -0.60, -470.12, 2.60, 1.00, false); n++;
  addCyl(M.neonGreen, 2.00, 0.30, -470.12, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, 2.00, 1.10, -470.12, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonGreen, 2.00, 1.70, -470.12, 1.50, 1.20, false); n++;
  addCyl(M.steel, 2.00, 2.60, -470.12, 0.90, 0.80, false); n++;
  addCyl(M.steel, 2.00, 3.60, -470.12, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, 2.00, 4.80, -470.12, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, 2.00, 4.30, -470.12, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, 2.00, 2.40, -469.27, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 2.00, 2.40, -469.19, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 2.00, 3.10, -470.82, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, 2.00, -1.40, -470.12, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 15 at 65.00,-478.31
  addCyl(M.concrete, 65.00, -0.60, -478.31, 2.60, 1.00, false); n++;
  addCyl(M.neonOrange, 65.00, 0.30, -478.31, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, 65.00, 1.10, -478.31, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonOrange, 65.00, 1.70, -478.31, 1.50, 1.20, false); n++;
  addCyl(M.steel, 65.00, 2.60, -478.31, 0.90, 0.80, false); n++;
  addCyl(M.steel, 65.00, 3.60, -478.31, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, 65.00, 4.80, -478.31, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, 65.00, 4.30, -478.31, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, 65.00, 2.40, -477.46, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 65.00, 2.40, -477.38, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 65.00, 3.10, -479.01, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, 65.00, -1.40, -478.31, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 16 at 128.00,-460.80
  addCyl(M.concrete, 128.00, -0.60, -460.80, 2.60, 1.00, false); n++;
  addCyl(M.neonGreen, 128.00, 0.30, -460.80, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, 128.00, 1.10, -460.80, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonGreen, 128.00, 1.70, -460.80, 1.50, 1.20, false); n++;
  addCyl(M.steel, 128.00, 2.60, -460.80, 0.90, 0.80, false); n++;
  addCyl(M.steel, 128.00, 3.60, -460.80, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, 128.00, 4.80, -460.80, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, 128.00, 4.30, -460.80, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, 128.00, 2.40, -459.95, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 128.00, 2.40, -459.87, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 128.00, 3.10, -461.50, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, 128.00, -1.40, -460.80, 0.12, 1.80, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addSphere(M.neonPink, 128.00, 5.10, -460.80, 0.22, 0.22, 0.22)); n++; }
  stats.buoys++;
  // buoy 17 at 191.00,-445.76
  addCyl(M.concrete, 191.00, -0.60, -445.76, 2.60, 1.00, false); n++;
  addCyl(M.neonOrange, 191.00, 0.30, -445.76, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, 191.00, 1.10, -445.76, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonOrange, 191.00, 1.70, -445.76, 1.50, 1.20, false); n++;
  addCyl(M.steel, 191.00, 2.60, -445.76, 0.90, 0.80, false); n++;
  addCyl(M.steel, 191.00, 3.60, -445.76, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, 191.00, 4.80, -445.76, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, 191.00, 4.30, -445.76, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, 191.00, 2.40, -444.91, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 191.00, 2.40, -444.83, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 191.00, 3.10, -446.46, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, 191.00, -1.40, -445.76, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 18 at 254.00,-460.72
  addCyl(M.concrete, 254.00, -0.60, -460.72, 2.60, 1.00, false); n++;
  addCyl(M.neonGreen, 254.00, 0.30, -460.72, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, 254.00, 1.10, -460.72, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonGreen, 254.00, 1.70, -460.72, 1.50, 1.20, false); n++;
  addCyl(M.steel, 254.00, 2.60, -460.72, 0.90, 0.80, false); n++;
  addCyl(M.steel, 254.00, 3.60, -460.72, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, 254.00, 4.80, -460.72, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, 254.00, 4.30, -460.72, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, 254.00, 2.40, -459.87, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 254.00, 2.40, -459.79, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 254.00, 3.10, -461.42, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, 254.00, -1.40, -460.72, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 19 at 317.00,-444.65
  addCyl(M.concrete, 317.00, -0.60, -444.65, 2.60, 1.00, false); n++;
  addCyl(M.neonOrange, 317.00, 0.30, -444.65, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, 317.00, 1.10, -444.65, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonOrange, 317.00, 1.70, -444.65, 1.50, 1.20, false); n++;
  addCyl(M.steel, 317.00, 2.60, -444.65, 0.90, 0.80, false); n++;
  addCyl(M.steel, 317.00, 3.60, -444.65, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, 317.00, 4.80, -444.65, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, 317.00, 4.30, -444.65, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, 317.00, 2.40, -443.80, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 317.00, 2.40, -443.72, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 317.00, 3.10, -445.35, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, 317.00, -1.40, -444.65, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 20 at 380.00,-427.38
  addCyl(M.concrete, 380.00, -0.60, -427.38, 2.60, 1.00, false); n++;
  addCyl(M.neonGreen, 380.00, 0.30, -427.38, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, 380.00, 1.10, -427.38, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonGreen, 380.00, 1.70, -427.38, 1.50, 1.20, false); n++;
  addCyl(M.steel, 380.00, 2.60, -427.38, 0.90, 0.80, false); n++;
  addCyl(M.steel, 380.00, 3.60, -427.38, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, 380.00, 4.80, -427.38, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, 380.00, 4.30, -427.38, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, 380.00, 2.40, -426.53, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 380.00, 2.40, -426.45, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 380.00, 3.10, -428.08, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, 380.00, -1.40, -427.38, 0.12, 1.80, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addSphere(M.neonPink, 380.00, 5.10, -427.38, 0.22, 0.22, 0.22)); n++; }
  stats.buoys++;
  // buoy 21 at 443.00,-436.19
  addCyl(M.concrete, 443.00, -0.60, -436.19, 2.60, 1.00, false); n++;
  addCyl(M.neonOrange, 443.00, 0.30, -436.19, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, 443.00, 1.10, -436.19, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonOrange, 443.00, 1.70, -436.19, 1.50, 1.20, false); n++;
  addCyl(M.steel, 443.00, 2.60, -436.19, 0.90, 0.80, false); n++;
  addCyl(M.steel, 443.00, 3.60, -436.19, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, 443.00, 4.80, -436.19, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, 443.00, 4.30, -436.19, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, 443.00, 2.40, -435.34, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 443.00, 2.40, -435.26, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 443.00, 3.10, -436.89, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, 443.00, -1.40, -436.19, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 22 at 506.00,-413.06
  addCyl(M.concrete, 506.00, -0.60, -413.06, 2.60, 1.00, false); n++;
  addCyl(M.neonGreen, 506.00, 0.30, -413.06, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, 506.00, 1.10, -413.06, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonGreen, 506.00, 1.70, -413.06, 1.50, 1.20, false); n++;
  addCyl(M.steel, 506.00, 2.60, -413.06, 0.90, 0.80, false); n++;
  addCyl(M.steel, 506.00, 3.60, -413.06, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, 506.00, 4.80, -413.06, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, 506.00, 4.30, -413.06, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, 506.00, 2.40, -412.21, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 506.00, 2.40, -412.13, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 506.00, 3.10, -413.76, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, 506.00, -1.40, -413.06, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 23 at 569.00,-384.53
  addCyl(M.concrete, 569.00, -0.60, -384.53, 2.60, 1.00, false); n++;
  addCyl(M.neonOrange, 569.00, 0.30, -384.53, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, 569.00, 1.10, -384.53, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonOrange, 569.00, 1.70, -384.53, 1.50, 1.20, false); n++;
  addCyl(M.steel, 569.00, 2.60, -384.53, 0.90, 0.80, false); n++;
  addCyl(M.steel, 569.00, 3.60, -384.53, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, 569.00, 4.80, -384.53, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, 569.00, 4.30, -384.53, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, 569.00, 2.40, -383.68, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 569.00, 2.40, -383.60, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 569.00, 3.10, -385.23, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, 569.00, -1.40, -384.53, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 24 at 632.00,-386.00
  addCyl(M.concrete, 632.00, -0.60, -386.00, 2.60, 1.00, false); n++;
  addCyl(M.neonGreen, 632.00, 0.30, -386.00, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, 632.00, 1.10, -386.00, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonGreen, 632.00, 1.70, -386.00, 1.50, 1.20, false); n++;
  addCyl(M.steel, 632.00, 2.60, -386.00, 0.90, 0.80, false); n++;
  addCyl(M.steel, 632.00, 3.60, -386.00, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, 632.00, 4.80, -386.00, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, 632.00, 4.30, -386.00, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, 632.00, 2.40, -385.15, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 632.00, 2.40, -385.07, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 632.00, 3.10, -386.70, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, 632.00, -1.40, -386.00, 0.12, 1.80, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addSphere(M.neonPink, 632.00, 5.10, -386.00, 0.22, 0.22, 0.22)); n++; }
  stats.buoys++;
  // buoy 25 at 695.00,-356.11
  addCyl(M.concrete, 695.00, -0.60, -356.11, 2.60, 1.00, false); n++;
  addCyl(M.neonOrange, 695.00, 0.30, -356.11, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, 695.00, 1.10, -356.11, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonOrange, 695.00, 1.70, -356.11, 1.50, 1.20, false); n++;
  addCyl(M.steel, 695.00, 2.60, -356.11, 0.90, 0.80, false); n++;
  addCyl(M.steel, 695.00, 3.60, -356.11, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, 695.00, 4.80, -356.11, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, 695.00, 4.30, -356.11, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, 695.00, 2.40, -355.26, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 695.00, 2.40, -355.18, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 695.00, 3.10, -356.81, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, 695.00, -1.40, -356.11, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 26 at 758.00,-326.21
  addCyl(M.concrete, 758.00, -0.60, -326.21, 2.60, 1.00, false); n++;
  addCyl(M.neonGreen, 758.00, 0.30, -326.21, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, 758.00, 1.10, -326.21, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonGreen, 758.00, 1.70, -326.21, 1.50, 1.20, false); n++;
  addCyl(M.steel, 758.00, 2.60, -326.21, 0.90, 0.80, false); n++;
  addCyl(M.steel, 758.00, 3.60, -326.21, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, 758.00, 4.80, -326.21, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, 758.00, 4.30, -326.21, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, 758.00, 2.40, -325.36, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 758.00, 2.40, -325.28, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 758.00, 3.10, -326.91, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, 758.00, -1.40, -326.21, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // buoy 27 at 821.00,-326.23
  addCyl(M.concrete, 821.00, -0.60, -326.23, 2.60, 1.00, false); n++;
  addCyl(M.neonOrange, 821.00, 0.30, -326.23, 2.20, 1.40, false); n++;
  addBox(M.marbleDark, 821.00, 1.10, -326.23, 2.30, 0.25, 2.30, 0.00, false); n++;
  addCyl(M.neonOrange, 821.00, 1.70, -326.23, 1.50, 1.20, false); n++;
  addCyl(M.steel, 821.00, 2.60, -326.23, 0.90, 0.80, false); n++;
  addCyl(M.steel, 821.00, 3.60, -326.23, 0.18, 2.20, false); n++;
  addBox(M.marbleDark, 821.00, 4.80, -326.23, 0.50, 0.20, 0.50, 0.00, false); n++;
  addSphere(M.lampGlow, 821.00, 4.30, -326.23, 0.42, 0.42, 0.42); n++;
  addBox(M.glassDark, 821.00, 2.40, -325.38, 1.40, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 821.00, 2.40, -325.30, 1.00, 0.14, 0.06, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.steel, 821.00, 3.10, -326.93, 0.70, 0.50, 0.10, 0.00, false)); n++; }
  if (HEAVY) { heavyMeshes.push(addCyl(M.steel, 821.00, -1.40, -326.23, 0.12, 1.80, false)); n++; }
  stats.buoys++;
  // rosslyn marina pier mx=-640 shore -460.36 dir 1
  addSurfaceBox(-640.00, 1.35, -445.36, 4.40, 0.30, 30.00, 0.00); n++;
  addBox(M.trunk, -642.00, 1.10, -445.36, 0.40, 0.40, 30.00, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -642.00, 1.42, -445.36, 0.50, 0.15, 30.00, 0.00, false); n++; }
  addBox(M.trunk, -638.00, 1.10, -445.36, 0.40, 0.40, 30.00, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -638.00, 1.42, -445.36, 0.50, 0.15, 30.00, 0.00, false); n++; }
  addBox(M.cobble, -640.00, 1.32, -458.36, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -640.00, 1.40, -458.36, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, -640.00, 1.32, -455.46, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -640.00, 1.40, -455.46, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, -640.00, 1.32, -452.56, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -640.00, 1.40, -452.56, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, -640.00, 1.32, -449.66, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -640.00, 1.40, -449.66, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, -640.00, 1.32, -446.76, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -640.00, 1.40, -446.76, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, -640.00, 1.32, -443.86, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -640.00, 1.40, -443.86, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, -640.00, 1.32, -440.96, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -640.00, 1.40, -440.96, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, -640.00, 1.32, -438.06, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -640.00, 1.40, -438.06, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, -640.00, 1.32, -435.16, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -640.00, 1.40, -435.16, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, -640.00, 1.32, -432.26, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -640.00, 1.40, -432.26, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addCyl(M.trunk, -642.20, -0.20, -457.36, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -642.20, 1.60, -457.36, 0.70, 0.30, false); n++;
  addBox(M.trunk, -642.20, 0.40, -456.16, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, -642.20, 0.90, -457.16, 0.25, 0.25, 2.20, -0.50, false); n++;
  if (MED) { addBox(M.neonCyan, -642.20, 1.85, -457.36, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -637.80, -0.20, -457.36, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -637.80, 1.60, -457.36, 0.70, 0.30, false); n++;
  addBox(M.trunk, -637.80, 0.40, -456.16, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, -637.80, 0.90, -457.16, 0.25, 0.25, 2.20, 0.50, false); n++;
  if (MED) { addBox(M.neonCyan, -637.80, 1.85, -457.36, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -642.20, -0.20, -452.16, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -642.20, 1.60, -452.16, 0.70, 0.30, false); n++;
  addBox(M.trunk, -642.20, 0.40, -450.96, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -642.20, 1.85, -452.16, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -637.80, -0.20, -452.16, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -637.80, 1.60, -452.16, 0.70, 0.30, false); n++;
  addBox(M.trunk, -637.80, 0.40, -450.96, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -637.80, 1.85, -452.16, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -642.20, -0.20, -446.96, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -642.20, 1.60, -446.96, 0.70, 0.30, false); n++;
  addBox(M.trunk, -642.20, 0.40, -445.76, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, -642.20, 0.90, -446.76, 0.25, 0.25, 2.20, -0.50, false); n++;
  if (MED) { addBox(M.neonCyan, -642.20, 1.85, -446.96, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -637.80, -0.20, -446.96, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -637.80, 1.60, -446.96, 0.70, 0.30, false); n++;
  addBox(M.trunk, -637.80, 0.40, -445.76, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, -637.80, 0.90, -446.76, 0.25, 0.25, 2.20, 0.50, false); n++;
  if (MED) { addBox(M.neonCyan, -637.80, 1.85, -446.96, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -642.20, -0.20, -441.76, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -642.20, 1.60, -441.76, 0.70, 0.30, false); n++;
  addBox(M.trunk, -642.20, 0.40, -440.56, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -642.20, 1.85, -441.76, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -637.80, -0.20, -441.76, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -637.80, 1.60, -441.76, 0.70, 0.30, false); n++;
  addBox(M.trunk, -637.80, 0.40, -440.56, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -637.80, 1.85, -441.76, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -642.20, -0.20, -436.56, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -642.20, 1.60, -436.56, 0.70, 0.30, false); n++;
  addBox(M.trunk, -642.20, 0.40, -435.36, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, -642.20, 0.90, -436.36, 0.25, 0.25, 2.20, -0.50, false); n++;
  if (MED) { addBox(M.neonCyan, -642.20, 1.85, -436.56, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -637.80, -0.20, -436.56, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -637.80, 1.60, -436.56, 0.70, 0.30, false); n++;
  addBox(M.trunk, -637.80, 0.40, -435.36, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, -637.80, 0.90, -436.36, 0.25, 0.25, 2.20, 0.50, false); n++;
  if (MED) { addBox(M.neonCyan, -637.80, 1.85, -436.56, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -642.20, -0.20, -431.36, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -642.20, 1.60, -431.36, 0.70, 0.30, false); n++;
  addBox(M.trunk, -642.20, 0.40, -430.16, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -642.20, 1.85, -431.36, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -637.80, -0.20, -431.36, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -637.80, 1.60, -431.36, 0.70, 0.30, false); n++;
  addBox(M.trunk, -637.80, 0.40, -430.16, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -637.80, 1.85, -431.36, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, -641.60, 1.55, -456.36, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, -638.40, 1.55, -456.36, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -641.60, 1.75, -456.36, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, -641.60, 1.55, -452.96, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, -638.40, 1.55, -452.96, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -641.60, 1.75, -452.96, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, -641.60, 1.55, -449.56, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, -638.40, 1.55, -449.56, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -641.60, 1.75, -449.56, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, -641.60, 1.55, -446.16, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, -638.40, 1.55, -446.16, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -641.60, 1.75, -446.16, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, -641.60, 1.55, -442.76, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, -638.40, 1.55, -442.76, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -641.60, 1.75, -442.76, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, -641.60, 1.55, -439.36, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, -638.40, 1.55, -439.36, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -641.60, 1.75, -439.36, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, -641.60, 1.55, -435.96, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, -638.40, 1.55, -435.96, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -641.60, 1.75, -435.96, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, -641.60, 1.55, -432.56, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, -638.40, 1.55, -432.56, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -641.60, 1.75, -432.56, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.marbleDark, -642.20, 0.60, -452.36, 0.40, 1.60, 2.00, 0.00, false); n++;
  addBox(M.marbleDark, -642.20, 0.60, -438.36, 0.40, 1.60, 2.00, 0.00, false); n++;
  addBox(M.marbleDark, -637.80, 0.60, -452.36, 0.40, 1.60, 2.00, 0.00, false); n++;
  addBox(M.marbleDark, -637.80, 0.60, -438.36, 0.40, 1.60, 2.00, 0.00, false); n++;
  addCyl(M.steel, -638.30, 1.80, -455.36, 0.40, 1.00, false); n++;
  addCyl(M.steel, -638.30, 3.60, -455.36, 0.22, 3.80, false); n++;
  addBox(M.marbleDark, -638.30, 5.60, -455.36, 0.60, 0.30, 0.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -638.30, 5.30, -455.36, 0.38, 0.38, 0.38)); n++; }
  if (MED) { addBox(M.marble, -638.30, 2.20, -455.36, 0.34, 0.90, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -641.70, 1.80, -448.36, 0.40, 1.00, false); n++;
  addCyl(M.steel, -641.70, 3.60, -448.36, 0.22, 3.80, false); n++;
  addBox(M.marbleDark, -641.70, 5.60, -448.36, 0.60, 0.30, 0.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -641.70, 5.30, -448.36, 0.38, 0.38, 0.38)); n++; }
  if (MED) { addBox(M.marble, -641.70, 2.20, -448.36, 0.34, 0.90, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -638.30, 1.80, -441.36, 0.40, 1.00, false); n++;
  addCyl(M.steel, -638.30, 3.60, -441.36, 0.22, 3.80, false); n++;
  addBox(M.marbleDark, -638.30, 5.60, -441.36, 0.60, 0.30, 0.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -638.30, 5.30, -441.36, 0.38, 0.38, 0.38)); n++; }
  if (MED) { addBox(M.marble, -638.30, 2.20, -441.36, 0.34, 0.90, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -641.70, 1.80, -434.36, 0.40, 1.00, false); n++;
  addCyl(M.steel, -641.70, 3.60, -434.36, 0.22, 3.80, false); n++;
  addBox(M.marbleDark, -641.70, 5.60, -434.36, 0.60, 0.30, 0.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -641.70, 5.30, -434.36, 0.38, 0.38, 0.38)); n++; }
  if (MED) { addBox(M.marble, -641.70, 2.20, -434.36, 0.34, 0.90, 0.34, 0.00, false); n++; }
  addBox(M.cobble, -640.00, 1.25, -461.86, 3.40, 0.20, 5.00, 0.00, false); n++;
  addBox(M.steel, -641.60, 2.00, -461.86, 0.15, 1.20, 5.00, 0.00, false); n++;
  if (MED) { addBox(M.steel, -641.60, 2.60, -461.86, 0.12, 0.12, 5.00, 0.00, false); n++; }
  addBox(M.steel, -638.40, 2.00, -461.86, 0.15, 1.20, 5.00, 0.00, false); n++;
  if (MED) { addBox(M.steel, -638.40, 2.60, -461.86, 0.12, 0.12, 5.00, 0.00, false); n++; }
  addBox(M.concrete, -632.50, 0.60, -464.36, 5.00, 1.20, 4.00, 0.00, false); n++;
  addBox(M.brickNeo, -632.50, 2.20, -466.21, 5.00, 2.00, 0.30, 0.00, false); n++;
  addBox(M.brickNeo, -632.50, 2.20, -462.51, 5.00, 2.00, 0.30, 0.00, false); n++;
  addBox(M.brickNeo, -634.85, 2.20, -464.36, 0.30, 2.00, 4.00, 0.00, false); n++;
  addBox(M.brickNeo, -630.15, 2.20, -464.36, 0.30, 2.00, 4.00, 0.00, false); n++;
  addBox(M.marbleDark, -632.50, 3.40, -464.36, 5.40, 0.35, 4.40, 0.00, false); n++;
  if (MED) { addBox(M.marble, -632.50, 3.65, -464.36, 5.60, 0.20, 4.60, 0.00, false); n++; }
  addBox(M.marbleDark, -632.50, 2.20, -466.04, 1.40, 1.80, 0.15, 0.00, false); n++;
  addBox(M.glassDark, -633.40, 2.40, -462.51, 1.00, 0.90, 0.12, 0.00, false); n++;
  addBox(M.glassDark, -631.60, 2.40, -462.51, 1.00, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.steel, -633.85, 2.40, -462.50, 0.12, 0.90, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -632.95, 2.40, -462.50, 0.12, 0.90, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -632.05, 2.40, -462.50, 0.12, 0.90, 0.10, 0.00, false); n++; }
  addBox(M.marbleDark, -632.50, 3.00, -462.36, 3.40, 0.80, 0.20, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonCyan, -632.50, 3.00, -462.24, 3.00, 0.16, 0.06, 0.00, false)); n++; }
  addAABBCollider(-632.50, 1.80, -464.36, 5.00, 3.00, 4.00); n++;
  addBox(M.steel, -644.50, 1.90, -464.36, 0.18, 1.10, 0.18, 0.00, false); n++;
  addBox(M.neonOrange, -644.50, 2.55, -464.36, 0.50, 0.50, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -644.50, 2.20, -464.36, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addBox(M.steel, -645.90, 1.90, -464.36, 0.18, 1.10, 0.18, 0.00, false); n++;
  addBox(M.neonOrange, -645.90, 2.55, -464.36, 0.50, 0.50, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -645.90, 2.20, -464.36, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addBox(M.steel, -643.00, 1.70, -467.56, 1.20, 0.80, 0.80, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -643.00, 2.15, -467.56, 1.30, 0.12, 0.90, 0.00, false); n++; }
  addBox(M.steel, -640.00, 1.70, -467.56, 1.20, 0.80, 0.80, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -640.00, 2.15, -467.56, 1.30, 0.12, 0.90, 0.00, false); n++; }
  addBox(M.steel, -637.00, 1.70, -467.56, 1.20, 0.80, 0.80, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -637.00, 2.15, -467.56, 1.30, 0.12, 0.90, 0.00, false); n++; }
  addBox(M.marbleDark, -640.00, 2.60, -460.16, 2.60, 1.00, 0.25, 0.00, false); n++;
  addBox(M.steel, -641.20, 1.80, -460.16, 0.18, 1.60, 0.18, 0.00, false); n++;
  addBox(M.steel, -638.80, 1.80, -460.16, 0.18, 1.60, 0.18, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -640.00, 2.60, -460.01, 2.20, 0.15, 0.06, 0.00, false)); n++; }
  stats.marinas++; stats.docks+=2;
  // georgetown-river marina pier mx=-140 shore -445.89 dir -1
  addSurfaceBox(-140.00, 1.35, -460.89, 4.40, 0.30, 30.00, 0.00); n++;
  addBox(M.trunk, -142.00, 1.10, -460.89, 0.40, 0.40, 30.00, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -142.00, 1.42, -460.89, 0.50, 0.15, 30.00, 0.00, false); n++; }
  addBox(M.trunk, -138.00, 1.10, -460.89, 0.40, 0.40, 30.00, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -138.00, 1.42, -460.89, 0.50, 0.15, 30.00, 0.00, false); n++; }
  addBox(M.cobble, -140.00, 1.32, -447.89, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -140.00, 1.40, -447.89, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, -140.00, 1.32, -450.79, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -140.00, 1.40, -450.79, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, -140.00, 1.32, -453.69, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -140.00, 1.40, -453.69, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, -140.00, 1.32, -456.59, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -140.00, 1.40, -456.59, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, -140.00, 1.32, -459.49, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -140.00, 1.40, -459.49, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, -140.00, 1.32, -462.39, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -140.00, 1.40, -462.39, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, -140.00, 1.32, -465.29, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -140.00, 1.40, -465.29, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, -140.00, 1.32, -468.19, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -140.00, 1.40, -468.19, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, -140.00, 1.32, -471.09, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -140.00, 1.40, -471.09, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, -140.00, 1.32, -473.99, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, -140.00, 1.40, -473.99, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addCyl(M.trunk, -142.20, -0.20, -448.89, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -142.20, 1.60, -448.89, 0.70, 0.30, false); n++;
  addBox(M.trunk, -142.20, 0.40, -450.09, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, -142.20, 0.90, -449.09, 0.25, 0.25, 2.20, -0.50, false); n++;
  if (MED) { addBox(M.neonCyan, -142.20, 1.85, -448.89, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -137.80, -0.20, -448.89, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -137.80, 1.60, -448.89, 0.70, 0.30, false); n++;
  addBox(M.trunk, -137.80, 0.40, -450.09, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, -137.80, 0.90, -449.09, 0.25, 0.25, 2.20, 0.50, false); n++;
  if (MED) { addBox(M.neonCyan, -137.80, 1.85, -448.89, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -142.20, -0.20, -454.09, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -142.20, 1.60, -454.09, 0.70, 0.30, false); n++;
  addBox(M.trunk, -142.20, 0.40, -455.29, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -142.20, 1.85, -454.09, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -137.80, -0.20, -454.09, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -137.80, 1.60, -454.09, 0.70, 0.30, false); n++;
  addBox(M.trunk, -137.80, 0.40, -455.29, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -137.80, 1.85, -454.09, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -142.20, -0.20, -459.29, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -142.20, 1.60, -459.29, 0.70, 0.30, false); n++;
  addBox(M.trunk, -142.20, 0.40, -460.49, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, -142.20, 0.90, -459.49, 0.25, 0.25, 2.20, -0.50, false); n++;
  if (MED) { addBox(M.neonCyan, -142.20, 1.85, -459.29, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -137.80, -0.20, -459.29, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -137.80, 1.60, -459.29, 0.70, 0.30, false); n++;
  addBox(M.trunk, -137.80, 0.40, -460.49, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, -137.80, 0.90, -459.49, 0.25, 0.25, 2.20, 0.50, false); n++;
  if (MED) { addBox(M.neonCyan, -137.80, 1.85, -459.29, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -142.20, -0.20, -464.49, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -142.20, 1.60, -464.49, 0.70, 0.30, false); n++;
  addBox(M.trunk, -142.20, 0.40, -465.69, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -142.20, 1.85, -464.49, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -137.80, -0.20, -464.49, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -137.80, 1.60, -464.49, 0.70, 0.30, false); n++;
  addBox(M.trunk, -137.80, 0.40, -465.69, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -137.80, 1.85, -464.49, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -142.20, -0.20, -469.69, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -142.20, 1.60, -469.69, 0.70, 0.30, false); n++;
  addBox(M.trunk, -142.20, 0.40, -470.89, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, -142.20, 0.90, -469.89, 0.25, 0.25, 2.20, -0.50, false); n++;
  if (MED) { addBox(M.neonCyan, -142.20, 1.85, -469.69, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -137.80, -0.20, -469.69, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -137.80, 1.60, -469.69, 0.70, 0.30, false); n++;
  addBox(M.trunk, -137.80, 0.40, -470.89, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, -137.80, 0.90, -469.89, 0.25, 0.25, 2.20, 0.50, false); n++;
  if (MED) { addBox(M.neonCyan, -137.80, 1.85, -469.69, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -142.20, -0.20, -474.89, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -142.20, 1.60, -474.89, 0.70, 0.30, false); n++;
  addBox(M.trunk, -142.20, 0.40, -476.09, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -142.20, 1.85, -474.89, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, -137.80, -0.20, -474.89, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, -137.80, 1.60, -474.89, 0.70, 0.30, false); n++;
  addBox(M.trunk, -137.80, 0.40, -476.09, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, -137.80, 1.85, -474.89, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, -141.60, 1.55, -449.89, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, -138.40, 1.55, -449.89, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -141.60, 1.75, -449.89, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, -141.60, 1.55, -453.29, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, -138.40, 1.55, -453.29, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -141.60, 1.75, -453.29, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, -141.60, 1.55, -456.69, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, -138.40, 1.55, -456.69, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -141.60, 1.75, -456.69, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, -141.60, 1.55, -460.09, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, -138.40, 1.55, -460.09, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -141.60, 1.75, -460.09, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, -141.60, 1.55, -463.49, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, -138.40, 1.55, -463.49, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -141.60, 1.75, -463.49, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, -141.60, 1.55, -466.89, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, -138.40, 1.55, -466.89, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -141.60, 1.75, -466.89, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, -141.60, 1.55, -470.29, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, -138.40, 1.55, -470.29, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -141.60, 1.75, -470.29, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, -141.60, 1.55, -473.69, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, -138.40, 1.55, -473.69, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -141.60, 1.75, -473.69, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.marbleDark, -142.20, 0.60, -453.89, 0.40, 1.60, 2.00, 0.00, false); n++;
  addBox(M.marbleDark, -142.20, 0.60, -467.89, 0.40, 1.60, 2.00, 0.00, false); n++;
  addBox(M.marbleDark, -137.80, 0.60, -453.89, 0.40, 1.60, 2.00, 0.00, false); n++;
  addBox(M.marbleDark, -137.80, 0.60, -467.89, 0.40, 1.60, 2.00, 0.00, false); n++;
  addCyl(M.steel, -138.30, 1.80, -450.89, 0.40, 1.00, false); n++;
  addCyl(M.steel, -138.30, 3.60, -450.89, 0.22, 3.80, false); n++;
  addBox(M.marbleDark, -138.30, 5.60, -450.89, 0.60, 0.30, 0.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -138.30, 5.30, -450.89, 0.38, 0.38, 0.38)); n++; }
  if (MED) { addBox(M.marble, -138.30, 2.20, -450.89, 0.34, 0.90, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -141.70, 1.80, -457.89, 0.40, 1.00, false); n++;
  addCyl(M.steel, -141.70, 3.60, -457.89, 0.22, 3.80, false); n++;
  addBox(M.marbleDark, -141.70, 5.60, -457.89, 0.60, 0.30, 0.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -141.70, 5.30, -457.89, 0.38, 0.38, 0.38)); n++; }
  if (MED) { addBox(M.marble, -141.70, 2.20, -457.89, 0.34, 0.90, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -138.30, 1.80, -464.89, 0.40, 1.00, false); n++;
  addCyl(M.steel, -138.30, 3.60, -464.89, 0.22, 3.80, false); n++;
  addBox(M.marbleDark, -138.30, 5.60, -464.89, 0.60, 0.30, 0.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -138.30, 5.30, -464.89, 0.38, 0.38, 0.38)); n++; }
  if (MED) { addBox(M.marble, -138.30, 2.20, -464.89, 0.34, 0.90, 0.34, 0.00, false); n++; }
  addCyl(M.steel, -141.70, 1.80, -471.89, 0.40, 1.00, false); n++;
  addCyl(M.steel, -141.70, 3.60, -471.89, 0.22, 3.80, false); n++;
  addBox(M.marbleDark, -141.70, 5.60, -471.89, 0.60, 0.30, 0.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -141.70, 5.30, -471.89, 0.38, 0.38, 0.38)); n++; }
  if (MED) { addBox(M.marble, -141.70, 2.20, -471.89, 0.34, 0.90, 0.34, 0.00, false); n++; }
  addBox(M.cobble, -140.00, 1.25, -444.39, 3.40, 0.20, 5.00, 0.00, false); n++;
  addBox(M.steel, -141.60, 2.00, -444.39, 0.15, 1.20, 5.00, 0.00, false); n++;
  if (MED) { addBox(M.steel, -141.60, 2.60, -444.39, 0.12, 0.12, 5.00, 0.00, false); n++; }
  addBox(M.steel, -138.40, 2.00, -444.39, 0.15, 1.20, 5.00, 0.00, false); n++;
  if (MED) { addBox(M.steel, -138.40, 2.60, -444.39, 0.12, 0.12, 5.00, 0.00, false); n++; }
  addBox(M.concrete, -132.50, 0.60, -441.89, 5.00, 1.20, 4.00, 0.00, false); n++;
  addBox(M.brickNeo, -132.50, 2.20, -443.74, 5.00, 2.00, 0.30, 0.00, false); n++;
  addBox(M.brickNeo, -132.50, 2.20, -440.04, 5.00, 2.00, 0.30, 0.00, false); n++;
  addBox(M.brickNeo, -134.85, 2.20, -441.89, 0.30, 2.00, 4.00, 0.00, false); n++;
  addBox(M.brickNeo, -130.15, 2.20, -441.89, 0.30, 2.00, 4.00, 0.00, false); n++;
  addBox(M.marbleDark, -132.50, 3.40, -441.89, 5.40, 0.35, 4.40, 0.00, false); n++;
  if (MED) { addBox(M.marble, -132.50, 3.65, -441.89, 5.60, 0.20, 4.60, 0.00, false); n++; }
  addBox(M.marbleDark, -132.50, 2.20, -443.57, 1.40, 1.80, 0.15, 0.00, false); n++;
  addBox(M.glassDark, -133.40, 2.40, -440.04, 1.00, 0.90, 0.12, 0.00, false); n++;
  addBox(M.glassDark, -131.60, 2.40, -440.04, 1.00, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.steel, -133.85, 2.40, -440.03, 0.12, 0.90, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -132.95, 2.40, -440.03, 0.12, 0.90, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -132.05, 2.40, -440.03, 0.12, 0.90, 0.10, 0.00, false); n++; }
  addBox(M.marbleDark, -132.50, 3.00, -439.89, 3.40, 0.80, 0.20, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonCyan, -132.50, 3.00, -439.77, 3.00, 0.16, 0.06, 0.00, false)); n++; }
  addAABBCollider(-132.50, 1.80, -441.89, 5.00, 3.00, 4.00); n++;
  addBox(M.steel, -144.50, 1.90, -441.89, 0.18, 1.10, 0.18, 0.00, false); n++;
  addBox(M.neonOrange, -144.50, 2.55, -441.89, 0.50, 0.50, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -144.50, 2.20, -441.89, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addBox(M.steel, -145.90, 1.90, -441.89, 0.18, 1.10, 0.18, 0.00, false); n++;
  addBox(M.neonOrange, -145.90, 2.55, -441.89, 0.50, 0.50, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -145.90, 2.20, -441.89, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addBox(M.steel, -143.00, 1.70, -445.09, 1.20, 0.80, 0.80, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -143.00, 2.15, -445.09, 1.30, 0.12, 0.90, 0.00, false); n++; }
  addBox(M.steel, -140.00, 1.70, -445.09, 1.20, 0.80, 0.80, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -140.00, 2.15, -445.09, 1.30, 0.12, 0.90, 0.00, false); n++; }
  addBox(M.steel, -137.00, 1.70, -445.09, 1.20, 0.80, 0.80, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -137.00, 2.15, -445.09, 1.30, 0.12, 0.90, 0.00, false); n++; }
  addBox(M.marbleDark, -140.00, 2.60, -437.69, 2.60, 1.00, 0.25, 0.00, false); n++;
  addBox(M.steel, -141.20, 1.80, -437.69, 0.18, 1.60, 0.18, 0.00, false); n++;
  addBox(M.steel, -138.80, 1.80, -437.69, 0.18, 1.60, 0.18, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -140.00, 2.60, -437.54, 2.20, 0.15, 0.06, 0.00, false)); n++; }
  stats.marinas++; stats.docks+=2;
  // wharf marina pier mx=180 shore -510.80 dir 1
  addSurfaceBox(180.00, 1.35, -495.80, 4.40, 0.30, 30.00, 0.00); n++;
  addBox(M.trunk, 178.00, 1.10, -495.80, 0.40, 0.40, 30.00, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 178.00, 1.42, -495.80, 0.50, 0.15, 30.00, 0.00, false); n++; }
  addBox(M.trunk, 182.00, 1.10, -495.80, 0.40, 0.40, 30.00, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 182.00, 1.42, -495.80, 0.50, 0.15, 30.00, 0.00, false); n++; }
  addBox(M.cobble, 180.00, 1.32, -508.80, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 180.00, 1.40, -508.80, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, 180.00, 1.32, -505.90, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 180.00, 1.40, -505.90, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, 180.00, 1.32, -503.00, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 180.00, 1.40, -503.00, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, 180.00, 1.32, -500.10, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 180.00, 1.40, -500.10, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, 180.00, 1.32, -497.20, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 180.00, 1.40, -497.20, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, 180.00, 1.32, -494.30, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 180.00, 1.40, -494.30, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, 180.00, 1.32, -491.40, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 180.00, 1.40, -491.40, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, 180.00, 1.32, -488.50, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 180.00, 1.40, -488.50, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, 180.00, 1.32, -485.60, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 180.00, 1.40, -485.60, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, 180.00, 1.32, -482.70, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 180.00, 1.40, -482.70, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addCyl(M.trunk, 177.80, -0.20, -507.80, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 177.80, 1.60, -507.80, 0.70, 0.30, false); n++;
  addBox(M.trunk, 177.80, 0.40, -506.60, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, 177.80, 0.90, -507.60, 0.25, 0.25, 2.20, -0.50, false); n++;
  if (MED) { addBox(M.neonCyan, 177.80, 1.85, -507.80, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 182.20, -0.20, -507.80, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 182.20, 1.60, -507.80, 0.70, 0.30, false); n++;
  addBox(M.trunk, 182.20, 0.40, -506.60, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, 182.20, 0.90, -507.60, 0.25, 0.25, 2.20, 0.50, false); n++;
  if (MED) { addBox(M.neonCyan, 182.20, 1.85, -507.80, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 177.80, -0.20, -502.60, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 177.80, 1.60, -502.60, 0.70, 0.30, false); n++;
  addBox(M.trunk, 177.80, 0.40, -501.40, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 177.80, 1.85, -502.60, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 182.20, -0.20, -502.60, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 182.20, 1.60, -502.60, 0.70, 0.30, false); n++;
  addBox(M.trunk, 182.20, 0.40, -501.40, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 182.20, 1.85, -502.60, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 177.80, -0.20, -497.40, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 177.80, 1.60, -497.40, 0.70, 0.30, false); n++;
  addBox(M.trunk, 177.80, 0.40, -496.20, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, 177.80, 0.90, -497.20, 0.25, 0.25, 2.20, -0.50, false); n++;
  if (MED) { addBox(M.neonCyan, 177.80, 1.85, -497.40, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 182.20, -0.20, -497.40, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 182.20, 1.60, -497.40, 0.70, 0.30, false); n++;
  addBox(M.trunk, 182.20, 0.40, -496.20, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, 182.20, 0.90, -497.20, 0.25, 0.25, 2.20, 0.50, false); n++;
  if (MED) { addBox(M.neonCyan, 182.20, 1.85, -497.40, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 177.80, -0.20, -492.20, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 177.80, 1.60, -492.20, 0.70, 0.30, false); n++;
  addBox(M.trunk, 177.80, 0.40, -491.00, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 177.80, 1.85, -492.20, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 182.20, -0.20, -492.20, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 182.20, 1.60, -492.20, 0.70, 0.30, false); n++;
  addBox(M.trunk, 182.20, 0.40, -491.00, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 182.20, 1.85, -492.20, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 177.80, -0.20, -487.00, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 177.80, 1.60, -487.00, 0.70, 0.30, false); n++;
  addBox(M.trunk, 177.80, 0.40, -485.80, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, 177.80, 0.90, -486.80, 0.25, 0.25, 2.20, -0.50, false); n++;
  if (MED) { addBox(M.neonCyan, 177.80, 1.85, -487.00, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 182.20, -0.20, -487.00, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 182.20, 1.60, -487.00, 0.70, 0.30, false); n++;
  addBox(M.trunk, 182.20, 0.40, -485.80, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, 182.20, 0.90, -486.80, 0.25, 0.25, 2.20, 0.50, false); n++;
  if (MED) { addBox(M.neonCyan, 182.20, 1.85, -487.00, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 177.80, -0.20, -481.80, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 177.80, 1.60, -481.80, 0.70, 0.30, false); n++;
  addBox(M.trunk, 177.80, 0.40, -480.60, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 177.80, 1.85, -481.80, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 182.20, -0.20, -481.80, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 182.20, 1.60, -481.80, 0.70, 0.30, false); n++;
  addBox(M.trunk, 182.20, 0.40, -480.60, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 182.20, 1.85, -481.80, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, 178.40, 1.55, -506.80, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, 181.60, 1.55, -506.80, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 178.40, 1.75, -506.80, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, 178.40, 1.55, -503.40, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, 181.60, 1.55, -503.40, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 178.40, 1.75, -503.40, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, 178.40, 1.55, -500.00, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, 181.60, 1.55, -500.00, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 178.40, 1.75, -500.00, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, 178.40, 1.55, -496.60, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, 181.60, 1.55, -496.60, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 178.40, 1.75, -496.60, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, 178.40, 1.55, -493.20, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, 181.60, 1.55, -493.20, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 178.40, 1.75, -493.20, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, 178.40, 1.55, -489.80, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, 181.60, 1.55, -489.80, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 178.40, 1.75, -489.80, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, 178.40, 1.55, -486.40, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, 181.60, 1.55, -486.40, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 178.40, 1.75, -486.40, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, 178.40, 1.55, -483.00, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, 181.60, 1.55, -483.00, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 178.40, 1.75, -483.00, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.marbleDark, 177.80, 0.60, -502.80, 0.40, 1.60, 2.00, 0.00, false); n++;
  addBox(M.marbleDark, 177.80, 0.60, -488.80, 0.40, 1.60, 2.00, 0.00, false); n++;
  addBox(M.marbleDark, 182.20, 0.60, -502.80, 0.40, 1.60, 2.00, 0.00, false); n++;
  addBox(M.marbleDark, 182.20, 0.60, -488.80, 0.40, 1.60, 2.00, 0.00, false); n++;
  addCyl(M.steel, 181.70, 1.80, -505.80, 0.40, 1.00, false); n++;
  addCyl(M.steel, 181.70, 3.60, -505.80, 0.22, 3.80, false); n++;
  addBox(M.marbleDark, 181.70, 5.60, -505.80, 0.60, 0.30, 0.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 181.70, 5.30, -505.80, 0.38, 0.38, 0.38)); n++; }
  if (MED) { addBox(M.marble, 181.70, 2.20, -505.80, 0.34, 0.90, 0.34, 0.00, false); n++; }
  addCyl(M.steel, 178.30, 1.80, -498.80, 0.40, 1.00, false); n++;
  addCyl(M.steel, 178.30, 3.60, -498.80, 0.22, 3.80, false); n++;
  addBox(M.marbleDark, 178.30, 5.60, -498.80, 0.60, 0.30, 0.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 178.30, 5.30, -498.80, 0.38, 0.38, 0.38)); n++; }
  if (MED) { addBox(M.marble, 178.30, 2.20, -498.80, 0.34, 0.90, 0.34, 0.00, false); n++; }
  addCyl(M.steel, 181.70, 1.80, -491.80, 0.40, 1.00, false); n++;
  addCyl(M.steel, 181.70, 3.60, -491.80, 0.22, 3.80, false); n++;
  addBox(M.marbleDark, 181.70, 5.60, -491.80, 0.60, 0.30, 0.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 181.70, 5.30, -491.80, 0.38, 0.38, 0.38)); n++; }
  if (MED) { addBox(M.marble, 181.70, 2.20, -491.80, 0.34, 0.90, 0.34, 0.00, false); n++; }
  addCyl(M.steel, 178.30, 1.80, -484.80, 0.40, 1.00, false); n++;
  addCyl(M.steel, 178.30, 3.60, -484.80, 0.22, 3.80, false); n++;
  addBox(M.marbleDark, 178.30, 5.60, -484.80, 0.60, 0.30, 0.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 178.30, 5.30, -484.80, 0.38, 0.38, 0.38)); n++; }
  if (MED) { addBox(M.marble, 178.30, 2.20, -484.80, 0.34, 0.90, 0.34, 0.00, false); n++; }
  addBox(M.cobble, 180.00, 1.25, -512.30, 3.40, 0.20, 5.00, 0.00, false); n++;
  addBox(M.steel, 178.40, 2.00, -512.30, 0.15, 1.20, 5.00, 0.00, false); n++;
  if (MED) { addBox(M.steel, 178.40, 2.60, -512.30, 0.12, 0.12, 5.00, 0.00, false); n++; }
  addBox(M.steel, 181.60, 2.00, -512.30, 0.15, 1.20, 5.00, 0.00, false); n++;
  if (MED) { addBox(M.steel, 181.60, 2.60, -512.30, 0.12, 0.12, 5.00, 0.00, false); n++; }
  addBox(M.concrete, 187.50, 0.60, -514.80, 5.00, 1.20, 4.00, 0.00, false); n++;
  addBox(M.brickNeo, 187.50, 2.20, -516.65, 5.00, 2.00, 0.30, 0.00, false); n++;
  addBox(M.brickNeo, 187.50, 2.20, -512.95, 5.00, 2.00, 0.30, 0.00, false); n++;
  addBox(M.brickNeo, 185.15, 2.20, -514.80, 0.30, 2.00, 4.00, 0.00, false); n++;
  addBox(M.brickNeo, 189.85, 2.20, -514.80, 0.30, 2.00, 4.00, 0.00, false); n++;
  addBox(M.marbleDark, 187.50, 3.40, -514.80, 5.40, 0.35, 4.40, 0.00, false); n++;
  if (MED) { addBox(M.marble, 187.50, 3.65, -514.80, 5.60, 0.20, 4.60, 0.00, false); n++; }
  addBox(M.marbleDark, 187.50, 2.20, -516.48, 1.40, 1.80, 0.15, 0.00, false); n++;
  addBox(M.glassDark, 186.60, 2.40, -512.95, 1.00, 0.90, 0.12, 0.00, false); n++;
  addBox(M.glassDark, 188.40, 2.40, -512.95, 1.00, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.steel, 186.15, 2.40, -512.94, 0.12, 0.90, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, 187.05, 2.40, -512.94, 0.12, 0.90, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, 187.95, 2.40, -512.94, 0.12, 0.90, 0.10, 0.00, false); n++; }
  addBox(M.marbleDark, 187.50, 3.00, -512.80, 3.40, 0.80, 0.20, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonCyan, 187.50, 3.00, -512.68, 3.00, 0.16, 0.06, 0.00, false)); n++; }
  addAABBCollider(187.50, 1.80, -514.80, 5.00, 3.00, 4.00); n++;
  addBox(M.steel, 175.50, 1.90, -514.80, 0.18, 1.10, 0.18, 0.00, false); n++;
  addBox(M.neonOrange, 175.50, 2.55, -514.80, 0.50, 0.50, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 175.50, 2.20, -514.80, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addBox(M.steel, 174.10, 1.90, -514.80, 0.18, 1.10, 0.18, 0.00, false); n++;
  addBox(M.neonOrange, 174.10, 2.55, -514.80, 0.50, 0.50, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 174.10, 2.20, -514.80, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addBox(M.steel, 177.00, 1.70, -518.00, 1.20, 0.80, 0.80, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 177.00, 2.15, -518.00, 1.30, 0.12, 0.90, 0.00, false); n++; }
  addBox(M.steel, 180.00, 1.70, -518.00, 1.20, 0.80, 0.80, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 180.00, 2.15, -518.00, 1.30, 0.12, 0.90, 0.00, false); n++; }
  addBox(M.steel, 183.00, 1.70, -518.00, 1.20, 0.80, 0.80, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 183.00, 2.15, -518.00, 1.30, 0.12, 0.90, 0.00, false); n++; }
  addBox(M.marbleDark, 180.00, 2.60, -510.60, 2.60, 1.00, 0.25, 0.00, false); n++;
  addBox(M.steel, 178.80, 1.80, -510.60, 0.18, 1.60, 0.18, 0.00, false); n++;
  addBox(M.steel, 181.20, 1.80, -510.60, 0.18, 1.60, 0.18, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 180.00, 2.60, -510.45, 2.20, 0.15, 0.06, 0.00, false)); n++; }
  stats.marinas++; stats.docks+=2;
  // navy-yard marina pier mx=560 shore -345.18 dir -1
  addSurfaceBox(560.00, 1.35, -360.18, 4.40, 0.30, 30.00, 0.00); n++;
  addBox(M.trunk, 558.00, 1.10, -360.18, 0.40, 0.40, 30.00, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 558.00, 1.42, -360.18, 0.50, 0.15, 30.00, 0.00, false); n++; }
  addBox(M.trunk, 562.00, 1.10, -360.18, 0.40, 0.40, 30.00, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 562.00, 1.42, -360.18, 0.50, 0.15, 30.00, 0.00, false); n++; }
  addBox(M.cobble, 560.00, 1.32, -347.18, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 560.00, 1.40, -347.18, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, 560.00, 1.32, -350.08, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 560.00, 1.40, -350.08, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, 560.00, 1.32, -352.98, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 560.00, 1.40, -352.98, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, 560.00, 1.32, -355.88, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 560.00, 1.40, -355.88, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, 560.00, 1.32, -358.78, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 560.00, 1.40, -358.78, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, 560.00, 1.32, -361.68, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 560.00, 1.40, -361.68, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, 560.00, 1.32, -364.58, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 560.00, 1.40, -364.58, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, 560.00, 1.32, -367.48, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 560.00, 1.40, -367.48, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, 560.00, 1.32, -370.38, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 560.00, 1.40, -370.38, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addBox(M.cobble, 560.00, 1.32, -373.28, 4.00, 0.12, 2.50, 0.00, false); n++;
  if (MED) { addBox(M.sidewalk, 560.00, 1.40, -373.28, 4.00, 0.06, 0.30, 0.00, false); n++; }
  addCyl(M.trunk, 557.80, -0.20, -348.18, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 557.80, 1.60, -348.18, 0.70, 0.30, false); n++;
  addBox(M.trunk, 557.80, 0.40, -349.38, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, 557.80, 0.90, -348.38, 0.25, 0.25, 2.20, -0.50, false); n++;
  if (MED) { addBox(M.neonCyan, 557.80, 1.85, -348.18, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 562.20, -0.20, -348.18, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 562.20, 1.60, -348.18, 0.70, 0.30, false); n++;
  addBox(M.trunk, 562.20, 0.40, -349.38, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, 562.20, 0.90, -348.38, 0.25, 0.25, 2.20, 0.50, false); n++;
  if (MED) { addBox(M.neonCyan, 562.20, 1.85, -348.18, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 557.80, -0.20, -353.38, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 557.80, 1.60, -353.38, 0.70, 0.30, false); n++;
  addBox(M.trunk, 557.80, 0.40, -354.58, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 557.80, 1.85, -353.38, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 562.20, -0.20, -353.38, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 562.20, 1.60, -353.38, 0.70, 0.30, false); n++;
  addBox(M.trunk, 562.20, 0.40, -354.58, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 562.20, 1.85, -353.38, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 557.80, -0.20, -358.58, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 557.80, 1.60, -358.58, 0.70, 0.30, false); n++;
  addBox(M.trunk, 557.80, 0.40, -359.78, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, 557.80, 0.90, -358.78, 0.25, 0.25, 2.20, -0.50, false); n++;
  if (MED) { addBox(M.neonCyan, 557.80, 1.85, -358.58, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 562.20, -0.20, -358.58, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 562.20, 1.60, -358.58, 0.70, 0.30, false); n++;
  addBox(M.trunk, 562.20, 0.40, -359.78, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, 562.20, 0.90, -358.78, 0.25, 0.25, 2.20, 0.50, false); n++;
  if (MED) { addBox(M.neonCyan, 562.20, 1.85, -358.58, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 557.80, -0.20, -363.78, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 557.80, 1.60, -363.78, 0.70, 0.30, false); n++;
  addBox(M.trunk, 557.80, 0.40, -364.98, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 557.80, 1.85, -363.78, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 562.20, -0.20, -363.78, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 562.20, 1.60, -363.78, 0.70, 0.30, false); n++;
  addBox(M.trunk, 562.20, 0.40, -364.98, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 562.20, 1.85, -363.78, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 557.80, -0.20, -368.98, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 557.80, 1.60, -368.98, 0.70, 0.30, false); n++;
  addBox(M.trunk, 557.80, 0.40, -370.18, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, 557.80, 0.90, -369.18, 0.25, 0.25, 2.20, -0.50, false); n++;
  if (MED) { addBox(M.neonCyan, 557.80, 1.85, -368.98, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 562.20, -0.20, -368.98, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 562.20, 1.60, -368.98, 0.70, 0.30, false); n++;
  addBox(M.trunk, 562.20, 0.40, -370.18, 0.30, 0.30, 2.60, 0.00, false); n++;
  addBox(M.trunk, 562.20, 0.90, -369.18, 0.25, 0.25, 2.20, 0.50, false); n++;
  if (MED) { addBox(M.neonCyan, 562.20, 1.85, -368.98, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 557.80, -0.20, -374.18, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 557.80, 1.60, -374.18, 0.70, 0.30, false); n++;
  addBox(M.trunk, 557.80, 0.40, -375.38, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 557.80, 1.85, -374.18, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addCyl(M.trunk, 562.20, -0.20, -374.18, 0.55, 3.40, false); n++;
  addCyl(M.marbleDark, 562.20, 1.60, -374.18, 0.70, 0.30, false); n++;
  addBox(M.trunk, 562.20, 0.40, -375.38, 0.30, 0.30, 2.60, 0.00, false); n++;
  if (MED) { addBox(M.neonCyan, 562.20, 1.85, -374.18, 0.20, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, 558.40, 1.55, -349.18, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, 561.60, 1.55, -349.18, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 558.40, 1.75, -349.18, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, 558.40, 1.55, -352.58, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, 561.60, 1.55, -352.58, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 558.40, 1.75, -352.58, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, 558.40, 1.55, -355.98, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, 561.60, 1.55, -355.98, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 558.40, 1.75, -355.98, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, 558.40, 1.55, -359.38, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, 561.60, 1.55, -359.38, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 558.40, 1.75, -359.38, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, 558.40, 1.55, -362.78, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, 561.60, 1.55, -362.78, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 558.40, 1.75, -362.78, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, 558.40, 1.55, -366.18, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, 561.60, 1.55, -366.18, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 558.40, 1.75, -366.18, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, 558.40, 1.55, -369.58, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, 561.60, 1.55, -369.58, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 558.40, 1.75, -369.58, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.steel, 558.40, 1.55, -372.98, 0.50, 0.25, 0.30, 0.00, false); n++;
  addBox(M.steel, 561.60, 1.55, -372.98, 0.50, 0.25, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 558.40, 1.75, -372.98, 0.30, 0.12, 0.20, 0.00, false); n++; }
  addBox(M.marbleDark, 557.80, 0.60, -353.18, 0.40, 1.60, 2.00, 0.00, false); n++;
  addBox(M.marbleDark, 557.80, 0.60, -367.18, 0.40, 1.60, 2.00, 0.00, false); n++;
  addBox(M.marbleDark, 562.20, 0.60, -353.18, 0.40, 1.60, 2.00, 0.00, false); n++;
  addBox(M.marbleDark, 562.20, 0.60, -367.18, 0.40, 1.60, 2.00, 0.00, false); n++;
  addCyl(M.steel, 561.70, 1.80, -350.18, 0.40, 1.00, false); n++;
  addCyl(M.steel, 561.70, 3.60, -350.18, 0.22, 3.80, false); n++;
  addBox(M.marbleDark, 561.70, 5.60, -350.18, 0.60, 0.30, 0.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 561.70, 5.30, -350.18, 0.38, 0.38, 0.38)); n++; }
  if (MED) { addBox(M.marble, 561.70, 2.20, -350.18, 0.34, 0.90, 0.34, 0.00, false); n++; }
  addCyl(M.steel, 558.30, 1.80, -357.18, 0.40, 1.00, false); n++;
  addCyl(M.steel, 558.30, 3.60, -357.18, 0.22, 3.80, false); n++;
  addBox(M.marbleDark, 558.30, 5.60, -357.18, 0.60, 0.30, 0.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 558.30, 5.30, -357.18, 0.38, 0.38, 0.38)); n++; }
  if (MED) { addBox(M.marble, 558.30, 2.20, -357.18, 0.34, 0.90, 0.34, 0.00, false); n++; }
  addCyl(M.steel, 561.70, 1.80, -364.18, 0.40, 1.00, false); n++;
  addCyl(M.steel, 561.70, 3.60, -364.18, 0.22, 3.80, false); n++;
  addBox(M.marbleDark, 561.70, 5.60, -364.18, 0.60, 0.30, 0.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 561.70, 5.30, -364.18, 0.38, 0.38, 0.38)); n++; }
  if (MED) { addBox(M.marble, 561.70, 2.20, -364.18, 0.34, 0.90, 0.34, 0.00, false); n++; }
  addCyl(M.steel, 558.30, 1.80, -371.18, 0.40, 1.00, false); n++;
  addCyl(M.steel, 558.30, 3.60, -371.18, 0.22, 3.80, false); n++;
  addBox(M.marbleDark, 558.30, 5.60, -371.18, 0.60, 0.30, 0.60, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 558.30, 5.30, -371.18, 0.38, 0.38, 0.38)); n++; }
  if (MED) { addBox(M.marble, 558.30, 2.20, -371.18, 0.34, 0.90, 0.34, 0.00, false); n++; }
  addBox(M.cobble, 560.00, 1.25, -343.68, 3.40, 0.20, 5.00, 0.00, false); n++;
  addBox(M.steel, 558.40, 2.00, -343.68, 0.15, 1.20, 5.00, 0.00, false); n++;
  if (MED) { addBox(M.steel, 558.40, 2.60, -343.68, 0.12, 0.12, 5.00, 0.00, false); n++; }
  addBox(M.steel, 561.60, 2.00, -343.68, 0.15, 1.20, 5.00, 0.00, false); n++;
  if (MED) { addBox(M.steel, 561.60, 2.60, -343.68, 0.12, 0.12, 5.00, 0.00, false); n++; }
  addBox(M.concrete, 567.50, 0.60, -341.18, 5.00, 1.20, 4.00, 0.00, false); n++;
  addBox(M.brickNeo, 567.50, 2.20, -343.03, 5.00, 2.00, 0.30, 0.00, false); n++;
  addBox(M.brickNeo, 567.50, 2.20, -339.33, 5.00, 2.00, 0.30, 0.00, false); n++;
  addBox(M.brickNeo, 565.15, 2.20, -341.18, 0.30, 2.00, 4.00, 0.00, false); n++;
  addBox(M.brickNeo, 569.85, 2.20, -341.18, 0.30, 2.00, 4.00, 0.00, false); n++;
  addBox(M.marbleDark, 567.50, 3.40, -341.18, 5.40, 0.35, 4.40, 0.00, false); n++;
  if (MED) { addBox(M.marble, 567.50, 3.65, -341.18, 5.60, 0.20, 4.60, 0.00, false); n++; }
  addBox(M.marbleDark, 567.50, 2.20, -342.86, 1.40, 1.80, 0.15, 0.00, false); n++;
  addBox(M.glassDark, 566.60, 2.40, -339.33, 1.00, 0.90, 0.12, 0.00, false); n++;
  addBox(M.glassDark, 568.40, 2.40, -339.33, 1.00, 0.90, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.steel, 566.15, 2.40, -339.32, 0.12, 0.90, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, 567.05, 2.40, -339.32, 0.12, 0.90, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, 567.95, 2.40, -339.32, 0.12, 0.90, 0.10, 0.00, false); n++; }
  addBox(M.marbleDark, 567.50, 3.00, -339.18, 3.40, 0.80, 0.20, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonCyan, 567.50, 3.00, -339.06, 3.00, 0.16, 0.06, 0.00, false)); n++; }
  addAABBCollider(567.50, 1.80, -341.18, 5.00, 3.00, 4.00); n++;
  addBox(M.steel, 555.50, 1.90, -341.18, 0.18, 1.10, 0.18, 0.00, false); n++;
  addBox(M.neonOrange, 555.50, 2.55, -341.18, 0.50, 0.50, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 555.50, 2.20, -341.18, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addBox(M.steel, 554.10, 1.90, -341.18, 0.18, 1.10, 0.18, 0.00, false); n++;
  addBox(M.neonOrange, 554.10, 2.55, -341.18, 0.50, 0.50, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 554.10, 2.20, -341.18, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addBox(M.steel, 557.00, 1.70, -344.38, 1.20, 0.80, 0.80, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 557.00, 2.15, -344.38, 1.30, 0.12, 0.90, 0.00, false); n++; }
  addBox(M.steel, 560.00, 1.70, -344.38, 1.20, 0.80, 0.80, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 560.00, 2.15, -344.38, 1.30, 0.12, 0.90, 0.00, false); n++; }
  addBox(M.steel, 563.00, 1.70, -344.38, 1.20, 0.80, 0.80, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 563.00, 2.15, -344.38, 1.30, 0.12, 0.90, 0.00, false); n++; }
  addBox(M.marbleDark, 560.00, 2.60, -336.98, 2.60, 1.00, 0.25, 0.00, false); n++;
  addBox(M.steel, 558.80, 1.80, -336.98, 0.18, 1.60, 0.18, 0.00, false); n++;
  addBox(M.steel, 561.20, 1.80, -336.98, 0.18, 1.60, 0.18, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 560.00, 2.60, -336.83, 2.20, 0.15, 0.06, 0.00, false)); n++; }
  stats.marinas++; stats.docks+=2;
  // foxhall canal lock chamber center -880.00,264.00
  addBox(M.concrete, -899.25, 0.80, 257.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -899.25, 2.10, 257.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -899.25, 2.32, 257.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -893.75, 0.80, 257.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -893.75, 2.10, 257.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -893.75, 2.32, 257.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -888.25, 0.80, 257.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -888.25, 2.10, 257.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -888.25, 2.32, 257.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -882.75, 0.80, 257.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -882.75, 2.10, 257.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -882.75, 2.32, 257.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -877.25, 0.80, 257.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -877.25, 2.10, 257.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -877.25, 2.32, 257.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -871.75, 0.80, 257.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -871.75, 2.10, 257.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -871.75, 2.32, 257.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -866.25, 0.80, 257.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -866.25, 2.10, 257.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -866.25, 2.32, 257.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -860.75, 0.80, 257.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -860.75, 2.10, 257.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -860.75, 2.32, 257.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -880.00, -0.40, 264.00, 44.00, 0.60, 12.00, 0.00, false); n++;
  addBox(M.marbleDark, -901.00, 1.00, 258.20, 2.00, 2.00, 1.20, 0.00, false); n++;
  addBox(M.marbleDark, -859.00, 1.00, 258.20, 2.00, 2.00, 1.20, 0.00, false); n++;
  addCyl(M.steel, -896.50, 2.50, 256.60, 0.50, 1.00, false); n++;
  addCyl(M.marbleDark, -896.50, 3.10, 256.60, 0.65, 0.25, false); n++;
  if (MED) { addBox(M.neonGold, -896.50, 2.70, 256.60, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addCyl(M.steel, -885.50, 2.50, 256.60, 0.50, 1.00, false); n++;
  addCyl(M.marbleDark, -885.50, 3.10, 256.60, 0.65, 0.25, false); n++;
  if (MED) { addBox(M.neonGold, -885.50, 2.70, 256.60, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addCyl(M.steel, -874.50, 2.50, 256.60, 0.50, 1.00, false); n++;
  addCyl(M.marbleDark, -874.50, 3.10, 256.60, 0.65, 0.25, false); n++;
  if (MED) { addBox(M.neonGold, -874.50, 2.70, 256.60, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addCyl(M.steel, -863.50, 2.50, 256.60, 0.50, 1.00, false); n++;
  addCyl(M.marbleDark, -863.50, 3.10, 256.60, 0.65, 0.25, false); n++;
  if (MED) { addBox(M.neonGold, -863.50, 2.70, 256.60, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addBox(M.steel, -891.00, 1.60, 256.50, 0.15, 2.40, 0.15, 0.00, false); n++;
  if (MED) { addBox(M.steel, -891.00, 0.80, 256.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -891.00, 1.35, 256.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -891.00, 1.90, 256.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -891.00, 2.45, 256.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  addBox(M.steel, -869.00, 1.60, 256.50, 0.15, 2.40, 0.15, 0.00, false); n++;
  if (MED) { addBox(M.steel, -869.00, 0.80, 256.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -869.00, 1.35, 256.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -869.00, 1.90, 256.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -869.00, 2.45, 256.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  addBox(M.steel, -898.00, 3.00, 256.10, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -892.00, 3.00, 256.10, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -886.00, 3.00, 256.10, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -880.00, 3.00, 256.10, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -874.00, 3.00, 256.10, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -868.00, 3.00, 256.10, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -862.00, 3.00, 256.10, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -880.00, 3.65, 256.10, 38.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, -880.00, 3.15, 256.10, 38.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -880.00, 3.40, 256.10, 8.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.concrete, -899.25, 0.80, 271.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -899.25, 2.10, 271.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -899.25, 2.32, 271.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -893.75, 0.80, 271.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -893.75, 2.10, 271.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -893.75, 2.32, 271.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -888.25, 0.80, 271.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -888.25, 2.10, 271.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -888.25, 2.32, 271.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -882.75, 0.80, 271.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -882.75, 2.10, 271.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -882.75, 2.32, 271.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -877.25, 0.80, 271.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -877.25, 2.10, 271.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -877.25, 2.32, 271.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -871.75, 0.80, 271.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -871.75, 2.10, 271.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -871.75, 2.32, 271.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -866.25, 0.80, 271.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -866.25, 2.10, 271.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -866.25, 2.32, 271.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -860.75, 0.80, 271.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -860.75, 2.10, 271.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -860.75, 2.32, 271.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -880.00, -0.40, 264.00, 44.00, 0.60, 12.00, 0.00, false); n++;
  addBox(M.marbleDark, -901.00, 1.00, 269.80, 2.00, 2.00, 1.20, 0.00, false); n++;
  addBox(M.marbleDark, -859.00, 1.00, 269.80, 2.00, 2.00, 1.20, 0.00, false); n++;
  addCyl(M.steel, -896.50, 2.50, 271.40, 0.50, 1.00, false); n++;
  addCyl(M.marbleDark, -896.50, 3.10, 271.40, 0.65, 0.25, false); n++;
  if (MED) { addBox(M.neonGold, -896.50, 2.70, 271.40, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addCyl(M.steel, -885.50, 2.50, 271.40, 0.50, 1.00, false); n++;
  addCyl(M.marbleDark, -885.50, 3.10, 271.40, 0.65, 0.25, false); n++;
  if (MED) { addBox(M.neonGold, -885.50, 2.70, 271.40, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addCyl(M.steel, -874.50, 2.50, 271.40, 0.50, 1.00, false); n++;
  addCyl(M.marbleDark, -874.50, 3.10, 271.40, 0.65, 0.25, false); n++;
  if (MED) { addBox(M.neonGold, -874.50, 2.70, 271.40, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addCyl(M.steel, -863.50, 2.50, 271.40, 0.50, 1.00, false); n++;
  addCyl(M.marbleDark, -863.50, 3.10, 271.40, 0.65, 0.25, false); n++;
  if (MED) { addBox(M.neonGold, -863.50, 2.70, 271.40, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addBox(M.steel, -891.00, 1.60, 271.50, 0.15, 2.40, 0.15, 0.00, false); n++;
  if (MED) { addBox(M.steel, -891.00, 0.80, 271.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -891.00, 1.35, 271.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -891.00, 1.90, 271.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -891.00, 2.45, 271.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  addBox(M.steel, -869.00, 1.60, 271.50, 0.15, 2.40, 0.15, 0.00, false); n++;
  if (MED) { addBox(M.steel, -869.00, 0.80, 271.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -869.00, 1.35, 271.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -869.00, 1.90, 271.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -869.00, 2.45, 271.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  addBox(M.steel, -898.00, 3.00, 271.90, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -892.00, 3.00, 271.90, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -886.00, 3.00, 271.90, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -880.00, 3.00, 271.90, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -874.00, 3.00, 271.90, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -868.00, 3.00, 271.90, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -862.00, 3.00, 271.90, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -880.00, 3.65, 271.90, 38.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, -880.00, 3.15, 271.90, 38.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -880.00, 3.40, 271.90, 8.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marbleDark, -900.00, -0.10, 264.00, 3.00, 0.50, 14.00, 0.00, false); n++;
  addBox(M.brickNeo, -900.00, 1.60, 260.50, 0.70, 3.20, 6.60, 0.00, false); n++;
  addBox(M.steel, -900.00, 1.60, 260.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -900.00, 2.60, 260.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -900.00, 0.60, 260.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -901.20, 3.40, 260.50, 0.16, 0.90, 6.40, 0.00, false); n++;
  if (MED) { addBox(M.steel, -901.20, 3.90, 260.50, 0.12, 0.12, 6.40, 0.00, false); n++; }
  addBox(M.trunk, -902.20, 2.60, 260.50, 4.40, 0.35, 0.35, -0.70, false); n++;
  if (MED) { addBox(M.marble, -902.20, 2.90, 260.50, 1.20, 0.15, 0.50, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonOrange, -900.00, 3.35, 260.50, 0.50, 0.20, 1.20, 0.00, false)); n++; }
  addBox(M.brickNeo, -900.00, 1.60, 267.50, 0.70, 3.20, 6.60, 0.00, false); n++;
  addBox(M.steel, -900.00, 1.60, 267.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -900.00, 2.60, 267.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -900.00, 0.60, 267.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -901.20, 3.40, 267.50, 0.16, 0.90, 6.40, 0.00, false); n++;
  if (MED) { addBox(M.steel, -901.20, 3.90, 267.50, 0.12, 0.12, 6.40, 0.00, false); n++; }
  addBox(M.trunk, -897.80, 2.60, 267.50, 4.40, 0.35, 0.35, 0.70, false); n++;
  if (MED) { addBox(M.marble, -897.80, 2.90, 267.50, 1.20, 0.15, 0.50, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonOrange, -900.00, 3.35, 267.50, 0.50, 0.20, 1.20, 0.00, false)); n++; }
  addBox(M.steel, -900.00, 3.50, 264.00, 0.50, 0.50, 16.00, 0.00, false); n++;
  addBox(M.marbleDark, -860.00, -0.10, 264.00, 3.00, 0.50, 14.00, 0.00, false); n++;
  addBox(M.brickNeo, -860.00, 1.60, 260.50, 0.70, 3.20, 6.60, 0.00, false); n++;
  addBox(M.steel, -860.00, 1.60, 260.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -860.00, 2.60, 260.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -860.00, 0.60, 260.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -861.20, 3.40, 260.50, 0.16, 0.90, 6.40, 0.00, false); n++;
  if (MED) { addBox(M.steel, -861.20, 3.90, 260.50, 0.12, 0.12, 6.40, 0.00, false); n++; }
  addBox(M.trunk, -862.20, 2.60, 260.50, 4.40, 0.35, 0.35, -0.70, false); n++;
  if (MED) { addBox(M.marble, -862.20, 2.90, 260.50, 1.20, 0.15, 0.50, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonOrange, -860.00, 3.35, 260.50, 0.50, 0.20, 1.20, 0.00, false)); n++; }
  addBox(M.brickNeo, -860.00, 1.60, 267.50, 0.70, 3.20, 6.60, 0.00, false); n++;
  addBox(M.steel, -860.00, 1.60, 267.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -860.00, 2.60, 267.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -860.00, 0.60, 267.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -861.20, 3.40, 267.50, 0.16, 0.90, 6.40, 0.00, false); n++;
  if (MED) { addBox(M.steel, -861.20, 3.90, 267.50, 0.12, 0.12, 6.40, 0.00, false); n++; }
  addBox(M.trunk, -857.80, 2.60, 267.50, 4.40, 0.35, 0.35, 0.70, false); n++;
  if (MED) { addBox(M.marble, -857.80, 2.90, 267.50, 1.20, 0.15, 0.50, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonOrange, -860.00, 3.35, 267.50, 0.50, 0.20, 1.20, 0.00, false)); n++; }
  addBox(M.steel, -860.00, 3.50, 264.00, 0.50, 0.50, 16.00, 0.00, false); n++;
  addBox(M.concrete, -851.50, 0.50, 275.50, 6.00, 1.00, 5.00, 0.00, false); n++;
  addBox(M.marble, -851.50, 2.00, 273.15, 6.00, 2.00, 0.30, 0.00, false); n++;
  addBox(M.marble, -851.50, 2.00, 277.85, 6.00, 2.00, 0.30, 0.00, false); n++;
  addBox(M.marble, -854.35, 2.00, 275.50, 0.30, 2.00, 5.00, 0.00, false); n++;
  addBox(M.marble, -848.65, 2.00, 275.50, 0.30, 2.00, 5.00, 0.00, false); n++;
  addBox(M.glassDark, -851.50, 2.20, 273.15, 4.40, 1.00, 0.14, 0.00, false); n++;
  addBox(M.glassDark, -851.50, 2.20, 277.85, 4.40, 1.00, 0.14, 0.00, false); n++;
  if (MED) { addBox(M.steel, -853.30, 2.20, 273.16, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -853.30, 2.20, 277.84, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -852.40, 2.20, 273.16, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -852.40, 2.20, 277.84, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -851.50, 2.20, 273.16, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -851.50, 2.20, 277.84, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -850.60, 2.20, 273.16, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -850.60, 2.20, 277.84, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -849.70, 2.20, 273.16, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -849.70, 2.20, 277.84, 0.12, 1.00, 0.10, 0.00, false); n++; }
  addBox(M.marbleDark, -851.50, 3.20, 275.50, 6.40, 0.40, 5.40, 0.00, false); n++;
  if (MED) { addBox(M.marble, -851.50, 3.50, 275.50, 6.60, 0.20, 5.60, 0.00, false); n++; }
  addBox(M.brickNeo, -851.50, 4.00, 275.50, 4.00, 0.80, 0.60, 0.00, false); n++;
  addBox(M.marbleDark, -853.50, 2.00, 278.00, 1.60, 1.60, 0.20, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonCyan, -853.50, 2.00, 278.12, 1.20, 0.15, 0.06, 0.00, false)); n++; }
  addBox(M.marbleDark, -851.50, 1.20, 272.60, 1.20, 1.60, 0.30, 0.00, false); n++;
  addBox(M.concrete, -888.00, 0.40, 254.50, 1.00, 0.30, 2.00, 0.00, false); n++;
  addBox(M.concrete, -886.80, -0.10, 254.50, 1.00, 0.30, 2.00, 0.00, false); n++;
  addBox(M.concrete, -885.60, -0.60, 254.50, 1.00, 0.30, 2.00, 0.00, false); n++;
  addCyl(M.steel, -894.00, 2.60, 264.00, 0.70, 1.20, false); n++;
  if (HEAVY) { heavyMeshes.push(addCyl(M.marbleDark, -894.00, 3.30, 264.00, 0.90, 0.25, false)); n++; }
  addCyl(M.steel, -866.00, 2.60, 264.00, 0.70, 1.20, false); n++;
  if (HEAVY) { heavyMeshes.push(addCyl(M.marbleDark, -866.00, 3.30, 264.00, 0.90, 0.25, false)); n++; }
  addAABBCollider(-851.50, 1.80, 275.50, 6.00, 3.00, 5.00); n++;
  stats.locks++;
  // key-bridge canal lock chamber center -528.00,264.00
  addBox(M.concrete, -547.25, 0.80, 257.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -547.25, 2.10, 257.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -547.25, 2.32, 257.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -541.75, 0.80, 257.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -541.75, 2.10, 257.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -541.75, 2.32, 257.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -536.25, 0.80, 257.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -536.25, 2.10, 257.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -536.25, 2.32, 257.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -530.75, 0.80, 257.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -530.75, 2.10, 257.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -530.75, 2.32, 257.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -525.25, 0.80, 257.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -525.25, 2.10, 257.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -525.25, 2.32, 257.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -519.75, 0.80, 257.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -519.75, 2.10, 257.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -519.75, 2.32, 257.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -514.25, 0.80, 257.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -514.25, 2.10, 257.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -514.25, 2.32, 257.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -508.75, 0.80, 257.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -508.75, 2.10, 257.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -508.75, 2.32, 257.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -528.00, -0.40, 264.00, 44.00, 0.60, 12.00, 0.00, false); n++;
  addBox(M.marbleDark, -549.00, 1.00, 258.20, 2.00, 2.00, 1.20, 0.00, false); n++;
  addBox(M.marbleDark, -507.00, 1.00, 258.20, 2.00, 2.00, 1.20, 0.00, false); n++;
  addCyl(M.steel, -544.50, 2.50, 256.60, 0.50, 1.00, false); n++;
  addCyl(M.marbleDark, -544.50, 3.10, 256.60, 0.65, 0.25, false); n++;
  if (MED) { addBox(M.neonGold, -544.50, 2.70, 256.60, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addCyl(M.steel, -533.50, 2.50, 256.60, 0.50, 1.00, false); n++;
  addCyl(M.marbleDark, -533.50, 3.10, 256.60, 0.65, 0.25, false); n++;
  if (MED) { addBox(M.neonGold, -533.50, 2.70, 256.60, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addCyl(M.steel, -522.50, 2.50, 256.60, 0.50, 1.00, false); n++;
  addCyl(M.marbleDark, -522.50, 3.10, 256.60, 0.65, 0.25, false); n++;
  if (MED) { addBox(M.neonGold, -522.50, 2.70, 256.60, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addCyl(M.steel, -511.50, 2.50, 256.60, 0.50, 1.00, false); n++;
  addCyl(M.marbleDark, -511.50, 3.10, 256.60, 0.65, 0.25, false); n++;
  if (MED) { addBox(M.neonGold, -511.50, 2.70, 256.60, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addBox(M.steel, -539.00, 1.60, 256.50, 0.15, 2.40, 0.15, 0.00, false); n++;
  if (MED) { addBox(M.steel, -539.00, 0.80, 256.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -539.00, 1.35, 256.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -539.00, 1.90, 256.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -539.00, 2.45, 256.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  addBox(M.steel, -517.00, 1.60, 256.50, 0.15, 2.40, 0.15, 0.00, false); n++;
  if (MED) { addBox(M.steel, -517.00, 0.80, 256.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -517.00, 1.35, 256.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -517.00, 1.90, 256.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -517.00, 2.45, 256.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  addBox(M.steel, -546.00, 3.00, 256.10, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -540.00, 3.00, 256.10, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -534.00, 3.00, 256.10, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -528.00, 3.00, 256.10, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -522.00, 3.00, 256.10, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -516.00, 3.00, 256.10, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -510.00, 3.00, 256.10, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -528.00, 3.65, 256.10, 38.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, -528.00, 3.15, 256.10, 38.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -528.00, 3.40, 256.10, 8.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.concrete, -547.25, 0.80, 271.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -547.25, 2.10, 271.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -547.25, 2.32, 271.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -541.75, 0.80, 271.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -541.75, 2.10, 271.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -541.75, 2.32, 271.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -536.25, 0.80, 271.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -536.25, 2.10, 271.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -536.25, 2.32, 271.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -530.75, 0.80, 271.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -530.75, 2.10, 271.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -530.75, 2.32, 271.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -525.25, 0.80, 271.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -525.25, 2.10, 271.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -525.25, 2.32, 271.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -519.75, 0.80, 271.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -519.75, 2.10, 271.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -519.75, 2.32, 271.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -514.25, 0.80, 271.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -514.25, 2.10, 271.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -514.25, 2.32, 271.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -508.75, 0.80, 271.00, 5.50, 2.40, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -508.75, 2.10, 271.00, 5.50, 0.30, 1.90, 0.00, false); n++;
  if (MED) { addBox(M.marble, -508.75, 2.32, 271.00, 5.50, 0.15, 2.00, 0.00, false); n++; }
  addBox(M.concrete, -528.00, -0.40, 264.00, 44.00, 0.60, 12.00, 0.00, false); n++;
  addBox(M.marbleDark, -549.00, 1.00, 269.80, 2.00, 2.00, 1.20, 0.00, false); n++;
  addBox(M.marbleDark, -507.00, 1.00, 269.80, 2.00, 2.00, 1.20, 0.00, false); n++;
  addCyl(M.steel, -544.50, 2.50, 271.40, 0.50, 1.00, false); n++;
  addCyl(M.marbleDark, -544.50, 3.10, 271.40, 0.65, 0.25, false); n++;
  if (MED) { addBox(M.neonGold, -544.50, 2.70, 271.40, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addCyl(M.steel, -533.50, 2.50, 271.40, 0.50, 1.00, false); n++;
  addCyl(M.marbleDark, -533.50, 3.10, 271.40, 0.65, 0.25, false); n++;
  if (MED) { addBox(M.neonGold, -533.50, 2.70, 271.40, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addCyl(M.steel, -522.50, 2.50, 271.40, 0.50, 1.00, false); n++;
  addCyl(M.marbleDark, -522.50, 3.10, 271.40, 0.65, 0.25, false); n++;
  if (MED) { addBox(M.neonGold, -522.50, 2.70, 271.40, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addCyl(M.steel, -511.50, 2.50, 271.40, 0.50, 1.00, false); n++;
  addCyl(M.marbleDark, -511.50, 3.10, 271.40, 0.65, 0.25, false); n++;
  if (MED) { addBox(M.neonGold, -511.50, 2.70, 271.40, 0.30, 0.12, 0.30, 0.00, false); n++; }
  addBox(M.steel, -539.00, 1.60, 271.50, 0.15, 2.40, 0.15, 0.00, false); n++;
  if (MED) { addBox(M.steel, -539.00, 0.80, 271.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -539.00, 1.35, 271.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -539.00, 1.90, 271.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -539.00, 2.45, 271.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  addBox(M.steel, -517.00, 1.60, 271.50, 0.15, 2.40, 0.15, 0.00, false); n++;
  if (MED) { addBox(M.steel, -517.00, 0.80, 271.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -517.00, 1.35, 271.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -517.00, 1.90, 271.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -517.00, 2.45, 271.50, 0.50, 0.10, 0.10, 0.00, false); n++; }
  addBox(M.steel, -546.00, 3.00, 271.90, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -540.00, 3.00, 271.90, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -534.00, 3.00, 271.90, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -528.00, 3.00, 271.90, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -522.00, 3.00, 271.90, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -516.00, 3.00, 271.90, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -510.00, 3.00, 271.90, 0.18, 1.40, 0.18, 0.00, false); n++;
  addBox(M.steel, -528.00, 3.65, 271.90, 38.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, -528.00, 3.15, 271.90, 38.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -528.00, 3.40, 271.90, 8.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marbleDark, -548.00, -0.10, 264.00, 3.00, 0.50, 14.00, 0.00, false); n++;
  addBox(M.brickNeo, -548.00, 1.60, 260.50, 0.70, 3.20, 6.60, 0.00, false); n++;
  addBox(M.steel, -548.00, 1.60, 260.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -548.00, 2.60, 260.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -548.00, 0.60, 260.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -549.20, 3.40, 260.50, 0.16, 0.90, 6.40, 0.00, false); n++;
  if (MED) { addBox(M.steel, -549.20, 3.90, 260.50, 0.12, 0.12, 6.40, 0.00, false); n++; }
  addBox(M.trunk, -550.20, 2.60, 260.50, 4.40, 0.35, 0.35, -0.70, false); n++;
  if (MED) { addBox(M.marble, -550.20, 2.90, 260.50, 1.20, 0.15, 0.50, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonOrange, -548.00, 3.35, 260.50, 0.50, 0.20, 1.20, 0.00, false)); n++; }
  addBox(M.brickNeo, -548.00, 1.60, 267.50, 0.70, 3.20, 6.60, 0.00, false); n++;
  addBox(M.steel, -548.00, 1.60, 267.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -548.00, 2.60, 267.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -548.00, 0.60, 267.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -549.20, 3.40, 267.50, 0.16, 0.90, 6.40, 0.00, false); n++;
  if (MED) { addBox(M.steel, -549.20, 3.90, 267.50, 0.12, 0.12, 6.40, 0.00, false); n++; }
  addBox(M.trunk, -545.80, 2.60, 267.50, 4.40, 0.35, 0.35, 0.70, false); n++;
  if (MED) { addBox(M.marble, -545.80, 2.90, 267.50, 1.20, 0.15, 0.50, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonOrange, -548.00, 3.35, 267.50, 0.50, 0.20, 1.20, 0.00, false)); n++; }
  addBox(M.steel, -548.00, 3.50, 264.00, 0.50, 0.50, 16.00, 0.00, false); n++;
  addBox(M.marbleDark, -508.00, -0.10, 264.00, 3.00, 0.50, 14.00, 0.00, false); n++;
  addBox(M.brickNeo, -508.00, 1.60, 260.50, 0.70, 3.20, 6.60, 0.00, false); n++;
  addBox(M.steel, -508.00, 1.60, 260.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -508.00, 2.60, 260.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -508.00, 0.60, 260.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -509.20, 3.40, 260.50, 0.16, 0.90, 6.40, 0.00, false); n++;
  if (MED) { addBox(M.steel, -509.20, 3.90, 260.50, 0.12, 0.12, 6.40, 0.00, false); n++; }
  addBox(M.trunk, -510.20, 2.60, 260.50, 4.40, 0.35, 0.35, -0.70, false); n++;
  if (MED) { addBox(M.marble, -510.20, 2.90, 260.50, 1.20, 0.15, 0.50, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonOrange, -508.00, 3.35, 260.50, 0.50, 0.20, 1.20, 0.00, false)); n++; }
  addBox(M.brickNeo, -508.00, 1.60, 267.50, 0.70, 3.20, 6.60, 0.00, false); n++;
  addBox(M.steel, -508.00, 1.60, 267.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -508.00, 2.60, 267.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -508.00, 0.60, 267.50, 0.85, 0.25, 6.40, 0.00, false); n++;
  addBox(M.steel, -509.20, 3.40, 267.50, 0.16, 0.90, 6.40, 0.00, false); n++;
  if (MED) { addBox(M.steel, -509.20, 3.90, 267.50, 0.12, 0.12, 6.40, 0.00, false); n++; }
  addBox(M.trunk, -505.80, 2.60, 267.50, 4.40, 0.35, 0.35, 0.70, false); n++;
  if (MED) { addBox(M.marble, -505.80, 2.90, 267.50, 1.20, 0.15, 0.50, 0.00, false); n++; }
  if (HEAVY) { heavyMeshes.push(addBox(M.neonOrange, -508.00, 3.35, 267.50, 0.50, 0.20, 1.20, 0.00, false)); n++; }
  addBox(M.steel, -508.00, 3.50, 264.00, 0.50, 0.50, 16.00, 0.00, false); n++;
  addBox(M.concrete, -499.50, 0.50, 275.50, 6.00, 1.00, 5.00, 0.00, false); n++;
  addBox(M.marble, -499.50, 2.00, 273.15, 6.00, 2.00, 0.30, 0.00, false); n++;
  addBox(M.marble, -499.50, 2.00, 277.85, 6.00, 2.00, 0.30, 0.00, false); n++;
  addBox(M.marble, -502.35, 2.00, 275.50, 0.30, 2.00, 5.00, 0.00, false); n++;
  addBox(M.marble, -496.65, 2.00, 275.50, 0.30, 2.00, 5.00, 0.00, false); n++;
  addBox(M.glassDark, -499.50, 2.20, 273.15, 4.40, 1.00, 0.14, 0.00, false); n++;
  addBox(M.glassDark, -499.50, 2.20, 277.85, 4.40, 1.00, 0.14, 0.00, false); n++;
  if (MED) { addBox(M.steel, -501.30, 2.20, 273.16, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -501.30, 2.20, 277.84, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -500.40, 2.20, 273.16, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -500.40, 2.20, 277.84, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -499.50, 2.20, 273.16, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -499.50, 2.20, 277.84, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -498.60, 2.20, 273.16, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -498.60, 2.20, 277.84, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -497.70, 2.20, 273.16, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -497.70, 2.20, 277.84, 0.12, 1.00, 0.10, 0.00, false); n++; }
  addBox(M.marbleDark, -499.50, 3.20, 275.50, 6.40, 0.40, 5.40, 0.00, false); n++;
  if (MED) { addBox(M.marble, -499.50, 3.50, 275.50, 6.60, 0.20, 5.60, 0.00, false); n++; }
  addBox(M.brickNeo, -499.50, 4.00, 275.50, 4.00, 0.80, 0.60, 0.00, false); n++;
  addBox(M.marbleDark, -501.50, 2.00, 278.00, 1.60, 1.60, 0.20, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonCyan, -501.50, 2.00, 278.12, 1.20, 0.15, 0.06, 0.00, false)); n++; }
  addBox(M.marbleDark, -499.50, 1.20, 272.60, 1.20, 1.60, 0.30, 0.00, false); n++;
  addBox(M.concrete, -536.00, 0.40, 254.50, 1.00, 0.30, 2.00, 0.00, false); n++;
  addBox(M.concrete, -534.80, -0.10, 254.50, 1.00, 0.30, 2.00, 0.00, false); n++;
  addBox(M.concrete, -533.60, -0.60, 254.50, 1.00, 0.30, 2.00, 0.00, false); n++;
  addCyl(M.steel, -542.00, 2.60, 264.00, 0.70, 1.20, false); n++;
  if (HEAVY) { heavyMeshes.push(addCyl(M.marbleDark, -542.00, 3.30, 264.00, 0.90, 0.25, false)); n++; }
  addCyl(M.steel, -514.00, 2.60, 264.00, 0.70, 1.20, false); n++;
  if (HEAVY) { heavyMeshes.push(addCyl(M.marbleDark, -514.00, 3.30, 264.00, 0.90, 0.25, false)); n++; }
  addAABBCollider(-499.50, 1.80, 275.50, 6.00, 3.00, 5.00); n++;
  stats.locks++;
  // north-0 riverside promenade run center -800.00,-388.11
  addSurfaceBox(-800.00, 0.65, -388.11, 34.00, 0.30, 7.00, 0.00); n++;
  addBox(M.sidewalk, -812.75, 0.55, -390.41, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -812.75, 0.58, -388.11, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -812.75, 0.55, -385.81, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -812.75, 0.72, -388.11, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -804.25, 0.55, -390.41, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -804.25, 0.58, -388.11, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -804.25, 0.55, -385.81, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -804.25, 0.72, -388.11, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -795.75, 0.55, -390.41, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -795.75, 0.58, -388.11, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -795.75, 0.55, -385.81, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -795.75, 0.72, -388.11, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -787.25, 0.55, -390.41, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -787.25, 0.58, -388.11, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -787.25, 0.55, -385.81, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -787.25, 0.72, -388.11, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.marbleDark, -800.00, 0.50, -391.66, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -800.00, 0.72, -391.66, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.marbleDark, -800.00, 0.50, -384.56, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -800.00, 0.72, -384.56, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, -814.50, 1.30, -383.91, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -814.50, 2.15, -383.91, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -810.20, 1.30, -383.91, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -810.20, 2.15, -383.91, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -805.90, 1.30, -383.91, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -805.90, 2.15, -383.91, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -801.60, 1.30, -383.91, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -801.60, 2.15, -383.91, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -797.30, 1.30, -383.91, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -797.30, 2.15, -383.91, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -793.00, 1.30, -383.91, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -793.00, 2.15, -383.91, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -788.70, 1.30, -383.91, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -788.70, 2.15, -383.91, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -784.40, 1.30, -383.91, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -784.40, 2.15, -383.91, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -800.00, 1.95, -383.91, 32.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, -800.00, 1.45, -383.91, 32.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -800.00, 1.70, -383.91, 12.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marble, -800.00, 2.10, -383.91, 32.00, 0.16, 0.30, 0.00, false); n++;
  addBox(M.trunk, -809.00, 1.00, -389.31, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -809.00, 1.50, -389.31, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -809.00, 1.28, -389.31, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -810.00, 0.60, -389.31, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -810.00, 1.15, -390.01, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -808.00, 0.60, -389.31, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -808.00, 1.15, -390.01, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -791.00, 1.00, -389.31, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -791.00, 1.50, -389.31, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -791.00, 1.28, -389.31, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -792.00, 0.60, -389.31, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -792.00, 1.15, -390.01, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -790.00, 0.60, -389.31, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -790.00, 1.15, -390.01, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.concrete, -804.50, 0.90, -386.61, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -804.50, 1.35, -386.61, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -804.50, 1.60, -386.61, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -804.50, 2.40, -386.61, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -804.00, 3.00, -386.61, 1.00, 0.80, 1.00); n++; }
  addBox(M.concrete, -795.50, 0.90, -386.61, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -795.50, 1.35, -386.61, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -795.50, 1.60, -386.61, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -795.50, 2.40, -386.61, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -795.00, 3.00, -386.61, 1.00, 0.80, 1.00); n++; }
  addCyl(M.concrete, -811.00, 0.75, -390.61, 0.60, 0.50, false); n++;
  addCyl(M.steel, -811.00, 2.20, -390.61, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -811.00, 3.90, -390.61, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -811.00, 3.65, -390.61, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -811.00, 2.80, -390.61, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -800.00, 0.75, -390.61, 0.60, 0.50, false); n++;
  addCyl(M.steel, -800.00, 2.20, -390.61, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -800.00, 3.90, -390.61, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -800.00, 3.65, -390.61, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -800.00, 2.80, -390.61, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -789.00, 0.75, -390.61, 0.60, 0.50, false); n++;
  addCyl(M.steel, -789.00, 2.20, -390.61, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -789.00, 3.90, -390.61, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -789.00, 3.65, -390.61, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -789.00, 2.80, -390.61, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.trunk, -813.00, 1.30, -389.11, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -813.00, 3.20, -389.11, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -812.20, 2.50, -389.11, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -813.00, 0.65, -389.11, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.trunk, -787.00, 1.30, -389.11, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -787.00, 3.20, -389.11, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -786.20, 2.50, -389.11, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -787.00, 0.65, -389.11, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.marbleDark, -806.00, 1.00, -385.91, 0.60, 1.00, false); n++;
  addBox(M.steel, -806.00, 1.55, -385.91, 0.70, 0.12, 0.70, 0.00, false); n++;
  addCyl(M.marbleDark, -794.00, 1.00, -385.91, 0.60, 1.00, false); n++;
  addBox(M.steel, -794.00, 1.55, -385.91, 0.70, 0.12, 0.70, 0.00, false); n++;
  addBox(M.marbleDark, -798.00, 1.30, -390.91, 2.20, 0.90, 0.20, 0.00, false); n++;
  addBox(M.steel, -799.10, 0.75, -390.91, 0.15, 1.10, 0.15, 0.00, false); n++;
  addBox(M.steel, -796.90, 0.75, -390.91, 0.15, 1.10, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -798.00, 1.30, -390.79, 1.80, 0.14, 0.05, 0.00, false)); n++; }
  stats.promenades++;
  // south-0 riverside promenade run center -783.00,-266.11
  addSurfaceBox(-783.00, 0.65, -266.11, 34.00, 0.30, 7.00, 0.00); n++;
  addBox(M.sidewalk, -795.75, 0.55, -268.41, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -795.75, 0.58, -266.11, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -795.75, 0.55, -263.81, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -795.75, 0.72, -266.11, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -787.25, 0.55, -268.41, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -787.25, 0.58, -266.11, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -787.25, 0.55, -263.81, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -787.25, 0.72, -266.11, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -778.75, 0.55, -268.41, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -778.75, 0.58, -266.11, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -778.75, 0.55, -263.81, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -778.75, 0.72, -266.11, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -770.25, 0.55, -268.41, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -770.25, 0.58, -266.11, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -770.25, 0.55, -263.81, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -770.25, 0.72, -266.11, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.marbleDark, -783.00, 0.50, -269.66, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -783.00, 0.72, -269.66, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.marbleDark, -783.00, 0.50, -262.56, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -783.00, 0.72, -262.56, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, -797.50, 1.30, -270.31, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -797.50, 2.15, -270.31, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -793.20, 1.30, -270.31, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -793.20, 2.15, -270.31, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -788.90, 1.30, -270.31, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -788.90, 2.15, -270.31, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -784.60, 1.30, -270.31, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -784.60, 2.15, -270.31, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -780.30, 1.30, -270.31, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -780.30, 2.15, -270.31, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -776.00, 1.30, -270.31, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -776.00, 2.15, -270.31, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -771.70, 1.30, -270.31, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -771.70, 2.15, -270.31, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -767.40, 1.30, -270.31, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -767.40, 2.15, -270.31, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -783.00, 1.95, -270.31, 32.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, -783.00, 1.45, -270.31, 32.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -783.00, 1.70, -270.31, 12.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marble, -783.00, 2.10, -270.31, 32.00, 0.16, 0.30, 0.00, false); n++;
  addBox(M.trunk, -792.00, 1.00, -264.91, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -792.00, 1.50, -264.91, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -792.00, 1.28, -264.91, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -793.00, 0.60, -264.91, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -793.00, 1.15, -264.21, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -791.00, 0.60, -264.91, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -791.00, 1.15, -264.21, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -774.00, 1.00, -264.91, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -774.00, 1.50, -264.91, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -774.00, 1.28, -264.91, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -775.00, 0.60, -264.91, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -775.00, 1.15, -264.21, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -773.00, 0.60, -264.91, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -773.00, 1.15, -264.21, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.concrete, -787.50, 0.90, -267.61, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -787.50, 1.35, -267.61, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -787.50, 1.60, -267.61, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -787.50, 2.40, -267.61, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -787.00, 3.00, -267.61, 1.00, 0.80, 1.00); n++; }
  addBox(M.concrete, -778.50, 0.90, -267.61, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -778.50, 1.35, -267.61, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -778.50, 1.60, -267.61, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -778.50, 2.40, -267.61, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -778.00, 3.00, -267.61, 1.00, 0.80, 1.00); n++; }
  addCyl(M.concrete, -794.00, 0.75, -263.61, 0.60, 0.50, false); n++;
  addCyl(M.steel, -794.00, 2.20, -263.61, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -794.00, 3.90, -263.61, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -794.00, 3.65, -263.61, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -794.00, 2.80, -263.61, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -783.00, 0.75, -263.61, 0.60, 0.50, false); n++;
  addCyl(M.steel, -783.00, 2.20, -263.61, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -783.00, 3.90, -263.61, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -783.00, 3.65, -263.61, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -783.00, 2.80, -263.61, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -772.00, 0.75, -263.61, 0.60, 0.50, false); n++;
  addCyl(M.steel, -772.00, 2.20, -263.61, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -772.00, 3.90, -263.61, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -772.00, 3.65, -263.61, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -772.00, 2.80, -263.61, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.trunk, -796.00, 1.30, -265.11, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -796.00, 3.20, -265.11, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -795.20, 2.50, -265.11, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -796.00, 0.65, -265.11, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.trunk, -770.00, 1.30, -265.11, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -770.00, 3.20, -265.11, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -769.20, 2.50, -265.11, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -770.00, 0.65, -265.11, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.marbleDark, -789.00, 1.00, -268.31, 0.60, 1.00, false); n++;
  addBox(M.steel, -789.00, 1.55, -268.31, 0.70, 0.12, 0.70, 0.00, false); n++;
  addCyl(M.marbleDark, -777.00, 1.00, -268.31, 0.60, 1.00, false); n++;
  addBox(M.steel, -777.00, 1.55, -268.31, 0.70, 0.12, 0.70, 0.00, false); n++;
  addBox(M.marbleDark, -781.00, 1.30, -263.31, 2.20, 0.90, 0.20, 0.00, false); n++;
  addBox(M.steel, -782.10, 0.75, -263.31, 0.15, 1.10, 0.15, 0.00, false); n++;
  addBox(M.steel, -779.90, 0.75, -263.31, 0.15, 1.10, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -781.00, 1.30, -263.43, 1.80, 0.14, 0.05, 0.00, false)); n++; }
  stats.promenades++;
  // north-1 riverside promenade run center -650.00,-461.42
  addSurfaceBox(-650.00, 0.65, -461.42, 34.00, 0.30, 7.00, 0.00); n++;
  addBox(M.sidewalk, -662.75, 0.55, -463.72, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -662.75, 0.58, -461.42, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -662.75, 0.55, -459.12, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -662.75, 0.72, -461.42, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -654.25, 0.55, -463.72, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -654.25, 0.58, -461.42, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -654.25, 0.55, -459.12, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -654.25, 0.72, -461.42, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -645.75, 0.55, -463.72, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -645.75, 0.58, -461.42, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -645.75, 0.55, -459.12, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -645.75, 0.72, -461.42, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -637.25, 0.55, -463.72, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -637.25, 0.58, -461.42, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -637.25, 0.55, -459.12, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -637.25, 0.72, -461.42, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.marbleDark, -650.00, 0.50, -464.97, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -650.00, 0.72, -464.97, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.marbleDark, -650.00, 0.50, -457.87, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -650.00, 0.72, -457.87, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, -664.50, 1.30, -457.22, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -664.50, 2.15, -457.22, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -660.20, 1.30, -457.22, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -660.20, 2.15, -457.22, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -655.90, 1.30, -457.22, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -655.90, 2.15, -457.22, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -651.60, 1.30, -457.22, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -651.60, 2.15, -457.22, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -647.30, 1.30, -457.22, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -647.30, 2.15, -457.22, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -643.00, 1.30, -457.22, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -643.00, 2.15, -457.22, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -638.70, 1.30, -457.22, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -638.70, 2.15, -457.22, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -634.40, 1.30, -457.22, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -634.40, 2.15, -457.22, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -650.00, 1.95, -457.22, 32.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, -650.00, 1.45, -457.22, 32.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -650.00, 1.70, -457.22, 12.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marble, -650.00, 2.10, -457.22, 32.00, 0.16, 0.30, 0.00, false); n++;
  addBox(M.trunk, -659.00, 1.00, -462.62, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -659.00, 1.50, -462.62, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -659.00, 1.28, -462.62, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -660.00, 0.60, -462.62, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -660.00, 1.15, -463.32, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -658.00, 0.60, -462.62, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -658.00, 1.15, -463.32, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -641.00, 1.00, -462.62, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -641.00, 1.50, -462.62, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -641.00, 1.28, -462.62, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -642.00, 0.60, -462.62, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -642.00, 1.15, -463.32, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -640.00, 0.60, -462.62, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -640.00, 1.15, -463.32, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.concrete, -654.50, 0.90, -459.92, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -654.50, 1.35, -459.92, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -654.50, 1.60, -459.92, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -654.50, 2.40, -459.92, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -654.00, 3.00, -459.92, 1.00, 0.80, 1.00); n++; }
  addBox(M.concrete, -645.50, 0.90, -459.92, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -645.50, 1.35, -459.92, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -645.50, 1.60, -459.92, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -645.50, 2.40, -459.92, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -645.00, 3.00, -459.92, 1.00, 0.80, 1.00); n++; }
  addCyl(M.concrete, -661.00, 0.75, -463.92, 0.60, 0.50, false); n++;
  addCyl(M.steel, -661.00, 2.20, -463.92, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -661.00, 3.90, -463.92, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -661.00, 3.65, -463.92, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -661.00, 2.80, -463.92, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -650.00, 0.75, -463.92, 0.60, 0.50, false); n++;
  addCyl(M.steel, -650.00, 2.20, -463.92, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -650.00, 3.90, -463.92, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -650.00, 3.65, -463.92, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -650.00, 2.80, -463.92, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -639.00, 0.75, -463.92, 0.60, 0.50, false); n++;
  addCyl(M.steel, -639.00, 2.20, -463.92, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -639.00, 3.90, -463.92, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -639.00, 3.65, -463.92, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -639.00, 2.80, -463.92, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.trunk, -663.00, 1.30, -462.42, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -663.00, 3.20, -462.42, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -662.20, 2.50, -462.42, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -663.00, 0.65, -462.42, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.trunk, -637.00, 1.30, -462.42, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -637.00, 3.20, -462.42, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -636.20, 2.50, -462.42, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -637.00, 0.65, -462.42, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.marbleDark, -656.00, 1.00, -459.22, 0.60, 1.00, false); n++;
  addBox(M.steel, -656.00, 1.55, -459.22, 0.70, 0.12, 0.70, 0.00, false); n++;
  addCyl(M.marbleDark, -644.00, 1.00, -459.22, 0.60, 1.00, false); n++;
  addBox(M.steel, -644.00, 1.55, -459.22, 0.70, 0.12, 0.70, 0.00, false); n++;
  addBox(M.marbleDark, -648.00, 1.30, -464.22, 2.20, 0.90, 0.20, 0.00, false); n++;
  addBox(M.steel, -649.10, 0.75, -464.22, 0.15, 1.10, 0.15, 0.00, false); n++;
  addBox(M.steel, -646.90, 0.75, -464.22, 0.15, 1.10, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -648.00, 1.30, -464.10, 1.80, 0.14, 0.05, 0.00, false)); n++; }
  stats.promenades++;
  // south-1 riverside promenade run center -633.00,-335.67
  addSurfaceBox(-633.00, 0.65, -335.67, 34.00, 0.30, 7.00, 0.00); n++;
  addBox(M.sidewalk, -645.75, 0.55, -337.97, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -645.75, 0.58, -335.67, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -645.75, 0.55, -333.37, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -645.75, 0.72, -335.67, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -637.25, 0.55, -337.97, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -637.25, 0.58, -335.67, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -637.25, 0.55, -333.37, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -637.25, 0.72, -335.67, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -628.75, 0.55, -337.97, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -628.75, 0.58, -335.67, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -628.75, 0.55, -333.37, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -628.75, 0.72, -335.67, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -620.25, 0.55, -337.97, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -620.25, 0.58, -335.67, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -620.25, 0.55, -333.37, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -620.25, 0.72, -335.67, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.marbleDark, -633.00, 0.50, -339.22, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -633.00, 0.72, -339.22, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.marbleDark, -633.00, 0.50, -332.12, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -633.00, 0.72, -332.12, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, -647.50, 1.30, -339.87, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -647.50, 2.15, -339.87, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -643.20, 1.30, -339.87, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -643.20, 2.15, -339.87, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -638.90, 1.30, -339.87, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -638.90, 2.15, -339.87, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -634.60, 1.30, -339.87, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -634.60, 2.15, -339.87, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -630.30, 1.30, -339.87, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -630.30, 2.15, -339.87, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -626.00, 1.30, -339.87, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -626.00, 2.15, -339.87, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -621.70, 1.30, -339.87, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -621.70, 2.15, -339.87, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -617.40, 1.30, -339.87, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -617.40, 2.15, -339.87, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -633.00, 1.95, -339.87, 32.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, -633.00, 1.45, -339.87, 32.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -633.00, 1.70, -339.87, 12.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marble, -633.00, 2.10, -339.87, 32.00, 0.16, 0.30, 0.00, false); n++;
  addBox(M.trunk, -642.00, 1.00, -334.47, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -642.00, 1.50, -334.47, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -642.00, 1.28, -334.47, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -643.00, 0.60, -334.47, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -643.00, 1.15, -333.77, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -641.00, 0.60, -334.47, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -641.00, 1.15, -333.77, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -624.00, 1.00, -334.47, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -624.00, 1.50, -334.47, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -624.00, 1.28, -334.47, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -625.00, 0.60, -334.47, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -625.00, 1.15, -333.77, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -623.00, 0.60, -334.47, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -623.00, 1.15, -333.77, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.concrete, -637.50, 0.90, -337.17, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -637.50, 1.35, -337.17, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -637.50, 1.60, -337.17, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -637.50, 2.40, -337.17, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -637.00, 3.00, -337.17, 1.00, 0.80, 1.00); n++; }
  addBox(M.concrete, -628.50, 0.90, -337.17, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -628.50, 1.35, -337.17, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -628.50, 1.60, -337.17, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -628.50, 2.40, -337.17, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -628.00, 3.00, -337.17, 1.00, 0.80, 1.00); n++; }
  addCyl(M.concrete, -644.00, 0.75, -333.17, 0.60, 0.50, false); n++;
  addCyl(M.steel, -644.00, 2.20, -333.17, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -644.00, 3.90, -333.17, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -644.00, 3.65, -333.17, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -644.00, 2.80, -333.17, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -633.00, 0.75, -333.17, 0.60, 0.50, false); n++;
  addCyl(M.steel, -633.00, 2.20, -333.17, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -633.00, 3.90, -333.17, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -633.00, 3.65, -333.17, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -633.00, 2.80, -333.17, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -622.00, 0.75, -333.17, 0.60, 0.50, false); n++;
  addCyl(M.steel, -622.00, 2.20, -333.17, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -622.00, 3.90, -333.17, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -622.00, 3.65, -333.17, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -622.00, 2.80, -333.17, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.trunk, -646.00, 1.30, -334.67, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -646.00, 3.20, -334.67, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -645.20, 2.50, -334.67, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -646.00, 0.65, -334.67, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.trunk, -620.00, 1.30, -334.67, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -620.00, 3.20, -334.67, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -619.20, 2.50, -334.67, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -620.00, 0.65, -334.67, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.marbleDark, -639.00, 1.00, -337.87, 0.60, 1.00, false); n++;
  addBox(M.steel, -639.00, 1.55, -337.87, 0.70, 0.12, 0.70, 0.00, false); n++;
  addCyl(M.marbleDark, -627.00, 1.00, -337.87, 0.60, 1.00, false); n++;
  addBox(M.steel, -627.00, 1.55, -337.87, 0.70, 0.12, 0.70, 0.00, false); n++;
  addBox(M.marbleDark, -631.00, 1.30, -332.87, 2.20, 0.90, 0.20, 0.00, false); n++;
  addBox(M.steel, -632.10, 0.75, -332.87, 0.15, 1.10, 0.15, 0.00, false); n++;
  addBox(M.steel, -629.90, 0.75, -332.87, 0.15, 1.10, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -631.00, 1.30, -332.99, 1.80, 0.14, 0.05, 0.00, false)); n++; }
  stats.promenades++;
  // north-2 riverside promenade run center -500.00,-512.70
  addSurfaceBox(-500.00, 0.65, -512.70, 34.00, 0.30, 7.00, 0.00); n++;
  addBox(M.sidewalk, -512.75, 0.55, -515.00, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -512.75, 0.58, -512.70, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -512.75, 0.55, -510.40, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -512.75, 0.72, -512.70, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -504.25, 0.55, -515.00, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -504.25, 0.58, -512.70, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -504.25, 0.55, -510.40, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -504.25, 0.72, -512.70, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -495.75, 0.55, -515.00, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -495.75, 0.58, -512.70, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -495.75, 0.55, -510.40, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -495.75, 0.72, -512.70, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -487.25, 0.55, -515.00, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -487.25, 0.58, -512.70, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -487.25, 0.55, -510.40, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -487.25, 0.72, -512.70, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.marbleDark, -500.00, 0.50, -516.25, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -500.00, 0.72, -516.25, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.marbleDark, -500.00, 0.50, -509.15, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -500.00, 0.72, -509.15, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, -514.50, 1.30, -508.50, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -514.50, 2.15, -508.50, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -510.20, 1.30, -508.50, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -510.20, 2.15, -508.50, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -505.90, 1.30, -508.50, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -505.90, 2.15, -508.50, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -501.60, 1.30, -508.50, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -501.60, 2.15, -508.50, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -497.30, 1.30, -508.50, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -497.30, 2.15, -508.50, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -493.00, 1.30, -508.50, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -493.00, 2.15, -508.50, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -488.70, 1.30, -508.50, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -488.70, 2.15, -508.50, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -484.40, 1.30, -508.50, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -484.40, 2.15, -508.50, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -500.00, 1.95, -508.50, 32.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, -500.00, 1.45, -508.50, 32.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -500.00, 1.70, -508.50, 12.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marble, -500.00, 2.10, -508.50, 32.00, 0.16, 0.30, 0.00, false); n++;
  addBox(M.trunk, -509.00, 1.00, -513.90, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -509.00, 1.50, -513.90, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -509.00, 1.28, -513.90, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -510.00, 0.60, -513.90, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -510.00, 1.15, -514.60, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -508.00, 0.60, -513.90, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -508.00, 1.15, -514.60, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -491.00, 1.00, -513.90, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -491.00, 1.50, -513.90, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -491.00, 1.28, -513.90, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -492.00, 0.60, -513.90, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -492.00, 1.15, -514.60, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -490.00, 0.60, -513.90, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -490.00, 1.15, -514.60, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.concrete, -504.50, 0.90, -511.20, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -504.50, 1.35, -511.20, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -504.50, 1.60, -511.20, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -504.50, 2.40, -511.20, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -504.00, 3.00, -511.20, 1.00, 0.80, 1.00); n++; }
  addBox(M.concrete, -495.50, 0.90, -511.20, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -495.50, 1.35, -511.20, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -495.50, 1.60, -511.20, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -495.50, 2.40, -511.20, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -495.00, 3.00, -511.20, 1.00, 0.80, 1.00); n++; }
  addCyl(M.concrete, -511.00, 0.75, -515.20, 0.60, 0.50, false); n++;
  addCyl(M.steel, -511.00, 2.20, -515.20, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -511.00, 3.90, -515.20, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -511.00, 3.65, -515.20, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -511.00, 2.80, -515.20, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -500.00, 0.75, -515.20, 0.60, 0.50, false); n++;
  addCyl(M.steel, -500.00, 2.20, -515.20, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -500.00, 3.90, -515.20, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -500.00, 3.65, -515.20, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -500.00, 2.80, -515.20, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -489.00, 0.75, -515.20, 0.60, 0.50, false); n++;
  addCyl(M.steel, -489.00, 2.20, -515.20, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -489.00, 3.90, -515.20, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -489.00, 3.65, -515.20, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -489.00, 2.80, -515.20, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.trunk, -513.00, 1.30, -513.70, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -513.00, 3.20, -513.70, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -512.20, 2.50, -513.70, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -513.00, 0.65, -513.70, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.trunk, -487.00, 1.30, -513.70, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -487.00, 3.20, -513.70, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -486.20, 2.50, -513.70, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -487.00, 0.65, -513.70, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.marbleDark, -506.00, 1.00, -510.50, 0.60, 1.00, false); n++;
  addBox(M.steel, -506.00, 1.55, -510.50, 0.70, 0.12, 0.70, 0.00, false); n++;
  addCyl(M.marbleDark, -494.00, 1.00, -510.50, 0.60, 1.00, false); n++;
  addBox(M.steel, -494.00, 1.55, -510.50, 0.70, 0.12, 0.70, 0.00, false); n++;
  addBox(M.marbleDark, -498.00, 1.30, -515.50, 2.20, 0.90, 0.20, 0.00, false); n++;
  addBox(M.steel, -499.10, 0.75, -515.50, 0.15, 1.10, 0.15, 0.00, false); n++;
  addBox(M.steel, -496.90, 0.75, -515.50, 0.15, 1.10, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -498.00, 1.30, -515.38, 1.80, 0.14, 0.05, 0.00, false)); n++; }
  stats.promenades++;
  // south-2 riverside promenade run center -483.00,-382.70
  addSurfaceBox(-483.00, 0.65, -382.70, 34.00, 0.30, 7.00, 0.00); n++;
  addBox(M.sidewalk, -495.75, 0.55, -385.00, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -495.75, 0.58, -382.70, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -495.75, 0.55, -380.40, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -495.75, 0.72, -382.70, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -487.25, 0.55, -385.00, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -487.25, 0.58, -382.70, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -487.25, 0.55, -380.40, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -487.25, 0.72, -382.70, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -478.75, 0.55, -385.00, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -478.75, 0.58, -382.70, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -478.75, 0.55, -380.40, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -478.75, 0.72, -382.70, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -470.25, 0.55, -385.00, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -470.25, 0.58, -382.70, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -470.25, 0.55, -380.40, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -470.25, 0.72, -382.70, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.marbleDark, -483.00, 0.50, -386.25, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -483.00, 0.72, -386.25, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.marbleDark, -483.00, 0.50, -379.15, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -483.00, 0.72, -379.15, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, -497.50, 1.30, -386.90, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -497.50, 2.15, -386.90, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -493.20, 1.30, -386.90, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -493.20, 2.15, -386.90, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -488.90, 1.30, -386.90, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -488.90, 2.15, -386.90, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -484.60, 1.30, -386.90, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -484.60, 2.15, -386.90, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -480.30, 1.30, -386.90, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -480.30, 2.15, -386.90, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -476.00, 1.30, -386.90, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -476.00, 2.15, -386.90, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -471.70, 1.30, -386.90, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -471.70, 2.15, -386.90, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -467.40, 1.30, -386.90, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -467.40, 2.15, -386.90, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -483.00, 1.95, -386.90, 32.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, -483.00, 1.45, -386.90, 32.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -483.00, 1.70, -386.90, 12.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marble, -483.00, 2.10, -386.90, 32.00, 0.16, 0.30, 0.00, false); n++;
  addBox(M.trunk, -492.00, 1.00, -381.50, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -492.00, 1.50, -381.50, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -492.00, 1.28, -381.50, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -493.00, 0.60, -381.50, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -493.00, 1.15, -380.80, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -491.00, 0.60, -381.50, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -491.00, 1.15, -380.80, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -474.00, 1.00, -381.50, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -474.00, 1.50, -381.50, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -474.00, 1.28, -381.50, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -475.00, 0.60, -381.50, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -475.00, 1.15, -380.80, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -473.00, 0.60, -381.50, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -473.00, 1.15, -380.80, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.concrete, -487.50, 0.90, -384.20, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -487.50, 1.35, -384.20, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -487.50, 1.60, -384.20, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -487.50, 2.40, -384.20, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -487.00, 3.00, -384.20, 1.00, 0.80, 1.00); n++; }
  addBox(M.concrete, -478.50, 0.90, -384.20, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -478.50, 1.35, -384.20, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -478.50, 1.60, -384.20, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -478.50, 2.40, -384.20, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -478.00, 3.00, -384.20, 1.00, 0.80, 1.00); n++; }
  addCyl(M.concrete, -494.00, 0.75, -380.20, 0.60, 0.50, false); n++;
  addCyl(M.steel, -494.00, 2.20, -380.20, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -494.00, 3.90, -380.20, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -494.00, 3.65, -380.20, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -494.00, 2.80, -380.20, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -483.00, 0.75, -380.20, 0.60, 0.50, false); n++;
  addCyl(M.steel, -483.00, 2.20, -380.20, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -483.00, 3.90, -380.20, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -483.00, 3.65, -380.20, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -483.00, 2.80, -380.20, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -472.00, 0.75, -380.20, 0.60, 0.50, false); n++;
  addCyl(M.steel, -472.00, 2.20, -380.20, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -472.00, 3.90, -380.20, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -472.00, 3.65, -380.20, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -472.00, 2.80, -380.20, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.trunk, -496.00, 1.30, -381.70, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -496.00, 3.20, -381.70, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -495.20, 2.50, -381.70, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -496.00, 0.65, -381.70, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.trunk, -470.00, 1.30, -381.70, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -470.00, 3.20, -381.70, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -469.20, 2.50, -381.70, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -470.00, 0.65, -381.70, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.marbleDark, -489.00, 1.00, -384.90, 0.60, 1.00, false); n++;
  addBox(M.steel, -489.00, 1.55, -384.90, 0.70, 0.12, 0.70, 0.00, false); n++;
  addCyl(M.marbleDark, -477.00, 1.00, -384.90, 0.60, 1.00, false); n++;
  addBox(M.steel, -477.00, 1.55, -384.90, 0.70, 0.12, 0.70, 0.00, false); n++;
  addBox(M.marbleDark, -481.00, 1.30, -379.90, 2.20, 0.90, 0.20, 0.00, false); n++;
  addBox(M.steel, -482.10, 0.75, -379.90, 0.15, 1.10, 0.15, 0.00, false); n++;
  addBox(M.steel, -479.90, 0.75, -379.90, 0.15, 1.10, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -481.00, 1.30, -380.02, 1.80, 0.14, 0.05, 0.00, false)); n++; }
  stats.promenades++;
  // north-3 riverside promenade run center -350.00,-544.72
  addSurfaceBox(-350.00, 0.65, -544.72, 34.00, 0.30, 7.00, 0.00); n++;
  addBox(M.sidewalk, -362.75, 0.55, -547.02, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -362.75, 0.58, -544.72, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -362.75, 0.55, -542.42, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -362.75, 0.72, -544.72, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -354.25, 0.55, -547.02, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -354.25, 0.58, -544.72, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -354.25, 0.55, -542.42, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -354.25, 0.72, -544.72, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -345.75, 0.55, -547.02, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -345.75, 0.58, -544.72, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -345.75, 0.55, -542.42, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -345.75, 0.72, -544.72, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -337.25, 0.55, -547.02, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -337.25, 0.58, -544.72, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -337.25, 0.55, -542.42, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -337.25, 0.72, -544.72, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.marbleDark, -350.00, 0.50, -548.27, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -350.00, 0.72, -548.27, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.marbleDark, -350.00, 0.50, -541.17, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -350.00, 0.72, -541.17, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, -364.50, 1.30, -540.52, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -364.50, 2.15, -540.52, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -360.20, 1.30, -540.52, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -360.20, 2.15, -540.52, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -355.90, 1.30, -540.52, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -355.90, 2.15, -540.52, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -351.60, 1.30, -540.52, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -351.60, 2.15, -540.52, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -347.30, 1.30, -540.52, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -347.30, 2.15, -540.52, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -343.00, 1.30, -540.52, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -343.00, 2.15, -540.52, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -338.70, 1.30, -540.52, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -338.70, 2.15, -540.52, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -334.40, 1.30, -540.52, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.40, 2.15, -540.52, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -350.00, 1.95, -540.52, 32.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, -350.00, 1.45, -540.52, 32.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -350.00, 1.70, -540.52, 12.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marble, -350.00, 2.10, -540.52, 32.00, 0.16, 0.30, 0.00, false); n++;
  addBox(M.trunk, -359.00, 1.00, -545.92, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -359.00, 1.50, -545.92, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -359.00, 1.28, -545.92, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -360.00, 0.60, -545.92, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -360.00, 1.15, -546.62, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -358.00, 0.60, -545.92, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -358.00, 1.15, -546.62, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -341.00, 1.00, -545.92, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -341.00, 1.50, -545.92, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -341.00, 1.28, -545.92, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -342.00, 0.60, -545.92, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -342.00, 1.15, -546.62, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -340.00, 0.60, -545.92, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -340.00, 1.15, -546.62, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.concrete, -354.50, 0.90, -543.22, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -354.50, 1.35, -543.22, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -354.50, 1.60, -543.22, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -354.50, 2.40, -543.22, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -354.00, 3.00, -543.22, 1.00, 0.80, 1.00); n++; }
  addBox(M.concrete, -345.50, 0.90, -543.22, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -345.50, 1.35, -543.22, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -345.50, 1.60, -543.22, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -345.50, 2.40, -543.22, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -345.00, 3.00, -543.22, 1.00, 0.80, 1.00); n++; }
  addCyl(M.concrete, -361.00, 0.75, -547.22, 0.60, 0.50, false); n++;
  addCyl(M.steel, -361.00, 2.20, -547.22, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -361.00, 3.90, -547.22, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -361.00, 3.65, -547.22, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -361.00, 2.80, -547.22, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -350.00, 0.75, -547.22, 0.60, 0.50, false); n++;
  addCyl(M.steel, -350.00, 2.20, -547.22, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -350.00, 3.90, -547.22, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -350.00, 3.65, -547.22, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -350.00, 2.80, -547.22, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -339.00, 0.75, -547.22, 0.60, 0.50, false); n++;
  addCyl(M.steel, -339.00, 2.20, -547.22, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -339.00, 3.90, -547.22, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -339.00, 3.65, -547.22, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -339.00, 2.80, -547.22, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.trunk, -363.00, 1.30, -545.72, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -363.00, 3.20, -545.72, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -362.20, 2.50, -545.72, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -363.00, 0.65, -545.72, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.trunk, -337.00, 1.30, -545.72, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -337.00, 3.20, -545.72, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -336.20, 2.50, -545.72, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -337.00, 0.65, -545.72, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.marbleDark, -356.00, 1.00, -542.52, 0.60, 1.00, false); n++;
  addBox(M.steel, -356.00, 1.55, -542.52, 0.70, 0.12, 0.70, 0.00, false); n++;
  addCyl(M.marbleDark, -344.00, 1.00, -542.52, 0.60, 1.00, false); n++;
  addBox(M.steel, -344.00, 1.55, -542.52, 0.70, 0.12, 0.70, 0.00, false); n++;
  addBox(M.marbleDark, -348.00, 1.30, -547.52, 2.20, 0.90, 0.20, 0.00, false); n++;
  addBox(M.steel, -349.10, 0.75, -547.52, 0.15, 1.10, 0.15, 0.00, false); n++;
  addBox(M.steel, -346.90, 0.75, -547.52, 0.15, 1.10, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -348.00, 1.30, -547.40, 1.80, 0.14, 0.05, 0.00, false)); n++; }
  stats.promenades++;
  // south-3 riverside promenade run center -333.00,-421.50
  addSurfaceBox(-333.00, 0.65, -421.50, 34.00, 0.30, 7.00, 0.00); n++;
  addBox(M.sidewalk, -345.75, 0.55, -423.80, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -345.75, 0.58, -421.50, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -345.75, 0.55, -419.20, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -345.75, 0.72, -421.50, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -337.25, 0.55, -423.80, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -337.25, 0.58, -421.50, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -337.25, 0.55, -419.20, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -337.25, 0.72, -421.50, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -328.75, 0.55, -423.80, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -328.75, 0.58, -421.50, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -328.75, 0.55, -419.20, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -328.75, 0.72, -421.50, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -320.25, 0.55, -423.80, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -320.25, 0.58, -421.50, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -320.25, 0.55, -419.20, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -320.25, 0.72, -421.50, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.marbleDark, -333.00, 0.50, -425.05, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -333.00, 0.72, -425.05, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.marbleDark, -333.00, 0.50, -417.95, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -333.00, 0.72, -417.95, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, -347.50, 1.30, -425.70, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -347.50, 2.15, -425.70, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -343.20, 1.30, -425.70, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -343.20, 2.15, -425.70, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -338.90, 1.30, -425.70, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -338.90, 2.15, -425.70, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -334.60, 1.30, -425.70, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -334.60, 2.15, -425.70, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -330.30, 1.30, -425.70, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -330.30, 2.15, -425.70, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -326.00, 1.30, -425.70, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -326.00, 2.15, -425.70, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -321.70, 1.30, -425.70, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -321.70, 2.15, -425.70, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -317.40, 1.30, -425.70, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -317.40, 2.15, -425.70, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -333.00, 1.95, -425.70, 32.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, -333.00, 1.45, -425.70, 32.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -333.00, 1.70, -425.70, 12.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marble, -333.00, 2.10, -425.70, 32.00, 0.16, 0.30, 0.00, false); n++;
  addBox(M.trunk, -342.00, 1.00, -420.30, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -342.00, 1.50, -420.30, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -342.00, 1.28, -420.30, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -343.00, 0.60, -420.30, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -343.00, 1.15, -419.60, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -341.00, 0.60, -420.30, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -341.00, 1.15, -419.60, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -324.00, 1.00, -420.30, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -324.00, 1.50, -420.30, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -324.00, 1.28, -420.30, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -325.00, 0.60, -420.30, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -325.00, 1.15, -419.60, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -323.00, 0.60, -420.30, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -323.00, 1.15, -419.60, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.concrete, -337.50, 0.90, -423.00, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -337.50, 1.35, -423.00, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -337.50, 1.60, -423.00, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -337.50, 2.40, -423.00, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -337.00, 3.00, -423.00, 1.00, 0.80, 1.00); n++; }
  addBox(M.concrete, -328.50, 0.90, -423.00, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -328.50, 1.35, -423.00, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -328.50, 1.60, -423.00, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -328.50, 2.40, -423.00, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -328.00, 3.00, -423.00, 1.00, 0.80, 1.00); n++; }
  addCyl(M.concrete, -344.00, 0.75, -419.00, 0.60, 0.50, false); n++;
  addCyl(M.steel, -344.00, 2.20, -419.00, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -344.00, 3.90, -419.00, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -344.00, 3.65, -419.00, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -344.00, 2.80, -419.00, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -333.00, 0.75, -419.00, 0.60, 0.50, false); n++;
  addCyl(M.steel, -333.00, 2.20, -419.00, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -333.00, 3.90, -419.00, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -333.00, 3.65, -419.00, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -333.00, 2.80, -419.00, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -322.00, 0.75, -419.00, 0.60, 0.50, false); n++;
  addCyl(M.steel, -322.00, 2.20, -419.00, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -322.00, 3.90, -419.00, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -322.00, 3.65, -419.00, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -322.00, 2.80, -419.00, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.trunk, -346.00, 1.30, -420.50, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -346.00, 3.20, -420.50, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -345.20, 2.50, -420.50, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -346.00, 0.65, -420.50, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.trunk, -320.00, 1.30, -420.50, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -320.00, 3.20, -420.50, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -319.20, 2.50, -420.50, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -320.00, 0.65, -420.50, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.marbleDark, -339.00, 1.00, -423.70, 0.60, 1.00, false); n++;
  addBox(M.steel, -339.00, 1.55, -423.70, 0.70, 0.12, 0.70, 0.00, false); n++;
  addCyl(M.marbleDark, -327.00, 1.00, -423.70, 0.60, 1.00, false); n++;
  addBox(M.steel, -327.00, 1.55, -423.70, 0.70, 0.12, 0.70, 0.00, false); n++;
  addBox(M.marbleDark, -331.00, 1.30, -418.70, 2.20, 0.90, 0.20, 0.00, false); n++;
  addBox(M.steel, -332.10, 0.75, -418.70, 0.15, 1.10, 0.15, 0.00, false); n++;
  addBox(M.steel, -329.90, 0.75, -418.70, 0.15, 1.10, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -331.00, 1.30, -418.82, 1.80, 0.14, 0.05, 0.00, false)); n++; }
  stats.promenades++;
  // north-4 riverside promenade run center -200.00,-559.67
  addSurfaceBox(-200.00, 0.65, -559.67, 34.00, 0.30, 7.00, 0.00); n++;
  addBox(M.sidewalk, -212.75, 0.55, -561.97, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -212.75, 0.58, -559.67, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -212.75, 0.55, -557.37, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -212.75, 0.72, -559.67, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -204.25, 0.55, -561.97, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -204.25, 0.58, -559.67, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -204.25, 0.55, -557.37, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -204.25, 0.72, -559.67, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -195.75, 0.55, -561.97, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -195.75, 0.58, -559.67, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -195.75, 0.55, -557.37, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -195.75, 0.72, -559.67, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -187.25, 0.55, -561.97, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -187.25, 0.58, -559.67, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -187.25, 0.55, -557.37, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -187.25, 0.72, -559.67, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.marbleDark, -200.00, 0.50, -563.22, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -200.00, 0.72, -563.22, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.marbleDark, -200.00, 0.50, -556.12, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -200.00, 0.72, -556.12, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, -214.50, 1.30, -555.47, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -214.50, 2.15, -555.47, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -210.20, 1.30, -555.47, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -210.20, 2.15, -555.47, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -205.90, 1.30, -555.47, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -205.90, 2.15, -555.47, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -201.60, 1.30, -555.47, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -201.60, 2.15, -555.47, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -197.30, 1.30, -555.47, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -197.30, 2.15, -555.47, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -193.00, 1.30, -555.47, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -193.00, 2.15, -555.47, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -188.70, 1.30, -555.47, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -188.70, 2.15, -555.47, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -184.40, 1.30, -555.47, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -184.40, 2.15, -555.47, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -200.00, 1.95, -555.47, 32.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, -200.00, 1.45, -555.47, 32.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -200.00, 1.70, -555.47, 12.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marble, -200.00, 2.10, -555.47, 32.00, 0.16, 0.30, 0.00, false); n++;
  addBox(M.trunk, -209.00, 1.00, -560.87, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -209.00, 1.50, -560.87, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -209.00, 1.28, -560.87, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -210.00, 0.60, -560.87, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -210.00, 1.15, -561.57, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -208.00, 0.60, -560.87, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -208.00, 1.15, -561.57, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -191.00, 1.00, -560.87, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -191.00, 1.50, -560.87, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -191.00, 1.28, -560.87, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -192.00, 0.60, -560.87, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -192.00, 1.15, -561.57, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -190.00, 0.60, -560.87, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -190.00, 1.15, -561.57, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.concrete, -204.50, 0.90, -558.17, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -204.50, 1.35, -558.17, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -204.50, 1.60, -558.17, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -204.50, 2.40, -558.17, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -204.00, 3.00, -558.17, 1.00, 0.80, 1.00); n++; }
  addBox(M.concrete, -195.50, 0.90, -558.17, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -195.50, 1.35, -558.17, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -195.50, 1.60, -558.17, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -195.50, 2.40, -558.17, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -195.00, 3.00, -558.17, 1.00, 0.80, 1.00); n++; }
  addCyl(M.concrete, -211.00, 0.75, -562.17, 0.60, 0.50, false); n++;
  addCyl(M.steel, -211.00, 2.20, -562.17, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -211.00, 3.90, -562.17, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -211.00, 3.65, -562.17, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -211.00, 2.80, -562.17, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -200.00, 0.75, -562.17, 0.60, 0.50, false); n++;
  addCyl(M.steel, -200.00, 2.20, -562.17, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -200.00, 3.90, -562.17, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -200.00, 3.65, -562.17, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -200.00, 2.80, -562.17, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -189.00, 0.75, -562.17, 0.60, 0.50, false); n++;
  addCyl(M.steel, -189.00, 2.20, -562.17, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -189.00, 3.90, -562.17, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -189.00, 3.65, -562.17, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -189.00, 2.80, -562.17, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.trunk, -213.00, 1.30, -560.67, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -213.00, 3.20, -560.67, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -212.20, 2.50, -560.67, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -213.00, 0.65, -560.67, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.trunk, -187.00, 1.30, -560.67, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -187.00, 3.20, -560.67, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -186.20, 2.50, -560.67, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -187.00, 0.65, -560.67, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.marbleDark, -206.00, 1.00, -557.47, 0.60, 1.00, false); n++;
  addBox(M.steel, -206.00, 1.55, -557.47, 0.70, 0.12, 0.70, 0.00, false); n++;
  addCyl(M.marbleDark, -194.00, 1.00, -557.47, 0.60, 1.00, false); n++;
  addBox(M.steel, -194.00, 1.55, -557.47, 0.70, 0.12, 0.70, 0.00, false); n++;
  addBox(M.marbleDark, -198.00, 1.30, -562.47, 2.20, 0.90, 0.20, 0.00, false); n++;
  addBox(M.steel, -199.10, 0.75, -562.47, 0.15, 1.10, 0.15, 0.00, false); n++;
  addBox(M.steel, -196.90, 0.75, -562.47, 0.15, 1.10, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -198.00, 1.30, -562.35, 1.80, 0.14, 0.05, 0.00, false)); n++; }
  stats.promenades++;
  // south-4 riverside promenade run center -183.00,-444.78
  addSurfaceBox(-183.00, 0.65, -444.78, 34.00, 0.30, 7.00, 0.00); n++;
  addBox(M.sidewalk, -195.75, 0.55, -447.08, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -195.75, 0.58, -444.78, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -195.75, 0.55, -442.48, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -195.75, 0.72, -444.78, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -187.25, 0.55, -447.08, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -187.25, 0.58, -444.78, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -187.25, 0.55, -442.48, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -187.25, 0.72, -444.78, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -178.75, 0.55, -447.08, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -178.75, 0.58, -444.78, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -178.75, 0.55, -442.48, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -178.75, 0.72, -444.78, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -170.25, 0.55, -447.08, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -170.25, 0.58, -444.78, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -170.25, 0.55, -442.48, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -170.25, 0.72, -444.78, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.marbleDark, -183.00, 0.50, -448.33, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -183.00, 0.72, -448.33, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.marbleDark, -183.00, 0.50, -441.23, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -183.00, 0.72, -441.23, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, -197.50, 1.30, -448.98, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -197.50, 2.15, -448.98, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -193.20, 1.30, -448.98, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -193.20, 2.15, -448.98, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -188.90, 1.30, -448.98, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -188.90, 2.15, -448.98, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -184.60, 1.30, -448.98, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -184.60, 2.15, -448.98, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -180.30, 1.30, -448.98, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -180.30, 2.15, -448.98, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -176.00, 1.30, -448.98, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -176.00, 2.15, -448.98, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -171.70, 1.30, -448.98, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -171.70, 2.15, -448.98, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -167.40, 1.30, -448.98, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -167.40, 2.15, -448.98, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -183.00, 1.95, -448.98, 32.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, -183.00, 1.45, -448.98, 32.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -183.00, 1.70, -448.98, 12.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marble, -183.00, 2.10, -448.98, 32.00, 0.16, 0.30, 0.00, false); n++;
  addBox(M.trunk, -192.00, 1.00, -443.58, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -192.00, 1.50, -443.58, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -192.00, 1.28, -443.58, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -193.00, 0.60, -443.58, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -193.00, 1.15, -442.88, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -191.00, 0.60, -443.58, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -191.00, 1.15, -442.88, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -174.00, 1.00, -443.58, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -174.00, 1.50, -443.58, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -174.00, 1.28, -443.58, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -175.00, 0.60, -443.58, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -175.00, 1.15, -442.88, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -173.00, 0.60, -443.58, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -173.00, 1.15, -442.88, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.concrete, -187.50, 0.90, -446.28, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -187.50, 1.35, -446.28, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -187.50, 1.60, -446.28, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -187.50, 2.40, -446.28, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -187.00, 3.00, -446.28, 1.00, 0.80, 1.00); n++; }
  addBox(M.concrete, -178.50, 0.90, -446.28, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -178.50, 1.35, -446.28, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -178.50, 1.60, -446.28, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -178.50, 2.40, -446.28, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -178.00, 3.00, -446.28, 1.00, 0.80, 1.00); n++; }
  addCyl(M.concrete, -194.00, 0.75, -442.28, 0.60, 0.50, false); n++;
  addCyl(M.steel, -194.00, 2.20, -442.28, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -194.00, 3.90, -442.28, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -194.00, 3.65, -442.28, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -194.00, 2.80, -442.28, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -183.00, 0.75, -442.28, 0.60, 0.50, false); n++;
  addCyl(M.steel, -183.00, 2.20, -442.28, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -183.00, 3.90, -442.28, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -183.00, 3.65, -442.28, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -183.00, 2.80, -442.28, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -172.00, 0.75, -442.28, 0.60, 0.50, false); n++;
  addCyl(M.steel, -172.00, 2.20, -442.28, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -172.00, 3.90, -442.28, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -172.00, 3.65, -442.28, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -172.00, 2.80, -442.28, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.trunk, -196.00, 1.30, -443.78, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -196.00, 3.20, -443.78, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -195.20, 2.50, -443.78, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -196.00, 0.65, -443.78, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.trunk, -170.00, 1.30, -443.78, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -170.00, 3.20, -443.78, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -169.20, 2.50, -443.78, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -170.00, 0.65, -443.78, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.marbleDark, -189.00, 1.00, -446.98, 0.60, 1.00, false); n++;
  addBox(M.steel, -189.00, 1.55, -446.98, 0.70, 0.12, 0.70, 0.00, false); n++;
  addCyl(M.marbleDark, -177.00, 1.00, -446.98, 0.60, 1.00, false); n++;
  addBox(M.steel, -177.00, 1.55, -446.98, 0.70, 0.12, 0.70, 0.00, false); n++;
  addBox(M.marbleDark, -181.00, 1.30, -441.98, 2.20, 0.90, 0.20, 0.00, false); n++;
  addBox(M.steel, -182.10, 0.75, -441.98, 0.15, 1.10, 0.15, 0.00, false); n++;
  addBox(M.steel, -179.90, 0.75, -441.98, 0.15, 1.10, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -181.00, 1.30, -442.10, 1.80, 0.14, 0.05, 0.00, false)); n++; }
  stats.promenades++;
  // north-5 riverside promenade run center -50.00,-549.83
  addSurfaceBox(-50.00, 0.65, -549.83, 34.00, 0.30, 7.00, 0.00); n++;
  addBox(M.sidewalk, -62.75, 0.55, -552.13, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -62.75, 0.58, -549.83, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -62.75, 0.55, -547.53, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -62.75, 0.72, -549.83, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -54.25, 0.55, -552.13, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -54.25, 0.58, -549.83, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -54.25, 0.55, -547.53, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -54.25, 0.72, -549.83, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -45.75, 0.55, -552.13, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -45.75, 0.58, -549.83, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -45.75, 0.55, -547.53, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -45.75, 0.72, -549.83, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -37.25, 0.55, -552.13, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -37.25, 0.58, -549.83, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -37.25, 0.55, -547.53, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -37.25, 0.72, -549.83, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.marbleDark, -50.00, 0.50, -553.38, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -50.00, 0.72, -553.38, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.marbleDark, -50.00, 0.50, -546.28, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -50.00, 0.72, -546.28, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, -64.50, 1.30, -545.63, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -64.50, 2.15, -545.63, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -60.20, 1.30, -545.63, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -60.20, 2.15, -545.63, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -55.90, 1.30, -545.63, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -55.90, 2.15, -545.63, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -51.60, 1.30, -545.63, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -51.60, 2.15, -545.63, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -47.30, 1.30, -545.63, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -47.30, 2.15, -545.63, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -43.00, 1.30, -545.63, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -43.00, 2.15, -545.63, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -38.70, 1.30, -545.63, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -38.70, 2.15, -545.63, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -34.40, 1.30, -545.63, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -34.40, 2.15, -545.63, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -50.00, 1.95, -545.63, 32.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, -50.00, 1.45, -545.63, 32.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -50.00, 1.70, -545.63, 12.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marble, -50.00, 2.10, -545.63, 32.00, 0.16, 0.30, 0.00, false); n++;
  addBox(M.trunk, -59.00, 1.00, -551.03, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -59.00, 1.50, -551.03, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -59.00, 1.28, -551.03, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -60.00, 0.60, -551.03, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -60.00, 1.15, -551.73, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -58.00, 0.60, -551.03, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -58.00, 1.15, -551.73, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -41.00, 1.00, -551.03, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -41.00, 1.50, -551.03, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -41.00, 1.28, -551.03, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -42.00, 0.60, -551.03, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -42.00, 1.15, -551.73, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -40.00, 0.60, -551.03, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -40.00, 1.15, -551.73, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.concrete, -54.50, 0.90, -548.33, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -54.50, 1.35, -548.33, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -54.50, 1.60, -548.33, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -54.50, 2.40, -548.33, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -54.00, 3.00, -548.33, 1.00, 0.80, 1.00); n++; }
  addBox(M.concrete, -45.50, 0.90, -548.33, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -45.50, 1.35, -548.33, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -45.50, 1.60, -548.33, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -45.50, 2.40, -548.33, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -45.00, 3.00, -548.33, 1.00, 0.80, 1.00); n++; }
  addCyl(M.concrete, -61.00, 0.75, -552.33, 0.60, 0.50, false); n++;
  addCyl(M.steel, -61.00, 2.20, -552.33, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -61.00, 3.90, -552.33, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -61.00, 3.65, -552.33, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -61.00, 2.80, -552.33, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -50.00, 0.75, -552.33, 0.60, 0.50, false); n++;
  addCyl(M.steel, -50.00, 2.20, -552.33, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -50.00, 3.90, -552.33, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -50.00, 3.65, -552.33, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -50.00, 2.80, -552.33, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -39.00, 0.75, -552.33, 0.60, 0.50, false); n++;
  addCyl(M.steel, -39.00, 2.20, -552.33, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -39.00, 3.90, -552.33, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -39.00, 3.65, -552.33, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -39.00, 2.80, -552.33, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.trunk, -63.00, 1.30, -550.83, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -63.00, 3.20, -550.83, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -62.20, 2.50, -550.83, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -63.00, 0.65, -550.83, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.trunk, -37.00, 1.30, -550.83, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -37.00, 3.20, -550.83, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -36.20, 2.50, -550.83, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -37.00, 0.65, -550.83, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.marbleDark, -56.00, 1.00, -547.63, 0.60, 1.00, false); n++;
  addBox(M.steel, -56.00, 1.55, -547.63, 0.70, 0.12, 0.70, 0.00, false); n++;
  addCyl(M.marbleDark, -44.00, 1.00, -547.63, 0.60, 1.00, false); n++;
  addBox(M.steel, -44.00, 1.55, -547.63, 0.70, 0.12, 0.70, 0.00, false); n++;
  addBox(M.marbleDark, -48.00, 1.30, -552.63, 2.20, 0.90, 0.20, 0.00, false); n++;
  addBox(M.steel, -49.10, 0.75, -552.63, 0.15, 1.10, 0.15, 0.00, false); n++;
  addBox(M.steel, -46.90, 0.75, -552.63, 0.15, 1.10, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -48.00, 1.30, -552.51, 1.80, 0.14, 0.05, 0.00, false)); n++; }
  stats.promenades++;
  // south-5 riverside promenade run center -33.00,-428.39
  addSurfaceBox(-33.00, 0.65, -428.39, 34.00, 0.30, 7.00, 0.00); n++;
  addBox(M.sidewalk, -45.75, 0.55, -430.69, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -45.75, 0.58, -428.39, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -45.75, 0.55, -426.09, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -45.75, 0.72, -428.39, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -37.25, 0.55, -430.69, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -37.25, 0.58, -428.39, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -37.25, 0.55, -426.09, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -37.25, 0.72, -428.39, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -28.75, 0.55, -430.69, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -28.75, 0.58, -428.39, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -28.75, 0.55, -426.09, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -28.75, 0.72, -428.39, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, -20.25, 0.55, -430.69, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, -20.25, 0.58, -428.39, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, -20.25, 0.55, -426.09, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, -20.25, 0.72, -428.39, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.marbleDark, -33.00, 0.50, -431.94, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -33.00, 0.72, -431.94, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.marbleDark, -33.00, 0.50, -424.84, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, -33.00, 0.72, -424.84, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, -47.50, 1.30, -432.59, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -47.50, 2.15, -432.59, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -43.20, 1.30, -432.59, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -43.20, 2.15, -432.59, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -38.90, 1.30, -432.59, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -38.90, 2.15, -432.59, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -34.60, 1.30, -432.59, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -34.60, 2.15, -432.59, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -30.30, 1.30, -432.59, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -30.30, 2.15, -432.59, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -26.00, 1.30, -432.59, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -26.00, 2.15, -432.59, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -21.70, 1.30, -432.59, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -21.70, 2.15, -432.59, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -17.40, 1.30, -432.59, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, -17.40, 2.15, -432.59, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, -33.00, 1.95, -432.59, 32.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, -33.00, 1.45, -432.59, 32.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, -33.00, 1.70, -432.59, 12.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marble, -33.00, 2.10, -432.59, 32.00, 0.16, 0.30, 0.00, false); n++;
  addBox(M.trunk, -42.00, 1.00, -427.19, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -42.00, 1.50, -427.19, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -42.00, 1.28, -427.19, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -43.00, 0.60, -427.19, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -43.00, 1.15, -426.49, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -41.00, 0.60, -427.19, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -41.00, 1.15, -426.49, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -24.00, 1.00, -427.19, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, -24.00, 1.50, -427.19, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -24.00, 1.28, -427.19, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, -25.00, 0.60, -427.19, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -25.00, 1.15, -426.49, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, -23.00, 0.60, -427.19, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, -23.00, 1.15, -426.49, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.concrete, -37.50, 0.90, -429.89, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -37.50, 1.35, -429.89, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -37.50, 1.60, -429.89, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -37.50, 2.40, -429.89, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -37.00, 3.00, -429.89, 1.00, 0.80, 1.00); n++; }
  addBox(M.concrete, -28.50, 0.90, -429.89, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, -28.50, 1.35, -429.89, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, -28.50, 1.60, -429.89, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, -28.50, 2.40, -429.89, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, -28.00, 3.00, -429.89, 1.00, 0.80, 1.00); n++; }
  addCyl(M.concrete, -44.00, 0.75, -425.89, 0.60, 0.50, false); n++;
  addCyl(M.steel, -44.00, 2.20, -425.89, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -44.00, 3.90, -425.89, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -44.00, 3.65, -425.89, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -44.00, 2.80, -425.89, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -33.00, 0.75, -425.89, 0.60, 0.50, false); n++;
  addCyl(M.steel, -33.00, 2.20, -425.89, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -33.00, 3.90, -425.89, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -33.00, 3.65, -425.89, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -33.00, 2.80, -425.89, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, -22.00, 0.75, -425.89, 0.60, 0.50, false); n++;
  addCyl(M.steel, -22.00, 2.20, -425.89, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, -22.00, 3.90, -425.89, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, -22.00, 3.65, -425.89, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, -22.00, 2.80, -425.89, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.trunk, -46.00, 1.30, -427.39, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -46.00, 3.20, -427.39, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -45.20, 2.50, -427.39, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -46.00, 0.65, -427.39, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.trunk, -20.00, 1.30, -427.39, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, -20.00, 3.20, -427.39, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, -19.20, 2.50, -427.39, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, -20.00, 0.65, -427.39, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.marbleDark, -39.00, 1.00, -430.59, 0.60, 1.00, false); n++;
  addBox(M.steel, -39.00, 1.55, -430.59, 0.70, 0.12, 0.70, 0.00, false); n++;
  addCyl(M.marbleDark, -27.00, 1.00, -430.59, 0.60, 1.00, false); n++;
  addBox(M.steel, -27.00, 1.55, -430.59, 0.70, 0.12, 0.70, 0.00, false); n++;
  addBox(M.marbleDark, -31.00, 1.30, -425.59, 2.20, 0.90, 0.20, 0.00, false); n++;
  addBox(M.steel, -32.10, 0.75, -425.59, 0.15, 1.10, 0.15, 0.00, false); n++;
  addBox(M.steel, -29.90, 0.75, -425.59, 0.15, 1.10, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -31.00, 1.30, -425.71, 1.80, 0.14, 0.05, 0.00, false)); n++; }
  stats.promenades++;
  // north-6 riverside promenade run center 100.00,-523.80
  addSurfaceBox(100.00, 0.65, -523.80, 34.00, 0.30, 7.00, 0.00); n++;
  addBox(M.sidewalk, 87.25, 0.55, -526.10, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 87.25, 0.58, -523.80, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 87.25, 0.55, -521.50, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 87.25, 0.72, -523.80, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, 95.75, 0.55, -526.10, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 95.75, 0.58, -523.80, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 95.75, 0.55, -521.50, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 95.75, 0.72, -523.80, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, 104.25, 0.55, -526.10, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 104.25, 0.58, -523.80, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 104.25, 0.55, -521.50, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 104.25, 0.72, -523.80, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, 112.75, 0.55, -526.10, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 112.75, 0.58, -523.80, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 112.75, 0.55, -521.50, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 112.75, 0.72, -523.80, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.marbleDark, 100.00, 0.50, -527.35, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 100.00, 0.72, -527.35, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.marbleDark, 100.00, 0.50, -520.25, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 100.00, 0.72, -520.25, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, 85.50, 1.30, -519.60, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 85.50, 2.15, -519.60, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 89.80, 1.30, -519.60, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 89.80, 2.15, -519.60, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 94.10, 1.30, -519.60, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 94.10, 2.15, -519.60, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 98.40, 1.30, -519.60, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 98.40, 2.15, -519.60, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 102.70, 1.30, -519.60, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 102.70, 2.15, -519.60, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 107.00, 1.30, -519.60, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 107.00, 2.15, -519.60, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 111.30, 1.30, -519.60, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 111.30, 2.15, -519.60, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 115.60, 1.30, -519.60, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 115.60, 2.15, -519.60, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 100.00, 1.95, -519.60, 32.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, 100.00, 1.45, -519.60, 32.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, 100.00, 1.70, -519.60, 12.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marble, 100.00, 2.10, -519.60, 32.00, 0.16, 0.30, 0.00, false); n++;
  addBox(M.trunk, 91.00, 1.00, -525.00, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, 91.00, 1.50, -525.00, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 91.00, 1.28, -525.00, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, 90.00, 0.60, -525.00, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 90.00, 1.15, -525.70, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, 92.00, 0.60, -525.00, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 92.00, 1.15, -525.70, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, 109.00, 1.00, -525.00, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, 109.00, 1.50, -525.00, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 109.00, 1.28, -525.00, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, 108.00, 0.60, -525.00, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 108.00, 1.15, -525.70, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, 110.00, 0.60, -525.00, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 110.00, 1.15, -525.70, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.concrete, 95.50, 0.90, -522.30, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, 95.50, 1.35, -522.30, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, 95.50, 1.60, -522.30, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, 95.50, 2.40, -522.30, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, 96.00, 3.00, -522.30, 1.00, 0.80, 1.00); n++; }
  addBox(M.concrete, 104.50, 0.90, -522.30, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, 104.50, 1.35, -522.30, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, 104.50, 1.60, -522.30, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, 104.50, 2.40, -522.30, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, 105.00, 3.00, -522.30, 1.00, 0.80, 1.00); n++; }
  addCyl(M.concrete, 89.00, 0.75, -526.30, 0.60, 0.50, false); n++;
  addCyl(M.steel, 89.00, 2.20, -526.30, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, 89.00, 3.90, -526.30, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 89.00, 3.65, -526.30, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, 89.00, 2.80, -526.30, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, 100.00, 0.75, -526.30, 0.60, 0.50, false); n++;
  addCyl(M.steel, 100.00, 2.20, -526.30, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, 100.00, 3.90, -526.30, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 100.00, 3.65, -526.30, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, 100.00, 2.80, -526.30, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, 111.00, 0.75, -526.30, 0.60, 0.50, false); n++;
  addCyl(M.steel, 111.00, 2.20, -526.30, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, 111.00, 3.90, -526.30, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 111.00, 3.65, -526.30, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, 111.00, 2.80, -526.30, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.trunk, 87.00, 1.30, -524.80, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, 87.00, 3.20, -524.80, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, 87.80, 2.50, -524.80, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, 87.00, 0.65, -524.80, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.trunk, 113.00, 1.30, -524.80, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, 113.00, 3.20, -524.80, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, 113.80, 2.50, -524.80, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, 113.00, 0.65, -524.80, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.marbleDark, 94.00, 1.00, -521.60, 0.60, 1.00, false); n++;
  addBox(M.steel, 94.00, 1.55, -521.60, 0.70, 0.12, 0.70, 0.00, false); n++;
  addCyl(M.marbleDark, 106.00, 1.00, -521.60, 0.60, 1.00, false); n++;
  addBox(M.steel, 106.00, 1.55, -521.60, 0.70, 0.12, 0.70, 0.00, false); n++;
  addBox(M.marbleDark, 102.00, 1.30, -526.60, 2.20, 0.90, 0.20, 0.00, false); n++;
  addBox(M.steel, 100.90, 0.75, -526.60, 0.15, 1.10, 0.15, 0.00, false); n++;
  addBox(M.steel, 103.10, 0.75, -526.60, 0.15, 1.10, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 102.00, 1.30, -526.48, 1.80, 0.14, 0.05, 0.00, false)); n++; }
  stats.promenades++;
  // south-6 riverside promenade run center 117.00,-402.28
  addSurfaceBox(117.00, 0.65, -402.28, 34.00, 0.30, 7.00, 0.00); n++;
  addBox(M.sidewalk, 104.25, 0.55, -404.58, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 104.25, 0.58, -402.28, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 104.25, 0.55, -399.98, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 104.25, 0.72, -402.28, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, 112.75, 0.55, -404.58, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 112.75, 0.58, -402.28, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 112.75, 0.55, -399.98, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 112.75, 0.72, -402.28, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, 121.25, 0.55, -404.58, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 121.25, 0.58, -402.28, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 121.25, 0.55, -399.98, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 121.25, 0.72, -402.28, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, 129.75, 0.55, -404.58, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 129.75, 0.58, -402.28, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 129.75, 0.55, -399.98, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 129.75, 0.72, -402.28, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.marbleDark, 117.00, 0.50, -405.83, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 117.00, 0.72, -405.83, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.marbleDark, 117.00, 0.50, -398.73, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 117.00, 0.72, -398.73, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, 102.50, 1.30, -406.48, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 102.50, 2.15, -406.48, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 106.80, 1.30, -406.48, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 106.80, 2.15, -406.48, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 111.10, 1.30, -406.48, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 111.10, 2.15, -406.48, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 115.40, 1.30, -406.48, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 115.40, 2.15, -406.48, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 119.70, 1.30, -406.48, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 119.70, 2.15, -406.48, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 124.00, 1.30, -406.48, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 124.00, 2.15, -406.48, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 128.30, 1.30, -406.48, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 128.30, 2.15, -406.48, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 132.60, 1.30, -406.48, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 132.60, 2.15, -406.48, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 117.00, 1.95, -406.48, 32.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, 117.00, 1.45, -406.48, 32.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, 117.00, 1.70, -406.48, 12.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marble, 117.00, 2.10, -406.48, 32.00, 0.16, 0.30, 0.00, false); n++;
  addBox(M.trunk, 108.00, 1.00, -401.08, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, 108.00, 1.50, -401.08, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 108.00, 1.28, -401.08, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, 107.00, 0.60, -401.08, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 107.00, 1.15, -400.38, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, 109.00, 0.60, -401.08, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 109.00, 1.15, -400.38, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, 126.00, 1.00, -401.08, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, 126.00, 1.50, -401.08, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 126.00, 1.28, -401.08, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, 125.00, 0.60, -401.08, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 125.00, 1.15, -400.38, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, 127.00, 0.60, -401.08, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 127.00, 1.15, -400.38, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.concrete, 112.50, 0.90, -403.78, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, 112.50, 1.35, -403.78, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, 112.50, 1.60, -403.78, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, 112.50, 2.40, -403.78, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, 113.00, 3.00, -403.78, 1.00, 0.80, 1.00); n++; }
  addBox(M.concrete, 121.50, 0.90, -403.78, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, 121.50, 1.35, -403.78, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, 121.50, 1.60, -403.78, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, 121.50, 2.40, -403.78, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, 122.00, 3.00, -403.78, 1.00, 0.80, 1.00); n++; }
  addCyl(M.concrete, 106.00, 0.75, -399.78, 0.60, 0.50, false); n++;
  addCyl(M.steel, 106.00, 2.20, -399.78, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, 106.00, 3.90, -399.78, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 106.00, 3.65, -399.78, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, 106.00, 2.80, -399.78, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, 117.00, 0.75, -399.78, 0.60, 0.50, false); n++;
  addCyl(M.steel, 117.00, 2.20, -399.78, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, 117.00, 3.90, -399.78, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 117.00, 3.65, -399.78, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, 117.00, 2.80, -399.78, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, 128.00, 0.75, -399.78, 0.60, 0.50, false); n++;
  addCyl(M.steel, 128.00, 2.20, -399.78, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, 128.00, 3.90, -399.78, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 128.00, 3.65, -399.78, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, 128.00, 2.80, -399.78, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.trunk, 104.00, 1.30, -401.28, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, 104.00, 3.20, -401.28, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, 104.80, 2.50, -401.28, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, 104.00, 0.65, -401.28, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.trunk, 130.00, 1.30, -401.28, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, 130.00, 3.20, -401.28, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, 130.80, 2.50, -401.28, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, 130.00, 0.65, -401.28, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.marbleDark, 111.00, 1.00, -404.48, 0.60, 1.00, false); n++;
  addBox(M.steel, 111.00, 1.55, -404.48, 0.70, 0.12, 0.70, 0.00, false); n++;
  addCyl(M.marbleDark, 123.00, 1.00, -404.48, 0.60, 1.00, false); n++;
  addBox(M.steel, 123.00, 1.55, -404.48, 0.70, 0.12, 0.70, 0.00, false); n++;
  addBox(M.marbleDark, 119.00, 1.30, -399.48, 2.20, 0.90, 0.20, 0.00, false); n++;
  addBox(M.steel, 117.90, 0.75, -399.48, 0.15, 1.10, 0.15, 0.00, false); n++;
  addBox(M.steel, 120.10, 0.75, -399.48, 0.15, 1.10, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 119.00, 1.30, -399.60, 1.80, 0.14, 0.05, 0.00, false)); n++; }
  stats.promenades++;
  // north-7 riverside promenade run center 250.00,-508.80
  addSurfaceBox(250.00, 0.65, -508.80, 34.00, 0.30, 7.00, 0.00); n++;
  addBox(M.sidewalk, 237.25, 0.55, -511.10, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 237.25, 0.58, -508.80, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 237.25, 0.55, -506.50, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 237.25, 0.72, -508.80, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, 245.75, 0.55, -511.10, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 245.75, 0.58, -508.80, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 245.75, 0.55, -506.50, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 245.75, 0.72, -508.80, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, 254.25, 0.55, -511.10, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 254.25, 0.58, -508.80, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 254.25, 0.55, -506.50, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 254.25, 0.72, -508.80, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, 262.75, 0.55, -511.10, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 262.75, 0.58, -508.80, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 262.75, 0.55, -506.50, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 262.75, 0.72, -508.80, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.marbleDark, 250.00, 0.50, -512.35, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 250.00, 0.72, -512.35, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.marbleDark, 250.00, 0.50, -505.25, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 250.00, 0.72, -505.25, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, 235.50, 1.30, -504.60, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 235.50, 2.15, -504.60, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 239.80, 1.30, -504.60, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 239.80, 2.15, -504.60, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 244.10, 1.30, -504.60, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 244.10, 2.15, -504.60, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 248.40, 1.30, -504.60, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 248.40, 2.15, -504.60, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 252.70, 1.30, -504.60, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 252.70, 2.15, -504.60, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 257.00, 1.30, -504.60, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 257.00, 2.15, -504.60, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 261.30, 1.30, -504.60, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 261.30, 2.15, -504.60, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 265.60, 1.30, -504.60, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 265.60, 2.15, -504.60, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 250.00, 1.95, -504.60, 32.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, 250.00, 1.45, -504.60, 32.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, 250.00, 1.70, -504.60, 12.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marble, 250.00, 2.10, -504.60, 32.00, 0.16, 0.30, 0.00, false); n++;
  addBox(M.trunk, 241.00, 1.00, -510.00, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, 241.00, 1.50, -510.00, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 241.00, 1.28, -510.00, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, 240.00, 0.60, -510.00, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 240.00, 1.15, -510.70, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, 242.00, 0.60, -510.00, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 242.00, 1.15, -510.70, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, 259.00, 1.00, -510.00, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, 259.00, 1.50, -510.00, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 259.00, 1.28, -510.00, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, 258.00, 0.60, -510.00, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 258.00, 1.15, -510.70, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, 260.00, 0.60, -510.00, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 260.00, 1.15, -510.70, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.concrete, 245.50, 0.90, -507.30, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, 245.50, 1.35, -507.30, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, 245.50, 1.60, -507.30, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, 245.50, 2.40, -507.30, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, 246.00, 3.00, -507.30, 1.00, 0.80, 1.00); n++; }
  addBox(M.concrete, 254.50, 0.90, -507.30, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, 254.50, 1.35, -507.30, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, 254.50, 1.60, -507.30, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, 254.50, 2.40, -507.30, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, 255.00, 3.00, -507.30, 1.00, 0.80, 1.00); n++; }
  addCyl(M.concrete, 239.00, 0.75, -511.30, 0.60, 0.50, false); n++;
  addCyl(M.steel, 239.00, 2.20, -511.30, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, 239.00, 3.90, -511.30, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 239.00, 3.65, -511.30, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, 239.00, 2.80, -511.30, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, 250.00, 0.75, -511.30, 0.60, 0.50, false); n++;
  addCyl(M.steel, 250.00, 2.20, -511.30, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, 250.00, 3.90, -511.30, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 250.00, 3.65, -511.30, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, 250.00, 2.80, -511.30, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, 261.00, 0.75, -511.30, 0.60, 0.50, false); n++;
  addCyl(M.steel, 261.00, 2.20, -511.30, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, 261.00, 3.90, -511.30, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 261.00, 3.65, -511.30, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, 261.00, 2.80, -511.30, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.trunk, 237.00, 1.30, -509.80, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, 237.00, 3.20, -509.80, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, 237.80, 2.50, -509.80, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, 237.00, 0.65, -509.80, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.trunk, 263.00, 1.30, -509.80, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, 263.00, 3.20, -509.80, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, 263.80, 2.50, -509.80, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, 263.00, 0.65, -509.80, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.marbleDark, 244.00, 1.00, -506.60, 0.60, 1.00, false); n++;
  addBox(M.steel, 244.00, 1.55, -506.60, 0.70, 0.12, 0.70, 0.00, false); n++;
  addCyl(M.marbleDark, 256.00, 1.00, -506.60, 0.60, 1.00, false); n++;
  addBox(M.steel, 256.00, 1.55, -506.60, 0.70, 0.12, 0.70, 0.00, false); n++;
  addBox(M.marbleDark, 252.00, 1.30, -511.60, 2.20, 0.90, 0.20, 0.00, false); n++;
  addBox(M.steel, 250.90, 0.75, -511.60, 0.15, 1.10, 0.15, 0.00, false); n++;
  addBox(M.steel, 253.10, 0.75, -511.60, 0.15, 1.10, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 252.00, 1.30, -511.48, 1.80, 0.14, 0.05, 0.00, false)); n++; }
  stats.promenades++;
  // south-7 riverside promenade run center 267.00,-393.28
  addSurfaceBox(267.00, 0.65, -393.28, 34.00, 0.30, 7.00, 0.00); n++;
  addBox(M.sidewalk, 254.25, 0.55, -395.58, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 254.25, 0.58, -393.28, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 254.25, 0.55, -390.98, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 254.25, 0.72, -393.28, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, 262.75, 0.55, -395.58, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 262.75, 0.58, -393.28, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 262.75, 0.55, -390.98, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 262.75, 0.72, -393.28, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, 271.25, 0.55, -395.58, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 271.25, 0.58, -393.28, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 271.25, 0.55, -390.98, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 271.25, 0.72, -393.28, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, 279.75, 0.55, -395.58, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 279.75, 0.58, -393.28, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 279.75, 0.55, -390.98, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 279.75, 0.72, -393.28, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.marbleDark, 267.00, 0.50, -396.83, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 267.00, 0.72, -396.83, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.marbleDark, 267.00, 0.50, -389.73, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 267.00, 0.72, -389.73, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, 252.50, 1.30, -397.48, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 252.50, 2.15, -397.48, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 256.80, 1.30, -397.48, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 256.80, 2.15, -397.48, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 261.10, 1.30, -397.48, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 261.10, 2.15, -397.48, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 265.40, 1.30, -397.48, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 265.40, 2.15, -397.48, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 269.70, 1.30, -397.48, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 269.70, 2.15, -397.48, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 274.00, 1.30, -397.48, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 274.00, 2.15, -397.48, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 278.30, 1.30, -397.48, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 278.30, 2.15, -397.48, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 282.60, 1.30, -397.48, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 282.60, 2.15, -397.48, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 267.00, 1.95, -397.48, 32.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, 267.00, 1.45, -397.48, 32.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, 267.00, 1.70, -397.48, 12.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marble, 267.00, 2.10, -397.48, 32.00, 0.16, 0.30, 0.00, false); n++;
  addBox(M.trunk, 258.00, 1.00, -392.08, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, 258.00, 1.50, -392.08, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 258.00, 1.28, -392.08, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, 257.00, 0.60, -392.08, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 257.00, 1.15, -391.38, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, 259.00, 0.60, -392.08, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 259.00, 1.15, -391.38, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, 276.00, 1.00, -392.08, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, 276.00, 1.50, -392.08, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 276.00, 1.28, -392.08, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, 275.00, 0.60, -392.08, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 275.00, 1.15, -391.38, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, 277.00, 0.60, -392.08, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 277.00, 1.15, -391.38, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.concrete, 262.50, 0.90, -394.78, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, 262.50, 1.35, -394.78, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, 262.50, 1.60, -394.78, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, 262.50, 2.40, -394.78, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, 263.00, 3.00, -394.78, 1.00, 0.80, 1.00); n++; }
  addBox(M.concrete, 271.50, 0.90, -394.78, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, 271.50, 1.35, -394.78, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, 271.50, 1.60, -394.78, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, 271.50, 2.40, -394.78, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, 272.00, 3.00, -394.78, 1.00, 0.80, 1.00); n++; }
  addCyl(M.concrete, 256.00, 0.75, -390.78, 0.60, 0.50, false); n++;
  addCyl(M.steel, 256.00, 2.20, -390.78, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, 256.00, 3.90, -390.78, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 256.00, 3.65, -390.78, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, 256.00, 2.80, -390.78, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, 267.00, 0.75, -390.78, 0.60, 0.50, false); n++;
  addCyl(M.steel, 267.00, 2.20, -390.78, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, 267.00, 3.90, -390.78, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 267.00, 3.65, -390.78, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, 267.00, 2.80, -390.78, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, 278.00, 0.75, -390.78, 0.60, 0.50, false); n++;
  addCyl(M.steel, 278.00, 2.20, -390.78, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, 278.00, 3.90, -390.78, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 278.00, 3.65, -390.78, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, 278.00, 2.80, -390.78, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.trunk, 254.00, 1.30, -392.28, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, 254.00, 3.20, -392.28, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, 254.80, 2.50, -392.28, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, 254.00, 0.65, -392.28, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.trunk, 280.00, 1.30, -392.28, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, 280.00, 3.20, -392.28, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, 280.80, 2.50, -392.28, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, 280.00, 0.65, -392.28, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.marbleDark, 261.00, 1.00, -395.48, 0.60, 1.00, false); n++;
  addBox(M.steel, 261.00, 1.55, -395.48, 0.70, 0.12, 0.70, 0.00, false); n++;
  addCyl(M.marbleDark, 273.00, 1.00, -395.48, 0.60, 1.00, false); n++;
  addBox(M.steel, 273.00, 1.55, -395.48, 0.70, 0.12, 0.70, 0.00, false); n++;
  addBox(M.marbleDark, 269.00, 1.30, -390.48, 2.20, 0.90, 0.20, 0.00, false); n++;
  addBox(M.steel, 267.90, 0.75, -390.48, 0.15, 1.10, 0.15, 0.00, false); n++;
  addBox(M.steel, 270.10, 0.75, -390.48, 0.15, 1.10, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 269.00, 1.30, -390.60, 1.80, 0.14, 0.05, 0.00, false)); n++; }
  stats.promenades++;
  // north-8 riverside promenade run center 400.00,-491.46
  addSurfaceBox(400.00, 0.65, -491.46, 34.00, 0.30, 7.00, 0.00); n++;
  addBox(M.sidewalk, 387.25, 0.55, -493.76, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 387.25, 0.58, -491.46, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 387.25, 0.55, -489.16, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 387.25, 0.72, -491.46, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, 395.75, 0.55, -493.76, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 395.75, 0.58, -491.46, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 395.75, 0.55, -489.16, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 395.75, 0.72, -491.46, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, 404.25, 0.55, -493.76, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 404.25, 0.58, -491.46, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 404.25, 0.55, -489.16, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 404.25, 0.72, -491.46, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, 412.75, 0.55, -493.76, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 412.75, 0.58, -491.46, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 412.75, 0.55, -489.16, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 412.75, 0.72, -491.46, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.marbleDark, 400.00, 0.50, -495.01, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 400.00, 0.72, -495.01, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.marbleDark, 400.00, 0.50, -487.91, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 400.00, 0.72, -487.91, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, 385.50, 1.30, -487.26, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 385.50, 2.15, -487.26, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 389.80, 1.30, -487.26, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 389.80, 2.15, -487.26, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 394.10, 1.30, -487.26, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 394.10, 2.15, -487.26, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 398.40, 1.30, -487.26, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 398.40, 2.15, -487.26, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 402.70, 1.30, -487.26, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 402.70, 2.15, -487.26, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 407.00, 1.30, -487.26, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 407.00, 2.15, -487.26, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 411.30, 1.30, -487.26, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 411.30, 2.15, -487.26, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 415.60, 1.30, -487.26, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 415.60, 2.15, -487.26, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 400.00, 1.95, -487.26, 32.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, 400.00, 1.45, -487.26, 32.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, 400.00, 1.70, -487.26, 12.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marble, 400.00, 2.10, -487.26, 32.00, 0.16, 0.30, 0.00, false); n++;
  addBox(M.trunk, 391.00, 1.00, -492.66, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, 391.00, 1.50, -492.66, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 391.00, 1.28, -492.66, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, 390.00, 0.60, -492.66, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 390.00, 1.15, -493.36, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, 392.00, 0.60, -492.66, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 392.00, 1.15, -493.36, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, 409.00, 1.00, -492.66, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, 409.00, 1.50, -492.66, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 409.00, 1.28, -492.66, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, 408.00, 0.60, -492.66, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 408.00, 1.15, -493.36, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, 410.00, 0.60, -492.66, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 410.00, 1.15, -493.36, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.concrete, 395.50, 0.90, -489.96, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, 395.50, 1.35, -489.96, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, 395.50, 1.60, -489.96, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, 395.50, 2.40, -489.96, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, 396.00, 3.00, -489.96, 1.00, 0.80, 1.00); n++; }
  addBox(M.concrete, 404.50, 0.90, -489.96, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, 404.50, 1.35, -489.96, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, 404.50, 1.60, -489.96, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, 404.50, 2.40, -489.96, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, 405.00, 3.00, -489.96, 1.00, 0.80, 1.00); n++; }
  addCyl(M.concrete, 389.00, 0.75, -493.96, 0.60, 0.50, false); n++;
  addCyl(M.steel, 389.00, 2.20, -493.96, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, 389.00, 3.90, -493.96, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 389.00, 3.65, -493.96, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, 389.00, 2.80, -493.96, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, 400.00, 0.75, -493.96, 0.60, 0.50, false); n++;
  addCyl(M.steel, 400.00, 2.20, -493.96, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, 400.00, 3.90, -493.96, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 400.00, 3.65, -493.96, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, 400.00, 2.80, -493.96, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, 411.00, 0.75, -493.96, 0.60, 0.50, false); n++;
  addCyl(M.steel, 411.00, 2.20, -493.96, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, 411.00, 3.90, -493.96, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 411.00, 3.65, -493.96, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, 411.00, 2.80, -493.96, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.trunk, 387.00, 1.30, -492.46, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, 387.00, 3.20, -492.46, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, 387.80, 2.50, -492.46, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, 387.00, 0.65, -492.46, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.trunk, 413.00, 1.30, -492.46, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, 413.00, 3.20, -492.46, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, 413.80, 2.50, -492.46, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, 413.00, 0.65, -492.46, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.marbleDark, 394.00, 1.00, -489.26, 0.60, 1.00, false); n++;
  addBox(M.steel, 394.00, 1.55, -489.26, 0.70, 0.12, 0.70, 0.00, false); n++;
  addCyl(M.marbleDark, 406.00, 1.00, -489.26, 0.60, 1.00, false); n++;
  addBox(M.steel, 406.00, 1.55, -489.26, 0.70, 0.12, 0.70, 0.00, false); n++;
  addBox(M.marbleDark, 402.00, 1.30, -494.26, 2.20, 0.90, 0.20, 0.00, false); n++;
  addBox(M.steel, 400.90, 0.75, -494.26, 0.15, 1.10, 0.15, 0.00, false); n++;
  addBox(M.steel, 403.10, 0.75, -494.26, 0.15, 1.10, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 402.00, 1.30, -494.14, 1.80, 0.14, 0.05, 0.00, false)); n++; }
  stats.promenades++;
  // south-8 riverside promenade run center 417.00,-377.46
  addSurfaceBox(417.00, 0.65, -377.46, 34.00, 0.30, 7.00, 0.00); n++;
  addBox(M.sidewalk, 404.25, 0.55, -379.76, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 404.25, 0.58, -377.46, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 404.25, 0.55, -375.16, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 404.25, 0.72, -377.46, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, 412.75, 0.55, -379.76, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 412.75, 0.58, -377.46, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 412.75, 0.55, -375.16, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 412.75, 0.72, -377.46, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, 421.25, 0.55, -379.76, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 421.25, 0.58, -377.46, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 421.25, 0.55, -375.16, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 421.25, 0.72, -377.46, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.sidewalk, 429.75, 0.55, -379.76, 8.50, 0.25, 2.20, 0.00, false); n++;
  addBox(M.cobble, 429.75, 0.58, -377.46, 8.50, 0.25, 2.40, 0.00, false); n++;
  addBox(M.sidewalk, 429.75, 0.55, -375.16, 8.50, 0.25, 2.20, 0.00, false); n++;
  if (MED) { addBox(M.laneDash, 429.75, 0.72, -377.46, 4.00, 0.05, 0.25, 0.00, false); n++; }
  addBox(M.marbleDark, 417.00, 0.50, -381.01, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 417.00, 0.72, -381.01, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.marbleDark, 417.00, 0.50, -373.91, 34.00, 0.35, 0.30, 0.00, false); n++;
  if (MED) { addBox(M.marble, 417.00, 0.72, -373.91, 34.00, 0.12, 0.34, 0.00, false); n++; }
  addBox(M.steel, 402.50, 1.30, -381.66, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 402.50, 2.15, -381.66, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 406.80, 1.30, -381.66, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 406.80, 2.15, -381.66, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 411.10, 1.30, -381.66, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 411.10, 2.15, -381.66, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 415.40, 1.30, -381.66, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 415.40, 2.15, -381.66, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 419.70, 1.30, -381.66, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 419.70, 2.15, -381.66, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 424.00, 1.30, -381.66, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 424.00, 2.15, -381.66, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 428.30, 1.30, -381.66, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 428.30, 2.15, -381.66, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 432.60, 1.30, -381.66, 0.20, 1.60, 0.20, 0.00, false); n++;
  if (MED) { addBox(M.marble, 432.60, 2.15, -381.66, 0.30, 0.14, 0.30, 0.00, false); n++; }
  addBox(M.steel, 417.00, 1.95, -381.66, 32.00, 0.14, 0.14, 0.00, false); n++;
  addBox(M.steel, 417.00, 1.45, -381.66, 32.00, 0.10, 0.10, 0.00, false); n++;
  if (MED) { addBox(M.glassDark, 417.00, 1.70, -381.66, 12.00, 0.35, 0.06, 0.00, false); n++; }
  addBox(M.marble, 417.00, 2.10, -381.66, 32.00, 0.16, 0.30, 0.00, false); n++;
  addBox(M.trunk, 408.00, 1.00, -376.26, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, 408.00, 1.50, -376.26, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 408.00, 1.28, -376.26, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, 407.00, 0.60, -376.26, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 407.00, 1.15, -375.56, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, 409.00, 0.60, -376.26, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 409.00, 1.15, -375.56, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, 426.00, 1.00, -376.26, 2.40, 0.50, 0.90, 0.00, false); n++;
  addBox(M.trunk, 426.00, 1.50, -376.26, 2.40, 0.50, 0.90, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 426.00, 1.28, -376.26, 2.50, 0.10, 1.00, 0.00, false); n++; }
  addBox(M.trunk, 425.00, 0.60, -376.26, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 425.00, 1.15, -375.56, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.trunk, 427.00, 0.60, -376.26, 0.25, 0.90, 0.70, 0.00, false); n++;
  if (MED) { addBox(M.steel, 427.00, 1.15, -375.56, 0.12, 0.50, 0.12, 0.00, false); n++; }
  addBox(M.concrete, 412.50, 0.90, -378.96, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, 412.50, 1.35, -378.96, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, 412.50, 1.60, -378.96, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, 412.50, 2.40, -378.96, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, 413.00, 3.00, -378.96, 1.00, 0.80, 1.00); n++; }
  addBox(M.concrete, 421.50, 0.90, -378.96, 2.00, 0.80, 1.60, 0.00, false); n++;
  addBox(M.marbleDark, 421.50, 1.35, -378.96, 2.20, 0.15, 1.80, 0.00, false); n++;
  addBox(M.trunk, 421.50, 1.60, -378.96, 1.60, 0.30, 1.20, 0.00, false); n++;
  if (MED) { addSphere(M.foliage, 421.50, 2.40, -378.96, 1.50, 1.20, 1.50); n++; }
  if (MED) { addSphere(M.foliage, 422.00, 3.00, -378.96, 1.00, 0.80, 1.00); n++; }
  addCyl(M.concrete, 406.00, 0.75, -374.96, 0.60, 0.50, false); n++;
  addCyl(M.steel, 406.00, 2.20, -374.96, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, 406.00, 3.90, -374.96, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 406.00, 3.65, -374.96, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, 406.00, 2.80, -374.96, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, 417.00, 0.75, -374.96, 0.60, 0.50, false); n++;
  addCyl(M.steel, 417.00, 2.20, -374.96, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, 417.00, 3.90, -374.96, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 417.00, 3.65, -374.96, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, 417.00, 2.80, -374.96, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.concrete, 428.00, 0.75, -374.96, 0.60, 0.50, false); n++;
  addCyl(M.steel, 428.00, 2.20, -374.96, 0.20, 3.20, false); n++;
  addBox(M.marbleDark, 428.00, 3.90, -374.96, 0.55, 0.30, 0.55, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addSphere(M.lampGlow, 428.00, 3.65, -374.96, 0.36, 0.30, 0.36)); n++; }
  if (MED) { addBox(M.neonCyan, 428.00, 2.80, -374.96, 0.26, 0.10, 0.26, 0.00, false); n++; }
  addCyl(M.trunk, 404.00, 1.30, -376.46, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, 404.00, 3.20, -376.46, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, 404.80, 2.50, -376.46, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, 404.00, 0.65, -376.46, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.trunk, 430.00, 1.30, -376.46, 0.45, 2.60, false); n++;
  if (MED) { addSphere(M.foliage, 430.00, 3.20, -376.46, 2.20, 1.80, 2.20); n++; }
  if (MED) { addSphere(M.foliage, 430.80, 2.50, -376.46, 1.30, 1.00, 1.30); n++; }
  addBox(M.concrete, 430.00, 0.65, -376.46, 1.40, 0.50, 1.40, 0.00, false); n++;
  addCyl(M.marbleDark, 411.00, 1.00, -379.66, 0.60, 1.00, false); n++;
  addBox(M.steel, 411.00, 1.55, -379.66, 0.70, 0.12, 0.70, 0.00, false); n++;
  addCyl(M.marbleDark, 423.00, 1.00, -379.66, 0.60, 1.00, false); n++;
  addBox(M.steel, 423.00, 1.55, -379.66, 0.70, 0.12, 0.70, 0.00, false); n++;
  addBox(M.marbleDark, 419.00, 1.30, -374.66, 2.20, 0.90, 0.20, 0.00, false); n++;
  addBox(M.steel, 417.90, 0.75, -374.66, 0.15, 1.10, 0.15, 0.00, false); n++;
  addBox(M.steel, 420.10, 0.75, -374.66, 0.15, 1.10, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 419.00, 1.30, -374.78, 1.80, 0.14, 0.05, 0.00, false)); n++; }
  stats.promenades++;
  // rosslyn-snack refreshment kiosk -626.00,-468.36
  addBox(M.concrete, -626.00, 0.40, -468.36, 5.00, 0.80, 4.00, 0.00, false); n++;
  addBox(M.marble, -626.00, 1.60, -470.21, 5.00, 1.60, 0.25, 0.00, false); n++;
  addBox(M.marble, -626.00, 1.60, -466.51, 5.00, 1.60, 0.25, 0.00, false); n++;
  addBox(M.marble, -628.40, 1.60, -468.36, 0.25, 1.60, 4.00, 0.00, false); n++;
  addBox(M.marble, -623.60, 1.60, -468.36, 0.25, 1.60, 4.00, 0.00, false); n++;
  addBox(M.glassDark, -626.00, 1.70, -470.21, 3.60, 1.00, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.steel, -627.20, 1.70, -470.20, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -626.00, 1.70, -470.20, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -624.80, 1.70, -470.20, 0.12, 1.00, 0.10, 0.00, false); n++; }
  addBox(M.marbleDark, -626.00, 1.50, -468.36, 4.60, 0.18, 3.40, 0.00, false); n++;
  if (MED) { addBox(M.marble, -626.00, 2.60, -468.36, 4.80, 0.12, 3.60, 0.00, false); n++; }
  addBox(M.marbleDark, -626.00, 3.10, -468.36, 5.40, 0.50, 4.40, 0.00, false); n++;
  if (MED) { addBox(M.neonPink, -626.00, 3.10, -466.15, 4.60, 0.16, 0.06, 0.00, false); n++; }
  if (MED) { addBox(M.neonPink, -626.00, 3.10, -470.57, 4.60, 0.16, 0.06, 0.00, false); n++; }
  addBox(M.marbleDark, -626.00, 2.20, -466.38, 2.80, 0.90, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -626.00, 2.20, -466.29, 2.40, 0.14, 0.05, 0.00, false)); n++; }
  addBox(M.steel, -628.20, 3.60, -468.36, 0.18, 1.20, 0.18, 0.00, false); n++;
  addBox(M.steel, -623.80, 3.60, -468.36, 0.18, 1.20, 0.18, 0.00, false); n++;
  addAABBCollider(-626.00, 1.60, -468.36, 5.00, 3.00, 4.00); n++;
  stats.kiosks++;
  // river-cafe refreshment kiosk -154.00,-437.89
  addBox(M.concrete, -154.00, 0.40, -437.89, 5.00, 0.80, 4.00, 0.00, false); n++;
  addBox(M.marble, -154.00, 1.60, -439.74, 5.00, 1.60, 0.25, 0.00, false); n++;
  addBox(M.marble, -154.00, 1.60, -436.04, 5.00, 1.60, 0.25, 0.00, false); n++;
  addBox(M.marble, -156.40, 1.60, -437.89, 0.25, 1.60, 4.00, 0.00, false); n++;
  addBox(M.marble, -151.60, 1.60, -437.89, 0.25, 1.60, 4.00, 0.00, false); n++;
  addBox(M.glassDark, -154.00, 1.70, -439.74, 3.60, 1.00, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.steel, -155.20, 1.70, -439.73, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -154.00, 1.70, -439.73, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, -152.80, 1.70, -439.73, 0.12, 1.00, 0.10, 0.00, false); n++; }
  addBox(M.marbleDark, -154.00, 1.50, -437.89, 4.60, 0.18, 3.40, 0.00, false); n++;
  if (MED) { addBox(M.marble, -154.00, 2.60, -437.89, 4.80, 0.12, 3.60, 0.00, false); n++; }
  addBox(M.marbleDark, -154.00, 3.10, -437.89, 5.40, 0.50, 4.40, 0.00, false); n++;
  if (MED) { addBox(M.neonPink, -154.00, 3.10, -435.68, 4.60, 0.16, 0.06, 0.00, false); n++; }
  if (MED) { addBox(M.neonPink, -154.00, 3.10, -440.10, 4.60, 0.16, 0.06, 0.00, false); n++; }
  addBox(M.marbleDark, -154.00, 2.20, -435.91, 2.80, 0.90, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -154.00, 2.20, -435.82, 2.40, 0.14, 0.05, 0.00, false)); n++; }
  addBox(M.steel, -156.20, 3.60, -437.89, 0.18, 1.20, 0.18, 0.00, false); n++;
  addBox(M.steel, -151.80, 3.60, -437.89, 0.18, 1.20, 0.18, 0.00, false); n++;
  addAABBCollider(-154.00, 1.60, -437.89, 5.00, 3.00, 4.00); n++;
  stats.kiosks++;
  // wharf-kiosk refreshment kiosk 194.00,-518.80
  addBox(M.concrete, 194.00, 0.40, -518.80, 5.00, 0.80, 4.00, 0.00, false); n++;
  addBox(M.marble, 194.00, 1.60, -520.65, 5.00, 1.60, 0.25, 0.00, false); n++;
  addBox(M.marble, 194.00, 1.60, -516.95, 5.00, 1.60, 0.25, 0.00, false); n++;
  addBox(M.marble, 191.60, 1.60, -518.80, 0.25, 1.60, 4.00, 0.00, false); n++;
  addBox(M.marble, 196.40, 1.60, -518.80, 0.25, 1.60, 4.00, 0.00, false); n++;
  addBox(M.glassDark, 194.00, 1.70, -520.65, 3.60, 1.00, 0.12, 0.00, false); n++;
  if (MED) { addBox(M.steel, 192.80, 1.70, -520.64, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, 194.00, 1.70, -520.64, 0.12, 1.00, 0.10, 0.00, false); n++; }
  if (MED) { addBox(M.steel, 195.20, 1.70, -520.64, 0.12, 1.00, 0.10, 0.00, false); n++; }
  addBox(M.marbleDark, 194.00, 1.50, -518.80, 4.60, 0.18, 3.40, 0.00, false); n++;
  if (MED) { addBox(M.marble, 194.00, 2.60, -518.80, 4.80, 0.12, 3.60, 0.00, false); n++; }
  addBox(M.marbleDark, 194.00, 3.10, -518.80, 5.40, 0.50, 4.40, 0.00, false); n++;
  if (MED) { addBox(M.neonPink, 194.00, 3.10, -516.59, 4.60, 0.16, 0.06, 0.00, false); n++; }
  if (MED) { addBox(M.neonPink, 194.00, 3.10, -521.01, 4.60, 0.16, 0.06, 0.00, false); n++; }
  addBox(M.marbleDark, 194.00, 2.20, -516.82, 2.80, 0.90, 0.15, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 194.00, 2.20, -516.73, 2.40, 0.14, 0.05, 0.00, false)); n++; }
  addBox(M.steel, 191.80, 3.60, -518.80, 0.18, 1.20, 0.18, 0.00, false); n++;
  addBox(M.steel, 196.20, 3.60, -518.80, 0.18, 1.20, 0.18, 0.00, false); n++;
  addAABBCollider(194.00, 1.60, -518.80, 5.00, 3.00, 4.00); n++;
  stats.kiosks++;
  // memorial-flag flagpole -726.00,-438.00
  addBox(M.concrete, -726.00, 0.30, -438.00, 1.20, 0.60, 1.20, 0.00, false); n++;
  addBox(M.marbleDark, -726.00, 0.70, -438.00, 0.90, 0.25, 0.90, 0.00, false); n++;
  addCyl(M.steel, -726.00, 4.50, -438.00, 0.22, 7.80, false); n++;
  addSphere(M.marble, -726.00, 8.55, -438.00, 0.30, 0.30, 0.30); n++;
  addBox(M.neonCyan, -725.15, 7.60, -438.00, 1.60, 0.90, 0.08, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -725.15, 7.05, -438.00, 1.60, 0.12, 0.10, 0.00, false); n++; }
  stats.flags++;
  // arlington-flag flagpole -314.00,-426.00
  addBox(M.concrete, -314.00, 0.30, -426.00, 1.20, 0.60, 1.20, 0.00, false); n++;
  addBox(M.marbleDark, -314.00, 0.70, -426.00, 0.90, 0.25, 0.90, 0.00, false); n++;
  addCyl(M.steel, -314.00, 4.50, -426.00, 0.22, 7.80, false); n++;
  addSphere(M.marble, -314.00, 8.55, -426.00, 0.30, 0.30, 0.30); n++;
  addBox(M.neonPink, -313.15, 7.60, -426.00, 1.60, 0.90, 0.08, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, -313.15, 7.05, -426.00, 1.60, 0.12, 0.10, 0.00, false); n++; }
  stats.flags++;
  // Thompson-flag flagpole 74.00,-526.00
  addBox(M.concrete, 74.00, 0.30, -526.00, 1.20, 0.60, 1.20, 0.00, false); n++;
  addBox(M.marbleDark, 74.00, 0.70, -526.00, 0.90, 0.25, 0.90, 0.00, false); n++;
  addCyl(M.steel, 74.00, 4.50, -526.00, 0.22, 7.80, false); n++;
  addSphere(M.marble, 74.00, 8.55, -526.00, 0.30, 0.30, 0.30); n++;
  addBox(M.neonGold, 74.85, 7.60, -526.00, 1.60, 0.90, 0.08, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 74.85, 7.05, -526.00, 1.60, 0.12, 0.10, 0.00, false); n++; }
  stats.flags++;
  // navyyard-flag flagpole 302.00,-390.00
  addBox(M.concrete, 302.00, 0.30, -390.00, 1.20, 0.60, 1.20, 0.00, false); n++;
  addBox(M.marbleDark, 302.00, 0.70, -390.00, 0.90, 0.25, 0.90, 0.00, false); n++;
  addCyl(M.steel, 302.00, 4.50, -390.00, 0.22, 7.80, false); n++;
  addSphere(M.marble, 302.00, 8.55, -390.00, 0.30, 0.30, 0.30); n++;
  addBox(M.neonGreen, 302.85, 7.60, -390.00, 1.60, 0.90, 0.08, 0.00, false); n++;
  if (MED) { addBox(M.marbleDark, 302.85, 7.05, -390.00, 1.60, 0.12, 0.10, 0.00, false); n++; }
  stats.flags++;
  // roosevelt-north river overlook -492.00,-521.00
  addSurfaceBox(-492.00, 0.70, -518.00, 10.00, 0.30, 8.00, 0.00); n++;
  addBox(M.cobble, -492.00, 0.60, -518.00, 10.00, 0.25, 8.00, 0.00, false); n++;
  if (MED) { addBox(M.marble, -492.00, 0.78, -518.00, 10.00, 0.08, 8.00, 0.00, false); n++; }
  addBox(M.steel, -499.50, 1.50, -514.00, 0.20, 1.60, 0.20, 0.00, false); n++;
  addBox(M.steel, -496.50, 1.50, -514.00, 0.20, 1.60, 0.20, 0.00, false); n++;
  addBox(M.steel, -493.50, 1.50, -514.00, 0.20, 1.60, 0.20, 0.00, false); n++;
  addBox(M.steel, -490.50, 1.50, -514.00, 0.20, 1.60, 0.20, 0.00, false); n++;
  addBox(M.steel, -487.50, 1.50, -514.00, 0.20, 1.60, 0.20, 0.00, false); n++;
  addBox(M.steel, -484.50, 1.50, -514.00, 0.20, 1.60, 0.20, 0.00, false); n++;
  addBox(M.steel, -492.00, 2.15, -514.00, 10.00, 0.15, 0.15, 0.00, false); n++;
  addBox(M.steel, -492.00, 1.65, -514.00, 10.00, 0.10, 0.10, 0.00, false); n++;
  addBox(M.marble, -492.00, 2.30, -514.00, 10.00, 0.16, 0.30, 0.00, false); n++;
  addCyl(M.marbleDark, -492.00, 1.10, -518.00, 2.40, 0.50, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonCyan, -492.00, 1.40, -518.00, 2.00, 0.10, 2.00, 0.00, false)); n++; }
  addBox(M.concrete, -496.00, 0.20, -522.00, 2.00, 0.40, 3.00, 0.00, false); n++;
  addBox(M.concrete, -496.00, -0.10, -523.00, 2.00, 0.40, 3.00, 0.00, false); n++;
  addBox(M.concrete, -488.00, 0.20, -522.00, 2.00, 0.40, 3.00, 0.00, false); n++;
  addBox(M.concrete, -488.00, -0.10, -523.00, 2.00, 0.40, 3.00, 0.00, false); n++;
  addBox(M.marbleDark, -495.50, 1.50, -521.50, 1.40, 1.00, 0.20, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, -495.50, 1.50, -521.38, 1.00, 0.13, 0.05, 0.00, false)); n++; }
  stats.overlooks++;
  // navyyard-south river overlook 268.00,-391.00
  addSurfaceBox(268.00, 0.70, -394.00, 10.00, 0.30, 8.00, 0.00); n++;
  addBox(M.cobble, 268.00, 0.60, -394.00, 10.00, 0.25, 8.00, 0.00, false); n++;
  if (MED) { addBox(M.marble, 268.00, 0.78, -394.00, 10.00, 0.08, 8.00, 0.00, false); n++; }
  addBox(M.steel, 260.50, 1.50, -398.00, 0.20, 1.60, 0.20, 0.00, false); n++;
  addBox(M.steel, 263.50, 1.50, -398.00, 0.20, 1.60, 0.20, 0.00, false); n++;
  addBox(M.steel, 266.50, 1.50, -398.00, 0.20, 1.60, 0.20, 0.00, false); n++;
  addBox(M.steel, 269.50, 1.50, -398.00, 0.20, 1.60, 0.20, 0.00, false); n++;
  addBox(M.steel, 272.50, 1.50, -398.00, 0.20, 1.60, 0.20, 0.00, false); n++;
  addBox(M.steel, 275.50, 1.50, -398.00, 0.20, 1.60, 0.20, 0.00, false); n++;
  addBox(M.steel, 268.00, 2.15, -398.00, 10.00, 0.15, 0.15, 0.00, false); n++;
  addBox(M.steel, 268.00, 1.65, -398.00, 10.00, 0.10, 0.10, 0.00, false); n++;
  addBox(M.marble, 268.00, 2.30, -398.00, 10.00, 0.16, 0.30, 0.00, false); n++;
  addCyl(M.marbleDark, 268.00, 1.10, -394.00, 2.40, 0.50, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonCyan, 268.00, 1.40, -394.00, 2.00, 0.10, 2.00, 0.00, false)); n++; }
  addBox(M.concrete, 264.00, 0.20, -390.00, 2.00, 0.40, 3.00, 0.00, false); n++;
  addBox(M.concrete, 264.00, -0.10, -389.00, 2.00, 0.40, 3.00, 0.00, false); n++;
  addBox(M.concrete, 272.00, 0.20, -390.00, 2.00, 0.40, 3.00, 0.00, false); n++;
  addBox(M.concrete, 272.00, -0.10, -389.00, 2.00, 0.40, 3.00, 0.00, false); n++;
  addBox(M.marbleDark, 264.50, 1.50, -390.50, 1.40, 1.00, 0.20, 0.00, false); n++;
  if (HEAVY) { heavyMeshes.push(addBox(M.neonGold, 264.50, 1.50, -390.62, 1.00, 0.13, 0.05, 0.00, false)); n++; }
  stats.overlooks++;
  stats.parts = n; stats.heavy = heavyMeshes.length;
  // ---- Iconic capstone: Potomac nav beacons + memorial arch dedication panel ----
  const buoyLights = [];
  const navNodes = [[-328, -488], [88, -464], [288, -448]];
  for (let ni = 0; ni < navNodes.length; ni++) {
    const bx = navNodes[ni][0], bz = navNodes[ni][1];
    addCyl(M.concrete, bx, 0.4, bz, 1.6, 0.8, false); n++;
    addCyl(M.steel, bx, 1.8, bz, 0.25, 2.8, false); n++;
    addBox(M.neonCyan, bx, 2.8, bz, 1.2, 0.4, 1.2, 0, false); n++;
    stats.buoys++;
    if (HEAVY) {
      const lamp = addSphere(M.lampGlow, bx, 3.3, bz, 0.7, 0.7, 0.7); n++;
      heavyMeshes.push(lamp);
      buoyLights.push(lamp);
    }
  }
  addBox(M.marbleDark, -712, 8.55, -376, 11, 0.9, 0.35, 0, false); n++;
  addBox(M.holoBlue, -712, 9.05, -376, 9, 1.1, 0.12, 0, false); n++;
  addBox(M.neonGold, -712, 9.1, -376.25, 7, 0.2, 0.06, 0, false); n++;
  if (HEAVY) {
    const archBeacon = addSphere(M.lampGlow, -712, 9.8, -376, 0.9, 0.9, 0.9); n++;
    heavyMeshes.push(archBeacon);
    buoyLights.push(archBeacon);
  }
  stats.kiosks++;
  if (buoyLights.length) {
    animated.push((t) => {
      const on = (t % 1.8) < 1.3;
      for (let i = 0; i < buoyLights.length; i++) buoyLights[i].isVisible = on;
    });
  }
  return { bridges: stats.bridges, archBridges: stats.arch, suspensionBridges: stats.susp,
    buoys: stats.buoys, marinas: stats.marinas, docks: stats.docks, locks: stats.locks,
    promenades: stats.promenades, kiosks: stats.kiosks, flags: stats.flags,
    overlooks: stats.overlooks, parts: stats.parts, heavy: stats.heavy,
    setDetail(d) { const on = d >= 2; for (let i = 0; i < heavyMeshes.length; i++) heavyMeshes[i].setEnabled(on); } };
}
