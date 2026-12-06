// Night-dressing megadetail - neon sign walls with glyph frames, district window
// variety packs, antenna farms, rooftop AC/prop clusters, string-light catenaries.
// KIT: only M.* shared mats + addBox/addCyl/addSphere/addSurfaceBox/addAABBCollider;
// seeded api.rand only; static instancing frozen via helpers; LOD via registerChunkMesh.
// DETAIL-gated: heavy trim/signage/catenary bulbs only when DETAIL >= 2 (3 = densest).
export function buildNightDressing(api) {
  const { M, addBox, addCyl, addSphere, addSurfaceBox, addAABBCollider,
    ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, LANDMARKS,
    getPotomacCenterZ, getPotomacHalfWidth, getDistrictAt,
    rand, isWaterAt, isPointInAnyCircle, registerChunkMesh, towers, animated } = api;
  const DETAIL = (api && typeof api.detail === "number") ? api.detail : 3;
  const R = () => rand();
  const glowPulse = [];
  function trackGlow(mesh) { if (mesh) glowPulse.push(mesh); return mesh; }
  let placed = 0;
  function skip(x, z) { return isWaterAt(x, z).inWater || isPointInAnyCircle(x, z); }
  function districtPalette(x, z) {
    const d = getDistrictAt(x, z);
    const id = (d && d.id) || (d && d.name) || "default";
    if (id === "neon_arcology" || id === "Neon Arcology") return 0;
    if (id === "canal_quarter" || id === "Canal Quarter") return 1;
    if (id === "capitol_marble" || id === "Capitol Marble") return 2;
    if (id === "orbital_industrial" || id === "Orbital Industrial") return 3;
    if (id === "blossom_biodome" || id === "Blossom Biodome") return 4;
    return 5;
  }
  // ---------- MODULE 1: neon sign walls with varied glyph frames ----------
  if (!skip(-447.56, 67.14)) { // neonwall V0 S0
    placed++;
    addBox(M.concrete, -447.56, 3.10, 67.14, 1.40, 6.20, 0.50, 270, true);
    addBox(M.marbleDark, -447.56, 6.42, 67.14, 1.70, 0.24, 0.70, 270);
    addBox(M.marbleDark, -447.56, -0.02, 67.14, 1.90, 0.24, 0.90, 270);
    addBox(M.neonCyan, -447.56, 1.20, 67.14, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, -447.56, 1.06, 67.14, 1.06, 0.05, 0.12, 270);
    addBox(M.neonPink, -447.56, 2.05, 67.14, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, -447.56, 1.91, 67.14, 1.06, 0.05, 0.12, 270);
    addBox(M.neonOrange, -447.56, 2.90, 67.14, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, -447.56, 2.76, 67.14, 1.06, 0.05, 0.12, 270);
    addBox(M.neonCyan, -447.56, 3.75, 67.14, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, -447.56, 3.61, 67.14, 1.06, 0.05, 0.12, 270);
    addBox(M.neonPink, -447.56, 4.60, 67.14, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, -447.56, 4.46, 67.14, 1.06, 0.05, 0.12, 270);
    addBox(M.neonOrange, -447.56, 5.45, 67.14, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, -447.56, 5.31, 67.14, 1.06, 0.05, 0.12, 270);
    addBox(M.steel, -447.56, 3.10, 67.14, 0.14, 6.40, 0.60, 270);
    trackGlow(addSphere(M.neonCyan, -447.56, 6.78, 67.14, 0.22, 0.22, 0.22));
    if (DETAIL >= 2) {
    trackGlow(addBox(M.lampGlow, -447.56, 1.60, 67.14, 0.10, 0.10, 0.56, 270));
    trackGlow(addBox(M.lampGlow, -447.56, 2.90, 67.14, 0.10, 0.10, 0.56, 270));
    trackGlow(addBox(M.lampGlow, -447.56, 4.20, 67.14, 0.10, 0.10, 0.56, 270));
    trackGlow(addBox(M.lampGlow, -447.56, 5.50, 67.14, 0.10, 0.10, 0.56, 270));
    addBox(M.steel, -447.56, 0.42, 67.14, 1.60, 0.16, 0.70, 270);
    addBox(M.neonPink, -447.56, 6.10, 67.14, 1.20, 0.10, 0.12, 270);
    }
  }
  if (!skip(-416.45, 63.01)) { // neonwall V1 S1
    placed++;
    addBox(M.brickNeo, -416.45, 4.40, 63.01, 7.20, 1.60, 0.60, 270, true);
    addBox(M.steel, -416.45, 5.32, 63.01, 7.50, 0.14, 0.72, 270);
    addBox(M.steel, -416.45, 3.48, 63.01, 7.50, 0.14, 0.72, 270);
    addBox(M.neonGreen, -416.45, 4.40, 59.91, 0.14, 1.10, 0.66, 270); // tube T0
    addBox(M.neonGold, -416.45, 4.40, 60.80, 0.14, 1.10, 0.66, 270); // tube T1
    addBox(M.neonGreen, -416.45, 4.40, 61.69, 0.14, 1.10, 0.66, 270); // tube T2
    addBox(M.neonGold, -416.45, 4.40, 62.58, 0.14, 1.10, 0.66, 270); // tube T3
    addBox(M.neonGreen, -416.45, 4.40, 63.47, 0.14, 1.10, 0.66, 270); // tube T4
    addBox(M.neonGold, -416.45, 4.40, 64.36, 0.14, 1.10, 0.66, 270); // tube T5
    addBox(M.neonGreen, -416.45, 4.40, 65.25, 0.14, 1.10, 0.66, 270); // tube T6
    addBox(M.neonGold, -416.45, 4.40, 66.14, 0.14, 1.10, 0.66, 270); // tube T7
    addBox(M.marble, -416.45, 5.52, 63.01, 7.70, 0.12, 0.80, 270);
    if (DETAIL >= 2) {
    trackGlow(addSphere(M.lampGlow, -416.45, 3.18, 59.91, 0.09, 0.09, 0.09)); // bulb B0
    trackGlow(addSphere(M.lampGlow, -416.45, 3.18, 60.80, 0.09, 0.09, 0.09)); // bulb B1
    trackGlow(addSphere(M.lampGlow, -416.45, 3.18, 61.69, 0.09, 0.09, 0.09)); // bulb B2
    trackGlow(addSphere(M.lampGlow, -416.45, 3.18, 62.58, 0.09, 0.09, 0.09)); // bulb B3
    trackGlow(addSphere(M.lampGlow, -416.45, 3.18, 63.47, 0.09, 0.09, 0.09)); // bulb B4
    trackGlow(addSphere(M.lampGlow, -416.45, 3.18, 64.36, 0.09, 0.09, 0.09)); // bulb B5
    trackGlow(addSphere(M.lampGlow, -416.45, 3.18, 65.25, 0.09, 0.09, 0.09)); // bulb B6
    trackGlow(addSphere(M.lampGlow, -416.45, 3.18, 66.14, 0.09, 0.09, 0.09)); // bulb B7
    addBox(M.neonPurple, -416.45, 4.40, 63.01, 7.30, 0.08, 0.10, 270);
    addCyl(M.steel, -416.45, 2.60, 63.01, 0.18, 1.60);
    }
  }
  if (!skip(-393.37, 65.42)) { // neonwall V2 S2
    placed++;
    addBox(M.pentagonWall, -393.37, 3.60, 65.42, 5.40, 5.20, 0.50, 270, true);
    addBox(M.steel, -393.37, 1.90, 65.42, 1.30, 1.30, 0.56, 270);
    addBox(M.neonCyan, -393.37, 1.90, 65.42, 1.02, 0.14, 0.60, 270);
    addBox(M.neonCyan, -393.37, 1.90, 65.42, 0.14, 1.02, 0.60, 270);
    addBox(M.steel, -393.37, 3.60, 65.42, 1.30, 1.30, 0.56, 270);
    addBox(M.neonPink, -393.37, 3.60, 65.42, 1.02, 0.14, 0.60, 270);
    addBox(M.neonPink, -393.37, 3.60, 65.42, 0.14, 1.02, 0.60, 270);
    addBox(M.steel, -393.37, 5.30, 65.42, 1.30, 1.30, 0.56, 270);
    addBox(M.neonCyan, -393.37, 5.30, 65.42, 1.02, 0.14, 0.60, 270);
    addBox(M.neonCyan, -393.37, 5.30, 65.42, 0.14, 1.02, 0.60, 270);
    addBox(M.steel, -393.37, 1.90, 65.42, 1.30, 1.30, 0.56, 270);
    addBox(M.neonPink, -393.37, 1.90, 65.42, 1.02, 0.14, 0.60, 270);
    addBox(M.neonPink, -393.37, 1.90, 65.42, 0.14, 1.02, 0.60, 270);
    addBox(M.steel, -393.37, 3.60, 65.42, 1.30, 1.30, 0.56, 270);
    addBox(M.neonCyan, -393.37, 3.60, 65.42, 1.02, 0.14, 0.60, 270);
    addBox(M.neonCyan, -393.37, 3.60, 65.42, 0.14, 1.02, 0.60, 270);
    addBox(M.steel, -393.37, 5.30, 65.42, 1.30, 1.30, 0.56, 270);
    addBox(M.neonPink, -393.37, 5.30, 65.42, 1.02, 0.14, 0.60, 270);
    addBox(M.neonPink, -393.37, 5.30, 65.42, 0.14, 1.02, 0.60, 270);
    addBox(M.steel, -393.37, 1.90, 65.42, 1.30, 1.30, 0.56, 270);
    addBox(M.neonCyan, -393.37, 1.90, 65.42, 1.02, 0.14, 0.60, 270);
    addBox(M.neonCyan, -393.37, 1.90, 65.42, 0.14, 1.02, 0.60, 270);
    addBox(M.steel, -393.37, 3.60, 65.42, 1.30, 1.30, 0.56, 270);
    addBox(M.neonPink, -393.37, 3.60, 65.42, 1.02, 0.14, 0.60, 270);
    addBox(M.neonPink, -393.37, 3.60, 65.42, 0.14, 1.02, 0.60, 270);
    addBox(M.steel, -393.37, 5.30, 65.42, 1.30, 1.30, 0.56, 270);
    addBox(M.neonCyan, -393.37, 5.30, 65.42, 1.02, 0.14, 0.60, 270);
    addBox(M.neonCyan, -393.37, 5.30, 65.42, 0.14, 1.02, 0.60, 270);
    addCyl(M.neonOrange, -393.37, 3.60, 65.42, 0.90, 0.20);
    addBox(M.marbleDark, -393.37, 6.40, 65.42, 5.70, 0.22, 0.66, 270);
    if (DETAIL >= 2) {
    addBox(M.steel, -393.37, 0.80, 65.42, 5.70, 0.18, 0.66, 270);
    addSphere(M.lampGlow, -393.37, 6.62, 65.42, 0.10, 0.10, 0.10); // crown C0
    addSphere(M.lampGlow, -393.37, 6.62, 65.42, 0.10, 0.10, 0.10); // crown C1
    addSphere(M.lampGlow, -393.37, 6.62, 65.42, 0.10, 0.10, 0.10); // crown C2
    addBox(M.neonPink, -393.37, 3.60, 65.42, 0.16, 5.20, 0.58, 270);
    }
  }
  if (!skip(-359.40, 67.26)) { // neonwall V3 S3
    placed++;
    addBox(M.concrete, -359.40, 3.30, 67.26, 4.60, 4.40, 0.50, 0, true);
    addBox(M.concrete, -359.40, 3.30, 67.26, 0.50, 4.40, 4.60, 0);
    addBox(M.neonPurple, -359.40, 1.60, 67.26, 4.70, 0.11, 0.12, 0);
    addBox(M.neonGold, -359.40, 1.60, 67.26, 0.12, 0.11, 4.70, 0);
    addBox(M.neonGreen, -359.40, 2.35, 67.26, 4.70, 0.11, 0.12, 0);
    addBox(M.neonPurple, -359.40, 2.35, 67.26, 0.12, 0.11, 4.70, 0);
    addBox(M.neonPurple, -359.40, 3.10, 67.26, 4.70, 0.11, 0.12, 0);
    addBox(M.neonGold, -359.40, 3.10, 67.26, 0.12, 0.11, 4.70, 0);
    addBox(M.neonGreen, -359.40, 3.85, 67.26, 4.70, 0.11, 0.12, 0);
    addBox(M.neonPurple, -359.40, 3.85, 67.26, 0.12, 0.11, 4.70, 0);
    addBox(M.neonPurple, -359.40, 4.60, 67.26, 4.70, 0.11, 0.12, 0);
    addBox(M.neonGold, -359.40, 4.60, 67.26, 0.12, 0.11, 4.70, 0);
    addBox(M.steel, -359.40, 5.66, 67.26, 4.90, 0.16, 0.66, 0);
    addBox(M.steel, -359.40, 5.66, 67.26, 0.66, 0.16, 4.90, 0);
    if (DETAIL >= 2) {
    addBox(M.marble, -359.40, 5.86, 67.26, 5.05, 0.12, 0.72, 0);
    addSphere(M.neonGold, -359.40, 6.10, 67.26, 0.20, 0.20, 0.20);
    trackGlow(addBox(M.lampGlow, -359.40, 2.00, 67.26, 0.09, 0.09, 0.62, 0));
    trackGlow(addBox(M.lampGlow, -359.40, 3.10, 67.26, 0.09, 0.09, 0.62, 0));
    trackGlow(addBox(M.lampGlow, -359.40, 4.20, 67.26, 0.09, 0.09, 0.62, 0));
    }
  }
  if (!skip(-318.73, 63.46)) { // neonwall V4 S4
    placed++;
    addBox(M.brickNeo, -318.73, 2.80, 63.46, 6.00, 4.00, 0.55, 270, true);
    addBox(M.brickNeo, -318.73, 5.30, 63.46, 4.40, 1.00, 0.55, 270);
    addBox(M.brickNeo, -318.73, 5.95, 63.46, 2.80, 0.60, 0.55, 270);
    addBox(M.steel, -318.73, 2.80, 63.46, 0.30, 4.10, 0.62, 270);
    addBox(M.steel, -318.73, 2.80, 63.46, 0.30, 4.10, 0.62, 270);
    addBox(M.neonOrange, -318.73, 1.50, 63.46, 5.20, 0.11, 0.12, 270);
    addBox(M.neonCyan, -318.73, 2.20, 63.46, 5.20, 0.11, 0.12, 270);
    addBox(M.neonPink, -318.73, 2.90, 63.46, 5.20, 0.11, 0.12, 270);
    addBox(M.neonOrange, -318.73, 3.60, 63.46, 5.20, 0.11, 0.12, 270);
    addBox(M.neonCyan, -318.73, 4.30, 63.46, 5.20, 0.11, 0.12, 270);
    addCyl(M.neonCyan, -318.73, 6.45, 63.46, 0.70, 0.18);
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, -318.73, 5.30, 63.46, 0.10, 0.10, 0.10); // arch bulb A0
    addSphere(M.lampGlow, -318.73, 5.30, 63.46, 0.10, 0.10, 0.10); // arch bulb A1
    addSphere(M.lampGlow, -318.73, 5.30, 63.46, 0.10, 0.10, 0.10); // arch bulb A2
    addSphere(M.lampGlow, -318.73, 5.30, 63.46, 0.10, 0.10, 0.10); // arch bulb A3
    addSphere(M.lampGlow, -318.73, 5.30, 63.46, 0.10, 0.10, 0.10); // arch bulb A4
    addBox(M.marbleDark, -318.73, 0.60, 63.46, 6.30, 0.20, 0.70, 270);
    addBox(M.neonPink, -318.73, 5.95, 63.46, 2.90, 0.09, 0.12, 270);
    }
  }
  if (!skip(-295.89, 60.02)) { // neonwall V5 S5
    placed++;
    addBox(M.armorDeck, -295.89, 3.50, 60.02, 5.80, 4.60, 0.55, 90, true);
    addBox(M.neonPurple, -295.89, 2.10, 60.02, 5.90, 0.55, 0.14, 90);
    addBox(M.steel, -295.89, 2.46, 60.02, 6.00, 0.10, 0.60, 90);
    addBox(M.steel, -295.89, 1.74, 60.02, 6.00, 0.10, 0.60, 90);
    addBox(M.neonGold, -295.89, 3.50, 60.02, 5.90, 0.55, 0.14, 90);
    addBox(M.steel, -295.89, 3.86, 60.02, 6.00, 0.10, 0.60, 90);
    addBox(M.steel, -295.89, 3.14, 60.02, 6.00, 0.10, 0.60, 90);
    addBox(M.neonGreen, -295.89, 4.90, 60.02, 5.90, 0.55, 0.14, 90);
    addBox(M.steel, -295.89, 5.26, 60.02, 6.00, 0.10, 0.60, 90);
    addBox(M.steel, -295.89, 4.54, 60.02, 6.00, 0.10, 0.60, 90);
    addBox(M.steel, -295.89, 6.05, 60.02, 6.00, 0.14, 0.66, 90);
    addSphere(M.neonPurple, -295.89, 6.35, 60.02, 0.18, 0.18, 0.18);
    addSphere(M.neonGreen, -295.89, 6.35, 60.02, 0.18, 0.18, 0.18);
    if (DETAIL >= 2) {
    trackGlow(addBox(M.lampGlow, -295.89, 2.10, 60.02, 0.08, 0.08, 0.60, 90));
    trackGlow(addBox(M.lampGlow, -295.89, 3.50, 60.02, 0.08, 0.08, 0.60, 90));
    trackGlow(addBox(M.lampGlow, -295.89, 4.90, 60.02, 0.08, 0.08, 0.60, 90));
    addBox(M.marble, -295.89, 0.90, 60.02, 6.10, 0.18, 0.70, 90);
    addCyl(M.steel, -295.89, 6.20, 60.02, 0.14, 0.60);
    }
  }
  if (!skip(-256.99, 61.59)) { // neonwall V0 S6
    placed++;
    addBox(M.concrete, -256.99, 3.10, 61.59, 1.40, 6.20, 0.50, 180, true);
    addBox(M.marbleDark, -256.99, 6.42, 61.59, 1.70, 0.24, 0.70, 180);
    addBox(M.marbleDark, -256.99, -0.02, 61.59, 1.90, 0.24, 0.90, 180);
    addBox(M.neonCyan, -256.99, 1.20, 61.59, 0.92, 0.12, 0.10, 180);
    addBox(M.steel, -256.99, 1.06, 61.59, 1.06, 0.05, 0.12, 180);
    addBox(M.neonPink, -256.99, 2.05, 61.59, 0.92, 0.12, 0.10, 180);
    addBox(M.steel, -256.99, 1.91, 61.59, 1.06, 0.05, 0.12, 180);
    addBox(M.neonOrange, -256.99, 2.90, 61.59, 0.92, 0.12, 0.10, 180);
    addBox(M.steel, -256.99, 2.76, 61.59, 1.06, 0.05, 0.12, 180);
    addBox(M.neonCyan, -256.99, 3.75, 61.59, 0.92, 0.12, 0.10, 180);
    addBox(M.steel, -256.99, 3.61, 61.59, 1.06, 0.05, 0.12, 180);
    addBox(M.neonPink, -256.99, 4.60, 61.59, 0.92, 0.12, 0.10, 180);
    addBox(M.steel, -256.99, 4.46, 61.59, 1.06, 0.05, 0.12, 180);
    addBox(M.neonOrange, -256.99, 5.45, 61.59, 0.92, 0.12, 0.10, 180);
    addBox(M.steel, -256.99, 5.31, 61.59, 1.06, 0.05, 0.12, 180);
    addBox(M.steel, -256.99, 3.10, 61.59, 0.14, 6.40, 0.60, 180);
    addSphere(M.neonCyan, -256.99, 6.78, 61.59, 0.22, 0.22, 0.22);
    if (DETAIL >= 2) {
    trackGlow(addBox(M.lampGlow, -256.99, 1.60, 61.59, 0.10, 0.10, 0.56, 180));
    trackGlow(addBox(M.lampGlow, -256.99, 2.90, 61.59, 0.10, 0.10, 0.56, 180));
    trackGlow(addBox(M.lampGlow, -256.99, 4.20, 61.59, 0.10, 0.10, 0.56, 180));
    trackGlow(addBox(M.lampGlow, -256.99, 5.50, 61.59, 0.10, 0.10, 0.56, 180));
    addBox(M.steel, -256.99, 0.42, 61.59, 1.60, 0.16, 0.70, 180);
    addBox(M.neonPink, -256.99, 6.10, 61.59, 1.20, 0.10, 0.12, 180);
    }
  }
  if (!skip(-226.26, 65.26)) { // neonwall V1 S7
    placed++;
    addBox(M.brickNeo, -226.26, 4.40, 65.26, 7.20, 1.60, 0.60, 180, true);
    addBox(M.steel, -226.26, 5.32, 65.26, 7.50, 0.14, 0.72, 180);
    addBox(M.steel, -226.26, 3.48, 65.26, 7.50, 0.14, 0.72, 180);
    addBox(M.neonGreen, -226.26, 4.40, 65.26, 0.14, 1.10, 0.66, 180); // tube T0
    addBox(M.neonGold, -226.26, 4.40, 65.26, 0.14, 1.10, 0.66, 180); // tube T1
    addBox(M.neonGreen, -226.26, 4.40, 65.26, 0.14, 1.10, 0.66, 180); // tube T2
    addBox(M.neonGold, -226.26, 4.40, 65.26, 0.14, 1.10, 0.66, 180); // tube T3
    addBox(M.neonGreen, -226.26, 4.40, 65.26, 0.14, 1.10, 0.66, 180); // tube T4
    addBox(M.neonGold, -226.26, 4.40, 65.26, 0.14, 1.10, 0.66, 180); // tube T5
    addBox(M.neonGreen, -226.26, 4.40, 65.26, 0.14, 1.10, 0.66, 180); // tube T6
    addBox(M.neonGold, -226.26, 4.40, 65.26, 0.14, 1.10, 0.66, 180); // tube T7
    addBox(M.marble, -226.26, 5.52, 65.26, 7.70, 0.12, 0.80, 180);
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, -226.26, 3.18, 65.26, 0.09, 0.09, 0.09); // bulb B0
    addSphere(M.lampGlow, -226.26, 3.18, 65.26, 0.09, 0.09, 0.09); // bulb B1
    addSphere(M.lampGlow, -226.26, 3.18, 65.26, 0.09, 0.09, 0.09); // bulb B2
    addSphere(M.lampGlow, -226.26, 3.18, 65.26, 0.09, 0.09, 0.09); // bulb B3
    addSphere(M.lampGlow, -226.26, 3.18, 65.26, 0.09, 0.09, 0.09); // bulb B4
    addSphere(M.lampGlow, -226.26, 3.18, 65.26, 0.09, 0.09, 0.09); // bulb B5
    addSphere(M.lampGlow, -226.26, 3.18, 65.26, 0.09, 0.09, 0.09); // bulb B6
    addSphere(M.lampGlow, -226.26, 3.18, 65.26, 0.09, 0.09, 0.09); // bulb B7
    addBox(M.neonPurple, -226.26, 4.40, 65.26, 7.30, 0.08, 0.10, 180);
    addCyl(M.steel, -226.26, 2.60, 65.26, 0.18, 1.60);
    }
  }
  if (!skip(-198.66, 60.97)) { // neonwall V2 S8
    placed++;
    addBox(M.pentagonWall, -198.66, 3.60, 60.97, 5.40, 5.20, 0.50, 180, true);
    addBox(M.steel, -198.66, 1.90, 60.97, 1.30, 1.30, 0.56, 180);
    addBox(M.neonCyan, -198.66, 1.90, 60.97, 1.02, 0.14, 0.60, 180);
    addBox(M.neonCyan, -198.66, 1.90, 60.97, 0.14, 1.02, 0.60, 180);
    addBox(M.steel, -198.66, 3.60, 60.97, 1.30, 1.30, 0.56, 180);
    addBox(M.neonPink, -198.66, 3.60, 60.97, 1.02, 0.14, 0.60, 180);
    addBox(M.neonPink, -198.66, 3.60, 60.97, 0.14, 1.02, 0.60, 180);
    addBox(M.steel, -198.66, 5.30, 60.97, 1.30, 1.30, 0.56, 180);
    addBox(M.neonCyan, -198.66, 5.30, 60.97, 1.02, 0.14, 0.60, 180);
    addBox(M.neonCyan, -198.66, 5.30, 60.97, 0.14, 1.02, 0.60, 180);
    addBox(M.steel, -198.66, 1.90, 60.97, 1.30, 1.30, 0.56, 180);
    addBox(M.neonPink, -198.66, 1.90, 60.97, 1.02, 0.14, 0.60, 180);
    addBox(M.neonPink, -198.66, 1.90, 60.97, 0.14, 1.02, 0.60, 180);
    addBox(M.steel, -198.66, 3.60, 60.97, 1.30, 1.30, 0.56, 180);
    addBox(M.neonCyan, -198.66, 3.60, 60.97, 1.02, 0.14, 0.60, 180);
    addBox(M.neonCyan, -198.66, 3.60, 60.97, 0.14, 1.02, 0.60, 180);
    addBox(M.steel, -198.66, 5.30, 60.97, 1.30, 1.30, 0.56, 180);
    addBox(M.neonPink, -198.66, 5.30, 60.97, 1.02, 0.14, 0.60, 180);
    addBox(M.neonPink, -198.66, 5.30, 60.97, 0.14, 1.02, 0.60, 180);
    addBox(M.steel, -198.66, 1.90, 60.97, 1.30, 1.30, 0.56, 180);
    addBox(M.neonCyan, -198.66, 1.90, 60.97, 1.02, 0.14, 0.60, 180);
    addBox(M.neonCyan, -198.66, 1.90, 60.97, 0.14, 1.02, 0.60, 180);
    addBox(M.steel, -198.66, 3.60, 60.97, 1.30, 1.30, 0.56, 180);
    addBox(M.neonPink, -198.66, 3.60, 60.97, 1.02, 0.14, 0.60, 180);
    addBox(M.neonPink, -198.66, 3.60, 60.97, 0.14, 1.02, 0.60, 180);
    addBox(M.steel, -198.66, 5.30, 60.97, 1.30, 1.30, 0.56, 180);
    addBox(M.neonCyan, -198.66, 5.30, 60.97, 1.02, 0.14, 0.60, 180);
    addBox(M.neonCyan, -198.66, 5.30, 60.97, 0.14, 1.02, 0.60, 180);
    addCyl(M.neonOrange, -198.66, 3.60, 60.97, 0.90, 0.20);
    addBox(M.marbleDark, -198.66, 6.40, 60.97, 5.70, 0.22, 0.66, 180);
    if (DETAIL >= 2) {
    addBox(M.steel, -198.66, 0.80, 60.97, 5.70, 0.18, 0.66, 180);
    addSphere(M.lampGlow, -198.66, 6.62, 60.97, 0.10, 0.10, 0.10); // crown C0
    addSphere(M.lampGlow, -198.66, 6.62, 60.97, 0.10, 0.10, 0.10); // crown C1
    addSphere(M.lampGlow, -198.66, 6.62, 60.97, 0.10, 0.10, 0.10); // crown C2
    addBox(M.neonPink, -198.66, 3.60, 60.97, 0.16, 5.20, 0.58, 180);
    }
  }
  if (!skip(-176.32, 65.08)) { // neonwall V3 S9
    placed++;
    addBox(M.concrete, -176.32, 3.30, 65.08, 4.60, 4.40, 0.50, 0, true);
    addBox(M.concrete, -176.32, 3.30, 65.08, 0.50, 4.40, 4.60, 0);
    addBox(M.neonPurple, -176.32, 1.60, 65.08, 4.70, 0.11, 0.12, 0);
    addBox(M.neonGold, -176.32, 1.60, 65.08, 0.12, 0.11, 4.70, 0);
    addBox(M.neonGreen, -176.32, 2.35, 65.08, 4.70, 0.11, 0.12, 0);
    addBox(M.neonPurple, -176.32, 2.35, 65.08, 0.12, 0.11, 4.70, 0);
    addBox(M.neonPurple, -176.32, 3.10, 65.08, 4.70, 0.11, 0.12, 0);
    addBox(M.neonGold, -176.32, 3.10, 65.08, 0.12, 0.11, 4.70, 0);
    addBox(M.neonGreen, -176.32, 3.85, 65.08, 4.70, 0.11, 0.12, 0);
    addBox(M.neonPurple, -176.32, 3.85, 65.08, 0.12, 0.11, 4.70, 0);
    addBox(M.neonPurple, -176.32, 4.60, 65.08, 4.70, 0.11, 0.12, 0);
    addBox(M.neonGold, -176.32, 4.60, 65.08, 0.12, 0.11, 4.70, 0);
    addBox(M.steel, -176.32, 5.66, 65.08, 4.90, 0.16, 0.66, 0);
    addBox(M.steel, -176.32, 5.66, 65.08, 0.66, 0.16, 4.90, 0);
    if (DETAIL >= 2) {
    addBox(M.marble, -176.32, 5.86, 65.08, 5.05, 0.12, 0.72, 0);
    addSphere(M.neonGold, -176.32, 6.10, 65.08, 0.20, 0.20, 0.20);
    trackGlow(addBox(M.lampGlow, -176.32, 2.00, 65.08, 0.09, 0.09, 0.62, 0));
    trackGlow(addBox(M.lampGlow, -176.32, 3.10, 65.08, 0.09, 0.09, 0.62, 0));
    trackGlow(addBox(M.lampGlow, -176.32, 4.20, 65.08, 0.09, 0.09, 0.62, 0));
    }
  }
  if (!skip(-138.63, 60.40)) { // neonwall V4 S10
    placed++;
    addBox(M.brickNeo, -138.63, 2.80, 60.40, 6.00, 4.00, 0.55, 180, true);
    addBox(M.brickNeo, -138.63, 5.30, 60.40, 4.40, 1.00, 0.55, 180);
    addBox(M.brickNeo, -138.63, 5.95, 60.40, 2.80, 0.60, 0.55, 180);
    addBox(M.steel, -138.63, 2.80, 60.40, 0.30, 4.10, 0.62, 180);
    addBox(M.steel, -138.63, 2.80, 60.40, 0.30, 4.10, 0.62, 180);
    addBox(M.neonOrange, -138.63, 1.50, 60.40, 5.20, 0.11, 0.12, 180);
    addBox(M.neonCyan, -138.63, 2.20, 60.40, 5.20, 0.11, 0.12, 180);
    addBox(M.neonPink, -138.63, 2.90, 60.40, 5.20, 0.11, 0.12, 180);
    addBox(M.neonOrange, -138.63, 3.60, 60.40, 5.20, 0.11, 0.12, 180);
    addBox(M.neonCyan, -138.63, 4.30, 60.40, 5.20, 0.11, 0.12, 180);
    addCyl(M.neonCyan, -138.63, 6.45, 60.40, 0.70, 0.18);
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, -138.63, 5.30, 60.40, 0.10, 0.10, 0.10); // arch bulb A0
    addSphere(M.lampGlow, -138.63, 5.30, 60.40, 0.10, 0.10, 0.10); // arch bulb A1
    addSphere(M.lampGlow, -138.63, 5.30, 60.40, 0.10, 0.10, 0.10); // arch bulb A2
    addSphere(M.lampGlow, -138.63, 5.30, 60.40, 0.10, 0.10, 0.10); // arch bulb A3
    addSphere(M.lampGlow, -138.63, 5.30, 60.40, 0.10, 0.10, 0.10); // arch bulb A4
    addBox(M.marbleDark, -138.63, 0.60, 60.40, 6.30, 0.20, 0.70, 180);
    addBox(M.neonPink, -138.63, 5.95, 60.40, 2.90, 0.09, 0.12, 180);
    }
  }
  if (!skip(-105.30, 61.23)) { // neonwall V5 S11
    placed++;
    addBox(M.armorDeck, -105.30, 3.50, 61.23, 5.80, 4.60, 0.55, 180, true);
    addBox(M.neonPurple, -105.30, 2.10, 61.23, 5.90, 0.55, 0.14, 180);
    addBox(M.steel, -105.30, 2.46, 61.23, 6.00, 0.10, 0.60, 180);
    addBox(M.steel, -105.30, 1.74, 61.23, 6.00, 0.10, 0.60, 180);
    addBox(M.neonGold, -105.30, 3.50, 61.23, 5.90, 0.55, 0.14, 180);
    addBox(M.steel, -105.30, 3.86, 61.23, 6.00, 0.10, 0.60, 180);
    addBox(M.steel, -105.30, 3.14, 61.23, 6.00, 0.10, 0.60, 180);
    addBox(M.neonGreen, -105.30, 4.90, 61.23, 5.90, 0.55, 0.14, 180);
    addBox(M.steel, -105.30, 5.26, 61.23, 6.00, 0.10, 0.60, 180);
    addBox(M.steel, -105.30, 4.54, 61.23, 6.00, 0.10, 0.60, 180);
    addBox(M.steel, -105.30, 6.05, 61.23, 6.00, 0.14, 0.66, 180);
    addSphere(M.neonPurple, -105.30, 6.35, 61.23, 0.18, 0.18, 0.18);
    addSphere(M.neonGreen, -105.30, 6.35, 61.23, 0.18, 0.18, 0.18);
    if (DETAIL >= 2) {
    trackGlow(addBox(M.lampGlow, -105.30, 2.10, 61.23, 0.08, 0.08, 0.60, 180));
    trackGlow(addBox(M.lampGlow, -105.30, 3.50, 61.23, 0.08, 0.08, 0.60, 180));
    trackGlow(addBox(M.lampGlow, -105.30, 4.90, 61.23, 0.08, 0.08, 0.60, 180));
    addBox(M.marble, -105.30, 0.90, 61.23, 6.10, 0.18, 0.70, 180);
    addCyl(M.steel, -105.30, 6.20, 61.23, 0.14, 0.60);
    }
  }
  if (!skip(-77.11, 62.34)) { // neonwall V0 S12
    placed++;
    addBox(M.concrete, -77.11, 3.10, 62.34, 1.40, 6.20, 0.50, 270, true);
    addBox(M.marbleDark, -77.11, 6.42, 62.34, 1.70, 0.24, 0.70, 270);
    addBox(M.marbleDark, -77.11, -0.02, 62.34, 1.90, 0.24, 0.90, 270);
    addBox(M.neonCyan, -77.11, 1.20, 62.34, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, -77.11, 1.06, 62.34, 1.06, 0.05, 0.12, 270);
    addBox(M.neonPink, -77.11, 2.05, 62.34, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, -77.11, 1.91, 62.34, 1.06, 0.05, 0.12, 270);
    addBox(M.neonOrange, -77.11, 2.90, 62.34, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, -77.11, 2.76, 62.34, 1.06, 0.05, 0.12, 270);
    addBox(M.neonCyan, -77.11, 3.75, 62.34, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, -77.11, 3.61, 62.34, 1.06, 0.05, 0.12, 270);
    addBox(M.neonPink, -77.11, 4.60, 62.34, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, -77.11, 4.46, 62.34, 1.06, 0.05, 0.12, 270);
    addBox(M.neonOrange, -77.11, 5.45, 62.34, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, -77.11, 5.31, 62.34, 1.06, 0.05, 0.12, 270);
    addBox(M.steel, -77.11, 3.10, 62.34, 0.14, 6.40, 0.60, 270);
    addSphere(M.neonCyan, -77.11, 6.78, 62.34, 0.22, 0.22, 0.22);
    if (DETAIL >= 2) {
    trackGlow(addBox(M.lampGlow, -77.11, 1.60, 62.34, 0.10, 0.10, 0.56, 270));
    trackGlow(addBox(M.lampGlow, -77.11, 2.90, 62.34, 0.10, 0.10, 0.56, 270));
    trackGlow(addBox(M.lampGlow, -77.11, 4.20, 62.34, 0.10, 0.10, 0.56, 270));
    trackGlow(addBox(M.lampGlow, -77.11, 5.50, 62.34, 0.10, 0.10, 0.56, 270));
    addBox(M.steel, -77.11, 0.42, 62.34, 1.60, 0.16, 0.70, 270);
    addBox(M.neonPink, -77.11, 6.10, 62.34, 1.20, 0.10, 0.12, 270);
    }
  }
  if (!skip(-47.38, 63.79)) { // neonwall V1 S13
    placed++;
    addBox(M.brickNeo, -47.38, 4.40, 63.79, 7.20, 1.60, 0.60, 180, true);
    addBox(M.steel, -47.38, 5.32, 63.79, 7.50, 0.14, 0.72, 180);
    addBox(M.steel, -47.38, 3.48, 63.79, 7.50, 0.14, 0.72, 180);
    addBox(M.neonGreen, -47.38, 4.40, 63.79, 0.14, 1.10, 0.66, 180); // tube T0
    addBox(M.neonGold, -47.38, 4.40, 63.79, 0.14, 1.10, 0.66, 180); // tube T1
    addBox(M.neonGreen, -47.38, 4.40, 63.79, 0.14, 1.10, 0.66, 180); // tube T2
    addBox(M.neonGold, -47.38, 4.40, 63.79, 0.14, 1.10, 0.66, 180); // tube T3
    addBox(M.neonGreen, -47.38, 4.40, 63.79, 0.14, 1.10, 0.66, 180); // tube T4
    addBox(M.neonGold, -47.38, 4.40, 63.79, 0.14, 1.10, 0.66, 180); // tube T5
    addBox(M.neonGreen, -47.38, 4.40, 63.79, 0.14, 1.10, 0.66, 180); // tube T6
    addBox(M.neonGold, -47.38, 4.40, 63.79, 0.14, 1.10, 0.66, 180); // tube T7
    addBox(M.marble, -47.38, 5.52, 63.79, 7.70, 0.12, 0.80, 180);
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, -47.38, 3.18, 63.79, 0.09, 0.09, 0.09); // bulb B0
    addSphere(M.lampGlow, -47.38, 3.18, 63.79, 0.09, 0.09, 0.09); // bulb B1
    addSphere(M.lampGlow, -47.38, 3.18, 63.79, 0.09, 0.09, 0.09); // bulb B2
    addSphere(M.lampGlow, -47.38, 3.18, 63.79, 0.09, 0.09, 0.09); // bulb B3
    addSphere(M.lampGlow, -47.38, 3.18, 63.79, 0.09, 0.09, 0.09); // bulb B4
    addSphere(M.lampGlow, -47.38, 3.18, 63.79, 0.09, 0.09, 0.09); // bulb B5
    addSphere(M.lampGlow, -47.38, 3.18, 63.79, 0.09, 0.09, 0.09); // bulb B6
    addSphere(M.lampGlow, -47.38, 3.18, 63.79, 0.09, 0.09, 0.09); // bulb B7
    addBox(M.neonPurple, -47.38, 4.40, 63.79, 7.30, 0.08, 0.10, 180);
    addCyl(M.steel, -47.38, 2.60, 63.79, 0.18, 1.60);
    }
  }
  if (!skip(-7.17, 64.06)) { // neonwall V2 S14
    placed++;
    addBox(M.pentagonWall, -7.17, 3.60, 64.06, 5.40, 5.20, 0.50, 180, true);
    addBox(M.steel, -7.17, 1.90, 64.06, 1.30, 1.30, 0.56, 180);
    addBox(M.neonCyan, -7.17, 1.90, 64.06, 1.02, 0.14, 0.60, 180);
    addBox(M.neonCyan, -7.17, 1.90, 64.06, 0.14, 1.02, 0.60, 180);
    addBox(M.steel, -7.17, 3.60, 64.06, 1.30, 1.30, 0.56, 180);
    addBox(M.neonPink, -7.17, 3.60, 64.06, 1.02, 0.14, 0.60, 180);
    addBox(M.neonPink, -7.17, 3.60, 64.06, 0.14, 1.02, 0.60, 180);
    addBox(M.steel, -7.17, 5.30, 64.06, 1.30, 1.30, 0.56, 180);
    addBox(M.neonCyan, -7.17, 5.30, 64.06, 1.02, 0.14, 0.60, 180);
    addBox(M.neonCyan, -7.17, 5.30, 64.06, 0.14, 1.02, 0.60, 180);
    addBox(M.steel, -7.17, 1.90, 64.06, 1.30, 1.30, 0.56, 180);
    addBox(M.neonPink, -7.17, 1.90, 64.06, 1.02, 0.14, 0.60, 180);
    addBox(M.neonPink, -7.17, 1.90, 64.06, 0.14, 1.02, 0.60, 180);
    addBox(M.steel, -7.17, 3.60, 64.06, 1.30, 1.30, 0.56, 180);
    addBox(M.neonCyan, -7.17, 3.60, 64.06, 1.02, 0.14, 0.60, 180);
    addBox(M.neonCyan, -7.17, 3.60, 64.06, 0.14, 1.02, 0.60, 180);
    addBox(M.steel, -7.17, 5.30, 64.06, 1.30, 1.30, 0.56, 180);
    addBox(M.neonPink, -7.17, 5.30, 64.06, 1.02, 0.14, 0.60, 180);
    addBox(M.neonPink, -7.17, 5.30, 64.06, 0.14, 1.02, 0.60, 180);
    addBox(M.steel, -7.17, 1.90, 64.06, 1.30, 1.30, 0.56, 180);
    addBox(M.neonCyan, -7.17, 1.90, 64.06, 1.02, 0.14, 0.60, 180);
    addBox(M.neonCyan, -7.17, 1.90, 64.06, 0.14, 1.02, 0.60, 180);
    addBox(M.steel, -7.17, 3.60, 64.06, 1.30, 1.30, 0.56, 180);
    addBox(M.neonPink, -7.17, 3.60, 64.06, 1.02, 0.14, 0.60, 180);
    addBox(M.neonPink, -7.17, 3.60, 64.06, 0.14, 1.02, 0.60, 180);
    addBox(M.steel, -7.17, 5.30, 64.06, 1.30, 1.30, 0.56, 180);
    addBox(M.neonCyan, -7.17, 5.30, 64.06, 1.02, 0.14, 0.60, 180);
    addBox(M.neonCyan, -7.17, 5.30, 64.06, 0.14, 1.02, 0.60, 180);
    addCyl(M.neonOrange, -7.17, 3.60, 64.06, 0.90, 0.20);
    addBox(M.marbleDark, -7.17, 6.40, 64.06, 5.70, 0.22, 0.66, 180);
    if (DETAIL >= 2) {
    addBox(M.steel, -7.17, 0.80, 64.06, 5.70, 0.18, 0.66, 180);
    addSphere(M.lampGlow, -7.17, 6.62, 64.06, 0.10, 0.10, 0.10); // crown C0
    addSphere(M.lampGlow, -7.17, 6.62, 64.06, 0.10, 0.10, 0.10); // crown C1
    addSphere(M.lampGlow, -7.17, 6.62, 64.06, 0.10, 0.10, 0.10); // crown C2
    addBox(M.neonPink, -7.17, 3.60, 64.06, 0.16, 5.20, 0.58, 180);
    }
  }
  if (!skip(19.52, 67.59)) { // neonwall V3 S15
    placed++;
    addBox(M.concrete, 19.52, 3.30, 67.59, 4.60, 4.40, 0.50, 0, true);
    addBox(M.concrete, 19.52, 3.30, 67.59, 0.50, 4.40, 4.60, 0);
    addBox(M.neonPurple, 19.52, 1.60, 67.59, 4.70, 0.11, 0.12, 0);
    addBox(M.neonGold, 19.52, 1.60, 67.59, 0.12, 0.11, 4.70, 0);
    addBox(M.neonGreen, 19.52, 2.35, 67.59, 4.70, 0.11, 0.12, 0);
    addBox(M.neonPurple, 19.52, 2.35, 67.59, 0.12, 0.11, 4.70, 0);
    addBox(M.neonPurple, 19.52, 3.10, 67.59, 4.70, 0.11, 0.12, 0);
    addBox(M.neonGold, 19.52, 3.10, 67.59, 0.12, 0.11, 4.70, 0);
    addBox(M.neonGreen, 19.52, 3.85, 67.59, 4.70, 0.11, 0.12, 0);
    addBox(M.neonPurple, 19.52, 3.85, 67.59, 0.12, 0.11, 4.70, 0);
    addBox(M.neonPurple, 19.52, 4.60, 67.59, 4.70, 0.11, 0.12, 0);
    addBox(M.neonGold, 19.52, 4.60, 67.59, 0.12, 0.11, 4.70, 0);
    addBox(M.steel, 19.52, 5.66, 67.59, 4.90, 0.16, 0.66, 0);
    addBox(M.steel, 19.52, 5.66, 67.59, 0.66, 0.16, 4.90, 0);
    if (DETAIL >= 2) {
    addBox(M.marble, 19.52, 5.86, 67.59, 5.05, 0.12, 0.72, 0);
    addSphere(M.neonGold, 19.52, 6.10, 67.59, 0.20, 0.20, 0.20);
    trackGlow(addBox(M.lampGlow, 19.52, 2.00, 67.59, 0.09, 0.09, 0.62, 0));
    trackGlow(addBox(M.lampGlow, 19.52, 3.10, 67.59, 0.09, 0.09, 0.62, 0));
    trackGlow(addBox(M.lampGlow, 19.52, 4.20, 67.59, 0.09, 0.09, 0.62, 0));
    }
  }
  if (!skip(53.68, 64.64)) { // neonwall V4 S16
    placed++;
    addBox(M.brickNeo, 53.68, 2.80, 64.64, 6.00, 4.00, 0.55, 270, true);
    addBox(M.brickNeo, 53.68, 5.30, 64.64, 4.40, 1.00, 0.55, 270);
    addBox(M.brickNeo, 53.68, 5.95, 64.64, 2.80, 0.60, 0.55, 270);
    addBox(M.steel, 53.68, 2.80, 64.64, 0.30, 4.10, 0.62, 270);
    addBox(M.steel, 53.68, 2.80, 64.64, 0.30, 4.10, 0.62, 270);
    addBox(M.neonOrange, 53.68, 1.50, 64.64, 5.20, 0.11, 0.12, 270);
    addBox(M.neonCyan, 53.68, 2.20, 64.64, 5.20, 0.11, 0.12, 270);
    addBox(M.neonPink, 53.68, 2.90, 64.64, 5.20, 0.11, 0.12, 270);
    addBox(M.neonOrange, 53.68, 3.60, 64.64, 5.20, 0.11, 0.12, 270);
    addBox(M.neonCyan, 53.68, 4.30, 64.64, 5.20, 0.11, 0.12, 270);
    addCyl(M.neonCyan, 53.68, 6.45, 64.64, 0.70, 0.18);
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, 53.68, 5.30, 64.64, 0.10, 0.10, 0.10); // arch bulb A0
    addSphere(M.lampGlow, 53.68, 5.30, 64.64, 0.10, 0.10, 0.10); // arch bulb A1
    addSphere(M.lampGlow, 53.68, 5.30, 64.64, 0.10, 0.10, 0.10); // arch bulb A2
    addSphere(M.lampGlow, 53.68, 5.30, 64.64, 0.10, 0.10, 0.10); // arch bulb A3
    addSphere(M.lampGlow, 53.68, 5.30, 64.64, 0.10, 0.10, 0.10); // arch bulb A4
    addBox(M.marbleDark, 53.68, 0.60, 64.64, 6.30, 0.20, 0.70, 270);
    addBox(M.neonPink, 53.68, 5.95, 64.64, 2.90, 0.09, 0.12, 270);
    }
  }
  if (!skip(71.41, 65.43)) { // neonwall V5 S17
    placed++;
    addBox(M.armorDeck, 71.41, 3.50, 65.43, 5.80, 4.60, 0.55, 270, true);
    addBox(M.neonPurple, 71.41, 2.10, 65.43, 5.90, 0.55, 0.14, 270);
    addBox(M.steel, 71.41, 2.46, 65.43, 6.00, 0.10, 0.60, 270);
    addBox(M.steel, 71.41, 1.74, 65.43, 6.00, 0.10, 0.60, 270);
    addBox(M.neonGold, 71.41, 3.50, 65.43, 5.90, 0.55, 0.14, 270);
    addBox(M.steel, 71.41, 3.86, 65.43, 6.00, 0.10, 0.60, 270);
    addBox(M.steel, 71.41, 3.14, 65.43, 6.00, 0.10, 0.60, 270);
    addBox(M.neonGreen, 71.41, 4.90, 65.43, 5.90, 0.55, 0.14, 270);
    addBox(M.steel, 71.41, 5.26, 65.43, 6.00, 0.10, 0.60, 270);
    addBox(M.steel, 71.41, 4.54, 65.43, 6.00, 0.10, 0.60, 270);
    addBox(M.steel, 71.41, 6.05, 65.43, 6.00, 0.14, 0.66, 270);
    addSphere(M.neonPurple, 71.41, 6.35, 65.43, 0.18, 0.18, 0.18);
    addSphere(M.neonGreen, 71.41, 6.35, 65.43, 0.18, 0.18, 0.18);
    if (DETAIL >= 2) {
    trackGlow(addBox(M.lampGlow, 71.41, 2.10, 65.43, 0.08, 0.08, 0.60, 270));
    trackGlow(addBox(M.lampGlow, 71.41, 3.50, 65.43, 0.08, 0.08, 0.60, 270));
    trackGlow(addBox(M.lampGlow, 71.41, 4.90, 65.43, 0.08, 0.08, 0.60, 270));
    addBox(M.marble, 71.41, 0.90, 65.43, 6.10, 0.18, 0.70, 270);
    addCyl(M.steel, 71.41, 6.20, 65.43, 0.14, 0.60);
    }
  }
  if (!skip(110.69, 61.29)) { // neonwall V0 S18
    placed++;
    addBox(M.concrete, 110.69, 3.10, 61.29, 1.40, 6.20, 0.50, 270, true);
    addBox(M.marbleDark, 110.69, 6.42, 61.29, 1.70, 0.24, 0.70, 270);
    addBox(M.marbleDark, 110.69, -0.02, 61.29, 1.90, 0.24, 0.90, 270);
    addBox(M.neonCyan, 110.69, 1.20, 61.29, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, 110.69, 1.06, 61.29, 1.06, 0.05, 0.12, 270);
    addBox(M.neonPink, 110.69, 2.05, 61.29, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, 110.69, 1.91, 61.29, 1.06, 0.05, 0.12, 270);
    addBox(M.neonOrange, 110.69, 2.90, 61.29, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, 110.69, 2.76, 61.29, 1.06, 0.05, 0.12, 270);
    addBox(M.neonCyan, 110.69, 3.75, 61.29, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, 110.69, 3.61, 61.29, 1.06, 0.05, 0.12, 270);
    addBox(M.neonPink, 110.69, 4.60, 61.29, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, 110.69, 4.46, 61.29, 1.06, 0.05, 0.12, 270);
    addBox(M.neonOrange, 110.69, 5.45, 61.29, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, 110.69, 5.31, 61.29, 1.06, 0.05, 0.12, 270);
    addBox(M.steel, 110.69, 3.10, 61.29, 0.14, 6.40, 0.60, 270);
    addSphere(M.neonCyan, 110.69, 6.78, 61.29, 0.22, 0.22, 0.22);
    if (DETAIL >= 2) {
    trackGlow(addBox(M.lampGlow, 110.69, 1.60, 61.29, 0.10, 0.10, 0.56, 270));
    trackGlow(addBox(M.lampGlow, 110.69, 2.90, 61.29, 0.10, 0.10, 0.56, 270));
    trackGlow(addBox(M.lampGlow, 110.69, 4.20, 61.29, 0.10, 0.10, 0.56, 270));
    trackGlow(addBox(M.lampGlow, 110.69, 5.50, 61.29, 0.10, 0.10, 0.56, 270));
    addBox(M.steel, 110.69, 0.42, 61.29, 1.60, 0.16, 0.70, 270);
    addBox(M.neonPink, 110.69, 6.10, 61.29, 1.20, 0.10, 0.12, 270);
    }
  }
  if (!skip(136.02, 60.11)) { // neonwall V1 S19
    placed++;
    addBox(M.brickNeo, 136.02, 4.40, 60.11, 7.20, 1.60, 0.60, 270, true);
    addBox(M.steel, 136.02, 5.32, 60.11, 7.50, 0.14, 0.72, 270);
    addBox(M.steel, 136.02, 3.48, 60.11, 7.50, 0.14, 0.72, 270);
    addBox(M.neonGreen, 136.02, 4.40, 60.11, 0.14, 1.10, 0.66, 270); // tube T0
    addBox(M.neonGold, 136.02, 4.40, 60.11, 0.14, 1.10, 0.66, 270); // tube T1
    addBox(M.neonGreen, 136.02, 4.40, 60.11, 0.14, 1.10, 0.66, 270); // tube T2
    addBox(M.neonGold, 136.02, 4.40, 60.11, 0.14, 1.10, 0.66, 270); // tube T3
    addBox(M.neonGreen, 136.02, 4.40, 60.11, 0.14, 1.10, 0.66, 270); // tube T4
    addBox(M.neonGold, 136.02, 4.40, 60.11, 0.14, 1.10, 0.66, 270); // tube T5
    addBox(M.neonGreen, 136.02, 4.40, 60.11, 0.14, 1.10, 0.66, 270); // tube T6
    addBox(M.neonGold, 136.02, 4.40, 60.11, 0.14, 1.10, 0.66, 270); // tube T7
    addBox(M.marble, 136.02, 5.52, 60.11, 7.70, 0.12, 0.80, 270);
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, 136.02, 3.18, 60.11, 0.09, 0.09, 0.09); // bulb B0
    addSphere(M.lampGlow, 136.02, 3.18, 60.11, 0.09, 0.09, 0.09); // bulb B1
    addSphere(M.lampGlow, 136.02, 3.18, 60.11, 0.09, 0.09, 0.09); // bulb B2
    addSphere(M.lampGlow, 136.02, 3.18, 60.11, 0.09, 0.09, 0.09); // bulb B3
    addSphere(M.lampGlow, 136.02, 3.18, 60.11, 0.09, 0.09, 0.09); // bulb B4
    addSphere(M.lampGlow, 136.02, 3.18, 60.11, 0.09, 0.09, 0.09); // bulb B5
    addSphere(M.lampGlow, 136.02, 3.18, 60.11, 0.09, 0.09, 0.09); // bulb B6
    addSphere(M.lampGlow, 136.02, 3.18, 60.11, 0.09, 0.09, 0.09); // bulb B7
    addBox(M.neonPurple, 136.02, 4.40, 60.11, 7.30, 0.08, 0.10, 270);
    addCyl(M.steel, 136.02, 2.60, 60.11, 0.18, 1.60);
    }
  }
  if (!skip(172.49, 63.37)) { // neonwall V2 S20
    placed++;
    addBox(M.pentagonWall, 172.49, 3.60, 63.37, 5.40, 5.20, 0.50, 90, true);
    addBox(M.steel, 172.49, 1.90, 63.37, 1.30, 1.30, 0.56, 90);
    addBox(M.neonCyan, 172.49, 1.90, 63.37, 1.02, 0.14, 0.60, 90);
    addBox(M.neonCyan, 172.49, 1.90, 63.37, 0.14, 1.02, 0.60, 90);
    addBox(M.steel, 172.49, 3.60, 63.37, 1.30, 1.30, 0.56, 90);
    addBox(M.neonPink, 172.49, 3.60, 63.37, 1.02, 0.14, 0.60, 90);
    addBox(M.neonPink, 172.49, 3.60, 63.37, 0.14, 1.02, 0.60, 90);
    addBox(M.steel, 172.49, 5.30, 63.37, 1.30, 1.30, 0.56, 90);
    addBox(M.neonCyan, 172.49, 5.30, 63.37, 1.02, 0.14, 0.60, 90);
    addBox(M.neonCyan, 172.49, 5.30, 63.37, 0.14, 1.02, 0.60, 90);
    addBox(M.steel, 172.49, 1.90, 63.37, 1.30, 1.30, 0.56, 90);
    addBox(M.neonPink, 172.49, 1.90, 63.37, 1.02, 0.14, 0.60, 90);
    addBox(M.neonPink, 172.49, 1.90, 63.37, 0.14, 1.02, 0.60, 90);
    addBox(M.steel, 172.49, 3.60, 63.37, 1.30, 1.30, 0.56, 90);
    addBox(M.neonCyan, 172.49, 3.60, 63.37, 1.02, 0.14, 0.60, 90);
    addBox(M.neonCyan, 172.49, 3.60, 63.37, 0.14, 1.02, 0.60, 90);
    addBox(M.steel, 172.49, 5.30, 63.37, 1.30, 1.30, 0.56, 90);
    addBox(M.neonPink, 172.49, 5.30, 63.37, 1.02, 0.14, 0.60, 90);
    addBox(M.neonPink, 172.49, 5.30, 63.37, 0.14, 1.02, 0.60, 90);
    addBox(M.steel, 172.49, 1.90, 63.37, 1.30, 1.30, 0.56, 90);
    addBox(M.neonCyan, 172.49, 1.90, 63.37, 1.02, 0.14, 0.60, 90);
    addBox(M.neonCyan, 172.49, 1.90, 63.37, 0.14, 1.02, 0.60, 90);
    addBox(M.steel, 172.49, 3.60, 63.37, 1.30, 1.30, 0.56, 90);
    addBox(M.neonPink, 172.49, 3.60, 63.37, 1.02, 0.14, 0.60, 90);
    addBox(M.neonPink, 172.49, 3.60, 63.37, 0.14, 1.02, 0.60, 90);
    addBox(M.steel, 172.49, 5.30, 63.37, 1.30, 1.30, 0.56, 90);
    addBox(M.neonCyan, 172.49, 5.30, 63.37, 1.02, 0.14, 0.60, 90);
    addBox(M.neonCyan, 172.49, 5.30, 63.37, 0.14, 1.02, 0.60, 90);
    addCyl(M.neonOrange, 172.49, 3.60, 63.37, 0.90, 0.20);
    addBox(M.marbleDark, 172.49, 6.40, 63.37, 5.70, 0.22, 0.66, 90);
    if (DETAIL >= 2) {
    addBox(M.steel, 172.49, 0.80, 63.37, 5.70, 0.18, 0.66, 90);
    addSphere(M.lampGlow, 172.49, 6.62, 63.37, 0.10, 0.10, 0.10); // crown C0
    addSphere(M.lampGlow, 172.49, 6.62, 63.37, 0.10, 0.10, 0.10); // crown C1
    addSphere(M.lampGlow, 172.49, 6.62, 63.37, 0.10, 0.10, 0.10); // crown C2
    addBox(M.neonPink, 172.49, 3.60, 63.37, 0.16, 5.20, 0.58, 90);
    }
  }
  if (!skip(197.27, 61.77)) { // neonwall V3 S21
    placed++;
    addBox(M.concrete, 197.27, 3.30, 61.77, 4.60, 4.40, 0.50, 270, true);
    addBox(M.concrete, 197.27, 3.30, 61.77, 0.50, 4.40, 4.60, 270);
    addBox(M.neonPurple, 197.27, 1.60, 61.77, 4.70, 0.11, 0.12, 270);
    addBox(M.neonGold, 197.27, 1.60, 61.77, 0.12, 0.11, 4.70, 270);
    addBox(M.neonGreen, 197.27, 2.35, 61.77, 4.70, 0.11, 0.12, 270);
    addBox(M.neonPurple, 197.27, 2.35, 61.77, 0.12, 0.11, 4.70, 270);
    addBox(M.neonPurple, 197.27, 3.10, 61.77, 4.70, 0.11, 0.12, 270);
    addBox(M.neonGold, 197.27, 3.10, 61.77, 0.12, 0.11, 4.70, 270);
    addBox(M.neonGreen, 197.27, 3.85, 61.77, 4.70, 0.11, 0.12, 270);
    addBox(M.neonPurple, 197.27, 3.85, 61.77, 0.12, 0.11, 4.70, 270);
    addBox(M.neonPurple, 197.27, 4.60, 61.77, 4.70, 0.11, 0.12, 270);
    addBox(M.neonGold, 197.27, 4.60, 61.77, 0.12, 0.11, 4.70, 270);
    addBox(M.steel, 197.27, 5.66, 61.77, 4.90, 0.16, 0.66, 270);
    addBox(M.steel, 197.27, 5.66, 61.77, 0.66, 0.16, 4.90, 270);
    if (DETAIL >= 2) {
    addBox(M.marble, 197.27, 5.86, 61.77, 5.05, 0.12, 0.72, 270);
    addSphere(M.neonGold, 197.27, 6.10, 61.77, 0.20, 0.20, 0.20);
    trackGlow(addBox(M.lampGlow, 197.27, 2.00, 61.77, 0.09, 0.09, 0.62, 270));
    trackGlow(addBox(M.lampGlow, 197.27, 3.10, 61.77, 0.09, 0.09, 0.62, 270));
    trackGlow(addBox(M.lampGlow, 197.27, 4.20, 61.77, 0.09, 0.09, 0.62, 270));
    }
  }
  if (!skip(239.91, 64.70)) { // neonwall V4 S22
    placed++;
    addBox(M.brickNeo, 239.91, 2.80, 64.70, 6.00, 4.00, 0.55, 0, true);
    addBox(M.brickNeo, 239.91, 5.30, 64.70, 4.40, 1.00, 0.55, 0);
    addBox(M.brickNeo, 239.91, 5.95, 64.70, 2.80, 0.60, 0.55, 0);
    addBox(M.steel, 239.91, 2.80, 64.70, 0.30, 4.10, 0.62, 0);
    addBox(M.steel, 239.91, 2.80, 64.70, 0.30, 4.10, 0.62, 0);
    addBox(M.neonOrange, 239.91, 1.50, 64.70, 5.20, 0.11, 0.12, 0);
    addBox(M.neonCyan, 239.91, 2.20, 64.70, 5.20, 0.11, 0.12, 0);
    addBox(M.neonPink, 239.91, 2.90, 64.70, 5.20, 0.11, 0.12, 0);
    addBox(M.neonOrange, 239.91, 3.60, 64.70, 5.20, 0.11, 0.12, 0);
    addBox(M.neonCyan, 239.91, 4.30, 64.70, 5.20, 0.11, 0.12, 0);
    addCyl(M.neonCyan, 239.91, 6.45, 64.70, 0.70, 0.18);
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, 239.91, 5.30, 64.70, 0.10, 0.10, 0.10); // arch bulb A0
    addSphere(M.lampGlow, 239.91, 5.30, 64.70, 0.10, 0.10, 0.10); // arch bulb A1
    addSphere(M.lampGlow, 239.91, 5.30, 64.70, 0.10, 0.10, 0.10); // arch bulb A2
    addSphere(M.lampGlow, 239.91, 5.30, 64.70, 0.10, 0.10, 0.10); // arch bulb A3
    addSphere(M.lampGlow, 239.91, 5.30, 64.70, 0.10, 0.10, 0.10); // arch bulb A4
    addBox(M.marbleDark, 239.91, 0.60, 64.70, 6.30, 0.20, 0.70, 0);
    addBox(M.neonPink, 239.91, 5.95, 64.70, 2.90, 0.09, 0.12, 0);
    }
  }
  if (!skip(263.09, 67.88)) { // neonwall V5 S23
    placed++;
    addBox(M.armorDeck, 263.09, 3.50, 67.88, 5.80, 4.60, 0.55, 0, true);
    addBox(M.neonPurple, 263.09, 2.10, 67.88, 5.90, 0.55, 0.14, 0);
    addBox(M.steel, 263.09, 2.46, 67.88, 6.00, 0.10, 0.60, 0);
    addBox(M.steel, 263.09, 1.74, 67.88, 6.00, 0.10, 0.60, 0);
    addBox(M.neonGold, 263.09, 3.50, 67.88, 5.90, 0.55, 0.14, 0);
    addBox(M.steel, 263.09, 3.86, 67.88, 6.00, 0.10, 0.60, 0);
    addBox(M.steel, 263.09, 3.14, 67.88, 6.00, 0.10, 0.60, 0);
    addBox(M.neonGreen, 263.09, 4.90, 67.88, 5.90, 0.55, 0.14, 0);
    addBox(M.steel, 263.09, 5.26, 67.88, 6.00, 0.10, 0.60, 0);
    addBox(M.steel, 263.09, 4.54, 67.88, 6.00, 0.10, 0.60, 0);
    addBox(M.steel, 263.09, 6.05, 67.88, 6.00, 0.14, 0.66, 0);
    addSphere(M.neonPurple, 263.09, 6.35, 67.88, 0.18, 0.18, 0.18);
    addSphere(M.neonGreen, 263.09, 6.35, 67.88, 0.18, 0.18, 0.18);
    if (DETAIL >= 2) {
    trackGlow(addBox(M.lampGlow, 263.09, 2.10, 67.88, 0.08, 0.08, 0.60, 0));
    trackGlow(addBox(M.lampGlow, 263.09, 3.50, 67.88, 0.08, 0.08, 0.60, 0));
    trackGlow(addBox(M.lampGlow, 263.09, 4.90, 67.88, 0.08, 0.08, 0.60, 0));
    addBox(M.marble, 263.09, 0.90, 67.88, 6.10, 0.18, 0.70, 0);
    addCyl(M.steel, 263.09, 6.20, 67.88, 0.14, 0.60);
    }
  }
  if (!skip(297.40, 65.57)) { // neonwall V0 S24
    placed++;
    addBox(M.concrete, 297.40, 3.10, 65.57, 1.40, 6.20, 0.50, 270, true);
    addBox(M.marbleDark, 297.40, 6.42, 65.57, 1.70, 0.24, 0.70, 270);
    addBox(M.marbleDark, 297.40, -0.02, 65.57, 1.90, 0.24, 0.90, 270);
    addBox(M.neonCyan, 297.40, 1.20, 65.57, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, 297.40, 1.06, 65.57, 1.06, 0.05, 0.12, 270);
    addBox(M.neonPink, 297.40, 2.05, 65.57, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, 297.40, 1.91, 65.57, 1.06, 0.05, 0.12, 270);
    addBox(M.neonOrange, 297.40, 2.90, 65.57, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, 297.40, 2.76, 65.57, 1.06, 0.05, 0.12, 270);
    addBox(M.neonCyan, 297.40, 3.75, 65.57, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, 297.40, 3.61, 65.57, 1.06, 0.05, 0.12, 270);
    addBox(M.neonPink, 297.40, 4.60, 65.57, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, 297.40, 4.46, 65.57, 1.06, 0.05, 0.12, 270);
    addBox(M.neonOrange, 297.40, 5.45, 65.57, 0.92, 0.12, 0.10, 270);
    addBox(M.steel, 297.40, 5.31, 65.57, 1.06, 0.05, 0.12, 270);
    addBox(M.steel, 297.40, 3.10, 65.57, 0.14, 6.40, 0.60, 270);
    addSphere(M.neonCyan, 297.40, 6.78, 65.57, 0.22, 0.22, 0.22);
    if (DETAIL >= 2) {
    trackGlow(addBox(M.lampGlow, 297.40, 1.60, 65.57, 0.10, 0.10, 0.56, 270));
    trackGlow(addBox(M.lampGlow, 297.40, 2.90, 65.57, 0.10, 0.10, 0.56, 270));
    trackGlow(addBox(M.lampGlow, 297.40, 4.20, 65.57, 0.10, 0.10, 0.56, 270));
    trackGlow(addBox(M.lampGlow, 297.40, 5.50, 65.57, 0.10, 0.10, 0.56, 270));
    addBox(M.steel, 297.40, 0.42, 65.57, 1.60, 0.16, 0.70, 270);
    addBox(M.neonPink, 297.40, 6.10, 65.57, 1.20, 0.10, 0.12, 270);
    }
  }
  if (!skip(324.01, 60.24)) { // neonwall V1 S25
    placed++;
    addBox(M.brickNeo, 324.01, 4.40, 60.24, 7.20, 1.60, 0.60, 270, true);
    addBox(M.steel, 324.01, 5.32, 60.24, 7.50, 0.14, 0.72, 270);
    addBox(M.steel, 324.01, 3.48, 60.24, 7.50, 0.14, 0.72, 270);
    addBox(M.neonGreen, 324.01, 4.40, 60.24, 0.14, 1.10, 0.66, 270); // tube T0
    addBox(M.neonGold, 324.01, 4.40, 60.24, 0.14, 1.10, 0.66, 270); // tube T1
    addBox(M.neonGreen, 324.01, 4.40, 60.24, 0.14, 1.10, 0.66, 270); // tube T2
    addBox(M.neonGold, 324.01, 4.40, 60.24, 0.14, 1.10, 0.66, 270); // tube T3
    addBox(M.neonGreen, 324.01, 4.40, 60.24, 0.14, 1.10, 0.66, 270); // tube T4
    addBox(M.neonGold, 324.01, 4.40, 60.24, 0.14, 1.10, 0.66, 270); // tube T5
    addBox(M.neonGreen, 324.01, 4.40, 60.24, 0.14, 1.10, 0.66, 270); // tube T6
    addBox(M.neonGold, 324.01, 4.40, 60.24, 0.14, 1.10, 0.66, 270); // tube T7
    addBox(M.marble, 324.01, 5.52, 60.24, 7.70, 0.12, 0.80, 270);
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, 324.01, 3.18, 60.24, 0.09, 0.09, 0.09); // bulb B0
    addSphere(M.lampGlow, 324.01, 3.18, 60.24, 0.09, 0.09, 0.09); // bulb B1
    addSphere(M.lampGlow, 324.01, 3.18, 60.24, 0.09, 0.09, 0.09); // bulb B2
    addSphere(M.lampGlow, 324.01, 3.18, 60.24, 0.09, 0.09, 0.09); // bulb B3
    addSphere(M.lampGlow, 324.01, 3.18, 60.24, 0.09, 0.09, 0.09); // bulb B4
    addSphere(M.lampGlow, 324.01, 3.18, 60.24, 0.09, 0.09, 0.09); // bulb B5
    addSphere(M.lampGlow, 324.01, 3.18, 60.24, 0.09, 0.09, 0.09); // bulb B6
    addSphere(M.lampGlow, 324.01, 3.18, 60.24, 0.09, 0.09, 0.09); // bulb B7
    addBox(M.neonPurple, 324.01, 4.40, 60.24, 7.30, 0.08, 0.10, 270);
    addCyl(M.steel, 324.01, 2.60, 60.24, 0.18, 1.60);
    }
  }
  if (!skip(352.42, 60.68)) { // neonwall V2 S26
    placed++;
    addBox(M.pentagonWall, 352.42, 3.60, 60.68, 5.40, 5.20, 0.50, 0, true);
    addBox(M.steel, 352.42, 1.90, 60.68, 1.30, 1.30, 0.56, 0);
    addBox(M.neonCyan, 352.42, 1.90, 60.68, 1.02, 0.14, 0.60, 0);
    addBox(M.neonCyan, 352.42, 1.90, 60.68, 0.14, 1.02, 0.60, 0);
    addBox(M.steel, 352.42, 3.60, 60.68, 1.30, 1.30, 0.56, 0);
    addBox(M.neonPink, 352.42, 3.60, 60.68, 1.02, 0.14, 0.60, 0);
    addBox(M.neonPink, 352.42, 3.60, 60.68, 0.14, 1.02, 0.60, 0);
    addBox(M.steel, 352.42, 5.30, 60.68, 1.30, 1.30, 0.56, 0);
    addBox(M.neonCyan, 352.42, 5.30, 60.68, 1.02, 0.14, 0.60, 0);
    addBox(M.neonCyan, 352.42, 5.30, 60.68, 0.14, 1.02, 0.60, 0);
    addBox(M.steel, 352.42, 1.90, 60.68, 1.30, 1.30, 0.56, 0);
    addBox(M.neonPink, 352.42, 1.90, 60.68, 1.02, 0.14, 0.60, 0);
    addBox(M.neonPink, 352.42, 1.90, 60.68, 0.14, 1.02, 0.60, 0);
    addBox(M.steel, 352.42, 3.60, 60.68, 1.30, 1.30, 0.56, 0);
    addBox(M.neonCyan, 352.42, 3.60, 60.68, 1.02, 0.14, 0.60, 0);
    addBox(M.neonCyan, 352.42, 3.60, 60.68, 0.14, 1.02, 0.60, 0);
    addBox(M.steel, 352.42, 5.30, 60.68, 1.30, 1.30, 0.56, 0);
    addBox(M.neonPink, 352.42, 5.30, 60.68, 1.02, 0.14, 0.60, 0);
    addBox(M.neonPink, 352.42, 5.30, 60.68, 0.14, 1.02, 0.60, 0);
    addBox(M.steel, 352.42, 1.90, 60.68, 1.30, 1.30, 0.56, 0);
    addBox(M.neonCyan, 352.42, 1.90, 60.68, 1.02, 0.14, 0.60, 0);
    addBox(M.neonCyan, 352.42, 1.90, 60.68, 0.14, 1.02, 0.60, 0);
    addBox(M.steel, 352.42, 3.60, 60.68, 1.30, 1.30, 0.56, 0);
    addBox(M.neonPink, 352.42, 3.60, 60.68, 1.02, 0.14, 0.60, 0);
    addBox(M.neonPink, 352.42, 3.60, 60.68, 0.14, 1.02, 0.60, 0);
    addBox(M.steel, 352.42, 5.30, 60.68, 1.30, 1.30, 0.56, 0);
    addBox(M.neonCyan, 352.42, 5.30, 60.68, 1.02, 0.14, 0.60, 0);
    addBox(M.neonCyan, 352.42, 5.30, 60.68, 0.14, 1.02, 0.60, 0);
    addCyl(M.neonOrange, 352.42, 3.60, 60.68, 0.90, 0.20);
    addBox(M.marbleDark, 352.42, 6.40, 60.68, 5.70, 0.22, 0.66, 0);
    if (DETAIL >= 2) {
    addBox(M.steel, 352.42, 0.80, 60.68, 5.70, 0.18, 0.66, 0);
    addSphere(M.lampGlow, 352.42, 6.62, 60.68, 0.10, 0.10, 0.10); // crown C0
    addSphere(M.lampGlow, 352.42, 6.62, 60.68, 0.10, 0.10, 0.10); // crown C1
    addSphere(M.lampGlow, 352.42, 6.62, 60.68, 0.10, 0.10, 0.10); // crown C2
    addBox(M.neonPink, 352.42, 3.60, 60.68, 0.16, 5.20, 0.58, 0);
    }
  }
  if (!skip(385.21, 62.16)) { // neonwall V3 S27
    placed++;
    addBox(M.concrete, 385.21, 3.30, 62.16, 4.60, 4.40, 0.50, 90, true);
    addBox(M.concrete, 385.21, 3.30, 62.16, 0.50, 4.40, 4.60, 90);
    addBox(M.neonPurple, 385.21, 1.60, 62.16, 4.70, 0.11, 0.12, 90);
    addBox(M.neonGold, 385.21, 1.60, 62.16, 0.12, 0.11, 4.70, 90);
    addBox(M.neonGreen, 385.21, 2.35, 62.16, 4.70, 0.11, 0.12, 90);
    addBox(M.neonPurple, 385.21, 2.35, 62.16, 0.12, 0.11, 4.70, 90);
    addBox(M.neonPurple, 385.21, 3.10, 62.16, 4.70, 0.11, 0.12, 90);
    addBox(M.neonGold, 385.21, 3.10, 62.16, 0.12, 0.11, 4.70, 90);
    addBox(M.neonGreen, 385.21, 3.85, 62.16, 4.70, 0.11, 0.12, 90);
    addBox(M.neonPurple, 385.21, 3.85, 62.16, 0.12, 0.11, 4.70, 90);
    addBox(M.neonPurple, 385.21, 4.60, 62.16, 4.70, 0.11, 0.12, 90);
    addBox(M.neonGold, 385.21, 4.60, 62.16, 0.12, 0.11, 4.70, 90);
    addBox(M.steel, 385.21, 5.66, 62.16, 4.90, 0.16, 0.66, 90);
    addBox(M.steel, 385.21, 5.66, 62.16, 0.66, 0.16, 4.90, 90);
    if (DETAIL >= 2) {
    addBox(M.marble, 385.21, 5.86, 62.16, 5.05, 0.12, 0.72, 90);
    addSphere(M.neonGold, 385.21, 6.10, 62.16, 0.20, 0.20, 0.20);
    trackGlow(addBox(M.lampGlow, 385.21, 2.00, 62.16, 0.09, 0.09, 0.62, 90));
    trackGlow(addBox(M.lampGlow, 385.21, 3.10, 62.16, 0.09, 0.09, 0.62, 90));
    trackGlow(addBox(M.lampGlow, 385.21, 4.20, 62.16, 0.09, 0.09, 0.62, 90));
    }
  }
  if (!skip(420.60, 60.29)) { // neonwall V4 S28
    placed++;
    addBox(M.brickNeo, 420.60, 2.80, 60.29, 6.00, 4.00, 0.55, 0, true);
    addBox(M.brickNeo, 420.60, 5.30, 60.29, 4.40, 1.00, 0.55, 0);
    addBox(M.brickNeo, 420.60, 5.95, 60.29, 2.80, 0.60, 0.55, 0);
    addBox(M.steel, 420.60, 2.80, 60.29, 0.30, 4.10, 0.62, 0);
    addBox(M.steel, 420.60, 2.80, 60.29, 0.30, 4.10, 0.62, 0);
    addBox(M.neonOrange, 420.60, 1.50, 60.29, 5.20, 0.11, 0.12, 0);
    addBox(M.neonCyan, 420.60, 2.20, 60.29, 5.20, 0.11, 0.12, 0);
    addBox(M.neonPink, 420.60, 2.90, 60.29, 5.20, 0.11, 0.12, 0);
    addBox(M.neonOrange, 420.60, 3.60, 60.29, 5.20, 0.11, 0.12, 0);
    addBox(M.neonCyan, 420.60, 4.30, 60.29, 5.20, 0.11, 0.12, 0);
    addCyl(M.neonCyan, 420.60, 6.45, 60.29, 0.70, 0.18);
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, 420.60, 5.30, 60.29, 0.10, 0.10, 0.10); // arch bulb A0
    addSphere(M.lampGlow, 420.60, 5.30, 60.29, 0.10, 0.10, 0.10); // arch bulb A1
    addSphere(M.lampGlow, 420.60, 5.30, 60.29, 0.10, 0.10, 0.10); // arch bulb A2
    addSphere(M.lampGlow, 420.60, 5.30, 60.29, 0.10, 0.10, 0.10); // arch bulb A3
    addSphere(M.lampGlow, 420.60, 5.30, 60.29, 0.10, 0.10, 0.10); // arch bulb A4
    addBox(M.marbleDark, 420.60, 0.60, 60.29, 6.30, 0.20, 0.70, 0);
    addBox(M.neonPink, 420.60, 5.95, 60.29, 2.90, 0.09, 0.12, 0);
    }
  }
  if (!skip(457.49, 65.05)) { // neonwall V5 S29
    placed++;
    addBox(M.armorDeck, 457.49, 3.50, 65.05, 5.80, 4.60, 0.55, 180, true);
    addBox(M.neonPurple, 457.49, 2.10, 65.05, 5.90, 0.55, 0.14, 180);
    addBox(M.steel, 457.49, 2.46, 65.05, 6.00, 0.10, 0.60, 180);
    addBox(M.steel, 457.49, 1.74, 65.05, 6.00, 0.10, 0.60, 180);
    addBox(M.neonGold, 457.49, 3.50, 65.05, 5.90, 0.55, 0.14, 180);
    addBox(M.steel, 457.49, 3.86, 65.05, 6.00, 0.10, 0.60, 180);
    addBox(M.steel, 457.49, 3.14, 65.05, 6.00, 0.10, 0.60, 180);
    addBox(M.neonGreen, 457.49, 4.90, 65.05, 5.90, 0.55, 0.14, 180);
    addBox(M.steel, 457.49, 5.26, 65.05, 6.00, 0.10, 0.60, 180);
    addBox(M.steel, 457.49, 4.54, 65.05, 6.00, 0.10, 0.60, 180);
    addBox(M.steel, 457.49, 6.05, 65.05, 6.00, 0.14, 0.66, 180);
    addSphere(M.neonPurple, 457.49, 6.35, 65.05, 0.18, 0.18, 0.18);
    addSphere(M.neonGreen, 457.49, 6.35, 65.05, 0.18, 0.18, 0.18);
    if (DETAIL >= 2) {
    trackGlow(addBox(M.lampGlow, 457.49, 2.10, 65.05, 0.08, 0.08, 0.60, 180));
    trackGlow(addBox(M.lampGlow, 457.49, 3.50, 65.05, 0.08, 0.08, 0.60, 180));
    trackGlow(addBox(M.lampGlow, 457.49, 4.90, 65.05, 0.08, 0.08, 0.60, 180));
    addBox(M.marble, 457.49, 0.90, 65.05, 6.10, 0.18, 0.70, 180);
    addCyl(M.steel, 457.49, 6.20, 65.05, 0.14, 0.60);
    }
  }
  // ---------- MODULE 2: window variety packs per district ----------
  if (!skip(-472.75, 126.66)) { // winpack P0 V0 S30
    placed++;
    const pal30 = districtPalette(-472.75, 126.66);
    void pal30;
    addBox(M.brickNeo, -472.75, 3.20, 126.66, 6.40, 5.00, 0.55, 270, true);
    addBox(M.winGold, -472.75, 2.40, 126.66, 0.85, 1.20, 0.60, 270);
    addBox(M.steel, -472.75, 3.12, 126.66, 1.05, 0.14, 0.62, 270);
    addBox(M.steel, -472.75, 1.68, 126.66, 1.05, 0.14, 0.62, 270);
    addBox(M.winCyan, -472.75, 4.00, 126.66, 0.85, 1.20, 0.60, 270);
    addBox(M.steel, -472.75, 4.72, 126.66, 1.05, 0.14, 0.62, 270);
    addBox(M.steel, -472.75, 3.28, 126.66, 1.05, 0.14, 0.62, 270);
    addBox(M.winGold, -472.75, 2.40, 126.66, 0.85, 1.20, 0.60, 270);
    addBox(M.steel, -472.75, 3.12, 126.66, 1.05, 0.14, 0.62, 270);
    addBox(M.steel, -472.75, 1.68, 126.66, 1.05, 0.14, 0.62, 270);
    addBox(M.winCyan, -472.75, 4.00, 126.66, 0.85, 1.20, 0.60, 270);
    addBox(M.steel, -472.75, 4.72, 126.66, 1.05, 0.14, 0.62, 270);
    addBox(M.steel, -472.75, 3.28, 126.66, 1.05, 0.14, 0.62, 270);
    addBox(M.winGold, -472.75, 2.40, 126.66, 0.85, 1.20, 0.60, 270);
    addBox(M.steel, -472.75, 3.12, 126.66, 1.05, 0.14, 0.62, 270);
    addBox(M.steel, -472.75, 1.68, 126.66, 1.05, 0.14, 0.62, 270);
    addBox(M.steel, -472.75, 5.90, 126.66, 6.70, 0.22, 0.70, 270);
    if (DETAIL >= 2) {
    addBox(M.steel, -472.75, 2.40, 126.66, 0.10, 2.40, 0.58, 270); // mullion M0
    addBox(M.steel, -472.75, 2.40, 126.66, 0.10, 2.40, 0.58, 270); // mullion M1
    addBox(M.steel, -472.75, 2.40, 126.66, 0.10, 2.40, 0.58, 270); // mullion M2
    addBox(M.steel, -472.75, 2.40, 126.66, 0.10, 2.40, 0.58, 270); // mullion M3
    addBox(M.steel, -472.75, 2.40, 126.66, 0.10, 2.40, 0.58, 270); // mullion M4
    addBox(M.winCyan, -472.75, 4.70, 126.66, 6.50, 0.10, 0.12, 270);
    }
  }
  if (!skip(-444.48, 127.61)) { // winpack P1 V1 S31
    placed++;
    const pal31 = districtPalette(-444.48, 127.61);
    void pal31;
    addBox(M.concrete, -444.48, 3.00, 127.61, 7.00, 4.60, 0.55, 180, true);
    addBox(M.winGold, -444.48, 2.20, 127.61, 6.60, 1.10, 0.60, 180);
    addBox(M.steel, -444.48, 2.86, 127.61, 6.80, 0.16, 0.64, 180);
    addBox(M.steel, -444.48, 2.20, 127.61, 0.09, 1.14, 0.62, 180); // bar R0B0
    addBox(M.steel, -444.48, 2.20, 127.61, 0.09, 1.14, 0.62, 180); // bar R0B1
    addBox(M.steel, -444.48, 2.20, 127.61, 0.09, 1.14, 0.62, 180); // bar R0B2
    addBox(M.steel, -444.48, 2.20, 127.61, 0.09, 1.14, 0.62, 180); // bar R0B3
    addBox(M.steel, -444.48, 2.20, 127.61, 0.09, 1.14, 0.62, 180); // bar R0B4
    addBox(M.steel, -444.48, 2.20, 127.61, 0.09, 1.14, 0.62, 180); // bar R0B5
    addBox(M.winPink, -444.48, 3.90, 127.61, 6.60, 1.10, 0.60, 180);
    addBox(M.steel, -444.48, 4.56, 127.61, 6.80, 0.16, 0.64, 180);
    addBox(M.steel, -444.48, 3.90, 127.61, 0.09, 1.14, 0.62, 180); // bar R1B0
    addBox(M.steel, -444.48, 3.90, 127.61, 0.09, 1.14, 0.62, 180); // bar R1B1
    addBox(M.steel, -444.48, 3.90, 127.61, 0.09, 1.14, 0.62, 180); // bar R1B2
    addBox(M.steel, -444.48, 3.90, 127.61, 0.09, 1.14, 0.62, 180); // bar R1B3
    addBox(M.steel, -444.48, 3.90, 127.61, 0.09, 1.14, 0.62, 180); // bar R1B4
    addBox(M.steel, -444.48, 3.90, 127.61, 0.09, 1.14, 0.62, 180); // bar R1B5
    addBox(M.steel, -444.48, 5.45, 127.61, 7.20, 0.20, 0.68, 180);
    if (DETAIL >= 2) {
    addBox(M.steel, -444.48, 0.70, 127.61, 7.20, 0.18, 0.68, 180);
    addBox(M.winGold, -444.48, 4.55, 127.61, 6.60, 0.12, 0.14, 180);
    addSphere(M.lampGlow, -444.48, 1.55, 127.61, 0.08, 0.08, 0.08); // sill light L0
    addSphere(M.lampGlow, -444.48, 1.55, 127.61, 0.08, 0.08, 0.08); // sill light L1
    addSphere(M.lampGlow, -444.48, 1.55, 127.61, 0.08, 0.08, 0.08); // sill light L2
    addSphere(M.lampGlow, -444.48, 1.55, 127.61, 0.08, 0.08, 0.08); // sill light L3
    }
  }
  if (!skip(-413.83, 130.39)) { // winpack P2 V2 S32
    placed++;
    const pal32 = districtPalette(-413.83, 130.39);
    void pal32;
    addBox(M.capitolPlaza, -413.83, 3.10, 130.39, 6.00, 4.80, 0.55, 180, true);
    addBox(M.glassDark, -413.83, 2.90, 130.39, 1.40, 2.60, 1.10, 180);
    addBox(M.marble, -413.83, 4.32, 130.39, 1.60, 0.16, 1.25, 180);
    addBox(M.marble, -413.83, 1.48, 130.39, 1.60, 0.16, 1.25, 180);
    addBox(M.steel, -413.83, 2.90, 130.39, 0.10, 2.60, 1.12, 180);
    addBox(M.winPink, -413.83, 2.90, 130.39, 1.40, 2.60, 1.10, 180);
    addBox(M.marble, -413.83, 4.32, 130.39, 1.60, 0.16, 1.25, 180);
    addBox(M.marble, -413.83, 1.48, 130.39, 1.60, 0.16, 1.25, 180);
    addBox(M.steel, -413.83, 2.90, 130.39, 0.10, 2.60, 1.12, 180);
    addBox(M.glassDark, -413.83, 2.90, 130.39, 1.40, 2.60, 1.10, 180);
    addBox(M.marble, -413.83, 4.32, 130.39, 1.60, 0.16, 1.25, 180);
    addBox(M.marble, -413.83, 1.48, 130.39, 1.60, 0.16, 1.25, 180);
    addBox(M.steel, -413.83, 2.90, 130.39, 0.10, 2.60, 1.12, 180);
    addBox(M.marble, -413.83, 5.70, 130.39, 6.30, 0.24, 0.72, 180);
    addBox(M.marbleDark, -413.83, 5.94, 130.39, 6.45, 0.12, 0.78, 180);
    if (DETAIL >= 2) {
    addBox(M.winPink, -413.83, 2.90, 130.39, 1.44, 0.10, 0.14, 180); // transom T0
    addBox(M.winPink, -413.83, 2.90, 130.39, 1.44, 0.10, 0.14, 180); // transom T1
    addBox(M.winPink, -413.83, 2.90, 130.39, 1.44, 0.10, 0.14, 180); // transom T2
    addCyl(M.marble, -413.83, 6.15, 130.39, 0.30, 0.50);
    }
  }
  if (!skip(-382.63, 127.04)) { // winpack P3 V3 S33
    placed++;
    const pal33 = districtPalette(-382.63, 127.04);
    void pal33;
    addBox(M.glassDark, -382.63, 3.40, 127.04, 3.20, 5.20, 3.20, 90, true);
    addBox(M.winCyan, -382.63, 1.30, 127.04, 3.30, 0.55, 0.14, 90);
    addBox(M.glassDark, -382.63, 1.30, 127.04, 0.14, 0.55, 3.30, 90);
    addBox(M.steel, -382.63, 1.30, 127.04, 3.34, 0.12, 0.18, 90);
    addBox(M.glassDark, -382.63, 2.10, 127.04, 3.30, 0.55, 0.14, 90);
    addBox(M.winCyan, -382.63, 2.10, 127.04, 0.14, 0.55, 3.30, 90);
    addBox(M.steel, -382.63, 2.10, 127.04, 3.34, 0.12, 0.18, 90);
    addBox(M.winCyan, -382.63, 2.90, 127.04, 3.30, 0.55, 0.14, 90);
    addBox(M.glassDark, -382.63, 2.90, 127.04, 0.14, 0.55, 3.30, 90);
    addBox(M.steel, -382.63, 2.90, 127.04, 3.34, 0.12, 0.18, 90);
    addBox(M.glassDark, -382.63, 3.70, 127.04, 3.30, 0.55, 0.14, 90);
    addBox(M.winCyan, -382.63, 3.70, 127.04, 0.14, 0.55, 3.30, 90);
    addBox(M.steel, -382.63, 3.70, 127.04, 3.34, 0.12, 0.18, 90);
    addBox(M.winCyan, -382.63, 4.50, 127.04, 3.30, 0.55, 0.14, 90);
    addBox(M.glassDark, -382.63, 4.50, 127.04, 0.14, 0.55, 3.30, 90);
    addBox(M.steel, -382.63, 4.50, 127.04, 3.34, 0.12, 0.18, 90);
    addBox(M.glassDark, -382.63, 5.30, 127.04, 3.30, 0.55, 0.14, 90);
    addBox(M.winCyan, -382.63, 5.30, 127.04, 0.14, 0.55, 3.30, 90);
    addBox(M.steel, -382.63, 5.30, 127.04, 3.34, 0.12, 0.18, 90);
    addBox(M.armorDeck, -382.63, 3.40, 127.04, 0.16, 5.30, 0.50, 0); // fin F0
    addBox(M.armorDeck, -382.63, 3.40, 127.04, 0.16, 5.30, 0.50, 90); // fin F1
    addBox(M.armorDeck, -382.63, 3.40, 127.04, 0.16, 5.30, 0.50, 180); // fin F2
    addBox(M.armorDeck, -382.63, 3.40, 127.04, 0.16, 5.30, 0.50, 270); // fin F3
    addBox(M.armorDeck, -382.63, 6.15, 127.04, 3.50, 0.22, 3.50, 90);
    if (DETAIL >= 2) {
    addBox(M.steel, -382.63, 0.55, 127.04, 3.50, 0.20, 3.50, 90);
    trackGlow(addBox(M.lampGlow, -382.63, 2.10, 127.04, 3.34, 0.08, 0.10, 90));
    trackGlow(addBox(M.lampGlow, -382.63, 3.50, 127.04, 3.34, 0.08, 0.10, 90));
    trackGlow(addBox(M.lampGlow, -382.63, 4.90, 127.04, 3.34, 0.08, 0.10, 90));
    }
  }
  if (!skip(-346.38, 131.50)) { // winpack P4 V4 S34
    placed++;
    const pal34 = districtPalette(-346.38, 131.50);
    void pal34;
    addBox(M.blastPad, -346.38, 3.30, 131.50, 7.40, 4.20, 0.55, 90, true);
    addBox(M.winCyan, -346.38, 3.10, 131.50, 1.50, 2.40, 0.60, 90);
    addBox(M.steel, -346.38, 3.10, 131.50, 1.54, 0.12, 0.62, 90);
    addBox(M.steel, -346.38, 3.10, 131.50, 0.12, 2.44, 0.62, 90);
    addBox(M.blossomGround, -346.38, 1.78, 131.50, 1.70, 0.16, 0.66, 90);
    addBox(M.winCyan, -346.38, 3.50, 131.50, 1.50, 2.40, 0.60, 90);
    addBox(M.steel, -346.38, 3.50, 131.50, 1.54, 0.12, 0.62, 90);
    addBox(M.steel, -346.38, 3.50, 131.50, 0.12, 2.44, 0.62, 90);
    addBox(M.blossomGround, -346.38, 2.18, 131.50, 1.70, 0.16, 0.66, 90);
    addBox(M.winCyan, -346.38, 3.10, 131.50, 1.50, 2.40, 0.60, 90);
    addBox(M.steel, -346.38, 3.10, 131.50, 1.54, 0.12, 0.62, 90);
    addBox(M.steel, -346.38, 3.10, 131.50, 0.12, 2.44, 0.62, 90);
    addBox(M.blossomGround, -346.38, 1.78, 131.50, 1.70, 0.16, 0.66, 90);
    addBox(M.winCyan, -346.38, 3.50, 131.50, 1.50, 2.40, 0.60, 90);
    addBox(M.steel, -346.38, 3.50, 131.50, 1.54, 0.12, 0.62, 90);
    addBox(M.steel, -346.38, 3.50, 131.50, 0.12, 2.44, 0.62, 90);
    addBox(M.blossomGround, -346.38, 2.18, 131.50, 1.70, 0.16, 0.66, 90);
    addBox(M.steel, -346.38, 5.55, 131.50, 7.60, 0.18, 0.68, 90);
    if (DETAIL >= 2) {
    addCyl(M.steel, -346.38, 1.60, 131.50, 0.12, 1.20); // guard G0
    addCyl(M.steel, -346.38, 1.60, 131.50, 0.12, 1.20); // guard G1
    addCyl(M.steel, -346.38, 1.60, 131.50, 0.12, 1.20); // guard G2
    addCyl(M.steel, -346.38, 1.60, 131.50, 0.12, 1.20); // guard G3
    addBox(M.winGold, -346.38, 5.10, 131.50, 7.40, 0.10, 0.14, 90);
    }
  }
  if (!skip(-306.52, 128.77)) { // winpack P5 V5 S35
    placed++;
    const pal35 = districtPalette(-306.52, 128.77);
    void pal35;
    addBox(M.cobble, -306.52, 3.00, 128.77, 6.60, 4.40, 0.55, 0, true);
    addBox(M.winGold, -306.52, 2.70, 128.77, 1.10, 2.00, 0.60, 0);
    addCyl(M.steel, -306.52, 3.95, 128.77, 1.30, 0.22);
    addBox(M.steel, -306.52, 4.35, 128.77, 0.24, 0.40, 0.64, 0); // keystone K0
    addBox(M.steel, -306.52, 1.55, 128.77, 1.30, 0.10, 0.64, 0);
    addBox(M.winPink, -306.52, 2.70, 128.77, 1.10, 2.00, 0.60, 0);
    addCyl(M.steel, -306.52, 3.95, 128.77, 1.30, 0.22);
    addBox(M.steel, -306.52, 4.35, 128.77, 0.24, 0.40, 0.64, 0); // keystone K1
    addBox(M.steel, -306.52, 1.55, 128.77, 1.30, 0.10, 0.64, 0);
    addBox(M.winGold, -306.52, 2.70, 128.77, 1.10, 2.00, 0.60, 0);
    addCyl(M.steel, -306.52, 3.95, 128.77, 1.30, 0.22);
    addBox(M.steel, -306.52, 4.35, 128.77, 0.24, 0.40, 0.64, 0); // keystone K2
    addBox(M.steel, -306.52, 1.55, 128.77, 1.30, 0.10, 0.64, 0);
    addBox(M.winPink, -306.52, 2.70, 128.77, 1.10, 2.00, 0.60, 0);
    addCyl(M.steel, -306.52, 3.95, 128.77, 1.30, 0.22);
    addBox(M.steel, -306.52, 4.35, 128.77, 0.24, 0.40, 0.64, 0); // keystone K3
    addBox(M.steel, -306.52, 1.55, 128.77, 1.30, 0.10, 0.64, 0);
    addBox(M.steel, -306.52, 5.35, 128.77, 6.90, 0.22, 0.70, 0);
    if (DETAIL >= 2) {
    addBox(M.steel, -306.52, 1.15, 128.77, 1.30, 0.50, 0.30, 0); // balconette N0
    addSphere(M.lampGlow, -306.52, 4.60, 128.77, 0.08, 0.08, 0.08); // arch lamp P0
    addBox(M.steel, -306.52, 1.15, 128.77, 1.30, 0.50, 0.30, 0); // balconette N1
    addSphere(M.lampGlow, -306.52, 4.60, 128.77, 0.08, 0.08, 0.08); // arch lamp P1
    addBox(M.steel, -306.52, 1.15, 128.77, 1.30, 0.50, 0.30, 0); // balconette N2
    addSphere(M.lampGlow, -306.52, 4.60, 128.77, 0.08, 0.08, 0.08); // arch lamp P2
    addBox(M.steel, -306.52, 1.15, 128.77, 1.30, 0.50, 0.30, 0); // balconette N3
    addSphere(M.lampGlow, -306.52, 4.60, 128.77, 0.08, 0.08, 0.08); // arch lamp P3
    addBox(M.marbleDark, -306.52, 5.60, 128.77, 7.00, 0.12, 0.76, 0);
    }
  }
  if (!skip(-286.56, 130.19)) { // winpack P0 V0 S36
    placed++;
    const pal36 = districtPalette(-286.56, 130.19);
    void pal36;
    addBox(M.brickNeo, -286.56, 3.20, 130.19, 6.40, 5.00, 0.55, 180, true);
    addBox(M.winGold, -286.56, 2.40, 130.19, 0.85, 1.20, 0.60, 180);
    addBox(M.steel, -286.56, 3.12, 130.19, 1.05, 0.14, 0.62, 180);
    addBox(M.steel, -286.56, 1.68, 130.19, 1.05, 0.14, 0.62, 180);
    addBox(M.winCyan, -286.56, 4.00, 130.19, 0.85, 1.20, 0.60, 180);
    addBox(M.steel, -286.56, 4.72, 130.19, 1.05, 0.14, 0.62, 180);
    addBox(M.steel, -286.56, 3.28, 130.19, 1.05, 0.14, 0.62, 180);
    addBox(M.winGold, -286.56, 2.40, 130.19, 0.85, 1.20, 0.60, 180);
    addBox(M.steel, -286.56, 3.12, 130.19, 1.05, 0.14, 0.62, 180);
    addBox(M.steel, -286.56, 1.68, 130.19, 1.05, 0.14, 0.62, 180);
    addBox(M.winCyan, -286.56, 4.00, 130.19, 0.85, 1.20, 0.60, 180);
    addBox(M.steel, -286.56, 4.72, 130.19, 1.05, 0.14, 0.62, 180);
    addBox(M.steel, -286.56, 3.28, 130.19, 1.05, 0.14, 0.62, 180);
    addBox(M.winGold, -286.56, 2.40, 130.19, 0.85, 1.20, 0.60, 180);
    addBox(M.steel, -286.56, 3.12, 130.19, 1.05, 0.14, 0.62, 180);
    addBox(M.steel, -286.56, 1.68, 130.19, 1.05, 0.14, 0.62, 180);
    addBox(M.steel, -286.56, 5.90, 130.19, 6.70, 0.22, 0.70, 180);
    if (DETAIL >= 2) {
    addBox(M.steel, -286.56, 2.40, 130.19, 0.10, 2.40, 0.58, 180); // mullion M0
    addBox(M.steel, -286.56, 2.40, 130.19, 0.10, 2.40, 0.58, 180); // mullion M1
    addBox(M.steel, -286.56, 2.40, 130.19, 0.10, 2.40, 0.58, 180); // mullion M2
    addBox(M.steel, -286.56, 2.40, 130.19, 0.10, 2.40, 0.58, 180); // mullion M3
    addBox(M.steel, -286.56, 2.40, 130.19, 0.10, 2.40, 0.58, 180); // mullion M4
    addBox(M.winCyan, -286.56, 4.70, 130.19, 6.50, 0.10, 0.12, 180);
    }
  }
  if (!skip(-249.31, 126.32)) { // winpack P1 V1 S37
    placed++;
    const pal37 = districtPalette(-249.31, 126.32);
    void pal37;
    addBox(M.concrete, -249.31, 3.00, 126.32, 7.00, 4.60, 0.55, 90, true);
    addBox(M.winGold, -249.31, 2.20, 126.32, 6.60, 1.10, 0.60, 90);
    addBox(M.steel, -249.31, 2.86, 126.32, 6.80, 0.16, 0.64, 90);
    addBox(M.steel, -249.31, 2.20, 126.32, 0.09, 1.14, 0.62, 90); // bar R0B0
    addBox(M.steel, -249.31, 2.20, 126.32, 0.09, 1.14, 0.62, 90); // bar R0B1
    addBox(M.steel, -249.31, 2.20, 126.32, 0.09, 1.14, 0.62, 90); // bar R0B2
    addBox(M.steel, -249.31, 2.20, 126.32, 0.09, 1.14, 0.62, 90); // bar R0B3
    addBox(M.steel, -249.31, 2.20, 126.32, 0.09, 1.14, 0.62, 90); // bar R0B4
    addBox(M.steel, -249.31, 2.20, 126.32, 0.09, 1.14, 0.62, 90); // bar R0B5
    addBox(M.winPink, -249.31, 3.90, 126.32, 6.60, 1.10, 0.60, 90);
    addBox(M.steel, -249.31, 4.56, 126.32, 6.80, 0.16, 0.64, 90);
    addBox(M.steel, -249.31, 3.90, 126.32, 0.09, 1.14, 0.62, 90); // bar R1B0
    addBox(M.steel, -249.31, 3.90, 126.32, 0.09, 1.14, 0.62, 90); // bar R1B1
    addBox(M.steel, -249.31, 3.90, 126.32, 0.09, 1.14, 0.62, 90); // bar R1B2
    addBox(M.steel, -249.31, 3.90, 126.32, 0.09, 1.14, 0.62, 90); // bar R1B3
    addBox(M.steel, -249.31, 3.90, 126.32, 0.09, 1.14, 0.62, 90); // bar R1B4
    addBox(M.steel, -249.31, 3.90, 126.32, 0.09, 1.14, 0.62, 90); // bar R1B5
    addBox(M.steel, -249.31, 5.45, 126.32, 7.20, 0.20, 0.68, 90);
    if (DETAIL >= 2) {
    addBox(M.steel, -249.31, 0.70, 126.32, 7.20, 0.18, 0.68, 90);
    addBox(M.winGold, -249.31, 4.55, 126.32, 6.60, 0.12, 0.14, 90);
    addSphere(M.lampGlow, -249.31, 1.55, 126.32, 0.08, 0.08, 0.08); // sill light L0
    addSphere(M.lampGlow, -249.31, 1.55, 126.32, 0.08, 0.08, 0.08); // sill light L1
    addSphere(M.lampGlow, -249.31, 1.55, 126.32, 0.08, 0.08, 0.08); // sill light L2
    addSphere(M.lampGlow, -249.31, 1.55, 126.32, 0.08, 0.08, 0.08); // sill light L3
    }
  }
  if (!skip(-216.76, 131.34)) { // winpack P2 V2 S38
    placed++;
    const pal38 = districtPalette(-216.76, 131.34);
    void pal38;
    addBox(M.capitolPlaza, -216.76, 3.10, 131.34, 6.00, 4.80, 0.55, 0, true);
    addBox(M.glassDark, -216.76, 2.90, 131.34, 1.40, 2.60, 1.10, 0);
    addBox(M.marble, -216.76, 4.32, 131.34, 1.60, 0.16, 1.25, 0);
    addBox(M.marble, -216.76, 1.48, 131.34, 1.60, 0.16, 1.25, 0);
    addBox(M.steel, -216.76, 2.90, 131.34, 0.10, 2.60, 1.12, 0);
    addBox(M.winPink, -216.76, 2.90, 131.34, 1.40, 2.60, 1.10, 0);
    addBox(M.marble, -216.76, 4.32, 131.34, 1.60, 0.16, 1.25, 0);
    addBox(M.marble, -216.76, 1.48, 131.34, 1.60, 0.16, 1.25, 0);
    addBox(M.steel, -216.76, 2.90, 131.34, 0.10, 2.60, 1.12, 0);
    addBox(M.glassDark, -216.76, 2.90, 131.34, 1.40, 2.60, 1.10, 0);
    addBox(M.marble, -216.76, 4.32, 131.34, 1.60, 0.16, 1.25, 0);
    addBox(M.marble, -216.76, 1.48, 131.34, 1.60, 0.16, 1.25, 0);
    addBox(M.steel, -216.76, 2.90, 131.34, 0.10, 2.60, 1.12, 0);
    addBox(M.marble, -216.76, 5.70, 131.34, 6.30, 0.24, 0.72, 0);
    addBox(M.marbleDark, -216.76, 5.94, 131.34, 6.45, 0.12, 0.78, 0);
    if (DETAIL >= 2) {
    addBox(M.winPink, -216.76, 2.90, 131.34, 1.44, 0.10, 0.14, 0); // transom T0
    addBox(M.winPink, -216.76, 2.90, 131.34, 1.44, 0.10, 0.14, 0); // transom T1
    addBox(M.winPink, -216.76, 2.90, 131.34, 1.44, 0.10, 0.14, 0); // transom T2
    addCyl(M.marble, -216.76, 6.15, 131.34, 0.30, 0.50);
    }
  }
  if (!skip(-173.26, 130.22)) { // winpack P3 V3 S39
    placed++;
    const pal39 = districtPalette(-173.26, 130.22);
    void pal39;
    addBox(M.glassDark, -173.26, 3.40, 130.22, 3.20, 5.20, 3.20, 270, true);
    addBox(M.winCyan, -173.26, 1.30, 130.22, 3.30, 0.55, 0.14, 270);
    addBox(M.glassDark, -173.26, 1.30, 130.22, 0.14, 0.55, 3.30, 270);
    addBox(M.steel, -173.26, 1.30, 130.22, 3.34, 0.12, 0.18, 270);
    addBox(M.glassDark, -173.26, 2.10, 130.22, 3.30, 0.55, 0.14, 270);
    addBox(M.winCyan, -173.26, 2.10, 130.22, 0.14, 0.55, 3.30, 270);
    addBox(M.steel, -173.26, 2.10, 130.22, 3.34, 0.12, 0.18, 270);
    addBox(M.winCyan, -173.26, 2.90, 130.22, 3.30, 0.55, 0.14, 270);
    addBox(M.glassDark, -173.26, 2.90, 130.22, 0.14, 0.55, 3.30, 270);
    addBox(M.steel, -173.26, 2.90, 130.22, 3.34, 0.12, 0.18, 270);
    addBox(M.glassDark, -173.26, 3.70, 130.22, 3.30, 0.55, 0.14, 270);
    addBox(M.winCyan, -173.26, 3.70, 130.22, 0.14, 0.55, 3.30, 270);
    addBox(M.steel, -173.26, 3.70, 130.22, 3.34, 0.12, 0.18, 270);
    addBox(M.winCyan, -173.26, 4.50, 130.22, 3.30, 0.55, 0.14, 270);
    addBox(M.glassDark, -173.26, 4.50, 130.22, 0.14, 0.55, 3.30, 270);
    addBox(M.steel, -173.26, 4.50, 130.22, 3.34, 0.12, 0.18, 270);
    addBox(M.glassDark, -173.26, 5.30, 130.22, 3.30, 0.55, 0.14, 270);
    addBox(M.winCyan, -173.26, 5.30, 130.22, 0.14, 0.55, 3.30, 270);
    addBox(M.steel, -173.26, 5.30, 130.22, 3.34, 0.12, 0.18, 270);
    addBox(M.armorDeck, -173.26, 3.40, 130.22, 0.16, 5.30, 0.50, 0); // fin F0
    addBox(M.armorDeck, -173.26, 3.40, 130.22, 0.16, 5.30, 0.50, 90); // fin F1
    addBox(M.armorDeck, -173.26, 3.40, 130.22, 0.16, 5.30, 0.50, 180); // fin F2
    addBox(M.armorDeck, -173.26, 3.40, 130.22, 0.16, 5.30, 0.50, 270); // fin F3
    addBox(M.armorDeck, -173.26, 6.15, 130.22, 3.50, 0.22, 3.50, 270);
    if (DETAIL >= 2) {
    addBox(M.steel, -173.26, 0.55, 130.22, 3.50, 0.20, 3.50, 270);
    trackGlow(addBox(M.lampGlow, -173.26, 2.10, 130.22, 3.34, 0.08, 0.10, 270));
    trackGlow(addBox(M.lampGlow, -173.26, 3.50, 130.22, 3.34, 0.08, 0.10, 270));
    trackGlow(addBox(M.lampGlow, -173.26, 4.90, 130.22, 3.34, 0.08, 0.10, 270));
    }
  }
  if (!skip(-152.69, 124.78)) { // winpack P4 V4 S40
    placed++;
    const pal40 = districtPalette(-152.69, 124.78);
    void pal40;
    addBox(M.blastPad, -152.69, 3.30, 124.78, 7.40, 4.20, 0.55, 90, true);
    addBox(M.winCyan, -152.69, 3.10, 124.78, 1.50, 2.40, 0.60, 90);
    addBox(M.steel, -152.69, 3.10, 124.78, 1.54, 0.12, 0.62, 90);
    addBox(M.steel, -152.69, 3.10, 124.78, 0.12, 2.44, 0.62, 90);
    addBox(M.blossomGround, -152.69, 1.78, 124.78, 1.70, 0.16, 0.66, 90);
    addBox(M.winCyan, -152.69, 3.50, 124.78, 1.50, 2.40, 0.60, 90);
    addBox(M.steel, -152.69, 3.50, 124.78, 1.54, 0.12, 0.62, 90);
    addBox(M.steel, -152.69, 3.50, 124.78, 0.12, 2.44, 0.62, 90);
    addBox(M.blossomGround, -152.69, 2.18, 124.78, 1.70, 0.16, 0.66, 90);
    addBox(M.winCyan, -152.69, 3.10, 124.78, 1.50, 2.40, 0.60, 90);
    addBox(M.steel, -152.69, 3.10, 124.78, 1.54, 0.12, 0.62, 90);
    addBox(M.steel, -152.69, 3.10, 124.78, 0.12, 2.44, 0.62, 90);
    addBox(M.blossomGround, -152.69, 1.78, 124.78, 1.70, 0.16, 0.66, 90);
    addBox(M.winCyan, -152.69, 3.50, 124.78, 1.50, 2.40, 0.60, 90);
    addBox(M.steel, -152.69, 3.50, 124.78, 1.54, 0.12, 0.62, 90);
    addBox(M.steel, -152.69, 3.50, 124.78, 0.12, 2.44, 0.62, 90);
    addBox(M.blossomGround, -152.69, 2.18, 124.78, 1.70, 0.16, 0.66, 90);
    addBox(M.steel, -152.69, 5.55, 124.78, 7.60, 0.18, 0.68, 90);
    if (DETAIL >= 2) {
    addCyl(M.steel, -152.69, 1.60, 124.78, 0.12, 1.20); // guard G0
    addCyl(M.steel, -152.69, 1.60, 124.78, 0.12, 1.20); // guard G1
    addCyl(M.steel, -152.69, 1.60, 124.78, 0.12, 1.20); // guard G2
    addCyl(M.steel, -152.69, 1.60, 124.78, 0.12, 1.20); // guard G3
    addBox(M.winGold, -152.69, 5.10, 124.78, 7.40, 0.10, 0.14, 90);
    }
  }
  if (!skip(-121.26, 131.44)) { // winpack P5 V5 S41
    placed++;
    const pal41 = districtPalette(-121.26, 131.44);
    void pal41;
    addBox(M.cobble, -121.26, 3.00, 131.44, 6.60, 4.40, 0.55, 0, true);
    addBox(M.winGold, -121.26, 2.70, 131.44, 1.10, 2.00, 0.60, 0);
    addCyl(M.steel, -121.26, 3.95, 131.44, 1.30, 0.22);
    addBox(M.steel, -121.26, 4.35, 131.44, 0.24, 0.40, 0.64, 0); // keystone K0
    addBox(M.steel, -121.26, 1.55, 131.44, 1.30, 0.10, 0.64, 0);
    addBox(M.winPink, -121.26, 2.70, 131.44, 1.10, 2.00, 0.60, 0);
    addCyl(M.steel, -121.26, 3.95, 131.44, 1.30, 0.22);
    addBox(M.steel, -121.26, 4.35, 131.44, 0.24, 0.40, 0.64, 0); // keystone K1
    addBox(M.steel, -121.26, 1.55, 131.44, 1.30, 0.10, 0.64, 0);
    addBox(M.winGold, -121.26, 2.70, 131.44, 1.10, 2.00, 0.60, 0);
    addCyl(M.steel, -121.26, 3.95, 131.44, 1.30, 0.22);
    addBox(M.steel, -121.26, 4.35, 131.44, 0.24, 0.40, 0.64, 0); // keystone K2
    addBox(M.steel, -121.26, 1.55, 131.44, 1.30, 0.10, 0.64, 0);
    addBox(M.winPink, -121.26, 2.70, 131.44, 1.10, 2.00, 0.60, 0);
    addCyl(M.steel, -121.26, 3.95, 131.44, 1.30, 0.22);
    addBox(M.steel, -121.26, 4.35, 131.44, 0.24, 0.40, 0.64, 0); // keystone K3
    addBox(M.steel, -121.26, 1.55, 131.44, 1.30, 0.10, 0.64, 0);
    addBox(M.steel, -121.26, 5.35, 131.44, 6.90, 0.22, 0.70, 0);
    if (DETAIL >= 2) {
    addBox(M.steel, -121.26, 1.15, 131.44, 1.30, 0.50, 0.30, 0); // balconette N0
    addSphere(M.lampGlow, -121.26, 4.60, 131.44, 0.08, 0.08, 0.08); // arch lamp P0
    addBox(M.steel, -121.26, 1.15, 131.44, 1.30, 0.50, 0.30, 0); // balconette N1
    addSphere(M.lampGlow, -121.26, 4.60, 131.44, 0.08, 0.08, 0.08); // arch lamp P1
    addBox(M.steel, -121.26, 1.15, 131.44, 1.30, 0.50, 0.30, 0); // balconette N2
    addSphere(M.lampGlow, -121.26, 4.60, 131.44, 0.08, 0.08, 0.08); // arch lamp P2
    addBox(M.steel, -121.26, 1.15, 131.44, 1.30, 0.50, 0.30, 0); // balconette N3
    addSphere(M.lampGlow, -121.26, 4.60, 131.44, 0.08, 0.08, 0.08); // arch lamp P3
    addBox(M.marbleDark, -121.26, 5.60, 131.44, 7.00, 0.12, 0.76, 0);
    }
  }
  if (!skip(-81.34, 127.36)) { // winpack P0 V0 S42
    placed++;
    const pal42 = districtPalette(-81.34, 127.36);
    void pal42;
    addBox(M.brickNeo, -81.34, 3.20, 127.36, 6.40, 5.00, 0.55, 270, true);
    addBox(M.winGold, -81.34, 2.40, 127.36, 0.85, 1.20, 0.60, 270);
    addBox(M.steel, -81.34, 3.12, 127.36, 1.05, 0.14, 0.62, 270);
    addBox(M.steel, -81.34, 1.68, 127.36, 1.05, 0.14, 0.62, 270);
    addBox(M.winCyan, -81.34, 4.00, 127.36, 0.85, 1.20, 0.60, 270);
    addBox(M.steel, -81.34, 4.72, 127.36, 1.05, 0.14, 0.62, 270);
    addBox(M.steel, -81.34, 3.28, 127.36, 1.05, 0.14, 0.62, 270);
    addBox(M.winGold, -81.34, 2.40, 127.36, 0.85, 1.20, 0.60, 270);
    addBox(M.steel, -81.34, 3.12, 127.36, 1.05, 0.14, 0.62, 270);
    addBox(M.steel, -81.34, 1.68, 127.36, 1.05, 0.14, 0.62, 270);
    addBox(M.winCyan, -81.34, 4.00, 127.36, 0.85, 1.20, 0.60, 270);
    addBox(M.steel, -81.34, 4.72, 127.36, 1.05, 0.14, 0.62, 270);
    addBox(M.steel, -81.34, 3.28, 127.36, 1.05, 0.14, 0.62, 270);
    addBox(M.winGold, -81.34, 2.40, 127.36, 0.85, 1.20, 0.60, 270);
    addBox(M.steel, -81.34, 3.12, 127.36, 1.05, 0.14, 0.62, 270);
    addBox(M.steel, -81.34, 1.68, 127.36, 1.05, 0.14, 0.62, 270);
    addBox(M.steel, -81.34, 5.90, 127.36, 6.70, 0.22, 0.70, 270);
    if (DETAIL >= 2) {
    addBox(M.steel, -81.34, 2.40, 127.36, 0.10, 2.40, 0.58, 270); // mullion M0
    addBox(M.steel, -81.34, 2.40, 127.36, 0.10, 2.40, 0.58, 270); // mullion M1
    addBox(M.steel, -81.34, 2.40, 127.36, 0.10, 2.40, 0.58, 270); // mullion M2
    addBox(M.steel, -81.34, 2.40, 127.36, 0.10, 2.40, 0.58, 270); // mullion M3
    addBox(M.steel, -81.34, 2.40, 127.36, 0.10, 2.40, 0.58, 270); // mullion M4
    addBox(M.winCyan, -81.34, 4.70, 127.36, 6.50, 0.10, 0.12, 270);
    }
  }
  if (!skip(-40.93, 130.15)) { // winpack P1 V1 S43
    placed++;
    const pal43 = districtPalette(-40.93, 130.15);
    void pal43;
    addBox(M.concrete, -40.93, 3.00, 130.15, 7.00, 4.60, 0.55, 90, true);
    addBox(M.winGold, -40.93, 2.20, 130.15, 6.60, 1.10, 0.60, 90);
    addBox(M.steel, -40.93, 2.86, 130.15, 6.80, 0.16, 0.64, 90);
    addBox(M.steel, -40.93, 2.20, 130.15, 0.09, 1.14, 0.62, 90); // bar R0B0
    addBox(M.steel, -40.93, 2.20, 130.15, 0.09, 1.14, 0.62, 90); // bar R0B1
    addBox(M.steel, -40.93, 2.20, 130.15, 0.09, 1.14, 0.62, 90); // bar R0B2
    addBox(M.steel, -40.93, 2.20, 130.15, 0.09, 1.14, 0.62, 90); // bar R0B3
    addBox(M.steel, -40.93, 2.20, 130.15, 0.09, 1.14, 0.62, 90); // bar R0B4
    addBox(M.steel, -40.93, 2.20, 130.15, 0.09, 1.14, 0.62, 90); // bar R0B5
    addBox(M.winPink, -40.93, 3.90, 130.15, 6.60, 1.10, 0.60, 90);
    addBox(M.steel, -40.93, 4.56, 130.15, 6.80, 0.16, 0.64, 90);
    addBox(M.steel, -40.93, 3.90, 130.15, 0.09, 1.14, 0.62, 90); // bar R1B0
    addBox(M.steel, -40.93, 3.90, 130.15, 0.09, 1.14, 0.62, 90); // bar R1B1
    addBox(M.steel, -40.93, 3.90, 130.15, 0.09, 1.14, 0.62, 90); // bar R1B2
    addBox(M.steel, -40.93, 3.90, 130.15, 0.09, 1.14, 0.62, 90); // bar R1B3
    addBox(M.steel, -40.93, 3.90, 130.15, 0.09, 1.14, 0.62, 90); // bar R1B4
    addBox(M.steel, -40.93, 3.90, 130.15, 0.09, 1.14, 0.62, 90); // bar R1B5
    addBox(M.steel, -40.93, 5.45, 130.15, 7.20, 0.20, 0.68, 90);
    if (DETAIL >= 2) {
    addBox(M.steel, -40.93, 0.70, 130.15, 7.20, 0.18, 0.68, 90);
    addBox(M.winGold, -40.93, 4.55, 130.15, 6.60, 0.12, 0.14, 90);
    addSphere(M.lampGlow, -40.93, 1.55, 130.15, 0.08, 0.08, 0.08); // sill light L0
    addSphere(M.lampGlow, -40.93, 1.55, 130.15, 0.08, 0.08, 0.08); // sill light L1
    addSphere(M.lampGlow, -40.93, 1.55, 130.15, 0.08, 0.08, 0.08); // sill light L2
    addSphere(M.lampGlow, -40.93, 1.55, 130.15, 0.08, 0.08, 0.08); // sill light L3
    }
  }
  if (!skip(-23.81, 124.81)) { // winpack P2 V2 S44
    placed++;
    const pal44 = districtPalette(-23.81, 124.81);
    void pal44;
    addBox(M.capitolPlaza, -23.81, 3.10, 124.81, 6.00, 4.80, 0.55, 270, true);
    addBox(M.glassDark, -23.81, 2.90, 124.81, 1.40, 2.60, 1.10, 270);
    addBox(M.marble, -23.81, 4.32, 124.81, 1.60, 0.16, 1.25, 270);
    addBox(M.marble, -23.81, 1.48, 124.81, 1.60, 0.16, 1.25, 270);
    addBox(M.steel, -23.81, 2.90, 124.81, 0.10, 2.60, 1.12, 270);
    addBox(M.winPink, -23.81, 2.90, 124.81, 1.40, 2.60, 1.10, 270);
    addBox(M.marble, -23.81, 4.32, 124.81, 1.60, 0.16, 1.25, 270);
    addBox(M.marble, -23.81, 1.48, 124.81, 1.60, 0.16, 1.25, 270);
    addBox(M.steel, -23.81, 2.90, 124.81, 0.10, 2.60, 1.12, 270);
    addBox(M.glassDark, -23.81, 2.90, 124.81, 1.40, 2.60, 1.10, 270);
    addBox(M.marble, -23.81, 4.32, 124.81, 1.60, 0.16, 1.25, 270);
    addBox(M.marble, -23.81, 1.48, 124.81, 1.60, 0.16, 1.25, 270);
    addBox(M.steel, -23.81, 2.90, 124.81, 0.10, 2.60, 1.12, 270);
    addBox(M.marble, -23.81, 5.70, 124.81, 6.30, 0.24, 0.72, 270);
    addBox(M.marbleDark, -23.81, 5.94, 124.81, 6.45, 0.12, 0.78, 270);
    if (DETAIL >= 2) {
    addBox(M.winPink, -23.81, 2.90, 124.81, 1.44, 0.10, 0.14, 270); // transom T0
    addBox(M.winPink, -23.81, 2.90, 124.81, 1.44, 0.10, 0.14, 270); // transom T1
    addBox(M.winPink, -23.81, 2.90, 124.81, 1.44, 0.10, 0.14, 270); // transom T2
    addCyl(M.marble, -23.81, 6.15, 124.81, 0.30, 0.50);
    }
  }
  if (!skip(22.31, 128.94)) { // winpack P3 V3 S45
    placed++;
    const pal45 = districtPalette(22.31, 128.94);
    void pal45;
    addBox(M.glassDark, 22.31, 3.40, 128.94, 3.20, 5.20, 3.20, 180, true);
    addBox(M.winCyan, 22.31, 1.30, 128.94, 3.30, 0.55, 0.14, 180);
    addBox(M.glassDark, 22.31, 1.30, 128.94, 0.14, 0.55, 3.30, 180);
    addBox(M.steel, 22.31, 1.30, 128.94, 3.34, 0.12, 0.18, 180);
    addBox(M.glassDark, 22.31, 2.10, 128.94, 3.30, 0.55, 0.14, 180);
    addBox(M.winCyan, 22.31, 2.10, 128.94, 0.14, 0.55, 3.30, 180);
    addBox(M.steel, 22.31, 2.10, 128.94, 3.34, 0.12, 0.18, 180);
    addBox(M.winCyan, 22.31, 2.90, 128.94, 3.30, 0.55, 0.14, 180);
    addBox(M.glassDark, 22.31, 2.90, 128.94, 0.14, 0.55, 3.30, 180);
    addBox(M.steel, 22.31, 2.90, 128.94, 3.34, 0.12, 0.18, 180);
    addBox(M.glassDark, 22.31, 3.70, 128.94, 3.30, 0.55, 0.14, 180);
    addBox(M.winCyan, 22.31, 3.70, 128.94, 0.14, 0.55, 3.30, 180);
    addBox(M.steel, 22.31, 3.70, 128.94, 3.34, 0.12, 0.18, 180);
    addBox(M.winCyan, 22.31, 4.50, 128.94, 3.30, 0.55, 0.14, 180);
    addBox(M.glassDark, 22.31, 4.50, 128.94, 0.14, 0.55, 3.30, 180);
    addBox(M.steel, 22.31, 4.50, 128.94, 3.34, 0.12, 0.18, 180);
    addBox(M.glassDark, 22.31, 5.30, 128.94, 3.30, 0.55, 0.14, 180);
    addBox(M.winCyan, 22.31, 5.30, 128.94, 0.14, 0.55, 3.30, 180);
    addBox(M.steel, 22.31, 5.30, 128.94, 3.34, 0.12, 0.18, 180);
    addBox(M.armorDeck, 22.31, 3.40, 128.94, 0.16, 5.30, 0.50, 0); // fin F0
    addBox(M.armorDeck, 22.31, 3.40, 128.94, 0.16, 5.30, 0.50, 90); // fin F1
    addBox(M.armorDeck, 22.31, 3.40, 128.94, 0.16, 5.30, 0.50, 180); // fin F2
    addBox(M.armorDeck, 22.31, 3.40, 128.94, 0.16, 5.30, 0.50, 270); // fin F3
    addBox(M.armorDeck, 22.31, 6.15, 128.94, 3.50, 0.22, 3.50, 180);
    if (DETAIL >= 2) {
    addBox(M.steel, 22.31, 0.55, 128.94, 3.50, 0.20, 3.50, 180);
    trackGlow(addBox(M.lampGlow, 22.31, 2.10, 128.94, 3.34, 0.08, 0.10, 180));
    trackGlow(addBox(M.lampGlow, 22.31, 3.50, 128.94, 3.34, 0.08, 0.10, 180));
    trackGlow(addBox(M.lampGlow, 22.31, 4.90, 128.94, 3.34, 0.08, 0.10, 180));
    }
  }
  if (!skip(46.30, 124.84)) { // winpack P4 V4 S46
    placed++;
    const pal46 = districtPalette(46.30, 124.84);
    void pal46;
    addBox(M.blastPad, 46.30, 3.30, 124.84, 7.40, 4.20, 0.55, 270, true);
    addBox(M.winCyan, 46.30, 3.10, 124.84, 1.50, 2.40, 0.60, 270);
    addBox(M.steel, 46.30, 3.10, 124.84, 1.54, 0.12, 0.62, 270);
    addBox(M.steel, 46.30, 3.10, 124.84, 0.12, 2.44, 0.62, 270);
    addBox(M.blossomGround, 46.30, 1.78, 124.84, 1.70, 0.16, 0.66, 270);
    addBox(M.winCyan, 46.30, 3.50, 124.84, 1.50, 2.40, 0.60, 270);
    addBox(M.steel, 46.30, 3.50, 124.84, 1.54, 0.12, 0.62, 270);
    addBox(M.steel, 46.30, 3.50, 124.84, 0.12, 2.44, 0.62, 270);
    addBox(M.blossomGround, 46.30, 2.18, 124.84, 1.70, 0.16, 0.66, 270);
    addBox(M.winCyan, 46.30, 3.10, 124.84, 1.50, 2.40, 0.60, 270);
    addBox(M.steel, 46.30, 3.10, 124.84, 1.54, 0.12, 0.62, 270);
    addBox(M.steel, 46.30, 3.10, 124.84, 0.12, 2.44, 0.62, 270);
    addBox(M.blossomGround, 46.30, 1.78, 124.84, 1.70, 0.16, 0.66, 270);
    addBox(M.winCyan, 46.30, 3.50, 124.84, 1.50, 2.40, 0.60, 270);
    addBox(M.steel, 46.30, 3.50, 124.84, 1.54, 0.12, 0.62, 270);
    addBox(M.steel, 46.30, 3.50, 124.84, 0.12, 2.44, 0.62, 270);
    addBox(M.blossomGround, 46.30, 2.18, 124.84, 1.70, 0.16, 0.66, 270);
    addBox(M.steel, 46.30, 5.55, 124.84, 7.60, 0.18, 0.68, 270);
    if (DETAIL >= 2) {
    addCyl(M.steel, 46.30, 1.60, 124.84, 0.12, 1.20); // guard G0
    addCyl(M.steel, 46.30, 1.60, 124.84, 0.12, 1.20); // guard G1
    addCyl(M.steel, 46.30, 1.60, 124.84, 0.12, 1.20); // guard G2
    addCyl(M.steel, 46.30, 1.60, 124.84, 0.12, 1.20); // guard G3
    addBox(M.winGold, 46.30, 5.10, 124.84, 7.40, 0.10, 0.14, 270);
    }
  }
  if (!skip(79.25, 126.38)) { // winpack P5 V5 S47
    placed++;
    const pal47 = districtPalette(79.25, 126.38);
    void pal47;
    addBox(M.cobble, 79.25, 3.00, 126.38, 6.60, 4.40, 0.55, 0, true);
    addBox(M.winGold, 79.25, 2.70, 126.38, 1.10, 2.00, 0.60, 0);
    addCyl(M.steel, 79.25, 3.95, 126.38, 1.30, 0.22);
    addBox(M.steel, 79.25, 4.35, 126.38, 0.24, 0.40, 0.64, 0); // keystone K0
    addBox(M.steel, 79.25, 1.55, 126.38, 1.30, 0.10, 0.64, 0);
    addBox(M.winPink, 79.25, 2.70, 126.38, 1.10, 2.00, 0.60, 0);
    addCyl(M.steel, 79.25, 3.95, 126.38, 1.30, 0.22);
    addBox(M.steel, 79.25, 4.35, 126.38, 0.24, 0.40, 0.64, 0); // keystone K1
    addBox(M.steel, 79.25, 1.55, 126.38, 1.30, 0.10, 0.64, 0);
    addBox(M.winGold, 79.25, 2.70, 126.38, 1.10, 2.00, 0.60, 0);
    addCyl(M.steel, 79.25, 3.95, 126.38, 1.30, 0.22);
    addBox(M.steel, 79.25, 4.35, 126.38, 0.24, 0.40, 0.64, 0); // keystone K2
    addBox(M.steel, 79.25, 1.55, 126.38, 1.30, 0.10, 0.64, 0);
    addBox(M.winPink, 79.25, 2.70, 126.38, 1.10, 2.00, 0.60, 0);
    addCyl(M.steel, 79.25, 3.95, 126.38, 1.30, 0.22);
    addBox(M.steel, 79.25, 4.35, 126.38, 0.24, 0.40, 0.64, 0); // keystone K3
    addBox(M.steel, 79.25, 1.55, 126.38, 1.30, 0.10, 0.64, 0);
    addBox(M.steel, 79.25, 5.35, 126.38, 6.90, 0.22, 0.70, 0);
    if (DETAIL >= 2) {
    addBox(M.steel, 79.25, 1.15, 126.38, 1.30, 0.50, 0.30, 0); // balconette N0
    addSphere(M.lampGlow, 79.25, 4.60, 126.38, 0.08, 0.08, 0.08); // arch lamp P0
    addBox(M.steel, 79.25, 1.15, 126.38, 1.30, 0.50, 0.30, 0); // balconette N1
    addSphere(M.lampGlow, 79.25, 4.60, 126.38, 0.08, 0.08, 0.08); // arch lamp P1
    addBox(M.steel, 79.25, 1.15, 126.38, 1.30, 0.50, 0.30, 0); // balconette N2
    addSphere(M.lampGlow, 79.25, 4.60, 126.38, 0.08, 0.08, 0.08); // arch lamp P2
    addBox(M.steel, 79.25, 1.15, 126.38, 1.30, 0.50, 0.30, 0); // balconette N3
    addSphere(M.lampGlow, 79.25, 4.60, 126.38, 0.08, 0.08, 0.08); // arch lamp P3
    addBox(M.marbleDark, 79.25, 5.60, 126.38, 7.00, 0.12, 0.76, 0);
    }
  }
  if (!skip(122.40, 124.87)) { // winpack P0 V0 S48
    placed++;
    const pal48 = districtPalette(122.40, 124.87);
    void pal48;
    addBox(M.brickNeo, 122.40, 3.20, 124.87, 6.40, 5.00, 0.55, 180, true);
    addBox(M.winGold, 122.40, 2.40, 124.87, 0.85, 1.20, 0.60, 180);
    addBox(M.steel, 122.40, 3.12, 124.87, 1.05, 0.14, 0.62, 180);
    addBox(M.steel, 122.40, 1.68, 124.87, 1.05, 0.14, 0.62, 180);
    addBox(M.winCyan, 122.40, 4.00, 124.87, 0.85, 1.20, 0.60, 180);
    addBox(M.steel, 122.40, 4.72, 124.87, 1.05, 0.14, 0.62, 180);
    addBox(M.steel, 122.40, 3.28, 124.87, 1.05, 0.14, 0.62, 180);
    addBox(M.winGold, 122.40, 2.40, 124.87, 0.85, 1.20, 0.60, 180);
    addBox(M.steel, 122.40, 3.12, 124.87, 1.05, 0.14, 0.62, 180);
    addBox(M.steel, 122.40, 1.68, 124.87, 1.05, 0.14, 0.62, 180);
    addBox(M.winCyan, 122.40, 4.00, 124.87, 0.85, 1.20, 0.60, 180);
    addBox(M.steel, 122.40, 4.72, 124.87, 1.05, 0.14, 0.62, 180);
    addBox(M.steel, 122.40, 3.28, 124.87, 1.05, 0.14, 0.62, 180);
    addBox(M.winGold, 122.40, 2.40, 124.87, 0.85, 1.20, 0.60, 180);
    addBox(M.steel, 122.40, 3.12, 124.87, 1.05, 0.14, 0.62, 180);
    addBox(M.steel, 122.40, 1.68, 124.87, 1.05, 0.14, 0.62, 180);
    addBox(M.steel, 122.40, 5.90, 124.87, 6.70, 0.22, 0.70, 180);
    if (DETAIL >= 2) {
    addBox(M.steel, 122.40, 2.40, 124.87, 0.10, 2.40, 0.58, 180); // mullion M0
    addBox(M.steel, 122.40, 2.40, 124.87, 0.10, 2.40, 0.58, 180); // mullion M1
    addBox(M.steel, 122.40, 2.40, 124.87, 0.10, 2.40, 0.58, 180); // mullion M2
    addBox(M.steel, 122.40, 2.40, 124.87, 0.10, 2.40, 0.58, 180); // mullion M3
    addBox(M.steel, 122.40, 2.40, 124.87, 0.10, 2.40, 0.58, 180); // mullion M4
    addBox(M.winCyan, 122.40, 4.70, 124.87, 6.50, 0.10, 0.12, 180);
    }
  }
  if (!skip(149.88, 127.24)) { // winpack P1 V1 S49
    placed++;
    const pal49 = districtPalette(149.88, 127.24);
    void pal49;
    addBox(M.concrete, 149.88, 3.00, 127.24, 7.00, 4.60, 0.55, 0, true);
    addBox(M.winGold, 149.88, 2.20, 127.24, 6.60, 1.10, 0.60, 0);
    addBox(M.steel, 149.88, 2.86, 127.24, 6.80, 0.16, 0.64, 0);
    addBox(M.steel, 149.88, 2.20, 127.24, 0.09, 1.14, 0.62, 0); // bar R0B0
    addBox(M.steel, 149.88, 2.20, 127.24, 0.09, 1.14, 0.62, 0); // bar R0B1
    addBox(M.steel, 149.88, 2.20, 127.24, 0.09, 1.14, 0.62, 0); // bar R0B2
    addBox(M.steel, 149.88, 2.20, 127.24, 0.09, 1.14, 0.62, 0); // bar R0B3
    addBox(M.steel, 149.88, 2.20, 127.24, 0.09, 1.14, 0.62, 0); // bar R0B4
    addBox(M.steel, 149.88, 2.20, 127.24, 0.09, 1.14, 0.62, 0); // bar R0B5
    addBox(M.winPink, 149.88, 3.90, 127.24, 6.60, 1.10, 0.60, 0);
    addBox(M.steel, 149.88, 4.56, 127.24, 6.80, 0.16, 0.64, 0);
    addBox(M.steel, 149.88, 3.90, 127.24, 0.09, 1.14, 0.62, 0); // bar R1B0
    addBox(M.steel, 149.88, 3.90, 127.24, 0.09, 1.14, 0.62, 0); // bar R1B1
    addBox(M.steel, 149.88, 3.90, 127.24, 0.09, 1.14, 0.62, 0); // bar R1B2
    addBox(M.steel, 149.88, 3.90, 127.24, 0.09, 1.14, 0.62, 0); // bar R1B3
    addBox(M.steel, 149.88, 3.90, 127.24, 0.09, 1.14, 0.62, 0); // bar R1B4
    addBox(M.steel, 149.88, 3.90, 127.24, 0.09, 1.14, 0.62, 0); // bar R1B5
    addBox(M.steel, 149.88, 5.45, 127.24, 7.20, 0.20, 0.68, 0);
    if (DETAIL >= 2) {
    addBox(M.steel, 149.88, 0.70, 127.24, 7.20, 0.18, 0.68, 0);
    addBox(M.winGold, 149.88, 4.55, 127.24, 6.60, 0.12, 0.14, 0);
    addSphere(M.lampGlow, 149.88, 1.55, 127.24, 0.08, 0.08, 0.08); // sill light L0
    addSphere(M.lampGlow, 149.88, 1.55, 127.24, 0.08, 0.08, 0.08); // sill light L1
    addSphere(M.lampGlow, 149.88, 1.55, 127.24, 0.08, 0.08, 0.08); // sill light L2
    addSphere(M.lampGlow, 149.88, 1.55, 127.24, 0.08, 0.08, 0.08); // sill light L3
    }
  }
  if (!skip(185.19, 124.80)) { // winpack P2 V2 S50
    placed++;
    const pal50 = districtPalette(185.19, 124.80);
    void pal50;
    addBox(M.capitolPlaza, 185.19, 3.10, 124.80, 6.00, 4.80, 0.55, 0, true);
    addBox(M.glassDark, 185.19, 2.90, 124.80, 1.40, 2.60, 1.10, 0);
    addBox(M.marble, 185.19, 4.32, 124.80, 1.60, 0.16, 1.25, 0);
    addBox(M.marble, 185.19, 1.48, 124.80, 1.60, 0.16, 1.25, 0);
    addBox(M.steel, 185.19, 2.90, 124.80, 0.10, 2.60, 1.12, 0);
    addBox(M.winPink, 185.19, 2.90, 124.80, 1.40, 2.60, 1.10, 0);
    addBox(M.marble, 185.19, 4.32, 124.80, 1.60, 0.16, 1.25, 0);
    addBox(M.marble, 185.19, 1.48, 124.80, 1.60, 0.16, 1.25, 0);
    addBox(M.steel, 185.19, 2.90, 124.80, 0.10, 2.60, 1.12, 0);
    addBox(M.glassDark, 185.19, 2.90, 124.80, 1.40, 2.60, 1.10, 0);
    addBox(M.marble, 185.19, 4.32, 124.80, 1.60, 0.16, 1.25, 0);
    addBox(M.marble, 185.19, 1.48, 124.80, 1.60, 0.16, 1.25, 0);
    addBox(M.steel, 185.19, 2.90, 124.80, 0.10, 2.60, 1.12, 0);
    addBox(M.marble, 185.19, 5.70, 124.80, 6.30, 0.24, 0.72, 0);
    addBox(M.marbleDark, 185.19, 5.94, 124.80, 6.45, 0.12, 0.78, 0);
    if (DETAIL >= 2) {
    addBox(M.winPink, 185.19, 2.90, 124.80, 1.44, 0.10, 0.14, 0); // transom T0
    addBox(M.winPink, 185.19, 2.90, 124.80, 1.44, 0.10, 0.14, 0); // transom T1
    addBox(M.winPink, 185.19, 2.90, 124.80, 1.44, 0.10, 0.14, 0); // transom T2
    addCyl(M.marble, 185.19, 6.15, 124.80, 0.30, 0.50);
    }
  }
  if (!skip(218.32, 127.13)) { // winpack P3 V3 S51
    placed++;
    const pal51 = districtPalette(218.32, 127.13);
    void pal51;
    addBox(M.glassDark, 218.32, 3.40, 127.13, 3.20, 5.20, 3.20, 0, true);
    addBox(M.winCyan, 218.32, 1.30, 127.13, 3.30, 0.55, 0.14, 0);
    addBox(M.glassDark, 218.32, 1.30, 127.13, 0.14, 0.55, 3.30, 0);
    addBox(M.steel, 218.32, 1.30, 127.13, 3.34, 0.12, 0.18, 0);
    addBox(M.glassDark, 218.32, 2.10, 127.13, 3.30, 0.55, 0.14, 0);
    addBox(M.winCyan, 218.32, 2.10, 127.13, 0.14, 0.55, 3.30, 0);
    addBox(M.steel, 218.32, 2.10, 127.13, 3.34, 0.12, 0.18, 0);
    addBox(M.winCyan, 218.32, 2.90, 127.13, 3.30, 0.55, 0.14, 0);
    addBox(M.glassDark, 218.32, 2.90, 127.13, 0.14, 0.55, 3.30, 0);
    addBox(M.steel, 218.32, 2.90, 127.13, 3.34, 0.12, 0.18, 0);
    addBox(M.glassDark, 218.32, 3.70, 127.13, 3.30, 0.55, 0.14, 0);
    addBox(M.winCyan, 218.32, 3.70, 127.13, 0.14, 0.55, 3.30, 0);
    addBox(M.steel, 218.32, 3.70, 127.13, 3.34, 0.12, 0.18, 0);
    addBox(M.winCyan, 218.32, 4.50, 127.13, 3.30, 0.55, 0.14, 0);
    addBox(M.glassDark, 218.32, 4.50, 127.13, 0.14, 0.55, 3.30, 0);
    addBox(M.steel, 218.32, 4.50, 127.13, 3.34, 0.12, 0.18, 0);
    addBox(M.glassDark, 218.32, 5.30, 127.13, 3.30, 0.55, 0.14, 0);
    addBox(M.winCyan, 218.32, 5.30, 127.13, 0.14, 0.55, 3.30, 0);
    addBox(M.steel, 218.32, 5.30, 127.13, 3.34, 0.12, 0.18, 0);
    addBox(M.armorDeck, 218.32, 3.40, 127.13, 0.16, 5.30, 0.50, 0); // fin F0
    addBox(M.armorDeck, 218.32, 3.40, 127.13, 0.16, 5.30, 0.50, 90); // fin F1
    addBox(M.armorDeck, 218.32, 3.40, 127.13, 0.16, 5.30, 0.50, 180); // fin F2
    addBox(M.armorDeck, 218.32, 3.40, 127.13, 0.16, 5.30, 0.50, 270); // fin F3
    addBox(M.armorDeck, 218.32, 6.15, 127.13, 3.50, 0.22, 3.50, 0);
    if (DETAIL >= 2) {
    addBox(M.steel, 218.32, 0.55, 127.13, 3.50, 0.20, 3.50, 0);
    trackGlow(addBox(M.lampGlow, 218.32, 2.10, 127.13, 3.34, 0.08, 0.10, 0));
    trackGlow(addBox(M.lampGlow, 218.32, 3.50, 127.13, 3.34, 0.08, 0.10, 0));
    trackGlow(addBox(M.lampGlow, 218.32, 4.90, 127.13, 3.34, 0.08, 0.10, 0));
    }
  }
  if (!skip(250.00, 126.26)) { // winpack P4 V4 S52
    placed++;
    const pal52 = districtPalette(250.00, 126.26);
    void pal52;
    addBox(M.blastPad, 250.00, 3.30, 126.26, 7.40, 4.20, 0.55, 0, true);
    addBox(M.winCyan, 250.00, 3.10, 126.26, 1.50, 2.40, 0.60, 0);
    addBox(M.steel, 250.00, 3.10, 126.26, 1.54, 0.12, 0.62, 0);
    addBox(M.steel, 250.00, 3.10, 126.26, 0.12, 2.44, 0.62, 0);
    addBox(M.blossomGround, 250.00, 1.78, 126.26, 1.70, 0.16, 0.66, 0);
    addBox(M.winCyan, 250.00, 3.50, 126.26, 1.50, 2.40, 0.60, 0);
    addBox(M.steel, 250.00, 3.50, 126.26, 1.54, 0.12, 0.62, 0);
    addBox(M.steel, 250.00, 3.50, 126.26, 0.12, 2.44, 0.62, 0);
    addBox(M.blossomGround, 250.00, 2.18, 126.26, 1.70, 0.16, 0.66, 0);
    addBox(M.winCyan, 250.00, 3.10, 126.26, 1.50, 2.40, 0.60, 0);
    addBox(M.steel, 250.00, 3.10, 126.26, 1.54, 0.12, 0.62, 0);
    addBox(M.steel, 250.00, 3.10, 126.26, 0.12, 2.44, 0.62, 0);
    addBox(M.blossomGround, 250.00, 1.78, 126.26, 1.70, 0.16, 0.66, 0);
    addBox(M.winCyan, 250.00, 3.50, 126.26, 1.50, 2.40, 0.60, 0);
    addBox(M.steel, 250.00, 3.50, 126.26, 1.54, 0.12, 0.62, 0);
    addBox(M.steel, 250.00, 3.50, 126.26, 0.12, 2.44, 0.62, 0);
    addBox(M.blossomGround, 250.00, 2.18, 126.26, 1.70, 0.16, 0.66, 0);
    addBox(M.steel, 250.00, 5.55, 126.26, 7.60, 0.18, 0.68, 0);
    if (DETAIL >= 2) {
    addCyl(M.steel, 250.00, 1.60, 126.26, 0.12, 1.20); // guard G0
    addCyl(M.steel, 250.00, 1.60, 126.26, 0.12, 1.20); // guard G1
    addCyl(M.steel, 250.00, 1.60, 126.26, 0.12, 1.20); // guard G2
    addCyl(M.steel, 250.00, 1.60, 126.26, 0.12, 1.20); // guard G3
    addBox(M.winGold, 250.00, 5.10, 126.26, 7.40, 0.10, 0.14, 0);
    }
  }
  if (!skip(275.10, 124.45)) { // winpack P5 V5 S53
    placed++;
    const pal53 = districtPalette(275.10, 124.45);
    void pal53;
    addBox(M.cobble, 275.10, 3.00, 124.45, 6.60, 4.40, 0.55, 180, true);
    addBox(M.winGold, 275.10, 2.70, 124.45, 1.10, 2.00, 0.60, 180);
    addCyl(M.steel, 275.10, 3.95, 124.45, 1.30, 0.22);
    addBox(M.steel, 275.10, 4.35, 124.45, 0.24, 0.40, 0.64, 180); // keystone K0
    addBox(M.steel, 275.10, 1.55, 124.45, 1.30, 0.10, 0.64, 180);
    addBox(M.winPink, 275.10, 2.70, 124.45, 1.10, 2.00, 0.60, 180);
    addCyl(M.steel, 275.10, 3.95, 124.45, 1.30, 0.22);
    addBox(M.steel, 275.10, 4.35, 124.45, 0.24, 0.40, 0.64, 180); // keystone K1
    addBox(M.steel, 275.10, 1.55, 124.45, 1.30, 0.10, 0.64, 180);
    addBox(M.winGold, 275.10, 2.70, 124.45, 1.10, 2.00, 0.60, 180);
    addCyl(M.steel, 275.10, 3.95, 124.45, 1.30, 0.22);
    addBox(M.steel, 275.10, 4.35, 124.45, 0.24, 0.40, 0.64, 180); // keystone K2
    addBox(M.steel, 275.10, 1.55, 124.45, 1.30, 0.10, 0.64, 180);
    addBox(M.winPink, 275.10, 2.70, 124.45, 1.10, 2.00, 0.60, 180);
    addCyl(M.steel, 275.10, 3.95, 124.45, 1.30, 0.22);
    addBox(M.steel, 275.10, 4.35, 124.45, 0.24, 0.40, 0.64, 180); // keystone K3
    addBox(M.steel, 275.10, 1.55, 124.45, 1.30, 0.10, 0.64, 180);
    addBox(M.steel, 275.10, 5.35, 124.45, 6.90, 0.22, 0.70, 180);
    if (DETAIL >= 2) {
    addBox(M.steel, 275.10, 1.15, 124.45, 1.30, 0.50, 0.30, 180); // balconette N0
    addSphere(M.lampGlow, 275.10, 4.60, 124.45, 0.08, 0.08, 0.08); // arch lamp P0
    addBox(M.steel, 275.10, 1.15, 124.45, 1.30, 0.50, 0.30, 180); // balconette N1
    addSphere(M.lampGlow, 275.10, 4.60, 124.45, 0.08, 0.08, 0.08); // arch lamp P1
    addBox(M.steel, 275.10, 1.15, 124.45, 1.30, 0.50, 0.30, 180); // balconette N2
    addSphere(M.lampGlow, 275.10, 4.60, 124.45, 0.08, 0.08, 0.08); // arch lamp P2
    addBox(M.steel, 275.10, 1.15, 124.45, 1.30, 0.50, 0.30, 180); // balconette N3
    addSphere(M.lampGlow, 275.10, 4.60, 124.45, 0.08, 0.08, 0.08); // arch lamp P3
    addBox(M.marbleDark, 275.10, 5.60, 124.45, 7.00, 0.12, 0.76, 180);
    }
  }
  if (!skip(309.26, 127.53)) { // winpack P0 V0 S54
    placed++;
    const pal54 = districtPalette(309.26, 127.53);
    void pal54;
    addBox(M.brickNeo, 309.26, 3.20, 127.53, 6.40, 5.00, 0.55, 0, true);
    addBox(M.winGold, 309.26, 2.40, 127.53, 0.85, 1.20, 0.60, 0);
    addBox(M.steel, 309.26, 3.12, 127.53, 1.05, 0.14, 0.62, 0);
    addBox(M.steel, 309.26, 1.68, 127.53, 1.05, 0.14, 0.62, 0);
    addBox(M.winCyan, 309.26, 4.00, 127.53, 0.85, 1.20, 0.60, 0);
    addBox(M.steel, 309.26, 4.72, 127.53, 1.05, 0.14, 0.62, 0);
    addBox(M.steel, 309.26, 3.28, 127.53, 1.05, 0.14, 0.62, 0);
    addBox(M.winGold, 309.26, 2.40, 127.53, 0.85, 1.20, 0.60, 0);
    addBox(M.steel, 309.26, 3.12, 127.53, 1.05, 0.14, 0.62, 0);
    addBox(M.steel, 309.26, 1.68, 127.53, 1.05, 0.14, 0.62, 0);
    addBox(M.winCyan, 309.26, 4.00, 127.53, 0.85, 1.20, 0.60, 0);
    addBox(M.steel, 309.26, 4.72, 127.53, 1.05, 0.14, 0.62, 0);
    addBox(M.steel, 309.26, 3.28, 127.53, 1.05, 0.14, 0.62, 0);
    addBox(M.winGold, 309.26, 2.40, 127.53, 0.85, 1.20, 0.60, 0);
    addBox(M.steel, 309.26, 3.12, 127.53, 1.05, 0.14, 0.62, 0);
    addBox(M.steel, 309.26, 1.68, 127.53, 1.05, 0.14, 0.62, 0);
    addBox(M.steel, 309.26, 5.90, 127.53, 6.70, 0.22, 0.70, 0);
    if (DETAIL >= 2) {
    addBox(M.steel, 309.26, 2.40, 127.53, 0.10, 2.40, 0.58, 0); // mullion M0
    addBox(M.steel, 309.26, 2.40, 127.53, 0.10, 2.40, 0.58, 0); // mullion M1
    addBox(M.steel, 309.26, 2.40, 127.53, 0.10, 2.40, 0.58, 0); // mullion M2
    addBox(M.steel, 309.26, 2.40, 127.53, 0.10, 2.40, 0.58, 0); // mullion M3
    addBox(M.steel, 309.26, 2.40, 127.53, 0.10, 2.40, 0.58, 0); // mullion M4
    addBox(M.winCyan, 309.26, 4.70, 127.53, 6.50, 0.10, 0.12, 0);
    }
  }
  if (!skip(352.34, 127.78)) { // winpack P1 V1 S55
    placed++;
    const pal55 = districtPalette(352.34, 127.78);
    void pal55;
    addBox(M.concrete, 352.34, 3.00, 127.78, 7.00, 4.60, 0.55, 180, true);
    addBox(M.winGold, 352.34, 2.20, 127.78, 6.60, 1.10, 0.60, 180);
    addBox(M.steel, 352.34, 2.86, 127.78, 6.80, 0.16, 0.64, 180);
    addBox(M.steel, 352.34, 2.20, 127.78, 0.09, 1.14, 0.62, 180); // bar R0B0
    addBox(M.steel, 352.34, 2.20, 127.78, 0.09, 1.14, 0.62, 180); // bar R0B1
    addBox(M.steel, 352.34, 2.20, 127.78, 0.09, 1.14, 0.62, 180); // bar R0B2
    addBox(M.steel, 352.34, 2.20, 127.78, 0.09, 1.14, 0.62, 180); // bar R0B3
    addBox(M.steel, 352.34, 2.20, 127.78, 0.09, 1.14, 0.62, 180); // bar R0B4
    addBox(M.steel, 352.34, 2.20, 127.78, 0.09, 1.14, 0.62, 180); // bar R0B5
    addBox(M.winPink, 352.34, 3.90, 127.78, 6.60, 1.10, 0.60, 180);
    addBox(M.steel, 352.34, 4.56, 127.78, 6.80, 0.16, 0.64, 180);
    addBox(M.steel, 352.34, 3.90, 127.78, 0.09, 1.14, 0.62, 180); // bar R1B0
    addBox(M.steel, 352.34, 3.90, 127.78, 0.09, 1.14, 0.62, 180); // bar R1B1
    addBox(M.steel, 352.34, 3.90, 127.78, 0.09, 1.14, 0.62, 180); // bar R1B2
    addBox(M.steel, 352.34, 3.90, 127.78, 0.09, 1.14, 0.62, 180); // bar R1B3
    addBox(M.steel, 352.34, 3.90, 127.78, 0.09, 1.14, 0.62, 180); // bar R1B4
    addBox(M.steel, 352.34, 3.90, 127.78, 0.09, 1.14, 0.62, 180); // bar R1B5
    addBox(M.steel, 352.34, 5.45, 127.78, 7.20, 0.20, 0.68, 180);
    if (DETAIL >= 2) {
    addBox(M.steel, 352.34, 0.70, 127.78, 7.20, 0.18, 0.68, 180);
    addBox(M.winGold, 352.34, 4.55, 127.78, 6.60, 0.12, 0.14, 180);
    addSphere(M.lampGlow, 352.34, 1.55, 127.78, 0.08, 0.08, 0.08); // sill light L0
    addSphere(M.lampGlow, 352.34, 1.55, 127.78, 0.08, 0.08, 0.08); // sill light L1
    addSphere(M.lampGlow, 352.34, 1.55, 127.78, 0.08, 0.08, 0.08); // sill light L2
    addSphere(M.lampGlow, 352.34, 1.55, 127.78, 0.08, 0.08, 0.08); // sill light L3
    }
  }
  if (!skip(375.55, 131.55)) { // winpack P2 V2 S56
    placed++;
    const pal56 = districtPalette(375.55, 131.55);
    void pal56;
    addBox(M.capitolPlaza, 375.55, 3.10, 131.55, 6.00, 4.80, 0.55, 270, true);
    addBox(M.glassDark, 375.55, 2.90, 131.55, 1.40, 2.60, 1.10, 270);
    addBox(M.marble, 375.55, 4.32, 131.55, 1.60, 0.16, 1.25, 270);
    addBox(M.marble, 375.55, 1.48, 131.55, 1.60, 0.16, 1.25, 270);
    addBox(M.steel, 375.55, 2.90, 131.55, 0.10, 2.60, 1.12, 270);
    addBox(M.winPink, 375.55, 2.90, 131.55, 1.40, 2.60, 1.10, 270);
    addBox(M.marble, 375.55, 4.32, 131.55, 1.60, 0.16, 1.25, 270);
    addBox(M.marble, 375.55, 1.48, 131.55, 1.60, 0.16, 1.25, 270);
    addBox(M.steel, 375.55, 2.90, 131.55, 0.10, 2.60, 1.12, 270);
    addBox(M.glassDark, 375.55, 2.90, 131.55, 1.40, 2.60, 1.10, 270);
    addBox(M.marble, 375.55, 4.32, 131.55, 1.60, 0.16, 1.25, 270);
    addBox(M.marble, 375.55, 1.48, 131.55, 1.60, 0.16, 1.25, 270);
    addBox(M.steel, 375.55, 2.90, 131.55, 0.10, 2.60, 1.12, 270);
    addBox(M.marble, 375.55, 5.70, 131.55, 6.30, 0.24, 0.72, 270);
    addBox(M.marbleDark, 375.55, 5.94, 131.55, 6.45, 0.12, 0.78, 270);
    if (DETAIL >= 2) {
    addBox(M.winPink, 375.55, 2.90, 131.55, 1.44, 0.10, 0.14, 270); // transom T0
    addBox(M.winPink, 375.55, 2.90, 131.55, 1.44, 0.10, 0.14, 270); // transom T1
    addBox(M.winPink, 375.55, 2.90, 131.55, 1.44, 0.10, 0.14, 270); // transom T2
    addCyl(M.marble, 375.55, 6.15, 131.55, 0.30, 0.50);
    }
  }
  if (!skip(417.26, 131.87)) { // winpack P3 V3 S57
    placed++;
    const pal57 = districtPalette(417.26, 131.87);
    void pal57;
    addBox(M.glassDark, 417.26, 3.40, 131.87, 3.20, 5.20, 3.20, 270, true);
    addBox(M.winCyan, 417.26, 1.30, 131.87, 3.30, 0.55, 0.14, 270);
    addBox(M.glassDark, 417.26, 1.30, 131.87, 0.14, 0.55, 3.30, 270);
    addBox(M.steel, 417.26, 1.30, 131.87, 3.34, 0.12, 0.18, 270);
    addBox(M.glassDark, 417.26, 2.10, 131.87, 3.30, 0.55, 0.14, 270);
    addBox(M.winCyan, 417.26, 2.10, 131.87, 0.14, 0.55, 3.30, 270);
    addBox(M.steel, 417.26, 2.10, 131.87, 3.34, 0.12, 0.18, 270);
    addBox(M.winCyan, 417.26, 2.90, 131.87, 3.30, 0.55, 0.14, 270);
    addBox(M.glassDark, 417.26, 2.90, 131.87, 0.14, 0.55, 3.30, 270);
    addBox(M.steel, 417.26, 2.90, 131.87, 3.34, 0.12, 0.18, 270);
    addBox(M.glassDark, 417.26, 3.70, 131.87, 3.30, 0.55, 0.14, 270);
    addBox(M.winCyan, 417.26, 3.70, 131.87, 0.14, 0.55, 3.30, 270);
    addBox(M.steel, 417.26, 3.70, 131.87, 3.34, 0.12, 0.18, 270);
    addBox(M.winCyan, 417.26, 4.50, 131.87, 3.30, 0.55, 0.14, 270);
    addBox(M.glassDark, 417.26, 4.50, 131.87, 0.14, 0.55, 3.30, 270);
    addBox(M.steel, 417.26, 4.50, 131.87, 3.34, 0.12, 0.18, 270);
    addBox(M.glassDark, 417.26, 5.30, 131.87, 3.30, 0.55, 0.14, 270);
    addBox(M.winCyan, 417.26, 5.30, 131.87, 0.14, 0.55, 3.30, 270);
    addBox(M.steel, 417.26, 5.30, 131.87, 3.34, 0.12, 0.18, 270);
    addBox(M.armorDeck, 417.26, 3.40, 131.87, 0.16, 5.30, 0.50, 0); // fin F0
    addBox(M.armorDeck, 417.26, 3.40, 131.87, 0.16, 5.30, 0.50, 90); // fin F1
    addBox(M.armorDeck, 417.26, 3.40, 131.87, 0.16, 5.30, 0.50, 180); // fin F2
    addBox(M.armorDeck, 417.26, 3.40, 131.87, 0.16, 5.30, 0.50, 270); // fin F3
    addBox(M.armorDeck, 417.26, 6.15, 131.87, 3.50, 0.22, 3.50, 270);
    if (DETAIL >= 2) {
    addBox(M.steel, 417.26, 0.55, 131.87, 3.50, 0.20, 3.50, 270);
    trackGlow(addBox(M.lampGlow, 417.26, 2.10, 131.87, 3.34, 0.08, 0.10, 270));
    trackGlow(addBox(M.lampGlow, 417.26, 3.50, 131.87, 3.34, 0.08, 0.10, 270));
    trackGlow(addBox(M.lampGlow, 417.26, 4.90, 131.87, 3.34, 0.08, 0.10, 270));
    }
  }
  if (!skip(443.23, 124.78)) { // winpack P4 V4 S58
    placed++;
    const pal58 = districtPalette(443.23, 124.78);
    void pal58;
    addBox(M.blastPad, 443.23, 3.30, 124.78, 7.40, 4.20, 0.55, 180, true);
    addBox(M.winCyan, 443.23, 3.10, 124.78, 1.50, 2.40, 0.60, 180);
    addBox(M.steel, 443.23, 3.10, 124.78, 1.54, 0.12, 0.62, 180);
    addBox(M.steel, 443.23, 3.10, 124.78, 0.12, 2.44, 0.62, 180);
    addBox(M.blossomGround, 443.23, 1.78, 124.78, 1.70, 0.16, 0.66, 180);
    addBox(M.winCyan, 443.23, 3.50, 124.78, 1.50, 2.40, 0.60, 180);
    addBox(M.steel, 443.23, 3.50, 124.78, 1.54, 0.12, 0.62, 180);
    addBox(M.steel, 443.23, 3.50, 124.78, 0.12, 2.44, 0.62, 180);
    addBox(M.blossomGround, 443.23, 2.18, 124.78, 1.70, 0.16, 0.66, 180);
    addBox(M.winCyan, 443.23, 3.10, 124.78, 1.50, 2.40, 0.60, 180);
    addBox(M.steel, 443.23, 3.10, 124.78, 1.54, 0.12, 0.62, 180);
    addBox(M.steel, 443.23, 3.10, 124.78, 0.12, 2.44, 0.62, 180);
    addBox(M.blossomGround, 443.23, 1.78, 124.78, 1.70, 0.16, 0.66, 180);
    addBox(M.winCyan, 443.23, 3.50, 124.78, 1.50, 2.40, 0.60, 180);
    addBox(M.steel, 443.23, 3.50, 124.78, 1.54, 0.12, 0.62, 180);
    addBox(M.steel, 443.23, 3.50, 124.78, 0.12, 2.44, 0.62, 180);
    addBox(M.blossomGround, 443.23, 2.18, 124.78, 1.70, 0.16, 0.66, 180);
    addBox(M.steel, 443.23, 5.55, 124.78, 7.60, 0.18, 0.68, 180);
    if (DETAIL >= 2) {
    addCyl(M.steel, 443.23, 1.60, 124.78, 0.12, 1.20); // guard G0
    addCyl(M.steel, 443.23, 1.60, 124.78, 0.12, 1.20); // guard G1
    addCyl(M.steel, 443.23, 1.60, 124.78, 0.12, 1.20); // guard G2
    addCyl(M.steel, 443.23, 1.60, 124.78, 0.12, 1.20); // guard G3
    addBox(M.winGold, 443.23, 5.10, 124.78, 7.40, 0.10, 0.14, 180);
    }
  }
  if (!skip(475.16, 126.32)) { // winpack P5 V5 S59
    placed++;
    const pal59 = districtPalette(475.16, 126.32);
    void pal59;
    addBox(M.cobble, 475.16, 3.00, 126.32, 6.60, 4.40, 0.55, 270, true);
    addBox(M.winGold, 475.16, 2.70, 126.32, 1.10, 2.00, 0.60, 270);
    addCyl(M.steel, 475.16, 3.95, 126.32, 1.30, 0.22);
    addBox(M.steel, 475.16, 4.35, 126.32, 0.24, 0.40, 0.64, 270); // keystone K0
    addBox(M.steel, 475.16, 1.55, 126.32, 1.30, 0.10, 0.64, 270);
    addBox(M.winPink, 475.16, 2.70, 126.32, 1.10, 2.00, 0.60, 270);
    addCyl(M.steel, 475.16, 3.95, 126.32, 1.30, 0.22);
    addBox(M.steel, 475.16, 4.35, 126.32, 0.24, 0.40, 0.64, 270); // keystone K1
    addBox(M.steel, 475.16, 1.55, 126.32, 1.30, 0.10, 0.64, 270);
    addBox(M.winGold, 475.16, 2.70, 126.32, 1.10, 2.00, 0.60, 270);
    addCyl(M.steel, 475.16, 3.95, 126.32, 1.30, 0.22);
    addBox(M.steel, 475.16, 4.35, 126.32, 0.24, 0.40, 0.64, 270); // keystone K2
    addBox(M.steel, 475.16, 1.55, 126.32, 1.30, 0.10, 0.64, 270);
    addBox(M.winPink, 475.16, 2.70, 126.32, 1.10, 2.00, 0.60, 270);
    addCyl(M.steel, 475.16, 3.95, 126.32, 1.30, 0.22);
    addBox(M.steel, 475.16, 4.35, 126.32, 0.24, 0.40, 0.64, 270); // keystone K3
    addBox(M.steel, 475.16, 1.55, 126.32, 1.30, 0.10, 0.64, 270);
    addBox(M.steel, 475.16, 5.35, 126.32, 6.90, 0.22, 0.70, 270);
    if (DETAIL >= 2) {
    addBox(M.steel, 475.16, 1.15, 126.32, 1.30, 0.50, 0.30, 270); // balconette N0
    addSphere(M.lampGlow, 475.16, 4.60, 126.32, 0.08, 0.08, 0.08); // arch lamp P0
    addBox(M.steel, 475.16, 1.15, 126.32, 1.30, 0.50, 0.30, 270); // balconette N1
    addSphere(M.lampGlow, 475.16, 4.60, 126.32, 0.08, 0.08, 0.08); // arch lamp P1
    addBox(M.steel, 475.16, 1.15, 126.32, 1.30, 0.50, 0.30, 270); // balconette N2
    addSphere(M.lampGlow, 475.16, 4.60, 126.32, 0.08, 0.08, 0.08); // arch lamp P2
    addBox(M.steel, 475.16, 1.15, 126.32, 1.30, 0.50, 0.30, 270); // balconette N3
    addSphere(M.lampGlow, 475.16, 4.60, 126.32, 0.08, 0.08, 0.08); // arch lamp P3
    addBox(M.marbleDark, 475.16, 5.60, 126.32, 7.00, 0.12, 0.76, 270);
    }
  }
  // ---------- MODULE 3: antenna farms ----------
  if (!skip(-515.55, 197.63)) { // antenna V0 S60
    placed++;
    addBox(M.concrete, -515.55, 0.25, 197.63, 5.20, 0.50, 5.20, 180, true);
    addBox(M.asphalt, -515.55, 0.55, 197.63, 4.60, 0.10, 4.60, 180);
    addCyl(M.steel, -515.55, 2.20, 197.63, 0.12, 3.20); // whip W0
    addSphere(M.neonGold, -515.55, 3.80, 197.63, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -515.55, 0.70, 197.63, 0.40, 0.30); // base B0
    addCyl(M.steel, -515.55, 2.75, 197.63, 0.12, 4.30); // whip W1
    addSphere(M.neonGold, -515.55, 4.90, 197.63, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -515.55, 0.70, 197.63, 0.40, 0.30); // base B1
    addCyl(M.steel, -515.55, 3.30, 197.63, 0.12, 5.40); // whip W2
    addSphere(M.neonGold, -515.55, 6.00, 197.63, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -515.55, 0.70, 197.63, 0.40, 0.30); // base B2
    addCyl(M.steel, -515.55, 2.20, 197.63, 0.12, 3.20); // whip W3
    addSphere(M.neonGold, -515.55, 3.80, 197.63, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -515.55, 0.70, 197.63, 0.40, 0.30); // base B3
    addCyl(M.steel, -515.55, 2.75, 197.63, 0.12, 4.30); // whip W4
    addSphere(M.neonGold, -515.55, 4.90, 197.63, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -515.55, 0.70, 197.63, 0.40, 0.30); // base B4
    addCyl(M.steel, -515.55, 3.30, 197.63, 0.12, 5.40); // whip W5
    addSphere(M.neonGold, -515.55, 6.00, 197.63, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -515.55, 0.70, 197.63, 0.40, 0.30); // base B5
    addCyl(M.steel, -515.55, 2.20, 197.63, 0.12, 3.20); // whip W6
    addSphere(M.neonGold, -515.55, 3.80, 197.63, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -515.55, 0.70, 197.63, 0.40, 0.30); // base B6
    addCyl(M.steel, -515.55, 2.75, 197.63, 0.12, 4.30); // whip W7
    addSphere(M.neonGold, -515.55, 4.90, 197.63, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -515.55, 0.70, 197.63, 0.40, 0.30); // base B7
    addBox(M.steel, -515.55, 1.10, 197.63, 4.20, 0.08, 0.08, 180);
    if (DETAIL >= 2) {
    addBox(M.steel, -515.55, 2.20, 197.63, 0.05, 3.40, 0.05, 0); // guy G0
    addBox(M.steel, -515.55, 2.20, 197.63, 0.05, 3.40, 0.05, 90); // guy G1
    addBox(M.steel, -515.55, 2.20, 197.63, 0.05, 3.40, 0.05, 180); // guy G2
    addBox(M.steel, -515.55, 2.20, 197.63, 0.05, 3.40, 0.05, 270); // guy G3
    addSphere(M.lampGlow, -515.55, 4.90, 197.63, 0.12, 0.12, 0.12);
    addBox(M.signalHousing, -515.55, 0.95, 197.63, 1.20, 0.50, 0.80, 180);
    }
  }
  if (!skip(-479.05, 192.13)) { // antenna V1 S61
    placed++;
    addBox(M.concrete, -479.05, 0.25, 192.13, 5.20, 0.50, 5.20, 90, true);
    addBox(M.asphalt, -479.05, 0.55, 192.13, 4.60, 0.10, 4.60, 90);
    addCyl(M.concrete, -479.05, 1.10, 192.13, 0.70, 1.20); // pedestal P0
    addCyl(M.steel, -479.05, 2.30, 192.13, 1.90, 0.18); // dish D0 tilt 15
    addCyl(M.steel, -479.05, 2.75, 192.13, 0.08, 0.90); // feed F0
    addSphere(M.neonPink, -479.05, 3.25, 192.13, 0.10, 0.10, 0.10);
    addCyl(M.concrete, -479.05, 1.10, 192.13, 0.70, 1.20); // pedestal P1
    addCyl(M.steel, -479.05, 2.30, 192.13, 1.90, 0.18); // dish D1 tilt 30
    addCyl(M.steel, -479.05, 2.75, 192.13, 0.08, 0.90); // feed F1
    addSphere(M.neonPink, -479.05, 3.25, 192.13, 0.10, 0.10, 0.10);
    addCyl(M.concrete, -479.05, 1.10, 192.13, 0.70, 1.20); // pedestal P2
    addCyl(M.steel, -479.05, 2.30, 192.13, 1.90, 0.18); // dish D2 tilt 45
    addCyl(M.steel, -479.05, 2.75, 192.13, 0.08, 0.90); // feed F2
    addSphere(M.neonPink, -479.05, 3.25, 192.13, 0.10, 0.10, 0.10);
    addCyl(M.concrete, -479.05, 1.10, 192.13, 0.70, 1.20); // pedestal P3
    addCyl(M.steel, -479.05, 2.30, 192.13, 1.90, 0.18); // dish D3 tilt 60
    addCyl(M.steel, -479.05, 2.75, 192.13, 0.08, 0.90); // feed F3
    addSphere(M.neonPink, -479.05, 3.25, 192.13, 0.10, 0.10, 0.10);
    addBox(M.signalHousing, -479.05, 0.90, 192.13, 1.60, 0.60, 1.00, 90, true);
    if (DETAIL >= 2) {
    addBox(M.steel, -479.05, 1.70, 192.13, 0.10, 0.60, 0.10, 0); // strut S0
    addBox(M.steel, -479.05, 1.70, 192.13, 0.10, 0.60, 0.10, 90); // strut S1
    addBox(M.steel, -479.05, 1.70, 192.13, 0.10, 0.60, 0.10, 180); // strut S2
    addBox(M.steel, -479.05, 1.70, 192.13, 0.10, 0.60, 0.10, 270); // strut S3
    addCyl(M.lampGlow, -479.05, 1.30, 192.13, 0.30, 0.12);
    addBox(M.steel, -479.05, 0.62, 192.13, 4.80, 0.08, 4.80, 90);
    }
  }
  if (!skip(-435.48, 192.70)) { // antenna V2 S62
    placed++;
    addBox(M.concrete, -435.48, 0.25, 192.70, 5.20, 0.50, 5.20, 0, true);
    addBox(M.asphalt, -435.48, 0.55, 192.70, 4.60, 0.10, 4.60, 0);
    addBox(M.steel, -435.48, 1.20, 192.70, 1.00, 1.20, 1.00, 0, true);
    addBox(M.steel, -435.48, 2.20, 192.70, 0.72, 1.50, 0.72, 0); // shaft T0
    addBox(M.steel, -435.48, 2.20, 192.70, 1.00, 0.10, 0.10, 0);
    addBox(M.steel, -435.48, 2.20, 192.70, 0.10, 0.10, 1.00, 0);
    addBox(M.steel, -435.48, 3.70, 192.70, 0.72, 1.50, 0.72, 0); // shaft T1
    addBox(M.steel, -435.48, 3.70, 192.70, 1.00, 0.10, 0.10, 0);
    addBox(M.steel, -435.48, 3.70, 192.70, 0.10, 0.10, 1.00, 0);
    addBox(M.steel, -435.48, 5.20, 192.70, 0.72, 1.50, 0.72, 0); // shaft T2
    addBox(M.steel, -435.48, 5.20, 192.70, 1.00, 0.10, 0.10, 0);
    addBox(M.steel, -435.48, 5.20, 192.70, 0.10, 0.10, 1.00, 0);
    addBox(M.steel, -435.48, 6.70, 192.70, 0.72, 1.50, 0.72, 0); // shaft T3
    addBox(M.steel, -435.48, 6.70, 192.70, 1.00, 0.10, 0.10, 0);
    addBox(M.steel, -435.48, 6.70, 192.70, 0.10, 0.10, 1.00, 0);
    addBox(M.steel, -435.48, 8.20, 192.70, 0.72, 1.50, 0.72, 0); // shaft T4
    addBox(M.steel, -435.48, 8.20, 192.70, 1.00, 0.10, 0.10, 0);
    addBox(M.steel, -435.48, 8.20, 192.70, 0.10, 0.10, 1.00, 0);
    addBox(M.steel, -435.48, 9.20, 192.70, 1.60, 0.14, 1.60, 0); // platform
    addCyl(M.steel, -435.48, 10.10, 192.70, 0.10, 1.80); // top whip
    addSphere(M.neonGreen, -435.48, 11.05, 192.70, 0.14, 0.14, 0.14); // beacon
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, -435.48, 2.20, 192.70, 0.07, 0.07, 0.07); // marker K0
    addSphere(M.lampGlow, -435.48, 3.70, 192.70, 0.07, 0.07, 0.07); // marker K1
    addSphere(M.lampGlow, -435.48, 5.20, 192.70, 0.07, 0.07, 0.07); // marker K2
    addSphere(M.lampGlow, -435.48, 6.70, 192.70, 0.07, 0.07, 0.07); // marker K3
    addSphere(M.lampGlow, -435.48, 8.20, 192.70, 0.07, 0.07, 0.07); // marker K4
    addBox(M.signalHousing, -435.48, 9.45, 192.70, 0.70, 0.40, 0.70, 0);
    if (DETAIL >= 3) {
    addBox(M.steel, -435.48, 9.20, 192.70, 1.70, 0.08, 0.08, 0);
    addBox(M.steel, -435.48, 9.20, 192.70, 0.08, 0.08, 1.70, 0);
    }
    }
  }
  if (!skip(-408.68, 195.25)) { // antenna V3 S63
    placed++;
    addBox(M.concrete, -408.68, 0.25, 195.25, 5.20, 0.50, 5.20, 90, true);
    addBox(M.asphalt, -408.68, 0.55, 195.25, 4.60, 0.10, 4.60, 90);
    addCyl(M.steel, -408.68, 1.80, 195.25, 0.14, 2.40); // mast Y0
    addBox(M.steel, -408.68, 2.40, 195.25, 1.60, 0.08, 0.08, 90); // boom Y0
    addBox(M.steel, -408.68, 2.40, 195.25, 0.05, 0.05, 1.20, 90); // element Y0E0
    addBox(M.steel, -408.68, 2.40, 195.25, 0.05, 0.05, 1.05, 90); // element Y0E1
    addBox(M.steel, -408.68, 2.40, 195.25, 0.05, 0.05, 0.90, 90); // element Y0E2
    addBox(M.steel, -408.68, 2.40, 195.25, 0.05, 0.05, 0.75, 90); // element Y0E3
    addSphere(M.neonOrange, -408.68, 2.55, 195.25, 0.08, 0.08, 0.08);
    addCyl(M.steel, -408.68, 2.20, 195.25, 0.14, 3.20); // mast Y1
    addBox(M.steel, -408.68, 3.20, 195.25, 1.60, 0.08, 0.08, 90); // boom Y1
    addBox(M.steel, -408.68, 3.20, 195.25, 0.05, 0.05, 1.20, 90); // element Y1E0
    addBox(M.steel, -408.68, 3.20, 195.25, 0.05, 0.05, 1.05, 90); // element Y1E1
    addBox(M.steel, -408.68, 3.20, 195.25, 0.05, 0.05, 0.90, 90); // element Y1E2
    addBox(M.steel, -408.68, 3.20, 195.25, 0.05, 0.05, 0.75, 90); // element Y1E3
    addSphere(M.neonOrange, -408.68, 3.35, 195.25, 0.08, 0.08, 0.08);
    addCyl(M.steel, -408.68, 1.80, 195.25, 0.14, 2.40); // mast Y2
    addBox(M.steel, -408.68, 2.40, 195.25, 1.60, 0.08, 0.08, 90); // boom Y2
    addBox(M.steel, -408.68, 2.40, 195.25, 0.05, 0.05, 1.20, 90); // element Y2E0
    addBox(M.steel, -408.68, 2.40, 195.25, 0.05, 0.05, 1.05, 90); // element Y2E1
    addBox(M.steel, -408.68, 2.40, 195.25, 0.05, 0.05, 0.90, 90); // element Y2E2
    addBox(M.steel, -408.68, 2.40, 195.25, 0.05, 0.05, 0.75, 90); // element Y2E3
    addSphere(M.neonOrange, -408.68, 2.55, 195.25, 0.08, 0.08, 0.08);
    addCyl(M.steel, -408.68, 2.20, 195.25, 0.14, 3.20); // mast Y3
    addBox(M.steel, -408.68, 3.20, 195.25, 1.60, 0.08, 0.08, 90); // boom Y3
    addBox(M.steel, -408.68, 3.20, 195.25, 0.05, 0.05, 1.20, 90); // element Y3E0
    addBox(M.steel, -408.68, 3.20, 195.25, 0.05, 0.05, 1.05, 90); // element Y3E1
    addBox(M.steel, -408.68, 3.20, 195.25, 0.05, 0.05, 0.90, 90); // element Y3E2
    addBox(M.steel, -408.68, 3.20, 195.25, 0.05, 0.05, 0.75, 90); // element Y3E3
    addSphere(M.neonOrange, -408.68, 3.35, 195.25, 0.08, 0.08, 0.08);
    addCyl(M.steel, -408.68, 1.80, 195.25, 0.14, 2.40); // mast Y4
    addBox(M.steel, -408.68, 2.40, 195.25, 1.60, 0.08, 0.08, 90); // boom Y4
    addBox(M.steel, -408.68, 2.40, 195.25, 0.05, 0.05, 1.20, 90); // element Y4E0
    addBox(M.steel, -408.68, 2.40, 195.25, 0.05, 0.05, 1.05, 90); // element Y4E1
    addBox(M.steel, -408.68, 2.40, 195.25, 0.05, 0.05, 0.90, 90); // element Y4E2
    addBox(M.steel, -408.68, 2.40, 195.25, 0.05, 0.05, 0.75, 90); // element Y4E3
    addSphere(M.neonOrange, -408.68, 2.55, 195.25, 0.08, 0.08, 0.08);
    if (DETAIL >= 2) {
    addBox(M.signalHousing, -408.68, 0.95, 195.25, 2.40, 0.50, 1.00, 90, true);
    addCyl(M.concrete, -408.68, 0.70, 195.25, 0.36, 0.30); // foot Y0
    addCyl(M.concrete, -408.68, 0.70, 195.25, 0.36, 0.30); // foot Y1
    addCyl(M.concrete, -408.68, 0.70, 195.25, 0.36, 0.30); // foot Y2
    addCyl(M.concrete, -408.68, 0.70, 195.25, 0.36, 0.30); // foot Y3
    addCyl(M.concrete, -408.68, 0.70, 195.25, 0.36, 0.30); // foot Y4
    trackGlow(addBox(M.lampGlow, -408.68, 1.35, 195.25, 2.50, 0.10, 0.12, 90));
    }
  }
  if (!skip(-360.04, 194.85)) { // antenna V4 S64
    placed++;
    addBox(M.concrete, -360.04, 0.25, 194.85, 5.20, 0.50, 5.20, 270, true);
    addBox(M.asphalt, -360.04, 0.55, 194.85, 4.60, 0.10, 4.60, 270);
    addBox(M.steel, -360.04, 1.50, 194.85, 0.80, 2.00, 0.80, 270, true); // tower H0
    addCyl(M.marble, -360.04, 2.90, 194.85, 1.40, 1.00); // drum H0
    addBox(M.steel, -360.04, 2.90, 194.85, 1.60, 0.30, 0.30, 90); // horn H0
    addBox(M.steel, -360.04, 2.20, 194.85, 0.16, 1.40, 0.16, 270); // waveguide H0
    addSphere(M.neonPurple, -360.04, 3.55, 194.85, 0.10, 0.10, 0.10);
    addBox(M.steel, -360.04, 1.50, 194.85, 0.80, 2.00, 0.80, 270, true); // tower H1
    addCyl(M.marble, -360.04, 2.90, 194.85, 1.40, 1.00); // drum H1
    addBox(M.steel, -360.04, 2.90, 194.85, 1.60, 0.30, 0.30, 90); // horn H1
    addBox(M.steel, -360.04, 2.20, 194.85, 0.16, 1.40, 0.16, 270); // waveguide H1
    addSphere(M.neonPurple, -360.04, 3.55, 194.85, 0.10, 0.10, 0.10);
    addBox(M.steel, -360.04, 1.50, 194.85, 3.60, 0.12, 0.30, 270); // crossarm
    if (DETAIL >= 2) {
    addBox(M.signalHousing, -360.04, 0.85, 194.85, 0.90, 0.40, 0.60, 270); // cabinet H0
    addBox(M.signalHousing, -360.04, 0.85, 194.85, 0.90, 0.40, 0.60, 270); // cabinet H1
    addCyl(M.lampGlow, -360.04, 3.60, 194.85, 0.24, 0.14);
    if (DETAIL >= 3) {
    addBox(M.steel, -360.04, 0.62, 194.85, 4.40, 0.10, 4.40, 270);
    addSphere(M.neonPurple, -360.04, 0.80, 194.85, 0.07, 0.07, 0.07);
    }
    }
  }
  if (!skip(-330.34, 193.54)) { // antenna V0 S65
    placed++;
    addBox(M.concrete, -330.34, 0.25, 193.54, 5.20, 0.50, 5.20, 270, true);
    addBox(M.asphalt, -330.34, 0.55, 193.54, 4.60, 0.10, 4.60, 270);
    addCyl(M.steel, -330.34, 2.20, 193.54, 0.12, 3.20); // whip W0
    addSphere(M.neonCyan, -330.34, 3.80, 193.54, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -330.34, 0.70, 193.54, 0.40, 0.30); // base B0
    addCyl(M.steel, -330.34, 2.75, 193.54, 0.12, 4.30); // whip W1
    addSphere(M.neonCyan, -330.34, 4.90, 193.54, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -330.34, 0.70, 193.54, 0.40, 0.30); // base B1
    addCyl(M.steel, -330.34, 3.30, 193.54, 0.12, 5.40); // whip W2
    addSphere(M.neonCyan, -330.34, 6.00, 193.54, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -330.34, 0.70, 193.54, 0.40, 0.30); // base B2
    addCyl(M.steel, -330.34, 2.20, 193.54, 0.12, 3.20); // whip W3
    addSphere(M.neonCyan, -330.34, 3.80, 193.54, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -330.34, 0.70, 193.54, 0.40, 0.30); // base B3
    addCyl(M.steel, -330.34, 2.75, 193.54, 0.12, 4.30); // whip W4
    addSphere(M.neonCyan, -330.34, 4.90, 193.54, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -330.34, 0.70, 193.54, 0.40, 0.30); // base B4
    addCyl(M.steel, -330.34, 3.30, 193.54, 0.12, 5.40); // whip W5
    addSphere(M.neonCyan, -330.34, 6.00, 193.54, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -330.34, 0.70, 193.54, 0.40, 0.30); // base B5
    addCyl(M.steel, -330.34, 2.20, 193.54, 0.12, 3.20); // whip W6
    addSphere(M.neonCyan, -330.34, 3.80, 193.54, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -330.34, 0.70, 193.54, 0.40, 0.30); // base B6
    addCyl(M.steel, -330.34, 2.75, 193.54, 0.12, 4.30); // whip W7
    addSphere(M.neonCyan, -330.34, 4.90, 193.54, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -330.34, 0.70, 193.54, 0.40, 0.30); // base B7
    addBox(M.steel, -330.34, 1.10, 193.54, 4.20, 0.08, 0.08, 270);
    if (DETAIL >= 2) {
    addBox(M.steel, -330.34, 2.20, 193.54, 0.05, 3.40, 0.05, 0); // guy G0
    addBox(M.steel, -330.34, 2.20, 193.54, 0.05, 3.40, 0.05, 90); // guy G1
    addBox(M.steel, -330.34, 2.20, 193.54, 0.05, 3.40, 0.05, 180); // guy G2
    addBox(M.steel, -330.34, 2.20, 193.54, 0.05, 3.40, 0.05, 270); // guy G3
    addSphere(M.lampGlow, -330.34, 4.90, 193.54, 0.12, 0.12, 0.12);
    addBox(M.signalHousing, -330.34, 0.95, 193.54, 1.20, 0.50, 0.80, 270);
    }
  }
  if (!skip(-297.36, 196.24)) { // antenna V1 S66
    placed++;
    addBox(M.concrete, -297.36, 0.25, 196.24, 5.20, 0.50, 5.20, 90, true);
    addBox(M.asphalt, -297.36, 0.55, 196.24, 4.60, 0.10, 4.60, 90);
    addCyl(M.concrete, -297.36, 1.10, 196.24, 0.70, 1.20); // pedestal P0
    addCyl(M.steel, -297.36, 2.30, 196.24, 1.90, 0.18); // dish D0 tilt 15
    addCyl(M.steel, -297.36, 2.75, 196.24, 0.08, 0.90); // feed F0
    addSphere(M.neonGold, -297.36, 3.25, 196.24, 0.10, 0.10, 0.10);
    addCyl(M.concrete, -297.36, 1.10, 196.24, 0.70, 1.20); // pedestal P1
    addCyl(M.steel, -297.36, 2.30, 196.24, 1.90, 0.18); // dish D1 tilt 30
    addCyl(M.steel, -297.36, 2.75, 196.24, 0.08, 0.90); // feed F1
    addSphere(M.neonGold, -297.36, 3.25, 196.24, 0.10, 0.10, 0.10);
    addCyl(M.concrete, -297.36, 1.10, 196.24, 0.70, 1.20); // pedestal P2
    addCyl(M.steel, -297.36, 2.30, 196.24, 1.90, 0.18); // dish D2 tilt 45
    addCyl(M.steel, -297.36, 2.75, 196.24, 0.08, 0.90); // feed F2
    addSphere(M.neonGold, -297.36, 3.25, 196.24, 0.10, 0.10, 0.10);
    addCyl(M.concrete, -297.36, 1.10, 196.24, 0.70, 1.20); // pedestal P3
    addCyl(M.steel, -297.36, 2.30, 196.24, 1.90, 0.18); // dish D3 tilt 60
    addCyl(M.steel, -297.36, 2.75, 196.24, 0.08, 0.90); // feed F3
    addSphere(M.neonGold, -297.36, 3.25, 196.24, 0.10, 0.10, 0.10);
    addBox(M.signalHousing, -297.36, 0.90, 196.24, 1.60, 0.60, 1.00, 90, true);
    if (DETAIL >= 2) {
    addBox(M.steel, -297.36, 1.70, 196.24, 0.10, 0.60, 0.10, 0); // strut S0
    addBox(M.steel, -297.36, 1.70, 196.24, 0.10, 0.60, 0.10, 90); // strut S1
    addBox(M.steel, -297.36, 1.70, 196.24, 0.10, 0.60, 0.10, 180); // strut S2
    addBox(M.steel, -297.36, 1.70, 196.24, 0.10, 0.60, 0.10, 270); // strut S3
    addCyl(M.lampGlow, -297.36, 1.30, 196.24, 0.30, 0.12);
    addBox(M.steel, -297.36, 0.62, 196.24, 4.80, 0.08, 4.80, 90);
    }
  }
  if (!skip(-251.27, 199.41)) { // antenna V2 S67
    placed++;
    addBox(M.concrete, -251.27, 0.25, 199.41, 5.20, 0.50, 5.20, 180, true);
    addBox(M.asphalt, -251.27, 0.55, 199.41, 4.60, 0.10, 4.60, 180);
    addBox(M.steel, -251.27, 1.20, 199.41, 1.00, 1.20, 1.00, 180, true);
    addBox(M.steel, -251.27, 2.20, 199.41, 0.72, 1.50, 0.72, 180); // shaft T0
    addBox(M.steel, -251.27, 2.20, 199.41, 1.00, 0.10, 0.10, 180);
    addBox(M.steel, -251.27, 2.20, 199.41, 0.10, 0.10, 1.00, 180);
    addBox(M.steel, -251.27, 3.70, 199.41, 0.72, 1.50, 0.72, 180); // shaft T1
    addBox(M.steel, -251.27, 3.70, 199.41, 1.00, 0.10, 0.10, 180);
    addBox(M.steel, -251.27, 3.70, 199.41, 0.10, 0.10, 1.00, 180);
    addBox(M.steel, -251.27, 5.20, 199.41, 0.72, 1.50, 0.72, 180); // shaft T2
    addBox(M.steel, -251.27, 5.20, 199.41, 1.00, 0.10, 0.10, 180);
    addBox(M.steel, -251.27, 5.20, 199.41, 0.10, 0.10, 1.00, 180);
    addBox(M.steel, -251.27, 6.70, 199.41, 0.72, 1.50, 0.72, 180); // shaft T3
    addBox(M.steel, -251.27, 6.70, 199.41, 1.00, 0.10, 0.10, 180);
    addBox(M.steel, -251.27, 6.70, 199.41, 0.10, 0.10, 1.00, 180);
    addBox(M.steel, -251.27, 8.20, 199.41, 0.72, 1.50, 0.72, 180); // shaft T4
    addBox(M.steel, -251.27, 8.20, 199.41, 1.00, 0.10, 0.10, 180);
    addBox(M.steel, -251.27, 8.20, 199.41, 0.10, 0.10, 1.00, 180);
    addBox(M.steel, -251.27, 9.20, 199.41, 1.60, 0.14, 1.60, 180); // platform
    addCyl(M.steel, -251.27, 10.10, 199.41, 0.10, 1.80); // top whip
    addSphere(M.neonPink, -251.27, 11.05, 199.41, 0.14, 0.14, 0.14); // beacon
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, -251.27, 2.20, 199.41, 0.07, 0.07, 0.07); // marker K0
    addSphere(M.lampGlow, -251.27, 3.70, 199.41, 0.07, 0.07, 0.07); // marker K1
    addSphere(M.lampGlow, -251.27, 5.20, 199.41, 0.07, 0.07, 0.07); // marker K2
    addSphere(M.lampGlow, -251.27, 6.70, 199.41, 0.07, 0.07, 0.07); // marker K3
    addSphere(M.lampGlow, -251.27, 8.20, 199.41, 0.07, 0.07, 0.07); // marker K4
    addBox(M.signalHousing, -251.27, 9.45, 199.41, 0.70, 0.40, 0.70, 180);
    if (DETAIL >= 3) {
    addBox(M.steel, -251.27, 9.20, 199.41, 1.70, 0.08, 0.08, 180);
    addBox(M.steel, -251.27, 9.20, 199.41, 0.08, 0.08, 1.70, 180);
    }
    }
  }
  if (!skip(-216.62, 196.34)) { // antenna V3 S68
    placed++;
    addBox(M.concrete, -216.62, 0.25, 196.34, 5.20, 0.50, 5.20, 0, true);
    addBox(M.asphalt, -216.62, 0.55, 196.34, 4.60, 0.10, 4.60, 0);
    addCyl(M.steel, -216.62, 1.80, 196.34, 0.14, 2.40); // mast Y0
    addBox(M.steel, -216.62, 2.40, 196.34, 1.60, 0.08, 0.08, 0); // boom Y0
    addBox(M.steel, -216.62, 2.40, 196.34, 0.05, 0.05, 1.20, 0); // element Y0E0
    addBox(M.steel, -216.62, 2.40, 196.34, 0.05, 0.05, 1.05, 0); // element Y0E1
    addBox(M.steel, -216.62, 2.40, 196.34, 0.05, 0.05, 0.90, 0); // element Y0E2
    addBox(M.steel, -216.62, 2.40, 196.34, 0.05, 0.05, 0.75, 0); // element Y0E3
    addSphere(M.neonGreen, -216.62, 2.55, 196.34, 0.08, 0.08, 0.08);
    addCyl(M.steel, -216.62, 2.20, 196.34, 0.14, 3.20); // mast Y1
    addBox(M.steel, -216.62, 3.20, 196.34, 1.60, 0.08, 0.08, 0); // boom Y1
    addBox(M.steel, -216.62, 3.20, 196.34, 0.05, 0.05, 1.20, 0); // element Y1E0
    addBox(M.steel, -216.62, 3.20, 196.34, 0.05, 0.05, 1.05, 0); // element Y1E1
    addBox(M.steel, -216.62, 3.20, 196.34, 0.05, 0.05, 0.90, 0); // element Y1E2
    addBox(M.steel, -216.62, 3.20, 196.34, 0.05, 0.05, 0.75, 0); // element Y1E3
    addSphere(M.neonGreen, -216.62, 3.35, 196.34, 0.08, 0.08, 0.08);
    addCyl(M.steel, -216.62, 1.80, 196.34, 0.14, 2.40); // mast Y2
    addBox(M.steel, -216.62, 2.40, 196.34, 1.60, 0.08, 0.08, 0); // boom Y2
    addBox(M.steel, -216.62, 2.40, 196.34, 0.05, 0.05, 1.20, 0); // element Y2E0
    addBox(M.steel, -216.62, 2.40, 196.34, 0.05, 0.05, 1.05, 0); // element Y2E1
    addBox(M.steel, -216.62, 2.40, 196.34, 0.05, 0.05, 0.90, 0); // element Y2E2
    addBox(M.steel, -216.62, 2.40, 196.34, 0.05, 0.05, 0.75, 0); // element Y2E3
    addSphere(M.neonGreen, -216.62, 2.55, 196.34, 0.08, 0.08, 0.08);
    addCyl(M.steel, -216.62, 2.20, 196.34, 0.14, 3.20); // mast Y3
    addBox(M.steel, -216.62, 3.20, 196.34, 1.60, 0.08, 0.08, 0); // boom Y3
    addBox(M.steel, -216.62, 3.20, 196.34, 0.05, 0.05, 1.20, 0); // element Y3E0
    addBox(M.steel, -216.62, 3.20, 196.34, 0.05, 0.05, 1.05, 0); // element Y3E1
    addBox(M.steel, -216.62, 3.20, 196.34, 0.05, 0.05, 0.90, 0); // element Y3E2
    addBox(M.steel, -216.62, 3.20, 196.34, 0.05, 0.05, 0.75, 0); // element Y3E3
    addSphere(M.neonGreen, -216.62, 3.35, 196.34, 0.08, 0.08, 0.08);
    addCyl(M.steel, -216.62, 1.80, 196.34, 0.14, 2.40); // mast Y4
    addBox(M.steel, -216.62, 2.40, 196.34, 1.60, 0.08, 0.08, 0); // boom Y4
    addBox(M.steel, -216.62, 2.40, 196.34, 0.05, 0.05, 1.20, 0); // element Y4E0
    addBox(M.steel, -216.62, 2.40, 196.34, 0.05, 0.05, 1.05, 0); // element Y4E1
    addBox(M.steel, -216.62, 2.40, 196.34, 0.05, 0.05, 0.90, 0); // element Y4E2
    addBox(M.steel, -216.62, 2.40, 196.34, 0.05, 0.05, 0.75, 0); // element Y4E3
    addSphere(M.neonGreen, -216.62, 2.55, 196.34, 0.08, 0.08, 0.08);
    if (DETAIL >= 2) {
    addBox(M.signalHousing, -216.62, 0.95, 196.34, 2.40, 0.50, 1.00, 0, true);
    addCyl(M.concrete, -216.62, 0.70, 196.34, 0.36, 0.30); // foot Y0
    addCyl(M.concrete, -216.62, 0.70, 196.34, 0.36, 0.30); // foot Y1
    addCyl(M.concrete, -216.62, 0.70, 196.34, 0.36, 0.30); // foot Y2
    addCyl(M.concrete, -216.62, 0.70, 196.34, 0.36, 0.30); // foot Y3
    addCyl(M.concrete, -216.62, 0.70, 196.34, 0.36, 0.30); // foot Y4
    trackGlow(addBox(M.lampGlow, -216.62, 1.35, 196.34, 2.50, 0.10, 0.12, 0));
    }
  }
  if (!skip(-179.15, 199.53)) { // antenna V4 S69
    placed++;
    addBox(M.concrete, -179.15, 0.25, 199.53, 5.20, 0.50, 5.20, 90, true);
    addBox(M.asphalt, -179.15, 0.55, 199.53, 4.60, 0.10, 4.60, 90);
    addBox(M.steel, -179.15, 1.50, 199.53, 0.80, 2.00, 0.80, 90, true); // tower H0
    addCyl(M.marble, -179.15, 2.90, 199.53, 1.40, 1.00); // drum H0
    addBox(M.steel, -179.15, 2.90, 199.53, 1.60, 0.30, 0.30, 90); // horn H0
    addBox(M.steel, -179.15, 2.20, 199.53, 0.16, 1.40, 0.16, 90); // waveguide H0
    addSphere(M.neonOrange, -179.15, 3.55, 199.53, 0.10, 0.10, 0.10);
    addBox(M.steel, -179.15, 1.50, 199.53, 0.80, 2.00, 0.80, 90, true); // tower H1
    addCyl(M.marble, -179.15, 2.90, 199.53, 1.40, 1.00); // drum H1
    addBox(M.steel, -179.15, 2.90, 199.53, 1.60, 0.30, 0.30, 90); // horn H1
    addBox(M.steel, -179.15, 2.20, 199.53, 0.16, 1.40, 0.16, 90); // waveguide H1
    addSphere(M.neonOrange, -179.15, 3.55, 199.53, 0.10, 0.10, 0.10);
    addBox(M.steel, -179.15, 1.50, 199.53, 3.60, 0.12, 0.30, 90); // crossarm
    if (DETAIL >= 2) {
    addBox(M.signalHousing, -179.15, 0.85, 199.53, 0.90, 0.40, 0.60, 90); // cabinet H0
    addBox(M.signalHousing, -179.15, 0.85, 199.53, 0.90, 0.40, 0.60, 90); // cabinet H1
    addCyl(M.lampGlow, -179.15, 3.60, 199.53, 0.24, 0.14);
    if (DETAIL >= 3) {
    addBox(M.steel, -179.15, 0.62, 199.53, 4.40, 0.10, 4.40, 90);
    addSphere(M.neonOrange, -179.15, 0.80, 199.53, 0.07, 0.07, 0.07);
    }
    }
  }
  if (!skip(-141.10, 195.20)) { // antenna V0 S70
    placed++;
    addBox(M.concrete, -141.10, 0.25, 195.20, 5.20, 0.50, 5.20, 180, true);
    addBox(M.asphalt, -141.10, 0.55, 195.20, 4.60, 0.10, 4.60, 180);
    addCyl(M.steel, -141.10, 2.20, 195.20, 0.12, 3.20); // whip W0
    addSphere(M.neonPurple, -141.10, 3.80, 195.20, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -141.10, 0.70, 195.20, 0.40, 0.30); // base B0
    addCyl(M.steel, -141.10, 2.75, 195.20, 0.12, 4.30); // whip W1
    addSphere(M.neonPurple, -141.10, 4.90, 195.20, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -141.10, 0.70, 195.20, 0.40, 0.30); // base B1
    addCyl(M.steel, -141.10, 3.30, 195.20, 0.12, 5.40); // whip W2
    addSphere(M.neonPurple, -141.10, 6.00, 195.20, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -141.10, 0.70, 195.20, 0.40, 0.30); // base B2
    addCyl(M.steel, -141.10, 2.20, 195.20, 0.12, 3.20); // whip W3
    addSphere(M.neonPurple, -141.10, 3.80, 195.20, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -141.10, 0.70, 195.20, 0.40, 0.30); // base B3
    addCyl(M.steel, -141.10, 2.75, 195.20, 0.12, 4.30); // whip W4
    addSphere(M.neonPurple, -141.10, 4.90, 195.20, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -141.10, 0.70, 195.20, 0.40, 0.30); // base B4
    addCyl(M.steel, -141.10, 3.30, 195.20, 0.12, 5.40); // whip W5
    addSphere(M.neonPurple, -141.10, 6.00, 195.20, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -141.10, 0.70, 195.20, 0.40, 0.30); // base B5
    addCyl(M.steel, -141.10, 2.20, 195.20, 0.12, 3.20); // whip W6
    addSphere(M.neonPurple, -141.10, 3.80, 195.20, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -141.10, 0.70, 195.20, 0.40, 0.30); // base B6
    addCyl(M.steel, -141.10, 2.75, 195.20, 0.12, 4.30); // whip W7
    addSphere(M.neonPurple, -141.10, 4.90, 195.20, 0.09, 0.09, 0.09);
    addCyl(M.concrete, -141.10, 0.70, 195.20, 0.40, 0.30); // base B7
    addBox(M.steel, -141.10, 1.10, 195.20, 4.20, 0.08, 0.08, 180);
    if (DETAIL >= 2) {
    addBox(M.steel, -141.10, 2.20, 195.20, 0.05, 3.40, 0.05, 0); // guy G0
    addBox(M.steel, -141.10, 2.20, 195.20, 0.05, 3.40, 0.05, 90); // guy G1
    addBox(M.steel, -141.10, 2.20, 195.20, 0.05, 3.40, 0.05, 180); // guy G2
    addBox(M.steel, -141.10, 2.20, 195.20, 0.05, 3.40, 0.05, 270); // guy G3
    addSphere(M.lampGlow, -141.10, 4.90, 195.20, 0.12, 0.12, 0.12);
    addBox(M.signalHousing, -141.10, 0.95, 195.20, 1.20, 0.50, 0.80, 180);
    }
  }
  if (!skip(-110.41, 199.47)) { // antenna V1 S71
    placed++;
    addBox(M.concrete, -110.41, 0.25, 199.47, 5.20, 0.50, 5.20, 180, true);
    addBox(M.asphalt, -110.41, 0.55, 199.47, 4.60, 0.10, 4.60, 180);
    addCyl(M.concrete, -110.41, 1.10, 199.47, 0.70, 1.20); // pedestal P0
    addCyl(M.steel, -110.41, 2.30, 199.47, 1.90, 0.18); // dish D0 tilt 15
    addCyl(M.steel, -110.41, 2.75, 199.47, 0.08, 0.90); // feed F0
    addSphere(M.neonCyan, -110.41, 3.25, 199.47, 0.10, 0.10, 0.10);
    addCyl(M.concrete, -110.41, 1.10, 199.47, 0.70, 1.20); // pedestal P1
    addCyl(M.steel, -110.41, 2.30, 199.47, 1.90, 0.18); // dish D1 tilt 30
    addCyl(M.steel, -110.41, 2.75, 199.47, 0.08, 0.90); // feed F1
    addSphere(M.neonCyan, -110.41, 3.25, 199.47, 0.10, 0.10, 0.10);
    addCyl(M.concrete, -110.41, 1.10, 199.47, 0.70, 1.20); // pedestal P2
    addCyl(M.steel, -110.41, 2.30, 199.47, 1.90, 0.18); // dish D2 tilt 45
    addCyl(M.steel, -110.41, 2.75, 199.47, 0.08, 0.90); // feed F2
    addSphere(M.neonCyan, -110.41, 3.25, 199.47, 0.10, 0.10, 0.10);
    addCyl(M.concrete, -110.41, 1.10, 199.47, 0.70, 1.20); // pedestal P3
    addCyl(M.steel, -110.41, 2.30, 199.47, 1.90, 0.18); // dish D3 tilt 60
    addCyl(M.steel, -110.41, 2.75, 199.47, 0.08, 0.90); // feed F3
    addSphere(M.neonCyan, -110.41, 3.25, 199.47, 0.10, 0.10, 0.10);
    addBox(M.signalHousing, -110.41, 0.90, 199.47, 1.60, 0.60, 1.00, 180, true);
    if (DETAIL >= 2) {
    addBox(M.steel, -110.41, 1.70, 199.47, 0.10, 0.60, 0.10, 0); // strut S0
    addBox(M.steel, -110.41, 1.70, 199.47, 0.10, 0.60, 0.10, 90); // strut S1
    addBox(M.steel, -110.41, 1.70, 199.47, 0.10, 0.60, 0.10, 180); // strut S2
    addBox(M.steel, -110.41, 1.70, 199.47, 0.10, 0.60, 0.10, 270); // strut S3
    addCyl(M.lampGlow, -110.41, 1.30, 199.47, 0.30, 0.12);
    addBox(M.steel, -110.41, 0.62, 199.47, 4.80, 0.08, 4.80, 180);
    }
  }
  if (!skip(-60.75, 192.50)) { // antenna V2 S72
    placed++;
    addBox(M.concrete, -60.75, 0.25, 192.50, 5.20, 0.50, 5.20, 270, true);
    addBox(M.asphalt, -60.75, 0.55, 192.50, 4.60, 0.10, 4.60, 270);
    addBox(M.steel, -60.75, 1.20, 192.50, 1.00, 1.20, 1.00, 270, true);
    addBox(M.steel, -60.75, 2.20, 192.50, 0.72, 1.50, 0.72, 270); // shaft T0
    addBox(M.steel, -60.75, 2.20, 192.50, 1.00, 0.10, 0.10, 270);
    addBox(M.steel, -60.75, 2.20, 192.50, 0.10, 0.10, 1.00, 270);
    addBox(M.steel, -60.75, 3.70, 192.50, 0.72, 1.50, 0.72, 270); // shaft T1
    addBox(M.steel, -60.75, 3.70, 192.50, 1.00, 0.10, 0.10, 270);
    addBox(M.steel, -60.75, 3.70, 192.50, 0.10, 0.10, 1.00, 270);
    addBox(M.steel, -60.75, 5.20, 192.50, 0.72, 1.50, 0.72, 270); // shaft T2
    addBox(M.steel, -60.75, 5.20, 192.50, 1.00, 0.10, 0.10, 270);
    addBox(M.steel, -60.75, 5.20, 192.50, 0.10, 0.10, 1.00, 270);
    addBox(M.steel, -60.75, 6.70, 192.50, 0.72, 1.50, 0.72, 270); // shaft T3
    addBox(M.steel, -60.75, 6.70, 192.50, 1.00, 0.10, 0.10, 270);
    addBox(M.steel, -60.75, 6.70, 192.50, 0.10, 0.10, 1.00, 270);
    addBox(M.steel, -60.75, 8.20, 192.50, 0.72, 1.50, 0.72, 270); // shaft T4
    addBox(M.steel, -60.75, 8.20, 192.50, 1.00, 0.10, 0.10, 270);
    addBox(M.steel, -60.75, 8.20, 192.50, 0.10, 0.10, 1.00, 270);
    addBox(M.steel, -60.75, 9.20, 192.50, 1.60, 0.14, 1.60, 270); // platform
    addCyl(M.steel, -60.75, 10.10, 192.50, 0.10, 1.80); // top whip
    addSphere(M.neonGold, -60.75, 11.05, 192.50, 0.14, 0.14, 0.14); // beacon
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, -60.75, 2.20, 192.50, 0.07, 0.07, 0.07); // marker K0
    addSphere(M.lampGlow, -60.75, 3.70, 192.50, 0.07, 0.07, 0.07); // marker K1
    addSphere(M.lampGlow, -60.75, 5.20, 192.50, 0.07, 0.07, 0.07); // marker K2
    addSphere(M.lampGlow, -60.75, 6.70, 192.50, 0.07, 0.07, 0.07); // marker K3
    addSphere(M.lampGlow, -60.75, 8.20, 192.50, 0.07, 0.07, 0.07); // marker K4
    addBox(M.signalHousing, -60.75, 9.45, 192.50, 0.70, 0.40, 0.70, 270);
    if (DETAIL >= 3) {
    addBox(M.steel, -60.75, 9.20, 192.50, 1.70, 0.08, 0.08, 270);
    addBox(M.steel, -60.75, 9.20, 192.50, 0.08, 0.08, 1.70, 270);
    }
    }
  }
  if (!skip(-28.10, 195.73)) { // antenna V3 S73
    placed++;
    addBox(M.concrete, -28.10, 0.25, 195.73, 5.20, 0.50, 5.20, 0, true);
    addBox(M.asphalt, -28.10, 0.55, 195.73, 4.60, 0.10, 4.60, 0);
    addCyl(M.steel, -28.10, 1.80, 195.73, 0.14, 2.40); // mast Y0
    addBox(M.steel, -28.10, 2.40, 195.73, 1.60, 0.08, 0.08, 0); // boom Y0
    addBox(M.steel, -28.10, 2.40, 195.73, 0.05, 0.05, 1.20, 0); // element Y0E0
    addBox(M.steel, -28.10, 2.40, 195.73, 0.05, 0.05, 1.05, 0); // element Y0E1
    addBox(M.steel, -28.10, 2.40, 195.73, 0.05, 0.05, 0.90, 0); // element Y0E2
    addBox(M.steel, -28.10, 2.40, 195.73, 0.05, 0.05, 0.75, 0); // element Y0E3
    addSphere(M.neonPink, -28.10, 2.55, 195.73, 0.08, 0.08, 0.08);
    addCyl(M.steel, -28.10, 2.20, 195.73, 0.14, 3.20); // mast Y1
    addBox(M.steel, -28.10, 3.20, 195.73, 1.60, 0.08, 0.08, 0); // boom Y1
    addBox(M.steel, -28.10, 3.20, 195.73, 0.05, 0.05, 1.20, 0); // element Y1E0
    addBox(M.steel, -28.10, 3.20, 195.73, 0.05, 0.05, 1.05, 0); // element Y1E1
    addBox(M.steel, -28.10, 3.20, 195.73, 0.05, 0.05, 0.90, 0); // element Y1E2
    addBox(M.steel, -28.10, 3.20, 195.73, 0.05, 0.05, 0.75, 0); // element Y1E3
    addSphere(M.neonPink, -28.10, 3.35, 195.73, 0.08, 0.08, 0.08);
    addCyl(M.steel, -28.10, 1.80, 195.73, 0.14, 2.40); // mast Y2
    addBox(M.steel, -28.10, 2.40, 195.73, 1.60, 0.08, 0.08, 0); // boom Y2
    addBox(M.steel, -28.10, 2.40, 195.73, 0.05, 0.05, 1.20, 0); // element Y2E0
    addBox(M.steel, -28.10, 2.40, 195.73, 0.05, 0.05, 1.05, 0); // element Y2E1
    addBox(M.steel, -28.10, 2.40, 195.73, 0.05, 0.05, 0.90, 0); // element Y2E2
    addBox(M.steel, -28.10, 2.40, 195.73, 0.05, 0.05, 0.75, 0); // element Y2E3
    addSphere(M.neonPink, -28.10, 2.55, 195.73, 0.08, 0.08, 0.08);
    addCyl(M.steel, -28.10, 2.20, 195.73, 0.14, 3.20); // mast Y3
    addBox(M.steel, -28.10, 3.20, 195.73, 1.60, 0.08, 0.08, 0); // boom Y3
    addBox(M.steel, -28.10, 3.20, 195.73, 0.05, 0.05, 1.20, 0); // element Y3E0
    addBox(M.steel, -28.10, 3.20, 195.73, 0.05, 0.05, 1.05, 0); // element Y3E1
    addBox(M.steel, -28.10, 3.20, 195.73, 0.05, 0.05, 0.90, 0); // element Y3E2
    addBox(M.steel, -28.10, 3.20, 195.73, 0.05, 0.05, 0.75, 0); // element Y3E3
    addSphere(M.neonPink, -28.10, 3.35, 195.73, 0.08, 0.08, 0.08);
    addCyl(M.steel, -28.10, 1.80, 195.73, 0.14, 2.40); // mast Y4
    addBox(M.steel, -28.10, 2.40, 195.73, 1.60, 0.08, 0.08, 0); // boom Y4
    addBox(M.steel, -28.10, 2.40, 195.73, 0.05, 0.05, 1.20, 0); // element Y4E0
    addBox(M.steel, -28.10, 2.40, 195.73, 0.05, 0.05, 1.05, 0); // element Y4E1
    addBox(M.steel, -28.10, 2.40, 195.73, 0.05, 0.05, 0.90, 0); // element Y4E2
    addBox(M.steel, -28.10, 2.40, 195.73, 0.05, 0.05, 0.75, 0); // element Y4E3
    addSphere(M.neonPink, -28.10, 2.55, 195.73, 0.08, 0.08, 0.08);
    if (DETAIL >= 2) {
    addBox(M.signalHousing, -28.10, 0.95, 195.73, 2.40, 0.50, 1.00, 0, true);
    addCyl(M.concrete, -28.10, 0.70, 195.73, 0.36, 0.30); // foot Y0
    addCyl(M.concrete, -28.10, 0.70, 195.73, 0.36, 0.30); // foot Y1
    addCyl(M.concrete, -28.10, 0.70, 195.73, 0.36, 0.30); // foot Y2
    addCyl(M.concrete, -28.10, 0.70, 195.73, 0.36, 0.30); // foot Y3
    addCyl(M.concrete, -28.10, 0.70, 195.73, 0.36, 0.30); // foot Y4
    trackGlow(addBox(M.lampGlow, -28.10, 1.35, 195.73, 2.50, 0.10, 0.12, 0));
    }
  }
  if (!skip(10.19, 199.80)) { // antenna V4 S74
    placed++;
    addBox(M.concrete, 10.19, 0.25, 199.80, 5.20, 0.50, 5.20, 270, true);
    addBox(M.asphalt, 10.19, 0.55, 199.80, 4.60, 0.10, 4.60, 270);
    addBox(M.steel, 10.19, 1.50, 199.80, 0.80, 2.00, 0.80, 270, true); // tower H0
    addCyl(M.marble, 10.19, 2.90, 199.80, 1.40, 1.00); // drum H0
    addBox(M.steel, 10.19, 2.90, 199.80, 1.60, 0.30, 0.30, 90); // horn H0
    addBox(M.steel, 10.19, 2.20, 199.80, 0.16, 1.40, 0.16, 270); // waveguide H0
    addSphere(M.neonGreen, 10.19, 3.55, 199.80, 0.10, 0.10, 0.10);
    addBox(M.steel, 10.19, 1.50, 199.80, 0.80, 2.00, 0.80, 270, true); // tower H1
    addCyl(M.marble, 10.19, 2.90, 199.80, 1.40, 1.00); // drum H1
    addBox(M.steel, 10.19, 2.90, 199.80, 1.60, 0.30, 0.30, 90); // horn H1
    addBox(M.steel, 10.19, 2.20, 199.80, 0.16, 1.40, 0.16, 270); // waveguide H1
    addSphere(M.neonGreen, 10.19, 3.55, 199.80, 0.10, 0.10, 0.10);
    addBox(M.steel, 10.19, 1.50, 199.80, 3.60, 0.12, 0.30, 270); // crossarm
    if (DETAIL >= 2) {
    addBox(M.signalHousing, 10.19, 0.85, 199.80, 0.90, 0.40, 0.60, 270); // cabinet H0
    addBox(M.signalHousing, 10.19, 0.85, 199.80, 0.90, 0.40, 0.60, 270); // cabinet H1
    addCyl(M.lampGlow, 10.19, 3.60, 199.80, 0.24, 0.14);
    if (DETAIL >= 3) {
    addBox(M.steel, 10.19, 0.62, 199.80, 4.40, 0.10, 4.40, 270);
    addSphere(M.neonGreen, 10.19, 0.80, 199.80, 0.07, 0.07, 0.07);
    }
    }
  }
  if (!skip(43.72, 195.96)) { // antenna V0 S75
    placed++;
    addBox(M.concrete, 43.72, 0.25, 195.96, 5.20, 0.50, 5.20, 0, true);
    addBox(M.asphalt, 43.72, 0.55, 195.96, 4.60, 0.10, 4.60, 0);
    addCyl(M.steel, 43.72, 2.20, 195.96, 0.12, 3.20); // whip W0
    addSphere(M.neonOrange, 43.72, 3.80, 195.96, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 43.72, 0.70, 195.96, 0.40, 0.30); // base B0
    addCyl(M.steel, 43.72, 2.75, 195.96, 0.12, 4.30); // whip W1
    addSphere(M.neonOrange, 43.72, 4.90, 195.96, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 43.72, 0.70, 195.96, 0.40, 0.30); // base B1
    addCyl(M.steel, 43.72, 3.30, 195.96, 0.12, 5.40); // whip W2
    addSphere(M.neonOrange, 43.72, 6.00, 195.96, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 43.72, 0.70, 195.96, 0.40, 0.30); // base B2
    addCyl(M.steel, 43.72, 2.20, 195.96, 0.12, 3.20); // whip W3
    addSphere(M.neonOrange, 43.72, 3.80, 195.96, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 43.72, 0.70, 195.96, 0.40, 0.30); // base B3
    addCyl(M.steel, 43.72, 2.75, 195.96, 0.12, 4.30); // whip W4
    addSphere(M.neonOrange, 43.72, 4.90, 195.96, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 43.72, 0.70, 195.96, 0.40, 0.30); // base B4
    addCyl(M.steel, 43.72, 3.30, 195.96, 0.12, 5.40); // whip W5
    addSphere(M.neonOrange, 43.72, 6.00, 195.96, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 43.72, 0.70, 195.96, 0.40, 0.30); // base B5
    addCyl(M.steel, 43.72, 2.20, 195.96, 0.12, 3.20); // whip W6
    addSphere(M.neonOrange, 43.72, 3.80, 195.96, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 43.72, 0.70, 195.96, 0.40, 0.30); // base B6
    addCyl(M.steel, 43.72, 2.75, 195.96, 0.12, 4.30); // whip W7
    addSphere(M.neonOrange, 43.72, 4.90, 195.96, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 43.72, 0.70, 195.96, 0.40, 0.30); // base B7
    addBox(M.steel, 43.72, 1.10, 195.96, 4.20, 0.08, 0.08, 0);
    if (DETAIL >= 2) {
    addBox(M.steel, 43.72, 2.20, 195.96, 0.05, 3.40, 0.05, 0); // guy G0
    addBox(M.steel, 43.72, 2.20, 195.96, 0.05, 3.40, 0.05, 90); // guy G1
    addBox(M.steel, 43.72, 2.20, 195.96, 0.05, 3.40, 0.05, 180); // guy G2
    addBox(M.steel, 43.72, 2.20, 195.96, 0.05, 3.40, 0.05, 270); // guy G3
    addSphere(M.lampGlow, 43.72, 4.90, 195.96, 0.12, 0.12, 0.12);
    addBox(M.signalHousing, 43.72, 0.95, 195.96, 1.20, 0.50, 0.80, 0);
    }
  }
  if (!skip(86.31, 196.68)) { // antenna V1 S76
    placed++;
    addBox(M.concrete, 86.31, 0.25, 196.68, 5.20, 0.50, 5.20, 270, true);
    addBox(M.asphalt, 86.31, 0.55, 196.68, 4.60, 0.10, 4.60, 270);
    addCyl(M.concrete, 86.31, 1.10, 196.68, 0.70, 1.20); // pedestal P0
    addCyl(M.steel, 86.31, 2.30, 196.68, 1.90, 0.18); // dish D0 tilt 15
    addCyl(M.steel, 86.31, 2.75, 196.68, 0.08, 0.90); // feed F0
    addSphere(M.neonPurple, 86.31, 3.25, 196.68, 0.10, 0.10, 0.10);
    addCyl(M.concrete, 86.31, 1.10, 196.68, 0.70, 1.20); // pedestal P1
    addCyl(M.steel, 86.31, 2.30, 196.68, 1.90, 0.18); // dish D1 tilt 30
    addCyl(M.steel, 86.31, 2.75, 196.68, 0.08, 0.90); // feed F1
    addSphere(M.neonPurple, 86.31, 3.25, 196.68, 0.10, 0.10, 0.10);
    addCyl(M.concrete, 86.31, 1.10, 196.68, 0.70, 1.20); // pedestal P2
    addCyl(M.steel, 86.31, 2.30, 196.68, 1.90, 0.18); // dish D2 tilt 45
    addCyl(M.steel, 86.31, 2.75, 196.68, 0.08, 0.90); // feed F2
    addSphere(M.neonPurple, 86.31, 3.25, 196.68, 0.10, 0.10, 0.10);
    addCyl(M.concrete, 86.31, 1.10, 196.68, 0.70, 1.20); // pedestal P3
    addCyl(M.steel, 86.31, 2.30, 196.68, 1.90, 0.18); // dish D3 tilt 60
    addCyl(M.steel, 86.31, 2.75, 196.68, 0.08, 0.90); // feed F3
    addSphere(M.neonPurple, 86.31, 3.25, 196.68, 0.10, 0.10, 0.10);
    addBox(M.signalHousing, 86.31, 0.90, 196.68, 1.60, 0.60, 1.00, 270, true);
    if (DETAIL >= 2) {
    addBox(M.steel, 86.31, 1.70, 196.68, 0.10, 0.60, 0.10, 0); // strut S0
    addBox(M.steel, 86.31, 1.70, 196.68, 0.10, 0.60, 0.10, 90); // strut S1
    addBox(M.steel, 86.31, 1.70, 196.68, 0.10, 0.60, 0.10, 180); // strut S2
    addBox(M.steel, 86.31, 1.70, 196.68, 0.10, 0.60, 0.10, 270); // strut S3
    addCyl(M.lampGlow, 86.31, 1.30, 196.68, 0.30, 0.12);
    addBox(M.steel, 86.31, 0.62, 196.68, 4.80, 0.08, 4.80, 270);
    }
  }
  if (!skip(117.95, 198.42)) { // antenna V2 S77
    placed++;
    addBox(M.concrete, 117.95, 0.25, 198.42, 5.20, 0.50, 5.20, 0, true);
    addBox(M.asphalt, 117.95, 0.55, 198.42, 4.60, 0.10, 4.60, 0);
    addBox(M.steel, 117.95, 1.20, 198.42, 1.00, 1.20, 1.00, 0, true);
    addBox(M.steel, 117.95, 2.20, 198.42, 0.72, 1.50, 0.72, 0); // shaft T0
    addBox(M.steel, 117.95, 2.20, 198.42, 1.00, 0.10, 0.10, 0);
    addBox(M.steel, 117.95, 2.20, 198.42, 0.10, 0.10, 1.00, 0);
    addBox(M.steel, 117.95, 3.70, 198.42, 0.72, 1.50, 0.72, 0); // shaft T1
    addBox(M.steel, 117.95, 3.70, 198.42, 1.00, 0.10, 0.10, 0);
    addBox(M.steel, 117.95, 3.70, 198.42, 0.10, 0.10, 1.00, 0);
    addBox(M.steel, 117.95, 5.20, 198.42, 0.72, 1.50, 0.72, 0); // shaft T2
    addBox(M.steel, 117.95, 5.20, 198.42, 1.00, 0.10, 0.10, 0);
    addBox(M.steel, 117.95, 5.20, 198.42, 0.10, 0.10, 1.00, 0);
    addBox(M.steel, 117.95, 6.70, 198.42, 0.72, 1.50, 0.72, 0); // shaft T3
    addBox(M.steel, 117.95, 6.70, 198.42, 1.00, 0.10, 0.10, 0);
    addBox(M.steel, 117.95, 6.70, 198.42, 0.10, 0.10, 1.00, 0);
    addBox(M.steel, 117.95, 8.20, 198.42, 0.72, 1.50, 0.72, 0); // shaft T4
    addBox(M.steel, 117.95, 8.20, 198.42, 1.00, 0.10, 0.10, 0);
    addBox(M.steel, 117.95, 8.20, 198.42, 0.10, 0.10, 1.00, 0);
    addBox(M.steel, 117.95, 9.20, 198.42, 1.60, 0.14, 1.60, 0); // platform
    addCyl(M.steel, 117.95, 10.10, 198.42, 0.10, 1.80); // top whip
    addSphere(M.neonCyan, 117.95, 11.05, 198.42, 0.14, 0.14, 0.14); // beacon
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, 117.95, 2.20, 198.42, 0.07, 0.07, 0.07); // marker K0
    addSphere(M.lampGlow, 117.95, 3.70, 198.42, 0.07, 0.07, 0.07); // marker K1
    addSphere(M.lampGlow, 117.95, 5.20, 198.42, 0.07, 0.07, 0.07); // marker K2
    addSphere(M.lampGlow, 117.95, 6.70, 198.42, 0.07, 0.07, 0.07); // marker K3
    addSphere(M.lampGlow, 117.95, 8.20, 198.42, 0.07, 0.07, 0.07); // marker K4
    addBox(M.signalHousing, 117.95, 9.45, 198.42, 0.70, 0.40, 0.70, 0);
    if (DETAIL >= 3) {
    addBox(M.steel, 117.95, 9.20, 198.42, 1.70, 0.08, 0.08, 0);
    addBox(M.steel, 117.95, 9.20, 198.42, 0.08, 0.08, 1.70, 0);
    }
    }
  }
  if (!skip(153.73, 194.96)) { // antenna V3 S78
    placed++;
    addBox(M.concrete, 153.73, 0.25, 194.96, 5.20, 0.50, 5.20, 270, true);
    addBox(M.asphalt, 153.73, 0.55, 194.96, 4.60, 0.10, 4.60, 270);
    addCyl(M.steel, 153.73, 1.80, 194.96, 0.14, 2.40); // mast Y0
    addBox(M.steel, 153.73, 2.40, 194.96, 1.60, 0.08, 0.08, 270); // boom Y0
    addBox(M.steel, 153.73, 2.40, 194.96, 0.05, 0.05, 1.20, 270); // element Y0E0
    addBox(M.steel, 153.73, 2.40, 194.96, 0.05, 0.05, 1.05, 270); // element Y0E1
    addBox(M.steel, 153.73, 2.40, 194.96, 0.05, 0.05, 0.90, 270); // element Y0E2
    addBox(M.steel, 153.73, 2.40, 194.96, 0.05, 0.05, 0.75, 270); // element Y0E3
    addSphere(M.neonGold, 153.73, 2.55, 194.96, 0.08, 0.08, 0.08);
    addCyl(M.steel, 153.73, 2.20, 194.96, 0.14, 3.20); // mast Y1
    addBox(M.steel, 153.73, 3.20, 194.96, 1.60, 0.08, 0.08, 270); // boom Y1
    addBox(M.steel, 153.73, 3.20, 194.96, 0.05, 0.05, 1.20, 270); // element Y1E0
    addBox(M.steel, 153.73, 3.20, 194.96, 0.05, 0.05, 1.05, 270); // element Y1E1
    addBox(M.steel, 153.73, 3.20, 194.96, 0.05, 0.05, 0.90, 270); // element Y1E2
    addBox(M.steel, 153.73, 3.20, 194.96, 0.05, 0.05, 0.75, 270); // element Y1E3
    addSphere(M.neonGold, 153.73, 3.35, 194.96, 0.08, 0.08, 0.08);
    addCyl(M.steel, 153.73, 1.80, 194.96, 0.14, 2.40); // mast Y2
    addBox(M.steel, 153.73, 2.40, 194.96, 1.60, 0.08, 0.08, 270); // boom Y2
    addBox(M.steel, 153.73, 2.40, 194.96, 0.05, 0.05, 1.20, 270); // element Y2E0
    addBox(M.steel, 153.73, 2.40, 194.96, 0.05, 0.05, 1.05, 270); // element Y2E1
    addBox(M.steel, 153.73, 2.40, 194.96, 0.05, 0.05, 0.90, 270); // element Y2E2
    addBox(M.steel, 153.73, 2.40, 194.96, 0.05, 0.05, 0.75, 270); // element Y2E3
    addSphere(M.neonGold, 153.73, 2.55, 194.96, 0.08, 0.08, 0.08);
    addCyl(M.steel, 153.73, 2.20, 194.96, 0.14, 3.20); // mast Y3
    addBox(M.steel, 153.73, 3.20, 194.96, 1.60, 0.08, 0.08, 270); // boom Y3
    addBox(M.steel, 153.73, 3.20, 194.96, 0.05, 0.05, 1.20, 270); // element Y3E0
    addBox(M.steel, 153.73, 3.20, 194.96, 0.05, 0.05, 1.05, 270); // element Y3E1
    addBox(M.steel, 153.73, 3.20, 194.96, 0.05, 0.05, 0.90, 270); // element Y3E2
    addBox(M.steel, 153.73, 3.20, 194.96, 0.05, 0.05, 0.75, 270); // element Y3E3
    addSphere(M.neonGold, 153.73, 3.35, 194.96, 0.08, 0.08, 0.08);
    addCyl(M.steel, 153.73, 1.80, 194.96, 0.14, 2.40); // mast Y4
    addBox(M.steel, 153.73, 2.40, 194.96, 1.60, 0.08, 0.08, 270); // boom Y4
    addBox(M.steel, 153.73, 2.40, 194.96, 0.05, 0.05, 1.20, 270); // element Y4E0
    addBox(M.steel, 153.73, 2.40, 194.96, 0.05, 0.05, 1.05, 270); // element Y4E1
    addBox(M.steel, 153.73, 2.40, 194.96, 0.05, 0.05, 0.90, 270); // element Y4E2
    addBox(M.steel, 153.73, 2.40, 194.96, 0.05, 0.05, 0.75, 270); // element Y4E3
    addSphere(M.neonGold, 153.73, 2.55, 194.96, 0.08, 0.08, 0.08);
    if (DETAIL >= 2) {
    addBox(M.signalHousing, 153.73, 0.95, 194.96, 2.40, 0.50, 1.00, 270, true);
    addCyl(M.concrete, 153.73, 0.70, 194.96, 0.36, 0.30); // foot Y0
    addCyl(M.concrete, 153.73, 0.70, 194.96, 0.36, 0.30); // foot Y1
    addCyl(M.concrete, 153.73, 0.70, 194.96, 0.36, 0.30); // foot Y2
    addCyl(M.concrete, 153.73, 0.70, 194.96, 0.36, 0.30); // foot Y3
    addCyl(M.concrete, 153.73, 0.70, 194.96, 0.36, 0.30); // foot Y4
    trackGlow(addBox(M.lampGlow, 153.73, 1.35, 194.96, 2.50, 0.10, 0.12, 270));
    }
  }
  if (!skip(198.58, 193.00)) { // antenna V4 S79
    placed++;
    addBox(M.concrete, 198.58, 0.25, 193.00, 5.20, 0.50, 5.20, 0, true);
    addBox(M.asphalt, 198.58, 0.55, 193.00, 4.60, 0.10, 4.60, 0);
    addBox(M.steel, 198.58, 1.50, 193.00, 0.80, 2.00, 0.80, 0, true); // tower H0
    addCyl(M.marble, 198.58, 2.90, 193.00, 1.40, 1.00); // drum H0
    addBox(M.steel, 198.58, 2.90, 193.00, 1.60, 0.30, 0.30, 90); // horn H0
    addBox(M.steel, 198.58, 2.20, 193.00, 0.16, 1.40, 0.16, 0); // waveguide H0
    addSphere(M.neonPink, 198.58, 3.55, 193.00, 0.10, 0.10, 0.10);
    addBox(M.steel, 198.58, 1.50, 193.00, 0.80, 2.00, 0.80, 0, true); // tower H1
    addCyl(M.marble, 198.58, 2.90, 193.00, 1.40, 1.00); // drum H1
    addBox(M.steel, 198.58, 2.90, 193.00, 1.60, 0.30, 0.30, 90); // horn H1
    addBox(M.steel, 198.58, 2.20, 193.00, 0.16, 1.40, 0.16, 0); // waveguide H1
    addSphere(M.neonPink, 198.58, 3.55, 193.00, 0.10, 0.10, 0.10);
    addBox(M.steel, 198.58, 1.50, 193.00, 3.60, 0.12, 0.30, 0); // crossarm
    if (DETAIL >= 2) {
    addBox(M.signalHousing, 198.58, 0.85, 193.00, 0.90, 0.40, 0.60, 0); // cabinet H0
    addBox(M.signalHousing, 198.58, 0.85, 193.00, 0.90, 0.40, 0.60, 0); // cabinet H1
    addCyl(M.lampGlow, 198.58, 3.60, 193.00, 0.24, 0.14);
    if (DETAIL >= 3) {
    addBox(M.steel, 198.58, 0.62, 193.00, 4.40, 0.10, 4.40, 0);
    addSphere(M.neonPink, 198.58, 0.80, 193.00, 0.07, 0.07, 0.07);
    }
    }
  }
  if (!skip(219.32, 196.51)) { // antenna V0 S80
    placed++;
    addBox(M.concrete, 219.32, 0.25, 196.51, 5.20, 0.50, 5.20, 0, true);
    addBox(M.asphalt, 219.32, 0.55, 196.51, 4.60, 0.10, 4.60, 0);
    addCyl(M.steel, 219.32, 2.20, 196.51, 0.12, 3.20); // whip W0
    addSphere(M.neonGreen, 219.32, 3.80, 196.51, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 219.32, 0.70, 196.51, 0.40, 0.30); // base B0
    addCyl(M.steel, 219.32, 2.75, 196.51, 0.12, 4.30); // whip W1
    addSphere(M.neonGreen, 219.32, 4.90, 196.51, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 219.32, 0.70, 196.51, 0.40, 0.30); // base B1
    addCyl(M.steel, 219.32, 3.30, 196.51, 0.12, 5.40); // whip W2
    addSphere(M.neonGreen, 219.32, 6.00, 196.51, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 219.32, 0.70, 196.51, 0.40, 0.30); // base B2
    addCyl(M.steel, 219.32, 2.20, 196.51, 0.12, 3.20); // whip W3
    addSphere(M.neonGreen, 219.32, 3.80, 196.51, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 219.32, 0.70, 196.51, 0.40, 0.30); // base B3
    addCyl(M.steel, 219.32, 2.75, 196.51, 0.12, 4.30); // whip W4
    addSphere(M.neonGreen, 219.32, 4.90, 196.51, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 219.32, 0.70, 196.51, 0.40, 0.30); // base B4
    addCyl(M.steel, 219.32, 3.30, 196.51, 0.12, 5.40); // whip W5
    addSphere(M.neonGreen, 219.32, 6.00, 196.51, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 219.32, 0.70, 196.51, 0.40, 0.30); // base B5
    addCyl(M.steel, 219.32, 2.20, 196.51, 0.12, 3.20); // whip W6
    addSphere(M.neonGreen, 219.32, 3.80, 196.51, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 219.32, 0.70, 196.51, 0.40, 0.30); // base B6
    addCyl(M.steel, 219.32, 2.75, 196.51, 0.12, 4.30); // whip W7
    addSphere(M.neonGreen, 219.32, 4.90, 196.51, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 219.32, 0.70, 196.51, 0.40, 0.30); // base B7
    addBox(M.steel, 219.32, 1.10, 196.51, 4.20, 0.08, 0.08, 0);
    if (DETAIL >= 2) {
    addBox(M.steel, 219.32, 2.20, 196.51, 0.05, 3.40, 0.05, 0); // guy G0
    addBox(M.steel, 219.32, 2.20, 196.51, 0.05, 3.40, 0.05, 90); // guy G1
    addBox(M.steel, 219.32, 2.20, 196.51, 0.05, 3.40, 0.05, 180); // guy G2
    addBox(M.steel, 219.32, 2.20, 196.51, 0.05, 3.40, 0.05, 270); // guy G3
    addSphere(M.lampGlow, 219.32, 4.90, 196.51, 0.12, 0.12, 0.12);
    addBox(M.signalHousing, 219.32, 0.95, 196.51, 1.20, 0.50, 0.80, 0);
    }
  }
  if (!skip(256.05, 192.10)) { // antenna V1 S81
    placed++;
    addBox(M.concrete, 256.05, 0.25, 192.10, 5.20, 0.50, 5.20, 270, true);
    addBox(M.asphalt, 256.05, 0.55, 192.10, 4.60, 0.10, 4.60, 270);
    addCyl(M.concrete, 256.05, 1.10, 192.10, 0.70, 1.20); // pedestal P0
    addCyl(M.steel, 256.05, 2.30, 192.10, 1.90, 0.18); // dish D0 tilt 15
    addCyl(M.steel, 256.05, 2.75, 192.10, 0.08, 0.90); // feed F0
    addSphere(M.neonOrange, 256.05, 3.25, 192.10, 0.10, 0.10, 0.10);
    addCyl(M.concrete, 256.05, 1.10, 192.10, 0.70, 1.20); // pedestal P1
    addCyl(M.steel, 256.05, 2.30, 192.10, 1.90, 0.18); // dish D1 tilt 30
    addCyl(M.steel, 256.05, 2.75, 192.10, 0.08, 0.90); // feed F1
    addSphere(M.neonOrange, 256.05, 3.25, 192.10, 0.10, 0.10, 0.10);
    addCyl(M.concrete, 256.05, 1.10, 192.10, 0.70, 1.20); // pedestal P2
    addCyl(M.steel, 256.05, 2.30, 192.10, 1.90, 0.18); // dish D2 tilt 45
    addCyl(M.steel, 256.05, 2.75, 192.10, 0.08, 0.90); // feed F2
    addSphere(M.neonOrange, 256.05, 3.25, 192.10, 0.10, 0.10, 0.10);
    addCyl(M.concrete, 256.05, 1.10, 192.10, 0.70, 1.20); // pedestal P3
    addCyl(M.steel, 256.05, 2.30, 192.10, 1.90, 0.18); // dish D3 tilt 60
    addCyl(M.steel, 256.05, 2.75, 192.10, 0.08, 0.90); // feed F3
    addSphere(M.neonOrange, 256.05, 3.25, 192.10, 0.10, 0.10, 0.10);
    addBox(M.signalHousing, 256.05, 0.90, 192.10, 1.60, 0.60, 1.00, 270, true);
    if (DETAIL >= 2) {
    addBox(M.steel, 256.05, 1.70, 192.10, 0.10, 0.60, 0.10, 0); // strut S0
    addBox(M.steel, 256.05, 1.70, 192.10, 0.10, 0.60, 0.10, 90); // strut S1
    addBox(M.steel, 256.05, 1.70, 192.10, 0.10, 0.60, 0.10, 180); // strut S2
    addBox(M.steel, 256.05, 1.70, 192.10, 0.10, 0.60, 0.10, 270); // strut S3
    addCyl(M.lampGlow, 256.05, 1.30, 192.10, 0.30, 0.12);
    addBox(M.steel, 256.05, 0.62, 192.10, 4.80, 0.08, 4.80, 270);
    }
  }
  if (!skip(293.92, 192.91)) { // antenna V2 S82
    placed++;
    addBox(M.concrete, 293.92, 0.25, 192.91, 5.20, 0.50, 5.20, 270, true);
    addBox(M.asphalt, 293.92, 0.55, 192.91, 4.60, 0.10, 4.60, 270);
    addBox(M.steel, 293.92, 1.20, 192.91, 1.00, 1.20, 1.00, 270, true);
    addBox(M.steel, 293.92, 2.20, 192.91, 0.72, 1.50, 0.72, 270); // shaft T0
    addBox(M.steel, 293.92, 2.20, 192.91, 1.00, 0.10, 0.10, 270);
    addBox(M.steel, 293.92, 2.20, 192.91, 0.10, 0.10, 1.00, 270);
    addBox(M.steel, 293.92, 3.70, 192.91, 0.72, 1.50, 0.72, 270); // shaft T1
    addBox(M.steel, 293.92, 3.70, 192.91, 1.00, 0.10, 0.10, 270);
    addBox(M.steel, 293.92, 3.70, 192.91, 0.10, 0.10, 1.00, 270);
    addBox(M.steel, 293.92, 5.20, 192.91, 0.72, 1.50, 0.72, 270); // shaft T2
    addBox(M.steel, 293.92, 5.20, 192.91, 1.00, 0.10, 0.10, 270);
    addBox(M.steel, 293.92, 5.20, 192.91, 0.10, 0.10, 1.00, 270);
    addBox(M.steel, 293.92, 6.70, 192.91, 0.72, 1.50, 0.72, 270); // shaft T3
    addBox(M.steel, 293.92, 6.70, 192.91, 1.00, 0.10, 0.10, 270);
    addBox(M.steel, 293.92, 6.70, 192.91, 0.10, 0.10, 1.00, 270);
    addBox(M.steel, 293.92, 8.20, 192.91, 0.72, 1.50, 0.72, 270); // shaft T4
    addBox(M.steel, 293.92, 8.20, 192.91, 1.00, 0.10, 0.10, 270);
    addBox(M.steel, 293.92, 8.20, 192.91, 0.10, 0.10, 1.00, 270);
    addBox(M.steel, 293.92, 9.20, 192.91, 1.60, 0.14, 1.60, 270); // platform
    addCyl(M.steel, 293.92, 10.10, 192.91, 0.10, 1.80); // top whip
    addSphere(M.neonPurple, 293.92, 11.05, 192.91, 0.14, 0.14, 0.14); // beacon
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, 293.92, 2.20, 192.91, 0.07, 0.07, 0.07); // marker K0
    addSphere(M.lampGlow, 293.92, 3.70, 192.91, 0.07, 0.07, 0.07); // marker K1
    addSphere(M.lampGlow, 293.92, 5.20, 192.91, 0.07, 0.07, 0.07); // marker K2
    addSphere(M.lampGlow, 293.92, 6.70, 192.91, 0.07, 0.07, 0.07); // marker K3
    addSphere(M.lampGlow, 293.92, 8.20, 192.91, 0.07, 0.07, 0.07); // marker K4
    addBox(M.signalHousing, 293.92, 9.45, 192.91, 0.70, 0.40, 0.70, 270);
    if (DETAIL >= 3) {
    addBox(M.steel, 293.92, 9.20, 192.91, 1.70, 0.08, 0.08, 270);
    addBox(M.steel, 293.92, 9.20, 192.91, 0.08, 0.08, 1.70, 270);
    }
    }
  }
  if (!skip(332.32, 198.44)) { // antenna V3 S83
    placed++;
    addBox(M.concrete, 332.32, 0.25, 198.44, 5.20, 0.50, 5.20, 270, true);
    addBox(M.asphalt, 332.32, 0.55, 198.44, 4.60, 0.10, 4.60, 270);
    addCyl(M.steel, 332.32, 1.80, 198.44, 0.14, 2.40); // mast Y0
    addBox(M.steel, 332.32, 2.40, 198.44, 1.60, 0.08, 0.08, 270); // boom Y0
    addBox(M.steel, 332.32, 2.40, 198.44, 0.05, 0.05, 1.20, 270); // element Y0E0
    addBox(M.steel, 332.32, 2.40, 198.44, 0.05, 0.05, 1.05, 270); // element Y0E1
    addBox(M.steel, 332.32, 2.40, 198.44, 0.05, 0.05, 0.90, 270); // element Y0E2
    addBox(M.steel, 332.32, 2.40, 198.44, 0.05, 0.05, 0.75, 270); // element Y0E3
    addSphere(M.neonCyan, 332.32, 2.55, 198.44, 0.08, 0.08, 0.08);
    addCyl(M.steel, 332.32, 2.20, 198.44, 0.14, 3.20); // mast Y1
    addBox(M.steel, 332.32, 3.20, 198.44, 1.60, 0.08, 0.08, 270); // boom Y1
    addBox(M.steel, 332.32, 3.20, 198.44, 0.05, 0.05, 1.20, 270); // element Y1E0
    addBox(M.steel, 332.32, 3.20, 198.44, 0.05, 0.05, 1.05, 270); // element Y1E1
    addBox(M.steel, 332.32, 3.20, 198.44, 0.05, 0.05, 0.90, 270); // element Y1E2
    addBox(M.steel, 332.32, 3.20, 198.44, 0.05, 0.05, 0.75, 270); // element Y1E3
    addSphere(M.neonCyan, 332.32, 3.35, 198.44, 0.08, 0.08, 0.08);
    addCyl(M.steel, 332.32, 1.80, 198.44, 0.14, 2.40); // mast Y2
    addBox(M.steel, 332.32, 2.40, 198.44, 1.60, 0.08, 0.08, 270); // boom Y2
    addBox(M.steel, 332.32, 2.40, 198.44, 0.05, 0.05, 1.20, 270); // element Y2E0
    addBox(M.steel, 332.32, 2.40, 198.44, 0.05, 0.05, 1.05, 270); // element Y2E1
    addBox(M.steel, 332.32, 2.40, 198.44, 0.05, 0.05, 0.90, 270); // element Y2E2
    addBox(M.steel, 332.32, 2.40, 198.44, 0.05, 0.05, 0.75, 270); // element Y2E3
    addSphere(M.neonCyan, 332.32, 2.55, 198.44, 0.08, 0.08, 0.08);
    addCyl(M.steel, 332.32, 2.20, 198.44, 0.14, 3.20); // mast Y3
    addBox(M.steel, 332.32, 3.20, 198.44, 1.60, 0.08, 0.08, 270); // boom Y3
    addBox(M.steel, 332.32, 3.20, 198.44, 0.05, 0.05, 1.20, 270); // element Y3E0
    addBox(M.steel, 332.32, 3.20, 198.44, 0.05, 0.05, 1.05, 270); // element Y3E1
    addBox(M.steel, 332.32, 3.20, 198.44, 0.05, 0.05, 0.90, 270); // element Y3E2
    addBox(M.steel, 332.32, 3.20, 198.44, 0.05, 0.05, 0.75, 270); // element Y3E3
    addSphere(M.neonCyan, 332.32, 3.35, 198.44, 0.08, 0.08, 0.08);
    addCyl(M.steel, 332.32, 1.80, 198.44, 0.14, 2.40); // mast Y4
    addBox(M.steel, 332.32, 2.40, 198.44, 1.60, 0.08, 0.08, 270); // boom Y4
    addBox(M.steel, 332.32, 2.40, 198.44, 0.05, 0.05, 1.20, 270); // element Y4E0
    addBox(M.steel, 332.32, 2.40, 198.44, 0.05, 0.05, 1.05, 270); // element Y4E1
    addBox(M.steel, 332.32, 2.40, 198.44, 0.05, 0.05, 0.90, 270); // element Y4E2
    addBox(M.steel, 332.32, 2.40, 198.44, 0.05, 0.05, 0.75, 270); // element Y4E3
    addSphere(M.neonCyan, 332.32, 2.55, 198.44, 0.08, 0.08, 0.08);
    if (DETAIL >= 2) {
    addBox(M.signalHousing, 332.32, 0.95, 198.44, 2.40, 0.50, 1.00, 270, true);
    addCyl(M.concrete, 332.32, 0.70, 198.44, 0.36, 0.30); // foot Y0
    addCyl(M.concrete, 332.32, 0.70, 198.44, 0.36, 0.30); // foot Y1
    addCyl(M.concrete, 332.32, 0.70, 198.44, 0.36, 0.30); // foot Y2
    addCyl(M.concrete, 332.32, 0.70, 198.44, 0.36, 0.30); // foot Y3
    addCyl(M.concrete, 332.32, 0.70, 198.44, 0.36, 0.30); // foot Y4
    trackGlow(addBox(M.lampGlow, 332.32, 1.35, 198.44, 2.50, 0.10, 0.12, 270));
    }
  }
  if (!skip(377.21, 198.31)) { // antenna V4 S84
    placed++;
    addBox(M.concrete, 377.21, 0.25, 198.31, 5.20, 0.50, 5.20, 180, true);
    addBox(M.asphalt, 377.21, 0.55, 198.31, 4.60, 0.10, 4.60, 180);
    addBox(M.steel, 377.21, 1.50, 198.31, 0.80, 2.00, 0.80, 180, true); // tower H0
    addCyl(M.marble, 377.21, 2.90, 198.31, 1.40, 1.00); // drum H0
    addBox(M.steel, 377.21, 2.90, 198.31, 1.60, 0.30, 0.30, 90); // horn H0
    addBox(M.steel, 377.21, 2.20, 198.31, 0.16, 1.40, 0.16, 180); // waveguide H0
    addSphere(M.neonGold, 377.21, 3.55, 198.31, 0.10, 0.10, 0.10);
    addBox(M.steel, 377.21, 1.50, 198.31, 0.80, 2.00, 0.80, 180, true); // tower H1
    addCyl(M.marble, 377.21, 2.90, 198.31, 1.40, 1.00); // drum H1
    addBox(M.steel, 377.21, 2.90, 198.31, 1.60, 0.30, 0.30, 90); // horn H1
    addBox(M.steel, 377.21, 2.20, 198.31, 0.16, 1.40, 0.16, 180); // waveguide H1
    addSphere(M.neonGold, 377.21, 3.55, 198.31, 0.10, 0.10, 0.10);
    addBox(M.steel, 377.21, 1.50, 198.31, 3.60, 0.12, 0.30, 180); // crossarm
    if (DETAIL >= 2) {
    addBox(M.signalHousing, 377.21, 0.85, 198.31, 0.90, 0.40, 0.60, 180); // cabinet H0
    addBox(M.signalHousing, 377.21, 0.85, 198.31, 0.90, 0.40, 0.60, 180); // cabinet H1
    addCyl(M.lampGlow, 377.21, 3.60, 198.31, 0.24, 0.14);
    if (DETAIL >= 3) {
    addBox(M.steel, 377.21, 0.62, 198.31, 4.40, 0.10, 4.40, 180);
    addSphere(M.neonGold, 377.21, 0.80, 198.31, 0.07, 0.07, 0.07);
    }
    }
  }
  if (!skip(403.87, 192.38)) { // antenna V0 S85
    placed++;
    addBox(M.concrete, 403.87, 0.25, 192.38, 5.20, 0.50, 5.20, 90, true);
    addBox(M.asphalt, 403.87, 0.55, 192.38, 4.60, 0.10, 4.60, 90);
    addCyl(M.steel, 403.87, 2.20, 192.38, 0.12, 3.20); // whip W0
    addSphere(M.neonPink, 403.87, 3.80, 192.38, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 403.87, 0.70, 192.38, 0.40, 0.30); // base B0
    addCyl(M.steel, 403.87, 2.75, 192.38, 0.12, 4.30); // whip W1
    addSphere(M.neonPink, 403.87, 4.90, 192.38, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 403.87, 0.70, 192.38, 0.40, 0.30); // base B1
    addCyl(M.steel, 403.87, 3.30, 192.38, 0.12, 5.40); // whip W2
    addSphere(M.neonPink, 403.87, 6.00, 192.38, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 403.87, 0.70, 192.38, 0.40, 0.30); // base B2
    addCyl(M.steel, 403.87, 2.20, 192.38, 0.12, 3.20); // whip W3
    addSphere(M.neonPink, 403.87, 3.80, 192.38, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 403.87, 0.70, 192.38, 0.40, 0.30); // base B3
    addCyl(M.steel, 403.87, 2.75, 192.38, 0.12, 4.30); // whip W4
    addSphere(M.neonPink, 403.87, 4.90, 192.38, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 403.87, 0.70, 192.38, 0.40, 0.30); // base B4
    addCyl(M.steel, 403.87, 3.30, 192.38, 0.12, 5.40); // whip W5
    addSphere(M.neonPink, 403.87, 6.00, 192.38, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 403.87, 0.70, 192.38, 0.40, 0.30); // base B5
    addCyl(M.steel, 403.87, 2.20, 192.38, 0.12, 3.20); // whip W6
    addSphere(M.neonPink, 403.87, 3.80, 192.38, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 403.87, 0.70, 192.38, 0.40, 0.30); // base B6
    addCyl(M.steel, 403.87, 2.75, 192.38, 0.12, 4.30); // whip W7
    addSphere(M.neonPink, 403.87, 4.90, 192.38, 0.09, 0.09, 0.09);
    addCyl(M.concrete, 403.87, 0.70, 192.38, 0.40, 0.30); // base B7
    addBox(M.steel, 403.87, 1.10, 192.38, 4.20, 0.08, 0.08, 90);
    if (DETAIL >= 2) {
    addBox(M.steel, 403.87, 2.20, 192.38, 0.05, 3.40, 0.05, 0); // guy G0
    addBox(M.steel, 403.87, 2.20, 192.38, 0.05, 3.40, 0.05, 90); // guy G1
    addBox(M.steel, 403.87, 2.20, 192.38, 0.05, 3.40, 0.05, 180); // guy G2
    addBox(M.steel, 403.87, 2.20, 192.38, 0.05, 3.40, 0.05, 270); // guy G3
    addSphere(M.lampGlow, 403.87, 4.90, 192.38, 0.12, 0.12, 0.12);
    addBox(M.signalHousing, 403.87, 0.95, 192.38, 1.20, 0.50, 0.80, 90);
    }
  }
  if (!skip(446.87, 194.15)) { // antenna V1 S86
    placed++;
    addBox(M.concrete, 446.87, 0.25, 194.15, 5.20, 0.50, 5.20, 90, true);
    addBox(M.asphalt, 446.87, 0.55, 194.15, 4.60, 0.10, 4.60, 90);
    addCyl(M.concrete, 446.87, 1.10, 194.15, 0.70, 1.20); // pedestal P0
    addCyl(M.steel, 446.87, 2.30, 194.15, 1.90, 0.18); // dish D0 tilt 15
    addCyl(M.steel, 446.87, 2.75, 194.15, 0.08, 0.90); // feed F0
    addSphere(M.neonGreen, 446.87, 3.25, 194.15, 0.10, 0.10, 0.10);
    addCyl(M.concrete, 446.87, 1.10, 194.15, 0.70, 1.20); // pedestal P1
    addCyl(M.steel, 446.87, 2.30, 194.15, 1.90, 0.18); // dish D1 tilt 30
    addCyl(M.steel, 446.87, 2.75, 194.15, 0.08, 0.90); // feed F1
    addSphere(M.neonGreen, 446.87, 3.25, 194.15, 0.10, 0.10, 0.10);
    addCyl(M.concrete, 446.87, 1.10, 194.15, 0.70, 1.20); // pedestal P2
    addCyl(M.steel, 446.87, 2.30, 194.15, 1.90, 0.18); // dish D2 tilt 45
    addCyl(M.steel, 446.87, 2.75, 194.15, 0.08, 0.90); // feed F2
    addSphere(M.neonGreen, 446.87, 3.25, 194.15, 0.10, 0.10, 0.10);
    addCyl(M.concrete, 446.87, 1.10, 194.15, 0.70, 1.20); // pedestal P3
    addCyl(M.steel, 446.87, 2.30, 194.15, 1.90, 0.18); // dish D3 tilt 60
    addCyl(M.steel, 446.87, 2.75, 194.15, 0.08, 0.90); // feed F3
    addSphere(M.neonGreen, 446.87, 3.25, 194.15, 0.10, 0.10, 0.10);
    addBox(M.signalHousing, 446.87, 0.90, 194.15, 1.60, 0.60, 1.00, 90, true);
    if (DETAIL >= 2) {
    addBox(M.steel, 446.87, 1.70, 194.15, 0.10, 0.60, 0.10, 0); // strut S0
    addBox(M.steel, 446.87, 1.70, 194.15, 0.10, 0.60, 0.10, 90); // strut S1
    addBox(M.steel, 446.87, 1.70, 194.15, 0.10, 0.60, 0.10, 180); // strut S2
    addBox(M.steel, 446.87, 1.70, 194.15, 0.10, 0.60, 0.10, 270); // strut S3
    addCyl(M.lampGlow, 446.87, 1.30, 194.15, 0.30, 0.12);
    addBox(M.steel, 446.87, 0.62, 194.15, 4.80, 0.08, 4.80, 90);
    }
  }
  if (!skip(495.76, 194.95)) { // antenna V2 S87
    placed++;
    addBox(M.concrete, 495.76, 0.25, 194.95, 5.20, 0.50, 5.20, 0, true);
    addBox(M.asphalt, 495.76, 0.55, 194.95, 4.60, 0.10, 4.60, 0);
    addBox(M.steel, 495.76, 1.20, 194.95, 1.00, 1.20, 1.00, 0, true);
    addBox(M.steel, 495.76, 2.20, 194.95, 0.72, 1.50, 0.72, 0); // shaft T0
    addBox(M.steel, 495.76, 2.20, 194.95, 1.00, 0.10, 0.10, 0);
    addBox(M.steel, 495.76, 2.20, 194.95, 0.10, 0.10, 1.00, 0);
    addBox(M.steel, 495.76, 3.70, 194.95, 0.72, 1.50, 0.72, 0); // shaft T1
    addBox(M.steel, 495.76, 3.70, 194.95, 1.00, 0.10, 0.10, 0);
    addBox(M.steel, 495.76, 3.70, 194.95, 0.10, 0.10, 1.00, 0);
    addBox(M.steel, 495.76, 5.20, 194.95, 0.72, 1.50, 0.72, 0); // shaft T2
    addBox(M.steel, 495.76, 5.20, 194.95, 1.00, 0.10, 0.10, 0);
    addBox(M.steel, 495.76, 5.20, 194.95, 0.10, 0.10, 1.00, 0);
    addBox(M.steel, 495.76, 6.70, 194.95, 0.72, 1.50, 0.72, 0); // shaft T3
    addBox(M.steel, 495.76, 6.70, 194.95, 1.00, 0.10, 0.10, 0);
    addBox(M.steel, 495.76, 6.70, 194.95, 0.10, 0.10, 1.00, 0);
    addBox(M.steel, 495.76, 8.20, 194.95, 0.72, 1.50, 0.72, 0); // shaft T4
    addBox(M.steel, 495.76, 8.20, 194.95, 1.00, 0.10, 0.10, 0);
    addBox(M.steel, 495.76, 8.20, 194.95, 0.10, 0.10, 1.00, 0);
    addBox(M.steel, 495.76, 9.20, 194.95, 1.60, 0.14, 1.60, 0); // platform
    addCyl(M.steel, 495.76, 10.10, 194.95, 0.10, 1.80); // top whip
    addSphere(M.neonOrange, 495.76, 11.05, 194.95, 0.14, 0.14, 0.14); // beacon
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, 495.76, 2.20, 194.95, 0.07, 0.07, 0.07); // marker K0
    addSphere(M.lampGlow, 495.76, 3.70, 194.95, 0.07, 0.07, 0.07); // marker K1
    addSphere(M.lampGlow, 495.76, 5.20, 194.95, 0.07, 0.07, 0.07); // marker K2
    addSphere(M.lampGlow, 495.76, 6.70, 194.95, 0.07, 0.07, 0.07); // marker K3
    addSphere(M.lampGlow, 495.76, 8.20, 194.95, 0.07, 0.07, 0.07); // marker K4
    addBox(M.signalHousing, 495.76, 9.45, 194.95, 0.70, 0.40, 0.70, 0);
    if (DETAIL >= 3) {
    addBox(M.steel, 495.76, 9.20, 194.95, 1.70, 0.08, 0.08, 0);
    addBox(M.steel, 495.76, 9.20, 194.95, 0.08, 0.08, 1.70, 0);
    }
    }
  }
  if (!skip(526.73, 198.01)) { // antenna V3 S88
    placed++;
    addBox(M.concrete, 526.73, 0.25, 198.01, 5.20, 0.50, 5.20, 90, true);
    addBox(M.asphalt, 526.73, 0.55, 198.01, 4.60, 0.10, 4.60, 90);
    addCyl(M.steel, 526.73, 1.80, 198.01, 0.14, 2.40); // mast Y0
    addBox(M.steel, 526.73, 2.40, 198.01, 1.60, 0.08, 0.08, 90); // boom Y0
    addBox(M.steel, 526.73, 2.40, 198.01, 0.05, 0.05, 1.20, 90); // element Y0E0
    addBox(M.steel, 526.73, 2.40, 198.01, 0.05, 0.05, 1.05, 90); // element Y0E1
    addBox(M.steel, 526.73, 2.40, 198.01, 0.05, 0.05, 0.90, 90); // element Y0E2
    addBox(M.steel, 526.73, 2.40, 198.01, 0.05, 0.05, 0.75, 90); // element Y0E3
    addSphere(M.neonPurple, 526.73, 2.55, 198.01, 0.08, 0.08, 0.08);
    addCyl(M.steel, 526.73, 2.20, 198.01, 0.14, 3.20); // mast Y1
    addBox(M.steel, 526.73, 3.20, 198.01, 1.60, 0.08, 0.08, 90); // boom Y1
    addBox(M.steel, 526.73, 3.20, 198.01, 0.05, 0.05, 1.20, 90); // element Y1E0
    addBox(M.steel, 526.73, 3.20, 198.01, 0.05, 0.05, 1.05, 90); // element Y1E1
    addBox(M.steel, 526.73, 3.20, 198.01, 0.05, 0.05, 0.90, 90); // element Y1E2
    addBox(M.steel, 526.73, 3.20, 198.01, 0.05, 0.05, 0.75, 90); // element Y1E3
    addSphere(M.neonPurple, 526.73, 3.35, 198.01, 0.08, 0.08, 0.08);
    addCyl(M.steel, 526.73, 1.80, 198.01, 0.14, 2.40); // mast Y2
    addBox(M.steel, 526.73, 2.40, 198.01, 1.60, 0.08, 0.08, 90); // boom Y2
    addBox(M.steel, 526.73, 2.40, 198.01, 0.05, 0.05, 1.20, 90); // element Y2E0
    addBox(M.steel, 526.73, 2.40, 198.01, 0.05, 0.05, 1.05, 90); // element Y2E1
    addBox(M.steel, 526.73, 2.40, 198.01, 0.05, 0.05, 0.90, 90); // element Y2E2
    addBox(M.steel, 526.73, 2.40, 198.01, 0.05, 0.05, 0.75, 90); // element Y2E3
    addSphere(M.neonPurple, 526.73, 2.55, 198.01, 0.08, 0.08, 0.08);
    addCyl(M.steel, 526.73, 2.20, 198.01, 0.14, 3.20); // mast Y3
    addBox(M.steel, 526.73, 3.20, 198.01, 1.60, 0.08, 0.08, 90); // boom Y3
    addBox(M.steel, 526.73, 3.20, 198.01, 0.05, 0.05, 1.20, 90); // element Y3E0
    addBox(M.steel, 526.73, 3.20, 198.01, 0.05, 0.05, 1.05, 90); // element Y3E1
    addBox(M.steel, 526.73, 3.20, 198.01, 0.05, 0.05, 0.90, 90); // element Y3E2
    addBox(M.steel, 526.73, 3.20, 198.01, 0.05, 0.05, 0.75, 90); // element Y3E3
    addSphere(M.neonPurple, 526.73, 3.35, 198.01, 0.08, 0.08, 0.08);
    addCyl(M.steel, 526.73, 1.80, 198.01, 0.14, 2.40); // mast Y4
    addBox(M.steel, 526.73, 2.40, 198.01, 1.60, 0.08, 0.08, 90); // boom Y4
    addBox(M.steel, 526.73, 2.40, 198.01, 0.05, 0.05, 1.20, 90); // element Y4E0
    addBox(M.steel, 526.73, 2.40, 198.01, 0.05, 0.05, 1.05, 90); // element Y4E1
    addBox(M.steel, 526.73, 2.40, 198.01, 0.05, 0.05, 0.90, 90); // element Y4E2
    addBox(M.steel, 526.73, 2.40, 198.01, 0.05, 0.05, 0.75, 90); // element Y4E3
    addSphere(M.neonPurple, 526.73, 2.55, 198.01, 0.08, 0.08, 0.08);
    if (DETAIL >= 2) {
    addBox(M.signalHousing, 526.73, 0.95, 198.01, 2.40, 0.50, 1.00, 90, true);
    addCyl(M.concrete, 526.73, 0.70, 198.01, 0.36, 0.30); // foot Y0
    addCyl(M.concrete, 526.73, 0.70, 198.01, 0.36, 0.30); // foot Y1
    addCyl(M.concrete, 526.73, 0.70, 198.01, 0.36, 0.30); // foot Y2
    addCyl(M.concrete, 526.73, 0.70, 198.01, 0.36, 0.30); // foot Y3
    addCyl(M.concrete, 526.73, 0.70, 198.01, 0.36, 0.30); // foot Y4
    trackGlow(addBox(M.lampGlow, 526.73, 1.35, 198.01, 2.50, 0.10, 0.12, 90));
    }
  }
  if (!skip(567.04, 196.96)) { // antenna V4 S89
    placed++;
    addBox(M.concrete, 567.04, 0.25, 196.96, 5.20, 0.50, 5.20, 270, true);
    addBox(M.asphalt, 567.04, 0.55, 196.96, 4.60, 0.10, 4.60, 270);
    addBox(M.steel, 567.04, 1.50, 196.96, 0.80, 2.00, 0.80, 270, true); // tower H0
    addCyl(M.marble, 567.04, 2.90, 196.96, 1.40, 1.00); // drum H0
    addBox(M.steel, 567.04, 2.90, 196.96, 1.60, 0.30, 0.30, 90); // horn H0
    addBox(M.steel, 567.04, 2.20, 196.96, 0.16, 1.40, 0.16, 270); // waveguide H0
    addSphere(M.neonCyan, 567.04, 3.55, 196.96, 0.10, 0.10, 0.10);
    addBox(M.steel, 567.04, 1.50, 196.96, 0.80, 2.00, 0.80, 270, true); // tower H1
    addCyl(M.marble, 567.04, 2.90, 196.96, 1.40, 1.00); // drum H1
    addBox(M.steel, 567.04, 2.90, 196.96, 1.60, 0.30, 0.30, 90); // horn H1
    addBox(M.steel, 567.04, 2.20, 196.96, 0.16, 1.40, 0.16, 270); // waveguide H1
    addSphere(M.neonCyan, 567.04, 3.55, 196.96, 0.10, 0.10, 0.10);
    addBox(M.steel, 567.04, 1.50, 196.96, 3.60, 0.12, 0.30, 270); // crossarm
    if (DETAIL >= 2) {
    addBox(M.signalHousing, 567.04, 0.85, 196.96, 0.90, 0.40, 0.60, 270); // cabinet H0
    addBox(M.signalHousing, 567.04, 0.85, 196.96, 0.90, 0.40, 0.60, 270); // cabinet H1
    addCyl(M.lampGlow, 567.04, 3.60, 196.96, 0.24, 0.14);
    if (DETAIL >= 3) {
    addBox(M.steel, 567.04, 0.62, 196.96, 4.40, 0.10, 4.40, 270);
    addSphere(M.neonCyan, 567.04, 0.80, 196.96, 0.07, 0.07, 0.07);
    }
    }
  }
  // ---------- MODULE 4: rooftop AC and prop clusters ----------
  if (!skip(-434.23, 261.06)) { // rooftop V0 S90
    placed++;
    addBox(M.asphalt, -434.23, 8.10, 261.06, 6.40, 0.30, 6.40, 180, true); // roof deck
    addBox(M.concrete, -434.23, 7.85, 261.06, 6.60, 0.20, 6.60, 180); // parapet base
    addBox(M.steel, -434.23, 8.70, 261.06, 0.90, 0.80, 0.90, 180); // condenser U0
    addCyl(M.steel, -434.23, 9.15, 261.06, 0.60, 0.10); // fan ring U0
    addBox(M.steel, -434.23, 8.32, 261.06, 1.00, 0.08, 1.00, 180); // curb U0
    addBox(M.steel, -434.23, 8.70, 261.06, 0.90, 0.80, 0.90, 180); // condenser U1
    addCyl(M.steel, -434.23, 9.15, 261.06, 0.60, 0.10); // fan ring U1
    addBox(M.steel, -434.23, 8.32, 261.06, 1.00, 0.08, 1.00, 180); // curb U1
    addBox(M.steel, -434.23, 8.70, 261.06, 0.90, 0.80, 0.90, 180); // condenser U2
    addCyl(M.steel, -434.23, 9.15, 261.06, 0.60, 0.10); // fan ring U2
    addBox(M.steel, -434.23, 8.32, 261.06, 1.00, 0.08, 1.00, 180); // curb U2
    addBox(M.steel, -434.23, 8.70, 261.06, 0.90, 0.80, 0.90, 180); // condenser U3
    addCyl(M.steel, -434.23, 9.15, 261.06, 0.60, 0.10); // fan ring U3
    addBox(M.steel, -434.23, 8.32, 261.06, 1.00, 0.08, 1.00, 180); // curb U3
    addBox(M.steel, -434.23, 8.70, 261.06, 0.90, 0.80, 0.90, 180); // condenser U4
    addCyl(M.steel, -434.23, 9.15, 261.06, 0.60, 0.10); // fan ring U4
    addBox(M.steel, -434.23, 8.32, 261.06, 1.00, 0.08, 1.00, 180); // curb U4
    addBox(M.steel, -434.23, 8.70, 261.06, 0.90, 0.80, 0.90, 180); // condenser U5
    addCyl(M.steel, -434.23, 9.15, 261.06, 0.60, 0.10); // fan ring U5
    addBox(M.steel, -434.23, 8.32, 261.06, 1.00, 0.08, 1.00, 180); // curb U5
    addCyl(M.steel, -434.23, 8.60, 261.06, 0.16, 5.60); // refrigerant main
    addBox(M.concrete, -434.23, 8.35, 261.06, 6.00, 0.12, 0.30, 180); // pipe sleeper
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, -434.23, 9.22, 261.06, 0.06, 0.06, 0.06); // status LED D0
    addSphere(M.lampGlow, -434.23, 9.22, 261.06, 0.06, 0.06, 0.06); // status LED D1
    addSphere(M.lampGlow, -434.23, 9.22, 261.06, 0.06, 0.06, 0.06); // status LED D2
    addSphere(M.lampGlow, -434.23, 9.22, 261.06, 0.06, 0.06, 0.06); // status LED D3
    addSphere(M.lampGlow, -434.23, 9.22, 261.06, 0.06, 0.06, 0.06); // status LED D4
    addSphere(M.lampGlow, -434.23, 9.22, 261.06, 0.06, 0.06, 0.06); // status LED D5
    addBox(M.signalHousing, -434.23, 8.65, 261.06, 0.70, 0.60, 0.50, 180);
    addCyl(M.steel, -434.23, 8.90, 261.06, 0.10, 1.40); // vent stub
    }
  }
  if (!skip(-404.93, 267.65)) { // rooftop V1 S91
    placed++;
    addBox(M.blastPad, -404.93, 8.10, 267.65, 6.40, 0.30, 6.40, 270, true); // roof deck
    addBox(M.concrete, -404.93, 7.85, 267.65, 6.60, 0.20, 6.60, 270); // parapet base
    addBox(M.steel, -404.93, 8.85, 267.65, 5.20, 0.70, 0.70, 270, true); // trunk
    addBox(M.steel, -404.93, 8.85, 267.65, 0.45, 0.45, 2.20, 270); // branch B0
    addBox(M.steel, -404.93, 9.20, 267.65, 0.55, 0.12, 0.55, 270); // damper B0
    addCyl(M.steel, -404.93, 9.45, 267.65, 0.30, 0.50); // cap B0
    addBox(M.steel, -404.93, 8.85, 267.65, 0.45, 0.45, 2.20, 270); // branch B1
    addBox(M.steel, -404.93, 9.20, 267.65, 0.55, 0.12, 0.55, 270); // damper B1
    addCyl(M.steel, -404.93, 9.45, 267.65, 0.30, 0.50); // cap B1
    addBox(M.steel, -404.93, 8.85, 267.65, 0.45, 0.45, 2.20, 270); // branch B2
    addBox(M.steel, -404.93, 9.20, 267.65, 0.55, 0.12, 0.55, 270); // damper B2
    addCyl(M.steel, -404.93, 9.45, 267.65, 0.30, 0.50); // cap B2
    addBox(M.steel, -404.93, 8.85, 267.65, 0.45, 0.45, 2.20, 270); // branch B3
    addBox(M.steel, -404.93, 9.20, 267.65, 0.55, 0.12, 0.55, 270); // damper B3
    addCyl(M.steel, -404.93, 9.45, 267.65, 0.30, 0.50); // cap B3
    addBox(M.steel, -404.93, 8.85, 267.65, 0.45, 0.45, 2.20, 270); // branch B4
    addBox(M.steel, -404.93, 9.20, 267.65, 0.55, 0.12, 0.55, 270); // damper B4
    addCyl(M.steel, -404.93, 9.45, 267.65, 0.30, 0.50); // cap B4
    addBox(M.steel, -404.93, 8.40, 267.65, 0.90, 0.30, 0.90, 270); // plinth
    if (DETAIL >= 2) {
    trackGlow(addBox(M.lampGlow, -404.93, 9.55, 267.65, 0.08, 0.08, 0.08, 270));
    trackGlow(addBox(M.lampGlow, -404.93, 9.55, 267.65, 0.08, 0.08, 0.08, 270));
    trackGlow(addBox(M.lampGlow, -404.93, 9.55, 267.65, 0.08, 0.08, 0.08, 270));
    trackGlow(addBox(M.lampGlow, -404.93, 9.55, 267.65, 0.08, 0.08, 0.08, 270));
    trackGlow(addBox(M.lampGlow, -404.93, 9.55, 267.65, 0.08, 0.08, 0.08, 270));
    addBox(M.concrete, -404.93, 8.32, 267.65, 5.60, 0.10, 1.10, 270);
    }
  }
  if (!skip(-378.69, 266.31)) { // rooftop V2 S92
    placed++;
    addBox(M.asphalt, -378.69, 8.10, 266.31, 6.40, 0.30, 6.40, 0, true); // roof deck
    addBox(M.concrete, -378.69, 7.85, 266.31, 6.60, 0.20, 6.60, 0); // parapet base
    addCyl(M.trunk, -378.69, 9.60, 266.31, 1.50, 2.20); // tank T0
    addCyl(M.marbleDark, -378.69, 10.80, 266.31, 1.60, 0.18); // lid T0
    addBox(M.steel, -378.69, 8.55, 266.31, 0.12, 1.40, 0.12, 0); // leg T0L0
    addBox(M.steel, -378.69, 8.55, 266.31, 0.12, 1.40, 0.12, 90); // leg T0L1
    addBox(M.steel, -378.69, 8.55, 266.31, 0.12, 1.40, 0.12, 180); // leg T0L2
    addBox(M.steel, -378.69, 8.55, 266.31, 0.12, 1.40, 0.12, 270); // leg T0L3
    addBox(M.steel, -378.69, 9.60, 266.31, 0.10, 2.40, 0.30, 0); // ladder T0
    addCyl(M.trunk, -378.69, 9.60, 266.31, 1.50, 2.20); // tank T1
    addCyl(M.marbleDark, -378.69, 10.80, 266.31, 1.60, 0.18); // lid T1
    addBox(M.steel, -378.69, 8.55, 266.31, 0.12, 1.40, 0.12, 0); // leg T1L0
    addBox(M.steel, -378.69, 8.55, 266.31, 0.12, 1.40, 0.12, 90); // leg T1L1
    addBox(M.steel, -378.69, 8.55, 266.31, 0.12, 1.40, 0.12, 180); // leg T1L2
    addBox(M.steel, -378.69, 8.55, 266.31, 0.12, 1.40, 0.12, 270); // leg T1L3
    addBox(M.steel, -378.69, 9.60, 266.31, 0.10, 2.40, 0.30, 0); // ladder T1
    addCyl(M.trunk, -378.69, 9.60, 266.31, 1.50, 2.20); // tank T2
    addCyl(M.marbleDark, -378.69, 10.80, 266.31, 1.60, 0.18); // lid T2
    addBox(M.steel, -378.69, 8.55, 266.31, 0.12, 1.40, 0.12, 0); // leg T2L0
    addBox(M.steel, -378.69, 8.55, 266.31, 0.12, 1.40, 0.12, 90); // leg T2L1
    addBox(M.steel, -378.69, 8.55, 266.31, 0.12, 1.40, 0.12, 180); // leg T2L2
    addBox(M.steel, -378.69, 8.55, 266.31, 0.12, 1.40, 0.12, 270); // leg T2L3
    addBox(M.steel, -378.69, 9.60, 266.31, 0.10, 2.40, 0.30, 0); // ladder T2
    addBox(M.steel, -378.69, 8.45, 266.31, 6.20, 0.10, 0.10, 0); // rail N
    addBox(M.steel, -378.69, 8.45, 266.31, 0.10, 0.10, 6.20, 0); // rail E
    if (DETAIL >= 2) {
    addBox(M.steel, -378.69, 8.90, 266.31, 0.08, 0.90, 0.08, 0); // baluster Q0
    addBox(M.steel, -378.69, 8.90, 266.31, 0.08, 0.90, 0.08, 45); // baluster Q1
    addBox(M.steel, -378.69, 8.90, 266.31, 0.08, 0.90, 0.08, 90); // baluster Q2
    addBox(M.steel, -378.69, 8.90, 266.31, 0.08, 0.90, 0.08, 135); // baluster Q3
    addBox(M.steel, -378.69, 8.90, 266.31, 0.08, 0.90, 0.08, 180); // baluster Q4
    addBox(M.steel, -378.69, 8.90, 266.31, 0.08, 0.90, 0.08, 225); // baluster Q5
    addBox(M.steel, -378.69, 8.90, 266.31, 0.08, 0.90, 0.08, 270); // baluster Q6
    addBox(M.steel, -378.69, 8.90, 266.31, 0.08, 0.90, 0.08, 315); // baluster Q7
    addSphere(M.lampGlow, -378.69, 11.00, 266.31, 0.10, 0.10, 0.10);
    addBox(M.foliage, -378.69, 8.50, 266.31, 0.90, 0.50, 0.90, 0); // sedum patch
    }
  }
  if (!skip(-347.83, 265.51)) { // rooftop V3 S93
    placed++;
    addBox(M.blastPad, -347.83, 8.10, 265.51, 6.40, 0.30, 6.40, 0, true); // roof deck
    addBox(M.concrete, -347.83, 7.85, 265.51, 6.60, 0.20, 6.60, 0); // parapet base
    addBox(M.concrete, -347.83, 9.00, 265.51, 2.40, 1.80, 2.00, 0, true); // overrun
    addBox(M.steel, -347.83, 10.00, 265.51, 2.60, 0.16, 2.20, 0); // overrun cap
    addBox(M.concrete, -347.83, 8.80, 265.51, 1.80, 1.40, 2.60, 0, true); // bulkhead
    addBox(M.glassDark, -347.83, 8.90, 265.51, 1.20, 0.70, 0.14, 0); // bulkhead window
    addBox(M.steel, -347.83, 9.55, 265.51, 2.00, 0.14, 2.80, 0); // bulkhead cap
    addBox(M.steel, -347.83, 8.70, 265.51, 0.09, 1.00, 0.09, 0); // post P0
    addBox(M.steel, -347.83, 8.70, 265.51, 0.09, 1.00, 0.09, 60); // post P1
    addBox(M.steel, -347.83, 8.70, 265.51, 0.09, 1.00, 0.09, 120); // post P2
    addBox(M.steel, -347.83, 8.70, 265.51, 0.09, 1.00, 0.09, 180); // post P3
    addBox(M.steel, -347.83, 8.70, 265.51, 0.09, 1.00, 0.09, 240); // post P4
    addBox(M.steel, -347.83, 8.70, 265.51, 0.09, 1.00, 0.09, 300); // post P5
    addBox(M.steel, -347.83, 9.22, 265.51, 6.20, 0.08, 0.10, 0); // top rail
    if (DETAIL >= 2) {
    addBox(M.marble, -347.83, 8.32, 265.51, 1.20, 0.10, 1.20, 0); // hatch surround
    addBox(M.steel, -347.83, 8.42, 265.51, 1.00, 0.12, 1.00, 0); // hatch
    addSphere(M.lampGlow, -347.83, 10.20, 265.51, 0.09, 0.09, 0.09); // overrun lamp
    addBox(M.laneDash, -347.83, 8.28, 265.51, 0.30, 0.02, 1.80, 0); // walkway stripe W0
    addBox(M.laneDash, -347.83, 8.28, 265.51, 0.30, 0.02, 1.80, 0); // walkway stripe W1
    addBox(M.laneDash, -347.83, 8.28, 265.51, 0.30, 0.02, 1.80, 0); // walkway stripe W2
    }
  }
  if (!skip(-321.93, 264.25)) { // rooftop V4 S94
    placed++;
    addBox(M.asphalt, -321.93, 8.10, 264.25, 6.40, 0.30, 6.40, 270, true); // roof deck
    addBox(M.concrete, -321.93, 7.85, 264.25, 6.60, 0.20, 6.60, 270); // parapet base
    addCyl(M.steel, -321.93, 9.00, 264.25, 0.70, 1.40); // stack F0
    addCyl(M.steel, -321.93, 9.85, 264.25, 1.00, 0.30); // cowl F0
    addBox(M.steel, -321.93, 8.40, 264.25, 0.90, 0.30, 0.90, 270); // silencer F0
    addSphere(M.lampGlow, -321.93, 10.05, 264.25, 0.07, 0.07, 0.07); // stack lamp F0
    addCyl(M.steel, -321.93, 9.00, 264.25, 0.70, 1.40); // stack F1
    addCyl(M.steel, -321.93, 9.85, 264.25, 1.00, 0.30); // cowl F1
    addBox(M.steel, -321.93, 8.40, 264.25, 0.90, 0.30, 0.90, 270); // silencer F1
    addSphere(M.lampGlow, -321.93, 10.05, 264.25, 0.07, 0.07, 0.07); // stack lamp F1
    addCyl(M.steel, -321.93, 9.00, 264.25, 0.70, 1.40); // stack F2
    addCyl(M.steel, -321.93, 9.85, 264.25, 1.00, 0.30); // cowl F2
    addBox(M.steel, -321.93, 8.40, 264.25, 0.90, 0.30, 0.90, 270); // silencer F2
    addSphere(M.lampGlow, -321.93, 10.05, 264.25, 0.07, 0.07, 0.07); // stack lamp F2
    addCyl(M.steel, -321.93, 9.00, 264.25, 0.70, 1.40); // stack F3
    addCyl(M.steel, -321.93, 9.85, 264.25, 1.00, 0.30); // cowl F3
    addBox(M.steel, -321.93, 8.40, 264.25, 0.90, 0.30, 0.90, 270); // silencer F3
    addSphere(M.lampGlow, -321.93, 10.05, 264.25, 0.07, 0.07, 0.07); // stack lamp F3
    addBox(M.concrete, -321.93, 8.30, 264.25, 5.40, 0.12, 3.20, 270); // fan plinth
    if (DETAIL >= 2) {
    addCyl(M.steel, -321.93, 8.55, 264.25, 0.12, 0.50); // drain D0
    addCyl(M.steel, -321.93, 8.55, 264.25, 0.12, 0.50); // drain D1
    addCyl(M.steel, -321.93, 8.55, 264.25, 0.12, 0.50); // drain D2
    addCyl(M.steel, -321.93, 8.55, 264.25, 0.12, 0.50); // drain D3
    addBox(M.signalHousing, -321.93, 8.70, 264.25, 1.10, 0.70, 0.60, 270, true);
    addBox(M.steel, -321.93, 9.15, 264.25, 1.20, 0.08, 0.70, 270); // cabinet hood
    }
  }
  if (!skip(-291.65, 263.19)) { // rooftop V5 S95
    placed++;
    addBox(M.blastPad, -291.65, 8.10, 263.19, 6.40, 0.30, 6.40, 90, true); // roof deck
    addBox(M.concrete, -291.65, 7.85, 263.19, 6.60, 0.20, 6.60, 90); // parapet base
    addBox(M.trunk, -291.65, 8.70, 263.19, 1.60, 1.00, 1.20, 90, true); // coop
    addBox(M.steel, -291.65, 9.30, 263.19, 1.80, 0.12, 1.40, 90); // coop roof
    addBox(M.trunk, -291.65, 8.40, 263.19, 0.14, 0.30, 0.14, 0); // coop leg L0
    addBox(M.trunk, -291.65, 8.40, 263.19, 0.14, 0.30, 0.14, 90); // coop leg L1
    addBox(M.trunk, -291.65, 8.40, 263.19, 0.14, 0.30, 0.14, 180); // coop leg L2
    addBox(M.trunk, -291.65, 8.40, 263.19, 0.14, 0.30, 0.14, 270); // coop leg L3
    addBox(M.concrete, -291.65, 8.45, 263.19, 0.70, 0.40, 0.70, 90); // planter P0
    addBox(M.foliage, -291.65, 8.85, 263.19, 0.60, 0.40, 0.60, 90); // shrub P0
    addBox(M.concrete, -291.65, 8.45, 263.19, 0.70, 0.40, 0.70, 90); // planter P1
    addBox(M.foliage, -291.65, 8.85, 263.19, 0.60, 0.40, 0.60, 90); // shrub P1
    addBox(M.concrete, -291.65, 8.45, 263.19, 0.70, 0.40, 0.70, 90); // planter P2
    addBox(M.foliage, -291.65, 8.85, 263.19, 0.60, 0.40, 0.60, 90); // shrub P2
    addBox(M.concrete, -291.65, 8.45, 263.19, 0.70, 0.40, 0.70, 90); // planter P3
    addBox(M.foliage, -291.65, 8.85, 263.19, 0.60, 0.40, 0.60, 90); // shrub P3
    addBox(M.concrete, -291.65, 8.45, 263.19, 0.70, 0.40, 0.70, 90); // planter P4
    addBox(M.foliage, -291.65, 8.85, 263.19, 0.60, 0.40, 0.60, 90); // shrub P4
    addBox(M.trunk, -291.65, 8.60, 263.19, 2.60, 0.50, 0.80, 90, true); // bench
    addBox(M.trunk, -291.65, 9.60, 263.19, 0.14, 0.14, 3.20, 90); // pergola beam G0
    addBox(M.trunk, -291.65, 9.60, 263.19, 0.14, 0.14, 3.20, 90); // pergola beam G1
    addBox(M.trunk, -291.65, 9.60, 263.19, 0.14, 0.14, 3.20, 90); // pergola beam G2
    addBox(M.trunk, -291.65, 9.60, 263.19, 0.14, 0.14, 3.20, 90); // pergola beam G3
    if (DETAIL >= 2) {
    addBox(M.blossomGround, -291.65, 8.32, 263.19, 3.40, 0.08, 2.40, 90); // turf mat
    addSphere(M.blossom, -291.65, 9.15, 263.19, 0.14, 0.14, 0.14); // bloom Q0
    addSphere(M.blossom, -291.65, 9.15, 263.19, 0.14, 0.14, 0.14); // bloom Q1
    addSphere(M.blossom, -291.65, 9.15, 263.19, 0.14, 0.14, 0.14); // bloom Q2
    addSphere(M.blossom, -291.65, 9.15, 263.19, 0.14, 0.14, 0.14); // bloom Q3
    addSphere(M.blossom, -291.65, 9.15, 263.19, 0.14, 0.14, 0.14); // bloom Q4
    addSphere(M.lampGlow, -291.65, 9.75, 263.19, 0.10, 0.10, 0.10); // pergola lamp
    }
  }
  if (!skip(-269.00, 261.16)) { // rooftop V0 S96
    placed++;
    addBox(M.asphalt, -269.00, 8.10, 261.16, 6.40, 0.30, 6.40, 180, true); // roof deck
    addBox(M.concrete, -269.00, 7.85, 261.16, 6.60, 0.20, 6.60, 180); // parapet base
    addBox(M.steel, -269.00, 8.70, 261.16, 0.90, 0.80, 0.90, 180); // condenser U0
    addCyl(M.steel, -269.00, 9.15, 261.16, 0.60, 0.10); // fan ring U0
    addBox(M.steel, -269.00, 8.32, 261.16, 1.00, 0.08, 1.00, 180); // curb U0
    addBox(M.steel, -269.00, 8.70, 261.16, 0.90, 0.80, 0.90, 180); // condenser U1
    addCyl(M.steel, -269.00, 9.15, 261.16, 0.60, 0.10); // fan ring U1
    addBox(M.steel, -269.00, 8.32, 261.16, 1.00, 0.08, 1.00, 180); // curb U1
    addBox(M.steel, -269.00, 8.70, 261.16, 0.90, 0.80, 0.90, 180); // condenser U2
    addCyl(M.steel, -269.00, 9.15, 261.16, 0.60, 0.10); // fan ring U2
    addBox(M.steel, -269.00, 8.32, 261.16, 1.00, 0.08, 1.00, 180); // curb U2
    addBox(M.steel, -269.00, 8.70, 261.16, 0.90, 0.80, 0.90, 180); // condenser U3
    addCyl(M.steel, -269.00, 9.15, 261.16, 0.60, 0.10); // fan ring U3
    addBox(M.steel, -269.00, 8.32, 261.16, 1.00, 0.08, 1.00, 180); // curb U3
    addBox(M.steel, -269.00, 8.70, 261.16, 0.90, 0.80, 0.90, 180); // condenser U4
    addCyl(M.steel, -269.00, 9.15, 261.16, 0.60, 0.10); // fan ring U4
    addBox(M.steel, -269.00, 8.32, 261.16, 1.00, 0.08, 1.00, 180); // curb U4
    addBox(M.steel, -269.00, 8.70, 261.16, 0.90, 0.80, 0.90, 180); // condenser U5
    addCyl(M.steel, -269.00, 9.15, 261.16, 0.60, 0.10); // fan ring U5
    addBox(M.steel, -269.00, 8.32, 261.16, 1.00, 0.08, 1.00, 180); // curb U5
    addCyl(M.steel, -269.00, 8.60, 261.16, 0.16, 5.60); // refrigerant main
    addBox(M.concrete, -269.00, 8.35, 261.16, 6.00, 0.12, 0.30, 180); // pipe sleeper
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, -269.00, 9.22, 261.16, 0.06, 0.06, 0.06); // status LED D0
    addSphere(M.lampGlow, -269.00, 9.22, 261.16, 0.06, 0.06, 0.06); // status LED D1
    addSphere(M.lampGlow, -269.00, 9.22, 261.16, 0.06, 0.06, 0.06); // status LED D2
    addSphere(M.lampGlow, -269.00, 9.22, 261.16, 0.06, 0.06, 0.06); // status LED D3
    addSphere(M.lampGlow, -269.00, 9.22, 261.16, 0.06, 0.06, 0.06); // status LED D4
    addSphere(M.lampGlow, -269.00, 9.22, 261.16, 0.06, 0.06, 0.06); // status LED D5
    addBox(M.signalHousing, -269.00, 8.65, 261.16, 0.70, 0.60, 0.50, 180);
    addCyl(M.steel, -269.00, 8.90, 261.16, 0.10, 1.40); // vent stub
    }
  }
  if (!skip(-230.67, 264.48)) { // rooftop V1 S97
    placed++;
    addBox(M.blastPad, -230.67, 8.10, 264.48, 6.40, 0.30, 6.40, 180, true); // roof deck
    addBox(M.concrete, -230.67, 7.85, 264.48, 6.60, 0.20, 6.60, 180); // parapet base
    addBox(M.steel, -230.67, 8.85, 264.48, 5.20, 0.70, 0.70, 180, true); // trunk
    addBox(M.steel, -230.67, 8.85, 264.48, 0.45, 0.45, 2.20, 180); // branch B0
    addBox(M.steel, -230.67, 9.20, 264.48, 0.55, 0.12, 0.55, 180); // damper B0
    addCyl(M.steel, -230.67, 9.45, 264.48, 0.30, 0.50); // cap B0
    addBox(M.steel, -230.67, 8.85, 264.48, 0.45, 0.45, 2.20, 180); // branch B1
    addBox(M.steel, -230.67, 9.20, 264.48, 0.55, 0.12, 0.55, 180); // damper B1
    addCyl(M.steel, -230.67, 9.45, 264.48, 0.30, 0.50); // cap B1
    addBox(M.steel, -230.67, 8.85, 264.48, 0.45, 0.45, 2.20, 180); // branch B2
    addBox(M.steel, -230.67, 9.20, 264.48, 0.55, 0.12, 0.55, 180); // damper B2
    addCyl(M.steel, -230.67, 9.45, 264.48, 0.30, 0.50); // cap B2
    addBox(M.steel, -230.67, 8.85, 264.48, 0.45, 0.45, 2.20, 180); // branch B3
    addBox(M.steel, -230.67, 9.20, 264.48, 0.55, 0.12, 0.55, 180); // damper B3
    addCyl(M.steel, -230.67, 9.45, 264.48, 0.30, 0.50); // cap B3
    addBox(M.steel, -230.67, 8.85, 264.48, 0.45, 0.45, 2.20, 180); // branch B4
    addBox(M.steel, -230.67, 9.20, 264.48, 0.55, 0.12, 0.55, 180); // damper B4
    addCyl(M.steel, -230.67, 9.45, 264.48, 0.30, 0.50); // cap B4
    addBox(M.steel, -230.67, 8.40, 264.48, 0.90, 0.30, 0.90, 180); // plinth
    if (DETAIL >= 2) {
    trackGlow(addBox(M.lampGlow, -230.67, 9.55, 264.48, 0.08, 0.08, 0.08, 180));
    trackGlow(addBox(M.lampGlow, -230.67, 9.55, 264.48, 0.08, 0.08, 0.08, 180));
    trackGlow(addBox(M.lampGlow, -230.67, 9.55, 264.48, 0.08, 0.08, 0.08, 180));
    trackGlow(addBox(M.lampGlow, -230.67, 9.55, 264.48, 0.08, 0.08, 0.08, 180));
    trackGlow(addBox(M.lampGlow, -230.67, 9.55, 264.48, 0.08, 0.08, 0.08, 180));
    addBox(M.concrete, -230.67, 8.32, 264.48, 5.60, 0.10, 1.10, 180);
    }
  }
  if (!skip(-214.28, 263.74)) { // rooftop V2 S98
    placed++;
    addBox(M.asphalt, -214.28, 8.10, 263.74, 6.40, 0.30, 6.40, 270, true); // roof deck
    addBox(M.concrete, -214.28, 7.85, 263.74, 6.60, 0.20, 6.60, 270); // parapet base
    addCyl(M.trunk, -214.28, 9.60, 263.74, 1.50, 2.20); // tank T0
    addCyl(M.marbleDark, -214.28, 10.80, 263.74, 1.60, 0.18); // lid T0
    addBox(M.steel, -214.28, 8.55, 263.74, 0.12, 1.40, 0.12, 0); // leg T0L0
    addBox(M.steel, -214.28, 8.55, 263.74, 0.12, 1.40, 0.12, 90); // leg T0L1
    addBox(M.steel, -214.28, 8.55, 263.74, 0.12, 1.40, 0.12, 180); // leg T0L2
    addBox(M.steel, -214.28, 8.55, 263.74, 0.12, 1.40, 0.12, 270); // leg T0L3
    addBox(M.steel, -214.28, 9.60, 263.74, 0.10, 2.40, 0.30, 270); // ladder T0
    addCyl(M.trunk, -214.28, 9.60, 263.74, 1.50, 2.20); // tank T1
    addCyl(M.marbleDark, -214.28, 10.80, 263.74, 1.60, 0.18); // lid T1
    addBox(M.steel, -214.28, 8.55, 263.74, 0.12, 1.40, 0.12, 0); // leg T1L0
    addBox(M.steel, -214.28, 8.55, 263.74, 0.12, 1.40, 0.12, 90); // leg T1L1
    addBox(M.steel, -214.28, 8.55, 263.74, 0.12, 1.40, 0.12, 180); // leg T1L2
    addBox(M.steel, -214.28, 8.55, 263.74, 0.12, 1.40, 0.12, 270); // leg T1L3
    addBox(M.steel, -214.28, 9.60, 263.74, 0.10, 2.40, 0.30, 270); // ladder T1
    addCyl(M.trunk, -214.28, 9.60, 263.74, 1.50, 2.20); // tank T2
    addCyl(M.marbleDark, -214.28, 10.80, 263.74, 1.60, 0.18); // lid T2
    addBox(M.steel, -214.28, 8.55, 263.74, 0.12, 1.40, 0.12, 0); // leg T2L0
    addBox(M.steel, -214.28, 8.55, 263.74, 0.12, 1.40, 0.12, 90); // leg T2L1
    addBox(M.steel, -214.28, 8.55, 263.74, 0.12, 1.40, 0.12, 180); // leg T2L2
    addBox(M.steel, -214.28, 8.55, 263.74, 0.12, 1.40, 0.12, 270); // leg T2L3
    addBox(M.steel, -214.28, 9.60, 263.74, 0.10, 2.40, 0.30, 270); // ladder T2
    addBox(M.steel, -214.28, 8.45, 263.74, 6.20, 0.10, 0.10, 270); // rail N
    addBox(M.steel, -214.28, 8.45, 263.74, 0.10, 0.10, 6.20, 270); // rail E
    if (DETAIL >= 2) {
    addBox(M.steel, -214.28, 8.90, 263.74, 0.08, 0.90, 0.08, 0); // baluster Q0
    addBox(M.steel, -214.28, 8.90, 263.74, 0.08, 0.90, 0.08, 45); // baluster Q1
    addBox(M.steel, -214.28, 8.90, 263.74, 0.08, 0.90, 0.08, 90); // baluster Q2
    addBox(M.steel, -214.28, 8.90, 263.74, 0.08, 0.90, 0.08, 135); // baluster Q3
    addBox(M.steel, -214.28, 8.90, 263.74, 0.08, 0.90, 0.08, 180); // baluster Q4
    addBox(M.steel, -214.28, 8.90, 263.74, 0.08, 0.90, 0.08, 225); // baluster Q5
    addBox(M.steel, -214.28, 8.90, 263.74, 0.08, 0.90, 0.08, 270); // baluster Q6
    addBox(M.steel, -214.28, 8.90, 263.74, 0.08, 0.90, 0.08, 315); // baluster Q7
    addSphere(M.lampGlow, -214.28, 11.00, 263.74, 0.10, 0.10, 0.10);
    addBox(M.foliage, -214.28, 8.50, 263.74, 0.90, 0.50, 0.90, 270); // sedum patch
    }
  }
  if (!skip(-185.16, 267.41)) { // rooftop V3 S99
    placed++;
    addBox(M.blastPad, -185.16, 8.10, 267.41, 6.40, 0.30, 6.40, 180, true); // roof deck
    addBox(M.concrete, -185.16, 7.85, 267.41, 6.60, 0.20, 6.60, 180); // parapet base
    addBox(M.concrete, -185.16, 9.00, 267.41, 2.40, 1.80, 2.00, 180, true); // overrun
    addBox(M.steel, -185.16, 10.00, 267.41, 2.60, 0.16, 2.20, 180); // overrun cap
    addBox(M.concrete, -185.16, 8.80, 267.41, 1.80, 1.40, 2.60, 180, true); // bulkhead
    addBox(M.winGold, -185.16, 8.90, 267.41, 1.20, 0.70, 0.14, 180); // bulkhead window
    addBox(M.steel, -185.16, 9.55, 267.41, 2.00, 0.14, 2.80, 180); // bulkhead cap
    addBox(M.steel, -185.16, 8.70, 267.41, 0.09, 1.00, 0.09, 0); // post P0
    addBox(M.steel, -185.16, 8.70, 267.41, 0.09, 1.00, 0.09, 60); // post P1
    addBox(M.steel, -185.16, 8.70, 267.41, 0.09, 1.00, 0.09, 120); // post P2
    addBox(M.steel, -185.16, 8.70, 267.41, 0.09, 1.00, 0.09, 180); // post P3
    addBox(M.steel, -185.16, 8.70, 267.41, 0.09, 1.00, 0.09, 240); // post P4
    addBox(M.steel, -185.16, 8.70, 267.41, 0.09, 1.00, 0.09, 300); // post P5
    addBox(M.steel, -185.16, 9.22, 267.41, 6.20, 0.08, 0.10, 180); // top rail
    if (DETAIL >= 2) {
    addBox(M.marble, -185.16, 8.32, 267.41, 1.20, 0.10, 1.20, 180); // hatch surround
    addBox(M.steel, -185.16, 8.42, 267.41, 1.00, 0.12, 1.00, 180); // hatch
    addSphere(M.lampGlow, -185.16, 10.20, 267.41, 0.09, 0.09, 0.09); // overrun lamp
    addBox(M.laneDash, -185.16, 8.28, 267.41, 0.30, 0.02, 1.80, 180); // walkway stripe W0
    addBox(M.laneDash, -185.16, 8.28, 267.41, 0.30, 0.02, 1.80, 180); // walkway stripe W1
    addBox(M.laneDash, -185.16, 8.28, 267.41, 0.30, 0.02, 1.80, 180); // walkway stripe W2
    }
  }
  if (!skip(-150.34, 267.83)) { // rooftop V4 S100
    placed++;
    addBox(M.asphalt, -150.34, 8.10, 267.83, 6.40, 0.30, 6.40, 90, true); // roof deck
    addBox(M.concrete, -150.34, 7.85, 267.83, 6.60, 0.20, 6.60, 90); // parapet base
    addCyl(M.steel, -150.34, 9.00, 267.83, 0.70, 1.40); // stack F0
    addCyl(M.steel, -150.34, 9.85, 267.83, 1.00, 0.30); // cowl F0
    addBox(M.steel, -150.34, 8.40, 267.83, 0.90, 0.30, 0.90, 90); // silencer F0
    addSphere(M.lampGlow, -150.34, 10.05, 267.83, 0.07, 0.07, 0.07); // stack lamp F0
    addCyl(M.steel, -150.34, 9.00, 267.83, 0.70, 1.40); // stack F1
    addCyl(M.steel, -150.34, 9.85, 267.83, 1.00, 0.30); // cowl F1
    addBox(M.steel, -150.34, 8.40, 267.83, 0.90, 0.30, 0.90, 90); // silencer F1
    addSphere(M.lampGlow, -150.34, 10.05, 267.83, 0.07, 0.07, 0.07); // stack lamp F1
    addCyl(M.steel, -150.34, 9.00, 267.83, 0.70, 1.40); // stack F2
    addCyl(M.steel, -150.34, 9.85, 267.83, 1.00, 0.30); // cowl F2
    addBox(M.steel, -150.34, 8.40, 267.83, 0.90, 0.30, 0.90, 90); // silencer F2
    addSphere(M.lampGlow, -150.34, 10.05, 267.83, 0.07, 0.07, 0.07); // stack lamp F2
    addCyl(M.steel, -150.34, 9.00, 267.83, 0.70, 1.40); // stack F3
    addCyl(M.steel, -150.34, 9.85, 267.83, 1.00, 0.30); // cowl F3
    addBox(M.steel, -150.34, 8.40, 267.83, 0.90, 0.30, 0.90, 90); // silencer F3
    addSphere(M.lampGlow, -150.34, 10.05, 267.83, 0.07, 0.07, 0.07); // stack lamp F3
    addBox(M.concrete, -150.34, 8.30, 267.83, 5.40, 0.12, 3.20, 90); // fan plinth
    if (DETAIL >= 2) {
    addCyl(M.steel, -150.34, 8.55, 267.83, 0.12, 0.50); // drain D0
    addCyl(M.steel, -150.34, 8.55, 267.83, 0.12, 0.50); // drain D1
    addCyl(M.steel, -150.34, 8.55, 267.83, 0.12, 0.50); // drain D2
    addCyl(M.steel, -150.34, 8.55, 267.83, 0.12, 0.50); // drain D3
    addBox(M.signalHousing, -150.34, 8.70, 267.83, 1.10, 0.70, 0.60, 90, true);
    addBox(M.steel, -150.34, 9.15, 267.83, 1.20, 0.08, 0.70, 90); // cabinet hood
    }
  }
  if (!skip(-115.75, 260.12)) { // rooftop V5 S101
    placed++;
    addBox(M.blastPad, -115.75, 8.10, 260.12, 6.40, 0.30, 6.40, 90, true); // roof deck
    addBox(M.concrete, -115.75, 7.85, 260.12, 6.60, 0.20, 6.60, 90); // parapet base
    addBox(M.trunk, -115.75, 8.70, 260.12, 1.60, 1.00, 1.20, 90, true); // coop
    addBox(M.steel, -115.75, 9.30, 260.12, 1.80, 0.12, 1.40, 90); // coop roof
    addBox(M.trunk, -115.75, 8.40, 260.12, 0.14, 0.30, 0.14, 0); // coop leg L0
    addBox(M.trunk, -115.75, 8.40, 260.12, 0.14, 0.30, 0.14, 90); // coop leg L1
    addBox(M.trunk, -115.75, 8.40, 260.12, 0.14, 0.30, 0.14, 180); // coop leg L2
    addBox(M.trunk, -115.75, 8.40, 260.12, 0.14, 0.30, 0.14, 270); // coop leg L3
    addBox(M.concrete, -115.75, 8.45, 260.12, 0.70, 0.40, 0.70, 90); // planter P0
    addBox(M.foliage, -115.75, 8.85, 260.12, 0.60, 0.40, 0.60, 90); // shrub P0
    addBox(M.concrete, -115.75, 8.45, 260.12, 0.70, 0.40, 0.70, 90); // planter P1
    addBox(M.foliage, -115.75, 8.85, 260.12, 0.60, 0.40, 0.60, 90); // shrub P1
    addBox(M.concrete, -115.75, 8.45, 260.12, 0.70, 0.40, 0.70, 90); // planter P2
    addBox(M.foliage, -115.75, 8.85, 260.12, 0.60, 0.40, 0.60, 90); // shrub P2
    addBox(M.concrete, -115.75, 8.45, 260.12, 0.70, 0.40, 0.70, 90); // planter P3
    addBox(M.foliage, -115.75, 8.85, 260.12, 0.60, 0.40, 0.60, 90); // shrub P3
    addBox(M.concrete, -115.75, 8.45, 260.12, 0.70, 0.40, 0.70, 90); // planter P4
    addBox(M.foliage, -115.75, 8.85, 260.12, 0.60, 0.40, 0.60, 90); // shrub P4
    addBox(M.trunk, -115.75, 8.60, 260.12, 2.60, 0.50, 0.80, 90, true); // bench
    addBox(M.trunk, -115.75, 9.60, 260.12, 0.14, 0.14, 3.20, 90); // pergola beam G0
    addBox(M.trunk, -115.75, 9.60, 260.12, 0.14, 0.14, 3.20, 90); // pergola beam G1
    addBox(M.trunk, -115.75, 9.60, 260.12, 0.14, 0.14, 3.20, 90); // pergola beam G2
    addBox(M.trunk, -115.75, 9.60, 260.12, 0.14, 0.14, 3.20, 90); // pergola beam G3
    if (DETAIL >= 2) {
    addBox(M.blossomGround, -115.75, 8.32, 260.12, 3.40, 0.08, 2.40, 90); // turf mat
    addSphere(M.blossom, -115.75, 9.15, 260.12, 0.14, 0.14, 0.14); // bloom Q0
    addSphere(M.blossom, -115.75, 9.15, 260.12, 0.14, 0.14, 0.14); // bloom Q1
    addSphere(M.blossom, -115.75, 9.15, 260.12, 0.14, 0.14, 0.14); // bloom Q2
    addSphere(M.blossom, -115.75, 9.15, 260.12, 0.14, 0.14, 0.14); // bloom Q3
    addSphere(M.blossom, -115.75, 9.15, 260.12, 0.14, 0.14, 0.14); // bloom Q4
    addSphere(M.lampGlow, -115.75, 9.75, 260.12, 0.10, 0.10, 0.10); // pergola lamp
    }
  }
  if (!skip(-89.83, 260.94)) { // rooftop V0 S102
    placed++;
    addBox(M.asphalt, -89.83, 8.10, 260.94, 6.40, 0.30, 6.40, 270, true); // roof deck
    addBox(M.concrete, -89.83, 7.85, 260.94, 6.60, 0.20, 6.60, 270); // parapet base
    addBox(M.steel, -89.83, 8.70, 260.94, 0.90, 0.80, 0.90, 270); // condenser U0
    addCyl(M.steel, -89.83, 9.15, 260.94, 0.60, 0.10); // fan ring U0
    addBox(M.steel, -89.83, 8.32, 260.94, 1.00, 0.08, 1.00, 270); // curb U0
    addBox(M.steel, -89.83, 8.70, 260.94, 0.90, 0.80, 0.90, 270); // condenser U1
    addCyl(M.steel, -89.83, 9.15, 260.94, 0.60, 0.10); // fan ring U1
    addBox(M.steel, -89.83, 8.32, 260.94, 1.00, 0.08, 1.00, 270); // curb U1
    addBox(M.steel, -89.83, 8.70, 260.94, 0.90, 0.80, 0.90, 270); // condenser U2
    addCyl(M.steel, -89.83, 9.15, 260.94, 0.60, 0.10); // fan ring U2
    addBox(M.steel, -89.83, 8.32, 260.94, 1.00, 0.08, 1.00, 270); // curb U2
    addBox(M.steel, -89.83, 8.70, 260.94, 0.90, 0.80, 0.90, 270); // condenser U3
    addCyl(M.steel, -89.83, 9.15, 260.94, 0.60, 0.10); // fan ring U3
    addBox(M.steel, -89.83, 8.32, 260.94, 1.00, 0.08, 1.00, 270); // curb U3
    addBox(M.steel, -89.83, 8.70, 260.94, 0.90, 0.80, 0.90, 270); // condenser U4
    addCyl(M.steel, -89.83, 9.15, 260.94, 0.60, 0.10); // fan ring U4
    addBox(M.steel, -89.83, 8.32, 260.94, 1.00, 0.08, 1.00, 270); // curb U4
    addBox(M.steel, -89.83, 8.70, 260.94, 0.90, 0.80, 0.90, 270); // condenser U5
    addCyl(M.steel, -89.83, 9.15, 260.94, 0.60, 0.10); // fan ring U5
    addBox(M.steel, -89.83, 8.32, 260.94, 1.00, 0.08, 1.00, 270); // curb U5
    addCyl(M.steel, -89.83, 8.60, 260.94, 0.16, 5.60); // refrigerant main
    addBox(M.concrete, -89.83, 8.35, 260.94, 6.00, 0.12, 0.30, 270); // pipe sleeper
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, -89.83, 9.22, 260.94, 0.06, 0.06, 0.06); // status LED D0
    addSphere(M.lampGlow, -89.83, 9.22, 260.94, 0.06, 0.06, 0.06); // status LED D1
    addSphere(M.lampGlow, -89.83, 9.22, 260.94, 0.06, 0.06, 0.06); // status LED D2
    addSphere(M.lampGlow, -89.83, 9.22, 260.94, 0.06, 0.06, 0.06); // status LED D3
    addSphere(M.lampGlow, -89.83, 9.22, 260.94, 0.06, 0.06, 0.06); // status LED D4
    addSphere(M.lampGlow, -89.83, 9.22, 260.94, 0.06, 0.06, 0.06); // status LED D5
    addBox(M.signalHousing, -89.83, 8.65, 260.94, 0.70, 0.60, 0.50, 270);
    addCyl(M.steel, -89.83, 8.90, 260.94, 0.10, 1.40); // vent stub
    }
  }
  if (!skip(-65.40, 261.65)) { // rooftop V1 S103
    placed++;
    addBox(M.blastPad, -65.40, 8.10, 261.65, 6.40, 0.30, 6.40, 0, true); // roof deck
    addBox(M.concrete, -65.40, 7.85, 261.65, 6.60, 0.20, 6.60, 0); // parapet base
    addBox(M.steel, -65.40, 8.85, 261.65, 5.20, 0.70, 0.70, 0, true); // trunk
    addBox(M.steel, -65.40, 8.85, 261.65, 0.45, 0.45, 2.20, 0); // branch B0
    addBox(M.steel, -65.40, 9.20, 261.65, 0.55, 0.12, 0.55, 0); // damper B0
    addCyl(M.steel, -65.40, 9.45, 261.65, 0.30, 0.50); // cap B0
    addBox(M.steel, -65.40, 8.85, 261.65, 0.45, 0.45, 2.20, 0); // branch B1
    addBox(M.steel, -65.40, 9.20, 261.65, 0.55, 0.12, 0.55, 0); // damper B1
    addCyl(M.steel, -65.40, 9.45, 261.65, 0.30, 0.50); // cap B1
    addBox(M.steel, -65.40, 8.85, 261.65, 0.45, 0.45, 2.20, 0); // branch B2
    addBox(M.steel, -65.40, 9.20, 261.65, 0.55, 0.12, 0.55, 0); // damper B2
    addCyl(M.steel, -65.40, 9.45, 261.65, 0.30, 0.50); // cap B2
    addBox(M.steel, -65.40, 8.85, 261.65, 0.45, 0.45, 2.20, 0); // branch B3
    addBox(M.steel, -65.40, 9.20, 261.65, 0.55, 0.12, 0.55, 0); // damper B3
    addCyl(M.steel, -65.40, 9.45, 261.65, 0.30, 0.50); // cap B3
    addBox(M.steel, -65.40, 8.85, 261.65, 0.45, 0.45, 2.20, 0); // branch B4
    addBox(M.steel, -65.40, 9.20, 261.65, 0.55, 0.12, 0.55, 0); // damper B4
    addCyl(M.steel, -65.40, 9.45, 261.65, 0.30, 0.50); // cap B4
    addBox(M.steel, -65.40, 8.40, 261.65, 0.90, 0.30, 0.90, 0); // plinth
    if (DETAIL >= 2) {
    trackGlow(addBox(M.lampGlow, -65.40, 9.55, 261.65, 0.08, 0.08, 0.08, 0));
    trackGlow(addBox(M.lampGlow, -65.40, 9.55, 261.65, 0.08, 0.08, 0.08, 0));
    trackGlow(addBox(M.lampGlow, -65.40, 9.55, 261.65, 0.08, 0.08, 0.08, 0));
    trackGlow(addBox(M.lampGlow, -65.40, 9.55, 261.65, 0.08, 0.08, 0.08, 0));
    trackGlow(addBox(M.lampGlow, -65.40, 9.55, 261.65, 0.08, 0.08, 0.08, 0));
    addBox(M.concrete, -65.40, 8.32, 261.65, 5.60, 0.10, 1.10, 0);
    }
  }
  if (!skip(-34.13, 263.76)) { // rooftop V2 S104
    placed++;
    addBox(M.asphalt, -34.13, 8.10, 263.76, 6.40, 0.30, 6.40, 0, true); // roof deck
    addBox(M.concrete, -34.13, 7.85, 263.76, 6.60, 0.20, 6.60, 0); // parapet base
    addCyl(M.trunk, -34.13, 9.60, 263.76, 1.50, 2.20); // tank T0
    addCyl(M.marbleDark, -34.13, 10.80, 263.76, 1.60, 0.18); // lid T0
    addBox(M.steel, -34.13, 8.55, 263.76, 0.12, 1.40, 0.12, 0); // leg T0L0
    addBox(M.steel, -34.13, 8.55, 263.76, 0.12, 1.40, 0.12, 90); // leg T0L1
    addBox(M.steel, -34.13, 8.55, 263.76, 0.12, 1.40, 0.12, 180); // leg T0L2
    addBox(M.steel, -34.13, 8.55, 263.76, 0.12, 1.40, 0.12, 270); // leg T0L3
    addBox(M.steel, -34.13, 9.60, 263.76, 0.10, 2.40, 0.30, 0); // ladder T0
    addCyl(M.trunk, -34.13, 9.60, 263.76, 1.50, 2.20); // tank T1
    addCyl(M.marbleDark, -34.13, 10.80, 263.76, 1.60, 0.18); // lid T1
    addBox(M.steel, -34.13, 8.55, 263.76, 0.12, 1.40, 0.12, 0); // leg T1L0
    addBox(M.steel, -34.13, 8.55, 263.76, 0.12, 1.40, 0.12, 90); // leg T1L1
    addBox(M.steel, -34.13, 8.55, 263.76, 0.12, 1.40, 0.12, 180); // leg T1L2
    addBox(M.steel, -34.13, 8.55, 263.76, 0.12, 1.40, 0.12, 270); // leg T1L3
    addBox(M.steel, -34.13, 9.60, 263.76, 0.10, 2.40, 0.30, 0); // ladder T1
    addCyl(M.trunk, -34.13, 9.60, 263.76, 1.50, 2.20); // tank T2
    addCyl(M.marbleDark, -34.13, 10.80, 263.76, 1.60, 0.18); // lid T2
    addBox(M.steel, -34.13, 8.55, 263.76, 0.12, 1.40, 0.12, 0); // leg T2L0
    addBox(M.steel, -34.13, 8.55, 263.76, 0.12, 1.40, 0.12, 90); // leg T2L1
    addBox(M.steel, -34.13, 8.55, 263.76, 0.12, 1.40, 0.12, 180); // leg T2L2
    addBox(M.steel, -34.13, 8.55, 263.76, 0.12, 1.40, 0.12, 270); // leg T2L3
    addBox(M.steel, -34.13, 9.60, 263.76, 0.10, 2.40, 0.30, 0); // ladder T2
    addBox(M.steel, -34.13, 8.45, 263.76, 6.20, 0.10, 0.10, 0); // rail N
    addBox(M.steel, -34.13, 8.45, 263.76, 0.10, 0.10, 6.20, 0); // rail E
    if (DETAIL >= 2) {
    addBox(M.steel, -34.13, 8.90, 263.76, 0.08, 0.90, 0.08, 0); // baluster Q0
    addBox(M.steel, -34.13, 8.90, 263.76, 0.08, 0.90, 0.08, 45); // baluster Q1
    addBox(M.steel, -34.13, 8.90, 263.76, 0.08, 0.90, 0.08, 90); // baluster Q2
    addBox(M.steel, -34.13, 8.90, 263.76, 0.08, 0.90, 0.08, 135); // baluster Q3
    addBox(M.steel, -34.13, 8.90, 263.76, 0.08, 0.90, 0.08, 180); // baluster Q4
    addBox(M.steel, -34.13, 8.90, 263.76, 0.08, 0.90, 0.08, 225); // baluster Q5
    addBox(M.steel, -34.13, 8.90, 263.76, 0.08, 0.90, 0.08, 270); // baluster Q6
    addBox(M.steel, -34.13, 8.90, 263.76, 0.08, 0.90, 0.08, 315); // baluster Q7
    addSphere(M.lampGlow, -34.13, 11.00, 263.76, 0.10, 0.10, 0.10);
    addBox(M.foliage, -34.13, 8.50, 263.76, 0.90, 0.50, 0.90, 0); // sedum patch
    }
  }
  if (!skip(-3.86, 264.11)) { // rooftop V3 S105
    placed++;
    addBox(M.blastPad, -3.86, 8.10, 264.11, 6.40, 0.30, 6.40, 180, true); // roof deck
    addBox(M.concrete, -3.86, 7.85, 264.11, 6.60, 0.20, 6.60, 180); // parapet base
    addBox(M.concrete, -3.86, 9.00, 264.11, 2.40, 1.80, 2.00, 180, true); // overrun
    addBox(M.steel, -3.86, 10.00, 264.11, 2.60, 0.16, 2.20, 180); // overrun cap
    addBox(M.concrete, -3.86, 8.80, 264.11, 1.80, 1.40, 2.60, 180, true); // bulkhead
    addBox(M.glassDark, -3.86, 8.90, 264.11, 1.20, 0.70, 0.14, 180); // bulkhead window
    addBox(M.steel, -3.86, 9.55, 264.11, 2.00, 0.14, 2.80, 180); // bulkhead cap
    addBox(M.steel, -3.86, 8.70, 264.11, 0.09, 1.00, 0.09, 0); // post P0
    addBox(M.steel, -3.86, 8.70, 264.11, 0.09, 1.00, 0.09, 60); // post P1
    addBox(M.steel, -3.86, 8.70, 264.11, 0.09, 1.00, 0.09, 120); // post P2
    addBox(M.steel, -3.86, 8.70, 264.11, 0.09, 1.00, 0.09, 180); // post P3
    addBox(M.steel, -3.86, 8.70, 264.11, 0.09, 1.00, 0.09, 240); // post P4
    addBox(M.steel, -3.86, 8.70, 264.11, 0.09, 1.00, 0.09, 300); // post P5
    addBox(M.steel, -3.86, 9.22, 264.11, 6.20, 0.08, 0.10, 180); // top rail
    if (DETAIL >= 2) {
    addBox(M.marble, -3.86, 8.32, 264.11, 1.20, 0.10, 1.20, 180); // hatch surround
    addBox(M.steel, -3.86, 8.42, 264.11, 1.00, 0.12, 1.00, 180); // hatch
    addSphere(M.lampGlow, -3.86, 10.20, 264.11, 0.09, 0.09, 0.09); // overrun lamp
    addBox(M.laneDash, -3.86, 8.28, 264.11, 0.30, 0.02, 1.80, 180); // walkway stripe W0
    addBox(M.laneDash, -3.86, 8.28, 264.11, 0.30, 0.02, 1.80, 180); // walkway stripe W1
    addBox(M.laneDash, -3.86, 8.28, 264.11, 0.30, 0.02, 1.80, 180); // walkway stripe W2
    }
  }
  if (!skip(21.44, 262.96)) { // rooftop V4 S106
    placed++;
    addBox(M.asphalt, 21.44, 8.10, 262.96, 6.40, 0.30, 6.40, 270, true); // roof deck
    addBox(M.concrete, 21.44, 7.85, 262.96, 6.60, 0.20, 6.60, 270); // parapet base
    addCyl(M.steel, 21.44, 9.00, 262.96, 0.70, 1.40); // stack F0
    addCyl(M.steel, 21.44, 9.85, 262.96, 1.00, 0.30); // cowl F0
    addBox(M.steel, 21.44, 8.40, 262.96, 0.90, 0.30, 0.90, 270); // silencer F0
    addSphere(M.lampGlow, 21.44, 10.05, 262.96, 0.07, 0.07, 0.07); // stack lamp F0
    addCyl(M.steel, 21.44, 9.00, 262.96, 0.70, 1.40); // stack F1
    addCyl(M.steel, 21.44, 9.85, 262.96, 1.00, 0.30); // cowl F1
    addBox(M.steel, 21.44, 8.40, 262.96, 0.90, 0.30, 0.90, 270); // silencer F1
    addSphere(M.lampGlow, 21.44, 10.05, 262.96, 0.07, 0.07, 0.07); // stack lamp F1
    addCyl(M.steel, 21.44, 9.00, 262.96, 0.70, 1.40); // stack F2
    addCyl(M.steel, 21.44, 9.85, 262.96, 1.00, 0.30); // cowl F2
    addBox(M.steel, 21.44, 8.40, 262.96, 0.90, 0.30, 0.90, 270); // silencer F2
    addSphere(M.lampGlow, 21.44, 10.05, 262.96, 0.07, 0.07, 0.07); // stack lamp F2
    addCyl(M.steel, 21.44, 9.00, 262.96, 0.70, 1.40); // stack F3
    addCyl(M.steel, 21.44, 9.85, 262.96, 1.00, 0.30); // cowl F3
    addBox(M.steel, 21.44, 8.40, 262.96, 0.90, 0.30, 0.90, 270); // silencer F3
    addSphere(M.lampGlow, 21.44, 10.05, 262.96, 0.07, 0.07, 0.07); // stack lamp F3
    addBox(M.concrete, 21.44, 8.30, 262.96, 5.40, 0.12, 3.20, 270); // fan plinth
    if (DETAIL >= 2) {
    addCyl(M.steel, 21.44, 8.55, 262.96, 0.12, 0.50); // drain D0
    addCyl(M.steel, 21.44, 8.55, 262.96, 0.12, 0.50); // drain D1
    addCyl(M.steel, 21.44, 8.55, 262.96, 0.12, 0.50); // drain D2
    addCyl(M.steel, 21.44, 8.55, 262.96, 0.12, 0.50); // drain D3
    addBox(M.signalHousing, 21.44, 8.70, 262.96, 1.10, 0.70, 0.60, 270, true);
    addBox(M.steel, 21.44, 9.15, 262.96, 1.20, 0.08, 0.70, 270); // cabinet hood
    }
  }
  if (!skip(50.69, 263.37)) { // rooftop V5 S107
    placed++;
    addBox(M.blastPad, 50.69, 8.10, 263.37, 6.40, 0.30, 6.40, 90, true); // roof deck
    addBox(M.concrete, 50.69, 7.85, 263.37, 6.60, 0.20, 6.60, 90); // parapet base
    addBox(M.trunk, 50.69, 8.70, 263.37, 1.60, 1.00, 1.20, 90, true); // coop
    addBox(M.steel, 50.69, 9.30, 263.37, 1.80, 0.12, 1.40, 90); // coop roof
    addBox(M.trunk, 50.69, 8.40, 263.37, 0.14, 0.30, 0.14, 0); // coop leg L0
    addBox(M.trunk, 50.69, 8.40, 263.37, 0.14, 0.30, 0.14, 90); // coop leg L1
    addBox(M.trunk, 50.69, 8.40, 263.37, 0.14, 0.30, 0.14, 180); // coop leg L2
    addBox(M.trunk, 50.69, 8.40, 263.37, 0.14, 0.30, 0.14, 270); // coop leg L3
    addBox(M.concrete, 50.69, 8.45, 263.37, 0.70, 0.40, 0.70, 90); // planter P0
    addBox(M.foliage, 50.69, 8.85, 263.37, 0.60, 0.40, 0.60, 90); // shrub P0
    addBox(M.concrete, 50.69, 8.45, 263.37, 0.70, 0.40, 0.70, 90); // planter P1
    addBox(M.foliage, 50.69, 8.85, 263.37, 0.60, 0.40, 0.60, 90); // shrub P1
    addBox(M.concrete, 50.69, 8.45, 263.37, 0.70, 0.40, 0.70, 90); // planter P2
    addBox(M.foliage, 50.69, 8.85, 263.37, 0.60, 0.40, 0.60, 90); // shrub P2
    addBox(M.concrete, 50.69, 8.45, 263.37, 0.70, 0.40, 0.70, 90); // planter P3
    addBox(M.foliage, 50.69, 8.85, 263.37, 0.60, 0.40, 0.60, 90); // shrub P3
    addBox(M.concrete, 50.69, 8.45, 263.37, 0.70, 0.40, 0.70, 90); // planter P4
    addBox(M.foliage, 50.69, 8.85, 263.37, 0.60, 0.40, 0.60, 90); // shrub P4
    addBox(M.trunk, 50.69, 8.60, 263.37, 2.60, 0.50, 0.80, 90, true); // bench
    addBox(M.trunk, 50.69, 9.60, 263.37, 0.14, 0.14, 3.20, 90); // pergola beam G0
    addBox(M.trunk, 50.69, 9.60, 263.37, 0.14, 0.14, 3.20, 90); // pergola beam G1
    addBox(M.trunk, 50.69, 9.60, 263.37, 0.14, 0.14, 3.20, 90); // pergola beam G2
    addBox(M.trunk, 50.69, 9.60, 263.37, 0.14, 0.14, 3.20, 90); // pergola beam G3
    if (DETAIL >= 2) {
    addBox(M.blossomGround, 50.69, 8.32, 263.37, 3.40, 0.08, 2.40, 90); // turf mat
    addSphere(M.blossom, 50.69, 9.15, 263.37, 0.14, 0.14, 0.14); // bloom Q0
    addSphere(M.blossom, 50.69, 9.15, 263.37, 0.14, 0.14, 0.14); // bloom Q1
    addSphere(M.blossom, 50.69, 9.15, 263.37, 0.14, 0.14, 0.14); // bloom Q2
    addSphere(M.blossom, 50.69, 9.15, 263.37, 0.14, 0.14, 0.14); // bloom Q3
    addSphere(M.blossom, 50.69, 9.15, 263.37, 0.14, 0.14, 0.14); // bloom Q4
    addSphere(M.lampGlow, 50.69, 9.75, 263.37, 0.10, 0.10, 0.10); // pergola lamp
    }
  }
  if (!skip(87.88, 262.41)) { // rooftop V0 S108
    placed++;
    addBox(M.asphalt, 87.88, 8.10, 262.41, 6.40, 0.30, 6.40, 180, true); // roof deck
    addBox(M.concrete, 87.88, 7.85, 262.41, 6.60, 0.20, 6.60, 180); // parapet base
    addBox(M.steel, 87.88, 8.70, 262.41, 0.90, 0.80, 0.90, 180); // condenser U0
    addCyl(M.steel, 87.88, 9.15, 262.41, 0.60, 0.10); // fan ring U0
    addBox(M.steel, 87.88, 8.32, 262.41, 1.00, 0.08, 1.00, 180); // curb U0
    addBox(M.steel, 87.88, 8.70, 262.41, 0.90, 0.80, 0.90, 180); // condenser U1
    addCyl(M.steel, 87.88, 9.15, 262.41, 0.60, 0.10); // fan ring U1
    addBox(M.steel, 87.88, 8.32, 262.41, 1.00, 0.08, 1.00, 180); // curb U1
    addBox(M.steel, 87.88, 8.70, 262.41, 0.90, 0.80, 0.90, 180); // condenser U2
    addCyl(M.steel, 87.88, 9.15, 262.41, 0.60, 0.10); // fan ring U2
    addBox(M.steel, 87.88, 8.32, 262.41, 1.00, 0.08, 1.00, 180); // curb U2
    addBox(M.steel, 87.88, 8.70, 262.41, 0.90, 0.80, 0.90, 180); // condenser U3
    addCyl(M.steel, 87.88, 9.15, 262.41, 0.60, 0.10); // fan ring U3
    addBox(M.steel, 87.88, 8.32, 262.41, 1.00, 0.08, 1.00, 180); // curb U3
    addBox(M.steel, 87.88, 8.70, 262.41, 0.90, 0.80, 0.90, 180); // condenser U4
    addCyl(M.steel, 87.88, 9.15, 262.41, 0.60, 0.10); // fan ring U4
    addBox(M.steel, 87.88, 8.32, 262.41, 1.00, 0.08, 1.00, 180); // curb U4
    addBox(M.steel, 87.88, 8.70, 262.41, 0.90, 0.80, 0.90, 180); // condenser U5
    addCyl(M.steel, 87.88, 9.15, 262.41, 0.60, 0.10); // fan ring U5
    addBox(M.steel, 87.88, 8.32, 262.41, 1.00, 0.08, 1.00, 180); // curb U5
    addCyl(M.steel, 87.88, 8.60, 262.41, 0.16, 5.60); // refrigerant main
    addBox(M.concrete, 87.88, 8.35, 262.41, 6.00, 0.12, 0.30, 180); // pipe sleeper
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, 87.88, 9.22, 262.41, 0.06, 0.06, 0.06); // status LED D0
    addSphere(M.lampGlow, 87.88, 9.22, 262.41, 0.06, 0.06, 0.06); // status LED D1
    addSphere(M.lampGlow, 87.88, 9.22, 262.41, 0.06, 0.06, 0.06); // status LED D2
    addSphere(M.lampGlow, 87.88, 9.22, 262.41, 0.06, 0.06, 0.06); // status LED D3
    addSphere(M.lampGlow, 87.88, 9.22, 262.41, 0.06, 0.06, 0.06); // status LED D4
    addSphere(M.lampGlow, 87.88, 9.22, 262.41, 0.06, 0.06, 0.06); // status LED D5
    addBox(M.signalHousing, 87.88, 8.65, 262.41, 0.70, 0.60, 0.50, 180);
    addCyl(M.steel, 87.88, 8.90, 262.41, 0.10, 1.40); // vent stub
    }
  }
  if (!skip(107.25, 261.67)) { // rooftop V1 S109
    placed++;
    addBox(M.blastPad, 107.25, 8.10, 261.67, 6.40, 0.30, 6.40, 0, true); // roof deck
    addBox(M.concrete, 107.25, 7.85, 261.67, 6.60, 0.20, 6.60, 0); // parapet base
    addBox(M.steel, 107.25, 8.85, 261.67, 5.20, 0.70, 0.70, 0, true); // trunk
    addBox(M.steel, 107.25, 8.85, 261.67, 0.45, 0.45, 2.20, 0); // branch B0
    addBox(M.steel, 107.25, 9.20, 261.67, 0.55, 0.12, 0.55, 0); // damper B0
    addCyl(M.steel, 107.25, 9.45, 261.67, 0.30, 0.50); // cap B0
    addBox(M.steel, 107.25, 8.85, 261.67, 0.45, 0.45, 2.20, 0); // branch B1
    addBox(M.steel, 107.25, 9.20, 261.67, 0.55, 0.12, 0.55, 0); // damper B1
    addCyl(M.steel, 107.25, 9.45, 261.67, 0.30, 0.50); // cap B1
    addBox(M.steel, 107.25, 8.85, 261.67, 0.45, 0.45, 2.20, 0); // branch B2
    addBox(M.steel, 107.25, 9.20, 261.67, 0.55, 0.12, 0.55, 0); // damper B2
    addCyl(M.steel, 107.25, 9.45, 261.67, 0.30, 0.50); // cap B2
    addBox(M.steel, 107.25, 8.85, 261.67, 0.45, 0.45, 2.20, 0); // branch B3
    addBox(M.steel, 107.25, 9.20, 261.67, 0.55, 0.12, 0.55, 0); // damper B3
    addCyl(M.steel, 107.25, 9.45, 261.67, 0.30, 0.50); // cap B3
    addBox(M.steel, 107.25, 8.85, 261.67, 0.45, 0.45, 2.20, 0); // branch B4
    addBox(M.steel, 107.25, 9.20, 261.67, 0.55, 0.12, 0.55, 0); // damper B4
    addCyl(M.steel, 107.25, 9.45, 261.67, 0.30, 0.50); // cap B4
    addBox(M.steel, 107.25, 8.40, 261.67, 0.90, 0.30, 0.90, 0); // plinth
    if (DETAIL >= 2) {
    trackGlow(addBox(M.lampGlow, 107.25, 9.55, 261.67, 0.08, 0.08, 0.08, 0));
    trackGlow(addBox(M.lampGlow, 107.25, 9.55, 261.67, 0.08, 0.08, 0.08, 0));
    trackGlow(addBox(M.lampGlow, 107.25, 9.55, 261.67, 0.08, 0.08, 0.08, 0));
    trackGlow(addBox(M.lampGlow, 107.25, 9.55, 261.67, 0.08, 0.08, 0.08, 0));
    trackGlow(addBox(M.lampGlow, 107.25, 9.55, 261.67, 0.08, 0.08, 0.08, 0));
    addBox(M.concrete, 107.25, 8.32, 261.67, 5.60, 0.10, 1.10, 0);
    }
  }
  if (!skip(134.41, 262.36)) { // rooftop V2 S110
    placed++;
    addBox(M.asphalt, 134.41, 8.10, 262.36, 6.40, 0.30, 6.40, 180, true); // roof deck
    addBox(M.concrete, 134.41, 7.85, 262.36, 6.60, 0.20, 6.60, 180); // parapet base
    addCyl(M.trunk, 134.41, 9.60, 262.36, 1.50, 2.20); // tank T0
    addCyl(M.marbleDark, 134.41, 10.80, 262.36, 1.60, 0.18); // lid T0
    addBox(M.steel, 134.41, 8.55, 262.36, 0.12, 1.40, 0.12, 0); // leg T0L0
    addBox(M.steel, 134.41, 8.55, 262.36, 0.12, 1.40, 0.12, 90); // leg T0L1
    addBox(M.steel, 134.41, 8.55, 262.36, 0.12, 1.40, 0.12, 180); // leg T0L2
    addBox(M.steel, 134.41, 8.55, 262.36, 0.12, 1.40, 0.12, 270); // leg T0L3
    addBox(M.steel, 134.41, 9.60, 262.36, 0.10, 2.40, 0.30, 180); // ladder T0
    addCyl(M.trunk, 134.41, 9.60, 262.36, 1.50, 2.20); // tank T1
    addCyl(M.marbleDark, 134.41, 10.80, 262.36, 1.60, 0.18); // lid T1
    addBox(M.steel, 134.41, 8.55, 262.36, 0.12, 1.40, 0.12, 0); // leg T1L0
    addBox(M.steel, 134.41, 8.55, 262.36, 0.12, 1.40, 0.12, 90); // leg T1L1
    addBox(M.steel, 134.41, 8.55, 262.36, 0.12, 1.40, 0.12, 180); // leg T1L2
    addBox(M.steel, 134.41, 8.55, 262.36, 0.12, 1.40, 0.12, 270); // leg T1L3
    addBox(M.steel, 134.41, 9.60, 262.36, 0.10, 2.40, 0.30, 180); // ladder T1
    addCyl(M.trunk, 134.41, 9.60, 262.36, 1.50, 2.20); // tank T2
    addCyl(M.marbleDark, 134.41, 10.80, 262.36, 1.60, 0.18); // lid T2
    addBox(M.steel, 134.41, 8.55, 262.36, 0.12, 1.40, 0.12, 0); // leg T2L0
    addBox(M.steel, 134.41, 8.55, 262.36, 0.12, 1.40, 0.12, 90); // leg T2L1
    addBox(M.steel, 134.41, 8.55, 262.36, 0.12, 1.40, 0.12, 180); // leg T2L2
    addBox(M.steel, 134.41, 8.55, 262.36, 0.12, 1.40, 0.12, 270); // leg T2L3
    addBox(M.steel, 134.41, 9.60, 262.36, 0.10, 2.40, 0.30, 180); // ladder T2
    addBox(M.steel, 134.41, 8.45, 262.36, 6.20, 0.10, 0.10, 180); // rail N
    addBox(M.steel, 134.41, 8.45, 262.36, 0.10, 0.10, 6.20, 180); // rail E
    if (DETAIL >= 2) {
    addBox(M.steel, 134.41, 8.90, 262.36, 0.08, 0.90, 0.08, 0); // baluster Q0
    addBox(M.steel, 134.41, 8.90, 262.36, 0.08, 0.90, 0.08, 45); // baluster Q1
    addBox(M.steel, 134.41, 8.90, 262.36, 0.08, 0.90, 0.08, 90); // baluster Q2
    addBox(M.steel, 134.41, 8.90, 262.36, 0.08, 0.90, 0.08, 135); // baluster Q3
    addBox(M.steel, 134.41, 8.90, 262.36, 0.08, 0.90, 0.08, 180); // baluster Q4
    addBox(M.steel, 134.41, 8.90, 262.36, 0.08, 0.90, 0.08, 225); // baluster Q5
    addBox(M.steel, 134.41, 8.90, 262.36, 0.08, 0.90, 0.08, 270); // baluster Q6
    addBox(M.steel, 134.41, 8.90, 262.36, 0.08, 0.90, 0.08, 315); // baluster Q7
    addSphere(M.lampGlow, 134.41, 11.00, 262.36, 0.10, 0.10, 0.10);
    addBox(M.foliage, 134.41, 8.50, 262.36, 0.90, 0.50, 0.90, 180); // sedum patch
    }
  }
  if (!skip(162.14, 266.40)) { // rooftop V3 S111
    placed++;
    addBox(M.blastPad, 162.14, 8.10, 266.40, 6.40, 0.30, 6.40, 270, true); // roof deck
    addBox(M.concrete, 162.14, 7.85, 266.40, 6.60, 0.20, 6.60, 270); // parapet base
    addBox(M.concrete, 162.14, 9.00, 266.40, 2.40, 1.80, 2.00, 270, true); // overrun
    addBox(M.steel, 162.14, 10.00, 266.40, 2.60, 0.16, 2.20, 270); // overrun cap
    addBox(M.concrete, 162.14, 8.80, 266.40, 1.80, 1.40, 2.60, 270, true); // bulkhead
    addBox(M.winGold, 162.14, 8.90, 266.40, 1.20, 0.70, 0.14, 270); // bulkhead window
    addBox(M.steel, 162.14, 9.55, 266.40, 2.00, 0.14, 2.80, 270); // bulkhead cap
    addBox(M.steel, 162.14, 8.70, 266.40, 0.09, 1.00, 0.09, 0); // post P0
    addBox(M.steel, 162.14, 8.70, 266.40, 0.09, 1.00, 0.09, 60); // post P1
    addBox(M.steel, 162.14, 8.70, 266.40, 0.09, 1.00, 0.09, 120); // post P2
    addBox(M.steel, 162.14, 8.70, 266.40, 0.09, 1.00, 0.09, 180); // post P3
    addBox(M.steel, 162.14, 8.70, 266.40, 0.09, 1.00, 0.09, 240); // post P4
    addBox(M.steel, 162.14, 8.70, 266.40, 0.09, 1.00, 0.09, 300); // post P5
    addBox(M.steel, 162.14, 9.22, 266.40, 6.20, 0.08, 0.10, 270); // top rail
    if (DETAIL >= 2) {
    addBox(M.marble, 162.14, 8.32, 266.40, 1.20, 0.10, 1.20, 270); // hatch surround
    addBox(M.steel, 162.14, 8.42, 266.40, 1.00, 0.12, 1.00, 270); // hatch
    addSphere(M.lampGlow, 162.14, 10.20, 266.40, 0.09, 0.09, 0.09); // overrun lamp
    addBox(M.laneDash, 162.14, 8.28, 266.40, 0.30, 0.02, 1.80, 270); // walkway stripe W0
    addBox(M.laneDash, 162.14, 8.28, 266.40, 0.30, 0.02, 1.80, 270); // walkway stripe W1
    addBox(M.laneDash, 162.14, 8.28, 266.40, 0.30, 0.02, 1.80, 270); // walkway stripe W2
    }
  }
  if (!skip(191.97, 267.84)) { // rooftop V4 S112
    placed++;
    addBox(M.asphalt, 191.97, 8.10, 267.84, 6.40, 0.30, 6.40, 0, true); // roof deck
    addBox(M.concrete, 191.97, 7.85, 267.84, 6.60, 0.20, 6.60, 0); // parapet base
    addCyl(M.steel, 191.97, 9.00, 267.84, 0.70, 1.40); // stack F0
    addCyl(M.steel, 191.97, 9.85, 267.84, 1.00, 0.30); // cowl F0
    addBox(M.steel, 191.97, 8.40, 267.84, 0.90, 0.30, 0.90, 0); // silencer F0
    addSphere(M.lampGlow, 191.97, 10.05, 267.84, 0.07, 0.07, 0.07); // stack lamp F0
    addCyl(M.steel, 191.97, 9.00, 267.84, 0.70, 1.40); // stack F1
    addCyl(M.steel, 191.97, 9.85, 267.84, 1.00, 0.30); // cowl F1
    addBox(M.steel, 191.97, 8.40, 267.84, 0.90, 0.30, 0.90, 0); // silencer F1
    addSphere(M.lampGlow, 191.97, 10.05, 267.84, 0.07, 0.07, 0.07); // stack lamp F1
    addCyl(M.steel, 191.97, 9.00, 267.84, 0.70, 1.40); // stack F2
    addCyl(M.steel, 191.97, 9.85, 267.84, 1.00, 0.30); // cowl F2
    addBox(M.steel, 191.97, 8.40, 267.84, 0.90, 0.30, 0.90, 0); // silencer F2
    addSphere(M.lampGlow, 191.97, 10.05, 267.84, 0.07, 0.07, 0.07); // stack lamp F2
    addCyl(M.steel, 191.97, 9.00, 267.84, 0.70, 1.40); // stack F3
    addCyl(M.steel, 191.97, 9.85, 267.84, 1.00, 0.30); // cowl F3
    addBox(M.steel, 191.97, 8.40, 267.84, 0.90, 0.30, 0.90, 0); // silencer F3
    addSphere(M.lampGlow, 191.97, 10.05, 267.84, 0.07, 0.07, 0.07); // stack lamp F3
    addBox(M.concrete, 191.97, 8.30, 267.84, 5.40, 0.12, 3.20, 0); // fan plinth
    if (DETAIL >= 2) {
    addCyl(M.steel, 191.97, 8.55, 267.84, 0.12, 0.50); // drain D0
    addCyl(M.steel, 191.97, 8.55, 267.84, 0.12, 0.50); // drain D1
    addCyl(M.steel, 191.97, 8.55, 267.84, 0.12, 0.50); // drain D2
    addCyl(M.steel, 191.97, 8.55, 267.84, 0.12, 0.50); // drain D3
    addBox(M.signalHousing, 191.97, 8.70, 267.84, 1.10, 0.70, 0.60, 0, true);
    addBox(M.steel, 191.97, 9.15, 267.84, 1.20, 0.08, 0.70, 0); // cabinet hood
    }
  }
  if (!skip(224.82, 266.69)) { // rooftop V5 S113
    placed++;
    addBox(M.blastPad, 224.82, 8.10, 266.69, 6.40, 0.30, 6.40, 0, true); // roof deck
    addBox(M.concrete, 224.82, 7.85, 266.69, 6.60, 0.20, 6.60, 0); // parapet base
    addBox(M.trunk, 224.82, 8.70, 266.69, 1.60, 1.00, 1.20, 0, true); // coop
    addBox(M.steel, 224.82, 9.30, 266.69, 1.80, 0.12, 1.40, 0); // coop roof
    addBox(M.trunk, 224.82, 8.40, 266.69, 0.14, 0.30, 0.14, 0); // coop leg L0
    addBox(M.trunk, 224.82, 8.40, 266.69, 0.14, 0.30, 0.14, 90); // coop leg L1
    addBox(M.trunk, 224.82, 8.40, 266.69, 0.14, 0.30, 0.14, 180); // coop leg L2
    addBox(M.trunk, 224.82, 8.40, 266.69, 0.14, 0.30, 0.14, 270); // coop leg L3
    addBox(M.concrete, 224.82, 8.45, 266.69, 0.70, 0.40, 0.70, 0); // planter P0
    addBox(M.foliage, 224.82, 8.85, 266.69, 0.60, 0.40, 0.60, 0); // shrub P0
    addBox(M.concrete, 224.82, 8.45, 266.69, 0.70, 0.40, 0.70, 0); // planter P1
    addBox(M.foliage, 224.82, 8.85, 266.69, 0.60, 0.40, 0.60, 0); // shrub P1
    addBox(M.concrete, 224.82, 8.45, 266.69, 0.70, 0.40, 0.70, 0); // planter P2
    addBox(M.foliage, 224.82, 8.85, 266.69, 0.60, 0.40, 0.60, 0); // shrub P2
    addBox(M.concrete, 224.82, 8.45, 266.69, 0.70, 0.40, 0.70, 0); // planter P3
    addBox(M.foliage, 224.82, 8.85, 266.69, 0.60, 0.40, 0.60, 0); // shrub P3
    addBox(M.concrete, 224.82, 8.45, 266.69, 0.70, 0.40, 0.70, 0); // planter P4
    addBox(M.foliage, 224.82, 8.85, 266.69, 0.60, 0.40, 0.60, 0); // shrub P4
    addBox(M.trunk, 224.82, 8.60, 266.69, 2.60, 0.50, 0.80, 0, true); // bench
    addBox(M.trunk, 224.82, 9.60, 266.69, 0.14, 0.14, 3.20, 0); // pergola beam G0
    addBox(M.trunk, 224.82, 9.60, 266.69, 0.14, 0.14, 3.20, 0); // pergola beam G1
    addBox(M.trunk, 224.82, 9.60, 266.69, 0.14, 0.14, 3.20, 0); // pergola beam G2
    addBox(M.trunk, 224.82, 9.60, 266.69, 0.14, 0.14, 3.20, 0); // pergola beam G3
    if (DETAIL >= 2) {
    addBox(M.blossomGround, 224.82, 8.32, 266.69, 3.40, 0.08, 2.40, 0); // turf mat
    addSphere(M.blossom, 224.82, 9.15, 266.69, 0.14, 0.14, 0.14); // bloom Q0
    addSphere(M.blossom, 224.82, 9.15, 266.69, 0.14, 0.14, 0.14); // bloom Q1
    addSphere(M.blossom, 224.82, 9.15, 266.69, 0.14, 0.14, 0.14); // bloom Q2
    addSphere(M.blossom, 224.82, 9.15, 266.69, 0.14, 0.14, 0.14); // bloom Q3
    addSphere(M.blossom, 224.82, 9.15, 266.69, 0.14, 0.14, 0.14); // bloom Q4
    addSphere(M.lampGlow, 224.82, 9.75, 266.69, 0.10, 0.10, 0.10); // pergola lamp
    }
  }
  if (!skip(251.59, 262.67)) { // rooftop V0 S114
    placed++;
    addBox(M.asphalt, 251.59, 8.10, 262.67, 6.40, 0.30, 6.40, 0, true); // roof deck
    addBox(M.concrete, 251.59, 7.85, 262.67, 6.60, 0.20, 6.60, 0); // parapet base
    addBox(M.steel, 251.59, 8.70, 262.67, 0.90, 0.80, 0.90, 0); // condenser U0
    addCyl(M.steel, 251.59, 9.15, 262.67, 0.60, 0.10); // fan ring U0
    addBox(M.steel, 251.59, 8.32, 262.67, 1.00, 0.08, 1.00, 0); // curb U0
    addBox(M.steel, 251.59, 8.70, 262.67, 0.90, 0.80, 0.90, 0); // condenser U1
    addCyl(M.steel, 251.59, 9.15, 262.67, 0.60, 0.10); // fan ring U1
    addBox(M.steel, 251.59, 8.32, 262.67, 1.00, 0.08, 1.00, 0); // curb U1
    addBox(M.steel, 251.59, 8.70, 262.67, 0.90, 0.80, 0.90, 0); // condenser U2
    addCyl(M.steel, 251.59, 9.15, 262.67, 0.60, 0.10); // fan ring U2
    addBox(M.steel, 251.59, 8.32, 262.67, 1.00, 0.08, 1.00, 0); // curb U2
    addBox(M.steel, 251.59, 8.70, 262.67, 0.90, 0.80, 0.90, 0); // condenser U3
    addCyl(M.steel, 251.59, 9.15, 262.67, 0.60, 0.10); // fan ring U3
    addBox(M.steel, 251.59, 8.32, 262.67, 1.00, 0.08, 1.00, 0); // curb U3
    addBox(M.steel, 251.59, 8.70, 262.67, 0.90, 0.80, 0.90, 0); // condenser U4
    addCyl(M.steel, 251.59, 9.15, 262.67, 0.60, 0.10); // fan ring U4
    addBox(M.steel, 251.59, 8.32, 262.67, 1.00, 0.08, 1.00, 0); // curb U4
    addBox(M.steel, 251.59, 8.70, 262.67, 0.90, 0.80, 0.90, 0); // condenser U5
    addCyl(M.steel, 251.59, 9.15, 262.67, 0.60, 0.10); // fan ring U5
    addBox(M.steel, 251.59, 8.32, 262.67, 1.00, 0.08, 1.00, 0); // curb U5
    addCyl(M.steel, 251.59, 8.60, 262.67, 0.16, 5.60); // refrigerant main
    addBox(M.concrete, 251.59, 8.35, 262.67, 6.00, 0.12, 0.30, 0); // pipe sleeper
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, 251.59, 9.22, 262.67, 0.06, 0.06, 0.06); // status LED D0
    addSphere(M.lampGlow, 251.59, 9.22, 262.67, 0.06, 0.06, 0.06); // status LED D1
    addSphere(M.lampGlow, 251.59, 9.22, 262.67, 0.06, 0.06, 0.06); // status LED D2
    addSphere(M.lampGlow, 251.59, 9.22, 262.67, 0.06, 0.06, 0.06); // status LED D3
    addSphere(M.lampGlow, 251.59, 9.22, 262.67, 0.06, 0.06, 0.06); // status LED D4
    addSphere(M.lampGlow, 251.59, 9.22, 262.67, 0.06, 0.06, 0.06); // status LED D5
    addBox(M.signalHousing, 251.59, 8.65, 262.67, 0.70, 0.60, 0.50, 0);
    addCyl(M.steel, 251.59, 8.90, 262.67, 0.10, 1.40); // vent stub
    }
  }
  if (!skip(292.20, 261.30)) { // rooftop V1 S115
    placed++;
    addBox(M.blastPad, 292.20, 8.10, 261.30, 6.40, 0.30, 6.40, 270, true); // roof deck
    addBox(M.concrete, 292.20, 7.85, 261.30, 6.60, 0.20, 6.60, 270); // parapet base
    addBox(M.steel, 292.20, 8.85, 261.30, 5.20, 0.70, 0.70, 270, true); // trunk
    addBox(M.steel, 292.20, 8.85, 261.30, 0.45, 0.45, 2.20, 270); // branch B0
    addBox(M.steel, 292.20, 9.20, 261.30, 0.55, 0.12, 0.55, 270); // damper B0
    addCyl(M.steel, 292.20, 9.45, 261.30, 0.30, 0.50); // cap B0
    addBox(M.steel, 292.20, 8.85, 261.30, 0.45, 0.45, 2.20, 270); // branch B1
    addBox(M.steel, 292.20, 9.20, 261.30, 0.55, 0.12, 0.55, 270); // damper B1
    addCyl(M.steel, 292.20, 9.45, 261.30, 0.30, 0.50); // cap B1
    addBox(M.steel, 292.20, 8.85, 261.30, 0.45, 0.45, 2.20, 270); // branch B2
    addBox(M.steel, 292.20, 9.20, 261.30, 0.55, 0.12, 0.55, 270); // damper B2
    addCyl(M.steel, 292.20, 9.45, 261.30, 0.30, 0.50); // cap B2
    addBox(M.steel, 292.20, 8.85, 261.30, 0.45, 0.45, 2.20, 270); // branch B3
    addBox(M.steel, 292.20, 9.20, 261.30, 0.55, 0.12, 0.55, 270); // damper B3
    addCyl(M.steel, 292.20, 9.45, 261.30, 0.30, 0.50); // cap B3
    addBox(M.steel, 292.20, 8.85, 261.30, 0.45, 0.45, 2.20, 270); // branch B4
    addBox(M.steel, 292.20, 9.20, 261.30, 0.55, 0.12, 0.55, 270); // damper B4
    addCyl(M.steel, 292.20, 9.45, 261.30, 0.30, 0.50); // cap B4
    addBox(M.steel, 292.20, 8.40, 261.30, 0.90, 0.30, 0.90, 270); // plinth
    if (DETAIL >= 2) {
    trackGlow(addBox(M.lampGlow, 292.20, 9.55, 261.30, 0.08, 0.08, 0.08, 270));
    trackGlow(addBox(M.lampGlow, 292.20, 9.55, 261.30, 0.08, 0.08, 0.08, 270));
    trackGlow(addBox(M.lampGlow, 292.20, 9.55, 261.30, 0.08, 0.08, 0.08, 270));
    trackGlow(addBox(M.lampGlow, 292.20, 9.55, 261.30, 0.08, 0.08, 0.08, 270));
    trackGlow(addBox(M.lampGlow, 292.20, 9.55, 261.30, 0.08, 0.08, 0.08, 270));
    addBox(M.concrete, 292.20, 8.32, 261.30, 5.60, 0.10, 1.10, 270);
    }
  }
  if (!skip(315.10, 267.91)) { // rooftop V2 S116
    placed++;
    addBox(M.asphalt, 315.10, 8.10, 267.91, 6.40, 0.30, 6.40, 180, true); // roof deck
    addBox(M.concrete, 315.10, 7.85, 267.91, 6.60, 0.20, 6.60, 180); // parapet base
    addCyl(M.trunk, 315.10, 9.60, 267.91, 1.50, 2.20); // tank T0
    addCyl(M.marbleDark, 315.10, 10.80, 267.91, 1.60, 0.18); // lid T0
    addBox(M.steel, 315.10, 8.55, 267.91, 0.12, 1.40, 0.12, 0); // leg T0L0
    addBox(M.steel, 315.10, 8.55, 267.91, 0.12, 1.40, 0.12, 90); // leg T0L1
    addBox(M.steel, 315.10, 8.55, 267.91, 0.12, 1.40, 0.12, 180); // leg T0L2
    addBox(M.steel, 315.10, 8.55, 267.91, 0.12, 1.40, 0.12, 270); // leg T0L3
    addBox(M.steel, 315.10, 9.60, 267.91, 0.10, 2.40, 0.30, 180); // ladder T0
    addCyl(M.trunk, 315.10, 9.60, 267.91, 1.50, 2.20); // tank T1
    addCyl(M.marbleDark, 315.10, 10.80, 267.91, 1.60, 0.18); // lid T1
    addBox(M.steel, 315.10, 8.55, 267.91, 0.12, 1.40, 0.12, 0); // leg T1L0
    addBox(M.steel, 315.10, 8.55, 267.91, 0.12, 1.40, 0.12, 90); // leg T1L1
    addBox(M.steel, 315.10, 8.55, 267.91, 0.12, 1.40, 0.12, 180); // leg T1L2
    addBox(M.steel, 315.10, 8.55, 267.91, 0.12, 1.40, 0.12, 270); // leg T1L3
    addBox(M.steel, 315.10, 9.60, 267.91, 0.10, 2.40, 0.30, 180); // ladder T1
    addCyl(M.trunk, 315.10, 9.60, 267.91, 1.50, 2.20); // tank T2
    addCyl(M.marbleDark, 315.10, 10.80, 267.91, 1.60, 0.18); // lid T2
    addBox(M.steel, 315.10, 8.55, 267.91, 0.12, 1.40, 0.12, 0); // leg T2L0
    addBox(M.steel, 315.10, 8.55, 267.91, 0.12, 1.40, 0.12, 90); // leg T2L1
    addBox(M.steel, 315.10, 8.55, 267.91, 0.12, 1.40, 0.12, 180); // leg T2L2
    addBox(M.steel, 315.10, 8.55, 267.91, 0.12, 1.40, 0.12, 270); // leg T2L3
    addBox(M.steel, 315.10, 9.60, 267.91, 0.10, 2.40, 0.30, 180); // ladder T2
    addBox(M.steel, 315.10, 8.45, 267.91, 6.20, 0.10, 0.10, 180); // rail N
    addBox(M.steel, 315.10, 8.45, 267.91, 0.10, 0.10, 6.20, 180); // rail E
    if (DETAIL >= 2) {
    addBox(M.steel, 315.10, 8.90, 267.91, 0.08, 0.90, 0.08, 0); // baluster Q0
    addBox(M.steel, 315.10, 8.90, 267.91, 0.08, 0.90, 0.08, 45); // baluster Q1
    addBox(M.steel, 315.10, 8.90, 267.91, 0.08, 0.90, 0.08, 90); // baluster Q2
    addBox(M.steel, 315.10, 8.90, 267.91, 0.08, 0.90, 0.08, 135); // baluster Q3
    addBox(M.steel, 315.10, 8.90, 267.91, 0.08, 0.90, 0.08, 180); // baluster Q4
    addBox(M.steel, 315.10, 8.90, 267.91, 0.08, 0.90, 0.08, 225); // baluster Q5
    addBox(M.steel, 315.10, 8.90, 267.91, 0.08, 0.90, 0.08, 270); // baluster Q6
    addBox(M.steel, 315.10, 8.90, 267.91, 0.08, 0.90, 0.08, 315); // baluster Q7
    addSphere(M.lampGlow, 315.10, 11.00, 267.91, 0.10, 0.10, 0.10);
    addBox(M.foliage, 315.10, 8.50, 267.91, 0.90, 0.50, 0.90, 180); // sedum patch
    }
  }
  if (!skip(336.16, 262.12)) { // rooftop V3 S117
    placed++;
    addBox(M.blastPad, 336.16, 8.10, 262.12, 6.40, 0.30, 6.40, 90, true); // roof deck
    addBox(M.concrete, 336.16, 7.85, 262.12, 6.60, 0.20, 6.60, 90); // parapet base
    addBox(M.concrete, 336.16, 9.00, 262.12, 2.40, 1.80, 2.00, 90, true); // overrun
    addBox(M.steel, 336.16, 10.00, 262.12, 2.60, 0.16, 2.20, 90); // overrun cap
    addBox(M.concrete, 336.16, 8.80, 262.12, 1.80, 1.40, 2.60, 90, true); // bulkhead
    addBox(M.glassDark, 336.16, 8.90, 262.12, 1.20, 0.70, 0.14, 90); // bulkhead window
    addBox(M.steel, 336.16, 9.55, 262.12, 2.00, 0.14, 2.80, 90); // bulkhead cap
    addBox(M.steel, 336.16, 8.70, 262.12, 0.09, 1.00, 0.09, 0); // post P0
    addBox(M.steel, 336.16, 8.70, 262.12, 0.09, 1.00, 0.09, 60); // post P1
    addBox(M.steel, 336.16, 8.70, 262.12, 0.09, 1.00, 0.09, 120); // post P2
    addBox(M.steel, 336.16, 8.70, 262.12, 0.09, 1.00, 0.09, 180); // post P3
    addBox(M.steel, 336.16, 8.70, 262.12, 0.09, 1.00, 0.09, 240); // post P4
    addBox(M.steel, 336.16, 8.70, 262.12, 0.09, 1.00, 0.09, 300); // post P5
    addBox(M.steel, 336.16, 9.22, 262.12, 6.20, 0.08, 0.10, 90); // top rail
    if (DETAIL >= 2) {
    addBox(M.marble, 336.16, 8.32, 262.12, 1.20, 0.10, 1.20, 90); // hatch surround
    addBox(M.steel, 336.16, 8.42, 262.12, 1.00, 0.12, 1.00, 90); // hatch
    addSphere(M.lampGlow, 336.16, 10.20, 262.12, 0.09, 0.09, 0.09); // overrun lamp
    addBox(M.laneDash, 336.16, 8.28, 262.12, 0.30, 0.02, 1.80, 90); // walkway stripe W0
    addBox(M.laneDash, 336.16, 8.28, 262.12, 0.30, 0.02, 1.80, 90); // walkway stripe W1
    addBox(M.laneDash, 336.16, 8.28, 262.12, 0.30, 0.02, 1.80, 90); // walkway stripe W2
    }
  }
  if (!skip(366.17, 261.56)) { // rooftop V4 S118
    placed++;
    addBox(M.asphalt, 366.17, 8.10, 261.56, 6.40, 0.30, 6.40, 0, true); // roof deck
    addBox(M.concrete, 366.17, 7.85, 261.56, 6.60, 0.20, 6.60, 0); // parapet base
    addCyl(M.steel, 366.17, 9.00, 261.56, 0.70, 1.40); // stack F0
    addCyl(M.steel, 366.17, 9.85, 261.56, 1.00, 0.30); // cowl F0
    addBox(M.steel, 366.17, 8.40, 261.56, 0.90, 0.30, 0.90, 0); // silencer F0
    addSphere(M.lampGlow, 366.17, 10.05, 261.56, 0.07, 0.07, 0.07); // stack lamp F0
    addCyl(M.steel, 366.17, 9.00, 261.56, 0.70, 1.40); // stack F1
    addCyl(M.steel, 366.17, 9.85, 261.56, 1.00, 0.30); // cowl F1
    addBox(M.steel, 366.17, 8.40, 261.56, 0.90, 0.30, 0.90, 0); // silencer F1
    addSphere(M.lampGlow, 366.17, 10.05, 261.56, 0.07, 0.07, 0.07); // stack lamp F1
    addCyl(M.steel, 366.17, 9.00, 261.56, 0.70, 1.40); // stack F2
    addCyl(M.steel, 366.17, 9.85, 261.56, 1.00, 0.30); // cowl F2
    addBox(M.steel, 366.17, 8.40, 261.56, 0.90, 0.30, 0.90, 0); // silencer F2
    addSphere(M.lampGlow, 366.17, 10.05, 261.56, 0.07, 0.07, 0.07); // stack lamp F2
    addCyl(M.steel, 366.17, 9.00, 261.56, 0.70, 1.40); // stack F3
    addCyl(M.steel, 366.17, 9.85, 261.56, 1.00, 0.30); // cowl F3
    addBox(M.steel, 366.17, 8.40, 261.56, 0.90, 0.30, 0.90, 0); // silencer F3
    addSphere(M.lampGlow, 366.17, 10.05, 261.56, 0.07, 0.07, 0.07); // stack lamp F3
    addBox(M.concrete, 366.17, 8.30, 261.56, 5.40, 0.12, 3.20, 0); // fan plinth
    if (DETAIL >= 2) {
    addCyl(M.steel, 366.17, 8.55, 261.56, 0.12, 0.50); // drain D0
    addCyl(M.steel, 366.17, 8.55, 261.56, 0.12, 0.50); // drain D1
    addCyl(M.steel, 366.17, 8.55, 261.56, 0.12, 0.50); // drain D2
    addCyl(M.steel, 366.17, 8.55, 261.56, 0.12, 0.50); // drain D3
    addBox(M.signalHousing, 366.17, 8.70, 261.56, 1.10, 0.70, 0.60, 0, true);
    addBox(M.steel, 366.17, 9.15, 261.56, 1.20, 0.08, 0.70, 0); // cabinet hood
    }
  }
  if (!skip(395.92, 261.09)) { // rooftop V5 S119
    placed++;
    addBox(M.blastPad, 395.92, 8.10, 261.09, 6.40, 0.30, 6.40, 0, true); // roof deck
    addBox(M.concrete, 395.92, 7.85, 261.09, 6.60, 0.20, 6.60, 0); // parapet base
    addBox(M.trunk, 395.92, 8.70, 261.09, 1.60, 1.00, 1.20, 0, true); // coop
    addBox(M.steel, 395.92, 9.30, 261.09, 1.80, 0.12, 1.40, 0); // coop roof
    addBox(M.trunk, 395.92, 8.40, 261.09, 0.14, 0.30, 0.14, 0); // coop leg L0
    addBox(M.trunk, 395.92, 8.40, 261.09, 0.14, 0.30, 0.14, 90); // coop leg L1
    addBox(M.trunk, 395.92, 8.40, 261.09, 0.14, 0.30, 0.14, 180); // coop leg L2
    addBox(M.trunk, 395.92, 8.40, 261.09, 0.14, 0.30, 0.14, 270); // coop leg L3
    addBox(M.concrete, 395.92, 8.45, 261.09, 0.70, 0.40, 0.70, 0); // planter P0
    addBox(M.foliage, 395.92, 8.85, 261.09, 0.60, 0.40, 0.60, 0); // shrub P0
    addBox(M.concrete, 395.92, 8.45, 261.09, 0.70, 0.40, 0.70, 0); // planter P1
    addBox(M.foliage, 395.92, 8.85, 261.09, 0.60, 0.40, 0.60, 0); // shrub P1
    addBox(M.concrete, 395.92, 8.45, 261.09, 0.70, 0.40, 0.70, 0); // planter P2
    addBox(M.foliage, 395.92, 8.85, 261.09, 0.60, 0.40, 0.60, 0); // shrub P2
    addBox(M.concrete, 395.92, 8.45, 261.09, 0.70, 0.40, 0.70, 0); // planter P3
    addBox(M.foliage, 395.92, 8.85, 261.09, 0.60, 0.40, 0.60, 0); // shrub P3
    addBox(M.concrete, 395.92, 8.45, 261.09, 0.70, 0.40, 0.70, 0); // planter P4
    addBox(M.foliage, 395.92, 8.85, 261.09, 0.60, 0.40, 0.60, 0); // shrub P4
    addBox(M.trunk, 395.92, 8.60, 261.09, 2.60, 0.50, 0.80, 0, true); // bench
    addBox(M.trunk, 395.92, 9.60, 261.09, 0.14, 0.14, 3.20, 0); // pergola beam G0
    addBox(M.trunk, 395.92, 9.60, 261.09, 0.14, 0.14, 3.20, 0); // pergola beam G1
    addBox(M.trunk, 395.92, 9.60, 261.09, 0.14, 0.14, 3.20, 0); // pergola beam G2
    addBox(M.trunk, 395.92, 9.60, 261.09, 0.14, 0.14, 3.20, 0); // pergola beam G3
    if (DETAIL >= 2) {
    addBox(M.blossomGround, 395.92, 8.32, 261.09, 3.40, 0.08, 2.40, 0); // turf mat
    addSphere(M.blossom, 395.92, 9.15, 261.09, 0.14, 0.14, 0.14); // bloom Q0
    addSphere(M.blossom, 395.92, 9.15, 261.09, 0.14, 0.14, 0.14); // bloom Q1
    addSphere(M.blossom, 395.92, 9.15, 261.09, 0.14, 0.14, 0.14); // bloom Q2
    addSphere(M.blossom, 395.92, 9.15, 261.09, 0.14, 0.14, 0.14); // bloom Q3
    addSphere(M.blossom, 395.92, 9.15, 261.09, 0.14, 0.14, 0.14); // bloom Q4
    addSphere(M.lampGlow, 395.92, 9.75, 261.09, 0.10, 0.10, 0.10); // pergola lamp
    }
  }
  // ---------- MODULE 5: string-light catenaries ----------
  if (!skip(-457.05, 333.16)) { // catenary V0 S120
    placed++;
    addCyl(M.steel, -457.05, 2.60, 333.16, 0.16, 5.20); // pole A
    addCyl(M.steel, -457.05, 2.60, 333.16, 0.16, 5.20); // pole B
    addSphere(M.steel, -457.05, 5.30, 333.16, 0.14, 0.14, 0.14); // finial A
    addSphere(M.steel, -457.05, 5.30, 333.16, 0.14, 0.14, 0.14); // finial B
    addBox(M.steel, -457.05, 5.05, 333.16, 0.05, 0.05, 0.90, 0); // wire seg S0
    addSphere(M.neonGreen, -457.05, 4.89, 333.16, 0.09, 0.11, 0.09); // bulb S0
    addBox(M.steel, -457.05, 4.72, 333.16, 0.05, 0.05, 0.90, 0); // wire seg S1
    addSphere(M.neonGreen, -457.05, 4.56, 333.16, 0.09, 0.11, 0.09); // bulb S1
    addBox(M.steel, -457.05, 4.45, 333.16, 0.05, 0.05, 0.90, 0); // wire seg S2
    addSphere(M.lampGlow, -457.05, 4.29, 333.16, 0.09, 0.11, 0.09); // bulb S2
    addBox(M.steel, -457.05, 4.26, 333.16, 0.05, 0.05, 0.90, 0); // wire seg S3
    addSphere(M.neonGreen, -457.05, 4.10, 333.16, 0.09, 0.11, 0.09); // bulb S3
    addBox(M.steel, -457.05, 4.20, 333.16, 0.05, 0.05, 0.90, 0); // wire seg S4
    addSphere(M.neonGreen, -457.05, 4.04, 333.16, 0.09, 0.11, 0.09); // bulb S4
    addBox(M.steel, -457.05, 4.26, 333.16, 0.05, 0.05, 0.90, 0); // wire seg S5
    addSphere(M.lampGlow, -457.05, 4.10, 333.16, 0.09, 0.11, 0.09); // bulb S5
    addBox(M.steel, -457.05, 4.45, 333.16, 0.05, 0.05, 0.90, 0); // wire seg S6
    addSphere(M.neonGreen, -457.05, 4.29, 333.16, 0.09, 0.11, 0.09); // bulb S6
    addBox(M.steel, -457.05, 4.72, 333.16, 0.05, 0.05, 0.90, 0); // wire seg S7
    addSphere(M.neonGreen, -457.05, 4.56, 333.16, 0.09, 0.11, 0.09); // bulb S7
    addBox(M.steel, -457.05, 5.05, 333.16, 0.05, 0.05, 0.90, 0); // wire seg S8
    addSphere(M.lampGlow, -457.05, 4.89, 333.16, 0.09, 0.11, 0.09); // bulb S8
    if (DETAIL >= 2) {
    addBox(M.concrete, -457.05, 0.20, 333.16, 0.70, 0.40, 0.70, 0); // footing A
    addBox(M.concrete, -457.05, 0.20, 333.16, 0.70, 0.40, 0.70, 0); // footing B
    addBox(M.steel, -457.05, 4.95, 333.16, 0.30, 0.10, 0.30, 0); // hanger A
    addBox(M.steel, -457.05, 4.95, 333.16, 0.30, 0.10, 0.30, 0); // hanger B
    }
  }
  if (!skip(-433.69, 334.94)) { // catenary V1 S121
    placed++;
    addCyl(M.trunk, -433.69, 2.40, 334.94, 0.20, 4.80); // center pole
    addCyl(M.trunk, -433.69, 2.40, 334.94, 0.20, 4.80); // west pole
    addCyl(M.trunk, -433.69, 2.40, 334.94, 0.20, 4.80); // east pole
    addBox(M.steel, -433.69, 4.65, 334.94, 0.05, 0.05, 0.70, 90); // span0 wire W0
    addSphere(M.lampGlow, -433.69, 4.50, 334.94, 0.08, 0.10, 0.08); // span0 bulb Q0
    addBox(M.steel, -433.69, 4.30, 334.94, 0.05, 0.05, 0.70, 90); // span0 wire W1
    addSphere(M.neonOrange, -433.69, 4.15, 334.94, 0.08, 0.10, 0.08); // span0 bulb Q1
    addBox(M.steel, -433.69, 4.04, 334.94, 0.05, 0.05, 0.70, 90); // span0 wire W2
    addSphere(M.lampGlow, -433.69, 3.89, 334.94, 0.08, 0.10, 0.08); // span0 bulb Q2
    addBox(M.steel, -433.69, 3.95, 334.94, 0.05, 0.05, 0.70, 90); // span0 wire W3
    addSphere(M.neonOrange, -433.69, 3.80, 334.94, 0.08, 0.10, 0.08); // span0 bulb Q3
    addBox(M.steel, -433.69, 4.04, 334.94, 0.05, 0.05, 0.70, 90); // span0 wire W4
    addSphere(M.lampGlow, -433.69, 3.89, 334.94, 0.08, 0.10, 0.08); // span0 bulb Q4
    addBox(M.steel, -433.69, 4.30, 334.94, 0.05, 0.05, 0.70, 90); // span0 wire W5
    addSphere(M.neonOrange, -433.69, 4.15, 334.94, 0.08, 0.10, 0.08); // span0 bulb Q5
    addBox(M.steel, -433.69, 4.65, 334.94, 0.05, 0.05, 0.70, 90); // span0 wire W6
    addSphere(M.lampGlow, -433.69, 4.50, 334.94, 0.08, 0.10, 0.08); // span0 bulb Q6
    addBox(M.steel, -433.69, 4.65, 334.94, 0.05, 0.05, 0.70, 90); // span1 wire W0
    addSphere(M.lampGlow, -433.69, 4.50, 334.94, 0.08, 0.10, 0.08); // span1 bulb Q0
    addBox(M.steel, -433.69, 4.30, 334.94, 0.05, 0.05, 0.70, 90); // span1 wire W1
    addSphere(M.neonOrange, -433.69, 4.15, 334.94, 0.08, 0.10, 0.08); // span1 bulb Q1
    addBox(M.steel, -433.69, 4.04, 334.94, 0.05, 0.05, 0.70, 90); // span1 wire W2
    addSphere(M.lampGlow, -433.69, 3.89, 334.94, 0.08, 0.10, 0.08); // span1 bulb Q2
    addBox(M.steel, -433.69, 3.95, 334.94, 0.05, 0.05, 0.70, 90); // span1 wire W3
    addSphere(M.neonOrange, -433.69, 3.80, 334.94, 0.08, 0.10, 0.08); // span1 bulb Q3
    addBox(M.steel, -433.69, 4.04, 334.94, 0.05, 0.05, 0.70, 90); // span1 wire W4
    addSphere(M.lampGlow, -433.69, 3.89, 334.94, 0.08, 0.10, 0.08); // span1 bulb Q4
    addBox(M.steel, -433.69, 4.30, 334.94, 0.05, 0.05, 0.70, 90); // span1 wire W5
    addSphere(M.neonOrange, -433.69, 4.15, 334.94, 0.08, 0.10, 0.08); // span1 bulb Q5
    addBox(M.steel, -433.69, 4.65, 334.94, 0.05, 0.05, 0.70, 90); // span1 wire W6
    addSphere(M.lampGlow, -433.69, 4.50, 334.94, 0.08, 0.10, 0.08); // span1 bulb Q6
    addSphere(M.lampGlow, -433.69, 4.95, 334.94, 0.12, 0.12, 0.12); // crown lamp
    if (DETAIL >= 2) {
    addBox(M.steel, -433.69, 4.55, 334.94, 0.24, 0.10, 0.24, 90); // hanger H0
    addBox(M.steel, -433.69, 4.55, 334.94, 0.24, 0.10, 0.24, 90); // hanger H1
    addBox(M.foliage, -433.69, 0.60, 334.94, 1.60, 1.00, 1.60, 90); // base shrub
    addBox(M.concrete, -433.69, 0.15, 334.94, 3.40, 0.30, 1.20, 90); // planter curb
    }
  }
  if (!skip(-386.04, 332.27)) { // catenary V2 S122
    placed++;
    addCyl(M.steel, -386.04, 2.30, 332.27, 0.14, 4.60); // grid pole G00
    addSphere(M.neonPurple, -386.04, 4.68, 332.27, 0.09, 0.09, 0.09); // pole cap G00
    addCyl(M.steel, -386.04, 2.30, 332.27, 0.14, 4.60); // grid pole G01
    addSphere(M.neonPurple, -386.04, 4.68, 332.27, 0.09, 0.09, 0.09); // pole cap G01
    addCyl(M.steel, -386.04, 2.30, 332.27, 0.14, 4.60); // grid pole G02
    addSphere(M.neonPurple, -386.04, 4.68, 332.27, 0.09, 0.09, 0.09); // pole cap G02
    addCyl(M.steel, -386.04, 2.30, 332.27, 0.14, 4.60); // grid pole G10
    addSphere(M.neonPurple, -386.04, 4.68, 332.27, 0.09, 0.09, 0.09); // pole cap G10
    addCyl(M.steel, -386.04, 2.30, 332.27, 0.14, 4.60); // grid pole G11
    addSphere(M.neonPurple, -386.04, 4.68, 332.27, 0.09, 0.09, 0.09); // pole cap G11
    addCyl(M.steel, -386.04, 2.30, 332.27, 0.14, 4.60); // grid pole G12
    addSphere(M.neonPurple, -386.04, 4.68, 332.27, 0.09, 0.09, 0.09); // pole cap G12
    addCyl(M.steel, -386.04, 2.30, 332.27, 0.14, 4.60); // grid pole G20
    addSphere(M.neonPurple, -386.04, 4.68, 332.27, 0.09, 0.09, 0.09); // pole cap G20
    addCyl(M.steel, -386.04, 2.30, 332.27, 0.14, 4.60); // grid pole G21
    addSphere(M.neonPurple, -386.04, 4.68, 332.27, 0.09, 0.09, 0.09); // pole cap G21
    addCyl(M.steel, -386.04, 2.30, 332.27, 0.14, 4.60); // grid pole G22
    addSphere(M.neonPurple, -386.04, 4.68, 332.27, 0.09, 0.09, 0.09); // pole cap G22
    addBox(M.steel, -386.04, 3.90, 332.27, 0.05, 0.05, 1.10, 0); // grid wire E0
    addSphere(M.lampGlow, -386.04, 3.75, 332.27, 0.08, 0.10, 0.08); // grid bulb E0
    addBox(M.steel, -386.04, 3.84, 332.27, 0.05, 0.05, 1.10, 30); // grid wire E1
    addSphere(M.neonPurple, -386.04, 3.69, 332.27, 0.08, 0.10, 0.08); // grid bulb E1
    addBox(M.steel, -386.04, 3.78, 332.27, 0.05, 0.05, 1.10, 60); // grid wire E2
    addSphere(M.lampGlow, -386.04, 3.63, 332.27, 0.08, 0.10, 0.08); // grid bulb E2
    addBox(M.steel, -386.04, 3.90, 332.27, 0.05, 0.05, 1.10, 90); // grid wire E3
    addSphere(M.neonPurple, -386.04, 3.75, 332.27, 0.08, 0.10, 0.08); // grid bulb E3
    addBox(M.steel, -386.04, 3.84, 332.27, 0.05, 0.05, 1.10, 120); // grid wire E4
    addSphere(M.lampGlow, -386.04, 3.69, 332.27, 0.08, 0.10, 0.08); // grid bulb E4
    addBox(M.steel, -386.04, 3.78, 332.27, 0.05, 0.05, 1.10, 150); // grid wire E5
    addSphere(M.neonPurple, -386.04, 3.63, 332.27, 0.08, 0.10, 0.08); // grid bulb E5
    addBox(M.steel, -386.04, 3.90, 332.27, 0.05, 0.05, 1.10, 0); // grid wire E6
    addSphere(M.lampGlow, -386.04, 3.75, 332.27, 0.08, 0.10, 0.08); // grid bulb E6
    addBox(M.steel, -386.04, 3.84, 332.27, 0.05, 0.05, 1.10, 30); // grid wire E7
    addSphere(M.neonPurple, -386.04, 3.69, 332.27, 0.08, 0.10, 0.08); // grid bulb E7
    addBox(M.steel, -386.04, 3.78, 332.27, 0.05, 0.05, 1.10, 60); // grid wire E8
    addSphere(M.lampGlow, -386.04, 3.63, 332.27, 0.08, 0.10, 0.08); // grid bulb E8
    addBox(M.steel, -386.04, 3.90, 332.27, 0.05, 0.05, 1.10, 90); // grid wire E9
    addSphere(M.neonPurple, -386.04, 3.75, 332.27, 0.08, 0.10, 0.08); // grid bulb E9
    addBox(M.steel, -386.04, 3.84, 332.27, 0.05, 0.05, 1.10, 120); // grid wire E10
    addSphere(M.lampGlow, -386.04, 3.69, 332.27, 0.08, 0.10, 0.08); // grid bulb E10
    addBox(M.steel, -386.04, 3.78, 332.27, 0.05, 0.05, 1.10, 150); // grid wire E11
    addSphere(M.neonPurple, -386.04, 3.63, 332.27, 0.08, 0.10, 0.08); // grid bulb E11
    if (DETAIL >= 2) {
    addBox(M.steel, -386.04, 4.50, 332.27, 6.60, 0.08, 0.10, 180); // perimeter rail N
    addBox(M.steel, -386.04, 4.50, 332.27, 0.10, 0.08, 6.60, 180); // perimeter rail E
    addBox(M.concrete, -386.04, 0.20, 332.27, 0.60, 0.40, 0.60, 180); // footing F0
    addBox(M.concrete, -386.04, 0.20, 332.27, 0.60, 0.40, 0.60, 180); // footing F1
    addBox(M.concrete, -386.04, 0.20, 332.27, 0.60, 0.40, 0.60, 180); // footing F2
    addBox(M.concrete, -386.04, 0.20, 332.27, 0.60, 0.40, 0.60, 180); // footing F3
    }
  }
  if (!skip(-349.37, 330.01)) { // catenary V3 S123
    placed++;
    addBox(M.brickNeo, -349.37, 3.40, 330.01, 1.20, 5.20, 1.20, 0, true); // anchor pier
    addBox(M.marbleDark, -349.37, 6.10, 330.01, 1.40, 0.20, 1.40, 0); // pier cap
    addCyl(M.steel, -349.37, 2.50, 330.01, 0.16, 5.00); // fan pole
    addBox(M.steel, -349.37, 5.30, 330.01, 0.05, 0.05, 1.30, 0); // fan wire F0
    addSphere(M.lampGlow, -349.37, 5.12, 330.01, 0.08, 0.10, 0.08); // fan0 bulb B0
    addSphere(M.neonCyan, -349.37, 5.07, 330.01, 0.08, 0.10, 0.08); // fan0 bulb B1
    addSphere(M.lampGlow, -349.37, 5.02, 330.01, 0.08, 0.10, 0.08); // fan0 bulb B2
    addSphere(M.neonCyan, -349.37, 4.97, 330.01, 0.08, 0.10, 0.08); // fan0 bulb B3
    addBox(M.steel, -349.37, 5.85, 330.01, 0.20, 0.10, 0.20, 0); // bracket F0
    addBox(M.steel, -349.37, 5.08, 330.01, 0.05, 0.05, 1.30, 36); // fan wire F1
    addSphere(M.lampGlow, -349.37, 4.90, 330.01, 0.08, 0.10, 0.08); // fan1 bulb B0
    addSphere(M.neonCyan, -349.37, 4.85, 330.01, 0.08, 0.10, 0.08); // fan1 bulb B1
    addSphere(M.lampGlow, -349.37, 4.80, 330.01, 0.08, 0.10, 0.08); // fan1 bulb B2
    addSphere(M.neonCyan, -349.37, 4.75, 330.01, 0.08, 0.10, 0.08); // fan1 bulb B3
    addBox(M.steel, -349.37, 5.80, 330.01, 0.20, 0.10, 0.20, 36); // bracket F1
    addBox(M.steel, -349.37, 4.86, 330.01, 0.05, 0.05, 1.30, 72); // fan wire F2
    addSphere(M.lampGlow, -349.37, 4.68, 330.01, 0.08, 0.10, 0.08); // fan2 bulb B0
    addSphere(M.neonCyan, -349.37, 4.63, 330.01, 0.08, 0.10, 0.08); // fan2 bulb B1
    addSphere(M.lampGlow, -349.37, 4.58, 330.01, 0.08, 0.10, 0.08); // fan2 bulb B2
    addSphere(M.neonCyan, -349.37, 4.53, 330.01, 0.08, 0.10, 0.08); // fan2 bulb B3
    addBox(M.steel, -349.37, 5.75, 330.01, 0.20, 0.10, 0.20, 72); // bracket F2
    addBox(M.steel, -349.37, 4.64, 330.01, 0.05, 0.05, 1.30, 108); // fan wire F3
    addSphere(M.lampGlow, -349.37, 4.46, 330.01, 0.08, 0.10, 0.08); // fan3 bulb B0
    addSphere(M.neonCyan, -349.37, 4.41, 330.01, 0.08, 0.10, 0.08); // fan3 bulb B1
    addSphere(M.lampGlow, -349.37, 4.36, 330.01, 0.08, 0.10, 0.08); // fan3 bulb B2
    addSphere(M.neonCyan, -349.37, 4.31, 330.01, 0.08, 0.10, 0.08); // fan3 bulb B3
    addBox(M.steel, -349.37, 5.70, 330.01, 0.20, 0.10, 0.20, 108); // bracket F3
    addBox(M.steel, -349.37, 4.42, 330.01, 0.05, 0.05, 1.30, 144); // fan wire F4
    addSphere(M.lampGlow, -349.37, 4.24, 330.01, 0.08, 0.10, 0.08); // fan4 bulb B0
    addSphere(M.neonCyan, -349.37, 4.19, 330.01, 0.08, 0.10, 0.08); // fan4 bulb B1
    addSphere(M.lampGlow, -349.37, 4.14, 330.01, 0.08, 0.10, 0.08); // fan4 bulb B2
    addSphere(M.neonCyan, -349.37, 4.09, 330.01, 0.08, 0.10, 0.08); // fan4 bulb B3
    addBox(M.steel, -349.37, 5.65, 330.01, 0.20, 0.10, 0.20, 144); // bracket F4
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, -349.37, 6.35, 330.01, 0.11, 0.11, 0.11); // pier beacon
    addBox(M.steel, -349.37, 0.45, 330.01, 1.50, 0.14, 1.50, 0); // pier plinth
    if (DETAIL >= 3) {
    addBox(M.neonCyan, -349.37, 5.60, 330.01, 1.30, 0.09, 0.12, 0); // pier tube
    }
    }
  }
  if (!skip(-318.77, 332.48)) { // catenary V4 S124
    placed++;
    addCyl(M.steel, -318.77, 2.70, 332.48, 0.15, 5.40); // alley pole A0
    addBox(M.concrete, -318.77, 0.20, 332.48, 0.65, 0.40, 0.65, 270); // footing A0
    addSphere(M.neonGold, -318.77, 5.48, 332.48, 0.09, 0.09, 0.09); // pole cap A0
    addCyl(M.steel, -318.77, 2.70, 332.48, 0.15, 5.40); // alley pole A1
    addBox(M.concrete, -318.77, 0.20, 332.48, 0.65, 0.40, 0.65, 270); // footing A1
    addSphere(M.neonGold, -318.77, 5.48, 332.48, 0.09, 0.09, 0.09); // pole cap A1
    addCyl(M.steel, -318.77, 2.70, 332.48, 0.15, 5.40); // alley pole A2
    addBox(M.concrete, -318.77, 0.20, 332.48, 0.65, 0.40, 0.65, 270); // footing A2
    addSphere(M.neonGold, -318.77, 5.48, 332.48, 0.09, 0.09, 0.09); // pole cap A2
    addCyl(M.steel, -318.77, 2.70, 332.48, 0.15, 5.40); // alley pole A3
    addBox(M.concrete, -318.77, 0.20, 332.48, 0.65, 0.40, 0.65, 270); // footing A3
    addSphere(M.neonGold, -318.77, 5.48, 332.48, 0.09, 0.09, 0.09); // pole cap A3
    addBox(M.steel, -318.77, 5.15, 332.48, 0.05, 0.05, 0.80, 0); // zig0 wire Z0
    addSphere(M.neonGold, -318.77, 5.00, 332.48, 0.08, 0.10, 0.08); // zig0 bulb Z0
    addBox(M.steel, -318.77, 4.80, 332.48, 0.05, 0.05, 0.80, 7); // zig0 wire Z1
    addSphere(M.lampGlow, -318.77, 4.65, 332.48, 0.08, 0.10, 0.08); // zig0 bulb Z1
    addBox(M.steel, -318.77, 4.58, 332.48, 0.05, 0.05, 0.80, 14); // zig0 wire Z2
    addSphere(M.neonGold, -318.77, 4.43, 332.48, 0.08, 0.10, 0.08); // zig0 bulb Z2
    addBox(M.steel, -318.77, 4.58, 332.48, 0.05, 0.05, 0.80, 21); // zig0 wire Z3
    addSphere(M.lampGlow, -318.77, 4.43, 332.48, 0.08, 0.10, 0.08); // zig0 bulb Z3
    addBox(M.steel, -318.77, 4.80, 332.48, 0.05, 0.05, 0.80, 28); // zig0 wire Z4
    addSphere(M.neonGold, -318.77, 4.65, 332.48, 0.08, 0.10, 0.08); // zig0 bulb Z4
    addBox(M.steel, -318.77, 5.15, 332.48, 0.05, 0.05, 0.80, 35); // zig0 wire Z5
    addSphere(M.lampGlow, -318.77, 5.00, 332.48, 0.08, 0.10, 0.08); // zig0 bulb Z5
    addBox(M.steel, -318.77, 5.03, 332.48, 0.05, 0.05, 0.80, 45); // zig1 wire Z0
    addSphere(M.neonGold, -318.77, 4.88, 332.48, 0.08, 0.10, 0.08); // zig1 bulb Z0
    addBox(M.steel, -318.77, 4.68, 332.48, 0.05, 0.05, 0.80, 52); // zig1 wire Z1
    addSphere(M.lampGlow, -318.77, 4.53, 332.48, 0.08, 0.10, 0.08); // zig1 bulb Z1
    addBox(M.steel, -318.77, 4.46, 332.48, 0.05, 0.05, 0.80, 59); // zig1 wire Z2
    addSphere(M.neonGold, -318.77, 4.31, 332.48, 0.08, 0.10, 0.08); // zig1 bulb Z2
    addBox(M.steel, -318.77, 4.46, 332.48, 0.05, 0.05, 0.80, 66); // zig1 wire Z3
    addSphere(M.lampGlow, -318.77, 4.31, 332.48, 0.08, 0.10, 0.08); // zig1 bulb Z3
    addBox(M.steel, -318.77, 4.68, 332.48, 0.05, 0.05, 0.80, 73); // zig1 wire Z4
    addSphere(M.neonGold, -318.77, 4.53, 332.48, 0.08, 0.10, 0.08); // zig1 bulb Z4
    addBox(M.steel, -318.77, 5.03, 332.48, 0.05, 0.05, 0.80, 80); // zig1 wire Z5
    addSphere(M.lampGlow, -318.77, 4.88, 332.48, 0.08, 0.10, 0.08); // zig1 bulb Z5
    addBox(M.steel, -318.77, 4.91, 332.48, 0.05, 0.05, 0.80, 90); // zig2 wire Z0
    addSphere(M.neonGold, -318.77, 4.76, 332.48, 0.08, 0.10, 0.08); // zig2 bulb Z0
    addBox(M.steel, -318.77, 4.56, 332.48, 0.05, 0.05, 0.80, 97); // zig2 wire Z1
    addSphere(M.lampGlow, -318.77, 4.41, 332.48, 0.08, 0.10, 0.08); // zig2 bulb Z1
    addBox(M.steel, -318.77, 4.34, 332.48, 0.05, 0.05, 0.80, 104); // zig2 wire Z2
    addSphere(M.neonGold, -318.77, 4.19, 332.48, 0.08, 0.10, 0.08); // zig2 bulb Z2
    addBox(M.steel, -318.77, 4.34, 332.48, 0.05, 0.05, 0.80, 111); // zig2 wire Z3
    addSphere(M.lampGlow, -318.77, 4.19, 332.48, 0.08, 0.10, 0.08); // zig2 bulb Z3
    addBox(M.steel, -318.77, 4.56, 332.48, 0.05, 0.05, 0.80, 118); // zig2 wire Z4
    addSphere(M.neonGold, -318.77, 4.41, 332.48, 0.08, 0.10, 0.08); // zig2 bulb Z4
    addBox(M.steel, -318.77, 4.91, 332.48, 0.05, 0.05, 0.80, 125); // zig2 wire Z5
    addSphere(M.lampGlow, -318.77, 4.76, 332.48, 0.08, 0.10, 0.08); // zig2 bulb Z5
    if (DETAIL >= 2) {
    addBox(M.asphalt, -318.77, 0.06, 332.48, 3.20, 0.08, 7.40, 270); // alley mat
    addBox(M.laneDash, -318.77, 0.12, 332.48, 0.24, 0.02, 1.40, 270); // dash D0
    addBox(M.laneDash, -318.77, 0.12, 332.48, 0.24, 0.02, 1.40, 270); // dash D1
    addBox(M.laneDash, -318.77, 0.12, 332.48, 0.24, 0.02, 1.40, 270); // dash D2
    }
  }
  if (!skip(-292.41, 331.19)) { // catenary V0 S125
    placed++;
    addCyl(M.steel, -292.41, 2.60, 331.19, 0.16, 5.20); // pole A
    addCyl(M.steel, -292.41, 2.60, 331.19, 0.16, 5.20); // pole B
    addSphere(M.steel, -292.41, 5.30, 331.19, 0.14, 0.14, 0.14); // finial A
    addSphere(M.steel, -292.41, 5.30, 331.19, 0.14, 0.14, 0.14); // finial B
    addBox(M.steel, -292.41, 5.05, 331.19, 0.05, 0.05, 0.90, 180); // wire seg S0
    addSphere(M.neonPink, -292.41, 4.89, 331.19, 0.09, 0.11, 0.09); // bulb S0
    addBox(M.steel, -292.41, 4.72, 331.19, 0.05, 0.05, 0.90, 180); // wire seg S1
    addSphere(M.neonPink, -292.41, 4.56, 331.19, 0.09, 0.11, 0.09); // bulb S1
    addBox(M.steel, -292.41, 4.45, 331.19, 0.05, 0.05, 0.90, 180); // wire seg S2
    addSphere(M.lampGlow, -292.41, 4.29, 331.19, 0.09, 0.11, 0.09); // bulb S2
    addBox(M.steel, -292.41, 4.26, 331.19, 0.05, 0.05, 0.90, 180); // wire seg S3
    addSphere(M.neonPink, -292.41, 4.10, 331.19, 0.09, 0.11, 0.09); // bulb S3
    addBox(M.steel, -292.41, 4.20, 331.19, 0.05, 0.05, 0.90, 180); // wire seg S4
    addSphere(M.neonPink, -292.41, 4.04, 331.19, 0.09, 0.11, 0.09); // bulb S4
    addBox(M.steel, -292.41, 4.26, 331.19, 0.05, 0.05, 0.90, 180); // wire seg S5
    addSphere(M.lampGlow, -292.41, 4.10, 331.19, 0.09, 0.11, 0.09); // bulb S5
    addBox(M.steel, -292.41, 4.45, 331.19, 0.05, 0.05, 0.90, 180); // wire seg S6
    addSphere(M.neonPink, -292.41, 4.29, 331.19, 0.09, 0.11, 0.09); // bulb S6
    addBox(M.steel, -292.41, 4.72, 331.19, 0.05, 0.05, 0.90, 180); // wire seg S7
    addSphere(M.neonPink, -292.41, 4.56, 331.19, 0.09, 0.11, 0.09); // bulb S7
    addBox(M.steel, -292.41, 5.05, 331.19, 0.05, 0.05, 0.90, 180); // wire seg S8
    addSphere(M.lampGlow, -292.41, 4.89, 331.19, 0.09, 0.11, 0.09); // bulb S8
    if (DETAIL >= 2) {
    addBox(M.concrete, -292.41, 0.20, 331.19, 0.70, 0.40, 0.70, 180); // footing A
    addBox(M.concrete, -292.41, 0.20, 331.19, 0.70, 0.40, 0.70, 180); // footing B
    addBox(M.steel, -292.41, 4.95, 331.19, 0.30, 0.10, 0.30, 180); // hanger A
    addBox(M.steel, -292.41, 4.95, 331.19, 0.30, 0.10, 0.30, 180); // hanger B
    }
  }
  if (!skip(-258.10, 334.44)) { // catenary V1 S126
    placed++;
    addCyl(M.trunk, -258.10, 2.40, 334.44, 0.20, 4.80); // center pole
    addCyl(M.trunk, -258.10, 2.40, 334.44, 0.20, 4.80); // west pole
    addCyl(M.trunk, -258.10, 2.40, 334.44, 0.20, 4.80); // east pole
    addBox(M.steel, -258.10, 4.65, 334.44, 0.05, 0.05, 0.70, 0); // span0 wire W0
    addSphere(M.lampGlow, -258.10, 4.50, 334.44, 0.08, 0.10, 0.08); // span0 bulb Q0
    addBox(M.steel, -258.10, 4.30, 334.44, 0.05, 0.05, 0.70, 0); // span0 wire W1
    addSphere(M.neonGreen, -258.10, 4.15, 334.44, 0.08, 0.10, 0.08); // span0 bulb Q1
    addBox(M.steel, -258.10, 4.04, 334.44, 0.05, 0.05, 0.70, 0); // span0 wire W2
    addSphere(M.lampGlow, -258.10, 3.89, 334.44, 0.08, 0.10, 0.08); // span0 bulb Q2
    addBox(M.steel, -258.10, 3.95, 334.44, 0.05, 0.05, 0.70, 0); // span0 wire W3
    addSphere(M.neonGreen, -258.10, 3.80, 334.44, 0.08, 0.10, 0.08); // span0 bulb Q3
    addBox(M.steel, -258.10, 4.04, 334.44, 0.05, 0.05, 0.70, 0); // span0 wire W4
    addSphere(M.lampGlow, -258.10, 3.89, 334.44, 0.08, 0.10, 0.08); // span0 bulb Q4
    addBox(M.steel, -258.10, 4.30, 334.44, 0.05, 0.05, 0.70, 0); // span0 wire W5
    addSphere(M.neonGreen, -258.10, 4.15, 334.44, 0.08, 0.10, 0.08); // span0 bulb Q5
    addBox(M.steel, -258.10, 4.65, 334.44, 0.05, 0.05, 0.70, 0); // span0 wire W6
    addSphere(M.lampGlow, -258.10, 4.50, 334.44, 0.08, 0.10, 0.08); // span0 bulb Q6
    addBox(M.steel, -258.10, 4.65, 334.44, 0.05, 0.05, 0.70, 0); // span1 wire W0
    addSphere(M.lampGlow, -258.10, 4.50, 334.44, 0.08, 0.10, 0.08); // span1 bulb Q0
    addBox(M.steel, -258.10, 4.30, 334.44, 0.05, 0.05, 0.70, 0); // span1 wire W1
    addSphere(M.neonGreen, -258.10, 4.15, 334.44, 0.08, 0.10, 0.08); // span1 bulb Q1
    addBox(M.steel, -258.10, 4.04, 334.44, 0.05, 0.05, 0.70, 0); // span1 wire W2
    addSphere(M.lampGlow, -258.10, 3.89, 334.44, 0.08, 0.10, 0.08); // span1 bulb Q2
    addBox(M.steel, -258.10, 3.95, 334.44, 0.05, 0.05, 0.70, 0); // span1 wire W3
    addSphere(M.neonGreen, -258.10, 3.80, 334.44, 0.08, 0.10, 0.08); // span1 bulb Q3
    addBox(M.steel, -258.10, 4.04, 334.44, 0.05, 0.05, 0.70, 0); // span1 wire W4
    addSphere(M.lampGlow, -258.10, 3.89, 334.44, 0.08, 0.10, 0.08); // span1 bulb Q4
    addBox(M.steel, -258.10, 4.30, 334.44, 0.05, 0.05, 0.70, 0); // span1 wire W5
    addSphere(M.neonGreen, -258.10, 4.15, 334.44, 0.08, 0.10, 0.08); // span1 bulb Q5
    addBox(M.steel, -258.10, 4.65, 334.44, 0.05, 0.05, 0.70, 0); // span1 wire W6
    addSphere(M.lampGlow, -258.10, 4.50, 334.44, 0.08, 0.10, 0.08); // span1 bulb Q6
    addSphere(M.lampGlow, -258.10, 4.95, 334.44, 0.12, 0.12, 0.12); // crown lamp
    if (DETAIL >= 2) {
    addBox(M.steel, -258.10, 4.55, 334.44, 0.24, 0.10, 0.24, 0); // hanger H0
    addBox(M.steel, -258.10, 4.55, 334.44, 0.24, 0.10, 0.24, 0); // hanger H1
    addBox(M.foliage, -258.10, 0.60, 334.44, 1.60, 1.00, 1.60, 0); // base shrub
    addBox(M.concrete, -258.10, 0.15, 334.44, 3.40, 0.30, 1.20, 0); // planter curb
    }
  }
  if (!skip(-212.38, 334.22)) { // catenary V2 S127
    placed++;
    addCyl(M.steel, -212.38, 2.30, 334.22, 0.14, 4.60); // grid pole G00
    addSphere(M.neonOrange, -212.38, 4.68, 334.22, 0.09, 0.09, 0.09); // pole cap G00
    addCyl(M.steel, -212.38, 2.30, 334.22, 0.14, 4.60); // grid pole G01
    addSphere(M.neonOrange, -212.38, 4.68, 334.22, 0.09, 0.09, 0.09); // pole cap G01
    addCyl(M.steel, -212.38, 2.30, 334.22, 0.14, 4.60); // grid pole G02
    addSphere(M.neonOrange, -212.38, 4.68, 334.22, 0.09, 0.09, 0.09); // pole cap G02
    addCyl(M.steel, -212.38, 2.30, 334.22, 0.14, 4.60); // grid pole G10
    addSphere(M.neonOrange, -212.38, 4.68, 334.22, 0.09, 0.09, 0.09); // pole cap G10
    addCyl(M.steel, -212.38, 2.30, 334.22, 0.14, 4.60); // grid pole G11
    addSphere(M.neonOrange, -212.38, 4.68, 334.22, 0.09, 0.09, 0.09); // pole cap G11
    addCyl(M.steel, -212.38, 2.30, 334.22, 0.14, 4.60); // grid pole G12
    addSphere(M.neonOrange, -212.38, 4.68, 334.22, 0.09, 0.09, 0.09); // pole cap G12
    addCyl(M.steel, -212.38, 2.30, 334.22, 0.14, 4.60); // grid pole G20
    addSphere(M.neonOrange, -212.38, 4.68, 334.22, 0.09, 0.09, 0.09); // pole cap G20
    addCyl(M.steel, -212.38, 2.30, 334.22, 0.14, 4.60); // grid pole G21
    addSphere(M.neonOrange, -212.38, 4.68, 334.22, 0.09, 0.09, 0.09); // pole cap G21
    addCyl(M.steel, -212.38, 2.30, 334.22, 0.14, 4.60); // grid pole G22
    addSphere(M.neonOrange, -212.38, 4.68, 334.22, 0.09, 0.09, 0.09); // pole cap G22
    addBox(M.steel, -212.38, 3.90, 334.22, 0.05, 0.05, 1.10, 0); // grid wire E0
    addSphere(M.lampGlow, -212.38, 3.75, 334.22, 0.08, 0.10, 0.08); // grid bulb E0
    addBox(M.steel, -212.38, 3.84, 334.22, 0.05, 0.05, 1.10, 30); // grid wire E1
    addSphere(M.neonOrange, -212.38, 3.69, 334.22, 0.08, 0.10, 0.08); // grid bulb E1
    addBox(M.steel, -212.38, 3.78, 334.22, 0.05, 0.05, 1.10, 60); // grid wire E2
    addSphere(M.lampGlow, -212.38, 3.63, 334.22, 0.08, 0.10, 0.08); // grid bulb E2
    addBox(M.steel, -212.38, 3.90, 334.22, 0.05, 0.05, 1.10, 90); // grid wire E3
    addSphere(M.neonOrange, -212.38, 3.75, 334.22, 0.08, 0.10, 0.08); // grid bulb E3
    addBox(M.steel, -212.38, 3.84, 334.22, 0.05, 0.05, 1.10, 120); // grid wire E4
    addSphere(M.lampGlow, -212.38, 3.69, 334.22, 0.08, 0.10, 0.08); // grid bulb E4
    addBox(M.steel, -212.38, 3.78, 334.22, 0.05, 0.05, 1.10, 150); // grid wire E5
    addSphere(M.neonOrange, -212.38, 3.63, 334.22, 0.08, 0.10, 0.08); // grid bulb E5
    addBox(M.steel, -212.38, 3.90, 334.22, 0.05, 0.05, 1.10, 0); // grid wire E6
    addSphere(M.lampGlow, -212.38, 3.75, 334.22, 0.08, 0.10, 0.08); // grid bulb E6
    addBox(M.steel, -212.38, 3.84, 334.22, 0.05, 0.05, 1.10, 30); // grid wire E7
    addSphere(M.neonOrange, -212.38, 3.69, 334.22, 0.08, 0.10, 0.08); // grid bulb E7
    addBox(M.steel, -212.38, 3.78, 334.22, 0.05, 0.05, 1.10, 60); // grid wire E8
    addSphere(M.lampGlow, -212.38, 3.63, 334.22, 0.08, 0.10, 0.08); // grid bulb E8
    addBox(M.steel, -212.38, 3.90, 334.22, 0.05, 0.05, 1.10, 90); // grid wire E9
    addSphere(M.neonOrange, -212.38, 3.75, 334.22, 0.08, 0.10, 0.08); // grid bulb E9
    addBox(M.steel, -212.38, 3.84, 334.22, 0.05, 0.05, 1.10, 120); // grid wire E10
    addSphere(M.lampGlow, -212.38, 3.69, 334.22, 0.08, 0.10, 0.08); // grid bulb E10
    addBox(M.steel, -212.38, 3.78, 334.22, 0.05, 0.05, 1.10, 150); // grid wire E11
    addSphere(M.neonOrange, -212.38, 3.63, 334.22, 0.08, 0.10, 0.08); // grid bulb E11
    if (DETAIL >= 2) {
    addBox(M.steel, -212.38, 4.50, 334.22, 6.60, 0.08, 0.10, 180); // perimeter rail N
    addBox(M.steel, -212.38, 4.50, 334.22, 0.10, 0.08, 6.60, 180); // perimeter rail E
    addBox(M.concrete, -212.38, 0.20, 334.22, 0.60, 0.40, 0.60, 180); // footing F0
    addBox(M.concrete, -212.38, 0.20, 334.22, 0.60, 0.40, 0.60, 180); // footing F1
    addBox(M.concrete, -212.38, 0.20, 334.22, 0.60, 0.40, 0.60, 180); // footing F2
    addBox(M.concrete, -212.38, 0.20, 334.22, 0.60, 0.40, 0.60, 180); // footing F3
    }
  }
  if (!skip(-172.74, 333.85)) { // catenary V3 S128
    placed++;
    addBox(M.brickNeo, -172.74, 3.40, 333.85, 1.20, 5.20, 1.20, 180, true); // anchor pier
    addBox(M.marbleDark, -172.74, 6.10, 333.85, 1.40, 0.20, 1.40, 180); // pier cap
    addCyl(M.steel, -172.74, 2.50, 333.85, 0.16, 5.00); // fan pole
    addBox(M.steel, -172.74, 5.30, 333.85, 0.05, 0.05, 1.30, 0); // fan wire F0
    addSphere(M.lampGlow, -172.74, 5.12, 333.85, 0.08, 0.10, 0.08); // fan0 bulb B0
    addSphere(M.neonPurple, -172.74, 5.07, 333.85, 0.08, 0.10, 0.08); // fan0 bulb B1
    addSphere(M.lampGlow, -172.74, 5.02, 333.85, 0.08, 0.10, 0.08); // fan0 bulb B2
    addSphere(M.neonPurple, -172.74, 4.97, 333.85, 0.08, 0.10, 0.08); // fan0 bulb B3
    addBox(M.steel, -172.74, 5.85, 333.85, 0.20, 0.10, 0.20, 0); // bracket F0
    addBox(M.steel, -172.74, 5.08, 333.85, 0.05, 0.05, 1.30, 36); // fan wire F1
    addSphere(M.lampGlow, -172.74, 4.90, 333.85, 0.08, 0.10, 0.08); // fan1 bulb B0
    addSphere(M.neonPurple, -172.74, 4.85, 333.85, 0.08, 0.10, 0.08); // fan1 bulb B1
    addSphere(M.lampGlow, -172.74, 4.80, 333.85, 0.08, 0.10, 0.08); // fan1 bulb B2
    addSphere(M.neonPurple, -172.74, 4.75, 333.85, 0.08, 0.10, 0.08); // fan1 bulb B3
    addBox(M.steel, -172.74, 5.80, 333.85, 0.20, 0.10, 0.20, 36); // bracket F1
    addBox(M.steel, -172.74, 4.86, 333.85, 0.05, 0.05, 1.30, 72); // fan wire F2
    addSphere(M.lampGlow, -172.74, 4.68, 333.85, 0.08, 0.10, 0.08); // fan2 bulb B0
    addSphere(M.neonPurple, -172.74, 4.63, 333.85, 0.08, 0.10, 0.08); // fan2 bulb B1
    addSphere(M.lampGlow, -172.74, 4.58, 333.85, 0.08, 0.10, 0.08); // fan2 bulb B2
    addSphere(M.neonPurple, -172.74, 4.53, 333.85, 0.08, 0.10, 0.08); // fan2 bulb B3
    addBox(M.steel, -172.74, 5.75, 333.85, 0.20, 0.10, 0.20, 72); // bracket F2
    addBox(M.steel, -172.74, 4.64, 333.85, 0.05, 0.05, 1.30, 108); // fan wire F3
    addSphere(M.lampGlow, -172.74, 4.46, 333.85, 0.08, 0.10, 0.08); // fan3 bulb B0
    addSphere(M.neonPurple, -172.74, 4.41, 333.85, 0.08, 0.10, 0.08); // fan3 bulb B1
    addSphere(M.lampGlow, -172.74, 4.36, 333.85, 0.08, 0.10, 0.08); // fan3 bulb B2
    addSphere(M.neonPurple, -172.74, 4.31, 333.85, 0.08, 0.10, 0.08); // fan3 bulb B3
    addBox(M.steel, -172.74, 5.70, 333.85, 0.20, 0.10, 0.20, 108); // bracket F3
    addBox(M.steel, -172.74, 4.42, 333.85, 0.05, 0.05, 1.30, 144); // fan wire F4
    addSphere(M.lampGlow, -172.74, 4.24, 333.85, 0.08, 0.10, 0.08); // fan4 bulb B0
    addSphere(M.neonPurple, -172.74, 4.19, 333.85, 0.08, 0.10, 0.08); // fan4 bulb B1
    addSphere(M.lampGlow, -172.74, 4.14, 333.85, 0.08, 0.10, 0.08); // fan4 bulb B2
    addSphere(M.neonPurple, -172.74, 4.09, 333.85, 0.08, 0.10, 0.08); // fan4 bulb B3
    addBox(M.steel, -172.74, 5.65, 333.85, 0.20, 0.10, 0.20, 144); // bracket F4
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, -172.74, 6.35, 333.85, 0.11, 0.11, 0.11); // pier beacon
    addBox(M.steel, -172.74, 0.45, 333.85, 1.50, 0.14, 1.50, 180); // pier plinth
    if (DETAIL >= 3) {
    addBox(M.neonPurple, -172.74, 5.60, 333.85, 1.30, 0.09, 0.12, 180); // pier tube
    }
    }
  }
  if (!skip(-141.97, 331.70)) { // catenary V4 S129
    placed++;
    addCyl(M.steel, -141.97, 2.70, 331.70, 0.15, 5.40); // alley pole A0
    addBox(M.concrete, -141.97, 0.20, 331.70, 0.65, 0.40, 0.65, 0); // footing A0
    addSphere(M.neonCyan, -141.97, 5.48, 331.70, 0.09, 0.09, 0.09); // pole cap A0
    addCyl(M.steel, -141.97, 2.70, 331.70, 0.15, 5.40); // alley pole A1
    addBox(M.concrete, -141.97, 0.20, 331.70, 0.65, 0.40, 0.65, 0); // footing A1
    addSphere(M.neonCyan, -141.97, 5.48, 331.70, 0.09, 0.09, 0.09); // pole cap A1
    addCyl(M.steel, -141.97, 2.70, 331.70, 0.15, 5.40); // alley pole A2
    addBox(M.concrete, -141.97, 0.20, 331.70, 0.65, 0.40, 0.65, 0); // footing A2
    addSphere(M.neonCyan, -141.97, 5.48, 331.70, 0.09, 0.09, 0.09); // pole cap A2
    addCyl(M.steel, -141.97, 2.70, 331.70, 0.15, 5.40); // alley pole A3
    addBox(M.concrete, -141.97, 0.20, 331.70, 0.65, 0.40, 0.65, 0); // footing A3
    addSphere(M.neonCyan, -141.97, 5.48, 331.70, 0.09, 0.09, 0.09); // pole cap A3
    addBox(M.steel, -141.97, 5.15, 331.70, 0.05, 0.05, 0.80, 0); // zig0 wire Z0
    addSphere(M.neonCyan, -141.97, 5.00, 331.70, 0.08, 0.10, 0.08); // zig0 bulb Z0
    addBox(M.steel, -141.97, 4.80, 331.70, 0.05, 0.05, 0.80, 7); // zig0 wire Z1
    addSphere(M.lampGlow, -141.97, 4.65, 331.70, 0.08, 0.10, 0.08); // zig0 bulb Z1
    addBox(M.steel, -141.97, 4.58, 331.70, 0.05, 0.05, 0.80, 14); // zig0 wire Z2
    addSphere(M.neonCyan, -141.97, 4.43, 331.70, 0.08, 0.10, 0.08); // zig0 bulb Z2
    addBox(M.steel, -141.97, 4.58, 331.70, 0.05, 0.05, 0.80, 21); // zig0 wire Z3
    addSphere(M.lampGlow, -141.97, 4.43, 331.70, 0.08, 0.10, 0.08); // zig0 bulb Z3
    addBox(M.steel, -141.97, 4.80, 331.70, 0.05, 0.05, 0.80, 28); // zig0 wire Z4
    addSphere(M.neonCyan, -141.97, 4.65, 331.70, 0.08, 0.10, 0.08); // zig0 bulb Z4
    addBox(M.steel, -141.97, 5.15, 331.70, 0.05, 0.05, 0.80, 35); // zig0 wire Z5
    addSphere(M.lampGlow, -141.97, 5.00, 331.70, 0.08, 0.10, 0.08); // zig0 bulb Z5
    addBox(M.steel, -141.97, 5.03, 331.70, 0.05, 0.05, 0.80, 45); // zig1 wire Z0
    addSphere(M.neonCyan, -141.97, 4.88, 331.70, 0.08, 0.10, 0.08); // zig1 bulb Z0
    addBox(M.steel, -141.97, 4.68, 331.70, 0.05, 0.05, 0.80, 52); // zig1 wire Z1
    addSphere(M.lampGlow, -141.97, 4.53, 331.70, 0.08, 0.10, 0.08); // zig1 bulb Z1
    addBox(M.steel, -141.97, 4.46, 331.70, 0.05, 0.05, 0.80, 59); // zig1 wire Z2
    addSphere(M.neonCyan, -141.97, 4.31, 331.70, 0.08, 0.10, 0.08); // zig1 bulb Z2
    addBox(M.steel, -141.97, 4.46, 331.70, 0.05, 0.05, 0.80, 66); // zig1 wire Z3
    addSphere(M.lampGlow, -141.97, 4.31, 331.70, 0.08, 0.10, 0.08); // zig1 bulb Z3
    addBox(M.steel, -141.97, 4.68, 331.70, 0.05, 0.05, 0.80, 73); // zig1 wire Z4
    addSphere(M.neonCyan, -141.97, 4.53, 331.70, 0.08, 0.10, 0.08); // zig1 bulb Z4
    addBox(M.steel, -141.97, 5.03, 331.70, 0.05, 0.05, 0.80, 80); // zig1 wire Z5
    addSphere(M.lampGlow, -141.97, 4.88, 331.70, 0.08, 0.10, 0.08); // zig1 bulb Z5
    addBox(M.steel, -141.97, 4.91, 331.70, 0.05, 0.05, 0.80, 90); // zig2 wire Z0
    addSphere(M.neonCyan, -141.97, 4.76, 331.70, 0.08, 0.10, 0.08); // zig2 bulb Z0
    addBox(M.steel, -141.97, 4.56, 331.70, 0.05, 0.05, 0.80, 97); // zig2 wire Z1
    addSphere(M.lampGlow, -141.97, 4.41, 331.70, 0.08, 0.10, 0.08); // zig2 bulb Z1
    addBox(M.steel, -141.97, 4.34, 331.70, 0.05, 0.05, 0.80, 104); // zig2 wire Z2
    addSphere(M.neonCyan, -141.97, 4.19, 331.70, 0.08, 0.10, 0.08); // zig2 bulb Z2
    addBox(M.steel, -141.97, 4.34, 331.70, 0.05, 0.05, 0.80, 111); // zig2 wire Z3
    addSphere(M.lampGlow, -141.97, 4.19, 331.70, 0.08, 0.10, 0.08); // zig2 bulb Z3
    addBox(M.steel, -141.97, 4.56, 331.70, 0.05, 0.05, 0.80, 118); // zig2 wire Z4
    addSphere(M.neonCyan, -141.97, 4.41, 331.70, 0.08, 0.10, 0.08); // zig2 bulb Z4
    addBox(M.steel, -141.97, 4.91, 331.70, 0.05, 0.05, 0.80, 125); // zig2 wire Z5
    addSphere(M.lampGlow, -141.97, 4.76, 331.70, 0.08, 0.10, 0.08); // zig2 bulb Z5
    if (DETAIL >= 2) {
    addBox(M.asphalt, -141.97, 0.06, 331.70, 3.20, 0.08, 7.40, 0); // alley mat
    addBox(M.laneDash, -141.97, 0.12, 331.70, 0.24, 0.02, 1.40, 0); // dash D0
    addBox(M.laneDash, -141.97, 0.12, 331.70, 0.24, 0.02, 1.40, 0); // dash D1
    addBox(M.laneDash, -141.97, 0.12, 331.70, 0.24, 0.02, 1.40, 0); // dash D2
    }
  }
  if (!skip(-112.02, 333.33)) { // catenary V0 S130
    placed++;
    addCyl(M.steel, -112.02, 2.60, 333.33, 0.16, 5.20); // pole A
    addCyl(M.steel, -112.02, 2.60, 333.33, 0.16, 5.20); // pole B
    addSphere(M.steel, -112.02, 5.30, 333.33, 0.14, 0.14, 0.14); // finial A
    addSphere(M.steel, -112.02, 5.30, 333.33, 0.14, 0.14, 0.14); // finial B
    addBox(M.steel, -112.02, 5.05, 333.33, 0.05, 0.05, 0.90, 90); // wire seg S0
    addSphere(M.neonGold, -112.02, 4.89, 333.33, 0.09, 0.11, 0.09); // bulb S0
    addBox(M.steel, -112.02, 4.72, 333.33, 0.05, 0.05, 0.90, 90); // wire seg S1
    addSphere(M.neonGold, -112.02, 4.56, 333.33, 0.09, 0.11, 0.09); // bulb S1
    addBox(M.steel, -112.02, 4.45, 333.33, 0.05, 0.05, 0.90, 90); // wire seg S2
    addSphere(M.lampGlow, -112.02, 4.29, 333.33, 0.09, 0.11, 0.09); // bulb S2
    addBox(M.steel, -112.02, 4.26, 333.33, 0.05, 0.05, 0.90, 90); // wire seg S3
    addSphere(M.neonGold, -112.02, 4.10, 333.33, 0.09, 0.11, 0.09); // bulb S3
    addBox(M.steel, -112.02, 4.20, 333.33, 0.05, 0.05, 0.90, 90); // wire seg S4
    addSphere(M.neonGold, -112.02, 4.04, 333.33, 0.09, 0.11, 0.09); // bulb S4
    addBox(M.steel, -112.02, 4.26, 333.33, 0.05, 0.05, 0.90, 90); // wire seg S5
    addSphere(M.lampGlow, -112.02, 4.10, 333.33, 0.09, 0.11, 0.09); // bulb S5
    addBox(M.steel, -112.02, 4.45, 333.33, 0.05, 0.05, 0.90, 90); // wire seg S6
    addSphere(M.neonGold, -112.02, 4.29, 333.33, 0.09, 0.11, 0.09); // bulb S6
    addBox(M.steel, -112.02, 4.72, 333.33, 0.05, 0.05, 0.90, 90); // wire seg S7
    addSphere(M.neonGold, -112.02, 4.56, 333.33, 0.09, 0.11, 0.09); // bulb S7
    addBox(M.steel, -112.02, 5.05, 333.33, 0.05, 0.05, 0.90, 90); // wire seg S8
    addSphere(M.lampGlow, -112.02, 4.89, 333.33, 0.09, 0.11, 0.09); // bulb S8
    if (DETAIL >= 2) {
    addBox(M.concrete, -112.02, 0.20, 333.33, 0.70, 0.40, 0.70, 90); // footing A
    addBox(M.concrete, -112.02, 0.20, 333.33, 0.70, 0.40, 0.70, 90); // footing B
    addBox(M.steel, -112.02, 4.95, 333.33, 0.30, 0.10, 0.30, 90); // hanger A
    addBox(M.steel, -112.02, 4.95, 333.33, 0.30, 0.10, 0.30, 90); // hanger B
    }
  }
  if (!skip(-74.37, 331.97)) { // catenary V1 S131
    placed++;
    addCyl(M.trunk, -74.37, 2.40, 331.97, 0.20, 4.80); // center pole
    addCyl(M.trunk, -74.37, 2.40, 331.97, 0.20, 4.80); // west pole
    addCyl(M.trunk, -74.37, 2.40, 331.97, 0.20, 4.80); // east pole
    addBox(M.steel, -74.37, 4.65, 331.97, 0.05, 0.05, 0.70, 270); // span0 wire W0
    addSphere(M.lampGlow, -74.37, 4.50, 331.97, 0.08, 0.10, 0.08); // span0 bulb Q0
    addBox(M.steel, -74.37, 4.30, 331.97, 0.05, 0.05, 0.70, 270); // span0 wire W1
    addSphere(M.neonPink, -74.37, 4.15, 331.97, 0.08, 0.10, 0.08); // span0 bulb Q1
    addBox(M.steel, -74.37, 4.04, 331.97, 0.05, 0.05, 0.70, 270); // span0 wire W2
    addSphere(M.lampGlow, -74.37, 3.89, 331.97, 0.08, 0.10, 0.08); // span0 bulb Q2
    addBox(M.steel, -74.37, 3.95, 331.97, 0.05, 0.05, 0.70, 270); // span0 wire W3
    addSphere(M.neonPink, -74.37, 3.80, 331.97, 0.08, 0.10, 0.08); // span0 bulb Q3
    addBox(M.steel, -74.37, 4.04, 331.97, 0.05, 0.05, 0.70, 270); // span0 wire W4
    addSphere(M.lampGlow, -74.37, 3.89, 331.97, 0.08, 0.10, 0.08); // span0 bulb Q4
    addBox(M.steel, -74.37, 4.30, 331.97, 0.05, 0.05, 0.70, 270); // span0 wire W5
    addSphere(M.neonPink, -74.37, 4.15, 331.97, 0.08, 0.10, 0.08); // span0 bulb Q5
    addBox(M.steel, -74.37, 4.65, 331.97, 0.05, 0.05, 0.70, 270); // span0 wire W6
    addSphere(M.lampGlow, -74.37, 4.50, 331.97, 0.08, 0.10, 0.08); // span0 bulb Q6
    addBox(M.steel, -74.37, 4.65, 331.97, 0.05, 0.05, 0.70, 270); // span1 wire W0
    addSphere(M.lampGlow, -74.37, 4.50, 331.97, 0.08, 0.10, 0.08); // span1 bulb Q0
    addBox(M.steel, -74.37, 4.30, 331.97, 0.05, 0.05, 0.70, 270); // span1 wire W1
    addSphere(M.neonPink, -74.37, 4.15, 331.97, 0.08, 0.10, 0.08); // span1 bulb Q1
    addBox(M.steel, -74.37, 4.04, 331.97, 0.05, 0.05, 0.70, 270); // span1 wire W2
    addSphere(M.lampGlow, -74.37, 3.89, 331.97, 0.08, 0.10, 0.08); // span1 bulb Q2
    addBox(M.steel, -74.37, 3.95, 331.97, 0.05, 0.05, 0.70, 270); // span1 wire W3
    addSphere(M.neonPink, -74.37, 3.80, 331.97, 0.08, 0.10, 0.08); // span1 bulb Q3
    addBox(M.steel, -74.37, 4.04, 331.97, 0.05, 0.05, 0.70, 270); // span1 wire W4
    addSphere(M.lampGlow, -74.37, 3.89, 331.97, 0.08, 0.10, 0.08); // span1 bulb Q4
    addBox(M.steel, -74.37, 4.30, 331.97, 0.05, 0.05, 0.70, 270); // span1 wire W5
    addSphere(M.neonPink, -74.37, 4.15, 331.97, 0.08, 0.10, 0.08); // span1 bulb Q5
    addBox(M.steel, -74.37, 4.65, 331.97, 0.05, 0.05, 0.70, 270); // span1 wire W6
    addSphere(M.lampGlow, -74.37, 4.50, 331.97, 0.08, 0.10, 0.08); // span1 bulb Q6
    addSphere(M.lampGlow, -74.37, 4.95, 331.97, 0.12, 0.12, 0.12); // crown lamp
    if (DETAIL >= 2) {
    addBox(M.steel, -74.37, 4.55, 331.97, 0.24, 0.10, 0.24, 270); // hanger H0
    addBox(M.steel, -74.37, 4.55, 331.97, 0.24, 0.10, 0.24, 270); // hanger H1
    addBox(M.foliage, -74.37, 0.60, 331.97, 1.60, 1.00, 1.60, 270); // base shrub
    addBox(M.concrete, -74.37, 0.15, 331.97, 3.40, 0.30, 1.20, 270); // planter curb
    }
  }
  if (!skip(-43.30, 330.52)) { // catenary V2 S132
    placed++;
    addCyl(M.steel, -43.30, 2.30, 330.52, 0.14, 4.60); // grid pole G00
    addSphere(M.neonGreen, -43.30, 4.68, 330.52, 0.09, 0.09, 0.09); // pole cap G00
    addCyl(M.steel, -43.30, 2.30, 330.52, 0.14, 4.60); // grid pole G01
    addSphere(M.neonGreen, -43.30, 4.68, 330.52, 0.09, 0.09, 0.09); // pole cap G01
    addCyl(M.steel, -43.30, 2.30, 330.52, 0.14, 4.60); // grid pole G02
    addSphere(M.neonGreen, -43.30, 4.68, 330.52, 0.09, 0.09, 0.09); // pole cap G02
    addCyl(M.steel, -43.30, 2.30, 330.52, 0.14, 4.60); // grid pole G10
    addSphere(M.neonGreen, -43.30, 4.68, 330.52, 0.09, 0.09, 0.09); // pole cap G10
    addCyl(M.steel, -43.30, 2.30, 330.52, 0.14, 4.60); // grid pole G11
    addSphere(M.neonGreen, -43.30, 4.68, 330.52, 0.09, 0.09, 0.09); // pole cap G11
    addCyl(M.steel, -43.30, 2.30, 330.52, 0.14, 4.60); // grid pole G12
    addSphere(M.neonGreen, -43.30, 4.68, 330.52, 0.09, 0.09, 0.09); // pole cap G12
    addCyl(M.steel, -43.30, 2.30, 330.52, 0.14, 4.60); // grid pole G20
    addSphere(M.neonGreen, -43.30, 4.68, 330.52, 0.09, 0.09, 0.09); // pole cap G20
    addCyl(M.steel, -43.30, 2.30, 330.52, 0.14, 4.60); // grid pole G21
    addSphere(M.neonGreen, -43.30, 4.68, 330.52, 0.09, 0.09, 0.09); // pole cap G21
    addCyl(M.steel, -43.30, 2.30, 330.52, 0.14, 4.60); // grid pole G22
    addSphere(M.neonGreen, -43.30, 4.68, 330.52, 0.09, 0.09, 0.09); // pole cap G22
    addBox(M.steel, -43.30, 3.90, 330.52, 0.05, 0.05, 1.10, 0); // grid wire E0
    addSphere(M.lampGlow, -43.30, 3.75, 330.52, 0.08, 0.10, 0.08); // grid bulb E0
    addBox(M.steel, -43.30, 3.84, 330.52, 0.05, 0.05, 1.10, 30); // grid wire E1
    addSphere(M.neonGreen, -43.30, 3.69, 330.52, 0.08, 0.10, 0.08); // grid bulb E1
    addBox(M.steel, -43.30, 3.78, 330.52, 0.05, 0.05, 1.10, 60); // grid wire E2
    addSphere(M.lampGlow, -43.30, 3.63, 330.52, 0.08, 0.10, 0.08); // grid bulb E2
    addBox(M.steel, -43.30, 3.90, 330.52, 0.05, 0.05, 1.10, 90); // grid wire E3
    addSphere(M.neonGreen, -43.30, 3.75, 330.52, 0.08, 0.10, 0.08); // grid bulb E3
    addBox(M.steel, -43.30, 3.84, 330.52, 0.05, 0.05, 1.10, 120); // grid wire E4
    addSphere(M.lampGlow, -43.30, 3.69, 330.52, 0.08, 0.10, 0.08); // grid bulb E4
    addBox(M.steel, -43.30, 3.78, 330.52, 0.05, 0.05, 1.10, 150); // grid wire E5
    addSphere(M.neonGreen, -43.30, 3.63, 330.52, 0.08, 0.10, 0.08); // grid bulb E5
    addBox(M.steel, -43.30, 3.90, 330.52, 0.05, 0.05, 1.10, 0); // grid wire E6
    addSphere(M.lampGlow, -43.30, 3.75, 330.52, 0.08, 0.10, 0.08); // grid bulb E6
    addBox(M.steel, -43.30, 3.84, 330.52, 0.05, 0.05, 1.10, 30); // grid wire E7
    addSphere(M.neonGreen, -43.30, 3.69, 330.52, 0.08, 0.10, 0.08); // grid bulb E7
    addBox(M.steel, -43.30, 3.78, 330.52, 0.05, 0.05, 1.10, 60); // grid wire E8
    addSphere(M.lampGlow, -43.30, 3.63, 330.52, 0.08, 0.10, 0.08); // grid bulb E8
    addBox(M.steel, -43.30, 3.90, 330.52, 0.05, 0.05, 1.10, 90); // grid wire E9
    addSphere(M.neonGreen, -43.30, 3.75, 330.52, 0.08, 0.10, 0.08); // grid bulb E9
    addBox(M.steel, -43.30, 3.84, 330.52, 0.05, 0.05, 1.10, 120); // grid wire E10
    addSphere(M.lampGlow, -43.30, 3.69, 330.52, 0.08, 0.10, 0.08); // grid bulb E10
    addBox(M.steel, -43.30, 3.78, 330.52, 0.05, 0.05, 1.10, 150); // grid wire E11
    addSphere(M.neonGreen, -43.30, 3.63, 330.52, 0.08, 0.10, 0.08); // grid bulb E11
    if (DETAIL >= 2) {
    addBox(M.steel, -43.30, 4.50, 330.52, 6.60, 0.08, 0.10, 180); // perimeter rail N
    addBox(M.steel, -43.30, 4.50, 330.52, 0.10, 0.08, 6.60, 180); // perimeter rail E
    addBox(M.concrete, -43.30, 0.20, 330.52, 0.60, 0.40, 0.60, 180); // footing F0
    addBox(M.concrete, -43.30, 0.20, 330.52, 0.60, 0.40, 0.60, 180); // footing F1
    addBox(M.concrete, -43.30, 0.20, 330.52, 0.60, 0.40, 0.60, 180); // footing F2
    addBox(M.concrete, -43.30, 0.20, 330.52, 0.60, 0.40, 0.60, 180); // footing F3
    }
  }
  if (!skip(1.31, 332.39)) { // catenary V3 S133
    placed++;
    addBox(M.brickNeo, 1.31, 3.40, 332.39, 1.20, 5.20, 1.20, 0, true); // anchor pier
    addBox(M.marbleDark, 1.31, 6.10, 332.39, 1.40, 0.20, 1.40, 0); // pier cap
    addCyl(M.steel, 1.31, 2.50, 332.39, 0.16, 5.00); // fan pole
    addBox(M.steel, 1.31, 5.30, 332.39, 0.05, 0.05, 1.30, 0); // fan wire F0
    addSphere(M.lampGlow, 1.31, 5.12, 332.39, 0.08, 0.10, 0.08); // fan0 bulb B0
    addSphere(M.neonOrange, 1.31, 5.07, 332.39, 0.08, 0.10, 0.08); // fan0 bulb B1
    addSphere(M.lampGlow, 1.31, 5.02, 332.39, 0.08, 0.10, 0.08); // fan0 bulb B2
    addSphere(M.neonOrange, 1.31, 4.97, 332.39, 0.08, 0.10, 0.08); // fan0 bulb B3
    addBox(M.steel, 1.31, 5.85, 332.39, 0.20, 0.10, 0.20, 0); // bracket F0
    addBox(M.steel, 1.31, 5.08, 332.39, 0.05, 0.05, 1.30, 36); // fan wire F1
    addSphere(M.lampGlow, 1.31, 4.90, 332.39, 0.08, 0.10, 0.08); // fan1 bulb B0
    addSphere(M.neonOrange, 1.31, 4.85, 332.39, 0.08, 0.10, 0.08); // fan1 bulb B1
    addSphere(M.lampGlow, 1.31, 4.80, 332.39, 0.08, 0.10, 0.08); // fan1 bulb B2
    addSphere(M.neonOrange, 1.31, 4.75, 332.39, 0.08, 0.10, 0.08); // fan1 bulb B3
    addBox(M.steel, 1.31, 5.80, 332.39, 0.20, 0.10, 0.20, 36); // bracket F1
    addBox(M.steel, 1.31, 4.86, 332.39, 0.05, 0.05, 1.30, 72); // fan wire F2
    addSphere(M.lampGlow, 1.31, 4.68, 332.39, 0.08, 0.10, 0.08); // fan2 bulb B0
    addSphere(M.neonOrange, 1.31, 4.63, 332.39, 0.08, 0.10, 0.08); // fan2 bulb B1
    addSphere(M.lampGlow, 1.31, 4.58, 332.39, 0.08, 0.10, 0.08); // fan2 bulb B2
    addSphere(M.neonOrange, 1.31, 4.53, 332.39, 0.08, 0.10, 0.08); // fan2 bulb B3
    addBox(M.steel, 1.31, 5.75, 332.39, 0.20, 0.10, 0.20, 72); // bracket F2
    addBox(M.steel, 1.31, 4.64, 332.39, 0.05, 0.05, 1.30, 108); // fan wire F3
    addSphere(M.lampGlow, 1.31, 4.46, 332.39, 0.08, 0.10, 0.08); // fan3 bulb B0
    addSphere(M.neonOrange, 1.31, 4.41, 332.39, 0.08, 0.10, 0.08); // fan3 bulb B1
    addSphere(M.lampGlow, 1.31, 4.36, 332.39, 0.08, 0.10, 0.08); // fan3 bulb B2
    addSphere(M.neonOrange, 1.31, 4.31, 332.39, 0.08, 0.10, 0.08); // fan3 bulb B3
    addBox(M.steel, 1.31, 5.70, 332.39, 0.20, 0.10, 0.20, 108); // bracket F3
    addBox(M.steel, 1.31, 4.42, 332.39, 0.05, 0.05, 1.30, 144); // fan wire F4
    addSphere(M.lampGlow, 1.31, 4.24, 332.39, 0.08, 0.10, 0.08); // fan4 bulb B0
    addSphere(M.neonOrange, 1.31, 4.19, 332.39, 0.08, 0.10, 0.08); // fan4 bulb B1
    addSphere(M.lampGlow, 1.31, 4.14, 332.39, 0.08, 0.10, 0.08); // fan4 bulb B2
    addSphere(M.neonOrange, 1.31, 4.09, 332.39, 0.08, 0.10, 0.08); // fan4 bulb B3
    addBox(M.steel, 1.31, 5.65, 332.39, 0.20, 0.10, 0.20, 144); // bracket F4
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, 1.31, 6.35, 332.39, 0.11, 0.11, 0.11); // pier beacon
    addBox(M.steel, 1.31, 0.45, 332.39, 1.50, 0.14, 1.50, 0); // pier plinth
    if (DETAIL >= 3) {
    addBox(M.neonOrange, 1.31, 5.60, 332.39, 1.30, 0.09, 0.12, 0); // pier tube
    }
    }
  }
  if (!skip(32.79, 330.95)) { // catenary V4 S134
    placed++;
    addCyl(M.steel, 32.79, 2.70, 330.95, 0.15, 5.40); // alley pole A0
    addBox(M.concrete, 32.79, 0.20, 330.95, 0.65, 0.40, 0.65, 90); // footing A0
    addSphere(M.neonPurple, 32.79, 5.48, 330.95, 0.09, 0.09, 0.09); // pole cap A0
    addCyl(M.steel, 32.79, 2.70, 330.95, 0.15, 5.40); // alley pole A1
    addBox(M.concrete, 32.79, 0.20, 330.95, 0.65, 0.40, 0.65, 90); // footing A1
    addSphere(M.neonPurple, 32.79, 5.48, 330.95, 0.09, 0.09, 0.09); // pole cap A1
    addCyl(M.steel, 32.79, 2.70, 330.95, 0.15, 5.40); // alley pole A2
    addBox(M.concrete, 32.79, 0.20, 330.95, 0.65, 0.40, 0.65, 90); // footing A2
    addSphere(M.neonPurple, 32.79, 5.48, 330.95, 0.09, 0.09, 0.09); // pole cap A2
    addCyl(M.steel, 32.79, 2.70, 330.95, 0.15, 5.40); // alley pole A3
    addBox(M.concrete, 32.79, 0.20, 330.95, 0.65, 0.40, 0.65, 90); // footing A3
    addSphere(M.neonPurple, 32.79, 5.48, 330.95, 0.09, 0.09, 0.09); // pole cap A3
    addBox(M.steel, 32.79, 5.15, 330.95, 0.05, 0.05, 0.80, 0); // zig0 wire Z0
    addSphere(M.neonPurple, 32.79, 5.00, 330.95, 0.08, 0.10, 0.08); // zig0 bulb Z0
    addBox(M.steel, 32.79, 4.80, 330.95, 0.05, 0.05, 0.80, 7); // zig0 wire Z1
    addSphere(M.lampGlow, 32.79, 4.65, 330.95, 0.08, 0.10, 0.08); // zig0 bulb Z1
    addBox(M.steel, 32.79, 4.58, 330.95, 0.05, 0.05, 0.80, 14); // zig0 wire Z2
    addSphere(M.neonPurple, 32.79, 4.43, 330.95, 0.08, 0.10, 0.08); // zig0 bulb Z2
    addBox(M.steel, 32.79, 4.58, 330.95, 0.05, 0.05, 0.80, 21); // zig0 wire Z3
    addSphere(M.lampGlow, 32.79, 4.43, 330.95, 0.08, 0.10, 0.08); // zig0 bulb Z3
    addBox(M.steel, 32.79, 4.80, 330.95, 0.05, 0.05, 0.80, 28); // zig0 wire Z4
    addSphere(M.neonPurple, 32.79, 4.65, 330.95, 0.08, 0.10, 0.08); // zig0 bulb Z4
    addBox(M.steel, 32.79, 5.15, 330.95, 0.05, 0.05, 0.80, 35); // zig0 wire Z5
    addSphere(M.lampGlow, 32.79, 5.00, 330.95, 0.08, 0.10, 0.08); // zig0 bulb Z5
    addBox(M.steel, 32.79, 5.03, 330.95, 0.05, 0.05, 0.80, 45); // zig1 wire Z0
    addSphere(M.neonPurple, 32.79, 4.88, 330.95, 0.08, 0.10, 0.08); // zig1 bulb Z0
    addBox(M.steel, 32.79, 4.68, 330.95, 0.05, 0.05, 0.80, 52); // zig1 wire Z1
    addSphere(M.lampGlow, 32.79, 4.53, 330.95, 0.08, 0.10, 0.08); // zig1 bulb Z1
    addBox(M.steel, 32.79, 4.46, 330.95, 0.05, 0.05, 0.80, 59); // zig1 wire Z2
    addSphere(M.neonPurple, 32.79, 4.31, 330.95, 0.08, 0.10, 0.08); // zig1 bulb Z2
    addBox(M.steel, 32.79, 4.46, 330.95, 0.05, 0.05, 0.80, 66); // zig1 wire Z3
    addSphere(M.lampGlow, 32.79, 4.31, 330.95, 0.08, 0.10, 0.08); // zig1 bulb Z3
    addBox(M.steel, 32.79, 4.68, 330.95, 0.05, 0.05, 0.80, 73); // zig1 wire Z4
    addSphere(M.neonPurple, 32.79, 4.53, 330.95, 0.08, 0.10, 0.08); // zig1 bulb Z4
    addBox(M.steel, 32.79, 5.03, 330.95, 0.05, 0.05, 0.80, 80); // zig1 wire Z5
    addSphere(M.lampGlow, 32.79, 4.88, 330.95, 0.08, 0.10, 0.08); // zig1 bulb Z5
    addBox(M.steel, 32.79, 4.91, 330.95, 0.05, 0.05, 0.80, 90); // zig2 wire Z0
    addSphere(M.neonPurple, 32.79, 4.76, 330.95, 0.08, 0.10, 0.08); // zig2 bulb Z0
    addBox(M.steel, 32.79, 4.56, 330.95, 0.05, 0.05, 0.80, 97); // zig2 wire Z1
    addSphere(M.lampGlow, 32.79, 4.41, 330.95, 0.08, 0.10, 0.08); // zig2 bulb Z1
    addBox(M.steel, 32.79, 4.34, 330.95, 0.05, 0.05, 0.80, 104); // zig2 wire Z2
    addSphere(M.neonPurple, 32.79, 4.19, 330.95, 0.08, 0.10, 0.08); // zig2 bulb Z2
    addBox(M.steel, 32.79, 4.34, 330.95, 0.05, 0.05, 0.80, 111); // zig2 wire Z3
    addSphere(M.lampGlow, 32.79, 4.19, 330.95, 0.08, 0.10, 0.08); // zig2 bulb Z3
    addBox(M.steel, 32.79, 4.56, 330.95, 0.05, 0.05, 0.80, 118); // zig2 wire Z4
    addSphere(M.neonPurple, 32.79, 4.41, 330.95, 0.08, 0.10, 0.08); // zig2 bulb Z4
    addBox(M.steel, 32.79, 4.91, 330.95, 0.05, 0.05, 0.80, 125); // zig2 wire Z5
    addSphere(M.lampGlow, 32.79, 4.76, 330.95, 0.08, 0.10, 0.08); // zig2 bulb Z5
    if (DETAIL >= 2) {
    addBox(M.asphalt, 32.79, 0.06, 330.95, 3.20, 0.08, 7.40, 90); // alley mat
    addBox(M.laneDash, 32.79, 0.12, 330.95, 0.24, 0.02, 1.40, 90); // dash D0
    addBox(M.laneDash, 32.79, 0.12, 330.95, 0.24, 0.02, 1.40, 90); // dash D1
    addBox(M.laneDash, 32.79, 0.12, 330.95, 0.24, 0.02, 1.40, 90); // dash D2
    }
  }
  if (!skip(58.44, 328.22)) { // catenary V0 S135
    placed++;
    addCyl(M.steel, 58.44, 2.60, 328.22, 0.16, 5.20); // pole A
    addCyl(M.steel, 58.44, 2.60, 328.22, 0.16, 5.20); // pole B
    addSphere(M.steel, 58.44, 5.30, 328.22, 0.14, 0.14, 0.14); // finial A
    addSphere(M.steel, 58.44, 5.30, 328.22, 0.14, 0.14, 0.14); // finial B
    addBox(M.steel, 58.44, 5.05, 328.22, 0.05, 0.05, 0.90, 0); // wire seg S0
    addSphere(M.neonCyan, 58.44, 4.89, 328.22, 0.09, 0.11, 0.09); // bulb S0
    addBox(M.steel, 58.44, 4.72, 328.22, 0.05, 0.05, 0.90, 0); // wire seg S1
    addSphere(M.neonCyan, 58.44, 4.56, 328.22, 0.09, 0.11, 0.09); // bulb S1
    addBox(M.steel, 58.44, 4.45, 328.22, 0.05, 0.05, 0.90, 0); // wire seg S2
    addSphere(M.lampGlow, 58.44, 4.29, 328.22, 0.09, 0.11, 0.09); // bulb S2
    addBox(M.steel, 58.44, 4.26, 328.22, 0.05, 0.05, 0.90, 0); // wire seg S3
    addSphere(M.neonCyan, 58.44, 4.10, 328.22, 0.09, 0.11, 0.09); // bulb S3
    addBox(M.steel, 58.44, 4.20, 328.22, 0.05, 0.05, 0.90, 0); // wire seg S4
    addSphere(M.neonCyan, 58.44, 4.04, 328.22, 0.09, 0.11, 0.09); // bulb S4
    addBox(M.steel, 58.44, 4.26, 328.22, 0.05, 0.05, 0.90, 0); // wire seg S5
    addSphere(M.lampGlow, 58.44, 4.10, 328.22, 0.09, 0.11, 0.09); // bulb S5
    addBox(M.steel, 58.44, 4.45, 328.22, 0.05, 0.05, 0.90, 0); // wire seg S6
    addSphere(M.neonCyan, 58.44, 4.29, 328.22, 0.09, 0.11, 0.09); // bulb S6
    addBox(M.steel, 58.44, 4.72, 328.22, 0.05, 0.05, 0.90, 0); // wire seg S7
    addSphere(M.neonCyan, 58.44, 4.56, 328.22, 0.09, 0.11, 0.09); // bulb S7
    addBox(M.steel, 58.44, 5.05, 328.22, 0.05, 0.05, 0.90, 0); // wire seg S8
    addSphere(M.lampGlow, 58.44, 4.89, 328.22, 0.09, 0.11, 0.09); // bulb S8
    if (DETAIL >= 2) {
    addBox(M.concrete, 58.44, 0.20, 328.22, 0.70, 0.40, 0.70, 0); // footing A
    addBox(M.concrete, 58.44, 0.20, 328.22, 0.70, 0.40, 0.70, 0); // footing B
    addBox(M.steel, 58.44, 4.95, 328.22, 0.30, 0.10, 0.30, 0); // hanger A
    addBox(M.steel, 58.44, 4.95, 328.22, 0.30, 0.10, 0.30, 0); // hanger B
    }
  }
  if (!skip(97.44, 335.97)) { // catenary V1 S136
    placed++;
    addCyl(M.trunk, 97.44, 2.40, 335.97, 0.20, 4.80); // center pole
    addCyl(M.trunk, 97.44, 2.40, 335.97, 0.20, 4.80); // west pole
    addCyl(M.trunk, 97.44, 2.40, 335.97, 0.20, 4.80); // east pole
    addBox(M.steel, 97.44, 4.65, 335.97, 0.05, 0.05, 0.70, 0); // span0 wire W0
    addSphere(M.lampGlow, 97.44, 4.50, 335.97, 0.08, 0.10, 0.08); // span0 bulb Q0
    addBox(M.steel, 97.44, 4.30, 335.97, 0.05, 0.05, 0.70, 0); // span0 wire W1
    addSphere(M.neonGold, 97.44, 4.15, 335.97, 0.08, 0.10, 0.08); // span0 bulb Q1
    addBox(M.steel, 97.44, 4.04, 335.97, 0.05, 0.05, 0.70, 0); // span0 wire W2
    addSphere(M.lampGlow, 97.44, 3.89, 335.97, 0.08, 0.10, 0.08); // span0 bulb Q2
    addBox(M.steel, 97.44, 3.95, 335.97, 0.05, 0.05, 0.70, 0); // span0 wire W3
    addSphere(M.neonGold, 97.44, 3.80, 335.97, 0.08, 0.10, 0.08); // span0 bulb Q3
    addBox(M.steel, 97.44, 4.04, 335.97, 0.05, 0.05, 0.70, 0); // span0 wire W4
    addSphere(M.lampGlow, 97.44, 3.89, 335.97, 0.08, 0.10, 0.08); // span0 bulb Q4
    addBox(M.steel, 97.44, 4.30, 335.97, 0.05, 0.05, 0.70, 0); // span0 wire W5
    addSphere(M.neonGold, 97.44, 4.15, 335.97, 0.08, 0.10, 0.08); // span0 bulb Q5
    addBox(M.steel, 97.44, 4.65, 335.97, 0.05, 0.05, 0.70, 0); // span0 wire W6
    addSphere(M.lampGlow, 97.44, 4.50, 335.97, 0.08, 0.10, 0.08); // span0 bulb Q6
    addBox(M.steel, 97.44, 4.65, 335.97, 0.05, 0.05, 0.70, 0); // span1 wire W0
    addSphere(M.lampGlow, 97.44, 4.50, 335.97, 0.08, 0.10, 0.08); // span1 bulb Q0
    addBox(M.steel, 97.44, 4.30, 335.97, 0.05, 0.05, 0.70, 0); // span1 wire W1
    addSphere(M.neonGold, 97.44, 4.15, 335.97, 0.08, 0.10, 0.08); // span1 bulb Q1
    addBox(M.steel, 97.44, 4.04, 335.97, 0.05, 0.05, 0.70, 0); // span1 wire W2
    addSphere(M.lampGlow, 97.44, 3.89, 335.97, 0.08, 0.10, 0.08); // span1 bulb Q2
    addBox(M.steel, 97.44, 3.95, 335.97, 0.05, 0.05, 0.70, 0); // span1 wire W3
    addSphere(M.neonGold, 97.44, 3.80, 335.97, 0.08, 0.10, 0.08); // span1 bulb Q3
    addBox(M.steel, 97.44, 4.04, 335.97, 0.05, 0.05, 0.70, 0); // span1 wire W4
    addSphere(M.lampGlow, 97.44, 3.89, 335.97, 0.08, 0.10, 0.08); // span1 bulb Q4
    addBox(M.steel, 97.44, 4.30, 335.97, 0.05, 0.05, 0.70, 0); // span1 wire W5
    addSphere(M.neonGold, 97.44, 4.15, 335.97, 0.08, 0.10, 0.08); // span1 bulb Q5
    addBox(M.steel, 97.44, 4.65, 335.97, 0.05, 0.05, 0.70, 0); // span1 wire W6
    addSphere(M.lampGlow, 97.44, 4.50, 335.97, 0.08, 0.10, 0.08); // span1 bulb Q6
    addSphere(M.lampGlow, 97.44, 4.95, 335.97, 0.12, 0.12, 0.12); // crown lamp
    if (DETAIL >= 2) {
    addBox(M.steel, 97.44, 4.55, 335.97, 0.24, 0.10, 0.24, 0); // hanger H0
    addBox(M.steel, 97.44, 4.55, 335.97, 0.24, 0.10, 0.24, 0); // hanger H1
    addBox(M.foliage, 97.44, 0.60, 335.97, 1.60, 1.00, 1.60, 0); // base shrub
    addBox(M.concrete, 97.44, 0.15, 335.97, 3.40, 0.30, 1.20, 0); // planter curb
    }
  }
  if (!skip(133.14, 329.65)) { // catenary V2 S137
    placed++;
    addCyl(M.steel, 133.14, 2.30, 329.65, 0.14, 4.60); // grid pole G00
    addSphere(M.neonPink, 133.14, 4.68, 329.65, 0.09, 0.09, 0.09); // pole cap G00
    addCyl(M.steel, 133.14, 2.30, 329.65, 0.14, 4.60); // grid pole G01
    addSphere(M.neonPink, 133.14, 4.68, 329.65, 0.09, 0.09, 0.09); // pole cap G01
    addCyl(M.steel, 133.14, 2.30, 329.65, 0.14, 4.60); // grid pole G02
    addSphere(M.neonPink, 133.14, 4.68, 329.65, 0.09, 0.09, 0.09); // pole cap G02
    addCyl(M.steel, 133.14, 2.30, 329.65, 0.14, 4.60); // grid pole G10
    addSphere(M.neonPink, 133.14, 4.68, 329.65, 0.09, 0.09, 0.09); // pole cap G10
    addCyl(M.steel, 133.14, 2.30, 329.65, 0.14, 4.60); // grid pole G11
    addSphere(M.neonPink, 133.14, 4.68, 329.65, 0.09, 0.09, 0.09); // pole cap G11
    addCyl(M.steel, 133.14, 2.30, 329.65, 0.14, 4.60); // grid pole G12
    addSphere(M.neonPink, 133.14, 4.68, 329.65, 0.09, 0.09, 0.09); // pole cap G12
    addCyl(M.steel, 133.14, 2.30, 329.65, 0.14, 4.60); // grid pole G20
    addSphere(M.neonPink, 133.14, 4.68, 329.65, 0.09, 0.09, 0.09); // pole cap G20
    addCyl(M.steel, 133.14, 2.30, 329.65, 0.14, 4.60); // grid pole G21
    addSphere(M.neonPink, 133.14, 4.68, 329.65, 0.09, 0.09, 0.09); // pole cap G21
    addCyl(M.steel, 133.14, 2.30, 329.65, 0.14, 4.60); // grid pole G22
    addSphere(M.neonPink, 133.14, 4.68, 329.65, 0.09, 0.09, 0.09); // pole cap G22
    addBox(M.steel, 133.14, 3.90, 329.65, 0.05, 0.05, 1.10, 0); // grid wire E0
    addSphere(M.lampGlow, 133.14, 3.75, 329.65, 0.08, 0.10, 0.08); // grid bulb E0
    addBox(M.steel, 133.14, 3.84, 329.65, 0.05, 0.05, 1.10, 30); // grid wire E1
    addSphere(M.neonPink, 133.14, 3.69, 329.65, 0.08, 0.10, 0.08); // grid bulb E1
    addBox(M.steel, 133.14, 3.78, 329.65, 0.05, 0.05, 1.10, 60); // grid wire E2
    addSphere(M.lampGlow, 133.14, 3.63, 329.65, 0.08, 0.10, 0.08); // grid bulb E2
    addBox(M.steel, 133.14, 3.90, 329.65, 0.05, 0.05, 1.10, 90); // grid wire E3
    addSphere(M.neonPink, 133.14, 3.75, 329.65, 0.08, 0.10, 0.08); // grid bulb E3
    addBox(M.steel, 133.14, 3.84, 329.65, 0.05, 0.05, 1.10, 120); // grid wire E4
    addSphere(M.lampGlow, 133.14, 3.69, 329.65, 0.08, 0.10, 0.08); // grid bulb E4
    addBox(M.steel, 133.14, 3.78, 329.65, 0.05, 0.05, 1.10, 150); // grid wire E5
    addSphere(M.neonPink, 133.14, 3.63, 329.65, 0.08, 0.10, 0.08); // grid bulb E5
    addBox(M.steel, 133.14, 3.90, 329.65, 0.05, 0.05, 1.10, 0); // grid wire E6
    addSphere(M.lampGlow, 133.14, 3.75, 329.65, 0.08, 0.10, 0.08); // grid bulb E6
    addBox(M.steel, 133.14, 3.84, 329.65, 0.05, 0.05, 1.10, 30); // grid wire E7
    addSphere(M.neonPink, 133.14, 3.69, 329.65, 0.08, 0.10, 0.08); // grid bulb E7
    addBox(M.steel, 133.14, 3.78, 329.65, 0.05, 0.05, 1.10, 60); // grid wire E8
    addSphere(M.lampGlow, 133.14, 3.63, 329.65, 0.08, 0.10, 0.08); // grid bulb E8
    addBox(M.steel, 133.14, 3.90, 329.65, 0.05, 0.05, 1.10, 90); // grid wire E9
    addSphere(M.neonPink, 133.14, 3.75, 329.65, 0.08, 0.10, 0.08); // grid bulb E9
    addBox(M.steel, 133.14, 3.84, 329.65, 0.05, 0.05, 1.10, 120); // grid wire E10
    addSphere(M.lampGlow, 133.14, 3.69, 329.65, 0.08, 0.10, 0.08); // grid bulb E10
    addBox(M.steel, 133.14, 3.78, 329.65, 0.05, 0.05, 1.10, 150); // grid wire E11
    addSphere(M.neonPink, 133.14, 3.63, 329.65, 0.08, 0.10, 0.08); // grid bulb E11
    if (DETAIL >= 2) {
    addBox(M.steel, 133.14, 4.50, 329.65, 6.60, 0.08, 0.10, 180); // perimeter rail N
    addBox(M.steel, 133.14, 4.50, 329.65, 0.10, 0.08, 6.60, 180); // perimeter rail E
    addBox(M.concrete, 133.14, 0.20, 329.65, 0.60, 0.40, 0.60, 180); // footing F0
    addBox(M.concrete, 133.14, 0.20, 329.65, 0.60, 0.40, 0.60, 180); // footing F1
    addBox(M.concrete, 133.14, 0.20, 329.65, 0.60, 0.40, 0.60, 180); // footing F2
    addBox(M.concrete, 133.14, 0.20, 329.65, 0.60, 0.40, 0.60, 180); // footing F3
    }
  }
  if (!skip(178.73, 333.80)) { // catenary V3 S138
    placed++;
    addBox(M.brickNeo, 178.73, 3.40, 333.80, 1.20, 5.20, 1.20, 90, true); // anchor pier
    addBox(M.marbleDark, 178.73, 6.10, 333.80, 1.40, 0.20, 1.40, 90); // pier cap
    addCyl(M.steel, 178.73, 2.50, 333.80, 0.16, 5.00); // fan pole
    addBox(M.steel, 178.73, 5.30, 333.80, 0.05, 0.05, 1.30, 0); // fan wire F0
    addSphere(M.lampGlow, 178.73, 5.12, 333.80, 0.08, 0.10, 0.08); // fan0 bulb B0
    addSphere(M.neonGreen, 178.73, 5.07, 333.80, 0.08, 0.10, 0.08); // fan0 bulb B1
    addSphere(M.lampGlow, 178.73, 5.02, 333.80, 0.08, 0.10, 0.08); // fan0 bulb B2
    addSphere(M.neonGreen, 178.73, 4.97, 333.80, 0.08, 0.10, 0.08); // fan0 bulb B3
    addBox(M.steel, 178.73, 5.85, 333.80, 0.20, 0.10, 0.20, 0); // bracket F0
    addBox(M.steel, 178.73, 5.08, 333.80, 0.05, 0.05, 1.30, 36); // fan wire F1
    addSphere(M.lampGlow, 178.73, 4.90, 333.80, 0.08, 0.10, 0.08); // fan1 bulb B0
    addSphere(M.neonGreen, 178.73, 4.85, 333.80, 0.08, 0.10, 0.08); // fan1 bulb B1
    addSphere(M.lampGlow, 178.73, 4.80, 333.80, 0.08, 0.10, 0.08); // fan1 bulb B2
    addSphere(M.neonGreen, 178.73, 4.75, 333.80, 0.08, 0.10, 0.08); // fan1 bulb B3
    addBox(M.steel, 178.73, 5.80, 333.80, 0.20, 0.10, 0.20, 36); // bracket F1
    addBox(M.steel, 178.73, 4.86, 333.80, 0.05, 0.05, 1.30, 72); // fan wire F2
    addSphere(M.lampGlow, 178.73, 4.68, 333.80, 0.08, 0.10, 0.08); // fan2 bulb B0
    addSphere(M.neonGreen, 178.73, 4.63, 333.80, 0.08, 0.10, 0.08); // fan2 bulb B1
    addSphere(M.lampGlow, 178.73, 4.58, 333.80, 0.08, 0.10, 0.08); // fan2 bulb B2
    addSphere(M.neonGreen, 178.73, 4.53, 333.80, 0.08, 0.10, 0.08); // fan2 bulb B3
    addBox(M.steel, 178.73, 5.75, 333.80, 0.20, 0.10, 0.20, 72); // bracket F2
    addBox(M.steel, 178.73, 4.64, 333.80, 0.05, 0.05, 1.30, 108); // fan wire F3
    addSphere(M.lampGlow, 178.73, 4.46, 333.80, 0.08, 0.10, 0.08); // fan3 bulb B0
    addSphere(M.neonGreen, 178.73, 4.41, 333.80, 0.08, 0.10, 0.08); // fan3 bulb B1
    addSphere(M.lampGlow, 178.73, 4.36, 333.80, 0.08, 0.10, 0.08); // fan3 bulb B2
    addSphere(M.neonGreen, 178.73, 4.31, 333.80, 0.08, 0.10, 0.08); // fan3 bulb B3
    addBox(M.steel, 178.73, 5.70, 333.80, 0.20, 0.10, 0.20, 108); // bracket F3
    addBox(M.steel, 178.73, 4.42, 333.80, 0.05, 0.05, 1.30, 144); // fan wire F4
    addSphere(M.lampGlow, 178.73, 4.24, 333.80, 0.08, 0.10, 0.08); // fan4 bulb B0
    addSphere(M.neonGreen, 178.73, 4.19, 333.80, 0.08, 0.10, 0.08); // fan4 bulb B1
    addSphere(M.lampGlow, 178.73, 4.14, 333.80, 0.08, 0.10, 0.08); // fan4 bulb B2
    addSphere(M.neonGreen, 178.73, 4.09, 333.80, 0.08, 0.10, 0.08); // fan4 bulb B3
    addBox(M.steel, 178.73, 5.65, 333.80, 0.20, 0.10, 0.20, 144); // bracket F4
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, 178.73, 6.35, 333.80, 0.11, 0.11, 0.11); // pier beacon
    addBox(M.steel, 178.73, 0.45, 333.80, 1.50, 0.14, 1.50, 90); // pier plinth
    if (DETAIL >= 3) {
    addBox(M.neonGreen, 178.73, 5.60, 333.80, 1.30, 0.09, 0.12, 90); // pier tube
    }
    }
  }
  if (!skip(198.16, 330.09)) { // catenary V4 S139
    placed++;
    addCyl(M.steel, 198.16, 2.70, 330.09, 0.15, 5.40); // alley pole A0
    addBox(M.concrete, 198.16, 0.20, 330.09, 0.65, 0.40, 0.65, 0); // footing A0
    addSphere(M.neonOrange, 198.16, 5.48, 330.09, 0.09, 0.09, 0.09); // pole cap A0
    addCyl(M.steel, 198.16, 2.70, 330.09, 0.15, 5.40); // alley pole A1
    addBox(M.concrete, 198.16, 0.20, 330.09, 0.65, 0.40, 0.65, 0); // footing A1
    addSphere(M.neonOrange, 198.16, 5.48, 330.09, 0.09, 0.09, 0.09); // pole cap A1
    addCyl(M.steel, 198.16, 2.70, 330.09, 0.15, 5.40); // alley pole A2
    addBox(M.concrete, 198.16, 0.20, 330.09, 0.65, 0.40, 0.65, 0); // footing A2
    addSphere(M.neonOrange, 198.16, 5.48, 330.09, 0.09, 0.09, 0.09); // pole cap A2
    addCyl(M.steel, 198.16, 2.70, 330.09, 0.15, 5.40); // alley pole A3
    addBox(M.concrete, 198.16, 0.20, 330.09, 0.65, 0.40, 0.65, 0); // footing A3
    addSphere(M.neonOrange, 198.16, 5.48, 330.09, 0.09, 0.09, 0.09); // pole cap A3
    addBox(M.steel, 198.16, 5.15, 330.09, 0.05, 0.05, 0.80, 0); // zig0 wire Z0
    addSphere(M.neonOrange, 198.16, 5.00, 330.09, 0.08, 0.10, 0.08); // zig0 bulb Z0
    addBox(M.steel, 198.16, 4.80, 330.09, 0.05, 0.05, 0.80, 7); // zig0 wire Z1
    addSphere(M.lampGlow, 198.16, 4.65, 330.09, 0.08, 0.10, 0.08); // zig0 bulb Z1
    addBox(M.steel, 198.16, 4.58, 330.09, 0.05, 0.05, 0.80, 14); // zig0 wire Z2
    addSphere(M.neonOrange, 198.16, 4.43, 330.09, 0.08, 0.10, 0.08); // zig0 bulb Z2
    addBox(M.steel, 198.16, 4.58, 330.09, 0.05, 0.05, 0.80, 21); // zig0 wire Z3
    addSphere(M.lampGlow, 198.16, 4.43, 330.09, 0.08, 0.10, 0.08); // zig0 bulb Z3
    addBox(M.steel, 198.16, 4.80, 330.09, 0.05, 0.05, 0.80, 28); // zig0 wire Z4
    addSphere(M.neonOrange, 198.16, 4.65, 330.09, 0.08, 0.10, 0.08); // zig0 bulb Z4
    addBox(M.steel, 198.16, 5.15, 330.09, 0.05, 0.05, 0.80, 35); // zig0 wire Z5
    addSphere(M.lampGlow, 198.16, 5.00, 330.09, 0.08, 0.10, 0.08); // zig0 bulb Z5
    addBox(M.steel, 198.16, 5.03, 330.09, 0.05, 0.05, 0.80, 45); // zig1 wire Z0
    addSphere(M.neonOrange, 198.16, 4.88, 330.09, 0.08, 0.10, 0.08); // zig1 bulb Z0
    addBox(M.steel, 198.16, 4.68, 330.09, 0.05, 0.05, 0.80, 52); // zig1 wire Z1
    addSphere(M.lampGlow, 198.16, 4.53, 330.09, 0.08, 0.10, 0.08); // zig1 bulb Z1
    addBox(M.steel, 198.16, 4.46, 330.09, 0.05, 0.05, 0.80, 59); // zig1 wire Z2
    addSphere(M.neonOrange, 198.16, 4.31, 330.09, 0.08, 0.10, 0.08); // zig1 bulb Z2
    addBox(M.steel, 198.16, 4.46, 330.09, 0.05, 0.05, 0.80, 66); // zig1 wire Z3
    addSphere(M.lampGlow, 198.16, 4.31, 330.09, 0.08, 0.10, 0.08); // zig1 bulb Z3
    addBox(M.steel, 198.16, 4.68, 330.09, 0.05, 0.05, 0.80, 73); // zig1 wire Z4
    addSphere(M.neonOrange, 198.16, 4.53, 330.09, 0.08, 0.10, 0.08); // zig1 bulb Z4
    addBox(M.steel, 198.16, 5.03, 330.09, 0.05, 0.05, 0.80, 80); // zig1 wire Z5
    addSphere(M.lampGlow, 198.16, 4.88, 330.09, 0.08, 0.10, 0.08); // zig1 bulb Z5
    addBox(M.steel, 198.16, 4.91, 330.09, 0.05, 0.05, 0.80, 90); // zig2 wire Z0
    addSphere(M.neonOrange, 198.16, 4.76, 330.09, 0.08, 0.10, 0.08); // zig2 bulb Z0
    addBox(M.steel, 198.16, 4.56, 330.09, 0.05, 0.05, 0.80, 97); // zig2 wire Z1
    addSphere(M.lampGlow, 198.16, 4.41, 330.09, 0.08, 0.10, 0.08); // zig2 bulb Z1
    addBox(M.steel, 198.16, 4.34, 330.09, 0.05, 0.05, 0.80, 104); // zig2 wire Z2
    addSphere(M.neonOrange, 198.16, 4.19, 330.09, 0.08, 0.10, 0.08); // zig2 bulb Z2
    addBox(M.steel, 198.16, 4.34, 330.09, 0.05, 0.05, 0.80, 111); // zig2 wire Z3
    addSphere(M.lampGlow, 198.16, 4.19, 330.09, 0.08, 0.10, 0.08); // zig2 bulb Z3
    addBox(M.steel, 198.16, 4.56, 330.09, 0.05, 0.05, 0.80, 118); // zig2 wire Z4
    addSphere(M.neonOrange, 198.16, 4.41, 330.09, 0.08, 0.10, 0.08); // zig2 bulb Z4
    addBox(M.steel, 198.16, 4.91, 330.09, 0.05, 0.05, 0.80, 125); // zig2 wire Z5
    addSphere(M.lampGlow, 198.16, 4.76, 330.09, 0.08, 0.10, 0.08); // zig2 bulb Z5
    if (DETAIL >= 2) {
    addBox(M.asphalt, 198.16, 0.06, 330.09, 3.20, 0.08, 7.40, 0); // alley mat
    addBox(M.laneDash, 198.16, 0.12, 330.09, 0.24, 0.02, 1.40, 0); // dash D0
    addBox(M.laneDash, 198.16, 0.12, 330.09, 0.24, 0.02, 1.40, 0); // dash D1
    addBox(M.laneDash, 198.16, 0.12, 330.09, 0.24, 0.02, 1.40, 0); // dash D2
    }
  }
  if (!skip(237.26, 331.22)) { // catenary V0 S140
    placed++;
    addCyl(M.steel, 237.26, 2.60, 331.22, 0.16, 5.20); // pole A
    addCyl(M.steel, 237.26, 2.60, 331.22, 0.16, 5.20); // pole B
    addSphere(M.steel, 237.26, 5.30, 331.22, 0.14, 0.14, 0.14); // finial A
    addSphere(M.steel, 237.26, 5.30, 331.22, 0.14, 0.14, 0.14); // finial B
    addBox(M.steel, 237.26, 5.05, 331.22, 0.05, 0.05, 0.90, 0); // wire seg S0
    addSphere(M.neonPurple, 237.26, 4.89, 331.22, 0.09, 0.11, 0.09); // bulb S0
    addBox(M.steel, 237.26, 4.72, 331.22, 0.05, 0.05, 0.90, 0); // wire seg S1
    addSphere(M.neonPurple, 237.26, 4.56, 331.22, 0.09, 0.11, 0.09); // bulb S1
    addBox(M.steel, 237.26, 4.45, 331.22, 0.05, 0.05, 0.90, 0); // wire seg S2
    addSphere(M.lampGlow, 237.26, 4.29, 331.22, 0.09, 0.11, 0.09); // bulb S2
    addBox(M.steel, 237.26, 4.26, 331.22, 0.05, 0.05, 0.90, 0); // wire seg S3
    addSphere(M.neonPurple, 237.26, 4.10, 331.22, 0.09, 0.11, 0.09); // bulb S3
    addBox(M.steel, 237.26, 4.20, 331.22, 0.05, 0.05, 0.90, 0); // wire seg S4
    addSphere(M.neonPurple, 237.26, 4.04, 331.22, 0.09, 0.11, 0.09); // bulb S4
    addBox(M.steel, 237.26, 4.26, 331.22, 0.05, 0.05, 0.90, 0); // wire seg S5
    addSphere(M.lampGlow, 237.26, 4.10, 331.22, 0.09, 0.11, 0.09); // bulb S5
    addBox(M.steel, 237.26, 4.45, 331.22, 0.05, 0.05, 0.90, 0); // wire seg S6
    addSphere(M.neonPurple, 237.26, 4.29, 331.22, 0.09, 0.11, 0.09); // bulb S6
    addBox(M.steel, 237.26, 4.72, 331.22, 0.05, 0.05, 0.90, 0); // wire seg S7
    addSphere(M.neonPurple, 237.26, 4.56, 331.22, 0.09, 0.11, 0.09); // bulb S7
    addBox(M.steel, 237.26, 5.05, 331.22, 0.05, 0.05, 0.90, 0); // wire seg S8
    addSphere(M.lampGlow, 237.26, 4.89, 331.22, 0.09, 0.11, 0.09); // bulb S8
    if (DETAIL >= 2) {
    addBox(M.concrete, 237.26, 0.20, 331.22, 0.70, 0.40, 0.70, 0); // footing A
    addBox(M.concrete, 237.26, 0.20, 331.22, 0.70, 0.40, 0.70, 0); // footing B
    addBox(M.steel, 237.26, 4.95, 331.22, 0.30, 0.10, 0.30, 0); // hanger A
    addBox(M.steel, 237.26, 4.95, 331.22, 0.30, 0.10, 0.30, 0); // hanger B
    }
  }
  if (!skip(271.13, 331.71)) { // catenary V1 S141
    placed++;
    addCyl(M.trunk, 271.13, 2.40, 331.71, 0.20, 4.80); // center pole
    addCyl(M.trunk, 271.13, 2.40, 331.71, 0.20, 4.80); // west pole
    addCyl(M.trunk, 271.13, 2.40, 331.71, 0.20, 4.80); // east pole
    addBox(M.steel, 271.13, 4.65, 331.71, 0.05, 0.05, 0.70, 90); // span0 wire W0
    addSphere(M.lampGlow, 271.13, 4.50, 331.71, 0.08, 0.10, 0.08); // span0 bulb Q0
    addBox(M.steel, 271.13, 4.30, 331.71, 0.05, 0.05, 0.70, 90); // span0 wire W1
    addSphere(M.neonCyan, 271.13, 4.15, 331.71, 0.08, 0.10, 0.08); // span0 bulb Q1
    addBox(M.steel, 271.13, 4.04, 331.71, 0.05, 0.05, 0.70, 90); // span0 wire W2
    addSphere(M.lampGlow, 271.13, 3.89, 331.71, 0.08, 0.10, 0.08); // span0 bulb Q2
    addBox(M.steel, 271.13, 3.95, 331.71, 0.05, 0.05, 0.70, 90); // span0 wire W3
    addSphere(M.neonCyan, 271.13, 3.80, 331.71, 0.08, 0.10, 0.08); // span0 bulb Q3
    addBox(M.steel, 271.13, 4.04, 331.71, 0.05, 0.05, 0.70, 90); // span0 wire W4
    addSphere(M.lampGlow, 271.13, 3.89, 331.71, 0.08, 0.10, 0.08); // span0 bulb Q4
    addBox(M.steel, 271.13, 4.30, 331.71, 0.05, 0.05, 0.70, 90); // span0 wire W5
    addSphere(M.neonCyan, 271.13, 4.15, 331.71, 0.08, 0.10, 0.08); // span0 bulb Q5
    addBox(M.steel, 271.13, 4.65, 331.71, 0.05, 0.05, 0.70, 90); // span0 wire W6
    addSphere(M.lampGlow, 271.13, 4.50, 331.71, 0.08, 0.10, 0.08); // span0 bulb Q6
    addBox(M.steel, 271.13, 4.65, 331.71, 0.05, 0.05, 0.70, 90); // span1 wire W0
    addSphere(M.lampGlow, 271.13, 4.50, 331.71, 0.08, 0.10, 0.08); // span1 bulb Q0
    addBox(M.steel, 271.13, 4.30, 331.71, 0.05, 0.05, 0.70, 90); // span1 wire W1
    addSphere(M.neonCyan, 271.13, 4.15, 331.71, 0.08, 0.10, 0.08); // span1 bulb Q1
    addBox(M.steel, 271.13, 4.04, 331.71, 0.05, 0.05, 0.70, 90); // span1 wire W2
    addSphere(M.lampGlow, 271.13, 3.89, 331.71, 0.08, 0.10, 0.08); // span1 bulb Q2
    addBox(M.steel, 271.13, 3.95, 331.71, 0.05, 0.05, 0.70, 90); // span1 wire W3
    addSphere(M.neonCyan, 271.13, 3.80, 331.71, 0.08, 0.10, 0.08); // span1 bulb Q3
    addBox(M.steel, 271.13, 4.04, 331.71, 0.05, 0.05, 0.70, 90); // span1 wire W4
    addSphere(M.lampGlow, 271.13, 3.89, 331.71, 0.08, 0.10, 0.08); // span1 bulb Q4
    addBox(M.steel, 271.13, 4.30, 331.71, 0.05, 0.05, 0.70, 90); // span1 wire W5
    addSphere(M.neonCyan, 271.13, 4.15, 331.71, 0.08, 0.10, 0.08); // span1 bulb Q5
    addBox(M.steel, 271.13, 4.65, 331.71, 0.05, 0.05, 0.70, 90); // span1 wire W6
    addSphere(M.lampGlow, 271.13, 4.50, 331.71, 0.08, 0.10, 0.08); // span1 bulb Q6
    addSphere(M.lampGlow, 271.13, 4.95, 331.71, 0.12, 0.12, 0.12); // crown lamp
    if (DETAIL >= 2) {
    addBox(M.steel, 271.13, 4.55, 331.71, 0.24, 0.10, 0.24, 90); // hanger H0
    addBox(M.steel, 271.13, 4.55, 331.71, 0.24, 0.10, 0.24, 90); // hanger H1
    addBox(M.foliage, 271.13, 0.60, 331.71, 1.60, 1.00, 1.60, 90); // base shrub
    addBox(M.concrete, 271.13, 0.15, 331.71, 3.40, 0.30, 1.20, 90); // planter curb
    }
  }
  if (!skip(312.65, 334.99)) { // catenary V2 S142
    placed++;
    addCyl(M.steel, 312.65, 2.30, 334.99, 0.14, 4.60); // grid pole G00
    addSphere(M.neonGold, 312.65, 4.68, 334.99, 0.09, 0.09, 0.09); // pole cap G00
    addCyl(M.steel, 312.65, 2.30, 334.99, 0.14, 4.60); // grid pole G01
    addSphere(M.neonGold, 312.65, 4.68, 334.99, 0.09, 0.09, 0.09); // pole cap G01
    addCyl(M.steel, 312.65, 2.30, 334.99, 0.14, 4.60); // grid pole G02
    addSphere(M.neonGold, 312.65, 4.68, 334.99, 0.09, 0.09, 0.09); // pole cap G02
    addCyl(M.steel, 312.65, 2.30, 334.99, 0.14, 4.60); // grid pole G10
    addSphere(M.neonGold, 312.65, 4.68, 334.99, 0.09, 0.09, 0.09); // pole cap G10
    addCyl(M.steel, 312.65, 2.30, 334.99, 0.14, 4.60); // grid pole G11
    addSphere(M.neonGold, 312.65, 4.68, 334.99, 0.09, 0.09, 0.09); // pole cap G11
    addCyl(M.steel, 312.65, 2.30, 334.99, 0.14, 4.60); // grid pole G12
    addSphere(M.neonGold, 312.65, 4.68, 334.99, 0.09, 0.09, 0.09); // pole cap G12
    addCyl(M.steel, 312.65, 2.30, 334.99, 0.14, 4.60); // grid pole G20
    addSphere(M.neonGold, 312.65, 4.68, 334.99, 0.09, 0.09, 0.09); // pole cap G20
    addCyl(M.steel, 312.65, 2.30, 334.99, 0.14, 4.60); // grid pole G21
    addSphere(M.neonGold, 312.65, 4.68, 334.99, 0.09, 0.09, 0.09); // pole cap G21
    addCyl(M.steel, 312.65, 2.30, 334.99, 0.14, 4.60); // grid pole G22
    addSphere(M.neonGold, 312.65, 4.68, 334.99, 0.09, 0.09, 0.09); // pole cap G22
    addBox(M.steel, 312.65, 3.90, 334.99, 0.05, 0.05, 1.10, 0); // grid wire E0
    addSphere(M.lampGlow, 312.65, 3.75, 334.99, 0.08, 0.10, 0.08); // grid bulb E0
    addBox(M.steel, 312.65, 3.84, 334.99, 0.05, 0.05, 1.10, 30); // grid wire E1
    addSphere(M.neonGold, 312.65, 3.69, 334.99, 0.08, 0.10, 0.08); // grid bulb E1
    addBox(M.steel, 312.65, 3.78, 334.99, 0.05, 0.05, 1.10, 60); // grid wire E2
    addSphere(M.lampGlow, 312.65, 3.63, 334.99, 0.08, 0.10, 0.08); // grid bulb E2
    addBox(M.steel, 312.65, 3.90, 334.99, 0.05, 0.05, 1.10, 90); // grid wire E3
    addSphere(M.neonGold, 312.65, 3.75, 334.99, 0.08, 0.10, 0.08); // grid bulb E3
    addBox(M.steel, 312.65, 3.84, 334.99, 0.05, 0.05, 1.10, 120); // grid wire E4
    addSphere(M.lampGlow, 312.65, 3.69, 334.99, 0.08, 0.10, 0.08); // grid bulb E4
    addBox(M.steel, 312.65, 3.78, 334.99, 0.05, 0.05, 1.10, 150); // grid wire E5
    addSphere(M.neonGold, 312.65, 3.63, 334.99, 0.08, 0.10, 0.08); // grid bulb E5
    addBox(M.steel, 312.65, 3.90, 334.99, 0.05, 0.05, 1.10, 0); // grid wire E6
    addSphere(M.lampGlow, 312.65, 3.75, 334.99, 0.08, 0.10, 0.08); // grid bulb E6
    addBox(M.steel, 312.65, 3.84, 334.99, 0.05, 0.05, 1.10, 30); // grid wire E7
    addSphere(M.neonGold, 312.65, 3.69, 334.99, 0.08, 0.10, 0.08); // grid bulb E7
    addBox(M.steel, 312.65, 3.78, 334.99, 0.05, 0.05, 1.10, 60); // grid wire E8
    addSphere(M.lampGlow, 312.65, 3.63, 334.99, 0.08, 0.10, 0.08); // grid bulb E8
    addBox(M.steel, 312.65, 3.90, 334.99, 0.05, 0.05, 1.10, 90); // grid wire E9
    addSphere(M.neonGold, 312.65, 3.75, 334.99, 0.08, 0.10, 0.08); // grid bulb E9
    addBox(M.steel, 312.65, 3.84, 334.99, 0.05, 0.05, 1.10, 120); // grid wire E10
    addSphere(M.lampGlow, 312.65, 3.69, 334.99, 0.08, 0.10, 0.08); // grid bulb E10
    addBox(M.steel, 312.65, 3.78, 334.99, 0.05, 0.05, 1.10, 150); // grid wire E11
    addSphere(M.neonGold, 312.65, 3.63, 334.99, 0.08, 0.10, 0.08); // grid bulb E11
    if (DETAIL >= 2) {
    addBox(M.steel, 312.65, 4.50, 334.99, 6.60, 0.08, 0.10, 270); // perimeter rail N
    addBox(M.steel, 312.65, 4.50, 334.99, 0.10, 0.08, 6.60, 270); // perimeter rail E
    addBox(M.concrete, 312.65, 0.20, 334.99, 0.60, 0.40, 0.60, 270); // footing F0
    addBox(M.concrete, 312.65, 0.20, 334.99, 0.60, 0.40, 0.60, 270); // footing F1
    addBox(M.concrete, 312.65, 0.20, 334.99, 0.60, 0.40, 0.60, 270); // footing F2
    addBox(M.concrete, 312.65, 0.20, 334.99, 0.60, 0.40, 0.60, 270); // footing F3
    }
  }
  if (!skip(339.71, 331.44)) { // catenary V3 S143
    placed++;
    addBox(M.brickNeo, 339.71, 3.40, 331.44, 1.20, 5.20, 1.20, 180, true); // anchor pier
    addBox(M.marbleDark, 339.71, 6.10, 331.44, 1.40, 0.20, 1.40, 180); // pier cap
    addCyl(M.steel, 339.71, 2.50, 331.44, 0.16, 5.00); // fan pole
    addBox(M.steel, 339.71, 5.30, 331.44, 0.05, 0.05, 1.30, 0); // fan wire F0
    addSphere(M.lampGlow, 339.71, 5.12, 331.44, 0.08, 0.10, 0.08); // fan0 bulb B0
    addSphere(M.neonPink, 339.71, 5.07, 331.44, 0.08, 0.10, 0.08); // fan0 bulb B1
    addSphere(M.lampGlow, 339.71, 5.02, 331.44, 0.08, 0.10, 0.08); // fan0 bulb B2
    addSphere(M.neonPink, 339.71, 4.97, 331.44, 0.08, 0.10, 0.08); // fan0 bulb B3
    addBox(M.steel, 339.71, 5.85, 331.44, 0.20, 0.10, 0.20, 0); // bracket F0
    addBox(M.steel, 339.71, 5.08, 331.44, 0.05, 0.05, 1.30, 36); // fan wire F1
    addSphere(M.lampGlow, 339.71, 4.90, 331.44, 0.08, 0.10, 0.08); // fan1 bulb B0
    addSphere(M.neonPink, 339.71, 4.85, 331.44, 0.08, 0.10, 0.08); // fan1 bulb B1
    addSphere(M.lampGlow, 339.71, 4.80, 331.44, 0.08, 0.10, 0.08); // fan1 bulb B2
    addSphere(M.neonPink, 339.71, 4.75, 331.44, 0.08, 0.10, 0.08); // fan1 bulb B3
    addBox(M.steel, 339.71, 5.80, 331.44, 0.20, 0.10, 0.20, 36); // bracket F1
    addBox(M.steel, 339.71, 4.86, 331.44, 0.05, 0.05, 1.30, 72); // fan wire F2
    addSphere(M.lampGlow, 339.71, 4.68, 331.44, 0.08, 0.10, 0.08); // fan2 bulb B0
    addSphere(M.neonPink, 339.71, 4.63, 331.44, 0.08, 0.10, 0.08); // fan2 bulb B1
    addSphere(M.lampGlow, 339.71, 4.58, 331.44, 0.08, 0.10, 0.08); // fan2 bulb B2
    addSphere(M.neonPink, 339.71, 4.53, 331.44, 0.08, 0.10, 0.08); // fan2 bulb B3
    addBox(M.steel, 339.71, 5.75, 331.44, 0.20, 0.10, 0.20, 72); // bracket F2
    addBox(M.steel, 339.71, 4.64, 331.44, 0.05, 0.05, 1.30, 108); // fan wire F3
    addSphere(M.lampGlow, 339.71, 4.46, 331.44, 0.08, 0.10, 0.08); // fan3 bulb B0
    addSphere(M.neonPink, 339.71, 4.41, 331.44, 0.08, 0.10, 0.08); // fan3 bulb B1
    addSphere(M.lampGlow, 339.71, 4.36, 331.44, 0.08, 0.10, 0.08); // fan3 bulb B2
    addSphere(M.neonPink, 339.71, 4.31, 331.44, 0.08, 0.10, 0.08); // fan3 bulb B3
    addBox(M.steel, 339.71, 5.70, 331.44, 0.20, 0.10, 0.20, 108); // bracket F3
    addBox(M.steel, 339.71, 4.42, 331.44, 0.05, 0.05, 1.30, 144); // fan wire F4
    addSphere(M.lampGlow, 339.71, 4.24, 331.44, 0.08, 0.10, 0.08); // fan4 bulb B0
    addSphere(M.neonPink, 339.71, 4.19, 331.44, 0.08, 0.10, 0.08); // fan4 bulb B1
    addSphere(M.lampGlow, 339.71, 4.14, 331.44, 0.08, 0.10, 0.08); // fan4 bulb B2
    addSphere(M.neonPink, 339.71, 4.09, 331.44, 0.08, 0.10, 0.08); // fan4 bulb B3
    addBox(M.steel, 339.71, 5.65, 331.44, 0.20, 0.10, 0.20, 144); // bracket F4
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, 339.71, 6.35, 331.44, 0.11, 0.11, 0.11); // pier beacon
    addBox(M.steel, 339.71, 0.45, 331.44, 1.50, 0.14, 1.50, 180); // pier plinth
    if (DETAIL >= 3) {
    addBox(M.neonPink, 339.71, 5.60, 331.44, 1.30, 0.09, 0.12, 180); // pier tube
    }
    }
  }
  if (!skip(373.42, 330.52)) { // catenary V4 S144
    placed++;
    addCyl(M.steel, 373.42, 2.70, 330.52, 0.15, 5.40); // alley pole A0
    addBox(M.concrete, 373.42, 0.20, 330.52, 0.65, 0.40, 0.65, 0); // footing A0
    addSphere(M.neonGreen, 373.42, 5.48, 330.52, 0.09, 0.09, 0.09); // pole cap A0
    addCyl(M.steel, 373.42, 2.70, 330.52, 0.15, 5.40); // alley pole A1
    addBox(M.concrete, 373.42, 0.20, 330.52, 0.65, 0.40, 0.65, 0); // footing A1
    addSphere(M.neonGreen, 373.42, 5.48, 330.52, 0.09, 0.09, 0.09); // pole cap A1
    addCyl(M.steel, 373.42, 2.70, 330.52, 0.15, 5.40); // alley pole A2
    addBox(M.concrete, 373.42, 0.20, 330.52, 0.65, 0.40, 0.65, 0); // footing A2
    addSphere(M.neonGreen, 373.42, 5.48, 330.52, 0.09, 0.09, 0.09); // pole cap A2
    addCyl(M.steel, 373.42, 2.70, 330.52, 0.15, 5.40); // alley pole A3
    addBox(M.concrete, 373.42, 0.20, 330.52, 0.65, 0.40, 0.65, 0); // footing A3
    addSphere(M.neonGreen, 373.42, 5.48, 330.52, 0.09, 0.09, 0.09); // pole cap A3
    addBox(M.steel, 373.42, 5.15, 330.52, 0.05, 0.05, 0.80, 0); // zig0 wire Z0
    addSphere(M.neonGreen, 373.42, 5.00, 330.52, 0.08, 0.10, 0.08); // zig0 bulb Z0
    addBox(M.steel, 373.42, 4.80, 330.52, 0.05, 0.05, 0.80, 7); // zig0 wire Z1
    addSphere(M.lampGlow, 373.42, 4.65, 330.52, 0.08, 0.10, 0.08); // zig0 bulb Z1
    addBox(M.steel, 373.42, 4.58, 330.52, 0.05, 0.05, 0.80, 14); // zig0 wire Z2
    addSphere(M.neonGreen, 373.42, 4.43, 330.52, 0.08, 0.10, 0.08); // zig0 bulb Z2
    addBox(M.steel, 373.42, 4.58, 330.52, 0.05, 0.05, 0.80, 21); // zig0 wire Z3
    addSphere(M.lampGlow, 373.42, 4.43, 330.52, 0.08, 0.10, 0.08); // zig0 bulb Z3
    addBox(M.steel, 373.42, 4.80, 330.52, 0.05, 0.05, 0.80, 28); // zig0 wire Z4
    addSphere(M.neonGreen, 373.42, 4.65, 330.52, 0.08, 0.10, 0.08); // zig0 bulb Z4
    addBox(M.steel, 373.42, 5.15, 330.52, 0.05, 0.05, 0.80, 35); // zig0 wire Z5
    addSphere(M.lampGlow, 373.42, 5.00, 330.52, 0.08, 0.10, 0.08); // zig0 bulb Z5
    addBox(M.steel, 373.42, 5.03, 330.52, 0.05, 0.05, 0.80, 45); // zig1 wire Z0
    addSphere(M.neonGreen, 373.42, 4.88, 330.52, 0.08, 0.10, 0.08); // zig1 bulb Z0
    addBox(M.steel, 373.42, 4.68, 330.52, 0.05, 0.05, 0.80, 52); // zig1 wire Z1
    addSphere(M.lampGlow, 373.42, 4.53, 330.52, 0.08, 0.10, 0.08); // zig1 bulb Z1
    addBox(M.steel, 373.42, 4.46, 330.52, 0.05, 0.05, 0.80, 59); // zig1 wire Z2
    addSphere(M.neonGreen, 373.42, 4.31, 330.52, 0.08, 0.10, 0.08); // zig1 bulb Z2
    addBox(M.steel, 373.42, 4.46, 330.52, 0.05, 0.05, 0.80, 66); // zig1 wire Z3
    addSphere(M.lampGlow, 373.42, 4.31, 330.52, 0.08, 0.10, 0.08); // zig1 bulb Z3
    addBox(M.steel, 373.42, 4.68, 330.52, 0.05, 0.05, 0.80, 73); // zig1 wire Z4
    addSphere(M.neonGreen, 373.42, 4.53, 330.52, 0.08, 0.10, 0.08); // zig1 bulb Z4
    addBox(M.steel, 373.42, 5.03, 330.52, 0.05, 0.05, 0.80, 80); // zig1 wire Z5
    addSphere(M.lampGlow, 373.42, 4.88, 330.52, 0.08, 0.10, 0.08); // zig1 bulb Z5
    addBox(M.steel, 373.42, 4.91, 330.52, 0.05, 0.05, 0.80, 90); // zig2 wire Z0
    addSphere(M.neonGreen, 373.42, 4.76, 330.52, 0.08, 0.10, 0.08); // zig2 bulb Z0
    addBox(M.steel, 373.42, 4.56, 330.52, 0.05, 0.05, 0.80, 97); // zig2 wire Z1
    addSphere(M.lampGlow, 373.42, 4.41, 330.52, 0.08, 0.10, 0.08); // zig2 bulb Z1
    addBox(M.steel, 373.42, 4.34, 330.52, 0.05, 0.05, 0.80, 104); // zig2 wire Z2
    addSphere(M.neonGreen, 373.42, 4.19, 330.52, 0.08, 0.10, 0.08); // zig2 bulb Z2
    addBox(M.steel, 373.42, 4.34, 330.52, 0.05, 0.05, 0.80, 111); // zig2 wire Z3
    addSphere(M.lampGlow, 373.42, 4.19, 330.52, 0.08, 0.10, 0.08); // zig2 bulb Z3
    addBox(M.steel, 373.42, 4.56, 330.52, 0.05, 0.05, 0.80, 118); // zig2 wire Z4
    addSphere(M.neonGreen, 373.42, 4.41, 330.52, 0.08, 0.10, 0.08); // zig2 bulb Z4
    addBox(M.steel, 373.42, 4.91, 330.52, 0.05, 0.05, 0.80, 125); // zig2 wire Z5
    addSphere(M.lampGlow, 373.42, 4.76, 330.52, 0.08, 0.10, 0.08); // zig2 bulb Z5
    if (DETAIL >= 2) {
    addBox(M.asphalt, 373.42, 0.06, 330.52, 3.20, 0.08, 7.40, 0); // alley mat
    addBox(M.laneDash, 373.42, 0.12, 330.52, 0.24, 0.02, 1.40, 0); // dash D0
    addBox(M.laneDash, 373.42, 0.12, 330.52, 0.24, 0.02, 1.40, 0); // dash D1
    addBox(M.laneDash, 373.42, 0.12, 330.52, 0.24, 0.02, 1.40, 0); // dash D2
    }
  }
  if (!skip(409.56, 331.69)) { // catenary V0 S145
    placed++;
    addCyl(M.steel, 409.56, 2.60, 331.69, 0.16, 5.20); // pole A
    addCyl(M.steel, 409.56, 2.60, 331.69, 0.16, 5.20); // pole B
    addSphere(M.steel, 409.56, 5.30, 331.69, 0.14, 0.14, 0.14); // finial A
    addSphere(M.steel, 409.56, 5.30, 331.69, 0.14, 0.14, 0.14); // finial B
    addBox(M.steel, 409.56, 5.05, 331.69, 0.05, 0.05, 0.90, 0); // wire seg S0
    addSphere(M.neonOrange, 409.56, 4.89, 331.69, 0.09, 0.11, 0.09); // bulb S0
    addBox(M.steel, 409.56, 4.72, 331.69, 0.05, 0.05, 0.90, 0); // wire seg S1
    addSphere(M.neonOrange, 409.56, 4.56, 331.69, 0.09, 0.11, 0.09); // bulb S1
    addBox(M.steel, 409.56, 4.45, 331.69, 0.05, 0.05, 0.90, 0); // wire seg S2
    addSphere(M.lampGlow, 409.56, 4.29, 331.69, 0.09, 0.11, 0.09); // bulb S2
    addBox(M.steel, 409.56, 4.26, 331.69, 0.05, 0.05, 0.90, 0); // wire seg S3
    addSphere(M.neonOrange, 409.56, 4.10, 331.69, 0.09, 0.11, 0.09); // bulb S3
    addBox(M.steel, 409.56, 4.20, 331.69, 0.05, 0.05, 0.90, 0); // wire seg S4
    addSphere(M.neonOrange, 409.56, 4.04, 331.69, 0.09, 0.11, 0.09); // bulb S4
    addBox(M.steel, 409.56, 4.26, 331.69, 0.05, 0.05, 0.90, 0); // wire seg S5
    addSphere(M.lampGlow, 409.56, 4.10, 331.69, 0.09, 0.11, 0.09); // bulb S5
    addBox(M.steel, 409.56, 4.45, 331.69, 0.05, 0.05, 0.90, 0); // wire seg S6
    addSphere(M.neonOrange, 409.56, 4.29, 331.69, 0.09, 0.11, 0.09); // bulb S6
    addBox(M.steel, 409.56, 4.72, 331.69, 0.05, 0.05, 0.90, 0); // wire seg S7
    addSphere(M.neonOrange, 409.56, 4.56, 331.69, 0.09, 0.11, 0.09); // bulb S7
    addBox(M.steel, 409.56, 5.05, 331.69, 0.05, 0.05, 0.90, 0); // wire seg S8
    addSphere(M.lampGlow, 409.56, 4.89, 331.69, 0.09, 0.11, 0.09); // bulb S8
    if (DETAIL >= 2) {
    addBox(M.concrete, 409.56, 0.20, 331.69, 0.70, 0.40, 0.70, 0); // footing A
    addBox(M.concrete, 409.56, 0.20, 331.69, 0.70, 0.40, 0.70, 0); // footing B
    addBox(M.steel, 409.56, 4.95, 331.69, 0.30, 0.10, 0.30, 0); // hanger A
    addBox(M.steel, 409.56, 4.95, 331.69, 0.30, 0.10, 0.30, 0); // hanger B
    }
  }
  if (!skip(441.78, 334.76)) { // catenary V1 S146
    placed++;
    addCyl(M.trunk, 441.78, 2.40, 334.76, 0.20, 4.80); // center pole
    addCyl(M.trunk, 441.78, 2.40, 334.76, 0.20, 4.80); // west pole
    addCyl(M.trunk, 441.78, 2.40, 334.76, 0.20, 4.80); // east pole
    addBox(M.steel, 441.78, 4.65, 334.76, 0.05, 0.05, 0.70, 270); // span0 wire W0
    addSphere(M.lampGlow, 441.78, 4.50, 334.76, 0.08, 0.10, 0.08); // span0 bulb Q0
    addBox(M.steel, 441.78, 4.30, 334.76, 0.05, 0.05, 0.70, 270); // span0 wire W1
    addSphere(M.neonPurple, 441.78, 4.15, 334.76, 0.08, 0.10, 0.08); // span0 bulb Q1
    addBox(M.steel, 441.78, 4.04, 334.76, 0.05, 0.05, 0.70, 270); // span0 wire W2
    addSphere(M.lampGlow, 441.78, 3.89, 334.76, 0.08, 0.10, 0.08); // span0 bulb Q2
    addBox(M.steel, 441.78, 3.95, 334.76, 0.05, 0.05, 0.70, 270); // span0 wire W3
    addSphere(M.neonPurple, 441.78, 3.80, 334.76, 0.08, 0.10, 0.08); // span0 bulb Q3
    addBox(M.steel, 441.78, 4.04, 334.76, 0.05, 0.05, 0.70, 270); // span0 wire W4
    addSphere(M.lampGlow, 441.78, 3.89, 334.76, 0.08, 0.10, 0.08); // span0 bulb Q4
    addBox(M.steel, 441.78, 4.30, 334.76, 0.05, 0.05, 0.70, 270); // span0 wire W5
    addSphere(M.neonPurple, 441.78, 4.15, 334.76, 0.08, 0.10, 0.08); // span0 bulb Q5
    addBox(M.steel, 441.78, 4.65, 334.76, 0.05, 0.05, 0.70, 270); // span0 wire W6
    addSphere(M.lampGlow, 441.78, 4.50, 334.76, 0.08, 0.10, 0.08); // span0 bulb Q6
    addBox(M.steel, 441.78, 4.65, 334.76, 0.05, 0.05, 0.70, 270); // span1 wire W0
    addSphere(M.lampGlow, 441.78, 4.50, 334.76, 0.08, 0.10, 0.08); // span1 bulb Q0
    addBox(M.steel, 441.78, 4.30, 334.76, 0.05, 0.05, 0.70, 270); // span1 wire W1
    addSphere(M.neonPurple, 441.78, 4.15, 334.76, 0.08, 0.10, 0.08); // span1 bulb Q1
    addBox(M.steel, 441.78, 4.04, 334.76, 0.05, 0.05, 0.70, 270); // span1 wire W2
    addSphere(M.lampGlow, 441.78, 3.89, 334.76, 0.08, 0.10, 0.08); // span1 bulb Q2
    addBox(M.steel, 441.78, 3.95, 334.76, 0.05, 0.05, 0.70, 270); // span1 wire W3
    addSphere(M.neonPurple, 441.78, 3.80, 334.76, 0.08, 0.10, 0.08); // span1 bulb Q3
    addBox(M.steel, 441.78, 4.04, 334.76, 0.05, 0.05, 0.70, 270); // span1 wire W4
    addSphere(M.lampGlow, 441.78, 3.89, 334.76, 0.08, 0.10, 0.08); // span1 bulb Q4
    addBox(M.steel, 441.78, 4.30, 334.76, 0.05, 0.05, 0.70, 270); // span1 wire W5
    addSphere(M.neonPurple, 441.78, 4.15, 334.76, 0.08, 0.10, 0.08); // span1 bulb Q5
    addBox(M.steel, 441.78, 4.65, 334.76, 0.05, 0.05, 0.70, 270); // span1 wire W6
    addSphere(M.lampGlow, 441.78, 4.50, 334.76, 0.08, 0.10, 0.08); // span1 bulb Q6
    addSphere(M.lampGlow, 441.78, 4.95, 334.76, 0.12, 0.12, 0.12); // crown lamp
    if (DETAIL >= 2) {
    addBox(M.steel, 441.78, 4.55, 334.76, 0.24, 0.10, 0.24, 270); // hanger H0
    addBox(M.steel, 441.78, 4.55, 334.76, 0.24, 0.10, 0.24, 270); // hanger H1
    addBox(M.foliage, 441.78, 0.60, 334.76, 1.60, 1.00, 1.60, 270); // base shrub
    addBox(M.concrete, 441.78, 0.15, 334.76, 3.40, 0.30, 1.20, 270); // planter curb
    }
  }
  if (!skip(479.61, 333.50)) { // catenary V2 S147
    placed++;
    addCyl(M.steel, 479.61, 2.30, 333.50, 0.14, 4.60); // grid pole G00
    addSphere(M.neonCyan, 479.61, 4.68, 333.50, 0.09, 0.09, 0.09); // pole cap G00
    addCyl(M.steel, 479.61, 2.30, 333.50, 0.14, 4.60); // grid pole G01
    addSphere(M.neonCyan, 479.61, 4.68, 333.50, 0.09, 0.09, 0.09); // pole cap G01
    addCyl(M.steel, 479.61, 2.30, 333.50, 0.14, 4.60); // grid pole G02
    addSphere(M.neonCyan, 479.61, 4.68, 333.50, 0.09, 0.09, 0.09); // pole cap G02
    addCyl(M.steel, 479.61, 2.30, 333.50, 0.14, 4.60); // grid pole G10
    addSphere(M.neonCyan, 479.61, 4.68, 333.50, 0.09, 0.09, 0.09); // pole cap G10
    addCyl(M.steel, 479.61, 2.30, 333.50, 0.14, 4.60); // grid pole G11
    addSphere(M.neonCyan, 479.61, 4.68, 333.50, 0.09, 0.09, 0.09); // pole cap G11
    addCyl(M.steel, 479.61, 2.30, 333.50, 0.14, 4.60); // grid pole G12
    addSphere(M.neonCyan, 479.61, 4.68, 333.50, 0.09, 0.09, 0.09); // pole cap G12
    addCyl(M.steel, 479.61, 2.30, 333.50, 0.14, 4.60); // grid pole G20
    addSphere(M.neonCyan, 479.61, 4.68, 333.50, 0.09, 0.09, 0.09); // pole cap G20
    addCyl(M.steel, 479.61, 2.30, 333.50, 0.14, 4.60); // grid pole G21
    addSphere(M.neonCyan, 479.61, 4.68, 333.50, 0.09, 0.09, 0.09); // pole cap G21
    addCyl(M.steel, 479.61, 2.30, 333.50, 0.14, 4.60); // grid pole G22
    addSphere(M.neonCyan, 479.61, 4.68, 333.50, 0.09, 0.09, 0.09); // pole cap G22
    addBox(M.steel, 479.61, 3.90, 333.50, 0.05, 0.05, 1.10, 0); // grid wire E0
    addSphere(M.lampGlow, 479.61, 3.75, 333.50, 0.08, 0.10, 0.08); // grid bulb E0
    addBox(M.steel, 479.61, 3.84, 333.50, 0.05, 0.05, 1.10, 30); // grid wire E1
    addSphere(M.neonCyan, 479.61, 3.69, 333.50, 0.08, 0.10, 0.08); // grid bulb E1
    addBox(M.steel, 479.61, 3.78, 333.50, 0.05, 0.05, 1.10, 60); // grid wire E2
    addSphere(M.lampGlow, 479.61, 3.63, 333.50, 0.08, 0.10, 0.08); // grid bulb E2
    addBox(M.steel, 479.61, 3.90, 333.50, 0.05, 0.05, 1.10, 90); // grid wire E3
    addSphere(M.neonCyan, 479.61, 3.75, 333.50, 0.08, 0.10, 0.08); // grid bulb E3
    addBox(M.steel, 479.61, 3.84, 333.50, 0.05, 0.05, 1.10, 120); // grid wire E4
    addSphere(M.lampGlow, 479.61, 3.69, 333.50, 0.08, 0.10, 0.08); // grid bulb E4
    addBox(M.steel, 479.61, 3.78, 333.50, 0.05, 0.05, 1.10, 150); // grid wire E5
    addSphere(M.neonCyan, 479.61, 3.63, 333.50, 0.08, 0.10, 0.08); // grid bulb E5
    addBox(M.steel, 479.61, 3.90, 333.50, 0.05, 0.05, 1.10, 0); // grid wire E6
    addSphere(M.lampGlow, 479.61, 3.75, 333.50, 0.08, 0.10, 0.08); // grid bulb E6
    addBox(M.steel, 479.61, 3.84, 333.50, 0.05, 0.05, 1.10, 30); // grid wire E7
    addSphere(M.neonCyan, 479.61, 3.69, 333.50, 0.08, 0.10, 0.08); // grid bulb E7
    addBox(M.steel, 479.61, 3.78, 333.50, 0.05, 0.05, 1.10, 60); // grid wire E8
    addSphere(M.lampGlow, 479.61, 3.63, 333.50, 0.08, 0.10, 0.08); // grid bulb E8
    addBox(M.steel, 479.61, 3.90, 333.50, 0.05, 0.05, 1.10, 90); // grid wire E9
    addSphere(M.neonCyan, 479.61, 3.75, 333.50, 0.08, 0.10, 0.08); // grid bulb E9
    addBox(M.steel, 479.61, 3.84, 333.50, 0.05, 0.05, 1.10, 120); // grid wire E10
    addSphere(M.lampGlow, 479.61, 3.69, 333.50, 0.08, 0.10, 0.08); // grid bulb E10
    addBox(M.steel, 479.61, 3.78, 333.50, 0.05, 0.05, 1.10, 150); // grid wire E11
    addSphere(M.neonCyan, 479.61, 3.63, 333.50, 0.08, 0.10, 0.08); // grid bulb E11
    if (DETAIL >= 2) {
    addBox(M.steel, 479.61, 4.50, 333.50, 6.60, 0.08, 0.10, 0); // perimeter rail N
    addBox(M.steel, 479.61, 4.50, 333.50, 0.10, 0.08, 6.60, 0); // perimeter rail E
    addBox(M.concrete, 479.61, 0.20, 333.50, 0.60, 0.40, 0.60, 0); // footing F0
    addBox(M.concrete, 479.61, 0.20, 333.50, 0.60, 0.40, 0.60, 0); // footing F1
    addBox(M.concrete, 479.61, 0.20, 333.50, 0.60, 0.40, 0.60, 0); // footing F2
    addBox(M.concrete, 479.61, 0.20, 333.50, 0.60, 0.40, 0.60, 0); // footing F3
    }
  }
  if (!skip(527.70, 331.60)) { // catenary V3 S148
    placed++;
    addBox(M.brickNeo, 527.70, 3.40, 331.60, 1.20, 5.20, 1.20, 270, true); // anchor pier
    addBox(M.marbleDark, 527.70, 6.10, 331.60, 1.40, 0.20, 1.40, 270); // pier cap
    addCyl(M.steel, 527.70, 2.50, 331.60, 0.16, 5.00); // fan pole
    addBox(M.steel, 527.70, 5.30, 331.60, 0.05, 0.05, 1.30, 0); // fan wire F0
    addSphere(M.lampGlow, 527.70, 5.12, 331.60, 0.08, 0.10, 0.08); // fan0 bulb B0
    addSphere(M.neonGold, 527.70, 5.07, 331.60, 0.08, 0.10, 0.08); // fan0 bulb B1
    addSphere(M.lampGlow, 527.70, 5.02, 331.60, 0.08, 0.10, 0.08); // fan0 bulb B2
    addSphere(M.neonGold, 527.70, 4.97, 331.60, 0.08, 0.10, 0.08); // fan0 bulb B3
    addBox(M.steel, 527.70, 5.85, 331.60, 0.20, 0.10, 0.20, 0); // bracket F0
    addBox(M.steel, 527.70, 5.08, 331.60, 0.05, 0.05, 1.30, 36); // fan wire F1
    addSphere(M.lampGlow, 527.70, 4.90, 331.60, 0.08, 0.10, 0.08); // fan1 bulb B0
    addSphere(M.neonGold, 527.70, 4.85, 331.60, 0.08, 0.10, 0.08); // fan1 bulb B1
    addSphere(M.lampGlow, 527.70, 4.80, 331.60, 0.08, 0.10, 0.08); // fan1 bulb B2
    addSphere(M.neonGold, 527.70, 4.75, 331.60, 0.08, 0.10, 0.08); // fan1 bulb B3
    addBox(M.steel, 527.70, 5.80, 331.60, 0.20, 0.10, 0.20, 36); // bracket F1
    addBox(M.steel, 527.70, 4.86, 331.60, 0.05, 0.05, 1.30, 72); // fan wire F2
    addSphere(M.lampGlow, 527.70, 4.68, 331.60, 0.08, 0.10, 0.08); // fan2 bulb B0
    addSphere(M.neonGold, 527.70, 4.63, 331.60, 0.08, 0.10, 0.08); // fan2 bulb B1
    addSphere(M.lampGlow, 527.70, 4.58, 331.60, 0.08, 0.10, 0.08); // fan2 bulb B2
    addSphere(M.neonGold, 527.70, 4.53, 331.60, 0.08, 0.10, 0.08); // fan2 bulb B3
    addBox(M.steel, 527.70, 5.75, 331.60, 0.20, 0.10, 0.20, 72); // bracket F2
    addBox(M.steel, 527.70, 4.64, 331.60, 0.05, 0.05, 1.30, 108); // fan wire F3
    addSphere(M.lampGlow, 527.70, 4.46, 331.60, 0.08, 0.10, 0.08); // fan3 bulb B0
    addSphere(M.neonGold, 527.70, 4.41, 331.60, 0.08, 0.10, 0.08); // fan3 bulb B1
    addSphere(M.lampGlow, 527.70, 4.36, 331.60, 0.08, 0.10, 0.08); // fan3 bulb B2
    addSphere(M.neonGold, 527.70, 4.31, 331.60, 0.08, 0.10, 0.08); // fan3 bulb B3
    addBox(M.steel, 527.70, 5.70, 331.60, 0.20, 0.10, 0.20, 108); // bracket F3
    addBox(M.steel, 527.70, 4.42, 331.60, 0.05, 0.05, 1.30, 144); // fan wire F4
    addSphere(M.lampGlow, 527.70, 4.24, 331.60, 0.08, 0.10, 0.08); // fan4 bulb B0
    addSphere(M.neonGold, 527.70, 4.19, 331.60, 0.08, 0.10, 0.08); // fan4 bulb B1
    addSphere(M.lampGlow, 527.70, 4.14, 331.60, 0.08, 0.10, 0.08); // fan4 bulb B2
    addSphere(M.neonGold, 527.70, 4.09, 331.60, 0.08, 0.10, 0.08); // fan4 bulb B3
    addBox(M.steel, 527.70, 5.65, 331.60, 0.20, 0.10, 0.20, 144); // bracket F4
    if (DETAIL >= 2) {
    addSphere(M.lampGlow, 527.70, 6.35, 331.60, 0.11, 0.11, 0.11); // pier beacon
    addBox(M.steel, 527.70, 0.45, 331.60, 1.50, 0.14, 1.50, 270); // pier plinth
    if (DETAIL >= 3) {
    addBox(M.neonGold, 527.70, 5.60, 331.60, 1.30, 0.09, 0.12, 270); // pier tube
    }
    }
  }
  if (!skip(554.52, 334.68)) { // catenary V4 S149
    placed++;
    addCyl(M.steel, 554.52, 2.70, 334.68, 0.15, 5.40); // alley pole A0
    addBox(M.concrete, 554.52, 0.20, 334.68, 0.65, 0.40, 0.65, 180); // footing A0
    addSphere(M.neonPink, 554.52, 5.48, 334.68, 0.09, 0.09, 0.09); // pole cap A0
    addCyl(M.steel, 554.52, 2.70, 334.68, 0.15, 5.40); // alley pole A1
    addBox(M.concrete, 554.52, 0.20, 334.68, 0.65, 0.40, 0.65, 180); // footing A1
    addSphere(M.neonPink, 554.52, 5.48, 334.68, 0.09, 0.09, 0.09); // pole cap A1
    addCyl(M.steel, 554.52, 2.70, 334.68, 0.15, 5.40); // alley pole A2
    addBox(M.concrete, 554.52, 0.20, 334.68, 0.65, 0.40, 0.65, 180); // footing A2
    addSphere(M.neonPink, 554.52, 5.48, 334.68, 0.09, 0.09, 0.09); // pole cap A2
    addCyl(M.steel, 554.52, 2.70, 334.68, 0.15, 5.40); // alley pole A3
    addBox(M.concrete, 554.52, 0.20, 334.68, 0.65, 0.40, 0.65, 180); // footing A3
    addSphere(M.neonPink, 554.52, 5.48, 334.68, 0.09, 0.09, 0.09); // pole cap A3
    addBox(M.steel, 554.52, 5.15, 334.68, 0.05, 0.05, 0.80, 0); // zig0 wire Z0
    addSphere(M.neonPink, 554.52, 5.00, 334.68, 0.08, 0.10, 0.08); // zig0 bulb Z0
    addBox(M.steel, 554.52, 4.80, 334.68, 0.05, 0.05, 0.80, 7); // zig0 wire Z1
    addSphere(M.lampGlow, 554.52, 4.65, 334.68, 0.08, 0.10, 0.08); // zig0 bulb Z1
    addBox(M.steel, 554.52, 4.58, 334.68, 0.05, 0.05, 0.80, 14); // zig0 wire Z2
    addSphere(M.neonPink, 554.52, 4.43, 334.68, 0.08, 0.10, 0.08); // zig0 bulb Z2
    addBox(M.steel, 554.52, 4.58, 334.68, 0.05, 0.05, 0.80, 21); // zig0 wire Z3
    addSphere(M.lampGlow, 554.52, 4.43, 334.68, 0.08, 0.10, 0.08); // zig0 bulb Z3
    addBox(M.steel, 554.52, 4.80, 334.68, 0.05, 0.05, 0.80, 28); // zig0 wire Z4
    addSphere(M.neonPink, 554.52, 4.65, 334.68, 0.08, 0.10, 0.08); // zig0 bulb Z4
    addBox(M.steel, 554.52, 5.15, 334.68, 0.05, 0.05, 0.80, 35); // zig0 wire Z5
    addSphere(M.lampGlow, 554.52, 5.00, 334.68, 0.08, 0.10, 0.08); // zig0 bulb Z5
    addBox(M.steel, 554.52, 5.03, 334.68, 0.05, 0.05, 0.80, 45); // zig1 wire Z0
    addSphere(M.neonPink, 554.52, 4.88, 334.68, 0.08, 0.10, 0.08); // zig1 bulb Z0
    addBox(M.steel, 554.52, 4.68, 334.68, 0.05, 0.05, 0.80, 52); // zig1 wire Z1
    addSphere(M.lampGlow, 554.52, 4.53, 334.68, 0.08, 0.10, 0.08); // zig1 bulb Z1
    addBox(M.steel, 554.52, 4.46, 334.68, 0.05, 0.05, 0.80, 59); // zig1 wire Z2
    addSphere(M.neonPink, 554.52, 4.31, 334.68, 0.08, 0.10, 0.08); // zig1 bulb Z2
    addBox(M.steel, 554.52, 4.46, 334.68, 0.05, 0.05, 0.80, 66); // zig1 wire Z3
    addSphere(M.lampGlow, 554.52, 4.31, 334.68, 0.08, 0.10, 0.08); // zig1 bulb Z3
    addBox(M.steel, 554.52, 4.68, 334.68, 0.05, 0.05, 0.80, 73); // zig1 wire Z4
    addSphere(M.neonPink, 554.52, 4.53, 334.68, 0.08, 0.10, 0.08); // zig1 bulb Z4
    addBox(M.steel, 554.52, 5.03, 334.68, 0.05, 0.05, 0.80, 80); // zig1 wire Z5
    addSphere(M.lampGlow, 554.52, 4.88, 334.68, 0.08, 0.10, 0.08); // zig1 bulb Z5
    addBox(M.steel, 554.52, 4.91, 334.68, 0.05, 0.05, 0.80, 90); // zig2 wire Z0
    addSphere(M.neonPink, 554.52, 4.76, 334.68, 0.08, 0.10, 0.08); // zig2 bulb Z0
    addBox(M.steel, 554.52, 4.56, 334.68, 0.05, 0.05, 0.80, 97); // zig2 wire Z1
    addSphere(M.lampGlow, 554.52, 4.41, 334.68, 0.08, 0.10, 0.08); // zig2 bulb Z1
    addBox(M.steel, 554.52, 4.34, 334.68, 0.05, 0.05, 0.80, 104); // zig2 wire Z2
    addSphere(M.neonPink, 554.52, 4.19, 334.68, 0.08, 0.10, 0.08); // zig2 bulb Z2
    addBox(M.steel, 554.52, 4.34, 334.68, 0.05, 0.05, 0.80, 111); // zig2 wire Z3
    addSphere(M.lampGlow, 554.52, 4.19, 334.68, 0.08, 0.10, 0.08); // zig2 bulb Z3
    addBox(M.steel, 554.52, 4.56, 334.68, 0.05, 0.05, 0.80, 118); // zig2 wire Z4
    addSphere(M.neonPink, 554.52, 4.41, 334.68, 0.08, 0.10, 0.08); // zig2 bulb Z4
    addBox(M.steel, 554.52, 4.91, 334.68, 0.05, 0.05, 0.80, 125); // zig2 wire Z5
    addSphere(M.lampGlow, 554.52, 4.76, 334.68, 0.08, 0.10, 0.08); // zig2 bulb Z5
    if (DETAIL >= 2) {
    addBox(M.asphalt, 554.52, 0.06, 334.68, 3.20, 0.08, 7.40, 180); // alley mat
    addBox(M.laneDash, 554.52, 0.12, 334.68, 0.24, 0.02, 1.40, 180); // dash D0
    addBox(M.laneDash, 554.52, 0.12, 334.68, 0.24, 0.02, 1.40, 180); // dash D1
    addBox(M.laneDash, 554.52, 0.12, 334.68, 0.24, 0.02, 1.40, 180); // dash D2
    }
  }
  // ---------- animated glow tick (cheap visibility pulse, DETAIL-gated) ----------
  if (DETAIL >= 1 && glowPulse.length) {
    animated.push((t) => {
      for (let k = 0; k < glowPulse.length; k++) {
        const m = glowPulse[k];
        if (!m) continue;
        const phase = (k * 0.17) % 2.2;
        m.isVisible = ((t + phase) % 2.8) < 2.15;
      }
    });
  }
  void ROADS; void CIRCLES; void DISTRICTS; void BUILDING_ZONES;
  void LANDMARKS; void getDistrictAt; void registerChunkMesh; void towers;
  void getPotomacCenterZ; void getPotomacHalfWidth;
  return { placed, glowCount: glowPulse.length };
}
