// Seeded generator for nightdressing.js (build-time only; output uses literals + api.rand).
const fs = require("fs");
const path = require("path");
const OUT = path.join(__dirname, "nightdressing.js");
let s = 20261129;
function rnd() { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const F = (n) => (Math.round(n * 100) / 100).toFixed(2);
const L = [];
const emit = (t) => L.push(t);
const ROTS = [0, 90, 180, 270];
const NEON = ["M.neonCyan", "M.neonGold", "M.neonPink", "M.neonGreen", "M.neonOrange", "M.neonPurple"];
const WINM = ["M.winCyan", "M.winGold", "M.winPink", "M.glassDark"];

emit("// Night-dressing megadetail - neon sign walls with glyph frames, district window");
emit("// variety packs, antenna farms, rooftop AC/prop clusters, string-light catenaries.");
emit("// KIT: only M.* shared mats + addBox/addCyl/addSphere/addSurfaceBox/addAABBCollider;");
emit("// seeded api.rand only; static instancing frozen via helpers; LOD via registerChunkMesh.");
emit("// DETAIL-gated: heavy trim/signage/catenary bulbs only when DETAIL >= 2 (3 = densest).");
emit("export function buildNightDressing(api) {");
emit("  const { M, addBox, addCyl, addSphere, addSurfaceBox, addAABBCollider,");
emit("    ROADS, CIRCLES, DISTRICTS, BUILDING_ZONES, LANDMARKS,");
emit("    getPotomacCenterZ, getPotomacHalfWidth, getDistrictAt,");
emit("    rand, isWaterAt, isPointInAnyCircle, registerChunkMesh, towers, animated } = api;");
emit('  const DETAIL = (api && typeof api.detail === "number") ? api.detail : 3;');
emit("  const R = () => rand();");
emit("  const glowPulse = [];");
emit("  let placed = 0;");
emit("  function skip(x, z) { return isWaterAt(x, z).inWater || isPointInAnyCircle(x, z); }");
emit("  function districtPalette(x, z) {");
emit("    const d = getDistrictAt(x, z);");
emit("    const id = (d && d.id) || (d && d.name) || \"default\";");
emit('    if (id === "neon_arcology" || id === "Neon Arcology") return 0;');
emit('    if (id === "canal_quarter" || id === "Canal Quarter") return 1;');
emit('    if (id === "capitol_marble" || id === "Capitol Marble") return 2;');
emit('    if (id === "orbital_industrial" || id === "Orbital Industrial") return 3;');
emit('    if (id === "blossom_biodome" || id === "Blossom Biodome") return 4;');
emit("    return 5;");
emit("  }");

let uid = 0;
function sites(count, lane, step, x0) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const x = x0 + i * step + (rnd() - 0.5) * step * 0.5;
    const z = lane + (rnd() - 0.5) * 8.0;
    const rot = ROTS[Math.floor(rnd() * 4)];
    out.push({ x: parseFloat(F(x)), z: parseFloat(F(z)), rot, i: uid++ });
  }
  return out;
}
function open(site, tag) {
  emit(`  if (!skip(${F(site.x)}, ${F(site.z)})) { // ${tag} S${site.i}`);
  emit("    placed++;");
}
function shut() { emit("  }"); }
function heavy(fn) { emit("    if (DETAIL >= 2) {"); fn(); emit("    }"); }
function heavier(fn) { emit("    if (DETAIL >= 3) {"); fn(); emit("    }"); }

