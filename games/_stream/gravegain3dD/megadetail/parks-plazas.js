// parks-plazas.js — Dupont circle fountain + pergola / pocket plazas / statues / garden beds / chess tables / amphitheater megadetail.
// KIT CONTRACT (scout: city-builder.js helpers + world-density.js api shape):
//   - Entry: export function buildParksPlazas(api) takes the SAME api object that
//     applyHyperDensity receives (city-builder.js:1821 + world-density.js:8-14):
//     {scene, BABYLON, M, addBox, addCyl, addSphere, addSurfaceBox, addAABBCollider,
//      ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, LANDMARKS, getPotomacCenterZ,
//      getPotomacHalfWidth, getDistrictAt, rand, isWaterAt, isPointInAnyCircle,
//      registerChunkMesh, towers, animated}.
//   - Caller sets chunkingActive=true around this call so registerChunkMesh registers.
//   - Consumes the live mulberry32 rand() stream via R(); NEVER reseeds, no Math.random.
//   - Geometry ONLY via KIT helpers (addBox/addCyl/addSphere/addSurfaceBox/addAABBCollider).
//     Every helper freezes its instance, sets isPickable=false and registers the 160m
//     chunk mesh (LOD/cull via updateChunks); nothing here invents LOD sets.
//   - Materials ONLY from shared M.* (pre-frozen via mat()); no new StandardMaterials.
//   - DETAIL flag: buildDetail = api.detail ?? 3; heavy sub-parts (chess spare tables,
//     flower drifts, string-light bulbs, outer garden beds, amphitheater aisle lights)
//     are skipped when buildDetail <= 0.
//   - No per-frame work exported: statics are chunk-culled; nothing here pushes animated[]
//     because fountain spray / sway motion would need dynamic parents outside the KIT set.
// INTEGRATOR: import { buildParksPlazas } in city-builder.js and call it inside the
//   section-15 block between chunkingActive=true/false, passing the same api object
//   given to applyHyperDensity. Returns a stats object (recorded, no RNG consumed).
// ANCHORS:
//   DOWNTOWN_COURTYARD = { x: 210, z: 140, r: 26 } Penn Quarter fountain campus (not embassy Dupont).
//   DUPONT_EMBASSY = { x: -224, z: 704, r: 26 } true Dupont Circle / embassy holo-fountain (MODULE D).
//   POCKET_PLAZAS P1..P4 around (168..252, 96..184). STATUE_ROW x 176..244 z 188.
//   GARDEN_BEDS grid (150..190, 200..240). CHESS_GROVE (232, 214). AMPHITHEATER (120, 250, r 34).
export function buildParksPlazas(api) {
  const { M, addBox, addCyl, addSphere, addSurfaceBox, addAABBCollider,
    getDistrictAt, rand, isWaterAt, isPointInAnyCircle, towers } = api;
  const buildDetail = (api.detail === undefined || api.detail === null) ? 3 : (api.detail | 0);
  const heavy = buildDetail > 0;
  const R = () => rand();
  void getDistrictAt; void isWaterAt; void isPointInAnyCircle; void towers;
  const stats = { coping: 0, rails: 0, jets: 0, spouts: 0, benches: 0, pergola: 0,
    rafters: 0, planters: 0, kiosks: 0, bollards: 0, lamps: 0, statues: 0, urns: 0,
    beds: 0, hedges: 0, topiary: 0, flowers: 0, trellis: 0, tables: 0, squares: 0,
    stools: 0, steps: 0, pilasters: 0, signs: 0, walls: 0, colliders: 0, dupontEmbassy: 0 };
  const DCX = 210, DCZ = 140, BASIN_R = 26;

  // ---- MODULE 1: Downtown courtyard fountain (Penn Quarter campus; see MODULE D for real Dupont) ----
  addSurfaceBox(210.000, -0.250, 140.000, 58.000, 0.500, 58.000, 0.000, { kind: 'courtyard' });
  // basin coping segment dupont-0 (angle 0.0deg)
  addBox(M.marbleDark, 236.000, 0.550, 140.000, 4.400, 1.100, 1.700, 0.000, false, {});
  addBox(M.marble, 236.000, 1.180, 140.000, 4.400, 0.280, 2.000, 0.000, false, {});
  addBox(M.concrete, 236.000, -0.150, 140.000, 4.400, 0.900, 1.400, 0.000, false, {});
  addBox(M.concrete, 236.000, 1.320, 140.000, 4.400, 0.120, 0.500, 0.000, false, {});
  addBox(M.capitolPlaza, 234.600, 0.200, 140.000, 4.400, 0.250, 1.200, 0.000, false, {});
  stats.coping++;
  // basin coping segment dupont-1 (angle 9.0deg)
  addBox(M.marbleDark, 235.680, 0.550, 144.067, 4.400, 1.100, 1.700, -0.157, false, {});
  addBox(M.marble, 235.680, 1.180, 144.067, 4.400, 0.280, 2.000, -0.157, false, {});
  addBox(M.concrete, 235.680, -0.150, 144.067, 4.400, 0.900, 1.400, -0.157, false, {});
  addBox(M.concrete, 235.680, 1.320, 144.067, 4.400, 0.120, 0.500, -0.157, false, {});
  addBox(M.capitolPlaza, 234.297, 0.200, 143.848, 4.400, 0.250, 1.200, -0.157, false, {});
  stats.coping++;
  // basin coping segment dupont-2 (angle 18.0deg)
  addBox(M.marbleDark, 234.727, 0.550, 148.034, 4.400, 1.100, 1.700, -0.314, false, {});
  addBox(M.marble, 234.727, 1.180, 148.034, 4.400, 0.280, 2.000, -0.314, false, {});
  addBox(M.concrete, 234.727, -0.150, 148.034, 4.400, 0.900, 1.400, -0.314, false, {});
  addBox(M.concrete, 234.727, 1.320, 148.034, 4.400, 0.120, 0.500, -0.314, false, {});
  addBox(M.capitolPlaza, 233.396, 0.200, 147.602, 4.400, 0.250, 1.200, -0.314, false, {});
  stats.coping++;
  // basin coping segment dupont-3 (angle 27.0deg)
  addBox(M.marbleDark, 233.166, 0.550, 151.804, 4.400, 1.100, 1.700, -0.471, false, {});
  addBox(M.marble, 233.166, 1.180, 151.804, 4.400, 0.280, 2.000, -0.471, false, {});
  addBox(M.concrete, 233.166, -0.150, 151.804, 4.400, 0.900, 1.400, -0.471, false, {});
  addBox(M.concrete, 233.166, 1.320, 151.804, 4.400, 0.120, 0.500, -0.471, false, {});
  addBox(M.capitolPlaza, 231.919, 0.200, 151.168, 4.400, 0.250, 1.200, -0.471, false, {});
  stats.coping++;
  // basin coping segment dupont-4 (angle 36.0deg)
  addBox(M.marbleDark, 231.034, 0.550, 155.282, 4.400, 1.100, 1.700, -0.628, false, {});
  addBox(M.marble, 231.034, 1.180, 155.282, 4.400, 0.280, 2.000, -0.628, false, {});
  addBox(M.concrete, 231.034, -0.150, 155.282, 4.400, 0.900, 1.400, -0.628, false, {});
  addBox(M.concrete, 231.034, 1.320, 155.282, 4.400, 0.120, 0.500, -0.628, false, {});
  addBox(M.capitolPlaza, 229.902, 0.200, 154.460, 4.400, 0.250, 1.200, -0.628, false, {});
  stats.coping++;
  // basin coping segment dupont-5 (angle 45.0deg)
  addBox(M.marbleDark, 228.385, 0.550, 158.385, 4.400, 1.100, 1.700, -0.785, false, {});
  addBox(M.marble, 228.385, 1.180, 158.385, 4.400, 0.280, 2.000, -0.785, false, {});
  addBox(M.concrete, 228.385, -0.150, 158.385, 4.400, 0.900, 1.400, -0.785, false, {});
  addBox(M.concrete, 228.385, 1.320, 158.385, 4.400, 0.120, 0.500, -0.785, false, {});
  addBox(M.capitolPlaza, 227.395, 0.200, 157.395, 4.400, 0.250, 1.200, -0.785, false, {});
  stats.coping++;
  // basin coping segment dupont-6 (angle 54.0deg)
  addBox(M.marbleDark, 225.282, 0.550, 161.034, 4.400, 1.100, 1.700, -0.942, false, {});
  addBox(M.marble, 225.282, 1.180, 161.034, 4.400, 0.280, 2.000, -0.942, false, {});
  addBox(M.concrete, 225.282, -0.150, 161.034, 4.400, 0.900, 1.400, -0.942, false, {});
  addBox(M.concrete, 225.282, 1.320, 161.034, 4.400, 0.120, 0.500, -0.942, false, {});
  addBox(M.capitolPlaza, 224.460, 0.200, 159.902, 4.400, 0.250, 1.200, -0.942, false, {});
  stats.coping++;
  // basin coping segment dupont-7 (angle 63.0deg)
  addBox(M.marbleDark, 221.804, 0.550, 163.166, 4.400, 1.100, 1.700, -1.100, false, {});
  addBox(M.marble, 221.804, 1.180, 163.166, 4.400, 0.280, 2.000, -1.100, false, {});
  addBox(M.concrete, 221.804, -0.150, 163.166, 4.400, 0.900, 1.400, -1.100, false, {});
  addBox(M.concrete, 221.804, 1.320, 163.166, 4.400, 0.120, 0.500, -1.100, false, {});
  addBox(M.capitolPlaza, 221.168, 0.200, 161.919, 4.400, 0.250, 1.200, -1.100, false, {});
  stats.coping++;
  // basin coping segment dupont-8 (angle 72.0deg)
  addBox(M.marbleDark, 218.034, 0.550, 164.727, 4.400, 1.100, 1.700, -1.257, false, {});
  addBox(M.marble, 218.034, 1.180, 164.727, 4.400, 0.280, 2.000, -1.257, false, {});
  addBox(M.concrete, 218.034, -0.150, 164.727, 4.400, 0.900, 1.400, -1.257, false, {});
  addBox(M.concrete, 218.034, 1.320, 164.727, 4.400, 0.120, 0.500, -1.257, false, {});
  addBox(M.capitolPlaza, 217.602, 0.200, 163.396, 4.400, 0.250, 1.200, -1.257, false, {});
  stats.coping++;
  // basin coping segment dupont-9 (angle 81.0deg)
  addBox(M.marbleDark, 214.067, 0.550, 165.680, 4.400, 1.100, 1.700, -1.414, false, {});
  addBox(M.marble, 214.067, 1.180, 165.680, 4.400, 0.280, 2.000, -1.414, false, {});
  addBox(M.concrete, 214.067, -0.150, 165.680, 4.400, 0.900, 1.400, -1.414, false, {});
  addBox(M.concrete, 214.067, 1.320, 165.680, 4.400, 0.120, 0.500, -1.414, false, {});
  addBox(M.capitolPlaza, 213.848, 0.200, 164.297, 4.400, 0.250, 1.200, -1.414, false, {});
  stats.coping++;
  // basin coping segment dupont-10 (angle 90.0deg)
  addBox(M.marbleDark, 210.000, 0.550, 166.000, 4.400, 1.100, 1.700, -1.571, false, {});
  addBox(M.marble, 210.000, 1.180, 166.000, 4.400, 0.280, 2.000, -1.571, false, {});
  addBox(M.concrete, 210.000, -0.150, 166.000, 4.400, 0.900, 1.400, -1.571, false, {});
  addBox(M.concrete, 210.000, 1.320, 166.000, 4.400, 0.120, 0.500, -1.571, false, {});
  addBox(M.capitolPlaza, 210.000, 0.200, 164.600, 4.400, 0.250, 1.200, -1.571, false, {});
  stats.coping++;
  // basin coping segment dupont-11 (angle 99.0deg)
  addBox(M.marbleDark, 205.933, 0.550, 165.680, 4.400, 1.100, 1.700, -1.728, false, {});
  addBox(M.marble, 205.933, 1.180, 165.680, 4.400, 0.280, 2.000, -1.728, false, {});
  addBox(M.concrete, 205.933, -0.150, 165.680, 4.400, 0.900, 1.400, -1.728, false, {});
  addBox(M.concrete, 205.933, 1.320, 165.680, 4.400, 0.120, 0.500, -1.728, false, {});
  addBox(M.capitolPlaza, 206.152, 0.200, 164.297, 4.400, 0.250, 1.200, -1.728, false, {});
  stats.coping++;
  // basin coping segment dupont-12 (angle 108.0deg)
  addBox(M.marbleDark, 201.966, 0.550, 164.727, 4.400, 1.100, 1.700, -1.885, false, {});
  addBox(M.marble, 201.966, 1.180, 164.727, 4.400, 0.280, 2.000, -1.885, false, {});
  addBox(M.concrete, 201.966, -0.150, 164.727, 4.400, 0.900, 1.400, -1.885, false, {});
  addBox(M.concrete, 201.966, 1.320, 164.727, 4.400, 0.120, 0.500, -1.885, false, {});
  addBox(M.capitolPlaza, 202.398, 0.200, 163.396, 4.400, 0.250, 1.200, -1.885, false, {});
  stats.coping++;
  // basin coping segment dupont-13 (angle 117.0deg)
  addBox(M.marbleDark, 198.196, 0.550, 163.166, 4.400, 1.100, 1.700, -2.042, false, {});
  addBox(M.marble, 198.196, 1.180, 163.166, 4.400, 0.280, 2.000, -2.042, false, {});
  addBox(M.concrete, 198.196, -0.150, 163.166, 4.400, 0.900, 1.400, -2.042, false, {});
  addBox(M.concrete, 198.196, 1.320, 163.166, 4.400, 0.120, 0.500, -2.042, false, {});
  addBox(M.capitolPlaza, 198.832, 0.200, 161.919, 4.400, 0.250, 1.200, -2.042, false, {});
  stats.coping++;
  // basin coping segment dupont-14 (angle 126.0deg)
  addBox(M.marbleDark, 194.718, 0.550, 161.034, 4.400, 1.100, 1.700, -2.199, false, {});
  addBox(M.marble, 194.718, 1.180, 161.034, 4.400, 0.280, 2.000, -2.199, false, {});
  addBox(M.concrete, 194.718, -0.150, 161.034, 4.400, 0.900, 1.400, -2.199, false, {});
  addBox(M.concrete, 194.718, 1.320, 161.034, 4.400, 0.120, 0.500, -2.199, false, {});
  addBox(M.capitolPlaza, 195.540, 0.200, 159.902, 4.400, 0.250, 1.200, -2.199, false, {});
  stats.coping++;
  // basin coping segment dupont-15 (angle 135.0deg)
  addBox(M.marbleDark, 191.615, 0.550, 158.385, 4.400, 1.100, 1.700, -2.356, false, {});
  addBox(M.marble, 191.615, 1.180, 158.385, 4.400, 0.280, 2.000, -2.356, false, {});
  addBox(M.concrete, 191.615, -0.150, 158.385, 4.400, 0.900, 1.400, -2.356, false, {});
  addBox(M.concrete, 191.615, 1.320, 158.385, 4.400, 0.120, 0.500, -2.356, false, {});
  addBox(M.capitolPlaza, 192.605, 0.200, 157.395, 4.400, 0.250, 1.200, -2.356, false, {});
  stats.coping++;
  // basin coping segment dupont-16 (angle 144.0deg)
  addBox(M.marbleDark, 188.966, 0.550, 155.282, 4.400, 1.100, 1.700, -2.513, false, {});
  addBox(M.marble, 188.966, 1.180, 155.282, 4.400, 0.280, 2.000, -2.513, false, {});
  addBox(M.concrete, 188.966, -0.150, 155.282, 4.400, 0.900, 1.400, -2.513, false, {});
  addBox(M.concrete, 188.966, 1.320, 155.282, 4.400, 0.120, 0.500, -2.513, false, {});
  addBox(M.capitolPlaza, 190.098, 0.200, 154.460, 4.400, 0.250, 1.200, -2.513, false, {});
  stats.coping++;
  // basin coping segment dupont-17 (angle 153.0deg)
  addBox(M.marbleDark, 186.834, 0.550, 151.804, 4.400, 1.100, 1.700, -2.670, false, {});
  addBox(M.marble, 186.834, 1.180, 151.804, 4.400, 0.280, 2.000, -2.670, false, {});
  addBox(M.concrete, 186.834, -0.150, 151.804, 4.400, 0.900, 1.400, -2.670, false, {});
  addBox(M.concrete, 186.834, 1.320, 151.804, 4.400, 0.120, 0.500, -2.670, false, {});
  addBox(M.capitolPlaza, 188.081, 0.200, 151.168, 4.400, 0.250, 1.200, -2.670, false, {});
  stats.coping++;
  // basin coping segment dupont-18 (angle 162.0deg)
  addBox(M.marbleDark, 185.273, 0.550, 148.034, 4.400, 1.100, 1.700, -2.827, false, {});
  addBox(M.marble, 185.273, 1.180, 148.034, 4.400, 0.280, 2.000, -2.827, false, {});
  addBox(M.concrete, 185.273, -0.150, 148.034, 4.400, 0.900, 1.400, -2.827, false, {});
  addBox(M.concrete, 185.273, 1.320, 148.034, 4.400, 0.120, 0.500, -2.827, false, {});
  addBox(M.capitolPlaza, 186.604, 0.200, 147.602, 4.400, 0.250, 1.200, -2.827, false, {});
  stats.coping++;
  // basin coping segment dupont-19 (angle 171.0deg)
  addBox(M.marbleDark, 184.320, 0.550, 144.067, 4.400, 1.100, 1.700, -2.985, false, {});
  addBox(M.marble, 184.320, 1.180, 144.067, 4.400, 0.280, 2.000, -2.985, false, {});
  addBox(M.concrete, 184.320, -0.150, 144.067, 4.400, 0.900, 1.400, -2.985, false, {});
  addBox(M.concrete, 184.320, 1.320, 144.067, 4.400, 0.120, 0.500, -2.985, false, {});
  addBox(M.capitolPlaza, 185.703, 0.200, 143.848, 4.400, 0.250, 1.200, -2.985, false, {});
  stats.coping++;
  // basin coping segment dupont-20 (angle 180.0deg)
  addBox(M.marbleDark, 184.000, 0.550, 140.000, 4.400, 1.100, 1.700, -3.142, false, {});
  addBox(M.marble, 184.000, 1.180, 140.000, 4.400, 0.280, 2.000, -3.142, false, {});
  addBox(M.concrete, 184.000, -0.150, 140.000, 4.400, 0.900, 1.400, -3.142, false, {});
  addBox(M.concrete, 184.000, 1.320, 140.000, 4.400, 0.120, 0.500, -3.142, false, {});
  addBox(M.capitolPlaza, 185.400, 0.200, 140.000, 4.400, 0.250, 1.200, -3.142, false, {});
  stats.coping++;
  // basin coping segment dupont-21 (angle 189.0deg)
  addBox(M.marbleDark, 184.320, 0.550, 135.933, 4.400, 1.100, 1.700, -3.299, false, {});
  addBox(M.marble, 184.320, 1.180, 135.933, 4.400, 0.280, 2.000, -3.299, false, {});
  addBox(M.concrete, 184.320, -0.150, 135.933, 4.400, 0.900, 1.400, -3.299, false, {});
  addBox(M.concrete, 184.320, 1.320, 135.933, 4.400, 0.120, 0.500, -3.299, false, {});
  addBox(M.capitolPlaza, 185.703, 0.200, 136.152, 4.400, 0.250, 1.200, -3.299, false, {});
  stats.coping++;
  // basin coping segment dupont-22 (angle 198.0deg)
  addBox(M.marbleDark, 185.273, 0.550, 131.966, 4.400, 1.100, 1.700, -3.456, false, {});
  addBox(M.marble, 185.273, 1.180, 131.966, 4.400, 0.280, 2.000, -3.456, false, {});
  addBox(M.concrete, 185.273, -0.150, 131.966, 4.400, 0.900, 1.400, -3.456, false, {});
  addBox(M.concrete, 185.273, 1.320, 131.966, 4.400, 0.120, 0.500, -3.456, false, {});
  addBox(M.capitolPlaza, 186.604, 0.200, 132.398, 4.400, 0.250, 1.200, -3.456, false, {});
  stats.coping++;
  // basin coping segment dupont-23 (angle 207.0deg)
  addBox(M.marbleDark, 186.834, 0.550, 128.196, 4.400, 1.100, 1.700, -3.613, false, {});
  addBox(M.marble, 186.834, 1.180, 128.196, 4.400, 0.280, 2.000, -3.613, false, {});
  addBox(M.concrete, 186.834, -0.150, 128.196, 4.400, 0.900, 1.400, -3.613, false, {});
  addBox(M.concrete, 186.834, 1.320, 128.196, 4.400, 0.120, 0.500, -3.613, false, {});
  addBox(M.capitolPlaza, 188.081, 0.200, 128.832, 4.400, 0.250, 1.200, -3.613, false, {});
  stats.coping++;
  // basin coping segment dupont-24 (angle 216.0deg)
  addBox(M.marbleDark, 188.966, 0.550, 124.718, 4.400, 1.100, 1.700, -3.770, false, {});
  addBox(M.marble, 188.966, 1.180, 124.718, 4.400, 0.280, 2.000, -3.770, false, {});
  addBox(M.concrete, 188.966, -0.150, 124.718, 4.400, 0.900, 1.400, -3.770, false, {});
  addBox(M.concrete, 188.966, 1.320, 124.718, 4.400, 0.120, 0.500, -3.770, false, {});
  addBox(M.capitolPlaza, 190.098, 0.200, 125.540, 4.400, 0.250, 1.200, -3.770, false, {});
  stats.coping++;
  // basin coping segment dupont-25 (angle 225.0deg)
  addBox(M.marbleDark, 191.615, 0.550, 121.615, 4.400, 1.100, 1.700, -3.927, false, {});
  addBox(M.marble, 191.615, 1.180, 121.615, 4.400, 0.280, 2.000, -3.927, false, {});
  addBox(M.concrete, 191.615, -0.150, 121.615, 4.400, 0.900, 1.400, -3.927, false, {});
  addBox(M.concrete, 191.615, 1.320, 121.615, 4.400, 0.120, 0.500, -3.927, false, {});
  addBox(M.capitolPlaza, 192.605, 0.200, 122.605, 4.400, 0.250, 1.200, -3.927, false, {});
  stats.coping++;
  // basin coping segment dupont-26 (angle 234.0deg)
  addBox(M.marbleDark, 194.718, 0.550, 118.966, 4.400, 1.100, 1.700, -4.084, false, {});
  addBox(M.marble, 194.718, 1.180, 118.966, 4.400, 0.280, 2.000, -4.084, false, {});
  addBox(M.concrete, 194.718, -0.150, 118.966, 4.400, 0.900, 1.400, -4.084, false, {});
  addBox(M.concrete, 194.718, 1.320, 118.966, 4.400, 0.120, 0.500, -4.084, false, {});
  addBox(M.capitolPlaza, 195.540, 0.200, 120.098, 4.400, 0.250, 1.200, -4.084, false, {});
  stats.coping++;
  // basin coping segment dupont-27 (angle 243.0deg)
  addBox(M.marbleDark, 198.196, 0.550, 116.834, 4.400, 1.100, 1.700, -4.241, false, {});
  addBox(M.marble, 198.196, 1.180, 116.834, 4.400, 0.280, 2.000, -4.241, false, {});
  addBox(M.concrete, 198.196, -0.150, 116.834, 4.400, 0.900, 1.400, -4.241, false, {});
  addBox(M.concrete, 198.196, 1.320, 116.834, 4.400, 0.120, 0.500, -4.241, false, {});
  addBox(M.capitolPlaza, 198.832, 0.200, 118.081, 4.400, 0.250, 1.200, -4.241, false, {});
  stats.coping++;
  // basin coping segment dupont-28 (angle 252.0deg)
  addBox(M.marbleDark, 201.966, 0.550, 115.273, 4.400, 1.100, 1.700, -4.398, false, {});
  addBox(M.marble, 201.966, 1.180, 115.273, 4.400, 0.280, 2.000, -4.398, false, {});
  addBox(M.concrete, 201.966, -0.150, 115.273, 4.400, 0.900, 1.400, -4.398, false, {});
  addBox(M.concrete, 201.966, 1.320, 115.273, 4.400, 0.120, 0.500, -4.398, false, {});
  addBox(M.capitolPlaza, 202.398, 0.200, 116.604, 4.400, 0.250, 1.200, -4.398, false, {});
  stats.coping++;
  // basin coping segment dupont-29 (angle 261.0deg)
  addBox(M.marbleDark, 205.933, 0.550, 114.320, 4.400, 1.100, 1.700, -4.555, false, {});
  addBox(M.marble, 205.933, 1.180, 114.320, 4.400, 0.280, 2.000, -4.555, false, {});
  addBox(M.concrete, 205.933, -0.150, 114.320, 4.400, 0.900, 1.400, -4.555, false, {});
  addBox(M.concrete, 205.933, 1.320, 114.320, 4.400, 0.120, 0.500, -4.555, false, {});
  addBox(M.capitolPlaza, 206.152, 0.200, 115.703, 4.400, 0.250, 1.200, -4.555, false, {});
  stats.coping++;
  // basin coping segment dupont-30 (angle 270.0deg)
  addBox(M.marbleDark, 210.000, 0.550, 114.000, 4.400, 1.100, 1.700, -4.712, false, {});
  addBox(M.marble, 210.000, 1.180, 114.000, 4.400, 0.280, 2.000, -4.712, false, {});
  addBox(M.concrete, 210.000, -0.150, 114.000, 4.400, 0.900, 1.400, -4.712, false, {});
  addBox(M.concrete, 210.000, 1.320, 114.000, 4.400, 0.120, 0.500, -4.712, false, {});
  addBox(M.capitolPlaza, 210.000, 0.200, 115.400, 4.400, 0.250, 1.200, -4.712, false, {});
  stats.coping++;
  // basin coping segment dupont-31 (angle 279.0deg)
  addBox(M.marbleDark, 214.067, 0.550, 114.320, 4.400, 1.100, 1.700, -4.869, false, {});
  addBox(M.marble, 214.067, 1.180, 114.320, 4.400, 0.280, 2.000, -4.869, false, {});
  addBox(M.concrete, 214.067, -0.150, 114.320, 4.400, 0.900, 1.400, -4.869, false, {});
  addBox(M.concrete, 214.067, 1.320, 114.320, 4.400, 0.120, 0.500, -4.869, false, {});
  addBox(M.capitolPlaza, 213.848, 0.200, 115.703, 4.400, 0.250, 1.200, -4.869, false, {});
  stats.coping++;
  // basin coping segment dupont-32 (angle 288.0deg)
  addBox(M.marbleDark, 218.034, 0.550, 115.273, 4.400, 1.100, 1.700, -5.027, false, {});
  addBox(M.marble, 218.034, 1.180, 115.273, 4.400, 0.280, 2.000, -5.027, false, {});
  addBox(M.concrete, 218.034, -0.150, 115.273, 4.400, 0.900, 1.400, -5.027, false, {});
  addBox(M.concrete, 218.034, 1.320, 115.273, 4.400, 0.120, 0.500, -5.027, false, {});
  addBox(M.capitolPlaza, 217.602, 0.200, 116.604, 4.400, 0.250, 1.200, -5.027, false, {});
  stats.coping++;
  // basin coping segment dupont-33 (angle 297.0deg)
  addBox(M.marbleDark, 221.804, 0.550, 116.834, 4.400, 1.100, 1.700, -5.184, false, {});
  addBox(M.marble, 221.804, 1.180, 116.834, 4.400, 0.280, 2.000, -5.184, false, {});
  addBox(M.concrete, 221.804, -0.150, 116.834, 4.400, 0.900, 1.400, -5.184, false, {});
  addBox(M.concrete, 221.804, 1.320, 116.834, 4.400, 0.120, 0.500, -5.184, false, {});
  addBox(M.capitolPlaza, 221.168, 0.200, 118.081, 4.400, 0.250, 1.200, -5.184, false, {});
  stats.coping++;
  // basin coping segment dupont-34 (angle 306.0deg)
  addBox(M.marbleDark, 225.282, 0.550, 118.966, 4.400, 1.100, 1.700, -5.341, false, {});
  addBox(M.marble, 225.282, 1.180, 118.966, 4.400, 0.280, 2.000, -5.341, false, {});
  addBox(M.concrete, 225.282, -0.150, 118.966, 4.400, 0.900, 1.400, -5.341, false, {});
  addBox(M.concrete, 225.282, 1.320, 118.966, 4.400, 0.120, 0.500, -5.341, false, {});
  addBox(M.capitolPlaza, 224.460, 0.200, 120.098, 4.400, 0.250, 1.200, -5.341, false, {});
  stats.coping++;
  // basin coping segment dupont-35 (angle 315.0deg)
  addBox(M.marbleDark, 228.385, 0.550, 121.615, 4.400, 1.100, 1.700, -5.498, false, {});
  addBox(M.marble, 228.385, 1.180, 121.615, 4.400, 0.280, 2.000, -5.498, false, {});
  addBox(M.concrete, 228.385, -0.150, 121.615, 4.400, 0.900, 1.400, -5.498, false, {});
  addBox(M.concrete, 228.385, 1.320, 121.615, 4.400, 0.120, 0.500, -5.498, false, {});
  addBox(M.capitolPlaza, 227.395, 0.200, 122.605, 4.400, 0.250, 1.200, -5.498, false, {});
  stats.coping++;
  // basin coping segment dupont-36 (angle 324.0deg)
  addBox(M.marbleDark, 231.034, 0.550, 124.718, 4.400, 1.100, 1.700, -5.655, false, {});
  addBox(M.marble, 231.034, 1.180, 124.718, 4.400, 0.280, 2.000, -5.655, false, {});
  addBox(M.concrete, 231.034, -0.150, 124.718, 4.400, 0.900, 1.400, -5.655, false, {});
  addBox(M.concrete, 231.034, 1.320, 124.718, 4.400, 0.120, 0.500, -5.655, false, {});
  addBox(M.capitolPlaza, 229.902, 0.200, 125.540, 4.400, 0.250, 1.200, -5.655, false, {});
  stats.coping++;
  // basin coping segment dupont-37 (angle 333.0deg)
  addBox(M.marbleDark, 233.166, 0.550, 128.196, 4.400, 1.100, 1.700, -5.812, false, {});
  addBox(M.marble, 233.166, 1.180, 128.196, 4.400, 0.280, 2.000, -5.812, false, {});
  addBox(M.concrete, 233.166, -0.150, 128.196, 4.400, 0.900, 1.400, -5.812, false, {});
  addBox(M.concrete, 233.166, 1.320, 128.196, 4.400, 0.120, 0.500, -5.812, false, {});
  addBox(M.capitolPlaza, 231.919, 0.200, 128.832, 4.400, 0.250, 1.200, -5.812, false, {});
  stats.coping++;
  // basin coping segment dupont-38 (angle 342.0deg)
  addBox(M.marbleDark, 234.727, 0.550, 131.966, 4.400, 1.100, 1.700, -5.969, false, {});
  addBox(M.marble, 234.727, 1.180, 131.966, 4.400, 0.280, 2.000, -5.969, false, {});
  addBox(M.concrete, 234.727, -0.150, 131.966, 4.400, 0.900, 1.400, -5.969, false, {});
  addBox(M.concrete, 234.727, 1.320, 131.966, 4.400, 0.120, 0.500, -5.969, false, {});
  addBox(M.capitolPlaza, 233.396, 0.200, 132.398, 4.400, 0.250, 1.200, -5.969, false, {});
  stats.coping++;
  // basin coping segment dupont-39 (angle 351.0deg)
  addBox(M.marbleDark, 235.680, 0.550, 135.933, 4.400, 1.100, 1.700, -6.126, false, {});
  addBox(M.marble, 235.680, 1.180, 135.933, 4.400, 0.280, 2.000, -6.126, false, {});
  addBox(M.concrete, 235.680, -0.150, 135.933, 4.400, 0.900, 1.400, -6.126, false, {});
  addBox(M.concrete, 235.680, 1.320, 135.933, 4.400, 0.120, 0.500, -6.126, false, {});
  addBox(M.capitolPlaza, 234.297, 0.200, 136.152, 4.400, 0.250, 1.200, -6.126, false, {});
  stats.coping++;
  // basin water sheets (3 stacked discs)
  addCyl(M.water, 210.000, 0.620, 140.000, 49.600, 0.180, false, {});
  addCyl(M.water, 210.000, 2.420, 140.000, 12.000, 0.160, false, {});
  addCyl(M.water, 210.000, 4.320, 140.000, 6.000, 0.140, false, {});
  // central pedestal tiers P0..P4 + finial orb
  addCyl(M.marble, 210.000, 1.200, 140.000, 16.000, 0.900, false, {});
  addCyl(M.marbleDark, 210.000, 1.750, 140.000, 16.700, 0.280, false, {});
  stats.coping++; // pedestal tier dupont-ped-0
  addCyl(M.marble, 210.000, 2.300, 140.000, 12.000, 0.900, false, {});
  addCyl(M.marbleDark, 210.000, 2.850, 140.000, 12.700, 0.280, false, {});
  stats.coping++; // pedestal tier dupont-ped-1
  addCyl(M.marble, 210.000, 3.400, 140.000, 8.000, 0.900, false, {});
  addCyl(M.marbleDark, 210.000, 3.950, 140.000, 8.700, 0.280, false, {});
  stats.coping++; // pedestal tier dupont-ped-2
  addCyl(M.marble, 210.000, 4.400, 140.000, 5.000, 0.900, false, {});
  addCyl(M.marbleDark, 210.000, 4.950, 140.000, 5.700, 0.280, false, {});
  stats.coping++; // pedestal tier dupont-ped-3
  addCyl(M.marble, 210.000, 5.300, 140.000, 2.600, 0.900, false, {});
  addCyl(M.marbleDark, 210.000, 5.850, 140.000, 3.300, 0.280, false, {});
  stats.coping++; // pedestal tier dupont-ped-4
  addCyl(M.steel, 210.000, 6.100, 140.000, 0.500, 1.200, false, {});
  addSphere(M.neonGold, 210.000, 7.000, 140.000, 0.900, 0.900, 0.900);
  // fountain jet dupont-jet-0
  addCyl(M.steel, 219.500, 1.100, 140.000, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 219.500, 2.000, 140.000, 0.280, 0.500, 0.280);
  addCyl(M.water, 219.500, 2.900, 140.000, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-1
  addCyl(M.steel, 219.176, 1.100, 142.459, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 219.176, 2.000, 142.459, 0.280, 0.500, 0.280);
  addCyl(M.water, 219.176, 2.900, 142.459, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-2
  addCyl(M.steel, 218.227, 1.100, 144.750, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 218.227, 2.000, 144.750, 0.280, 0.500, 0.280);
  addCyl(M.water, 218.227, 2.900, 144.750, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-3
  addCyl(M.steel, 216.718, 1.100, 146.718, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 216.718, 2.000, 146.718, 0.280, 0.500, 0.280);
  addCyl(M.water, 216.718, 2.900, 146.718, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-4
  addCyl(M.steel, 214.750, 1.100, 148.227, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 214.750, 2.000, 148.227, 0.280, 0.500, 0.280);
  addCyl(M.water, 214.750, 2.900, 148.227, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-5
  addCyl(M.steel, 212.459, 1.100, 149.176, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 212.459, 2.000, 149.176, 0.280, 0.500, 0.280);
  addCyl(M.water, 212.459, 2.900, 149.176, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-6
  addCyl(M.steel, 210.000, 1.100, 149.500, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 210.000, 2.000, 149.500, 0.280, 0.500, 0.280);
  addCyl(M.water, 210.000, 2.900, 149.500, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-7
  addCyl(M.steel, 207.541, 1.100, 149.176, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 207.541, 2.000, 149.176, 0.280, 0.500, 0.280);
  addCyl(M.water, 207.541, 2.900, 149.176, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-8
  addCyl(M.steel, 205.250, 1.100, 148.227, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 205.250, 2.000, 148.227, 0.280, 0.500, 0.280);
  addCyl(M.water, 205.250, 2.900, 148.227, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-9
  addCyl(M.steel, 203.282, 1.100, 146.718, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 203.282, 2.000, 146.718, 0.280, 0.500, 0.280);
  addCyl(M.water, 203.282, 2.900, 146.718, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-10
  addCyl(M.steel, 201.773, 1.100, 144.750, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 201.773, 2.000, 144.750, 0.280, 0.500, 0.280);
  addCyl(M.water, 201.773, 2.900, 144.750, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-11
  addCyl(M.steel, 200.824, 1.100, 142.459, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 200.824, 2.000, 142.459, 0.280, 0.500, 0.280);
  addCyl(M.water, 200.824, 2.900, 142.459, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-12
  addCyl(M.steel, 200.500, 1.100, 140.000, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 200.500, 2.000, 140.000, 0.280, 0.500, 0.280);
  addCyl(M.water, 200.500, 2.900, 140.000, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-13
  addCyl(M.steel, 200.824, 1.100, 137.541, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 200.824, 2.000, 137.541, 0.280, 0.500, 0.280);
  addCyl(M.water, 200.824, 2.900, 137.541, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-14
  addCyl(M.steel, 201.773, 1.100, 135.250, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 201.773, 2.000, 135.250, 0.280, 0.500, 0.280);
  addCyl(M.water, 201.773, 2.900, 135.250, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-15
  addCyl(M.steel, 203.282, 1.100, 133.282, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 203.282, 2.000, 133.282, 0.280, 0.500, 0.280);
  addCyl(M.water, 203.282, 2.900, 133.282, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-16
  addCyl(M.steel, 205.250, 1.100, 131.773, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 205.250, 2.000, 131.773, 0.280, 0.500, 0.280);
  addCyl(M.water, 205.250, 2.900, 131.773, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-17
  addCyl(M.steel, 207.541, 1.100, 130.824, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 207.541, 2.000, 130.824, 0.280, 0.500, 0.280);
  addCyl(M.water, 207.541, 2.900, 130.824, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-18
  addCyl(M.steel, 210.000, 1.100, 130.500, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 210.000, 2.000, 130.500, 0.280, 0.500, 0.280);
  addCyl(M.water, 210.000, 2.900, 130.500, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-19
  addCyl(M.steel, 212.459, 1.100, 130.824, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 212.459, 2.000, 130.824, 0.280, 0.500, 0.280);
  addCyl(M.water, 212.459, 2.900, 130.824, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-20
  addCyl(M.steel, 214.750, 1.100, 131.773, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 214.750, 2.000, 131.773, 0.280, 0.500, 0.280);
  addCyl(M.water, 214.750, 2.900, 131.773, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-21
  addCyl(M.steel, 216.718, 1.100, 133.282, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 216.718, 2.000, 133.282, 0.280, 0.500, 0.280);
  addCyl(M.water, 216.718, 2.900, 133.282, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-22
  addCyl(M.steel, 218.227, 1.100, 135.250, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 218.227, 2.000, 135.250, 0.280, 0.500, 0.280);
  addCyl(M.water, 218.227, 2.900, 135.250, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain jet dupont-jet-23
  addCyl(M.steel, 219.176, 1.100, 137.541, 0.350, 1.400, false, {});
  addSphere(M.glassDark, 219.176, 2.000, 137.541, 0.280, 0.500, 0.280);
  addCyl(M.water, 219.176, 2.900, 137.541, 0.160, 1.600, false, {});
  stats.jets++;
  // fountain upper jet dupont-ujet-0
  addCyl(M.steel, 214.059, 2.900, 141.080, 0.300, 1.200, false, {});
  addSphere(M.glassDark, 214.059, 3.700, 141.080, 0.240, 0.440, 0.240);
  stats.jets++;
  // fountain upper jet dupont-ujet-1
  addCyl(M.steel, 212.975, 2.900, 142.964, 0.300, 1.200, false, {});
  addSphere(M.glassDark, 212.975, 3.700, 142.964, 0.240, 0.440, 0.240);
  stats.jets++;
  // fountain upper jet dupont-ujet-2
  addCyl(M.steel, 211.094, 2.900, 144.055, 0.300, 1.200, false, {});
  addSphere(M.glassDark, 211.094, 3.700, 144.055, 0.240, 0.440, 0.240);
  stats.jets++;
  // fountain upper jet dupont-ujet-3
  addCyl(M.steel, 208.920, 2.900, 144.059, 0.300, 1.200, false, {});
  addSphere(M.glassDark, 208.920, 3.700, 144.059, 0.240, 0.440, 0.240);
  stats.jets++;
  // fountain upper jet dupont-ujet-4
  addCyl(M.steel, 207.036, 2.900, 142.975, 0.300, 1.200, false, {});
  addSphere(M.glassDark, 207.036, 3.700, 142.975, 0.240, 0.440, 0.240);
  stats.jets++;
  // fountain upper jet dupont-ujet-5
  addCyl(M.steel, 205.945, 2.900, 141.094, 0.300, 1.200, false, {});
  addSphere(M.glassDark, 205.945, 3.700, 141.094, 0.240, 0.440, 0.240);
  stats.jets++;
  // fountain upper jet dupont-ujet-6
  addCyl(M.steel, 205.941, 2.900, 138.920, 0.300, 1.200, false, {});
  addSphere(M.glassDark, 205.941, 3.700, 138.920, 0.240, 0.440, 0.240);
  stats.jets++;
  // fountain upper jet dupont-ujet-7
  addCyl(M.steel, 207.025, 2.900, 137.036, 0.300, 1.200, false, {});
  addSphere(M.glassDark, 207.025, 3.700, 137.036, 0.240, 0.440, 0.240);
  stats.jets++;
  // fountain upper jet dupont-ujet-8
  addCyl(M.steel, 208.906, 2.900, 135.945, 0.300, 1.200, false, {});
  addSphere(M.glassDark, 208.906, 3.700, 135.945, 0.240, 0.440, 0.240);
  stats.jets++;
  // fountain upper jet dupont-ujet-9
  addCyl(M.steel, 211.080, 2.900, 135.941, 0.300, 1.200, false, {});
  addSphere(M.glassDark, 211.080, 3.700, 135.941, 0.240, 0.440, 0.240);
  stats.jets++;
  // fountain upper jet dupont-ujet-10
  addCyl(M.steel, 212.964, 2.900, 137.025, 0.300, 1.200, false, {});
  addSphere(M.glassDark, 212.964, 3.700, 137.025, 0.240, 0.440, 0.240);
  stats.jets++;
  // fountain upper jet dupont-ujet-11
  addCyl(M.steel, 214.055, 2.900, 138.906, 0.300, 1.200, false, {});
  addSphere(M.glassDark, 214.055, 3.700, 138.906, 0.240, 0.440, 0.240);
  stats.jets++;
  // lion spout dupont-lion-0 (mane, muzzle, spout barrel, water arc)
  addSphere(M.marbleDark, 223.386, 1.700, 141.750, 1.100, 1.200, 1.100);
  addBox(M.marble, 224.080, 1.450, 141.841, 0.600, 0.500, 0.600, -0.130, false, {});
  addCyl(M.steel, 224.675, 1.350, 141.919, 0.220, 1.100, false, {});
  addCyl(M.water, 225.468, 1.000, 142.022, 0.120, 1.200, false, {});
  addSphere(M.marble, 222.791, 2.350, 141.672, 0.500, 0.400, 0.500);
  stats.spouts++;
  // lion spout dupont-lion-1 (mane, muzzle, spout barrel, water arc)
  addSphere(M.marbleDark, 218.228, 1.700, 150.703, 1.100, 1.200, 1.100);
  addBox(M.marble, 218.655, 1.450, 151.258, 0.600, 0.500, 0.600, -0.915, false, {});
  addCyl(M.steel, 219.020, 1.350, 151.734, 0.220, 1.100, false, {});
  addCyl(M.water, 219.508, 1.000, 152.368, 0.120, 1.200, false, {});
  addSphere(M.marble, 217.862, 2.350, 150.227, 0.500, 0.400, 0.500);
  stats.spouts++;
  // lion spout dupont-lion-2 (mane, muzzle, spout barrel, water arc)
  addSphere(M.marbleDark, 208.250, 1.700, 153.386, 1.100, 1.200, 1.100);
  addBox(M.marble, 208.159, 1.450, 154.080, 0.600, 0.500, 0.600, -1.701, false, {});
  addCyl(M.steel, 208.081, 1.350, 154.675, 0.220, 1.100, false, {});
  addCyl(M.water, 207.978, 1.000, 155.468, 0.120, 1.200, false, {});
  addSphere(M.marble, 208.328, 2.350, 152.791, 0.500, 0.400, 0.500);
  stats.spouts++;
  // lion spout dupont-lion-3 (mane, muzzle, spout barrel, water arc)
  addSphere(M.marbleDark, 199.297, 1.700, 148.228, 1.100, 1.200, 1.100);
  addBox(M.marble, 198.742, 1.450, 148.655, 0.600, 0.500, 0.600, -2.486, false, {});
  addCyl(M.steel, 198.266, 1.350, 149.020, 0.220, 1.100, false, {});
  addCyl(M.water, 197.632, 1.000, 149.508, 0.120, 1.200, false, {});
  addSphere(M.marble, 199.773, 2.350, 147.862, 0.500, 0.400, 0.500);
  stats.spouts++;
  // lion spout dupont-lion-4 (mane, muzzle, spout barrel, water arc)
  addSphere(M.marbleDark, 196.614, 1.700, 138.250, 1.100, 1.200, 1.100);
  addBox(M.marble, 195.920, 1.450, 138.159, 0.600, 0.500, 0.600, -3.272, false, {});
  addCyl(M.steel, 195.325, 1.350, 138.081, 0.220, 1.100, false, {});
  addCyl(M.water, 194.532, 1.000, 137.978, 0.120, 1.200, false, {});
  addSphere(M.marble, 197.209, 2.350, 138.328, 0.500, 0.400, 0.500);
  stats.spouts++;
  // lion spout dupont-lion-5 (mane, muzzle, spout barrel, water arc)
  addSphere(M.marbleDark, 201.772, 1.700, 129.297, 1.100, 1.200, 1.100);
  addBox(M.marble, 201.345, 1.450, 128.742, 0.600, 0.500, 0.600, -4.057, false, {});
  addCyl(M.steel, 200.980, 1.350, 128.266, 0.220, 1.100, false, {});
  addCyl(M.water, 200.492, 1.000, 127.632, 0.120, 1.200, false, {});
  addSphere(M.marble, 202.138, 2.350, 129.773, 0.500, 0.400, 0.500);
  stats.spouts++;
  // lion spout dupont-lion-6 (mane, muzzle, spout barrel, water arc)
  addSphere(M.marbleDark, 211.750, 1.700, 126.614, 1.100, 1.200, 1.100);
  addBox(M.marble, 211.841, 1.450, 125.920, 0.600, 0.500, 0.600, -4.842, false, {});
  addCyl(M.steel, 211.919, 1.350, 125.325, 0.220, 1.100, false, {});
  addCyl(M.water, 212.022, 1.000, 124.532, 0.120, 1.200, false, {});
  addSphere(M.marble, 211.672, 2.350, 127.209, 0.500, 0.400, 0.500);
  stats.spouts++;
  // lion spout dupont-lion-7 (mane, muzzle, spout barrel, water arc)
  addSphere(M.marbleDark, 220.703, 1.700, 131.772, 1.100, 1.200, 1.100);
  addBox(M.marble, 221.258, 1.450, 131.345, 0.600, 0.500, 0.600, -5.628, false, {});
  addCyl(M.steel, 221.734, 1.350, 130.980, 0.220, 1.100, false, {});
  addCyl(M.water, 222.368, 1.000, 130.492, 0.120, 1.200, false, {});
  addSphere(M.marble, 220.227, 2.350, 132.138, 0.500, 0.400, 0.500);
  stats.spouts++;
  // ---- balustrade ring dupont-bal: 32 bays, posts, rails, glass infill ----
  // balustrade bay dupont-bal-0
  addBox(M.marble, 239.400, 0.500, 140.000, 0.550, 1.000, 0.550, 0.000, false, {});
  addSphere(M.marble, 239.400, 1.150, 140.000, 0.700, 0.350, 0.700);
  addBox(M.marble, 239.258, 1.280, 142.882, 5.100, 0.160, 0.400, -0.098, false, {});
  addBox(M.marbleDark, 239.258, 0.450, 142.882, 5.100, 0.140, 0.300, -0.098, false, {});
  addBox(M.glassDark, 239.258, 0.870, 142.882, 4.400, 0.550, 0.080, -0.098, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-1
  addBox(M.marble, 238.835, 0.500, 145.736, 0.550, 1.000, 0.550, -0.196, false, {});
  addSphere(M.marble, 238.835, 1.150, 145.736, 0.700, 0.350, 0.700);
  addBox(M.marble, 238.134, 1.280, 148.534, 5.100, 0.160, 0.400, -0.295, false, {});
  addBox(M.marbleDark, 238.134, 0.450, 148.534, 5.100, 0.140, 0.300, -0.295, false, {});
  addBox(M.glassDark, 238.134, 0.870, 148.534, 4.400, 0.550, 0.080, -0.295, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-2
  addBox(M.marble, 237.162, 0.500, 151.251, 0.550, 1.000, 0.550, -0.393, false, {});
  addSphere(M.marble, 237.162, 1.150, 151.251, 0.700, 0.350, 0.700);
  addBox(M.marble, 235.928, 1.280, 153.859, 5.100, 0.160, 0.400, -0.491, false, {});
  addBox(M.marbleDark, 235.928, 0.450, 153.859, 5.100, 0.140, 0.300, -0.491, false, {});
  addBox(M.glassDark, 235.928, 0.870, 153.859, 4.400, 0.550, 0.080, -0.491, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-3
  addBox(M.marble, 234.445, 0.500, 156.334, 0.550, 1.000, 0.550, -0.589, false, {});
  addSphere(M.marble, 234.445, 1.150, 156.334, 0.700, 0.350, 0.700);
  addBox(M.marble, 232.727, 1.280, 158.651, 5.100, 0.160, 0.400, -0.687, false, {});
  addBox(M.marbleDark, 232.727, 0.450, 158.651, 5.100, 0.140, 0.300, -0.687, false, {});
  addBox(M.glassDark, 232.727, 0.870, 158.651, 4.400, 0.550, 0.080, -0.687, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-4
  addBox(M.marble, 230.789, 0.500, 160.789, 0.550, 1.000, 0.550, -0.785, false, {});
  addSphere(M.marble, 230.789, 1.150, 160.789, 0.700, 0.350, 0.700);
  addBox(M.marble, 228.651, 1.280, 162.727, 5.100, 0.160, 0.400, -0.884, false, {});
  addBox(M.marbleDark, 228.651, 0.450, 162.727, 5.100, 0.140, 0.300, -0.884, false, {});
  addBox(M.glassDark, 228.651, 0.870, 162.727, 4.400, 0.550, 0.080, -0.884, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-5
  addBox(M.marble, 226.334, 0.500, 164.445, 0.550, 1.000, 0.550, -0.982, false, {});
  addSphere(M.marble, 226.334, 1.150, 164.445, 0.700, 0.350, 0.700);
  addBox(M.marble, 223.859, 1.280, 165.928, 5.100, 0.160, 0.400, -1.080, false, {});
  addBox(M.marbleDark, 223.859, 0.450, 165.928, 5.100, 0.140, 0.300, -1.080, false, {});
  addBox(M.glassDark, 223.859, 0.870, 165.928, 4.400, 0.550, 0.080, -1.080, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-6
  addBox(M.marble, 221.251, 0.500, 167.162, 0.550, 1.000, 0.550, -1.178, false, {});
  addSphere(M.marble, 221.251, 1.150, 167.162, 0.700, 0.350, 0.700);
  addBox(M.marble, 218.534, 1.280, 168.134, 5.100, 0.160, 0.400, -1.276, false, {});
  addBox(M.marbleDark, 218.534, 0.450, 168.134, 5.100, 0.140, 0.300, -1.276, false, {});
  addBox(M.glassDark, 218.534, 0.870, 168.134, 4.400, 0.550, 0.080, -1.276, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-7
  addBox(M.marble, 215.736, 0.500, 168.835, 0.550, 1.000, 0.550, -1.374, false, {});
  addSphere(M.marble, 215.736, 1.150, 168.835, 0.700, 0.350, 0.700);
  addBox(M.marble, 212.882, 1.280, 169.258, 5.100, 0.160, 0.400, -1.473, false, {});
  addBox(M.marbleDark, 212.882, 0.450, 169.258, 5.100, 0.140, 0.300, -1.473, false, {});
  addBox(M.glassDark, 212.882, 0.870, 169.258, 4.400, 0.550, 0.080, -1.473, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-8
  addBox(M.marble, 210.000, 0.500, 169.400, 0.550, 1.000, 0.550, -1.571, false, {});
  addSphere(M.marble, 210.000, 1.150, 169.400, 0.700, 0.350, 0.700);
  addBox(M.marble, 207.118, 1.280, 169.258, 5.100, 0.160, 0.400, -1.669, false, {});
  addBox(M.marbleDark, 207.118, 0.450, 169.258, 5.100, 0.140, 0.300, -1.669, false, {});
  addBox(M.glassDark, 207.118, 0.870, 169.258, 4.400, 0.550, 0.080, -1.669, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-9
  addBox(M.marble, 204.264, 0.500, 168.835, 0.550, 1.000, 0.550, -1.767, false, {});
  addSphere(M.marble, 204.264, 1.150, 168.835, 0.700, 0.350, 0.700);
  addBox(M.marble, 201.466, 1.280, 168.134, 5.100, 0.160, 0.400, -1.865, false, {});
  addBox(M.marbleDark, 201.466, 0.450, 168.134, 5.100, 0.140, 0.300, -1.865, false, {});
  addBox(M.glassDark, 201.466, 0.870, 168.134, 4.400, 0.550, 0.080, -1.865, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-10
  addBox(M.marble, 198.749, 0.500, 167.162, 0.550, 1.000, 0.550, -1.963, false, {});
  addSphere(M.marble, 198.749, 1.150, 167.162, 0.700, 0.350, 0.700);
  addBox(M.marble, 196.141, 1.280, 165.928, 5.100, 0.160, 0.400, -2.062, false, {});
  addBox(M.marbleDark, 196.141, 0.450, 165.928, 5.100, 0.140, 0.300, -2.062, false, {});
  addBox(M.glassDark, 196.141, 0.870, 165.928, 4.400, 0.550, 0.080, -2.062, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-11
  addBox(M.marble, 193.666, 0.500, 164.445, 0.550, 1.000, 0.550, -2.160, false, {});
  addSphere(M.marble, 193.666, 1.150, 164.445, 0.700, 0.350, 0.700);
  addBox(M.marble, 191.349, 1.280, 162.727, 5.100, 0.160, 0.400, -2.258, false, {});
  addBox(M.marbleDark, 191.349, 0.450, 162.727, 5.100, 0.140, 0.300, -2.258, false, {});
  addBox(M.glassDark, 191.349, 0.870, 162.727, 4.400, 0.550, 0.080, -2.258, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-12
  addBox(M.marble, 189.211, 0.500, 160.789, 0.550, 1.000, 0.550, -2.356, false, {});
  addSphere(M.marble, 189.211, 1.150, 160.789, 0.700, 0.350, 0.700);
  addBox(M.marble, 187.273, 1.280, 158.651, 5.100, 0.160, 0.400, -2.454, false, {});
  addBox(M.marbleDark, 187.273, 0.450, 158.651, 5.100, 0.140, 0.300, -2.454, false, {});
  addBox(M.glassDark, 187.273, 0.870, 158.651, 4.400, 0.550, 0.080, -2.454, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-13
  addBox(M.marble, 185.555, 0.500, 156.334, 0.550, 1.000, 0.550, -2.553, false, {});
  addSphere(M.marble, 185.555, 1.150, 156.334, 0.700, 0.350, 0.700);
  addBox(M.marble, 184.072, 1.280, 153.859, 5.100, 0.160, 0.400, -2.651, false, {});
  addBox(M.marbleDark, 184.072, 0.450, 153.859, 5.100, 0.140, 0.300, -2.651, false, {});
  addBox(M.glassDark, 184.072, 0.870, 153.859, 4.400, 0.550, 0.080, -2.651, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-14
  addBox(M.marble, 182.838, 0.500, 151.251, 0.550, 1.000, 0.550, -2.749, false, {});
  addSphere(M.marble, 182.838, 1.150, 151.251, 0.700, 0.350, 0.700);
  addBox(M.marble, 181.866, 1.280, 148.534, 5.100, 0.160, 0.400, -2.847, false, {});
  addBox(M.marbleDark, 181.866, 0.450, 148.534, 5.100, 0.140, 0.300, -2.847, false, {});
  addBox(M.glassDark, 181.866, 0.870, 148.534, 4.400, 0.550, 0.080, -2.847, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-15
  addBox(M.marble, 181.165, 0.500, 145.736, 0.550, 1.000, 0.550, -2.945, false, {});
  addSphere(M.marble, 181.165, 1.150, 145.736, 0.700, 0.350, 0.700);
  addBox(M.marble, 180.742, 1.280, 142.882, 5.100, 0.160, 0.400, -3.043, false, {});
  addBox(M.marbleDark, 180.742, 0.450, 142.882, 5.100, 0.140, 0.300, -3.043, false, {});
  addBox(M.glassDark, 180.742, 0.870, 142.882, 4.400, 0.550, 0.080, -3.043, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-16
  addBox(M.marble, 180.600, 0.500, 140.000, 0.550, 1.000, 0.550, -3.142, false, {});
  addSphere(M.marble, 180.600, 1.150, 140.000, 0.700, 0.350, 0.700);
  addBox(M.marble, 180.742, 1.280, 137.118, 5.100, 0.160, 0.400, -3.240, false, {});
  addBox(M.marbleDark, 180.742, 0.450, 137.118, 5.100, 0.140, 0.300, -3.240, false, {});
  addBox(M.glassDark, 180.742, 0.870, 137.118, 4.400, 0.550, 0.080, -3.240, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-17
  addBox(M.marble, 181.165, 0.500, 134.264, 0.550, 1.000, 0.550, -3.338, false, {});
  addSphere(M.marble, 181.165, 1.150, 134.264, 0.700, 0.350, 0.700);
  addBox(M.marble, 181.866, 1.280, 131.466, 5.100, 0.160, 0.400, -3.436, false, {});
  addBox(M.marbleDark, 181.866, 0.450, 131.466, 5.100, 0.140, 0.300, -3.436, false, {});
  addBox(M.glassDark, 181.866, 0.870, 131.466, 4.400, 0.550, 0.080, -3.436, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-18
  addBox(M.marble, 182.838, 0.500, 128.749, 0.550, 1.000, 0.550, -3.534, false, {});
  addSphere(M.marble, 182.838, 1.150, 128.749, 0.700, 0.350, 0.700);
  addBox(M.marble, 184.072, 1.280, 126.141, 5.100, 0.160, 0.400, -3.632, false, {});
  addBox(M.marbleDark, 184.072, 0.450, 126.141, 5.100, 0.140, 0.300, -3.632, false, {});
  addBox(M.glassDark, 184.072, 0.870, 126.141, 4.400, 0.550, 0.080, -3.632, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-19
  addBox(M.marble, 185.555, 0.500, 123.666, 0.550, 1.000, 0.550, -3.731, false, {});
  addSphere(M.marble, 185.555, 1.150, 123.666, 0.700, 0.350, 0.700);
  addBox(M.marble, 187.273, 1.280, 121.349, 5.100, 0.160, 0.400, -3.829, false, {});
  addBox(M.marbleDark, 187.273, 0.450, 121.349, 5.100, 0.140, 0.300, -3.829, false, {});
  addBox(M.glassDark, 187.273, 0.870, 121.349, 4.400, 0.550, 0.080, -3.829, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-20
  addBox(M.marble, 189.211, 0.500, 119.211, 0.550, 1.000, 0.550, -3.927, false, {});
  addSphere(M.marble, 189.211, 1.150, 119.211, 0.700, 0.350, 0.700);
  addBox(M.marble, 191.349, 1.280, 117.273, 5.100, 0.160, 0.400, -4.025, false, {});
  addBox(M.marbleDark, 191.349, 0.450, 117.273, 5.100, 0.140, 0.300, -4.025, false, {});
  addBox(M.glassDark, 191.349, 0.870, 117.273, 4.400, 0.550, 0.080, -4.025, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-21
  addBox(M.marble, 193.666, 0.500, 115.555, 0.550, 1.000, 0.550, -4.123, false, {});
  addSphere(M.marble, 193.666, 1.150, 115.555, 0.700, 0.350, 0.700);
  addBox(M.marble, 196.141, 1.280, 114.072, 5.100, 0.160, 0.400, -4.222, false, {});
  addBox(M.marbleDark, 196.141, 0.450, 114.072, 5.100, 0.140, 0.300, -4.222, false, {});
  addBox(M.glassDark, 196.141, 0.870, 114.072, 4.400, 0.550, 0.080, -4.222, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-22
  addBox(M.marble, 198.749, 0.500, 112.838, 0.550, 1.000, 0.550, -4.320, false, {});
  addSphere(M.marble, 198.749, 1.150, 112.838, 0.700, 0.350, 0.700);
  addBox(M.marble, 201.466, 1.280, 111.866, 5.100, 0.160, 0.400, -4.418, false, {});
  addBox(M.marbleDark, 201.466, 0.450, 111.866, 5.100, 0.140, 0.300, -4.418, false, {});
  addBox(M.glassDark, 201.466, 0.870, 111.866, 4.400, 0.550, 0.080, -4.418, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-23
  addBox(M.marble, 204.264, 0.500, 111.165, 0.550, 1.000, 0.550, -4.516, false, {});
  addSphere(M.marble, 204.264, 1.150, 111.165, 0.700, 0.350, 0.700);
  addBox(M.marble, 207.118, 1.280, 110.742, 5.100, 0.160, 0.400, -4.614, false, {});
  addBox(M.marbleDark, 207.118, 0.450, 110.742, 5.100, 0.140, 0.300, -4.614, false, {});
  addBox(M.glassDark, 207.118, 0.870, 110.742, 4.400, 0.550, 0.080, -4.614, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-24
  addBox(M.marble, 210.000, 0.500, 110.600, 0.550, 1.000, 0.550, -4.712, false, {});
  addSphere(M.marble, 210.000, 1.150, 110.600, 0.700, 0.350, 0.700);
  addBox(M.marble, 212.882, 1.280, 110.742, 5.100, 0.160, 0.400, -4.811, false, {});
  addBox(M.marbleDark, 212.882, 0.450, 110.742, 5.100, 0.140, 0.300, -4.811, false, {});
  addBox(M.glassDark, 212.882, 0.870, 110.742, 4.400, 0.550, 0.080, -4.811, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-25
  addBox(M.marble, 215.736, 0.500, 111.165, 0.550, 1.000, 0.550, -4.909, false, {});
  addSphere(M.marble, 215.736, 1.150, 111.165, 0.700, 0.350, 0.700);
  addBox(M.marble, 218.534, 1.280, 111.866, 5.100, 0.160, 0.400, -5.007, false, {});
  addBox(M.marbleDark, 218.534, 0.450, 111.866, 5.100, 0.140, 0.300, -5.007, false, {});
  addBox(M.glassDark, 218.534, 0.870, 111.866, 4.400, 0.550, 0.080, -5.007, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-26
  addBox(M.marble, 221.251, 0.500, 112.838, 0.550, 1.000, 0.550, -5.105, false, {});
  addSphere(M.marble, 221.251, 1.150, 112.838, 0.700, 0.350, 0.700);
  addBox(M.marble, 223.859, 1.280, 114.072, 5.100, 0.160, 0.400, -5.203, false, {});
  addBox(M.marbleDark, 223.859, 0.450, 114.072, 5.100, 0.140, 0.300, -5.203, false, {});
  addBox(M.glassDark, 223.859, 0.870, 114.072, 4.400, 0.550, 0.080, -5.203, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-27
  addBox(M.marble, 226.334, 0.500, 115.555, 0.550, 1.000, 0.550, -5.301, false, {});
  addSphere(M.marble, 226.334, 1.150, 115.555, 0.700, 0.350, 0.700);
  addBox(M.marble, 228.651, 1.280, 117.273, 5.100, 0.160, 0.400, -5.400, false, {});
  addBox(M.marbleDark, 228.651, 0.450, 117.273, 5.100, 0.140, 0.300, -5.400, false, {});
  addBox(M.glassDark, 228.651, 0.870, 117.273, 4.400, 0.550, 0.080, -5.400, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-28
  addBox(M.marble, 230.789, 0.500, 119.211, 0.550, 1.000, 0.550, -5.498, false, {});
  addSphere(M.marble, 230.789, 1.150, 119.211, 0.700, 0.350, 0.700);
  addBox(M.marble, 232.727, 1.280, 121.349, 5.100, 0.160, 0.400, -5.596, false, {});
  addBox(M.marbleDark, 232.727, 0.450, 121.349, 5.100, 0.140, 0.300, -5.596, false, {});
  addBox(M.glassDark, 232.727, 0.870, 121.349, 4.400, 0.550, 0.080, -5.596, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-29
  addBox(M.marble, 234.445, 0.500, 123.666, 0.550, 1.000, 0.550, -5.694, false, {});
  addSphere(M.marble, 234.445, 1.150, 123.666, 0.700, 0.350, 0.700);
  addBox(M.marble, 235.928, 1.280, 126.141, 5.100, 0.160, 0.400, -5.792, false, {});
  addBox(M.marbleDark, 235.928, 0.450, 126.141, 5.100, 0.140, 0.300, -5.792, false, {});
  addBox(M.glassDark, 235.928, 0.870, 126.141, 4.400, 0.550, 0.080, -5.792, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-30
  addBox(M.marble, 237.162, 0.500, 128.749, 0.550, 1.000, 0.550, -5.890, false, {});
  addSphere(M.marble, 237.162, 1.150, 128.749, 0.700, 0.350, 0.700);
  addBox(M.marble, 238.134, 1.280, 131.466, 5.100, 0.160, 0.400, -5.989, false, {});
  addBox(M.marbleDark, 238.134, 0.450, 131.466, 5.100, 0.140, 0.300, -5.989, false, {});
  addBox(M.glassDark, 238.134, 0.870, 131.466, 4.400, 0.550, 0.080, -5.989, false, {});
  stats.rails++;
  // balustrade bay dupont-bal-31
  addBox(M.marble, 238.835, 0.500, 134.264, 0.550, 1.000, 0.550, -6.087, false, {});
  addSphere(M.marble, 238.835, 1.150, 134.264, 0.700, 0.350, 0.700);
  addBox(M.marble, 239.258, 1.280, 137.118, 5.100, 0.160, 0.400, -6.185, false, {});
  addBox(M.marbleDark, 239.258, 0.450, 137.118, 5.100, 0.140, 0.300, -6.185, false, {});
  addBox(M.glassDark, 239.258, 0.870, 137.118, 4.400, 0.550, 0.080, -6.185, false, {});
  stats.rails++;
  // park bench dupont-bench-0 (twin slat seats, iron legs, backrest, plaque)
  addBox(M.trunk, 242.226, 0.620, 144.213, 2.400, 0.120, 0.550, -0.130, false, {});
  addBox(M.trunk, 242.226, 0.620, 144.213, 2.400, 0.120, 0.550, -0.130, false, {});
  addBox(M.steel, 241.326, 0.280, 144.213, 0.140, 0.560, 0.600, -0.130, false, {});
  addBox(M.steel, 243.126, 0.280, 144.213, 0.140, 0.560, 0.600, -0.130, false, {});
  addBox(M.trunk, 242.226, 1.050, 144.213, 2.400, 0.500, 0.100, -0.130, false, {});
  addBox(M.steel, 241.226, 0.850, 144.213, 0.100, 0.500, 0.500, -0.130, false, {});
  addBox(M.steel, 243.226, 0.850, 144.213, 0.100, 0.500, 0.500, -0.130, false, {});
  addBox(M.neonGold, 242.226, 0.780, 144.213, 0.500, 0.120, 0.060, -0.130, false, {});
  stats.benches++;
  // park bench dupont-bench-1 (twin slat seats, iron legs, backrest, plaque)
  addBox(M.trunk, 235.802, 0.620, 159.762, 2.400, 0.120, 0.550, -0.654, false, {});
  addBox(M.trunk, 235.802, 0.620, 159.762, 2.400, 0.120, 0.550, -0.654, false, {});
  addBox(M.steel, 234.902, 0.280, 159.762, 0.140, 0.560, 0.600, -0.654, false, {});
  addBox(M.steel, 236.702, 0.280, 159.762, 0.140, 0.560, 0.600, -0.654, false, {});
  addBox(M.trunk, 235.802, 1.050, 159.762, 2.400, 0.500, 0.100, -0.654, false, {});
  addBox(M.steel, 234.802, 0.850, 159.762, 0.100, 0.500, 0.500, -0.654, false, {});
  addBox(M.steel, 236.802, 0.850, 159.762, 0.100, 0.500, 0.500, -0.654, false, {});
  addBox(M.neonGold, 235.802, 0.780, 159.762, 0.500, 0.120, 0.060, -0.654, false, {});
  stats.benches++;
  // park bench dupont-bench-2 (twin slat seats, iron legs, backrest, plaque)
  addBox(M.trunk, 222.464, 0.620, 170.015, 2.400, 0.120, 0.550, -1.177, false, {});
  addBox(M.trunk, 222.464, 0.620, 170.015, 2.400, 0.120, 0.550, -1.177, false, {});
  addBox(M.steel, 221.564, 0.280, 170.015, 0.140, 0.560, 0.600, -1.177, false, {});
  addBox(M.steel, 223.364, 0.280, 170.015, 0.140, 0.560, 0.600, -1.177, false, {});
  addBox(M.trunk, 222.464, 1.050, 170.015, 2.400, 0.500, 0.100, -1.177, false, {});
  addBox(M.steel, 221.464, 0.850, 170.015, 0.100, 0.500, 0.500, -1.177, false, {});
  addBox(M.steel, 223.464, 0.850, 170.015, 0.100, 0.500, 0.500, -1.177, false, {});
  addBox(M.neonGold, 222.464, 0.780, 170.015, 0.500, 0.120, 0.060, -1.177, false, {});
  stats.benches++;
  // park bench dupont-bench-3 (twin slat seats, iron legs, backrest, plaque)
  addBox(M.trunk, 205.787, 0.620, 172.226, 2.400, 0.120, 0.550, -1.701, false, {});
  addBox(M.trunk, 205.787, 0.620, 172.226, 2.400, 0.120, 0.550, -1.701, false, {});
  addBox(M.steel, 204.887, 0.280, 172.226, 0.140, 0.560, 0.600, -1.701, false, {});
  addBox(M.steel, 206.687, 0.280, 172.226, 0.140, 0.560, 0.600, -1.701, false, {});
  addBox(M.trunk, 205.787, 1.050, 172.226, 2.400, 0.500, 0.100, -1.701, false, {});
  addBox(M.steel, 204.787, 0.850, 172.226, 0.100, 0.500, 0.500, -1.701, false, {});
  addBox(M.steel, 206.787, 0.850, 172.226, 0.100, 0.500, 0.500, -1.701, false, {});
  addBox(M.neonGold, 205.787, 0.780, 172.226, 0.500, 0.120, 0.060, -1.701, false, {});
  stats.benches++;
  // park bench dupont-bench-4 (twin slat seats, iron legs, backrest, plaque)
  addBox(M.trunk, 190.238, 0.620, 165.802, 2.400, 0.120, 0.550, -2.224, false, {});
  addBox(M.trunk, 190.238, 0.620, 165.802, 2.400, 0.120, 0.550, -2.224, false, {});
  addBox(M.steel, 189.338, 0.280, 165.802, 0.140, 0.560, 0.600, -2.224, false, {});
  addBox(M.steel, 191.138, 0.280, 165.802, 0.140, 0.560, 0.600, -2.224, false, {});
  addBox(M.trunk, 190.238, 1.050, 165.802, 2.400, 0.500, 0.100, -2.224, false, {});
  addBox(M.steel, 189.238, 0.850, 165.802, 0.100, 0.500, 0.500, -2.224, false, {});
  addBox(M.steel, 191.238, 0.850, 165.802, 0.100, 0.500, 0.500, -2.224, false, {});
  addBox(M.neonGold, 190.238, 0.780, 165.802, 0.500, 0.120, 0.060, -2.224, false, {});
  stats.benches++;
  // park bench dupont-bench-5 (twin slat seats, iron legs, backrest, plaque)
  addBox(M.trunk, 179.985, 0.620, 152.464, 2.400, 0.120, 0.550, -2.748, false, {});
  addBox(M.trunk, 179.985, 0.620, 152.464, 2.400, 0.120, 0.550, -2.748, false, {});
  addBox(M.steel, 179.085, 0.280, 152.464, 0.140, 0.560, 0.600, -2.748, false, {});
  addBox(M.steel, 180.885, 0.280, 152.464, 0.140, 0.560, 0.600, -2.748, false, {});
  addBox(M.trunk, 179.985, 1.050, 152.464, 2.400, 0.500, 0.100, -2.748, false, {});
  addBox(M.steel, 178.985, 0.850, 152.464, 0.100, 0.500, 0.500, -2.748, false, {});
  addBox(M.steel, 180.985, 0.850, 152.464, 0.100, 0.500, 0.500, -2.748, false, {});
  addBox(M.neonGold, 179.985, 0.780, 152.464, 0.500, 0.120, 0.060, -2.748, false, {});
  stats.benches++;
  // park bench dupont-bench-6 (twin slat seats, iron legs, backrest, plaque)
  addBox(M.trunk, 177.774, 0.620, 135.787, 2.400, 0.120, 0.550, -3.272, false, {});
  addBox(M.trunk, 177.774, 0.620, 135.787, 2.400, 0.120, 0.550, -3.272, false, {});
  addBox(M.steel, 176.874, 0.280, 135.787, 0.140, 0.560, 0.600, -3.272, false, {});
  addBox(M.steel, 178.674, 0.280, 135.787, 0.140, 0.560, 0.600, -3.272, false, {});
  addBox(M.trunk, 177.774, 1.050, 135.787, 2.400, 0.500, 0.100, -3.272, false, {});
  addBox(M.steel, 176.774, 0.850, 135.787, 0.100, 0.500, 0.500, -3.272, false, {});
  addBox(M.steel, 178.774, 0.850, 135.787, 0.100, 0.500, 0.500, -3.272, false, {});
  addBox(M.neonGold, 177.774, 0.780, 135.787, 0.500, 0.120, 0.060, -3.272, false, {});
  stats.benches++;
  // park bench dupont-bench-7 (twin slat seats, iron legs, backrest, plaque)
  addBox(M.trunk, 184.198, 0.620, 120.238, 2.400, 0.120, 0.550, -3.795, false, {});
  addBox(M.trunk, 184.198, 0.620, 120.238, 2.400, 0.120, 0.550, -3.795, false, {});
  addBox(M.steel, 183.298, 0.280, 120.238, 0.140, 0.560, 0.600, -3.795, false, {});
  addBox(M.steel, 185.098, 0.280, 120.238, 0.140, 0.560, 0.600, -3.795, false, {});
  addBox(M.trunk, 184.198, 1.050, 120.238, 2.400, 0.500, 0.100, -3.795, false, {});
  addBox(M.steel, 183.198, 0.850, 120.238, 0.100, 0.500, 0.500, -3.795, false, {});
  addBox(M.steel, 185.198, 0.850, 120.238, 0.100, 0.500, 0.500, -3.795, false, {});
  addBox(M.neonGold, 184.198, 0.780, 120.238, 0.500, 0.120, 0.060, -3.795, false, {});
  stats.benches++;
  // park bench dupont-bench-8 (twin slat seats, iron legs, backrest, plaque)
  addBox(M.trunk, 197.536, 0.620, 109.985, 2.400, 0.120, 0.550, -4.319, false, {});
  addBox(M.trunk, 197.536, 0.620, 109.985, 2.400, 0.120, 0.550, -4.319, false, {});
  addBox(M.steel, 196.636, 0.280, 109.985, 0.140, 0.560, 0.600, -4.319, false, {});
  addBox(M.steel, 198.436, 0.280, 109.985, 0.140, 0.560, 0.600, -4.319, false, {});
  addBox(M.trunk, 197.536, 1.050, 109.985, 2.400, 0.500, 0.100, -4.319, false, {});
  addBox(M.steel, 196.536, 0.850, 109.985, 0.100, 0.500, 0.500, -4.319, false, {});
  addBox(M.steel, 198.536, 0.850, 109.985, 0.100, 0.500, 0.500, -4.319, false, {});
  addBox(M.neonGold, 197.536, 0.780, 109.985, 0.500, 0.120, 0.060, -4.319, false, {});
  stats.benches++;
  // park bench dupont-bench-9 (twin slat seats, iron legs, backrest, plaque)
  addBox(M.trunk, 214.213, 0.620, 107.774, 2.400, 0.120, 0.550, -4.842, false, {});
  addBox(M.trunk, 214.213, 0.620, 107.774, 2.400, 0.120, 0.550, -4.842, false, {});
  addBox(M.steel, 213.313, 0.280, 107.774, 0.140, 0.560, 0.600, -4.842, false, {});
  addBox(M.steel, 215.113, 0.280, 107.774, 0.140, 0.560, 0.600, -4.842, false, {});
  addBox(M.trunk, 214.213, 1.050, 107.774, 2.400, 0.500, 0.100, -4.842, false, {});
  addBox(M.steel, 213.213, 0.850, 107.774, 0.100, 0.500, 0.500, -4.842, false, {});
  addBox(M.steel, 215.213, 0.850, 107.774, 0.100, 0.500, 0.500, -4.842, false, {});
  addBox(M.neonGold, 214.213, 0.780, 107.774, 0.500, 0.120, 0.060, -4.842, false, {});
  stats.benches++;
  // park bench dupont-bench-10 (twin slat seats, iron legs, backrest, plaque)
  addBox(M.trunk, 229.762, 0.620, 114.198, 2.400, 0.120, 0.550, -5.366, false, {});
  addBox(M.trunk, 229.762, 0.620, 114.198, 2.400, 0.120, 0.550, -5.366, false, {});
  addBox(M.steel, 228.862, 0.280, 114.198, 0.140, 0.560, 0.600, -5.366, false, {});
  addBox(M.steel, 230.662, 0.280, 114.198, 0.140, 0.560, 0.600, -5.366, false, {});
  addBox(M.trunk, 229.762, 1.050, 114.198, 2.400, 0.500, 0.100, -5.366, false, {});
  addBox(M.steel, 228.762, 0.850, 114.198, 0.100, 0.500, 0.500, -5.366, false, {});
  addBox(M.steel, 230.762, 0.850, 114.198, 0.100, 0.500, 0.500, -5.366, false, {});
  addBox(M.neonGold, 229.762, 0.780, 114.198, 0.500, 0.120, 0.060, -5.366, false, {});
  stats.benches++;
  // park bench dupont-bench-11 (twin slat seats, iron legs, backrest, plaque)
  addBox(M.trunk, 240.015, 0.620, 127.536, 2.400, 0.120, 0.550, -5.890, false, {});
  addBox(M.trunk, 240.015, 0.620, 127.536, 2.400, 0.120, 0.550, -5.890, false, {});
  addBox(M.steel, 239.115, 0.280, 127.536, 0.140, 0.560, 0.600, -5.890, false, {});
  addBox(M.steel, 240.915, 0.280, 127.536, 0.140, 0.560, 0.600, -5.890, false, {});
  addBox(M.trunk, 240.015, 1.050, 127.536, 2.400, 0.500, 0.100, -5.890, false, {});
  addBox(M.steel, 239.015, 0.850, 127.536, 0.100, 0.500, 0.500, -5.890, false, {});
  addBox(M.steel, 241.015, 0.850, 127.536, 0.100, 0.500, 0.500, -5.890, false, {});
  addBox(M.neonGold, 240.015, 0.780, 127.536, 0.500, 0.120, 0.060, -5.890, false, {});
  stats.benches++;
  addAABBCollider(210.000, 0.500, 140.000, 52.000, 1.000, 52.000, { kind: 'fountain' });
  stats.colliders++; // dupont basin collider
  // ---- MODULE 2: pergola row dupont-pergola (columns, architraves, rafters, lattice, vines) ----
  addSurfaceBox(208.000, -0.200, 184.000, 38.000, 0.400, 22.000, 0.000, { kind: 'courtyard' });
  // pergola deck slab + edging
  addBox(M.capitolPlaza, 208.000, -0.050, 184.000, 38.000, 0.300, 22.000, 0.000, false, {});
  addBox(M.marbleDark, 208.000, 0.120, 173.000, 38.000, 0.240, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 208.000, 0.120, 195.000, 38.000, 0.240, 0.400, 0.000, false, {});
  // pergola column dupont-col-0S ( footing, base, fluted shaft, capital, abacus)
  addBox(M.concrete, 193.000, 0.250, 178.000, 1.200, 0.500, 1.200, 0.000, false, {});
  addBox(M.marbleDark, 193.000, 0.620, 178.000, 0.950, 0.250, 0.950, 0.000, false, {});
  addCyl(M.marble, 193.000, 2.200, 178.000, 0.800, 3.000, false, {});
  addCyl(M.marbleDark, 193.000, 2.200, 178.000, 0.920, 0.220, false, {});
  addCyl(M.marbleDark, 193.000, 1.100, 178.000, 0.920, 0.220, false, {});
  addBox(M.marble, 193.000, 3.850, 178.000, 1.150, 0.300, 1.150, 0.000, false, {});
  addBox(M.marbleDark, 193.000, 4.100, 178.000, 1.300, 0.180, 1.300, 0.000, false, {});
  stats.pergola++;
  // pergola column dupont-col-0N ( footing, base, fluted shaft, capital, abacus)
  addBox(M.concrete, 193.000, 0.250, 190.000, 1.200, 0.500, 1.200, 0.000, false, {});
  addBox(M.marbleDark, 193.000, 0.620, 190.000, 0.950, 0.250, 0.950, 0.000, false, {});
  addCyl(M.marble, 193.000, 2.200, 190.000, 0.800, 3.000, false, {});
  addCyl(M.marbleDark, 193.000, 2.200, 190.000, 0.920, 0.220, false, {});
  addCyl(M.marbleDark, 193.000, 1.100, 190.000, 0.920, 0.220, false, {});
  addBox(M.marble, 193.000, 3.850, 190.000, 1.150, 0.300, 1.150, 0.000, false, {});
  addBox(M.marbleDark, 193.000, 4.100, 190.000, 1.300, 0.180, 1.300, 0.000, false, {});
  stats.pergola++;
  // pergola column dupont-col-1S ( footing, base, fluted shaft, capital, abacus)
  addBox(M.concrete, 197.286, 0.250, 178.000, 1.200, 0.500, 1.200, 0.000, false, {});
  addBox(M.marbleDark, 197.286, 0.620, 178.000, 0.950, 0.250, 0.950, 0.000, false, {});
  addCyl(M.marble, 197.286, 2.200, 178.000, 0.800, 3.000, false, {});
  addCyl(M.marbleDark, 197.286, 2.200, 178.000, 0.920, 0.220, false, {});
  addCyl(M.marbleDark, 197.286, 1.100, 178.000, 0.920, 0.220, false, {});
  addBox(M.marble, 197.286, 3.850, 178.000, 1.150, 0.300, 1.150, 0.000, false, {});
  addBox(M.marbleDark, 197.286, 4.100, 178.000, 1.300, 0.180, 1.300, 0.000, false, {});
  stats.pergola++;
  // pergola column dupont-col-1N ( footing, base, fluted shaft, capital, abacus)
  addBox(M.concrete, 197.286, 0.250, 190.000, 1.200, 0.500, 1.200, 0.000, false, {});
  addBox(M.marbleDark, 197.286, 0.620, 190.000, 0.950, 0.250, 0.950, 0.000, false, {});
  addCyl(M.marble, 197.286, 2.200, 190.000, 0.800, 3.000, false, {});
  addCyl(M.marbleDark, 197.286, 2.200, 190.000, 0.920, 0.220, false, {});
  addCyl(M.marbleDark, 197.286, 1.100, 190.000, 0.920, 0.220, false, {});
  addBox(M.marble, 197.286, 3.850, 190.000, 1.150, 0.300, 1.150, 0.000, false, {});
  addBox(M.marbleDark, 197.286, 4.100, 190.000, 1.300, 0.180, 1.300, 0.000, false, {});
  stats.pergola++;
  // pergola column dupont-col-2S ( footing, base, fluted shaft, capital, abacus)
  addBox(M.concrete, 201.571, 0.250, 178.000, 1.200, 0.500, 1.200, 0.000, false, {});
  addBox(M.marbleDark, 201.571, 0.620, 178.000, 0.950, 0.250, 0.950, 0.000, false, {});
  addCyl(M.marble, 201.571, 2.200, 178.000, 0.800, 3.000, false, {});
  addCyl(M.marbleDark, 201.571, 2.200, 178.000, 0.920, 0.220, false, {});
  addCyl(M.marbleDark, 201.571, 1.100, 178.000, 0.920, 0.220, false, {});
  addBox(M.marble, 201.571, 3.850, 178.000, 1.150, 0.300, 1.150, 0.000, false, {});
  addBox(M.marbleDark, 201.571, 4.100, 178.000, 1.300, 0.180, 1.300, 0.000, false, {});
  stats.pergola++;
  // pergola column dupont-col-2N ( footing, base, fluted shaft, capital, abacus)
  addBox(M.concrete, 201.571, 0.250, 190.000, 1.200, 0.500, 1.200, 0.000, false, {});
  addBox(M.marbleDark, 201.571, 0.620, 190.000, 0.950, 0.250, 0.950, 0.000, false, {});
  addCyl(M.marble, 201.571, 2.200, 190.000, 0.800, 3.000, false, {});
  addCyl(M.marbleDark, 201.571, 2.200, 190.000, 0.920, 0.220, false, {});
  addCyl(M.marbleDark, 201.571, 1.100, 190.000, 0.920, 0.220, false, {});
  addBox(M.marble, 201.571, 3.850, 190.000, 1.150, 0.300, 1.150, 0.000, false, {});
  addBox(M.marbleDark, 201.571, 4.100, 190.000, 1.300, 0.180, 1.300, 0.000, false, {});
  stats.pergola++;
  // pergola column dupont-col-3S ( footing, base, fluted shaft, capital, abacus)
  addBox(M.concrete, 205.857, 0.250, 178.000, 1.200, 0.500, 1.200, 0.000, false, {});
  addBox(M.marbleDark, 205.857, 0.620, 178.000, 0.950, 0.250, 0.950, 0.000, false, {});
  addCyl(M.marble, 205.857, 2.200, 178.000, 0.800, 3.000, false, {});
  addCyl(M.marbleDark, 205.857, 2.200, 178.000, 0.920, 0.220, false, {});
  addCyl(M.marbleDark, 205.857, 1.100, 178.000, 0.920, 0.220, false, {});
  addBox(M.marble, 205.857, 3.850, 178.000, 1.150, 0.300, 1.150, 0.000, false, {});
  addBox(M.marbleDark, 205.857, 4.100, 178.000, 1.300, 0.180, 1.300, 0.000, false, {});
  stats.pergola++;
  // pergola column dupont-col-3N ( footing, base, fluted shaft, capital, abacus)
  addBox(M.concrete, 205.857, 0.250, 190.000, 1.200, 0.500, 1.200, 0.000, false, {});
  addBox(M.marbleDark, 205.857, 0.620, 190.000, 0.950, 0.250, 0.950, 0.000, false, {});
  addCyl(M.marble, 205.857, 2.200, 190.000, 0.800, 3.000, false, {});
  addCyl(M.marbleDark, 205.857, 2.200, 190.000, 0.920, 0.220, false, {});
  addCyl(M.marbleDark, 205.857, 1.100, 190.000, 0.920, 0.220, false, {});
  addBox(M.marble, 205.857, 3.850, 190.000, 1.150, 0.300, 1.150, 0.000, false, {});
  addBox(M.marbleDark, 205.857, 4.100, 190.000, 1.300, 0.180, 1.300, 0.000, false, {});
  stats.pergola++;
  // pergola column dupont-col-4S ( footing, base, fluted shaft, capital, abacus)
  addBox(M.concrete, 210.143, 0.250, 178.000, 1.200, 0.500, 1.200, 0.000, false, {});
  addBox(M.marbleDark, 210.143, 0.620, 178.000, 0.950, 0.250, 0.950, 0.000, false, {});
  addCyl(M.marble, 210.143, 2.200, 178.000, 0.800, 3.000, false, {});
  addCyl(M.marbleDark, 210.143, 2.200, 178.000, 0.920, 0.220, false, {});
  addCyl(M.marbleDark, 210.143, 1.100, 178.000, 0.920, 0.220, false, {});
  addBox(M.marble, 210.143, 3.850, 178.000, 1.150, 0.300, 1.150, 0.000, false, {});
  addBox(M.marbleDark, 210.143, 4.100, 178.000, 1.300, 0.180, 1.300, 0.000, false, {});
  stats.pergola++;
  // pergola column dupont-col-4N ( footing, base, fluted shaft, capital, abacus)
  addBox(M.concrete, 210.143, 0.250, 190.000, 1.200, 0.500, 1.200, 0.000, false, {});
  addBox(M.marbleDark, 210.143, 0.620, 190.000, 0.950, 0.250, 0.950, 0.000, false, {});
  addCyl(M.marble, 210.143, 2.200, 190.000, 0.800, 3.000, false, {});
  addCyl(M.marbleDark, 210.143, 2.200, 190.000, 0.920, 0.220, false, {});
  addCyl(M.marbleDark, 210.143, 1.100, 190.000, 0.920, 0.220, false, {});
  addBox(M.marble, 210.143, 3.850, 190.000, 1.150, 0.300, 1.150, 0.000, false, {});
  addBox(M.marbleDark, 210.143, 4.100, 190.000, 1.300, 0.180, 1.300, 0.000, false, {});
  stats.pergola++;
  // pergola column dupont-col-5S ( footing, base, fluted shaft, capital, abacus)
  addBox(M.concrete, 214.429, 0.250, 178.000, 1.200, 0.500, 1.200, 0.000, false, {});
  addBox(M.marbleDark, 214.429, 0.620, 178.000, 0.950, 0.250, 0.950, 0.000, false, {});
  addCyl(M.marble, 214.429, 2.200, 178.000, 0.800, 3.000, false, {});
  addCyl(M.marbleDark, 214.429, 2.200, 178.000, 0.920, 0.220, false, {});
  addCyl(M.marbleDark, 214.429, 1.100, 178.000, 0.920, 0.220, false, {});
  addBox(M.marble, 214.429, 3.850, 178.000, 1.150, 0.300, 1.150, 0.000, false, {});
  addBox(M.marbleDark, 214.429, 4.100, 178.000, 1.300, 0.180, 1.300, 0.000, false, {});
  stats.pergola++;
  // pergola column dupont-col-5N ( footing, base, fluted shaft, capital, abacus)
  addBox(M.concrete, 214.429, 0.250, 190.000, 1.200, 0.500, 1.200, 0.000, false, {});
  addBox(M.marbleDark, 214.429, 0.620, 190.000, 0.950, 0.250, 0.950, 0.000, false, {});
  addCyl(M.marble, 214.429, 2.200, 190.000, 0.800, 3.000, false, {});
  addCyl(M.marbleDark, 214.429, 2.200, 190.000, 0.920, 0.220, false, {});
  addCyl(M.marbleDark, 214.429, 1.100, 190.000, 0.920, 0.220, false, {});
  addBox(M.marble, 214.429, 3.850, 190.000, 1.150, 0.300, 1.150, 0.000, false, {});
  addBox(M.marbleDark, 214.429, 4.100, 190.000, 1.300, 0.180, 1.300, 0.000, false, {});
  stats.pergola++;
  // pergola column dupont-col-6S ( footing, base, fluted shaft, capital, abacus)
  addBox(M.concrete, 218.714, 0.250, 178.000, 1.200, 0.500, 1.200, 0.000, false, {});
  addBox(M.marbleDark, 218.714, 0.620, 178.000, 0.950, 0.250, 0.950, 0.000, false, {});
  addCyl(M.marble, 218.714, 2.200, 178.000, 0.800, 3.000, false, {});
  addCyl(M.marbleDark, 218.714, 2.200, 178.000, 0.920, 0.220, false, {});
  addCyl(M.marbleDark, 218.714, 1.100, 178.000, 0.920, 0.220, false, {});
  addBox(M.marble, 218.714, 3.850, 178.000, 1.150, 0.300, 1.150, 0.000, false, {});
  addBox(M.marbleDark, 218.714, 4.100, 178.000, 1.300, 0.180, 1.300, 0.000, false, {});
  stats.pergola++;
  // pergola column dupont-col-6N ( footing, base, fluted shaft, capital, abacus)
  addBox(M.concrete, 218.714, 0.250, 190.000, 1.200, 0.500, 1.200, 0.000, false, {});
  addBox(M.marbleDark, 218.714, 0.620, 190.000, 0.950, 0.250, 0.950, 0.000, false, {});
  addCyl(M.marble, 218.714, 2.200, 190.000, 0.800, 3.000, false, {});
  addCyl(M.marbleDark, 218.714, 2.200, 190.000, 0.920, 0.220, false, {});
  addCyl(M.marbleDark, 218.714, 1.100, 190.000, 0.920, 0.220, false, {});
  addBox(M.marble, 218.714, 3.850, 190.000, 1.150, 0.300, 1.150, 0.000, false, {});
  addBox(M.marbleDark, 218.714, 4.100, 190.000, 1.300, 0.180, 1.300, 0.000, false, {});
  stats.pergola++;
  // pergola column dupont-col-7S ( footing, base, fluted shaft, capital, abacus)
  addBox(M.concrete, 223.000, 0.250, 178.000, 1.200, 0.500, 1.200, 0.000, false, {});
  addBox(M.marbleDark, 223.000, 0.620, 178.000, 0.950, 0.250, 0.950, 0.000, false, {});
  addCyl(M.marble, 223.000, 2.200, 178.000, 0.800, 3.000, false, {});
  addCyl(M.marbleDark, 223.000, 2.200, 178.000, 0.920, 0.220, false, {});
  addCyl(M.marbleDark, 223.000, 1.100, 178.000, 0.920, 0.220, false, {});
  addBox(M.marble, 223.000, 3.850, 178.000, 1.150, 0.300, 1.150, 0.000, false, {});
  addBox(M.marbleDark, 223.000, 4.100, 178.000, 1.300, 0.180, 1.300, 0.000, false, {});
  stats.pergola++;
  // pergola column dupont-col-7N ( footing, base, fluted shaft, capital, abacus)
  addBox(M.concrete, 223.000, 0.250, 190.000, 1.200, 0.500, 1.200, 0.000, false, {});
  addBox(M.marbleDark, 223.000, 0.620, 190.000, 0.950, 0.250, 0.950, 0.000, false, {});
  addCyl(M.marble, 223.000, 2.200, 190.000, 0.800, 3.000, false, {});
  addCyl(M.marbleDark, 223.000, 2.200, 190.000, 0.920, 0.220, false, {});
  addCyl(M.marbleDark, 223.000, 1.100, 190.000, 0.920, 0.220, false, {});
  addBox(M.marble, 223.000, 3.850, 190.000, 1.150, 0.300, 1.150, 0.000, false, {});
  addBox(M.marbleDark, 223.000, 4.100, 190.000, 1.300, 0.180, 1.300, 0.000, false, {});
  stats.pergola++;
  // pergola architrave + cornice + frieze south
  addBox(M.marble, 208.000, 4.450, 178.000, 31.500, 0.500, 0.700, 0.000, false, {});
  addBox(M.marbleDark, 208.000, 4.820, 178.000, 31.900, 0.240, 1.000, 0.000, false, {});
  addBox(M.brickNeo, 208.000, 4.100, 178.000, 31.500, 0.220, 0.500, 0.000, false, {});
  addBox(M.neonGold, 208.000, 4.450, 178.000, 31.500, 0.100, 0.740, 0.000, false, {});
  // pergola architrave + cornice + frieze north
  addBox(M.marble, 208.000, 4.450, 190.000, 31.500, 0.500, 0.700, 0.000, false, {});
  addBox(M.marbleDark, 208.000, 4.820, 190.000, 31.900, 0.240, 1.000, 0.000, false, {});
  addBox(M.brickNeo, 208.000, 4.100, 190.000, 31.500, 0.220, 0.500, 0.000, false, {});
  addBox(M.neonGold, 208.000, 4.450, 190.000, 31.500, 0.100, 0.740, 0.000, false, {});
  // pergola rafter dupont-rafter-0 (tail cuts, ridge cap, hanger bolt)
  addBox(M.trunk, 192.500, 5.150, 184.000, 0.280, 0.350, 14.200, 0.000, false, {});
  addBox(M.trunk, 192.500, 5.380, 184.000, 0.340, 0.120, 14.200, 0.000, false, {});
  addCyl(M.steel, 192.500, 4.950, 184.000, 0.120, 0.400, false, {});
  stats.rafters++;
  // pergola rafter dupont-rafter-1 (tail cuts, ridge cap, hanger bolt)
  addBox(M.trunk, 194.567, 5.150, 184.000, 0.280, 0.350, 14.200, 0.000, false, {});
  addBox(M.trunk, 194.567, 5.380, 184.000, 0.340, 0.120, 14.200, 0.000, false, {});
  addCyl(M.steel, 194.567, 4.950, 184.000, 0.120, 0.400, false, {});
  stats.rafters++;
  // pergola rafter dupont-rafter-2 (tail cuts, ridge cap, hanger bolt)
  addBox(M.trunk, 196.633, 5.150, 184.000, 0.280, 0.350, 14.200, 0.000, false, {});
  addBox(M.trunk, 196.633, 5.380, 184.000, 0.340, 0.120, 14.200, 0.000, false, {});
  addCyl(M.steel, 196.633, 4.950, 184.000, 0.120, 0.400, false, {});
  stats.rafters++;
  // pergola rafter dupont-rafter-3 (tail cuts, ridge cap, hanger bolt)
  addBox(M.trunk, 198.700, 5.150, 184.000, 0.280, 0.350, 14.200, 0.000, false, {});
  addBox(M.trunk, 198.700, 5.380, 184.000, 0.340, 0.120, 14.200, 0.000, false, {});
  addCyl(M.steel, 198.700, 4.950, 184.000, 0.120, 0.400, false, {});
  stats.rafters++;
  // pergola rafter dupont-rafter-4 (tail cuts, ridge cap, hanger bolt)
  addBox(M.trunk, 200.767, 5.150, 184.000, 0.280, 0.350, 14.200, 0.000, false, {});
  addBox(M.trunk, 200.767, 5.380, 184.000, 0.340, 0.120, 14.200, 0.000, false, {});
  addCyl(M.steel, 200.767, 4.950, 184.000, 0.120, 0.400, false, {});
  stats.rafters++;
  // pergola rafter dupont-rafter-5 (tail cuts, ridge cap, hanger bolt)
  addBox(M.trunk, 202.833, 5.150, 184.000, 0.280, 0.350, 14.200, 0.000, false, {});
  addBox(M.trunk, 202.833, 5.380, 184.000, 0.340, 0.120, 14.200, 0.000, false, {});
  addCyl(M.steel, 202.833, 4.950, 184.000, 0.120, 0.400, false, {});
  stats.rafters++;
  // pergola rafter dupont-rafter-6 (tail cuts, ridge cap, hanger bolt)
  addBox(M.trunk, 204.900, 5.150, 184.000, 0.280, 0.350, 14.200, 0.000, false, {});
  addBox(M.trunk, 204.900, 5.380, 184.000, 0.340, 0.120, 14.200, 0.000, false, {});
  addCyl(M.steel, 204.900, 4.950, 184.000, 0.120, 0.400, false, {});
  stats.rafters++;
  // pergola rafter dupont-rafter-7 (tail cuts, ridge cap, hanger bolt)
  addBox(M.trunk, 206.967, 5.150, 184.000, 0.280, 0.350, 14.200, 0.000, false, {});
  addBox(M.trunk, 206.967, 5.380, 184.000, 0.340, 0.120, 14.200, 0.000, false, {});
  addCyl(M.steel, 206.967, 4.950, 184.000, 0.120, 0.400, false, {});
  stats.rafters++;
  // pergola rafter dupont-rafter-8 (tail cuts, ridge cap, hanger bolt)
  addBox(M.trunk, 209.033, 5.150, 184.000, 0.280, 0.350, 14.200, 0.000, false, {});
  addBox(M.trunk, 209.033, 5.380, 184.000, 0.340, 0.120, 14.200, 0.000, false, {});
  addCyl(M.steel, 209.033, 4.950, 184.000, 0.120, 0.400, false, {});
  stats.rafters++;
  // pergola rafter dupont-rafter-9 (tail cuts, ridge cap, hanger bolt)
  addBox(M.trunk, 211.100, 5.150, 184.000, 0.280, 0.350, 14.200, 0.000, false, {});
  addBox(M.trunk, 211.100, 5.380, 184.000, 0.340, 0.120, 14.200, 0.000, false, {});
  addCyl(M.steel, 211.100, 4.950, 184.000, 0.120, 0.400, false, {});
  stats.rafters++;
  // pergola rafter dupont-rafter-10 (tail cuts, ridge cap, hanger bolt)
  addBox(M.trunk, 213.167, 5.150, 184.000, 0.280, 0.350, 14.200, 0.000, false, {});
  addBox(M.trunk, 213.167, 5.380, 184.000, 0.340, 0.120, 14.200, 0.000, false, {});
  addCyl(M.steel, 213.167, 4.950, 184.000, 0.120, 0.400, false, {});
  stats.rafters++;
  // pergola rafter dupont-rafter-11 (tail cuts, ridge cap, hanger bolt)
  addBox(M.trunk, 215.233, 5.150, 184.000, 0.280, 0.350, 14.200, 0.000, false, {});
  addBox(M.trunk, 215.233, 5.380, 184.000, 0.340, 0.120, 14.200, 0.000, false, {});
  addCyl(M.steel, 215.233, 4.950, 184.000, 0.120, 0.400, false, {});
  stats.rafters++;
  // pergola rafter dupont-rafter-12 (tail cuts, ridge cap, hanger bolt)
  addBox(M.trunk, 217.300, 5.150, 184.000, 0.280, 0.350, 14.200, 0.000, false, {});
  addBox(M.trunk, 217.300, 5.380, 184.000, 0.340, 0.120, 14.200, 0.000, false, {});
  addCyl(M.steel, 217.300, 4.950, 184.000, 0.120, 0.400, false, {});
  stats.rafters++;
  // pergola rafter dupont-rafter-13 (tail cuts, ridge cap, hanger bolt)
  addBox(M.trunk, 219.367, 5.150, 184.000, 0.280, 0.350, 14.200, 0.000, false, {});
  addBox(M.trunk, 219.367, 5.380, 184.000, 0.340, 0.120, 14.200, 0.000, false, {});
  addCyl(M.steel, 219.367, 4.950, 184.000, 0.120, 0.400, false, {});
  stats.rafters++;
  // pergola rafter dupont-rafter-14 (tail cuts, ridge cap, hanger bolt)
  addBox(M.trunk, 221.433, 5.150, 184.000, 0.280, 0.350, 14.200, 0.000, false, {});
  addBox(M.trunk, 221.433, 5.380, 184.000, 0.340, 0.120, 14.200, 0.000, false, {});
  addCyl(M.steel, 221.433, 4.950, 184.000, 0.120, 0.400, false, {});
  stats.rafters++;
  // pergola rafter dupont-rafter-15 (tail cuts, ridge cap, hanger bolt)
  addBox(M.trunk, 223.500, 5.150, 184.000, 0.280, 0.350, 14.200, 0.000, false, {});
  addBox(M.trunk, 223.500, 5.380, 184.000, 0.340, 0.120, 14.200, 0.000, false, {});
  addCyl(M.steel, 223.500, 4.950, 184.000, 0.120, 0.400, false, {});
  stats.rafters++;
  addBox(M.trunk, 208.000, 5.500, 177.000, 31.000, 0.100, 0.140, 0.000, false, {});
  addBox(M.trunk, 208.000, 5.500, 178.556, 31.000, 0.100, 0.140, 0.000, false, {});
  addBox(M.trunk, 208.000, 5.500, 180.111, 31.000, 0.100, 0.140, 0.000, false, {});
  addBox(M.trunk, 208.000, 5.500, 181.667, 31.000, 0.100, 0.140, 0.000, false, {});
  addBox(M.trunk, 208.000, 5.500, 183.222, 31.000, 0.100, 0.140, 0.000, false, {});
  addBox(M.trunk, 208.000, 5.500, 184.778, 31.000, 0.100, 0.140, 0.000, false, {});
  addBox(M.trunk, 208.000, 5.500, 186.333, 31.000, 0.100, 0.140, 0.000, false, {});
  addBox(M.trunk, 208.000, 5.500, 187.889, 31.000, 0.100, 0.140, 0.000, false, {});
  addBox(M.trunk, 208.000, 5.500, 189.444, 31.000, 0.100, 0.140, 0.000, false, {});
  addBox(M.trunk, 208.000, 5.500, 191.000, 31.000, 0.100, 0.140, 0.000, false, {});
  // pergola lattice purlins x10 (shade grid)
  // hanging planter dupont-hang-0
  addCyl(M.steel, 195.000, 5.000, 181.800, 0.060, 0.900, false, {});
  addCyl(M.brickNeo, 195.000, 4.400, 181.800, 0.700, 0.550, false, {});
  addBox(M.concrete, 195.000, 4.720, 181.800, 0.800, 0.100, 0.800, 0.000, false, {});
  const fm0 = R() < 0.5 ? 'blossom' : 'foliage';
  addSphere(M[fm0], 195.000, 4.050, 181.800, 0.800, 0.700, 0.800);
  addSphere(M.foliage, 195.000, 3.700, 181.800, 0.500, 0.600, 0.500);
  stats.planters++;
  // hanging planter dupont-hang-1
  addCyl(M.steel, 197.364, 5.000, 186.200, 0.060, 0.900, false, {});
  addCyl(M.brickNeo, 197.364, 4.400, 186.200, 0.700, 0.550, false, {});
  addBox(M.concrete, 197.364, 4.720, 186.200, 0.800, 0.100, 0.800, 0.000, false, {});
  const fm1 = R() < 0.5 ? 'blossom' : 'foliage';
  addSphere(M[fm1], 197.364, 4.050, 186.200, 0.800, 0.700, 0.800);
  addSphere(M.foliage, 197.364, 3.700, 186.200, 0.500, 0.600, 0.500);
  stats.planters++;
  // hanging planter dupont-hang-2
  addCyl(M.steel, 199.727, 5.000, 181.800, 0.060, 0.900, false, {});
  addCyl(M.brickNeo, 199.727, 4.400, 181.800, 0.700, 0.550, false, {});
  addBox(M.concrete, 199.727, 4.720, 181.800, 0.800, 0.100, 0.800, 0.000, false, {});
  const fm2 = R() < 0.5 ? 'blossom' : 'foliage';
  addSphere(M[fm2], 199.727, 4.050, 181.800, 0.800, 0.700, 0.800);
  addSphere(M.foliage, 199.727, 3.700, 181.800, 0.500, 0.600, 0.500);
  stats.planters++;
  // hanging planter dupont-hang-3
  addCyl(M.steel, 202.091, 5.000, 186.200, 0.060, 0.900, false, {});
  addCyl(M.brickNeo, 202.091, 4.400, 186.200, 0.700, 0.550, false, {});
  addBox(M.concrete, 202.091, 4.720, 186.200, 0.800, 0.100, 0.800, 0.000, false, {});
  const fm3 = R() < 0.5 ? 'blossom' : 'foliage';
  addSphere(M[fm3], 202.091, 4.050, 186.200, 0.800, 0.700, 0.800);
  addSphere(M.foliage, 202.091, 3.700, 186.200, 0.500, 0.600, 0.500);
  stats.planters++;
  // hanging planter dupont-hang-4
  addCyl(M.steel, 204.455, 5.000, 181.800, 0.060, 0.900, false, {});
  addCyl(M.brickNeo, 204.455, 4.400, 181.800, 0.700, 0.550, false, {});
  addBox(M.concrete, 204.455, 4.720, 181.800, 0.800, 0.100, 0.800, 0.000, false, {});
  const fm4 = R() < 0.5 ? 'blossom' : 'foliage';
  addSphere(M[fm4], 204.455, 4.050, 181.800, 0.800, 0.700, 0.800);
  addSphere(M.foliage, 204.455, 3.700, 181.800, 0.500, 0.600, 0.500);
  stats.planters++;
  // hanging planter dupont-hang-5
  addCyl(M.steel, 206.818, 5.000, 186.200, 0.060, 0.900, false, {});
  addCyl(M.brickNeo, 206.818, 4.400, 186.200, 0.700, 0.550, false, {});
  addBox(M.concrete, 206.818, 4.720, 186.200, 0.800, 0.100, 0.800, 0.000, false, {});
  const fm5 = R() < 0.5 ? 'blossom' : 'foliage';
  addSphere(M[fm5], 206.818, 4.050, 186.200, 0.800, 0.700, 0.800);
  addSphere(M.foliage, 206.818, 3.700, 186.200, 0.500, 0.600, 0.500);
  stats.planters++;
  // hanging planter dupont-hang-6
  addCyl(M.steel, 209.182, 5.000, 181.800, 0.060, 0.900, false, {});
  addCyl(M.brickNeo, 209.182, 4.400, 181.800, 0.700, 0.550, false, {});
  addBox(M.concrete, 209.182, 4.720, 181.800, 0.800, 0.100, 0.800, 0.000, false, {});
  const fm6 = R() < 0.5 ? 'blossom' : 'foliage';
  addSphere(M[fm6], 209.182, 4.050, 181.800, 0.800, 0.700, 0.800);
  addSphere(M.foliage, 209.182, 3.700, 181.800, 0.500, 0.600, 0.500);
  stats.planters++;
  // hanging planter dupont-hang-7
  addCyl(M.steel, 211.545, 5.000, 186.200, 0.060, 0.900, false, {});
  addCyl(M.brickNeo, 211.545, 4.400, 186.200, 0.700, 0.550, false, {});
  addBox(M.concrete, 211.545, 4.720, 186.200, 0.800, 0.100, 0.800, 0.000, false, {});
  const fm7 = R() < 0.5 ? 'blossom' : 'foliage';
  addSphere(M[fm7], 211.545, 4.050, 186.200, 0.800, 0.700, 0.800);
  addSphere(M.foliage, 211.545, 3.700, 186.200, 0.500, 0.600, 0.500);
  stats.planters++;
  // hanging planter dupont-hang-8
  addCyl(M.steel, 213.909, 5.000, 181.800, 0.060, 0.900, false, {});
  addCyl(M.brickNeo, 213.909, 4.400, 181.800, 0.700, 0.550, false, {});
  addBox(M.concrete, 213.909, 4.720, 181.800, 0.800, 0.100, 0.800, 0.000, false, {});
  const fm8 = R() < 0.5 ? 'blossom' : 'foliage';
  addSphere(M[fm8], 213.909, 4.050, 181.800, 0.800, 0.700, 0.800);
  addSphere(M.foliage, 213.909, 3.700, 181.800, 0.500, 0.600, 0.500);
  stats.planters++;
  // hanging planter dupont-hang-9
  addCyl(M.steel, 216.273, 5.000, 186.200, 0.060, 0.900, false, {});
  addCyl(M.brickNeo, 216.273, 4.400, 186.200, 0.700, 0.550, false, {});
  addBox(M.concrete, 216.273, 4.720, 186.200, 0.800, 0.100, 0.800, 0.000, false, {});
  const fm9 = R() < 0.5 ? 'blossom' : 'foliage';
  addSphere(M[fm9], 216.273, 4.050, 186.200, 0.800, 0.700, 0.800);
  addSphere(M.foliage, 216.273, 3.700, 186.200, 0.500, 0.600, 0.500);
  stats.planters++;
  // hanging planter dupont-hang-10
  addCyl(M.steel, 218.636, 5.000, 181.800, 0.060, 0.900, false, {});
  addCyl(M.brickNeo, 218.636, 4.400, 181.800, 0.700, 0.550, false, {});
  addBox(M.concrete, 218.636, 4.720, 181.800, 0.800, 0.100, 0.800, 0.000, false, {});
  const fm10 = R() < 0.5 ? 'blossom' : 'foliage';
  addSphere(M[fm10], 218.636, 4.050, 181.800, 0.800, 0.700, 0.800);
  addSphere(M.foliage, 218.636, 3.700, 181.800, 0.500, 0.600, 0.500);
  stats.planters++;
  // hanging planter dupont-hang-11
  addCyl(M.steel, 221.000, 5.000, 186.200, 0.060, 0.900, false, {});
  addCyl(M.brickNeo, 221.000, 4.400, 186.200, 0.700, 0.550, false, {});
  addBox(M.concrete, 221.000, 4.720, 186.200, 0.800, 0.100, 0.800, 0.000, false, {});
  const fm11 = R() < 0.5 ? 'blossom' : 'foliage';
  addSphere(M[fm11], 221.000, 4.050, 186.200, 0.800, 0.700, 0.800);
  addSphere(M.foliage, 221.000, 3.700, 186.200, 0.500, 0.600, 0.500);
  stats.planters++;
  if (heavy) {
  // string bulb dupont-bulb-0
  addCyl(M.steel, 193.000, 5.050, 184.000, 0.040, 0.500, false, {});
  addSphere(M.lampGlow, 193.000, 4.750, 184.000, 0.220, 0.260, 0.220);
  // string bulb dupont-bulb-1
  addCyl(M.steel, 195.308, 5.050, 184.000, 0.040, 0.500, false, {});
  addSphere(M.lampGlow, 195.308, 4.750, 184.000, 0.220, 0.260, 0.220);
  // string bulb dupont-bulb-2
  addCyl(M.steel, 197.615, 5.050, 184.000, 0.040, 0.500, false, {});
  addSphere(M.lampGlow, 197.615, 4.750, 184.000, 0.220, 0.260, 0.220);
  // string bulb dupont-bulb-3
  addCyl(M.steel, 199.923, 5.050, 184.000, 0.040, 0.500, false, {});
  addSphere(M.lampGlow, 199.923, 4.750, 184.000, 0.220, 0.260, 0.220);
  // string bulb dupont-bulb-4
  addCyl(M.steel, 202.231, 5.050, 184.000, 0.040, 0.500, false, {});
  addSphere(M.lampGlow, 202.231, 4.750, 184.000, 0.220, 0.260, 0.220);
  // string bulb dupont-bulb-5
  addCyl(M.steel, 204.538, 5.050, 184.000, 0.040, 0.500, false, {});
  addSphere(M.lampGlow, 204.538, 4.750, 184.000, 0.220, 0.260, 0.220);
  // string bulb dupont-bulb-6
  addCyl(M.steel, 206.846, 5.050, 184.000, 0.040, 0.500, false, {});
  addSphere(M.lampGlow, 206.846, 4.750, 184.000, 0.220, 0.260, 0.220);
  // string bulb dupont-bulb-7
  addCyl(M.steel, 209.154, 5.050, 184.000, 0.040, 0.500, false, {});
  addSphere(M.lampGlow, 209.154, 4.750, 184.000, 0.220, 0.260, 0.220);
  // string bulb dupont-bulb-8
  addCyl(M.steel, 211.462, 5.050, 184.000, 0.040, 0.500, false, {});
  addSphere(M.lampGlow, 211.462, 4.750, 184.000, 0.220, 0.260, 0.220);
  // string bulb dupont-bulb-9
  addCyl(M.steel, 213.769, 5.050, 184.000, 0.040, 0.500, false, {});
  addSphere(M.lampGlow, 213.769, 4.750, 184.000, 0.220, 0.260, 0.220);
  // string bulb dupont-bulb-10
  addCyl(M.steel, 216.077, 5.050, 184.000, 0.040, 0.500, false, {});
  addSphere(M.lampGlow, 216.077, 4.750, 184.000, 0.220, 0.260, 0.220);
  // string bulb dupont-bulb-11
  addCyl(M.steel, 218.385, 5.050, 184.000, 0.040, 0.500, false, {});
  addSphere(M.lampGlow, 218.385, 4.750, 184.000, 0.220, 0.260, 0.220);
  // string bulb dupont-bulb-12
  addCyl(M.steel, 220.692, 5.050, 184.000, 0.040, 0.500, false, {});
  addSphere(M.lampGlow, 220.692, 4.750, 184.000, 0.220, 0.260, 0.220);
  // string bulb dupont-bulb-13
  addCyl(M.steel, 223.000, 5.050, 184.000, 0.040, 0.500, false, {});
  addSphere(M.lampGlow, 223.000, 4.750, 184.000, 0.220, 0.260, 0.220);
  }
  // climber vine dupont-vine-0S
  addSphere(M.foliage, 193.000, 1.600, 178.000, 1.100, 2.200, 1.100);
  addSphere(M.blossom, 193.000, 2.800, 178.000, 0.800, 1.000, 0.800);
  stats.planters++;
  // climber vine dupont-vine-0N
  addSphere(M.foliage, 193.000, 1.600, 190.000, 1.100, 2.200, 1.100);
  addSphere(M.blossom, 193.000, 2.800, 190.000, 0.800, 1.000, 0.800);
  stats.planters++;
  // climber vine dupont-vine-1S
  addSphere(M.foliage, 223.000, 1.600, 178.000, 1.100, 2.200, 1.100);
  addSphere(M.blossom, 223.000, 2.800, 178.000, 0.800, 1.000, 0.800);
  stats.planters++;
  // climber vine dupont-vine-1N
  addSphere(M.foliage, 223.000, 1.600, 190.000, 1.100, 2.200, 1.100);
  addSphere(M.blossom, 223.000, 2.800, 190.000, 0.800, 1.000, 0.800);
  stats.planters++;
  // ---- MODULE 3: pocket plazas P1..P4 (paving, seat walls, kiosks, signage, bollards, racks) ----
  // ===== pocket plaza P1 at (168, 96) =====
  addSurfaceBox(168.000, -0.200, 96.000, 26.000, 0.400, 20.000, 0.000, { kind: 'courtyard' });
  // P1 paving bands + medallion + expansion joints
  addBox(M.capitolPlaza, 168.000, -0.050, 96.000, 26.000, 0.300, 20.000, 0.000, false, {});
  // P1 paving band 0
  addBox(M.marbleDark, 158.000, 0.120, 96.000, 0.500, 0.100, 20.000, 0.000, false, {});
  // P1 paving band 1
  addBox(M.marbleDark, 162.000, 0.120, 96.000, 0.500, 0.100, 20.000, 0.000, false, {});
  // P1 paving band 2
  addBox(M.marbleDark, 166.000, 0.120, 96.000, 0.500, 0.100, 20.000, 0.000, false, {});
  // P1 paving band 3
  addBox(M.marbleDark, 170.000, 0.120, 96.000, 0.500, 0.100, 20.000, 0.000, false, {});
  // P1 paving band 4
  addBox(M.marbleDark, 174.000, 0.120, 96.000, 0.500, 0.100, 20.000, 0.000, false, {});
  // P1 paving band 5
  addBox(M.marbleDark, 178.000, 0.120, 96.000, 0.500, 0.100, 20.000, 0.000, false, {});
  addCyl(M.marble, 168.000, 0.100, 96.000, 5.000, 0.200, false, {});
  addCyl(M.neonGold, 168.000, 0.240, 96.000, 5.300, 0.080, false, {});
  addCyl(M.cobble, 168.000, 0.320, 96.000, 1.600, 0.100, false, {});
  stats.walls++; // P1 medallion
  // P1 seat wall 0 (stem, cap, end pilasters, skate stops)
  addBox(M.brickNeo, 159.000, 0.450, 104.000, 5.000, 0.900, 0.600, 0.000, true, {});
  addBox(M.marble, 159.000, 0.960, 104.000, 5.300, 0.140, 0.850, 0.000, false, {});
  addBox(M.concrete, 156.800, 0.700, 104.000, 0.500, 1.400, 0.700, 0.000, false, {});
  addBox(M.concrete, 161.200, 0.700, 104.000, 0.500, 1.400, 0.700, 0.000, false, {});
  addBox(M.steel, 157.800, 1.060, 104.000, 0.180, 0.100, 0.900, 0.000, false, {});
  addBox(M.steel, 160.200, 1.060, 104.000, 0.180, 0.100, 0.900, 0.000, false, {});
  stats.walls++;
  // P1 seat wall 1 (stem, cap, end pilasters, skate stops)
  addBox(M.brickNeo, 165.000, 0.450, 104.000, 5.000, 0.900, 0.600, 0.000, true, {});
  addBox(M.marble, 165.000, 0.960, 104.000, 5.300, 0.140, 0.850, 0.000, false, {});
  addBox(M.concrete, 162.800, 0.700, 104.000, 0.500, 1.400, 0.700, 0.000, false, {});
  addBox(M.concrete, 167.200, 0.700, 104.000, 0.500, 1.400, 0.700, 0.000, false, {});
  addBox(M.steel, 163.800, 1.060, 104.000, 0.180, 0.100, 0.900, 0.000, false, {});
  addBox(M.steel, 166.200, 1.060, 104.000, 0.180, 0.100, 0.900, 0.000, false, {});
  stats.walls++;
  // P1 seat wall 2 (stem, cap, end pilasters, skate stops)
  addBox(M.brickNeo, 171.000, 0.450, 104.000, 5.000, 0.900, 0.600, 0.000, true, {});
  addBox(M.marble, 171.000, 0.960, 104.000, 5.300, 0.140, 0.850, 0.000, false, {});
  addBox(M.concrete, 168.800, 0.700, 104.000, 0.500, 1.400, 0.700, 0.000, false, {});
  addBox(M.concrete, 173.200, 0.700, 104.000, 0.500, 1.400, 0.700, 0.000, false, {});
  addBox(M.steel, 169.800, 1.060, 104.000, 0.180, 0.100, 0.900, 0.000, false, {});
  addBox(M.steel, 172.200, 1.060, 104.000, 0.180, 0.100, 0.900, 0.000, false, {});
  stats.walls++;
  // P1 seat wall 3 (stem, cap, end pilasters, skate stops)
  addBox(M.brickNeo, 177.000, 0.450, 104.000, 5.000, 0.900, 0.600, 0.000, true, {});
  addBox(M.marble, 177.000, 0.960, 104.000, 5.300, 0.140, 0.850, 0.000, false, {});
  addBox(M.concrete, 174.800, 0.700, 104.000, 0.500, 1.400, 0.700, 0.000, false, {});
  addBox(M.concrete, 179.200, 0.700, 104.000, 0.500, 1.400, 0.700, 0.000, false, {});
  addBox(M.steel, 175.800, 1.060, 104.000, 0.180, 0.100, 0.900, 0.000, false, {});
  addBox(M.steel, 178.200, 1.060, 104.000, 0.180, 0.100, 0.900, 0.000, false, {});
  stats.walls++;
  // P1 corner planter 0 (body, rim, soil, shrub, flowers, drip ring)
  addBox(M.brickNeo, 157.000, 0.500, 88.000, 2.600, 1.000, 2.600, 0.000, true, {});
  addBox(M.marble, 157.000, 1.060, 88.000, 2.900, 0.140, 2.900, 0.000, false, {});
  addBox(M.concrete, 157.000, 0.950, 88.000, 2.300, 0.120, 2.300, 0.000, false, {});
  addSphere(M.foliage, 157.000, 1.700, 88.000, 1.900, 1.200, 1.900);
  addSphere(M.blossom, 157.000, 2.400, 88.000, 1.200, 0.700, 1.200);
  addCyl(M.steel, 157.000, 1.000, 88.000, 2.000, 0.100, false, {});
  stats.planters++;
  // P1 corner planter 1 (body, rim, soil, shrub, flowers, drip ring)
  addBox(M.brickNeo, 179.000, 0.500, 88.000, 2.600, 1.000, 2.600, 0.000, true, {});
  addBox(M.marble, 179.000, 1.060, 88.000, 2.900, 0.140, 2.900, 0.000, false, {});
  addBox(M.concrete, 179.000, 0.950, 88.000, 2.300, 0.120, 2.300, 0.000, false, {});
  addSphere(M.foliage, 179.000, 1.700, 88.000, 1.900, 1.200, 1.900);
  addSphere(M.blossom, 179.000, 2.400, 88.000, 1.200, 0.700, 1.200);
  addCyl(M.steel, 179.000, 1.000, 88.000, 2.000, 0.100, false, {});
  stats.planters++;
  // P1 corner planter 2 (body, rim, soil, shrub, flowers, drip ring)
  addBox(M.brickNeo, 157.000, 0.500, 104.000, 2.600, 1.000, 2.600, 0.000, true, {});
  addBox(M.marble, 157.000, 1.060, 104.000, 2.900, 0.140, 2.900, 0.000, false, {});
  addBox(M.concrete, 157.000, 0.950, 104.000, 2.300, 0.120, 2.300, 0.000, false, {});
  addSphere(M.foliage, 157.000, 1.700, 104.000, 1.900, 1.200, 1.900);
  addSphere(M.blossom, 157.000, 2.400, 104.000, 1.200, 0.700, 1.200);
  addCyl(M.steel, 157.000, 1.000, 104.000, 2.000, 0.100, false, {});
  stats.planters++;
  // P1 corner planter 3 (body, rim, soil, shrub, flowers, drip ring)
  addBox(M.brickNeo, 179.000, 0.500, 104.000, 2.600, 1.000, 2.600, 0.000, true, {});
  addBox(M.marble, 179.000, 1.060, 104.000, 2.900, 0.140, 2.900, 0.000, false, {});
  addBox(M.concrete, 179.000, 0.950, 104.000, 2.300, 0.120, 2.300, 0.000, false, {});
  addSphere(M.foliage, 179.000, 1.700, 104.000, 1.900, 1.200, 1.900);
  addSphere(M.blossom, 179.000, 2.400, 104.000, 1.200, 0.700, 1.200);
  addCyl(M.steel, 179.000, 1.000, 104.000, 2.000, 0.100, false, {});
  stats.planters++;
  // P1 kiosk (corner posts, bracket caps, layered roof, counter, shutters, menu boards, blade sign)
  addBox(M.steel, 173.400, 1.300, 89.800, 0.280, 2.600, 0.280, 0.000, false, {});
  addBox(M.steel, 173.400, 2.700, 89.800, 0.440, 0.160, 0.440, 0.000, false, {});
  addBox(M.steel, 176.600, 1.300, 89.800, 0.280, 2.600, 0.280, 0.000, false, {});
  addBox(M.steel, 176.600, 2.700, 89.800, 0.440, 0.160, 0.440, 0.000, false, {});
  addBox(M.steel, 173.400, 1.300, 92.200, 0.280, 2.600, 0.280, 0.000, false, {});
  addBox(M.steel, 173.400, 2.700, 92.200, 0.440, 0.160, 0.440, 0.000, false, {});
  addBox(M.steel, 176.600, 1.300, 92.200, 0.280, 2.600, 0.280, 0.000, false, {});
  addBox(M.steel, 176.600, 2.700, 92.200, 0.440, 0.160, 0.440, 0.000, false, {});
  addBox(M.trunk, 175.000, 2.850, 91.000, 4.400, 0.180, 3.400, 0.000, false, {});
  addBox(M.marbleDark, 175.000, 3.050, 91.000, 4.800, 0.140, 3.800, 0.000, false, {});
  addBox(M.neonCyan, 175.000, 3.200, 91.000, 4.800, 0.080, 3.800, 0.000, false, {});
  addBox(M.concrete, 175.000, 1.000, 92.000, 3.600, 1.000, 0.500, 0.000, true, {});
  addBox(M.marble, 175.000, 1.560, 92.000, 3.800, 0.120, 0.700, 0.000, false, {});
  addBox(M.steel, 174.000, 1.900, 89.800, 1.200, 1.000, 0.080, 0.000, false, {});
  addBox(M.steel, 176.000, 1.900, 89.800, 1.200, 1.000, 0.080, 0.000, false, {});
  addBox(M.glassDark, 174.000, 1.900, 89.860, 1.000, 0.800, 0.060, 0.000, false, {});
  addBox(M.glassDark, 176.000, 1.900, 89.860, 1.000, 0.800, 0.060, 0.000, false, {});
  addCyl(M.steel, 177.400, 2.200, 91.000, 0.160, 4.400, false, {});
  addBox(M.signalHousing, 177.400, 4.300, 91.000, 0.900, 1.200, 0.300, 0.000, false, {});
  addBox(M.neonGold, 177.400, 4.300, 91.170, 0.700, 1.000, 0.040, 0.000, false, {});
  addBox(M.marbleDark, 177.400, 3.600, 91.000, 1.000, 0.160, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 177.400, 4.950, 91.000, 1.000, 0.160, 0.400, 0.000, false, {});
  stats.kiosks++;
  addAABBCollider(175.000, 1.300, 91.000, 4.400, 2.600, 3.400, { kind: 'kiosk' });
  stats.colliders++; // P1 kiosk collider
  // P1 directory sign (twin posts, framed cabinet, glazing bars, header, map panel, kick plate)
  addBox(M.steel, 160.200, 1.100, 91.000, 0.180, 2.200, 0.180, 0.000, false, {});
  addBox(M.steel, 161.800, 1.100, 91.000, 0.180, 2.200, 0.180, 0.000, false, {});
  addBox(M.marbleDark, 161.000, 1.700, 91.000, 2.000, 1.300, 0.240, 0.000, false, {});
  addBox(M.glassDark, 161.000, 1.700, 91.130, 1.800, 1.100, 0.040, 0.000, false, {});
  addBox(M.steel, 161.000, 1.700, 91.140, 0.080, 1.100, 0.060, 0.000, false, {});
  addBox(M.steel, 161.000, 1.700, 91.140, 1.800, 0.080, 0.060, 0.000, false, {});
  addBox(M.neonCyan, 161.000, 2.500, 91.000, 2.000, 0.300, 0.260, 0.000, false, {});
  addBox(M.concrete, 161.000, 0.150, 91.000, 2.200, 0.300, 0.600, 0.000, false, {});
  stats.signs++;
  // P1 bollard 0 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 181.500, 0.150, 96.000, 0.500, 0.300, false, {});
  addCyl(M.steel, 181.500, 0.600, 96.000, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 181.500, 0.850, 96.000, 0.340, 0.140, false, {});
  addSphere(M.steel, 181.500, 1.100, 96.000, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P1 bollard 1 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 177.546, 0.150, 103.425, 0.500, 0.300, false, {});
  addCyl(M.steel, 177.546, 0.600, 103.425, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 177.546, 0.850, 103.425, 0.340, 0.140, false, {});
  addSphere(M.steel, 177.546, 1.100, 103.425, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P1 bollard 2 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 168.000, 0.150, 106.500, 0.500, 0.300, false, {});
  addCyl(M.steel, 168.000, 0.600, 106.500, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 168.000, 0.850, 106.500, 0.340, 0.140, false, {});
  addSphere(M.steel, 168.000, 1.100, 106.500, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P1 bollard 3 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 158.454, 0.150, 103.425, 0.500, 0.300, false, {});
  addCyl(M.steel, 158.454, 0.600, 103.425, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 158.454, 0.850, 103.425, 0.340, 0.140, false, {});
  addSphere(M.steel, 158.454, 1.100, 103.425, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P1 bollard 4 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 154.500, 0.150, 96.000, 0.500, 0.300, false, {});
  addCyl(M.steel, 154.500, 0.600, 96.000, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 154.500, 0.850, 96.000, 0.340, 0.140, false, {});
  addSphere(M.steel, 154.500, 1.100, 96.000, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P1 bollard 5 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 158.454, 0.150, 88.575, 0.500, 0.300, false, {});
  addCyl(M.steel, 158.454, 0.600, 88.575, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 158.454, 0.850, 88.575, 0.340, 0.140, false, {});
  addSphere(M.steel, 158.454, 1.100, 88.575, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P1 bollard 6 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 168.000, 0.150, 85.500, 0.500, 0.300, false, {});
  addCyl(M.steel, 168.000, 0.600, 85.500, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 168.000, 0.850, 85.500, 0.340, 0.140, false, {});
  addSphere(M.steel, 168.000, 1.100, 85.500, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P1 bollard 7 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 177.546, 0.150, 88.575, 0.500, 0.300, false, {});
  addCyl(M.steel, 177.546, 0.600, 88.575, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 177.546, 0.850, 88.575, 0.340, 0.140, false, {});
  addSphere(M.steel, 177.546, 1.100, 88.575, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P1 lamp 0 (foundation, pole, collar rings, arm, head, diffuser)
  addCyl(M.concrete, 158.000, 0.200, 89.000, 0.800, 0.400, false, {});
  addCyl(M.steel, 158.000, 2.600, 89.000, 0.280, 4.800, false, {});
  addCyl(M.steel, 158.000, 1.600, 89.000, 0.400, 0.180, false, {});
  addCyl(M.steel, 158.000, 3.600, 89.000, 0.400, 0.180, false, {});
  addBox(M.steel, 158.700, 4.900, 89.000, 1.500, 0.140, 0.140, 0.000, false, {});
  addBox(M.signalHousing, 159.300, 4.750, 89.000, 0.600, 0.250, 0.400, 0.000, false, {});
  addSphere(M.lampGlow, 159.300, 4.600, 89.000, 0.450, 0.180, 0.300);
  stats.lamps++;
  // P1 lamp 1 (foundation, pole, collar rings, arm, head, diffuser)
  addCyl(M.concrete, 178.000, 0.200, 103.000, 0.800, 0.400, false, {});
  addCyl(M.steel, 178.000, 2.600, 103.000, 0.280, 4.800, false, {});
  addCyl(M.steel, 178.000, 1.600, 103.000, 0.400, 0.180, false, {});
  addCyl(M.steel, 178.000, 3.600, 103.000, 0.400, 0.180, false, {});
  addBox(M.steel, 178.700, 4.900, 103.000, 1.500, 0.140, 0.140, 0.000, false, {});
  addBox(M.signalHousing, 179.300, 4.750, 103.000, 0.600, 0.250, 0.400, 0.000, false, {});
  addSphere(M.lampGlow, 179.300, 4.600, 103.000, 0.450, 0.180, 0.300);
  stats.lamps++;
  // P1 bike rack hoop 0
  addBox(M.steel, 164.000, 0.500, 87.400, 0.100, 1.000, 0.100, 0.000, false, {});
  addBox(M.steel, 164.800, 0.500, 87.400, 0.100, 1.000, 0.100, 0.000, false, {});
  addBox(M.steel, 164.400, 0.950, 87.400, 0.900, 0.100, 0.100, 0.000, false, {});
  // P1 bike rack hoop 1
  addBox(M.steel, 165.200, 0.500, 87.400, 0.100, 1.000, 0.100, 0.000, false, {});
  addBox(M.steel, 166.000, 0.500, 87.400, 0.100, 1.000, 0.100, 0.000, false, {});
  addBox(M.steel, 165.600, 0.950, 87.400, 0.900, 0.100, 0.100, 0.000, false, {});
  // P1 bike rack hoop 2
  addBox(M.steel, 166.400, 0.500, 87.400, 0.100, 1.000, 0.100, 0.000, false, {});
  addBox(M.steel, 167.200, 0.500, 87.400, 0.100, 1.000, 0.100, 0.000, false, {});
  addBox(M.steel, 166.800, 0.950, 87.400, 0.900, 0.100, 0.100, 0.000, false, {});
  // P1 trash drum + rim + dome lid
  addCyl(M.steel, 156.500, 0.550, 98.000, 0.700, 1.100, false, {});
  addCyl(M.marbleDark, 156.500, 1.120, 98.000, 0.780, 0.100, false, {});
  addSphere(M.steel, 156.500, 1.300, 98.000, 0.700, 0.350, 0.700);
  // P1 trash drum + rim + dome lid
  addCyl(M.steel, 179.500, 0.550, 94.000, 0.700, 1.100, false, {});
  addCyl(M.marbleDark, 179.500, 1.120, 94.000, 0.780, 0.100, false, {});
  addSphere(M.steel, 179.500, 1.300, 94.000, 0.700, 0.350, 0.700);
  // ===== pocket plaza P2 at (252, 104) =====
  addSurfaceBox(252.000, -0.200, 104.000, 26.000, 0.400, 20.000, 0.100, { kind: 'courtyard' });
  // P2 paving bands + medallion + expansion joints
  addBox(M.capitolPlaza, 252.000, -0.050, 104.000, 26.000, 0.300, 20.000, 0.100, false, {});
  // P2 paving band 0
  addBox(M.marbleDark, 242.050, 0.120, 104.998, 0.500, 0.100, 20.000, 0.100, false, {});
  // P2 paving band 1
  addBox(M.marbleDark, 246.030, 0.120, 104.599, 0.500, 0.100, 20.000, 0.100, false, {});
  // P2 paving band 2
  addBox(M.marbleDark, 250.010, 0.120, 104.200, 0.500, 0.100, 20.000, 0.100, false, {});
  // P2 paving band 3
  addBox(M.marbleDark, 253.990, 0.120, 103.800, 0.500, 0.100, 20.000, 0.100, false, {});
  // P2 paving band 4
  addBox(M.marbleDark, 257.970, 0.120, 103.401, 0.500, 0.100, 20.000, 0.100, false, {});
  // P2 paving band 5
  addBox(M.marbleDark, 261.950, 0.120, 103.002, 0.500, 0.100, 20.000, 0.100, false, {});
  addCyl(M.marble, 252.000, 0.100, 104.000, 5.000, 0.200, false, {});
  addCyl(M.neonGold, 252.000, 0.240, 104.000, 5.300, 0.080, false, {});
  addCyl(M.cobble, 252.000, 0.320, 104.000, 1.600, 0.100, false, {});
  stats.walls++; // P2 medallion
  // P2 seat wall 0 (stem, cap, end pilasters, skate stops)
  addBox(M.brickNeo, 243.000, 0.450, 112.000, 5.000, 0.900, 0.600, 0.100, true, {});
  addBox(M.marble, 243.000, 0.960, 112.000, 5.300, 0.140, 0.850, 0.100, false, {});
  addBox(M.concrete, 240.800, 0.700, 112.000, 0.500, 1.400, 0.700, 0.100, false, {});
  addBox(M.concrete, 245.200, 0.700, 112.000, 0.500, 1.400, 0.700, 0.100, false, {});
  addBox(M.steel, 241.800, 1.060, 112.000, 0.180, 0.100, 0.900, 0.100, false, {});
  addBox(M.steel, 244.200, 1.060, 112.000, 0.180, 0.100, 0.900, 0.100, false, {});
  stats.walls++;
  // P2 seat wall 1 (stem, cap, end pilasters, skate stops)
  addBox(M.brickNeo, 249.000, 0.450, 112.000, 5.000, 0.900, 0.600, 0.100, true, {});
  addBox(M.marble, 249.000, 0.960, 112.000, 5.300, 0.140, 0.850, 0.100, false, {});
  addBox(M.concrete, 246.800, 0.700, 112.000, 0.500, 1.400, 0.700, 0.100, false, {});
  addBox(M.concrete, 251.200, 0.700, 112.000, 0.500, 1.400, 0.700, 0.100, false, {});
  addBox(M.steel, 247.800, 1.060, 112.000, 0.180, 0.100, 0.900, 0.100, false, {});
  addBox(M.steel, 250.200, 1.060, 112.000, 0.180, 0.100, 0.900, 0.100, false, {});
  stats.walls++;
  // P2 seat wall 2 (stem, cap, end pilasters, skate stops)
  addBox(M.brickNeo, 255.000, 0.450, 112.000, 5.000, 0.900, 0.600, 0.100, true, {});
  addBox(M.marble, 255.000, 0.960, 112.000, 5.300, 0.140, 0.850, 0.100, false, {});
  addBox(M.concrete, 252.800, 0.700, 112.000, 0.500, 1.400, 0.700, 0.100, false, {});
  addBox(M.concrete, 257.200, 0.700, 112.000, 0.500, 1.400, 0.700, 0.100, false, {});
  addBox(M.steel, 253.800, 1.060, 112.000, 0.180, 0.100, 0.900, 0.100, false, {});
  addBox(M.steel, 256.200, 1.060, 112.000, 0.180, 0.100, 0.900, 0.100, false, {});
  stats.walls++;
  // P2 seat wall 3 (stem, cap, end pilasters, skate stops)
  addBox(M.brickNeo, 261.000, 0.450, 112.000, 5.000, 0.900, 0.600, 0.100, true, {});
  addBox(M.marble, 261.000, 0.960, 112.000, 5.300, 0.140, 0.850, 0.100, false, {});
  addBox(M.concrete, 258.800, 0.700, 112.000, 0.500, 1.400, 0.700, 0.100, false, {});
  addBox(M.concrete, 263.200, 0.700, 112.000, 0.500, 1.400, 0.700, 0.100, false, {});
  addBox(M.steel, 259.800, 1.060, 112.000, 0.180, 0.100, 0.900, 0.100, false, {});
  addBox(M.steel, 262.200, 1.060, 112.000, 0.180, 0.100, 0.900, 0.100, false, {});
  stats.walls++;
  // P2 corner planter 0 (body, rim, soil, shrub, flowers, drip ring)
  addBox(M.brickNeo, 241.000, 0.500, 96.000, 2.600, 1.000, 2.600, 0.100, true, {});
  addBox(M.marble, 241.000, 1.060, 96.000, 2.900, 0.140, 2.900, 0.100, false, {});
  addBox(M.concrete, 241.000, 0.950, 96.000, 2.300, 0.120, 2.300, 0.100, false, {});
  addSphere(M.foliage, 241.000, 1.700, 96.000, 1.900, 1.200, 1.900);
  addSphere(M.blossom, 241.000, 2.400, 96.000, 1.200, 0.700, 1.200);
  addCyl(M.steel, 241.000, 1.000, 96.000, 2.000, 0.100, false, {});
  stats.planters++;
  // P2 corner planter 1 (body, rim, soil, shrub, flowers, drip ring)
  addBox(M.brickNeo, 263.000, 0.500, 96.000, 2.600, 1.000, 2.600, 0.100, true, {});
  addBox(M.marble, 263.000, 1.060, 96.000, 2.900, 0.140, 2.900, 0.100, false, {});
  addBox(M.concrete, 263.000, 0.950, 96.000, 2.300, 0.120, 2.300, 0.100, false, {});
  addSphere(M.foliage, 263.000, 1.700, 96.000, 1.900, 1.200, 1.900);
  addSphere(M.blossom, 263.000, 2.400, 96.000, 1.200, 0.700, 1.200);
  addCyl(M.steel, 263.000, 1.000, 96.000, 2.000, 0.100, false, {});
  stats.planters++;
  // P2 corner planter 2 (body, rim, soil, shrub, flowers, drip ring)
  addBox(M.brickNeo, 241.000, 0.500, 112.000, 2.600, 1.000, 2.600, 0.100, true, {});
  addBox(M.marble, 241.000, 1.060, 112.000, 2.900, 0.140, 2.900, 0.100, false, {});
  addBox(M.concrete, 241.000, 0.950, 112.000, 2.300, 0.120, 2.300, 0.100, false, {});
  addSphere(M.foliage, 241.000, 1.700, 112.000, 1.900, 1.200, 1.900);
  addSphere(M.blossom, 241.000, 2.400, 112.000, 1.200, 0.700, 1.200);
  addCyl(M.steel, 241.000, 1.000, 112.000, 2.000, 0.100, false, {});
  stats.planters++;
  // P2 corner planter 3 (body, rim, soil, shrub, flowers, drip ring)
  addBox(M.brickNeo, 263.000, 0.500, 112.000, 2.600, 1.000, 2.600, 0.100, true, {});
  addBox(M.marble, 263.000, 1.060, 112.000, 2.900, 0.140, 2.900, 0.100, false, {});
  addBox(M.concrete, 263.000, 0.950, 112.000, 2.300, 0.120, 2.300, 0.100, false, {});
  addSphere(M.foliage, 263.000, 1.700, 112.000, 1.900, 1.200, 1.900);
  addSphere(M.blossom, 263.000, 2.400, 112.000, 1.200, 0.700, 1.200);
  addCyl(M.steel, 263.000, 1.000, 112.000, 2.000, 0.100, false, {});
  stats.planters++;
  // P2 kiosk (corner posts, bracket caps, layered roof, counter, shutters, menu boards, blade sign)
  addBox(M.steel, 257.400, 1.300, 97.800, 0.280, 2.600, 0.280, 0.100, false, {});
  addBox(M.steel, 257.400, 2.700, 97.800, 0.440, 0.160, 0.440, 0.100, false, {});
  addBox(M.steel, 260.600, 1.300, 97.800, 0.280, 2.600, 0.280, 0.100, false, {});
  addBox(M.steel, 260.600, 2.700, 97.800, 0.440, 0.160, 0.440, 0.100, false, {});
  addBox(M.steel, 257.400, 1.300, 100.200, 0.280, 2.600, 0.280, 0.100, false, {});
  addBox(M.steel, 257.400, 2.700, 100.200, 0.440, 0.160, 0.440, 0.100, false, {});
  addBox(M.steel, 260.600, 1.300, 100.200, 0.280, 2.600, 0.280, 0.100, false, {});
  addBox(M.steel, 260.600, 2.700, 100.200, 0.440, 0.160, 0.440, 0.100, false, {});
  addBox(M.trunk, 259.000, 2.850, 99.000, 4.400, 0.180, 3.400, 0.100, false, {});
  addBox(M.marbleDark, 259.000, 3.050, 99.000, 4.800, 0.140, 3.800, 0.100, false, {});
  addBox(M.neonCyan, 259.000, 3.200, 99.000, 4.800, 0.080, 3.800, 0.100, false, {});
  addBox(M.concrete, 259.000, 1.000, 100.000, 3.600, 1.000, 0.500, 0.100, true, {});
  addBox(M.marble, 259.000, 1.560, 100.000, 3.800, 0.120, 0.700, 0.100, false, {});
  addBox(M.steel, 258.000, 1.900, 97.800, 1.200, 1.000, 0.080, 0.100, false, {});
  addBox(M.steel, 260.000, 1.900, 97.800, 1.200, 1.000, 0.080, 0.100, false, {});
  addBox(M.glassDark, 258.000, 1.900, 97.860, 1.000, 0.800, 0.060, 0.100, false, {});
  addBox(M.glassDark, 260.000, 1.900, 97.860, 1.000, 0.800, 0.060, 0.100, false, {});
  addCyl(M.steel, 261.400, 2.200, 99.000, 0.160, 4.400, false, {});
  addBox(M.signalHousing, 261.400, 4.300, 99.000, 0.900, 1.200, 0.300, 0.100, false, {});
  addBox(M.neonGold, 261.400, 4.300, 99.170, 0.700, 1.000, 0.040, 0.100, false, {});
  addBox(M.marbleDark, 261.400, 3.600, 99.000, 1.000, 0.160, 0.400, 0.100, false, {});
  addBox(M.marbleDark, 261.400, 4.950, 99.000, 1.000, 0.160, 0.400, 0.100, false, {});
  stats.kiosks++;
  addAABBCollider(259.000, 1.300, 99.000, 4.400, 2.600, 3.400, { kind: 'kiosk' });
  stats.colliders++; // P2 kiosk collider
  // P2 directory sign (twin posts, framed cabinet, glazing bars, header, map panel, kick plate)
  addBox(M.steel, 244.200, 1.100, 99.000, 0.180, 2.200, 0.180, 0.100, false, {});
  addBox(M.steel, 245.800, 1.100, 99.000, 0.180, 2.200, 0.180, 0.100, false, {});
  addBox(M.marbleDark, 245.000, 1.700, 99.000, 2.000, 1.300, 0.240, 0.100, false, {});
  addBox(M.glassDark, 245.000, 1.700, 99.130, 1.800, 1.100, 0.040, 0.100, false, {});
  addBox(M.steel, 245.000, 1.700, 99.140, 0.080, 1.100, 0.060, 0.100, false, {});
  addBox(M.steel, 245.000, 1.700, 99.140, 1.800, 0.080, 0.060, 0.100, false, {});
  addBox(M.neonCyan, 245.000, 2.500, 99.000, 2.000, 0.300, 0.260, 0.100, false, {});
  addBox(M.concrete, 245.000, 0.150, 99.000, 2.200, 0.300, 0.600, 0.100, false, {});
  stats.signs++;
  // P2 bollard 0 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 265.500, 0.150, 104.000, 0.500, 0.300, false, {});
  addCyl(M.steel, 265.500, 0.600, 104.000, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 265.500, 0.850, 104.000, 0.340, 0.140, false, {});
  addSphere(M.steel, 265.500, 1.100, 104.000, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P2 bollard 1 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 261.546, 0.150, 111.425, 0.500, 0.300, false, {});
  addCyl(M.steel, 261.546, 0.600, 111.425, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 261.546, 0.850, 111.425, 0.340, 0.140, false, {});
  addSphere(M.steel, 261.546, 1.100, 111.425, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P2 bollard 2 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 252.000, 0.150, 114.500, 0.500, 0.300, false, {});
  addCyl(M.steel, 252.000, 0.600, 114.500, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 252.000, 0.850, 114.500, 0.340, 0.140, false, {});
  addSphere(M.steel, 252.000, 1.100, 114.500, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P2 bollard 3 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 242.454, 0.150, 111.425, 0.500, 0.300, false, {});
  addCyl(M.steel, 242.454, 0.600, 111.425, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 242.454, 0.850, 111.425, 0.340, 0.140, false, {});
  addSphere(M.steel, 242.454, 1.100, 111.425, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P2 bollard 4 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 238.500, 0.150, 104.000, 0.500, 0.300, false, {});
  addCyl(M.steel, 238.500, 0.600, 104.000, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 238.500, 0.850, 104.000, 0.340, 0.140, false, {});
  addSphere(M.steel, 238.500, 1.100, 104.000, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P2 bollard 5 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 242.454, 0.150, 96.575, 0.500, 0.300, false, {});
  addCyl(M.steel, 242.454, 0.600, 96.575, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 242.454, 0.850, 96.575, 0.340, 0.140, false, {});
  addSphere(M.steel, 242.454, 1.100, 96.575, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P2 bollard 6 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 252.000, 0.150, 93.500, 0.500, 0.300, false, {});
  addCyl(M.steel, 252.000, 0.600, 93.500, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 252.000, 0.850, 93.500, 0.340, 0.140, false, {});
  addSphere(M.steel, 252.000, 1.100, 93.500, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P2 bollard 7 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 261.546, 0.150, 96.575, 0.500, 0.300, false, {});
  addCyl(M.steel, 261.546, 0.600, 96.575, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 261.546, 0.850, 96.575, 0.340, 0.140, false, {});
  addSphere(M.steel, 261.546, 1.100, 96.575, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P2 lamp 0 (foundation, pole, collar rings, arm, head, diffuser)
  addCyl(M.concrete, 242.000, 0.200, 97.000, 0.800, 0.400, false, {});
  addCyl(M.steel, 242.000, 2.600, 97.000, 0.280, 4.800, false, {});
  addCyl(M.steel, 242.000, 1.600, 97.000, 0.400, 0.180, false, {});
  addCyl(M.steel, 242.000, 3.600, 97.000, 0.400, 0.180, false, {});
  addBox(M.steel, 242.700, 4.900, 97.000, 1.500, 0.140, 0.140, 0.100, false, {});
  addBox(M.signalHousing, 243.300, 4.750, 97.000, 0.600, 0.250, 0.400, 0.100, false, {});
  addSphere(M.lampGlow, 243.300, 4.600, 97.000, 0.450, 0.180, 0.300);
  stats.lamps++;
  // P2 lamp 1 (foundation, pole, collar rings, arm, head, diffuser)
  addCyl(M.concrete, 262.000, 0.200, 111.000, 0.800, 0.400, false, {});
  addCyl(M.steel, 262.000, 2.600, 111.000, 0.280, 4.800, false, {});
  addCyl(M.steel, 262.000, 1.600, 111.000, 0.400, 0.180, false, {});
  addCyl(M.steel, 262.000, 3.600, 111.000, 0.400, 0.180, false, {});
  addBox(M.steel, 262.700, 4.900, 111.000, 1.500, 0.140, 0.140, 0.100, false, {});
  addBox(M.signalHousing, 263.300, 4.750, 111.000, 0.600, 0.250, 0.400, 0.100, false, {});
  addSphere(M.lampGlow, 263.300, 4.600, 111.000, 0.450, 0.180, 0.300);
  stats.lamps++;
  // P2 bike rack hoop 0
  addBox(M.steel, 248.000, 0.500, 95.400, 0.100, 1.000, 0.100, 0.100, false, {});
  addBox(M.steel, 248.800, 0.500, 95.400, 0.100, 1.000, 0.100, 0.100, false, {});
  addBox(M.steel, 248.400, 0.950, 95.400, 0.900, 0.100, 0.100, 0.100, false, {});
  // P2 bike rack hoop 1
  addBox(M.steel, 249.200, 0.500, 95.400, 0.100, 1.000, 0.100, 0.100, false, {});
  addBox(M.steel, 250.000, 0.500, 95.400, 0.100, 1.000, 0.100, 0.100, false, {});
  addBox(M.steel, 249.600, 0.950, 95.400, 0.900, 0.100, 0.100, 0.100, false, {});
  // P2 bike rack hoop 2
  addBox(M.steel, 250.400, 0.500, 95.400, 0.100, 1.000, 0.100, 0.100, false, {});
  addBox(M.steel, 251.200, 0.500, 95.400, 0.100, 1.000, 0.100, 0.100, false, {});
  addBox(M.steel, 250.800, 0.950, 95.400, 0.900, 0.100, 0.100, 0.100, false, {});
  // P2 trash drum + rim + dome lid
  addCyl(M.steel, 240.500, 0.550, 106.000, 0.700, 1.100, false, {});
  addCyl(M.marbleDark, 240.500, 1.120, 106.000, 0.780, 0.100, false, {});
  addSphere(M.steel, 240.500, 1.300, 106.000, 0.700, 0.350, 0.700);
  // P2 trash drum + rim + dome lid
  addCyl(M.steel, 263.500, 0.550, 102.000, 0.700, 1.100, false, {});
  addCyl(M.marbleDark, 263.500, 1.120, 102.000, 0.780, 0.100, false, {});
  addSphere(M.steel, 263.500, 1.300, 102.000, 0.700, 0.350, 0.700);
  // ===== pocket plaza P3 at (176, 184) =====
  addSurfaceBox(176.000, -0.200, 184.000, 26.000, 0.400, 20.000, -0.080, { kind: 'courtyard' });
  // P3 paving bands + medallion + expansion joints
  addBox(M.capitolPlaza, 176.000, -0.050, 184.000, 26.000, 0.300, 20.000, -0.080, false, {});
  // P3 paving band 0
  addBox(M.marbleDark, 166.032, 0.120, 183.201, 0.500, 0.100, 20.000, -0.080, false, {});
  // P3 paving band 1
  addBox(M.marbleDark, 170.019, 0.120, 183.521, 0.500, 0.100, 20.000, -0.080, false, {});
  // P3 paving band 2
  addBox(M.marbleDark, 174.006, 0.120, 183.840, 0.500, 0.100, 20.000, -0.080, false, {});
  // P3 paving band 3
  addBox(M.marbleDark, 177.994, 0.120, 184.160, 0.500, 0.100, 20.000, -0.080, false, {});
  // P3 paving band 4
  addBox(M.marbleDark, 181.981, 0.120, 184.479, 0.500, 0.100, 20.000, -0.080, false, {});
  // P3 paving band 5
  addBox(M.marbleDark, 185.968, 0.120, 184.799, 0.500, 0.100, 20.000, -0.080, false, {});
  addCyl(M.marble, 176.000, 0.100, 184.000, 5.000, 0.200, false, {});
  addCyl(M.neonGold, 176.000, 0.240, 184.000, 5.300, 0.080, false, {});
  addCyl(M.cobble, 176.000, 0.320, 184.000, 1.600, 0.100, false, {});
  stats.walls++; // P3 medallion
  // P3 seat wall 0 (stem, cap, end pilasters, skate stops)
  addBox(M.brickNeo, 167.000, 0.450, 192.000, 5.000, 0.900, 0.600, -0.080, true, {});
  addBox(M.marble, 167.000, 0.960, 192.000, 5.300, 0.140, 0.850, -0.080, false, {});
  addBox(M.concrete, 164.800, 0.700, 192.000, 0.500, 1.400, 0.700, -0.080, false, {});
  addBox(M.concrete, 169.200, 0.700, 192.000, 0.500, 1.400, 0.700, -0.080, false, {});
  addBox(M.steel, 165.800, 1.060, 192.000, 0.180, 0.100, 0.900, -0.080, false, {});
  addBox(M.steel, 168.200, 1.060, 192.000, 0.180, 0.100, 0.900, -0.080, false, {});
  stats.walls++;
  // P3 seat wall 1 (stem, cap, end pilasters, skate stops)
  addBox(M.brickNeo, 173.000, 0.450, 192.000, 5.000, 0.900, 0.600, -0.080, true, {});
  addBox(M.marble, 173.000, 0.960, 192.000, 5.300, 0.140, 0.850, -0.080, false, {});
  addBox(M.concrete, 170.800, 0.700, 192.000, 0.500, 1.400, 0.700, -0.080, false, {});
  addBox(M.concrete, 175.200, 0.700, 192.000, 0.500, 1.400, 0.700, -0.080, false, {});
  addBox(M.steel, 171.800, 1.060, 192.000, 0.180, 0.100, 0.900, -0.080, false, {});
  addBox(M.steel, 174.200, 1.060, 192.000, 0.180, 0.100, 0.900, -0.080, false, {});
  stats.walls++;
  // P3 seat wall 2 (stem, cap, end pilasters, skate stops)
  addBox(M.brickNeo, 179.000, 0.450, 192.000, 5.000, 0.900, 0.600, -0.080, true, {});
  addBox(M.marble, 179.000, 0.960, 192.000, 5.300, 0.140, 0.850, -0.080, false, {});
  addBox(M.concrete, 176.800, 0.700, 192.000, 0.500, 1.400, 0.700, -0.080, false, {});
  addBox(M.concrete, 181.200, 0.700, 192.000, 0.500, 1.400, 0.700, -0.080, false, {});
  addBox(M.steel, 177.800, 1.060, 192.000, 0.180, 0.100, 0.900, -0.080, false, {});
  addBox(M.steel, 180.200, 1.060, 192.000, 0.180, 0.100, 0.900, -0.080, false, {});
  stats.walls++;
  // P3 seat wall 3 (stem, cap, end pilasters, skate stops)
  addBox(M.brickNeo, 185.000, 0.450, 192.000, 5.000, 0.900, 0.600, -0.080, true, {});
  addBox(M.marble, 185.000, 0.960, 192.000, 5.300, 0.140, 0.850, -0.080, false, {});
  addBox(M.concrete, 182.800, 0.700, 192.000, 0.500, 1.400, 0.700, -0.080, false, {});
  addBox(M.concrete, 187.200, 0.700, 192.000, 0.500, 1.400, 0.700, -0.080, false, {});
  addBox(M.steel, 183.800, 1.060, 192.000, 0.180, 0.100, 0.900, -0.080, false, {});
  addBox(M.steel, 186.200, 1.060, 192.000, 0.180, 0.100, 0.900, -0.080, false, {});
  stats.walls++;
  // P3 corner planter 0 (body, rim, soil, shrub, flowers, drip ring)
  addBox(M.brickNeo, 165.000, 0.500, 176.000, 2.600, 1.000, 2.600, -0.080, true, {});
  addBox(M.marble, 165.000, 1.060, 176.000, 2.900, 0.140, 2.900, -0.080, false, {});
  addBox(M.concrete, 165.000, 0.950, 176.000, 2.300, 0.120, 2.300, -0.080, false, {});
  addSphere(M.foliage, 165.000, 1.700, 176.000, 1.900, 1.200, 1.900);
  addSphere(M.blossom, 165.000, 2.400, 176.000, 1.200, 0.700, 1.200);
  addCyl(M.steel, 165.000, 1.000, 176.000, 2.000, 0.100, false, {});
  stats.planters++;
  // P3 corner planter 1 (body, rim, soil, shrub, flowers, drip ring)
  addBox(M.brickNeo, 187.000, 0.500, 176.000, 2.600, 1.000, 2.600, -0.080, true, {});
  addBox(M.marble, 187.000, 1.060, 176.000, 2.900, 0.140, 2.900, -0.080, false, {});
  addBox(M.concrete, 187.000, 0.950, 176.000, 2.300, 0.120, 2.300, -0.080, false, {});
  addSphere(M.foliage, 187.000, 1.700, 176.000, 1.900, 1.200, 1.900);
  addSphere(M.blossom, 187.000, 2.400, 176.000, 1.200, 0.700, 1.200);
  addCyl(M.steel, 187.000, 1.000, 176.000, 2.000, 0.100, false, {});
  stats.planters++;
  // P3 corner planter 2 (body, rim, soil, shrub, flowers, drip ring)
  addBox(M.brickNeo, 165.000, 0.500, 192.000, 2.600, 1.000, 2.600, -0.080, true, {});
  addBox(M.marble, 165.000, 1.060, 192.000, 2.900, 0.140, 2.900, -0.080, false, {});
  addBox(M.concrete, 165.000, 0.950, 192.000, 2.300, 0.120, 2.300, -0.080, false, {});
  addSphere(M.foliage, 165.000, 1.700, 192.000, 1.900, 1.200, 1.900);
  addSphere(M.blossom, 165.000, 2.400, 192.000, 1.200, 0.700, 1.200);
  addCyl(M.steel, 165.000, 1.000, 192.000, 2.000, 0.100, false, {});
  stats.planters++;
  // P3 corner planter 3 (body, rim, soil, shrub, flowers, drip ring)
  addBox(M.brickNeo, 187.000, 0.500, 192.000, 2.600, 1.000, 2.600, -0.080, true, {});
  addBox(M.marble, 187.000, 1.060, 192.000, 2.900, 0.140, 2.900, -0.080, false, {});
  addBox(M.concrete, 187.000, 0.950, 192.000, 2.300, 0.120, 2.300, -0.080, false, {});
  addSphere(M.foliage, 187.000, 1.700, 192.000, 1.900, 1.200, 1.900);
  addSphere(M.blossom, 187.000, 2.400, 192.000, 1.200, 0.700, 1.200);
  addCyl(M.steel, 187.000, 1.000, 192.000, 2.000, 0.100, false, {});
  stats.planters++;
  // P3 kiosk (corner posts, bracket caps, layered roof, counter, shutters, menu boards, blade sign)
  addBox(M.steel, 181.400, 1.300, 177.800, 0.280, 2.600, 0.280, -0.080, false, {});
  addBox(M.steel, 181.400, 2.700, 177.800, 0.440, 0.160, 0.440, -0.080, false, {});
  addBox(M.steel, 184.600, 1.300, 177.800, 0.280, 2.600, 0.280, -0.080, false, {});
  addBox(M.steel, 184.600, 2.700, 177.800, 0.440, 0.160, 0.440, -0.080, false, {});
  addBox(M.steel, 181.400, 1.300, 180.200, 0.280, 2.600, 0.280, -0.080, false, {});
  addBox(M.steel, 181.400, 2.700, 180.200, 0.440, 0.160, 0.440, -0.080, false, {});
  addBox(M.steel, 184.600, 1.300, 180.200, 0.280, 2.600, 0.280, -0.080, false, {});
  addBox(M.steel, 184.600, 2.700, 180.200, 0.440, 0.160, 0.440, -0.080, false, {});
  addBox(M.trunk, 183.000, 2.850, 179.000, 4.400, 0.180, 3.400, -0.080, false, {});
  addBox(M.marbleDark, 183.000, 3.050, 179.000, 4.800, 0.140, 3.800, -0.080, false, {});
  addBox(M.neonCyan, 183.000, 3.200, 179.000, 4.800, 0.080, 3.800, -0.080, false, {});
  addBox(M.concrete, 183.000, 1.000, 180.000, 3.600, 1.000, 0.500, -0.080, true, {});
  addBox(M.marble, 183.000, 1.560, 180.000, 3.800, 0.120, 0.700, -0.080, false, {});
  addBox(M.steel, 182.000, 1.900, 177.800, 1.200, 1.000, 0.080, -0.080, false, {});
  addBox(M.steel, 184.000, 1.900, 177.800, 1.200, 1.000, 0.080, -0.080, false, {});
  addBox(M.glassDark, 182.000, 1.900, 177.860, 1.000, 0.800, 0.060, -0.080, false, {});
  addBox(M.glassDark, 184.000, 1.900, 177.860, 1.000, 0.800, 0.060, -0.080, false, {});
  addCyl(M.steel, 185.400, 2.200, 179.000, 0.160, 4.400, false, {});
  addBox(M.signalHousing, 185.400, 4.300, 179.000, 0.900, 1.200, 0.300, -0.080, false, {});
  addBox(M.neonGold, 185.400, 4.300, 179.170, 0.700, 1.000, 0.040, -0.080, false, {});
  addBox(M.marbleDark, 185.400, 3.600, 179.000, 1.000, 0.160, 0.400, -0.080, false, {});
  addBox(M.marbleDark, 185.400, 4.950, 179.000, 1.000, 0.160, 0.400, -0.080, false, {});
  stats.kiosks++;
  addAABBCollider(183.000, 1.300, 179.000, 4.400, 2.600, 3.400, { kind: 'kiosk' });
  stats.colliders++; // P3 kiosk collider
  // P3 directory sign (twin posts, framed cabinet, glazing bars, header, map panel, kick plate)
  addBox(M.steel, 168.200, 1.100, 179.000, 0.180, 2.200, 0.180, -0.080, false, {});
  addBox(M.steel, 169.800, 1.100, 179.000, 0.180, 2.200, 0.180, -0.080, false, {});
  addBox(M.marbleDark, 169.000, 1.700, 179.000, 2.000, 1.300, 0.240, -0.080, false, {});
  addBox(M.glassDark, 169.000, 1.700, 179.130, 1.800, 1.100, 0.040, -0.080, false, {});
  addBox(M.steel, 169.000, 1.700, 179.140, 0.080, 1.100, 0.060, -0.080, false, {});
  addBox(M.steel, 169.000, 1.700, 179.140, 1.800, 0.080, 0.060, -0.080, false, {});
  addBox(M.neonCyan, 169.000, 2.500, 179.000, 2.000, 0.300, 0.260, -0.080, false, {});
  addBox(M.concrete, 169.000, 0.150, 179.000, 2.200, 0.300, 0.600, -0.080, false, {});
  stats.signs++;
  // P3 bollard 0 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 189.500, 0.150, 184.000, 0.500, 0.300, false, {});
  addCyl(M.steel, 189.500, 0.600, 184.000, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 189.500, 0.850, 184.000, 0.340, 0.140, false, {});
  addSphere(M.steel, 189.500, 1.100, 184.000, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P3 bollard 1 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 185.546, 0.150, 191.425, 0.500, 0.300, false, {});
  addCyl(M.steel, 185.546, 0.600, 191.425, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 185.546, 0.850, 191.425, 0.340, 0.140, false, {});
  addSphere(M.steel, 185.546, 1.100, 191.425, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P3 bollard 2 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 176.000, 0.150, 194.500, 0.500, 0.300, false, {});
  addCyl(M.steel, 176.000, 0.600, 194.500, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 176.000, 0.850, 194.500, 0.340, 0.140, false, {});
  addSphere(M.steel, 176.000, 1.100, 194.500, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P3 bollard 3 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 166.454, 0.150, 191.425, 0.500, 0.300, false, {});
  addCyl(M.steel, 166.454, 0.600, 191.425, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 166.454, 0.850, 191.425, 0.340, 0.140, false, {});
  addSphere(M.steel, 166.454, 1.100, 191.425, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P3 bollard 4 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 162.500, 0.150, 184.000, 0.500, 0.300, false, {});
  addCyl(M.steel, 162.500, 0.600, 184.000, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 162.500, 0.850, 184.000, 0.340, 0.140, false, {});
  addSphere(M.steel, 162.500, 1.100, 184.000, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P3 bollard 5 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 166.454, 0.150, 176.575, 0.500, 0.300, false, {});
  addCyl(M.steel, 166.454, 0.600, 176.575, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 166.454, 0.850, 176.575, 0.340, 0.140, false, {});
  addSphere(M.steel, 166.454, 1.100, 176.575, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P3 bollard 6 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 176.000, 0.150, 173.500, 0.500, 0.300, false, {});
  addCyl(M.steel, 176.000, 0.600, 173.500, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 176.000, 0.850, 173.500, 0.340, 0.140, false, {});
  addSphere(M.steel, 176.000, 1.100, 173.500, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P3 bollard 7 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 185.546, 0.150, 176.575, 0.500, 0.300, false, {});
  addCyl(M.steel, 185.546, 0.600, 176.575, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 185.546, 0.850, 176.575, 0.340, 0.140, false, {});
  addSphere(M.steel, 185.546, 1.100, 176.575, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P3 lamp 0 (foundation, pole, collar rings, arm, head, diffuser)
  addCyl(M.concrete, 166.000, 0.200, 177.000, 0.800, 0.400, false, {});
  addCyl(M.steel, 166.000, 2.600, 177.000, 0.280, 4.800, false, {});
  addCyl(M.steel, 166.000, 1.600, 177.000, 0.400, 0.180, false, {});
  addCyl(M.steel, 166.000, 3.600, 177.000, 0.400, 0.180, false, {});
  addBox(M.steel, 166.700, 4.900, 177.000, 1.500, 0.140, 0.140, -0.080, false, {});
  addBox(M.signalHousing, 167.300, 4.750, 177.000, 0.600, 0.250, 0.400, -0.080, false, {});
  addSphere(M.lampGlow, 167.300, 4.600, 177.000, 0.450, 0.180, 0.300);
  stats.lamps++;
  // P3 lamp 1 (foundation, pole, collar rings, arm, head, diffuser)
  addCyl(M.concrete, 186.000, 0.200, 191.000, 0.800, 0.400, false, {});
  addCyl(M.steel, 186.000, 2.600, 191.000, 0.280, 4.800, false, {});
  addCyl(M.steel, 186.000, 1.600, 191.000, 0.400, 0.180, false, {});
  addCyl(M.steel, 186.000, 3.600, 191.000, 0.400, 0.180, false, {});
  addBox(M.steel, 186.700, 4.900, 191.000, 1.500, 0.140, 0.140, -0.080, false, {});
  addBox(M.signalHousing, 187.300, 4.750, 191.000, 0.600, 0.250, 0.400, -0.080, false, {});
  addSphere(M.lampGlow, 187.300, 4.600, 191.000, 0.450, 0.180, 0.300);
  stats.lamps++;
  // P3 bike rack hoop 0
  addBox(M.steel, 172.000, 0.500, 175.400, 0.100, 1.000, 0.100, -0.080, false, {});
  addBox(M.steel, 172.800, 0.500, 175.400, 0.100, 1.000, 0.100, -0.080, false, {});
  addBox(M.steel, 172.400, 0.950, 175.400, 0.900, 0.100, 0.100, -0.080, false, {});
  // P3 bike rack hoop 1
  addBox(M.steel, 173.200, 0.500, 175.400, 0.100, 1.000, 0.100, -0.080, false, {});
  addBox(M.steel, 174.000, 0.500, 175.400, 0.100, 1.000, 0.100, -0.080, false, {});
  addBox(M.steel, 173.600, 0.950, 175.400, 0.900, 0.100, 0.100, -0.080, false, {});
  // P3 bike rack hoop 2
  addBox(M.steel, 174.400, 0.500, 175.400, 0.100, 1.000, 0.100, -0.080, false, {});
  addBox(M.steel, 175.200, 0.500, 175.400, 0.100, 1.000, 0.100, -0.080, false, {});
  addBox(M.steel, 174.800, 0.950, 175.400, 0.900, 0.100, 0.100, -0.080, false, {});
  // P3 trash drum + rim + dome lid
  addCyl(M.steel, 164.500, 0.550, 186.000, 0.700, 1.100, false, {});
  addCyl(M.marbleDark, 164.500, 1.120, 186.000, 0.780, 0.100, false, {});
  addSphere(M.steel, 164.500, 1.300, 186.000, 0.700, 0.350, 0.700);
  // P3 trash drum + rim + dome lid
  addCyl(M.steel, 187.500, 0.550, 182.000, 0.700, 1.100, false, {});
  addCyl(M.marbleDark, 187.500, 1.120, 182.000, 0.780, 0.100, false, {});
  addSphere(M.steel, 187.500, 1.300, 182.000, 0.700, 0.350, 0.700);
  // ===== pocket plaza P4 at (248, 178) =====
  addSurfaceBox(248.000, -0.200, 178.000, 26.000, 0.400, 20.000, 0.050, { kind: 'courtyard' });
  // P4 paving bands + medallion + expansion joints
  addBox(M.capitolPlaza, 248.000, -0.050, 178.000, 26.000, 0.300, 20.000, 0.050, false, {});
  // P4 paving band 0
  addBox(M.marbleDark, 238.012, 0.120, 178.500, 0.500, 0.100, 20.000, 0.050, false, {});
  // P4 paving band 1
  addBox(M.marbleDark, 242.007, 0.120, 178.300, 0.500, 0.100, 20.000, 0.050, false, {});
  // P4 paving band 2
  addBox(M.marbleDark, 246.002, 0.120, 178.100, 0.500, 0.100, 20.000, 0.050, false, {});
  // P4 paving band 3
  addBox(M.marbleDark, 249.998, 0.120, 177.900, 0.500, 0.100, 20.000, 0.050, false, {});
  // P4 paving band 4
  addBox(M.marbleDark, 253.993, 0.120, 177.700, 0.500, 0.100, 20.000, 0.050, false, {});
  // P4 paving band 5
  addBox(M.marbleDark, 257.988, 0.120, 177.500, 0.500, 0.100, 20.000, 0.050, false, {});
  addCyl(M.marble, 248.000, 0.100, 178.000, 5.000, 0.200, false, {});
  addCyl(M.neonGold, 248.000, 0.240, 178.000, 5.300, 0.080, false, {});
  addCyl(M.cobble, 248.000, 0.320, 178.000, 1.600, 0.100, false, {});
  stats.walls++; // P4 medallion
  // P4 seat wall 0 (stem, cap, end pilasters, skate stops)
  addBox(M.brickNeo, 239.000, 0.450, 186.000, 5.000, 0.900, 0.600, 0.050, true, {});
  addBox(M.marble, 239.000, 0.960, 186.000, 5.300, 0.140, 0.850, 0.050, false, {});
  addBox(M.concrete, 236.800, 0.700, 186.000, 0.500, 1.400, 0.700, 0.050, false, {});
  addBox(M.concrete, 241.200, 0.700, 186.000, 0.500, 1.400, 0.700, 0.050, false, {});
  addBox(M.steel, 237.800, 1.060, 186.000, 0.180, 0.100, 0.900, 0.050, false, {});
  addBox(M.steel, 240.200, 1.060, 186.000, 0.180, 0.100, 0.900, 0.050, false, {});
  stats.walls++;
  // P4 seat wall 1 (stem, cap, end pilasters, skate stops)
  addBox(M.brickNeo, 245.000, 0.450, 186.000, 5.000, 0.900, 0.600, 0.050, true, {});
  addBox(M.marble, 245.000, 0.960, 186.000, 5.300, 0.140, 0.850, 0.050, false, {});
  addBox(M.concrete, 242.800, 0.700, 186.000, 0.500, 1.400, 0.700, 0.050, false, {});
  addBox(M.concrete, 247.200, 0.700, 186.000, 0.500, 1.400, 0.700, 0.050, false, {});
  addBox(M.steel, 243.800, 1.060, 186.000, 0.180, 0.100, 0.900, 0.050, false, {});
  addBox(M.steel, 246.200, 1.060, 186.000, 0.180, 0.100, 0.900, 0.050, false, {});
  stats.walls++;
  // P4 seat wall 2 (stem, cap, end pilasters, skate stops)
  addBox(M.brickNeo, 251.000, 0.450, 186.000, 5.000, 0.900, 0.600, 0.050, true, {});
  addBox(M.marble, 251.000, 0.960, 186.000, 5.300, 0.140, 0.850, 0.050, false, {});
  addBox(M.concrete, 248.800, 0.700, 186.000, 0.500, 1.400, 0.700, 0.050, false, {});
  addBox(M.concrete, 253.200, 0.700, 186.000, 0.500, 1.400, 0.700, 0.050, false, {});
  addBox(M.steel, 249.800, 1.060, 186.000, 0.180, 0.100, 0.900, 0.050, false, {});
  addBox(M.steel, 252.200, 1.060, 186.000, 0.180, 0.100, 0.900, 0.050, false, {});
  stats.walls++;
  // P4 seat wall 3 (stem, cap, end pilasters, skate stops)
  addBox(M.brickNeo, 257.000, 0.450, 186.000, 5.000, 0.900, 0.600, 0.050, true, {});
  addBox(M.marble, 257.000, 0.960, 186.000, 5.300, 0.140, 0.850, 0.050, false, {});
  addBox(M.concrete, 254.800, 0.700, 186.000, 0.500, 1.400, 0.700, 0.050, false, {});
  addBox(M.concrete, 259.200, 0.700, 186.000, 0.500, 1.400, 0.700, 0.050, false, {});
  addBox(M.steel, 255.800, 1.060, 186.000, 0.180, 0.100, 0.900, 0.050, false, {});
  addBox(M.steel, 258.200, 1.060, 186.000, 0.180, 0.100, 0.900, 0.050, false, {});
  stats.walls++;
  // P4 corner planter 0 (body, rim, soil, shrub, flowers, drip ring)
  addBox(M.brickNeo, 237.000, 0.500, 170.000, 2.600, 1.000, 2.600, 0.050, true, {});
  addBox(M.marble, 237.000, 1.060, 170.000, 2.900, 0.140, 2.900, 0.050, false, {});
  addBox(M.concrete, 237.000, 0.950, 170.000, 2.300, 0.120, 2.300, 0.050, false, {});
  addSphere(M.foliage, 237.000, 1.700, 170.000, 1.900, 1.200, 1.900);
  addSphere(M.blossom, 237.000, 2.400, 170.000, 1.200, 0.700, 1.200);
  addCyl(M.steel, 237.000, 1.000, 170.000, 2.000, 0.100, false, {});
  stats.planters++;
  // P4 corner planter 1 (body, rim, soil, shrub, flowers, drip ring)
  addBox(M.brickNeo, 259.000, 0.500, 170.000, 2.600, 1.000, 2.600, 0.050, true, {});
  addBox(M.marble, 259.000, 1.060, 170.000, 2.900, 0.140, 2.900, 0.050, false, {});
  addBox(M.concrete, 259.000, 0.950, 170.000, 2.300, 0.120, 2.300, 0.050, false, {});
  addSphere(M.foliage, 259.000, 1.700, 170.000, 1.900, 1.200, 1.900);
  addSphere(M.blossom, 259.000, 2.400, 170.000, 1.200, 0.700, 1.200);
  addCyl(M.steel, 259.000, 1.000, 170.000, 2.000, 0.100, false, {});
  stats.planters++;
  // P4 corner planter 2 (body, rim, soil, shrub, flowers, drip ring)
  addBox(M.brickNeo, 237.000, 0.500, 186.000, 2.600, 1.000, 2.600, 0.050, true, {});
  addBox(M.marble, 237.000, 1.060, 186.000, 2.900, 0.140, 2.900, 0.050, false, {});
  addBox(M.concrete, 237.000, 0.950, 186.000, 2.300, 0.120, 2.300, 0.050, false, {});
  addSphere(M.foliage, 237.000, 1.700, 186.000, 1.900, 1.200, 1.900);
  addSphere(M.blossom, 237.000, 2.400, 186.000, 1.200, 0.700, 1.200);
  addCyl(M.steel, 237.000, 1.000, 186.000, 2.000, 0.100, false, {});
  stats.planters++;
  // P4 corner planter 3 (body, rim, soil, shrub, flowers, drip ring)
  addBox(M.brickNeo, 259.000, 0.500, 186.000, 2.600, 1.000, 2.600, 0.050, true, {});
  addBox(M.marble, 259.000, 1.060, 186.000, 2.900, 0.140, 2.900, 0.050, false, {});
  addBox(M.concrete, 259.000, 0.950, 186.000, 2.300, 0.120, 2.300, 0.050, false, {});
  addSphere(M.foliage, 259.000, 1.700, 186.000, 1.900, 1.200, 1.900);
  addSphere(M.blossom, 259.000, 2.400, 186.000, 1.200, 0.700, 1.200);
  addCyl(M.steel, 259.000, 1.000, 186.000, 2.000, 0.100, false, {});
  stats.planters++;
  // P4 kiosk (corner posts, bracket caps, layered roof, counter, shutters, menu boards, blade sign)
  addBox(M.steel, 253.400, 1.300, 171.800, 0.280, 2.600, 0.280, 0.050, false, {});
  addBox(M.steel, 253.400, 2.700, 171.800, 0.440, 0.160, 0.440, 0.050, false, {});
  addBox(M.steel, 256.600, 1.300, 171.800, 0.280, 2.600, 0.280, 0.050, false, {});
  addBox(M.steel, 256.600, 2.700, 171.800, 0.440, 0.160, 0.440, 0.050, false, {});
  addBox(M.steel, 253.400, 1.300, 174.200, 0.280, 2.600, 0.280, 0.050, false, {});
  addBox(M.steel, 253.400, 2.700, 174.200, 0.440, 0.160, 0.440, 0.050, false, {});
  addBox(M.steel, 256.600, 1.300, 174.200, 0.280, 2.600, 0.280, 0.050, false, {});
  addBox(M.steel, 256.600, 2.700, 174.200, 0.440, 0.160, 0.440, 0.050, false, {});
  addBox(M.trunk, 255.000, 2.850, 173.000, 4.400, 0.180, 3.400, 0.050, false, {});
  addBox(M.marbleDark, 255.000, 3.050, 173.000, 4.800, 0.140, 3.800, 0.050, false, {});
  addBox(M.neonCyan, 255.000, 3.200, 173.000, 4.800, 0.080, 3.800, 0.050, false, {});
  addBox(M.concrete, 255.000, 1.000, 174.000, 3.600, 1.000, 0.500, 0.050, true, {});
  addBox(M.marble, 255.000, 1.560, 174.000, 3.800, 0.120, 0.700, 0.050, false, {});
  addBox(M.steel, 254.000, 1.900, 171.800, 1.200, 1.000, 0.080, 0.050, false, {});
  addBox(M.steel, 256.000, 1.900, 171.800, 1.200, 1.000, 0.080, 0.050, false, {});
  addBox(M.glassDark, 254.000, 1.900, 171.860, 1.000, 0.800, 0.060, 0.050, false, {});
  addBox(M.glassDark, 256.000, 1.900, 171.860, 1.000, 0.800, 0.060, 0.050, false, {});
  addCyl(M.steel, 257.400, 2.200, 173.000, 0.160, 4.400, false, {});
  addBox(M.signalHousing, 257.400, 4.300, 173.000, 0.900, 1.200, 0.300, 0.050, false, {});
  addBox(M.neonGold, 257.400, 4.300, 173.170, 0.700, 1.000, 0.040, 0.050, false, {});
  addBox(M.marbleDark, 257.400, 3.600, 173.000, 1.000, 0.160, 0.400, 0.050, false, {});
  addBox(M.marbleDark, 257.400, 4.950, 173.000, 1.000, 0.160, 0.400, 0.050, false, {});
  stats.kiosks++;
  addAABBCollider(255.000, 1.300, 173.000, 4.400, 2.600, 3.400, { kind: 'kiosk' });
  stats.colliders++; // P4 kiosk collider
  // P4 directory sign (twin posts, framed cabinet, glazing bars, header, map panel, kick plate)
  addBox(M.steel, 240.200, 1.100, 173.000, 0.180, 2.200, 0.180, 0.050, false, {});
  addBox(M.steel, 241.800, 1.100, 173.000, 0.180, 2.200, 0.180, 0.050, false, {});
  addBox(M.marbleDark, 241.000, 1.700, 173.000, 2.000, 1.300, 0.240, 0.050, false, {});
  addBox(M.glassDark, 241.000, 1.700, 173.130, 1.800, 1.100, 0.040, 0.050, false, {});
  addBox(M.steel, 241.000, 1.700, 173.140, 0.080, 1.100, 0.060, 0.050, false, {});
  addBox(M.steel, 241.000, 1.700, 173.140, 1.800, 0.080, 0.060, 0.050, false, {});
  addBox(M.neonCyan, 241.000, 2.500, 173.000, 2.000, 0.300, 0.260, 0.050, false, {});
  addBox(M.concrete, 241.000, 0.150, 173.000, 2.200, 0.300, 0.600, 0.050, false, {});
  stats.signs++;
  // P4 bollard 0 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 261.500, 0.150, 178.000, 0.500, 0.300, false, {});
  addCyl(M.steel, 261.500, 0.600, 178.000, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 261.500, 0.850, 178.000, 0.340, 0.140, false, {});
  addSphere(M.steel, 261.500, 1.100, 178.000, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P4 bollard 1 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 257.546, 0.150, 185.425, 0.500, 0.300, false, {});
  addCyl(M.steel, 257.546, 0.600, 185.425, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 257.546, 0.850, 185.425, 0.340, 0.140, false, {});
  addSphere(M.steel, 257.546, 1.100, 185.425, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P4 bollard 2 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 248.000, 0.150, 188.500, 0.500, 0.300, false, {});
  addCyl(M.steel, 248.000, 0.600, 188.500, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 248.000, 0.850, 188.500, 0.340, 0.140, false, {});
  addSphere(M.steel, 248.000, 1.100, 188.500, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P4 bollard 3 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 238.454, 0.150, 185.425, 0.500, 0.300, false, {});
  addCyl(M.steel, 238.454, 0.600, 185.425, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 238.454, 0.850, 185.425, 0.340, 0.140, false, {});
  addSphere(M.steel, 238.454, 1.100, 185.425, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P4 bollard 4 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 234.500, 0.150, 178.000, 0.500, 0.300, false, {});
  addCyl(M.steel, 234.500, 0.600, 178.000, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 234.500, 0.850, 178.000, 0.340, 0.140, false, {});
  addSphere(M.steel, 234.500, 1.100, 178.000, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P4 bollard 5 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 238.454, 0.150, 170.575, 0.500, 0.300, false, {});
  addCyl(M.steel, 238.454, 0.600, 170.575, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 238.454, 0.850, 170.575, 0.340, 0.140, false, {});
  addSphere(M.steel, 238.454, 1.100, 170.575, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P4 bollard 6 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 248.000, 0.150, 167.500, 0.500, 0.300, false, {});
  addCyl(M.steel, 248.000, 0.600, 167.500, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 248.000, 0.850, 167.500, 0.340, 0.140, false, {});
  addSphere(M.steel, 248.000, 1.100, 167.500, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P4 bollard 7 (base, shaft, reflector band, cap)
  addCyl(M.concrete, 257.546, 0.150, 170.575, 0.500, 0.300, false, {});
  addCyl(M.steel, 257.546, 0.600, 170.575, 0.320, 0.900, false, {});
  addCyl(M.neonOrange, 257.546, 0.850, 170.575, 0.340, 0.140, false, {});
  addSphere(M.steel, 257.546, 1.100, 170.575, 0.340, 0.200, 0.340);
  stats.bollards++;
  // P4 lamp 0 (foundation, pole, collar rings, arm, head, diffuser)
  addCyl(M.concrete, 238.000, 0.200, 171.000, 0.800, 0.400, false, {});
  addCyl(M.steel, 238.000, 2.600, 171.000, 0.280, 4.800, false, {});
  addCyl(M.steel, 238.000, 1.600, 171.000, 0.400, 0.180, false, {});
  addCyl(M.steel, 238.000, 3.600, 171.000, 0.400, 0.180, false, {});
  addBox(M.steel, 238.700, 4.900, 171.000, 1.500, 0.140, 0.140, 0.050, false, {});
  addBox(M.signalHousing, 239.300, 4.750, 171.000, 0.600, 0.250, 0.400, 0.050, false, {});
  addSphere(M.lampGlow, 239.300, 4.600, 171.000, 0.450, 0.180, 0.300);
  stats.lamps++;
  // P4 lamp 1 (foundation, pole, collar rings, arm, head, diffuser)
  addCyl(M.concrete, 258.000, 0.200, 185.000, 0.800, 0.400, false, {});
  addCyl(M.steel, 258.000, 2.600, 185.000, 0.280, 4.800, false, {});
  addCyl(M.steel, 258.000, 1.600, 185.000, 0.400, 0.180, false, {});
  addCyl(M.steel, 258.000, 3.600, 185.000, 0.400, 0.180, false, {});
  addBox(M.steel, 258.700, 4.900, 185.000, 1.500, 0.140, 0.140, 0.050, false, {});
  addBox(M.signalHousing, 259.300, 4.750, 185.000, 0.600, 0.250, 0.400, 0.050, false, {});
  addSphere(M.lampGlow, 259.300, 4.600, 185.000, 0.450, 0.180, 0.300);
  stats.lamps++;
  // P4 bike rack hoop 0
  addBox(M.steel, 244.000, 0.500, 169.400, 0.100, 1.000, 0.100, 0.050, false, {});
  addBox(M.steel, 244.800, 0.500, 169.400, 0.100, 1.000, 0.100, 0.050, false, {});
  addBox(M.steel, 244.400, 0.950, 169.400, 0.900, 0.100, 0.100, 0.050, false, {});
  // P4 bike rack hoop 1
  addBox(M.steel, 245.200, 0.500, 169.400, 0.100, 1.000, 0.100, 0.050, false, {});
  addBox(M.steel, 246.000, 0.500, 169.400, 0.100, 1.000, 0.100, 0.050, false, {});
  addBox(M.steel, 245.600, 0.950, 169.400, 0.900, 0.100, 0.100, 0.050, false, {});
  // P4 bike rack hoop 2
  addBox(M.steel, 246.400, 0.500, 169.400, 0.100, 1.000, 0.100, 0.050, false, {});
  addBox(M.steel, 247.200, 0.500, 169.400, 0.100, 1.000, 0.100, 0.050, false, {});
  addBox(M.steel, 246.800, 0.950, 169.400, 0.900, 0.100, 0.100, 0.050, false, {});
  // P4 trash drum + rim + dome lid
  addCyl(M.steel, 236.500, 0.550, 180.000, 0.700, 1.100, false, {});
  addCyl(M.marbleDark, 236.500, 1.120, 180.000, 0.780, 0.100, false, {});
  addSphere(M.steel, 236.500, 1.300, 180.000, 0.700, 0.350, 0.700);
  // P4 trash drum + rim + dome lid
  addCyl(M.steel, 259.500, 0.550, 176.000, 0.700, 1.100, false, {});
  addCyl(M.marbleDark, 259.500, 1.120, 176.000, 0.780, 0.100, false, {});
  addSphere(M.steel, 259.500, 1.300, 176.000, 0.700, 0.350, 0.700);
  // ---- MODULE 4: statue row (plinth steps, die, cornice, bronze figures, plaques, urns, rails) ----
  // ===== statue founder at (176.000, 188.000) =====
  addBox(M.concrete, 176.000, 0.150, 188.000, 5.200, 0.300, 5.200, 0.000, false, {});
  addBox(M.marble, 176.000, 0.400, 188.000, 4.400, 0.250, 4.400, 0.000, false, {});
  addBox(M.marbleDark, 176.000, 0.600, 188.000, 3.600, 0.200, 3.600, 0.000, false, {});
  addBox(M.marble, 176.000, 1.600, 188.000, 2.000, 2.000, 2.000, 0.000, true, { kind: 'plinth' });
  addBox(M.marbleDark, 176.000, 0.720, 188.000, 2.300, 0.200, 2.300, 0.000, false, {});
  addBox(M.marbleDark, 176.000, 2.680, 188.000, 2.300, 0.180, 2.300, 0.000, false, {});
  addBox(M.marble, 176.000, 2.860, 188.000, 2.500, 0.160, 2.500, 0.000, false, {});
  addBox(M.brickNeo, 176.000, 1.600, 189.020, 1.400, 1.200, 0.060, 0.000, false, {});
  addBox(M.brickNeo, 176.000, 1.600, 186.980, 1.400, 1.200, 0.060, 0.000, false, {});
  // founder bronze figure (boots, legs, coat skirt, torso, arms, head, headgear, staff)
  addBox(M.marbleDark, 175.700, 3.100, 188.000, 0.350, 0.300, 0.500, 0.000, false, {});
  addBox(M.marbleDark, 176.300, 3.100, 188.000, 0.350, 0.300, 0.500, 0.000, false, {});
  addBox(M.marbleDark, 175.700, 3.700, 188.000, 0.300, 1.000, 0.350, 0.000, false, {});
  addBox(M.marbleDark, 176.300, 3.700, 188.000, 0.300, 1.000, 0.350, 0.000, false, {});
  addCyl(M.marbleDark, 176.000, 4.100, 188.000, 1.200, 0.500, false, {});
  addBox(M.marbleDark, 176.000, 4.900, 188.000, 0.850, 1.200, 0.600, 0.000, false, {});
  addBox(M.marbleDark, 175.350, 4.800, 188.000, 0.280, 1.000, 0.300, 0.150, false, {});
  addBox(M.marbleDark, 176.650, 4.800, 188.000, 0.280, 1.000, 0.300, -0.150, false, {});
  addSphere(M.marbleDark, 176.000, 5.850, 188.000, 0.550, 0.650, 0.550);
  // founder tricorn cap (brim + crown)
  addCyl(M.marbleDark, 176.000, 6.200, 188.000, 0.900, 0.120, false, {});
  addCyl(M.marbleDark, 176.000, 6.400, 188.000, 0.500, 0.350, false, {});
  // founder plaque (backing, bronze plate, frame bars, kick light)
  addBox(M.marbleDark, 176.000, 1.500, 189.050, 1.100, 0.800, 0.100, 0.000, false, {});
  addBox(M.neonGold, 176.000, 1.500, 189.110, 0.900, 0.600, 0.040, 0.000, false, {});
  addBox(M.steel, 176.000, 1.940, 189.110, 1.100, 0.080, 0.060, 0.000, false, {});
  addBox(M.steel, 176.000, 1.060, 189.110, 1.100, 0.080, 0.060, 0.000, false, {});
  addSphere(M.lampGlow, 176.000, 0.900, 189.300, 0.250, 0.200, 0.250);
  stats.statues++;
  addAABBCollider(176.000, 1.600, 188.000, 2.200, 3.200, 2.200, { kind: 'statue' });
  stats.colliders++; // founder collider
  // founder urn 0 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 172.900, 0.200, 184.900, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 172.900, 0.950, 184.900, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 172.900, 1.550, 184.900, 1.050, 0.160, false, {});
  addSphere(M.marble, 172.900, 1.750, 184.900, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 172.900, 2.000, 184.900, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 172.900, 2.400, 184.900, 0.800, 0.700, 0.800);
  stats.urns++;
  // founder urn 1 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 179.100, 0.200, 184.900, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 179.100, 0.950, 184.900, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 179.100, 1.550, 184.900, 1.050, 0.160, false, {});
  addSphere(M.marble, 179.100, 1.750, 184.900, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 179.100, 2.000, 184.900, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 179.100, 2.400, 184.900, 0.800, 0.700, 0.800);
  stats.urns++;
  // founder urn 2 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 172.900, 0.200, 191.100, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 172.900, 0.950, 191.100, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 172.900, 1.550, 191.100, 1.050, 0.160, false, {});
  addSphere(M.marble, 172.900, 1.750, 191.100, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 172.900, 2.000, 191.100, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 172.900, 2.400, 191.100, 0.800, 0.700, 0.800);
  stats.urns++;
  // founder urn 3 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 179.100, 0.200, 191.100, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 179.100, 0.950, 191.100, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 179.100, 1.550, 191.100, 1.050, 0.160, false, {});
  addSphere(M.marble, 179.100, 1.750, 191.100, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 179.100, 2.000, 191.100, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 179.100, 2.400, 191.100, 0.800, 0.700, 0.800);
  stats.urns++;
  // founder rail post 0 (post, ball cap, chain swag)
  addCyl(M.steel, 180.250, 0.500, 189.760, 0.160, 1.000, false, {});
  addSphere(M.steel, 180.250, 1.050, 189.760, 0.220, 0.220, 0.220);
  addCyl(M.steel, 179.253, 0.720, 191.253, 0.070, 2.900, false, {});
  stats.rails++;
  // founder rail post 1 (post, ball cap, chain swag)
  addCyl(M.steel, 177.760, 0.500, 192.250, 0.160, 1.000, false, {});
  addSphere(M.steel, 177.760, 1.050, 192.250, 0.220, 0.220, 0.220);
  addCyl(M.steel, 176.000, 0.720, 192.600, 0.070, 2.900, false, {});
  stats.rails++;
  // founder rail post 2 (post, ball cap, chain swag)
  addCyl(M.steel, 174.240, 0.500, 192.250, 0.160, 1.000, false, {});
  addSphere(M.steel, 174.240, 1.050, 192.250, 0.220, 0.220, 0.220);
  addCyl(M.steel, 172.747, 0.720, 191.253, 0.070, 2.900, false, {});
  stats.rails++;
  // founder rail post 3 (post, ball cap, chain swag)
  addCyl(M.steel, 171.750, 0.500, 189.760, 0.160, 1.000, false, {});
  addSphere(M.steel, 171.750, 1.050, 189.760, 0.220, 0.220, 0.220);
  addCyl(M.steel, 171.400, 0.720, 188.000, 0.070, 2.900, false, {});
  stats.rails++;
  // founder rail post 4 (post, ball cap, chain swag)
  addCyl(M.steel, 171.750, 0.500, 186.240, 0.160, 1.000, false, {});
  addSphere(M.steel, 171.750, 1.050, 186.240, 0.220, 0.220, 0.220);
  addCyl(M.steel, 172.747, 0.720, 184.747, 0.070, 2.900, false, {});
  stats.rails++;
  // founder rail post 5 (post, ball cap, chain swag)
  addCyl(M.steel, 174.240, 0.500, 183.750, 0.160, 1.000, false, {});
  addSphere(M.steel, 174.240, 1.050, 183.750, 0.220, 0.220, 0.220);
  addCyl(M.steel, 176.000, 0.720, 183.400, 0.070, 2.900, false, {});
  stats.rails++;
  // founder rail post 6 (post, ball cap, chain swag)
  addCyl(M.steel, 177.760, 0.500, 183.750, 0.160, 1.000, false, {});
  addSphere(M.steel, 177.760, 1.050, 183.750, 0.220, 0.220, 0.220);
  addCyl(M.steel, 179.253, 0.720, 184.747, 0.070, 2.900, false, {});
  stats.rails++;
  // founder rail post 7 (post, ball cap, chain swag)
  addCyl(M.steel, 180.250, 0.500, 186.240, 0.160, 1.000, false, {});
  addSphere(M.steel, 180.250, 1.050, 186.240, 0.220, 0.220, 0.220);
  addCyl(M.steel, 180.600, 0.720, 188.000, 0.070, 2.900, false, {});
  stats.rails++;
  // ===== statue pilot at (189.600, 188.000) =====
  addBox(M.concrete, 189.600, 0.150, 188.000, 5.200, 0.300, 5.200, 0.000, false, {});
  addBox(M.marble, 189.600, 0.400, 188.000, 4.400, 0.250, 4.400, 0.000, false, {});
  addBox(M.marbleDark, 189.600, 0.600, 188.000, 3.600, 0.200, 3.600, 0.000, false, {});
  addBox(M.marble, 189.600, 1.600, 188.000, 2.000, 2.000, 2.000, 0.000, true, { kind: 'plinth' });
  addBox(M.marbleDark, 189.600, 0.720, 188.000, 2.300, 0.200, 2.300, 0.000, false, {});
  addBox(M.marbleDark, 189.600, 2.680, 188.000, 2.300, 0.180, 2.300, 0.000, false, {});
  addBox(M.marble, 189.600, 2.860, 188.000, 2.500, 0.160, 2.500, 0.000, false, {});
  addBox(M.brickNeo, 189.600, 1.600, 189.020, 1.400, 1.200, 0.060, 0.000, false, {});
  addBox(M.brickNeo, 189.600, 1.600, 186.980, 1.400, 1.200, 0.060, 0.000, false, {});
  // pilot bronze figure (boots, legs, coat skirt, torso, arms, head, headgear, staff)
  addBox(M.marbleDark, 189.300, 3.100, 188.000, 0.350, 0.300, 0.500, 0.000, false, {});
  addBox(M.marbleDark, 189.900, 3.100, 188.000, 0.350, 0.300, 0.500, 0.000, false, {});
  addBox(M.marbleDark, 189.300, 3.700, 188.000, 0.300, 1.000, 0.350, 0.000, false, {});
  addBox(M.marbleDark, 189.900, 3.700, 188.000, 0.300, 1.000, 0.350, 0.000, false, {});
  addCyl(M.marbleDark, 189.600, 4.100, 188.000, 1.200, 0.500, false, {});
  addBox(M.marbleDark, 189.600, 4.900, 188.000, 0.850, 1.200, 0.600, 0.000, false, {});
  addBox(M.marbleDark, 188.950, 4.800, 188.000, 0.280, 1.000, 0.300, 0.150, false, {});
  addBox(M.marbleDark, 190.250, 4.800, 188.000, 0.280, 1.000, 0.300, -0.150, false, {});
  addSphere(M.marbleDark, 189.600, 5.850, 188.000, 0.550, 0.650, 0.550);
  // pilot flight helmet (dome + visor slit)
  addSphere(M.marbleDark, 189.600, 6.150, 188.000, 0.600, 0.500, 0.600);
  addBox(M.glassDark, 189.600, 6.100, 188.300, 0.400, 0.150, 0.100, 0.000, false, {});
  // pilot plaque (backing, bronze plate, frame bars, kick light)
  addBox(M.marbleDark, 189.600, 1.500, 189.050, 1.100, 0.800, 0.100, 0.000, false, {});
  addBox(M.neonGold, 189.600, 1.500, 189.110, 0.900, 0.600, 0.040, 0.000, false, {});
  addBox(M.steel, 189.600, 1.940, 189.110, 1.100, 0.080, 0.060, 0.000, false, {});
  addBox(M.steel, 189.600, 1.060, 189.110, 1.100, 0.080, 0.060, 0.000, false, {});
  addSphere(M.lampGlow, 189.600, 0.900, 189.300, 0.250, 0.200, 0.250);
  stats.statues++;
  addAABBCollider(189.600, 1.600, 188.000, 2.200, 3.200, 2.200, { kind: 'statue' });
  stats.colliders++; // pilot collider
  // pilot urn 0 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 186.500, 0.200, 184.900, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 186.500, 0.950, 184.900, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 186.500, 1.550, 184.900, 1.050, 0.160, false, {});
  addSphere(M.marble, 186.500, 1.750, 184.900, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 186.500, 2.000, 184.900, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 186.500, 2.400, 184.900, 0.800, 0.700, 0.800);
  stats.urns++;
  // pilot urn 1 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 192.700, 0.200, 184.900, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 192.700, 0.950, 184.900, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 192.700, 1.550, 184.900, 1.050, 0.160, false, {});
  addSphere(M.marble, 192.700, 1.750, 184.900, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 192.700, 2.000, 184.900, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 192.700, 2.400, 184.900, 0.800, 0.700, 0.800);
  stats.urns++;
  // pilot urn 2 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 186.500, 0.200, 191.100, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 186.500, 0.950, 191.100, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 186.500, 1.550, 191.100, 1.050, 0.160, false, {});
  addSphere(M.marble, 186.500, 1.750, 191.100, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 186.500, 2.000, 191.100, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 186.500, 2.400, 191.100, 0.800, 0.700, 0.800);
  stats.urns++;
  // pilot urn 3 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 192.700, 0.200, 191.100, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 192.700, 0.950, 191.100, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 192.700, 1.550, 191.100, 1.050, 0.160, false, {});
  addSphere(M.marble, 192.700, 1.750, 191.100, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 192.700, 2.000, 191.100, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 192.700, 2.400, 191.100, 0.800, 0.700, 0.800);
  stats.urns++;
  // pilot rail post 0 (post, ball cap, chain swag)
  addCyl(M.steel, 193.850, 0.500, 189.760, 0.160, 1.000, false, {});
  addSphere(M.steel, 193.850, 1.050, 189.760, 0.220, 0.220, 0.220);
  addCyl(M.steel, 192.853, 0.720, 191.253, 0.070, 2.900, false, {});
  stats.rails++;
  // pilot rail post 1 (post, ball cap, chain swag)
  addCyl(M.steel, 191.360, 0.500, 192.250, 0.160, 1.000, false, {});
  addSphere(M.steel, 191.360, 1.050, 192.250, 0.220, 0.220, 0.220);
  addCyl(M.steel, 189.600, 0.720, 192.600, 0.070, 2.900, false, {});
  stats.rails++;
  // pilot rail post 2 (post, ball cap, chain swag)
  addCyl(M.steel, 187.840, 0.500, 192.250, 0.160, 1.000, false, {});
  addSphere(M.steel, 187.840, 1.050, 192.250, 0.220, 0.220, 0.220);
  addCyl(M.steel, 186.347, 0.720, 191.253, 0.070, 2.900, false, {});
  stats.rails++;
  // pilot rail post 3 (post, ball cap, chain swag)
  addCyl(M.steel, 185.350, 0.500, 189.760, 0.160, 1.000, false, {});
  addSphere(M.steel, 185.350, 1.050, 189.760, 0.220, 0.220, 0.220);
  addCyl(M.steel, 185.000, 0.720, 188.000, 0.070, 2.900, false, {});
  stats.rails++;
  // pilot rail post 4 (post, ball cap, chain swag)
  addCyl(M.steel, 185.350, 0.500, 186.240, 0.160, 1.000, false, {});
  addSphere(M.steel, 185.350, 1.050, 186.240, 0.220, 0.220, 0.220);
  addCyl(M.steel, 186.347, 0.720, 184.747, 0.070, 2.900, false, {});
  stats.rails++;
  // pilot rail post 5 (post, ball cap, chain swag)
  addCyl(M.steel, 187.840, 0.500, 183.750, 0.160, 1.000, false, {});
  addSphere(M.steel, 187.840, 1.050, 183.750, 0.220, 0.220, 0.220);
  addCyl(M.steel, 189.600, 0.720, 183.400, 0.070, 2.900, false, {});
  stats.rails++;
  // pilot rail post 6 (post, ball cap, chain swag)
  addCyl(M.steel, 191.360, 0.500, 183.750, 0.160, 1.000, false, {});
  addSphere(M.steel, 191.360, 1.050, 183.750, 0.220, 0.220, 0.220);
  addCyl(M.steel, 192.853, 0.720, 184.747, 0.070, 2.900, false, {});
  stats.rails++;
  // pilot rail post 7 (post, ball cap, chain swag)
  addCyl(M.steel, 193.850, 0.500, 186.240, 0.160, 1.000, false, {});
  addSphere(M.steel, 193.850, 1.050, 186.240, 0.220, 0.220, 0.220);
  addCyl(M.steel, 194.200, 0.720, 188.000, 0.070, 2.900, false, {});
  stats.rails++;
  // ===== statue medic at (203.200, 188.000) =====
  addBox(M.concrete, 203.200, 0.150, 188.000, 5.200, 0.300, 5.200, 0.000, false, {});
  addBox(M.marble, 203.200, 0.400, 188.000, 4.400, 0.250, 4.400, 0.000, false, {});
  addBox(M.marbleDark, 203.200, 0.600, 188.000, 3.600, 0.200, 3.600, 0.000, false, {});
  addBox(M.marble, 203.200, 1.600, 188.000, 2.000, 2.000, 2.000, 0.000, true, { kind: 'plinth' });
  addBox(M.marbleDark, 203.200, 0.720, 188.000, 2.300, 0.200, 2.300, 0.000, false, {});
  addBox(M.marbleDark, 203.200, 2.680, 188.000, 2.300, 0.180, 2.300, 0.000, false, {});
  addBox(M.marble, 203.200, 2.860, 188.000, 2.500, 0.160, 2.500, 0.000, false, {});
  addBox(M.brickNeo, 203.200, 1.600, 189.020, 1.400, 1.200, 0.060, 0.000, false, {});
  addBox(M.brickNeo, 203.200, 1.600, 186.980, 1.400, 1.200, 0.060, 0.000, false, {});
  // medic bronze figure (boots, legs, coat skirt, torso, arms, head, headgear, staff)
  addBox(M.marbleDark, 202.900, 3.100, 188.000, 0.350, 0.300, 0.500, 0.000, false, {});
  addBox(M.marbleDark, 203.500, 3.100, 188.000, 0.350, 0.300, 0.500, 0.000, false, {});
  addBox(M.marbleDark, 202.900, 3.700, 188.000, 0.300, 1.000, 0.350, 0.000, false, {});
  addBox(M.marbleDark, 203.500, 3.700, 188.000, 0.300, 1.000, 0.350, 0.000, false, {});
  addCyl(M.marbleDark, 203.200, 4.100, 188.000, 1.200, 0.500, false, {});
  addBox(M.marbleDark, 203.200, 4.900, 188.000, 0.850, 1.200, 0.600, 0.000, false, {});
  addBox(M.marbleDark, 202.550, 4.800, 188.000, 0.280, 1.000, 0.300, 0.150, false, {});
  addBox(M.marbleDark, 203.850, 4.800, 188.000, 0.280, 1.000, 0.300, -0.150, false, {});
  addSphere(M.marbleDark, 203.200, 5.850, 188.000, 0.550, 0.650, 0.550);
  // medic hood + lantern staff
  addSphere(M.marbleDark, 203.200, 6.200, 187.900, 0.620, 0.550, 0.620);
  addCyl(M.steel, 204.100, 4.600, 188.000, 0.120, 3.400, false, {});
  addSphere(M.lampGlow, 204.100, 6.400, 188.000, 0.300, 0.350, 0.300);
  // medic plaque (backing, bronze plate, frame bars, kick light)
  addBox(M.marbleDark, 203.200, 1.500, 189.050, 1.100, 0.800, 0.100, 0.000, false, {});
  addBox(M.neonGold, 203.200, 1.500, 189.110, 0.900, 0.600, 0.040, 0.000, false, {});
  addBox(M.steel, 203.200, 1.940, 189.110, 1.100, 0.080, 0.060, 0.000, false, {});
  addBox(M.steel, 203.200, 1.060, 189.110, 1.100, 0.080, 0.060, 0.000, false, {});
  addSphere(M.lampGlow, 203.200, 0.900, 189.300, 0.250, 0.200, 0.250);
  stats.statues++;
  addAABBCollider(203.200, 1.600, 188.000, 2.200, 3.200, 2.200, { kind: 'statue' });
  stats.colliders++; // medic collider
  // medic urn 0 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 200.100, 0.200, 184.900, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 200.100, 0.950, 184.900, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 200.100, 1.550, 184.900, 1.050, 0.160, false, {});
  addSphere(M.marble, 200.100, 1.750, 184.900, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 200.100, 2.000, 184.900, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 200.100, 2.400, 184.900, 0.800, 0.700, 0.800);
  stats.urns++;
  // medic urn 1 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 206.300, 0.200, 184.900, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 206.300, 0.950, 184.900, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 206.300, 1.550, 184.900, 1.050, 0.160, false, {});
  addSphere(M.marble, 206.300, 1.750, 184.900, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 206.300, 2.000, 184.900, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 206.300, 2.400, 184.900, 0.800, 0.700, 0.800);
  stats.urns++;
  // medic urn 2 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 200.100, 0.200, 191.100, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 200.100, 0.950, 191.100, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 200.100, 1.550, 191.100, 1.050, 0.160, false, {});
  addSphere(M.marble, 200.100, 1.750, 191.100, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 200.100, 2.000, 191.100, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 200.100, 2.400, 191.100, 0.800, 0.700, 0.800);
  stats.urns++;
  // medic urn 3 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 206.300, 0.200, 191.100, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 206.300, 0.950, 191.100, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 206.300, 1.550, 191.100, 1.050, 0.160, false, {});
  addSphere(M.marble, 206.300, 1.750, 191.100, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 206.300, 2.000, 191.100, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 206.300, 2.400, 191.100, 0.800, 0.700, 0.800);
  stats.urns++;
  // medic rail post 0 (post, ball cap, chain swag)
  addCyl(M.steel, 207.450, 0.500, 189.760, 0.160, 1.000, false, {});
  addSphere(M.steel, 207.450, 1.050, 189.760, 0.220, 0.220, 0.220);
  addCyl(M.steel, 206.453, 0.720, 191.253, 0.070, 2.900, false, {});
  stats.rails++;
  // medic rail post 1 (post, ball cap, chain swag)
  addCyl(M.steel, 204.960, 0.500, 192.250, 0.160, 1.000, false, {});
  addSphere(M.steel, 204.960, 1.050, 192.250, 0.220, 0.220, 0.220);
  addCyl(M.steel, 203.200, 0.720, 192.600, 0.070, 2.900, false, {});
  stats.rails++;
  // medic rail post 2 (post, ball cap, chain swag)
  addCyl(M.steel, 201.440, 0.500, 192.250, 0.160, 1.000, false, {});
  addSphere(M.steel, 201.440, 1.050, 192.250, 0.220, 0.220, 0.220);
  addCyl(M.steel, 199.947, 0.720, 191.253, 0.070, 2.900, false, {});
  stats.rails++;
  // medic rail post 3 (post, ball cap, chain swag)
  addCyl(M.steel, 198.950, 0.500, 189.760, 0.160, 1.000, false, {});
  addSphere(M.steel, 198.950, 1.050, 189.760, 0.220, 0.220, 0.220);
  addCyl(M.steel, 198.600, 0.720, 188.000, 0.070, 2.900, false, {});
  stats.rails++;
  // medic rail post 4 (post, ball cap, chain swag)
  addCyl(M.steel, 198.950, 0.500, 186.240, 0.160, 1.000, false, {});
  addSphere(M.steel, 198.950, 1.050, 186.240, 0.220, 0.220, 0.220);
  addCyl(M.steel, 199.947, 0.720, 184.747, 0.070, 2.900, false, {});
  stats.rails++;
  // medic rail post 5 (post, ball cap, chain swag)
  addCyl(M.steel, 201.440, 0.500, 183.750, 0.160, 1.000, false, {});
  addSphere(M.steel, 201.440, 1.050, 183.750, 0.220, 0.220, 0.220);
  addCyl(M.steel, 203.200, 0.720, 183.400, 0.070, 2.900, false, {});
  stats.rails++;
  // medic rail post 6 (post, ball cap, chain swag)
  addCyl(M.steel, 204.960, 0.500, 183.750, 0.160, 1.000, false, {});
  addSphere(M.steel, 204.960, 1.050, 183.750, 0.220, 0.220, 0.220);
  addCyl(M.steel, 206.453, 0.720, 184.747, 0.070, 2.900, false, {});
  stats.rails++;
  // medic rail post 7 (post, ball cap, chain swag)
  addCyl(M.steel, 207.450, 0.500, 186.240, 0.160, 1.000, false, {});
  addSphere(M.steel, 207.450, 1.050, 186.240, 0.220, 0.220, 0.220);
  addCyl(M.steel, 207.800, 0.720, 188.000, 0.070, 2.900, false, {});
  stats.rails++;
  // ===== statue engineer at (216.800, 188.000) =====
  addBox(M.concrete, 216.800, 0.150, 188.000, 5.200, 0.300, 5.200, 0.000, false, {});
  addBox(M.marble, 216.800, 0.400, 188.000, 4.400, 0.250, 4.400, 0.000, false, {});
  addBox(M.marbleDark, 216.800, 0.600, 188.000, 3.600, 0.200, 3.600, 0.000, false, {});
  addBox(M.marble, 216.800, 1.600, 188.000, 2.000, 2.000, 2.000, 0.000, true, { kind: 'plinth' });
  addBox(M.marbleDark, 216.800, 0.720, 188.000, 2.300, 0.200, 2.300, 0.000, false, {});
  addBox(M.marbleDark, 216.800, 2.680, 188.000, 2.300, 0.180, 2.300, 0.000, false, {});
  addBox(M.marble, 216.800, 2.860, 188.000, 2.500, 0.160, 2.500, 0.000, false, {});
  addBox(M.brickNeo, 216.800, 1.600, 189.020, 1.400, 1.200, 0.060, 0.000, false, {});
  addBox(M.brickNeo, 216.800, 1.600, 186.980, 1.400, 1.200, 0.060, 0.000, false, {});
  // engineer bronze figure (boots, legs, coat skirt, torso, arms, head, headgear, staff)
  addBox(M.marbleDark, 216.500, 3.100, 188.000, 0.350, 0.300, 0.500, 0.000, false, {});
  addBox(M.marbleDark, 217.100, 3.100, 188.000, 0.350, 0.300, 0.500, 0.000, false, {});
  addBox(M.marbleDark, 216.500, 3.700, 188.000, 0.300, 1.000, 0.350, 0.000, false, {});
  addBox(M.marbleDark, 217.100, 3.700, 188.000, 0.300, 1.000, 0.350, 0.000, false, {});
  addCyl(M.marbleDark, 216.800, 4.100, 188.000, 1.200, 0.500, false, {});
  addBox(M.marbleDark, 216.800, 4.900, 188.000, 0.850, 1.200, 0.600, 0.000, false, {});
  addBox(M.marbleDark, 216.150, 4.800, 188.000, 0.280, 1.000, 0.300, 0.150, false, {});
  addBox(M.marbleDark, 217.450, 4.800, 188.000, 0.280, 1.000, 0.300, -0.150, false, {});
  addSphere(M.marbleDark, 216.800, 5.850, 188.000, 0.550, 0.650, 0.550);
  // engineer tricorn cap (brim + crown)
  addCyl(M.marbleDark, 216.800, 6.200, 188.000, 0.900, 0.120, false, {});
  addCyl(M.marbleDark, 216.800, 6.400, 188.000, 0.500, 0.350, false, {});
  // engineer plaque (backing, bronze plate, frame bars, kick light)
  addBox(M.marbleDark, 216.800, 1.500, 189.050, 1.100, 0.800, 0.100, 0.000, false, {});
  addBox(M.neonGold, 216.800, 1.500, 189.110, 0.900, 0.600, 0.040, 0.000, false, {});
  addBox(M.steel, 216.800, 1.940, 189.110, 1.100, 0.080, 0.060, 0.000, false, {});
  addBox(M.steel, 216.800, 1.060, 189.110, 1.100, 0.080, 0.060, 0.000, false, {});
  addSphere(M.lampGlow, 216.800, 0.900, 189.300, 0.250, 0.200, 0.250);
  stats.statues++;
  addAABBCollider(216.800, 1.600, 188.000, 2.200, 3.200, 2.200, { kind: 'statue' });
  stats.colliders++; // engineer collider
  // engineer urn 0 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 213.700, 0.200, 184.900, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 213.700, 0.950, 184.900, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 213.700, 1.550, 184.900, 1.050, 0.160, false, {});
  addSphere(M.marble, 213.700, 1.750, 184.900, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 213.700, 2.000, 184.900, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 213.700, 2.400, 184.900, 0.800, 0.700, 0.800);
  stats.urns++;
  // engineer urn 1 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 219.900, 0.200, 184.900, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 219.900, 0.950, 184.900, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 219.900, 1.550, 184.900, 1.050, 0.160, false, {});
  addSphere(M.marble, 219.900, 1.750, 184.900, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 219.900, 2.000, 184.900, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 219.900, 2.400, 184.900, 0.800, 0.700, 0.800);
  stats.urns++;
  // engineer urn 2 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 213.700, 0.200, 191.100, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 213.700, 0.950, 191.100, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 213.700, 1.550, 191.100, 1.050, 0.160, false, {});
  addSphere(M.marble, 213.700, 1.750, 191.100, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 213.700, 2.000, 191.100, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 213.700, 2.400, 191.100, 0.800, 0.700, 0.800);
  stats.urns++;
  // engineer urn 3 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 219.900, 0.200, 191.100, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 219.900, 0.950, 191.100, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 219.900, 1.550, 191.100, 1.050, 0.160, false, {});
  addSphere(M.marble, 219.900, 1.750, 191.100, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 219.900, 2.000, 191.100, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 219.900, 2.400, 191.100, 0.800, 0.700, 0.800);
  stats.urns++;
  // engineer rail post 0 (post, ball cap, chain swag)
  addCyl(M.steel, 221.050, 0.500, 189.760, 0.160, 1.000, false, {});
  addSphere(M.steel, 221.050, 1.050, 189.760, 0.220, 0.220, 0.220);
  addCyl(M.steel, 220.053, 0.720, 191.253, 0.070, 2.900, false, {});
  stats.rails++;
  // engineer rail post 1 (post, ball cap, chain swag)
  addCyl(M.steel, 218.560, 0.500, 192.250, 0.160, 1.000, false, {});
  addSphere(M.steel, 218.560, 1.050, 192.250, 0.220, 0.220, 0.220);
  addCyl(M.steel, 216.800, 0.720, 192.600, 0.070, 2.900, false, {});
  stats.rails++;
  // engineer rail post 2 (post, ball cap, chain swag)
  addCyl(M.steel, 215.040, 0.500, 192.250, 0.160, 1.000, false, {});
  addSphere(M.steel, 215.040, 1.050, 192.250, 0.220, 0.220, 0.220);
  addCyl(M.steel, 213.547, 0.720, 191.253, 0.070, 2.900, false, {});
  stats.rails++;
  // engineer rail post 3 (post, ball cap, chain swag)
  addCyl(M.steel, 212.550, 0.500, 189.760, 0.160, 1.000, false, {});
  addSphere(M.steel, 212.550, 1.050, 189.760, 0.220, 0.220, 0.220);
  addCyl(M.steel, 212.200, 0.720, 188.000, 0.070, 2.900, false, {});
  stats.rails++;
  // engineer rail post 4 (post, ball cap, chain swag)
  addCyl(M.steel, 212.550, 0.500, 186.240, 0.160, 1.000, false, {});
  addSphere(M.steel, 212.550, 1.050, 186.240, 0.220, 0.220, 0.220);
  addCyl(M.steel, 213.547, 0.720, 184.747, 0.070, 2.900, false, {});
  stats.rails++;
  // engineer rail post 5 (post, ball cap, chain swag)
  addCyl(M.steel, 215.040, 0.500, 183.750, 0.160, 1.000, false, {});
  addSphere(M.steel, 215.040, 1.050, 183.750, 0.220, 0.220, 0.220);
  addCyl(M.steel, 216.800, 0.720, 183.400, 0.070, 2.900, false, {});
  stats.rails++;
  // engineer rail post 6 (post, ball cap, chain swag)
  addCyl(M.steel, 218.560, 0.500, 183.750, 0.160, 1.000, false, {});
  addSphere(M.steel, 218.560, 1.050, 183.750, 0.220, 0.220, 0.220);
  addCyl(M.steel, 220.053, 0.720, 184.747, 0.070, 2.900, false, {});
  stats.rails++;
  // engineer rail post 7 (post, ball cap, chain swag)
  addCyl(M.steel, 221.050, 0.500, 186.240, 0.160, 1.000, false, {});
  addSphere(M.steel, 221.050, 1.050, 186.240, 0.220, 0.220, 0.220);
  addCyl(M.steel, 221.400, 0.720, 188.000, 0.070, 2.900, false, {});
  stats.rails++;
  // ===== statue archivist at (230.400, 188.000) =====
  addBox(M.concrete, 230.400, 0.150, 188.000, 5.200, 0.300, 5.200, 0.000, false, {});
  addBox(M.marble, 230.400, 0.400, 188.000, 4.400, 0.250, 4.400, 0.000, false, {});
  addBox(M.marbleDark, 230.400, 0.600, 188.000, 3.600, 0.200, 3.600, 0.000, false, {});
  addBox(M.marble, 230.400, 1.600, 188.000, 2.000, 2.000, 2.000, 0.000, true, { kind: 'plinth' });
  addBox(M.marbleDark, 230.400, 0.720, 188.000, 2.300, 0.200, 2.300, 0.000, false, {});
  addBox(M.marbleDark, 230.400, 2.680, 188.000, 2.300, 0.180, 2.300, 0.000, false, {});
  addBox(M.marble, 230.400, 2.860, 188.000, 2.500, 0.160, 2.500, 0.000, false, {});
  addBox(M.brickNeo, 230.400, 1.600, 189.020, 1.400, 1.200, 0.060, 0.000, false, {});
  addBox(M.brickNeo, 230.400, 1.600, 186.980, 1.400, 1.200, 0.060, 0.000, false, {});
  // archivist bronze figure (boots, legs, coat skirt, torso, arms, head, headgear, staff)
  addBox(M.marbleDark, 230.100, 3.100, 188.000, 0.350, 0.300, 0.500, 0.000, false, {});
  addBox(M.marbleDark, 230.700, 3.100, 188.000, 0.350, 0.300, 0.500, 0.000, false, {});
  addBox(M.marbleDark, 230.100, 3.700, 188.000, 0.300, 1.000, 0.350, 0.000, false, {});
  addBox(M.marbleDark, 230.700, 3.700, 188.000, 0.300, 1.000, 0.350, 0.000, false, {});
  addCyl(M.marbleDark, 230.400, 4.100, 188.000, 1.200, 0.500, false, {});
  addBox(M.marbleDark, 230.400, 4.900, 188.000, 0.850, 1.200, 0.600, 0.000, false, {});
  addBox(M.marbleDark, 229.750, 4.800, 188.000, 0.280, 1.000, 0.300, 0.150, false, {});
  addBox(M.marbleDark, 231.050, 4.800, 188.000, 0.280, 1.000, 0.300, -0.150, false, {});
  addSphere(M.marbleDark, 230.400, 5.850, 188.000, 0.550, 0.650, 0.550);
  // archivist flight helmet (dome + visor slit)
  addSphere(M.marbleDark, 230.400, 6.150, 188.000, 0.600, 0.500, 0.600);
  addBox(M.glassDark, 230.400, 6.100, 188.300, 0.400, 0.150, 0.100, 0.000, false, {});
  // archivist plaque (backing, bronze plate, frame bars, kick light)
  addBox(M.marbleDark, 230.400, 1.500, 189.050, 1.100, 0.800, 0.100, 0.000, false, {});
  addBox(M.neonGold, 230.400, 1.500, 189.110, 0.900, 0.600, 0.040, 0.000, false, {});
  addBox(M.steel, 230.400, 1.940, 189.110, 1.100, 0.080, 0.060, 0.000, false, {});
  addBox(M.steel, 230.400, 1.060, 189.110, 1.100, 0.080, 0.060, 0.000, false, {});
  addSphere(M.lampGlow, 230.400, 0.900, 189.300, 0.250, 0.200, 0.250);
  stats.statues++;
  addAABBCollider(230.400, 1.600, 188.000, 2.200, 3.200, 2.200, { kind: 'statue' });
  stats.colliders++; // archivist collider
  // archivist urn 0 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 227.300, 0.200, 184.900, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 227.300, 0.950, 184.900, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 227.300, 1.550, 184.900, 1.050, 0.160, false, {});
  addSphere(M.marble, 227.300, 1.750, 184.900, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 227.300, 2.000, 184.900, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 227.300, 2.400, 184.900, 0.800, 0.700, 0.800);
  stats.urns++;
  // archivist urn 1 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 233.500, 0.200, 184.900, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 233.500, 0.950, 184.900, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 233.500, 1.550, 184.900, 1.050, 0.160, false, {});
  addSphere(M.marble, 233.500, 1.750, 184.900, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 233.500, 2.000, 184.900, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 233.500, 2.400, 184.900, 0.800, 0.700, 0.800);
  stats.urns++;
  // archivist urn 2 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 227.300, 0.200, 191.100, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 227.300, 0.950, 191.100, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 227.300, 1.550, 191.100, 1.050, 0.160, false, {});
  addSphere(M.marble, 227.300, 1.750, 191.100, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 227.300, 2.000, 191.100, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 227.300, 2.400, 191.100, 0.800, 0.700, 0.800);
  stats.urns++;
  // archivist urn 3 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 233.500, 0.200, 191.100, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 233.500, 0.950, 191.100, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 233.500, 1.550, 191.100, 1.050, 0.160, false, {});
  addSphere(M.marble, 233.500, 1.750, 191.100, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 233.500, 2.000, 191.100, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 233.500, 2.400, 191.100, 0.800, 0.700, 0.800);
  stats.urns++;
  // archivist rail post 0 (post, ball cap, chain swag)
  addCyl(M.steel, 234.650, 0.500, 189.760, 0.160, 1.000, false, {});
  addSphere(M.steel, 234.650, 1.050, 189.760, 0.220, 0.220, 0.220);
  addCyl(M.steel, 233.653, 0.720, 191.253, 0.070, 2.900, false, {});
  stats.rails++;
  // archivist rail post 1 (post, ball cap, chain swag)
  addCyl(M.steel, 232.160, 0.500, 192.250, 0.160, 1.000, false, {});
  addSphere(M.steel, 232.160, 1.050, 192.250, 0.220, 0.220, 0.220);
  addCyl(M.steel, 230.400, 0.720, 192.600, 0.070, 2.900, false, {});
  stats.rails++;
  // archivist rail post 2 (post, ball cap, chain swag)
  addCyl(M.steel, 228.640, 0.500, 192.250, 0.160, 1.000, false, {});
  addSphere(M.steel, 228.640, 1.050, 192.250, 0.220, 0.220, 0.220);
  addCyl(M.steel, 227.147, 0.720, 191.253, 0.070, 2.900, false, {});
  stats.rails++;
  // archivist rail post 3 (post, ball cap, chain swag)
  addCyl(M.steel, 226.150, 0.500, 189.760, 0.160, 1.000, false, {});
  addSphere(M.steel, 226.150, 1.050, 189.760, 0.220, 0.220, 0.220);
  addCyl(M.steel, 225.800, 0.720, 188.000, 0.070, 2.900, false, {});
  stats.rails++;
  // archivist rail post 4 (post, ball cap, chain swag)
  addCyl(M.steel, 226.150, 0.500, 186.240, 0.160, 1.000, false, {});
  addSphere(M.steel, 226.150, 1.050, 186.240, 0.220, 0.220, 0.220);
  addCyl(M.steel, 227.147, 0.720, 184.747, 0.070, 2.900, false, {});
  stats.rails++;
  // archivist rail post 5 (post, ball cap, chain swag)
  addCyl(M.steel, 228.640, 0.500, 183.750, 0.160, 1.000, false, {});
  addSphere(M.steel, 228.640, 1.050, 183.750, 0.220, 0.220, 0.220);
  addCyl(M.steel, 230.400, 0.720, 183.400, 0.070, 2.900, false, {});
  stats.rails++;
  // archivist rail post 6 (post, ball cap, chain swag)
  addCyl(M.steel, 232.160, 0.500, 183.750, 0.160, 1.000, false, {});
  addSphere(M.steel, 232.160, 1.050, 183.750, 0.220, 0.220, 0.220);
  addCyl(M.steel, 233.653, 0.720, 184.747, 0.070, 2.900, false, {});
  stats.rails++;
  // archivist rail post 7 (post, ball cap, chain swag)
  addCyl(M.steel, 234.650, 0.500, 186.240, 0.160, 1.000, false, {});
  addSphere(M.steel, 234.650, 1.050, 186.240, 0.220, 0.220, 0.220);
  addCyl(M.steel, 235.000, 0.720, 188.000, 0.070, 2.900, false, {});
  stats.rails++;
  // ===== statue sentinel at (244.000, 188.000) =====
  addBox(M.concrete, 244.000, 0.150, 188.000, 5.200, 0.300, 5.200, 0.000, false, {});
  addBox(M.marble, 244.000, 0.400, 188.000, 4.400, 0.250, 4.400, 0.000, false, {});
  addBox(M.marbleDark, 244.000, 0.600, 188.000, 3.600, 0.200, 3.600, 0.000, false, {});
  addBox(M.marble, 244.000, 1.600, 188.000, 2.000, 2.000, 2.000, 0.000, true, { kind: 'plinth' });
  addBox(M.marbleDark, 244.000, 0.720, 188.000, 2.300, 0.200, 2.300, 0.000, false, {});
  addBox(M.marbleDark, 244.000, 2.680, 188.000, 2.300, 0.180, 2.300, 0.000, false, {});
  addBox(M.marble, 244.000, 2.860, 188.000, 2.500, 0.160, 2.500, 0.000, false, {});
  addBox(M.brickNeo, 244.000, 1.600, 189.020, 1.400, 1.200, 0.060, 0.000, false, {});
  addBox(M.brickNeo, 244.000, 1.600, 186.980, 1.400, 1.200, 0.060, 0.000, false, {});
  // sentinel bronze figure (boots, legs, coat skirt, torso, arms, head, headgear, staff)
  addBox(M.marbleDark, 243.700, 3.100, 188.000, 0.350, 0.300, 0.500, 0.000, false, {});
  addBox(M.marbleDark, 244.300, 3.100, 188.000, 0.350, 0.300, 0.500, 0.000, false, {});
  addBox(M.marbleDark, 243.700, 3.700, 188.000, 0.300, 1.000, 0.350, 0.000, false, {});
  addBox(M.marbleDark, 244.300, 3.700, 188.000, 0.300, 1.000, 0.350, 0.000, false, {});
  addCyl(M.marbleDark, 244.000, 4.100, 188.000, 1.200, 0.500, false, {});
  addBox(M.marbleDark, 244.000, 4.900, 188.000, 0.850, 1.200, 0.600, 0.000, false, {});
  addBox(M.marbleDark, 243.350, 4.800, 188.000, 0.280, 1.000, 0.300, 0.150, false, {});
  addBox(M.marbleDark, 244.650, 4.800, 188.000, 0.280, 1.000, 0.300, -0.150, false, {});
  addSphere(M.marbleDark, 244.000, 5.850, 188.000, 0.550, 0.650, 0.550);
  // sentinel hood + lantern staff
  addSphere(M.marbleDark, 244.000, 6.200, 187.900, 0.620, 0.550, 0.620);
  addCyl(M.steel, 244.900, 4.600, 188.000, 0.120, 3.400, false, {});
  addSphere(M.lampGlow, 244.900, 6.400, 188.000, 0.300, 0.350, 0.300);
  // sentinel plaque (backing, bronze plate, frame bars, kick light)
  addBox(M.marbleDark, 244.000, 1.500, 189.050, 1.100, 0.800, 0.100, 0.000, false, {});
  addBox(M.neonGold, 244.000, 1.500, 189.110, 0.900, 0.600, 0.040, 0.000, false, {});
  addBox(M.steel, 244.000, 1.940, 189.110, 1.100, 0.080, 0.060, 0.000, false, {});
  addBox(M.steel, 244.000, 1.060, 189.110, 1.100, 0.080, 0.060, 0.000, false, {});
  addSphere(M.lampGlow, 244.000, 0.900, 189.300, 0.250, 0.200, 0.250);
  stats.statues++;
  addAABBCollider(244.000, 1.600, 188.000, 2.200, 3.200, 2.200, { kind: 'statue' });
  stats.colliders++; // sentinel collider
  // sentinel urn 0 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 240.900, 0.200, 184.900, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 240.900, 0.950, 184.900, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 240.900, 1.550, 184.900, 1.050, 0.160, false, {});
  addSphere(M.marble, 240.900, 1.750, 184.900, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 240.900, 2.000, 184.900, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 240.900, 2.400, 184.900, 0.800, 0.700, 0.800);
  stats.urns++;
  // sentinel urn 1 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 247.100, 0.200, 184.900, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 247.100, 0.950, 184.900, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 247.100, 1.550, 184.900, 1.050, 0.160, false, {});
  addSphere(M.marble, 247.100, 1.750, 184.900, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 247.100, 2.000, 184.900, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 247.100, 2.400, 184.900, 0.800, 0.700, 0.800);
  stats.urns++;
  // sentinel urn 2 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 240.900, 0.200, 191.100, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 240.900, 0.950, 191.100, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 240.900, 1.550, 191.100, 1.050, 0.160, false, {});
  addSphere(M.marble, 240.900, 1.750, 191.100, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 240.900, 2.000, 191.100, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 240.900, 2.400, 191.100, 0.800, 0.700, 0.800);
  stats.urns++;
  // sentinel urn 3 (foot, body, rim, lid, finial, shrub)
  addBox(M.marble, 247.100, 0.200, 191.100, 0.800, 0.400, 0.800, 0.000, false, {});
  addCyl(M.marble, 247.100, 0.950, 191.100, 0.900, 1.100, false, {});
  addCyl(M.marbleDark, 247.100, 1.550, 191.100, 1.050, 0.160, false, {});
  addSphere(M.marble, 247.100, 1.750, 191.100, 0.900, 0.300, 0.900);
  addSphere(M.marbleDark, 247.100, 2.000, 191.100, 0.250, 0.300, 0.250);
  addSphere(M.foliage, 247.100, 2.400, 191.100, 0.800, 0.700, 0.800);
  stats.urns++;
  // sentinel rail post 0 (post, ball cap, chain swag)
  addCyl(M.steel, 248.250, 0.500, 189.760, 0.160, 1.000, false, {});
  addSphere(M.steel, 248.250, 1.050, 189.760, 0.220, 0.220, 0.220);
  addCyl(M.steel, 247.253, 0.720, 191.253, 0.070, 2.900, false, {});
  stats.rails++;
  // sentinel rail post 1 (post, ball cap, chain swag)
  addCyl(M.steel, 245.760, 0.500, 192.250, 0.160, 1.000, false, {});
  addSphere(M.steel, 245.760, 1.050, 192.250, 0.220, 0.220, 0.220);
  addCyl(M.steel, 244.000, 0.720, 192.600, 0.070, 2.900, false, {});
  stats.rails++;
  // sentinel rail post 2 (post, ball cap, chain swag)
  addCyl(M.steel, 242.240, 0.500, 192.250, 0.160, 1.000, false, {});
  addSphere(M.steel, 242.240, 1.050, 192.250, 0.220, 0.220, 0.220);
  addCyl(M.steel, 240.747, 0.720, 191.253, 0.070, 2.900, false, {});
  stats.rails++;
  // sentinel rail post 3 (post, ball cap, chain swag)
  addCyl(M.steel, 239.750, 0.500, 189.760, 0.160, 1.000, false, {});
  addSphere(M.steel, 239.750, 1.050, 189.760, 0.220, 0.220, 0.220);
  addCyl(M.steel, 239.400, 0.720, 188.000, 0.070, 2.900, false, {});
  stats.rails++;
  // sentinel rail post 4 (post, ball cap, chain swag)
  addCyl(M.steel, 239.750, 0.500, 186.240, 0.160, 1.000, false, {});
  addSphere(M.steel, 239.750, 1.050, 186.240, 0.220, 0.220, 0.220);
  addCyl(M.steel, 240.747, 0.720, 184.747, 0.070, 2.900, false, {});
  stats.rails++;
  // sentinel rail post 5 (post, ball cap, chain swag)
  addCyl(M.steel, 242.240, 0.500, 183.750, 0.160, 1.000, false, {});
  addSphere(M.steel, 242.240, 1.050, 183.750, 0.220, 0.220, 0.220);
  addCyl(M.steel, 244.000, 0.720, 183.400, 0.070, 2.900, false, {});
  stats.rails++;
  // sentinel rail post 6 (post, ball cap, chain swag)
  addCyl(M.steel, 245.760, 0.500, 183.750, 0.160, 1.000, false, {});
  addSphere(M.steel, 245.760, 1.050, 183.750, 0.220, 0.220, 0.220);
  addCyl(M.steel, 247.253, 0.720, 184.747, 0.070, 2.900, false, {});
  stats.rails++;
  // sentinel rail post 7 (post, ball cap, chain swag)
  addCyl(M.steel, 248.250, 0.500, 186.240, 0.160, 1.000, false, {});
  addSphere(M.steel, 248.250, 1.050, 186.240, 0.220, 0.220, 0.220);
  addCyl(M.steel, 248.600, 0.720, 188.000, 0.070, 2.900, false, {});
  stats.rails++;
  // ---- MODULE 5: garden beds grid (edging, soil, hedges, topiary, trellis, flower drifts, bed lights) ----
  // ===== garden bed g0 at (150, 200)
  addSurfaceBox(150.000, -0.200, 200.000, 8.000, 0.400, 6.000, 0.000, { kind: 'courtyard' });
  addBox(M.cobble, 150.000, -0.050, 200.000, 8.000, 0.300, 6.000, 0.000, false, {});
  // g0 stone edging (4 curbs + 4 corner piers + caps)
  addBox(M.marbleDark, 150.000, 0.200, 197.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 150.000, 0.200, 203.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 146.000, 0.200, 200.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marbleDark, 154.000, 0.200, 200.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marble, 146.000, 0.450, 197.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 146.000, 0.780, 197.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 154.000, 0.450, 197.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 154.000, 0.780, 197.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 146.000, 0.450, 203.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 146.000, 0.780, 203.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 154.000, 0.450, 203.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 154.000, 0.780, 203.000, 0.750, 0.250, 0.750);
  addBox(M.concrete, 150.000, 0.320, 200.000, 7.200, 0.250, 5.200, 0.000, false, {});
  stats.beds++;
  // g0 hedge row 0 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 150.000, 0.950, 198.400, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 150.000, 1.500, 198.400, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 146.800, 1.000, 198.400, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 153.200, 1.000, 198.400, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g0 hedge row 1 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 150.000, 0.950, 200.000, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 150.000, 1.500, 200.000, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 146.800, 1.000, 200.000, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 153.200, 1.000, 200.000, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g0 hedge row 2 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 150.000, 0.950, 201.600, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 150.000, 1.500, 201.600, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 146.800, 1.000, 201.600, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 153.200, 1.000, 201.600, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g0 topiary 0 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 148.000, 0.500, 200.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 148.000, 0.900, 200.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 148.000, 1.300, 200.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 148.000, 2.000, 200.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 148.000, 2.600, 200.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 148.000, 3.100, 200.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 148.000, 3.600, 200.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 148.500, 1.600, 200.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 148.500, 1.800, 200.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 148.500, 2.600, 200.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g0 topiary 1 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 152.000, 0.500, 200.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 152.000, 0.900, 200.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 152.000, 1.300, 200.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 152.000, 2.000, 200.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 152.000, 2.600, 200.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 152.000, 3.100, 200.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 152.000, 3.600, 200.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 152.500, 1.600, 200.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 152.500, 1.800, 200.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 152.500, 2.600, 200.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g0 trellis 0 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 151.900, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 153.700, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 152.800, 2.450, 202.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 152.000, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 152.400, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 152.800, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 153.200, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 153.600, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 152.800, 1.500, 202.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 152.300, 2.000, 202.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 153.300, 1.200, 202.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // g0 trellis 1 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 146.300, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 148.100, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 147.200, 2.450, 202.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 146.400, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 146.800, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 147.200, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 147.600, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 148.000, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 147.200, 1.500, 202.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 146.700, 2.000, 202.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 147.700, 1.200, 202.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // g0 flower drift (12 seeded puffs, alternating blossom/foliage)
  { const fmf0_0 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf0_0], 149.915, 0.620, 201.861, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 149.915, 0.400, 201.861, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf0_1 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf0_1], 149.717, 0.620, 198.131, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 149.717, 0.400, 198.131, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf0_2 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf0_2], 148.241, 0.620, 201.818, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 148.241, 0.400, 201.818, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf0_3 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf0_3], 148.551, 0.620, 201.930, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 148.551, 0.400, 201.930, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf0_4 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf0_4], 149.701, 0.620, 201.682, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 149.701, 0.400, 201.682, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf0_5 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf0_5], 151.131, 0.620, 199.799, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 151.131, 0.400, 199.799, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf0_6 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf0_6], 148.006, 0.620, 200.088, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 148.006, 0.400, 200.088, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf0_7 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf0_7], 148.878, 0.620, 201.919, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 148.878, 0.400, 201.919, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf0_8 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf0_8], 152.758, 0.620, 201.139, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 152.758, 0.400, 201.139, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf0_9 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf0_9], 150.819, 0.620, 199.468, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 150.819, 0.400, 199.468, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf0_10 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf0_10], 147.405, 0.620, 198.868, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 147.405, 0.400, 198.868, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf0_11 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf0_11], 149.602, 0.620, 201.985, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 149.602, 0.400, 201.985, 0.100, 0.400, false, {});
  stats.flowers++;
  if (heavy) {
  // g0 bed light 0 (stake, hood, glow lens)
  addCyl(M.steel, 146.400, 0.400, 197.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 146.400, 0.850, 197.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 146.400, 0.800, 197.400, 0.250, 0.180, 0.250);
  // g0 bed light 1 (stake, hood, glow lens)
  addCyl(M.steel, 153.600, 0.400, 197.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 153.600, 0.850, 197.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 153.600, 0.800, 197.400, 0.250, 0.180, 0.250);
  // g0 bed light 2 (stake, hood, glow lens)
  addCyl(M.steel, 146.400, 0.400, 202.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 146.400, 0.850, 202.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 146.400, 0.800, 202.600, 0.250, 0.180, 0.250);
  // g0 bed light 3 (stake, hood, glow lens)
  addCyl(M.steel, 153.600, 0.400, 202.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 153.600, 0.850, 202.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 153.600, 0.800, 202.600, 0.250, 0.180, 0.250);
  }
  // ===== garden bed g1 at (160, 200)
  addSurfaceBox(160.000, -0.200, 200.000, 8.000, 0.400, 6.000, 0.000, { kind: 'courtyard' });
  addBox(M.cobble, 160.000, -0.050, 200.000, 8.000, 0.300, 6.000, 0.000, false, {});
  // g1 stone edging (4 curbs + 4 corner piers + caps)
  addBox(M.marbleDark, 160.000, 0.200, 197.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 160.000, 0.200, 203.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 156.000, 0.200, 200.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marbleDark, 164.000, 0.200, 200.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marble, 156.000, 0.450, 197.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 156.000, 0.780, 197.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 164.000, 0.450, 197.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 164.000, 0.780, 197.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 156.000, 0.450, 203.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 156.000, 0.780, 203.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 164.000, 0.450, 203.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 164.000, 0.780, 203.000, 0.750, 0.250, 0.750);
  addBox(M.concrete, 160.000, 0.320, 200.000, 7.200, 0.250, 5.200, 0.000, false, {});
  stats.beds++;
  // g1 hedge row 0 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 160.000, 0.950, 198.400, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 160.000, 1.500, 198.400, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 156.800, 1.000, 198.400, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 163.200, 1.000, 198.400, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g1 hedge row 1 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 160.000, 0.950, 200.000, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 160.000, 1.500, 200.000, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 156.800, 1.000, 200.000, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 163.200, 1.000, 200.000, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g1 hedge row 2 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 160.000, 0.950, 201.600, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 160.000, 1.500, 201.600, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 156.800, 1.000, 201.600, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 163.200, 1.000, 201.600, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g1 topiary 0 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 158.000, 0.500, 200.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 158.000, 0.900, 200.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 158.000, 1.300, 200.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 158.000, 2.000, 200.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 158.000, 2.600, 200.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 158.000, 3.100, 200.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 158.000, 3.600, 200.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 158.500, 1.600, 200.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 158.500, 1.800, 200.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 158.500, 2.600, 200.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g1 topiary 1 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 162.000, 0.500, 200.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 162.000, 0.900, 200.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 162.000, 1.300, 200.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 162.000, 2.000, 200.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 162.000, 2.600, 200.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 162.000, 3.100, 200.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 162.000, 3.600, 200.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 162.500, 1.600, 200.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 162.500, 1.800, 200.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 162.500, 2.600, 200.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g1 trellis 0 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 161.900, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 163.700, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 162.800, 2.450, 202.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 162.000, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 162.400, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 162.800, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 163.200, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 163.600, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 162.800, 1.500, 202.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 162.300, 2.000, 202.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 163.300, 1.200, 202.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // g1 trellis 1 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 156.300, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 158.100, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 157.200, 2.450, 202.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 156.400, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 156.800, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 157.200, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 157.600, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 158.000, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 157.200, 1.500, 202.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 156.700, 2.000, 202.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 157.700, 1.200, 202.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // g1 flower drift (12 seeded puffs, alternating blossom/foliage)
  { const fmf1_0 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf1_0], 159.311, 0.620, 200.758, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 159.311, 0.400, 200.758, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf1_1 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf1_1], 160.307, 0.620, 200.946, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 160.307, 0.400, 200.946, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf1_2 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf1_2], 158.176, 0.620, 198.902, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 158.176, 0.400, 198.902, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf1_3 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf1_3], 157.027, 0.620, 198.636, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 157.027, 0.400, 198.636, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf1_4 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf1_4], 160.514, 0.620, 198.345, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 160.514, 0.400, 198.345, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf1_5 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf1_5], 159.672, 0.620, 198.362, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 159.672, 0.400, 198.362, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf1_6 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf1_6], 161.409, 0.620, 201.186, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 161.409, 0.400, 201.186, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf1_7 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf1_7], 158.978, 0.620, 201.079, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 158.978, 0.400, 201.079, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf1_8 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf1_8], 160.266, 0.620, 201.993, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 160.266, 0.400, 201.993, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf1_9 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf1_9], 159.193, 0.620, 198.487, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 159.193, 0.400, 198.487, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf1_10 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf1_10], 158.789, 0.620, 199.102, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 158.789, 0.400, 199.102, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf1_11 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf1_11], 157.387, 0.620, 201.667, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 157.387, 0.400, 201.667, 0.100, 0.400, false, {});
  stats.flowers++;
  if (heavy) {
  // g1 bed light 0 (stake, hood, glow lens)
  addCyl(M.steel, 156.400, 0.400, 197.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 156.400, 0.850, 197.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 156.400, 0.800, 197.400, 0.250, 0.180, 0.250);
  // g1 bed light 1 (stake, hood, glow lens)
  addCyl(M.steel, 163.600, 0.400, 197.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 163.600, 0.850, 197.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 163.600, 0.800, 197.400, 0.250, 0.180, 0.250);
  // g1 bed light 2 (stake, hood, glow lens)
  addCyl(M.steel, 156.400, 0.400, 202.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 156.400, 0.850, 202.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 156.400, 0.800, 202.600, 0.250, 0.180, 0.250);
  // g1 bed light 3 (stake, hood, glow lens)
  addCyl(M.steel, 163.600, 0.400, 202.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 163.600, 0.850, 202.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 163.600, 0.800, 202.600, 0.250, 0.180, 0.250);
  }
  // ===== garden bed g2 at (170, 200)
  addSurfaceBox(170.000, -0.200, 200.000, 8.000, 0.400, 6.000, 0.000, { kind: 'courtyard' });
  addBox(M.cobble, 170.000, -0.050, 200.000, 8.000, 0.300, 6.000, 0.000, false, {});
  // g2 stone edging (4 curbs + 4 corner piers + caps)
  addBox(M.marbleDark, 170.000, 0.200, 197.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 170.000, 0.200, 203.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 166.000, 0.200, 200.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marbleDark, 174.000, 0.200, 200.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marble, 166.000, 0.450, 197.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 166.000, 0.780, 197.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 174.000, 0.450, 197.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 174.000, 0.780, 197.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 166.000, 0.450, 203.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 166.000, 0.780, 203.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 174.000, 0.450, 203.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 174.000, 0.780, 203.000, 0.750, 0.250, 0.750);
  addBox(M.concrete, 170.000, 0.320, 200.000, 7.200, 0.250, 5.200, 0.000, false, {});
  stats.beds++;
  // g2 hedge row 0 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 170.000, 0.950, 198.400, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 170.000, 1.500, 198.400, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 166.800, 1.000, 198.400, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 173.200, 1.000, 198.400, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g2 hedge row 1 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 170.000, 0.950, 200.000, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 170.000, 1.500, 200.000, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 166.800, 1.000, 200.000, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 173.200, 1.000, 200.000, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g2 hedge row 2 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 170.000, 0.950, 201.600, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 170.000, 1.500, 201.600, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 166.800, 1.000, 201.600, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 173.200, 1.000, 201.600, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g2 topiary 0 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 168.000, 0.500, 200.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 168.000, 0.900, 200.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 168.000, 1.300, 200.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 168.000, 2.000, 200.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 168.000, 2.600, 200.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 168.000, 3.100, 200.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 168.000, 3.600, 200.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 168.500, 1.600, 200.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 168.500, 1.800, 200.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 168.500, 2.600, 200.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g2 topiary 1 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 172.000, 0.500, 200.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 172.000, 0.900, 200.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 172.000, 1.300, 200.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 172.000, 2.000, 200.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 172.000, 2.600, 200.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 172.000, 3.100, 200.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 172.000, 3.600, 200.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 172.500, 1.600, 200.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 172.500, 1.800, 200.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 172.500, 2.600, 200.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g2 trellis 0 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 171.900, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 173.700, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 172.800, 2.450, 202.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 172.000, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 172.400, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 172.800, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 173.200, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 173.600, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 172.800, 1.500, 202.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 172.300, 2.000, 202.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 173.300, 1.200, 202.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // g2 trellis 1 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 166.300, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 168.100, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 167.200, 2.450, 202.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 166.400, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 166.800, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 167.200, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 167.600, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 168.000, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 167.200, 1.500, 202.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 166.700, 2.000, 202.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 167.700, 1.200, 202.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // g2 flower drift (12 seeded puffs, alternating blossom/foliage)
  { const fmf2_0 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf2_0], 168.884, 0.620, 199.347, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 168.884, 0.400, 199.347, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf2_1 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf2_1], 169.883, 0.620, 201.308, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 169.883, 0.400, 201.308, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf2_2 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf2_2], 171.722, 0.620, 198.805, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 171.722, 0.400, 198.805, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf2_3 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf2_3], 169.758, 0.620, 200.599, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 169.758, 0.400, 200.599, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf2_4 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf2_4], 168.671, 0.620, 199.103, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 168.671, 0.400, 199.103, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf2_5 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf2_5], 172.887, 0.620, 198.843, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 172.887, 0.400, 198.843, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf2_6 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf2_6], 170.327, 0.620, 199.851, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 170.327, 0.400, 199.851, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf2_7 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf2_7], 169.509, 0.620, 200.857, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 169.509, 0.400, 200.857, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf2_8 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf2_8], 171.346, 0.620, 200.771, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 171.346, 0.400, 200.771, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf2_9 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf2_9], 171.763, 0.620, 200.215, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 171.763, 0.400, 200.215, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf2_10 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf2_10], 172.311, 0.620, 200.080, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 172.311, 0.400, 200.080, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf2_11 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf2_11], 169.187, 0.620, 201.408, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 169.187, 0.400, 201.408, 0.100, 0.400, false, {});
  stats.flowers++;
  if (heavy) {
  // g2 bed light 0 (stake, hood, glow lens)
  addCyl(M.steel, 166.400, 0.400, 197.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 166.400, 0.850, 197.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 166.400, 0.800, 197.400, 0.250, 0.180, 0.250);
  // g2 bed light 1 (stake, hood, glow lens)
  addCyl(M.steel, 173.600, 0.400, 197.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 173.600, 0.850, 197.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 173.600, 0.800, 197.400, 0.250, 0.180, 0.250);
  // g2 bed light 2 (stake, hood, glow lens)
  addCyl(M.steel, 166.400, 0.400, 202.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 166.400, 0.850, 202.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 166.400, 0.800, 202.600, 0.250, 0.180, 0.250);
  // g2 bed light 3 (stake, hood, glow lens)
  addCyl(M.steel, 173.600, 0.400, 202.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 173.600, 0.850, 202.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 173.600, 0.800, 202.600, 0.250, 0.180, 0.250);
  }
  // ===== garden bed g3 at (180, 200)
  addSurfaceBox(180.000, -0.200, 200.000, 8.000, 0.400, 6.000, 0.000, { kind: 'courtyard' });
  addBox(M.cobble, 180.000, -0.050, 200.000, 8.000, 0.300, 6.000, 0.000, false, {});
  // g3 stone edging (4 curbs + 4 corner piers + caps)
  addBox(M.marbleDark, 180.000, 0.200, 197.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 180.000, 0.200, 203.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 176.000, 0.200, 200.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marbleDark, 184.000, 0.200, 200.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marble, 176.000, 0.450, 197.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 176.000, 0.780, 197.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 184.000, 0.450, 197.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 184.000, 0.780, 197.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 176.000, 0.450, 203.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 176.000, 0.780, 203.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 184.000, 0.450, 203.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 184.000, 0.780, 203.000, 0.750, 0.250, 0.750);
  addBox(M.concrete, 180.000, 0.320, 200.000, 7.200, 0.250, 5.200, 0.000, false, {});
  stats.beds++;
  // g3 hedge row 0 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 180.000, 0.950, 198.400, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 180.000, 1.500, 198.400, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 176.800, 1.000, 198.400, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 183.200, 1.000, 198.400, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g3 hedge row 1 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 180.000, 0.950, 200.000, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 180.000, 1.500, 200.000, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 176.800, 1.000, 200.000, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 183.200, 1.000, 200.000, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g3 hedge row 2 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 180.000, 0.950, 201.600, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 180.000, 1.500, 201.600, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 176.800, 1.000, 201.600, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 183.200, 1.000, 201.600, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g3 topiary 0 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 178.000, 0.500, 200.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 178.000, 0.900, 200.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 178.000, 1.300, 200.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 178.000, 2.000, 200.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 178.000, 2.600, 200.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 178.000, 3.100, 200.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 178.000, 3.600, 200.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 178.500, 1.600, 200.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 178.500, 1.800, 200.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 178.500, 2.600, 200.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g3 topiary 1 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 182.000, 0.500, 200.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 182.000, 0.900, 200.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 182.000, 1.300, 200.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 182.000, 2.000, 200.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 182.000, 2.600, 200.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 182.000, 3.100, 200.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 182.000, 3.600, 200.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 182.500, 1.600, 200.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 182.500, 1.800, 200.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 182.500, 2.600, 200.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g3 trellis 0 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 181.900, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 183.700, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 182.800, 2.450, 202.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 182.000, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 182.400, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 182.800, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 183.200, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 183.600, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 182.800, 1.500, 202.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 182.300, 2.000, 202.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 183.300, 1.200, 202.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // g3 trellis 1 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 176.300, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 178.100, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 177.200, 2.450, 202.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 176.400, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 176.800, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 177.200, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 177.600, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 178.000, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 177.200, 1.500, 202.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 176.700, 2.000, 202.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 177.700, 1.200, 202.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // g3 flower drift (12 seeded puffs, alternating blossom/foliage)
  { const fmf3_0 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf3_0], 181.350, 0.620, 200.682, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 181.350, 0.400, 200.682, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf3_1 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf3_1], 177.630, 0.620, 198.971, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 177.630, 0.400, 198.971, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf3_2 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf3_2], 181.711, 0.620, 200.751, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 181.711, 0.400, 200.751, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf3_3 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf3_3], 182.555, 0.620, 200.647, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 182.555, 0.400, 200.647, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf3_4 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf3_4], 179.034, 0.620, 198.245, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 179.034, 0.400, 198.245, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf3_5 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf3_5], 181.199, 0.620, 198.651, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 181.199, 0.400, 198.651, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf3_6 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf3_6], 177.518, 0.620, 199.926, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 177.518, 0.400, 199.926, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf3_7 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf3_7], 179.559, 0.620, 198.091, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 179.559, 0.400, 198.091, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf3_8 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf3_8], 177.716, 0.620, 198.454, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 177.716, 0.400, 198.454, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf3_9 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf3_9], 177.673, 0.620, 200.612, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 177.673, 0.400, 200.612, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf3_10 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf3_10], 182.171, 0.620, 198.098, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 182.171, 0.400, 198.098, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf3_11 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf3_11], 178.167, 0.620, 198.327, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 178.167, 0.400, 198.327, 0.100, 0.400, false, {});
  stats.flowers++;
  if (heavy) {
  // g3 bed light 0 (stake, hood, glow lens)
  addCyl(M.steel, 176.400, 0.400, 197.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 176.400, 0.850, 197.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 176.400, 0.800, 197.400, 0.250, 0.180, 0.250);
  // g3 bed light 1 (stake, hood, glow lens)
  addCyl(M.steel, 183.600, 0.400, 197.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 183.600, 0.850, 197.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 183.600, 0.800, 197.400, 0.250, 0.180, 0.250);
  // g3 bed light 2 (stake, hood, glow lens)
  addCyl(M.steel, 176.400, 0.400, 202.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 176.400, 0.850, 202.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 176.400, 0.800, 202.600, 0.250, 0.180, 0.250);
  // g3 bed light 3 (stake, hood, glow lens)
  addCyl(M.steel, 183.600, 0.400, 202.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 183.600, 0.850, 202.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 183.600, 0.800, 202.600, 0.250, 0.180, 0.250);
  }
  // ===== garden bed g4 at (190, 200)
  addSurfaceBox(190.000, -0.200, 200.000, 8.000, 0.400, 6.000, 0.000, { kind: 'courtyard' });
  addBox(M.cobble, 190.000, -0.050, 200.000, 8.000, 0.300, 6.000, 0.000, false, {});
  // g4 stone edging (4 curbs + 4 corner piers + caps)
  addBox(M.marbleDark, 190.000, 0.200, 197.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 190.000, 0.200, 203.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 186.000, 0.200, 200.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marbleDark, 194.000, 0.200, 200.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marble, 186.000, 0.450, 197.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 186.000, 0.780, 197.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 194.000, 0.450, 197.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 194.000, 0.780, 197.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 186.000, 0.450, 203.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 186.000, 0.780, 203.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 194.000, 0.450, 203.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 194.000, 0.780, 203.000, 0.750, 0.250, 0.750);
  addBox(M.concrete, 190.000, 0.320, 200.000, 7.200, 0.250, 5.200, 0.000, false, {});
  stats.beds++;
  // g4 hedge row 0 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 190.000, 0.950, 198.400, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 190.000, 1.500, 198.400, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 186.800, 1.000, 198.400, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 193.200, 1.000, 198.400, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g4 hedge row 1 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 190.000, 0.950, 200.000, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 190.000, 1.500, 200.000, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 186.800, 1.000, 200.000, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 193.200, 1.000, 200.000, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g4 hedge row 2 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 190.000, 0.950, 201.600, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 190.000, 1.500, 201.600, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 186.800, 1.000, 201.600, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 193.200, 1.000, 201.600, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g4 topiary 0 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 188.000, 0.500, 200.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 188.000, 0.900, 200.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 188.000, 1.300, 200.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 188.000, 2.000, 200.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 188.000, 2.600, 200.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 188.000, 3.100, 200.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 188.000, 3.600, 200.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 188.500, 1.600, 200.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 188.500, 1.800, 200.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 188.500, 2.600, 200.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g4 topiary 1 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 192.000, 0.500, 200.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 192.000, 0.900, 200.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 192.000, 1.300, 200.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 192.000, 2.000, 200.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 192.000, 2.600, 200.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 192.000, 3.100, 200.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 192.000, 3.600, 200.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 192.500, 1.600, 200.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 192.500, 1.800, 200.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 192.500, 2.600, 200.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g4 trellis 0 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 191.900, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 193.700, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 192.800, 2.450, 202.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 192.000, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 192.400, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 192.800, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 193.200, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 193.600, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 192.800, 1.500, 202.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 192.300, 2.000, 202.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 193.300, 1.200, 202.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // g4 trellis 1 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 186.300, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 188.100, 1.200, 202.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 187.200, 2.450, 202.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 186.400, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 186.800, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 187.200, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 187.600, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 188.000, 1.400, 202.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 187.200, 1.500, 202.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 186.700, 2.000, 202.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 187.700, 1.200, 202.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // g4 flower drift (12 seeded puffs, alternating blossom/foliage)
  { const fmf4_0 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf4_0], 192.612, 0.620, 198.649, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 192.612, 0.400, 198.649, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf4_1 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf4_1], 190.528, 0.620, 198.094, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 190.528, 0.400, 198.094, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf4_2 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf4_2], 187.930, 0.620, 200.079, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 187.930, 0.400, 200.079, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf4_3 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf4_3], 191.085, 0.620, 201.205, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 191.085, 0.400, 201.205, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf4_4 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf4_4], 187.649, 0.620, 199.522, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 187.649, 0.400, 199.522, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf4_5 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf4_5], 192.159, 0.620, 200.544, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 192.159, 0.400, 200.544, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf4_6 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf4_6], 187.121, 0.620, 201.129, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 187.121, 0.400, 201.129, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf4_7 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf4_7], 189.346, 0.620, 198.284, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 189.346, 0.400, 198.284, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf4_8 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf4_8], 192.146, 0.620, 200.371, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 192.146, 0.400, 200.371, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf4_9 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf4_9], 191.414, 0.620, 200.183, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 191.414, 0.400, 200.183, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf4_10 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf4_10], 192.258, 0.620, 201.340, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 192.258, 0.400, 201.340, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf4_11 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf4_11], 190.773, 0.620, 199.529, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 190.773, 0.400, 199.529, 0.100, 0.400, false, {});
  stats.flowers++;
  if (heavy) {
  // g4 bed light 0 (stake, hood, glow lens)
  addCyl(M.steel, 186.400, 0.400, 197.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 186.400, 0.850, 197.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 186.400, 0.800, 197.400, 0.250, 0.180, 0.250);
  // g4 bed light 1 (stake, hood, glow lens)
  addCyl(M.steel, 193.600, 0.400, 197.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 193.600, 0.850, 197.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 193.600, 0.800, 197.400, 0.250, 0.180, 0.250);
  // g4 bed light 2 (stake, hood, glow lens)
  addCyl(M.steel, 186.400, 0.400, 202.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 186.400, 0.850, 202.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 186.400, 0.800, 202.600, 0.250, 0.180, 0.250);
  // g4 bed light 3 (stake, hood, glow lens)
  addCyl(M.steel, 193.600, 0.400, 202.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 193.600, 0.850, 202.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 193.600, 0.800, 202.600, 0.250, 0.180, 0.250);
  }
  // ===== garden bed g5 at (150, 214)
  addSurfaceBox(150.000, -0.200, 214.000, 8.000, 0.400, 6.000, 0.000, { kind: 'courtyard' });
  addBox(M.cobble, 150.000, -0.050, 214.000, 8.000, 0.300, 6.000, 0.000, false, {});
  // g5 stone edging (4 curbs + 4 corner piers + caps)
  addBox(M.marbleDark, 150.000, 0.200, 211.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 150.000, 0.200, 217.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 146.000, 0.200, 214.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marbleDark, 154.000, 0.200, 214.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marble, 146.000, 0.450, 211.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 146.000, 0.780, 211.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 154.000, 0.450, 211.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 154.000, 0.780, 211.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 146.000, 0.450, 217.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 146.000, 0.780, 217.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 154.000, 0.450, 217.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 154.000, 0.780, 217.000, 0.750, 0.250, 0.750);
  addBox(M.concrete, 150.000, 0.320, 214.000, 7.200, 0.250, 5.200, 0.000, false, {});
  stats.beds++;
  // g5 hedge row 0 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 150.000, 0.950, 212.400, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 150.000, 1.500, 212.400, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 146.800, 1.000, 212.400, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 153.200, 1.000, 212.400, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g5 hedge row 1 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 150.000, 0.950, 214.000, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 150.000, 1.500, 214.000, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 146.800, 1.000, 214.000, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 153.200, 1.000, 214.000, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g5 hedge row 2 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 150.000, 0.950, 215.600, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 150.000, 1.500, 215.600, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 146.800, 1.000, 215.600, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 153.200, 1.000, 215.600, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g5 topiary 0 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 148.000, 0.500, 214.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 148.000, 0.900, 214.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 148.000, 1.300, 214.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 148.000, 2.000, 214.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 148.000, 2.600, 214.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 148.000, 3.100, 214.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 148.000, 3.600, 214.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 148.500, 1.600, 214.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 148.500, 1.800, 214.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 148.500, 2.600, 214.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g5 topiary 1 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 152.000, 0.500, 214.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 152.000, 0.900, 214.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 152.000, 1.300, 214.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 152.000, 2.000, 214.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 152.000, 2.600, 214.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 152.000, 3.100, 214.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 152.000, 3.600, 214.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 152.500, 1.600, 214.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 152.500, 1.800, 214.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 152.500, 2.600, 214.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g5 trellis 0 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 151.900, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 153.700, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 152.800, 2.450, 216.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 152.000, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 152.400, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 152.800, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 153.200, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 153.600, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 152.800, 1.500, 216.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 152.300, 2.000, 216.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 153.300, 1.200, 216.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // g5 trellis 1 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 146.300, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 148.100, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 147.200, 2.450, 216.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 146.400, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 146.800, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 147.200, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 147.600, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 148.000, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 147.200, 1.500, 216.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 146.700, 2.000, 216.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 147.700, 1.200, 216.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // g5 flower drift (12 seeded puffs, alternating blossom/foliage)
  { const fmf5_0 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf5_0], 147.373, 0.620, 212.616, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 147.373, 0.400, 212.616, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf5_1 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf5_1], 149.991, 0.620, 214.828, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 149.991, 0.400, 214.828, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf5_2 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf5_2], 148.038, 0.620, 214.270, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 148.038, 0.400, 214.270, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf5_3 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf5_3], 147.323, 0.620, 212.254, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 147.323, 0.400, 212.254, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf5_4 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf5_4], 148.984, 0.620, 215.550, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 148.984, 0.400, 215.550, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf5_5 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf5_5], 147.721, 0.620, 214.964, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 147.721, 0.400, 214.964, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf5_6 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf5_6], 149.212, 0.620, 213.825, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 149.212, 0.400, 213.825, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf5_7 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf5_7], 147.299, 0.620, 212.317, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 147.299, 0.400, 212.317, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf5_8 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf5_8], 149.327, 0.620, 212.348, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 149.327, 0.400, 212.348, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf5_9 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf5_9], 148.715, 0.620, 213.062, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 148.715, 0.400, 213.062, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf5_10 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf5_10], 148.333, 0.620, 213.392, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 148.333, 0.400, 213.392, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf5_11 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf5_11], 152.440, 0.620, 213.568, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 152.440, 0.400, 213.568, 0.100, 0.400, false, {});
  stats.flowers++;
  if (heavy) {
  // g5 bed light 0 (stake, hood, glow lens)
  addCyl(M.steel, 146.400, 0.400, 211.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 146.400, 0.850, 211.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 146.400, 0.800, 211.400, 0.250, 0.180, 0.250);
  // g5 bed light 1 (stake, hood, glow lens)
  addCyl(M.steel, 153.600, 0.400, 211.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 153.600, 0.850, 211.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 153.600, 0.800, 211.400, 0.250, 0.180, 0.250);
  // g5 bed light 2 (stake, hood, glow lens)
  addCyl(M.steel, 146.400, 0.400, 216.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 146.400, 0.850, 216.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 146.400, 0.800, 216.600, 0.250, 0.180, 0.250);
  // g5 bed light 3 (stake, hood, glow lens)
  addCyl(M.steel, 153.600, 0.400, 216.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 153.600, 0.850, 216.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 153.600, 0.800, 216.600, 0.250, 0.180, 0.250);
  }
  if (heavy) {
  // ===== garden bed g6 at (160, 214) [heavy-only outer bed]
  addSurfaceBox(160.000, -0.200, 214.000, 8.000, 0.400, 6.000, 0.000, { kind: 'courtyard' });
  addBox(M.cobble, 160.000, -0.050, 214.000, 8.000, 0.300, 6.000, 0.000, false, {});
  // g6 stone edging (4 curbs + 4 corner piers + caps)
  addBox(M.marbleDark, 160.000, 0.200, 211.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 160.000, 0.200, 217.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 156.000, 0.200, 214.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marbleDark, 164.000, 0.200, 214.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marble, 156.000, 0.450, 211.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 156.000, 0.780, 211.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 164.000, 0.450, 211.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 164.000, 0.780, 211.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 156.000, 0.450, 217.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 156.000, 0.780, 217.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 164.000, 0.450, 217.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 164.000, 0.780, 217.000, 0.750, 0.250, 0.750);
  addBox(M.concrete, 160.000, 0.320, 214.000, 7.200, 0.250, 5.200, 0.000, false, {});
  stats.beds++;
  // g6 hedge row 0 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 160.000, 0.950, 212.400, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 160.000, 1.500, 212.400, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 156.800, 1.000, 212.400, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 163.200, 1.000, 212.400, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g6 hedge row 1 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 160.000, 0.950, 214.000, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 160.000, 1.500, 214.000, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 156.800, 1.000, 214.000, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 163.200, 1.000, 214.000, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g6 hedge row 2 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 160.000, 0.950, 215.600, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 160.000, 1.500, 215.600, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 156.800, 1.000, 215.600, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 163.200, 1.000, 215.600, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g6 topiary 0 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 158.000, 0.500, 214.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 158.000, 0.900, 214.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 158.000, 1.300, 214.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 158.000, 2.000, 214.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 158.000, 2.600, 214.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 158.000, 3.100, 214.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 158.000, 3.600, 214.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 158.500, 1.600, 214.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 158.500, 1.800, 214.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 158.500, 2.600, 214.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g6 topiary 1 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 162.000, 0.500, 214.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 162.000, 0.900, 214.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 162.000, 1.300, 214.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 162.000, 2.000, 214.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 162.000, 2.600, 214.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 162.000, 3.100, 214.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 162.000, 3.600, 214.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 162.500, 1.600, 214.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 162.500, 1.800, 214.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 162.500, 2.600, 214.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g6 trellis 0 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 161.900, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 163.700, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 162.800, 2.450, 216.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 162.000, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 162.400, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 162.800, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 163.200, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 163.600, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 162.800, 1.500, 216.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 162.300, 2.000, 216.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 163.300, 1.200, 216.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // g6 trellis 1 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 156.300, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 158.100, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 157.200, 2.450, 216.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 156.400, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 156.800, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 157.200, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 157.600, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 158.000, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 157.200, 1.500, 216.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 156.700, 2.000, 216.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 157.700, 1.200, 216.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // [heavy] g6 outer flower drift (12 seeded puffs)
  { const fmf6_0 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf6_0], 161.626, 0.620, 214.329, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 161.626, 0.400, 214.329, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf6_1 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf6_1], 158.392, 0.620, 215.148, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 158.392, 0.400, 215.148, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf6_2 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf6_2], 159.375, 0.620, 213.219, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 159.375, 0.400, 213.219, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf6_3 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf6_3], 161.886, 0.620, 215.543, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 161.886, 0.400, 215.543, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf6_4 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf6_4], 162.042, 0.620, 215.457, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 162.042, 0.400, 215.457, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf6_5 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf6_5], 159.386, 0.620, 212.628, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 159.386, 0.400, 212.628, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf6_6 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf6_6], 159.230, 0.620, 214.054, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 159.230, 0.400, 214.054, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf6_7 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf6_7], 161.018, 0.620, 215.407, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 161.018, 0.400, 215.407, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf6_8 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf6_8], 157.603, 0.620, 213.106, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 157.603, 0.400, 213.106, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf6_9 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf6_9], 162.318, 0.620, 214.353, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 162.318, 0.400, 214.353, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf6_10 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf6_10], 161.077, 0.620, 213.021, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 161.077, 0.400, 213.021, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf6_11 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf6_11], 161.175, 0.620, 212.154, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 161.175, 0.400, 212.154, 0.100, 0.400, false, {});
  stats.flowers++;
  if (heavy) {
  // g6 bed light 0 (stake, hood, glow lens)
  addCyl(M.steel, 156.400, 0.400, 211.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 156.400, 0.850, 211.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 156.400, 0.800, 211.400, 0.250, 0.180, 0.250);
  // g6 bed light 1 (stake, hood, glow lens)
  addCyl(M.steel, 163.600, 0.400, 211.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 163.600, 0.850, 211.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 163.600, 0.800, 211.400, 0.250, 0.180, 0.250);
  // g6 bed light 2 (stake, hood, glow lens)
  addCyl(M.steel, 156.400, 0.400, 216.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 156.400, 0.850, 216.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 156.400, 0.800, 216.600, 0.250, 0.180, 0.250);
  // g6 bed light 3 (stake, hood, glow lens)
  addCyl(M.steel, 163.600, 0.400, 216.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 163.600, 0.850, 216.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 163.600, 0.800, 216.600, 0.250, 0.180, 0.250);
  }
  }
  if (heavy) {
  // ===== garden bed g7 at (170, 214) [heavy-only outer bed]
  addSurfaceBox(170.000, -0.200, 214.000, 8.000, 0.400, 6.000, 0.000, { kind: 'courtyard' });
  addBox(M.cobble, 170.000, -0.050, 214.000, 8.000, 0.300, 6.000, 0.000, false, {});
  // g7 stone edging (4 curbs + 4 corner piers + caps)
  addBox(M.marbleDark, 170.000, 0.200, 211.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 170.000, 0.200, 217.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 166.000, 0.200, 214.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marbleDark, 174.000, 0.200, 214.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marble, 166.000, 0.450, 211.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 166.000, 0.780, 211.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 174.000, 0.450, 211.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 174.000, 0.780, 211.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 166.000, 0.450, 217.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 166.000, 0.780, 217.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 174.000, 0.450, 217.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 174.000, 0.780, 217.000, 0.750, 0.250, 0.750);
  addBox(M.concrete, 170.000, 0.320, 214.000, 7.200, 0.250, 5.200, 0.000, false, {});
  stats.beds++;
  // g7 hedge row 0 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 170.000, 0.950, 212.400, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 170.000, 1.500, 212.400, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 166.800, 1.000, 212.400, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 173.200, 1.000, 212.400, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g7 hedge row 1 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 170.000, 0.950, 214.000, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 170.000, 1.500, 214.000, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 166.800, 1.000, 214.000, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 173.200, 1.000, 214.000, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g7 hedge row 2 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 170.000, 0.950, 215.600, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 170.000, 1.500, 215.600, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 166.800, 1.000, 215.600, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 173.200, 1.000, 215.600, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g7 topiary 0 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 168.000, 0.500, 214.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 168.000, 0.900, 214.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 168.000, 1.300, 214.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 168.000, 2.000, 214.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 168.000, 2.600, 214.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 168.000, 3.100, 214.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 168.000, 3.600, 214.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 168.500, 1.600, 214.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 168.500, 1.800, 214.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 168.500, 2.600, 214.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g7 topiary 1 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 172.000, 0.500, 214.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 172.000, 0.900, 214.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 172.000, 1.300, 214.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 172.000, 2.000, 214.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 172.000, 2.600, 214.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 172.000, 3.100, 214.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 172.000, 3.600, 214.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 172.500, 1.600, 214.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 172.500, 1.800, 214.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 172.500, 2.600, 214.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g7 trellis 0 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 171.900, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 173.700, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 172.800, 2.450, 216.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 172.000, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 172.400, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 172.800, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 173.200, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 173.600, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 172.800, 1.500, 216.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 172.300, 2.000, 216.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 173.300, 1.200, 216.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // g7 trellis 1 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 166.300, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 168.100, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 167.200, 2.450, 216.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 166.400, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 166.800, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 167.200, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 167.600, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 168.000, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 167.200, 1.500, 216.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 166.700, 2.000, 216.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 167.700, 1.200, 216.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // [heavy] g7 outer flower drift (12 seeded puffs)
  { const fmf7_0 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf7_0], 172.016, 0.620, 213.061, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 172.016, 0.400, 213.061, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf7_1 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf7_1], 171.451, 0.620, 212.943, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 171.451, 0.400, 212.943, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf7_2 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf7_2], 169.634, 0.620, 215.759, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 169.634, 0.400, 215.759, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf7_3 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf7_3], 172.238, 0.620, 213.049, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 172.238, 0.400, 213.049, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf7_4 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf7_4], 167.348, 0.620, 214.782, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 167.348, 0.400, 214.782, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf7_5 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf7_5], 167.218, 0.620, 213.357, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 167.218, 0.400, 213.357, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf7_6 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf7_6], 168.272, 0.620, 212.799, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 168.272, 0.400, 212.799, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf7_7 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf7_7], 168.103, 0.620, 214.323, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 168.103, 0.400, 214.323, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf7_8 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf7_8], 171.589, 0.620, 212.908, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 171.589, 0.400, 212.908, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf7_9 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf7_9], 171.620, 0.620, 215.711, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 171.620, 0.400, 215.711, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf7_10 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf7_10], 168.015, 0.620, 212.200, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 168.015, 0.400, 212.200, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf7_11 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf7_11], 171.012, 0.620, 212.119, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 171.012, 0.400, 212.119, 0.100, 0.400, false, {});
  stats.flowers++;
  if (heavy) {
  // g7 bed light 0 (stake, hood, glow lens)
  addCyl(M.steel, 166.400, 0.400, 211.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 166.400, 0.850, 211.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 166.400, 0.800, 211.400, 0.250, 0.180, 0.250);
  // g7 bed light 1 (stake, hood, glow lens)
  addCyl(M.steel, 173.600, 0.400, 211.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 173.600, 0.850, 211.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 173.600, 0.800, 211.400, 0.250, 0.180, 0.250);
  // g7 bed light 2 (stake, hood, glow lens)
  addCyl(M.steel, 166.400, 0.400, 216.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 166.400, 0.850, 216.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 166.400, 0.800, 216.600, 0.250, 0.180, 0.250);
  // g7 bed light 3 (stake, hood, glow lens)
  addCyl(M.steel, 173.600, 0.400, 216.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 173.600, 0.850, 216.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 173.600, 0.800, 216.600, 0.250, 0.180, 0.250);
  }
  }
  if (heavy) {
  // ===== garden bed g8 at (180, 214) [heavy-only outer bed]
  addSurfaceBox(180.000, -0.200, 214.000, 8.000, 0.400, 6.000, 0.000, { kind: 'courtyard' });
  addBox(M.cobble, 180.000, -0.050, 214.000, 8.000, 0.300, 6.000, 0.000, false, {});
  // g8 stone edging (4 curbs + 4 corner piers + caps)
  addBox(M.marbleDark, 180.000, 0.200, 211.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 180.000, 0.200, 217.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 176.000, 0.200, 214.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marbleDark, 184.000, 0.200, 214.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marble, 176.000, 0.450, 211.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 176.000, 0.780, 211.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 184.000, 0.450, 211.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 184.000, 0.780, 211.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 176.000, 0.450, 217.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 176.000, 0.780, 217.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 184.000, 0.450, 217.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 184.000, 0.780, 217.000, 0.750, 0.250, 0.750);
  addBox(M.concrete, 180.000, 0.320, 214.000, 7.200, 0.250, 5.200, 0.000, false, {});
  stats.beds++;
  // g8 hedge row 0 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 180.000, 0.950, 212.400, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 180.000, 1.500, 212.400, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 176.800, 1.000, 212.400, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 183.200, 1.000, 212.400, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g8 hedge row 1 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 180.000, 0.950, 214.000, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 180.000, 1.500, 214.000, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 176.800, 1.000, 214.000, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 183.200, 1.000, 214.000, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g8 hedge row 2 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 180.000, 0.950, 215.600, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 180.000, 1.500, 215.600, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 176.800, 1.000, 215.600, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 183.200, 1.000, 215.600, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g8 topiary 0 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 178.000, 0.500, 214.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 178.000, 0.900, 214.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 178.000, 1.300, 214.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 178.000, 2.000, 214.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 178.000, 2.600, 214.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 178.000, 3.100, 214.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 178.000, 3.600, 214.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 178.500, 1.600, 214.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 178.500, 1.800, 214.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 178.500, 2.600, 214.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g8 topiary 1 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 182.000, 0.500, 214.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 182.000, 0.900, 214.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 182.000, 1.300, 214.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 182.000, 2.000, 214.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 182.000, 2.600, 214.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 182.000, 3.100, 214.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 182.000, 3.600, 214.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 182.500, 1.600, 214.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 182.500, 1.800, 214.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 182.500, 2.600, 214.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g8 trellis 0 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 181.900, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 183.700, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 182.800, 2.450, 216.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 182.000, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 182.400, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 182.800, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 183.200, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 183.600, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 182.800, 1.500, 216.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 182.300, 2.000, 216.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 183.300, 1.200, 216.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // g8 trellis 1 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 176.300, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 178.100, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 177.200, 2.450, 216.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 176.400, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 176.800, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 177.200, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 177.600, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 178.000, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 177.200, 1.500, 216.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 176.700, 2.000, 216.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 177.700, 1.200, 216.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // [heavy] g8 outer flower drift (12 seeded puffs)
  { const fmf8_0 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf8_0], 180.077, 0.620, 215.013, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 180.077, 0.400, 215.013, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf8_1 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf8_1], 180.511, 0.620, 212.350, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 180.511, 0.400, 212.350, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf8_2 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf8_2], 180.411, 0.620, 212.434, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 180.411, 0.400, 212.434, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf8_3 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf8_3], 178.776, 0.620, 215.691, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 178.776, 0.400, 215.691, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf8_4 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf8_4], 178.817, 0.620, 215.622, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 178.817, 0.400, 215.622, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf8_5 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf8_5], 178.742, 0.620, 215.169, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 178.742, 0.400, 215.169, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf8_6 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf8_6], 180.276, 0.620, 215.513, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 180.276, 0.400, 215.513, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf8_7 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf8_7], 180.859, 0.620, 214.841, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 180.859, 0.400, 214.841, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf8_8 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf8_8], 181.657, 0.620, 214.459, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 181.657, 0.400, 214.459, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf8_9 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf8_9], 178.193, 0.620, 213.181, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 178.193, 0.400, 213.181, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf8_10 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf8_10], 178.319, 0.620, 212.376, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 178.319, 0.400, 212.376, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf8_11 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf8_11], 179.347, 0.620, 213.624, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 179.347, 0.400, 213.624, 0.100, 0.400, false, {});
  stats.flowers++;
  if (heavy) {
  // g8 bed light 0 (stake, hood, glow lens)
  addCyl(M.steel, 176.400, 0.400, 211.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 176.400, 0.850, 211.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 176.400, 0.800, 211.400, 0.250, 0.180, 0.250);
  // g8 bed light 1 (stake, hood, glow lens)
  addCyl(M.steel, 183.600, 0.400, 211.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 183.600, 0.850, 211.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 183.600, 0.800, 211.400, 0.250, 0.180, 0.250);
  // g8 bed light 2 (stake, hood, glow lens)
  addCyl(M.steel, 176.400, 0.400, 216.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 176.400, 0.850, 216.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 176.400, 0.800, 216.600, 0.250, 0.180, 0.250);
  // g8 bed light 3 (stake, hood, glow lens)
  addCyl(M.steel, 183.600, 0.400, 216.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 183.600, 0.850, 216.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 183.600, 0.800, 216.600, 0.250, 0.180, 0.250);
  }
  }
  if (heavy) {
  // ===== garden bed g9 at (190, 214) [heavy-only outer bed]
  addSurfaceBox(190.000, -0.200, 214.000, 8.000, 0.400, 6.000, 0.000, { kind: 'courtyard' });
  addBox(M.cobble, 190.000, -0.050, 214.000, 8.000, 0.300, 6.000, 0.000, false, {});
  // g9 stone edging (4 curbs + 4 corner piers + caps)
  addBox(M.marbleDark, 190.000, 0.200, 211.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 190.000, 0.200, 217.000, 8.400, 0.400, 0.400, 0.000, false, {});
  addBox(M.marbleDark, 186.000, 0.200, 214.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marbleDark, 194.000, 0.200, 214.000, 0.400, 0.400, 6.400, 0.000, false, {});
  addBox(M.marble, 186.000, 0.450, 211.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 186.000, 0.780, 211.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 194.000, 0.450, 211.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 194.000, 0.780, 211.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 186.000, 0.450, 217.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 186.000, 0.780, 217.000, 0.750, 0.250, 0.750);
  addBox(M.marble, 194.000, 0.450, 217.000, 0.700, 0.500, 0.700, 0.000, false, {});
  addSphere(M.marble, 194.000, 0.780, 217.000, 0.750, 0.250, 0.750);
  addBox(M.concrete, 190.000, 0.320, 214.000, 7.200, 0.250, 5.200, 0.000, false, {});
  stats.beds++;
  // g9 hedge row 0 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 190.000, 0.950, 212.400, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 190.000, 1.500, 212.400, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 186.800, 1.000, 212.400, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 193.200, 1.000, 212.400, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g9 hedge row 1 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 190.000, 0.950, 214.000, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 190.000, 1.500, 214.000, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 186.800, 1.000, 214.000, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 193.200, 1.000, 214.000, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g9 hedge row 2 (clipped mass, top sheen, end caps)
  addBox(M.foliage, 190.000, 0.950, 215.600, 6.400, 1.000, 0.900, 0.000, false, {});
  addBox(M.foliage, 190.000, 1.500, 215.600, 6.000, 0.200, 0.700, 0.000, false, {});
  addSphere(M.foliage, 186.800, 1.000, 215.600, 0.900, 1.000, 0.900);
  addSphere(M.foliage, 193.200, 1.000, 215.600, 0.900, 1.000, 0.900);
  stats.hedges++;
  // g9 topiary 0 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 188.000, 0.500, 214.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 188.000, 0.900, 214.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 188.000, 1.300, 214.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 188.000, 2.000, 214.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 188.000, 2.600, 214.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 188.000, 3.100, 214.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 188.000, 3.600, 214.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 188.500, 1.600, 214.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 188.500, 1.800, 214.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 188.500, 2.600, 214.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g9 topiary 1 (pot, soil, trunk, cone tiers, ball crown, bamboo stake, tie bands)
  addCyl(M.brickNeo, 192.000, 0.500, 214.000, 1.200, 0.800, false, {});
  addCyl(M.concrete, 192.000, 0.900, 214.000, 1.000, 0.120, false, {});
  addCyl(M.trunk, 192.000, 1.300, 214.000, 0.220, 0.900, false, {});
  addCyl(M.foliage, 192.000, 2.000, 214.000, 1.100, 0.800, false, {});
  addCyl(M.foliage, 192.000, 2.600, 214.000, 0.850, 0.700, false, {});
  addCyl(M.foliage, 192.000, 3.100, 214.000, 0.600, 0.600, false, {});
  addSphere(M.foliage, 192.000, 3.600, 214.000, 0.650, 0.650, 0.650);
  addCyl(M.trunk, 192.500, 1.600, 214.000, 0.080, 2.400, false, {});
  addCyl(M.steel, 192.500, 1.800, 214.000, 0.120, 0.100, false, {});
  addCyl(M.steel, 192.500, 2.600, 214.000, 0.120, 0.100, false, {});
  stats.topiary++;
  // g9 trellis 0 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 191.900, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 193.700, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 192.800, 2.450, 216.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 192.000, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 192.400, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 192.800, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 193.200, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 193.600, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 192.800, 1.500, 216.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 192.300, 2.000, 216.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 193.300, 1.200, 216.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // g9 trellis 1 (posts, top beam, 5 lattice bars, climber mass, blossom puffs)
  addBox(M.trunk, 186.300, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 188.100, 1.200, 216.200, 0.180, 2.400, 0.180, 0.000, false, {});
  addBox(M.trunk, 187.200, 2.450, 216.200, 2.200, 0.180, 0.180, 0.000, false, {});
  addBox(M.trunk, 186.400, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 186.800, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 187.200, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 187.600, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addBox(M.trunk, 188.000, 1.400, 216.200, 0.080, 1.800, 0.080, 0.000, false, {});
  addSphere(M.foliage, 187.200, 1.500, 216.200, 1.800, 1.600, 0.700);
  addSphere(M.blossom, 186.700, 2.000, 216.200, 0.700, 0.600, 0.600);
  addSphere(M.blossom, 187.700, 1.200, 216.200, 0.700, 0.600, 0.600);
  stats.trellis++;
  // [heavy] g9 outer flower drift (12 seeded puffs)
  { const fmf9_0 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf9_0], 191.349, 0.620, 214.960, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 191.349, 0.400, 214.960, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf9_1 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf9_1], 188.677, 0.620, 212.340, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 188.677, 0.400, 212.340, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf9_2 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf9_2], 187.632, 0.620, 212.522, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 187.632, 0.400, 212.522, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf9_3 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf9_3], 190.782, 0.620, 214.286, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 190.782, 0.400, 214.286, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf9_4 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf9_4], 192.485, 0.620, 215.031, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 192.485, 0.400, 215.031, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf9_5 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf9_5], 187.712, 0.620, 213.609, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 187.712, 0.400, 213.609, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf9_6 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf9_6], 192.069, 0.620, 213.891, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 192.069, 0.400, 213.891, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf9_7 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf9_7], 192.886, 0.620, 215.461, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 192.886, 0.400, 215.461, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf9_8 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf9_8], 188.301, 0.620, 214.054, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 188.301, 0.400, 214.054, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf9_9 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf9_9], 191.178, 0.620, 213.282, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 191.178, 0.400, 213.282, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf9_10 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf9_10], 188.483, 0.620, 212.997, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 188.483, 0.400, 212.997, 0.100, 0.400, false, {});
  stats.flowers++;
  { const fmf9_11 = R() < 0.5 ? 'blossom' : 'neonPink';
  addSphere(M[fmf9_11], 190.141, 0.620, 212.621, 0.420, 0.380, 0.420); }
  addCyl(M.trunk, 190.141, 0.400, 212.621, 0.100, 0.400, false, {});
  stats.flowers++;
  if (heavy) {
  // g9 bed light 0 (stake, hood, glow lens)
  addCyl(M.steel, 186.400, 0.400, 211.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 186.400, 0.850, 211.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 186.400, 0.800, 211.400, 0.250, 0.180, 0.250);
  // g9 bed light 1 (stake, hood, glow lens)
  addCyl(M.steel, 193.600, 0.400, 211.400, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 193.600, 0.850, 211.400, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 193.600, 0.800, 211.400, 0.250, 0.180, 0.250);
  // g9 bed light 2 (stake, hood, glow lens)
  addCyl(M.steel, 186.400, 0.400, 216.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 186.400, 0.850, 216.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 186.400, 0.800, 216.600, 0.250, 0.180, 0.250);
  // g9 bed light 3 (stake, hood, glow lens)
  addCyl(M.steel, 193.600, 0.400, 216.600, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 193.600, 0.850, 216.600, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 193.600, 0.800, 216.600, 0.250, 0.180, 0.250);
  }
  }
  // ---- MODULE 6: chess grove (pedestals, inlaid boards, rims, stools, rules boards, piece ledges) ----
  // ===== chess table t0 at (224.000, 208.000) =====
  addSurfaceBox(224.000, -0.200, 208.000, 4.600, 0.400, 4.600, 0.000, { kind: 'courtyard' });
  addBox(M.cobble, 224.000, -0.050, 208.000, 4.600, 0.300, 4.600, 0.000, false, {});
  // t0 pedestal (footing, drum, collar, table slab, apron, rim, corner bosses)
  addBox(M.concrete, 224.000, 0.150, 208.000, 2.600, 0.300, 2.600, 0.000, false, {});
  addCyl(M.marbleDark, 224.000, 0.600, 208.000, 1.400, 0.700, false, {});
  addCyl(M.marble, 224.000, 1.000, 208.000, 1.600, 0.140, false, {});
  addBox(M.marble, 224.000, 1.150, 208.000, 3.400, 0.300, 3.400, 0.000, true, { kind: 'table' });
  addBox(M.marbleDark, 224.000, 0.950, 208.000, 3.000, 0.120, 3.000, 0.000, false, {});
  // t0 rim rails + corner bosses
  addBox(M.marbleDark, 224.000, 1.360, 206.300, 3.600, 0.140, 0.180, 0.000, false, {});
  addBox(M.marbleDark, 224.000, 1.360, 209.700, 3.600, 0.140, 0.180, 0.000, false, {});
  addBox(M.marbleDark, 222.300, 1.360, 208.000, 0.180, 0.140, 3.600, 0.000, false, {});
  addBox(M.marbleDark, 225.700, 1.360, 208.000, 0.180, 0.140, 3.600, 0.000, false, {});
  addSphere(M.marbleDark, 222.300, 1.450, 206.300, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 225.700, 1.450, 206.300, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 222.300, 1.450, 209.700, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 225.700, 1.450, 209.700, 0.300, 0.250, 0.300);
  // t0 square r0c0 (light inlay, beveled edge)
  addBox(M.marble, 222.600, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r0c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.000, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r0c2 (light inlay, beveled edge)
  addBox(M.marble, 223.400, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r0c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.800, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r0c4 (light inlay, beveled edge)
  addBox(M.marble, 224.200, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r0c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 224.600, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r0c6 (light inlay, beveled edge)
  addBox(M.marble, 225.000, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r0c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 225.400, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r1c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 222.600, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r1c1 (light inlay, beveled edge)
  addBox(M.marble, 223.000, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r1c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.400, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r1c3 (light inlay, beveled edge)
  addBox(M.marble, 223.800, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r1c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 224.200, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r1c5 (light inlay, beveled edge)
  addBox(M.marble, 224.600, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r1c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 225.000, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r1c7 (light inlay, beveled edge)
  addBox(M.marble, 225.400, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r2c0 (light inlay, beveled edge)
  addBox(M.marble, 222.600, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r2c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.000, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r2c2 (light inlay, beveled edge)
  addBox(M.marble, 223.400, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r2c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.800, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r2c4 (light inlay, beveled edge)
  addBox(M.marble, 224.200, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r2c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 224.600, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r2c6 (light inlay, beveled edge)
  addBox(M.marble, 225.000, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r2c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 225.400, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r3c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 222.600, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r3c1 (light inlay, beveled edge)
  addBox(M.marble, 223.000, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r3c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.400, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r3c3 (light inlay, beveled edge)
  addBox(M.marble, 223.800, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r3c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 224.200, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r3c5 (light inlay, beveled edge)
  addBox(M.marble, 224.600, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r3c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 225.000, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r3c7 (light inlay, beveled edge)
  addBox(M.marble, 225.400, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r4c0 (light inlay, beveled edge)
  addBox(M.marble, 222.600, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r4c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.000, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r4c2 (light inlay, beveled edge)
  addBox(M.marble, 223.400, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r4c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.800, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r4c4 (light inlay, beveled edge)
  addBox(M.marble, 224.200, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r4c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 224.600, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r4c6 (light inlay, beveled edge)
  addBox(M.marble, 225.000, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r4c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 225.400, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r5c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 222.600, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r5c1 (light inlay, beveled edge)
  addBox(M.marble, 223.000, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r5c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.400, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r5c3 (light inlay, beveled edge)
  addBox(M.marble, 223.800, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r5c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 224.200, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r5c5 (light inlay, beveled edge)
  addBox(M.marble, 224.600, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r5c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 225.000, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r5c7 (light inlay, beveled edge)
  addBox(M.marble, 225.400, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r6c0 (light inlay, beveled edge)
  addBox(M.marble, 222.600, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r6c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.000, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r6c2 (light inlay, beveled edge)
  addBox(M.marble, 223.400, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r6c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.800, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r6c4 (light inlay, beveled edge)
  addBox(M.marble, 224.200, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r6c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 224.600, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r6c6 (light inlay, beveled edge)
  addBox(M.marble, 225.000, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r6c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 225.400, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r7c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 222.600, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r7c1 (light inlay, beveled edge)
  addBox(M.marble, 223.000, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r7c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.400, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r7c3 (light inlay, beveled edge)
  addBox(M.marble, 223.800, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r7c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 224.200, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r7c5 (light inlay, beveled edge)
  addBox(M.marble, 224.600, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r7c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 225.000, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t0 square r7c7 (light inlay, beveled edge)
  addBox(M.marble, 225.400, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  addBox(M.neonGold, 222.600, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 222.600, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 222.250, 1.330, 206.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.750, 1.330, 206.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 223.000, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 223.000, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 222.250, 1.330, 207.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.750, 1.330, 207.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 223.400, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 223.400, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 222.250, 1.330, 207.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.750, 1.330, 207.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 223.800, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 223.800, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 222.250, 1.330, 207.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.750, 1.330, 207.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 224.200, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 224.200, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 222.250, 1.330, 208.200, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.750, 1.330, 208.200, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 224.600, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 224.600, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 222.250, 1.330, 208.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.750, 1.330, 208.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.000, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 225.000, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 222.250, 1.330, 209.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.750, 1.330, 209.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.400, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 225.400, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 222.250, 1.330, 209.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.750, 1.330, 209.400, 0.120, 0.050, 0.200, 0.000, false, {});
  // t0 captured-piece ledges (side shelves + felt strips)
  addBox(M.marble, 221.900, 1.000, 208.000, 0.500, 0.120, 3.000, 0.000, false, {});
  addBox(M.marble, 226.100, 1.000, 208.000, 0.500, 0.120, 3.000, 0.000, false, {});
  addBox(M.asphalt, 221.900, 1.080, 208.000, 0.400, 0.040, 2.800, 0.000, false, {});
  addBox(M.asphalt, 226.100, 1.080, 208.000, 0.400, 0.040, 2.800, 0.000, false, {});
  // t0 stool 0 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 221.100, 0.100, 206.900, 0.900, 0.100, false, {});
  addCyl(M.steel, 221.100, 0.450, 206.900, 0.240, 0.700, false, {});
  addCyl(M.steel, 221.100, 0.750, 206.900, 0.340, 0.120, false, {});
  addCyl(M.trunk, 221.100, 0.950, 206.900, 0.900, 0.220, false, {});
  addCyl(M.steel, 221.100, 1.200, 206.900, 0.100, 0.500, false, {});
  stats.stools++;
  // t0 stool 1 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 226.900, 0.100, 206.900, 0.900, 0.100, false, {});
  addCyl(M.steel, 226.900, 0.450, 206.900, 0.240, 0.700, false, {});
  addCyl(M.steel, 226.900, 0.750, 206.900, 0.340, 0.120, false, {});
  addCyl(M.trunk, 226.900, 0.950, 206.900, 0.900, 0.220, false, {});
  addCyl(M.steel, 226.900, 1.200, 206.900, 0.100, 0.500, false, {});
  stats.stools++;
  // t0 stool 2 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 221.100, 0.100, 209.100, 0.900, 0.100, false, {});
  addCyl(M.steel, 221.100, 0.450, 209.100, 0.240, 0.700, false, {});
  addCyl(M.steel, 221.100, 0.750, 209.100, 0.340, 0.120, false, {});
  addCyl(M.trunk, 221.100, 0.950, 209.100, 0.900, 0.220, false, {});
  addCyl(M.steel, 221.100, 1.200, 209.100, 0.100, 0.500, false, {});
  stats.stools++;
  // t0 stool 3 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 226.900, 0.100, 209.100, 0.900, 0.100, false, {});
  addCyl(M.steel, 226.900, 0.450, 209.100, 0.240, 0.700, false, {});
  addCyl(M.steel, 226.900, 0.750, 209.100, 0.340, 0.120, false, {});
  addCyl(M.trunk, 226.900, 0.950, 209.100, 0.900, 0.220, false, {});
  addCyl(M.steel, 226.900, 1.200, 209.100, 0.100, 0.500, false, {});
  stats.stools++;
  // t0 rules board (posts, framed cabinet, glazing cross, header strip, kick plate)
  addBox(M.steel, 223.100, 1.000, 210.600, 0.140, 2.000, 0.140, 0.000, false, {});
  addBox(M.steel, 224.900, 1.000, 210.600, 0.140, 2.000, 0.140, 0.000, false, {});
  addBox(M.marbleDark, 224.000, 1.800, 210.600, 2.200, 1.100, 0.180, 0.000, false, {});
  addBox(M.glassDark, 224.000, 1.800, 210.700, 2.000, 0.900, 0.040, 0.000, false, {});
  addBox(M.steel, 224.000, 1.800, 210.710, 0.070, 0.900, 0.050, 0.000, false, {});
  addBox(M.steel, 224.000, 1.800, 210.710, 2.000, 0.070, 0.050, 0.000, false, {});
  addBox(M.neonCyan, 224.000, 2.450, 210.600, 2.200, 0.220, 0.200, 0.000, false, {});
  addBox(M.concrete, 224.000, 0.120, 210.600, 2.400, 0.240, 0.500, 0.000, false, {});
  stats.signs++;
  stats.tables++;
  addAABBCollider(224.000, 1.000, 208.000, 3.400, 2.000, 3.400, { kind: 'table' });
  stats.colliders++; // t0 collider
  // ===== chess table t1 at (229.400, 208.000) =====
  addSurfaceBox(229.400, -0.200, 208.000, 4.600, 0.400, 4.600, 0.000, { kind: 'courtyard' });
  addBox(M.cobble, 229.400, -0.050, 208.000, 4.600, 0.300, 4.600, 0.000, false, {});
  // t1 pedestal (footing, drum, collar, table slab, apron, rim, corner bosses)
  addBox(M.concrete, 229.400, 0.150, 208.000, 2.600, 0.300, 2.600, 0.000, false, {});
  addCyl(M.marbleDark, 229.400, 0.600, 208.000, 1.400, 0.700, false, {});
  addCyl(M.marble, 229.400, 1.000, 208.000, 1.600, 0.140, false, {});
  addBox(M.marble, 229.400, 1.150, 208.000, 3.400, 0.300, 3.400, 0.000, true, { kind: 'table' });
  addBox(M.marbleDark, 229.400, 0.950, 208.000, 3.000, 0.120, 3.000, 0.000, false, {});
  // t1 rim rails + corner bosses
  addBox(M.marbleDark, 229.400, 1.360, 206.300, 3.600, 0.140, 0.180, 0.000, false, {});
  addBox(M.marbleDark, 229.400, 1.360, 209.700, 3.600, 0.140, 0.180, 0.000, false, {});
  addBox(M.marbleDark, 227.700, 1.360, 208.000, 0.180, 0.140, 3.600, 0.000, false, {});
  addBox(M.marbleDark, 231.100, 1.360, 208.000, 0.180, 0.140, 3.600, 0.000, false, {});
  addSphere(M.marbleDark, 227.700, 1.450, 206.300, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 231.100, 1.450, 206.300, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 227.700, 1.450, 209.700, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 231.100, 1.450, 209.700, 0.300, 0.250, 0.300);
  // t1 square r0c0 (light inlay, beveled edge)
  addBox(M.marble, 228.000, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r0c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.400, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r0c2 (light inlay, beveled edge)
  addBox(M.marble, 228.800, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r0c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 229.200, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r0c4 (light inlay, beveled edge)
  addBox(M.marble, 229.600, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r0c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.000, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r0c6 (light inlay, beveled edge)
  addBox(M.marble, 230.400, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r0c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.800, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r1c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.000, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r1c1 (light inlay, beveled edge)
  addBox(M.marble, 228.400, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r1c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.800, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r1c3 (light inlay, beveled edge)
  addBox(M.marble, 229.200, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r1c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 229.600, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r1c5 (light inlay, beveled edge)
  addBox(M.marble, 230.000, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r1c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.400, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r1c7 (light inlay, beveled edge)
  addBox(M.marble, 230.800, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r2c0 (light inlay, beveled edge)
  addBox(M.marble, 228.000, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r2c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.400, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r2c2 (light inlay, beveled edge)
  addBox(M.marble, 228.800, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r2c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 229.200, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r2c4 (light inlay, beveled edge)
  addBox(M.marble, 229.600, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r2c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.000, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r2c6 (light inlay, beveled edge)
  addBox(M.marble, 230.400, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r2c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.800, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r3c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.000, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r3c1 (light inlay, beveled edge)
  addBox(M.marble, 228.400, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r3c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.800, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r3c3 (light inlay, beveled edge)
  addBox(M.marble, 229.200, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r3c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 229.600, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r3c5 (light inlay, beveled edge)
  addBox(M.marble, 230.000, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r3c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.400, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r3c7 (light inlay, beveled edge)
  addBox(M.marble, 230.800, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r4c0 (light inlay, beveled edge)
  addBox(M.marble, 228.000, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r4c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.400, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r4c2 (light inlay, beveled edge)
  addBox(M.marble, 228.800, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r4c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 229.200, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r4c4 (light inlay, beveled edge)
  addBox(M.marble, 229.600, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r4c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.000, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r4c6 (light inlay, beveled edge)
  addBox(M.marble, 230.400, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r4c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.800, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r5c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.000, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r5c1 (light inlay, beveled edge)
  addBox(M.marble, 228.400, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r5c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.800, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r5c3 (light inlay, beveled edge)
  addBox(M.marble, 229.200, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r5c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 229.600, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r5c5 (light inlay, beveled edge)
  addBox(M.marble, 230.000, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r5c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.400, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r5c7 (light inlay, beveled edge)
  addBox(M.marble, 230.800, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r6c0 (light inlay, beveled edge)
  addBox(M.marble, 228.000, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r6c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.400, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r6c2 (light inlay, beveled edge)
  addBox(M.marble, 228.800, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r6c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 229.200, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r6c4 (light inlay, beveled edge)
  addBox(M.marble, 229.600, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r6c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.000, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r6c6 (light inlay, beveled edge)
  addBox(M.marble, 230.400, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r6c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.800, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r7c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.000, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r7c1 (light inlay, beveled edge)
  addBox(M.marble, 228.400, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r7c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.800, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r7c3 (light inlay, beveled edge)
  addBox(M.marble, 229.200, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r7c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 229.600, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r7c5 (light inlay, beveled edge)
  addBox(M.marble, 230.000, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r7c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.400, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t1 square r7c7 (light inlay, beveled edge)
  addBox(M.marble, 230.800, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  addBox(M.neonGold, 228.000, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 228.000, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 227.650, 1.330, 206.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 231.150, 1.330, 206.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 228.400, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 228.400, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 227.650, 1.330, 207.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 231.150, 1.330, 207.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 228.800, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 228.800, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 227.650, 1.330, 207.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 231.150, 1.330, 207.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 229.200, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 229.200, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 227.650, 1.330, 207.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 231.150, 1.330, 207.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 229.600, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 229.600, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 227.650, 1.330, 208.200, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 231.150, 1.330, 208.200, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 230.000, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 230.000, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 227.650, 1.330, 208.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 231.150, 1.330, 208.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 230.400, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 230.400, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 227.650, 1.330, 209.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 231.150, 1.330, 209.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 230.800, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 230.800, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 227.650, 1.330, 209.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 231.150, 1.330, 209.400, 0.120, 0.050, 0.200, 0.000, false, {});
  // t1 captured-piece ledges (side shelves + felt strips)
  addBox(M.marble, 227.300, 1.000, 208.000, 0.500, 0.120, 3.000, 0.000, false, {});
  addBox(M.marble, 231.500, 1.000, 208.000, 0.500, 0.120, 3.000, 0.000, false, {});
  addBox(M.asphalt, 227.300, 1.080, 208.000, 0.400, 0.040, 2.800, 0.000, false, {});
  addBox(M.asphalt, 231.500, 1.080, 208.000, 0.400, 0.040, 2.800, 0.000, false, {});
  // t1 stool 0 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 226.500, 0.100, 206.900, 0.900, 0.100, false, {});
  addCyl(M.steel, 226.500, 0.450, 206.900, 0.240, 0.700, false, {});
  addCyl(M.steel, 226.500, 0.750, 206.900, 0.340, 0.120, false, {});
  addCyl(M.trunk, 226.500, 0.950, 206.900, 0.900, 0.220, false, {});
  addCyl(M.steel, 226.500, 1.200, 206.900, 0.100, 0.500, false, {});
  stats.stools++;
  // t1 stool 1 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 232.300, 0.100, 206.900, 0.900, 0.100, false, {});
  addCyl(M.steel, 232.300, 0.450, 206.900, 0.240, 0.700, false, {});
  addCyl(M.steel, 232.300, 0.750, 206.900, 0.340, 0.120, false, {});
  addCyl(M.trunk, 232.300, 0.950, 206.900, 0.900, 0.220, false, {});
  addCyl(M.steel, 232.300, 1.200, 206.900, 0.100, 0.500, false, {});
  stats.stools++;
  // t1 stool 2 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 226.500, 0.100, 209.100, 0.900, 0.100, false, {});
  addCyl(M.steel, 226.500, 0.450, 209.100, 0.240, 0.700, false, {});
  addCyl(M.steel, 226.500, 0.750, 209.100, 0.340, 0.120, false, {});
  addCyl(M.trunk, 226.500, 0.950, 209.100, 0.900, 0.220, false, {});
  addCyl(M.steel, 226.500, 1.200, 209.100, 0.100, 0.500, false, {});
  stats.stools++;
  // t1 stool 3 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 232.300, 0.100, 209.100, 0.900, 0.100, false, {});
  addCyl(M.steel, 232.300, 0.450, 209.100, 0.240, 0.700, false, {});
  addCyl(M.steel, 232.300, 0.750, 209.100, 0.340, 0.120, false, {});
  addCyl(M.trunk, 232.300, 0.950, 209.100, 0.900, 0.220, false, {});
  addCyl(M.steel, 232.300, 1.200, 209.100, 0.100, 0.500, false, {});
  stats.stools++;
  // t1 rules board (posts, framed cabinet, glazing cross, header strip, kick plate)
  addBox(M.steel, 228.500, 1.000, 210.600, 0.140, 2.000, 0.140, 0.000, false, {});
  addBox(M.steel, 230.300, 1.000, 210.600, 0.140, 2.000, 0.140, 0.000, false, {});
  addBox(M.marbleDark, 229.400, 1.800, 210.600, 2.200, 1.100, 0.180, 0.000, false, {});
  addBox(M.glassDark, 229.400, 1.800, 210.700, 2.000, 0.900, 0.040, 0.000, false, {});
  addBox(M.steel, 229.400, 1.800, 210.710, 0.070, 0.900, 0.050, 0.000, false, {});
  addBox(M.steel, 229.400, 1.800, 210.710, 2.000, 0.070, 0.050, 0.000, false, {});
  addBox(M.neonCyan, 229.400, 2.450, 210.600, 2.200, 0.220, 0.200, 0.000, false, {});
  addBox(M.concrete, 229.400, 0.120, 210.600, 2.400, 0.240, 0.500, 0.000, false, {});
  stats.signs++;
  stats.tables++;
  addAABBCollider(229.400, 1.000, 208.000, 3.400, 2.000, 3.400, { kind: 'table' });
  stats.colliders++; // t1 collider
  // ===== chess table t2 at (234.800, 208.000) =====
  addSurfaceBox(234.800, -0.200, 208.000, 4.600, 0.400, 4.600, 0.000, { kind: 'courtyard' });
  addBox(M.cobble, 234.800, -0.050, 208.000, 4.600, 0.300, 4.600, 0.000, false, {});
  // t2 pedestal (footing, drum, collar, table slab, apron, rim, corner bosses)
  addBox(M.concrete, 234.800, 0.150, 208.000, 2.600, 0.300, 2.600, 0.000, false, {});
  addCyl(M.marbleDark, 234.800, 0.600, 208.000, 1.400, 0.700, false, {});
  addCyl(M.marble, 234.800, 1.000, 208.000, 1.600, 0.140, false, {});
  addBox(M.marble, 234.800, 1.150, 208.000, 3.400, 0.300, 3.400, 0.000, true, { kind: 'table' });
  addBox(M.marbleDark, 234.800, 0.950, 208.000, 3.000, 0.120, 3.000, 0.000, false, {});
  // t2 rim rails + corner bosses
  addBox(M.marbleDark, 234.800, 1.360, 206.300, 3.600, 0.140, 0.180, 0.000, false, {});
  addBox(M.marbleDark, 234.800, 1.360, 209.700, 3.600, 0.140, 0.180, 0.000, false, {});
  addBox(M.marbleDark, 233.100, 1.360, 208.000, 0.180, 0.140, 3.600, 0.000, false, {});
  addBox(M.marbleDark, 236.500, 1.360, 208.000, 0.180, 0.140, 3.600, 0.000, false, {});
  addSphere(M.marbleDark, 233.100, 1.450, 206.300, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 236.500, 1.450, 206.300, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 233.100, 1.450, 209.700, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 236.500, 1.450, 209.700, 0.300, 0.250, 0.300);
  // t2 square r0c0 (light inlay, beveled edge)
  addBox(M.marble, 233.400, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r0c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 233.800, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r0c2 (light inlay, beveled edge)
  addBox(M.marble, 234.200, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r0c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 234.600, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r0c4 (light inlay, beveled edge)
  addBox(M.marble, 235.000, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r0c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.400, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r0c6 (light inlay, beveled edge)
  addBox(M.marble, 235.800, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r0c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 236.200, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r1c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 233.400, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r1c1 (light inlay, beveled edge)
  addBox(M.marble, 233.800, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r1c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 234.200, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r1c3 (light inlay, beveled edge)
  addBox(M.marble, 234.600, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r1c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.000, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r1c5 (light inlay, beveled edge)
  addBox(M.marble, 235.400, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r1c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.800, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r1c7 (light inlay, beveled edge)
  addBox(M.marble, 236.200, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r2c0 (light inlay, beveled edge)
  addBox(M.marble, 233.400, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r2c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 233.800, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r2c2 (light inlay, beveled edge)
  addBox(M.marble, 234.200, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r2c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 234.600, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r2c4 (light inlay, beveled edge)
  addBox(M.marble, 235.000, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r2c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.400, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r2c6 (light inlay, beveled edge)
  addBox(M.marble, 235.800, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r2c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 236.200, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r3c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 233.400, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r3c1 (light inlay, beveled edge)
  addBox(M.marble, 233.800, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r3c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 234.200, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r3c3 (light inlay, beveled edge)
  addBox(M.marble, 234.600, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r3c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.000, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r3c5 (light inlay, beveled edge)
  addBox(M.marble, 235.400, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r3c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.800, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r3c7 (light inlay, beveled edge)
  addBox(M.marble, 236.200, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r4c0 (light inlay, beveled edge)
  addBox(M.marble, 233.400, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r4c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 233.800, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r4c2 (light inlay, beveled edge)
  addBox(M.marble, 234.200, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r4c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 234.600, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r4c4 (light inlay, beveled edge)
  addBox(M.marble, 235.000, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r4c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.400, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r4c6 (light inlay, beveled edge)
  addBox(M.marble, 235.800, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r4c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 236.200, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r5c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 233.400, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r5c1 (light inlay, beveled edge)
  addBox(M.marble, 233.800, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r5c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 234.200, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r5c3 (light inlay, beveled edge)
  addBox(M.marble, 234.600, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r5c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.000, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r5c5 (light inlay, beveled edge)
  addBox(M.marble, 235.400, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r5c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.800, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r5c7 (light inlay, beveled edge)
  addBox(M.marble, 236.200, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r6c0 (light inlay, beveled edge)
  addBox(M.marble, 233.400, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r6c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 233.800, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r6c2 (light inlay, beveled edge)
  addBox(M.marble, 234.200, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r6c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 234.600, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r6c4 (light inlay, beveled edge)
  addBox(M.marble, 235.000, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r6c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.400, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r6c6 (light inlay, beveled edge)
  addBox(M.marble, 235.800, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r6c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 236.200, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r7c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 233.400, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r7c1 (light inlay, beveled edge)
  addBox(M.marble, 233.800, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r7c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 234.200, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r7c3 (light inlay, beveled edge)
  addBox(M.marble, 234.600, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r7c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.000, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r7c5 (light inlay, beveled edge)
  addBox(M.marble, 235.400, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r7c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.800, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t2 square r7c7 (light inlay, beveled edge)
  addBox(M.marble, 236.200, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  addBox(M.neonGold, 233.400, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.400, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.050, 1.330, 206.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 236.550, 1.330, 206.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 233.800, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.800, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.050, 1.330, 207.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 236.550, 1.330, 207.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 234.200, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 234.200, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.050, 1.330, 207.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 236.550, 1.330, 207.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 234.600, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 234.600, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.050, 1.330, 207.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 236.550, 1.330, 207.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 235.000, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 235.000, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.050, 1.330, 208.200, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 236.550, 1.330, 208.200, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 235.400, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 235.400, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.050, 1.330, 208.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 236.550, 1.330, 208.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 235.800, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 235.800, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.050, 1.330, 209.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 236.550, 1.330, 209.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 236.200, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 236.200, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.050, 1.330, 209.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 236.550, 1.330, 209.400, 0.120, 0.050, 0.200, 0.000, false, {});
  // t2 captured-piece ledges (side shelves + felt strips)
  addBox(M.marble, 232.700, 1.000, 208.000, 0.500, 0.120, 3.000, 0.000, false, {});
  addBox(M.marble, 236.900, 1.000, 208.000, 0.500, 0.120, 3.000, 0.000, false, {});
  addBox(M.asphalt, 232.700, 1.080, 208.000, 0.400, 0.040, 2.800, 0.000, false, {});
  addBox(M.asphalt, 236.900, 1.080, 208.000, 0.400, 0.040, 2.800, 0.000, false, {});
  // t2 stool 0 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 231.900, 0.100, 206.900, 0.900, 0.100, false, {});
  addCyl(M.steel, 231.900, 0.450, 206.900, 0.240, 0.700, false, {});
  addCyl(M.steel, 231.900, 0.750, 206.900, 0.340, 0.120, false, {});
  addCyl(M.trunk, 231.900, 0.950, 206.900, 0.900, 0.220, false, {});
  addCyl(M.steel, 231.900, 1.200, 206.900, 0.100, 0.500, false, {});
  stats.stools++;
  // t2 stool 1 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 237.700, 0.100, 206.900, 0.900, 0.100, false, {});
  addCyl(M.steel, 237.700, 0.450, 206.900, 0.240, 0.700, false, {});
  addCyl(M.steel, 237.700, 0.750, 206.900, 0.340, 0.120, false, {});
  addCyl(M.trunk, 237.700, 0.950, 206.900, 0.900, 0.220, false, {});
  addCyl(M.steel, 237.700, 1.200, 206.900, 0.100, 0.500, false, {});
  stats.stools++;
  // t2 stool 2 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 231.900, 0.100, 209.100, 0.900, 0.100, false, {});
  addCyl(M.steel, 231.900, 0.450, 209.100, 0.240, 0.700, false, {});
  addCyl(M.steel, 231.900, 0.750, 209.100, 0.340, 0.120, false, {});
  addCyl(M.trunk, 231.900, 0.950, 209.100, 0.900, 0.220, false, {});
  addCyl(M.steel, 231.900, 1.200, 209.100, 0.100, 0.500, false, {});
  stats.stools++;
  // t2 stool 3 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 237.700, 0.100, 209.100, 0.900, 0.100, false, {});
  addCyl(M.steel, 237.700, 0.450, 209.100, 0.240, 0.700, false, {});
  addCyl(M.steel, 237.700, 0.750, 209.100, 0.340, 0.120, false, {});
  addCyl(M.trunk, 237.700, 0.950, 209.100, 0.900, 0.220, false, {});
  addCyl(M.steel, 237.700, 1.200, 209.100, 0.100, 0.500, false, {});
  stats.stools++;
  // t2 rules board (posts, framed cabinet, glazing cross, header strip, kick plate)
  addBox(M.steel, 233.900, 1.000, 210.600, 0.140, 2.000, 0.140, 0.000, false, {});
  addBox(M.steel, 235.700, 1.000, 210.600, 0.140, 2.000, 0.140, 0.000, false, {});
  addBox(M.marbleDark, 234.800, 1.800, 210.600, 2.200, 1.100, 0.180, 0.000, false, {});
  addBox(M.glassDark, 234.800, 1.800, 210.700, 2.000, 0.900, 0.040, 0.000, false, {});
  addBox(M.steel, 234.800, 1.800, 210.710, 0.070, 0.900, 0.050, 0.000, false, {});
  addBox(M.steel, 234.800, 1.800, 210.710, 2.000, 0.070, 0.050, 0.000, false, {});
  addBox(M.neonCyan, 234.800, 2.450, 210.600, 2.200, 0.220, 0.200, 0.000, false, {});
  addBox(M.concrete, 234.800, 0.120, 210.600, 2.400, 0.240, 0.500, 0.000, false, {});
  stats.signs++;
  stats.tables++;
  addAABBCollider(234.800, 1.000, 208.000, 3.400, 2.000, 3.400, { kind: 'table' });
  stats.colliders++; // t2 collider
  // ===== chess table t3 at (240.200, 208.000) =====
  addSurfaceBox(240.200, -0.200, 208.000, 4.600, 0.400, 4.600, 0.000, { kind: 'courtyard' });
  addBox(M.cobble, 240.200, -0.050, 208.000, 4.600, 0.300, 4.600, 0.000, false, {});
  // t3 pedestal (footing, drum, collar, table slab, apron, rim, corner bosses)
  addBox(M.concrete, 240.200, 0.150, 208.000, 2.600, 0.300, 2.600, 0.000, false, {});
  addCyl(M.marbleDark, 240.200, 0.600, 208.000, 1.400, 0.700, false, {});
  addCyl(M.marble, 240.200, 1.000, 208.000, 1.600, 0.140, false, {});
  addBox(M.marble, 240.200, 1.150, 208.000, 3.400, 0.300, 3.400, 0.000, true, { kind: 'table' });
  addBox(M.marbleDark, 240.200, 0.950, 208.000, 3.000, 0.120, 3.000, 0.000, false, {});
  // t3 rim rails + corner bosses
  addBox(M.marbleDark, 240.200, 1.360, 206.300, 3.600, 0.140, 0.180, 0.000, false, {});
  addBox(M.marbleDark, 240.200, 1.360, 209.700, 3.600, 0.140, 0.180, 0.000, false, {});
  addBox(M.marbleDark, 238.500, 1.360, 208.000, 0.180, 0.140, 3.600, 0.000, false, {});
  addBox(M.marbleDark, 241.900, 1.360, 208.000, 0.180, 0.140, 3.600, 0.000, false, {});
  addSphere(M.marbleDark, 238.500, 1.450, 206.300, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 241.900, 1.450, 206.300, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 238.500, 1.450, 209.700, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 241.900, 1.450, 209.700, 0.300, 0.250, 0.300);
  // t3 square r0c0 (light inlay, beveled edge)
  addBox(M.marble, 238.800, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r0c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 239.200, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r0c2 (light inlay, beveled edge)
  addBox(M.marble, 239.600, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r0c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.000, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r0c4 (light inlay, beveled edge)
  addBox(M.marble, 240.400, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r0c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.800, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r0c6 (light inlay, beveled edge)
  addBox(M.marble, 241.200, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r0c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 241.600, 1.320, 206.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r1c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 238.800, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r1c1 (light inlay, beveled edge)
  addBox(M.marble, 239.200, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r1c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 239.600, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r1c3 (light inlay, beveled edge)
  addBox(M.marble, 240.000, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r1c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.400, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r1c5 (light inlay, beveled edge)
  addBox(M.marble, 240.800, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r1c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 241.200, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r1c7 (light inlay, beveled edge)
  addBox(M.marble, 241.600, 1.320, 207.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r2c0 (light inlay, beveled edge)
  addBox(M.marble, 238.800, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r2c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 239.200, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r2c2 (light inlay, beveled edge)
  addBox(M.marble, 239.600, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r2c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.000, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r2c4 (light inlay, beveled edge)
  addBox(M.marble, 240.400, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r2c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.800, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r2c6 (light inlay, beveled edge)
  addBox(M.marble, 241.200, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r2c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 241.600, 1.320, 207.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r3c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 238.800, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r3c1 (light inlay, beveled edge)
  addBox(M.marble, 239.200, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r3c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 239.600, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r3c3 (light inlay, beveled edge)
  addBox(M.marble, 240.000, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r3c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.400, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r3c5 (light inlay, beveled edge)
  addBox(M.marble, 240.800, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r3c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 241.200, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r3c7 (light inlay, beveled edge)
  addBox(M.marble, 241.600, 1.320, 207.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r4c0 (light inlay, beveled edge)
  addBox(M.marble, 238.800, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r4c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 239.200, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r4c2 (light inlay, beveled edge)
  addBox(M.marble, 239.600, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r4c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.000, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r4c4 (light inlay, beveled edge)
  addBox(M.marble, 240.400, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r4c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.800, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r4c6 (light inlay, beveled edge)
  addBox(M.marble, 241.200, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r4c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 241.600, 1.320, 208.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r5c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 238.800, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r5c1 (light inlay, beveled edge)
  addBox(M.marble, 239.200, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r5c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 239.600, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r5c3 (light inlay, beveled edge)
  addBox(M.marble, 240.000, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r5c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.400, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r5c5 (light inlay, beveled edge)
  addBox(M.marble, 240.800, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r5c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 241.200, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r5c7 (light inlay, beveled edge)
  addBox(M.marble, 241.600, 1.320, 208.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r6c0 (light inlay, beveled edge)
  addBox(M.marble, 238.800, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r6c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 239.200, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r6c2 (light inlay, beveled edge)
  addBox(M.marble, 239.600, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r6c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.000, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r6c4 (light inlay, beveled edge)
  addBox(M.marble, 240.400, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r6c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.800, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r6c6 (light inlay, beveled edge)
  addBox(M.marble, 241.200, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r6c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 241.600, 1.320, 209.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r7c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 238.800, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r7c1 (light inlay, beveled edge)
  addBox(M.marble, 239.200, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r7c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 239.600, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r7c3 (light inlay, beveled edge)
  addBox(M.marble, 240.000, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r7c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.400, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r7c5 (light inlay, beveled edge)
  addBox(M.marble, 240.800, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r7c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 241.200, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t3 square r7c7 (light inlay, beveled edge)
  addBox(M.marble, 241.600, 1.320, 209.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  addBox(M.neonGold, 238.800, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 238.800, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 238.450, 1.330, 206.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.950, 1.330, 206.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 239.200, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 239.200, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 238.450, 1.330, 207.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.950, 1.330, 207.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 239.600, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 239.600, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 238.450, 1.330, 207.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.950, 1.330, 207.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 240.000, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 240.000, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 238.450, 1.330, 207.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.950, 1.330, 207.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 240.400, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 240.400, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 238.450, 1.330, 208.200, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.950, 1.330, 208.200, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 240.800, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 240.800, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 238.450, 1.330, 208.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.950, 1.330, 208.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.200, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 241.200, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 238.450, 1.330, 209.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.950, 1.330, 209.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.600, 1.330, 206.250, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 241.600, 1.330, 209.750, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 238.450, 1.330, 209.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.950, 1.330, 209.400, 0.120, 0.050, 0.200, 0.000, false, {});
  // t3 captured-piece ledges (side shelves + felt strips)
  addBox(M.marble, 238.100, 1.000, 208.000, 0.500, 0.120, 3.000, 0.000, false, {});
  addBox(M.marble, 242.300, 1.000, 208.000, 0.500, 0.120, 3.000, 0.000, false, {});
  addBox(M.asphalt, 238.100, 1.080, 208.000, 0.400, 0.040, 2.800, 0.000, false, {});
  addBox(M.asphalt, 242.300, 1.080, 208.000, 0.400, 0.040, 2.800, 0.000, false, {});
  // t3 stool 0 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 237.300, 0.100, 206.900, 0.900, 0.100, false, {});
  addCyl(M.steel, 237.300, 0.450, 206.900, 0.240, 0.700, false, {});
  addCyl(M.steel, 237.300, 0.750, 206.900, 0.340, 0.120, false, {});
  addCyl(M.trunk, 237.300, 0.950, 206.900, 0.900, 0.220, false, {});
  addCyl(M.steel, 237.300, 1.200, 206.900, 0.100, 0.500, false, {});
  stats.stools++;
  // t3 stool 1 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 243.100, 0.100, 206.900, 0.900, 0.100, false, {});
  addCyl(M.steel, 243.100, 0.450, 206.900, 0.240, 0.700, false, {});
  addCyl(M.steel, 243.100, 0.750, 206.900, 0.340, 0.120, false, {});
  addCyl(M.trunk, 243.100, 0.950, 206.900, 0.900, 0.220, false, {});
  addCyl(M.steel, 243.100, 1.200, 206.900, 0.100, 0.500, false, {});
  stats.stools++;
  // t3 stool 2 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 237.300, 0.100, 209.100, 0.900, 0.100, false, {});
  addCyl(M.steel, 237.300, 0.450, 209.100, 0.240, 0.700, false, {});
  addCyl(M.steel, 237.300, 0.750, 209.100, 0.340, 0.120, false, {});
  addCyl(M.trunk, 237.300, 0.950, 209.100, 0.900, 0.220, false, {});
  addCyl(M.steel, 237.300, 1.200, 209.100, 0.100, 0.500, false, {});
  stats.stools++;
  // t3 stool 3 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 243.100, 0.100, 209.100, 0.900, 0.100, false, {});
  addCyl(M.steel, 243.100, 0.450, 209.100, 0.240, 0.700, false, {});
  addCyl(M.steel, 243.100, 0.750, 209.100, 0.340, 0.120, false, {});
  addCyl(M.trunk, 243.100, 0.950, 209.100, 0.900, 0.220, false, {});
  addCyl(M.steel, 243.100, 1.200, 209.100, 0.100, 0.500, false, {});
  stats.stools++;
  // t3 rules board (posts, framed cabinet, glazing cross, header strip, kick plate)
  addBox(M.steel, 239.300, 1.000, 210.600, 0.140, 2.000, 0.140, 0.000, false, {});
  addBox(M.steel, 241.100, 1.000, 210.600, 0.140, 2.000, 0.140, 0.000, false, {});
  addBox(M.marbleDark, 240.200, 1.800, 210.600, 2.200, 1.100, 0.180, 0.000, false, {});
  addBox(M.glassDark, 240.200, 1.800, 210.700, 2.000, 0.900, 0.040, 0.000, false, {});
  addBox(M.steel, 240.200, 1.800, 210.710, 0.070, 0.900, 0.050, 0.000, false, {});
  addBox(M.steel, 240.200, 1.800, 210.710, 2.000, 0.070, 0.050, 0.000, false, {});
  addBox(M.neonCyan, 240.200, 2.450, 210.600, 2.200, 0.220, 0.200, 0.000, false, {});
  addBox(M.concrete, 240.200, 0.120, 210.600, 2.400, 0.240, 0.500, 0.000, false, {});
  stats.signs++;
  stats.tables++;
  addAABBCollider(240.200, 1.000, 208.000, 3.400, 2.000, 3.400, { kind: 'table' });
  stats.colliders++; // t3 collider
  // ===== chess table t4 at (224.000, 214.400) =====
  addSurfaceBox(224.000, -0.200, 214.400, 4.600, 0.400, 4.600, 0.000, { kind: 'courtyard' });
  addBox(M.cobble, 224.000, -0.050, 214.400, 4.600, 0.300, 4.600, 0.000, false, {});
  // t4 pedestal (footing, drum, collar, table slab, apron, rim, corner bosses)
  addBox(M.concrete, 224.000, 0.150, 214.400, 2.600, 0.300, 2.600, 0.000, false, {});
  addCyl(M.marbleDark, 224.000, 0.600, 214.400, 1.400, 0.700, false, {});
  addCyl(M.marble, 224.000, 1.000, 214.400, 1.600, 0.140, false, {});
  addBox(M.marble, 224.000, 1.150, 214.400, 3.400, 0.300, 3.400, 0.000, true, { kind: 'table' });
  addBox(M.marbleDark, 224.000, 0.950, 214.400, 3.000, 0.120, 3.000, 0.000, false, {});
  // t4 rim rails + corner bosses
  addBox(M.marbleDark, 224.000, 1.360, 212.700, 3.600, 0.140, 0.180, 0.000, false, {});
  addBox(M.marbleDark, 224.000, 1.360, 216.100, 3.600, 0.140, 0.180, 0.000, false, {});
  addBox(M.marbleDark, 222.300, 1.360, 214.400, 0.180, 0.140, 3.600, 0.000, false, {});
  addBox(M.marbleDark, 225.700, 1.360, 214.400, 0.180, 0.140, 3.600, 0.000, false, {});
  addSphere(M.marbleDark, 222.300, 1.450, 212.700, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 225.700, 1.450, 212.700, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 222.300, 1.450, 216.100, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 225.700, 1.450, 216.100, 0.300, 0.250, 0.300);
  // t4 square r0c0 (light inlay, beveled edge)
  addBox(M.marble, 222.600, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r0c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.000, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r0c2 (light inlay, beveled edge)
  addBox(M.marble, 223.400, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r0c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.800, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r0c4 (light inlay, beveled edge)
  addBox(M.marble, 224.200, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r0c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 224.600, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r0c6 (light inlay, beveled edge)
  addBox(M.marble, 225.000, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r0c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 225.400, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r1c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 222.600, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r1c1 (light inlay, beveled edge)
  addBox(M.marble, 223.000, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r1c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.400, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r1c3 (light inlay, beveled edge)
  addBox(M.marble, 223.800, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r1c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 224.200, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r1c5 (light inlay, beveled edge)
  addBox(M.marble, 224.600, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r1c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 225.000, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r1c7 (light inlay, beveled edge)
  addBox(M.marble, 225.400, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r2c0 (light inlay, beveled edge)
  addBox(M.marble, 222.600, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r2c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.000, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r2c2 (light inlay, beveled edge)
  addBox(M.marble, 223.400, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r2c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.800, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r2c4 (light inlay, beveled edge)
  addBox(M.marble, 224.200, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r2c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 224.600, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r2c6 (light inlay, beveled edge)
  addBox(M.marble, 225.000, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r2c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 225.400, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r3c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 222.600, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r3c1 (light inlay, beveled edge)
  addBox(M.marble, 223.000, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r3c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.400, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r3c3 (light inlay, beveled edge)
  addBox(M.marble, 223.800, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r3c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 224.200, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r3c5 (light inlay, beveled edge)
  addBox(M.marble, 224.600, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r3c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 225.000, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r3c7 (light inlay, beveled edge)
  addBox(M.marble, 225.400, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r4c0 (light inlay, beveled edge)
  addBox(M.marble, 222.600, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r4c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.000, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r4c2 (light inlay, beveled edge)
  addBox(M.marble, 223.400, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r4c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.800, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r4c4 (light inlay, beveled edge)
  addBox(M.marble, 224.200, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r4c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 224.600, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r4c6 (light inlay, beveled edge)
  addBox(M.marble, 225.000, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r4c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 225.400, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r5c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 222.600, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r5c1 (light inlay, beveled edge)
  addBox(M.marble, 223.000, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r5c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.400, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r5c3 (light inlay, beveled edge)
  addBox(M.marble, 223.800, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r5c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 224.200, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r5c5 (light inlay, beveled edge)
  addBox(M.marble, 224.600, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r5c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 225.000, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r5c7 (light inlay, beveled edge)
  addBox(M.marble, 225.400, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r6c0 (light inlay, beveled edge)
  addBox(M.marble, 222.600, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r6c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.000, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r6c2 (light inlay, beveled edge)
  addBox(M.marble, 223.400, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r6c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.800, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r6c4 (light inlay, beveled edge)
  addBox(M.marble, 224.200, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r6c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 224.600, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r6c6 (light inlay, beveled edge)
  addBox(M.marble, 225.000, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r6c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 225.400, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r7c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 222.600, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r7c1 (light inlay, beveled edge)
  addBox(M.marble, 223.000, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r7c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 223.400, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r7c3 (light inlay, beveled edge)
  addBox(M.marble, 223.800, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r7c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 224.200, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r7c5 (light inlay, beveled edge)
  addBox(M.marble, 224.600, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r7c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 225.000, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t4 square r7c7 (light inlay, beveled edge)
  addBox(M.marble, 225.400, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  addBox(M.neonGold, 222.600, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 222.600, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 222.250, 1.330, 213.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.750, 1.330, 213.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 223.000, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 223.000, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 222.250, 1.330, 213.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.750, 1.330, 213.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 223.400, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 223.400, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 222.250, 1.330, 213.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.750, 1.330, 213.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 223.800, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 223.800, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 222.250, 1.330, 214.200, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.750, 1.330, 214.200, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 224.200, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 224.200, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 222.250, 1.330, 214.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.750, 1.330, 214.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 224.600, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 224.600, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 222.250, 1.330, 215.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.750, 1.330, 215.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.000, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 225.000, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 222.250, 1.330, 215.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.750, 1.330, 215.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.400, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 225.400, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 222.250, 1.330, 215.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 225.750, 1.330, 215.800, 0.120, 0.050, 0.200, 0.000, false, {});
  // t4 captured-piece ledges (side shelves + felt strips)
  addBox(M.marble, 221.900, 1.000, 214.400, 0.500, 0.120, 3.000, 0.000, false, {});
  addBox(M.marble, 226.100, 1.000, 214.400, 0.500, 0.120, 3.000, 0.000, false, {});
  addBox(M.asphalt, 221.900, 1.080, 214.400, 0.400, 0.040, 2.800, 0.000, false, {});
  addBox(M.asphalt, 226.100, 1.080, 214.400, 0.400, 0.040, 2.800, 0.000, false, {});
  // t4 stool 0 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 221.100, 0.100, 213.300, 0.900, 0.100, false, {});
  addCyl(M.steel, 221.100, 0.450, 213.300, 0.240, 0.700, false, {});
  addCyl(M.steel, 221.100, 0.750, 213.300, 0.340, 0.120, false, {});
  addCyl(M.trunk, 221.100, 0.950, 213.300, 0.900, 0.220, false, {});
  addCyl(M.steel, 221.100, 1.200, 213.300, 0.100, 0.500, false, {});
  stats.stools++;
  // t4 stool 1 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 226.900, 0.100, 213.300, 0.900, 0.100, false, {});
  addCyl(M.steel, 226.900, 0.450, 213.300, 0.240, 0.700, false, {});
  addCyl(M.steel, 226.900, 0.750, 213.300, 0.340, 0.120, false, {});
  addCyl(M.trunk, 226.900, 0.950, 213.300, 0.900, 0.220, false, {});
  addCyl(M.steel, 226.900, 1.200, 213.300, 0.100, 0.500, false, {});
  stats.stools++;
  // t4 stool 2 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 221.100, 0.100, 215.500, 0.900, 0.100, false, {});
  addCyl(M.steel, 221.100, 0.450, 215.500, 0.240, 0.700, false, {});
  addCyl(M.steel, 221.100, 0.750, 215.500, 0.340, 0.120, false, {});
  addCyl(M.trunk, 221.100, 0.950, 215.500, 0.900, 0.220, false, {});
  addCyl(M.steel, 221.100, 1.200, 215.500, 0.100, 0.500, false, {});
  stats.stools++;
  // t4 stool 3 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 226.900, 0.100, 215.500, 0.900, 0.100, false, {});
  addCyl(M.steel, 226.900, 0.450, 215.500, 0.240, 0.700, false, {});
  addCyl(M.steel, 226.900, 0.750, 215.500, 0.340, 0.120, false, {});
  addCyl(M.trunk, 226.900, 0.950, 215.500, 0.900, 0.220, false, {});
  addCyl(M.steel, 226.900, 1.200, 215.500, 0.100, 0.500, false, {});
  stats.stools++;
  // t4 rules board (posts, framed cabinet, glazing cross, header strip, kick plate)
  addBox(M.steel, 223.100, 1.000, 217.000, 0.140, 2.000, 0.140, 0.000, false, {});
  addBox(M.steel, 224.900, 1.000, 217.000, 0.140, 2.000, 0.140, 0.000, false, {});
  addBox(M.marbleDark, 224.000, 1.800, 217.000, 2.200, 1.100, 0.180, 0.000, false, {});
  addBox(M.glassDark, 224.000, 1.800, 217.100, 2.000, 0.900, 0.040, 0.000, false, {});
  addBox(M.steel, 224.000, 1.800, 217.110, 0.070, 0.900, 0.050, 0.000, false, {});
  addBox(M.steel, 224.000, 1.800, 217.110, 2.000, 0.070, 0.050, 0.000, false, {});
  addBox(M.neonCyan, 224.000, 2.450, 217.000, 2.200, 0.220, 0.200, 0.000, false, {});
  addBox(M.concrete, 224.000, 0.120, 217.000, 2.400, 0.240, 0.500, 0.000, false, {});
  stats.signs++;
  stats.tables++;
  addAABBCollider(224.000, 1.000, 214.400, 3.400, 2.000, 3.400, { kind: 'table' });
  stats.colliders++; // t4 collider
  // ===== chess table t5 at (229.400, 214.400) =====
  addSurfaceBox(229.400, -0.200, 214.400, 4.600, 0.400, 4.600, 0.000, { kind: 'courtyard' });
  addBox(M.cobble, 229.400, -0.050, 214.400, 4.600, 0.300, 4.600, 0.000, false, {});
  // t5 pedestal (footing, drum, collar, table slab, apron, rim, corner bosses)
  addBox(M.concrete, 229.400, 0.150, 214.400, 2.600, 0.300, 2.600, 0.000, false, {});
  addCyl(M.marbleDark, 229.400, 0.600, 214.400, 1.400, 0.700, false, {});
  addCyl(M.marble, 229.400, 1.000, 214.400, 1.600, 0.140, false, {});
  addBox(M.marble, 229.400, 1.150, 214.400, 3.400, 0.300, 3.400, 0.000, true, { kind: 'table' });
  addBox(M.marbleDark, 229.400, 0.950, 214.400, 3.000, 0.120, 3.000, 0.000, false, {});
  // t5 rim rails + corner bosses
  addBox(M.marbleDark, 229.400, 1.360, 212.700, 3.600, 0.140, 0.180, 0.000, false, {});
  addBox(M.marbleDark, 229.400, 1.360, 216.100, 3.600, 0.140, 0.180, 0.000, false, {});
  addBox(M.marbleDark, 227.700, 1.360, 214.400, 0.180, 0.140, 3.600, 0.000, false, {});
  addBox(M.marbleDark, 231.100, 1.360, 214.400, 0.180, 0.140, 3.600, 0.000, false, {});
  addSphere(M.marbleDark, 227.700, 1.450, 212.700, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 231.100, 1.450, 212.700, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 227.700, 1.450, 216.100, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 231.100, 1.450, 216.100, 0.300, 0.250, 0.300);
  // t5 square r0c0 (light inlay, beveled edge)
  addBox(M.marble, 228.000, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r0c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.400, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r0c2 (light inlay, beveled edge)
  addBox(M.marble, 228.800, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r0c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 229.200, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r0c4 (light inlay, beveled edge)
  addBox(M.marble, 229.600, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r0c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.000, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r0c6 (light inlay, beveled edge)
  addBox(M.marble, 230.400, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r0c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.800, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r1c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.000, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r1c1 (light inlay, beveled edge)
  addBox(M.marble, 228.400, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r1c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.800, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r1c3 (light inlay, beveled edge)
  addBox(M.marble, 229.200, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r1c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 229.600, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r1c5 (light inlay, beveled edge)
  addBox(M.marble, 230.000, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r1c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.400, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r1c7 (light inlay, beveled edge)
  addBox(M.marble, 230.800, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r2c0 (light inlay, beveled edge)
  addBox(M.marble, 228.000, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r2c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.400, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r2c2 (light inlay, beveled edge)
  addBox(M.marble, 228.800, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r2c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 229.200, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r2c4 (light inlay, beveled edge)
  addBox(M.marble, 229.600, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r2c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.000, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r2c6 (light inlay, beveled edge)
  addBox(M.marble, 230.400, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r2c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.800, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r3c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.000, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r3c1 (light inlay, beveled edge)
  addBox(M.marble, 228.400, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r3c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.800, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r3c3 (light inlay, beveled edge)
  addBox(M.marble, 229.200, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r3c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 229.600, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r3c5 (light inlay, beveled edge)
  addBox(M.marble, 230.000, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r3c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.400, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r3c7 (light inlay, beveled edge)
  addBox(M.marble, 230.800, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r4c0 (light inlay, beveled edge)
  addBox(M.marble, 228.000, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r4c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.400, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r4c2 (light inlay, beveled edge)
  addBox(M.marble, 228.800, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r4c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 229.200, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r4c4 (light inlay, beveled edge)
  addBox(M.marble, 229.600, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r4c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.000, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r4c6 (light inlay, beveled edge)
  addBox(M.marble, 230.400, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r4c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.800, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r5c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.000, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r5c1 (light inlay, beveled edge)
  addBox(M.marble, 228.400, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r5c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.800, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r5c3 (light inlay, beveled edge)
  addBox(M.marble, 229.200, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r5c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 229.600, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r5c5 (light inlay, beveled edge)
  addBox(M.marble, 230.000, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r5c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.400, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r5c7 (light inlay, beveled edge)
  addBox(M.marble, 230.800, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r6c0 (light inlay, beveled edge)
  addBox(M.marble, 228.000, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r6c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.400, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r6c2 (light inlay, beveled edge)
  addBox(M.marble, 228.800, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r6c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 229.200, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r6c4 (light inlay, beveled edge)
  addBox(M.marble, 229.600, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r6c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.000, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r6c6 (light inlay, beveled edge)
  addBox(M.marble, 230.400, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r6c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.800, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r7c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.000, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r7c1 (light inlay, beveled edge)
  addBox(M.marble, 228.400, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r7c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 228.800, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r7c3 (light inlay, beveled edge)
  addBox(M.marble, 229.200, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r7c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 229.600, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r7c5 (light inlay, beveled edge)
  addBox(M.marble, 230.000, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r7c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 230.400, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t5 square r7c7 (light inlay, beveled edge)
  addBox(M.marble, 230.800, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  addBox(M.neonGold, 228.000, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 228.000, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 227.650, 1.330, 213.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 231.150, 1.330, 213.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 228.400, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 228.400, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 227.650, 1.330, 213.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 231.150, 1.330, 213.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 228.800, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 228.800, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 227.650, 1.330, 213.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 231.150, 1.330, 213.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 229.200, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 229.200, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 227.650, 1.330, 214.200, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 231.150, 1.330, 214.200, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 229.600, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 229.600, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 227.650, 1.330, 214.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 231.150, 1.330, 214.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 230.000, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 230.000, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 227.650, 1.330, 215.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 231.150, 1.330, 215.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 230.400, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 230.400, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 227.650, 1.330, 215.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 231.150, 1.330, 215.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 230.800, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 230.800, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 227.650, 1.330, 215.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 231.150, 1.330, 215.800, 0.120, 0.050, 0.200, 0.000, false, {});
  // t5 captured-piece ledges (side shelves + felt strips)
  addBox(M.marble, 227.300, 1.000, 214.400, 0.500, 0.120, 3.000, 0.000, false, {});
  addBox(M.marble, 231.500, 1.000, 214.400, 0.500, 0.120, 3.000, 0.000, false, {});
  addBox(M.asphalt, 227.300, 1.080, 214.400, 0.400, 0.040, 2.800, 0.000, false, {});
  addBox(M.asphalt, 231.500, 1.080, 214.400, 0.400, 0.040, 2.800, 0.000, false, {});
  // t5 stool 0 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 226.500, 0.100, 213.300, 0.900, 0.100, false, {});
  addCyl(M.steel, 226.500, 0.450, 213.300, 0.240, 0.700, false, {});
  addCyl(M.steel, 226.500, 0.750, 213.300, 0.340, 0.120, false, {});
  addCyl(M.trunk, 226.500, 0.950, 213.300, 0.900, 0.220, false, {});
  addCyl(M.steel, 226.500, 1.200, 213.300, 0.100, 0.500, false, {});
  stats.stools++;
  // t5 stool 1 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 232.300, 0.100, 213.300, 0.900, 0.100, false, {});
  addCyl(M.steel, 232.300, 0.450, 213.300, 0.240, 0.700, false, {});
  addCyl(M.steel, 232.300, 0.750, 213.300, 0.340, 0.120, false, {});
  addCyl(M.trunk, 232.300, 0.950, 213.300, 0.900, 0.220, false, {});
  addCyl(M.steel, 232.300, 1.200, 213.300, 0.100, 0.500, false, {});
  stats.stools++;
  // t5 stool 2 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 226.500, 0.100, 215.500, 0.900, 0.100, false, {});
  addCyl(M.steel, 226.500, 0.450, 215.500, 0.240, 0.700, false, {});
  addCyl(M.steel, 226.500, 0.750, 215.500, 0.340, 0.120, false, {});
  addCyl(M.trunk, 226.500, 0.950, 215.500, 0.900, 0.220, false, {});
  addCyl(M.steel, 226.500, 1.200, 215.500, 0.100, 0.500, false, {});
  stats.stools++;
  // t5 stool 3 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 232.300, 0.100, 215.500, 0.900, 0.100, false, {});
  addCyl(M.steel, 232.300, 0.450, 215.500, 0.240, 0.700, false, {});
  addCyl(M.steel, 232.300, 0.750, 215.500, 0.340, 0.120, false, {});
  addCyl(M.trunk, 232.300, 0.950, 215.500, 0.900, 0.220, false, {});
  addCyl(M.steel, 232.300, 1.200, 215.500, 0.100, 0.500, false, {});
  stats.stools++;
  // t5 rules board (posts, framed cabinet, glazing cross, header strip, kick plate)
  addBox(M.steel, 228.500, 1.000, 217.000, 0.140, 2.000, 0.140, 0.000, false, {});
  addBox(M.steel, 230.300, 1.000, 217.000, 0.140, 2.000, 0.140, 0.000, false, {});
  addBox(M.marbleDark, 229.400, 1.800, 217.000, 2.200, 1.100, 0.180, 0.000, false, {});
  addBox(M.glassDark, 229.400, 1.800, 217.100, 2.000, 0.900, 0.040, 0.000, false, {});
  addBox(M.steel, 229.400, 1.800, 217.110, 0.070, 0.900, 0.050, 0.000, false, {});
  addBox(M.steel, 229.400, 1.800, 217.110, 2.000, 0.070, 0.050, 0.000, false, {});
  addBox(M.neonCyan, 229.400, 2.450, 217.000, 2.200, 0.220, 0.200, 0.000, false, {});
  addBox(M.concrete, 229.400, 0.120, 217.000, 2.400, 0.240, 0.500, 0.000, false, {});
  stats.signs++;
  stats.tables++;
  addAABBCollider(229.400, 1.000, 214.400, 3.400, 2.000, 3.400, { kind: 'table' });
  stats.colliders++; // t5 collider
  if (heavy) {
  // ===== chess table t6 at (234.800, 214.400) [heavy-only spare] =====
  addSurfaceBox(234.800, -0.200, 214.400, 4.600, 0.400, 4.600, 0.000, { kind: 'courtyard' });
  addBox(M.cobble, 234.800, -0.050, 214.400, 4.600, 0.300, 4.600, 0.000, false, {});
  // t6 pedestal (footing, drum, collar, table slab, apron, rim, corner bosses)
  addBox(M.concrete, 234.800, 0.150, 214.400, 2.600, 0.300, 2.600, 0.000, false, {});
  addCyl(M.marbleDark, 234.800, 0.600, 214.400, 1.400, 0.700, false, {});
  addCyl(M.marble, 234.800, 1.000, 214.400, 1.600, 0.140, false, {});
  addBox(M.marble, 234.800, 1.150, 214.400, 3.400, 0.300, 3.400, 0.000, true, { kind: 'table' });
  addBox(M.marbleDark, 234.800, 0.950, 214.400, 3.000, 0.120, 3.000, 0.000, false, {});
  // t6 rim rails + corner bosses
  addBox(M.marbleDark, 234.800, 1.360, 212.700, 3.600, 0.140, 0.180, 0.000, false, {});
  addBox(M.marbleDark, 234.800, 1.360, 216.100, 3.600, 0.140, 0.180, 0.000, false, {});
  addBox(M.marbleDark, 233.100, 1.360, 214.400, 0.180, 0.140, 3.600, 0.000, false, {});
  addBox(M.marbleDark, 236.500, 1.360, 214.400, 0.180, 0.140, 3.600, 0.000, false, {});
  addSphere(M.marbleDark, 233.100, 1.450, 212.700, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 236.500, 1.450, 212.700, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 233.100, 1.450, 216.100, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 236.500, 1.450, 216.100, 0.300, 0.250, 0.300);
  // t6 square r0c0 (light inlay, beveled edge)
  addBox(M.marble, 233.400, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r0c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 233.800, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r0c2 (light inlay, beveled edge)
  addBox(M.marble, 234.200, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r0c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 234.600, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r0c4 (light inlay, beveled edge)
  addBox(M.marble, 235.000, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r0c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.400, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r0c6 (light inlay, beveled edge)
  addBox(M.marble, 235.800, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r0c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 236.200, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r1c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 233.400, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r1c1 (light inlay, beveled edge)
  addBox(M.marble, 233.800, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r1c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 234.200, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r1c3 (light inlay, beveled edge)
  addBox(M.marble, 234.600, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r1c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.000, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r1c5 (light inlay, beveled edge)
  addBox(M.marble, 235.400, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r1c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.800, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r1c7 (light inlay, beveled edge)
  addBox(M.marble, 236.200, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r2c0 (light inlay, beveled edge)
  addBox(M.marble, 233.400, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r2c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 233.800, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r2c2 (light inlay, beveled edge)
  addBox(M.marble, 234.200, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r2c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 234.600, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r2c4 (light inlay, beveled edge)
  addBox(M.marble, 235.000, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r2c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.400, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r2c6 (light inlay, beveled edge)
  addBox(M.marble, 235.800, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r2c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 236.200, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r3c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 233.400, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r3c1 (light inlay, beveled edge)
  addBox(M.marble, 233.800, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r3c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 234.200, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r3c3 (light inlay, beveled edge)
  addBox(M.marble, 234.600, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r3c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.000, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r3c5 (light inlay, beveled edge)
  addBox(M.marble, 235.400, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r3c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.800, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r3c7 (light inlay, beveled edge)
  addBox(M.marble, 236.200, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r4c0 (light inlay, beveled edge)
  addBox(M.marble, 233.400, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r4c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 233.800, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r4c2 (light inlay, beveled edge)
  addBox(M.marble, 234.200, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r4c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 234.600, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r4c4 (light inlay, beveled edge)
  addBox(M.marble, 235.000, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r4c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.400, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r4c6 (light inlay, beveled edge)
  addBox(M.marble, 235.800, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r4c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 236.200, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r5c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 233.400, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r5c1 (light inlay, beveled edge)
  addBox(M.marble, 233.800, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r5c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 234.200, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r5c3 (light inlay, beveled edge)
  addBox(M.marble, 234.600, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r5c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.000, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r5c5 (light inlay, beveled edge)
  addBox(M.marble, 235.400, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r5c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.800, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r5c7 (light inlay, beveled edge)
  addBox(M.marble, 236.200, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r6c0 (light inlay, beveled edge)
  addBox(M.marble, 233.400, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r6c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 233.800, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r6c2 (light inlay, beveled edge)
  addBox(M.marble, 234.200, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r6c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 234.600, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r6c4 (light inlay, beveled edge)
  addBox(M.marble, 235.000, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r6c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.400, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r6c6 (light inlay, beveled edge)
  addBox(M.marble, 235.800, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r6c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 236.200, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r7c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 233.400, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r7c1 (light inlay, beveled edge)
  addBox(M.marble, 233.800, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r7c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 234.200, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r7c3 (light inlay, beveled edge)
  addBox(M.marble, 234.600, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r7c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.000, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r7c5 (light inlay, beveled edge)
  addBox(M.marble, 235.400, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r7c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 235.800, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t6 square r7c7 (light inlay, beveled edge)
  addBox(M.marble, 236.200, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  addBox(M.neonGold, 233.400, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.400, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.050, 1.330, 213.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 236.550, 1.330, 213.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 233.800, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.800, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.050, 1.330, 213.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 236.550, 1.330, 213.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 234.200, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 234.200, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.050, 1.330, 213.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 236.550, 1.330, 213.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 234.600, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 234.600, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.050, 1.330, 214.200, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 236.550, 1.330, 214.200, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 235.000, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 235.000, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.050, 1.330, 214.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 236.550, 1.330, 214.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 235.400, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 235.400, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.050, 1.330, 215.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 236.550, 1.330, 215.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 235.800, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 235.800, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.050, 1.330, 215.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 236.550, 1.330, 215.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 236.200, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 236.200, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 233.050, 1.330, 215.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 236.550, 1.330, 215.800, 0.120, 0.050, 0.200, 0.000, false, {});
  // t6 captured-piece ledges (side shelves + felt strips)
  addBox(M.marble, 232.700, 1.000, 214.400, 0.500, 0.120, 3.000, 0.000, false, {});
  addBox(M.marble, 236.900, 1.000, 214.400, 0.500, 0.120, 3.000, 0.000, false, {});
  addBox(M.asphalt, 232.700, 1.080, 214.400, 0.400, 0.040, 2.800, 0.000, false, {});
  addBox(M.asphalt, 236.900, 1.080, 214.400, 0.400, 0.040, 2.800, 0.000, false, {});
  // t6 stool 0 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 231.900, 0.100, 213.300, 0.900, 0.100, false, {});
  addCyl(M.steel, 231.900, 0.450, 213.300, 0.240, 0.700, false, {});
  addCyl(M.steel, 231.900, 0.750, 213.300, 0.340, 0.120, false, {});
  addCyl(M.trunk, 231.900, 0.950, 213.300, 0.900, 0.220, false, {});
  addCyl(M.steel, 231.900, 1.200, 213.300, 0.100, 0.500, false, {});
  stats.stools++;
  // t6 stool 1 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 237.700, 0.100, 213.300, 0.900, 0.100, false, {});
  addCyl(M.steel, 237.700, 0.450, 213.300, 0.240, 0.700, false, {});
  addCyl(M.steel, 237.700, 0.750, 213.300, 0.340, 0.120, false, {});
  addCyl(M.trunk, 237.700, 0.950, 213.300, 0.900, 0.220, false, {});
  addCyl(M.steel, 237.700, 1.200, 213.300, 0.100, 0.500, false, {});
  stats.stools++;
  // t6 stool 2 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 231.900, 0.100, 215.500, 0.900, 0.100, false, {});
  addCyl(M.steel, 231.900, 0.450, 215.500, 0.240, 0.700, false, {});
  addCyl(M.steel, 231.900, 0.750, 215.500, 0.340, 0.120, false, {});
  addCyl(M.trunk, 231.900, 0.950, 215.500, 0.900, 0.220, false, {});
  addCyl(M.steel, 231.900, 1.200, 215.500, 0.100, 0.500, false, {});
  stats.stools++;
  // t6 stool 3 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 237.700, 0.100, 215.500, 0.900, 0.100, false, {});
  addCyl(M.steel, 237.700, 0.450, 215.500, 0.240, 0.700, false, {});
  addCyl(M.steel, 237.700, 0.750, 215.500, 0.340, 0.120, false, {});
  addCyl(M.trunk, 237.700, 0.950, 215.500, 0.900, 0.220, false, {});
  addCyl(M.steel, 237.700, 1.200, 215.500, 0.100, 0.500, false, {});
  stats.stools++;
  // t6 rules board (posts, framed cabinet, glazing cross, header strip, kick plate)
  addBox(M.steel, 233.900, 1.000, 217.000, 0.140, 2.000, 0.140, 0.000, false, {});
  addBox(M.steel, 235.700, 1.000, 217.000, 0.140, 2.000, 0.140, 0.000, false, {});
  addBox(M.marbleDark, 234.800, 1.800, 217.000, 2.200, 1.100, 0.180, 0.000, false, {});
  addBox(M.glassDark, 234.800, 1.800, 217.100, 2.000, 0.900, 0.040, 0.000, false, {});
  addBox(M.steel, 234.800, 1.800, 217.110, 0.070, 0.900, 0.050, 0.000, false, {});
  addBox(M.steel, 234.800, 1.800, 217.110, 2.000, 0.070, 0.050, 0.000, false, {});
  addBox(M.neonCyan, 234.800, 2.450, 217.000, 2.200, 0.220, 0.200, 0.000, false, {});
  addBox(M.concrete, 234.800, 0.120, 217.000, 2.400, 0.240, 0.500, 0.000, false, {});
  stats.signs++;
  stats.tables++;
  addAABBCollider(234.800, 1.000, 214.400, 3.400, 2.000, 3.400, { kind: 'table' });
  stats.colliders++; // t6 collider
  }
  if (heavy) {
  // ===== chess table t7 at (240.200, 214.400) [heavy-only spare] =====
  addSurfaceBox(240.200, -0.200, 214.400, 4.600, 0.400, 4.600, 0.000, { kind: 'courtyard' });
  addBox(M.cobble, 240.200, -0.050, 214.400, 4.600, 0.300, 4.600, 0.000, false, {});
  // t7 pedestal (footing, drum, collar, table slab, apron, rim, corner bosses)
  addBox(M.concrete, 240.200, 0.150, 214.400, 2.600, 0.300, 2.600, 0.000, false, {});
  addCyl(M.marbleDark, 240.200, 0.600, 214.400, 1.400, 0.700, false, {});
  addCyl(M.marble, 240.200, 1.000, 214.400, 1.600, 0.140, false, {});
  addBox(M.marble, 240.200, 1.150, 214.400, 3.400, 0.300, 3.400, 0.000, true, { kind: 'table' });
  addBox(M.marbleDark, 240.200, 0.950, 214.400, 3.000, 0.120, 3.000, 0.000, false, {});
  // t7 rim rails + corner bosses
  addBox(M.marbleDark, 240.200, 1.360, 212.700, 3.600, 0.140, 0.180, 0.000, false, {});
  addBox(M.marbleDark, 240.200, 1.360, 216.100, 3.600, 0.140, 0.180, 0.000, false, {});
  addBox(M.marbleDark, 238.500, 1.360, 214.400, 0.180, 0.140, 3.600, 0.000, false, {});
  addBox(M.marbleDark, 241.900, 1.360, 214.400, 0.180, 0.140, 3.600, 0.000, false, {});
  addSphere(M.marbleDark, 238.500, 1.450, 212.700, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 241.900, 1.450, 212.700, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 238.500, 1.450, 216.100, 0.300, 0.250, 0.300);
  addSphere(M.marbleDark, 241.900, 1.450, 216.100, 0.300, 0.250, 0.300);
  // t7 square r0c0 (light inlay, beveled edge)
  addBox(M.marble, 238.800, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r0c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 239.200, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r0c2 (light inlay, beveled edge)
  addBox(M.marble, 239.600, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r0c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.000, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r0c4 (light inlay, beveled edge)
  addBox(M.marble, 240.400, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r0c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.800, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r0c6 (light inlay, beveled edge)
  addBox(M.marble, 241.200, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r0c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 241.600, 1.320, 213.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r1c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 238.800, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r1c1 (light inlay, beveled edge)
  addBox(M.marble, 239.200, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r1c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 239.600, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r1c3 (light inlay, beveled edge)
  addBox(M.marble, 240.000, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r1c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.400, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r1c5 (light inlay, beveled edge)
  addBox(M.marble, 240.800, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r1c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 241.200, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r1c7 (light inlay, beveled edge)
  addBox(M.marble, 241.600, 1.320, 213.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r2c0 (light inlay, beveled edge)
  addBox(M.marble, 238.800, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r2c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 239.200, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r2c2 (light inlay, beveled edge)
  addBox(M.marble, 239.600, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r2c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.000, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r2c4 (light inlay, beveled edge)
  addBox(M.marble, 240.400, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r2c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.800, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r2c6 (light inlay, beveled edge)
  addBox(M.marble, 241.200, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r2c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 241.600, 1.320, 213.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r3c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 238.800, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r3c1 (light inlay, beveled edge)
  addBox(M.marble, 239.200, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r3c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 239.600, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r3c3 (light inlay, beveled edge)
  addBox(M.marble, 240.000, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r3c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.400, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r3c5 (light inlay, beveled edge)
  addBox(M.marble, 240.800, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r3c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 241.200, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r3c7 (light inlay, beveled edge)
  addBox(M.marble, 241.600, 1.320, 214.200, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r4c0 (light inlay, beveled edge)
  addBox(M.marble, 238.800, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r4c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 239.200, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r4c2 (light inlay, beveled edge)
  addBox(M.marble, 239.600, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r4c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.000, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r4c4 (light inlay, beveled edge)
  addBox(M.marble, 240.400, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r4c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.800, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r4c6 (light inlay, beveled edge)
  addBox(M.marble, 241.200, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r4c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 241.600, 1.320, 214.600, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r5c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 238.800, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r5c1 (light inlay, beveled edge)
  addBox(M.marble, 239.200, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r5c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 239.600, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r5c3 (light inlay, beveled edge)
  addBox(M.marble, 240.000, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r5c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.400, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r5c5 (light inlay, beveled edge)
  addBox(M.marble, 240.800, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r5c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 241.200, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r5c7 (light inlay, beveled edge)
  addBox(M.marble, 241.600, 1.320, 215.000, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r6c0 (light inlay, beveled edge)
  addBox(M.marble, 238.800, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r6c1 (dark inlay, beveled edge)
  addBox(M.asphalt, 239.200, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r6c2 (light inlay, beveled edge)
  addBox(M.marble, 239.600, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r6c3 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.000, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r6c4 (light inlay, beveled edge)
  addBox(M.marble, 240.400, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r6c5 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.800, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r6c6 (light inlay, beveled edge)
  addBox(M.marble, 241.200, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r6c7 (dark inlay, beveled edge)
  addBox(M.asphalt, 241.600, 1.320, 215.400, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r7c0 (dark inlay, beveled edge)
  addBox(M.asphalt, 238.800, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r7c1 (light inlay, beveled edge)
  addBox(M.marble, 239.200, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r7c2 (dark inlay, beveled edge)
  addBox(M.asphalt, 239.600, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r7c3 (light inlay, beveled edge)
  addBox(M.marble, 240.000, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r7c4 (dark inlay, beveled edge)
  addBox(M.asphalt, 240.400, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r7c5 (light inlay, beveled edge)
  addBox(M.marble, 240.800, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r7c6 (dark inlay, beveled edge)
  addBox(M.asphalt, 241.200, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  // t7 square r7c7 (light inlay, beveled edge)
  addBox(M.marble, 241.600, 1.320, 215.800, 0.380, 0.060, 0.380, 0.000, false, {});
  stats.squares++;
  addBox(M.neonGold, 238.800, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 238.800, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 238.450, 1.330, 213.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.950, 1.330, 213.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 239.200, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 239.200, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 238.450, 1.330, 213.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.950, 1.330, 213.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 239.600, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 239.600, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 238.450, 1.330, 213.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.950, 1.330, 213.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 240.000, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 240.000, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 238.450, 1.330, 214.200, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.950, 1.330, 214.200, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 240.400, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 240.400, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 238.450, 1.330, 214.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.950, 1.330, 214.600, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 240.800, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 240.800, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 238.450, 1.330, 215.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.950, 1.330, 215.000, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.200, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 241.200, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 238.450, 1.330, 215.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.950, 1.330, 215.400, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.600, 1.330, 212.650, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 241.600, 1.330, 216.150, 0.200, 0.050, 0.120, 0.000, false, {});
  addBox(M.neonGold, 238.450, 1.330, 215.800, 0.120, 0.050, 0.200, 0.000, false, {});
  addBox(M.neonGold, 241.950, 1.330, 215.800, 0.120, 0.050, 0.200, 0.000, false, {});
  // t7 captured-piece ledges (side shelves + felt strips)
  addBox(M.marble, 238.100, 1.000, 214.400, 0.500, 0.120, 3.000, 0.000, false, {});
  addBox(M.marble, 242.300, 1.000, 214.400, 0.500, 0.120, 3.000, 0.000, false, {});
  addBox(M.asphalt, 238.100, 1.080, 214.400, 0.400, 0.040, 2.800, 0.000, false, {});
  addBox(M.asphalt, 242.300, 1.080, 214.400, 0.400, 0.040, 2.800, 0.000, false, {});
  // t7 stool 0 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 237.300, 0.100, 213.300, 0.900, 0.100, false, {});
  addCyl(M.steel, 237.300, 0.450, 213.300, 0.240, 0.700, false, {});
  addCyl(M.steel, 237.300, 0.750, 213.300, 0.340, 0.120, false, {});
  addCyl(M.trunk, 237.300, 0.950, 213.300, 0.900, 0.220, false, {});
  addCyl(M.steel, 237.300, 1.200, 213.300, 0.100, 0.500, false, {});
  stats.stools++;
  // t7 stool 1 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 243.100, 0.100, 213.300, 0.900, 0.100, false, {});
  addCyl(M.steel, 243.100, 0.450, 213.300, 0.240, 0.700, false, {});
  addCyl(M.steel, 243.100, 0.750, 213.300, 0.340, 0.120, false, {});
  addCyl(M.trunk, 243.100, 0.950, 213.300, 0.900, 0.220, false, {});
  addCyl(M.steel, 243.100, 1.200, 213.300, 0.100, 0.500, false, {});
  stats.stools++;
  // t7 stool 2 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 237.300, 0.100, 215.500, 0.900, 0.100, false, {});
  addCyl(M.steel, 237.300, 0.450, 215.500, 0.240, 0.700, false, {});
  addCyl(M.steel, 237.300, 0.750, 215.500, 0.340, 0.120, false, {});
  addCyl(M.trunk, 237.300, 0.950, 215.500, 0.900, 0.220, false, {});
  addCyl(M.steel, 237.300, 1.200, 215.500, 0.100, 0.500, false, {});
  stats.stools++;
  // t7 stool 3 (foot ring, pedestal leg, swivel collar, round seat, back peg)
  addCyl(M.steel, 243.100, 0.100, 215.500, 0.900, 0.100, false, {});
  addCyl(M.steel, 243.100, 0.450, 215.500, 0.240, 0.700, false, {});
  addCyl(M.steel, 243.100, 0.750, 215.500, 0.340, 0.120, false, {});
  addCyl(M.trunk, 243.100, 0.950, 215.500, 0.900, 0.220, false, {});
  addCyl(M.steel, 243.100, 1.200, 215.500, 0.100, 0.500, false, {});
  stats.stools++;
  // t7 rules board (posts, framed cabinet, glazing cross, header strip, kick plate)
  addBox(M.steel, 239.300, 1.000, 217.000, 0.140, 2.000, 0.140, 0.000, false, {});
  addBox(M.steel, 241.100, 1.000, 217.000, 0.140, 2.000, 0.140, 0.000, false, {});
  addBox(M.marbleDark, 240.200, 1.800, 217.000, 2.200, 1.100, 0.180, 0.000, false, {});
  addBox(M.glassDark, 240.200, 1.800, 217.100, 2.000, 0.900, 0.040, 0.000, false, {});
  addBox(M.steel, 240.200, 1.800, 217.110, 0.070, 0.900, 0.050, 0.000, false, {});
  addBox(M.steel, 240.200, 1.800, 217.110, 2.000, 0.070, 0.050, 0.000, false, {});
  addBox(M.neonCyan, 240.200, 2.450, 217.000, 2.200, 0.220, 0.200, 0.000, false, {});
  addBox(M.concrete, 240.200, 0.120, 217.000, 2.400, 0.240, 0.500, 0.000, false, {});
  stats.signs++;
  stats.tables++;
  addAABBCollider(240.200, 1.000, 214.400, 3.400, 2.000, 3.400, { kind: 'table' });
  stats.colliders++; // t7 collider
  }
  // ---- MODULE 7: amphitheater (arc steps, aisles, stage, backdrop wall, pilasters, rails, gates) ----
  addSurfaceBox(120.000, -0.300, 250.000, 54.000, 0.400, 26.000, 0.000, { kind: 'courtyard' });
  addBox(M.capitolPlaza, 120.000, -0.100, 250.000, 54.000, 0.350, 26.000, 0.000, false, {});
  // amphitheater orchestra floor (medallion + ring joints)
  addCyl(M.marble, 120.000, 0.080, 250.000, 10.000, 0.160, false, {});
  addCyl(M.neonGold, 120.000, 0.200, 250.000, 10.400, 0.060, false, {});
  addCyl(M.cobble, 120.000, 0.260, 250.000, 2.400, 0.080, false, {});
  // amph step row0 bay0 (tread, riser, nosing, joint)
  addBox(M.marble, 113.020, 0.500, 256.052, 4.600, 0.280, 1.700, -0.621, false, {});
  addBox(M.marbleDark, 113.020, 0.180, 256.052, 4.600, 0.400, 1.500, -0.621, false, {});
  addBox(M.concrete, 113.020, 0.680, 256.052, 4.600, 0.080, 0.180, -0.621, false, {});
  addBox(M.brickNeo, 113.020, 0.400, 256.052, 0.300, 0.500, 1.600, -0.621, false, {});
  stats.steps++;
  // amph step row0 bay1 (tread, riser, nosing, joint)
  addBox(M.marble, 110.919, 0.500, 254.864, 4.600, 0.280, 1.700, -0.858, false, {});
  addBox(M.marbleDark, 110.919, 0.180, 254.864, 4.600, 0.400, 1.500, -0.858, false, {});
  addBox(M.concrete, 110.919, 0.680, 254.864, 4.600, 0.080, 0.180, -0.858, false, {});
  addBox(M.brickNeo, 110.919, 0.400, 254.864, 0.300, 0.500, 1.600, -0.858, false, {});
  stats.steps++;
  // amph step row0 bay2 (tread, riser, nosing, joint)
  addBox(M.marble, 109.328, 0.500, 253.403, 4.600, 0.280, 1.700, -1.096, false, {});
  addBox(M.marbleDark, 109.328, 0.180, 253.403, 4.600, 0.400, 1.500, -1.096, false, {});
  addBox(M.concrete, 109.328, 0.680, 253.403, 4.600, 0.080, 0.180, -1.096, false, {});
  addBox(M.brickNeo, 109.328, 0.400, 253.403, 0.300, 0.500, 1.600, -1.096, false, {});
  stats.steps++;
  // amph step row0 bay3 (tread, riser, nosing, joint)
  addBox(M.marble, 108.337, 0.500, 251.750, 4.600, 0.280, 1.700, -1.333, false, {});
  addBox(M.marbleDark, 108.337, 0.180, 251.750, 4.600, 0.400, 1.500, -1.333, false, {});
  addBox(M.concrete, 108.337, 0.680, 251.750, 4.600, 0.080, 0.180, -1.333, false, {});
  addBox(M.brickNeo, 108.337, 0.400, 251.750, 0.300, 0.500, 1.600, -1.333, false, {});
  stats.steps++;
  // amph step row0 bay4 (tread, riser, nosing, joint)
  addBox(M.marble, 108.000, 0.500, 250.000, 4.600, 0.280, 1.700, -1.571, false, {});
  addBox(M.marbleDark, 108.000, 0.180, 250.000, 4.600, 0.400, 1.500, -1.571, false, {});
  addBox(M.concrete, 108.000, 0.680, 250.000, 4.600, 0.080, 0.180, -1.571, false, {});
  addBox(M.brickNeo, 108.000, 0.400, 250.000, 0.300, 0.500, 1.600, -1.571, false, {});
  stats.steps++;
  // amph step row0 bay5 (tread, riser, nosing, joint)
  addBox(M.marble, 108.337, 0.500, 248.250, 4.600, 0.280, 1.700, -1.808, false, {});
  addBox(M.marbleDark, 108.337, 0.180, 248.250, 4.600, 0.400, 1.500, -1.808, false, {});
  addBox(M.concrete, 108.337, 0.680, 248.250, 4.600, 0.080, 0.180, -1.808, false, {});
  addBox(M.brickNeo, 108.337, 0.400, 248.250, 0.300, 0.500, 1.600, -1.808, false, {});
  stats.steps++;
  // amph step row0 bay6 (tread, riser, nosing, joint)
  addBox(M.marble, 109.328, 0.500, 246.597, 4.600, 0.280, 1.700, -2.046, false, {});
  addBox(M.marbleDark, 109.328, 0.180, 246.597, 4.600, 0.400, 1.500, -2.046, false, {});
  addBox(M.concrete, 109.328, 0.680, 246.597, 4.600, 0.080, 0.180, -2.046, false, {});
  addBox(M.brickNeo, 109.328, 0.400, 246.597, 0.300, 0.500, 1.600, -2.046, false, {});
  stats.steps++;
  // amph step row0 bay7 (tread, riser, nosing, joint)
  addBox(M.marble, 110.919, 0.500, 245.136, 4.600, 0.280, 1.700, -2.283, false, {});
  addBox(M.marbleDark, 110.919, 0.180, 245.136, 4.600, 0.400, 1.500, -2.283, false, {});
  addBox(M.concrete, 110.919, 0.680, 245.136, 4.600, 0.080, 0.180, -2.283, false, {});
  addBox(M.brickNeo, 110.919, 0.400, 245.136, 0.300, 0.500, 1.600, -2.283, false, {});
  stats.steps++;
  // amph step row0 bay8 (tread, riser, nosing, joint)
  addBox(M.marble, 113.020, 0.500, 243.948, 4.600, 0.280, 1.700, -2.521, false, {});
  addBox(M.marbleDark, 113.020, 0.180, 243.948, 4.600, 0.400, 1.500, -2.521, false, {});
  addBox(M.concrete, 113.020, 0.680, 243.948, 4.600, 0.080, 0.180, -2.521, false, {});
  addBox(M.brickNeo, 113.020, 0.400, 243.948, 0.300, 0.500, 1.600, -2.521, false, {});
  stats.steps++;
  // amph step row1 bay0 (tread, riser, nosing, joint)
  addBox(M.marble, 112.031, 1.050, 256.909, 4.600, 0.280, 1.700, -0.621, false, {});
  addBox(M.marbleDark, 112.031, 0.730, 256.909, 4.600, 0.400, 1.500, -0.621, false, {});
  addBox(M.concrete, 112.031, 1.230, 256.909, 4.600, 0.080, 0.180, -0.621, false, {});
  addBox(M.brickNeo, 112.031, 0.950, 256.909, 0.300, 0.500, 1.600, -0.621, false, {});
  stats.steps++;
  // amph step row1 bay1 (tread, riser, nosing, joint)
  addBox(M.marble, 109.633, 1.050, 255.553, 4.600, 0.280, 1.700, -0.858, false, {});
  addBox(M.marbleDark, 109.633, 0.730, 255.553, 4.600, 0.400, 1.500, -0.858, false, {});
  addBox(M.concrete, 109.633, 1.230, 255.553, 4.600, 0.080, 0.180, -0.858, false, {});
  addBox(M.brickNeo, 109.633, 0.950, 255.553, 0.300, 0.500, 1.600, -0.858, false, {});
  stats.steps++;
  // amph step row1 bay2 (tread, riser, nosing, joint)
  addBox(M.marble, 107.817, 1.050, 253.885, 4.600, 0.280, 1.700, -1.096, false, {});
  addBox(M.marbleDark, 107.817, 0.730, 253.885, 4.600, 0.400, 1.500, -1.096, false, {});
  addBox(M.concrete, 107.817, 1.230, 253.885, 4.600, 0.080, 0.180, -1.096, false, {});
  addBox(M.brickNeo, 107.817, 0.950, 253.885, 0.300, 0.500, 1.600, -1.096, false, {});
  stats.steps++;
  // amph step row1 bay3 (tread, riser, nosing, joint)
  addBox(M.marble, 106.685, 1.050, 251.998, 4.600, 0.280, 1.700, -1.333, false, {});
  addBox(M.marbleDark, 106.685, 0.730, 251.998, 4.600, 0.400, 1.500, -1.333, false, {});
  addBox(M.concrete, 106.685, 1.230, 251.998, 4.600, 0.080, 0.180, -1.333, false, {});
  addBox(M.brickNeo, 106.685, 0.950, 251.998, 0.300, 0.500, 1.600, -1.333, false, {});
  stats.steps++;
  // amph step row1 bay4 (tread, riser, nosing, joint)
  addBox(M.marble, 106.300, 1.050, 250.000, 4.600, 0.280, 1.700, -1.571, false, {});
  addBox(M.marbleDark, 106.300, 0.730, 250.000, 4.600, 0.400, 1.500, -1.571, false, {});
  addBox(M.concrete, 106.300, 1.230, 250.000, 4.600, 0.080, 0.180, -1.571, false, {});
  addBox(M.brickNeo, 106.300, 0.950, 250.000, 0.300, 0.500, 1.600, -1.571, false, {});
  stats.steps++;
  // amph step row1 bay5 (tread, riser, nosing, joint)
  addBox(M.marble, 106.685, 1.050, 248.002, 4.600, 0.280, 1.700, -1.808, false, {});
  addBox(M.marbleDark, 106.685, 0.730, 248.002, 4.600, 0.400, 1.500, -1.808, false, {});
  addBox(M.concrete, 106.685, 1.230, 248.002, 4.600, 0.080, 0.180, -1.808, false, {});
  addBox(M.brickNeo, 106.685, 0.950, 248.002, 0.300, 0.500, 1.600, -1.808, false, {});
  stats.steps++;
  // amph step row1 bay6 (tread, riser, nosing, joint)
  addBox(M.marble, 107.817, 1.050, 246.115, 4.600, 0.280, 1.700, -2.046, false, {});
  addBox(M.marbleDark, 107.817, 0.730, 246.115, 4.600, 0.400, 1.500, -2.046, false, {});
  addBox(M.concrete, 107.817, 1.230, 246.115, 4.600, 0.080, 0.180, -2.046, false, {});
  addBox(M.brickNeo, 107.817, 0.950, 246.115, 0.300, 0.500, 1.600, -2.046, false, {});
  stats.steps++;
  // amph step row1 bay7 (tread, riser, nosing, joint)
  addBox(M.marble, 109.633, 1.050, 244.447, 4.600, 0.280, 1.700, -2.283, false, {});
  addBox(M.marbleDark, 109.633, 0.730, 244.447, 4.600, 0.400, 1.500, -2.283, false, {});
  addBox(M.concrete, 109.633, 1.230, 244.447, 4.600, 0.080, 0.180, -2.283, false, {});
  addBox(M.brickNeo, 109.633, 0.950, 244.447, 0.300, 0.500, 1.600, -2.283, false, {});
  stats.steps++;
  // amph step row1 bay8 (tread, riser, nosing, joint)
  addBox(M.marble, 112.031, 1.050, 243.091, 4.600, 0.280, 1.700, -2.521, false, {});
  addBox(M.marbleDark, 112.031, 0.730, 243.091, 4.600, 0.400, 1.500, -2.521, false, {});
  addBox(M.concrete, 112.031, 1.230, 243.091, 4.600, 0.080, 0.180, -2.521, false, {});
  addBox(M.brickNeo, 112.031, 0.950, 243.091, 0.300, 0.500, 1.600, -2.521, false, {});
  stats.steps++;
  // amph step row2 bay0 (tread, riser, nosing, joint)
  addBox(M.marble, 111.042, 1.600, 257.766, 4.600, 0.280, 1.700, -0.621, false, {});
  addBox(M.marbleDark, 111.042, 1.280, 257.766, 4.600, 0.400, 1.500, -0.621, false, {});
  addBox(M.concrete, 111.042, 1.780, 257.766, 4.600, 0.080, 0.180, -0.621, false, {});
  addBox(M.brickNeo, 111.042, 1.500, 257.766, 0.300, 0.500, 1.600, -0.621, false, {});
  stats.steps++;
  // amph step row2 bay1 (tread, riser, nosing, joint)
  addBox(M.marble, 108.346, 1.600, 256.242, 4.600, 0.280, 1.700, -0.858, false, {});
  addBox(M.marbleDark, 108.346, 1.280, 256.242, 4.600, 0.400, 1.500, -0.858, false, {});
  addBox(M.concrete, 108.346, 1.780, 256.242, 4.600, 0.080, 0.180, -0.858, false, {});
  addBox(M.brickNeo, 108.346, 1.500, 256.242, 0.300, 0.500, 1.600, -0.858, false, {});
  stats.steps++;
  // amph step row2 bay2 (tread, riser, nosing, joint)
  addBox(M.marble, 106.305, 1.600, 254.367, 4.600, 0.280, 1.700, -1.096, false, {});
  addBox(M.marbleDark, 106.305, 1.280, 254.367, 4.600, 0.400, 1.500, -1.096, false, {});
  addBox(M.concrete, 106.305, 1.780, 254.367, 4.600, 0.080, 0.180, -1.096, false, {});
  addBox(M.brickNeo, 106.305, 1.500, 254.367, 0.300, 0.500, 1.600, -1.096, false, {});
  stats.steps++;
  // amph step row2 bay3 (tread, riser, nosing, joint)
  addBox(M.marble, 105.032, 1.600, 252.246, 4.600, 0.280, 1.700, -1.333, false, {});
  addBox(M.marbleDark, 105.032, 1.280, 252.246, 4.600, 0.400, 1.500, -1.333, false, {});
  addBox(M.concrete, 105.032, 1.780, 252.246, 4.600, 0.080, 0.180, -1.333, false, {});
  addBox(M.brickNeo, 105.032, 1.500, 252.246, 0.300, 0.500, 1.600, -1.333, false, {});
  stats.steps++;
  // amph step row2 bay4 (tread, riser, nosing, joint)
  addBox(M.marble, 104.600, 1.600, 250.000, 4.600, 0.280, 1.700, -1.571, false, {});
  addBox(M.marbleDark, 104.600, 1.280, 250.000, 4.600, 0.400, 1.500, -1.571, false, {});
  addBox(M.concrete, 104.600, 1.780, 250.000, 4.600, 0.080, 0.180, -1.571, false, {});
  addBox(M.brickNeo, 104.600, 1.500, 250.000, 0.300, 0.500, 1.600, -1.571, false, {});
  stats.steps++;
  // amph step row2 bay5 (tread, riser, nosing, joint)
  addBox(M.marble, 105.032, 1.600, 247.754, 4.600, 0.280, 1.700, -1.808, false, {});
  addBox(M.marbleDark, 105.032, 1.280, 247.754, 4.600, 0.400, 1.500, -1.808, false, {});
  addBox(M.concrete, 105.032, 1.780, 247.754, 4.600, 0.080, 0.180, -1.808, false, {});
  addBox(M.brickNeo, 105.032, 1.500, 247.754, 0.300, 0.500, 1.600, -1.808, false, {});
  stats.steps++;
  // amph step row2 bay6 (tread, riser, nosing, joint)
  addBox(M.marble, 106.305, 1.600, 245.633, 4.600, 0.280, 1.700, -2.046, false, {});
  addBox(M.marbleDark, 106.305, 1.280, 245.633, 4.600, 0.400, 1.500, -2.046, false, {});
  addBox(M.concrete, 106.305, 1.780, 245.633, 4.600, 0.080, 0.180, -2.046, false, {});
  addBox(M.brickNeo, 106.305, 1.500, 245.633, 0.300, 0.500, 1.600, -2.046, false, {});
  stats.steps++;
  // amph step row2 bay7 (tread, riser, nosing, joint)
  addBox(M.marble, 108.346, 1.600, 243.758, 4.600, 0.280, 1.700, -2.283, false, {});
  addBox(M.marbleDark, 108.346, 1.280, 243.758, 4.600, 0.400, 1.500, -2.283, false, {});
  addBox(M.concrete, 108.346, 1.780, 243.758, 4.600, 0.080, 0.180, -2.283, false, {});
  addBox(M.brickNeo, 108.346, 1.500, 243.758, 0.300, 0.500, 1.600, -2.283, false, {});
  stats.steps++;
  // amph step row2 bay8 (tread, riser, nosing, joint)
  addBox(M.marble, 111.042, 1.600, 242.234, 4.600, 0.280, 1.700, -2.521, false, {});
  addBox(M.marbleDark, 111.042, 1.280, 242.234, 4.600, 0.400, 1.500, -2.521, false, {});
  addBox(M.concrete, 111.042, 1.780, 242.234, 4.600, 0.080, 0.180, -2.521, false, {});
  addBox(M.brickNeo, 111.042, 1.500, 242.234, 0.300, 0.500, 1.600, -2.521, false, {});
  stats.steps++;
  // amph step row3 bay0 (tread, riser, nosing, joint)
  addBox(M.marble, 110.053, 2.150, 258.624, 4.600, 0.280, 1.700, -0.621, false, {});
  addBox(M.marbleDark, 110.053, 1.830, 258.624, 4.600, 0.400, 1.500, -0.621, false, {});
  addBox(M.concrete, 110.053, 2.330, 258.624, 4.600, 0.080, 0.180, -0.621, false, {});
  addBox(M.brickNeo, 110.053, 2.050, 258.624, 0.300, 0.500, 1.600, -0.621, false, {});
  stats.steps++;
  // amph step row3 bay1 (tread, riser, nosing, joint)
  addBox(M.marble, 107.060, 2.150, 256.931, 4.600, 0.280, 1.700, -0.858, false, {});
  addBox(M.marbleDark, 107.060, 1.830, 256.931, 4.600, 0.400, 1.500, -0.858, false, {});
  addBox(M.concrete, 107.060, 2.330, 256.931, 4.600, 0.080, 0.180, -0.858, false, {});
  addBox(M.brickNeo, 107.060, 2.050, 256.931, 0.300, 0.500, 1.600, -0.858, false, {});
  stats.steps++;
  // amph step row3 bay2 (tread, riser, nosing, joint)
  addBox(M.marble, 104.793, 2.150, 254.849, 4.600, 0.280, 1.700, -1.096, false, {});
  addBox(M.marbleDark, 104.793, 1.830, 254.849, 4.600, 0.400, 1.500, -1.096, false, {});
  addBox(M.concrete, 104.793, 2.330, 254.849, 4.600, 0.080, 0.180, -1.096, false, {});
  addBox(M.brickNeo, 104.793, 2.050, 254.849, 0.300, 0.500, 1.600, -1.096, false, {});
  stats.steps++;
  // amph step row3 bay3 (tread, riser, nosing, joint)
  addBox(M.marble, 103.380, 2.150, 252.494, 4.600, 0.280, 1.700, -1.333, false, {});
  addBox(M.marbleDark, 103.380, 1.830, 252.494, 4.600, 0.400, 1.500, -1.333, false, {});
  addBox(M.concrete, 103.380, 2.330, 252.494, 4.600, 0.080, 0.180, -1.333, false, {});
  addBox(M.brickNeo, 103.380, 2.050, 252.494, 0.300, 0.500, 1.600, -1.333, false, {});
  stats.steps++;
  // amph step row3 bay4 (tread, riser, nosing, joint)
  addBox(M.marble, 102.900, 2.150, 250.000, 4.600, 0.280, 1.700, -1.571, false, {});
  addBox(M.marbleDark, 102.900, 1.830, 250.000, 4.600, 0.400, 1.500, -1.571, false, {});
  addBox(M.concrete, 102.900, 2.330, 250.000, 4.600, 0.080, 0.180, -1.571, false, {});
  addBox(M.brickNeo, 102.900, 2.050, 250.000, 0.300, 0.500, 1.600, -1.571, false, {});
  stats.steps++;
  // amph step row3 bay5 (tread, riser, nosing, joint)
  addBox(M.marble, 103.380, 2.150, 247.506, 4.600, 0.280, 1.700, -1.808, false, {});
  addBox(M.marbleDark, 103.380, 1.830, 247.506, 4.600, 0.400, 1.500, -1.808, false, {});
  addBox(M.concrete, 103.380, 2.330, 247.506, 4.600, 0.080, 0.180, -1.808, false, {});
  addBox(M.brickNeo, 103.380, 2.050, 247.506, 0.300, 0.500, 1.600, -1.808, false, {});
  stats.steps++;
  // amph step row3 bay6 (tread, riser, nosing, joint)
  addBox(M.marble, 104.793, 2.150, 245.151, 4.600, 0.280, 1.700, -2.046, false, {});
  addBox(M.marbleDark, 104.793, 1.830, 245.151, 4.600, 0.400, 1.500, -2.046, false, {});
  addBox(M.concrete, 104.793, 2.330, 245.151, 4.600, 0.080, 0.180, -2.046, false, {});
  addBox(M.brickNeo, 104.793, 2.050, 245.151, 0.300, 0.500, 1.600, -2.046, false, {});
  stats.steps++;
  // amph step row3 bay7 (tread, riser, nosing, joint)
  addBox(M.marble, 107.060, 2.150, 243.069, 4.600, 0.280, 1.700, -2.283, false, {});
  addBox(M.marbleDark, 107.060, 1.830, 243.069, 4.600, 0.400, 1.500, -2.283, false, {});
  addBox(M.concrete, 107.060, 2.330, 243.069, 4.600, 0.080, 0.180, -2.283, false, {});
  addBox(M.brickNeo, 107.060, 2.050, 243.069, 0.300, 0.500, 1.600, -2.283, false, {});
  stats.steps++;
  // amph step row3 bay8 (tread, riser, nosing, joint)
  addBox(M.marble, 110.053, 2.150, 241.376, 4.600, 0.280, 1.700, -2.521, false, {});
  addBox(M.marbleDark, 110.053, 1.830, 241.376, 4.600, 0.400, 1.500, -2.521, false, {});
  addBox(M.concrete, 110.053, 2.330, 241.376, 4.600, 0.080, 0.180, -2.521, false, {});
  addBox(M.brickNeo, 110.053, 2.050, 241.376, 0.300, 0.500, 1.600, -2.521, false, {});
  stats.steps++;
  // amph step row4 bay0 (tread, riser, nosing, joint)
  addBox(M.marble, 109.064, 2.700, 259.481, 4.600, 0.280, 1.700, -0.621, false, {});
  addBox(M.marbleDark, 109.064, 2.380, 259.481, 4.600, 0.400, 1.500, -0.621, false, {});
  addBox(M.concrete, 109.064, 2.880, 259.481, 4.600, 0.080, 0.180, -0.621, false, {});
  addBox(M.brickNeo, 109.064, 2.600, 259.481, 0.300, 0.500, 1.600, -0.621, false, {});
  stats.steps++;
  // amph step row4 bay1 (tread, riser, nosing, joint)
  addBox(M.marble, 105.773, 2.700, 257.620, 4.600, 0.280, 1.700, -0.858, false, {});
  addBox(M.marbleDark, 105.773, 2.380, 257.620, 4.600, 0.400, 1.500, -0.858, false, {});
  addBox(M.concrete, 105.773, 2.880, 257.620, 4.600, 0.080, 0.180, -0.858, false, {});
  addBox(M.brickNeo, 105.773, 2.600, 257.620, 0.300, 0.500, 1.600, -0.858, false, {});
  stats.steps++;
  // amph step row4 bay2 (tread, riser, nosing, joint)
  addBox(M.marble, 103.281, 2.700, 255.331, 4.600, 0.280, 1.700, -1.096, false, {});
  addBox(M.marbleDark, 103.281, 2.380, 255.331, 4.600, 0.400, 1.500, -1.096, false, {});
  addBox(M.concrete, 103.281, 2.880, 255.331, 4.600, 0.080, 0.180, -1.096, false, {});
  addBox(M.brickNeo, 103.281, 2.600, 255.331, 0.300, 0.500, 1.600, -1.096, false, {});
  stats.steps++;
  // amph step row4 bay3 (tread, riser, nosing, joint)
  addBox(M.marble, 101.728, 2.700, 252.742, 4.600, 0.280, 1.700, -1.333, false, {});
  addBox(M.marbleDark, 101.728, 2.380, 252.742, 4.600, 0.400, 1.500, -1.333, false, {});
  addBox(M.concrete, 101.728, 2.880, 252.742, 4.600, 0.080, 0.180, -1.333, false, {});
  addBox(M.brickNeo, 101.728, 2.600, 252.742, 0.300, 0.500, 1.600, -1.333, false, {});
  stats.steps++;
  // amph step row4 bay4 (tread, riser, nosing, joint)
  addBox(M.marble, 101.200, 2.700, 250.000, 4.600, 0.280, 1.700, -1.571, false, {});
  addBox(M.marbleDark, 101.200, 2.380, 250.000, 4.600, 0.400, 1.500, -1.571, false, {});
  addBox(M.concrete, 101.200, 2.880, 250.000, 4.600, 0.080, 0.180, -1.571, false, {});
  addBox(M.brickNeo, 101.200, 2.600, 250.000, 0.300, 0.500, 1.600, -1.571, false, {});
  stats.steps++;
  // amph step row4 bay5 (tread, riser, nosing, joint)
  addBox(M.marble, 101.728, 2.700, 247.258, 4.600, 0.280, 1.700, -1.808, false, {});
  addBox(M.marbleDark, 101.728, 2.380, 247.258, 4.600, 0.400, 1.500, -1.808, false, {});
  addBox(M.concrete, 101.728, 2.880, 247.258, 4.600, 0.080, 0.180, -1.808, false, {});
  addBox(M.brickNeo, 101.728, 2.600, 247.258, 0.300, 0.500, 1.600, -1.808, false, {});
  stats.steps++;
  // amph step row4 bay6 (tread, riser, nosing, joint)
  addBox(M.marble, 103.281, 2.700, 244.669, 4.600, 0.280, 1.700, -2.046, false, {});
  addBox(M.marbleDark, 103.281, 2.380, 244.669, 4.600, 0.400, 1.500, -2.046, false, {});
  addBox(M.concrete, 103.281, 2.880, 244.669, 4.600, 0.080, 0.180, -2.046, false, {});
  addBox(M.brickNeo, 103.281, 2.600, 244.669, 0.300, 0.500, 1.600, -2.046, false, {});
  stats.steps++;
  // amph step row4 bay7 (tread, riser, nosing, joint)
  addBox(M.marble, 105.773, 2.700, 242.380, 4.600, 0.280, 1.700, -2.283, false, {});
  addBox(M.marbleDark, 105.773, 2.380, 242.380, 4.600, 0.400, 1.500, -2.283, false, {});
  addBox(M.concrete, 105.773, 2.880, 242.380, 4.600, 0.080, 0.180, -2.283, false, {});
  addBox(M.brickNeo, 105.773, 2.600, 242.380, 0.300, 0.500, 1.600, -2.283, false, {});
  stats.steps++;
  // amph step row4 bay8 (tread, riser, nosing, joint)
  addBox(M.marble, 109.064, 2.700, 240.519, 4.600, 0.280, 1.700, -2.521, false, {});
  addBox(M.marbleDark, 109.064, 2.380, 240.519, 4.600, 0.400, 1.500, -2.521, false, {});
  addBox(M.concrete, 109.064, 2.880, 240.519, 4.600, 0.080, 0.180, -2.521, false, {});
  addBox(M.brickNeo, 109.064, 2.600, 240.519, 0.300, 0.500, 1.600, -2.521, false, {});
  stats.steps++;
  // amph step row5 bay0 (tread, riser, nosing, joint)
  addBox(M.marble, 108.075, 3.250, 260.339, 4.600, 0.280, 1.700, -0.621, false, {});
  addBox(M.marbleDark, 108.075, 2.930, 260.339, 4.600, 0.400, 1.500, -0.621, false, {});
  addBox(M.concrete, 108.075, 3.430, 260.339, 4.600, 0.080, 0.180, -0.621, false, {});
  addBox(M.brickNeo, 108.075, 3.150, 260.339, 0.300, 0.500, 1.600, -0.621, false, {});
  stats.steps++;
  // amph step row5 bay1 (tread, riser, nosing, joint)
  addBox(M.marble, 104.487, 3.250, 258.309, 4.600, 0.280, 1.700, -0.858, false, {});
  addBox(M.marbleDark, 104.487, 2.930, 258.309, 4.600, 0.400, 1.500, -0.858, false, {});
  addBox(M.concrete, 104.487, 3.430, 258.309, 4.600, 0.080, 0.180, -0.858, false, {});
  addBox(M.brickNeo, 104.487, 3.150, 258.309, 0.300, 0.500, 1.600, -0.858, false, {});
  stats.steps++;
  // amph step row5 bay2 (tread, riser, nosing, joint)
  addBox(M.marble, 101.769, 3.250, 255.813, 4.600, 0.280, 1.700, -1.096, false, {});
  addBox(M.marbleDark, 101.769, 2.930, 255.813, 4.600, 0.400, 1.500, -1.096, false, {});
  addBox(M.concrete, 101.769, 3.430, 255.813, 4.600, 0.080, 0.180, -1.096, false, {});
  addBox(M.brickNeo, 101.769, 3.150, 255.813, 0.300, 0.500, 1.600, -1.096, false, {});
  stats.steps++;
  // amph step row5 bay3 (tread, riser, nosing, joint)
  addBox(M.marble, 100.075, 3.250, 252.990, 4.600, 0.280, 1.700, -1.333, false, {});
  addBox(M.marbleDark, 100.075, 2.930, 252.990, 4.600, 0.400, 1.500, -1.333, false, {});
  addBox(M.concrete, 100.075, 3.430, 252.990, 4.600, 0.080, 0.180, -1.333, false, {});
  addBox(M.brickNeo, 100.075, 3.150, 252.990, 0.300, 0.500, 1.600, -1.333, false, {});
  stats.steps++;
  // amph step row5 bay4 (tread, riser, nosing, joint)
  addBox(M.marble, 99.500, 3.250, 250.000, 4.600, 0.280, 1.700, -1.571, false, {});
  addBox(M.marbleDark, 99.500, 2.930, 250.000, 4.600, 0.400, 1.500, -1.571, false, {});
  addBox(M.concrete, 99.500, 3.430, 250.000, 4.600, 0.080, 0.180, -1.571, false, {});
  addBox(M.brickNeo, 99.500, 3.150, 250.000, 0.300, 0.500, 1.600, -1.571, false, {});
  stats.steps++;
  // amph step row5 bay5 (tread, riser, nosing, joint)
  addBox(M.marble, 100.075, 3.250, 247.010, 4.600, 0.280, 1.700, -1.808, false, {});
  addBox(M.marbleDark, 100.075, 2.930, 247.010, 4.600, 0.400, 1.500, -1.808, false, {});
  addBox(M.concrete, 100.075, 3.430, 247.010, 4.600, 0.080, 0.180, -1.808, false, {});
  addBox(M.brickNeo, 100.075, 3.150, 247.010, 0.300, 0.500, 1.600, -1.808, false, {});
  stats.steps++;
  // amph step row5 bay6 (tread, riser, nosing, joint)
  addBox(M.marble, 101.769, 3.250, 244.187, 4.600, 0.280, 1.700, -2.046, false, {});
  addBox(M.marbleDark, 101.769, 2.930, 244.187, 4.600, 0.400, 1.500, -2.046, false, {});
  addBox(M.concrete, 101.769, 3.430, 244.187, 4.600, 0.080, 0.180, -2.046, false, {});
  addBox(M.brickNeo, 101.769, 3.150, 244.187, 0.300, 0.500, 1.600, -2.046, false, {});
  stats.steps++;
  // amph step row5 bay7 (tread, riser, nosing, joint)
  addBox(M.marble, 104.487, 3.250, 241.691, 4.600, 0.280, 1.700, -2.283, false, {});
  addBox(M.marbleDark, 104.487, 2.930, 241.691, 4.600, 0.400, 1.500, -2.283, false, {});
  addBox(M.concrete, 104.487, 3.430, 241.691, 4.600, 0.080, 0.180, -2.283, false, {});
  addBox(M.brickNeo, 104.487, 3.150, 241.691, 0.300, 0.500, 1.600, -2.283, false, {});
  stats.steps++;
  // amph step row5 bay8 (tread, riser, nosing, joint)
  addBox(M.marble, 108.075, 3.250, 239.661, 4.600, 0.280, 1.700, -2.521, false, {});
  addBox(M.marbleDark, 108.075, 2.930, 239.661, 4.600, 0.400, 1.500, -2.521, false, {});
  addBox(M.concrete, 108.075, 3.430, 239.661, 4.600, 0.080, 0.180, -2.521, false, {});
  addBox(M.brickNeo, 108.075, 3.150, 239.661, 0.300, 0.500, 1.600, -2.521, false, {});
  stats.steps++;
  // amph step row6 bay0 (tread, riser, nosing, joint)
  addBox(M.marble, 107.087, 3.800, 261.196, 4.600, 0.280, 1.700, -0.621, false, {});
  addBox(M.marbleDark, 107.087, 3.480, 261.196, 4.600, 0.400, 1.500, -0.621, false, {});
  addBox(M.concrete, 107.087, 3.980, 261.196, 4.600, 0.080, 0.180, -0.621, false, {});
  addBox(M.brickNeo, 107.087, 3.700, 261.196, 0.300, 0.500, 1.600, -0.621, false, {});
  stats.steps++;
  // amph step row6 bay1 (tread, riser, nosing, joint)
  addBox(M.marble, 103.201, 3.800, 258.998, 4.600, 0.280, 1.700, -0.858, false, {});
  addBox(M.marbleDark, 103.201, 3.480, 258.998, 4.600, 0.400, 1.500, -0.858, false, {});
  addBox(M.concrete, 103.201, 3.980, 258.998, 4.600, 0.080, 0.180, -0.858, false, {});
  addBox(M.brickNeo, 103.201, 3.700, 258.998, 0.300, 0.500, 1.600, -0.858, false, {});
  stats.steps++;
  // amph step row6 bay2 (tread, riser, nosing, joint)
  addBox(M.marble, 100.258, 3.800, 256.295, 4.600, 0.280, 1.700, -1.096, false, {});
  addBox(M.marbleDark, 100.258, 3.480, 256.295, 4.600, 0.400, 1.500, -1.096, false, {});
  addBox(M.concrete, 100.258, 3.980, 256.295, 4.600, 0.080, 0.180, -1.096, false, {});
  addBox(M.brickNeo, 100.258, 3.700, 256.295, 0.300, 0.500, 1.600, -1.096, false, {});
  stats.steps++;
  // amph step row6 bay3 (tread, riser, nosing, joint)
  addBox(M.marble, 98.423, 3.800, 253.238, 4.600, 0.280, 1.700, -1.333, false, {});
  addBox(M.marbleDark, 98.423, 3.480, 253.238, 4.600, 0.400, 1.500, -1.333, false, {});
  addBox(M.concrete, 98.423, 3.980, 253.238, 4.600, 0.080, 0.180, -1.333, false, {});
  addBox(M.brickNeo, 98.423, 3.700, 253.238, 0.300, 0.500, 1.600, -1.333, false, {});
  stats.steps++;
  // amph step row6 bay4 (tread, riser, nosing, joint)
  addBox(M.marble, 97.800, 3.800, 250.000, 4.600, 0.280, 1.700, -1.571, false, {});
  addBox(M.marbleDark, 97.800, 3.480, 250.000, 4.600, 0.400, 1.500, -1.571, false, {});
  addBox(M.concrete, 97.800, 3.980, 250.000, 4.600, 0.080, 0.180, -1.571, false, {});
  addBox(M.brickNeo, 97.800, 3.700, 250.000, 0.300, 0.500, 1.600, -1.571, false, {});
  stats.steps++;
  // amph step row6 bay5 (tread, riser, nosing, joint)
  addBox(M.marble, 98.423, 3.800, 246.762, 4.600, 0.280, 1.700, -1.808, false, {});
  addBox(M.marbleDark, 98.423, 3.480, 246.762, 4.600, 0.400, 1.500, -1.808, false, {});
  addBox(M.concrete, 98.423, 3.980, 246.762, 4.600, 0.080, 0.180, -1.808, false, {});
  addBox(M.brickNeo, 98.423, 3.700, 246.762, 0.300, 0.500, 1.600, -1.808, false, {});
  stats.steps++;
  // amph step row6 bay6 (tread, riser, nosing, joint)
  addBox(M.marble, 100.258, 3.800, 243.705, 4.600, 0.280, 1.700, -2.046, false, {});
  addBox(M.marbleDark, 100.258, 3.480, 243.705, 4.600, 0.400, 1.500, -2.046, false, {});
  addBox(M.concrete, 100.258, 3.980, 243.705, 4.600, 0.080, 0.180, -2.046, false, {});
  addBox(M.brickNeo, 100.258, 3.700, 243.705, 0.300, 0.500, 1.600, -2.046, false, {});
  stats.steps++;
  // amph step row6 bay7 (tread, riser, nosing, joint)
  addBox(M.marble, 103.201, 3.800, 241.002, 4.600, 0.280, 1.700, -2.283, false, {});
  addBox(M.marbleDark, 103.201, 3.480, 241.002, 4.600, 0.400, 1.500, -2.283, false, {});
  addBox(M.concrete, 103.201, 3.980, 241.002, 4.600, 0.080, 0.180, -2.283, false, {});
  addBox(M.brickNeo, 103.201, 3.700, 241.002, 0.300, 0.500, 1.600, -2.283, false, {});
  stats.steps++;
  // amph step row6 bay8 (tread, riser, nosing, joint)
  addBox(M.marble, 107.087, 3.800, 238.804, 4.600, 0.280, 1.700, -2.521, false, {});
  addBox(M.marbleDark, 107.087, 3.480, 238.804, 4.600, 0.400, 1.500, -2.521, false, {});
  addBox(M.concrete, 107.087, 3.980, 238.804, 4.600, 0.080, 0.180, -2.521, false, {});
  addBox(M.brickNeo, 107.087, 3.700, 238.804, 0.300, 0.500, 1.600, -2.521, false, {});
  stats.steps++;
  // amph step row7 bay0 (tread, riser, nosing, joint)
  addBox(M.marble, 106.098, 4.350, 262.053, 4.600, 0.280, 1.700, -0.621, false, {});
  addBox(M.marbleDark, 106.098, 4.030, 262.053, 4.600, 0.400, 1.500, -0.621, false, {});
  addBox(M.concrete, 106.098, 4.530, 262.053, 4.600, 0.080, 0.180, -0.621, false, {});
  addBox(M.brickNeo, 106.098, 4.250, 262.053, 0.300, 0.500, 1.600, -0.621, false, {});
  stats.steps++;
  // amph step row7 bay1 (tread, riser, nosing, joint)
  addBox(M.marble, 101.914, 4.350, 259.687, 4.600, 0.280, 1.700, -0.858, false, {});
  addBox(M.marbleDark, 101.914, 4.030, 259.687, 4.600, 0.400, 1.500, -0.858, false, {});
  addBox(M.concrete, 101.914, 4.530, 259.687, 4.600, 0.080, 0.180, -0.858, false, {});
  addBox(M.brickNeo, 101.914, 4.250, 259.687, 0.300, 0.500, 1.600, -0.858, false, {});
  stats.steps++;
  // amph step row7 bay2 (tread, riser, nosing, joint)
  addBox(M.marble, 98.746, 4.350, 256.777, 4.600, 0.280, 1.700, -1.096, false, {});
  addBox(M.marbleDark, 98.746, 4.030, 256.777, 4.600, 0.400, 1.500, -1.096, false, {});
  addBox(M.concrete, 98.746, 4.530, 256.777, 4.600, 0.080, 0.180, -1.096, false, {});
  addBox(M.brickNeo, 98.746, 4.250, 256.777, 0.300, 0.500, 1.600, -1.096, false, {});
  stats.steps++;
  // amph step row7 bay3 (tread, riser, nosing, joint)
  addBox(M.marble, 96.771, 4.350, 253.486, 4.600, 0.280, 1.700, -1.333, false, {});
  addBox(M.marbleDark, 96.771, 4.030, 253.486, 4.600, 0.400, 1.500, -1.333, false, {});
  addBox(M.concrete, 96.771, 4.530, 253.486, 4.600, 0.080, 0.180, -1.333, false, {});
  addBox(M.brickNeo, 96.771, 4.250, 253.486, 0.300, 0.500, 1.600, -1.333, false, {});
  stats.steps++;
  // amph step row7 bay4 (tread, riser, nosing, joint)
  addBox(M.marble, 96.100, 4.350, 250.000, 4.600, 0.280, 1.700, -1.571, false, {});
  addBox(M.marbleDark, 96.100, 4.030, 250.000, 4.600, 0.400, 1.500, -1.571, false, {});
  addBox(M.concrete, 96.100, 4.530, 250.000, 4.600, 0.080, 0.180, -1.571, false, {});
  addBox(M.brickNeo, 96.100, 4.250, 250.000, 0.300, 0.500, 1.600, -1.571, false, {});
  stats.steps++;
  // amph step row7 bay5 (tread, riser, nosing, joint)
  addBox(M.marble, 96.771, 4.350, 246.514, 4.600, 0.280, 1.700, -1.808, false, {});
  addBox(M.marbleDark, 96.771, 4.030, 246.514, 4.600, 0.400, 1.500, -1.808, false, {});
  addBox(M.concrete, 96.771, 4.530, 246.514, 4.600, 0.080, 0.180, -1.808, false, {});
  addBox(M.brickNeo, 96.771, 4.250, 246.514, 0.300, 0.500, 1.600, -1.808, false, {});
  stats.steps++;
  // amph step row7 bay6 (tread, riser, nosing, joint)
  addBox(M.marble, 98.746, 4.350, 243.223, 4.600, 0.280, 1.700, -2.046, false, {});
  addBox(M.marbleDark, 98.746, 4.030, 243.223, 4.600, 0.400, 1.500, -2.046, false, {});
  addBox(M.concrete, 98.746, 4.530, 243.223, 4.600, 0.080, 0.180, -2.046, false, {});
  addBox(M.brickNeo, 98.746, 4.250, 243.223, 0.300, 0.500, 1.600, -2.046, false, {});
  stats.steps++;
  // amph step row7 bay7 (tread, riser, nosing, joint)
  addBox(M.marble, 101.914, 4.350, 240.313, 4.600, 0.280, 1.700, -2.283, false, {});
  addBox(M.marbleDark, 101.914, 4.030, 240.313, 4.600, 0.400, 1.500, -2.283, false, {});
  addBox(M.concrete, 101.914, 4.530, 240.313, 4.600, 0.080, 0.180, -2.283, false, {});
  addBox(M.brickNeo, 101.914, 4.250, 240.313, 0.300, 0.500, 1.600, -2.283, false, {});
  stats.steps++;
  // amph step row7 bay8 (tread, riser, nosing, joint)
  addBox(M.marble, 106.098, 4.350, 237.947, 4.600, 0.280, 1.700, -2.521, false, {});
  addBox(M.marbleDark, 106.098, 4.030, 237.947, 4.600, 0.400, 1.500, -2.521, false, {});
  addBox(M.concrete, 106.098, 4.530, 237.947, 4.600, 0.080, 0.180, -2.521, false, {});
  addBox(M.brickNeo, 106.098, 4.250, 237.947, 0.300, 0.500, 1.600, -2.521, false, {});
  stats.steps++;
  // amph step row8 bay0 (tread, riser, nosing, joint)
  addBox(M.marble, 105.109, 4.900, 262.911, 4.600, 0.280, 1.700, -0.621, false, {});
  addBox(M.marbleDark, 105.109, 4.580, 262.911, 4.600, 0.400, 1.500, -0.621, false, {});
  addBox(M.concrete, 105.109, 5.080, 262.911, 4.600, 0.080, 0.180, -0.621, false, {});
  addBox(M.brickNeo, 105.109, 4.800, 262.911, 0.300, 0.500, 1.600, -0.621, false, {});
  stats.steps++;
  // amph step row8 bay1 (tread, riser, nosing, joint)
  addBox(M.marble, 100.628, 4.900, 260.376, 4.600, 0.280, 1.700, -0.858, false, {});
  addBox(M.marbleDark, 100.628, 4.580, 260.376, 4.600, 0.400, 1.500, -0.858, false, {});
  addBox(M.concrete, 100.628, 5.080, 260.376, 4.600, 0.080, 0.180, -0.858, false, {});
  addBox(M.brickNeo, 100.628, 4.800, 260.376, 0.300, 0.500, 1.600, -0.858, false, {});
  stats.steps++;
  // amph step row8 bay2 (tread, riser, nosing, joint)
  addBox(M.marble, 97.234, 4.900, 257.259, 4.600, 0.280, 1.700, -1.096, false, {});
  addBox(M.marbleDark, 97.234, 4.580, 257.259, 4.600, 0.400, 1.500, -1.096, false, {});
  addBox(M.concrete, 97.234, 5.080, 257.259, 4.600, 0.080, 0.180, -1.096, false, {});
  addBox(M.brickNeo, 97.234, 4.800, 257.259, 0.300, 0.500, 1.600, -1.096, false, {});
  stats.steps++;
  // amph step row8 bay3 (tread, riser, nosing, joint)
  addBox(M.marble, 95.119, 4.900, 253.734, 4.600, 0.280, 1.700, -1.333, false, {});
  addBox(M.marbleDark, 95.119, 4.580, 253.734, 4.600, 0.400, 1.500, -1.333, false, {});
  addBox(M.concrete, 95.119, 5.080, 253.734, 4.600, 0.080, 0.180, -1.333, false, {});
  addBox(M.brickNeo, 95.119, 4.800, 253.734, 0.300, 0.500, 1.600, -1.333, false, {});
  stats.steps++;
  // amph step row8 bay4 (tread, riser, nosing, joint)
  addBox(M.marble, 94.400, 4.900, 250.000, 4.600, 0.280, 1.700, -1.571, false, {});
  addBox(M.marbleDark, 94.400, 4.580, 250.000, 4.600, 0.400, 1.500, -1.571, false, {});
  addBox(M.concrete, 94.400, 5.080, 250.000, 4.600, 0.080, 0.180, -1.571, false, {});
  addBox(M.brickNeo, 94.400, 4.800, 250.000, 0.300, 0.500, 1.600, -1.571, false, {});
  stats.steps++;
  // amph step row8 bay5 (tread, riser, nosing, joint)
  addBox(M.marble, 95.119, 4.900, 246.266, 4.600, 0.280, 1.700, -1.808, false, {});
  addBox(M.marbleDark, 95.119, 4.580, 246.266, 4.600, 0.400, 1.500, -1.808, false, {});
  addBox(M.concrete, 95.119, 5.080, 246.266, 4.600, 0.080, 0.180, -1.808, false, {});
  addBox(M.brickNeo, 95.119, 4.800, 246.266, 0.300, 0.500, 1.600, -1.808, false, {});
  stats.steps++;
  // amph step row8 bay6 (tread, riser, nosing, joint)
  addBox(M.marble, 97.234, 4.900, 242.741, 4.600, 0.280, 1.700, -2.046, false, {});
  addBox(M.marbleDark, 97.234, 4.580, 242.741, 4.600, 0.400, 1.500, -2.046, false, {});
  addBox(M.concrete, 97.234, 5.080, 242.741, 4.600, 0.080, 0.180, -2.046, false, {});
  addBox(M.brickNeo, 97.234, 4.800, 242.741, 0.300, 0.500, 1.600, -2.046, false, {});
  stats.steps++;
  // amph step row8 bay7 (tread, riser, nosing, joint)
  addBox(M.marble, 100.628, 4.900, 239.624, 4.600, 0.280, 1.700, -2.283, false, {});
  addBox(M.marbleDark, 100.628, 4.580, 239.624, 4.600, 0.400, 1.500, -2.283, false, {});
  addBox(M.concrete, 100.628, 5.080, 239.624, 4.600, 0.080, 0.180, -2.283, false, {});
  addBox(M.brickNeo, 100.628, 4.800, 239.624, 0.300, 0.500, 1.600, -2.283, false, {});
  stats.steps++;
  // amph step row8 bay8 (tread, riser, nosing, joint)
  addBox(M.marble, 105.109, 4.900, 237.089, 4.600, 0.280, 1.700, -2.521, false, {});
  addBox(M.marbleDark, 105.109, 4.580, 237.089, 4.600, 0.400, 1.500, -2.521, false, {});
  addBox(M.concrete, 105.109, 5.080, 237.089, 4.600, 0.080, 0.180, -2.521, false, {});
  addBox(M.brickNeo, 105.109, 4.800, 237.089, 0.300, 0.500, 1.600, -2.521, false, {});
  stats.steps++;
  // amph step row9 bay0 (tread, riser, nosing, joint)
  addBox(M.marble, 104.120, 5.450, 263.768, 4.600, 0.280, 1.700, -0.621, false, {});
  addBox(M.marbleDark, 104.120, 5.130, 263.768, 4.600, 0.400, 1.500, -0.621, false, {});
  addBox(M.concrete, 104.120, 5.630, 263.768, 4.600, 0.080, 0.180, -0.621, false, {});
  addBox(M.brickNeo, 104.120, 5.350, 263.768, 0.300, 0.500, 1.600, -0.621, false, {});
  stats.steps++;
  // amph step row9 bay1 (tread, riser, nosing, joint)
  addBox(M.marble, 99.341, 5.450, 261.065, 4.600, 0.280, 1.700, -0.858, false, {});
  addBox(M.marbleDark, 99.341, 5.130, 261.065, 4.600, 0.400, 1.500, -0.858, false, {});
  addBox(M.concrete, 99.341, 5.630, 261.065, 4.600, 0.080, 0.180, -0.858, false, {});
  addBox(M.brickNeo, 99.341, 5.350, 261.065, 0.300, 0.500, 1.600, -0.858, false, {});
  stats.steps++;
  // amph step row9 bay2 (tread, riser, nosing, joint)
  addBox(M.marble, 95.722, 5.450, 257.741, 4.600, 0.280, 1.700, -1.096, false, {});
  addBox(M.marbleDark, 95.722, 5.130, 257.741, 4.600, 0.400, 1.500, -1.096, false, {});
  addBox(M.concrete, 95.722, 5.630, 257.741, 4.600, 0.080, 0.180, -1.096, false, {});
  addBox(M.brickNeo, 95.722, 5.350, 257.741, 0.300, 0.500, 1.600, -1.096, false, {});
  stats.steps++;
  // amph step row9 bay3 (tread, riser, nosing, joint)
  addBox(M.marble, 93.466, 5.450, 253.982, 4.600, 0.280, 1.700, -1.333, false, {});
  addBox(M.marbleDark, 93.466, 5.130, 253.982, 4.600, 0.400, 1.500, -1.333, false, {});
  addBox(M.concrete, 93.466, 5.630, 253.982, 4.600, 0.080, 0.180, -1.333, false, {});
  addBox(M.brickNeo, 93.466, 5.350, 253.982, 0.300, 0.500, 1.600, -1.333, false, {});
  stats.steps++;
  // amph step row9 bay4 (tread, riser, nosing, joint)
  addBox(M.marble, 92.700, 5.450, 250.000, 4.600, 0.280, 1.700, -1.571, false, {});
  addBox(M.marbleDark, 92.700, 5.130, 250.000, 4.600, 0.400, 1.500, -1.571, false, {});
  addBox(M.concrete, 92.700, 5.630, 250.000, 4.600, 0.080, 0.180, -1.571, false, {});
  addBox(M.brickNeo, 92.700, 5.350, 250.000, 0.300, 0.500, 1.600, -1.571, false, {});
  stats.steps++;
  // amph step row9 bay5 (tread, riser, nosing, joint)
  addBox(M.marble, 93.466, 5.450, 246.018, 4.600, 0.280, 1.700, -1.808, false, {});
  addBox(M.marbleDark, 93.466, 5.130, 246.018, 4.600, 0.400, 1.500, -1.808, false, {});
  addBox(M.concrete, 93.466, 5.630, 246.018, 4.600, 0.080, 0.180, -1.808, false, {});
  addBox(M.brickNeo, 93.466, 5.350, 246.018, 0.300, 0.500, 1.600, -1.808, false, {});
  stats.steps++;
  // amph step row9 bay6 (tread, riser, nosing, joint)
  addBox(M.marble, 95.722, 5.450, 242.259, 4.600, 0.280, 1.700, -2.046, false, {});
  addBox(M.marbleDark, 95.722, 5.130, 242.259, 4.600, 0.400, 1.500, -2.046, false, {});
  addBox(M.concrete, 95.722, 5.630, 242.259, 4.600, 0.080, 0.180, -2.046, false, {});
  addBox(M.brickNeo, 95.722, 5.350, 242.259, 0.300, 0.500, 1.600, -2.046, false, {});
  stats.steps++;
  // amph step row9 bay7 (tread, riser, nosing, joint)
  addBox(M.marble, 99.341, 5.450, 238.935, 4.600, 0.280, 1.700, -2.283, false, {});
  addBox(M.marbleDark, 99.341, 5.130, 238.935, 4.600, 0.400, 1.500, -2.283, false, {});
  addBox(M.concrete, 99.341, 5.630, 238.935, 4.600, 0.080, 0.180, -2.283, false, {});
  addBox(M.brickNeo, 99.341, 5.350, 238.935, 0.300, 0.500, 1.600, -2.283, false, {});
  stats.steps++;
  // amph step row9 bay8 (tread, riser, nosing, joint)
  addBox(M.marble, 104.120, 5.450, 236.232, 4.600, 0.280, 1.700, -2.521, false, {});
  addBox(M.marbleDark, 104.120, 5.130, 236.232, 4.600, 0.400, 1.500, -2.521, false, {});
  addBox(M.concrete, 104.120, 5.630, 236.232, 4.600, 0.080, 0.180, -2.521, false, {});
  addBox(M.brickNeo, 104.120, 5.350, 236.232, 0.300, 0.500, 1.600, -2.521, false, {});
  stats.steps++;
  // amph step row10 bay0 (tread, riser, nosing, joint)
  addBox(M.marble, 103.131, 6.000, 264.625, 4.600, 0.280, 1.700, -0.621, false, {});
  addBox(M.marbleDark, 103.131, 5.680, 264.625, 4.600, 0.400, 1.500, -0.621, false, {});
  addBox(M.concrete, 103.131, 6.180, 264.625, 4.600, 0.080, 0.180, -0.621, false, {});
  addBox(M.brickNeo, 103.131, 5.900, 264.625, 0.300, 0.500, 1.600, -0.621, false, {});
  stats.steps++;
  // amph step row10 bay1 (tread, riser, nosing, joint)
  addBox(M.marble, 98.055, 6.000, 261.754, 4.600, 0.280, 1.700, -0.858, false, {});
  addBox(M.marbleDark, 98.055, 5.680, 261.754, 4.600, 0.400, 1.500, -0.858, false, {});
  addBox(M.concrete, 98.055, 6.180, 261.754, 4.600, 0.080, 0.180, -0.858, false, {});
  addBox(M.brickNeo, 98.055, 5.900, 261.754, 0.300, 0.500, 1.600, -0.858, false, {});
  stats.steps++;
  // amph step row10 bay2 (tread, riser, nosing, joint)
  addBox(M.marble, 94.211, 6.000, 258.223, 4.600, 0.280, 1.700, -1.096, false, {});
  addBox(M.marbleDark, 94.211, 5.680, 258.223, 4.600, 0.400, 1.500, -1.096, false, {});
  addBox(M.concrete, 94.211, 6.180, 258.223, 4.600, 0.080, 0.180, -1.096, false, {});
  addBox(M.brickNeo, 94.211, 5.900, 258.223, 0.300, 0.500, 1.600, -1.096, false, {});
  stats.steps++;
  // amph step row10 bay3 (tread, riser, nosing, joint)
  addBox(M.marble, 91.814, 6.000, 254.230, 4.600, 0.280, 1.700, -1.333, false, {});
  addBox(M.marbleDark, 91.814, 5.680, 254.230, 4.600, 0.400, 1.500, -1.333, false, {});
  addBox(M.concrete, 91.814, 6.180, 254.230, 4.600, 0.080, 0.180, -1.333, false, {});
  addBox(M.brickNeo, 91.814, 5.900, 254.230, 0.300, 0.500, 1.600, -1.333, false, {});
  stats.steps++;
  // amph step row10 bay4 (tread, riser, nosing, joint)
  addBox(M.marble, 91.000, 6.000, 250.000, 4.600, 0.280, 1.700, -1.571, false, {});
  addBox(M.marbleDark, 91.000, 5.680, 250.000, 4.600, 0.400, 1.500, -1.571, false, {});
  addBox(M.concrete, 91.000, 6.180, 250.000, 4.600, 0.080, 0.180, -1.571, false, {});
  addBox(M.brickNeo, 91.000, 5.900, 250.000, 0.300, 0.500, 1.600, -1.571, false, {});
  stats.steps++;
  // amph step row10 bay5 (tread, riser, nosing, joint)
  addBox(M.marble, 91.814, 6.000, 245.770, 4.600, 0.280, 1.700, -1.808, false, {});
  addBox(M.marbleDark, 91.814, 5.680, 245.770, 4.600, 0.400, 1.500, -1.808, false, {});
  addBox(M.concrete, 91.814, 6.180, 245.770, 4.600, 0.080, 0.180, -1.808, false, {});
  addBox(M.brickNeo, 91.814, 5.900, 245.770, 0.300, 0.500, 1.600, -1.808, false, {});
  stats.steps++;
  // amph step row10 bay6 (tread, riser, nosing, joint)
  addBox(M.marble, 94.211, 6.000, 241.777, 4.600, 0.280, 1.700, -2.046, false, {});
  addBox(M.marbleDark, 94.211, 5.680, 241.777, 4.600, 0.400, 1.500, -2.046, false, {});
  addBox(M.concrete, 94.211, 6.180, 241.777, 4.600, 0.080, 0.180, -2.046, false, {});
  addBox(M.brickNeo, 94.211, 5.900, 241.777, 0.300, 0.500, 1.600, -2.046, false, {});
  stats.steps++;
  // amph step row10 bay7 (tread, riser, nosing, joint)
  addBox(M.marble, 98.055, 6.000, 238.246, 4.600, 0.280, 1.700, -2.283, false, {});
  addBox(M.marbleDark, 98.055, 5.680, 238.246, 4.600, 0.400, 1.500, -2.283, false, {});
  addBox(M.concrete, 98.055, 6.180, 238.246, 4.600, 0.080, 0.180, -2.283, false, {});
  addBox(M.brickNeo, 98.055, 5.900, 238.246, 0.300, 0.500, 1.600, -2.283, false, {});
  stats.steps++;
  // amph step row10 bay8 (tread, riser, nosing, joint)
  addBox(M.marble, 103.131, 6.000, 235.375, 4.600, 0.280, 1.700, -2.521, false, {});
  addBox(M.marbleDark, 103.131, 5.680, 235.375, 4.600, 0.400, 1.500, -2.521, false, {});
  addBox(M.concrete, 103.131, 6.180, 235.375, 4.600, 0.080, 0.180, -2.521, false, {});
  addBox(M.brickNeo, 103.131, 5.900, 235.375, 0.300, 0.500, 1.600, -2.521, false, {});
  stats.steps++;
  // amph step row11 bay0 (tread, riser, nosing, joint)
  addBox(M.marble, 102.142, 6.550, 265.483, 4.600, 0.280, 1.700, -0.621, false, {});
  addBox(M.marbleDark, 102.142, 6.230, 265.483, 4.600, 0.400, 1.500, -0.621, false, {});
  addBox(M.concrete, 102.142, 6.730, 265.483, 4.600, 0.080, 0.180, -0.621, false, {});
  addBox(M.brickNeo, 102.142, 6.450, 265.483, 0.300, 0.500, 1.600, -0.621, false, {});
  stats.steps++;
  // amph step row11 bay1 (tread, riser, nosing, joint)
  addBox(M.marble, 96.768, 6.550, 262.443, 4.600, 0.280, 1.700, -0.858, false, {});
  addBox(M.marbleDark, 96.768, 6.230, 262.443, 4.600, 0.400, 1.500, -0.858, false, {});
  addBox(M.concrete, 96.768, 6.730, 262.443, 4.600, 0.080, 0.180, -0.858, false, {});
  addBox(M.brickNeo, 96.768, 6.450, 262.443, 0.300, 0.500, 1.600, -0.858, false, {});
  stats.steps++;
  // amph step row11 bay2 (tread, riser, nosing, joint)
  addBox(M.marble, 92.699, 6.550, 258.705, 4.600, 0.280, 1.700, -1.096, false, {});
  addBox(M.marbleDark, 92.699, 6.230, 258.705, 4.600, 0.400, 1.500, -1.096, false, {});
  addBox(M.concrete, 92.699, 6.730, 258.705, 4.600, 0.080, 0.180, -1.096, false, {});
  addBox(M.brickNeo, 92.699, 6.450, 258.705, 0.300, 0.500, 1.600, -1.096, false, {});
  stats.steps++;
  // amph step row11 bay3 (tread, riser, nosing, joint)
  addBox(M.marble, 90.162, 6.550, 254.478, 4.600, 0.280, 1.700, -1.333, false, {});
  addBox(M.marbleDark, 90.162, 6.230, 254.478, 4.600, 0.400, 1.500, -1.333, false, {});
  addBox(M.concrete, 90.162, 6.730, 254.478, 4.600, 0.080, 0.180, -1.333, false, {});
  addBox(M.brickNeo, 90.162, 6.450, 254.478, 0.300, 0.500, 1.600, -1.333, false, {});
  stats.steps++;
  // amph step row11 bay4 (tread, riser, nosing, joint)
  addBox(M.marble, 89.300, 6.550, 250.000, 4.600, 0.280, 1.700, -1.571, false, {});
  addBox(M.marbleDark, 89.300, 6.230, 250.000, 4.600, 0.400, 1.500, -1.571, false, {});
  addBox(M.concrete, 89.300, 6.730, 250.000, 4.600, 0.080, 0.180, -1.571, false, {});
  addBox(M.brickNeo, 89.300, 6.450, 250.000, 0.300, 0.500, 1.600, -1.571, false, {});
  stats.steps++;
  // amph step row11 bay5 (tread, riser, nosing, joint)
  addBox(M.marble, 90.162, 6.550, 245.522, 4.600, 0.280, 1.700, -1.808, false, {});
  addBox(M.marbleDark, 90.162, 6.230, 245.522, 4.600, 0.400, 1.500, -1.808, false, {});
  addBox(M.concrete, 90.162, 6.730, 245.522, 4.600, 0.080, 0.180, -1.808, false, {});
  addBox(M.brickNeo, 90.162, 6.450, 245.522, 0.300, 0.500, 1.600, -1.808, false, {});
  stats.steps++;
  // amph step row11 bay6 (tread, riser, nosing, joint)
  addBox(M.marble, 92.699, 6.550, 241.295, 4.600, 0.280, 1.700, -2.046, false, {});
  addBox(M.marbleDark, 92.699, 6.230, 241.295, 4.600, 0.400, 1.500, -2.046, false, {});
  addBox(M.concrete, 92.699, 6.730, 241.295, 4.600, 0.080, 0.180, -2.046, false, {});
  addBox(M.brickNeo, 92.699, 6.450, 241.295, 0.300, 0.500, 1.600, -2.046, false, {});
  stats.steps++;
  // amph step row11 bay7 (tread, riser, nosing, joint)
  addBox(M.marble, 96.768, 6.550, 237.557, 4.600, 0.280, 1.700, -2.283, false, {});
  addBox(M.marbleDark, 96.768, 6.230, 237.557, 4.600, 0.400, 1.500, -2.283, false, {});
  addBox(M.concrete, 96.768, 6.730, 237.557, 4.600, 0.080, 0.180, -2.283, false, {});
  addBox(M.brickNeo, 96.768, 6.450, 237.557, 0.300, 0.500, 1.600, -2.283, false, {});
  stats.steps++;
  // amph step row11 bay8 (tread, riser, nosing, joint)
  addBox(M.marble, 102.142, 6.550, 234.517, 4.600, 0.280, 1.700, -2.521, false, {});
  addBox(M.marbleDark, 102.142, 6.230, 234.517, 4.600, 0.400, 1.500, -2.521, false, {});
  addBox(M.concrete, 102.142, 6.730, 234.517, 4.600, 0.080, 0.180, -2.521, false, {});
  addBox(M.brickNeo, 102.142, 6.450, 234.517, 0.300, 0.500, 1.600, -2.521, false, {});
  stats.steps++;
  // amph aisle 0 (stair stringer, treads, double rail, newel posts, glow strip)
  addBox(M.marbleDark, 120.000, 0.500, 250.000, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 1.050, 248.950, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 1.600, 247.900, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 2.150, 246.850, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 2.700, 245.800, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 3.250, 244.750, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 3.800, 243.700, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 4.350, 242.650, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 4.900, 241.600, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 5.450, 240.550, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 6.000, 239.500, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 6.550, 238.450, 1.400, 0.280, 1.000, 0.000, false, {});
  addCyl(M.steel, 118.900, 1.600, 250.000, 0.140, 1.100, false, {});
  addSphere(M.steel, 118.900, 2.200, 250.000, 0.200, 0.200, 0.200);
  addCyl(M.steel, 118.900, 2.700, 247.900, 0.140, 1.100, false, {});
  addSphere(M.steel, 118.900, 3.300, 247.900, 0.200, 0.200, 0.200);
  addCyl(M.steel, 118.900, 3.800, 245.800, 0.140, 1.100, false, {});
  addSphere(M.steel, 118.900, 4.400, 245.800, 0.200, 0.200, 0.200);
  addCyl(M.steel, 118.900, 4.900, 243.700, 0.140, 1.100, false, {});
  addSphere(M.steel, 118.900, 5.500, 243.700, 0.200, 0.200, 0.200);
  addCyl(M.steel, 118.900, 6.000, 241.600, 0.140, 1.100, false, {});
  addSphere(M.steel, 118.900, 6.600, 241.600, 0.200, 0.200, 0.200);
  addCyl(M.steel, 118.900, 7.100, 239.500, 0.140, 1.100, false, {});
  addSphere(M.steel, 118.900, 7.700, 239.500, 0.200, 0.200, 0.200);
  addBox(M.steel, 118.900, 4.400, 244.500, 0.120, 0.120, 12.500, 0.000, false, {});
  addBox(M.neonCyan, 118.900, 4.280, 244.500, 0.060, 0.060, 12.500, 0.000, false, {});
  stats.rails++;
  // amph aisle 1 (stair stringer, treads, double rail, newel posts, glow strip)
  addBox(M.marbleDark, 120.000, 0.500, 250.000, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 1.050, 248.950, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 1.600, 247.900, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 2.150, 246.850, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 2.700, 245.800, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 3.250, 244.750, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 3.800, 243.700, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 4.350, 242.650, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 4.900, 241.600, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 5.450, 240.550, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 6.000, 239.500, 1.400, 0.280, 1.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 6.550, 238.450, 1.400, 0.280, 1.000, 0.000, false, {});
  addCyl(M.steel, 121.100, 1.600, 250.000, 0.140, 1.100, false, {});
  addSphere(M.steel, 121.100, 2.200, 250.000, 0.200, 0.200, 0.200);
  addCyl(M.steel, 121.100, 2.700, 247.900, 0.140, 1.100, false, {});
  addSphere(M.steel, 121.100, 3.300, 247.900, 0.200, 0.200, 0.200);
  addCyl(M.steel, 121.100, 3.800, 245.800, 0.140, 1.100, false, {});
  addSphere(M.steel, 121.100, 4.400, 245.800, 0.200, 0.200, 0.200);
  addCyl(M.steel, 121.100, 4.900, 243.700, 0.140, 1.100, false, {});
  addSphere(M.steel, 121.100, 5.500, 243.700, 0.200, 0.200, 0.200);
  addCyl(M.steel, 121.100, 6.000, 241.600, 0.140, 1.100, false, {});
  addSphere(M.steel, 121.100, 6.600, 241.600, 0.200, 0.200, 0.200);
  addCyl(M.steel, 121.100, 7.100, 239.500, 0.140, 1.100, false, {});
  addSphere(M.steel, 121.100, 7.700, 239.500, 0.200, 0.200, 0.200);
  addBox(M.steel, 121.100, 4.400, 244.500, 0.120, 0.120, 12.500, 0.000, false, {});
  addBox(M.neonCyan, 121.100, 4.280, 244.500, 0.060, 0.060, 12.500, 0.000, false, {});
  stats.rails++;
  // amph stage (platform, deck boards, skirting, corner trims, footlight row, mic posts)
  addSurfaceBox(120.000, 0.100, 259.500, 16.000, 0.500, 8.000, 0.000, { kind: 'courtyard' });
  addBox(M.concrete, 120.000, 0.350, 259.500, 16.000, 0.700, 8.000, 0.000, true, { kind: 'stage' });
  addBox(M.trunk, 112.800, 0.760, 259.500, 1.400, 0.080, 8.000, 0.000, false, {});
  addBox(M.trunk, 114.400, 0.760, 259.500, 1.400, 0.080, 8.000, 0.000, false, {});
  addBox(M.trunk, 116.000, 0.760, 259.500, 1.400, 0.080, 8.000, 0.000, false, {});
  addBox(M.trunk, 117.600, 0.760, 259.500, 1.400, 0.080, 8.000, 0.000, false, {});
  addBox(M.trunk, 119.200, 0.760, 259.500, 1.400, 0.080, 8.000, 0.000, false, {});
  addBox(M.trunk, 120.800, 0.760, 259.500, 1.400, 0.080, 8.000, 0.000, false, {});
  addBox(M.trunk, 122.400, 0.760, 259.500, 1.400, 0.080, 8.000, 0.000, false, {});
  addBox(M.trunk, 124.000, 0.760, 259.500, 1.400, 0.080, 8.000, 0.000, false, {});
  addBox(M.trunk, 125.600, 0.760, 259.500, 1.400, 0.080, 8.000, 0.000, false, {});
  addBox(M.trunk, 127.200, 0.760, 259.500, 1.400, 0.080, 8.000, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 0.500, 255.500, 16.200, 0.500, 0.250, 0.000, false, {});
  addBox(M.marbleDark, 112.000, 0.500, 259.500, 0.250, 0.500, 8.000, 0.000, false, {});
  addBox(M.marbleDark, 128.000, 0.500, 259.500, 0.250, 0.500, 8.000, 0.000, false, {});
  addBox(M.neonGold, 120.000, 0.780, 255.500, 16.200, 0.080, 0.100, 0.000, false, {});
  // amph footlight 0 (housing, hood, glow lens)
  addBox(M.signalHousing, 113.000, 0.900, 256.100, 0.400, 0.300, 0.300, 0.000, false, {});
  addSphere(M.lampGlow, 113.000, 1.100, 256.100, 0.300, 0.200, 0.300);
  // amph footlight 1 (housing, hood, glow lens)
  addBox(M.signalHousing, 115.000, 0.900, 256.100, 0.400, 0.300, 0.300, 0.000, false, {});
  addSphere(M.lampGlow, 115.000, 1.100, 256.100, 0.300, 0.200, 0.300);
  // amph footlight 2 (housing, hood, glow lens)
  addBox(M.signalHousing, 117.000, 0.900, 256.100, 0.400, 0.300, 0.300, 0.000, false, {});
  addSphere(M.lampGlow, 117.000, 1.100, 256.100, 0.300, 0.200, 0.300);
  // amph footlight 3 (housing, hood, glow lens)
  addBox(M.signalHousing, 119.000, 0.900, 256.100, 0.400, 0.300, 0.300, 0.000, false, {});
  addSphere(M.lampGlow, 119.000, 1.100, 256.100, 0.300, 0.200, 0.300);
  // amph footlight 4 (housing, hood, glow lens)
  addBox(M.signalHousing, 121.000, 0.900, 256.100, 0.400, 0.300, 0.300, 0.000, false, {});
  addSphere(M.lampGlow, 121.000, 1.100, 256.100, 0.300, 0.200, 0.300);
  // amph footlight 5 (housing, hood, glow lens)
  addBox(M.signalHousing, 123.000, 0.900, 256.100, 0.400, 0.300, 0.300, 0.000, false, {});
  addSphere(M.lampGlow, 123.000, 1.100, 256.100, 0.300, 0.200, 0.300);
  // amph footlight 6 (housing, hood, glow lens)
  addBox(M.signalHousing, 125.000, 0.900, 256.100, 0.400, 0.300, 0.300, 0.000, false, {});
  addSphere(M.lampGlow, 125.000, 1.100, 256.100, 0.300, 0.200, 0.300);
  // amph footlight 7 (housing, hood, glow lens)
  addBox(M.signalHousing, 127.000, 0.900, 256.100, 0.400, 0.300, 0.300, 0.000, false, {});
  addSphere(M.lampGlow, 127.000, 1.100, 256.100, 0.300, 0.200, 0.300);
  // amph mic post (base, pole, boom, head)
  addCyl(M.steel, 114.000, 1.200, 259.500, 0.300, 0.600, false, {});
  addCyl(M.steel, 114.000, 2.200, 259.500, 0.100, 2.000, false, {});
  addBox(M.steel, 114.500, 3.100, 259.500, 1.000, 0.080, 0.080, 0.000, false, {});
  addSphere(M.signalHousing, 114.900, 3.000, 259.500, 0.220, 0.220, 0.220);
  // amph mic post (base, pole, boom, head)
  addCyl(M.steel, 126.000, 1.200, 259.500, 0.300, 0.600, false, {});
  addCyl(M.steel, 126.000, 2.200, 259.500, 0.100, 2.000, false, {});
  addBox(M.steel, 126.500, 3.100, 259.500, 1.000, 0.080, 0.080, 0.000, false, {});
  addSphere(M.signalHousing, 126.900, 3.000, 259.500, 0.220, 0.220, 0.220);
  // amph mic post (base, pole, boom, head)
  addCyl(M.steel, 120.000, 1.200, 259.500, 0.300, 0.600, false, {});
  addCyl(M.steel, 120.000, 2.200, 259.500, 0.100, 2.000, false, {});
  addBox(M.steel, 120.500, 3.100, 259.500, 1.000, 0.080, 0.080, 0.000, false, {});
  addSphere(M.signalHousing, 120.900, 3.000, 259.500, 0.220, 0.220, 0.220);
  addAABBCollider(120.000, 0.500, 259.500, 16.000, 1.000, 8.000, { kind: 'stage' });
  stats.colliders++; // amph stage collider
  // amph backdrop wall (foundation, piers, recessed panels, pilasters, entablature, cornice, attic sign)
  addBox(M.concrete, 120.000, 0.400, 264.500, 20.000, 0.800, 1.200, 0.000, true, { kind: 'wall' });
  addBox(M.marble, 120.000, 1.100, 264.500, 20.600, 0.400, 1.600, 0.000, false, {});
  // amph pier+pilaster 0 (pier, base, shaft, flutes, capital, abacus, panel inset, sill)
  addBox(M.brickNeo, 111.500, 2.800, 264.500, 1.100, 3.600, 1.100, 0.000, false, {});
  addBox(M.marble, 111.500, 1.200, 264.500, 1.400, 0.400, 1.400, 0.000, false, {});
  addBox(M.marble, 111.500, 4.400, 264.850, 1.500, 0.300, 0.400, 0.000, false, {});
  addCyl(M.marble, 111.500, 2.900, 264.800, 0.700, 2.600, false, {});
  addBox(M.marbleDark, 111.500, 4.750, 264.800, 1.500, 0.220, 0.600, 0.000, false, {});
  addBox(M.brickNeo, 111.500, 2.800, 263.880, 0.900, 2.400, 0.080, 0.000, false, {});
  addBox(M.marble, 111.500, 1.500, 263.880, 1.100, 0.160, 0.120, 0.000, false, {});
  stats.pilasters++;
  // amph pier+pilaster 1 (pier, base, shaft, flutes, capital, abacus, panel inset, sill)
  addBox(M.brickNeo, 114.900, 2.800, 264.500, 1.100, 3.600, 1.100, 0.000, false, {});
  addBox(M.marble, 114.900, 1.200, 264.500, 1.400, 0.400, 1.400, 0.000, false, {});
  addBox(M.marble, 114.900, 4.400, 264.850, 1.500, 0.300, 0.400, 0.000, false, {});
  addCyl(M.marble, 114.900, 2.900, 264.800, 0.700, 2.600, false, {});
  addBox(M.marbleDark, 114.900, 4.750, 264.800, 1.500, 0.220, 0.600, 0.000, false, {});
  addBox(M.brickNeo, 114.900, 2.800, 263.880, 0.900, 2.400, 0.080, 0.000, false, {});
  addBox(M.marble, 114.900, 1.500, 263.880, 1.100, 0.160, 0.120, 0.000, false, {});
  stats.pilasters++;
  // amph pier+pilaster 2 (pier, base, shaft, flutes, capital, abacus, panel inset, sill)
  addBox(M.brickNeo, 118.300, 2.800, 264.500, 1.100, 3.600, 1.100, 0.000, false, {});
  addBox(M.marble, 118.300, 1.200, 264.500, 1.400, 0.400, 1.400, 0.000, false, {});
  addBox(M.marble, 118.300, 4.400, 264.850, 1.500, 0.300, 0.400, 0.000, false, {});
  addCyl(M.marble, 118.300, 2.900, 264.800, 0.700, 2.600, false, {});
  addBox(M.marbleDark, 118.300, 4.750, 264.800, 1.500, 0.220, 0.600, 0.000, false, {});
  addBox(M.brickNeo, 118.300, 2.800, 263.880, 0.900, 2.400, 0.080, 0.000, false, {});
  addBox(M.marble, 118.300, 1.500, 263.880, 1.100, 0.160, 0.120, 0.000, false, {});
  stats.pilasters++;
  // amph pier+pilaster 3 (pier, base, shaft, flutes, capital, abacus, panel inset, sill)
  addBox(M.brickNeo, 121.700, 2.800, 264.500, 1.100, 3.600, 1.100, 0.000, false, {});
  addBox(M.marble, 121.700, 1.200, 264.500, 1.400, 0.400, 1.400, 0.000, false, {});
  addBox(M.marble, 121.700, 4.400, 264.850, 1.500, 0.300, 0.400, 0.000, false, {});
  addCyl(M.marble, 121.700, 2.900, 264.800, 0.700, 2.600, false, {});
  addBox(M.marbleDark, 121.700, 4.750, 264.800, 1.500, 0.220, 0.600, 0.000, false, {});
  addBox(M.brickNeo, 121.700, 2.800, 263.880, 0.900, 2.400, 0.080, 0.000, false, {});
  addBox(M.marble, 121.700, 1.500, 263.880, 1.100, 0.160, 0.120, 0.000, false, {});
  stats.pilasters++;
  // amph pier+pilaster 4 (pier, base, shaft, flutes, capital, abacus, panel inset, sill)
  addBox(M.brickNeo, 125.100, 2.800, 264.500, 1.100, 3.600, 1.100, 0.000, false, {});
  addBox(M.marble, 125.100, 1.200, 264.500, 1.400, 0.400, 1.400, 0.000, false, {});
  addBox(M.marble, 125.100, 4.400, 264.850, 1.500, 0.300, 0.400, 0.000, false, {});
  addCyl(M.marble, 125.100, 2.900, 264.800, 0.700, 2.600, false, {});
  addBox(M.marbleDark, 125.100, 4.750, 264.800, 1.500, 0.220, 0.600, 0.000, false, {});
  addBox(M.brickNeo, 125.100, 2.800, 263.880, 0.900, 2.400, 0.080, 0.000, false, {});
  addBox(M.marble, 125.100, 1.500, 263.880, 1.100, 0.160, 0.120, 0.000, false, {});
  stats.pilasters++;
  // amph pier+pilaster 5 (pier, base, shaft, flutes, capital, abacus, panel inset, sill)
  addBox(M.brickNeo, 128.500, 2.800, 264.500, 1.100, 3.600, 1.100, 0.000, false, {});
  addBox(M.marble, 128.500, 1.200, 264.500, 1.400, 0.400, 1.400, 0.000, false, {});
  addBox(M.marble, 128.500, 4.400, 264.850, 1.500, 0.300, 0.400, 0.000, false, {});
  addCyl(M.marble, 128.500, 2.900, 264.800, 0.700, 2.600, false, {});
  addBox(M.marbleDark, 128.500, 4.750, 264.800, 1.500, 0.220, 0.600, 0.000, false, {});
  addBox(M.brickNeo, 128.500, 2.800, 263.880, 0.900, 2.400, 0.080, 0.000, false, {});
  addBox(M.marble, 128.500, 1.500, 263.880, 1.100, 0.160, 0.120, 0.000, false, {});
  stats.pilasters++;
  addBox(M.marble, 120.000, 5.100, 264.500, 20.600, 0.500, 1.700, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 5.500, 264.500, 21.000, 0.300, 2.000, 0.000, false, {});
  addBox(M.brickNeo, 120.000, 4.750, 264.500, 20.600, 0.250, 1.500, 0.000, false, {});
  addBox(M.neonGold, 120.000, 5.100, 265.370, 20.600, 0.100, 0.050, 0.000, false, {});
  // amph attic sign (frame posts, cabinet, glazing grid, header, letter bars, crown, kick lights)
  addBox(M.steel, 115.000, 6.600, 264.500, 0.240, 1.900, 0.240, 0.000, false, {});
  addBox(M.steel, 125.000, 6.600, 264.500, 0.240, 1.900, 0.240, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 6.700, 264.500, 10.600, 1.600, 0.400, 0.000, false, {});
  addBox(M.glassDark, 120.000, 6.700, 264.720, 10.200, 1.300, 0.050, 0.000, false, {});
  addBox(M.steel, 115.750, 6.700, 264.730, 0.080, 1.300, 0.060, 0.000, false, {});
  addBox(M.steel, 117.450, 6.700, 264.730, 0.080, 1.300, 0.060, 0.000, false, {});
  addBox(M.steel, 119.150, 6.700, 264.730, 0.080, 1.300, 0.060, 0.000, false, {});
  addBox(M.steel, 120.850, 6.700, 264.730, 0.080, 1.300, 0.060, 0.000, false, {});
  addBox(M.steel, 122.550, 6.700, 264.730, 0.080, 1.300, 0.060, 0.000, false, {});
  addBox(M.steel, 124.250, 6.700, 264.730, 0.080, 1.300, 0.060, 0.000, false, {});
  addBox(M.steel, 120.000, 6.700, 264.730, 10.200, 0.080, 0.060, 0.000, false, {});
  addBox(M.neonCyan, 120.000, 7.650, 264.500, 10.600, 0.300, 0.420, 0.000, false, {});
  addBox(M.lampGlow, 116.000, 6.700, 264.760, 0.500, 0.700, 0.060, 0.000, false, {});
  addBox(M.lampGlow, 117.000, 6.700, 264.760, 0.500, 0.700, 0.060, 0.000, false, {});
  addBox(M.lampGlow, 118.000, 6.700, 264.760, 0.500, 0.700, 0.060, 0.000, false, {});
  addBox(M.lampGlow, 119.000, 6.700, 264.760, 0.500, 0.700, 0.060, 0.000, false, {});
  addBox(M.lampGlow, 120.000, 6.700, 264.760, 0.500, 0.700, 0.060, 0.000, false, {});
  addBox(M.lampGlow, 121.000, 6.700, 264.760, 0.500, 0.700, 0.060, 0.000, false, {});
  addBox(M.lampGlow, 122.000, 6.700, 264.760, 0.500, 0.700, 0.060, 0.000, false, {});
  addBox(M.lampGlow, 123.000, 6.700, 264.760, 0.500, 0.700, 0.060, 0.000, false, {});
  addBox(M.lampGlow, 124.000, 6.700, 264.760, 0.500, 0.700, 0.060, 0.000, false, {});
  addBox(M.marbleDark, 120.000, 7.950, 264.500, 11.000, 0.240, 0.600, 0.000, false, {});
  addSphere(M.neonGold, 120.000, 8.300, 264.500, 0.500, 0.400, 0.500);
  stats.signs++;
  stats.walls++;
  addAABBCollider(120.000, 3.000, 264.500, 20.600, 6.000, 1.700, { kind: 'wall' });
  stats.colliders++; // amph wall collider
  // amph gate 0 (posts, lintel, cornice, gate leaves, glazing, plaque, lanterns)
  addBox(M.marble, 103.300, 1.100, 248.000, 0.600, 2.200, 0.600, 0.000, false, {});
  addBox(M.marble, 105.700, 1.100, 248.000, 0.600, 2.200, 0.600, 0.000, false, {});
  addSphere(M.marble, 103.300, 2.350, 248.000, 0.700, 0.350, 0.700);
  addSphere(M.marble, 105.700, 2.350, 248.000, 0.700, 0.350, 0.700);
  addBox(M.marble, 104.500, 2.500, 248.000, 3.400, 0.400, 0.700, 0.000, false, {});
  addBox(M.marbleDark, 104.500, 2.800, 248.000, 3.700, 0.220, 0.900, 0.000, false, {});
  addBox(M.steel, 103.900, 1.200, 248.000, 1.000, 1.600, 0.100, 0.000, false, {});
  addBox(M.steel, 105.100, 1.200, 248.000, 1.000, 1.600, 0.100, 0.000, false, {});
  addBox(M.glassDark, 103.900, 1.300, 248.060, 0.800, 1.200, 0.050, 0.000, false, {});
  addBox(M.glassDark, 105.100, 1.300, 248.060, 0.800, 1.200, 0.050, 0.000, false, {});
  addBox(M.neonGold, 104.500, 1.700, 248.100, 1.600, 0.500, 0.050, 0.000, false, {});
  addSphere(M.lampGlow, 103.300, 2.700, 248.000, 0.300, 0.300, 0.300);
  addSphere(M.lampGlow, 105.700, 2.700, 248.000, 0.300, 0.300, 0.300);
  stats.signs++;
  // amph gate 1 (posts, lintel, cornice, gate leaves, glazing, plaque, lanterns)
  addBox(M.marble, 134.300, 1.100, 248.000, 0.600, 2.200, 0.600, 0.000, false, {});
  addBox(M.marble, 136.700, 1.100, 248.000, 0.600, 2.200, 0.600, 0.000, false, {});
  addSphere(M.marble, 134.300, 2.350, 248.000, 0.700, 0.350, 0.700);
  addSphere(M.marble, 136.700, 2.350, 248.000, 0.700, 0.350, 0.700);
  addBox(M.marble, 135.500, 2.500, 248.000, 3.400, 0.400, 0.700, 0.000, false, {});
  addBox(M.marbleDark, 135.500, 2.800, 248.000, 3.700, 0.220, 0.900, 0.000, false, {});
  addBox(M.steel, 134.900, 1.200, 248.000, 1.000, 1.600, 0.100, 0.000, false, {});
  addBox(M.steel, 136.100, 1.200, 248.000, 1.000, 1.600, 0.100, 0.000, false, {});
  addBox(M.glassDark, 134.900, 1.300, 248.060, 0.800, 1.200, 0.050, 0.000, false, {});
  addBox(M.glassDark, 136.100, 1.300, 248.060, 0.800, 1.200, 0.050, 0.000, false, {});
  addBox(M.neonGold, 135.500, 1.700, 248.100, 1.600, 0.500, 0.050, 0.000, false, {});
  addSphere(M.lampGlow, 134.300, 2.700, 248.000, 0.300, 0.300, 0.300);
  addSphere(M.lampGlow, 136.700, 2.700, 248.000, 0.300, 0.300, 0.300);
  stats.signs++;
  if (heavy) {
  // amph aisle light 0 (stake, hood, lens)
  addCyl(M.steel, 110.693, 1.200, 258.069, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 110.693, 1.650, 258.069, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 110.693, 1.600, 258.069, 0.250, 0.180, 0.250);
  // amph aisle light 1 (stake, hood, lens)
  addCyl(M.steel, 107.968, 1.200, 258.049, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 107.968, 1.650, 258.049, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 107.968, 1.600, 258.049, 0.250, 0.180, 0.250);
  // amph aisle light 2 (stake, hood, lens)
  addCyl(M.steel, 105.120, 1.200, 257.718, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 105.120, 1.650, 257.718, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 105.120, 1.600, 257.718, 0.250, 0.180, 0.250);
  // amph aisle light 3 (stake, hood, lens)
  addCyl(M.steel, 106.530, 1.200, 255.353, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 106.530, 1.650, 255.353, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 106.530, 1.600, 255.353, 0.250, 0.180, 0.250);
  // amph aisle light 4 (stake, hood, lens)
  addCyl(M.steel, 104.011, 1.200, 254.707, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 104.011, 1.650, 254.707, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 104.011, 1.600, 254.707, 0.250, 0.180, 0.250);
  // amph aisle light 5 (stake, hood, lens)
  addCyl(M.steel, 101.565, 1.200, 253.746, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 101.565, 1.650, 253.746, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 101.565, 1.600, 253.746, 0.250, 0.180, 0.250);
  // amph aisle light 6 (stake, hood, lens)
  addCyl(M.steel, 104.288, 1.200, 251.873, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 104.288, 1.650, 251.873, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 104.288, 1.600, 251.873, 0.250, 0.180, 0.250);
  // amph aisle light 7 (stake, hood, lens)
  addCyl(M.steel, 102.335, 1.200, 250.695, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 102.335, 1.650, 250.695, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 102.335, 1.600, 250.695, 0.250, 0.180, 0.250);
  // amph aisle light 8 (stake, hood, lens)
  addCyl(M.steel, 100.639, 1.200, 249.239, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 100.639, 1.650, 249.239, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 100.639, 1.600, 249.239, 0.250, 0.180, 0.250);
  // amph aisle light 9 (stake, hood, lens)
  addCyl(M.steel, 104.288, 1.200, 248.127, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 104.288, 1.650, 248.127, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 104.288, 1.600, 248.127, 0.250, 0.180, 0.250);
  // amph aisle light 10 (stake, hood, lens)
  addCyl(M.steel, 103.180, 1.200, 246.583, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 103.180, 1.650, 246.583, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 103.180, 1.600, 246.583, 0.250, 0.180, 0.250);
  // amph aisle light 11 (stake, hood, lens)
  addCyl(M.steel, 102.475, 1.200, 244.841, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 102.475, 1.650, 244.841, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 102.475, 1.600, 244.841, 0.250, 0.180, 0.250);
  // amph aisle light 12 (stake, hood, lens)
  addCyl(M.steel, 106.530, 1.200, 244.647, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 106.530, 1.650, 244.647, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 106.530, 1.600, 244.647, 0.250, 0.180, 0.250);
  // amph aisle light 13 (stake, hood, lens)
  addCyl(M.steel, 106.424, 1.200, 242.958, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 106.424, 1.650, 242.958, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 106.424, 1.600, 242.958, 0.250, 0.180, 0.250);
  // amph aisle light 14 (stake, hood, lens)
  addCyl(M.steel, 106.812, 1.200, 241.178, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 106.812, 1.650, 241.178, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 106.812, 1.600, 241.178, 0.250, 0.180, 0.250);
  // amph aisle light 15 (stake, hood, lens)
  addCyl(M.steel, 110.693, 1.200, 241.931, 0.120, 0.800, false, {});
  addSphere(M.signalHousing, 110.693, 1.650, 241.931, 0.350, 0.250, 0.350);
  addSphere(M.lampGlow, 110.693, 1.600, 241.931, 0.250, 0.180, 0.250);
  }
  // amph side exedra walls (curved seat ledges + caps + end urns)
  // amph exedra 0-0 (ledge, cap, plinth, urn, shrub)
  addBox(M.brickNeo, 92.000, 0.500, 244.000, 1.100, 1.000, 3.000, 0.000, true, {});
  addBox(M.marble, 92.000, 1.060, 244.000, 1.300, 0.140, 3.200, 0.000, false, {});
  addCyl(M.marble, 92.000, 1.600, 245.800, 0.900, 1.100, false, {});
  addSphere(M.foliage, 92.000, 2.400, 245.800, 0.800, 0.700, 0.800);
  stats.walls++;
  // amph exedra 0-1 (ledge, cap, plinth, urn, shrub)
  addBox(M.brickNeo, 90.800, 0.500, 245.400, 1.100, 1.000, 3.000, 0.000, true, {});
  addBox(M.marble, 90.800, 1.060, 245.400, 1.300, 0.140, 3.200, 0.000, false, {});
  addCyl(M.marble, 90.800, 1.600, 247.200, 0.900, 1.100, false, {});
  addSphere(M.foliage, 90.800, 2.400, 247.200, 0.800, 0.700, 0.800);
  stats.walls++;
  // amph exedra 0-2 (ledge, cap, plinth, urn, shrub)
  addBox(M.brickNeo, 89.600, 0.500, 246.800, 1.100, 1.000, 3.000, 0.000, true, {});
  addBox(M.marble, 89.600, 1.060, 246.800, 1.300, 0.140, 3.200, 0.000, false, {});
  addCyl(M.marble, 89.600, 1.600, 248.600, 0.900, 1.100, false, {});
  addSphere(M.foliage, 89.600, 2.400, 248.600, 0.800, 0.700, 0.800);
  stats.walls++;
  // amph exedra 0-3 (ledge, cap, plinth, urn, shrub)
  addBox(M.brickNeo, 88.400, 0.500, 248.200, 1.100, 1.000, 3.000, 0.000, true, {});
  addBox(M.marble, 88.400, 1.060, 248.200, 1.300, 0.140, 3.200, 0.000, false, {});
  addCyl(M.marble, 88.400, 1.600, 250.000, 0.900, 1.100, false, {});
  addSphere(M.foliage, 88.400, 2.400, 250.000, 0.800, 0.700, 0.800);
  stats.walls++;
  // amph exedra 0-4 (ledge, cap, plinth, urn, shrub)
  addBox(M.brickNeo, 87.200, 0.500, 249.600, 1.100, 1.000, 3.000, 0.000, true, {});
  addBox(M.marble, 87.200, 1.060, 249.600, 1.300, 0.140, 3.200, 0.000, false, {});
  addCyl(M.marble, 87.200, 1.600, 251.400, 0.900, 1.100, false, {});
  addSphere(M.foliage, 87.200, 2.400, 251.400, 0.800, 0.700, 0.800);
  stats.walls++;
  // amph exedra 1-0 (ledge, cap, plinth, urn, shrub)
  addBox(M.brickNeo, 148.000, 0.500, 244.000, 1.100, 1.000, 3.000, 0.000, true, {});
  addBox(M.marble, 148.000, 1.060, 244.000, 1.300, 0.140, 3.200, 0.000, false, {});
  addCyl(M.marble, 148.000, 1.600, 245.800, 0.900, 1.100, false, {});
  addSphere(M.foliage, 148.000, 2.400, 245.800, 0.800, 0.700, 0.800);
  stats.walls++;
  // amph exedra 1-1 (ledge, cap, plinth, urn, shrub)
  addBox(M.brickNeo, 149.200, 0.500, 245.400, 1.100, 1.000, 3.000, 0.000, true, {});
  addBox(M.marble, 149.200, 1.060, 245.400, 1.300, 0.140, 3.200, 0.000, false, {});
  addCyl(M.marble, 149.200, 1.600, 247.200, 0.900, 1.100, false, {});
  addSphere(M.foliage, 149.200, 2.400, 247.200, 0.800, 0.700, 0.800);
  stats.walls++;
  // amph exedra 1-2 (ledge, cap, plinth, urn, shrub)
  addBox(M.brickNeo, 150.400, 0.500, 246.800, 1.100, 1.000, 3.000, 0.000, true, {});
  addBox(M.marble, 150.400, 1.060, 246.800, 1.300, 0.140, 3.200, 0.000, false, {});
  addCyl(M.marble, 150.400, 1.600, 248.600, 0.900, 1.100, false, {});
  addSphere(M.foliage, 150.400, 2.400, 248.600, 0.800, 0.700, 0.800);
  stats.walls++;
  // amph exedra 1-3 (ledge, cap, plinth, urn, shrub)
  addBox(M.brickNeo, 151.600, 0.500, 248.200, 1.100, 1.000, 3.000, 0.000, true, {});
  addBox(M.marble, 151.600, 1.060, 248.200, 1.300, 0.140, 3.200, 0.000, false, {});
  addCyl(M.marble, 151.600, 1.600, 250.000, 0.900, 1.100, false, {});
  addSphere(M.foliage, 151.600, 2.400, 250.000, 0.800, 0.700, 0.800);
  stats.walls++;
  // amph exedra 1-4 (ledge, cap, plinth, urn, shrub)
  addBox(M.brickNeo, 152.800, 0.500, 249.600, 1.100, 1.000, 3.000, 0.000, true, {});
  addBox(M.marble, 152.800, 1.060, 249.600, 1.300, 0.140, 3.200, 0.000, false, {});
  addCyl(M.marble, 152.800, 1.600, 251.400, 0.900, 1.100, false, {});
  addSphere(M.foliage, 152.800, 2.400, 251.400, 0.800, 0.700, 0.800);
  stats.walls++;

  // ---- MODULE D: Dupont Embassy Circle holo-fountain (city-data dupont_circle @ -224, 704) ----
  {
    const dupX = -224, dupZ = 704, dupR = 26;
    addSurfaceBox(dupX, -0.25, dupZ, 58, 0.5, 58, 0, { kind: 'courtyard' });
    addCyl(M.water, dupX, 0.12, dupZ, dupR * 1.55, 0.2, false, {});
    addCyl(M.marbleDark, dupX, 0.55, dupZ, dupR + 4, 1.1, false, {});
    addCyl(M.marble, dupX, 1.15, dupZ, dupR + 4.6, 0.28, false, {});
    addCyl(M.concrete, dupX, -0.08, dupZ, dupR + 2.2, 0.35, false, {});
    addCyl(M.neonPurple, dupX, 4.8, dupZ, 0.35, 6.2, false, {});
    addSphere(M.neonPurple, dupX, 8.1, dupZ, 1.1, 1.1, 1.1);
    if (heavy) {
      addSphere(M.holoPink, dupX, 6.0, dupZ, dupR * 0.5, 0.35, dupR * 0.5);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const bx = dupX + Math.cos(a) * (dupR + 8);
        const bz = dupZ + Math.sin(a) * (dupR + 8);
        addCyl(M.steel, bx, 0.55, bz, 0.35, 1.1, false, {});
        addBox(M.neonPurple, bx, 1.25, bz, 0.4, 0.18, 0.4, 0, false, {});
      }
    }
    stats.dupontEmbassy = 1;
  }

  return stats;
}

