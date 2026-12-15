// GraveGain 3dD - Union Station megadetail (generated, deterministic seed 774411).
// KIT contract: entry buildUnionStation(api) takes the applyHyperDensity api object;
// ONLY shared M.* materials; static instances via addBox/addCyl/addSphere (auto frozen,
// unpickable, chunk-registered); repeats via instancing; seeded rand() stream only;
// per-frame work pushed into animated[]; DETAIL flag gates heavy trim at build + runtime.
export function buildUnionStation(api) {
  const { scene, BABYLON, M,
    addBox: _addBox, addCyl: _addCyl, addSphere: _addSphere,
    addDynBox: _addDynBox, addDynCyl: _addDynCyl,
    addSurfaceBox: _addSurfaceBox, addAABBCollider: _addAABBCollider,
    ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, LANDMARKS,
    getPotomacCenterZ, getPotomacHalfWidth, getDistrictAt,
    rand, isWaterAt, isPointInAnyCircle, registerChunkMesh, towers = [], animated = [] } = api;
  const R = () => rand();
  const DETAIL = (api && typeof api.detail === 'number') ? api.detail : 3;
  const heavyDetail = [];
  const H = (m) => { heavyDetail.push(m); return m; };
  const stats = { headhouse: 0, shed: 0, platforms: 0, guideways: 0, plaza: 0 };
  const flicker = [];
  function skip(x, z) { return isWaterAt(x, z).inWater || isPointInAnyCircle(x, z); }
  const UX0 = 210.0, UZ0 = -250.0;
  let UX = UX0, UZ = UZ0;
  for (let li = 0; li < (LANDMARKS || []).length; li++) {
    const lm = LANDMARKS[li];
    const lid = String((lm && lm.id) || '');
    if (lid === 'union_station' || /union\s*station/i.test(String((lm && lm.name) || ''))) {
      if (Number.isFinite(lm.x)) UX = lm.x;
      if (Number.isFinite(lm.z)) UZ = lm.z;
      break;
    }
  }
  const usOx = UX - UX0, usOz = UZ - UZ0;
  const sx = (x) => x + usOx;
  const sz = (z) => z + usOz;
  const addBox = (mat, x, y, z, ...rest) => _addBox(mat, sx(x), y, sz(z), ...rest);
  const addCyl = (mat, x, y, z, ...rest) => _addCyl(mat, sx(x), y, sz(z), ...rest);
  const addSphere = (mat, x, y, z, ...rest) => _addSphere(mat, sx(x), y, sz(z), ...rest);
  const addSurfaceBox = (x, y, z, ...rest) => _addSurfaceBox(sx(x), y, sz(z), ...rest);
  const addAABBCollider = (x, y, z, ...rest) => _addAABBCollider(sx(x), y, sz(z), ...rest);
  const addDynBox = (mat, parent, lx, y, lz, ...rest) => _addDynBox(mat, parent, lx, y, lz, ...rest);
  const addDynCyl = (mat, parent, lx, y, lz, ...rest) => _addDynCyl(mat, parent, lx, y, lz, ...rest);
  if (!skip(UX, UZ)) {

  // ================= A. HEADHOUSE (arch facade + clock + columns) ================
  addBox(M.sidewalk, 210.00, 0.20, -204.00, 150.00, 0.30, 14.00); // US-0001 headhouse-plinth-step-0 tread
  addBox(M.capitolPlaza, 210.00, 0.50, -205.50, 147.00, 0.30, 12.00); // US-0002 headhouse-plinth-step-1 tread
  addBox(M.sidewalk, 210.00, 0.80, -207.00, 144.00, 0.30, 10.00); // US-0003 headhouse-plinth-step-2 tread
  addBox(M.capitolPlaza, 210.00, 1.10, -208.50, 141.00, 0.30, 8.00); // US-0004 headhouse-plinth-step-3 tread
  addBox(M.sidewalk, 210.00, 1.40, -210.00, 138.00, 0.30, 6.00); // US-0005 headhouse-plinth-step-4 tread
  addBox(M.capitolPlaza, 210.00, 1.70, -211.50, 135.00, 0.30, 4.00); // US-0006 headhouse-plinth-step-5 tread
  addBox(M.marble, 210.00, 4.60, -220.00, 132.00, 7.00, 26.00, 0, true, { kind: 'civic', vaultable: false }); // US-0007 headhouse-main-block mass
  addBox(M.marbleDark, 210.00, 8.40, -220.00, 134.00, 0.90, 28.00); // US-0008 headhouse-main-block cap-cornice
  addBox(M.marbleDark, 210.00, 1.60, -220.00, 134.00, 0.90, 28.00); // US-0009 headhouse-main-block base-cornice
  H(addBox(M.marbleDark, 210.00, 2.60, -206.90, 132.00, 0.28, 0.25)); // US-0010 headhouse-rustication-band-0 groove
  H(addBox(M.marbleDark, 210.00, 3.35, -206.90, 132.00, 0.28, 0.25)); // US-0011 headhouse-rustication-band-1 groove
  H(addBox(M.marbleDark, 210.00, 4.10, -206.90, 132.00, 0.28, 0.25)); // US-0012 headhouse-rustication-band-2 groove
  H(addBox(M.marbleDark, 210.00, 4.85, -206.90, 132.00, 0.28, 0.25)); // US-0013 headhouse-rustication-band-3 groove
  H(addBox(M.marbleDark, 210.00, 5.60, -206.90, 132.00, 0.28, 0.25)); // US-0014 headhouse-rustication-band-4 groove
  H(addBox(M.marbleDark, 210.00, 6.35, -206.90, 132.00, 0.28, 0.25)); // US-0015 headhouse-rustication-band-5 groove
  H(addBox(M.marbleDark, 210.00, 7.10, -206.90, 132.00, 0.28, 0.25)); // US-0016 headhouse-rustication-band-6 groove
  H(addBox(M.marbleDark, 210.00, 7.85, -206.90, 132.00, 0.28, 0.25)); // US-0017 headhouse-rustication-band-7 groove
  addCyl(M.marbleDark, 151.50, 1.55, -204.00, 3.40, 1.10); // US-0018 portico-col-00 plinth
  addCyl(M.marble, 151.50, 2.35, -204.00, 2.80, 0.90); // US-0019 portico-col-00 base-torus
  addCyl(M.marble, 151.50, 8.60, -204.00, 2.10, 11.60); // US-0020 portico-col-00 shaft-fluted
  H(addCyl(M.marbleDark, 151.50, 14.70, -204.00, 2.40, 0.70)); // US-0021 portico-col-00 neck-ring
  addBox(M.marble, 151.50, 15.65, -204.00, 3.10, 1.20, 3.10); // US-0022 portico-col-00 capital-echinus
  addBox(M.marbleDark, 151.50, 16.55, -204.00, 3.50, 0.60, 3.50); // US-0023 portico-col-00 abacus
  addCyl(M.marbleDark, 164.50, 1.55, -204.00, 3.40, 1.10); // US-0024 portico-col-01 plinth
  addCyl(M.marble, 164.50, 2.35, -204.00, 2.80, 0.90); // US-0025 portico-col-01 base-torus
  addCyl(M.marble, 164.50, 8.60, -204.00, 2.10, 11.60); // US-0026 portico-col-01 shaft-fluted
  H(addCyl(M.marbleDark, 164.50, 14.70, -204.00, 2.40, 0.70)); // US-0027 portico-col-01 neck-ring
  addBox(M.marble, 164.50, 15.65, -204.00, 3.10, 1.20, 3.10); // US-0028 portico-col-01 capital-echinus
  addBox(M.marbleDark, 164.50, 16.55, -204.00, 3.50, 0.60, 3.50); // US-0029 portico-col-01 abacus
  addCyl(M.marbleDark, 177.50, 1.55, -204.00, 3.40, 1.10); // US-0030 portico-col-02 plinth
  addCyl(M.marble, 177.50, 2.35, -204.00, 2.80, 0.90); // US-0031 portico-col-02 base-torus
  addCyl(M.marble, 177.50, 8.60, -204.00, 2.10, 11.60); // US-0032 portico-col-02 shaft-fluted
  H(addCyl(M.marbleDark, 177.50, 14.70, -204.00, 2.40, 0.70)); // US-0033 portico-col-02 neck-ring
  addBox(M.marble, 177.50, 15.65, -204.00, 3.10, 1.20, 3.10); // US-0034 portico-col-02 capital-echinus
  addBox(M.marbleDark, 177.50, 16.55, -204.00, 3.50, 0.60, 3.50); // US-0035 portico-col-02 abacus
  addCyl(M.marbleDark, 190.50, 1.55, -204.00, 3.40, 1.10); // US-0036 portico-col-03 plinth
  addCyl(M.marble, 190.50, 2.35, -204.00, 2.80, 0.90); // US-0037 portico-col-03 base-torus
  addCyl(M.marble, 190.50, 8.60, -204.00, 2.10, 11.60); // US-0038 portico-col-03 shaft-fluted
  H(addCyl(M.marbleDark, 190.50, 14.70, -204.00, 2.40, 0.70)); // US-0039 portico-col-03 neck-ring
  addBox(M.marble, 190.50, 15.65, -204.00, 3.10, 1.20, 3.10); // US-0040 portico-col-03 capital-echinus
  addBox(M.marbleDark, 190.50, 16.55, -204.00, 3.50, 0.60, 3.50); // US-0041 portico-col-03 abacus
  addCyl(M.marbleDark, 203.50, 1.55, -204.00, 3.40, 1.10); // US-0042 portico-col-04 plinth
  addCyl(M.marble, 203.50, 2.35, -204.00, 2.80, 0.90); // US-0043 portico-col-04 base-torus
  addCyl(M.marble, 203.50, 8.60, -204.00, 2.10, 11.60); // US-0044 portico-col-04 shaft-fluted
  H(addCyl(M.marbleDark, 203.50, 14.70, -204.00, 2.40, 0.70)); // US-0045 portico-col-04 neck-ring
  addBox(M.marble, 203.50, 15.65, -204.00, 3.10, 1.20, 3.10); // US-0046 portico-col-04 capital-echinus
  addBox(M.marbleDark, 203.50, 16.55, -204.00, 3.50, 0.60, 3.50); // US-0047 portico-col-04 abacus
  addCyl(M.marbleDark, 216.50, 1.55, -204.00, 3.40, 1.10); // US-0048 portico-col-05 plinth
  addCyl(M.marble, 216.50, 2.35, -204.00, 2.80, 0.90); // US-0049 portico-col-05 base-torus
  addCyl(M.marble, 216.50, 8.60, -204.00, 2.10, 11.60); // US-0050 portico-col-05 shaft-fluted
  H(addCyl(M.marbleDark, 216.50, 14.70, -204.00, 2.40, 0.70)); // US-0051 portico-col-05 neck-ring
  addBox(M.marble, 216.50, 15.65, -204.00, 3.10, 1.20, 3.10); // US-0052 portico-col-05 capital-echinus
  addBox(M.marbleDark, 216.50, 16.55, -204.00, 3.50, 0.60, 3.50); // US-0053 portico-col-05 abacus
  addCyl(M.marbleDark, 229.50, 1.55, -204.00, 3.40, 1.10); // US-0054 portico-col-06 plinth
  addCyl(M.marble, 229.50, 2.35, -204.00, 2.80, 0.90); // US-0055 portico-col-06 base-torus
  addCyl(M.marble, 229.50, 8.60, -204.00, 2.10, 11.60); // US-0056 portico-col-06 shaft-fluted
  H(addCyl(M.marbleDark, 229.50, 14.70, -204.00, 2.40, 0.70)); // US-0057 portico-col-06 neck-ring
  addBox(M.marble, 229.50, 15.65, -204.00, 3.10, 1.20, 3.10); // US-0058 portico-col-06 capital-echinus
  addBox(M.marbleDark, 229.50, 16.55, -204.00, 3.50, 0.60, 3.50); // US-0059 portico-col-06 abacus
  addCyl(M.marbleDark, 242.50, 1.55, -204.00, 3.40, 1.10); // US-0060 portico-col-07 plinth
  addCyl(M.marble, 242.50, 2.35, -204.00, 2.80, 0.90); // US-0061 portico-col-07 base-torus
  addCyl(M.marble, 242.50, 8.60, -204.00, 2.10, 11.60); // US-0062 portico-col-07 shaft-fluted
  H(addCyl(M.marbleDark, 242.50, 14.70, -204.00, 2.40, 0.70)); // US-0063 portico-col-07 neck-ring
  addBox(M.marble, 242.50, 15.65, -204.00, 3.10, 1.20, 3.10); // US-0064 portico-col-07 capital-echinus
  addBox(M.marbleDark, 242.50, 16.55, -204.00, 3.50, 0.60, 3.50); // US-0065 portico-col-07 abacus
  addCyl(M.marbleDark, 255.50, 1.55, -204.00, 3.40, 1.10); // US-0066 portico-col-08 plinth
  addCyl(M.marble, 255.50, 2.35, -204.00, 2.80, 0.90); // US-0067 portico-col-08 base-torus
  addCyl(M.marble, 255.50, 8.60, -204.00, 2.10, 11.60); // US-0068 portico-col-08 shaft-fluted
  H(addCyl(M.marbleDark, 255.50, 14.70, -204.00, 2.40, 0.70)); // US-0069 portico-col-08 neck-ring
  addBox(M.marble, 255.50, 15.65, -204.00, 3.10, 1.20, 3.10); // US-0070 portico-col-08 capital-echinus
  addBox(M.marbleDark, 255.50, 16.55, -204.00, 3.50, 0.60, 3.50); // US-0071 portico-col-08 abacus
  addCyl(M.marbleDark, 268.50, 1.55, -204.00, 3.40, 1.10); // US-0072 portico-col-09 plinth
  addCyl(M.marble, 268.50, 2.35, -204.00, 2.80, 0.90); // US-0073 portico-col-09 base-torus
  addCyl(M.marble, 268.50, 8.60, -204.00, 2.10, 11.60); // US-0074 portico-col-09 shaft-fluted
  H(addCyl(M.marbleDark, 268.50, 14.70, -204.00, 2.40, 0.70)); // US-0075 portico-col-09 neck-ring
  addBox(M.marble, 268.50, 15.65, -204.00, 3.10, 1.20, 3.10); // US-0076 portico-col-09 capital-echinus
  addBox(M.marbleDark, 268.50, 16.55, -204.00, 3.50, 0.60, 3.50); // US-0077 portico-col-09 abacus
  addBox(M.marble, 158.00, 18.10, -204.00, 13.60, 2.20, 4.00); // US-0078 portico-architrave-bay-00
  H(addBox(M.winGold, 158.00, 19.45, -201.90, 13.60, 0.60, 0.22)); // US-0079 portico-frieze-gilt-bay-00
  addBox(M.marbleDark, 158.00, 20.30, -204.00, 14.40, 0.90, 4.80); // US-0080 portico-cornice-bay-00
  H(addBox(M.neonCyan, 158.00, 20.95, -204.00, 14.40, 0.22, 0.22)); // US-0081 portico-cornice-light-bay-00
  addBox(M.marble, 171.00, 18.10, -204.00, 13.60, 2.20, 4.00); // US-0082 portico-architrave-bay-01
  H(addBox(M.winGold, 171.00, 19.45, -201.90, 13.60, 0.60, 0.22)); // US-0083 portico-frieze-gilt-bay-01
  addBox(M.marbleDark, 171.00, 20.30, -204.00, 14.40, 0.90, 4.80); // US-0084 portico-cornice-bay-01
  H(addBox(M.neonCyan, 171.00, 20.95, -204.00, 14.40, 0.22, 0.22)); // US-0085 portico-cornice-light-bay-01
  addBox(M.marble, 184.00, 18.10, -204.00, 13.60, 2.20, 4.00); // US-0086 portico-architrave-bay-02
  H(addBox(M.winGold, 184.00, 19.45, -201.90, 13.60, 0.60, 0.22)); // US-0087 portico-frieze-gilt-bay-02
  addBox(M.marbleDark, 184.00, 20.30, -204.00, 14.40, 0.90, 4.80); // US-0088 portico-cornice-bay-02
  H(addBox(M.neonCyan, 184.00, 20.95, -204.00, 14.40, 0.22, 0.22)); // US-0089 portico-cornice-light-bay-02
  addBox(M.marble, 197.00, 18.10, -204.00, 13.60, 2.20, 4.00); // US-0090 portico-architrave-bay-03
  H(addBox(M.winGold, 197.00, 19.45, -201.90, 13.60, 0.60, 0.22)); // US-0091 portico-frieze-gilt-bay-03
  addBox(M.marbleDark, 197.00, 20.30, -204.00, 14.40, 0.90, 4.80); // US-0092 portico-cornice-bay-03
  H(addBox(M.neonCyan, 197.00, 20.95, -204.00, 14.40, 0.22, 0.22)); // US-0093 portico-cornice-light-bay-03
  addBox(M.marble, 210.00, 18.10, -204.00, 13.60, 2.20, 4.00); // US-0094 portico-architrave-bay-04
  H(addBox(M.winGold, 210.00, 19.45, -201.90, 13.60, 0.60, 0.22)); // US-0095 portico-frieze-gilt-bay-04
  addBox(M.marbleDark, 210.00, 20.30, -204.00, 14.40, 0.90, 4.80); // US-0096 portico-cornice-bay-04
  H(addBox(M.neonCyan, 210.00, 20.95, -204.00, 14.40, 0.22, 0.22)); // US-0097 portico-cornice-light-bay-04
  addBox(M.marble, 223.00, 18.10, -204.00, 13.60, 2.20, 4.00); // US-0098 portico-architrave-bay-05
  H(addBox(M.winGold, 223.00, 19.45, -201.90, 13.60, 0.60, 0.22)); // US-0099 portico-frieze-gilt-bay-05
  addBox(M.marbleDark, 223.00, 20.30, -204.00, 14.40, 0.90, 4.80); // US-0100 portico-cornice-bay-05
  H(addBox(M.neonCyan, 223.00, 20.95, -204.00, 14.40, 0.22, 0.22)); // US-0101 portico-cornice-light-bay-05
  addBox(M.marble, 236.00, 18.10, -204.00, 13.60, 2.20, 4.00); // US-0102 portico-architrave-bay-06
  H(addBox(M.winGold, 236.00, 19.45, -201.90, 13.60, 0.60, 0.22)); // US-0103 portico-frieze-gilt-bay-06
  addBox(M.marbleDark, 236.00, 20.30, -204.00, 14.40, 0.90, 4.80); // US-0104 portico-cornice-bay-06
  H(addBox(M.neonCyan, 236.00, 20.95, -204.00, 14.40, 0.22, 0.22)); // US-0105 portico-cornice-light-bay-06
  addBox(M.marble, 249.00, 18.10, -204.00, 13.60, 2.20, 4.00); // US-0106 portico-architrave-bay-07
  H(addBox(M.winGold, 249.00, 19.45, -201.90, 13.60, 0.60, 0.22)); // US-0107 portico-frieze-gilt-bay-07
  addBox(M.marbleDark, 249.00, 20.30, -204.00, 14.40, 0.90, 4.80); // US-0108 portico-cornice-bay-07
  H(addBox(M.neonCyan, 249.00, 20.95, -204.00, 14.40, 0.22, 0.22)); // US-0109 portico-cornice-light-bay-07
  addBox(M.marble, 262.00, 18.10, -204.00, 13.60, 2.20, 4.00); // US-0110 portico-architrave-bay-08
  H(addBox(M.winGold, 262.00, 19.45, -201.90, 13.60, 0.60, 0.22)); // US-0111 portico-frieze-gilt-bay-08
  addBox(M.marbleDark, 262.00, 20.30, -204.00, 14.40, 0.90, 4.80); // US-0112 portico-cornice-bay-08
  H(addBox(M.neonCyan, 262.00, 20.95, -204.00, 14.40, 0.22, 0.22)); // US-0113 portico-cornice-light-bay-08
  addBox(M.marble, 200.50, 7.00, -206.00, 7.00, 12.00, 6.00, 0, true, { kind: 'civic' }); // US-0114 arch-pier-W mass
  addBox(M.marble, 219.50, 7.00, -206.00, 7.00, 12.00, 6.00, 0, true, { kind: 'civic' }); // US-0115 arch-pier-E mass
  H(addBox(M.marbleDark, 219.50, 13.00, -206.00, 2.20, 2.20, 6.20)); // US-0116 arch-voussoir-00 ring-stone
  H(addBox(M.marbleDark, 219.26, 15.11, -206.00, 2.20, 2.20, 6.20)); // US-0117 arch-voussoir-01 ring-stone
  H(addBox(M.marbleDark, 218.56, 17.12, -206.00, 2.20, 2.20, 6.20)); // US-0118 arch-voussoir-02 ring-stone
  H(addBox(M.marbleDark, 217.43, 18.92, -206.00, 2.20, 2.20, 6.20)); // US-0119 arch-voussoir-03 ring-stone
  H(addBox(M.marbleDark, 215.92, 20.43, -206.00, 2.20, 2.20, 6.20)); // US-0120 arch-voussoir-04 ring-stone
  H(addBox(M.marbleDark, 214.12, 21.56, -206.00, 2.20, 2.20, 6.20)); // US-0121 arch-voussoir-05 ring-stone
  H(addBox(M.marbleDark, 212.11, 22.26, -206.00, 2.20, 2.20, 6.20)); // US-0122 arch-voussoir-06 ring-stone
  H(addBox(M.marbleDark, 210.00, 22.50, -206.00, 2.20, 2.20, 6.20)); // US-0123 arch-voussoir-07 ring-stone
  H(addBox(M.marbleDark, 207.89, 22.26, -206.00, 2.20, 2.20, 6.20)); // US-0124 arch-voussoir-08 ring-stone
  H(addBox(M.marbleDark, 205.88, 21.56, -206.00, 2.20, 2.20, 6.20)); // US-0125 arch-voussoir-09 ring-stone
  H(addBox(M.marbleDark, 204.08, 20.43, -206.00, 2.20, 2.20, 6.20)); // US-0126 arch-voussoir-10 ring-stone
  H(addBox(M.marbleDark, 202.57, 18.92, -206.00, 2.20, 2.20, 6.20)); // US-0127 arch-voussoir-11 ring-stone
  H(addBox(M.marbleDark, 201.44, 17.12, -206.00, 2.20, 2.20, 6.20)); // US-0128 arch-voussoir-12 ring-stone
  H(addBox(M.marbleDark, 200.74, 15.11, -206.00, 2.20, 2.20, 6.20)); // US-0129 arch-voussoir-13 ring-stone
  H(addBox(M.marbleDark, 200.50, 13.00, -206.00, 2.20, 2.20, 6.20)); // US-0130 arch-voussoir-14 ring-stone
  addBox(M.neonGold, 210.00, 23.60, -206.00, 2.40, 3.00, 6.40); // US-0131 arch-keystone-gilt
  addBox(M.marbleDark, 210.00, 24.90, -206.00, 22.00, 1.00, 6.60); // US-0132 arch-archivolt-cap
  addBox(M.marble, 200.50, 13.60, -206.00, 7.40, 1.00, 6.40); // US-0133 arch-impost-W
  addBox(M.marble, 219.50, 13.60, -206.00, 7.40, 1.00, 6.40); // US-0134 arch-impost-E
  addBox(M.holoBlue, 210.00, 9.00, -206.00, 11.00, 7.00, 0.30); // US-0135 arch-tympanum-holo
  addBox(M.glassDark, 206.00, 4.60, -206.00, 4.60, 7.20, 0.30); // US-0136 arch-door-leaf-W
  addBox(M.glassDark, 214.00, 4.60, -206.00, 4.60, 7.20, 0.30); // US-0137 arch-door-leaf-E
  addBox(M.steel, 210.00, 4.60, -206.00, 0.50, 7.20, 0.50); // US-0138 arch-door-mullion
  H(addBox(M.winGold, 210.00, 9.40, -205.70, 12.00, 1.40, 0.20)); // US-0139 arch-transom-gilt
  addBox(M.marbleDark, 151.50, 3.30, -206.85, 4.40, 0.50, 0.50); // US-0140 facade-win-00 sill
  addBox(M.marble, 151.50, 9.90, -206.85, 4.80, 0.60, 0.60); // US-0141 facade-win-00 lintel
  addBox(M.glassDark, 151.50, 6.60, -206.90, 3.60, 5.60, 0.25); // US-0142 facade-win-00 glazing
  H(addBox(M.steel, 151.50, 6.60, -206.70, 0.28, 5.60, 0.20)); // US-0143 facade-win-00 mullion-V
  H(addBox(M.steel, 151.50, 6.60, -206.70, 3.60, 0.28, 0.20)); // US-0144 facade-win-00 transom-H
  H(addBox(M.winCyan, 151.50, 6.60, -207.05, 3.20, 1.20, 0.18)); // US-0145 facade-win-00 glow-band
  addBox(M.marbleDark, 160.50, 3.30, -206.85, 4.40, 0.50, 0.50); // US-0146 facade-win-01 sill
  addBox(M.marble, 160.50, 9.90, -206.85, 4.80, 0.60, 0.60); // US-0147 facade-win-01 lintel
  addBox(M.glassDark, 160.50, 6.60, -206.90, 3.60, 5.60, 0.25); // US-0148 facade-win-01 glazing
  H(addBox(M.steel, 160.50, 6.60, -206.70, 0.28, 5.60, 0.20)); // US-0149 facade-win-01 mullion-V
  H(addBox(M.steel, 160.50, 6.60, -206.70, 3.60, 0.28, 0.20)); // US-0150 facade-win-01 transom-H
  H(addBox(M.winCyan, 160.50, 6.60, -207.05, 3.20, 1.20, 0.18)); // US-0151 facade-win-01 glow-band
  addBox(M.marbleDark, 169.50, 3.30, -206.85, 4.40, 0.50, 0.50); // US-0152 facade-win-02 sill
  addBox(M.marble, 169.50, 9.90, -206.85, 4.80, 0.60, 0.60); // US-0153 facade-win-02 lintel
  addBox(M.glassDark, 169.50, 6.60, -206.90, 3.60, 5.60, 0.25); // US-0154 facade-win-02 glazing
  H(addBox(M.steel, 169.50, 6.60, -206.70, 0.28, 5.60, 0.20)); // US-0155 facade-win-02 mullion-V
  H(addBox(M.steel, 169.50, 6.60, -206.70, 3.60, 0.28, 0.20)); // US-0156 facade-win-02 transom-H
  H(addBox(M.winCyan, 169.50, 6.60, -207.05, 3.20, 1.20, 0.18)); // US-0157 facade-win-02 glow-band
  addBox(M.marbleDark, 178.50, 3.30, -206.85, 4.40, 0.50, 0.50); // US-0158 facade-win-03 sill
  addBox(M.marble, 178.50, 9.90, -206.85, 4.80, 0.60, 0.60); // US-0159 facade-win-03 lintel
  addBox(M.glassDark, 178.50, 6.60, -206.90, 3.60, 5.60, 0.25); // US-0160 facade-win-03 glazing
  H(addBox(M.steel, 178.50, 6.60, -206.70, 0.28, 5.60, 0.20)); // US-0161 facade-win-03 mullion-V
  H(addBox(M.steel, 178.50, 6.60, -206.70, 3.60, 0.28, 0.20)); // US-0162 facade-win-03 transom-H
  H(addBox(M.winCyan, 178.50, 6.60, -207.05, 3.20, 1.20, 0.18)); // US-0163 facade-win-03 glow-band
  addBox(M.marbleDark, 187.50, 3.30, -206.85, 4.40, 0.50, 0.50); // US-0164 facade-win-04 sill
  addBox(M.marble, 187.50, 9.90, -206.85, 4.80, 0.60, 0.60); // US-0165 facade-win-04 lintel
  addBox(M.glassDark, 187.50, 6.60, -206.90, 3.60, 5.60, 0.25); // US-0166 facade-win-04 glazing
  H(addBox(M.steel, 187.50, 6.60, -206.70, 0.28, 5.60, 0.20)); // US-0167 facade-win-04 mullion-V
  H(addBox(M.steel, 187.50, 6.60, -206.70, 3.60, 0.28, 0.20)); // US-0168 facade-win-04 transom-H
  H(addBox(M.winCyan, 187.50, 6.60, -207.05, 3.20, 1.20, 0.18)); // US-0169 facade-win-04 glow-band
  addBox(M.marbleDark, 196.50, 3.30, -206.85, 4.40, 0.50, 0.50); // US-0170 facade-win-05 sill
  addBox(M.marble, 196.50, 9.90, -206.85, 4.80, 0.60, 0.60); // US-0171 facade-win-05 lintel
  addBox(M.glassDark, 196.50, 6.60, -206.90, 3.60, 5.60, 0.25); // US-0172 facade-win-05 glazing
  H(addBox(M.steel, 196.50, 6.60, -206.70, 0.28, 5.60, 0.20)); // US-0173 facade-win-05 mullion-V
  H(addBox(M.steel, 196.50, 6.60, -206.70, 3.60, 0.28, 0.20)); // US-0174 facade-win-05 transom-H
  H(addBox(M.winCyan, 196.50, 6.60, -207.05, 3.20, 1.20, 0.18)); // US-0175 facade-win-05 glow-band
  addBox(M.marbleDark, 223.50, 3.30, -206.85, 4.40, 0.50, 0.50); // US-0176 facade-win-08 sill
  addBox(M.marble, 223.50, 9.90, -206.85, 4.80, 0.60, 0.60); // US-0177 facade-win-08 lintel
  addBox(M.glassDark, 223.50, 6.60, -206.90, 3.60, 5.60, 0.25); // US-0178 facade-win-08 glazing
  H(addBox(M.steel, 223.50, 6.60, -206.70, 0.28, 5.60, 0.20)); // US-0179 facade-win-08 mullion-V
  H(addBox(M.steel, 223.50, 6.60, -206.70, 3.60, 0.28, 0.20)); // US-0180 facade-win-08 transom-H
  H(addBox(M.winCyan, 223.50, 6.60, -207.05, 3.20, 1.20, 0.18)); // US-0181 facade-win-08 glow-band
  addBox(M.marbleDark, 232.50, 3.30, -206.85, 4.40, 0.50, 0.50); // US-0182 facade-win-09 sill
  addBox(M.marble, 232.50, 9.90, -206.85, 4.80, 0.60, 0.60); // US-0183 facade-win-09 lintel
  addBox(M.glassDark, 232.50, 6.60, -206.90, 3.60, 5.60, 0.25); // US-0184 facade-win-09 glazing
  H(addBox(M.steel, 232.50, 6.60, -206.70, 0.28, 5.60, 0.20)); // US-0185 facade-win-09 mullion-V
  H(addBox(M.steel, 232.50, 6.60, -206.70, 3.60, 0.28, 0.20)); // US-0186 facade-win-09 transom-H
  H(addBox(M.winCyan, 232.50, 6.60, -207.05, 3.20, 1.20, 0.18)); // US-0187 facade-win-09 glow-band
  addBox(M.marbleDark, 241.50, 3.30, -206.85, 4.40, 0.50, 0.50); // US-0188 facade-win-10 sill
  addBox(M.marble, 241.50, 9.90, -206.85, 4.80, 0.60, 0.60); // US-0189 facade-win-10 lintel
  addBox(M.glassDark, 241.50, 6.60, -206.90, 3.60, 5.60, 0.25); // US-0190 facade-win-10 glazing
  H(addBox(M.steel, 241.50, 6.60, -206.70, 0.28, 5.60, 0.20)); // US-0191 facade-win-10 mullion-V
  H(addBox(M.steel, 241.50, 6.60, -206.70, 3.60, 0.28, 0.20)); // US-0192 facade-win-10 transom-H
  H(addBox(M.winCyan, 241.50, 6.60, -207.05, 3.20, 1.20, 0.18)); // US-0193 facade-win-10 glow-band
  addBox(M.marbleDark, 250.50, 3.30, -206.85, 4.40, 0.50, 0.50); // US-0194 facade-win-11 sill
  addBox(M.marble, 250.50, 9.90, -206.85, 4.80, 0.60, 0.60); // US-0195 facade-win-11 lintel
  addBox(M.glassDark, 250.50, 6.60, -206.90, 3.60, 5.60, 0.25); // US-0196 facade-win-11 glazing
  H(addBox(M.steel, 250.50, 6.60, -206.70, 0.28, 5.60, 0.20)); // US-0197 facade-win-11 mullion-V
  H(addBox(M.steel, 250.50, 6.60, -206.70, 3.60, 0.28, 0.20)); // US-0198 facade-win-11 transom-H
  H(addBox(M.winCyan, 250.50, 6.60, -207.05, 3.20, 1.20, 0.18)); // US-0199 facade-win-11 glow-band
  addBox(M.marbleDark, 259.50, 3.30, -206.85, 4.40, 0.50, 0.50); // US-0200 facade-win-12 sill
  addBox(M.marble, 259.50, 9.90, -206.85, 4.80, 0.60, 0.60); // US-0201 facade-win-12 lintel
  addBox(M.glassDark, 259.50, 6.60, -206.90, 3.60, 5.60, 0.25); // US-0202 facade-win-12 glazing
  H(addBox(M.steel, 259.50, 6.60, -206.70, 0.28, 5.60, 0.20)); // US-0203 facade-win-12 mullion-V
  H(addBox(M.steel, 259.50, 6.60, -206.70, 3.60, 0.28, 0.20)); // US-0204 facade-win-12 transom-H
  H(addBox(M.winCyan, 259.50, 6.60, -207.05, 3.20, 1.20, 0.18)); // US-0205 facade-win-12 glow-band
  addBox(M.marbleDark, 268.50, 3.30, -206.85, 4.40, 0.50, 0.50); // US-0206 facade-win-13 sill
  addBox(M.marble, 268.50, 9.90, -206.85, 4.80, 0.60, 0.60); // US-0207 facade-win-13 lintel
  addBox(M.glassDark, 268.50, 6.60, -206.90, 3.60, 5.60, 0.25); // US-0208 facade-win-13 glazing
  H(addBox(M.steel, 268.50, 6.60, -206.70, 0.28, 5.60, 0.20)); // US-0209 facade-win-13 mullion-V
  H(addBox(M.steel, 268.50, 6.60, -206.70, 3.60, 0.28, 0.20)); // US-0210 facade-win-13 transom-H
  H(addBox(M.winCyan, 268.50, 6.60, -207.05, 3.20, 1.20, 0.18)); // US-0211 facade-win-13 glow-band
  if (DETAIL >= 2) {
  H(addBox(M.steel, 150.30, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0212 facade-glazingbar-00-0 fine
  H(addBox(M.steel, 151.50, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0213 facade-glazingbar-00-1 fine
  H(addBox(M.steel, 152.70, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0214 facade-glazingbar-00-2 fine
  H(addBox(M.steel, 151.50, 4.40, -206.70, 3.60, 0.14, 0.14)); // US-0215 facade-glazingrail-00-0 fine
  H(addBox(M.steel, 151.50, 5.85, -206.70, 3.60, 0.14, 0.14)); // US-0216 facade-glazingrail-00-1 fine
  H(addBox(M.steel, 151.50, 7.30, -206.70, 3.60, 0.14, 0.14)); // US-0217 facade-glazingrail-00-2 fine
  H(addBox(M.steel, 151.50, 8.75, -206.70, 3.60, 0.14, 0.14)); // US-0218 facade-glazingrail-00-3 fine
  H(addBox(M.steel, 159.30, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0219 facade-glazingbar-01-0 fine
  H(addBox(M.steel, 160.50, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0220 facade-glazingbar-01-1 fine
  H(addBox(M.steel, 161.70, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0221 facade-glazingbar-01-2 fine
  H(addBox(M.steel, 160.50, 4.40, -206.70, 3.60, 0.14, 0.14)); // US-0222 facade-glazingrail-01-0 fine
  H(addBox(M.steel, 160.50, 5.85, -206.70, 3.60, 0.14, 0.14)); // US-0223 facade-glazingrail-01-1 fine
  H(addBox(M.steel, 160.50, 7.30, -206.70, 3.60, 0.14, 0.14)); // US-0224 facade-glazingrail-01-2 fine
  H(addBox(M.steel, 160.50, 8.75, -206.70, 3.60, 0.14, 0.14)); // US-0225 facade-glazingrail-01-3 fine
  H(addBox(M.steel, 168.30, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0226 facade-glazingbar-02-0 fine
  H(addBox(M.steel, 169.50, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0227 facade-glazingbar-02-1 fine
  H(addBox(M.steel, 170.70, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0228 facade-glazingbar-02-2 fine
  H(addBox(M.steel, 169.50, 4.40, -206.70, 3.60, 0.14, 0.14)); // US-0229 facade-glazingrail-02-0 fine
  H(addBox(M.steel, 169.50, 5.85, -206.70, 3.60, 0.14, 0.14)); // US-0230 facade-glazingrail-02-1 fine
  H(addBox(M.steel, 169.50, 7.30, -206.70, 3.60, 0.14, 0.14)); // US-0231 facade-glazingrail-02-2 fine
  H(addBox(M.steel, 169.50, 8.75, -206.70, 3.60, 0.14, 0.14)); // US-0232 facade-glazingrail-02-3 fine
  H(addBox(M.steel, 177.30, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0233 facade-glazingbar-03-0 fine
  H(addBox(M.steel, 178.50, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0234 facade-glazingbar-03-1 fine
  H(addBox(M.steel, 179.70, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0235 facade-glazingbar-03-2 fine
  H(addBox(M.steel, 178.50, 4.40, -206.70, 3.60, 0.14, 0.14)); // US-0236 facade-glazingrail-03-0 fine
  H(addBox(M.steel, 178.50, 5.85, -206.70, 3.60, 0.14, 0.14)); // US-0237 facade-glazingrail-03-1 fine
  H(addBox(M.steel, 178.50, 7.30, -206.70, 3.60, 0.14, 0.14)); // US-0238 facade-glazingrail-03-2 fine
  H(addBox(M.steel, 178.50, 8.75, -206.70, 3.60, 0.14, 0.14)); // US-0239 facade-glazingrail-03-3 fine
  H(addBox(M.steel, 186.30, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0240 facade-glazingbar-04-0 fine
  H(addBox(M.steel, 187.50, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0241 facade-glazingbar-04-1 fine
  H(addBox(M.steel, 188.70, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0242 facade-glazingbar-04-2 fine
  H(addBox(M.steel, 187.50, 4.40, -206.70, 3.60, 0.14, 0.14)); // US-0243 facade-glazingrail-04-0 fine
  H(addBox(M.steel, 187.50, 5.85, -206.70, 3.60, 0.14, 0.14)); // US-0244 facade-glazingrail-04-1 fine
  H(addBox(M.steel, 187.50, 7.30, -206.70, 3.60, 0.14, 0.14)); // US-0245 facade-glazingrail-04-2 fine
  H(addBox(M.steel, 187.50, 8.75, -206.70, 3.60, 0.14, 0.14)); // US-0246 facade-glazingrail-04-3 fine
  H(addBox(M.steel, 195.30, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0247 facade-glazingbar-05-0 fine
  H(addBox(M.steel, 196.50, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0248 facade-glazingbar-05-1 fine
  H(addBox(M.steel, 197.70, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0249 facade-glazingbar-05-2 fine
  H(addBox(M.steel, 196.50, 4.40, -206.70, 3.60, 0.14, 0.14)); // US-0250 facade-glazingrail-05-0 fine
  H(addBox(M.steel, 196.50, 5.85, -206.70, 3.60, 0.14, 0.14)); // US-0251 facade-glazingrail-05-1 fine
  H(addBox(M.steel, 196.50, 7.30, -206.70, 3.60, 0.14, 0.14)); // US-0252 facade-glazingrail-05-2 fine
  H(addBox(M.steel, 196.50, 8.75, -206.70, 3.60, 0.14, 0.14)); // US-0253 facade-glazingrail-05-3 fine
  H(addBox(M.steel, 222.30, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0254 facade-glazingbar-08-0 fine
  H(addBox(M.steel, 223.50, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0255 facade-glazingbar-08-1 fine
  H(addBox(M.steel, 224.70, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0256 facade-glazingbar-08-2 fine
  H(addBox(M.steel, 223.50, 4.40, -206.70, 3.60, 0.14, 0.14)); // US-0257 facade-glazingrail-08-0 fine
  H(addBox(M.steel, 223.50, 5.85, -206.70, 3.60, 0.14, 0.14)); // US-0258 facade-glazingrail-08-1 fine
  H(addBox(M.steel, 223.50, 7.30, -206.70, 3.60, 0.14, 0.14)); // US-0259 facade-glazingrail-08-2 fine
  H(addBox(M.steel, 223.50, 8.75, -206.70, 3.60, 0.14, 0.14)); // US-0260 facade-glazingrail-08-3 fine
  H(addBox(M.steel, 231.30, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0261 facade-glazingbar-09-0 fine
  H(addBox(M.steel, 232.50, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0262 facade-glazingbar-09-1 fine
  H(addBox(M.steel, 233.70, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0263 facade-glazingbar-09-2 fine
  H(addBox(M.steel, 232.50, 4.40, -206.70, 3.60, 0.14, 0.14)); // US-0264 facade-glazingrail-09-0 fine
  H(addBox(M.steel, 232.50, 5.85, -206.70, 3.60, 0.14, 0.14)); // US-0265 facade-glazingrail-09-1 fine
  H(addBox(M.steel, 232.50, 7.30, -206.70, 3.60, 0.14, 0.14)); // US-0266 facade-glazingrail-09-2 fine
  H(addBox(M.steel, 232.50, 8.75, -206.70, 3.60, 0.14, 0.14)); // US-0267 facade-glazingrail-09-3 fine
  H(addBox(M.steel, 240.30, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0268 facade-glazingbar-10-0 fine
  H(addBox(M.steel, 241.50, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0269 facade-glazingbar-10-1 fine
  H(addBox(M.steel, 242.70, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0270 facade-glazingbar-10-2 fine
  H(addBox(M.steel, 241.50, 4.40, -206.70, 3.60, 0.14, 0.14)); // US-0271 facade-glazingrail-10-0 fine
  H(addBox(M.steel, 241.50, 5.85, -206.70, 3.60, 0.14, 0.14)); // US-0272 facade-glazingrail-10-1 fine
  H(addBox(M.steel, 241.50, 7.30, -206.70, 3.60, 0.14, 0.14)); // US-0273 facade-glazingrail-10-2 fine
  H(addBox(M.steel, 241.50, 8.75, -206.70, 3.60, 0.14, 0.14)); // US-0274 facade-glazingrail-10-3 fine
  H(addBox(M.steel, 249.30, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0275 facade-glazingbar-11-0 fine
  H(addBox(M.steel, 250.50, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0276 facade-glazingbar-11-1 fine
  H(addBox(M.steel, 251.70, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0277 facade-glazingbar-11-2 fine
  H(addBox(M.steel, 250.50, 4.40, -206.70, 3.60, 0.14, 0.14)); // US-0278 facade-glazingrail-11-0 fine
  H(addBox(M.steel, 250.50, 5.85, -206.70, 3.60, 0.14, 0.14)); // US-0279 facade-glazingrail-11-1 fine
  H(addBox(M.steel, 250.50, 7.30, -206.70, 3.60, 0.14, 0.14)); // US-0280 facade-glazingrail-11-2 fine
  H(addBox(M.steel, 250.50, 8.75, -206.70, 3.60, 0.14, 0.14)); // US-0281 facade-glazingrail-11-3 fine
  H(addBox(M.steel, 258.30, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0282 facade-glazingbar-12-0 fine
  H(addBox(M.steel, 259.50, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0283 facade-glazingbar-12-1 fine
  H(addBox(M.steel, 260.70, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0284 facade-glazingbar-12-2 fine
  H(addBox(M.steel, 259.50, 4.40, -206.70, 3.60, 0.14, 0.14)); // US-0285 facade-glazingrail-12-0 fine
  H(addBox(M.steel, 259.50, 5.85, -206.70, 3.60, 0.14, 0.14)); // US-0286 facade-glazingrail-12-1 fine
  H(addBox(M.steel, 259.50, 7.30, -206.70, 3.60, 0.14, 0.14)); // US-0287 facade-glazingrail-12-2 fine
  H(addBox(M.steel, 259.50, 8.75, -206.70, 3.60, 0.14, 0.14)); // US-0288 facade-glazingrail-12-3 fine
  H(addBox(M.steel, 267.30, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0289 facade-glazingbar-13-0 fine
  H(addBox(M.steel, 268.50, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0290 facade-glazingbar-13-1 fine
  H(addBox(M.steel, 269.70, 6.60, -206.70, 0.16, 5.60, 0.16)); // US-0291 facade-glazingbar-13-2 fine
  H(addBox(M.steel, 268.50, 4.40, -206.70, 3.60, 0.14, 0.14)); // US-0292 facade-glazingrail-13-0 fine
  H(addBox(M.steel, 268.50, 5.85, -206.70, 3.60, 0.14, 0.14)); // US-0293 facade-glazingrail-13-1 fine
  H(addBox(M.steel, 268.50, 7.30, -206.70, 3.60, 0.14, 0.14)); // US-0294 facade-glazingrail-13-2 fine
  H(addBox(M.steel, 268.50, 8.75, -206.70, 3.60, 0.14, 0.14)); // US-0295 facade-glazingrail-13-3 fine
  }
  addBox(M.marble, 210.00, 22.60, -220.00, 120.00, 4.40, 24.00); // US-0296 headhouse-attic mass
  addBox(M.marbleDark, 210.00, 25.10, -220.00, 122.00, 0.80, 26.00); // US-0297 headhouse-attic-cornice
  H(addBox(M.marbleDark, 151.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0298 attic-dentil-00 tooth
  H(addBox(M.marbleDark, 153.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0299 attic-dentil-01 tooth
  H(addBox(M.marbleDark, 155.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0300 attic-dentil-02 tooth
  H(addBox(M.marbleDark, 157.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0301 attic-dentil-03 tooth
  H(addBox(M.marbleDark, 159.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0302 attic-dentil-04 tooth
  H(addBox(M.marbleDark, 161.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0303 attic-dentil-05 tooth
  H(addBox(M.marbleDark, 163.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0304 attic-dentil-06 tooth
  H(addBox(M.marbleDark, 165.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0305 attic-dentil-07 tooth
  H(addBox(M.marbleDark, 167.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0306 attic-dentil-08 tooth
  H(addBox(M.marbleDark, 169.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0307 attic-dentil-09 tooth
  H(addBox(M.marbleDark, 171.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0308 attic-dentil-10 tooth
  H(addBox(M.marbleDark, 173.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0309 attic-dentil-11 tooth
  H(addBox(M.marbleDark, 175.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0310 attic-dentil-12 tooth
  H(addBox(M.marbleDark, 177.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0311 attic-dentil-13 tooth
  H(addBox(M.marbleDark, 179.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0312 attic-dentil-14 tooth
  H(addBox(M.marbleDark, 181.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0313 attic-dentil-15 tooth
  H(addBox(M.marbleDark, 183.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0314 attic-dentil-16 tooth
  H(addBox(M.marbleDark, 185.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0315 attic-dentil-17 tooth
  H(addBox(M.marbleDark, 187.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0316 attic-dentil-18 tooth
  H(addBox(M.marbleDark, 189.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0317 attic-dentil-19 tooth
  H(addBox(M.marbleDark, 191.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0318 attic-dentil-20 tooth
  H(addBox(M.marbleDark, 193.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0319 attic-dentil-21 tooth
  H(addBox(M.marbleDark, 195.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0320 attic-dentil-22 tooth
  H(addBox(M.marbleDark, 197.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0321 attic-dentil-23 tooth
  H(addBox(M.marbleDark, 199.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0322 attic-dentil-24 tooth
  H(addBox(M.marbleDark, 201.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0323 attic-dentil-25 tooth
  H(addBox(M.marbleDark, 203.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0324 attic-dentil-26 tooth
  H(addBox(M.marbleDark, 205.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0325 attic-dentil-27 tooth
  H(addBox(M.marbleDark, 207.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0326 attic-dentil-28 tooth
  H(addBox(M.marbleDark, 209.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0327 attic-dentil-29 tooth
  H(addBox(M.marbleDark, 211.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0328 attic-dentil-30 tooth
  H(addBox(M.marbleDark, 213.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0329 attic-dentil-31 tooth
  H(addBox(M.marbleDark, 215.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0330 attic-dentil-32 tooth
  H(addBox(M.marbleDark, 217.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0331 attic-dentil-33 tooth
  H(addBox(M.marbleDark, 219.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0332 attic-dentil-34 tooth
  H(addBox(M.marbleDark, 221.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0333 attic-dentil-35 tooth
  H(addBox(M.marbleDark, 223.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0334 attic-dentil-36 tooth
  H(addBox(M.marbleDark, 225.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0335 attic-dentil-37 tooth
  H(addBox(M.marbleDark, 227.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0336 attic-dentil-38 tooth
  H(addBox(M.marbleDark, 229.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0337 attic-dentil-39 tooth
  H(addBox(M.marbleDark, 231.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0338 attic-dentil-40 tooth
  H(addBox(M.marbleDark, 233.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0339 attic-dentil-41 tooth
  H(addBox(M.marbleDark, 235.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0340 attic-dentil-42 tooth
  H(addBox(M.marbleDark, 237.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0341 attic-dentil-43 tooth
  H(addBox(M.marbleDark, 239.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0342 attic-dentil-44 tooth
  H(addBox(M.marbleDark, 241.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0343 attic-dentil-45 tooth
  H(addBox(M.marbleDark, 243.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0344 attic-dentil-46 tooth
  H(addBox(M.marbleDark, 245.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0345 attic-dentil-47 tooth
  H(addBox(M.marbleDark, 247.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0346 attic-dentil-48 tooth
  H(addBox(M.marbleDark, 249.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0347 attic-dentil-49 tooth
  H(addBox(M.marbleDark, 251.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0348 attic-dentil-50 tooth
  H(addBox(M.marbleDark, 253.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0349 attic-dentil-51 tooth
  H(addBox(M.marbleDark, 255.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0350 attic-dentil-52 tooth
  H(addBox(M.marbleDark, 257.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0351 attic-dentil-53 tooth
  H(addBox(M.marbleDark, 259.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0352 attic-dentil-54 tooth
  H(addBox(M.marbleDark, 261.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0353 attic-dentil-55 tooth
  H(addBox(M.marbleDark, 263.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0354 attic-dentil-56 tooth
  H(addBox(M.marbleDark, 265.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0355 attic-dentil-57 tooth
  H(addBox(M.marbleDark, 267.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0356 attic-dentil-58 tooth
  H(addBox(M.marbleDark, 269.00, 25.80, -207.80, 0.90, 0.70, 0.90)); // US-0357 attic-dentil-59 tooth
  addBox(M.marble, 210.00, 27.20, -207.80, 122.00, 0.50, 1.00); // US-0358 attic-balustrade-rail
  H(addBox(M.marble, 151.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0359 attic-baluster-00
  H(addBox(M.marble, 154.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0360 attic-baluster-01
  H(addBox(M.marble, 157.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0361 attic-baluster-02
  H(addBox(M.marble, 160.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0362 attic-baluster-03
  H(addBox(M.marble, 163.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0363 attic-baluster-04
  H(addBox(M.marble, 166.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0364 attic-baluster-05
  H(addBox(M.marble, 169.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0365 attic-baluster-06
  H(addBox(M.marble, 172.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0366 attic-baluster-07
  H(addBox(M.marble, 175.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0367 attic-baluster-08
  H(addBox(M.marble, 178.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0368 attic-baluster-09
  H(addBox(M.marble, 181.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0369 attic-baluster-10
  H(addBox(M.marble, 184.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0370 attic-baluster-11
  H(addBox(M.marble, 187.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0371 attic-baluster-12
  H(addBox(M.marble, 190.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0372 attic-baluster-13
  H(addBox(M.marble, 193.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0373 attic-baluster-14
  H(addBox(M.marble, 196.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0374 attic-baluster-15
  H(addBox(M.marble, 199.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0375 attic-baluster-16
  H(addBox(M.marble, 202.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0376 attic-baluster-17
  H(addBox(M.marble, 205.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0377 attic-baluster-18
  H(addBox(M.marble, 208.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0378 attic-baluster-19
  H(addBox(M.marble, 211.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0379 attic-baluster-20
  H(addBox(M.marble, 214.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0380 attic-baluster-21
  H(addBox(M.marble, 217.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0381 attic-baluster-22
  H(addBox(M.marble, 220.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0382 attic-baluster-23
  H(addBox(M.marble, 223.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0383 attic-baluster-24
  H(addBox(M.marble, 226.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0384 attic-baluster-25
  H(addBox(M.marble, 229.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0385 attic-baluster-26
  H(addBox(M.marble, 232.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0386 attic-baluster-27
  H(addBox(M.marble, 235.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0387 attic-baluster-28
  H(addBox(M.marble, 238.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0388 attic-baluster-29
  H(addBox(M.marble, 241.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0389 attic-baluster-30
  H(addBox(M.marble, 244.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0390 attic-baluster-31
  H(addBox(M.marble, 247.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0391 attic-baluster-32
  H(addBox(M.marble, 250.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0392 attic-baluster-33
  H(addBox(M.marble, 253.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0393 attic-baluster-34
  H(addBox(M.marble, 256.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0394 attic-baluster-35
  H(addBox(M.marble, 259.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0395 attic-baluster-36
  H(addBox(M.marble, 262.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0396 attic-baluster-37
  H(addBox(M.marble, 265.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0397 attic-baluster-38
  H(addBox(M.marble, 268.50, 26.40, -207.80, 0.40, 1.20, 0.40)); // US-0398 attic-baluster-39
  H(addBox(M.neonGold, 177.00, 21.20, -207.55, 3.40, 2.00, 0.35)); // US-0399 frieze-letter-U-00 gilt-face
  addBox(M.marbleDark, 177.00, 21.20, -207.80, 3.80, 2.40, 0.25); // US-0400 frieze-letter-U-00 plaque-back
  H(addBox(M.steel, 177.00, 22.50, -207.55, 3.80, 0.25, 0.30)); // US-0401 frieze-letter-U-00 cap-trim
  H(addBox(M.neonGold, 183.00, 21.20, -207.55, 3.40, 2.00, 0.35)); // US-0402 frieze-letter-N-01 gilt-face
  addBox(M.marbleDark, 183.00, 21.20, -207.80, 3.80, 2.40, 0.25); // US-0403 frieze-letter-N-01 plaque-back
  H(addBox(M.steel, 183.00, 22.50, -207.55, 3.80, 0.25, 0.30)); // US-0404 frieze-letter-N-01 cap-trim
  H(addBox(M.neonGold, 189.00, 21.20, -207.55, 3.40, 2.00, 0.35)); // US-0405 frieze-letter-I-02 gilt-face
  addBox(M.marbleDark, 189.00, 21.20, -207.80, 3.80, 2.40, 0.25); // US-0406 frieze-letter-I-02 plaque-back
  H(addBox(M.steel, 189.00, 22.50, -207.55, 3.80, 0.25, 0.30)); // US-0407 frieze-letter-I-02 cap-trim
  H(addBox(M.neonGold, 195.00, 21.20, -207.55, 3.40, 2.00, 0.35)); // US-0408 frieze-letter-O-03 gilt-face
  addBox(M.marbleDark, 195.00, 21.20, -207.80, 3.80, 2.40, 0.25); // US-0409 frieze-letter-O-03 plaque-back
  H(addBox(M.steel, 195.00, 22.50, -207.55, 3.80, 0.25, 0.30)); // US-0410 frieze-letter-O-03 cap-trim
  H(addBox(M.neonGold, 201.00, 21.20, -207.55, 3.40, 2.00, 0.35)); // US-0411 frieze-letter-N-04 gilt-face
  addBox(M.marbleDark, 201.00, 21.20, -207.80, 3.80, 2.40, 0.25); // US-0412 frieze-letter-N-04 plaque-back
  H(addBox(M.steel, 201.00, 22.50, -207.55, 3.80, 0.25, 0.30)); // US-0413 frieze-letter-N-04 cap-trim
  H(addBox(M.neonGold, 207.00, 21.20, -207.55, 3.40, 2.00, 0.35)); // US-0414 frieze-letter-S-05 gilt-face
  addBox(M.marbleDark, 207.00, 21.20, -207.80, 3.80, 2.40, 0.25); // US-0415 frieze-letter-S-05 plaque-back
  H(addBox(M.steel, 207.00, 22.50, -207.55, 3.80, 0.25, 0.30)); // US-0416 frieze-letter-S-05 cap-trim
  H(addBox(M.neonGold, 213.00, 21.20, -207.55, 3.40, 2.00, 0.35)); // US-0417 frieze-letter-T-06 gilt-face
  addBox(M.marbleDark, 213.00, 21.20, -207.80, 3.80, 2.40, 0.25); // US-0418 frieze-letter-T-06 plaque-back
  H(addBox(M.steel, 213.00, 22.50, -207.55, 3.80, 0.25, 0.30)); // US-0419 frieze-letter-T-06 cap-trim
  H(addBox(M.neonGold, 219.00, 21.20, -207.55, 3.40, 2.00, 0.35)); // US-0420 frieze-letter-A-07 gilt-face
  addBox(M.marbleDark, 219.00, 21.20, -207.80, 3.80, 2.40, 0.25); // US-0421 frieze-letter-A-07 plaque-back
  H(addBox(M.steel, 219.00, 22.50, -207.55, 3.80, 0.25, 0.30)); // US-0422 frieze-letter-A-07 cap-trim
  H(addBox(M.neonGold, 225.00, 21.20, -207.55, 3.40, 2.00, 0.35)); // US-0423 frieze-letter-T-08 gilt-face
  addBox(M.marbleDark, 225.00, 21.20, -207.80, 3.80, 2.40, 0.25); // US-0424 frieze-letter-T-08 plaque-back
  H(addBox(M.steel, 225.00, 22.50, -207.55, 3.80, 0.25, 0.30)); // US-0425 frieze-letter-T-08 cap-trim
  H(addBox(M.neonGold, 231.00, 21.20, -207.55, 3.40, 2.00, 0.35)); // US-0426 frieze-letter-I-09 gilt-face
  addBox(M.marbleDark, 231.00, 21.20, -207.80, 3.80, 2.40, 0.25); // US-0427 frieze-letter-I-09 plaque-back
  H(addBox(M.steel, 231.00, 22.50, -207.55, 3.80, 0.25, 0.30)); // US-0428 frieze-letter-I-09 cap-trim
  H(addBox(M.neonGold, 237.00, 21.20, -207.55, 3.40, 2.00, 0.35)); // US-0429 frieze-letter-O-10 gilt-face
  addBox(M.marbleDark, 237.00, 21.20, -207.80, 3.80, 2.40, 0.25); // US-0430 frieze-letter-O-10 plaque-back
  H(addBox(M.steel, 237.00, 22.50, -207.55, 3.80, 0.25, 0.30)); // US-0431 frieze-letter-O-10 cap-trim
  H(addBox(M.neonGold, 243.00, 21.20, -207.55, 3.40, 2.00, 0.35)); // US-0432 frieze-letter-N-11 gilt-face
  addBox(M.marbleDark, 243.00, 21.20, -207.80, 3.80, 2.40, 0.25); // US-0433 frieze-letter-N-11 plaque-back
  H(addBox(M.steel, 243.00, 22.50, -207.55, 3.80, 0.25, 0.30)); // US-0434 frieze-letter-N-11 cap-trim
  addBox(M.marble, 210.00, 30.00, -220.00, 20.00, 10.00, 20.00, 0, true, { kind: 'civic' }); // US-0435 clocktower-base mass
  addBox(M.marbleDark, 210.00, 35.40, -220.00, 22.00, 0.90, 22.00); // US-0436 clocktower-base-cornice
  addBox(M.marble, 210.00, 36.50, -220.00, 18.00, 4.80, 18.00); // US-0437 clocktower-shaft-tier-0 setback
  H(addBox(M.winGold, 210.00, 36.50, -210.88, 9.00, 1.60, 0.22)); // US-0438 clocktower-shaft-slit-S-0
  H(addBox(M.winGold, 210.00, 36.50, -229.12, 9.00, 1.60, 0.22)); // US-0439 clocktower-shaft-slit-N-0
  addBox(M.marbleDark, 210.00, 41.70, -220.00, 16.80, 4.80, 16.80); // US-0440 clocktower-shaft-tier-1 setback
  H(addBox(M.winGold, 210.00, 41.70, -211.48, 8.40, 1.60, 0.22)); // US-0441 clocktower-shaft-slit-S-1
  H(addBox(M.winGold, 210.00, 41.70, -228.52, 8.40, 1.60, 0.22)); // US-0442 clocktower-shaft-slit-N-1
  addBox(M.marble, 210.00, 46.90, -220.00, 15.60, 4.80, 15.60); // US-0443 clocktower-shaft-tier-2 setback
  H(addBox(M.winGold, 210.00, 46.90, -212.08, 7.80, 1.60, 0.22)); // US-0444 clocktower-shaft-slit-S-2
  H(addBox(M.winGold, 210.00, 46.90, -227.92, 7.80, 1.60, 0.22)); // US-0445 clocktower-shaft-slit-N-2
  addBox(M.marbleDark, 210.00, 52.10, -220.00, 14.40, 4.80, 14.40); // US-0446 clocktower-shaft-tier-3 setback
  H(addBox(M.winGold, 210.00, 52.10, -212.68, 7.20, 1.60, 0.22)); // US-0447 clocktower-shaft-slit-S-3
  H(addBox(M.winGold, 210.00, 52.10, -227.32, 7.20, 1.60, 0.22)); // US-0448 clocktower-shaft-slit-N-3
  addBox(M.marble, 210.00, 57.30, -220.00, 13.20, 4.80, 13.20); // US-0449 clocktower-shaft-tier-4 setback
  H(addBox(M.winGold, 210.00, 57.30, -213.28, 6.60, 1.60, 0.22)); // US-0450 clocktower-shaft-slit-S-4
  H(addBox(M.winGold, 210.00, 57.30, -226.72, 6.60, 1.60, 0.22)); // US-0451 clocktower-shaft-slit-N-4
  addBox(M.marbleDark, 210.00, 62.50, -220.00, 12.00, 4.80, 12.00); // US-0452 clocktower-shaft-tier-5 setback
  H(addBox(M.winGold, 210.00, 62.50, -213.88, 6.00, 1.60, 0.22)); // US-0453 clocktower-shaft-slit-S-5
  H(addBox(M.winGold, 210.00, 62.50, -226.12, 6.00, 1.60, 0.22)); // US-0454 clocktower-shaft-slit-N-5
  addBox(M.marbleDark, 210.00, 68.40, -220.00, 13.00, 1.00, 13.00); // US-0455 clocktower-belfry-floor
  addCyl(M.marble, 215.50, 72.00, -214.50, 1.60, 7.00); // US-0456 belfry-pier-0 corner
  addBox(M.marbleDark, 215.50, 75.90, -214.50, 2.20, 0.80, 2.20); // US-0457 belfry-pier-0 cap
  addCyl(M.marble, 215.50, 72.00, -225.50, 1.60, 7.00); // US-0458 belfry-pier-1 corner
  addBox(M.marbleDark, 215.50, 75.90, -225.50, 2.20, 0.80, 2.20); // US-0459 belfry-pier-1 cap
  addCyl(M.marble, 204.50, 72.00, -214.50, 1.60, 7.00); // US-0460 belfry-pier-2 corner
  addBox(M.marbleDark, 204.50, 75.90, -214.50, 2.20, 0.80, 2.20); // US-0461 belfry-pier-2 cap
  addCyl(M.marble, 204.50, 72.00, -225.50, 1.60, 7.00); // US-0462 belfry-pier-3 corner
  addBox(M.marbleDark, 204.50, 75.90, -225.50, 2.20, 0.80, 2.20); // US-0463 belfry-pier-3 cap
  addBox(M.marbleDark, 210.00, 76.60, -220.00, 14.00, 1.00, 14.00); // US-0464 belfry-entablature
  H(addBox(M.neonCyan, 202.80, 77.30, -212.95, 3.60, 0.50, 0.20)); // US-0465 belfry-frieze-light-S-0
  H(addBox(M.neonCyan, 207.60, 77.30, -212.95, 3.60, 0.50, 0.20)); // US-0466 belfry-frieze-light-S-1
  H(addBox(M.neonCyan, 212.40, 77.30, -212.95, 3.60, 0.50, 0.20)); // US-0467 belfry-frieze-light-S-2
  H(addBox(M.neonCyan, 217.20, 77.30, -212.95, 3.60, 0.50, 0.20)); // US-0468 belfry-frieze-light-S-3
  addBox(M.marble, 210.00, 77.60, -220.00, 12.00, 1.10, 12.00); // US-0469 clocktower-dome-slab-0
  addBox(M.marble, 210.00, 78.75, -220.00, 10.70, 1.10, 10.70); // US-0470 clocktower-dome-slab-1
  addBox(M.marble, 210.00, 79.90, -220.00, 9.40, 1.10, 9.40); // US-0471 clocktower-dome-slab-2
  addBox(M.marble, 210.00, 81.05, -220.00, 8.10, 1.10, 8.10); // US-0472 clocktower-dome-slab-3
  addBox(M.marble, 210.00, 82.20, -220.00, 6.80, 1.10, 6.80); // US-0473 clocktower-dome-slab-4
  addBox(M.marble, 210.00, 83.35, -220.00, 5.50, 1.10, 5.50); // US-0474 clocktower-dome-slab-5
  addBox(M.marble, 210.00, 84.50, -220.00, 4.20, 1.10, 4.20); // US-0475 clocktower-dome-slab-6
  addBox(M.marble, 210.00, 85.65, -220.00, 2.90, 1.10, 2.90); // US-0476 clocktower-dome-slab-7
  addBox(M.neonGold, 210.00, 87.30, -220.00, 1.80, 1.80, 1.80); // US-0477 clocktower-finial-orb
  addCyl(M.steel, 210.00, 89.00, -220.00, 0.50, 2.60); // US-0478 clocktower-flagmast
  H(addBox(M.neonPink, 211.60, 89.60, -220.00, 2.80, 1.60, 0.12)); // US-0479 clocktower-pennant
  addBox(M.capitolPlaza, 210.00, 62.00, -212.65, 8.00, 8.00, 0.60); // US-0480 clock-dial-face-0
  H(addBox(M.steel, 210.00, 62.00, -212.65, 8.60, 8.60, 0.80)); // US-0481 clock-dial-bezel-0
  H(addBox(M.lampGlow, 210.00, 62.00, -212.65, 5.60, 5.60, 0.40)); // US-0482 clock-dial-glow-0
  addBox(M.capitolPlaza, 210.00, 62.00, -227.35, 8.00, 8.00, 0.60); // US-0483 clock-dial-face-1
  H(addBox(M.steel, 210.00, 62.00, -227.35, 8.60, 8.60, 0.80)); // US-0484 clock-dial-bezel-1
  H(addBox(M.lampGlow, 210.00, 62.00, -227.35, 5.60, 5.60, 0.40)); // US-0485 clock-dial-glow-1
  addBox(M.capitolPlaza, 217.35, 62.00, -220.00, 0.60, 8.00, 8.00); // US-0486 clock-dial-face-2
  H(addBox(M.steel, 217.35, 62.00, -220.00, 0.80, 8.60, 8.60)); // US-0487 clock-dial-bezel-2
  H(addBox(M.lampGlow, 217.35, 62.00, -220.00, 0.40, 5.60, 5.60)); // US-0488 clock-dial-glow-2
  addBox(M.capitolPlaza, 202.65, 62.00, -220.00, 0.60, 8.00, 8.00); // US-0489 clock-dial-face-3
  H(addBox(M.steel, 202.65, 62.00, -220.00, 0.80, 8.60, 8.60)); // US-0490 clock-dial-bezel-3
  H(addBox(M.lampGlow, 202.65, 62.00, -220.00, 0.40, 5.60, 5.60)); // US-0491 clock-dial-glow-3
  H(addBox(M.steel, 213.00, 62.00, -212.45, 0.50, 0.50, 0.18)); // US-0492 clock-numeral-S-00
  H(addBox(M.steel, 213.00, 62.00, -227.55, 0.50, 0.50, 0.18)); // US-0493 clock-numeral-N-00
  H(addBox(M.steel, 212.60, 63.50, -212.45, 0.50, 0.50, 0.18)); // US-0494 clock-numeral-S-01
  H(addBox(M.steel, 212.60, 63.50, -227.55, 0.50, 0.50, 0.18)); // US-0495 clock-numeral-N-01
  H(addBox(M.steel, 211.50, 64.60, -212.45, 0.50, 0.50, 0.18)); // US-0496 clock-numeral-S-02
  H(addBox(M.steel, 211.50, 64.60, -227.55, 0.50, 0.50, 0.18)); // US-0497 clock-numeral-N-02
  H(addBox(M.steel, 210.00, 65.00, -212.45, 0.50, 0.50, 0.18)); // US-0498 clock-numeral-S-03
  H(addBox(M.steel, 210.00, 65.00, -227.55, 0.50, 0.50, 0.18)); // US-0499 clock-numeral-N-03
  H(addBox(M.steel, 208.50, 64.60, -212.45, 0.50, 0.50, 0.18)); // US-0500 clock-numeral-S-04
  H(addBox(M.steel, 208.50, 64.60, -227.55, 0.50, 0.50, 0.18)); // US-0501 clock-numeral-N-04
  H(addBox(M.steel, 207.40, 63.50, -212.45, 0.50, 0.50, 0.18)); // US-0502 clock-numeral-S-05
  H(addBox(M.steel, 207.40, 63.50, -227.55, 0.50, 0.50, 0.18)); // US-0503 clock-numeral-N-05
  H(addBox(M.steel, 207.00, 62.00, -212.45, 0.50, 0.50, 0.18)); // US-0504 clock-numeral-S-06
  H(addBox(M.steel, 207.00, 62.00, -227.55, 0.50, 0.50, 0.18)); // US-0505 clock-numeral-N-06
  H(addBox(M.steel, 207.40, 60.50, -212.45, 0.50, 0.50, 0.18)); // US-0506 clock-numeral-S-07
  H(addBox(M.steel, 207.40, 60.50, -227.55, 0.50, 0.50, 0.18)); // US-0507 clock-numeral-N-07
  H(addBox(M.steel, 208.50, 59.40, -212.45, 0.50, 0.50, 0.18)); // US-0508 clock-numeral-S-08
  H(addBox(M.steel, 208.50, 59.40, -227.55, 0.50, 0.50, 0.18)); // US-0509 clock-numeral-N-08
  H(addBox(M.steel, 210.00, 59.00, -212.45, 0.50, 0.50, 0.18)); // US-0510 clock-numeral-S-09
  H(addBox(M.steel, 210.00, 59.00, -227.55, 0.50, 0.50, 0.18)); // US-0511 clock-numeral-N-09
  H(addBox(M.steel, 211.50, 59.40, -212.45, 0.50, 0.50, 0.18)); // US-0512 clock-numeral-S-10
  H(addBox(M.steel, 211.50, 59.40, -227.55, 0.50, 0.50, 0.18)); // US-0513 clock-numeral-N-10
  H(addBox(M.steel, 212.60, 60.50, -212.45, 0.50, 0.50, 0.18)); // US-0514 clock-numeral-S-11
  H(addBox(M.steel, 212.60, 60.50, -227.55, 0.50, 0.50, 0.18)); // US-0515 clock-numeral-N-11
  const clockNode = new BABYLON.TransformNode('us-clock', scene);
  clockNode.position.set(sx(210.00), 62.00, sz(-212.20));
  const clockMin = addDynBox(M.steel, clockNode, 0, 1.6, 0, 0.35, 3.4, 0.20); // US minute-hand
  const clockHr = addDynBox(M.neonGold, clockNode, 0, -1.0, 0, 0.45, 2.2, 0.20); // US hour-hand
  addDynCyl(M.marbleDark, clockNode, 0, 0, -0.25, 1.2, 0.5); // US clock-hub
  animated.push((t) => { const a = t * 0.05; clockMin.position.y = Math.cos(a) * 1.6; clockMin.position.x = Math.sin(a) * 1.6; clockMin.rotation.z = -a; const b = t * 0.004; clockHr.position.y = Math.cos(b) * 1.0; clockHr.position.x = Math.sin(b) * 1.0; clockHr.rotation.z = -b; });
  addBox(M.marble, 132.00, 3.80, -220.00, 26.00, 6.00, 24.00, 0, true, { kind: 'civic' }); // US-0516 wing-W mass
  addBox(M.marbleDark, 132.00, 7.10, -220.00, 28.00, 0.80, 26.00); // US-0517 wing-W cornice
  addBox(M.marble, 132.00, 8.60, -220.00, 24.00, 2.40, 22.00); // US-0518 wing-W parapet
  H(addBox(M.neonCyan, 132.00, 7.70, -206.95, 24.00, 0.25, 0.20)); // US-0519 wing-W cornice-light
  addBox(M.glassDark, 122.00, 4.20, -207.90, 3.00, 4.40, 0.25); // US-0520 wing-W-win-0 glazing
  H(addBox(M.steel, 122.00, 4.20, -207.75, 0.22, 4.40, 0.16)); // US-0521 wing-W-win-0 mullion
  addBox(M.marbleDark, 122.00, 2.10, -207.90, 3.40, 0.40, 0.40); // US-0522 wing-W-win-0 sill
  addBox(M.marble, 122.00, 6.60, -207.90, 3.40, 0.50, 0.50); // US-0523 wing-W-win-0 lintel
  addBox(M.glassDark, 127.00, 4.20, -207.90, 3.00, 4.40, 0.25); // US-0524 wing-W-win-1 glazing
  H(addBox(M.steel, 127.00, 4.20, -207.75, 0.22, 4.40, 0.16)); // US-0525 wing-W-win-1 mullion
  addBox(M.marbleDark, 127.00, 2.10, -207.90, 3.40, 0.40, 0.40); // US-0526 wing-W-win-1 sill
  addBox(M.marble, 127.00, 6.60, -207.90, 3.40, 0.50, 0.50); // US-0527 wing-W-win-1 lintel
  addBox(M.glassDark, 132.00, 4.20, -207.90, 3.00, 4.40, 0.25); // US-0528 wing-W-win-2 glazing
  H(addBox(M.steel, 132.00, 4.20, -207.75, 0.22, 4.40, 0.16)); // US-0529 wing-W-win-2 mullion
  addBox(M.marbleDark, 132.00, 2.10, -207.90, 3.40, 0.40, 0.40); // US-0530 wing-W-win-2 sill
  addBox(M.marble, 132.00, 6.60, -207.90, 3.40, 0.50, 0.50); // US-0531 wing-W-win-2 lintel
  addBox(M.glassDark, 137.00, 4.20, -207.90, 3.00, 4.40, 0.25); // US-0532 wing-W-win-3 glazing
  H(addBox(M.steel, 137.00, 4.20, -207.75, 0.22, 4.40, 0.16)); // US-0533 wing-W-win-3 mullion
  addBox(M.marbleDark, 137.00, 2.10, -207.90, 3.40, 0.40, 0.40); // US-0534 wing-W-win-3 sill
  addBox(M.marble, 137.00, 6.60, -207.90, 3.40, 0.50, 0.50); // US-0535 wing-W-win-3 lintel
  addBox(M.glassDark, 142.00, 4.20, -207.90, 3.00, 4.40, 0.25); // US-0536 wing-W-win-4 glazing
  H(addBox(M.steel, 142.00, 4.20, -207.75, 0.22, 4.40, 0.16)); // US-0537 wing-W-win-4 mullion
  addBox(M.marbleDark, 142.00, 2.10, -207.90, 3.40, 0.40, 0.40); // US-0538 wing-W-win-4 sill
  addBox(M.marble, 142.00, 6.60, -207.90, 3.40, 0.50, 0.50); // US-0539 wing-W-win-4 lintel
  H(addBox(M.holoPink, 132.00, 5.00, -207.65, 10.00, 2.20, 0.20)); // US-0540 wing-W holo-sign
  H(addBox(M.steel, 132.00, 6.50, -207.65, 10.60, 0.25, 0.25)); // US-0541 wing-W sign-frame-top
  H(addBox(M.steel, 132.00, 3.50, -207.65, 10.60, 0.25, 0.25)); // US-0542 wing-W sign-frame-bottom
  addBox(M.marble, 288.00, 3.80, -220.00, 26.00, 6.00, 24.00, 0, true, { kind: 'civic' }); // US-0543 wing-E mass
  addBox(M.marbleDark, 288.00, 7.10, -220.00, 28.00, 0.80, 26.00); // US-0544 wing-E cornice
  addBox(M.marble, 288.00, 8.60, -220.00, 24.00, 2.40, 22.00); // US-0545 wing-E parapet
  H(addBox(M.neonCyan, 288.00, 7.70, -206.95, 24.00, 0.25, 0.20)); // US-0546 wing-E cornice-light
  addBox(M.glassDark, 278.00, 4.20, -207.90, 3.00, 4.40, 0.25); // US-0547 wing-E-win-0 glazing
  H(addBox(M.steel, 278.00, 4.20, -207.75, 0.22, 4.40, 0.16)); // US-0548 wing-E-win-0 mullion
  addBox(M.marbleDark, 278.00, 2.10, -207.90, 3.40, 0.40, 0.40); // US-0549 wing-E-win-0 sill
  addBox(M.marble, 278.00, 6.60, -207.90, 3.40, 0.50, 0.50); // US-0550 wing-E-win-0 lintel
  addBox(M.glassDark, 283.00, 4.20, -207.90, 3.00, 4.40, 0.25); // US-0551 wing-E-win-1 glazing
  H(addBox(M.steel, 283.00, 4.20, -207.75, 0.22, 4.40, 0.16)); // US-0552 wing-E-win-1 mullion
  addBox(M.marbleDark, 283.00, 2.10, -207.90, 3.40, 0.40, 0.40); // US-0553 wing-E-win-1 sill
  addBox(M.marble, 283.00, 6.60, -207.90, 3.40, 0.50, 0.50); // US-0554 wing-E-win-1 lintel
  addBox(M.glassDark, 288.00, 4.20, -207.90, 3.00, 4.40, 0.25); // US-0555 wing-E-win-2 glazing
  H(addBox(M.steel, 288.00, 4.20, -207.75, 0.22, 4.40, 0.16)); // US-0556 wing-E-win-2 mullion
  addBox(M.marbleDark, 288.00, 2.10, -207.90, 3.40, 0.40, 0.40); // US-0557 wing-E-win-2 sill
  addBox(M.marble, 288.00, 6.60, -207.90, 3.40, 0.50, 0.50); // US-0558 wing-E-win-2 lintel
  addBox(M.glassDark, 293.00, 4.20, -207.90, 3.00, 4.40, 0.25); // US-0559 wing-E-win-3 glazing
  H(addBox(M.steel, 293.00, 4.20, -207.75, 0.22, 4.40, 0.16)); // US-0560 wing-E-win-3 mullion
  addBox(M.marbleDark, 293.00, 2.10, -207.90, 3.40, 0.40, 0.40); // US-0561 wing-E-win-3 sill
  addBox(M.marble, 293.00, 6.60, -207.90, 3.40, 0.50, 0.50); // US-0562 wing-E-win-3 lintel
  addBox(M.glassDark, 298.00, 4.20, -207.90, 3.00, 4.40, 0.25); // US-0563 wing-E-win-4 glazing
  H(addBox(M.steel, 298.00, 4.20, -207.75, 0.22, 4.40, 0.16)); // US-0564 wing-E-win-4 mullion
  addBox(M.marbleDark, 298.00, 2.10, -207.90, 3.40, 0.40, 0.40); // US-0565 wing-E-win-4 sill
  addBox(M.marble, 298.00, 6.60, -207.90, 3.40, 0.50, 0.50); // US-0566 wing-E-win-4 lintel
  H(addBox(M.holoPink, 288.00, 5.00, -207.65, 10.00, 2.20, 0.20)); // US-0567 wing-E holo-sign
  H(addBox(M.steel, 288.00, 6.50, -207.65, 10.60, 0.25, 0.25)); // US-0568 wing-E sign-frame-top
  H(addBox(M.steel, 288.00, 3.50, -207.65, 10.60, 0.25, 0.25)); // US-0569 wing-E sign-frame-bottom
  addBox(M.marbleDark, 170.00, 1.00, -198.00, 3.00, 2.00, 3.00); // US-0570 statue-pedestal-0
  addCyl(M.marble, 170.00, 3.40, -198.00, 1.40, 2.80); // US-0571 statue-torso-0
  H(addSphere(M.marble, 170.00, 5.30, -198.00, 1.50, 1.70, 1.50)); // US-0572 statue-head-0
  H(addBox(M.neonGold, 170.00, 6.50, -198.00, 2.00, 0.30, 0.30)); // US-0573 statue-wreath-0
  addBox(M.marbleDark, 186.00, 1.00, -198.00, 3.00, 2.00, 3.00); // US-0574 statue-pedestal-1
  addCyl(M.marble, 186.00, 3.40, -198.00, 1.40, 2.80); // US-0575 statue-torso-1
  H(addSphere(M.marble, 186.00, 5.30, -198.00, 1.50, 1.70, 1.50)); // US-0576 statue-head-1
  H(addBox(M.neonGold, 186.00, 6.50, -198.00, 2.00, 0.30, 0.30)); // US-0577 statue-wreath-1
  addBox(M.marbleDark, 234.00, 1.00, -198.00, 3.00, 2.00, 3.00); // US-0578 statue-pedestal-2
  addCyl(M.marble, 234.00, 3.40, -198.00, 1.40, 2.80); // US-0579 statue-torso-2
  H(addSphere(M.marble, 234.00, 5.30, -198.00, 1.50, 1.70, 1.50)); // US-0580 statue-head-2
  H(addBox(M.neonGold, 234.00, 6.50, -198.00, 2.00, 0.30, 0.30)); // US-0581 statue-wreath-2
  addBox(M.marbleDark, 250.00, 1.00, -198.00, 3.00, 2.00, 3.00); // US-0582 statue-pedestal-3
  addCyl(M.marble, 250.00, 3.40, -198.00, 1.40, 2.80); // US-0583 statue-torso-3
  H(addSphere(M.marble, 250.00, 5.30, -198.00, 1.50, 1.70, 1.50)); // US-0584 statue-head-3
  H(addBox(M.neonGold, 250.00, 6.50, -198.00, 2.00, 0.30, 0.30)); // US-0585 statue-wreath-3
  addCyl(M.steel, 165.00, 2.20, -194.00, 0.50, 4.40); // US-0586 entry-lantern-0 post
  H(addBox(M.steel, 165.00, 4.60, -194.00, 1.20, 1.00, 1.20)); // US-0587 entry-lantern-0 cage
  H(addSphere(M.lampGlow, 165.00, 4.60, -194.00, 1.00, 1.00, 1.00)); // US-0588 entry-lantern-0 globe
  addBox(M.marbleDark, 165.00, 0.30, -194.00, 1.00, 0.60, 1.00); // US-0589 entry-lantern-0 base
  addCyl(M.steel, 183.00, 2.20, -194.00, 0.50, 4.40); // US-0590 entry-lantern-1 post
  H(addBox(M.steel, 183.00, 4.60, -194.00, 1.20, 1.00, 1.20)); // US-0591 entry-lantern-1 cage
  H(addSphere(M.lampGlow, 183.00, 4.60, -194.00, 1.00, 1.00, 1.00)); // US-0592 entry-lantern-1 globe
  addBox(M.marbleDark, 183.00, 0.30, -194.00, 1.00, 0.60, 1.00); // US-0593 entry-lantern-1 base
  addCyl(M.steel, 201.00, 2.20, -194.00, 0.50, 4.40); // US-0594 entry-lantern-2 post
  H(addBox(M.steel, 201.00, 4.60, -194.00, 1.20, 1.00, 1.20)); // US-0595 entry-lantern-2 cage
  H(addSphere(M.lampGlow, 201.00, 4.60, -194.00, 1.00, 1.00, 1.00)); // US-0596 entry-lantern-2 globe
  addBox(M.marbleDark, 201.00, 0.30, -194.00, 1.00, 0.60, 1.00); // US-0597 entry-lantern-2 base
  addCyl(M.steel, 219.00, 2.20, -194.00, 0.50, 4.40); // US-0598 entry-lantern-3 post
  H(addBox(M.steel, 219.00, 4.60, -194.00, 1.20, 1.00, 1.20)); // US-0599 entry-lantern-3 cage
  H(addSphere(M.lampGlow, 219.00, 4.60, -194.00, 1.00, 1.00, 1.00)); // US-0600 entry-lantern-3 globe
  addBox(M.marbleDark, 219.00, 0.30, -194.00, 1.00, 0.60, 1.00); // US-0601 entry-lantern-3 base
  addCyl(M.steel, 237.00, 2.20, -194.00, 0.50, 4.40); // US-0602 entry-lantern-4 post
  H(addBox(M.steel, 237.00, 4.60, -194.00, 1.20, 1.00, 1.20)); // US-0603 entry-lantern-4 cage
  H(addSphere(M.lampGlow, 237.00, 4.60, -194.00, 1.00, 1.00, 1.00)); // US-0604 entry-lantern-4 globe
  addBox(M.marbleDark, 237.00, 0.30, -194.00, 1.00, 0.60, 1.00); // US-0605 entry-lantern-4 base
  addCyl(M.steel, 255.00, 2.20, -194.00, 0.50, 4.40); // US-0606 entry-lantern-5 post
  H(addBox(M.steel, 255.00, 4.60, -194.00, 1.20, 1.00, 1.20)); // US-0607 entry-lantern-5 cage
  H(addSphere(M.lampGlow, 255.00, 4.60, -194.00, 1.00, 1.00, 1.00)); // US-0608 entry-lantern-5 globe
  addBox(M.marbleDark, 255.00, 0.30, -194.00, 1.00, 0.60, 1.00); // US-0609 entry-lantern-5 base
  addCyl(M.steel, 190.00, 6.00, -190.00, 0.35, 12.00); // US-0610 flag-pole-0
  H(addBox(M.neonCyan, 191.40, 10.60, -190.00, 2.60, 1.50, 0.12)); // US-0611 flag-cloth-0
  addCyl(M.steel, 210.00, 6.00, -190.00, 0.35, 12.00); // US-0612 flag-pole-1
  H(addBox(M.neonPink, 211.40, 10.60, -190.00, 2.60, 1.50, 0.12)); // US-0613 flag-cloth-1
  addCyl(M.steel, 230.00, 6.00, -190.00, 0.35, 12.00); // US-0614 flag-pole-2
  H(addBox(M.neonGold, 231.40, 10.60, -190.00, 2.60, 1.50, 0.12)); // US-0615 flag-cloth-2
  addBox(M.steel, 157.80, 3.40, -201.00, 0.35, 3.40, 0.35); // US-0616 gate-sign-post-0 L
  addBox(M.steel, 162.20, 3.40, -201.00, 0.35, 3.40, 0.35); // US-0617 gate-sign-post-0 R
  addBox(M.holoBlue, 160.00, 4.20, -201.00, 5.00, 2.00, 0.18); // US-0618 gate-sign-panel-0 holo
  H(addBox(M.neonCyan, 160.00, 5.45, -201.00, 5.40, 0.28, 0.28)); // US-0619 gate-sign-header-0
  addBox(M.marbleDark, 160.00, 1.30, -201.00, 5.20, 0.50, 0.80); // US-0620 gate-sign-base-0
  addBox(M.steel, 177.80, 3.40, -201.00, 0.35, 3.40, 0.35); // US-0621 gate-sign-post-1 L
  addBox(M.steel, 182.20, 3.40, -201.00, 0.35, 3.40, 0.35); // US-0622 gate-sign-post-1 R
  addBox(M.holoBlue, 180.00, 4.20, -201.00, 5.00, 2.00, 0.18); // US-0623 gate-sign-panel-1 holo
  H(addBox(M.neonCyan, 180.00, 5.45, -201.00, 5.40, 0.28, 0.28)); // US-0624 gate-sign-header-1
  addBox(M.marbleDark, 180.00, 1.30, -201.00, 5.20, 0.50, 0.80); // US-0625 gate-sign-base-1
  addBox(M.steel, 197.80, 3.40, -201.00, 0.35, 3.40, 0.35); // US-0626 gate-sign-post-2 L
  addBox(M.steel, 202.20, 3.40, -201.00, 0.35, 3.40, 0.35); // US-0627 gate-sign-post-2 R
  addBox(M.holoBlue, 200.00, 4.20, -201.00, 5.00, 2.00, 0.18); // US-0628 gate-sign-panel-2 holo
  H(addBox(M.neonCyan, 200.00, 5.45, -201.00, 5.40, 0.28, 0.28)); // US-0629 gate-sign-header-2
  addBox(M.marbleDark, 200.00, 1.30, -201.00, 5.20, 0.50, 0.80); // US-0630 gate-sign-base-2
  addBox(M.steel, 217.80, 3.40, -201.00, 0.35, 3.40, 0.35); // US-0631 gate-sign-post-3 L
  addBox(M.steel, 222.20, 3.40, -201.00, 0.35, 3.40, 0.35); // US-0632 gate-sign-post-3 R
  addBox(M.holoBlue, 220.00, 4.20, -201.00, 5.00, 2.00, 0.18); // US-0633 gate-sign-panel-3 holo
  H(addBox(M.neonCyan, 220.00, 5.45, -201.00, 5.40, 0.28, 0.28)); // US-0634 gate-sign-header-3
  addBox(M.marbleDark, 220.00, 1.30, -201.00, 5.20, 0.50, 0.80); // US-0635 gate-sign-base-3
  addBox(M.steel, 237.80, 3.40, -201.00, 0.35, 3.40, 0.35); // US-0636 gate-sign-post-4 L
  addBox(M.steel, 242.20, 3.40, -201.00, 0.35, 3.40, 0.35); // US-0637 gate-sign-post-4 R
  addBox(M.holoBlue, 240.00, 4.20, -201.00, 5.00, 2.00, 0.18); // US-0638 gate-sign-panel-4 holo
  H(addBox(M.neonCyan, 240.00, 5.45, -201.00, 5.40, 0.28, 0.28)); // US-0639 gate-sign-header-4
  addBox(M.marbleDark, 240.00, 1.30, -201.00, 5.20, 0.50, 0.80); // US-0640 gate-sign-base-4
  addBox(M.steel, 257.80, 3.40, -201.00, 0.35, 3.40, 0.35); // US-0641 gate-sign-post-5 L
  addBox(M.steel, 262.20, 3.40, -201.00, 0.35, 3.40, 0.35); // US-0642 gate-sign-post-5 R
  addBox(M.holoBlue, 260.00, 4.20, -201.00, 5.00, 2.00, 0.18); // US-0643 gate-sign-panel-5 holo
  H(addBox(M.neonCyan, 260.00, 5.45, -201.00, 5.40, 0.28, 0.28)); // US-0644 gate-sign-header-5
  addBox(M.marbleDark, 260.00, 1.30, -201.00, 5.20, 0.50, 0.80); // US-0645 gate-sign-base-5
  stats.headhouse = 1;

  // ================= B. TRAIN SHED (vault + trusses + glazing) ================
  addBox(M.brickNeo, 164.00, 5.00, -310.00, 3.00, 10.00, 150.00, 0, true, { kind: 'shed_wall' }); // US-0646 shed-sidewall-W mass
  addBox(M.concrete, 164.00, 10.40, -310.00, 3.60, 0.90, 152.00); // US-0647 shed-sidewall-W cornice
  addBox(M.concrete, 164.00, 0.60, -310.00, 4.00, 1.20, 152.00); // US-0648 shed-sidewall-W footing
  addBox(M.marbleDark, 164.00, 5.00, -379.00, 3.80, 10.00, 1.60); // US-0649 shed-pilaster-W-00
  addBox(M.marble, 164.00, 10.30, -379.00, 4.00, 0.60, 1.80); // US-0650 shed-pilaster-W-00 capital
  H(addBox(M.winCyan, 164.00, 7.60, -376.40, 0.30, 3.40, 3.20)); // US-0651 shed-clerestory-W-00 glass
  H(addBox(M.steel, 164.00, 7.60, -376.40, 0.22, 3.40, 0.24)); // US-0652 shed-clerestory-W-00 mullion
  addBox(M.marbleDark, 164.00, 5.70, -376.40, 0.35, 0.40, 3.60); // US-0653 shed-clerestory-W-00 sill
  addBox(M.marbleDark, 164.00, 5.00, -366.45, 3.80, 10.00, 1.60); // US-0654 shed-pilaster-W-01
  addBox(M.marble, 164.00, 10.30, -366.45, 4.00, 0.60, 1.80); // US-0655 shed-pilaster-W-01 capital
  H(addBox(M.winCyan, 164.00, 7.60, -363.85, 0.30, 3.40, 3.20)); // US-0656 shed-clerestory-W-01 glass
  H(addBox(M.steel, 164.00, 7.60, -363.85, 0.22, 3.40, 0.24)); // US-0657 shed-clerestory-W-01 mullion
  addBox(M.marbleDark, 164.00, 5.70, -363.85, 0.35, 0.40, 3.60); // US-0658 shed-clerestory-W-01 sill
  addBox(M.marbleDark, 164.00, 5.00, -353.91, 3.80, 10.00, 1.60); // US-0659 shed-pilaster-W-02
  addBox(M.marble, 164.00, 10.30, -353.91, 4.00, 0.60, 1.80); // US-0660 shed-pilaster-W-02 capital
  H(addBox(M.winCyan, 164.00, 7.60, -351.31, 0.30, 3.40, 3.20)); // US-0661 shed-clerestory-W-02 glass
  H(addBox(M.steel, 164.00, 7.60, -351.31, 0.22, 3.40, 0.24)); // US-0662 shed-clerestory-W-02 mullion
  addBox(M.marbleDark, 164.00, 5.70, -351.31, 0.35, 0.40, 3.60); // US-0663 shed-clerestory-W-02 sill
  addBox(M.marbleDark, 164.00, 5.00, -341.37, 3.80, 10.00, 1.60); // US-0664 shed-pilaster-W-03
  addBox(M.marble, 164.00, 10.30, -341.37, 4.00, 0.60, 1.80); // US-0665 shed-pilaster-W-03 capital
  H(addBox(M.winCyan, 164.00, 7.60, -338.76, 0.30, 3.40, 3.20)); // US-0666 shed-clerestory-W-03 glass
  H(addBox(M.steel, 164.00, 7.60, -338.76, 0.22, 3.40, 0.24)); // US-0667 shed-clerestory-W-03 mullion
  addBox(M.marbleDark, 164.00, 5.70, -338.76, 0.35, 0.40, 3.60); // US-0668 shed-clerestory-W-03 sill
  addBox(M.marbleDark, 164.00, 5.00, -328.82, 3.80, 10.00, 1.60); // US-0669 shed-pilaster-W-04
  addBox(M.marble, 164.00, 10.30, -328.82, 4.00, 0.60, 1.80); // US-0670 shed-pilaster-W-04 capital
  H(addBox(M.winCyan, 164.00, 7.60, -326.22, 0.30, 3.40, 3.20)); // US-0671 shed-clerestory-W-04 glass
  H(addBox(M.steel, 164.00, 7.60, -326.22, 0.22, 3.40, 0.24)); // US-0672 shed-clerestory-W-04 mullion
  addBox(M.marbleDark, 164.00, 5.70, -326.22, 0.35, 0.40, 3.60); // US-0673 shed-clerestory-W-04 sill
  addBox(M.marbleDark, 164.00, 5.00, -316.27, 3.80, 10.00, 1.60); // US-0674 shed-pilaster-W-05
  addBox(M.marble, 164.00, 10.30, -316.27, 4.00, 0.60, 1.80); // US-0675 shed-pilaster-W-05 capital
  H(addBox(M.winCyan, 164.00, 7.60, -313.67, 0.30, 3.40, 3.20)); // US-0676 shed-clerestory-W-05 glass
  H(addBox(M.steel, 164.00, 7.60, -313.67, 0.22, 3.40, 0.24)); // US-0677 shed-clerestory-W-05 mullion
  addBox(M.marbleDark, 164.00, 5.70, -313.67, 0.35, 0.40, 3.60); // US-0678 shed-clerestory-W-05 sill
  addBox(M.marbleDark, 164.00, 5.00, -303.73, 3.80, 10.00, 1.60); // US-0679 shed-pilaster-W-06
  addBox(M.marble, 164.00, 10.30, -303.73, 4.00, 0.60, 1.80); // US-0680 shed-pilaster-W-06 capital
  H(addBox(M.winCyan, 164.00, 7.60, -301.13, 0.30, 3.40, 3.20)); // US-0681 shed-clerestory-W-06 glass
  H(addBox(M.steel, 164.00, 7.60, -301.13, 0.22, 3.40, 0.24)); // US-0682 shed-clerestory-W-06 mullion
  addBox(M.marbleDark, 164.00, 5.70, -301.13, 0.35, 0.40, 3.60); // US-0683 shed-clerestory-W-06 sill
  addBox(M.marbleDark, 164.00, 5.00, -291.19, 3.80, 10.00, 1.60); // US-0684 shed-pilaster-W-07
  addBox(M.marble, 164.00, 10.30, -291.19, 4.00, 0.60, 1.80); // US-0685 shed-pilaster-W-07 capital
  H(addBox(M.winCyan, 164.00, 7.60, -288.58, 0.30, 3.40, 3.20)); // US-0686 shed-clerestory-W-07 glass
  H(addBox(M.steel, 164.00, 7.60, -288.58, 0.22, 3.40, 0.24)); // US-0687 shed-clerestory-W-07 mullion
  addBox(M.marbleDark, 164.00, 5.70, -288.58, 0.35, 0.40, 3.60); // US-0688 shed-clerestory-W-07 sill
  addBox(M.marbleDark, 164.00, 5.00, -278.64, 3.80, 10.00, 1.60); // US-0689 shed-pilaster-W-08
  addBox(M.marble, 164.00, 10.30, -278.64, 4.00, 0.60, 1.80); // US-0690 shed-pilaster-W-08 capital
  H(addBox(M.winCyan, 164.00, 7.60, -276.04, 0.30, 3.40, 3.20)); // US-0691 shed-clerestory-W-08 glass
  H(addBox(M.steel, 164.00, 7.60, -276.04, 0.22, 3.40, 0.24)); // US-0692 shed-clerestory-W-08 mullion
  addBox(M.marbleDark, 164.00, 5.70, -276.04, 0.35, 0.40, 3.60); // US-0693 shed-clerestory-W-08 sill
  addBox(M.marbleDark, 164.00, 5.00, -266.10, 3.80, 10.00, 1.60); // US-0694 shed-pilaster-W-09
  addBox(M.marble, 164.00, 10.30, -266.10, 4.00, 0.60, 1.80); // US-0695 shed-pilaster-W-09 capital
  H(addBox(M.winCyan, 164.00, 7.60, -263.50, 0.30, 3.40, 3.20)); // US-0696 shed-clerestory-W-09 glass
  H(addBox(M.steel, 164.00, 7.60, -263.50, 0.22, 3.40, 0.24)); // US-0697 shed-clerestory-W-09 mullion
  addBox(M.marbleDark, 164.00, 5.70, -263.50, 0.35, 0.40, 3.60); // US-0698 shed-clerestory-W-09 sill
  addBox(M.marbleDark, 164.00, 5.00, -253.55, 3.80, 10.00, 1.60); // US-0699 shed-pilaster-W-10
  addBox(M.marble, 164.00, 10.30, -253.55, 4.00, 0.60, 1.80); // US-0700 shed-pilaster-W-10 capital
  H(addBox(M.winCyan, 164.00, 7.60, -250.95, 0.30, 3.40, 3.20)); // US-0701 shed-clerestory-W-10 glass
  H(addBox(M.steel, 164.00, 7.60, -250.95, 0.22, 3.40, 0.24)); // US-0702 shed-clerestory-W-10 mullion
  addBox(M.marbleDark, 164.00, 5.70, -250.95, 0.35, 0.40, 3.60); // US-0703 shed-clerestory-W-10 sill
  addBox(M.marbleDark, 164.00, 5.00, -241.00, 3.80, 10.00, 1.60); // US-0704 shed-pilaster-W-11
  addBox(M.marble, 164.00, 10.30, -241.00, 4.00, 0.60, 1.80); // US-0705 shed-pilaster-W-11 capital
  H(addBox(M.winCyan, 164.00, 7.60, -238.41, 0.30, 3.40, 3.20)); // US-0706 shed-clerestory-W-11 glass
  H(addBox(M.steel, 164.00, 7.60, -238.41, 0.22, 3.40, 0.24)); // US-0707 shed-clerestory-W-11 mullion
  addBox(M.marbleDark, 164.00, 5.70, -238.41, 0.35, 0.40, 3.60); // US-0708 shed-clerestory-W-11 sill
  addBox(M.glassDark, 164.00, 4.20, -372.70, 0.30, 5.20, 8.00); // US-0709 shed-wallglass-W-00
  H(addBox(M.steel, 164.00, 4.20, -372.70, 0.22, 5.20, 0.24)); // US-0710 shed-wallglass-W-00 mullion
  H(addBox(M.winGold, 164.00, 7.20, -372.70, 0.25, 0.80, 8.00)); // US-0711 shed-wallglass-W-00 transom-gilt
  addBox(M.glassDark, 164.00, 4.20, -360.15, 0.30, 5.20, 8.00); // US-0712 shed-wallglass-W-01
  H(addBox(M.steel, 164.00, 4.20, -360.15, 0.22, 5.20, 0.24)); // US-0713 shed-wallglass-W-01 mullion
  H(addBox(M.winGold, 164.00, 7.20, -360.15, 0.25, 0.80, 8.00)); // US-0714 shed-wallglass-W-01 transom-gilt
  addBox(M.glassDark, 164.00, 4.20, -347.61, 0.30, 5.20, 8.00); // US-0715 shed-wallglass-W-02
  H(addBox(M.steel, 164.00, 4.20, -347.61, 0.22, 5.20, 0.24)); // US-0716 shed-wallglass-W-02 mullion
  H(addBox(M.winGold, 164.00, 7.20, -347.61, 0.25, 0.80, 8.00)); // US-0717 shed-wallglass-W-02 transom-gilt
  addBox(M.glassDark, 164.00, 4.20, -335.06, 0.30, 5.20, 8.00); // US-0718 shed-wallglass-W-03
  H(addBox(M.steel, 164.00, 4.20, -335.06, 0.22, 5.20, 0.24)); // US-0719 shed-wallglass-W-03 mullion
  H(addBox(M.winGold, 164.00, 7.20, -335.06, 0.25, 0.80, 8.00)); // US-0720 shed-wallglass-W-03 transom-gilt
  addBox(M.glassDark, 164.00, 4.20, -322.52, 0.30, 5.20, 8.00); // US-0721 shed-wallglass-W-04
  H(addBox(M.steel, 164.00, 4.20, -322.52, 0.22, 5.20, 0.24)); // US-0722 shed-wallglass-W-04 mullion
  H(addBox(M.winGold, 164.00, 7.20, -322.52, 0.25, 0.80, 8.00)); // US-0723 shed-wallglass-W-04 transom-gilt
  addBox(M.glassDark, 164.00, 4.20, -309.97, 0.30, 5.20, 8.00); // US-0724 shed-wallglass-W-05
  H(addBox(M.steel, 164.00, 4.20, -309.97, 0.22, 5.20, 0.24)); // US-0725 shed-wallglass-W-05 mullion
  H(addBox(M.winGold, 164.00, 7.20, -309.97, 0.25, 0.80, 8.00)); // US-0726 shed-wallglass-W-05 transom-gilt
  addBox(M.glassDark, 164.00, 4.20, -297.43, 0.30, 5.20, 8.00); // US-0727 shed-wallglass-W-06
  H(addBox(M.steel, 164.00, 4.20, -297.43, 0.22, 5.20, 0.24)); // US-0728 shed-wallglass-W-06 mullion
  H(addBox(M.winGold, 164.00, 7.20, -297.43, 0.25, 0.80, 8.00)); // US-0729 shed-wallglass-W-06 transom-gilt
  addBox(M.glassDark, 164.00, 4.20, -284.88, 0.30, 5.20, 8.00); // US-0730 shed-wallglass-W-07
  H(addBox(M.steel, 164.00, 4.20, -284.88, 0.22, 5.20, 0.24)); // US-0731 shed-wallglass-W-07 mullion
  H(addBox(M.winGold, 164.00, 7.20, -284.88, 0.25, 0.80, 8.00)); // US-0732 shed-wallglass-W-07 transom-gilt
  addBox(M.glassDark, 164.00, 4.20, -272.34, 0.30, 5.20, 8.00); // US-0733 shed-wallglass-W-08
  H(addBox(M.steel, 164.00, 4.20, -272.34, 0.22, 5.20, 0.24)); // US-0734 shed-wallglass-W-08 mullion
  H(addBox(M.winGold, 164.00, 7.20, -272.34, 0.25, 0.80, 8.00)); // US-0735 shed-wallglass-W-08 transom-gilt
  addBox(M.glassDark, 164.00, 4.20, -259.79, 0.30, 5.20, 8.00); // US-0736 shed-wallglass-W-09
  H(addBox(M.steel, 164.00, 4.20, -259.79, 0.22, 5.20, 0.24)); // US-0737 shed-wallglass-W-09 mullion
  H(addBox(M.winGold, 164.00, 7.20, -259.79, 0.25, 0.80, 8.00)); // US-0738 shed-wallglass-W-09 transom-gilt
  addBox(M.glassDark, 164.00, 4.20, -247.25, 0.30, 5.20, 8.00); // US-0739 shed-wallglass-W-10
  H(addBox(M.steel, 164.00, 4.20, -247.25, 0.22, 5.20, 0.24)); // US-0740 shed-wallglass-W-10 mullion
  H(addBox(M.winGold, 164.00, 7.20, -247.25, 0.25, 0.80, 8.00)); // US-0741 shed-wallglass-W-10 transom-gilt
  addBox(M.brickNeo, 256.00, 5.00, -310.00, 3.00, 10.00, 150.00, 0, true, { kind: 'shed_wall' }); // US-0742 shed-sidewall-E mass
  addBox(M.concrete, 256.00, 10.40, -310.00, 3.60, 0.90, 152.00); // US-0743 shed-sidewall-E cornice
  addBox(M.concrete, 256.00, 0.60, -310.00, 4.00, 1.20, 152.00); // US-0744 shed-sidewall-E footing
  addBox(M.marbleDark, 256.00, 5.00, -379.00, 3.80, 10.00, 1.60); // US-0745 shed-pilaster-E-00
  addBox(M.marble, 256.00, 10.30, -379.00, 4.00, 0.60, 1.80); // US-0746 shed-pilaster-E-00 capital
  H(addBox(M.winCyan, 256.00, 7.60, -376.40, 0.30, 3.40, 3.20)); // US-0747 shed-clerestory-E-00 glass
  H(addBox(M.steel, 256.00, 7.60, -376.40, 0.22, 3.40, 0.24)); // US-0748 shed-clerestory-E-00 mullion
  addBox(M.marbleDark, 256.00, 5.70, -376.40, 0.35, 0.40, 3.60); // US-0749 shed-clerestory-E-00 sill
  addBox(M.marbleDark, 256.00, 5.00, -366.45, 3.80, 10.00, 1.60); // US-0750 shed-pilaster-E-01
  addBox(M.marble, 256.00, 10.30, -366.45, 4.00, 0.60, 1.80); // US-0751 shed-pilaster-E-01 capital
  H(addBox(M.winCyan, 256.00, 7.60, -363.85, 0.30, 3.40, 3.20)); // US-0752 shed-clerestory-E-01 glass
  H(addBox(M.steel, 256.00, 7.60, -363.85, 0.22, 3.40, 0.24)); // US-0753 shed-clerestory-E-01 mullion
  addBox(M.marbleDark, 256.00, 5.70, -363.85, 0.35, 0.40, 3.60); // US-0754 shed-clerestory-E-01 sill
  addBox(M.marbleDark, 256.00, 5.00, -353.91, 3.80, 10.00, 1.60); // US-0755 shed-pilaster-E-02
  addBox(M.marble, 256.00, 10.30, -353.91, 4.00, 0.60, 1.80); // US-0756 shed-pilaster-E-02 capital
  H(addBox(M.winCyan, 256.00, 7.60, -351.31, 0.30, 3.40, 3.20)); // US-0757 shed-clerestory-E-02 glass
  H(addBox(M.steel, 256.00, 7.60, -351.31, 0.22, 3.40, 0.24)); // US-0758 shed-clerestory-E-02 mullion
  addBox(M.marbleDark, 256.00, 5.70, -351.31, 0.35, 0.40, 3.60); // US-0759 shed-clerestory-E-02 sill
  addBox(M.marbleDark, 256.00, 5.00, -341.37, 3.80, 10.00, 1.60); // US-0760 shed-pilaster-E-03
  addBox(M.marble, 256.00, 10.30, -341.37, 4.00, 0.60, 1.80); // US-0761 shed-pilaster-E-03 capital
  H(addBox(M.winCyan, 256.00, 7.60, -338.76, 0.30, 3.40, 3.20)); // US-0762 shed-clerestory-E-03 glass
  H(addBox(M.steel, 256.00, 7.60, -338.76, 0.22, 3.40, 0.24)); // US-0763 shed-clerestory-E-03 mullion
  addBox(M.marbleDark, 256.00, 5.70, -338.76, 0.35, 0.40, 3.60); // US-0764 shed-clerestory-E-03 sill
  addBox(M.marbleDark, 256.00, 5.00, -328.82, 3.80, 10.00, 1.60); // US-0765 shed-pilaster-E-04
  addBox(M.marble, 256.00, 10.30, -328.82, 4.00, 0.60, 1.80); // US-0766 shed-pilaster-E-04 capital
  H(addBox(M.winCyan, 256.00, 7.60, -326.22, 0.30, 3.40, 3.20)); // US-0767 shed-clerestory-E-04 glass
  H(addBox(M.steel, 256.00, 7.60, -326.22, 0.22, 3.40, 0.24)); // US-0768 shed-clerestory-E-04 mullion
  addBox(M.marbleDark, 256.00, 5.70, -326.22, 0.35, 0.40, 3.60); // US-0769 shed-clerestory-E-04 sill
  addBox(M.marbleDark, 256.00, 5.00, -316.27, 3.80, 10.00, 1.60); // US-0770 shed-pilaster-E-05
  addBox(M.marble, 256.00, 10.30, -316.27, 4.00, 0.60, 1.80); // US-0771 shed-pilaster-E-05 capital
  H(addBox(M.winCyan, 256.00, 7.60, -313.67, 0.30, 3.40, 3.20)); // US-0772 shed-clerestory-E-05 glass
  H(addBox(M.steel, 256.00, 7.60, -313.67, 0.22, 3.40, 0.24)); // US-0773 shed-clerestory-E-05 mullion
  addBox(M.marbleDark, 256.00, 5.70, -313.67, 0.35, 0.40, 3.60); // US-0774 shed-clerestory-E-05 sill
  addBox(M.marbleDark, 256.00, 5.00, -303.73, 3.80, 10.00, 1.60); // US-0775 shed-pilaster-E-06
  addBox(M.marble, 256.00, 10.30, -303.73, 4.00, 0.60, 1.80); // US-0776 shed-pilaster-E-06 capital
  H(addBox(M.winCyan, 256.00, 7.60, -301.13, 0.30, 3.40, 3.20)); // US-0777 shed-clerestory-E-06 glass
  H(addBox(M.steel, 256.00, 7.60, -301.13, 0.22, 3.40, 0.24)); // US-0778 shed-clerestory-E-06 mullion
  addBox(M.marbleDark, 256.00, 5.70, -301.13, 0.35, 0.40, 3.60); // US-0779 shed-clerestory-E-06 sill
  addBox(M.marbleDark, 256.00, 5.00, -291.19, 3.80, 10.00, 1.60); // US-0780 shed-pilaster-E-07
  addBox(M.marble, 256.00, 10.30, -291.19, 4.00, 0.60, 1.80); // US-0781 shed-pilaster-E-07 capital
  H(addBox(M.winCyan, 256.00, 7.60, -288.58, 0.30, 3.40, 3.20)); // US-0782 shed-clerestory-E-07 glass
  H(addBox(M.steel, 256.00, 7.60, -288.58, 0.22, 3.40, 0.24)); // US-0783 shed-clerestory-E-07 mullion
  addBox(M.marbleDark, 256.00, 5.70, -288.58, 0.35, 0.40, 3.60); // US-0784 shed-clerestory-E-07 sill
  addBox(M.marbleDark, 256.00, 5.00, -278.64, 3.80, 10.00, 1.60); // US-0785 shed-pilaster-E-08
  addBox(M.marble, 256.00, 10.30, -278.64, 4.00, 0.60, 1.80); // US-0786 shed-pilaster-E-08 capital
  H(addBox(M.winCyan, 256.00, 7.60, -276.04, 0.30, 3.40, 3.20)); // US-0787 shed-clerestory-E-08 glass
  H(addBox(M.steel, 256.00, 7.60, -276.04, 0.22, 3.40, 0.24)); // US-0788 shed-clerestory-E-08 mullion
  addBox(M.marbleDark, 256.00, 5.70, -276.04, 0.35, 0.40, 3.60); // US-0789 shed-clerestory-E-08 sill
  addBox(M.marbleDark, 256.00, 5.00, -266.10, 3.80, 10.00, 1.60); // US-0790 shed-pilaster-E-09
  addBox(M.marble, 256.00, 10.30, -266.10, 4.00, 0.60, 1.80); // US-0791 shed-pilaster-E-09 capital
  H(addBox(M.winCyan, 256.00, 7.60, -263.50, 0.30, 3.40, 3.20)); // US-0792 shed-clerestory-E-09 glass
  H(addBox(M.steel, 256.00, 7.60, -263.50, 0.22, 3.40, 0.24)); // US-0793 shed-clerestory-E-09 mullion
  addBox(M.marbleDark, 256.00, 5.70, -263.50, 0.35, 0.40, 3.60); // US-0794 shed-clerestory-E-09 sill
  addBox(M.marbleDark, 256.00, 5.00, -253.55, 3.80, 10.00, 1.60); // US-0795 shed-pilaster-E-10
  addBox(M.marble, 256.00, 10.30, -253.55, 4.00, 0.60, 1.80); // US-0796 shed-pilaster-E-10 capital
  H(addBox(M.winCyan, 256.00, 7.60, -250.95, 0.30, 3.40, 3.20)); // US-0797 shed-clerestory-E-10 glass
  H(addBox(M.steel, 256.00, 7.60, -250.95, 0.22, 3.40, 0.24)); // US-0798 shed-clerestory-E-10 mullion
  addBox(M.marbleDark, 256.00, 5.70, -250.95, 0.35, 0.40, 3.60); // US-0799 shed-clerestory-E-10 sill
  addBox(M.marbleDark, 256.00, 5.00, -241.00, 3.80, 10.00, 1.60); // US-0800 shed-pilaster-E-11
  addBox(M.marble, 256.00, 10.30, -241.00, 4.00, 0.60, 1.80); // US-0801 shed-pilaster-E-11 capital
  H(addBox(M.winCyan, 256.00, 7.60, -238.41, 0.30, 3.40, 3.20)); // US-0802 shed-clerestory-E-11 glass
  H(addBox(M.steel, 256.00, 7.60, -238.41, 0.22, 3.40, 0.24)); // US-0803 shed-clerestory-E-11 mullion
  addBox(M.marbleDark, 256.00, 5.70, -238.41, 0.35, 0.40, 3.60); // US-0804 shed-clerestory-E-11 sill
  addBox(M.glassDark, 256.00, 4.20, -372.70, 0.30, 5.20, 8.00); // US-0805 shed-wallglass-E-00
  H(addBox(M.steel, 256.00, 4.20, -372.70, 0.22, 5.20, 0.24)); // US-0806 shed-wallglass-E-00 mullion
  H(addBox(M.winGold, 256.00, 7.20, -372.70, 0.25, 0.80, 8.00)); // US-0807 shed-wallglass-E-00 transom-gilt
  addBox(M.glassDark, 256.00, 4.20, -360.15, 0.30, 5.20, 8.00); // US-0808 shed-wallglass-E-01
  H(addBox(M.steel, 256.00, 4.20, -360.15, 0.22, 5.20, 0.24)); // US-0809 shed-wallglass-E-01 mullion
  H(addBox(M.winGold, 256.00, 7.20, -360.15, 0.25, 0.80, 8.00)); // US-0810 shed-wallglass-E-01 transom-gilt
  addBox(M.glassDark, 256.00, 4.20, -347.61, 0.30, 5.20, 8.00); // US-0811 shed-wallglass-E-02
  H(addBox(M.steel, 256.00, 4.20, -347.61, 0.22, 5.20, 0.24)); // US-0812 shed-wallglass-E-02 mullion
  H(addBox(M.winGold, 256.00, 7.20, -347.61, 0.25, 0.80, 8.00)); // US-0813 shed-wallglass-E-02 transom-gilt
  addBox(M.glassDark, 256.00, 4.20, -335.06, 0.30, 5.20, 8.00); // US-0814 shed-wallglass-E-03
  H(addBox(M.steel, 256.00, 4.20, -335.06, 0.22, 5.20, 0.24)); // US-0815 shed-wallglass-E-03 mullion
  H(addBox(M.winGold, 256.00, 7.20, -335.06, 0.25, 0.80, 8.00)); // US-0816 shed-wallglass-E-03 transom-gilt
  addBox(M.glassDark, 256.00, 4.20, -322.52, 0.30, 5.20, 8.00); // US-0817 shed-wallglass-E-04
  H(addBox(M.steel, 256.00, 4.20, -322.52, 0.22, 5.20, 0.24)); // US-0818 shed-wallglass-E-04 mullion
  H(addBox(M.winGold, 256.00, 7.20, -322.52, 0.25, 0.80, 8.00)); // US-0819 shed-wallglass-E-04 transom-gilt
  addBox(M.glassDark, 256.00, 4.20, -309.97, 0.30, 5.20, 8.00); // US-0820 shed-wallglass-E-05
  H(addBox(M.steel, 256.00, 4.20, -309.97, 0.22, 5.20, 0.24)); // US-0821 shed-wallglass-E-05 mullion
  H(addBox(M.winGold, 256.00, 7.20, -309.97, 0.25, 0.80, 8.00)); // US-0822 shed-wallglass-E-05 transom-gilt
  addBox(M.glassDark, 256.00, 4.20, -297.43, 0.30, 5.20, 8.00); // US-0823 shed-wallglass-E-06
  H(addBox(M.steel, 256.00, 4.20, -297.43, 0.22, 5.20, 0.24)); // US-0824 shed-wallglass-E-06 mullion
  H(addBox(M.winGold, 256.00, 7.20, -297.43, 0.25, 0.80, 8.00)); // US-0825 shed-wallglass-E-06 transom-gilt
  addBox(M.glassDark, 256.00, 4.20, -284.88, 0.30, 5.20, 8.00); // US-0826 shed-wallglass-E-07
  H(addBox(M.steel, 256.00, 4.20, -284.88, 0.22, 5.20, 0.24)); // US-0827 shed-wallglass-E-07 mullion
  H(addBox(M.winGold, 256.00, 7.20, -284.88, 0.25, 0.80, 8.00)); // US-0828 shed-wallglass-E-07 transom-gilt
  addBox(M.glassDark, 256.00, 4.20, -272.34, 0.30, 5.20, 8.00); // US-0829 shed-wallglass-E-08
  H(addBox(M.steel, 256.00, 4.20, -272.34, 0.22, 5.20, 0.24)); // US-0830 shed-wallglass-E-08 mullion
  H(addBox(M.winGold, 256.00, 7.20, -272.34, 0.25, 0.80, 8.00)); // US-0831 shed-wallglass-E-08 transom-gilt
  addBox(M.glassDark, 256.00, 4.20, -259.79, 0.30, 5.20, 8.00); // US-0832 shed-wallglass-E-09
  H(addBox(M.steel, 256.00, 4.20, -259.79, 0.22, 5.20, 0.24)); // US-0833 shed-wallglass-E-09 mullion
  H(addBox(M.winGold, 256.00, 7.20, -259.79, 0.25, 0.80, 8.00)); // US-0834 shed-wallglass-E-09 transom-gilt
  addBox(M.glassDark, 256.00, 4.20, -247.25, 0.30, 5.20, 8.00); // US-0835 shed-wallglass-E-10
  H(addBox(M.steel, 256.00, 4.20, -247.25, 0.22, 5.20, 0.24)); // US-0836 shed-wallglass-E-10 mullion
  H(addBox(M.winGold, 256.00, 7.20, -247.25, 0.25, 0.80, 8.00)); // US-0837 shed-wallglass-E-10 transom-gilt
  addBox(M.steel, 210.00, 11.00, -310.00, 6.00, 0.70, 150.00); // US-0838 shed-vault-W-0 step-slab
  addBox(M.steel, 210.00, 11.00, -310.00, 6.00, 0.70, 150.00); // US-0839 shed-vault-E-0 step-slab
  H(addBox(M.glassDark, 210.00, 11.45, -310.00, 4.60, 0.25, 150.00)); // US-0840 shed-vault-W-0 skylight-strip
  H(addBox(M.glassDark, 210.00, 11.45, -310.00, 4.60, 0.25, 150.00)); // US-0841 shed-vault-E-0 skylight-strip
  addBox(M.steel, 204.60, 12.55, -310.00, 6.00, 0.70, 150.00); // US-0842 shed-vault-W-1 step-slab
  addBox(M.steel, 215.40, 12.55, -310.00, 6.00, 0.70, 150.00); // US-0843 shed-vault-E-1 step-slab
  H(addBox(M.glassDark, 204.60, 13.00, -310.00, 4.60, 0.25, 150.00)); // US-0844 shed-vault-W-1 skylight-strip
  H(addBox(M.glassDark, 215.40, 13.00, -310.00, 4.60, 0.25, 150.00)); // US-0845 shed-vault-E-1 skylight-strip
  addBox(M.steel, 199.20, 14.10, -310.00, 6.00, 0.70, 150.00); // US-0846 shed-vault-W-2 step-slab
  addBox(M.steel, 220.80, 14.10, -310.00, 6.00, 0.70, 150.00); // US-0847 shed-vault-E-2 step-slab
  H(addBox(M.glassDark, 199.20, 14.55, -310.00, 4.60, 0.25, 150.00)); // US-0848 shed-vault-W-2 skylight-strip
  H(addBox(M.glassDark, 220.80, 14.55, -310.00, 4.60, 0.25, 150.00)); // US-0849 shed-vault-E-2 skylight-strip
  addBox(M.steel, 193.80, 15.65, -310.00, 6.00, 0.70, 150.00); // US-0850 shed-vault-W-3 step-slab
  addBox(M.steel, 226.20, 15.65, -310.00, 6.00, 0.70, 150.00); // US-0851 shed-vault-E-3 step-slab
  H(addBox(M.glassDark, 193.80, 16.10, -310.00, 4.60, 0.25, 150.00)); // US-0852 shed-vault-W-3 skylight-strip
  H(addBox(M.glassDark, 226.20, 16.10, -310.00, 4.60, 0.25, 150.00)); // US-0853 shed-vault-E-3 skylight-strip
  addBox(M.steel, 188.40, 17.20, -310.00, 6.00, 0.70, 150.00); // US-0854 shed-vault-W-4 step-slab
  addBox(M.steel, 231.60, 17.20, -310.00, 6.00, 0.70, 150.00); // US-0855 shed-vault-E-4 step-slab
  H(addBox(M.glassDark, 188.40, 17.65, -310.00, 4.60, 0.25, 150.00)); // US-0856 shed-vault-W-4 skylight-strip
  H(addBox(M.glassDark, 231.60, 17.65, -310.00, 4.60, 0.25, 150.00)); // US-0857 shed-vault-E-4 skylight-strip
  addBox(M.steel, 183.00, 18.75, -310.00, 6.00, 0.70, 150.00); // US-0858 shed-vault-W-5 step-slab
  addBox(M.steel, 237.00, 18.75, -310.00, 6.00, 0.70, 150.00); // US-0859 shed-vault-E-5 step-slab
  H(addBox(M.glassDark, 183.00, 19.20, -310.00, 4.60, 0.25, 150.00)); // US-0860 shed-vault-W-5 skylight-strip
  H(addBox(M.glassDark, 237.00, 19.20, -310.00, 4.60, 0.25, 150.00)); // US-0861 shed-vault-E-5 skylight-strip
  addBox(M.steel, 177.60, 20.30, -310.00, 6.00, 0.70, 150.00); // US-0862 shed-vault-W-6 step-slab
  addBox(M.steel, 242.40, 20.30, -310.00, 6.00, 0.70, 150.00); // US-0863 shed-vault-E-6 step-slab
  H(addBox(M.glassDark, 177.60, 20.75, -310.00, 4.60, 0.25, 150.00)); // US-0864 shed-vault-W-6 skylight-strip
  H(addBox(M.glassDark, 242.40, 20.75, -310.00, 4.60, 0.25, 150.00)); // US-0865 shed-vault-E-6 skylight-strip
  addBox(M.steel, 172.20, 21.85, -310.00, 6.00, 0.70, 150.00); // US-0866 shed-vault-W-7 step-slab
  addBox(M.steel, 247.80, 21.85, -310.00, 6.00, 0.70, 150.00); // US-0867 shed-vault-E-7 step-slab
  H(addBox(M.glassDark, 172.20, 22.30, -310.00, 4.60, 0.25, 150.00)); // US-0868 shed-vault-W-7 skylight-strip
  H(addBox(M.glassDark, 247.80, 22.30, -310.00, 4.60, 0.25, 150.00)); // US-0869 shed-vault-E-7 skylight-strip
  addBox(M.steel, 166.80, 23.40, -310.00, 6.00, 0.70, 150.00); // US-0870 shed-vault-W-8 step-slab
  addBox(M.steel, 253.20, 23.40, -310.00, 6.00, 0.70, 150.00); // US-0871 shed-vault-E-8 step-slab
  H(addBox(M.glassDark, 166.80, 23.85, -310.00, 4.60, 0.25, 150.00)); // US-0872 shed-vault-W-8 skylight-strip
  H(addBox(M.glassDark, 253.20, 23.85, -310.00, 4.60, 0.25, 150.00)); // US-0873 shed-vault-E-8 skylight-strip
  addBox(M.marbleDark, 210.00, 25.60, -310.00, 8.00, 1.20, 152.00); // US-0874 shed-ridge-spine
  H(addBox(M.neonCyan, 210.00, 26.40, -310.00, 8.20, 0.25, 152.00)); // US-0875 shed-ridge-light
  addBox(M.steel, 205.40, 25.00, -310.00, 0.50, 1.60, 152.00); // US-0876 shed-ridge-gutter-W
  addBox(M.steel, 214.60, 25.00, -310.00, 0.50, 1.60, 152.00); // US-0877 shed-ridge-gutter-E
  addBox(M.signalHousing, 210.00, 11.60, -377.50, 1.00, 1.00, 1.20); // US-0878 shed-truss-00-W-0 chord
  addBox(M.signalHousing, 210.00, 11.60, -377.50, 1.00, 1.00, 1.20); // US-0879 shed-truss-00-E-0 chord
  H(addBox(M.steel, 206.90, 12.50, -377.50, 0.50, 2.40, 0.50)); // US-0880 shed-truss-00-W-0 diagonal
  H(addBox(M.steel, 213.10, 12.50, -377.50, 0.50, 2.40, 0.50)); // US-0881 shed-truss-00-E-0 diagonal
  addBox(M.signalHousing, 203.40, 13.35, -377.50, 1.00, 1.00, 1.20); // US-0882 shed-truss-00-W-1 chord
  addBox(M.signalHousing, 216.60, 13.35, -377.50, 1.00, 1.00, 1.20); // US-0883 shed-truss-00-E-1 chord
  H(addBox(M.steel, 200.30, 14.25, -377.50, 0.50, 2.40, 0.50)); // US-0884 shed-truss-00-W-1 diagonal
  H(addBox(M.steel, 219.70, 14.25, -377.50, 0.50, 2.40, 0.50)); // US-0885 shed-truss-00-E-1 diagonal
  addBox(M.signalHousing, 196.80, 15.10, -377.50, 1.00, 1.00, 1.20); // US-0886 shed-truss-00-W-2 chord
  addBox(M.signalHousing, 223.20, 15.10, -377.50, 1.00, 1.00, 1.20); // US-0887 shed-truss-00-E-2 chord
  H(addBox(M.steel, 193.70, 16.00, -377.50, 0.50, 2.40, 0.50)); // US-0888 shed-truss-00-W-2 diagonal
  H(addBox(M.steel, 226.30, 16.00, -377.50, 0.50, 2.40, 0.50)); // US-0889 shed-truss-00-E-2 diagonal
  addBox(M.signalHousing, 190.20, 16.85, -377.50, 1.00, 1.00, 1.20); // US-0890 shed-truss-00-W-3 chord
  addBox(M.signalHousing, 229.80, 16.85, -377.50, 1.00, 1.00, 1.20); // US-0891 shed-truss-00-E-3 chord
  H(addBox(M.steel, 187.10, 17.75, -377.50, 0.50, 2.40, 0.50)); // US-0892 shed-truss-00-W-3 diagonal
  H(addBox(M.steel, 232.90, 17.75, -377.50, 0.50, 2.40, 0.50)); // US-0893 shed-truss-00-E-3 diagonal
  addBox(M.signalHousing, 183.60, 18.60, -377.50, 1.00, 1.00, 1.20); // US-0894 shed-truss-00-W-4 chord
  addBox(M.signalHousing, 236.40, 18.60, -377.50, 1.00, 1.00, 1.20); // US-0895 shed-truss-00-E-4 chord
  H(addBox(M.steel, 180.50, 19.50, -377.50, 0.50, 2.40, 0.50)); // US-0896 shed-truss-00-W-4 diagonal
  H(addBox(M.steel, 239.50, 19.50, -377.50, 0.50, 2.40, 0.50)); // US-0897 shed-truss-00-E-4 diagonal
  addBox(M.signalHousing, 177.00, 20.35, -377.50, 1.00, 1.00, 1.20); // US-0898 shed-truss-00-W-5 chord
  addBox(M.signalHousing, 243.00, 20.35, -377.50, 1.00, 1.00, 1.20); // US-0899 shed-truss-00-E-5 chord
  H(addBox(M.steel, 173.90, 21.25, -377.50, 0.50, 2.40, 0.50)); // US-0900 shed-truss-00-W-5 diagonal
  H(addBox(M.steel, 246.10, 21.25, -377.50, 0.50, 2.40, 0.50)); // US-0901 shed-truss-00-E-5 diagonal
  addBox(M.signalHousing, 170.40, 22.10, -377.50, 1.00, 1.00, 1.20); // US-0902 shed-truss-00-W-6 chord
  addBox(M.signalHousing, 249.60, 22.10, -377.50, 1.00, 1.00, 1.20); // US-0903 shed-truss-00-E-6 chord
  H(addBox(M.neonGold, 210.00, 24.60, -377.50, 2.00, 0.60, 1.40)); // US-0904 shed-truss-00 crown-plate
  addBox(M.signalHousing, 210.00, 11.60, -362.50, 1.00, 1.00, 1.20); // US-0905 shed-truss-01-W-0 chord
  addBox(M.signalHousing, 210.00, 11.60, -362.50, 1.00, 1.00, 1.20); // US-0906 shed-truss-01-E-0 chord
  H(addBox(M.steel, 206.90, 12.50, -362.50, 0.50, 2.40, 0.50)); // US-0907 shed-truss-01-W-0 diagonal
  H(addBox(M.steel, 213.10, 12.50, -362.50, 0.50, 2.40, 0.50)); // US-0908 shed-truss-01-E-0 diagonal
  addBox(M.signalHousing, 203.40, 13.35, -362.50, 1.00, 1.00, 1.20); // US-0909 shed-truss-01-W-1 chord
  addBox(M.signalHousing, 216.60, 13.35, -362.50, 1.00, 1.00, 1.20); // US-0910 shed-truss-01-E-1 chord
  H(addBox(M.steel, 200.30, 14.25, -362.50, 0.50, 2.40, 0.50)); // US-0911 shed-truss-01-W-1 diagonal
  H(addBox(M.steel, 219.70, 14.25, -362.50, 0.50, 2.40, 0.50)); // US-0912 shed-truss-01-E-1 diagonal
  addBox(M.signalHousing, 196.80, 15.10, -362.50, 1.00, 1.00, 1.20); // US-0913 shed-truss-01-W-2 chord
  addBox(M.signalHousing, 223.20, 15.10, -362.50, 1.00, 1.00, 1.20); // US-0914 shed-truss-01-E-2 chord
  H(addBox(M.steel, 193.70, 16.00, -362.50, 0.50, 2.40, 0.50)); // US-0915 shed-truss-01-W-2 diagonal
  H(addBox(M.steel, 226.30, 16.00, -362.50, 0.50, 2.40, 0.50)); // US-0916 shed-truss-01-E-2 diagonal
  addBox(M.signalHousing, 190.20, 16.85, -362.50, 1.00, 1.00, 1.20); // US-0917 shed-truss-01-W-3 chord
  addBox(M.signalHousing, 229.80, 16.85, -362.50, 1.00, 1.00, 1.20); // US-0918 shed-truss-01-E-3 chord
  H(addBox(M.steel, 187.10, 17.75, -362.50, 0.50, 2.40, 0.50)); // US-0919 shed-truss-01-W-3 diagonal
  H(addBox(M.steel, 232.90, 17.75, -362.50, 0.50, 2.40, 0.50)); // US-0920 shed-truss-01-E-3 diagonal
  addBox(M.signalHousing, 183.60, 18.60, -362.50, 1.00, 1.00, 1.20); // US-0921 shed-truss-01-W-4 chord
  addBox(M.signalHousing, 236.40, 18.60, -362.50, 1.00, 1.00, 1.20); // US-0922 shed-truss-01-E-4 chord
  H(addBox(M.steel, 180.50, 19.50, -362.50, 0.50, 2.40, 0.50)); // US-0923 shed-truss-01-W-4 diagonal
  H(addBox(M.steel, 239.50, 19.50, -362.50, 0.50, 2.40, 0.50)); // US-0924 shed-truss-01-E-4 diagonal
  addBox(M.signalHousing, 177.00, 20.35, -362.50, 1.00, 1.00, 1.20); // US-0925 shed-truss-01-W-5 chord
  addBox(M.signalHousing, 243.00, 20.35, -362.50, 1.00, 1.00, 1.20); // US-0926 shed-truss-01-E-5 chord
  H(addBox(M.steel, 173.90, 21.25, -362.50, 0.50, 2.40, 0.50)); // US-0927 shed-truss-01-W-5 diagonal
  H(addBox(M.steel, 246.10, 21.25, -362.50, 0.50, 2.40, 0.50)); // US-0928 shed-truss-01-E-5 diagonal
  addBox(M.signalHousing, 170.40, 22.10, -362.50, 1.00, 1.00, 1.20); // US-0929 shed-truss-01-W-6 chord
  addBox(M.signalHousing, 249.60, 22.10, -362.50, 1.00, 1.00, 1.20); // US-0930 shed-truss-01-E-6 chord
  H(addBox(M.neonGold, 210.00, 24.60, -362.50, 2.00, 0.60, 1.40)); // US-0931 shed-truss-01 crown-plate
  addBox(M.signalHousing, 210.00, 11.60, -347.50, 1.00, 1.00, 1.20); // US-0932 shed-truss-02-W-0 chord
  addBox(M.signalHousing, 210.00, 11.60, -347.50, 1.00, 1.00, 1.20); // US-0933 shed-truss-02-E-0 chord
  H(addBox(M.steel, 206.90, 12.50, -347.50, 0.50, 2.40, 0.50)); // US-0934 shed-truss-02-W-0 diagonal
  H(addBox(M.steel, 213.10, 12.50, -347.50, 0.50, 2.40, 0.50)); // US-0935 shed-truss-02-E-0 diagonal
  addBox(M.signalHousing, 203.40, 13.35, -347.50, 1.00, 1.00, 1.20); // US-0936 shed-truss-02-W-1 chord
  addBox(M.signalHousing, 216.60, 13.35, -347.50, 1.00, 1.00, 1.20); // US-0937 shed-truss-02-E-1 chord
  H(addBox(M.steel, 200.30, 14.25, -347.50, 0.50, 2.40, 0.50)); // US-0938 shed-truss-02-W-1 diagonal
  H(addBox(M.steel, 219.70, 14.25, -347.50, 0.50, 2.40, 0.50)); // US-0939 shed-truss-02-E-1 diagonal
  addBox(M.signalHousing, 196.80, 15.10, -347.50, 1.00, 1.00, 1.20); // US-0940 shed-truss-02-W-2 chord
  addBox(M.signalHousing, 223.20, 15.10, -347.50, 1.00, 1.00, 1.20); // US-0941 shed-truss-02-E-2 chord
  H(addBox(M.steel, 193.70, 16.00, -347.50, 0.50, 2.40, 0.50)); // US-0942 shed-truss-02-W-2 diagonal
  H(addBox(M.steel, 226.30, 16.00, -347.50, 0.50, 2.40, 0.50)); // US-0943 shed-truss-02-E-2 diagonal
  addBox(M.signalHousing, 190.20, 16.85, -347.50, 1.00, 1.00, 1.20); // US-0944 shed-truss-02-W-3 chord
  addBox(M.signalHousing, 229.80, 16.85, -347.50, 1.00, 1.00, 1.20); // US-0945 shed-truss-02-E-3 chord
  H(addBox(M.steel, 187.10, 17.75, -347.50, 0.50, 2.40, 0.50)); // US-0946 shed-truss-02-W-3 diagonal
  H(addBox(M.steel, 232.90, 17.75, -347.50, 0.50, 2.40, 0.50)); // US-0947 shed-truss-02-E-3 diagonal
  addBox(M.signalHousing, 183.60, 18.60, -347.50, 1.00, 1.00, 1.20); // US-0948 shed-truss-02-W-4 chord
  addBox(M.signalHousing, 236.40, 18.60, -347.50, 1.00, 1.00, 1.20); // US-0949 shed-truss-02-E-4 chord
  H(addBox(M.steel, 180.50, 19.50, -347.50, 0.50, 2.40, 0.50)); // US-0950 shed-truss-02-W-4 diagonal
  H(addBox(M.steel, 239.50, 19.50, -347.50, 0.50, 2.40, 0.50)); // US-0951 shed-truss-02-E-4 diagonal
  addBox(M.signalHousing, 177.00, 20.35, -347.50, 1.00, 1.00, 1.20); // US-0952 shed-truss-02-W-5 chord
  addBox(M.signalHousing, 243.00, 20.35, -347.50, 1.00, 1.00, 1.20); // US-0953 shed-truss-02-E-5 chord
  H(addBox(M.steel, 173.90, 21.25, -347.50, 0.50, 2.40, 0.50)); // US-0954 shed-truss-02-W-5 diagonal
  H(addBox(M.steel, 246.10, 21.25, -347.50, 0.50, 2.40, 0.50)); // US-0955 shed-truss-02-E-5 diagonal
  addBox(M.signalHousing, 170.40, 22.10, -347.50, 1.00, 1.00, 1.20); // US-0956 shed-truss-02-W-6 chord
  addBox(M.signalHousing, 249.60, 22.10, -347.50, 1.00, 1.00, 1.20); // US-0957 shed-truss-02-E-6 chord
  H(addBox(M.neonGold, 210.00, 24.60, -347.50, 2.00, 0.60, 1.40)); // US-0958 shed-truss-02 crown-plate
  addBox(M.signalHousing, 210.00, 11.60, -332.50, 1.00, 1.00, 1.20); // US-0959 shed-truss-03-W-0 chord
  addBox(M.signalHousing, 210.00, 11.60, -332.50, 1.00, 1.00, 1.20); // US-0960 shed-truss-03-E-0 chord
  H(addBox(M.steel, 206.90, 12.50, -332.50, 0.50, 2.40, 0.50)); // US-0961 shed-truss-03-W-0 diagonal
  H(addBox(M.steel, 213.10, 12.50, -332.50, 0.50, 2.40, 0.50)); // US-0962 shed-truss-03-E-0 diagonal
  addBox(M.signalHousing, 203.40, 13.35, -332.50, 1.00, 1.00, 1.20); // US-0963 shed-truss-03-W-1 chord
  addBox(M.signalHousing, 216.60, 13.35, -332.50, 1.00, 1.00, 1.20); // US-0964 shed-truss-03-E-1 chord
  H(addBox(M.steel, 200.30, 14.25, -332.50, 0.50, 2.40, 0.50)); // US-0965 shed-truss-03-W-1 diagonal
  H(addBox(M.steel, 219.70, 14.25, -332.50, 0.50, 2.40, 0.50)); // US-0966 shed-truss-03-E-1 diagonal
  addBox(M.signalHousing, 196.80, 15.10, -332.50, 1.00, 1.00, 1.20); // US-0967 shed-truss-03-W-2 chord
  addBox(M.signalHousing, 223.20, 15.10, -332.50, 1.00, 1.00, 1.20); // US-0968 shed-truss-03-E-2 chord
  H(addBox(M.steel, 193.70, 16.00, -332.50, 0.50, 2.40, 0.50)); // US-0969 shed-truss-03-W-2 diagonal
  H(addBox(M.steel, 226.30, 16.00, -332.50, 0.50, 2.40, 0.50)); // US-0970 shed-truss-03-E-2 diagonal
  addBox(M.signalHousing, 190.20, 16.85, -332.50, 1.00, 1.00, 1.20); // US-0971 shed-truss-03-W-3 chord
  addBox(M.signalHousing, 229.80, 16.85, -332.50, 1.00, 1.00, 1.20); // US-0972 shed-truss-03-E-3 chord
  H(addBox(M.steel, 187.10, 17.75, -332.50, 0.50, 2.40, 0.50)); // US-0973 shed-truss-03-W-3 diagonal
  H(addBox(M.steel, 232.90, 17.75, -332.50, 0.50, 2.40, 0.50)); // US-0974 shed-truss-03-E-3 diagonal
  addBox(M.signalHousing, 183.60, 18.60, -332.50, 1.00, 1.00, 1.20); // US-0975 shed-truss-03-W-4 chord
  addBox(M.signalHousing, 236.40, 18.60, -332.50, 1.00, 1.00, 1.20); // US-0976 shed-truss-03-E-4 chord
  H(addBox(M.steel, 180.50, 19.50, -332.50, 0.50, 2.40, 0.50)); // US-0977 shed-truss-03-W-4 diagonal
  H(addBox(M.steel, 239.50, 19.50, -332.50, 0.50, 2.40, 0.50)); // US-0978 shed-truss-03-E-4 diagonal
  addBox(M.signalHousing, 177.00, 20.35, -332.50, 1.00, 1.00, 1.20); // US-0979 shed-truss-03-W-5 chord
  addBox(M.signalHousing, 243.00, 20.35, -332.50, 1.00, 1.00, 1.20); // US-0980 shed-truss-03-E-5 chord
  H(addBox(M.steel, 173.90, 21.25, -332.50, 0.50, 2.40, 0.50)); // US-0981 shed-truss-03-W-5 diagonal
  H(addBox(M.steel, 246.10, 21.25, -332.50, 0.50, 2.40, 0.50)); // US-0982 shed-truss-03-E-5 diagonal
  addBox(M.signalHousing, 170.40, 22.10, -332.50, 1.00, 1.00, 1.20); // US-0983 shed-truss-03-W-6 chord
  addBox(M.signalHousing, 249.60, 22.10, -332.50, 1.00, 1.00, 1.20); // US-0984 shed-truss-03-E-6 chord
  H(addBox(M.neonGold, 210.00, 24.60, -332.50, 2.00, 0.60, 1.40)); // US-0985 shed-truss-03 crown-plate
  addBox(M.signalHousing, 210.00, 11.60, -317.50, 1.00, 1.00, 1.20); // US-0986 shed-truss-04-W-0 chord
  addBox(M.signalHousing, 210.00, 11.60, -317.50, 1.00, 1.00, 1.20); // US-0987 shed-truss-04-E-0 chord
  H(addBox(M.steel, 206.90, 12.50, -317.50, 0.50, 2.40, 0.50)); // US-0988 shed-truss-04-W-0 diagonal
  H(addBox(M.steel, 213.10, 12.50, -317.50, 0.50, 2.40, 0.50)); // US-0989 shed-truss-04-E-0 diagonal
  addBox(M.signalHousing, 203.40, 13.35, -317.50, 1.00, 1.00, 1.20); // US-0990 shed-truss-04-W-1 chord
  addBox(M.signalHousing, 216.60, 13.35, -317.50, 1.00, 1.00, 1.20); // US-0991 shed-truss-04-E-1 chord
  H(addBox(M.steel, 200.30, 14.25, -317.50, 0.50, 2.40, 0.50)); // US-0992 shed-truss-04-W-1 diagonal
  H(addBox(M.steel, 219.70, 14.25, -317.50, 0.50, 2.40, 0.50)); // US-0993 shed-truss-04-E-1 diagonal
  addBox(M.signalHousing, 196.80, 15.10, -317.50, 1.00, 1.00, 1.20); // US-0994 shed-truss-04-W-2 chord
  addBox(M.signalHousing, 223.20, 15.10, -317.50, 1.00, 1.00, 1.20); // US-0995 shed-truss-04-E-2 chord
  H(addBox(M.steel, 193.70, 16.00, -317.50, 0.50, 2.40, 0.50)); // US-0996 shed-truss-04-W-2 diagonal
  H(addBox(M.steel, 226.30, 16.00, -317.50, 0.50, 2.40, 0.50)); // US-0997 shed-truss-04-E-2 diagonal
  addBox(M.signalHousing, 190.20, 16.85, -317.50, 1.00, 1.00, 1.20); // US-0998 shed-truss-04-W-3 chord
  addBox(M.signalHousing, 229.80, 16.85, -317.50, 1.00, 1.00, 1.20); // US-0999 shed-truss-04-E-3 chord
  H(addBox(M.steel, 187.10, 17.75, -317.50, 0.50, 2.40, 0.50)); // US-1000 shed-truss-04-W-3 diagonal
  H(addBox(M.steel, 232.90, 17.75, -317.50, 0.50, 2.40, 0.50)); // US-1001 shed-truss-04-E-3 diagonal
  addBox(M.signalHousing, 183.60, 18.60, -317.50, 1.00, 1.00, 1.20); // US-1002 shed-truss-04-W-4 chord
  addBox(M.signalHousing, 236.40, 18.60, -317.50, 1.00, 1.00, 1.20); // US-1003 shed-truss-04-E-4 chord
  H(addBox(M.steel, 180.50, 19.50, -317.50, 0.50, 2.40, 0.50)); // US-1004 shed-truss-04-W-4 diagonal
  H(addBox(M.steel, 239.50, 19.50, -317.50, 0.50, 2.40, 0.50)); // US-1005 shed-truss-04-E-4 diagonal
  addBox(M.signalHousing, 177.00, 20.35, -317.50, 1.00, 1.00, 1.20); // US-1006 shed-truss-04-W-5 chord
  addBox(M.signalHousing, 243.00, 20.35, -317.50, 1.00, 1.00, 1.20); // US-1007 shed-truss-04-E-5 chord
  H(addBox(M.steel, 173.90, 21.25, -317.50, 0.50, 2.40, 0.50)); // US-1008 shed-truss-04-W-5 diagonal
  H(addBox(M.steel, 246.10, 21.25, -317.50, 0.50, 2.40, 0.50)); // US-1009 shed-truss-04-E-5 diagonal
  addBox(M.signalHousing, 170.40, 22.10, -317.50, 1.00, 1.00, 1.20); // US-1010 shed-truss-04-W-6 chord
  addBox(M.signalHousing, 249.60, 22.10, -317.50, 1.00, 1.00, 1.20); // US-1011 shed-truss-04-E-6 chord
  H(addBox(M.neonGold, 210.00, 24.60, -317.50, 2.00, 0.60, 1.40)); // US-1012 shed-truss-04 crown-plate
  addBox(M.signalHousing, 210.00, 11.60, -302.50, 1.00, 1.00, 1.20); // US-1013 shed-truss-05-W-0 chord
  addBox(M.signalHousing, 210.00, 11.60, -302.50, 1.00, 1.00, 1.20); // US-1014 shed-truss-05-E-0 chord
  H(addBox(M.steel, 206.90, 12.50, -302.50, 0.50, 2.40, 0.50)); // US-1015 shed-truss-05-W-0 diagonal
  H(addBox(M.steel, 213.10, 12.50, -302.50, 0.50, 2.40, 0.50)); // US-1016 shed-truss-05-E-0 diagonal
  addBox(M.signalHousing, 203.40, 13.35, -302.50, 1.00, 1.00, 1.20); // US-1017 shed-truss-05-W-1 chord
  addBox(M.signalHousing, 216.60, 13.35, -302.50, 1.00, 1.00, 1.20); // US-1018 shed-truss-05-E-1 chord
  H(addBox(M.steel, 200.30, 14.25, -302.50, 0.50, 2.40, 0.50)); // US-1019 shed-truss-05-W-1 diagonal
  H(addBox(M.steel, 219.70, 14.25, -302.50, 0.50, 2.40, 0.50)); // US-1020 shed-truss-05-E-1 diagonal
  addBox(M.signalHousing, 196.80, 15.10, -302.50, 1.00, 1.00, 1.20); // US-1021 shed-truss-05-W-2 chord
  addBox(M.signalHousing, 223.20, 15.10, -302.50, 1.00, 1.00, 1.20); // US-1022 shed-truss-05-E-2 chord
  H(addBox(M.steel, 193.70, 16.00, -302.50, 0.50, 2.40, 0.50)); // US-1023 shed-truss-05-W-2 diagonal
  H(addBox(M.steel, 226.30, 16.00, -302.50, 0.50, 2.40, 0.50)); // US-1024 shed-truss-05-E-2 diagonal
  addBox(M.signalHousing, 190.20, 16.85, -302.50, 1.00, 1.00, 1.20); // US-1025 shed-truss-05-W-3 chord
  addBox(M.signalHousing, 229.80, 16.85, -302.50, 1.00, 1.00, 1.20); // US-1026 shed-truss-05-E-3 chord
  H(addBox(M.steel, 187.10, 17.75, -302.50, 0.50, 2.40, 0.50)); // US-1027 shed-truss-05-W-3 diagonal
  H(addBox(M.steel, 232.90, 17.75, -302.50, 0.50, 2.40, 0.50)); // US-1028 shed-truss-05-E-3 diagonal
  addBox(M.signalHousing, 183.60, 18.60, -302.50, 1.00, 1.00, 1.20); // US-1029 shed-truss-05-W-4 chord
  addBox(M.signalHousing, 236.40, 18.60, -302.50, 1.00, 1.00, 1.20); // US-1030 shed-truss-05-E-4 chord
  H(addBox(M.steel, 180.50, 19.50, -302.50, 0.50, 2.40, 0.50)); // US-1031 shed-truss-05-W-4 diagonal
  H(addBox(M.steel, 239.50, 19.50, -302.50, 0.50, 2.40, 0.50)); // US-1032 shed-truss-05-E-4 diagonal
  addBox(M.signalHousing, 177.00, 20.35, -302.50, 1.00, 1.00, 1.20); // US-1033 shed-truss-05-W-5 chord
  addBox(M.signalHousing, 243.00, 20.35, -302.50, 1.00, 1.00, 1.20); // US-1034 shed-truss-05-E-5 chord
  H(addBox(M.steel, 173.90, 21.25, -302.50, 0.50, 2.40, 0.50)); // US-1035 shed-truss-05-W-5 diagonal
  H(addBox(M.steel, 246.10, 21.25, -302.50, 0.50, 2.40, 0.50)); // US-1036 shed-truss-05-E-5 diagonal
  addBox(M.signalHousing, 170.40, 22.10, -302.50, 1.00, 1.00, 1.20); // US-1037 shed-truss-05-W-6 chord
  addBox(M.signalHousing, 249.60, 22.10, -302.50, 1.00, 1.00, 1.20); // US-1038 shed-truss-05-E-6 chord
  H(addBox(M.neonGold, 210.00, 24.60, -302.50, 2.00, 0.60, 1.40)); // US-1039 shed-truss-05 crown-plate
  addBox(M.signalHousing, 210.00, 11.60, -287.50, 1.00, 1.00, 1.20); // US-1040 shed-truss-06-W-0 chord
  addBox(M.signalHousing, 210.00, 11.60, -287.50, 1.00, 1.00, 1.20); // US-1041 shed-truss-06-E-0 chord
  H(addBox(M.steel, 206.90, 12.50, -287.50, 0.50, 2.40, 0.50)); // US-1042 shed-truss-06-W-0 diagonal
  H(addBox(M.steel, 213.10, 12.50, -287.50, 0.50, 2.40, 0.50)); // US-1043 shed-truss-06-E-0 diagonal
  addBox(M.signalHousing, 203.40, 13.35, -287.50, 1.00, 1.00, 1.20); // US-1044 shed-truss-06-W-1 chord
  addBox(M.signalHousing, 216.60, 13.35, -287.50, 1.00, 1.00, 1.20); // US-1045 shed-truss-06-E-1 chord
  H(addBox(M.steel, 200.30, 14.25, -287.50, 0.50, 2.40, 0.50)); // US-1046 shed-truss-06-W-1 diagonal
  H(addBox(M.steel, 219.70, 14.25, -287.50, 0.50, 2.40, 0.50)); // US-1047 shed-truss-06-E-1 diagonal
  addBox(M.signalHousing, 196.80, 15.10, -287.50, 1.00, 1.00, 1.20); // US-1048 shed-truss-06-W-2 chord
  addBox(M.signalHousing, 223.20, 15.10, -287.50, 1.00, 1.00, 1.20); // US-1049 shed-truss-06-E-2 chord
  H(addBox(M.steel, 193.70, 16.00, -287.50, 0.50, 2.40, 0.50)); // US-1050 shed-truss-06-W-2 diagonal
  H(addBox(M.steel, 226.30, 16.00, -287.50, 0.50, 2.40, 0.50)); // US-1051 shed-truss-06-E-2 diagonal
  addBox(M.signalHousing, 190.20, 16.85, -287.50, 1.00, 1.00, 1.20); // US-1052 shed-truss-06-W-3 chord
  addBox(M.signalHousing, 229.80, 16.85, -287.50, 1.00, 1.00, 1.20); // US-1053 shed-truss-06-E-3 chord
  H(addBox(M.steel, 187.10, 17.75, -287.50, 0.50, 2.40, 0.50)); // US-1054 shed-truss-06-W-3 diagonal
  H(addBox(M.steel, 232.90, 17.75, -287.50, 0.50, 2.40, 0.50)); // US-1055 shed-truss-06-E-3 diagonal
  addBox(M.signalHousing, 183.60, 18.60, -287.50, 1.00, 1.00, 1.20); // US-1056 shed-truss-06-W-4 chord
  addBox(M.signalHousing, 236.40, 18.60, -287.50, 1.00, 1.00, 1.20); // US-1057 shed-truss-06-E-4 chord
  H(addBox(M.steel, 180.50, 19.50, -287.50, 0.50, 2.40, 0.50)); // US-1058 shed-truss-06-W-4 diagonal
  H(addBox(M.steel, 239.50, 19.50, -287.50, 0.50, 2.40, 0.50)); // US-1059 shed-truss-06-E-4 diagonal
  addBox(M.signalHousing, 177.00, 20.35, -287.50, 1.00, 1.00, 1.20); // US-1060 shed-truss-06-W-5 chord
  addBox(M.signalHousing, 243.00, 20.35, -287.50, 1.00, 1.00, 1.20); // US-1061 shed-truss-06-E-5 chord
  H(addBox(M.steel, 173.90, 21.25, -287.50, 0.50, 2.40, 0.50)); // US-1062 shed-truss-06-W-5 diagonal
  H(addBox(M.steel, 246.10, 21.25, -287.50, 0.50, 2.40, 0.50)); // US-1063 shed-truss-06-E-5 diagonal
  addBox(M.signalHousing, 170.40, 22.10, -287.50, 1.00, 1.00, 1.20); // US-1064 shed-truss-06-W-6 chord
  addBox(M.signalHousing, 249.60, 22.10, -287.50, 1.00, 1.00, 1.20); // US-1065 shed-truss-06-E-6 chord
  H(addBox(M.neonGold, 210.00, 24.60, -287.50, 2.00, 0.60, 1.40)); // US-1066 shed-truss-06 crown-plate
  addBox(M.signalHousing, 210.00, 11.60, -272.50, 1.00, 1.00, 1.20); // US-1067 shed-truss-07-W-0 chord
  addBox(M.signalHousing, 210.00, 11.60, -272.50, 1.00, 1.00, 1.20); // US-1068 shed-truss-07-E-0 chord
  H(addBox(M.steel, 206.90, 12.50, -272.50, 0.50, 2.40, 0.50)); // US-1069 shed-truss-07-W-0 diagonal
  H(addBox(M.steel, 213.10, 12.50, -272.50, 0.50, 2.40, 0.50)); // US-1070 shed-truss-07-E-0 diagonal
  addBox(M.signalHousing, 203.40, 13.35, -272.50, 1.00, 1.00, 1.20); // US-1071 shed-truss-07-W-1 chord
  addBox(M.signalHousing, 216.60, 13.35, -272.50, 1.00, 1.00, 1.20); // US-1072 shed-truss-07-E-1 chord
  H(addBox(M.steel, 200.30, 14.25, -272.50, 0.50, 2.40, 0.50)); // US-1073 shed-truss-07-W-1 diagonal
  H(addBox(M.steel, 219.70, 14.25, -272.50, 0.50, 2.40, 0.50)); // US-1074 shed-truss-07-E-1 diagonal
  addBox(M.signalHousing, 196.80, 15.10, -272.50, 1.00, 1.00, 1.20); // US-1075 shed-truss-07-W-2 chord
  addBox(M.signalHousing, 223.20, 15.10, -272.50, 1.00, 1.00, 1.20); // US-1076 shed-truss-07-E-2 chord
  H(addBox(M.steel, 193.70, 16.00, -272.50, 0.50, 2.40, 0.50)); // US-1077 shed-truss-07-W-2 diagonal
  H(addBox(M.steel, 226.30, 16.00, -272.50, 0.50, 2.40, 0.50)); // US-1078 shed-truss-07-E-2 diagonal
  addBox(M.signalHousing, 190.20, 16.85, -272.50, 1.00, 1.00, 1.20); // US-1079 shed-truss-07-W-3 chord
  addBox(M.signalHousing, 229.80, 16.85, -272.50, 1.00, 1.00, 1.20); // US-1080 shed-truss-07-E-3 chord
  H(addBox(M.steel, 187.10, 17.75, -272.50, 0.50, 2.40, 0.50)); // US-1081 shed-truss-07-W-3 diagonal
  H(addBox(M.steel, 232.90, 17.75, -272.50, 0.50, 2.40, 0.50)); // US-1082 shed-truss-07-E-3 diagonal
  addBox(M.signalHousing, 183.60, 18.60, -272.50, 1.00, 1.00, 1.20); // US-1083 shed-truss-07-W-4 chord
  addBox(M.signalHousing, 236.40, 18.60, -272.50, 1.00, 1.00, 1.20); // US-1084 shed-truss-07-E-4 chord
  H(addBox(M.steel, 180.50, 19.50, -272.50, 0.50, 2.40, 0.50)); // US-1085 shed-truss-07-W-4 diagonal
  H(addBox(M.steel, 239.50, 19.50, -272.50, 0.50, 2.40, 0.50)); // US-1086 shed-truss-07-E-4 diagonal
  addBox(M.signalHousing, 177.00, 20.35, -272.50, 1.00, 1.00, 1.20); // US-1087 shed-truss-07-W-5 chord
  addBox(M.signalHousing, 243.00, 20.35, -272.50, 1.00, 1.00, 1.20); // US-1088 shed-truss-07-E-5 chord
  H(addBox(M.steel, 173.90, 21.25, -272.50, 0.50, 2.40, 0.50)); // US-1089 shed-truss-07-W-5 diagonal
  H(addBox(M.steel, 246.10, 21.25, -272.50, 0.50, 2.40, 0.50)); // US-1090 shed-truss-07-E-5 diagonal
  addBox(M.signalHousing, 170.40, 22.10, -272.50, 1.00, 1.00, 1.20); // US-1091 shed-truss-07-W-6 chord
  addBox(M.signalHousing, 249.60, 22.10, -272.50, 1.00, 1.00, 1.20); // US-1092 shed-truss-07-E-6 chord
  H(addBox(M.neonGold, 210.00, 24.60, -272.50, 2.00, 0.60, 1.40)); // US-1093 shed-truss-07 crown-plate
  addBox(M.signalHousing, 210.00, 11.60, -257.50, 1.00, 1.00, 1.20); // US-1094 shed-truss-08-W-0 chord
  addBox(M.signalHousing, 210.00, 11.60, -257.50, 1.00, 1.00, 1.20); // US-1095 shed-truss-08-E-0 chord
  H(addBox(M.steel, 206.90, 12.50, -257.50, 0.50, 2.40, 0.50)); // US-1096 shed-truss-08-W-0 diagonal
  H(addBox(M.steel, 213.10, 12.50, -257.50, 0.50, 2.40, 0.50)); // US-1097 shed-truss-08-E-0 diagonal
  addBox(M.signalHousing, 203.40, 13.35, -257.50, 1.00, 1.00, 1.20); // US-1098 shed-truss-08-W-1 chord
  addBox(M.signalHousing, 216.60, 13.35, -257.50, 1.00, 1.00, 1.20); // US-1099 shed-truss-08-E-1 chord
  H(addBox(M.steel, 200.30, 14.25, -257.50, 0.50, 2.40, 0.50)); // US-1100 shed-truss-08-W-1 diagonal
  H(addBox(M.steel, 219.70, 14.25, -257.50, 0.50, 2.40, 0.50)); // US-1101 shed-truss-08-E-1 diagonal
  addBox(M.signalHousing, 196.80, 15.10, -257.50, 1.00, 1.00, 1.20); // US-1102 shed-truss-08-W-2 chord
  addBox(M.signalHousing, 223.20, 15.10, -257.50, 1.00, 1.00, 1.20); // US-1103 shed-truss-08-E-2 chord
  H(addBox(M.steel, 193.70, 16.00, -257.50, 0.50, 2.40, 0.50)); // US-1104 shed-truss-08-W-2 diagonal
  H(addBox(M.steel, 226.30, 16.00, -257.50, 0.50, 2.40, 0.50)); // US-1105 shed-truss-08-E-2 diagonal
  addBox(M.signalHousing, 190.20, 16.85, -257.50, 1.00, 1.00, 1.20); // US-1106 shed-truss-08-W-3 chord
  addBox(M.signalHousing, 229.80, 16.85, -257.50, 1.00, 1.00, 1.20); // US-1107 shed-truss-08-E-3 chord
  H(addBox(M.steel, 187.10, 17.75, -257.50, 0.50, 2.40, 0.50)); // US-1108 shed-truss-08-W-3 diagonal
  H(addBox(M.steel, 232.90, 17.75, -257.50, 0.50, 2.40, 0.50)); // US-1109 shed-truss-08-E-3 diagonal
  addBox(M.signalHousing, 183.60, 18.60, -257.50, 1.00, 1.00, 1.20); // US-1110 shed-truss-08-W-4 chord
  addBox(M.signalHousing, 236.40, 18.60, -257.50, 1.00, 1.00, 1.20); // US-1111 shed-truss-08-E-4 chord
  H(addBox(M.steel, 180.50, 19.50, -257.50, 0.50, 2.40, 0.50)); // US-1112 shed-truss-08-W-4 diagonal
  H(addBox(M.steel, 239.50, 19.50, -257.50, 0.50, 2.40, 0.50)); // US-1113 shed-truss-08-E-4 diagonal
  addBox(M.signalHousing, 177.00, 20.35, -257.50, 1.00, 1.00, 1.20); // US-1114 shed-truss-08-W-5 chord
  addBox(M.signalHousing, 243.00, 20.35, -257.50, 1.00, 1.00, 1.20); // US-1115 shed-truss-08-E-5 chord
  H(addBox(M.steel, 173.90, 21.25, -257.50, 0.50, 2.40, 0.50)); // US-1116 shed-truss-08-W-5 diagonal
  H(addBox(M.steel, 246.10, 21.25, -257.50, 0.50, 2.40, 0.50)); // US-1117 shed-truss-08-E-5 diagonal
  addBox(M.signalHousing, 170.40, 22.10, -257.50, 1.00, 1.00, 1.20); // US-1118 shed-truss-08-W-6 chord
  addBox(M.signalHousing, 249.60, 22.10, -257.50, 1.00, 1.00, 1.20); // US-1119 shed-truss-08-E-6 chord
  H(addBox(M.neonGold, 210.00, 24.60, -257.50, 2.00, 0.60, 1.40)); // US-1120 shed-truss-08 crown-plate
  addBox(M.signalHousing, 210.00, 11.60, -242.50, 1.00, 1.00, 1.20); // US-1121 shed-truss-09-W-0 chord
  addBox(M.signalHousing, 210.00, 11.60, -242.50, 1.00, 1.00, 1.20); // US-1122 shed-truss-09-E-0 chord
  H(addBox(M.steel, 206.90, 12.50, -242.50, 0.50, 2.40, 0.50)); // US-1123 shed-truss-09-W-0 diagonal
  H(addBox(M.steel, 213.10, 12.50, -242.50, 0.50, 2.40, 0.50)); // US-1124 shed-truss-09-E-0 diagonal
  addBox(M.signalHousing, 203.40, 13.35, -242.50, 1.00, 1.00, 1.20); // US-1125 shed-truss-09-W-1 chord
  addBox(M.signalHousing, 216.60, 13.35, -242.50, 1.00, 1.00, 1.20); // US-1126 shed-truss-09-E-1 chord
  H(addBox(M.steel, 200.30, 14.25, -242.50, 0.50, 2.40, 0.50)); // US-1127 shed-truss-09-W-1 diagonal
  H(addBox(M.steel, 219.70, 14.25, -242.50, 0.50, 2.40, 0.50)); // US-1128 shed-truss-09-E-1 diagonal
  addBox(M.signalHousing, 196.80, 15.10, -242.50, 1.00, 1.00, 1.20); // US-1129 shed-truss-09-W-2 chord
  addBox(M.signalHousing, 223.20, 15.10, -242.50, 1.00, 1.00, 1.20); // US-1130 shed-truss-09-E-2 chord
  H(addBox(M.steel, 193.70, 16.00, -242.50, 0.50, 2.40, 0.50)); // US-1131 shed-truss-09-W-2 diagonal
  H(addBox(M.steel, 226.30, 16.00, -242.50, 0.50, 2.40, 0.50)); // US-1132 shed-truss-09-E-2 diagonal
  addBox(M.signalHousing, 190.20, 16.85, -242.50, 1.00, 1.00, 1.20); // US-1133 shed-truss-09-W-3 chord
  addBox(M.signalHousing, 229.80, 16.85, -242.50, 1.00, 1.00, 1.20); // US-1134 shed-truss-09-E-3 chord
  H(addBox(M.steel, 187.10, 17.75, -242.50, 0.50, 2.40, 0.50)); // US-1135 shed-truss-09-W-3 diagonal
  H(addBox(M.steel, 232.90, 17.75, -242.50, 0.50, 2.40, 0.50)); // US-1136 shed-truss-09-E-3 diagonal
  addBox(M.signalHousing, 183.60, 18.60, -242.50, 1.00, 1.00, 1.20); // US-1137 shed-truss-09-W-4 chord
  addBox(M.signalHousing, 236.40, 18.60, -242.50, 1.00, 1.00, 1.20); // US-1138 shed-truss-09-E-4 chord
  H(addBox(M.steel, 180.50, 19.50, -242.50, 0.50, 2.40, 0.50)); // US-1139 shed-truss-09-W-4 diagonal
  H(addBox(M.steel, 239.50, 19.50, -242.50, 0.50, 2.40, 0.50)); // US-1140 shed-truss-09-E-4 diagonal
  addBox(M.signalHousing, 177.00, 20.35, -242.50, 1.00, 1.00, 1.20); // US-1141 shed-truss-09-W-5 chord
  addBox(M.signalHousing, 243.00, 20.35, -242.50, 1.00, 1.00, 1.20); // US-1142 shed-truss-09-E-5 chord
  H(addBox(M.steel, 173.90, 21.25, -242.50, 0.50, 2.40, 0.50)); // US-1143 shed-truss-09-W-5 diagonal
  H(addBox(M.steel, 246.10, 21.25, -242.50, 0.50, 2.40, 0.50)); // US-1144 shed-truss-09-E-5 diagonal
  addBox(M.signalHousing, 170.40, 22.10, -242.50, 1.00, 1.00, 1.20); // US-1145 shed-truss-09-W-6 chord
  addBox(M.signalHousing, 249.60, 22.10, -242.50, 1.00, 1.00, 1.20); // US-1146 shed-truss-09-E-6 chord
  H(addBox(M.neonGold, 210.00, 24.60, -242.50, 2.00, 0.60, 1.40)); // US-1147 shed-truss-09 crown-plate
  addBox(M.brickNeo, 210.00, 5.00, -235.00, 92.00, 10.00, 2.50, 0, true, { kind: 'shed_end' }); // US-1148 shed-endwall-S mass
  H(addBox(M.marbleDark, 244.00, 10.00, -235.00, 2.40, 2.40, 2.80)); // US-1149 shed-endarch-S-00 voussoir
  H(addBox(M.marbleDark, 242.84, 13.36, -235.00, 2.40, 2.40, 2.80)); // US-1150 shed-endarch-S-01 voussoir
  H(addBox(M.marbleDark, 239.44, 16.50, -235.00, 2.40, 2.40, 2.80)); // US-1151 shed-endarch-S-02 voussoir
  H(addBox(M.marbleDark, 234.04, 19.19, -235.00, 2.40, 2.40, 2.80)); // US-1152 shed-endarch-S-03 voussoir
  H(addBox(M.marbleDark, 227.00, 21.26, -235.00, 2.40, 2.40, 2.80)); // US-1153 shed-endarch-S-04 voussoir
  H(addBox(M.marbleDark, 218.80, 22.56, -235.00, 2.40, 2.40, 2.80)); // US-1154 shed-endarch-S-05 voussoir
  H(addBox(M.marbleDark, 210.00, 23.00, -235.00, 2.40, 2.40, 2.80)); // US-1155 shed-endarch-S-06 voussoir
  H(addBox(M.marbleDark, 201.20, 22.56, -235.00, 2.40, 2.40, 2.80)); // US-1156 shed-endarch-S-07 voussoir
  H(addBox(M.marbleDark, 193.00, 21.26, -235.00, 2.40, 2.40, 2.80)); // US-1157 shed-endarch-S-08 voussoir
  H(addBox(M.marbleDark, 185.96, 19.19, -235.00, 2.40, 2.40, 2.80)); // US-1158 shed-endarch-S-09 voussoir
  H(addBox(M.marbleDark, 180.56, 16.50, -235.00, 2.40, 2.40, 2.80)); // US-1159 shed-endarch-S-10 voussoir
  H(addBox(M.marbleDark, 177.16, 13.36, -235.00, 2.40, 2.40, 2.80)); // US-1160 shed-endarch-S-11 voussoir
  H(addBox(M.marbleDark, 176.00, 10.00, -235.00, 2.40, 2.40, 2.80)); // US-1161 shed-endarch-S-12 voussoir
  addBox(M.neonGold, 210.00, 23.80, -235.00, 2.60, 3.00, 3.00); // US-1162 shed-endarch-S keystone
  addBox(M.glassDark, 175.00, 12.00, -235.00, 7.00, 12.00, 0.30); // US-1163 shed-endglass-S-0 light
  H(addBox(M.steel, 175.00, 12.00, -234.80, 0.30, 12.00, 0.24)); // US-1164 shed-endglass-S-0 mullion
  addBox(M.glassDark, 185.00, 12.00, -235.00, 7.00, 12.00, 0.30); // US-1165 shed-endglass-S-1 light
  H(addBox(M.steel, 185.00, 12.00, -234.80, 0.30, 12.00, 0.24)); // US-1166 shed-endglass-S-1 mullion
  addBox(M.glassDark, 195.00, 12.00, -235.00, 7.00, 12.00, 0.30); // US-1167 shed-endglass-S-2 light
  H(addBox(M.steel, 195.00, 12.00, -234.80, 0.30, 12.00, 0.24)); // US-1168 shed-endglass-S-2 mullion
  addBox(M.glassDark, 205.00, 12.00, -235.00, 7.00, 12.00, 0.30); // US-1169 shed-endglass-S-3 light
  H(addBox(M.steel, 205.00, 12.00, -234.80, 0.30, 12.00, 0.24)); // US-1170 shed-endglass-S-3 mullion
  addBox(M.glassDark, 215.00, 12.00, -235.00, 7.00, 12.00, 0.30); // US-1171 shed-endglass-S-4 light
  H(addBox(M.steel, 215.00, 12.00, -234.80, 0.30, 12.00, 0.24)); // US-1172 shed-endglass-S-4 mullion
  addBox(M.glassDark, 225.00, 12.00, -235.00, 7.00, 12.00, 0.30); // US-1173 shed-endglass-S-5 light
  H(addBox(M.steel, 225.00, 12.00, -234.80, 0.30, 12.00, 0.24)); // US-1174 shed-endglass-S-5 mullion
  addBox(M.glassDark, 235.00, 12.00, -235.00, 7.00, 12.00, 0.30); // US-1175 shed-endglass-S-6 light
  H(addBox(M.steel, 235.00, 12.00, -234.80, 0.30, 12.00, 0.24)); // US-1176 shed-endglass-S-6 mullion
  addBox(M.glassDark, 245.00, 12.00, -235.00, 7.00, 12.00, 0.30); // US-1177 shed-endglass-S-7 light
  H(addBox(M.steel, 245.00, 12.00, -234.80, 0.30, 12.00, 0.24)); // US-1178 shed-endglass-S-7 mullion
  H(addBox(M.holoBlue, 210.00, 6.00, -234.65, 30.00, 3.00, 0.25)); // US-1179 shed-endwall-S holo-board
  addBox(M.marbleDark, 210.00, 2.40, -235.00, 40.00, 1.20, 3.00); // US-1180 shed-endwall-Sportal-sill
  addBox(M.brickNeo, 210.00, 5.00, -385.00, 92.00, 10.00, 2.50, 0, true, { kind: 'shed_end' }); // US-1181 shed-endwall-N mass
  H(addBox(M.marbleDark, 244.00, 10.00, -385.00, 2.40, 2.40, 2.80)); // US-1182 shed-endarch-N-00 voussoir
  H(addBox(M.marbleDark, 242.84, 13.36, -385.00, 2.40, 2.40, 2.80)); // US-1183 shed-endarch-N-01 voussoir
  H(addBox(M.marbleDark, 239.44, 16.50, -385.00, 2.40, 2.40, 2.80)); // US-1184 shed-endarch-N-02 voussoir
  H(addBox(M.marbleDark, 234.04, 19.19, -385.00, 2.40, 2.40, 2.80)); // US-1185 shed-endarch-N-03 voussoir
  H(addBox(M.marbleDark, 227.00, 21.26, -385.00, 2.40, 2.40, 2.80)); // US-1186 shed-endarch-N-04 voussoir
  H(addBox(M.marbleDark, 218.80, 22.56, -385.00, 2.40, 2.40, 2.80)); // US-1187 shed-endarch-N-05 voussoir
  H(addBox(M.marbleDark, 210.00, 23.00, -385.00, 2.40, 2.40, 2.80)); // US-1188 shed-endarch-N-06 voussoir
  H(addBox(M.marbleDark, 201.20, 22.56, -385.00, 2.40, 2.40, 2.80)); // US-1189 shed-endarch-N-07 voussoir
  H(addBox(M.marbleDark, 193.00, 21.26, -385.00, 2.40, 2.40, 2.80)); // US-1190 shed-endarch-N-08 voussoir
  H(addBox(M.marbleDark, 185.96, 19.19, -385.00, 2.40, 2.40, 2.80)); // US-1191 shed-endarch-N-09 voussoir
  H(addBox(M.marbleDark, 180.56, 16.50, -385.00, 2.40, 2.40, 2.80)); // US-1192 shed-endarch-N-10 voussoir
  H(addBox(M.marbleDark, 177.16, 13.36, -385.00, 2.40, 2.40, 2.80)); // US-1193 shed-endarch-N-11 voussoir
  H(addBox(M.marbleDark, 176.00, 10.00, -385.00, 2.40, 2.40, 2.80)); // US-1194 shed-endarch-N-12 voussoir
  addBox(M.neonGold, 210.00, 23.80, -385.00, 2.60, 3.00, 3.00); // US-1195 shed-endarch-N keystone
  addBox(M.glassDark, 175.00, 12.00, -385.00, 7.00, 12.00, 0.30); // US-1196 shed-endglass-N-0 light
  H(addBox(M.steel, 175.00, 12.00, -384.80, 0.30, 12.00, 0.24)); // US-1197 shed-endglass-N-0 mullion
  addBox(M.glassDark, 185.00, 12.00, -385.00, 7.00, 12.00, 0.30); // US-1198 shed-endglass-N-1 light
  H(addBox(M.steel, 185.00, 12.00, -384.80, 0.30, 12.00, 0.24)); // US-1199 shed-endglass-N-1 mullion
  addBox(M.glassDark, 195.00, 12.00, -385.00, 7.00, 12.00, 0.30); // US-1200 shed-endglass-N-2 light
  H(addBox(M.steel, 195.00, 12.00, -384.80, 0.30, 12.00, 0.24)); // US-1201 shed-endglass-N-2 mullion
  addBox(M.glassDark, 205.00, 12.00, -385.00, 7.00, 12.00, 0.30); // US-1202 shed-endglass-N-3 light
  H(addBox(M.steel, 205.00, 12.00, -384.80, 0.30, 12.00, 0.24)); // US-1203 shed-endglass-N-3 mullion
  addBox(M.glassDark, 215.00, 12.00, -385.00, 7.00, 12.00, 0.30); // US-1204 shed-endglass-N-4 light
  H(addBox(M.steel, 215.00, 12.00, -384.80, 0.30, 12.00, 0.24)); // US-1205 shed-endglass-N-4 mullion
  addBox(M.glassDark, 225.00, 12.00, -385.00, 7.00, 12.00, 0.30); // US-1206 shed-endglass-N-5 light
  H(addBox(M.steel, 225.00, 12.00, -384.80, 0.30, 12.00, 0.24)); // US-1207 shed-endglass-N-5 mullion
  addBox(M.glassDark, 235.00, 12.00, -385.00, 7.00, 12.00, 0.30); // US-1208 shed-endglass-N-6 light
  H(addBox(M.steel, 235.00, 12.00, -384.80, 0.30, 12.00, 0.24)); // US-1209 shed-endglass-N-6 mullion
  addBox(M.glassDark, 245.00, 12.00, -385.00, 7.00, 12.00, 0.30); // US-1210 shed-endglass-N-7 light
  H(addBox(M.steel, 245.00, 12.00, -384.80, 0.30, 12.00, 0.24)); // US-1211 shed-endglass-N-7 mullion
  H(addBox(M.holoBlue, 210.00, 6.00, -384.65, 30.00, 3.00, 0.25)); // US-1212 shed-endwall-N holo-board
  addBox(M.marbleDark, 210.00, 2.40, -385.00, 40.00, 1.20, 3.00); // US-1213 shed-endwall-Nportal-sill
  if (DETAIL >= 2) {
  H(addBox(M.steel, 175.00, 7.00, -234.80, 7.00, 0.16, 0.16)); // US-1214 shed-endglass-rail-S-0-0 fine
  H(addBox(M.steel, 175.00, 7.00, -384.80, 7.00, 0.16, 0.16)); // US-1215 shed-endglass-rail-N-0-0 fine
  H(addBox(M.steel, 175.00, 9.40, -234.80, 7.00, 0.16, 0.16)); // US-1216 shed-endglass-rail-S-0-1 fine
  H(addBox(M.steel, 175.00, 9.40, -384.80, 7.00, 0.16, 0.16)); // US-1217 shed-endglass-rail-N-0-1 fine
  H(addBox(M.steel, 175.00, 11.80, -234.80, 7.00, 0.16, 0.16)); // US-1218 shed-endglass-rail-S-0-2 fine
  H(addBox(M.steel, 175.00, 11.80, -384.80, 7.00, 0.16, 0.16)); // US-1219 shed-endglass-rail-N-0-2 fine
  H(addBox(M.steel, 175.00, 14.20, -234.80, 7.00, 0.16, 0.16)); // US-1220 shed-endglass-rail-S-0-3 fine
  H(addBox(M.steel, 175.00, 14.20, -384.80, 7.00, 0.16, 0.16)); // US-1221 shed-endglass-rail-N-0-3 fine
  H(addBox(M.steel, 175.00, 16.60, -234.80, 7.00, 0.16, 0.16)); // US-1222 shed-endglass-rail-S-0-4 fine
  H(addBox(M.steel, 175.00, 16.60, -384.80, 7.00, 0.16, 0.16)); // US-1223 shed-endglass-rail-N-0-4 fine
  H(addBox(M.steel, 185.00, 7.00, -234.80, 7.00, 0.16, 0.16)); // US-1224 shed-endglass-rail-S-1-0 fine
  H(addBox(M.steel, 185.00, 7.00, -384.80, 7.00, 0.16, 0.16)); // US-1225 shed-endglass-rail-N-1-0 fine
  H(addBox(M.steel, 185.00, 9.40, -234.80, 7.00, 0.16, 0.16)); // US-1226 shed-endglass-rail-S-1-1 fine
  H(addBox(M.steel, 185.00, 9.40, -384.80, 7.00, 0.16, 0.16)); // US-1227 shed-endglass-rail-N-1-1 fine
  H(addBox(M.steel, 185.00, 11.80, -234.80, 7.00, 0.16, 0.16)); // US-1228 shed-endglass-rail-S-1-2 fine
  H(addBox(M.steel, 185.00, 11.80, -384.80, 7.00, 0.16, 0.16)); // US-1229 shed-endglass-rail-N-1-2 fine
  H(addBox(M.steel, 185.00, 14.20, -234.80, 7.00, 0.16, 0.16)); // US-1230 shed-endglass-rail-S-1-3 fine
  H(addBox(M.steel, 185.00, 14.20, -384.80, 7.00, 0.16, 0.16)); // US-1231 shed-endglass-rail-N-1-3 fine
  H(addBox(M.steel, 185.00, 16.60, -234.80, 7.00, 0.16, 0.16)); // US-1232 shed-endglass-rail-S-1-4 fine
  H(addBox(M.steel, 185.00, 16.60, -384.80, 7.00, 0.16, 0.16)); // US-1233 shed-endglass-rail-N-1-4 fine
  H(addBox(M.steel, 195.00, 7.00, -234.80, 7.00, 0.16, 0.16)); // US-1234 shed-endglass-rail-S-2-0 fine
  H(addBox(M.steel, 195.00, 7.00, -384.80, 7.00, 0.16, 0.16)); // US-1235 shed-endglass-rail-N-2-0 fine
  H(addBox(M.steel, 195.00, 9.40, -234.80, 7.00, 0.16, 0.16)); // US-1236 shed-endglass-rail-S-2-1 fine
  H(addBox(M.steel, 195.00, 9.40, -384.80, 7.00, 0.16, 0.16)); // US-1237 shed-endglass-rail-N-2-1 fine
  H(addBox(M.steel, 195.00, 11.80, -234.80, 7.00, 0.16, 0.16)); // US-1238 shed-endglass-rail-S-2-2 fine
  H(addBox(M.steel, 195.00, 11.80, -384.80, 7.00, 0.16, 0.16)); // US-1239 shed-endglass-rail-N-2-2 fine
  H(addBox(M.steel, 195.00, 14.20, -234.80, 7.00, 0.16, 0.16)); // US-1240 shed-endglass-rail-S-2-3 fine
  H(addBox(M.steel, 195.00, 14.20, -384.80, 7.00, 0.16, 0.16)); // US-1241 shed-endglass-rail-N-2-3 fine
  H(addBox(M.steel, 195.00, 16.60, -234.80, 7.00, 0.16, 0.16)); // US-1242 shed-endglass-rail-S-2-4 fine
  H(addBox(M.steel, 195.00, 16.60, -384.80, 7.00, 0.16, 0.16)); // US-1243 shed-endglass-rail-N-2-4 fine
  H(addBox(M.steel, 205.00, 7.00, -234.80, 7.00, 0.16, 0.16)); // US-1244 shed-endglass-rail-S-3-0 fine
  H(addBox(M.steel, 205.00, 7.00, -384.80, 7.00, 0.16, 0.16)); // US-1245 shed-endglass-rail-N-3-0 fine
  H(addBox(M.steel, 205.00, 9.40, -234.80, 7.00, 0.16, 0.16)); // US-1246 shed-endglass-rail-S-3-1 fine
  H(addBox(M.steel, 205.00, 9.40, -384.80, 7.00, 0.16, 0.16)); // US-1247 shed-endglass-rail-N-3-1 fine
  H(addBox(M.steel, 205.00, 11.80, -234.80, 7.00, 0.16, 0.16)); // US-1248 shed-endglass-rail-S-3-2 fine
  H(addBox(M.steel, 205.00, 11.80, -384.80, 7.00, 0.16, 0.16)); // US-1249 shed-endglass-rail-N-3-2 fine
  H(addBox(M.steel, 205.00, 14.20, -234.80, 7.00, 0.16, 0.16)); // US-1250 shed-endglass-rail-S-3-3 fine
  H(addBox(M.steel, 205.00, 14.20, -384.80, 7.00, 0.16, 0.16)); // US-1251 shed-endglass-rail-N-3-3 fine
  H(addBox(M.steel, 205.00, 16.60, -234.80, 7.00, 0.16, 0.16)); // US-1252 shed-endglass-rail-S-3-4 fine
  H(addBox(M.steel, 205.00, 16.60, -384.80, 7.00, 0.16, 0.16)); // US-1253 shed-endglass-rail-N-3-4 fine
  H(addBox(M.steel, 215.00, 7.00, -234.80, 7.00, 0.16, 0.16)); // US-1254 shed-endglass-rail-S-4-0 fine
  H(addBox(M.steel, 215.00, 7.00, -384.80, 7.00, 0.16, 0.16)); // US-1255 shed-endglass-rail-N-4-0 fine
  H(addBox(M.steel, 215.00, 9.40, -234.80, 7.00, 0.16, 0.16)); // US-1256 shed-endglass-rail-S-4-1 fine
  H(addBox(M.steel, 215.00, 9.40, -384.80, 7.00, 0.16, 0.16)); // US-1257 shed-endglass-rail-N-4-1 fine
  H(addBox(M.steel, 215.00, 11.80, -234.80, 7.00, 0.16, 0.16)); // US-1258 shed-endglass-rail-S-4-2 fine
  H(addBox(M.steel, 215.00, 11.80, -384.80, 7.00, 0.16, 0.16)); // US-1259 shed-endglass-rail-N-4-2 fine
  H(addBox(M.steel, 215.00, 14.20, -234.80, 7.00, 0.16, 0.16)); // US-1260 shed-endglass-rail-S-4-3 fine
  H(addBox(M.steel, 215.00, 14.20, -384.80, 7.00, 0.16, 0.16)); // US-1261 shed-endglass-rail-N-4-3 fine
  H(addBox(M.steel, 215.00, 16.60, -234.80, 7.00, 0.16, 0.16)); // US-1262 shed-endglass-rail-S-4-4 fine
  H(addBox(M.steel, 215.00, 16.60, -384.80, 7.00, 0.16, 0.16)); // US-1263 shed-endglass-rail-N-4-4 fine
  H(addBox(M.steel, 225.00, 7.00, -234.80, 7.00, 0.16, 0.16)); // US-1264 shed-endglass-rail-S-5-0 fine
  H(addBox(M.steel, 225.00, 7.00, -384.80, 7.00, 0.16, 0.16)); // US-1265 shed-endglass-rail-N-5-0 fine
  H(addBox(M.steel, 225.00, 9.40, -234.80, 7.00, 0.16, 0.16)); // US-1266 shed-endglass-rail-S-5-1 fine
  H(addBox(M.steel, 225.00, 9.40, -384.80, 7.00, 0.16, 0.16)); // US-1267 shed-endglass-rail-N-5-1 fine
  H(addBox(M.steel, 225.00, 11.80, -234.80, 7.00, 0.16, 0.16)); // US-1268 shed-endglass-rail-S-5-2 fine
  H(addBox(M.steel, 225.00, 11.80, -384.80, 7.00, 0.16, 0.16)); // US-1269 shed-endglass-rail-N-5-2 fine
  H(addBox(M.steel, 225.00, 14.20, -234.80, 7.00, 0.16, 0.16)); // US-1270 shed-endglass-rail-S-5-3 fine
  H(addBox(M.steel, 225.00, 14.20, -384.80, 7.00, 0.16, 0.16)); // US-1271 shed-endglass-rail-N-5-3 fine
  H(addBox(M.steel, 225.00, 16.60, -234.80, 7.00, 0.16, 0.16)); // US-1272 shed-endglass-rail-S-5-4 fine
  H(addBox(M.steel, 225.00, 16.60, -384.80, 7.00, 0.16, 0.16)); // US-1273 shed-endglass-rail-N-5-4 fine
  H(addBox(M.steel, 235.00, 7.00, -234.80, 7.00, 0.16, 0.16)); // US-1274 shed-endglass-rail-S-6-0 fine
  H(addBox(M.steel, 235.00, 7.00, -384.80, 7.00, 0.16, 0.16)); // US-1275 shed-endglass-rail-N-6-0 fine
  H(addBox(M.steel, 235.00, 9.40, -234.80, 7.00, 0.16, 0.16)); // US-1276 shed-endglass-rail-S-6-1 fine
  H(addBox(M.steel, 235.00, 9.40, -384.80, 7.00, 0.16, 0.16)); // US-1277 shed-endglass-rail-N-6-1 fine
  H(addBox(M.steel, 235.00, 11.80, -234.80, 7.00, 0.16, 0.16)); // US-1278 shed-endglass-rail-S-6-2 fine
  H(addBox(M.steel, 235.00, 11.80, -384.80, 7.00, 0.16, 0.16)); // US-1279 shed-endglass-rail-N-6-2 fine
  H(addBox(M.steel, 235.00, 14.20, -234.80, 7.00, 0.16, 0.16)); // US-1280 shed-endglass-rail-S-6-3 fine
  H(addBox(M.steel, 235.00, 14.20, -384.80, 7.00, 0.16, 0.16)); // US-1281 shed-endglass-rail-N-6-3 fine
  H(addBox(M.steel, 235.00, 16.60, -234.80, 7.00, 0.16, 0.16)); // US-1282 shed-endglass-rail-S-6-4 fine
  H(addBox(M.steel, 235.00, 16.60, -384.80, 7.00, 0.16, 0.16)); // US-1283 shed-endglass-rail-N-6-4 fine
  H(addBox(M.steel, 245.00, 7.00, -234.80, 7.00, 0.16, 0.16)); // US-1284 shed-endglass-rail-S-7-0 fine
  H(addBox(M.steel, 245.00, 7.00, -384.80, 7.00, 0.16, 0.16)); // US-1285 shed-endglass-rail-N-7-0 fine
  H(addBox(M.steel, 245.00, 9.40, -234.80, 7.00, 0.16, 0.16)); // US-1286 shed-endglass-rail-S-7-1 fine
  H(addBox(M.steel, 245.00, 9.40, -384.80, 7.00, 0.16, 0.16)); // US-1287 shed-endglass-rail-N-7-1 fine
  H(addBox(M.steel, 245.00, 11.80, -234.80, 7.00, 0.16, 0.16)); // US-1288 shed-endglass-rail-S-7-2 fine
  H(addBox(M.steel, 245.00, 11.80, -384.80, 7.00, 0.16, 0.16)); // US-1289 shed-endglass-rail-N-7-2 fine
  H(addBox(M.steel, 245.00, 14.20, -234.80, 7.00, 0.16, 0.16)); // US-1290 shed-endglass-rail-S-7-3 fine
  H(addBox(M.steel, 245.00, 14.20, -384.80, 7.00, 0.16, 0.16)); // US-1291 shed-endglass-rail-N-7-3 fine
  H(addBox(M.steel, 245.00, 16.60, -234.80, 7.00, 0.16, 0.16)); // US-1292 shed-endglass-rail-S-7-4 fine
  H(addBox(M.steel, 245.00, 16.60, -384.80, 7.00, 0.16, 0.16)); // US-1293 shed-endglass-rail-N-7-4 fine
  }
  H(addCyl(M.steel, 210.00, 26.60, -370.00, 1.60, 2.00)); // US-1294 shed-vent-0 stack
  H(addSphere(M.steel, 210.00, 27.80, -370.00, 2.00, 1.00, 2.00)); // US-1295 shed-vent-0 cap
  addBox(M.concrete, 210.00, 25.90, -370.00, 2.40, 0.40, 2.40); // US-1296 shed-vent-0 curb
  H(addCyl(M.steel, 210.00, 26.60, -346.00, 1.60, 2.00)); // US-1297 shed-vent-1 stack
  H(addSphere(M.steel, 210.00, 27.80, -346.00, 2.00, 1.00, 2.00)); // US-1298 shed-vent-1 cap
  addBox(M.concrete, 210.00, 25.90, -346.00, 2.40, 0.40, 2.40); // US-1299 shed-vent-1 curb
  H(addCyl(M.steel, 210.00, 26.60, -322.00, 1.60, 2.00)); // US-1300 shed-vent-2 stack
  H(addSphere(M.steel, 210.00, 27.80, -322.00, 2.00, 1.00, 2.00)); // US-1301 shed-vent-2 cap
  addBox(M.concrete, 210.00, 25.90, -322.00, 2.40, 0.40, 2.40); // US-1302 shed-vent-2 curb
  H(addCyl(M.steel, 210.00, 26.60, -298.00, 1.60, 2.00)); // US-1303 shed-vent-3 stack
  H(addSphere(M.steel, 210.00, 27.80, -298.00, 2.00, 1.00, 2.00)); // US-1304 shed-vent-3 cap
  addBox(M.concrete, 210.00, 25.90, -298.00, 2.40, 0.40, 2.40); // US-1305 shed-vent-3 curb
  H(addCyl(M.steel, 210.00, 26.60, -274.00, 1.60, 2.00)); // US-1306 shed-vent-4 stack
  H(addSphere(M.steel, 210.00, 27.80, -274.00, 2.00, 1.00, 2.00)); // US-1307 shed-vent-4 cap
  addBox(M.concrete, 210.00, 25.90, -274.00, 2.40, 0.40, 2.40); // US-1308 shed-vent-4 curb
  H(addCyl(M.steel, 210.00, 26.60, -250.00, 1.60, 2.00)); // US-1309 shed-vent-5 stack
  H(addSphere(M.steel, 210.00, 27.80, -250.00, 2.00, 1.00, 2.00)); // US-1310 shed-vent-5 cap
  addBox(M.concrete, 210.00, 25.90, -250.00, 2.40, 0.40, 2.40); // US-1311 shed-vent-5 curb
  addBox(M.steel, 162.50, 5.00, -373.00, 0.60, 10.00, 0.60); // US-1312 shed-downspout-W-0
  addBox(M.steel, 257.50, 5.00, -373.00, 0.60, 10.00, 0.60); // US-1313 shed-downspout-E-0
  addBox(M.steel, 162.50, 5.00, -355.00, 0.60, 10.00, 0.60); // US-1314 shed-downspout-W-1
  addBox(M.steel, 257.50, 5.00, -355.00, 0.60, 10.00, 0.60); // US-1315 shed-downspout-E-1
  addBox(M.steel, 162.50, 5.00, -337.00, 0.60, 10.00, 0.60); // US-1316 shed-downspout-W-2
  addBox(M.steel, 257.50, 5.00, -337.00, 0.60, 10.00, 0.60); // US-1317 shed-downspout-E-2
  addBox(M.steel, 162.50, 5.00, -319.00, 0.60, 10.00, 0.60); // US-1318 shed-downspout-W-3
  addBox(M.steel, 257.50, 5.00, -319.00, 0.60, 10.00, 0.60); // US-1319 shed-downspout-E-3
  addBox(M.steel, 162.50, 5.00, -301.00, 0.60, 10.00, 0.60); // US-1320 shed-downspout-W-4
  addBox(M.steel, 257.50, 5.00, -301.00, 0.60, 10.00, 0.60); // US-1321 shed-downspout-E-4
  addBox(M.steel, 162.50, 5.00, -283.00, 0.60, 10.00, 0.60); // US-1322 shed-downspout-W-5
  addBox(M.steel, 257.50, 5.00, -283.00, 0.60, 10.00, 0.60); // US-1323 shed-downspout-E-5
  addBox(M.steel, 162.50, 5.00, -265.00, 0.60, 10.00, 0.60); // US-1324 shed-downspout-W-6
  addBox(M.steel, 257.50, 5.00, -265.00, 0.60, 10.00, 0.60); // US-1325 shed-downspout-E-6
  addBox(M.steel, 162.50, 5.00, -247.00, 0.60, 10.00, 0.60); // US-1326 shed-downspout-W-7
  addBox(M.steel, 257.50, 5.00, -247.00, 0.60, 10.00, 0.60); // US-1327 shed-downspout-E-7
  stats.shed = 1;

  // ================= C. PLATFORM CANOPIES (4 islands) ================
  addBox(M.concrete, 177.00, 0.50, -320.00, 14.00, 1.00, 120.00, 0, true, { kind: 'platform' }); // US-1328 platform-P0 deck
  addBox(M.capitolPlaza, 177.00, 1.05, -320.00, 14.40, 0.15, 120.00); // US-1329 platform-P0 surface
  H(addBox(M.neonGold, 170.40, 1.15, -370.00, 0.80, 0.10, 18.00)); // US-1330 platform-P0-tactile-W-0
  H(addBox(M.neonGold, 183.60, 1.15, -370.00, 0.80, 0.10, 18.00)); // US-1331 platform-P0-tactile-E-0
  H(addBox(M.neonGold, 170.40, 1.15, -350.00, 0.80, 0.10, 18.00)); // US-1332 platform-P0-tactile-W-1
  H(addBox(M.neonGold, 183.60, 1.15, -350.00, 0.80, 0.10, 18.00)); // US-1333 platform-P0-tactile-E-1
  H(addBox(M.neonGold, 170.40, 1.15, -330.00, 0.80, 0.10, 18.00)); // US-1334 platform-P0-tactile-W-2
  H(addBox(M.neonGold, 183.60, 1.15, -330.00, 0.80, 0.10, 18.00)); // US-1335 platform-P0-tactile-E-2
  H(addBox(M.neonGold, 170.40, 1.15, -310.00, 0.80, 0.10, 18.00)); // US-1336 platform-P0-tactile-W-3
  H(addBox(M.neonGold, 183.60, 1.15, -310.00, 0.80, 0.10, 18.00)); // US-1337 platform-P0-tactile-E-3
  H(addBox(M.neonGold, 170.40, 1.15, -290.00, 0.80, 0.10, 18.00)); // US-1338 platform-P0-tactile-W-4
  H(addBox(M.neonGold, 183.60, 1.15, -290.00, 0.80, 0.10, 18.00)); // US-1339 platform-P0-tactile-E-4
  H(addBox(M.neonGold, 170.40, 1.15, -270.00, 0.80, 0.10, 18.00)); // US-1340 platform-P0-tactile-W-5
  H(addBox(M.neonGold, 183.60, 1.15, -270.00, 0.80, 0.10, 18.00)); // US-1341 platform-P0-tactile-E-5
  addCyl(M.steel, 177.00, 3.60, -372.50, 0.90, 5.20); // US-1342 platform-P0-col-00 post
  addBox(M.steel, 177.00, 1.30, -372.50, 1.40, 0.50, 1.40); // US-1343 platform-P0-col-00 base
  addBox(M.steel, 177.00, 6.30, -372.50, 1.60, 0.40, 1.60); // US-1344 platform-P0-col-00 capital
  addCyl(M.steel, 177.00, 3.60, -357.50, 0.90, 5.20); // US-1345 platform-P0-col-01 post
  addBox(M.steel, 177.00, 1.30, -357.50, 1.40, 0.50, 1.40); // US-1346 platform-P0-col-01 base
  addBox(M.steel, 177.00, 6.30, -357.50, 1.60, 0.40, 1.60); // US-1347 platform-P0-col-01 capital
  addCyl(M.steel, 177.00, 3.60, -342.50, 0.90, 5.20); // US-1348 platform-P0-col-02 post
  addBox(M.steel, 177.00, 1.30, -342.50, 1.40, 0.50, 1.40); // US-1349 platform-P0-col-02 base
  addBox(M.steel, 177.00, 6.30, -342.50, 1.60, 0.40, 1.60); // US-1350 platform-P0-col-02 capital
  addCyl(M.steel, 177.00, 3.60, -327.50, 0.90, 5.20); // US-1351 platform-P0-col-03 post
  addBox(M.steel, 177.00, 1.30, -327.50, 1.40, 0.50, 1.40); // US-1352 platform-P0-col-03 base
  addBox(M.steel, 177.00, 6.30, -327.50, 1.60, 0.40, 1.60); // US-1353 platform-P0-col-03 capital
  addCyl(M.steel, 177.00, 3.60, -312.50, 0.90, 5.20); // US-1354 platform-P0-col-04 post
  addBox(M.steel, 177.00, 1.30, -312.50, 1.40, 0.50, 1.40); // US-1355 platform-P0-col-04 base
  addBox(M.steel, 177.00, 6.30, -312.50, 1.60, 0.40, 1.60); // US-1356 platform-P0-col-04 capital
  addCyl(M.steel, 177.00, 3.60, -297.50, 0.90, 5.20); // US-1357 platform-P0-col-05 post
  addBox(M.steel, 177.00, 1.30, -297.50, 1.40, 0.50, 1.40); // US-1358 platform-P0-col-05 base
  addBox(M.steel, 177.00, 6.30, -297.50, 1.60, 0.40, 1.60); // US-1359 platform-P0-col-05 capital
  addCyl(M.steel, 177.00, 3.60, -282.50, 0.90, 5.20); // US-1360 platform-P0-col-06 post
  addBox(M.steel, 177.00, 1.30, -282.50, 1.40, 0.50, 1.40); // US-1361 platform-P0-col-06 base
  addBox(M.steel, 177.00, 6.30, -282.50, 1.60, 0.40, 1.60); // US-1362 platform-P0-col-06 capital
  addCyl(M.steel, 177.00, 3.60, -267.50, 0.90, 5.20); // US-1363 platform-P0-col-07 post
  addBox(M.steel, 177.00, 1.30, -267.50, 1.40, 0.50, 1.40); // US-1364 platform-P0-col-07 base
  addBox(M.steel, 177.00, 6.30, -267.50, 1.60, 0.40, 1.60); // US-1365 platform-P0-col-07 capital
  addBox(M.glassDark, 177.00, 7.10, -320.00, 16.00, 0.35, 122.00); // US-1366 platform-P0 canopy-slab
  addBox(M.steel, 177.00, 7.45, -320.00, 16.40, 0.25, 122.00); // US-1367 platform-P0 canopy-cap
  H(addBox(M.neonCyan, 177.00, 6.85, -320.00, 15.60, 0.15, 121.00)); // US-1368 platform-P0 canopy-soffit-light
  H(addBox(M.steel, 177.00, 6.70, -374.00, 15.00, 0.30, 0.50)); // US-1369 platform-P0-rafter-00
  H(addBox(M.steel, 177.00, 6.70, -362.00, 15.00, 0.30, 0.50)); // US-1370 platform-P0-rafter-01
  H(addBox(M.steel, 177.00, 6.70, -350.00, 15.00, 0.30, 0.50)); // US-1371 platform-P0-rafter-02
  H(addBox(M.steel, 177.00, 6.70, -338.00, 15.00, 0.30, 0.50)); // US-1372 platform-P0-rafter-03
  H(addBox(M.steel, 177.00, 6.70, -326.00, 15.00, 0.30, 0.50)); // US-1373 platform-P0-rafter-04
  H(addBox(M.steel, 177.00, 6.70, -314.00, 15.00, 0.30, 0.50)); // US-1374 platform-P0-rafter-05
  H(addBox(M.steel, 177.00, 6.70, -302.00, 15.00, 0.30, 0.50)); // US-1375 platform-P0-rafter-06
  H(addBox(M.steel, 177.00, 6.70, -290.00, 15.00, 0.30, 0.50)); // US-1376 platform-P0-rafter-07
  H(addBox(M.steel, 177.00, 6.70, -278.00, 15.00, 0.30, 0.50)); // US-1377 platform-P0-rafter-08
  H(addBox(M.steel, 177.00, 6.70, -266.00, 15.00, 0.30, 0.50)); // US-1378 platform-P0-rafter-09
  addBox(M.marbleDark, 177.00, 7.10, -258.80, 16.40, 1.20, 0.60); // US-1379 platform-P0 endcap-S
  addBox(M.marbleDark, 177.00, 7.10, -381.20, 16.40, 1.20, 0.60); // US-1380 platform-P0 endcap-N
  addBox(M.steel, 169.80, 3.60, -365.00, 0.35, 5.20, 0.35); // US-1381 platform-P0-downspout-W-0
  addBox(M.steel, 184.20, 3.60, -365.00, 0.35, 5.20, 0.35); // US-1382 platform-P0-downspout-E-0
  addBox(M.steel, 169.80, 3.60, -335.00, 0.35, 5.20, 0.35); // US-1383 platform-P0-downspout-W-1
  addBox(M.steel, 184.20, 3.60, -335.00, 0.35, 5.20, 0.35); // US-1384 platform-P0-downspout-E-1
  addBox(M.steel, 169.80, 3.60, -305.00, 0.35, 5.20, 0.35); // US-1385 platform-P0-downspout-W-2
  addBox(M.steel, 184.20, 3.60, -305.00, 0.35, 5.20, 0.35); // US-1386 platform-P0-downspout-E-2
  addBox(M.steel, 169.80, 3.60, -275.00, 0.35, 5.20, 0.35); // US-1387 platform-P0-downspout-W-3
  addBox(M.steel, 184.20, 3.60, -275.00, 0.35, 5.20, 0.35); // US-1388 platform-P0-downspout-E-3
  addBox(M.steel, 175.80, 5.40, -350.00, 0.25, 1.60, 0.25); // US-1389 platform-P0-hangrod-L-0
  addBox(M.steel, 178.20, 5.40, -350.00, 0.25, 1.60, 0.25); // US-1390 platform-P0-hangrod-R-0
  addBox(M.holoBlue, 177.00, 4.40, -350.00, 4.60, 1.80, 0.18); // US-1391 platform-P0-hangsign-0 board
  H(addBox(M.neonCyan, 177.00, 5.45, -350.00, 5.00, 0.25, 0.25)); // US-1392 platform-P0-hangsign-0 header
  H(addBox(M.steel, 177.00, 3.40, -350.00, 5.00, 0.20, 0.22)); // US-1393 platform-P0-hangsign-0 footer
  addBox(M.steel, 175.80, 5.40, -320.00, 0.25, 1.60, 0.25); // US-1394 platform-P0-hangrod-L-1
  addBox(M.steel, 178.20, 5.40, -320.00, 0.25, 1.60, 0.25); // US-1395 platform-P0-hangrod-R-1
  addBox(M.holoBlue, 177.00, 4.40, -320.00, 4.60, 1.80, 0.18); // US-1396 platform-P0-hangsign-1 board
  H(addBox(M.neonCyan, 177.00, 5.45, -320.00, 5.00, 0.25, 0.25)); // US-1397 platform-P0-hangsign-1 header
  H(addBox(M.steel, 177.00, 3.40, -320.00, 5.00, 0.20, 0.22)); // US-1398 platform-P0-hangsign-1 footer
  addBox(M.steel, 175.80, 5.40, -290.00, 0.25, 1.60, 0.25); // US-1399 platform-P0-hangrod-L-2
  addBox(M.steel, 178.20, 5.40, -290.00, 0.25, 1.60, 0.25); // US-1400 platform-P0-hangrod-R-2
  addBox(M.holoBlue, 177.00, 4.40, -290.00, 4.60, 1.80, 0.18); // US-1401 platform-P0-hangsign-2 board
  H(addBox(M.neonCyan, 177.00, 5.45, -290.00, 5.00, 0.25, 0.25)); // US-1402 platform-P0-hangsign-2 header
  H(addBox(M.steel, 177.00, 3.40, -290.00, 5.00, 0.20, 0.22)); // US-1403 platform-P0-hangsign-2 footer
  addBox(M.trunk, 174.00, 1.60, -360.00, 3.40, 0.25, 1.20); // US-1404 platform-P0-bench-0 seat
  addBox(M.trunk, 174.00, 2.30, -360.55, 3.40, 1.10, 0.20); // US-1405 platform-P0-bench-0 back
  addBox(M.steel, 172.80, 1.30, -360.00, 0.30, 0.60, 1.00); // US-1406 platform-P0-bench-0 leg-L
  addBox(M.steel, 175.20, 1.30, -360.00, 0.30, 0.60, 1.00); // US-1407 platform-P0-bench-0 leg-R
  addBox(M.trunk, 174.00, 1.60, -334.00, 3.40, 0.25, 1.20); // US-1408 platform-P0-bench-1 seat
  addBox(M.trunk, 174.00, 2.30, -334.55, 3.40, 1.10, 0.20); // US-1409 platform-P0-bench-1 back
  addBox(M.steel, 172.80, 1.30, -334.00, 0.30, 0.60, 1.00); // US-1410 platform-P0-bench-1 leg-L
  addBox(M.steel, 175.20, 1.30, -334.00, 0.30, 0.60, 1.00); // US-1411 platform-P0-bench-1 leg-R
  addBox(M.trunk, 174.00, 1.60, -308.00, 3.40, 0.25, 1.20); // US-1412 platform-P0-bench-2 seat
  addBox(M.trunk, 174.00, 2.30, -308.55, 3.40, 1.10, 0.20); // US-1413 platform-P0-bench-2 back
  addBox(M.steel, 172.80, 1.30, -308.00, 0.30, 0.60, 1.00); // US-1414 platform-P0-bench-2 leg-L
  addBox(M.steel, 175.20, 1.30, -308.00, 0.30, 0.60, 1.00); // US-1415 platform-P0-bench-2 leg-R
  addBox(M.trunk, 174.00, 1.60, -282.00, 3.40, 0.25, 1.20); // US-1416 platform-P0-bench-3 seat
  addBox(M.trunk, 174.00, 2.30, -282.55, 3.40, 1.10, 0.20); // US-1417 platform-P0-bench-3 back
  addBox(M.steel, 172.80, 1.30, -282.00, 0.30, 0.60, 1.00); // US-1418 platform-P0-bench-3 leg-L
  addBox(M.steel, 175.20, 1.30, -282.00, 0.30, 0.60, 1.00); // US-1419 platform-P0-bench-3 leg-R
  addCyl(M.steel, 182.40, 2.80, -365.00, 0.30, 3.60); // US-1420 platform-P0-lamp-0 post
  H(addSphere(M.lampGlow, 182.40, 4.80, -365.00, 0.80, 0.80, 0.80)); // US-1421 platform-P0-lamp-0 globe
  addBox(M.steel, 182.40, 1.20, -365.00, 0.60, 0.50, 0.60); // US-1422 platform-P0-lamp-0 base
  addCyl(M.steel, 182.40, 2.80, -335.00, 0.30, 3.60); // US-1423 platform-P0-lamp-1 post
  H(addSphere(M.lampGlow, 182.40, 4.80, -335.00, 0.80, 0.80, 0.80)); // US-1424 platform-P0-lamp-1 globe
  addBox(M.steel, 182.40, 1.20, -335.00, 0.60, 0.50, 0.60); // US-1425 platform-P0-lamp-1 base
  addCyl(M.steel, 182.40, 2.80, -305.00, 0.30, 3.60); // US-1426 platform-P0-lamp-2 post
  H(addSphere(M.lampGlow, 182.40, 4.80, -305.00, 0.80, 0.80, 0.80)); // US-1427 platform-P0-lamp-2 globe
  addBox(M.steel, 182.40, 1.20, -305.00, 0.60, 0.50, 0.60); // US-1428 platform-P0-lamp-2 base
  addCyl(M.steel, 182.40, 2.80, -275.00, 0.30, 3.60); // US-1429 platform-P0-lamp-3 post
  H(addSphere(M.lampGlow, 182.40, 4.80, -275.00, 0.80, 0.80, 0.80)); // US-1430 platform-P0-lamp-3 globe
  addBox(M.steel, 182.40, 1.20, -275.00, 0.60, 0.50, 0.60); // US-1431 platform-P0-lamp-3 base
  addBox(M.concrete, 199.00, 0.50, -320.00, 14.00, 1.00, 120.00, 0, true, { kind: 'platform' }); // US-1432 platform-P1 deck
  addBox(M.capitolPlaza, 199.00, 1.05, -320.00, 14.40, 0.15, 120.00); // US-1433 platform-P1 surface
  H(addBox(M.neonGold, 192.40, 1.15, -370.00, 0.80, 0.10, 18.00)); // US-1434 platform-P1-tactile-W-0
  H(addBox(M.neonGold, 205.60, 1.15, -370.00, 0.80, 0.10, 18.00)); // US-1435 platform-P1-tactile-E-0
  H(addBox(M.neonGold, 192.40, 1.15, -350.00, 0.80, 0.10, 18.00)); // US-1436 platform-P1-tactile-W-1
  H(addBox(M.neonGold, 205.60, 1.15, -350.00, 0.80, 0.10, 18.00)); // US-1437 platform-P1-tactile-E-1
  H(addBox(M.neonGold, 192.40, 1.15, -330.00, 0.80, 0.10, 18.00)); // US-1438 platform-P1-tactile-W-2
  H(addBox(M.neonGold, 205.60, 1.15, -330.00, 0.80, 0.10, 18.00)); // US-1439 platform-P1-tactile-E-2
  H(addBox(M.neonGold, 192.40, 1.15, -310.00, 0.80, 0.10, 18.00)); // US-1440 platform-P1-tactile-W-3
  H(addBox(M.neonGold, 205.60, 1.15, -310.00, 0.80, 0.10, 18.00)); // US-1441 platform-P1-tactile-E-3
  H(addBox(M.neonGold, 192.40, 1.15, -290.00, 0.80, 0.10, 18.00)); // US-1442 platform-P1-tactile-W-4
  H(addBox(M.neonGold, 205.60, 1.15, -290.00, 0.80, 0.10, 18.00)); // US-1443 platform-P1-tactile-E-4
  H(addBox(M.neonGold, 192.40, 1.15, -270.00, 0.80, 0.10, 18.00)); // US-1444 platform-P1-tactile-W-5
  H(addBox(M.neonGold, 205.60, 1.15, -270.00, 0.80, 0.10, 18.00)); // US-1445 platform-P1-tactile-E-5
  addCyl(M.steel, 199.00, 3.60, -372.50, 0.90, 5.20); // US-1446 platform-P1-col-00 post
  addBox(M.steel, 199.00, 1.30, -372.50, 1.40, 0.50, 1.40); // US-1447 platform-P1-col-00 base
  addBox(M.steel, 199.00, 6.30, -372.50, 1.60, 0.40, 1.60); // US-1448 platform-P1-col-00 capital
  addCyl(M.steel, 199.00, 3.60, -357.50, 0.90, 5.20); // US-1449 platform-P1-col-01 post
  addBox(M.steel, 199.00, 1.30, -357.50, 1.40, 0.50, 1.40); // US-1450 platform-P1-col-01 base
  addBox(M.steel, 199.00, 6.30, -357.50, 1.60, 0.40, 1.60); // US-1451 platform-P1-col-01 capital
  addCyl(M.steel, 199.00, 3.60, -342.50, 0.90, 5.20); // US-1452 platform-P1-col-02 post
  addBox(M.steel, 199.00, 1.30, -342.50, 1.40, 0.50, 1.40); // US-1453 platform-P1-col-02 base
  addBox(M.steel, 199.00, 6.30, -342.50, 1.60, 0.40, 1.60); // US-1454 platform-P1-col-02 capital
  addCyl(M.steel, 199.00, 3.60, -327.50, 0.90, 5.20); // US-1455 platform-P1-col-03 post
  addBox(M.steel, 199.00, 1.30, -327.50, 1.40, 0.50, 1.40); // US-1456 platform-P1-col-03 base
  addBox(M.steel, 199.00, 6.30, -327.50, 1.60, 0.40, 1.60); // US-1457 platform-P1-col-03 capital
  addCyl(M.steel, 199.00, 3.60, -312.50, 0.90, 5.20); // US-1458 platform-P1-col-04 post
  addBox(M.steel, 199.00, 1.30, -312.50, 1.40, 0.50, 1.40); // US-1459 platform-P1-col-04 base
  addBox(M.steel, 199.00, 6.30, -312.50, 1.60, 0.40, 1.60); // US-1460 platform-P1-col-04 capital
  addCyl(M.steel, 199.00, 3.60, -297.50, 0.90, 5.20); // US-1461 platform-P1-col-05 post
  addBox(M.steel, 199.00, 1.30, -297.50, 1.40, 0.50, 1.40); // US-1462 platform-P1-col-05 base
  addBox(M.steel, 199.00, 6.30, -297.50, 1.60, 0.40, 1.60); // US-1463 platform-P1-col-05 capital
  addCyl(M.steel, 199.00, 3.60, -282.50, 0.90, 5.20); // US-1464 platform-P1-col-06 post
  addBox(M.steel, 199.00, 1.30, -282.50, 1.40, 0.50, 1.40); // US-1465 platform-P1-col-06 base
  addBox(M.steel, 199.00, 6.30, -282.50, 1.60, 0.40, 1.60); // US-1466 platform-P1-col-06 capital
  addCyl(M.steel, 199.00, 3.60, -267.50, 0.90, 5.20); // US-1467 platform-P1-col-07 post
  addBox(M.steel, 199.00, 1.30, -267.50, 1.40, 0.50, 1.40); // US-1468 platform-P1-col-07 base
  addBox(M.steel, 199.00, 6.30, -267.50, 1.60, 0.40, 1.60); // US-1469 platform-P1-col-07 capital
  addBox(M.glassDark, 199.00, 7.10, -320.00, 16.00, 0.35, 122.00); // US-1470 platform-P1 canopy-slab
  addBox(M.steel, 199.00, 7.45, -320.00, 16.40, 0.25, 122.00); // US-1471 platform-P1 canopy-cap
  H(addBox(M.neonCyan, 199.00, 6.85, -320.00, 15.60, 0.15, 121.00)); // US-1472 platform-P1 canopy-soffit-light
  H(addBox(M.steel, 199.00, 6.70, -374.00, 15.00, 0.30, 0.50)); // US-1473 platform-P1-rafter-00
  H(addBox(M.steel, 199.00, 6.70, -362.00, 15.00, 0.30, 0.50)); // US-1474 platform-P1-rafter-01
  H(addBox(M.steel, 199.00, 6.70, -350.00, 15.00, 0.30, 0.50)); // US-1475 platform-P1-rafter-02
  H(addBox(M.steel, 199.00, 6.70, -338.00, 15.00, 0.30, 0.50)); // US-1476 platform-P1-rafter-03
  H(addBox(M.steel, 199.00, 6.70, -326.00, 15.00, 0.30, 0.50)); // US-1477 platform-P1-rafter-04
  H(addBox(M.steel, 199.00, 6.70, -314.00, 15.00, 0.30, 0.50)); // US-1478 platform-P1-rafter-05
  H(addBox(M.steel, 199.00, 6.70, -302.00, 15.00, 0.30, 0.50)); // US-1479 platform-P1-rafter-06
  H(addBox(M.steel, 199.00, 6.70, -290.00, 15.00, 0.30, 0.50)); // US-1480 platform-P1-rafter-07
  H(addBox(M.steel, 199.00, 6.70, -278.00, 15.00, 0.30, 0.50)); // US-1481 platform-P1-rafter-08
  H(addBox(M.steel, 199.00, 6.70, -266.00, 15.00, 0.30, 0.50)); // US-1482 platform-P1-rafter-09
  addBox(M.marbleDark, 199.00, 7.10, -258.80, 16.40, 1.20, 0.60); // US-1483 platform-P1 endcap-S
  addBox(M.marbleDark, 199.00, 7.10, -381.20, 16.40, 1.20, 0.60); // US-1484 platform-P1 endcap-N
  addBox(M.steel, 191.80, 3.60, -365.00, 0.35, 5.20, 0.35); // US-1485 platform-P1-downspout-W-0
  addBox(M.steel, 206.20, 3.60, -365.00, 0.35, 5.20, 0.35); // US-1486 platform-P1-downspout-E-0
  addBox(M.steel, 191.80, 3.60, -335.00, 0.35, 5.20, 0.35); // US-1487 platform-P1-downspout-W-1
  addBox(M.steel, 206.20, 3.60, -335.00, 0.35, 5.20, 0.35); // US-1488 platform-P1-downspout-E-1
  addBox(M.steel, 191.80, 3.60, -305.00, 0.35, 5.20, 0.35); // US-1489 platform-P1-downspout-W-2
  addBox(M.steel, 206.20, 3.60, -305.00, 0.35, 5.20, 0.35); // US-1490 platform-P1-downspout-E-2
  addBox(M.steel, 191.80, 3.60, -275.00, 0.35, 5.20, 0.35); // US-1491 platform-P1-downspout-W-3
  addBox(M.steel, 206.20, 3.60, -275.00, 0.35, 5.20, 0.35); // US-1492 platform-P1-downspout-E-3
  addBox(M.steel, 197.80, 5.40, -350.00, 0.25, 1.60, 0.25); // US-1493 platform-P1-hangrod-L-0
  addBox(M.steel, 200.20, 5.40, -350.00, 0.25, 1.60, 0.25); // US-1494 platform-P1-hangrod-R-0
  addBox(M.holoBlue, 199.00, 4.40, -350.00, 4.60, 1.80, 0.18); // US-1495 platform-P1-hangsign-0 board
  H(addBox(M.neonCyan, 199.00, 5.45, -350.00, 5.00, 0.25, 0.25)); // US-1496 platform-P1-hangsign-0 header
  H(addBox(M.steel, 199.00, 3.40, -350.00, 5.00, 0.20, 0.22)); // US-1497 platform-P1-hangsign-0 footer
  addBox(M.steel, 197.80, 5.40, -320.00, 0.25, 1.60, 0.25); // US-1498 platform-P1-hangrod-L-1
  addBox(M.steel, 200.20, 5.40, -320.00, 0.25, 1.60, 0.25); // US-1499 platform-P1-hangrod-R-1
  addBox(M.holoBlue, 199.00, 4.40, -320.00, 4.60, 1.80, 0.18); // US-1500 platform-P1-hangsign-1 board
  H(addBox(M.neonCyan, 199.00, 5.45, -320.00, 5.00, 0.25, 0.25)); // US-1501 platform-P1-hangsign-1 header
  H(addBox(M.steel, 199.00, 3.40, -320.00, 5.00, 0.20, 0.22)); // US-1502 platform-P1-hangsign-1 footer
  addBox(M.steel, 197.80, 5.40, -290.00, 0.25, 1.60, 0.25); // US-1503 platform-P1-hangrod-L-2
  addBox(M.steel, 200.20, 5.40, -290.00, 0.25, 1.60, 0.25); // US-1504 platform-P1-hangrod-R-2
  addBox(M.holoBlue, 199.00, 4.40, -290.00, 4.60, 1.80, 0.18); // US-1505 platform-P1-hangsign-2 board
  H(addBox(M.neonCyan, 199.00, 5.45, -290.00, 5.00, 0.25, 0.25)); // US-1506 platform-P1-hangsign-2 header
  H(addBox(M.steel, 199.00, 3.40, -290.00, 5.00, 0.20, 0.22)); // US-1507 platform-P1-hangsign-2 footer
  addBox(M.trunk, 196.00, 1.60, -360.00, 3.40, 0.25, 1.20); // US-1508 platform-P1-bench-0 seat
  addBox(M.trunk, 196.00, 2.30, -360.55, 3.40, 1.10, 0.20); // US-1509 platform-P1-bench-0 back
  addBox(M.steel, 194.80, 1.30, -360.00, 0.30, 0.60, 1.00); // US-1510 platform-P1-bench-0 leg-L
  addBox(M.steel, 197.20, 1.30, -360.00, 0.30, 0.60, 1.00); // US-1511 platform-P1-bench-0 leg-R
  addBox(M.trunk, 196.00, 1.60, -334.00, 3.40, 0.25, 1.20); // US-1512 platform-P1-bench-1 seat
  addBox(M.trunk, 196.00, 2.30, -334.55, 3.40, 1.10, 0.20); // US-1513 platform-P1-bench-1 back
  addBox(M.steel, 194.80, 1.30, -334.00, 0.30, 0.60, 1.00); // US-1514 platform-P1-bench-1 leg-L
  addBox(M.steel, 197.20, 1.30, -334.00, 0.30, 0.60, 1.00); // US-1515 platform-P1-bench-1 leg-R
  addBox(M.trunk, 196.00, 1.60, -308.00, 3.40, 0.25, 1.20); // US-1516 platform-P1-bench-2 seat
  addBox(M.trunk, 196.00, 2.30, -308.55, 3.40, 1.10, 0.20); // US-1517 platform-P1-bench-2 back
  addBox(M.steel, 194.80, 1.30, -308.00, 0.30, 0.60, 1.00); // US-1518 platform-P1-bench-2 leg-L
  addBox(M.steel, 197.20, 1.30, -308.00, 0.30, 0.60, 1.00); // US-1519 platform-P1-bench-2 leg-R
  addBox(M.trunk, 196.00, 1.60, -282.00, 3.40, 0.25, 1.20); // US-1520 platform-P1-bench-3 seat
  addBox(M.trunk, 196.00, 2.30, -282.55, 3.40, 1.10, 0.20); // US-1521 platform-P1-bench-3 back
  addBox(M.steel, 194.80, 1.30, -282.00, 0.30, 0.60, 1.00); // US-1522 platform-P1-bench-3 leg-L
  addBox(M.steel, 197.20, 1.30, -282.00, 0.30, 0.60, 1.00); // US-1523 platform-P1-bench-3 leg-R
  addCyl(M.steel, 204.40, 2.80, -365.00, 0.30, 3.60); // US-1524 platform-P1-lamp-0 post
  H(addSphere(M.lampGlow, 204.40, 4.80, -365.00, 0.80, 0.80, 0.80)); // US-1525 platform-P1-lamp-0 globe
  addBox(M.steel, 204.40, 1.20, -365.00, 0.60, 0.50, 0.60); // US-1526 platform-P1-lamp-0 base
  addCyl(M.steel, 204.40, 2.80, -335.00, 0.30, 3.60); // US-1527 platform-P1-lamp-1 post
  H(addSphere(M.lampGlow, 204.40, 4.80, -335.00, 0.80, 0.80, 0.80)); // US-1528 platform-P1-lamp-1 globe
  addBox(M.steel, 204.40, 1.20, -335.00, 0.60, 0.50, 0.60); // US-1529 platform-P1-lamp-1 base
  addCyl(M.steel, 204.40, 2.80, -305.00, 0.30, 3.60); // US-1530 platform-P1-lamp-2 post
  H(addSphere(M.lampGlow, 204.40, 4.80, -305.00, 0.80, 0.80, 0.80)); // US-1531 platform-P1-lamp-2 globe
  addBox(M.steel, 204.40, 1.20, -305.00, 0.60, 0.50, 0.60); // US-1532 platform-P1-lamp-2 base
  addCyl(M.steel, 204.40, 2.80, -275.00, 0.30, 3.60); // US-1533 platform-P1-lamp-3 post
  H(addSphere(M.lampGlow, 204.40, 4.80, -275.00, 0.80, 0.80, 0.80)); // US-1534 platform-P1-lamp-3 globe
  addBox(M.steel, 204.40, 1.20, -275.00, 0.60, 0.50, 0.60); // US-1535 platform-P1-lamp-3 base
  addBox(M.concrete, 221.00, 0.50, -320.00, 14.00, 1.00, 120.00, 0, true, { kind: 'platform' }); // US-1536 platform-P2 deck
  addBox(M.capitolPlaza, 221.00, 1.05, -320.00, 14.40, 0.15, 120.00); // US-1537 platform-P2 surface
  H(addBox(M.neonGold, 214.40, 1.15, -370.00, 0.80, 0.10, 18.00)); // US-1538 platform-P2-tactile-W-0
  H(addBox(M.neonGold, 227.60, 1.15, -370.00, 0.80, 0.10, 18.00)); // US-1539 platform-P2-tactile-E-0
  H(addBox(M.neonGold, 214.40, 1.15, -350.00, 0.80, 0.10, 18.00)); // US-1540 platform-P2-tactile-W-1
  H(addBox(M.neonGold, 227.60, 1.15, -350.00, 0.80, 0.10, 18.00)); // US-1541 platform-P2-tactile-E-1
  H(addBox(M.neonGold, 214.40, 1.15, -330.00, 0.80, 0.10, 18.00)); // US-1542 platform-P2-tactile-W-2
  H(addBox(M.neonGold, 227.60, 1.15, -330.00, 0.80, 0.10, 18.00)); // US-1543 platform-P2-tactile-E-2
  H(addBox(M.neonGold, 214.40, 1.15, -310.00, 0.80, 0.10, 18.00)); // US-1544 platform-P2-tactile-W-3
  H(addBox(M.neonGold, 227.60, 1.15, -310.00, 0.80, 0.10, 18.00)); // US-1545 platform-P2-tactile-E-3
  H(addBox(M.neonGold, 214.40, 1.15, -290.00, 0.80, 0.10, 18.00)); // US-1546 platform-P2-tactile-W-4
  H(addBox(M.neonGold, 227.60, 1.15, -290.00, 0.80, 0.10, 18.00)); // US-1547 platform-P2-tactile-E-4
  H(addBox(M.neonGold, 214.40, 1.15, -270.00, 0.80, 0.10, 18.00)); // US-1548 platform-P2-tactile-W-5
  H(addBox(M.neonGold, 227.60, 1.15, -270.00, 0.80, 0.10, 18.00)); // US-1549 platform-P2-tactile-E-5
  addCyl(M.steel, 221.00, 3.60, -372.50, 0.90, 5.20); // US-1550 platform-P2-col-00 post
  addBox(M.steel, 221.00, 1.30, -372.50, 1.40, 0.50, 1.40); // US-1551 platform-P2-col-00 base
  addBox(M.steel, 221.00, 6.30, -372.50, 1.60, 0.40, 1.60); // US-1552 platform-P2-col-00 capital
  addCyl(M.steel, 221.00, 3.60, -357.50, 0.90, 5.20); // US-1553 platform-P2-col-01 post
  addBox(M.steel, 221.00, 1.30, -357.50, 1.40, 0.50, 1.40); // US-1554 platform-P2-col-01 base
  addBox(M.steel, 221.00, 6.30, -357.50, 1.60, 0.40, 1.60); // US-1555 platform-P2-col-01 capital
  addCyl(M.steel, 221.00, 3.60, -342.50, 0.90, 5.20); // US-1556 platform-P2-col-02 post
  addBox(M.steel, 221.00, 1.30, -342.50, 1.40, 0.50, 1.40); // US-1557 platform-P2-col-02 base
  addBox(M.steel, 221.00, 6.30, -342.50, 1.60, 0.40, 1.60); // US-1558 platform-P2-col-02 capital
  addCyl(M.steel, 221.00, 3.60, -327.50, 0.90, 5.20); // US-1559 platform-P2-col-03 post
  addBox(M.steel, 221.00, 1.30, -327.50, 1.40, 0.50, 1.40); // US-1560 platform-P2-col-03 base
  addBox(M.steel, 221.00, 6.30, -327.50, 1.60, 0.40, 1.60); // US-1561 platform-P2-col-03 capital
  addCyl(M.steel, 221.00, 3.60, -312.50, 0.90, 5.20); // US-1562 platform-P2-col-04 post
  addBox(M.steel, 221.00, 1.30, -312.50, 1.40, 0.50, 1.40); // US-1563 platform-P2-col-04 base
  addBox(M.steel, 221.00, 6.30, -312.50, 1.60, 0.40, 1.60); // US-1564 platform-P2-col-04 capital
  addCyl(M.steel, 221.00, 3.60, -297.50, 0.90, 5.20); // US-1565 platform-P2-col-05 post
  addBox(M.steel, 221.00, 1.30, -297.50, 1.40, 0.50, 1.40); // US-1566 platform-P2-col-05 base
  addBox(M.steel, 221.00, 6.30, -297.50, 1.60, 0.40, 1.60); // US-1567 platform-P2-col-05 capital
  addCyl(M.steel, 221.00, 3.60, -282.50, 0.90, 5.20); // US-1568 platform-P2-col-06 post
  addBox(M.steel, 221.00, 1.30, -282.50, 1.40, 0.50, 1.40); // US-1569 platform-P2-col-06 base
  addBox(M.steel, 221.00, 6.30, -282.50, 1.60, 0.40, 1.60); // US-1570 platform-P2-col-06 capital
  addCyl(M.steel, 221.00, 3.60, -267.50, 0.90, 5.20); // US-1571 platform-P2-col-07 post
  addBox(M.steel, 221.00, 1.30, -267.50, 1.40, 0.50, 1.40); // US-1572 platform-P2-col-07 base
  addBox(M.steel, 221.00, 6.30, -267.50, 1.60, 0.40, 1.60); // US-1573 platform-P2-col-07 capital
  addBox(M.glassDark, 221.00, 7.10, -320.00, 16.00, 0.35, 122.00); // US-1574 platform-P2 canopy-slab
  addBox(M.steel, 221.00, 7.45, -320.00, 16.40, 0.25, 122.00); // US-1575 platform-P2 canopy-cap
  H(addBox(M.neonCyan, 221.00, 6.85, -320.00, 15.60, 0.15, 121.00)); // US-1576 platform-P2 canopy-soffit-light
  H(addBox(M.steel, 221.00, 6.70, -374.00, 15.00, 0.30, 0.50)); // US-1577 platform-P2-rafter-00
  H(addBox(M.steel, 221.00, 6.70, -362.00, 15.00, 0.30, 0.50)); // US-1578 platform-P2-rafter-01
  H(addBox(M.steel, 221.00, 6.70, -350.00, 15.00, 0.30, 0.50)); // US-1579 platform-P2-rafter-02
  H(addBox(M.steel, 221.00, 6.70, -338.00, 15.00, 0.30, 0.50)); // US-1580 platform-P2-rafter-03
  H(addBox(M.steel, 221.00, 6.70, -326.00, 15.00, 0.30, 0.50)); // US-1581 platform-P2-rafter-04
  H(addBox(M.steel, 221.00, 6.70, -314.00, 15.00, 0.30, 0.50)); // US-1582 platform-P2-rafter-05
  H(addBox(M.steel, 221.00, 6.70, -302.00, 15.00, 0.30, 0.50)); // US-1583 platform-P2-rafter-06
  H(addBox(M.steel, 221.00, 6.70, -290.00, 15.00, 0.30, 0.50)); // US-1584 platform-P2-rafter-07
  H(addBox(M.steel, 221.00, 6.70, -278.00, 15.00, 0.30, 0.50)); // US-1585 platform-P2-rafter-08
  H(addBox(M.steel, 221.00, 6.70, -266.00, 15.00, 0.30, 0.50)); // US-1586 platform-P2-rafter-09
  addBox(M.marbleDark, 221.00, 7.10, -258.80, 16.40, 1.20, 0.60); // US-1587 platform-P2 endcap-S
  addBox(M.marbleDark, 221.00, 7.10, -381.20, 16.40, 1.20, 0.60); // US-1588 platform-P2 endcap-N
  addBox(M.steel, 213.80, 3.60, -365.00, 0.35, 5.20, 0.35); // US-1589 platform-P2-downspout-W-0
  addBox(M.steel, 228.20, 3.60, -365.00, 0.35, 5.20, 0.35); // US-1590 platform-P2-downspout-E-0
  addBox(M.steel, 213.80, 3.60, -335.00, 0.35, 5.20, 0.35); // US-1591 platform-P2-downspout-W-1
  addBox(M.steel, 228.20, 3.60, -335.00, 0.35, 5.20, 0.35); // US-1592 platform-P2-downspout-E-1
  addBox(M.steel, 213.80, 3.60, -305.00, 0.35, 5.20, 0.35); // US-1593 platform-P2-downspout-W-2
  addBox(M.steel, 228.20, 3.60, -305.00, 0.35, 5.20, 0.35); // US-1594 platform-P2-downspout-E-2
  addBox(M.steel, 213.80, 3.60, -275.00, 0.35, 5.20, 0.35); // US-1595 platform-P2-downspout-W-3
  addBox(M.steel, 228.20, 3.60, -275.00, 0.35, 5.20, 0.35); // US-1596 platform-P2-downspout-E-3
  addBox(M.steel, 219.80, 5.40, -350.00, 0.25, 1.60, 0.25); // US-1597 platform-P2-hangrod-L-0
  addBox(M.steel, 222.20, 5.40, -350.00, 0.25, 1.60, 0.25); // US-1598 platform-P2-hangrod-R-0
  addBox(M.holoBlue, 221.00, 4.40, -350.00, 4.60, 1.80, 0.18); // US-1599 platform-P2-hangsign-0 board
  H(addBox(M.neonCyan, 221.00, 5.45, -350.00, 5.00, 0.25, 0.25)); // US-1600 platform-P2-hangsign-0 header
  H(addBox(M.steel, 221.00, 3.40, -350.00, 5.00, 0.20, 0.22)); // US-1601 platform-P2-hangsign-0 footer
  addBox(M.steel, 219.80, 5.40, -320.00, 0.25, 1.60, 0.25); // US-1602 platform-P2-hangrod-L-1
  addBox(M.steel, 222.20, 5.40, -320.00, 0.25, 1.60, 0.25); // US-1603 platform-P2-hangrod-R-1
  addBox(M.holoBlue, 221.00, 4.40, -320.00, 4.60, 1.80, 0.18); // US-1604 platform-P2-hangsign-1 board
  H(addBox(M.neonCyan, 221.00, 5.45, -320.00, 5.00, 0.25, 0.25)); // US-1605 platform-P2-hangsign-1 header
  H(addBox(M.steel, 221.00, 3.40, -320.00, 5.00, 0.20, 0.22)); // US-1606 platform-P2-hangsign-1 footer
  addBox(M.steel, 219.80, 5.40, -290.00, 0.25, 1.60, 0.25); // US-1607 platform-P2-hangrod-L-2
  addBox(M.steel, 222.20, 5.40, -290.00, 0.25, 1.60, 0.25); // US-1608 platform-P2-hangrod-R-2
  addBox(M.holoBlue, 221.00, 4.40, -290.00, 4.60, 1.80, 0.18); // US-1609 platform-P2-hangsign-2 board
  H(addBox(M.neonCyan, 221.00, 5.45, -290.00, 5.00, 0.25, 0.25)); // US-1610 platform-P2-hangsign-2 header
  H(addBox(M.steel, 221.00, 3.40, -290.00, 5.00, 0.20, 0.22)); // US-1611 platform-P2-hangsign-2 footer
  addBox(M.trunk, 218.00, 1.60, -360.00, 3.40, 0.25, 1.20); // US-1612 platform-P2-bench-0 seat
  addBox(M.trunk, 218.00, 2.30, -360.55, 3.40, 1.10, 0.20); // US-1613 platform-P2-bench-0 back
  addBox(M.steel, 216.80, 1.30, -360.00, 0.30, 0.60, 1.00); // US-1614 platform-P2-bench-0 leg-L
  addBox(M.steel, 219.20, 1.30, -360.00, 0.30, 0.60, 1.00); // US-1615 platform-P2-bench-0 leg-R
  addBox(M.trunk, 218.00, 1.60, -334.00, 3.40, 0.25, 1.20); // US-1616 platform-P2-bench-1 seat
  addBox(M.trunk, 218.00, 2.30, -334.55, 3.40, 1.10, 0.20); // US-1617 platform-P2-bench-1 back
  addBox(M.steel, 216.80, 1.30, -334.00, 0.30, 0.60, 1.00); // US-1618 platform-P2-bench-1 leg-L
  addBox(M.steel, 219.20, 1.30, -334.00, 0.30, 0.60, 1.00); // US-1619 platform-P2-bench-1 leg-R
  addBox(M.trunk, 218.00, 1.60, -308.00, 3.40, 0.25, 1.20); // US-1620 platform-P2-bench-2 seat
  addBox(M.trunk, 218.00, 2.30, -308.55, 3.40, 1.10, 0.20); // US-1621 platform-P2-bench-2 back
  addBox(M.steel, 216.80, 1.30, -308.00, 0.30, 0.60, 1.00); // US-1622 platform-P2-bench-2 leg-L
  addBox(M.steel, 219.20, 1.30, -308.00, 0.30, 0.60, 1.00); // US-1623 platform-P2-bench-2 leg-R
  addBox(M.trunk, 218.00, 1.60, -282.00, 3.40, 0.25, 1.20); // US-1624 platform-P2-bench-3 seat
  addBox(M.trunk, 218.00, 2.30, -282.55, 3.40, 1.10, 0.20); // US-1625 platform-P2-bench-3 back
  addBox(M.steel, 216.80, 1.30, -282.00, 0.30, 0.60, 1.00); // US-1626 platform-P2-bench-3 leg-L
  addBox(M.steel, 219.20, 1.30, -282.00, 0.30, 0.60, 1.00); // US-1627 platform-P2-bench-3 leg-R
  addCyl(M.steel, 226.40, 2.80, -365.00, 0.30, 3.60); // US-1628 platform-P2-lamp-0 post
  H(addSphere(M.lampGlow, 226.40, 4.80, -365.00, 0.80, 0.80, 0.80)); // US-1629 platform-P2-lamp-0 globe
  addBox(M.steel, 226.40, 1.20, -365.00, 0.60, 0.50, 0.60); // US-1630 platform-P2-lamp-0 base
  addCyl(M.steel, 226.40, 2.80, -335.00, 0.30, 3.60); // US-1631 platform-P2-lamp-1 post
  H(addSphere(M.lampGlow, 226.40, 4.80, -335.00, 0.80, 0.80, 0.80)); // US-1632 platform-P2-lamp-1 globe
  addBox(M.steel, 226.40, 1.20, -335.00, 0.60, 0.50, 0.60); // US-1633 platform-P2-lamp-1 base
  addCyl(M.steel, 226.40, 2.80, -305.00, 0.30, 3.60); // US-1634 platform-P2-lamp-2 post
  H(addSphere(M.lampGlow, 226.40, 4.80, -305.00, 0.80, 0.80, 0.80)); // US-1635 platform-P2-lamp-2 globe
  addBox(M.steel, 226.40, 1.20, -305.00, 0.60, 0.50, 0.60); // US-1636 platform-P2-lamp-2 base
  addCyl(M.steel, 226.40, 2.80, -275.00, 0.30, 3.60); // US-1637 platform-P2-lamp-3 post
  H(addSphere(M.lampGlow, 226.40, 4.80, -275.00, 0.80, 0.80, 0.80)); // US-1638 platform-P2-lamp-3 globe
  addBox(M.steel, 226.40, 1.20, -275.00, 0.60, 0.50, 0.60); // US-1639 platform-P2-lamp-3 base
  addBox(M.concrete, 243.00, 0.50, -320.00, 14.00, 1.00, 120.00, 0, true, { kind: 'platform' }); // US-1640 platform-P3 deck
  addBox(M.capitolPlaza, 243.00, 1.05, -320.00, 14.40, 0.15, 120.00); // US-1641 platform-P3 surface
  H(addBox(M.neonGold, 236.40, 1.15, -370.00, 0.80, 0.10, 18.00)); // US-1642 platform-P3-tactile-W-0
  H(addBox(M.neonGold, 249.60, 1.15, -370.00, 0.80, 0.10, 18.00)); // US-1643 platform-P3-tactile-E-0
  H(addBox(M.neonGold, 236.40, 1.15, -350.00, 0.80, 0.10, 18.00)); // US-1644 platform-P3-tactile-W-1
  H(addBox(M.neonGold, 249.60, 1.15, -350.00, 0.80, 0.10, 18.00)); // US-1645 platform-P3-tactile-E-1
  H(addBox(M.neonGold, 236.40, 1.15, -330.00, 0.80, 0.10, 18.00)); // US-1646 platform-P3-tactile-W-2
  H(addBox(M.neonGold, 249.60, 1.15, -330.00, 0.80, 0.10, 18.00)); // US-1647 platform-P3-tactile-E-2
  H(addBox(M.neonGold, 236.40, 1.15, -310.00, 0.80, 0.10, 18.00)); // US-1648 platform-P3-tactile-W-3
  H(addBox(M.neonGold, 249.60, 1.15, -310.00, 0.80, 0.10, 18.00)); // US-1649 platform-P3-tactile-E-3
  H(addBox(M.neonGold, 236.40, 1.15, -290.00, 0.80, 0.10, 18.00)); // US-1650 platform-P3-tactile-W-4
  H(addBox(M.neonGold, 249.60, 1.15, -290.00, 0.80, 0.10, 18.00)); // US-1651 platform-P3-tactile-E-4
  H(addBox(M.neonGold, 236.40, 1.15, -270.00, 0.80, 0.10, 18.00)); // US-1652 platform-P3-tactile-W-5
  H(addBox(M.neonGold, 249.60, 1.15, -270.00, 0.80, 0.10, 18.00)); // US-1653 platform-P3-tactile-E-5
  addCyl(M.steel, 243.00, 3.60, -372.50, 0.90, 5.20); // US-1654 platform-P3-col-00 post
  addBox(M.steel, 243.00, 1.30, -372.50, 1.40, 0.50, 1.40); // US-1655 platform-P3-col-00 base
  addBox(M.steel, 243.00, 6.30, -372.50, 1.60, 0.40, 1.60); // US-1656 platform-P3-col-00 capital
  addCyl(M.steel, 243.00, 3.60, -357.50, 0.90, 5.20); // US-1657 platform-P3-col-01 post
  addBox(M.steel, 243.00, 1.30, -357.50, 1.40, 0.50, 1.40); // US-1658 platform-P3-col-01 base
  addBox(M.steel, 243.00, 6.30, -357.50, 1.60, 0.40, 1.60); // US-1659 platform-P3-col-01 capital
  addCyl(M.steel, 243.00, 3.60, -342.50, 0.90, 5.20); // US-1660 platform-P3-col-02 post
  addBox(M.steel, 243.00, 1.30, -342.50, 1.40, 0.50, 1.40); // US-1661 platform-P3-col-02 base
  addBox(M.steel, 243.00, 6.30, -342.50, 1.60, 0.40, 1.60); // US-1662 platform-P3-col-02 capital
  addCyl(M.steel, 243.00, 3.60, -327.50, 0.90, 5.20); // US-1663 platform-P3-col-03 post
  addBox(M.steel, 243.00, 1.30, -327.50, 1.40, 0.50, 1.40); // US-1664 platform-P3-col-03 base
  addBox(M.steel, 243.00, 6.30, -327.50, 1.60, 0.40, 1.60); // US-1665 platform-P3-col-03 capital
  addCyl(M.steel, 243.00, 3.60, -312.50, 0.90, 5.20); // US-1666 platform-P3-col-04 post
  addBox(M.steel, 243.00, 1.30, -312.50, 1.40, 0.50, 1.40); // US-1667 platform-P3-col-04 base
  addBox(M.steel, 243.00, 6.30, -312.50, 1.60, 0.40, 1.60); // US-1668 platform-P3-col-04 capital
  addCyl(M.steel, 243.00, 3.60, -297.50, 0.90, 5.20); // US-1669 platform-P3-col-05 post
  addBox(M.steel, 243.00, 1.30, -297.50, 1.40, 0.50, 1.40); // US-1670 platform-P3-col-05 base
  addBox(M.steel, 243.00, 6.30, -297.50, 1.60, 0.40, 1.60); // US-1671 platform-P3-col-05 capital
  addCyl(M.steel, 243.00, 3.60, -282.50, 0.90, 5.20); // US-1672 platform-P3-col-06 post
  addBox(M.steel, 243.00, 1.30, -282.50, 1.40, 0.50, 1.40); // US-1673 platform-P3-col-06 base
  addBox(M.steel, 243.00, 6.30, -282.50, 1.60, 0.40, 1.60); // US-1674 platform-P3-col-06 capital
  addCyl(M.steel, 243.00, 3.60, -267.50, 0.90, 5.20); // US-1675 platform-P3-col-07 post
  addBox(M.steel, 243.00, 1.30, -267.50, 1.40, 0.50, 1.40); // US-1676 platform-P3-col-07 base
  addBox(M.steel, 243.00, 6.30, -267.50, 1.60, 0.40, 1.60); // US-1677 platform-P3-col-07 capital
  addBox(M.glassDark, 243.00, 7.10, -320.00, 16.00, 0.35, 122.00); // US-1678 platform-P3 canopy-slab
  addBox(M.steel, 243.00, 7.45, -320.00, 16.40, 0.25, 122.00); // US-1679 platform-P3 canopy-cap
  H(addBox(M.neonCyan, 243.00, 6.85, -320.00, 15.60, 0.15, 121.00)); // US-1680 platform-P3 canopy-soffit-light
  H(addBox(M.steel, 243.00, 6.70, -374.00, 15.00, 0.30, 0.50)); // US-1681 platform-P3-rafter-00
  H(addBox(M.steel, 243.00, 6.70, -362.00, 15.00, 0.30, 0.50)); // US-1682 platform-P3-rafter-01
  H(addBox(M.steel, 243.00, 6.70, -350.00, 15.00, 0.30, 0.50)); // US-1683 platform-P3-rafter-02
  H(addBox(M.steel, 243.00, 6.70, -338.00, 15.00, 0.30, 0.50)); // US-1684 platform-P3-rafter-03
  H(addBox(M.steel, 243.00, 6.70, -326.00, 15.00, 0.30, 0.50)); // US-1685 platform-P3-rafter-04
  H(addBox(M.steel, 243.00, 6.70, -314.00, 15.00, 0.30, 0.50)); // US-1686 platform-P3-rafter-05
  H(addBox(M.steel, 243.00, 6.70, -302.00, 15.00, 0.30, 0.50)); // US-1687 platform-P3-rafter-06
  H(addBox(M.steel, 243.00, 6.70, -290.00, 15.00, 0.30, 0.50)); // US-1688 platform-P3-rafter-07
  H(addBox(M.steel, 243.00, 6.70, -278.00, 15.00, 0.30, 0.50)); // US-1689 platform-P3-rafter-08
  H(addBox(M.steel, 243.00, 6.70, -266.00, 15.00, 0.30, 0.50)); // US-1690 platform-P3-rafter-09
  addBox(M.marbleDark, 243.00, 7.10, -258.80, 16.40, 1.20, 0.60); // US-1691 platform-P3 endcap-S
  addBox(M.marbleDark, 243.00, 7.10, -381.20, 16.40, 1.20, 0.60); // US-1692 platform-P3 endcap-N
  addBox(M.steel, 235.80, 3.60, -365.00, 0.35, 5.20, 0.35); // US-1693 platform-P3-downspout-W-0
  addBox(M.steel, 250.20, 3.60, -365.00, 0.35, 5.20, 0.35); // US-1694 platform-P3-downspout-E-0
  addBox(M.steel, 235.80, 3.60, -335.00, 0.35, 5.20, 0.35); // US-1695 platform-P3-downspout-W-1
  addBox(M.steel, 250.20, 3.60, -335.00, 0.35, 5.20, 0.35); // US-1696 platform-P3-downspout-E-1
  addBox(M.steel, 235.80, 3.60, -305.00, 0.35, 5.20, 0.35); // US-1697 platform-P3-downspout-W-2
  addBox(M.steel, 250.20, 3.60, -305.00, 0.35, 5.20, 0.35); // US-1698 platform-P3-downspout-E-2
  addBox(M.steel, 235.80, 3.60, -275.00, 0.35, 5.20, 0.35); // US-1699 platform-P3-downspout-W-3
  addBox(M.steel, 250.20, 3.60, -275.00, 0.35, 5.20, 0.35); // US-1700 platform-P3-downspout-E-3
  addBox(M.steel, 241.80, 5.40, -350.00, 0.25, 1.60, 0.25); // US-1701 platform-P3-hangrod-L-0
  addBox(M.steel, 244.20, 5.40, -350.00, 0.25, 1.60, 0.25); // US-1702 platform-P3-hangrod-R-0
  addBox(M.holoBlue, 243.00, 4.40, -350.00, 4.60, 1.80, 0.18); // US-1703 platform-P3-hangsign-0 board
  H(addBox(M.neonCyan, 243.00, 5.45, -350.00, 5.00, 0.25, 0.25)); // US-1704 platform-P3-hangsign-0 header
  H(addBox(M.steel, 243.00, 3.40, -350.00, 5.00, 0.20, 0.22)); // US-1705 platform-P3-hangsign-0 footer
  addBox(M.steel, 241.80, 5.40, -320.00, 0.25, 1.60, 0.25); // US-1706 platform-P3-hangrod-L-1
  addBox(M.steel, 244.20, 5.40, -320.00, 0.25, 1.60, 0.25); // US-1707 platform-P3-hangrod-R-1
  addBox(M.holoBlue, 243.00, 4.40, -320.00, 4.60, 1.80, 0.18); // US-1708 platform-P3-hangsign-1 board
  H(addBox(M.neonCyan, 243.00, 5.45, -320.00, 5.00, 0.25, 0.25)); // US-1709 platform-P3-hangsign-1 header
  H(addBox(M.steel, 243.00, 3.40, -320.00, 5.00, 0.20, 0.22)); // US-1710 platform-P3-hangsign-1 footer
  addBox(M.steel, 241.80, 5.40, -290.00, 0.25, 1.60, 0.25); // US-1711 platform-P3-hangrod-L-2
  addBox(M.steel, 244.20, 5.40, -290.00, 0.25, 1.60, 0.25); // US-1712 platform-P3-hangrod-R-2
  addBox(M.holoBlue, 243.00, 4.40, -290.00, 4.60, 1.80, 0.18); // US-1713 platform-P3-hangsign-2 board
  H(addBox(M.neonCyan, 243.00, 5.45, -290.00, 5.00, 0.25, 0.25)); // US-1714 platform-P3-hangsign-2 header
  H(addBox(M.steel, 243.00, 3.40, -290.00, 5.00, 0.20, 0.22)); // US-1715 platform-P3-hangsign-2 footer
  addBox(M.trunk, 240.00, 1.60, -360.00, 3.40, 0.25, 1.20); // US-1716 platform-P3-bench-0 seat
  addBox(M.trunk, 240.00, 2.30, -360.55, 3.40, 1.10, 0.20); // US-1717 platform-P3-bench-0 back
  addBox(M.steel, 238.80, 1.30, -360.00, 0.30, 0.60, 1.00); // US-1718 platform-P3-bench-0 leg-L
  addBox(M.steel, 241.20, 1.30, -360.00, 0.30, 0.60, 1.00); // US-1719 platform-P3-bench-0 leg-R
  addBox(M.trunk, 240.00, 1.60, -334.00, 3.40, 0.25, 1.20); // US-1720 platform-P3-bench-1 seat
  addBox(M.trunk, 240.00, 2.30, -334.55, 3.40, 1.10, 0.20); // US-1721 platform-P3-bench-1 back
  addBox(M.steel, 238.80, 1.30, -334.00, 0.30, 0.60, 1.00); // US-1722 platform-P3-bench-1 leg-L
  addBox(M.steel, 241.20, 1.30, -334.00, 0.30, 0.60, 1.00); // US-1723 platform-P3-bench-1 leg-R
  addBox(M.trunk, 240.00, 1.60, -308.00, 3.40, 0.25, 1.20); // US-1724 platform-P3-bench-2 seat
  addBox(M.trunk, 240.00, 2.30, -308.55, 3.40, 1.10, 0.20); // US-1725 platform-P3-bench-2 back
  addBox(M.steel, 238.80, 1.30, -308.00, 0.30, 0.60, 1.00); // US-1726 platform-P3-bench-2 leg-L
  addBox(M.steel, 241.20, 1.30, -308.00, 0.30, 0.60, 1.00); // US-1727 platform-P3-bench-2 leg-R
  addBox(M.trunk, 240.00, 1.60, -282.00, 3.40, 0.25, 1.20); // US-1728 platform-P3-bench-3 seat
  addBox(M.trunk, 240.00, 2.30, -282.55, 3.40, 1.10, 0.20); // US-1729 platform-P3-bench-3 back
  addBox(M.steel, 238.80, 1.30, -282.00, 0.30, 0.60, 1.00); // US-1730 platform-P3-bench-3 leg-L
  addBox(M.steel, 241.20, 1.30, -282.00, 0.30, 0.60, 1.00); // US-1731 platform-P3-bench-3 leg-R
  addCyl(M.steel, 248.40, 2.80, -365.00, 0.30, 3.60); // US-1732 platform-P3-lamp-0 post
  H(addSphere(M.lampGlow, 248.40, 4.80, -365.00, 0.80, 0.80, 0.80)); // US-1733 platform-P3-lamp-0 globe
  addBox(M.steel, 248.40, 1.20, -365.00, 0.60, 0.50, 0.60); // US-1734 platform-P3-lamp-0 base
  addCyl(M.steel, 248.40, 2.80, -335.00, 0.30, 3.60); // US-1735 platform-P3-lamp-1 post
  H(addSphere(M.lampGlow, 248.40, 4.80, -335.00, 0.80, 0.80, 0.80)); // US-1736 platform-P3-lamp-1 globe
  addBox(M.steel, 248.40, 1.20, -335.00, 0.60, 0.50, 0.60); // US-1737 platform-P3-lamp-1 base
  addCyl(M.steel, 248.40, 2.80, -305.00, 0.30, 3.60); // US-1738 platform-P3-lamp-2 post
  H(addSphere(M.lampGlow, 248.40, 4.80, -305.00, 0.80, 0.80, 0.80)); // US-1739 platform-P3-lamp-2 globe
  addBox(M.steel, 248.40, 1.20, -305.00, 0.60, 0.50, 0.60); // US-1740 platform-P3-lamp-2 base
  addCyl(M.steel, 248.40, 2.80, -275.00, 0.30, 3.60); // US-1741 platform-P3-lamp-3 post
  H(addSphere(M.lampGlow, 248.40, 4.80, -275.00, 0.80, 0.80, 0.80)); // US-1742 platform-P3-lamp-3 globe
  addBox(M.steel, 248.40, 1.20, -275.00, 0.60, 0.50, 0.60); // US-1743 platform-P3-lamp-3 base
  if (DETAIL >= 1) {
  H(addBox(M.steel, 177.00, 6.70, -370.00, 15.00, 0.18, 0.18)); // US-1744 platform-P0-purlin-0 fine
  H(addBox(M.steel, 177.00, 6.70, -350.00, 15.00, 0.18, 0.18)); // US-1745 platform-P0-purlin-1 fine
  H(addBox(M.steel, 177.00, 6.70, -330.00, 15.00, 0.18, 0.18)); // US-1746 platform-P0-purlin-2 fine
  H(addBox(M.steel, 177.00, 6.70, -310.00, 15.00, 0.18, 0.18)); // US-1747 platform-P0-purlin-3 fine
  H(addBox(M.steel, 177.00, 6.70, -290.00, 15.00, 0.18, 0.18)); // US-1748 platform-P0-purlin-4 fine
  H(addBox(M.steel, 177.00, 6.70, -270.00, 15.00, 0.18, 0.18)); // US-1749 platform-P0-purlin-5 fine
  H(addBox(M.winGold, 175.50, 4.40, -349.88, 1.20, 1.20, 0.10)); // US-1750 platform-P0-sign-glyph-L-0
  H(addBox(M.winGold, 178.50, 4.40, -349.88, 1.20, 1.20, 0.10)); // US-1751 platform-P0-sign-glyph-R-0
  H(addBox(M.winGold, 175.50, 4.40, -319.88, 1.20, 1.20, 0.10)); // US-1752 platform-P0-sign-glyph-L-1
  H(addBox(M.winGold, 178.50, 4.40, -319.88, 1.20, 1.20, 0.10)); // US-1753 platform-P0-sign-glyph-R-1
  H(addBox(M.winGold, 175.50, 4.40, -289.88, 1.20, 1.20, 0.10)); // US-1754 platform-P0-sign-glyph-L-2
  H(addBox(M.winGold, 178.50, 4.40, -289.88, 1.20, 1.20, 0.10)); // US-1755 platform-P0-sign-glyph-R-2
  H(addBox(M.steel, 199.00, 6.70, -370.00, 15.00, 0.18, 0.18)); // US-1756 platform-P1-purlin-0 fine
  H(addBox(M.steel, 199.00, 6.70, -350.00, 15.00, 0.18, 0.18)); // US-1757 platform-P1-purlin-1 fine
  H(addBox(M.steel, 199.00, 6.70, -330.00, 15.00, 0.18, 0.18)); // US-1758 platform-P1-purlin-2 fine
  H(addBox(M.steel, 199.00, 6.70, -310.00, 15.00, 0.18, 0.18)); // US-1759 platform-P1-purlin-3 fine
  H(addBox(M.steel, 199.00, 6.70, -290.00, 15.00, 0.18, 0.18)); // US-1760 platform-P1-purlin-4 fine
  H(addBox(M.steel, 199.00, 6.70, -270.00, 15.00, 0.18, 0.18)); // US-1761 platform-P1-purlin-5 fine
  H(addBox(M.winGold, 197.50, 4.40, -349.88, 1.20, 1.20, 0.10)); // US-1762 platform-P1-sign-glyph-L-0
  H(addBox(M.winGold, 200.50, 4.40, -349.88, 1.20, 1.20, 0.10)); // US-1763 platform-P1-sign-glyph-R-0
  H(addBox(M.winGold, 197.50, 4.40, -319.88, 1.20, 1.20, 0.10)); // US-1764 platform-P1-sign-glyph-L-1
  H(addBox(M.winGold, 200.50, 4.40, -319.88, 1.20, 1.20, 0.10)); // US-1765 platform-P1-sign-glyph-R-1
  H(addBox(M.winGold, 197.50, 4.40, -289.88, 1.20, 1.20, 0.10)); // US-1766 platform-P1-sign-glyph-L-2
  H(addBox(M.winGold, 200.50, 4.40, -289.88, 1.20, 1.20, 0.10)); // US-1767 platform-P1-sign-glyph-R-2
  H(addBox(M.steel, 221.00, 6.70, -370.00, 15.00, 0.18, 0.18)); // US-1768 platform-P2-purlin-0 fine
  H(addBox(M.steel, 221.00, 6.70, -350.00, 15.00, 0.18, 0.18)); // US-1769 platform-P2-purlin-1 fine
  H(addBox(M.steel, 221.00, 6.70, -330.00, 15.00, 0.18, 0.18)); // US-1770 platform-P2-purlin-2 fine
  H(addBox(M.steel, 221.00, 6.70, -310.00, 15.00, 0.18, 0.18)); // US-1771 platform-P2-purlin-3 fine
  H(addBox(M.steel, 221.00, 6.70, -290.00, 15.00, 0.18, 0.18)); // US-1772 platform-P2-purlin-4 fine
  H(addBox(M.steel, 221.00, 6.70, -270.00, 15.00, 0.18, 0.18)); // US-1773 platform-P2-purlin-5 fine
  H(addBox(M.winGold, 219.50, 4.40, -349.88, 1.20, 1.20, 0.10)); // US-1774 platform-P2-sign-glyph-L-0
  H(addBox(M.winGold, 222.50, 4.40, -349.88, 1.20, 1.20, 0.10)); // US-1775 platform-P2-sign-glyph-R-0
  H(addBox(M.winGold, 219.50, 4.40, -319.88, 1.20, 1.20, 0.10)); // US-1776 platform-P2-sign-glyph-L-1
  H(addBox(M.winGold, 222.50, 4.40, -319.88, 1.20, 1.20, 0.10)); // US-1777 platform-P2-sign-glyph-R-1
  H(addBox(M.winGold, 219.50, 4.40, -289.88, 1.20, 1.20, 0.10)); // US-1778 platform-P2-sign-glyph-L-2
  H(addBox(M.winGold, 222.50, 4.40, -289.88, 1.20, 1.20, 0.10)); // US-1779 platform-P2-sign-glyph-R-2
  H(addBox(M.steel, 243.00, 6.70, -370.00, 15.00, 0.18, 0.18)); // US-1780 platform-P3-purlin-0 fine
  H(addBox(M.steel, 243.00, 6.70, -350.00, 15.00, 0.18, 0.18)); // US-1781 platform-P3-purlin-1 fine
  H(addBox(M.steel, 243.00, 6.70, -330.00, 15.00, 0.18, 0.18)); // US-1782 platform-P3-purlin-2 fine
  H(addBox(M.steel, 243.00, 6.70, -310.00, 15.00, 0.18, 0.18)); // US-1783 platform-P3-purlin-3 fine
  H(addBox(M.steel, 243.00, 6.70, -290.00, 15.00, 0.18, 0.18)); // US-1784 platform-P3-purlin-4 fine
  H(addBox(M.steel, 243.00, 6.70, -270.00, 15.00, 0.18, 0.18)); // US-1785 platform-P3-purlin-5 fine
  H(addBox(M.winGold, 241.50, 4.40, -349.88, 1.20, 1.20, 0.10)); // US-1786 platform-P3-sign-glyph-L-0
  H(addBox(M.winGold, 244.50, 4.40, -349.88, 1.20, 1.20, 0.10)); // US-1787 platform-P3-sign-glyph-R-0
  H(addBox(M.winGold, 241.50, 4.40, -319.88, 1.20, 1.20, 0.10)); // US-1788 platform-P3-sign-glyph-L-1
  H(addBox(M.winGold, 244.50, 4.40, -319.88, 1.20, 1.20, 0.10)); // US-1789 platform-P3-sign-glyph-R-1
  H(addBox(M.winGold, 241.50, 4.40, -289.88, 1.20, 1.20, 0.10)); // US-1790 platform-P3-sign-glyph-L-2
  H(addBox(M.winGold, 244.50, 4.40, -289.88, 1.20, 1.20, 0.10)); // US-1791 platform-P3-sign-glyph-R-2
  }
  stats.platforms = 4;

  // ================= D. MAG-RAIL GUIDEWAYS (2 elevated lines) ================
  addBox(M.concrete, 210.00, 7.60, -420.00, 340.00, 1.60, 7.00, 0, true, { kind: 'guideway' }); // US-1792 guideway-G0 box-girder
  addBox(M.steel, 210.00, 8.60, -420.00, 340.00, 0.30, 7.60); // US-1793 guideway-G0 deck-plate
  H(addBox(M.neonOrange, 210.00, 8.85, -422.20, 340.00, 0.18, 0.30)); // US-1794 guideway-G0 guidance-rail-W
  H(addBox(M.neonOrange, 210.00, 8.85, -417.80, 340.00, 0.18, 0.30)); // US-1795 guideway-G0 guidance-rail-E
  addBox(M.steel, 210.00, 8.70, -423.60, 340.00, 0.90, 0.25); // US-1796 guideway-G0 guardrail-W
  addBox(M.steel, 210.00, 8.70, -416.40, 340.00, 0.90, 0.25); // US-1797 guideway-G0 guardrail-E
  addBox(M.sidewalk, 210.00, 8.75, -414.80, 340.00, 0.20, 2.40); // US-1798 guideway-G0 walkway
  addBox(M.signalHousing, 210.00, 8.50, -425.00, 340.00, 0.60, 1.00); // US-1799 guideway-G0 cable-trough
  addBox(M.concrete, 52.50, 3.30, -420.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-1800 guideway-G0-pier-00 shaft
  addBox(M.concrete, 52.50, 6.90, -420.00, 4.60, 0.70, 9.00); // US-1801 guideway-G0-pier-00 crosshead
  addBox(M.concrete, 52.50, 0.40, -420.00, 5.00, 0.80, 6.00); // US-1802 guideway-G0-pier-00 footing
  addBox(M.marbleDark, 52.50, 7.35, -420.00, 4.80, 0.25, 9.20); // US-1803 guideway-G0-pier-00 bearing-trim
  addBox(M.concrete, 76.73, 3.30, -420.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-1804 guideway-G0-pier-01 shaft
  addBox(M.concrete, 76.73, 6.90, -420.00, 4.60, 0.70, 9.00); // US-1805 guideway-G0-pier-01 crosshead
  addBox(M.concrete, 76.73, 0.40, -420.00, 5.00, 0.80, 6.00); // US-1806 guideway-G0-pier-01 footing
  addBox(M.marbleDark, 76.73, 7.35, -420.00, 4.80, 0.25, 9.20); // US-1807 guideway-G0-pier-01 bearing-trim
  addBox(M.concrete, 100.96, 3.30, -420.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-1808 guideway-G0-pier-02 shaft
  addBox(M.concrete, 100.96, 6.90, -420.00, 4.60, 0.70, 9.00); // US-1809 guideway-G0-pier-02 crosshead
  addBox(M.concrete, 100.96, 0.40, -420.00, 5.00, 0.80, 6.00); // US-1810 guideway-G0-pier-02 footing
  addBox(M.marbleDark, 100.96, 7.35, -420.00, 4.80, 0.25, 9.20); // US-1811 guideway-G0-pier-02 bearing-trim
  addBox(M.concrete, 125.19, 3.30, -420.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-1812 guideway-G0-pier-03 shaft
  addBox(M.concrete, 125.19, 6.90, -420.00, 4.60, 0.70, 9.00); // US-1813 guideway-G0-pier-03 crosshead
  addBox(M.concrete, 125.19, 0.40, -420.00, 5.00, 0.80, 6.00); // US-1814 guideway-G0-pier-03 footing
  addBox(M.marbleDark, 125.19, 7.35, -420.00, 4.80, 0.25, 9.20); // US-1815 guideway-G0-pier-03 bearing-trim
  addBox(M.concrete, 149.42, 3.30, -420.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-1816 guideway-G0-pier-04 shaft
  addBox(M.concrete, 149.42, 6.90, -420.00, 4.60, 0.70, 9.00); // US-1817 guideway-G0-pier-04 crosshead
  addBox(M.concrete, 149.42, 0.40, -420.00, 5.00, 0.80, 6.00); // US-1818 guideway-G0-pier-04 footing
  addBox(M.marbleDark, 149.42, 7.35, -420.00, 4.80, 0.25, 9.20); // US-1819 guideway-G0-pier-04 bearing-trim
  addBox(M.concrete, 173.65, 3.30, -420.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-1820 guideway-G0-pier-05 shaft
  addBox(M.concrete, 173.65, 6.90, -420.00, 4.60, 0.70, 9.00); // US-1821 guideway-G0-pier-05 crosshead
  addBox(M.concrete, 173.65, 0.40, -420.00, 5.00, 0.80, 6.00); // US-1822 guideway-G0-pier-05 footing
  addBox(M.marbleDark, 173.65, 7.35, -420.00, 4.80, 0.25, 9.20); // US-1823 guideway-G0-pier-05 bearing-trim
  addBox(M.concrete, 197.88, 3.30, -420.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-1824 guideway-G0-pier-06 shaft
  addBox(M.concrete, 197.88, 6.90, -420.00, 4.60, 0.70, 9.00); // US-1825 guideway-G0-pier-06 crosshead
  addBox(M.concrete, 197.88, 0.40, -420.00, 5.00, 0.80, 6.00); // US-1826 guideway-G0-pier-06 footing
  addBox(M.marbleDark, 197.88, 7.35, -420.00, 4.80, 0.25, 9.20); // US-1827 guideway-G0-pier-06 bearing-trim
  addBox(M.concrete, 222.11, 3.30, -420.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-1828 guideway-G0-pier-07 shaft
  addBox(M.concrete, 222.11, 6.90, -420.00, 4.60, 0.70, 9.00); // US-1829 guideway-G0-pier-07 crosshead
  addBox(M.concrete, 222.11, 0.40, -420.00, 5.00, 0.80, 6.00); // US-1830 guideway-G0-pier-07 footing
  addBox(M.marbleDark, 222.11, 7.35, -420.00, 4.80, 0.25, 9.20); // US-1831 guideway-G0-pier-07 bearing-trim
  addBox(M.concrete, 246.34, 3.30, -420.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-1832 guideway-G0-pier-08 shaft
  addBox(M.concrete, 246.34, 6.90, -420.00, 4.60, 0.70, 9.00); // US-1833 guideway-G0-pier-08 crosshead
  addBox(M.concrete, 246.34, 0.40, -420.00, 5.00, 0.80, 6.00); // US-1834 guideway-G0-pier-08 footing
  addBox(M.marbleDark, 246.34, 7.35, -420.00, 4.80, 0.25, 9.20); // US-1835 guideway-G0-pier-08 bearing-trim
  addBox(M.concrete, 270.57, 3.30, -420.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-1836 guideway-G0-pier-09 shaft
  addBox(M.concrete, 270.57, 6.90, -420.00, 4.60, 0.70, 9.00); // US-1837 guideway-G0-pier-09 crosshead
  addBox(M.concrete, 270.57, 0.40, -420.00, 5.00, 0.80, 6.00); // US-1838 guideway-G0-pier-09 footing
  addBox(M.marbleDark, 270.57, 7.35, -420.00, 4.80, 0.25, 9.20); // US-1839 guideway-G0-pier-09 bearing-trim
  addBox(M.concrete, 294.80, 3.30, -420.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-1840 guideway-G0-pier-10 shaft
  addBox(M.concrete, 294.80, 6.90, -420.00, 4.60, 0.70, 9.00); // US-1841 guideway-G0-pier-10 crosshead
  addBox(M.concrete, 294.80, 0.40, -420.00, 5.00, 0.80, 6.00); // US-1842 guideway-G0-pier-10 footing
  addBox(M.marbleDark, 294.80, 7.35, -420.00, 4.80, 0.25, 9.20); // US-1843 guideway-G0-pier-10 bearing-trim
  addBox(M.concrete, 319.03, 3.30, -420.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-1844 guideway-G0-pier-11 shaft
  addBox(M.concrete, 319.03, 6.90, -420.00, 4.60, 0.70, 9.00); // US-1845 guideway-G0-pier-11 crosshead
  addBox(M.concrete, 319.03, 0.40, -420.00, 5.00, 0.80, 6.00); // US-1846 guideway-G0-pier-11 footing
  addBox(M.marbleDark, 319.03, 7.35, -420.00, 4.80, 0.25, 9.20); // US-1847 guideway-G0-pier-11 bearing-trim
  addBox(M.concrete, 343.26, 3.30, -420.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-1848 guideway-G0-pier-12 shaft
  addBox(M.concrete, 343.26, 6.90, -420.00, 4.60, 0.70, 9.00); // US-1849 guideway-G0-pier-12 crosshead
  addBox(M.concrete, 343.26, 0.40, -420.00, 5.00, 0.80, 6.00); // US-1850 guideway-G0-pier-12 footing
  addBox(M.marbleDark, 343.26, 7.35, -420.00, 4.80, 0.25, 9.20); // US-1851 guideway-G0-pier-12 bearing-trim
  addBox(M.concrete, 367.49, 3.30, -420.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-1852 guideway-G0-pier-13 shaft
  addBox(M.concrete, 367.49, 6.90, -420.00, 4.60, 0.70, 9.00); // US-1853 guideway-G0-pier-13 crosshead
  addBox(M.concrete, 367.49, 0.40, -420.00, 5.00, 0.80, 6.00); // US-1854 guideway-G0-pier-13 footing
  addBox(M.marbleDark, 367.49, 7.35, -420.00, 4.80, 0.25, 9.20); // US-1855 guideway-G0-pier-13 bearing-trim
  H(addBox(M.steel, 48.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1856 guideway-G0-railpost-W-00
  H(addBox(M.steel, 48.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1857 guideway-G0-railpost-E-00
  H(addBox(M.steel, 65.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1858 guideway-G0-railpost-W-01
  H(addBox(M.steel, 65.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1859 guideway-G0-railpost-E-01
  H(addBox(M.steel, 82.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1860 guideway-G0-railpost-W-02
  H(addBox(M.steel, 82.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1861 guideway-G0-railpost-E-02
  H(addBox(M.steel, 99.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1862 guideway-G0-railpost-W-03
  H(addBox(M.steel, 99.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1863 guideway-G0-railpost-E-03
  H(addBox(M.steel, 116.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1864 guideway-G0-railpost-W-04
  H(addBox(M.steel, 116.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1865 guideway-G0-railpost-E-04
  H(addBox(M.steel, 133.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1866 guideway-G0-railpost-W-05
  H(addBox(M.steel, 133.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1867 guideway-G0-railpost-E-05
  H(addBox(M.steel, 150.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1868 guideway-G0-railpost-W-06
  H(addBox(M.steel, 150.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1869 guideway-G0-railpost-E-06
  H(addBox(M.steel, 167.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1870 guideway-G0-railpost-W-07
  H(addBox(M.steel, 167.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1871 guideway-G0-railpost-E-07
  H(addBox(M.steel, 184.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1872 guideway-G0-railpost-W-08
  H(addBox(M.steel, 184.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1873 guideway-G0-railpost-E-08
  H(addBox(M.steel, 201.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1874 guideway-G0-railpost-W-09
  H(addBox(M.steel, 201.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1875 guideway-G0-railpost-E-09
  H(addBox(M.steel, 218.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1876 guideway-G0-railpost-W-10
  H(addBox(M.steel, 218.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1877 guideway-G0-railpost-E-10
  H(addBox(M.steel, 235.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1878 guideway-G0-railpost-W-11
  H(addBox(M.steel, 235.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1879 guideway-G0-railpost-E-11
  H(addBox(M.steel, 252.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1880 guideway-G0-railpost-W-12
  H(addBox(M.steel, 252.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1881 guideway-G0-railpost-E-12
  H(addBox(M.steel, 269.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1882 guideway-G0-railpost-W-13
  H(addBox(M.steel, 269.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1883 guideway-G0-railpost-E-13
  H(addBox(M.steel, 286.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1884 guideway-G0-railpost-W-14
  H(addBox(M.steel, 286.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1885 guideway-G0-railpost-E-14
  H(addBox(M.steel, 303.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1886 guideway-G0-railpost-W-15
  H(addBox(M.steel, 303.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1887 guideway-G0-railpost-E-15
  H(addBox(M.steel, 320.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1888 guideway-G0-railpost-W-16
  H(addBox(M.steel, 320.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1889 guideway-G0-railpost-E-16
  H(addBox(M.steel, 337.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1890 guideway-G0-railpost-W-17
  H(addBox(M.steel, 337.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1891 guideway-G0-railpost-E-17
  H(addBox(M.steel, 354.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1892 guideway-G0-railpost-W-18
  H(addBox(M.steel, 354.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1893 guideway-G0-railpost-E-18
  H(addBox(M.steel, 371.50, 9.30, -423.60, 0.25, 1.10, 0.25)); // US-1894 guideway-G0-railpost-W-19
  H(addBox(M.steel, 371.50, 9.30, -416.40, 0.25, 1.10, 0.25)); // US-1895 guideway-G0-railpost-E-19
  addBox(M.steel, 64.50, 11.00, -420.00, 0.70, 6.00, 0.70); // US-1896 guideway-G0-gantry-leg-W-0
  addBox(M.steel, 75.50, 11.00, -420.00, 0.70, 6.00, 0.70); // US-1897 guideway-G0-gantry-leg-E-0
  addBox(M.steel, 70.00, 14.20, -420.00, 12.40, 1.00, 1.00); // US-1898 guideway-G0-gantry-beam-0
  addBox(M.signalHousing, 67.25, 13.40, -420.00, 1.20, 1.20, 1.20); // US-1899 guideway-G0-signalhead-W-0
  addBox(M.signalHousing, 72.75, 13.40, -420.00, 1.20, 1.20, 1.20); // US-1900 guideway-G0-signalhead-E-0
  H(addBox(M.neonGreen, 67.25, 13.40, -419.35, 0.70, 0.70, 0.15)); // US-1901 guideway-G0-signal-aspect-W-0
  H(addBox(M.neonPink, 72.75, 13.40, -419.35, 0.70, 0.70, 0.15)); // US-1902 guideway-G0-signal-aspect-E-0
  addBox(M.steel, 120.50, 11.00, -420.00, 0.70, 6.00, 0.70); // US-1903 guideway-G0-gantry-leg-W-1
  addBox(M.steel, 131.50, 11.00, -420.00, 0.70, 6.00, 0.70); // US-1904 guideway-G0-gantry-leg-E-1
  addBox(M.steel, 126.00, 14.20, -420.00, 12.40, 1.00, 1.00); // US-1905 guideway-G0-gantry-beam-1
  addBox(M.signalHousing, 123.25, 13.40, -420.00, 1.20, 1.20, 1.20); // US-1906 guideway-G0-signalhead-W-1
  addBox(M.signalHousing, 128.75, 13.40, -420.00, 1.20, 1.20, 1.20); // US-1907 guideway-G0-signalhead-E-1
  H(addBox(M.neonGreen, 123.25, 13.40, -419.35, 0.70, 0.70, 0.15)); // US-1908 guideway-G0-signal-aspect-W-1
  H(addBox(M.neonPink, 128.75, 13.40, -419.35, 0.70, 0.70, 0.15)); // US-1909 guideway-G0-signal-aspect-E-1
  addBox(M.steel, 176.50, 11.00, -420.00, 0.70, 6.00, 0.70); // US-1910 guideway-G0-gantry-leg-W-2
  addBox(M.steel, 187.50, 11.00, -420.00, 0.70, 6.00, 0.70); // US-1911 guideway-G0-gantry-leg-E-2
  addBox(M.steel, 182.00, 14.20, -420.00, 12.40, 1.00, 1.00); // US-1912 guideway-G0-gantry-beam-2
  addBox(M.signalHousing, 179.25, 13.40, -420.00, 1.20, 1.20, 1.20); // US-1913 guideway-G0-signalhead-W-2
  addBox(M.signalHousing, 184.75, 13.40, -420.00, 1.20, 1.20, 1.20); // US-1914 guideway-G0-signalhead-E-2
  H(addBox(M.neonGreen, 179.25, 13.40, -419.35, 0.70, 0.70, 0.15)); // US-1915 guideway-G0-signal-aspect-W-2
  H(addBox(M.neonPink, 184.75, 13.40, -419.35, 0.70, 0.70, 0.15)); // US-1916 guideway-G0-signal-aspect-E-2
  addBox(M.steel, 232.50, 11.00, -420.00, 0.70, 6.00, 0.70); // US-1917 guideway-G0-gantry-leg-W-3
  addBox(M.steel, 243.50, 11.00, -420.00, 0.70, 6.00, 0.70); // US-1918 guideway-G0-gantry-leg-E-3
  addBox(M.steel, 238.00, 14.20, -420.00, 12.40, 1.00, 1.00); // US-1919 guideway-G0-gantry-beam-3
  addBox(M.signalHousing, 235.25, 13.40, -420.00, 1.20, 1.20, 1.20); // US-1920 guideway-G0-signalhead-W-3
  addBox(M.signalHousing, 240.75, 13.40, -420.00, 1.20, 1.20, 1.20); // US-1921 guideway-G0-signalhead-E-3
  H(addBox(M.neonGreen, 235.25, 13.40, -419.35, 0.70, 0.70, 0.15)); // US-1922 guideway-G0-signal-aspect-W-3
  H(addBox(M.neonPink, 240.75, 13.40, -419.35, 0.70, 0.70, 0.15)); // US-1923 guideway-G0-signal-aspect-E-3
  addBox(M.steel, 288.50, 11.00, -420.00, 0.70, 6.00, 0.70); // US-1924 guideway-G0-gantry-leg-W-4
  addBox(M.steel, 299.50, 11.00, -420.00, 0.70, 6.00, 0.70); // US-1925 guideway-G0-gantry-leg-E-4
  addBox(M.steel, 294.00, 14.20, -420.00, 12.40, 1.00, 1.00); // US-1926 guideway-G0-gantry-beam-4
  addBox(M.signalHousing, 291.25, 13.40, -420.00, 1.20, 1.20, 1.20); // US-1927 guideway-G0-signalhead-W-4
  addBox(M.signalHousing, 296.75, 13.40, -420.00, 1.20, 1.20, 1.20); // US-1928 guideway-G0-signalhead-E-4
  H(addBox(M.neonGreen, 291.25, 13.40, -419.35, 0.70, 0.70, 0.15)); // US-1929 guideway-G0-signal-aspect-W-4
  H(addBox(M.neonPink, 296.75, 13.40, -419.35, 0.70, 0.70, 0.15)); // US-1930 guideway-G0-signal-aspect-E-4
  addBox(M.steel, 344.50, 11.00, -420.00, 0.70, 6.00, 0.70); // US-1931 guideway-G0-gantry-leg-W-5
  addBox(M.steel, 355.50, 11.00, -420.00, 0.70, 6.00, 0.70); // US-1932 guideway-G0-gantry-leg-E-5
  addBox(M.steel, 350.00, 14.20, -420.00, 12.40, 1.00, 1.00); // US-1933 guideway-G0-gantry-beam-5
  addBox(M.signalHousing, 347.25, 13.40, -420.00, 1.20, 1.20, 1.20); // US-1934 guideway-G0-signalhead-W-5
  addBox(M.signalHousing, 352.75, 13.40, -420.00, 1.20, 1.20, 1.20); // US-1935 guideway-G0-signalhead-E-5
  H(addBox(M.neonGreen, 347.25, 13.40, -419.35, 0.70, 0.70, 0.15)); // US-1936 guideway-G0-signal-aspect-W-5
  H(addBox(M.neonPink, 352.75, 13.40, -419.35, 0.70, 0.70, 0.15)); // US-1937 guideway-G0-signal-aspect-E-5
  addBox(M.concrete, 60.00, 0.60, -411.40, 1.60, 1.20, 0.80); // US-1938 guideway-G0-kmmarker-00 plinth
  H(addBox(M.holoBlue, 60.00, 1.80, -411.40, 1.80, 1.40, 0.20)); // US-1939 guideway-G0-kmmarker-00 panel
  H(addBox(M.steel, 60.00, 2.65, -411.40, 2.00, 0.20, 0.25)); // US-1940 guideway-G0-kmmarker-00 cap
  addBox(M.concrete, 93.00, 0.60, -411.40, 1.60, 1.20, 0.80); // US-1941 guideway-G0-kmmarker-01 plinth
  H(addBox(M.holoBlue, 93.00, 1.80, -411.40, 1.80, 1.40, 0.20)); // US-1942 guideway-G0-kmmarker-01 panel
  H(addBox(M.steel, 93.00, 2.65, -411.40, 2.00, 0.20, 0.25)); // US-1943 guideway-G0-kmmarker-01 cap
  addBox(M.concrete, 126.00, 0.60, -411.40, 1.60, 1.20, 0.80); // US-1944 guideway-G0-kmmarker-02 plinth
  H(addBox(M.holoBlue, 126.00, 1.80, -411.40, 1.80, 1.40, 0.20)); // US-1945 guideway-G0-kmmarker-02 panel
  H(addBox(M.steel, 126.00, 2.65, -411.40, 2.00, 0.20, 0.25)); // US-1946 guideway-G0-kmmarker-02 cap
  addBox(M.concrete, 159.00, 0.60, -411.40, 1.60, 1.20, 0.80); // US-1947 guideway-G0-kmmarker-03 plinth
  H(addBox(M.holoBlue, 159.00, 1.80, -411.40, 1.80, 1.40, 0.20)); // US-1948 guideway-G0-kmmarker-03 panel
  H(addBox(M.steel, 159.00, 2.65, -411.40, 2.00, 0.20, 0.25)); // US-1949 guideway-G0-kmmarker-03 cap
  addBox(M.concrete, 192.00, 0.60, -411.40, 1.60, 1.20, 0.80); // US-1950 guideway-G0-kmmarker-04 plinth
  H(addBox(M.holoBlue, 192.00, 1.80, -411.40, 1.80, 1.40, 0.20)); // US-1951 guideway-G0-kmmarker-04 panel
  H(addBox(M.steel, 192.00, 2.65, -411.40, 2.00, 0.20, 0.25)); // US-1952 guideway-G0-kmmarker-04 cap
  addBox(M.concrete, 225.00, 0.60, -411.40, 1.60, 1.20, 0.80); // US-1953 guideway-G0-kmmarker-05 plinth
  H(addBox(M.holoBlue, 225.00, 1.80, -411.40, 1.80, 1.40, 0.20)); // US-1954 guideway-G0-kmmarker-05 panel
  H(addBox(M.steel, 225.00, 2.65, -411.40, 2.00, 0.20, 0.25)); // US-1955 guideway-G0-kmmarker-05 cap
  addBox(M.concrete, 258.00, 0.60, -411.40, 1.60, 1.20, 0.80); // US-1956 guideway-G0-kmmarker-06 plinth
  H(addBox(M.holoBlue, 258.00, 1.80, -411.40, 1.80, 1.40, 0.20)); // US-1957 guideway-G0-kmmarker-06 panel
  H(addBox(M.steel, 258.00, 2.65, -411.40, 2.00, 0.20, 0.25)); // US-1958 guideway-G0-kmmarker-06 cap
  addBox(M.concrete, 291.00, 0.60, -411.40, 1.60, 1.20, 0.80); // US-1959 guideway-G0-kmmarker-07 plinth
  H(addBox(M.holoBlue, 291.00, 1.80, -411.40, 1.80, 1.40, 0.20)); // US-1960 guideway-G0-kmmarker-07 panel
  H(addBox(M.steel, 291.00, 2.65, -411.40, 2.00, 0.20, 0.25)); // US-1961 guideway-G0-kmmarker-07 cap
  addBox(M.concrete, 324.00, 0.60, -411.40, 1.60, 1.20, 0.80); // US-1962 guideway-G0-kmmarker-08 plinth
  H(addBox(M.holoBlue, 324.00, 1.80, -411.40, 1.80, 1.40, 0.20)); // US-1963 guideway-G0-kmmarker-08 panel
  H(addBox(M.steel, 324.00, 2.65, -411.40, 2.00, 0.20, 0.25)); // US-1964 guideway-G0-kmmarker-08 cap
  addBox(M.concrete, 357.00, 0.60, -411.40, 1.60, 1.20, 0.80); // US-1965 guideway-G0-kmmarker-09 plinth
  H(addBox(M.holoBlue, 357.00, 1.80, -411.40, 1.80, 1.40, 0.20)); // US-1966 guideway-G0-kmmarker-09 panel
  H(addBox(M.steel, 357.00, 2.65, -411.40, 2.00, 0.20, 0.25)); // US-1967 guideway-G0-kmmarker-09 cap
  H(addBox(M.steel, 48.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1968 guideway-G0-fencepost-00
  H(addBox(M.steel, 65.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1969 guideway-G0-fencepost-01
  H(addBox(M.steel, 82.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1970 guideway-G0-fencepost-02
  H(addBox(M.steel, 99.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1971 guideway-G0-fencepost-03
  H(addBox(M.steel, 116.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1972 guideway-G0-fencepost-04
  H(addBox(M.steel, 133.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1973 guideway-G0-fencepost-05
  H(addBox(M.steel, 150.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1974 guideway-G0-fencepost-06
  H(addBox(M.steel, 167.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1975 guideway-G0-fencepost-07
  H(addBox(M.steel, 184.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1976 guideway-G0-fencepost-08
  H(addBox(M.steel, 201.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1977 guideway-G0-fencepost-09
  H(addBox(M.steel, 218.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1978 guideway-G0-fencepost-10
  H(addBox(M.steel, 235.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1979 guideway-G0-fencepost-11
  H(addBox(M.steel, 252.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1980 guideway-G0-fencepost-12
  H(addBox(M.steel, 269.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1981 guideway-G0-fencepost-13
  H(addBox(M.steel, 286.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1982 guideway-G0-fencepost-14
  H(addBox(M.steel, 303.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1983 guideway-G0-fencepost-15
  H(addBox(M.steel, 320.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1984 guideway-G0-fencepost-16
  H(addBox(M.steel, 337.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1985 guideway-G0-fencepost-17
  H(addBox(M.steel, 354.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1986 guideway-G0-fencepost-18
  H(addBox(M.steel, 371.50, 9.60, -413.40, 0.18, 0.90, 0.18)); // US-1987 guideway-G0-fencepost-19
  H(addBox(M.steel, 210.00, 10.05, -413.40, 340.00, 0.12, 0.12)); // US-1988 guideway-G0 fence-wire-top
  H(addBox(M.steel, 210.00, 9.60, -413.40, 340.00, 0.10, 0.10)); // US-1989 guideway-G0 fence-wire-mid
  addBox(M.signalHousing, 90.00, 1.40, -427.40, 3.00, 2.80, 2.00, 0, true, { kind: 'powercab' }); // US-1990 guideway-G0-powercab-0
  H(addBox(M.neonCyan, 90.00, 2.95, -426.35, 2.60, 0.30, 0.15)); // US-1991 guideway-G0-powercab-0 status-strip
  addBox(M.steel, 90.00, 3.00, -427.40, 3.40, 0.25, 2.40); // US-1992 guideway-G0-powercab-0 rainhood
  addBox(M.signalHousing, 170.00, 1.40, -427.40, 3.00, 2.80, 2.00, 0, true, { kind: 'powercab' }); // US-1993 guideway-G0-powercab-1
  H(addBox(M.neonCyan, 170.00, 2.95, -426.35, 2.60, 0.30, 0.15)); // US-1994 guideway-G0-powercab-1 status-strip
  addBox(M.steel, 170.00, 3.00, -427.40, 3.40, 0.25, 2.40); // US-1995 guideway-G0-powercab-1 rainhood
  addBox(M.signalHousing, 250.00, 1.40, -427.40, 3.00, 2.80, 2.00, 0, true, { kind: 'powercab' }); // US-1996 guideway-G0-powercab-2
  H(addBox(M.neonCyan, 250.00, 2.95, -426.35, 2.60, 0.30, 0.15)); // US-1997 guideway-G0-powercab-2 status-strip
  addBox(M.steel, 250.00, 3.00, -427.40, 3.40, 0.25, 2.40); // US-1998 guideway-G0-powercab-2 rainhood
  addBox(M.signalHousing, 330.00, 1.40, -427.40, 3.00, 2.80, 2.00, 0, true, { kind: 'powercab' }); // US-1999 guideway-G0-powercab-3
  H(addBox(M.neonCyan, 330.00, 2.95, -426.35, 2.60, 0.30, 0.15)); // US-2000 guideway-G0-powercab-3 status-strip
  addBox(M.steel, 330.00, 3.00, -427.40, 3.40, 0.25, 2.40); // US-2001 guideway-G0-powercab-3 rainhood
  addBox(M.concrete, 210.00, 7.60, -438.00, 340.00, 1.60, 7.00, 0, true, { kind: 'guideway' }); // US-2002 guideway-G1 box-girder
  addBox(M.steel, 210.00, 8.60, -438.00, 340.00, 0.30, 7.60); // US-2003 guideway-G1 deck-plate
  H(addBox(M.neonOrange, 210.00, 8.85, -440.20, 340.00, 0.18, 0.30)); // US-2004 guideway-G1 guidance-rail-W
  H(addBox(M.neonOrange, 210.00, 8.85, -435.80, 340.00, 0.18, 0.30)); // US-2005 guideway-G1 guidance-rail-E
  addBox(M.steel, 210.00, 8.70, -441.60, 340.00, 0.90, 0.25); // US-2006 guideway-G1 guardrail-W
  addBox(M.steel, 210.00, 8.70, -434.40, 340.00, 0.90, 0.25); // US-2007 guideway-G1 guardrail-E
  addBox(M.sidewalk, 210.00, 8.75, -432.80, 340.00, 0.20, 2.40); // US-2008 guideway-G1 walkway
  addBox(M.signalHousing, 210.00, 8.50, -443.00, 340.00, 0.60, 1.00); // US-2009 guideway-G1 cable-trough
  addBox(M.concrete, 52.50, 3.30, -438.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-2010 guideway-G1-pier-00 shaft
  addBox(M.concrete, 52.50, 6.90, -438.00, 4.60, 0.70, 9.00); // US-2011 guideway-G1-pier-00 crosshead
  addBox(M.concrete, 52.50, 0.40, -438.00, 5.00, 0.80, 6.00); // US-2012 guideway-G1-pier-00 footing
  addBox(M.marbleDark, 52.50, 7.35, -438.00, 4.80, 0.25, 9.20); // US-2013 guideway-G1-pier-00 bearing-trim
  addBox(M.concrete, 76.73, 3.30, -438.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-2014 guideway-G1-pier-01 shaft
  addBox(M.concrete, 76.73, 6.90, -438.00, 4.60, 0.70, 9.00); // US-2015 guideway-G1-pier-01 crosshead
  addBox(M.concrete, 76.73, 0.40, -438.00, 5.00, 0.80, 6.00); // US-2016 guideway-G1-pier-01 footing
  addBox(M.marbleDark, 76.73, 7.35, -438.00, 4.80, 0.25, 9.20); // US-2017 guideway-G1-pier-01 bearing-trim
  addBox(M.concrete, 100.96, 3.30, -438.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-2018 guideway-G1-pier-02 shaft
  addBox(M.concrete, 100.96, 6.90, -438.00, 4.60, 0.70, 9.00); // US-2019 guideway-G1-pier-02 crosshead
  addBox(M.concrete, 100.96, 0.40, -438.00, 5.00, 0.80, 6.00); // US-2020 guideway-G1-pier-02 footing
  addBox(M.marbleDark, 100.96, 7.35, -438.00, 4.80, 0.25, 9.20); // US-2021 guideway-G1-pier-02 bearing-trim
  addBox(M.concrete, 125.19, 3.30, -438.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-2022 guideway-G1-pier-03 shaft
  addBox(M.concrete, 125.19, 6.90, -438.00, 4.60, 0.70, 9.00); // US-2023 guideway-G1-pier-03 crosshead
  addBox(M.concrete, 125.19, 0.40, -438.00, 5.00, 0.80, 6.00); // US-2024 guideway-G1-pier-03 footing
  addBox(M.marbleDark, 125.19, 7.35, -438.00, 4.80, 0.25, 9.20); // US-2025 guideway-G1-pier-03 bearing-trim
  addBox(M.concrete, 149.42, 3.30, -438.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-2026 guideway-G1-pier-04 shaft
  addBox(M.concrete, 149.42, 6.90, -438.00, 4.60, 0.70, 9.00); // US-2027 guideway-G1-pier-04 crosshead
  addBox(M.concrete, 149.42, 0.40, -438.00, 5.00, 0.80, 6.00); // US-2028 guideway-G1-pier-04 footing
  addBox(M.marbleDark, 149.42, 7.35, -438.00, 4.80, 0.25, 9.20); // US-2029 guideway-G1-pier-04 bearing-trim
  addBox(M.concrete, 173.65, 3.30, -438.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-2030 guideway-G1-pier-05 shaft
  addBox(M.concrete, 173.65, 6.90, -438.00, 4.60, 0.70, 9.00); // US-2031 guideway-G1-pier-05 crosshead
  addBox(M.concrete, 173.65, 0.40, -438.00, 5.00, 0.80, 6.00); // US-2032 guideway-G1-pier-05 footing
  addBox(M.marbleDark, 173.65, 7.35, -438.00, 4.80, 0.25, 9.20); // US-2033 guideway-G1-pier-05 bearing-trim
  addBox(M.concrete, 197.88, 3.30, -438.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-2034 guideway-G1-pier-06 shaft
  addBox(M.concrete, 197.88, 6.90, -438.00, 4.60, 0.70, 9.00); // US-2035 guideway-G1-pier-06 crosshead
  addBox(M.concrete, 197.88, 0.40, -438.00, 5.00, 0.80, 6.00); // US-2036 guideway-G1-pier-06 footing
  addBox(M.marbleDark, 197.88, 7.35, -438.00, 4.80, 0.25, 9.20); // US-2037 guideway-G1-pier-06 bearing-trim
  addBox(M.concrete, 222.11, 3.30, -438.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-2038 guideway-G1-pier-07 shaft
  addBox(M.concrete, 222.11, 6.90, -438.00, 4.60, 0.70, 9.00); // US-2039 guideway-G1-pier-07 crosshead
  addBox(M.concrete, 222.11, 0.40, -438.00, 5.00, 0.80, 6.00); // US-2040 guideway-G1-pier-07 footing
  addBox(M.marbleDark, 222.11, 7.35, -438.00, 4.80, 0.25, 9.20); // US-2041 guideway-G1-pier-07 bearing-trim
  addBox(M.concrete, 246.34, 3.30, -438.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-2042 guideway-G1-pier-08 shaft
  addBox(M.concrete, 246.34, 6.90, -438.00, 4.60, 0.70, 9.00); // US-2043 guideway-G1-pier-08 crosshead
  addBox(M.concrete, 246.34, 0.40, -438.00, 5.00, 0.80, 6.00); // US-2044 guideway-G1-pier-08 footing
  addBox(M.marbleDark, 246.34, 7.35, -438.00, 4.80, 0.25, 9.20); // US-2045 guideway-G1-pier-08 bearing-trim
  addBox(M.concrete, 270.57, 3.30, -438.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-2046 guideway-G1-pier-09 shaft
  addBox(M.concrete, 270.57, 6.90, -438.00, 4.60, 0.70, 9.00); // US-2047 guideway-G1-pier-09 crosshead
  addBox(M.concrete, 270.57, 0.40, -438.00, 5.00, 0.80, 6.00); // US-2048 guideway-G1-pier-09 footing
  addBox(M.marbleDark, 270.57, 7.35, -438.00, 4.80, 0.25, 9.20); // US-2049 guideway-G1-pier-09 bearing-trim
  addBox(M.concrete, 294.80, 3.30, -438.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-2050 guideway-G1-pier-10 shaft
  addBox(M.concrete, 294.80, 6.90, -438.00, 4.60, 0.70, 9.00); // US-2051 guideway-G1-pier-10 crosshead
  addBox(M.concrete, 294.80, 0.40, -438.00, 5.00, 0.80, 6.00); // US-2052 guideway-G1-pier-10 footing
  addBox(M.marbleDark, 294.80, 7.35, -438.00, 4.80, 0.25, 9.20); // US-2053 guideway-G1-pier-10 bearing-trim
  addBox(M.concrete, 319.03, 3.30, -438.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-2054 guideway-G1-pier-11 shaft
  addBox(M.concrete, 319.03, 6.90, -438.00, 4.60, 0.70, 9.00); // US-2055 guideway-G1-pier-11 crosshead
  addBox(M.concrete, 319.03, 0.40, -438.00, 5.00, 0.80, 6.00); // US-2056 guideway-G1-pier-11 footing
  addBox(M.marbleDark, 319.03, 7.35, -438.00, 4.80, 0.25, 9.20); // US-2057 guideway-G1-pier-11 bearing-trim
  addBox(M.concrete, 343.26, 3.30, -438.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-2058 guideway-G1-pier-12 shaft
  addBox(M.concrete, 343.26, 6.90, -438.00, 4.60, 0.70, 9.00); // US-2059 guideway-G1-pier-12 crosshead
  addBox(M.concrete, 343.26, 0.40, -438.00, 5.00, 0.80, 6.00); // US-2060 guideway-G1-pier-12 footing
  addBox(M.marbleDark, 343.26, 7.35, -438.00, 4.80, 0.25, 9.20); // US-2061 guideway-G1-pier-12 bearing-trim
  addBox(M.concrete, 367.49, 3.30, -438.00, 3.20, 6.60, 4.20, 0, true, { kind: 'pier' }); // US-2062 guideway-G1-pier-13 shaft
  addBox(M.concrete, 367.49, 6.90, -438.00, 4.60, 0.70, 9.00); // US-2063 guideway-G1-pier-13 crosshead
  addBox(M.concrete, 367.49, 0.40, -438.00, 5.00, 0.80, 6.00); // US-2064 guideway-G1-pier-13 footing
  addBox(M.marbleDark, 367.49, 7.35, -438.00, 4.80, 0.25, 9.20); // US-2065 guideway-G1-pier-13 bearing-trim
  H(addBox(M.steel, 48.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2066 guideway-G1-railpost-W-00
  H(addBox(M.steel, 48.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2067 guideway-G1-railpost-E-00
  H(addBox(M.steel, 65.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2068 guideway-G1-railpost-W-01
  H(addBox(M.steel, 65.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2069 guideway-G1-railpost-E-01
  H(addBox(M.steel, 82.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2070 guideway-G1-railpost-W-02
  H(addBox(M.steel, 82.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2071 guideway-G1-railpost-E-02
  H(addBox(M.steel, 99.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2072 guideway-G1-railpost-W-03
  H(addBox(M.steel, 99.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2073 guideway-G1-railpost-E-03
  H(addBox(M.steel, 116.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2074 guideway-G1-railpost-W-04
  H(addBox(M.steel, 116.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2075 guideway-G1-railpost-E-04
  H(addBox(M.steel, 133.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2076 guideway-G1-railpost-W-05
  H(addBox(M.steel, 133.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2077 guideway-G1-railpost-E-05
  H(addBox(M.steel, 150.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2078 guideway-G1-railpost-W-06
  H(addBox(M.steel, 150.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2079 guideway-G1-railpost-E-06
  H(addBox(M.steel, 167.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2080 guideway-G1-railpost-W-07
  H(addBox(M.steel, 167.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2081 guideway-G1-railpost-E-07
  H(addBox(M.steel, 184.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2082 guideway-G1-railpost-W-08
  H(addBox(M.steel, 184.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2083 guideway-G1-railpost-E-08
  H(addBox(M.steel, 201.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2084 guideway-G1-railpost-W-09
  H(addBox(M.steel, 201.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2085 guideway-G1-railpost-E-09
  H(addBox(M.steel, 218.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2086 guideway-G1-railpost-W-10
  H(addBox(M.steel, 218.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2087 guideway-G1-railpost-E-10
  H(addBox(M.steel, 235.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2088 guideway-G1-railpost-W-11
  H(addBox(M.steel, 235.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2089 guideway-G1-railpost-E-11
  H(addBox(M.steel, 252.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2090 guideway-G1-railpost-W-12
  H(addBox(M.steel, 252.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2091 guideway-G1-railpost-E-12
  H(addBox(M.steel, 269.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2092 guideway-G1-railpost-W-13
  H(addBox(M.steel, 269.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2093 guideway-G1-railpost-E-13
  H(addBox(M.steel, 286.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2094 guideway-G1-railpost-W-14
  H(addBox(M.steel, 286.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2095 guideway-G1-railpost-E-14
  H(addBox(M.steel, 303.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2096 guideway-G1-railpost-W-15
  H(addBox(M.steel, 303.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2097 guideway-G1-railpost-E-15
  H(addBox(M.steel, 320.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2098 guideway-G1-railpost-W-16
  H(addBox(M.steel, 320.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2099 guideway-G1-railpost-E-16
  H(addBox(M.steel, 337.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2100 guideway-G1-railpost-W-17
  H(addBox(M.steel, 337.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2101 guideway-G1-railpost-E-17
  H(addBox(M.steel, 354.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2102 guideway-G1-railpost-W-18
  H(addBox(M.steel, 354.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2103 guideway-G1-railpost-E-18
  H(addBox(M.steel, 371.50, 9.30, -441.60, 0.25, 1.10, 0.25)); // US-2104 guideway-G1-railpost-W-19
  H(addBox(M.steel, 371.50, 9.30, -434.40, 0.25, 1.10, 0.25)); // US-2105 guideway-G1-railpost-E-19
  addBox(M.steel, 64.50, 11.00, -438.00, 0.70, 6.00, 0.70); // US-2106 guideway-G1-gantry-leg-W-0
  addBox(M.steel, 75.50, 11.00, -438.00, 0.70, 6.00, 0.70); // US-2107 guideway-G1-gantry-leg-E-0
  addBox(M.steel, 70.00, 14.20, -438.00, 12.40, 1.00, 1.00); // US-2108 guideway-G1-gantry-beam-0
  addBox(M.signalHousing, 67.25, 13.40, -438.00, 1.20, 1.20, 1.20); // US-2109 guideway-G1-signalhead-W-0
  addBox(M.signalHousing, 72.75, 13.40, -438.00, 1.20, 1.20, 1.20); // US-2110 guideway-G1-signalhead-E-0
  H(addBox(M.neonGreen, 67.25, 13.40, -437.35, 0.70, 0.70, 0.15)); // US-2111 guideway-G1-signal-aspect-W-0
  H(addBox(M.neonPink, 72.75, 13.40, -437.35, 0.70, 0.70, 0.15)); // US-2112 guideway-G1-signal-aspect-E-0
  addBox(M.steel, 120.50, 11.00, -438.00, 0.70, 6.00, 0.70); // US-2113 guideway-G1-gantry-leg-W-1
  addBox(M.steel, 131.50, 11.00, -438.00, 0.70, 6.00, 0.70); // US-2114 guideway-G1-gantry-leg-E-1
  addBox(M.steel, 126.00, 14.20, -438.00, 12.40, 1.00, 1.00); // US-2115 guideway-G1-gantry-beam-1
  addBox(M.signalHousing, 123.25, 13.40, -438.00, 1.20, 1.20, 1.20); // US-2116 guideway-G1-signalhead-W-1
  addBox(M.signalHousing, 128.75, 13.40, -438.00, 1.20, 1.20, 1.20); // US-2117 guideway-G1-signalhead-E-1
  H(addBox(M.neonGreen, 123.25, 13.40, -437.35, 0.70, 0.70, 0.15)); // US-2118 guideway-G1-signal-aspect-W-1
  H(addBox(M.neonPink, 128.75, 13.40, -437.35, 0.70, 0.70, 0.15)); // US-2119 guideway-G1-signal-aspect-E-1
  addBox(M.steel, 176.50, 11.00, -438.00, 0.70, 6.00, 0.70); // US-2120 guideway-G1-gantry-leg-W-2
  addBox(M.steel, 187.50, 11.00, -438.00, 0.70, 6.00, 0.70); // US-2121 guideway-G1-gantry-leg-E-2
  addBox(M.steel, 182.00, 14.20, -438.00, 12.40, 1.00, 1.00); // US-2122 guideway-G1-gantry-beam-2
  addBox(M.signalHousing, 179.25, 13.40, -438.00, 1.20, 1.20, 1.20); // US-2123 guideway-G1-signalhead-W-2
  addBox(M.signalHousing, 184.75, 13.40, -438.00, 1.20, 1.20, 1.20); // US-2124 guideway-G1-signalhead-E-2
  H(addBox(M.neonGreen, 179.25, 13.40, -437.35, 0.70, 0.70, 0.15)); // US-2125 guideway-G1-signal-aspect-W-2
  H(addBox(M.neonPink, 184.75, 13.40, -437.35, 0.70, 0.70, 0.15)); // US-2126 guideway-G1-signal-aspect-E-2
  addBox(M.steel, 232.50, 11.00, -438.00, 0.70, 6.00, 0.70); // US-2127 guideway-G1-gantry-leg-W-3
  addBox(M.steel, 243.50, 11.00, -438.00, 0.70, 6.00, 0.70); // US-2128 guideway-G1-gantry-leg-E-3
  addBox(M.steel, 238.00, 14.20, -438.00, 12.40, 1.00, 1.00); // US-2129 guideway-G1-gantry-beam-3
  addBox(M.signalHousing, 235.25, 13.40, -438.00, 1.20, 1.20, 1.20); // US-2130 guideway-G1-signalhead-W-3
  addBox(M.signalHousing, 240.75, 13.40, -438.00, 1.20, 1.20, 1.20); // US-2131 guideway-G1-signalhead-E-3
  H(addBox(M.neonGreen, 235.25, 13.40, -437.35, 0.70, 0.70, 0.15)); // US-2132 guideway-G1-signal-aspect-W-3
  H(addBox(M.neonPink, 240.75, 13.40, -437.35, 0.70, 0.70, 0.15)); // US-2133 guideway-G1-signal-aspect-E-3
  addBox(M.steel, 288.50, 11.00, -438.00, 0.70, 6.00, 0.70); // US-2134 guideway-G1-gantry-leg-W-4
  addBox(M.steel, 299.50, 11.00, -438.00, 0.70, 6.00, 0.70); // US-2135 guideway-G1-gantry-leg-E-4
  addBox(M.steel, 294.00, 14.20, -438.00, 12.40, 1.00, 1.00); // US-2136 guideway-G1-gantry-beam-4
  addBox(M.signalHousing, 291.25, 13.40, -438.00, 1.20, 1.20, 1.20); // US-2137 guideway-G1-signalhead-W-4
  addBox(M.signalHousing, 296.75, 13.40, -438.00, 1.20, 1.20, 1.20); // US-2138 guideway-G1-signalhead-E-4
  H(addBox(M.neonGreen, 291.25, 13.40, -437.35, 0.70, 0.70, 0.15)); // US-2139 guideway-G1-signal-aspect-W-4
  H(addBox(M.neonPink, 296.75, 13.40, -437.35, 0.70, 0.70, 0.15)); // US-2140 guideway-G1-signal-aspect-E-4
  addBox(M.steel, 344.50, 11.00, -438.00, 0.70, 6.00, 0.70); // US-2141 guideway-G1-gantry-leg-W-5
  addBox(M.steel, 355.50, 11.00, -438.00, 0.70, 6.00, 0.70); // US-2142 guideway-G1-gantry-leg-E-5
  addBox(M.steel, 350.00, 14.20, -438.00, 12.40, 1.00, 1.00); // US-2143 guideway-G1-gantry-beam-5
  addBox(M.signalHousing, 347.25, 13.40, -438.00, 1.20, 1.20, 1.20); // US-2144 guideway-G1-signalhead-W-5
  addBox(M.signalHousing, 352.75, 13.40, -438.00, 1.20, 1.20, 1.20); // US-2145 guideway-G1-signalhead-E-5
  H(addBox(M.neonGreen, 347.25, 13.40, -437.35, 0.70, 0.70, 0.15)); // US-2146 guideway-G1-signal-aspect-W-5
  H(addBox(M.neonPink, 352.75, 13.40, -437.35, 0.70, 0.70, 0.15)); // US-2147 guideway-G1-signal-aspect-E-5
  addBox(M.concrete, 60.00, 0.60, -429.40, 1.60, 1.20, 0.80); // US-2148 guideway-G1-kmmarker-00 plinth
  H(addBox(M.holoBlue, 60.00, 1.80, -429.40, 1.80, 1.40, 0.20)); // US-2149 guideway-G1-kmmarker-00 panel
  H(addBox(M.steel, 60.00, 2.65, -429.40, 2.00, 0.20, 0.25)); // US-2150 guideway-G1-kmmarker-00 cap
  addBox(M.concrete, 93.00, 0.60, -429.40, 1.60, 1.20, 0.80); // US-2151 guideway-G1-kmmarker-01 plinth
  H(addBox(M.holoBlue, 93.00, 1.80, -429.40, 1.80, 1.40, 0.20)); // US-2152 guideway-G1-kmmarker-01 panel
  H(addBox(M.steel, 93.00, 2.65, -429.40, 2.00, 0.20, 0.25)); // US-2153 guideway-G1-kmmarker-01 cap
  addBox(M.concrete, 126.00, 0.60, -429.40, 1.60, 1.20, 0.80); // US-2154 guideway-G1-kmmarker-02 plinth
  H(addBox(M.holoBlue, 126.00, 1.80, -429.40, 1.80, 1.40, 0.20)); // US-2155 guideway-G1-kmmarker-02 panel
  H(addBox(M.steel, 126.00, 2.65, -429.40, 2.00, 0.20, 0.25)); // US-2156 guideway-G1-kmmarker-02 cap
  addBox(M.concrete, 159.00, 0.60, -429.40, 1.60, 1.20, 0.80); // US-2157 guideway-G1-kmmarker-03 plinth
  H(addBox(M.holoBlue, 159.00, 1.80, -429.40, 1.80, 1.40, 0.20)); // US-2158 guideway-G1-kmmarker-03 panel
  H(addBox(M.steel, 159.00, 2.65, -429.40, 2.00, 0.20, 0.25)); // US-2159 guideway-G1-kmmarker-03 cap
  addBox(M.concrete, 192.00, 0.60, -429.40, 1.60, 1.20, 0.80); // US-2160 guideway-G1-kmmarker-04 plinth
  H(addBox(M.holoBlue, 192.00, 1.80, -429.40, 1.80, 1.40, 0.20)); // US-2161 guideway-G1-kmmarker-04 panel
  H(addBox(M.steel, 192.00, 2.65, -429.40, 2.00, 0.20, 0.25)); // US-2162 guideway-G1-kmmarker-04 cap
  addBox(M.concrete, 225.00, 0.60, -429.40, 1.60, 1.20, 0.80); // US-2163 guideway-G1-kmmarker-05 plinth
  H(addBox(M.holoBlue, 225.00, 1.80, -429.40, 1.80, 1.40, 0.20)); // US-2164 guideway-G1-kmmarker-05 panel
  H(addBox(M.steel, 225.00, 2.65, -429.40, 2.00, 0.20, 0.25)); // US-2165 guideway-G1-kmmarker-05 cap
  addBox(M.concrete, 258.00, 0.60, -429.40, 1.60, 1.20, 0.80); // US-2166 guideway-G1-kmmarker-06 plinth
  H(addBox(M.holoBlue, 258.00, 1.80, -429.40, 1.80, 1.40, 0.20)); // US-2167 guideway-G1-kmmarker-06 panel
  H(addBox(M.steel, 258.00, 2.65, -429.40, 2.00, 0.20, 0.25)); // US-2168 guideway-G1-kmmarker-06 cap
  addBox(M.concrete, 291.00, 0.60, -429.40, 1.60, 1.20, 0.80); // US-2169 guideway-G1-kmmarker-07 plinth
  H(addBox(M.holoBlue, 291.00, 1.80, -429.40, 1.80, 1.40, 0.20)); // US-2170 guideway-G1-kmmarker-07 panel
  H(addBox(M.steel, 291.00, 2.65, -429.40, 2.00, 0.20, 0.25)); // US-2171 guideway-G1-kmmarker-07 cap
  addBox(M.concrete, 324.00, 0.60, -429.40, 1.60, 1.20, 0.80); // US-2172 guideway-G1-kmmarker-08 plinth
  H(addBox(M.holoBlue, 324.00, 1.80, -429.40, 1.80, 1.40, 0.20)); // US-2173 guideway-G1-kmmarker-08 panel
  H(addBox(M.steel, 324.00, 2.65, -429.40, 2.00, 0.20, 0.25)); // US-2174 guideway-G1-kmmarker-08 cap
  addBox(M.concrete, 357.00, 0.60, -429.40, 1.60, 1.20, 0.80); // US-2175 guideway-G1-kmmarker-09 plinth
  H(addBox(M.holoBlue, 357.00, 1.80, -429.40, 1.80, 1.40, 0.20)); // US-2176 guideway-G1-kmmarker-09 panel
  H(addBox(M.steel, 357.00, 2.65, -429.40, 2.00, 0.20, 0.25)); // US-2177 guideway-G1-kmmarker-09 cap
  H(addBox(M.steel, 48.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2178 guideway-G1-fencepost-00
  H(addBox(M.steel, 65.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2179 guideway-G1-fencepost-01
  H(addBox(M.steel, 82.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2180 guideway-G1-fencepost-02
  H(addBox(M.steel, 99.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2181 guideway-G1-fencepost-03
  H(addBox(M.steel, 116.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2182 guideway-G1-fencepost-04
  H(addBox(M.steel, 133.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2183 guideway-G1-fencepost-05
  H(addBox(M.steel, 150.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2184 guideway-G1-fencepost-06
  H(addBox(M.steel, 167.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2185 guideway-G1-fencepost-07
  H(addBox(M.steel, 184.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2186 guideway-G1-fencepost-08
  H(addBox(M.steel, 201.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2187 guideway-G1-fencepost-09
  H(addBox(M.steel, 218.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2188 guideway-G1-fencepost-10
  H(addBox(M.steel, 235.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2189 guideway-G1-fencepost-11
  H(addBox(M.steel, 252.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2190 guideway-G1-fencepost-12
  H(addBox(M.steel, 269.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2191 guideway-G1-fencepost-13
  H(addBox(M.steel, 286.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2192 guideway-G1-fencepost-14
  H(addBox(M.steel, 303.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2193 guideway-G1-fencepost-15
  H(addBox(M.steel, 320.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2194 guideway-G1-fencepost-16
  H(addBox(M.steel, 337.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2195 guideway-G1-fencepost-17
  H(addBox(M.steel, 354.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2196 guideway-G1-fencepost-18
  H(addBox(M.steel, 371.50, 9.60, -431.40, 0.18, 0.90, 0.18)); // US-2197 guideway-G1-fencepost-19
  H(addBox(M.steel, 210.00, 10.05, -431.40, 340.00, 0.12, 0.12)); // US-2198 guideway-G1 fence-wire-top
  H(addBox(M.steel, 210.00, 9.60, -431.40, 340.00, 0.10, 0.10)); // US-2199 guideway-G1 fence-wire-mid
  addBox(M.signalHousing, 90.00, 1.40, -445.40, 3.00, 2.80, 2.00, 0, true, { kind: 'powercab' }); // US-2200 guideway-G1-powercab-0
  H(addBox(M.neonCyan, 90.00, 2.95, -444.35, 2.60, 0.30, 0.15)); // US-2201 guideway-G1-powercab-0 status-strip
  addBox(M.steel, 90.00, 3.00, -445.40, 3.40, 0.25, 2.40); // US-2202 guideway-G1-powercab-0 rainhood
  addBox(M.signalHousing, 170.00, 1.40, -445.40, 3.00, 2.80, 2.00, 0, true, { kind: 'powercab' }); // US-2203 guideway-G1-powercab-1
  H(addBox(M.neonCyan, 170.00, 2.95, -444.35, 2.60, 0.30, 0.15)); // US-2204 guideway-G1-powercab-1 status-strip
  addBox(M.steel, 170.00, 3.00, -445.40, 3.40, 0.25, 2.40); // US-2205 guideway-G1-powercab-1 rainhood
  addBox(M.signalHousing, 250.00, 1.40, -445.40, 3.00, 2.80, 2.00, 0, true, { kind: 'powercab' }); // US-2206 guideway-G1-powercab-2
  H(addBox(M.neonCyan, 250.00, 2.95, -444.35, 2.60, 0.30, 0.15)); // US-2207 guideway-G1-powercab-2 status-strip
  addBox(M.steel, 250.00, 3.00, -445.40, 3.40, 0.25, 2.40); // US-2208 guideway-G1-powercab-2 rainhood
  addBox(M.signalHousing, 330.00, 1.40, -445.40, 3.00, 2.80, 2.00, 0, true, { kind: 'powercab' }); // US-2209 guideway-G1-powercab-3
  H(addBox(M.neonCyan, 330.00, 2.95, -444.35, 2.60, 0.30, 0.15)); // US-2210 guideway-G1-powercab-3 status-strip
  addBox(M.steel, 330.00, 3.00, -445.40, 3.40, 0.25, 2.40); // US-2211 guideway-G1-powercab-3 rainhood
  addBox(M.concrete, 395.00, 7.60, -429.00, 30.00, 1.60, 26.00); // US-2212 junction-diamond slab
  addBox(M.steel, 395.00, 8.60, -429.00, 30.00, 0.30, 26.00); // US-2213 junction-diamond deck
  H(addBox(M.neonOrange, 383.00, 8.85, -429.00, 0.30, 0.18, 24.00)); // US-2214 junction-frog-rail-0
  H(addBox(M.neonOrange, 386.40, 8.85, -429.00, 0.30, 0.18, 24.00)); // US-2215 junction-frog-rail-1
  H(addBox(M.neonOrange, 389.80, 8.85, -429.00, 0.30, 0.18, 24.00)); // US-2216 junction-frog-rail-2
  H(addBox(M.neonOrange, 393.20, 8.85, -429.00, 0.30, 0.18, 24.00)); // US-2217 junction-frog-rail-3
  H(addBox(M.neonOrange, 396.60, 8.85, -429.00, 0.30, 0.18, 24.00)); // US-2218 junction-frog-rail-4
  H(addBox(M.neonOrange, 400.00, 8.85, -429.00, 0.30, 0.18, 24.00)); // US-2219 junction-frog-rail-5
  H(addBox(M.neonOrange, 403.40, 8.85, -429.00, 0.30, 0.18, 24.00)); // US-2220 junction-frog-rail-6
  H(addBox(M.neonOrange, 406.80, 8.85, -429.00, 0.30, 0.18, 24.00)); // US-2221 junction-frog-rail-7
  addBox(M.signalHousing, 395.00, 9.60, -429.00, 2.00, 2.00, 2.00); // US-2222 junction-controller
  H(addBox(M.neonPurple, 395.00, 10.80, -429.00, 1.60, 0.50, 0.20)); // US-2223 junction-controller beacon-strip
  stats.guideways = 2;

  // ================= E. PLAZA + FOUNTAIN (south forecourt) ================
  addBox(M.capitolPlaza, 129.00, 0.10, -203.00, 17.40, 0.20, 17.40); // US-2224 plaza-paver-0-0 slab
  H(addBox(M.marbleDark, 129.00, 0.24, -203.00, 17.40, 0.08, 0.50)); // US-2225 plaza-paver-0-0 joint-strip
  addBox(M.sidewalk, 129.00, 0.10, -185.00, 17.40, 0.20, 17.40); // US-2226 plaza-paver-0-1 slab
  addBox(M.capitolPlaza, 129.00, 0.10, -167.00, 17.40, 0.20, 17.40); // US-2227 plaza-paver-0-2 slab
  addBox(M.sidewalk, 129.00, 0.10, -149.00, 17.40, 0.20, 17.40); // US-2228 plaza-paver-0-3 slab
  H(addBox(M.marbleDark, 129.00, 0.24, -149.00, 17.40, 0.08, 0.50)); // US-2229 plaza-paver-0-3 joint-strip
  addBox(M.capitolPlaza, 129.00, 0.10, -131.00, 17.40, 0.20, 17.40); // US-2230 plaza-paver-0-4 slab
  addBox(M.sidewalk, 129.00, 0.10, -113.00, 17.40, 0.20, 17.40); // US-2231 plaza-paver-0-5 slab
  addBox(M.capitolPlaza, 129.00, 0.10, -95.00, 17.40, 0.20, 17.40); // US-2232 plaza-paver-0-6 slab
  H(addBox(M.marbleDark, 129.00, 0.24, -95.00, 17.40, 0.08, 0.50)); // US-2233 plaza-paver-0-6 joint-strip
  addBox(M.sidewalk, 129.00, 0.10, -77.00, 17.40, 0.20, 17.40); // US-2234 plaza-paver-0-7 slab
  addBox(M.sidewalk, 147.00, 0.10, -203.00, 17.40, 0.20, 17.40); // US-2235 plaza-paver-1-0 slab
  addBox(M.capitolPlaza, 147.00, 0.10, -185.00, 17.40, 0.20, 17.40); // US-2236 plaza-paver-1-1 slab
  addBox(M.sidewalk, 147.00, 0.10, -167.00, 17.40, 0.20, 17.40); // US-2237 plaza-paver-1-2 slab
  H(addBox(M.marbleDark, 147.00, 0.24, -167.00, 17.40, 0.08, 0.50)); // US-2238 plaza-paver-1-2 joint-strip
  addBox(M.capitolPlaza, 147.00, 0.10, -149.00, 17.40, 0.20, 17.40); // US-2239 plaza-paver-1-3 slab
  addBox(M.sidewalk, 147.00, 0.10, -131.00, 17.40, 0.20, 17.40); // US-2240 plaza-paver-1-4 slab
  addBox(M.capitolPlaza, 147.00, 0.10, -113.00, 17.40, 0.20, 17.40); // US-2241 plaza-paver-1-5 slab
  H(addBox(M.marbleDark, 147.00, 0.24, -113.00, 17.40, 0.08, 0.50)); // US-2242 plaza-paver-1-5 joint-strip
  addBox(M.sidewalk, 147.00, 0.10, -95.00, 17.40, 0.20, 17.40); // US-2243 plaza-paver-1-6 slab
  addBox(M.capitolPlaza, 147.00, 0.10, -77.00, 17.40, 0.20, 17.40); // US-2244 plaza-paver-1-7 slab
  addBox(M.capitolPlaza, 165.00, 0.10, -203.00, 17.40, 0.20, 17.40); // US-2245 plaza-paver-2-0 slab
  addBox(M.sidewalk, 165.00, 0.10, -185.00, 17.40, 0.20, 17.40); // US-2246 plaza-paver-2-1 slab
  H(addBox(M.marbleDark, 165.00, 0.24, -185.00, 17.40, 0.08, 0.50)); // US-2247 plaza-paver-2-1 joint-strip
  addBox(M.capitolPlaza, 165.00, 0.10, -167.00, 17.40, 0.20, 17.40); // US-2248 plaza-paver-2-2 slab
  addBox(M.sidewalk, 165.00, 0.10, -149.00, 17.40, 0.20, 17.40); // US-2249 plaza-paver-2-3 slab
  addBox(M.capitolPlaza, 165.00, 0.10, -131.00, 17.40, 0.20, 17.40); // US-2250 plaza-paver-2-4 slab
  H(addBox(M.marbleDark, 165.00, 0.24, -131.00, 17.40, 0.08, 0.50)); // US-2251 plaza-paver-2-4 joint-strip
  addBox(M.sidewalk, 165.00, 0.10, -113.00, 17.40, 0.20, 17.40); // US-2252 plaza-paver-2-5 slab
  addBox(M.capitolPlaza, 165.00, 0.10, -95.00, 17.40, 0.20, 17.40); // US-2253 plaza-paver-2-6 slab
  addBox(M.sidewalk, 165.00, 0.10, -77.00, 17.40, 0.20, 17.40); // US-2254 plaza-paver-2-7 slab
  H(addBox(M.marbleDark, 165.00, 0.24, -77.00, 17.40, 0.08, 0.50)); // US-2255 plaza-paver-2-7 joint-strip
  addBox(M.sidewalk, 183.00, 0.10, -203.00, 17.40, 0.20, 17.40); // US-2256 plaza-paver-3-0 slab
  H(addBox(M.marbleDark, 183.00, 0.24, -203.00, 17.40, 0.08, 0.50)); // US-2257 plaza-paver-3-0 joint-strip
  addBox(M.capitolPlaza, 183.00, 0.10, -185.00, 17.40, 0.20, 17.40); // US-2258 plaza-paver-3-1 slab
  addBox(M.sidewalk, 183.00, 0.10, -167.00, 17.40, 0.20, 17.40); // US-2259 plaza-paver-3-2 slab
  addBox(M.capitolPlaza, 183.00, 0.10, -149.00, 17.40, 0.20, 17.40); // US-2260 plaza-paver-3-3 slab
  H(addBox(M.marbleDark, 183.00, 0.24, -149.00, 17.40, 0.08, 0.50)); // US-2261 plaza-paver-3-3 joint-strip
  addBox(M.sidewalk, 183.00, 0.10, -131.00, 17.40, 0.20, 17.40); // US-2262 plaza-paver-3-4 slab
  addBox(M.capitolPlaza, 183.00, 0.10, -113.00, 17.40, 0.20, 17.40); // US-2263 plaza-paver-3-5 slab
  addBox(M.sidewalk, 183.00, 0.10, -95.00, 17.40, 0.20, 17.40); // US-2264 plaza-paver-3-6 slab
  H(addBox(M.marbleDark, 183.00, 0.24, -95.00, 17.40, 0.08, 0.50)); // US-2265 plaza-paver-3-6 joint-strip
  addBox(M.capitolPlaza, 183.00, 0.10, -77.00, 17.40, 0.20, 17.40); // US-2266 plaza-paver-3-7 slab
  addBox(M.capitolPlaza, 201.00, 0.10, -203.00, 17.40, 0.20, 17.40); // US-2267 plaza-paver-4-0 slab
  addBox(M.sidewalk, 201.00, 0.10, -185.00, 17.40, 0.20, 17.40); // US-2268 plaza-paver-4-1 slab
  addBox(M.capitolPlaza, 201.00, 0.10, -167.00, 17.40, 0.20, 17.40); // US-2269 plaza-paver-4-2 slab
  H(addBox(M.marbleDark, 201.00, 0.24, -167.00, 17.40, 0.08, 0.50)); // US-2270 plaza-paver-4-2 joint-strip
  addBox(M.sidewalk, 201.00, 0.10, -149.00, 17.40, 0.20, 17.40); // US-2271 plaza-paver-4-3 slab
  addBox(M.capitolPlaza, 201.00, 0.10, -131.00, 17.40, 0.20, 17.40); // US-2272 plaza-paver-4-4 slab
  addBox(M.sidewalk, 201.00, 0.10, -113.00, 17.40, 0.20, 17.40); // US-2273 plaza-paver-4-5 slab
  H(addBox(M.marbleDark, 201.00, 0.24, -113.00, 17.40, 0.08, 0.50)); // US-2274 plaza-paver-4-5 joint-strip
  addBox(M.capitolPlaza, 201.00, 0.10, -95.00, 17.40, 0.20, 17.40); // US-2275 plaza-paver-4-6 slab
  addBox(M.sidewalk, 201.00, 0.10, -77.00, 17.40, 0.20, 17.40); // US-2276 plaza-paver-4-7 slab
  addBox(M.sidewalk, 219.00, 0.10, -203.00, 17.40, 0.20, 17.40); // US-2277 plaza-paver-5-0 slab
  addBox(M.capitolPlaza, 219.00, 0.10, -185.00, 17.40, 0.20, 17.40); // US-2278 plaza-paver-5-1 slab
  H(addBox(M.marbleDark, 219.00, 0.24, -185.00, 17.40, 0.08, 0.50)); // US-2279 plaza-paver-5-1 joint-strip
  addBox(M.sidewalk, 219.00, 0.10, -167.00, 17.40, 0.20, 17.40); // US-2280 plaza-paver-5-2 slab
  addBox(M.capitolPlaza, 219.00, 0.10, -149.00, 17.40, 0.20, 17.40); // US-2281 plaza-paver-5-3 slab
  addBox(M.sidewalk, 219.00, 0.10, -131.00, 17.40, 0.20, 17.40); // US-2282 plaza-paver-5-4 slab
  H(addBox(M.marbleDark, 219.00, 0.24, -131.00, 17.40, 0.08, 0.50)); // US-2283 plaza-paver-5-4 joint-strip
  addBox(M.capitolPlaza, 219.00, 0.10, -113.00, 17.40, 0.20, 17.40); // US-2284 plaza-paver-5-5 slab
  addBox(M.sidewalk, 219.00, 0.10, -95.00, 17.40, 0.20, 17.40); // US-2285 plaza-paver-5-6 slab
  addBox(M.capitolPlaza, 219.00, 0.10, -77.00, 17.40, 0.20, 17.40); // US-2286 plaza-paver-5-7 slab
  H(addBox(M.marbleDark, 219.00, 0.24, -77.00, 17.40, 0.08, 0.50)); // US-2287 plaza-paver-5-7 joint-strip
  addBox(M.capitolPlaza, 237.00, 0.10, -203.00, 17.40, 0.20, 17.40); // US-2288 plaza-paver-6-0 slab
  H(addBox(M.marbleDark, 237.00, 0.24, -203.00, 17.40, 0.08, 0.50)); // US-2289 plaza-paver-6-0 joint-strip
  addBox(M.sidewalk, 237.00, 0.10, -185.00, 17.40, 0.20, 17.40); // US-2290 plaza-paver-6-1 slab
  addBox(M.capitolPlaza, 237.00, 0.10, -167.00, 17.40, 0.20, 17.40); // US-2291 plaza-paver-6-2 slab
  addBox(M.sidewalk, 237.00, 0.10, -149.00, 17.40, 0.20, 17.40); // US-2292 plaza-paver-6-3 slab
  H(addBox(M.marbleDark, 237.00, 0.24, -149.00, 17.40, 0.08, 0.50)); // US-2293 plaza-paver-6-3 joint-strip
  addBox(M.capitolPlaza, 237.00, 0.10, -131.00, 17.40, 0.20, 17.40); // US-2294 plaza-paver-6-4 slab
  addBox(M.sidewalk, 237.00, 0.10, -113.00, 17.40, 0.20, 17.40); // US-2295 plaza-paver-6-5 slab
  addBox(M.capitolPlaza, 237.00, 0.10, -95.00, 17.40, 0.20, 17.40); // US-2296 plaza-paver-6-6 slab
  H(addBox(M.marbleDark, 237.00, 0.24, -95.00, 17.40, 0.08, 0.50)); // US-2297 plaza-paver-6-6 joint-strip
  addBox(M.sidewalk, 237.00, 0.10, -77.00, 17.40, 0.20, 17.40); // US-2298 plaza-paver-6-7 slab
  addBox(M.sidewalk, 255.00, 0.10, -203.00, 17.40, 0.20, 17.40); // US-2299 plaza-paver-7-0 slab
  addBox(M.capitolPlaza, 255.00, 0.10, -185.00, 17.40, 0.20, 17.40); // US-2300 plaza-paver-7-1 slab
  addBox(M.sidewalk, 255.00, 0.10, -167.00, 17.40, 0.20, 17.40); // US-2301 plaza-paver-7-2 slab
  H(addBox(M.marbleDark, 255.00, 0.24, -167.00, 17.40, 0.08, 0.50)); // US-2302 plaza-paver-7-2 joint-strip
  addBox(M.capitolPlaza, 255.00, 0.10, -149.00, 17.40, 0.20, 17.40); // US-2303 plaza-paver-7-3 slab
  addBox(M.sidewalk, 255.00, 0.10, -131.00, 17.40, 0.20, 17.40); // US-2304 plaza-paver-7-4 slab
  addBox(M.capitolPlaza, 255.00, 0.10, -113.00, 17.40, 0.20, 17.40); // US-2305 plaza-paver-7-5 slab
  H(addBox(M.marbleDark, 255.00, 0.24, -113.00, 17.40, 0.08, 0.50)); // US-2306 plaza-paver-7-5 joint-strip
  addBox(M.sidewalk, 255.00, 0.10, -95.00, 17.40, 0.20, 17.40); // US-2307 plaza-paver-7-6 slab
  addBox(M.capitolPlaza, 255.00, 0.10, -77.00, 17.40, 0.20, 17.40); // US-2308 plaza-paver-7-7 slab
  addBox(M.capitolPlaza, 273.00, 0.10, -203.00, 17.40, 0.20, 17.40); // US-2309 plaza-paver-8-0 slab
  addBox(M.sidewalk, 273.00, 0.10, -185.00, 17.40, 0.20, 17.40); // US-2310 plaza-paver-8-1 slab
  H(addBox(M.marbleDark, 273.00, 0.24, -185.00, 17.40, 0.08, 0.50)); // US-2311 plaza-paver-8-1 joint-strip
  addBox(M.capitolPlaza, 273.00, 0.10, -167.00, 17.40, 0.20, 17.40); // US-2312 plaza-paver-8-2 slab
  addBox(M.sidewalk, 273.00, 0.10, -149.00, 17.40, 0.20, 17.40); // US-2313 plaza-paver-8-3 slab
  addBox(M.capitolPlaza, 273.00, 0.10, -131.00, 17.40, 0.20, 17.40); // US-2314 plaza-paver-8-4 slab
  H(addBox(M.marbleDark, 273.00, 0.24, -131.00, 17.40, 0.08, 0.50)); // US-2315 plaza-paver-8-4 joint-strip
  addBox(M.sidewalk, 273.00, 0.10, -113.00, 17.40, 0.20, 17.40); // US-2316 plaza-paver-8-5 slab
  addBox(M.capitolPlaza, 273.00, 0.10, -95.00, 17.40, 0.20, 17.40); // US-2317 plaza-paver-8-6 slab
  addBox(M.sidewalk, 273.00, 0.10, -77.00, 17.40, 0.20, 17.40); // US-2318 plaza-paver-8-7 slab
  H(addBox(M.marbleDark, 273.00, 0.24, -77.00, 17.40, 0.08, 0.50)); // US-2319 plaza-paver-8-7 joint-strip
  addBox(M.sidewalk, 291.00, 0.10, -203.00, 17.40, 0.20, 17.40); // US-2320 plaza-paver-9-0 slab
  H(addBox(M.marbleDark, 291.00, 0.24, -203.00, 17.40, 0.08, 0.50)); // US-2321 plaza-paver-9-0 joint-strip
  addBox(M.capitolPlaza, 291.00, 0.10, -185.00, 17.40, 0.20, 17.40); // US-2322 plaza-paver-9-1 slab
  addBox(M.sidewalk, 291.00, 0.10, -167.00, 17.40, 0.20, 17.40); // US-2323 plaza-paver-9-2 slab
  addBox(M.capitolPlaza, 291.00, 0.10, -149.00, 17.40, 0.20, 17.40); // US-2324 plaza-paver-9-3 slab
  H(addBox(M.marbleDark, 291.00, 0.24, -149.00, 17.40, 0.08, 0.50)); // US-2325 plaza-paver-9-3 joint-strip
  addBox(M.sidewalk, 291.00, 0.10, -131.00, 17.40, 0.20, 17.40); // US-2326 plaza-paver-9-4 slab
  addBox(M.capitolPlaza, 291.00, 0.10, -113.00, 17.40, 0.20, 17.40); // US-2327 plaza-paver-9-5 slab
  addBox(M.sidewalk, 291.00, 0.10, -95.00, 17.40, 0.20, 17.40); // US-2328 plaza-paver-9-6 slab
  H(addBox(M.marbleDark, 291.00, 0.24, -95.00, 17.40, 0.08, 0.50)); // US-2329 plaza-paver-9-6 joint-strip
  addBox(M.capitolPlaza, 291.00, 0.10, -77.00, 17.40, 0.20, 17.40); // US-2330 plaza-paver-9-7 slab
  addBox(M.concrete, 210.00, 0.05, -140.00, 190.00, 0.15, 150.00); // US-2331 plaza-subbase
  addBox(M.sidewalk, 135.00, 0.35, -80.00, 24.00, 0.35, 8.00); // US-2332 plaza-entry-step-0 tread
  addBox(M.marbleDark, 135.00, 0.75, -80.00, 24.00, 0.25, 0.60); // US-2333 plaza-entry-step-0 nosing
  addBox(M.sidewalk, 165.00, 0.35, -80.00, 24.00, 0.35, 8.00); // US-2334 plaza-entry-step-1 tread
  addBox(M.marbleDark, 165.00, 0.75, -80.00, 24.00, 0.25, 0.60); // US-2335 plaza-entry-step-1 nosing
  addBox(M.sidewalk, 195.00, 0.35, -80.00, 24.00, 0.35, 8.00); // US-2336 plaza-entry-step-2 tread
  addBox(M.marbleDark, 195.00, 0.75, -80.00, 24.00, 0.25, 0.60); // US-2337 plaza-entry-step-2 nosing
  addBox(M.sidewalk, 225.00, 0.35, -80.00, 24.00, 0.35, 8.00); // US-2338 plaza-entry-step-3 tread
  addBox(M.marbleDark, 225.00, 0.75, -80.00, 24.00, 0.25, 0.60); // US-2339 plaza-entry-step-3 nosing
  addBox(M.sidewalk, 255.00, 0.35, -80.00, 24.00, 0.35, 8.00); // US-2340 plaza-entry-step-4 tread
  addBox(M.marbleDark, 255.00, 0.75, -80.00, 24.00, 0.25, 0.60); // US-2341 plaza-entry-step-4 nosing
  addBox(M.sidewalk, 285.00, 0.35, -80.00, 24.00, 0.35, 8.00); // US-2342 plaza-entry-step-5 tread
  addBox(M.marbleDark, 285.00, 0.75, -80.00, 24.00, 0.25, 0.60); // US-2343 plaza-entry-step-5 nosing
  addBox(M.marbleDark, 210.00, 0.70, -140.00, 30.00, 1.40, 30.00); // US-2344 fountain-basin-outer mass
  addBox(M.marble, 210.00, 1.50, -140.00, 31.00, 0.50, 31.00); // US-2345 fountain-basin-coping
  addBox(M.concrete, 210.00, 0.50, -140.00, 28.00, 1.00, 28.00); // US-2346 fountain-basin-inner
  addBox(M.water, 210.00, 1.10, -140.00, 27.00, 0.35, 27.00); // US-2347 fountain-water-sheet dyn-surface
  addBox(M.marble, 224.20, 2.00, -140.00, 1.60, 1.00, 1.60); // US-2348 fountain-coping-stone-00
  H(addBox(M.neonCyan, 223.00, 1.35, -140.00, 0.80, 0.20, 0.80)); // US-2349 fountain-basin-light-00
  addBox(M.marble, 222.30, 2.00, -132.90, 1.60, 1.00, 1.60); // US-2350 fountain-coping-stone-01
  H(addBox(M.neonCyan, 221.26, 1.35, -133.50, 0.80, 0.20, 0.80)); // US-2351 fountain-basin-light-01
  addBox(M.marble, 217.10, 2.00, -127.70, 1.60, 1.00, 1.60); // US-2352 fountain-coping-stone-02
  H(addBox(M.neonCyan, 216.50, 1.35, -128.74, 0.80, 0.20, 0.80)); // US-2353 fountain-basin-light-02
  addBox(M.marble, 210.00, 2.00, -125.80, 1.60, 1.00, 1.60); // US-2354 fountain-coping-stone-03
  H(addBox(M.neonCyan, 210.00, 1.35, -127.00, 0.80, 0.20, 0.80)); // US-2355 fountain-basin-light-03
  addBox(M.marble, 202.90, 2.00, -127.70, 1.60, 1.00, 1.60); // US-2356 fountain-coping-stone-04
  H(addBox(M.neonCyan, 203.50, 1.35, -128.74, 0.80, 0.20, 0.80)); // US-2357 fountain-basin-light-04
  addBox(M.marble, 197.70, 2.00, -132.90, 1.60, 1.00, 1.60); // US-2358 fountain-coping-stone-05
  H(addBox(M.neonCyan, 198.74, 1.35, -133.50, 0.80, 0.20, 0.80)); // US-2359 fountain-basin-light-05
  addBox(M.marble, 195.80, 2.00, -140.00, 1.60, 1.00, 1.60); // US-2360 fountain-coping-stone-06
  H(addBox(M.neonCyan, 197.00, 1.35, -140.00, 0.80, 0.20, 0.80)); // US-2361 fountain-basin-light-06
  addBox(M.marble, 197.70, 2.00, -147.10, 1.60, 1.00, 1.60); // US-2362 fountain-coping-stone-07
  H(addBox(M.neonCyan, 198.74, 1.35, -146.50, 0.80, 0.20, 0.80)); // US-2363 fountain-basin-light-07
  addBox(M.marble, 202.90, 2.00, -152.30, 1.60, 1.00, 1.60); // US-2364 fountain-coping-stone-08
  H(addBox(M.neonCyan, 203.50, 1.35, -151.26, 0.80, 0.20, 0.80)); // US-2365 fountain-basin-light-08
  addBox(M.marble, 210.00, 2.00, -154.20, 1.60, 1.00, 1.60); // US-2366 fountain-coping-stone-09
  H(addBox(M.neonCyan, 210.00, 1.35, -153.00, 0.80, 0.20, 0.80)); // US-2367 fountain-basin-light-09
  addBox(M.marble, 217.10, 2.00, -152.30, 1.60, 1.00, 1.60); // US-2368 fountain-coping-stone-10
  H(addBox(M.neonCyan, 216.50, 1.35, -151.26, 0.80, 0.20, 0.80)); // US-2369 fountain-basin-light-10
  addBox(M.marble, 222.30, 2.00, -147.10, 1.60, 1.00, 1.60); // US-2370 fountain-coping-stone-11
  H(addBox(M.neonCyan, 221.26, 1.35, -146.50, 0.80, 0.20, 0.80)); // US-2371 fountain-basin-light-11
  addBox(M.marble, 210.00, 2.60, -140.00, 6.00, 3.00, 6.00, 0, true, { kind: 'fountain' }); // US-2372 fountain-pedestal mass
  addBox(M.marbleDark, 210.00, 4.30, -140.00, 7.00, 0.50, 7.00); // US-2373 fountain-pedestal-cap
  addCyl(M.marble, 210.00, 5.60, -140.00, 9.00, 1.00); // US-2374 fountain-lower-bowl
  addCyl(M.marbleDark, 210.00, 6.20, -140.00, 9.80, 0.40); // US-2375 fountain-lower-bowl-lip
  addBox(M.water, 210.00, 6.15, -140.00, 8.60, 0.20, 8.60); // US-2376 fountain-lower-water dyn-sheet
  addCyl(M.marble, 210.00, 7.40, -140.00, 2.00, 3.00); // US-2377 fountain-column
  addCyl(M.marbleDark, 210.00, 9.20, -140.00, 5.00, 0.80); // US-2378 fountain-upper-bowl
  addCyl(M.marble, 210.00, 9.80, -140.00, 5.80, 0.35); // US-2379 fountain-upper-bowl-lip
  addSphere(M.water, 210.00, 10.10, -140.00, 5.20, 0.50, 5.20); // US-2380 fountain-upper-water dome
  H(addSphere(M.marble, 210.00, 11.00, -140.00, 1.20, 1.60, 1.20)); // US-2381 fountain-crown-sculpt
  H(addCyl(M.glassDark, 220.50, 2.60, -140.00, 0.35, 3.00)); // US-2382 fountain-jet-00 stream
  H(addSphere(M.winCyan, 220.50, 4.20, -140.00, 0.60, 0.60, 0.60)); // US-2383 fountain-jet-00 spray
  H(addCyl(M.glassDark, 219.09, 2.60, -134.75, 0.35, 3.00)); // US-2384 fountain-jet-01 stream
  H(addSphere(M.winCyan, 219.09, 4.20, -134.75, 0.60, 0.60, 0.60)); // US-2385 fountain-jet-01 spray
  H(addCyl(M.glassDark, 215.25, 2.60, -130.91, 0.35, 3.00)); // US-2386 fountain-jet-02 stream
  H(addSphere(M.winCyan, 215.25, 4.20, -130.91, 0.60, 0.60, 0.60)); // US-2387 fountain-jet-02 spray
  H(addCyl(M.glassDark, 210.00, 2.60, -129.50, 0.35, 3.00)); // US-2388 fountain-jet-03 stream
  H(addSphere(M.winCyan, 210.00, 4.20, -129.50, 0.60, 0.60, 0.60)); // US-2389 fountain-jet-03 spray
  H(addCyl(M.glassDark, 204.75, 2.60, -130.91, 0.35, 3.00)); // US-2390 fountain-jet-04 stream
  H(addSphere(M.winCyan, 204.75, 4.20, -130.91, 0.60, 0.60, 0.60)); // US-2391 fountain-jet-04 spray
  H(addCyl(M.glassDark, 200.91, 2.60, -134.75, 0.35, 3.00)); // US-2392 fountain-jet-05 stream
  H(addSphere(M.winCyan, 200.91, 4.20, -134.75, 0.60, 0.60, 0.60)); // US-2393 fountain-jet-05 spray
  H(addCyl(M.glassDark, 199.50, 2.60, -140.00, 0.35, 3.00)); // US-2394 fountain-jet-06 stream
  H(addSphere(M.winCyan, 199.50, 4.20, -140.00, 0.60, 0.60, 0.60)); // US-2395 fountain-jet-06 spray
  H(addCyl(M.glassDark, 200.91, 2.60, -145.25, 0.35, 3.00)); // US-2396 fountain-jet-07 stream
  H(addSphere(M.winCyan, 200.91, 4.20, -145.25, 0.60, 0.60, 0.60)); // US-2397 fountain-jet-07 spray
  H(addCyl(M.glassDark, 204.75, 2.60, -149.09, 0.35, 3.00)); // US-2398 fountain-jet-08 stream
  H(addSphere(M.winCyan, 204.75, 4.20, -149.09, 0.60, 0.60, 0.60)); // US-2399 fountain-jet-08 spray
  H(addCyl(M.glassDark, 210.00, 2.60, -150.50, 0.35, 3.00)); // US-2400 fountain-jet-09 stream
  H(addSphere(M.winCyan, 210.00, 4.20, -150.50, 0.60, 0.60, 0.60)); // US-2401 fountain-jet-09 spray
  H(addCyl(M.glassDark, 215.25, 2.60, -149.09, 0.35, 3.00)); // US-2402 fountain-jet-10 stream
  H(addSphere(M.winCyan, 215.25, 4.20, -149.09, 0.60, 0.60, 0.60)); // US-2403 fountain-jet-10 spray
  H(addCyl(M.glassDark, 219.09, 2.60, -145.25, 0.35, 3.00)); // US-2404 fountain-jet-11 stream
  H(addSphere(M.winCyan, 219.09, 4.20, -145.25, 0.60, 0.60, 0.60)); // US-2405 fountain-jet-11 spray
  addBox(M.marbleDark, 221.00, 0.90, -129.00, 2.60, 1.80, 2.60); // US-2406 fountain-seahorse-ped-0
  addCyl(M.marble, 221.00, 2.60, -129.00, 1.20, 2.40); // US-2407 fountain-seahorse-0 torso
  H(addSphere(M.marble, 221.00, 4.10, -129.00, 1.30, 1.40, 1.30)); // US-2408 fountain-seahorse-0 head
  H(addBox(M.neonGold, 221.00, 3.20, -129.00, 1.60, 0.25, 0.25)); // US-2409 fountain-seahorse-0 gilt-band
  addBox(M.marbleDark, 199.00, 0.90, -129.00, 2.60, 1.80, 2.60); // US-2410 fountain-seahorse-ped-1
  addCyl(M.marble, 199.00, 2.60, -129.00, 1.20, 2.40); // US-2411 fountain-seahorse-1 torso
  H(addSphere(M.marble, 199.00, 4.10, -129.00, 1.30, 1.40, 1.30)); // US-2412 fountain-seahorse-1 head
  H(addBox(M.neonGold, 199.00, 3.20, -129.00, 1.60, 0.25, 0.25)); // US-2413 fountain-seahorse-1 gilt-band
  addBox(M.marbleDark, 221.00, 0.90, -151.00, 2.60, 1.80, 2.60); // US-2414 fountain-seahorse-ped-2
  addCyl(M.marble, 221.00, 2.60, -151.00, 1.20, 2.40); // US-2415 fountain-seahorse-2 torso
  H(addSphere(M.marble, 221.00, 4.10, -151.00, 1.30, 1.40, 1.30)); // US-2416 fountain-seahorse-2 head
  H(addBox(M.neonGold, 221.00, 3.20, -151.00, 1.60, 0.25, 0.25)); // US-2417 fountain-seahorse-2 gilt-band
  addBox(M.marbleDark, 199.00, 0.90, -151.00, 2.60, 1.80, 2.60); // US-2418 fountain-seahorse-ped-3
  addCyl(M.marble, 199.00, 2.60, -151.00, 1.20, 2.40); // US-2419 fountain-seahorse-3 torso
  H(addSphere(M.marble, 199.00, 4.10, -151.00, 1.30, 1.40, 1.30)); // US-2420 fountain-seahorse-3 head
  H(addBox(M.neonGold, 199.00, 3.20, -151.00, 1.60, 0.25, 0.25)); // US-2421 fountain-seahorse-3 gilt-band
  const fountainNode = new BABYLON.TransformNode('us-fountain', scene);
  fountainNode.position.set(sx(210.00), 1.20, sz(-140.00));
  const sprayPulse = [];
  for (let k = 0; k < 6; k++) { const m = addDynBox(M.winCyan, fountainNode, Math.cos(k * 1.047) * 10.5, 3.0, Math.sin(k * 1.047) * 10.5, 0.6, 1.6, 0.6); sprayPulse.push(m); } // US spray-pulse
  animated.push((t) => { const s = 0.7 + 0.3 * Math.sin(t * 3.0); for (let i = 0; i < sprayPulse.length; i++) sprayPulse[i].scaling.y = 1.6 * s; });
  addCyl(M.steel, 280.00, 0.90, -140.00, 0.60, 1.80); // US-2422 plaza-bollard-00 post
  H(addSphere(M.neonCyan, 280.00, 2.00, -140.00, 0.70, 0.50, 0.70)); // US-2423 plaza-bollard-00 cap-light
  addBox(M.concrete, 280.00, 0.20, -140.00, 1.00, 0.40, 1.00); // US-2424 plaza-bollard-00 footing
  addCyl(M.steel, 277.61, 0.90, -124.99, 0.60, 1.80); // US-2425 plaza-bollard-01 post
  H(addSphere(M.neonCyan, 277.61, 2.00, -124.99, 0.70, 0.50, 0.70)); // US-2426 plaza-bollard-01 cap-light
  addBox(M.concrete, 277.61, 0.20, -124.99, 1.00, 0.40, 1.00); // US-2427 plaza-bollard-01 footing
  addCyl(M.steel, 270.62, 0.90, -111.00, 0.60, 1.80); // US-2428 plaza-bollard-02 post
  H(addSphere(M.neonCyan, 270.62, 2.00, -111.00, 0.70, 0.50, 0.70)); // US-2429 plaza-bollard-02 cap-light
  addBox(M.concrete, 270.62, 0.20, -111.00, 1.00, 0.40, 1.00); // US-2430 plaza-bollard-02 footing
  addCyl(M.steel, 259.50, 0.90, -98.99, 0.60, 1.80); // US-2431 plaza-bollard-03 post
  H(addSphere(M.neonCyan, 259.50, 2.00, -98.99, 0.70, 0.50, 0.70)); // US-2432 plaza-bollard-03 cap-light
  addBox(M.concrete, 259.50, 0.20, -98.99, 1.00, 0.40, 1.00); // US-2433 plaza-bollard-03 footing
  addCyl(M.steel, 245.00, 0.90, -89.77, 0.60, 1.80); // US-2434 plaza-bollard-04 post
  H(addSphere(M.neonCyan, 245.00, 2.00, -89.77, 0.70, 0.50, 0.70)); // US-2435 plaza-bollard-04 cap-light
  addBox(M.concrete, 245.00, 0.20, -89.77, 1.00, 0.40, 1.00); // US-2436 plaza-bollard-04 footing
  addCyl(M.steel, 228.12, 0.90, -83.98, 0.60, 1.80); // US-2437 plaza-bollard-05 post
  H(addSphere(M.neonCyan, 228.12, 2.00, -83.98, 0.70, 0.50, 0.70)); // US-2438 plaza-bollard-05 cap-light
  addBox(M.concrete, 228.12, 0.20, -83.98, 1.00, 0.40, 1.00); // US-2439 plaza-bollard-05 footing
  addCyl(M.steel, 210.00, 0.90, -82.00, 0.60, 1.80); // US-2440 plaza-bollard-06 post
  H(addSphere(M.neonCyan, 210.00, 2.00, -82.00, 0.70, 0.50, 0.70)); // US-2441 plaza-bollard-06 cap-light
  addBox(M.concrete, 210.00, 0.20, -82.00, 1.00, 0.40, 1.00); // US-2442 plaza-bollard-06 footing
  addCyl(M.steel, 191.88, 0.90, -83.98, 0.60, 1.80); // US-2443 plaza-bollard-07 post
  H(addSphere(M.neonCyan, 191.88, 2.00, -83.98, 0.70, 0.50, 0.70)); // US-2444 plaza-bollard-07 cap-light
  addBox(M.concrete, 191.88, 0.20, -83.98, 1.00, 0.40, 1.00); // US-2445 plaza-bollard-07 footing
  addCyl(M.steel, 175.00, 0.90, -89.77, 0.60, 1.80); // US-2446 plaza-bollard-08 post
  H(addSphere(M.neonCyan, 175.00, 2.00, -89.77, 0.70, 0.50, 0.70)); // US-2447 plaza-bollard-08 cap-light
  addBox(M.concrete, 175.00, 0.20, -89.77, 1.00, 0.40, 1.00); // US-2448 plaza-bollard-08 footing
  addCyl(M.steel, 160.50, 0.90, -98.99, 0.60, 1.80); // US-2449 plaza-bollard-09 post
  H(addSphere(M.neonCyan, 160.50, 2.00, -98.99, 0.70, 0.50, 0.70)); // US-2450 plaza-bollard-09 cap-light
  addBox(M.concrete, 160.50, 0.20, -98.99, 1.00, 0.40, 1.00); // US-2451 plaza-bollard-09 footing
  addCyl(M.steel, 149.38, 0.90, -111.00, 0.60, 1.80); // US-2452 plaza-bollard-10 post
  H(addSphere(M.neonCyan, 149.38, 2.00, -111.00, 0.70, 0.50, 0.70)); // US-2453 plaza-bollard-10 cap-light
  addBox(M.concrete, 149.38, 0.20, -111.00, 1.00, 0.40, 1.00); // US-2454 plaza-bollard-10 footing
  addCyl(M.steel, 142.39, 0.90, -124.99, 0.60, 1.80); // US-2455 plaza-bollard-11 post
  H(addSphere(M.neonCyan, 142.39, 2.00, -124.99, 0.70, 0.50, 0.70)); // US-2456 plaza-bollard-11 cap-light
  addBox(M.concrete, 142.39, 0.20, -124.99, 1.00, 0.40, 1.00); // US-2457 plaza-bollard-11 footing
  addCyl(M.steel, 140.00, 0.90, -140.00, 0.60, 1.80); // US-2458 plaza-bollard-12 post
  H(addSphere(M.neonCyan, 140.00, 2.00, -140.00, 0.70, 0.50, 0.70)); // US-2459 plaza-bollard-12 cap-light
  addBox(M.concrete, 140.00, 0.20, -140.00, 1.00, 0.40, 1.00); // US-2460 plaza-bollard-12 footing
  addCyl(M.steel, 142.39, 0.90, -155.01, 0.60, 1.80); // US-2461 plaza-bollard-13 post
  H(addSphere(M.neonCyan, 142.39, 2.00, -155.01, 0.70, 0.50, 0.70)); // US-2462 plaza-bollard-13 cap-light
  addBox(M.concrete, 142.39, 0.20, -155.01, 1.00, 0.40, 1.00); // US-2463 plaza-bollard-13 footing
  addCyl(M.steel, 149.38, 0.90, -169.00, 0.60, 1.80); // US-2464 plaza-bollard-14 post
  H(addSphere(M.neonCyan, 149.38, 2.00, -169.00, 0.70, 0.50, 0.70)); // US-2465 plaza-bollard-14 cap-light
  addBox(M.concrete, 149.38, 0.20, -169.00, 1.00, 0.40, 1.00); // US-2466 plaza-bollard-14 footing
  addCyl(M.steel, 160.50, 0.90, -181.01, 0.60, 1.80); // US-2467 plaza-bollard-15 post
  H(addSphere(M.neonCyan, 160.50, 2.00, -181.01, 0.70, 0.50, 0.70)); // US-2468 plaza-bollard-15 cap-light
  addBox(M.concrete, 160.50, 0.20, -181.01, 1.00, 0.40, 1.00); // US-2469 plaza-bollard-15 footing
  addCyl(M.steel, 175.00, 0.90, -190.23, 0.60, 1.80); // US-2470 plaza-bollard-16 post
  H(addSphere(M.neonCyan, 175.00, 2.00, -190.23, 0.70, 0.50, 0.70)); // US-2471 plaza-bollard-16 cap-light
  addBox(M.concrete, 175.00, 0.20, -190.23, 1.00, 0.40, 1.00); // US-2472 plaza-bollard-16 footing
  addCyl(M.steel, 191.88, 0.90, -196.02, 0.60, 1.80); // US-2473 plaza-bollard-17 post
  H(addSphere(M.neonCyan, 191.88, 2.00, -196.02, 0.70, 0.50, 0.70)); // US-2474 plaza-bollard-17 cap-light
  addBox(M.concrete, 191.88, 0.20, -196.02, 1.00, 0.40, 1.00); // US-2475 plaza-bollard-17 footing
  addCyl(M.steel, 210.00, 0.90, -198.00, 0.60, 1.80); // US-2476 plaza-bollard-18 post
  H(addSphere(M.neonCyan, 210.00, 2.00, -198.00, 0.70, 0.50, 0.70)); // US-2477 plaza-bollard-18 cap-light
  addBox(M.concrete, 210.00, 0.20, -198.00, 1.00, 0.40, 1.00); // US-2478 plaza-bollard-18 footing
  addCyl(M.steel, 228.12, 0.90, -196.02, 0.60, 1.80); // US-2479 plaza-bollard-19 post
  H(addSphere(M.neonCyan, 228.12, 2.00, -196.02, 0.70, 0.50, 0.70)); // US-2480 plaza-bollard-19 cap-light
  addBox(M.concrete, 228.12, 0.20, -196.02, 1.00, 0.40, 1.00); // US-2481 plaza-bollard-19 footing
  addCyl(M.steel, 245.00, 0.90, -190.23, 0.60, 1.80); // US-2482 plaza-bollard-20 post
  H(addSphere(M.neonCyan, 245.00, 2.00, -190.23, 0.70, 0.50, 0.70)); // US-2483 plaza-bollard-20 cap-light
  addBox(M.concrete, 245.00, 0.20, -190.23, 1.00, 0.40, 1.00); // US-2484 plaza-bollard-20 footing
  addCyl(M.steel, 259.50, 0.90, -181.01, 0.60, 1.80); // US-2485 plaza-bollard-21 post
  H(addSphere(M.neonCyan, 259.50, 2.00, -181.01, 0.70, 0.50, 0.70)); // US-2486 plaza-bollard-21 cap-light
  addBox(M.concrete, 259.50, 0.20, -181.01, 1.00, 0.40, 1.00); // US-2487 plaza-bollard-21 footing
  addCyl(M.steel, 270.62, 0.90, -169.00, 0.60, 1.80); // US-2488 plaza-bollard-22 post
  H(addSphere(M.neonCyan, 270.62, 2.00, -169.00, 0.70, 0.50, 0.70)); // US-2489 plaza-bollard-22 cap-light
  addBox(M.concrete, 270.62, 0.20, -169.00, 1.00, 0.40, 1.00); // US-2490 plaza-bollard-22 footing
  addCyl(M.steel, 277.61, 0.90, -155.01, 0.60, 1.80); // US-2491 plaza-bollard-23 post
  H(addSphere(M.neonCyan, 277.61, 2.00, -155.01, 0.70, 0.50, 0.70)); // US-2492 plaza-bollard-23 cap-light
  addBox(M.concrete, 277.61, 0.20, -155.01, 1.00, 0.40, 1.00); // US-2493 plaza-bollard-23 footing
  addBox(M.concrete, 140.00, 0.60, -180.00, 9.00, 1.20, 9.00); // US-2494 plaza-planter-0 rim-base
  addBox(M.marbleDark, 140.00, 1.35, -180.00, 9.60, 0.40, 9.60); // US-2495 plaza-planter-0 rim-cap
  addSphere(M.foliage, 138.00, 2.80, -180.00, 3.40, 2.60, 3.40); // US-2496 plaza-planter-0 shrub-A
  addSphere(M.foliage, 142.00, 2.80, -179.40, 3.20, 2.40, 3.20); // US-2497 plaza-planter-0 shrub-B
  H(addSphere(M.blossom, 140.00, 3.40, -181.40, 2.80, 2.20, 2.80)); // US-2498 plaza-planter-0 blossom-C
  addBox(M.concrete, 186.67, 0.60, -180.00, 9.00, 1.20, 9.00); // US-2499 plaza-planter-1 rim-base
  addBox(M.marbleDark, 186.67, 1.35, -180.00, 9.60, 0.40, 9.60); // US-2500 plaza-planter-1 rim-cap
  addSphere(M.foliage, 184.67, 2.80, -180.00, 3.40, 2.60, 3.40); // US-2501 plaza-planter-1 shrub-A
  addSphere(M.foliage, 188.67, 2.80, -179.40, 3.20, 2.40, 3.20); // US-2502 plaza-planter-1 shrub-B
  H(addSphere(M.blossom, 186.67, 3.40, -181.40, 2.80, 2.20, 2.80)); // US-2503 plaza-planter-1 blossom-C
  addBox(M.concrete, 233.34, 0.60, -180.00, 9.00, 1.20, 9.00); // US-2504 plaza-planter-2 rim-base
  addBox(M.marbleDark, 233.34, 1.35, -180.00, 9.60, 0.40, 9.60); // US-2505 plaza-planter-2 rim-cap
  addSphere(M.foliage, 231.34, 2.80, -180.00, 3.40, 2.60, 3.40); // US-2506 plaza-planter-2 shrub-A
  addSphere(M.foliage, 235.34, 2.80, -179.40, 3.20, 2.40, 3.20); // US-2507 plaza-planter-2 shrub-B
  H(addSphere(M.blossom, 233.34, 3.40, -181.40, 2.80, 2.20, 2.80)); // US-2508 plaza-planter-2 blossom-C
  addBox(M.concrete, 280.01, 0.60, -180.00, 9.00, 1.20, 9.00); // US-2509 plaza-planter-3 rim-base
  addBox(M.marbleDark, 280.01, 1.35, -180.00, 9.60, 0.40, 9.60); // US-2510 plaza-planter-3 rim-cap
  addSphere(M.foliage, 278.01, 2.80, -180.00, 3.40, 2.60, 3.40); // US-2511 plaza-planter-3 shrub-A
  addSphere(M.foliage, 282.01, 2.80, -179.40, 3.20, 2.40, 3.20); // US-2512 plaza-planter-3 shrub-B
  H(addSphere(M.blossom, 280.01, 3.40, -181.40, 2.80, 2.20, 2.80)); // US-2513 plaza-planter-3 blossom-C
  addBox(M.concrete, 140.00, 0.60, -100.00, 9.00, 1.20, 9.00); // US-2514 plaza-planter-4 rim-base
  addBox(M.marbleDark, 140.00, 1.35, -100.00, 9.60, 0.40, 9.60); // US-2515 plaza-planter-4 rim-cap
  addSphere(M.foliage, 138.00, 2.80, -100.00, 3.40, 2.60, 3.40); // US-2516 plaza-planter-4 shrub-A
  addSphere(M.foliage, 142.00, 2.80, -99.40, 3.20, 2.40, 3.20); // US-2517 plaza-planter-4 shrub-B
  H(addSphere(M.blossom, 140.00, 3.40, -101.40, 2.80, 2.20, 2.80)); // US-2518 plaza-planter-4 blossom-C
  addBox(M.concrete, 186.67, 0.60, -100.00, 9.00, 1.20, 9.00); // US-2519 plaza-planter-5 rim-base
  addBox(M.marbleDark, 186.67, 1.35, -100.00, 9.60, 0.40, 9.60); // US-2520 plaza-planter-5 rim-cap
  addSphere(M.foliage, 184.67, 2.80, -100.00, 3.40, 2.60, 3.40); // US-2521 plaza-planter-5 shrub-A
  addSphere(M.foliage, 188.67, 2.80, -99.40, 3.20, 2.40, 3.20); // US-2522 plaza-planter-5 shrub-B
  H(addSphere(M.blossom, 186.67, 3.40, -101.40, 2.80, 2.20, 2.80)); // US-2523 plaza-planter-5 blossom-C
  addBox(M.concrete, 233.34, 0.60, -100.00, 9.00, 1.20, 9.00); // US-2524 plaza-planter-6 rim-base
  addBox(M.marbleDark, 233.34, 1.35, -100.00, 9.60, 0.40, 9.60); // US-2525 plaza-planter-6 rim-cap
  addSphere(M.foliage, 231.34, 2.80, -100.00, 3.40, 2.60, 3.40); // US-2526 plaza-planter-6 shrub-A
  addSphere(M.foliage, 235.34, 2.80, -99.40, 3.20, 2.40, 3.20); // US-2527 plaza-planter-6 shrub-B
  H(addSphere(M.blossom, 233.34, 3.40, -101.40, 2.80, 2.20, 2.80)); // US-2528 plaza-planter-6 blossom-C
  addBox(M.concrete, 280.01, 0.60, -100.00, 9.00, 1.20, 9.00); // US-2529 plaza-planter-7 rim-base
  addBox(M.marbleDark, 280.01, 1.35, -100.00, 9.60, 0.40, 9.60); // US-2530 plaza-planter-7 rim-cap
  addSphere(M.foliage, 278.01, 2.80, -100.00, 3.40, 2.60, 3.40); // US-2531 plaza-planter-7 shrub-A
  addSphere(M.foliage, 282.01, 2.80, -99.40, 3.20, 2.40, 3.20); // US-2532 plaza-planter-7 shrub-B
  H(addSphere(M.blossom, 280.01, 3.40, -101.40, 2.80, 2.20, 2.80)); // US-2533 plaza-planter-7 blossom-C
  addCyl(M.trunk, 130.00, 1.50, -88.00, 0.80, 3.00); // US-2534 plaza-tree-0 trunk
  addSphere(M.foliage, 130.00, 4.20, -88.00, 3.60, 3.00, 3.60); // US-2535 plaza-tree-0 crown
  H(addSphere(M.blossom, 130.00, 5.40, -88.00, 2.20, 1.60, 2.20)); // US-2536 plaza-tree-0 crown-top
  addBox(M.concrete, 130.00, 0.25, -88.00, 2.40, 0.50, 2.40); // US-2537 plaza-tree-0 grate
  addCyl(M.trunk, 147.78, 1.50, -192.00, 0.80, 3.00); // US-2538 plaza-tree-1 trunk
  addSphere(M.foliage, 147.78, 4.20, -192.00, 3.60, 3.00, 3.60); // US-2539 plaza-tree-1 crown
  H(addSphere(M.blossom, 147.78, 5.40, -192.00, 2.20, 1.60, 2.20)); // US-2540 plaza-tree-1 crown-top
  addBox(M.concrete, 147.78, 0.25, -192.00, 2.40, 0.50, 2.40); // US-2541 plaza-tree-1 grate
  addCyl(M.trunk, 165.56, 1.50, -88.00, 0.80, 3.00); // US-2542 plaza-tree-2 trunk
  addSphere(M.foliage, 165.56, 4.20, -88.00, 3.60, 3.00, 3.60); // US-2543 plaza-tree-2 crown
  H(addSphere(M.blossom, 165.56, 5.40, -88.00, 2.20, 1.60, 2.20)); // US-2544 plaza-tree-2 crown-top
  addBox(M.concrete, 165.56, 0.25, -88.00, 2.40, 0.50, 2.40); // US-2545 plaza-tree-2 grate
  addCyl(M.trunk, 183.34, 1.50, -192.00, 0.80, 3.00); // US-2546 plaza-tree-3 trunk
  addSphere(M.foliage, 183.34, 4.20, -192.00, 3.60, 3.00, 3.60); // US-2547 plaza-tree-3 crown
  H(addSphere(M.blossom, 183.34, 5.40, -192.00, 2.20, 1.60, 2.20)); // US-2548 plaza-tree-3 crown-top
  addBox(M.concrete, 183.34, 0.25, -192.00, 2.40, 0.50, 2.40); // US-2549 plaza-tree-3 grate
  addCyl(M.trunk, 201.12, 1.50, -88.00, 0.80, 3.00); // US-2550 plaza-tree-4 trunk
  addSphere(M.foliage, 201.12, 4.20, -88.00, 3.60, 3.00, 3.60); // US-2551 plaza-tree-4 crown
  H(addSphere(M.blossom, 201.12, 5.40, -88.00, 2.20, 1.60, 2.20)); // US-2552 plaza-tree-4 crown-top
  addBox(M.concrete, 201.12, 0.25, -88.00, 2.40, 0.50, 2.40); // US-2553 plaza-tree-4 grate
  addCyl(M.trunk, 218.90, 1.50, -192.00, 0.80, 3.00); // US-2554 plaza-tree-5 trunk
  addSphere(M.foliage, 218.90, 4.20, -192.00, 3.60, 3.00, 3.60); // US-2555 plaza-tree-5 crown
  H(addSphere(M.blossom, 218.90, 5.40, -192.00, 2.20, 1.60, 2.20)); // US-2556 plaza-tree-5 crown-top
  addBox(M.concrete, 218.90, 0.25, -192.00, 2.40, 0.50, 2.40); // US-2557 plaza-tree-5 grate
  addCyl(M.trunk, 236.68, 1.50, -88.00, 0.80, 3.00); // US-2558 plaza-tree-6 trunk
  addSphere(M.foliage, 236.68, 4.20, -88.00, 3.60, 3.00, 3.60); // US-2559 plaza-tree-6 crown
  H(addSphere(M.blossom, 236.68, 5.40, -88.00, 2.20, 1.60, 2.20)); // US-2560 plaza-tree-6 crown-top
  addBox(M.concrete, 236.68, 0.25, -88.00, 2.40, 0.50, 2.40); // US-2561 plaza-tree-6 grate
  addCyl(M.trunk, 254.46, 1.50, -192.00, 0.80, 3.00); // US-2562 plaza-tree-7 trunk
  addSphere(M.foliage, 254.46, 4.20, -192.00, 3.60, 3.00, 3.60); // US-2563 plaza-tree-7 crown
  H(addSphere(M.blossom, 254.46, 5.40, -192.00, 2.20, 1.60, 2.20)); // US-2564 plaza-tree-7 crown-top
  addBox(M.concrete, 254.46, 0.25, -192.00, 2.40, 0.50, 2.40); // US-2565 plaza-tree-7 grate
  addCyl(M.trunk, 272.24, 1.50, -88.00, 0.80, 3.00); // US-2566 plaza-tree-8 trunk
  addSphere(M.foliage, 272.24, 4.20, -88.00, 3.60, 3.00, 3.60); // US-2567 plaza-tree-8 crown
  H(addSphere(M.blossom, 272.24, 5.40, -88.00, 2.20, 1.60, 2.20)); // US-2568 plaza-tree-8 crown-top
  addBox(M.concrete, 272.24, 0.25, -88.00, 2.40, 0.50, 2.40); // US-2569 plaza-tree-8 grate
  addCyl(M.trunk, 290.02, 1.50, -192.00, 0.80, 3.00); // US-2570 plaza-tree-9 trunk
  addSphere(M.foliage, 290.02, 4.20, -192.00, 3.60, 3.00, 3.60); // US-2571 plaza-tree-9 crown
  H(addSphere(M.blossom, 290.02, 5.40, -192.00, 2.20, 1.60, 2.20)); // US-2572 plaza-tree-9 crown-top
  addBox(M.concrete, 290.02, 0.25, -192.00, 2.40, 0.50, 2.40); // US-2573 plaza-tree-9 grate
  addBox(M.brickNeo, 160.00, 1.80, -110.00, 6.00, 3.60, 5.00, 0, true, { kind: 'kiosk' }); // US-2574 plaza-kiosk-0 mass
  addBox(M.steel, 160.00, 3.90, -110.00, 6.80, 0.40, 5.80); // US-2575 plaza-kiosk-0 roof
  addBox(M.glassDark, 160.00, 2.00, -107.45, 4.60, 2.00, 0.20); // US-2576 plaza-kiosk-0 serving-window
  H(addBox(M.holoPink, 160.00, 3.30, -107.35, 4.00, 0.90, 0.15)); // US-2577 plaza-kiosk-0 menu-board
  H(addBox(M.neonGold, 160.00, 4.25, -107.45, 6.80, 0.22, 0.22)); // US-2578 plaza-kiosk-0 roof-trim
  addBox(M.marbleDark, 160.00, 0.30, -110.00, 6.40, 0.60, 5.40); // US-2579 plaza-kiosk-0 base
  H(addBox(M.winCyan, 158.50, 2.00, -107.45, 1.00, 1.00, 0.18)); // US-2580 plaza-kiosk-0 price-glyph
  H(addBox(M.winCyan, 161.50, 2.00, -107.45, 1.00, 1.00, 0.18)); // US-2581 plaza-kiosk-0 price-glyph2
  addBox(M.brickNeo, 210.00, 1.80, -110.00, 6.00, 3.60, 5.00, 0, true, { kind: 'kiosk' }); // US-2582 plaza-kiosk-1 mass
  addBox(M.steel, 210.00, 3.90, -110.00, 6.80, 0.40, 5.80); // US-2583 plaza-kiosk-1 roof
  addBox(M.glassDark, 210.00, 2.00, -107.45, 4.60, 2.00, 0.20); // US-2584 plaza-kiosk-1 serving-window
  H(addBox(M.holoPink, 210.00, 3.30, -107.35, 4.00, 0.90, 0.15)); // US-2585 plaza-kiosk-1 menu-board
  H(addBox(M.neonGold, 210.00, 4.25, -107.45, 6.80, 0.22, 0.22)); // US-2586 plaza-kiosk-1 roof-trim
  addBox(M.marbleDark, 210.00, 0.30, -110.00, 6.40, 0.60, 5.40); // US-2587 plaza-kiosk-1 base
  H(addBox(M.winCyan, 208.50, 2.00, -107.45, 1.00, 1.00, 0.18)); // US-2588 plaza-kiosk-1 price-glyph
  H(addBox(M.winCyan, 211.50, 2.00, -107.45, 1.00, 1.00, 0.18)); // US-2589 plaza-kiosk-1 price-glyph2
  addBox(M.brickNeo, 260.00, 1.80, -110.00, 6.00, 3.60, 5.00, 0, true, { kind: 'kiosk' }); // US-2590 plaza-kiosk-2 mass
  addBox(M.steel, 260.00, 3.90, -110.00, 6.80, 0.40, 5.80); // US-2591 plaza-kiosk-2 roof
  addBox(M.glassDark, 260.00, 2.00, -107.45, 4.60, 2.00, 0.20); // US-2592 plaza-kiosk-2 serving-window
  H(addBox(M.holoPink, 260.00, 3.30, -107.35, 4.00, 0.90, 0.15)); // US-2593 plaza-kiosk-2 menu-board
  H(addBox(M.neonGold, 260.00, 4.25, -107.45, 6.80, 0.22, 0.22)); // US-2594 plaza-kiosk-2 roof-trim
  addBox(M.marbleDark, 260.00, 0.30, -110.00, 6.40, 0.60, 5.40); // US-2595 plaza-kiosk-2 base
  H(addBox(M.winCyan, 258.50, 2.00, -107.45, 1.00, 1.00, 0.18)); // US-2596 plaza-kiosk-2 price-glyph
  H(addBox(M.winCyan, 261.50, 2.00, -107.45, 1.00, 1.00, 0.18)); // US-2597 plaza-kiosk-2 price-glyph2
  addBox(M.steel, 195.00, 1.60, -170.00, 5.00, 3.20, 4.00, 0, true, { kind: 'booth' }); // US-2598 plaza-booth-0 mass
  addBox(M.glassDark, 195.00, 2.00, -167.95, 4.00, 1.80, 0.20); // US-2599 plaza-booth-0 glass-front
  addBox(M.holoBlue, 195.00, 3.60, -170.00, 5.40, 0.80, 4.40); // US-2600 plaza-booth-0 roof-sign
  H(addBox(M.neonCyan, 195.00, 4.15, -170.00, 5.60, 0.22, 4.60)); // US-2601 plaza-booth-0 roof-trim
  addBox(M.marbleDark, 195.00, 0.25, -170.00, 5.40, 0.50, 4.40); // US-2602 plaza-booth-0 base
  H(addBox(M.winGold, 195.00, 1.20, -167.90, 1.60, 0.80, 0.15)); // US-2603 plaza-booth-0 ticket-glyph
  addBox(M.steel, 225.00, 1.60, -170.00, 5.00, 3.20, 4.00, 0, true, { kind: 'booth' }); // US-2604 plaza-booth-1 mass
  addBox(M.glassDark, 225.00, 2.00, -167.95, 4.00, 1.80, 0.20); // US-2605 plaza-booth-1 glass-front
  addBox(M.holoBlue, 225.00, 3.60, -170.00, 5.40, 0.80, 4.40); // US-2606 plaza-booth-1 roof-sign
  H(addBox(M.neonCyan, 225.00, 4.15, -170.00, 5.60, 0.22, 4.60)); // US-2607 plaza-booth-1 roof-trim
  addBox(M.marbleDark, 225.00, 0.25, -170.00, 5.40, 0.50, 4.40); // US-2608 plaza-booth-1 base
  H(addBox(M.winGold, 225.00, 1.20, -167.90, 1.60, 0.80, 0.15)); // US-2609 plaza-booth-1 ticket-glyph
  addBox(M.concrete, 140.00, 0.50, -92.00, 1.40, 1.00, 1.40); // US-2610 plaza-totem-0 footing
  addBox(M.steel, 140.00, 2.60, -92.00, 1.00, 3.40, 0.80); // US-2611 plaza-totem-0 pylon
  addBox(M.holoBlue, 140.00, 3.00, -91.55, 2.60, 2.00, 0.18); // US-2612 plaza-totem-0 wayfind-panel
  H(addBox(M.neonCyan, 140.00, 4.20, -91.55, 2.80, 0.25, 0.22)); // US-2613 plaza-totem-0 header
  addBox(M.marbleDark, 140.00, 1.10, -92.00, 1.60, 0.40, 1.20); // US-2614 plaza-totem-0 collar
  H(addBox(M.winGold, 140.00, 3.00, -91.44, 1.80, 1.20, 0.10)); // US-2615 plaza-totem-0 glyph
  flicker.push(H(addBox(M.holoPink, 140.00, 2.20, -91.55, 2.2, 0.6, 0.16))); // US totem-subpanel
  addBox(M.concrete, 160.00, 0.50, -188.00, 1.40, 1.00, 1.40); // US-2616 plaza-totem-1 footing
  addBox(M.steel, 160.00, 2.60, -188.00, 1.00, 3.40, 0.80); // US-2617 plaza-totem-1 pylon
  addBox(M.holoBlue, 160.00, 3.00, -187.55, 2.60, 2.00, 0.18); // US-2618 plaza-totem-1 wayfind-panel
  H(addBox(M.neonCyan, 160.00, 4.20, -187.55, 2.80, 0.25, 0.22)); // US-2619 plaza-totem-1 header
  addBox(M.marbleDark, 160.00, 1.10, -188.00, 1.60, 0.40, 1.20); // US-2620 plaza-totem-1 collar
  H(addBox(M.winGold, 160.00, 3.00, -187.44, 1.80, 1.20, 0.10)); // US-2621 plaza-totem-1 glyph
  flicker.push(H(addBox(M.holoPink, 160.00, 2.20, -187.55, 2.2, 0.6, 0.16))); // US totem-subpanel
  addBox(M.concrete, 180.00, 0.50, -92.00, 1.40, 1.00, 1.40); // US-2622 plaza-totem-2 footing
  addBox(M.steel, 180.00, 2.60, -92.00, 1.00, 3.40, 0.80); // US-2623 plaza-totem-2 pylon
  addBox(M.holoBlue, 180.00, 3.00, -91.55, 2.60, 2.00, 0.18); // US-2624 plaza-totem-2 wayfind-panel
  H(addBox(M.neonCyan, 180.00, 4.20, -91.55, 2.80, 0.25, 0.22)); // US-2625 plaza-totem-2 header
  addBox(M.marbleDark, 180.00, 1.10, -92.00, 1.60, 0.40, 1.20); // US-2626 plaza-totem-2 collar
  H(addBox(M.winGold, 180.00, 3.00, -91.44, 1.80, 1.20, 0.10)); // US-2627 plaza-totem-2 glyph
  flicker.push(H(addBox(M.holoPink, 180.00, 2.20, -91.55, 2.2, 0.6, 0.16))); // US totem-subpanel
  addBox(M.concrete, 200.00, 0.50, -188.00, 1.40, 1.00, 1.40); // US-2628 plaza-totem-3 footing
  addBox(M.steel, 200.00, 2.60, -188.00, 1.00, 3.40, 0.80); // US-2629 plaza-totem-3 pylon
  addBox(M.holoBlue, 200.00, 3.00, -187.55, 2.60, 2.00, 0.18); // US-2630 plaza-totem-3 wayfind-panel
  H(addBox(M.neonCyan, 200.00, 4.20, -187.55, 2.80, 0.25, 0.22)); // US-2631 plaza-totem-3 header
  addBox(M.marbleDark, 200.00, 1.10, -188.00, 1.60, 0.40, 1.20); // US-2632 plaza-totem-3 collar
  H(addBox(M.winGold, 200.00, 3.00, -187.44, 1.80, 1.20, 0.10)); // US-2633 plaza-totem-3 glyph
  flicker.push(H(addBox(M.holoPink, 200.00, 2.20, -187.55, 2.2, 0.6, 0.16))); // US totem-subpanel
  addBox(M.concrete, 220.00, 0.50, -92.00, 1.40, 1.00, 1.40); // US-2634 plaza-totem-4 footing
  addBox(M.steel, 220.00, 2.60, -92.00, 1.00, 3.40, 0.80); // US-2635 plaza-totem-4 pylon
  addBox(M.holoBlue, 220.00, 3.00, -91.55, 2.60, 2.00, 0.18); // US-2636 plaza-totem-4 wayfind-panel
  H(addBox(M.neonCyan, 220.00, 4.20, -91.55, 2.80, 0.25, 0.22)); // US-2637 plaza-totem-4 header
  addBox(M.marbleDark, 220.00, 1.10, -92.00, 1.60, 0.40, 1.20); // US-2638 plaza-totem-4 collar
  H(addBox(M.winGold, 220.00, 3.00, -91.44, 1.80, 1.20, 0.10)); // US-2639 plaza-totem-4 glyph
  flicker.push(H(addBox(M.holoPink, 220.00, 2.20, -91.55, 2.2, 0.6, 0.16))); // US totem-subpanel
  addBox(M.concrete, 240.00, 0.50, -188.00, 1.40, 1.00, 1.40); // US-2640 plaza-totem-5 footing
  addBox(M.steel, 240.00, 2.60, -188.00, 1.00, 3.40, 0.80); // US-2641 plaza-totem-5 pylon
  addBox(M.holoBlue, 240.00, 3.00, -187.55, 2.60, 2.00, 0.18); // US-2642 plaza-totem-5 wayfind-panel
  H(addBox(M.neonCyan, 240.00, 4.20, -187.55, 2.80, 0.25, 0.22)); // US-2643 plaza-totem-5 header
  addBox(M.marbleDark, 240.00, 1.10, -188.00, 1.60, 0.40, 1.20); // US-2644 plaza-totem-5 collar
  H(addBox(M.winGold, 240.00, 3.00, -187.44, 1.80, 1.20, 0.10)); // US-2645 plaza-totem-5 glyph
  flicker.push(H(addBox(M.holoPink, 240.00, 2.20, -187.55, 2.2, 0.6, 0.16))); // US totem-subpanel
  addBox(M.concrete, 260.00, 0.50, -92.00, 1.40, 1.00, 1.40); // US-2646 plaza-totem-6 footing
  addBox(M.steel, 260.00, 2.60, -92.00, 1.00, 3.40, 0.80); // US-2647 plaza-totem-6 pylon
  addBox(M.holoBlue, 260.00, 3.00, -91.55, 2.60, 2.00, 0.18); // US-2648 plaza-totem-6 wayfind-panel
  H(addBox(M.neonCyan, 260.00, 4.20, -91.55, 2.80, 0.25, 0.22)); // US-2649 plaza-totem-6 header
  addBox(M.marbleDark, 260.00, 1.10, -92.00, 1.60, 0.40, 1.20); // US-2650 plaza-totem-6 collar
  H(addBox(M.winGold, 260.00, 3.00, -91.44, 1.80, 1.20, 0.10)); // US-2651 plaza-totem-6 glyph
  flicker.push(H(addBox(M.holoPink, 260.00, 2.20, -91.55, 2.2, 0.6, 0.16))); // US totem-subpanel
  addBox(M.concrete, 280.00, 0.50, -188.00, 1.40, 1.00, 1.40); // US-2652 plaza-totem-7 footing
  addBox(M.steel, 280.00, 2.60, -188.00, 1.00, 3.40, 0.80); // US-2653 plaza-totem-7 pylon
  addBox(M.holoBlue, 280.00, 3.00, -187.55, 2.60, 2.00, 0.18); // US-2654 plaza-totem-7 wayfind-panel
  H(addBox(M.neonCyan, 280.00, 4.20, -187.55, 2.80, 0.25, 0.22)); // US-2655 plaza-totem-7 header
  addBox(M.marbleDark, 280.00, 1.10, -188.00, 1.60, 0.40, 1.20); // US-2656 plaza-totem-7 collar
  H(addBox(M.winGold, 280.00, 3.00, -187.44, 1.80, 1.20, 0.10)); // US-2657 plaza-totem-7 glyph
  flicker.push(H(addBox(M.holoPink, 280.00, 2.20, -187.55, 2.2, 0.6, 0.16))); // US totem-subpanel
  addBox(M.steel, 150.00, 0.90, -84.00, 0.18, 1.00, 2.40); // US-2658 plaza-bikerack-0 hoop
  H(addBox(M.steel, 150.00, 0.45, -84.00, 0.18, 0.90, 0.18)); // US-2659 plaza-bikerack-0 foot
  addBox(M.concrete, 150.00, 0.10, -84.00, 0.60, 0.20, 2.80); // US-2660 plaza-bikerack-0 pad
  addBox(M.steel, 163.00, 0.90, -84.00, 0.18, 1.00, 2.40); // US-2661 plaza-bikerack-1 hoop
  H(addBox(M.steel, 163.00, 0.45, -84.00, 0.18, 0.90, 0.18)); // US-2662 plaza-bikerack-1 foot
  addBox(M.concrete, 163.00, 0.10, -84.00, 0.60, 0.20, 2.80); // US-2663 plaza-bikerack-1 pad
  addBox(M.steel, 176.00, 0.90, -84.00, 0.18, 1.00, 2.40); // US-2664 plaza-bikerack-2 hoop
  H(addBox(M.steel, 176.00, 0.45, -84.00, 0.18, 0.90, 0.18)); // US-2665 plaza-bikerack-2 foot
  addBox(M.concrete, 176.00, 0.10, -84.00, 0.60, 0.20, 2.80); // US-2666 plaza-bikerack-2 pad
  addBox(M.steel, 189.00, 0.90, -84.00, 0.18, 1.00, 2.40); // US-2667 plaza-bikerack-3 hoop
  H(addBox(M.steel, 189.00, 0.45, -84.00, 0.18, 0.90, 0.18)); // US-2668 plaza-bikerack-3 foot
  addBox(M.concrete, 189.00, 0.10, -84.00, 0.60, 0.20, 2.80); // US-2669 plaza-bikerack-3 pad
  addBox(M.steel, 202.00, 0.90, -84.00, 0.18, 1.00, 2.40); // US-2670 plaza-bikerack-4 hoop
  H(addBox(M.steel, 202.00, 0.45, -84.00, 0.18, 0.90, 0.18)); // US-2671 plaza-bikerack-4 foot
  addBox(M.concrete, 202.00, 0.10, -84.00, 0.60, 0.20, 2.80); // US-2672 plaza-bikerack-4 pad
  addBox(M.steel, 215.00, 0.90, -84.00, 0.18, 1.00, 2.40); // US-2673 plaza-bikerack-5 hoop
  H(addBox(M.steel, 215.00, 0.45, -84.00, 0.18, 0.90, 0.18)); // US-2674 plaza-bikerack-5 foot
  addBox(M.concrete, 215.00, 0.10, -84.00, 0.60, 0.20, 2.80); // US-2675 plaza-bikerack-5 pad
  addBox(M.steel, 228.00, 0.90, -84.00, 0.18, 1.00, 2.40); // US-2676 plaza-bikerack-6 hoop
  H(addBox(M.steel, 228.00, 0.45, -84.00, 0.18, 0.90, 0.18)); // US-2677 plaza-bikerack-6 foot
  addBox(M.concrete, 228.00, 0.10, -84.00, 0.60, 0.20, 2.80); // US-2678 plaza-bikerack-6 pad
  addBox(M.steel, 241.00, 0.90, -84.00, 0.18, 1.00, 2.40); // US-2679 plaza-bikerack-7 hoop
  H(addBox(M.steel, 241.00, 0.45, -84.00, 0.18, 0.90, 0.18)); // US-2680 plaza-bikerack-7 foot
  addBox(M.concrete, 241.00, 0.10, -84.00, 0.60, 0.20, 2.80); // US-2681 plaza-bikerack-7 pad
  addBox(M.steel, 254.00, 0.90, -84.00, 0.18, 1.00, 2.40); // US-2682 plaza-bikerack-8 hoop
  H(addBox(M.steel, 254.00, 0.45, -84.00, 0.18, 0.90, 0.18)); // US-2683 plaza-bikerack-8 foot
  addBox(M.concrete, 254.00, 0.10, -84.00, 0.60, 0.20, 2.80); // US-2684 plaza-bikerack-8 pad
  addBox(M.steel, 267.00, 0.90, -84.00, 0.18, 1.00, 2.40); // US-2685 plaza-bikerack-9 hoop
  H(addBox(M.steel, 267.00, 0.45, -84.00, 0.18, 0.90, 0.18)); // US-2686 plaza-bikerack-9 foot
  addBox(M.concrete, 267.00, 0.10, -84.00, 0.60, 0.20, 2.80); // US-2687 plaza-bikerack-9 pad
  addBox(M.steel, 270.00, 3.40, -120.00, 24.00, 0.35, 8.00); // US-2688 bus-canopy roof
  H(addBox(M.glassDark, 270.00, 3.15, -120.00, 23.00, 0.15, 7.00)); // US-2689 bus-canopy skylight
  addCyl(M.steel, 260.00, 1.70, -116.60, 0.35, 3.40); // US-2690 bus-canopy-col-0 post
  addBox(M.steel, 260.00, 0.30, -116.60, 0.70, 0.60, 0.70); // US-2691 bus-canopy-col-0 base
  addCyl(M.steel, 264.00, 1.70, -116.60, 0.35, 3.40); // US-2692 bus-canopy-col-1 post
  addBox(M.steel, 264.00, 0.30, -116.60, 0.70, 0.60, 0.70); // US-2693 bus-canopy-col-1 base
  addCyl(M.steel, 268.00, 1.70, -116.60, 0.35, 3.40); // US-2694 bus-canopy-col-2 post
  addBox(M.steel, 268.00, 0.30, -116.60, 0.70, 0.60, 0.70); // US-2695 bus-canopy-col-2 base
  addCyl(M.steel, 272.00, 1.70, -116.60, 0.35, 3.40); // US-2696 bus-canopy-col-3 post
  addBox(M.steel, 272.00, 0.30, -116.60, 0.70, 0.60, 0.70); // US-2697 bus-canopy-col-3 base
  addCyl(M.steel, 276.00, 1.70, -116.60, 0.35, 3.40); // US-2698 bus-canopy-col-4 post
  addBox(M.steel, 276.00, 0.30, -116.60, 0.70, 0.60, 0.70); // US-2699 bus-canopy-col-4 base
  addCyl(M.steel, 280.00, 1.70, -116.60, 0.35, 3.40); // US-2700 bus-canopy-col-5 post
  addBox(M.steel, 280.00, 0.30, -116.60, 0.70, 0.60, 0.70); // US-2701 bus-canopy-col-5 base
  addBox(M.holoBlue, 270.00, 2.60, -123.80, 12.00, 1.60, 0.20); // US-2702 bus-canopy arrivals-board
  H(addBox(M.neonCyan, 270.00, 3.60, -123.80, 12.40, 0.25, 0.25)); // US-2703 bus-canopy board-header
  addCyl(M.steel, 146.00, 2.60, -198.00, 0.30, 3.40); // US-2704 plaza-lamp-0 post
  H(addSphere(M.lampGlow, 146.00, 4.50, -198.00, 0.90, 0.90, 0.90)); // US-2705 plaza-lamp-0 globe
  addBox(M.steel, 146.00, 1.00, -198.00, 0.60, 0.50, 0.60); // US-2706 plaza-lamp-0 base
  H(addBox(M.neonGold, 146.00, 4.00, -198.00, 0.50, 0.20, 0.50)); // US-2707 plaza-lamp-0 collar
  addCyl(M.steel, 164.00, 2.60, -198.00, 0.30, 3.40); // US-2708 plaza-lamp-1 post
  H(addSphere(M.lampGlow, 164.00, 4.50, -198.00, 0.90, 0.90, 0.90)); // US-2709 plaza-lamp-1 globe
  addBox(M.steel, 164.00, 1.00, -198.00, 0.60, 0.50, 0.60); // US-2710 plaza-lamp-1 base
  H(addBox(M.neonGold, 164.00, 4.00, -198.00, 0.50, 0.20, 0.50)); // US-2711 plaza-lamp-1 collar
  addCyl(M.steel, 182.00, 2.60, -198.00, 0.30, 3.40); // US-2712 plaza-lamp-2 post
  H(addSphere(M.lampGlow, 182.00, 4.50, -198.00, 0.90, 0.90, 0.90)); // US-2713 plaza-lamp-2 globe
  addBox(M.steel, 182.00, 1.00, -198.00, 0.60, 0.50, 0.60); // US-2714 plaza-lamp-2 base
  H(addBox(M.neonGold, 182.00, 4.00, -198.00, 0.50, 0.20, 0.50)); // US-2715 plaza-lamp-2 collar
  addCyl(M.steel, 200.00, 2.60, -198.00, 0.30, 3.40); // US-2716 plaza-lamp-3 post
  H(addSphere(M.lampGlow, 200.00, 4.50, -198.00, 0.90, 0.90, 0.90)); // US-2717 plaza-lamp-3 globe
  addBox(M.steel, 200.00, 1.00, -198.00, 0.60, 0.50, 0.60); // US-2718 plaza-lamp-3 base
  H(addBox(M.neonGold, 200.00, 4.00, -198.00, 0.50, 0.20, 0.50)); // US-2719 plaza-lamp-3 collar
  addCyl(M.steel, 218.00, 2.60, -198.00, 0.30, 3.40); // US-2720 plaza-lamp-4 post
  H(addSphere(M.lampGlow, 218.00, 4.50, -198.00, 0.90, 0.90, 0.90)); // US-2721 plaza-lamp-4 globe
  addBox(M.steel, 218.00, 1.00, -198.00, 0.60, 0.50, 0.60); // US-2722 plaza-lamp-4 base
  H(addBox(M.neonGold, 218.00, 4.00, -198.00, 0.50, 0.20, 0.50)); // US-2723 plaza-lamp-4 collar
  addCyl(M.steel, 236.00, 2.60, -198.00, 0.30, 3.40); // US-2724 plaza-lamp-5 post
  H(addSphere(M.lampGlow, 236.00, 4.50, -198.00, 0.90, 0.90, 0.90)); // US-2725 plaza-lamp-5 globe
  addBox(M.steel, 236.00, 1.00, -198.00, 0.60, 0.50, 0.60); // US-2726 plaza-lamp-5 base
  H(addBox(M.neonGold, 236.00, 4.00, -198.00, 0.50, 0.20, 0.50)); // US-2727 plaza-lamp-5 collar
  addCyl(M.steel, 254.00, 2.60, -198.00, 0.30, 3.40); // US-2728 plaza-lamp-6 post
  H(addSphere(M.lampGlow, 254.00, 4.50, -198.00, 0.90, 0.90, 0.90)); // US-2729 plaza-lamp-6 globe
  addBox(M.steel, 254.00, 1.00, -198.00, 0.60, 0.50, 0.60); // US-2730 plaza-lamp-6 base
  H(addBox(M.neonGold, 254.00, 4.00, -198.00, 0.50, 0.20, 0.50)); // US-2731 plaza-lamp-6 collar
  addCyl(M.steel, 272.00, 2.60, -198.00, 0.30, 3.40); // US-2732 plaza-lamp-7 post
  H(addSphere(M.lampGlow, 272.00, 4.50, -198.00, 0.90, 0.90, 0.90)); // US-2733 plaza-lamp-7 globe
  addBox(M.steel, 272.00, 1.00, -198.00, 0.60, 0.50, 0.60); // US-2734 plaza-lamp-7 base
  H(addBox(M.neonGold, 272.00, 4.00, -198.00, 0.50, 0.20, 0.50)); // US-2735 plaza-lamp-7 collar
  // Gameplay-distance silhouette: portico, clock tower, train shed (always on)
  addBox(M.neonGold, 210.00, 21.2, -204.00, 138.00, 0.55, 0.55); // US-hero-portico-crown
  addBox(M.neonCyan, 210.00, 62.00, -212.40, 10.00, 10.00, 0.65); // US-hero-clock-face-ring-S
  addBox(M.neonCyan, 210.00, 62.00, -227.60, 10.00, 10.00, 0.65); // US-hero-clock-face-ring-N
  addSphere(M.lampGlow, 210.00, 88.00, -220.00, 3.60, 3.60, 3.60); // US-hero-tower-finial
  addBox(M.neonCyan, 210.00, 11.8, -310.00, 210.00, 0.50, 0.50); // US-hero-shed-ridge
  for (let pci = 0; pci < 10; pci++) {
    addBox(M.neonGold, 151.50 + pci * 13.00, 17.2, -204.00, 0.45, 3.2, 0.45); // US-hero-col-cap
  }
  if (DETAIL >= 1) {
    animated.push((t) => { const on = (t % 2.4) < 2.0; for (let k = 0; k < flicker.length; k++) { const m = flicker[k]; if (m) m.isVisible = on || (k % 4 !== 0); } });
  }
  let usLastDetail = -2;
  animated.push((t, dt, view, detail) => {
    const d = (typeof detail === 'number') ? detail : ((view && typeof view.detail === 'number') ? view.detail : DETAIL);
    if (d !== usLastDetail) {
      usLastDetail = d;
      const showHeavy = d >= 1;
      for (let i = 0; i < heavyDetail.length; i++) heavyDetail[i].setEnabled(showHeavy);
    }
  });
  stats.plaza = 1;
  stats.anchor = { x: UX, z: UZ };
  } // end skip guard
  addSurfaceBox(UX, 0.2, UZ+110.0, 190, 0.4, 150, 0, { kind: 'plaza_walk' });
  addAABBCollider(UX, 8.0, UZ-60.0, 120, 16.0, 170, { kind: 'station_keepout' });
  void ROADS; void CIRCLES; void DISTRICTS; void BUILDING_ZONES;
  void LANDMARKS; void getDistrictAt; void registerChunkMesh; void towers;
  void getPotomacCenterZ; void getPotomacHalfWidth;
  return {
    ...stats,
    heavy: heavyDetail.length,
    setDetail(d) {
      const showHeavy = d >= 1;
      for (let i = 0; i < heavyDetail.length; i++) heavyDetail[i].setEnabled(showHeavy);
    }
  };
}