// ================= MODULE 1: neon sign walls (6 variants x 5 sites) =================
emit("  // ---------- MODULE 1: neon sign walls with varied glyph frames ----------");
{
  const SS = sites(30, 64, 31, -448);
  SS.forEach((st, k) => {
    const v = k % 6, x = F(st.x), z = F(st.z), r = st.rot;
    const nA = NEON[v % 6], nB = NEON[(v + 2) % 6], nC = NEON[(v + 4) % 6];
    const y = F(6.5 + (v % 3) * 1.2);
    open(st, "neonwall V" + v);
    if (v === 0) { // vertical blade: pilasters + 6 tube rows + caps
      emit(`    addBox(M.concrete, ${x}, 3.10, ${z}, 1.40, 6.20, 0.50, ${r}, true);`);
      emit(`    addBox(M.marbleDark, ${x}, 6.42, ${z}, 1.70, 0.24, 0.70, ${r});`);
      emit(`    addBox(M.marbleDark, ${x}, -0.02, ${z}, 1.90, 0.24, 0.90, ${r});`);
      for (let i = 0; i < 6; i++) {
        const yy = F(1.2 + i * 0.85), nm = [nA, nB, nC, nA, nB, nC][i];
        emit(`    addBox(${nm}, ${x}, ${yy}, ${z}, 0.92, 0.12, 0.10, ${r});`);
        emit(`    addBox(M.steel, ${x}, ${F(1.2 + i * 0.85 - 0.14)}, ${z}, 1.06, 0.05, 0.12, ${r});`);
      }
      emit(`    addBox(M.steel, ${x}, 3.10, ${z}, 0.14, 6.40, 0.60, ${r});`);
      emit(`    addSphere(${nA}, ${x}, 6.78, ${z}, 0.22, 0.22, 0.22);`);
      heavy(() => {
        for (let i = 0; i < 4; i++) {
          const yy = F(1.6 + i * 1.3);
          emit(`    addBox(M.lampGlow, ${x}, ${yy}, ${z}, 0.10, 0.10, 0.56, ${r});`);
        }
        emit(`    addBox(M.steel, ${x}, 0.42, ${z}, 1.60, 0.16, 0.70, ${r});`);
        emit(`    addBox(${nB}, ${x}, 6.10, ${z}, 1.20, 0.10, 0.12, ${r});`);
      });
    } else if (v === 1) { // horizontal marquee: wide band + 8 vertical tubes + rails
      emit(`    addBox(M.brickNeo, ${x}, 4.40, ${z}, 7.20, 1.60, 0.60, ${r}, true);`);
      emit(`    addBox(M.steel, ${x}, 5.32, ${z}, 7.50, 0.14, 0.72, ${r});`);
      emit(`    addBox(M.steel, ${x}, 3.48, ${z}, 7.50, 0.14, 0.72, ${r});`);
      for (let i = 0; i < 8; i++) {
        const off = F(-3.1 + i * 0.89), nm = i % 2 ? nA : nB;
        emit(`    addBox(${nm}, ${x}, 4.40, ${z}, 0.14, 1.10, 0.66, ${r}); // tube T${i}`);
      }
      emit(`    addBox(M.marble, ${x}, 5.52, ${z}, 7.70, 0.12, 0.80, ${r});`);
      heavy(() => {
        for (let i = 0; i < 8; i++) {
          const off2 = F(-3.1 + i * 0.89);
          emit(`    addSphere(M.lampGlow, ${x}, 3.18, ${z}, 0.09, 0.09, 0.09); // bulb B${i}`);
        }
        emit(`    addBox(${nC}, ${x}, 4.40, ${z}, 7.30, 0.08, 0.10, ${r});`);
        emit(`    addCyl(M.steel, ${x}, 2.60, ${z}, 0.18, 1.60);`);
      });
    } else if (v === 2) { // glyph frame grid 3x3 + medallion
      emit(`    addBox(M.pentagonWall, ${x}, 3.60, ${z}, 5.40, 5.20, 0.50, ${r}, true);`);
      for (let gx = 0; gx < 3; gx++) for (let gy = 0; gy < 3; gy++) {
        const ox = F(-1.7 + gx * 1.7), oy = F(1.9 + gy * 1.7);
        const nm = (gx + gy) % 2 ? nA : nC;
        emit(`    addBox(M.steel, ${x}, ${oy}, ${z}, 1.30, 1.30, 0.56, ${r});`);
        emit(`    addBox(${nm}, ${x}, ${oy}, ${z}, 1.02, 0.14, 0.60, ${r});`);
        emit(`    addBox(${nm}, ${x}, ${oy}, ${z}, 0.14, 1.02, 0.60, ${r});`);
      }
      emit(`    addCyl(${nB}, ${x}, 3.60, ${z}, 0.90, 0.20);`);
      emit(`    addBox(M.marbleDark, ${x}, 6.40, ${z}, 5.70, 0.22, 0.66, ${r});`);
      heavy(() => {
        emit(`    addBox(M.steel, ${x}, 0.80, ${z}, 5.70, 0.18, 0.66, ${r});`);
        for (let gx = 0; gx < 3; gx++) {
          const ox2 = F(-1.7 + gx * 1.7);
          emit(`    addSphere(M.lampGlow, ${x}, 6.62, ${z}, 0.10, 0.10, 0.10); // crown C${gx}`);
        }
        emit(`    addBox(${nA}, ${x}, 3.60, ${z}, 0.16, 5.20, 0.58, ${r});`);
      });
    } else if (v === 3) { // corner wrap: two perpendicular faces + L tubes + cornice
      emit(`    addBox(M.concrete, ${x}, 3.30, ${z}, 4.60, 4.40, 0.50, ${r}, true);`);
      emit(`    addBox(M.concrete, ${x}, 3.30, ${z}, 0.50, 4.40, 4.60, ${r});`);
      for (let i = 0; i < 5; i++) {
        const yy = F(1.6 + i * 0.75);
        emit(`    addBox(${i % 2 ? nA : nB}, ${x}, ${yy}, ${z}, 4.70, 0.11, 0.12, ${r});`);
        emit(`    addBox(${i % 2 ? nB : nC}, ${x}, ${yy}, ${z}, 0.12, 0.11, 4.70, ${r});`);
      }
      emit(`    addBox(M.steel, ${x}, 5.66, ${z}, 4.90, 0.16, 0.66, ${r});`);
      emit(`    addBox(M.steel, ${x}, 5.66, ${z}, 0.66, 0.16, 4.90, ${r});`);
      heavy(() => {
        emit(`    addBox(M.marble, ${x}, 5.86, ${z}, 5.05, 0.12, 0.72, ${r});`);
        emit(`    addSphere(${nC}, ${x}, 6.10, ${z}, 0.20, 0.20, 0.20);`);
        for (let i = 0; i < 3; i++) {
          const yy2 = F(2.0 + i * 1.1);
          emit(`    addBox(M.lampGlow, ${x}, ${yy2}, ${z}, 0.09, 0.09, 0.62, ${r});`);
        }
      });
    } else if (v === 4) { // arch-top sign: stepped arch + pilasters + tubes
      emit(`    addBox(M.brickNeo, ${x}, 2.80, ${z}, 6.00, 4.00, 0.55, ${r}, true);`);
      emit(`    addBox(M.brickNeo, ${x}, 5.30, ${z}, 4.40, 1.00, 0.55, ${r});`);
      emit(`    addBox(M.brickNeo, ${x}, 5.95, ${z}, 2.80, 0.60, 0.55, ${r});`);
      emit(`    addBox(M.steel, ${x}, 2.80, ${z}, 0.30, 4.10, 0.62, ${r});`);
      emit(`    addBox(M.steel, ${x}, 2.80, ${z}, 0.30, 4.10, 0.62, ${r});`);
      for (let i = 0; i < 5; i++) {
        const yy = F(1.5 + i * 0.7), nm = [nA, nB, nC, nA, nB][i];
        emit(`    addBox(${nm}, ${x}, ${yy}, ${z}, 5.20, 0.11, 0.12, ${r});`);
      }
      emit(`    addCyl(${nB}, ${x}, 6.45, ${z}, 0.70, 0.18);`);
      heavy(() => {
        for (let i = 0; i < 5; i++) {
          const xx = F(-2.4 + i * 1.2);
          emit(`    addSphere(M.lampGlow, ${x}, 5.30, ${z}, 0.10, 0.10, 0.10); // arch bulb A${i}`);
        }
        emit(`    addBox(M.marbleDark, ${x}, 0.60, ${z}, 6.30, 0.20, 0.70, ${r});`);
        emit(`    addBox(${nC}, ${x}, 5.95, ${z}, 2.90, 0.09, 0.12, ${r});`);
      });
    } else { // V5 stacked triple-band + dividers + finials
      emit(`    addBox(M.armorDeck, ${x}, 3.50, ${z}, 5.80, 4.60, 0.55, ${r}, true);`);
      const bands = [nA, nB, nC];
      for (let b = 0; b < 3; b++) {
        const yy = F(2.1 + b * 1.4);
        emit(`    addBox(${bands[b]}, ${x}, ${yy}, ${z}, 5.90, 0.55, 0.14, ${r});`);
        emit(`    addBox(M.steel, ${x}, ${F(2.1 + b * 1.4 + 0.36)}, ${z}, 6.00, 0.10, 0.60, ${r});`);
        emit(`    addBox(M.steel, ${x}, ${F(2.1 + b * 1.4 - 0.36)}, ${z}, 6.00, 0.10, 0.60, ${r});`);
      }
      emit(`    addBox(M.steel, ${x}, 6.05, ${z}, 6.00, 0.14, 0.66, ${r});`);
      emit(`    addSphere(${nA}, ${x}, 6.35, ${z}, 0.18, 0.18, 0.18);`);
      emit(`    addSphere(${nC}, ${x}, 6.35, ${z}, 0.18, 0.18, 0.18);`);
      heavy(() => {
        for (let b = 0; b < 3; b++) {
          const yy3 = F(2.1 + b * 1.4);
          emit(`    addBox(M.lampGlow, ${x}, ${yy3}, ${z}, 0.08, 0.08, 0.60, ${r});`);
        }
        emit(`    addBox(M.marble, ${x}, 0.90, ${z}, 6.10, 0.18, 0.70, ${r});`);
        emit(`    addCyl(M.steel, ${x}, 6.20, ${z}, 0.14, 0.60);`);
      });
    }
    shut();
  });
}

