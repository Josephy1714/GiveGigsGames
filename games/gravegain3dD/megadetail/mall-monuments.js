// GraveGain 3dD - National Mall monuments megadetail (generated, deterministic).
// KIT contract: entry buildMallMonuments(api) takes the applyHyperDensity api object;
// ONLY shared M.* materials; static instances via addBox/addCyl/addSphere (auto frozen,
// unpickable, chunk-registered); repeats via instancing; seeded rand() stream only;
// per-frame work pushed into animated[]; DETAIL flag gates heavy trim at build + runtime.
export function buildMallMonuments(api) {
  const { scene, BABYLON, M, addBox, addCyl, addSphere, addDynBox, addDynCyl, addSurfaceBox, addAABBCollider,
    ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, LANDMARKS,
    getPotomacCenterZ, getPotomacHalfWidth, getDistrictAt,
    rand, isWaterAt, isPointInAnyCircle, registerChunkMesh, towers = [], animated = [] } = api;
  const R = () => rand();
  const BD = (api && typeof api.detail === 'number') ? api.detail : 3;
  const heavyDetail = [];
  const H = (m) => { heavyDetail.push(m); return m; };
  const flagWavers = [];
  const stats = { spire: 0, pool: 0, colonnade: 0, museums: 0, flags: 0, memorials: 0, terraces: 0, scatter: 0 };

  // ============ 1. MONUMENT SPIRE (staged setbacks + capstone beacon) at (-560, 0) ============
  addBox(M.sidewalk, -560.00, 0.25, 0.00, 120.00, 0.50, 120.00); // MM-0001 spire-plaza-step-ring-0 tread
  addSurfaceBox(-560, 0.25, 0, 120, 0.5, 120); // MM-COLLIDER walkable top
  addBox(M.capitolPlaza, -560.00, 0.75, 0.00, 108.00, 0.50, 108.00); // MM-0002 spire-plaza-step-ring-1 tread
  addSurfaceBox(-560, 0.75, 0, 108, 0.5, 108); // MM-COLLIDER walkable top
  addBox(M.sidewalk, -560.00, 1.25, 0.00, 96.00, 0.50, 96.00); // MM-0003 spire-plaza-step-ring-2 tread
  addSurfaceBox(-560, 1.25, 0, 96, 0.5, 96); // MM-COLLIDER walkable top
  addBox(M.capitolPlaza, -560.00, 1.75, 0.00, 84.00, 0.50, 84.00); // MM-0004 spire-plaza-step-ring-3 tread
  addSurfaceBox(-560, 1.75, 0, 84, 0.5, 84); // MM-COLLIDER walkable top
  addBox(M.sidewalk, -560.00, 2.25, 0.00, 72.00, 0.50, 72.00); // MM-0005 spire-plaza-step-ring-4 tread
  addSurfaceBox(-560, 2.25, 0, 72, 0.5, 72); // MM-COLLIDER walkable top
  addBox(M.capitolPlaza, -560.00, 2.75, 0.00, 60.00, 0.50, 60.00); // MM-0006 spire-plaza-step-ring-5 tread
  addSurfaceBox(-560, 2.75, 0, 60, 0.5, 60); // MM-COLLIDER walkable top
  addBox(M.marble, -560.00, 8.00, 0.00, 30.00, 10.00, 30.00, 0, true, { kind: 'civic', vaultable: false }); // MM-0007 spire-base-block mass
  // Gameplay silhouette: spire corner beacons (always visible, not H-gated)
  addBox(M.neonCyan, -574.50, 72.00, 0.00, 0.50, 128.00, 0.50); // MM-spire-edge-W
  addBox(M.neonCyan, -545.50, 72.00, 0.00, 0.50, 128.00, 0.50); // MM-spire-edge-E
  addBox(M.neonCyan, -560.00, 72.00, 14.50, 0.50, 128.00, 0.50); // MM-spire-edge-S
  addBox(M.neonCyan, -560.00, 72.00, -14.50, 0.50, 128.00, 0.50); // MM-spire-edge-N
  addBox(M.marbleDark, -560.00, 13.40, 0.00, 32.00, 1.20, 32.00); // MM-0008 spire-base-cap-cornice
  H(addBox(M.winGold, -570.50, 10.60, 15.15, 2.00, 1.60, 0.25)); // MM-0009 spire-frieze-engraved-panel-S0
  H(addBox(M.winGold, -567.50, 10.60, 15.15, 2.00, 1.60, 0.25)); // MM-0010 spire-frieze-engraved-panel-S1
  H(addBox(M.winGold, -564.50, 10.60, 15.15, 2.00, 1.60, 0.25)); // MM-0011 spire-frieze-engraved-panel-S2
  H(addBox(M.winGold, -561.50, 10.60, 15.15, 2.00, 1.60, 0.25)); // MM-0012 spire-frieze-engraved-panel-S3
  H(addBox(M.winGold, -558.50, 10.60, 15.15, 2.00, 1.60, 0.25)); // MM-0013 spire-frieze-engraved-panel-S4
  H(addBox(M.winGold, -555.50, 10.60, 15.15, 2.00, 1.60, 0.25)); // MM-0014 spire-frieze-engraved-panel-S5
  H(addBox(M.winGold, -552.50, 10.60, 15.15, 2.00, 1.60, 0.25)); // MM-0015 spire-frieze-engraved-panel-S6
  H(addBox(M.winGold, -549.50, 10.60, 15.15, 2.00, 1.60, 0.25)); // MM-0016 spire-frieze-engraved-panel-S7
  H(addBox(M.winGold, -570.50, 10.60, -15.15, 2.00, 1.60, 0.25)); // MM-0017 spire-frieze-engraved-panel-N0
  H(addBox(M.winGold, -567.50, 10.60, -15.15, 2.00, 1.60, 0.25)); // MM-0018 spire-frieze-engraved-panel-N1
  H(addBox(M.winGold, -564.50, 10.60, -15.15, 2.00, 1.60, 0.25)); // MM-0019 spire-frieze-engraved-panel-N2
  H(addBox(M.winGold, -561.50, 10.60, -15.15, 2.00, 1.60, 0.25)); // MM-0020 spire-frieze-engraved-panel-N3
  H(addBox(M.winGold, -558.50, 10.60, -15.15, 2.00, 1.60, 0.25)); // MM-0021 spire-frieze-engraved-panel-N4
  H(addBox(M.winGold, -555.50, 10.60, -15.15, 2.00, 1.60, 0.25)); // MM-0022 spire-frieze-engraved-panel-N5
  H(addBox(M.winGold, -552.50, 10.60, -15.15, 2.00, 1.60, 0.25)); // MM-0023 spire-frieze-engraved-panel-N6
  H(addBox(M.winGold, -549.50, 10.60, -15.15, 2.00, 1.60, 0.25)); // MM-0024 spire-frieze-engraved-panel-N7
  H(addBox(M.winGold, -544.85, 10.60, -10.50, 0.25, 1.60, 2.00)); // MM-0025 spire-frieze-engraved-panel-E0
  H(addBox(M.winGold, -544.85, 10.60, -7.50, 0.25, 1.60, 2.00)); // MM-0026 spire-frieze-engraved-panel-E1
  H(addBox(M.winGold, -544.85, 10.60, -4.50, 0.25, 1.60, 2.00)); // MM-0027 spire-frieze-engraved-panel-E2
  H(addBox(M.winGold, -544.85, 10.60, -1.50, 0.25, 1.60, 2.00)); // MM-0028 spire-frieze-engraved-panel-E3
  H(addBox(M.winGold, -544.85, 10.60, 1.50, 0.25, 1.60, 2.00)); // MM-0029 spire-frieze-engraved-panel-E4
  H(addBox(M.winGold, -544.85, 10.60, 4.50, 0.25, 1.60, 2.00)); // MM-0030 spire-frieze-engraved-panel-E5
  H(addBox(M.winGold, -544.85, 10.60, 7.50, 0.25, 1.60, 2.00)); // MM-0031 spire-frieze-engraved-panel-E6
  H(addBox(M.winGold, -544.85, 10.60, 10.50, 0.25, 1.60, 2.00)); // MM-0032 spire-frieze-engraved-panel-E7
  H(addBox(M.winGold, -575.15, 10.60, -10.50, 0.25, 1.60, 2.00)); // MM-0033 spire-frieze-engraved-panel-W0
  H(addBox(M.winGold, -575.15, 10.60, -7.50, 0.25, 1.60, 2.00)); // MM-0034 spire-frieze-engraved-panel-W1
  H(addBox(M.winGold, -575.15, 10.60, -4.50, 0.25, 1.60, 2.00)); // MM-0035 spire-frieze-engraved-panel-W2
  H(addBox(M.winGold, -575.15, 10.60, -1.50, 0.25, 1.60, 2.00)); // MM-0036 spire-frieze-engraved-panel-W3
  H(addBox(M.winGold, -575.15, 10.60, 1.50, 0.25, 1.60, 2.00)); // MM-0037 spire-frieze-engraved-panel-W4
  H(addBox(M.winGold, -575.15, 10.60, 4.50, 0.25, 1.60, 2.00)); // MM-0038 spire-frieze-engraved-panel-W5
  H(addBox(M.winGold, -575.15, 10.60, 7.50, 0.25, 1.60, 2.00)); // MM-0039 spire-frieze-engraved-panel-W6
  H(addBox(M.winGold, -575.15, 10.60, 10.50, 0.25, 1.60, 2.00)); // MM-0040 spire-frieze-engraved-panel-W7
  addBox(M.marble, -560.00, 17.50, 0.00, 22.00, 9.00, 22.00, 0, true, { kind: 'civic' }); // MM-0041 spire-shaft-tier-00 staged-setback-core
  addBox(M.marbleDark, -560.00, 22.40, 0.00, 23.40, 1.00, 23.40); // MM-0042 spire-tier-00 belt-course-cornice
  addBox(M.steel, -549.30, 17.50, 10.70, 0.70, 9.00, 0.70); // MM-0043 spire-tier-00 corner-pilaster-0
  addBox(M.steel, -549.30, 17.50, -10.70, 0.70, 9.00, 0.70); // MM-0044 spire-tier-00 corner-pilaster-1
  addBox(M.steel, -570.70, 17.50, 10.70, 0.70, 9.00, 0.70); // MM-0045 spire-tier-00 corner-pilaster-2
  addBox(M.steel, -570.70, 17.50, -10.70, 0.70, 9.00, 0.70); // MM-0046 spire-tier-00 corner-pilaster-3
  H(addBox(M.glassDark, -560.00, 18.00, 11.12, 12.10, 2.20, 0.25)); // MM-0047 spire-tier-00 inset-panel-S
  H(addBox(M.glassDark, -560.00, 18.00, -11.12, 12.10, 2.20, 0.25)); // MM-0048 spire-tier-00 inset-panel-N
  H(addBox(M.glassDark, -548.88, 18.00, 0.00, 0.25, 2.20, 12.10)); // MM-0049 spire-tier-00 inset-panel-E
  H(addBox(M.glassDark, -571.12, 18.00, 0.00, 0.25, 2.20, 12.10)); // MM-0050 spire-tier-00 inset-panel-W
  addBox(M.marbleDark, -560.00, 26.90, 0.00, 20.60, 9.00, 20.60); // MM-0051 spire-shaft-tier-01 staged-setback-core
  addAABBCollider(-560, 26.9, 0, 20.6, 9, 20.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -560.00, 31.80, 0.00, 22.00, 1.00, 22.00); // MM-0052 spire-tier-01 belt-course-cornice
  addBox(M.steel, -550.00, 26.90, 10.00, 0.70, 9.00, 0.70); // MM-0053 spire-tier-01 corner-pilaster-0
  addBox(M.steel, -550.00, 26.90, -10.00, 0.70, 9.00, 0.70); // MM-0054 spire-tier-01 corner-pilaster-1
  addBox(M.steel, -570.00, 26.90, 10.00, 0.70, 9.00, 0.70); // MM-0055 spire-tier-01 corner-pilaster-2
  addBox(M.steel, -570.00, 26.90, -10.00, 0.70, 9.00, 0.70); // MM-0056 spire-tier-01 corner-pilaster-3
  H(addBox(M.glassDark, -560.00, 27.40, 10.42, 11.33, 2.20, 0.25)); // MM-0057 spire-tier-01 inset-panel-S
  H(addBox(M.glassDark, -560.00, 27.40, -10.42, 11.33, 2.20, 0.25)); // MM-0058 spire-tier-01 inset-panel-N
  H(addBox(M.glassDark, -549.58, 27.40, 0.00, 0.25, 2.20, 11.33)); // MM-0059 spire-tier-01 inset-panel-E
  H(addBox(M.glassDark, -570.42, 27.40, 0.00, 0.25, 2.20, 11.33)); // MM-0060 spire-tier-01 inset-panel-W
  addBox(M.marble, -560.00, 36.30, 0.00, 19.20, 9.00, 19.20); // MM-0061 spire-shaft-tier-02 staged-setback-core
  addAABBCollider(-560, 36.3, 0, 19.2, 9, 19.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -560.00, 41.20, 0.00, 20.60, 1.00, 20.60); // MM-0062 spire-tier-02 belt-course-cornice
  addBox(M.steel, -550.70, 36.30, 9.30, 0.70, 9.00, 0.70); // MM-0063 spire-tier-02 corner-pilaster-0
  addBox(M.steel, -550.70, 36.30, -9.30, 0.70, 9.00, 0.70); // MM-0064 spire-tier-02 corner-pilaster-1
  addBox(M.steel, -569.30, 36.30, 9.30, 0.70, 9.00, 0.70); // MM-0065 spire-tier-02 corner-pilaster-2
  addBox(M.steel, -569.30, 36.30, -9.30, 0.70, 9.00, 0.70); // MM-0066 spire-tier-02 corner-pilaster-3
  H(addBox(M.glassDark, -560.00, 36.80, 9.72, 10.56, 2.20, 0.25)); // MM-0067 spire-tier-02 inset-panel-S
  H(addBox(M.glassDark, -560.00, 36.80, -9.72, 10.56, 2.20, 0.25)); // MM-0068 spire-tier-02 inset-panel-N
  H(addBox(M.glassDark, -550.28, 36.80, 0.00, 0.25, 2.20, 10.56)); // MM-0069 spire-tier-02 inset-panel-E
  H(addBox(M.glassDark, -569.72, 36.80, 0.00, 0.25, 2.20, 10.56)); // MM-0070 spire-tier-02 inset-panel-W
  addBox(M.marbleDark, -560.00, 45.70, 0.00, 17.80, 9.00, 17.80); // MM-0071 spire-shaft-tier-03 staged-setback-core
  addAABBCollider(-560, 45.7, 0, 17.8, 9, 17.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -560.00, 50.60, 0.00, 19.20, 1.00, 19.20); // MM-0072 spire-tier-03 belt-course-cornice
  addBox(M.steel, -551.40, 45.70, 8.60, 0.70, 9.00, 0.70); // MM-0073 spire-tier-03 corner-pilaster-0
  addBox(M.steel, -551.40, 45.70, -8.60, 0.70, 9.00, 0.70); // MM-0074 spire-tier-03 corner-pilaster-1
  addBox(M.steel, -568.60, 45.70, 8.60, 0.70, 9.00, 0.70); // MM-0075 spire-tier-03 corner-pilaster-2
  addBox(M.steel, -568.60, 45.70, -8.60, 0.70, 9.00, 0.70); // MM-0076 spire-tier-03 corner-pilaster-3
  H(addBox(M.glassDark, -560.00, 46.20, 9.02, 9.79, 2.20, 0.25)); // MM-0077 spire-tier-03 inset-panel-S
  H(addBox(M.glassDark, -560.00, 46.20, -9.02, 9.79, 2.20, 0.25)); // MM-0078 spire-tier-03 inset-panel-N
  H(addBox(M.glassDark, -550.98, 46.20, 0.00, 0.25, 2.20, 9.79)); // MM-0079 spire-tier-03 inset-panel-E
  H(addBox(M.glassDark, -569.02, 46.20, 0.00, 0.25, 2.20, 9.79)); // MM-0080 spire-tier-03 inset-panel-W
  addBox(M.marble, -560.00, 55.10, 0.00, 16.40, 9.00, 16.40); // MM-0081 spire-shaft-tier-04 staged-setback-core
  addAABBCollider(-560, 55.1, 0, 16.4, 9, 16.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -560.00, 60.00, 0.00, 17.80, 1.00, 17.80); // MM-0082 spire-tier-04 belt-course-cornice
  addBox(M.steel, -552.10, 55.10, 7.90, 0.70, 9.00, 0.70); // MM-0083 spire-tier-04 corner-pilaster-0
  addBox(M.steel, -552.10, 55.10, -7.90, 0.70, 9.00, 0.70); // MM-0084 spire-tier-04 corner-pilaster-1
  addBox(M.steel, -567.90, 55.10, 7.90, 0.70, 9.00, 0.70); // MM-0085 spire-tier-04 corner-pilaster-2
  addBox(M.steel, -567.90, 55.10, -7.90, 0.70, 9.00, 0.70); // MM-0086 spire-tier-04 corner-pilaster-3
  H(addBox(M.glassDark, -560.00, 55.60, 8.32, 9.02, 2.20, 0.25)); // MM-0087 spire-tier-04 inset-panel-S
  H(addBox(M.glassDark, -560.00, 55.60, -8.32, 9.02, 2.20, 0.25)); // MM-0088 spire-tier-04 inset-panel-N
  H(addBox(M.glassDark, -551.68, 55.60, 0.00, 0.25, 2.20, 9.02)); // MM-0089 spire-tier-04 inset-panel-E
  H(addBox(M.glassDark, -568.32, 55.60, 0.00, 0.25, 2.20, 9.02)); // MM-0090 spire-tier-04 inset-panel-W
  addBox(M.marbleDark, -560.00, 64.50, 0.00, 15.00, 9.00, 15.00); // MM-0091 spire-shaft-tier-05 staged-setback-core
  addAABBCollider(-560, 64.5, 0, 15, 9, 15, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -560.00, 69.40, 0.00, 16.40, 1.00, 16.40); // MM-0092 spire-tier-05 belt-course-cornice
  addBox(M.steel, -552.80, 64.50, 7.20, 0.70, 9.00, 0.70); // MM-0093 spire-tier-05 corner-pilaster-0
  addBox(M.steel, -552.80, 64.50, -7.20, 0.70, 9.00, 0.70); // MM-0094 spire-tier-05 corner-pilaster-1
  addBox(M.steel, -567.20, 64.50, 7.20, 0.70, 9.00, 0.70); // MM-0095 spire-tier-05 corner-pilaster-2
  addBox(M.steel, -567.20, 64.50, -7.20, 0.70, 9.00, 0.70); // MM-0096 spire-tier-05 corner-pilaster-3
  H(addBox(M.glassDark, -560.00, 65.00, 7.62, 8.25, 2.20, 0.25)); // MM-0097 spire-tier-05 inset-panel-S
  H(addBox(M.glassDark, -560.00, 65.00, -7.62, 8.25, 2.20, 0.25)); // MM-0098 spire-tier-05 inset-panel-N
  H(addBox(M.glassDark, -552.38, 65.00, 0.00, 0.25, 2.20, 8.25)); // MM-0099 spire-tier-05 inset-panel-E
  H(addBox(M.glassDark, -567.62, 65.00, 0.00, 0.25, 2.20, 8.25)); // MM-0100 spire-tier-05 inset-panel-W
  addBox(M.marble, -560.00, 73.90, 0.00, 13.60, 9.00, 13.60); // MM-0101 spire-shaft-tier-06 staged-setback-core
  addAABBCollider(-560, 73.9, 0, 13.6, 9, 13.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -560.00, 78.80, 0.00, 15.00, 1.00, 15.00); // MM-0102 spire-tier-06 belt-course-cornice
  addBox(M.steel, -553.50, 73.90, 6.50, 0.70, 9.00, 0.70); // MM-0103 spire-tier-06 corner-pilaster-0
  addBox(M.steel, -553.50, 73.90, -6.50, 0.70, 9.00, 0.70); // MM-0104 spire-tier-06 corner-pilaster-1
  addBox(M.steel, -566.50, 73.90, 6.50, 0.70, 9.00, 0.70); // MM-0105 spire-tier-06 corner-pilaster-2
  addBox(M.steel, -566.50, 73.90, -6.50, 0.70, 9.00, 0.70); // MM-0106 spire-tier-06 corner-pilaster-3
  H(addBox(M.glassDark, -560.00, 74.40, 6.92, 7.48, 2.20, 0.25)); // MM-0107 spire-tier-06 inset-panel-S
  H(addBox(M.glassDark, -560.00, 74.40, -6.92, 7.48, 2.20, 0.25)); // MM-0108 spire-tier-06 inset-panel-N
  H(addBox(M.glassDark, -553.08, 74.40, 0.00, 0.25, 2.20, 7.48)); // MM-0109 spire-tier-06 inset-panel-E
  H(addBox(M.glassDark, -566.92, 74.40, 0.00, 0.25, 2.20, 7.48)); // MM-0110 spire-tier-06 inset-panel-W
  addBox(M.marbleDark, -560.00, 83.30, 0.00, 12.20, 9.00, 12.20); // MM-0111 spire-shaft-tier-07 staged-setback-core
  addAABBCollider(-560, 83.3, 0, 12.2, 9, 12.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -560.00, 88.20, 0.00, 13.60, 1.00, 13.60); // MM-0112 spire-tier-07 belt-course-cornice
  addBox(M.steel, -554.20, 83.30, 5.80, 0.70, 9.00, 0.70); // MM-0113 spire-tier-07 corner-pilaster-0
  addBox(M.steel, -554.20, 83.30, -5.80, 0.70, 9.00, 0.70); // MM-0114 spire-tier-07 corner-pilaster-1
  addBox(M.steel, -565.80, 83.30, 5.80, 0.70, 9.00, 0.70); // MM-0115 spire-tier-07 corner-pilaster-2
  addBox(M.steel, -565.80, 83.30, -5.80, 0.70, 9.00, 0.70); // MM-0116 spire-tier-07 corner-pilaster-3
  H(addBox(M.glassDark, -560.00, 83.80, 6.22, 6.71, 2.20, 0.25)); // MM-0117 spire-tier-07 inset-panel-S
  H(addBox(M.glassDark, -560.00, 83.80, -6.22, 6.71, 2.20, 0.25)); // MM-0118 spire-tier-07 inset-panel-N
  H(addBox(M.glassDark, -553.78, 83.80, 0.00, 0.25, 2.20, 6.71)); // MM-0119 spire-tier-07 inset-panel-E
  H(addBox(M.glassDark, -566.22, 83.80, 0.00, 0.25, 2.20, 6.71)); // MM-0120 spire-tier-07 inset-panel-W
  addBox(M.marble, -560.00, 92.70, 0.00, 10.80, 9.00, 10.80); // MM-0121 spire-shaft-tier-08 staged-setback-core
  addAABBCollider(-560, 92.7, 0, 10.8, 9, 10.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -560.00, 97.60, 0.00, 12.20, 1.00, 12.20); // MM-0122 spire-tier-08 belt-course-cornice
  addBox(M.steel, -554.90, 92.70, 5.10, 0.70, 9.00, 0.70); // MM-0123 spire-tier-08 corner-pilaster-0
  addBox(M.steel, -554.90, 92.70, -5.10, 0.70, 9.00, 0.70); // MM-0124 spire-tier-08 corner-pilaster-1
  addBox(M.steel, -565.10, 92.70, 5.10, 0.70, 9.00, 0.70); // MM-0125 spire-tier-08 corner-pilaster-2
  addBox(M.steel, -565.10, 92.70, -5.10, 0.70, 9.00, 0.70); // MM-0126 spire-tier-08 corner-pilaster-3
  H(addBox(M.glassDark, -560.00, 93.20, 5.52, 5.94, 2.20, 0.25)); // MM-0127 spire-tier-08 inset-panel-S
  H(addBox(M.glassDark, -560.00, 93.20, -5.52, 5.94, 2.20, 0.25)); // MM-0128 spire-tier-08 inset-panel-N
  H(addBox(M.glassDark, -554.48, 93.20, 0.00, 0.25, 2.20, 5.94)); // MM-0129 spire-tier-08 inset-panel-E
  H(addBox(M.glassDark, -565.52, 93.20, 0.00, 0.25, 2.20, 5.94)); // MM-0130 spire-tier-08 inset-panel-W
  addBox(M.marbleDark, -560.00, 102.10, 0.00, 9.40, 9.00, 9.40); // MM-0131 spire-shaft-tier-09 staged-setback-core
  addAABBCollider(-560, 102.1, 0, 9.4, 9, 9.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -560.00, 107.00, 0.00, 10.80, 1.00, 10.80); // MM-0132 spire-tier-09 belt-course-cornice
  addBox(M.steel, -555.60, 102.10, 4.40, 0.70, 9.00, 0.70); // MM-0133 spire-tier-09 corner-pilaster-0
  addBox(M.steel, -555.60, 102.10, -4.40, 0.70, 9.00, 0.70); // MM-0134 spire-tier-09 corner-pilaster-1
  addBox(M.steel, -564.40, 102.10, 4.40, 0.70, 9.00, 0.70); // MM-0135 spire-tier-09 corner-pilaster-2
  addBox(M.steel, -564.40, 102.10, -4.40, 0.70, 9.00, 0.70); // MM-0136 spire-tier-09 corner-pilaster-3
  H(addBox(M.glassDark, -560.00, 102.60, 4.82, 5.17, 2.20, 0.25)); // MM-0137 spire-tier-09 inset-panel-S
  H(addBox(M.glassDark, -560.00, 102.60, -4.82, 5.17, 2.20, 0.25)); // MM-0138 spire-tier-09 inset-panel-N
  H(addBox(M.glassDark, -555.18, 102.60, 0.00, 0.25, 2.20, 5.17)); // MM-0139 spire-tier-09 inset-panel-E
  H(addBox(M.glassDark, -564.82, 102.60, 0.00, 0.25, 2.20, 5.17)); // MM-0140 spire-tier-09 inset-panel-W
  addBox(M.marble, -560.00, 111.50, 0.00, 8.00, 9.00, 8.00); // MM-0141 spire-shaft-tier-10 staged-setback-core
  addAABBCollider(-560, 111.5, 0, 8, 9, 8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -560.00, 116.40, 0.00, 9.40, 1.00, 9.40); // MM-0142 spire-tier-10 belt-course-cornice
  addBox(M.steel, -556.30, 111.50, 3.70, 0.70, 9.00, 0.70); // MM-0143 spire-tier-10 corner-pilaster-0
  addBox(M.steel, -556.30, 111.50, -3.70, 0.70, 9.00, 0.70); // MM-0144 spire-tier-10 corner-pilaster-1
  addBox(M.steel, -563.70, 111.50, 3.70, 0.70, 9.00, 0.70); // MM-0145 spire-tier-10 corner-pilaster-2
  addBox(M.steel, -563.70, 111.50, -3.70, 0.70, 9.00, 0.70); // MM-0146 spire-tier-10 corner-pilaster-3
  H(addBox(M.glassDark, -560.00, 112.00, 4.12, 4.40, 2.20, 0.25)); // MM-0147 spire-tier-10 inset-panel-S
  H(addBox(M.glassDark, -560.00, 112.00, -4.12, 4.40, 2.20, 0.25)); // MM-0148 spire-tier-10 inset-panel-N
  H(addBox(M.glassDark, -555.88, 112.00, 0.00, 0.25, 2.20, 4.40)); // MM-0149 spire-tier-10 inset-panel-E
  H(addBox(M.glassDark, -564.12, 112.00, 0.00, 0.25, 2.20, 4.40)); // MM-0150 spire-tier-10 inset-panel-W
  addBox(M.marbleDark, -560.00, 120.90, 0.00, 6.60, 9.00, 6.60); // MM-0151 spire-shaft-tier-11 staged-setback-core
  addAABBCollider(-560, 120.9, 0, 6.6, 9, 6.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -560.00, 125.80, 0.00, 8.00, 1.00, 8.00); // MM-0152 spire-tier-11 belt-course-cornice
  addBox(M.steel, -557.00, 120.90, 3.00, 0.70, 9.00, 0.70); // MM-0153 spire-tier-11 corner-pilaster-0
  addBox(M.steel, -557.00, 120.90, -3.00, 0.70, 9.00, 0.70); // MM-0154 spire-tier-11 corner-pilaster-1
  addBox(M.steel, -563.00, 120.90, 3.00, 0.70, 9.00, 0.70); // MM-0155 spire-tier-11 corner-pilaster-2
  addBox(M.steel, -563.00, 120.90, -3.00, 0.70, 9.00, 0.70); // MM-0156 spire-tier-11 corner-pilaster-3
  H(addBox(M.glassDark, -560.00, 121.40, 3.42, 3.63, 2.20, 0.25)); // MM-0157 spire-tier-11 inset-panel-S
  H(addBox(M.glassDark, -560.00, 121.40, -3.42, 3.63, 2.20, 0.25)); // MM-0158 spire-tier-11 inset-panel-N
  H(addBox(M.glassDark, -556.58, 121.40, 0.00, 0.25, 2.20, 3.63)); // MM-0159 spire-tier-11 inset-panel-E
  H(addBox(M.glassDark, -563.42, 121.40, 0.00, 0.25, 2.20, 3.63)); // MM-0160 spire-tier-11 inset-panel-W
  addBox(M.marble, -560.00, 126.40, 0.00, 8.00, 1.30, 8.00); // MM-0161 spire-pyramidion-slab-0
  addBox(M.marble, -560.00, 127.75, 0.00, 7.05, 1.30, 7.05); // MM-0162 spire-pyramidion-slab-1
  addBox(M.marble, -560.00, 129.10, 0.00, 6.10, 1.30, 6.10); // MM-0163 spire-pyramidion-slab-2
  addBox(M.marble, -560.00, 130.45, 0.00, 5.15, 1.30, 5.15); // MM-0164 spire-pyramidion-slab-3
  addBox(M.marble, -560.00, 131.80, 0.00, 4.20, 1.30, 4.20); // MM-0165 spire-pyramidion-slab-4
  addBox(M.marble, -560.00, 133.15, 0.00, 3.25, 1.30, 3.25); // MM-0166 spire-pyramidion-slab-5
  addBox(M.marble, -560.00, 134.50, 0.00, 2.30, 1.30, 2.30); // MM-0167 spire-pyramidion-slab-6
  addBox(M.marble, -560.00, 135.85, 0.00, 1.35, 1.30, 1.35); // MM-0168 spire-pyramidion-slab-7
  addBox(M.neonGold, -560.00, 137.60, 0.00, 1.60, 1.60, 1.60); // MM-0169 spire-capstone-gold
  addSphere(M.lampGlow, -560.00, 139.40, 0.00, 2.20, 2.20, 2.20); // MM-0170 spire-capstone-beacon-orb
  const beaconNode = new BABYLON.TransformNode('mm-beacon', scene);
  beaconNode.position.set(-560.00, 139.40, 0.00);
  const BEACON_Y = beaconNode.position.y;
  addDynBox(M.neonGold, beaconNode, 1.8, 0, 0, 0.35, 2.6, 0.35); // MM beacon-cage-post-E
  addDynBox(M.neonGold, beaconNode, -1.8, 0, 0, 0.35, 2.6, 0.35); // MM beacon-cage-post-W
  addDynBox(M.neonGold, beaconNode, 0, 0, 1.8, 0.35, 2.6, 0.35); // MM beacon-cage-post-S
  addDynBox(M.neonGold, beaconNode, 0, 0, -1.8, 0.35, 2.6, 0.35); // MM beacon-cage-post-N
  addDynBox(M.lampGlow, beaconNode, 0, 1.8, 0, 2.6, 0.5, 2.6); // MM beacon-crown-lamp
  addDynCyl(M.steel, beaconNode, 0, -1.6, 0, 1.2, 1.4); // MM beacon-mast-collar
  addCyl(M.steel, -490.00, 0.90, 0.00, 0.60, 1.80); // MM-0171 spire-plaza-bollard-00 post
  addAABBCollider(-490, 0.9, 0, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -490.00, 2.00, 0.00, 0.70, 0.50, 0.70)); // MM-0172 spire-plaza-bollard-00 cap-light
  addCyl(M.steel, -492.39, 0.90, 18.12, 0.60, 1.80); // MM-0173 spire-plaza-bollard-01 post
  addAABBCollider(-492.39, 0.9, 18.12, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -492.39, 2.00, 18.12, 0.70, 0.50, 0.70)); // MM-0174 spire-plaza-bollard-01 cap-light
  addCyl(M.steel, -499.38, 0.90, 35.00, 0.60, 1.80); // MM-0175 spire-plaza-bollard-02 post
  addAABBCollider(-499.38, 0.9, 35, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -499.38, 2.00, 35.00, 0.70, 0.50, 0.70)); // MM-0176 spire-plaza-bollard-02 cap-light
  addCyl(M.steel, -510.50, 0.90, 49.50, 0.60, 1.80); // MM-0177 spire-plaza-bollard-03 post
  addAABBCollider(-510.5, 0.9, 49.5, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -510.50, 2.00, 49.50, 0.70, 0.50, 0.70)); // MM-0178 spire-plaza-bollard-03 cap-light
  addCyl(M.steel, -525.00, 0.90, 60.62, 0.60, 1.80); // MM-0179 spire-plaza-bollard-04 post
  addAABBCollider(-525, 0.9, 60.62, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -525.00, 2.00, 60.62, 0.70, 0.50, 0.70)); // MM-0180 spire-plaza-bollard-04 cap-light
  addCyl(M.steel, -541.88, 0.90, 67.61, 0.60, 1.80); // MM-0181 spire-plaza-bollard-05 post
  addAABBCollider(-541.88, 0.9, 67.61, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -541.88, 2.00, 67.61, 0.70, 0.50, 0.70)); // MM-0182 spire-plaza-bollard-05 cap-light
  addCyl(M.steel, -560.00, 0.90, 70.00, 0.60, 1.80); // MM-0183 spire-plaza-bollard-06 post
  addAABBCollider(-560, 0.9, 70, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -560.00, 2.00, 70.00, 0.70, 0.50, 0.70)); // MM-0184 spire-plaza-bollard-06 cap-light
  addCyl(M.steel, -578.12, 0.90, 67.61, 0.60, 1.80); // MM-0185 spire-plaza-bollard-07 post
  addAABBCollider(-578.12, 0.9, 67.61, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -578.12, 2.00, 67.61, 0.70, 0.50, 0.70)); // MM-0186 spire-plaza-bollard-07 cap-light
  addCyl(M.steel, -595.00, 0.90, 60.62, 0.60, 1.80); // MM-0187 spire-plaza-bollard-08 post
  addAABBCollider(-595, 0.9, 60.62, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -595.00, 2.00, 60.62, 0.70, 0.50, 0.70)); // MM-0188 spire-plaza-bollard-08 cap-light
  addCyl(M.steel, -609.50, 0.90, 49.50, 0.60, 1.80); // MM-0189 spire-plaza-bollard-09 post
  addAABBCollider(-609.5, 0.9, 49.5, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -609.50, 2.00, 49.50, 0.70, 0.50, 0.70)); // MM-0190 spire-plaza-bollard-09 cap-light
  addCyl(M.steel, -620.62, 0.90, 35.00, 0.60, 1.80); // MM-0191 spire-plaza-bollard-10 post
  addAABBCollider(-620.62, 0.9, 35, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -620.62, 2.00, 35.00, 0.70, 0.50, 0.70)); // MM-0192 spire-plaza-bollard-10 cap-light
  addCyl(M.steel, -627.61, 0.90, 18.12, 0.60, 1.80); // MM-0193 spire-plaza-bollard-11 post
  addAABBCollider(-627.61, 0.9, 18.12, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -627.61, 2.00, 18.12, 0.70, 0.50, 0.70)); // MM-0194 spire-plaza-bollard-11 cap-light
  addCyl(M.steel, -630.00, 0.90, 0.00, 0.60, 1.80); // MM-0195 spire-plaza-bollard-12 post
  addAABBCollider(-630, 0.9, 0, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -630.00, 2.00, 0.00, 0.70, 0.50, 0.70)); // MM-0196 spire-plaza-bollard-12 cap-light
  addCyl(M.steel, -627.61, 0.90, -18.12, 0.60, 1.80); // MM-0197 spire-plaza-bollard-13 post
  addAABBCollider(-627.61, 0.9, -18.12, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -627.61, 2.00, -18.12, 0.70, 0.50, 0.70)); // MM-0198 spire-plaza-bollard-13 cap-light
  addCyl(M.steel, -620.62, 0.90, -35.00, 0.60, 1.80); // MM-0199 spire-plaza-bollard-14 post
  addAABBCollider(-620.62, 0.9, -35, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -620.62, 2.00, -35.00, 0.70, 0.50, 0.70)); // MM-0200 spire-plaza-bollard-14 cap-light
  addCyl(M.steel, -609.50, 0.90, -49.50, 0.60, 1.80); // MM-0201 spire-plaza-bollard-15 post
  addAABBCollider(-609.5, 0.9, -49.5, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -609.50, 2.00, -49.50, 0.70, 0.50, 0.70)); // MM-0202 spire-plaza-bollard-15 cap-light
  addCyl(M.steel, -595.00, 0.90, -60.62, 0.60, 1.80); // MM-0203 spire-plaza-bollard-16 post
  addAABBCollider(-595, 0.9, -60.62, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -595.00, 2.00, -60.62, 0.70, 0.50, 0.70)); // MM-0204 spire-plaza-bollard-16 cap-light
  addCyl(M.steel, -578.12, 0.90, -67.61, 0.60, 1.80); // MM-0205 spire-plaza-bollard-17 post
  addAABBCollider(-578.12, 0.9, -67.61, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -578.12, 2.00, -67.61, 0.70, 0.50, 0.70)); // MM-0206 spire-plaza-bollard-17 cap-light
  addCyl(M.steel, -560.00, 0.90, -70.00, 0.60, 1.80); // MM-0207 spire-plaza-bollard-18 post
  addAABBCollider(-560, 0.9, -70, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -560.00, 2.00, -70.00, 0.70, 0.50, 0.70)); // MM-0208 spire-plaza-bollard-18 cap-light
  addCyl(M.steel, -541.88, 0.90, -67.61, 0.60, 1.80); // MM-0209 spire-plaza-bollard-19 post
  addAABBCollider(-541.88, 0.9, -67.61, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -541.88, 2.00, -67.61, 0.70, 0.50, 0.70)); // MM-0210 spire-plaza-bollard-19 cap-light
  addCyl(M.steel, -525.00, 0.90, -60.62, 0.60, 1.80); // MM-0211 spire-plaza-bollard-20 post
  addAABBCollider(-525, 0.9, -60.62, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -525.00, 2.00, -60.62, 0.70, 0.50, 0.70)); // MM-0212 spire-plaza-bollard-20 cap-light
  addCyl(M.steel, -510.50, 0.90, -49.50, 0.60, 1.80); // MM-0213 spire-plaza-bollard-21 post
  addAABBCollider(-510.5, 0.9, -49.5, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -510.50, 2.00, -49.50, 0.70, 0.50, 0.70)); // MM-0214 spire-plaza-bollard-21 cap-light
  addCyl(M.steel, -499.38, 0.90, -35.00, 0.60, 1.80); // MM-0215 spire-plaza-bollard-22 post
  addAABBCollider(-499.38, 0.9, -35, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -499.38, 2.00, -35.00, 0.70, 0.50, 0.70)); // MM-0216 spire-plaza-bollard-22 cap-light
  addCyl(M.steel, -492.39, 0.90, -18.12, 0.60, 1.80); // MM-0217 spire-plaza-bollard-23 post
  addAABBCollider(-492.39, 0.9, -18.12, 0.75, 1.8, 0.75, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addSphere(M.neonCyan, -492.39, 2.00, -18.12, 0.70, 0.50, 0.70)); // MM-0218 spire-plaza-bollard-23 cap-light
  addBox(M.steel, -513.30, 1.60, 19.77, 0.35, 3.20, 0.35); // MM-0219 spire-sign-post-0 L
  addAABBCollider(-513.3, 1.6, 19.77, 0.35, 3.2, 0.35, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -510.50, 1.60, 19.77, 0.35, 3.20, 0.35); // MM-0220 spire-sign-post-0 R
  addAABBCollider(-510.5, 1.6, 19.77, 0.35, 3.2, 0.35, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -511.90, 2.20, 19.77, 3.40, 1.80, 0.18); // MM-0221 spire-sign-panel-0 holo-plaque
  H(addBox(M.neonCyan, -511.90, 3.40, 19.77, 3.80, 0.30, 0.30)); // MM-0222 spire-sign-header-0 trim
  addBox(M.marbleDark, -511.90, 0.30, 19.77, 3.60, 0.60, 1.00); // MM-0223 spire-sign-base-0
  addBox(M.marbleDark, -511.90, 3.90, 19.77, 3.80, 0.40, 0.50); // MM-0224 spire-sign-cap-0
  addBox(M.steel, -541.37, 1.60, 47.99, 0.35, 3.20, 0.35); // MM-0225 spire-sign-post-1 L
  addAABBCollider(-541.37, 1.6, 47.99, 0.35, 3.2, 0.35, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -538.57, 1.60, 47.99, 0.35, 3.20, 0.35); // MM-0226 spire-sign-post-1 R
  addAABBCollider(-538.57, 1.6, 47.99, 0.35, 3.2, 0.35, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -539.97, 2.20, 47.99, 3.40, 1.80, 0.18); // MM-0227 spire-sign-panel-1 holo-plaque
  H(addBox(M.neonCyan, -539.97, 3.40, 47.99, 3.80, 0.30, 0.30)); // MM-0228 spire-sign-header-1 trim
  addBox(M.marbleDark, -539.97, 0.30, 47.99, 3.60, 0.60, 1.00); // MM-0229 spire-sign-base-1
  addBox(M.marbleDark, -539.97, 3.90, 47.99, 3.80, 0.40, 0.50); // MM-0230 spire-sign-cap-1
  addBox(M.steel, -581.17, 1.60, 48.10, 0.35, 3.20, 0.35); // MM-0231 spire-sign-post-2 L
  addAABBCollider(-581.17, 1.6, 48.1, 0.35, 3.2, 0.35, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -578.37, 1.60, 48.10, 0.35, 3.20, 0.35); // MM-0232 spire-sign-post-2 R
  addAABBCollider(-578.37, 1.6, 48.1, 0.35, 3.2, 0.35, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -579.77, 2.20, 48.10, 3.40, 1.80, 0.18); // MM-0233 spire-sign-panel-2 holo-plaque
  H(addBox(M.neonCyan, -579.77, 3.40, 48.10, 3.80, 0.30, 0.30)); // MM-0234 spire-sign-header-2 trim
  addBox(M.marbleDark, -579.77, 0.30, 48.10, 3.60, 0.60, 1.00); // MM-0235 spire-sign-base-2
  addBox(M.marbleDark, -579.77, 3.90, 48.10, 3.80, 0.40, 0.50); // MM-0236 spire-sign-cap-2
  addBox(M.steel, -609.39, 1.60, 20.03, 0.35, 3.20, 0.35); // MM-0237 spire-sign-post-3 L
  addAABBCollider(-609.39, 1.6, 20.03, 0.35, 3.2, 0.35, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -606.59, 1.60, 20.03, 0.35, 3.20, 0.35); // MM-0238 spire-sign-post-3 R
  addAABBCollider(-606.59, 1.6, 20.03, 0.35, 3.2, 0.35, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -607.99, 2.20, 20.03, 3.40, 1.80, 0.18); // MM-0239 spire-sign-panel-3 holo-plaque
  H(addBox(M.neonCyan, -607.99, 3.40, 20.03, 3.80, 0.30, 0.30)); // MM-0240 spire-sign-header-3 trim
  addBox(M.marbleDark, -607.99, 0.30, 20.03, 3.60, 0.60, 1.00); // MM-0241 spire-sign-base-3
  addBox(M.marbleDark, -607.99, 3.90, 20.03, 3.80, 0.40, 0.50); // MM-0242 spire-sign-cap-3
  addBox(M.steel, -609.50, 1.60, -19.77, 0.35, 3.20, 0.35); // MM-0243 spire-sign-post-4 L
  addAABBCollider(-609.5, 1.6, -19.77, 0.35, 3.2, 0.35, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -606.70, 1.60, -19.77, 0.35, 3.20, 0.35); // MM-0244 spire-sign-post-4 R
  addAABBCollider(-606.7, 1.6, -19.77, 0.35, 3.2, 0.35, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -608.10, 2.20, -19.77, 3.40, 1.80, 0.18); // MM-0245 spire-sign-panel-4 holo-plaque
  H(addBox(M.neonCyan, -608.10, 3.40, -19.77, 3.80, 0.30, 0.30)); // MM-0246 spire-sign-header-4 trim
  addBox(M.marbleDark, -608.10, 0.30, -19.77, 3.60, 0.60, 1.00); // MM-0247 spire-sign-base-4
  addBox(M.marbleDark, -608.10, 3.90, -19.77, 3.80, 0.40, 0.50); // MM-0248 spire-sign-cap-4
  addBox(M.steel, -581.43, 1.60, -47.99, 0.35, 3.20, 0.35); // MM-0249 spire-sign-post-5 L
  addAABBCollider(-581.43, 1.6, -47.99, 0.35, 3.2, 0.35, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -578.63, 1.60, -47.99, 0.35, 3.20, 0.35); // MM-0250 spire-sign-post-5 R
  addAABBCollider(-578.63, 1.6, -47.99, 0.35, 3.2, 0.35, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -580.03, 2.20, -47.99, 3.40, 1.80, 0.18); // MM-0251 spire-sign-panel-5 holo-plaque
  H(addBox(M.neonCyan, -580.03, 3.40, -47.99, 3.80, 0.30, 0.30)); // MM-0252 spire-sign-header-5 trim
  addBox(M.marbleDark, -580.03, 0.30, -47.99, 3.60, 0.60, 1.00); // MM-0253 spire-sign-base-5
  addBox(M.marbleDark, -580.03, 3.90, -47.99, 3.80, 0.40, 0.50); // MM-0254 spire-sign-cap-5
  addBox(M.steel, -541.63, 1.60, -48.10, 0.35, 3.20, 0.35); // MM-0255 spire-sign-post-6 L
  addAABBCollider(-541.63, 1.6, -48.1, 0.35, 3.2, 0.35, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -538.83, 1.60, -48.10, 0.35, 3.20, 0.35); // MM-0256 spire-sign-post-6 R
  addAABBCollider(-538.83, 1.6, -48.1, 0.35, 3.2, 0.35, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -540.23, 2.20, -48.10, 3.40, 1.80, 0.18); // MM-0257 spire-sign-panel-6 holo-plaque
  H(addBox(M.neonCyan, -540.23, 3.40, -48.10, 3.80, 0.30, 0.30)); // MM-0258 spire-sign-header-6 trim
  addBox(M.marbleDark, -540.23, 0.30, -48.10, 3.60, 0.60, 1.00); // MM-0259 spire-sign-base-6
  addBox(M.marbleDark, -540.23, 3.90, -48.10, 3.80, 0.40, 0.50); // MM-0260 spire-sign-cap-6
  addBox(M.steel, -513.41, 1.60, -20.03, 0.35, 3.20, 0.35); // MM-0261 spire-sign-post-7 L
  addAABBCollider(-513.41, 1.6, -20.03, 0.35, 3.2, 0.35, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -510.61, 1.60, -20.03, 0.35, 3.20, 0.35); // MM-0262 spire-sign-post-7 R
  addAABBCollider(-510.61, 1.6, -20.03, 0.35, 3.2, 0.35, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -512.01, 2.20, -20.03, 3.40, 1.80, 0.18); // MM-0263 spire-sign-panel-7 holo-plaque
  H(addBox(M.neonCyan, -512.01, 3.40, -20.03, 3.80, 0.30, 0.30)); // MM-0264 spire-sign-header-7 trim
  addBox(M.marbleDark, -512.01, 0.30, -20.03, 3.60, 0.60, 1.00); // MM-0265 spire-sign-base-7
  addBox(M.marbleDark, -512.01, 3.90, -20.03, 3.80, 0.40, 0.50); // MM-0266 spire-sign-cap-7
  addBox(M.concrete, -604.00, 0.50, -44.00, 8.00, 1.00, 8.00); // MM-0267 spire-planter-0 rim-base
  addAABBCollider(-604, 0.5, -44, 8, 1, 8, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -604.00, 1.20, -44.00, 8.60, 0.50, 8.60); // MM-0268 spire-planter-0 rim-cap
  addAABBCollider(-604, 1.2, -44, 8.6, 0.5, 8.6, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  addSphere(M.foliage, -605.80, 2.60, -44.00, 3.20, 2.40, 3.20); // MM-0269 spire-planter-0 shrub-A
  addSphere(M.foliage, -602.20, 2.60, -43.40, 3.00, 2.20, 3.00); // MM-0270 spire-planter-0 shrub-B
  H(addSphere(M.blossom, -604.00, 2.35, -45.40, 2.60, 2.00, 2.60)); // MM-0271 spire-planter-0 blossom-C // MM-SEATED
  addBox(M.concrete, -516.00, 0.50, -44.00, 8.00, 1.00, 8.00); // MM-0272 spire-planter-1 rim-base
  addAABBCollider(-516, 0.5, -44, 8, 1, 8, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -516.00, 1.20, -44.00, 8.60, 0.50, 8.60); // MM-0273 spire-planter-1 rim-cap
  addAABBCollider(-516, 1.2, -44, 8.6, 0.5, 8.6, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  addSphere(M.foliage, -517.80, 2.60, -44.00, 3.20, 2.40, 3.20); // MM-0274 spire-planter-1 shrub-A
  addSphere(M.foliage, -514.20, 2.60, -43.40, 3.00, 2.20, 3.00); // MM-0275 spire-planter-1 shrub-B
  H(addSphere(M.blossom, -516.00, 2.35, -45.40, 2.60, 2.00, 2.60)); // MM-0276 spire-planter-1 blossom-C // MM-SEATED
  addBox(M.concrete, -604.00, 0.50, 44.00, 8.00, 1.00, 8.00); // MM-0277 spire-planter-2 rim-base
  addAABBCollider(-604, 0.5, 44, 8, 1, 8, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -604.00, 1.20, 44.00, 8.60, 0.50, 8.60); // MM-0278 spire-planter-2 rim-cap
  addAABBCollider(-604, 1.2, 44, 8.6, 0.5, 8.6, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  addSphere(M.foliage, -605.80, 2.60, 44.00, 3.20, 2.40, 3.20); // MM-0279 spire-planter-2 shrub-A
  addSphere(M.foliage, -602.20, 2.60, 44.60, 3.00, 2.20, 3.00); // MM-0280 spire-planter-2 shrub-B
  H(addSphere(M.blossom, -604.00, 2.35, 42.60, 2.60, 2.00, 2.60)); // MM-0281 spire-planter-2 blossom-C // MM-SEATED
  addBox(M.concrete, -516.00, 0.50, 44.00, 8.00, 1.00, 8.00); // MM-0282 spire-planter-3 rim-base
  addAABBCollider(-516, 0.5, 44, 8, 1, 8, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -516.00, 1.20, 44.00, 8.60, 0.50, 8.60); // MM-0283 spire-planter-3 rim-cap
  addAABBCollider(-516, 1.2, 44, 8.6, 0.5, 8.6, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  addSphere(M.foliage, -517.80, 2.60, 44.00, 3.20, 2.40, 3.20); // MM-0284 spire-planter-3 shrub-A
  addSphere(M.foliage, -514.20, 2.60, 44.60, 3.00, 2.20, 3.00); // MM-0285 spire-planter-3 shrub-B
  H(addSphere(M.blossom, -516.00, 2.35, 42.60, 2.60, 2.00, 2.60)); // MM-0286 spire-planter-3 blossom-C // MM-SEATED
  stats.spire = 1;

  // ============ 2. REFLECTING POOL (x -480..-200) + COLONNADES ============
  addBox(M.concrete, -340.00, 0.10, 0.00, 284.00, 0.40, 26.00); // MM-0287 pool-basin-floor slab
  addBox(M.water, -340.00, 0.38, 0.00, 280.00, 0.30, 24.00); // MM-0288 pool-water-sheet dyn-surface
  addBox(M.marbleDark, -340.00, 0.90, 13.00, 284.00, 1.20, 1.60); // MM-0289 pool-rim-wall-S mass
  addAABBCollider(-340, 0.9, 13, 284, 1.2, 1.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -340.00, 0.90, -13.00, 284.00, 1.20, 1.60); // MM-0290 pool-rim-wall-N mass
  addAABBCollider(-340, 0.9, -13, 284, 1.2, 1.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -481.00, 0.90, 0.00, 1.60, 1.20, 27.60); // MM-0291 pool-end-wall-W
  addAABBCollider(-481, 0.9, 0, 1.6, 1.2, 27.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -199.00, 0.90, 0.00, 1.60, 1.20, 27.60); // MM-0292 pool-end-wall-E
  addAABBCollider(-199, 0.9, 0, 1.6, 1.2, 27.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.neonCyan, -340.00, 1.20, 14.20, 282.00, 0.45, 0.45); // MM-pool-rim-beacon-S
  addBox(M.neonCyan, -340.00, 1.20, -14.20, 282.00, 0.45, 0.45); // MM-pool-rim-beacon-N
  H(addBox(M.capitolPlaza, -473.00, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0293 pool-coping-stone-S00
  H(addBox(M.capitolPlaza, -473.00, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0294 pool-coping-stone-N00
  H(addBox(M.capitolPlaza, -462.80, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0295 pool-coping-stone-S01
  H(addBox(M.capitolPlaza, -462.80, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0296 pool-coping-stone-N01
  H(addBox(M.capitolPlaza, -452.60, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0297 pool-coping-stone-S02
  H(addBox(M.capitolPlaza, -452.60, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0298 pool-coping-stone-N02
  H(addBox(M.capitolPlaza, -442.40, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0299 pool-coping-stone-S03
  H(addBox(M.capitolPlaza, -442.40, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0300 pool-coping-stone-N03
  H(addBox(M.capitolPlaza, -432.20, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0301 pool-coping-stone-S04
  H(addBox(M.capitolPlaza, -432.20, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0302 pool-coping-stone-N04
  H(addBox(M.capitolPlaza, -422.00, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0303 pool-coping-stone-S05
  H(addBox(M.capitolPlaza, -422.00, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0304 pool-coping-stone-N05
  H(addBox(M.capitolPlaza, -411.80, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0305 pool-coping-stone-S06
  H(addBox(M.capitolPlaza, -411.80, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0306 pool-coping-stone-N06
  H(addBox(M.capitolPlaza, -401.60, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0307 pool-coping-stone-S07
  H(addBox(M.capitolPlaza, -401.60, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0308 pool-coping-stone-N07
  H(addBox(M.capitolPlaza, -391.40, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0309 pool-coping-stone-S08
  H(addBox(M.capitolPlaza, -391.40, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0310 pool-coping-stone-N08
  H(addBox(M.capitolPlaza, -381.20, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0311 pool-coping-stone-S09
  H(addBox(M.capitolPlaza, -381.20, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0312 pool-coping-stone-N09
  H(addBox(M.capitolPlaza, -371.00, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0313 pool-coping-stone-S10
  H(addBox(M.capitolPlaza, -371.00, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0314 pool-coping-stone-N10
  H(addBox(M.capitolPlaza, -360.80, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0315 pool-coping-stone-S11
  H(addBox(M.capitolPlaza, -360.80, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0316 pool-coping-stone-N11
  H(addBox(M.capitolPlaza, -350.60, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0317 pool-coping-stone-S12
  H(addBox(M.capitolPlaza, -350.60, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0318 pool-coping-stone-N12
  H(addBox(M.capitolPlaza, -340.40, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0319 pool-coping-stone-S13
  H(addBox(M.capitolPlaza, -340.40, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0320 pool-coping-stone-N13
  H(addBox(M.capitolPlaza, -330.20, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0321 pool-coping-stone-S14
  H(addBox(M.capitolPlaza, -330.20, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0322 pool-coping-stone-N14
  H(addBox(M.capitolPlaza, -320.00, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0323 pool-coping-stone-S15
  H(addBox(M.capitolPlaza, -320.00, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0324 pool-coping-stone-N15
  H(addBox(M.capitolPlaza, -309.80, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0325 pool-coping-stone-S16
  H(addBox(M.capitolPlaza, -309.80, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0326 pool-coping-stone-N16
  H(addBox(M.capitolPlaza, -299.60, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0327 pool-coping-stone-S17
  H(addBox(M.capitolPlaza, -299.60, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0328 pool-coping-stone-N17
  H(addBox(M.capitolPlaza, -289.40, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0329 pool-coping-stone-S18
  H(addBox(M.capitolPlaza, -289.40, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0330 pool-coping-stone-N18
  H(addBox(M.capitolPlaza, -279.20, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0331 pool-coping-stone-S19
  H(addBox(M.capitolPlaza, -279.20, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0332 pool-coping-stone-N19
  H(addBox(M.capitolPlaza, -269.00, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0333 pool-coping-stone-S20
  H(addBox(M.capitolPlaza, -269.00, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0334 pool-coping-stone-N20
  H(addBox(M.capitolPlaza, -258.80, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0335 pool-coping-stone-S21
  H(addBox(M.capitolPlaza, -258.80, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0336 pool-coping-stone-N21
  H(addBox(M.capitolPlaza, -248.60, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0337 pool-coping-stone-S22
  H(addBox(M.capitolPlaza, -248.60, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0338 pool-coping-stone-N22
  H(addBox(M.capitolPlaza, -238.40, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0339 pool-coping-stone-S23
  H(addBox(M.capitolPlaza, -238.40, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0340 pool-coping-stone-N23
  H(addBox(M.capitolPlaza, -228.20, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0341 pool-coping-stone-S24
  H(addBox(M.capitolPlaza, -228.20, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0342 pool-coping-stone-N24
  H(addBox(M.capitolPlaza, -218.00, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0343 pool-coping-stone-S25
  H(addBox(M.capitolPlaza, -218.00, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0344 pool-coping-stone-N25
  H(addBox(M.capitolPlaza, -207.80, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0345 pool-coping-stone-S26
  H(addBox(M.capitolPlaza, -207.80, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0346 pool-coping-stone-N26
  H(addBox(M.capitolPlaza, -197.60, 1.65, 13.00, 10.00, 0.35, 2.00)); // MM-0347 pool-coping-stone-S27
  H(addBox(M.capitolPlaza, -197.60, 1.65, -13.00, 10.00, 0.35, 2.00)); // MM-0348 pool-coping-stone-N27
  addBox(M.sidewalk, -484.00, 0.30, 0.00, 6.00, 0.35, 26.00); // MM-0349 pool-end-steps-W-0
  addBox(M.sidewalk, -484.00, 0.65, 0.00, 4.80, 0.35, 26.00); // MM-0350 pool-end-steps-W-1
  addBox(M.sidewalk, -484.00, 1.00, 0.00, 3.60, 0.35, 26.00); // MM-0351 pool-end-steps-W-2
  addBox(M.sidewalk, -484.00, 1.35, 0.00, 2.40, 0.35, 26.00); // MM-0352 pool-end-steps-W-3
  addBox(M.sidewalk, -196.00, 0.30, 0.00, 6.00, 0.35, 26.00); // MM-0353 pool-end-steps-E-0
  addBox(M.sidewalk, -196.00, 0.65, 0.00, 4.80, 0.35, 26.00); // MM-0354 pool-end-steps-E-1
  addBox(M.sidewalk, -196.00, 1.00, 0.00, 3.60, 0.35, 26.00); // MM-0355 pool-end-steps-E-2
  addBox(M.sidewalk, -196.00, 1.35, 0.00, 2.40, 0.35, 26.00); // MM-0356 pool-end-steps-E-3
  stats.pool = 1;

  // ---- 2b. COLONNADES (15 columns per side, full entablature, balustrades) ----
  addCyl(M.marbleDark, -470.00, 0.50, 22.00, 3.00, 1.00); // MM-0357 colonnade-S-col-00 plinth
  addCyl(M.marble, -470.00, 1.30, 22.00, 2.40, 0.80); // MM-0358 colonnade-S-col-00 base-torus
  addCyl(M.marble, -470.00, 7.00, 22.00, 1.70, 11.00); // MM-0359 colonnade-S-col-00 shaft-fluted
  H(addCyl(M.marbleDark, -470.00, 12.70, 22.00, 2.00, 0.60)); // MM-0360 colonnade-S-col-00 neck-ring
  addBox(M.marble, -470.00, 13.60, 22.00, 2.70, 1.20, 2.70); // MM-0361 colonnade-S-col-00 capital-echinus
  addAABBCollider(-470, 13.6, 22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -470.00, 14.50, 22.00, 3.10, 0.60, 3.10); // MM-0362 colonnade-S-col-00 abacus
  addAABBCollider(-470, 14.5, 22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -451.43, 0.50, 22.00, 3.00, 1.00); // MM-0363 colonnade-S-col-01 plinth
  addCyl(M.marble, -451.43, 1.30, 22.00, 2.40, 0.80); // MM-0364 colonnade-S-col-01 base-torus
  addCyl(M.marble, -451.43, 7.00, 22.00, 1.70, 11.00); // MM-0365 colonnade-S-col-01 shaft-fluted
  H(addCyl(M.marbleDark, -451.43, 12.70, 22.00, 2.00, 0.60)); // MM-0366 colonnade-S-col-01 neck-ring
  addBox(M.marble, -451.43, 13.60, 22.00, 2.70, 1.20, 2.70); // MM-0367 colonnade-S-col-01 capital-echinus
  addAABBCollider(-451.43, 13.6, 22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -451.43, 14.50, 22.00, 3.10, 0.60, 3.10); // MM-0368 colonnade-S-col-01 abacus
  addAABBCollider(-451.43, 14.5, 22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -432.86, 0.50, 22.00, 3.00, 1.00); // MM-0369 colonnade-S-col-02 plinth
  addCyl(M.marble, -432.86, 1.30, 22.00, 2.40, 0.80); // MM-0370 colonnade-S-col-02 base-torus
  addCyl(M.marble, -432.86, 7.00, 22.00, 1.70, 11.00); // MM-0371 colonnade-S-col-02 shaft-fluted
  H(addCyl(M.marbleDark, -432.86, 12.70, 22.00, 2.00, 0.60)); // MM-0372 colonnade-S-col-02 neck-ring
  addBox(M.marble, -432.86, 13.60, 22.00, 2.70, 1.20, 2.70); // MM-0373 colonnade-S-col-02 capital-echinus
  addAABBCollider(-432.86, 13.6, 22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -432.86, 14.50, 22.00, 3.10, 0.60, 3.10); // MM-0374 colonnade-S-col-02 abacus
  addAABBCollider(-432.86, 14.5, 22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -414.29, 0.50, 22.00, 3.00, 1.00); // MM-0375 colonnade-S-col-03 plinth
  addCyl(M.marble, -414.29, 1.30, 22.00, 2.40, 0.80); // MM-0376 colonnade-S-col-03 base-torus
  addCyl(M.marble, -414.29, 7.00, 22.00, 1.70, 11.00); // MM-0377 colonnade-S-col-03 shaft-fluted
  H(addCyl(M.marbleDark, -414.29, 12.70, 22.00, 2.00, 0.60)); // MM-0378 colonnade-S-col-03 neck-ring
  addBox(M.marble, -414.29, 13.60, 22.00, 2.70, 1.20, 2.70); // MM-0379 colonnade-S-col-03 capital-echinus
  addAABBCollider(-414.29, 13.6, 22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -414.29, 14.50, 22.00, 3.10, 0.60, 3.10); // MM-0380 colonnade-S-col-03 abacus
  addAABBCollider(-414.29, 14.5, 22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -395.71, 0.50, 22.00, 3.00, 1.00); // MM-0381 colonnade-S-col-04 plinth
  addCyl(M.marble, -395.71, 1.30, 22.00, 2.40, 0.80); // MM-0382 colonnade-S-col-04 base-torus
  addCyl(M.marble, -395.71, 7.00, 22.00, 1.70, 11.00); // MM-0383 colonnade-S-col-04 shaft-fluted
  H(addCyl(M.marbleDark, -395.71, 12.70, 22.00, 2.00, 0.60)); // MM-0384 colonnade-S-col-04 neck-ring
  addBox(M.marble, -395.71, 13.60, 22.00, 2.70, 1.20, 2.70); // MM-0385 colonnade-S-col-04 capital-echinus
  addAABBCollider(-395.71, 13.6, 22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -395.71, 14.50, 22.00, 3.10, 0.60, 3.10); // MM-0386 colonnade-S-col-04 abacus
  addAABBCollider(-395.71, 14.5, 22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -377.14, 0.50, 22.00, 3.00, 1.00); // MM-0387 colonnade-S-col-05 plinth
  addCyl(M.marble, -377.14, 1.30, 22.00, 2.40, 0.80); // MM-0388 colonnade-S-col-05 base-torus
  addCyl(M.marble, -377.14, 7.00, 22.00, 1.70, 11.00); // MM-0389 colonnade-S-col-05 shaft-fluted
  H(addCyl(M.marbleDark, -377.14, 12.70, 22.00, 2.00, 0.60)); // MM-0390 colonnade-S-col-05 neck-ring
  addBox(M.marble, -377.14, 13.60, 22.00, 2.70, 1.20, 2.70); // MM-0391 colonnade-S-col-05 capital-echinus
  addAABBCollider(-377.14, 13.6, 22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -377.14, 14.50, 22.00, 3.10, 0.60, 3.10); // MM-0392 colonnade-S-col-05 abacus
  addAABBCollider(-377.14, 14.5, 22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -358.57, 0.50, 22.00, 3.00, 1.00); // MM-0393 colonnade-S-col-06 plinth
  addCyl(M.marble, -358.57, 1.30, 22.00, 2.40, 0.80); // MM-0394 colonnade-S-col-06 base-torus
  addCyl(M.marble, -358.57, 7.00, 22.00, 1.70, 11.00); // MM-0395 colonnade-S-col-06 shaft-fluted
  H(addCyl(M.marbleDark, -358.57, 12.70, 22.00, 2.00, 0.60)); // MM-0396 colonnade-S-col-06 neck-ring
  addBox(M.marble, -358.57, 13.60, 22.00, 2.70, 1.20, 2.70); // MM-0397 colonnade-S-col-06 capital-echinus
  addAABBCollider(-358.57, 13.6, 22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -358.57, 14.50, 22.00, 3.10, 0.60, 3.10); // MM-0398 colonnade-S-col-06 abacus
  addAABBCollider(-358.57, 14.5, 22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -340.00, 0.50, 22.00, 3.00, 1.00); // MM-0399 colonnade-S-col-07 plinth
  addCyl(M.marble, -340.00, 1.30, 22.00, 2.40, 0.80); // MM-0400 colonnade-S-col-07 base-torus
  addCyl(M.marble, -340.00, 7.00, 22.00, 1.70, 11.00); // MM-0401 colonnade-S-col-07 shaft-fluted
  H(addCyl(M.marbleDark, -340.00, 12.70, 22.00, 2.00, 0.60)); // MM-0402 colonnade-S-col-07 neck-ring
  addBox(M.marble, -340.00, 13.60, 22.00, 2.70, 1.20, 2.70); // MM-0403 colonnade-S-col-07 capital-echinus
  addAABBCollider(-340, 13.6, 22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -340.00, 14.50, 22.00, 3.10, 0.60, 3.10); // MM-0404 colonnade-S-col-07 abacus
  addAABBCollider(-340, 14.5, 22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -321.43, 0.50, 22.00, 3.00, 1.00); // MM-0405 colonnade-S-col-08 plinth
  addCyl(M.marble, -321.43, 1.30, 22.00, 2.40, 0.80); // MM-0406 colonnade-S-col-08 base-torus
  addCyl(M.marble, -321.43, 7.00, 22.00, 1.70, 11.00); // MM-0407 colonnade-S-col-08 shaft-fluted
  H(addCyl(M.marbleDark, -321.43, 12.70, 22.00, 2.00, 0.60)); // MM-0408 colonnade-S-col-08 neck-ring
  addBox(M.marble, -321.43, 13.60, 22.00, 2.70, 1.20, 2.70); // MM-0409 colonnade-S-col-08 capital-echinus
  addAABBCollider(-321.43, 13.6, 22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -321.43, 14.50, 22.00, 3.10, 0.60, 3.10); // MM-0410 colonnade-S-col-08 abacus
  addAABBCollider(-321.43, 14.5, 22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -302.86, 0.50, 22.00, 3.00, 1.00); // MM-0411 colonnade-S-col-09 plinth
  addCyl(M.marble, -302.86, 1.30, 22.00, 2.40, 0.80); // MM-0412 colonnade-S-col-09 base-torus
  addCyl(M.marble, -302.86, 7.00, 22.00, 1.70, 11.00); // MM-0413 colonnade-S-col-09 shaft-fluted
  H(addCyl(M.marbleDark, -302.86, 12.70, 22.00, 2.00, 0.60)); // MM-0414 colonnade-S-col-09 neck-ring
  addBox(M.marble, -302.86, 13.60, 22.00, 2.70, 1.20, 2.70); // MM-0415 colonnade-S-col-09 capital-echinus
  addAABBCollider(-302.86, 13.6, 22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -302.86, 14.50, 22.00, 3.10, 0.60, 3.10); // MM-0416 colonnade-S-col-09 abacus
  addAABBCollider(-302.86, 14.5, 22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -284.29, 0.50, 22.00, 3.00, 1.00); // MM-0417 colonnade-S-col-10 plinth
  addCyl(M.marble, -284.29, 1.30, 22.00, 2.40, 0.80); // MM-0418 colonnade-S-col-10 base-torus
  addCyl(M.marble, -284.29, 7.00, 22.00, 1.70, 11.00); // MM-0419 colonnade-S-col-10 shaft-fluted
  H(addCyl(M.marbleDark, -284.29, 12.70, 22.00, 2.00, 0.60)); // MM-0420 colonnade-S-col-10 neck-ring
  addBox(M.marble, -284.29, 13.60, 22.00, 2.70, 1.20, 2.70); // MM-0421 colonnade-S-col-10 capital-echinus
  addAABBCollider(-284.29, 13.6, 22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -284.29, 14.50, 22.00, 3.10, 0.60, 3.10); // MM-0422 colonnade-S-col-10 abacus
  addAABBCollider(-284.29, 14.5, 22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -265.71, 0.50, 22.00, 3.00, 1.00); // MM-0423 colonnade-S-col-11 plinth
  addCyl(M.marble, -265.71, 1.30, 22.00, 2.40, 0.80); // MM-0424 colonnade-S-col-11 base-torus
  addCyl(M.marble, -265.71, 7.00, 22.00, 1.70, 11.00); // MM-0425 colonnade-S-col-11 shaft-fluted
  H(addCyl(M.marbleDark, -265.71, 12.70, 22.00, 2.00, 0.60)); // MM-0426 colonnade-S-col-11 neck-ring
  addBox(M.marble, -265.71, 13.60, 22.00, 2.70, 1.20, 2.70); // MM-0427 colonnade-S-col-11 capital-echinus
  addAABBCollider(-265.71, 13.6, 22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -265.71, 14.50, 22.00, 3.10, 0.60, 3.10); // MM-0428 colonnade-S-col-11 abacus
  addAABBCollider(-265.71, 14.5, 22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -247.14, 0.50, 22.00, 3.00, 1.00); // MM-0429 colonnade-S-col-12 plinth
  addCyl(M.marble, -247.14, 1.30, 22.00, 2.40, 0.80); // MM-0430 colonnade-S-col-12 base-torus
  addCyl(M.marble, -247.14, 7.00, 22.00, 1.70, 11.00); // MM-0431 colonnade-S-col-12 shaft-fluted
  H(addCyl(M.marbleDark, -247.14, 12.70, 22.00, 2.00, 0.60)); // MM-0432 colonnade-S-col-12 neck-ring
  addBox(M.marble, -247.14, 13.60, 22.00, 2.70, 1.20, 2.70); // MM-0433 colonnade-S-col-12 capital-echinus
  addAABBCollider(-247.14, 13.6, 22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -247.14, 14.50, 22.00, 3.10, 0.60, 3.10); // MM-0434 colonnade-S-col-12 abacus
  addAABBCollider(-247.14, 14.5, 22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -228.57, 0.50, 22.00, 3.00, 1.00); // MM-0435 colonnade-S-col-13 plinth
  addCyl(M.marble, -228.57, 1.30, 22.00, 2.40, 0.80); // MM-0436 colonnade-S-col-13 base-torus
  addCyl(M.marble, -228.57, 7.00, 22.00, 1.70, 11.00); // MM-0437 colonnade-S-col-13 shaft-fluted
  H(addCyl(M.marbleDark, -228.57, 12.70, 22.00, 2.00, 0.60)); // MM-0438 colonnade-S-col-13 neck-ring
  addBox(M.marble, -228.57, 13.60, 22.00, 2.70, 1.20, 2.70); // MM-0439 colonnade-S-col-13 capital-echinus
  addAABBCollider(-228.57, 13.6, 22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -228.57, 14.50, 22.00, 3.10, 0.60, 3.10); // MM-0440 colonnade-S-col-13 abacus
  addAABBCollider(-228.57, 14.5, 22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -210.00, 0.50, 22.00, 3.00, 1.00); // MM-0441 colonnade-S-col-14 plinth
  addCyl(M.marble, -210.00, 1.30, 22.00, 2.40, 0.80); // MM-0442 colonnade-S-col-14 base-torus
  addCyl(M.marble, -210.00, 7.00, 22.00, 1.70, 11.00); // MM-0443 colonnade-S-col-14 shaft-fluted
  H(addCyl(M.marbleDark, -210.00, 12.70, 22.00, 2.00, 0.60)); // MM-0444 colonnade-S-col-14 neck-ring
  addBox(M.marble, -210.00, 13.60, 22.00, 2.70, 1.20, 2.70); // MM-0445 colonnade-S-col-14 capital-echinus
  addAABBCollider(-210, 13.6, 22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -210.00, 14.50, 22.00, 3.10, 0.60, 3.10); // MM-0446 colonnade-S-col-14 abacus
  addAABBCollider(-210, 14.5, 22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -460.71, 15.60, 22.00, 19.20, 1.60, 3.40); // MM-0447 colonnade-S-architrave-bay-00
  addAABBCollider(-460.71, 15.6, 22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -460.71, 16.60, 23.80, 19.20, 0.50, 0.20)); // MM-0448 colonnade-S-frieze-gilt-bay-00
  addBox(M.marbleDark, -460.71, 17.40, 22.00, 20.00, 0.70, 4.00); // MM-0449 colonnade-S-cornice-bay-00
  H(addBox(M.neonCyan, -460.71, 18.00, 22.00, 20.00, 0.25, 0.25)); // MM-0450 colonnade-S-cornice-light-bay-00
  addBox(M.marble, -442.14, 15.60, 22.00, 19.20, 1.60, 3.40); // MM-0451 colonnade-S-architrave-bay-01
  addAABBCollider(-442.14, 15.6, 22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -442.14, 16.60, 23.80, 19.20, 0.50, 0.20)); // MM-0452 colonnade-S-frieze-gilt-bay-01
  addBox(M.marbleDark, -442.14, 17.40, 22.00, 20.00, 0.70, 4.00); // MM-0453 colonnade-S-cornice-bay-01
  H(addBox(M.neonCyan, -442.14, 18.00, 22.00, 20.00, 0.25, 0.25)); // MM-0454 colonnade-S-cornice-light-bay-01
  addBox(M.marble, -423.57, 15.60, 22.00, 19.20, 1.60, 3.40); // MM-0455 colonnade-S-architrave-bay-02
  addAABBCollider(-423.57, 15.6, 22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -423.57, 16.60, 23.80, 19.20, 0.50, 0.20)); // MM-0456 colonnade-S-frieze-gilt-bay-02
  addBox(M.marbleDark, -423.57, 17.40, 22.00, 20.00, 0.70, 4.00); // MM-0457 colonnade-S-cornice-bay-02
  H(addBox(M.neonCyan, -423.57, 18.00, 22.00, 20.00, 0.25, 0.25)); // MM-0458 colonnade-S-cornice-light-bay-02
  addBox(M.marble, -405.00, 15.60, 22.00, 19.20, 1.60, 3.40); // MM-0459 colonnade-S-architrave-bay-03
  addAABBCollider(-405, 15.6, 22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -405.00, 16.60, 23.80, 19.20, 0.50, 0.20)); // MM-0460 colonnade-S-frieze-gilt-bay-03
  addBox(M.marbleDark, -405.00, 17.40, 22.00, 20.00, 0.70, 4.00); // MM-0461 colonnade-S-cornice-bay-03
  H(addBox(M.neonCyan, -405.00, 18.00, 22.00, 20.00, 0.25, 0.25)); // MM-0462 colonnade-S-cornice-light-bay-03
  addBox(M.marble, -386.43, 15.60, 22.00, 19.20, 1.60, 3.40); // MM-0463 colonnade-S-architrave-bay-04
  addAABBCollider(-386.43, 15.6, 22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -386.43, 16.60, 23.80, 19.20, 0.50, 0.20)); // MM-0464 colonnade-S-frieze-gilt-bay-04
  addBox(M.marbleDark, -386.43, 17.40, 22.00, 20.00, 0.70, 4.00); // MM-0465 colonnade-S-cornice-bay-04
  H(addBox(M.neonCyan, -386.43, 18.00, 22.00, 20.00, 0.25, 0.25)); // MM-0466 colonnade-S-cornice-light-bay-04
  addBox(M.marble, -367.86, 15.60, 22.00, 19.20, 1.60, 3.40); // MM-0467 colonnade-S-architrave-bay-05
  addAABBCollider(-367.86, 15.6, 22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -367.86, 16.60, 23.80, 19.20, 0.50, 0.20)); // MM-0468 colonnade-S-frieze-gilt-bay-05
  addBox(M.marbleDark, -367.86, 17.40, 22.00, 20.00, 0.70, 4.00); // MM-0469 colonnade-S-cornice-bay-05
  H(addBox(M.neonCyan, -367.86, 18.00, 22.00, 20.00, 0.25, 0.25)); // MM-0470 colonnade-S-cornice-light-bay-05
  addBox(M.marble, -349.29, 15.60, 22.00, 19.20, 1.60, 3.40); // MM-0471 colonnade-S-architrave-bay-06
  addAABBCollider(-349.29, 15.6, 22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -349.29, 16.60, 23.80, 19.20, 0.50, 0.20)); // MM-0472 colonnade-S-frieze-gilt-bay-06
  addBox(M.marbleDark, -349.29, 17.40, 22.00, 20.00, 0.70, 4.00); // MM-0473 colonnade-S-cornice-bay-06
  H(addBox(M.neonCyan, -349.29, 18.00, 22.00, 20.00, 0.25, 0.25)); // MM-0474 colonnade-S-cornice-light-bay-06
  addBox(M.marble, -330.71, 15.60, 22.00, 19.20, 1.60, 3.40); // MM-0475 colonnade-S-architrave-bay-07
  addAABBCollider(-330.71, 15.6, 22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -330.71, 16.60, 23.80, 19.20, 0.50, 0.20)); // MM-0476 colonnade-S-frieze-gilt-bay-07
  addBox(M.marbleDark, -330.71, 17.40, 22.00, 20.00, 0.70, 4.00); // MM-0477 colonnade-S-cornice-bay-07
  H(addBox(M.neonCyan, -330.71, 18.00, 22.00, 20.00, 0.25, 0.25)); // MM-0478 colonnade-S-cornice-light-bay-07
  addBox(M.marble, -312.14, 15.60, 22.00, 19.20, 1.60, 3.40); // MM-0479 colonnade-S-architrave-bay-08
  addAABBCollider(-312.14, 15.6, 22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -312.14, 16.60, 23.80, 19.20, 0.50, 0.20)); // MM-0480 colonnade-S-frieze-gilt-bay-08
  addBox(M.marbleDark, -312.14, 17.40, 22.00, 20.00, 0.70, 4.00); // MM-0481 colonnade-S-cornice-bay-08
  H(addBox(M.neonCyan, -312.14, 18.00, 22.00, 20.00, 0.25, 0.25)); // MM-0482 colonnade-S-cornice-light-bay-08
  addBox(M.marble, -293.57, 15.60, 22.00, 19.20, 1.60, 3.40); // MM-0483 colonnade-S-architrave-bay-09
  addAABBCollider(-293.57, 15.6, 22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -293.57, 16.60, 23.80, 19.20, 0.50, 0.20)); // MM-0484 colonnade-S-frieze-gilt-bay-09
  addBox(M.marbleDark, -293.57, 17.40, 22.00, 20.00, 0.70, 4.00); // MM-0485 colonnade-S-cornice-bay-09
  H(addBox(M.neonCyan, -293.57, 18.00, 22.00, 20.00, 0.25, 0.25)); // MM-0486 colonnade-S-cornice-light-bay-09
  addBox(M.marble, -275.00, 15.60, 22.00, 19.20, 1.60, 3.40); // MM-0487 colonnade-S-architrave-bay-10
  addAABBCollider(-275, 15.6, 22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -275.00, 16.60, 23.80, 19.20, 0.50, 0.20)); // MM-0488 colonnade-S-frieze-gilt-bay-10
  addBox(M.marbleDark, -275.00, 17.40, 22.00, 20.00, 0.70, 4.00); // MM-0489 colonnade-S-cornice-bay-10
  H(addBox(M.neonCyan, -275.00, 18.00, 22.00, 20.00, 0.25, 0.25)); // MM-0490 colonnade-S-cornice-light-bay-10
  addBox(M.marble, -256.43, 15.60, 22.00, 19.20, 1.60, 3.40); // MM-0491 colonnade-S-architrave-bay-11
  addAABBCollider(-256.43, 15.6, 22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -256.43, 16.60, 23.80, 19.20, 0.50, 0.20)); // MM-0492 colonnade-S-frieze-gilt-bay-11
  addBox(M.marbleDark, -256.43, 17.40, 22.00, 20.00, 0.70, 4.00); // MM-0493 colonnade-S-cornice-bay-11
  H(addBox(M.neonCyan, -256.43, 18.00, 22.00, 20.00, 0.25, 0.25)); // MM-0494 colonnade-S-cornice-light-bay-11
  addBox(M.marble, -237.86, 15.60, 22.00, 19.20, 1.60, 3.40); // MM-0495 colonnade-S-architrave-bay-12
  addAABBCollider(-237.86, 15.6, 22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -237.86, 16.60, 23.80, 19.20, 0.50, 0.20)); // MM-0496 colonnade-S-frieze-gilt-bay-12
  addBox(M.marbleDark, -237.86, 17.40, 22.00, 20.00, 0.70, 4.00); // MM-0497 colonnade-S-cornice-bay-12
  H(addBox(M.neonCyan, -237.86, 18.00, 22.00, 20.00, 0.25, 0.25)); // MM-0498 colonnade-S-cornice-light-bay-12
  addBox(M.marble, -219.29, 15.60, 22.00, 19.20, 1.60, 3.40); // MM-0499 colonnade-S-architrave-bay-13
  addAABBCollider(-219.29, 15.6, 22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -219.29, 16.60, 23.80, 19.20, 0.50, 0.20)); // MM-0500 colonnade-S-frieze-gilt-bay-13
  addBox(M.marbleDark, -219.29, 17.40, 22.00, 20.00, 0.70, 4.00); // MM-0501 colonnade-S-cornice-bay-13
  H(addBox(M.neonCyan, -219.29, 18.00, 22.00, 20.00, 0.25, 0.25)); // MM-0502 colonnade-S-cornice-light-bay-13
  addCyl(M.marbleDark, -470.00, 0.50, -22.00, 3.00, 1.00); // MM-0503 colonnade-N-col-00 plinth
  addCyl(M.marble, -470.00, 1.30, -22.00, 2.40, 0.80); // MM-0504 colonnade-N-col-00 base-torus
  addCyl(M.marble, -470.00, 7.00, -22.00, 1.70, 11.00); // MM-0505 colonnade-N-col-00 shaft-fluted
  H(addCyl(M.marbleDark, -470.00, 12.70, -22.00, 2.00, 0.60)); // MM-0506 colonnade-N-col-00 neck-ring
  addBox(M.marble, -470.00, 13.60, -22.00, 2.70, 1.20, 2.70); // MM-0507 colonnade-N-col-00 capital-echinus
  addAABBCollider(-470, 13.6, -22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -470.00, 14.50, -22.00, 3.10, 0.60, 3.10); // MM-0508 colonnade-N-col-00 abacus
  addAABBCollider(-470, 14.5, -22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -451.43, 0.50, -22.00, 3.00, 1.00); // MM-0509 colonnade-N-col-01 plinth
  addCyl(M.marble, -451.43, 1.30, -22.00, 2.40, 0.80); // MM-0510 colonnade-N-col-01 base-torus
  addCyl(M.marble, -451.43, 7.00, -22.00, 1.70, 11.00); // MM-0511 colonnade-N-col-01 shaft-fluted
  H(addCyl(M.marbleDark, -451.43, 12.70, -22.00, 2.00, 0.60)); // MM-0512 colonnade-N-col-01 neck-ring
  addBox(M.marble, -451.43, 13.60, -22.00, 2.70, 1.20, 2.70); // MM-0513 colonnade-N-col-01 capital-echinus
  addAABBCollider(-451.43, 13.6, -22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -451.43, 14.50, -22.00, 3.10, 0.60, 3.10); // MM-0514 colonnade-N-col-01 abacus
  addAABBCollider(-451.43, 14.5, -22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -432.86, 0.50, -22.00, 3.00, 1.00); // MM-0515 colonnade-N-col-02 plinth
  addCyl(M.marble, -432.86, 1.30, -22.00, 2.40, 0.80); // MM-0516 colonnade-N-col-02 base-torus
  addCyl(M.marble, -432.86, 7.00, -22.00, 1.70, 11.00); // MM-0517 colonnade-N-col-02 shaft-fluted
  H(addCyl(M.marbleDark, -432.86, 12.70, -22.00, 2.00, 0.60)); // MM-0518 colonnade-N-col-02 neck-ring
  addBox(M.marble, -432.86, 13.60, -22.00, 2.70, 1.20, 2.70); // MM-0519 colonnade-N-col-02 capital-echinus
  addAABBCollider(-432.86, 13.6, -22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -432.86, 14.50, -22.00, 3.10, 0.60, 3.10); // MM-0520 colonnade-N-col-02 abacus
  addAABBCollider(-432.86, 14.5, -22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -414.29, 0.50, -22.00, 3.00, 1.00); // MM-0521 colonnade-N-col-03 plinth
  addCyl(M.marble, -414.29, 1.30, -22.00, 2.40, 0.80); // MM-0522 colonnade-N-col-03 base-torus
  addCyl(M.marble, -414.29, 7.00, -22.00, 1.70, 11.00); // MM-0523 colonnade-N-col-03 shaft-fluted
  H(addCyl(M.marbleDark, -414.29, 12.70, -22.00, 2.00, 0.60)); // MM-0524 colonnade-N-col-03 neck-ring
  addBox(M.marble, -414.29, 13.60, -22.00, 2.70, 1.20, 2.70); // MM-0525 colonnade-N-col-03 capital-echinus
  addAABBCollider(-414.29, 13.6, -22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -414.29, 14.50, -22.00, 3.10, 0.60, 3.10); // MM-0526 colonnade-N-col-03 abacus
  addAABBCollider(-414.29, 14.5, -22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -395.71, 0.50, -22.00, 3.00, 1.00); // MM-0527 colonnade-N-col-04 plinth
  addCyl(M.marble, -395.71, 1.30, -22.00, 2.40, 0.80); // MM-0528 colonnade-N-col-04 base-torus
  addCyl(M.marble, -395.71, 7.00, -22.00, 1.70, 11.00); // MM-0529 colonnade-N-col-04 shaft-fluted
  H(addCyl(M.marbleDark, -395.71, 12.70, -22.00, 2.00, 0.60)); // MM-0530 colonnade-N-col-04 neck-ring
  addBox(M.marble, -395.71, 13.60, -22.00, 2.70, 1.20, 2.70); // MM-0531 colonnade-N-col-04 capital-echinus
  addAABBCollider(-395.71, 13.6, -22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -395.71, 14.50, -22.00, 3.10, 0.60, 3.10); // MM-0532 colonnade-N-col-04 abacus
  addAABBCollider(-395.71, 14.5, -22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -377.14, 0.50, -22.00, 3.00, 1.00); // MM-0533 colonnade-N-col-05 plinth
  addCyl(M.marble, -377.14, 1.30, -22.00, 2.40, 0.80); // MM-0534 colonnade-N-col-05 base-torus
  addCyl(M.marble, -377.14, 7.00, -22.00, 1.70, 11.00); // MM-0535 colonnade-N-col-05 shaft-fluted
  H(addCyl(M.marbleDark, -377.14, 12.70, -22.00, 2.00, 0.60)); // MM-0536 colonnade-N-col-05 neck-ring
  addBox(M.marble, -377.14, 13.60, -22.00, 2.70, 1.20, 2.70); // MM-0537 colonnade-N-col-05 capital-echinus
  addAABBCollider(-377.14, 13.6, -22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -377.14, 14.50, -22.00, 3.10, 0.60, 3.10); // MM-0538 colonnade-N-col-05 abacus
  addAABBCollider(-377.14, 14.5, -22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -358.57, 0.50, -22.00, 3.00, 1.00); // MM-0539 colonnade-N-col-06 plinth
  addCyl(M.marble, -358.57, 1.30, -22.00, 2.40, 0.80); // MM-0540 colonnade-N-col-06 base-torus
  addCyl(M.marble, -358.57, 7.00, -22.00, 1.70, 11.00); // MM-0541 colonnade-N-col-06 shaft-fluted
  H(addCyl(M.marbleDark, -358.57, 12.70, -22.00, 2.00, 0.60)); // MM-0542 colonnade-N-col-06 neck-ring
  addBox(M.marble, -358.57, 13.60, -22.00, 2.70, 1.20, 2.70); // MM-0543 colonnade-N-col-06 capital-echinus
  addAABBCollider(-358.57, 13.6, -22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -358.57, 14.50, -22.00, 3.10, 0.60, 3.10); // MM-0544 colonnade-N-col-06 abacus
  addAABBCollider(-358.57, 14.5, -22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -340.00, 0.50, -22.00, 3.00, 1.00); // MM-0545 colonnade-N-col-07 plinth
  addCyl(M.marble, -340.00, 1.30, -22.00, 2.40, 0.80); // MM-0546 colonnade-N-col-07 base-torus
  addCyl(M.marble, -340.00, 7.00, -22.00, 1.70, 11.00); // MM-0547 colonnade-N-col-07 shaft-fluted
  H(addCyl(M.marbleDark, -340.00, 12.70, -22.00, 2.00, 0.60)); // MM-0548 colonnade-N-col-07 neck-ring
  addBox(M.marble, -340.00, 13.60, -22.00, 2.70, 1.20, 2.70); // MM-0549 colonnade-N-col-07 capital-echinus
  addAABBCollider(-340, 13.6, -22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -340.00, 14.50, -22.00, 3.10, 0.60, 3.10); // MM-0550 colonnade-N-col-07 abacus
  addAABBCollider(-340, 14.5, -22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -321.43, 0.50, -22.00, 3.00, 1.00); // MM-0551 colonnade-N-col-08 plinth
  addCyl(M.marble, -321.43, 1.30, -22.00, 2.40, 0.80); // MM-0552 colonnade-N-col-08 base-torus
  addCyl(M.marble, -321.43, 7.00, -22.00, 1.70, 11.00); // MM-0553 colonnade-N-col-08 shaft-fluted
  H(addCyl(M.marbleDark, -321.43, 12.70, -22.00, 2.00, 0.60)); // MM-0554 colonnade-N-col-08 neck-ring
  addBox(M.marble, -321.43, 13.60, -22.00, 2.70, 1.20, 2.70); // MM-0555 colonnade-N-col-08 capital-echinus
  addAABBCollider(-321.43, 13.6, -22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -321.43, 14.50, -22.00, 3.10, 0.60, 3.10); // MM-0556 colonnade-N-col-08 abacus
  addAABBCollider(-321.43, 14.5, -22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -302.86, 0.50, -22.00, 3.00, 1.00); // MM-0557 colonnade-N-col-09 plinth
  addCyl(M.marble, -302.86, 1.30, -22.00, 2.40, 0.80); // MM-0558 colonnade-N-col-09 base-torus
  addCyl(M.marble, -302.86, 7.00, -22.00, 1.70, 11.00); // MM-0559 colonnade-N-col-09 shaft-fluted
  H(addCyl(M.marbleDark, -302.86, 12.70, -22.00, 2.00, 0.60)); // MM-0560 colonnade-N-col-09 neck-ring
  addBox(M.marble, -302.86, 13.60, -22.00, 2.70, 1.20, 2.70); // MM-0561 colonnade-N-col-09 capital-echinus
  addAABBCollider(-302.86, 13.6, -22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -302.86, 14.50, -22.00, 3.10, 0.60, 3.10); // MM-0562 colonnade-N-col-09 abacus
  addAABBCollider(-302.86, 14.5, -22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -284.29, 0.50, -22.00, 3.00, 1.00); // MM-0563 colonnade-N-col-10 plinth
  addCyl(M.marble, -284.29, 1.30, -22.00, 2.40, 0.80); // MM-0564 colonnade-N-col-10 base-torus
  addCyl(M.marble, -284.29, 7.00, -22.00, 1.70, 11.00); // MM-0565 colonnade-N-col-10 shaft-fluted
  H(addCyl(M.marbleDark, -284.29, 12.70, -22.00, 2.00, 0.60)); // MM-0566 colonnade-N-col-10 neck-ring
  addBox(M.marble, -284.29, 13.60, -22.00, 2.70, 1.20, 2.70); // MM-0567 colonnade-N-col-10 capital-echinus
  addAABBCollider(-284.29, 13.6, -22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -284.29, 14.50, -22.00, 3.10, 0.60, 3.10); // MM-0568 colonnade-N-col-10 abacus
  addAABBCollider(-284.29, 14.5, -22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -265.71, 0.50, -22.00, 3.00, 1.00); // MM-0569 colonnade-N-col-11 plinth
  addCyl(M.marble, -265.71, 1.30, -22.00, 2.40, 0.80); // MM-0570 colonnade-N-col-11 base-torus
  addCyl(M.marble, -265.71, 7.00, -22.00, 1.70, 11.00); // MM-0571 colonnade-N-col-11 shaft-fluted
  H(addCyl(M.marbleDark, -265.71, 12.70, -22.00, 2.00, 0.60)); // MM-0572 colonnade-N-col-11 neck-ring
  addBox(M.marble, -265.71, 13.60, -22.00, 2.70, 1.20, 2.70); // MM-0573 colonnade-N-col-11 capital-echinus
  addAABBCollider(-265.71, 13.6, -22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -265.71, 14.50, -22.00, 3.10, 0.60, 3.10); // MM-0574 colonnade-N-col-11 abacus
  addAABBCollider(-265.71, 14.5, -22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -247.14, 0.50, -22.00, 3.00, 1.00); // MM-0575 colonnade-N-col-12 plinth
  addCyl(M.marble, -247.14, 1.30, -22.00, 2.40, 0.80); // MM-0576 colonnade-N-col-12 base-torus
  addCyl(M.marble, -247.14, 7.00, -22.00, 1.70, 11.00); // MM-0577 colonnade-N-col-12 shaft-fluted
  H(addCyl(M.marbleDark, -247.14, 12.70, -22.00, 2.00, 0.60)); // MM-0578 colonnade-N-col-12 neck-ring
  addBox(M.marble, -247.14, 13.60, -22.00, 2.70, 1.20, 2.70); // MM-0579 colonnade-N-col-12 capital-echinus
  addAABBCollider(-247.14, 13.6, -22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -247.14, 14.50, -22.00, 3.10, 0.60, 3.10); // MM-0580 colonnade-N-col-12 abacus
  addAABBCollider(-247.14, 14.5, -22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -228.57, 0.50, -22.00, 3.00, 1.00); // MM-0581 colonnade-N-col-13 plinth
  addCyl(M.marble, -228.57, 1.30, -22.00, 2.40, 0.80); // MM-0582 colonnade-N-col-13 base-torus
  addCyl(M.marble, -228.57, 7.00, -22.00, 1.70, 11.00); // MM-0583 colonnade-N-col-13 shaft-fluted
  H(addCyl(M.marbleDark, -228.57, 12.70, -22.00, 2.00, 0.60)); // MM-0584 colonnade-N-col-13 neck-ring
  addBox(M.marble, -228.57, 13.60, -22.00, 2.70, 1.20, 2.70); // MM-0585 colonnade-N-col-13 capital-echinus
  addAABBCollider(-228.57, 13.6, -22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -228.57, 14.50, -22.00, 3.10, 0.60, 3.10); // MM-0586 colonnade-N-col-13 abacus
  addAABBCollider(-228.57, 14.5, -22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marbleDark, -210.00, 0.50, -22.00, 3.00, 1.00); // MM-0587 colonnade-N-col-14 plinth
  addCyl(M.marble, -210.00, 1.30, -22.00, 2.40, 0.80); // MM-0588 colonnade-N-col-14 base-torus
  addCyl(M.marble, -210.00, 7.00, -22.00, 1.70, 11.00); // MM-0589 colonnade-N-col-14 shaft-fluted
  H(addCyl(M.marbleDark, -210.00, 12.70, -22.00, 2.00, 0.60)); // MM-0590 colonnade-N-col-14 neck-ring
  addBox(M.marble, -210.00, 13.60, -22.00, 2.70, 1.20, 2.70); // MM-0591 colonnade-N-col-14 capital-echinus
  addAABBCollider(-210, 13.6, -22, 2.7, 1.2, 2.7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -210.00, 14.50, -22.00, 3.10, 0.60, 3.10); // MM-0592 colonnade-N-col-14 abacus
  addAABBCollider(-210, 14.5, -22, 3.1, 0.6, 3.1, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -460.71, 15.60, -22.00, 19.20, 1.60, 3.40); // MM-0593 colonnade-N-architrave-bay-00
  addAABBCollider(-460.71, 15.6, -22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -460.71, 16.60, -23.80, 19.20, 0.50, 0.20)); // MM-0594 colonnade-N-frieze-gilt-bay-00
  addBox(M.marbleDark, -460.71, 17.40, -22.00, 20.00, 0.70, 4.00); // MM-0595 colonnade-N-cornice-bay-00
  H(addBox(M.neonCyan, -460.71, 18.00, -22.00, 20.00, 0.25, 0.25)); // MM-0596 colonnade-N-cornice-light-bay-00
  addBox(M.marble, -442.14, 15.60, -22.00, 19.20, 1.60, 3.40); // MM-0597 colonnade-N-architrave-bay-01
  addAABBCollider(-442.14, 15.6, -22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -442.14, 16.60, -23.80, 19.20, 0.50, 0.20)); // MM-0598 colonnade-N-frieze-gilt-bay-01
  addBox(M.marbleDark, -442.14, 17.40, -22.00, 20.00, 0.70, 4.00); // MM-0599 colonnade-N-cornice-bay-01
  H(addBox(M.neonCyan, -442.14, 18.00, -22.00, 20.00, 0.25, 0.25)); // MM-0600 colonnade-N-cornice-light-bay-01
  addBox(M.marble, -423.57, 15.60, -22.00, 19.20, 1.60, 3.40); // MM-0601 colonnade-N-architrave-bay-02
  addAABBCollider(-423.57, 15.6, -22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -423.57, 16.60, -23.80, 19.20, 0.50, 0.20)); // MM-0602 colonnade-N-frieze-gilt-bay-02
  addBox(M.marbleDark, -423.57, 17.40, -22.00, 20.00, 0.70, 4.00); // MM-0603 colonnade-N-cornice-bay-02
  H(addBox(M.neonCyan, -423.57, 18.00, -22.00, 20.00, 0.25, 0.25)); // MM-0604 colonnade-N-cornice-light-bay-02
  addBox(M.marble, -405.00, 15.60, -22.00, 19.20, 1.60, 3.40); // MM-0605 colonnade-N-architrave-bay-03
  addAABBCollider(-405, 15.6, -22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -405.00, 16.60, -23.80, 19.20, 0.50, 0.20)); // MM-0606 colonnade-N-frieze-gilt-bay-03
  addBox(M.marbleDark, -405.00, 17.40, -22.00, 20.00, 0.70, 4.00); // MM-0607 colonnade-N-cornice-bay-03
  H(addBox(M.neonCyan, -405.00, 18.00, -22.00, 20.00, 0.25, 0.25)); // MM-0608 colonnade-N-cornice-light-bay-03
  addBox(M.marble, -386.43, 15.60, -22.00, 19.20, 1.60, 3.40); // MM-0609 colonnade-N-architrave-bay-04
  addAABBCollider(-386.43, 15.6, -22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -386.43, 16.60, -23.80, 19.20, 0.50, 0.20)); // MM-0610 colonnade-N-frieze-gilt-bay-04
  addBox(M.marbleDark, -386.43, 17.40, -22.00, 20.00, 0.70, 4.00); // MM-0611 colonnade-N-cornice-bay-04
  H(addBox(M.neonCyan, -386.43, 18.00, -22.00, 20.00, 0.25, 0.25)); // MM-0612 colonnade-N-cornice-light-bay-04
  addBox(M.marble, -367.86, 15.60, -22.00, 19.20, 1.60, 3.40); // MM-0613 colonnade-N-architrave-bay-05
  addAABBCollider(-367.86, 15.6, -22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -367.86, 16.60, -23.80, 19.20, 0.50, 0.20)); // MM-0614 colonnade-N-frieze-gilt-bay-05
  addBox(M.marbleDark, -367.86, 17.40, -22.00, 20.00, 0.70, 4.00); // MM-0615 colonnade-N-cornice-bay-05
  H(addBox(M.neonCyan, -367.86, 18.00, -22.00, 20.00, 0.25, 0.25)); // MM-0616 colonnade-N-cornice-light-bay-05
  addBox(M.marble, -349.29, 15.60, -22.00, 19.20, 1.60, 3.40); // MM-0617 colonnade-N-architrave-bay-06
  addAABBCollider(-349.29, 15.6, -22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -349.29, 16.60, -23.80, 19.20, 0.50, 0.20)); // MM-0618 colonnade-N-frieze-gilt-bay-06
  addBox(M.marbleDark, -349.29, 17.40, -22.00, 20.00, 0.70, 4.00); // MM-0619 colonnade-N-cornice-bay-06
  H(addBox(M.neonCyan, -349.29, 18.00, -22.00, 20.00, 0.25, 0.25)); // MM-0620 colonnade-N-cornice-light-bay-06
  addBox(M.marble, -330.71, 15.60, -22.00, 19.20, 1.60, 3.40); // MM-0621 colonnade-N-architrave-bay-07
  addAABBCollider(-330.71, 15.6, -22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -330.71, 16.60, -23.80, 19.20, 0.50, 0.20)); // MM-0622 colonnade-N-frieze-gilt-bay-07
  addBox(M.marbleDark, -330.71, 17.40, -22.00, 20.00, 0.70, 4.00); // MM-0623 colonnade-N-cornice-bay-07
  H(addBox(M.neonCyan, -330.71, 18.00, -22.00, 20.00, 0.25, 0.25)); // MM-0624 colonnade-N-cornice-light-bay-07
  addBox(M.marble, -312.14, 15.60, -22.00, 19.20, 1.60, 3.40); // MM-0625 colonnade-N-architrave-bay-08
  addAABBCollider(-312.14, 15.6, -22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -312.14, 16.60, -23.80, 19.20, 0.50, 0.20)); // MM-0626 colonnade-N-frieze-gilt-bay-08
  addBox(M.marbleDark, -312.14, 17.40, -22.00, 20.00, 0.70, 4.00); // MM-0627 colonnade-N-cornice-bay-08
  H(addBox(M.neonCyan, -312.14, 18.00, -22.00, 20.00, 0.25, 0.25)); // MM-0628 colonnade-N-cornice-light-bay-08
  addBox(M.marble, -293.57, 15.60, -22.00, 19.20, 1.60, 3.40); // MM-0629 colonnade-N-architrave-bay-09
  addAABBCollider(-293.57, 15.6, -22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -293.57, 16.60, -23.80, 19.20, 0.50, 0.20)); // MM-0630 colonnade-N-frieze-gilt-bay-09
  addBox(M.marbleDark, -293.57, 17.40, -22.00, 20.00, 0.70, 4.00); // MM-0631 colonnade-N-cornice-bay-09
  H(addBox(M.neonCyan, -293.57, 18.00, -22.00, 20.00, 0.25, 0.25)); // MM-0632 colonnade-N-cornice-light-bay-09
  addBox(M.marble, -275.00, 15.60, -22.00, 19.20, 1.60, 3.40); // MM-0633 colonnade-N-architrave-bay-10
  addAABBCollider(-275, 15.6, -22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -275.00, 16.60, -23.80, 19.20, 0.50, 0.20)); // MM-0634 colonnade-N-frieze-gilt-bay-10
  addBox(M.marbleDark, -275.00, 17.40, -22.00, 20.00, 0.70, 4.00); // MM-0635 colonnade-N-cornice-bay-10
  H(addBox(M.neonCyan, -275.00, 18.00, -22.00, 20.00, 0.25, 0.25)); // MM-0636 colonnade-N-cornice-light-bay-10
  addBox(M.marble, -256.43, 15.60, -22.00, 19.20, 1.60, 3.40); // MM-0637 colonnade-N-architrave-bay-11
  addAABBCollider(-256.43, 15.6, -22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -256.43, 16.60, -23.80, 19.20, 0.50, 0.20)); // MM-0638 colonnade-N-frieze-gilt-bay-11
  addBox(M.marbleDark, -256.43, 17.40, -22.00, 20.00, 0.70, 4.00); // MM-0639 colonnade-N-cornice-bay-11
  H(addBox(M.neonCyan, -256.43, 18.00, -22.00, 20.00, 0.25, 0.25)); // MM-0640 colonnade-N-cornice-light-bay-11
  addBox(M.marble, -237.86, 15.60, -22.00, 19.20, 1.60, 3.40); // MM-0641 colonnade-N-architrave-bay-12
  addAABBCollider(-237.86, 15.6, -22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -237.86, 16.60, -23.80, 19.20, 0.50, 0.20)); // MM-0642 colonnade-N-frieze-gilt-bay-12
  addBox(M.marbleDark, -237.86, 17.40, -22.00, 20.00, 0.70, 4.00); // MM-0643 colonnade-N-cornice-bay-12
  H(addBox(M.neonCyan, -237.86, 18.00, -22.00, 20.00, 0.25, 0.25)); // MM-0644 colonnade-N-cornice-light-bay-12
  addBox(M.marble, -219.29, 15.60, -22.00, 19.20, 1.60, 3.40); // MM-0645 colonnade-N-architrave-bay-13
  addAABBCollider(-219.29, 15.6, -22, 19.2, 1.6, 3.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -219.29, 16.60, -23.80, 19.20, 0.50, 0.20)); // MM-0646 colonnade-N-frieze-gilt-bay-13
  addBox(M.marbleDark, -219.29, 17.40, -22.00, 20.00, 0.70, 4.00); // MM-0647 colonnade-N-cornice-bay-13
  H(addBox(M.neonCyan, -219.29, 18.00, -22.00, 20.00, 0.25, 0.25)); // MM-0648 colonnade-N-cornice-light-bay-13
  if (BD >= 1) {
  H(addBox(M.marbleDark, -450.00, 1.90, 30.00, 20.00, 0.35, 0.90)); // MM-0649 balustrade-S-rail-bay-00
  H(addBox(M.marbleDark, -450.00, 0.90, 30.00, 20.00, 0.30, 0.70)); // MM-0650 balustrade-S-plinth-bay-00
  H(addCyl(M.marble, -457.50, 1.40, 30.00, 0.45, 1.10)); // MM-0651 balustrade-S-baluster-00-0
  H(addCyl(M.marble, -454.50, 1.40, 30.00, 0.45, 1.10)); // MM-0652 balustrade-S-baluster-00-1
  H(addCyl(M.marble, -451.50, 1.40, 30.00, 0.45, 1.10)); // MM-0653 balustrade-S-baluster-00-2
  H(addCyl(M.marble, -448.50, 1.40, 30.00, 0.45, 1.10)); // MM-0654 balustrade-S-baluster-00-3
  H(addCyl(M.marble, -445.50, 1.40, 30.00, 0.45, 1.10)); // MM-0655 balustrade-S-baluster-00-4
  H(addCyl(M.marble, -442.50, 1.40, 30.00, 0.45, 1.10)); // MM-0656 balustrade-S-baluster-00-5
  H(addBox(M.marbleDark, -430.00, 1.90, 30.00, 20.00, 0.35, 0.90)); // MM-0657 balustrade-S-rail-bay-01
  H(addBox(M.marbleDark, -430.00, 0.90, 30.00, 20.00, 0.30, 0.70)); // MM-0658 balustrade-S-plinth-bay-01
  H(addCyl(M.marble, -437.50, 1.40, 30.00, 0.45, 1.10)); // MM-0659 balustrade-S-baluster-01-0
  H(addCyl(M.marble, -434.50, 1.40, 30.00, 0.45, 1.10)); // MM-0660 balustrade-S-baluster-01-1
  H(addCyl(M.marble, -431.50, 1.40, 30.00, 0.45, 1.10)); // MM-0661 balustrade-S-baluster-01-2
  H(addCyl(M.marble, -428.50, 1.40, 30.00, 0.45, 1.10)); // MM-0662 balustrade-S-baluster-01-3
  H(addCyl(M.marble, -425.50, 1.40, 30.00, 0.45, 1.10)); // MM-0663 balustrade-S-baluster-01-4
  H(addCyl(M.marble, -422.50, 1.40, 30.00, 0.45, 1.10)); // MM-0664 balustrade-S-baluster-01-5
  H(addBox(M.marbleDark, -410.00, 1.90, 30.00, 20.00, 0.35, 0.90)); // MM-0665 balustrade-S-rail-bay-02
  H(addBox(M.marbleDark, -410.00, 0.90, 30.00, 20.00, 0.30, 0.70)); // MM-0666 balustrade-S-plinth-bay-02
  H(addCyl(M.marble, -417.50, 1.40, 30.00, 0.45, 1.10)); // MM-0667 balustrade-S-baluster-02-0
  H(addCyl(M.marble, -414.50, 1.40, 30.00, 0.45, 1.10)); // MM-0668 balustrade-S-baluster-02-1
  H(addCyl(M.marble, -411.50, 1.40, 30.00, 0.45, 1.10)); // MM-0669 balustrade-S-baluster-02-2
  H(addCyl(M.marble, -408.50, 1.40, 30.00, 0.45, 1.10)); // MM-0670 balustrade-S-baluster-02-3
  H(addCyl(M.marble, -405.50, 1.40, 30.00, 0.45, 1.10)); // MM-0671 balustrade-S-baluster-02-4
  H(addCyl(M.marble, -402.50, 1.40, 30.00, 0.45, 1.10)); // MM-0672 balustrade-S-baluster-02-5
  H(addBox(M.marbleDark, -390.00, 1.90, 30.00, 20.00, 0.35, 0.90)); // MM-0673 balustrade-S-rail-bay-03
  H(addBox(M.marbleDark, -390.00, 0.90, 30.00, 20.00, 0.30, 0.70)); // MM-0674 balustrade-S-plinth-bay-03
  H(addCyl(M.marble, -397.50, 1.40, 30.00, 0.45, 1.10)); // MM-0675 balustrade-S-baluster-03-0
  H(addCyl(M.marble, -394.50, 1.40, 30.00, 0.45, 1.10)); // MM-0676 balustrade-S-baluster-03-1
  H(addCyl(M.marble, -391.50, 1.40, 30.00, 0.45, 1.10)); // MM-0677 balustrade-S-baluster-03-2
  H(addCyl(M.marble, -388.50, 1.40, 30.00, 0.45, 1.10)); // MM-0678 balustrade-S-baluster-03-3
  H(addCyl(M.marble, -385.50, 1.40, 30.00, 0.45, 1.10)); // MM-0679 balustrade-S-baluster-03-4
  H(addCyl(M.marble, -382.50, 1.40, 30.00, 0.45, 1.10)); // MM-0680 balustrade-S-baluster-03-5
  H(addBox(M.marbleDark, -370.00, 1.90, 30.00, 20.00, 0.35, 0.90)); // MM-0681 balustrade-S-rail-bay-04
  H(addBox(M.marbleDark, -370.00, 0.90, 30.00, 20.00, 0.30, 0.70)); // MM-0682 balustrade-S-plinth-bay-04
  H(addCyl(M.marble, -377.50, 1.40, 30.00, 0.45, 1.10)); // MM-0683 balustrade-S-baluster-04-0
  H(addCyl(M.marble, -374.50, 1.40, 30.00, 0.45, 1.10)); // MM-0684 balustrade-S-baluster-04-1
  H(addCyl(M.marble, -371.50, 1.40, 30.00, 0.45, 1.10)); // MM-0685 balustrade-S-baluster-04-2
  H(addCyl(M.marble, -368.50, 1.40, 30.00, 0.45, 1.10)); // MM-0686 balustrade-S-baluster-04-3
  H(addCyl(M.marble, -365.50, 1.40, 30.00, 0.45, 1.10)); // MM-0687 balustrade-S-baluster-04-4
  H(addCyl(M.marble, -362.50, 1.40, 30.00, 0.45, 1.10)); // MM-0688 balustrade-S-baluster-04-5
  H(addBox(M.marbleDark, -350.00, 1.90, 30.00, 20.00, 0.35, 0.90)); // MM-0689 balustrade-S-rail-bay-05
  H(addBox(M.marbleDark, -350.00, 0.90, 30.00, 20.00, 0.30, 0.70)); // MM-0690 balustrade-S-plinth-bay-05
  H(addCyl(M.marble, -357.50, 1.40, 30.00, 0.45, 1.10)); // MM-0691 balustrade-S-baluster-05-0
  H(addCyl(M.marble, -354.50, 1.40, 30.00, 0.45, 1.10)); // MM-0692 balustrade-S-baluster-05-1
  H(addCyl(M.marble, -351.50, 1.40, 30.00, 0.45, 1.10)); // MM-0693 balustrade-S-baluster-05-2
  H(addCyl(M.marble, -348.50, 1.40, 30.00, 0.45, 1.10)); // MM-0694 balustrade-S-baluster-05-3
  H(addCyl(M.marble, -345.50, 1.40, 30.00, 0.45, 1.10)); // MM-0695 balustrade-S-baluster-05-4
  H(addCyl(M.marble, -342.50, 1.40, 30.00, 0.45, 1.10)); // MM-0696 balustrade-S-baluster-05-5
  H(addBox(M.marbleDark, -330.00, 1.90, 30.00, 20.00, 0.35, 0.90)); // MM-0697 balustrade-S-rail-bay-06
  H(addBox(M.marbleDark, -330.00, 0.90, 30.00, 20.00, 0.30, 0.70)); // MM-0698 balustrade-S-plinth-bay-06
  H(addCyl(M.marble, -337.50, 1.40, 30.00, 0.45, 1.10)); // MM-0699 balustrade-S-baluster-06-0
  H(addCyl(M.marble, -334.50, 1.40, 30.00, 0.45, 1.10)); // MM-0700 balustrade-S-baluster-06-1
  H(addCyl(M.marble, -331.50, 1.40, 30.00, 0.45, 1.10)); // MM-0701 balustrade-S-baluster-06-2
  H(addCyl(M.marble, -328.50, 1.40, 30.00, 0.45, 1.10)); // MM-0702 balustrade-S-baluster-06-3
  H(addCyl(M.marble, -325.50, 1.40, 30.00, 0.45, 1.10)); // MM-0703 balustrade-S-baluster-06-4
  H(addCyl(M.marble, -322.50, 1.40, 30.00, 0.45, 1.10)); // MM-0704 balustrade-S-baluster-06-5
  H(addBox(M.marbleDark, -310.00, 1.90, 30.00, 20.00, 0.35, 0.90)); // MM-0705 balustrade-S-rail-bay-07
  H(addBox(M.marbleDark, -310.00, 0.90, 30.00, 20.00, 0.30, 0.70)); // MM-0706 balustrade-S-plinth-bay-07
  H(addCyl(M.marble, -317.50, 1.40, 30.00, 0.45, 1.10)); // MM-0707 balustrade-S-baluster-07-0
  H(addCyl(M.marble, -314.50, 1.40, 30.00, 0.45, 1.10)); // MM-0708 balustrade-S-baluster-07-1
  H(addCyl(M.marble, -311.50, 1.40, 30.00, 0.45, 1.10)); // MM-0709 balustrade-S-baluster-07-2
  H(addCyl(M.marble, -308.50, 1.40, 30.00, 0.45, 1.10)); // MM-0710 balustrade-S-baluster-07-3
  H(addCyl(M.marble, -305.50, 1.40, 30.00, 0.45, 1.10)); // MM-0711 balustrade-S-baluster-07-4
  H(addCyl(M.marble, -302.50, 1.40, 30.00, 0.45, 1.10)); // MM-0712 balustrade-S-baluster-07-5
  H(addBox(M.marbleDark, -290.00, 1.90, 30.00, 20.00, 0.35, 0.90)); // MM-0713 balustrade-S-rail-bay-08
  H(addBox(M.marbleDark, -290.00, 0.90, 30.00, 20.00, 0.30, 0.70)); // MM-0714 balustrade-S-plinth-bay-08
  H(addCyl(M.marble, -297.50, 1.40, 30.00, 0.45, 1.10)); // MM-0715 balustrade-S-baluster-08-0
  H(addCyl(M.marble, -294.50, 1.40, 30.00, 0.45, 1.10)); // MM-0716 balustrade-S-baluster-08-1
  H(addCyl(M.marble, -291.50, 1.40, 30.00, 0.45, 1.10)); // MM-0717 balustrade-S-baluster-08-2
  H(addCyl(M.marble, -288.50, 1.40, 30.00, 0.45, 1.10)); // MM-0718 balustrade-S-baluster-08-3
  H(addCyl(M.marble, -285.50, 1.40, 30.00, 0.45, 1.10)); // MM-0719 balustrade-S-baluster-08-4
  H(addCyl(M.marble, -282.50, 1.40, 30.00, 0.45, 1.10)); // MM-0720 balustrade-S-baluster-08-5
  H(addBox(M.marbleDark, -270.00, 1.90, 30.00, 20.00, 0.35, 0.90)); // MM-0721 balustrade-S-rail-bay-09
  H(addBox(M.marbleDark, -270.00, 0.90, 30.00, 20.00, 0.30, 0.70)); // MM-0722 balustrade-S-plinth-bay-09
  H(addCyl(M.marble, -277.50, 1.40, 30.00, 0.45, 1.10)); // MM-0723 balustrade-S-baluster-09-0
  H(addCyl(M.marble, -274.50, 1.40, 30.00, 0.45, 1.10)); // MM-0724 balustrade-S-baluster-09-1
  H(addCyl(M.marble, -271.50, 1.40, 30.00, 0.45, 1.10)); // MM-0725 balustrade-S-baluster-09-2
  H(addCyl(M.marble, -268.50, 1.40, 30.00, 0.45, 1.10)); // MM-0726 balustrade-S-baluster-09-3
  H(addCyl(M.marble, -265.50, 1.40, 30.00, 0.45, 1.10)); // MM-0727 balustrade-S-baluster-09-4
  H(addCyl(M.marble, -262.50, 1.40, 30.00, 0.45, 1.10)); // MM-0728 balustrade-S-baluster-09-5
  H(addBox(M.marbleDark, -250.00, 1.90, 30.00, 20.00, 0.35, 0.90)); // MM-0729 balustrade-S-rail-bay-10
  H(addBox(M.marbleDark, -250.00, 0.90, 30.00, 20.00, 0.30, 0.70)); // MM-0730 balustrade-S-plinth-bay-10
  H(addCyl(M.marble, -257.50, 1.40, 30.00, 0.45, 1.10)); // MM-0731 balustrade-S-baluster-10-0
  H(addCyl(M.marble, -254.50, 1.40, 30.00, 0.45, 1.10)); // MM-0732 balustrade-S-baluster-10-1
  H(addCyl(M.marble, -251.50, 1.40, 30.00, 0.45, 1.10)); // MM-0733 balustrade-S-baluster-10-2
  H(addCyl(M.marble, -248.50, 1.40, 30.00, 0.45, 1.10)); // MM-0734 balustrade-S-baluster-10-3
  H(addCyl(M.marble, -245.50, 1.40, 30.00, 0.45, 1.10)); // MM-0735 balustrade-S-baluster-10-4
  H(addCyl(M.marble, -242.50, 1.40, 30.00, 0.45, 1.10)); // MM-0736 balustrade-S-baluster-10-5
  H(addBox(M.marbleDark, -230.00, 1.90, 30.00, 20.00, 0.35, 0.90)); // MM-0737 balustrade-S-rail-bay-11
  H(addBox(M.marbleDark, -230.00, 0.90, 30.00, 20.00, 0.30, 0.70)); // MM-0738 balustrade-S-plinth-bay-11
  H(addCyl(M.marble, -237.50, 1.40, 30.00, 0.45, 1.10)); // MM-0739 balustrade-S-baluster-11-0
  H(addCyl(M.marble, -234.50, 1.40, 30.00, 0.45, 1.10)); // MM-0740 balustrade-S-baluster-11-1
  H(addCyl(M.marble, -231.50, 1.40, 30.00, 0.45, 1.10)); // MM-0741 balustrade-S-baluster-11-2
  H(addCyl(M.marble, -228.50, 1.40, 30.00, 0.45, 1.10)); // MM-0742 balustrade-S-baluster-11-3
  H(addCyl(M.marble, -225.50, 1.40, 30.00, 0.45, 1.10)); // MM-0743 balustrade-S-baluster-11-4
  H(addCyl(M.marble, -222.50, 1.40, 30.00, 0.45, 1.10)); // MM-0744 balustrade-S-baluster-11-5
  H(addBox(M.marbleDark, -210.00, 1.90, 30.00, 20.00, 0.35, 0.90)); // MM-0745 balustrade-S-rail-bay-12
  H(addBox(M.marbleDark, -210.00, 0.90, 30.00, 20.00, 0.30, 0.70)); // MM-0746 balustrade-S-plinth-bay-12
  H(addCyl(M.marble, -217.50, 1.40, 30.00, 0.45, 1.10)); // MM-0747 balustrade-S-baluster-12-0
  H(addCyl(M.marble, -214.50, 1.40, 30.00, 0.45, 1.10)); // MM-0748 balustrade-S-baluster-12-1
  H(addCyl(M.marble, -211.50, 1.40, 30.00, 0.45, 1.10)); // MM-0749 balustrade-S-baluster-12-2
  H(addCyl(M.marble, -208.50, 1.40, 30.00, 0.45, 1.10)); // MM-0750 balustrade-S-baluster-12-3
  H(addCyl(M.marble, -205.50, 1.40, 30.00, 0.45, 1.10)); // MM-0751 balustrade-S-baluster-12-4
  H(addCyl(M.marble, -202.50, 1.40, 30.00, 0.45, 1.10)); // MM-0752 balustrade-S-baluster-12-5
  H(addBox(M.marbleDark, -450.00, 1.90, -30.00, 20.00, 0.35, 0.90)); // MM-0753 balustrade-N-rail-bay-00
  H(addBox(M.marbleDark, -450.00, 0.90, -30.00, 20.00, 0.30, 0.70)); // MM-0754 balustrade-N-plinth-bay-00
  H(addCyl(M.marble, -457.50, 1.40, -30.00, 0.45, 1.10)); // MM-0755 balustrade-N-baluster-00-0
  H(addCyl(M.marble, -454.50, 1.40, -30.00, 0.45, 1.10)); // MM-0756 balustrade-N-baluster-00-1
  H(addCyl(M.marble, -451.50, 1.40, -30.00, 0.45, 1.10)); // MM-0757 balustrade-N-baluster-00-2
  H(addCyl(M.marble, -448.50, 1.40, -30.00, 0.45, 1.10)); // MM-0758 balustrade-N-baluster-00-3
  H(addCyl(M.marble, -445.50, 1.40, -30.00, 0.45, 1.10)); // MM-0759 balustrade-N-baluster-00-4
  H(addCyl(M.marble, -442.50, 1.40, -30.00, 0.45, 1.10)); // MM-0760 balustrade-N-baluster-00-5
  H(addBox(M.marbleDark, -430.00, 1.90, -30.00, 20.00, 0.35, 0.90)); // MM-0761 balustrade-N-rail-bay-01
  H(addBox(M.marbleDark, -430.00, 0.90, -30.00, 20.00, 0.30, 0.70)); // MM-0762 balustrade-N-plinth-bay-01
  H(addCyl(M.marble, -437.50, 1.40, -30.00, 0.45, 1.10)); // MM-0763 balustrade-N-baluster-01-0
  H(addCyl(M.marble, -434.50, 1.40, -30.00, 0.45, 1.10)); // MM-0764 balustrade-N-baluster-01-1
  H(addCyl(M.marble, -431.50, 1.40, -30.00, 0.45, 1.10)); // MM-0765 balustrade-N-baluster-01-2
  H(addCyl(M.marble, -428.50, 1.40, -30.00, 0.45, 1.10)); // MM-0766 balustrade-N-baluster-01-3
  H(addCyl(M.marble, -425.50, 1.40, -30.00, 0.45, 1.10)); // MM-0767 balustrade-N-baluster-01-4
  H(addCyl(M.marble, -422.50, 1.40, -30.00, 0.45, 1.10)); // MM-0768 balustrade-N-baluster-01-5
  H(addBox(M.marbleDark, -410.00, 1.90, -30.00, 20.00, 0.35, 0.90)); // MM-0769 balustrade-N-rail-bay-02
  H(addBox(M.marbleDark, -410.00, 0.90, -30.00, 20.00, 0.30, 0.70)); // MM-0770 balustrade-N-plinth-bay-02
  H(addCyl(M.marble, -417.50, 1.40, -30.00, 0.45, 1.10)); // MM-0771 balustrade-N-baluster-02-0
  H(addCyl(M.marble, -414.50, 1.40, -30.00, 0.45, 1.10)); // MM-0772 balustrade-N-baluster-02-1
  H(addCyl(M.marble, -411.50, 1.40, -30.00, 0.45, 1.10)); // MM-0773 balustrade-N-baluster-02-2
  H(addCyl(M.marble, -408.50, 1.40, -30.00, 0.45, 1.10)); // MM-0774 balustrade-N-baluster-02-3
  H(addCyl(M.marble, -405.50, 1.40, -30.00, 0.45, 1.10)); // MM-0775 balustrade-N-baluster-02-4
  H(addCyl(M.marble, -402.50, 1.40, -30.00, 0.45, 1.10)); // MM-0776 balustrade-N-baluster-02-5
  H(addBox(M.marbleDark, -390.00, 1.90, -30.00, 20.00, 0.35, 0.90)); // MM-0777 balustrade-N-rail-bay-03
  H(addBox(M.marbleDark, -390.00, 0.90, -30.00, 20.00, 0.30, 0.70)); // MM-0778 balustrade-N-plinth-bay-03
  H(addCyl(M.marble, -397.50, 1.40, -30.00, 0.45, 1.10)); // MM-0779 balustrade-N-baluster-03-0
  H(addCyl(M.marble, -394.50, 1.40, -30.00, 0.45, 1.10)); // MM-0780 balustrade-N-baluster-03-1
  H(addCyl(M.marble, -391.50, 1.40, -30.00, 0.45, 1.10)); // MM-0781 balustrade-N-baluster-03-2
  H(addCyl(M.marble, -388.50, 1.40, -30.00, 0.45, 1.10)); // MM-0782 balustrade-N-baluster-03-3
  H(addCyl(M.marble, -385.50, 1.40, -30.00, 0.45, 1.10)); // MM-0783 balustrade-N-baluster-03-4
  H(addCyl(M.marble, -382.50, 1.40, -30.00, 0.45, 1.10)); // MM-0784 balustrade-N-baluster-03-5
  H(addBox(M.marbleDark, -370.00, 1.90, -30.00, 20.00, 0.35, 0.90)); // MM-0785 balustrade-N-rail-bay-04
  H(addBox(M.marbleDark, -370.00, 0.90, -30.00, 20.00, 0.30, 0.70)); // MM-0786 balustrade-N-plinth-bay-04
  H(addCyl(M.marble, -377.50, 1.40, -30.00, 0.45, 1.10)); // MM-0787 balustrade-N-baluster-04-0
  H(addCyl(M.marble, -374.50, 1.40, -30.00, 0.45, 1.10)); // MM-0788 balustrade-N-baluster-04-1
  H(addCyl(M.marble, -371.50, 1.40, -30.00, 0.45, 1.10)); // MM-0789 balustrade-N-baluster-04-2
  H(addCyl(M.marble, -368.50, 1.40, -30.00, 0.45, 1.10)); // MM-0790 balustrade-N-baluster-04-3
  H(addCyl(M.marble, -365.50, 1.40, -30.00, 0.45, 1.10)); // MM-0791 balustrade-N-baluster-04-4
  H(addCyl(M.marble, -362.50, 1.40, -30.00, 0.45, 1.10)); // MM-0792 balustrade-N-baluster-04-5
  H(addBox(M.marbleDark, -350.00, 1.90, -30.00, 20.00, 0.35, 0.90)); // MM-0793 balustrade-N-rail-bay-05
  H(addBox(M.marbleDark, -350.00, 0.90, -30.00, 20.00, 0.30, 0.70)); // MM-0794 balustrade-N-plinth-bay-05
  H(addCyl(M.marble, -357.50, 1.40, -30.00, 0.45, 1.10)); // MM-0795 balustrade-N-baluster-05-0
  H(addCyl(M.marble, -354.50, 1.40, -30.00, 0.45, 1.10)); // MM-0796 balustrade-N-baluster-05-1
  H(addCyl(M.marble, -351.50, 1.40, -30.00, 0.45, 1.10)); // MM-0797 balustrade-N-baluster-05-2
  H(addCyl(M.marble, -348.50, 1.40, -30.00, 0.45, 1.10)); // MM-0798 balustrade-N-baluster-05-3
  H(addCyl(M.marble, -345.50, 1.40, -30.00, 0.45, 1.10)); // MM-0799 balustrade-N-baluster-05-4
  H(addCyl(M.marble, -342.50, 1.40, -30.00, 0.45, 1.10)); // MM-0800 balustrade-N-baluster-05-5
  H(addBox(M.marbleDark, -330.00, 1.90, -30.00, 20.00, 0.35, 0.90)); // MM-0801 balustrade-N-rail-bay-06
  H(addBox(M.marbleDark, -330.00, 0.90, -30.00, 20.00, 0.30, 0.70)); // MM-0802 balustrade-N-plinth-bay-06
  H(addCyl(M.marble, -337.50, 1.40, -30.00, 0.45, 1.10)); // MM-0803 balustrade-N-baluster-06-0
  H(addCyl(M.marble, -334.50, 1.40, -30.00, 0.45, 1.10)); // MM-0804 balustrade-N-baluster-06-1
  H(addCyl(M.marble, -331.50, 1.40, -30.00, 0.45, 1.10)); // MM-0805 balustrade-N-baluster-06-2
  H(addCyl(M.marble, -328.50, 1.40, -30.00, 0.45, 1.10)); // MM-0806 balustrade-N-baluster-06-3
  H(addCyl(M.marble, -325.50, 1.40, -30.00, 0.45, 1.10)); // MM-0807 balustrade-N-baluster-06-4
  H(addCyl(M.marble, -322.50, 1.40, -30.00, 0.45, 1.10)); // MM-0808 balustrade-N-baluster-06-5
  H(addBox(M.marbleDark, -310.00, 1.90, -30.00, 20.00, 0.35, 0.90)); // MM-0809 balustrade-N-rail-bay-07
  H(addBox(M.marbleDark, -310.00, 0.90, -30.00, 20.00, 0.30, 0.70)); // MM-0810 balustrade-N-plinth-bay-07
  H(addCyl(M.marble, -317.50, 1.40, -30.00, 0.45, 1.10)); // MM-0811 balustrade-N-baluster-07-0
  H(addCyl(M.marble, -314.50, 1.40, -30.00, 0.45, 1.10)); // MM-0812 balustrade-N-baluster-07-1
  H(addCyl(M.marble, -311.50, 1.40, -30.00, 0.45, 1.10)); // MM-0813 balustrade-N-baluster-07-2
  H(addCyl(M.marble, -308.50, 1.40, -30.00, 0.45, 1.10)); // MM-0814 balustrade-N-baluster-07-3
  H(addCyl(M.marble, -305.50, 1.40, -30.00, 0.45, 1.10)); // MM-0815 balustrade-N-baluster-07-4
  H(addCyl(M.marble, -302.50, 1.40, -30.00, 0.45, 1.10)); // MM-0816 balustrade-N-baluster-07-5
  H(addBox(M.marbleDark, -290.00, 1.90, -30.00, 20.00, 0.35, 0.90)); // MM-0817 balustrade-N-rail-bay-08
  H(addBox(M.marbleDark, -290.00, 0.90, -30.00, 20.00, 0.30, 0.70)); // MM-0818 balustrade-N-plinth-bay-08
  H(addCyl(M.marble, -297.50, 1.40, -30.00, 0.45, 1.10)); // MM-0819 balustrade-N-baluster-08-0
  H(addCyl(M.marble, -294.50, 1.40, -30.00, 0.45, 1.10)); // MM-0820 balustrade-N-baluster-08-1
  H(addCyl(M.marble, -291.50, 1.40, -30.00, 0.45, 1.10)); // MM-0821 balustrade-N-baluster-08-2
  H(addCyl(M.marble, -288.50, 1.40, -30.00, 0.45, 1.10)); // MM-0822 balustrade-N-baluster-08-3
  H(addCyl(M.marble, -285.50, 1.40, -30.00, 0.45, 1.10)); // MM-0823 balustrade-N-baluster-08-4
  H(addCyl(M.marble, -282.50, 1.40, -30.00, 0.45, 1.10)); // MM-0824 balustrade-N-baluster-08-5
  H(addBox(M.marbleDark, -270.00, 1.90, -30.00, 20.00, 0.35, 0.90)); // MM-0825 balustrade-N-rail-bay-09
  H(addBox(M.marbleDark, -270.00, 0.90, -30.00, 20.00, 0.30, 0.70)); // MM-0826 balustrade-N-plinth-bay-09
  H(addCyl(M.marble, -277.50, 1.40, -30.00, 0.45, 1.10)); // MM-0827 balustrade-N-baluster-09-0
  H(addCyl(M.marble, -274.50, 1.40, -30.00, 0.45, 1.10)); // MM-0828 balustrade-N-baluster-09-1
  H(addCyl(M.marble, -271.50, 1.40, -30.00, 0.45, 1.10)); // MM-0829 balustrade-N-baluster-09-2
  H(addCyl(M.marble, -268.50, 1.40, -30.00, 0.45, 1.10)); // MM-0830 balustrade-N-baluster-09-3
  H(addCyl(M.marble, -265.50, 1.40, -30.00, 0.45, 1.10)); // MM-0831 balustrade-N-baluster-09-4
  H(addCyl(M.marble, -262.50, 1.40, -30.00, 0.45, 1.10)); // MM-0832 balustrade-N-baluster-09-5
  H(addBox(M.marbleDark, -250.00, 1.90, -30.00, 20.00, 0.35, 0.90)); // MM-0833 balustrade-N-rail-bay-10
  H(addBox(M.marbleDark, -250.00, 0.90, -30.00, 20.00, 0.30, 0.70)); // MM-0834 balustrade-N-plinth-bay-10
  H(addCyl(M.marble, -257.50, 1.40, -30.00, 0.45, 1.10)); // MM-0835 balustrade-N-baluster-10-0
  H(addCyl(M.marble, -254.50, 1.40, -30.00, 0.45, 1.10)); // MM-0836 balustrade-N-baluster-10-1
  H(addCyl(M.marble, -251.50, 1.40, -30.00, 0.45, 1.10)); // MM-0837 balustrade-N-baluster-10-2
  H(addCyl(M.marble, -248.50, 1.40, -30.00, 0.45, 1.10)); // MM-0838 balustrade-N-baluster-10-3
  H(addCyl(M.marble, -245.50, 1.40, -30.00, 0.45, 1.10)); // MM-0839 balustrade-N-baluster-10-4
  H(addCyl(M.marble, -242.50, 1.40, -30.00, 0.45, 1.10)); // MM-0840 balustrade-N-baluster-10-5
  H(addBox(M.marbleDark, -230.00, 1.90, -30.00, 20.00, 0.35, 0.90)); // MM-0841 balustrade-N-rail-bay-11
  H(addBox(M.marbleDark, -230.00, 0.90, -30.00, 20.00, 0.30, 0.70)); // MM-0842 balustrade-N-plinth-bay-11
  H(addCyl(M.marble, -237.50, 1.40, -30.00, 0.45, 1.10)); // MM-0843 balustrade-N-baluster-11-0
  H(addCyl(M.marble, -234.50, 1.40, -30.00, 0.45, 1.10)); // MM-0844 balustrade-N-baluster-11-1
  H(addCyl(M.marble, -231.50, 1.40, -30.00, 0.45, 1.10)); // MM-0845 balustrade-N-baluster-11-2
  H(addCyl(M.marble, -228.50, 1.40, -30.00, 0.45, 1.10)); // MM-0846 balustrade-N-baluster-11-3
  H(addCyl(M.marble, -225.50, 1.40, -30.00, 0.45, 1.10)); // MM-0847 balustrade-N-baluster-11-4
  H(addCyl(M.marble, -222.50, 1.40, -30.00, 0.45, 1.10)); // MM-0848 balustrade-N-baluster-11-5
  H(addBox(M.marbleDark, -210.00, 1.90, -30.00, 20.00, 0.35, 0.90)); // MM-0849 balustrade-N-rail-bay-12
  H(addBox(M.marbleDark, -210.00, 0.90, -30.00, 20.00, 0.30, 0.70)); // MM-0850 balustrade-N-plinth-bay-12
  H(addCyl(M.marble, -217.50, 1.40, -30.00, 0.45, 1.10)); // MM-0851 balustrade-N-baluster-12-0
  H(addCyl(M.marble, -214.50, 1.40, -30.00, 0.45, 1.10)); // MM-0852 balustrade-N-baluster-12-1
  H(addCyl(M.marble, -211.50, 1.40, -30.00, 0.45, 1.10)); // MM-0853 balustrade-N-baluster-12-2
  H(addCyl(M.marble, -208.50, 1.40, -30.00, 0.45, 1.10)); // MM-0854 balustrade-N-baluster-12-3
  H(addCyl(M.marble, -205.50, 1.40, -30.00, 0.45, 1.10)); // MM-0855 balustrade-N-baluster-12-4
  H(addCyl(M.marble, -202.50, 1.40, -30.00, 0.45, 1.10)); // MM-0856 balustrade-N-baluster-12-5
  addBox(M.marble, -478.00, 2.00, 22.00, 6.00, 4.00, 6.00); // MM-0857 colonnade-pylon-SW die-block
  addAABBCollider(-478, 2, 22, 6, 4, 6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -478.00, 4.50, 22.00, 7.00, 1.00, 7.00); // MM-0858 colonnade-pylon-SW cap
  addAABBCollider(-478, 4.5, 22, 7, 1, 7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -478.00, 8.00, 22.00, 2.00, 6.00); // MM-0859 colonnade-pylon-SW stele-shaft
  addSphere(M.lampGlow, -478.00, 11.40, 22.00, 1.60, 1.60, 1.60); // MM-0860 colonnade-pylon-SW lamp-orb
  H(addBox(M.neonGold, -478.00, 11.40, 21.00, 2.00, 0.25, 0.25)); // MM-0861 colonnade-pylon-SW halo-trim
  addBox(M.marble, -478.00, 2.00, -22.00, 6.00, 4.00, 6.00); // MM-0862 colonnade-pylon-NW die-block
  addAABBCollider(-478, 2, -22, 6, 4, 6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -478.00, 4.50, -22.00, 7.00, 1.00, 7.00); // MM-0863 colonnade-pylon-NW cap
  addAABBCollider(-478, 4.5, -22, 7, 1, 7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -478.00, 8.00, -22.00, 2.00, 6.00); // MM-0864 colonnade-pylon-NW stele-shaft
  addSphere(M.lampGlow, -478.00, 11.40, -22.00, 1.60, 1.60, 1.60); // MM-0865 colonnade-pylon-NW lamp-orb
  H(addBox(M.neonGold, -478.00, 11.40, -23.00, 2.00, 0.25, 0.25)); // MM-0866 colonnade-pylon-NW halo-trim
  addBox(M.marble, -202.00, 2.00, 22.00, 6.00, 4.00, 6.00); // MM-0867 colonnade-pylon-SE die-block
  addAABBCollider(-202, 2, 22, 6, 4, 6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -202.00, 4.50, 22.00, 7.00, 1.00, 7.00); // MM-0868 colonnade-pylon-SE cap
  addAABBCollider(-202, 4.5, 22, 7, 1, 7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -202.00, 8.00, 22.00, 2.00, 6.00); // MM-0869 colonnade-pylon-SE stele-shaft
  addSphere(M.lampGlow, -202.00, 11.40, 22.00, 1.60, 1.60, 1.60); // MM-0870 colonnade-pylon-SE lamp-orb
  H(addBox(M.neonGold, -202.00, 11.40, 21.00, 2.00, 0.25, 0.25)); // MM-0871 colonnade-pylon-SE halo-trim
  addBox(M.marble, -202.00, 2.00, -22.00, 6.00, 4.00, 6.00); // MM-0872 colonnade-pylon-NE die-block
  addAABBCollider(-202, 2, -22, 6, 4, 6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -202.00, 4.50, -22.00, 7.00, 1.00, 7.00); // MM-0873 colonnade-pylon-NE cap
  addAABBCollider(-202, 4.5, -22, 7, 1, 7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -202.00, 8.00, -22.00, 2.00, 6.00); // MM-0874 colonnade-pylon-NE stele-shaft
  addSphere(M.lampGlow, -202.00, 11.40, -22.00, 1.60, 1.60, 1.60); // MM-0875 colonnade-pylon-NE lamp-orb
  H(addBox(M.neonGold, -202.00, 11.40, -23.00, 2.00, 0.25, 0.25)); // MM-0876 colonnade-pylon-NE halo-trim
  }
  stats.colonnade = 2;

  // ---- 2c. PROMENADE LAMPS + FLAG AVENUE (waving-flag animation hooks) ----
  if (BD >= 1) {
  addCyl(M.marbleDark, -500.00, 0.40, 34.00, 1.20, 0.80); // MM-0877 promenade-lamp-S-00 base
  addCyl(M.steel, -500.00, 4.20, 34.00, 0.35, 7.00); // MM-0878 promenade-lamp-S-00 pole
  H(addBox(M.steel, -500.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0879 promenade-lamp-S-00 arm
  addBox(M.lampGlow, -500.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0880 promenade-lamp-S-00 head
  addCyl(M.marbleDark, -484.00, 0.40, 34.00, 1.20, 0.80); // MM-0881 promenade-lamp-S-01 base
  addCyl(M.steel, -484.00, 4.20, 34.00, 0.35, 7.00); // MM-0882 promenade-lamp-S-01 pole
  H(addBox(M.steel, -484.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0883 promenade-lamp-S-01 arm
  addBox(M.lampGlow, -484.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0884 promenade-lamp-S-01 head
  addCyl(M.marbleDark, -468.00, 0.40, 34.00, 1.20, 0.80); // MM-0885 promenade-lamp-S-02 base
  addCyl(M.steel, -468.00, 4.20, 34.00, 0.35, 7.00); // MM-0886 promenade-lamp-S-02 pole
  H(addBox(M.steel, -468.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0887 promenade-lamp-S-02 arm
  addBox(M.lampGlow, -468.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0888 promenade-lamp-S-02 head
  addCyl(M.marbleDark, -452.00, 0.40, 34.00, 1.20, 0.80); // MM-0889 promenade-lamp-S-03 base
  addCyl(M.steel, -452.00, 4.20, 34.00, 0.35, 7.00); // MM-0890 promenade-lamp-S-03 pole
  H(addBox(M.steel, -452.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0891 promenade-lamp-S-03 arm
  addBox(M.lampGlow, -452.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0892 promenade-lamp-S-03 head
  addCyl(M.marbleDark, -436.00, 0.40, 34.00, 1.20, 0.80); // MM-0893 promenade-lamp-S-04 base
  addCyl(M.steel, -436.00, 4.20, 34.00, 0.35, 7.00); // MM-0894 promenade-lamp-S-04 pole
  H(addBox(M.steel, -436.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0895 promenade-lamp-S-04 arm
  addBox(M.lampGlow, -436.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0896 promenade-lamp-S-04 head
  addCyl(M.marbleDark, -420.00, 0.40, 34.00, 1.20, 0.80); // MM-0897 promenade-lamp-S-05 base
  addCyl(M.steel, -420.00, 4.20, 34.00, 0.35, 7.00); // MM-0898 promenade-lamp-S-05 pole
  H(addBox(M.steel, -420.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0899 promenade-lamp-S-05 arm
  addBox(M.lampGlow, -420.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0900 promenade-lamp-S-05 head
  addCyl(M.marbleDark, -404.00, 0.40, 34.00, 1.20, 0.80); // MM-0901 promenade-lamp-S-06 base
  addCyl(M.steel, -404.00, 4.20, 34.00, 0.35, 7.00); // MM-0902 promenade-lamp-S-06 pole
  H(addBox(M.steel, -404.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0903 promenade-lamp-S-06 arm
  addBox(M.lampGlow, -404.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0904 promenade-lamp-S-06 head
  addCyl(M.marbleDark, -388.00, 0.40, 34.00, 1.20, 0.80); // MM-0905 promenade-lamp-S-07 base
  addCyl(M.steel, -388.00, 4.20, 34.00, 0.35, 7.00); // MM-0906 promenade-lamp-S-07 pole
  H(addBox(M.steel, -388.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0907 promenade-lamp-S-07 arm
  addBox(M.lampGlow, -388.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0908 promenade-lamp-S-07 head
  addCyl(M.marbleDark, -372.00, 0.40, 34.00, 1.20, 0.80); // MM-0909 promenade-lamp-S-08 base
  addCyl(M.steel, -372.00, 4.20, 34.00, 0.35, 7.00); // MM-0910 promenade-lamp-S-08 pole
  H(addBox(M.steel, -372.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0911 promenade-lamp-S-08 arm
  addBox(M.lampGlow, -372.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0912 promenade-lamp-S-08 head
  addCyl(M.marbleDark, -356.00, 0.40, 34.00, 1.20, 0.80); // MM-0913 promenade-lamp-S-09 base
  addCyl(M.steel, -356.00, 4.20, 34.00, 0.35, 7.00); // MM-0914 promenade-lamp-S-09 pole
  H(addBox(M.steel, -356.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0915 promenade-lamp-S-09 arm
  addBox(M.lampGlow, -356.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0916 promenade-lamp-S-09 head
  addCyl(M.marbleDark, -340.00, 0.40, 34.00, 1.20, 0.80); // MM-0917 promenade-lamp-S-10 base
  addCyl(M.steel, -340.00, 4.20, 34.00, 0.35, 7.00); // MM-0918 promenade-lamp-S-10 pole
  H(addBox(M.steel, -340.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0919 promenade-lamp-S-10 arm
  addBox(M.lampGlow, -340.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0920 promenade-lamp-S-10 head
  addCyl(M.marbleDark, -324.00, 0.40, 34.00, 1.20, 0.80); // MM-0921 promenade-lamp-S-11 base
  addCyl(M.steel, -324.00, 4.20, 34.00, 0.35, 7.00); // MM-0922 promenade-lamp-S-11 pole
  H(addBox(M.steel, -324.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0923 promenade-lamp-S-11 arm
  addBox(M.lampGlow, -324.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0924 promenade-lamp-S-11 head
  addCyl(M.marbleDark, -308.00, 0.40, 34.00, 1.20, 0.80); // MM-0925 promenade-lamp-S-12 base
  addCyl(M.steel, -308.00, 4.20, 34.00, 0.35, 7.00); // MM-0926 promenade-lamp-S-12 pole
  H(addBox(M.steel, -308.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0927 promenade-lamp-S-12 arm
  addBox(M.lampGlow, -308.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0928 promenade-lamp-S-12 head
  addCyl(M.marbleDark, -292.00, 0.40, 34.00, 1.20, 0.80); // MM-0929 promenade-lamp-S-13 base
  addCyl(M.steel, -292.00, 4.20, 34.00, 0.35, 7.00); // MM-0930 promenade-lamp-S-13 pole
  H(addBox(M.steel, -292.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0931 promenade-lamp-S-13 arm
  addBox(M.lampGlow, -292.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0932 promenade-lamp-S-13 head
  addCyl(M.marbleDark, -276.00, 0.40, 34.00, 1.20, 0.80); // MM-0933 promenade-lamp-S-14 base
  addCyl(M.steel, -276.00, 4.20, 34.00, 0.35, 7.00); // MM-0934 promenade-lamp-S-14 pole
  H(addBox(M.steel, -276.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0935 promenade-lamp-S-14 arm
  addBox(M.lampGlow, -276.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0936 promenade-lamp-S-14 head
  addCyl(M.marbleDark, -260.00, 0.40, 34.00, 1.20, 0.80); // MM-0937 promenade-lamp-S-15 base
  addCyl(M.steel, -260.00, 4.20, 34.00, 0.35, 7.00); // MM-0938 promenade-lamp-S-15 pole
  H(addBox(M.steel, -260.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0939 promenade-lamp-S-15 arm
  addBox(M.lampGlow, -260.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0940 promenade-lamp-S-15 head
  addCyl(M.marbleDark, -244.00, 0.40, 34.00, 1.20, 0.80); // MM-0941 promenade-lamp-S-16 base
  addCyl(M.steel, -244.00, 4.20, 34.00, 0.35, 7.00); // MM-0942 promenade-lamp-S-16 pole
  H(addBox(M.steel, -244.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0943 promenade-lamp-S-16 arm
  addBox(M.lampGlow, -244.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0944 promenade-lamp-S-16 head
  addCyl(M.marbleDark, -228.00, 0.40, 34.00, 1.20, 0.80); // MM-0945 promenade-lamp-S-17 base
  addCyl(M.steel, -228.00, 4.20, 34.00, 0.35, 7.00); // MM-0946 promenade-lamp-S-17 pole
  H(addBox(M.steel, -228.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0947 promenade-lamp-S-17 arm
  addBox(M.lampGlow, -228.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0948 promenade-lamp-S-17 head
  addCyl(M.marbleDark, -212.00, 0.40, 34.00, 1.20, 0.80); // MM-0949 promenade-lamp-S-18 base
  addCyl(M.steel, -212.00, 4.20, 34.00, 0.35, 7.00); // MM-0950 promenade-lamp-S-18 pole
  H(addBox(M.steel, -212.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0951 promenade-lamp-S-18 arm
  addBox(M.lampGlow, -212.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0952 promenade-lamp-S-18 head
  addCyl(M.marbleDark, -196.00, 0.40, 34.00, 1.20, 0.80); // MM-0953 promenade-lamp-S-19 base
  addCyl(M.steel, -196.00, 4.20, 34.00, 0.35, 7.00); // MM-0954 promenade-lamp-S-19 pole
  H(addBox(M.steel, -196.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0955 promenade-lamp-S-19 arm
  addBox(M.lampGlow, -196.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0956 promenade-lamp-S-19 head
  addCyl(M.marbleDark, -180.00, 0.40, 34.00, 1.20, 0.80); // MM-0957 promenade-lamp-S-20 base
  addCyl(M.steel, -180.00, 4.20, 34.00, 0.35, 7.00); // MM-0958 promenade-lamp-S-20 pole
  H(addBox(M.steel, -180.00, 7.60, 32.80, 0.30, 0.30, 2.60)); // MM-0959 promenade-lamp-S-20 arm
  addBox(M.lampGlow, -180.00, 7.40, 31.60, 0.90, 0.40, 0.90); // MM-0960 promenade-lamp-S-20 head
  addCyl(M.marbleDark, -500.00, 0.40, -34.00, 1.20, 0.80); // MM-0961 promenade-lamp-N-00 base
  addCyl(M.steel, -500.00, 4.20, -34.00, 0.35, 7.00); // MM-0962 promenade-lamp-N-00 pole
  H(addBox(M.steel, -500.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-0963 promenade-lamp-N-00 arm
  addBox(M.lampGlow, -500.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-0964 promenade-lamp-N-00 head
  addCyl(M.marbleDark, -484.00, 0.40, -34.00, 1.20, 0.80); // MM-0965 promenade-lamp-N-01 base
  addCyl(M.steel, -484.00, 4.20, -34.00, 0.35, 7.00); // MM-0966 promenade-lamp-N-01 pole
  H(addBox(M.steel, -484.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-0967 promenade-lamp-N-01 arm
  addBox(M.lampGlow, -484.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-0968 promenade-lamp-N-01 head
  addCyl(M.marbleDark, -468.00, 0.40, -34.00, 1.20, 0.80); // MM-0969 promenade-lamp-N-02 base
  addCyl(M.steel, -468.00, 4.20, -34.00, 0.35, 7.00); // MM-0970 promenade-lamp-N-02 pole
  H(addBox(M.steel, -468.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-0971 promenade-lamp-N-02 arm
  addBox(M.lampGlow, -468.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-0972 promenade-lamp-N-02 head
  addCyl(M.marbleDark, -452.00, 0.40, -34.00, 1.20, 0.80); // MM-0973 promenade-lamp-N-03 base
  addCyl(M.steel, -452.00, 4.20, -34.00, 0.35, 7.00); // MM-0974 promenade-lamp-N-03 pole
  H(addBox(M.steel, -452.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-0975 promenade-lamp-N-03 arm
  addBox(M.lampGlow, -452.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-0976 promenade-lamp-N-03 head
  addCyl(M.marbleDark, -436.00, 0.40, -34.00, 1.20, 0.80); // MM-0977 promenade-lamp-N-04 base
  addCyl(M.steel, -436.00, 4.20, -34.00, 0.35, 7.00); // MM-0978 promenade-lamp-N-04 pole
  H(addBox(M.steel, -436.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-0979 promenade-lamp-N-04 arm
  addBox(M.lampGlow, -436.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-0980 promenade-lamp-N-04 head
  addCyl(M.marbleDark, -420.00, 0.40, -34.00, 1.20, 0.80); // MM-0981 promenade-lamp-N-05 base
  addCyl(M.steel, -420.00, 4.20, -34.00, 0.35, 7.00); // MM-0982 promenade-lamp-N-05 pole
  H(addBox(M.steel, -420.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-0983 promenade-lamp-N-05 arm
  addBox(M.lampGlow, -420.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-0984 promenade-lamp-N-05 head
  addCyl(M.marbleDark, -404.00, 0.40, -34.00, 1.20, 0.80); // MM-0985 promenade-lamp-N-06 base
  addCyl(M.steel, -404.00, 4.20, -34.00, 0.35, 7.00); // MM-0986 promenade-lamp-N-06 pole
  H(addBox(M.steel, -404.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-0987 promenade-lamp-N-06 arm
  addBox(M.lampGlow, -404.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-0988 promenade-lamp-N-06 head
  addCyl(M.marbleDark, -388.00, 0.40, -34.00, 1.20, 0.80); // MM-0989 promenade-lamp-N-07 base
  addCyl(M.steel, -388.00, 4.20, -34.00, 0.35, 7.00); // MM-0990 promenade-lamp-N-07 pole
  H(addBox(M.steel, -388.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-0991 promenade-lamp-N-07 arm
  addBox(M.lampGlow, -388.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-0992 promenade-lamp-N-07 head
  addCyl(M.marbleDark, -372.00, 0.40, -34.00, 1.20, 0.80); // MM-0993 promenade-lamp-N-08 base
  addCyl(M.steel, -372.00, 4.20, -34.00, 0.35, 7.00); // MM-0994 promenade-lamp-N-08 pole
  H(addBox(M.steel, -372.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-0995 promenade-lamp-N-08 arm
  addBox(M.lampGlow, -372.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-0996 promenade-lamp-N-08 head
  addCyl(M.marbleDark, -356.00, 0.40, -34.00, 1.20, 0.80); // MM-0997 promenade-lamp-N-09 base
  addCyl(M.steel, -356.00, 4.20, -34.00, 0.35, 7.00); // MM-0998 promenade-lamp-N-09 pole
  H(addBox(M.steel, -356.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-0999 promenade-lamp-N-09 arm
  addBox(M.lampGlow, -356.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-1000 promenade-lamp-N-09 head
  addCyl(M.marbleDark, -340.00, 0.40, -34.00, 1.20, 0.80); // MM-1001 promenade-lamp-N-10 base
  addCyl(M.steel, -340.00, 4.20, -34.00, 0.35, 7.00); // MM-1002 promenade-lamp-N-10 pole
  H(addBox(M.steel, -340.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-1003 promenade-lamp-N-10 arm
  addBox(M.lampGlow, -340.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-1004 promenade-lamp-N-10 head
  addCyl(M.marbleDark, -324.00, 0.40, -34.00, 1.20, 0.80); // MM-1005 promenade-lamp-N-11 base
  addCyl(M.steel, -324.00, 4.20, -34.00, 0.35, 7.00); // MM-1006 promenade-lamp-N-11 pole
  H(addBox(M.steel, -324.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-1007 promenade-lamp-N-11 arm
  addBox(M.lampGlow, -324.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-1008 promenade-lamp-N-11 head
  addCyl(M.marbleDark, -308.00, 0.40, -34.00, 1.20, 0.80); // MM-1009 promenade-lamp-N-12 base
  addCyl(M.steel, -308.00, 4.20, -34.00, 0.35, 7.00); // MM-1010 promenade-lamp-N-12 pole
  H(addBox(M.steel, -308.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-1011 promenade-lamp-N-12 arm
  addBox(M.lampGlow, -308.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-1012 promenade-lamp-N-12 head
  addCyl(M.marbleDark, -292.00, 0.40, -34.00, 1.20, 0.80); // MM-1013 promenade-lamp-N-13 base
  addCyl(M.steel, -292.00, 4.20, -34.00, 0.35, 7.00); // MM-1014 promenade-lamp-N-13 pole
  H(addBox(M.steel, -292.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-1015 promenade-lamp-N-13 arm
  addBox(M.lampGlow, -292.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-1016 promenade-lamp-N-13 head
  addCyl(M.marbleDark, -276.00, 0.40, -34.00, 1.20, 0.80); // MM-1017 promenade-lamp-N-14 base
  addCyl(M.steel, -276.00, 4.20, -34.00, 0.35, 7.00); // MM-1018 promenade-lamp-N-14 pole
  H(addBox(M.steel, -276.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-1019 promenade-lamp-N-14 arm
  addBox(M.lampGlow, -276.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-1020 promenade-lamp-N-14 head
  addCyl(M.marbleDark, -260.00, 0.40, -34.00, 1.20, 0.80); // MM-1021 promenade-lamp-N-15 base
  addCyl(M.steel, -260.00, 4.20, -34.00, 0.35, 7.00); // MM-1022 promenade-lamp-N-15 pole
  H(addBox(M.steel, -260.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-1023 promenade-lamp-N-15 arm
  addBox(M.lampGlow, -260.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-1024 promenade-lamp-N-15 head
  addCyl(M.marbleDark, -244.00, 0.40, -34.00, 1.20, 0.80); // MM-1025 promenade-lamp-N-16 base
  addCyl(M.steel, -244.00, 4.20, -34.00, 0.35, 7.00); // MM-1026 promenade-lamp-N-16 pole
  H(addBox(M.steel, -244.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-1027 promenade-lamp-N-16 arm
  addBox(M.lampGlow, -244.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-1028 promenade-lamp-N-16 head
  addCyl(M.marbleDark, -228.00, 0.40, -34.00, 1.20, 0.80); // MM-1029 promenade-lamp-N-17 base
  addCyl(M.steel, -228.00, 4.20, -34.00, 0.35, 7.00); // MM-1030 promenade-lamp-N-17 pole
  H(addBox(M.steel, -228.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-1031 promenade-lamp-N-17 arm
  addBox(M.lampGlow, -228.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-1032 promenade-lamp-N-17 head
  addCyl(M.marbleDark, -212.00, 0.40, -34.00, 1.20, 0.80); // MM-1033 promenade-lamp-N-18 base
  addCyl(M.steel, -212.00, 4.20, -34.00, 0.35, 7.00); // MM-1034 promenade-lamp-N-18 pole
  H(addBox(M.steel, -212.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-1035 promenade-lamp-N-18 arm
  addBox(M.lampGlow, -212.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-1036 promenade-lamp-N-18 head
  addCyl(M.marbleDark, -196.00, 0.40, -34.00, 1.20, 0.80); // MM-1037 promenade-lamp-N-19 base
  addCyl(M.steel, -196.00, 4.20, -34.00, 0.35, 7.00); // MM-1038 promenade-lamp-N-19 pole
  H(addBox(M.steel, -196.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-1039 promenade-lamp-N-19 arm
  addBox(M.lampGlow, -196.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-1040 promenade-lamp-N-19 head
  addCyl(M.marbleDark, -180.00, 0.40, -34.00, 1.20, 0.80); // MM-1041 promenade-lamp-N-20 base
  addCyl(M.steel, -180.00, 4.20, -34.00, 0.35, 7.00); // MM-1042 promenade-lamp-N-20 pole
  H(addBox(M.steel, -180.00, 7.60, -32.80, 0.30, 0.30, 2.60)); // MM-1043 promenade-lamp-N-20 arm
  addBox(M.lampGlow, -180.00, 7.40, -31.60, 0.90, 0.40, 0.90); // MM-1044 promenade-lamp-N-20 head
  addCyl(M.marbleDark, -500.00, 0.40, 44.00, 1.40, 0.80); // MM-1045 flag-pole-S-00 base
  addCyl(M.steel, -500.00, 5.30, 44.00, 0.40, 9.00); // MM-1046 flag-pole-S-00 mast
  addSphere(M.neonGold, -500.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1047 flag-pole-S-00 finial
  const flagRootS00 = new BABYLON.TransformNode('mm-flag-S-00', scene);
  flagRootS00.position.set(-500.00, 8.60, 44.00);
  const flagClothS00 = addDynBox(M.neonOrange, flagRootS00, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS00 = addDynBox(M.neonOrange, flagRootS00, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS00, b: flagTipS00, phase: 0.350, speed: 2.000 }); // MM flag-S-00 wave-hook
  addCyl(M.marbleDark, -484.00, 0.40, 44.00, 1.40, 0.80); // MM-1048 flag-pole-S-01 base
  addCyl(M.steel, -484.00, 5.30, 44.00, 0.40, 9.00); // MM-1049 flag-pole-S-01 mast
  addSphere(M.neonGold, -484.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1050 flag-pole-S-01 finial
  const flagRootS01 = new BABYLON.TransformNode('mm-flag-S-01', scene);
  flagRootS01.position.set(-484.00, 8.60, 44.00);
  const flagClothS01 = addDynBox(M.neonPurple, flagRootS01, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS01 = addDynBox(M.neonPurple, flagRootS01, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS01, b: flagTipS01, phase: 1.120, speed: 2.180 }); // MM flag-S-01 wave-hook
  addCyl(M.marbleDark, -468.00, 0.40, 44.00, 1.40, 0.80); // MM-1051 flag-pole-S-02 base
  addCyl(M.steel, -468.00, 5.30, 44.00, 0.40, 9.00); // MM-1052 flag-pole-S-02 mast
  addSphere(M.neonGold, -468.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1053 flag-pole-S-02 finial
  const flagRootS02 = new BABYLON.TransformNode('mm-flag-S-02', scene);
  flagRootS02.position.set(-468.00, 8.60, 44.00);
  const flagClothS02 = addDynBox(M.winGold, flagRootS02, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS02 = addDynBox(M.winGold, flagRootS02, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS02, b: flagTipS02, phase: 1.890, speed: 2.360 }); // MM flag-S-02 wave-hook
  addCyl(M.marbleDark, -452.00, 0.40, 44.00, 1.40, 0.80); // MM-1054 flag-pole-S-03 base
  addCyl(M.steel, -452.00, 5.30, 44.00, 0.40, 9.00); // MM-1055 flag-pole-S-03 mast
  addSphere(M.neonGold, -452.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1056 flag-pole-S-03 finial
  const flagRootS03 = new BABYLON.TransformNode('mm-flag-S-03', scene);
  flagRootS03.position.set(-452.00, 8.60, 44.00);
  const flagClothS03 = addDynBox(M.neonOrange, flagRootS03, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS03 = addDynBox(M.neonOrange, flagRootS03, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS03, b: flagTipS03, phase: 2.660, speed: 2.540 }); // MM flag-S-03 wave-hook
  addCyl(M.marbleDark, -436.00, 0.40, 44.00, 1.40, 0.80); // MM-1057 flag-pole-S-04 base
  addCyl(M.steel, -436.00, 5.30, 44.00, 0.40, 9.00); // MM-1058 flag-pole-S-04 mast
  addSphere(M.neonGold, -436.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1059 flag-pole-S-04 finial
  const flagRootS04 = new BABYLON.TransformNode('mm-flag-S-04', scene);
  flagRootS04.position.set(-436.00, 8.60, 44.00);
  const flagClothS04 = addDynBox(M.neonPurple, flagRootS04, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS04 = addDynBox(M.neonPurple, flagRootS04, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS04, b: flagTipS04, phase: 3.430, speed: 2.720 }); // MM flag-S-04 wave-hook
  addCyl(M.marbleDark, -420.00, 0.40, 44.00, 1.40, 0.80); // MM-1060 flag-pole-S-05 base
  addCyl(M.steel, -420.00, 5.30, 44.00, 0.40, 9.00); // MM-1061 flag-pole-S-05 mast
  addSphere(M.neonGold, -420.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1062 flag-pole-S-05 finial
  const flagRootS05 = new BABYLON.TransformNode('mm-flag-S-05', scene);
  flagRootS05.position.set(-420.00, 8.60, 44.00);
  const flagClothS05 = addDynBox(M.winGold, flagRootS05, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS05 = addDynBox(M.winGold, flagRootS05, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS05, b: flagTipS05, phase: 4.200, speed: 2.000 }); // MM flag-S-05 wave-hook
  addCyl(M.marbleDark, -404.00, 0.40, 44.00, 1.40, 0.80); // MM-1063 flag-pole-S-06 base
  addCyl(M.steel, -404.00, 5.30, 44.00, 0.40, 9.00); // MM-1064 flag-pole-S-06 mast
  addSphere(M.neonGold, -404.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1065 flag-pole-S-06 finial
  const flagRootS06 = new BABYLON.TransformNode('mm-flag-S-06', scene);
  flagRootS06.position.set(-404.00, 8.60, 44.00);
  const flagClothS06 = addDynBox(M.neonOrange, flagRootS06, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS06 = addDynBox(M.neonOrange, flagRootS06, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS06, b: flagTipS06, phase: 4.970, speed: 2.180 }); // MM flag-S-06 wave-hook
  addCyl(M.marbleDark, -388.00, 0.40, 44.00, 1.40, 0.80); // MM-1066 flag-pole-S-07 base
  addCyl(M.steel, -388.00, 5.30, 44.00, 0.40, 9.00); // MM-1067 flag-pole-S-07 mast
  addSphere(M.neonGold, -388.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1068 flag-pole-S-07 finial
  const flagRootS07 = new BABYLON.TransformNode('mm-flag-S-07', scene);
  flagRootS07.position.set(-388.00, 8.60, 44.00);
  const flagClothS07 = addDynBox(M.neonPurple, flagRootS07, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS07 = addDynBox(M.neonPurple, flagRootS07, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS07, b: flagTipS07, phase: 5.740, speed: 2.360 }); // MM flag-S-07 wave-hook
  addCyl(M.marbleDark, -372.00, 0.40, 44.00, 1.40, 0.80); // MM-1069 flag-pole-S-08 base
  addCyl(M.steel, -372.00, 5.30, 44.00, 0.40, 9.00); // MM-1070 flag-pole-S-08 mast
  addSphere(M.neonGold, -372.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1071 flag-pole-S-08 finial
  const flagRootS08 = new BABYLON.TransformNode('mm-flag-S-08', scene);
  flagRootS08.position.set(-372.00, 8.60, 44.00);
  const flagClothS08 = addDynBox(M.winGold, flagRootS08, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS08 = addDynBox(M.winGold, flagRootS08, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS08, b: flagTipS08, phase: 6.510, speed: 2.540 }); // MM flag-S-08 wave-hook
  addCyl(M.marbleDark, -356.00, 0.40, 44.00, 1.40, 0.80); // MM-1072 flag-pole-S-09 base
  addCyl(M.steel, -356.00, 5.30, 44.00, 0.40, 9.00); // MM-1073 flag-pole-S-09 mast
  addSphere(M.neonGold, -356.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1074 flag-pole-S-09 finial
  const flagRootS09 = new BABYLON.TransformNode('mm-flag-S-09', scene);
  flagRootS09.position.set(-356.00, 8.60, 44.00);
  const flagClothS09 = addDynBox(M.neonOrange, flagRootS09, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS09 = addDynBox(M.neonOrange, flagRootS09, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS09, b: flagTipS09, phase: 7.280, speed: 2.720 }); // MM flag-S-09 wave-hook
  addCyl(M.marbleDark, -340.00, 0.40, 44.00, 1.40, 0.80); // MM-1075 flag-pole-S-10 base
  addCyl(M.steel, -340.00, 5.30, 44.00, 0.40, 9.00); // MM-1076 flag-pole-S-10 mast
  addSphere(M.neonGold, -340.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1077 flag-pole-S-10 finial
  const flagRootS10 = new BABYLON.TransformNode('mm-flag-S-10', scene);
  flagRootS10.position.set(-340.00, 8.60, 44.00);
  const flagClothS10 = addDynBox(M.neonPurple, flagRootS10, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS10 = addDynBox(M.neonPurple, flagRootS10, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS10, b: flagTipS10, phase: 8.050, speed: 2.000 }); // MM flag-S-10 wave-hook
  addCyl(M.marbleDark, -324.00, 0.40, 44.00, 1.40, 0.80); // MM-1078 flag-pole-S-11 base
  addCyl(M.steel, -324.00, 5.30, 44.00, 0.40, 9.00); // MM-1079 flag-pole-S-11 mast
  addSphere(M.neonGold, -324.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1080 flag-pole-S-11 finial
  const flagRootS11 = new BABYLON.TransformNode('mm-flag-S-11', scene);
  flagRootS11.position.set(-324.00, 8.60, 44.00);
  const flagClothS11 = addDynBox(M.winGold, flagRootS11, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS11 = addDynBox(M.winGold, flagRootS11, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS11, b: flagTipS11, phase: 8.820, speed: 2.180 }); // MM flag-S-11 wave-hook
  addCyl(M.marbleDark, -308.00, 0.40, 44.00, 1.40, 0.80); // MM-1081 flag-pole-S-12 base
  addCyl(M.steel, -308.00, 5.30, 44.00, 0.40, 9.00); // MM-1082 flag-pole-S-12 mast
  addSphere(M.neonGold, -308.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1083 flag-pole-S-12 finial
  const flagRootS12 = new BABYLON.TransformNode('mm-flag-S-12', scene);
  flagRootS12.position.set(-308.00, 8.60, 44.00);
  const flagClothS12 = addDynBox(M.neonOrange, flagRootS12, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS12 = addDynBox(M.neonOrange, flagRootS12, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS12, b: flagTipS12, phase: 9.590, speed: 2.360 }); // MM flag-S-12 wave-hook
  addCyl(M.marbleDark, -292.00, 0.40, 44.00, 1.40, 0.80); // MM-1084 flag-pole-S-13 base
  addCyl(M.steel, -292.00, 5.30, 44.00, 0.40, 9.00); // MM-1085 flag-pole-S-13 mast
  addSphere(M.neonGold, -292.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1086 flag-pole-S-13 finial
  const flagRootS13 = new BABYLON.TransformNode('mm-flag-S-13', scene);
  flagRootS13.position.set(-292.00, 8.60, 44.00);
  const flagClothS13 = addDynBox(M.neonPurple, flagRootS13, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS13 = addDynBox(M.neonPurple, flagRootS13, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS13, b: flagTipS13, phase: 10.360, speed: 2.540 }); // MM flag-S-13 wave-hook
  addCyl(M.marbleDark, -276.00, 0.40, 44.00, 1.40, 0.80); // MM-1087 flag-pole-S-14 base
  addCyl(M.steel, -276.00, 5.30, 44.00, 0.40, 9.00); // MM-1088 flag-pole-S-14 mast
  addSphere(M.neonGold, -276.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1089 flag-pole-S-14 finial
  const flagRootS14 = new BABYLON.TransformNode('mm-flag-S-14', scene);
  flagRootS14.position.set(-276.00, 8.60, 44.00);
  const flagClothS14 = addDynBox(M.winGold, flagRootS14, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS14 = addDynBox(M.winGold, flagRootS14, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS14, b: flagTipS14, phase: 11.130, speed: 2.720 }); // MM flag-S-14 wave-hook
  addCyl(M.marbleDark, -260.00, 0.40, 44.00, 1.40, 0.80); // MM-1090 flag-pole-S-15 base
  addCyl(M.steel, -260.00, 5.30, 44.00, 0.40, 9.00); // MM-1091 flag-pole-S-15 mast
  addSphere(M.neonGold, -260.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1092 flag-pole-S-15 finial
  const flagRootS15 = new BABYLON.TransformNode('mm-flag-S-15', scene);
  flagRootS15.position.set(-260.00, 8.60, 44.00);
  const flagClothS15 = addDynBox(M.neonOrange, flagRootS15, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS15 = addDynBox(M.neonOrange, flagRootS15, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS15, b: flagTipS15, phase: 11.900, speed: 2.000 }); // MM flag-S-15 wave-hook
  addCyl(M.marbleDark, -244.00, 0.40, 44.00, 1.40, 0.80); // MM-1093 flag-pole-S-16 base
  addCyl(M.steel, -244.00, 5.30, 44.00, 0.40, 9.00); // MM-1094 flag-pole-S-16 mast
  addSphere(M.neonGold, -244.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1095 flag-pole-S-16 finial
  const flagRootS16 = new BABYLON.TransformNode('mm-flag-S-16', scene);
  flagRootS16.position.set(-244.00, 8.60, 44.00);
  const flagClothS16 = addDynBox(M.neonPurple, flagRootS16, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS16 = addDynBox(M.neonPurple, flagRootS16, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS16, b: flagTipS16, phase: 12.670, speed: 2.180 }); // MM flag-S-16 wave-hook
  addCyl(M.marbleDark, -228.00, 0.40, 44.00, 1.40, 0.80); // MM-1096 flag-pole-S-17 base
  addCyl(M.steel, -228.00, 5.30, 44.00, 0.40, 9.00); // MM-1097 flag-pole-S-17 mast
  addSphere(M.neonGold, -228.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1098 flag-pole-S-17 finial
  const flagRootS17 = new BABYLON.TransformNode('mm-flag-S-17', scene);
  flagRootS17.position.set(-228.00, 8.60, 44.00);
  const flagClothS17 = addDynBox(M.winGold, flagRootS17, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS17 = addDynBox(M.winGold, flagRootS17, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS17, b: flagTipS17, phase: 13.440, speed: 2.360 }); // MM flag-S-17 wave-hook
  addCyl(M.marbleDark, -212.00, 0.40, 44.00, 1.40, 0.80); // MM-1099 flag-pole-S-18 base
  addCyl(M.steel, -212.00, 5.30, 44.00, 0.40, 9.00); // MM-1100 flag-pole-S-18 mast
  addSphere(M.neonGold, -212.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1101 flag-pole-S-18 finial
  const flagRootS18 = new BABYLON.TransformNode('mm-flag-S-18', scene);
  flagRootS18.position.set(-212.00, 8.60, 44.00);
  const flagClothS18 = addDynBox(M.neonOrange, flagRootS18, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS18 = addDynBox(M.neonOrange, flagRootS18, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS18, b: flagTipS18, phase: 14.210, speed: 2.540 }); // MM flag-S-18 wave-hook
  addCyl(M.marbleDark, -196.00, 0.40, 44.00, 1.40, 0.80); // MM-1102 flag-pole-S-19 base
  addCyl(M.steel, -196.00, 5.30, 44.00, 0.40, 9.00); // MM-1103 flag-pole-S-19 mast
  addSphere(M.neonGold, -196.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1104 flag-pole-S-19 finial
  const flagRootS19 = new BABYLON.TransformNode('mm-flag-S-19', scene);
  flagRootS19.position.set(-196.00, 8.60, 44.00);
  const flagClothS19 = addDynBox(M.neonPurple, flagRootS19, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS19 = addDynBox(M.neonPurple, flagRootS19, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS19, b: flagTipS19, phase: 14.980, speed: 2.720 }); // MM flag-S-19 wave-hook
  addCyl(M.marbleDark, -180.00, 0.40, 44.00, 1.40, 0.80); // MM-1105 flag-pole-S-20 base
  addCyl(M.steel, -180.00, 5.30, 44.00, 0.40, 9.00); // MM-1106 flag-pole-S-20 mast
  addSphere(M.neonGold, -180.00, 10.00, 44.00, 0.80, 0.80, 0.80); // MM-1107 flag-pole-S-20 finial
  const flagRootS20 = new BABYLON.TransformNode('mm-flag-S-20', scene);
  flagRootS20.position.set(-180.00, 8.60, 44.00);
  const flagClothS20 = addDynBox(M.winGold, flagRootS20, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipS20 = addDynBox(M.winGold, flagRootS20, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothS20, b: flagTipS20, phase: 15.750, speed: 2.000 }); // MM flag-S-20 wave-hook
  addCyl(M.marbleDark, -500.00, 0.40, -44.00, 1.40, 0.80); // MM-1108 flag-pole-N-00 base
  addCyl(M.steel, -500.00, 5.30, -44.00, 0.40, 9.00); // MM-1109 flag-pole-N-00 mast
  addSphere(M.neonGold, -500.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1110 flag-pole-N-00 finial
  const flagRootN00 = new BABYLON.TransformNode('mm-flag-N-00', scene);
  flagRootN00.position.set(-500.00, 8.60, -44.00);
  const flagClothN00 = addDynBox(M.neonOrange, flagRootN00, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN00 = addDynBox(M.neonOrange, flagRootN00, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN00, b: flagTipN00, phase: 1.900, speed: 2.000 }); // MM flag-N-00 wave-hook
  addCyl(M.marbleDark, -484.00, 0.40, -44.00, 1.40, 0.80); // MM-1111 flag-pole-N-01 base
  addCyl(M.steel, -484.00, 5.30, -44.00, 0.40, 9.00); // MM-1112 flag-pole-N-01 mast
  addSphere(M.neonGold, -484.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1113 flag-pole-N-01 finial
  const flagRootN01 = new BABYLON.TransformNode('mm-flag-N-01', scene);
  flagRootN01.position.set(-484.00, 8.60, -44.00);
  const flagClothN01 = addDynBox(M.neonPurple, flagRootN01, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN01 = addDynBox(M.neonPurple, flagRootN01, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN01, b: flagTipN01, phase: 2.670, speed: 2.180 }); // MM flag-N-01 wave-hook
  addCyl(M.marbleDark, -468.00, 0.40, -44.00, 1.40, 0.80); // MM-1114 flag-pole-N-02 base
  addCyl(M.steel, -468.00, 5.30, -44.00, 0.40, 9.00); // MM-1115 flag-pole-N-02 mast
  addSphere(M.neonGold, -468.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1116 flag-pole-N-02 finial
  const flagRootN02 = new BABYLON.TransformNode('mm-flag-N-02', scene);
  flagRootN02.position.set(-468.00, 8.60, -44.00);
  const flagClothN02 = addDynBox(M.winGold, flagRootN02, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN02 = addDynBox(M.winGold, flagRootN02, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN02, b: flagTipN02, phase: 3.440, speed: 2.360 }); // MM flag-N-02 wave-hook
  addCyl(M.marbleDark, -452.00, 0.40, -44.00, 1.40, 0.80); // MM-1117 flag-pole-N-03 base
  addCyl(M.steel, -452.00, 5.30, -44.00, 0.40, 9.00); // MM-1118 flag-pole-N-03 mast
  addSphere(M.neonGold, -452.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1119 flag-pole-N-03 finial
  const flagRootN03 = new BABYLON.TransformNode('mm-flag-N-03', scene);
  flagRootN03.position.set(-452.00, 8.60, -44.00);
  const flagClothN03 = addDynBox(M.neonOrange, flagRootN03, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN03 = addDynBox(M.neonOrange, flagRootN03, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN03, b: flagTipN03, phase: 4.210, speed: 2.540 }); // MM flag-N-03 wave-hook
  addCyl(M.marbleDark, -436.00, 0.40, -44.00, 1.40, 0.80); // MM-1120 flag-pole-N-04 base
  addCyl(M.steel, -436.00, 5.30, -44.00, 0.40, 9.00); // MM-1121 flag-pole-N-04 mast
  addSphere(M.neonGold, -436.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1122 flag-pole-N-04 finial
  const flagRootN04 = new BABYLON.TransformNode('mm-flag-N-04', scene);
  flagRootN04.position.set(-436.00, 8.60, -44.00);
  const flagClothN04 = addDynBox(M.neonPurple, flagRootN04, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN04 = addDynBox(M.neonPurple, flagRootN04, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN04, b: flagTipN04, phase: 4.980, speed: 2.720 }); // MM flag-N-04 wave-hook
  addCyl(M.marbleDark, -420.00, 0.40, -44.00, 1.40, 0.80); // MM-1123 flag-pole-N-05 base
  addCyl(M.steel, -420.00, 5.30, -44.00, 0.40, 9.00); // MM-1124 flag-pole-N-05 mast
  addSphere(M.neonGold, -420.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1125 flag-pole-N-05 finial
  const flagRootN05 = new BABYLON.TransformNode('mm-flag-N-05', scene);
  flagRootN05.position.set(-420.00, 8.60, -44.00);
  const flagClothN05 = addDynBox(M.winGold, flagRootN05, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN05 = addDynBox(M.winGold, flagRootN05, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN05, b: flagTipN05, phase: 5.750, speed: 2.000 }); // MM flag-N-05 wave-hook
  addCyl(M.marbleDark, -404.00, 0.40, -44.00, 1.40, 0.80); // MM-1126 flag-pole-N-06 base
  addCyl(M.steel, -404.00, 5.30, -44.00, 0.40, 9.00); // MM-1127 flag-pole-N-06 mast
  addSphere(M.neonGold, -404.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1128 flag-pole-N-06 finial
  const flagRootN06 = new BABYLON.TransformNode('mm-flag-N-06', scene);
  flagRootN06.position.set(-404.00, 8.60, -44.00);
  const flagClothN06 = addDynBox(M.neonOrange, flagRootN06, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN06 = addDynBox(M.neonOrange, flagRootN06, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN06, b: flagTipN06, phase: 6.520, speed: 2.180 }); // MM flag-N-06 wave-hook
  addCyl(M.marbleDark, -388.00, 0.40, -44.00, 1.40, 0.80); // MM-1129 flag-pole-N-07 base
  addCyl(M.steel, -388.00, 5.30, -44.00, 0.40, 9.00); // MM-1130 flag-pole-N-07 mast
  addSphere(M.neonGold, -388.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1131 flag-pole-N-07 finial
  const flagRootN07 = new BABYLON.TransformNode('mm-flag-N-07', scene);
  flagRootN07.position.set(-388.00, 8.60, -44.00);
  const flagClothN07 = addDynBox(M.neonPurple, flagRootN07, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN07 = addDynBox(M.neonPurple, flagRootN07, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN07, b: flagTipN07, phase: 7.290, speed: 2.360 }); // MM flag-N-07 wave-hook
  addCyl(M.marbleDark, -372.00, 0.40, -44.00, 1.40, 0.80); // MM-1132 flag-pole-N-08 base
  addCyl(M.steel, -372.00, 5.30, -44.00, 0.40, 9.00); // MM-1133 flag-pole-N-08 mast
  addSphere(M.neonGold, -372.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1134 flag-pole-N-08 finial
  const flagRootN08 = new BABYLON.TransformNode('mm-flag-N-08', scene);
  flagRootN08.position.set(-372.00, 8.60, -44.00);
  const flagClothN08 = addDynBox(M.winGold, flagRootN08, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN08 = addDynBox(M.winGold, flagRootN08, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN08, b: flagTipN08, phase: 8.060, speed: 2.540 }); // MM flag-N-08 wave-hook
  addCyl(M.marbleDark, -356.00, 0.40, -44.00, 1.40, 0.80); // MM-1135 flag-pole-N-09 base
  addCyl(M.steel, -356.00, 5.30, -44.00, 0.40, 9.00); // MM-1136 flag-pole-N-09 mast
  addSphere(M.neonGold, -356.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1137 flag-pole-N-09 finial
  const flagRootN09 = new BABYLON.TransformNode('mm-flag-N-09', scene);
  flagRootN09.position.set(-356.00, 8.60, -44.00);
  const flagClothN09 = addDynBox(M.neonOrange, flagRootN09, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN09 = addDynBox(M.neonOrange, flagRootN09, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN09, b: flagTipN09, phase: 8.830, speed: 2.720 }); // MM flag-N-09 wave-hook
  addCyl(M.marbleDark, -340.00, 0.40, -44.00, 1.40, 0.80); // MM-1138 flag-pole-N-10 base
  addCyl(M.steel, -340.00, 5.30, -44.00, 0.40, 9.00); // MM-1139 flag-pole-N-10 mast
  addSphere(M.neonGold, -340.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1140 flag-pole-N-10 finial
  const flagRootN10 = new BABYLON.TransformNode('mm-flag-N-10', scene);
  flagRootN10.position.set(-340.00, 8.60, -44.00);
  const flagClothN10 = addDynBox(M.neonPurple, flagRootN10, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN10 = addDynBox(M.neonPurple, flagRootN10, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN10, b: flagTipN10, phase: 9.600, speed: 2.000 }); // MM flag-N-10 wave-hook
  addCyl(M.marbleDark, -324.00, 0.40, -44.00, 1.40, 0.80); // MM-1141 flag-pole-N-11 base
  addCyl(M.steel, -324.00, 5.30, -44.00, 0.40, 9.00); // MM-1142 flag-pole-N-11 mast
  addSphere(M.neonGold, -324.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1143 flag-pole-N-11 finial
  const flagRootN11 = new BABYLON.TransformNode('mm-flag-N-11', scene);
  flagRootN11.position.set(-324.00, 8.60, -44.00);
  const flagClothN11 = addDynBox(M.winGold, flagRootN11, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN11 = addDynBox(M.winGold, flagRootN11, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN11, b: flagTipN11, phase: 10.370, speed: 2.180 }); // MM flag-N-11 wave-hook
  addCyl(M.marbleDark, -308.00, 0.40, -44.00, 1.40, 0.80); // MM-1144 flag-pole-N-12 base
  addCyl(M.steel, -308.00, 5.30, -44.00, 0.40, 9.00); // MM-1145 flag-pole-N-12 mast
  addSphere(M.neonGold, -308.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1146 flag-pole-N-12 finial
  const flagRootN12 = new BABYLON.TransformNode('mm-flag-N-12', scene);
  flagRootN12.position.set(-308.00, 8.60, -44.00);
  const flagClothN12 = addDynBox(M.neonOrange, flagRootN12, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN12 = addDynBox(M.neonOrange, flagRootN12, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN12, b: flagTipN12, phase: 11.140, speed: 2.360 }); // MM flag-N-12 wave-hook
  addCyl(M.marbleDark, -292.00, 0.40, -44.00, 1.40, 0.80); // MM-1147 flag-pole-N-13 base
  addCyl(M.steel, -292.00, 5.30, -44.00, 0.40, 9.00); // MM-1148 flag-pole-N-13 mast
  addSphere(M.neonGold, -292.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1149 flag-pole-N-13 finial
  const flagRootN13 = new BABYLON.TransformNode('mm-flag-N-13', scene);
  flagRootN13.position.set(-292.00, 8.60, -44.00);
  const flagClothN13 = addDynBox(M.neonPurple, flagRootN13, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN13 = addDynBox(M.neonPurple, flagRootN13, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN13, b: flagTipN13, phase: 11.910, speed: 2.540 }); // MM flag-N-13 wave-hook
  addCyl(M.marbleDark, -276.00, 0.40, -44.00, 1.40, 0.80); // MM-1150 flag-pole-N-14 base
  addCyl(M.steel, -276.00, 5.30, -44.00, 0.40, 9.00); // MM-1151 flag-pole-N-14 mast
  addSphere(M.neonGold, -276.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1152 flag-pole-N-14 finial
  const flagRootN14 = new BABYLON.TransformNode('mm-flag-N-14', scene);
  flagRootN14.position.set(-276.00, 8.60, -44.00);
  const flagClothN14 = addDynBox(M.winGold, flagRootN14, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN14 = addDynBox(M.winGold, flagRootN14, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN14, b: flagTipN14, phase: 12.680, speed: 2.720 }); // MM flag-N-14 wave-hook
  addCyl(M.marbleDark, -260.00, 0.40, -44.00, 1.40, 0.80); // MM-1153 flag-pole-N-15 base
  addCyl(M.steel, -260.00, 5.30, -44.00, 0.40, 9.00); // MM-1154 flag-pole-N-15 mast
  addSphere(M.neonGold, -260.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1155 flag-pole-N-15 finial
  const flagRootN15 = new BABYLON.TransformNode('mm-flag-N-15', scene);
  flagRootN15.position.set(-260.00, 8.60, -44.00);
  const flagClothN15 = addDynBox(M.neonOrange, flagRootN15, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN15 = addDynBox(M.neonOrange, flagRootN15, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN15, b: flagTipN15, phase: 13.450, speed: 2.000 }); // MM flag-N-15 wave-hook
  addCyl(M.marbleDark, -244.00, 0.40, -44.00, 1.40, 0.80); // MM-1156 flag-pole-N-16 base
  addCyl(M.steel, -244.00, 5.30, -44.00, 0.40, 9.00); // MM-1157 flag-pole-N-16 mast
  addSphere(M.neonGold, -244.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1158 flag-pole-N-16 finial
  const flagRootN16 = new BABYLON.TransformNode('mm-flag-N-16', scene);
  flagRootN16.position.set(-244.00, 8.60, -44.00);
  const flagClothN16 = addDynBox(M.neonPurple, flagRootN16, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN16 = addDynBox(M.neonPurple, flagRootN16, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN16, b: flagTipN16, phase: 14.220, speed: 2.180 }); // MM flag-N-16 wave-hook
  addCyl(M.marbleDark, -228.00, 0.40, -44.00, 1.40, 0.80); // MM-1159 flag-pole-N-17 base
  addCyl(M.steel, -228.00, 5.30, -44.00, 0.40, 9.00); // MM-1160 flag-pole-N-17 mast
  addSphere(M.neonGold, -228.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1161 flag-pole-N-17 finial
  const flagRootN17 = new BABYLON.TransformNode('mm-flag-N-17', scene);
  flagRootN17.position.set(-228.00, 8.60, -44.00);
  const flagClothN17 = addDynBox(M.winGold, flagRootN17, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN17 = addDynBox(M.winGold, flagRootN17, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN17, b: flagTipN17, phase: 14.990, speed: 2.360 }); // MM flag-N-17 wave-hook
  addCyl(M.marbleDark, -212.00, 0.40, -44.00, 1.40, 0.80); // MM-1162 flag-pole-N-18 base
  addCyl(M.steel, -212.00, 5.30, -44.00, 0.40, 9.00); // MM-1163 flag-pole-N-18 mast
  addSphere(M.neonGold, -212.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1164 flag-pole-N-18 finial
  const flagRootN18 = new BABYLON.TransformNode('mm-flag-N-18', scene);
  flagRootN18.position.set(-212.00, 8.60, -44.00);
  const flagClothN18 = addDynBox(M.neonOrange, flagRootN18, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN18 = addDynBox(M.neonOrange, flagRootN18, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN18, b: flagTipN18, phase: 15.760, speed: 2.540 }); // MM flag-N-18 wave-hook
  addCyl(M.marbleDark, -196.00, 0.40, -44.00, 1.40, 0.80); // MM-1165 flag-pole-N-19 base
  addCyl(M.steel, -196.00, 5.30, -44.00, 0.40, 9.00); // MM-1166 flag-pole-N-19 mast
  addSphere(M.neonGold, -196.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1167 flag-pole-N-19 finial
  const flagRootN19 = new BABYLON.TransformNode('mm-flag-N-19', scene);
  flagRootN19.position.set(-196.00, 8.60, -44.00);
  const flagClothN19 = addDynBox(M.neonPurple, flagRootN19, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN19 = addDynBox(M.neonPurple, flagRootN19, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN19, b: flagTipN19, phase: 16.530, speed: 2.720 }); // MM flag-N-19 wave-hook
  addCyl(M.marbleDark, -180.00, 0.40, -44.00, 1.40, 0.80); // MM-1168 flag-pole-N-20 base
  addCyl(M.steel, -180.00, 5.30, -44.00, 0.40, 9.00); // MM-1169 flag-pole-N-20 mast
  addSphere(M.neonGold, -180.00, 10.00, -44.00, 0.80, 0.80, 0.80); // MM-1170 flag-pole-N-20 finial
  const flagRootN20 = new BABYLON.TransformNode('mm-flag-N-20', scene);
  flagRootN20.position.set(-180.00, 8.60, -44.00);
  const flagClothN20 = addDynBox(M.winGold, flagRootN20, 1.75, 0, 0, 3.4, 1.9, 0.14);
  const flagTipN20 = addDynBox(M.winGold, flagRootN20, 3.9, 0, 0, 1.1, 1.1, 0.12);
  flagWavers.push({ a: flagClothN20, b: flagTipN20, phase: 17.300, speed: 2.000 }); // MM flag-N-20 wave-hook
  }
  stats.flags = 42;

  // ============ 3. MUSEUM FACADES (column rows + pediments, 6 houses) ============
  addBox(M.capitolPlaza, -450.00, 0.30, -102.00, 76.00, 0.45, 46.00); // MM-1171 museum-N1-history podium-step-0
  addAABBCollider(-450, 0.3, -102, 76, 0.45, 46, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.sidewalk, -450.00, 0.75, -102.00, 72.00, 0.45, 43.00); // MM-1172 museum-N1-history podium-step-1
  addAABBCollider(-450, 0.75, -102, 72, 0.45, 43, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.capitolPlaza, -450.00, 1.20, -102.00, 68.00, 0.45, 40.00); // MM-1173 museum-N1-history podium-step-2
  addAABBCollider(-450, 1.2, -102, 68, 0.45, 40, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.sidewalk, -450.00, 1.65, -102.00, 64.00, 0.45, 37.00); // MM-1174 museum-N1-history podium-step-3
  addAABBCollider(-450, 1.65, -102, 64, 0.45, 37, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -450.00, 9.00, -110.00, 64.00, 18.00, 30.00, 0, true, { kind: 'civic', vaultable: false }); // MM-1175 museum-N1-history main-mass
  addBox(M.marble, -450.00, 15.00, -130.00, 40.00, 12.00, 10.00); // MM-1176 museum-N1-history rear-annex
  addAABBCollider(-450, 15, -130, 40, 12, 10, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -450.00, 18.60, -110.00, 65.00, 1.20, 31.00); // MM-1177 museum-N1-history roof-slab
  addAABBCollider(-450, 18.6, -110, 65, 1.2, 31, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -481.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1178 museum-N1-history column-00 plinth
  addAABBCollider(-481.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -481.50, 7.60, -92.80, 1.50, 11.00); // MM-1179 museum-N1-history column-00 shaft
  addAABBCollider(-481.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -481.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1180 museum-N1-history column-00 necking
  addBox(M.marble, -481.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1181 museum-N1-history column-00 capital
  addAABBCollider(-481.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -474.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1182 museum-N1-history column-01 plinth
  addAABBCollider(-474.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -474.50, 7.60, -92.80, 1.50, 11.00); // MM-1183 museum-N1-history column-01 shaft
  addAABBCollider(-474.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -474.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1184 museum-N1-history column-01 necking
  addBox(M.marble, -474.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1185 museum-N1-history column-01 capital
  addAABBCollider(-474.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -467.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1186 museum-N1-history column-02 plinth
  addAABBCollider(-467.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -467.50, 7.60, -92.80, 1.50, 11.00); // MM-1187 museum-N1-history column-02 shaft
  addAABBCollider(-467.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -467.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1188 museum-N1-history column-02 necking
  addBox(M.marble, -467.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1189 museum-N1-history column-02 capital
  addAABBCollider(-467.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -460.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1190 museum-N1-history column-03 plinth
  addAABBCollider(-460.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -460.50, 7.60, -92.80, 1.50, 11.00); // MM-1191 museum-N1-history column-03 shaft
  addAABBCollider(-460.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -460.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1192 museum-N1-history column-03 necking
  addBox(M.marble, -460.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1193 museum-N1-history column-03 capital
  addAABBCollider(-460.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -453.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1194 museum-N1-history column-04 plinth
  addAABBCollider(-453.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -453.50, 7.60, -92.80, 1.50, 11.00); // MM-1195 museum-N1-history column-04 shaft
  addAABBCollider(-453.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -453.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1196 museum-N1-history column-04 necking
  addBox(M.marble, -453.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1197 museum-N1-history column-04 capital
  addAABBCollider(-453.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -446.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1198 museum-N1-history column-05 plinth
  addAABBCollider(-446.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -446.50, 7.60, -92.80, 1.50, 11.00); // MM-1199 museum-N1-history column-05 shaft
  addAABBCollider(-446.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -446.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1200 museum-N1-history column-05 necking
  addBox(M.marble, -446.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1201 museum-N1-history column-05 capital
  addAABBCollider(-446.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -439.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1202 museum-N1-history column-06 plinth
  addAABBCollider(-439.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -439.50, 7.60, -92.80, 1.50, 11.00); // MM-1203 museum-N1-history column-06 shaft
  addAABBCollider(-439.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -439.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1204 museum-N1-history column-06 necking
  addBox(M.marble, -439.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1205 museum-N1-history column-06 capital
  addAABBCollider(-439.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -432.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1206 museum-N1-history column-07 plinth
  addAABBCollider(-432.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -432.50, 7.60, -92.80, 1.50, 11.00); // MM-1207 museum-N1-history column-07 shaft
  addAABBCollider(-432.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -432.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1208 museum-N1-history column-07 necking
  addBox(M.marble, -432.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1209 museum-N1-history column-07 capital
  addAABBCollider(-432.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -425.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1210 museum-N1-history column-08 plinth
  addAABBCollider(-425.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -425.50, 7.60, -92.80, 1.50, 11.00); // MM-1211 museum-N1-history column-08 shaft
  addAABBCollider(-425.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -425.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1212 museum-N1-history column-08 necking
  addBox(M.marble, -425.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1213 museum-N1-history column-08 capital
  addAABBCollider(-425.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -418.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1214 museum-N1-history column-09 plinth
  addAABBCollider(-418.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -418.50, 7.60, -92.80, 1.50, 11.00); // MM-1215 museum-N1-history column-09 shaft
  addAABBCollider(-418.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -418.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1216 museum-N1-history column-09 necking
  addBox(M.marble, -418.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1217 museum-N1-history column-09 capital
  addAABBCollider(-418.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -450.00, 15.90, -92.80, 68.00, 1.80, 3.20); // MM-1218 museum-N1-history architrave
  addAABBCollider(-450, 15.9, -92.8, 68, 1.8, 3.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.neonCyan, -450.00, 17.00, -91.10, 68.00, 0.60, 0.25)); // MM-1219 museum-N1-history frieze-gilt-band
  addBox(M.marbleDark, -450.00, 17.80, -92.80, 69.00, 0.90, 4.00); // MM-1220 museum-N1-history cornice-bed
  addAABBCollider(-450, 17.8, -92.8, 69, 0.9, 4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marble, -450.00, 18.60, -92.80, 70.00, 0.70, 4.60)); // MM-1221 museum-N1-history cornice-crown
  addBox(M.marble, -450.00, 19.60, -92.80, 60.00, 1.40, 3.60); // MM-1222 museum-N1-history pediment-course-0
  addAABBCollider(-450, 19.6, -92.8, 60, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -450.00, 21.10, -92.80, 48.00, 1.40, 3.60); // MM-1223 museum-N1-history pediment-course-1
  addAABBCollider(-450, 21.1, -92.8, 48, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -450.00, 22.60, -92.80, 36.00, 1.40, 3.60); // MM-1224 museum-N1-history pediment-course-2
  addAABBCollider(-450, 22.6, -92.8, 36, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -450.00, 24.10, -92.80, 24.00, 1.40, 3.60); // MM-1225 museum-N1-history pediment-course-3
  addAABBCollider(-450, 24.1, -92.8, 24, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -450.00, 25.60, -92.80, 12.00, 1.40, 3.60); // MM-1226 museum-N1-history pediment-course-4
  addAABBCollider(-450, 25.6, -92.8, 12, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.neonCyan, -450.00, 22.00, -90.90, 10.00, 2.20, 0.30)); // MM-1227 museum-N1-history tympanum-emblem
  addBox(M.glassDark, -478.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1228 museum-N1-history window-bay-0 glazing
  H(addBox(M.steel, -478.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1229 museum-N1-history window-bay-0 mullion-V
  H(addBox(M.steel, -478.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1230 museum-N1-history window-bay-0 transom-H
  addBox(M.marbleDark, -478.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1231 museum-N1-history window-bay-0 sill
  addAABBCollider(-478, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -478.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1232 museum-N1-history window-bay-0 lintel
  addAABBCollider(-478, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -470.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1233 museum-N1-history window-bay-1 glazing
  H(addBox(M.steel, -470.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1234 museum-N1-history window-bay-1 mullion-V
  H(addBox(M.steel, -470.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1235 museum-N1-history window-bay-1 transom-H
  addBox(M.marbleDark, -470.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1236 museum-N1-history window-bay-1 sill
  addAABBCollider(-470, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -470.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1237 museum-N1-history window-bay-1 lintel
  addAABBCollider(-470, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -462.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1238 museum-N1-history window-bay-2 glazing
  H(addBox(M.steel, -462.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1239 museum-N1-history window-bay-2 mullion-V
  H(addBox(M.steel, -462.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1240 museum-N1-history window-bay-2 transom-H
  addBox(M.marbleDark, -462.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1241 museum-N1-history window-bay-2 sill
  addAABBCollider(-462, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -462.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1242 museum-N1-history window-bay-2 lintel
  addAABBCollider(-462, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -454.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1243 museum-N1-history window-bay-3 glazing
  H(addBox(M.steel, -454.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1244 museum-N1-history window-bay-3 mullion-V
  H(addBox(M.steel, -454.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1245 museum-N1-history window-bay-3 transom-H
  addBox(M.marbleDark, -454.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1246 museum-N1-history window-bay-3 sill
  addAABBCollider(-454, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -454.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1247 museum-N1-history window-bay-3 lintel
  addAABBCollider(-454, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -446.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1248 museum-N1-history window-bay-4 glazing
  H(addBox(M.steel, -446.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1249 museum-N1-history window-bay-4 mullion-V
  H(addBox(M.steel, -446.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1250 museum-N1-history window-bay-4 transom-H
  addBox(M.marbleDark, -446.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1251 museum-N1-history window-bay-4 sill
  addAABBCollider(-446, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -446.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1252 museum-N1-history window-bay-4 lintel
  addAABBCollider(-446, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -438.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1253 museum-N1-history window-bay-5 glazing
  H(addBox(M.steel, -438.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1254 museum-N1-history window-bay-5 mullion-V
  H(addBox(M.steel, -438.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1255 museum-N1-history window-bay-5 transom-H
  addBox(M.marbleDark, -438.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1256 museum-N1-history window-bay-5 sill
  addAABBCollider(-438, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -438.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1257 museum-N1-history window-bay-5 lintel
  addAABBCollider(-438, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -430.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1258 museum-N1-history window-bay-6 glazing
  H(addBox(M.steel, -430.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1259 museum-N1-history window-bay-6 mullion-V
  H(addBox(M.steel, -430.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1260 museum-N1-history window-bay-6 transom-H
  addBox(M.marbleDark, -430.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1261 museum-N1-history window-bay-6 sill
  addAABBCollider(-430, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -430.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1262 museum-N1-history window-bay-6 lintel
  addAABBCollider(-430, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -422.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1263 museum-N1-history window-bay-7 glazing
  H(addBox(M.steel, -422.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1264 museum-N1-history window-bay-7 mullion-V
  H(addBox(M.steel, -422.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1265 museum-N1-history window-bay-7 transom-H
  addBox(M.marbleDark, -422.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1266 museum-N1-history window-bay-7 sill
  addAABBCollider(-422, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -422.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1267 museum-N1-history window-bay-7 lintel
  addAABBCollider(-422, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -453.40, 4.00, -93.80, 1.60, 8.00, 2.40); // MM-1268 museum-N1-history portal-jamb-L
  addAABBCollider(-453.4, 4, -93.8, 1.6, 8, 2.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -446.60, 4.00, -93.80, 1.60, 8.00, 2.40); // MM-1269 museum-N1-history portal-jamb-R
  addAABBCollider(-446.6, 4, -93.8, 1.6, 8, 2.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -450.00, 8.60, -93.80, 8.40, 1.40, 2.40); // MM-1270 museum-N1-history portal-lintel
  addAABBCollider(-450, 8.6, -93.8, 8.4, 1.4, 2.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -450.00, 3.60, -95.20, 5.20, 7.20, 0.50); // MM-1271 museum-N1-history portal-door-recess
  addBox(M.sidewalk, -450.00, 0.60, -90.40, 12.00, 0.50, 4.00); // MM-1272 museum-N1-history portal-stoop
  addAABBCollider(-450, 0.6, -90.4, 12, 0.5, 4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -492.00, 5.00, -110.00, 16.00, 10.00, 24.00); // MM-1273 museum-N1-history wing-W
  addAABBCollider(-492, 5, -110, 16, 10, 24, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -492.00, 10.40, -110.00, 17.00, 0.90, 25.00); // MM-1274 museum-N1-history wing-W-cornice
  addAABBCollider(-492, 10.4, -110, 17, 0.9, 25, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -500.20, 5.00, -118.00, 0.40, 4.00, 3.00); // MM-1275 museum-N1-history wing-W-win-0
  H(addBox(M.steel, -500.50, 5.00, -118.00, 0.20, 4.00, 0.25)); // MM-1276 museum-N1-history wing-W-win-0-bar
  addBox(M.glassDark, -500.20, 5.00, -110.00, 0.40, 4.00, 3.00); // MM-1277 museum-N1-history wing-W-win-1
  H(addBox(M.steel, -500.50, 5.00, -110.00, 0.20, 4.00, 0.25)); // MM-1278 museum-N1-history wing-W-win-1-bar
  addBox(M.glassDark, -500.20, 5.00, -102.00, 0.40, 4.00, 3.00); // MM-1279 museum-N1-history wing-W-win-2
  H(addBox(M.steel, -500.50, 5.00, -102.00, 0.20, 4.00, 0.25)); // MM-1280 museum-N1-history wing-W-win-2-bar
  addBox(M.marble, -408.00, 5.00, -110.00, 16.00, 10.00, 24.00); // MM-1281 museum-N1-history wing-E
  addAABBCollider(-408, 5, -110, 16, 10, 24, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -408.00, 10.40, -110.00, 17.00, 0.90, 25.00); // MM-1282 museum-N1-history wing-E-cornice
  addAABBCollider(-408, 10.4, -110, 17, 0.9, 25, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -399.80, 5.00, -118.00, 0.40, 4.00, 3.00); // MM-1283 museum-N1-history wing-E-win-0
  H(addBox(M.steel, -399.50, 5.00, -118.00, 0.20, 4.00, 0.25)); // MM-1284 museum-N1-history wing-E-win-0-bar
  addBox(M.glassDark, -399.80, 5.00, -110.00, 0.40, 4.00, 3.00); // MM-1285 museum-N1-history wing-E-win-1
  H(addBox(M.steel, -399.50, 5.00, -110.00, 0.20, 4.00, 0.25)); // MM-1286 museum-N1-history wing-E-win-1-bar
  addBox(M.glassDark, -399.80, 5.00, -102.00, 0.40, 4.00, 3.00); // MM-1287 museum-N1-history wing-E-win-2
  H(addBox(M.steel, -399.50, 5.00, -102.00, 0.20, 4.00, 0.25)); // MM-1288 museum-N1-history wing-E-win-2-bar
  if (BD >= 2) {
  H(addCyl(M.marble, -483.00, 19.60, -124.00, 0.40, 1.00)); // MM-1289 museum-N1-history roof-baluster-00
  H(addCyl(M.marble, -480.00, 19.60, -124.00, 0.40, 1.00)); // MM-1290 museum-N1-history roof-baluster-01
  H(addCyl(M.marble, -477.00, 19.60, -124.00, 0.40, 1.00)); // MM-1291 museum-N1-history roof-baluster-02
  H(addCyl(M.marble, -474.00, 19.60, -124.00, 0.40, 1.00)); // MM-1292 museum-N1-history roof-baluster-03
  H(addCyl(M.marble, -471.00, 19.60, -124.00, 0.40, 1.00)); // MM-1293 museum-N1-history roof-baluster-04
  H(addCyl(M.marble, -468.00, 19.60, -124.00, 0.40, 1.00)); // MM-1294 museum-N1-history roof-baluster-05
  H(addCyl(M.marble, -465.00, 19.60, -124.00, 0.40, 1.00)); // MM-1295 museum-N1-history roof-baluster-06
  H(addCyl(M.marble, -462.00, 19.60, -124.00, 0.40, 1.00)); // MM-1296 museum-N1-history roof-baluster-07
  H(addCyl(M.marble, -459.00, 19.60, -124.00, 0.40, 1.00)); // MM-1297 museum-N1-history roof-baluster-08
  H(addCyl(M.marble, -456.00, 19.60, -124.00, 0.40, 1.00)); // MM-1298 museum-N1-history roof-baluster-09
  H(addCyl(M.marble, -453.00, 19.60, -124.00, 0.40, 1.00)); // MM-1299 museum-N1-history roof-baluster-10
  H(addCyl(M.marble, -450.00, 19.60, -124.00, 0.40, 1.00)); // MM-1300 museum-N1-history roof-baluster-11
  H(addCyl(M.marble, -447.00, 19.60, -124.00, 0.40, 1.00)); // MM-1301 museum-N1-history roof-baluster-12
  H(addCyl(M.marble, -444.00, 19.60, -124.00, 0.40, 1.00)); // MM-1302 museum-N1-history roof-baluster-13
  H(addCyl(M.marble, -441.00, 19.60, -124.00, 0.40, 1.00)); // MM-1303 museum-N1-history roof-baluster-14
  H(addCyl(M.marble, -438.00, 19.60, -124.00, 0.40, 1.00)); // MM-1304 museum-N1-history roof-baluster-15
  H(addCyl(M.marble, -435.00, 19.60, -124.00, 0.40, 1.00)); // MM-1305 museum-N1-history roof-baluster-16
  H(addCyl(M.marble, -432.00, 19.60, -124.00, 0.40, 1.00)); // MM-1306 museum-N1-history roof-baluster-17
  H(addCyl(M.marble, -429.00, 19.60, -124.00, 0.40, 1.00)); // MM-1307 museum-N1-history roof-baluster-18
  H(addCyl(M.marble, -426.00, 19.60, -124.00, 0.40, 1.00)); // MM-1308 museum-N1-history roof-baluster-19
  H(addCyl(M.marble, -423.00, 19.60, -124.00, 0.40, 1.00)); // MM-1309 museum-N1-history roof-baluster-20
  H(addCyl(M.marble, -420.00, 19.60, -124.00, 0.40, 1.00)); // MM-1310 museum-N1-history roof-baluster-21
  H(addBox(M.marbleDark, -450.00, 20.40, -124.00, 68.00, 0.35, 0.80)); // MM-1311 museum-N1-history roof-rail
  }
  addBox(M.steel, -488.00, 2.00, -87.00, 0.40, 4.00, 0.40); // MM-1312 museum-N1-history pylon-0 post
  addAABBCollider(-488, 2, -87, 0.4, 4, 0.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -488.00, 3.40, -87.00, 3.00, 1.60, 0.20); // MM-1313 museum-N1-history pylon-0 directory-panel
  H(addBox(M.neonCyan, -488.00, 4.50, -87.00, 3.40, 0.30, 0.30)); // MM-1314 museum-N1-history pylon-0 header
  addBox(M.marbleDark, -488.00, 0.30, -87.00, 2.00, 0.60, 2.00); // MM-1315 museum-N1-history pylon-0 footing
  addAABBCollider(-488, 0.3, -87, 2, 0.6, 2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -488.00, 4.90, -87.00, 3.40, 0.35, 0.50); // MM-1316 museum-N1-history pylon-0 cap
  addAABBCollider(-488, 4.9, -87, 3.4, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -412.00, 2.00, -87.00, 0.40, 4.00, 0.40); // MM-1317 museum-N1-history pylon-1 post
  addAABBCollider(-412, 2, -87, 0.4, 4, 0.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -412.00, 3.40, -87.00, 3.00, 1.60, 0.20); // MM-1318 museum-N1-history pylon-1 directory-panel
  H(addBox(M.neonCyan, -412.00, 4.50, -87.00, 3.40, 0.30, 0.30)); // MM-1319 museum-N1-history pylon-1 header
  addBox(M.marbleDark, -412.00, 0.30, -87.00, 2.00, 0.60, 2.00); // MM-1320 museum-N1-history pylon-1 footing
  addAABBCollider(-412, 0.3, -87, 2, 0.6, 2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -412.00, 4.90, -87.00, 3.40, 0.35, 0.50); // MM-1321 museum-N1-history pylon-1 cap
  addAABBCollider(-412, 4.9, -87, 3.4, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  stats.museums += 1; // MM museum-N1-history complete
  addBox(M.capitolPlaza, -300.00, 0.30, -102.00, 76.00, 0.45, 46.00); // MM-1322 museum-N2-art podium-step-0
  addAABBCollider(-300, 0.3, -102, 76, 0.45, 46, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.sidewalk, -300.00, 0.75, -102.00, 72.00, 0.45, 43.00); // MM-1323 museum-N2-art podium-step-1
  addAABBCollider(-300, 0.75, -102, 72, 0.45, 43, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.capitolPlaza, -300.00, 1.20, -102.00, 68.00, 0.45, 40.00); // MM-1324 museum-N2-art podium-step-2
  addAABBCollider(-300, 1.2, -102, 68, 0.45, 40, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.sidewalk, -300.00, 1.65, -102.00, 64.00, 0.45, 37.00); // MM-1325 museum-N2-art podium-step-3
  addAABBCollider(-300, 1.65, -102, 64, 0.45, 37, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.concrete, -300.00, 9.00, -110.00, 64.00, 18.00, 30.00, 0, true, { kind: 'civic', vaultable: false }); // MM-1326 museum-N2-art main-mass
  addBox(M.concrete, -300.00, 15.00, -130.00, 40.00, 12.00, 10.00); // MM-1327 museum-N2-art rear-annex
  addAABBCollider(-300, 15, -130, 40, 12, 10, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -300.00, 18.60, -110.00, 65.00, 1.20, 31.00); // MM-1328 museum-N2-art roof-slab
  addAABBCollider(-300, 18.6, -110, 65, 1.2, 31, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -331.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1329 museum-N2-art column-00 plinth
  addAABBCollider(-331.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -331.50, 7.60, -92.80, 1.50, 11.00); // MM-1330 museum-N2-art column-00 shaft
  addAABBCollider(-331.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -331.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1331 museum-N2-art column-00 necking
  addBox(M.marble, -331.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1332 museum-N2-art column-00 capital
  addAABBCollider(-331.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -324.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1333 museum-N2-art column-01 plinth
  addAABBCollider(-324.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -324.50, 7.60, -92.80, 1.50, 11.00); // MM-1334 museum-N2-art column-01 shaft
  addAABBCollider(-324.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -324.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1335 museum-N2-art column-01 necking
  addBox(M.marble, -324.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1336 museum-N2-art column-01 capital
  addAABBCollider(-324.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -317.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1337 museum-N2-art column-02 plinth
  addAABBCollider(-317.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -317.50, 7.60, -92.80, 1.50, 11.00); // MM-1338 museum-N2-art column-02 shaft
  addAABBCollider(-317.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -317.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1339 museum-N2-art column-02 necking
  addBox(M.marble, -317.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1340 museum-N2-art column-02 capital
  addAABBCollider(-317.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -310.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1341 museum-N2-art column-03 plinth
  addAABBCollider(-310.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -310.50, 7.60, -92.80, 1.50, 11.00); // MM-1342 museum-N2-art column-03 shaft
  addAABBCollider(-310.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -310.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1343 museum-N2-art column-03 necking
  addBox(M.marble, -310.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1344 museum-N2-art column-03 capital
  addAABBCollider(-310.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -303.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1345 museum-N2-art column-04 plinth
  addAABBCollider(-303.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -303.50, 7.60, -92.80, 1.50, 11.00); // MM-1346 museum-N2-art column-04 shaft
  addAABBCollider(-303.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -303.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1347 museum-N2-art column-04 necking
  addBox(M.marble, -303.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1348 museum-N2-art column-04 capital
  addAABBCollider(-303.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -296.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1349 museum-N2-art column-05 plinth
  addAABBCollider(-296.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -296.50, 7.60, -92.80, 1.50, 11.00); // MM-1350 museum-N2-art column-05 shaft
  addAABBCollider(-296.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -296.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1351 museum-N2-art column-05 necking
  addBox(M.marble, -296.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1352 museum-N2-art column-05 capital
  addAABBCollider(-296.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -289.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1353 museum-N2-art column-06 plinth
  addAABBCollider(-289.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -289.50, 7.60, -92.80, 1.50, 11.00); // MM-1354 museum-N2-art column-06 shaft
  addAABBCollider(-289.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -289.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1355 museum-N2-art column-06 necking
  addBox(M.marble, -289.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1356 museum-N2-art column-06 capital
  addAABBCollider(-289.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -282.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1357 museum-N2-art column-07 plinth
  addAABBCollider(-282.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -282.50, 7.60, -92.80, 1.50, 11.00); // MM-1358 museum-N2-art column-07 shaft
  addAABBCollider(-282.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -282.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1359 museum-N2-art column-07 necking
  addBox(M.marble, -282.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1360 museum-N2-art column-07 capital
  addAABBCollider(-282.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -275.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1361 museum-N2-art column-08 plinth
  addAABBCollider(-275.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -275.50, 7.60, -92.80, 1.50, 11.00); // MM-1362 museum-N2-art column-08 shaft
  addAABBCollider(-275.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -275.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1363 museum-N2-art column-08 necking
  addBox(M.marble, -275.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1364 museum-N2-art column-08 capital
  addAABBCollider(-275.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -268.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1365 museum-N2-art column-09 plinth
  addAABBCollider(-268.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -268.50, 7.60, -92.80, 1.50, 11.00); // MM-1366 museum-N2-art column-09 shaft
  addAABBCollider(-268.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -268.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1367 museum-N2-art column-09 necking
  addBox(M.marble, -268.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1368 museum-N2-art column-09 capital
  addAABBCollider(-268.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -300.00, 15.90, -92.80, 68.00, 1.80, 3.20); // MM-1369 museum-N2-art architrave
  addAABBCollider(-300, 15.9, -92.8, 68, 1.8, 3.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.neonGold, -300.00, 17.00, -91.10, 68.00, 0.60, 0.25)); // MM-1370 museum-N2-art frieze-gilt-band
  addBox(M.marbleDark, -300.00, 17.80, -92.80, 69.00, 0.90, 4.00); // MM-1371 museum-N2-art cornice-bed
  addAABBCollider(-300, 17.8, -92.8, 69, 0.9, 4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marble, -300.00, 18.60, -92.80, 70.00, 0.70, 4.60)); // MM-1372 museum-N2-art cornice-crown
  addBox(M.marble, -300.00, 19.60, -92.80, 60.00, 1.40, 3.60); // MM-1373 museum-N2-art pediment-course-0
  addAABBCollider(-300, 19.6, -92.8, 60, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -300.00, 21.10, -92.80, 48.00, 1.40, 3.60); // MM-1374 museum-N2-art pediment-course-1
  addAABBCollider(-300, 21.1, -92.8, 48, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -300.00, 22.60, -92.80, 36.00, 1.40, 3.60); // MM-1375 museum-N2-art pediment-course-2
  addAABBCollider(-300, 22.6, -92.8, 36, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -300.00, 24.10, -92.80, 24.00, 1.40, 3.60); // MM-1376 museum-N2-art pediment-course-3
  addAABBCollider(-300, 24.1, -92.8, 24, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -300.00, 25.60, -92.80, 12.00, 1.40, 3.60); // MM-1377 museum-N2-art pediment-course-4
  addAABBCollider(-300, 25.6, -92.8, 12, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.neonGold, -300.00, 22.00, -90.90, 10.00, 2.20, 0.30)); // MM-1378 museum-N2-art tympanum-emblem
  addBox(M.glassDark, -328.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1379 museum-N2-art window-bay-0 glazing
  H(addBox(M.steel, -328.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1380 museum-N2-art window-bay-0 mullion-V
  H(addBox(M.steel, -328.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1381 museum-N2-art window-bay-0 transom-H
  addBox(M.marbleDark, -328.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1382 museum-N2-art window-bay-0 sill
  addAABBCollider(-328, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -328.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1383 museum-N2-art window-bay-0 lintel
  addAABBCollider(-328, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -320.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1384 museum-N2-art window-bay-1 glazing
  H(addBox(M.steel, -320.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1385 museum-N2-art window-bay-1 mullion-V
  H(addBox(M.steel, -320.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1386 museum-N2-art window-bay-1 transom-H
  addBox(M.marbleDark, -320.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1387 museum-N2-art window-bay-1 sill
  addAABBCollider(-320, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -320.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1388 museum-N2-art window-bay-1 lintel
  addAABBCollider(-320, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -312.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1389 museum-N2-art window-bay-2 glazing
  H(addBox(M.steel, -312.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1390 museum-N2-art window-bay-2 mullion-V
  H(addBox(M.steel, -312.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1391 museum-N2-art window-bay-2 transom-H
  addBox(M.marbleDark, -312.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1392 museum-N2-art window-bay-2 sill
  addAABBCollider(-312, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -312.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1393 museum-N2-art window-bay-2 lintel
  addAABBCollider(-312, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -304.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1394 museum-N2-art window-bay-3 glazing
  H(addBox(M.steel, -304.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1395 museum-N2-art window-bay-3 mullion-V
  H(addBox(M.steel, -304.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1396 museum-N2-art window-bay-3 transom-H
  addBox(M.marbleDark, -304.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1397 museum-N2-art window-bay-3 sill
  addAABBCollider(-304, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -304.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1398 museum-N2-art window-bay-3 lintel
  addAABBCollider(-304, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -296.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1399 museum-N2-art window-bay-4 glazing
  H(addBox(M.steel, -296.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1400 museum-N2-art window-bay-4 mullion-V
  H(addBox(M.steel, -296.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1401 museum-N2-art window-bay-4 transom-H
  addBox(M.marbleDark, -296.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1402 museum-N2-art window-bay-4 sill
  addAABBCollider(-296, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -296.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1403 museum-N2-art window-bay-4 lintel
  addAABBCollider(-296, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -288.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1404 museum-N2-art window-bay-5 glazing
  H(addBox(M.steel, -288.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1405 museum-N2-art window-bay-5 mullion-V
  H(addBox(M.steel, -288.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1406 museum-N2-art window-bay-5 transom-H
  addBox(M.marbleDark, -288.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1407 museum-N2-art window-bay-5 sill
  addAABBCollider(-288, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -288.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1408 museum-N2-art window-bay-5 lintel
  addAABBCollider(-288, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -280.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1409 museum-N2-art window-bay-6 glazing
  H(addBox(M.steel, -280.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1410 museum-N2-art window-bay-6 mullion-V
  H(addBox(M.steel, -280.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1411 museum-N2-art window-bay-6 transom-H
  addBox(M.marbleDark, -280.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1412 museum-N2-art window-bay-6 sill
  addAABBCollider(-280, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -280.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1413 museum-N2-art window-bay-6 lintel
  addAABBCollider(-280, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -272.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1414 museum-N2-art window-bay-7 glazing
  H(addBox(M.steel, -272.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1415 museum-N2-art window-bay-7 mullion-V
  H(addBox(M.steel, -272.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1416 museum-N2-art window-bay-7 transom-H
  addBox(M.marbleDark, -272.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1417 museum-N2-art window-bay-7 sill
  addAABBCollider(-272, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -272.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1418 museum-N2-art window-bay-7 lintel
  addAABBCollider(-272, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -303.40, 4.00, -93.80, 1.60, 8.00, 2.40); // MM-1419 museum-N2-art portal-jamb-L
  addAABBCollider(-303.4, 4, -93.8, 1.6, 8, 2.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -296.60, 4.00, -93.80, 1.60, 8.00, 2.40); // MM-1420 museum-N2-art portal-jamb-R
  addAABBCollider(-296.6, 4, -93.8, 1.6, 8, 2.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -300.00, 8.60, -93.80, 8.40, 1.40, 2.40); // MM-1421 museum-N2-art portal-lintel
  addAABBCollider(-300, 8.6, -93.8, 8.4, 1.4, 2.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -300.00, 3.60, -95.20, 5.20, 7.20, 0.50); // MM-1422 museum-N2-art portal-door-recess
  addBox(M.sidewalk, -300.00, 0.60, -90.40, 12.00, 0.50, 4.00); // MM-1423 museum-N2-art portal-stoop
  addAABBCollider(-300, 0.6, -90.4, 12, 0.5, 4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.concrete, -342.00, 5.00, -110.00, 16.00, 10.00, 24.00); // MM-1424 museum-N2-art wing-W
  addAABBCollider(-342, 5, -110, 16, 10, 24, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -342.00, 10.40, -110.00, 17.00, 0.90, 25.00); // MM-1425 museum-N2-art wing-W-cornice
  addAABBCollider(-342, 10.4, -110, 17, 0.9, 25, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -350.20, 5.00, -118.00, 0.40, 4.00, 3.00); // MM-1426 museum-N2-art wing-W-win-0
  H(addBox(M.steel, -350.50, 5.00, -118.00, 0.20, 4.00, 0.25)); // MM-1427 museum-N2-art wing-W-win-0-bar
  addBox(M.glassDark, -350.20, 5.00, -110.00, 0.40, 4.00, 3.00); // MM-1428 museum-N2-art wing-W-win-1
  H(addBox(M.steel, -350.50, 5.00, -110.00, 0.20, 4.00, 0.25)); // MM-1429 museum-N2-art wing-W-win-1-bar
  addBox(M.glassDark, -350.20, 5.00, -102.00, 0.40, 4.00, 3.00); // MM-1430 museum-N2-art wing-W-win-2
  H(addBox(M.steel, -350.50, 5.00, -102.00, 0.20, 4.00, 0.25)); // MM-1431 museum-N2-art wing-W-win-2-bar
  addBox(M.concrete, -258.00, 5.00, -110.00, 16.00, 10.00, 24.00); // MM-1432 museum-N2-art wing-E
  addAABBCollider(-258, 5, -110, 16, 10, 24, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -258.00, 10.40, -110.00, 17.00, 0.90, 25.00); // MM-1433 museum-N2-art wing-E-cornice
  addAABBCollider(-258, 10.4, -110, 17, 0.9, 25, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -249.80, 5.00, -118.00, 0.40, 4.00, 3.00); // MM-1434 museum-N2-art wing-E-win-0
  H(addBox(M.steel, -249.50, 5.00, -118.00, 0.20, 4.00, 0.25)); // MM-1435 museum-N2-art wing-E-win-0-bar
  addBox(M.glassDark, -249.80, 5.00, -110.00, 0.40, 4.00, 3.00); // MM-1436 museum-N2-art wing-E-win-1
  H(addBox(M.steel, -249.50, 5.00, -110.00, 0.20, 4.00, 0.25)); // MM-1437 museum-N2-art wing-E-win-1-bar
  addBox(M.glassDark, -249.80, 5.00, -102.00, 0.40, 4.00, 3.00); // MM-1438 museum-N2-art wing-E-win-2
  H(addBox(M.steel, -249.50, 5.00, -102.00, 0.20, 4.00, 0.25)); // MM-1439 museum-N2-art wing-E-win-2-bar
  if (BD >= 2) {
  H(addCyl(M.marble, -333.00, 19.60, -124.00, 0.40, 1.00)); // MM-1440 museum-N2-art roof-baluster-00
  H(addCyl(M.marble, -330.00, 19.60, -124.00, 0.40, 1.00)); // MM-1441 museum-N2-art roof-baluster-01
  H(addCyl(M.marble, -327.00, 19.60, -124.00, 0.40, 1.00)); // MM-1442 museum-N2-art roof-baluster-02
  H(addCyl(M.marble, -324.00, 19.60, -124.00, 0.40, 1.00)); // MM-1443 museum-N2-art roof-baluster-03
  H(addCyl(M.marble, -321.00, 19.60, -124.00, 0.40, 1.00)); // MM-1444 museum-N2-art roof-baluster-04
  H(addCyl(M.marble, -318.00, 19.60, -124.00, 0.40, 1.00)); // MM-1445 museum-N2-art roof-baluster-05
  H(addCyl(M.marble, -315.00, 19.60, -124.00, 0.40, 1.00)); // MM-1446 museum-N2-art roof-baluster-06
  H(addCyl(M.marble, -312.00, 19.60, -124.00, 0.40, 1.00)); // MM-1447 museum-N2-art roof-baluster-07
  H(addCyl(M.marble, -309.00, 19.60, -124.00, 0.40, 1.00)); // MM-1448 museum-N2-art roof-baluster-08
  H(addCyl(M.marble, -306.00, 19.60, -124.00, 0.40, 1.00)); // MM-1449 museum-N2-art roof-baluster-09
  H(addCyl(M.marble, -303.00, 19.60, -124.00, 0.40, 1.00)); // MM-1450 museum-N2-art roof-baluster-10
  H(addCyl(M.marble, -300.00, 19.60, -124.00, 0.40, 1.00)); // MM-1451 museum-N2-art roof-baluster-11
  H(addCyl(M.marble, -297.00, 19.60, -124.00, 0.40, 1.00)); // MM-1452 museum-N2-art roof-baluster-12
  H(addCyl(M.marble, -294.00, 19.60, -124.00, 0.40, 1.00)); // MM-1453 museum-N2-art roof-baluster-13
  H(addCyl(M.marble, -291.00, 19.60, -124.00, 0.40, 1.00)); // MM-1454 museum-N2-art roof-baluster-14
  H(addCyl(M.marble, -288.00, 19.60, -124.00, 0.40, 1.00)); // MM-1455 museum-N2-art roof-baluster-15
  H(addCyl(M.marble, -285.00, 19.60, -124.00, 0.40, 1.00)); // MM-1456 museum-N2-art roof-baluster-16
  H(addCyl(M.marble, -282.00, 19.60, -124.00, 0.40, 1.00)); // MM-1457 museum-N2-art roof-baluster-17
  H(addCyl(M.marble, -279.00, 19.60, -124.00, 0.40, 1.00)); // MM-1458 museum-N2-art roof-baluster-18
  H(addCyl(M.marble, -276.00, 19.60, -124.00, 0.40, 1.00)); // MM-1459 museum-N2-art roof-baluster-19
  H(addCyl(M.marble, -273.00, 19.60, -124.00, 0.40, 1.00)); // MM-1460 museum-N2-art roof-baluster-20
  H(addCyl(M.marble, -270.00, 19.60, -124.00, 0.40, 1.00)); // MM-1461 museum-N2-art roof-baluster-21
  H(addBox(M.marbleDark, -300.00, 20.40, -124.00, 68.00, 0.35, 0.80)); // MM-1462 museum-N2-art roof-rail
  }
  addBox(M.steel, -338.00, 2.00, -87.00, 0.40, 4.00, 0.40); // MM-1463 museum-N2-art pylon-0 post
  addAABBCollider(-338, 2, -87, 0.4, 4, 0.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -338.00, 3.40, -87.00, 3.00, 1.60, 0.20); // MM-1464 museum-N2-art pylon-0 directory-panel
  H(addBox(M.neonGold, -338.00, 4.50, -87.00, 3.40, 0.30, 0.30)); // MM-1465 museum-N2-art pylon-0 header
  addBox(M.marbleDark, -338.00, 0.30, -87.00, 2.00, 0.60, 2.00); // MM-1466 museum-N2-art pylon-0 footing
  addAABBCollider(-338, 0.3, -87, 2, 0.6, 2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -338.00, 4.90, -87.00, 3.40, 0.35, 0.50); // MM-1467 museum-N2-art pylon-0 cap
  addAABBCollider(-338, 4.9, -87, 3.4, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -262.00, 2.00, -87.00, 0.40, 4.00, 0.40); // MM-1468 museum-N2-art pylon-1 post
  addAABBCollider(-262, 2, -87, 0.4, 4, 0.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -262.00, 3.40, -87.00, 3.00, 1.60, 0.20); // MM-1469 museum-N2-art pylon-1 directory-panel
  H(addBox(M.neonGold, -262.00, 4.50, -87.00, 3.40, 0.30, 0.30)); // MM-1470 museum-N2-art pylon-1 header
  addBox(M.marbleDark, -262.00, 0.30, -87.00, 2.00, 0.60, 2.00); // MM-1471 museum-N2-art pylon-1 footing
  addAABBCollider(-262, 0.3, -87, 2, 0.6, 2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -262.00, 4.90, -87.00, 3.40, 0.35, 0.50); // MM-1472 museum-N2-art pylon-1 cap
  addAABBCollider(-262, 4.9, -87, 3.4, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  stats.museums += 1; // MM museum-N2-art complete
  addBox(M.capitolPlaza, -150.00, 0.30, -102.00, 76.00, 0.45, 46.00); // MM-1473 museum-N3-airspace podium-step-0
  addAABBCollider(-150, 0.3, -102, 76, 0.45, 46, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.sidewalk, -150.00, 0.75, -102.00, 72.00, 0.45, 43.00); // MM-1474 museum-N3-airspace podium-step-1
  addAABBCollider(-150, 0.75, -102, 72, 0.45, 43, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.capitolPlaza, -150.00, 1.20, -102.00, 68.00, 0.45, 40.00); // MM-1475 museum-N3-airspace podium-step-2
  addAABBCollider(-150, 1.2, -102, 68, 0.45, 40, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.sidewalk, -150.00, 1.65, -102.00, 64.00, 0.45, 37.00); // MM-1476 museum-N3-airspace podium-step-3
  addAABBCollider(-150, 1.65, -102, 64, 0.45, 37, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -150.00, 9.00, -110.00, 64.00, 18.00, 30.00, 0, true, { kind: 'civic', vaultable: false }); // MM-1477 museum-N3-airspace main-mass
  addBox(M.marble, -150.00, 15.00, -130.00, 40.00, 12.00, 10.00); // MM-1478 museum-N3-airspace rear-annex
  addAABBCollider(-150, 15, -130, 40, 12, 10, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -150.00, 18.60, -110.00, 65.00, 1.20, 31.00); // MM-1479 museum-N3-airspace roof-slab
  addAABBCollider(-150, 18.6, -110, 65, 1.2, 31, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -181.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1480 museum-N3-airspace column-00 plinth
  addAABBCollider(-181.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -181.50, 7.60, -92.80, 1.50, 11.00); // MM-1481 museum-N3-airspace column-00 shaft
  addAABBCollider(-181.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -181.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1482 museum-N3-airspace column-00 necking
  addBox(M.marble, -181.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1483 museum-N3-airspace column-00 capital
  addAABBCollider(-181.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -174.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1484 museum-N3-airspace column-01 plinth
  addAABBCollider(-174.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -174.50, 7.60, -92.80, 1.50, 11.00); // MM-1485 museum-N3-airspace column-01 shaft
  addAABBCollider(-174.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -174.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1486 museum-N3-airspace column-01 necking
  addBox(M.marble, -174.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1487 museum-N3-airspace column-01 capital
  addAABBCollider(-174.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -167.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1488 museum-N3-airspace column-02 plinth
  addAABBCollider(-167.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -167.50, 7.60, -92.80, 1.50, 11.00); // MM-1489 museum-N3-airspace column-02 shaft
  addAABBCollider(-167.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -167.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1490 museum-N3-airspace column-02 necking
  addBox(M.marble, -167.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1491 museum-N3-airspace column-02 capital
  addAABBCollider(-167.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -160.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1492 museum-N3-airspace column-03 plinth
  addAABBCollider(-160.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -160.50, 7.60, -92.80, 1.50, 11.00); // MM-1493 museum-N3-airspace column-03 shaft
  addAABBCollider(-160.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -160.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1494 museum-N3-airspace column-03 necking
  addBox(M.marble, -160.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1495 museum-N3-airspace column-03 capital
  addAABBCollider(-160.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -153.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1496 museum-N3-airspace column-04 plinth
  addAABBCollider(-153.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -153.50, 7.60, -92.80, 1.50, 11.00); // MM-1497 museum-N3-airspace column-04 shaft
  addAABBCollider(-153.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -153.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1498 museum-N3-airspace column-04 necking
  addBox(M.marble, -153.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1499 museum-N3-airspace column-04 capital
  addAABBCollider(-153.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -146.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1500 museum-N3-airspace column-05 plinth
  addAABBCollider(-146.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -146.50, 7.60, -92.80, 1.50, 11.00); // MM-1501 museum-N3-airspace column-05 shaft
  addAABBCollider(-146.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -146.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1502 museum-N3-airspace column-05 necking
  addBox(M.marble, -146.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1503 museum-N3-airspace column-05 capital
  addAABBCollider(-146.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -139.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1504 museum-N3-airspace column-06 plinth
  addAABBCollider(-139.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -139.50, 7.60, -92.80, 1.50, 11.00); // MM-1505 museum-N3-airspace column-06 shaft
  addAABBCollider(-139.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -139.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1506 museum-N3-airspace column-06 necking
  addBox(M.marble, -139.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1507 museum-N3-airspace column-06 capital
  addAABBCollider(-139.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -132.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1508 museum-N3-airspace column-07 plinth
  addAABBCollider(-132.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -132.50, 7.60, -92.80, 1.50, 11.00); // MM-1509 museum-N3-airspace column-07 shaft
  addAABBCollider(-132.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -132.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1510 museum-N3-airspace column-07 necking
  addBox(M.marble, -132.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1511 museum-N3-airspace column-07 capital
  addAABBCollider(-132.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -125.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1512 museum-N3-airspace column-08 plinth
  addAABBCollider(-125.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -125.50, 7.60, -92.80, 1.50, 11.00); // MM-1513 museum-N3-airspace column-08 shaft
  addAABBCollider(-125.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -125.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1514 museum-N3-airspace column-08 necking
  addBox(M.marble, -125.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1515 museum-N3-airspace column-08 capital
  addAABBCollider(-125.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -118.50, 1.60, -92.80, 2.20, 1.40, 2.20); // MM-1516 museum-N3-airspace column-09 plinth
  addAABBCollider(-118.5, 1.6, -92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -118.50, 7.60, -92.80, 1.50, 11.00); // MM-1517 museum-N3-airspace column-09 shaft
  addAABBCollider(-118.5, 7.6, -92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -118.50, 13.40, -92.80, 2.00, 0.70, 2.00)); // MM-1518 museum-N3-airspace column-09 necking
  addBox(M.marble, -118.50, 14.40, -92.80, 2.60, 1.20, 2.60); // MM-1519 museum-N3-airspace column-09 capital
  addAABBCollider(-118.5, 14.4, -92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -150.00, 15.90, -92.80, 68.00, 1.80, 3.20); // MM-1520 museum-N3-airspace architrave
  addAABBCollider(-150, 15.9, -92.8, 68, 1.8, 3.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.holoPink, -150.00, 17.00, -91.10, 68.00, 0.60, 0.25)); // MM-1521 museum-N3-airspace frieze-gilt-band
  addBox(M.marbleDark, -150.00, 17.80, -92.80, 69.00, 0.90, 4.00); // MM-1522 museum-N3-airspace cornice-bed
  addAABBCollider(-150, 17.8, -92.8, 69, 0.9, 4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marble, -150.00, 18.60, -92.80, 70.00, 0.70, 4.60)); // MM-1523 museum-N3-airspace cornice-crown
  addBox(M.marble, -150.00, 19.60, -92.80, 60.00, 1.40, 3.60); // MM-1524 museum-N3-airspace pediment-course-0
  addAABBCollider(-150, 19.6, -92.8, 60, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -150.00, 21.10, -92.80, 48.00, 1.40, 3.60); // MM-1525 museum-N3-airspace pediment-course-1
  addAABBCollider(-150, 21.1, -92.8, 48, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -150.00, 22.60, -92.80, 36.00, 1.40, 3.60); // MM-1526 museum-N3-airspace pediment-course-2
  addAABBCollider(-150, 22.6, -92.8, 36, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -150.00, 24.10, -92.80, 24.00, 1.40, 3.60); // MM-1527 museum-N3-airspace pediment-course-3
  addAABBCollider(-150, 24.1, -92.8, 24, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -150.00, 25.60, -92.80, 12.00, 1.40, 3.60); // MM-1528 museum-N3-airspace pediment-course-4
  addAABBCollider(-150, 25.6, -92.8, 12, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.holoPink, -150.00, 22.00, -90.90, 10.00, 2.20, 0.30)); // MM-1529 museum-N3-airspace tympanum-emblem
  addBox(M.glassDark, -178.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1530 museum-N3-airspace window-bay-0 glazing
  H(addBox(M.steel, -178.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1531 museum-N3-airspace window-bay-0 mullion-V
  H(addBox(M.steel, -178.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1532 museum-N3-airspace window-bay-0 transom-H
  addBox(M.marbleDark, -178.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1533 museum-N3-airspace window-bay-0 sill
  addAABBCollider(-178, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -178.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1534 museum-N3-airspace window-bay-0 lintel
  addAABBCollider(-178, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -170.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1535 museum-N3-airspace window-bay-1 glazing
  H(addBox(M.steel, -170.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1536 museum-N3-airspace window-bay-1 mullion-V
  H(addBox(M.steel, -170.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1537 museum-N3-airspace window-bay-1 transom-H
  addBox(M.marbleDark, -170.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1538 museum-N3-airspace window-bay-1 sill
  addAABBCollider(-170, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -170.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1539 museum-N3-airspace window-bay-1 lintel
  addAABBCollider(-170, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -162.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1540 museum-N3-airspace window-bay-2 glazing
  H(addBox(M.steel, -162.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1541 museum-N3-airspace window-bay-2 mullion-V
  H(addBox(M.steel, -162.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1542 museum-N3-airspace window-bay-2 transom-H
  addBox(M.marbleDark, -162.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1543 museum-N3-airspace window-bay-2 sill
  addAABBCollider(-162, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -162.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1544 museum-N3-airspace window-bay-2 lintel
  addAABBCollider(-162, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -154.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1545 museum-N3-airspace window-bay-3 glazing
  H(addBox(M.steel, -154.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1546 museum-N3-airspace window-bay-3 mullion-V
  H(addBox(M.steel, -154.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1547 museum-N3-airspace window-bay-3 transom-H
  addBox(M.marbleDark, -154.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1548 museum-N3-airspace window-bay-3 sill
  addAABBCollider(-154, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -154.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1549 museum-N3-airspace window-bay-3 lintel
  addAABBCollider(-154, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -146.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1550 museum-N3-airspace window-bay-4 glazing
  H(addBox(M.steel, -146.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1551 museum-N3-airspace window-bay-4 mullion-V
  H(addBox(M.steel, -146.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1552 museum-N3-airspace window-bay-4 transom-H
  addBox(M.marbleDark, -146.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1553 museum-N3-airspace window-bay-4 sill
  addAABBCollider(-146, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -146.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1554 museum-N3-airspace window-bay-4 lintel
  addAABBCollider(-146, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -138.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1555 museum-N3-airspace window-bay-5 glazing
  H(addBox(M.steel, -138.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1556 museum-N3-airspace window-bay-5 mullion-V
  H(addBox(M.steel, -138.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1557 museum-N3-airspace window-bay-5 transom-H
  addBox(M.marbleDark, -138.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1558 museum-N3-airspace window-bay-5 sill
  addAABBCollider(-138, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -138.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1559 museum-N3-airspace window-bay-5 lintel
  addAABBCollider(-138, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -130.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1560 museum-N3-airspace window-bay-6 glazing
  H(addBox(M.steel, -130.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1561 museum-N3-airspace window-bay-6 mullion-V
  H(addBox(M.steel, -130.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1562 museum-N3-airspace window-bay-6 transom-H
  addBox(M.marbleDark, -130.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1563 museum-N3-airspace window-bay-6 sill
  addAABBCollider(-130, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -130.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1564 museum-N3-airspace window-bay-6 lintel
  addAABBCollider(-130, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -122.00, 8.00, -94.60, 4.40, 6.00, 0.40); // MM-1565 museum-N3-airspace window-bay-7 glazing
  H(addBox(M.steel, -122.00, 8.00, -94.30, 0.25, 6.00, 0.25)); // MM-1566 museum-N3-airspace window-bay-7 mullion-V
  H(addBox(M.steel, -122.00, 8.00, -94.30, 4.40, 0.25, 0.25)); // MM-1567 museum-N3-airspace window-bay-7 transom-H
  addBox(M.marbleDark, -122.00, 4.70, -94.40, 5.00, 0.50, 0.80); // MM-1568 museum-N3-airspace window-bay-7 sill
  addAABBCollider(-122, 4.7, -94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -122.00, 11.30, -94.40, 5.00, 0.60, 0.80); // MM-1569 museum-N3-airspace window-bay-7 lintel
  addAABBCollider(-122, 11.3, -94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -153.40, 4.00, -93.80, 1.60, 8.00, 2.40); // MM-1570 museum-N3-airspace portal-jamb-L
  addAABBCollider(-153.4, 4, -93.8, 1.6, 8, 2.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -146.60, 4.00, -93.80, 1.60, 8.00, 2.40); // MM-1571 museum-N3-airspace portal-jamb-R
  addAABBCollider(-146.6, 4, -93.8, 1.6, 8, 2.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -150.00, 8.60, -93.80, 8.40, 1.40, 2.40); // MM-1572 museum-N3-airspace portal-lintel
  addAABBCollider(-150, 8.6, -93.8, 8.4, 1.4, 2.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -150.00, 3.60, -95.20, 5.20, 7.20, 0.50); // MM-1573 museum-N3-airspace portal-door-recess
  addBox(M.sidewalk, -150.00, 0.60, -90.40, 12.00, 0.50, 4.00); // MM-1574 museum-N3-airspace portal-stoop
  addAABBCollider(-150, 0.6, -90.4, 12, 0.5, 4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -192.00, 5.00, -110.00, 16.00, 10.00, 24.00); // MM-1575 museum-N3-airspace wing-W
  addAABBCollider(-192, 5, -110, 16, 10, 24, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -192.00, 10.40, -110.00, 17.00, 0.90, 25.00); // MM-1576 museum-N3-airspace wing-W-cornice
  addAABBCollider(-192, 10.4, -110, 17, 0.9, 25, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -200.20, 5.00, -118.00, 0.40, 4.00, 3.00); // MM-1577 museum-N3-airspace wing-W-win-0
  H(addBox(M.steel, -200.50, 5.00, -118.00, 0.20, 4.00, 0.25)); // MM-1578 museum-N3-airspace wing-W-win-0-bar
  addBox(M.glassDark, -200.20, 5.00, -110.00, 0.40, 4.00, 3.00); // MM-1579 museum-N3-airspace wing-W-win-1
  H(addBox(M.steel, -200.50, 5.00, -110.00, 0.20, 4.00, 0.25)); // MM-1580 museum-N3-airspace wing-W-win-1-bar
  addBox(M.glassDark, -200.20, 5.00, -102.00, 0.40, 4.00, 3.00); // MM-1581 museum-N3-airspace wing-W-win-2
  H(addBox(M.steel, -200.50, 5.00, -102.00, 0.20, 4.00, 0.25)); // MM-1582 museum-N3-airspace wing-W-win-2-bar
  addBox(M.marble, -108.00, 5.00, -110.00, 16.00, 10.00, 24.00); // MM-1583 museum-N3-airspace wing-E
  addAABBCollider(-108, 5, -110, 16, 10, 24, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -108.00, 10.40, -110.00, 17.00, 0.90, 25.00); // MM-1584 museum-N3-airspace wing-E-cornice
  addAABBCollider(-108, 10.4, -110, 17, 0.9, 25, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -99.80, 5.00, -118.00, 0.40, 4.00, 3.00); // MM-1585 museum-N3-airspace wing-E-win-0
  H(addBox(M.steel, -99.50, 5.00, -118.00, 0.20, 4.00, 0.25)); // MM-1586 museum-N3-airspace wing-E-win-0-bar
  addBox(M.glassDark, -99.80, 5.00, -110.00, 0.40, 4.00, 3.00); // MM-1587 museum-N3-airspace wing-E-win-1
  H(addBox(M.steel, -99.50, 5.00, -110.00, 0.20, 4.00, 0.25)); // MM-1588 museum-N3-airspace wing-E-win-1-bar
  addBox(M.glassDark, -99.80, 5.00, -102.00, 0.40, 4.00, 3.00); // MM-1589 museum-N3-airspace wing-E-win-2
  H(addBox(M.steel, -99.50, 5.00, -102.00, 0.20, 4.00, 0.25)); // MM-1590 museum-N3-airspace wing-E-win-2-bar
  if (BD >= 2) {
  H(addCyl(M.marble, -183.00, 19.60, -124.00, 0.40, 1.00)); // MM-1591 museum-N3-airspace roof-baluster-00
  H(addCyl(M.marble, -180.00, 19.60, -124.00, 0.40, 1.00)); // MM-1592 museum-N3-airspace roof-baluster-01
  H(addCyl(M.marble, -177.00, 19.60, -124.00, 0.40, 1.00)); // MM-1593 museum-N3-airspace roof-baluster-02
  H(addCyl(M.marble, -174.00, 19.60, -124.00, 0.40, 1.00)); // MM-1594 museum-N3-airspace roof-baluster-03
  H(addCyl(M.marble, -171.00, 19.60, -124.00, 0.40, 1.00)); // MM-1595 museum-N3-airspace roof-baluster-04
  H(addCyl(M.marble, -168.00, 19.60, -124.00, 0.40, 1.00)); // MM-1596 museum-N3-airspace roof-baluster-05
  H(addCyl(M.marble, -165.00, 19.60, -124.00, 0.40, 1.00)); // MM-1597 museum-N3-airspace roof-baluster-06
  H(addCyl(M.marble, -162.00, 19.60, -124.00, 0.40, 1.00)); // MM-1598 museum-N3-airspace roof-baluster-07
  H(addCyl(M.marble, -159.00, 19.60, -124.00, 0.40, 1.00)); // MM-1599 museum-N3-airspace roof-baluster-08
  H(addCyl(M.marble, -156.00, 19.60, -124.00, 0.40, 1.00)); // MM-1600 museum-N3-airspace roof-baluster-09
  H(addCyl(M.marble, -153.00, 19.60, -124.00, 0.40, 1.00)); // MM-1601 museum-N3-airspace roof-baluster-10
  H(addCyl(M.marble, -150.00, 19.60, -124.00, 0.40, 1.00)); // MM-1602 museum-N3-airspace roof-baluster-11
  H(addCyl(M.marble, -147.00, 19.60, -124.00, 0.40, 1.00)); // MM-1603 museum-N3-airspace roof-baluster-12
  H(addCyl(M.marble, -144.00, 19.60, -124.00, 0.40, 1.00)); // MM-1604 museum-N3-airspace roof-baluster-13
  H(addCyl(M.marble, -141.00, 19.60, -124.00, 0.40, 1.00)); // MM-1605 museum-N3-airspace roof-baluster-14
  H(addCyl(M.marble, -138.00, 19.60, -124.00, 0.40, 1.00)); // MM-1606 museum-N3-airspace roof-baluster-15
  H(addCyl(M.marble, -135.00, 19.60, -124.00, 0.40, 1.00)); // MM-1607 museum-N3-airspace roof-baluster-16
  H(addCyl(M.marble, -132.00, 19.60, -124.00, 0.40, 1.00)); // MM-1608 museum-N3-airspace roof-baluster-17
  H(addCyl(M.marble, -129.00, 19.60, -124.00, 0.40, 1.00)); // MM-1609 museum-N3-airspace roof-baluster-18
  H(addCyl(M.marble, -126.00, 19.60, -124.00, 0.40, 1.00)); // MM-1610 museum-N3-airspace roof-baluster-19
  H(addCyl(M.marble, -123.00, 19.60, -124.00, 0.40, 1.00)); // MM-1611 museum-N3-airspace roof-baluster-20
  H(addCyl(M.marble, -120.00, 19.60, -124.00, 0.40, 1.00)); // MM-1612 museum-N3-airspace roof-baluster-21
  H(addBox(M.marbleDark, -150.00, 20.40, -124.00, 68.00, 0.35, 0.80)); // MM-1613 museum-N3-airspace roof-rail
  }
  addBox(M.steel, -188.00, 2.00, -87.00, 0.40, 4.00, 0.40); // MM-1614 museum-N3-airspace pylon-0 post
  addAABBCollider(-188, 2, -87, 0.4, 4, 0.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -188.00, 3.40, -87.00, 3.00, 1.60, 0.20); // MM-1615 museum-N3-airspace pylon-0 directory-panel
  H(addBox(M.holoPink, -188.00, 4.50, -87.00, 3.40, 0.30, 0.30)); // MM-1616 museum-N3-airspace pylon-0 header
  addBox(M.marbleDark, -188.00, 0.30, -87.00, 2.00, 0.60, 2.00); // MM-1617 museum-N3-airspace pylon-0 footing
  addAABBCollider(-188, 0.3, -87, 2, 0.6, 2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -188.00, 4.90, -87.00, 3.40, 0.35, 0.50); // MM-1618 museum-N3-airspace pylon-0 cap
  addAABBCollider(-188, 4.9, -87, 3.4, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -112.00, 2.00, -87.00, 0.40, 4.00, 0.40); // MM-1619 museum-N3-airspace pylon-1 post
  addAABBCollider(-112, 2, -87, 0.4, 4, 0.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -112.00, 3.40, -87.00, 3.00, 1.60, 0.20); // MM-1620 museum-N3-airspace pylon-1 directory-panel
  H(addBox(M.holoPink, -112.00, 4.50, -87.00, 3.40, 0.30, 0.30)); // MM-1621 museum-N3-airspace pylon-1 header
  addBox(M.marbleDark, -112.00, 0.30, -87.00, 2.00, 0.60, 2.00); // MM-1622 museum-N3-airspace pylon-1 footing
  addAABBCollider(-112, 0.3, -87, 2, 0.6, 2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -112.00, 4.90, -87.00, 3.40, 0.35, 0.50); // MM-1623 museum-N3-airspace pylon-1 cap
  addAABBCollider(-112, 4.9, -87, 3.4, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  stats.museums += 1; // MM museum-N3-airspace complete
  addBox(M.capitolPlaza, -450.00, 0.30, 102.00, 76.00, 0.45, 46.00); // MM-1624 museum-S1-natural podium-step-0
  addAABBCollider(-450, 0.3, 102, 76, 0.45, 46, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.sidewalk, -450.00, 0.75, 102.00, 72.00, 0.45, 43.00); // MM-1625 museum-S1-natural podium-step-1
  addAABBCollider(-450, 0.75, 102, 72, 0.45, 43, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.capitolPlaza, -450.00, 1.20, 102.00, 68.00, 0.45, 40.00); // MM-1626 museum-S1-natural podium-step-2
  addAABBCollider(-450, 1.2, 102, 68, 0.45, 40, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.sidewalk, -450.00, 1.65, 102.00, 64.00, 0.45, 37.00); // MM-1627 museum-S1-natural podium-step-3
  addAABBCollider(-450, 1.65, 102, 64, 0.45, 37, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.concrete, -450.00, 9.00, 110.00, 64.00, 18.00, 30.00, 0, true, { kind: 'civic', vaultable: false }); // MM-1628 museum-S1-natural main-mass
  addBox(M.concrete, -450.00, 15.00, 130.00, 40.00, 12.00, 10.00); // MM-1629 museum-S1-natural rear-annex
  addAABBCollider(-450, 15, 130, 40, 12, 10, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -450.00, 18.60, 110.00, 65.00, 1.20, 31.00); // MM-1630 museum-S1-natural roof-slab
  addAABBCollider(-450, 18.6, 110, 65, 1.2, 31, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -481.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1631 museum-S1-natural column-00 plinth
  addAABBCollider(-481.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -481.50, 7.60, 92.80, 1.50, 11.00); // MM-1632 museum-S1-natural column-00 shaft
  addAABBCollider(-481.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -481.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1633 museum-S1-natural column-00 necking
  addBox(M.marble, -481.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1634 museum-S1-natural column-00 capital
  addAABBCollider(-481.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -474.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1635 museum-S1-natural column-01 plinth
  addAABBCollider(-474.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -474.50, 7.60, 92.80, 1.50, 11.00); // MM-1636 museum-S1-natural column-01 shaft
  addAABBCollider(-474.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -474.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1637 museum-S1-natural column-01 necking
  addBox(M.marble, -474.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1638 museum-S1-natural column-01 capital
  addAABBCollider(-474.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -467.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1639 museum-S1-natural column-02 plinth
  addAABBCollider(-467.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -467.50, 7.60, 92.80, 1.50, 11.00); // MM-1640 museum-S1-natural column-02 shaft
  addAABBCollider(-467.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -467.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1641 museum-S1-natural column-02 necking
  addBox(M.marble, -467.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1642 museum-S1-natural column-02 capital
  addAABBCollider(-467.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -460.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1643 museum-S1-natural column-03 plinth
  addAABBCollider(-460.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -460.50, 7.60, 92.80, 1.50, 11.00); // MM-1644 museum-S1-natural column-03 shaft
  addAABBCollider(-460.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -460.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1645 museum-S1-natural column-03 necking
  addBox(M.marble, -460.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1646 museum-S1-natural column-03 capital
  addAABBCollider(-460.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -453.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1647 museum-S1-natural column-04 plinth
  addAABBCollider(-453.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -453.50, 7.60, 92.80, 1.50, 11.00); // MM-1648 museum-S1-natural column-04 shaft
  addAABBCollider(-453.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -453.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1649 museum-S1-natural column-04 necking
  addBox(M.marble, -453.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1650 museum-S1-natural column-04 capital
  addAABBCollider(-453.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -446.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1651 museum-S1-natural column-05 plinth
  addAABBCollider(-446.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -446.50, 7.60, 92.80, 1.50, 11.00); // MM-1652 museum-S1-natural column-05 shaft
  addAABBCollider(-446.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -446.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1653 museum-S1-natural column-05 necking
  addBox(M.marble, -446.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1654 museum-S1-natural column-05 capital
  addAABBCollider(-446.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -439.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1655 museum-S1-natural column-06 plinth
  addAABBCollider(-439.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -439.50, 7.60, 92.80, 1.50, 11.00); // MM-1656 museum-S1-natural column-06 shaft
  addAABBCollider(-439.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -439.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1657 museum-S1-natural column-06 necking
  addBox(M.marble, -439.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1658 museum-S1-natural column-06 capital
  addAABBCollider(-439.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -432.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1659 museum-S1-natural column-07 plinth
  addAABBCollider(-432.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -432.50, 7.60, 92.80, 1.50, 11.00); // MM-1660 museum-S1-natural column-07 shaft
  addAABBCollider(-432.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -432.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1661 museum-S1-natural column-07 necking
  addBox(M.marble, -432.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1662 museum-S1-natural column-07 capital
  addAABBCollider(-432.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -425.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1663 museum-S1-natural column-08 plinth
  addAABBCollider(-425.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -425.50, 7.60, 92.80, 1.50, 11.00); // MM-1664 museum-S1-natural column-08 shaft
  addAABBCollider(-425.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -425.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1665 museum-S1-natural column-08 necking
  addBox(M.marble, -425.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1666 museum-S1-natural column-08 capital
  addAABBCollider(-425.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -418.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1667 museum-S1-natural column-09 plinth
  addAABBCollider(-418.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -418.50, 7.60, 92.80, 1.50, 11.00); // MM-1668 museum-S1-natural column-09 shaft
  addAABBCollider(-418.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -418.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1669 museum-S1-natural column-09 necking
  addBox(M.marble, -418.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1670 museum-S1-natural column-09 capital
  addAABBCollider(-418.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -450.00, 15.90, 92.80, 68.00, 1.80, 3.20); // MM-1671 museum-S1-natural architrave
  addAABBCollider(-450, 15.9, 92.8, 68, 1.8, 3.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.neonGreen, -450.00, 17.00, 91.10, 68.00, 0.60, 0.25)); // MM-1672 museum-S1-natural frieze-gilt-band
  addBox(M.marbleDark, -450.00, 17.80, 92.80, 69.00, 0.90, 4.00); // MM-1673 museum-S1-natural cornice-bed
  addAABBCollider(-450, 17.8, 92.8, 69, 0.9, 4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marble, -450.00, 18.60, 92.80, 70.00, 0.70, 4.60)); // MM-1674 museum-S1-natural cornice-crown
  addBox(M.marble, -450.00, 19.60, 92.80, 60.00, 1.40, 3.60); // MM-1675 museum-S1-natural pediment-course-0
  addAABBCollider(-450, 19.6, 92.8, 60, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -450.00, 21.10, 92.80, 48.00, 1.40, 3.60); // MM-1676 museum-S1-natural pediment-course-1
  addAABBCollider(-450, 21.1, 92.8, 48, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -450.00, 22.60, 92.80, 36.00, 1.40, 3.60); // MM-1677 museum-S1-natural pediment-course-2
  addAABBCollider(-450, 22.6, 92.8, 36, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -450.00, 24.10, 92.80, 24.00, 1.40, 3.60); // MM-1678 museum-S1-natural pediment-course-3
  addAABBCollider(-450, 24.1, 92.8, 24, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -450.00, 25.60, 92.80, 12.00, 1.40, 3.60); // MM-1679 museum-S1-natural pediment-course-4
  addAABBCollider(-450, 25.6, 92.8, 12, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.neonGreen, -450.00, 22.00, 90.90, 10.00, 2.20, 0.30)); // MM-1680 museum-S1-natural tympanum-emblem
  addBox(M.glassDark, -478.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1681 museum-S1-natural window-bay-0 glazing
  H(addBox(M.steel, -478.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1682 museum-S1-natural window-bay-0 mullion-V
  H(addBox(M.steel, -478.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-1683 museum-S1-natural window-bay-0 transom-H
  addBox(M.marbleDark, -478.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-1684 museum-S1-natural window-bay-0 sill
  addAABBCollider(-478, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -478.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-1685 museum-S1-natural window-bay-0 lintel
  addAABBCollider(-478, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -470.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1686 museum-S1-natural window-bay-1 glazing
  H(addBox(M.steel, -470.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1687 museum-S1-natural window-bay-1 mullion-V
  H(addBox(M.steel, -470.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-1688 museum-S1-natural window-bay-1 transom-H
  addBox(M.marbleDark, -470.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-1689 museum-S1-natural window-bay-1 sill
  addAABBCollider(-470, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -470.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-1690 museum-S1-natural window-bay-1 lintel
  addAABBCollider(-470, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -462.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1691 museum-S1-natural window-bay-2 glazing
  H(addBox(M.steel, -462.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1692 museum-S1-natural window-bay-2 mullion-V
  H(addBox(M.steel, -462.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-1693 museum-S1-natural window-bay-2 transom-H
  addBox(M.marbleDark, -462.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-1694 museum-S1-natural window-bay-2 sill
  addAABBCollider(-462, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -462.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-1695 museum-S1-natural window-bay-2 lintel
  addAABBCollider(-462, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -454.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1696 museum-S1-natural window-bay-3 glazing
  H(addBox(M.steel, -454.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1697 museum-S1-natural window-bay-3 mullion-V
  H(addBox(M.steel, -454.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-1698 museum-S1-natural window-bay-3 transom-H
  addBox(M.marbleDark, -454.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-1699 museum-S1-natural window-bay-3 sill
  addAABBCollider(-454, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -454.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-1700 museum-S1-natural window-bay-3 lintel
  addAABBCollider(-454, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -446.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1701 museum-S1-natural window-bay-4 glazing
  H(addBox(M.steel, -446.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1702 museum-S1-natural window-bay-4 mullion-V
  H(addBox(M.steel, -446.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-1703 museum-S1-natural window-bay-4 transom-H
  addBox(M.marbleDark, -446.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-1704 museum-S1-natural window-bay-4 sill
  addAABBCollider(-446, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -446.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-1705 museum-S1-natural window-bay-4 lintel
  addAABBCollider(-446, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -438.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1706 museum-S1-natural window-bay-5 glazing
  H(addBox(M.steel, -438.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1707 museum-S1-natural window-bay-5 mullion-V
  H(addBox(M.steel, -438.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-1708 museum-S1-natural window-bay-5 transom-H
  addBox(M.marbleDark, -438.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-1709 museum-S1-natural window-bay-5 sill
  addAABBCollider(-438, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -438.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-1710 museum-S1-natural window-bay-5 lintel
  addAABBCollider(-438, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -430.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1711 museum-S1-natural window-bay-6 glazing
  H(addBox(M.steel, -430.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1712 museum-S1-natural window-bay-6 mullion-V
  H(addBox(M.steel, -430.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-1713 museum-S1-natural window-bay-6 transom-H
  addBox(M.marbleDark, -430.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-1714 museum-S1-natural window-bay-6 sill
  addAABBCollider(-430, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -430.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-1715 museum-S1-natural window-bay-6 lintel
  addAABBCollider(-430, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -422.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1716 museum-S1-natural window-bay-7 glazing
  H(addBox(M.steel, -422.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1717 museum-S1-natural window-bay-7 mullion-V
  H(addBox(M.steel, -422.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-1718 museum-S1-natural window-bay-7 transom-H
  addBox(M.marbleDark, -422.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-1719 museum-S1-natural window-bay-7 sill
  addAABBCollider(-422, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -422.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-1720 museum-S1-natural window-bay-7 lintel
  addAABBCollider(-422, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -453.40, 4.00, 93.80, 1.60, 8.00, 2.40); // MM-1721 museum-S1-natural portal-jamb-L
  addAABBCollider(-453.4, 4, 93.8, 1.6, 8, 2.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -446.60, 4.00, 93.80, 1.60, 8.00, 2.40); // MM-1722 museum-S1-natural portal-jamb-R
  addAABBCollider(-446.6, 4, 93.8, 1.6, 8, 2.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -450.00, 8.60, 93.80, 8.40, 1.40, 2.40); // MM-1723 museum-S1-natural portal-lintel
  addAABBCollider(-450, 8.6, 93.8, 8.4, 1.4, 2.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -450.00, 3.60, 95.20, 5.20, 7.20, 0.50); // MM-1724 museum-S1-natural portal-door-recess
  addBox(M.sidewalk, -450.00, 0.60, 90.40, 12.00, 0.50, 4.00); // MM-1725 museum-S1-natural portal-stoop
  addAABBCollider(-450, 0.6, 90.4, 12, 0.5, 4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.concrete, -492.00, 5.00, 110.00, 16.00, 10.00, 24.00); // MM-1726 museum-S1-natural wing-W
  addAABBCollider(-492, 5, 110, 16, 10, 24, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -492.00, 10.40, 110.00, 17.00, 0.90, 25.00); // MM-1727 museum-S1-natural wing-W-cornice
  addAABBCollider(-492, 10.4, 110, 17, 0.9, 25, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -500.20, 5.00, 102.00, 0.40, 4.00, 3.00); // MM-1728 museum-S1-natural wing-W-win-0
  H(addBox(M.steel, -500.50, 5.00, 102.00, 0.20, 4.00, 0.25)); // MM-1729 museum-S1-natural wing-W-win-0-bar
  addBox(M.glassDark, -500.20, 5.00, 110.00, 0.40, 4.00, 3.00); // MM-1730 museum-S1-natural wing-W-win-1
  H(addBox(M.steel, -500.50, 5.00, 110.00, 0.20, 4.00, 0.25)); // MM-1731 museum-S1-natural wing-W-win-1-bar
  addBox(M.glassDark, -500.20, 5.00, 118.00, 0.40, 4.00, 3.00); // MM-1732 museum-S1-natural wing-W-win-2
  H(addBox(M.steel, -500.50, 5.00, 118.00, 0.20, 4.00, 0.25)); // MM-1733 museum-S1-natural wing-W-win-2-bar
  addBox(M.concrete, -408.00, 5.00, 110.00, 16.00, 10.00, 24.00); // MM-1734 museum-S1-natural wing-E
  addAABBCollider(-408, 5, 110, 16, 10, 24, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -408.00, 10.40, 110.00, 17.00, 0.90, 25.00); // MM-1735 museum-S1-natural wing-E-cornice
  addAABBCollider(-408, 10.4, 110, 17, 0.9, 25, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -399.80, 5.00, 102.00, 0.40, 4.00, 3.00); // MM-1736 museum-S1-natural wing-E-win-0
  H(addBox(M.steel, -399.50, 5.00, 102.00, 0.20, 4.00, 0.25)); // MM-1737 museum-S1-natural wing-E-win-0-bar
  addBox(M.glassDark, -399.80, 5.00, 110.00, 0.40, 4.00, 3.00); // MM-1738 museum-S1-natural wing-E-win-1
  H(addBox(M.steel, -399.50, 5.00, 110.00, 0.20, 4.00, 0.25)); // MM-1739 museum-S1-natural wing-E-win-1-bar
  addBox(M.glassDark, -399.80, 5.00, 118.00, 0.40, 4.00, 3.00); // MM-1740 museum-S1-natural wing-E-win-2
  H(addBox(M.steel, -399.50, 5.00, 118.00, 0.20, 4.00, 0.25)); // MM-1741 museum-S1-natural wing-E-win-2-bar
  if (BD >= 2) {
  H(addCyl(M.marble, -483.00, 19.60, 124.00, 0.40, 1.00)); // MM-1742 museum-S1-natural roof-baluster-00
  H(addCyl(M.marble, -480.00, 19.60, 124.00, 0.40, 1.00)); // MM-1743 museum-S1-natural roof-baluster-01
  H(addCyl(M.marble, -477.00, 19.60, 124.00, 0.40, 1.00)); // MM-1744 museum-S1-natural roof-baluster-02
  H(addCyl(M.marble, -474.00, 19.60, 124.00, 0.40, 1.00)); // MM-1745 museum-S1-natural roof-baluster-03
  H(addCyl(M.marble, -471.00, 19.60, 124.00, 0.40, 1.00)); // MM-1746 museum-S1-natural roof-baluster-04
  H(addCyl(M.marble, -468.00, 19.60, 124.00, 0.40, 1.00)); // MM-1747 museum-S1-natural roof-baluster-05
  H(addCyl(M.marble, -465.00, 19.60, 124.00, 0.40, 1.00)); // MM-1748 museum-S1-natural roof-baluster-06
  H(addCyl(M.marble, -462.00, 19.60, 124.00, 0.40, 1.00)); // MM-1749 museum-S1-natural roof-baluster-07
  H(addCyl(M.marble, -459.00, 19.60, 124.00, 0.40, 1.00)); // MM-1750 museum-S1-natural roof-baluster-08
  H(addCyl(M.marble, -456.00, 19.60, 124.00, 0.40, 1.00)); // MM-1751 museum-S1-natural roof-baluster-09
  H(addCyl(M.marble, -453.00, 19.60, 124.00, 0.40, 1.00)); // MM-1752 museum-S1-natural roof-baluster-10
  H(addCyl(M.marble, -450.00, 19.60, 124.00, 0.40, 1.00)); // MM-1753 museum-S1-natural roof-baluster-11
  H(addCyl(M.marble, -447.00, 19.60, 124.00, 0.40, 1.00)); // MM-1754 museum-S1-natural roof-baluster-12
  H(addCyl(M.marble, -444.00, 19.60, 124.00, 0.40, 1.00)); // MM-1755 museum-S1-natural roof-baluster-13
  H(addCyl(M.marble, -441.00, 19.60, 124.00, 0.40, 1.00)); // MM-1756 museum-S1-natural roof-baluster-14
  H(addCyl(M.marble, -438.00, 19.60, 124.00, 0.40, 1.00)); // MM-1757 museum-S1-natural roof-baluster-15
  H(addCyl(M.marble, -435.00, 19.60, 124.00, 0.40, 1.00)); // MM-1758 museum-S1-natural roof-baluster-16
  H(addCyl(M.marble, -432.00, 19.60, 124.00, 0.40, 1.00)); // MM-1759 museum-S1-natural roof-baluster-17
  H(addCyl(M.marble, -429.00, 19.60, 124.00, 0.40, 1.00)); // MM-1760 museum-S1-natural roof-baluster-18
  H(addCyl(M.marble, -426.00, 19.60, 124.00, 0.40, 1.00)); // MM-1761 museum-S1-natural roof-baluster-19
  H(addCyl(M.marble, -423.00, 19.60, 124.00, 0.40, 1.00)); // MM-1762 museum-S1-natural roof-baluster-20
  H(addCyl(M.marble, -420.00, 19.60, 124.00, 0.40, 1.00)); // MM-1763 museum-S1-natural roof-baluster-21
  H(addBox(M.marbleDark, -450.00, 20.40, 124.00, 68.00, 0.35, 0.80)); // MM-1764 museum-S1-natural roof-rail
  }
  addBox(M.steel, -488.00, 2.00, 87.00, 0.40, 4.00, 0.40); // MM-1765 museum-S1-natural pylon-0 post
  addAABBCollider(-488, 2, 87, 0.4, 4, 0.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -488.00, 3.40, 87.00, 3.00, 1.60, 0.20); // MM-1766 museum-S1-natural pylon-0 directory-panel
  H(addBox(M.neonGreen, -488.00, 4.50, 87.00, 3.40, 0.30, 0.30)); // MM-1767 museum-S1-natural pylon-0 header
  addBox(M.marbleDark, -488.00, 0.30, 87.00, 2.00, 0.60, 2.00); // MM-1768 museum-S1-natural pylon-0 footing
  addAABBCollider(-488, 0.3, 87, 2, 0.6, 2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -488.00, 4.90, 87.00, 3.40, 0.35, 0.50); // MM-1769 museum-S1-natural pylon-0 cap
  addAABBCollider(-488, 4.9, 87, 3.4, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -412.00, 2.00, 87.00, 0.40, 4.00, 0.40); // MM-1770 museum-S1-natural pylon-1 post
  addAABBCollider(-412, 2, 87, 0.4, 4, 0.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -412.00, 3.40, 87.00, 3.00, 1.60, 0.20); // MM-1771 museum-S1-natural pylon-1 directory-panel
  H(addBox(M.neonGreen, -412.00, 4.50, 87.00, 3.40, 0.30, 0.30)); // MM-1772 museum-S1-natural pylon-1 header
  addBox(M.marbleDark, -412.00, 0.30, 87.00, 2.00, 0.60, 2.00); // MM-1773 museum-S1-natural pylon-1 footing
  addAABBCollider(-412, 0.3, 87, 2, 0.6, 2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -412.00, 4.90, 87.00, 3.40, 0.35, 0.50); // MM-1774 museum-S1-natural pylon-1 cap
  addAABBCollider(-412, 4.9, 87, 3.4, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  stats.museums += 1; // MM museum-S1-natural complete
  addBox(M.capitolPlaza, -300.00, 0.30, 102.00, 76.00, 0.45, 46.00); // MM-1775 museum-S2-archive podium-step-0
  addAABBCollider(-300, 0.3, 102, 76, 0.45, 46, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.sidewalk, -300.00, 0.75, 102.00, 72.00, 0.45, 43.00); // MM-1776 museum-S2-archive podium-step-1
  addAABBCollider(-300, 0.75, 102, 72, 0.45, 43, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.capitolPlaza, -300.00, 1.20, 102.00, 68.00, 0.45, 40.00); // MM-1777 museum-S2-archive podium-step-2
  addAABBCollider(-300, 1.2, 102, 68, 0.45, 40, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.sidewalk, -300.00, 1.65, 102.00, 64.00, 0.45, 37.00); // MM-1778 museum-S2-archive podium-step-3
  addAABBCollider(-300, 1.65, 102, 64, 0.45, 37, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -300.00, 9.00, 110.00, 64.00, 18.00, 30.00, 0, true, { kind: 'civic', vaultable: false }); // MM-1779 museum-S2-archive main-mass
  addBox(M.marble, -300.00, 15.00, 130.00, 40.00, 12.00, 10.00); // MM-1780 museum-S2-archive rear-annex
  addAABBCollider(-300, 15, 130, 40, 12, 10, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -300.00, 18.60, 110.00, 65.00, 1.20, 31.00); // MM-1781 museum-S2-archive roof-slab
  addAABBCollider(-300, 18.6, 110, 65, 1.2, 31, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -331.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1782 museum-S2-archive column-00 plinth
  addAABBCollider(-331.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -331.50, 7.60, 92.80, 1.50, 11.00); // MM-1783 museum-S2-archive column-00 shaft
  addAABBCollider(-331.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -331.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1784 museum-S2-archive column-00 necking
  addBox(M.marble, -331.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1785 museum-S2-archive column-00 capital
  addAABBCollider(-331.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -324.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1786 museum-S2-archive column-01 plinth
  addAABBCollider(-324.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -324.50, 7.60, 92.80, 1.50, 11.00); // MM-1787 museum-S2-archive column-01 shaft
  addAABBCollider(-324.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -324.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1788 museum-S2-archive column-01 necking
  addBox(M.marble, -324.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1789 museum-S2-archive column-01 capital
  addAABBCollider(-324.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -317.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1790 museum-S2-archive column-02 plinth
  addAABBCollider(-317.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -317.50, 7.60, 92.80, 1.50, 11.00); // MM-1791 museum-S2-archive column-02 shaft
  addAABBCollider(-317.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -317.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1792 museum-S2-archive column-02 necking
  addBox(M.marble, -317.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1793 museum-S2-archive column-02 capital
  addAABBCollider(-317.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -310.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1794 museum-S2-archive column-03 plinth
  addAABBCollider(-310.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -310.50, 7.60, 92.80, 1.50, 11.00); // MM-1795 museum-S2-archive column-03 shaft
  addAABBCollider(-310.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -310.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1796 museum-S2-archive column-03 necking
  addBox(M.marble, -310.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1797 museum-S2-archive column-03 capital
  addAABBCollider(-310.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -303.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1798 museum-S2-archive column-04 plinth
  addAABBCollider(-303.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -303.50, 7.60, 92.80, 1.50, 11.00); // MM-1799 museum-S2-archive column-04 shaft
  addAABBCollider(-303.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -303.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1800 museum-S2-archive column-04 necking
  addBox(M.marble, -303.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1801 museum-S2-archive column-04 capital
  addAABBCollider(-303.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -296.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1802 museum-S2-archive column-05 plinth
  addAABBCollider(-296.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -296.50, 7.60, 92.80, 1.50, 11.00); // MM-1803 museum-S2-archive column-05 shaft
  addAABBCollider(-296.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -296.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1804 museum-S2-archive column-05 necking
  addBox(M.marble, -296.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1805 museum-S2-archive column-05 capital
  addAABBCollider(-296.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -289.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1806 museum-S2-archive column-06 plinth
  addAABBCollider(-289.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -289.50, 7.60, 92.80, 1.50, 11.00); // MM-1807 museum-S2-archive column-06 shaft
  addAABBCollider(-289.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -289.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1808 museum-S2-archive column-06 necking
  addBox(M.marble, -289.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1809 museum-S2-archive column-06 capital
  addAABBCollider(-289.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -282.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1810 museum-S2-archive column-07 plinth
  addAABBCollider(-282.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -282.50, 7.60, 92.80, 1.50, 11.00); // MM-1811 museum-S2-archive column-07 shaft
  addAABBCollider(-282.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -282.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1812 museum-S2-archive column-07 necking
  addBox(M.marble, -282.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1813 museum-S2-archive column-07 capital
  addAABBCollider(-282.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -275.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1814 museum-S2-archive column-08 plinth
  addAABBCollider(-275.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -275.50, 7.60, 92.80, 1.50, 11.00); // MM-1815 museum-S2-archive column-08 shaft
  addAABBCollider(-275.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -275.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1816 museum-S2-archive column-08 necking
  addBox(M.marble, -275.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1817 museum-S2-archive column-08 capital
  addAABBCollider(-275.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -268.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1818 museum-S2-archive column-09 plinth
  addAABBCollider(-268.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -268.50, 7.60, 92.80, 1.50, 11.00); // MM-1819 museum-S2-archive column-09 shaft
  addAABBCollider(-268.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -268.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1820 museum-S2-archive column-09 necking
  addBox(M.marble, -268.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1821 museum-S2-archive column-09 capital
  addAABBCollider(-268.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -300.00, 15.90, 92.80, 68.00, 1.80, 3.20); // MM-1822 museum-S2-archive architrave
  addAABBCollider(-300, 15.9, 92.8, 68, 1.8, 3.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.neonPurple, -300.00, 17.00, 91.10, 68.00, 0.60, 0.25)); // MM-1823 museum-S2-archive frieze-gilt-band
  addBox(M.marbleDark, -300.00, 17.80, 92.80, 69.00, 0.90, 4.00); // MM-1824 museum-S2-archive cornice-bed
  addAABBCollider(-300, 17.8, 92.8, 69, 0.9, 4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marble, -300.00, 18.60, 92.80, 70.00, 0.70, 4.60)); // MM-1825 museum-S2-archive cornice-crown
  addBox(M.marble, -300.00, 19.60, 92.80, 60.00, 1.40, 3.60); // MM-1826 museum-S2-archive pediment-course-0
  addAABBCollider(-300, 19.6, 92.8, 60, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -300.00, 21.10, 92.80, 48.00, 1.40, 3.60); // MM-1827 museum-S2-archive pediment-course-1
  addAABBCollider(-300, 21.1, 92.8, 48, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -300.00, 22.60, 92.80, 36.00, 1.40, 3.60); // MM-1828 museum-S2-archive pediment-course-2
  addAABBCollider(-300, 22.6, 92.8, 36, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -300.00, 24.10, 92.80, 24.00, 1.40, 3.60); // MM-1829 museum-S2-archive pediment-course-3
  addAABBCollider(-300, 24.1, 92.8, 24, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -300.00, 25.60, 92.80, 12.00, 1.40, 3.60); // MM-1830 museum-S2-archive pediment-course-4
  addAABBCollider(-300, 25.6, 92.8, 12, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.neonPurple, -300.00, 22.00, 90.90, 10.00, 2.20, 0.30)); // MM-1831 museum-S2-archive tympanum-emblem
  addBox(M.glassDark, -328.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1832 museum-S2-archive window-bay-0 glazing
  H(addBox(M.steel, -328.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1833 museum-S2-archive window-bay-0 mullion-V
  H(addBox(M.steel, -328.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-1834 museum-S2-archive window-bay-0 transom-H
  addBox(M.marbleDark, -328.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-1835 museum-S2-archive window-bay-0 sill
  addAABBCollider(-328, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -328.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-1836 museum-S2-archive window-bay-0 lintel
  addAABBCollider(-328, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -320.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1837 museum-S2-archive window-bay-1 glazing
  H(addBox(M.steel, -320.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1838 museum-S2-archive window-bay-1 mullion-V
  H(addBox(M.steel, -320.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-1839 museum-S2-archive window-bay-1 transom-H
  addBox(M.marbleDark, -320.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-1840 museum-S2-archive window-bay-1 sill
  addAABBCollider(-320, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -320.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-1841 museum-S2-archive window-bay-1 lintel
  addAABBCollider(-320, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -312.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1842 museum-S2-archive window-bay-2 glazing
  H(addBox(M.steel, -312.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1843 museum-S2-archive window-bay-2 mullion-V
  H(addBox(M.steel, -312.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-1844 museum-S2-archive window-bay-2 transom-H
  addBox(M.marbleDark, -312.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-1845 museum-S2-archive window-bay-2 sill
  addAABBCollider(-312, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -312.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-1846 museum-S2-archive window-bay-2 lintel
  addAABBCollider(-312, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -304.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1847 museum-S2-archive window-bay-3 glazing
  H(addBox(M.steel, -304.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1848 museum-S2-archive window-bay-3 mullion-V
  H(addBox(M.steel, -304.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-1849 museum-S2-archive window-bay-3 transom-H
  addBox(M.marbleDark, -304.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-1850 museum-S2-archive window-bay-3 sill
  addAABBCollider(-304, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -304.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-1851 museum-S2-archive window-bay-3 lintel
  addAABBCollider(-304, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -296.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1852 museum-S2-archive window-bay-4 glazing
  H(addBox(M.steel, -296.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1853 museum-S2-archive window-bay-4 mullion-V
  H(addBox(M.steel, -296.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-1854 museum-S2-archive window-bay-4 transom-H
  addBox(M.marbleDark, -296.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-1855 museum-S2-archive window-bay-4 sill
  addAABBCollider(-296, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -296.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-1856 museum-S2-archive window-bay-4 lintel
  addAABBCollider(-296, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -288.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1857 museum-S2-archive window-bay-5 glazing
  H(addBox(M.steel, -288.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1858 museum-S2-archive window-bay-5 mullion-V
  H(addBox(M.steel, -288.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-1859 museum-S2-archive window-bay-5 transom-H
  addBox(M.marbleDark, -288.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-1860 museum-S2-archive window-bay-5 sill
  addAABBCollider(-288, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -288.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-1861 museum-S2-archive window-bay-5 lintel
  addAABBCollider(-288, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -280.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1862 museum-S2-archive window-bay-6 glazing
  H(addBox(M.steel, -280.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1863 museum-S2-archive window-bay-6 mullion-V
  H(addBox(M.steel, -280.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-1864 museum-S2-archive window-bay-6 transom-H
  addBox(M.marbleDark, -280.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-1865 museum-S2-archive window-bay-6 sill
  addAABBCollider(-280, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -280.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-1866 museum-S2-archive window-bay-6 lintel
  addAABBCollider(-280, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -272.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1867 museum-S2-archive window-bay-7 glazing
  H(addBox(M.steel, -272.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1868 museum-S2-archive window-bay-7 mullion-V
  H(addBox(M.steel, -272.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-1869 museum-S2-archive window-bay-7 transom-H
  addBox(M.marbleDark, -272.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-1870 museum-S2-archive window-bay-7 sill
  addAABBCollider(-272, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -272.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-1871 museum-S2-archive window-bay-7 lintel
  addAABBCollider(-272, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -303.40, 4.00, 93.80, 1.60, 8.00, 2.40); // MM-1872 museum-S2-archive portal-jamb-L
  addAABBCollider(-303.4, 4, 93.8, 1.6, 8, 2.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -296.60, 4.00, 93.80, 1.60, 8.00, 2.40); // MM-1873 museum-S2-archive portal-jamb-R
  addAABBCollider(-296.6, 4, 93.8, 1.6, 8, 2.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -300.00, 8.60, 93.80, 8.40, 1.40, 2.40); // MM-1874 museum-S2-archive portal-lintel
  addAABBCollider(-300, 8.6, 93.8, 8.4, 1.4, 2.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -300.00, 3.60, 95.20, 5.20, 7.20, 0.50); // MM-1875 museum-S2-archive portal-door-recess
  addBox(M.sidewalk, -300.00, 0.60, 90.40, 12.00, 0.50, 4.00); // MM-1876 museum-S2-archive portal-stoop
  addAABBCollider(-300, 0.6, 90.4, 12, 0.5, 4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -342.00, 5.00, 110.00, 16.00, 10.00, 24.00); // MM-1877 museum-S2-archive wing-W
  addAABBCollider(-342, 5, 110, 16, 10, 24, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -342.00, 10.40, 110.00, 17.00, 0.90, 25.00); // MM-1878 museum-S2-archive wing-W-cornice
  addAABBCollider(-342, 10.4, 110, 17, 0.9, 25, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -350.20, 5.00, 102.00, 0.40, 4.00, 3.00); // MM-1879 museum-S2-archive wing-W-win-0
  H(addBox(M.steel, -350.50, 5.00, 102.00, 0.20, 4.00, 0.25)); // MM-1880 museum-S2-archive wing-W-win-0-bar
  addBox(M.glassDark, -350.20, 5.00, 110.00, 0.40, 4.00, 3.00); // MM-1881 museum-S2-archive wing-W-win-1
  H(addBox(M.steel, -350.50, 5.00, 110.00, 0.20, 4.00, 0.25)); // MM-1882 museum-S2-archive wing-W-win-1-bar
  addBox(M.glassDark, -350.20, 5.00, 118.00, 0.40, 4.00, 3.00); // MM-1883 museum-S2-archive wing-W-win-2
  H(addBox(M.steel, -350.50, 5.00, 118.00, 0.20, 4.00, 0.25)); // MM-1884 museum-S2-archive wing-W-win-2-bar
  addBox(M.marble, -258.00, 5.00, 110.00, 16.00, 10.00, 24.00); // MM-1885 museum-S2-archive wing-E
  addAABBCollider(-258, 5, 110, 16, 10, 24, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -258.00, 10.40, 110.00, 17.00, 0.90, 25.00); // MM-1886 museum-S2-archive wing-E-cornice
  addAABBCollider(-258, 10.4, 110, 17, 0.9, 25, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -249.80, 5.00, 102.00, 0.40, 4.00, 3.00); // MM-1887 museum-S2-archive wing-E-win-0
  H(addBox(M.steel, -249.50, 5.00, 102.00, 0.20, 4.00, 0.25)); // MM-1888 museum-S2-archive wing-E-win-0-bar
  addBox(M.glassDark, -249.80, 5.00, 110.00, 0.40, 4.00, 3.00); // MM-1889 museum-S2-archive wing-E-win-1
  H(addBox(M.steel, -249.50, 5.00, 110.00, 0.20, 4.00, 0.25)); // MM-1890 museum-S2-archive wing-E-win-1-bar
  addBox(M.glassDark, -249.80, 5.00, 118.00, 0.40, 4.00, 3.00); // MM-1891 museum-S2-archive wing-E-win-2
  H(addBox(M.steel, -249.50, 5.00, 118.00, 0.20, 4.00, 0.25)); // MM-1892 museum-S2-archive wing-E-win-2-bar
  if (BD >= 2) {
  H(addCyl(M.marble, -333.00, 19.60, 124.00, 0.40, 1.00)); // MM-1893 museum-S2-archive roof-baluster-00
  H(addCyl(M.marble, -330.00, 19.60, 124.00, 0.40, 1.00)); // MM-1894 museum-S2-archive roof-baluster-01
  H(addCyl(M.marble, -327.00, 19.60, 124.00, 0.40, 1.00)); // MM-1895 museum-S2-archive roof-baluster-02
  H(addCyl(M.marble, -324.00, 19.60, 124.00, 0.40, 1.00)); // MM-1896 museum-S2-archive roof-baluster-03
  H(addCyl(M.marble, -321.00, 19.60, 124.00, 0.40, 1.00)); // MM-1897 museum-S2-archive roof-baluster-04
  H(addCyl(M.marble, -318.00, 19.60, 124.00, 0.40, 1.00)); // MM-1898 museum-S2-archive roof-baluster-05
  H(addCyl(M.marble, -315.00, 19.60, 124.00, 0.40, 1.00)); // MM-1899 museum-S2-archive roof-baluster-06
  H(addCyl(M.marble, -312.00, 19.60, 124.00, 0.40, 1.00)); // MM-1900 museum-S2-archive roof-baluster-07
  H(addCyl(M.marble, -309.00, 19.60, 124.00, 0.40, 1.00)); // MM-1901 museum-S2-archive roof-baluster-08
  H(addCyl(M.marble, -306.00, 19.60, 124.00, 0.40, 1.00)); // MM-1902 museum-S2-archive roof-baluster-09
  H(addCyl(M.marble, -303.00, 19.60, 124.00, 0.40, 1.00)); // MM-1903 museum-S2-archive roof-baluster-10
  H(addCyl(M.marble, -300.00, 19.60, 124.00, 0.40, 1.00)); // MM-1904 museum-S2-archive roof-baluster-11
  H(addCyl(M.marble, -297.00, 19.60, 124.00, 0.40, 1.00)); // MM-1905 museum-S2-archive roof-baluster-12
  H(addCyl(M.marble, -294.00, 19.60, 124.00, 0.40, 1.00)); // MM-1906 museum-S2-archive roof-baluster-13
  H(addCyl(M.marble, -291.00, 19.60, 124.00, 0.40, 1.00)); // MM-1907 museum-S2-archive roof-baluster-14
  H(addCyl(M.marble, -288.00, 19.60, 124.00, 0.40, 1.00)); // MM-1908 museum-S2-archive roof-baluster-15
  H(addCyl(M.marble, -285.00, 19.60, 124.00, 0.40, 1.00)); // MM-1909 museum-S2-archive roof-baluster-16
  H(addCyl(M.marble, -282.00, 19.60, 124.00, 0.40, 1.00)); // MM-1910 museum-S2-archive roof-baluster-17
  H(addCyl(M.marble, -279.00, 19.60, 124.00, 0.40, 1.00)); // MM-1911 museum-S2-archive roof-baluster-18
  H(addCyl(M.marble, -276.00, 19.60, 124.00, 0.40, 1.00)); // MM-1912 museum-S2-archive roof-baluster-19
  H(addCyl(M.marble, -273.00, 19.60, 124.00, 0.40, 1.00)); // MM-1913 museum-S2-archive roof-baluster-20
  H(addCyl(M.marble, -270.00, 19.60, 124.00, 0.40, 1.00)); // MM-1914 museum-S2-archive roof-baluster-21
  H(addBox(M.marbleDark, -300.00, 20.40, 124.00, 68.00, 0.35, 0.80)); // MM-1915 museum-S2-archive roof-rail
  }
  addBox(M.steel, -338.00, 2.00, 87.00, 0.40, 4.00, 0.40); // MM-1916 museum-S2-archive pylon-0 post
  addAABBCollider(-338, 2, 87, 0.4, 4, 0.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -338.00, 3.40, 87.00, 3.00, 1.60, 0.20); // MM-1917 museum-S2-archive pylon-0 directory-panel
  H(addBox(M.neonPurple, -338.00, 4.50, 87.00, 3.40, 0.30, 0.30)); // MM-1918 museum-S2-archive pylon-0 header
  addBox(M.marbleDark, -338.00, 0.30, 87.00, 2.00, 0.60, 2.00); // MM-1919 museum-S2-archive pylon-0 footing
  addAABBCollider(-338, 0.3, 87, 2, 0.6, 2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -338.00, 4.90, 87.00, 3.40, 0.35, 0.50); // MM-1920 museum-S2-archive pylon-0 cap
  addAABBCollider(-338, 4.9, 87, 3.4, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -262.00, 2.00, 87.00, 0.40, 4.00, 0.40); // MM-1921 museum-S2-archive pylon-1 post
  addAABBCollider(-262, 2, 87, 0.4, 4, 0.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -262.00, 3.40, 87.00, 3.00, 1.60, 0.20); // MM-1922 museum-S2-archive pylon-1 directory-panel
  H(addBox(M.neonPurple, -262.00, 4.50, 87.00, 3.40, 0.30, 0.30)); // MM-1923 museum-S2-archive pylon-1 header
  addBox(M.marbleDark, -262.00, 0.30, 87.00, 2.00, 0.60, 2.00); // MM-1924 museum-S2-archive pylon-1 footing
  addAABBCollider(-262, 0.3, 87, 2, 0.6, 2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -262.00, 4.90, 87.00, 3.40, 0.35, 0.50); // MM-1925 museum-S2-archive pylon-1 cap
  addAABBCollider(-262, 4.9, 87, 3.4, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  stats.museums += 1; // MM museum-S2-archive complete
  addBox(M.capitolPlaza, -150.00, 0.30, 102.00, 76.00, 0.45, 46.00); // MM-1926 museum-S3-industry podium-step-0
  addAABBCollider(-150, 0.3, 102, 76, 0.45, 46, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.sidewalk, -150.00, 0.75, 102.00, 72.00, 0.45, 43.00); // MM-1927 museum-S3-industry podium-step-1
  addAABBCollider(-150, 0.75, 102, 72, 0.45, 43, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.capitolPlaza, -150.00, 1.20, 102.00, 68.00, 0.45, 40.00); // MM-1928 museum-S3-industry podium-step-2
  addAABBCollider(-150, 1.2, 102, 68, 0.45, 40, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.sidewalk, -150.00, 1.65, 102.00, 64.00, 0.45, 37.00); // MM-1929 museum-S3-industry podium-step-3
  addAABBCollider(-150, 1.65, 102, 64, 0.45, 37, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.concrete, -150.00, 9.00, 110.00, 64.00, 18.00, 30.00, 0, true, { kind: 'civic', vaultable: false }); // MM-1930 museum-S3-industry main-mass
  addBox(M.concrete, -150.00, 15.00, 130.00, 40.00, 12.00, 10.00); // MM-1931 museum-S3-industry rear-annex
  addAABBCollider(-150, 15, 130, 40, 12, 10, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -150.00, 18.60, 110.00, 65.00, 1.20, 31.00); // MM-1932 museum-S3-industry roof-slab
  addAABBCollider(-150, 18.6, 110, 65, 1.2, 31, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -181.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1933 museum-S3-industry column-00 plinth
  addAABBCollider(-181.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -181.50, 7.60, 92.80, 1.50, 11.00); // MM-1934 museum-S3-industry column-00 shaft
  addAABBCollider(-181.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -181.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1935 museum-S3-industry column-00 necking
  addBox(M.marble, -181.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1936 museum-S3-industry column-00 capital
  addAABBCollider(-181.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -174.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1937 museum-S3-industry column-01 plinth
  addAABBCollider(-174.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -174.50, 7.60, 92.80, 1.50, 11.00); // MM-1938 museum-S3-industry column-01 shaft
  addAABBCollider(-174.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -174.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1939 museum-S3-industry column-01 necking
  addBox(M.marble, -174.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1940 museum-S3-industry column-01 capital
  addAABBCollider(-174.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -167.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1941 museum-S3-industry column-02 plinth
  addAABBCollider(-167.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -167.50, 7.60, 92.80, 1.50, 11.00); // MM-1942 museum-S3-industry column-02 shaft
  addAABBCollider(-167.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -167.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1943 museum-S3-industry column-02 necking
  addBox(M.marble, -167.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1944 museum-S3-industry column-02 capital
  addAABBCollider(-167.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -160.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1945 museum-S3-industry column-03 plinth
  addAABBCollider(-160.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -160.50, 7.60, 92.80, 1.50, 11.00); // MM-1946 museum-S3-industry column-03 shaft
  addAABBCollider(-160.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -160.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1947 museum-S3-industry column-03 necking
  addBox(M.marble, -160.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1948 museum-S3-industry column-03 capital
  addAABBCollider(-160.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -153.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1949 museum-S3-industry column-04 plinth
  addAABBCollider(-153.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -153.50, 7.60, 92.80, 1.50, 11.00); // MM-1950 museum-S3-industry column-04 shaft
  addAABBCollider(-153.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -153.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1951 museum-S3-industry column-04 necking
  addBox(M.marble, -153.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1952 museum-S3-industry column-04 capital
  addAABBCollider(-153.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -146.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1953 museum-S3-industry column-05 plinth
  addAABBCollider(-146.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -146.50, 7.60, 92.80, 1.50, 11.00); // MM-1954 museum-S3-industry column-05 shaft
  addAABBCollider(-146.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -146.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1955 museum-S3-industry column-05 necking
  addBox(M.marble, -146.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1956 museum-S3-industry column-05 capital
  addAABBCollider(-146.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -139.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1957 museum-S3-industry column-06 plinth
  addAABBCollider(-139.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -139.50, 7.60, 92.80, 1.50, 11.00); // MM-1958 museum-S3-industry column-06 shaft
  addAABBCollider(-139.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -139.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1959 museum-S3-industry column-06 necking
  addBox(M.marble, -139.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1960 museum-S3-industry column-06 capital
  addAABBCollider(-139.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -132.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1961 museum-S3-industry column-07 plinth
  addAABBCollider(-132.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -132.50, 7.60, 92.80, 1.50, 11.00); // MM-1962 museum-S3-industry column-07 shaft
  addAABBCollider(-132.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -132.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1963 museum-S3-industry column-07 necking
  addBox(M.marble, -132.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1964 museum-S3-industry column-07 capital
  addAABBCollider(-132.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -125.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1965 museum-S3-industry column-08 plinth
  addAABBCollider(-125.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -125.50, 7.60, 92.80, 1.50, 11.00); // MM-1966 museum-S3-industry column-08 shaft
  addAABBCollider(-125.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -125.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1967 museum-S3-industry column-08 necking
  addBox(M.marble, -125.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1968 museum-S3-industry column-08 capital
  addAABBCollider(-125.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -118.50, 1.60, 92.80, 2.20, 1.40, 2.20); // MM-1969 museum-S3-industry column-09 plinth
  addAABBCollider(-118.5, 1.6, 92.8, 2.2, 1.4, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -118.50, 7.60, 92.80, 1.50, 11.00); // MM-1970 museum-S3-industry column-09 shaft
  addAABBCollider(-118.5, 7.6, 92.8, 1.65, 11, 1.65, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marbleDark, -118.50, 13.40, 92.80, 2.00, 0.70, 2.00)); // MM-1971 museum-S3-industry column-09 necking
  addBox(M.marble, -118.50, 14.40, 92.80, 2.60, 1.20, 2.60); // MM-1972 museum-S3-industry column-09 capital
  addAABBCollider(-118.5, 14.4, 92.8, 2.6, 1.2, 2.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -150.00, 15.90, 92.80, 68.00, 1.80, 3.20); // MM-1973 museum-S3-industry architrave
  addAABBCollider(-150, 15.9, 92.8, 68, 1.8, 3.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winCyan, -150.00, 17.00, 91.10, 68.00, 0.60, 0.25)); // MM-1974 museum-S3-industry frieze-gilt-band
  addBox(M.marbleDark, -150.00, 17.80, 92.80, 69.00, 0.90, 4.00); // MM-1975 museum-S3-industry cornice-bed
  addAABBCollider(-150, 17.8, 92.8, 69, 0.9, 4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.marble, -150.00, 18.60, 92.80, 70.00, 0.70, 4.60)); // MM-1976 museum-S3-industry cornice-crown
  addBox(M.marble, -150.00, 19.60, 92.80, 60.00, 1.40, 3.60); // MM-1977 museum-S3-industry pediment-course-0
  addAABBCollider(-150, 19.6, 92.8, 60, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -150.00, 21.10, 92.80, 48.00, 1.40, 3.60); // MM-1978 museum-S3-industry pediment-course-1
  addAABBCollider(-150, 21.1, 92.8, 48, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -150.00, 22.60, 92.80, 36.00, 1.40, 3.60); // MM-1979 museum-S3-industry pediment-course-2
  addAABBCollider(-150, 22.6, 92.8, 36, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -150.00, 24.10, 92.80, 24.00, 1.40, 3.60); // MM-1980 museum-S3-industry pediment-course-3
  addAABBCollider(-150, 24.1, 92.8, 24, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -150.00, 25.60, 92.80, 12.00, 1.40, 3.60); // MM-1981 museum-S3-industry pediment-course-4
  addAABBCollider(-150, 25.6, 92.8, 12, 1.4, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winCyan, -150.00, 22.00, 90.90, 10.00, 2.20, 0.30)); // MM-1982 museum-S3-industry tympanum-emblem
  addBox(M.glassDark, -178.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1983 museum-S3-industry window-bay-0 glazing
  H(addBox(M.steel, -178.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1984 museum-S3-industry window-bay-0 mullion-V
  H(addBox(M.steel, -178.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-1985 museum-S3-industry window-bay-0 transom-H
  addBox(M.marbleDark, -178.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-1986 museum-S3-industry window-bay-0 sill
  addAABBCollider(-178, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -178.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-1987 museum-S3-industry window-bay-0 lintel
  addAABBCollider(-178, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -170.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1988 museum-S3-industry window-bay-1 glazing
  H(addBox(M.steel, -170.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1989 museum-S3-industry window-bay-1 mullion-V
  H(addBox(M.steel, -170.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-1990 museum-S3-industry window-bay-1 transom-H
  addBox(M.marbleDark, -170.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-1991 museum-S3-industry window-bay-1 sill
  addAABBCollider(-170, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -170.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-1992 museum-S3-industry window-bay-1 lintel
  addAABBCollider(-170, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -162.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1993 museum-S3-industry window-bay-2 glazing
  H(addBox(M.steel, -162.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1994 museum-S3-industry window-bay-2 mullion-V
  H(addBox(M.steel, -162.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-1995 museum-S3-industry window-bay-2 transom-H
  addBox(M.marbleDark, -162.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-1996 museum-S3-industry window-bay-2 sill
  addAABBCollider(-162, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -162.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-1997 museum-S3-industry window-bay-2 lintel
  addAABBCollider(-162, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -154.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-1998 museum-S3-industry window-bay-3 glazing
  H(addBox(M.steel, -154.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-1999 museum-S3-industry window-bay-3 mullion-V
  H(addBox(M.steel, -154.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-2000 museum-S3-industry window-bay-3 transom-H
  addBox(M.marbleDark, -154.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-2001 museum-S3-industry window-bay-3 sill
  addAABBCollider(-154, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -154.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-2002 museum-S3-industry window-bay-3 lintel
  addAABBCollider(-154, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -146.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-2003 museum-S3-industry window-bay-4 glazing
  H(addBox(M.steel, -146.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-2004 museum-S3-industry window-bay-4 mullion-V
  H(addBox(M.steel, -146.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-2005 museum-S3-industry window-bay-4 transom-H
  addBox(M.marbleDark, -146.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-2006 museum-S3-industry window-bay-4 sill
  addAABBCollider(-146, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -146.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-2007 museum-S3-industry window-bay-4 lintel
  addAABBCollider(-146, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -138.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-2008 museum-S3-industry window-bay-5 glazing
  H(addBox(M.steel, -138.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-2009 museum-S3-industry window-bay-5 mullion-V
  H(addBox(M.steel, -138.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-2010 museum-S3-industry window-bay-5 transom-H
  addBox(M.marbleDark, -138.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-2011 museum-S3-industry window-bay-5 sill
  addAABBCollider(-138, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -138.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-2012 museum-S3-industry window-bay-5 lintel
  addAABBCollider(-138, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -130.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-2013 museum-S3-industry window-bay-6 glazing
  H(addBox(M.steel, -130.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-2014 museum-S3-industry window-bay-6 mullion-V
  H(addBox(M.steel, -130.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-2015 museum-S3-industry window-bay-6 transom-H
  addBox(M.marbleDark, -130.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-2016 museum-S3-industry window-bay-6 sill
  addAABBCollider(-130, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -130.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-2017 museum-S3-industry window-bay-6 lintel
  addAABBCollider(-130, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -122.00, 8.00, 94.60, 4.40, 6.00, 0.40); // MM-2018 museum-S3-industry window-bay-7 glazing
  H(addBox(M.steel, -122.00, 8.00, 94.30, 0.25, 6.00, 0.25)); // MM-2019 museum-S3-industry window-bay-7 mullion-V
  H(addBox(M.steel, -122.00, 8.00, 94.30, 4.40, 0.25, 0.25)); // MM-2020 museum-S3-industry window-bay-7 transom-H
  addBox(M.marbleDark, -122.00, 4.70, 94.40, 5.00, 0.50, 0.80); // MM-2021 museum-S3-industry window-bay-7 sill
  addAABBCollider(-122, 4.7, 94.4, 5, 0.5, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -122.00, 11.30, 94.40, 5.00, 0.60, 0.80); // MM-2022 museum-S3-industry window-bay-7 lintel
  addAABBCollider(-122, 11.3, 94.4, 5, 0.6, 0.8, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -153.40, 4.00, 93.80, 1.60, 8.00, 2.40); // MM-2023 museum-S3-industry portal-jamb-L
  addAABBCollider(-153.4, 4, 93.8, 1.6, 8, 2.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -146.60, 4.00, 93.80, 1.60, 8.00, 2.40); // MM-2024 museum-S3-industry portal-jamb-R
  addAABBCollider(-146.6, 4, 93.8, 1.6, 8, 2.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -150.00, 8.60, 93.80, 8.40, 1.40, 2.40); // MM-2025 museum-S3-industry portal-lintel
  addAABBCollider(-150, 8.6, 93.8, 8.4, 1.4, 2.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -150.00, 3.60, 95.20, 5.20, 7.20, 0.50); // MM-2026 museum-S3-industry portal-door-recess
  addBox(M.sidewalk, -150.00, 0.60, 90.40, 12.00, 0.50, 4.00); // MM-2027 museum-S3-industry portal-stoop
  addAABBCollider(-150, 0.6, 90.4, 12, 0.5, 4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.concrete, -192.00, 5.00, 110.00, 16.00, 10.00, 24.00); // MM-2028 museum-S3-industry wing-W
  addAABBCollider(-192, 5, 110, 16, 10, 24, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -192.00, 10.40, 110.00, 17.00, 0.90, 25.00); // MM-2029 museum-S3-industry wing-W-cornice
  addAABBCollider(-192, 10.4, 110, 17, 0.9, 25, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -200.20, 5.00, 102.00, 0.40, 4.00, 3.00); // MM-2030 museum-S3-industry wing-W-win-0
  H(addBox(M.steel, -200.50, 5.00, 102.00, 0.20, 4.00, 0.25)); // MM-2031 museum-S3-industry wing-W-win-0-bar
  addBox(M.glassDark, -200.20, 5.00, 110.00, 0.40, 4.00, 3.00); // MM-2032 museum-S3-industry wing-W-win-1
  H(addBox(M.steel, -200.50, 5.00, 110.00, 0.20, 4.00, 0.25)); // MM-2033 museum-S3-industry wing-W-win-1-bar
  addBox(M.glassDark, -200.20, 5.00, 118.00, 0.40, 4.00, 3.00); // MM-2034 museum-S3-industry wing-W-win-2
  H(addBox(M.steel, -200.50, 5.00, 118.00, 0.20, 4.00, 0.25)); // MM-2035 museum-S3-industry wing-W-win-2-bar
  addBox(M.concrete, -108.00, 5.00, 110.00, 16.00, 10.00, 24.00); // MM-2036 museum-S3-industry wing-E
  addAABBCollider(-108, 5, 110, 16, 10, 24, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -108.00, 10.40, 110.00, 17.00, 0.90, 25.00); // MM-2037 museum-S3-industry wing-E-cornice
  addAABBCollider(-108, 10.4, 110, 17, 0.9, 25, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.glassDark, -99.80, 5.00, 102.00, 0.40, 4.00, 3.00); // MM-2038 museum-S3-industry wing-E-win-0
  H(addBox(M.steel, -99.50, 5.00, 102.00, 0.20, 4.00, 0.25)); // MM-2039 museum-S3-industry wing-E-win-0-bar
  addBox(M.glassDark, -99.80, 5.00, 110.00, 0.40, 4.00, 3.00); // MM-2040 museum-S3-industry wing-E-win-1
  H(addBox(M.steel, -99.50, 5.00, 110.00, 0.20, 4.00, 0.25)); // MM-2041 museum-S3-industry wing-E-win-1-bar
  addBox(M.glassDark, -99.80, 5.00, 118.00, 0.40, 4.00, 3.00); // MM-2042 museum-S3-industry wing-E-win-2
  H(addBox(M.steel, -99.50, 5.00, 118.00, 0.20, 4.00, 0.25)); // MM-2043 museum-S3-industry wing-E-win-2-bar
  if (BD >= 2) {
  H(addCyl(M.marble, -183.00, 19.60, 124.00, 0.40, 1.00)); // MM-2044 museum-S3-industry roof-baluster-00
  H(addCyl(M.marble, -180.00, 19.60, 124.00, 0.40, 1.00)); // MM-2045 museum-S3-industry roof-baluster-01
  H(addCyl(M.marble, -177.00, 19.60, 124.00, 0.40, 1.00)); // MM-2046 museum-S3-industry roof-baluster-02
  H(addCyl(M.marble, -174.00, 19.60, 124.00, 0.40, 1.00)); // MM-2047 museum-S3-industry roof-baluster-03
  H(addCyl(M.marble, -171.00, 19.60, 124.00, 0.40, 1.00)); // MM-2048 museum-S3-industry roof-baluster-04
  H(addCyl(M.marble, -168.00, 19.60, 124.00, 0.40, 1.00)); // MM-2049 museum-S3-industry roof-baluster-05
  H(addCyl(M.marble, -165.00, 19.60, 124.00, 0.40, 1.00)); // MM-2050 museum-S3-industry roof-baluster-06
  H(addCyl(M.marble, -162.00, 19.60, 124.00, 0.40, 1.00)); // MM-2051 museum-S3-industry roof-baluster-07
  H(addCyl(M.marble, -159.00, 19.60, 124.00, 0.40, 1.00)); // MM-2052 museum-S3-industry roof-baluster-08
  H(addCyl(M.marble, -156.00, 19.60, 124.00, 0.40, 1.00)); // MM-2053 museum-S3-industry roof-baluster-09
  H(addCyl(M.marble, -153.00, 19.60, 124.00, 0.40, 1.00)); // MM-2054 museum-S3-industry roof-baluster-10
  H(addCyl(M.marble, -150.00, 19.60, 124.00, 0.40, 1.00)); // MM-2055 museum-S3-industry roof-baluster-11
  H(addCyl(M.marble, -147.00, 19.60, 124.00, 0.40, 1.00)); // MM-2056 museum-S3-industry roof-baluster-12
  H(addCyl(M.marble, -144.00, 19.60, 124.00, 0.40, 1.00)); // MM-2057 museum-S3-industry roof-baluster-13
  H(addCyl(M.marble, -141.00, 19.60, 124.00, 0.40, 1.00)); // MM-2058 museum-S3-industry roof-baluster-14
  H(addCyl(M.marble, -138.00, 19.60, 124.00, 0.40, 1.00)); // MM-2059 museum-S3-industry roof-baluster-15
  H(addCyl(M.marble, -135.00, 19.60, 124.00, 0.40, 1.00)); // MM-2060 museum-S3-industry roof-baluster-16
  H(addCyl(M.marble, -132.00, 19.60, 124.00, 0.40, 1.00)); // MM-2061 museum-S3-industry roof-baluster-17
  H(addCyl(M.marble, -129.00, 19.60, 124.00, 0.40, 1.00)); // MM-2062 museum-S3-industry roof-baluster-18
  H(addCyl(M.marble, -126.00, 19.60, 124.00, 0.40, 1.00)); // MM-2063 museum-S3-industry roof-baluster-19
  H(addCyl(M.marble, -123.00, 19.60, 124.00, 0.40, 1.00)); // MM-2064 museum-S3-industry roof-baluster-20
  H(addCyl(M.marble, -120.00, 19.60, 124.00, 0.40, 1.00)); // MM-2065 museum-S3-industry roof-baluster-21
  H(addBox(M.marbleDark, -150.00, 20.40, 124.00, 68.00, 0.35, 0.80)); // MM-2066 museum-S3-industry roof-rail
  }
  addBox(M.steel, -188.00, 2.00, 87.00, 0.40, 4.00, 0.40); // MM-2067 museum-S3-industry pylon-0 post
  addAABBCollider(-188, 2, 87, 0.4, 4, 0.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -188.00, 3.40, 87.00, 3.00, 1.60, 0.20); // MM-2068 museum-S3-industry pylon-0 directory-panel
  H(addBox(M.winCyan, -188.00, 4.50, 87.00, 3.40, 0.30, 0.30)); // MM-2069 museum-S3-industry pylon-0 header
  addBox(M.marbleDark, -188.00, 0.30, 87.00, 2.00, 0.60, 2.00); // MM-2070 museum-S3-industry pylon-0 footing
  addAABBCollider(-188, 0.3, 87, 2, 0.6, 2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -188.00, 4.90, 87.00, 3.40, 0.35, 0.50); // MM-2071 museum-S3-industry pylon-0 cap
  addAABBCollider(-188, 4.9, 87, 3.4, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -112.00, 2.00, 87.00, 0.40, 4.00, 0.40); // MM-2072 museum-S3-industry pylon-1 post
  addAABBCollider(-112, 2, 87, 0.4, 4, 0.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -112.00, 3.40, 87.00, 3.00, 1.60, 0.20); // MM-2073 museum-S3-industry pylon-1 directory-panel
  H(addBox(M.winCyan, -112.00, 4.50, 87.00, 3.40, 0.30, 0.30)); // MM-2074 museum-S3-industry pylon-1 header
  addBox(M.marbleDark, -112.00, 0.30, 87.00, 2.00, 0.60, 2.00); // MM-2075 museum-S3-industry pylon-1 footing
  addAABBCollider(-112, 0.3, 87, 2, 0.6, 2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -112.00, 4.90, 87.00, 3.40, 0.35, 0.50); // MM-2076 museum-S3-industry pylon-1 cap
  addAABBCollider(-112, 4.9, 87, 3.4, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  stats.museums += 1; // MM museum-S3-industry complete

  // ============ 4. MEMORIAL WALLS (engraved-look trim) ============
  if (BD >= 1) {
  addBox(M.marbleDark, -626.68, 2.50, -29.77, 4.20, 5.00, 1.20); // MM-2077 west-exedra-panel-00 core
  addBox(M.marble, -626.68, 5.20, -29.77, 4.60, 0.70, 1.60); // MM-2078 west-exedra-panel-00 cap
  H(addBox(M.winGold, -626.68, 3.20, -29.07, 3.40, 0.35, 0.15)); // MM-2079 west-exedra-panel-00 engraved-line-upper
  H(addBox(M.winGold, -626.68, 2.20, -29.07, 3.40, 0.35, 0.15)); // MM-2080 west-exedra-panel-00 engraved-line-lower
  addBox(M.capitolPlaza, -626.68, 0.30, -29.77, 4.60, 0.60, 2.00); // MM-2081 west-exedra-panel-00 base
  addBox(M.marbleDark, -629.30, 2.50, -25.52, 4.20, 5.00, 1.20); // MM-2082 west-exedra-panel-01 core
  addBox(M.marble, -629.30, 5.20, -25.52, 4.60, 0.70, 1.60); // MM-2083 west-exedra-panel-01 cap
  H(addBox(M.winGold, -629.30, 3.20, -24.82, 3.40, 0.35, 0.15)); // MM-2084 west-exedra-panel-01 engraved-line-upper
  H(addBox(M.winGold, -629.30, 2.20, -24.82, 3.40, 0.35, 0.15)); // MM-2085 west-exedra-panel-01 engraved-line-lower
  addBox(M.capitolPlaza, -629.30, 0.30, -25.52, 4.60, 0.60, 2.00); // MM-2086 west-exedra-panel-01 base
  addBox(M.marbleDark, -631.49, 2.50, -20.59, 4.20, 5.00, 1.20); // MM-2087 west-exedra-panel-02 core
  addBox(M.marble, -631.49, 5.20, -20.59, 4.60, 0.70, 1.60); // MM-2088 west-exedra-panel-02 cap
  H(addBox(M.winGold, -631.49, 3.20, -19.89, 3.40, 0.35, 0.15)); // MM-2089 west-exedra-panel-02 engraved-line-upper
  H(addBox(M.winGold, -631.49, 2.20, -19.89, 3.40, 0.35, 0.15)); // MM-2090 west-exedra-panel-02 engraved-line-lower
  addBox(M.capitolPlaza, -631.49, 0.30, -20.59, 4.60, 0.60, 2.00); // MM-2091 west-exedra-panel-02 base
  addBox(M.marbleDark, -633.18, 2.50, -15.12, 4.20, 5.00, 1.20); // MM-2092 west-exedra-panel-03 core
  addBox(M.marble, -633.18, 5.20, -15.12, 4.60, 0.70, 1.60); // MM-2093 west-exedra-panel-03 cap
  H(addBox(M.winGold, -633.18, 3.20, -14.42, 3.40, 0.35, 0.15)); // MM-2094 west-exedra-panel-03 engraved-line-upper
  H(addBox(M.winGold, -633.18, 2.20, -14.42, 3.40, 0.35, 0.15)); // MM-2095 west-exedra-panel-03 engraved-line-lower
  addBox(M.capitolPlaza, -633.18, 0.30, -15.12, 4.60, 0.60, 2.00); // MM-2096 west-exedra-panel-03 base
  addBox(M.marbleDark, -634.34, 2.50, -9.23, 4.20, 5.00, 1.20); // MM-2097 west-exedra-panel-04 core
  addBox(M.marble, -634.34, 5.20, -9.23, 4.60, 0.70, 1.60); // MM-2098 west-exedra-panel-04 cap
  H(addBox(M.winGold, -634.34, 3.20, -8.53, 3.40, 0.35, 0.15)); // MM-2099 west-exedra-panel-04 engraved-line-upper
  H(addBox(M.winGold, -634.34, 2.20, -8.53, 3.40, 0.35, 0.15)); // MM-2100 west-exedra-panel-04 engraved-line-lower
  addBox(M.capitolPlaza, -634.34, 0.30, -9.23, 4.60, 0.60, 2.00); // MM-2101 west-exedra-panel-04 base
  addBox(M.marbleDark, -634.93, 2.50, -3.11, 4.20, 5.00, 1.20); // MM-2102 west-exedra-panel-05 core
  addBox(M.marble, -634.93, 5.20, -3.11, 4.60, 0.70, 1.60); // MM-2103 west-exedra-panel-05 cap
  H(addBox(M.winGold, -634.93, 3.20, -2.41, 3.40, 0.35, 0.15)); // MM-2104 west-exedra-panel-05 engraved-line-upper
  H(addBox(M.winGold, -634.93, 2.20, -2.41, 3.40, 0.35, 0.15)); // MM-2105 west-exedra-panel-05 engraved-line-lower
  addBox(M.capitolPlaza, -634.93, 0.30, -3.11, 4.60, 0.60, 2.00); // MM-2106 west-exedra-panel-05 base
  addBox(M.marbleDark, -634.93, 2.50, 3.11, 4.20, 5.00, 1.20); // MM-2107 west-exedra-panel-06 core
  addBox(M.marble, -634.93, 5.20, 3.11, 4.60, 0.70, 1.60); // MM-2108 west-exedra-panel-06 cap
  H(addBox(M.winGold, -634.93, 3.20, 3.81, 3.40, 0.35, 0.15)); // MM-2109 west-exedra-panel-06 engraved-line-upper
  H(addBox(M.winGold, -634.93, 2.20, 3.81, 3.40, 0.35, 0.15)); // MM-2110 west-exedra-panel-06 engraved-line-lower
  addBox(M.capitolPlaza, -634.93, 0.30, 3.11, 4.60, 0.60, 2.00); // MM-2111 west-exedra-panel-06 base
  addBox(M.marbleDark, -634.34, 2.50, 9.23, 4.20, 5.00, 1.20); // MM-2112 west-exedra-panel-07 core
  addBox(M.marble, -634.34, 5.20, 9.23, 4.60, 0.70, 1.60); // MM-2113 west-exedra-panel-07 cap
  H(addBox(M.winGold, -634.34, 3.20, 9.93, 3.40, 0.35, 0.15)); // MM-2114 west-exedra-panel-07 engraved-line-upper
  H(addBox(M.winGold, -634.34, 2.20, 9.93, 3.40, 0.35, 0.15)); // MM-2115 west-exedra-panel-07 engraved-line-lower
  addBox(M.capitolPlaza, -634.34, 0.30, 9.23, 4.60, 0.60, 2.00); // MM-2116 west-exedra-panel-07 base
  addBox(M.marbleDark, -633.18, 2.50, 15.12, 4.20, 5.00, 1.20); // MM-2117 west-exedra-panel-08 core
  addBox(M.marble, -633.18, 5.20, 15.12, 4.60, 0.70, 1.60); // MM-2118 west-exedra-panel-08 cap
  H(addBox(M.winGold, -633.18, 3.20, 15.82, 3.40, 0.35, 0.15)); // MM-2119 west-exedra-panel-08 engraved-line-upper
  H(addBox(M.winGold, -633.18, 2.20, 15.82, 3.40, 0.35, 0.15)); // MM-2120 west-exedra-panel-08 engraved-line-lower
  addBox(M.capitolPlaza, -633.18, 0.30, 15.12, 4.60, 0.60, 2.00); // MM-2121 west-exedra-panel-08 base
  addBox(M.marbleDark, -631.49, 2.50, 20.59, 4.20, 5.00, 1.20); // MM-2122 west-exedra-panel-09 core
  addBox(M.marble, -631.49, 5.20, 20.59, 4.60, 0.70, 1.60); // MM-2123 west-exedra-panel-09 cap
  H(addBox(M.winGold, -631.49, 3.20, 21.29, 3.40, 0.35, 0.15)); // MM-2124 west-exedra-panel-09 engraved-line-upper
  H(addBox(M.winGold, -631.49, 2.20, 21.29, 3.40, 0.35, 0.15)); // MM-2125 west-exedra-panel-09 engraved-line-lower
  addBox(M.capitolPlaza, -631.49, 0.30, 20.59, 4.60, 0.60, 2.00); // MM-2126 west-exedra-panel-09 base
  addBox(M.marbleDark, -629.30, 2.50, 25.52, 4.20, 5.00, 1.20); // MM-2127 west-exedra-panel-10 core
  addBox(M.marble, -629.30, 5.20, 25.52, 4.60, 0.70, 1.60); // MM-2128 west-exedra-panel-10 cap
  H(addBox(M.winGold, -629.30, 3.20, 26.22, 3.40, 0.35, 0.15)); // MM-2129 west-exedra-panel-10 engraved-line-upper
  H(addBox(M.winGold, -629.30, 2.20, 26.22, 3.40, 0.35, 0.15)); // MM-2130 west-exedra-panel-10 engraved-line-lower
  addBox(M.capitolPlaza, -629.30, 0.30, 25.52, 4.60, 0.60, 2.00); // MM-2131 west-exedra-panel-10 base
  addBox(M.marbleDark, -626.68, 2.50, 29.77, 4.20, 5.00, 1.20); // MM-2132 west-exedra-panel-11 core
  addBox(M.marble, -626.68, 5.20, 29.77, 4.60, 0.70, 1.60); // MM-2133 west-exedra-panel-11 cap
  H(addBox(M.winGold, -626.68, 3.20, 30.47, 3.40, 0.35, 0.15)); // MM-2134 west-exedra-panel-11 engraved-line-upper
  H(addBox(M.winGold, -626.68, 2.20, 30.47, 3.40, 0.35, 0.15)); // MM-2135 west-exedra-panel-11 engraved-line-lower
  addBox(M.capitolPlaza, -626.68, 0.30, 29.77, 4.60, 0.60, 2.00); // MM-2136 west-exedra-panel-11 base
  addBox(M.marble, -658.00, 2.00, -40.00, 6.00, 4.00, 6.00); // MM-2137 exedra-pylon-WL die
  addAABBCollider(-658, 2, -40, 6, 4, 6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -658.00, 4.40, -40.00, 7.00, 0.90, 7.00); // MM-2138 exedra-pylon-WL cap
  addAABBCollider(-658, 4.4, -40, 7, 0.9, 7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -658.00, 8.00, -40.00, 2.20, 6.00); // MM-2139 exedra-pylon-WL stele
  addSphere(M.lampGlow, -658.00, 11.40, -40.00, 1.50, 1.50, 1.50); // MM-2140 exedra-pylon-WL flame
  H(addBox(M.neonGold, -658.00, 6.00, -36.80, 3.00, 0.30, 0.20)); // MM-2141 exedra-pylon-WL dedication-band
  addBox(M.marble, -658.00, 2.00, 40.00, 6.00, 4.00, 6.00); // MM-2142 exedra-pylon-WR die
  addAABBCollider(-658, 2, 40, 6, 4, 6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -658.00, 4.40, 40.00, 7.00, 0.90, 7.00); // MM-2143 exedra-pylon-WR cap
  addAABBCollider(-658, 4.4, 40, 7, 0.9, 7, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addCyl(M.marble, -658.00, 8.00, 40.00, 2.20, 6.00); // MM-2144 exedra-pylon-WR stele
  addSphere(M.lampGlow, -658.00, 11.40, 40.00, 1.50, 1.50, 1.50); // MM-2145 exedra-pylon-WR flame
  H(addBox(M.neonGold, -658.00, 6.00, 43.20, 3.00, 0.30, 0.20)); // MM-2146 exedra-pylon-WR dedication-band
  addBox(M.marbleDark, -612.00, 1.00, 0.00, 10.00, 2.00, 10.00); // MM-2147 exedra-stele-step-0
  addBox(M.marble, -612.00, 2.60, 0.00, 8.00, 1.20, 8.00); // MM-2148 exedra-stele-step-1
  addBox(M.marbleDark, -612.00, 3.60, 0.00, 6.40, 0.80, 6.40); // MM-2149 exedra-stele-step-2
  addCyl(M.marble, -612.00, 8.00, 0.00, 3.40, 8.00); // MM-2150 exedra-stele-obelisk
  addAABBCollider(-612, 8, 0, 3.55, 8, 3.55, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -612.00, 12.40, 0.00, 4.00, 0.90, 4.00); // MM-2151 exedra-stele-collar
  addCyl(M.marbleDark, -612.00, 15.00, 0.00, 2.20, 4.40); // MM-2152 exedra-stele-spire
  addSphere(M.neonCyan, -612.00, 17.60, 0.00, 1.40, 1.40, 1.40); // MM-2153 exedra-stele-star
  H(addBox(M.winGold, -612.00, 12.40, 2.10, 3.00, 0.30, 0.15)); // MM-2154 exedra-stele-inscription-S
  H(addBox(M.winGold, -612.00, 12.40, -2.10, 3.00, 0.30, 0.15)); // MM-2155 exedra-stele-inscription-N
  addBox(M.marbleDark, -640.00, 0.90, -14.00, 3.60, 0.35, 1.40); // MM-2156 exedra-bench-0-N seat
  addAABBCollider(-640, 0.9, -14, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -641.40, 0.35, -14.00, 0.50, 0.70, 1.20); // MM-2157 exedra-bench-0-N leg-L
  addAABBCollider(-641.4, 0.35, -14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -638.60, 0.35, -14.00, 0.50, 0.70, 1.20); // MM-2158 exedra-bench-0-N leg-R
  addAABBCollider(-638.6, 0.35, -14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -640.00, 0.90, 14.00, 3.60, 0.35, 1.40); // MM-2159 exedra-bench-0-S seat
  addAABBCollider(-640, 0.9, 14, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -641.40, 0.35, 14.00, 0.50, 0.70, 1.20); // MM-2160 exedra-bench-0-S leg-L
  addAABBCollider(-641.4, 0.35, 14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -638.60, 0.35, 14.00, 0.50, 0.70, 1.20); // MM-2161 exedra-bench-0-S leg-R
  addAABBCollider(-638.6, 0.35, 14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -635.50, 0.90, -14.00, 3.60, 0.35, 1.40); // MM-2162 exedra-bench-1-N seat
  addAABBCollider(-635.5, 0.9, -14, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -636.90, 0.35, -14.00, 0.50, 0.70, 1.20); // MM-2163 exedra-bench-1-N leg-L
  addAABBCollider(-636.9, 0.35, -14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -634.10, 0.35, -14.00, 0.50, 0.70, 1.20); // MM-2164 exedra-bench-1-N leg-R
  addAABBCollider(-634.1, 0.35, -14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -635.50, 0.90, 14.00, 3.60, 0.35, 1.40); // MM-2165 exedra-bench-1-S seat
  addAABBCollider(-635.5, 0.9, 14, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -636.90, 0.35, 14.00, 0.50, 0.70, 1.20); // MM-2166 exedra-bench-1-S leg-L
  addAABBCollider(-636.9, 0.35, 14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -634.10, 0.35, 14.00, 0.50, 0.70, 1.20); // MM-2167 exedra-bench-1-S leg-R
  addAABBCollider(-634.1, 0.35, 14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -631.00, 0.90, -14.00, 3.60, 0.35, 1.40); // MM-2168 exedra-bench-2-N seat
  addAABBCollider(-631, 0.9, -14, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -632.40, 0.35, -14.00, 0.50, 0.70, 1.20); // MM-2169 exedra-bench-2-N leg-L
  addAABBCollider(-632.4, 0.35, -14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -629.60, 0.35, -14.00, 0.50, 0.70, 1.20); // MM-2170 exedra-bench-2-N leg-R
  addAABBCollider(-629.6, 0.35, -14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -631.00, 0.90, 14.00, 3.60, 0.35, 1.40); // MM-2171 exedra-bench-2-S seat
  addAABBCollider(-631, 0.9, 14, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -632.40, 0.35, 14.00, 0.50, 0.70, 1.20); // MM-2172 exedra-bench-2-S leg-L
  addAABBCollider(-632.4, 0.35, 14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -629.60, 0.35, 14.00, 0.50, 0.70, 1.20); // MM-2173 exedra-bench-2-S leg-R
  addAABBCollider(-629.6, 0.35, 14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -626.50, 0.90, -14.00, 3.60, 0.35, 1.40); // MM-2174 exedra-bench-3-N seat
  addAABBCollider(-626.5, 0.9, -14, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -627.90, 0.35, -14.00, 0.50, 0.70, 1.20); // MM-2175 exedra-bench-3-N leg-L
  addAABBCollider(-627.9, 0.35, -14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -625.10, 0.35, -14.00, 0.50, 0.70, 1.20); // MM-2176 exedra-bench-3-N leg-R
  addAABBCollider(-625.1, 0.35, -14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -626.50, 0.90, 14.00, 3.60, 0.35, 1.40); // MM-2177 exedra-bench-3-S seat
  addAABBCollider(-626.5, 0.9, 14, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -627.90, 0.35, 14.00, 0.50, 0.70, 1.20); // MM-2178 exedra-bench-3-S leg-L
  addAABBCollider(-627.9, 0.35, 14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -625.10, 0.35, 14.00, 0.50, 0.70, 1.20); // MM-2179 exedra-bench-3-S leg-R
  addAABBCollider(-625.1, 0.35, 14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -622.00, 0.90, -14.00, 3.60, 0.35, 1.40); // MM-2180 exedra-bench-4-N seat
  addAABBCollider(-622, 0.9, -14, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -623.40, 0.35, -14.00, 0.50, 0.70, 1.20); // MM-2181 exedra-bench-4-N leg-L
  addAABBCollider(-623.4, 0.35, -14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -620.60, 0.35, -14.00, 0.50, 0.70, 1.20); // MM-2182 exedra-bench-4-N leg-R
  addAABBCollider(-620.6, 0.35, -14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -622.00, 0.90, 14.00, 3.60, 0.35, 1.40); // MM-2183 exedra-bench-4-S seat
  addAABBCollider(-622, 0.9, 14, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -623.40, 0.35, 14.00, 0.50, 0.70, 1.20); // MM-2184 exedra-bench-4-S leg-L
  addAABBCollider(-623.4, 0.35, 14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -620.60, 0.35, 14.00, 0.50, 0.70, 1.20); // MM-2185 exedra-bench-4-S leg-R
  addAABBCollider(-620.6, 0.35, 14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -617.50, 0.90, -14.00, 3.60, 0.35, 1.40); // MM-2186 exedra-bench-5-N seat
  addAABBCollider(-617.5, 0.9, -14, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -618.90, 0.35, -14.00, 0.50, 0.70, 1.20); // MM-2187 exedra-bench-5-N leg-L
  addAABBCollider(-618.9, 0.35, -14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -616.10, 0.35, -14.00, 0.50, 0.70, 1.20); // MM-2188 exedra-bench-5-N leg-R
  addAABBCollider(-616.1, 0.35, -14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -617.50, 0.90, 14.00, 3.60, 0.35, 1.40); // MM-2189 exedra-bench-5-S seat
  addAABBCollider(-617.5, 0.9, 14, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -618.90, 0.35, 14.00, 0.50, 0.70, 1.20); // MM-2190 exedra-bench-5-S leg-L
  addAABBCollider(-618.9, 0.35, 14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -616.10, 0.35, 14.00, 0.50, 0.70, 1.20); // MM-2191 exedra-bench-5-S leg-R
  addAABBCollider(-616.1, 0.35, 14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -613.00, 0.90, -14.00, 3.60, 0.35, 1.40); // MM-2192 exedra-bench-6-N seat
  addAABBCollider(-613, 0.9, -14, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -614.40, 0.35, -14.00, 0.50, 0.70, 1.20); // MM-2193 exedra-bench-6-N leg-L
  addAABBCollider(-614.4, 0.35, -14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -611.60, 0.35, -14.00, 0.50, 0.70, 1.20); // MM-2194 exedra-bench-6-N leg-R
  addAABBCollider(-611.6, 0.35, -14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -613.00, 0.90, 14.00, 3.60, 0.35, 1.40); // MM-2195 exedra-bench-6-S seat
  addAABBCollider(-613, 0.9, 14, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -614.40, 0.35, 14.00, 0.50, 0.70, 1.20); // MM-2196 exedra-bench-6-S leg-L
  addAABBCollider(-614.4, 0.35, 14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -611.60, 0.35, 14.00, 0.50, 0.70, 1.20); // MM-2197 exedra-bench-6-S leg-R
  addAABBCollider(-611.6, 0.35, 14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -608.50, 0.90, -14.00, 3.60, 0.35, 1.40); // MM-2198 exedra-bench-7-N seat
  addAABBCollider(-608.5, 0.9, -14, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -609.90, 0.35, -14.00, 0.50, 0.70, 1.20); // MM-2199 exedra-bench-7-N leg-L
  addAABBCollider(-609.9, 0.35, -14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -607.10, 0.35, -14.00, 0.50, 0.70, 1.20); // MM-2200 exedra-bench-7-N leg-R
  addAABBCollider(-607.1, 0.35, -14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -608.50, 0.90, 14.00, 3.60, 0.35, 1.40); // MM-2201 exedra-bench-7-S seat
  addAABBCollider(-608.5, 0.9, 14, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -609.90, 0.35, 14.00, 0.50, 0.70, 1.20); // MM-2202 exedra-bench-7-S leg-L
  addAABBCollider(-609.9, 0.35, 14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -607.10, 0.35, 14.00, 0.50, 0.70, 1.20); // MM-2203 exedra-bench-7-S leg-R
  addAABBCollider(-607.1, 0.35, 14, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addSphere(M.foliage, -648.00, 1.80, -24.00, 3.00, 2.20, 3.00); // MM-2204 exedra-wreath-planter-N-0 crown
  addSphere(M.foliage, -648.00, 1.80, 24.00, 3.00, 2.20, 3.00); // MM-2205 exedra-wreath-planter-S-0 crown
  addCyl(M.marbleDark, -648.00, 0.50, -24.00, 2.00, 1.00); // MM-2206 exedra-wreath-planter-N-0 urn
  addCyl(M.marbleDark, -648.00, 0.50, 24.00, 2.00, 1.00); // MM-2207 exedra-wreath-planter-S-0 urn
  addSphere(M.foliage, -641.00, 1.80, -24.00, 3.00, 2.20, 3.00); // MM-2208 exedra-wreath-planter-N-1 crown
  addSphere(M.foliage, -641.00, 1.80, 24.00, 3.00, 2.20, 3.00); // MM-2209 exedra-wreath-planter-S-1 crown
  addCyl(M.marbleDark, -641.00, 0.50, -24.00, 2.00, 1.00); // MM-2210 exedra-wreath-planter-N-1 urn
  addCyl(M.marbleDark, -641.00, 0.50, 24.00, 2.00, 1.00); // MM-2211 exedra-wreath-planter-S-1 urn
  addSphere(M.foliage, -634.00, 1.80, -24.00, 3.00, 2.20, 3.00); // MM-2212 exedra-wreath-planter-N-2 crown
  addSphere(M.foliage, -634.00, 1.80, 24.00, 3.00, 2.20, 3.00); // MM-2213 exedra-wreath-planter-S-2 crown
  addCyl(M.marbleDark, -634.00, 0.50, -24.00, 2.00, 1.00); // MM-2214 exedra-wreath-planter-N-2 urn
  addCyl(M.marbleDark, -634.00, 0.50, 24.00, 2.00, 1.00); // MM-2215 exedra-wreath-planter-S-2 urn
  addSphere(M.foliage, -627.00, 1.80, -24.00, 3.00, 2.20, 3.00); // MM-2216 exedra-wreath-planter-N-3 crown
  addSphere(M.foliage, -627.00, 1.80, 24.00, 3.00, 2.20, 3.00); // MM-2217 exedra-wreath-planter-S-3 crown
  addCyl(M.marbleDark, -627.00, 0.50, -24.00, 2.00, 1.00); // MM-2218 exedra-wreath-planter-N-3 urn
  addCyl(M.marbleDark, -627.00, 0.50, 24.00, 2.00, 1.00); // MM-2219 exedra-wreath-planter-S-3 urn
  addSphere(M.foliage, -620.00, 1.80, -24.00, 3.00, 2.20, 3.00); // MM-2220 exedra-wreath-planter-N-4 crown
  addSphere(M.foliage, -620.00, 1.80, 24.00, 3.00, 2.20, 3.00); // MM-2221 exedra-wreath-planter-S-4 crown
  addCyl(M.marbleDark, -620.00, 0.50, -24.00, 2.00, 1.00); // MM-2222 exedra-wreath-planter-N-4 urn
  addCyl(M.marbleDark, -620.00, 0.50, 24.00, 2.00, 1.00); // MM-2223 exedra-wreath-planter-S-4 urn
  addSphere(M.foliage, -613.00, 1.80, -24.00, 3.00, 2.20, 3.00); // MM-2224 exedra-wreath-planter-N-5 crown
  addSphere(M.foliage, -613.00, 1.80, 24.00, 3.00, 2.20, 3.00); // MM-2225 exedra-wreath-planter-S-5 crown
  addCyl(M.marbleDark, -613.00, 0.50, -24.00, 2.00, 1.00); // MM-2226 exedra-wreath-planter-N-5 urn
  addCyl(M.marbleDark, -613.00, 0.50, 24.00, 2.00, 1.00); // MM-2227 exedra-wreath-planter-S-5 urn
  addBox(M.marbleDark, -60.00, 1.50, -80.00, 44.00, 3.00, 3.00, 0, true, { kind: 'civic' }); // MM-2228 flank-memorial-FNE wall-mass
  addBox(M.marble, -60.00, 3.30, -80.00, 45.00, 0.70, 3.60); // MM-2229 flank-memorial-FNE wall-cap
  addAABBCollider(-60, 3.3, -80, 45, 0.7, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -79.25, 1.80, -78.40, 4.20, 0.30, 0.15)); // MM-2230 flank-memorial-FNE engraved-band-0
  H(addBox(M.winGold, -79.25, 1.10, -78.40, 4.20, 0.30, 0.15)); // MM-2231 flank-memorial-FNE engraved-base-0
  H(addBox(M.steel, -79.25, 0.40, -77.40, 4.60, 0.25, 0.60)); // MM-2232 flank-memorial-FNE footlight-0
  H(addBox(M.winGold, -73.75, 1.80, -78.40, 4.20, 0.30, 0.15)); // MM-2233 flank-memorial-FNE engraved-band-1
  H(addBox(M.winGold, -73.75, 1.10, -78.40, 4.20, 0.30, 0.15)); // MM-2234 flank-memorial-FNE engraved-base-1
  H(addBox(M.steel, -73.75, 0.40, -77.40, 4.60, 0.25, 0.60)); // MM-2235 flank-memorial-FNE footlight-1
  H(addBox(M.winGold, -68.25, 1.80, -78.40, 4.20, 0.30, 0.15)); // MM-2236 flank-memorial-FNE engraved-band-2
  H(addBox(M.winGold, -68.25, 1.10, -78.40, 4.20, 0.30, 0.15)); // MM-2237 flank-memorial-FNE engraved-base-2
  H(addBox(M.steel, -68.25, 0.40, -77.40, 4.60, 0.25, 0.60)); // MM-2238 flank-memorial-FNE footlight-2
  H(addBox(M.winGold, -62.75, 1.80, -78.40, 4.20, 0.30, 0.15)); // MM-2239 flank-memorial-FNE engraved-band-3
  H(addBox(M.winGold, -62.75, 1.10, -78.40, 4.20, 0.30, 0.15)); // MM-2240 flank-memorial-FNE engraved-base-3
  H(addBox(M.steel, -62.75, 0.40, -77.40, 4.60, 0.25, 0.60)); // MM-2241 flank-memorial-FNE footlight-3
  H(addBox(M.winGold, -57.25, 1.80, -78.40, 4.20, 0.30, 0.15)); // MM-2242 flank-memorial-FNE engraved-band-4
  H(addBox(M.winGold, -57.25, 1.10, -78.40, 4.20, 0.30, 0.15)); // MM-2243 flank-memorial-FNE engraved-base-4
  H(addBox(M.steel, -57.25, 0.40, -77.40, 4.60, 0.25, 0.60)); // MM-2244 flank-memorial-FNE footlight-4
  H(addBox(M.winGold, -51.75, 1.80, -78.40, 4.20, 0.30, 0.15)); // MM-2245 flank-memorial-FNE engraved-band-5
  H(addBox(M.winGold, -51.75, 1.10, -78.40, 4.20, 0.30, 0.15)); // MM-2246 flank-memorial-FNE engraved-base-5
  H(addBox(M.steel, -51.75, 0.40, -77.40, 4.60, 0.25, 0.60)); // MM-2247 flank-memorial-FNE footlight-5
  H(addBox(M.winGold, -46.25, 1.80, -78.40, 4.20, 0.30, 0.15)); // MM-2248 flank-memorial-FNE engraved-band-6
  H(addBox(M.winGold, -46.25, 1.10, -78.40, 4.20, 0.30, 0.15)); // MM-2249 flank-memorial-FNE engraved-base-6
  H(addBox(M.steel, -46.25, 0.40, -77.40, 4.60, 0.25, 0.60)); // MM-2250 flank-memorial-FNE footlight-6
  H(addBox(M.winGold, -40.75, 1.80, -78.40, 4.20, 0.30, 0.15)); // MM-2251 flank-memorial-FNE engraved-band-7
  H(addBox(M.winGold, -40.75, 1.10, -78.40, 4.20, 0.30, 0.15)); // MM-2252 flank-memorial-FNE engraved-base-7
  H(addBox(M.steel, -40.75, 0.40, -77.40, 4.60, 0.25, 0.60)); // MM-2253 flank-memorial-FNE footlight-7
  addBox(M.marble, -84.00, 3.00, -80.00, 4.00, 6.00, 5.00); // MM-2254 flank-memorial-FNE pylon-W
  addAABBCollider(-84, 3, -80, 4, 6, 5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -36.00, 3.00, -80.00, 4.00, 6.00, 5.00); // MM-2255 flank-memorial-FNE pylon-E
  addAABBCollider(-36, 3, -80, 4, 6, 5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addSphere(M.lampGlow, -84.00, 6.60, -80.00, 1.20, 1.20, 1.20); // MM-2256 flank-memorial-FNE flame-W
  addSphere(M.lampGlow, -36.00, 6.60, -80.00, 1.20, 1.20, 1.20); // MM-2257 flank-memorial-FNE flame-E
  addBox(M.marbleDark, -60.00, 1.50, 80.00, 44.00, 3.00, 3.00, 0, true, { kind: 'civic' }); // MM-2258 flank-memorial-FSE wall-mass
  addBox(M.marble, -60.00, 3.30, 80.00, 45.00, 0.70, 3.60); // MM-2259 flank-memorial-FSE wall-cap
  addAABBCollider(-60, 3.3, 80, 45, 0.7, 3.6, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  H(addBox(M.winGold, -79.25, 1.80, 81.60, 4.20, 0.30, 0.15)); // MM-2260 flank-memorial-FSE engraved-band-0
  H(addBox(M.winGold, -79.25, 1.10, 81.60, 4.20, 0.30, 0.15)); // MM-2261 flank-memorial-FSE engraved-base-0
  H(addBox(M.steel, -79.25, 0.40, 82.60, 4.60, 0.25, 0.60)); // MM-2262 flank-memorial-FSE footlight-0
  H(addBox(M.winGold, -73.75, 1.80, 81.60, 4.20, 0.30, 0.15)); // MM-2263 flank-memorial-FSE engraved-band-1
  H(addBox(M.winGold, -73.75, 1.10, 81.60, 4.20, 0.30, 0.15)); // MM-2264 flank-memorial-FSE engraved-base-1
  H(addBox(M.steel, -73.75, 0.40, 82.60, 4.60, 0.25, 0.60)); // MM-2265 flank-memorial-FSE footlight-1
  H(addBox(M.winGold, -68.25, 1.80, 81.60, 4.20, 0.30, 0.15)); // MM-2266 flank-memorial-FSE engraved-band-2
  H(addBox(M.winGold, -68.25, 1.10, 81.60, 4.20, 0.30, 0.15)); // MM-2267 flank-memorial-FSE engraved-base-2
  H(addBox(M.steel, -68.25, 0.40, 82.60, 4.60, 0.25, 0.60)); // MM-2268 flank-memorial-FSE footlight-2
  H(addBox(M.winGold, -62.75, 1.80, 81.60, 4.20, 0.30, 0.15)); // MM-2269 flank-memorial-FSE engraved-band-3
  H(addBox(M.winGold, -62.75, 1.10, 81.60, 4.20, 0.30, 0.15)); // MM-2270 flank-memorial-FSE engraved-base-3
  H(addBox(M.steel, -62.75, 0.40, 82.60, 4.60, 0.25, 0.60)); // MM-2271 flank-memorial-FSE footlight-3
  H(addBox(M.winGold, -57.25, 1.80, 81.60, 4.20, 0.30, 0.15)); // MM-2272 flank-memorial-FSE engraved-band-4
  H(addBox(M.winGold, -57.25, 1.10, 81.60, 4.20, 0.30, 0.15)); // MM-2273 flank-memorial-FSE engraved-base-4
  H(addBox(M.steel, -57.25, 0.40, 82.60, 4.60, 0.25, 0.60)); // MM-2274 flank-memorial-FSE footlight-4
  H(addBox(M.winGold, -51.75, 1.80, 81.60, 4.20, 0.30, 0.15)); // MM-2275 flank-memorial-FSE engraved-band-5
  H(addBox(M.winGold, -51.75, 1.10, 81.60, 4.20, 0.30, 0.15)); // MM-2276 flank-memorial-FSE engraved-base-5
  H(addBox(M.steel, -51.75, 0.40, 82.60, 4.60, 0.25, 0.60)); // MM-2277 flank-memorial-FSE footlight-5
  H(addBox(M.winGold, -46.25, 1.80, 81.60, 4.20, 0.30, 0.15)); // MM-2278 flank-memorial-FSE engraved-band-6
  H(addBox(M.winGold, -46.25, 1.10, 81.60, 4.20, 0.30, 0.15)); // MM-2279 flank-memorial-FSE engraved-base-6
  H(addBox(M.steel, -46.25, 0.40, 82.60, 4.60, 0.25, 0.60)); // MM-2280 flank-memorial-FSE footlight-6
  H(addBox(M.winGold, -40.75, 1.80, 81.60, 4.20, 0.30, 0.15)); // MM-2281 flank-memorial-FSE engraved-band-7
  H(addBox(M.winGold, -40.75, 1.10, 81.60, 4.20, 0.30, 0.15)); // MM-2282 flank-memorial-FSE engraved-base-7
  H(addBox(M.steel, -40.75, 0.40, 82.60, 4.60, 0.25, 0.60)); // MM-2283 flank-memorial-FSE footlight-7
  addBox(M.marble, -84.00, 3.00, 80.00, 4.00, 6.00, 5.00); // MM-2284 flank-memorial-FSE pylon-W
  addAABBCollider(-84, 3, 80, 4, 6, 5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marble, -36.00, 3.00, 80.00, 4.00, 6.00, 5.00); // MM-2285 flank-memorial-FSE pylon-E
  addAABBCollider(-36, 3, 80, 4, 6, 5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addSphere(M.lampGlow, -84.00, 6.60, 80.00, 1.20, 1.20, 1.20); // MM-2286 flank-memorial-FSE flame-W
  addSphere(M.lampGlow, -36.00, 6.60, 80.00, 1.20, 1.20, 1.20); // MM-2287 flank-memorial-FSE flame-E
  }
  stats.memorials = 3;

  // ============ 5. LAWN TERRACES (stepped lawns + railings + signage) ============
  addBox(M.grass, -80.00, 0.10, 0.00, 46.00, 0.40, 60.00); // MM-2288 terrace-0 lawn-platform
  addSurfaceBox(-80, 0.1, 0, 46, 0.4, 60); // MM-COLLIDER walkable top
  addBox(M.concrete, -104.00, 0.50, 0.00, 2.00, 1.60, 60.00); // MM-2289 terrace-0 retaining-wall-W
  addAABBCollider(-104, 0.5, 0, 2, 1.6, 60, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -104.00, 1.50, 0.00, 2.60, 0.50, 61.00); // MM-2290 terrace-0 retaining-cap
  addAABBCollider(-104, 1.5, 0, 2.6, 0.5, 61, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.sidewalk, -56.00, 0.30, 0.00, 3.20, 0.40, 10.00); // MM-2291 terrace-0 stair-E-0
  addSurfaceBox(-56, 0.3, 0, 3.2, 0.4, 10); // MM-COLLIDER walkable top
  addBox(M.sidewalk, -54.40, 0.70, 0.00, 3.20, 0.40, 10.00); // MM-2292 terrace-0 stair-E-1
  addSurfaceBox(-54.4, 0.7, 0, 3.2, 0.4, 10); // MM-COLLIDER walkable top
  addBox(M.sidewalk, -52.80, 1.10, 0.00, 3.20, 0.40, 10.00); // MM-2293 terrace-0 stair-E-2
  addSurfaceBox(-52.8, 1.1, 0, 3.2, 0.4, 10); // MM-COLLIDER walkable top
  addBox(M.sidewalk, -80.00, 0.35, 20.00, 8.00, 0.30, 20.00); // MM-2294 terrace-0 path-N
  addSurfaceBox(-80, 0.35, 20, 8, 0.3, 20); // MM-COLLIDER walkable top
  addBox(M.sidewalk, -80.00, 0.35, -20.00, 8.00, 0.30, 20.00); // MM-2295 terrace-0 path-S
  addSurfaceBox(-80, 0.35, -20, 8, 0.3, 20); // MM-COLLIDER walkable top
  if (BD >= 2) {
  H(addCyl(M.steel, -104.00, 2.60, -28.50, 0.22, 1.10)); // MM-2296 terrace-0 rail-post-00
  H(addCyl(M.steel, -104.00, 2.60, -25.50, 0.22, 1.10)); // MM-2297 terrace-0 rail-post-01
  H(addCyl(M.steel, -104.00, 2.60, -22.50, 0.22, 1.10)); // MM-2298 terrace-0 rail-post-02
  H(addCyl(M.steel, -104.00, 2.60, -19.50, 0.22, 1.10)); // MM-2299 terrace-0 rail-post-03
  H(addCyl(M.steel, -104.00, 2.60, -16.50, 0.22, 1.10)); // MM-2300 terrace-0 rail-post-04
  H(addCyl(M.steel, -104.00, 2.60, -13.50, 0.22, 1.10)); // MM-2301 terrace-0 rail-post-05
  H(addCyl(M.steel, -104.00, 2.60, -10.50, 0.22, 1.10)); // MM-2302 terrace-0 rail-post-06
  H(addCyl(M.steel, -104.00, 2.60, -7.50, 0.22, 1.10)); // MM-2303 terrace-0 rail-post-07
  H(addCyl(M.steel, -104.00, 2.60, -4.50, 0.22, 1.10)); // MM-2304 terrace-0 rail-post-08
  H(addCyl(M.steel, -104.00, 2.60, -1.50, 0.22, 1.10)); // MM-2305 terrace-0 rail-post-09
  H(addCyl(M.steel, -104.00, 2.60, 1.50, 0.22, 1.10)); // MM-2306 terrace-0 rail-post-10
  H(addCyl(M.steel, -104.00, 2.60, 4.50, 0.22, 1.10)); // MM-2307 terrace-0 rail-post-11
  H(addCyl(M.steel, -104.00, 2.60, 7.50, 0.22, 1.10)); // MM-2308 terrace-0 rail-post-12
  H(addCyl(M.steel, -104.00, 2.60, 10.50, 0.22, 1.10)); // MM-2309 terrace-0 rail-post-13
  H(addCyl(M.steel, -104.00, 2.60, 13.50, 0.22, 1.10)); // MM-2310 terrace-0 rail-post-14
  H(addCyl(M.steel, -104.00, 2.60, 16.50, 0.22, 1.10)); // MM-2311 terrace-0 rail-post-15
  H(addCyl(M.steel, -104.00, 2.60, 19.50, 0.22, 1.10)); // MM-2312 terrace-0 rail-post-16
  H(addCyl(M.steel, -104.00, 2.60, 22.50, 0.22, 1.10)); // MM-2313 terrace-0 rail-post-17
  H(addCyl(M.steel, -104.00, 2.60, 25.50, 0.22, 1.10)); // MM-2314 terrace-0 rail-post-18
  H(addCyl(M.steel, -104.00, 2.60, 28.50, 0.22, 1.10)); // MM-2315 terrace-0 rail-post-19
  H(addBox(M.steel, -104.00, 3.20, 0.00, 0.25, 0.20, 60.00)); // MM-2316 terrace-0 rail-top
  H(addBox(M.steel, -104.00, 2.70, 0.00, 0.20, 0.15, 60.00)); // MM-2317 terrace-0 rail-mid
  addSphere(M.foliage, -94.00, 1.05, -26.00, 2.60, 1.80, 2.00); // MM-2318 terrace-0 hedge-N-0 // MM-SEATED
  addSphere(M.foliage, -94.00, 1.05, 26.00, 2.60, 1.80, 2.00); // MM-2319 terrace-0 hedge-S-0 // MM-SEATED
  addSphere(M.foliage, -88.40, 1.05, -26.00, 2.60, 1.80, 2.00); // MM-2320 terrace-0 hedge-N-1 // MM-SEATED
  addSphere(M.foliage, -88.40, 1.05, 26.00, 2.60, 1.80, 2.00); // MM-2321 terrace-0 hedge-S-1 // MM-SEATED
  addSphere(M.foliage, -82.80, 1.05, -26.00, 2.60, 1.80, 2.00); // MM-2322 terrace-0 hedge-N-2 // MM-SEATED
  addSphere(M.foliage, -82.80, 1.05, 26.00, 2.60, 1.80, 2.00); // MM-2323 terrace-0 hedge-S-2 // MM-SEATED
  addSphere(M.foliage, -77.20, 1.05, -26.00, 2.60, 1.80, 2.00); // MM-2324 terrace-0 hedge-N-3 // MM-SEATED
  addSphere(M.foliage, -77.20, 1.05, 26.00, 2.60, 1.80, 2.00); // MM-2325 terrace-0 hedge-S-3 // MM-SEATED
  addSphere(M.foliage, -71.60, 1.05, -26.00, 2.60, 1.80, 2.00); // MM-2326 terrace-0 hedge-N-4 // MM-SEATED
  addSphere(M.foliage, -71.60, 1.05, 26.00, 2.60, 1.80, 2.00); // MM-2327 terrace-0 hedge-S-4 // MM-SEATED
  addSphere(M.foliage, -66.00, 1.05, -26.00, 2.60, 1.80, 2.00); // MM-2328 terrace-0 hedge-N-5 // MM-SEATED
  addSphere(M.foliage, -66.00, 1.05, 26.00, 2.60, 1.80, 2.00); // MM-2329 terrace-0 hedge-S-5 // MM-SEATED
  addBox(M.concrete, -92.00, 0.50, 8.00, 5.00, 0.50, 3.00); // MM-2330 terrace-0 flowerbed-0 soil
  addAABBCollider(-92, 0.5, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, -93.20, 1.20, 8.00, 1.40, 1.00, 1.40)); // MM-2331 terrace-0 flowerbed-0 bloom-A
  H(addSphere(M.neonPink, -90.80, 1.20, 8.00, 1.40, 1.00, 1.40)); // MM-2332 terrace-0 flowerbed-0 bloom-B
  H(addBox(M.marbleDark, -92.00, 0.85, 8.00, 5.40, 0.25, 3.40)); // MM-2333 terrace-0 flowerbed-0 edging
  addBox(M.concrete, -84.00, 0.50, 8.00, 5.00, 0.50, 3.00); // MM-2334 terrace-0 flowerbed-1 soil
  addAABBCollider(-84, 0.5, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, -85.20, 1.20, 8.00, 1.40, 1.00, 1.40)); // MM-2335 terrace-0 flowerbed-1 bloom-A
  H(addSphere(M.neonPink, -82.80, 1.20, 8.00, 1.40, 1.00, 1.40)); // MM-2336 terrace-0 flowerbed-1 bloom-B
  H(addBox(M.marbleDark, -84.00, 0.85, 8.00, 5.40, 0.25, 3.40)); // MM-2337 terrace-0 flowerbed-1 edging
  addBox(M.concrete, -76.00, 0.50, 8.00, 5.00, 0.50, 3.00); // MM-2338 terrace-0 flowerbed-2 soil
  addAABBCollider(-76, 0.5, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, -77.20, 1.20, 8.00, 1.40, 1.00, 1.40)); // MM-2339 terrace-0 flowerbed-2 bloom-A
  H(addSphere(M.neonPink, -74.80, 1.20, 8.00, 1.40, 1.00, 1.40)); // MM-2340 terrace-0 flowerbed-2 bloom-B
  H(addBox(M.marbleDark, -76.00, 0.85, 8.00, 5.40, 0.25, 3.40)); // MM-2341 terrace-0 flowerbed-2 edging
  addBox(M.concrete, -68.00, 0.50, 8.00, 5.00, 0.50, 3.00); // MM-2342 terrace-0 flowerbed-3 soil
  addAABBCollider(-68, 0.5, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, -69.20, 1.20, 8.00, 1.40, 1.00, 1.40)); // MM-2343 terrace-0 flowerbed-3 bloom-A
  H(addSphere(M.neonPink, -66.80, 1.20, 8.00, 1.40, 1.00, 1.40)); // MM-2344 terrace-0 flowerbed-3 bloom-B
  H(addBox(M.marbleDark, -68.00, 0.85, 8.00, 5.40, 0.25, 3.40)); // MM-2345 terrace-0 flowerbed-3 edging
  H(addBox(M.cobble, -98.00, 0.35, -12.00, 14.00, 0.20, 16.00)); // MM-2346 terrace-0 checker-inlay-0
  H(addBox(M.grass, -80.00, 0.35, -12.00, 14.00, 0.20, 16.00)); // MM-2347 terrace-0 checker-inlay-1
  H(addBox(M.cobble, -62.00, 0.35, -12.00, 14.00, 0.20, 16.00)); // MM-2348 terrace-0 checker-inlay-2
  H(addBox(M.grass, -98.00, 0.35, 12.00, 14.00, 0.20, 16.00)); // MM-2349 terrace-0 checker-inlay-3
  H(addBox(M.cobble, -80.00, 0.35, 12.00, 14.00, 0.20, 16.00)); // MM-2350 terrace-0 checker-inlay-4
  H(addBox(M.grass, -62.00, 0.35, 12.00, 14.00, 0.20, 16.00)); // MM-2351 terrace-0 checker-inlay-5
  }
  addBox(M.steel, -62.00, 2.00, -26.00, 0.40, 4.00, 0.40); // MM-2352 terrace-0 sign-post
  addAABBCollider(-62, 2, -26, 0.4, 4, 0.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -62.00, 3.20, -26.00, 3.00, 1.60, 0.20); // MM-2353 terrace-0 sign-panel
  H(addBox(M.neonCyan, -62.00, 4.20, -26.00, 3.40, 0.30, 0.30)); // MM-2354 terrace-0 sign-header
  addCyl(M.trunk, -90.00, 2.00, -18.00, 0.50, 4.00); // MM-2355 terrace-0 tree-W trunk
  addAABBCollider(-90, 2, -18, 0.65, 4, 0.65, { kind: 'tree', vaultable: false }); // MM-COLLIDER
  addSphere(M.foliage, -90.00, 5.00, -18.00, 4.00, 3.00, 4.00); // MM-2356 terrace-0 tree-W crown
  addCyl(M.trunk, -70.00, 2.00, 18.00, 0.50, 4.00); // MM-2357 terrace-0 tree-E trunk
  addAABBCollider(-70, 2, 18, 0.65, 4, 0.65, { kind: 'tree', vaultable: false }); // MM-COLLIDER
  addSphere(M.blossom, -70.00, 5.00, 18.00, 4.00, 3.00, 4.00); // MM-2358 terrace-0 tree-E crown
  stats.terraces += 1; // MM terrace-0 complete
  addBox(M.grass, -20.00, 1.30, 0.00, 46.00, 0.40, 60.00); // MM-2359 terrace-1 lawn-platform
  addSurfaceBox(-20, 1.3, 0, 46, 0.4, 60); // MM-COLLIDER walkable top
  addBox(M.concrete, -44.00, 1.70, 0.00, 2.00, 2.80, 60.00); // MM-2360 terrace-1 retaining-wall-W
  addAABBCollider(-44, 1.7, 0, 2, 2.8, 60, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -44.00, 2.70, 0.00, 2.60, 0.50, 61.00); // MM-2361 terrace-1 retaining-cap
  addAABBCollider(-44, 2.7, 0, 2.6, 0.5, 61, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.sidewalk, 4.00, 1.50, 0.00, 3.20, 0.40, 10.00); // MM-2362 terrace-1 stair-E-0
  addSurfaceBox(4, 1.5, 0, 3.2, 0.4, 10); // MM-COLLIDER walkable top
  addBox(M.sidewalk, 5.60, 1.90, 0.00, 3.20, 0.40, 10.00); // MM-2363 terrace-1 stair-E-1
  addSurfaceBox(5.6, 1.9, 0, 3.2, 0.4, 10); // MM-COLLIDER walkable top
  addBox(M.sidewalk, 7.20, 2.30, 0.00, 3.20, 0.40, 10.00); // MM-2364 terrace-1 stair-E-2
  addSurfaceBox(7.2, 2.3, 0, 3.2, 0.4, 10); // MM-COLLIDER walkable top
  addBox(M.sidewalk, -20.00, 1.55, 20.00, 8.00, 0.30, 20.00); // MM-2365 terrace-1 path-N
  addSurfaceBox(-20, 1.55, 20, 8, 0.3, 20); // MM-COLLIDER walkable top
  addBox(M.sidewalk, -20.00, 1.55, -20.00, 8.00, 0.30, 20.00); // MM-2366 terrace-1 path-S
  addSurfaceBox(-20, 1.55, -20, 8, 0.3, 20); // MM-COLLIDER walkable top
  if (BD >= 2) {
  H(addCyl(M.steel, -44.00, 3.80, -28.50, 0.22, 1.10)); // MM-2367 terrace-1 rail-post-00
  H(addCyl(M.steel, -44.00, 3.80, -25.50, 0.22, 1.10)); // MM-2368 terrace-1 rail-post-01
  H(addCyl(M.steel, -44.00, 3.80, -22.50, 0.22, 1.10)); // MM-2369 terrace-1 rail-post-02
  H(addCyl(M.steel, -44.00, 3.80, -19.50, 0.22, 1.10)); // MM-2370 terrace-1 rail-post-03
  H(addCyl(M.steel, -44.00, 3.80, -16.50, 0.22, 1.10)); // MM-2371 terrace-1 rail-post-04
  H(addCyl(M.steel, -44.00, 3.80, -13.50, 0.22, 1.10)); // MM-2372 terrace-1 rail-post-05
  H(addCyl(M.steel, -44.00, 3.80, -10.50, 0.22, 1.10)); // MM-2373 terrace-1 rail-post-06
  H(addCyl(M.steel, -44.00, 3.80, -7.50, 0.22, 1.10)); // MM-2374 terrace-1 rail-post-07
  H(addCyl(M.steel, -44.00, 3.80, -4.50, 0.22, 1.10)); // MM-2375 terrace-1 rail-post-08
  H(addCyl(M.steel, -44.00, 3.80, -1.50, 0.22, 1.10)); // MM-2376 terrace-1 rail-post-09
  H(addCyl(M.steel, -44.00, 3.80, 1.50, 0.22, 1.10)); // MM-2377 terrace-1 rail-post-10
  H(addCyl(M.steel, -44.00, 3.80, 4.50, 0.22, 1.10)); // MM-2378 terrace-1 rail-post-11
  H(addCyl(M.steel, -44.00, 3.80, 7.50, 0.22, 1.10)); // MM-2379 terrace-1 rail-post-12
  H(addCyl(M.steel, -44.00, 3.80, 10.50, 0.22, 1.10)); // MM-2380 terrace-1 rail-post-13
  H(addCyl(M.steel, -44.00, 3.80, 13.50, 0.22, 1.10)); // MM-2381 terrace-1 rail-post-14
  H(addCyl(M.steel, -44.00, 3.80, 16.50, 0.22, 1.10)); // MM-2382 terrace-1 rail-post-15
  H(addCyl(M.steel, -44.00, 3.80, 19.50, 0.22, 1.10)); // MM-2383 terrace-1 rail-post-16
  H(addCyl(M.steel, -44.00, 3.80, 22.50, 0.22, 1.10)); // MM-2384 terrace-1 rail-post-17
  H(addCyl(M.steel, -44.00, 3.80, 25.50, 0.22, 1.10)); // MM-2385 terrace-1 rail-post-18
  H(addCyl(M.steel, -44.00, 3.80, 28.50, 0.22, 1.10)); // MM-2386 terrace-1 rail-post-19
  H(addBox(M.steel, -44.00, 4.40, 0.00, 0.25, 0.20, 60.00)); // MM-2387 terrace-1 rail-top
  H(addBox(M.steel, -44.00, 3.90, 0.00, 0.20, 0.15, 60.00)); // MM-2388 terrace-1 rail-mid
  addSphere(M.foliage, -34.00, 2.25, -26.00, 2.60, 1.80, 2.00); // MM-2389 terrace-1 hedge-N-0 // MM-SEATED
  addSphere(M.foliage, -34.00, 2.25, 26.00, 2.60, 1.80, 2.00); // MM-2390 terrace-1 hedge-S-0 // MM-SEATED
  addSphere(M.foliage, -28.40, 2.25, -26.00, 2.60, 1.80, 2.00); // MM-2391 terrace-1 hedge-N-1 // MM-SEATED
  addSphere(M.foliage, -28.40, 2.25, 26.00, 2.60, 1.80, 2.00); // MM-2392 terrace-1 hedge-S-1 // MM-SEATED
  addSphere(M.foliage, -22.80, 2.25, -26.00, 2.60, 1.80, 2.00); // MM-2393 terrace-1 hedge-N-2 // MM-SEATED
  addSphere(M.foliage, -22.80, 2.25, 26.00, 2.60, 1.80, 2.00); // MM-2394 terrace-1 hedge-S-2 // MM-SEATED
  addSphere(M.foliage, -17.20, 2.25, -26.00, 2.60, 1.80, 2.00); // MM-2395 terrace-1 hedge-N-3 // MM-SEATED
  addSphere(M.foliage, -17.20, 2.25, 26.00, 2.60, 1.80, 2.00); // MM-2396 terrace-1 hedge-S-3 // MM-SEATED
  addSphere(M.foliage, -11.60, 2.25, -26.00, 2.60, 1.80, 2.00); // MM-2397 terrace-1 hedge-N-4 // MM-SEATED
  addSphere(M.foliage, -11.60, 2.25, 26.00, 2.60, 1.80, 2.00); // MM-2398 terrace-1 hedge-S-4 // MM-SEATED
  addSphere(M.foliage, -6.00, 2.25, -26.00, 2.60, 1.80, 2.00); // MM-2399 terrace-1 hedge-N-5 // MM-SEATED
  addSphere(M.foliage, -6.00, 2.25, 26.00, 2.60, 1.80, 2.00); // MM-2400 terrace-1 hedge-S-5 // MM-SEATED
  addBox(M.concrete, -32.00, 1.70, 8.00, 5.00, 0.50, 3.00); // MM-2401 terrace-1 flowerbed-0 soil
  addAABBCollider(-32, 1.7, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, -33.20, 2.40, 8.00, 1.40, 1.00, 1.40)); // MM-2402 terrace-1 flowerbed-0 bloom-A
  H(addSphere(M.neonPink, -30.80, 2.40, 8.00, 1.40, 1.00, 1.40)); // MM-2403 terrace-1 flowerbed-0 bloom-B
  H(addBox(M.marbleDark, -32.00, 2.05, 8.00, 5.40, 0.25, 3.40)); // MM-2404 terrace-1 flowerbed-0 edging
  addBox(M.concrete, -24.00, 1.70, 8.00, 5.00, 0.50, 3.00); // MM-2405 terrace-1 flowerbed-1 soil
  addAABBCollider(-24, 1.7, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, -25.20, 2.40, 8.00, 1.40, 1.00, 1.40)); // MM-2406 terrace-1 flowerbed-1 bloom-A
  H(addSphere(M.neonPink, -22.80, 2.40, 8.00, 1.40, 1.00, 1.40)); // MM-2407 terrace-1 flowerbed-1 bloom-B
  H(addBox(M.marbleDark, -24.00, 2.05, 8.00, 5.40, 0.25, 3.40)); // MM-2408 terrace-1 flowerbed-1 edging
  addBox(M.concrete, -16.00, 1.70, 8.00, 5.00, 0.50, 3.00); // MM-2409 terrace-1 flowerbed-2 soil
  addAABBCollider(-16, 1.7, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, -17.20, 2.40, 8.00, 1.40, 1.00, 1.40)); // MM-2410 terrace-1 flowerbed-2 bloom-A
  H(addSphere(M.neonPink, -14.80, 2.40, 8.00, 1.40, 1.00, 1.40)); // MM-2411 terrace-1 flowerbed-2 bloom-B
  H(addBox(M.marbleDark, -16.00, 2.05, 8.00, 5.40, 0.25, 3.40)); // MM-2412 terrace-1 flowerbed-2 edging
  addBox(M.concrete, -8.00, 1.70, 8.00, 5.00, 0.50, 3.00); // MM-2413 terrace-1 flowerbed-3 soil
  addAABBCollider(-8, 1.7, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, -9.20, 2.40, 8.00, 1.40, 1.00, 1.40)); // MM-2414 terrace-1 flowerbed-3 bloom-A
  H(addSphere(M.neonPink, -6.80, 2.40, 8.00, 1.40, 1.00, 1.40)); // MM-2415 terrace-1 flowerbed-3 bloom-B
  H(addBox(M.marbleDark, -8.00, 2.05, 8.00, 5.40, 0.25, 3.40)); // MM-2416 terrace-1 flowerbed-3 edging
  H(addBox(M.cobble, -38.00, 1.55, -12.00, 14.00, 0.20, 16.00)); // MM-2417 terrace-1 checker-inlay-0
  H(addBox(M.grass, -20.00, 1.55, -12.00, 14.00, 0.20, 16.00)); // MM-2418 terrace-1 checker-inlay-1
  H(addBox(M.cobble, -2.00, 1.55, -12.00, 14.00, 0.20, 16.00)); // MM-2419 terrace-1 checker-inlay-2
  H(addBox(M.grass, -38.00, 1.55, 12.00, 14.00, 0.20, 16.00)); // MM-2420 terrace-1 checker-inlay-3
  H(addBox(M.cobble, -20.00, 1.55, 12.00, 14.00, 0.20, 16.00)); // MM-2421 terrace-1 checker-inlay-4
  H(addBox(M.grass, -2.00, 1.55, 12.00, 14.00, 0.20, 16.00)); // MM-2422 terrace-1 checker-inlay-5
  }
  addBox(M.steel, -2.00, 3.20, -26.00, 0.40, 4.00, 0.40); // MM-2423 terrace-1 sign-post
  addAABBCollider(-2, 3.2, -26, 0.4, 4, 0.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, -2.00, 4.40, -26.00, 3.00, 1.60, 0.20); // MM-2424 terrace-1 sign-panel
  H(addBox(M.neonCyan, -2.00, 5.40, -26.00, 3.40, 0.30, 0.30)); // MM-2425 terrace-1 sign-header
  addCyl(M.trunk, -30.00, 3.20, -18.00, 0.50, 4.00); // MM-2426 terrace-1 tree-W trunk
  addAABBCollider(-30, 3.2, -18, 0.65, 4, 0.65, { kind: 'tree', vaultable: false }); // MM-COLLIDER
  addSphere(M.foliage, -30.00, 6.20, -18.00, 4.00, 3.00, 4.00); // MM-2427 terrace-1 tree-W crown
  addCyl(M.trunk, -10.00, 3.20, 18.00, 0.50, 4.00); // MM-2428 terrace-1 tree-E trunk
  addAABBCollider(-10, 3.2, 18, 0.65, 4, 0.65, { kind: 'tree', vaultable: false }); // MM-COLLIDER
  addSphere(M.blossom, -10.00, 6.20, 18.00, 4.00, 3.00, 4.00); // MM-2429 terrace-1 tree-E crown
  stats.terraces += 1; // MM terrace-1 complete
  addBox(M.grass, 40.00, 2.50, 0.00, 46.00, 0.40, 60.00); // MM-2430 terrace-2 lawn-platform
  addSurfaceBox(40, 2.5, 0, 46, 0.4, 60); // MM-COLLIDER walkable top
  addBox(M.concrete, 16.00, 2.90, 0.00, 2.00, 4.00, 60.00); // MM-2431 terrace-2 retaining-wall-W
  addAABBCollider(16, 2.9, 0, 2, 4, 60, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, 16.00, 3.90, 0.00, 2.60, 0.50, 61.00); // MM-2432 terrace-2 retaining-cap
  addAABBCollider(16, 3.9, 0, 2.6, 0.5, 61, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.sidewalk, 64.00, 2.70, 0.00, 3.20, 0.40, 10.00); // MM-2433 terrace-2 stair-E-0
  addSurfaceBox(64, 2.7, 0, 3.2, 0.4, 10); // MM-COLLIDER walkable top
  addBox(M.sidewalk, 65.60, 3.10, 0.00, 3.20, 0.40, 10.00); // MM-2434 terrace-2 stair-E-1
  addSurfaceBox(65.6, 3.1, 0, 3.2, 0.4, 10); // MM-COLLIDER walkable top
  addBox(M.sidewalk, 67.20, 3.50, 0.00, 3.20, 0.40, 10.00); // MM-2435 terrace-2 stair-E-2
  addSurfaceBox(67.2, 3.5, 0, 3.2, 0.4, 10); // MM-COLLIDER walkable top
  addBox(M.sidewalk, 40.00, 2.75, 20.00, 8.00, 0.30, 20.00); // MM-2436 terrace-2 path-N
  addSurfaceBox(40, 2.75, 20, 8, 0.3, 20); // MM-COLLIDER walkable top
  addBox(M.sidewalk, 40.00, 2.75, -20.00, 8.00, 0.30, 20.00); // MM-2437 terrace-2 path-S
  addSurfaceBox(40, 2.75, -20, 8, 0.3, 20); // MM-COLLIDER walkable top
  if (BD >= 2) {
  H(addCyl(M.steel, 16.00, 5.00, -28.50, 0.22, 1.10)); // MM-2438 terrace-2 rail-post-00
  H(addCyl(M.steel, 16.00, 5.00, -25.50, 0.22, 1.10)); // MM-2439 terrace-2 rail-post-01
  H(addCyl(M.steel, 16.00, 5.00, -22.50, 0.22, 1.10)); // MM-2440 terrace-2 rail-post-02
  H(addCyl(M.steel, 16.00, 5.00, -19.50, 0.22, 1.10)); // MM-2441 terrace-2 rail-post-03
  H(addCyl(M.steel, 16.00, 5.00, -16.50, 0.22, 1.10)); // MM-2442 terrace-2 rail-post-04
  H(addCyl(M.steel, 16.00, 5.00, -13.50, 0.22, 1.10)); // MM-2443 terrace-2 rail-post-05
  H(addCyl(M.steel, 16.00, 5.00, -10.50, 0.22, 1.10)); // MM-2444 terrace-2 rail-post-06
  H(addCyl(M.steel, 16.00, 5.00, -7.50, 0.22, 1.10)); // MM-2445 terrace-2 rail-post-07
  H(addCyl(M.steel, 16.00, 5.00, -4.50, 0.22, 1.10)); // MM-2446 terrace-2 rail-post-08
  H(addCyl(M.steel, 16.00, 5.00, -1.50, 0.22, 1.10)); // MM-2447 terrace-2 rail-post-09
  H(addCyl(M.steel, 16.00, 5.00, 1.50, 0.22, 1.10)); // MM-2448 terrace-2 rail-post-10
  H(addCyl(M.steel, 16.00, 5.00, 4.50, 0.22, 1.10)); // MM-2449 terrace-2 rail-post-11
  H(addCyl(M.steel, 16.00, 5.00, 7.50, 0.22, 1.10)); // MM-2450 terrace-2 rail-post-12
  H(addCyl(M.steel, 16.00, 5.00, 10.50, 0.22, 1.10)); // MM-2451 terrace-2 rail-post-13
  H(addCyl(M.steel, 16.00, 5.00, 13.50, 0.22, 1.10)); // MM-2452 terrace-2 rail-post-14
  H(addCyl(M.steel, 16.00, 5.00, 16.50, 0.22, 1.10)); // MM-2453 terrace-2 rail-post-15
  H(addCyl(M.steel, 16.00, 5.00, 19.50, 0.22, 1.10)); // MM-2454 terrace-2 rail-post-16
  H(addCyl(M.steel, 16.00, 5.00, 22.50, 0.22, 1.10)); // MM-2455 terrace-2 rail-post-17
  H(addCyl(M.steel, 16.00, 5.00, 25.50, 0.22, 1.10)); // MM-2456 terrace-2 rail-post-18
  H(addCyl(M.steel, 16.00, 5.00, 28.50, 0.22, 1.10)); // MM-2457 terrace-2 rail-post-19
  H(addBox(M.steel, 16.00, 5.60, 0.00, 0.25, 0.20, 60.00)); // MM-2458 terrace-2 rail-top
  H(addBox(M.steel, 16.00, 5.10, 0.00, 0.20, 0.15, 60.00)); // MM-2459 terrace-2 rail-mid
  addSphere(M.foliage, 26.00, 3.45, -26.00, 2.60, 1.80, 2.00); // MM-2460 terrace-2 hedge-N-0 // MM-SEATED
  addSphere(M.foliage, 26.00, 3.45, 26.00, 2.60, 1.80, 2.00); // MM-2461 terrace-2 hedge-S-0 // MM-SEATED
  addSphere(M.foliage, 31.60, 3.45, -26.00, 2.60, 1.80, 2.00); // MM-2462 terrace-2 hedge-N-1 // MM-SEATED
  addSphere(M.foliage, 31.60, 3.45, 26.00, 2.60, 1.80, 2.00); // MM-2463 terrace-2 hedge-S-1 // MM-SEATED
  addSphere(M.foliage, 37.20, 3.45, -26.00, 2.60, 1.80, 2.00); // MM-2464 terrace-2 hedge-N-2 // MM-SEATED
  addSphere(M.foliage, 37.20, 3.45, 26.00, 2.60, 1.80, 2.00); // MM-2465 terrace-2 hedge-S-2 // MM-SEATED
  addSphere(M.foliage, 42.80, 3.45, -26.00, 2.60, 1.80, 2.00); // MM-2466 terrace-2 hedge-N-3 // MM-SEATED
  addSphere(M.foliage, 42.80, 3.45, 26.00, 2.60, 1.80, 2.00); // MM-2467 terrace-2 hedge-S-3 // MM-SEATED
  addSphere(M.foliage, 48.40, 3.45, -26.00, 2.60, 1.80, 2.00); // MM-2468 terrace-2 hedge-N-4 // MM-SEATED
  addSphere(M.foliage, 48.40, 3.45, 26.00, 2.60, 1.80, 2.00); // MM-2469 terrace-2 hedge-S-4 // MM-SEATED
  addSphere(M.foliage, 54.00, 3.45, -26.00, 2.60, 1.80, 2.00); // MM-2470 terrace-2 hedge-N-5 // MM-SEATED
  addSphere(M.foliage, 54.00, 3.45, 26.00, 2.60, 1.80, 2.00); // MM-2471 terrace-2 hedge-S-5 // MM-SEATED
  addBox(M.concrete, 28.00, 2.90, 8.00, 5.00, 0.50, 3.00); // MM-2472 terrace-2 flowerbed-0 soil
  addAABBCollider(28, 2.9, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, 26.80, 3.60, 8.00, 1.40, 1.00, 1.40)); // MM-2473 terrace-2 flowerbed-0 bloom-A
  H(addSphere(M.neonPink, 29.20, 3.60, 8.00, 1.40, 1.00, 1.40)); // MM-2474 terrace-2 flowerbed-0 bloom-B
  H(addBox(M.marbleDark, 28.00, 3.25, 8.00, 5.40, 0.25, 3.40)); // MM-2475 terrace-2 flowerbed-0 edging
  addBox(M.concrete, 36.00, 2.90, 8.00, 5.00, 0.50, 3.00); // MM-2476 terrace-2 flowerbed-1 soil
  addAABBCollider(36, 2.9, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, 34.80, 3.60, 8.00, 1.40, 1.00, 1.40)); // MM-2477 terrace-2 flowerbed-1 bloom-A
  H(addSphere(M.neonPink, 37.20, 3.60, 8.00, 1.40, 1.00, 1.40)); // MM-2478 terrace-2 flowerbed-1 bloom-B
  H(addBox(M.marbleDark, 36.00, 3.25, 8.00, 5.40, 0.25, 3.40)); // MM-2479 terrace-2 flowerbed-1 edging
  addBox(M.concrete, 44.00, 2.90, 8.00, 5.00, 0.50, 3.00); // MM-2480 terrace-2 flowerbed-2 soil
  addAABBCollider(44, 2.9, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, 42.80, 3.60, 8.00, 1.40, 1.00, 1.40)); // MM-2481 terrace-2 flowerbed-2 bloom-A
  H(addSphere(M.neonPink, 45.20, 3.60, 8.00, 1.40, 1.00, 1.40)); // MM-2482 terrace-2 flowerbed-2 bloom-B
  H(addBox(M.marbleDark, 44.00, 3.25, 8.00, 5.40, 0.25, 3.40)); // MM-2483 terrace-2 flowerbed-2 edging
  addBox(M.concrete, 52.00, 2.90, 8.00, 5.00, 0.50, 3.00); // MM-2484 terrace-2 flowerbed-3 soil
  addAABBCollider(52, 2.9, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, 50.80, 3.60, 8.00, 1.40, 1.00, 1.40)); // MM-2485 terrace-2 flowerbed-3 bloom-A
  H(addSphere(M.neonPink, 53.20, 3.60, 8.00, 1.40, 1.00, 1.40)); // MM-2486 terrace-2 flowerbed-3 bloom-B
  H(addBox(M.marbleDark, 52.00, 3.25, 8.00, 5.40, 0.25, 3.40)); // MM-2487 terrace-2 flowerbed-3 edging
  H(addBox(M.cobble, 22.00, 2.75, -12.00, 14.00, 0.20, 16.00)); // MM-2488 terrace-2 checker-inlay-0
  H(addBox(M.grass, 40.00, 2.75, -12.00, 14.00, 0.20, 16.00)); // MM-2489 terrace-2 checker-inlay-1
  H(addBox(M.cobble, 58.00, 2.75, -12.00, 14.00, 0.20, 16.00)); // MM-2490 terrace-2 checker-inlay-2
  H(addBox(M.grass, 22.00, 2.75, 12.00, 14.00, 0.20, 16.00)); // MM-2491 terrace-2 checker-inlay-3
  H(addBox(M.cobble, 40.00, 2.75, 12.00, 14.00, 0.20, 16.00)); // MM-2492 terrace-2 checker-inlay-4
  H(addBox(M.grass, 58.00, 2.75, 12.00, 14.00, 0.20, 16.00)); // MM-2493 terrace-2 checker-inlay-5
  }
  addBox(M.steel, 58.00, 4.40, -26.00, 0.40, 4.00, 0.40); // MM-2494 terrace-2 sign-post
  addAABBCollider(58, 4.4, -26, 0.4, 4, 0.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, 58.00, 5.60, -26.00, 3.00, 1.60, 0.20); // MM-2495 terrace-2 sign-panel
  H(addBox(M.neonCyan, 58.00, 6.60, -26.00, 3.40, 0.30, 0.30)); // MM-2496 terrace-2 sign-header
  addCyl(M.trunk, 30.00, 4.40, -18.00, 0.50, 4.00); // MM-2497 terrace-2 tree-W trunk
  addAABBCollider(30, 4.4, -18, 0.65, 4, 0.65, { kind: 'tree', vaultable: false }); // MM-COLLIDER
  addSphere(M.foliage, 30.00, 7.40, -18.00, 4.00, 3.00, 4.00); // MM-2498 terrace-2 tree-W crown
  addCyl(M.trunk, 50.00, 4.40, 18.00, 0.50, 4.00); // MM-2499 terrace-2 tree-E trunk
  addAABBCollider(50, 4.4, 18, 0.65, 4, 0.65, { kind: 'tree', vaultable: false }); // MM-COLLIDER
  addSphere(M.blossom, 50.00, 7.40, 18.00, 4.00, 3.00, 4.00); // MM-2500 terrace-2 tree-E crown
  stats.terraces += 1; // MM terrace-2 complete
  addBox(M.grass, 100.00, 3.70, 0.00, 46.00, 0.40, 60.00); // MM-2501 terrace-3 lawn-platform
  addSurfaceBox(100, 3.7, 0, 46, 0.4, 60); // MM-COLLIDER walkable top
  addBox(M.concrete, 76.00, 4.10, 0.00, 2.00, 5.20, 60.00); // MM-2502 terrace-3 retaining-wall-W
  addAABBCollider(76, 4.1, 0, 2, 5.2, 60, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, 76.00, 5.10, 0.00, 2.60, 0.50, 61.00); // MM-2503 terrace-3 retaining-cap
  addAABBCollider(76, 5.1, 0, 2.6, 0.5, 61, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.sidewalk, 124.00, 3.90, 0.00, 3.20, 0.40, 10.00); // MM-2504 terrace-3 stair-E-0
  addSurfaceBox(124, 3.9, 0, 3.2, 0.4, 10); // MM-COLLIDER walkable top
  addBox(M.sidewalk, 125.60, 4.30, 0.00, 3.20, 0.40, 10.00); // MM-2505 terrace-3 stair-E-1
  addSurfaceBox(125.6, 4.3, 0, 3.2, 0.4, 10); // MM-COLLIDER walkable top
  addBox(M.sidewalk, 127.20, 4.70, 0.00, 3.20, 0.40, 10.00); // MM-2506 terrace-3 stair-E-2
  addSurfaceBox(127.2, 4.7, 0, 3.2, 0.4, 10); // MM-COLLIDER walkable top
  addBox(M.sidewalk, 100.00, 3.95, 20.00, 8.00, 0.30, 20.00); // MM-2507 terrace-3 path-N
  addSurfaceBox(100, 3.95, 20, 8, 0.3, 20); // MM-COLLIDER walkable top
  addBox(M.sidewalk, 100.00, 3.95, -20.00, 8.00, 0.30, 20.00); // MM-2508 terrace-3 path-S
  addSurfaceBox(100, 3.95, -20, 8, 0.3, 20); // MM-COLLIDER walkable top
  if (BD >= 2) {
  H(addCyl(M.steel, 76.00, 6.20, -28.50, 0.22, 1.10)); // MM-2509 terrace-3 rail-post-00
  H(addCyl(M.steel, 76.00, 6.20, -25.50, 0.22, 1.10)); // MM-2510 terrace-3 rail-post-01
  H(addCyl(M.steel, 76.00, 6.20, -22.50, 0.22, 1.10)); // MM-2511 terrace-3 rail-post-02
  H(addCyl(M.steel, 76.00, 6.20, -19.50, 0.22, 1.10)); // MM-2512 terrace-3 rail-post-03
  H(addCyl(M.steel, 76.00, 6.20, -16.50, 0.22, 1.10)); // MM-2513 terrace-3 rail-post-04
  H(addCyl(M.steel, 76.00, 6.20, -13.50, 0.22, 1.10)); // MM-2514 terrace-3 rail-post-05
  H(addCyl(M.steel, 76.00, 6.20, -10.50, 0.22, 1.10)); // MM-2515 terrace-3 rail-post-06
  H(addCyl(M.steel, 76.00, 6.20, -7.50, 0.22, 1.10)); // MM-2516 terrace-3 rail-post-07
  H(addCyl(M.steel, 76.00, 6.20, -4.50, 0.22, 1.10)); // MM-2517 terrace-3 rail-post-08
  H(addCyl(M.steel, 76.00, 6.20, -1.50, 0.22, 1.10)); // MM-2518 terrace-3 rail-post-09
  H(addCyl(M.steel, 76.00, 6.20, 1.50, 0.22, 1.10)); // MM-2519 terrace-3 rail-post-10
  H(addCyl(M.steel, 76.00, 6.20, 4.50, 0.22, 1.10)); // MM-2520 terrace-3 rail-post-11
  H(addCyl(M.steel, 76.00, 6.20, 7.50, 0.22, 1.10)); // MM-2521 terrace-3 rail-post-12
  H(addCyl(M.steel, 76.00, 6.20, 10.50, 0.22, 1.10)); // MM-2522 terrace-3 rail-post-13
  H(addCyl(M.steel, 76.00, 6.20, 13.50, 0.22, 1.10)); // MM-2523 terrace-3 rail-post-14
  H(addCyl(M.steel, 76.00, 6.20, 16.50, 0.22, 1.10)); // MM-2524 terrace-3 rail-post-15
  H(addCyl(M.steel, 76.00, 6.20, 19.50, 0.22, 1.10)); // MM-2525 terrace-3 rail-post-16
  H(addCyl(M.steel, 76.00, 6.20, 22.50, 0.22, 1.10)); // MM-2526 terrace-3 rail-post-17
  H(addCyl(M.steel, 76.00, 6.20, 25.50, 0.22, 1.10)); // MM-2527 terrace-3 rail-post-18
  H(addCyl(M.steel, 76.00, 6.20, 28.50, 0.22, 1.10)); // MM-2528 terrace-3 rail-post-19
  H(addBox(M.steel, 76.00, 6.80, 0.00, 0.25, 0.20, 60.00)); // MM-2529 terrace-3 rail-top
  H(addBox(M.steel, 76.00, 6.30, 0.00, 0.20, 0.15, 60.00)); // MM-2530 terrace-3 rail-mid
  addSphere(M.foliage, 86.00, 4.65, -26.00, 2.60, 1.80, 2.00); // MM-2531 terrace-3 hedge-N-0 // MM-SEATED
  addSphere(M.foliage, 86.00, 4.65, 26.00, 2.60, 1.80, 2.00); // MM-2532 terrace-3 hedge-S-0 // MM-SEATED
  addSphere(M.foliage, 91.60, 4.65, -26.00, 2.60, 1.80, 2.00); // MM-2533 terrace-3 hedge-N-1 // MM-SEATED
  addSphere(M.foliage, 91.60, 4.65, 26.00, 2.60, 1.80, 2.00); // MM-2534 terrace-3 hedge-S-1 // MM-SEATED
  addSphere(M.foliage, 97.20, 4.65, -26.00, 2.60, 1.80, 2.00); // MM-2535 terrace-3 hedge-N-2 // MM-SEATED
  addSphere(M.foliage, 97.20, 4.65, 26.00, 2.60, 1.80, 2.00); // MM-2536 terrace-3 hedge-S-2 // MM-SEATED
  addSphere(M.foliage, 102.80, 4.65, -26.00, 2.60, 1.80, 2.00); // MM-2537 terrace-3 hedge-N-3 // MM-SEATED
  addSphere(M.foliage, 102.80, 4.65, 26.00, 2.60, 1.80, 2.00); // MM-2538 terrace-3 hedge-S-3 // MM-SEATED
  addSphere(M.foliage, 108.40, 4.65, -26.00, 2.60, 1.80, 2.00); // MM-2539 terrace-3 hedge-N-4 // MM-SEATED
  addSphere(M.foliage, 108.40, 4.65, 26.00, 2.60, 1.80, 2.00); // MM-2540 terrace-3 hedge-S-4 // MM-SEATED
  addSphere(M.foliage, 114.00, 4.65, -26.00, 2.60, 1.80, 2.00); // MM-2541 terrace-3 hedge-N-5 // MM-SEATED
  addSphere(M.foliage, 114.00, 4.65, 26.00, 2.60, 1.80, 2.00); // MM-2542 terrace-3 hedge-S-5 // MM-SEATED
  addBox(M.concrete, 88.00, 4.10, 8.00, 5.00, 0.50, 3.00); // MM-2543 terrace-3 flowerbed-0 soil
  addAABBCollider(88, 4.1, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, 86.80, 4.80, 8.00, 1.40, 1.00, 1.40)); // MM-2544 terrace-3 flowerbed-0 bloom-A
  H(addSphere(M.neonPink, 89.20, 4.80, 8.00, 1.40, 1.00, 1.40)); // MM-2545 terrace-3 flowerbed-0 bloom-B
  H(addBox(M.marbleDark, 88.00, 4.45, 8.00, 5.40, 0.25, 3.40)); // MM-2546 terrace-3 flowerbed-0 edging
  addBox(M.concrete, 96.00, 4.10, 8.00, 5.00, 0.50, 3.00); // MM-2547 terrace-3 flowerbed-1 soil
  addAABBCollider(96, 4.1, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, 94.80, 4.80, 8.00, 1.40, 1.00, 1.40)); // MM-2548 terrace-3 flowerbed-1 bloom-A
  H(addSphere(M.neonPink, 97.20, 4.80, 8.00, 1.40, 1.00, 1.40)); // MM-2549 terrace-3 flowerbed-1 bloom-B
  H(addBox(M.marbleDark, 96.00, 4.45, 8.00, 5.40, 0.25, 3.40)); // MM-2550 terrace-3 flowerbed-1 edging
  addBox(M.concrete, 104.00, 4.10, 8.00, 5.00, 0.50, 3.00); // MM-2551 terrace-3 flowerbed-2 soil
  addAABBCollider(104, 4.1, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, 102.80, 4.80, 8.00, 1.40, 1.00, 1.40)); // MM-2552 terrace-3 flowerbed-2 bloom-A
  H(addSphere(M.neonPink, 105.20, 4.80, 8.00, 1.40, 1.00, 1.40)); // MM-2553 terrace-3 flowerbed-2 bloom-B
  H(addBox(M.marbleDark, 104.00, 4.45, 8.00, 5.40, 0.25, 3.40)); // MM-2554 terrace-3 flowerbed-2 edging
  addBox(M.concrete, 112.00, 4.10, 8.00, 5.00, 0.50, 3.00); // MM-2555 terrace-3 flowerbed-3 soil
  addAABBCollider(112, 4.1, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, 110.80, 4.80, 8.00, 1.40, 1.00, 1.40)); // MM-2556 terrace-3 flowerbed-3 bloom-A
  H(addSphere(M.neonPink, 113.20, 4.80, 8.00, 1.40, 1.00, 1.40)); // MM-2557 terrace-3 flowerbed-3 bloom-B
  H(addBox(M.marbleDark, 112.00, 4.45, 8.00, 5.40, 0.25, 3.40)); // MM-2558 terrace-3 flowerbed-3 edging
  H(addBox(M.cobble, 82.00, 3.95, -12.00, 14.00, 0.20, 16.00)); // MM-2559 terrace-3 checker-inlay-0
  H(addBox(M.grass, 100.00, 3.95, -12.00, 14.00, 0.20, 16.00)); // MM-2560 terrace-3 checker-inlay-1
  H(addBox(M.cobble, 118.00, 3.95, -12.00, 14.00, 0.20, 16.00)); // MM-2561 terrace-3 checker-inlay-2
  H(addBox(M.grass, 82.00, 3.95, 12.00, 14.00, 0.20, 16.00)); // MM-2562 terrace-3 checker-inlay-3
  H(addBox(M.cobble, 100.00, 3.95, 12.00, 14.00, 0.20, 16.00)); // MM-2563 terrace-3 checker-inlay-4
  H(addBox(M.grass, 118.00, 3.95, 12.00, 14.00, 0.20, 16.00)); // MM-2564 terrace-3 checker-inlay-5
  }
  addBox(M.steel, 118.00, 5.60, -26.00, 0.40, 4.00, 0.40); // MM-2565 terrace-3 sign-post
  addAABBCollider(118, 5.6, -26, 0.4, 4, 0.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, 118.00, 6.80, -26.00, 3.00, 1.60, 0.20); // MM-2566 terrace-3 sign-panel
  H(addBox(M.neonCyan, 118.00, 7.80, -26.00, 3.40, 0.30, 0.30)); // MM-2567 terrace-3 sign-header
  addCyl(M.trunk, 90.00, 5.60, -18.00, 0.50, 4.00); // MM-2568 terrace-3 tree-W trunk
  addAABBCollider(90, 5.6, -18, 0.65, 4, 0.65, { kind: 'tree', vaultable: false }); // MM-COLLIDER
  addSphere(M.foliage, 90.00, 8.60, -18.00, 4.00, 3.00, 4.00); // MM-2569 terrace-3 tree-W crown
  addCyl(M.trunk, 110.00, 5.60, 18.00, 0.50, 4.00); // MM-2570 terrace-3 tree-E trunk
  addAABBCollider(110, 5.6, 18, 0.65, 4, 0.65, { kind: 'tree', vaultable: false }); // MM-COLLIDER
  addSphere(M.blossom, 110.00, 8.60, 18.00, 4.00, 3.00, 4.00); // MM-2571 terrace-3 tree-E crown
  stats.terraces += 1; // MM terrace-3 complete
  addBox(M.grass, 160.00, 4.90, 0.00, 46.00, 0.40, 60.00); // MM-2572 terrace-4 lawn-platform
  addSurfaceBox(160, 4.9, 0, 46, 0.4, 60); // MM-COLLIDER walkable top
  addBox(M.concrete, 136.00, 5.30, 0.00, 2.00, 6.40, 60.00); // MM-2573 terrace-4 retaining-wall-W
  addAABBCollider(136, 5.3, 0, 2, 6.4, 60, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, 136.00, 6.30, 0.00, 2.60, 0.50, 61.00); // MM-2574 terrace-4 retaining-cap
  addAABBCollider(136, 6.3, 0, 2.6, 0.5, 61, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.sidewalk, 184.00, 5.10, 0.00, 3.20, 0.40, 10.00); // MM-2575 terrace-4 stair-E-0
  addSurfaceBox(184, 5.1, 0, 3.2, 0.4, 10); // MM-COLLIDER walkable top
  addBox(M.sidewalk, 185.60, 5.50, 0.00, 3.20, 0.40, 10.00); // MM-2576 terrace-4 stair-E-1
  addSurfaceBox(185.6, 5.5, 0, 3.2, 0.4, 10); // MM-COLLIDER walkable top
  addBox(M.sidewalk, 187.20, 5.90, 0.00, 3.20, 0.40, 10.00); // MM-2577 terrace-4 stair-E-2
  addSurfaceBox(187.2, 5.9, 0, 3.2, 0.4, 10); // MM-COLLIDER walkable top
  addBox(M.sidewalk, 160.00, 5.15, 20.00, 8.00, 0.30, 20.00); // MM-2578 terrace-4 path-N
  addSurfaceBox(160, 5.15, 20, 8, 0.3, 20); // MM-COLLIDER walkable top
  addBox(M.sidewalk, 160.00, 5.15, -20.00, 8.00, 0.30, 20.00); // MM-2579 terrace-4 path-S
  addSurfaceBox(160, 5.15, -20, 8, 0.3, 20); // MM-COLLIDER walkable top
  if (BD >= 2) {
  H(addCyl(M.steel, 136.00, 7.40, -28.50, 0.22, 1.10)); // MM-2580 terrace-4 rail-post-00
  H(addCyl(M.steel, 136.00, 7.40, -25.50, 0.22, 1.10)); // MM-2581 terrace-4 rail-post-01
  H(addCyl(M.steel, 136.00, 7.40, -22.50, 0.22, 1.10)); // MM-2582 terrace-4 rail-post-02
  H(addCyl(M.steel, 136.00, 7.40, -19.50, 0.22, 1.10)); // MM-2583 terrace-4 rail-post-03
  H(addCyl(M.steel, 136.00, 7.40, -16.50, 0.22, 1.10)); // MM-2584 terrace-4 rail-post-04
  H(addCyl(M.steel, 136.00, 7.40, -13.50, 0.22, 1.10)); // MM-2585 terrace-4 rail-post-05
  H(addCyl(M.steel, 136.00, 7.40, -10.50, 0.22, 1.10)); // MM-2586 terrace-4 rail-post-06
  H(addCyl(M.steel, 136.00, 7.40, -7.50, 0.22, 1.10)); // MM-2587 terrace-4 rail-post-07
  H(addCyl(M.steel, 136.00, 7.40, -4.50, 0.22, 1.10)); // MM-2588 terrace-4 rail-post-08
  H(addCyl(M.steel, 136.00, 7.40, -1.50, 0.22, 1.10)); // MM-2589 terrace-4 rail-post-09
  H(addCyl(M.steel, 136.00, 7.40, 1.50, 0.22, 1.10)); // MM-2590 terrace-4 rail-post-10
  H(addCyl(M.steel, 136.00, 7.40, 4.50, 0.22, 1.10)); // MM-2591 terrace-4 rail-post-11
  H(addCyl(M.steel, 136.00, 7.40, 7.50, 0.22, 1.10)); // MM-2592 terrace-4 rail-post-12
  H(addCyl(M.steel, 136.00, 7.40, 10.50, 0.22, 1.10)); // MM-2593 terrace-4 rail-post-13
  H(addCyl(M.steel, 136.00, 7.40, 13.50, 0.22, 1.10)); // MM-2594 terrace-4 rail-post-14
  H(addCyl(M.steel, 136.00, 7.40, 16.50, 0.22, 1.10)); // MM-2595 terrace-4 rail-post-15
  H(addCyl(M.steel, 136.00, 7.40, 19.50, 0.22, 1.10)); // MM-2596 terrace-4 rail-post-16
  H(addCyl(M.steel, 136.00, 7.40, 22.50, 0.22, 1.10)); // MM-2597 terrace-4 rail-post-17
  H(addCyl(M.steel, 136.00, 7.40, 25.50, 0.22, 1.10)); // MM-2598 terrace-4 rail-post-18
  H(addCyl(M.steel, 136.00, 7.40, 28.50, 0.22, 1.10)); // MM-2599 terrace-4 rail-post-19
  H(addBox(M.steel, 136.00, 8.00, 0.00, 0.25, 0.20, 60.00)); // MM-2600 terrace-4 rail-top
  H(addBox(M.steel, 136.00, 7.50, 0.00, 0.20, 0.15, 60.00)); // MM-2601 terrace-4 rail-mid
  addSphere(M.foliage, 146.00, 5.85, -26.00, 2.60, 1.80, 2.00); // MM-2602 terrace-4 hedge-N-0 // MM-SEATED
  addSphere(M.foliage, 146.00, 5.85, 26.00, 2.60, 1.80, 2.00); // MM-2603 terrace-4 hedge-S-0 // MM-SEATED
  addSphere(M.foliage, 151.60, 5.85, -26.00, 2.60, 1.80, 2.00); // MM-2604 terrace-4 hedge-N-1 // MM-SEATED
  addSphere(M.foliage, 151.60, 5.85, 26.00, 2.60, 1.80, 2.00); // MM-2605 terrace-4 hedge-S-1 // MM-SEATED
  addSphere(M.foliage, 157.20, 5.85, -26.00, 2.60, 1.80, 2.00); // MM-2606 terrace-4 hedge-N-2 // MM-SEATED
  addSphere(M.foliage, 157.20, 5.85, 26.00, 2.60, 1.80, 2.00); // MM-2607 terrace-4 hedge-S-2 // MM-SEATED
  addSphere(M.foliage, 162.80, 5.85, -26.00, 2.60, 1.80, 2.00); // MM-2608 terrace-4 hedge-N-3 // MM-SEATED
  addSphere(M.foliage, 162.80, 5.85, 26.00, 2.60, 1.80, 2.00); // MM-2609 terrace-4 hedge-S-3 // MM-SEATED
  addSphere(M.foliage, 168.40, 5.85, -26.00, 2.60, 1.80, 2.00); // MM-2610 terrace-4 hedge-N-4 // MM-SEATED
  addSphere(M.foliage, 168.40, 5.85, 26.00, 2.60, 1.80, 2.00); // MM-2611 terrace-4 hedge-S-4 // MM-SEATED
  addSphere(M.foliage, 174.00, 5.85, -26.00, 2.60, 1.80, 2.00); // MM-2612 terrace-4 hedge-N-5 // MM-SEATED
  addSphere(M.foliage, 174.00, 5.85, 26.00, 2.60, 1.80, 2.00); // MM-2613 terrace-4 hedge-S-5 // MM-SEATED
  addBox(M.concrete, 148.00, 5.30, 8.00, 5.00, 0.50, 3.00); // MM-2614 terrace-4 flowerbed-0 soil
  addAABBCollider(148, 5.3, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, 146.80, 6.00, 8.00, 1.40, 1.00, 1.40)); // MM-2615 terrace-4 flowerbed-0 bloom-A
  H(addSphere(M.neonPink, 149.20, 6.00, 8.00, 1.40, 1.00, 1.40)); // MM-2616 terrace-4 flowerbed-0 bloom-B
  H(addBox(M.marbleDark, 148.00, 5.65, 8.00, 5.40, 0.25, 3.40)); // MM-2617 terrace-4 flowerbed-0 edging
  addBox(M.concrete, 156.00, 5.30, 8.00, 5.00, 0.50, 3.00); // MM-2618 terrace-4 flowerbed-1 soil
  addAABBCollider(156, 5.3, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, 154.80, 6.00, 8.00, 1.40, 1.00, 1.40)); // MM-2619 terrace-4 flowerbed-1 bloom-A
  H(addSphere(M.neonPink, 157.20, 6.00, 8.00, 1.40, 1.00, 1.40)); // MM-2620 terrace-4 flowerbed-1 bloom-B
  H(addBox(M.marbleDark, 156.00, 5.65, 8.00, 5.40, 0.25, 3.40)); // MM-2621 terrace-4 flowerbed-1 edging
  addBox(M.concrete, 164.00, 5.30, 8.00, 5.00, 0.50, 3.00); // MM-2622 terrace-4 flowerbed-2 soil
  addAABBCollider(164, 5.3, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, 162.80, 6.00, 8.00, 1.40, 1.00, 1.40)); // MM-2623 terrace-4 flowerbed-2 bloom-A
  H(addSphere(M.neonPink, 165.20, 6.00, 8.00, 1.40, 1.00, 1.40)); // MM-2624 terrace-4 flowerbed-2 bloom-B
  H(addBox(M.marbleDark, 164.00, 5.65, 8.00, 5.40, 0.25, 3.40)); // MM-2625 terrace-4 flowerbed-2 edging
  addBox(M.concrete, 172.00, 5.30, 8.00, 5.00, 0.50, 3.00); // MM-2626 terrace-4 flowerbed-3 soil
  addAABBCollider(172, 5.3, 8, 5, 0.5, 3, { kind: 'planter', vaultable: true }); // MM-COLLIDER
  H(addSphere(M.blossom, 170.80, 6.00, 8.00, 1.40, 1.00, 1.40)); // MM-2627 terrace-4 flowerbed-3 bloom-A
  H(addSphere(M.neonPink, 173.20, 6.00, 8.00, 1.40, 1.00, 1.40)); // MM-2628 terrace-4 flowerbed-3 bloom-B
  H(addBox(M.marbleDark, 172.00, 5.65, 8.00, 5.40, 0.25, 3.40)); // MM-2629 terrace-4 flowerbed-3 edging
  H(addBox(M.cobble, 142.00, 5.15, -12.00, 14.00, 0.20, 16.00)); // MM-2630 terrace-4 checker-inlay-0
  H(addBox(M.grass, 160.00, 5.15, -12.00, 14.00, 0.20, 16.00)); // MM-2631 terrace-4 checker-inlay-1
  H(addBox(M.cobble, 178.00, 5.15, -12.00, 14.00, 0.20, 16.00)); // MM-2632 terrace-4 checker-inlay-2
  H(addBox(M.grass, 142.00, 5.15, 12.00, 14.00, 0.20, 16.00)); // MM-2633 terrace-4 checker-inlay-3
  H(addBox(M.cobble, 160.00, 5.15, 12.00, 14.00, 0.20, 16.00)); // MM-2634 terrace-4 checker-inlay-4
  H(addBox(M.grass, 178.00, 5.15, 12.00, 14.00, 0.20, 16.00)); // MM-2635 terrace-4 checker-inlay-5
  }
  addBox(M.steel, 178.00, 6.80, -26.00, 0.40, 4.00, 0.40); // MM-2636 terrace-4 sign-post
  addAABBCollider(178, 6.8, -26, 0.4, 4, 0.4, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoBlue, 178.00, 8.00, -26.00, 3.00, 1.60, 0.20); // MM-2637 terrace-4 sign-panel
  H(addBox(M.neonCyan, 178.00, 9.00, -26.00, 3.40, 0.30, 0.30)); // MM-2638 terrace-4 sign-header
  addCyl(M.trunk, 150.00, 6.80, -18.00, 0.50, 4.00); // MM-2639 terrace-4 tree-W trunk
  addAABBCollider(150, 6.8, -18, 0.65, 4, 0.65, { kind: 'tree', vaultable: false }); // MM-COLLIDER
  addSphere(M.foliage, 150.00, 9.80, -18.00, 4.00, 3.00, 4.00); // MM-2640 terrace-4 tree-W crown
  addCyl(M.trunk, 170.00, 6.80, 18.00, 0.50, 4.00); // MM-2641 terrace-4 tree-E trunk
  addAABBCollider(170, 6.8, 18, 0.65, 4, 0.65, { kind: 'tree', vaultable: false }); // MM-COLLIDER
  addSphere(M.blossom, 170.00, 9.80, 18.00, 4.00, 3.00, 4.00); // MM-2642 terrace-4 tree-E crown
  stats.terraces += 1; // MM terrace-4 complete

  // ============ 6. SCATTER (seeded R() loops) + KIOSKS / BENCHES / WAYFINDING ============
  for (let ci = 0; ci < 36; ci++) {
    const cxp = -500 + (ci * 19.7 + R() * 8.0);
    const czp = (ci % 2 === 0 ? 58 : -58) + (R() - 0.5) * 4.0;
    addCyl(M.trunk, cxp, 2.0, czp, 0.55, 4.0); // MM cherry-row trunk
    addSphere(M.blossom, cxp, 5.0, czp, 4.2, 3.0, 4.2); // MM cherry-row crown
    if (BD >= 2) { H(addSphere(M.neonPink, cxp, 6.8, czp, 1.2, 0.8, 1.2)); } // MM cherry-row accent
    stats.scatter += 1;
  }
  addBox(M.marbleDark, -490.00, 0.90, 52.00, 3.60, 0.35, 1.40); // MM-2643 promenade-bench-00 seat
  addAABBCollider(-490, 0.9, 52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -491.40, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2644 promenade-bench-00 leg-L
  addAABBCollider(-491.4, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -488.60, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2645 promenade-bench-00 leg-R
  addAABBCollider(-488.6, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -490.00, 1.15, 52.75, 3.60, 0.12, 0.12)); // MM-2646 promenade-bench-00 underglow
  addBox(M.marbleDark, -468.00, 0.90, -52.00, 3.60, 0.35, 1.40); // MM-2647 promenade-bench-01 seat
  addAABBCollider(-468, 0.9, -52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -469.40, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2648 promenade-bench-01 leg-L
  addAABBCollider(-469.4, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -466.60, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2649 promenade-bench-01 leg-R
  addAABBCollider(-466.6, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -468.00, 1.15, -51.25, 3.60, 0.12, 0.12)); // MM-2650 promenade-bench-01 underglow
  addBox(M.marbleDark, -446.00, 0.90, 52.00, 3.60, 0.35, 1.40); // MM-2651 promenade-bench-02 seat
  addAABBCollider(-446, 0.9, 52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -447.40, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2652 promenade-bench-02 leg-L
  addAABBCollider(-447.4, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -444.60, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2653 promenade-bench-02 leg-R
  addAABBCollider(-444.6, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -446.00, 1.15, 52.75, 3.60, 0.12, 0.12)); // MM-2654 promenade-bench-02 underglow
  addBox(M.marbleDark, -424.00, 0.90, -52.00, 3.60, 0.35, 1.40); // MM-2655 promenade-bench-03 seat
  addAABBCollider(-424, 0.9, -52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -425.40, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2656 promenade-bench-03 leg-L
  addAABBCollider(-425.4, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -422.60, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2657 promenade-bench-03 leg-R
  addAABBCollider(-422.6, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -424.00, 1.15, -51.25, 3.60, 0.12, 0.12)); // MM-2658 promenade-bench-03 underglow
  addBox(M.marbleDark, -402.00, 0.90, 52.00, 3.60, 0.35, 1.40); // MM-2659 promenade-bench-04 seat
  addAABBCollider(-402, 0.9, 52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -403.40, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2660 promenade-bench-04 leg-L
  addAABBCollider(-403.4, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -400.60, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2661 promenade-bench-04 leg-R
  addAABBCollider(-400.6, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -402.00, 1.15, 52.75, 3.60, 0.12, 0.12)); // MM-2662 promenade-bench-04 underglow
  addBox(M.marbleDark, -380.00, 0.90, -52.00, 3.60, 0.35, 1.40); // MM-2663 promenade-bench-05 seat
  addAABBCollider(-380, 0.9, -52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -381.40, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2664 promenade-bench-05 leg-L
  addAABBCollider(-381.4, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -378.60, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2665 promenade-bench-05 leg-R
  addAABBCollider(-378.6, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -380.00, 1.15, -51.25, 3.60, 0.12, 0.12)); // MM-2666 promenade-bench-05 underglow
  addBox(M.marbleDark, -358.00, 0.90, 52.00, 3.60, 0.35, 1.40); // MM-2667 promenade-bench-06 seat
  addAABBCollider(-358, 0.9, 52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -359.40, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2668 promenade-bench-06 leg-L
  addAABBCollider(-359.4, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -356.60, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2669 promenade-bench-06 leg-R
  addAABBCollider(-356.6, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -358.00, 1.15, 52.75, 3.60, 0.12, 0.12)); // MM-2670 promenade-bench-06 underglow
  addBox(M.marbleDark, -336.00, 0.90, -52.00, 3.60, 0.35, 1.40); // MM-2671 promenade-bench-07 seat
  addAABBCollider(-336, 0.9, -52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -337.40, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2672 promenade-bench-07 leg-L
  addAABBCollider(-337.4, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -334.60, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2673 promenade-bench-07 leg-R
  addAABBCollider(-334.6, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -336.00, 1.15, -51.25, 3.60, 0.12, 0.12)); // MM-2674 promenade-bench-07 underglow
  addBox(M.marbleDark, -314.00, 0.90, 52.00, 3.60, 0.35, 1.40); // MM-2675 promenade-bench-08 seat
  addAABBCollider(-314, 0.9, 52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -315.40, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2676 promenade-bench-08 leg-L
  addAABBCollider(-315.4, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -312.60, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2677 promenade-bench-08 leg-R
  addAABBCollider(-312.6, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -314.00, 1.15, 52.75, 3.60, 0.12, 0.12)); // MM-2678 promenade-bench-08 underglow
  addBox(M.marbleDark, -292.00, 0.90, -52.00, 3.60, 0.35, 1.40); // MM-2679 promenade-bench-09 seat
  addAABBCollider(-292, 0.9, -52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -293.40, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2680 promenade-bench-09 leg-L
  addAABBCollider(-293.4, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -290.60, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2681 promenade-bench-09 leg-R
  addAABBCollider(-290.6, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -292.00, 1.15, -51.25, 3.60, 0.12, 0.12)); // MM-2682 promenade-bench-09 underglow
  addBox(M.marbleDark, -270.00, 0.90, 52.00, 3.60, 0.35, 1.40); // MM-2683 promenade-bench-10 seat
  addAABBCollider(-270, 0.9, 52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -271.40, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2684 promenade-bench-10 leg-L
  addAABBCollider(-271.4, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -268.60, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2685 promenade-bench-10 leg-R
  addAABBCollider(-268.6, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -270.00, 1.15, 52.75, 3.60, 0.12, 0.12)); // MM-2686 promenade-bench-10 underglow
  addBox(M.marbleDark, -248.00, 0.90, -52.00, 3.60, 0.35, 1.40); // MM-2687 promenade-bench-11 seat
  addAABBCollider(-248, 0.9, -52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -249.40, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2688 promenade-bench-11 leg-L
  addAABBCollider(-249.4, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -246.60, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2689 promenade-bench-11 leg-R
  addAABBCollider(-246.6, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -248.00, 1.15, -51.25, 3.60, 0.12, 0.12)); // MM-2690 promenade-bench-11 underglow
  addBox(M.marbleDark, -226.00, 0.90, 52.00, 3.60, 0.35, 1.40); // MM-2691 promenade-bench-12 seat
  addAABBCollider(-226, 0.9, 52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -227.40, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2692 promenade-bench-12 leg-L
  addAABBCollider(-227.4, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -224.60, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2693 promenade-bench-12 leg-R
  addAABBCollider(-224.6, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -226.00, 1.15, 52.75, 3.60, 0.12, 0.12)); // MM-2694 promenade-bench-12 underglow
  addBox(M.marbleDark, -204.00, 0.90, -52.00, 3.60, 0.35, 1.40); // MM-2695 promenade-bench-13 seat
  addAABBCollider(-204, 0.9, -52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -205.40, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2696 promenade-bench-13 leg-L
  addAABBCollider(-205.4, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -202.60, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2697 promenade-bench-13 leg-R
  addAABBCollider(-202.6, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -204.00, 1.15, -51.25, 3.60, 0.12, 0.12)); // MM-2698 promenade-bench-13 underglow
  addBox(M.marbleDark, -182.00, 0.90, 52.00, 3.60, 0.35, 1.40); // MM-2699 promenade-bench-14 seat
  addAABBCollider(-182, 0.9, 52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -183.40, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2700 promenade-bench-14 leg-L
  addAABBCollider(-183.4, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -180.60, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2701 promenade-bench-14 leg-R
  addAABBCollider(-180.6, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -182.00, 1.15, 52.75, 3.60, 0.12, 0.12)); // MM-2702 promenade-bench-14 underglow
  addBox(M.marbleDark, -160.00, 0.90, -52.00, 3.60, 0.35, 1.40); // MM-2703 promenade-bench-15 seat
  addAABBCollider(-160, 0.9, -52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -161.40, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2704 promenade-bench-15 leg-L
  addAABBCollider(-161.4, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -158.60, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2705 promenade-bench-15 leg-R
  addAABBCollider(-158.6, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -160.00, 1.15, -51.25, 3.60, 0.12, 0.12)); // MM-2706 promenade-bench-15 underglow
  addBox(M.marbleDark, -138.00, 0.90, 52.00, 3.60, 0.35, 1.40); // MM-2707 promenade-bench-16 seat
  addAABBCollider(-138, 0.9, 52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -139.40, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2708 promenade-bench-16 leg-L
  addAABBCollider(-139.4, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -136.60, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2709 promenade-bench-16 leg-R
  addAABBCollider(-136.6, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -138.00, 1.15, 52.75, 3.60, 0.12, 0.12)); // MM-2710 promenade-bench-16 underglow
  addBox(M.marbleDark, -116.00, 0.90, -52.00, 3.60, 0.35, 1.40); // MM-2711 promenade-bench-17 seat
  addAABBCollider(-116, 0.9, -52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -117.40, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2712 promenade-bench-17 leg-L
  addAABBCollider(-117.4, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -114.60, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2713 promenade-bench-17 leg-R
  addAABBCollider(-114.6, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -116.00, 1.15, -51.25, 3.60, 0.12, 0.12)); // MM-2714 promenade-bench-17 underglow
  addBox(M.marbleDark, -94.00, 0.90, 52.00, 3.60, 0.35, 1.40); // MM-2715 promenade-bench-18 seat
  addAABBCollider(-94, 0.9, 52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -95.40, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2716 promenade-bench-18 leg-L
  addAABBCollider(-95.4, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -92.60, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2717 promenade-bench-18 leg-R
  addAABBCollider(-92.6, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -94.00, 1.15, 52.75, 3.60, 0.12, 0.12)); // MM-2718 promenade-bench-18 underglow
  addBox(M.marbleDark, -72.00, 0.90, -52.00, 3.60, 0.35, 1.40); // MM-2719 promenade-bench-19 seat
  addAABBCollider(-72, 0.9, -52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -73.40, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2720 promenade-bench-19 leg-L
  addAABBCollider(-73.4, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -70.60, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2721 promenade-bench-19 leg-R
  addAABBCollider(-70.6, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -72.00, 1.15, -51.25, 3.60, 0.12, 0.12)); // MM-2722 promenade-bench-19 underglow
  addBox(M.marbleDark, -50.00, 0.90, 52.00, 3.60, 0.35, 1.40); // MM-2723 promenade-bench-20 seat
  addAABBCollider(-50, 0.9, 52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -51.40, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2724 promenade-bench-20 leg-L
  addAABBCollider(-51.4, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -48.60, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2725 promenade-bench-20 leg-R
  addAABBCollider(-48.6, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -50.00, 1.15, 52.75, 3.60, 0.12, 0.12)); // MM-2726 promenade-bench-20 underglow
  addBox(M.marbleDark, -28.00, 0.90, -52.00, 3.60, 0.35, 1.40); // MM-2727 promenade-bench-21 seat
  addAABBCollider(-28, 0.9, -52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -29.40, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2728 promenade-bench-21 leg-L
  addAABBCollider(-29.4, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -26.60, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2729 promenade-bench-21 leg-R
  addAABBCollider(-26.6, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -28.00, 1.15, -51.25, 3.60, 0.12, 0.12)); // MM-2730 promenade-bench-21 underglow
  addBox(M.marbleDark, -6.00, 0.90, 52.00, 3.60, 0.35, 1.40); // MM-2731 promenade-bench-22 seat
  addAABBCollider(-6, 0.9, 52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -7.40, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2732 promenade-bench-22 leg-L
  addAABBCollider(-7.4, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, -4.60, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2733 promenade-bench-22 leg-R
  addAABBCollider(-4.6, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, -6.00, 1.15, 52.75, 3.60, 0.12, 0.12)); // MM-2734 promenade-bench-22 underglow
  addBox(M.marbleDark, 16.00, 0.90, -52.00, 3.60, 0.35, 1.40); // MM-2735 promenade-bench-23 seat
  addAABBCollider(16, 0.9, -52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, 14.60, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2736 promenade-bench-23 leg-L
  addAABBCollider(14.6, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, 17.40, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2737 promenade-bench-23 leg-R
  addAABBCollider(17.4, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, 16.00, 1.15, -51.25, 3.60, 0.12, 0.12)); // MM-2738 promenade-bench-23 underglow
  addBox(M.marbleDark, 38.00, 0.90, 52.00, 3.60, 0.35, 1.40); // MM-2739 promenade-bench-24 seat
  addAABBCollider(38, 0.9, 52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, 36.60, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2740 promenade-bench-24 leg-L
  addAABBCollider(36.6, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, 39.40, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2741 promenade-bench-24 leg-R
  addAABBCollider(39.4, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, 38.00, 1.15, 52.75, 3.60, 0.12, 0.12)); // MM-2742 promenade-bench-24 underglow
  addBox(M.marbleDark, 60.00, 0.90, -52.00, 3.60, 0.35, 1.40); // MM-2743 promenade-bench-25 seat
  addAABBCollider(60, 0.9, -52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, 58.60, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2744 promenade-bench-25 leg-L
  addAABBCollider(58.6, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, 61.40, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2745 promenade-bench-25 leg-R
  addAABBCollider(61.4, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, 60.00, 1.15, -51.25, 3.60, 0.12, 0.12)); // MM-2746 promenade-bench-25 underglow
  addBox(M.marbleDark, 82.00, 0.90, 52.00, 3.60, 0.35, 1.40); // MM-2747 promenade-bench-26 seat
  addAABBCollider(82, 0.9, 52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, 80.60, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2748 promenade-bench-26 leg-L
  addAABBCollider(80.6, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, 83.40, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2749 promenade-bench-26 leg-R
  addAABBCollider(83.4, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, 82.00, 1.15, 52.75, 3.60, 0.12, 0.12)); // MM-2750 promenade-bench-26 underglow
  addBox(M.marbleDark, 104.00, 0.90, -52.00, 3.60, 0.35, 1.40); // MM-2751 promenade-bench-27 seat
  addAABBCollider(104, 0.9, -52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, 102.60, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2752 promenade-bench-27 leg-L
  addAABBCollider(102.6, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, 105.40, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2753 promenade-bench-27 leg-R
  addAABBCollider(105.4, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, 104.00, 1.15, -51.25, 3.60, 0.12, 0.12)); // MM-2754 promenade-bench-27 underglow
  addBox(M.marbleDark, 126.00, 0.90, 52.00, 3.60, 0.35, 1.40); // MM-2755 promenade-bench-28 seat
  addAABBCollider(126, 0.9, 52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, 124.60, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2756 promenade-bench-28 leg-L
  addAABBCollider(124.6, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, 127.40, 0.35, 52.00, 0.50, 0.70, 1.20); // MM-2757 promenade-bench-28 leg-R
  addAABBCollider(127.4, 0.35, 52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, 126.00, 1.15, 52.75, 3.60, 0.12, 0.12)); // MM-2758 promenade-bench-28 underglow
  addBox(M.marbleDark, 148.00, 0.90, -52.00, 3.60, 0.35, 1.40); // MM-2759 promenade-bench-29 seat
  addAABBCollider(148, 0.9, -52, 3.6, 0.35, 1.4, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, 146.60, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2760 promenade-bench-29 leg-L
  addAABBCollider(146.6, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  addBox(M.concrete, 149.40, 0.35, -52.00, 0.50, 0.70, 1.20); // MM-2761 promenade-bench-29 leg-R
  addAABBCollider(149.4, 0.35, -52, 0.5, 0.7, 1.2, { kind: 'bench', vaultable: true }); // MM-COLLIDER
  H(addBox(M.neonCyan, 148.00, 1.15, -51.25, 3.60, 0.12, 0.12)); // MM-2762 promenade-bench-29 underglow
  addBox(M.steel, -480.00, 2.20, 60.00, 0.50, 4.40, 0.50); // MM-2763 wayfinding-pylon-00 post
  addAABBCollider(-480, 2.2, 60, 0.5, 4.4, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoPink, -480.00, 3.20, 60.00, 2.60, 1.80, 0.22); // MM-2764 wayfinding-pylon-00 map-panel
  H(addBox(M.neonGold, -480.00, 4.40, 60.00, 3.00, 0.30, 0.30)); // MM-2765 wayfinding-pylon-00 header
  H(addBox(M.steel, -480.00, 1.40, 60.30, 2.60, 0.20, 0.20)); // MM-2766 wayfinding-pylon-00 divider
  addBox(M.marbleDark, -480.00, 0.30, 60.00, 2.20, 0.60, 2.20); // MM-2767 wayfinding-pylon-00 footing
  addAABBCollider(-480, 0.3, 60, 2.2, 0.6, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -480.00, 4.80, 60.00, 3.00, 0.35, 0.50); // MM-2768 wayfinding-pylon-00 cap
  addAABBCollider(-480, 4.8, 60, 3, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -420.00, 2.20, -60.00, 0.50, 4.40, 0.50); // MM-2769 wayfinding-pylon-01 post
  addAABBCollider(-420, 2.2, -60, 0.5, 4.4, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoPink, -420.00, 3.20, -60.00, 2.60, 1.80, 0.22); // MM-2770 wayfinding-pylon-01 map-panel
  H(addBox(M.neonGold, -420.00, 4.40, -60.00, 3.00, 0.30, 0.30)); // MM-2771 wayfinding-pylon-01 header
  H(addBox(M.steel, -420.00, 1.40, -59.70, 2.60, 0.20, 0.20)); // MM-2772 wayfinding-pylon-01 divider
  addBox(M.marbleDark, -420.00, 0.30, -60.00, 2.20, 0.60, 2.20); // MM-2773 wayfinding-pylon-01 footing
  addAABBCollider(-420, 0.3, -60, 2.2, 0.6, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -420.00, 4.80, -60.00, 3.00, 0.35, 0.50); // MM-2774 wayfinding-pylon-01 cap
  addAABBCollider(-420, 4.8, -60, 3, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -360.00, 2.20, 60.00, 0.50, 4.40, 0.50); // MM-2775 wayfinding-pylon-02 post
  addAABBCollider(-360, 2.2, 60, 0.5, 4.4, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoPink, -360.00, 3.20, 60.00, 2.60, 1.80, 0.22); // MM-2776 wayfinding-pylon-02 map-panel
  H(addBox(M.neonGold, -360.00, 4.40, 60.00, 3.00, 0.30, 0.30)); // MM-2777 wayfinding-pylon-02 header
  H(addBox(M.steel, -360.00, 1.40, 60.30, 2.60, 0.20, 0.20)); // MM-2778 wayfinding-pylon-02 divider
  addBox(M.marbleDark, -360.00, 0.30, 60.00, 2.20, 0.60, 2.20); // MM-2779 wayfinding-pylon-02 footing
  addAABBCollider(-360, 0.3, 60, 2.2, 0.6, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -360.00, 4.80, 60.00, 3.00, 0.35, 0.50); // MM-2780 wayfinding-pylon-02 cap
  addAABBCollider(-360, 4.8, 60, 3, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -300.00, 2.20, -60.00, 0.50, 4.40, 0.50); // MM-2781 wayfinding-pylon-03 post
  addAABBCollider(-300, 2.2, -60, 0.5, 4.4, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoPink, -300.00, 3.20, -60.00, 2.60, 1.80, 0.22); // MM-2782 wayfinding-pylon-03 map-panel
  H(addBox(M.neonGold, -300.00, 4.40, -60.00, 3.00, 0.30, 0.30)); // MM-2783 wayfinding-pylon-03 header
  H(addBox(M.steel, -300.00, 1.40, -59.70, 2.60, 0.20, 0.20)); // MM-2784 wayfinding-pylon-03 divider
  addBox(M.marbleDark, -300.00, 0.30, -60.00, 2.20, 0.60, 2.20); // MM-2785 wayfinding-pylon-03 footing
  addAABBCollider(-300, 0.3, -60, 2.2, 0.6, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -300.00, 4.80, -60.00, 3.00, 0.35, 0.50); // MM-2786 wayfinding-pylon-03 cap
  addAABBCollider(-300, 4.8, -60, 3, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -240.00, 2.20, 60.00, 0.50, 4.40, 0.50); // MM-2787 wayfinding-pylon-04 post
  addAABBCollider(-240, 2.2, 60, 0.5, 4.4, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoPink, -240.00, 3.20, 60.00, 2.60, 1.80, 0.22); // MM-2788 wayfinding-pylon-04 map-panel
  H(addBox(M.neonGold, -240.00, 4.40, 60.00, 3.00, 0.30, 0.30)); // MM-2789 wayfinding-pylon-04 header
  H(addBox(M.steel, -240.00, 1.40, 60.30, 2.60, 0.20, 0.20)); // MM-2790 wayfinding-pylon-04 divider
  addBox(M.marbleDark, -240.00, 0.30, 60.00, 2.20, 0.60, 2.20); // MM-2791 wayfinding-pylon-04 footing
  addAABBCollider(-240, 0.3, 60, 2.2, 0.6, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -240.00, 4.80, 60.00, 3.00, 0.35, 0.50); // MM-2792 wayfinding-pylon-04 cap
  addAABBCollider(-240, 4.8, 60, 3, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -180.00, 2.20, -60.00, 0.50, 4.40, 0.50); // MM-2793 wayfinding-pylon-05 post
  addAABBCollider(-180, 2.2, -60, 0.5, 4.4, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoPink, -180.00, 3.20, -60.00, 2.60, 1.80, 0.22); // MM-2794 wayfinding-pylon-05 map-panel
  H(addBox(M.neonGold, -180.00, 4.40, -60.00, 3.00, 0.30, 0.30)); // MM-2795 wayfinding-pylon-05 header
  H(addBox(M.steel, -180.00, 1.40, -59.70, 2.60, 0.20, 0.20)); // MM-2796 wayfinding-pylon-05 divider
  addBox(M.marbleDark, -180.00, 0.30, -60.00, 2.20, 0.60, 2.20); // MM-2797 wayfinding-pylon-05 footing
  addAABBCollider(-180, 0.3, -60, 2.2, 0.6, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -180.00, 4.80, -60.00, 3.00, 0.35, 0.50); // MM-2798 wayfinding-pylon-05 cap
  addAABBCollider(-180, 4.8, -60, 3, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -120.00, 2.20, 60.00, 0.50, 4.40, 0.50); // MM-2799 wayfinding-pylon-06 post
  addAABBCollider(-120, 2.2, 60, 0.5, 4.4, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoPink, -120.00, 3.20, 60.00, 2.60, 1.80, 0.22); // MM-2800 wayfinding-pylon-06 map-panel
  H(addBox(M.neonGold, -120.00, 4.40, 60.00, 3.00, 0.30, 0.30)); // MM-2801 wayfinding-pylon-06 header
  H(addBox(M.steel, -120.00, 1.40, 60.30, 2.60, 0.20, 0.20)); // MM-2802 wayfinding-pylon-06 divider
  addBox(M.marbleDark, -120.00, 0.30, 60.00, 2.20, 0.60, 2.20); // MM-2803 wayfinding-pylon-06 footing
  addAABBCollider(-120, 0.3, 60, 2.2, 0.6, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -120.00, 4.80, 60.00, 3.00, 0.35, 0.50); // MM-2804 wayfinding-pylon-06 cap
  addAABBCollider(-120, 4.8, 60, 3, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, -60.00, 2.20, -60.00, 0.50, 4.40, 0.50); // MM-2805 wayfinding-pylon-07 post
  addAABBCollider(-60, 2.2, -60, 0.5, 4.4, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoPink, -60.00, 3.20, -60.00, 2.60, 1.80, 0.22); // MM-2806 wayfinding-pylon-07 map-panel
  H(addBox(M.neonGold, -60.00, 4.40, -60.00, 3.00, 0.30, 0.30)); // MM-2807 wayfinding-pylon-07 header
  H(addBox(M.steel, -60.00, 1.40, -59.70, 2.60, 0.20, 0.20)); // MM-2808 wayfinding-pylon-07 divider
  addBox(M.marbleDark, -60.00, 0.30, -60.00, 2.20, 0.60, 2.20); // MM-2809 wayfinding-pylon-07 footing
  addAABBCollider(-60, 0.3, -60, 2.2, 0.6, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, -60.00, 4.80, -60.00, 3.00, 0.35, 0.50); // MM-2810 wayfinding-pylon-07 cap
  addAABBCollider(-60, 4.8, -60, 3, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, 0.00, 2.20, 60.00, 0.50, 4.40, 0.50); // MM-2811 wayfinding-pylon-08 post
  addAABBCollider(0, 2.2, 60, 0.5, 4.4, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoPink, 0.00, 3.20, 60.00, 2.60, 1.80, 0.22); // MM-2812 wayfinding-pylon-08 map-panel
  H(addBox(M.neonGold, 0.00, 4.40, 60.00, 3.00, 0.30, 0.30)); // MM-2813 wayfinding-pylon-08 header
  H(addBox(M.steel, 0.00, 1.40, 60.30, 2.60, 0.20, 0.20)); // MM-2814 wayfinding-pylon-08 divider
  addBox(M.marbleDark, 0.00, 0.30, 60.00, 2.20, 0.60, 2.20); // MM-2815 wayfinding-pylon-08 footing
  addAABBCollider(0, 0.3, 60, 2.2, 0.6, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, 0.00, 4.80, 60.00, 3.00, 0.35, 0.50); // MM-2816 wayfinding-pylon-08 cap
  addAABBCollider(0, 4.8, 60, 3, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, 60.00, 2.20, -60.00, 0.50, 4.40, 0.50); // MM-2817 wayfinding-pylon-09 post
  addAABBCollider(60, 2.2, -60, 0.5, 4.4, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoPink, 60.00, 3.20, -60.00, 2.60, 1.80, 0.22); // MM-2818 wayfinding-pylon-09 map-panel
  H(addBox(M.neonGold, 60.00, 4.40, -60.00, 3.00, 0.30, 0.30)); // MM-2819 wayfinding-pylon-09 header
  H(addBox(M.steel, 60.00, 1.40, -59.70, 2.60, 0.20, 0.20)); // MM-2820 wayfinding-pylon-09 divider
  addBox(M.marbleDark, 60.00, 0.30, -60.00, 2.20, 0.60, 2.20); // MM-2821 wayfinding-pylon-09 footing
  addAABBCollider(60, 0.3, -60, 2.2, 0.6, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, 60.00, 4.80, -60.00, 3.00, 0.35, 0.50); // MM-2822 wayfinding-pylon-09 cap
  addAABBCollider(60, 4.8, -60, 3, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, 120.00, 2.20, 60.00, 0.50, 4.40, 0.50); // MM-2823 wayfinding-pylon-10 post
  addAABBCollider(120, 2.2, 60, 0.5, 4.4, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoPink, 120.00, 3.20, 60.00, 2.60, 1.80, 0.22); // MM-2824 wayfinding-pylon-10 map-panel
  H(addBox(M.neonGold, 120.00, 4.40, 60.00, 3.00, 0.30, 0.30)); // MM-2825 wayfinding-pylon-10 header
  H(addBox(M.steel, 120.00, 1.40, 60.30, 2.60, 0.20, 0.20)); // MM-2826 wayfinding-pylon-10 divider
  addBox(M.marbleDark, 120.00, 0.30, 60.00, 2.20, 0.60, 2.20); // MM-2827 wayfinding-pylon-10 footing
  addAABBCollider(120, 0.3, 60, 2.2, 0.6, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, 120.00, 4.80, 60.00, 3.00, 0.35, 0.50); // MM-2828 wayfinding-pylon-10 cap
  addAABBCollider(120, 4.8, 60, 3, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.steel, 180.00, 2.20, -60.00, 0.50, 4.40, 0.50); // MM-2829 wayfinding-pylon-11 post
  addAABBCollider(180, 2.2, -60, 0.5, 4.4, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.holoPink, 180.00, 3.20, -60.00, 2.60, 1.80, 0.22); // MM-2830 wayfinding-pylon-11 map-panel
  H(addBox(M.neonGold, 180.00, 4.40, -60.00, 3.00, 0.30, 0.30)); // MM-2831 wayfinding-pylon-11 header
  H(addBox(M.steel, 180.00, 1.40, -59.70, 2.60, 0.20, 0.20)); // MM-2832 wayfinding-pylon-11 divider
  addBox(M.marbleDark, 180.00, 0.30, -60.00, 2.20, 0.60, 2.20); // MM-2833 wayfinding-pylon-11 footing
  addAABBCollider(180, 0.3, -60, 2.2, 0.6, 2.2, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.marbleDark, 180.00, 4.80, -60.00, 3.00, 0.35, 0.50); // MM-2834 wayfinding-pylon-11 cap
  addAABBCollider(180, 4.8, -60, 3, 0.35, 0.5, { kind: 'civic', vaultable: false }); // MM-COLLIDER
  addBox(M.concrete, -440.00, 0.50, 52.00, 6.00, 1.00, 4.00); // MM-2835 kiosk-0 counter-base
  addAABBCollider(-440, 0.5, 52, 6, 1, 4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -440.00, 1.20, 52.00, 6.40, 0.40, 4.40); // MM-2836 kiosk-0 counter-top
  addAABBCollider(-440, 1.2, 52, 6.4, 0.4, 4.4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  addBox(M.glassDark, -440.00, 3.00, 52.00, 5.60, 2.60, 3.60); // MM-2837 kiosk-0 glass-booth
  addBox(M.steel, -440.00, 4.60, 52.00, 6.40, 0.40, 4.40); // MM-2838 kiosk-0 roof
  addAABBCollider(-440, 4.6, 52, 6.4, 0.4, 4.4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  H(addBox(M.holoBlue, -440.00, 5.20, 52.00, 3.00, 1.00, 0.20)); // MM-2839 kiosk-0 sign-band
  H(addBox(M.neonCyan, -442.00, 2.00, 54.00, 0.30, 2.00, 0.30)); // MM-2840 kiosk-0 corner-light
  addSphere(M.lampGlow, -438.00, 5.00, 52.00, 0.80, 0.80, 0.80); // MM-2841 kiosk-0 roof-beacon
  addBox(M.concrete, -370.00, 0.50, -52.00, 6.00, 1.00, 4.00); // MM-2842 kiosk-1 counter-base
  addAABBCollider(-370, 0.5, -52, 6, 1, 4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -370.00, 1.20, -52.00, 6.40, 0.40, 4.40); // MM-2843 kiosk-1 counter-top
  addAABBCollider(-370, 1.2, -52, 6.4, 0.4, 4.4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  addBox(M.glassDark, -370.00, 3.00, -52.00, 5.60, 2.60, 3.60); // MM-2844 kiosk-1 glass-booth
  addBox(M.steel, -370.00, 4.60, -52.00, 6.40, 0.40, 4.40); // MM-2845 kiosk-1 roof
  addAABBCollider(-370, 4.6, -52, 6.4, 0.4, 4.4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  H(addBox(M.holoBlue, -370.00, 5.20, -52.00, 3.00, 1.00, 0.20)); // MM-2846 kiosk-1 sign-band
  H(addBox(M.neonCyan, -372.00, 2.00, -50.00, 0.30, 2.00, 0.30)); // MM-2847 kiosk-1 corner-light
  addSphere(M.lampGlow, -368.00, 5.00, -52.00, 0.80, 0.80, 0.80); // MM-2848 kiosk-1 roof-beacon
  addBox(M.concrete, -300.00, 0.50, 52.00, 6.00, 1.00, 4.00); // MM-2849 kiosk-2 counter-base
  addAABBCollider(-300, 0.5, 52, 6, 1, 4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -300.00, 1.20, 52.00, 6.40, 0.40, 4.40); // MM-2850 kiosk-2 counter-top
  addAABBCollider(-300, 1.2, 52, 6.4, 0.4, 4.4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  addBox(M.glassDark, -300.00, 3.00, 52.00, 5.60, 2.60, 3.60); // MM-2851 kiosk-2 glass-booth
  addBox(M.steel, -300.00, 4.60, 52.00, 6.40, 0.40, 4.40); // MM-2852 kiosk-2 roof
  addAABBCollider(-300, 4.6, 52, 6.4, 0.4, 4.4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  H(addBox(M.holoBlue, -300.00, 5.20, 52.00, 3.00, 1.00, 0.20)); // MM-2853 kiosk-2 sign-band
  H(addBox(M.neonCyan, -302.00, 2.00, 54.00, 0.30, 2.00, 0.30)); // MM-2854 kiosk-2 corner-light
  addSphere(M.lampGlow, -298.00, 5.00, 52.00, 0.80, 0.80, 0.80); // MM-2855 kiosk-2 roof-beacon
  addBox(M.concrete, -230.00, 0.50, -52.00, 6.00, 1.00, 4.00); // MM-2856 kiosk-3 counter-base
  addAABBCollider(-230, 0.5, -52, 6, 1, 4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -230.00, 1.20, -52.00, 6.40, 0.40, 4.40); // MM-2857 kiosk-3 counter-top
  addAABBCollider(-230, 1.2, -52, 6.4, 0.4, 4.4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  addBox(M.glassDark, -230.00, 3.00, -52.00, 5.60, 2.60, 3.60); // MM-2858 kiosk-3 glass-booth
  addBox(M.steel, -230.00, 4.60, -52.00, 6.40, 0.40, 4.40); // MM-2859 kiosk-3 roof
  addAABBCollider(-230, 4.6, -52, 6.4, 0.4, 4.4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  H(addBox(M.holoBlue, -230.00, 5.20, -52.00, 3.00, 1.00, 0.20)); // MM-2860 kiosk-3 sign-band
  H(addBox(M.neonCyan, -232.00, 2.00, -50.00, 0.30, 2.00, 0.30)); // MM-2861 kiosk-3 corner-light
  addSphere(M.lampGlow, -228.00, 5.00, -52.00, 0.80, 0.80, 0.80); // MM-2862 kiosk-3 roof-beacon
  addBox(M.concrete, -160.00, 0.50, 52.00, 6.00, 1.00, 4.00); // MM-2863 kiosk-4 counter-base
  addAABBCollider(-160, 0.5, 52, 6, 1, 4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -160.00, 1.20, 52.00, 6.40, 0.40, 4.40); // MM-2864 kiosk-4 counter-top
  addAABBCollider(-160, 1.2, 52, 6.4, 0.4, 4.4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  addBox(M.glassDark, -160.00, 3.00, 52.00, 5.60, 2.60, 3.60); // MM-2865 kiosk-4 glass-booth
  addBox(M.steel, -160.00, 4.60, 52.00, 6.40, 0.40, 4.40); // MM-2866 kiosk-4 roof
  addAABBCollider(-160, 4.6, 52, 6.4, 0.4, 4.4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  H(addBox(M.holoBlue, -160.00, 5.20, 52.00, 3.00, 1.00, 0.20)); // MM-2867 kiosk-4 sign-band
  H(addBox(M.neonCyan, -162.00, 2.00, 54.00, 0.30, 2.00, 0.30)); // MM-2868 kiosk-4 corner-light
  addSphere(M.lampGlow, -158.00, 5.00, 52.00, 0.80, 0.80, 0.80); // MM-2869 kiosk-4 roof-beacon
  addBox(M.concrete, -90.00, 0.50, -52.00, 6.00, 1.00, 4.00); // MM-2870 kiosk-5 counter-base
  addAABBCollider(-90, 0.5, -52, 6, 1, 4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -90.00, 1.20, -52.00, 6.40, 0.40, 4.40); // MM-2871 kiosk-5 counter-top
  addAABBCollider(-90, 1.2, -52, 6.4, 0.4, 4.4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  addBox(M.glassDark, -90.00, 3.00, -52.00, 5.60, 2.60, 3.60); // MM-2872 kiosk-5 glass-booth
  addBox(M.steel, -90.00, 4.60, -52.00, 6.40, 0.40, 4.40); // MM-2873 kiosk-5 roof
  addAABBCollider(-90, 4.6, -52, 6.4, 0.4, 4.4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  H(addBox(M.holoBlue, -90.00, 5.20, -52.00, 3.00, 1.00, 0.20)); // MM-2874 kiosk-5 sign-band
  H(addBox(M.neonCyan, -92.00, 2.00, -50.00, 0.30, 2.00, 0.30)); // MM-2875 kiosk-5 corner-light
  addSphere(M.lampGlow, -88.00, 5.00, -52.00, 0.80, 0.80, 0.80); // MM-2876 kiosk-5 roof-beacon
  addBox(M.concrete, -20.00, 0.50, 52.00, 6.00, 1.00, 4.00); // MM-2877 kiosk-6 counter-base
  addAABBCollider(-20, 0.5, 52, 6, 1, 4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, -20.00, 1.20, 52.00, 6.40, 0.40, 4.40); // MM-2878 kiosk-6 counter-top
  addAABBCollider(-20, 1.2, 52, 6.4, 0.4, 4.4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  addBox(M.glassDark, -20.00, 3.00, 52.00, 5.60, 2.60, 3.60); // MM-2879 kiosk-6 glass-booth
  addBox(M.steel, -20.00, 4.60, 52.00, 6.40, 0.40, 4.40); // MM-2880 kiosk-6 roof
  addAABBCollider(-20, 4.6, 52, 6.4, 0.4, 4.4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  H(addBox(M.holoBlue, -20.00, 5.20, 52.00, 3.00, 1.00, 0.20)); // MM-2881 kiosk-6 sign-band
  H(addBox(M.neonCyan, -22.00, 2.00, 54.00, 0.30, 2.00, 0.30)); // MM-2882 kiosk-6 corner-light
  addSphere(M.lampGlow, -18.00, 5.00, 52.00, 0.80, 0.80, 0.80); // MM-2883 kiosk-6 roof-beacon
  addBox(M.concrete, 50.00, 0.50, -52.00, 6.00, 1.00, 4.00); // MM-2884 kiosk-7 counter-base
  addAABBCollider(50, 0.5, -52, 6, 1, 4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  addBox(M.marbleDark, 50.00, 1.20, -52.00, 6.40, 0.40, 4.40); // MM-2885 kiosk-7 counter-top
  addAABBCollider(50, 1.2, -52, 6.4, 0.4, 4.4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  addBox(M.glassDark, 50.00, 3.00, -52.00, 5.60, 2.60, 3.60); // MM-2886 kiosk-7 glass-booth
  addBox(M.steel, 50.00, 4.60, -52.00, 6.40, 0.40, 4.40); // MM-2887 kiosk-7 roof
  addAABBCollider(50, 4.6, -52, 6.4, 0.4, 4.4, { kind: 'kiosk', vaultable: true }); // MM-COLLIDER
  H(addBox(M.holoBlue, 50.00, 5.20, -52.00, 3.00, 1.00, 0.20)); // MM-2888 kiosk-7 sign-band
  H(addBox(M.neonCyan, 48.00, 2.00, -50.00, 0.30, 2.00, 0.30)); // MM-2889 kiosk-7 corner-light
  addSphere(M.lampGlow, 52.00, 5.00, -52.00, 0.80, 0.80, 0.80); // MM-2890 kiosk-7 roof-beacon

  // Lincoln memorial colonnade silhouette (anchors to LANDMARKS when present)
  let lmx = -584, lmz = 0;
  for (let li = 0; li < (LANDMARKS || []).length; li++) {
    const lm = LANDMARKS[li];
    if (lm && lm.id === 'lincoln' && Number.isFinite(lm.x)) { lmx = lm.x; lmz = lm.z; break; }
  }
  addBox(M.neonGold, lmx, 21.6, lmz + 26.4, 40.00, 0.55, 0.55); // MM-lincoln-pediment-line
  for (let col = -22; col <= 22; col += 5.5) {
    addBox(M.neonGold, lmx + 15.6, 12.0, lmz + col, 0.45, 17.5, 0.45); // MM-lincoln-col-E
    addBox(M.neonGold, lmx - 15.6, 12.0, lmz + col, 0.45, 17.5, 0.45); // MM-lincoln-col-W
  }

  // ============ PER-FRAME HOOKS (flag wave + beacon spin + DETAIL gating) ============
  // Chunk culling runs first in update(); this callback runs after (animated[] order),
  // so detail gating wins for heavy trim while chunk enable/disable still applies to the rest.
  let mmLastDetail = -2;
  animated.push((t, dt, view, detail) => {
    for (let i = 0; i < flagWavers.length; i++) {
      const w = flagWavers[i];
      w.a.rotation.y = Math.sin(t * w.speed + w.phase) * 0.38;
      if (w.b) w.b.rotation.y = Math.sin(t * w.speed * 1.3 + w.phase + 1.1) * 0.5;
    }
    beaconNode.rotation.y = t * 1.2;
    beaconNode.position.y = BEACON_Y + Math.sin(t * 2.0) * 0.6;
    const d = (typeof detail === 'number') ? detail : ((view && typeof view.detail === 'number') ? view.detail : 3);
    if (d !== mmLastDetail) {
      mmLastDetail = d;
      const show = d >= 1;
      for (let i = 0; i < heavyDetail.length; i++) heavyDetail[i].setEnabled(show);
    }
  });
  return { district: 'mall', structures: stats, heavy: heavyDetail.length, flags: flagWavers.length };
}

export default buildMallMonuments;

