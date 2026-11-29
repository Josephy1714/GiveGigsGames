// Pentagon Fortress megadetail module - generated verbose build.
// KIT contract: export function buildPentagonFortress(api) with the applyHyperDensity api object.
// Uses ONLY shared M.* materials + addBox/addCyl/addSphere/addSurfaceBox/addAABBCollider helpers.
// Seeded RNG only via api.rand (R). No Math.random. No new materials. Static meshes frozen+unpickable
// via kit helpers; repeats via instancing; LOD/cull via registerChunkMesh (inside helpers).
// DETAIL flag: api.detail (0..3 = renderScaleIndex); heavy sub-parts gated on detail>=1/2.
export function buildPentagonFortress(api) {
  const { M, addBox, addCyl, addSphere, addSurfaceBox, addAABBCollider, rand, animated } = api;
  const R = () => rand();
  const detail = (api && typeof api.detail === 'number') ? api.detail : 3;
  // South Bank armor-deck anchor (pairs with city-builder M.armorDeck @ -488, -700).
  const PX = -488.0, PZ = -700.0;
  const beacons = [];
  const j = () => (R() - 0.5) * 2.0;
  // ===== MODULE A: pentagon mass - 5 wedges, rings, parapets, cornices =====
  // ---- wedge W0 face angle 0.0 deg: outer wall, cornice bands, glazing strips, pilasters ----
  addBox(M.pentagonWall, PX + -39.10, 8.0, PZ + -9.39, 9.0, 16.0, 62.0, 0.00000, true, { kind: 'pentagon_wall', vaultable: false });
  addBox(M.concrete, PX + -3.49, 12.50, PZ + -29.10, 9.09, 0.50, 52.11, 0.00713, false, { kind: 'pentagon_cornice_w0_0' }); // cornice band
  addBox(M.concrete, PX + 28.77, 13.60, PZ + -8.06, 13.98, 0.50, 55.96, -0.12065, false, { kind: 'pentagon_cornice_w0_1' }); // cornice band
  addBox(M.concrete, PX + -14.20, 14.70, PZ + 29.21, 11.62, 0.50, 52.44, -0.05518, false, { kind: 'pentagon_cornice_w0_2' }); // cornice band
  addBox(M.concrete, PX + -10.08, 15.80, PZ + 37.48, 10.63, 0.50, 51.74, -0.19878, false, { kind: 'pentagon_cornice_w0_3' }); // cornice band
  addBox(M.concrete, PX + -24.73, 16.90, PZ + -16.73, 8.49, 0.50, 56.00, 0.11804, false, { kind: 'pentagon_cornice_w0_4' }); // cornice band
  addBox(M.concrete, PX + 24.14, 18.00, PZ + 37.29, 12.29, 0.50, 59.66, 0.04337, false, { kind: 'pentagon_cornice_w0_5' }); // cornice band
  addBox(M.glassDark, PX + 2.01, 9.50, PZ + -20.80, 5.89, 1.79, 0.35, 0.15911, false, { kind: 'pentagon_glaze_w0_0' }); // glazing bar strip
  addBox(M.glassDark, PX + -2.32, 7.72, PZ + -14.23, 3.31, 1.81, 0.35, -0.09601, false, { kind: 'pentagon_glaze_w0_1' }); // glazing bar strip
  addBox(M.glassDark, PX + 12.10, 7.72, PZ + -26.32, 3.91, 1.23, 0.35, -0.16905, false, { kind: 'pentagon_glaze_w0_2' }); // glazing bar strip
  addBox(M.glassDark, PX + 27.84, 6.69, PZ + -34.31, 6.17, 1.85, 0.35, 0.22465, false, { kind: 'pentagon_glaze_w0_3' }); // glazing bar strip
  addBox(M.glassDark, PX + -50.84, 7.15, PZ + 10.52, 3.52, 1.78, 0.35, -0.02007, false, { kind: 'pentagon_glaze_w0_4' }); // glazing bar strip
  addBox(M.glassDark, PX + -33.44, 8.45, PZ + 2.22, 3.92, 1.44, 0.35, -0.20202, false, { kind: 'pentagon_glaze_w0_5' }); // glazing bar strip
  addBox(M.glassDark, PX + -12.98, 7.83, PZ + 4.24, 5.07, 1.77, 0.35, -0.12625, false, { kind: 'pentagon_glaze_w0_6' }); // glazing bar strip
  addBox(M.glassDark, PX + -17.34, 4.89, PZ + 2.67, 6.15, 1.31, 0.35, 0.05482, false, { kind: 'pentagon_glaze_w0_7' }); // glazing bar strip
  addBox(M.marbleDark, PX + 32.21, 4.2, PZ + 22.07, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w0_0' }); // pilaster
  addBox(M.marbleDark, PX + 46.18, 4.2, PZ + 36.98, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w0_1' }); // pilaster
  addBox(M.marbleDark, PX + 53.24, 4.2, PZ + 1.30, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w0_2' }); // pilaster
  addBox(M.marbleDark, PX + 19.08, 4.2, PZ + -33.21, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w0_3' }); // pilaster
  addBox(M.marbleDark, PX + -30.33, 4.2, PZ + 29.50, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w0_4' }); // pilaster
  addBox(M.marbleDark, PX + -47.41, 4.2, PZ + -17.22, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w0_5' }); // pilaster
  addBox(M.marbleDark, PX + 36.62, 4.2, PZ + -38.87, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w0_6' }); // pilaster
  addBox(M.marbleDark, PX + -49.74, 4.2, PZ + 35.52, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w0_7' }); // pilaster
  addBox(M.marbleDark, PX + -17.75, 4.2, PZ + -36.81, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w0_8' }); // pilaster
  addBox(M.marbleDark, PX + 41.33, 4.2, PZ + 0.35, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w0_9' }); // pilaster
  // ---- wedge W1 face angle 72.0 deg: outer wall, cornice bands, glazing strips, pilasters ----
  addBox(M.pentagonWall, PX + 6.96, 8.0, PZ + 34.76, 9.0, 16.0, 62.0, 1.25664, true, { kind: 'pentagon_wall', vaultable: false });
  addBox(M.concrete, PX + 44.36, 12.50, PZ + 8.69, 8.98, 0.50, 51.55, 0.01224, false, { kind: 'pentagon_cornice_w1_0' }); // cornice band
  addBox(M.concrete, PX + -48.14, 13.60, PZ + -22.48, 9.48, 0.50, 59.01, -0.16958, false, { kind: 'pentagon_cornice_w1_1' }); // cornice band
  addBox(M.concrete, PX + 15.90, 14.70, PZ + -12.26, 10.01, 0.50, 50.60, -0.08637, false, { kind: 'pentagon_cornice_w1_2' }); // cornice band
  addBox(M.concrete, PX + -50.05, 15.80, PZ + 0.24, 9.78, 0.50, 57.41, 0.15928, false, { kind: 'pentagon_cornice_w1_3' }); // cornice band
  addBox(M.concrete, PX + 51.69, 16.90, PZ + -3.99, 11.68, 0.50, 59.19, 0.03153, false, { kind: 'pentagon_cornice_w1_4' }); // cornice band
  addBox(M.concrete, PX + -2.21, 18.00, PZ + -18.82, 9.82, 0.50, 55.39, 0.09568, false, { kind: 'pentagon_cornice_w1_5' }); // cornice band
  addBox(M.glassDark, PX + -26.77, 5.80, PZ + -23.61, 4.69, 1.83, 0.35, 0.02386, false, { kind: 'pentagon_glaze_w1_0' }); // glazing bar strip
  addBox(M.glassDark, PX + 51.05, 4.84, PZ + 31.54, 3.02, 1.45, 0.35, 0.11187, false, { kind: 'pentagon_glaze_w1_1' }); // glazing bar strip
  addBox(M.glassDark, PX + 21.08, 10.56, PZ + 18.29, 3.86, 1.96, 0.35, 0.21790, false, { kind: 'pentagon_glaze_w1_2' }); // glazing bar strip
  addBox(M.glassDark, PX + 46.40, 5.94, PZ + 24.65, 4.00, 1.26, 0.35, 0.08205, false, { kind: 'pentagon_glaze_w1_3' }); // glazing bar strip
  addBox(M.glassDark, PX + -43.56, 10.21, PZ + 34.16, 6.09, 1.22, 0.35, -0.23094, false, { kind: 'pentagon_glaze_w1_4' }); // glazing bar strip
  addBox(M.glassDark, PX + -49.52, 8.59, PZ + -3.01, 6.55, 1.51, 0.35, -0.23912, false, { kind: 'pentagon_glaze_w1_5' }); // glazing bar strip
  addBox(M.glassDark, PX + 10.08, 7.81, PZ + 9.43, 5.29, 1.80, 0.35, 0.26538, false, { kind: 'pentagon_glaze_w1_6' }); // glazing bar strip
  addBox(M.glassDark, PX + -34.02, 10.31, PZ + 2.25, 4.49, 1.98, 0.35, 0.28074, false, { kind: 'pentagon_glaze_w1_7' }); // glazing bar strip
  addBox(M.marbleDark, PX + -1.83, 4.2, PZ + -36.08, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w1_0' }); // pilaster
  addBox(M.marbleDark, PX + -28.00, 4.2, PZ + -9.39, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w1_1' }); // pilaster
  addBox(M.marbleDark, PX + 22.99, 4.2, PZ + 3.60, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w1_2' }); // pilaster
  addBox(M.marbleDark, PX + -0.01, 4.2, PZ + 7.12, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w1_3' }); // pilaster
  addBox(M.marbleDark, PX + -13.14, 4.2, PZ + 1.07, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w1_4' }); // pilaster
  addBox(M.marbleDark, PX + 28.95, 4.2, PZ + -7.62, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w1_5' }); // pilaster
  addBox(M.marbleDark, PX + 26.58, 4.2, PZ + -17.19, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w1_6' }); // pilaster
  addBox(M.marbleDark, PX + -11.98, 4.2, PZ + 34.09, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w1_7' }); // pilaster
  addBox(M.marbleDark, PX + 38.96, 4.2, PZ + -29.93, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w1_8' }); // pilaster
  addBox(M.marbleDark, PX + -42.26, 4.2, PZ + -0.57, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w1_9' }); // pilaster
  // ---- wedge W2 face angle 144.0 deg: outer wall, cornice bands, glazing strips, pilasters ----
  addBox(M.pentagonWall, PX + 31.67, 8.0, PZ + 23.85, 9.0, 16.0, 62.0, 2.51327, true, { kind: 'pentagon_wall', vaultable: false });
  addBox(M.concrete, PX + 28.54, 12.50, PZ + -34.54, 10.36, 0.50, 59.05, 0.05224, false, { kind: 'pentagon_cornice_w2_0' }); // cornice band
  addBox(M.concrete, PX + -45.63, 13.60, PZ + -11.40, 8.85, 0.50, 55.95, -0.16317, false, { kind: 'pentagon_cornice_w2_1' }); // cornice band
  addBox(M.concrete, PX + -42.11, 14.70, PZ + -31.34, 13.49, 0.50, 58.91, 0.12174, false, { kind: 'pentagon_cornice_w2_2' }); // cornice band
  addBox(M.concrete, PX + -25.00, 15.80, PZ + -11.77, 11.28, 0.50, 51.59, -0.10243, false, { kind: 'pentagon_cornice_w2_3' }); // cornice band
  addBox(M.concrete, PX + 7.55, 16.90, PZ + -32.37, 12.48, 0.50, 57.74, 0.06679, false, { kind: 'pentagon_cornice_w2_4' }); // cornice band
  addBox(M.concrete, PX + 7.67, 18.00, PZ + -37.72, 12.85, 0.50, 56.53, -0.07053, false, { kind: 'pentagon_cornice_w2_5' }); // cornice band
  addBox(M.glassDark, PX + -12.09, 5.01, PZ + -22.66, 4.27, 1.34, 0.35, 0.06795, false, { kind: 'pentagon_glaze_w2_0' }); // glazing bar strip
  addBox(M.glassDark, PX + 1.52, 10.80, PZ + -10.82, 3.85, 1.91, 0.35, 0.11110, false, { kind: 'pentagon_glaze_w2_1' }); // glazing bar strip
  addBox(M.glassDark, PX + -40.65, 7.06, PZ + -15.41, 3.92, 1.35, 0.35, -0.08877, false, { kind: 'pentagon_glaze_w2_2' }); // glazing bar strip
  addBox(M.glassDark, PX + -33.54, 7.21, PZ + -26.30, 4.55, 1.89, 0.35, -0.13993, false, { kind: 'pentagon_glaze_w2_3' }); // glazing bar strip
  addBox(M.glassDark, PX + -19.77, 10.82, PZ + 4.72, 3.03, 1.63, 0.35, 0.10188, false, { kind: 'pentagon_glaze_w2_4' }); // glazing bar strip
  addBox(M.glassDark, PX + -33.54, 5.46, PZ + 28.18, 4.27, 1.26, 0.35, -0.25642, false, { kind: 'pentagon_glaze_w2_5' }); // glazing bar strip
  addBox(M.glassDark, PX + -8.52, 7.82, PZ + 1.78, 3.00, 1.72, 0.35, 0.25016, false, { kind: 'pentagon_glaze_w2_6' }); // glazing bar strip
  addBox(M.glassDark, PX + -48.25, 9.78, PZ + 32.50, 6.66, 1.89, 0.35, 0.09617, false, { kind: 'pentagon_glaze_w2_7' }); // glazing bar strip
  addBox(M.marbleDark, PX + -5.24, 4.2, PZ + -4.29, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w2_0' }); // pilaster
  addBox(M.marbleDark, PX + -37.78, 4.2, PZ + -25.14, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w2_1' }); // pilaster
  addBox(M.marbleDark, PX + 39.90, 4.2, PZ + -34.24, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w2_2' }); // pilaster
  addBox(M.marbleDark, PX + 12.02, 4.2, PZ + 13.95, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w2_3' }); // pilaster
  addBox(M.marbleDark, PX + -4.73, 4.2, PZ + 28.09, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w2_4' }); // pilaster
  addBox(M.marbleDark, PX + -0.63, 4.2, PZ + -11.84, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w2_5' }); // pilaster
  addBox(M.marbleDark, PX + 15.05, 4.2, PZ + -21.13, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w2_6' }); // pilaster
  addBox(M.marbleDark, PX + -33.76, 4.2, PZ + 14.45, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w2_7' }); // pilaster
  addBox(M.marbleDark, PX + -13.53, 4.2, PZ + 32.99, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w2_8' }); // pilaster
  addBox(M.marbleDark, PX + 1.61, 4.2, PZ + 15.62, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w2_9' }); // pilaster
  // ---- wedge W3 face angle 216.0 deg: outer wall, cornice bands, glazing strips, pilasters ----
  addBox(M.pentagonWall, PX + 43.45, 8.0, PZ + -37.73, 9.0, 16.0, 62.0, 3.76991, true, { kind: 'pentagon_wall', vaultable: false });
  addBox(M.concrete, PX + -15.62, 12.50, PZ + 6.69, 11.53, 0.50, 58.12, 0.01827, false, { kind: 'pentagon_cornice_w3_0' }); // cornice band
  addBox(M.concrete, PX + -49.52, 13.60, PZ + -23.04, 12.29, 0.50, 55.30, -0.09233, false, { kind: 'pentagon_cornice_w3_1' }); // cornice band
  addBox(M.concrete, PX + -27.28, 14.70, PZ + -37.12, 9.91, 0.50, 55.98, -0.11854, false, { kind: 'pentagon_cornice_w3_2' }); // cornice band
  addBox(M.concrete, PX + -21.22, 15.80, PZ + 1.93, 10.02, 0.50, 58.13, 0.05935, false, { kind: 'pentagon_cornice_w3_3' }); // cornice band
  addBox(M.concrete, PX + -46.26, 16.90, PZ + -33.70, 10.91, 0.50, 57.65, 0.01543, false, { kind: 'pentagon_cornice_w3_4' }); // cornice band
  addBox(M.concrete, PX + 19.67, 18.00, PZ + -13.91, 12.29, 0.50, 53.04, 0.14787, false, { kind: 'pentagon_cornice_w3_5' }); // cornice band
  addBox(M.glassDark, PX + -11.34, 6.16, PZ + 26.03, 5.00, 1.36, 0.35, -0.23866, false, { kind: 'pentagon_glaze_w3_0' }); // glazing bar strip
  addBox(M.glassDark, PX + -4.92, 8.88, PZ + -0.98, 3.09, 1.35, 0.35, 0.28977, false, { kind: 'pentagon_glaze_w3_1' }); // glazing bar strip
  addBox(M.glassDark, PX + -7.50, 6.02, PZ + 32.34, 3.46, 1.49, 0.35, -0.02603, false, { kind: 'pentagon_glaze_w3_2' }); // glazing bar strip
  addBox(M.glassDark, PX + 33.57, 6.65, PZ + 11.38, 3.47, 1.43, 0.35, 0.00260, false, { kind: 'pentagon_glaze_w3_3' }); // glazing bar strip
  addBox(M.glassDark, PX + 20.41, 4.43, PZ + 14.48, 6.27, 1.70, 0.35, 0.08572, false, { kind: 'pentagon_glaze_w3_4' }); // glazing bar strip
  addBox(M.glassDark, PX + 29.94, 8.32, PZ + 7.00, 4.88, 1.27, 0.35, -0.19519, false, { kind: 'pentagon_glaze_w3_5' }); // glazing bar strip
  addBox(M.glassDark, PX + -43.77, 9.04, PZ + 30.70, 6.15, 1.99, 0.35, -0.29287, false, { kind: 'pentagon_glaze_w3_6' }); // glazing bar strip
  addBox(M.glassDark, PX + 51.57, 4.16, PZ + 34.54, 6.53, 1.85, 0.35, -0.13030, false, { kind: 'pentagon_glaze_w3_7' }); // glazing bar strip
  addBox(M.marbleDark, PX + 29.76, 4.2, PZ + 23.70, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w3_0' }); // pilaster
  addBox(M.marbleDark, PX + -51.11, 4.2, PZ + 27.20, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w3_1' }); // pilaster
  addBox(M.marbleDark, PX + -8.27, 4.2, PZ + 4.02, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w3_2' }); // pilaster
  addBox(M.marbleDark, PX + -12.86, 4.2, PZ + 31.92, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w3_3' }); // pilaster
  addBox(M.marbleDark, PX + -45.96, 4.2, PZ + -34.50, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w3_4' }); // pilaster
  addBox(M.marbleDark, PX + -53.84, 4.2, PZ + 32.77, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w3_5' }); // pilaster
  addBox(M.marbleDark, PX + -19.59, 4.2, PZ + 1.87, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w3_6' }); // pilaster
  addBox(M.marbleDark, PX + 39.71, 4.2, PZ + 13.15, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w3_7' }); // pilaster
  addBox(M.marbleDark, PX + -1.41, 4.2, PZ + 25.79, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w3_8' }); // pilaster
  addBox(M.marbleDark, PX + -3.53, 4.2, PZ + 15.45, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w3_9' }); // pilaster
  // ---- wedge W4 face angle 288.0 deg: outer wall, cornice bands, glazing strips, pilasters ----
  addBox(M.pentagonWall, PX + 3.34, 8.0, PZ + 25.75, 9.0, 16.0, 62.0, 5.02655, true, { kind: 'pentagon_wall', vaultable: false });
  addBox(M.concrete, PX + -27.08, 12.50, PZ + -29.86, 10.11, 0.50, 58.75, -0.15539, false, { kind: 'pentagon_cornice_w4_0' }); // cornice band
  addBox(M.concrete, PX + -52.52, 13.60, PZ + -31.67, 8.86, 0.50, 53.16, 0.06560, false, { kind: 'pentagon_cornice_w4_1' }); // cornice band
  addBox(M.concrete, PX + -17.35, 14.70, PZ + -8.54, 10.33, 0.50, 50.07, 0.06891, false, { kind: 'pentagon_cornice_w4_2' }); // cornice band
  addBox(M.concrete, PX + -49.22, 15.80, PZ + -13.49, 8.35, 0.50, 57.38, 0.02497, false, { kind: 'pentagon_cornice_w4_3' }); // cornice band
  addBox(M.concrete, PX + -25.03, 16.90, PZ + 2.23, 11.27, 0.50, 52.35, 0.08495, false, { kind: 'pentagon_cornice_w4_4' }); // cornice band
  addBox(M.concrete, PX + -8.77, 18.00, PZ + 0.80, 12.19, 0.50, 58.74, -0.03839, false, { kind: 'pentagon_cornice_w4_5' }); // cornice band
  addBox(M.glassDark, PX + 36.86, 4.42, PZ + 23.26, 6.78, 1.28, 0.35, -0.10354, false, { kind: 'pentagon_glaze_w4_0' }); // glazing bar strip
  addBox(M.glassDark, PX + 42.80, 8.89, PZ + 18.21, 3.81, 1.22, 0.35, -0.29891, false, { kind: 'pentagon_glaze_w4_1' }); // glazing bar strip
  addBox(M.glassDark, PX + 8.34, 10.97, PZ + -10.21, 4.24, 1.36, 0.35, 0.18338, false, { kind: 'pentagon_glaze_w4_2' }); // glazing bar strip
  addBox(M.glassDark, PX + -5.11, 10.63, PZ + 12.32, 3.13, 1.48, 0.35, -0.08191, false, { kind: 'pentagon_glaze_w4_3' }); // glazing bar strip
  addBox(M.glassDark, PX + -21.95, 5.17, PZ + 33.99, 4.31, 1.30, 0.35, 0.15736, false, { kind: 'pentagon_glaze_w4_4' }); // glazing bar strip
  addBox(M.glassDark, PX + -29.53, 10.26, PZ + -6.78, 6.36, 1.50, 0.35, -0.03139, false, { kind: 'pentagon_glaze_w4_5' }); // glazing bar strip
  addBox(M.glassDark, PX + -13.21, 6.20, PZ + 5.63, 4.85, 1.70, 0.35, -0.17675, false, { kind: 'pentagon_glaze_w4_6' }); // glazing bar strip
  addBox(M.glassDark, PX + -41.71, 5.71, PZ + -7.83, 4.35, 1.54, 0.35, 0.01209, false, { kind: 'pentagon_glaze_w4_7' }); // glazing bar strip
  addBox(M.marbleDark, PX + 4.02, 4.2, PZ + 6.37, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w4_0' }); // pilaster
  addBox(M.marbleDark, PX + -34.18, 4.2, PZ + -0.59, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w4_1' }); // pilaster
  addBox(M.marbleDark, PX + 48.77, 4.2, PZ + 21.03, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w4_2' }); // pilaster
  addBox(M.marbleDark, PX + 55.60, 4.2, PZ + -3.54, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w4_3' }); // pilaster
  addBox(M.marbleDark, PX + 13.29, 4.2, PZ + -5.03, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w4_4' }); // pilaster
  addBox(M.marbleDark, PX + -42.74, 4.2, PZ + -17.04, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w4_5' }); // pilaster
  addBox(M.marbleDark, PX + -19.78, 4.2, PZ + -34.45, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w4_6' }); // pilaster
  addBox(M.marbleDark, PX + 50.84, 4.2, PZ + -24.15, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w4_7' }); // pilaster
  addBox(M.marbleDark, PX + -51.31, 4.2, PZ + -25.27, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w4_8' }); // pilaster
  addBox(M.marbleDark, PX + -0.30, 4.2, PZ + 35.57, 1.1, 8.4, 1.1, 0, false, { kind: 'pentagon_pilaster_w4_9' }); // pilaster
  // ring parapets + coping + rain gutters around all five courts
  addBox(M.sidewalk, PX + 13.17, 16.6, PZ + 24.69, 9.62, 0.7, 8.23, 0.80401, false, { kind: 'pentagon_parapet_0' }); // parapet
  addBox(M.marble, PX + -28.69, 17.15, PZ + 2.48, 8.20, 0.28, 5.83, 2.22453, false, { kind: 'pentagon_coping_0' }); // coping
  addBox(M.sidewalk, PX + 36.57, 16.6, PZ + -11.13, 9.25, 0.7, 4.94, 1.43578, false, { kind: 'pentagon_parapet_1' }); // parapet
  addBox(M.marble, PX + 5.91, 17.15, PZ + 34.63, 10.38, 0.28, 4.66, 2.42910, false, { kind: 'pentagon_coping_1' }); // coping
  addBox(M.sidewalk, PX + -58.15, 16.6, PZ + -28.61, 9.30, 0.7, 8.91, 1.32553, false, { kind: 'pentagon_parapet_2' }); // parapet
  addBox(M.marble, PX + 18.26, 17.15, PZ + 14.24, 7.21, 0.28, 7.72, 1.24054, false, { kind: 'pentagon_coping_2' }); // coping
  addBox(M.sidewalk, PX + 29.84, 16.6, PZ + -36.21, 11.18, 0.7, 5.46, 1.10618, false, { kind: 'pentagon_parapet_3' }); // parapet
  addBox(M.marble, PX + -14.17, 17.15, PZ + -3.80, 10.17, 0.28, 4.07, 1.13193, false, { kind: 'pentagon_coping_3' }); // coping
  addBox(M.sidewalk, PX + -32.57, 16.6, PZ + -36.98, 10.05, 0.7, 6.95, 2.30658, false, { kind: 'pentagon_parapet_4' }); // parapet
  addBox(M.marble, PX + -55.44, 17.15, PZ + -17.98, 6.51, 0.28, 8.90, 2.37348, false, { kind: 'pentagon_coping_4' }); // coping
  addBox(M.sidewalk, PX + -44.68, 16.6, PZ + -28.04, 9.79, 0.7, 7.49, 0.32908, false, { kind: 'pentagon_parapet_5' }); // parapet
  addBox(M.marble, PX + 50.65, 17.15, PZ + 41.74, 6.51, 0.28, 7.61, 0.48818, false, { kind: 'pentagon_coping_5' }); // coping
  addBox(M.sidewalk, PX + -37.98, 16.6, PZ + -41.37, 10.92, 0.7, 8.80, 0.68064, false, { kind: 'pentagon_parapet_6' }); // parapet
  addBox(M.marble, PX + -6.85, 17.15, PZ + -16.15, 11.96, 0.28, 7.14, 0.59127, false, { kind: 'pentagon_coping_6' }); // coping
  addBox(M.sidewalk, PX + 0.40, 16.6, PZ + -15.68, 11.49, 0.7, 6.56, 0.78638, false, { kind: 'pentagon_parapet_7' }); // parapet
  addBox(M.marble, PX + -35.02, 17.15, PZ + 40.58, 11.89, 0.28, 6.61, 1.60854, false, { kind: 'pentagon_coping_7' }); // coping
  addBox(M.sidewalk, PX + 53.80, 16.6, PZ + 27.85, 10.23, 0.7, 4.88, 2.64078, false, { kind: 'pentagon_parapet_8' }); // parapet
  addBox(M.marble, PX + -27.29, 17.15, PZ + 30.76, 6.19, 0.28, 7.24, 3.05865, false, { kind: 'pentagon_coping_8' }); // coping
  addBox(M.sidewalk, PX + -55.89, 16.6, PZ + 25.46, 10.90, 0.7, 5.69, 0.87053, false, { kind: 'pentagon_parapet_9' }); // parapet
  addBox(M.marble, PX + 17.32, 17.15, PZ + -40.55, 11.57, 0.28, 6.76, 2.09974, false, { kind: 'pentagon_coping_9' }); // coping
  addBox(M.sidewalk, PX + 31.63, 16.6, PZ + 7.21, 7.60, 0.7, 7.17, 0.77816, false, { kind: 'pentagon_parapet_10' }); // parapet
  addBox(M.marble, PX + -45.64, 17.15, PZ + 22.25, 10.61, 0.28, 5.53, 1.93989, false, { kind: 'pentagon_coping_10' }); // coping
  addBox(M.sidewalk, PX + 7.69, 16.6, PZ + 10.93, 6.13, 0.7, 4.57, 2.96874, false, { kind: 'pentagon_parapet_11' }); // parapet
  addBox(M.marble, PX + 28.05, 17.15, PZ + 12.54, 7.60, 0.28, 7.30, 0.03210, false, { kind: 'pentagon_coping_11' }); // coping
  addBox(M.sidewalk, PX + 29.73, 16.6, PZ + -21.61, 7.02, 0.7, 6.41, 1.12304, false, { kind: 'pentagon_parapet_12' }); // parapet
  addBox(M.marble, PX + 35.52, 17.15, PZ + -15.69, 9.64, 0.28, 6.94, 2.51625, false, { kind: 'pentagon_coping_12' }); // coping
  addBox(M.sidewalk, PX + 30.10, 16.6, PZ + 2.66, 7.01, 0.7, 8.39, 1.16739, false, { kind: 'pentagon_parapet_13' }); // parapet
  addBox(M.marble, PX + -20.27, 17.15, PZ + -19.11, 6.01, 0.28, 8.89, 0.74265, false, { kind: 'pentagon_coping_13' }); // coping
  addBox(M.sidewalk, PX + -24.51, 16.6, PZ + 8.16, 9.98, 0.7, 5.62, 0.83425, false, { kind: 'pentagon_parapet_14' }); // parapet
  addBox(M.marble, PX + 59.12, 17.15, PZ + -5.68, 10.80, 0.28, 6.01, 0.64398, false, { kind: 'pentagon_coping_14' }); // coping
  addBox(M.sidewalk, PX + 47.38, 16.6, PZ + 30.51, 6.03, 0.7, 7.61, 2.92521, false, { kind: 'pentagon_parapet_15' }); // parapet
  addBox(M.marble, PX + -3.32, 17.15, PZ + 36.62, 8.81, 0.28, 4.00, 1.01152, false, { kind: 'pentagon_coping_15' }); // coping
  addBox(M.sidewalk, PX + -12.08, 16.6, PZ + -33.31, 10.47, 0.7, 6.56, 1.33890, false, { kind: 'pentagon_parapet_16' }); // parapet
  addBox(M.marble, PX + 23.04, 17.15, PZ + 14.13, 8.14, 0.28, 4.33, 0.92841, false, { kind: 'pentagon_coping_16' }); // coping
  addBox(M.sidewalk, PX + -31.19, 16.6, PZ + 1.52, 6.07, 0.7, 8.51, 3.08351, false, { kind: 'pentagon_parapet_17' }); // parapet
  addBox(M.marble, PX + 31.62, 17.15, PZ + 27.57, 6.17, 0.28, 6.45, 2.98288, false, { kind: 'pentagon_coping_17' }); // coping
  addBox(M.sidewalk, PX + 10.61, 16.6, PZ + 37.75, 7.11, 0.7, 8.60, 1.58693, false, { kind: 'pentagon_parapet_18' }); // parapet
  addBox(M.marble, PX + 56.60, 17.15, PZ + -24.84, 7.22, 0.28, 4.60, 0.92839, false, { kind: 'pentagon_coping_18' }); // coping
  addBox(M.sidewalk, PX + -59.60, 16.6, PZ + -23.24, 9.43, 0.7, 8.95, 1.33596, false, { kind: 'pentagon_parapet_19' }); // parapet
  addBox(M.marble, PX + 23.66, 17.15, PZ + -34.01, 7.42, 0.28, 5.48, 1.48170, false, { kind: 'pentagon_coping_19' }); // coping
  addBox(M.sidewalk, PX + 31.92, 16.6, PZ + 39.25, 6.04, 0.7, 7.30, 1.23883, false, { kind: 'pentagon_parapet_20' }); // parapet
  addBox(M.marble, PX + 38.31, 17.15, PZ + -14.57, 10.07, 0.28, 4.76, 2.96075, false, { kind: 'pentagon_coping_20' }); // coping
  addBox(M.sidewalk, PX + 25.22, 16.6, PZ + -0.34, 7.71, 0.7, 4.20, 0.32893, false, { kind: 'pentagon_parapet_21' }); // parapet
  addBox(M.marble, PX + -7.70, 17.15, PZ + 34.79, 9.65, 0.28, 6.51, 0.93695, false, { kind: 'pentagon_coping_21' }); // coping
  addBox(M.sidewalk, PX + -58.06, 16.6, PZ + 29.75, 10.83, 0.7, 8.46, 1.90094, false, { kind: 'pentagon_parapet_22' }); // parapet
  addBox(M.marble, PX + -56.38, 17.15, PZ + -33.44, 10.37, 0.28, 4.29, 2.14870, false, { kind: 'pentagon_coping_22' }); // coping
  addBox(M.sidewalk, PX + 48.77, 16.6, PZ + 5.44, 11.74, 0.7, 8.31, 2.42908, false, { kind: 'pentagon_parapet_23' }); // parapet
  addBox(M.marble, PX + -2.15, 17.15, PZ + -39.28, 6.47, 0.28, 8.26, 0.95857, false, { kind: 'pentagon_coping_23' }); // coping
  addBox(M.sidewalk, PX + 32.35, 16.6, PZ + -16.34, 11.67, 0.7, 9.00, 0.50330, false, { kind: 'pentagon_parapet_24' }); // parapet
  addBox(M.marble, PX + -45.19, 17.15, PZ + 23.84, 11.82, 0.28, 5.44, 2.22942, false, { kind: 'pentagon_coping_24' }); // coping
  addBox(M.sidewalk, PX + 0.15, 16.6, PZ + 3.07, 6.67, 0.7, 4.35, 1.24689, false, { kind: 'pentagon_parapet_25' }); // parapet
  addBox(M.marble, PX + -55.09, 17.15, PZ + 11.79, 7.29, 0.28, 6.87, 1.23460, false, { kind: 'pentagon_coping_25' }); // coping
  addBox(M.sidewalk, PX + 12.40, 16.6, PZ + 24.89, 11.14, 0.7, 6.37, 1.32226, false, { kind: 'pentagon_parapet_26' }); // parapet
  addBox(M.marble, PX + -23.45, 17.15, PZ + -16.55, 8.00, 0.28, 8.88, 1.69393, false, { kind: 'pentagon_coping_26' }); // coping
  addBox(M.sidewalk, PX + 51.39, 16.6, PZ + -8.03, 9.85, 0.7, 7.40, 2.67144, false, { kind: 'pentagon_parapet_27' }); // parapet
  addBox(M.marble, PX + 32.28, 17.15, PZ + 0.71, 11.03, 0.28, 8.46, 2.74859, false, { kind: 'pentagon_coping_27' }); // coping
  addBox(M.sidewalk, PX + -6.65, 16.6, PZ + 14.86, 11.90, 0.7, 5.63, 2.17821, false, { kind: 'pentagon_parapet_28' }); // parapet
  addBox(M.marble, PX + -5.83, 17.15, PZ + -13.70, 7.09, 0.28, 4.54, 3.08206, false, { kind: 'pentagon_coping_28' }); // coping
  addBox(M.sidewalk, PX + 44.04, 16.6, PZ + 24.33, 10.96, 0.7, 4.15, 1.56152, false, { kind: 'pentagon_parapet_29' }); // parapet
  addBox(M.marble, PX + 33.81, 17.15, PZ + -38.97, 10.36, 0.28, 6.41, 1.21818, false, { kind: 'pentagon_coping_29' }); // coping
  // wedge corner towers with caps, finials, beacon collars
  // corner tower C0
  addBox(M.concrete, PX + -3.10, 11.0, PZ + -0.05, 10.0, 22.0, 10.0, 0, true, { kind: 'pentagon_tower', vaultable: false });
  addBox(M.marbleDark, PX + 48.43, 22.6, PZ + 27.49, 11.4, 1.2, 11.4, 0, false, { kind: 'pentagon_towercap_0' });
  addCyl(M.steel, PX + 15.07, 24.4, PZ + 34.26, 0.9, 3.4, false, { kind: 'pentagon_finial_0' });
  addCyl(M.neonOrange, PX + -18.50, 23.2, PZ + -27.44, 2.2, 0.5, false, { kind: 'pentagon_beaconcollar_0' });
  // corner tower C1
  addBox(M.concrete, PX + -11.16, 11.0, PZ + 13.26, 10.0, 22.0, 10.0, 0, true, { kind: 'pentagon_tower', vaultable: false });
  addBox(M.marbleDark, PX + -14.20, 22.6, PZ + -30.46, 11.4, 1.2, 11.4, 0, false, { kind: 'pentagon_towercap_1' });
  addCyl(M.steel, PX + 53.75, 24.4, PZ + 19.99, 0.9, 3.4, false, { kind: 'pentagon_finial_1' });
  addCyl(M.neonOrange, PX + -24.24, 23.2, PZ + -16.77, 2.2, 0.5, false, { kind: 'pentagon_beaconcollar_1' });
  // corner tower C2
  addBox(M.concrete, PX + -10.77, 11.0, PZ + -0.72, 10.0, 22.0, 10.0, 0, true, { kind: 'pentagon_tower', vaultable: false });
  addBox(M.marbleDark, PX + -0.51, 22.6, PZ + 18.12, 11.4, 1.2, 11.4, 0, false, { kind: 'pentagon_towercap_2' });
  addCyl(M.steel, PX + 44.23, 24.4, PZ + 22.95, 0.9, 3.4, false, { kind: 'pentagon_finial_2' });
  addCyl(M.neonOrange, PX + 51.77, 23.2, PZ + -11.91, 2.2, 0.5, false, { kind: 'pentagon_beaconcollar_2' });
  // corner tower C3
  addBox(M.concrete, PX + -54.92, 11.0, PZ + -6.20, 10.0, 22.0, 10.0, 0, true, { kind: 'pentagon_tower', vaultable: false });
  addBox(M.marbleDark, PX + 6.75, 22.6, PZ + -22.48, 11.4, 1.2, 11.4, 0, false, { kind: 'pentagon_towercap_3' });
  addCyl(M.steel, PX + 42.67, 24.4, PZ + -18.89, 0.9, 3.4, false, { kind: 'pentagon_finial_3' });
  addCyl(M.neonOrange, PX + 54.93, 23.2, PZ + -6.35, 2.2, 0.5, false, { kind: 'pentagon_beaconcollar_3' });
  // corner tower C4
  addBox(M.concrete, PX + -41.63, 11.0, PZ + -7.25, 10.0, 22.0, 10.0, 0, true, { kind: 'pentagon_tower', vaultable: false });
  addBox(M.marbleDark, PX + -2.69, 22.6, PZ + 26.65, 11.4, 1.2, 11.4, 0, false, { kind: 'pentagon_towercap_4' });
  addCyl(M.steel, PX + 24.30, 24.4, PZ + 16.24, 0.9, 3.4, false, { kind: 'pentagon_finial_4' });
  addCyl(M.neonOrange, PX + -29.96, 23.2, PZ + 16.40, 2.2, 0.5, false, { kind: 'pentagon_beaconcollar_4' });
  // ===== MODULE B: courtyard - paving, colonnade, planters, memorial =====
  addSurfaceBox(PX, 0.28, PZ, 120, 0.5, 96, 0, { kind: 'courtyard' });
  addBox(M.capitolPlaza, PX, 0.10, PZ, 120, 0.3, 96, 0, false, { kind: 'courtyard_slab' });
  addBox(M.marble, PX + -38.15, 0.45, PZ + 2.50, 3.41, 0.18, 4.71, 1.27169, false, { kind: 'courtyard_paver_0' }); // paver inlay
  addBox(M.marble, PX + -38.72, 0.45, PZ + -5.90, 4.85, 0.18, 4.86, 0.47463, false, { kind: 'courtyard_paver_1' }); // paver inlay
  addBox(M.marble, PX + -5.04, 0.45, PZ + 14.44, 2.09, 0.18, 3.88, 1.50315, false, { kind: 'courtyard_paver_2' }); // paver inlay
  addBox(M.marble, PX + 5.29, 0.45, PZ + 13.93, 2.62, 0.18, 3.27, 0.32527, false, { kind: 'courtyard_paver_3' }); // paver inlay
  addBox(M.marble, PX + 46.68, 0.45, PZ + -7.86, 3.26, 0.18, 2.14, 1.50715, false, { kind: 'courtyard_paver_4' }); // paver inlay
  addBox(M.marble, PX + -46.78, 0.45, PZ + 20.98, 2.99, 0.18, 5.04, 1.03955, false, { kind: 'courtyard_paver_5' }); // paver inlay
  addBox(M.marble, PX + 47.57, 0.45, PZ + -13.96, 5.53, 0.18, 5.56, 0.99800, false, { kind: 'courtyard_paver_6' }); // paver inlay
  addBox(M.marble, PX + 48.48, 0.45, PZ + -9.73, 2.01, 0.18, 5.10, 1.35224, false, { kind: 'courtyard_paver_7' }); // paver inlay
  addBox(M.marble, PX + 29.16, 0.45, PZ + -24.68, 3.51, 0.18, 2.04, 0.39560, false, { kind: 'courtyard_paver_8' }); // paver inlay
  addBox(M.marble, PX + -42.00, 0.45, PZ + -5.26, 3.45, 0.18, 4.85, 0.49397, false, { kind: 'courtyard_paver_9' }); // paver inlay
  addBox(M.marble, PX + -34.02, 0.45, PZ + -35.52, 5.25, 0.18, 5.64, 0.12288, false, { kind: 'courtyard_paver_10' }); // paver inlay
  addBox(M.marble, PX + -43.19, 0.45, PZ + -16.85, 3.68, 0.18, 5.79, 0.50122, false, { kind: 'courtyard_paver_11' }); // paver inlay
  addBox(M.marble, PX + -3.20, 0.45, PZ + 31.61, 3.35, 0.18, 3.85, 0.93615, false, { kind: 'courtyard_paver_12' }); // paver inlay
  addBox(M.marble, PX + -38.52, 0.45, PZ + 27.21, 4.31, 0.18, 4.97, 0.27338, false, { kind: 'courtyard_paver_13' }); // paver inlay
  addBox(M.marble, PX + -51.05, 0.45, PZ + 26.36, 2.04, 0.18, 5.01, 1.07927, false, { kind: 'courtyard_paver_14' }); // paver inlay
  addBox(M.marble, PX + -30.73, 0.45, PZ + 39.00, 4.89, 0.18, 4.08, 1.26251, false, { kind: 'courtyard_paver_15' }); // paver inlay
  addBox(M.marble, PX + 18.26, 0.45, PZ + 8.95, 4.59, 0.18, 4.80, 0.42495, false, { kind: 'courtyard_paver_16' }); // paver inlay
  addBox(M.marble, PX + -35.38, 0.45, PZ + -29.08, 5.96, 0.18, 3.76, 0.84148, false, { kind: 'courtyard_paver_17' }); // paver inlay
  addBox(M.marble, PX + 16.56, 0.45, PZ + -23.49, 3.61, 0.18, 5.99, 0.82257, false, { kind: 'courtyard_paver_18' }); // paver inlay
  addBox(M.marble, PX + 16.93, 0.45, PZ + 37.04, 4.11, 0.18, 4.69, 0.16734, false, { kind: 'courtyard_paver_19' }); // paver inlay
  addBox(M.marble, PX + 21.66, 0.45, PZ + 11.13, 3.62, 0.18, 5.18, 1.19715, false, { kind: 'courtyard_paver_20' }); // paver inlay
  addBox(M.marble, PX + -8.64, 0.45, PZ + -28.88, 2.22, 0.18, 3.38, 0.94000, false, { kind: 'courtyard_paver_21' }); // paver inlay
  addBox(M.marble, PX + 20.18, 0.45, PZ + -29.20, 5.29, 0.18, 4.36, 0.13928, false, { kind: 'courtyard_paver_22' }); // paver inlay
  addBox(M.marble, PX + 3.93, 0.45, PZ + 31.58, 3.43, 0.18, 2.94, 0.37010, false, { kind: 'courtyard_paver_23' }); // paver inlay
  addBox(M.marble, PX + -38.48, 0.45, PZ + -40.73, 4.73, 0.18, 4.41, 1.31512, false, { kind: 'courtyard_paver_24' }); // paver inlay
  addBox(M.marble, PX + -25.42, 0.45, PZ + -30.80, 4.96, 0.18, 4.78, 1.47841, false, { kind: 'courtyard_paver_25' }); // paver inlay
  addBox(M.marble, PX + 33.60, 0.45, PZ + 26.40, 5.67, 0.18, 4.94, 0.61338, false, { kind: 'courtyard_paver_26' }); // paver inlay
  addBox(M.marble, PX + 42.57, 0.45, PZ + 15.66, 4.77, 0.18, 4.98, 1.20210, false, { kind: 'courtyard_paver_27' }); // paver inlay
  addBox(M.marble, PX + -8.22, 0.45, PZ + 6.96, 2.22, 0.18, 5.21, 0.40823, false, { kind: 'courtyard_paver_28' }); // paver inlay
  addBox(M.marble, PX + 49.24, 0.45, PZ + 5.15, 2.43, 0.18, 2.14, 1.18364, false, { kind: 'courtyard_paver_29' }); // paver inlay
  addBox(M.marble, PX + 13.98, 0.45, PZ + -9.49, 4.76, 0.18, 5.66, 0.55711, false, { kind: 'courtyard_paver_30' }); // paver inlay
  addBox(M.marble, PX + -17.01, 0.45, PZ + 24.02, 5.54, 0.18, 2.08, 1.25513, false, { kind: 'courtyard_paver_31' }); // paver inlay
  addBox(M.marble, PX + 35.90, 0.45, PZ + 0.28, 5.11, 0.18, 3.17, 1.38122, false, { kind: 'courtyard_paver_32' }); // paver inlay
  addBox(M.marble, PX + -10.41, 0.45, PZ + 14.87, 2.10, 0.18, 3.74, 0.37325, false, { kind: 'courtyard_paver_33' }); // paver inlay
  addBox(M.marble, PX + -11.95, 0.45, PZ + -16.80, 3.81, 0.18, 5.50, 0.41942, false, { kind: 'courtyard_paver_34' }); // paver inlay
  addBox(M.marble, PX + -0.14, 0.45, PZ + -14.57, 3.47, 0.18, 4.56, 0.03440, false, { kind: 'courtyard_paver_35' }); // paver inlay
  addBox(M.marble, PX + 16.92, 0.45, PZ + 6.00, 2.15, 0.18, 2.90, 1.45411, false, { kind: 'courtyard_paver_36' }); // paver inlay
  addBox(M.marble, PX + -24.33, 0.45, PZ + -9.69, 2.38, 0.18, 2.42, 1.02697, false, { kind: 'courtyard_paver_37' }); // paver inlay
  addBox(M.marble, PX + -32.05, 0.45, PZ + -10.98, 5.05, 0.18, 2.31, 0.28341, false, { kind: 'courtyard_paver_38' }); // paver inlay
  addBox(M.marble, PX + 10.57, 0.45, PZ + 20.71, 4.39, 0.18, 3.57, 0.09356, false, { kind: 'courtyard_paver_39' }); // paver inlay
  addBox(M.marbleDark, PX + -58.00, 3.4, PZ + -40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_0', vaultable: false }); // colonnade
  addBox(M.marble, PX + -58.00, 7.1, PZ + -40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_0' }); // capital
  addBox(M.marbleDark, PX + -53.00, 3.4, PZ + 40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_1', vaultable: false }); // colonnade
  addBox(M.marble, PX + -53.00, 7.1, PZ + 40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_1' }); // capital
  addBox(M.marbleDark, PX + -48.00, 3.4, PZ + -40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_2', vaultable: false }); // colonnade
  addBox(M.marble, PX + -48.00, 7.1, PZ + -40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_2' }); // capital
  addBox(M.marbleDark, PX + -43.00, 3.4, PZ + 40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_3', vaultable: false }); // colonnade
  addBox(M.marble, PX + -43.00, 7.1, PZ + 40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_3' }); // capital
  addBox(M.marbleDark, PX + -38.00, 3.4, PZ + -40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_4', vaultable: false }); // colonnade
  addBox(M.marble, PX + -38.00, 7.1, PZ + -40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_4' }); // capital
  addBox(M.marbleDark, PX + -33.00, 3.4, PZ + 40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_5', vaultable: false }); // colonnade
  addBox(M.marble, PX + -33.00, 7.1, PZ + 40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_5' }); // capital
  addBox(M.marbleDark, PX + -28.00, 3.4, PZ + -40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_6', vaultable: false }); // colonnade
  addBox(M.marble, PX + -28.00, 7.1, PZ + -40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_6' }); // capital
  addBox(M.marbleDark, PX + -23.00, 3.4, PZ + 40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_7', vaultable: false }); // colonnade
  addBox(M.marble, PX + -23.00, 7.1, PZ + 40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_7' }); // capital
  addBox(M.marbleDark, PX + -18.00, 3.4, PZ + -40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_8', vaultable: false }); // colonnade
  addBox(M.marble, PX + -18.00, 7.1, PZ + -40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_8' }); // capital
  addBox(M.marbleDark, PX + -13.00, 3.4, PZ + 40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_9', vaultable: false }); // colonnade
  addBox(M.marble, PX + -13.00, 7.1, PZ + 40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_9' }); // capital
  addBox(M.marbleDark, PX + -8.00, 3.4, PZ + -40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_10', vaultable: false }); // colonnade
  addBox(M.marble, PX + -8.00, 7.1, PZ + -40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_10' }); // capital
  addBox(M.marbleDark, PX + -3.00, 3.4, PZ + 40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_11', vaultable: false }); // colonnade
  addBox(M.marble, PX + -3.00, 7.1, PZ + 40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_11' }); // capital
  addBox(M.marbleDark, PX + 2.00, 3.4, PZ + -40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_12', vaultable: false }); // colonnade
  addBox(M.marble, PX + 2.00, 7.1, PZ + -40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_12' }); // capital
  addBox(M.marbleDark, PX + 7.00, 3.4, PZ + 40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_13', vaultable: false }); // colonnade
  addBox(M.marble, PX + 7.00, 7.1, PZ + 40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_13' }); // capital
  addBox(M.marbleDark, PX + 12.00, 3.4, PZ + -40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_14', vaultable: false }); // colonnade
  addBox(M.marble, PX + 12.00, 7.1, PZ + -40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_14' }); // capital
  addBox(M.marbleDark, PX + 17.00, 3.4, PZ + 40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_15', vaultable: false }); // colonnade
  addBox(M.marble, PX + 17.00, 7.1, PZ + 40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_15' }); // capital
  addBox(M.marbleDark, PX + 22.00, 3.4, PZ + -40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_16', vaultable: false }); // colonnade
  addBox(M.marble, PX + 22.00, 7.1, PZ + -40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_16' }); // capital
  addBox(M.marbleDark, PX + 27.00, 3.4, PZ + 40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_17', vaultable: false }); // colonnade
  addBox(M.marble, PX + 27.00, 7.1, PZ + 40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_17' }); // capital
  addBox(M.marbleDark, PX + 32.00, 3.4, PZ + -40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_18', vaultable: false }); // colonnade
  addBox(M.marble, PX + 32.00, 7.1, PZ + -40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_18' }); // capital
  addBox(M.marbleDark, PX + 37.00, 3.4, PZ + 40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_19', vaultable: false }); // colonnade
  addBox(M.marble, PX + 37.00, 7.1, PZ + 40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_19' }); // capital
  addBox(M.marbleDark, PX + 42.00, 3.4, PZ + -40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_20', vaultable: false }); // colonnade
  addBox(M.marble, PX + 42.00, 7.1, PZ + -40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_20' }); // capital
  addBox(M.marbleDark, PX + 47.00, 3.4, PZ + 40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_21', vaultable: false }); // colonnade
  addBox(M.marble, PX + 47.00, 7.1, PZ + 40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_21' }); // capital
  addBox(M.marbleDark, PX + 52.00, 3.4, PZ + -40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_22', vaultable: false }); // colonnade
  addBox(M.marble, PX + 52.00, 7.1, PZ + -40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_22' }); // capital
  addBox(M.marbleDark, PX + 57.00, 3.4, PZ + 40.00, 1.4, 6.8, 1.4, 0, true, { kind: 'courtyard_column_23', vaultable: false }); // colonnade
  addBox(M.marble, PX + 57.00, 7.1, PZ + 40.00, 3.2, 0.7, 3.2, 0, false, { kind: 'courtyard_capital_23' }); // capital
  addBox(M.concrete, PX + -15.32, 0.9, PZ + 1.86, 3.4, 1.4, 1.6, 1.81245, true, { kind: 'courtyard_planter_0' }); // planter
  addSphere(M.foliage, PX + -46.18, 2.2, PZ + -28.04, 2.4, 1.8, 2.4); // planter shrub 0
  addBox(M.trunk, PX + -26.84, 1.2, PZ + -28.21, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_0' });
  addBox(M.concrete, PX + -38.28, 0.9, PZ + -22.86, 3.4, 1.4, 1.6, 1.67779, true, { kind: 'courtyard_planter_1' }); // planter
  addSphere(M.foliage, PX + -46.71, 2.2, PZ + 13.71, 2.4, 1.8, 2.4); // planter shrub 1
  addBox(M.trunk, PX + 15.83, 1.2, PZ + -35.08, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_1' });
  addBox(M.concrete, PX + -24.92, 0.9, PZ + 24.88, 3.4, 1.4, 1.6, 2.42992, true, { kind: 'courtyard_planter_2' }); // planter
  addSphere(M.foliage, PX + 2.70, 2.2, PZ + -4.04, 2.4, 1.8, 2.4); // planter shrub 2
  addBox(M.trunk, PX + -38.84, 1.2, PZ + -36.82, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_2' });
  addBox(M.concrete, PX + 39.88, 0.9, PZ + -9.80, 3.4, 1.4, 1.6, 0.68333, true, { kind: 'courtyard_planter_3' }); // planter
  addSphere(M.foliage, PX + 38.24, 2.2, PZ + -23.88, 2.4, 1.8, 2.4); // planter shrub 3
  addBox(M.trunk, PX + -37.37, 1.2, PZ + 5.81, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_3' });
  addBox(M.concrete, PX + 16.41, 0.9, PZ + 3.62, 3.4, 1.4, 1.6, 0.03095, true, { kind: 'courtyard_planter_4' }); // planter
  addSphere(M.foliage, PX + -49.22, 2.2, PZ + 7.65, 2.4, 1.8, 2.4); // planter shrub 4
  addBox(M.trunk, PX + 37.99, 1.2, PZ + -0.82, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_4' });
  addBox(M.concrete, PX + 9.62, 0.9, PZ + 14.85, 3.4, 1.4, 1.6, 2.67633, true, { kind: 'courtyard_planter_5' }); // planter
  addSphere(M.foliage, PX + 0.33, 2.2, PZ + 14.63, 2.4, 1.8, 2.4); // planter shrub 5
  addBox(M.trunk, PX + 47.07, 1.2, PZ + -39.32, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_5' });
  addBox(M.concrete, PX + -31.95, 0.9, PZ + 30.23, 3.4, 1.4, 1.6, 1.40646, true, { kind: 'courtyard_planter_6' }); // planter
  addSphere(M.foliage, PX + 33.87, 2.2, PZ + 23.37, 2.4, 1.8, 2.4); // planter shrub 6
  addBox(M.trunk, PX + 8.02, 1.2, PZ + 35.93, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_6' });
  addBox(M.concrete, PX + -45.73, 0.9, PZ + 5.57, 3.4, 1.4, 1.6, 1.58857, true, { kind: 'courtyard_planter_7' }); // planter
  addSphere(M.foliage, PX + 23.73, 2.2, PZ + 31.74, 2.4, 1.8, 2.4); // planter shrub 7
  addBox(M.trunk, PX + 40.07, 1.2, PZ + 29.41, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_7' });
  addBox(M.concrete, PX + 34.76, 0.9, PZ + 13.40, 3.4, 1.4, 1.6, 1.00477, true, { kind: 'courtyard_planter_8' }); // planter
  addSphere(M.foliage, PX + 44.11, 2.2, PZ + 39.65, 2.4, 1.8, 2.4); // planter shrub 8
  addBox(M.trunk, PX + -43.40, 1.2, PZ + 30.85, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_8' });
  addBox(M.concrete, PX + -37.88, 0.9, PZ + 19.85, 3.4, 1.4, 1.6, 2.95561, true, { kind: 'courtyard_planter_9' }); // planter
  addSphere(M.foliage, PX + -48.00, 2.2, PZ + 5.17, 2.4, 1.8, 2.4); // planter shrub 9
  addBox(M.trunk, PX + -16.74, 1.2, PZ + 22.36, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_9' });
  addBox(M.concrete, PX + 5.43, 0.9, PZ + 22.61, 3.4, 1.4, 1.6, 2.70621, true, { kind: 'courtyard_planter_10' }); // planter
  addSphere(M.foliage, PX + 19.46, 2.2, PZ + 18.40, 2.4, 1.8, 2.4); // planter shrub 10
  addBox(M.trunk, PX + 9.66, 1.2, PZ + 24.48, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_10' });
  addBox(M.concrete, PX + 34.76, 0.9, PZ + 26.86, 3.4, 1.4, 1.6, 0.97761, true, { kind: 'courtyard_planter_11' }); // planter
  addSphere(M.foliage, PX + 5.98, 2.2, PZ + 17.74, 2.4, 1.8, 2.4); // planter shrub 11
  addBox(M.trunk, PX + 21.72, 1.2, PZ + -5.54, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_11' });
  addBox(M.concrete, PX + 39.91, 0.9, PZ + -29.67, 3.4, 1.4, 1.6, 1.52259, true, { kind: 'courtyard_planter_12' }); // planter
  addSphere(M.foliage, PX + -6.77, 2.2, PZ + -20.69, 2.4, 1.8, 2.4); // planter shrub 12
  addBox(M.trunk, PX + 48.24, 1.2, PZ + 21.99, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_12' });
  addBox(M.concrete, PX + -0.96, 0.9, PZ + 23.08, 3.4, 1.4, 1.6, 1.01056, true, { kind: 'courtyard_planter_13' }); // planter
  addSphere(M.foliage, PX + 14.81, 2.2, PZ + -17.61, 2.4, 1.8, 2.4); // planter shrub 13
  addBox(M.trunk, PX + 20.39, 1.2, PZ + 27.51, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_13' });
  addBox(M.concrete, PX + 14.98, 0.9, PZ + -12.28, 3.4, 1.4, 1.6, 3.00852, true, { kind: 'courtyard_planter_14' }); // planter
  addSphere(M.foliage, PX + -24.57, 2.2, PZ + 18.74, 2.4, 1.8, 2.4); // planter shrub 14
  addBox(M.trunk, PX + -12.94, 1.2, PZ + 2.14, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_14' });
  addBox(M.concrete, PX + -16.49, 0.9, PZ + -10.35, 3.4, 1.4, 1.6, 0.76550, true, { kind: 'courtyard_planter_15' }); // planter
  addSphere(M.foliage, PX + -5.60, 2.2, PZ + 11.71, 2.4, 1.8, 2.4); // planter shrub 15
  addBox(M.trunk, PX + -47.08, 1.2, PZ + 15.96, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_15' });
  addBox(M.concrete, PX + -42.80, 0.9, PZ + -7.61, 3.4, 1.4, 1.6, 2.00692, true, { kind: 'courtyard_planter_16' }); // planter
  addSphere(M.foliage, PX + 7.66, 2.2, PZ + -10.09, 2.4, 1.8, 2.4); // planter shrub 16
  addBox(M.trunk, PX + -10.00, 1.2, PZ + 21.85, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_16' });
  addBox(M.concrete, PX + 21.67, 0.9, PZ + 6.21, 3.4, 1.4, 1.6, 0.78315, true, { kind: 'courtyard_planter_17' }); // planter
  addSphere(M.foliage, PX + -30.47, 2.2, PZ + 35.66, 2.4, 1.8, 2.4); // planter shrub 17
  addBox(M.trunk, PX + -47.90, 1.2, PZ + -36.08, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_17' });
  addBox(M.concrete, PX + -12.41, 0.9, PZ + 14.12, 3.4, 1.4, 1.6, 0.51917, true, { kind: 'courtyard_planter_18' }); // planter
  addSphere(M.foliage, PX + -35.92, 2.2, PZ + -13.83, 2.4, 1.8, 2.4); // planter shrub 18
  addBox(M.trunk, PX + 3.40, 1.2, PZ + -28.60, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_18' });
  addBox(M.concrete, PX + -26.05, 0.9, PZ + 29.75, 3.4, 1.4, 1.6, 1.97789, true, { kind: 'courtyard_planter_19' }); // planter
  addSphere(M.foliage, PX + 22.94, 2.2, PZ + -1.54, 2.4, 1.8, 2.4); // planter shrub 19
  addBox(M.trunk, PX + -43.21, 1.2, PZ + 5.23, 0.35, 1.2, 0.35, 0, false, { kind: 'courtyard_shrubtrunk_19' });
  addBox(M.steel, PX + 38.26, 1.1, PZ + -0.12, 2.2, 0.5, 0.9, 3.13533, false, { kind: 'courtyard_bench_0' }); // bench
  addBox(M.steel, PX + -39.83, 1.1, PZ + 3.39, 2.2, 0.5, 0.9, 0.56771, false, { kind: 'courtyard_bench_1' }); // bench
  addBox(M.steel, PX + -43.69, 1.1, PZ + 28.91, 2.2, 0.5, 0.9, 2.97035, false, { kind: 'courtyard_bench_2' }); // bench
  addBox(M.steel, PX + 4.57, 1.1, PZ + -2.81, 2.2, 0.5, 0.9, 2.34222, false, { kind: 'courtyard_bench_3' }); // bench
  addBox(M.steel, PX + -37.75, 1.1, PZ + 7.65, 2.2, 0.5, 0.9, 1.17601, false, { kind: 'courtyard_bench_4' }); // bench
  addBox(M.steel, PX + 22.12, 1.1, PZ + 11.25, 2.2, 0.5, 0.9, 1.22535, false, { kind: 'courtyard_bench_5' }); // bench
  addBox(M.steel, PX + 32.12, 1.1, PZ + -0.59, 2.2, 0.5, 0.9, 0.70463, false, { kind: 'courtyard_bench_6' }); // bench
  addBox(M.steel, PX + 27.19, 1.1, PZ + -10.42, 2.2, 0.5, 0.9, 0.74881, false, { kind: 'courtyard_bench_7' }); // bench
  addBox(M.steel, PX + 11.73, 1.1, PZ + -29.99, 2.2, 0.5, 0.9, 0.78802, false, { kind: 'courtyard_bench_8' }); // bench
  addBox(M.steel, PX + -4.09, 1.1, PZ + -31.27, 2.2, 0.5, 0.9, 2.16502, false, { kind: 'courtyard_bench_9' }); // bench
  addBox(M.steel, PX + -15.21, 1.1, PZ + -25.29, 2.2, 0.5, 0.9, 1.91342, false, { kind: 'courtyard_bench_10' }); // bench
  addBox(M.steel, PX + -28.39, 1.1, PZ + 5.75, 2.2, 0.5, 0.9, 1.72026, false, { kind: 'courtyard_bench_11' }); // bench
  addBox(M.marbleDark, PX, 2.2, PZ, 8.0, 4.4, 2.0, 0, true, { kind: 'courtyard_memorial', vaultable: false }); // memorial plinth
  addBox(M.marble, PX, 4.9, PZ, 8.8, 0.5, 2.8, 0, false, { kind: 'courtyard_memorialcap' });
  addBox(M.neonGold, PX, 3.0, PZ + 1.15, 6.0, 0.7, 0.15, 0, false, { kind: 'courtyard_memorialplaque' }); // plaque strip
  // ===== MODULE C: parade ground markings - lanes, badges, review stand =====
  addSurfaceBox(PX, 0.26, PZ - 120, 220, 0.4, 70, 0, { kind: 'parade' });
  addBox(M.asphalt, PX, 0.08, PZ - 120, 220, 0.25, 70, 0, false, { kind: 'parade_deck' });
  addBox(M.laneDash, PX + -100.00, 0.24, PZ - 120 + 0.83, 2.82, 0.06, 0.6, 0, false, { kind: 'parade_dash_0' }); // lane dash
  addBox(M.laneDash, PX + -94.40, 0.24, PZ - 120 + 7.31, 3.02, 0.06, 0.6, 0, false, { kind: 'parade_dash_1' }); // lane dash
  addBox(M.laneDash, PX + -88.80, 0.24, PZ - 120 + 6.20, 3.01, 0.06, 0.6, 0, false, { kind: 'parade_dash_2' }); // lane dash
  addBox(M.laneDash, PX + -83.20, 0.24, PZ - 120 + -4.68, 2.62, 0.06, 0.6, 0, false, { kind: 'parade_dash_3' }); // lane dash
  addBox(M.laneDash, PX + -77.60, 0.24, PZ - 120 + 1.48, 2.64, 0.06, 0.6, 0, false, { kind: 'parade_dash_4' }); // lane dash
  addBox(M.laneDash, PX + -72.00, 0.24, PZ - 120 + -22.37, 3.88, 0.06, 0.6, 0, false, { kind: 'parade_dash_5' }); // lane dash
  addBox(M.laneDash, PX + -66.40, 0.24, PZ - 120 + 6.03, 3.36, 0.06, 0.6, 0, false, { kind: 'parade_dash_6' }); // lane dash
  addBox(M.laneDash, PX + -60.80, 0.24, PZ - 120 + -15.38, 2.70, 0.06, 0.6, 0, false, { kind: 'parade_dash_7' }); // lane dash
  addBox(M.laneDash, PX + -55.20, 0.24, PZ - 120 + -26.62, 2.56, 0.06, 0.6, 0, false, { kind: 'parade_dash_8' }); // lane dash
  addBox(M.laneDash, PX + -49.60, 0.24, PZ - 120 + 18.05, 3.23, 0.06, 0.6, 0, false, { kind: 'parade_dash_9' }); // lane dash
  addBox(M.laneDash, PX + -44.00, 0.24, PZ - 120 + -10.49, 3.83, 0.06, 0.6, 0, false, { kind: 'parade_dash_10' }); // lane dash
  addBox(M.laneDash, PX + -38.40, 0.24, PZ - 120 + -0.50, 3.60, 0.06, 0.6, 0, false, { kind: 'parade_dash_11' }); // lane dash
  addBox(M.laneDash, PX + -32.80, 0.24, PZ - 120 + 14.68, 2.94, 0.06, 0.6, 0, false, { kind: 'parade_dash_12' }); // lane dash
  addBox(M.laneDash, PX + -27.20, 0.24, PZ - 120 + 9.22, 2.84, 0.06, 0.6, 0, false, { kind: 'parade_dash_13' }); // lane dash
  addBox(M.laneDash, PX + -21.60, 0.24, PZ - 120 + -6.30, 3.84, 0.06, 0.6, 0, false, { kind: 'parade_dash_14' }); // lane dash
  addBox(M.laneDash, PX + -16.00, 0.24, PZ - 120 + 20.28, 3.98, 0.06, 0.6, 0, false, { kind: 'parade_dash_15' }); // lane dash
  addBox(M.laneDash, PX + -10.40, 0.24, PZ - 120 + -27.39, 3.09, 0.06, 0.6, 0, false, { kind: 'parade_dash_16' }); // lane dash
  addBox(M.laneDash, PX + -4.80, 0.24, PZ - 120 + 27.81, 2.59, 0.06, 0.6, 0, false, { kind: 'parade_dash_17' }); // lane dash
  addBox(M.laneDash, PX + 0.80, 0.24, PZ - 120 + 18.76, 3.65, 0.06, 0.6, 0, false, { kind: 'parade_dash_18' }); // lane dash
  addBox(M.laneDash, PX + 6.40, 0.24, PZ - 120 + -15.37, 2.87, 0.06, 0.6, 0, false, { kind: 'parade_dash_19' }); // lane dash
  addBox(M.laneDash, PX + 12.00, 0.24, PZ - 120 + -14.28, 3.50, 0.06, 0.6, 0, false, { kind: 'parade_dash_20' }); // lane dash
  addBox(M.laneDash, PX + 17.60, 0.24, PZ - 120 + -25.59, 2.63, 0.06, 0.6, 0, false, { kind: 'parade_dash_21' }); // lane dash
  addBox(M.laneDash, PX + 23.20, 0.24, PZ - 120 + -15.60, 2.52, 0.06, 0.6, 0, false, { kind: 'parade_dash_22' }); // lane dash
  addBox(M.laneDash, PX + 28.80, 0.24, PZ - 120 + 5.22, 2.71, 0.06, 0.6, 0, false, { kind: 'parade_dash_23' }); // lane dash
  addBox(M.laneDash, PX + 34.40, 0.24, PZ - 120 + -27.33, 3.56, 0.06, 0.6, 0, false, { kind: 'parade_dash_24' }); // lane dash
  addBox(M.laneDash, PX + 40.00, 0.24, PZ - 120 + 17.82, 3.30, 0.06, 0.6, 0, false, { kind: 'parade_dash_25' }); // lane dash
  addBox(M.laneDash, PX + 45.60, 0.24, PZ - 120 + -13.75, 3.18, 0.06, 0.6, 0, false, { kind: 'parade_dash_26' }); // lane dash
  addBox(M.laneDash, PX + 51.20, 0.24, PZ - 120 + -6.22, 2.57, 0.06, 0.6, 0, false, { kind: 'parade_dash_27' }); // lane dash
  addBox(M.laneDash, PX + 56.80, 0.24, PZ - 120 + -4.19, 2.59, 0.06, 0.6, 0, false, { kind: 'parade_dash_28' }); // lane dash
  addBox(M.laneDash, PX + 62.40, 0.24, PZ - 120 + 9.49, 3.86, 0.06, 0.6, 0, false, { kind: 'parade_dash_29' }); // lane dash
  addBox(M.laneDash, PX + 68.00, 0.24, PZ - 120 + 8.45, 2.65, 0.06, 0.6, 0, false, { kind: 'parade_dash_30' }); // lane dash
  addBox(M.laneDash, PX + 73.60, 0.24, PZ - 120 + -22.97, 3.60, 0.06, 0.6, 0, false, { kind: 'parade_dash_31' }); // lane dash
  addBox(M.laneDash, PX + 79.20, 0.24, PZ - 120 + -7.42, 3.27, 0.06, 0.6, 0, false, { kind: 'parade_dash_32' }); // lane dash
  addBox(M.laneDash, PX + 84.80, 0.24, PZ - 120 + -8.05, 3.06, 0.06, 0.6, 0, false, { kind: 'parade_dash_33' }); // lane dash
  addBox(M.laneDash, PX + 90.40, 0.24, PZ - 120 + 22.46, 3.85, 0.06, 0.6, 0, false, { kind: 'parade_dash_34' }); // lane dash
  addBox(M.laneDash, PX + 96.00, 0.24, PZ - 120 + 27.06, 3.84, 0.06, 0.6, 0, false, { kind: 'parade_dash_35' }); // lane dash
  addBox(M.crosswalk, PX + -62.73, 0.24, PZ - 95.00, 6.0, 0.06, 1.1, 0, false, { kind: 'parade_stripe_0' }); // muster stripe
  addBox(M.crosswalk, PX + 12.31, 0.24, PZ - 105.00, 6.0, 0.06, 1.1, 0, false, { kind: 'parade_stripe_1' }); // muster stripe
  addBox(M.crosswalk, PX + 85.94, 0.24, PZ - 115.00, 6.0, 0.06, 1.1, 0, false, { kind: 'parade_stripe_2' }); // muster stripe
  addBox(M.crosswalk, PX + -98.01, 0.24, PZ - 125.00, 6.0, 0.06, 1.1, 0, false, { kind: 'parade_stripe_3' }); // muster stripe
  addBox(M.crosswalk, PX + 26.55, 0.24, PZ - 135.00, 6.0, 0.06, 1.1, 0, false, { kind: 'parade_stripe_4' }); // muster stripe
  addBox(M.crosswalk, PX + -38.50, 0.24, PZ - 95.00, 6.0, 0.06, 1.1, 0, false, { kind: 'parade_stripe_5' }); // muster stripe
  addBox(M.crosswalk, PX + -43.32, 0.24, PZ - 105.00, 6.0, 0.06, 1.1, 0, false, { kind: 'parade_stripe_6' }); // muster stripe
  addBox(M.crosswalk, PX + 83.82, 0.24, PZ - 115.00, 6.0, 0.06, 1.1, 0, false, { kind: 'parade_stripe_7' }); // muster stripe
  addBox(M.crosswalk, PX + -18.24, 0.24, PZ - 125.00, 6.0, 0.06, 1.1, 0, false, { kind: 'parade_stripe_8' }); // muster stripe
  addBox(M.crosswalk, PX + -35.17, 0.24, PZ - 135.00, 6.0, 0.06, 1.1, 0, false, { kind: 'parade_stripe_9' }); // muster stripe
  addBox(M.crosswalk, PX + -97.51, 0.24, PZ - 95.00, 6.0, 0.06, 1.1, 0, false, { kind: 'parade_stripe_10' }); // muster stripe
  addBox(M.crosswalk, PX + -73.89, 0.24, PZ - 105.00, 6.0, 0.06, 1.1, 0, false, { kind: 'parade_stripe_11' }); // muster stripe
  addBox(M.crosswalk, PX + -1.70, 0.24, PZ - 115.00, 6.0, 0.06, 1.1, 0, false, { kind: 'parade_stripe_12' }); // muster stripe
  addBox(M.crosswalk, PX + -28.84, 0.24, PZ - 125.00, 6.0, 0.06, 1.1, 0, false, { kind: 'parade_stripe_13' }); // muster stripe
  addBox(M.crosswalk, PX + -66.77, 0.24, PZ - 135.00, 6.0, 0.06, 1.1, 0, false, { kind: 'parade_stripe_14' }); // muster stripe
  addBox(M.crosswalk, PX + -5.83, 0.24, PZ - 95.00, 6.0, 0.06, 1.1, 0, false, { kind: 'parade_stripe_15' }); // muster stripe
  addBox(M.neonCyan, PX + 34.83, 0.26, PZ - 120, 3.2, 0.07, 3.2, 0.04521, false, { kind: 'parade_badge_0' }); // unit badge 0
  addBox(M.marbleDark, PX + 39.75, 0.22, PZ - 120, 3.8, 0.05, 3.8, 0.49530, false, { kind: 'parade_badgeframe_0' }); // badge frame
  addBox(M.neonCyan, PX + -53.91, 0.26, PZ - 120, 3.2, 0.07, 3.2, 1.88758, false, { kind: 'parade_badge_1' }); // unit badge 1
  addBox(M.marbleDark, PX + -42.18, 0.22, PZ - 120, 3.8, 0.05, 3.8, 0.63660, false, { kind: 'parade_badgeframe_1' }); // badge frame
  addBox(M.neonCyan, PX + -20.53, 0.26, PZ - 120, 3.2, 0.07, 3.2, 1.42868, false, { kind: 'parade_badge_2' }); // unit badge 2
  addBox(M.marbleDark, PX + -72.55, 0.22, PZ - 120, 3.8, 0.05, 3.8, 2.88396, false, { kind: 'parade_badgeframe_2' }); // badge frame
  addBox(M.neonCyan, PX + 31.84, 0.26, PZ - 120, 3.2, 0.07, 3.2, 2.49999, false, { kind: 'parade_badge_3' }); // unit badge 3
  addBox(M.marbleDark, PX + 65.61, 0.22, PZ - 120, 3.8, 0.05, 3.8, 2.95335, false, { kind: 'parade_badgeframe_3' }); // badge frame
  addBox(M.neonCyan, PX + -2.56, 0.26, PZ - 120, 3.2, 0.07, 3.2, 0.58146, false, { kind: 'parade_badge_4' }); // unit badge 4
  addBox(M.marbleDark, PX + 10.33, 0.22, PZ - 120, 3.8, 0.05, 3.8, 0.23971, false, { kind: 'parade_badgeframe_4' }); // badge frame
  addBox(M.neonCyan, PX + -39.68, 0.26, PZ - 120, 3.2, 0.07, 3.2, 0.27000, false, { kind: 'parade_badge_5' }); // unit badge 5
  addBox(M.marbleDark, PX + 57.06, 0.22, PZ - 120, 3.8, 0.05, 3.8, 3.02473, false, { kind: 'parade_badgeframe_5' }); // badge frame
  addBox(M.neonCyan, PX + 62.46, 0.26, PZ - 120, 3.2, 0.07, 3.2, 1.06679, false, { kind: 'parade_badge_6' }); // unit badge 6
  addBox(M.marbleDark, PX + -75.00, 0.22, PZ - 120, 3.8, 0.05, 3.8, 2.63785, false, { kind: 'parade_badgeframe_6' }); // badge frame
  addBox(M.neonCyan, PX + -23.46, 0.26, PZ - 120, 3.2, 0.07, 3.2, 2.39356, false, { kind: 'parade_badge_7' }); // unit badge 7
  addBox(M.marbleDark, PX + -67.49, 0.22, PZ - 120, 3.8, 0.05, 3.8, 0.03410, false, { kind: 'parade_badgeframe_7' }); // badge frame
  addBox(M.neonCyan, PX + 43.67, 0.26, PZ - 120, 3.2, 0.07, 3.2, 2.54836, false, { kind: 'parade_badge_8' }); // unit badge 8
  addBox(M.marbleDark, PX + -32.50, 0.22, PZ - 120, 3.8, 0.05, 3.8, 0.89483, false, { kind: 'parade_badgeframe_8' }); // badge frame
  addBox(M.neonCyan, PX + -19.43, 0.26, PZ - 120, 3.2, 0.07, 3.2, 1.72151, false, { kind: 'parade_badge_9' }); // unit badge 9
  addBox(M.marbleDark, PX + 31.53, 0.22, PZ - 120, 3.8, 0.05, 3.8, 1.73201, false, { kind: 'parade_badgeframe_9' }); // badge frame
  addBox(M.concrete, PX, 2.6, PZ - 158, 40, 5.2, 8, 0, true, { kind: 'parade_stand', vaultable: false }); // review stand
  addBox(M.marbleDark, PX, 5.5, PZ - 158, 42, 0.6, 10, 0, false, { kind: 'parade_standroof' });
  addBox(M.steel, PX + -19.50, 6.6, PZ - 158, 0.35, 2.2, 0.35, 0, false, { kind: 'parade_roofpost_0' }); // roof post
  addBox(M.glassDark, PX + -18.00, 3.1, PZ - 154.2, 2.4, 1.6, 0.2, 0, false, { kind: 'parade_glazepanel_0' }); // stand glazing
  addBox(M.steel, PX + -16.50, 6.6, PZ - 158, 0.35, 2.2, 0.35, 0, false, { kind: 'parade_roofpost_1' }); // roof post
  addBox(M.glassDark, PX + -15.20, 3.1, PZ - 154.2, 2.4, 1.6, 0.2, 0, false, { kind: 'parade_glazepanel_1' }); // stand glazing
  addBox(M.steel, PX + -13.50, 6.6, PZ - 158, 0.35, 2.2, 0.35, 0, false, { kind: 'parade_roofpost_2' }); // roof post
  addBox(M.glassDark, PX + -12.40, 3.1, PZ - 154.2, 2.4, 1.6, 0.2, 0, false, { kind: 'parade_glazepanel_2' }); // stand glazing
  addBox(M.steel, PX + -10.50, 6.6, PZ - 158, 0.35, 2.2, 0.35, 0, false, { kind: 'parade_roofpost_3' }); // roof post
  addBox(M.glassDark, PX + -9.60, 3.1, PZ - 154.2, 2.4, 1.6, 0.2, 0, false, { kind: 'parade_glazepanel_3' }); // stand glazing
  addBox(M.steel, PX + -7.50, 6.6, PZ - 158, 0.35, 2.2, 0.35, 0, false, { kind: 'parade_roofpost_4' }); // roof post
  addBox(M.glassDark, PX + -6.80, 3.1, PZ - 154.2, 2.4, 1.6, 0.2, 0, false, { kind: 'parade_glazepanel_4' }); // stand glazing
  addBox(M.steel, PX + -4.50, 6.6, PZ - 158, 0.35, 2.2, 0.35, 0, false, { kind: 'parade_roofpost_5' }); // roof post
  addBox(M.glassDark, PX + -4.00, 3.1, PZ - 154.2, 2.4, 1.6, 0.2, 0, false, { kind: 'parade_glazepanel_5' }); // stand glazing
  addBox(M.steel, PX + -1.50, 6.6, PZ - 158, 0.35, 2.2, 0.35, 0, false, { kind: 'parade_roofpost_6' }); // roof post
  addBox(M.glassDark, PX + -1.20, 3.1, PZ - 154.2, 2.4, 1.6, 0.2, 0, false, { kind: 'parade_glazepanel_6' }); // stand glazing
  addBox(M.steel, PX + 1.50, 6.6, PZ - 158, 0.35, 2.2, 0.35, 0, false, { kind: 'parade_roofpost_7' }); // roof post
  addBox(M.glassDark, PX + 1.60, 3.1, PZ - 154.2, 2.4, 1.6, 0.2, 0, false, { kind: 'parade_glazepanel_7' }); // stand glazing
  addBox(M.steel, PX + 4.50, 6.6, PZ - 158, 0.35, 2.2, 0.35, 0, false, { kind: 'parade_roofpost_8' }); // roof post
  addBox(M.glassDark, PX + 4.40, 3.1, PZ - 154.2, 2.4, 1.6, 0.2, 0, false, { kind: 'parade_glazepanel_8' }); // stand glazing
  addBox(M.steel, PX + 7.50, 6.6, PZ - 158, 0.35, 2.2, 0.35, 0, false, { kind: 'parade_roofpost_9' }); // roof post
  addBox(M.glassDark, PX + 7.20, 3.1, PZ - 154.2, 2.4, 1.6, 0.2, 0, false, { kind: 'parade_glazepanel_9' }); // stand glazing
  addBox(M.steel, PX + 10.50, 6.6, PZ - 158, 0.35, 2.2, 0.35, 0, false, { kind: 'parade_roofpost_10' }); // roof post
  addBox(M.glassDark, PX + 10.00, 3.1, PZ - 154.2, 2.4, 1.6, 0.2, 0, false, { kind: 'parade_glazepanel_10' }); // stand glazing
  addBox(M.steel, PX + 13.50, 6.6, PZ - 158, 0.35, 2.2, 0.35, 0, false, { kind: 'parade_roofpost_11' }); // roof post
  addBox(M.glassDark, PX + 12.80, 3.1, PZ - 154.2, 2.4, 1.6, 0.2, 0, false, { kind: 'parade_glazepanel_11' }); // stand glazing
  addBox(M.steel, PX + 16.50, 6.6, PZ - 158, 0.35, 2.2, 0.35, 0, false, { kind: 'parade_roofpost_12' }); // roof post
  addBox(M.glassDark, PX + 15.60, 3.1, PZ - 154.2, 2.4, 1.6, 0.2, 0, false, { kind: 'parade_glazepanel_12' }); // stand glazing
  addBox(M.steel, PX + 19.50, 6.6, PZ - 158, 0.35, 2.2, 0.35, 0, false, { kind: 'parade_roofpost_13' }); // roof post
  addBox(M.glassDark, PX + 18.40, 3.1, PZ - 154.2, 2.4, 1.6, 0.2, 0, false, { kind: 'parade_glazepanel_13' }); // stand glazing
  addBox(M.neonGold, PX + -14.00, 4.4, PZ - 153.6, 1.6, 1.0, 0.15, 0, false, { kind: 'parade_sign_0' }); // stand signage backplate 0
  addBox(M.steel, PX + -14.00, 5.2, PZ - 153.6, 1.8, 0.18, 0.18, 0, false, { kind: 'parade_signframe_0' }); // signage frame
  addBox(M.neonGold, PX + -10.00, 4.4, PZ - 153.6, 1.6, 1.0, 0.15, 0, false, { kind: 'parade_sign_1' }); // stand signage backplate 1
  addBox(M.steel, PX + -10.00, 5.2, PZ - 153.6, 1.8, 0.18, 0.18, 0, false, { kind: 'parade_signframe_1' }); // signage frame
  addBox(M.neonGold, PX + -6.00, 4.4, PZ - 153.6, 1.6, 1.0, 0.15, 0, false, { kind: 'parade_sign_2' }); // stand signage backplate 2
  addBox(M.steel, PX + -6.00, 5.2, PZ - 153.6, 1.8, 0.18, 0.18, 0, false, { kind: 'parade_signframe_2' }); // signage frame
  addBox(M.neonGold, PX + -2.00, 4.4, PZ - 153.6, 1.6, 1.0, 0.15, 0, false, { kind: 'parade_sign_3' }); // stand signage backplate 3
  addBox(M.steel, PX + -2.00, 5.2, PZ - 153.6, 1.8, 0.18, 0.18, 0, false, { kind: 'parade_signframe_3' }); // signage frame
  addBox(M.neonGold, PX + 2.00, 4.4, PZ - 153.6, 1.6, 1.0, 0.15, 0, false, { kind: 'parade_sign_4' }); // stand signage backplate 4
  addBox(M.steel, PX + 2.00, 5.2, PZ - 153.6, 1.8, 0.18, 0.18, 0, false, { kind: 'parade_signframe_4' }); // signage frame
  addBox(M.neonGold, PX + 6.00, 4.4, PZ - 153.6, 1.6, 1.0, 0.15, 0, false, { kind: 'parade_sign_5' }); // stand signage backplate 5
  addBox(M.steel, PX + 6.00, 5.2, PZ - 153.6, 1.8, 0.18, 0.18, 0, false, { kind: 'parade_signframe_5' }); // signage frame
  addBox(M.neonGold, PX + 10.00, 4.4, PZ - 153.6, 1.6, 1.0, 0.15, 0, false, { kind: 'parade_sign_6' }); // stand signage backplate 6
  addBox(M.steel, PX + 10.00, 5.2, PZ - 153.6, 1.8, 0.18, 0.18, 0, false, { kind: 'parade_signframe_6' }); // signage frame
  addBox(M.neonGold, PX + 14.00, 4.4, PZ - 153.6, 1.6, 1.0, 0.15, 0, false, { kind: 'parade_sign_7' }); // stand signage backplate 7
  addBox(M.steel, PX + 14.00, 5.2, PZ - 153.6, 1.8, 0.18, 0.18, 0, false, { kind: 'parade_signframe_7' }); // signage frame
  // ===== MODULE D: barrier rows - jersey walls, bollards, gates, wire =====
  addBox(M.concrete, PX + -47.57, 0.8, PZ + 80.76, 3.2, 1.1, 0.8, -0.06815, true, { kind: 'barrier_jersey_0' }); // jersey barrier
  addBox(M.neonOrange, PX + 104.93, 1.42, PZ + 68.95, 3.2, 0.14, 0.85, -0.00022, false, { kind: 'barrier_stripe_0' }); // reflector stripe
  addBox(M.concrete, PX + -35.98, 0.8, PZ + 66.99, 3.2, 1.1, 0.8, -0.00972, true, { kind: 'barrier_jersey_1' }); // jersey barrier
  addBox(M.neonOrange, PX + 25.59, 1.42, PZ + 78.57, 3.2, 0.14, 0.85, 0.03011, false, { kind: 'barrier_stripe_1' }); // reflector stripe
  addBox(M.concrete, PX + 9.13, 0.8, PZ + 83.95, 3.2, 1.1, 0.8, -0.00355, true, { kind: 'barrier_jersey_2' }); // jersey barrier
  addBox(M.neonOrange, PX + 72.74, 1.42, PZ + 88.23, 3.2, 0.14, 0.85, -0.00253, false, { kind: 'barrier_stripe_2' }); // reflector stripe
  addBox(M.concrete, PX + -50.86, 0.8, PZ + 83.93, 3.2, 1.1, 0.8, -0.02035, true, { kind: 'barrier_jersey_3' }); // jersey barrier
  addBox(M.neonOrange, PX + 31.70, 1.42, PZ + 71.63, 3.2, 0.14, 0.85, 0.04211, false, { kind: 'barrier_stripe_3' }); // reflector stripe
  addBox(M.concrete, PX + 71.88, 0.8, PZ + 63.59, 3.2, 1.1, 0.8, -0.06747, true, { kind: 'barrier_jersey_4' }); // jersey barrier
  addBox(M.neonOrange, PX + -48.86, 1.42, PZ + 85.33, 3.2, 0.14, 0.85, 0.12233, false, { kind: 'barrier_stripe_4' }); // reflector stripe
  addBox(M.concrete, PX + 16.28, 0.8, PZ + 82.94, 3.2, 1.1, 0.8, 0.10309, true, { kind: 'barrier_jersey_5' }); // jersey barrier
  addBox(M.neonOrange, PX + -118.36, 1.42, PZ + 62.24, 3.2, 0.14, 0.85, 0.06224, false, { kind: 'barrier_stripe_5' }); // reflector stripe
  addBox(M.concrete, PX + 119.56, 0.8, PZ + 69.06, 3.2, 1.1, 0.8, 0.10273, true, { kind: 'barrier_jersey_6' }); // jersey barrier
  addBox(M.neonOrange, PX + -75.48, 1.42, PZ + 66.92, 3.2, 0.14, 0.85, -0.11678, false, { kind: 'barrier_stripe_6' }); // reflector stripe
  addBox(M.concrete, PX + 135.21, 0.8, PZ + 75.22, 3.2, 1.1, 0.8, -0.05591, true, { kind: 'barrier_jersey_7' }); // jersey barrier
  addBox(M.neonOrange, PX + -56.39, 1.42, PZ + 67.71, 3.2, 0.14, 0.85, -0.13586, false, { kind: 'barrier_stripe_7' }); // reflector stripe
  addBox(M.concrete, PX + 125.61, 0.8, PZ + 77.46, 3.2, 1.1, 0.8, 0.05731, true, { kind: 'barrier_jersey_8' }); // jersey barrier
  addBox(M.neonOrange, PX + -139.33, 1.42, PZ + 61.32, 3.2, 0.14, 0.85, 0.10784, false, { kind: 'barrier_stripe_8' }); // reflector stripe
  addBox(M.concrete, PX + 32.89, 0.8, PZ + 75.09, 3.2, 1.1, 0.8, -0.00965, true, { kind: 'barrier_jersey_9' }); // jersey barrier
  addBox(M.neonOrange, PX + 111.69, 1.42, PZ + 64.90, 3.2, 0.14, 0.85, 0.02441, false, { kind: 'barrier_stripe_9' }); // reflector stripe
  addBox(M.concrete, PX + 88.17, 0.8, PZ + 89.68, 3.2, 1.1, 0.8, 0.06234, true, { kind: 'barrier_jersey_10' }); // jersey barrier
  addBox(M.neonOrange, PX + -68.01, 1.42, PZ + 64.37, 3.2, 0.14, 0.85, 0.00251, false, { kind: 'barrier_stripe_10' }); // reflector stripe
  addBox(M.concrete, PX + 99.97, 0.8, PZ + 91.70, 3.2, 1.1, 0.8, -0.10020, true, { kind: 'barrier_jersey_11' }); // jersey barrier
  addBox(M.neonOrange, PX + -130.80, 1.42, PZ + 94.04, 3.2, 0.14, 0.85, 0.13214, false, { kind: 'barrier_stripe_11' }); // reflector stripe
  addBox(M.concrete, PX + -36.37, 0.8, PZ + 67.12, 3.2, 1.1, 0.8, -0.02477, true, { kind: 'barrier_jersey_12' }); // jersey barrier
  addBox(M.neonOrange, PX + -67.48, 1.42, PZ + 86.24, 3.2, 0.14, 0.85, 0.03676, false, { kind: 'barrier_stripe_12' }); // reflector stripe
  addBox(M.concrete, PX + -87.95, 0.8, PZ + 85.57, 3.2, 1.1, 0.8, 0.03317, true, { kind: 'barrier_jersey_13' }); // jersey barrier
  addBox(M.neonOrange, PX + 129.60, 1.42, PZ + 87.28, 3.2, 0.14, 0.85, 0.03345, false, { kind: 'barrier_stripe_13' }); // reflector stripe
  addBox(M.concrete, PX + -29.00, 0.8, PZ + 74.22, 3.2, 1.1, 0.8, 0.01023, true, { kind: 'barrier_jersey_14' }); // jersey barrier
  addBox(M.neonOrange, PX + -42.84, 1.42, PZ + 73.16, 3.2, 0.14, 0.85, -0.01887, false, { kind: 'barrier_stripe_14' }); // reflector stripe
  addBox(M.concrete, PX + -34.34, 0.8, PZ + 67.61, 3.2, 1.1, 0.8, -0.12286, true, { kind: 'barrier_jersey_15' }); // jersey barrier
  addBox(M.neonOrange, PX + -104.36, 1.42, PZ + 68.61, 3.2, 0.14, 0.85, 0.02948, false, { kind: 'barrier_stripe_15' }); // reflector stripe
  addBox(M.concrete, PX + -41.38, 0.8, PZ + 71.85, 3.2, 1.1, 0.8, -0.00927, true, { kind: 'barrier_jersey_16' }); // jersey barrier
  addBox(M.neonOrange, PX + 11.54, 1.42, PZ + 90.38, 3.2, 0.14, 0.85, -0.01232, false, { kind: 'barrier_stripe_16' }); // reflector stripe
  addBox(M.concrete, PX + -17.86, 0.8, PZ + 61.88, 3.2, 1.1, 0.8, -0.11757, true, { kind: 'barrier_jersey_17' }); // jersey barrier
  addBox(M.neonOrange, PX + 61.35, 1.42, PZ + 91.79, 3.2, 0.14, 0.85, 0.01688, false, { kind: 'barrier_stripe_17' }); // reflector stripe
  addBox(M.concrete, PX + 76.60, 0.8, PZ + 65.12, 3.2, 1.1, 0.8, -0.06659, true, { kind: 'barrier_jersey_18' }); // jersey barrier
  addBox(M.neonOrange, PX + 131.57, 1.42, PZ + 76.23, 3.2, 0.14, 0.85, -0.13338, false, { kind: 'barrier_stripe_18' }); // reflector stripe
  addBox(M.concrete, PX + 92.77, 0.8, PZ + 60.23, 3.2, 1.1, 0.8, 0.05446, true, { kind: 'barrier_jersey_19' }); // jersey barrier
  addBox(M.neonOrange, PX + 90.74, 1.42, PZ + 93.65, 3.2, 0.14, 0.85, 0.11212, false, { kind: 'barrier_stripe_19' }); // reflector stripe
  addBox(M.concrete, PX + -46.34, 0.8, PZ + 65.98, 3.2, 1.1, 0.8, -0.14866, true, { kind: 'barrier_jersey_20' }); // jersey barrier
  addBox(M.neonOrange, PX + -80.58, 1.42, PZ + 93.57, 3.2, 0.14, 0.85, -0.03307, false, { kind: 'barrier_stripe_20' }); // reflector stripe
  addBox(M.concrete, PX + -0.53, 0.8, PZ + 66.79, 3.2, 1.1, 0.8, -0.04360, true, { kind: 'barrier_jersey_21' }); // jersey barrier
  addBox(M.neonOrange, PX + -68.53, 1.42, PZ + 69.29, 3.2, 0.14, 0.85, 0.03917, false, { kind: 'barrier_stripe_21' }); // reflector stripe
  addBox(M.concrete, PX + -1.91, 0.8, PZ + 77.08, 3.2, 1.1, 0.8, 0.00851, true, { kind: 'barrier_jersey_22' }); // jersey barrier
  addBox(M.neonOrange, PX + -126.81, 1.42, PZ + 81.46, 3.2, 0.14, 0.85, -0.03892, false, { kind: 'barrier_stripe_22' }); // reflector stripe
  addBox(M.concrete, PX + 82.37, 0.8, PZ + 77.01, 3.2, 1.1, 0.8, 0.06162, true, { kind: 'barrier_jersey_23' }); // jersey barrier
  addBox(M.neonOrange, PX + 87.26, 1.42, PZ + 75.32, 3.2, 0.14, 0.85, 0.04499, false, { kind: 'barrier_stripe_23' }); // reflector stripe
  addBox(M.concrete, PX + -71.90, 0.8, PZ + 89.66, 3.2, 1.1, 0.8, 0.07539, true, { kind: 'barrier_jersey_24' }); // jersey barrier
  addBox(M.neonOrange, PX + -63.60, 1.42, PZ + 80.63, 3.2, 0.14, 0.85, -0.02246, false, { kind: 'barrier_stripe_24' }); // reflector stripe
  addBox(M.concrete, PX + 130.80, 0.8, PZ + 75.48, 3.2, 1.1, 0.8, -0.04207, true, { kind: 'barrier_jersey_25' }); // jersey barrier
  addBox(M.neonOrange, PX + 61.34, 1.42, PZ + 85.46, 3.2, 0.14, 0.85, 0.06236, false, { kind: 'barrier_stripe_25' }); // reflector stripe
  addBox(M.concrete, PX + -38.60, 0.8, PZ + 68.00, 3.2, 1.1, 0.8, 0.03035, true, { kind: 'barrier_jersey_26' }); // jersey barrier
  addBox(M.neonOrange, PX + -109.03, 1.42, PZ + 81.73, 3.2, 0.14, 0.85, -0.06259, false, { kind: 'barrier_stripe_26' }); // reflector stripe
  addBox(M.concrete, PX + 84.99, 0.8, PZ + 83.44, 3.2, 1.1, 0.8, -0.01705, true, { kind: 'barrier_jersey_27' }); // jersey barrier
  addBox(M.neonOrange, PX + -26.30, 1.42, PZ + 85.27, 3.2, 0.14, 0.85, -0.13371, false, { kind: 'barrier_stripe_27' }); // reflector stripe
  addBox(M.concrete, PX + -98.38, 0.8, PZ + 77.33, 3.2, 1.1, 0.8, -0.05938, true, { kind: 'barrier_jersey_28' }); // jersey barrier
  addBox(M.neonOrange, PX + 13.26, 1.42, PZ + 74.40, 3.2, 0.14, 0.85, -0.02947, false, { kind: 'barrier_stripe_28' }); // reflector stripe
  addBox(M.concrete, PX + 37.92, 0.8, PZ + 90.71, 3.2, 1.1, 0.8, 0.02534, true, { kind: 'barrier_jersey_29' }); // jersey barrier
  addBox(M.neonOrange, PX + 58.54, 1.42, PZ + 74.52, 3.2, 0.14, 0.85, 0.02362, false, { kind: 'barrier_stripe_29' }); // reflector stripe
  addBox(M.concrete, PX + -105.00, 0.8, PZ + 88.88, 3.2, 1.1, 0.8, 0.07461, true, { kind: 'barrier_jersey_30' }); // jersey barrier
  addBox(M.neonOrange, PX + -92.07, 1.42, PZ + 88.38, 3.2, 0.14, 0.85, -0.10580, false, { kind: 'barrier_stripe_30' }); // reflector stripe
  addBox(M.concrete, PX + -7.77, 0.8, PZ + 72.15, 3.2, 1.1, 0.8, 0.01320, true, { kind: 'barrier_jersey_31' }); // jersey barrier
  addBox(M.neonOrange, PX + 52.79, 1.42, PZ + 65.45, 3.2, 0.14, 0.85, 0.00653, false, { kind: 'barrier_stripe_31' }); // reflector stripe
  addBox(M.concrete, PX + -52.98, 0.8, PZ + 89.71, 3.2, 1.1, 0.8, 0.09501, true, { kind: 'barrier_jersey_32' }); // jersey barrier
  addBox(M.neonOrange, PX + -65.07, 1.42, PZ + 76.45, 3.2, 0.14, 0.85, 0.07195, false, { kind: 'barrier_stripe_32' }); // reflector stripe
  addBox(M.concrete, PX + -10.14, 0.8, PZ + 94.69, 3.2, 1.1, 0.8, -0.06256, true, { kind: 'barrier_jersey_33' }); // jersey barrier
  addBox(M.neonOrange, PX + 111.87, 1.42, PZ + 90.42, 3.2, 0.14, 0.85, -0.03080, false, { kind: 'barrier_stripe_33' }); // reflector stripe
  addBox(M.concrete, PX + 68.44, 0.8, PZ + 74.23, 3.2, 1.1, 0.8, -0.13098, true, { kind: 'barrier_jersey_34' }); // jersey barrier
  addBox(M.neonOrange, PX + -61.33, 1.42, PZ + 68.50, 3.2, 0.14, 0.85, -0.00853, false, { kind: 'barrier_stripe_34' }); // reflector stripe
  addBox(M.concrete, PX + 85.82, 0.8, PZ + 73.87, 3.2, 1.1, 0.8, 0.08092, true, { kind: 'barrier_jersey_35' }); // jersey barrier
  addBox(M.neonOrange, PX + 61.17, 1.42, PZ + 78.89, 3.2, 0.14, 0.85, -0.01866, false, { kind: 'barrier_stripe_35' }); // reflector stripe
  addBox(M.concrete, PX + -62.31, 0.8, PZ + 82.34, 3.2, 1.1, 0.8, -0.01318, true, { kind: 'barrier_jersey_36' }); // jersey barrier
  addBox(M.neonOrange, PX + 92.91, 1.42, PZ + 62.41, 3.2, 0.14, 0.85, -0.08623, false, { kind: 'barrier_stripe_36' }); // reflector stripe
  addBox(M.concrete, PX + 103.89, 0.8, PZ + 92.39, 3.2, 1.1, 0.8, 0.00760, true, { kind: 'barrier_jersey_37' }); // jersey barrier
  addBox(M.neonOrange, PX + 53.80, 1.42, PZ + 93.59, 3.2, 0.14, 0.85, -0.06215, false, { kind: 'barrier_stripe_37' }); // reflector stripe
  addBox(M.concrete, PX + -84.38, 0.8, PZ + 84.51, 3.2, 1.1, 0.8, -0.10632, true, { kind: 'barrier_jersey_38' }); // jersey barrier
  addBox(M.neonOrange, PX + -123.87, 1.42, PZ + 71.12, 3.2, 0.14, 0.85, 0.14690, false, { kind: 'barrier_stripe_38' }); // reflector stripe
  addBox(M.concrete, PX + -139.70, 0.8, PZ + 70.52, 3.2, 1.1, 0.8, -0.02625, true, { kind: 'barrier_jersey_39' }); // jersey barrier
  addBox(M.neonOrange, PX + 80.90, 1.42, PZ + 81.83, 3.2, 0.14, 0.85, 0.13666, false, { kind: 'barrier_stripe_39' }); // reflector stripe
  addBox(M.concrete, PX + -100.08, 0.8, PZ + 81.57, 3.2, 1.1, 0.8, -0.02774, true, { kind: 'barrier_jersey_40' }); // jersey barrier
  addBox(M.neonOrange, PX + 105.14, 1.42, PZ + 90.07, 3.2, 0.14, 0.85, -0.11553, false, { kind: 'barrier_stripe_40' }); // reflector stripe
  addBox(M.concrete, PX + -38.97, 0.8, PZ + 94.23, 3.2, 1.1, 0.8, -0.07646, true, { kind: 'barrier_jersey_41' }); // jersey barrier
  addBox(M.neonOrange, PX + -131.56, 1.42, PZ + 64.59, 3.2, 0.14, 0.85, -0.01096, false, { kind: 'barrier_stripe_41' }); // reflector stripe
  addBox(M.concrete, PX + -72.44, 0.8, PZ + 65.02, 3.2, 1.1, 0.8, 0.09962, true, { kind: 'barrier_jersey_42' }); // jersey barrier
  addBox(M.neonOrange, PX + -102.52, 1.42, PZ + 74.09, 3.2, 0.14, 0.85, -0.01479, false, { kind: 'barrier_stripe_42' }); // reflector stripe
  addBox(M.concrete, PX + -69.59, 0.8, PZ + 80.00, 3.2, 1.1, 0.8, 0.12506, true, { kind: 'barrier_jersey_43' }); // jersey barrier
  addBox(M.neonOrange, PX + 119.14, 1.42, PZ + 80.38, 3.2, 0.14, 0.85, -0.09319, false, { kind: 'barrier_stripe_43' }); // reflector stripe
  addBox(M.concrete, PX + 72.20, 0.8, PZ + 85.75, 3.2, 1.1, 0.8, 0.10337, true, { kind: 'barrier_jersey_44' }); // jersey barrier
  addBox(M.neonOrange, PX + 50.41, 1.42, PZ + 61.36, 3.2, 0.14, 0.85, 0.07584, false, { kind: 'barrier_stripe_44' }); // reflector stripe
  addBox(M.concrete, PX + -118.11, 0.8, PZ + 85.30, 3.2, 1.1, 0.8, 0.06582, true, { kind: 'barrier_jersey_45' }); // jersey barrier
  addBox(M.neonOrange, PX + -55.19, 1.42, PZ + 75.16, 3.2, 0.14, 0.85, 0.06582, false, { kind: 'barrier_stripe_45' }); // reflector stripe
  addBox(M.concrete, PX + 2.31, 0.8, PZ + 83.97, 3.2, 1.1, 0.8, -0.02976, true, { kind: 'barrier_jersey_46' }); // jersey barrier
  addBox(M.neonOrange, PX + 57.01, 1.42, PZ + 92.62, 3.2, 0.14, 0.85, 0.12532, false, { kind: 'barrier_stripe_46' }); // reflector stripe
  addBox(M.concrete, PX + 57.00, 0.8, PZ + 80.13, 3.2, 1.1, 0.8, 0.14568, true, { kind: 'barrier_jersey_47' }); // jersey barrier
  addBox(M.neonOrange, PX + 74.58, 1.42, PZ + 93.51, 3.2, 0.14, 0.85, -0.13804, false, { kind: 'barrier_stripe_47' }); // reflector stripe
  addBox(M.concrete, PX + -122.63, 0.8, PZ + 90.25, 3.2, 1.1, 0.8, 0.03742, true, { kind: 'barrier_jersey_48' }); // jersey barrier
  addBox(M.neonOrange, PX + -111.44, 1.42, PZ + 60.39, 3.2, 0.14, 0.85, 0.12081, false, { kind: 'barrier_stripe_48' }); // reflector stripe
  addBox(M.concrete, PX + -78.25, 0.8, PZ + 72.39, 3.2, 1.1, 0.8, 0.06149, true, { kind: 'barrier_jersey_49' }); // jersey barrier
  addBox(M.neonOrange, PX + -106.88, 1.42, PZ + 60.35, 3.2, 0.14, 0.85, -0.06527, false, { kind: 'barrier_stripe_49' }); // reflector stripe
  addBox(M.concrete, PX + -101.16, 0.8, PZ + 79.43, 3.2, 1.1, 0.8, -0.02396, true, { kind: 'barrier_jersey_50' }); // jersey barrier
  addBox(M.neonOrange, PX + -112.97, 1.42, PZ + 91.91, 3.2, 0.14, 0.85, -0.08144, false, { kind: 'barrier_stripe_50' }); // reflector stripe
  addBox(M.concrete, PX + -59.90, 0.8, PZ + 91.77, 3.2, 1.1, 0.8, -0.01872, true, { kind: 'barrier_jersey_51' }); // jersey barrier
  addBox(M.neonOrange, PX + -20.89, 1.42, PZ + 88.79, 3.2, 0.14, 0.85, -0.12321, false, { kind: 'barrier_stripe_51' }); // reflector stripe
  addBox(M.concrete, PX + -24.03, 0.8, PZ + 76.18, 3.2, 1.1, 0.8, -0.10384, true, { kind: 'barrier_jersey_52' }); // jersey barrier
  addBox(M.neonOrange, PX + -5.74, 1.42, PZ + 63.92, 3.2, 0.14, 0.85, 0.09108, false, { kind: 'barrier_stripe_52' }); // reflector stripe
  addBox(M.concrete, PX + -105.33, 0.8, PZ + 69.98, 3.2, 1.1, 0.8, 0.03741, true, { kind: 'barrier_jersey_53' }); // jersey barrier
  addBox(M.neonOrange, PX + 59.20, 1.42, PZ + 92.06, 3.2, 0.14, 0.85, -0.08077, false, { kind: 'barrier_stripe_53' }); // reflector stripe
  addBox(M.concrete, PX + 45.07, 0.8, PZ + 74.06, 3.2, 1.1, 0.8, -0.10463, true, { kind: 'barrier_jersey_54' }); // jersey barrier
  addBox(M.neonOrange, PX + -0.26, 1.42, PZ + 66.90, 3.2, 0.14, 0.85, -0.12397, false, { kind: 'barrier_stripe_54' }); // reflector stripe
  addBox(M.concrete, PX + 32.60, 0.8, PZ + 60.55, 3.2, 1.1, 0.8, -0.02186, true, { kind: 'barrier_jersey_55' }); // jersey barrier
  addBox(M.neonOrange, PX + 64.28, 1.42, PZ + 70.85, 3.2, 0.14, 0.85, 0.13938, false, { kind: 'barrier_stripe_55' }); // reflector stripe
  addBox(M.concrete, PX + 77.47, 0.8, PZ + 91.85, 3.2, 1.1, 0.8, -0.01948, true, { kind: 'barrier_jersey_56' }); // jersey barrier
  addBox(M.neonOrange, PX + -21.80, 1.42, PZ + 73.95, 3.2, 0.14, 0.85, -0.09964, false, { kind: 'barrier_stripe_56' }); // reflector stripe
  addBox(M.concrete, PX + 23.38, 0.8, PZ + 93.63, 3.2, 1.1, 0.8, -0.13482, true, { kind: 'barrier_jersey_57' }); // jersey barrier
  addBox(M.neonOrange, PX + 78.14, 1.42, PZ + 77.77, 3.2, 0.14, 0.85, 0.09710, false, { kind: 'barrier_stripe_57' }); // reflector stripe
  addBox(M.concrete, PX + 28.55, 0.8, PZ + 72.80, 3.2, 1.1, 0.8, -0.11037, true, { kind: 'barrier_jersey_58' }); // jersey barrier
  addBox(M.neonOrange, PX + 52.69, 1.42, PZ + 75.51, 3.2, 0.14, 0.85, 0.13404, false, { kind: 'barrier_stripe_58' }); // reflector stripe
  addBox(M.concrete, PX + -63.10, 0.8, PZ + 91.43, 3.2, 1.1, 0.8, -0.08181, true, { kind: 'barrier_jersey_59' }); // jersey barrier
  addBox(M.neonOrange, PX + -23.75, 1.42, PZ + 73.95, 3.2, 0.14, 0.85, 0.14399, false, { kind: 'barrier_stripe_59' }); // reflector stripe
  addCyl(M.steel, PX + -117.93, 0.7, PZ + 48.29, 0.55, 1.4, true, { kind: 'barrier_bollard_0' }); // bollard
  addCyl(M.neonGold, PX + -13.55, 1.45, PZ + 53.23, 0.58, 0.12, false, { kind: 'barrier_bollardcap_0' }); // bollard cap
  addCyl(M.steel, PX + 87.15, 0.7, PZ + 49.00, 0.55, 1.4, true, { kind: 'barrier_bollard_1' }); // bollard
  addCyl(M.neonGold, PX + -22.70, 1.45, PZ + 54.97, 0.58, 0.12, false, { kind: 'barrier_bollardcap_1' }); // bollard cap
  addCyl(M.steel, PX + -33.63, 0.7, PZ + 48.38, 0.55, 1.4, true, { kind: 'barrier_bollard_2' }); // bollard
  addCyl(M.neonGold, PX + -109.53, 1.45, PZ + 57.57, 0.58, 0.12, false, { kind: 'barrier_bollardcap_2' }); // bollard cap
  addCyl(M.steel, PX + -96.49, 0.7, PZ + 51.68, 0.55, 1.4, true, { kind: 'barrier_bollard_3' }); // bollard
  addCyl(M.neonGold, PX + -63.11, 1.45, PZ + 50.47, 0.58, 0.12, false, { kind: 'barrier_bollardcap_3' }); // bollard cap
  addCyl(M.steel, PX + 62.76, 0.7, PZ + 56.26, 0.55, 1.4, true, { kind: 'barrier_bollard_4' }); // bollard
  addCyl(M.neonGold, PX + 22.73, 1.45, PZ + 52.55, 0.58, 0.12, false, { kind: 'barrier_bollardcap_4' }); // bollard cap
  addCyl(M.steel, PX + 18.58, 0.7, PZ + 52.41, 0.55, 1.4, true, { kind: 'barrier_bollard_5' }); // bollard
  addCyl(M.neonGold, PX + 34.99, 1.45, PZ + 51.04, 0.58, 0.12, false, { kind: 'barrier_bollardcap_5' }); // bollard cap
  addCyl(M.steel, PX + 80.99, 0.7, PZ + 54.00, 0.55, 1.4, true, { kind: 'barrier_bollard_6' }); // bollard
  addCyl(M.neonGold, PX + -109.90, 1.45, PZ + 50.34, 0.58, 0.12, false, { kind: 'barrier_bollardcap_6' }); // bollard cap
  addCyl(M.steel, PX + -119.76, 0.7, PZ + 50.88, 0.55, 1.4, true, { kind: 'barrier_bollard_7' }); // bollard
  addCyl(M.neonGold, PX + 85.89, 1.45, PZ + 53.70, 0.58, 0.12, false, { kind: 'barrier_bollardcap_7' }); // bollard cap
  addCyl(M.steel, PX + 89.04, 0.7, PZ + 52.89, 0.55, 1.4, true, { kind: 'barrier_bollard_8' }); // bollard
  addCyl(M.neonGold, PX + -111.11, 1.45, PZ + 54.11, 0.58, 0.12, false, { kind: 'barrier_bollardcap_8' }); // bollard cap
  addCyl(M.steel, PX + -69.52, 0.7, PZ + 56.43, 0.55, 1.4, true, { kind: 'barrier_bollard_9' }); // bollard
  addCyl(M.neonGold, PX + 60.94, 1.45, PZ + 54.23, 0.58, 0.12, false, { kind: 'barrier_bollardcap_9' }); // bollard cap
  addCyl(M.steel, PX + -40.42, 0.7, PZ + 53.28, 0.55, 1.4, true, { kind: 'barrier_bollard_10' }); // bollard
  addCyl(M.neonGold, PX + 61.18, 1.45, PZ + 53.78, 0.58, 0.12, false, { kind: 'barrier_bollardcap_10' }); // bollard cap
  addCyl(M.steel, PX + -82.62, 0.7, PZ + 54.37, 0.55, 1.4, true, { kind: 'barrier_bollard_11' }); // bollard
  addCyl(M.neonGold, PX + 95.76, 1.45, PZ + 55.19, 0.58, 0.12, false, { kind: 'barrier_bollardcap_11' }); // bollard cap
  addCyl(M.steel, PX + -76.66, 0.7, PZ + 49.40, 0.55, 1.4, true, { kind: 'barrier_bollard_12' }); // bollard
  addCyl(M.neonGold, PX + -108.19, 1.45, PZ + 53.11, 0.58, 0.12, false, { kind: 'barrier_bollardcap_12' }); // bollard cap
  addCyl(M.steel, PX + -87.18, 0.7, PZ + 52.60, 0.55, 1.4, true, { kind: 'barrier_bollard_13' }); // bollard
  addCyl(M.neonGold, PX + 53.71, 1.45, PZ + 52.17, 0.58, 0.12, false, { kind: 'barrier_bollardcap_13' }); // bollard cap
  addCyl(M.steel, PX + 61.81, 0.7, PZ + 49.42, 0.55, 1.4, true, { kind: 'barrier_bollard_14' }); // bollard
  addCyl(M.neonGold, PX + -2.74, 1.45, PZ + 52.81, 0.58, 0.12, false, { kind: 'barrier_bollardcap_14' }); // bollard cap
  addCyl(M.steel, PX + 108.57, 0.7, PZ + 50.77, 0.55, 1.4, true, { kind: 'barrier_bollard_15' }); // bollard
  addCyl(M.neonGold, PX + -116.35, 1.45, PZ + 51.28, 0.58, 0.12, false, { kind: 'barrier_bollardcap_15' }); // bollard cap
  addCyl(M.steel, PX + -74.18, 0.7, PZ + 52.75, 0.55, 1.4, true, { kind: 'barrier_bollard_16' }); // bollard
  addCyl(M.neonGold, PX + 61.62, 1.45, PZ + 53.79, 0.58, 0.12, false, { kind: 'barrier_bollardcap_16' }); // bollard cap
  addCyl(M.steel, PX + 42.17, 0.7, PZ + 56.44, 0.55, 1.4, true, { kind: 'barrier_bollard_17' }); // bollard
  addCyl(M.neonGold, PX + -78.92, 1.45, PZ + 50.55, 0.58, 0.12, false, { kind: 'barrier_bollardcap_17' }); // bollard cap
  addCyl(M.steel, PX + -17.35, 0.7, PZ + 53.66, 0.55, 1.4, true, { kind: 'barrier_bollard_18' }); // bollard
  addCyl(M.neonGold, PX + -123.01, 1.45, PZ + 48.01, 0.58, 0.12, false, { kind: 'barrier_bollardcap_18' }); // bollard cap
  addCyl(M.steel, PX + 6.68, 0.7, PZ + 48.55, 0.55, 1.4, true, { kind: 'barrier_bollard_19' }); // bollard
  addCyl(M.neonGold, PX + -85.84, 1.45, PZ + 51.41, 0.58, 0.12, false, { kind: 'barrier_bollardcap_19' }); // bollard cap
  addCyl(M.steel, PX + -49.34, 0.7, PZ + 53.13, 0.55, 1.4, true, { kind: 'barrier_bollard_20' }); // bollard
  addCyl(M.neonGold, PX + -74.75, 1.45, PZ + 53.59, 0.58, 0.12, false, { kind: 'barrier_bollardcap_20' }); // bollard cap
  addCyl(M.steel, PX + -97.47, 0.7, PZ + 53.59, 0.55, 1.4, true, { kind: 'barrier_bollard_21' }); // bollard
  addCyl(M.neonGold, PX + 0.26, 1.45, PZ + 53.26, 0.58, 0.12, false, { kind: 'barrier_bollardcap_21' }); // bollard cap
  addCyl(M.steel, PX + 43.68, 0.7, PZ + 54.94, 0.55, 1.4, true, { kind: 'barrier_bollard_22' }); // bollard
  addCyl(M.neonGold, PX + 11.84, 1.45, PZ + 52.14, 0.58, 0.12, false, { kind: 'barrier_bollardcap_22' }); // bollard cap
  addCyl(M.steel, PX + -77.54, 0.7, PZ + 49.48, 0.55, 1.4, true, { kind: 'barrier_bollard_23' }); // bollard
  addCyl(M.neonGold, PX + 2.27, 1.45, PZ + 48.86, 0.58, 0.12, false, { kind: 'barrier_bollardcap_23' }); // bollard cap
  addCyl(M.steel, PX + 81.02, 0.7, PZ + 57.13, 0.55, 1.4, true, { kind: 'barrier_bollard_24' }); // bollard
  addCyl(M.neonGold, PX + -85.94, 1.45, PZ + 55.58, 0.58, 0.12, false, { kind: 'barrier_bollardcap_24' }); // bollard cap
  addCyl(M.steel, PX + -129.64, 0.7, PZ + 54.48, 0.55, 1.4, true, { kind: 'barrier_bollard_25' }); // bollard
  addCyl(M.neonGold, PX + 28.41, 1.45, PZ + 48.70, 0.58, 0.12, false, { kind: 'barrier_bollardcap_25' }); // bollard cap
  addCyl(M.steel, PX + -23.84, 0.7, PZ + 55.43, 0.55, 1.4, true, { kind: 'barrier_bollard_26' }); // bollard
  addCyl(M.neonGold, PX + -14.68, 1.45, PZ + 55.40, 0.58, 0.12, false, { kind: 'barrier_bollardcap_26' }); // bollard cap
  addCyl(M.steel, PX + -2.74, 0.7, PZ + 52.09, 0.55, 1.4, true, { kind: 'barrier_bollard_27' }); // bollard
  addCyl(M.neonGold, PX + -66.36, 1.45, PZ + 49.81, 0.58, 0.12, false, { kind: 'barrier_bollardcap_27' }); // bollard cap
  addCyl(M.steel, PX + -89.56, 0.7, PZ + 55.15, 0.55, 1.4, true, { kind: 'barrier_bollard_28' }); // bollard
  addCyl(M.neonGold, PX + 52.16, 1.45, PZ + 52.03, 0.58, 0.12, false, { kind: 'barrier_bollardcap_28' }); // bollard cap
  addCyl(M.steel, PX + -12.26, 0.7, PZ + 51.73, 0.55, 1.4, true, { kind: 'barrier_bollard_29' }); // bollard
  addCyl(M.neonGold, PX + -77.62, 1.45, PZ + 55.76, 0.58, 0.12, false, { kind: 'barrier_bollardcap_29' }); // bollard cap
  addCyl(M.steel, PX + -123.97, 0.7, PZ + 51.83, 0.55, 1.4, true, { kind: 'barrier_bollard_30' }); // bollard
  addCyl(M.neonGold, PX + -34.23, 1.45, PZ + 50.00, 0.58, 0.12, false, { kind: 'barrier_bollardcap_30' }); // bollard cap
  addCyl(M.steel, PX + 81.82, 0.7, PZ + 55.35, 0.55, 1.4, true, { kind: 'barrier_bollard_31' }); // bollard
  addCyl(M.neonGold, PX + 107.19, 1.45, PZ + 51.68, 0.58, 0.12, false, { kind: 'barrier_bollardcap_31' }); // bollard cap
  addCyl(M.steel, PX + 41.59, 0.7, PZ + 54.97, 0.55, 1.4, true, { kind: 'barrier_bollard_32' }); // bollard
  addCyl(M.neonGold, PX + -100.07, 1.45, PZ + 49.11, 0.58, 0.12, false, { kind: 'barrier_bollardcap_32' }); // bollard cap
  addCyl(M.steel, PX + -6.97, 0.7, PZ + 51.40, 0.55, 1.4, true, { kind: 'barrier_bollard_33' }); // bollard
  addCyl(M.neonGold, PX + 9.35, 1.45, PZ + 50.50, 0.58, 0.12, false, { kind: 'barrier_bollardcap_33' }); // bollard cap
  addCyl(M.steel, PX + 104.51, 0.7, PZ + 53.96, 0.55, 1.4, true, { kind: 'barrier_bollard_34' }); // bollard
  addCyl(M.neonGold, PX + -127.97, 1.45, PZ + 52.41, 0.58, 0.12, false, { kind: 'barrier_bollardcap_34' }); // bollard cap
  addCyl(M.steel, PX + 27.97, 0.7, PZ + 57.62, 0.55, 1.4, true, { kind: 'barrier_bollard_35' }); // bollard
  addCyl(M.neonGold, PX + 125.99, 1.45, PZ + 52.10, 0.58, 0.12, false, { kind: 'barrier_bollardcap_35' }); // bollard cap
  addCyl(M.steel, PX + 81.41, 0.7, PZ + 54.07, 0.55, 1.4, true, { kind: 'barrier_bollard_36' }); // bollard
  addCyl(M.neonGold, PX + 29.18, 1.45, PZ + 52.33, 0.58, 0.12, false, { kind: 'barrier_bollardcap_36' }); // bollard cap
  addCyl(M.steel, PX + -44.63, 0.7, PZ + 57.16, 0.55, 1.4, true, { kind: 'barrier_bollard_37' }); // bollard
  addCyl(M.neonGold, PX + 61.26, 1.45, PZ + 51.39, 0.58, 0.12, false, { kind: 'barrier_bollardcap_37' }); // bollard cap
  addCyl(M.steel, PX + -80.81, 0.7, PZ + 57.86, 0.55, 1.4, true, { kind: 'barrier_bollard_38' }); // bollard
  addCyl(M.neonGold, PX + 112.76, 1.45, PZ + 50.44, 0.58, 0.12, false, { kind: 'barrier_bollardcap_38' }); // bollard cap
  addCyl(M.steel, PX + 80.93, 0.7, PZ + 50.55, 0.55, 1.4, true, { kind: 'barrier_bollard_39' }); // bollard
  addCyl(M.neonGold, PX + 65.58, 1.45, PZ + 57.07, 0.58, 0.12, false, { kind: 'barrier_bollardcap_39' }); // bollard cap
  addCyl(M.steel, PX + 9.57, 0.7, PZ + 57.29, 0.55, 1.4, true, { kind: 'barrier_bollard_40' }); // bollard
  addCyl(M.neonGold, PX + -102.30, 1.45, PZ + 57.32, 0.58, 0.12, false, { kind: 'barrier_bollardcap_40' }); // bollard cap
  addCyl(M.steel, PX + -32.76, 0.7, PZ + 49.81, 0.55, 1.4, true, { kind: 'barrier_bollard_41' }); // bollard
  addCyl(M.neonGold, PX + 74.76, 1.45, PZ + 51.35, 0.58, 0.12, false, { kind: 'barrier_bollardcap_41' }); // bollard cap
  addCyl(M.steel, PX + -14.61, 0.7, PZ + 57.72, 0.55, 1.4, true, { kind: 'barrier_bollard_42' }); // bollard
  addCyl(M.neonGold, PX + 16.76, 1.45, PZ + 55.46, 0.58, 0.12, false, { kind: 'barrier_bollardcap_42' }); // bollard cap
  addCyl(M.steel, PX + -99.23, 0.7, PZ + 56.04, 0.55, 1.4, true, { kind: 'barrier_bollard_43' }); // bollard
  addCyl(M.neonGold, PX + 124.26, 1.45, PZ + 55.89, 0.58, 0.12, false, { kind: 'barrier_bollardcap_43' }); // bollard cap
  addCyl(M.steel, PX + 100.35, 0.7, PZ + 50.25, 0.55, 1.4, true, { kind: 'barrier_bollard_44' }); // bollard
  addCyl(M.neonGold, PX + 48.02, 1.45, PZ + 56.57, 0.58, 0.12, false, { kind: 'barrier_bollardcap_44' }); // bollard cap
  addCyl(M.steel, PX + -120.34, 0.7, PZ + 51.56, 0.55, 1.4, true, { kind: 'barrier_bollard_45' }); // bollard
  addCyl(M.neonGold, PX + 16.19, 1.45, PZ + 51.87, 0.58, 0.12, false, { kind: 'barrier_bollardcap_45' }); // bollard cap
  addCyl(M.steel, PX + 104.96, 0.7, PZ + 55.47, 0.55, 1.4, true, { kind: 'barrier_bollard_46' }); // bollard
  addCyl(M.neonGold, PX + 7.15, 1.45, PZ + 51.76, 0.58, 0.12, false, { kind: 'barrier_bollardcap_46' }); // bollard cap
  addCyl(M.steel, PX + 62.08, 0.7, PZ + 53.29, 0.55, 1.4, true, { kind: 'barrier_bollard_47' }); // bollard
  addCyl(M.neonGold, PX + -96.06, 1.45, PZ + 54.45, 0.58, 0.12, false, { kind: 'barrier_bollardcap_47' }); // bollard cap
  addCyl(M.steel, PX + -1.25, 0.7, PZ + 55.92, 0.55, 1.4, true, { kind: 'barrier_bollard_48' }); // bollard
  addCyl(M.neonGold, PX + -14.34, 1.45, PZ + 57.49, 0.58, 0.12, false, { kind: 'barrier_bollardcap_48' }); // bollard cap
  addCyl(M.steel, PX + -28.09, 0.7, PZ + 51.15, 0.55, 1.4, true, { kind: 'barrier_bollard_49' }); // bollard
  addCyl(M.neonGold, PX + -102.01, 1.45, PZ + 55.08, 0.58, 0.12, false, { kind: 'barrier_bollardcap_49' }); // bollard cap
  addCyl(M.steel, PX + 108.05, 0.7, PZ + 48.05, 0.55, 1.4, true, { kind: 'barrier_bollard_50' }); // bollard
  addCyl(M.neonGold, PX + 123.99, 1.45, PZ + 57.74, 0.58, 0.12, false, { kind: 'barrier_bollardcap_50' }); // bollard cap
  addCyl(M.steel, PX + -95.97, 0.7, PZ + 54.12, 0.55, 1.4, true, { kind: 'barrier_bollard_51' }); // bollard
  addCyl(M.neonGold, PX + 95.78, 1.45, PZ + 52.50, 0.58, 0.12, false, { kind: 'barrier_bollardcap_51' }); // bollard cap
  addCyl(M.steel, PX + -59.41, 0.7, PZ + 56.91, 0.55, 1.4, true, { kind: 'barrier_bollard_52' }); // bollard
  addCyl(M.neonGold, PX + -3.41, 1.45, PZ + 53.14, 0.58, 0.12, false, { kind: 'barrier_bollardcap_52' }); // bollard cap
  addCyl(M.steel, PX + 46.63, 0.7, PZ + 52.67, 0.55, 1.4, true, { kind: 'barrier_bollard_53' }); // bollard
  addCyl(M.neonGold, PX + -7.66, 1.45, PZ + 49.64, 0.58, 0.12, false, { kind: 'barrier_bollardcap_53' }); // bollard cap
  addCyl(M.steel, PX + 21.24, 0.7, PZ + 54.02, 0.55, 1.4, true, { kind: 'barrier_bollard_54' }); // bollard
  addCyl(M.neonGold, PX + -129.15, 1.45, PZ + 51.98, 0.58, 0.12, false, { kind: 'barrier_bollardcap_54' }); // bollard cap
  addCyl(M.steel, PX + -122.63, 0.7, PZ + 56.39, 0.55, 1.4, true, { kind: 'barrier_bollard_55' }); // bollard
  addCyl(M.neonGold, PX + -73.77, 1.45, PZ + 53.22, 0.58, 0.12, false, { kind: 'barrier_bollardcap_55' }); // bollard cap
  addCyl(M.steel, PX + -53.80, 0.7, PZ + 50.68, 0.55, 1.4, true, { kind: 'barrier_bollard_56' }); // bollard
  addCyl(M.neonGold, PX + 39.44, 1.45, PZ + 57.39, 0.58, 0.12, false, { kind: 'barrier_bollardcap_56' }); // bollard cap
  addCyl(M.steel, PX + -93.35, 0.7, PZ + 52.83, 0.55, 1.4, true, { kind: 'barrier_bollard_57' }); // bollard
  addCyl(M.neonGold, PX + 29.41, 1.45, PZ + 48.24, 0.58, 0.12, false, { kind: 'barrier_bollardcap_57' }); // bollard cap
  addCyl(M.steel, PX + 63.04, 0.7, PZ + 55.39, 0.55, 1.4, true, { kind: 'barrier_bollard_58' }); // bollard
  addCyl(M.neonGold, PX + -33.35, 1.45, PZ + 52.53, 0.58, 0.12, false, { kind: 'barrier_bollardcap_58' }); // bollard cap
  addCyl(M.steel, PX + -105.66, 0.7, PZ + 54.41, 0.55, 1.4, true, { kind: 'barrier_bollard_59' }); // bollard
  addCyl(M.neonGold, PX + -47.24, 1.45, PZ + 50.14, 0.58, 0.12, false, { kind: 'barrier_bollardcap_59' }); // bollard cap
  addCyl(M.steel, PX + 72.71, 0.7, PZ + 50.37, 0.55, 1.4, true, { kind: 'barrier_bollard_60' }); // bollard
  addCyl(M.neonGold, PX + 4.40, 1.45, PZ + 48.87, 0.58, 0.12, false, { kind: 'barrier_bollardcap_60' }); // bollard cap
  addCyl(M.steel, PX + 55.60, 0.7, PZ + 52.63, 0.55, 1.4, true, { kind: 'barrier_bollard_61' }); // bollard
  addCyl(M.neonGold, PX + -41.08, 1.45, PZ + 54.29, 0.58, 0.12, false, { kind: 'barrier_bollardcap_61' }); // bollard cap
  addCyl(M.steel, PX + -57.64, 0.7, PZ + 57.69, 0.55, 1.4, true, { kind: 'barrier_bollard_62' }); // bollard
  addCyl(M.neonGold, PX + -120.43, 1.45, PZ + 56.55, 0.58, 0.12, false, { kind: 'barrier_bollardcap_62' }); // bollard cap
  addCyl(M.steel, PX + 16.04, 0.7, PZ + 48.72, 0.55, 1.4, true, { kind: 'barrier_bollard_63' }); // bollard
  addCyl(M.neonGold, PX + -81.83, 1.45, PZ + 57.44, 0.58, 0.12, false, { kind: 'barrier_bollardcap_63' }); // bollard cap
  addCyl(M.steel, PX + -55.52, 0.7, PZ + 56.72, 0.55, 1.4, true, { kind: 'barrier_bollard_64' }); // bollard
  addCyl(M.neonGold, PX + -17.88, 1.45, PZ + 56.61, 0.58, 0.12, false, { kind: 'barrier_bollardcap_64' }); // bollard cap
  addCyl(M.steel, PX + -25.06, 0.7, PZ + 57.01, 0.55, 1.4, true, { kind: 'barrier_bollard_65' }); // bollard
  addCyl(M.neonGold, PX + -53.84, 1.45, PZ + 57.76, 0.58, 0.12, false, { kind: 'barrier_bollardcap_65' }); // bollard cap
  addCyl(M.steel, PX + 55.35, 0.7, PZ + 55.27, 0.55, 1.4, true, { kind: 'barrier_bollard_66' }); // bollard
  addCyl(M.neonGold, PX + 103.48, 1.45, PZ + 49.53, 0.58, 0.12, false, { kind: 'barrier_bollardcap_66' }); // bollard cap
  addCyl(M.steel, PX + -28.82, 0.7, PZ + 56.01, 0.55, 1.4, true, { kind: 'barrier_bollard_67' }); // bollard
  addCyl(M.neonGold, PX + -20.89, 1.45, PZ + 51.47, 0.58, 0.12, false, { kind: 'barrier_bollardcap_67' }); // bollard cap
  addCyl(M.steel, PX + 49.30, 0.7, PZ + 48.61, 0.55, 1.4, true, { kind: 'barrier_bollard_68' }); // bollard
  addCyl(M.neonGold, PX + -121.48, 1.45, PZ + 52.07, 0.58, 0.12, false, { kind: 'barrier_bollardcap_68' }); // bollard cap
  addCyl(M.steel, PX + 73.47, 0.7, PZ + 57.93, 0.55, 1.4, true, { kind: 'barrier_bollard_69' }); // bollard
  addCyl(M.neonGold, PX + -65.33, 1.45, PZ + 51.64, 0.58, 0.12, false, { kind: 'barrier_bollardcap_69' }); // bollard cap
  addCyl(M.steel, PX + -30.22, 0.7, PZ + 48.23, 0.55, 1.4, true, { kind: 'barrier_bollard_70' }); // bollard
  addCyl(M.neonGold, PX + -70.69, 1.45, PZ + 49.32, 0.58, 0.12, false, { kind: 'barrier_bollardcap_70' }); // bollard cap
  addCyl(M.steel, PX + 1.54, 0.7, PZ + 52.67, 0.55, 1.4, true, { kind: 'barrier_bollard_71' }); // bollard
  addCyl(M.neonGold, PX + 71.44, 1.45, PZ + 56.10, 0.58, 0.12, false, { kind: 'barrier_bollardcap_71' }); // bollard cap
  addCyl(M.steel, PX + 80.31, 0.7, PZ + 55.28, 0.55, 1.4, true, { kind: 'barrier_bollard_72' }); // bollard
  addCyl(M.neonGold, PX + -43.74, 1.45, PZ + 56.83, 0.58, 0.12, false, { kind: 'barrier_bollardcap_72' }); // bollard cap
  addCyl(M.steel, PX + -34.66, 0.7, PZ + 55.74, 0.55, 1.4, true, { kind: 'barrier_bollard_73' }); // bollard
  addCyl(M.neonGold, PX + -46.84, 1.45, PZ + 52.63, 0.58, 0.12, false, { kind: 'barrier_bollardcap_73' }); // bollard cap
  addCyl(M.steel, PX + -82.71, 0.7, PZ + 52.91, 0.55, 1.4, true, { kind: 'barrier_bollard_74' }); // bollard
  addCyl(M.neonGold, PX + -40.46, 1.45, PZ + 57.31, 0.58, 0.12, false, { kind: 'barrier_bollardcap_74' }); // bollard cap
  addCyl(M.steel, PX + -81.92, 0.7, PZ + 55.70, 0.55, 1.4, true, { kind: 'barrier_bollard_75' }); // bollard
  addCyl(M.neonGold, PX + -10.71, 1.45, PZ + 52.00, 0.58, 0.12, false, { kind: 'barrier_bollardcap_75' }); // bollard cap
  addCyl(M.steel, PX + -52.23, 0.7, PZ + 52.75, 0.55, 1.4, true, { kind: 'barrier_bollard_76' }); // bollard
  addCyl(M.neonGold, PX + -48.51, 1.45, PZ + 56.82, 0.58, 0.12, false, { kind: 'barrier_bollardcap_76' }); // bollard cap
  addCyl(M.steel, PX + -88.78, 0.7, PZ + 52.30, 0.55, 1.4, true, { kind: 'barrier_bollard_77' }); // bollard
  addCyl(M.neonGold, PX + 32.66, 1.45, PZ + 54.84, 0.58, 0.12, false, { kind: 'barrier_bollardcap_77' }); // bollard cap
  addCyl(M.steel, PX + 84.44, 0.7, PZ + 49.78, 0.55, 1.4, true, { kind: 'barrier_bollard_78' }); // bollard
  addCyl(M.neonGold, PX + -19.26, 1.45, PZ + 48.21, 0.58, 0.12, false, { kind: 'barrier_bollardcap_78' }); // bollard cap
  addCyl(M.steel, PX + 95.94, 0.7, PZ + 52.11, 0.55, 1.4, true, { kind: 'barrier_bollard_79' }); // bollard
  addCyl(M.neonGold, PX + 79.91, 1.45, PZ + 49.75, 0.58, 0.12, false, { kind: 'barrier_bollardcap_79' }); // bollard cap
  addBox(M.armorDeck, PX + -66.00, 1.6, PZ + 62, 8.0, 3.2, 1.2, 0, true, { kind: 'barrier_gate_0', vaultable: false }); // sliding gate leaf
  addBox(M.steel, PX + -70.00, 3.5, PZ + 62, 0.5, 4.2, 0.5, 0, false, { kind: 'barrier_gatepost_0' }); // gate post
  addBox(M.neonPink, PX + -66.00, 2.5, PZ + 62.7, 2.0, 0.4, 0.1, 0, false, { kind: 'barrier_gatesign_0' }); // gate signal
  addBox(M.armorDeck, PX + -54.00, 1.6, PZ + 62, 8.0, 3.2, 1.2, 0, true, { kind: 'barrier_gate_1', vaultable: false }); // sliding gate leaf
  addBox(M.steel, PX + -58.00, 3.5, PZ + 62, 0.5, 4.2, 0.5, 0, false, { kind: 'barrier_gatepost_1' }); // gate post
  addBox(M.neonPink, PX + -54.00, 2.5, PZ + 62.7, 2.0, 0.4, 0.1, 0, false, { kind: 'barrier_gatesign_1' }); // gate signal
  addBox(M.armorDeck, PX + -42.00, 1.6, PZ + 62, 8.0, 3.2, 1.2, 0, true, { kind: 'barrier_gate_2', vaultable: false }); // sliding gate leaf
  addBox(M.steel, PX + -46.00, 3.5, PZ + 62, 0.5, 4.2, 0.5, 0, false, { kind: 'barrier_gatepost_2' }); // gate post
  addBox(M.neonPink, PX + -42.00, 2.5, PZ + 62.7, 2.0, 0.4, 0.1, 0, false, { kind: 'barrier_gatesign_2' }); // gate signal
  addBox(M.armorDeck, PX + -30.00, 1.6, PZ + 62, 8.0, 3.2, 1.2, 0, true, { kind: 'barrier_gate_3', vaultable: false }); // sliding gate leaf
  addBox(M.steel, PX + -34.00, 3.5, PZ + 62, 0.5, 4.2, 0.5, 0, false, { kind: 'barrier_gatepost_3' }); // gate post
  addBox(M.neonPink, PX + -30.00, 2.5, PZ + 62.7, 2.0, 0.4, 0.1, 0, false, { kind: 'barrier_gatesign_3' }); // gate signal
  addBox(M.armorDeck, PX + -18.00, 1.6, PZ + 62, 8.0, 3.2, 1.2, 0, true, { kind: 'barrier_gate_4', vaultable: false }); // sliding gate leaf
  addBox(M.steel, PX + -22.00, 3.5, PZ + 62, 0.5, 4.2, 0.5, 0, false, { kind: 'barrier_gatepost_4' }); // gate post
  addBox(M.neonPink, PX + -18.00, 2.5, PZ + 62.7, 2.0, 0.4, 0.1, 0, false, { kind: 'barrier_gatesign_4' }); // gate signal
  addBox(M.armorDeck, PX + -6.00, 1.6, PZ + 62, 8.0, 3.2, 1.2, 0, true, { kind: 'barrier_gate_5', vaultable: false }); // sliding gate leaf
  addBox(M.steel, PX + -10.00, 3.5, PZ + 62, 0.5, 4.2, 0.5, 0, false, { kind: 'barrier_gatepost_5' }); // gate post
  addBox(M.neonPink, PX + -6.00, 2.5, PZ + 62.7, 2.0, 0.4, 0.1, 0, false, { kind: 'barrier_gatesign_5' }); // gate signal
  addBox(M.armorDeck, PX + 6.00, 1.6, PZ + 62, 8.0, 3.2, 1.2, 0, true, { kind: 'barrier_gate_6', vaultable: false }); // sliding gate leaf
  addBox(M.steel, PX + 2.00, 3.5, PZ + 62, 0.5, 4.2, 0.5, 0, false, { kind: 'barrier_gatepost_6' }); // gate post
  addBox(M.neonPink, PX + 6.00, 2.5, PZ + 62.7, 2.0, 0.4, 0.1, 0, false, { kind: 'barrier_gatesign_6' }); // gate signal
  addBox(M.armorDeck, PX + 18.00, 1.6, PZ + 62, 8.0, 3.2, 1.2, 0, true, { kind: 'barrier_gate_7', vaultable: false }); // sliding gate leaf
  addBox(M.steel, PX + 14.00, 3.5, PZ + 62, 0.5, 4.2, 0.5, 0, false, { kind: 'barrier_gatepost_7' }); // gate post
  addBox(M.neonPink, PX + 18.00, 2.5, PZ + 62.7, 2.0, 0.4, 0.1, 0, false, { kind: 'barrier_gatesign_7' }); // gate signal
  addBox(M.armorDeck, PX + 30.00, 1.6, PZ + 62, 8.0, 3.2, 1.2, 0, true, { kind: 'barrier_gate_8', vaultable: false }); // sliding gate leaf
  addBox(M.steel, PX + 26.00, 3.5, PZ + 62, 0.5, 4.2, 0.5, 0, false, { kind: 'barrier_gatepost_8' }); // gate post
  addBox(M.neonPink, PX + 30.00, 2.5, PZ + 62.7, 2.0, 0.4, 0.1, 0, false, { kind: 'barrier_gatesign_8' }); // gate signal
  addBox(M.armorDeck, PX + 42.00, 1.6, PZ + 62, 8.0, 3.2, 1.2, 0, true, { kind: 'barrier_gate_9', vaultable: false }); // sliding gate leaf
  addBox(M.steel, PX + 38.00, 3.5, PZ + 62, 0.5, 4.2, 0.5, 0, false, { kind: 'barrier_gatepost_9' }); // gate post
  addBox(M.neonPink, PX + 42.00, 2.5, PZ + 62.7, 2.0, 0.4, 0.1, 0, false, { kind: 'barrier_gatesign_9' }); // gate signal
  addBox(M.armorDeck, PX + 54.00, 1.6, PZ + 62, 8.0, 3.2, 1.2, 0, true, { kind: 'barrier_gate_10', vaultable: false }); // sliding gate leaf
  addBox(M.steel, PX + 50.00, 3.5, PZ + 62, 0.5, 4.2, 0.5, 0, false, { kind: 'barrier_gatepost_10' }); // gate post
  addBox(M.neonPink, PX + 54.00, 2.5, PZ + 62.7, 2.0, 0.4, 0.1, 0, false, { kind: 'barrier_gatesign_10' }); // gate signal
  addBox(M.armorDeck, PX + 66.00, 1.6, PZ + 62, 8.0, 3.2, 1.2, 0, true, { kind: 'barrier_gate_11', vaultable: false }); // sliding gate leaf
  addBox(M.steel, PX + 62.00, 3.5, PZ + 62, 0.5, 4.2, 0.5, 0, false, { kind: 'barrier_gatepost_11' }); // gate post
  addBox(M.neonPink, PX + 66.00, 2.5, PZ + 62.7, 2.0, 0.4, 0.1, 0, false, { kind: 'barrier_gatesign_11' }); // gate signal
  addCyl(M.steel, PX + 2.62, 1.8, PZ + 86.75, 0.18, 3.6, false, { kind: 'barrier_wirepost_0' }); // wire post
  addBox(M.signalHousing, PX + -74.12, 3.4, PZ + 87.98, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_0' }); // wire arm
  addCyl(M.steel, PX + -31.62, 1.8, PZ + 85.95, 0.18, 3.6, false, { kind: 'barrier_wirepost_1' }); // wire post
  addBox(M.signalHousing, PX + -0.19, 3.4, PZ + 88.26, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_1' }); // wire arm
  addCyl(M.steel, PX + -38.84, 1.8, PZ + 86.41, 0.18, 3.6, false, { kind: 'barrier_wirepost_2' }); // wire post
  addBox(M.signalHousing, PX + 89.46, 3.4, PZ + 86.81, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_2' }); // wire arm
  addCyl(M.steel, PX + -75.23, 1.8, PZ + 87.23, 0.18, 3.6, false, { kind: 'barrier_wirepost_3' }); // wire post
  addBox(M.signalHousing, PX + 3.91, 3.4, PZ + 85.53, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_3' }); // wire arm
  addCyl(M.steel, PX + 26.49, 1.8, PZ + 74.94, 0.18, 3.6, false, { kind: 'barrier_wirepost_4' }); // wire post
  addBox(M.signalHousing, PX + -76.57, 3.4, PZ + 83.14, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_4' }); // wire arm
  addCyl(M.steel, PX + -88.49, 1.8, PZ + 67.69, 0.18, 3.6, false, { kind: 'barrier_wirepost_5' }); // wire post
  addBox(M.signalHousing, PX + 102.03, 3.4, PZ + 75.15, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_5' }); // wire arm
  addCyl(M.steel, PX + -41.82, 1.8, PZ + 71.03, 0.18, 3.6, false, { kind: 'barrier_wirepost_6' }); // wire post
  addBox(M.signalHousing, PX + -51.46, 3.4, PZ + 71.09, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_6' }); // wire arm
  addCyl(M.steel, PX + -87.50, 1.8, PZ + 83.48, 0.18, 3.6, false, { kind: 'barrier_wirepost_7' }); // wire post
  addBox(M.signalHousing, PX + -88.01, 3.4, PZ + 66.57, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_7' }); // wire arm
  addCyl(M.steel, PX + -57.87, 1.8, PZ + 88.34, 0.18, 3.6, false, { kind: 'barrier_wirepost_8' }); // wire post
  addBox(M.signalHousing, PX + -23.27, 3.4, PZ + 68.54, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_8' }); // wire arm
  addCyl(M.steel, PX + 88.23, 1.8, PZ + 68.10, 0.18, 3.6, false, { kind: 'barrier_wirepost_9' }); // wire post
  addBox(M.signalHousing, PX + 59.72, 3.4, PZ + 80.05, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_9' }); // wire arm
  addCyl(M.steel, PX + -1.59, 1.8, PZ + 84.42, 0.18, 3.6, false, { kind: 'barrier_wirepost_10' }); // wire post
  addBox(M.signalHousing, PX + -86.27, 3.4, PZ + 73.28, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_10' }); // wire arm
  addCyl(M.steel, PX + 48.88, 1.8, PZ + 88.84, 0.18, 3.6, false, { kind: 'barrier_wirepost_11' }); // wire post
  addBox(M.signalHousing, PX + 85.28, 3.4, PZ + 72.37, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_11' }); // wire arm
  addCyl(M.steel, PX + -41.34, 1.8, PZ + 82.41, 0.18, 3.6, false, { kind: 'barrier_wirepost_12' }); // wire post
  addBox(M.signalHousing, PX + 81.91, 3.4, PZ + 80.57, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_12' }); // wire arm
  addCyl(M.steel, PX + -26.57, 1.8, PZ + 82.82, 0.18, 3.6, false, { kind: 'barrier_wirepost_13' }); // wire post
  addBox(M.signalHousing, PX + 0.28, 3.4, PZ + 89.59, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_13' }); // wire arm
  addCyl(M.steel, PX + -31.60, 1.8, PZ + 86.24, 0.18, 3.6, false, { kind: 'barrier_wirepost_14' }); // wire post
  addBox(M.signalHousing, PX + -20.73, 3.4, PZ + 79.03, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_14' }); // wire arm
  addCyl(M.steel, PX + 65.55, 1.8, PZ + 86.76, 0.18, 3.6, false, { kind: 'barrier_wirepost_15' }); // wire post
  addBox(M.signalHousing, PX + 8.86, 3.4, PZ + 82.14, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_15' }); // wire arm
  addCyl(M.steel, PX + 19.88, 1.8, PZ + 81.66, 0.18, 3.6, false, { kind: 'barrier_wirepost_16' }); // wire post
  addBox(M.signalHousing, PX + -109.78, 3.4, PZ + 87.05, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_16' }); // wire arm
  addCyl(M.steel, PX + 109.48, 1.8, PZ + 83.98, 0.18, 3.6, false, { kind: 'barrier_wirepost_17' }); // wire post
  addBox(M.signalHousing, PX + -32.73, 3.4, PZ + 83.62, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_17' }); // wire arm
  addCyl(M.steel, PX + 14.05, 1.8, PZ + 67.79, 0.18, 3.6, false, { kind: 'barrier_wirepost_18' }); // wire post
  addBox(M.signalHousing, PX + -56.24, 3.4, PZ + 78.78, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_18' }); // wire arm
  addCyl(M.steel, PX + 45.94, 1.8, PZ + 89.93, 0.18, 3.6, false, { kind: 'barrier_wirepost_19' }); // wire post
  addBox(M.signalHousing, PX + 108.69, 3.4, PZ + 66.67, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_19' }); // wire arm
  addCyl(M.steel, PX + 119.26, 1.8, PZ + 69.62, 0.18, 3.6, false, { kind: 'barrier_wirepost_20' }); // wire post
  addBox(M.signalHousing, PX + -10.22, 3.4, PZ + 70.54, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_20' }); // wire arm
  addCyl(M.steel, PX + -42.02, 1.8, PZ + 67.10, 0.18, 3.6, false, { kind: 'barrier_wirepost_21' }); // wire post
  addBox(M.signalHousing, PX + -96.79, 3.4, PZ + 86.76, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_21' }); // wire arm
  addCyl(M.steel, PX + 6.87, 1.8, PZ + 68.96, 0.18, 3.6, false, { kind: 'barrier_wirepost_22' }); // wire post
  addBox(M.signalHousing, PX + -97.70, 3.4, PZ + 66.21, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_22' }); // wire arm
  addCyl(M.steel, PX + -90.31, 1.8, PZ + 67.98, 0.18, 3.6, false, { kind: 'barrier_wirepost_23' }); // wire post
  addBox(M.signalHousing, PX + -111.23, 3.4, PZ + 71.75, 1.8, 0.3, 0.3, 0, false, { kind: 'barrier_wirearm_23' }); // wire arm
  // ===== MODULE E: radar dome + mast farm - dome, ribs, masts, dishes, beacons =====
  addBox(M.concrete, PX + 90, 4.0, PZ + 40, 26, 8.0, 26, 0, true, { kind: 'radar_plinth', vaultable: false });
  addSphere(M.marble, PX + 90, 14.5, PZ + 40, 22, 13, 22); // radar dome
  addCyl(M.steel, PX + 90, 8.6, PZ + 40, 23.5, 1.1, false, { kind: 'radar_domecollar' }); // dome collar
  addBox(M.steel, PX + 90 + 0.76, 15.2, PZ + 40 + -3.79, 0.5, 12.0, 0.5, 2.68558, false, { kind: 'radar_rib_0' }); // dome rib
  addBox(M.steel, PX + 90 + -0.31, 15.2, PZ + 40 + -8.02, 0.5, 12.0, 0.5, 2.34878, false, { kind: 'radar_rib_1' }); // dome rib
  addBox(M.steel, PX + 90 + -5.57, 15.2, PZ + 40 + -4.33, 0.5, 12.0, 0.5, 1.46200, false, { kind: 'radar_rib_2' }); // dome rib
  addBox(M.steel, PX + 90 + -4.09, 15.2, PZ + 40 + 2.39, 0.5, 12.0, 0.5, 2.88230, false, { kind: 'radar_rib_3' }); // dome rib
  addBox(M.steel, PX + 90 + 3.92, 15.2, PZ + 40 + 1.72, 0.5, 12.0, 0.5, 2.08289, false, { kind: 'radar_rib_4' }); // dome rib
  addBox(M.steel, PX + 90 + -6.50, 15.2, PZ + 40 + 8.17, 0.5, 12.0, 0.5, 0.11261, false, { kind: 'radar_rib_5' }); // dome rib
  addBox(M.steel, PX + 90 + 7.46, 15.2, PZ + 40 + 1.67, 0.5, 12.0, 0.5, 1.20882, false, { kind: 'radar_rib_6' }); // dome rib
  addBox(M.steel, PX + 90 + -6.97, 15.2, PZ + 40 + -6.63, 0.5, 12.0, 0.5, 1.73713, false, { kind: 'radar_rib_7' }); // dome rib
  addBox(M.steel, PX + 90 + 2.88, 15.2, PZ + 40 + 4.59, 0.5, 12.0, 0.5, 1.62661, false, { kind: 'radar_rib_8' }); // dome rib
  addBox(M.steel, PX + 90 + 8.20, 15.2, PZ + 40 + -0.61, 0.5, 12.0, 0.5, 0.14961, false, { kind: 'radar_rib_9' }); // dome rib
  addBox(M.steel, PX + 90 + 7.06, 15.2, PZ + 40 + 5.75, 0.5, 12.0, 0.5, 1.53001, false, { kind: 'radar_rib_10' }); // dome rib
  addBox(M.steel, PX + 90 + 7.90, 15.2, PZ + 40 + 2.95, 0.5, 12.0, 0.5, 0.39495, false, { kind: 'radar_rib_11' }); // dome rib
  addBox(M.steel, PX + 90 + 0.16, 15.2, PZ + 40 + 3.02, 0.5, 12.0, 0.5, 2.66717, false, { kind: 'radar_rib_12' }); // dome rib
  addBox(M.steel, PX + 90 + 1.72, 15.2, PZ + 40 + 7.01, 0.5, 12.0, 0.5, 2.73797, false, { kind: 'radar_rib_13' }); // dome rib
  addBox(M.steel, PX + 90 + -6.80, 15.2, PZ + 40 + 5.08, 0.5, 12.0, 0.5, 0.49353, false, { kind: 'radar_rib_14' }); // dome rib
  addBox(M.steel, PX + 90 + 1.10, 15.2, PZ + 40 + -1.47, 0.5, 12.0, 0.5, 2.84886, false, { kind: 'radar_rib_15' }); // dome rib
  addBox(M.steel, PX + 118 + 1.71, 8.82, PZ + 40 + -6.33, 1.2, 22.43, 1.2, 0, true, { kind: 'mast_0', vaultable: false }); // mast 0
  addCyl(M.neonPink, PX + 118 + -10.39, 29.60, PZ + 40 + 12.21, 0.5, 0.5, false, { kind: 'mast_tip_0' }); // mast tip light
  addBox(M.signalHousing, PX + 118 + -9.65, 19.08, PZ + 40 + -2.26, 2.6, 0.3, 0.3, 0.81685, false, { kind: 'mast_crossarm_0' }); // crossarm
  addBox(M.concrete, PX + 118 + 14.98, 0.6, PZ + 40 + -15.98, 3.0, 1.2, 3.0, 0, false, { kind: 'mast_footing_0' }); // footing
  addBox(M.steel, PX + 118 + 0.23, 13.00, PZ + 40 + 13.21, 1.2, 27.56, 1.2, 0, true, { kind: 'mast_1', vaultable: false }); // mast 1
  addCyl(M.neonPink, PX + 118 + -8.55, 25.47, PZ + 40 + 11.15, 0.5, 0.5, false, { kind: 'mast_tip_1' }); // mast tip light
  addBox(M.signalHousing, PX + 118 + 11.20, 23.47, PZ + 40 + -7.46, 2.6, 0.3, 0.3, 0.77041, false, { kind: 'mast_crossarm_1' }); // crossarm
  addBox(M.concrete, PX + 118 + -13.52, 0.6, PZ + 40 + 0.84, 3.0, 1.2, 3.0, 0, false, { kind: 'mast_footing_1' }); // footing
  addBox(M.steel, PX + 118 + -0.73, 8.12, PZ + 40 + 4.54, 1.2, 25.89, 1.2, 0, true, { kind: 'mast_2', vaultable: false }); // mast 2
  addCyl(M.neonPink, PX + 118 + -10.86, 31.45, PZ + 40 + 14.06, 0.5, 0.5, false, { kind: 'mast_tip_2' }); // mast tip light
  addBox(M.signalHousing, PX + 118 + 0.87, 27.08, PZ + 40 + -13.39, 2.6, 0.3, 0.3, 0.60348, false, { kind: 'mast_crossarm_2' }); // crossarm
  addBox(M.concrete, PX + 118 + 14.26, 0.6, PZ + 40 + -8.65, 3.0, 1.2, 3.0, 0, false, { kind: 'mast_footing_2' }); // footing
  addBox(M.steel, PX + 118 + 12.04, 12.64, PZ + 40 + -11.15, 1.2, 18.44, 1.2, 0, true, { kind: 'mast_3', vaultable: false }); // mast 3
  addCyl(M.neonPink, PX + 118 + 3.24, 43.10, PZ + 40 + 2.09, 0.5, 0.5, false, { kind: 'mast_tip_3' }); // mast tip light
  addBox(M.signalHousing, PX + 118 + -4.35, 21.82, PZ + 40 + -4.62, 2.6, 0.3, 0.3, 1.71347, false, { kind: 'mast_crossarm_3' }); // crossarm
  addBox(M.concrete, PX + 118 + -4.85, 0.6, PZ + 40 + 1.91, 3.0, 1.2, 3.0, 0, false, { kind: 'mast_footing_3' }); // footing
  addBox(M.steel, PX + 118 + -14.68, 9.91, PZ + 40 + -15.25, 1.2, 17.88, 1.2, 0, true, { kind: 'mast_4', vaultable: false }); // mast 4
  addCyl(M.neonPink, PX + 118 + -6.02, 25.23, PZ + 40 + -10.81, 0.5, 0.5, false, { kind: 'mast_tip_4' }); // mast tip light
  addBox(M.signalHousing, PX + 118 + 4.10, 16.69, PZ + 40 + 2.61, 2.6, 0.3, 0.3, 0.74569, false, { kind: 'mast_crossarm_4' }); // crossarm
  addBox(M.concrete, PX + 118 + -14.97, 0.6, PZ + 40 + 1.85, 3.0, 1.2, 3.0, 0, false, { kind: 'mast_footing_4' }); // footing
  addBox(M.steel, PX + 118 + 3.39, 13.31, PZ + 40 + -5.76, 1.2, 21.56, 1.2, 0, true, { kind: 'mast_5', vaultable: false }); // mast 5
  addCyl(M.neonPink, PX + 118 + 8.66, 43.05, PZ + 40 + 8.54, 0.5, 0.5, false, { kind: 'mast_tip_5' }); // mast tip light
  addBox(M.signalHousing, PX + 118 + -10.86, 17.08, PZ + 40 + -13.51, 2.6, 0.3, 0.3, 1.33347, false, { kind: 'mast_crossarm_5' }); // crossarm
  addBox(M.concrete, PX + 118 + -8.99, 0.6, PZ + 40 + -1.24, 3.0, 1.2, 3.0, 0, false, { kind: 'mast_footing_5' }); // footing
  addBox(M.steel, PX + 118 + -0.19, 11.81, PZ + 40 + 2.47, 1.2, 17.16, 1.2, 0, true, { kind: 'mast_6', vaultable: false }); // mast 6
  addCyl(M.neonPink, PX + 118 + -6.81, 33.42, PZ + 40 + 12.50, 0.5, 0.5, false, { kind: 'mast_tip_6' }); // mast tip light
  addBox(M.signalHousing, PX + 118 + 7.44, 19.75, PZ + 40 + 12.80, 2.6, 0.3, 0.3, 1.70759, false, { kind: 'mast_crossarm_6' }); // crossarm
  addBox(M.concrete, PX + 118 + -10.36, 0.6, PZ + 40 + 12.45, 3.0, 1.2, 3.0, 0, false, { kind: 'mast_footing_6' }); // footing
  addBox(M.steel, PX + 118 + -3.33, 11.40, PZ + 40 + 2.83, 1.2, 21.73, 1.2, 0, true, { kind: 'mast_7', vaultable: false }); // mast 7
  addCyl(M.neonPink, PX + 118 + 15.49, 42.98, PZ + 40 + -1.22, 0.5, 0.5, false, { kind: 'mast_tip_7' }); // mast tip light
  addBox(M.signalHousing, PX + 118 + 5.36, 20.83, PZ + 40 + 12.25, 2.6, 0.3, 0.3, 1.11984, false, { kind: 'mast_crossarm_7' }); // crossarm
  addBox(M.concrete, PX + 118 + -3.78, 0.6, PZ + 40 + -15.00, 3.0, 1.2, 3.0, 0, false, { kind: 'mast_footing_7' }); // footing
  addBox(M.steel, PX + 118 + 12.67, 12.06, PZ + 40 + 5.55, 1.2, 18.32, 1.2, 0, true, { kind: 'mast_8', vaultable: false }); // mast 8
  addCyl(M.neonPink, PX + 118 + 14.00, 36.81, PZ + 40 + 9.20, 0.5, 0.5, false, { kind: 'mast_tip_8' }); // mast tip light
  addBox(M.signalHousing, PX + 118 + 1.63, 19.42, PZ + 40 + 11.42, 2.6, 0.3, 0.3, 1.60428, false, { kind: 'mast_crossarm_8' }); // crossarm
  addBox(M.concrete, PX + 118 + 3.55, 0.6, PZ + 40 + 8.56, 3.0, 1.2, 3.0, 0, false, { kind: 'mast_footing_8' }); // footing
  addBox(M.steel, PX + 118 + 0.40, 8.24, PZ + 40 + 11.22, 1.2, 23.17, 1.2, 0, true, { kind: 'mast_9', vaultable: false }); // mast 9
  addCyl(M.neonPink, PX + 118 + -13.98, 38.64, PZ + 40 + -11.49, 0.5, 0.5, false, { kind: 'mast_tip_9' }); // mast tip light
  addBox(M.signalHousing, PX + 118 + -8.16, 18.40, PZ + 40 + -7.83, 2.6, 0.3, 0.3, 1.91682, false, { kind: 'mast_crossarm_9' }); // crossarm
  addBox(M.concrete, PX + 118 + -0.16, 0.6, PZ + 40 + 14.97, 3.0, 1.2, 3.0, 0, false, { kind: 'mast_footing_9' }); // footing
  addCyl(M.marbleDark, PX + 99.26, 3.2, PZ + 66.25, 2.4, 6.4, true, { kind: 'dish_pedestal_0' }); // dish pedestal
  addSphere(M.marble, PX + 80.39, 7.4, PZ + 64.38, 5.2, 5.2, 1.2); // dish face 0
  addBox(M.steel, PX + 88.28, 5.2, PZ + 53.58, 0.4, 3.4, 0.4, 1.62939, false, { kind: 'dish_strut_0' }); // dish strut
  addCyl(M.marbleDark, PX + 113.22, 3.2, PZ + 38.82, 2.4, 6.4, true, { kind: 'dish_pedestal_1' }); // dish pedestal
  addSphere(M.marble, PX + 97.22, 7.4, PZ + 16.28, 5.2, 5.2, 1.2); // dish face 1
  addBox(M.steel, PX + 102.40, 5.2, PZ + 32.43, 0.4, 3.4, 0.4, 1.23397, false, { kind: 'dish_strut_1' }); // dish strut
  addCyl(M.marbleDark, PX + 114.29, 3.2, PZ + 43.20, 2.4, 6.4, true, { kind: 'dish_pedestal_2' }); // dish pedestal
  addSphere(M.marble, PX + 86.42, 7.4, PZ + 59.12, 5.2, 5.2, 1.2); // dish face 2
  addBox(M.steel, PX + 99.31, 5.2, PZ + 37.03, 0.4, 3.4, 0.4, 0.28597, false, { kind: 'dish_strut_2' }); // dish strut
  addCyl(M.marbleDark, PX + 119.80, 3.2, PZ + 28.12, 2.4, 6.4, true, { kind: 'dish_pedestal_3' }); // dish pedestal
  addSphere(M.marble, PX + 118.87, 7.4, PZ + 50.91, 5.2, 5.2, 1.2); // dish face 3
  addBox(M.steel, PX + 61.66, 5.2, PZ + 35.67, 0.4, 3.4, 0.4, 0.16662, false, { kind: 'dish_strut_3' }); // dish strut
  addCyl(M.marbleDark, PX + 92.12, 3.2, PZ + 25.37, 2.4, 6.4, true, { kind: 'dish_pedestal_4' }); // dish pedestal
  addSphere(M.marble, PX + 105.33, 7.4, PZ + 41.51, 5.2, 5.2, 1.2); // dish face 4
  addBox(M.steel, PX + 102.06, 5.2, PZ + 44.16, 0.4, 3.4, 0.4, 2.05756, false, { kind: 'dish_strut_4' }); // dish strut
  addCyl(M.marbleDark, PX + 116.34, 3.2, PZ + 13.04, 2.4, 6.4, true, { kind: 'dish_pedestal_5' }); // dish pedestal
  addSphere(M.marble, PX + 65.09, 7.4, PZ + 18.50, 5.2, 5.2, 1.2); // dish face 5
  addBox(M.steel, PX + 92.88, 5.2, PZ + 11.34, 0.4, 3.4, 0.4, 0.64942, false, { kind: 'dish_strut_5' }); // dish strut
  addCyl(M.marbleDark, PX + 75.27, 3.2, PZ + 51.76, 2.4, 6.4, true, { kind: 'dish_pedestal_6' }); // dish pedestal
  addSphere(M.marble, PX + 90.45, 7.4, PZ + 61.99, 5.2, 5.2, 1.2); // dish face 6
  addBox(M.steel, PX + 81.08, 5.2, PZ + 65.07, 0.4, 3.4, 0.4, 1.69075, false, { kind: 'dish_strut_6' }); // dish strut
  addCyl(M.marbleDark, PX + 115.75, 3.2, PZ + 44.49, 2.4, 6.4, true, { kind: 'dish_pedestal_7' }); // dish pedestal
  addSphere(M.marble, PX + 73.67, 7.4, PZ + 16.66, 5.2, 5.2, 1.2); // dish face 7
  addBox(M.steel, PX + 69.55, 5.2, PZ + 42.31, 0.4, 3.4, 0.4, 0.41108, false, { kind: 'dish_strut_7' }); // dish strut
  beacons.push(addSphere(M.lampGlow, PX + 81.22, 27.41, PZ + 36.84, 1.4, 1.4, 1.4)); // aviation beacon 0
  beacons.push(addSphere(M.lampGlow, PX + 127.04, 38.19, PZ + 27.75, 1.4, 1.4, 1.4)); // aviation beacon 1
  beacons.push(addSphere(M.lampGlow, PX + 97.32, 36.81, PZ + 58.91, 1.4, 1.4, 1.4)); // aviation beacon 2
  beacons.push(addSphere(M.lampGlow, PX + 83.48, 39.91, PZ + 21.57, 1.4, 1.4, 1.4)); // aviation beacon 3
  beacons.push(addSphere(M.lampGlow, PX + 110.44, 26.27, PZ + 55.45, 1.4, 1.4, 1.4)); // aviation beacon 4
  beacons.push(addSphere(M.lampGlow, PX + 82.32, 20.16, PZ + 30.60, 1.4, 1.4, 1.4)); // aviation beacon 5
  // ===== MODULE F: gate houses - booths, canopies, turnstiles, signage =====
  // ---- gate house G0 at PX-140 ----
  addBox(M.concrete, PX + -140, 2.0, PZ + 58, 10, 4.0, 8, 0, true, { kind: 'gatehouse_booth_0', vaultable: false });
  addBox(M.glassDark, PX + -140, 2.6, PZ + 58, 10.2, 1.8, 8.2, 0, false, { kind: 'gatehouse_glass_0' }); // booth glazing
  addBox(M.marbleDark, PX + -140, 4.3, PZ + 58, 11, 0.6, 9, 0, false, { kind: 'gatehouse_roof_0' }); // roof slab
  addBox(M.steel, PX + -140, 5.2, PZ + 58, 11.2, 0.25, 9.2, 0, false, { kind: 'gatehouse_fascia_0' }); // fascia trim
  addBox(M.neonCyan, PX + -140, 4.6, PZ + 62.6, 6.0, 0.9, 0.2, 0, false, { kind: 'gatehouse_sign_0' }); // gate sign backplate
  addBox(M.steel, PX + -140, 5.15, PZ + 62.6, 6.3, 0.15, 0.22, 0, false, { kind: 'gatehouse_signframe_0' }); // sign frame
  addBox(M.steel, PX + -140 + -0.35, 2.6, PZ + 61.47, 0.4, 5.2, 0.4, 0, false, { kind: 'gatehouse_canopypost_0_0' }); // canopy post
  addBox(M.glassDark, PX + -140 + 3.05, 1.6, PZ + 56.19, 1.4, 1.1, 0.15, 0, false, { kind: 'gatehouse_mullion_0_0' }); // window mullion
  addBox(M.steel, PX + -140 + 4.97, 2.6, PZ + 51.85, 0.4, 5.2, 0.4, 0, false, { kind: 'gatehouse_canopypost_0_1' }); // canopy post
  addBox(M.glassDark, PX + -140 + -0.81, 1.6, PZ + 60.54, 1.4, 1.1, 0.15, 0, false, { kind: 'gatehouse_mullion_0_1' }); // window mullion
  addBox(M.steel, PX + -140 + 6.06, 2.6, PZ + 54.91, 0.4, 5.2, 0.4, 0, false, { kind: 'gatehouse_canopypost_0_2' }); // canopy post
  addBox(M.glassDark, PX + -140 + 0.74, 1.6, PZ + 55.45, 1.4, 1.1, 0.15, 0, false, { kind: 'gatehouse_mullion_0_2' }); // window mullion
  addBox(M.steel, PX + -140 + 6.78, 2.6, PZ + 50.65, 0.4, 5.2, 0.4, 0, false, { kind: 'gatehouse_canopypost_0_3' }); // canopy post
  addBox(M.glassDark, PX + -140 + 2.92, 1.6, PZ + 54.19, 1.4, 1.1, 0.15, 0, false, { kind: 'gatehouse_mullion_0_3' }); // window mullion
  addBox(M.armorDeck, PX + -140 + 2.80, 0.7, PZ + 66, 0.5, 1.4, 3.4, 0, true, { kind: 'gatehouse_turnstile_0_0' }); // turnstile
  addCyl(M.steel, PX + -140 + 4.06, 0.9, PZ + 66, 0.3, 1.8, false, { kind: 'gatehouse_stilepost_0_0' });
  addBox(M.armorDeck, PX + -140 + -5.52, 0.7, PZ + 66, 0.5, 1.4, 3.4, 0, true, { kind: 'gatehouse_turnstile_0_1' }); // turnstile
  addCyl(M.steel, PX + -140 + 2.55, 0.9, PZ + 66, 0.3, 1.8, false, { kind: 'gatehouse_stilepost_0_1' });
  addBox(M.armorDeck, PX + -140 + 4.27, 0.7, PZ + 66, 0.5, 1.4, 3.4, 0, true, { kind: 'gatehouse_turnstile_0_2' }); // turnstile
  addCyl(M.steel, PX + -140 + 5.88, 0.9, PZ + 66, 0.3, 1.8, false, { kind: 'gatehouse_stilepost_0_2' });
  // ---- gate house G1 at PX-60 ----
  addBox(M.concrete, PX + -60, 2.0, PZ + 58, 10, 4.0, 8, 0, true, { kind: 'gatehouse_booth_1', vaultable: false });
  addBox(M.glassDark, PX + -60, 2.6, PZ + 58, 10.2, 1.8, 8.2, 0, false, { kind: 'gatehouse_glass_1' }); // booth glazing
  addBox(M.marbleDark, PX + -60, 4.3, PZ + 58, 11, 0.6, 9, 0, false, { kind: 'gatehouse_roof_1' }); // roof slab
  addBox(M.steel, PX + -60, 5.2, PZ + 58, 11.2, 0.25, 9.2, 0, false, { kind: 'gatehouse_fascia_1' }); // fascia trim
  addBox(M.neonCyan, PX + -60, 4.6, PZ + 62.6, 6.0, 0.9, 0.2, 0, false, { kind: 'gatehouse_sign_1' }); // gate sign backplate
  addBox(M.steel, PX + -60, 5.15, PZ + 62.6, 6.3, 0.15, 0.22, 0, false, { kind: 'gatehouse_signframe_1' }); // sign frame
  addBox(M.steel, PX + -60 + -0.26, 2.6, PZ + 63.79, 0.4, 5.2, 0.4, 0, false, { kind: 'gatehouse_canopypost_1_0' }); // canopy post
  addBox(M.glassDark, PX + -60 + -0.14, 1.6, PZ + 58.78, 1.4, 1.1, 0.15, 0, false, { kind: 'gatehouse_mullion_1_0' }); // window mullion
  addBox(M.steel, PX + -60 + 6.02, 2.6, PZ + 56.37, 0.4, 5.2, 0.4, 0, false, { kind: 'gatehouse_canopypost_1_1' }); // canopy post
  addBox(M.glassDark, PX + -60 + -2.70, 1.6, PZ + 57.98, 1.4, 1.1, 0.15, 0, false, { kind: 'gatehouse_mullion_1_1' }); // window mullion
  addBox(M.steel, PX + -60 + 4.11, 2.6, PZ + 61.40, 0.4, 5.2, 0.4, 0, false, { kind: 'gatehouse_canopypost_1_2' }); // canopy post
  addBox(M.glassDark, PX + -60 + -1.95, 1.6, PZ + 59.99, 1.4, 1.1, 0.15, 0, false, { kind: 'gatehouse_mullion_1_2' }); // window mullion
  addBox(M.steel, PX + -60 + -1.90, 2.6, PZ + 59.23, 0.4, 5.2, 0.4, 0, false, { kind: 'gatehouse_canopypost_1_3' }); // canopy post
  addBox(M.glassDark, PX + -60 + -3.05, 1.6, PZ + 56.65, 1.4, 1.1, 0.15, 0, false, { kind: 'gatehouse_mullion_1_3' }); // window mullion
  addBox(M.armorDeck, PX + -60 + -4.67, 0.7, PZ + 66, 0.5, 1.4, 3.4, 0, true, { kind: 'gatehouse_turnstile_1_0' }); // turnstile
  addCyl(M.steel, PX + -60 + -4.68, 0.9, PZ + 66, 0.3, 1.8, false, { kind: 'gatehouse_stilepost_1_0' });
  addBox(M.armorDeck, PX + -60 + 5.69, 0.7, PZ + 66, 0.5, 1.4, 3.4, 0, true, { kind: 'gatehouse_turnstile_1_1' }); // turnstile
  addCyl(M.steel, PX + -60 + 1.35, 0.9, PZ + 66, 0.3, 1.8, false, { kind: 'gatehouse_stilepost_1_1' });
  addBox(M.armorDeck, PX + -60 + -3.49, 0.7, PZ + 66, 0.5, 1.4, 3.4, 0, true, { kind: 'gatehouse_turnstile_1_2' }); // turnstile
  addCyl(M.steel, PX + -60 + 4.03, 0.9, PZ + 66, 0.3, 1.8, false, { kind: 'gatehouse_stilepost_1_2' });
  // ---- gate house G2 at PX+40 ----
  addBox(M.concrete, PX + 40, 2.0, PZ + 58, 10, 4.0, 8, 0, true, { kind: 'gatehouse_booth_2', vaultable: false });
  addBox(M.glassDark, PX + 40, 2.6, PZ + 58, 10.2, 1.8, 8.2, 0, false, { kind: 'gatehouse_glass_2' }); // booth glazing
  addBox(M.marbleDark, PX + 40, 4.3, PZ + 58, 11, 0.6, 9, 0, false, { kind: 'gatehouse_roof_2' }); // roof slab
  addBox(M.steel, PX + 40, 5.2, PZ + 58, 11.2, 0.25, 9.2, 0, false, { kind: 'gatehouse_fascia_2' }); // fascia trim
  addBox(M.neonCyan, PX + 40, 4.6, PZ + 62.6, 6.0, 0.9, 0.2, 0, false, { kind: 'gatehouse_sign_2' }); // gate sign backplate
  addBox(M.steel, PX + 40, 5.15, PZ + 62.6, 6.3, 0.15, 0.22, 0, false, { kind: 'gatehouse_signframe_2' }); // sign frame
  addBox(M.steel, PX + 40 + 1.18, 2.6, PZ + 54.86, 0.4, 5.2, 0.4, 0, false, { kind: 'gatehouse_canopypost_2_0' }); // canopy post
  addBox(M.glassDark, PX + 40 + 0.74, 1.6, PZ + 55.56, 1.4, 1.1, 0.15, 0, false, { kind: 'gatehouse_mullion_2_0' }); // window mullion
  addBox(M.steel, PX + 40 + -6.84, 2.6, PZ + 50.10, 0.4, 5.2, 0.4, 0, false, { kind: 'gatehouse_canopypost_2_1' }); // canopy post
  addBox(M.glassDark, PX + 40 + 0.27, 1.6, PZ + 61.93, 1.4, 1.1, 0.15, 0, false, { kind: 'gatehouse_mullion_2_1' }); // window mullion
  addBox(M.steel, PX + 40 + 7.58, 2.6, PZ + 57.62, 0.4, 5.2, 0.4, 0, false, { kind: 'gatehouse_canopypost_2_2' }); // canopy post
  addBox(M.glassDark, PX + 40 + -2.58, 1.6, PZ + 57.59, 1.4, 1.1, 0.15, 0, false, { kind: 'gatehouse_mullion_2_2' }); // window mullion
  addBox(M.steel, PX + 40 + 6.52, 2.6, PZ + 62.65, 0.4, 5.2, 0.4, 0, false, { kind: 'gatehouse_canopypost_2_3' }); // canopy post
  addBox(M.glassDark, PX + 40 + -0.83, 1.6, PZ + 57.75, 1.4, 1.1, 0.15, 0, false, { kind: 'gatehouse_mullion_2_3' }); // window mullion
  addBox(M.armorDeck, PX + 40 + 2.31, 0.7, PZ + 66, 0.5, 1.4, 3.4, 0, true, { kind: 'gatehouse_turnstile_2_0' }); // turnstile
  addCyl(M.steel, PX + 40 + -5.65, 0.9, PZ + 66, 0.3, 1.8, false, { kind: 'gatehouse_stilepost_2_0' });
  addBox(M.armorDeck, PX + 40 + 3.11, 0.7, PZ + 66, 0.5, 1.4, 3.4, 0, true, { kind: 'gatehouse_turnstile_2_1' }); // turnstile
  addCyl(M.steel, PX + 40 + 3.55, 0.9, PZ + 66, 0.3, 1.8, false, { kind: 'gatehouse_stilepost_2_1' });
  addBox(M.armorDeck, PX + 40 + -3.35, 0.7, PZ + 66, 0.5, 1.4, 3.4, 0, true, { kind: 'gatehouse_turnstile_2_2' }); // turnstile
  addCyl(M.steel, PX + 40 + -1.69, 0.9, PZ + 66, 0.3, 1.8, false, { kind: 'gatehouse_stilepost_2_2' });
  // ---- gate house G3 at PX+120 ----
  addBox(M.concrete, PX + 120, 2.0, PZ + 58, 10, 4.0, 8, 0, true, { kind: 'gatehouse_booth_3', vaultable: false });
  addBox(M.glassDark, PX + 120, 2.6, PZ + 58, 10.2, 1.8, 8.2, 0, false, { kind: 'gatehouse_glass_3' }); // booth glazing
  addBox(M.marbleDark, PX + 120, 4.3, PZ + 58, 11, 0.6, 9, 0, false, { kind: 'gatehouse_roof_3' }); // roof slab
  addBox(M.steel, PX + 120, 5.2, PZ + 58, 11.2, 0.25, 9.2, 0, false, { kind: 'gatehouse_fascia_3' }); // fascia trim
  addBox(M.neonCyan, PX + 120, 4.6, PZ + 62.6, 6.0, 0.9, 0.2, 0, false, { kind: 'gatehouse_sign_3' }); // gate sign backplate
  addBox(M.steel, PX + 120, 5.15, PZ + 62.6, 6.3, 0.15, 0.22, 0, false, { kind: 'gatehouse_signframe_3' }); // sign frame
  addBox(M.steel, PX + 120 + -2.43, 2.6, PZ + 59.61, 0.4, 5.2, 0.4, 0, false, { kind: 'gatehouse_canopypost_3_0' }); // canopy post
  addBox(M.glassDark, PX + 120 + 1.57, 1.6, PZ + 60.69, 1.4, 1.1, 0.15, 0, false, { kind: 'gatehouse_mullion_3_0' }); // window mullion
  addBox(M.steel, PX + 120 + 3.19, 2.6, PZ + 59.03, 0.4, 5.2, 0.4, 0, false, { kind: 'gatehouse_canopypost_3_1' }); // canopy post
  addBox(M.glassDark, PX + 120 + 3.63, 1.6, PZ + 56.22, 1.4, 1.1, 0.15, 0, false, { kind: 'gatehouse_mullion_3_1' }); // window mullion
  addBox(M.steel, PX + 120 + -6.53, 2.6, PZ + 51.47, 0.4, 5.2, 0.4, 0, false, { kind: 'gatehouse_canopypost_3_2' }); // canopy post
  addBox(M.glassDark, PX + 120 + 3.39, 1.6, PZ + 58.58, 1.4, 1.1, 0.15, 0, false, { kind: 'gatehouse_mullion_3_2' }); // window mullion
  addBox(M.steel, PX + 120 + 2.80, 2.6, PZ + 54.28, 0.4, 5.2, 0.4, 0, false, { kind: 'gatehouse_canopypost_3_3' }); // canopy post
  addBox(M.glassDark, PX + 120 + 3.69, 1.6, PZ + 57.73, 1.4, 1.1, 0.15, 0, false, { kind: 'gatehouse_mullion_3_3' }); // window mullion
  addBox(M.armorDeck, PX + 120 + 4.40, 0.7, PZ + 66, 0.5, 1.4, 3.4, 0, true, { kind: 'gatehouse_turnstile_3_0' }); // turnstile
  addCyl(M.steel, PX + 120 + 1.75, 0.9, PZ + 66, 0.3, 1.8, false, { kind: 'gatehouse_stilepost_3_0' });
  addBox(M.armorDeck, PX + 120 + 0.15, 0.7, PZ + 66, 0.5, 1.4, 3.4, 0, true, { kind: 'gatehouse_turnstile_3_1' }); // turnstile
  addCyl(M.steel, PX + 120 + -5.18, 0.9, PZ + 66, 0.3, 1.8, false, { kind: 'gatehouse_stilepost_3_1' });
  addBox(M.armorDeck, PX + 120 + -1.10, 0.7, PZ + 66, 0.5, 1.4, 3.4, 0, true, { kind: 'gatehouse_turnstile_3_2' }); // turnstile
  addCyl(M.steel, PX + 120 + 4.82, 0.9, PZ + 66, 0.3, 1.8, false, { kind: 'gatehouse_stilepost_3_2' });
  // ===== MODULE G: flag court - poles, bases, plaques, lighting =====
  addSurfaceBox(PX - 90, 0.26, PZ - 60, 60, 0.4, 30, 0, { kind: 'flagcourt' });
  addBox(M.capitolPlaza, PX - 90, 0.08, PZ - 60, 60, 0.25, 30, 0, false, { kind: 'flagcourt_deck' });
  addCyl(M.marbleDark, PX - 112 + 0.0, 0.6, PZ - 60, 2.6, 1.2, false, { kind: 'flag_base_0' }); // flag base
  addCyl(M.steel, PX - 112 + 0.0, 7.0, PZ - 60, 0.4, 13.0, false, { kind: 'flag_pole_0' }); // flag pole
  addSphere(M.neonGold, PX - 112 + 0.0, 13.8, PZ - 60, 0.7, 0.7, 0.7); // pole finial 0
  addBox(M.winCyan, PX - 112 + 0.0, 11.4, PZ - 60, 2.6, 1.7, 0.12, 0, false, { kind: 'flag_cloth_0' }); // flag cloth
  addBox(M.marble, PX - 112 + 0.0, 1.35, PZ - 58.2, 1.8, 0.5, 0.15, 0, false, { kind: 'flag_plaque_0' }); // plaque
  addBox(M.steel, PX - 112 + 0.0, 1.7, PZ - 58.2, 2.0, 0.12, 0.18, 0, false, { kind: 'flag_plaqueframe_0' }); // plaque frame
  addCyl(M.marbleDark, PX - 112 + 5.5, 0.6, PZ - 60, 2.6, 1.2, false, { kind: 'flag_base_1' }); // flag base
  addCyl(M.steel, PX - 112 + 5.5, 7.0, PZ - 60, 0.4, 13.0, false, { kind: 'flag_pole_1' }); // flag pole
  addSphere(M.neonGold, PX - 112 + 5.5, 13.8, PZ - 60, 0.7, 0.7, 0.7); // pole finial 1
  addBox(M.winCyan, PX - 112 + 5.5, 11.4, PZ - 60, 2.6, 1.7, 0.12, 0, false, { kind: 'flag_cloth_1' }); // flag cloth
  addBox(M.marble, PX - 112 + 5.5, 1.35, PZ - 58.2, 1.8, 0.5, 0.15, 0, false, { kind: 'flag_plaque_1' }); // plaque
  addBox(M.steel, PX - 112 + 5.5, 1.7, PZ - 58.2, 2.0, 0.12, 0.18, 0, false, { kind: 'flag_plaqueframe_1' }); // plaque frame
  addCyl(M.marbleDark, PX - 112 + 11.0, 0.6, PZ - 60, 2.6, 1.2, false, { kind: 'flag_base_2' }); // flag base
  addCyl(M.steel, PX - 112 + 11.0, 7.0, PZ - 60, 0.4, 13.0, false, { kind: 'flag_pole_2' }); // flag pole
  addSphere(M.neonGold, PX - 112 + 11.0, 13.8, PZ - 60, 0.7, 0.7, 0.7); // pole finial 2
  addBox(M.winCyan, PX - 112 + 11.0, 11.4, PZ - 60, 2.6, 1.7, 0.12, 0, false, { kind: 'flag_cloth_2' }); // flag cloth
  addBox(M.marble, PX - 112 + 11.0, 1.35, PZ - 58.2, 1.8, 0.5, 0.15, 0, false, { kind: 'flag_plaque_2' }); // plaque
  addBox(M.steel, PX - 112 + 11.0, 1.7, PZ - 58.2, 2.0, 0.12, 0.18, 0, false, { kind: 'flag_plaqueframe_2' }); // plaque frame
  addCyl(M.marbleDark, PX - 112 + 16.5, 0.6, PZ - 60, 2.6, 1.2, false, { kind: 'flag_base_3' }); // flag base
  addCyl(M.steel, PX - 112 + 16.5, 7.0, PZ - 60, 0.4, 13.0, false, { kind: 'flag_pole_3' }); // flag pole
  addSphere(M.neonGold, PX - 112 + 16.5, 13.8, PZ - 60, 0.7, 0.7, 0.7); // pole finial 3
  addBox(M.winCyan, PX - 112 + 16.5, 11.4, PZ - 60, 2.6, 1.7, 0.12, 0, false, { kind: 'flag_cloth_3' }); // flag cloth
  addBox(M.marble, PX - 112 + 16.5, 1.35, PZ - 58.2, 1.8, 0.5, 0.15, 0, false, { kind: 'flag_plaque_3' }); // plaque
  addBox(M.steel, PX - 112 + 16.5, 1.7, PZ - 58.2, 2.0, 0.12, 0.18, 0, false, { kind: 'flag_plaqueframe_3' }); // plaque frame
  addCyl(M.marbleDark, PX - 112 + 22.0, 0.6, PZ - 60, 2.6, 1.2, false, { kind: 'flag_base_4' }); // flag base
  addCyl(M.steel, PX - 112 + 22.0, 7.0, PZ - 60, 0.4, 13.0, false, { kind: 'flag_pole_4' }); // flag pole
  addSphere(M.neonGold, PX - 112 + 22.0, 13.8, PZ - 60, 0.7, 0.7, 0.7); // pole finial 4
  addBox(M.winCyan, PX - 112 + 22.0, 11.4, PZ - 60, 2.6, 1.7, 0.12, 0, false, { kind: 'flag_cloth_4' }); // flag cloth
  addBox(M.marble, PX - 112 + 22.0, 1.35, PZ - 58.2, 1.8, 0.5, 0.15, 0, false, { kind: 'flag_plaque_4' }); // plaque
  addBox(M.steel, PX - 112 + 22.0, 1.7, PZ - 58.2, 2.0, 0.12, 0.18, 0, false, { kind: 'flag_plaqueframe_4' }); // plaque frame
  addCyl(M.marbleDark, PX - 112 + 27.5, 0.6, PZ - 60, 2.6, 1.2, false, { kind: 'flag_base_5' }); // flag base
  addCyl(M.steel, PX - 112 + 27.5, 7.0, PZ - 60, 0.4, 13.0, false, { kind: 'flag_pole_5' }); // flag pole
  addSphere(M.neonGold, PX - 112 + 27.5, 13.8, PZ - 60, 0.7, 0.7, 0.7); // pole finial 5
  addBox(M.winCyan, PX - 112 + 27.5, 11.4, PZ - 60, 2.6, 1.7, 0.12, 0, false, { kind: 'flag_cloth_5' }); // flag cloth
  addBox(M.marble, PX - 112 + 27.5, 1.35, PZ - 58.2, 1.8, 0.5, 0.15, 0, false, { kind: 'flag_plaque_5' }); // plaque
  addBox(M.steel, PX - 112 + 27.5, 1.7, PZ - 58.2, 2.0, 0.12, 0.18, 0, false, { kind: 'flag_plaqueframe_5' }); // plaque frame
  addCyl(M.marbleDark, PX - 112 + 33.0, 0.6, PZ - 60, 2.6, 1.2, false, { kind: 'flag_base_6' }); // flag base
  addCyl(M.steel, PX - 112 + 33.0, 7.0, PZ - 60, 0.4, 13.0, false, { kind: 'flag_pole_6' }); // flag pole
  addSphere(M.neonGold, PX - 112 + 33.0, 13.8, PZ - 60, 0.7, 0.7, 0.7); // pole finial 6
  addBox(M.winCyan, PX - 112 + 33.0, 11.4, PZ - 60, 2.6, 1.7, 0.12, 0, false, { kind: 'flag_cloth_6' }); // flag cloth
  addBox(M.marble, PX - 112 + 33.0, 1.35, PZ - 58.2, 1.8, 0.5, 0.15, 0, false, { kind: 'flag_plaque_6' }); // plaque
  addBox(M.steel, PX - 112 + 33.0, 1.7, PZ - 58.2, 2.0, 0.12, 0.18, 0, false, { kind: 'flag_plaqueframe_6' }); // plaque frame
  addCyl(M.marbleDark, PX - 112 + 38.5, 0.6, PZ - 60, 2.6, 1.2, false, { kind: 'flag_base_7' }); // flag base
  addCyl(M.steel, PX - 112 + 38.5, 7.0, PZ - 60, 0.4, 13.0, false, { kind: 'flag_pole_7' }); // flag pole
  addSphere(M.neonGold, PX - 112 + 38.5, 13.8, PZ - 60, 0.7, 0.7, 0.7); // pole finial 7
  addBox(M.winCyan, PX - 112 + 38.5, 11.4, PZ - 60, 2.6, 1.7, 0.12, 0, false, { kind: 'flag_cloth_7' }); // flag cloth
  addBox(M.marble, PX - 112 + 38.5, 1.35, PZ - 58.2, 1.8, 0.5, 0.15, 0, false, { kind: 'flag_plaque_7' }); // plaque
  addBox(M.steel, PX - 112 + 38.5, 1.7, PZ - 58.2, 2.0, 0.12, 0.18, 0, false, { kind: 'flag_plaqueframe_7' }); // plaque frame
  addCyl(M.marbleDark, PX - 112 + 44.0, 0.6, PZ - 60, 2.6, 1.2, false, { kind: 'flag_base_8' }); // flag base
  addCyl(M.steel, PX - 112 + 44.0, 7.0, PZ - 60, 0.4, 13.0, false, { kind: 'flag_pole_8' }); // flag pole
  addSphere(M.neonGold, PX - 112 + 44.0, 13.8, PZ - 60, 0.7, 0.7, 0.7); // pole finial 8
  addBox(M.winCyan, PX - 112 + 44.0, 11.4, PZ - 60, 2.6, 1.7, 0.12, 0, false, { kind: 'flag_cloth_8' }); // flag cloth
  addBox(M.marble, PX - 112 + 44.0, 1.35, PZ - 58.2, 1.8, 0.5, 0.15, 0, false, { kind: 'flag_plaque_8' }); // plaque
  addBox(M.steel, PX - 112 + 44.0, 1.7, PZ - 58.2, 2.0, 0.12, 0.18, 0, false, { kind: 'flag_plaqueframe_8' }); // plaque frame
  addCyl(M.steel, PX + -116.42, 1.5, PZ + -50.68, 0.3, 3.0, false, { kind: 'flagcourt_lightpost_0' }); // uplight post
  addSphere(M.lampGlow, PX + -86.11, 3.15, PZ + -66.22, 0.8, 0.5, 0.8); // uplight head 0
  addCyl(M.steel, PX + -110.59, 1.5, PZ + -50.40, 0.3, 3.0, false, { kind: 'flagcourt_lightpost_1' }); // uplight post
  addSphere(M.lampGlow, PX + -112.94, 3.15, PZ + -64.46, 0.8, 0.5, 0.8); // uplight head 1
  addCyl(M.steel, PX + -72.03, 1.5, PZ + -63.42, 0.3, 3.0, false, { kind: 'flagcourt_lightpost_2' }); // uplight post
  addSphere(M.lampGlow, PX + -90.54, 3.15, PZ + -55.56, 0.8, 0.5, 0.8); // uplight head 2
  addCyl(M.steel, PX + -86.11, 1.5, PZ + -67.98, 0.3, 3.0, false, { kind: 'flagcourt_lightpost_3' }); // uplight post
  addSphere(M.lampGlow, PX + -113.29, 3.15, PZ + -58.91, 0.8, 0.5, 0.8); // uplight head 3
  addCyl(M.steel, PX + -89.15, 1.5, PZ + -50.69, 0.3, 3.0, false, { kind: 'flagcourt_lightpost_4' }); // uplight post
  addSphere(M.lampGlow, PX + -84.29, 3.15, PZ + -51.59, 0.8, 0.5, 0.8); // uplight head 4
  addCyl(M.steel, PX + -71.75, 1.5, PZ + -54.77, 0.3, 3.0, false, { kind: 'flagcourt_lightpost_5' }); // uplight post
  addSphere(M.lampGlow, PX + -109.28, 3.15, PZ + -61.44, 0.8, 0.5, 0.8); // uplight head 5
  addCyl(M.steel, PX + -66.49, 1.5, PZ + -53.60, 0.3, 3.0, false, { kind: 'flagcourt_lightpost_6' }); // uplight post
  addSphere(M.lampGlow, PX + -68.50, 3.15, PZ + -48.35, 0.8, 0.5, 0.8); // uplight head 6
  addCyl(M.steel, PX + -103.78, 1.5, PZ + -48.21, 0.3, 3.0, false, { kind: 'flagcourt_lightpost_7' }); // uplight post
  addSphere(M.lampGlow, PX + -79.69, 3.15, PZ + -59.61, 0.8, 0.5, 0.8); // uplight head 7
  addCyl(M.steel, PX + -94.39, 1.5, PZ + -56.19, 0.3, 3.0, false, { kind: 'flagcourt_lightpost_8' }); // uplight post
  addSphere(M.lampGlow, PX + -80.47, 3.15, PZ + -58.27, 0.8, 0.5, 0.8); // uplight head 8
  addCyl(M.steel, PX + -111.85, 1.5, PZ + -57.98, 0.3, 3.0, false, { kind: 'flagcourt_lightpost_9' }); // uplight post
  addSphere(M.lampGlow, PX + -66.11, 3.15, PZ + -61.48, 0.8, 0.5, 0.8); // uplight head 9
  addCyl(M.steel, PX + -86.10, 1.5, PZ + -54.13, 0.3, 3.0, false, { kind: 'flagcourt_lightpost_10' }); // uplight post
  addSphere(M.lampGlow, PX + -78.77, 3.15, PZ + -59.68, 0.8, 0.5, 0.8); // uplight head 10
  addCyl(M.steel, PX + -94.31, 1.5, PZ + -70.37, 0.3, 3.0, false, { kind: 'flagcourt_lightpost_11' }); // uplight post
  addSphere(M.lampGlow, PX + -70.43, 3.15, PZ + -58.18, 0.8, 0.5, 0.8); // uplight head 11
  // ===== DETAIL-GATED HEAVY SUB-PARTS (detail>=1 trim, detail>=2 dense clutter) =====
  if (detail >= 1) {
    addBox(M.marble, PX + -98.79, 3.99, PZ + 28.81, 7.40, 0.22, 2.40, 0.03592, false, { kind: 'heavy_trim1_0' }); // extra cornice/trim
    addBox(M.steel, PX + -28.05, 3.68, PZ + 65.94, 2.94, 0.92, 0.3, 3.08236, false, { kind: 'heavy_rail1_0' }); // railing run
    addBox(M.marble, PX + 116.35, 9.14, PZ + -3.69, 7.43, 0.22, 1.34, 1.46348, false, { kind: 'heavy_trim1_1' }); // extra cornice/trim
    addBox(M.steel, PX + -119.13, 2.69, PZ + -2.16, 4.59, 1.08, 0.3, 2.46952, false, { kind: 'heavy_rail1_1' }); // railing run
    addBox(M.marble, PX + -73.25, 14.84, PZ + 21.98, 6.50, 0.22, 3.91, 0.52618, false, { kind: 'heavy_trim1_2' }); // extra cornice/trim
    addBox(M.steel, PX + -58.34, 2.07, PZ + -33.61, 3.92, 1.11, 0.3, 2.62768, false, { kind: 'heavy_rail1_2' }); // railing run
    addBox(M.marble, PX + 14.81, 6.75, PZ + -14.96, 2.40, 0.22, 3.13, 1.81889, false, { kind: 'heavy_trim1_3' }); // extra cornice/trim
    addBox(M.steel, PX + -28.99, 2.89, PZ + -55.21, 5.56, 0.97, 0.3, 2.33085, false, { kind: 'heavy_rail1_3' }); // railing run
    addBox(M.marble, PX + -73.60, 9.47, PZ + 6.28, 2.46, 0.22, 3.19, 1.71366, false, { kind: 'heavy_trim1_4' }); // extra cornice/trim
    addBox(M.steel, PX + 4.69, 1.33, PZ + 29.52, 4.89, 1.03, 0.3, 2.92666, false, { kind: 'heavy_rail1_4' }); // railing run
    addBox(M.marble, PX + 14.57, 14.23, PZ + -52.51, 3.10, 0.22, 1.46, 0.78664, false, { kind: 'heavy_trim1_5' }); // extra cornice/trim
    addBox(M.steel, PX + 16.79, 3.14, PZ + 41.66, 5.70, 0.81, 0.3, 2.61332, false, { kind: 'heavy_rail1_5' }); // railing run
    addBox(M.marble, PX + 113.88, 7.45, PZ + -36.22, 4.77, 0.22, 2.54, 2.31695, false, { kind: 'heavy_trim1_6' }); // extra cornice/trim
    addBox(M.steel, PX + -64.34, 3.61, PZ + 29.55, 2.77, 0.83, 0.3, 1.16301, false, { kind: 'heavy_rail1_6' }); // railing run
    addBox(M.marble, PX + 99.28, 10.16, PZ + 53.19, 4.17, 0.22, 3.98, 0.45588, false, { kind: 'heavy_trim1_7' }); // extra cornice/trim
    addBox(M.steel, PX + 49.09, 2.55, PZ + 37.03, 5.85, 1.13, 0.3, 0.60541, false, { kind: 'heavy_rail1_7' }); // railing run
    addBox(M.marble, PX + -80.10, 14.00, PZ + 40.59, 3.30, 0.22, 3.87, 0.51214, false, { kind: 'heavy_trim1_8' }); // extra cornice/trim
    addBox(M.steel, PX + 136.32, 3.92, PZ + 63.69, 4.63, 1.01, 0.3, 0.94524, false, { kind: 'heavy_rail1_8' }); // railing run
    addBox(M.marble, PX + 111.67, 4.22, PZ + -29.27, 6.22, 0.22, 1.84, 1.83015, false, { kind: 'heavy_trim1_9' }); // extra cornice/trim
    addBox(M.steel, PX + 107.04, 1.48, PZ + -15.66, 2.43, 0.82, 0.3, 0.38871, false, { kind: 'heavy_rail1_9' }); // railing run
    addBox(M.marble, PX + 24.97, 8.85, PZ + 44.62, 7.81, 0.22, 1.99, 2.93815, false, { kind: 'heavy_trim1_10' }); // extra cornice/trim
    addBox(M.steel, PX + -1.44, 2.33, PZ + 11.66, 4.43, 1.02, 0.3, 1.06780, false, { kind: 'heavy_rail1_10' }); // railing run
    addBox(M.marble, PX + 58.99, 2.91, PZ + -58.93, 6.87, 0.22, 3.20, 1.56791, false, { kind: 'heavy_trim1_11' }); // extra cornice/trim
    addBox(M.steel, PX + 101.35, 1.38, PZ + 78.61, 4.14, 0.83, 0.3, 1.89981, false, { kind: 'heavy_rail1_11' }); // railing run
    addBox(M.marble, PX + 88.85, 14.77, PZ + 44.17, 5.28, 0.22, 3.62, 2.61509, false, { kind: 'heavy_trim1_12' }); // extra cornice/trim
    addBox(M.steel, PX + -83.35, 1.78, PZ + 62.65, 3.69, 0.95, 0.3, 2.69281, false, { kind: 'heavy_rail1_12' }); // railing run
    addBox(M.marble, PX + -37.96, 9.80, PZ + -8.65, 4.99, 0.22, 1.70, 0.78114, false, { kind: 'heavy_trim1_13' }); // extra cornice/trim
    addBox(M.steel, PX + -76.15, 2.52, PZ + 0.40, 2.60, 1.12, 0.3, 0.39279, false, { kind: 'heavy_rail1_13' }); // railing run
    addBox(M.marble, PX + 115.10, 7.42, PZ + -76.92, 3.24, 0.22, 1.96, 1.54747, false, { kind: 'heavy_trim1_14' }); // extra cornice/trim
    addBox(M.steel, PX + 122.33, 1.68, PZ + -62.24, 4.48, 1.09, 0.3, 1.72103, false, { kind: 'heavy_rail1_14' }); // railing run
    addBox(M.marble, PX + 101.06, 14.48, PZ + -31.91, 3.38, 0.22, 2.72, 1.69098, false, { kind: 'heavy_trim1_15' }); // extra cornice/trim
    addBox(M.steel, PX + -132.35, 1.59, PZ + -26.85, 2.28, 1.00, 0.3, 0.04079, false, { kind: 'heavy_rail1_15' }); // railing run
    addBox(M.marble, PX + 128.10, 2.51, PZ + 71.00, 7.60, 0.22, 1.68, 1.58532, false, { kind: 'heavy_trim1_16' }); // extra cornice/trim
    addBox(M.steel, PX + -54.54, 2.39, PZ + 67.73, 4.63, 1.11, 0.3, 0.41095, false, { kind: 'heavy_rail1_16' }); // railing run
    addBox(M.marble, PX + -24.91, 14.15, PZ + -43.52, 6.68, 0.22, 2.45, 1.18977, false, { kind: 'heavy_trim1_17' }); // extra cornice/trim
    addBox(M.steel, PX + -15.57, 2.69, PZ + 4.58, 5.55, 0.86, 0.3, 0.92665, false, { kind: 'heavy_rail1_17' }); // railing run
    addBox(M.marble, PX + -139.61, 4.28, PZ + -76.34, 4.74, 0.22, 3.11, 2.65230, false, { kind: 'heavy_trim1_18' }); // extra cornice/trim
    addBox(M.steel, PX + 91.66, 2.73, PZ + 9.08, 4.89, 0.93, 0.3, 2.77258, false, { kind: 'heavy_rail1_18' }); // railing run
    addBox(M.marble, PX + -51.34, 5.79, PZ + -73.36, 6.22, 0.22, 1.72, 2.35616, false, { kind: 'heavy_trim1_19' }); // extra cornice/trim
    addBox(M.steel, PX + 7.53, 2.15, PZ + 41.62, 2.10, 0.82, 0.3, 2.77305, false, { kind: 'heavy_rail1_19' }); // railing run
    addBox(M.marble, PX + 135.69, 5.60, PZ + 1.09, 6.47, 0.22, 2.41, 1.49568, false, { kind: 'heavy_trim1_20' }); // extra cornice/trim
    addBox(M.steel, PX + -16.74, 2.25, PZ + -16.37, 5.51, 0.89, 0.3, 0.69145, false, { kind: 'heavy_rail1_20' }); // railing run
    addBox(M.marble, PX + 130.88, 9.99, PZ + 17.19, 6.22, 0.22, 3.33, 0.63854, false, { kind: 'heavy_trim1_21' }); // extra cornice/trim
    addBox(M.steel, PX + -69.87, 1.72, PZ + 74.63, 3.09, 1.15, 0.3, 0.39323, false, { kind: 'heavy_rail1_21' }); // railing run
    addBox(M.marble, PX + 103.28, 10.82, PZ + -59.18, 2.62, 0.22, 2.78, 0.23198, false, { kind: 'heavy_trim1_22' }); // extra cornice/trim
    addBox(M.steel, PX + -101.83, 3.74, PZ + 22.18, 5.64, 1.17, 0.3, 2.62018, false, { kind: 'heavy_rail1_22' }); // railing run
    addBox(M.marble, PX + 46.40, 3.02, PZ + -76.27, 2.23, 0.22, 3.27, 0.15657, false, { kind: 'heavy_trim1_23' }); // extra cornice/trim
    addBox(M.steel, PX + -102.88, 1.34, PZ + 26.70, 2.85, 1.06, 0.3, 0.62991, false, { kind: 'heavy_rail1_23' }); // railing run
    addBox(M.marble, PX + 65.01, 12.11, PZ + -52.93, 3.54, 0.22, 3.06, 1.17965, false, { kind: 'heavy_trim1_24' }); // extra cornice/trim
    addBox(M.steel, PX + -135.69, 3.83, PZ + -5.04, 3.66, 1.06, 0.3, 2.41091, false, { kind: 'heavy_rail1_24' }); // railing run
    addBox(M.marble, PX + 2.66, 11.75, PZ + 30.91, 5.99, 0.22, 1.26, 1.74465, false, { kind: 'heavy_trim1_25' }); // extra cornice/trim
    addBox(M.steel, PX + -105.46, 3.03, PZ + 63.50, 4.19, 1.12, 0.3, 1.21777, false, { kind: 'heavy_rail1_25' }); // railing run
    addBox(M.marble, PX + -25.51, 2.87, PZ + 19.53, 7.13, 0.22, 2.22, 0.00187, false, { kind: 'heavy_trim1_26' }); // extra cornice/trim
    addBox(M.steel, PX + 4.09, 2.59, PZ + -72.07, 4.77, 1.06, 0.3, 1.56525, false, { kind: 'heavy_rail1_26' }); // railing run
    addBox(M.marble, PX + -83.79, 12.91, PZ + -59.51, 6.46, 0.22, 2.99, 0.15034, false, { kind: 'heavy_trim1_27' }); // extra cornice/trim
    addBox(M.steel, PX + -12.73, 3.89, PZ + 28.48, 4.44, 1.14, 0.3, 2.00207, false, { kind: 'heavy_rail1_27' }); // railing run
    addBox(M.marble, PX + 121.04, 13.32, PZ + -61.20, 4.54, 0.22, 1.66, 2.72575, false, { kind: 'heavy_trim1_28' }); // extra cornice/trim
    addBox(M.steel, PX + 85.87, 2.85, PZ + -40.27, 4.23, 1.15, 0.3, 2.75015, false, { kind: 'heavy_rail1_28' }); // railing run
    addBox(M.marble, PX + -9.61, 5.95, PZ + 12.51, 7.97, 0.22, 1.48, 1.71976, false, { kind: 'heavy_trim1_29' }); // extra cornice/trim
    addBox(M.steel, PX + 48.89, 3.36, PZ + 60.49, 2.35, 1.04, 0.3, 1.92139, false, { kind: 'heavy_rail1_29' }); // railing run
    addBox(M.marble, PX + -110.81, 14.57, PZ + -5.58, 2.18, 0.22, 3.19, 1.46415, false, { kind: 'heavy_trim1_30' }); // extra cornice/trim
    addBox(M.steel, PX + -84.38, 3.33, PZ + -71.60, 3.28, 0.90, 0.3, 2.66496, false, { kind: 'heavy_rail1_30' }); // railing run
    addBox(M.marble, PX + -134.39, 9.65, PZ + -31.93, 4.23, 0.22, 3.54, 0.11374, false, { kind: 'heavy_trim1_31' }); // extra cornice/trim
    addBox(M.steel, PX + 56.10, 1.77, PZ + -24.68, 3.00, 1.06, 0.3, 0.87569, false, { kind: 'heavy_rail1_31' }); // railing run
    addBox(M.marble, PX + 27.51, 6.85, PZ + 19.63, 3.15, 0.22, 1.48, 1.43820, false, { kind: 'heavy_trim1_32' }); // extra cornice/trim
    addBox(M.steel, PX + 117.49, 1.50, PZ + 23.84, 5.34, 1.02, 0.3, 0.40609, false, { kind: 'heavy_rail1_32' }); // railing run
    addBox(M.marble, PX + -48.41, 8.57, PZ + 52.26, 3.27, 0.22, 2.21, 2.73932, false, { kind: 'heavy_trim1_33' }); // extra cornice/trim
    addBox(M.steel, PX + -116.20, 3.69, PZ + -70.45, 4.83, 0.95, 0.3, 0.09722, false, { kind: 'heavy_rail1_33' }); // railing run
    addBox(M.marble, PX + 118.21, 12.57, PZ + 43.14, 5.29, 0.22, 2.40, 1.26857, false, { kind: 'heavy_trim1_34' }); // extra cornice/trim
    addBox(M.steel, PX + 108.49, 2.52, PZ + 35.82, 3.53, 0.92, 0.3, 1.88602, false, { kind: 'heavy_rail1_34' }); // railing run
    addBox(M.marble, PX + 110.18, 2.40, PZ + -31.02, 5.71, 0.22, 2.25, 2.24422, false, { kind: 'heavy_trim1_35' }); // extra cornice/trim
    addBox(M.steel, PX + 93.97, 1.05, PZ + 54.18, 5.54, 1.00, 0.3, 3.05595, false, { kind: 'heavy_rail1_35' }); // railing run
    addBox(M.marble, PX + 67.20, 14.74, PZ + -39.15, 4.58, 0.22, 2.90, 0.51702, false, { kind: 'heavy_trim1_36' }); // extra cornice/trim
    addBox(M.steel, PX + 14.46, 3.09, PZ + -16.19, 4.90, 1.03, 0.3, 0.28601, false, { kind: 'heavy_rail1_36' }); // railing run
    addBox(M.marble, PX + 67.43, 8.93, PZ + 22.82, 3.78, 0.22, 2.26, 1.69842, false, { kind: 'heavy_trim1_37' }); // extra cornice/trim
    addBox(M.steel, PX + 120.19, 2.15, PZ + 66.59, 3.16, 1.07, 0.3, 0.80541, false, { kind: 'heavy_rail1_37' }); // railing run
    addBox(M.marble, PX + -0.04, 8.93, PZ + -10.22, 4.00, 0.22, 1.09, 1.81850, false, { kind: 'heavy_trim1_38' }); // extra cornice/trim
    addBox(M.steel, PX + 42.44, 1.17, PZ + -6.57, 2.82, 0.85, 0.3, 3.01093, false, { kind: 'heavy_rail1_38' }); // railing run
    addBox(M.marble, PX + 136.01, 7.51, PZ + 47.23, 2.37, 0.22, 1.25, 0.57899, false, { kind: 'heavy_trim1_39' }); // extra cornice/trim
    addBox(M.steel, PX + -73.14, 2.82, PZ + -59.69, 2.31, 1.06, 0.3, 2.02187, false, { kind: 'heavy_rail1_39' }); // railing run
    addBox(M.marble, PX + -24.55, 9.70, PZ + 55.38, 3.93, 0.22, 2.87, 0.91419, false, { kind: 'heavy_trim1_40' }); // extra cornice/trim
    addBox(M.steel, PX + 48.70, 3.89, PZ + 55.02, 2.99, 1.17, 0.3, 1.76496, false, { kind: 'heavy_rail1_40' }); // railing run
    addBox(M.marble, PX + 41.09, 7.61, PZ + -48.41, 5.94, 0.22, 2.10, 2.13379, false, { kind: 'heavy_trim1_41' }); // extra cornice/trim
    addBox(M.steel, PX + -55.34, 2.33, PZ + -26.16, 5.96, 0.90, 0.3, 0.88871, false, { kind: 'heavy_rail1_41' }); // railing run
    addBox(M.marble, PX + 116.23, 4.06, PZ + 48.67, 7.20, 0.22, 1.32, 2.50299, false, { kind: 'heavy_trim1_42' }); // extra cornice/trim
    addBox(M.steel, PX + -18.35, 1.11, PZ + -45.59, 5.30, 1.13, 0.3, 1.42097, false, { kind: 'heavy_rail1_42' }); // railing run
    addBox(M.marble, PX + 106.26, 12.86, PZ + 18.99, 6.67, 0.22, 3.60, 0.46174, false, { kind: 'heavy_trim1_43' }); // extra cornice/trim
    addBox(M.steel, PX + 100.59, 2.03, PZ + 75.16, 4.37, 1.06, 0.3, 2.98904, false, { kind: 'heavy_rail1_43' }); // railing run
    addBox(M.marble, PX + -20.42, 14.73, PZ + 56.96, 5.27, 0.22, 1.27, 2.01356, false, { kind: 'heavy_trim1_44' }); // extra cornice/trim
    addBox(M.steel, PX + 107.20, 3.18, PZ + -70.58, 4.88, 0.96, 0.3, 0.30597, false, { kind: 'heavy_rail1_44' }); // railing run
    addBox(M.marble, PX + 19.37, 4.33, PZ + -5.32, 4.16, 0.22, 2.82, 2.08933, false, { kind: 'heavy_trim1_45' }); // extra cornice/trim
    addBox(M.steel, PX + -133.34, 3.67, PZ + -14.33, 3.89, 0.81, 0.3, 1.99760, false, { kind: 'heavy_rail1_45' }); // railing run
    addBox(M.marble, PX + -18.35, 12.97, PZ + -50.27, 7.64, 0.22, 3.46, 1.08083, false, { kind: 'heavy_trim1_46' }); // extra cornice/trim
    addBox(M.steel, PX + 124.45, 1.73, PZ + 20.67, 2.97, 0.80, 0.3, 1.18713, false, { kind: 'heavy_rail1_46' }); // railing run
    addBox(M.marble, PX + 78.62, 8.67, PZ + -50.43, 7.23, 0.22, 2.01, 2.60911, false, { kind: 'heavy_trim1_47' }); // extra cornice/trim
    addBox(M.steel, PX + 19.99, 3.40, PZ + -54.73, 3.60, 0.99, 0.3, 0.08560, false, { kind: 'heavy_rail1_47' }); // railing run
    addBox(M.marble, PX + 60.22, 9.08, PZ + -19.94, 4.60, 0.22, 1.47, 2.94596, false, { kind: 'heavy_trim1_48' }); // extra cornice/trim
    addBox(M.steel, PX + 123.02, 1.45, PZ + 54.46, 3.58, 0.83, 0.3, 2.53100, false, { kind: 'heavy_rail1_48' }); // railing run
    addBox(M.marble, PX + 136.08, 5.49, PZ + 65.41, 5.67, 0.22, 3.18, 1.67041, false, { kind: 'heavy_trim1_49' }); // extra cornice/trim
    addBox(M.steel, PX + -68.89, 2.18, PZ + 19.97, 5.21, 0.93, 0.3, 0.41978, false, { kind: 'heavy_rail1_49' }); // railing run
    addBox(M.marble, PX + 12.17, 5.99, PZ + -55.47, 5.66, 0.22, 2.96, 2.21480, false, { kind: 'heavy_trim1_50' }); // extra cornice/trim
    addBox(M.steel, PX + -59.12, 1.43, PZ + 74.82, 3.65, 0.87, 0.3, 2.89028, false, { kind: 'heavy_rail1_50' }); // railing run
    addBox(M.marble, PX + 65.24, 5.59, PZ + -77.60, 7.68, 0.22, 1.25, 1.19924, false, { kind: 'heavy_trim1_51' }); // extra cornice/trim
    addBox(M.steel, PX + 128.21, 2.02, PZ + -76.56, 2.30, 1.03, 0.3, 2.21101, false, { kind: 'heavy_rail1_51' }); // railing run
    addBox(M.marble, PX + 37.69, 8.58, PZ + 25.28, 5.95, 0.22, 3.02, 1.10118, false, { kind: 'heavy_trim1_52' }); // extra cornice/trim
    addBox(M.steel, PX + 46.75, 2.84, PZ + -79.59, 3.02, 0.81, 0.3, 1.63525, false, { kind: 'heavy_rail1_52' }); // railing run
    addBox(M.marble, PX + -66.01, 4.34, PZ + -77.90, 6.01, 0.22, 2.10, 0.18886, false, { kind: 'heavy_trim1_53' }); // extra cornice/trim
    addBox(M.steel, PX + 27.21, 1.25, PZ + -33.91, 3.58, 0.91, 0.3, 2.03013, false, { kind: 'heavy_rail1_53' }); // railing run
    addBox(M.marble, PX + 79.08, 13.77, PZ + -46.64, 3.04, 0.22, 2.15, 2.21702, false, { kind: 'heavy_trim1_54' }); // extra cornice/trim
    addBox(M.steel, PX + 68.93, 1.27, PZ + -70.61, 4.80, 0.90, 0.3, 2.87818, false, { kind: 'heavy_rail1_54' }); // railing run
    addBox(M.marble, PX + -41.61, 13.20, PZ + -22.16, 7.02, 0.22, 2.10, 0.13854, false, { kind: 'heavy_trim1_55' }); // extra cornice/trim
    addBox(M.steel, PX + -64.67, 1.57, PZ + 14.72, 5.64, 1.00, 0.3, 1.35224, false, { kind: 'heavy_rail1_55' }); // railing run
    addBox(M.marble, PX + -120.29, 5.24, PZ + 69.92, 4.43, 0.22, 2.82, 0.77935, false, { kind: 'heavy_trim1_56' }); // extra cornice/trim
    addBox(M.steel, PX + -87.79, 2.06, PZ + 47.77, 2.95, 0.98, 0.3, 2.13261, false, { kind: 'heavy_rail1_56' }); // railing run
    addBox(M.marble, PX + 13.23, 8.76, PZ + 47.98, 5.39, 0.22, 1.02, 0.57155, false, { kind: 'heavy_trim1_57' }); // extra cornice/trim
    addBox(M.steel, PX + -97.84, 3.97, PZ + 3.25, 3.80, 0.84, 0.3, 0.46554, false, { kind: 'heavy_rail1_57' }); // railing run
    addBox(M.marble, PX + 5.56, 2.63, PZ + 10.99, 5.71, 0.22, 3.50, 0.27536, false, { kind: 'heavy_trim1_58' }); // extra cornice/trim
    addBox(M.steel, PX + 121.02, 3.22, PZ + -58.00, 5.82, 1.12, 0.3, 0.94818, false, { kind: 'heavy_rail1_58' }); // railing run
    addBox(M.marble, PX + 98.23, 12.11, PZ + 44.54, 6.00, 0.22, 3.66, 0.07111, false, { kind: 'heavy_trim1_59' }); // extra cornice/trim
    addBox(M.steel, PX + -121.96, 3.75, PZ + -36.62, 4.27, 0.87, 0.3, 2.62197, false, { kind: 'heavy_rail1_59' }); // railing run
  }
  if (detail >= 2) {
    addBox(M.concrete, PX + -18.38, 9.91, PZ + 31.59, 2.83, 0.54, 1.84, 0.80445, false, { kind: 'heavy_trim2_0' }); // dense clutter block
    addCyl(M.steel, PX + -46.43, 4.20, PZ + -43.10, 0.29, 1.48, false, { kind: 'heavy_post2_0' }); // dense post
    addBox(M.neonGold, PX + -126.70, 7.96, PZ + 32.65, 1.2, 0.3, 0.12, 2.44423, false, { kind: 'heavy_sign2_0' }); // signage plate
    addBox(M.concrete, PX + 106.03, 11.04, PZ + -63.24, 1.21, 1.49, 2.97, 0.39485, false, { kind: 'heavy_trim2_1' }); // dense clutter block
    addCyl(M.steel, PX + 118.10, 0.51, PZ + 85.88, 0.50, 2.06, false, { kind: 'heavy_post2_1' }); // dense post
    addBox(M.neonGold, PX + -30.79, 2.78, PZ + 63.54, 1.2, 0.3, 0.12, 2.61863, false, { kind: 'heavy_sign2_1' }); // signage plate
    addBox(M.concrete, PX + -71.20, 5.57, PZ + 9.86, 1.79, 1.44, 0.84, 2.93100, false, { kind: 'heavy_trim2_2' }); // dense clutter block
    addCyl(M.steel, PX + -10.31, 3.21, PZ + 54.46, 0.32, 2.94, false, { kind: 'heavy_post2_2' }); // dense post
    addBox(M.neonGold, PX + -130.30, 5.68, PZ + -36.23, 1.2, 0.3, 0.12, 0.13511, false, { kind: 'heavy_sign2_2' }); // signage plate
    addBox(M.concrete, PX + 88.08, 4.97, PZ + 87.55, 2.96, 1.82, 1.68, 0.50005, false, { kind: 'heavy_trim2_3' }); // dense clutter block
    addCyl(M.steel, PX + -16.91, 5.02, PZ + -54.65, 0.57, 2.25, false, { kind: 'heavy_post2_3' }); // dense post
    addBox(M.neonGold, PX + -39.02, 7.91, PZ + 23.08, 1.2, 0.3, 0.12, 0.95499, false, { kind: 'heavy_sign2_3' }); // signage plate
    addBox(M.concrete, PX + -147.70, 11.15, PZ + -87.57, 0.79, 1.70, 2.08, 0.44717, false, { kind: 'heavy_trim2_4' }); // dense clutter block
    addCyl(M.steel, PX + -83.74, 3.59, PZ + 74.18, 0.41, 2.94, false, { kind: 'heavy_post2_4' }); // dense post
    addBox(M.neonGold, PX + -78.40, 6.21, PZ + 44.48, 1.2, 0.3, 0.12, 0.74999, false, { kind: 'heavy_sign2_4' }); // signage plate
    addBox(M.concrete, PX + -47.93, 1.55, PZ + -38.57, 1.73, 1.96, 1.14, 1.29882, false, { kind: 'heavy_trim2_5' }); // dense clutter block
    addCyl(M.steel, PX + -92.88, 3.92, PZ + 42.30, 0.39, 1.05, false, { kind: 'heavy_post2_5' }); // dense post
    addBox(M.neonGold, PX + 48.91, 1.87, PZ + -30.99, 1.2, 0.3, 0.12, 0.92904, false, { kind: 'heavy_sign2_5' }); // signage plate
    addBox(M.concrete, PX + 6.84, 11.85, PZ + 11.93, 2.32, 1.24, 1.62, 0.30589, false, { kind: 'heavy_trim2_6' }); // dense clutter block
    addCyl(M.steel, PX + 110.30, 2.50, PZ + 71.64, 0.29, 1.74, false, { kind: 'heavy_post2_6' }); // dense post
    addBox(M.neonGold, PX + -85.90, 4.22, PZ + -13.42, 1.2, 0.3, 0.12, 2.55400, false, { kind: 'heavy_sign2_6' }); // signage plate
    addBox(M.concrete, PX + 57.48, 7.83, PZ + -86.66, 1.33, 0.64, 1.45, 0.15948, false, { kind: 'heavy_trim2_7' }); // dense clutter block
    addCyl(M.steel, PX + -62.52, 3.26, PZ + 42.76, 0.44, 1.73, false, { kind: 'heavy_post2_7' }); // dense post
    addBox(M.neonGold, PX + -44.70, 5.40, PZ + 2.61, 1.2, 0.3, 0.12, 1.49117, false, { kind: 'heavy_sign2_7' }); // signage plate
    addBox(M.concrete, PX + -99.01, 11.49, PZ + 20.78, 1.38, 1.63, 1.06, 2.40367, false, { kind: 'heavy_trim2_8' }); // dense clutter block
    addCyl(M.steel, PX + 45.08, 2.26, PZ + 57.59, 0.41, 2.13, false, { kind: 'heavy_post2_8' }); // dense post
    addBox(M.neonGold, PX + -79.96, 3.69, PZ + -76.26, 1.2, 0.3, 0.12, 1.79321, false, { kind: 'heavy_sign2_8' }); // signage plate
    addBox(M.concrete, PX + 121.39, 1.04, PZ + -39.71, 1.08, 1.80, 1.83, 2.90204, false, { kind: 'heavy_trim2_9' }); // dense clutter block
    addCyl(M.steel, PX + 115.39, 1.28, PZ + 78.01, 0.28, 2.64, false, { kind: 'heavy_post2_9' }); // dense post
    addBox(M.neonGold, PX + 54.98, 4.73, PZ + 64.51, 1.2, 0.3, 0.12, 0.31422, false, { kind: 'heavy_sign2_9' }); // signage plate
    addBox(M.concrete, PX + -42.91, 8.53, PZ + 88.24, 1.78, 1.98, 1.93, 2.81558, false, { kind: 'heavy_trim2_10' }); // dense clutter block
    addCyl(M.steel, PX + 60.23, 5.95, PZ + 80.26, 0.58, 2.33, false, { kind: 'heavy_post2_10' }); // dense post
    addBox(M.neonGold, PX + -46.83, 2.75, PZ + -57.55, 1.2, 0.3, 0.12, 1.83655, false, { kind: 'heavy_sign2_10' }); // signage plate
    addBox(M.concrete, PX + -96.33, 3.90, PZ + 60.41, 1.79, 1.17, 2.46, 2.65960, false, { kind: 'heavy_trim2_11' }); // dense clutter block
    addCyl(M.steel, PX + 94.67, 5.66, PZ + -28.12, 0.60, 1.18, false, { kind: 'heavy_post2_11' }); // dense post
    addBox(M.neonGold, PX + 145.28, 1.09, PZ + 46.02, 1.2, 0.3, 0.12, 1.40832, false, { kind: 'heavy_sign2_11' }); // signage plate
    addBox(M.concrete, PX + 133.31, 2.37, PZ + 74.28, 2.61, 0.91, 2.90, 2.19281, false, { kind: 'heavy_trim2_12' }); // dense clutter block
    addCyl(M.steel, PX + 81.79, 2.65, PZ + -66.87, 0.20, 2.02, false, { kind: 'heavy_post2_12' }); // dense post
    addBox(M.neonGold, PX + -29.14, 3.34, PZ + -11.62, 1.2, 0.3, 0.12, 0.41634, false, { kind: 'heavy_sign2_12' }); // signage plate
    addBox(M.concrete, PX + 44.94, 8.32, PZ + 45.83, 1.04, 0.62, 0.62, 2.65332, false, { kind: 'heavy_trim2_13' }); // dense clutter block
    addCyl(M.steel, PX + -109.55, 2.02, PZ + -50.56, 0.49, 1.76, false, { kind: 'heavy_post2_13' }); // dense post
    addBox(M.neonGold, PX + 119.12, 3.71, PZ + -5.88, 1.2, 0.3, 0.12, 1.51565, false, { kind: 'heavy_sign2_13' }); // signage plate
    addBox(M.concrete, PX + 42.33, 10.46, PZ + 75.15, 2.68, 1.90, 2.45, 2.50612, false, { kind: 'heavy_trim2_14' }); // dense clutter block
    addCyl(M.steel, PX + -115.15, 3.38, PZ + 60.25, 0.37, 2.83, false, { kind: 'heavy_post2_14' }); // dense post
    addBox(M.neonGold, PX + -123.83, 5.29, PZ + 65.68, 1.2, 0.3, 0.12, 0.69825, false, { kind: 'heavy_sign2_14' }); // signage plate
    addBox(M.concrete, PX + 68.79, 6.31, PZ + -27.13, 1.51, 0.60, 2.33, 1.40240, false, { kind: 'heavy_trim2_15' }); // dense clutter block
    addCyl(M.steel, PX + -71.83, 2.56, PZ + 67.39, 0.41, 1.09, false, { kind: 'heavy_post2_15' }); // dense post
    addBox(M.neonGold, PX + -28.89, 7.78, PZ + 59.16, 1.2, 0.3, 0.12, 1.00016, false, { kind: 'heavy_sign2_15' }); // signage plate
    addBox(M.concrete, PX + -32.74, 9.81, PZ + -77.73, 0.72, 1.02, 1.76, 2.81911, false, { kind: 'heavy_trim2_16' }); // dense clutter block
    addCyl(M.steel, PX + 147.06, 3.37, PZ + 5.33, 0.43, 2.77, false, { kind: 'heavy_post2_16' }); // dense post
    addBox(M.neonGold, PX + 44.37, 4.26, PZ + 73.10, 1.2, 0.3, 0.12, 1.94033, false, { kind: 'heavy_sign2_16' }); // signage plate
    addBox(M.concrete, PX + -77.58, 8.44, PZ + -59.81, 2.90, 1.13, 1.23, 0.13451, false, { kind: 'heavy_trim2_17' }); // dense clutter block
    addCyl(M.steel, PX + 120.13, 1.39, PZ + -33.28, 0.58, 1.81, false, { kind: 'heavy_post2_17' }); // dense post
    addBox(M.neonGold, PX + 50.91, 7.89, PZ + 19.32, 1.2, 0.3, 0.12, 1.79257, false, { kind: 'heavy_sign2_17' }); // signage plate
    addBox(M.concrete, PX + 86.30, 5.02, PZ + -75.89, 1.67, 0.61, 1.71, 1.92802, false, { kind: 'heavy_trim2_18' }); // dense clutter block
    addCyl(M.steel, PX + 131.56, 0.61, PZ + -1.65, 0.29, 1.58, false, { kind: 'heavy_post2_18' }); // dense post
    addBox(M.neonGold, PX + -66.00, 1.44, PZ + 32.61, 1.2, 0.3, 0.12, 1.41178, false, { kind: 'heavy_sign2_18' }); // signage plate
    addBox(M.concrete, PX + 91.02, 1.12, PZ + 45.56, 1.22, 0.60, 2.50, 0.56238, false, { kind: 'heavy_trim2_19' }); // dense clutter block
    addCyl(M.steel, PX + -40.62, 3.38, PZ + -83.28, 0.33, 2.18, false, { kind: 'heavy_post2_19' }); // dense post
    addBox(M.neonGold, PX + 37.35, 1.84, PZ + -44.99, 1.2, 0.3, 0.12, 0.42732, false, { kind: 'heavy_sign2_19' }); // signage plate
    addBox(M.concrete, PX + -88.81, 1.45, PZ + 32.60, 0.70, 1.30, 2.75, 0.49135, false, { kind: 'heavy_trim2_20' }); // dense clutter block
    addCyl(M.steel, PX + 55.06, 4.29, PZ + -26.13, 0.33, 1.60, false, { kind: 'heavy_post2_20' }); // dense post
    addBox(M.neonGold, PX + 80.06, 2.86, PZ + -3.07, 1.2, 0.3, 0.12, 2.11396, false, { kind: 'heavy_sign2_20' }); // signage plate
    addBox(M.concrete, PX + 87.65, 10.14, PZ + -5.54, 2.43, 0.90, 1.46, 2.21719, false, { kind: 'heavy_trim2_21' }); // dense clutter block
    addCyl(M.steel, PX + 96.85, 2.72, PZ + 46.91, 0.50, 2.88, false, { kind: 'heavy_post2_21' }); // dense post
    addBox(M.neonGold, PX + -78.20, 1.31, PZ + -73.19, 1.2, 0.3, 0.12, 2.99259, false, { kind: 'heavy_sign2_21' }); // signage plate
    addBox(M.concrete, PX + 94.32, 5.28, PZ + 19.96, 1.07, 1.80, 1.76, 2.20609, false, { kind: 'heavy_trim2_22' }); // dense clutter block
    addCyl(M.steel, PX + 117.15, 2.85, PZ + -42.24, 0.21, 1.79, false, { kind: 'heavy_post2_22' }); // dense post
    addBox(M.neonGold, PX + -81.46, 1.09, PZ + -3.81, 1.2, 0.3, 0.12, 1.54014, false, { kind: 'heavy_sign2_22' }); // signage plate
    addBox(M.concrete, PX + 125.20, 10.48, PZ + 58.12, 2.48, 1.78, 1.87, 0.44492, false, { kind: 'heavy_trim2_23' }); // dense clutter block
    addCyl(M.steel, PX + -6.95, 3.95, PZ + 13.97, 0.33, 1.09, false, { kind: 'heavy_post2_23' }); // dense post
    addBox(M.neonGold, PX + -132.28, 5.68, PZ + 73.24, 1.2, 0.3, 0.12, 1.73689, false, { kind: 'heavy_sign2_23' }); // signage plate
    addBox(M.concrete, PX + -66.79, 11.10, PZ + -74.59, 1.37, 0.91, 0.64, 1.32793, false, { kind: 'heavy_trim2_24' }); // dense clutter block
    addCyl(M.steel, PX + 6.95, 2.95, PZ + -10.12, 0.26, 2.25, false, { kind: 'heavy_post2_24' }); // dense post
    addBox(M.neonGold, PX + -27.37, 4.49, PZ + 0.09, 1.2, 0.3, 0.12, 0.88809, false, { kind: 'heavy_sign2_24' }); // signage plate
    addBox(M.concrete, PX + -106.67, 1.21, PZ + -11.80, 2.32, 0.63, 1.63, 1.57592, false, { kind: 'heavy_trim2_25' }); // dense clutter block
    addCyl(M.steel, PX + -43.17, 1.19, PZ + 20.20, 0.28, 1.00, false, { kind: 'heavy_post2_25' }); // dense post
    addBox(M.neonGold, PX + -44.22, 4.70, PZ + 85.39, 1.2, 0.3, 0.12, 0.90069, false, { kind: 'heavy_sign2_25' }); // signage plate
    addBox(M.concrete, PX + -28.99, 2.85, PZ + -88.82, 1.73, 1.93, 1.41, 2.72179, false, { kind: 'heavy_trim2_26' }); // dense clutter block
    addCyl(M.steel, PX + -141.55, 3.12, PZ + 20.18, 0.31, 2.34, false, { kind: 'heavy_post2_26' }); // dense post
    addBox(M.neonGold, PX + -65.36, 3.07, PZ + -11.34, 1.2, 0.3, 0.12, 1.49844, false, { kind: 'heavy_sign2_26' }); // signage plate
    addBox(M.concrete, PX + 82.27, 10.60, PZ + 85.82, 2.19, 1.45, 1.49, 1.84083, false, { kind: 'heavy_trim2_27' }); // dense clutter block
    addCyl(M.steel, PX + 106.99, 5.28, PZ + 34.80, 0.54, 2.31, false, { kind: 'heavy_post2_27' }); // dense post
    addBox(M.neonGold, PX + -23.41, 2.07, PZ + -15.27, 1.2, 0.3, 0.12, 0.43252, false, { kind: 'heavy_sign2_27' }); // signage plate
    addBox(M.concrete, PX + -142.63, 4.01, PZ + -57.79, 1.95, 1.95, 0.64, 2.14385, false, { kind: 'heavy_trim2_28' }); // dense clutter block
    addCyl(M.steel, PX + 83.88, 5.10, PZ + 77.97, 0.47, 1.29, false, { kind: 'heavy_post2_28' }); // dense post
    addBox(M.neonGold, PX + -58.50, 1.74, PZ + -84.07, 1.2, 0.3, 0.12, 1.87645, false, { kind: 'heavy_sign2_28' }); // signage plate
    addBox(M.concrete, PX + -8.64, 8.23, PZ + -6.94, 2.76, 1.93, 2.64, 2.22460, false, { kind: 'heavy_trim2_29' }); // dense clutter block
    addCyl(M.steel, PX + 137.23, 3.91, PZ + -63.92, 0.23, 2.94, false, { kind: 'heavy_post2_29' }); // dense post
    addBox(M.neonGold, PX + 33.86, 3.03, PZ + 25.50, 1.2, 0.3, 0.12, 2.41545, false, { kind: 'heavy_sign2_29' }); // signage plate
    addBox(M.concrete, PX + 131.90, 7.26, PZ + -26.33, 1.81, 1.59, 2.22, 2.55213, false, { kind: 'heavy_trim2_30' }); // dense clutter block
    addCyl(M.steel, PX + 79.12, 0.68, PZ + -18.03, 0.22, 2.63, false, { kind: 'heavy_post2_30' }); // dense post
    addBox(M.neonGold, PX + 135.04, 4.22, PZ + 78.40, 1.2, 0.3, 0.12, 0.21518, false, { kind: 'heavy_sign2_30' }); // signage plate
    addBox(M.concrete, PX + 98.09, 4.56, PZ + -78.92, 1.50, 1.03, 1.15, 1.85369, false, { kind: 'heavy_trim2_31' }); // dense clutter block
    addCyl(M.steel, PX + -109.03, 0.71, PZ + 61.25, 0.38, 1.50, false, { kind: 'heavy_post2_31' }); // dense post
    addBox(M.neonGold, PX + -23.26, 4.56, PZ + 89.91, 1.2, 0.3, 0.12, 1.73878, false, { kind: 'heavy_sign2_31' }); // signage plate
    addBox(M.concrete, PX + 129.52, 2.03, PZ + -47.17, 2.49, 1.99, 1.10, 1.38087, false, { kind: 'heavy_trim2_32' }); // dense clutter block
    addCyl(M.steel, PX + -144.68, 0.75, PZ + 88.09, 0.38, 2.99, false, { kind: 'heavy_post2_32' }); // dense post
    addBox(M.neonGold, PX + 107.08, 2.43, PZ + 54.94, 1.2, 0.3, 0.12, 0.48901, false, { kind: 'heavy_sign2_32' }); // signage plate
    addBox(M.concrete, PX + -70.18, 6.91, PZ + -43.49, 1.29, 0.59, 1.74, 1.90436, false, { kind: 'heavy_trim2_33' }); // dense clutter block
    addCyl(M.steel, PX + 10.66, 5.73, PZ + 71.21, 0.40, 1.96, false, { kind: 'heavy_post2_33' }); // dense post
    addBox(M.neonGold, PX + 54.34, 7.34, PZ + 0.39, 1.2, 0.3, 0.12, 3.13189, false, { kind: 'heavy_sign2_33' }); // signage plate
    addBox(M.concrete, PX + -22.72, 11.29, PZ + 68.62, 1.69, 1.27, 0.82, 0.23708, false, { kind: 'heavy_trim2_34' }); // dense clutter block
    addCyl(M.steel, PX + -64.60, 2.26, PZ + -32.95, 0.22, 2.45, false, { kind: 'heavy_post2_34' }); // dense post
    addBox(M.neonGold, PX + 76.76, 6.26, PZ + 62.20, 1.2, 0.3, 0.12, 0.42457, false, { kind: 'heavy_sign2_34' }); // signage plate
    addBox(M.concrete, PX + -60.50, 11.42, PZ + 68.95, 2.60, 1.32, 2.23, 0.36673, false, { kind: 'heavy_trim2_35' }); // dense clutter block
    addCyl(M.steel, PX + 120.74, 3.33, PZ + 71.29, 0.55, 1.67, false, { kind: 'heavy_post2_35' }); // dense post
    addBox(M.neonGold, PX + 121.97, 4.99, PZ + -89.77, 1.2, 0.3, 0.12, 0.80771, false, { kind: 'heavy_sign2_35' }); // signage plate
    addBox(M.concrete, PX + 53.91, 7.72, PZ + 67.85, 2.72, 0.53, 2.61, 1.10046, false, { kind: 'heavy_trim2_36' }); // dense clutter block
    addCyl(M.steel, PX + 110.77, 5.38, PZ + 53.08, 0.50, 1.56, false, { kind: 'heavy_post2_36' }); // dense post
    addBox(M.neonGold, PX + 20.40, 6.56, PZ + 4.64, 1.2, 0.3, 0.12, 2.62547, false, { kind: 'heavy_sign2_36' }); // signage plate
    addBox(M.concrete, PX + -9.01, 5.11, PZ + 18.58, 2.57, 1.46, 0.62, 2.77587, false, { kind: 'heavy_trim2_37' }); // dense clutter block
    addCyl(M.steel, PX + -9.29, 1.60, PZ + 55.08, 0.49, 2.03, false, { kind: 'heavy_post2_37' }); // dense post
    addBox(M.neonGold, PX + -23.56, 7.16, PZ + 64.49, 1.2, 0.3, 0.12, 0.98990, false, { kind: 'heavy_sign2_37' }); // signage plate
    addBox(M.concrete, PX + -96.03, 9.93, PZ + 60.49, 0.90, 1.23, 1.64, 0.29881, false, { kind: 'heavy_trim2_38' }); // dense clutter block
    addCyl(M.steel, PX + -142.34, 2.97, PZ + -14.76, 0.36, 2.85, false, { kind: 'heavy_post2_38' }); // dense post
    addBox(M.neonGold, PX + -6.73, 3.21, PZ + 60.67, 1.2, 0.3, 0.12, 1.82514, false, { kind: 'heavy_sign2_38' }); // signage plate
    addBox(M.concrete, PX + 54.93, 9.22, PZ + -72.71, 0.97, 1.55, 2.82, 0.24351, false, { kind: 'heavy_trim2_39' }); // dense clutter block
    addCyl(M.steel, PX + 91.17, 0.57, PZ + -29.68, 0.50, 1.29, false, { kind: 'heavy_post2_39' }); // dense post
    addBox(M.neonGold, PX + 20.63, 1.49, PZ + -2.98, 1.2, 0.3, 0.12, 2.18302, false, { kind: 'heavy_sign2_39' }); // signage plate
    addBox(M.concrete, PX + 5.15, 4.53, PZ + 15.34, 2.86, 1.25, 1.13, 0.76034, false, { kind: 'heavy_trim2_40' }); // dense clutter block
    addCyl(M.steel, PX + 138.93, 3.19, PZ + 10.40, 0.29, 1.51, false, { kind: 'heavy_post2_40' }); // dense post
    addBox(M.neonGold, PX + -142.66, 3.04, PZ + 52.29, 1.2, 0.3, 0.12, 2.35329, false, { kind: 'heavy_sign2_40' }); // signage plate
    addBox(M.concrete, PX + -22.41, 3.62, PZ + -12.15, 2.86, 1.02, 1.91, 1.94253, false, { kind: 'heavy_trim2_41' }); // dense clutter block
    addCyl(M.steel, PX + -73.26, 3.68, PZ + 7.31, 0.29, 1.57, false, { kind: 'heavy_post2_41' }); // dense post
    addBox(M.neonGold, PX + -34.12, 5.43, PZ + 38.59, 1.2, 0.3, 0.12, 0.21724, false, { kind: 'heavy_sign2_41' }); // signage plate
    addBox(M.concrete, PX + -128.41, 11.09, PZ + 26.52, 2.00, 1.13, 1.47, 0.90642, false, { kind: 'heavy_trim2_42' }); // dense clutter block
    addCyl(M.steel, PX + 8.81, 0.52, PZ + -10.97, 0.57, 2.89, false, { kind: 'heavy_post2_42' }); // dense post
    addBox(M.neonGold, PX + 32.93, 4.61, PZ + -41.11, 1.2, 0.3, 0.12, 1.34400, false, { kind: 'heavy_sign2_42' }); // signage plate
    addBox(M.concrete, PX + -139.21, 3.88, PZ + 28.99, 2.87, 0.65, 2.98, 2.30449, false, { kind: 'heavy_trim2_43' }); // dense clutter block
    addCyl(M.steel, PX + 27.09, 1.86, PZ + -7.56, 0.48, 1.74, false, { kind: 'heavy_post2_43' }); // dense post
    addBox(M.neonGold, PX + 57.04, 7.21, PZ + 66.24, 1.2, 0.3, 0.12, 2.04056, false, { kind: 'heavy_sign2_43' }); // signage plate
    addBox(M.concrete, PX + 53.28, 2.44, PZ + -78.51, 1.72, 1.59, 2.49, 1.15451, false, { kind: 'heavy_trim2_44' }); // dense clutter block
    addCyl(M.steel, PX + -1.67, 2.71, PZ + 4.23, 0.27, 2.16, false, { kind: 'heavy_post2_44' }); // dense post
    addBox(M.neonGold, PX + -9.16, 3.64, PZ + -35.54, 1.2, 0.3, 0.12, 2.72773, false, { kind: 'heavy_sign2_44' }); // signage plate
    addBox(M.concrete, PX + -50.46, 7.25, PZ + -33.99, 1.41, 1.69, 1.36, 0.07203, false, { kind: 'heavy_trim2_45' }); // dense clutter block
    addCyl(M.steel, PX + -109.80, 2.84, PZ + -32.18, 0.38, 1.99, false, { kind: 'heavy_post2_45' }); // dense post
    addBox(M.neonGold, PX + -59.67, 6.31, PZ + -8.01, 1.2, 0.3, 0.12, 0.73278, false, { kind: 'heavy_sign2_45' }); // signage plate
    addBox(M.concrete, PX + 73.76, 11.26, PZ + -65.75, 2.90, 1.11, 1.92, 2.06509, false, { kind: 'heavy_trim2_46' }); // dense clutter block
    addCyl(M.steel, PX + -107.52, 4.86, PZ + 53.01, 0.28, 2.78, false, { kind: 'heavy_post2_46' }); // dense post
    addBox(M.neonGold, PX + -97.76, 6.06, PZ + -16.62, 1.2, 0.3, 0.12, 1.13455, false, { kind: 'heavy_sign2_46' }); // signage plate
    addBox(M.concrete, PX + -43.46, 7.09, PZ + 69.48, 0.71, 0.58, 0.86, 2.47521, false, { kind: 'heavy_trim2_47' }); // dense clutter block
    addCyl(M.steel, PX + -70.33, 1.86, PZ + 65.05, 0.48, 2.65, false, { kind: 'heavy_post2_47' }); // dense post
    addBox(M.neonGold, PX + 128.19, 4.14, PZ + 65.24, 1.2, 0.3, 0.12, 2.65727, false, { kind: 'heavy_sign2_47' }); // signage plate
    addBox(M.concrete, PX + -58.74, 1.70, PZ + -23.17, 2.80, 0.74, 1.93, 1.02318, false, { kind: 'heavy_trim2_48' }); // dense clutter block
    addCyl(M.steel, PX + 33.20, 3.08, PZ + 30.37, 0.51, 2.42, false, { kind: 'heavy_post2_48' }); // dense post
    addBox(M.neonGold, PX + 109.08, 3.84, PZ + 34.31, 1.2, 0.3, 0.12, 0.25376, false, { kind: 'heavy_sign2_48' }); // signage plate
    addBox(M.concrete, PX + 16.56, 8.48, PZ + 64.65, 2.13, 1.26, 2.72, 1.81914, false, { kind: 'heavy_trim2_49' }); // dense clutter block
    addCyl(M.steel, PX + -79.02, 3.25, PZ + 1.79, 0.41, 1.77, false, { kind: 'heavy_post2_49' }); // dense post
    addBox(M.neonGold, PX + 120.00, 3.73, PZ + -3.90, 1.2, 0.3, 0.12, 3.09737, false, { kind: 'heavy_sign2_49' }); // signage plate
    addBox(M.concrete, PX + -6.14, 1.72, PZ + -67.59, 2.03, 1.02, 1.77, 2.41767, false, { kind: 'heavy_trim2_50' }); // dense clutter block
    addCyl(M.steel, PX + 32.34, 0.51, PZ + 62.96, 0.56, 2.89, false, { kind: 'heavy_post2_50' }); // dense post
    addBox(M.neonGold, PX + -75.64, 6.11, PZ + 35.93, 1.2, 0.3, 0.12, 3.10226, false, { kind: 'heavy_sign2_50' }); // signage plate
    addBox(M.concrete, PX + 40.04, 6.06, PZ + 44.88, 2.99, 0.98, 1.01, 0.04452, false, { kind: 'heavy_trim2_51' }); // dense clutter block
    addCyl(M.steel, PX + -81.20, 2.68, PZ + -14.39, 0.38, 2.46, false, { kind: 'heavy_post2_51' }); // dense post
    addBox(M.neonGold, PX + 59.54, 5.66, PZ + 48.75, 1.2, 0.3, 0.12, 1.14210, false, { kind: 'heavy_sign2_51' }); // signage plate
    addBox(M.concrete, PX + 136.66, 9.18, PZ + -15.85, 2.26, 1.04, 2.63, 2.85510, false, { kind: 'heavy_trim2_52' }); // dense clutter block
    addCyl(M.steel, PX + 107.30, 2.71, PZ + -45.51, 0.32, 2.47, false, { kind: 'heavy_post2_52' }); // dense post
    addBox(M.neonGold, PX + 124.79, 4.67, PZ + 6.47, 1.2, 0.3, 0.12, 0.44794, false, { kind: 'heavy_sign2_52' }); // signage plate
    addBox(M.concrete, PX + -123.10, 11.60, PZ + 40.65, 0.62, 1.83, 0.83, 1.79181, false, { kind: 'heavy_trim2_53' }); // dense clutter block
    addCyl(M.steel, PX + 46.84, 5.88, PZ + -81.84, 0.22, 1.48, false, { kind: 'heavy_post2_53' }); // dense post
    addBox(M.neonGold, PX + 131.84, 5.27, PZ + 87.43, 1.2, 0.3, 0.12, 3.13972, false, { kind: 'heavy_sign2_53' }); // signage plate
    addBox(M.concrete, PX + 44.61, 3.29, PZ + -18.18, 2.70, 1.57, 0.71, 2.88106, false, { kind: 'heavy_trim2_54' }); // dense clutter block
    addCyl(M.steel, PX + -99.33, 1.22, PZ + -77.75, 0.37, 1.71, false, { kind: 'heavy_post2_54' }); // dense post
    addBox(M.neonGold, PX + -27.11, 6.80, PZ + 64.82, 1.2, 0.3, 0.12, 2.72507, false, { kind: 'heavy_sign2_54' }); // signage plate
    addBox(M.concrete, PX + -78.29, 3.72, PZ + -27.11, 2.47, 1.55, 0.78, 1.98144, false, { kind: 'heavy_trim2_55' }); // dense clutter block
    addCyl(M.steel, PX + -36.85, 4.87, PZ + 88.48, 0.48, 2.13, false, { kind: 'heavy_post2_55' }); // dense post
    addBox(M.neonGold, PX + -62.13, 3.78, PZ + -63.24, 1.2, 0.3, 0.12, 1.86918, false, { kind: 'heavy_sign2_55' }); // signage plate
    addBox(M.concrete, PX + -70.02, 0.83, PZ + 9.38, 1.10, 0.75, 2.89, 0.53777, false, { kind: 'heavy_trim2_56' }); // dense clutter block
    addCyl(M.steel, PX + -116.64, 5.96, PZ + -22.48, 0.30, 1.71, false, { kind: 'heavy_post2_56' }); // dense post
    addBox(M.neonGold, PX + -67.26, 6.60, PZ + -22.71, 1.2, 0.3, 0.12, 2.95662, false, { kind: 'heavy_sign2_56' }); // signage plate
    addBox(M.concrete, PX + 32.81, 0.80, PZ + 71.08, 0.78, 0.92, 1.14, 1.94700, false, { kind: 'heavy_trim2_57' }); // dense clutter block
    addCyl(M.steel, PX + 88.35, 4.07, PZ + -88.83, 0.57, 2.21, false, { kind: 'heavy_post2_57' }); // dense post
    addBox(M.neonGold, PX + 66.98, 7.30, PZ + -26.02, 1.2, 0.3, 0.12, 1.70282, false, { kind: 'heavy_sign2_57' }); // signage plate
    addBox(M.concrete, PX + -40.30, 9.45, PZ + -49.38, 1.71, 1.77, 0.94, 1.25682, false, { kind: 'heavy_trim2_58' }); // dense clutter block
    addCyl(M.steel, PX + -145.56, 4.26, PZ + 85.99, 0.51, 1.56, false, { kind: 'heavy_post2_58' }); // dense post
    addBox(M.neonGold, PX + -121.76, 7.55, PZ + 5.56, 1.2, 0.3, 0.12, 0.97954, false, { kind: 'heavy_sign2_58' }); // signage plate
    addBox(M.concrete, PX + 96.02, 7.11, PZ + -48.48, 2.63, 0.76, 2.19, 0.26052, false, { kind: 'heavy_trim2_59' }); // dense clutter block
    addCyl(M.steel, PX + -139.39, 4.10, PZ + 21.36, 0.26, 1.29, false, { kind: 'heavy_post2_59' }); // dense post
    addBox(M.neonGold, PX + -62.79, 1.52, PZ + -11.76, 1.2, 0.3, 0.12, 1.72306, false, { kind: 'heavy_sign2_59' }); // signage plate
    addBox(M.concrete, PX + -51.04, 8.28, PZ + 27.45, 2.79, 1.74, 2.38, 2.56957, false, { kind: 'heavy_trim2_60' }); // dense clutter block
    addCyl(M.steel, PX + 64.17, 1.05, PZ + -27.06, 0.28, 2.34, false, { kind: 'heavy_post2_60' }); // dense post
    addBox(M.neonGold, PX + 63.67, 2.80, PZ + 2.65, 1.2, 0.3, 0.12, 2.41082, false, { kind: 'heavy_sign2_60' }); // signage plate
    addBox(M.concrete, PX + -35.33, 3.90, PZ + 15.96, 1.02, 1.37, 2.98, 1.26656, false, { kind: 'heavy_trim2_61' }); // dense clutter block
    addCyl(M.steel, PX + 90.89, 1.16, PZ + -16.98, 0.37, 2.16, false, { kind: 'heavy_post2_61' }); // dense post
    addBox(M.neonGold, PX + 37.73, 5.95, PZ + -66.85, 1.2, 0.3, 0.12, 1.17718, false, { kind: 'heavy_sign2_61' }); // signage plate
    addBox(M.concrete, PX + 99.06, 6.35, PZ + -36.30, 1.88, 1.30, 1.25, 2.77913, false, { kind: 'heavy_trim2_62' }); // dense clutter block
    addCyl(M.steel, PX + -37.08, 4.26, PZ + 25.78, 0.55, 2.47, false, { kind: 'heavy_post2_62' }); // dense post
    addBox(M.neonGold, PX + 21.94, 6.77, PZ + -18.73, 1.2, 0.3, 0.12, 0.34272, false, { kind: 'heavy_sign2_62' }); // signage plate
    addBox(M.concrete, PX + 64.07, 2.40, PZ + 62.00, 2.26, 1.92, 0.93, 0.96352, false, { kind: 'heavy_trim2_63' }); // dense clutter block
    addCyl(M.steel, PX + 77.96, 4.39, PZ + -39.66, 0.38, 1.63, false, { kind: 'heavy_post2_63' }); // dense post
    addBox(M.neonGold, PX + -70.94, 7.20, PZ + -30.75, 1.2, 0.3, 0.12, 1.26487, false, { kind: 'heavy_sign2_63' }); // signage plate
    addBox(M.concrete, PX + 119.30, 4.82, PZ + 85.92, 2.65, 1.83, 1.53, 2.88348, false, { kind: 'heavy_trim2_64' }); // dense clutter block
    addCyl(M.steel, PX + 62.59, 1.38, PZ + 46.88, 0.49, 1.59, false, { kind: 'heavy_post2_64' }); // dense post
    addBox(M.neonGold, PX + 60.77, 7.81, PZ + -69.64, 1.2, 0.3, 0.12, 0.37578, false, { kind: 'heavy_sign2_64' }); // signage plate
    addBox(M.concrete, PX + 19.42, 5.77, PZ + -15.41, 2.77, 1.10, 1.41, 1.87099, false, { kind: 'heavy_trim2_65' }); // dense clutter block
    addCyl(M.steel, PX + -134.70, 3.85, PZ + -66.85, 0.24, 2.36, false, { kind: 'heavy_post2_65' }); // dense post
    addBox(M.neonGold, PX + 138.22, 7.91, PZ + 13.31, 1.2, 0.3, 0.12, 0.61205, false, { kind: 'heavy_sign2_65' }); // signage plate
    addBox(M.concrete, PX + 98.30, 10.84, PZ + 68.09, 1.98, 1.43, 0.80, 0.64514, false, { kind: 'heavy_trim2_66' }); // dense clutter block
    addCyl(M.steel, PX + 26.77, 2.57, PZ + 62.33, 0.32, 1.69, false, { kind: 'heavy_post2_66' }); // dense post
    addBox(M.neonGold, PX + 90.31, 5.80, PZ + -63.93, 1.2, 0.3, 0.12, 0.39891, false, { kind: 'heavy_sign2_66' }); // signage plate
    addBox(M.concrete, PX + 116.48, 4.70, PZ + 83.43, 0.63, 1.52, 2.85, 1.95418, false, { kind: 'heavy_trim2_67' }); // dense clutter block
    addCyl(M.steel, PX + 106.83, 3.07, PZ + 23.05, 0.54, 1.97, false, { kind: 'heavy_post2_67' }); // dense post
    addBox(M.neonGold, PX + -127.28, 6.28, PZ + 19.08, 1.2, 0.3, 0.12, 0.50976, false, { kind: 'heavy_sign2_67' }); // signage plate
    addBox(M.concrete, PX + -75.41, 9.31, PZ + 37.23, 2.03, 0.75, 0.89, 0.52597, false, { kind: 'heavy_trim2_68' }); // dense clutter block
    addCyl(M.steel, PX + -24.61, 5.76, PZ + 61.52, 0.54, 2.71, false, { kind: 'heavy_post2_68' }); // dense post
    addBox(M.neonGold, PX + 5.64, 5.43, PZ + -83.92, 1.2, 0.3, 0.12, 2.54844, false, { kind: 'heavy_sign2_68' }); // signage plate
    addBox(M.concrete, PX + 135.18, 2.05, PZ + -70.45, 1.55, 1.88, 2.61, 1.35300, false, { kind: 'heavy_trim2_69' }); // dense clutter block
    addCyl(M.steel, PX + -14.21, 2.33, PZ + -13.93, 0.56, 1.03, false, { kind: 'heavy_post2_69' }); // dense post
    addBox(M.neonGold, PX + 149.71, 1.16, PZ + -73.72, 1.2, 0.3, 0.12, 1.83864, false, { kind: 'heavy_sign2_69' }); // signage plate
    addBox(M.concrete, PX + 90.70, 4.01, PZ + -76.32, 2.88, 1.42, 0.95, 0.35702, false, { kind: 'heavy_trim2_70' }); // dense clutter block
    addCyl(M.steel, PX + 69.98, 4.65, PZ + -64.08, 0.59, 2.31, false, { kind: 'heavy_post2_70' }); // dense post
    addBox(M.neonGold, PX + -88.99, 4.77, PZ + 69.86, 1.2, 0.3, 0.12, 0.84708, false, { kind: 'heavy_sign2_70' }); // signage plate
    addBox(M.concrete, PX + -99.95, 7.93, PZ + -80.70, 2.33, 0.64, 2.40, 2.78893, false, { kind: 'heavy_trim2_71' }); // dense clutter block
    addCyl(M.steel, PX + -26.73, 4.03, PZ + 9.53, 0.43, 1.13, false, { kind: 'heavy_post2_71' }); // dense post
    addBox(M.neonGold, PX + 133.44, 4.87, PZ + -14.16, 1.2, 0.3, 0.12, 1.73253, false, { kind: 'heavy_sign2_71' }); // signage plate
    addBox(M.concrete, PX + -128.81, 6.45, PZ + -34.05, 1.55, 1.83, 1.72, 1.34911, false, { kind: 'heavy_trim2_72' }); // dense clutter block
    addCyl(M.steel, PX + 108.28, 1.03, PZ + -2.70, 0.41, 2.24, false, { kind: 'heavy_post2_72' }); // dense post
    addBox(M.neonGold, PX + -15.51, 3.09, PZ + 54.04, 1.2, 0.3, 0.12, 0.77287, false, { kind: 'heavy_sign2_72' }); // signage plate
    addBox(M.concrete, PX + 17.48, 8.28, PZ + 55.72, 2.51, 1.52, 1.55, 1.37657, false, { kind: 'heavy_trim2_73' }); // dense clutter block
    addCyl(M.steel, PX + 48.80, 2.72, PZ + 36.53, 0.23, 2.72, false, { kind: 'heavy_post2_73' }); // dense post
    addBox(M.neonGold, PX + -50.58, 2.38, PZ + 60.80, 1.2, 0.3, 0.12, 2.61215, false, { kind: 'heavy_sign2_73' }); // signage plate
    addBox(M.concrete, PX + -117.14, 9.45, PZ + 4.32, 1.38, 1.21, 1.88, 0.13510, false, { kind: 'heavy_trim2_74' }); // dense clutter block
    addCyl(M.steel, PX + -17.42, 4.74, PZ + 55.58, 0.49, 1.62, false, { kind: 'heavy_post2_74' }); // dense post
    addBox(M.neonGold, PX + 144.06, 4.71, PZ + 10.14, 1.2, 0.3, 0.12, 0.66252, false, { kind: 'heavy_sign2_74' }); // signage plate
    addBox(M.concrete, PX + 50.42, 7.37, PZ + -50.42, 1.48, 1.25, 1.72, 0.62094, false, { kind: 'heavy_trim2_75' }); // dense clutter block
    addCyl(M.steel, PX + 108.71, 5.06, PZ + -72.93, 0.21, 1.04, false, { kind: 'heavy_post2_75' }); // dense post
    addBox(M.neonGold, PX + 130.88, 3.15, PZ + 28.64, 1.2, 0.3, 0.12, 2.78012, false, { kind: 'heavy_sign2_75' }); // signage plate
    addBox(M.concrete, PX + -100.35, 7.88, PZ + 68.32, 1.12, 1.13, 2.20, 1.64731, false, { kind: 'heavy_trim2_76' }); // dense clutter block
    addCyl(M.steel, PX + 25.16, 3.57, PZ + 76.80, 0.48, 2.05, false, { kind: 'heavy_post2_76' }); // dense post
    addBox(M.neonGold, PX + 145.93, 7.83, PZ + 1.40, 1.2, 0.3, 0.12, 1.07803, false, { kind: 'heavy_sign2_76' }); // signage plate
    addBox(M.concrete, PX + 145.32, 2.74, PZ + -60.09, 0.80, 1.41, 2.36, 1.26314, false, { kind: 'heavy_trim2_77' }); // dense clutter block
    addCyl(M.steel, PX + -125.67, 3.37, PZ + -41.37, 0.44, 1.12, false, { kind: 'heavy_post2_77' }); // dense post
    addBox(M.neonGold, PX + -41.59, 3.98, PZ + -48.01, 1.2, 0.3, 0.12, 3.04891, false, { kind: 'heavy_sign2_77' }); // signage plate
    addBox(M.concrete, PX + 145.65, 8.51, PZ + 54.39, 1.79, 1.29, 1.53, 2.68968, false, { kind: 'heavy_trim2_78' }); // dense clutter block
    addCyl(M.steel, PX + 58.17, 3.44, PZ + -63.05, 0.51, 1.51, false, { kind: 'heavy_post2_78' }); // dense post
    addBox(M.neonGold, PX + 124.05, 1.74, PZ + 0.41, 1.2, 0.3, 0.12, 0.99308, false, { kind: 'heavy_sign2_78' }); // signage plate
    addBox(M.concrete, PX + -16.96, 8.57, PZ + -31.98, 2.16, 1.60, 1.16, 2.88037, false, { kind: 'heavy_trim2_79' }); // dense clutter block
    addCyl(M.steel, PX + 83.63, 3.37, PZ + 70.58, 0.55, 2.15, false, { kind: 'heavy_post2_79' }); // dense post
    addBox(M.neonGold, PX + -13.77, 5.37, PZ + 57.14, 1.2, 0.3, 0.12, 0.64922, false, { kind: 'heavy_sign2_79' }); // signage plate
  }
  // ===== MODULE H: perimeter security fence + floodlight towers + patrol path =====
  addBox(M.steel, PX + -73.51, 1.6, PZ + 94.01, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_0' }); // fence post
  addBox(M.signalHousing, PX + 71.31, 2.9, PZ + 95.97, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_0' }); // fence rail
  addBox(M.neonPink, PX + 129.72, 3.35, PZ + 94.89, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_0' }); // fence sensor
  addBox(M.steel, PX + 20.35, 1.6, PZ + 95.59, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_1' }); // fence post
  addBox(M.signalHousing, PX + 115.08, 2.9, PZ + 93.53, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_1' }); // fence rail
  addBox(M.neonPink, PX + 150.53, 3.35, PZ + 94.87, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_1' }); // fence sensor
  addBox(M.steel, PX + 28.79, 1.6, PZ + 98.81, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_2' }); // fence post
  addBox(M.signalHousing, PX + -132.43, 2.9, PZ + 95.31, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_2' }); // fence rail
  addBox(M.neonPink, PX + -154.49, 3.35, PZ + 98.23, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_2' }); // fence sensor
  addBox(M.steel, PX + -125.30, 1.6, PZ + 94.14, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_3' }); // fence post
  addBox(M.signalHousing, PX + -107.45, 2.9, PZ + 97.23, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_3' }); // fence rail
  addBox(M.neonPink, PX + -130.77, 3.35, PZ + 97.75, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_3' }); // fence sensor
  addBox(M.steel, PX + -31.89, 1.6, PZ + 94.06, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_4' }); // fence post
  addBox(M.signalHousing, PX + -99.69, 2.9, PZ + 98.60, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_4' }); // fence rail
  addBox(M.neonPink, PX + 127.76, 3.35, PZ + 97.43, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_4' }); // fence sensor
  addBox(M.steel, PX + 133.37, 1.6, PZ + 95.68, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_5' }); // fence post
  addBox(M.signalHousing, PX + -97.65, 2.9, PZ + 95.13, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_5' }); // fence rail
  addBox(M.neonPink, PX + -134.45, 3.35, PZ + 95.27, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_5' }); // fence sensor
  addBox(M.steel, PX + -64.49, 1.6, PZ + 94.32, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_6' }); // fence post
  addBox(M.signalHousing, PX + 32.22, 2.9, PZ + 96.74, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_6' }); // fence rail
  addBox(M.neonPink, PX + -124.78, 3.35, PZ + 93.83, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_6' }); // fence sensor
  addBox(M.steel, PX + 0.20, 1.6, PZ + 97.35, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_7' }); // fence post
  addBox(M.signalHousing, PX + 36.10, 2.9, PZ + 95.50, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_7' }); // fence rail
  addBox(M.neonPink, PX + -9.56, 3.35, PZ + 96.26, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_7' }); // fence sensor
  addBox(M.steel, PX + 144.49, 1.6, PZ + 96.59, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_8' }); // fence post
  addBox(M.signalHousing, PX + -81.21, 2.9, PZ + 95.55, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_8' }); // fence rail
  addBox(M.neonPink, PX + -12.78, 3.35, PZ + 97.02, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_8' }); // fence sensor
  addBox(M.steel, PX + -127.02, 1.6, PZ + 97.69, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_9' }); // fence post
  addBox(M.signalHousing, PX + -154.20, 2.9, PZ + 93.72, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_9' }); // fence rail
  addBox(M.neonPink, PX + 107.80, 3.35, PZ + 93.03, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_9' }); // fence sensor
  addBox(M.steel, PX + -51.31, 1.6, PZ + 94.86, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_10' }); // fence post
  addBox(M.signalHousing, PX + -90.97, 2.9, PZ + 96.76, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_10' }); // fence rail
  addBox(M.neonPink, PX + -129.42, 3.35, PZ + 97.30, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_10' }); // fence sensor
  addBox(M.steel, PX + -104.12, 1.6, PZ + 93.15, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_11' }); // fence post
  addBox(M.signalHousing, PX + 20.62, 2.9, PZ + 95.06, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_11' }); // fence rail
  addBox(M.neonPink, PX + 74.66, 3.35, PZ + 94.46, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_11' }); // fence sensor
  addBox(M.steel, PX + 62.79, 1.6, PZ + 93.09, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_12' }); // fence post
  addBox(M.signalHousing, PX + 135.06, 2.9, PZ + 94.55, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_12' }); // fence rail
  addBox(M.neonPink, PX + -51.83, 3.35, PZ + 97.92, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_12' }); // fence sensor
  addBox(M.steel, PX + -19.99, 1.6, PZ + 93.07, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_13' }); // fence post
  addBox(M.signalHousing, PX + -32.45, 2.9, PZ + 93.43, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_13' }); // fence rail
  addBox(M.neonPink, PX + 116.93, 3.35, PZ + 94.28, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_13' }); // fence sensor
  addBox(M.steel, PX + 5.38, 1.6, PZ + 98.14, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_14' }); // fence post
  addBox(M.signalHousing, PX + 63.17, 2.9, PZ + 94.76, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_14' }); // fence rail
  addBox(M.neonPink, PX + 13.86, 3.35, PZ + 98.52, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_14' }); // fence sensor
  addBox(M.steel, PX + 42.98, 1.6, PZ + 93.07, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_15' }); // fence post
  addBox(M.signalHousing, PX + -98.83, 2.9, PZ + 93.58, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_15' }); // fence rail
  addBox(M.neonPink, PX + -22.92, 3.35, PZ + 94.24, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_15' }); // fence sensor
  addBox(M.steel, PX + -20.07, 1.6, PZ + 97.02, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_16' }); // fence post
  addBox(M.signalHousing, PX + 28.62, 2.9, PZ + 95.71, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_16' }); // fence rail
  addBox(M.neonPink, PX + -62.56, 3.35, PZ + 98.99, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_16' }); // fence sensor
  addBox(M.steel, PX + -24.81, 1.6, PZ + 98.44, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_17' }); // fence post
  addBox(M.signalHousing, PX + -129.77, 2.9, PZ + 94.89, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_17' }); // fence rail
  addBox(M.neonPink, PX + -105.07, 3.35, PZ + 98.81, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_17' }); // fence sensor
  addBox(M.steel, PX + 4.34, 1.6, PZ + 95.12, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_18' }); // fence post
  addBox(M.signalHousing, PX + -79.64, 2.9, PZ + 93.54, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_18' }); // fence rail
  addBox(M.neonPink, PX + -37.90, 3.35, PZ + 98.45, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_18' }); // fence sensor
  addBox(M.steel, PX + -95.36, 1.6, PZ + 93.39, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_19' }); // fence post
  addBox(M.signalHousing, PX + 16.31, 2.9, PZ + 98.51, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_19' }); // fence rail
  addBox(M.neonPink, PX + -22.69, 3.35, PZ + 95.02, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_19' }); // fence sensor
  addBox(M.steel, PX + 95.06, 1.6, PZ + 94.73, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_20' }); // fence post
  addBox(M.signalHousing, PX + 148.05, 2.9, PZ + 97.43, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_20' }); // fence rail
  addBox(M.neonPink, PX + -106.19, 3.35, PZ + 95.64, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_20' }); // fence sensor
  addBox(M.steel, PX + 25.60, 1.6, PZ + 95.17, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_21' }); // fence post
  addBox(M.signalHousing, PX + -154.77, 2.9, PZ + 96.50, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_21' }); // fence rail
  addBox(M.neonPink, PX + 49.90, 3.35, PZ + 95.17, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_21' }); // fence sensor
  addBox(M.steel, PX + -108.55, 1.6, PZ + 97.84, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_22' }); // fence post
  addBox(M.signalHousing, PX + -50.92, 2.9, PZ + 98.51, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_22' }); // fence rail
  addBox(M.neonPink, PX + -96.50, 3.35, PZ + 97.95, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_22' }); // fence sensor
  addBox(M.steel, PX + -125.26, 1.6, PZ + 95.25, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_23' }); // fence post
  addBox(M.signalHousing, PX + 133.77, 2.9, PZ + 93.84, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_23' }); // fence rail
  addBox(M.neonPink, PX + 24.36, 3.35, PZ + 97.02, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_23' }); // fence sensor
  addBox(M.steel, PX + -101.28, 1.6, PZ + 93.80, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_24' }); // fence post
  addBox(M.signalHousing, PX + -60.42, 2.9, PZ + 95.02, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_24' }); // fence rail
  addBox(M.neonPink, PX + -15.12, 3.35, PZ + 94.29, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_24' }); // fence sensor
  addBox(M.steel, PX + -49.44, 1.6, PZ + 95.66, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_25' }); // fence post
  addBox(M.signalHousing, PX + 117.54, 2.9, PZ + 98.60, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_25' }); // fence rail
  addBox(M.neonPink, PX + -140.25, 3.35, PZ + 96.79, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_25' }); // fence sensor
  addBox(M.steel, PX + -57.85, 1.6, PZ + 98.36, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_26' }); // fence post
  addBox(M.signalHousing, PX + 37.43, 2.9, PZ + 96.45, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_26' }); // fence rail
  addBox(M.neonPink, PX + 9.54, 3.35, PZ + 94.80, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_26' }); // fence sensor
  addBox(M.steel, PX + 124.29, 1.6, PZ + 98.11, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_27' }); // fence post
  addBox(M.signalHousing, PX + 67.83, 2.9, PZ + 94.29, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_27' }); // fence rail
  addBox(M.neonPink, PX + 146.14, 3.35, PZ + 93.52, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_27' }); // fence sensor
  addBox(M.steel, PX + 127.26, 1.6, PZ + 98.80, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_28' }); // fence post
  addBox(M.signalHousing, PX + 124.82, 2.9, PZ + 97.02, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_28' }); // fence rail
  addBox(M.neonPink, PX + 60.11, 3.35, PZ + 95.12, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_28' }); // fence sensor
  addBox(M.steel, PX + 42.54, 1.6, PZ + 94.80, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_29' }); // fence post
  addBox(M.signalHousing, PX + -84.72, 2.9, PZ + 98.93, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_29' }); // fence rail
  addBox(M.neonPink, PX + 95.60, 3.35, PZ + 94.97, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_29' }); // fence sensor
  addBox(M.steel, PX + 49.21, 1.6, PZ + 95.54, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_30' }); // fence post
  addBox(M.signalHousing, PX + 111.27, 2.9, PZ + 96.53, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_30' }); // fence rail
  addBox(M.neonPink, PX + -72.76, 3.35, PZ + 95.52, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_30' }); // fence sensor
  addBox(M.steel, PX + 28.12, 1.6, PZ + 98.65, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_31' }); // fence post
  addBox(M.signalHousing, PX + -109.57, 2.9, PZ + 96.93, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_31' }); // fence rail
  addBox(M.neonPink, PX + 64.25, 3.35, PZ + 98.20, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_31' }); // fence sensor
  addBox(M.steel, PX + -10.10, 1.6, PZ + 93.32, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_32' }); // fence post
  addBox(M.signalHousing, PX + -132.72, 2.9, PZ + 93.21, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_32' }); // fence rail
  addBox(M.neonPink, PX + -131.31, 3.35, PZ + 94.20, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_32' }); // fence sensor
  addBox(M.steel, PX + -84.64, 1.6, PZ + 95.86, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_33' }); // fence post
  addBox(M.signalHousing, PX + -107.20, 2.9, PZ + 98.13, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_33' }); // fence rail
  addBox(M.neonPink, PX + 23.33, 3.35, PZ + 94.31, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_33' }); // fence sensor
  addBox(M.steel, PX + 124.85, 1.6, PZ + 96.25, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_34' }); // fence post
  addBox(M.signalHousing, PX + 40.23, 2.9, PZ + 96.76, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_34' }); // fence rail
  addBox(M.neonPink, PX + -135.23, 3.35, PZ + 98.73, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_34' }); // fence sensor
  addBox(M.steel, PX + -30.03, 1.6, PZ + 95.67, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_35' }); // fence post
  addBox(M.signalHousing, PX + -83.07, 2.9, PZ + 97.98, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_35' }); // fence rail
  addBox(M.neonPink, PX + 150.10, 3.35, PZ + 94.17, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_35' }); // fence sensor
  addBox(M.steel, PX + 129.67, 1.6, PZ + 94.83, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_36' }); // fence post
  addBox(M.signalHousing, PX + 20.60, 2.9, PZ + 95.69, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_36' }); // fence rail
  addBox(M.neonPink, PX + -106.40, 3.35, PZ + 98.97, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_36' }); // fence sensor
  addBox(M.steel, PX + 147.07, 1.6, PZ + 97.95, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_37' }); // fence post
  addBox(M.signalHousing, PX + 41.50, 2.9, PZ + 95.08, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_37' }); // fence rail
  addBox(M.neonPink, PX + -150.85, 3.35, PZ + 94.41, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_37' }); // fence sensor
  addBox(M.steel, PX + 87.15, 1.6, PZ + 98.56, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_38' }); // fence post
  addBox(M.signalHousing, PX + -113.61, 2.9, PZ + 94.37, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_38' }); // fence rail
  addBox(M.neonPink, PX + -60.31, 3.35, PZ + 97.07, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_38' }); // fence sensor
  addBox(M.steel, PX + -16.80, 1.6, PZ + 94.95, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_39' }); // fence post
  addBox(M.signalHousing, PX + 107.29, 2.9, PZ + 97.35, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_39' }); // fence rail
  addBox(M.neonPink, PX + 55.24, 3.35, PZ + 97.08, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_39' }); // fence sensor
  addBox(M.steel, PX + -49.20, 1.6, PZ + 97.57, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_40' }); // fence post
  addBox(M.signalHousing, PX + -120.96, 2.9, PZ + 95.05, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_40' }); // fence rail
  addBox(M.neonPink, PX + 87.75, 3.35, PZ + 96.91, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_40' }); // fence sensor
  addBox(M.steel, PX + -34.59, 1.6, PZ + 98.12, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_41' }); // fence post
  addBox(M.signalHousing, PX + 115.33, 2.9, PZ + 96.86, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_41' }); // fence rail
  addBox(M.neonPink, PX + 19.96, 3.35, PZ + 94.95, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_41' }); // fence sensor
  addBox(M.steel, PX + -91.88, 1.6, PZ + 95.63, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_42' }); // fence post
  addBox(M.signalHousing, PX + -148.83, 2.9, PZ + 95.65, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_42' }); // fence rail
  addBox(M.neonPink, PX + 143.93, 3.35, PZ + 98.25, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_42' }); // fence sensor
  addBox(M.steel, PX + 135.66, 1.6, PZ + 97.31, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_43' }); // fence post
  addBox(M.signalHousing, PX + 7.56, 2.9, PZ + 94.69, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_43' }); // fence rail
  addBox(M.neonPink, PX + 110.29, 3.35, PZ + 95.52, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_43' }); // fence sensor
  addBox(M.steel, PX + -94.15, 1.6, PZ + 94.90, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_44' }); // fence post
  addBox(M.signalHousing, PX + 106.50, 2.9, PZ + 97.34, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_44' }); // fence rail
  addBox(M.neonPink, PX + -80.03, 3.35, PZ + 94.83, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_44' }); // fence sensor
  addBox(M.steel, PX + 9.54, 1.6, PZ + 97.22, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_45' }); // fence post
  addBox(M.signalHousing, PX + 155.36, 2.9, PZ + 93.95, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_45' }); // fence rail
  addBox(M.neonPink, PX + -6.01, 3.35, PZ + 95.97, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_45' }); // fence sensor
  addBox(M.steel, PX + -12.30, 1.6, PZ + 93.82, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_46' }); // fence post
  addBox(M.signalHousing, PX + 120.25, 2.9, PZ + 95.74, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_46' }); // fence rail
  addBox(M.neonPink, PX + -39.95, 3.35, PZ + 93.72, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_46' }); // fence sensor
  addBox(M.steel, PX + -112.90, 1.6, PZ + 96.40, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_47' }); // fence post
  addBox(M.signalHousing, PX + -80.02, 2.9, PZ + 96.03, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_47' }); // fence rail
  addBox(M.neonPink, PX + 11.38, 3.35, PZ + 98.75, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_47' }); // fence sensor
  addBox(M.steel, PX + -107.83, 1.6, PZ + 93.86, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_48' }); // fence post
  addBox(M.signalHousing, PX + -1.62, 2.9, PZ + 96.29, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_48' }); // fence rail
  addBox(M.neonPink, PX + -124.06, 3.35, PZ + 98.87, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_48' }); // fence sensor
  addBox(M.steel, PX + 112.31, 1.6, PZ + 94.48, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_49' }); // fence post
  addBox(M.signalHousing, PX + 132.98, 2.9, PZ + 95.76, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_49' }); // fence rail
  addBox(M.neonPink, PX + 87.48, 3.35, PZ + 97.78, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_49' }); // fence sensor
  addBox(M.steel, PX + -67.69, 1.6, PZ + 96.64, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_50' }); // fence post
  addBox(M.signalHousing, PX + -135.92, 2.9, PZ + 94.63, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_50' }); // fence rail
  addBox(M.neonPink, PX + 154.46, 3.35, PZ + 97.33, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_50' }); // fence sensor
  addBox(M.steel, PX + -153.71, 1.6, PZ + 93.51, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_51' }); // fence post
  addBox(M.signalHousing, PX + 85.28, 2.9, PZ + 94.55, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_51' }); // fence rail
  addBox(M.neonPink, PX + -94.13, 3.35, PZ + 98.63, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_51' }); // fence sensor
  addBox(M.steel, PX + -13.19, 1.6, PZ + 95.12, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_52' }); // fence post
  addBox(M.signalHousing, PX + 4.73, 2.9, PZ + 93.72, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_52' }); // fence rail
  addBox(M.neonPink, PX + 128.37, 3.35, PZ + 97.87, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_52' }); // fence sensor
  addBox(M.steel, PX + -101.51, 1.6, PZ + 94.10, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_53' }); // fence post
  addBox(M.signalHousing, PX + 114.65, 2.9, PZ + 98.71, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_53' }); // fence rail
  addBox(M.neonPink, PX + -20.28, 3.35, PZ + 95.75, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_53' }); // fence sensor
  addBox(M.steel, PX + -57.41, 1.6, PZ + 94.42, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_54' }); // fence post
  addBox(M.signalHousing, PX + 18.47, 2.9, PZ + 96.77, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_54' }); // fence rail
  addBox(M.neonPink, PX + 19.23, 3.35, PZ + 93.72, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_54' }); // fence sensor
  addBox(M.steel, PX + 69.07, 1.6, PZ + 96.57, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_55' }); // fence post
  addBox(M.signalHousing, PX + -100.38, 2.9, PZ + 93.85, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_55' }); // fence rail
  addBox(M.neonPink, PX + -109.46, 3.35, PZ + 97.53, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_55' }); // fence sensor
  addBox(M.steel, PX + -129.23, 1.6, PZ + 95.79, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_56' }); // fence post
  addBox(M.signalHousing, PX + -15.61, 2.9, PZ + 98.26, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_56' }); // fence rail
  addBox(M.neonPink, PX + -42.38, 3.35, PZ + 97.74, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_56' }); // fence sensor
  addBox(M.steel, PX + -69.85, 1.6, PZ + 97.05, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_57' }); // fence post
  addBox(M.signalHousing, PX + 22.16, 2.9, PZ + 98.46, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_57' }); // fence rail
  addBox(M.neonPink, PX + 89.94, 3.35, PZ + 98.94, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_57' }); // fence sensor
  addBox(M.steel, PX + 52.06, 1.6, PZ + 98.07, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_58' }); // fence post
  addBox(M.signalHousing, PX + -104.57, 2.9, PZ + 98.36, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_58' }); // fence rail
  addBox(M.neonPink, PX + -62.34, 3.35, PZ + 96.53, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_58' }); // fence sensor
  addBox(M.steel, PX + -76.13, 1.6, PZ + 98.82, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_59' }); // fence post
  addBox(M.signalHousing, PX + -148.16, 2.9, PZ + 94.16, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_59' }); // fence rail
  addBox(M.neonPink, PX + 128.90, 3.35, PZ + 93.66, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_59' }); // fence sensor
  addBox(M.steel, PX + -157.27, 1.6, PZ + 93.52, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_60' }); // fence post
  addBox(M.signalHousing, PX + 73.87, 2.9, PZ + 97.04, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_60' }); // fence rail
  addBox(M.neonPink, PX + -56.68, 3.35, PZ + 97.08, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_60' }); // fence sensor
  addBox(M.steel, PX + 130.15, 1.6, PZ + 95.54, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_61' }); // fence post
  addBox(M.signalHousing, PX + 115.74, 2.9, PZ + 97.39, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_61' }); // fence rail
  addBox(M.neonPink, PX + 84.42, 3.35, PZ + 98.05, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_61' }); // fence sensor
  addBox(M.steel, PX + 115.34, 1.6, PZ + 97.98, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_62' }); // fence post
  addBox(M.signalHousing, PX + -92.80, 2.9, PZ + 93.28, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_62' }); // fence rail
  addBox(M.neonPink, PX + -137.08, 3.35, PZ + 93.08, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_62' }); // fence sensor
  addBox(M.steel, PX + -36.21, 1.6, PZ + 97.19, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_63' }); // fence post
  addBox(M.signalHousing, PX + 108.11, 2.9, PZ + 96.61, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_63' }); // fence rail
  addBox(M.neonPink, PX + 88.78, 3.35, PZ + 95.49, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_63' }); // fence sensor
  addBox(M.steel, PX + -14.05, 1.6, PZ + 96.73, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_64' }); // fence post
  addBox(M.signalHousing, PX + 60.20, 2.9, PZ + 93.99, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_64' }); // fence rail
  addBox(M.neonPink, PX + 36.41, 3.35, PZ + 94.63, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_64' }); // fence sensor
  addBox(M.steel, PX + -34.91, 1.6, PZ + 94.18, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_65' }); // fence post
  addBox(M.signalHousing, PX + 79.80, 2.9, PZ + 96.37, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_65' }); // fence rail
  addBox(M.neonPink, PX + -112.45, 3.35, PZ + 97.73, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_65' }); // fence sensor
  addBox(M.steel, PX + 116.11, 1.6, PZ + 96.97, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_66' }); // fence post
  addBox(M.signalHousing, PX + 93.26, 2.9, PZ + 98.58, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_66' }); // fence rail
  addBox(M.neonPink, PX + 145.18, 3.35, PZ + 94.68, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_66' }); // fence sensor
  addBox(M.steel, PX + 139.48, 1.6, PZ + 93.19, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_67' }); // fence post
  addBox(M.signalHousing, PX + -24.66, 2.9, PZ + 95.88, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_67' }); // fence rail
  addBox(M.neonPink, PX + -52.07, 3.35, PZ + 95.37, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_67' }); // fence sensor
  addBox(M.steel, PX + 133.79, 1.6, PZ + 98.20, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_68' }); // fence post
  addBox(M.signalHousing, PX + 137.54, 2.9, PZ + 96.67, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_68' }); // fence rail
  addBox(M.neonPink, PX + -116.02, 3.35, PZ + 93.41, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_68' }); // fence sensor
  addBox(M.steel, PX + 93.06, 1.6, PZ + 97.88, 0.35, 3.2, 0.35, 0, false, { kind: 'perim_fencepost_69' }); // fence post
  addBox(M.signalHousing, PX + 71.02, 2.9, PZ + 94.51, 3.4, 0.25, 0.25, 0, false, { kind: 'perim_fencerail_69' }); // fence rail
  addBox(M.neonPink, PX + 6.61, 3.35, PZ + 97.76, 0.5, 0.3, 0.15, 0, false, { kind: 'perim_fencesensor_69' }); // fence sensor
  addBox(M.concrete, PX + 71.58, 6.0, PZ + 89.15, 2.2, 12.0, 2.2, 0, true, { kind: 'floodlight_tower_0', vaultable: false }); // floodlight tower
  addBox(M.steel, PX + 111.47, 12.4, PZ + 101.94, 4.4, 0.5, 1.2, 0.12792, false, { kind: 'floodlight_headframe_0' }); // head frame
  addSphere(M.lampGlow, PX + -3.10, 12.1, PZ + 90.25, 1.6, 0.9, 1.1); // floodlight head 0
  addBox(M.marbleDark, PX + 36.37, 0.5, PZ + 92.36, 4.0, 1.0, 4.0, 0, false, { kind: 'floodlight_footing_0' }); // footing
  addBox(M.concrete, PX + -49.00, 6.0, PZ + 96.20, 2.2, 12.0, 2.2, 0, true, { kind: 'floodlight_tower_1', vaultable: false }); // floodlight tower
  addBox(M.steel, PX + -80.72, 12.4, PZ + 88.97, 4.4, 0.5, 1.2, 3.04395, false, { kind: 'floodlight_headframe_1' }); // head frame
  addSphere(M.lampGlow, PX + -49.31, 12.1, PZ + 103.10, 1.6, 0.9, 1.1); // floodlight head 1
  addBox(M.marbleDark, PX + -154.02, 0.5, PZ + 101.98, 4.0, 1.0, 4.0, 0, false, { kind: 'floodlight_footing_1' }); // footing
  addBox(M.concrete, PX + -127.84, 6.0, PZ + 94.42, 2.2, 12.0, 2.2, 0, true, { kind: 'floodlight_tower_2', vaultable: false }); // floodlight tower
  addBox(M.steel, PX + 16.10, 12.4, PZ + 88.19, 4.4, 0.5, 1.2, 1.96412, false, { kind: 'floodlight_headframe_2' }); // head frame
  addSphere(M.lampGlow, PX + -70.60, 12.1, PZ + 90.52, 1.6, 0.9, 1.1); // floodlight head 2
  addBox(M.marbleDark, PX + -124.61, 0.5, PZ + 98.27, 4.0, 1.0, 4.0, 0, false, { kind: 'floodlight_footing_2' }); // footing
  addBox(M.concrete, PX + 64.08, 6.0, PZ + 94.26, 2.2, 12.0, 2.2, 0, true, { kind: 'floodlight_tower_3', vaultable: false }); // floodlight tower
  addBox(M.steel, PX + 107.01, 12.4, PZ + 101.66, 4.4, 0.5, 1.2, 1.69369, false, { kind: 'floodlight_headframe_3' }); // head frame
  addSphere(M.lampGlow, PX + -123.67, 12.1, PZ + 99.16, 1.6, 0.9, 1.1); // floodlight head 3
  addBox(M.marbleDark, PX + 50.64, 0.5, PZ + 101.23, 4.0, 1.0, 4.0, 0, false, { kind: 'floodlight_footing_3' }); // footing
  addBox(M.concrete, PX + -7.28, 6.0, PZ + 92.90, 2.2, 12.0, 2.2, 0, true, { kind: 'floodlight_tower_4', vaultable: false }); // floodlight tower
  addBox(M.steel, PX + 96.35, 12.4, PZ + 97.47, 4.4, 0.5, 1.2, 1.00517, false, { kind: 'floodlight_headframe_4' }); // head frame
  addSphere(M.lampGlow, PX + 95.09, 12.1, PZ + 103.51, 1.6, 0.9, 1.1); // floodlight head 4
  addBox(M.marbleDark, PX + 117.79, 0.5, PZ + 98.64, 4.0, 1.0, 4.0, 0, false, { kind: 'floodlight_footing_4' }); // footing
  addBox(M.concrete, PX + -126.46, 6.0, PZ + 94.96, 2.2, 12.0, 2.2, 0, true, { kind: 'floodlight_tower_5', vaultable: false }); // floodlight tower
  addBox(M.steel, PX + -87.81, 12.4, PZ + 88.87, 4.4, 0.5, 1.2, 0.26079, false, { kind: 'floodlight_headframe_5' }); // head frame
  addSphere(M.lampGlow, PX + -149.52, 12.1, PZ + 101.05, 1.6, 0.9, 1.1); // floodlight head 5
  addBox(M.marbleDark, PX + 108.56, 0.5, PZ + 91.28, 4.0, 1.0, 4.0, 0, false, { kind: 'floodlight_footing_5' }); // footing
  addBox(M.concrete, PX + 22.83, 6.0, PZ + 99.01, 2.2, 12.0, 2.2, 0, true, { kind: 'floodlight_tower_6', vaultable: false }); // floodlight tower
  addBox(M.steel, PX + 108.85, 12.4, PZ + 98.75, 4.4, 0.5, 1.2, 2.59651, false, { kind: 'floodlight_headframe_6' }); // head frame
  addSphere(M.lampGlow, PX + -11.26, 12.1, PZ + 101.12, 1.6, 0.9, 1.1); // floodlight head 6
  addBox(M.marbleDark, PX + 81.21, 0.5, PZ + 90.06, 4.0, 1.0, 4.0, 0, false, { kind: 'floodlight_footing_6' }); // footing
  addBox(M.concrete, PX + 59.72, 6.0, PZ + 91.33, 2.2, 12.0, 2.2, 0, true, { kind: 'floodlight_tower_7', vaultable: false }); // floodlight tower
  addBox(M.steel, PX + -129.49, 12.4, PZ + 93.96, 4.4, 0.5, 1.2, 0.34189, false, { kind: 'floodlight_headframe_7' }); // head frame
  addSphere(M.lampGlow, PX + 70.70, 12.1, PZ + 97.41, 1.6, 0.9, 1.1); // floodlight head 7
  addBox(M.marbleDark, PX + 82.91, 0.5, PZ + 90.89, 4.0, 1.0, 4.0, 0, false, { kind: 'floodlight_footing_7' }); // footing
  addBox(M.concrete, PX + -86.37, 6.0, PZ + 92.94, 2.2, 12.0, 2.2, 0, true, { kind: 'floodlight_tower_8', vaultable: false }); // floodlight tower
  addBox(M.steel, PX + -48.98, 12.4, PZ + 90.05, 4.4, 0.5, 1.2, 1.27482, false, { kind: 'floodlight_headframe_8' }); // head frame
  addSphere(M.lampGlow, PX + 111.31, 12.1, PZ + 103.75, 1.6, 0.9, 1.1); // floodlight head 8
  addBox(M.marbleDark, PX + 40.03, 0.5, PZ + 99.13, 4.0, 1.0, 4.0, 0, false, { kind: 'floodlight_footing_8' }); // footing
  addBox(M.concrete, PX + -8.84, 6.0, PZ + 95.17, 2.2, 12.0, 2.2, 0, true, { kind: 'floodlight_tower_9', vaultable: false }); // floodlight tower
  addBox(M.steel, PX + 49.84, 12.4, PZ + 92.49, 4.4, 0.5, 1.2, 1.22500, false, { kind: 'floodlight_headframe_9' }); // head frame
  addSphere(M.lampGlow, PX + 121.10, 12.1, PZ + 101.77, 1.6, 0.9, 1.1); // floodlight head 9
  addBox(M.marbleDark, PX + -70.09, 0.5, PZ + 101.61, 4.0, 1.0, 4.0, 0, false, { kind: 'floodlight_footing_9' }); // footing
  addBox(M.concrete, PX + -96.20, 6.0, PZ + 101.42, 2.2, 12.0, 2.2, 0, true, { kind: 'floodlight_tower_10', vaultable: false }); // floodlight tower
  addBox(M.steel, PX + 143.15, 12.4, PZ + 95.78, 4.4, 0.5, 1.2, 0.58189, false, { kind: 'floodlight_headframe_10' }); // head frame
  addSphere(M.lampGlow, PX + 148.38, 12.1, PZ + 89.34, 1.6, 0.9, 1.1); // floodlight head 10
  addBox(M.marbleDark, PX + -50.88, 0.5, PZ + 100.90, 4.0, 1.0, 4.0, 0, false, { kind: 'floodlight_footing_10' }); // footing
  addBox(M.concrete, PX + 41.93, 6.0, PZ + 96.43, 2.2, 12.0, 2.2, 0, true, { kind: 'floodlight_tower_11', vaultable: false }); // floodlight tower
  addBox(M.steel, PX + -95.21, 12.4, PZ + 92.82, 4.4, 0.5, 1.2, 0.52281, false, { kind: 'floodlight_headframe_11' }); // head frame
  addSphere(M.lampGlow, PX + 152.98, 12.1, PZ + 95.79, 1.6, 0.9, 1.1); // floodlight head 11
  addBox(M.marbleDark, PX + 139.16, 0.5, PZ + 96.56, 4.0, 1.0, 4.0, 0, false, { kind: 'floodlight_footing_11' }); // footing
  addBox(M.concrete, PX + 35.10, 6.0, PZ + 91.08, 2.2, 12.0, 2.2, 0, true, { kind: 'floodlight_tower_12', vaultable: false }); // floodlight tower
  addBox(M.steel, PX + 70.74, 12.4, PZ + 95.14, 4.4, 0.5, 1.2, 2.67803, false, { kind: 'floodlight_headframe_12' }); // head frame
  addSphere(M.lampGlow, PX + 34.07, 12.1, PZ + 96.96, 1.6, 0.9, 1.1); // floodlight head 12
  addBox(M.marbleDark, PX + -78.16, 0.5, PZ + 102.72, 4.0, 1.0, 4.0, 0, false, { kind: 'floodlight_footing_12' }); // footing
  addBox(M.concrete, PX + 11.32, 6.0, PZ + 93.88, 2.2, 12.0, 2.2, 0, true, { kind: 'floodlight_tower_13', vaultable: false }); // floodlight tower
  addBox(M.steel, PX + -6.02, 12.4, PZ + 89.52, 4.4, 0.5, 1.2, 3.04655, false, { kind: 'floodlight_headframe_13' }); // head frame
  addSphere(M.lampGlow, PX + 146.34, 12.1, PZ + 101.98, 1.6, 0.9, 1.1); // floodlight head 13
  addBox(M.marbleDark, PX + -33.24, 0.5, PZ + 92.00, 4.0, 1.0, 4.0, 0, false, { kind: 'floodlight_footing_13' }); // footing
  addBox(M.asphalt, PX + -72.04, 0.12, PZ + 83.56, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_0' }); // patrol path paver
  addBox(M.asphalt, PX + 44.08, 0.12, PZ + 84.28, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_1' }); // patrol path paver
  addBox(M.asphalt, PX + 99.38, 0.12, PZ + 83.82, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_2' }); // patrol path paver
  addBox(M.asphalt, PX + 93.36, 0.12, PZ + 83.99, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_3' }); // patrol path paver
  addBox(M.asphalt, PX + -42.43, 0.12, PZ + 83.72, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_4' }); // patrol path paver
  addBox(M.asphalt, PX + -128.29, 0.12, PZ + 85.76, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_5' }); // patrol path paver
  addBox(M.asphalt, PX + 65.14, 0.12, PZ + 82.39, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_6' }); // patrol path paver
  addBox(M.asphalt, PX + 110.94, 0.12, PZ + 82.87, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_7' }); // patrol path paver
  addBox(M.asphalt, PX + 154.43, 0.12, PZ + 83.03, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_8' }); // patrol path paver
  addBox(M.asphalt, PX + -153.72, 0.12, PZ + 83.44, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_9' }); // patrol path paver
  addBox(M.asphalt, PX + 126.92, 0.12, PZ + 84.75, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_10' }); // patrol path paver
  addBox(M.asphalt, PX + 135.30, 0.12, PZ + 83.93, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_11' }); // patrol path paver
  addBox(M.asphalt, PX + 101.22, 0.12, PZ + 82.22, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_12' }); // patrol path paver
  addBox(M.asphalt, PX + -143.87, 0.12, PZ + 82.01, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_13' }); // patrol path paver
  addBox(M.asphalt, PX + -58.05, 0.12, PZ + 83.21, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_14' }); // patrol path paver
  addBox(M.asphalt, PX + -72.90, 0.12, PZ + 85.75, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_15' }); // patrol path paver
  addBox(M.asphalt, PX + -80.02, 0.12, PZ + 83.74, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_16' }); // patrol path paver
  addBox(M.asphalt, PX + 14.37, 0.12, PZ + 82.15, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_17' }); // patrol path paver
  addBox(M.asphalt, PX + 127.12, 0.12, PZ + 82.66, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_18' }); // patrol path paver
  addBox(M.asphalt, PX + 103.47, 0.12, PZ + 82.17, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_19' }); // patrol path paver
  addBox(M.asphalt, PX + 92.77, 0.12, PZ + 85.62, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_20' }); // patrol path paver
  addBox(M.asphalt, PX + 86.37, 0.12, PZ + 82.36, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_21' }); // patrol path paver
  addBox(M.asphalt, PX + 149.71, 0.12, PZ + 83.83, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_22' }); // patrol path paver
  addBox(M.asphalt, PX + -112.64, 0.12, PZ + 84.19, 4.0, 0.1, 4.0, 0, false, { kind: 'patrol_paver_23' }); // patrol path paver
  // ===== MODULE I: helipad + motor pool parking + EV barriers + fuel island =====
  addSurfaceBox(PX + 150, 0.26, PZ - 40, 60, 0.4, 60, 0, { kind: 'helipad_apron' });
  addCyl(M.blastPad, PX + 150, 0.10, PZ - 40, 44, 0.25, false, { kind: 'helipad_disc' }); // helipad disc
  addCyl(M.neonOrange, PX + 150, 0.24, PZ - 40, 30, 0.08, false, { kind: 'helipad_ring' }); // helipad ring
  addBox(M.neonOrange, PX + 150, 0.26, PZ - 40, 10, 0.08, 2.0, 0, false, { kind: 'helipad_hmark1' }); // H mark bar
  addBox(M.neonOrange, PX + 150, 0.26, PZ - 40, 2.0, 0.08, 10, 0, false, { kind: 'helipad_hmark2' }); // H mark stem
  addBox(M.asphalt, PX + -14.64, 0.10, PZ + -115.54, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_0' }); // parking bay
  addBox(M.laneDash, PX + -24.90, 0.18, PZ + -85.12, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_0' }); // bay line
  addBox(M.concrete, PX + -28.47, 0.5, PZ + -93.89, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_0' }); // wheel stop
  addBox(M.asphalt, PX + -32.49, 0.10, PZ + -102.09, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_1' }); // parking bay
  addBox(M.laneDash, PX + 19.26, 0.18, PZ + -111.80, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_1' }); // bay line
  addBox(M.concrete, PX + -37.27, 0.5, PZ + -90.20, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_1' }); // wheel stop
  addBox(M.asphalt, PX + -12.84, 0.10, PZ + -87.87, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_2' }); // parking bay
  addBox(M.laneDash, PX + -27.99, 0.18, PZ + -110.14, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_2' }); // bay line
  addBox(M.concrete, PX + 30.93, 0.5, PZ + -112.46, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_2' }); // wheel stop
  addBox(M.asphalt, PX + 20.50, 0.10, PZ + -106.55, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_3' }); // parking bay
  addBox(M.laneDash, PX + 50.00, 0.18, PZ + -107.19, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_3' }); // bay line
  addBox(M.concrete, PX + 7.86, 0.5, PZ + -103.97, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_3' }); // wheel stop
  addBox(M.asphalt, PX + -5.50, 0.10, PZ + -103.91, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_4' }); // parking bay
  addBox(M.laneDash, PX + 3.63, 0.18, PZ + -82.30, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_4' }); // bay line
  addBox(M.concrete, PX + -14.46, 0.5, PZ + -119.87, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_4' }); // wheel stop
  addBox(M.asphalt, PX + 4.58, 0.10, PZ + -107.35, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_5' }); // parking bay
  addBox(M.laneDash, PX + -34.32, 0.18, PZ + -91.09, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_5' }); // bay line
  addBox(M.concrete, PX + -38.42, 0.5, PZ + -87.21, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_5' }); // wheel stop
  addBox(M.asphalt, PX + 13.31, 0.10, PZ + -104.64, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_6' }); // parking bay
  addBox(M.laneDash, PX + 6.58, 0.18, PZ + -109.17, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_6' }); // bay line
  addBox(M.concrete, PX + 10.12, 0.5, PZ + -111.51, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_6' }); // wheel stop
  addBox(M.asphalt, PX + 34.31, 0.10, PZ + -101.25, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_7' }); // parking bay
  addBox(M.laneDash, PX + 31.50, 0.18, PZ + -82.64, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_7' }); // bay line
  addBox(M.concrete, PX + 37.16, 0.5, PZ + -104.06, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_7' }); // wheel stop
  addBox(M.asphalt, PX + -0.19, 0.10, PZ + -117.60, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_8' }); // parking bay
  addBox(M.laneDash, PX + 10.00, 0.18, PZ + -115.44, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_8' }); // bay line
  addBox(M.concrete, PX + -35.43, 0.5, PZ + -91.29, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_8' }); // wheel stop
  addBox(M.asphalt, PX + 7.77, 0.10, PZ + -114.88, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_9' }); // parking bay
  addBox(M.laneDash, PX + 35.32, 0.18, PZ + -93.96, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_9' }); // bay line
  addBox(M.concrete, PX + 53.91, 0.5, PZ + -91.67, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_9' }); // wheel stop
  addBox(M.asphalt, PX + 37.50, 0.10, PZ + -102.24, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_10' }); // parking bay
  addBox(M.laneDash, PX + 13.09, 0.18, PZ + -105.63, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_10' }); // bay line
  addBox(M.concrete, PX + -35.00, 0.5, PZ + -84.23, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_10' }); // wheel stop
  addBox(M.asphalt, PX + 14.04, 0.10, PZ + -81.95, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_11' }); // parking bay
  addBox(M.laneDash, PX + 6.11, 0.18, PZ + -112.70, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_11' }); // bay line
  addBox(M.concrete, PX + -22.31, 0.5, PZ + -80.61, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_11' }); // wheel stop
  addBox(M.asphalt, PX + -8.43, 0.10, PZ + -98.68, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_12' }); // parking bay
  addBox(M.laneDash, PX + -29.57, 0.18, PZ + -118.10, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_12' }); // bay line
  addBox(M.concrete, PX + 13.33, 0.5, PZ + -84.39, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_12' }); // wheel stop
  addBox(M.asphalt, PX + 18.50, 0.10, PZ + -100.23, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_13' }); // parking bay
  addBox(M.laneDash, PX + 53.55, 0.18, PZ + -106.08, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_13' }); // bay line
  addBox(M.concrete, PX + 45.26, 0.5, PZ + -103.56, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_13' }); // wheel stop
  addBox(M.asphalt, PX + 22.51, 0.10, PZ + -111.79, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_14' }); // parking bay
  addBox(M.laneDash, PX + 2.92, 0.18, PZ + -105.00, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_14' }); // bay line
  addBox(M.concrete, PX + -10.13, 0.5, PZ + -115.51, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_14' }); // wheel stop
  addBox(M.asphalt, PX + 36.30, 0.10, PZ + -114.40, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_15' }); // parking bay
  addBox(M.laneDash, PX + -39.30, 0.18, PZ + -99.36, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_15' }); // bay line
  addBox(M.concrete, PX + -25.29, 0.5, PZ + -97.04, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_15' }); // wheel stop
  addBox(M.asphalt, PX + 9.69, 0.10, PZ + -93.43, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_16' }); // parking bay
  addBox(M.laneDash, PX + -13.85, 0.18, PZ + -85.71, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_16' }); // bay line
  addBox(M.concrete, PX + 6.31, 0.5, PZ + -98.33, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_16' }); // wheel stop
  addBox(M.asphalt, PX + 31.22, 0.10, PZ + -88.93, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_17' }); // parking bay
  addBox(M.laneDash, PX + -36.53, 0.18, PZ + -107.80, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_17' }); // bay line
  addBox(M.concrete, PX + -15.76, 0.5, PZ + -89.05, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_17' }); // wheel stop
  addBox(M.asphalt, PX + -4.41, 0.10, PZ + -87.05, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_18' }); // parking bay
  addBox(M.laneDash, PX + -19.69, 0.18, PZ + -116.90, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_18' }); // bay line
  addBox(M.concrete, PX + 42.39, 0.5, PZ + -101.77, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_18' }); // wheel stop
  addBox(M.asphalt, PX + 12.13, 0.10, PZ + -88.26, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_19' }); // parking bay
  addBox(M.laneDash, PX + -23.01, 0.18, PZ + -92.62, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_19' }); // bay line
  addBox(M.concrete, PX + -3.35, 0.5, PZ + -101.53, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_19' }); // wheel stop
  addBox(M.asphalt, PX + -31.11, 0.10, PZ + -110.90, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_20' }); // parking bay
  addBox(M.laneDash, PX + -19.94, 0.18, PZ + -117.95, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_20' }); // bay line
  addBox(M.concrete, PX + 16.61, 0.5, PZ + -87.56, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_20' }); // wheel stop
  addBox(M.asphalt, PX + -10.14, 0.10, PZ + -109.90, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_21' }); // parking bay
  addBox(M.laneDash, PX + 38.55, 0.18, PZ + -80.63, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_21' }); // bay line
  addBox(M.concrete, PX + 49.07, 0.5, PZ + -90.79, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_21' }); // wheel stop
  addBox(M.asphalt, PX + -9.28, 0.10, PZ + -85.25, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_22' }); // parking bay
  addBox(M.laneDash, PX + 3.19, 0.18, PZ + -85.29, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_22' }); // bay line
  addBox(M.concrete, PX + 23.77, 0.5, PZ + -100.87, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_22' }); // wheel stop
  addBox(M.asphalt, PX + -16.65, 0.10, PZ + -95.53, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_23' }); // parking bay
  addBox(M.laneDash, PX + 55.16, 0.18, PZ + -115.79, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_23' }); // bay line
  addBox(M.concrete, PX + -29.21, 0.5, PZ + -101.84, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_23' }); // wheel stop
  addBox(M.asphalt, PX + -39.64, 0.10, PZ + -94.27, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_24' }); // parking bay
  addBox(M.laneDash, PX + -27.50, 0.18, PZ + -102.19, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_24' }); // bay line
  addBox(M.concrete, PX + -22.60, 0.5, PZ + -82.67, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_24' }); // wheel stop
  addBox(M.asphalt, PX + -28.12, 0.10, PZ + -113.95, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_25' }); // parking bay
  addBox(M.laneDash, PX + 6.39, 0.18, PZ + -110.86, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_25' }); // bay line
  addBox(M.concrete, PX + 42.93, 0.5, PZ + -111.61, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_25' }); // wheel stop
  addBox(M.asphalt, PX + -18.05, 0.10, PZ + -97.99, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_26' }); // parking bay
  addBox(M.laneDash, PX + 35.48, 0.18, PZ + -82.04, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_26' }); // bay line
  addBox(M.concrete, PX + -11.78, 0.5, PZ + -100.80, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_26' }); // wheel stop
  addBox(M.asphalt, PX + -13.27, 0.10, PZ + -88.69, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_27' }); // parking bay
  addBox(M.laneDash, PX + 1.51, 0.18, PZ + -106.33, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_27' }); // bay line
  addBox(M.concrete, PX + 43.03, 0.5, PZ + -87.14, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_27' }); // wheel stop
  addBox(M.asphalt, PX + -12.98, 0.10, PZ + -96.62, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_28' }); // parking bay
  addBox(M.laneDash, PX + 6.04, 0.18, PZ + -85.86, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_28' }); // bay line
  addBox(M.concrete, PX + 37.32, 0.5, PZ + -115.84, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_28' }); // wheel stop
  addBox(M.asphalt, PX + 28.86, 0.10, PZ + -100.22, 5.0, 0.12, 10.0, 0, false, { kind: 'motorpool_bay_29' }); // parking bay
  addBox(M.laneDash, PX + -4.81, 0.18, PZ + -112.90, 0.4, 0.06, 10.0, 0, false, { kind: 'motorpool_linemark_29' }); // bay line
  addBox(M.concrete, PX + 0.46, 0.5, PZ + -82.64, 5.2, 0.5, 0.6, 0, true, { kind: 'motorpool_stop_29' }); // wheel stop
  addBox(M.armorDeck, PX + -8.81, 1.1, PZ + -114.70, 2.4, 2.2, 1.4, 2.03118, true, { kind: 'motorpool_evbarrier_0' }); // EV barrier
  addBox(M.neonGold, PX + -4.10, 2.3, PZ + -104.24, 2.4, 0.2, 1.4, 1.38494, false, { kind: 'motorpool_evstripe_0' }); // EV stripe
  addBox(M.armorDeck, PX + 4.02, 1.1, PZ + -81.56, 2.4, 2.2, 1.4, 2.21679, true, { kind: 'motorpool_evbarrier_1' }); // EV barrier
  addBox(M.neonGold, PX + 12.26, 2.3, PZ + -88.25, 2.4, 0.2, 1.4, 2.71753, false, { kind: 'motorpool_evstripe_1' }); // EV stripe
  addBox(M.armorDeck, PX + -23.18, 1.1, PZ + -114.98, 2.4, 2.2, 1.4, 0.79424, true, { kind: 'motorpool_evbarrier_2' }); // EV barrier
  addBox(M.neonGold, PX + 58.91, 2.3, PZ + -100.30, 2.4, 0.2, 1.4, 0.05630, false, { kind: 'motorpool_evstripe_2' }); // EV stripe
  addBox(M.armorDeck, PX + 9.77, 1.1, PZ + -106.68, 2.4, 2.2, 1.4, 2.11416, true, { kind: 'motorpool_evbarrier_3' }); // EV barrier
  addBox(M.neonGold, PX + -16.17, 2.3, PZ + -86.87, 2.4, 0.2, 1.4, 0.17559, false, { kind: 'motorpool_evstripe_3' }); // EV stripe
  addBox(M.armorDeck, PX + -12.44, 1.1, PZ + -115.49, 2.4, 2.2, 1.4, 1.79459, true, { kind: 'motorpool_evbarrier_4' }); // EV barrier
  addBox(M.neonGold, PX + -15.59, 2.3, PZ + -80.60, 2.4, 0.2, 1.4, 0.18593, false, { kind: 'motorpool_evstripe_4' }); // EV stripe
  addBox(M.armorDeck, PX + 2.74, 1.1, PZ + -84.00, 2.4, 2.2, 1.4, 0.45286, true, { kind: 'motorpool_evbarrier_5' }); // EV barrier
  addBox(M.neonGold, PX + -28.60, 2.3, PZ + -93.73, 2.4, 0.2, 1.4, 1.49937, false, { kind: 'motorpool_evstripe_5' }); // EV stripe
  addBox(M.armorDeck, PX + 34.61, 1.1, PZ + -86.02, 2.4, 2.2, 1.4, 1.55354, true, { kind: 'motorpool_evbarrier_6' }); // EV barrier
  addBox(M.neonGold, PX + 44.25, 2.3, PZ + -103.21, 2.4, 0.2, 1.4, 0.89653, false, { kind: 'motorpool_evstripe_6' }); // EV stripe
  addBox(M.armorDeck, PX + -22.22, 1.1, PZ + -84.48, 2.4, 2.2, 1.4, 2.95596, true, { kind: 'motorpool_evbarrier_7' }); // EV barrier
  addBox(M.neonGold, PX + -36.22, 2.3, PZ + -116.39, 2.4, 0.2, 1.4, 0.64481, false, { kind: 'motorpool_evstripe_7' }); // EV stripe
  addBox(M.armorDeck, PX + 4.50, 1.1, PZ + -108.22, 2.4, 2.2, 1.4, 1.84206, true, { kind: 'motorpool_evbarrier_8' }); // EV barrier
  addBox(M.neonGold, PX + 45.62, 2.3, PZ + -91.57, 2.4, 0.2, 1.4, 0.71838, false, { kind: 'motorpool_evstripe_8' }); // EV stripe
  addBox(M.armorDeck, PX + 26.67, 1.1, PZ + -103.17, 2.4, 2.2, 1.4, 2.52575, true, { kind: 'motorpool_evbarrier_9' }); // EV barrier
  addBox(M.neonGold, PX + -16.21, 2.3, PZ + -81.23, 2.4, 0.2, 1.4, 2.61708, false, { kind: 'motorpool_evstripe_9' }); // EV stripe
  addBox(M.concrete, PX - 20, 1.5, PZ - 100, 16, 3.0, 8, 0, true, { kind: 'fuel_island', vaultable: false }); // fuel island
  addBox(M.marbleDark, PX - 20, 3.2, PZ - 100, 17, 0.5, 9, 0, false, { kind: 'fuel_canopy' }); // canopy
  addCyl(M.steel, PX - 26 + 0, 4.4, PZ - 100, 0.4, 2.6, false, { kind: 'fuel_canopypost_0' }); // canopy post
  addBox(M.neonCyan, PX - 26 + 0, 1.8, PZ - 96.2, 1.2, 1.6, 0.2, 0, false, { kind: 'fuel_pump_0' }); // pump cabinet
  addCyl(M.steel, PX - 26 + 2, 4.4, PZ - 100, 0.4, 2.6, false, { kind: 'fuel_canopypost_1' }); // canopy post
  addBox(M.neonCyan, PX - 26 + 2, 1.8, PZ - 96.2, 1.2, 1.6, 0.2, 0, false, { kind: 'fuel_pump_1' }); // pump cabinet
  addCyl(M.steel, PX - 26 + 4, 4.4, PZ - 100, 0.4, 2.6, false, { kind: 'fuel_canopypost_2' }); // canopy post
  addBox(M.neonCyan, PX - 26 + 4, 1.8, PZ - 96.2, 1.2, 1.6, 0.2, 0, false, { kind: 'fuel_pump_2' }); // pump cabinet
  addCyl(M.steel, PX - 26 + 7, 4.4, PZ - 100, 0.4, 2.6, false, { kind: 'fuel_canopypost_3' }); // canopy post
  addBox(M.neonCyan, PX - 26 + 7, 1.8, PZ - 96.2, 1.2, 1.6, 0.2, 0, false, { kind: 'fuel_pump_3' }); // pump cabinet
  addCyl(M.steel, PX - 26 + 9, 4.4, PZ - 100, 0.4, 2.6, false, { kind: 'fuel_canopypost_4' }); // canopy post
  addBox(M.neonCyan, PX - 26 + 9, 1.8, PZ - 96.2, 1.2, 1.6, 0.2, 0, false, { kind: 'fuel_pump_4' }); // pump cabinet
  addCyl(M.steel, PX - 26 + 12, 4.4, PZ - 100, 0.4, 2.6, false, { kind: 'fuel_canopypost_5' }); // canopy post
  addBox(M.neonCyan, PX - 26 + 12, 1.8, PZ - 96.2, 1.2, 1.6, 0.2, 0, false, { kind: 'fuel_pump_5' }); // pump cabinet
  // ===== MODULE J: comms annex + signage gallery + arcade + inspectors =====
  addBox(M.brickNeo, PX + 87.58, 3.0, PZ + -32.53, 9.91, 6.0, 6.52, 0.24410, true, { kind: 'comms_annex_0', vaultable: false }); // comms annex block
  addBox(M.glassDark, PX + 96.76, 3.4, PZ + -49.06, 10.45, 2.2, 0.25, 0.30533, false, { kind: 'comms_annexglaze_0' }); // annex glazing band
  addBox(M.steel, PX + 104.18, 6.3, PZ + -61.46, 10.80, 0.4, 6.82, 0.43190, false, { kind: 'comms_annexcornice_0' }); // annex cornice
  addBox(M.neonGold, PX + 68.86, 4.8, PZ + -47.37, 2.2, 0.6, 0.15, 0.23442, false, { kind: 'comms_annexsign_0' }); // annex sign plate
  addBox(M.steel, PX + 62.70, 5.2, PZ + -59.43, 2.5, 0.14, 0.18, 0.18271, false, { kind: 'comms_annexsignframe_0' }); // sign frame
  addBox(M.brickNeo, PX + 116.45, 3.0, PZ + -60.07, 10.86, 6.0, 8.61, 0.13782, true, { kind: 'comms_annex_1', vaultable: false }); // comms annex block
  addBox(M.glassDark, PX + 127.11, 3.4, PZ + -61.22, 7.28, 2.2, 0.25, 0.14671, false, { kind: 'comms_annexglaze_1' }); // annex glazing band
  addBox(M.steel, PX + 69.57, 6.3, PZ + -66.49, 10.62, 0.4, 8.51, 0.50432, false, { kind: 'comms_annexcornice_1' }); // annex cornice
  addBox(M.neonGold, PX + 101.68, 4.8, PZ + -56.19, 2.2, 0.6, 0.15, 0.18380, false, { kind: 'comms_annexsign_1' }); // annex sign plate
  addBox(M.steel, PX + 119.71, 5.2, PZ + -53.20, 2.5, 0.14, 0.18, 0.15711, false, { kind: 'comms_annexsignframe_1' }); // sign frame
  addBox(M.brickNeo, PX + 64.34, 3.0, PZ + -67.86, 13.14, 6.0, 8.38, 0.38262, true, { kind: 'comms_annex_2', vaultable: false }); // comms annex block
  addBox(M.glassDark, PX + 120.11, 3.4, PZ + -48.68, 10.89, 2.2, 0.25, 0.34301, false, { kind: 'comms_annexglaze_2' }); // annex glazing band
  addBox(M.steel, PX + 69.84, 6.3, PZ + -57.40, 8.13, 0.4, 7.83, 0.22180, false, { kind: 'comms_annexcornice_2' }); // annex cornice
  addBox(M.neonGold, PX + 117.69, 4.8, PZ + -52.07, 2.2, 0.6, 0.15, 0.09762, false, { kind: 'comms_annexsign_2' }); // annex sign plate
  addBox(M.steel, PX + 78.58, 5.2, PZ + -65.50, 2.5, 0.14, 0.18, 0.47585, false, { kind: 'comms_annexsignframe_2' }); // sign frame
  addBox(M.brickNeo, PX + 85.60, 3.0, PZ + -42.90, 8.64, 6.0, 8.29, 0.25938, true, { kind: 'comms_annex_3', vaultable: false }); // comms annex block
  addBox(M.glassDark, PX + 82.74, 3.4, PZ + -58.46, 10.86, 2.2, 0.25, 0.18115, false, { kind: 'comms_annexglaze_3' }); // annex glazing band
  addBox(M.steel, PX + 122.93, 6.3, PZ + -63.38, 11.46, 0.4, 8.62, 0.39320, false, { kind: 'comms_annexcornice_3' }); // annex cornice
  addBox(M.neonGold, PX + 66.19, 4.8, PZ + -39.66, 2.2, 0.6, 0.15, 0.02618, false, { kind: 'comms_annexsign_3' }); // annex sign plate
  addBox(M.steel, PX + 74.20, 5.2, PZ + -65.31, 2.5, 0.14, 0.18, 0.31773, false, { kind: 'comms_annexsignframe_3' }); // sign frame
  addBox(M.brickNeo, PX + 107.59, 3.0, PZ + -69.31, 13.45, 6.0, 9.89, 0.30449, true, { kind: 'comms_annex_4', vaultable: false }); // comms annex block
  addBox(M.glassDark, PX + 91.41, 3.4, PZ + -49.03, 9.17, 2.2, 0.25, 0.20740, false, { kind: 'comms_annexglaze_4' }); // annex glazing band
  addBox(M.steel, PX + 104.22, 6.3, PZ + -45.70, 11.53, 0.4, 7.76, 0.04819, false, { kind: 'comms_annexcornice_4' }); // annex cornice
  addBox(M.neonGold, PX + 119.03, 4.8, PZ + -44.05, 2.2, 0.6, 0.15, 0.58652, false, { kind: 'comms_annexsign_4' }); // annex sign plate
  addBox(M.steel, PX + 76.21, 5.2, PZ + -39.52, 2.5, 0.14, 0.18, 0.59837, false, { kind: 'comms_annexsignframe_4' }); // sign frame
  addBox(M.brickNeo, PX + 85.16, 3.0, PZ + -59.43, 13.06, 6.0, 9.33, 0.30207, true, { kind: 'comms_annex_5', vaultable: false }); // comms annex block
  addBox(M.glassDark, PX + 68.30, 3.4, PZ + -30.92, 9.46, 2.2, 0.25, 0.04774, false, { kind: 'comms_annexglaze_5' }); // annex glazing band
  addBox(M.steel, PX + 112.94, 6.3, PZ + -65.21, 8.96, 0.4, 6.64, 0.23291, false, { kind: 'comms_annexcornice_5' }); // annex cornice
  addBox(M.neonGold, PX + 94.27, 4.8, PZ + -35.63, 2.2, 0.6, 0.15, 0.31188, false, { kind: 'comms_annexsign_5' }); // annex sign plate
  addBox(M.steel, PX + 67.36, 5.2, PZ + -54.17, 2.5, 0.14, 0.18, 0.43941, false, { kind: 'comms_annexsignframe_5' }); // sign frame
  addBox(M.brickNeo, PX + 73.09, 3.0, PZ + -48.67, 12.04, 6.0, 6.05, 0.55845, true, { kind: 'comms_annex_6', vaultable: false }); // comms annex block
  addBox(M.glassDark, PX + 94.63, 3.4, PZ + -46.28, 8.09, 2.2, 0.25, 0.07544, false, { kind: 'comms_annexglaze_6' }); // annex glazing band
  addBox(M.steel, PX + 67.99, 6.3, PZ + -58.87, 8.52, 0.4, 9.11, 0.48310, false, { kind: 'comms_annexcornice_6' }); // annex cornice
  addBox(M.neonGold, PX + 119.65, 4.8, PZ + -63.45, 2.2, 0.6, 0.15, 0.30207, false, { kind: 'comms_annexsign_6' }); // annex sign plate
  addBox(M.steel, PX + 94.55, 5.2, PZ + -62.94, 2.5, 0.14, 0.18, 0.47180, false, { kind: 'comms_annexsignframe_6' }); // sign frame
  addBox(M.brickNeo, PX + 105.79, 3.0, PZ + -56.32, 8.05, 6.0, 9.32, 0.41075, true, { kind: 'comms_annex_7', vaultable: false }); // comms annex block
  addBox(M.glassDark, PX + 99.02, 3.4, PZ + -55.77, 8.11, 2.2, 0.25, 0.05508, false, { kind: 'comms_annexglaze_7' }); // annex glazing band
  addBox(M.steel, PX + 64.51, 6.3, PZ + -59.22, 9.07, 0.4, 8.36, 0.06392, false, { kind: 'comms_annexcornice_7' }); // annex cornice
  addBox(M.neonGold, PX + 119.67, 4.8, PZ + -65.53, 2.2, 0.6, 0.15, 0.06715, false, { kind: 'comms_annexsign_7' }); // annex sign plate
  addBox(M.steel, PX + 121.08, 5.2, PZ + -67.80, 2.5, 0.14, 0.18, 0.14173, false, { kind: 'comms_annexsignframe_7' }); // sign frame
  addBox(M.brickNeo, PX + 113.64, 3.0, PZ + -64.66, 8.14, 6.0, 6.46, 0.33639, true, { kind: 'comms_annex_8', vaultable: false }); // comms annex block
  addBox(M.glassDark, PX + 112.51, 3.4, PZ + -61.22, 7.74, 2.2, 0.25, 0.30557, false, { kind: 'comms_annexglaze_8' }); // annex glazing band
  addBox(M.steel, PX + 81.20, 6.3, PZ + -30.19, 9.34, 0.4, 9.52, 0.36207, false, { kind: 'comms_annexcornice_8' }); // annex cornice
  addBox(M.neonGold, PX + 64.12, 4.8, PZ + -45.66, 2.2, 0.6, 0.15, 0.46778, false, { kind: 'comms_annexsign_8' }); // annex sign plate
  addBox(M.steel, PX + 61.77, 5.2, PZ + -50.46, 2.5, 0.14, 0.18, 0.39177, false, { kind: 'comms_annexsignframe_8' }); // sign frame
  addBox(M.brickNeo, PX + 66.14, 3.0, PZ + -59.21, 13.16, 6.0, 9.22, 0.39040, true, { kind: 'comms_annex_9', vaultable: false }); // comms annex block
  addBox(M.glassDark, PX + 81.59, 3.4, PZ + -38.84, 10.81, 2.2, 0.25, 0.09210, false, { kind: 'comms_annexglaze_9' }); // annex glazing band
  addBox(M.steel, PX + 60.07, 6.3, PZ + -44.72, 14.79, 0.4, 7.42, 0.16344, false, { kind: 'comms_annexcornice_9' }); // annex cornice
  addBox(M.neonGold, PX + 105.66, 4.8, PZ + -52.52, 2.2, 0.6, 0.15, 0.11909, false, { kind: 'comms_annexsign_9' }); // annex sign plate
  addBox(M.steel, PX + 68.15, 5.2, PZ + -61.21, 2.5, 0.14, 0.18, 0.46971, false, { kind: 'comms_annexsignframe_9' }); // sign frame
  addBox(M.brickNeo, PX + 133.40, 3.0, PZ + -55.13, 13.01, 6.0, 6.99, 0.43350, true, { kind: 'comms_annex_10', vaultable: false }); // comms annex block
  addBox(M.glassDark, PX + 104.20, 3.4, PZ + -31.82, 9.29, 2.2, 0.25, 0.00448, false, { kind: 'comms_annexglaze_10' }); // annex glazing band
  addBox(M.steel, PX + 117.60, 6.3, PZ + -63.36, 14.07, 0.4, 6.18, 0.04827, false, { kind: 'comms_annexcornice_10' }); // annex cornice
  addBox(M.neonGold, PX + 132.20, 4.8, PZ + -31.65, 2.2, 0.6, 0.15, 0.25121, false, { kind: 'comms_annexsign_10' }); // annex sign plate
  addBox(M.steel, PX + 119.32, 5.2, PZ + -41.23, 2.5, 0.14, 0.18, 0.19270, false, { kind: 'comms_annexsignframe_10' }); // sign frame
  addBox(M.brickNeo, PX + 126.48, 3.0, PZ + -47.61, 13.69, 6.0, 7.77, 0.47721, true, { kind: 'comms_annex_11', vaultable: false }); // comms annex block
  addBox(M.glassDark, PX + 62.15, 3.4, PZ + -56.88, 7.48, 2.2, 0.25, 0.46298, false, { kind: 'comms_annexglaze_11' }); // annex glazing band
  addBox(M.steel, PX + 61.46, 6.3, PZ + -40.65, 10.61, 0.4, 7.53, 0.08497, false, { kind: 'comms_annexcornice_11' }); // annex cornice
  addBox(M.neonGold, PX + 136.77, 4.8, PZ + -37.03, 2.2, 0.6, 0.15, 0.06839, false, { kind: 'comms_annexsign_11' }); // annex sign plate
  addBox(M.steel, PX + 97.60, 5.2, PZ + -52.31, 2.5, 0.14, 0.18, 0.16221, false, { kind: 'comms_annexsignframe_11' }); // sign frame
  addBox(M.marbleDark, PX + -120.00, 2.8, PZ + -20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_0', vaultable: false }); // arcade pier
  addBox(M.marble, PX + -117.00, 5.9, PZ + -20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_0' }); // arcade lintel
  addBox(M.steel, PX + -117.00, 4.4, PZ + -20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_0' }); // arcade rail
  addBox(M.marbleDark, PX + -113.50, 2.8, PZ + 20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_1', vaultable: false }); // arcade pier
  addBox(M.marble, PX + -110.50, 5.9, PZ + 20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_1' }); // arcade lintel
  addBox(M.steel, PX + -110.50, 4.4, PZ + 20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_1' }); // arcade rail
  addBox(M.marbleDark, PX + -107.00, 2.8, PZ + -20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_2', vaultable: false }); // arcade pier
  addBox(M.marble, PX + -104.00, 5.9, PZ + -20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_2' }); // arcade lintel
  addBox(M.steel, PX + -104.00, 4.4, PZ + -20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_2' }); // arcade rail
  addBox(M.marbleDark, PX + -100.50, 2.8, PZ + 20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_3', vaultable: false }); // arcade pier
  addBox(M.marble, PX + -97.50, 5.9, PZ + 20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_3' }); // arcade lintel
  addBox(M.steel, PX + -97.50, 4.4, PZ + 20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_3' }); // arcade rail
  addBox(M.marbleDark, PX + -94.00, 2.8, PZ + -20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_4', vaultable: false }); // arcade pier
  addBox(M.marble, PX + -91.00, 5.9, PZ + -20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_4' }); // arcade lintel
  addBox(M.steel, PX + -91.00, 4.4, PZ + -20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_4' }); // arcade rail
  addBox(M.marbleDark, PX + -87.50, 2.8, PZ + 20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_5', vaultable: false }); // arcade pier
  addBox(M.marble, PX + -84.50, 5.9, PZ + 20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_5' }); // arcade lintel
  addBox(M.steel, PX + -84.50, 4.4, PZ + 20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_5' }); // arcade rail
  addBox(M.marbleDark, PX + -81.00, 2.8, PZ + -20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_6', vaultable: false }); // arcade pier
  addBox(M.marble, PX + -78.00, 5.9, PZ + -20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_6' }); // arcade lintel
  addBox(M.steel, PX + -78.00, 4.4, PZ + -20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_6' }); // arcade rail
  addBox(M.marbleDark, PX + -74.50, 2.8, PZ + 20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_7', vaultable: false }); // arcade pier
  addBox(M.marble, PX + -71.50, 5.9, PZ + 20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_7' }); // arcade lintel
  addBox(M.steel, PX + -71.50, 4.4, PZ + 20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_7' }); // arcade rail
  addBox(M.marbleDark, PX + -68.00, 2.8, PZ + -20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_8', vaultable: false }); // arcade pier
  addBox(M.marble, PX + -65.00, 5.9, PZ + -20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_8' }); // arcade lintel
  addBox(M.steel, PX + -65.00, 4.4, PZ + -20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_8' }); // arcade rail
  addBox(M.marbleDark, PX + -61.50, 2.8, PZ + 20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_9', vaultable: false }); // arcade pier
  addBox(M.marble, PX + -58.50, 5.9, PZ + 20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_9' }); // arcade lintel
  addBox(M.steel, PX + -58.50, 4.4, PZ + 20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_9' }); // arcade rail
  addBox(M.marbleDark, PX + -55.00, 2.8, PZ + -20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_10', vaultable: false }); // arcade pier
  addBox(M.marble, PX + -52.00, 5.9, PZ + -20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_10' }); // arcade lintel
  addBox(M.steel, PX + -52.00, 4.4, PZ + -20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_10' }); // arcade rail
  addBox(M.marbleDark, PX + -48.50, 2.8, PZ + 20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_11', vaultable: false }); // arcade pier
  addBox(M.marble, PX + -45.50, 5.9, PZ + 20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_11' }); // arcade lintel
  addBox(M.steel, PX + -45.50, 4.4, PZ + 20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_11' }); // arcade rail
  addBox(M.marbleDark, PX + -42.00, 2.8, PZ + -20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_12', vaultable: false }); // arcade pier
  addBox(M.marble, PX + -39.00, 5.9, PZ + -20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_12' }); // arcade lintel
  addBox(M.steel, PX + -39.00, 4.4, PZ + -20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_12' }); // arcade rail
  addBox(M.marbleDark, PX + -35.50, 2.8, PZ + 20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_13', vaultable: false }); // arcade pier
  addBox(M.marble, PX + -32.50, 5.9, PZ + 20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_13' }); // arcade lintel
  addBox(M.steel, PX + -32.50, 4.4, PZ + 20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_13' }); // arcade rail
  addBox(M.marbleDark, PX + -29.00, 2.8, PZ + -20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_14', vaultable: false }); // arcade pier
  addBox(M.marble, PX + -26.00, 5.9, PZ + -20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_14' }); // arcade lintel
  addBox(M.steel, PX + -26.00, 4.4, PZ + -20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_14' }); // arcade rail
  addBox(M.marbleDark, PX + -22.50, 2.8, PZ + 20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_15', vaultable: false }); // arcade pier
  addBox(M.marble, PX + -19.50, 5.9, PZ + 20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_15' }); // arcade lintel
  addBox(M.steel, PX + -19.50, 4.4, PZ + 20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_15' }); // arcade rail
  addBox(M.marbleDark, PX + -16.00, 2.8, PZ + -20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_16', vaultable: false }); // arcade pier
  addBox(M.marble, PX + -13.00, 5.9, PZ + -20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_16' }); // arcade lintel
  addBox(M.steel, PX + -13.00, 4.4, PZ + -20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_16' }); // arcade rail
  addBox(M.marbleDark, PX + -9.50, 2.8, PZ + 20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_17', vaultable: false }); // arcade pier
  addBox(M.marble, PX + -6.50, 5.9, PZ + 20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_17' }); // arcade lintel
  addBox(M.steel, PX + -6.50, 4.4, PZ + 20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_17' }); // arcade rail
  addBox(M.marbleDark, PX + -3.00, 2.8, PZ + -20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_18', vaultable: false }); // arcade pier
  addBox(M.marble, PX + 0.00, 5.9, PZ + -20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_18' }); // arcade lintel
  addBox(M.steel, PX + 0.00, 4.4, PZ + -20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_18' }); // arcade rail
  addBox(M.marbleDark, PX + 3.50, 2.8, PZ + 20.00, 1.2, 5.6, 1.2, 0, true, { kind: 'arcade_pier_19', vaultable: false }); // arcade pier
  addBox(M.marble, PX + 6.50, 5.9, PZ + 20.00, 7.2, 0.6, 2.0, 0, false, { kind: 'arcade_lintel_19' }); // arcade lintel
  addBox(M.steel, PX + 6.50, 4.4, PZ + 20.00, 5.6, 0.25, 0.25, 0, false, { kind: 'arcade_rail_19' }); // arcade rail
  // perimeter keep-out collider + walkable parade/court surfaces registered above
  addAABBCollider(PX, 8.0, PZ, 150, 16.0, 120, { kind: 'pentagon_keepout' });
  // beacon blink via chunk-visible frozen instances (no material writes, no new materials)
  animated.push((t) => { const s = (t % 1.6) < 0.8; for (let i = 0; i < beacons.length; i++) beacons[i].isVisible = s; });
  return { beacons: beacons.length };
}