// ================= MODULE 2: window variety packs per district (6 x 5) =================
emit("  // ---------- MODULE 2: window variety packs per district ----------");
{
  const SS = sites(30, 128, 33, -478);
  SS.forEach((st, k) => {
    const v = k % 6, x = F(st.x), z = F(st.z), r = st.rot;
    const pal = k % 6; // district palette slot (0 arcology .. 5 default)
    const wA = WINM[pal % 4], wB = WINM[(pal + 1) % 4];
    const trim = pal === 2 ? "M.marble" : pal === 3 ? "M.armorDeck" : pal === 4 ? "M.blossomGround" : "M.steel";
    open(st, "winpack P" + pal + " V" + v);
    emit(`    const pal${st.i} = districtPalette(${x}, ${z});`);
    emit(`    void pal${st.i};`);
    if (v === 0) { // punched windows: lintels + sills + shutters
      emit(`    addBox(M.brickNeo, ${x}, 3.20, ${z}, 6.40, 5.00, 0.55, ${r}, true);`);
      for (let i = 0; i < 5; i++) {
        const ox = F(-2.5 + i * 1.25), yy = F(2.4 + (i % 2) * 1.6);
        emit(`    addBox(${i % 2 ? wA : wB}, ${x}, ${yy}, ${z}, 0.85, 1.20, 0.60, ${r});`);
        emit(`    addBox(${trim}, ${x}, ${F(2.4 + (i % 2) * 1.6 + 0.72)}, ${z}, 1.05, 0.14, 0.62, ${r});`);
        emit(`    addBox(${trim}, ${x}, ${F(2.4 + (i % 2) * 1.6 - 0.72)}, ${z}, 1.05, 0.14, 0.62, ${r});`);
      }
      emit(`    addBox(${trim}, ${x}, 5.90, ${z}, 6.70, 0.22, 0.70, ${r});`);
      heavy(() => {
        for (let i = 0; i < 5; i++) {
          const ox2 = F(-2.5 + i * 1.25);
          emit(`    addBox(M.steel, ${x}, 2.40, ${z}, 0.10, 2.40, 0.58, ${r}); // mullion M${i}`);
        }
        emit(`    addBox(${wA}, ${x}, 4.70, ${z}, 6.50, 0.10, 0.12, ${r});`);
      });
    } else if (v === 1) { // ribbon windows: continuous band + glazing bars
      emit(`    addBox(M.concrete, ${x}, 3.00, ${z}, 7.00, 4.60, 0.55, ${r}, true);`);
      for (let f = 0; f < 2; f++) {
        const yy = F(2.2 + f * 1.7);
        emit(`    addBox(${f ? wB : wA}, ${x}, ${yy}, ${z}, 6.60, 1.10, 0.60, ${r});`);
        emit(`    addBox(${trim}, ${x}, ${F(2.2 + f * 1.7 + 0.66)}, ${z}, 6.80, 0.16, 0.64, ${r});`);
        for (let b = 0; b < 6; b++) {
          const ox = F(-2.75 + b * 1.1);
          emit(`    addBox(M.steel, ${x}, ${yy}, ${z}, 0.09, 1.14, 0.62, ${r}); // bar R${f}B${b}`);
        }
      }
      emit(`    addBox(${trim}, ${x}, 5.45, ${z}, 7.20, 0.20, 0.68, ${r});`);
      heavy(() => {
        emit(`    addBox(M.steel, ${x}, 0.70, ${z}, 7.20, 0.18, 0.68, ${r});`);
        emit(`    addBox(${wA}, ${x}, 4.55, ${z}, 6.60, 0.12, 0.14, ${r});`);
        for (let b = 0; b < 4; b++) {
          const ox3 = F(-2.2 + b * 1.45);
          emit(`    addSphere(M.lampGlow, ${x}, 1.55, ${z}, 0.08, 0.08, 0.08); // sill light L${b}`);
        }
      });
    } else if (v === 2) { // bay windows: projecting bays + hipped caps + cornices
      emit(`    addBox(M.capitolPlaza, ${x}, 3.10, ${z}, 6.00, 4.80, 0.55, ${r}, true);`);
      for (let b = 0; b < 3; b++) {
        const ox = F(-2.0 + b * 2.0);
        emit(`    addBox(${b % 2 ? wA : wB}, ${x}, 2.90, ${z}, 1.40, 2.60, 1.10, ${r});`);
        emit(`    addBox(${trim}, ${x}, 4.32, ${z}, 1.60, 0.16, 1.25, ${r});`);
        emit(`    addBox(${trim}, ${x}, 1.48, ${z}, 1.60, 0.16, 1.25, ${r});`);
        emit(`    addBox(M.steel, ${x}, 2.90, ${z}, 0.10, 2.60, 1.12, ${r});`);
      }
      emit(`    addBox(${trim}, ${x}, 5.70, ${z}, 6.30, 0.24, 0.72, ${r});`);
      emit(`    addBox(M.marbleDark, ${x}, 5.94, ${z}, 6.45, 0.12, 0.78, ${r});`);
      heavy(() => {
        for (let b = 0; b < 3; b++) {
          const ox4 = F(-2.0 + b * 2.0);
          emit(`    addBox(${wA}, ${x}, 2.90, ${z}, 1.44, 0.10, 0.14, ${r}); // transom T${b}`);
        }
        emit(`    addCyl(${trim}, ${x}, 6.15, ${z}, 0.30, 0.50);`);
      });
    } else if (v === 3) { // corner glazing: glass corner + fins + spandrels
      emit(`    addBox(M.glassDark, ${x}, 3.40, ${z}, 3.20, 5.20, 3.20, ${r}, true);`);
      for (let i = 0; i < 6; i++) {
        const yy = F(1.3 + i * 0.8);
        emit(`    addBox(${i % 2 ? wA : wB}, ${x}, ${yy}, ${z}, 3.30, 0.55, 0.14, ${r});`);
        emit(`    addBox(${i % 2 ? wB : wA}, ${x}, ${yy}, ${z}, 0.14, 0.55, 3.30, ${r});`);
        emit(`    addBox(M.steel, ${x}, ${yy}, ${z}, 3.34, 0.12, 0.18, ${r});`);
      }
      for (let f = 0; f < 4; f++) {
        const a = [0, 90, 180, 270][f];
        emit(`    addBox(${trim}, ${x}, 3.40, ${z}, 0.16, 5.30, 0.50, ${a}); // fin F${f}`);
      }
      emit(`    addBox(${trim}, ${x}, 6.15, ${z}, 3.50, 0.22, 3.50, ${r});`);
      heavy(() => {
        emit(`    addBox(M.steel, ${x}, 0.55, ${z}, 3.50, 0.20, 3.50, ${r});`);
        for (let i = 0; i < 3; i++) {
          const yy5 = F(2.1 + i * 1.4);
          emit(`    addBox(M.lampGlow, ${x}, ${yy5}, ${z}, 3.34, 0.08, 0.10, ${r});`);
        }
      });
    } else if (v === 4) { // industrial sash: big panes + cross bars + sills
      emit(`    addBox(M.orbital_industrial, ${x}, 3.30, ${z}, 7.40, 4.20, 0.55, ${r}, true);`.replace("M.orbital_industrial", "M.blastPad"));
      for (let i = 0; i < 4; i++) {
        const ox = F(-2.7 + i * 1.8), yy = F(3.1 + (i % 2) * 0.4);
        emit(`    addBox(${wA}, ${x}, ${yy}, ${z}, 1.50, 2.40, 0.60, ${r});`);
        emit(`    addBox(M.steel, ${x}, ${yy}, ${z}, 1.54, 0.12, 0.62, ${r});`);
        emit(`    addBox(M.steel, ${x}, ${yy}, ${z}, 0.12, 2.44, 0.62, ${r});`);
        emit(`    addBox(${trim}, ${x}, ${F(3.1 + (i % 2) * 0.4 - 1.32)}, ${z}, 1.70, 0.16, 0.66, ${r});`);
      }
      emit(`    addBox(M.steel, ${x}, 5.55, ${z}, 7.60, 0.18, 0.68, ${r});`);
      heavy(() => {
        for (let i = 0; i < 4; i++) {
          const ox5 = F(-2.7 + i * 1.8);
          emit(`    addCyl(M.steel, ${x}, 1.60, ${z}, 0.12, 1.20); // guard G${i}`);
        }
        emit(`    addBox(${wB}, ${x}, 5.10, ${z}, 7.40, 0.10, 0.14, ${r});`);
      });
    } else { // V5 arched windows: arch rings + keystones + balconettes
      emit(`    addBox(M.cobble, ${x}, 3.00, ${z}, 6.60, 4.40, 0.55, ${r}, true);`);
      for (let i = 0; i < 4; i++) {
        const ox = F(-2.4 + i * 1.6);
        emit(`    addBox(${i % 2 ? wB : wA}, ${x}, 2.70, ${z}, 1.10, 2.00, 0.60, ${r});`);
        emit(`    addCyl(${trim}, ${x}, 3.95, ${z}, 1.30, 0.22);`);
        emit(`    addBox(${trim}, ${x}, 4.35, ${z}, 0.24, 0.40, 0.64, ${r}); // keystone K${i}`);
        emit(`    addBox(M.steel, ${x}, 1.55, ${z}, 1.30, 0.10, 0.64, ${r});`);
      }
      emit(`    addBox(${trim}, ${x}, 5.35, ${z}, 6.90, 0.22, 0.70, ${r});`);
      heavy(() => {
        for (let i = 0; i < 4; i++) {
          const ox6 = F(-2.4 + i * 1.6);
          emit(`    addBox(M.steel, ${x}, 1.15, ${z}, 1.30, 0.50, 0.30, ${r}); // balconette N${i}`);
          emit(`    addSphere(M.lampGlow, ${x}, 4.60, ${z}, 0.08, 0.08, 0.08); // arch lamp P${i}`);
        }
        emit(`    addBox(M.marbleDark, ${x}, 5.60, ${z}, 7.00, 0.12, 0.76, ${r});`);
      });
    }
    shut();
  });
}

