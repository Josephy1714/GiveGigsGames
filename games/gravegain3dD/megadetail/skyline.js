// skyline.js - Distant hero-tower skyline mega-detail module (GraveGain 3D).
// Contents: distant hero towers, blimps with gondolas, tether lines, orbital-ring
// segments, blinking beacon caps, rooftop clutter packs.
// KIT CONTRACT (city-builder.js scout): export buildSkyline(api, detail) where
// api = {scene,BABYLON,M,addBox,addCyl,addSphere,addSurfaceBox,addAABBCollider,ROADS,
// CIRCLES,DISTRICTS,BUILDING_ZONES,LANDMARKS,getPotomacCenterZ,getPotomacHalfWidth,
// getDistrictAt,rand,isWaterAt,isPointInAnyCircle,registerChunkMesh,towers,animated}.
// RULES OBEYED: ONLY shared M.* materials (never new StandardMaterial); every static
// mesh goes through addBox/addCyl/addSphere (freeze + isPickable=false +
// registerChunkMesh LOD/cull hook); repeats via shared-source instancing inside those
// helpers; seeded api.rand only (R); heavy sub-parts gated on DETAIL (0..3).
export function buildSkyline(api, detailArg) {
  const { M, addBox, addCyl, addSphere, addSurfaceBox, addAABBCollider,
    ROADS, getDistrictAt, rand, isWaterAt, isPointInAnyCircle, animated } = api;
  const R = () => rand();
  const D = (typeof detailArg === 'number') ? detailArg : ((api && typeof api.detail === 'number') ? api.detail : 3);
  const stats = { boxes: 0, cyls: 0, spheres: 0, colliders: 0 };
  const _beacons = []; const _blimps = [];
  const B = (m,x,y,z,w,h,d,r=0,c=false,meta) => { const k = addBox(m,x,y,z,w,h,d,r,c,meta||{}); stats.boxes++; return k; };
  const C = (m,x,y,z,dm,h,c=false,meta) => { const k = addCyl(m,x,y,z,dm,h,c,meta||{}); stats.cyls++; return k; };
  const S = (m,x,y,z,a,b2,c2) => { const k = addSphere(m,x,y,z,a,b2,c2); stats.spheres++; return k; };
  const K = (x,y,z,w,h,d,meta) => { addAABBCollider(x,y,z,w,h,d,meta||{}); stats.colliders++; };
  function clearOf(x, z) {
    try { if (isWaterAt(x, z).inWater) return false; } catch (e) {}
    try { if (isPointInAnyCircle(x, z)) return false; } catch (e2) {}
    if (Array.isArray(ROADS)) {
      for (let i = 0; i < ROADS.length; i++) {
        const r = ROADS[i];
        const vx = r.x2 - r.x1, vz = r.z2 - r.z1;
        const lenSq = vx * vx + vz * vz;
        const t = lenSq > 0 ? Math.max(0, Math.min(1, ((x - r.x1) * vx + (z - r.z1) * vz) / lenSq)) : 0;
        const dx = x - (r.x1 + t * vx), dz = z - (r.z1 + t * vz);
        const hw = (r.width || 14) * 0.5 + 24;
        if (dx * dx + dz * dz < hw * hw) return false;
      }
    }
    return true;
  }
  function beacon(x, y, z, mat, ph) { const m = S(mat, x, y, z, 1.1, 1.1, 1.1); try { m._ph = ph; } catch (e) {} _beacons.push(m); return m; }
  function glazingBars(cx, cy, cz, w, h, face, mat) {
    // vertical glazing bars across one facade band
    const n = 6; for (let i = 0; i < n; i++) {
      const o = -w / 2 + (i + 0.5) * (w / n);
      if (face === 'N') B(mat, cx + o, cy, cz + 0.18, 0.22, h, 0.22);
      else if (face === 'S') B(mat, cx + o, cy, cz - 0.18, 0.22, h, 0.22);
      else if (face === 'E') B(mat, cx + 0.18, cy, cz + o, 0.22, h, 0.22);
      else B(mat, cx - 0.18, cy, cz + o, 0.22, h, 0.22);
    }
  }
  function dentilCourse(cx, cy, cz, w, d, mat) {
    // dentil trim blocks around a cornice perimeter
    const nx = 8; for (let i = 0; i < nx; i++) {
      const o = -w / 2 + (i + 0.5) * (w / nx);
      B(mat, cx + o, cy, cz + d / 2, 0.5, 0.5, 0.5);
      B(mat, cx + o, cy, cz - d / 2, 0.5, 0.5, 0.5);
    }
    const nz = 6; for (let j = 0; j < nz; j++) {
      const o = -d / 2 + (j + 0.5) * (d / nz);
      B(mat, cx + w / 2, cy, cz + o, 0.5, 0.5, 0.5);
      B(mat, cx - w / 2, cy, cz + o, 0.5, 0.5, 0.5);
    }
  }
  function railingRing(cx, cy, cz, w, d, mat, postMat) {
    // perimeter railing: top rail bars + baluster posts
    B(mat, cx, cy + 0.95, cz + d / 2, w, 0.14, 0.14);
    B(mat, cx, cy + 0.95, cz - d / 2, w, 0.14, 0.14);
    B(mat, cx + w / 2, cy + 0.95, cz, 0.14, 0.14, d);
    B(mat, cx - w / 2, cy + 0.95, cz, 0.14, 0.14, d);
    B(mat, cx, cy + 0.45, cz + d / 2, w, 0.10, 0.10);
    B(mat, cx, cy + 0.45, cz - d / 2, w, 0.10, 0.10);
    const nx = Math.max(4, Math.round(w / 2.2));
    for (let i = 0; i <= nx; i++) {
      const o = -w / 2 + i * (w / nx);
      B(postMat, cx + o, cy + 0.5, cz + d / 2, 0.14, 1.0, 0.14);
      B(postMat, cx + o, cy + 0.5, cz - d / 2, 0.14, 1.0, 0.14);
    }
    const nz = Math.max(4, Math.round(d / 2.2));
    for (let j = 0; j <= nz; j++) {
      const o = -d / 2 + j * (d / nz);
      B(postMat, cx + w / 2, cy + 0.5, cz + o, 0.14, 1.0, 0.14);
      B(postMat, cx - w / 2, cy + 0.5, cz + o, 0.14, 1.0, 0.14);
    }
  }

  // ===== HERO TOWER T0 at (-655.75,-17.6) h=229.12 =====
  if (clearOf(-655.75, -17.6)) {
    K(-655.75, -29.77, 0, 45.62, 235.12, 32.33, { kind: 'herotower' });
    B(M.concrete, -655.75, 1.5, -17.6, 47.62, 3.0, 34.33, 0, true, { kind: 'podium' }); // podium slab T0
    B(M.marbleDark, -655.75, 4.6, -17.6, 43.62, 3.2, 30.33, 0, true); // podium upper T0
    B(M.glassDark, -655.75, 4.6, -17.6, 44.02, 2.0, 30.73); // lobby glazing band T0
    B(M.steel, -655.75, 6.35, -17.6, 44.62, 0.5, 31.33); // podium cornice T0
    B(M.sidewalk, -655.75, 3.15, -17.6, 45.62, 0.3, 32.33); // podium string course T0
    B(M.concrete, -655.75, 54.72, -17.6, 37.62, 96.23, 24.33, 0, true); // shaft lower T0
    B(M.glassDark, -655.75, 54.72, -17.6, 38.02, 59.66, 24.73); // curtain wall lower T0
    B(M.winCyan, -655.75, 72.04, -17.6, 38.12, 9.62, 24.83); // lit band L1 T0
    B(M.winGold, -655.75, 43.17, -17.6, 38.12, 7.7, 24.83); // lit band L2 T0
    B(M.steel, -655.75, 102.83, -17.6, 38.82, 0.9, 25.53); // setback cornice 1 T0
    B(M.concrete, -655.75, 140.63, -17.6, 32.35, 75.61, 20.92, 0, true); // shaft mid T0
    B(M.glassDark, -655.75, 140.63, -17.6, 32.75, 46.88, 21.32); // curtain wall mid T0
    B(M.winPink, -655.75, 152.73, -17.6, 32.85, 7.56, 21.42); // lit band M1 T0
    B(M.winCyan, -655.75, 130.04, -17.6, 32.85, 6.05, 21.42); // lit band M2 T0
    B(M.steel, -655.75, 178.44, -17.6, 33.55, 0.9, 22.12); // setback cornice 2 T0
    B(M.concrete, -655.75, 207.08, -17.6, 26.33, 57.28, 17.03, 0, true); // shaft upper T0
    B(M.glassDark, -655.75, 207.08, -17.6, 26.73, 34.37, 17.43); // curtain wall upper T0
    B(M.winGold, -655.75, 215.1, -17.6, 26.83, 6.87, 17.53); // crown lit band T0
    B(M.marble, -655.75, 235.72, -17.6, 27.93, 1.1, 18.63); // parapet cap T0
    B(M.steel, -674.96, 54.72, -30.16, 0.7, 96.23, 0.7); // corner fin T0
    B(M.steel, -672.33, 140.63, -28.46, 0.6, 75.61, 0.6); // corner fin mid T0
    B(M.steel, -674.96, 54.72, -5.04, 0.7, 96.23, 0.7); // corner fin T0
    B(M.steel, -672.33, 140.63, -6.74, 0.6, 75.61, 0.6); // corner fin mid T0
    B(M.steel, -636.54, 54.72, -30.16, 0.7, 96.23, 0.7); // corner fin T0
    B(M.steel, -639.17, 140.63, -28.46, 0.6, 75.61, 0.6); // corner fin mid T0
    B(M.steel, -636.54, 54.72, -5.04, 0.7, 96.23, 0.7); // corner fin T0
    B(M.steel, -639.17, 140.63, -6.74, 0.6, 75.61, 0.6); // corner fin mid T0
    glazingBars(-655.75, 54.72, -5.44, 37.62, 48.12, 'N', M.steel); // mullions lower N T0
    glazingBars(-655.75, 54.72, -29.77, 37.62, 48.12, 'S', M.steel); // mullions lower S T0
    glazingBars(-655.75, 140.63, -7.14, 32.35, 37.8, 'N', M.steel); // mullions mid N T0
    glazingBars(-655.75, 140.63, -28.06, 32.35, 37.8, 'S', M.steel); // mullions mid S T0
    glazingBars(-655.75, 207.08, -9.09, 26.33, 28.64, 'N', M.steel); // mullions upper N T0
    dentilCourse(-655.75, 102.23, -17.6, 38.82, 25.53, M.marbleDark); // dentils 1 T0
    dentilCourse(-655.75, 177.84, -17.6, 33.55, 22.12, M.marbleDark); // dentils 2 T0
    railingRing(-655.75, 102.83, -17.6, 34.35, 22.92, M.steel, M.steel); // setback railing T0
    B(M.steel, -655.75, 201.35, -8.19, 18.43, 3.4, 0.5); // signage frame T0
    B(M.neonCyan, -655.75, 203.25, -8.19, 17.38, 0.28, 0.28); // signage tracer T0
    B(M.steel, -662.33, 201.35, -8.19, 0.3, 4.2, 0.3); // sign mast L T0
    B(M.steel, -649.17, 201.35, -8.19, 0.3, 4.2, 0.3); // sign mast R T0
    B(M.steel, -655.75, 238.92, -17.6, 10.53, 6.4, 6.81); // crown block T0
    B(M.neonCyan, -655.75, 240.72, -17.6, 11.59, 0.3, 7.49); // crown tracer T0
    C(M.steel, -655.75, 245.22, -17.6, 1.2, 7.0); // beacon mast T0
    C(M.signalHousing, -655.75, 248.32, -17.6, 1.8, 1.2); // beacon housing T0
    beacon(-655.75, 249.52, -17.6, M.neonCyan, 0.000); // beacon cap T0
    if (D >= 1) { // rooftop clutter pack T0
      B(M.armorDeck, -657.86, 236.92, -24.04, 2.68, 1.4, 2.32); // AC unit T0-0
      C(M.steel, -656.06, 236.72, -24.04, 0.5, 1.6); // vent T0-0
      B(M.armorDeck, -660.62, 236.92, -18.31, 2.62, 1.4, 1.98); // AC unit T0-1
      C(M.steel, -658.82, 236.72, -18.31, 0.5, 1.6); // vent T0-1
      B(M.armorDeck, -646.12, 236.92, -14.45, 3.38, 1.4, 2.26); // AC unit T0-2
      C(M.steel, -644.32, 236.72, -14.45, 0.5, 1.6); // vent T0-2
      B(M.armorDeck, -654.09, 236.92, -18.34, 1.63, 1.4, 2.12); // AC unit T0-3
      C(M.steel, -652.29, 236.72, -18.34, 0.5, 1.6); // vent T0-3
      B(M.armorDeck, -666.11, 236.92, -18.04, 2.01, 1.4, 1.54); // AC unit T0-4
      C(M.steel, -664.31, 236.72, -18.04, 0.5, 1.6); // vent T0-4
      B(M.armorDeck, -646.73, 236.92, -21.27, 3.1, 1.4, 1.41); // AC unit T0-5
      C(M.steel, -644.93, 236.72, -21.27, 0.5, 1.6); // vent T0-5
      railingRing(-655.75, 236.32, -17.6, 27.53, 18.23, M.steel, M.steel); // roof railing T0
    }
    if (D >= 2) { // antenna farm + trim T0
      C(M.steel, -649.59, 241.43, -18.92, 0.35, 11.41); // whip antenna T0-0
      B(M.signalHousing, -649.59, 236.52, -18.92, 0.9, 0.9, 0.9); // antenna base T0-0
      C(M.steel, -650.62, 240.21, -18.06, 0.35, 8.97); // whip antenna T0-1
      B(M.signalHousing, -650.62, 236.52, -18.06, 0.9, 0.9, 0.9); // antenna base T0-1
      C(M.steel, -660.5, 241.56, -18.7, 0.35, 11.67); // whip antenna T0-2
      B(M.signalHousing, -660.5, 236.52, -18.7, 0.9, 0.9, 0.9); // antenna base T0-2
      C(M.steel, -651.01, 238.47, -12.37, 0.35, 5.51); // whip antenna T0-3
      B(M.signalHousing, -651.01, 236.52, -12.37, 0.9, 0.9, 0.9); // antenna base T0-3
      C(M.steel, -657.73, 241.41, -20.18, 0.35, 11.38); // whip antenna T0-4
      B(M.signalHousing, -657.73, 236.52, -20.18, 0.9, 0.9, 0.9); // antenna base T0-4
      B(M.marble, -655.75, 9.6, -5.09, 38.42, 0.35, 0.35); // belt course L0 T0
      B(M.marble, -655.75, 105.83, -6.79, 33.15, 0.35, 0.35); // belt course M0 T0
      B(M.marble, -655.75, 33.66, -5.09, 38.42, 0.35, 0.35); // belt course L1 T0
      B(M.marble, -655.75, 124.73, -6.79, 33.15, 0.35, 0.35); // belt course M1 T0
      B(M.marble, -655.75, 57.72, -5.09, 38.42, 0.35, 0.35); // belt course L2 T0
      B(M.marble, -655.75, 143.63, -6.79, 33.15, 0.35, 0.35); // belt course M2 T0
      B(M.marble, -655.75, 81.77, -5.09, 38.42, 0.35, 0.35); // belt course L3 T0
      B(M.marble, -655.75, 162.54, -6.79, 33.15, 0.35, 0.35); // belt course M3 T0
      S(M.holoBlue, -655.75, 241.22, -17.6, 7.9, 1.2, 0.6); // holo crown marker T0
    }
    if (D >= 3) { // skybridge stub + extra crown T0
      B(M.steel, -630.94, 73.96, -17.6, 12.0, 2.2, 3.0); // skybridge stub T0
      B(M.glassDark, -630.94, 73.96, -17.6, 12.2, 1.4, 3.2); // skybridge glazing T0
      B(M.neonCyan, -630.94, 75.36, -17.6, 12.2, 0.22, 0.22); // skybridge tracer T0
      B(M.marbleDark, -655.75, 242.62, -17.6, 13.16, 0.6, 8.52); // crown step T0
      C(M.steel, -655.75, 243.92, -17.6, 8.95, 1.4); // crown drum T0
    }
  }

  // ===== HERO TOWER T1 at (847.12,219.4) h=236.46 =====
  if (clearOf(847.12, 219.4)) {
    K(847.12, 205.85, 0, 42.98, 242.46, 35.10, { kind: 'herotower' });
    B(M.concrete, 847.12, 1.5, 219.4, 44.98, 3.0, 37.10, 0, true, { kind: 'podium' }); // podium slab T1
    B(M.marbleDark, 847.12, 4.6, 219.4, 40.98, 3.2, 33.10, 0, true); // podium upper T1
    B(M.glassDark, 847.12, 4.6, 219.4, 41.38, 2.0, 33.50); // lobby glazing band T1
    B(M.steel, 847.12, 6.35, 219.4, 41.98, 0.5, 34.10); // podium cornice T1
    B(M.sidewalk, 847.12, 3.15, 219.4, 42.98, 0.3, 35.10); // podium string course T1
    B(M.concrete, 847.12, 56.26, 219.4, 34.98, 99.31, 27.1, 0, true); // shaft lower T1
    B(M.glassDark, 847.12, 56.26, 219.4, 35.38, 61.57, 27.50); // curtain wall lower T1
    B(M.winCyan, 847.12, 74.14, 219.4, 35.48, 9.93, 27.60); // lit band L1 T1
    B(M.winGold, 847.12, 44.34, 219.4, 35.48, 7.94, 27.60); // lit band L2 T1
    B(M.steel, 847.12, 105.91, 219.4, 36.18, 0.9, 28.30); // setback cornice 1 T1
    B(M.concrete, 847.12, 144.93, 219.4, 30.08, 78.03, 23.31, 0, true); // shaft mid T1
    B(M.glassDark, 847.12, 144.93, 219.4, 30.48, 48.38, 23.71); // curtain wall mid T1
    B(M.winPink, 847.12, 157.41, 219.4, 30.58, 7.8, 23.81); // lit band M1 T1
    B(M.winCyan, 847.12, 134.01, 219.4, 30.58, 6.24, 23.81); // lit band M2 T1
    B(M.steel, 847.12, 183.94, 219.4, 31.28, 0.9, 24.51); // setback cornice 2 T1
    B(M.concrete, 847.12, 213.5, 219.4, 24.49, 59.12, 18.97, 0, true); // shaft upper T1
    B(M.glassDark, 847.12, 213.5, 219.4, 24.89, 35.47, 19.37); // curtain wall upper T1
    B(M.winGold, 847.12, 221.78, 219.4, 24.99, 7.09, 19.47); // crown lit band T1
    B(M.marble, 847.12, 243.06, 219.4, 26.09, 1.1, 20.57); // parapet cap T1
    B(M.steel, 829.23, 56.26, 205.45, 0.7, 99.31, 0.7); // corner fin T1
    B(M.steel, 831.68, 144.93, 207.34, 0.6, 78.03, 0.6); // corner fin mid T1
    B(M.steel, 829.23, 56.26, 233.35, 0.7, 99.31, 0.7); // corner fin T1
    B(M.steel, 831.68, 144.93, 231.46, 0.6, 78.03, 0.6); // corner fin mid T1
    B(M.steel, 865.01, 56.26, 205.45, 0.7, 99.31, 0.7); // corner fin T1
    B(M.steel, 862.56, 144.93, 207.34, 0.6, 78.03, 0.6); // corner fin mid T1
    B(M.steel, 865.01, 56.26, 233.35, 0.7, 99.31, 0.7); // corner fin T1
    B(M.steel, 862.56, 144.93, 231.46, 0.6, 78.03, 0.6); // corner fin mid T1
    glazingBars(847.12, 56.26, 232.95, 34.98, 49.66, 'N', M.steel); // mullions lower N T1
    glazingBars(847.12, 56.26, 205.85, 34.98, 49.66, 'S', M.steel); // mullions lower S T1
    glazingBars(847.12, 144.93, 231.06, 30.08, 39.02, 'N', M.steel); // mullions mid N T1
    glazingBars(847.12, 144.93, 207.75, 30.08, 39.02, 'S', M.steel); // mullions mid S T1
    glazingBars(847.12, 213.5, 228.88, 24.49, 29.56, 'N', M.steel); // mullions upper N T1
    dentilCourse(847.12, 105.31, 219.4, 36.18, 28.30, M.marbleDark); // dentils 1 T1
    dentilCourse(847.12, 183.34, 219.4, 31.28, 24.51, M.marbleDark); // dentils 2 T1
    railingRing(847.12, 105.91, 219.4, 32.08, 25.31, M.steel, M.steel); // setback railing T1
    B(M.steel, 847.12, 207.59, 229.78, 17.14, 3.4, 0.5); // signage frame T1
    B(M.neonGold, 847.12, 209.49, 229.78, 16.16, 0.28, 0.28); // signage tracer T1
    B(M.steel, 841.00, 207.59, 229.78, 0.3, 4.2, 0.3); // sign mast L T1
    B(M.steel, 853.24, 207.59, 229.78, 0.3, 4.2, 0.3); // sign mast R T1
    B(M.steel, 847.12, 246.26, 219.4, 9.8, 6.4, 7.59); // crown block T1
    B(M.neonGold, 847.12, 248.06, 219.4, 10.78, 0.3, 8.35); // crown tracer T1
    C(M.steel, 847.12, 252.56, 219.4, 1.2, 7.0); // beacon mast T1
    C(M.signalHousing, 847.12, 255.66, 219.4, 1.8, 1.2); // beacon housing T1
    beacon(847.12, 256.86, 219.4, M.neonGold, 0.370); // beacon cap T1
    if (D >= 1) { // rooftop clutter pack T1
      B(M.armorDeck, 856.61, 244.26, 213.19, 2.56, 1.4, 2.1); // AC unit T1-0
      C(M.steel, 858.41, 244.06, 213.19, 0.5, 1.6); // vent T1-0
      B(M.armorDeck, 852.99, 244.26, 224.66, 1.62, 1.4, 2.45); // AC unit T1-1
      C(M.steel, 854.79, 244.06, 224.66, 0.5, 1.6); // vent T1-1
      B(M.armorDeck, 839.05, 244.26, 220.23, 1.78, 1.4, 2.03); // AC unit T1-2
      C(M.steel, 840.85, 244.06, 220.23, 0.5, 1.6); // vent T1-2
      B(M.armorDeck, 849.07, 244.26, 217.8, 3.03, 1.4, 1.8); // AC unit T1-3
      C(M.steel, 850.87, 244.06, 217.8, 0.5, 1.6); // vent T1-3
      B(M.armorDeck, 843.6, 244.26, 222.53, 1.65, 1.4, 1.99); // AC unit T1-4
      C(M.steel, 845.4, 244.06, 222.53, 0.5, 1.6); // vent T1-4
      B(M.armorDeck, 852.94, 244.26, 220.82, 3.31, 1.4, 1.83); // AC unit T1-5
      C(M.steel, 854.74, 244.06, 220.82, 0.5, 1.6); // vent T1-5
      railingRing(847.12, 243.66, 219.4, 25.69, 20.17, M.steel, M.steel); // roof railing T1
    }
    if (D >= 2) { // antenna farm + trim T1
      C(M.steel, 854.0, 248.69, 215.53, 0.35, 11.27); // whip antenna T1-0
      B(M.signalHousing, 854.0, 243.86, 215.53, 0.9, 0.9, 0.9); // antenna base T1-0
      C(M.steel, 851.21, 247.05, 220.61, 0.35, 7.97); // whip antenna T1-1
      B(M.signalHousing, 851.21, 243.86, 220.61, 0.9, 0.9, 0.9); // antenna base T1-1
      C(M.steel, 842.43, 246.94, 216.06, 0.35, 7.77); // whip antenna T1-2
      B(M.signalHousing, 842.43, 243.86, 216.06, 0.9, 0.9, 0.9); // antenna base T1-2
      C(M.steel, 840.02, 246.03, 224.26, 0.35, 5.93); // whip antenna T1-3
      B(M.signalHousing, 840.02, 243.86, 224.26, 0.9, 0.9, 0.9); // antenna base T1-3
      C(M.steel, 849.73, 248.88, 216.14, 0.35, 11.64); // whip antenna T1-4
      B(M.signalHousing, 849.73, 243.86, 216.14, 0.9, 0.9, 0.9); // antenna base T1-4
      B(M.marble, 847.12, 9.6, 233.30, 35.78, 0.35, 0.35); // belt course L0 T1
      B(M.marble, 847.12, 108.91, 231.41, 30.88, 0.35, 0.35); // belt course M0 T1
      B(M.marble, 847.12, 34.43, 233.30, 35.78, 0.35, 0.35); // belt course L1 T1
      B(M.marble, 847.12, 128.42, 231.41, 30.88, 0.35, 0.35); // belt course M1 T1
      B(M.marble, 847.12, 59.26, 233.30, 35.78, 0.35, 0.35); // belt course L2 T1
      B(M.marble, 847.12, 147.93, 231.41, 30.88, 0.35, 0.35); // belt course M2 T1
      B(M.marble, 847.12, 84.08, 233.30, 35.78, 0.35, 0.35); // belt course L3 T1
      B(M.marble, 847.12, 167.43, 231.41, 30.88, 0.35, 0.35); // belt course M3 T1
      S(M.holoBlue, 847.12, 248.56, 219.4, 7.35, 1.2, 0.6); // holo crown marker T1
    }
    if (D >= 3) { // skybridge stub + extra crown T1
      B(M.steel, 870.61, 76.12, 219.4, 12.0, 2.2, 3.0); // skybridge stub T1
      B(M.glassDark, 870.61, 76.12, 219.4, 12.2, 1.4, 3.2); // skybridge glazing T1
      B(M.neonGold, 870.61, 77.52, 219.4, 12.2, 0.22, 0.22); // skybridge tracer T1
      B(M.marbleDark, 847.12, 249.96, 219.4, 12.24, 0.6, 9.48); // crown step T1
      C(M.steel, 847.12, 251.26, 219.4, 8.33, 1.4); // crown drum T1
    }
  }

  // ===== HERO TOWER T2 at (-596.44,-780.81) h=150.66 =====
  if (clearOf(-596.44, -780.81)) {
    K(-596.44, -794.16, 0, 40.89, 156.66, 34.70, { kind: 'herotower' });
    B(M.concrete, -596.44, 1.5, -780.81, 42.89, 3.0, 36.70, 0, true, { kind: 'podium' }); // podium slab T2
    B(M.marbleDark, -596.44, 4.6, -780.81, 38.89, 3.2, 32.70, 0, true); // podium upper T2
    B(M.glassDark, -596.44, 4.6, -780.81, 39.29, 2.0, 33.10); // lobby glazing band T2
    B(M.steel, -596.44, 6.35, -780.81, 39.89, 0.5, 33.70); // podium cornice T2
    B(M.sidewalk, -596.44, 3.15, -780.81, 40.89, 0.3, 34.70); // podium string course T2
    B(M.concrete, -596.44, 38.24, -780.81, 32.89, 63.28, 26.7, 0, true); // shaft lower T2
    B(M.glassDark, -596.44, 38.24, -780.81, 33.29, 39.23, 27.10); // curtain wall lower T2
    B(M.winCyan, -596.44, 49.63, -780.81, 33.39, 6.33, 27.20); // lit band L1 T2
    B(M.winGold, -596.44, 30.65, -780.81, 33.39, 5.06, 27.20); // lit band L2 T2
    B(M.steel, -596.44, 69.88, -780.81, 34.09, 0.9, 27.90); // setback cornice 1 T2
    B(M.concrete, -596.44, 94.74, -780.81, 28.29, 49.72, 22.96, 0, true); // shaft mid T2
    B(M.glassDark, -596.44, 94.74, -780.81, 28.69, 30.83, 23.36); // curtain wall mid T2
    B(M.winPink, -596.44, 102.7, -780.81, 28.79, 4.97, 23.46); // lit band M1 T2
    B(M.winCyan, -596.44, 87.78, -780.81, 28.79, 3.98, 23.46); // lit band M2 T2
    B(M.steel, -596.44, 119.6, -780.81, 29.49, 0.9, 24.16); // setback cornice 2 T2
    B(M.concrete, -596.44, 138.43, -780.81, 23.02, 37.66, 18.69, 0, true); // shaft upper T2
    B(M.glassDark, -596.44, 138.43, -780.81, 23.42, 22.6, 19.09); // curtain wall upper T2
    B(M.winGold, -596.44, 143.7, -780.81, 23.52, 4.52, 19.19); // crown lit band T2
    B(M.marble, -596.44, 157.26, -780.81, 24.62, 1.1, 20.29); // parapet cap T2
    B(M.steel, -613.29, 38.24, -794.56, 0.7, 63.28, 0.7); // corner fin T2
    B(M.steel, -610.99, 94.74, -792.69, 0.6, 49.72, 0.6); // corner fin mid T2
    B(M.steel, -613.29, 38.24, -767.06, 0.7, 63.28, 0.7); // corner fin T2
    B(M.steel, -610.99, 94.74, -768.93, 0.6, 49.72, 0.6); // corner fin mid T2
    B(M.steel, -579.6, 38.24, -794.56, 0.7, 63.28, 0.7); // corner fin T2
    B(M.steel, -581.9, 94.74, -792.69, 0.6, 49.72, 0.6); // corner fin mid T2
    B(M.steel, -579.6, 38.24, -767.06, 0.7, 63.28, 0.7); // corner fin T2
    B(M.steel, -581.9, 94.74, -768.93, 0.6, 49.72, 0.6); // corner fin mid T2
    glazingBars(-596.44, 38.24, -767.46, 32.89, 31.64, 'N', M.steel); // mullions lower N T2
    glazingBars(-596.44, 38.24, -794.16, 32.89, 31.64, 'S', M.steel); // mullions lower S T2
    glazingBars(-596.44, 94.74, -769.33, 28.29, 24.86, 'N', M.steel); // mullions mid N T2
    glazingBars(-596.44, 94.74, -792.29, 28.29, 24.86, 'S', M.steel); // mullions mid S T2
    glazingBars(-596.44, 138.43, -771.46, 23.02, 18.83, 'N', M.steel); // mullions upper N T2
    dentilCourse(-596.44, 69.28, -780.81, 34.09, 27.90, M.marbleDark); // dentils 1 T2
    dentilCourse(-596.44, 119.0, -780.81, 29.49, 24.16, M.marbleDark); // dentils 2 T2
    railingRing(-596.44, 69.88, -780.81, 30.29, 24.96, M.steel, M.steel); // setback railing T2
    B(M.steel, -596.44, 134.66, -770.56, 16.11, 3.4, 0.5); // signage frame T2
    B(M.neonPink, -596.44, 136.56, -770.56, 15.19, 0.28, 0.28); // signage tracer T2
    B(M.steel, -602.20, 134.66, -770.56, 0.3, 4.2, 0.3); // sign mast L T2
    B(M.steel, -590.69, 134.66, -770.56, 0.3, 4.2, 0.3); // sign mast R T2
    B(M.steel, -596.44, 160.46, -780.81, 9.21, 6.4, 7.48); // crown block T2
    B(M.neonPink, -596.44, 162.26, -780.81, 10.13, 0.3, 8.22); // crown tracer T2
    C(M.steel, -596.44, 166.76, -780.81, 1.2, 7.0); // beacon mast T2
    C(M.signalHousing, -596.44, 169.86, -780.81, 1.8, 1.2); // beacon housing T2
    beacon(-596.44, 171.06, -780.81, M.neonPink, 0.740); // beacon cap T2
    if (D >= 1) { // rooftop clutter pack T2
      B(M.armorDeck, -596.4, 158.46, -786.69, 2.23, 1.4, 1.94); // AC unit T2-0
      C(M.steel, -594.6, 158.26, -786.69, 0.5, 1.6); // vent T2-0
      B(M.armorDeck, -605.73, 158.46, -780.22, 2.97, 1.4, 2.14); // AC unit T2-1
      C(M.steel, -603.93, 158.26, -780.22, 0.5, 1.6); // vent T2-1
      B(M.armorDeck, -597.17, 158.46, -782.51, 2.39, 1.4, 1.57); // AC unit T2-2
      C(M.steel, -595.37, 158.26, -782.51, 0.5, 1.6); // vent T2-2
      B(M.armorDeck, -588.8, 158.46, -777.16, 2.8, 1.4, 1.42); // AC unit T2-3
      C(M.steel, -587.0, 158.26, -777.16, 0.5, 1.6); // vent T2-3
      B(M.armorDeck, -590.47, 158.46, -787.24, 1.76, 1.4, 2.52); // AC unit T2-4
      C(M.steel, -588.67, 158.26, -787.24, 0.5, 1.6); // vent T2-4
      B(M.armorDeck, -602.52, 158.46, -785.15, 2.65, 1.4, 2.15); // AC unit T2-5
      C(M.steel, -600.72, 158.26, -785.15, 0.5, 1.6); // vent T2-5
      railingRing(-596.44, 157.86, -780.81, 24.22, 19.89, M.steel, M.steel); // roof railing T2
    }
    if (D >= 2) { // antenna farm + trim T2
      C(M.steel, -596.22, 161.41, -775.92, 0.35, 8.29); // whip antenna T2-0
      B(M.signalHousing, -596.22, 158.06, -775.92, 0.9, 0.9, 0.9); // antenna base T2-0
      C(M.steel, -602.38, 159.44, -778.45, 0.35, 4.35); // whip antenna T2-1
      B(M.signalHousing, -602.38, 158.06, -778.45, 0.9, 0.9, 0.9); // antenna base T2-1
      C(M.steel, -596.76, 160.14, -781.38, 0.35, 5.77); // whip antenna T2-2
      B(M.signalHousing, -596.76, 158.06, -781.38, 0.9, 0.9, 0.9); // antenna base T2-2
      C(M.steel, -597.0, 163.04, -778.21, 0.35, 11.57); // whip antenna T2-3
      B(M.signalHousing, -597.0, 158.06, -778.21, 0.9, 0.9, 0.9); // antenna base T2-3
      C(M.steel, -593.85, 162.63, -782.25, 0.35, 10.75); // whip antenna T2-4
      B(M.signalHousing, -593.85, 158.06, -782.25, 0.9, 0.9, 0.9); // antenna base T2-4
      B(M.marble, -596.44, 9.6, -767.11, 33.69, 0.35, 0.35); // belt course L0 T2
      B(M.marble, -596.44, 72.88, -768.98, 29.09, 0.35, 0.35); // belt course M0 T2
      B(M.marble, -596.44, 25.42, -767.11, 33.69, 0.35, 0.35); // belt course L1 T2
      B(M.marble, -596.44, 85.31, -768.98, 29.09, 0.35, 0.35); // belt course M1 T2
      B(M.marble, -596.44, 41.24, -767.11, 33.69, 0.35, 0.35); // belt course L2 T2
      B(M.marble, -596.44, 97.74, -768.98, 29.09, 0.35, 0.35); // belt course M2 T2
      B(M.marble, -596.44, 57.06, -767.11, 33.69, 0.35, 0.35); // belt course L3 T2
      B(M.marble, -596.44, 110.17, -768.98, 29.09, 0.35, 0.35); // belt course M3 T2
      S(M.holoBlue, -596.44, 162.76, -780.81, 6.91, 1.2, 0.6); // holo crown marker T2
    }
    if (D >= 3) { // skybridge stub + extra crown T2
      B(M.steel, -574.00, 50.9, -780.81, 12.0, 2.2, 3.0); // skybridge stub T2
      B(M.glassDark, -574.00, 50.9, -780.81, 12.2, 1.4, 3.2); // skybridge glazing T2
      B(M.neonPink, -574.00, 52.3, -780.81, 12.2, 0.22, 0.22); // skybridge tracer T2
      B(M.marbleDark, -596.44, 164.16, -780.81, 11.51, 0.6, 9.35); // crown step T2
      C(M.steel, -596.44, 165.46, -780.81, 7.83, 1.4); // crown drum T2
    }
  }

  // ===== HERO TOWER T3 at (605.71,801.89) h=210.46 =====
  if (clearOf(605.71, 801.89)) {
    K(605.71, 787.28, 0, 41.98, 216.46, 37.22, { kind: 'herotower' });
    B(M.concrete, 605.71, 1.5, 801.89, 43.98, 3.0, 39.22, 0, true, { kind: 'podium' }); // podium slab T3
    B(M.marbleDark, 605.71, 4.6, 801.89, 39.98, 3.2, 35.22, 0, true); // podium upper T3
    B(M.glassDark, 605.71, 4.6, 801.89, 40.38, 2.0, 35.62); // lobby glazing band T3
    B(M.steel, 605.71, 6.35, 801.89, 40.98, 0.5, 36.22); // podium cornice T3
    B(M.sidewalk, 605.71, 3.15, 801.89, 41.98, 0.3, 37.22); // podium string course T3
    B(M.concrete, 605.71, 50.8, 801.89, 33.98, 88.39, 29.22, 0, true); // shaft lower T3
    B(M.glassDark, 605.71, 50.8, 801.89, 34.38, 54.8, 29.62); // curtain wall lower T3
    B(M.winCyan, 605.71, 66.71, 801.89, 34.48, 8.84, 29.72); // lit band L1 T3
    B(M.winGold, 605.71, 40.19, 801.89, 34.48, 7.07, 29.72); // lit band L2 T3
    B(M.steel, 605.71, 94.99, 801.89, 35.18, 0.9, 30.42); // setback cornice 1 T3
    B(M.concrete, 605.71, 129.72, 801.89, 29.22, 69.45, 25.13, 0, true); // shaft mid T3
    B(M.glassDark, 605.71, 129.72, 801.89, 29.62, 43.06, 25.53); // curtain wall mid T3
    B(M.winPink, 605.71, 140.83, 801.89, 29.72, 6.95, 25.63); // lit band M1 T3
    B(M.winCyan, 605.71, 120.0, 801.89, 29.72, 5.56, 25.63); // lit band M2 T3
    B(M.steel, 605.71, 164.44, 801.89, 30.42, 0.9, 26.33); // setback cornice 2 T3
    B(M.concrete, 605.71, 190.75, 801.89, 23.79, 52.62, 20.45, 0, true); // shaft upper T3
    B(M.glassDark, 605.71, 190.75, 801.89, 24.19, 31.57, 20.85); // curtain wall upper T3
    B(M.winGold, 605.71, 198.12, 801.89, 24.29, 6.31, 20.95); // crown lit band T3
    B(M.marble, 605.71, 217.06, 801.89, 25.39, 1.1, 22.05); // parapet cap T3
    B(M.steel, 588.32, 50.8, 786.88, 0.7, 88.39, 0.7); // corner fin T3
    B(M.steel, 590.7, 129.72, 788.92, 0.6, 69.45, 0.6); // corner fin mid T3
    B(M.steel, 588.32, 50.8, 816.9, 0.7, 88.39, 0.7); // corner fin T3
    B(M.steel, 590.7, 129.72, 814.86, 0.6, 69.45, 0.6); // corner fin mid T3
    B(M.steel, 623.1, 50.8, 786.88, 0.7, 88.39, 0.7); // corner fin T3
    B(M.steel, 620.72, 129.72, 788.92, 0.6, 69.45, 0.6); // corner fin mid T3
    B(M.steel, 623.1, 50.8, 816.9, 0.7, 88.39, 0.7); // corner fin T3
    B(M.steel, 620.72, 129.72, 814.86, 0.6, 69.45, 0.6); // corner fin mid T3
    glazingBars(605.71, 50.8, 816.50, 33.98, 44.2, 'N', M.steel); // mullions lower N T3
    glazingBars(605.71, 50.8, 787.28, 33.98, 44.2, 'S', M.steel); // mullions lower S T3
    glazingBars(605.71, 129.72, 814.46, 29.22, 34.73, 'N', M.steel); // mullions mid N T3
    glazingBars(605.71, 129.72, 789.32, 29.22, 34.73, 'S', M.steel); // mullions mid S T3
    glazingBars(605.71, 190.75, 812.12, 23.79, 26.31, 'N', M.steel); // mullions upper N T3
    dentilCourse(605.71, 94.39, 801.89, 35.18, 30.42, M.marbleDark); // dentils 1 T3
    dentilCourse(605.71, 163.84, 801.89, 30.42, 26.33, M.marbleDark); // dentils 2 T3
    railingRing(605.71, 94.99, 801.89, 31.22, 27.13, M.steel, M.steel); // setback railing T3
    B(M.steel, 605.71, 185.49, 813.01, 16.65, 3.4, 0.5); // signage frame T3
    B(M.neonGreen, 605.71, 187.39, 813.01, 15.7, 0.28, 0.28); // signage tracer T3
    B(M.steel, 599.76, 185.49, 813.01, 0.3, 4.2, 0.3); // sign mast L T3
    B(M.steel, 611.66, 185.49, 813.01, 0.3, 4.2, 0.3); // sign mast R T3
    B(M.steel, 605.71, 220.26, 801.89, 9.52, 6.4, 8.18); // crown block T3
    B(M.neonGreen, 605.71, 222.06, 801.89, 10.47, 0.3, 9.0); // crown tracer T3
    C(M.steel, 605.71, 226.56, 801.89, 1.2, 7.0); // beacon mast T3
    C(M.signalHousing, 605.71, 229.66, 801.89, 1.8, 1.2); // beacon housing T3
    beacon(605.71, 230.86, 801.89, M.neonGreen, 0.110); // beacon cap T3
    if (D >= 1) { // rooftop clutter pack T3
      B(M.armorDeck, 595.89, 218.26, 798.89, 1.68, 1.4, 1.91); // AC unit T3-0
      C(M.steel, 597.69, 218.06, 798.89, 0.5, 1.6); // vent T3-0
      B(M.armorDeck, 597.85, 218.26, 806.19, 2.77, 1.4, 2.16); // AC unit T3-1
      C(M.steel, 599.65, 218.06, 806.19, 0.5, 1.6); // vent T3-1
      B(M.armorDeck, 605.51, 218.26, 808.07, 1.78, 1.4, 2.19); // AC unit T3-2
      C(M.steel, 607.31, 218.06, 808.07, 0.5, 1.6); // vent T3-2
      B(M.armorDeck, 613.09, 218.26, 805.17, 3.16, 1.4, 1.69); // AC unit T3-3
      C(M.steel, 614.89, 218.06, 805.17, 0.5, 1.6); // vent T3-3
      B(M.armorDeck, 605.85, 218.26, 798.64, 2.94, 1.4, 2.36); // AC unit T3-4
      C(M.steel, 607.65, 218.06, 798.64, 0.5, 1.6); // vent T3-4
      B(M.armorDeck, 612.98, 218.26, 805.73, 3.38, 1.4, 1.99); // AC unit T3-5
      C(M.steel, 614.78, 218.06, 805.73, 0.5, 1.6); // vent T3-5
      railingRing(605.71, 217.66, 801.89, 24.99, 21.65, M.steel, M.steel); // roof railing T3
    }
    if (D >= 2) { // antenna farm + trim T3
      C(M.steel, 600.14, 221.15, 803.69, 0.35, 8.17); // whip antenna T3-0
      B(M.signalHousing, 600.14, 217.86, 803.69, 0.9, 0.9, 0.9); // antenna base T3-0
      C(M.steel, 602.46, 219.18, 803.74, 0.35, 4.24); // whip antenna T3-1
      B(M.signalHousing, 602.46, 217.86, 803.74, 0.9, 0.9, 0.9); // antenna base T3-1
      C(M.steel, 599.44, 222.15, 797.71, 0.35, 10.17); // whip antenna T3-2
      B(M.signalHousing, 599.44, 217.86, 797.71, 0.9, 0.9, 0.9); // antenna base T3-2
      C(M.steel, 604.62, 219.91, 801.27, 0.35, 5.7); // whip antenna T3-3
      B(M.signalHousing, 604.62, 217.86, 801.27, 0.9, 0.9, 0.9); // antenna base T3-3
      C(M.steel, 610.16, 220.5, 805.1, 0.35, 6.87); // whip antenna T3-4
      B(M.signalHousing, 610.16, 217.86, 805.1, 0.9, 0.9, 0.9); // antenna base T3-4
      B(M.marble, 605.71, 9.6, 816.85, 34.78, 0.35, 0.35); // belt course L0 T3
      B(M.marble, 605.71, 97.99, 814.81, 30.02, 0.35, 0.35); // belt course M0 T3
      B(M.marble, 605.71, 31.7, 816.85, 34.78, 0.35, 0.35); // belt course L1 T3
      B(M.marble, 605.71, 115.35, 814.81, 30.02, 0.35, 0.35); // belt course M1 T3
      B(M.marble, 605.71, 53.8, 816.85, 34.78, 0.35, 0.35); // belt course L2 T3
      B(M.marble, 605.71, 132.72, 814.81, 30.02, 0.35, 0.35); // belt course M2 T3
      B(M.marble, 605.71, 75.89, 816.85, 34.78, 0.35, 0.35); // belt course L3 T3
      B(M.marble, 605.71, 150.08, 814.81, 30.02, 0.35, 0.35); // belt course M3 T3
      S(M.holoBlue, 605.71, 222.56, 801.89, 7.14, 1.2, 0.6); // holo crown marker T3
    }
    if (D >= 3) { // skybridge stub + extra crown T3
      B(M.steel, 628.70, 68.47, 801.89, 12.0, 2.2, 3.0); // skybridge stub T3
      B(M.glassDark, 628.70, 68.47, 801.89, 12.2, 1.4, 3.2); // skybridge glazing T3
      B(M.neonGreen, 628.70, 69.87, 801.89, 12.2, 0.22, 0.22); // skybridge tracer T3
      B(M.marbleDark, 605.71, 223.96, 801.89, 11.89, 0.6, 10.22); // crown step T3
      C(M.steel, 605.71, 225.26, 801.89, 8.09, 1.4); // crown drum T3
    }
  }

  // ===== HERO TOWER T4 at (194.55,954.4) h=215.85 =====
  if (clearOf(194.55, 954.4)) {
    K(194.55, 937.70, 0, 34.52, 221.85, 41.39, { kind: 'herotower' });
    B(M.concrete, 194.55, 1.5, 954.4, 36.52, 3.0, 43.39, 0, true, { kind: 'podium' }); // podium slab T4
    B(M.marbleDark, 194.55, 4.6, 954.4, 32.52, 3.2, 39.39, 0, true); // podium upper T4
    B(M.glassDark, 194.55, 4.6, 954.4, 32.92, 2.0, 39.79); // lobby glazing band T4
    B(M.steel, 194.55, 6.35, 954.4, 33.52, 0.5, 40.39); // podium cornice T4
    B(M.sidewalk, 194.55, 3.15, 954.4, 34.52, 0.3, 41.39); // podium string course T4
    B(M.concrete, 194.55, 51.93, 954.4, 26.52, 90.66, 33.39, 0, true); // shaft lower T4
    B(M.glassDark, 194.55, 51.93, 954.4, 26.92, 56.21, 33.79); // curtain wall lower T4
    B(M.winCyan, 194.55, 68.25, 954.4, 27.02, 9.07, 33.89); // lit band L1 T4
    B(M.winGold, 194.55, 41.05, 954.4, 27.02, 7.25, 33.89); // lit band L2 T4
    B(M.steel, 194.55, 97.26, 954.4, 27.72, 0.9, 34.59); // setback cornice 1 T4
    B(M.concrete, 194.55, 132.88, 954.4, 22.81, 71.23, 28.72, 0, true); // shaft mid T4
    B(M.glassDark, 194.55, 132.88, 954.4, 23.21, 44.16, 29.12); // curtain wall mid T4
    B(M.winPink, 194.55, 144.28, 954.4, 23.31, 7.12, 29.22); // lit band M1 T4
    B(M.winCyan, 194.55, 122.91, 954.4, 23.31, 5.7, 29.22); // lit band M2 T4
    B(M.steel, 194.55, 168.49, 954.4, 24.01, 0.9, 29.92); // setback cornice 2 T4
    B(M.concrete, 194.55, 195.47, 954.4, 18.56, 53.96, 23.37, 0, true); // shaft upper T4
    B(M.glassDark, 194.55, 195.47, 954.4, 18.96, 32.38, 23.77); // curtain wall upper T4
    B(M.winGold, 194.55, 203.02, 954.4, 19.06, 6.48, 23.87); // crown lit band T4
    B(M.marble, 194.55, 222.45, 954.4, 20.16, 1.1, 24.97); // parapet cap T4
    B(M.steel, 180.89, 51.93, 937.3, 0.7, 90.66, 0.7); // corner fin T4
    B(M.steel, 182.75, 132.88, 939.64, 0.6, 71.23, 0.6); // corner fin mid T4
    B(M.steel, 180.89, 51.93, 971.5, 0.7, 90.66, 0.7); // corner fin T4
    B(M.steel, 182.75, 132.88, 969.16, 0.6, 71.23, 0.6); // corner fin mid T4
    B(M.steel, 208.21, 51.93, 937.3, 0.7, 90.66, 0.7); // corner fin T4
    B(M.steel, 206.36, 132.88, 939.64, 0.6, 71.23, 0.6); // corner fin mid T4
    B(M.steel, 208.21, 51.93, 971.5, 0.7, 90.66, 0.7); // corner fin T4
    B(M.steel, 206.36, 132.88, 969.16, 0.6, 71.23, 0.6); // corner fin mid T4
    glazingBars(194.55, 51.93, 971.10, 26.52, 45.33, 'N', M.steel); // mullions lower N T4
    glazingBars(194.55, 51.93, 937.70, 26.52, 45.33, 'S', M.steel); // mullions lower S T4
    glazingBars(194.55, 132.88, 968.76, 22.81, 35.62, 'N', M.steel); // mullions mid N T4
    glazingBars(194.55, 132.88, 940.04, 22.81, 35.62, 'S', M.steel); // mullions mid S T4
    glazingBars(194.55, 195.47, 966.08, 18.56, 26.98, 'N', M.steel); // mullions upper N T4
    dentilCourse(194.55, 96.66, 954.4, 27.72, 34.59, M.marbleDark); // dentils 1 T4
    dentilCourse(194.55, 167.89, 954.4, 24.01, 29.92, M.marbleDark); // dentils 2 T4
    railingRing(194.55, 97.26, 954.4, 24.81, 30.72, M.steel, M.steel); // setback railing T4
    B(M.steel, 194.55, 190.07, 966.98, 12.99, 3.4, 0.5); // signage frame T4
    B(M.neonOrange, 194.55, 191.97, 966.98, 12.25, 0.28, 0.28); // signage tracer T4
    B(M.steel, 189.91, 190.07, 966.98, 0.3, 4.2, 0.3); // sign mast L T4
    B(M.steel, 199.19, 190.07, 966.98, 0.3, 4.2, 0.3); // sign mast R T4
    B(M.steel, 194.55, 225.65, 954.4, 7.42, 6.4, 9.35); // crown block T4
    B(M.neonOrange, 194.55, 227.45, 954.4, 8.17, 0.3, 10.28); // crown tracer T4
    C(M.steel, 194.55, 231.95, 954.4, 1.2, 7.0); // beacon mast T4
    C(M.signalHousing, 194.55, 235.05, 954.4, 1.8, 1.2); // beacon housing T4
    beacon(194.55, 236.25, 954.4, M.neonOrange, 0.480); // beacon cap T4
    if (D >= 1) { // rooftop clutter pack T4
      B(M.armorDeck, 193.57, 223.65, 949.7, 3.36, 1.4, 2.51); // AC unit T4-0
      C(M.steel, 195.37, 223.45, 949.7, 0.5, 1.6); // vent T4-0
      B(M.armorDeck, 193.28, 223.65, 959.46, 2.43, 1.4, 1.62); // AC unit T4-1
      C(M.steel, 195.08, 223.45, 959.46, 0.5, 1.6); // vent T4-1
      B(M.armorDeck, 194.01, 223.65, 949.72, 2.28, 1.4, 2.47); // AC unit T4-2
      C(M.steel, 195.81, 223.45, 949.72, 0.5, 1.6); // vent T4-2
      B(M.armorDeck, 191.92, 223.65, 951.45, 2.09, 1.4, 2.32); // AC unit T4-3
      C(M.steel, 193.72, 223.45, 951.45, 0.5, 1.6); // vent T4-3
      B(M.armorDeck, 191.47, 223.65, 947.51, 3.36, 1.4, 2.02); // AC unit T4-4
      C(M.steel, 193.27, 223.45, 947.51, 0.5, 1.6); // vent T4-4
      B(M.armorDeck, 201.32, 223.65, 954.96, 1.91, 1.4, 1.42); // AC unit T4-5
      C(M.steel, 203.12, 223.45, 954.96, 0.5, 1.6); // vent T4-5
      railingRing(194.55, 223.05, 954.4, 19.76, 24.57, M.steel, M.steel); // roof railing T4
    }
    if (D >= 2) { // antenna farm + trim T4
      C(M.steel, 193.89, 225.52, 957.6, 0.35, 6.14); // whip antenna T4-0
      B(M.signalHousing, 193.89, 223.25, 957.6, 0.9, 0.9, 0.9); // antenna base T4-0
      C(M.steel, 189.0, 225.25, 949.61, 0.35, 5.61); // whip antenna T4-1
      B(M.signalHousing, 189.0, 223.25, 949.61, 0.9, 0.9, 0.9); // antenna base T4-1
      C(M.steel, 197.88, 227.64, 951.92, 0.35, 10.39); // whip antenna T4-2
      B(M.signalHousing, 197.88, 223.25, 951.92, 0.9, 0.9, 0.9); // antenna base T4-2
      C(M.steel, 192.77, 226.97, 950.83, 0.35, 9.04); // whip antenna T4-3
      B(M.signalHousing, 192.77, 223.25, 950.83, 0.9, 0.9, 0.9); // antenna base T4-3
      C(M.steel, 195.66, 224.62, 952.64, 0.35, 4.34); // whip antenna T4-4
      B(M.signalHousing, 195.66, 223.25, 952.64, 0.9, 0.9, 0.9); // antenna base T4-4
      B(M.marble, 194.55, 9.6, 971.45, 27.32, 0.35, 0.35); // belt course L0 T4
      B(M.marble, 194.55, 100.26, 969.11, 23.61, 0.35, 0.35); // belt course M0 T4
      B(M.marble, 194.55, 32.27, 971.45, 27.32, 0.35, 0.35); // belt course L1 T4
      B(M.marble, 194.55, 118.07, 969.11, 23.61, 0.35, 0.35); // belt course M1 T4
      B(M.marble, 194.55, 54.93, 971.45, 27.32, 0.35, 0.35); // belt course L2 T4
      B(M.marble, 194.55, 135.88, 969.11, 23.61, 0.35, 0.35); // belt course M2 T4
      B(M.marble, 194.55, 77.59, 971.45, 27.32, 0.35, 0.35); // belt course L3 T4
      B(M.marble, 194.55, 153.68, 969.11, 23.61, 0.35, 0.35); // belt course M3 T4
      S(M.holoBlue, 194.55, 227.95, 954.4, 5.57, 1.2, 0.6); // holo crown marker T4
    }
    if (D >= 3) { // skybridge stub + extra crown T4
      B(M.steel, 213.81, 70.06, 954.4, 12.0, 2.2, 3.0); // skybridge stub T4
      B(M.glassDark, 213.81, 70.06, 954.4, 12.2, 1.4, 3.2); // skybridge glazing T4
      B(M.neonOrange, 213.81, 71.46, 954.4, 12.2, 0.22, 0.22); // skybridge tracer T4
      B(M.marbleDark, 194.55, 229.35, 954.4, 9.28, 0.6, 11.69); // crown step T4
      C(M.steel, 194.55, 230.65, 954.4, 6.31, 1.4); // crown drum T4
    }
  }

  // ===== HERO TOWER T5 at (491.69,824.7) h=234.51 =====
  if (clearOf(491.69, 824.7)) {
    K(491.69, 809.32, 0, 44.32, 240.51, 38.77, { kind: 'herotower' });
    B(M.concrete, 491.69, 1.5, 824.7, 46.32, 3.0, 40.77, 0, true, { kind: 'podium' }); // podium slab T5
    B(M.marbleDark, 491.69, 4.6, 824.7, 42.32, 3.2, 36.77, 0, true); // podium upper T5
    B(M.glassDark, 491.69, 4.6, 824.7, 42.72, 2.0, 37.17); // lobby glazing band T5
    B(M.steel, 491.69, 6.35, 824.7, 43.32, 0.5, 37.77); // podium cornice T5
    B(M.sidewalk, 491.69, 3.15, 824.7, 44.32, 0.3, 38.77); // podium string course T5
    B(M.concrete, 491.69, 55.84, 824.7, 36.32, 98.49, 30.77, 0, true); // shaft lower T5
    B(M.glassDark, 491.69, 55.84, 824.7, 36.72, 61.06, 31.17); // curtain wall lower T5
    B(M.winCyan, 491.69, 73.57, 824.7, 36.82, 9.85, 31.27); // lit band L1 T5
    B(M.winGold, 491.69, 44.02, 824.7, 36.82, 7.88, 31.27); // lit band L2 T5
    B(M.steel, 491.69, 105.09, 824.7, 37.52, 0.9, 31.97); // setback cornice 1 T5
    B(M.concrete, 491.69, 143.78, 824.7, 31.24, 77.39, 26.46, 0, true); // shaft mid T5
    B(M.glassDark, 491.69, 143.78, 824.7, 31.64, 47.98, 26.86); // curtain wall mid T5
    B(M.winPink, 491.69, 156.16, 824.7, 31.74, 7.74, 26.96); // lit band M1 T5
    B(M.winCyan, 491.69, 132.95, 824.7, 31.74, 6.19, 26.96); // lit band M2 T5
    B(M.steel, 491.69, 182.48, 824.7, 32.44, 0.9, 27.66); // setback cornice 2 T5
    B(M.concrete, 491.69, 211.79, 824.7, 25.42, 58.63, 21.54, 0, true); // shaft upper T5
    B(M.glassDark, 491.69, 211.79, 824.7, 25.82, 35.18, 21.94); // curtain wall upper T5
    B(M.winGold, 491.69, 220.0, 824.7, 25.92, 7.04, 22.04); // crown lit band T5
    B(M.marble, 491.69, 241.11, 824.7, 27.02, 1.1, 23.14); // parapet cap T5
    B(M.steel, 473.13, 55.84, 808.92, 0.7, 98.49, 0.7); // corner fin T5
    B(M.steel, 475.67, 143.78, 811.07, 0.6, 77.39, 0.6); // corner fin mid T5
    B(M.steel, 473.13, 55.84, 840.49, 0.7, 98.49, 0.7); // corner fin T5
    B(M.steel, 475.67, 143.78, 838.33, 0.6, 77.39, 0.6); // corner fin mid T5
    B(M.steel, 510.25, 55.84, 808.92, 0.7, 98.49, 0.7); // corner fin T5
    B(M.steel, 507.71, 143.78, 811.07, 0.6, 77.39, 0.6); // corner fin mid T5
    B(M.steel, 510.25, 55.84, 840.49, 0.7, 98.49, 0.7); // corner fin T5
    B(M.steel, 507.71, 143.78, 838.33, 0.6, 77.39, 0.6); // corner fin mid T5
    glazingBars(491.69, 55.84, 840.09, 36.32, 49.24, 'N', M.steel); // mullions lower N T5
    glazingBars(491.69, 55.84, 809.32, 36.32, 49.24, 'S', M.steel); // mullions lower S T5
    glazingBars(491.69, 143.78, 837.93, 31.24, 38.7, 'N', M.steel); // mullions mid N T5
    glazingBars(491.69, 143.78, 811.47, 31.24, 38.7, 'S', M.steel); // mullions mid S T5
    glazingBars(491.69, 211.79, 835.47, 25.42, 29.32, 'N', M.steel); // mullions upper N T5
    dentilCourse(491.69, 104.49, 824.7, 37.52, 31.97, M.marbleDark); // dentils 1 T5
    dentilCourse(491.69, 181.88, 824.7, 32.44, 27.66, M.marbleDark); // dentils 2 T5
    railingRing(491.69, 105.09, 824.7, 33.24, 28.46, M.steel, M.steel); // setback railing T5
    B(M.steel, 491.69, 205.93, 836.37, 17.79, 3.4, 0.5); // signage frame T5
    B(M.neonPurple, 491.69, 207.83, 836.37, 16.78, 0.28, 0.28); // signage tracer T5
    B(M.steel, 485.33, 205.93, 836.37, 0.3, 4.2, 0.3); // sign mast L T5
    B(M.steel, 498.05, 205.93, 836.37, 0.3, 4.2, 0.3); // sign mast R T5
    B(M.steel, 491.69, 244.31, 824.7, 10.17, 6.4, 8.62); // crown block T5
    B(M.neonPurple, 491.69, 246.11, 824.7, 11.18, 0.3, 9.48); // crown tracer T5
    C(M.steel, 491.69, 250.61, 824.7, 1.2, 7.0); // beacon mast T5
    C(M.signalHousing, 491.69, 253.71, 824.7, 1.8, 1.2); // beacon housing T5
    beacon(491.69, 254.91, 824.7, M.neonPurple, 0.850); // beacon cap T5
    if (D >= 1) { // rooftop clutter pack T5
      B(M.armorDeck, 492.64, 242.31, 830.55, 3.03, 1.4, 1.52); // AC unit T5-0
      C(M.steel, 494.44, 242.11, 830.55, 0.5, 1.6); // vent T5-0
      B(M.armorDeck, 498.0, 242.31, 819.22, 1.75, 1.4, 1.71); // AC unit T5-1
      C(M.steel, 499.8, 242.11, 819.22, 0.5, 1.6); // vent T5-1
      B(M.armorDeck, 483.75, 242.31, 820.25, 1.78, 1.4, 2.46); // AC unit T5-2
      C(M.steel, 485.55, 242.11, 820.25, 0.5, 1.6); // vent T5-2
      B(M.armorDeck, 502.16, 242.31, 827.34, 3.38, 1.4, 1.71); // AC unit T5-3
      C(M.steel, 503.96, 242.11, 827.34, 0.5, 1.6); // vent T5-3
      B(M.armorDeck, 498.74, 242.31, 827.56, 1.99, 1.4, 1.56); // AC unit T5-4
      C(M.steel, 500.54, 242.11, 827.56, 0.5, 1.6); // vent T5-4
      B(M.armorDeck, 497.53, 242.31, 824.07, 3.08, 1.4, 1.8); // AC unit T5-5
      C(M.steel, 499.33, 242.11, 824.07, 0.5, 1.6); // vent T5-5
      railingRing(491.69, 241.71, 824.7, 26.62, 22.74, M.steel, M.steel); // roof railing T5
    }
    if (D >= 2) { // antenna farm + trim T5
      C(M.steel, 498.31, 243.35, 825.04, 0.35, 4.48); // whip antenna T5-0
      B(M.signalHousing, 498.31, 241.91, 825.04, 0.9, 0.9, 0.9); // antenna base T5-0
      C(M.steel, 488.1, 246.67, 827.05, 0.35, 11.12); // whip antenna T5-1
      B(M.signalHousing, 488.1, 241.91, 827.05, 0.9, 0.9, 0.9); // antenna base T5-1
      C(M.steel, 495.19, 244.05, 823.2, 0.35, 5.88); // whip antenna T5-2
      B(M.signalHousing, 495.19, 241.91, 823.2, 0.9, 0.9, 0.9); // antenna base T5-2
      C(M.steel, 490.55, 245.79, 820.78, 0.35, 9.35); // whip antenna T5-3
      B(M.signalHousing, 490.55, 241.91, 820.78, 0.9, 0.9, 0.9); // antenna base T5-3
      C(M.steel, 493.75, 243.12, 827.85, 0.35, 4.01); // whip antenna T5-4
      B(M.signalHousing, 493.75, 241.91, 827.85, 0.9, 0.9, 0.9); // antenna base T5-4
      B(M.marble, 491.69, 9.6, 840.44, 37.12, 0.35, 0.35); // belt course L0 T5
      B(M.marble, 491.69, 108.09, 838.28, 32.04, 0.35, 0.35); // belt course M0 T5
      B(M.marble, 491.69, 34.22, 840.44, 37.12, 0.35, 0.35); // belt course L1 T5
      B(M.marble, 491.69, 127.44, 838.28, 32.04, 0.35, 0.35); // belt course M1 T5
      B(M.marble, 491.69, 58.84, 840.44, 37.12, 0.35, 0.35); // belt course L2 T5
      B(M.marble, 491.69, 146.78, 838.28, 32.04, 0.35, 0.35); // belt course M2 T5
      B(M.marble, 491.69, 83.47, 840.44, 37.12, 0.35, 0.35); // belt course L3 T5
      B(M.marble, 491.69, 166.13, 838.28, 32.04, 0.35, 0.35); // belt course M3 T5
      S(M.holoBlue, 491.69, 246.61, 824.7, 7.63, 1.2, 0.6); // holo crown marker T5
    }
    if (D >= 3) { // skybridge stub + extra crown T5
      B(M.steel, 515.85, 75.54, 824.7, 12.0, 2.2, 3.0); // skybridge stub T5
      B(M.glassDark, 515.85, 75.54, 824.7, 12.2, 1.4, 3.2); // skybridge glazing T5
      B(M.neonPurple, 515.85, 76.94, 824.7, 12.2, 0.22, 0.22); // skybridge tracer T5
      B(M.marbleDark, 491.69, 248.01, 824.7, 12.71, 0.6, 10.77); // crown step T5
      C(M.steel, 491.69, 249.31, 824.7, 8.64, 1.4); // crown drum T5
    }
  }

  // ===== HERO TOWER T6 at (-525.33,703.39) h=186.36 =====
  if (clearOf(-525.33, 703.39)) {
    K(-525.33, 692.28, 0, 35.89, 192.36, 30.22, { kind: 'herotower' });
    B(M.concrete, -525.33, 1.5, 703.39, 37.89, 3.0, 32.22, 0, true, { kind: 'podium' }); // podium slab T6
    B(M.marbleDark, -525.33, 4.6, 703.39, 33.89, 3.2, 28.22, 0, true); // podium upper T6
    B(M.glassDark, -525.33, 4.6, 703.39, 34.29, 2.0, 28.62); // lobby glazing band T6
    B(M.steel, -525.33, 6.35, 703.39, 34.89, 0.5, 29.22); // podium cornice T6
    B(M.sidewalk, -525.33, 3.15, 703.39, 35.89, 0.3, 30.22); // podium string course T6
    B(M.concrete, -525.33, 45.73, 703.39, 27.89, 78.27, 22.22, 0, true); // shaft lower T6
    B(M.glassDark, -525.33, 45.73, 703.39, 28.29, 48.53, 22.62); // curtain wall lower T6
    B(M.winCyan, -525.33, 59.82, 703.39, 28.39, 7.83, 22.72); // lit band L1 T6
    B(M.winGold, -525.33, 36.34, 703.39, 28.39, 6.26, 22.72); // lit band L2 T6
    B(M.steel, -525.33, 84.87, 703.39, 29.09, 0.9, 23.42); // setback cornice 1 T6
    B(M.concrete, -525.33, 115.62, 703.39, 23.99, 61.5, 19.11, 0, true); // shaft mid T6
    B(M.glassDark, -525.33, 115.62, 703.39, 24.39, 38.13, 19.51); // curtain wall mid T6
    B(M.winPink, -525.33, 125.46, 703.39, 24.49, 6.15, 19.61); // lit band M1 T6
    B(M.winCyan, -525.33, 107.01, 703.39, 24.49, 4.92, 19.61); // lit band M2 T6
    B(M.steel, -525.33, 146.37, 703.39, 25.19, 0.9, 20.31); // setback cornice 2 T6
    B(M.concrete, -525.33, 169.67, 703.39, 19.52, 46.59, 15.55, 0, true); // shaft upper T6
    B(M.glassDark, -525.33, 169.67, 703.39, 19.92, 27.95, 15.95); // curtain wall upper T6
    B(M.winGold, -525.33, 176.19, 703.39, 20.02, 5.59, 16.05); // crown lit band T6
    B(M.marble, -525.33, 192.96, 703.39, 21.12, 1.1, 17.15); // parapet cap T6
    B(M.steel, -539.68, 45.73, 691.88, 0.7, 78.27, 0.7); // corner fin T6
    B(M.steel, -537.73, 115.62, 693.43, 0.6, 61.5, 0.6); // corner fin mid T6
    B(M.steel, -539.68, 45.73, 714.9, 0.7, 78.27, 0.7); // corner fin T6
    B(M.steel, -537.73, 115.62, 713.35, 0.6, 61.5, 0.6); // corner fin mid T6
    B(M.steel, -510.99, 45.73, 691.88, 0.7, 78.27, 0.7); // corner fin T6
    B(M.steel, -512.94, 115.62, 693.43, 0.6, 61.5, 0.6); // corner fin mid T6
    B(M.steel, -510.99, 45.73, 714.9, 0.7, 78.27, 0.7); // corner fin T6
    B(M.steel, -512.94, 115.62, 713.35, 0.6, 61.5, 0.6); // corner fin mid T6
    glazingBars(-525.33, 45.73, 714.50, 27.89, 39.13, 'N', M.steel); // mullions lower N T6
    glazingBars(-525.33, 45.73, 692.28, 27.89, 39.13, 'S', M.steel); // mullions lower S T6
    glazingBars(-525.33, 115.62, 712.94, 23.99, 30.75, 'N', M.steel); // mullions mid N T6
    glazingBars(-525.33, 115.62, 693.84, 23.99, 30.75, 'S', M.steel); // mullions mid S T6
    glazingBars(-525.33, 169.67, 711.16, 19.52, 23.3, 'N', M.steel); // mullions upper N T6
    dentilCourse(-525.33, 84.27, 703.39, 29.09, 23.42, M.marbleDark); // dentils 1 T6
    dentilCourse(-525.33, 145.77, 703.39, 25.19, 20.31, M.marbleDark); // dentils 2 T6
    railingRing(-525.33, 84.87, 703.39, 25.99, 21.11, M.steel, M.steel); // setback railing T6
    B(M.steel, -525.33, 165.01, 712.06, 13.66, 3.4, 0.5); // signage frame T6
    B(M.neonCyan, -525.33, 166.91, 712.06, 12.88, 0.28, 0.28); // signage tracer T6
    B(M.steel, -530.21, 165.01, 712.06, 0.3, 4.2, 0.3); // sign mast L T6
    B(M.steel, -520.45, 165.01, 712.06, 0.3, 4.2, 0.3); // sign mast R T6
    B(M.steel, -525.33, 196.16, 703.39, 7.81, 6.4, 6.22); // crown block T6
    B(M.neonCyan, -525.33, 197.96, 703.39, 8.59, 0.3, 6.84); // crown tracer T6
    C(M.steel, -525.33, 202.46, 703.39, 1.2, 7.0); // beacon mast T6
    C(M.signalHousing, -525.33, 205.56, 703.39, 1.8, 1.2); // beacon housing T6
    beacon(-525.33, 206.76, 703.39, M.neonCyan, 0.220); // beacon cap T6
    if (D >= 1) { // rooftop clutter pack T6
      B(M.armorDeck, -523.21, 194.16, 707.96, 2.35, 1.4, 2.18); // AC unit T6-0
      C(M.steel, -521.41, 193.96, 707.96, 0.5, 1.6); // vent T6-0
      B(M.armorDeck, -532.12, 194.16, 701.81, 1.95, 1.4, 1.69); // AC unit T6-1
      C(M.steel, -530.32, 193.96, 701.81, 0.5, 1.6); // vent T6-1
      B(M.armorDeck, -524.0, 194.16, 707.17, 2.26, 1.4, 1.64); // AC unit T6-2
      C(M.steel, -522.2, 193.96, 707.17, 0.5, 1.6); // vent T6-2
      B(M.armorDeck, -521.93, 194.16, 703.72, 2.31, 1.4, 2.23); // AC unit T6-3
      C(M.steel, -520.13, 193.96, 703.72, 0.5, 1.6); // vent T6-3
      B(M.armorDeck, -524.21, 194.16, 699.21, 2.79, 1.4, 1.54); // AC unit T6-4
      C(M.steel, -522.41, 193.96, 699.21, 0.5, 1.6); // vent T6-4
      B(M.armorDeck, -528.49, 194.16, 706.82, 3.16, 1.4, 1.41); // AC unit T6-5
      C(M.steel, -526.69, 193.96, 706.82, 0.5, 1.6); // vent T6-5
      railingRing(-525.33, 193.56, 703.39, 20.72, 16.75, M.steel, M.steel); // roof railing T6
    }
    if (D >= 2) { // antenna farm + trim T6
      C(M.steel, -530.34, 195.03, 708.5, 0.35, 4.14); // whip antenna T6-0
      B(M.signalHousing, -530.34, 193.76, 708.5, 0.9, 0.9, 0.9); // antenna base T6-0
      C(M.steel, -519.72, 198.66, 704.35, 0.35, 11.39); // whip antenna T6-1
      B(M.signalHousing, -519.72, 193.76, 704.35, 0.9, 0.9, 0.9); // antenna base T6-1
      C(M.steel, -521.15, 196.75, 700.93, 0.35, 7.59); // whip antenna T6-2
      B(M.signalHousing, -521.15, 193.76, 700.93, 0.9, 0.9, 0.9); // antenna base T6-2
      C(M.steel, -522.75, 196.22, 705.6, 0.35, 6.53); // whip antenna T6-3
      B(M.signalHousing, -522.75, 193.76, 705.6, 0.9, 0.9, 0.9); // antenna base T6-3
      C(M.steel, -529.23, 196.7, 700.46, 0.35, 7.47); // whip antenna T6-4
      B(M.signalHousing, -529.23, 193.76, 700.46, 0.9, 0.9, 0.9); // antenna base T6-4
      B(M.marble, -525.33, 9.6, 714.85, 28.69, 0.35, 0.35); // belt course L0 T6
      B(M.marble, -525.33, 87.87, 713.29, 24.79, 0.35, 0.35); // belt course M0 T6
      B(M.marble, -525.33, 29.17, 714.85, 28.69, 0.35, 0.35); // belt course L1 T6
      B(M.marble, -525.33, 103.24, 713.29, 24.79, 0.35, 0.35); // belt course M1 T6
      B(M.marble, -525.33, 48.73, 714.85, 28.69, 0.35, 0.35); // belt course L2 T6
      B(M.marble, -525.33, 118.62, 713.29, 24.79, 0.35, 0.35); // belt course M2 T6
      B(M.marble, -525.33, 68.3, 714.85, 28.69, 0.35, 0.35); // belt course L3 T6
      B(M.marble, -525.33, 134.0, 713.29, 24.79, 0.35, 0.35); // belt course M3 T6
      S(M.holoBlue, -525.33, 198.46, 703.39, 5.86, 1.2, 0.6); // holo crown marker T6
    }
    if (D >= 3) { // skybridge stub + extra crown T6
      B(M.steel, -505.39, 61.39, 703.39, 12.0, 2.2, 3.0); // skybridge stub T6
      B(M.glassDark, -505.39, 61.39, 703.39, 12.2, 1.4, 3.2); // skybridge glazing T6
      B(M.neonCyan, -505.39, 62.79, 703.39, 12.2, 0.22, 0.22); // skybridge tracer T6
      B(M.marbleDark, -525.33, 199.86, 703.39, 9.76, 0.6, 7.78); // crown step T6
      C(M.steel, -525.33, 201.16, 703.39, 6.64, 1.4); // crown drum T6
    }
  }

  // ===== HERO TOWER T7 at (944.06,322.31) h=174.63 =====
  if (clearOf(944.06, 322.31)) {
    K(944.06, 310.57, 0, 38.24, 180.63, 31.48, { kind: 'herotower' });
    B(M.concrete, 944.06, 1.5, 322.31, 40.24, 3.0, 33.48, 0, true, { kind: 'podium' }); // podium slab T7
    B(M.marbleDark, 944.06, 4.6, 322.31, 36.24, 3.2, 29.48, 0, true); // podium upper T7
    B(M.glassDark, 944.06, 4.6, 322.31, 36.64, 2.0, 29.88); // lobby glazing band T7
    B(M.steel, 944.06, 6.35, 322.31, 37.24, 0.5, 30.48); // podium cornice T7
    B(M.sidewalk, 944.06, 3.15, 322.31, 38.24, 0.3, 31.48); // podium string course T7
    B(M.concrete, 944.06, 43.27, 322.31, 30.24, 73.34, 23.48, 0, true); // shaft lower T7
    B(M.glassDark, 944.06, 43.27, 322.31, 30.64, 45.47, 23.88); // curtain wall lower T7
    B(M.winCyan, 944.06, 56.47, 322.31, 30.74, 7.33, 23.98); // lit band L1 T7
    B(M.winGold, 944.06, 34.47, 322.31, 30.74, 5.87, 23.98); // lit band L2 T7
    B(M.steel, 944.06, 79.94, 322.31, 31.44, 0.9, 24.68); // setback cornice 1 T7
    B(M.concrete, 944.06, 108.75, 322.31, 26.01, 57.63, 20.19, 0, true); // shaft mid T7
    B(M.glassDark, 944.06, 108.75, 322.31, 26.41, 35.73, 20.59); // curtain wall mid T7
    B(M.winPink, 944.06, 117.97, 322.31, 26.51, 5.76, 20.69); // lit band M1 T7
    B(M.winCyan, 944.06, 100.68, 322.31, 26.51, 4.61, 20.69); // lit band M2 T7
    B(M.steel, 944.06, 137.57, 322.31, 27.21, 0.9, 21.39); // setback cornice 2 T7
    B(M.concrete, 944.06, 159.4, 322.31, 21.17, 43.66, 16.44, 0, true); // shaft upper T7
    B(M.glassDark, 944.06, 159.4, 322.31, 21.57, 26.2, 16.84); // curtain wall upper T7
    B(M.winGold, 944.06, 165.51, 322.31, 21.67, 5.24, 16.94); // crown lit band T7
    B(M.marble, 944.06, 181.23, 322.31, 22.77, 1.1, 18.04); // parapet cap T7
    B(M.steel, 928.54, 43.27, 310.17, 0.7, 73.34, 0.7); // corner fin T7
    B(M.steel, 930.65, 108.75, 311.81, 0.6, 57.63, 0.6); // corner fin mid T7
    B(M.steel, 928.54, 43.27, 334.45, 0.7, 73.34, 0.7); // corner fin T7
    B(M.steel, 930.65, 108.75, 332.81, 0.6, 57.63, 0.6); // corner fin mid T7
    B(M.steel, 959.58, 43.27, 310.17, 0.7, 73.34, 0.7); // corner fin T7
    B(M.steel, 957.46, 108.75, 311.81, 0.6, 57.63, 0.6); // corner fin mid T7
    B(M.steel, 959.58, 43.27, 334.45, 0.7, 73.34, 0.7); // corner fin T7
    B(M.steel, 957.46, 108.75, 332.81, 0.6, 57.63, 0.6); // corner fin mid T7
    glazingBars(944.06, 43.27, 334.05, 30.24, 36.67, 'N', M.steel); // mullions lower N T7
    glazingBars(944.06, 43.27, 310.57, 30.24, 36.67, 'S', M.steel); // mullions lower S T7
    glazingBars(944.06, 108.75, 332.41, 26.01, 28.82, 'N', M.steel); // mullions mid N T7
    glazingBars(944.06, 108.75, 312.21, 26.01, 28.82, 'S', M.steel); // mullions mid S T7
    glazingBars(944.06, 159.4, 330.53, 21.17, 21.83, 'N', M.steel); // mullions upper N T7
    dentilCourse(944.06, 79.34, 322.31, 31.44, 24.68, M.marbleDark); // dentils 1 T7
    dentilCourse(944.06, 136.97, 322.31, 27.21, 21.39, M.marbleDark); // dentils 2 T7
    railingRing(944.06, 79.94, 322.31, 28.01, 22.19, M.steel, M.steel); // setback railing T7
    B(M.steel, 944.06, 155.03, 331.43, 14.82, 3.4, 0.5); // signage frame T7
    B(M.neonGold, 944.06, 156.93, 331.43, 13.97, 0.28, 0.28); // signage tracer T7
    B(M.steel, 938.77, 155.03, 331.43, 0.3, 4.2, 0.3); // sign mast L T7
    B(M.steel, 949.35, 155.03, 331.43, 0.3, 4.2, 0.3); // sign mast R T7
    B(M.steel, 944.06, 184.43, 322.31, 8.47, 6.4, 6.58); // crown block T7
    B(M.neonGold, 944.06, 186.23, 322.31, 9.31, 0.3, 7.23); // crown tracer T7
    C(M.steel, 944.06, 190.73, 322.31, 1.2, 7.0); // beacon mast T7
    C(M.signalHousing, 944.06, 193.83, 322.31, 1.8, 1.2); // beacon housing T7
    beacon(944.06, 195.03, 322.31, M.neonGold, 0.590); // beacon cap T7
    if (D >= 1) { // rooftop clutter pack T7
      B(M.armorDeck, 949.16, 182.43, 318.32, 2.21, 1.4, 2.57); // AC unit T7-0
      C(M.steel, 950.96, 182.23, 318.32, 0.5, 1.6); // vent T7-0
      B(M.armorDeck, 945.88, 182.43, 318.17, 1.9, 1.4, 1.47); // AC unit T7-1
      C(M.steel, 947.68, 182.23, 318.17, 0.5, 1.6); // vent T7-1
      B(M.armorDeck, 949.57, 182.43, 322.84, 2.57, 1.4, 1.53); // AC unit T7-2
      C(M.steel, 951.37, 182.23, 322.84, 0.5, 1.6); // vent T7-2
      B(M.armorDeck, 943.55, 182.43, 319.41, 3.31, 1.4, 1.71); // AC unit T7-3
      C(M.steel, 945.35, 182.23, 319.41, 0.5, 1.6); // vent T7-3
      B(M.armorDeck, 943.22, 182.43, 327.5, 1.74, 1.4, 1.54); // AC unit T7-4
      C(M.steel, 945.02, 182.23, 327.5, 0.5, 1.6); // vent T7-4
      B(M.armorDeck, 940.71, 182.43, 320.75, 1.97, 1.4, 1.8); // AC unit T7-5
      C(M.steel, 942.51, 182.23, 320.75, 0.5, 1.6); // vent T7-5
      railingRing(944.06, 181.83, 322.31, 22.37, 17.64, M.steel, M.steel); // roof railing T7
    }
    if (D >= 2) { // antenna farm + trim T7
      C(M.steel, 949.59, 185.02, 326.18, 0.35, 7.59); // whip antenna T7-0
      B(M.signalHousing, 949.59, 182.03, 326.18, 0.9, 0.9, 0.9); // antenna base T7-0
      C(M.steel, 941.92, 183.54, 327.47, 0.35, 4.63); // whip antenna T7-1
      B(M.signalHousing, 941.92, 182.03, 327.47, 0.9, 0.9, 0.9); // antenna base T7-1
      C(M.steel, 940.17, 183.72, 327.63, 0.35, 4.99); // whip antenna T7-2
      B(M.signalHousing, 940.17, 182.03, 327.63, 0.9, 0.9, 0.9); // antenna base T7-2
      C(M.steel, 938.28, 184.6, 326.2, 0.35, 6.75); // whip antenna T7-3
      B(M.signalHousing, 938.28, 182.03, 326.2, 0.9, 0.9, 0.9); // antenna base T7-3
      C(M.steel, 937.93, 184.88, 322.97, 0.35, 7.3); // whip antenna T7-4
      B(M.signalHousing, 937.93, 182.03, 322.97, 0.9, 0.9, 0.9); // antenna base T7-4
      B(M.marble, 944.06, 9.6, 334.40, 31.04, 0.35, 0.35); // belt course L0 T7
      B(M.marble, 944.06, 82.94, 332.76, 26.81, 0.35, 0.35); // belt course M0 T7
      B(M.marble, 944.06, 27.94, 334.40, 31.04, 0.35, 0.35); // belt course L1 T7
      B(M.marble, 944.06, 97.35, 332.76, 26.81, 0.35, 0.35); // belt course M1 T7
      B(M.marble, 944.06, 46.27, 334.40, 31.04, 0.35, 0.35); // belt course L2 T7
      B(M.marble, 944.06, 111.75, 332.76, 26.81, 0.35, 0.35); // belt course M2 T7
      B(M.marble, 944.06, 64.61, 334.40, 31.04, 0.35, 0.35); // belt course L3 T7
      B(M.marble, 944.06, 126.16, 332.76, 26.81, 0.35, 0.35); // belt course M3 T7
      S(M.holoBlue, 944.06, 186.73, 322.31, 6.35, 1.2, 0.6); // holo crown marker T7
    }
    if (D >= 3) { // skybridge stub + extra crown T7
      B(M.steel, 965.18, 57.94, 322.31, 12.0, 2.2, 3.0); // skybridge stub T7
      B(M.glassDark, 965.18, 57.94, 322.31, 12.2, 1.4, 3.2); // skybridge glazing T7
      B(M.neonGold, 965.18, 59.34, 322.31, 12.2, 0.22, 0.22); // skybridge tracer T7
      B(M.marbleDark, 944.06, 188.13, 322.31, 10.59, 0.6, 8.22); // crown step T7
      C(M.steel, 944.06, 189.43, 322.31, 7.2, 1.4); // crown drum T7
    }
  }

  // ===== HERO TOWER T8 at (987.86,-39.82) h=257.56 =====
  if (clearOf(987.86, -39.82)) {
    K(987.86, -54.63, 0, 37.14, 263.56, 37.63, { kind: 'herotower' });
    B(M.concrete, 987.86, 1.5, -39.82, 39.14, 3.0, 39.63, 0, true, { kind: 'podium' }); // podium slab T8
    B(M.marbleDark, 987.86, 4.6, -39.82, 35.14, 3.2, 35.63, 0, true); // podium upper T8
    B(M.glassDark, 987.86, 4.6, -39.82, 35.54, 2.0, 36.03); // lobby glazing band T8
    B(M.steel, 987.86, 6.35, -39.82, 36.14, 0.5, 36.63); // podium cornice T8
    B(M.sidewalk, 987.86, 3.15, -39.82, 37.14, 0.3, 37.63); // podium string course T8
    B(M.concrete, 987.86, 60.69, -39.82, 29.14, 108.18, 29.63, 0, true); // shaft lower T8
    B(M.glassDark, 987.86, 60.69, -39.82, 29.54, 67.07, 30.03); // curtain wall lower T8
    B(M.winCyan, 987.86, 80.16, -39.82, 29.64, 10.82, 30.13); // lit band L1 T8
    B(M.winGold, 987.86, 47.71, -39.82, 29.64, 8.65, 30.13); // lit band L2 T8
    B(M.steel, 987.86, 114.78, -39.82, 30.34, 0.9, 30.83); // setback cornice 1 T8
    B(M.concrete, 987.86, 157.28, -39.82, 25.06, 84.99, 25.48, 0, true); // shaft mid T8
    B(M.glassDark, 987.86, 157.28, -39.82, 25.46, 52.69, 25.88); // curtain wall mid T8
    B(M.winPink, 987.86, 170.88, -39.82, 25.56, 8.5, 25.98); // lit band M1 T8
    B(M.winCyan, 987.86, 145.38, -39.82, 25.56, 6.8, 25.98); // lit band M2 T8
    B(M.steel, 987.86, 199.77, -39.82, 26.26, 0.9, 26.68); // setback cornice 2 T8
    B(M.concrete, 987.86, 231.96, -39.82, 20.4, 64.39, 20.74, 0, true); // shaft upper T8
    B(M.glassDark, 987.86, 231.96, -39.82, 20.80, 38.63, 21.14); // curtain wall upper T8
    B(M.winGold, 987.86, 240.97, -39.82, 20.90, 7.73, 21.24); // crown lit band T8
    B(M.marble, 987.86, 264.16, -39.82, 22.00, 1.1, 22.34); // parapet cap T8
    B(M.steel, 972.89, 60.69, -55.03, 0.7, 108.18, 0.7); // corner fin T8
    B(M.steel, 974.93, 157.28, -52.96, 0.6, 84.99, 0.6); // corner fin mid T8
    B(M.steel, 972.89, 60.69, -24.61, 0.7, 108.18, 0.7); // corner fin T8
    B(M.steel, 974.93, 157.28, -26.68, 0.6, 84.99, 0.6); // corner fin mid T8
    B(M.steel, 1002.83, 60.69, -55.03, 0.7, 108.18, 0.7); // corner fin T8
    B(M.steel, 1000.79, 157.28, -52.96, 0.6, 84.99, 0.6); // corner fin mid T8
    B(M.steel, 1002.83, 60.69, -24.61, 0.7, 108.18, 0.7); // corner fin T8
    B(M.steel, 1000.79, 157.28, -26.68, 0.6, 84.99, 0.6); // corner fin mid T8
    glazingBars(987.86, 60.69, -25.01, 29.14, 54.09, 'N', M.steel); // mullions lower N T8
    glazingBars(987.86, 60.69, -54.63, 29.14, 54.09, 'S', M.steel); // mullions lower S T8
    glazingBars(987.86, 157.28, -27.08, 25.06, 42.49, 'N', M.steel); // mullions mid N T8
    glazingBars(987.86, 157.28, -52.56, 25.06, 42.49, 'S', M.steel); // mullions mid S T8
    glazingBars(987.86, 231.96, -29.45, 20.4, 32.2, 'N', M.steel); // mullions upper N T8
    dentilCourse(987.86, 114.18, -39.82, 30.34, 30.83, M.marbleDark); // dentils 1 T8
    dentilCourse(987.86, 199.17, -39.82, 26.26, 26.68, M.marbleDark); // dentils 2 T8
    railingRing(987.86, 114.78, -39.82, 27.06, 27.48, M.steel, M.steel); // setback railing T8
    B(M.steel, 987.86, 225.53, -28.55, 14.28, 3.4, 0.5); // signage frame T8
    B(M.neonPink, 987.86, 227.43, -28.55, 13.46, 0.28, 0.28); // signage tracer T8
    B(M.steel, 982.76, 225.53, -28.55, 0.3, 4.2, 0.3); // sign mast L T8
    B(M.steel, 992.96, 225.53, -28.55, 0.3, 4.2, 0.3); // sign mast R T8
    B(M.steel, 987.86, 267.36, -39.82, 8.16, 6.4, 8.3); // crown block T8
    B(M.neonPink, 987.86, 269.16, -39.82, 8.98, 0.3, 9.13); // crown tracer T8
    C(M.steel, 987.86, 273.66, -39.82, 1.2, 7.0); // beacon mast T8
    C(M.signalHousing, 987.86, 276.76, -39.82, 1.8, 1.2); // beacon housing T8
    beacon(987.86, 277.96, -39.82, M.neonPink, 0.960); // beacon cap T8
    if (D >= 1) { // rooftop clutter pack T8
      B(M.armorDeck, 983.57, 265.36, -33.81, 2.46, 1.4, 2.41); // AC unit T8-0
      C(M.steel, 985.37, 265.16, -33.81, 0.5, 1.6); // vent T8-0
      B(M.armorDeck, 995.18, 265.36, -34.59, 3.27, 1.4, 1.49); // AC unit T8-1
      C(M.steel, 996.98, 265.16, -34.59, 0.5, 1.6); // vent T8-1
      B(M.armorDeck, 986.33, 265.36, -36.56, 3.14, 1.4, 1.43); // AC unit T8-2
      C(M.steel, 988.13, 265.16, -36.56, 0.5, 1.6); // vent T8-2
      B(M.armorDeck, 980.43, 265.36, -32.36, 3.25, 1.4, 1.45); // AC unit T8-3
      C(M.steel, 982.23, 265.16, -32.36, 0.5, 1.6); // vent T8-3
      B(M.armorDeck, 983.92, 265.36, -44.86, 1.7, 1.4, 2.26); // AC unit T8-4
      C(M.steel, 985.72, 265.16, -44.86, 0.5, 1.6); // vent T8-4
      B(M.armorDeck, 985.76, 265.36, -35.67, 1.94, 1.4, 2.54); // AC unit T8-5
      C(M.steel, 987.56, 265.16, -35.67, 0.5, 1.6); // vent T8-5
      railingRing(987.86, 264.76, -39.82, 21.60, 21.94, M.steel, M.steel); // roof railing T8
    }
    if (D >= 2) { // antenna farm + trim T8
      C(M.steel, 984.82, 268.35, -44.78, 0.35, 8.38); // whip antenna T8-0
      B(M.signalHousing, 984.82, 264.96, -44.78, 0.9, 0.9, 0.9); // antenna base T8-0
      C(M.steel, 983.91, 266.35, -45.19, 0.35, 4.37); // whip antenna T8-1
      B(M.signalHousing, 983.91, 264.96, -45.19, 0.9, 0.9, 0.9); // antenna base T8-1
      C(M.steel, 991.25, 268.35, -40.46, 0.35, 8.38); // whip antenna T8-2
      B(M.signalHousing, 991.25, 264.96, -40.46, 0.9, 0.9, 0.9); // antenna base T8-2
      C(M.steel, 982.17, 269.55, -41.05, 0.35, 10.77); // whip antenna T8-3
      B(M.signalHousing, 982.17, 264.96, -41.05, 0.9, 0.9, 0.9); // antenna base T8-3
      C(M.steel, 981.23, 268.99, -42.68, 0.35, 9.65); // whip antenna T8-4
      B(M.signalHousing, 981.23, 264.96, -42.68, 0.9, 0.9, 0.9); // antenna base T8-4
      B(M.marble, 987.86, 9.6, -24.66, 29.94, 0.35, 0.35); // belt course L0 T8
      B(M.marble, 987.86, 117.78, -26.73, 25.86, 0.35, 0.35); // belt course M0 T8
      B(M.marble, 987.86, 36.65, -24.66, 29.94, 0.35, 0.35); // belt course L1 T8
      B(M.marble, 987.86, 139.03, -26.73, 25.86, 0.35, 0.35); // belt course M1 T8
      B(M.marble, 987.86, 63.69, -24.66, 29.94, 0.35, 0.35); // belt course L2 T8
      B(M.marble, 987.86, 160.28, -26.73, 25.86, 0.35, 0.35); // belt course M2 T8
      B(M.marble, 987.86, 90.73, -24.66, 29.94, 0.35, 0.35); // belt course L3 T8
      B(M.marble, 987.86, 181.52, -26.73, 25.86, 0.35, 0.35); // belt course M3 T8
      S(M.holoBlue, 987.86, 269.66, -39.82, 6.12, 1.2, 0.6); // holo crown marker T8
    }
    if (D >= 3) { // skybridge stub + extra crown T8
      B(M.steel, 1008.43, 82.33, -39.82, 12.0, 2.2, 3.0); // skybridge stub T8
      B(M.glassDark, 1008.43, 82.33, -39.82, 12.2, 1.4, 3.2); // skybridge glazing T8
      B(M.neonPink, 1008.43, 83.73, -39.82, 12.2, 0.22, 0.22); // skybridge tracer T8
      B(M.marbleDark, 987.86, 271.06, -39.82, 10.2, 0.6, 10.37); // crown step T8
      C(M.steel, 987.86, 272.36, -39.82, 6.94, 1.4); // crown drum T8
    }
  }

  // ===== HERO TOWER T9 at (-649.25,-517.14) h=170.49 =====
  if (clearOf(-649.25, -517.14)) {
    K(-649.25, -531.06, 0, 34.36, 176.49, 35.84, { kind: 'herotower' });
    B(M.concrete, -649.25, 1.5, -517.14, 36.36, 3.0, 37.84, 0, true, { kind: 'podium' }); // podium slab T9
    B(M.marbleDark, -649.25, 4.6, -517.14, 32.36, 3.2, 33.84, 0, true); // podium upper T9
    B(M.glassDark, -649.25, 4.6, -517.14, 32.76, 2.0, 34.24); // lobby glazing band T9
    B(M.steel, -649.25, 6.35, -517.14, 33.36, 0.5, 34.84); // podium cornice T9
    B(M.sidewalk, -649.25, 3.15, -517.14, 34.36, 0.3, 35.84); // podium string course T9
    B(M.concrete, -649.25, 42.41, -517.14, 26.36, 71.61, 27.84, 0, true); // shaft lower T9
    B(M.glassDark, -649.25, 42.41, -517.14, 26.76, 44.4, 28.24); // curtain wall lower T9
    B(M.winCyan, -649.25, 55.3, -517.14, 26.86, 7.16, 28.34); // lit band L1 T9
    B(M.winGold, -649.25, 33.82, -517.14, 26.86, 5.73, 28.34); // lit band L2 T9
    B(M.steel, -649.25, 78.21, -517.14, 27.56, 0.9, 29.04); // setback cornice 1 T9
    B(M.concrete, -649.25, 106.34, -517.14, 22.67, 56.26, 23.94, 0, true); // shaft mid T9
    B(M.glassDark, -649.25, 106.34, -517.14, 23.07, 34.88, 24.34); // curtain wall mid T9
    B(M.winPink, -649.25, 115.34, -517.14, 23.17, 5.63, 24.44); // lit band M1 T9
    B(M.winCyan, -649.25, 98.46, -517.14, 23.17, 4.5, 24.44); // lit band M2 T9
    B(M.steel, -649.25, 134.47, -517.14, 23.87, 0.9, 25.14); // setback cornice 2 T9
    B(M.concrete, -649.25, 155.78, -517.14, 18.45, 42.62, 19.49, 0, true); // shaft upper T9
    B(M.glassDark, -649.25, 155.78, -517.14, 18.85, 25.57, 19.89); // curtain wall upper T9
    B(M.winGold, -649.25, 161.75, -517.14, 18.95, 5.11, 19.99); // crown lit band T9
    B(M.marble, -649.25, 177.09, -517.14, 20.05, 1.1, 21.09); // parapet cap T9
    B(M.steel, -662.83, 42.41, -531.46, 0.7, 71.61, 0.7); // corner fin T9
    B(M.steel, -660.99, 106.34, -529.51, 0.6, 56.26, 0.6); // corner fin mid T9
    B(M.steel, -662.83, 42.41, -502.82, 0.7, 71.61, 0.7); // corner fin T9
    B(M.steel, -660.99, 106.34, -504.77, 0.6, 56.26, 0.6); // corner fin mid T9
    B(M.steel, -635.67, 42.41, -531.46, 0.7, 71.61, 0.7); // corner fin T9
    B(M.steel, -637.51, 106.34, -529.51, 0.6, 56.26, 0.6); // corner fin mid T9
    B(M.steel, -635.67, 42.41, -502.82, 0.7, 71.61, 0.7); // corner fin T9
    B(M.steel, -637.51, 106.34, -504.77, 0.6, 56.26, 0.6); // corner fin mid T9
    glazingBars(-649.25, 42.41, -503.22, 26.36, 35.8, 'N', M.steel); // mullions lower N T9
    glazingBars(-649.25, 42.41, -531.06, 26.36, 35.8, 'S', M.steel); // mullions lower S T9
    glazingBars(-649.25, 106.34, -505.17, 22.67, 28.13, 'N', M.steel); // mullions mid N T9
    glazingBars(-649.25, 106.34, -529.11, 22.67, 28.13, 'S', M.steel); // mullions mid S T9
    glazingBars(-649.25, 155.78, -507.39, 18.45, 21.31, 'N', M.steel); // mullions upper N T9
    dentilCourse(-649.25, 77.61, -517.14, 27.56, 29.04, M.marbleDark); // dentils 1 T9
    dentilCourse(-649.25, 133.87, -517.14, 23.87, 25.14, M.marbleDark); // dentils 2 T9
    railingRing(-649.25, 78.21, -517.14, 24.67, 25.94, M.steel, M.steel); // setback railing T9
    B(M.steel, -649.25, 151.52, -506.50, 12.91, 3.4, 0.5); // signage frame T9
    B(M.neonGreen, -649.25, 153.42, -506.50, 12.18, 0.28, 0.28); // signage tracer T9
    B(M.steel, -653.86, 151.52, -506.50, 0.3, 4.2, 0.3); // sign mast L T9
    B(M.steel, -644.64, 151.52, -506.50, 0.3, 4.2, 0.3); // sign mast R T9
    B(M.steel, -649.25, 180.29, -517.14, 7.38, 6.4, 7.8); // crown block T9
    B(M.neonGreen, -649.25, 182.09, -517.14, 8.12, 0.3, 8.58); // crown tracer T9
    C(M.steel, -649.25, 186.59, -517.14, 1.2, 7.0); // beacon mast T9
    C(M.signalHousing, -649.25, 189.69, -517.14, 1.8, 1.2); // beacon housing T9
    beacon(-649.25, 190.89, -517.14, M.neonGreen, 0.330); // beacon cap T9
    if (D >= 1) { // rooftop clutter pack T9
      B(M.armorDeck, -648.5, 178.29, -523.68, 2.73, 1.4, 1.65); // AC unit T9-0
      C(M.steel, -646.7, 178.09, -523.68, 0.5, 1.6); // vent T9-0
      B(M.armorDeck, -646.8, 178.29, -516.59, 3.04, 1.4, 2.25); // AC unit T9-1
      C(M.steel, -645.0, 178.09, -516.59, 0.5, 1.6); // vent T9-1
      B(M.armorDeck, -652.98, 178.29, -512.05, 2.2, 1.4, 2.14); // AC unit T9-2
      C(M.steel, -651.18, 178.09, -512.05, 0.5, 1.6); // vent T9-2
      B(M.armorDeck, -653.92, 178.29, -517.73, 3.03, 1.4, 2.05); // AC unit T9-3
      C(M.steel, -652.12, 178.09, -517.73, 0.5, 1.6); // vent T9-3
      B(M.armorDeck, -651.22, 178.29, -522.37, 2.5, 1.4, 1.56); // AC unit T9-4
      C(M.steel, -649.42, 178.09, -522.37, 0.5, 1.6); // vent T9-4
      B(M.armorDeck, -651.13, 178.29, -512.68, 2.44, 1.4, 1.53); // AC unit T9-5
      C(M.steel, -649.33, 178.09, -512.68, 0.5, 1.6); // vent T9-5
      railingRing(-649.25, 177.69, -517.14, 19.65, 20.69, M.steel, M.steel); // roof railing T9
    }
    if (D >= 2) { // antenna farm + trim T9
      C(M.steel, -650.44, 180.71, -517.59, 0.35, 7.23); // whip antenna T9-0
      B(M.signalHousing, -650.44, 177.89, -517.59, 0.9, 0.9, 0.9); // antenna base T9-0
      C(M.steel, -648.54, 183.02, -518.92, 0.35, 11.85); // whip antenna T9-1
      B(M.signalHousing, -648.54, 177.89, -518.92, 0.9, 0.9, 0.9); // antenna base T9-1
      C(M.steel, -652.09, 181.53, -516.7, 0.35, 8.88); // whip antenna T9-2
      B(M.signalHousing, -652.09, 177.89, -516.7, 0.9, 0.9, 0.9); // antenna base T9-2
      C(M.steel, -645.63, 180.18, -515.87, 0.35, 6.17); // whip antenna T9-3
      B(M.signalHousing, -645.63, 177.89, -515.87, 0.9, 0.9, 0.9); // antenna base T9-3
      C(M.steel, -649.89, 181.91, -516.7, 0.35, 9.65); // whip antenna T9-4
      B(M.signalHousing, -649.89, 177.89, -516.7, 0.9, 0.9, 0.9); // antenna base T9-4
      B(M.marble, -649.25, 9.6, -502.87, 27.16, 0.35, 0.35); // belt course L0 T9
      B(M.marble, -649.25, 81.21, -504.82, 23.47, 0.35, 0.35); // belt course M0 T9
      B(M.marble, -649.25, 27.5, -502.87, 27.16, 0.35, 0.35); // belt course L1 T9
      B(M.marble, -649.25, 95.27, -504.82, 23.47, 0.35, 0.35); // belt course M1 T9
      B(M.marble, -649.25, 45.41, -502.87, 27.16, 0.35, 0.35); // belt course L2 T9
      B(M.marble, -649.25, 109.34, -504.82, 23.47, 0.35, 0.35); // belt course M2 T9
      B(M.marble, -649.25, 63.31, -502.87, 27.16, 0.35, 0.35); // belt course L3 T9
      B(M.marble, -649.25, 123.41, -504.82, 23.47, 0.35, 0.35); // belt course M3 T9
      S(M.holoBlue, -649.25, 182.59, -517.14, 5.53, 1.2, 0.6); // holo crown marker T9
    }
    if (D >= 3) { // skybridge stub + extra crown T9
      B(M.steel, -630.07, 56.73, -517.14, 12.0, 2.2, 3.0); // skybridge stub T9
      B(M.glassDark, -630.07, 56.73, -517.14, 12.2, 1.4, 3.2); // skybridge glazing T9
      B(M.neonGreen, -630.07, 58.13, -517.14, 12.2, 0.22, 0.22); // skybridge tracer T9
      B(M.marbleDark, -649.25, 183.99, -517.14, 9.22, 0.6, 9.74); // crown step T9
      C(M.steel, -649.25, 185.29, -517.14, 6.27, 1.4); // crown drum T9
    }
  }

  // ===== HERO TOWER T10 at (823.11,-919.44) h=217.33 =====
  if (clearOf(823.11, -919.44)) {
    K(823.11, -932.26, 0, 39.95, 223.33, 33.64, { kind: 'herotower' });
    B(M.concrete, 823.11, 1.5, -919.44, 41.95, 3.0, 35.64, 0, true, { kind: 'podium' }); // podium slab T10
    B(M.marbleDark, 823.11, 4.6, -919.44, 37.95, 3.2, 31.64, 0, true); // podium upper T10
    B(M.glassDark, 823.11, 4.6, -919.44, 38.35, 2.0, 32.04); // lobby glazing band T10
    B(M.steel, 823.11, 6.35, -919.44, 38.95, 0.5, 32.64); // podium cornice T10
    B(M.sidewalk, 823.11, 3.15, -919.44, 39.95, 0.3, 33.64); // podium string course T10
    B(M.concrete, 823.11, 52.24, -919.44, 31.95, 91.28, 25.64, 0, true); // shaft lower T10
    B(M.glassDark, 823.11, 52.24, -919.44, 32.35, 56.59, 26.04); // curtain wall lower T10
    B(M.winCyan, 823.11, 68.67, -919.44, 32.45, 9.13, 26.14); // lit band L1 T10
    B(M.winGold, 823.11, 41.29, -919.44, 32.45, 7.3, 26.14); // lit band L2 T10
    B(M.steel, 823.11, 97.88, -919.44, 33.15, 0.9, 26.84); // setback cornice 1 T10
    B(M.concrete, 823.11, 133.74, -919.44, 27.48, 71.72, 22.05, 0, true); // shaft mid T10
    B(M.glassDark, 823.11, 133.74, -919.44, 27.88, 44.47, 22.45); // curtain wall mid T10
    B(M.winPink, 823.11, 145.22, -919.44, 27.98, 7.17, 22.55); // lit band M1 T10
    B(M.winCyan, 823.11, 123.7, -919.44, 27.98, 5.74, 22.55); // lit band M2 T10
    B(M.steel, 823.11, 169.6, -919.44, 28.68, 0.9, 23.25); // setback cornice 2 T10
    B(M.concrete, 823.11, 196.76, -919.44, 22.36, 54.33, 17.95, 0, true); // shaft upper T10
    B(M.glassDark, 823.11, 196.76, -919.44, 22.76, 32.6, 18.35); // curtain wall upper T10
    B(M.winGold, 823.11, 204.37, -919.44, 22.86, 6.52, 18.45); // crown lit band T10
    B(M.marble, 823.11, 223.93, -919.44, 23.96, 1.1, 19.55); // parapet cap T10
    B(M.steel, 806.74, 52.24, -932.66, 0.7, 91.28, 0.7); // corner fin T10
    B(M.steel, 808.97, 133.74, -930.87, 0.6, 71.72, 0.6); // corner fin mid T10
    B(M.steel, 806.74, 52.24, -906.22, 0.7, 91.28, 0.7); // corner fin T10
    B(M.steel, 808.97, 133.74, -908.02, 0.6, 71.72, 0.6); // corner fin mid T10
    B(M.steel, 839.49, 52.24, -932.66, 0.7, 91.28, 0.7); // corner fin T10
    B(M.steel, 837.25, 133.74, -930.87, 0.6, 71.72, 0.6); // corner fin mid T10
    B(M.steel, 839.49, 52.24, -906.22, 0.7, 91.28, 0.7); // corner fin T10
    B(M.steel, 837.25, 133.74, -908.02, 0.6, 71.72, 0.6); // corner fin mid T10
    glazingBars(823.11, 52.24, -906.62, 31.95, 45.64, 'N', M.steel); // mullions lower N T10
    glazingBars(823.11, 52.24, -932.26, 31.95, 45.64, 'S', M.steel); // mullions lower S T10
    glazingBars(823.11, 133.74, -908.42, 27.48, 35.86, 'N', M.steel); // mullions mid N T10
    glazingBars(823.11, 133.74, -930.47, 27.48, 35.86, 'S', M.steel); // mullions mid S T10
    glazingBars(823.11, 196.76, -910.47, 22.36, 27.16, 'N', M.steel); // mullions upper N T10
    dentilCourse(823.11, 97.28, -919.44, 33.15, 26.84, M.marbleDark); // dentils 1 T10
    dentilCourse(823.11, 169.0, -919.44, 28.68, 23.25, M.marbleDark); // dentils 2 T10
    railingRing(823.11, 97.88, -919.44, 29.48, 24.05, M.steel, M.steel); // setback railing T10
    B(M.steel, 823.11, 191.33, -909.57, 15.65, 3.4, 0.5); // signage frame T10
    B(M.neonOrange, 823.11, 193.23, -909.57, 14.76, 0.28, 0.28); // signage tracer T10
    B(M.steel, 817.52, 191.33, -909.57, 0.3, 4.2, 0.3); // sign mast L T10
    B(M.steel, 828.70, 191.33, -909.57, 0.3, 4.2, 0.3); // sign mast R T10
    B(M.steel, 823.11, 227.13, -919.44, 8.94, 6.4, 7.18); // crown block T10
    B(M.neonOrange, 823.11, 228.93, -919.44, 9.84, 0.3, 7.9); // crown tracer T10
    C(M.steel, 823.11, 233.43, -919.44, 1.2, 7.0); // beacon mast T10
    C(M.signalHousing, 823.11, 236.53, -919.44, 1.8, 1.2); // beacon housing T10
    beacon(823.11, 237.73, -919.44, M.neonOrange, 0.700); // beacon cap T10
    if (D >= 1) { // rooftop clutter pack T10
      B(M.armorDeck, 819.18, 225.13, -913.23, 2.33, 1.4, 1.61); // AC unit T10-0
      C(M.steel, 820.98, 224.93, -913.23, 0.5, 1.6); // vent T10-0
      B(M.armorDeck, 818.6, 225.13, -918.81, 3.33, 1.4, 1.6); // AC unit T10-1
      C(M.steel, 820.4, 224.93, -918.81, 0.5, 1.6); // vent T10-1
      B(M.armorDeck, 815.6, 225.13, -918.17, 2.25, 1.4, 1.45); // AC unit T10-2
      C(M.steel, 817.4, 224.93, -918.17, 0.5, 1.6); // vent T10-2
      B(M.armorDeck, 817.97, 225.13, -919.14, 3.34, 1.4, 1.66); // AC unit T10-3
      C(M.steel, 819.77, 224.93, -919.14, 0.5, 1.6); // vent T10-3
      B(M.armorDeck, 817.05, 225.13, -923.71, 2.96, 1.4, 2.14); // AC unit T10-4
      C(M.steel, 818.85, 224.93, -923.71, 0.5, 1.6); // vent T10-4
      B(M.armorDeck, 821.39, 225.13, -913.55, 1.9, 1.4, 1.75); // AC unit T10-5
      C(M.steel, 823.19, 224.93, -913.55, 0.5, 1.6); // vent T10-5
      railingRing(823.11, 224.53, -919.44, 23.56, 19.15, M.steel, M.steel); // roof railing T10
    }
    if (D >= 2) { // antenna farm + trim T10
      C(M.steel, 828.98, 225.94, -919.21, 0.35, 4.03); // whip antenna T10-0
      B(M.signalHousing, 828.98, 224.73, -919.21, 0.9, 0.9, 0.9); // antenna base T10-0
      C(M.steel, 819.78, 226.47, -913.51, 0.35, 5.09); // whip antenna T10-1
      B(M.signalHousing, 819.78, 224.73, -913.51, 0.9, 0.9, 0.9); // antenna base T10-1
      C(M.steel, 826.24, 229.22, -913.5, 0.35, 10.57); // whip antenna T10-2
      B(M.signalHousing, 826.24, 224.73, -913.5, 0.9, 0.9, 0.9); // antenna base T10-2
      C(M.steel, 818.04, 229.89, -924.87, 0.35, 11.92); // whip antenna T10-3
      B(M.signalHousing, 818.04, 224.73, -924.87, 0.9, 0.9, 0.9); // antenna base T10-3
      C(M.steel, 829.54, 229.66, -923.74, 0.35, 11.45); // whip antenna T10-4
      B(M.signalHousing, 829.54, 224.73, -923.74, 0.9, 0.9, 0.9); // antenna base T10-4
      B(M.marble, 823.11, 9.6, -906.27, 32.75, 0.35, 0.35); // belt course L0 T10
      B(M.marble, 823.11, 100.88, -908.07, 28.28, 0.35, 0.35); // belt course M0 T10
      B(M.marble, 823.11, 32.42, -906.27, 32.75, 0.35, 0.35); // belt course L1 T10
      B(M.marble, 823.11, 118.81, -908.07, 28.28, 0.35, 0.35); // belt course M1 T10
      B(M.marble, 823.11, 55.24, -906.27, 32.75, 0.35, 0.35); // belt course L2 T10
      B(M.marble, 823.11, 136.74, -908.07, 28.28, 0.35, 0.35); // belt course M2 T10
      B(M.marble, 823.11, 78.06, -906.27, 32.75, 0.35, 0.35); // belt course L3 T10
      B(M.marble, 823.11, 154.67, -908.07, 28.28, 0.35, 0.35); // belt course M3 T10
      S(M.holoBlue, 823.11, 229.43, -919.44, 6.71, 1.2, 0.6); // holo crown marker T10
    }
    if (D >= 3) { // skybridge stub + extra crown T10
      B(M.steel, 845.09, 70.5, -919.44, 12.0, 2.2, 3.0); // skybridge stub T10
      B(M.glassDark, 845.09, 70.5, -919.44, 12.2, 1.4, 3.2); // skybridge glazing T10
      B(M.neonOrange, 845.09, 71.9, -919.44, 12.2, 0.22, 0.22); // skybridge tracer T10
      B(M.marbleDark, 823.11, 230.83, -919.44, 11.18, 0.6, 8.97); // crown step T10
      C(M.steel, 823.11, 232.13, -919.44, 7.6, 1.4); // crown drum T10
    }
  }

  // ===== HERO TOWER T11 at (426.44,766.12) h=202.59 =====
  if (clearOf(426.44, 766.12)) {
    K(426.44, 750.47, 0, 35.62, 208.59, 39.30, { kind: 'herotower' });
    B(M.concrete, 426.44, 1.5, 766.12, 37.62, 3.0, 41.30, 0, true, { kind: 'podium' }); // podium slab T11
    B(M.marbleDark, 426.44, 4.6, 766.12, 33.62, 3.2, 37.30, 0, true); // podium upper T11
    B(M.glassDark, 426.44, 4.6, 766.12, 34.02, 2.0, 37.70); // lobby glazing band T11
    B(M.steel, 426.44, 6.35, 766.12, 34.62, 0.5, 38.30); // podium cornice T11
    B(M.sidewalk, 426.44, 3.15, 766.12, 35.62, 0.3, 39.30); // podium string course T11
    B(M.concrete, 426.44, 49.15, 766.12, 27.62, 85.09, 31.3, 0, true); // shaft lower T11
    B(M.glassDark, 426.44, 49.15, 766.12, 28.02, 52.76, 31.70); // curtain wall lower T11
    B(M.winCyan, 426.44, 64.47, 766.12, 28.12, 8.51, 31.80); // lit band L1 T11
    B(M.winGold, 426.44, 38.94, 766.12, 28.12, 6.81, 31.80); // lit band L2 T11
    B(M.steel, 426.44, 91.69, 766.12, 28.82, 0.9, 32.50); // setback cornice 1 T11
    B(M.concrete, 426.44, 125.11, 766.12, 23.75, 66.85, 26.92, 0, true); // shaft mid T11
    B(M.glassDark, 426.44, 125.11, 766.12, 24.15, 41.45, 27.32); // curtain wall mid T11
    B(M.winPink, 426.44, 135.81, 766.12, 24.25, 6.68, 27.42); // lit band M1 T11
    B(M.winCyan, 426.44, 115.75, 766.12, 24.25, 5.35, 27.42); // lit band M2 T11
    B(M.steel, 426.44, 158.54, 766.12, 24.95, 0.9, 28.12); // setback cornice 2 T11
    B(M.concrete, 426.44, 183.86, 766.12, 19.33, 50.65, 21.91, 0, true); // shaft upper T11
    B(M.glassDark, 426.44, 183.86, 766.12, 19.73, 30.39, 22.31); // curtain wall upper T11
    B(M.winGold, 426.44, 190.95, 766.12, 19.83, 6.08, 22.41); // crown lit band T11
    B(M.marble, 426.44, 209.19, 766.12, 20.93, 1.1, 23.51); // parapet cap T11
    B(M.steel, 412.23, 49.15, 750.07, 0.7, 85.09, 0.7); // corner fin T11
    B(M.steel, 414.17, 125.11, 752.26, 0.6, 66.85, 0.6); // corner fin mid T11
    B(M.steel, 412.23, 49.15, 782.17, 0.7, 85.09, 0.7); // corner fin T11
    B(M.steel, 414.17, 125.11, 779.98, 0.6, 66.85, 0.6); // corner fin mid T11
    B(M.steel, 440.65, 49.15, 750.07, 0.7, 85.09, 0.7); // corner fin T11
    B(M.steel, 438.71, 125.11, 752.26, 0.6, 66.85, 0.6); // corner fin mid T11
    B(M.steel, 440.65, 49.15, 782.17, 0.7, 85.09, 0.7); // corner fin T11
    B(M.steel, 438.71, 125.11, 779.98, 0.6, 66.85, 0.6); // corner fin mid T11
    glazingBars(426.44, 49.15, 781.77, 27.62, 42.55, 'N', M.steel); // mullions lower N T11
    glazingBars(426.44, 49.15, 750.47, 27.62, 42.55, 'S', M.steel); // mullions lower S T11
    glazingBars(426.44, 125.11, 779.58, 23.75, 33.42, 'N', M.steel); // mullions mid N T11
    glazingBars(426.44, 125.11, 752.66, 23.75, 33.42, 'S', M.steel); // mullions mid S T11
    glazingBars(426.44, 183.86, 777.08, 19.33, 25.32, 'N', M.steel); // mullions upper N T11
    dentilCourse(426.44, 91.09, 766.12, 28.82, 32.50, M.marbleDark); // dentils 1 T11
    dentilCourse(426.44, 157.94, 766.12, 24.95, 28.12, M.marbleDark); // dentils 2 T11
    railingRing(426.44, 91.69, 766.12, 25.75, 28.92, M.steel, M.steel); // setback railing T11
    B(M.steel, 426.44, 178.8, 777.98, 13.53, 3.4, 0.5); // signage frame T11
    B(M.neonPurple, 426.44, 180.7, 777.98, 12.76, 0.28, 0.28); // signage tracer T11
    B(M.steel, 421.61, 178.8, 777.98, 0.3, 4.2, 0.3); // sign mast L T11
    B(M.steel, 431.27, 178.8, 777.98, 0.3, 4.2, 0.3); // sign mast R T11
    B(M.steel, 426.44, 212.39, 766.12, 7.73, 6.4, 8.76); // crown block T11
    B(M.neonPurple, 426.44, 214.19, 766.12, 8.51, 0.3, 9.64); // crown tracer T11
    C(M.steel, 426.44, 218.69, 766.12, 1.2, 7.0); // beacon mast T11
    C(M.signalHousing, 426.44, 221.79, 766.12, 1.8, 1.2); // beacon housing T11
    beacon(426.44, 222.99, 766.12, M.neonPurple, 0.070); // beacon cap T11
    if (D >= 1) { // rooftop clutter pack T11
      B(M.armorDeck, 420.66, 210.39, 757.2, 2.39, 1.4, 1.9); // AC unit T11-0
      C(M.steel, 422.46, 210.19, 757.2, 0.5, 1.6); // vent T11-0
      B(M.armorDeck, 424.7, 210.39, 764.0, 1.75, 1.4, 2.11); // AC unit T11-1
      C(M.steel, 426.5, 210.19, 764.0, 0.5, 1.6); // vent T11-1
      B(M.armorDeck, 421.29, 210.39, 766.72, 2.94, 1.4, 1.75); // AC unit T11-2
      C(M.steel, 423.09, 210.19, 766.72, 0.5, 1.6); // vent T11-2
      B(M.armorDeck, 424.92, 210.39, 765.49, 2.21, 1.4, 1.58); // AC unit T11-3
      C(M.steel, 426.72, 210.19, 765.49, 0.5, 1.6); // vent T11-3
      B(M.armorDeck, 431.91, 210.39, 770.89, 3.08, 1.4, 1.8); // AC unit T11-4
      C(M.steel, 433.71, 210.19, 770.89, 0.5, 1.6); // vent T11-4
      B(M.armorDeck, 420.09, 210.39, 757.21, 1.72, 1.4, 2.08); // AC unit T11-5
      C(M.steel, 421.89, 210.19, 757.21, 0.5, 1.6); // vent T11-5
      railingRing(426.44, 209.79, 766.12, 20.53, 23.11, M.steel, M.steel); // roof railing T11
    }
    if (D >= 2) { // antenna farm + trim T11
      C(M.steel, 429.62, 211.35, 770.86, 0.35, 4.32); // whip antenna T11-0
      B(M.signalHousing, 429.62, 209.99, 770.86, 0.9, 0.9, 0.9); // antenna base T11-0
      C(M.steel, 422.58, 212.97, 766.83, 0.35, 7.56); // whip antenna T11-1
      B(M.signalHousing, 422.58, 209.99, 766.83, 0.9, 0.9, 0.9); // antenna base T11-1
      C(M.steel, 420.54, 215.13, 770.62, 0.35, 11.89); // whip antenna T11-2
      B(M.signalHousing, 420.54, 209.99, 770.62, 0.9, 0.9, 0.9); // antenna base T11-2
      C(M.steel, 422.84, 212.25, 772.09, 0.35, 6.12); // whip antenna T11-3
      B(M.signalHousing, 422.84, 209.99, 772.09, 0.9, 0.9, 0.9); // antenna base T11-3
      C(M.steel, 432.04, 213.84, 760.01, 0.35, 9.3); // whip antenna T11-4
      B(M.signalHousing, 432.04, 209.99, 760.01, 0.9, 0.9, 0.9); // antenna base T11-4
      B(M.marble, 426.44, 9.6, 782.12, 28.42, 0.35, 0.35); // belt course L0 T11
      B(M.marble, 426.44, 94.69, 779.93, 24.55, 0.35, 0.35); // belt course M0 T11
      B(M.marble, 426.44, 30.87, 782.12, 28.42, 0.35, 0.35); // belt course L1 T11
      B(M.marble, 426.44, 111.4, 779.93, 24.55, 0.35, 0.35); // belt course M1 T11
      B(M.marble, 426.44, 52.15, 782.12, 28.42, 0.35, 0.35); // belt course L2 T11
      B(M.marble, 426.44, 128.12, 779.93, 24.55, 0.35, 0.35); // belt course M2 T11
      B(M.marble, 426.44, 73.42, 782.12, 28.42, 0.35, 0.35); // belt course L3 T11
      B(M.marble, 426.44, 144.83, 779.93, 24.55, 0.35, 0.35); // belt course M3 T11
      S(M.holoBlue, 426.44, 214.69, 766.12, 5.8, 1.2, 0.6); // holo crown marker T11
    }
    if (D >= 3) { // skybridge stub + extra crown T11
      B(M.steel, 446.25, 66.16, 766.12, 12.0, 2.2, 3.0); // skybridge stub T11
      B(M.glassDark, 446.25, 66.16, 766.12, 12.2, 1.4, 3.2); // skybridge glazing T11
      B(M.neonPurple, 446.25, 67.56, 766.12, 12.2, 0.22, 0.22); // skybridge tracer T11
      B(M.marbleDark, 426.44, 216.09, 766.12, 9.66, 0.6, 10.96); // crown step T11
      C(M.steel, 426.44, 217.39, 766.12, 6.57, 1.4); // crown drum T11
    }
  }

  // ===== HERO TOWER T12 at (116.01,-1185.81) h=228.7 =====
  if (clearOf(116.01, -1185.81)) {
    K(116.01, -1200.89, 0, 42.99, 234.70, 38.16, { kind: 'herotower' });
    B(M.concrete, 116.01, 1.5, -1185.81, 44.99, 3.0, 40.16, 0, true, { kind: 'podium' }); // podium slab T12
    B(M.marbleDark, 116.01, 4.6, -1185.81, 40.99, 3.2, 36.16, 0, true); // podium upper T12
    B(M.glassDark, 116.01, 4.6, -1185.81, 41.39, 2.0, 36.56); // lobby glazing band T12
    B(M.steel, 116.01, 6.35, -1185.81, 41.99, 0.5, 37.16); // podium cornice T12
    B(M.sidewalk, 116.01, 3.15, -1185.81, 42.99, 0.3, 38.16); // podium string course T12
    B(M.concrete, 116.01, 54.62, -1185.81, 34.99, 96.05, 30.16, 0, true); // shaft lower T12
    B(M.glassDark, 116.01, 54.62, -1185.81, 35.39, 59.55, 30.56); // curtain wall lower T12
    B(M.winCyan, 116.01, 71.91, -1185.81, 35.49, 9.61, 30.66); // lit band L1 T12
    B(M.winGold, 116.01, 43.09, -1185.81, 35.49, 7.68, 30.66); // lit band L2 T12
    B(M.steel, 116.01, 102.65, -1185.81, 36.19, 0.9, 31.36); // setback cornice 1 T12
    B(M.concrete, 116.01, 140.38, -1185.81, 30.09, 75.47, 25.94, 0, true); // shaft mid T12
    B(M.glassDark, 116.01, 140.38, -1185.81, 30.49, 46.79, 26.34); // curtain wall mid T12
    B(M.winPink, 116.01, 152.46, -1185.81, 30.59, 7.55, 26.44); // lit band M1 T12
    B(M.winCyan, 116.01, 129.81, -1185.81, 30.59, 6.04, 26.44); // lit band M2 T12
    B(M.steel, 116.01, 178.12, -1185.81, 31.29, 0.9, 27.14); // setback cornice 2 T12
    B(M.concrete, 116.01, 206.71, -1185.81, 24.49, 57.17, 21.11, 0, true); // shaft upper T12
    B(M.glassDark, 116.01, 206.71, -1185.81, 24.89, 34.3, 21.51); // curtain wall upper T12
    B(M.winGold, 116.01, 214.71, -1185.81, 24.99, 6.86, 21.61); // crown lit band T12
    B(M.marble, 116.01, 235.29, -1185.81, 26.09, 1.1, 22.71); // parapet cap T12
    B(M.steel, 98.12, 54.62, -1201.29, 0.7, 96.05, 0.7); // corner fin T12
    B(M.steel, 100.56, 140.38, -1199.18, 0.6, 75.47, 0.6); // corner fin mid T12
    B(M.steel, 98.12, 54.62, -1170.33, 0.7, 96.05, 0.7); // corner fin T12
    B(M.steel, 100.56, 140.38, -1172.44, 0.6, 75.47, 0.6); // corner fin mid T12
    B(M.steel, 133.91, 54.62, -1201.29, 0.7, 96.05, 0.7); // corner fin T12
    B(M.steel, 131.46, 140.38, -1199.18, 0.6, 75.47, 0.6); // corner fin mid T12
    B(M.steel, 133.91, 54.62, -1170.33, 0.7, 96.05, 0.7); // corner fin T12
    B(M.steel, 131.46, 140.38, -1172.44, 0.6, 75.47, 0.6); // corner fin mid T12
    glazingBars(116.01, 54.62, -1170.73, 34.99, 48.02, 'N', M.steel); // mullions lower N T12
    glazingBars(116.01, 54.62, -1200.89, 34.99, 48.02, 'S', M.steel); // mullions lower S T12
    glazingBars(116.01, 140.38, -1172.84, 30.09, 37.73, 'N', M.steel); // mullions mid N T12
    glazingBars(116.01, 140.38, -1198.78, 30.09, 37.73, 'S', M.steel); // mullions mid S T12
    glazingBars(116.01, 206.71, -1175.25, 24.49, 28.59, 'N', M.steel); // mullions upper N T12
    dentilCourse(116.01, 102.05, -1185.81, 36.19, 31.36, M.marbleDark); // dentils 1 T12
    dentilCourse(116.01, 177.52, -1185.81, 31.29, 27.14, M.marbleDark); // dentils 2 T12
    railingRing(116.01, 102.65, -1185.81, 32.09, 27.94, M.steel, M.steel); // setback railing T12
    B(M.steel, 116.01, 200.99, -1174.35, 17.14, 3.4, 0.5); // signage frame T12
    B(M.neonCyan, 116.01, 202.89, -1174.35, 16.16, 0.28, 0.28); // signage tracer T12
    B(M.steel, 109.89, 200.99, -1174.35, 0.3, 4.2, 0.3); // sign mast L T12
    B(M.steel, 122.13, 200.99, -1174.35, 0.3, 4.2, 0.3); // sign mast R T12
    B(M.steel, 116.01, 238.49, -1185.81, 9.8, 6.4, 8.44); // crown block T12
    B(M.neonCyan, 116.01, 240.29, -1185.81, 10.78, 0.3, 9.29); // crown tracer T12
    C(M.steel, 116.01, 244.79, -1185.81, 1.2, 7.0); // beacon mast T12
    C(M.signalHousing, 116.01, 247.89, -1185.81, 1.8, 1.2); // beacon housing T12
    beacon(116.01, 249.09, -1185.81, M.neonCyan, 0.440); // beacon cap T12
    if (D >= 1) { // rooftop clutter pack T12
      B(M.armorDeck, 107.55, 236.49, -1187.62, 2.96, 1.4, 1.98); // AC unit T12-0
      C(M.steel, 109.35, 236.29, -1187.62, 0.5, 1.6); // vent T12-0
      B(M.armorDeck, 107.76, 236.49, -1189.85, 2.43, 1.4, 2.18); // AC unit T12-1
      C(M.steel, 109.56, 236.29, -1189.85, 0.5, 1.6); // vent T12-1
      B(M.armorDeck, 124.93, 236.49, -1183.59, 3.08, 1.4, 2.29); // AC unit T12-2
      C(M.steel, 126.73, 236.29, -1183.59, 0.5, 1.6); // vent T12-2
      B(M.armorDeck, 124.09, 236.49, -1190.92, 2.08, 1.4, 1.77); // AC unit T12-3
      C(M.steel, 125.89, 236.29, -1190.92, 0.5, 1.6); // vent T12-3
      B(M.armorDeck, 120.48, 236.49, -1183.92, 1.89, 1.4, 1.85); // AC unit T12-4
      C(M.steel, 122.28, 236.29, -1183.92, 0.5, 1.6); // vent T12-4
      B(M.armorDeck, 106.05, 236.49, -1180.88, 3.29, 1.4, 2.38); // AC unit T12-5
      C(M.steel, 107.85, 236.29, -1180.88, 0.5, 1.6); // vent T12-5
      railingRing(116.01, 235.89, -1185.81, 25.69, 22.31, M.steel, M.steel); // roof railing T12
    }
    if (D >= 2) { // antenna farm + trim T12
      C(M.steel, 117.28, 240.41, -1184.69, 0.35, 10.25); // whip antenna T12-0
      B(M.signalHousing, 117.28, 236.09, -1184.69, 0.9, 0.9, 0.9); // antenna base T12-0
      C(M.steel, 113.74, 237.92, -1185.39, 0.35, 5.27); // whip antenna T12-1
      B(M.signalHousing, 113.74, 236.09, -1185.39, 0.9, 0.9, 0.9); // antenna base T12-1
      C(M.steel, 108.52, 237.44, -1178.92, 0.35, 4.31); // whip antenna T12-2
      B(M.signalHousing, 108.52, 236.09, -1178.92, 0.9, 0.9, 0.9); // antenna base T12-2
      C(M.steel, 110.67, 238.66, -1181.63, 0.35, 6.74); // whip antenna T12-3
      B(M.signalHousing, 110.67, 236.09, -1181.63, 0.9, 0.9, 0.9); // antenna base T12-3
      C(M.steel, 121.51, 239.32, -1189.95, 0.35, 8.07); // whip antenna T12-4
      B(M.signalHousing, 121.51, 236.09, -1189.95, 0.9, 0.9, 0.9); // antenna base T12-4
      B(M.marble, 116.01, 9.6, -1170.38, 35.79, 0.35, 0.35); // belt course L0 T12
      B(M.marble, 116.01, 105.65, -1172.49, 30.89, 0.35, 0.35); // belt course M0 T12
      B(M.marble, 116.01, 33.61, -1170.38, 35.79, 0.35, 0.35); // belt course L1 T12
      B(M.marble, 116.01, 124.52, -1172.49, 30.89, 0.35, 0.35); // belt course M1 T12
      B(M.marble, 116.01, 57.62, -1170.38, 35.79, 0.35, 0.35); // belt course L2 T12
      B(M.marble, 116.01, 143.38, -1172.49, 30.89, 0.35, 0.35); // belt course M2 T12
      B(M.marble, 116.01, 81.64, -1170.38, 35.79, 0.35, 0.35); // belt course L3 T12
      B(M.marble, 116.01, 162.25, -1172.49, 30.89, 0.35, 0.35); // belt course M3 T12
      S(M.holoBlue, 116.01, 240.79, -1185.81, 7.35, 1.2, 0.6); // holo crown marker T12
    }
    if (D >= 3) { // skybridge stub + extra crown T12
      B(M.steel, 139.50, 73.83, -1185.81, 12.0, 2.2, 3.0); // skybridge stub T12
      B(M.glassDark, 139.50, 73.83, -1185.81, 12.2, 1.4, 3.2); // skybridge glazing T12
      B(M.neonCyan, 139.50, 75.23, -1185.81, 12.2, 0.22, 0.22); // skybridge tracer T12
      B(M.marbleDark, 116.01, 242.19, -1185.81, 12.24, 0.6, 10.55); // crown step T12
      C(M.steel, 116.01, 243.49, -1185.81, 8.33, 1.4); // crown drum T12
    }
  }

  // ===== HERO TOWER T13 at (-188.66,934.27) h=245.52 =====
  if (clearOf(-188.66, 934.27)) {
    K(-188.66, 921.67, 0, 44.40, 251.52, 33.20, { kind: 'herotower' });
    B(M.concrete, -188.66, 1.5, 934.27, 46.40, 3.0, 35.20, 0, true, { kind: 'podium' }); // podium slab T13
    B(M.marbleDark, -188.66, 4.6, 934.27, 42.40, 3.2, 31.20, 0, true); // podium upper T13
    B(M.glassDark, -188.66, 4.6, 934.27, 42.80, 2.0, 31.60); // lobby glazing band T13
    B(M.steel, -188.66, 6.35, 934.27, 43.40, 0.5, 32.20); // podium cornice T13
    B(M.sidewalk, -188.66, 3.15, 934.27, 44.40, 0.3, 33.20); // podium string course T13
    B(M.concrete, -188.66, 58.16, 934.27, 36.4, 103.12, 25.2, 0, true); // shaft lower T13
    B(M.glassDark, -188.66, 58.16, 934.27, 36.80, 63.93, 25.60); // curtain wall lower T13
    B(M.winCyan, -188.66, 76.72, 934.27, 36.90, 10.31, 25.70); // lit band L1 T13
    B(M.winGold, -188.66, 45.79, 934.27, 36.90, 8.25, 25.70); // lit band L2 T13
    B(M.steel, -188.66, 109.72, 934.27, 37.60, 0.9, 26.40); // setback cornice 1 T13
    B(M.concrete, -188.66, 150.23, 934.27, 31.3, 81.02, 21.67, 0, true); // shaft mid T13
    B(M.glassDark, -188.66, 150.23, 934.27, 31.70, 50.23, 22.07); // curtain wall mid T13
    B(M.winPink, -188.66, 163.19, 934.27, 31.80, 8.1, 22.17); // lit band M1 T13
    B(M.winCyan, -188.66, 138.89, 934.27, 31.80, 6.48, 22.17); // lit band M2 T13
    B(M.steel, -188.66, 190.74, 934.27, 32.50, 0.9, 22.87); // setback cornice 2 T13
    B(M.concrete, -188.66, 221.43, 934.27, 25.48, 61.38, 17.64, 0, true); // shaft upper T13
    B(M.glassDark, -188.66, 221.43, 934.27, 25.88, 36.83, 18.04); // curtain wall upper T13
    B(M.winGold, -188.66, 230.02, 934.27, 25.98, 7.37, 18.14); // crown lit band T13
    B(M.marble, -188.66, 252.12, 934.27, 27.08, 1.1, 19.24); // parapet cap T13
    B(M.steel, -207.26, 58.16, 921.27, 0.7, 103.12, 0.7); // corner fin T13
    B(M.steel, -204.71, 150.23, 923.03, 0.6, 81.02, 0.6); // corner fin mid T13
    B(M.steel, -207.26, 58.16, 947.27, 0.7, 103.12, 0.7); // corner fin T13
    B(M.steel, -204.71, 150.23, 945.5, 0.6, 81.02, 0.6); // corner fin mid T13
    B(M.steel, -170.06, 58.16, 921.27, 0.7, 103.12, 0.7); // corner fin T13
    B(M.steel, -172.61, 150.23, 923.03, 0.6, 81.02, 0.6); // corner fin mid T13
    B(M.steel, -170.06, 58.16, 947.27, 0.7, 103.12, 0.7); // corner fin T13
    B(M.steel, -172.61, 150.23, 945.5, 0.6, 81.02, 0.6); // corner fin mid T13
    glazingBars(-188.66, 58.16, 946.87, 36.4, 51.56, 'N', M.steel); // mullions lower N T13
    glazingBars(-188.66, 58.16, 921.67, 36.4, 51.56, 'S', M.steel); // mullions lower S T13
    glazingBars(-188.66, 150.23, 945.11, 31.3, 40.51, 'N', M.steel); // mullions mid N T13
    glazingBars(-188.66, 150.23, 923.43, 31.3, 40.51, 'S', M.steel); // mullions mid S T13
    glazingBars(-188.66, 221.43, 943.09, 25.48, 30.69, 'N', M.steel); // mullions upper N T13
    dentilCourse(-188.66, 109.12, 934.27, 37.60, 26.40, M.marbleDark); // dentils 1 T13
    dentilCourse(-188.66, 190.14, 934.27, 32.50, 22.87, M.marbleDark); // dentils 2 T13
    railingRing(-188.66, 109.72, 934.27, 33.30, 23.67, M.steel, M.steel); // setback railing T13
    B(M.steel, -188.66, 215.29, 943.99, 17.84, 3.4, 0.5); // signage frame T13
    B(M.neonGold, -188.66, 217.19, 943.99, 16.82, 0.28, 0.28); // signage tracer T13
    B(M.steel, -195.03, 215.29, 943.99, 0.3, 4.2, 0.3); // sign mast L T13
    B(M.steel, -182.29, 215.29, 943.99, 0.3, 4.2, 0.3); // sign mast R T13
    B(M.steel, -188.66, 255.32, 934.27, 10.19, 6.4, 7.06); // crown block T13
    B(M.neonGold, -188.66, 257.12, 934.27, 11.21, 0.3, 7.76); // crown tracer T13
    C(M.steel, -188.66, 261.62, 934.27, 1.2, 7.0); // beacon mast T13
    C(M.signalHousing, -188.66, 264.72, 934.27, 1.8, 1.2); // beacon housing T13
    beacon(-188.66, 265.92, 934.27, M.neonGold, 0.810); // beacon cap T13
    if (D >= 1) { // rooftop clutter pack T13
      B(M.armorDeck, -198.18, 253.32, 941.01, 1.73, 1.4, 1.69); // AC unit T13-0
      C(M.steel, -196.38, 253.12, 941.01, 0.5, 1.6); // vent T13-0
      B(M.armorDeck, -187.31, 253.32, 930.71, 2.18, 1.4, 1.69); // AC unit T13-1
      C(M.steel, -185.51, 253.12, 930.71, 0.5, 1.6); // vent T13-1
      B(M.armorDeck, -186.07, 253.32, 932.08, 1.7, 1.4, 2.07); // AC unit T13-2
      C(M.steel, -184.27, 253.12, 932.08, 0.5, 1.6); // vent T13-2
      B(M.armorDeck, -197.41, 253.32, 937.02, 2.69, 1.4, 1.86); // AC unit T13-3
      C(M.steel, -195.61, 253.12, 937.02, 0.5, 1.6); // vent T13-3
      B(M.armorDeck, -194.58, 253.32, 931.03, 2.88, 1.4, 2.17); // AC unit T13-4
      C(M.steel, -192.78, 253.12, 931.03, 0.5, 1.6); // vent T13-4
      B(M.armorDeck, -187.62, 253.32, 937.12, 3.07, 1.4, 1.89); // AC unit T13-5
      C(M.steel, -185.82, 253.12, 937.12, 0.5, 1.6); // vent T13-5
      railingRing(-188.66, 252.72, 934.27, 26.68, 18.84, M.steel, M.steel); // roof railing T13
    }
    if (D >= 2) { // antenna farm + trim T13
      C(M.steel, -191.5, 254.38, 934.11, 0.35, 4.53); // whip antenna T13-0
      B(M.signalHousing, -191.5, 252.92, 934.11, 0.9, 0.9, 0.9); // antenna base T13-0
      C(M.steel, -189.39, 254.35, 937.64, 0.35, 4.46); // whip antenna T13-1
      B(M.signalHousing, -189.39, 252.92, 937.64, 0.9, 0.9, 0.9); // antenna base T13-1
      C(M.steel, -189.66, 256.83, 935.48, 0.35, 9.42); // whip antenna T13-2
      B(M.signalHousing, -189.66, 252.92, 935.48, 0.9, 0.9, 0.9); // antenna base T13-2
      C(M.steel, -192.35, 256.98, 934.28, 0.35, 9.71); // whip antenna T13-3
      B(M.signalHousing, -192.35, 252.92, 934.28, 0.9, 0.9, 0.9); // antenna base T13-3
      C(M.steel, -181.46, 257.95, 939.36, 0.35, 11.66); // whip antenna T13-4
      B(M.signalHousing, -181.46, 252.92, 939.36, 0.9, 0.9, 0.9); // antenna base T13-4
      B(M.marble, -188.66, 9.6, 947.22, 37.20, 0.35, 0.35); // belt course L0 T13
      B(M.marble, -188.66, 112.72, 945.46, 32.10, 0.35, 0.35); // belt course M0 T13
      B(M.marble, -188.66, 35.38, 947.22, 37.20, 0.35, 0.35); // belt course L1 T13
      B(M.marble, -188.66, 132.97, 945.46, 32.10, 0.35, 0.35); // belt course M1 T13
      B(M.marble, -188.66, 61.16, 947.22, 37.20, 0.35, 0.35); // belt course L2 T13
      B(M.marble, -188.66, 153.23, 945.46, 32.10, 0.35, 0.35); // belt course M2 T13
      B(M.marble, -188.66, 86.94, 947.22, 37.20, 0.35, 0.35); // belt course L3 T13
      B(M.marble, -188.66, 173.49, 945.46, 32.10, 0.35, 0.35); // belt course M3 T13
      S(M.holoBlue, -188.66, 257.62, 934.27, 7.64, 1.2, 0.6); // holo crown marker T13
    }
    if (D >= 3) { // skybridge stub + extra crown T13
      B(M.steel, -164.46, 78.78, 934.27, 12.0, 2.2, 3.0); // skybridge stub T13
      B(M.glassDark, -164.46, 78.78, 934.27, 12.2, 1.4, 3.2); // skybridge glazing T13
      B(M.neonGold, -164.46, 80.18, 934.27, 12.2, 0.22, 0.22); // skybridge tracer T13
      B(M.marbleDark, -188.66, 259.02, 934.27, 12.74, 0.6, 8.82); // crown step T13
      C(M.steel, -188.66, 260.32, 934.27, 8.66, 1.4); // crown drum T13
    }
  }

  // ===== HERO TOWER T14 at (-403.57,611.66) h=252.65 =====
  if (clearOf(-403.57, 611.66)) {
    K(-403.57, 597.92, 0, 35.85, 258.65, 35.47, { kind: 'herotower' });
    B(M.concrete, -403.57, 1.5, 611.66, 37.85, 3.0, 37.47, 0, true, { kind: 'podium' }); // podium slab T14
    B(M.marbleDark, -403.57, 4.6, 611.66, 33.85, 3.2, 33.47, 0, true); // podium upper T14
    B(M.glassDark, -403.57, 4.6, 611.66, 34.25, 2.0, 33.87); // lobby glazing band T14
    B(M.steel, -403.57, 6.35, 611.66, 34.85, 0.5, 34.47); // podium cornice T14
    B(M.sidewalk, -403.57, 3.15, 611.66, 35.85, 0.3, 35.47); // podium string course T14
    B(M.concrete, -403.57, 59.66, 611.66, 27.85, 106.11, 27.47, 0, true); // shaft lower T14
    B(M.glassDark, -403.57, 59.66, 611.66, 28.25, 65.79, 27.87); // curtain wall lower T14
    B(M.winCyan, -403.57, 78.76, 611.66, 28.35, 10.61, 27.97); // lit band L1 T14
    B(M.winGold, -403.57, 46.93, 611.66, 28.35, 8.49, 27.97); // lit band L2 T14
    B(M.steel, -403.57, 112.71, 611.66, 29.05, 0.9, 28.67); // setback cornice 1 T14
    B(M.concrete, -403.57, 154.39, 611.66, 23.95, 83.37, 23.62, 0, true); // shaft mid T14
    B(M.glassDark, -403.57, 154.39, 611.66, 24.35, 51.69, 24.02); // curtain wall mid T14
    B(M.winPink, -403.57, 167.73, 611.66, 24.45, 8.34, 24.12); // lit band M1 T14
    B(M.winCyan, -403.57, 142.72, 611.66, 24.45, 6.67, 24.12); // lit band M2 T14
    B(M.steel, -403.57, 196.08, 611.66, 25.15, 0.9, 24.82); // setback cornice 2 T14
    B(M.concrete, -403.57, 227.66, 611.66, 19.5, 63.16, 19.23, 0, true); // shaft upper T14
    B(M.glassDark, -403.57, 227.66, 611.66, 19.90, 37.9, 19.63); // curtain wall upper T14
    B(M.winGold, -403.57, 236.5, 611.66, 20.00, 7.58, 19.73); // crown lit band T14
    B(M.marble, -403.57, 259.24, 611.66, 21.10, 1.1, 20.83); // parapet cap T14
    B(M.steel, -417.89, 59.66, 597.52, 0.7, 106.11, 0.7); // corner fin T14
    B(M.steel, -415.94, 154.39, 599.45, 0.6, 83.37, 0.6); // corner fin mid T14
    B(M.steel, -417.89, 59.66, 625.79, 0.7, 106.11, 0.7); // corner fin T14
    B(M.steel, -415.94, 154.39, 623.87, 0.6, 83.37, 0.6); // corner fin mid T14
    B(M.steel, -389.25, 59.66, 597.52, 0.7, 106.11, 0.7); // corner fin T14
    B(M.steel, -391.19, 154.39, 599.45, 0.6, 83.37, 0.6); // corner fin mid T14
    B(M.steel, -389.25, 59.66, 625.79, 0.7, 106.11, 0.7); // corner fin T14
    B(M.steel, -391.19, 154.39, 623.87, 0.6, 83.37, 0.6); // corner fin mid T14
    glazingBars(-403.57, 59.66, 625.39, 27.85, 53.05, 'N', M.steel); // mullions lower N T14
    glazingBars(-403.57, 59.66, 597.92, 27.85, 53.05, 'S', M.steel); // mullions lower S T14
    glazingBars(-403.57, 154.39, 623.47, 23.95, 41.69, 'N', M.steel); // mullions mid N T14
    glazingBars(-403.57, 154.39, 599.85, 23.95, 41.69, 'S', M.steel); // mullions mid S T14
    glazingBars(-403.57, 227.66, 621.27, 19.5, 31.58, 'N', M.steel); // mullions upper N T14
    dentilCourse(-403.57, 112.11, 611.66, 29.05, 28.67, M.marbleDark); // dentils 1 T14
    dentilCourse(-403.57, 195.48, 611.66, 25.15, 24.82, M.marbleDark); // dentils 2 T14
    railingRing(-403.57, 112.71, 611.66, 25.95, 25.62, M.steel, M.steel); // setback railing T14
    B(M.steel, -403.57, 221.34, 622.17, 13.65, 3.4, 0.5); // signage frame T14
    B(M.neonPink, -403.57, 223.24, 622.17, 12.87, 0.28, 0.28); // signage tracer T14
    B(M.steel, -408.44, 221.34, 622.17, 0.3, 4.2, 0.3); // sign mast L T14
    B(M.steel, -398.69, 221.34, 622.17, 0.3, 4.2, 0.3); // sign mast R T14
    B(M.steel, -403.57, 262.44, 611.66, 7.8, 6.4, 7.69); // crown block T14
    B(M.neonPink, -403.57, 264.24, 611.66, 8.58, 0.3, 8.46); // crown tracer T14
    C(M.steel, -403.57, 268.74, 611.66, 1.2, 7.0); // beacon mast T14
    C(M.signalHousing, -403.57, 271.84, 611.66, 1.8, 1.2); // beacon housing T14
    beacon(-403.57, 273.04, 611.66, M.neonPink, 0.180); // beacon cap T14
    if (D >= 1) { // rooftop clutter pack T14
      B(M.armorDeck, -401.16, 260.44, 613.83, 3.05, 1.4, 1.56); // AC unit T14-0
      C(M.steel, -399.36, 260.24, 613.83, 0.5, 1.6); // vent T14-0
      B(M.armorDeck, -407.24, 260.44, 610.31, 3.07, 1.4, 1.64); // AC unit T14-1
      C(M.steel, -405.44, 260.24, 610.31, 0.5, 1.6); // vent T14-1
      B(M.armorDeck, -402.33, 260.44, 618.52, 1.82, 1.4, 2.43); // AC unit T14-2
      C(M.steel, -400.53, 260.24, 618.52, 0.5, 1.6); // vent T14-2
      B(M.armorDeck, -397.8, 260.44, 618.62, 3.38, 1.4, 2.55); // AC unit T14-3
      C(M.steel, -396.0, 260.24, 618.62, 0.5, 1.6); // vent T14-3
      B(M.armorDeck, -403.25, 260.44, 609.82, 2.88, 1.4, 1.82); // AC unit T14-4
      C(M.steel, -401.45, 260.24, 609.82, 0.5, 1.6); // vent T14-4
      B(M.armorDeck, -396.53, 260.44, 605.39, 3.33, 1.4, 2.6); // AC unit T14-5
      C(M.steel, -394.73, 260.24, 605.39, 0.5, 1.6); // vent T14-5
      railingRing(-403.57, 259.84, 611.66, 20.70, 20.43, M.steel, M.steel); // roof railing T14
    }
    if (D >= 2) { // antenna farm + trim T14
      C(M.steel, -409.11, 262.53, 609.16, 0.35, 6.58); // whip antenna T14-0
      B(M.signalHousing, -409.11, 260.04, 609.16, 0.9, 0.9, 0.9); // antenna base T14-0
      C(M.steel, -405.73, 264.25, 606.85, 0.35, 10.02); // whip antenna T14-1
      B(M.signalHousing, -405.73, 260.04, 606.85, 0.9, 0.9, 0.9); // antenna base T14-1
      C(M.steel, -398.89, 264.78, 613.34, 0.35, 11.07); // whip antenna T14-2
      B(M.signalHousing, -398.89, 260.04, 613.34, 0.9, 0.9, 0.9); // antenna base T14-2
      C(M.steel, -401.89, 261.81, 616.69, 0.35, 5.15); // whip antenna T14-3
      B(M.signalHousing, -401.89, 260.04, 616.69, 0.9, 0.9, 0.9); // antenna base T14-3
      C(M.steel, -406.35, 262.76, 611.23, 0.35, 7.05); // whip antenna T14-4
      B(M.signalHousing, -406.35, 260.04, 611.23, 0.9, 0.9, 0.9); // antenna base T14-4
      B(M.marble, -403.57, 9.6, 625.75, 28.65, 0.35, 0.35); // belt course L0 T14
      B(M.marble, -403.57, 115.71, 623.82, 24.75, 0.35, 0.35); // belt course M0 T14
      B(M.marble, -403.57, 36.13, 625.75, 28.65, 0.35, 0.35); // belt course L1 T14
      B(M.marble, -403.57, 136.55, 623.82, 24.75, 0.35, 0.35); // belt course M1 T14
      B(M.marble, -403.57, 62.66, 625.75, 28.65, 0.35, 0.35); // belt course L2 T14
      B(M.marble, -403.57, 157.39, 623.82, 24.75, 0.35, 0.35); // belt course M2 T14
      B(M.marble, -403.57, 89.18, 625.75, 28.65, 0.35, 0.35); // belt course L3 T14
      B(M.marble, -403.57, 178.24, 623.82, 24.75, 0.35, 0.35); // belt course M3 T14
      S(M.holoBlue, -403.57, 264.74, 611.66, 5.85, 1.2, 0.6); // holo crown marker T14
    }
    if (D >= 3) { // skybridge stub + extra crown T14
      B(M.steel, -383.64, 80.88, 611.66, 12.0, 2.2, 3.0); // skybridge stub T14
      B(M.glassDark, -383.64, 80.88, 611.66, 12.2, 1.4, 3.2); // skybridge glazing T14
      B(M.neonPink, -383.64, 82.28, 611.66, 12.2, 0.22, 0.22); // skybridge tracer T14
      B(M.marbleDark, -403.57, 266.14, 611.66, 9.75, 0.6, 9.62); // crown step T14
      C(M.steel, -403.57, 267.44, 611.66, 6.63, 1.4); // crown drum T14
    }
  }

  // ===== HERO TOWER T15 at (840.68,273.15) h=221.51 =====
  if (clearOf(840.68, 273.15)) {
    K(840.68, 257.36, 0, 39.75, 227.51, 39.57, { kind: 'herotower' });
    B(M.concrete, 840.68, 1.5, 273.15, 41.75, 3.0, 41.57, 0, true, { kind: 'podium' }); // podium slab T15
    B(M.marbleDark, 840.68, 4.6, 273.15, 37.75, 3.2, 37.57, 0, true); // podium upper T15
    B(M.glassDark, 840.68, 4.6, 273.15, 38.15, 2.0, 37.97); // lobby glazing band T15
    B(M.steel, 840.68, 6.35, 273.15, 38.75, 0.5, 38.57); // podium cornice T15
    B(M.sidewalk, 840.68, 3.15, 273.15, 39.75, 0.3, 39.57); // podium string course T15
    B(M.concrete, 840.68, 53.12, 273.15, 31.75, 93.03, 31.57, 0, true); // shaft lower T15
    B(M.glassDark, 840.68, 53.12, 273.15, 32.15, 57.68, 31.97); // curtain wall lower T15
    B(M.winCyan, 840.68, 69.87, 273.15, 32.25, 9.3, 32.07); // lit band L1 T15
    B(M.winGold, 840.68, 41.96, 273.15, 32.25, 7.44, 32.07); // lit band L2 T15
    B(M.steel, 840.68, 99.63, 273.15, 32.95, 0.9, 32.77); // setback cornice 1 T15
    B(M.concrete, 840.68, 136.18, 273.15, 27.3, 73.1, 27.15, 0, true); // shaft mid T15
    B(M.glassDark, 840.68, 136.18, 273.15, 27.70, 45.32, 27.55); // curtain wall mid T15
    B(M.winPink, 840.68, 147.88, 273.15, 27.80, 7.31, 27.65); // lit band M1 T15
    B(M.winCyan, 840.68, 125.95, 273.15, 27.80, 5.85, 27.65); // lit band M2 T15
    B(M.steel, 840.68, 172.73, 273.15, 28.50, 0.9, 28.35); // setback cornice 2 T15
    B(M.concrete, 840.68, 200.42, 273.15, 22.22, 55.38, 22.1, 0, true); // shaft upper T15
    B(M.glassDark, 840.68, 200.42, 273.15, 22.62, 33.23, 22.50); // curtain wall upper T15
    B(M.winGold, 840.68, 208.17, 273.15, 22.72, 6.65, 22.60); // crown lit band T15
    B(M.marble, 840.68, 228.11, 273.15, 23.82, 1.1, 23.70); // parapet cap T15
    B(M.steel, 824.4, 53.12, 256.96, 0.7, 93.03, 0.7); // corner fin T15
    B(M.steel, 826.63, 136.18, 259.17, 0.6, 73.1, 0.6); // corner fin mid T15
    B(M.steel, 824.4, 53.12, 289.33, 0.7, 93.03, 0.7); // corner fin T15
    B(M.steel, 826.63, 136.18, 287.12, 0.6, 73.1, 0.6); // corner fin mid T15
    B(M.steel, 856.95, 53.12, 256.96, 0.7, 93.03, 0.7); // corner fin T15
    B(M.steel, 854.73, 136.18, 259.17, 0.6, 73.1, 0.6); // corner fin mid T15
    B(M.steel, 856.95, 53.12, 289.33, 0.7, 93.03, 0.7); // corner fin T15
    B(M.steel, 854.73, 136.18, 287.12, 0.6, 73.1, 0.6); // corner fin mid T15
    glazingBars(840.68, 53.12, 288.94, 31.75, 46.52, 'N', M.steel); // mullions lower N T15
    glazingBars(840.68, 53.12, 257.36, 31.75, 46.52, 'S', M.steel); // mullions lower S T15
    glazingBars(840.68, 136.18, 286.72, 27.3, 36.55, 'N', M.steel); // mullions mid N T15
    glazingBars(840.68, 136.18, 259.57, 27.3, 36.55, 'S', M.steel); // mullions mid S T15
    glazingBars(840.68, 200.42, 284.20, 22.22, 27.69, 'N', M.steel); // mullions upper N T15
    dentilCourse(840.68, 99.03, 273.15, 32.95, 32.77, M.marbleDark); // dentils 1 T15
    dentilCourse(840.68, 172.13, 273.15, 28.50, 28.35, M.marbleDark); // dentils 2 T15
    railingRing(840.68, 99.63, 273.15, 29.30, 29.15, M.steel, M.steel); // setback railing T15
    B(M.steel, 840.68, 194.88, 285.10, 15.55, 3.4, 0.5); // signage frame T15
    B(M.neonGreen, 840.68, 196.78, 285.10, 14.67, 0.28, 0.28); // signage tracer T15
    B(M.steel, 835.12, 194.88, 285.10, 0.3, 4.2, 0.3); // sign mast L T15
    B(M.steel, 846.23, 194.88, 285.10, 0.3, 4.2, 0.3); // sign mast R T15
    B(M.steel, 840.68, 231.31, 273.15, 8.89, 6.4, 8.84); // crown block T15
    B(M.neonGreen, 840.68, 233.11, 273.15, 9.78, 0.3, 9.72); // crown tracer T15
    C(M.steel, 840.68, 237.61, 273.15, 1.2, 7.0); // beacon mast T15
    C(M.signalHousing, 840.68, 240.71, 273.15, 1.8, 1.2); // beacon housing T15
    beacon(840.68, 241.91, 273.15, M.neonGreen, 0.550); // beacon cap T15
    if (D >= 1) { // rooftop clutter pack T15
      B(M.armorDeck, 848.25, 229.31, 269.02, 3.05, 1.4, 2.06); // AC unit T15-0
      C(M.steel, 850.05, 229.11, 269.02, 0.5, 1.6); // vent T15-0
      B(M.armorDeck, 839.83, 229.31, 274.77, 2.72, 1.4, 2.02); // AC unit T15-1
      C(M.steel, 841.63, 229.11, 274.77, 0.5, 1.6); // vent T15-1
      B(M.armorDeck, 843.89, 229.31, 282.14, 1.81, 1.4, 1.64); // AC unit T15-2
      C(M.steel, 845.69, 229.11, 282.14, 0.5, 1.6); // vent T15-2
      B(M.armorDeck, 847.19, 229.31, 273.39, 2.96, 1.4, 2.31); // AC unit T15-3
      C(M.steel, 848.99, 229.11, 273.39, 0.5, 1.6); // vent T15-3
      B(M.armorDeck, 843.78, 229.31, 273.28, 2.9, 1.4, 2.18); // AC unit T15-4
      C(M.steel, 845.58, 229.11, 273.28, 0.5, 1.6); // vent T15-4
      B(M.armorDeck, 848.74, 229.31, 273.05, 2.42, 1.4, 1.89); // AC unit T15-5
      C(M.steel, 850.54, 229.11, 273.05, 0.5, 1.6); // vent T15-5
      railingRing(840.68, 228.71, 273.15, 23.42, 23.30, M.steel, M.steel); // roof railing T15
    }
    if (D >= 2) { // antenna farm + trim T15
      C(M.steel, 835.28, 232.19, 275.27, 0.35, 8.15); // whip antenna T15-0
      B(M.signalHousing, 835.28, 228.91, 275.27, 0.9, 0.9, 0.9); // antenna base T15-0
      C(M.steel, 839.45, 230.45, 271.46, 0.35, 4.68); // whip antenna T15-1
      B(M.signalHousing, 839.45, 228.91, 271.46, 0.9, 0.9, 0.9); // antenna base T15-1
      C(M.steel, 846.71, 232.57, 275.63, 0.35, 8.92); // whip antenna T15-2
      B(M.signalHousing, 846.71, 228.91, 275.63, 0.9, 0.9, 0.9); // antenna base T15-2
      C(M.steel, 843.24, 233.98, 270.57, 0.35, 11.74); // whip antenna T15-3
      B(M.signalHousing, 843.24, 228.91, 270.57, 0.9, 0.9, 0.9); // antenna base T15-3
      C(M.steel, 840.59, 232.85, 277.42, 0.35, 9.47); // whip antenna T15-4
      B(M.signalHousing, 840.59, 228.91, 277.42, 0.9, 0.9, 0.9); // antenna base T15-4
      B(M.marble, 840.68, 9.6, 289.29, 32.55, 0.35, 0.35); // belt course L0 T15
      B(M.marble, 840.68, 102.63, 287.07, 28.10, 0.35, 0.35); // belt course M0 T15
      B(M.marble, 840.68, 32.86, 289.29, 32.55, 0.35, 0.35); // belt course L1 T15
      B(M.marble, 840.68, 120.91, 287.07, 28.10, 0.35, 0.35); // belt course M1 T15
      B(M.marble, 840.68, 56.12, 289.29, 32.55, 0.35, 0.35); // belt course L2 T15
      B(M.marble, 840.68, 139.18, 287.07, 28.10, 0.35, 0.35); // belt course M2 T15
      B(M.marble, 840.68, 79.37, 289.29, 32.55, 0.35, 0.35); // belt course L3 T15
      B(M.marble, 840.68, 157.45, 287.07, 28.10, 0.35, 0.35); // belt course M3 T15
      S(M.holoBlue, 840.68, 233.61, 273.15, 6.67, 1.2, 0.6); // holo crown marker T15
    }
    if (D >= 3) { // skybridge stub + extra crown T15
      B(M.steel, 862.55, 71.72, 273.15, 12.0, 2.2, 3.0); // skybridge stub T15
      B(M.glassDark, 862.55, 71.72, 273.15, 12.2, 1.4, 3.2); // skybridge glazing T15
      B(M.neonGreen, 862.55, 73.12, 273.15, 12.2, 0.22, 0.22); // skybridge tracer T15
      B(M.marbleDark, 840.68, 235.01, 273.15, 11.11, 0.6, 11.05); // crown step T15
      C(M.steel, 840.68, 236.31, 273.15, 7.55, 1.4); // crown drum T15
    }
  }

  // ===== INTER-TOWER SKYBRIDGES (D>=2) =====
  if (D >= 2) {
    B(M.steel, 343.12, 118.72, 889.55, 213.42, 2.4, 3.2); // skybridge span T4-T5
    B(M.glassDark, 343.12, 118.72, 889.55, 213.42, 1.5, 3.4); // span glazing T4-T5
    B(M.winCyan, 343.12, 120.22, 889.55, 213.42, 0.22, 0.22); // span tracer T4-T5
  }

  // ===== BLIMPS WITH GONDOLAS + TETHER LINES =====
  { // blimp B0 at (492.96,142.41) alt 215.48
    const _bx = 492.96, _by = 215.48, _bz = 142.41;
    S(M.marbleDark, _bx, _by, _bz, 33.16, 10.61, 10.61); // envelope B0
    S(M.glassDark, _bx + 13.93, _by, _bz, 5.97, 8.62, 8.62); // nose cap B0
    B(M.steel, _bx - 1.66, _by - 7.3, _bz, 9.95, 2.0, 3.0); // gondola B0
    B(M.glassDark, _bx - 1.66, _by - 7.3, _bz, 10.61, 1.0, 3.2); // gondola glazing B0
    B(M.neonCyan, _bx - 1.66, _by - 8.7, _bz, 8.62, 0.24, 0.24); // gondola tracer B0
    B(M.steel, _bx - 11.61, _by + 3.32, _bz, 0.5, 6.0, 0.5); // tail fin top B0
    B(M.steel, _bx - 11.61, _by, _bz + 5.31, 4.0, 0.5, 3.4); // tail fin side B0
    B(M.steel, _bx - 11.61, _by, _bz - 5.31, 4.0, 0.5, 3.4); // tail fin side2 B0
    B(M.steel, _bx + 2.0, _by - 7.3, _bz + 1.2, 0.3, 2.4, 0.3); // strut L B0
    B(M.steel, _bx + 2.0, _by - 7.3, _bz - 1.2, 0.3, 2.4, 0.3); // strut R B0
    B(M.steel, _bx - 4.0, _by - 7.3, _bz + 1.2, 0.3, 2.4, 0.3); // strut L2 B0
    B(M.steel, _bx - 4.0, _by - 7.3, _bz - 1.2, 0.3, 2.4, 0.3); // strut R2 B0
    B(M.steel, _bx, 107.74, _bz, 0.28, 215.48, 0.28); // tether line B0
    B(M.concrete, _bx, 0.8, _bz, 4.0, 1.6, 4.0, 0, true); // tether winch house B0
    C(M.steel, _bx, 2.4, _bz, 2.2, 1.6); // winch drum B0
    beacon(_bx + 16.58, _by, _bz, M.neonCyan, 0.000); // nose beacon B0
    beacon(_bx - 16.58, _by + 2.0, _bz, M.neonPink, 0.200); // tail beacon B0
    S(M.neonCyan, _bx, _by - 9.95, _bz, 2.2, 0.8, 0.8); // belly light B0
    if (D >= 2) { // blimp detail rigging B0
      B(M.steel, _bx, _by + 9.95, _bz, 23.21, 0.3, 0.3); // spine rail B0
      C(M.steel, _bx + -9.95, _by + 9.28, _bz, 0.24, 2.2); // rail post B0-0
      C(M.steel, _bx + -3.32, _by + 9.28, _bz, 0.24, 2.2); // rail post B0-1
      C(M.steel, _bx + 3.32, _by + 9.28, _bz, 0.24, 2.2); // rail post B0-2
      C(M.steel, _bx + 9.95, _by + 9.28, _bz, 0.24, 2.2); // rail post B0-3
      B(M.holoBlue, _bx, _by - 7.3, _bz + 2.2, 7.96, 2.6, 0.24); // side banner B0
      B(M.holoPink, _bx, _by - 7.3, _bz - 2.2, 7.96, 2.6, 0.24); // side banner2 B0
    }
    _blimps.push([_bx, _by, _bz]);
  }
  { // blimp B1 at (-541.82,-250.58) alt 218.2
    const _bx = -541.82, _by = 218.2, _bz = -250.58;
    S(M.marbleDark, _bx, _by, _bz, 37.25, 11.92, 11.92); // envelope B1
    S(M.glassDark, _bx + 15.64, _by, _bz, 6.71, 9.69, 9.69); // nose cap B1
    B(M.steel, _bx - 1.86, _by - 8.2, _bz, 11.17, 2.0, 3.0); // gondola B1
    B(M.glassDark, _bx - 1.86, _by - 8.2, _bz, 11.92, 1.0, 3.2); // gondola glazing B1
    B(M.neonGold, _bx - 1.86, _by - 9.6, _bz, 9.69, 0.24, 0.24); // gondola tracer B1
    B(M.steel, _bx - 13.04, _by + 3.73, _bz, 0.5, 6.0, 0.5); // tail fin top B1
    B(M.steel, _bx - 13.04, _by, _bz + 5.96, 4.0, 0.5, 3.4); // tail fin side B1
    B(M.steel, _bx - 13.04, _by, _bz - 5.96, 4.0, 0.5, 3.4); // tail fin side2 B1
    B(M.steel, _bx + 2.0, _by - 8.2, _bz + 1.2, 0.3, 2.4, 0.3); // strut L B1
    B(M.steel, _bx + 2.0, _by - 8.2, _bz - 1.2, 0.3, 2.4, 0.3); // strut R B1
    B(M.steel, _bx - 4.0, _by - 8.2, _bz + 1.2, 0.3, 2.4, 0.3); // strut L2 B1
    B(M.steel, _bx - 4.0, _by - 8.2, _bz - 1.2, 0.3, 2.4, 0.3); // strut R2 B1
    B(M.steel, _bx, 109.1, _bz, 0.28, 218.2, 0.28); // tether line B1
    B(M.concrete, _bx, 0.8, _bz, 4.0, 1.6, 4.0, 0, true); // tether winch house B1
    C(M.steel, _bx, 2.4, _bz, 2.2, 1.6); // winch drum B1
    beacon(_bx + 18.62, _by, _bz, M.neonGold, 0.230); // nose beacon B1
    beacon(_bx - 18.62, _by + 2.0, _bz, M.neonPink, 0.510); // tail beacon B1
    S(M.neonGold, _bx, _by - 11.17, _bz, 2.2, 0.8, 0.8); // belly light B1
    if (D >= 2) { // blimp detail rigging B1
      B(M.steel, _bx, _by + 11.17, _bz, 26.07, 0.3, 0.3); // spine rail B1
      C(M.steel, _bx + -11.17, _by + 10.43, _bz, 0.24, 2.2); // rail post B1-0
      C(M.steel, _bx + -3.72, _by + 10.43, _bz, 0.24, 2.2); // rail post B1-1
      C(M.steel, _bx + 3.73, _by + 10.43, _bz, 0.24, 2.2); // rail post B1-2
      C(M.steel, _bx + 11.18, _by + 10.43, _bz, 0.24, 2.2); // rail post B1-3
      B(M.holoBlue, _bx, _by - 8.2, _bz + 2.2, 8.94, 2.6, 0.24); // side banner B1
      B(M.holoPink, _bx, _by - 8.2, _bz - 2.2, 8.94, 2.6, 0.24); // side banner2 B1
    }
    _blimps.push([_bx, _by, _bz]);
  }
  { // blimp B2 at (660.21,-646.13) alt 252.06
    const _bx = 660.21, _by = 252.06, _bz = -646.13;
    S(M.marbleDark, _bx, _by, _bz, 28.46, 9.11, 9.11); // envelope B2
    S(M.glassDark, _bx + 11.95, _by, _bz, 5.12, 7.4, 7.4); // nose cap B2
    B(M.steel, _bx - 1.42, _by - 6.26, _bz, 8.54, 2.0, 3.0); // gondola B2
    B(M.glassDark, _bx - 1.42, _by - 6.26, _bz, 9.11, 1.0, 3.2); // gondola glazing B2
    B(M.neonPink, _bx - 1.42, _by - 7.66, _bz, 7.4, 0.24, 0.24); // gondola tracer B2
    B(M.steel, _bx - 9.96, _by + 2.85, _bz, 0.5, 6.0, 0.5); // tail fin top B2
    B(M.steel, _bx - 9.96, _by, _bz + 4.55, 4.0, 0.5, 3.4); // tail fin side B2
    B(M.steel, _bx - 9.96, _by, _bz - 4.55, 4.0, 0.5, 3.4); // tail fin side2 B2
    B(M.steel, _bx + 2.0, _by - 6.26, _bz + 1.2, 0.3, 2.4, 0.3); // strut L B2
    B(M.steel, _bx + 2.0, _by - 6.26, _bz - 1.2, 0.3, 2.4, 0.3); // strut R B2
    B(M.steel, _bx - 4.0, _by - 6.26, _bz + 1.2, 0.3, 2.4, 0.3); // strut L2 B2
    B(M.steel, _bx - 4.0, _by - 6.26, _bz - 1.2, 0.3, 2.4, 0.3); // strut R2 B2
    B(M.steel, _bx, 126.03, _bz, 0.28, 252.06, 0.28); // tether line B2
    B(M.concrete, _bx, 0.8, _bz, 4.0, 1.6, 4.0, 0, true); // tether winch house B2
    C(M.steel, _bx, 2.4, _bz, 2.2, 1.6); // winch drum B2
    beacon(_bx + 14.23, _by, _bz, M.neonPink, 0.460); // nose beacon B2
    beacon(_bx - 14.23, _by + 2.0, _bz, M.neonPink, 0.820); // tail beacon B2
    S(M.neonPink, _bx, _by - 8.54, _bz, 2.2, 0.8, 0.8); // belly light B2
    if (D >= 2) { // blimp detail rigging B2
      B(M.steel, _bx, _by + 8.54, _bz, 19.92, 0.3, 0.3); // spine rail B2
      C(M.steel, _bx + -8.54, _by + 7.97, _bz, 0.24, 2.2); // rail post B2-0
      C(M.steel, _bx + -2.85, _by + 7.97, _bz, 0.24, 2.2); // rail post B2-1
      C(M.steel, _bx + 2.85, _by + 7.97, _bz, 0.24, 2.2); // rail post B2-2
      C(M.steel, _bx + 8.54, _by + 7.97, _bz, 0.24, 2.2); // rail post B2-3
      B(M.holoBlue, _bx, _by - 6.26, _bz + 2.2, 6.83, 2.6, 0.24); // side banner B2
      B(M.holoPink, _bx, _by - 6.26, _bz - 2.2, 6.83, 2.6, 0.24); // side banner2 B2
    }
    _blimps.push([_bx, _by, _bz]);
  }
  { // blimp B3 at (709.73,624.37) alt 225.57
    const _bx = 709.73, _by = 225.57, _bz = 624.37;
    S(M.marbleDark, _bx, _by, _bz, 30.53, 9.77, 9.77); // envelope B3
    S(M.glassDark, _bx + 12.82, _by, _bz, 5.5, 7.94, 7.94); // nose cap B3
    B(M.steel, _bx - 1.53, _by - 6.72, _bz, 9.16, 2.0, 3.0); // gondola B3
    B(M.glassDark, _bx - 1.53, _by - 6.72, _bz, 9.77, 1.0, 3.2); // gondola glazing B3
    B(M.neonGreen, _bx - 1.53, _by - 8.12, _bz, 7.94, 0.24, 0.24); // gondola tracer B3
    B(M.steel, _bx - 10.69, _by + 3.05, _bz, 0.5, 6.0, 0.5); // tail fin top B3
    B(M.steel, _bx - 10.69, _by, _bz + 4.88, 4.0, 0.5, 3.4); // tail fin side B3
    B(M.steel, _bx - 10.69, _by, _bz - 4.88, 4.0, 0.5, 3.4); // tail fin side2 B3
    B(M.steel, _bx + 2.0, _by - 6.72, _bz + 1.2, 0.3, 2.4, 0.3); // strut L B3
    B(M.steel, _bx + 2.0, _by - 6.72, _bz - 1.2, 0.3, 2.4, 0.3); // strut R B3
    B(M.steel, _bx - 4.0, _by - 6.72, _bz + 1.2, 0.3, 2.4, 0.3); // strut L2 B3
    B(M.steel, _bx - 4.0, _by - 6.72, _bz - 1.2, 0.3, 2.4, 0.3); // strut R2 B3
    B(M.steel, _bx, 112.78, _bz, 0.28, 225.57, 0.28); // tether line B3
    B(M.concrete, _bx, 0.8, _bz, 4.0, 1.6, 4.0, 0, true); // tether winch house B3
    C(M.steel, _bx, 2.4, _bz, 2.2, 1.6); // winch drum B3
    beacon(_bx + 15.27, _by, _bz, M.neonGreen, 0.690); // nose beacon B3
    beacon(_bx - 15.27, _by + 2.0, _bz, M.neonPink, 0.130); // tail beacon B3
    S(M.neonGreen, _bx, _by - 9.16, _bz, 2.2, 0.8, 0.8); // belly light B3
    if (D >= 2) { // blimp detail rigging B3
      B(M.steel, _bx, _by + 9.16, _bz, 21.37, 0.3, 0.3); // spine rail B3
      C(M.steel, _bx + -9.16, _by + 8.55, _bz, 0.24, 2.2); // rail post B3-0
      C(M.steel, _bx + -3.05, _by + 8.55, _bz, 0.24, 2.2); // rail post B3-1
      C(M.steel, _bx + 3.05, _by + 8.55, _bz, 0.24, 2.2); // rail post B3-2
      C(M.steel, _bx + 9.16, _by + 8.55, _bz, 0.24, 2.2); // rail post B3-3
      B(M.holoBlue, _bx, _by - 6.72, _bz + 2.2, 7.33, 2.6, 0.24); // side banner B3
      B(M.holoPink, _bx, _by - 6.72, _bz - 2.2, 7.33, 2.6, 0.24); // side banner2 B3
    }
    _blimps.push([_bx, _by, _bz]);
  }
  { // blimp B4 at (-649.64,-634.97) alt 189.06
    const _bx = -649.64, _by = 189.06, _bz = -634.97;
    S(M.marbleDark, _bx, _by, _bz, 26.45, 8.46, 8.46); // envelope B4
    S(M.glassDark, _bx + 11.11, _by, _bz, 4.76, 6.88, 6.88); // nose cap B4
    B(M.steel, _bx - 1.32, _by - 5.82, _bz, 7.93, 2.0, 3.0); // gondola B4
    B(M.glassDark, _bx - 1.32, _by - 5.82, _bz, 8.46, 1.0, 3.2); // gondola glazing B4
    B(M.neonOrange, _bx - 1.32, _by - 7.22, _bz, 6.88, 0.24, 0.24); // gondola tracer B4
    B(M.steel, _bx - 9.26, _by + 2.65, _bz, 0.5, 6.0, 0.5); // tail fin top B4
    B(M.steel, _bx - 9.26, _by, _bz + 4.23, 4.0, 0.5, 3.4); // tail fin side B4
    B(M.steel, _bx - 9.26, _by, _bz - 4.23, 4.0, 0.5, 3.4); // tail fin side2 B4
    B(M.steel, _bx + 2.0, _by - 5.82, _bz + 1.2, 0.3, 2.4, 0.3); // strut L B4
    B(M.steel, _bx + 2.0, _by - 5.82, _bz - 1.2, 0.3, 2.4, 0.3); // strut R B4
    B(M.steel, _bx - 4.0, _by - 5.82, _bz + 1.2, 0.3, 2.4, 0.3); // strut L2 B4
    B(M.steel, _bx - 4.0, _by - 5.82, _bz - 1.2, 0.3, 2.4, 0.3); // strut R2 B4
    B(M.steel, _bx, 94.53, _bz, 0.28, 189.06, 0.28); // tether line B4
    B(M.concrete, _bx, 0.8, _bz, 4.0, 1.6, 4.0, 0, true); // tether winch house B4
    C(M.steel, _bx, 2.4, _bz, 2.2, 1.6); // winch drum B4
    beacon(_bx + 13.22, _by, _bz, M.neonOrange, 0.920); // nose beacon B4
    beacon(_bx - 13.22, _by + 2.0, _bz, M.neonPink, 0.440); // tail beacon B4
    S(M.neonOrange, _bx, _by - 7.93, _bz, 2.2, 0.8, 0.8); // belly light B4
    if (D >= 2) { // blimp detail rigging B4
      B(M.steel, _bx, _by + 7.93, _bz, 18.51, 0.3, 0.3); // spine rail B4
      C(M.steel, _bx + -7.93, _by + 7.41, _bz, 0.24, 2.2); // rail post B4-0
      C(M.steel, _bx + -2.64, _by + 7.41, _bz, 0.24, 2.2); // rail post B4-1
      C(M.steel, _bx + 2.65, _by + 7.41, _bz, 0.24, 2.2); // rail post B4-2
      C(M.steel, _bx + 7.93, _by + 7.41, _bz, 0.24, 2.2); // rail post B4-3
      B(M.holoBlue, _bx, _by - 5.82, _bz + 2.2, 6.35, 2.6, 0.24); // side banner B4
      B(M.holoPink, _bx, _by - 5.82, _bz - 2.2, 6.35, 2.6, 0.24); // side banner2 B4
    }
    _blimps.push([_bx, _by, _bz]);
  }
  { // blimp B5 at (-447.35,187.55) alt 209.95
    const _bx = -447.35, _by = 209.95, _bz = 187.55;
    S(M.marbleDark, _bx, _by, _bz, 30.03, 9.61, 9.61); // envelope B5
    S(M.glassDark, _bx + 12.61, _by, _bz, 5.41, 7.81, 7.81); // nose cap B5
    B(M.steel, _bx - 1.5, _by - 6.61, _bz, 9.01, 2.0, 3.0); // gondola B5
    B(M.glassDark, _bx - 1.5, _by - 6.61, _bz, 9.61, 1.0, 3.2); // gondola glazing B5
    B(M.neonPurple, _bx - 1.5, _by - 8.01, _bz, 7.81, 0.24, 0.24); // gondola tracer B5
    B(M.steel, _bx - 10.51, _by + 3.0, _bz, 0.5, 6.0, 0.5); // tail fin top B5
    B(M.steel, _bx - 10.51, _by, _bz + 4.8, 4.0, 0.5, 3.4); // tail fin side B5
    B(M.steel, _bx - 10.51, _by, _bz - 4.8, 4.0, 0.5, 3.4); // tail fin side2 B5
    B(M.steel, _bx + 2.0, _by - 6.61, _bz + 1.2, 0.3, 2.4, 0.3); // strut L B5
    B(M.steel, _bx + 2.0, _by - 6.61, _bz - 1.2, 0.3, 2.4, 0.3); // strut R B5
    B(M.steel, _bx - 4.0, _by - 6.61, _bz + 1.2, 0.3, 2.4, 0.3); // strut L2 B5
    B(M.steel, _bx - 4.0, _by - 6.61, _bz - 1.2, 0.3, 2.4, 0.3); // strut R2 B5
    B(M.steel, _bx, 104.97, _bz, 0.28, 209.95, 0.28); // tether line B5
    B(M.concrete, _bx, 0.8, _bz, 4.0, 1.6, 4.0, 0, true); // tether winch house B5
    C(M.steel, _bx, 2.4, _bz, 2.2, 1.6); // winch drum B5
    beacon(_bx + 15.02, _by, _bz, M.neonPurple, 0.150); // nose beacon B5
    beacon(_bx - 15.02, _by + 2.0, _bz, M.neonPink, 0.750); // tail beacon B5
    S(M.neonPurple, _bx, _by - 9.01, _bz, 2.2, 0.8, 0.8); // belly light B5
    if (D >= 2) { // blimp detail rigging B5
      B(M.steel, _bx, _by + 9.01, _bz, 21.02, 0.3, 0.3); // spine rail B5
      C(M.steel, _bx + -9.01, _by + 8.41, _bz, 0.24, 2.2); // rail post B5-0
      C(M.steel, _bx + -3.0, _by + 8.41, _bz, 0.24, 2.2); // rail post B5-1
      C(M.steel, _bx + 3.0, _by + 8.41, _bz, 0.24, 2.2); // rail post B5-2
      C(M.steel, _bx + 9.01, _by + 8.41, _bz, 0.24, 2.2); // rail post B5-3
      B(M.holoBlue, _bx, _by - 6.61, _bz + 2.2, 7.21, 2.6, 0.24); // side banner B5
      B(M.holoPink, _bx, _by - 6.61, _bz - 2.2, 7.21, 2.6, 0.24); // side banner2 B5
    }
    _blimps.push([_bx, _by, _bz]);
  }
  { // blimp B6 at (253.74,197.97) alt 208.92
    const _bx = 253.74, _by = 208.92, _bz = 197.97;
    S(M.marbleDark, _bx, _by, _bz, 37.65, 12.05, 12.05); // envelope B6
    S(M.glassDark, _bx + 15.81, _by, _bz, 6.78, 9.79, 9.79); // nose cap B6
    B(M.steel, _bx - 1.88, _by - 8.28, _bz, 11.29, 2.0, 3.0); // gondola B6
    B(M.glassDark, _bx - 1.88, _by - 8.28, _bz, 12.05, 1.0, 3.2); // gondola glazing B6
    B(M.neonCyan, _bx - 1.88, _by - 9.68, _bz, 9.79, 0.24, 0.24); // gondola tracer B6
    B(M.steel, _bx - 13.18, _by + 3.77, _bz, 0.5, 6.0, 0.5); // tail fin top B6
    B(M.steel, _bx - 13.18, _by, _bz + 6.02, 4.0, 0.5, 3.4); // tail fin side B6
    B(M.steel, _bx - 13.18, _by, _bz - 6.02, 4.0, 0.5, 3.4); // tail fin side2 B6
    B(M.steel, _bx + 2.0, _by - 8.28, _bz + 1.2, 0.3, 2.4, 0.3); // strut L B6
    B(M.steel, _bx + 2.0, _by - 8.28, _bz - 1.2, 0.3, 2.4, 0.3); // strut R B6
    B(M.steel, _bx - 4.0, _by - 8.28, _bz + 1.2, 0.3, 2.4, 0.3); // strut L2 B6
    B(M.steel, _bx - 4.0, _by - 8.28, _bz - 1.2, 0.3, 2.4, 0.3); // strut R2 B6
    B(M.steel, _bx, 104.46, _bz, 0.28, 208.92, 0.28); // tether line B6
    B(M.concrete, _bx, 0.8, _bz, 4.0, 1.6, 4.0, 0, true); // tether winch house B6
    C(M.steel, _bx, 2.4, _bz, 2.2, 1.6); // winch drum B6
    beacon(_bx + 18.82, _by, _bz, M.neonCyan, 0.380); // nose beacon B6
    beacon(_bx - 18.82, _by + 2.0, _bz, M.neonPink, 0.060); // tail beacon B6
    S(M.neonCyan, _bx, _by - 11.29, _bz, 2.2, 0.8, 0.8); // belly light B6
    if (D >= 2) { // blimp detail rigging B6
      B(M.steel, _bx, _by + 11.29, _bz, 26.35, 0.3, 0.3); // spine rail B6
      C(M.steel, _bx + -11.29, _by + 10.54, _bz, 0.24, 2.2); // rail post B6-0
      C(M.steel, _bx + -3.76, _by + 10.54, _bz, 0.24, 2.2); // rail post B6-1
      C(M.steel, _bx + 3.77, _by + 10.54, _bz, 0.24, 2.2); // rail post B6-2
      C(M.steel, _bx + 11.29, _by + 10.54, _bz, 0.24, 2.2); // rail post B6-3
      B(M.holoBlue, _bx, _by - 8.28, _bz + 2.2, 9.04, 2.6, 0.24); // side banner B6
      B(M.holoPink, _bx, _by - 8.28, _bz - 2.2, 9.04, 2.6, 0.24); // side banner2 B6
    }
    _blimps.push([_bx, _by, _bz]);
  }
  { // blimp B7 at (623.38,486.11) alt 200.83
    const _bx = 623.38, _by = 200.83, _bz = 486.11;
    S(M.marbleDark, _bx, _by, _bz, 39.14, 12.52, 12.52); // envelope B7
    S(M.glassDark, _bx + 16.44, _by, _bz, 7.05, 10.18, 10.18); // nose cap B7
    B(M.steel, _bx - 1.96, _by - 8.61, _bz, 11.74, 2.0, 3.0); // gondola B7
    B(M.glassDark, _bx - 1.96, _by - 8.61, _bz, 12.52, 1.0, 3.2); // gondola glazing B7
    B(M.neonGold, _bx - 1.96, _by - 10.01, _bz, 10.18, 0.24, 0.24); // gondola tracer B7
    B(M.steel, _bx - 13.7, _by + 3.91, _bz, 0.5, 6.0, 0.5); // tail fin top B7
    B(M.steel, _bx - 13.7, _by, _bz + 6.26, 4.0, 0.5, 3.4); // tail fin side B7
    B(M.steel, _bx - 13.7, _by, _bz - 6.26, 4.0, 0.5, 3.4); // tail fin side2 B7
    B(M.steel, _bx + 2.0, _by - 8.61, _bz + 1.2, 0.3, 2.4, 0.3); // strut L B7
    B(M.steel, _bx + 2.0, _by - 8.61, _bz - 1.2, 0.3, 2.4, 0.3); // strut R B7
    B(M.steel, _bx - 4.0, _by - 8.61, _bz + 1.2, 0.3, 2.4, 0.3); // strut L2 B7
    B(M.steel, _bx - 4.0, _by - 8.61, _bz - 1.2, 0.3, 2.4, 0.3); // strut R2 B7
    B(M.steel, _bx, 100.42, _bz, 0.28, 200.83, 0.28); // tether line B7
    B(M.concrete, _bx, 0.8, _bz, 4.0, 1.6, 4.0, 0, true); // tether winch house B7
    C(M.steel, _bx, 2.4, _bz, 2.2, 1.6); // winch drum B7
    beacon(_bx + 19.57, _by, _bz, M.neonGold, 0.610); // nose beacon B7
    beacon(_bx - 19.57, _by + 2.0, _bz, M.neonPink, 0.370); // tail beacon B7
    S(M.neonGold, _bx, _by - 11.74, _bz, 2.2, 0.8, 0.8); // belly light B7
    if (D >= 2) { // blimp detail rigging B7
      B(M.steel, _bx, _by + 11.74, _bz, 27.4, 0.3, 0.3); // spine rail B7
      C(M.steel, _bx + -11.74, _by + 10.96, _bz, 0.24, 2.2); // rail post B7-0
      C(M.steel, _bx + -3.91, _by + 10.96, _bz, 0.24, 2.2); // rail post B7-1
      C(M.steel, _bx + 3.91, _by + 10.96, _bz, 0.24, 2.2); // rail post B7-2
      C(M.steel, _bx + 11.74, _by + 10.96, _bz, 0.24, 2.2); // rail post B7-3
      B(M.holoBlue, _bx, _by - 8.61, _bz + 2.2, 9.39, 2.6, 0.24); // side banner B7
      B(M.holoPink, _bx, _by - 8.61, _bz - 2.2, 9.39, 2.6, 0.24); // side banner2 B7
    }
    _blimps.push([_bx, _by, _bz]);
  }

  // ===== ORBITAL-RING SEGMENTS (high arc, D>=1, full dress D>=3) =====
  if (D >= 1) {
    B(M.armorDeck, -700.0, 320.0, -860.0, 46.0, 3.0, 10.0); // ring deck R0
    B(M.steel, -700.0, 322.6, -860.0, 46.0, 0.6, 0.6); // truss top R0
    B(M.steel, -700.0, 317.8, -860.0, 46.0, 0.6, 0.6); // truss bottom R0
    B(M.steel, -715.0, 320.2, -860.0, 0.5, 5.4, 0.5); // truss upright R0-0
    B(M.steel, -715.0, 320.2, -855.3, 0.4, 4.6, 0.4); // truss back R0-0
    B(M.steel, -705.0, 320.2, -860.0, 0.5, 5.4, 0.5); // truss upright R0-1
    B(M.steel, -705.0, 320.2, -855.3, 0.4, 4.6, 0.4); // truss back R0-1
    B(M.steel, -695.0, 320.2, -860.0, 0.5, 5.4, 0.5); // truss upright R0-2
    B(M.steel, -695.0, 320.2, -855.3, 0.4, 4.6, 0.4); // truss back R0-2
    B(M.steel, -685.0, 320.2, -860.0, 0.5, 5.4, 0.5); // truss upright R0-3
    B(M.steel, -685.0, 320.2, -855.3, 0.4, 4.6, 0.4); // truss back R0-3
    B(M.blastPad, -700.0, 320.4, -860.0, 44.0, 0.5, 8.0); // deck plate R0
    B(M.holoBlue, -700.0, 324.4, -860.0, 20.0, 3.2, 0.4); // ring panel R0
    B(M.neonCyan, -700.0, 326.2, -860.0, 20.0, 0.26, 0.26); // panel tracer R0
    B(M.signalHousing, -712.0, 322.0, -860.0, 2.0, 2.0, 2.0); // drive box L R0
    B(M.signalHousing, -688.0, 322.0, -860.0, 2.0, 2.0, 2.0); // drive box R R0
    beacon(-700.0, 327.6, -860.0, M.neonCyan, 0.000); // ring beacon R0
    if (D >= 3) { // ring heavy dress R0
      B(M.steel, -700.0, 298.0, -860.0, 1.6, 40.0, 1.6); // drop pylon R0
      B(M.concrete, -700.0, 278.0, -860.0, 6.0, 2.0, 6.0); // pylon collar R0
      B(M.holoPink, -692.0, 324.4, -860.0, 10.0, 2.4, 0.4); // aux panel R0
      B(M.neonOrange, -692.0, 325.8, -860.0, 10.0, 0.22, 0.22); // aux tracer R0
      S(M.lampGlow, -722.0, 321.0, -856.0, 0.9, 0.9, 0.9); // deck lamp R0
      S(M.lampGlow, -678.0, 321.0, -856.0, 0.9, 0.9, 0.9); // deck lamp2 R0
    }
    B(M.armorDeck, -648.15, 325.15, -866.67, 46.0, 3.0, 10.0); // ring deck R1
    B(M.steel, -648.15, 327.75, -866.67, 46.0, 0.6, 0.6); // truss top R1
    B(M.steel, -648.15, 322.95, -866.67, 46.0, 0.6, 0.6); // truss bottom R1
    B(M.steel, -663.15, 325.34999999999997, -866.67, 0.5, 5.4, 0.5); // truss upright R1-0
    B(M.steel, -663.15, 325.34999999999997, -861.9699999999999, 0.4, 4.6, 0.4); // truss back R1-0
    B(M.steel, -653.15, 325.34999999999997, -866.67, 0.5, 5.4, 0.5); // truss upright R1-1
    B(M.steel, -653.15, 325.34999999999997, -861.9699999999999, 0.4, 4.6, 0.4); // truss back R1-1
    B(M.steel, -643.15, 325.34999999999997, -866.67, 0.5, 5.4, 0.5); // truss upright R1-2
    B(M.steel, -643.15, 325.34999999999997, -861.9699999999999, 0.4, 4.6, 0.4); // truss back R1-2
    B(M.steel, -633.15, 325.34999999999997, -866.67, 0.5, 5.4, 0.5); // truss upright R1-3
    B(M.steel, -633.15, 325.34999999999997, -861.9699999999999, 0.4, 4.6, 0.4); // truss back R1-3
    B(M.blastPad, -648.15, 325.54999999999995, -866.67, 44.0, 0.5, 8.0); // deck plate R1
    B(M.holoBlue, -648.15, 329.54999999999995, -866.67, 20.0, 3.2, 0.4); // ring panel R1
    B(M.neonPurple, -648.15, 331.34999999999997, -866.67, 20.0, 0.26, 0.26); // panel tracer R1
    B(M.signalHousing, -660.15, 327.15, -866.67, 2.0, 2.0, 2.0); // drive box L R1
    B(M.signalHousing, -636.15, 327.15, -866.67, 2.0, 2.0, 2.0); // drive box R R1
    beacon(-648.15, 332.75, -866.67, M.neonPurple, 0.130); // ring beacon R1
    if (D >= 3) { // ring heavy dress R1
      B(M.steel, -648.15, 303.15, -866.67, 1.6, 40.0, 1.6); // drop pylon R1
      B(M.concrete, -648.15, 283.15, -866.67, 6.0, 2.0, 6.0); // pylon collar R1
      B(M.holoPink, -640.15, 329.54999999999995, -866.67, 10.0, 2.4, 0.4); // aux panel R1
      B(M.neonOrange, -640.15, 330.95, -866.67, 10.0, 0.22, 0.22); // aux tracer R1
      S(M.lampGlow, -670.15, 326.15, -862.67, 0.9, 0.9, 0.9); // deck lamp R1
      S(M.lampGlow, -626.15, 326.15, -862.67, 0.9, 0.9, 0.9); // deck lamp2 R1
    }
    B(M.armorDeck, -596.3, 327.88, -873.33, 46.0, 3.0, 10.0); // ring deck R2
    B(M.steel, -596.3, 330.48, -873.33, 46.0, 0.6, 0.6); // truss top R2
    B(M.steel, -596.3, 325.68, -873.33, 46.0, 0.6, 0.6); // truss bottom R2
    B(M.steel, -611.3, 328.08, -873.33, 0.5, 5.4, 0.5); // truss upright R2-0
    B(M.steel, -611.3, 328.08, -868.63, 0.4, 4.6, 0.4); // truss back R2-0
    B(M.steel, -601.3, 328.08, -873.33, 0.5, 5.4, 0.5); // truss upright R2-1
    B(M.steel, -601.3, 328.08, -868.63, 0.4, 4.6, 0.4); // truss back R2-1
    B(M.steel, -591.3, 328.08, -873.33, 0.5, 5.4, 0.5); // truss upright R2-2
    B(M.steel, -591.3, 328.08, -868.63, 0.4, 4.6, 0.4); // truss back R2-2
    B(M.steel, -581.3, 328.08, -873.33, 0.5, 5.4, 0.5); // truss upright R2-3
    B(M.steel, -581.3, 328.08, -868.63, 0.4, 4.6, 0.4); // truss back R2-3
    B(M.blastPad, -596.3, 328.28, -873.33, 44.0, 0.5, 8.0); // deck plate R2
    B(M.holoBlue, -596.3, 332.28, -873.33, 20.0, 3.2, 0.4); // ring panel R2
    B(M.neonGold, -596.3, 334.08, -873.33, 20.0, 0.26, 0.26); // panel tracer R2
    B(M.signalHousing, -608.3, 329.88, -873.33, 2.0, 2.0, 2.0); // drive box L R2
    B(M.signalHousing, -584.3, 329.88, -873.33, 2.0, 2.0, 2.0); // drive box R R2
    beacon(-596.3, 335.48, -873.33, M.neonGold, 0.260); // ring beacon R2
    if (D >= 3) { // ring heavy dress R2
      B(M.steel, -596.3, 305.88, -873.33, 1.6, 40.0, 1.6); // drop pylon R2
      B(M.concrete, -596.3, 285.88, -873.33, 6.0, 2.0, 6.0); // pylon collar R2
      B(M.holoPink, -588.3, 332.28, -873.33, 10.0, 2.4, 0.4); // aux panel R2
      B(M.neonOrange, -588.3, 333.68, -873.33, 10.0, 0.22, 0.22); // aux tracer R2
      S(M.lampGlow, -618.3, 328.88, -869.33, 0.9, 0.9, 0.9); // deck lamp R2
      S(M.lampGlow, -574.3, 328.88, -869.33, 0.9, 0.9, 0.9); // deck lamp2 R2
    }
    B(M.armorDeck, -544.44, 326.91, -880.0, 46.0, 3.0, 10.0); // ring deck R3
    B(M.steel, -544.44, 329.51000000000005, -880.0, 46.0, 0.6, 0.6); // truss top R3
    B(M.steel, -544.44, 324.71000000000004, -880.0, 46.0, 0.6, 0.6); // truss bottom R3
    B(M.steel, -559.44, 327.11, -880.0, 0.5, 5.4, 0.5); // truss upright R3-0
    B(M.steel, -559.44, 327.11, -875.3, 0.4, 4.6, 0.4); // truss back R3-0
    B(M.steel, -549.44, 327.11, -880.0, 0.5, 5.4, 0.5); // truss upright R3-1
    B(M.steel, -549.44, 327.11, -875.3, 0.4, 4.6, 0.4); // truss back R3-1
    B(M.steel, -539.44, 327.11, -880.0, 0.5, 5.4, 0.5); // truss upright R3-2
    B(M.steel, -539.44, 327.11, -875.3, 0.4, 4.6, 0.4); // truss back R3-2
    B(M.steel, -529.44, 327.11, -880.0, 0.5, 5.4, 0.5); // truss upright R3-3
    B(M.steel, -529.44, 327.11, -875.3, 0.4, 4.6, 0.4); // truss back R3-3
    B(M.blastPad, -544.44, 327.31, -880.0, 44.0, 0.5, 8.0); // deck plate R3
    B(M.holoBlue, -544.44, 331.31, -880.0, 20.0, 3.2, 0.4); // ring panel R3
    B(M.neonCyan, -544.44, 333.11, -880.0, 20.0, 0.26, 0.26); // panel tracer R3
    B(M.signalHousing, -556.44, 328.91, -880.0, 2.0, 2.0, 2.0); // drive box L R3
    B(M.signalHousing, -532.44, 328.91, -880.0, 2.0, 2.0, 2.0); // drive box R R3
    beacon(-544.44, 334.51000000000005, -880.0, M.neonCyan, 0.390); // ring beacon R3
    if (D >= 3) { // ring heavy dress R3
      B(M.steel, -544.44, 304.91, -880.0, 1.6, 40.0, 1.6); // drop pylon R3
      B(M.concrete, -544.44, 284.91, -880.0, 6.0, 2.0, 6.0); // pylon collar R3
      B(M.holoPink, -536.44, 331.31, -880.0, 10.0, 2.4, 0.4); // aux panel R3
      B(M.neonOrange, -536.44, 332.71000000000004, -880.0, 10.0, 0.22, 0.22); // aux tracer R3
      S(M.lampGlow, -566.44, 327.91, -876.0, 0.9, 0.9, 0.9); // deck lamp R3
      S(M.lampGlow, -522.44, 327.91, -876.0, 0.9, 0.9, 0.9); // deck lamp2 R3
    }
    B(M.armorDeck, -492.59, 322.68, -886.67, 46.0, 3.0, 10.0); // ring deck R4
    B(M.steel, -492.59, 325.28000000000003, -886.67, 46.0, 0.6, 0.6); // truss top R4
    B(M.steel, -492.59, 320.48, -886.67, 46.0, 0.6, 0.6); // truss bottom R4
    B(M.steel, -507.59, 322.88, -886.67, 0.5, 5.4, 0.5); // truss upright R4-0
    B(M.steel, -507.59, 322.88, -881.9699999999999, 0.4, 4.6, 0.4); // truss back R4-0
    B(M.steel, -497.59, 322.88, -886.67, 0.5, 5.4, 0.5); // truss upright R4-1
    B(M.steel, -497.59, 322.88, -881.9699999999999, 0.4, 4.6, 0.4); // truss back R4-1
    B(M.steel, -487.59, 322.88, -886.67, 0.5, 5.4, 0.5); // truss upright R4-2
    B(M.steel, -487.59, 322.88, -881.9699999999999, 0.4, 4.6, 0.4); // truss back R4-2
    B(M.steel, -477.59, 322.88, -886.67, 0.5, 5.4, 0.5); // truss upright R4-3
    B(M.steel, -477.59, 322.88, -881.9699999999999, 0.4, 4.6, 0.4); // truss back R4-3
    B(M.blastPad, -492.59, 323.08, -886.67, 44.0, 0.5, 8.0); // deck plate R4
    B(M.holoBlue, -492.59, 327.08, -886.67, 20.0, 3.2, 0.4); // ring panel R4
    B(M.neonPurple, -492.59, 328.88, -886.67, 20.0, 0.26, 0.26); // panel tracer R4
    B(M.signalHousing, -504.59, 324.68, -886.67, 2.0, 2.0, 2.0); // drive box L R4
    B(M.signalHousing, -480.59, 324.68, -886.67, 2.0, 2.0, 2.0); // drive box R R4
    beacon(-492.59, 330.28000000000003, -886.67, M.neonPurple, 0.520); // ring beacon R4
    if (D >= 3) { // ring heavy dress R4
      B(M.steel, -492.59, 300.68, -886.67, 1.6, 40.0, 1.6); // drop pylon R4
      B(M.concrete, -492.59, 280.68, -886.67, 6.0, 2.0, 6.0); // pylon collar R4
      B(M.holoPink, -484.59, 327.08, -886.67, 10.0, 2.4, 0.4); // aux panel R4
      B(M.neonOrange, -484.59, 328.48, -886.67, 10.0, 0.22, 0.22); // aux tracer R4
      S(M.lampGlow, -514.5899999999999, 323.68, -882.67, 0.9, 0.9, 0.9); // deck lamp R4
      S(M.lampGlow, -470.59, 323.68, -882.67, 0.9, 0.9, 0.9); // deck lamp2 R4
    }
    B(M.armorDeck, -440.74, 317.19, -893.33, 46.0, 3.0, 10.0); // ring deck R5
    B(M.steel, -440.74, 319.79, -893.33, 46.0, 0.6, 0.6); // truss top R5
    B(M.steel, -440.74, 314.99, -893.33, 46.0, 0.6, 0.6); // truss bottom R5
    B(M.steel, -455.74, 317.39, -893.33, 0.5, 5.4, 0.5); // truss upright R5-0
    B(M.steel, -455.74, 317.39, -888.63, 0.4, 4.6, 0.4); // truss back R5-0
    B(M.steel, -445.74, 317.39, -893.33, 0.5, 5.4, 0.5); // truss upright R5-1
    B(M.steel, -445.74, 317.39, -888.63, 0.4, 4.6, 0.4); // truss back R5-1
    B(M.steel, -435.74, 317.39, -893.33, 0.5, 5.4, 0.5); // truss upright R5-2
    B(M.steel, -435.74, 317.39, -888.63, 0.4, 4.6, 0.4); // truss back R5-2
    B(M.steel, -425.74, 317.39, -893.33, 0.5, 5.4, 0.5); // truss upright R5-3
    B(M.steel, -425.74, 317.39, -888.63, 0.4, 4.6, 0.4); // truss back R5-3
    B(M.blastPad, -440.74, 317.59, -893.33, 44.0, 0.5, 8.0); // deck plate R5
    B(M.holoBlue, -440.74, 321.59, -893.33, 20.0, 3.2, 0.4); // ring panel R5
    B(M.neonGold, -440.74, 323.39, -893.33, 20.0, 0.26, 0.26); // panel tracer R5
    B(M.signalHousing, -452.74, 319.19, -893.33, 2.0, 2.0, 2.0); // drive box L R5
    B(M.signalHousing, -428.74, 319.19, -893.33, 2.0, 2.0, 2.0); // drive box R R5
    beacon(-440.74, 324.79, -893.33, M.neonGold, 0.650); // ring beacon R5
    if (D >= 3) { // ring heavy dress R5
      B(M.steel, -440.74, 295.19, -893.33, 1.6, 40.0, 1.6); // drop pylon R5
      B(M.concrete, -440.74, 275.19, -893.33, 6.0, 2.0, 6.0); // pylon collar R5
      B(M.holoPink, -432.74, 321.59, -893.33, 10.0, 2.4, 0.4); // aux panel R5
      B(M.neonOrange, -432.74, 322.99, -893.33, 10.0, 0.22, 0.22); // aux tracer R5
      S(M.lampGlow, -462.74, 318.19, -889.33, 0.9, 0.9, 0.9); // deck lamp R5
      S(M.lampGlow, -418.74, 318.19, -889.33, 0.9, 0.9, 0.9); // deck lamp2 R5
    }
    B(M.armorDeck, -388.89, 313.03, -900.0, 46.0, 3.0, 10.0); // ring deck R6
    B(M.steel, -388.89, 315.63, -900.0, 46.0, 0.6, 0.6); // truss top R6
    B(M.steel, -388.89, 310.83, -900.0, 46.0, 0.6, 0.6); // truss bottom R6
    B(M.steel, -403.89, 313.22999999999996, -900.0, 0.5, 5.4, 0.5); // truss upright R6-0
    B(M.steel, -403.89, 313.22999999999996, -895.3, 0.4, 4.6, 0.4); // truss back R6-0
    B(M.steel, -393.89, 313.22999999999996, -900.0, 0.5, 5.4, 0.5); // truss upright R6-1
    B(M.steel, -393.89, 313.22999999999996, -895.3, 0.4, 4.6, 0.4); // truss back R6-1
    B(M.steel, -383.89, 313.22999999999996, -900.0, 0.5, 5.4, 0.5); // truss upright R6-2
    B(M.steel, -383.89, 313.22999999999996, -895.3, 0.4, 4.6, 0.4); // truss back R6-2
    B(M.steel, -373.89, 313.22999999999996, -900.0, 0.5, 5.4, 0.5); // truss upright R6-3
    B(M.steel, -373.89, 313.22999999999996, -895.3, 0.4, 4.6, 0.4); // truss back R6-3
    B(M.blastPad, -388.89, 313.42999999999995, -900.0, 44.0, 0.5, 8.0); // deck plate R6
    B(M.holoBlue, -388.89, 317.42999999999995, -900.0, 20.0, 3.2, 0.4); // ring panel R6
    B(M.neonCyan, -388.89, 319.22999999999996, -900.0, 20.0, 0.26, 0.26); // panel tracer R6
    B(M.signalHousing, -400.89, 315.03, -900.0, 2.0, 2.0, 2.0); // drive box L R6
    B(M.signalHousing, -376.89, 315.03, -900.0, 2.0, 2.0, 2.0); // drive box R R6
    beacon(-388.89, 320.63, -900.0, M.neonCyan, 0.780); // ring beacon R6
    if (D >= 3) { // ring heavy dress R6
      B(M.steel, -388.89, 291.03, -900.0, 1.6, 40.0, 1.6); // drop pylon R6
      B(M.concrete, -388.89, 271.03, -900.0, 6.0, 2.0, 6.0); // pylon collar R6
      B(M.holoPink, -380.89, 317.42999999999995, -900.0, 10.0, 2.4, 0.4); // aux panel R6
      B(M.neonOrange, -380.89, 318.83, -900.0, 10.0, 0.22, 0.22); // aux tracer R6
      S(M.lampGlow, -410.89, 314.03, -896.0, 0.9, 0.9, 0.9); // deck lamp R6
      S(M.lampGlow, -366.89, 314.03, -896.0, 0.9, 0.9, 0.9); // deck lamp2 R6
    }
    B(M.armorDeck, -337.04, 312.14, -906.67, 46.0, 3.0, 10.0); // ring deck R7
    B(M.steel, -337.04, 314.74, -906.67, 46.0, 0.6, 0.6); // truss top R7
    B(M.steel, -337.04, 309.94, -906.67, 46.0, 0.6, 0.6); // truss bottom R7
    B(M.steel, -352.04, 312.34, -906.67, 0.5, 5.4, 0.5); // truss upright R7-0
    B(M.steel, -352.04, 312.34, -901.9699999999999, 0.4, 4.6, 0.4); // truss back R7-0
    B(M.steel, -342.04, 312.34, -906.67, 0.5, 5.4, 0.5); // truss upright R7-1
    B(M.steel, -342.04, 312.34, -901.9699999999999, 0.4, 4.6, 0.4); // truss back R7-1
    B(M.steel, -332.04, 312.34, -906.67, 0.5, 5.4, 0.5); // truss upright R7-2
    B(M.steel, -332.04, 312.34, -901.9699999999999, 0.4, 4.6, 0.4); // truss back R7-2
    B(M.steel, -322.04, 312.34, -906.67, 0.5, 5.4, 0.5); // truss upright R7-3
    B(M.steel, -322.04, 312.34, -901.9699999999999, 0.4, 4.6, 0.4); // truss back R7-3
    B(M.blastPad, -337.04, 312.53999999999996, -906.67, 44.0, 0.5, 8.0); // deck plate R7
    B(M.holoBlue, -337.04, 316.53999999999996, -906.67, 20.0, 3.2, 0.4); // ring panel R7
    B(M.neonPurple, -337.04, 318.34, -906.67, 20.0, 0.26, 0.26); // panel tracer R7
    B(M.signalHousing, -349.04, 314.14, -906.67, 2.0, 2.0, 2.0); // drive box L R7
    B(M.signalHousing, -325.04, 314.14, -906.67, 2.0, 2.0, 2.0); // drive box R R7
    beacon(-337.04, 319.74, -906.67, M.neonPurple, 0.910); // ring beacon R7
    if (D >= 3) { // ring heavy dress R7
      B(M.steel, -337.04, 290.14, -906.67, 1.6, 40.0, 1.6); // drop pylon R7
      B(M.concrete, -337.04, 270.14, -906.67, 6.0, 2.0, 6.0); // pylon collar R7
      B(M.holoPink, -329.04, 316.53999999999996, -906.67, 10.0, 2.4, 0.4); // aux panel R7
      B(M.neonOrange, -329.04, 317.94, -906.67, 10.0, 0.22, 0.22); // aux tracer R7
      S(M.lampGlow, -359.04, 313.14, -902.67, 0.9, 0.9, 0.9); // deck lamp R7
      S(M.lampGlow, -315.04, 313.14, -902.67, 0.9, 0.9, 0.9); // deck lamp2 R7
    }
    B(M.armorDeck, -285.19, 314.95, -913.33, 46.0, 3.0, 10.0); // ring deck R8
    B(M.steel, -285.19, 317.55, -913.33, 46.0, 0.6, 0.6); // truss top R8
    B(M.steel, -285.19, 312.75, -913.33, 46.0, 0.6, 0.6); // truss bottom R8
    B(M.steel, -300.19, 315.15, -913.33, 0.5, 5.4, 0.5); // truss upright R8-0
    B(M.steel, -300.19, 315.15, -908.63, 0.4, 4.6, 0.4); // truss back R8-0
    B(M.steel, -290.19, 315.15, -913.33, 0.5, 5.4, 0.5); // truss upright R8-1
    B(M.steel, -290.19, 315.15, -908.63, 0.4, 4.6, 0.4); // truss back R8-1
    B(M.steel, -280.19, 315.15, -913.33, 0.5, 5.4, 0.5); // truss upright R8-2
    B(M.steel, -280.19, 315.15, -908.63, 0.4, 4.6, 0.4); // truss back R8-2
    B(M.steel, -270.19, 315.15, -913.33, 0.5, 5.4, 0.5); // truss upright R8-3
    B(M.steel, -270.19, 315.15, -908.63, 0.4, 4.6, 0.4); // truss back R8-3
    B(M.blastPad, -285.19, 315.34999999999997, -913.33, 44.0, 0.5, 8.0); // deck plate R8
    B(M.holoBlue, -285.19, 319.34999999999997, -913.33, 20.0, 3.2, 0.4); // ring panel R8
    B(M.neonGold, -285.19, 321.15, -913.33, 20.0, 0.26, 0.26); // panel tracer R8
    B(M.signalHousing, -297.19, 316.95, -913.33, 2.0, 2.0, 2.0); // drive box L R8
    B(M.signalHousing, -273.19, 316.95, -913.33, 2.0, 2.0, 2.0); // drive box R R8
    beacon(-285.19, 322.55, -913.33, M.neonGold, 0.040); // ring beacon R8
    if (D >= 3) { // ring heavy dress R8
      B(M.steel, -285.19, 292.95, -913.33, 1.6, 40.0, 1.6); // drop pylon R8
      B(M.concrete, -285.19, 272.95, -913.33, 6.0, 2.0, 6.0); // pylon collar R8
      B(M.holoPink, -277.19, 319.34999999999997, -913.33, 10.0, 2.4, 0.4); // aux panel R8
      B(M.neonOrange, -277.19, 320.75, -913.33, 10.0, 0.22, 0.22); // aux tracer R8
      S(M.lampGlow, -307.19, 315.95, -909.33, 0.9, 0.9, 0.9); // deck lamp R8
      S(M.lampGlow, -263.19, 315.95, -909.33, 0.9, 0.9, 0.9); // deck lamp2 R8
    }
    B(M.armorDeck, -233.33, 320.13, -920.0, 46.0, 3.0, 10.0); // ring deck R9
    B(M.steel, -233.33, 322.73, -920.0, 46.0, 0.6, 0.6); // truss top R9
    B(M.steel, -233.33, 317.93, -920.0, 46.0, 0.6, 0.6); // truss bottom R9
    B(M.steel, -248.33, 320.33, -920.0, 0.5, 5.4, 0.5); // truss upright R9-0
    B(M.steel, -248.33, 320.33, -915.3, 0.4, 4.6, 0.4); // truss back R9-0
    B(M.steel, -238.33, 320.33, -920.0, 0.5, 5.4, 0.5); // truss upright R9-1
    B(M.steel, -238.33, 320.33, -915.3, 0.4, 4.6, 0.4); // truss back R9-1
    B(M.steel, -228.33, 320.33, -920.0, 0.5, 5.4, 0.5); // truss upright R9-2
    B(M.steel, -228.33, 320.33, -915.3, 0.4, 4.6, 0.4); // truss back R9-2
    B(M.steel, -218.33, 320.33, -920.0, 0.5, 5.4, 0.5); // truss upright R9-3
    B(M.steel, -218.33, 320.33, -915.3, 0.4, 4.6, 0.4); // truss back R9-3
    B(M.blastPad, -233.33, 320.53, -920.0, 44.0, 0.5, 8.0); // deck plate R9
    B(M.holoBlue, -233.33, 324.53, -920.0, 20.0, 3.2, 0.4); // ring panel R9
    B(M.neonCyan, -233.33, 326.33, -920.0, 20.0, 0.26, 0.26); // panel tracer R9
    B(M.signalHousing, -245.33, 322.13, -920.0, 2.0, 2.0, 2.0); // drive box L R9
    B(M.signalHousing, -221.33, 322.13, -920.0, 2.0, 2.0, 2.0); // drive box R R9
    beacon(-233.33, 327.73, -920.0, M.neonCyan, 0.170); // ring beacon R9
    if (D >= 3) { // ring heavy dress R9
      B(M.steel, -233.33, 298.13, -920.0, 1.6, 40.0, 1.6); // drop pylon R9
      B(M.concrete, -233.33, 278.13, -920.0, 6.0, 2.0, 6.0); // pylon collar R9
      B(M.holoPink, -225.33, 324.53, -920.0, 10.0, 2.4, 0.4); // aux panel R9
      B(M.neonOrange, -225.33, 325.93, -920.0, 10.0, 0.22, 0.22); // aux tracer R9
      S(M.lampGlow, -255.33, 321.13, -916.0, 0.9, 0.9, 0.9); // deck lamp R9
      S(M.lampGlow, -211.33, 321.13, -916.0, 0.9, 0.9, 0.9); // deck lamp2 R9
    }
    B(M.armorDeck, -181.48, 325.26, -926.67, 46.0, 3.0, 10.0); // ring deck R10
    B(M.steel, -181.48, 327.86, -926.67, 46.0, 0.6, 0.6); // truss top R10
    B(M.steel, -181.48, 323.06, -926.67, 46.0, 0.6, 0.6); // truss bottom R10
    B(M.steel, -196.48, 325.46, -926.67, 0.5, 5.4, 0.5); // truss upright R10-0
    B(M.steel, -196.48, 325.46, -921.9699999999999, 0.4, 4.6, 0.4); // truss back R10-0
    B(M.steel, -186.48, 325.46, -926.67, 0.5, 5.4, 0.5); // truss upright R10-1
    B(M.steel, -186.48, 325.46, -921.9699999999999, 0.4, 4.6, 0.4); // truss back R10-1
    B(M.steel, -176.48, 325.46, -926.67, 0.5, 5.4, 0.5); // truss upright R10-2
    B(M.steel, -176.48, 325.46, -921.9699999999999, 0.4, 4.6, 0.4); // truss back R10-2
    B(M.steel, -166.48, 325.46, -926.67, 0.5, 5.4, 0.5); // truss upright R10-3
    B(M.steel, -166.48, 325.46, -921.9699999999999, 0.4, 4.6, 0.4); // truss back R10-3
    B(M.blastPad, -181.48, 325.65999999999997, -926.67, 44.0, 0.5, 8.0); // deck plate R10
    B(M.holoBlue, -181.48, 329.65999999999997, -926.67, 20.0, 3.2, 0.4); // ring panel R10
    B(M.neonPurple, -181.48, 331.46, -926.67, 20.0, 0.26, 0.26); // panel tracer R10
    B(M.signalHousing, -193.48, 327.26, -926.67, 2.0, 2.0, 2.0); // drive box L R10
    B(M.signalHousing, -169.48, 327.26, -926.67, 2.0, 2.0, 2.0); // drive box R R10
    beacon(-181.48, 332.86, -926.67, M.neonPurple, 0.300); // ring beacon R10
    if (D >= 3) { // ring heavy dress R10
      B(M.steel, -181.48, 303.26, -926.67, 1.6, 40.0, 1.6); // drop pylon R10
      B(M.concrete, -181.48, 283.26, -926.67, 6.0, 2.0, 6.0); // pylon collar R10
      B(M.holoPink, -173.48, 329.65999999999997, -926.67, 10.0, 2.4, 0.4); // aux panel R10
      B(M.neonOrange, -173.48, 331.06, -926.67, 10.0, 0.22, 0.22); // aux tracer R10
      S(M.lampGlow, -203.48, 326.26, -922.67, 0.9, 0.9, 0.9); // deck lamp R10
      S(M.lampGlow, -159.48, 326.26, -922.67, 0.9, 0.9, 0.9); // deck lamp2 R10
    }
    B(M.armorDeck, -129.63, 327.91, -933.33, 46.0, 3.0, 10.0); // ring deck R11
    B(M.steel, -129.63, 330.51000000000005, -933.33, 46.0, 0.6, 0.6); // truss top R11
    B(M.steel, -129.63, 325.71000000000004, -933.33, 46.0, 0.6, 0.6); // truss bottom R11
    B(M.steel, -144.63, 328.11, -933.33, 0.5, 5.4, 0.5); // truss upright R11-0
    B(M.steel, -144.63, 328.11, -928.63, 0.4, 4.6, 0.4); // truss back R11-0
    B(M.steel, -134.63, 328.11, -933.33, 0.5, 5.4, 0.5); // truss upright R11-1
    B(M.steel, -134.63, 328.11, -928.63, 0.4, 4.6, 0.4); // truss back R11-1
    B(M.steel, -124.63, 328.11, -933.33, 0.5, 5.4, 0.5); // truss upright R11-2
    B(M.steel, -124.63, 328.11, -928.63, 0.4, 4.6, 0.4); // truss back R11-2
    B(M.steel, -114.63, 328.11, -933.33, 0.5, 5.4, 0.5); // truss upright R11-3
    B(M.steel, -114.63, 328.11, -928.63, 0.4, 4.6, 0.4); // truss back R11-3
    B(M.blastPad, -129.63, 328.31, -933.33, 44.0, 0.5, 8.0); // deck plate R11
    B(M.holoBlue, -129.63, 332.31, -933.33, 20.0, 3.2, 0.4); // ring panel R11
    B(M.neonGold, -129.63, 334.11, -933.33, 20.0, 0.26, 0.26); // panel tracer R11
    B(M.signalHousing, -141.63, 329.91, -933.33, 2.0, 2.0, 2.0); // drive box L R11
    B(M.signalHousing, -117.63, 329.91, -933.33, 2.0, 2.0, 2.0); // drive box R R11
    beacon(-129.63, 335.51000000000005, -933.33, M.neonGold, 0.430); // ring beacon R11
    if (D >= 3) { // ring heavy dress R11
      B(M.steel, -129.63, 305.91, -933.33, 1.6, 40.0, 1.6); // drop pylon R11
      B(M.concrete, -129.63, 285.91, -933.33, 6.0, 2.0, 6.0); // pylon collar R11
      B(M.holoPink, -121.63, 332.31, -933.33, 10.0, 2.4, 0.4); // aux panel R11
      B(M.neonOrange, -121.63, 333.71000000000004, -933.33, 10.0, 0.22, 0.22); // aux tracer R11
      S(M.lampGlow, -151.63, 328.91, -929.33, 0.9, 0.9, 0.9); // deck lamp R11
      S(M.lampGlow, -107.63, 328.91, -929.33, 0.9, 0.9, 0.9); // deck lamp2 R11
    }
    B(M.armorDeck, -77.78, 326.84, -940.0, 46.0, 3.0, 10.0); // ring deck R12
    B(M.steel, -77.78, 329.44, -940.0, 46.0, 0.6, 0.6); // truss top R12
    B(M.steel, -77.78, 324.64, -940.0, 46.0, 0.6, 0.6); // truss bottom R12
    B(M.steel, -92.78, 327.03999999999996, -940.0, 0.5, 5.4, 0.5); // truss upright R12-0
    B(M.steel, -92.78, 327.03999999999996, -935.3, 0.4, 4.6, 0.4); // truss back R12-0
    B(M.steel, -82.78, 327.03999999999996, -940.0, 0.5, 5.4, 0.5); // truss upright R12-1
    B(M.steel, -82.78, 327.03999999999996, -935.3, 0.4, 4.6, 0.4); // truss back R12-1
    B(M.steel, -72.78, 327.03999999999996, -940.0, 0.5, 5.4, 0.5); // truss upright R12-2
    B(M.steel, -72.78, 327.03999999999996, -935.3, 0.4, 4.6, 0.4); // truss back R12-2
    B(M.steel, -62.78, 327.03999999999996, -940.0, 0.5, 5.4, 0.5); // truss upright R12-3
    B(M.steel, -62.78, 327.03999999999996, -935.3, 0.4, 4.6, 0.4); // truss back R12-3
    B(M.blastPad, -77.78, 327.23999999999995, -940.0, 44.0, 0.5, 8.0); // deck plate R12
    B(M.holoBlue, -77.78, 331.23999999999995, -940.0, 20.0, 3.2, 0.4); // ring panel R12
    B(M.neonCyan, -77.78, 333.03999999999996, -940.0, 20.0, 0.26, 0.26); // panel tracer R12
    B(M.signalHousing, -89.78, 328.84, -940.0, 2.0, 2.0, 2.0); // drive box L R12
    B(M.signalHousing, -65.78, 328.84, -940.0, 2.0, 2.0, 2.0); // drive box R R12
    beacon(-77.78, 334.44, -940.0, M.neonCyan, 0.560); // ring beacon R12
    if (D >= 3) { // ring heavy dress R12
      B(M.steel, -77.78, 304.84, -940.0, 1.6, 40.0, 1.6); // drop pylon R12
      B(M.concrete, -77.78, 284.84, -940.0, 6.0, 2.0, 6.0); // pylon collar R12
      B(M.holoPink, -69.78, 331.23999999999995, -940.0, 10.0, 2.4, 0.4); // aux panel R12
      B(M.neonOrange, -69.78, 332.64, -940.0, 10.0, 0.22, 0.22); // aux tracer R12
      S(M.lampGlow, -99.78, 327.84, -936.0, 0.9, 0.9, 0.9); // deck lamp R12
      S(M.lampGlow, -55.78, 327.84, -936.0, 0.9, 0.9, 0.9); // deck lamp2 R12
    }
    B(M.armorDeck, -25.93, 322.55, -946.67, 46.0, 3.0, 10.0); // ring deck R13
    B(M.steel, -25.93, 325.15000000000003, -946.67, 46.0, 0.6, 0.6); // truss top R13
    B(M.steel, -25.93, 320.35, -946.67, 46.0, 0.6, 0.6); // truss bottom R13
    B(M.steel, -40.93, 322.75, -946.67, 0.5, 5.4, 0.5); // truss upright R13-0
    B(M.steel, -40.93, 322.75, -941.9699999999999, 0.4, 4.6, 0.4); // truss back R13-0
    B(M.steel, -30.93, 322.75, -946.67, 0.5, 5.4, 0.5); // truss upright R13-1
    B(M.steel, -30.93, 322.75, -941.9699999999999, 0.4, 4.6, 0.4); // truss back R13-1
    B(M.steel, -20.93, 322.75, -946.67, 0.5, 5.4, 0.5); // truss upright R13-2
    B(M.steel, -20.93, 322.75, -941.9699999999999, 0.4, 4.6, 0.4); // truss back R13-2
    B(M.steel, -10.93, 322.75, -946.67, 0.5, 5.4, 0.5); // truss upright R13-3
    B(M.steel, -10.93, 322.75, -941.9699999999999, 0.4, 4.6, 0.4); // truss back R13-3
    B(M.blastPad, -25.93, 322.95, -946.67, 44.0, 0.5, 8.0); // deck plate R13
    B(M.holoBlue, -25.93, 326.95, -946.67, 20.0, 3.2, 0.4); // ring panel R13
    B(M.neonPurple, -25.93, 328.75, -946.67, 20.0, 0.26, 0.26); // panel tracer R13
    B(M.signalHousing, -37.93, 324.55, -946.67, 2.0, 2.0, 2.0); // drive box L R13
    B(M.signalHousing, -13.93, 324.55, -946.67, 2.0, 2.0, 2.0); // drive box R R13
    beacon(-25.93, 330.15000000000003, -946.67, M.neonPurple, 0.690); // ring beacon R13
    if (D >= 3) { // ring heavy dress R13
      B(M.steel, -25.93, 300.55, -946.67, 1.6, 40.0, 1.6); // drop pylon R13
      B(M.concrete, -25.93, 280.55, -946.67, 6.0, 2.0, 6.0); // pylon collar R13
      B(M.holoPink, -17.93, 326.95, -946.67, 10.0, 2.4, 0.4); // aux panel R13
      B(M.neonOrange, -17.93, 328.35, -946.67, 10.0, 0.22, 0.22); // aux tracer R13
      S(M.lampGlow, -47.93, 323.55, -942.67, 0.9, 0.9, 0.9); // deck lamp R13
      S(M.lampGlow, -3.9299999999999997, 323.55, -942.67, 0.9, 0.9, 0.9); // deck lamp2 R13
    }
    B(M.armorDeck, 25.93, 317.07, -946.67, 46.0, 3.0, 10.0); // ring deck R14
    B(M.steel, 25.93, 319.67, -946.67, 46.0, 0.6, 0.6); // truss top R14
    B(M.steel, 25.93, 314.87, -946.67, 46.0, 0.6, 0.6); // truss bottom R14
    B(M.steel, 10.93, 317.27, -946.67, 0.5, 5.4, 0.5); // truss upright R14-0
    B(M.steel, 10.93, 317.27, -941.9699999999999, 0.4, 4.6, 0.4); // truss back R14-0
    B(M.steel, 20.93, 317.27, -946.67, 0.5, 5.4, 0.5); // truss upright R14-1
    B(M.steel, 20.93, 317.27, -941.9699999999999, 0.4, 4.6, 0.4); // truss back R14-1
    B(M.steel, 30.93, 317.27, -946.67, 0.5, 5.4, 0.5); // truss upright R14-2
    B(M.steel, 30.93, 317.27, -941.9699999999999, 0.4, 4.6, 0.4); // truss back R14-2
    B(M.steel, 40.93, 317.27, -946.67, 0.5, 5.4, 0.5); // truss upright R14-3
    B(M.steel, 40.93, 317.27, -941.9699999999999, 0.4, 4.6, 0.4); // truss back R14-3
    B(M.blastPad, 25.93, 317.46999999999997, -946.67, 44.0, 0.5, 8.0); // deck plate R14
    B(M.holoBlue, 25.93, 321.46999999999997, -946.67, 20.0, 3.2, 0.4); // ring panel R14
    B(M.neonGold, 25.93, 323.27, -946.67, 20.0, 0.26, 0.26); // panel tracer R14
    B(M.signalHousing, 13.93, 319.07, -946.67, 2.0, 2.0, 2.0); // drive box L R14
    B(M.signalHousing, 37.93, 319.07, -946.67, 2.0, 2.0, 2.0); // drive box R R14
    beacon(25.93, 324.67, -946.67, M.neonGold, 0.820); // ring beacon R14
    if (D >= 3) { // ring heavy dress R14
      B(M.steel, 25.93, 295.07, -946.67, 1.6, 40.0, 1.6); // drop pylon R14
      B(M.concrete, 25.93, 275.07, -946.67, 6.0, 2.0, 6.0); // pylon collar R14
      B(M.holoPink, 33.93, 321.46999999999997, -946.67, 10.0, 2.4, 0.4); // aux panel R14
      B(M.neonOrange, 33.93, 322.87, -946.67, 10.0, 0.22, 0.22); // aux tracer R14
      S(M.lampGlow, 3.9299999999999997, 318.07, -942.67, 0.9, 0.9, 0.9); // deck lamp R14
      S(M.lampGlow, 47.93, 318.07, -942.67, 0.9, 0.9, 0.9); // deck lamp2 R14
    }
    B(M.armorDeck, 77.78, 312.96, -940.0, 46.0, 3.0, 10.0); // ring deck R15
    B(M.steel, 77.78, 315.56, -940.0, 46.0, 0.6, 0.6); // truss top R15
    B(M.steel, 77.78, 310.76, -940.0, 46.0, 0.6, 0.6); // truss bottom R15
    B(M.steel, 62.78, 313.15999999999997, -940.0, 0.5, 5.4, 0.5); // truss upright R15-0
    B(M.steel, 62.78, 313.15999999999997, -935.3, 0.4, 4.6, 0.4); // truss back R15-0
    B(M.steel, 72.78, 313.15999999999997, -940.0, 0.5, 5.4, 0.5); // truss upright R15-1
    B(M.steel, 72.78, 313.15999999999997, -935.3, 0.4, 4.6, 0.4); // truss back R15-1
    B(M.steel, 82.78, 313.15999999999997, -940.0, 0.5, 5.4, 0.5); // truss upright R15-2
    B(M.steel, 82.78, 313.15999999999997, -935.3, 0.4, 4.6, 0.4); // truss back R15-2
    B(M.steel, 92.78, 313.15999999999997, -940.0, 0.5, 5.4, 0.5); // truss upright R15-3
    B(M.steel, 92.78, 313.15999999999997, -935.3, 0.4, 4.6, 0.4); // truss back R15-3
    B(M.blastPad, 77.78, 313.35999999999996, -940.0, 44.0, 0.5, 8.0); // deck plate R15
    B(M.holoBlue, 77.78, 317.35999999999996, -940.0, 20.0, 3.2, 0.4); // ring panel R15
    B(M.neonCyan, 77.78, 319.15999999999997, -940.0, 20.0, 0.26, 0.26); // panel tracer R15
    B(M.signalHousing, 65.78, 314.96, -940.0, 2.0, 2.0, 2.0); // drive box L R15
    B(M.signalHousing, 89.78, 314.96, -940.0, 2.0, 2.0, 2.0); // drive box R R15
    beacon(77.78, 320.56, -940.0, M.neonCyan, 0.950); // ring beacon R15
    if (D >= 3) { // ring heavy dress R15
      B(M.steel, 77.78, 290.96, -940.0, 1.6, 40.0, 1.6); // drop pylon R15
      B(M.concrete, 77.78, 270.96, -940.0, 6.0, 2.0, 6.0); // pylon collar R15
      B(M.holoPink, 85.78, 317.35999999999996, -940.0, 10.0, 2.4, 0.4); // aux panel R15
      B(M.neonOrange, 85.78, 318.76, -940.0, 10.0, 0.22, 0.22); // aux tracer R15
      S(M.lampGlow, 55.78, 313.96, -936.0, 0.9, 0.9, 0.9); // deck lamp R15
      S(M.lampGlow, 99.78, 313.96, -936.0, 0.9, 0.9, 0.9); // deck lamp2 R15
    }
    B(M.armorDeck, 129.63, 312.17, -933.33, 46.0, 3.0, 10.0); // ring deck R16
    B(M.steel, 129.63, 314.77000000000004, -933.33, 46.0, 0.6, 0.6); // truss top R16
    B(M.steel, 129.63, 309.97, -933.33, 46.0, 0.6, 0.6); // truss bottom R16
    B(M.steel, 114.63, 312.37, -933.33, 0.5, 5.4, 0.5); // truss upright R16-0
    B(M.steel, 114.63, 312.37, -928.63, 0.4, 4.6, 0.4); // truss back R16-0
    B(M.steel, 124.63, 312.37, -933.33, 0.5, 5.4, 0.5); // truss upright R16-1
    B(M.steel, 124.63, 312.37, -928.63, 0.4, 4.6, 0.4); // truss back R16-1
    B(M.steel, 134.63, 312.37, -933.33, 0.5, 5.4, 0.5); // truss upright R16-2
    B(M.steel, 134.63, 312.37, -928.63, 0.4, 4.6, 0.4); // truss back R16-2
    B(M.steel, 144.63, 312.37, -933.33, 0.5, 5.4, 0.5); // truss upright R16-3
    B(M.steel, 144.63, 312.37, -928.63, 0.4, 4.6, 0.4); // truss back R16-3
    B(M.blastPad, 129.63, 312.57, -933.33, 44.0, 0.5, 8.0); // deck plate R16
    B(M.holoBlue, 129.63, 316.57, -933.33, 20.0, 3.2, 0.4); // ring panel R16
    B(M.neonPurple, 129.63, 318.37, -933.33, 20.0, 0.26, 0.26); // panel tracer R16
    B(M.signalHousing, 117.63, 314.17, -933.33, 2.0, 2.0, 2.0); // drive box L R16
    B(M.signalHousing, 141.63, 314.17, -933.33, 2.0, 2.0, 2.0); // drive box R R16
    beacon(129.63, 319.77000000000004, -933.33, M.neonPurple, 0.080); // ring beacon R16
    if (D >= 3) { // ring heavy dress R16
      B(M.steel, 129.63, 290.17, -933.33, 1.6, 40.0, 1.6); // drop pylon R16
      B(M.concrete, 129.63, 270.17, -933.33, 6.0, 2.0, 6.0); // pylon collar R16
      B(M.holoPink, 137.63, 316.57, -933.33, 10.0, 2.4, 0.4); // aux panel R16
      B(M.neonOrange, 137.63, 317.97, -933.33, 10.0, 0.22, 0.22); // aux tracer R16
      S(M.lampGlow, 107.63, 313.17, -929.33, 0.9, 0.9, 0.9); // deck lamp R16
      S(M.lampGlow, 151.63, 313.17, -929.33, 0.9, 0.9, 0.9); // deck lamp2 R16
    }
    B(M.armorDeck, 181.48, 315.05, -926.67, 46.0, 3.0, 10.0); // ring deck R17
    B(M.steel, 181.48, 317.65000000000003, -926.67, 46.0, 0.6, 0.6); // truss top R17
    B(M.steel, 181.48, 312.85, -926.67, 46.0, 0.6, 0.6); // truss bottom R17
    B(M.steel, 166.48, 315.25, -926.67, 0.5, 5.4, 0.5); // truss upright R17-0
    B(M.steel, 166.48, 315.25, -921.9699999999999, 0.4, 4.6, 0.4); // truss back R17-0
    B(M.steel, 176.48, 315.25, -926.67, 0.5, 5.4, 0.5); // truss upright R17-1
    B(M.steel, 176.48, 315.25, -921.9699999999999, 0.4, 4.6, 0.4); // truss back R17-1
    B(M.steel, 186.48, 315.25, -926.67, 0.5, 5.4, 0.5); // truss upright R17-2
    B(M.steel, 186.48, 315.25, -921.9699999999999, 0.4, 4.6, 0.4); // truss back R17-2
    B(M.steel, 196.48, 315.25, -926.67, 0.5, 5.4, 0.5); // truss upright R17-3
    B(M.steel, 196.48, 315.25, -921.9699999999999, 0.4, 4.6, 0.4); // truss back R17-3
    B(M.blastPad, 181.48, 315.45, -926.67, 44.0, 0.5, 8.0); // deck plate R17
    B(M.holoBlue, 181.48, 319.45, -926.67, 20.0, 3.2, 0.4); // ring panel R17
    B(M.neonGold, 181.48, 321.25, -926.67, 20.0, 0.26, 0.26); // panel tracer R17
    B(M.signalHousing, 169.48, 317.05, -926.67, 2.0, 2.0, 2.0); // drive box L R17
    B(M.signalHousing, 193.48, 317.05, -926.67, 2.0, 2.0, 2.0); // drive box R R17
    beacon(181.48, 322.65000000000003, -926.67, M.neonGold, 0.210); // ring beacon R17
    if (D >= 3) { // ring heavy dress R17
      B(M.steel, 181.48, 293.05, -926.67, 1.6, 40.0, 1.6); // drop pylon R17
      B(M.concrete, 181.48, 273.05, -926.67, 6.0, 2.0, 6.0); // pylon collar R17
      B(M.holoPink, 189.48, 319.45, -926.67, 10.0, 2.4, 0.4); // aux panel R17
      B(M.neonOrange, 189.48, 320.85, -926.67, 10.0, 0.22, 0.22); // aux tracer R17
      S(M.lampGlow, 159.48, 316.05, -922.67, 0.9, 0.9, 0.9); // deck lamp R17
      S(M.lampGlow, 203.48, 316.05, -922.67, 0.9, 0.9, 0.9); // deck lamp2 R17
    }
    B(M.armorDeck, 233.33, 320.27, -920.0, 46.0, 3.0, 10.0); // ring deck R18
    B(M.steel, 233.33, 322.87, -920.0, 46.0, 0.6, 0.6); // truss top R18
    B(M.steel, 233.33, 318.07, -920.0, 46.0, 0.6, 0.6); // truss bottom R18
    B(M.steel, 218.33, 320.46999999999997, -920.0, 0.5, 5.4, 0.5); // truss upright R18-0
    B(M.steel, 218.33, 320.46999999999997, -915.3, 0.4, 4.6, 0.4); // truss back R18-0
    B(M.steel, 228.33, 320.46999999999997, -920.0, 0.5, 5.4, 0.5); // truss upright R18-1
    B(M.steel, 228.33, 320.46999999999997, -915.3, 0.4, 4.6, 0.4); // truss back R18-1
    B(M.steel, 238.33, 320.46999999999997, -920.0, 0.5, 5.4, 0.5); // truss upright R18-2
    B(M.steel, 238.33, 320.46999999999997, -915.3, 0.4, 4.6, 0.4); // truss back R18-2
    B(M.steel, 248.33, 320.46999999999997, -920.0, 0.5, 5.4, 0.5); // truss upright R18-3
    B(M.steel, 248.33, 320.46999999999997, -915.3, 0.4, 4.6, 0.4); // truss back R18-3
    B(M.blastPad, 233.33, 320.66999999999996, -920.0, 44.0, 0.5, 8.0); // deck plate R18
    B(M.holoBlue, 233.33, 324.66999999999996, -920.0, 20.0, 3.2, 0.4); // ring panel R18
    B(M.neonCyan, 233.33, 326.46999999999997, -920.0, 20.0, 0.26, 0.26); // panel tracer R18
    B(M.signalHousing, 221.33, 322.27, -920.0, 2.0, 2.0, 2.0); // drive box L R18
    B(M.signalHousing, 245.33, 322.27, -920.0, 2.0, 2.0, 2.0); // drive box R R18
    beacon(233.33, 327.87, -920.0, M.neonCyan, 0.340); // ring beacon R18
    if (D >= 3) { // ring heavy dress R18
      B(M.steel, 233.33, 298.27, -920.0, 1.6, 40.0, 1.6); // drop pylon R18
      B(M.concrete, 233.33, 278.27, -920.0, 6.0, 2.0, 6.0); // pylon collar R18
      B(M.holoPink, 241.33, 324.66999999999996, -920.0, 10.0, 2.4, 0.4); // aux panel R18
      B(M.neonOrange, 241.33, 326.07, -920.0, 10.0, 0.22, 0.22); // aux tracer R18
      S(M.lampGlow, 211.33, 321.27, -916.0, 0.9, 0.9, 0.9); // deck lamp R18
      S(M.lampGlow, 255.33, 321.27, -916.0, 0.9, 0.9, 0.9); // deck lamp2 R18
    }
    B(M.armorDeck, 285.19, 325.36, -913.33, 46.0, 3.0, 10.0); // ring deck R19
    B(M.steel, 285.19, 327.96000000000004, -913.33, 46.0, 0.6, 0.6); // truss top R19
    B(M.steel, 285.19, 323.16, -913.33, 46.0, 0.6, 0.6); // truss bottom R19
    B(M.steel, 270.19, 325.56, -913.33, 0.5, 5.4, 0.5); // truss upright R19-0
    B(M.steel, 270.19, 325.56, -908.63, 0.4, 4.6, 0.4); // truss back R19-0
    B(M.steel, 280.19, 325.56, -913.33, 0.5, 5.4, 0.5); // truss upright R19-1
    B(M.steel, 280.19, 325.56, -908.63, 0.4, 4.6, 0.4); // truss back R19-1
    B(M.steel, 290.19, 325.56, -913.33, 0.5, 5.4, 0.5); // truss upright R19-2
    B(M.steel, 290.19, 325.56, -908.63, 0.4, 4.6, 0.4); // truss back R19-2
    B(M.steel, 300.19, 325.56, -913.33, 0.5, 5.4, 0.5); // truss upright R19-3
    B(M.steel, 300.19, 325.56, -908.63, 0.4, 4.6, 0.4); // truss back R19-3
    B(M.blastPad, 285.19, 325.76, -913.33, 44.0, 0.5, 8.0); // deck plate R19
    B(M.holoBlue, 285.19, 329.76, -913.33, 20.0, 3.2, 0.4); // ring panel R19
    B(M.neonPurple, 285.19, 331.56, -913.33, 20.0, 0.26, 0.26); // panel tracer R19
    B(M.signalHousing, 273.19, 327.36, -913.33, 2.0, 2.0, 2.0); // drive box L R19
    B(M.signalHousing, 297.19, 327.36, -913.33, 2.0, 2.0, 2.0); // drive box R R19
    beacon(285.19, 332.96000000000004, -913.33, M.neonPurple, 0.470); // ring beacon R19
    if (D >= 3) { // ring heavy dress R19
      B(M.steel, 285.19, 303.36, -913.33, 1.6, 40.0, 1.6); // drop pylon R19
      B(M.concrete, 285.19, 283.36, -913.33, 6.0, 2.0, 6.0); // pylon collar R19
      B(M.holoPink, 293.19, 329.76, -913.33, 10.0, 2.4, 0.4); // aux panel R19
      B(M.neonOrange, 293.19, 331.16, -913.33, 10.0, 0.22, 0.22); // aux tracer R19
      S(M.lampGlow, 263.19, 326.36, -909.33, 0.9, 0.9, 0.9); // deck lamp R19
      S(M.lampGlow, 307.19, 326.36, -909.33, 0.9, 0.9, 0.9); // deck lamp2 R19
    }
    B(M.armorDeck, 337.04, 327.92, -906.67, 46.0, 3.0, 10.0); // ring deck R20
    B(M.steel, 337.04, 330.52000000000004, -906.67, 46.0, 0.6, 0.6); // truss top R20
    B(M.steel, 337.04, 325.72, -906.67, 46.0, 0.6, 0.6); // truss bottom R20
    B(M.steel, 322.04, 328.12, -906.67, 0.5, 5.4, 0.5); // truss upright R20-0
    B(M.steel, 322.04, 328.12, -901.9699999999999, 0.4, 4.6, 0.4); // truss back R20-0
    B(M.steel, 332.04, 328.12, -906.67, 0.5, 5.4, 0.5); // truss upright R20-1
    B(M.steel, 332.04, 328.12, -901.9699999999999, 0.4, 4.6, 0.4); // truss back R20-1
    B(M.steel, 342.04, 328.12, -906.67, 0.5, 5.4, 0.5); // truss upright R20-2
    B(M.steel, 342.04, 328.12, -901.9699999999999, 0.4, 4.6, 0.4); // truss back R20-2
    B(M.steel, 352.04, 328.12, -906.67, 0.5, 5.4, 0.5); // truss upright R20-3
    B(M.steel, 352.04, 328.12, -901.9699999999999, 0.4, 4.6, 0.4); // truss back R20-3
    B(M.blastPad, 337.04, 328.32, -906.67, 44.0, 0.5, 8.0); // deck plate R20
    B(M.holoBlue, 337.04, 332.32, -906.67, 20.0, 3.2, 0.4); // ring panel R20
    B(M.neonGold, 337.04, 334.12, -906.67, 20.0, 0.26, 0.26); // panel tracer R20
    B(M.signalHousing, 325.04, 329.92, -906.67, 2.0, 2.0, 2.0); // drive box L R20
    B(M.signalHousing, 349.04, 329.92, -906.67, 2.0, 2.0, 2.0); // drive box R R20
    beacon(337.04, 335.52000000000004, -906.67, M.neonGold, 0.600); // ring beacon R20
    if (D >= 3) { // ring heavy dress R20
      B(M.steel, 337.04, 305.92, -906.67, 1.6, 40.0, 1.6); // drop pylon R20
      B(M.concrete, 337.04, 285.92, -906.67, 6.0, 2.0, 6.0); // pylon collar R20
      B(M.holoPink, 345.04, 332.32, -906.67, 10.0, 2.4, 0.4); // aux panel R20
      B(M.neonOrange, 345.04, 333.72, -906.67, 10.0, 0.22, 0.22); // aux tracer R20
      S(M.lampGlow, 315.04, 328.92, -902.67, 0.9, 0.9, 0.9); // deck lamp R20
      S(M.lampGlow, 359.04, 328.92, -902.67, 0.9, 0.9, 0.9); // deck lamp2 R20
    }
    B(M.armorDeck, 388.89, 326.77, -900.0, 46.0, 3.0, 10.0); // ring deck R21
    B(M.steel, 388.89, 329.37, -900.0, 46.0, 0.6, 0.6); // truss top R21
    B(M.steel, 388.89, 324.57, -900.0, 46.0, 0.6, 0.6); // truss bottom R21
    B(M.steel, 373.89, 326.96999999999997, -900.0, 0.5, 5.4, 0.5); // truss upright R21-0
    B(M.steel, 373.89, 326.96999999999997, -895.3, 0.4, 4.6, 0.4); // truss back R21-0
    B(M.steel, 383.89, 326.96999999999997, -900.0, 0.5, 5.4, 0.5); // truss upright R21-1
    B(M.steel, 383.89, 326.96999999999997, -895.3, 0.4, 4.6, 0.4); // truss back R21-1
    B(M.steel, 393.89, 326.96999999999997, -900.0, 0.5, 5.4, 0.5); // truss upright R21-2
    B(M.steel, 393.89, 326.96999999999997, -895.3, 0.4, 4.6, 0.4); // truss back R21-2
    B(M.steel, 403.89, 326.96999999999997, -900.0, 0.5, 5.4, 0.5); // truss upright R21-3
    B(M.steel, 403.89, 326.96999999999997, -895.3, 0.4, 4.6, 0.4); // truss back R21-3
    B(M.blastPad, 388.89, 327.16999999999996, -900.0, 44.0, 0.5, 8.0); // deck plate R21
    B(M.holoBlue, 388.89, 331.16999999999996, -900.0, 20.0, 3.2, 0.4); // ring panel R21
    B(M.neonCyan, 388.89, 332.96999999999997, -900.0, 20.0, 0.26, 0.26); // panel tracer R21
    B(M.signalHousing, 376.89, 328.77, -900.0, 2.0, 2.0, 2.0); // drive box L R21
    B(M.signalHousing, 400.89, 328.77, -900.0, 2.0, 2.0, 2.0); // drive box R R21
    beacon(388.89, 334.37, -900.0, M.neonCyan, 0.730); // ring beacon R21
    if (D >= 3) { // ring heavy dress R21
      B(M.steel, 388.89, 304.77, -900.0, 1.6, 40.0, 1.6); // drop pylon R21
      B(M.concrete, 388.89, 284.77, -900.0, 6.0, 2.0, 6.0); // pylon collar R21
      B(M.holoPink, 396.89, 331.16999999999996, -900.0, 10.0, 2.4, 0.4); // aux panel R21
      B(M.neonOrange, 396.89, 332.57, -900.0, 10.0, 0.22, 0.22); // aux tracer R21
      S(M.lampGlow, 366.89, 327.77, -896.0, 0.9, 0.9, 0.9); // deck lamp R21
      S(M.lampGlow, 410.89, 327.77, -896.0, 0.9, 0.9, 0.9); // deck lamp2 R21
    }
    B(M.armorDeck, 440.74, 322.42, -893.33, 46.0, 3.0, 10.0); // ring deck R22
    B(M.steel, 440.74, 325.02000000000004, -893.33, 46.0, 0.6, 0.6); // truss top R22
    B(M.steel, 440.74, 320.22, -893.33, 46.0, 0.6, 0.6); // truss bottom R22
    B(M.steel, 425.74, 322.62, -893.33, 0.5, 5.4, 0.5); // truss upright R22-0
    B(M.steel, 425.74, 322.62, -888.63, 0.4, 4.6, 0.4); // truss back R22-0
    B(M.steel, 435.74, 322.62, -893.33, 0.5, 5.4, 0.5); // truss upright R22-1
    B(M.steel, 435.74, 322.62, -888.63, 0.4, 4.6, 0.4); // truss back R22-1
    B(M.steel, 445.74, 322.62, -893.33, 0.5, 5.4, 0.5); // truss upright R22-2
    B(M.steel, 445.74, 322.62, -888.63, 0.4, 4.6, 0.4); // truss back R22-2
    B(M.steel, 455.74, 322.62, -893.33, 0.5, 5.4, 0.5); // truss upright R22-3
    B(M.steel, 455.74, 322.62, -888.63, 0.4, 4.6, 0.4); // truss back R22-3
    B(M.blastPad, 440.74, 322.82, -893.33, 44.0, 0.5, 8.0); // deck plate R22
    B(M.holoBlue, 440.74, 326.82, -893.33, 20.0, 3.2, 0.4); // ring panel R22
    B(M.neonPurple, 440.74, 328.62, -893.33, 20.0, 0.26, 0.26); // panel tracer R22
    B(M.signalHousing, 428.74, 324.42, -893.33, 2.0, 2.0, 2.0); // drive box L R22
    B(M.signalHousing, 452.74, 324.42, -893.33, 2.0, 2.0, 2.0); // drive box R R22
    beacon(440.74, 330.02000000000004, -893.33, M.neonPurple, 0.860); // ring beacon R22
    if (D >= 3) { // ring heavy dress R22
      B(M.steel, 440.74, 300.42, -893.33, 1.6, 40.0, 1.6); // drop pylon R22
      B(M.concrete, 440.74, 280.42, -893.33, 6.0, 2.0, 6.0); // pylon collar R22
      B(M.holoPink, 448.74, 326.82, -893.33, 10.0, 2.4, 0.4); // aux panel R22
      B(M.neonOrange, 448.74, 328.22, -893.33, 10.0, 0.22, 0.22); // aux tracer R22
      S(M.lampGlow, 418.74, 323.42, -889.33, 0.9, 0.9, 0.9); // deck lamp R22
      S(M.lampGlow, 462.74, 323.42, -889.33, 0.9, 0.9, 0.9); // deck lamp2 R22
    }
    B(M.armorDeck, 492.59, 316.94, -886.67, 46.0, 3.0, 10.0); // ring deck R23
    B(M.steel, 492.59, 319.54, -886.67, 46.0, 0.6, 0.6); // truss top R23
    B(M.steel, 492.59, 314.74, -886.67, 46.0, 0.6, 0.6); // truss bottom R23
    B(M.steel, 477.59, 317.14, -886.67, 0.5, 5.4, 0.5); // truss upright R23-0
    B(M.steel, 477.59, 317.14, -881.9699999999999, 0.4, 4.6, 0.4); // truss back R23-0
    B(M.steel, 487.59, 317.14, -886.67, 0.5, 5.4, 0.5); // truss upright R23-1
    B(M.steel, 487.59, 317.14, -881.9699999999999, 0.4, 4.6, 0.4); // truss back R23-1
    B(M.steel, 497.59, 317.14, -886.67, 0.5, 5.4, 0.5); // truss upright R23-2
    B(M.steel, 497.59, 317.14, -881.9699999999999, 0.4, 4.6, 0.4); // truss back R23-2
    B(M.steel, 507.59, 317.14, -886.67, 0.5, 5.4, 0.5); // truss upright R23-3
    B(M.steel, 507.59, 317.14, -881.9699999999999, 0.4, 4.6, 0.4); // truss back R23-3
    B(M.blastPad, 492.59, 317.34, -886.67, 44.0, 0.5, 8.0); // deck plate R23
    B(M.holoBlue, 492.59, 321.34, -886.67, 20.0, 3.2, 0.4); // ring panel R23
    B(M.neonGold, 492.59, 323.14, -886.67, 20.0, 0.26, 0.26); // panel tracer R23
    B(M.signalHousing, 480.59, 318.94, -886.67, 2.0, 2.0, 2.0); // drive box L R23
    B(M.signalHousing, 504.59, 318.94, -886.67, 2.0, 2.0, 2.0); // drive box R R23
    beacon(492.59, 324.54, -886.67, M.neonGold, 0.990); // ring beacon R23
    if (D >= 3) { // ring heavy dress R23
      B(M.steel, 492.59, 294.94, -886.67, 1.6, 40.0, 1.6); // drop pylon R23
      B(M.concrete, 492.59, 274.94, -886.67, 6.0, 2.0, 6.0); // pylon collar R23
      B(M.holoPink, 500.59, 321.34, -886.67, 10.0, 2.4, 0.4); // aux panel R23
      B(M.neonOrange, 500.59, 322.74, -886.67, 10.0, 0.22, 0.22); // aux tracer R23
      S(M.lampGlow, 470.59, 317.94, -882.67, 0.9, 0.9, 0.9); // deck lamp R23
      S(M.lampGlow, 514.5899999999999, 317.94, -882.67, 0.9, 0.9, 0.9); // deck lamp2 R23
    }
    B(M.armorDeck, 544.44, 312.9, -880.0, 46.0, 3.0, 10.0); // ring deck R24
    B(M.steel, 544.44, 315.5, -880.0, 46.0, 0.6, 0.6); // truss top R24
    B(M.steel, 544.44, 310.7, -880.0, 46.0, 0.6, 0.6); // truss bottom R24
    B(M.steel, 529.44, 313.09999999999997, -880.0, 0.5, 5.4, 0.5); // truss upright R24-0
    B(M.steel, 529.44, 313.09999999999997, -875.3, 0.4, 4.6, 0.4); // truss back R24-0
    B(M.steel, 539.44, 313.09999999999997, -880.0, 0.5, 5.4, 0.5); // truss upright R24-1
    B(M.steel, 539.44, 313.09999999999997, -875.3, 0.4, 4.6, 0.4); // truss back R24-1
    B(M.steel, 549.44, 313.09999999999997, -880.0, 0.5, 5.4, 0.5); // truss upright R24-2
    B(M.steel, 549.44, 313.09999999999997, -875.3, 0.4, 4.6, 0.4); // truss back R24-2
    B(M.steel, 559.44, 313.09999999999997, -880.0, 0.5, 5.4, 0.5); // truss upright R24-3
    B(M.steel, 559.44, 313.09999999999997, -875.3, 0.4, 4.6, 0.4); // truss back R24-3
    B(M.blastPad, 544.44, 313.29999999999995, -880.0, 44.0, 0.5, 8.0); // deck plate R24
    B(M.holoBlue, 544.44, 317.29999999999995, -880.0, 20.0, 3.2, 0.4); // ring panel R24
    B(M.neonCyan, 544.44, 319.09999999999997, -880.0, 20.0, 0.26, 0.26); // panel tracer R24
    B(M.signalHousing, 532.44, 314.9, -880.0, 2.0, 2.0, 2.0); // drive box L R24
    B(M.signalHousing, 556.44, 314.9, -880.0, 2.0, 2.0, 2.0); // drive box R R24
    beacon(544.44, 320.5, -880.0, M.neonCyan, 0.120); // ring beacon R24
    if (D >= 3) { // ring heavy dress R24
      B(M.steel, 544.44, 290.9, -880.0, 1.6, 40.0, 1.6); // drop pylon R24
      B(M.concrete, 544.44, 270.9, -880.0, 6.0, 2.0, 6.0); // pylon collar R24
      B(M.holoPink, 552.44, 317.29999999999995, -880.0, 10.0, 2.4, 0.4); // aux panel R24
      B(M.neonOrange, 552.44, 318.7, -880.0, 10.0, 0.22, 0.22); // aux tracer R24
      S(M.lampGlow, 522.44, 313.9, -876.0, 0.9, 0.9, 0.9); // deck lamp R24
      S(M.lampGlow, 566.44, 313.9, -876.0, 0.9, 0.9, 0.9); // deck lamp2 R24
    }
    B(M.armorDeck, 596.3, 312.19, -873.33, 46.0, 3.0, 10.0); // ring deck R25
    B(M.steel, 596.3, 314.79, -873.33, 46.0, 0.6, 0.6); // truss top R25
    B(M.steel, 596.3, 309.99, -873.33, 46.0, 0.6, 0.6); // truss bottom R25
    B(M.steel, 581.3, 312.39, -873.33, 0.5, 5.4, 0.5); // truss upright R25-0
    B(M.steel, 581.3, 312.39, -868.63, 0.4, 4.6, 0.4); // truss back R25-0
    B(M.steel, 591.3, 312.39, -873.33, 0.5, 5.4, 0.5); // truss upright R25-1
    B(M.steel, 591.3, 312.39, -868.63, 0.4, 4.6, 0.4); // truss back R25-1
    B(M.steel, 601.3, 312.39, -873.33, 0.5, 5.4, 0.5); // truss upright R25-2
    B(M.steel, 601.3, 312.39, -868.63, 0.4, 4.6, 0.4); // truss back R25-2
    B(M.steel, 611.3, 312.39, -873.33, 0.5, 5.4, 0.5); // truss upright R25-3
    B(M.steel, 611.3, 312.39, -868.63, 0.4, 4.6, 0.4); // truss back R25-3
    B(M.blastPad, 596.3, 312.59, -873.33, 44.0, 0.5, 8.0); // deck plate R25
    B(M.holoBlue, 596.3, 316.59, -873.33, 20.0, 3.2, 0.4); // ring panel R25
    B(M.neonPurple, 596.3, 318.39, -873.33, 20.0, 0.26, 0.26); // panel tracer R25
    B(M.signalHousing, 584.3, 314.19, -873.33, 2.0, 2.0, 2.0); // drive box L R25
    B(M.signalHousing, 608.3, 314.19, -873.33, 2.0, 2.0, 2.0); // drive box R R25
    beacon(596.3, 319.79, -873.33, M.neonPurple, 0.250); // ring beacon R25
    if (D >= 3) { // ring heavy dress R25
      B(M.steel, 596.3, 290.19, -873.33, 1.6, 40.0, 1.6); // drop pylon R25
      B(M.concrete, 596.3, 270.19, -873.33, 6.0, 2.0, 6.0); // pylon collar R25
      B(M.holoPink, 604.3, 316.59, -873.33, 10.0, 2.4, 0.4); // aux panel R25
      B(M.neonOrange, 604.3, 317.99, -873.33, 10.0, 0.22, 0.22); // aux tracer R25
      S(M.lampGlow, 574.3, 313.19, -869.33, 0.9, 0.9, 0.9); // deck lamp R25
      S(M.lampGlow, 618.3, 313.19, -869.33, 0.9, 0.9, 0.9); // deck lamp2 R25
    }
    B(M.armorDeck, 648.15, 315.16, -866.67, 46.0, 3.0, 10.0); // ring deck R26
    B(M.steel, 648.15, 317.76000000000005, -866.67, 46.0, 0.6, 0.6); // truss top R26
    B(M.steel, 648.15, 312.96000000000004, -866.67, 46.0, 0.6, 0.6); // truss bottom R26
    B(M.steel, 633.15, 315.36, -866.67, 0.5, 5.4, 0.5); // truss upright R26-0
    B(M.steel, 633.15, 315.36, -861.9699999999999, 0.4, 4.6, 0.4); // truss back R26-0
    B(M.steel, 643.15, 315.36, -866.67, 0.5, 5.4, 0.5); // truss upright R26-1
    B(M.steel, 643.15, 315.36, -861.9699999999999, 0.4, 4.6, 0.4); // truss back R26-1
    B(M.steel, 653.15, 315.36, -866.67, 0.5, 5.4, 0.5); // truss upright R26-2
    B(M.steel, 653.15, 315.36, -861.9699999999999, 0.4, 4.6, 0.4); // truss back R26-2
    B(M.steel, 663.15, 315.36, -866.67, 0.5, 5.4, 0.5); // truss upright R26-3
    B(M.steel, 663.15, 315.36, -861.9699999999999, 0.4, 4.6, 0.4); // truss back R26-3
    B(M.blastPad, 648.15, 315.56, -866.67, 44.0, 0.5, 8.0); // deck plate R26
    B(M.holoBlue, 648.15, 319.56, -866.67, 20.0, 3.2, 0.4); // ring panel R26
    B(M.neonGold, 648.15, 321.36, -866.67, 20.0, 0.26, 0.26); // panel tracer R26
    B(M.signalHousing, 636.15, 317.16, -866.67, 2.0, 2.0, 2.0); // drive box L R26
    B(M.signalHousing, 660.15, 317.16, -866.67, 2.0, 2.0, 2.0); // drive box R R26
    beacon(648.15, 322.76000000000005, -866.67, M.neonGold, 0.380); // ring beacon R26
    if (D >= 3) { // ring heavy dress R26
      B(M.steel, 648.15, 293.16, -866.67, 1.6, 40.0, 1.6); // drop pylon R26
      B(M.concrete, 648.15, 273.16, -866.67, 6.0, 2.0, 6.0); // pylon collar R26
      B(M.holoPink, 656.15, 319.56, -866.67, 10.0, 2.4, 0.4); // aux panel R26
      B(M.neonOrange, 656.15, 320.96000000000004, -866.67, 10.0, 0.22, 0.22); // aux tracer R26
      S(M.lampGlow, 626.15, 316.16, -862.67, 0.9, 0.9, 0.9); // deck lamp R26
      S(M.lampGlow, 670.15, 316.16, -862.67, 0.9, 0.9, 0.9); // deck lamp2 R26
    }
    B(M.armorDeck, 700.0, 320.4, -860.0, 46.0, 3.0, 10.0); // ring deck R27
    B(M.steel, 700.0, 323.0, -860.0, 46.0, 0.6, 0.6); // truss top R27
    B(M.steel, 700.0, 318.2, -860.0, 46.0, 0.6, 0.6); // truss bottom R27
    B(M.steel, 685.0, 320.59999999999997, -860.0, 0.5, 5.4, 0.5); // truss upright R27-0
    B(M.steel, 685.0, 320.59999999999997, -855.3, 0.4, 4.6, 0.4); // truss back R27-0
    B(M.steel, 695.0, 320.59999999999997, -860.0, 0.5, 5.4, 0.5); // truss upright R27-1
    B(M.steel, 695.0, 320.59999999999997, -855.3, 0.4, 4.6, 0.4); // truss back R27-1
    B(M.steel, 705.0, 320.59999999999997, -860.0, 0.5, 5.4, 0.5); // truss upright R27-2
    B(M.steel, 705.0, 320.59999999999997, -855.3, 0.4, 4.6, 0.4); // truss back R27-2
    B(M.steel, 715.0, 320.59999999999997, -860.0, 0.5, 5.4, 0.5); // truss upright R27-3
    B(M.steel, 715.0, 320.59999999999997, -855.3, 0.4, 4.6, 0.4); // truss back R27-3
    B(M.blastPad, 700.0, 320.79999999999995, -860.0, 44.0, 0.5, 8.0); // deck plate R27
    B(M.holoBlue, 700.0, 324.79999999999995, -860.0, 20.0, 3.2, 0.4); // ring panel R27
    B(M.neonCyan, 700.0, 326.59999999999997, -860.0, 20.0, 0.26, 0.26); // panel tracer R27
    B(M.signalHousing, 688.0, 322.4, -860.0, 2.0, 2.0, 2.0); // drive box L R27
    B(M.signalHousing, 712.0, 322.4, -860.0, 2.0, 2.0, 2.0); // drive box R R27
    beacon(700.0, 328.0, -860.0, M.neonCyan, 0.510); // ring beacon R27
    if (D >= 3) { // ring heavy dress R27
      B(M.steel, 700.0, 298.4, -860.0, 1.6, 40.0, 1.6); // drop pylon R27
      B(M.concrete, 700.0, 278.4, -860.0, 6.0, 2.0, 6.0); // pylon collar R27
      B(M.holoPink, 708.0, 324.79999999999995, -860.0, 10.0, 2.4, 0.4); // aux panel R27
      B(M.neonOrange, 708.0, 326.2, -860.0, 10.0, 0.22, 0.22); // aux tracer R27
      S(M.lampGlow, 678.0, 321.4, -856.0, 0.9, 0.9, 0.9); // deck lamp R27
      S(M.lampGlow, 722.0, 321.4, -856.0, 0.9, 0.9, 0.9); // deck lamp2 R27
    }
  }

  // ===== ROOFTOP CLUTTER FIELD (mid-city roofs, D>=1) =====
  if (D >= 1) {
    if (clearOf(-228.75, 428.75)) { // clutter C0
      B(M.armorDeck, -228.75, 51.58, 428.75, 3.6, 1.6, 2.94); // AC C0-0
      B(M.armorDeck, -225.55, 51.379999999999995, 429.85, 1.57, 1.2, 2.14); // AC C0-1
      C(M.steel, -231.15, 51.48, 427.15, 0.6, 1.8); // vent C0
      C(M.steel, -227.55, 51.78, 425.95, 0.4, 2.4); // pipe C0
      B(M.steel, -232.15, 52.78, 431.35, 0.3, 4.4, 0.3); // mast C0
      beacon(-232.15, 55.379999999999995, 431.35, M.neonPink, 0.000); // mast cap C0
      B(M.steel, -228.75, 51.18, 432.75, 6.0, 0.12, 0.12); // rail run C0
      B(M.steel, -231.75, 50.879999999999995, 432.75, 0.12, 0.9, 0.12); // rail post C0-0
      B(M.steel, -228.75, 50.879999999999995, 432.75, 0.12, 0.9, 0.12); // rail post C0-1
      B(M.steel, -225.75, 50.879999999999995, 432.75, 0.12, 0.9, 0.12); // rail post C0-2
    }
    if (clearOf(-496.63, -10.52)) { // clutter C1
      B(M.armorDeck, -496.63, 51.98, -10.52, 2.97, 1.6, 2.87); // AC C1-0
      B(M.armorDeck, -493.43, 51.779999999999994, -9.42, 2.39, 1.2, 2.26); // AC C1-1
      C(M.steel, -499.03, 51.879999999999995, -12.12, 0.6, 1.8); // vent C1
      C(M.steel, -495.43, 52.18, -13.32, 0.4, 2.4); // pipe C1
      B(M.steel, -500.03, 53.18, -7.92, 0.3, 4.4, 0.3); // mast C1
      beacon(-500.03, 55.779999999999994, -7.92, M.neonPink, 0.170); // mast cap C1
      B(M.steel, -496.63, 51.58, -6.52, 6.0, 0.12, 0.12); // rail run C1
      B(M.steel, -499.63, 51.279999999999994, -6.52, 0.12, 0.9, 0.12); // rail post C1-0
      B(M.steel, -496.63, 51.279999999999994, -6.52, 0.12, 0.9, 0.12); // rail post C1-1
      B(M.steel, -493.63, 51.279999999999994, -6.52, 0.12, 0.9, 0.12); // rail post C1-2
    }
    if (clearOf(-505.43, -59.67)) { // clutter C2
      B(M.armorDeck, -505.43, 51.96, -59.67, 3.72, 1.6, 2.4); // AC C2-0
      B(M.armorDeck, -502.23, 51.76, -58.57, 1.85, 1.2, 2.06); // AC C2-1
      C(M.steel, -507.83, 51.86, -61.27, 0.6, 1.8); // vent C2
      C(M.steel, -504.23, 52.160000000000004, -62.47, 0.4, 2.4); // pipe C2
      B(M.steel, -508.83, 53.160000000000004, -57.07, 0.3, 4.4, 0.3); // mast C2
      beacon(-508.83, 55.76, -57.07, M.neonPink, 0.340); // mast cap C2
      B(M.steel, -505.43, 51.56, -55.67, 6.0, 0.12, 0.12); // rail run C2
      B(M.steel, -508.43, 51.26, -55.67, 0.12, 0.9, 0.12); // rail post C2-0
      B(M.steel, -505.43, 51.26, -55.67, 0.12, 0.9, 0.12); // rail post C2-1
      B(M.steel, -502.43, 51.26, -55.67, 0.12, 0.9, 0.12); // rail post C2-2
    }
    if (clearOf(207.91, -193.0)) { // clutter C3
      B(M.armorDeck, 207.91, 40.1, -193.0, 3.04, 1.6, 2.75); // AC C3-0
      B(M.armorDeck, 211.10999999999999, 39.9, -191.9, 2.44, 1.2, 2.27); // AC C3-1
      C(M.steel, 205.51, 40.0, -194.6, 0.6, 1.8); // vent C3
      C(M.steel, 209.10999999999999, 40.300000000000004, -195.8, 0.4, 2.4); // pipe C3
      B(M.steel, 204.51, 41.300000000000004, -190.4, 0.3, 4.4, 0.3); // mast C3
      beacon(204.51, 43.9, -190.4, M.neonPink, 0.510); // mast cap C3
      B(M.steel, 207.91, 39.7, -189.0, 6.0, 0.12, 0.12); // rail run C3
      B(M.steel, 204.91, 39.4, -189.0, 0.12, 0.9, 0.12); // rail post C3-0
      B(M.steel, 207.91, 39.4, -189.0, 0.12, 0.9, 0.12); // rail post C3-1
      B(M.steel, 210.91, 39.4, -189.0, 0.12, 0.9, 0.12); // rail post C3-2
    }
    if (clearOf(524.2, -38.64)) { // clutter C4
      B(M.armorDeck, 524.2, 48.34, -38.64, 3.93, 1.6, 2.58); // AC C4-0
      B(M.armorDeck, 527.4000000000001, 48.14, -37.54, 2.01, 1.2, 2.24); // AC C4-1
      C(M.steel, 521.8000000000001, 48.24, -40.24, 0.6, 1.8); // vent C4
      C(M.steel, 525.4000000000001, 48.540000000000006, -41.44, 0.4, 2.4); // pipe C4
      B(M.steel, 520.8000000000001, 49.540000000000006, -36.04, 0.3, 4.4, 0.3); // mast C4
      beacon(520.8000000000001, 52.14, -36.04, M.neonPink, 0.680); // mast cap C4
      B(M.steel, 524.2, 47.940000000000005, -34.64, 6.0, 0.12, 0.12); // rail run C4
      B(M.steel, 521.2, 47.64, -34.64, 0.12, 0.9, 0.12); // rail post C4-0
      B(M.steel, 524.2, 47.64, -34.64, 0.12, 0.9, 0.12); // rail post C4-1
      B(M.steel, 527.2, 47.64, -34.64, 0.12, 0.9, 0.12); // rail post C4-2
    }
    if (clearOf(473.33, -422.13)) { // clutter C5
      B(M.armorDeck, 473.33, 49.28, -422.13, 2.65, 1.6, 2.88); // AC C5-0
      B(M.armorDeck, 476.53, 49.08, -421.03, 2.49, 1.2, 1.86); // AC C5-1
      C(M.steel, 470.93, 49.18, -423.73, 0.6, 1.8); // vent C5
      C(M.steel, 474.53, 49.480000000000004, -424.93, 0.4, 2.4); // pipe C5
      B(M.steel, 469.93, 50.480000000000004, -419.53, 0.3, 4.4, 0.3); // mast C5
      beacon(469.93, 53.08, -419.53, M.neonPink, 0.850); // mast cap C5
      B(M.steel, 473.33, 48.88, -418.13, 6.0, 0.12, 0.12); // rail run C5
      B(M.steel, 470.33, 48.58, -418.13, 0.12, 0.9, 0.12); // rail post C5-0
      B(M.steel, 473.33, 48.58, -418.13, 0.12, 0.9, 0.12); // rail post C5-1
      B(M.steel, 476.33, 48.58, -418.13, 0.12, 0.9, 0.12); // rail post C5-2
    }
    if (clearOf(598.66, 433.39)) { // clutter C6
      B(M.armorDeck, 598.66, 58.98, 433.39, 3.34, 1.6, 2.29); // AC C6-0
      B(M.armorDeck, 601.86, 58.779999999999994, 434.49, 2.1, 1.2, 1.92); // AC C6-1
      C(M.steel, 596.26, 58.879999999999995, 431.78999999999996, 0.6, 1.8); // vent C6
      C(M.steel, 599.86, 59.18, 430.59, 0.4, 2.4); // pipe C6
      B(M.steel, 595.26, 60.18, 435.99, 0.3, 4.4, 0.3); // mast C6
      beacon(595.26, 62.779999999999994, 435.99, M.neonPink, 0.020); // mast cap C6
      B(M.steel, 598.66, 58.58, 437.39, 6.0, 0.12, 0.12); // rail run C6
      B(M.steel, 595.66, 58.279999999999994, 437.39, 0.12, 0.9, 0.12); // rail post C6-0
      B(M.steel, 598.66, 58.279999999999994, 437.39, 0.12, 0.9, 0.12); // rail post C6-1
      B(M.steel, 601.66, 58.279999999999994, 437.39, 0.12, 0.9, 0.12); // rail post C6-2
    }
    if (clearOf(353.01, -366.21)) { // clutter C7
      B(M.armorDeck, 353.01, 35.92, -366.21, 3.33, 1.6, 2.26); // AC C7-0
      B(M.armorDeck, 356.21, 35.72, -365.10999999999996, 1.65, 1.2, 2.16); // AC C7-1
      C(M.steel, 350.61, 35.82, -367.81, 0.6, 1.8); // vent C7
      C(M.steel, 354.21, 36.120000000000005, -369.01, 0.4, 2.4); // pipe C7
      B(M.steel, 349.61, 37.120000000000005, -363.60999999999996, 0.3, 4.4, 0.3); // mast C7
      beacon(349.61, 39.72, -363.60999999999996, M.neonPink, 0.190); // mast cap C7
      B(M.steel, 353.01, 35.52, -362.21, 6.0, 0.12, 0.12); // rail run C7
      B(M.steel, 350.01, 35.22, -362.21, 0.12, 0.9, 0.12); // rail post C7-0
      B(M.steel, 353.01, 35.22, -362.21, 0.12, 0.9, 0.12); // rail post C7-1
      B(M.steel, 356.01, 35.22, -362.21, 0.12, 0.9, 0.12); // rail post C7-2
    }
    if (clearOf(232.68, -252.89)) { // clutter C8
      B(M.armorDeck, 232.68, 34.96, -252.89, 2.72, 1.6, 2.78); // AC C8-0
      B(M.armorDeck, 235.88, 34.76, -251.79, 2.06, 1.2, 2.23); // AC C8-1
      C(M.steel, 230.28, 34.86, -254.48999999999998, 0.6, 1.8); // vent C8
      C(M.steel, 233.88, 35.160000000000004, -255.69, 0.4, 2.4); // pipe C8
      B(M.steel, 229.28, 36.160000000000004, -250.29, 0.3, 4.4, 0.3); // mast C8
      beacon(229.28, 38.76, -250.29, M.neonPink, 0.360); // mast cap C8
      B(M.steel, 232.68, 34.56, -248.89, 6.0, 0.12, 0.12); // rail run C8
      B(M.steel, 229.68, 34.26, -248.89, 0.12, 0.9, 0.12); // rail post C8-0
      B(M.steel, 232.68, 34.26, -248.89, 0.12, 0.9, 0.12); // rail post C8-1
      B(M.steel, 235.68, 34.26, -248.89, 0.12, 0.9, 0.12); // rail post C8-2
    }
    if (clearOf(485.25, 449.92)) { // clutter C9
      B(M.armorDeck, 485.25, 52.16, 449.92, 2.38, 1.6, 2.28); // AC C9-0
      B(M.armorDeck, 488.45, 51.959999999999994, 451.02000000000004, 2.39, 1.2, 1.91); // AC C9-1
      C(M.steel, 482.85, 52.059999999999995, 448.32, 0.6, 1.8); // vent C9
      C(M.steel, 486.45, 52.36, 447.12, 0.4, 2.4); // pipe C9
      B(M.steel, 481.85, 53.36, 452.52000000000004, 0.3, 4.4, 0.3); // mast C9
      beacon(481.85, 55.959999999999994, 452.52000000000004, M.neonPink, 0.530); // mast cap C9
      B(M.steel, 485.25, 51.76, 453.92, 6.0, 0.12, 0.12); // rail run C9
      B(M.steel, 482.25, 51.459999999999994, 453.92, 0.12, 0.9, 0.12); // rail post C9-0
      B(M.steel, 485.25, 51.459999999999994, 453.92, 0.12, 0.9, 0.12); // rail post C9-1
      B(M.steel, 488.25, 51.459999999999994, 453.92, 0.12, 0.9, 0.12); // rail post C9-2
    }
    if (clearOf(162.16, -205.73)) { // clutter C10
      B(M.armorDeck, 162.16, 56.54, -205.73, 3.07, 1.6, 2.94); // AC C10-0
      B(M.armorDeck, 165.35999999999999, 56.339999999999996, -204.63, 2.18, 1.2, 2.38); // AC C10-1
      C(M.steel, 159.76, 56.44, -207.32999999999998, 0.6, 1.8); // vent C10
      C(M.steel, 163.35999999999999, 56.74, -208.53, 0.4, 2.4); // pipe C10
      B(M.steel, 158.76, 57.74, -203.13, 0.3, 4.4, 0.3); // mast C10
      beacon(158.76, 60.339999999999996, -203.13, M.neonPink, 0.700); // mast cap C10
      B(M.steel, 162.16, 56.14, -201.73, 6.0, 0.12, 0.12); // rail run C10
      B(M.steel, 159.16, 55.839999999999996, -201.73, 0.12, 0.9, 0.12); // rail post C10-0
      B(M.steel, 162.16, 55.839999999999996, -201.73, 0.12, 0.9, 0.12); // rail post C10-1
      B(M.steel, 165.16, 55.839999999999996, -201.73, 0.12, 0.9, 0.12); // rail post C10-2
    }
    if (clearOf(-435.81, 595.18)) { // clutter C11
      B(M.armorDeck, -435.81, 39.95, 595.18, 2.65, 1.6, 2.17); // AC C11-0
      B(M.armorDeck, -432.61, 39.75, 596.28, 2.04, 1.2, 1.87); // AC C11-1
      C(M.steel, -438.21, 39.85, 593.5799999999999, 0.6, 1.8); // vent C11
      C(M.steel, -434.61, 40.150000000000006, 592.38, 0.4, 2.4); // pipe C11
      B(M.steel, -439.21, 41.150000000000006, 597.78, 0.3, 4.4, 0.3); // mast C11
      beacon(-439.21, 43.75, 597.78, M.neonPink, 0.870); // mast cap C11
      B(M.steel, -435.81, 39.550000000000004, 599.18, 6.0, 0.12, 0.12); // rail run C11
      B(M.steel, -438.81, 39.25, 599.18, 0.12, 0.9, 0.12); // rail post C11-0
      B(M.steel, -435.81, 39.25, 599.18, 0.12, 0.9, 0.12); // rail post C11-1
      B(M.steel, -432.81, 39.25, 599.18, 0.12, 0.9, 0.12); // rail post C11-2
    }
    if (clearOf(-558.24, -393.29)) { // clutter C12
      B(M.armorDeck, -558.24, 45.48, -393.29, 3.84, 1.6, 2.18); // AC C12-0
      B(M.armorDeck, -555.04, 45.279999999999994, -392.19, 2.39, 1.2, 1.77); // AC C12-1
      C(M.steel, -560.64, 45.379999999999995, -394.89000000000004, 0.6, 1.8); // vent C12
      C(M.steel, -557.04, 45.68, -396.09000000000003, 0.4, 2.4); // pipe C12
      B(M.steel, -561.64, 46.68, -390.69, 0.3, 4.4, 0.3); // mast C12
      beacon(-561.64, 49.279999999999994, -390.69, M.neonPink, 0.040); // mast cap C12
      B(M.steel, -558.24, 45.08, -389.29, 6.0, 0.12, 0.12); // rail run C12
      B(M.steel, -561.24, 44.779999999999994, -389.29, 0.12, 0.9, 0.12); // rail post C12-0
      B(M.steel, -558.24, 44.779999999999994, -389.29, 0.12, 0.9, 0.12); // rail post C12-1
      B(M.steel, -555.24, 44.779999999999994, -389.29, 0.12, 0.9, 0.12); // rail post C12-2
    }
    if (clearOf(520.04, 412.38)) { // clutter C13
      B(M.armorDeck, 520.04, 55.91, 412.38, 3.8, 1.6, 2.52); // AC C13-0
      B(M.armorDeck, 523.24, 55.709999999999994, 413.48, 2.23, 1.2, 2.11); // AC C13-1
      C(M.steel, 517.64, 55.809999999999995, 410.78, 0.6, 1.8); // vent C13
      C(M.steel, 521.24, 56.11, 409.58, 0.4, 2.4); // pipe C13
      B(M.steel, 516.64, 57.11, 414.98, 0.3, 4.4, 0.3); // mast C13
      beacon(516.64, 59.709999999999994, 414.98, M.neonPink, 0.210); // mast cap C13
      B(M.steel, 520.04, 55.51, 416.38, 6.0, 0.12, 0.12); // rail run C13
      B(M.steel, 517.04, 55.209999999999994, 416.38, 0.12, 0.9, 0.12); // rail post C13-0
      B(M.steel, 520.04, 55.209999999999994, 416.38, 0.12, 0.9, 0.12); // rail post C13-1
      B(M.steel, 523.04, 55.209999999999994, 416.38, 0.12, 0.9, 0.12); // rail post C13-2
    }
    if (clearOf(-577.02, -399.94)) { // clutter C14
      B(M.armorDeck, -577.02, 66.35, -399.94, 2.89, 1.6, 2.12); // AC C14-0
      B(M.armorDeck, -573.8199999999999, 66.14999999999999, -398.84, 2.16, 1.2, 2.02); // AC C14-1
      C(M.steel, -579.42, 66.25, -401.54, 0.6, 1.8); // vent C14
      C(M.steel, -575.8199999999999, 66.55, -402.74, 0.4, 2.4); // pipe C14
      B(M.steel, -580.42, 67.55, -397.34, 0.3, 4.4, 0.3); // mast C14
      beacon(-580.42, 70.14999999999999, -397.34, M.neonPink, 0.380); // mast cap C14
      B(M.steel, -577.02, 65.94999999999999, -395.94, 6.0, 0.12, 0.12); // rail run C14
      B(M.steel, -580.02, 65.64999999999999, -395.94, 0.12, 0.9, 0.12); // rail post C14-0
      B(M.steel, -577.02, 65.64999999999999, -395.94, 0.12, 0.9, 0.12); // rail post C14-1
      B(M.steel, -574.02, 65.64999999999999, -395.94, 0.12, 0.9, 0.12); // rail post C14-2
    }
    if (clearOf(-41.25, -369.18)) { // clutter C15
      B(M.armorDeck, -41.25, 58.5, -369.18, 3.69, 1.6, 2.56); // AC C15-0
      B(M.armorDeck, -38.05, 58.3, -368.08, 2.01, 1.2, 2.25); // AC C15-1
      C(M.steel, -43.65, 58.4, -370.78000000000003, 0.6, 1.8); // vent C15
      C(M.steel, -40.05, 58.7, -371.98, 0.4, 2.4); // pipe C15
      B(M.steel, -44.65, 59.7, -366.58, 0.3, 4.4, 0.3); // mast C15
      beacon(-44.65, 62.3, -366.58, M.neonPink, 0.550); // mast cap C15
      B(M.steel, -41.25, 58.1, -365.18, 6.0, 0.12, 0.12); // rail run C15
      B(M.steel, -44.25, 57.8, -365.18, 0.12, 0.9, 0.12); // rail post C15-0
      B(M.steel, -41.25, 57.8, -365.18, 0.12, 0.9, 0.12); // rail post C15-1
      B(M.steel, -38.25, 57.8, -365.18, 0.12, 0.9, 0.12); // rail post C15-2
    }
    if (clearOf(-441.35, 414.06)) { // clutter C16
      B(M.armorDeck, -441.35, 57.39, 414.06, 2.1, 1.6, 2.1); // AC C16-0
      B(M.armorDeck, -438.15000000000003, 57.19, 415.16, 1.97, 1.2, 2.4); // AC C16-1
      C(M.steel, -443.75, 57.29, 412.46, 0.6, 1.8); // vent C16
      C(M.steel, -440.15000000000003, 57.59, 411.26, 0.4, 2.4); // pipe C16
      B(M.steel, -444.75, 58.59, 416.66, 0.3, 4.4, 0.3); // mast C16
      beacon(-444.75, 61.19, 416.66, M.neonPink, 0.720); // mast cap C16
      B(M.steel, -441.35, 56.99, 418.06, 6.0, 0.12, 0.12); // rail run C16
      B(M.steel, -444.35, 56.69, 418.06, 0.12, 0.9, 0.12); // rail post C16-0
      B(M.steel, -441.35, 56.69, 418.06, 0.12, 0.9, 0.12); // rail post C16-1
      B(M.steel, -438.35, 56.69, 418.06, 0.12, 0.9, 0.12); // rail post C16-2
    }
    if (clearOf(-468.83, 476.69)) { // clutter C17
      B(M.armorDeck, -468.83, 37.65, 476.69, 2.67, 1.6, 2.06); // AC C17-0
      B(M.armorDeck, -465.63, 37.449999999999996, 477.79, 2.25, 1.2, 1.71); // AC C17-1
      C(M.steel, -471.22999999999996, 37.55, 475.09, 0.6, 1.8); // vent C17
      C(M.steel, -467.63, 37.85, 473.89, 0.4, 2.4); // pipe C17
      B(M.steel, -472.22999999999996, 38.85, 479.29, 0.3, 4.4, 0.3); // mast C17
      beacon(-472.22999999999996, 41.449999999999996, 479.29, M.neonPink, 0.890); // mast cap C17
      B(M.steel, -468.83, 37.25, 480.69, 6.0, 0.12, 0.12); // rail run C17
      B(M.steel, -471.83, 36.949999999999996, 480.69, 0.12, 0.9, 0.12); // rail post C17-0
      B(M.steel, -468.83, 36.949999999999996, 480.69, 0.12, 0.9, 0.12); // rail post C17-1
      B(M.steel, -465.83, 36.949999999999996, 480.69, 0.12, 0.9, 0.12); // rail post C17-2
    }
    if (clearOf(230.49, -335.47)) { // clutter C18
      B(M.armorDeck, 230.49, 34.69, -335.47, 3.52, 1.6, 2.46); // AC C18-0
      B(M.armorDeck, 233.69, 34.489999999999995, -334.37, 2.02, 1.2, 2.45); // AC C18-1
      C(M.steel, 228.09, 34.589999999999996, -337.07000000000005, 0.6, 1.8); // vent C18
      C(M.steel, 231.69, 34.89, -338.27000000000004, 0.4, 2.4); // pipe C18
      B(M.steel, 227.09, 35.89, -332.87, 0.3, 4.4, 0.3); // mast C18
      beacon(227.09, 38.489999999999995, -332.87, M.neonPink, 0.060); // mast cap C18
      B(M.steel, 230.49, 34.29, -331.47, 6.0, 0.12, 0.12); // rail run C18
      B(M.steel, 227.49, 33.989999999999995, -331.47, 0.12, 0.9, 0.12); // rail post C18-0
      B(M.steel, 230.49, 33.989999999999995, -331.47, 0.12, 0.9, 0.12); // rail post C18-1
      B(M.steel, 233.49, 33.989999999999995, -331.47, 0.12, 0.9, 0.12); // rail post C18-2
    }
    if (clearOf(566.53, 326.83)) { // clutter C19
      B(M.armorDeck, 566.53, 43.69, 326.83, 3.41, 1.6, 2.19); // AC C19-0
      B(M.armorDeck, 569.73, 43.489999999999995, 327.93, 2.16, 1.2, 1.58); // AC C19-1
      C(M.steel, 564.13, 43.589999999999996, 325.22999999999996, 0.6, 1.8); // vent C19
      C(M.steel, 567.73, 43.89, 324.03, 0.4, 2.4); // pipe C19
      B(M.steel, 563.13, 44.89, 329.43, 0.3, 4.4, 0.3); // mast C19
      beacon(563.13, 47.489999999999995, 329.43, M.neonPink, 0.230); // mast cap C19
      B(M.steel, 566.53, 43.29, 330.83, 6.0, 0.12, 0.12); // rail run C19
      B(M.steel, 563.53, 42.989999999999995, 330.83, 0.12, 0.9, 0.12); // rail post C19-0
      B(M.steel, 566.53, 42.989999999999995, 330.83, 0.12, 0.9, 0.12); // rail post C19-1
      B(M.steel, 569.53, 42.989999999999995, 330.83, 0.12, 0.9, 0.12); // rail post C19-2
    }
    if (clearOf(344.18, 88.25)) { // clutter C20
      B(M.armorDeck, 344.18, 42.5, 88.25, 2.56, 1.6, 2.24); // AC C20-0
      B(M.armorDeck, 347.38, 42.3, 89.35, 2.33, 1.2, 1.92); // AC C20-1
      C(M.steel, 341.78000000000003, 42.4, 86.65, 0.6, 1.8); // vent C20
      C(M.steel, 345.38, 42.7, 85.45, 0.4, 2.4); // pipe C20
      B(M.steel, 340.78000000000003, 43.7, 90.85, 0.3, 4.4, 0.3); // mast C20
      beacon(340.78000000000003, 46.3, 90.85, M.neonPink, 0.400); // mast cap C20
      B(M.steel, 344.18, 42.1, 92.25, 6.0, 0.12, 0.12); // rail run C20
      B(M.steel, 341.18, 41.8, 92.25, 0.12, 0.9, 0.12); // rail post C20-0
      B(M.steel, 344.18, 41.8, 92.25, 0.12, 0.9, 0.12); // rail post C20-1
      B(M.steel, 347.18, 41.8, 92.25, 0.12, 0.9, 0.12); // rail post C20-2
    }
    if (clearOf(-147.28, -386.4)) { // clutter C21
      B(M.armorDeck, -147.28, 53.33, -386.4, 3.52, 1.6, 2.07); // AC C21-0
      B(M.armorDeck, -144.08, 53.129999999999995, -385.29999999999995, 1.94, 1.2, 1.67); // AC C21-1
      C(M.steel, -149.68, 53.23, -388.0, 0.6, 1.8); // vent C21
      C(M.steel, -146.08, 53.53, -389.2, 0.4, 2.4); // pipe C21
      B(M.steel, -150.68, 54.53, -383.79999999999995, 0.3, 4.4, 0.3); // mast C21
      beacon(-150.68, 57.129999999999995, -383.79999999999995, M.neonPink, 0.570); // mast cap C21
      B(M.steel, -147.28, 52.93, -382.4, 6.0, 0.12, 0.12); // rail run C21
      B(M.steel, -150.28, 52.629999999999995, -382.4, 0.12, 0.9, 0.12); // rail post C21-0
      B(M.steel, -147.28, 52.629999999999995, -382.4, 0.12, 0.9, 0.12); // rail post C21-1
      B(M.steel, -144.28, 52.629999999999995, -382.4, 0.12, 0.9, 0.12); // rail post C21-2
    }
    if (clearOf(-24.3, 429.0)) { // clutter C22
      B(M.armorDeck, -24.3, 38.55, 429.0, 2.93, 1.6, 2.04); // AC C22-0
      B(M.armorDeck, -21.1, 38.349999999999994, 430.1, 1.59, 1.2, 2.24); // AC C22-1
      C(M.steel, -26.7, 38.449999999999996, 427.4, 0.6, 1.8); // vent C22
      C(M.steel, -23.1, 38.75, 426.2, 0.4, 2.4); // pipe C22
      B(M.steel, -27.7, 39.75, 431.6, 0.3, 4.4, 0.3); // mast C22
      beacon(-27.7, 42.349999999999994, 431.6, M.neonPink, 0.740); // mast cap C22
      B(M.steel, -24.3, 38.15, 433.0, 6.0, 0.12, 0.12); // rail run C22
      B(M.steel, -27.3, 37.849999999999994, 433.0, 0.12, 0.9, 0.12); // rail post C22-0
      B(M.steel, -24.3, 37.849999999999994, 433.0, 0.12, 0.9, 0.12); // rail post C22-1
      B(M.steel, -21.3, 37.849999999999994, 433.0, 0.12, 0.9, 0.12); // rail post C22-2
    }
    if (clearOf(420.9, 560.59)) { // clutter C23
      B(M.armorDeck, 420.9, 33.91, 560.59, 2.42, 1.6, 2.31); // AC C23-0
      B(M.armorDeck, 424.09999999999997, 33.709999999999994, 561.69, 2.31, 1.2, 1.86); // AC C23-1
      C(M.steel, 418.5, 33.809999999999995, 558.99, 0.6, 1.8); // vent C23
      C(M.steel, 422.09999999999997, 34.11, 557.7900000000001, 0.4, 2.4); // pipe C23
      B(M.steel, 417.5, 35.11, 563.19, 0.3, 4.4, 0.3); // mast C23
      beacon(417.5, 37.709999999999994, 563.19, M.neonPink, 0.910); // mast cap C23
      B(M.steel, 420.9, 33.51, 564.59, 6.0, 0.12, 0.12); // rail run C23
      B(M.steel, 417.9, 33.209999999999994, 564.59, 0.12, 0.9, 0.12); // rail post C23-0
      B(M.steel, 420.9, 33.209999999999994, 564.59, 0.12, 0.9, 0.12); // rail post C23-1
      B(M.steel, 423.9, 33.209999999999994, 564.59, 0.12, 0.9, 0.12); // rail post C23-2
    }
    if (clearOf(-289.65, 564.85)) { // clutter C24
      B(M.armorDeck, -289.65, 48.86, 564.85, 2.28, 1.6, 2.57); // AC C24-0
      B(M.armorDeck, -286.45, 48.66, 565.95, 2.15, 1.2, 2.14); // AC C24-1
      C(M.steel, -292.04999999999995, 48.76, 563.25, 0.6, 1.8); // vent C24
      C(M.steel, -288.45, 49.06, 562.0500000000001, 0.4, 2.4); // pipe C24
      B(M.steel, -293.04999999999995, 50.06, 567.45, 0.3, 4.4, 0.3); // mast C24
      beacon(-293.04999999999995, 52.66, 567.45, M.neonPink, 0.080); // mast cap C24
      B(M.steel, -289.65, 48.46, 568.85, 6.0, 0.12, 0.12); // rail run C24
      B(M.steel, -292.65, 48.16, 568.85, 0.12, 0.9, 0.12); // rail post C24-0
      B(M.steel, -289.65, 48.16, 568.85, 0.12, 0.9, 0.12); // rail post C24-1
      B(M.steel, -286.65, 48.16, 568.85, 0.12, 0.9, 0.12); // rail post C24-2
    }
    if (clearOf(244.18, 120.8)) { // clutter C25
      B(M.armorDeck, 244.18, 53.66, 120.8, 3.37, 1.6, 2.55); // AC C25-0
      B(M.armorDeck, 247.38, 53.459999999999994, 121.89999999999999, 2.47, 1.2, 2.29); // AC C25-1
      C(M.steel, 241.78, 53.559999999999995, 119.2, 0.6, 1.8); // vent C25
      C(M.steel, 245.38, 53.86, 118.0, 0.4, 2.4); // pipe C25
      B(M.steel, 240.78, 54.86, 123.39999999999999, 0.3, 4.4, 0.3); // mast C25
      beacon(240.78, 57.459999999999994, 123.39999999999999, M.neonPink, 0.250); // mast cap C25
      B(M.steel, 244.18, 53.26, 124.8, 6.0, 0.12, 0.12); // rail run C25
      B(M.steel, 241.18, 52.959999999999994, 124.8, 0.12, 0.9, 0.12); // rail post C25-0
      B(M.steel, 244.18, 52.959999999999994, 124.8, 0.12, 0.9, 0.12); // rail post C25-1
      B(M.steel, 247.18, 52.959999999999994, 124.8, 0.12, 0.9, 0.12); // rail post C25-2
    }
    if (clearOf(0.64, -295.4)) { // clutter C26
      B(M.armorDeck, 0.64, 35.4, -295.4, 3.58, 1.6, 2.65); // AC C26-0
      B(M.armorDeck, 3.8400000000000003, 35.199999999999996, -294.29999999999995, 1.74, 1.2, 2.28); // AC C26-1
      C(M.steel, -1.7599999999999998, 35.3, -297.0, 0.6, 1.8); // vent C26
      C(M.steel, 1.8399999999999999, 35.6, -298.2, 0.4, 2.4); // pipe C26
      B(M.steel, -2.76, 36.6, -292.79999999999995, 0.3, 4.4, 0.3); // mast C26
      beacon(-2.76, 39.199999999999996, -292.79999999999995, M.neonPink, 0.420); // mast cap C26
      B(M.steel, 0.64, 35.0, -291.4, 6.0, 0.12, 0.12); // rail run C26
      B(M.steel, -2.36, 34.699999999999996, -291.4, 0.12, 0.9, 0.12); // rail post C26-0
      B(M.steel, 0.6400000000000001, 34.699999999999996, -291.4, 0.12, 0.9, 0.12); // rail post C26-1
      B(M.steel, 3.64, 34.699999999999996, -291.4, 0.12, 0.9, 0.12); // rail post C26-2
    }
    if (clearOf(-74.66, -86.03)) { // clutter C27
      B(M.armorDeck, -74.66, 55.64, -86.03, 3.25, 1.6, 2.34); // AC C27-0
      B(M.armorDeck, -71.46, 55.44, -84.93, 2.1, 1.2, 2.2); // AC C27-1
      C(M.steel, -77.06, 55.54, -87.63, 0.6, 1.8); // vent C27
      C(M.steel, -73.46, 55.84, -88.83, 0.4, 2.4); // pipe C27
      B(M.steel, -78.06, 56.84, -83.43, 0.3, 4.4, 0.3); // mast C27
      beacon(-78.06, 59.44, -83.43, M.neonPink, 0.590); // mast cap C27
      B(M.steel, -74.66, 55.24, -82.03, 6.0, 0.12, 0.12); // rail run C27
      B(M.steel, -77.66, 54.94, -82.03, 0.12, 0.9, 0.12); // rail post C27-0
      B(M.steel, -74.66, 54.94, -82.03, 0.12, 0.9, 0.12); // rail post C27-1
      B(M.steel, -71.66, 54.94, -82.03, 0.12, 0.9, 0.12); // rail post C27-2
    }
    if (clearOf(510.76, -237.16)) { // clutter C28
      B(M.armorDeck, 510.76, 45.53, -237.16, 3.87, 1.6, 2.12); // AC C28-0
      B(M.armorDeck, 513.96, 45.33, -236.06, 2.47, 1.2, 1.52); // AC C28-1
      C(M.steel, 508.36, 45.43, -238.76, 0.6, 1.8); // vent C28
      C(M.steel, 511.96, 45.730000000000004, -239.96, 0.4, 2.4); // pipe C28
      B(M.steel, 507.36, 46.730000000000004, -234.56, 0.3, 4.4, 0.3); // mast C28
      beacon(507.36, 49.33, -234.56, M.neonPink, 0.760); // mast cap C28
      B(M.steel, 510.76, 45.13, -233.16, 6.0, 0.12, 0.12); // rail run C28
      B(M.steel, 507.76, 44.83, -233.16, 0.12, 0.9, 0.12); // rail post C28-0
      B(M.steel, 510.76, 44.83, -233.16, 0.12, 0.9, 0.12); // rail post C28-1
      B(M.steel, 513.76, 44.83, -233.16, 0.12, 0.9, 0.12); // rail post C28-2
    }
    if (clearOf(306.03, 325.29)) { // clutter C29
      B(M.armorDeck, 306.03, 30.04, 325.29, 2.11, 1.6, 2.06); // AC C29-0
      B(M.armorDeck, 309.22999999999996, 29.84, 326.39000000000004, 2.04, 1.2, 2.39); // AC C29-1
      C(M.steel, 303.63, 29.939999999999998, 323.69, 0.6, 1.8); // vent C29
      C(M.steel, 307.22999999999996, 30.24, 322.49, 0.4, 2.4); // pipe C29
      B(M.steel, 302.63, 31.24, 327.89000000000004, 0.3, 4.4, 0.3); // mast C29
      beacon(302.63, 33.839999999999996, 327.89000000000004, M.neonPink, 0.930); // mast cap C29
      B(M.steel, 306.03, 29.64, 329.29, 6.0, 0.12, 0.12); // rail run C29
      B(M.steel, 303.03, 29.34, 329.29, 0.12, 0.9, 0.12); // rail post C29-0
      B(M.steel, 306.03, 29.34, 329.29, 0.12, 0.9, 0.12); // rail post C29-1
      B(M.steel, 309.03, 29.34, 329.29, 0.12, 0.9, 0.12); // rail post C29-2
    }
    if (clearOf(-374.6, 353.9)) { // clutter C30
      B(M.armorDeck, -374.6, 59.12, 353.9, 3.27, 1.6, 2.86); // AC C30-0
      B(M.armorDeck, -371.40000000000003, 58.919999999999995, 355.0, 1.93, 1.2, 2.09); // AC C30-1
      C(M.steel, -377.0, 59.019999999999996, 352.29999999999995, 0.6, 1.8); // vent C30
      C(M.steel, -373.40000000000003, 59.32, 351.09999999999997, 0.4, 2.4); // pipe C30
      B(M.steel, -378.0, 60.32, 356.5, 0.3, 4.4, 0.3); // mast C30
      beacon(-378.0, 62.919999999999995, 356.5, M.neonPink, 0.100); // mast cap C30
      B(M.steel, -374.6, 58.72, 357.9, 6.0, 0.12, 0.12); // rail run C30
      B(M.steel, -377.6, 58.419999999999995, 357.9, 0.12, 0.9, 0.12); // rail post C30-0
      B(M.steel, -374.6, 58.419999999999995, 357.9, 0.12, 0.9, 0.12); // rail post C30-1
      B(M.steel, -371.6, 58.419999999999995, 357.9, 0.12, 0.9, 0.12); // rail post C30-2
    }
    if (clearOf(137.05, 323.72)) { // clutter C31
      B(M.armorDeck, 137.05, 42.06, 323.72, 3.8, 1.6, 2.68); // AC C31-0
      B(M.armorDeck, 140.25, 41.86, 324.82000000000005, 1.99, 1.2, 1.8); // AC C31-1
      C(M.steel, 134.65, 41.96, 322.12, 0.6, 1.8); // vent C31
      C(M.steel, 138.25, 42.260000000000005, 320.92, 0.4, 2.4); // pipe C31
      B(M.steel, 133.65, 43.260000000000005, 326.32000000000005, 0.3, 4.4, 0.3); // mast C31
      beacon(133.65, 45.86, 326.32000000000005, M.neonPink, 0.270); // mast cap C31
      B(M.steel, 137.05, 41.660000000000004, 327.72, 6.0, 0.12, 0.12); // rail run C31
      B(M.steel, 134.05, 41.36, 327.72, 0.12, 0.9, 0.12); // rail post C31-0
      B(M.steel, 137.05, 41.36, 327.72, 0.12, 0.9, 0.12); // rail post C31-1
      B(M.steel, 140.05, 41.36, 327.72, 0.12, 0.9, 0.12); // rail post C31-2
    }
    if (clearOf(263.04, -345.57)) { // clutter C32
      B(M.armorDeck, 263.04, 50.66, -345.57, 2.26, 1.6, 2.76); // AC C32-0
      B(M.armorDeck, 266.24, 50.459999999999994, -344.46999999999997, 1.8, 1.2, 2.28); // AC C32-1
      C(M.steel, 260.64000000000004, 50.559999999999995, -347.17, 0.6, 1.8); // vent C32
      C(M.steel, 264.24, 50.86, -348.37, 0.4, 2.4); // pipe C32
      B(M.steel, 259.64000000000004, 51.86, -342.96999999999997, 0.3, 4.4, 0.3); // mast C32
      beacon(259.64000000000004, 54.459999999999994, -342.96999999999997, M.neonPink, 0.440); // mast cap C32
      B(M.steel, 263.04, 50.26, -341.57, 6.0, 0.12, 0.12); // rail run C32
      B(M.steel, 260.04, 49.959999999999994, -341.57, 0.12, 0.9, 0.12); // rail post C32-0
      B(M.steel, 263.04, 49.959999999999994, -341.57, 0.12, 0.9, 0.12); // rail post C32-1
      B(M.steel, 266.04, 49.959999999999994, -341.57, 0.12, 0.9, 0.12); // rail post C32-2
    }
    if (clearOf(26.1, -485.63)) { // clutter C33
      B(M.armorDeck, 26.1, 70.13, -485.63, 3.71, 1.6, 2.04); // AC C33-0
      B(M.armorDeck, 29.3, 69.92999999999999, -484.53, 1.6, 1.2, 2.44); // AC C33-1
      C(M.steel, 23.700000000000003, 70.03, -487.23, 0.6, 1.8); // vent C33
      C(M.steel, 27.3, 70.33, -488.43, 0.4, 2.4); // pipe C33
      B(M.steel, 22.700000000000003, 71.33, -483.03, 0.3, 4.4, 0.3); // mast C33
      beacon(22.700000000000003, 73.92999999999999, -483.03, M.neonPink, 0.610); // mast cap C33
      B(M.steel, 26.1, 69.72999999999999, -481.63, 6.0, 0.12, 0.12); // rail run C33
      B(M.steel, 23.1, 69.42999999999999, -481.63, 0.12, 0.9, 0.12); // rail post C33-0
      B(M.steel, 26.1, 69.42999999999999, -481.63, 0.12, 0.9, 0.12); // rail post C33-1
      B(M.steel, 29.1, 69.42999999999999, -481.63, 0.12, 0.9, 0.12); // rail post C33-2
    }
    if (clearOf(-257.64, 501.56)) { // clutter C34
      B(M.armorDeck, -257.64, 59.04, 501.56, 2.72, 1.6, 2.57); // AC C34-0
      B(M.armorDeck, -254.44, 58.839999999999996, 502.66, 2.34, 1.2, 2.29); // AC C34-1
      C(M.steel, -260.03999999999996, 58.94, 499.96, 0.6, 1.8); // vent C34
      C(M.steel, -256.44, 59.24, 498.76, 0.4, 2.4); // pipe C34
      B(M.steel, -261.03999999999996, 60.24, 504.16, 0.3, 4.4, 0.3); // mast C34
      beacon(-261.03999999999996, 62.839999999999996, 504.16, M.neonPink, 0.780); // mast cap C34
      B(M.steel, -257.64, 58.64, 505.56, 6.0, 0.12, 0.12); // rail run C34
      B(M.steel, -260.64, 58.339999999999996, 505.56, 0.12, 0.9, 0.12); // rail post C34-0
      B(M.steel, -257.64, 58.339999999999996, 505.56, 0.12, 0.9, 0.12); // rail post C34-1
      B(M.steel, -254.64, 58.339999999999996, 505.56, 0.12, 0.9, 0.12); // rail post C34-2
    }
    if (clearOf(-466.57, -282.27)) { // clutter C35
      B(M.armorDeck, -466.57, 64.27000000000001, -282.27, 2.74, 1.6, 2.04); // AC C35-0
      B(M.armorDeck, -463.37, 64.07000000000001, -281.16999999999996, 1.96, 1.2, 2.11); // AC C35-1
      C(M.steel, -468.96999999999997, 64.17, -283.87, 0.6, 1.8); // vent C35
      C(M.steel, -465.37, 64.47, -285.07, 0.4, 2.4); // pipe C35
      B(M.steel, -469.96999999999997, 65.47, -279.66999999999996, 0.3, 4.4, 0.3); // mast C35
      beacon(-469.96999999999997, 68.07000000000001, -279.66999999999996, M.neonPink, 0.950); // mast cap C35
      B(M.steel, -466.57, 63.870000000000005, -278.27, 6.0, 0.12, 0.12); // rail run C35
      B(M.steel, -469.57, 63.57, -278.27, 0.12, 0.9, 0.12); // rail post C35-0
      B(M.steel, -466.57, 63.57, -278.27, 0.12, 0.9, 0.12); // rail post C35-1
      B(M.steel, -463.57, 63.57, -278.27, 0.12, 0.9, 0.12); // rail post C35-2
    }
    if (clearOf(289.2, -454.47)) { // clutter C36
      B(M.armorDeck, 289.2, 32.11, -454.47, 2.99, 1.6, 2.72); // AC C36-0
      B(M.armorDeck, 292.4, 31.91, -453.37, 1.94, 1.2, 2.39); // AC C36-1
      C(M.steel, 286.8, 32.01, -456.07000000000005, 0.6, 1.8); // vent C36
      C(M.steel, 290.4, 32.31, -457.27000000000004, 0.4, 2.4); // pipe C36
      B(M.steel, 285.8, 33.31, -451.87, 0.3, 4.4, 0.3); // mast C36
      beacon(285.8, 35.91, -451.87, M.neonPink, 0.120); // mast cap C36
      B(M.steel, 289.2, 31.71, -450.47, 6.0, 0.12, 0.12); // rail run C36
      B(M.steel, 286.2, 31.41, -450.47, 0.12, 0.9, 0.12); // rail post C36-0
      B(M.steel, 289.2, 31.41, -450.47, 0.12, 0.9, 0.12); // rail post C36-1
      B(M.steel, 292.2, 31.41, -450.47, 0.12, 0.9, 0.12); // rail post C36-2
    }
    if (clearOf(-71.65, 385.48)) { // clutter C37
      B(M.armorDeck, -71.65, 30.24, 385.48, 2.77, 1.6, 2.72); // AC C37-0
      B(M.armorDeck, -68.45, 30.04, 386.58000000000004, 2.02, 1.2, 1.72); // AC C37-1
      C(M.steel, -74.05000000000001, 30.139999999999997, 383.88, 0.6, 1.8); // vent C37
      C(M.steel, -70.45, 30.439999999999998, 382.68, 0.4, 2.4); // pipe C37
      B(M.steel, -75.05000000000001, 31.439999999999998, 388.08000000000004, 0.3, 4.4, 0.3); // mast C37
      beacon(-75.05000000000001, 34.04, 388.08000000000004, M.neonPink, 0.290); // mast cap C37
      B(M.steel, -71.65, 29.84, 389.48, 6.0, 0.12, 0.12); // rail run C37
      B(M.steel, -74.65, 29.54, 389.48, 0.12, 0.9, 0.12); // rail post C37-0
      B(M.steel, -71.65, 29.54, 389.48, 0.12, 0.9, 0.12); // rail post C37-1
      B(M.steel, -68.65, 29.54, 389.48, 0.12, 0.9, 0.12); // rail post C37-2
    }
    if (clearOf(490.88, 212.16)) { // clutter C38
      B(M.armorDeck, 490.88, 51.8, 212.16, 3.13, 1.6, 2.69); // AC C38-0
      B(M.armorDeck, 494.08, 51.599999999999994, 213.26, 2.01, 1.2, 2.38); // AC C38-1
      C(M.steel, 488.48, 51.699999999999996, 210.56, 0.6, 1.8); // vent C38
      C(M.steel, 492.08, 52.0, 209.35999999999999, 0.4, 2.4); // pipe C38
      B(M.steel, 487.48, 53.0, 214.76, 0.3, 4.4, 0.3); // mast C38
      beacon(487.48, 55.599999999999994, 214.76, M.neonPink, 0.460); // mast cap C38
      B(M.steel, 490.88, 51.4, 216.16, 6.0, 0.12, 0.12); // rail run C38
      B(M.steel, 487.88, 51.099999999999994, 216.16, 0.12, 0.9, 0.12); // rail post C38-0
      B(M.steel, 490.88, 51.099999999999994, 216.16, 0.12, 0.9, 0.12); // rail post C38-1
      B(M.steel, 493.88, 51.099999999999994, 216.16, 0.12, 0.9, 0.12); // rail post C38-2
    }
    if (clearOf(-571.4, -120.43)) { // clutter C39
      B(M.armorDeck, -571.4, 60.84, -120.43, 3.76, 1.6, 2.54); // AC C39-0
      B(M.armorDeck, -568.1999999999999, 60.64, -119.33000000000001, 1.62, 1.2, 1.67); // AC C39-1
      C(M.steel, -573.8, 60.74, -122.03, 0.6, 1.8); // vent C39
      C(M.steel, -570.1999999999999, 61.040000000000006, -123.23, 0.4, 2.4); // pipe C39
      B(M.steel, -574.8, 62.040000000000006, -117.83000000000001, 0.3, 4.4, 0.3); // mast C39
      beacon(-574.8, 64.64, -117.83000000000001, M.neonPink, 0.630); // mast cap C39
      B(M.steel, -571.4, 60.440000000000005, -116.43, 6.0, 0.12, 0.12); // rail run C39
      B(M.steel, -574.4, 60.14, -116.43, 0.12, 0.9, 0.12); // rail post C39-0
      B(M.steel, -571.4, 60.14, -116.43, 0.12, 0.9, 0.12); // rail post C39-1
      B(M.steel, -568.4, 60.14, -116.43, 0.12, 0.9, 0.12); // rail post C39-2
    }
  }

  // ===== GATEWAY ARCHES + PERIMETER SIGNAGE PYLONS (D>=2) =====
  if (D >= 2) {
    if (clearOf(-820.62, 94.85)) { // gateway arch G0
      K(-820.62, 94.85, 0, 37.13, 76.48, 10.0, { kind: 'gateway' });
      B(M.concrete, -835.19, 34.24, 94.85, 4.0, 68.48, 5.0, 0, true); // arch leg L G0
      B(M.concrete, -806.05, 34.24, 94.85, 4.0, 68.48, 5.0, 0, true); // arch leg R G0
      B(M.marbleDark, -835.19, 2.0, 94.85, 5.0, 4.0, 6.0, 0, true); // leg base L G0
      B(M.marbleDark, -806.05, 2.0, 94.85, 5.0, 4.0, 6.0, 0, true); // leg base R G0
      B(M.steel, -820.62, 68.48, 94.85, 33.13, 3.2, 5.4); // arch lintel G0
      B(M.glassDark, -820.62, 68.48, 94.85, 33.53, 1.8, 5.8); // lintel glazing G0
      B(M.neonCyan, -820.62, 70.48, 94.85, 29.13, 0.3, 0.3); // lintel tracer G0
      B(M.steel, -820.62, 65.48, 94.85, 29.13, 0.4, 0.4); // lintel soffit rail G0
      B(M.steel, -832.76, 67.08, 94.85, 0.3, 3.0, 0.3); // drop fin G0-0
      B(M.neonCyan, -832.76, 65.88, 94.85, 0.24, 0.9, 0.24); // drop light G0-0
      B(M.steel, -827.9, 67.08, 94.85, 0.3, 3.0, 0.3); // drop fin G0-1
      B(M.neonCyan, -827.9, 65.88, 94.85, 0.24, 0.9, 0.24); // drop light G0-1
      B(M.steel, -823.05, 67.08, 94.85, 0.3, 3.0, 0.3); // drop fin G0-2
      B(M.neonCyan, -823.05, 65.88, 94.85, 0.24, 0.9, 0.24); // drop light G0-2
      B(M.steel, -818.19, 67.08, 94.85, 0.3, 3.0, 0.3); // drop fin G0-3
      B(M.neonCyan, -818.19, 65.88, 94.85, 0.24, 0.9, 0.24); // drop light G0-3
      B(M.steel, -813.34, 67.08, 94.85, 0.3, 3.0, 0.3); // drop fin G0-4
      B(M.neonCyan, -813.34, 65.88, 94.85, 0.24, 0.9, 0.24); // drop light G0-4
      B(M.steel, -808.48, 67.08, 94.85, 0.3, 3.0, 0.3); // drop fin G0-5
      B(M.neonCyan, -808.48, 65.88, 94.85, 0.24, 0.9, 0.24); // drop light G0-5
      B(M.marble, -820.62, 71.08, 94.85, 11.65, 2.4, 2.0); // crown tablet G0
      B(M.neonCyan, -820.62, 72.48, 94.85, 10.49, 0.26, 0.26); // tablet tracer G0
      C(M.steel, -835.19, 71.48, 94.85, 0.8, 6.0); // finial L G0
      C(M.steel, -806.05, 71.48, 94.85, 0.8, 6.0); // finial R G0
      beacon(-835.19, 74.88, 94.85, M.neonCyan, 0.000); // finial cap L G0
      beacon(-806.05, 74.88, 94.85, M.neonCyan, 0.400); // finial cap R G0
      B(M.sidewalk, -820.62, 0.4, 94.85, 39.13, 0.8, 12.0); // apron G0
      B(M.laneDash, -827.90, 0.85, 94.85, 3.0, 0.1, 10.0); // apron dash L G0
      B(M.laneDash, -813.34, 0.85, 94.85, 3.0, 0.1, 10.0); // apron dash R G0
    }
    if (clearOf(-797.51, 54.46)) { // gateway arch G1
      K(-797.51, 54.46, 0, 45.83, 68.23, 10.0, { kind: 'gateway' });
      B(M.concrete, -816.42, 30.11, 54.46, 4.0, 60.23, 5.0, 0, true); // arch leg L G1
      B(M.concrete, -778.60, 30.11, 54.46, 4.0, 60.23, 5.0, 0, true); // arch leg R G1
      B(M.marbleDark, -816.42, 2.0, 54.46, 5.0, 4.0, 6.0, 0, true); // leg base L G1
      B(M.marbleDark, -778.60, 2.0, 54.46, 5.0, 4.0, 6.0, 0, true); // leg base R G1
      B(M.steel, -797.51, 60.23, 54.46, 41.83, 3.2, 5.4); // arch lintel G1
      B(M.glassDark, -797.51, 60.23, 54.46, 42.23, 1.8, 5.8); // lintel glazing G1
      B(M.neonGold, -797.51, 62.23, 54.46, 37.83, 0.3, 0.3); // lintel tracer G1
      B(M.steel, -797.51, 57.23, 54.46, 37.83, 0.4, 0.4); // lintel soffit rail G1
      B(M.steel, -813.27, 58.83, 54.46, 0.3, 3.0, 0.3); // drop fin G1-0
      B(M.neonGold, -813.27, 57.63, 54.46, 0.24, 0.9, 0.24); // drop light G1-0
      B(M.steel, -806.97, 58.83, 54.46, 0.3, 3.0, 0.3); // drop fin G1-1
      B(M.neonGold, -806.97, 57.63, 54.46, 0.24, 0.9, 0.24); // drop light G1-1
      B(M.steel, -800.66, 58.83, 54.46, 0.3, 3.0, 0.3); // drop fin G1-2
      B(M.neonGold, -800.66, 57.63, 54.46, 0.24, 0.9, 0.24); // drop light G1-2
      B(M.steel, -794.36, 58.83, 54.46, 0.3, 3.0, 0.3); // drop fin G1-3
      B(M.neonGold, -794.36, 57.63, 54.46, 0.24, 0.9, 0.24); // drop light G1-3
      B(M.steel, -788.05, 58.83, 54.46, 0.3, 3.0, 0.3); // drop fin G1-4
      B(M.neonGold, -788.05, 57.63, 54.46, 0.24, 0.9, 0.24); // drop light G1-4
      B(M.steel, -781.75, 58.83, 54.46, 0.3, 3.0, 0.3); // drop fin G1-5
      B(M.neonGold, -781.75, 57.63, 54.46, 0.24, 0.9, 0.24); // drop light G1-5
      B(M.marble, -797.51, 62.83, 54.46, 15.13, 2.4, 2.0); // crown tablet G1
      B(M.neonGold, -797.51, 64.23, 54.46, 13.62, 0.26, 0.26); // tablet tracer G1
      C(M.steel, -816.42, 63.23, 54.46, 0.8, 6.0); // finial L G1
      C(M.steel, -778.60, 63.23, 54.46, 0.8, 6.0); // finial R G1
      beacon(-816.42, 66.63, 54.46, M.neonGold, 0.290); // finial cap L G1
      beacon(-778.60, 66.63, 54.46, M.neonGold, 0.690); // finial cap R G1
      B(M.sidewalk, -797.51, 0.4, 54.46, 47.83, 0.8, 12.0); // apron G1
      B(M.laneDash, -806.97, 0.85, 54.46, 3.0, 0.1, 10.0); // apron dash L G1
      B(M.laneDash, -788.05, 0.85, 54.46, 3.0, 0.1, 10.0); // apron dash R G1
    }
    if (clearOf(-299.18, -307.41)) { // gateway arch G2
      K(-299.18, -307.41, 0, 34.10, 61.81, 10.0, { kind: 'gateway' });
      B(M.concrete, -312.23, 26.91, -307.41, 4.0, 53.81, 5.0, 0, true); // arch leg L G2
      B(M.concrete, -286.13, 26.91, -307.41, 4.0, 53.81, 5.0, 0, true); // arch leg R G2
      B(M.marbleDark, -312.23, 2.0, -307.41, 5.0, 4.0, 6.0, 0, true); // leg base L G2
      B(M.marbleDark, -286.13, 2.0, -307.41, 5.0, 4.0, 6.0, 0, true); // leg base R G2
      B(M.steel, -299.18, 53.81, -307.41, 30.10, 3.2, 5.4); // arch lintel G2
      B(M.glassDark, -299.18, 53.81, -307.41, 30.50, 1.8, 5.8); // lintel glazing G2
      B(M.neonPink, -299.18, 55.81, -307.41, 26.10, 0.3, 0.3); // lintel tracer G2
      B(M.steel, -299.18, 50.81, -307.41, 26.10, 0.4, 0.4); // lintel soffit rail G2
      B(M.steel, -310.06, 52.41, -307.41, 0.3, 3.0, 0.3); // drop fin G2-0
      B(M.neonPink, -310.06, 51.21, -307.41, 0.24, 0.9, 0.24); // drop light G2-0
      B(M.steel, -305.71, 52.41, -307.41, 0.3, 3.0, 0.3); // drop fin G2-1
      B(M.neonPink, -305.71, 51.21, -307.41, 0.24, 0.9, 0.24); // drop light G2-1
      B(M.steel, -301.35, 52.41, -307.41, 0.3, 3.0, 0.3); // drop fin G2-2
      B(M.neonPink, -301.35, 51.21, -307.41, 0.24, 0.9, 0.24); // drop light G2-2
      B(M.steel, -297.0, 52.41, -307.41, 0.3, 3.0, 0.3); // drop fin G2-3
      B(M.neonPink, -297.0, 51.21, -307.41, 0.24, 0.9, 0.24); // drop light G2-3
      B(M.steel, -292.65000000000003, 52.41, -307.41, 0.3, 3.0, 0.3); // drop fin G2-4
      B(M.neonPink, -292.65000000000003, 51.21, -307.41, 0.24, 0.9, 0.24); // drop light G2-4
      B(M.steel, -288.3, 52.41, -307.41, 0.3, 3.0, 0.3); // drop fin G2-5
      B(M.neonPink, -288.3, 51.21, -307.41, 0.24, 0.9, 0.24); // drop light G2-5
      B(M.marble, -299.18, 56.41, -307.41, 10.44, 2.4, 2.0); // crown tablet G2
      B(M.neonPink, -299.18, 57.81, -307.41, 9.4, 0.26, 0.26); // tablet tracer G2
      C(M.steel, -312.23, 56.81, -307.41, 0.8, 6.0); // finial L G2
      C(M.steel, -286.13, 56.81, -307.41, 0.8, 6.0); // finial R G2
      beacon(-312.23, 60.21, -307.41, M.neonPink, 0.580); // finial cap L G2
      beacon(-286.13, 60.21, -307.41, M.neonPink, 0.980); // finial cap R G2
      B(M.sidewalk, -299.18, 0.4, -307.41, 36.10, 0.8, 12.0); // apron G2
      B(M.laneDash, -305.70, 0.85, -307.41, 3.0, 0.1, 10.0); // apron dash L G2
      B(M.laneDash, -292.66, 0.85, -307.41, 3.0, 0.1, 10.0); // apron dash R G2
    }
    if (clearOf(410.69, -500.27)) { // gateway arch G3
      K(410.69, -500.27, 0, 33.72, 66.28, 10.0, { kind: 'gateway' });
      B(M.concrete, 397.83, 29.14, -500.27, 4.0, 58.28, 5.0, 0, true); // arch leg L G3
      B(M.concrete, 423.55, 29.14, -500.27, 4.0, 58.28, 5.0, 0, true); // arch leg R G3
      B(M.marbleDark, 397.83, 2.0, -500.27, 5.0, 4.0, 6.0, 0, true); // leg base L G3
      B(M.marbleDark, 423.55, 2.0, -500.27, 5.0, 4.0, 6.0, 0, true); // leg base R G3
      B(M.steel, 410.69, 58.28, -500.27, 29.72, 3.2, 5.4); // arch lintel G3
      B(M.glassDark, 410.69, 58.28, -500.27, 30.12, 1.8, 5.8); // lintel glazing G3
      B(M.neonGreen, 410.69, 60.28, -500.27, 25.72, 0.3, 0.3); // lintel tracer G3
      B(M.steel, 410.69, 55.28, -500.27, 25.72, 0.4, 0.4); // lintel soffit rail G3
      B(M.steel, 399.96999999999997, 56.88, -500.27, 0.3, 3.0, 0.3); // drop fin G3-0
      B(M.neonGreen, 399.96999999999997, 55.68, -500.27, 0.24, 0.9, 0.24); // drop light G3-0
      B(M.steel, 404.26, 56.88, -500.27, 0.3, 3.0, 0.3); // drop fin G3-1
      B(M.neonGreen, 404.26, 55.68, -500.27, 0.24, 0.9, 0.24); // drop light G3-1
      B(M.steel, 408.55, 56.88, -500.27, 0.3, 3.0, 0.3); // drop fin G3-2
      B(M.neonGreen, 408.55, 55.68, -500.27, 0.24, 0.9, 0.24); // drop light G3-2
      B(M.steel, 412.83, 56.88, -500.27, 0.3, 3.0, 0.3); // drop fin G3-3
      B(M.neonGreen, 412.83, 55.68, -500.27, 0.24, 0.9, 0.24); // drop light G3-3
      B(M.steel, 417.12, 56.88, -500.27, 0.3, 3.0, 0.3); // drop fin G3-4
      B(M.neonGreen, 417.12, 55.68, -500.27, 0.24, 0.9, 0.24); // drop light G3-4
      B(M.steel, 421.41, 56.88, -500.27, 0.3, 3.0, 0.3); // drop fin G3-5
      B(M.neonGreen, 421.41, 55.68, -500.27, 0.24, 0.9, 0.24); // drop light G3-5
      B(M.marble, 410.69, 60.88, -500.27, 10.29, 2.4, 2.0); // crown tablet G3
      B(M.neonGreen, 410.69, 62.28, -500.27, 9.26, 0.26, 0.26); // tablet tracer G3
      C(M.steel, 397.83, 61.28, -500.27, 0.8, 6.0); // finial L G3
      C(M.steel, 423.55, 61.28, -500.27, 0.8, 6.0); // finial R G3
      beacon(397.83, 64.68, -500.27, M.neonGreen, 0.870); // finial cap L G3
      beacon(423.55, 64.68, -500.27, M.neonGreen, 0.270); // finial cap R G3
      B(M.sidewalk, 410.69, 0.4, -500.27, 35.72, 0.8, 12.0); // apron G3
      B(M.laneDash, 404.26, 0.85, -500.27, 3.0, 0.1, 10.0); // apron dash L G3
      B(M.laneDash, 417.12, 0.85, -500.27, 3.0, 0.1, 10.0); // apron dash R G3
    }
    if (clearOf(121.49, 88.47)) { // gateway arch G4
      K(121.49, 88.47, 0, 42.57, 56.79, 10.0, { kind: 'gateway' });
      B(M.concrete, 104.20, 24.39, 88.47, 4.0, 48.79, 5.0, 0, true); // arch leg L G4
      B(M.concrete, 138.78, 24.39, 88.47, 4.0, 48.79, 5.0, 0, true); // arch leg R G4
      B(M.marbleDark, 104.20, 2.0, 88.47, 5.0, 4.0, 6.0, 0, true); // leg base L G4
      B(M.marbleDark, 138.78, 2.0, 88.47, 5.0, 4.0, 6.0, 0, true); // leg base R G4
      B(M.steel, 121.49, 48.79, 88.47, 38.57, 3.2, 5.4); // arch lintel G4
      B(M.glassDark, 121.49, 48.79, 88.47, 38.97, 1.8, 5.8); // lintel glazing G4
      B(M.neonOrange, 121.49, 50.79, 88.47, 34.57, 0.3, 0.3); // lintel tracer G4
      B(M.steel, 121.49, 45.79, 88.47, 34.57, 0.4, 0.4); // lintel soffit rail G4
      B(M.steel, 107.08999999999999, 47.39, 88.47, 0.3, 3.0, 0.3); // drop fin G4-0
      B(M.neonOrange, 107.08999999999999, 46.19, 88.47, 0.24, 0.9, 0.24); // drop light G4-0
      B(M.steel, 112.85, 47.39, 88.47, 0.3, 3.0, 0.3); // drop fin G4-1
      B(M.neonOrange, 112.85, 46.19, 88.47, 0.24, 0.9, 0.24); // drop light G4-1
      B(M.steel, 118.61, 47.39, 88.47, 0.3, 3.0, 0.3); // drop fin G4-2
      B(M.neonOrange, 118.61, 46.19, 88.47, 0.24, 0.9, 0.24); // drop light G4-2
      B(M.steel, 124.36999999999999, 47.39, 88.47, 0.3, 3.0, 0.3); // drop fin G4-3
      B(M.neonOrange, 124.36999999999999, 46.19, 88.47, 0.24, 0.9, 0.24); // drop light G4-3
      B(M.steel, 130.13, 47.39, 88.47, 0.3, 3.0, 0.3); // drop fin G4-4
      B(M.neonOrange, 130.13, 46.19, 88.47, 0.24, 0.9, 0.24); // drop light G4-4
      B(M.steel, 135.89, 47.39, 88.47, 0.3, 3.0, 0.3); // drop fin G4-5
      B(M.neonOrange, 135.89, 46.19, 88.47, 0.24, 0.9, 0.24); // drop light G4-5
      B(M.marble, 121.49, 51.39, 88.47, 13.83, 2.4, 2.0); // crown tablet G4
      B(M.neonOrange, 121.49, 52.79, 88.47, 12.45, 0.26, 0.26); // tablet tracer G4
      C(M.steel, 104.20, 51.79, 88.47, 0.8, 6.0); // finial L G4
      C(M.steel, 138.78, 51.79, 88.47, 0.8, 6.0); // finial R G4
      beacon(104.20, 55.19, 88.47, M.neonOrange, 0.160); // finial cap L G4
      beacon(138.78, 55.19, 88.47, M.neonOrange, 0.560); // finial cap R G4
      B(M.sidewalk, 121.49, 0.4, 88.47, 44.57, 0.8, 12.0); // apron G4
      B(M.laneDash, 112.85, 0.85, 88.47, 3.0, 0.1, 10.0); // apron dash L G4
      B(M.laneDash, 130.13, 0.85, 88.47, 3.0, 0.1, 10.0); // apron dash R G4
    }
    if (clearOf(135.3, -740.02)) { // gateway arch G5
      K(135.3, -740.02, 0, 40.55, 63.06, 10.0, { kind: 'gateway' });
      B(M.concrete, 119.03, 27.53, -740.02, 4.0, 55.06, 5.0, 0, true); // arch leg L G5
      B(M.concrete, 151.58, 27.53, -740.02, 4.0, 55.06, 5.0, 0, true); // arch leg R G5
      B(M.marbleDark, 119.03, 2.0, -740.02, 5.0, 4.0, 6.0, 0, true); // leg base L G5
      B(M.marbleDark, 151.58, 2.0, -740.02, 5.0, 4.0, 6.0, 0, true); // leg base R G5
      B(M.steel, 135.3, 55.06, -740.02, 36.55, 3.2, 5.4); // arch lintel G5
      B(M.glassDark, 135.3, 55.06, -740.02, 36.95, 1.8, 5.8); // lintel glazing G5
      B(M.neonPurple, 135.3, 57.06, -740.02, 32.55, 0.3, 0.3); // lintel tracer G5
      B(M.steel, 135.3, 52.06, -740.02, 32.55, 0.4, 0.4); // lintel soffit rail G5
      B(M.steel, 121.74000000000001, 53.66, -740.02, 0.3, 3.0, 0.3); // drop fin G5-0
      B(M.neonPurple, 121.74000000000001, 52.46, -740.02, 0.24, 0.9, 0.24); // drop light G5-0
      B(M.steel, 127.16000000000001, 53.66, -740.02, 0.3, 3.0, 0.3); // drop fin G5-1
      B(M.neonPurple, 127.16000000000001, 52.46, -740.02, 0.24, 0.9, 0.24); // drop light G5-1
      B(M.steel, 132.59, 53.66, -740.02, 0.3, 3.0, 0.3); // drop fin G5-2
      B(M.neonPurple, 132.59, 52.46, -740.02, 0.24, 0.9, 0.24); // drop light G5-2
      B(M.steel, 138.01000000000002, 53.66, -740.02, 0.3, 3.0, 0.3); // drop fin G5-3
      B(M.neonPurple, 138.01000000000002, 52.46, -740.02, 0.24, 0.9, 0.24); // drop light G5-3
      B(M.steel, 143.44, 53.66, -740.02, 0.3, 3.0, 0.3); // drop fin G5-4
      B(M.neonPurple, 143.44, 52.46, -740.02, 0.24, 0.9, 0.24); // drop light G5-4
      B(M.steel, 148.86, 53.66, -740.02, 0.3, 3.0, 0.3); // drop fin G5-5
      B(M.neonPurple, 148.86, 52.46, -740.02, 0.24, 0.9, 0.24); // drop light G5-5
      B(M.marble, 135.3, 57.66, -740.02, 13.02, 2.4, 2.0); // crown tablet G5
      B(M.neonPurple, 135.3, 59.06, -740.02, 11.72, 0.26, 0.26); // tablet tracer G5
      C(M.steel, 119.03, 58.06, -740.02, 0.8, 6.0); // finial L G5
      C(M.steel, 151.58, 58.06, -740.02, 0.8, 6.0); // finial R G5
      beacon(119.03, 61.46, -740.02, M.neonPurple, 0.450); // finial cap L G5
      beacon(151.58, 61.46, -740.02, M.neonPurple, 0.850); // finial cap R G5
      B(M.sidewalk, 135.3, 0.4, -740.02, 42.55, 0.8, 12.0); // apron G5
      B(M.laneDash, 127.16, 0.85, -740.02, 3.0, 0.1, 10.0); // apron dash L G5
      B(M.laneDash, 143.44, 0.85, -740.02, 3.0, 0.1, 10.0); // apron dash R G5
    }
    if (clearOf(377.88, 535.39)) { // gateway arch G6
      K(377.88, 535.39, 0, 37.98, 48.65, 10.0, { kind: 'gateway' });
      B(M.concrete, 362.89, 20.32, 535.39, 4.0, 40.65, 5.0, 0, true); // arch leg L G6
      B(M.concrete, 392.87, 20.32, 535.39, 4.0, 40.65, 5.0, 0, true); // arch leg R G6
      B(M.marbleDark, 362.89, 2.0, 535.39, 5.0, 4.0, 6.0, 0, true); // leg base L G6
      B(M.marbleDark, 392.87, 2.0, 535.39, 5.0, 4.0, 6.0, 0, true); // leg base R G6
      B(M.steel, 377.88, 40.65, 535.39, 33.98, 3.2, 5.4); // arch lintel G6
      B(M.glassDark, 377.88, 40.65, 535.39, 34.38, 1.8, 5.8); // lintel glazing G6
      B(M.neonCyan, 377.88, 42.65, 535.39, 29.98, 0.3, 0.3); // lintel tracer G6
      B(M.steel, 377.88, 37.65, 535.39, 29.98, 0.4, 0.4); // lintel soffit rail G6
      B(M.steel, 365.39, 39.25, 535.39, 0.3, 3.0, 0.3); // drop fin G6-0
      B(M.neonCyan, 365.39, 38.05, 535.39, 0.24, 0.9, 0.24); // drop light G6-0
      B(M.steel, 370.39, 39.25, 535.39, 0.3, 3.0, 0.3); // drop fin G6-1
      B(M.neonCyan, 370.39, 38.05, 535.39, 0.24, 0.9, 0.24); // drop light G6-1
      B(M.steel, 375.38, 39.25, 535.39, 0.3, 3.0, 0.3); // drop fin G6-2
      B(M.neonCyan, 375.38, 38.05, 535.39, 0.24, 0.9, 0.24); // drop light G6-2
      B(M.steel, 380.38, 39.25, 535.39, 0.3, 3.0, 0.3); // drop fin G6-3
      B(M.neonCyan, 380.38, 38.05, 535.39, 0.24, 0.9, 0.24); // drop light G6-3
      B(M.steel, 385.38, 39.25, 535.39, 0.3, 3.0, 0.3); // drop fin G6-4
      B(M.neonCyan, 385.38, 38.05, 535.39, 0.24, 0.9, 0.24); // drop light G6-4
      B(M.steel, 390.37, 39.25, 535.39, 0.3, 3.0, 0.3); // drop fin G6-5
      B(M.neonCyan, 390.37, 38.05, 535.39, 0.24, 0.9, 0.24); // drop light G6-5
      B(M.marble, 377.88, 43.25, 535.39, 11.99, 2.4, 2.0); // crown tablet G6
      B(M.neonCyan, 377.88, 44.65, 535.39, 10.79, 0.26, 0.26); // tablet tracer G6
      C(M.steel, 362.89, 43.65, 535.39, 0.8, 6.0); // finial L G6
      C(M.steel, 392.87, 43.65, 535.39, 0.8, 6.0); // finial R G6
      beacon(362.89, 47.05, 535.39, M.neonCyan, 0.740); // finial cap L G6
      beacon(392.87, 47.05, 535.39, M.neonCyan, 0.140); // finial cap R G6
      B(M.sidewalk, 377.88, 0.4, 535.39, 39.98, 0.8, 12.0); // apron G6
      B(M.laneDash, 370.38, 0.85, 535.39, 3.0, 0.1, 10.0); // apron dash L G6
      B(M.laneDash, 385.38, 0.85, 535.39, 3.0, 0.1, 10.0); // apron dash R G6
    }
    if (clearOf(828.86, 181.28)) { // gateway arch G7
      K(828.86, 181.28, 0, 47.00, 72.35, 10.0, { kind: 'gateway' });
      B(M.concrete, 809.36, 32.17, 181.28, 4.0, 64.35, 5.0, 0, true); // arch leg L G7
      B(M.concrete, 848.36, 32.17, 181.28, 4.0, 64.35, 5.0, 0, true); // arch leg R G7
      B(M.marbleDark, 809.36, 2.0, 181.28, 5.0, 4.0, 6.0, 0, true); // leg base L G7
      B(M.marbleDark, 848.36, 2.0, 181.28, 5.0, 4.0, 6.0, 0, true); // leg base R G7
      B(M.steel, 828.86, 64.35, 181.28, 43.00, 3.2, 5.4); // arch lintel G7
      B(M.glassDark, 828.86, 64.35, 181.28, 43.40, 1.8, 5.8); // lintel glazing G7
      B(M.neonGold, 828.86, 66.35, 181.28, 39.00, 0.3, 0.3); // lintel tracer G7
      B(M.steel, 828.86, 61.35, 181.28, 39.00, 0.4, 0.4); // lintel soffit rail G7
      B(M.steel, 812.61, 62.95, 181.28, 0.3, 3.0, 0.3); // drop fin G7-0
      B(M.neonGold, 812.61, 61.75, 181.28, 0.24, 0.9, 0.24); // drop light G7-0
      B(M.steel, 819.11, 62.95, 181.28, 0.3, 3.0, 0.3); // drop fin G7-1
      B(M.neonGold, 819.11, 61.75, 181.28, 0.24, 0.9, 0.24); // drop light G7-1
      B(M.steel, 825.61, 62.95, 181.28, 0.3, 3.0, 0.3); // drop fin G7-2
      B(M.neonGold, 825.61, 61.75, 181.28, 0.24, 0.9, 0.24); // drop light G7-2
      B(M.steel, 832.11, 62.95, 181.28, 0.3, 3.0, 0.3); // drop fin G7-3
      B(M.neonGold, 832.11, 61.75, 181.28, 0.24, 0.9, 0.24); // drop light G7-3
      B(M.steel, 838.61, 62.95, 181.28, 0.3, 3.0, 0.3); // drop fin G7-4
      B(M.neonGold, 838.61, 61.75, 181.28, 0.24, 0.9, 0.24); // drop light G7-4
      B(M.steel, 845.11, 62.95, 181.28, 0.3, 3.0, 0.3); // drop fin G7-5
      B(M.neonGold, 845.11, 61.75, 181.28, 0.24, 0.9, 0.24); // drop light G7-5
      B(M.marble, 828.86, 66.95, 181.28, 15.6, 2.4, 2.0); // crown tablet G7
      B(M.neonGold, 828.86, 68.35, 181.28, 14.04, 0.26, 0.26); // tablet tracer G7
      C(M.steel, 809.36, 67.35, 181.28, 0.8, 6.0); // finial L G7
      C(M.steel, 848.36, 67.35, 181.28, 0.8, 6.0); // finial R G7
      beacon(809.36, 70.75, 181.28, M.neonGold, 0.030); // finial cap L G7
      beacon(848.36, 70.75, 181.28, M.neonGold, 0.430); // finial cap R G7
      B(M.sidewalk, 828.86, 0.4, 181.28, 49.00, 0.8, 12.0); // apron G7
      B(M.laneDash, 819.11, 0.85, 181.28, 3.0, 0.1, 10.0); // apron dash L G7
      B(M.laneDash, 838.61, 0.85, 181.28, 3.0, 0.1, 10.0); // apron dash R G7
    }
    if (clearOf(-38.01, -375.78)) { // gateway arch G8
      K(-38.01, -375.78, 0, 43.90, 58.65, 10.0, { kind: 'gateway' });
      B(M.concrete, -55.96, 25.32, -375.78, 4.0, 50.65, 5.0, 0, true); // arch leg L G8
      B(M.concrete, -20.06, 25.32, -375.78, 4.0, 50.65, 5.0, 0, true); // arch leg R G8
      B(M.marbleDark, -55.96, 2.0, -375.78, 5.0, 4.0, 6.0, 0, true); // leg base L G8
      B(M.marbleDark, -20.06, 2.0, -375.78, 5.0, 4.0, 6.0, 0, true); // leg base R G8
      B(M.steel, -38.01, 50.65, -375.78, 39.90, 3.2, 5.4); // arch lintel G8
      B(M.glassDark, -38.01, 50.65, -375.78, 40.30, 1.8, 5.8); // lintel glazing G8
      B(M.neonPink, -38.01, 52.65, -375.78, 35.90, 0.3, 0.3); // lintel tracer G8
      B(M.steel, -38.01, 47.65, -375.78, 35.90, 0.4, 0.4); // lintel soffit rail G8
      B(M.steel, -52.97, 49.25, -375.78, 0.3, 3.0, 0.3); // drop fin G8-0
      B(M.neonPink, -52.97, 48.05, -375.78, 0.24, 0.9, 0.24); // drop light G8-0
      B(M.steel, -46.98, 49.25, -375.78, 0.3, 3.0, 0.3); // drop fin G8-1
      B(M.neonPink, -46.98, 48.05, -375.78, 0.24, 0.9, 0.24); // drop light G8-1
      B(M.steel, -41.0, 49.25, -375.78, 0.3, 3.0, 0.3); // drop fin G8-2
      B(M.neonPink, -41.0, 48.05, -375.78, 0.24, 0.9, 0.24); // drop light G8-2
      B(M.steel, -35.019999999999996, 49.25, -375.78, 0.3, 3.0, 0.3); // drop fin G8-3
      B(M.neonPink, -35.019999999999996, 48.05, -375.78, 0.24, 0.9, 0.24); // drop light G8-3
      B(M.steel, -29.029999999999998, 49.25, -375.78, 0.3, 3.0, 0.3); // drop fin G8-4
      B(M.neonPink, -29.029999999999998, 48.05, -375.78, 0.24, 0.9, 0.24); // drop light G8-4
      B(M.steel, -23.049999999999997, 49.25, -375.78, 0.3, 3.0, 0.3); // drop fin G8-5
      B(M.neonPink, -23.049999999999997, 48.05, -375.78, 0.24, 0.9, 0.24); // drop light G8-5
      B(M.marble, -38.01, 53.25, -375.78, 14.36, 2.4, 2.0); // crown tablet G8
      B(M.neonPink, -38.01, 54.65, -375.78, 12.92, 0.26, 0.26); // tablet tracer G8
      C(M.steel, -55.96, 53.65, -375.78, 0.8, 6.0); // finial L G8
      C(M.steel, -20.06, 53.65, -375.78, 0.8, 6.0); // finial R G8
      beacon(-55.96, 57.05, -375.78, M.neonPink, 0.320); // finial cap L G8
      beacon(-20.06, 57.05, -375.78, M.neonPink, 0.720); // finial cap R G8
      B(M.sidewalk, -38.01, 0.4, -375.78, 45.90, 0.8, 12.0); // apron G8
      B(M.laneDash, -46.98, 0.85, -375.78, 3.0, 0.1, 10.0); // apron dash L G8
      B(M.laneDash, -29.03, 0.85, -375.78, 3.0, 0.1, 10.0); // apron dash R G8
    }
    if (clearOf(751.15, 270.43)) { // gateway arch G9
      K(751.15, 270.43, 0, 40.13, 52.95, 10.0, { kind: 'gateway' });
      B(M.concrete, 735.08, 22.48, 270.43, 4.0, 44.95, 5.0, 0, true); // arch leg L G9
      B(M.concrete, 767.22, 22.48, 270.43, 4.0, 44.95, 5.0, 0, true); // arch leg R G9
      B(M.marbleDark, 735.08, 2.0, 270.43, 5.0, 4.0, 6.0, 0, true); // leg base L G9
      B(M.marbleDark, 767.22, 2.0, 270.43, 5.0, 4.0, 6.0, 0, true); // leg base R G9
      B(M.steel, 751.15, 44.95, 270.43, 36.13, 3.2, 5.4); // arch lintel G9
      B(M.glassDark, 751.15, 44.95, 270.43, 36.53, 1.8, 5.8); // lintel glazing G9
      B(M.neonGreen, 751.15, 46.95, 270.43, 32.13, 0.3, 0.3); // lintel tracer G9
      B(M.steel, 751.15, 41.95, 270.43, 32.13, 0.4, 0.4); // lintel soffit rail G9
      B(M.steel, 737.76, 43.55, 270.43, 0.3, 3.0, 0.3); // drop fin G9-0
      B(M.neonGreen, 737.76, 42.35, 270.43, 0.24, 0.9, 0.24); // drop light G9-0
      B(M.steel, 743.12, 43.55, 270.43, 0.3, 3.0, 0.3); // drop fin G9-1
      B(M.neonGreen, 743.12, 42.35, 270.43, 0.24, 0.9, 0.24); // drop light G9-1
      B(M.steel, 748.47, 43.55, 270.43, 0.3, 3.0, 0.3); // drop fin G9-2
      B(M.neonGreen, 748.47, 42.35, 270.43, 0.24, 0.9, 0.24); // drop light G9-2
      B(M.steel, 753.8299999999999, 43.55, 270.43, 0.3, 3.0, 0.3); // drop fin G9-3
      B(M.neonGreen, 753.8299999999999, 42.35, 270.43, 0.24, 0.9, 0.24); // drop light G9-3
      B(M.steel, 759.18, 43.55, 270.43, 0.3, 3.0, 0.3); // drop fin G9-4
      B(M.neonGreen, 759.18, 42.35, 270.43, 0.24, 0.9, 0.24); // drop light G9-4
      B(M.steel, 764.54, 43.55, 270.43, 0.3, 3.0, 0.3); // drop fin G9-5
      B(M.neonGreen, 764.54, 42.35, 270.43, 0.24, 0.9, 0.24); // drop light G9-5
      B(M.marble, 751.15, 47.55, 270.43, 12.85, 2.4, 2.0); // crown tablet G9
      B(M.neonGreen, 751.15, 48.95, 270.43, 11.57, 0.26, 0.26); // tablet tracer G9
      C(M.steel, 735.08, 47.95, 270.43, 0.8, 6.0); // finial L G9
      C(M.steel, 767.22, 47.95, 270.43, 0.8, 6.0); // finial R G9
      beacon(735.08, 51.35, 270.43, M.neonGreen, 0.610); // finial cap L G9
      beacon(767.22, 51.35, 270.43, M.neonGreen, 0.010); // finial cap R G9
      B(M.sidewalk, 751.15, 0.4, 270.43, 42.13, 0.8, 12.0); // apron G9
      B(M.laneDash, 743.12, 0.85, 270.43, 3.0, 0.1, 10.0); // apron dash L G9
      B(M.laneDash, 759.18, 0.85, 270.43, 3.0, 0.1, 10.0); // apron dash R G9
    }
    if (clearOf(-827.49, -440.96)) { // gateway arch G10
      K(-827.49, -440.96, 0, 36.99, 49.83, 10.0, { kind: 'gateway' });
      B(M.concrete, -841.99, 20.91, -440.96, 4.0, 41.83, 5.0, 0, true); // arch leg L G10
      B(M.concrete, -813.00, 20.91, -440.96, 4.0, 41.83, 5.0, 0, true); // arch leg R G10
      B(M.marbleDark, -841.99, 2.0, -440.96, 5.0, 4.0, 6.0, 0, true); // leg base L G10
      B(M.marbleDark, -813.00, 2.0, -440.96, 5.0, 4.0, 6.0, 0, true); // leg base R G10
      B(M.steel, -827.49, 41.83, -440.96, 32.99, 3.2, 5.4); // arch lintel G10
      B(M.glassDark, -827.49, 41.83, -440.96, 33.39, 1.8, 5.8); // lintel glazing G10
      B(M.neonOrange, -827.49, 43.83, -440.96, 28.99, 0.3, 0.3); // lintel tracer G10
      B(M.steel, -827.49, 38.83, -440.96, 28.99, 0.4, 0.4); // lintel soffit rail G10
      B(M.steel, -839.57, 40.43, -440.96, 0.3, 3.0, 0.3); // drop fin G10-0
      B(M.neonOrange, -839.57, 39.23, -440.96, 0.24, 0.9, 0.24); // drop light G10-0
      B(M.steel, -834.74, 40.43, -440.96, 0.3, 3.0, 0.3); // drop fin G10-1
      B(M.neonOrange, -834.74, 39.23, -440.96, 0.24, 0.9, 0.24); // drop light G10-1
      B(M.steel, -829.91, 40.43, -440.96, 0.3, 3.0, 0.3); // drop fin G10-2
      B(M.neonOrange, -829.91, 39.23, -440.96, 0.24, 0.9, 0.24); // drop light G10-2
      B(M.steel, -825.07, 40.43, -440.96, 0.3, 3.0, 0.3); // drop fin G10-3
      B(M.neonOrange, -825.07, 39.23, -440.96, 0.24, 0.9, 0.24); // drop light G10-3
      B(M.steel, -820.24, 40.43, -440.96, 0.3, 3.0, 0.3); // drop fin G10-4
      B(M.neonOrange, -820.24, 39.23, -440.96, 0.24, 0.9, 0.24); // drop light G10-4
      B(M.steel, -815.41, 40.43, -440.96, 0.3, 3.0, 0.3); // drop fin G10-5
      B(M.neonOrange, -815.41, 39.23, -440.96, 0.24, 0.9, 0.24); // drop light G10-5
      B(M.marble, -827.49, 44.43, -440.96, 11.6, 2.4, 2.0); // crown tablet G10
      B(M.neonOrange, -827.49, 45.83, -440.96, 10.44, 0.26, 0.26); // tablet tracer G10
      C(M.steel, -841.99, 44.83, -440.96, 0.8, 6.0); // finial L G10
      C(M.steel, -813.00, 44.83, -440.96, 0.8, 6.0); // finial R G10
      beacon(-841.99, 48.23, -440.96, M.neonOrange, 0.900); // finial cap L G10
      beacon(-813.00, 48.23, -440.96, M.neonOrange, 0.300); // finial cap R G10
      B(M.sidewalk, -827.49, 0.4, -440.96, 38.99, 0.8, 12.0); // apron G10
      B(M.laneDash, -834.74, 0.85, -440.96, 3.0, 0.1, 10.0); // apron dash L G10
      B(M.laneDash, -820.24, 0.85, -440.96, 3.0, 0.1, 10.0); // apron dash R G10
    }
    if (clearOf(467.8, -105.03)) { // gateway arch G11
      K(467.8, -105.03, 0, 42.19, 66.26, 10.0, { kind: 'gateway' });
      B(M.concrete, 450.71, 29.13, -105.03, 4.0, 58.26, 5.0, 0, true); // arch leg L G11
      B(M.concrete, 484.89, 29.13, -105.03, 4.0, 58.26, 5.0, 0, true); // arch leg R G11
      B(M.marbleDark, 450.71, 2.0, -105.03, 5.0, 4.0, 6.0, 0, true); // leg base L G11
      B(M.marbleDark, 484.89, 2.0, -105.03, 5.0, 4.0, 6.0, 0, true); // leg base R G11
      B(M.steel, 467.8, 58.26, -105.03, 38.19, 3.2, 5.4); // arch lintel G11
      B(M.glassDark, 467.8, 58.26, -105.03, 38.59, 1.8, 5.8); // lintel glazing G11
      B(M.neonPurple, 467.8, 60.26, -105.03, 34.19, 0.3, 0.3); // lintel tracer G11
      B(M.steel, 467.8, 55.26, -105.03, 34.19, 0.4, 0.4); // lintel soffit rail G11
      B(M.steel, 453.55, 56.86, -105.03, 0.3, 3.0, 0.3); // drop fin G11-0
      B(M.neonPurple, 453.55, 55.66, -105.03, 0.24, 0.9, 0.24); // drop light G11-0
      B(M.steel, 459.25, 56.86, -105.03, 0.3, 3.0, 0.3); // drop fin G11-1
      B(M.neonPurple, 459.25, 55.66, -105.03, 0.24, 0.9, 0.24); // drop light G11-1
      B(M.steel, 464.95, 56.86, -105.03, 0.3, 3.0, 0.3); // drop fin G11-2
      B(M.neonPurple, 464.95, 55.66, -105.03, 0.24, 0.9, 0.24); // drop light G11-2
      B(M.steel, 470.65000000000003, 56.86, -105.03, 0.3, 3.0, 0.3); // drop fin G11-3
      B(M.neonPurple, 470.65000000000003, 55.66, -105.03, 0.24, 0.9, 0.24); // drop light G11-3
      B(M.steel, 476.35, 56.86, -105.03, 0.3, 3.0, 0.3); // drop fin G11-4
      B(M.neonPurple, 476.35, 55.66, -105.03, 0.24, 0.9, 0.24); // drop light G11-4
      B(M.steel, 482.05, 56.86, -105.03, 0.3, 3.0, 0.3); // drop fin G11-5
      B(M.neonPurple, 482.05, 55.66, -105.03, 0.24, 0.9, 0.24); // drop light G11-5
      B(M.marble, 467.8, 60.86, -105.03, 13.68, 2.4, 2.0); // crown tablet G11
      B(M.neonPurple, 467.8, 62.26, -105.03, 12.31, 0.26, 0.26); // tablet tracer G11
      C(M.steel, 450.71, 61.26, -105.03, 0.8, 6.0); // finial L G11
      C(M.steel, 484.89, 61.26, -105.03, 0.8, 6.0); // finial R G11
      beacon(450.71, 64.66, -105.03, M.neonPurple, 0.190); // finial cap L G11
      beacon(484.89, 64.66, -105.03, M.neonPurple, 0.590); // finial cap R G11
      B(M.sidewalk, 467.8, 0.4, -105.03, 44.19, 0.8, 12.0); // apron G11
      B(M.laneDash, 459.25, 0.85, -105.03, 3.0, 0.1, 10.0); // apron dash L G11
      B(M.laneDash, 476.35, 0.85, -105.03, 3.0, 0.1, 10.0); // apron dash R G11
    }
  }

  // ===== EXTENDED ROOFTOP CLUTTER PACKS (D>=1) =====
  if (D >= 1) {
    if (clearOf(-256.56, -37.63)) { // clutter C40
      B(M.armorDeck, -256.56, 48.74, -37.63, 2.61, 1.6, 2.37); // AC C40-0
      B(M.concrete, -253.76, 48.34, -39.03, 2.2, 1.2, 1.8); // penthouse C40
      B(M.glassDark, -253.76, 48.64, -39.03, 2.4, 0.7, 2.0); // penthouse glazing C40
      C(M.steel, -258.76, 48.64, -35.830000000000005, 0.6, 1.8); // vent C40
      B(M.steel, -257.56, 49.74, -40.63, 0.3, 4.0, 0.3); // mast C40
      beacon(-257.56, 52.14, -40.63, M.neonOrange, 0.400); // mast cap C40
      B(M.steel, -256.56, 48.34, -41.830000000000005, 6.4, 0.12, 0.12); // rail run C40
      B(M.steel, -259.76, 48.04, -41.830000000000005, 0.12, 0.9, 0.12); // rail post C40-0
      B(M.steel, -256.56, 48.04, -41.830000000000005, 0.12, 0.9, 0.12); // rail post C40-1
      B(M.steel, -253.35999999999999, 48.04, -41.830000000000005, 0.12, 0.9, 0.12); // rail post C40-2
      S(M.lampGlow, -252.96, 49.34, -35.230000000000004, 0.7, 0.7, 0.7); // roof lamp C40
    }
    if (clearOf(-83.39, 628.56)) { // clutter C41
      B(M.armorDeck, -83.39, 45.33, 628.56, 3.81, 1.6, 2.96); // AC C41-0
      B(M.concrete, -80.59, 44.93, 627.16, 2.2, 1.2, 1.8); // penthouse C41
      B(M.glassDark, -80.59, 45.23, 627.16, 2.4, 0.7, 2.0); // penthouse glazing C41
      C(M.steel, -85.59, 45.23, 630.3599999999999, 0.6, 1.8); // vent C41
      B(M.steel, -84.39, 46.33, 625.56, 0.3, 4.0, 0.3); // mast C41
      beacon(-84.39, 48.73, 625.56, M.neonOrange, 0.510); // mast cap C41
      B(M.steel, -83.39, 44.93, 624.3599999999999, 6.4, 0.12, 0.12); // rail run C41
      B(M.steel, -86.59, 44.629999999999995, 624.3599999999999, 0.12, 0.9, 0.12); // rail post C41-0
      B(M.steel, -83.39, 44.629999999999995, 624.3599999999999, 0.12, 0.9, 0.12); // rail post C41-1
      B(M.steel, -80.19, 44.629999999999995, 624.3599999999999, 0.12, 0.9, 0.12); // rail post C41-2
      S(M.lampGlow, -79.79, 45.93, 630.9599999999999, 0.7, 0.7, 0.7); // roof lamp C41
    }
    if (clearOf(-526.81, -118.82)) { // clutter C42
      B(M.armorDeck, -526.81, 58.71, -118.82, 2.49, 1.6, 2.07); // AC C42-0
      B(M.concrete, -524.01, 58.31, -120.22, 2.2, 1.2, 1.8); // penthouse C42
      B(M.glassDark, -524.01, 58.61, -120.22, 2.4, 0.7, 2.0); // penthouse glazing C42
      C(M.steel, -529.01, 58.61, -117.02, 0.6, 1.8); // vent C42
      B(M.steel, -527.81, 59.71, -121.82, 0.3, 4.0, 0.3); // mast C42
      beacon(-527.81, 62.11, -121.82, M.neonOrange, 0.620); // mast cap C42
      B(M.steel, -526.81, 58.31, -123.02, 6.4, 0.12, 0.12); // rail run C42
      B(M.steel, -530.01, 58.01, -123.02, 0.12, 0.9, 0.12); // rail post C42-0
      B(M.steel, -526.81, 58.01, -123.02, 0.12, 0.9, 0.12); // rail post C42-1
      B(M.steel, -523.61, 58.01, -123.02, 0.12, 0.9, 0.12); // rail post C42-2
      S(M.lampGlow, -523.2099999999999, 59.31, -116.41999999999999, 0.7, 0.7, 0.7); // roof lamp C42
    }
    if (clearOf(364.11, -98.12)) { // clutter C43
      B(M.armorDeck, 364.11, 61.48, -98.12, 3.37, 1.6, 2.47); // AC C43-0
      B(M.concrete, 366.91, 61.08, -99.52000000000001, 2.2, 1.2, 1.8); // penthouse C43
      B(M.glassDark, 366.91, 61.379999999999995, -99.52000000000001, 2.4, 0.7, 2.0); // penthouse glazing C43
      C(M.steel, 361.91, 61.379999999999995, -96.32000000000001, 0.6, 1.8); // vent C43
      B(M.steel, 363.11, 62.48, -101.12, 0.3, 4.0, 0.3); // mast C43
      beacon(363.11, 64.88, -101.12, M.neonOrange, 0.730); // mast cap C43
      B(M.steel, 364.11, 61.08, -102.32000000000001, 6.4, 0.12, 0.12); // rail run C43
      B(M.steel, 360.91, 60.779999999999994, -102.32000000000001, 0.12, 0.9, 0.12); // rail post C43-0
      B(M.steel, 364.11, 60.779999999999994, -102.32000000000001, 0.12, 0.9, 0.12); // rail post C43-1
      B(M.steel, 367.31, 60.779999999999994, -102.32000000000001, 0.12, 0.9, 0.12); // rail post C43-2
      S(M.lampGlow, 367.71000000000004, 62.08, -95.72, 0.7, 0.7, 0.7); // roof lamp C43
    }
    if (clearOf(604.74, -94.03)) { // clutter C44
      B(M.armorDeck, 604.74, 31.64, -94.03, 2.98, 1.6, 2.3); // AC C44-0
      B(M.concrete, 607.54, 31.240000000000002, -95.43, 2.2, 1.2, 1.8); // penthouse C44
      B(M.glassDark, 607.54, 31.54, -95.43, 2.4, 0.7, 2.0); // penthouse glazing C44
      C(M.steel, 602.54, 31.54, -92.23, 0.6, 1.8); // vent C44
      B(M.steel, 603.74, 32.64, -97.03, 0.3, 4.0, 0.3); // mast C44
      beacon(603.74, 35.04, -97.03, M.neonOrange, 0.840); // mast cap C44
      B(M.steel, 604.74, 31.240000000000002, -98.23, 6.4, 0.12, 0.12); // rail run C44
      B(M.steel, 601.54, 30.94, -98.23, 0.12, 0.9, 0.12); // rail post C44-0
      B(M.steel, 604.74, 30.94, -98.23, 0.12, 0.9, 0.12); // rail post C44-1
      B(M.steel, 607.9399999999999, 30.94, -98.23, 0.12, 0.9, 0.12); // rail post C44-2
      S(M.lampGlow, 608.34, 32.24, -91.63, 0.7, 0.7, 0.7); // roof lamp C44
    }
    if (clearOf(312.42, 305.52)) { // clutter C45
      B(M.armorDeck, 312.42, 35.16, 305.52, 3.42, 1.6, 2.78); // AC C45-0
      B(M.concrete, 315.22, 34.76, 304.12, 2.2, 1.2, 1.8); // penthouse C45
      B(M.glassDark, 315.22, 35.059999999999995, 304.12, 2.4, 0.7, 2.0); // penthouse glazing C45
      C(M.steel, 310.22, 35.059999999999995, 307.32, 0.6, 1.8); // vent C45
      B(M.steel, 311.42, 36.16, 302.52, 0.3, 4.0, 0.3); // mast C45
      beacon(311.42, 38.559999999999995, 302.52, M.neonOrange, 0.950); // mast cap C45
      B(M.steel, 312.42, 34.76, 301.32, 6.4, 0.12, 0.12); // rail run C45
      B(M.steel, 309.22, 34.459999999999994, 301.32, 0.12, 0.9, 0.12); // rail post C45-0
      B(M.steel, 312.42, 34.459999999999994, 301.32, 0.12, 0.9, 0.12); // rail post C45-1
      B(M.steel, 315.62, 34.459999999999994, 301.32, 0.12, 0.9, 0.12); // rail post C45-2
      S(M.lampGlow, 316.02000000000004, 35.76, 307.91999999999996, 0.7, 0.7, 0.7); // roof lamp C45
    }
    if (clearOf(531.53, 225.25)) { // clutter C46
      B(M.armorDeck, 531.53, 25.33, 225.25, 2.43, 1.6, 2.4); // AC C46-0
      B(M.concrete, 534.3299999999999, 24.93, 223.85, 2.2, 1.2, 1.8); // penthouse C46
      B(M.glassDark, 534.3299999999999, 25.229999999999997, 223.85, 2.4, 0.7, 2.0); // penthouse glazing C46
      C(M.steel, 529.3299999999999, 25.229999999999997, 227.05, 0.6, 1.8); // vent C46
      B(M.steel, 530.53, 26.33, 222.25, 0.3, 4.0, 0.3); // mast C46
      beacon(530.53, 28.729999999999997, 222.25, M.neonOrange, 0.060); // mast cap C46
      B(M.steel, 531.53, 24.93, 221.05, 6.4, 0.12, 0.12); // rail run C46
      B(M.steel, 528.3299999999999, 24.63, 221.05, 0.12, 0.9, 0.12); // rail post C46-0
      B(M.steel, 531.53, 24.63, 221.05, 0.12, 0.9, 0.12); // rail post C46-1
      B(M.steel, 534.7299999999999, 24.63, 221.05, 0.12, 0.9, 0.12); // rail post C46-2
      S(M.lampGlow, 535.13, 25.93, 227.65, 0.7, 0.7, 0.7); // roof lamp C46
    }
    if (clearOf(57.08, -343.33)) { // clutter C47
      B(M.armorDeck, 57.08, 51.13, -343.33, 3.69, 1.6, 2.2); // AC C47-0
      B(M.concrete, 59.879999999999995, 50.730000000000004, -344.72999999999996, 2.2, 1.2, 1.8); // penthouse C47
      B(M.glassDark, 59.879999999999995, 51.03, -344.72999999999996, 2.4, 0.7, 2.0); // penthouse glazing C47
      C(M.steel, 54.879999999999995, 51.03, -341.53, 0.6, 1.8); // vent C47
      B(M.steel, 56.08, 52.13, -346.33, 0.3, 4.0, 0.3); // mast C47
      beacon(56.08, 54.53, -346.33, M.neonOrange, 0.170); // mast cap C47
      B(M.steel, 57.08, 50.730000000000004, -347.53, 6.4, 0.12, 0.12); // rail run C47
      B(M.steel, 53.879999999999995, 50.43, -347.53, 0.12, 0.9, 0.12); // rail post C47-0
      B(M.steel, 57.08, 50.43, -347.53, 0.12, 0.9, 0.12); // rail post C47-1
      B(M.steel, 60.279999999999994, 50.43, -347.53, 0.12, 0.9, 0.12); // rail post C47-2
      S(M.lampGlow, 60.68, 51.730000000000004, -340.93, 0.7, 0.7, 0.7); // roof lamp C47
    }
    if (clearOf(-450.16, 260.21)) { // clutter C48
      B(M.armorDeck, -450.16, 45.34, 260.21, 2.69, 1.6, 2.53); // AC C48-0
      B(M.concrete, -447.36, 44.940000000000005, 258.81, 2.2, 1.2, 1.8); // penthouse C48
      B(M.glassDark, -447.36, 45.24, 258.81, 2.4, 0.7, 2.0); // penthouse glazing C48
      C(M.steel, -452.36, 45.24, 262.01, 0.6, 1.8); // vent C48
      B(M.steel, -451.16, 46.34, 257.21, 0.3, 4.0, 0.3); // mast C48
      beacon(-451.16, 48.74, 257.21, M.neonOrange, 0.280); // mast cap C48
      B(M.steel, -450.16, 44.940000000000005, 256.01, 6.4, 0.12, 0.12); // rail run C48
      B(M.steel, -453.36, 44.64, 256.01, 0.12, 0.9, 0.12); // rail post C48-0
      B(M.steel, -450.16, 44.64, 256.01, 0.12, 0.9, 0.12); // rail post C48-1
      B(M.steel, -446.96000000000004, 44.64, 256.01, 0.12, 0.9, 0.12); // rail post C48-2
      S(M.lampGlow, -446.56, 45.940000000000005, 262.60999999999996, 0.7, 0.7, 0.7); // roof lamp C48
    }
    if (clearOf(559.76, 185.32)) { // clutter C49
      B(M.armorDeck, 559.76, 46.88, 185.32, 3.03, 1.6, 2.3); // AC C49-0
      B(M.concrete, 562.56, 46.480000000000004, 183.92, 2.2, 1.2, 1.8); // penthouse C49
      B(M.glassDark, 562.56, 46.78, 183.92, 2.4, 0.7, 2.0); // penthouse glazing C49
      C(M.steel, 557.56, 46.78, 187.12, 0.6, 1.8); // vent C49
      B(M.steel, 558.76, 47.88, 182.32, 0.3, 4.0, 0.3); // mast C49
      beacon(558.76, 50.28, 182.32, M.neonOrange, 0.390); // mast cap C49
      B(M.steel, 559.76, 46.480000000000004, 181.12, 6.4, 0.12, 0.12); // rail run C49
      B(M.steel, 556.56, 46.18, 181.12, 0.12, 0.9, 0.12); // rail post C49-0
      B(M.steel, 559.76, 46.18, 181.12, 0.12, 0.9, 0.12); // rail post C49-1
      B(M.steel, 562.9599999999999, 46.18, 181.12, 0.12, 0.9, 0.12); // rail post C49-2
      S(M.lampGlow, 563.36, 47.480000000000004, 187.72, 0.7, 0.7, 0.7); // roof lamp C49
    }
    if (clearOf(56.92, -403.69)) { // clutter C50
      B(M.armorDeck, 56.92, 46.92, -403.69, 2.78, 1.6, 2.24); // AC C50-0
      B(M.concrete, 59.72, 46.52, -405.09, 2.2, 1.2, 1.8); // penthouse C50
      B(M.glassDark, 59.72, 46.82, -405.09, 2.4, 0.7, 2.0); // penthouse glazing C50
      C(M.steel, 54.72, 46.82, -401.89, 0.6, 1.8); // vent C50
      B(M.steel, 55.92, 47.92, -406.69, 0.3, 4.0, 0.3); // mast C50
      beacon(55.92, 50.32, -406.69, M.neonOrange, 0.500); // mast cap C50
      B(M.steel, 56.92, 46.52, -407.89, 6.4, 0.12, 0.12); // rail run C50
      B(M.steel, 53.72, 46.22, -407.89, 0.12, 0.9, 0.12); // rail post C50-0
      B(M.steel, 56.92, 46.22, -407.89, 0.12, 0.9, 0.12); // rail post C50-1
      B(M.steel, 60.12, 46.22, -407.89, 0.12, 0.9, 0.12); // rail post C50-2
      S(M.lampGlow, 60.52, 47.52, -401.29, 0.7, 0.7, 0.7); // roof lamp C50
    }
    if (clearOf(-347.08, -110.13)) { // clutter C51
      B(M.armorDeck, -347.08, 54.31, -110.13, 3.47, 1.6, 2.68); // AC C51-0
      B(M.concrete, -344.28, 53.910000000000004, -111.53, 2.2, 1.2, 1.8); // penthouse C51
      B(M.glassDark, -344.28, 54.21, -111.53, 2.4, 0.7, 2.0); // penthouse glazing C51
      C(M.steel, -349.28, 54.21, -108.33, 0.6, 1.8); // vent C51
      B(M.steel, -348.08, 55.31, -113.13, 0.3, 4.0, 0.3); // mast C51
      beacon(-348.08, 57.71, -113.13, M.neonOrange, 0.610); // mast cap C51
      B(M.steel, -347.08, 53.910000000000004, -114.33, 6.4, 0.12, 0.12); // rail run C51
      B(M.steel, -350.28, 53.61, -114.33, 0.12, 0.9, 0.12); // rail post C51-0
      B(M.steel, -347.08, 53.61, -114.33, 0.12, 0.9, 0.12); // rail post C51-1
      B(M.steel, -343.88, 53.61, -114.33, 0.12, 0.9, 0.12); // rail post C51-2
      S(M.lampGlow, -343.47999999999996, 54.910000000000004, -107.72999999999999, 0.7, 0.7, 0.7); // roof lamp C51
    }
    if (clearOf(-299.68, -620.54)) { // clutter C52
      B(M.armorDeck, -299.68, 50.46, -620.54, 2.39, 1.6, 2.11); // AC C52-0
      B(M.concrete, -296.88, 50.06, -621.9399999999999, 2.2, 1.2, 1.8); // penthouse C52
      B(M.glassDark, -296.88, 50.36, -621.9399999999999, 2.4, 0.7, 2.0); // penthouse glazing C52
      C(M.steel, -301.88, 50.36, -618.74, 0.6, 1.8); // vent C52
      B(M.steel, -300.68, 51.46, -623.54, 0.3, 4.0, 0.3); // mast C52
      beacon(-300.68, 53.86, -623.54, M.neonOrange, 0.720); // mast cap C52
      B(M.steel, -299.68, 50.06, -624.74, 6.4, 0.12, 0.12); // rail run C52
      B(M.steel, -302.88, 49.76, -624.74, 0.12, 0.9, 0.12); // rail post C52-0
      B(M.steel, -299.68, 49.76, -624.74, 0.12, 0.9, 0.12); // rail post C52-1
      B(M.steel, -296.48, 49.76, -624.74, 0.12, 0.9, 0.12); // rail post C52-2
      S(M.lampGlow, -296.08, 51.06, -618.14, 0.7, 0.7, 0.7); // roof lamp C52
    }
    if (clearOf(14.76, -474.64)) { // clutter C53
      B(M.armorDeck, 14.76, 31.33, -474.64, 2.55, 1.6, 2.04); // AC C53-0
      B(M.concrete, 17.56, 30.93, -476.03999999999996, 2.2, 1.2, 1.8); // penthouse C53
      B(M.glassDark, 17.56, 31.229999999999997, -476.03999999999996, 2.4, 0.7, 2.0); // penthouse glazing C53
      C(M.steel, 12.559999999999999, 31.229999999999997, -472.84, 0.6, 1.8); // vent C53
      B(M.steel, 13.76, 32.33, -477.64, 0.3, 4.0, 0.3); // mast C53
      beacon(13.76, 34.73, -477.64, M.neonOrange, 0.830); // mast cap C53
      B(M.steel, 14.76, 30.93, -478.84, 6.4, 0.12, 0.12); // rail run C53
      B(M.steel, 11.559999999999999, 30.63, -478.84, 0.12, 0.9, 0.12); // rail post C53-0
      B(M.steel, 14.759999999999998, 30.63, -478.84, 0.12, 0.9, 0.12); // rail post C53-1
      B(M.steel, 17.96, 30.63, -478.84, 0.12, 0.9, 0.12); // rail post C53-2
      S(M.lampGlow, 18.36, 31.93, -472.24, 0.7, 0.7, 0.7); // roof lamp C53
    }
    if (clearOf(131.33, 526.44)) { // clutter C54
      B(M.armorDeck, 131.33, 35.95, 526.44, 2.44, 1.6, 2.8); // AC C54-0
      B(M.concrete, 134.13000000000002, 35.550000000000004, 525.0400000000001, 2.2, 1.2, 1.8); // penthouse C54
      B(M.glassDark, 134.13000000000002, 35.85, 525.0400000000001, 2.4, 0.7, 2.0); // penthouse glazing C54
      C(M.steel, 129.13000000000002, 35.85, 528.24, 0.6, 1.8); // vent C54
      B(M.steel, 130.33, 36.95, 523.44, 0.3, 4.0, 0.3); // mast C54
      beacon(130.33, 39.35, 523.44, M.neonOrange, 0.940); // mast cap C54
      B(M.steel, 131.33, 35.550000000000004, 522.24, 6.4, 0.12, 0.12); // rail run C54
      B(M.steel, 128.13000000000002, 35.25, 522.24, 0.12, 0.9, 0.12); // rail post C54-0
      B(M.steel, 131.33, 35.25, 522.24, 0.12, 0.9, 0.12); // rail post C54-1
      B(M.steel, 134.53000000000003, 35.25, 522.24, 0.12, 0.9, 0.12); // rail post C54-2
      S(M.lampGlow, 134.93, 36.550000000000004, 528.84, 0.7, 0.7, 0.7); // roof lamp C54
    }
    if (clearOf(89.75, 271.97)) { // clutter C55
      B(M.armorDeck, 89.75, 25.61, 271.97, 3.58, 1.6, 2.19); // AC C55-0
      B(M.concrete, 92.55, 25.21, 270.57000000000005, 2.2, 1.2, 1.8); // penthouse C55
      B(M.glassDark, 92.55, 25.509999999999998, 270.57000000000005, 2.4, 0.7, 2.0); // penthouse glazing C55
      C(M.steel, 87.55, 25.509999999999998, 273.77000000000004, 0.6, 1.8); // vent C55
      B(M.steel, 88.75, 26.61, 268.97, 0.3, 4.0, 0.3); // mast C55
      beacon(88.75, 29.009999999999998, 268.97, M.neonOrange, 0.050); // mast cap C55
      B(M.steel, 89.75, 25.21, 267.77000000000004, 6.4, 0.12, 0.12); // rail run C55
      B(M.steel, 86.55, 24.91, 267.77000000000004, 0.12, 0.9, 0.12); // rail post C55-0
      B(M.steel, 89.75, 24.91, 267.77000000000004, 0.12, 0.9, 0.12); // rail post C55-1
      B(M.steel, 92.95, 24.91, 267.77000000000004, 0.12, 0.9, 0.12); // rail post C55-2
      S(M.lampGlow, 93.35, 26.21, 274.37, 0.7, 0.7, 0.7); // roof lamp C55
    }
    if (clearOf(26.12, 107.16)) { // clutter C56
      B(M.armorDeck, 26.12, 45.55, 107.16, 3.07, 1.6, 2.18); // AC C56-0
      B(M.concrete, 28.92, 45.15, 105.75999999999999, 2.2, 1.2, 1.8); // penthouse C56
      B(M.glassDark, 28.92, 45.449999999999996, 105.75999999999999, 2.4, 0.7, 2.0); // penthouse glazing C56
      C(M.steel, 23.92, 45.449999999999996, 108.96, 0.6, 1.8); // vent C56
      B(M.steel, 25.12, 46.55, 104.16, 0.3, 4.0, 0.3); // mast C56
      beacon(25.12, 48.949999999999996, 104.16, M.neonOrange, 0.160); // mast cap C56
      B(M.steel, 26.12, 45.15, 102.96, 6.4, 0.12, 0.12); // rail run C56
      B(M.steel, 22.92, 44.849999999999994, 102.96, 0.12, 0.9, 0.12); // rail post C56-0
      B(M.steel, 26.12, 44.849999999999994, 102.96, 0.12, 0.9, 0.12); // rail post C56-1
      B(M.steel, 29.32, 44.849999999999994, 102.96, 0.12, 0.9, 0.12); // rail post C56-2
      S(M.lampGlow, 29.720000000000002, 46.15, 109.56, 0.7, 0.7, 0.7); // roof lamp C56
    }
    if (clearOf(-544.24, -340.52)) { // clutter C57
      B(M.armorDeck, -544.24, 31.5, -340.52, 3.71, 1.6, 2.1); // AC C57-0
      B(M.concrete, -541.44, 31.1, -341.91999999999996, 2.2, 1.2, 1.8); // penthouse C57
      B(M.glassDark, -541.44, 31.4, -341.91999999999996, 2.4, 0.7, 2.0); // penthouse glazing C57
      C(M.steel, -546.44, 31.4, -338.71999999999997, 0.6, 1.8); // vent C57
      B(M.steel, -545.24, 32.5, -343.52, 0.3, 4.0, 0.3); // mast C57
      beacon(-545.24, 34.9, -343.52, M.neonOrange, 0.270); // mast cap C57
      B(M.steel, -544.24, 31.1, -344.71999999999997, 6.4, 0.12, 0.12); // rail run C57
      B(M.steel, -547.44, 30.8, -344.71999999999997, 0.12, 0.9, 0.12); // rail post C57-0
      B(M.steel, -544.24, 30.8, -344.71999999999997, 0.12, 0.9, 0.12); // rail post C57-1
      B(M.steel, -541.0400000000001, 30.8, -344.71999999999997, 0.12, 0.9, 0.12); // rail post C57-2
      S(M.lampGlow, -540.64, 32.1, -338.12, 0.7, 0.7, 0.7); // roof lamp C57
    }
    if (clearOf(-298.83, -614.77)) { // clutter C58
      B(M.armorDeck, -298.83, 48.33, -614.77, 3.33, 1.6, 2.89); // AC C58-0
      B(M.concrete, -296.03, 47.93, -616.17, 2.2, 1.2, 1.8); // penthouse C58
      B(M.glassDark, -296.03, 48.23, -616.17, 2.4, 0.7, 2.0); // penthouse glazing C58
      C(M.steel, -301.03, 48.23, -612.97, 0.6, 1.8); // vent C58
      B(M.steel, -299.83, 49.33, -617.77, 0.3, 4.0, 0.3); // mast C58
      beacon(-299.83, 51.73, -617.77, M.neonOrange, 0.380); // mast cap C58
      B(M.steel, -298.83, 47.93, -618.97, 6.4, 0.12, 0.12); // rail run C58
      B(M.steel, -302.03, 47.629999999999995, -618.97, 0.12, 0.9, 0.12); // rail post C58-0
      B(M.steel, -298.83, 47.629999999999995, -618.97, 0.12, 0.9, 0.12); // rail post C58-1
      B(M.steel, -295.63, 47.629999999999995, -618.97, 0.12, 0.9, 0.12); // rail post C58-2
      S(M.lampGlow, -295.22999999999996, 48.93, -612.37, 0.7, 0.7, 0.7); // roof lamp C58
    }
    if (clearOf(-563.42, -183.56)) { // clutter C59
      B(M.armorDeck, -563.42, 48.81, -183.56, 2.35, 1.6, 2.26); // AC C59-0
      B(M.concrete, -560.62, 48.410000000000004, -184.96, 2.2, 1.2, 1.8); // penthouse C59
      B(M.glassDark, -560.62, 48.71, -184.96, 2.4, 0.7, 2.0); // penthouse glazing C59
      C(M.steel, -565.62, 48.71, -181.76, 0.6, 1.8); // vent C59
      B(M.steel, -564.42, 49.81, -186.56, 0.3, 4.0, 0.3); // mast C59
      beacon(-564.42, 52.21, -186.56, M.neonOrange, 0.490); // mast cap C59
      B(M.steel, -563.42, 48.410000000000004, -187.76, 6.4, 0.12, 0.12); // rail run C59
      B(M.steel, -566.62, 48.11, -187.76, 0.12, 0.9, 0.12); // rail post C59-0
      B(M.steel, -563.42, 48.11, -187.76, 0.12, 0.9, 0.12); // rail post C59-1
      B(M.steel, -560.22, 48.11, -187.76, 0.12, 0.9, 0.12); // rail post C59-2
      S(M.lampGlow, -559.8199999999999, 49.410000000000004, -181.16, 0.7, 0.7, 0.7); // roof lamp C59
    }
    if (clearOf(-566.45, -138.95)) { // clutter C60
      B(M.armorDeck, -566.45, 38.32, -138.95, 2.65, 1.6, 2.35); // AC C60-0
      B(M.concrete, -563.6500000000001, 37.92, -140.35, 2.2, 1.2, 1.8); // penthouse C60
      B(M.glassDark, -563.6500000000001, 38.22, -140.35, 2.4, 0.7, 2.0); // penthouse glazing C60
      C(M.steel, -568.6500000000001, 38.22, -137.14999999999998, 0.6, 1.8); // vent C60
      B(M.steel, -567.45, 39.32, -141.95, 0.3, 4.0, 0.3); // mast C60
      beacon(-567.45, 41.72, -141.95, M.neonOrange, 0.600); // mast cap C60
      B(M.steel, -566.45, 37.92, -143.14999999999998, 6.4, 0.12, 0.12); // rail run C60
      B(M.steel, -569.6500000000001, 37.62, -143.14999999999998, 0.12, 0.9, 0.12); // rail post C60-0
      B(M.steel, -566.45, 37.62, -143.14999999999998, 0.12, 0.9, 0.12); // rail post C60-1
      B(M.steel, -563.2500000000001, 37.62, -143.14999999999998, 0.12, 0.9, 0.12); // rail post C60-2
      S(M.lampGlow, -562.85, 38.92, -136.54999999999998, 0.7, 0.7, 0.7); // roof lamp C60
    }
    if (clearOf(-343.43, 380.51)) { // clutter C61
      B(M.armorDeck, -343.43, 28.15, 380.51, 2.91, 1.6, 2.35); // AC C61-0
      B(M.concrete, -340.63, 27.75, 379.11, 2.2, 1.2, 1.8); // penthouse C61
      B(M.glassDark, -340.63, 28.049999999999997, 379.11, 2.4, 0.7, 2.0); // penthouse glazing C61
      C(M.steel, -345.63, 28.049999999999997, 382.31, 0.6, 1.8); // vent C61
      B(M.steel, -344.43, 29.15, 377.51, 0.3, 4.0, 0.3); // mast C61
      beacon(-344.43, 31.549999999999997, 377.51, M.neonOrange, 0.710); // mast cap C61
      B(M.steel, -343.43, 27.75, 376.31, 6.4, 0.12, 0.12); // rail run C61
      B(M.steel, -346.63, 27.45, 376.31, 0.12, 0.9, 0.12); // rail post C61-0
      B(M.steel, -343.43, 27.45, 376.31, 0.12, 0.9, 0.12); // rail post C61-1
      B(M.steel, -340.23, 27.45, 376.31, 0.12, 0.9, 0.12); // rail post C61-2
      S(M.lampGlow, -339.83, 28.75, 382.90999999999997, 0.7, 0.7, 0.7); // roof lamp C61
    }
    if (clearOf(-627.98, 621.84)) { // clutter C62
      B(M.armorDeck, -627.98, 37.7, 621.84, 3.89, 1.6, 2.73); // AC C62-0
      B(M.concrete, -625.1800000000001, 37.300000000000004, 620.44, 2.2, 1.2, 1.8); // penthouse C62
      B(M.glassDark, -625.1800000000001, 37.6, 620.44, 2.4, 0.7, 2.0); // penthouse glazing C62
      C(M.steel, -630.1800000000001, 37.6, 623.64, 0.6, 1.8); // vent C62
      B(M.steel, -628.98, 38.7, 618.84, 0.3, 4.0, 0.3); // mast C62
      beacon(-628.98, 41.1, 618.84, M.neonOrange, 0.820); // mast cap C62
      B(M.steel, -627.98, 37.300000000000004, 617.64, 6.4, 0.12, 0.12); // rail run C62
      B(M.steel, -631.1800000000001, 37.0, 617.64, 0.12, 0.9, 0.12); // rail post C62-0
      B(M.steel, -627.98, 37.0, 617.64, 0.12, 0.9, 0.12); // rail post C62-1
      B(M.steel, -624.7800000000001, 37.0, 617.64, 0.12, 0.9, 0.12); // rail post C62-2
      S(M.lampGlow, -624.38, 38.300000000000004, 624.24, 0.7, 0.7, 0.7); // roof lamp C62
    }
    if (clearOf(-140.5, 8.57)) { // clutter C63
      B(M.armorDeck, -140.5, 41.63, 8.57, 3.58, 1.6, 2.83); // AC C63-0
      B(M.concrete, -137.7, 41.230000000000004, 7.17, 2.2, 1.2, 1.8); // penthouse C63
      B(M.glassDark, -137.7, 41.53, 7.17, 2.4, 0.7, 2.0); // penthouse glazing C63
      C(M.steel, -142.7, 41.53, 10.370000000000001, 0.6, 1.8); // vent C63
      B(M.steel, -141.5, 42.63, 5.57, 0.3, 4.0, 0.3); // mast C63
      beacon(-141.5, 45.03, 5.57, M.neonOrange, 0.930); // mast cap C63
      B(M.steel, -140.5, 41.230000000000004, 4.37, 6.4, 0.12, 0.12); // rail run C63
      B(M.steel, -143.7, 40.93, 4.37, 0.12, 0.9, 0.12); // rail post C63-0
      B(M.steel, -140.5, 40.93, 4.37, 0.12, 0.9, 0.12); // rail post C63-1
      B(M.steel, -137.29999999999998, 40.93, 4.37, 0.12, 0.9, 0.12); // rail post C63-2
      S(M.lampGlow, -136.9, 42.230000000000004, 10.97, 0.7, 0.7, 0.7); // roof lamp C63
    }
    if (clearOf(325.63, 33.0)) { // clutter C64
      B(M.armorDeck, 325.63, 40.55, 33.0, 2.88, 1.6, 2.92); // AC C64-0
      B(M.concrete, 328.43, 40.15, 31.6, 2.2, 1.2, 1.8); // penthouse C64
      B(M.glassDark, 328.43, 40.449999999999996, 31.6, 2.4, 0.7, 2.0); // penthouse glazing C64
      C(M.steel, 323.43, 40.449999999999996, 34.8, 0.6, 1.8); // vent C64
      B(M.steel, 324.63, 41.55, 30.0, 0.3, 4.0, 0.3); // mast C64
      beacon(324.63, 43.949999999999996, 30.0, M.neonOrange, 0.040); // mast cap C64
      B(M.steel, 325.63, 40.15, 28.8, 6.4, 0.12, 0.12); // rail run C64
      B(M.steel, 322.43, 39.849999999999994, 28.8, 0.12, 0.9, 0.12); // rail post C64-0
      B(M.steel, 325.63, 39.849999999999994, 28.8, 0.12, 0.9, 0.12); // rail post C64-1
      B(M.steel, 328.83, 39.849999999999994, 28.8, 0.12, 0.9, 0.12); // rail post C64-2
      S(M.lampGlow, 329.23, 41.15, 35.4, 0.7, 0.7, 0.7); // roof lamp C64
    }
    if (clearOf(-479.63, -395.22)) { // clutter C65
      B(M.armorDeck, -479.63, 25.92, -395.22, 3.2, 1.6, 2.96); // AC C65-0
      B(M.concrete, -476.83, 25.520000000000003, -396.62, 2.2, 1.2, 1.8); // penthouse C65
      B(M.glassDark, -476.83, 25.82, -396.62, 2.4, 0.7, 2.0); // penthouse glazing C65
      C(M.steel, -481.83, 25.82, -393.42, 0.6, 1.8); // vent C65
      B(M.steel, -480.63, 26.92, -398.22, 0.3, 4.0, 0.3); // mast C65
      beacon(-480.63, 29.32, -398.22, M.neonOrange, 0.150); // mast cap C65
      B(M.steel, -479.63, 25.520000000000003, -399.42, 6.4, 0.12, 0.12); // rail run C65
      B(M.steel, -482.83, 25.220000000000002, -399.42, 0.12, 0.9, 0.12); // rail post C65-0
      B(M.steel, -479.63, 25.220000000000002, -399.42, 0.12, 0.9, 0.12); // rail post C65-1
      B(M.steel, -476.43, 25.220000000000002, -399.42, 0.12, 0.9, 0.12); // rail post C65-2
      S(M.lampGlow, -476.03, 26.520000000000003, -392.82000000000005, 0.7, 0.7, 0.7); // roof lamp C65
    }
    if (clearOf(-261.89, 202.06)) { // clutter C66
      B(M.armorDeck, -261.89, 33.45, 202.06, 3.38, 1.6, 2.73); // AC C66-0
      B(M.concrete, -259.09, 33.050000000000004, 200.66, 2.2, 1.2, 1.8); // penthouse C66
      B(M.glassDark, -259.09, 33.35, 200.66, 2.4, 0.7, 2.0); // penthouse glazing C66
      C(M.steel, -264.09, 33.35, 203.86, 0.6, 1.8); // vent C66
      B(M.steel, -262.89, 34.45, 199.06, 0.3, 4.0, 0.3); // mast C66
      beacon(-262.89, 36.85, 199.06, M.neonOrange, 0.260); // mast cap C66
      B(M.steel, -261.89, 33.050000000000004, 197.86, 6.4, 0.12, 0.12); // rail run C66
      B(M.steel, -265.09, 32.75, 197.86, 0.12, 0.9, 0.12); // rail post C66-0
      B(M.steel, -261.89, 32.75, 197.86, 0.12, 0.9, 0.12); // rail post C66-1
      B(M.steel, -258.69, 32.75, 197.86, 0.12, 0.9, 0.12); // rail post C66-2
      S(M.lampGlow, -258.28999999999996, 34.050000000000004, 204.46, 0.7, 0.7, 0.7); // roof lamp C66
    }
    if (clearOf(371.57, 500.43)) { // clutter C67
      B(M.armorDeck, 371.57, 35.21, 500.43, 3.41, 1.6, 2.97); // AC C67-0
      B(M.concrete, 374.37, 34.81, 499.03000000000003, 2.2, 1.2, 1.8); // penthouse C67
      B(M.glassDark, 374.37, 35.11, 499.03000000000003, 2.4, 0.7, 2.0); // penthouse glazing C67
      C(M.steel, 369.37, 35.11, 502.23, 0.6, 1.8); // vent C67
      B(M.steel, 370.57, 36.21, 497.43, 0.3, 4.0, 0.3); // mast C67
      beacon(370.57, 38.61, 497.43, M.neonOrange, 0.370); // mast cap C67
      B(M.steel, 371.57, 34.81, 496.23, 6.4, 0.12, 0.12); // rail run C67
      B(M.steel, 368.37, 34.51, 496.23, 0.12, 0.9, 0.12); // rail post C67-0
      B(M.steel, 371.57, 34.51, 496.23, 0.12, 0.9, 0.12); // rail post C67-1
      B(M.steel, 374.77, 34.51, 496.23, 0.12, 0.9, 0.12); // rail post C67-2
      S(M.lampGlow, 375.17, 35.81, 502.83, 0.7, 0.7, 0.7); // roof lamp C67
    }
    if (clearOf(-533.9, 549.17)) { // clutter C68
      B(M.armorDeck, -533.9, 49.19, 549.17, 4.0, 1.6, 2.79); // AC C68-0
      B(M.concrete, -531.1, 48.79, 547.77, 2.2, 1.2, 1.8); // penthouse C68
      B(M.glassDark, -531.1, 49.089999999999996, 547.77, 2.4, 0.7, 2.0); // penthouse glazing C68
      C(M.steel, -536.1, 49.089999999999996, 550.9699999999999, 0.6, 1.8); // vent C68
      B(M.steel, -534.9, 50.19, 546.17, 0.3, 4.0, 0.3); // mast C68
      beacon(-534.9, 52.589999999999996, 546.17, M.neonOrange, 0.480); // mast cap C68
      B(M.steel, -533.9, 48.79, 544.9699999999999, 6.4, 0.12, 0.12); // rail run C68
      B(M.steel, -537.1, 48.489999999999995, 544.9699999999999, 0.12, 0.9, 0.12); // rail post C68-0
      B(M.steel, -533.9, 48.489999999999995, 544.9699999999999, 0.12, 0.9, 0.12); // rail post C68-1
      B(M.steel, -530.7, 48.489999999999995, 544.9699999999999, 0.12, 0.9, 0.12); // rail post C68-2
      S(M.lampGlow, -530.3, 49.79, 551.5699999999999, 0.7, 0.7, 0.7); // roof lamp C68
    }
    if (clearOf(-41.84, -429.1)) { // clutter C69
      B(M.armorDeck, -41.84, 54.84, -429.1, 3.4, 1.6, 2.16); // AC C69-0
      B(M.concrete, -39.040000000000006, 54.440000000000005, -430.5, 2.2, 1.2, 1.8); // penthouse C69
      B(M.glassDark, -39.040000000000006, 54.74, -430.5, 2.4, 0.7, 2.0); // penthouse glazing C69
      C(M.steel, -44.040000000000006, 54.74, -427.3, 0.6, 1.8); // vent C69
      B(M.steel, -42.84, 55.84, -432.1, 0.3, 4.0, 0.3); // mast C69
      beacon(-42.84, 58.24, -432.1, M.neonOrange, 0.590); // mast cap C69
      B(M.steel, -41.84, 54.440000000000005, -433.3, 6.4, 0.12, 0.12); // rail run C69
      B(M.steel, -45.040000000000006, 54.14, -433.3, 0.12, 0.9, 0.12); // rail post C69-0
      B(M.steel, -41.84, 54.14, -433.3, 0.12, 0.9, 0.12); // rail post C69-1
      B(M.steel, -38.64000000000001, 54.14, -433.3, 0.12, 0.9, 0.12); // rail post C69-2
      S(M.lampGlow, -38.24, 55.440000000000005, -426.70000000000005, 0.7, 0.7, 0.7); // roof lamp C69
    }
    if (clearOf(380.01, -35.64)) { // clutter C70
      B(M.armorDeck, 380.01, 38.8, -35.64, 3.48, 1.6, 2.73); // AC C70-0
      B(M.concrete, 382.81, 38.4, -37.04, 2.2, 1.2, 1.8); // penthouse C70
      B(M.glassDark, 382.81, 38.699999999999996, -37.04, 2.4, 0.7, 2.0); // penthouse glazing C70
      C(M.steel, 377.81, 38.699999999999996, -33.84, 0.6, 1.8); // vent C70
      B(M.steel, 379.01, 39.8, -38.64, 0.3, 4.0, 0.3); // mast C70
      beacon(379.01, 42.199999999999996, -38.64, M.neonOrange, 0.700); // mast cap C70
      B(M.steel, 380.01, 38.4, -39.84, 6.4, 0.12, 0.12); // rail run C70
      B(M.steel, 376.81, 38.099999999999994, -39.84, 0.12, 0.9, 0.12); // rail post C70-0
      B(M.steel, 380.01, 38.099999999999994, -39.84, 0.12, 0.9, 0.12); // rail post C70-1
      B(M.steel, 383.21, 38.099999999999994, -39.84, 0.12, 0.9, 0.12); // rail post C70-2
      S(M.lampGlow, 383.61, 39.4, -33.24, 0.7, 0.7, 0.7); // roof lamp C70
    }
    if (clearOf(202.64, 291.94)) { // clutter C71
      B(M.armorDeck, 202.64, 59.04, 291.94, 2.75, 1.6, 2.65); // AC C71-0
      B(M.concrete, 205.44, 58.64, 290.54, 2.2, 1.2, 1.8); // penthouse C71
      B(M.glassDark, 205.44, 58.94, 290.54, 2.4, 0.7, 2.0); // penthouse glazing C71
      C(M.steel, 200.44, 58.94, 293.74, 0.6, 1.8); // vent C71
      B(M.steel, 201.64, 60.04, 288.94, 0.3, 4.0, 0.3); // mast C71
      beacon(201.64, 62.44, 288.94, M.neonOrange, 0.810); // mast cap C71
      B(M.steel, 202.64, 58.64, 287.74, 6.4, 0.12, 0.12); // rail run C71
      B(M.steel, 199.44, 58.339999999999996, 287.74, 0.12, 0.9, 0.12); // rail post C71-0
      B(M.steel, 202.64, 58.339999999999996, 287.74, 0.12, 0.9, 0.12); // rail post C71-1
      B(M.steel, 205.84, 58.339999999999996, 287.74, 0.12, 0.9, 0.12); // rail post C71-2
      S(M.lampGlow, 206.23999999999998, 59.64, 294.34, 0.7, 0.7, 0.7); // roof lamp C71
    }
    if (clearOf(95.96, -617.18)) { // clutter C72
      B(M.armorDeck, 95.96, 56.01, -617.18, 2.87, 1.6, 2.36); // AC C72-0
      B(M.concrete, 98.75999999999999, 55.61, -618.5799999999999, 2.2, 1.2, 1.8); // penthouse C72
      B(M.glassDark, 98.75999999999999, 55.91, -618.5799999999999, 2.4, 0.7, 2.0); // penthouse glazing C72
      C(M.steel, 93.75999999999999, 55.91, -615.38, 0.6, 1.8); // vent C72
      B(M.steel, 94.96, 57.01, -620.18, 0.3, 4.0, 0.3); // mast C72
      beacon(94.96, 59.41, -620.18, M.neonOrange, 0.920); // mast cap C72
      B(M.steel, 95.96, 55.61, -621.38, 6.4, 0.12, 0.12); // rail run C72
      B(M.steel, 92.75999999999999, 55.309999999999995, -621.38, 0.12, 0.9, 0.12); // rail post C72-0
      B(M.steel, 95.96, 55.309999999999995, -621.38, 0.12, 0.9, 0.12); // rail post C72-1
      B(M.steel, 99.16, 55.309999999999995, -621.38, 0.12, 0.9, 0.12); // rail post C72-2
      S(M.lampGlow, 99.55999999999999, 56.61, -614.78, 0.7, 0.7, 0.7); // roof lamp C72
    }
    if (clearOf(16.39, -335.33)) { // clutter C73
      B(M.armorDeck, 16.39, 59.38, -335.33, 3.28, 1.6, 2.69); // AC C73-0
      B(M.concrete, 19.19, 58.980000000000004, -336.72999999999996, 2.2, 1.2, 1.8); // penthouse C73
      B(M.glassDark, 19.19, 59.28, -336.72999999999996, 2.4, 0.7, 2.0); // penthouse glazing C73
      C(M.steel, 14.190000000000001, 59.28, -333.53, 0.6, 1.8); // vent C73
      B(M.steel, 15.39, 60.38, -338.33, 0.3, 4.0, 0.3); // mast C73
      beacon(15.39, 62.78, -338.33, M.neonOrange, 0.030); // mast cap C73
      B(M.steel, 16.39, 58.980000000000004, -339.53, 6.4, 0.12, 0.12); // rail run C73
      B(M.steel, 13.190000000000001, 58.68, -339.53, 0.12, 0.9, 0.12); // rail post C73-0
      B(M.steel, 16.39, 58.68, -339.53, 0.12, 0.9, 0.12); // rail post C73-1
      B(M.steel, 19.590000000000003, 58.68, -339.53, 0.12, 0.9, 0.12); // rail post C73-2
      S(M.lampGlow, 19.990000000000002, 59.980000000000004, -332.93, 0.7, 0.7, 0.7); // roof lamp C73
    }
    if (clearOf(-296.04, -151.19)) { // clutter C74
      B(M.armorDeck, -296.04, 55.15, -151.19, 2.21, 1.6, 2.87); // AC C74-0
      B(M.concrete, -293.24, 54.75, -152.59, 2.2, 1.2, 1.8); // penthouse C74
      B(M.glassDark, -293.24, 55.05, -152.59, 2.4, 0.7, 2.0); // penthouse glazing C74
      C(M.steel, -298.24, 55.05, -149.39, 0.6, 1.8); // vent C74
      B(M.steel, -297.04, 56.15, -154.19, 0.3, 4.0, 0.3); // mast C74
      beacon(-297.04, 58.55, -154.19, M.neonOrange, 0.140); // mast cap C74
      B(M.steel, -296.04, 54.75, -155.39, 6.4, 0.12, 0.12); // rail run C74
      B(M.steel, -299.24, 54.449999999999996, -155.39, 0.12, 0.9, 0.12); // rail post C74-0
      B(M.steel, -296.04, 54.449999999999996, -155.39, 0.12, 0.9, 0.12); // rail post C74-1
      B(M.steel, -292.84000000000003, 54.449999999999996, -155.39, 0.12, 0.9, 0.12); // rail post C74-2
      S(M.lampGlow, -292.44, 55.75, -148.79, 0.7, 0.7, 0.7); // roof lamp C74
    }
  }

  // ===== HERO TOWER TIERS: EXTRA BELT TRIM (D>=3) =====
  if (D >= 3) {
    B(M.steel, -262.31, 140.12, -144.05, 28.08, 1.0, 23.97); // belt trim X0-0
    B(M.marbleDark, -262.31, 140.92000000000002, -144.05, 28.68, 0.5, 24.57); // belt cap X0-0
    B(M.neonCyan, -262.31, 139.42000000000002, -144.05, 28.479999999999997, 0.22, 0.22); // belt tracer X0-0
    B(M.steel, -262.31, 154.12, -144.05, 25.27, 1.0, 21.57); // belt trim X0-1
    B(M.marbleDark, -262.31, 154.92000000000002, -144.05, 25.87, 0.5, 22.17); // belt cap X0-1
    B(M.neonCyan, -262.31, 153.42000000000002, -144.05, 25.67, 0.22, 0.22); // belt tracer X0-1
    B(M.steel, -276.35, 147.12, -131.865, 0.25, 13.0, 0.25); // mullion X0-0
    B(M.steel, -266.99, 147.12, -131.865, 0.25, 13.0, 0.25); // mullion X0-1
    B(M.steel, -257.63, 147.12, -131.865, 0.25, 13.0, 0.25); // mullion X0-2
    B(M.steel, -248.27000000000004, 147.12, -131.865, 0.25, 13.0, 0.25); // mullion X0-3
    B(M.steel, -728.89, 93.96, 734.6, 21.63, 1.0, 22.1); // belt trim X1-0
    B(M.marbleDark, -728.89, 94.75999999999999, 734.6, 22.23, 0.5, 22.700000000000003); // belt cap X1-0
    B(M.neonPink, -728.89, 93.25999999999999, 734.6, 22.029999999999998, 0.22, 0.22); // belt tracer X1-0
    B(M.steel, -728.89, 107.96, 734.6, 19.47, 1.0, 19.89); // belt trim X1-1
    B(M.marbleDark, -728.89, 108.75999999999999, 734.6, 20.07, 0.5, 20.49); // belt cap X1-1
    B(M.neonPink, -728.89, 107.25999999999999, 734.6, 19.87, 0.22, 0.22); // belt tracer X1-1
    B(M.steel, -739.705, 100.96, 745.85, 0.25, 13.0, 0.25); // mullion X1-0
    B(M.steel, -732.495, 100.96, 745.85, 0.25, 13.0, 0.25); // mullion X1-1
    B(M.steel, -725.2850000000001, 100.96, 745.85, 0.25, 13.0, 0.25); // mullion X1-2
    B(M.steel, -718.075, 100.96, 745.85, 0.25, 13.0, 0.25); // mullion X1-3
    B(M.steel, -170.69, 160.9, -64.85, 27.86, 1.0, 20.19); // belt trim X2-0
    B(M.marbleDark, -170.69, 161.70000000000002, -64.85, 28.46, 0.5, 20.790000000000003); // belt cap X2-0
    B(M.neonGold, -170.69, 160.20000000000002, -64.85, 28.259999999999998, 0.22, 0.22); // belt tracer X2-0
    B(M.steel, -170.69, 174.9, -64.85, 25.07, 1.0, 18.17); // belt trim X2-1
    B(M.marbleDark, -170.69, 175.70000000000002, -64.85, 25.67, 0.5, 18.77); // belt cap X2-1
    B(M.neonGold, -170.69, 174.20000000000002, -64.85, 25.47, 0.22, 0.22); // belt tracer X2-1
    B(M.steel, -184.62, 167.9, -54.55499999999999, 0.25, 13.0, 0.25); // mullion X2-0
    B(M.steel, -175.33333333333334, 167.9, -54.55499999999999, 0.25, 13.0, 0.25); // mullion X2-1
    B(M.steel, -166.04666666666668, 167.9, -54.55499999999999, 0.25, 13.0, 0.25); // mullion X2-2
    B(M.steel, -156.76, 167.9, -54.55499999999999, 0.25, 13.0, 0.25); // mullion X2-3
    B(M.steel, 565.01, 173.52, 583.77, 21.67, 1.0, 21.79); // belt trim X3-0
    B(M.marbleDark, 565.01, 174.32000000000002, 583.77, 22.270000000000003, 0.5, 22.39); // belt cap X3-0
    B(M.neonCyan, 565.01, 172.82000000000002, 583.77, 22.07, 0.22, 0.22); // belt tracer X3-0
    B(M.steel, 565.01, 187.52, 583.77, 19.5, 1.0, 19.61); // belt trim X3-1
    B(M.marbleDark, 565.01, 188.32000000000002, 583.77, 20.1, 0.5, 20.21); // belt cap X3-1
    B(M.neonCyan, 565.01, 186.82000000000002, 583.77, 19.9, 0.22, 0.22); // belt tracer X3-1
    B(M.steel, 554.175, 180.52, 594.865, 0.25, 13.0, 0.25); // mullion X3-0
    B(M.steel, 561.3983333333333, 180.52, 594.865, 0.25, 13.0, 0.25); // mullion X3-1
    B(M.steel, 568.6216666666667, 180.52, 594.865, 0.25, 13.0, 0.25); // mullion X3-2
    B(M.steel, 575.8449999999999, 180.52, 594.865, 0.25, 13.0, 0.25); // mullion X3-3
    B(M.steel, -160.85, 90.8, -636.49, 29.46, 1.0, 22.49); // belt trim X4-0
    B(M.marbleDark, -160.85, 91.6, -636.49, 30.060000000000002, 0.5, 23.09); // belt cap X4-0
    B(M.neonPink, -160.85, 90.1, -636.49, 29.86, 0.22, 0.22); // belt tracer X4-0
    B(M.steel, -160.85, 104.8, -636.49, 26.51, 1.0, 20.24); // belt trim X4-1
    B(M.marbleDark, -160.85, 105.6, -636.49, 27.11, 0.5, 20.84); // belt cap X4-1
    B(M.neonPink, -160.85, 104.1, -636.49, 26.91, 0.22, 0.22); // belt tracer X4-1
    B(M.steel, -175.57999999999998, 97.8, -625.045, 0.25, 13.0, 0.25); // mullion X4-0
    B(M.steel, -165.76, 97.8, -625.045, 0.25, 13.0, 0.25); // mullion X4-1
    B(M.steel, -155.94, 97.8, -625.045, 0.25, 13.0, 0.25); // mullion X4-2
    B(M.steel, -146.11999999999998, 97.8, -625.045, 0.25, 13.0, 0.25); // mullion X4-3
    B(M.steel, 120.81, 148.55, 771.63, 28.76, 1.0, 18.46); // belt trim X5-0
    B(M.marbleDark, 120.81, 149.35000000000002, 771.63, 29.360000000000003, 0.5, 19.060000000000002); // belt cap X5-0
    B(M.neonGold, 120.81, 147.85000000000002, 771.63, 29.16, 0.22, 0.22); // belt tracer X5-0
    B(M.steel, 120.81, 162.55, 771.63, 25.88, 1.0, 16.61); // belt trim X5-1
    B(M.marbleDark, 120.81, 163.35000000000002, 771.63, 26.48, 0.5, 17.21); // belt cap X5-1
    B(M.neonGold, 120.81, 161.85000000000002, 771.63, 26.28, 0.22, 0.22); // belt tracer X5-1
    B(M.steel, 106.43, 155.55, 781.0600000000001, 0.25, 13.0, 0.25); // mullion X5-0
    B(M.steel, 116.01666666666668, 155.55, 781.0600000000001, 0.25, 13.0, 0.25); // mullion X5-1
    B(M.steel, 125.60333333333334, 155.55, 781.0600000000001, 0.25, 13.0, 0.25); // mullion X5-2
    B(M.steel, 135.19, 155.55, 781.0600000000001, 0.25, 13.0, 0.25); // mullion X5-3
    B(M.steel, -915.07, 114.17, 510.01, 25.61, 1.0, 20.16); // belt trim X6-0
    B(M.marbleDark, -915.07, 114.97, 510.01, 26.21, 0.5, 20.76); // belt cap X6-0
    B(M.neonCyan, -915.07, 113.47, 510.01, 26.009999999999998, 0.22, 0.22); // belt tracer X6-0
    B(M.steel, -915.07, 128.17000000000002, 510.01, 23.05, 1.0, 18.14); // belt trim X6-1
    B(M.marbleDark, -915.07, 128.97, 510.01, 23.65, 0.5, 18.74); // belt cap X6-1
    B(M.neonCyan, -915.07, 127.47, 510.01, 23.45, 0.22, 0.22); // belt tracer X6-1
    B(M.steel, -927.875, 121.17, 520.2900000000001, 0.25, 13.0, 0.25); // mullion X6-0
    B(M.steel, -919.3383333333334, 121.17, 520.2900000000001, 0.25, 13.0, 0.25); // mullion X6-1
    B(M.steel, -910.8016666666666, 121.17, 520.2900000000001, 0.25, 13.0, 0.25); // mullion X6-2
    B(M.steel, -902.265, 121.17, 520.2900000000001, 0.25, 13.0, 0.25); // mullion X6-3
    B(M.steel, -202.2, 141.12, -184.18, 29.5, 1.0, 21.71); // belt trim X7-0
    B(M.marbleDark, -202.2, 141.92000000000002, -184.18, 30.1, 0.5, 22.310000000000002); // belt cap X7-0
    B(M.neonPink, -202.2, 140.42000000000002, -184.18, 29.9, 0.22, 0.22); // belt tracer X7-0
    B(M.steel, -202.2, 155.12, -184.18, 26.55, 1.0, 19.54); // belt trim X7-1
    B(M.marbleDark, -202.2, 155.92000000000002, -184.18, 27.15, 0.5, 20.14); // belt cap X7-1
    B(M.neonPink, -202.2, 154.42000000000002, -184.18, 26.95, 0.22, 0.22); // belt tracer X7-1
    B(M.steel, -216.95, 148.12, -173.12500000000003, 0.25, 13.0, 0.25); // mullion X7-0
    B(M.steel, -207.11666666666665, 148.12, -173.12500000000003, 0.25, 13.0, 0.25); // mullion X7-1
    B(M.steel, -197.28333333333333, 148.12, -173.12500000000003, 0.25, 13.0, 0.25); // mullion X7-2
    B(M.steel, -187.45, 148.12, -173.12500000000003, 0.25, 13.0, 0.25); // mullion X7-3
    B(M.steel, -767.66, 129.51, -860.09, 25.62, 1.0, 22.39); // belt trim X8-0
    B(M.marbleDark, -767.66, 130.31, -860.09, 26.220000000000002, 0.5, 22.990000000000002); // belt cap X8-0
    B(M.neonGold, -767.66, 128.81, -860.09, 26.02, 0.22, 0.22); // belt tracer X8-0
    B(M.steel, -767.66, 143.51, -860.09, 23.06, 1.0, 20.15); // belt trim X8-1
    B(M.marbleDark, -767.66, 144.31, -860.09, 23.66, 0.5, 20.75); // belt cap X8-1
    B(M.neonGold, -767.66, 142.81, -860.09, 23.46, 0.22, 0.22); // belt tracer X8-1
    B(M.steel, -780.4699999999999, 136.51, -848.6949999999999, 0.25, 13.0, 0.25); // mullion X8-0
    B(M.steel, -771.93, 136.51, -848.6949999999999, 0.25, 13.0, 0.25); // mullion X8-1
    B(M.steel, -763.3899999999999, 136.51, -848.6949999999999, 0.25, 13.0, 0.25); // mullion X8-2
    B(M.steel, -754.8499999999999, 136.51, -848.6949999999999, 0.25, 13.0, 0.25); // mullion X8-3
    B(M.steel, -394.26, 105.55, 7.75, 29.07, 1.0, 19.33); // belt trim X9-0
    B(M.marbleDark, -394.26, 106.35, 7.75, 29.67, 0.5, 19.93); // belt cap X9-0
    B(M.neonCyan, -394.26, 104.85, 7.75, 29.47, 0.22, 0.22); // belt tracer X9-0
    B(M.steel, -394.26, 119.55, 7.75, 26.16, 1.0, 17.4); // belt trim X9-1
    B(M.marbleDark, -394.26, 120.35, 7.75, 26.76, 0.5, 18.0); // belt cap X9-1
    B(M.neonCyan, -394.26, 118.85, 7.75, 26.56, 0.22, 0.22); // belt tracer X9-1
    B(M.steel, -408.795, 112.55, 17.615, 0.25, 13.0, 0.25); // mullion X9-0
    B(M.steel, -399.105, 112.55, 17.615, 0.25, 13.0, 0.25); // mullion X9-1
    B(M.steel, -389.415, 112.55, 17.615, 0.25, 13.0, 0.25); // mullion X9-2
    B(M.steel, -379.725, 112.55, 17.615, 0.25, 13.0, 0.25); // mullion X9-3
    B(M.steel, 548.04, 179.8, 247.11, 24.63, 1.0, 19.88); // belt trim X10-0
    B(M.marbleDark, 548.04, 180.60000000000002, 247.11, 25.23, 0.5, 20.48); // belt cap X10-0
    B(M.neonPink, 548.04, 179.10000000000002, 247.11, 25.029999999999998, 0.22, 0.22); // belt tracer X10-0
    B(M.steel, 548.04, 193.8, 247.11, 22.17, 1.0, 17.89); // belt trim X10-1
    B(M.marbleDark, 548.04, 194.60000000000002, 247.11, 22.77, 0.5, 18.49); // belt cap X10-1
    B(M.neonPink, 548.04, 193.10000000000002, 247.11, 22.57, 0.22, 0.22); // belt tracer X10-1
    B(M.steel, 535.7249999999999, 186.8, 257.25, 0.25, 13.0, 0.25); // mullion X10-0
    B(M.steel, 543.935, 186.8, 257.25, 0.25, 13.0, 0.25); // mullion X10-1
    B(M.steel, 552.1449999999999, 186.8, 257.25, 0.25, 13.0, 0.25); // mullion X10-2
    B(M.steel, 560.3549999999999, 186.8, 257.25, 0.25, 13.0, 0.25); // mullion X10-3
    B(M.steel, 259.5, 184.86, 296.82, 20.2, 1.0, 25.14); // belt trim X11-0
    B(M.marbleDark, 259.5, 185.66000000000003, 296.82, 20.8, 0.5, 25.740000000000002); // belt cap X11-0
    B(M.neonGold, 259.5, 184.16000000000003, 296.82, 20.599999999999998, 0.22, 0.22); // belt tracer X11-0
    B(M.steel, 259.5, 198.86, 296.82, 18.18, 1.0, 22.63); // belt trim X11-1
    B(M.marbleDark, 259.5, 199.66000000000003, 296.82, 18.78, 0.5, 23.23); // belt cap X11-1
    B(M.neonGold, 259.5, 198.16000000000003, 296.82, 18.58, 0.22, 0.22); // belt tracer X11-1
    B(M.steel, 249.4, 191.86, 309.59, 0.25, 13.0, 0.25); // mullion X11-0
    B(M.steel, 256.1333333333333, 191.86, 309.59, 0.25, 13.0, 0.25); // mullion X11-1
    B(M.steel, 262.8666666666667, 191.86, 309.59, 0.25, 13.0, 0.25); // mullion X11-2
    B(M.steel, 269.6, 191.86, 309.59, 0.25, 13.0, 0.25); // mullion X11-3
    B(M.steel, 555.58, 111.95, -526.68, 29.34, 1.0, 22.1); // belt trim X12-0
    B(M.marbleDark, 555.58, 112.75, -526.68, 29.94, 0.5, 22.700000000000003); // belt cap X12-0
    B(M.neonCyan, 555.58, 111.25, -526.68, 29.74, 0.22, 0.22); // belt tracer X12-0
    B(M.steel, 555.58, 125.95, -526.68, 26.41, 1.0, 19.89); // belt trim X12-1
    B(M.marbleDark, 555.58, 126.75, -526.68, 27.01, 0.5, 20.49); // belt cap X12-1
    B(M.neonCyan, 555.58, 125.25, -526.68, 26.81, 0.22, 0.22); // belt tracer X12-1
    B(M.steel, 540.9100000000001, 118.95, -515.43, 0.25, 13.0, 0.25); // mullion X12-0
    B(M.steel, 550.69, 118.95, -515.43, 0.25, 13.0, 0.25); // mullion X12-1
    B(M.steel, 560.47, 118.95, -515.43, 0.25, 13.0, 0.25); // mullion X12-2
    B(M.steel, 570.2500000000001, 118.95, -515.43, 0.25, 13.0, 0.25); // mullion X12-3
    B(M.steel, 551.12, 127.27, -677.65, 22.57, 1.0, 18.81); // belt trim X13-0
    B(M.marbleDark, 551.12, 128.07, -677.65, 23.17, 0.5, 19.41); // belt cap X13-0
    B(M.neonPink, 551.12, 126.57, -677.65, 22.97, 0.22, 0.22); // belt tracer X13-0
    B(M.steel, 551.12, 141.26999999999998, -677.65, 20.31, 1.0, 16.93); // belt trim X13-1
    B(M.marbleDark, 551.12, 142.07, -677.65, 20.91, 0.5, 17.53); // belt cap X13-1
    B(M.neonPink, 551.12, 140.57, -677.65, 20.71, 0.22, 0.22); // belt tracer X13-1
    B(M.steel, 539.835, 134.26999999999998, -668.045, 0.25, 13.0, 0.25); // mullion X13-0
    B(M.steel, 547.3583333333333, 134.26999999999998, -668.045, 0.25, 13.0, 0.25); // mullion X13-1
    B(M.steel, 554.8816666666667, 134.26999999999998, -668.045, 0.25, 13.0, 0.25); // mullion X13-2
    B(M.steel, 562.4050000000001, 134.26999999999998, -668.045, 0.25, 13.0, 0.25); // mullion X13-3
    B(M.steel, -587.66, 194.3, 509.95, 23.11, 1.0, 23.54); // belt trim X14-0
    B(M.marbleDark, -587.66, 195.10000000000002, 509.95, 23.71, 0.5, 24.14); // belt cap X14-0
    B(M.neonGold, -587.66, 193.60000000000002, 509.95, 23.509999999999998, 0.22, 0.22); // belt tracer X14-0
    B(M.steel, -587.66, 208.3, 509.95, 20.8, 1.0, 21.19); // belt trim X14-1
    B(M.marbleDark, -587.66, 209.10000000000002, 509.95, 21.4, 0.5, 21.79); // belt cap X14-1
    B(M.neonGold, -587.66, 207.60000000000002, 509.95, 21.2, 0.22, 0.22); // belt tracer X14-1
    B(M.steel, -599.2149999999999, 201.3, 521.9200000000001, 0.25, 13.0, 0.25); // mullion X14-0
    B(M.steel, -591.5116666666665, 201.3, 521.9200000000001, 0.25, 13.0, 0.25); // mullion X14-1
    B(M.steel, -583.8083333333333, 201.3, 521.9200000000001, 0.25, 13.0, 0.25); // mullion X14-2
    B(M.steel, -576.1049999999999, 201.3, 521.9200000000001, 0.25, 13.0, 0.25); // mullion X14-3
    B(M.steel, -393.2, 168.62, -573.39, 22.44, 1.0, 19.95); // belt trim X15-0
    B(M.marbleDark, -393.2, 169.42000000000002, -573.39, 23.040000000000003, 0.5, 20.55); // belt cap X15-0
    B(M.neonCyan, -393.2, 167.92000000000002, -573.39, 22.84, 0.22, 0.22); // belt tracer X15-0
    B(M.steel, -393.2, 182.62, -573.39, 20.2, 1.0, 17.95); // belt trim X15-1
    B(M.marbleDark, -393.2, 183.42000000000002, -573.39, 20.8, 0.5, 18.55); // belt cap X15-1
    B(M.neonCyan, -393.2, 181.92000000000002, -573.39, 20.6, 0.22, 0.22); // belt tracer X15-1
    B(M.steel, -404.42, 175.62, -563.2149999999999, 0.25, 13.0, 0.25); // mullion X15-0
    B(M.steel, -396.94, 175.62, -563.2149999999999, 0.25, 13.0, 0.25); // mullion X15-1
    B(M.steel, -389.46000000000004, 175.62, -563.2149999999999, 0.25, 13.0, 0.25); // mullion X15-2
    B(M.steel, -381.98, 175.62, -563.2149999999999, 0.25, 13.0, 0.25); // mullion X15-3
  }

  // ===== BLINKING BEACON CAPS (animated LOD hook) =====
  animated.push((t) => {
    const ph = (t * 0.8) % 2;
    for (let i = 0; i < _beacons.length; i++) {
      const m = _beacons[i]; if (!m) continue;
      const off = (typeof m._ph === 'number') ? m._ph * 2 : ((i * 0.37) % 2);
      m.isVisible = (((ph + off) | 0) % 2) === 0;
    }
  });
  return { stats, beacons: _beacons.length, blimps: _blimps.length };
}