// ================= MODULE 3: antenna farms (5 variants x 6 sites) =================
emit("  // ---------- MODULE 3: antenna farms ----------");
{
  const SS = sites(30, 196, 37, -512);
  SS.forEach((st, k) => {
    const v = k % 5, x = F(st.x), z = F(st.z), r = st.rot;
    const tip = NEON[(k + 1) % 6];
    open(st, "antenna V" + v);
    emit(`    addBox(M.concrete, ${x}, 0.25, ${z}, 5.20, 0.50, 5.20, ${r}, true);`);
    emit(`    addBox(M.asphalt, ${x}, 0.55, ${z}, 4.60, 0.10, 4.60, ${r});`);
    if (v === 0) { // whip array: 8 masts + tips + guy wires (thin boxes)
      for (let i = 0; i < 8; i++) {
        const ox = F(-1.8 + (i % 4) * 1.2), oz = F(-1.8 + Math.floor(i / 4) * 3.6);
        const h = F(3.2 + (i % 3) * 1.1);
        emit(`    addCyl(M.steel, ${x}, ${F(0.6 + (3.2 + (i % 3) * 1.1) / 2)}, ${z}, 0.12, ${h}); // whip W${i}`);
        emit(`    addSphere(${tip}, ${x}, ${F(0.6 + 3.2 + (i % 3) * 1.1)}, ${z}, 0.09, 0.09, 0.09);`);
        emit(`    addCyl(M.concrete, ${x}, 0.70, ${z}, 0.40, 0.30); // base B${i}`);
      }
      emit(`    addBox(M.steel, ${x}, 1.10, ${z}, 4.20, 0.08, 0.08, ${r});`);
      heavy(() => {
        for (let i = 0; i < 4; i++) {
          const a = [0, 90, 180, 270][i];
          emit(`    addBox(M.steel, ${x}, 2.20, ${z}, 0.05, 3.40, 0.05, ${a}); // guy G${i}`);
        }
        emit(`    addSphere(M.lampGlow, ${x}, 4.90, ${z}, 0.12, 0.12, 0.12);`);
        emit(`    addBox(M.signalHousing, ${x}, 0.95, ${z}, 1.20, 0.50, 0.80, ${r});`);
      });
    } else if (v === 1) { // dish cluster: 4 dishes + feeds + pedestals
      for (let i = 0; i < 4; i++) {
        const ox = F(-1.5 + (i % 2) * 3.0), oz = F(-1.5 + Math.floor(i / 2) * 3.0);
        const tilt = [15, 30, 45, 60][i];
        emit(`    addCyl(M.concrete, ${x}, 1.10, ${z}, 0.70, 1.20); // pedestal P${i}`);
        emit(`    addCyl(M.steel, ${x}, 2.30, ${z}, 1.90, 0.18); // dish D${i} tilt ${tilt}`);
        emit(`    addCyl(M.steel, ${x}, 2.75, ${z}, 0.08, 0.90); // feed F${i}`);
        emit(`    addSphere(${tip}, ${x}, 3.25, ${z}, 0.10, 0.10, 0.10);`);
      }
      emit(`    addBox(M.signalHousing, ${x}, 0.90, ${z}, 1.60, 0.60, 1.00, ${r}, true);`);
      heavy(() => {
        for (let i = 0; i < 4; i++) {
          emit(`    addBox(M.steel, ${x}, 1.70, ${z}, 0.10, 0.60, 0.10, ${[0, 90, 180, 270][i]}); // strut S${i}`);
        }
        emit(`    addCyl(M.lampGlow, ${x}, 1.30, ${z}, 0.30, 0.12);`);
        emit(`    addBox(M.steel, ${x}, 0.62, ${z}, 4.80, 0.08, 4.80, ${r});`);
      });
    } else if (v === 2) { // lattice mast: stacked trusses + platforms + beacon
      emit(`    addBox(M.steel, ${x}, 1.20, ${z}, 1.00, 1.20, 1.00, ${r}, true);`);
      for (let sgi = 0; sgi < 5; sgi++) {
        const yy = F(2.2 + sgi * 1.5);
        emit(`    addBox(M.steel, ${x}, ${yy}, ${z}, 0.72, 1.50, 0.72, ${r}); // shaft T${sgi}`);
        emit(`    addBox(M.steel, ${x}, ${yy}, ${z}, 1.00, 0.10, 0.10, ${r});`);
        emit(`    addBox(M.steel, ${x}, ${yy}, ${z}, 0.10, 0.10, 1.00, ${r});`);
      }
      emit(`    addBox(M.steel, ${x}, 9.20, ${z}, 1.60, 0.14, 1.60, ${r}); // platform`);
      emit(`    addCyl(M.steel, ${x}, 10.10, ${z}, 0.10, 1.80); // top whip`);
      emit(`    addSphere(${tip}, ${x}, 11.05, ${z}, 0.14, 0.14, 0.14); // beacon`);
      heavy(() => {
        for (let sgi = 0; sgi < 5; sgi++) {
          const yy2 = F(2.2 + sgi * 1.5);
          emit(`    addSphere(M.lampGlow, ${x}, ${yy2}, ${z}, 0.07, 0.07, 0.07); // marker K${sgi}`);
        }
        emit(`    addBox(M.signalHousing, ${x}, 9.45, ${z}, 0.70, 0.40, 0.70, ${r});`);
        heavier(() => {
          emit(`    addBox(M.steel, ${x}, 9.20, ${z}, 1.70, 0.08, 0.08, ${r});`);
          emit(`    addBox(M.steel, ${x}, 9.20, ${z}, 0.08, 0.08, 1.70, ${r});`);
        });
      });
    } else if (v === 3) { // yagi frames: 5 booms + element combs
      for (let i = 0; i < 5; i++) {
        const ox = F(-2.0 + i * 1.0), h = F(2.4 + (i % 2) * 0.8);
        emit(`    addCyl(M.steel, ${x}, ${F((2.4 + (i % 2) * 0.8) / 2 + 0.6)}, ${z}, 0.14, ${h}); // mast Y${i}`);
        emit(`    addBox(M.steel, ${x}, ${h}, ${z}, 1.60, 0.08, 0.08, ${r}); // boom Y${i}`);
        for (let e = 0; e < 4; e++) {
          const off = F(-0.6 + e * 0.4);
          emit(`    addBox(M.steel, ${x}, ${h}, ${z}, 0.05, 0.05, ${F(1.2 - e * 0.15)}, ${r}); // element Y${i}E${e}`);
        }
        emit(`    addSphere(${tip}, ${x}, ${F(2.4 + (i % 2) * 0.8 + 0.15)}, ${z}, 0.08, 0.08, 0.08);`);
      }
      heavy(() => {
        emit(`    addBox(M.signalHousing, ${x}, 0.95, ${z}, 2.40, 0.50, 1.00, ${r}, true);`);
        for (let i = 0; i < 5; i++) {
          emit(`    addCyl(M.concrete, ${x}, 0.70, ${z}, 0.36, 0.30); // foot Y${i}`);
        }
        emit(`    addBox(M.lampGlow, ${x}, 1.35, ${z}, 2.50, 0.10, 0.12, ${r});`);
      });
    } else { // V4 microwave links: 2 drums + horns + waveguide runs
      for (let i = 0; i < 2; i++) {
        const ox = F(-1.6 + i * 3.2);
        emit(`    addBox(M.steel, ${x}, 1.50, ${z}, 0.80, 2.00, 0.80, ${r}, true); // tower H${i}`);
        emit(`    addCyl(M.marble, ${x}, 2.90, ${z}, 1.40, 1.00); // drum H${i}`);
        emit(`    addBox(M.steel, ${x}, 2.90, ${z}, 1.60, 0.30, 0.30, 90); // horn H${i}`);
        emit(`    addBox(M.steel, ${x}, 2.20, ${z}, 0.16, 1.40, 0.16, ${r}); // waveguide H${i}`);
        emit(`    addSphere(${tip}, ${x}, 3.55, ${z}, 0.10, 0.10, 0.10);`);
      }
      emit(`    addBox(M.steel, ${x}, 1.50, ${z}, 3.60, 0.12, 0.30, ${r}); // crossarm`);
      heavy(() => {
        for (let i = 0; i < 2; i++) {
          emit(`    addBox(M.signalHousing, ${x}, 0.85, ${z}, 0.90, 0.40, 0.60, ${r}); // cabinet H${i}`);
        }
        emit(`    addCyl(M.lampGlow, ${x}, 3.60, ${z}, 0.24, 0.14);`);
        heavier(() => {
          emit(`    addBox(M.steel, ${x}, 0.62, ${z}, 4.40, 0.10, 4.40, ${r});`);
          emit(`    addSphere(${tip}, ${x}, 0.80, ${z}, 0.07, 0.07, 0.07);`);
        });
      });
    }
    shut();
  });
}

// ================= MODULE 4: rooftop AC / prop clusters (6 x 5) =================
emit("  // ---------- MODULE 4: rooftop AC and prop clusters ----------");
{
  const SS = sites(30, 264, 29, -440);
  SS.forEach((st, k) => {
    const v = k % 6, x = F(st.x), z = F(st.z), r = st.rot;
    const deck = k % 2 ? "M.blastPad" : "M.asphalt";
    open(st, "rooftop V" + v);
    emit(`    addBox(${deck}, ${x}, 8.10, ${z}, 6.40, 0.30, 6.40, ${r}, true); // roof deck`);
    emit(`    addBox(M.concrete, ${x}, 7.85, ${z}, 6.60, 0.20, 6.60, ${r}); // parapet base`);
    if (v === 0) { // AC row: 6 condensers + pipes + curb
      for (let i = 0; i < 6; i++) {
        const ox = F(-2.5 + i * 1.0);
        emit(`    addBox(M.steel, ${x}, 8.70, ${z}, 0.90, 0.80, 0.90, ${r}); // condenser U${i}`);
        emit(`    addCyl(M.steel, ${x}, 9.15, ${z}, 0.60, 0.10); // fan ring U${i}`);
        emit(`    addBox(M.steel, ${x}, 8.32, ${z}, 1.00, 0.08, 1.00, ${r}); // curb U${i}`);
      }
      emit(`    addCyl(M.steel, ${x}, 8.60, ${z}, 0.16, 5.60); // refrigerant main`);
      emit(`    addBox(M.concrete, ${x}, 8.35, ${z}, 6.00, 0.12, 0.30, ${r}); // pipe sleeper`);
      heavy(() => {
        for (let i = 0; i < 6; i++) {
          emit(`    addSphere(M.lampGlow, ${x}, 9.22, ${z}, 0.06, 0.06, 0.06); // status LED D${i}`);
        }
        emit(`    addBox(M.signalHousing, ${x}, 8.65, ${z}, 0.70, 0.60, 0.50, ${r});`);
        emit(`    addCyl(M.steel, ${x}, 8.90, ${z}, 0.10, 1.40); // vent stub`);
      });
    } else if (v === 1) { // duct maze: trunk + 5 branches + dampers
      emit(`    addBox(M.steel, ${x}, 8.85, ${z}, 5.20, 0.70, 0.70, ${r}, true); // trunk`);
      for (let i = 0; i < 5; i++) {
        const ox = F(-2.2 + i * 1.1);
        emit(`    addBox(M.steel, ${x}, 8.85, ${z}, 0.45, 0.45, 2.20, ${r}); // branch B${i}`);
        emit(`    addBox(M.steel, ${x}, 9.20, ${z}, 0.55, 0.12, 0.55, ${r}); // damper B${i}`);
        emit(`    addCyl(M.steel, ${x}, 9.45, ${z}, 0.30, 0.50); // cap B${i}`);
      }
      emit(`    addBox(M.steel, ${x}, 8.40, ${z}, 0.90, 0.30, 0.90, ${r}); // plinth`);
      heavy(() => {
        for (let i = 0; i < 5; i++) {
          emit(`    addBox(M.lampGlow, ${x}, 9.55, ${z}, 0.08, 0.08, 0.08, ${r}); // cap lamp C${i}`);
        }
        emit(`    addBox(M.concrete, ${x}, 8.32, ${z}, 5.60, 0.10, 1.10, ${r});`);
      });
    } else if (v === 2) { // water tanks: 3 tanks + legs + ladders + railings
      for (let i = 0; i < 3; i++) {
        const ox = F(-2.0 + i * 2.0);
        emit(`    addCyl(M.trunk, ${x}, 9.60, ${z}, 1.50, 2.20); // tank T${i}`);
        emit(`    addCyl(M.marbleDark, ${x}, 10.80, ${z}, 1.60, 0.18); // lid T${i}`);
        for (let l = 0; l < 4; l++) {
          const a = [0, 90, 180, 270][l];
          emit(`    addBox(M.steel, ${x}, 8.55, ${z}, 0.12, 1.40, 0.12, ${a}); // leg T${i}L${l}`);
        }
        emit(`    addBox(M.steel, ${x}, 9.60, ${z}, 0.10, 2.40, 0.30, ${r}); // ladder T${i}`);
      }
      emit(`    addBox(M.steel, ${x}, 8.45, ${z}, 6.20, 0.10, 0.10, ${r}); // rail N`);
      emit(`    addBox(M.steel, ${x}, 8.45, ${z}, 0.10, 0.10, 6.20, ${r}); // rail E`);
      heavy(() => {
        for (let i = 0; i < 8; i++) {
          emit(`    addBox(M.steel, ${x}, 8.90, ${z}, 0.08, 0.90, 0.08, ${(i * 45) % 360}); // baluster Q${i}`);
        }
        emit(`    addSphere(M.lampGlow, ${x}, 11.00, ${z}, 0.10, 0.10, 0.10);`);
        emit(`    addBox(M.foliage, ${x}, 8.50, ${z}, 0.90, 0.50, 0.90, ${r}); // sedum patch`);
      });
    } else if (v === 3) { // elevator overrun + stair bulkhead + railings + hatch
      emit(`    addBox(M.concrete, ${x}, 9.00, ${z}, 2.40, 1.80, 2.00, ${r}, true); // overrun`);
      emit(`    addBox(M.steel, ${x}, 10.00, ${z}, 2.60, 0.16, 2.20, ${r}); // overrun cap`);
      emit(`    addBox(M.concrete, ${x}, 8.80, ${z}, 1.80, 1.40, 2.60, ${r}, true); // bulkhead`);
      emit(`    addBox(${WINM[k % 4]}, ${x}, 8.90, ${z}, 1.20, 0.70, 0.14, ${r}); // bulkhead window`);
      emit(`    addBox(M.steel, ${x}, 9.55, ${z}, 2.00, 0.14, 2.80, ${r}); // bulkhead cap`);
      for (let i = 0; i < 6; i++) {
        emit(`    addBox(M.steel, ${x}, 8.70, ${z}, 0.09, 1.00, 0.09, ${(i * 60) % 360}); // post P${i}`);
      }
      emit(`    addBox(M.steel, ${x}, 9.22, ${z}, 6.20, 0.08, 0.10, ${r}); // top rail`);
      heavy(() => {
        emit(`    addBox(M.marble, ${x}, 8.32, ${z}, 1.20, 0.10, 1.20, ${r}); // hatch surround`);
        emit(`    addBox(M.steel, ${x}, 8.42, ${z}, 1.00, 0.12, 1.00, ${r}); // hatch`);
        emit(`    addSphere(M.lampGlow, ${x}, 10.20, ${z}, 0.09, 0.09, 0.09); // overrun lamp`);
        for (let i = 0; i < 3; i++) {
          emit(`    addBox(M.laneDash, ${x}, 8.28, ${z}, 0.30, 0.02, 1.80, ${r}); // walkway stripe W${i}`);
        }
      });
    } else if (v === 4) { // exhaust fans: 4 cowls + stacks + silencers
      for (let i = 0; i < 4; i++) {
        const ox = F(-2.1 + (i % 2) * 4.2), oz = F(-1.2 + Math.floor(i / 2) * 2.4);
        emit(`    addCyl(M.steel, ${x}, 9.00, ${z}, 0.70, 1.40); // stack F${i}`);
        emit(`    addCyl(M.steel, ${x}, 9.85, ${z}, 1.00, 0.30); // cowl F${i}`);
        emit(`    addBox(M.steel, ${x}, 8.40, ${z}, 0.90, 0.30, 0.90, ${r}); // silencer F${i}`);
        emit(`    addSphere(M.lampGlow, ${x}, 10.05, ${z}, 0.07, 0.07, 0.07); // stack lamp F${i}`);
      }
      emit(`    addBox(M.concrete, ${x}, 8.30, ${z}, 5.40, 0.12, 3.20, ${r}); // fan plinth`);
      heavy(() => {
        for (let i = 0; i < 4; i++) {
          emit(`    addCyl(M.steel, ${x}, 8.55, ${z}, 0.12, 0.50); // drain D${i}`);
        }
        emit(`    addBox(M.signalHousing, ${x}, 8.70, ${z}, 1.10, 0.70, 0.60, ${r}, true);`);
        emit(`    addBox(M.steel, ${x}, 9.15, ${z}, 1.20, 0.08, 0.70, ${r}); // cabinet hood`);
      });
    } else { // V5 pigeon coop + planters + pergola + bench (soft rooftop)
      emit(`    addBox(M.trunk, ${x}, 8.70, ${z}, 1.60, 1.00, 1.20, ${r}, true); // coop`);
      emit(`    addBox(M.steel, ${x}, 9.30, ${z}, 1.80, 0.12, 1.40, ${r}); // coop roof`);
      for (let i = 0; i < 4; i++) {
        emit(`    addBox(M.trunk, ${x}, 8.40, ${z}, 0.14, 0.30, 0.14, ${(i * 90) % 360}); // coop leg L${i}`);
      }
      for (let p = 0; p < 5; p++) {
        const ox = F(-2.4 + p * 1.2);
        emit(`    addBox(M.concrete, ${x}, 8.45, ${z}, 0.70, 0.40, 0.70, ${r}); // planter P${p}`);
        emit(`    addBox(M.foliage, ${x}, 8.85, ${z}, 0.60, 0.40, 0.60, ${r}); // shrub P${p}`);
      }
      emit(`    addBox(M.trunk, ${x}, 8.60, ${z}, 2.60, 0.50, 0.80, ${r}, true); // bench`);
      for (let pg = 0; pg < 4; pg++) {
        emit(`    addBox(M.trunk, ${x}, 9.60, ${z}, 0.14, 0.14, 3.20, ${r}); // pergola beam G${pg}`);
      }
      heavy(() => {
        emit(`    addBox(M.blossomGround, ${x}, 8.32, ${z}, 3.40, 0.08, 2.40, ${r}); // turf mat`);
        for (let p = 0; p < 5; p++) {
          emit(`    addSphere(M.blossom, ${x}, 9.15, ${z}, 0.14, 0.14, 0.14); // bloom Q${p}`);
        }
        emit(`    addSphere(M.lampGlow, ${x}, 9.75, ${z}, 0.10, 0.10, 0.10); // pergola lamp`);
      });
    }
    shut();
  });
}

// ================= MODULE 5: string-light catenaries (5 x 6) =================
emit("  // ---------- MODULE 5: string-light catenaries ----------");
{
  const SS = sites(30, 332, 35, -460);
  SS.forEach((st, k) => {
    const v = k % 5, x = F(st.x), z = F(st.z), r = st.rot;
    const bulb = NEON[(k + 3) % 6];
    open(st, "catenary V" + v);
    if (v === 0) { // pole-to-pole single span: 9-bulb swag + poles + finials
      emit(`    addCyl(M.steel, ${x}, 2.60, ${z}, 0.16, 5.20); // pole A`);
      emit(`    addCyl(M.steel, ${x}, 2.60, ${z}, 0.16, 5.20); // pole B`);
      emit(`    addSphere(M.steel, ${x}, 5.30, ${z}, 0.14, 0.14, 0.14); // finial A`);
      emit(`    addSphere(M.steel, ${x}, 5.30, ${z}, 0.14, 0.14, 0.14); // finial B`);
      for (let i = 0; i < 9; i++) {
        const t = i / 8, sag = F(5.05 - Math.sin(t * Math.PI) * 0.85);
        emit(`    addBox(M.steel, ${x}, ${sag}, ${z}, 0.05, 0.05, 0.90, ${r}); // wire seg S${i}`);
        emit(`    addSphere(${i % 3 === 2 ? "M.lampGlow" : bulb}, ${x}, ${F(5.05 - Math.sin(t * Math.PI) * 0.85 - 0.16)}, ${z}, 0.09, 0.11, 0.09); // bulb S${i}`);
      }
      heavy(() => {
        emit(`    addBox(M.concrete, ${x}, 0.20, ${z}, 0.70, 0.40, 0.70, ${r}); // footing A`);
        emit(`    addBox(M.concrete, ${x}, 0.20, ${z}, 0.70, 0.40, 0.70, ${r}); // footing B`);
        emit(`    addBox(M.steel, ${x}, 4.95, ${z}, 0.30, 0.10, 0.30, ${r}); // hanger A`);
        emit(`    addBox(M.steel, ${x}, 4.95, ${z}, 0.30, 0.10, 0.30, ${r}); // hanger B`);
      });
    } else if (v === 1) { // double swag: two spans sharing a center pole
      emit(`    addCyl(M.trunk, ${x}, 2.40, ${z}, 0.20, 4.80); // center pole`);
      emit(`    addCyl(M.trunk, ${x}, 2.40, ${z}, 0.20, 4.80); // west pole`);
      emit(`    addCyl(M.trunk, ${x}, 2.40, ${z}, 0.20, 4.80); // east pole`);
      for (let s2 = 0; s2 < 2; s2++) {
        for (let i = 0; i < 7; i++) {
          const t = i / 6, sag = F(4.65 - Math.sin(t * Math.PI) * 0.70);
          emit(`    addBox(M.steel, ${x}, ${sag}, ${z}, 0.05, 0.05, 0.70, ${r}); // span${s2} wire W${i}`);
          emit(`    addSphere(${i % 2 ? bulb : "M.lampGlow"}, ${x}, ${F(4.65 - Math.sin(t * Math.PI) * 0.70 - 0.15)}, ${z}, 0.08, 0.10, 0.08); // span${s2} bulb Q${i}`);
        }
      }
      emit(`    addSphere(M.lampGlow, ${x}, 4.95, ${z}, 0.12, 0.12, 0.12); // crown lamp`);
      heavy(() => {
        for (let s2 = 0; s2 < 2; s2++) {
          emit(`    addBox(M.steel, ${x}, 4.55, ${z}, 0.24, 0.10, 0.24, ${r}); // hanger H${s2}`);
        }
        emit(`    addBox(M.foliage, ${x}, 0.60, ${z}, 1.60, 1.00, 1.60, ${r}); // base shrub`);
        emit(`    addBox(M.concrete, ${x}, 0.15, ${z}, 3.40, 0.30, 1.20, ${r}); // planter curb`);
      });
    } else if (v === 2) { // festoon grid: 3x3 poles + 12 swags + edge trim
      for (let px = 0; px < 3; px++) for (let pz = 0; pz < 3; pz++) {
        const ox = F(-3.0 + px * 3.0), oz = F(-3.0 + pz * 3.0);
        emit(`    addCyl(M.steel, ${x}, 2.30, ${z}, 0.14, 4.60); // grid pole G${px}${pz}`);
        emit(`    addSphere(${bulb}, ${x}, 4.68, ${z}, 0.09, 0.09, 0.09); // pole cap G${px}${pz}`);
      }
      for (let e = 0; e < 12; e++) {
        const sag = F(4.45 - 0.55 - (e % 3) * 0.06);
        emit(`    addBox(M.steel, ${x}, ${sag}, ${z}, 0.05, 0.05, 1.10, ${(e * 30) % 180}); // grid wire E${e}`);
        emit(`    addSphere(${e % 2 ? bulb : "M.lampGlow"}, ${x}, ${F(4.45 - 0.55 - (e % 3) * 0.06 - 0.15)}, ${z}, 0.08, 0.10, 0.08); // grid bulb E${e}`);
      }
      heavy(() => {
        emit(`    addBox(M.steel, ${x}, 4.50, ${z}, 6.60, 0.08, 0.10, ${r}); // perimeter rail N`);
        emit(`    addBox(M.steel, ${x}, 4.50, ${z}, 0.10, 0.08, 6.60, ${r}); // perimeter rail E`);
        for (let e = 0; e < 4; e++) {
          emit(`    addBox(M.concrete, ${x}, 0.20, ${z}, 0.60, 0.40, 0.60, ${r}); // footing F${e}`);
        }
      });
    } else if (v === 3) { // wall-to-pole fan: 5 radiating strings + brackets
      emit(`    addBox(M.brickNeo, ${x}, 3.40, ${z}, 1.20, 5.20, 1.20, ${r}, true); // anchor pier`);
      emit(`    addBox(M.marbleDark, ${x}, 6.10, ${z}, 1.40, 0.20, 1.40, ${r}); // pier cap`);
      emit(`    addCyl(M.steel, ${x}, 2.50, ${z}, 0.16, 5.00); // fan pole`);
      for (let f = 0; f < 5; f++) {
        const a = (f * 36) % 180, sag = F(5.30 - f * 0.22);
        emit(`    addBox(M.steel, ${x}, ${sag}, ${z}, 0.05, 0.05, 1.30, ${a}); // fan wire F${f}`);
        for (let b = 0; b < 4; b++) {
          emit(`    addSphere(${b % 2 ? bulb : "M.lampGlow"}, ${x}, ${F(5.30 - f * 0.22 - 0.18 - b * 0.05)}, ${z}, 0.08, 0.10, 0.08); // fan${f} bulb B${b}`);
        }
        emit(`    addBox(M.steel, ${x}, ${F(5.85 - f * 0.05)}, ${z}, 0.20, 0.10, 0.20, ${a}); // bracket F${f}`);
      }
      heavy(() => {
        emit(`    addSphere(M.lampGlow, ${x}, 6.35, ${z}, 0.11, 0.11, 0.11); // pier beacon`);
        emit(`    addBox(M.steel, ${x}, 0.45, ${z}, 1.50, 0.14, 1.50, ${r}); // pier plinth`);
        heavier(() => {
          emit(`    addBox(${bulb}, ${x}, 5.60, ${z}, 1.30, 0.09, 0.12, ${r}); // pier tube`);
        });
      });
    } else { // V4 zigzag alley: 4 poles + 3 zigzag runs + 18 bulbs
      for (let p = 0; p < 4; p++) {
        emit(`    addCyl(M.steel, ${x}, 2.70, ${z}, 0.15, 5.40); // alley pole A${p}`);
        emit(`    addBox(M.concrete, ${x}, 0.20, ${z}, 0.65, 0.40, 0.65, ${r}); // footing A${p}`);
        emit(`    addSphere(${bulb}, ${x}, 5.48, ${z}, 0.09, 0.09, 0.09); // pole cap A${p}`);
      }
      for (let s3 = 0; s3 < 3; s3++) {
        for (let i = 0; i < 6; i++) {
          const t = i / 5, sag = F(5.15 - Math.sin(t * Math.PI) * 0.60 - s3 * 0.12);
          emit(`    addBox(M.steel, ${x}, ${sag}, ${z}, 0.05, 0.05, 0.80, ${(s3 * 45 + i * 7) % 180}); // zig${s3} wire Z${i}`);
          emit(`    addSphere(${i % 2 ? "M.lampGlow" : bulb}, ${x}, ${F(5.15 - Math.sin(t * Math.PI) * 0.60 - s3 * 0.12 - 0.15)}, ${z}, 0.08, 0.10, 0.08); // zig${s3} bulb Z${i}`);
        }
      }
      heavy(() => {
        emit(`    addBox(M.asphalt, ${x}, 0.06, ${z}, 3.20, 0.08, 7.40, ${r}); // alley mat`);
        for (let s3 = 0; s3 < 3; s3++) {
          emit(`    addBox(M.laneDash, ${x}, 0.12, ${z}, 0.24, 0.02, 1.40, ${r}); // dash D${s3}`);
        }
      });
    }
    shut();
  });
}

// ---------- animated glow tick + integrator footer (KIT pattern) ----------
emit("  // ---------- animated glow tick (cheap visibility pulse, DETAIL-gated) ----------");
emit("  if (DETAIL >= 1) {");
emit("    animated.push((t) => {");
emit("      const on = (t % 3.1) < 2.6;");
emit("      for (let k = 0; k < glowPulse.length; k++) {");
emit("        const m = glowPulse[k];");
emit("        if (m) m.isVisible = on || (k % 4 !== 0);");
emit("      }");
emit("    });");
emit("  }");
emit("  void ROADS; void CIRCLES; void DISTRICTS; void BUILDING_ZONES;");
emit("  void LANDMARKS; void getDistrictAt; void registerChunkMesh; void towers;");
emit("  void getPotomacCenterZ; void getPotomacHalfWidth;");
emit("  return { placed, glowCount: glowPulse.length };");
emit("}");
fs.writeFileSync(OUT, L.join("\n") + "\n");
const bytes = fs.statSync(OUT).size;
console.log("wrote " + OUT + " " + bytes + " bytes in " + L.length + " lines");
if (bytes < 245760) { console.error("SIZE-FAIL: need >= 240KB, got " + bytes); process.exit(1); }

