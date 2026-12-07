import {
  Color3,
  DynamicTexture,
  PBRMaterial,
  StandardMaterial,
} from '../../vendor/babylon.js';
import { SURFACE_IDS } from '../contracts.js';

const ATLAS_SIZE = 512;
const WRAP_MODE = 1; // Texture.WRAP_ADDRESSMODE
const _sceneCache = new WeakMap();

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeTexture(name, scene, drawFn, { hasAlpha = false, uScale = 1, vScale = 1 } = {}) {
  const tex = new DynamicTexture(name, { width: ATLAS_SIZE, height: ATLAS_SIZE }, scene, true);
  const ctx = tex.getContext();
  drawFn(ctx, ATLAS_SIZE, ATLAS_SIZE);
  tex.wrapU = WRAP_MODE;
  tex.wrapV = WRAP_MODE;
  tex.uScale = uScale;
  tex.vScale = vScale;
  tex.hasAlpha = hasAlpha;
  tex.anisotropicFilteringLevel = 4;
  tex.update(true);
  return tex;
}

function drawSnowAsphalt(ctx, w, h, dusty = true) {
  const rng = makeRng(101);
  ctx.fillStyle = '#171e2b';
  ctx.fillRect(0, 0, w, h);

  // Multi-tone aggregate micro-grain (granite, slate, and frost quartz flecks)
  for (let i = 0; i < 8200; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const v = 18 + Math.floor(rng() * 40);
    const sz = rng() > 0.88 ? 2.5 : 1.5;
    ctx.fillStyle = rng() > 0.94
      ? `rgb(${v + 38},${v + 44},${v + 56})`
      : `rgb(${v},${v + 5},${v + 15})`;
    ctx.fillRect(x, y, sz, sz);
  }

  // Subtle longitudinal asphalt seam & tar crackle
  ctx.strokeStyle = 'rgba(8, 12, 20, 0.35)';
  ctx.lineWidth = 1.4;
  for (let c = 0; c < 14; c++) {
    let cx = w * (0.15 + rng() * 0.7);
    let cy = rng() * h;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (rng() - 0.5) * 26;
      cy += 18 + rng() * 22;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  // Dual darkened polished tire-groove channels with subtle wear streaks
  for (const gx of [w * 0.23, w * 0.61]) {
    const gw = w * 0.16;
    const grooveGrad = ctx.createLinearGradient(gx, 0, gx + gw, 0);
    grooveGrad.addColorStop(0, 'rgba(7, 10, 18, 0.0)');
    grooveGrad.addColorStop(0.25, 'rgba(6, 9, 16, 0.44)');
    grooveGrad.addColorStop(0.5, 'rgba(4, 7, 14, 0.52)');
    grooveGrad.addColorStop(0.75, 'rgba(6, 9, 16, 0.44)');
    grooveGrad.addColorStop(1, 'rgba(7, 10, 18, 0.0)');
    ctx.fillStyle = grooveGrad;
    ctx.fillRect(gx, 0, gw, h);

    // Subtle sheen streaks inside tire track
    ctx.fillStyle = 'rgba(148, 163, 184, 0.07)';
    ctx.fillRect(gx + gw * 0.35, 0, 2, h);
    ctx.fillRect(gx + gw * 0.65, 0, 2, h);
  }

  // Crisp outer shoulder lines with festive crimson inner pinstripes
  ctx.fillStyle = 'rgba(241, 245, 249, 0.92)';
  ctx.fillRect(w * 0.075, 0, 9, h);
  ctx.fillRect(w * 0.925 - 9, 0, 9, h);
  ctx.fillStyle = 'rgba(220, 38, 38, 0.72)';
  ctx.fillRect(w * 0.098, 0, 3, h);
  ctx.fillRect(w * 0.902 - 3, 0, 3, h);

  // Dashed center lane markings (warm gold with dark outline)
  for (let y = 14; y < h; y += 96) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.fillRect(w * 0.5 - 7, y - 2, 14, 58);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.92)';
    ctx.fillRect(w * 0.5 - 5, y, 10, 54);
  }

  // Reflective cat's-eye road studs along center dashes and outer shoulders
  for (let y = 84; y < h; y += 96) {
    // Center amber cat's-eye
    const cg = ctx.createRadialGradient(w * 0.5, y, 1, w * 0.5, y, 7);
    cg.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    cg.addColorStop(0.45, 'rgba(250, 204, 21, 0.65)');
    cg.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(w * 0.5, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(w * 0.5 - 2.5, y - 2.5, 5, 5);
  }
  for (let y = 32; y < h; y += 128) {
    for (const sx of [w * 0.084, w * 0.916]) {
      const sg = ctx.createRadialGradient(sx, y, 1, sx, y, 6);
      sg.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
      sg.addColorStop(0.5, 'rgba(56, 189, 248, 0.55)');
      sg.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f0f9ff';
      ctx.fillRect(sx - 2, y - 2, 4, 4);
    }
  }

  if (dusty) {
    // Organic wind-sculpted snow drift dusting along left and right edges
    const leftGrad = ctx.createLinearGradient(0, 0, w * 0.27, 0);
    leftGrad.addColorStop(0, 'rgba(238, 246, 255, 0.95)');
    leftGrad.addColorStop(0.45, 'rgba(219, 234, 254, 0.55)');
    leftGrad.addColorStop(1, 'rgba(219, 234, 254, 0)');
    ctx.fillStyle = leftGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let y = 0; y <= h; y += 16) {
      const wave = w * (0.21 + 0.055 * Math.sin(y * 0.036) + 0.025 * Math.cos(y * 0.085));
      ctx.lineTo(wave, y);
    }
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    const rightGrad = ctx.createLinearGradient(w, 0, w * 0.73, 0);
    rightGrad.addColorStop(0, 'rgba(238, 246, 255, 0.95)');
    rightGrad.addColorStop(0.45, 'rgba(219, 234, 254, 0.55)');
    rightGrad.addColorStop(1, 'rgba(219, 234, 254, 0)');
    ctx.fillStyle = rightGrad;
    ctx.beginPath();
    ctx.moveTo(w, 0);
    for (let y = 0; y <= h; y += 16) {
      const wave = w * (0.79 - 0.055 * Math.cos(y * 0.038) - 0.025 * Math.sin(y * 0.08));
      ctx.lineTo(wave, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Scattered frost crystal clusters across road
    for (let i = 0; i < 520; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 1.2 + rng() * 5.2;
      ctx.fillStyle = `rgba(235, 245, 255, ${0.09 + rng() * 0.24})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCandyCurb(ctx, w, h) {
  // Glossy peppermint-ivory base
  const baseGrad = ctx.createLinearGradient(0, 0, w, 0);
  baseGrad.addColorStop(0, '#e2e8f0');
  baseGrad.addColorStop(0.25, '#ffffff');
  baseGrad.addColorStop(0.65, '#f8fafc');
  baseGrad.addColorStop(1, '#dbeafe');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Diagonal crimson candy-cane chevron bands with subtle cherry edge
  const stripeW = 64;
  for (let y = -w; y < h + w; y += stripeW * 2) {
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.moveTo(0, y - 3);
    ctx.lineTo(w, y + w * 0.65 - 3);
    ctx.lineTo(w, y + w * 0.65 + stripeW + 3);
    ctx.lineTo(0, y + stripeW + 3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + w * 0.65);
    ctx.lineTo(w, y + w * 0.65 + stripeW);
    ctx.lineTo(0, y + stripeW);
    ctx.closePath();
    ctx.fill();

    // Thin peppermint green accent pinstripe along band edge
    ctx.strokeStyle = 'rgba(22, 163, 74, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, y - 7);
    ctx.lineTo(w, y + w * 0.65 - 7);
    ctx.stroke();
  }

  // Peppermint green edge borders
  ctx.fillStyle = 'rgba(21, 128, 61, 0.9)';
  ctx.fillRect(0, 0, 18, h);
  ctx.fillRect(w - 18, 0, 18, h);

  // Glossy peppermint lacquer sheen band
  const sheen = ctx.createLinearGradient(0, 0, w, 0);
  sheen.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
  sheen.addColorStop(0.28, 'rgba(255, 255, 255, 0.34)');
  sheen.addColorStop(0.42, 'rgba(255, 255, 255, 0.08)');
  sheen.addColorStop(0.72, 'rgba(224, 242, 254, 0.22)');
  sheen.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // Subtle wind-blown snow dust flecks
  const rng = makeRng(202);
  for (let i = 0; i < 1100; i++) {
    ctx.fillStyle = `rgba(248, 250, 252, ${0.06 + rng() * 0.18})`;
    ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 2, 2);
  }
}

function drawBridgeTimber(ctx, w, h) {
  const rng = makeRng(303);
  ctx.fillStyle = '#2a180e';
  ctx.fillRect(0, 0, w, h);

  const plankH = 32;
  for (let y = 0; y < h; y += plankH) {
    const shade = Math.floor(rng() * 24) - 12;
    const warm = rng() > 0.5 ? 8 : -4;
    const r = Math.max(20, 82 + shade + warm);
    const g = Math.max(15, 51 + Math.floor(shade * 0.6));
    const b = Math.max(10, 31 + Math.floor(shade * 0.4));
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.fillRect(0, y + 2, w, plankH - 3);

    // Subtle plank top bevel highlight
    ctx.fillStyle = 'rgba(255, 237, 213, 0.1)';
    ctx.fillRect(0, y + 2, w, 2);

    // Wavy wood grain fibers
    for (let gIdx = 0; gIdx < 16; gIdx++) {
      const gy = y + 4 + rng() * (plankH - 8);
      ctx.strokeStyle = `rgba(24, 12, 6, ${0.16 + rng() * 0.26})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      for (let x = 32; x <= w; x += 32) {
        ctx.lineTo(x, gy + Math.sin(x * 0.03 + gIdx) * 1.4);
      }
      ctx.stroke();
    }

    // Oval wood-grain knots (2 per plank)
    for (let k = 0; k < 2; k++) {
      const kx = 64 + rng() * (w - 128);
      const ky = y + 8 + rng() * (plankH - 16);
      const krx = 7 + rng() * 6;
      const kry = 3 + rng() * 2.5;
      for (let ring = 3; ring >= 1; ring--) {
        ctx.strokeStyle = `rgba(24, 11, 5, ${0.28 + (4 - ring) * 0.14})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(kx, ky, krx * (ring / 3), kry * (ring / 3), 0.05, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 3D-shaded iron bolt heads near plank edges & center stringer
    for (let bx = 28; bx < w; bx += 128) {
      const by = y + plankH * 0.5;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.beginPath();
      ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(bx, by, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(bx - 1, by - 1, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Frost rime in plank seams
    ctx.fillStyle = 'rgba(219, 234, 254, 0.36)';
    ctx.fillRect(0, y, w, 2);
  }

  // Snow & frost rim on bridge outer rails
  const edgeL = ctx.createLinearGradient(0, 0, 56, 0);
  edgeL.addColorStop(0, 'rgba(232, 244, 255, 0.85)');
  edgeL.addColorStop(0.45, 'rgba(219, 234, 254, 0.32)');
  edgeL.addColorStop(1, 'rgba(226, 240, 255, 0)');
  ctx.fillStyle = edgeL;
  ctx.fillRect(0, 0, 56, h);

  const edgeR = ctx.createLinearGradient(w, 0, w - 56, 0);
  edgeR.addColorStop(0, 'rgba(232, 244, 255, 0.85)');
  edgeR.addColorStop(0.45, 'rgba(219, 234, 254, 0.32)');
  edgeR.addColorStop(1, 'rgba(226, 240, 255, 0)');
  ctx.fillStyle = edgeR;
  ctx.fillRect(w - 56, 0, 56, h);
}

function drawBlackIce(ctx, w, h) {
  const rng = makeRng(404);
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#041222');
  bg.addColorStop(0.5, '#0a2740');
  bg.addColorStop(1, '#051629');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Deep turquoise subsurface glacial pockets
  for (let i = 0; i < 110; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 18 + rng() * 54;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rng() > 0.4 ? 'rgba(20, 184, 166, 0.16)' : 'rgba(56, 189, 248, 0.18)');
    g.addColorStop(1, 'rgba(4, 18, 34, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deep turquoise subsurface fracture glow + razor-sharp surface cracks
  for (let c = 0; c < 52; c++) {
    let x = rng() * w;
    let y = rng() * h;
    let angle = rng() * Math.PI * 2;
    const pts = [[x, y]];
    const segs = 4 + Math.floor(rng() * 6);
    for (let s = 0; s < segs; s++) {
      angle += (rng() - 0.5) * 1.15;
      x += Math.cos(angle) * (15 + rng() * 26);
      y += Math.sin(angle) * (15 + rng() * 26);
      pts.push([x, y]);
    }

    // Subsurface turquoise glow path
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.24)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let p = 1; p < pts.length; p++) ctx.lineTo(pts[p][0], pts[p][1]);
    ctx.stroke();

    // Crisp frost hairline fracture
    ctx.strokeStyle = c % 3 === 0 ? 'rgba(224, 242, 254, 0.82)' : 'rgba(125, 211, 252, 0.48)';
    ctx.lineWidth = c % 4 === 0 ? 1.8 : 1.0;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let p = 1; p < pts.length; p++) ctx.lineTo(pts[p][0], pts[p][1]);
    ctx.stroke();
  }

  // Trapped micro air bubbles
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = `rgba(186, 230, 253, ${0.15 + rng() * 0.35})`;
    ctx.beginPath();
    ctx.arc(rng() * w, rng() * h, 0.8 + rng() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Specular ice sheen streaks
  ctx.strokeStyle = 'rgba(240, 249, 255, 0.24)';
  ctx.lineWidth = 3.5;
  for (let i = 0; i < 22; i++) {
    const sx = rng() * w;
    const sy = rng() * h;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 68, sy + 26);
    ctx.stroke();
  }
}

function drawCobblestone(ctx, w, h) {
  const rng = makeRng(505);
  // Frosty ice-slate mortar base
  ctx.fillStyle = '#b8c7d9';
  ctx.fillRect(0, 0, w, h);

  // Subtle frost crystals inside mortar joints
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(241, 245, 249, ${0.2 + rng() * 0.35})`;
    ctx.fillRect(rng() * w, rng() * h, 2, 2);
  }

  const rows = 12;
  const cols = 10;
  const cellH = h / rows;
  const cellW = w / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cellW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const jitterW = (rng() - 0.5) * 4;
      const jitterH = (rng() - 0.5) * 3;
      const bx = c * cellW + offset + 3 + jitterW * 0.3;
      const by = r * cellH + 3 + jitterH * 0.3;
      const bw = cellW - 6 - Math.abs(jitterW) * 0.3;
      const bh = cellH - 6 - Math.abs(jitterH) * 0.3;

      // Varied natural cobble stone tones (granite, slate blue, warm sandstone)
      const base = 62 + Math.floor(rng() * 44);
      const warmShift = rng() > 0.65 ? Math.floor(rng() * 18) : -Math.floor(rng() * 8);
      const blueShift = rng() > 0.5 ? Math.floor(rng() * 18) : 6;
      const sr = Math.max(35, base + warmShift);
      const sg = Math.max(35, base + 4 + Math.floor(warmShift * 0.4));
      const sb = Math.max(40, base + 12 + blueShift);

      // Recessed shadow rim in mortar
      ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
      ctx.beginPath();
      ctx.roundRect(bx + 1.5, by + 2, bw, bh, 7);
      ctx.fill();

      // Main stone face
      ctx.fillStyle = `rgb(${sr}, ${sg}, ${sb})`;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 7);
      ctx.fill();

      // Stone mineral speckle
      for (let s = 0; s < 6; s++) {
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.14)';
        ctx.fillRect(bx + 4 + rng() * (bw - 8), by + 4 + rng() * (bh - 8), 2, 2);
      }

      // Frosted top highlight
      ctx.fillStyle = 'rgba(241, 245, 249, 0.3)';
      ctx.fillRect(bx + 4, by + 2, bw - 8, 3);
    }
  }
}

function drawFinishLine(ctx, w, h) {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, w, h);

  // Crisp 8x4 racing checkerboard across center
  const cols = 16;
  const rows = 4;
  const cw = w / cols;
  const ch = (h * 0.76) / rows;
  const y0 = h * 0.12;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const even = (r + c) % 2 === 0;
      ctx.fillStyle = even ? '#f8fafc' : '#090d16';
      ctx.fillRect(c * cw, y0 + r * ch, cw + 0.5, ch + 0.5);
    }
  }

  // Metallic gold leading & trailing border bands
  const goldGrad = ctx.createLinearGradient(0, 0, w, 0);
  goldGrad.addColorStop(0, '#eab308');
  goldGrad.addColorStop(0.5, '#fef08a');
  goldGrad.addColorStop(1, '#eab308');
  ctx.fillStyle = goldGrad;
  ctx.fillRect(0, 0, w, h * 0.1);
  ctx.fillRect(0, h * 0.9, w, h * 0.1);

  // Crimson pinstripe accent
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, h * 0.1, w, h * 0.025);
  ctx.fillRect(0, h * 0.875, w, h * 0.025);
}

function drawPaletteGlow(ctx, w, h) {
  const colors = [
    '#ff2448', // 0: Ruby Red
    '#ffd43b', // 1: Warm Gold
    '#22e568', // 2: Emerald Green
    '#22e5ff', // 3: Frost Cyan
    '#e845ff', // 4: Aurora Magenta
    '#ffbe55', // 5: Lantern Amber
    '#ff521b', // 6: Turn-Apex Neon Orange-Red
    '#67e8f9', // 7: Ice Cavern Cyan
  ];
  const bandW = w / colors.length;
  for (let i = 0; i < colors.length; i++) {
    ctx.fillStyle = colors[i];
    ctx.fillRect(i * bandW, 0, bandW + 1, h);
    // Subtle brighter center core for glow richness
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(i * bandW + bandW * 0.25, h * 0.25, bandW * 0.5, h * 0.5);
  }
}

function drawFestiveTrim(ctx, w, h) {
  // Top half: Start/Finish gold & obsidian checkerboard
  const cell = 32;
  for (let y = 0; y < h * 0.5; y += cell) {
    for (let x = 0; x < w; x += cell) {
      const even = ((x / cell) + (y / cell)) % 2 === 0;
      ctx.fillStyle = even ? '#f8fafc' : '#0f172a';
      ctx.fillRect(x, y, cell, cell);
    }
  }
  // Bottom half: Crimson & emerald festive banner with gold stars
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, h * 0.5, w, h * 0.25);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, h * 0.75, w, h * 0.25);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, h * 0.5 - 6, w, 12);
  ctx.fillRect(0, h * 0.75 - 4, w, 8);
  for (let x = 32; x < w; x += 64) {
    ctx.beginPath();
    ctx.arc(x, h * 0.625, 10, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSnowTerrain(ctx, w, h) {
  const rng = makeRng(606);
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#d8e9ff');
  grad.addColorStop(0.5, '#f2f7ff');
  grad.addColorStop(1, '#d8e9ff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Wind-swept sastrugi snow ripples & cool twilight shadows
  for (let y = 0; y < h; y += 20) {
    const cx = rng() * w;
    ctx.fillStyle = 'rgba(147, 197, 253, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, y, 85 + rng() * 90, 9, 0.14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.ellipse(cx + 12, y - 4, 70 + rng() * 70, 5, 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sparkling diamond ice crystals
  for (let i = 0; i < 3200; i++) {
    const bright = rng() > 0.32;
    ctx.fillStyle = bright ? 'rgba(255,255,255,0.85)' : 'rgba(186,230,253,0.5)';
    const sz = rng() > 0.92 ? 3 : 2;
    ctx.fillRect(rng() * w, rng() * h, sz, sz);
  }
}

function drawAurora(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);

  // Base vertical curtain gradient: emerald lower rim -> cyan core -> magenta/violet plumes
  const vGrad = ctx.createLinearGradient(0, h, 0, 0);
  vGrad.addColorStop(0.0, 'rgba(16, 185, 129, 0.0)');
  vGrad.addColorStop(0.14, 'rgba(16, 235, 150, 0.92)');
  vGrad.addColorStop(0.36, 'rgba(34, 211, 238, 0.78)');
  vGrad.addColorStop(0.62, 'rgba(192, 68, 252, 0.56)');
  vGrad.addColorStop(0.84, 'rgba(232, 121, 249, 0.28)');
  vGrad.addColorStop(1.0, 'rgba(168, 85, 247, 0.0)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  // Multi-layer vertical curtain rays with emerald/cyan/magenta harmonics
  const rng = makeRng(707);
  for (let x = 0; x < w; x += 4) {
    const waveA = 0.5 + 0.5 * Math.sin((x / w) * Math.PI * 8);
    const waveB = 0.5 + 0.5 * Math.cos((x / w) * Math.PI * 14 + 1.1);
    const rayH = h * (0.55 + 0.3 * waveA);
    const yTop = h * (0.08 + 0.14 * (1 - waveB));
    const rayGrad = ctx.createLinearGradient(x, yTop + rayH, x, yTop);
    rayGrad.addColorStop(0.0, 'rgba(52, 211, 153, 0.0)');
    rayGrad.addColorStop(0.22, `rgba(110, 231, 183, ${0.18 + rng() * 0.26})`);
    rayGrad.addColorStop(0.55, `rgba(34, 211, 238, ${0.16 + rng() * 0.24})`);
    rayGrad.addColorStop(0.82, `rgba(232, 121, 249, ${0.14 + rng() * 0.22})`);
    rayGrad.addColorStop(1.0, 'rgba(192, 132, 252, 0.0)');
    ctx.fillStyle = rayGrad;
    ctx.fillRect(x, yTop, 3, rayH);
  }
}

function drawSkyDome(ctx, w, h) {
  const rng = makeRng(808);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#020617');
  grad.addColorStop(0.42, '#0a1533');
  grad.addColorStop(0.76, '#152952');
  grad.addColorStop(1.0, '#223a6a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Faint arctic Milky Way nebula band across upper twilight dome
  for (let i = 0; i < 45; i++) {
    const u = i / 45;
    const nx = u * w;
    const ny = h * (0.14 + 0.28 * Math.sin(u * Math.PI * 1.4));
    const ng = ctx.createRadialGradient(nx, ny, 4, nx, ny, 48 + rng() * 34);
    ng.addColorStop(0, 'rgba(99, 179, 237, 0.06)');
    ng.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = ng;
    ctx.beginPath();
    ctx.arc(nx, ny, 80, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rich multi-magnitude starfield
  for (let i = 0; i < 1050; i++) {
    const x = rng() * w;
    const y = rng() * h * 0.78;
    const tier = rng();
    const r = tier > 0.95 ? 2.3 : (tier > 0.8 ? 1.4 : 0.75 + rng() * 0.55);
    const a = 0.45 + rng() * 0.55;
    const tint = rng();
    ctx.fillStyle = tint > 0.84
      ? `rgba(186, 230, 253, ${a})`
      : (tint < 0.14 ? `rgba(254, 240, 138, ${a})` : `rgba(255, 251, 240, ${a})`);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Create and cache procedural 512x512 DynamicTexture PBR atlases and materials once per scene.
 * @param {import('../../vendor/babylon.js').Scene} scene
 */
export function getWorldMaterials(scene) {
  if (_sceneCache.has(scene)) {
    return _sceneCache.get(scene);
  }

  const textures = {
    snowAsphalt: makeTexture('texSnowAsphalt', scene, (c, w, h) => drawSnowAsphalt(c, w, h, true), { uScale: 1, vScale: 1 }),
    cleanAsphalt: makeTexture('texCleanAsphalt', scene, (c, w, h) => drawSnowAsphalt(c, w, h, false), { uScale: 1, vScale: 1 }),
    candyCurb: makeTexture('texCandyCurb', scene, drawCandyCurb, { uScale: 1, vScale: 1 }),
    bridgeTimber: makeTexture('texBridgeTimber', scene, drawBridgeTimber, { uScale: 1, vScale: 1 }),
    blackIce: makeTexture('texBlackIce', scene, drawBlackIce, { uScale: 1, vScale: 1 }),
    cobblestone: makeTexture('texCobblestone', scene, drawCobblestone, { uScale: 1, vScale: 1 }),
    finishLine: makeTexture('texFinishLine', scene, drawFinishLine, { uScale: 1, vScale: 1 }),
    paletteGlow: makeTexture('texPaletteGlow', scene, drawPaletteGlow, { uScale: 1, vScale: 1 }),
    festiveTrim: makeTexture('texFestiveTrim', scene, drawFestiveTrim, { uScale: 1, vScale: 1 }),
    snowTerrain: makeTexture('texSnowTerrain', scene, drawSnowTerrain, { uScale: 18, vScale: 18 }),
    aurora: makeTexture('texAurora', scene, drawAurora, { hasAlpha: true, uScale: 2, vScale: 1 }),
    skyDome: makeTexture('texSkyDome', scene, drawSkyDome, { uScale: 1, vScale: 1 }),
  };

  const makePBR = (name, tex, metallic, roughness, emissive = null) => {
    const mat = new PBRMaterial(name, scene);
    mat.albedoTexture = tex;
    mat.metallic = metallic;
    mat.roughness = roughness;
    mat.backFaceCulling = false;
    if (emissive) mat.emissiveColor = emissive;
    return mat;
  };

  const materials = {
    asphalt: makePBR('matAsphalt', textures.cleanAsphalt, 0.08, 0.65),
    snowDusted: makePBR('matSnowDusted', textures.snowAsphalt, 0.05, 0.7),
    bridgeTimber: makePBR('matBridgeTimber', textures.bridgeTimber, 0.06, 0.76),
    blackIce: makePBR('matBlackIce', textures.blackIce, 0.24, 0.08, new Color3(0.03, 0.12, 0.2)),
    cobblestone: makePBR('matCobblestone', textures.cobblestone, 0.06, 0.72),
    candyCurb: makePBR('matCandyCurb', textures.candyCurb, 0.16, 0.28, new Color3(0.04, 0.01, 0.01)),
    finishLine: makePBR('matFinishLine', textures.finishLine, 0.18, 0.3, new Color3(0.14, 0.13, 0.1)),
    festiveTrim: makePBR('matFestiveTrim', textures.festiveTrim, 0.2, 0.4, new Color3(0.12, 0.08, 0.02)),
    snowTerrain: (() => {
      const m = makePBR('matSnowTerrain', textures.snowTerrain, 0.02, 0.86, new Color3(0.04, 0.06, 0.1));
      m.albedoColor = new Color3(1, 1, 1);
      return m;
    })(),
    guardrail: (() => {
      const m = new PBRMaterial('matGuardrail', scene);
      m.albedoTexture = textures.candyCurb;
      m.metallic = 0.28;
      m.roughness = 0.22;
      m.emissiveColor = new Color3(0.04, 0.08, 0.14);
      m.backFaceCulling = false;
      return m;
    })(),
    iceCavern: (() => {
      const m = new PBRMaterial('matIceCavern', scene);
      m.albedoTexture = textures.blackIce;
      m.metallic = 0.2;
      m.roughness = 0.16;
      m.emissiveColor = new Color3(0.07, 0.28, 0.4);
      m.alpha = 0.86;
      m.backFaceCulling = false;
      return m;
    })(),
    glassDome: (() => {
      const m = new StandardMaterial('matSnowglobeGlass', scene);
      m.diffuseColor = new Color3(0.65, 0.88, 1.0);
      m.emissiveColor = new Color3(0.06, 0.16, 0.28);
      m.alpha = 0.12;
      m.fogEnabled = false;
      m.backFaceCulling = false;
      return m;
    })(),
    boostPad: (() => {
      const m = new StandardMaterial('matBoostPad', scene);
      m.diffuseColor = new Color3(0.15, 0.95, 1.0);
      m.emissiveColor = new Color3(0.1, 0.78, 1.0);
      m.backFaceCulling = false;
      return m;
    })(),
    paletteGlow: (() => {
      const m = new StandardMaterial('matPaletteGlow', scene);
      m.diffuseTexture = textures.paletteGlow;
      m.emissiveTexture = textures.paletteGlow;
      m.emissiveColor = new Color3(1, 1, 1);
      m.disableLighting = true;
      m.backFaceCulling = false;
      return m;
    })(),
    vertexColorGlow: (() => {
      const m = new StandardMaterial('matVertexColorGlow', scene);
      m.diffuseColor = new Color3(1, 1, 1);
      m.emissiveColor = new Color3(0.45, 0.45, 0.45);
      m.specularColor = new Color3(0.85, 0.85, 0.85);
      m.backFaceCulling = false;
      return m;
    })(),
    moon: (() => {
      const m = new StandardMaterial('matArcticMoon', scene);
      m.diffuseColor = new Color3(1.0, 0.98, 0.9);
      m.emissiveColor = new Color3(1.0, 0.96, 0.86);
      m.disableLighting = true;
      m.fogEnabled = false;
      return m;
    })(),
    moonHalo: (() => {
      const m = new StandardMaterial('matArcticMoonHalo', scene);
      m.diffuseColor = new Color3(0.75, 0.88, 1.0);
      m.emissiveColor = new Color3(0.72, 0.86, 1.0);
      m.alpha = 0.16;
      m.disableLighting = true;
      m.fogEnabled = false;
      m.backFaceCulling = false;
      return m;
    })(),
    smokePuff: (() => {
      const m = new StandardMaterial('matSmokePuff', scene);
      m.diffuseColor = new Color3(0.88, 0.93, 1.0);
      m.emissiveColor = new Color3(0.18, 0.24, 0.34);
      m.alpha = 0.48;
      return m;
    })(),
    carrotOrange: (() => {
      const m = new StandardMaterial('matCarrotOrange', scene);
      m.diffuseColor = new Color3(0.98, 0.48, 0.08);
      m.emissiveColor = new Color3(0.24, 0.09, 0.01);
      return m;
    })(),
    aurora: (() => {
      const m = new StandardMaterial('matAurora', scene);
      m.diffuseTexture = textures.aurora;
      m.emissiveTexture = textures.aurora;
      m.emissiveColor = new Color3(0.45, 0.95, 0.85);
      m.opacityTexture = textures.aurora;
      m.disableLighting = true;
      m.fogEnabled = false;
      m.backFaceCulling = false;
      m.alpha = 0.72;
      return m;
    })(),
    skyDome: (() => {
      const m = new StandardMaterial('matSkyDome', scene);
      m.diffuseTexture = textures.skyDome;
      m.emissiveTexture = textures.skyDome;
      m.emissiveColor = new Color3(1, 1, 1);
      m.disableLighting = true;
      m.fogEnabled = false;
      m.backFaceCulling = false;
      return m;
    })(),
    treeTrunk: (() => {
      const m = new StandardMaterial('matTreeTrunk', scene);
      m.diffuseColor = new Color3(0.32, 0.19, 0.1);
      return m;
    })(),
    treeFoliage: (() => {
      const m = new StandardMaterial('matTreeFoliage', scene);
      m.diffuseColor = new Color3(0.09, 0.32, 0.17);
      m.emissiveColor = new Color3(0.01, 0.04, 0.02);
      return m;
    })(),
    treeSnowCap: (() => {
      const m = new StandardMaterial('matTreeSnowCap', scene);
      m.diffuseColor = new Color3(0.88, 0.94, 1.0);
      m.emissiveColor = new Color3(0.06, 0.09, 0.14);
      return m;
    })(),
    goldGlow: (() => {
      const m = new StandardMaterial('matGoldGlow', scene);
      m.diffuseColor = new Color3(1.0, 0.84, 0.25);
      m.emissiveColor = new Color3(0.95, 0.72, 0.15);
      return m;
    })(),
    cottageWall: (() => {
      const m = new StandardMaterial('matCottageWall', scene);
      m.diffuseColor = new Color3(0.54, 0.31, 0.18);
      m.emissiveColor = new Color3(0.18, 0.1, 0.04);
      return m;
    })(),
    cottageRoof: (() => {
      const m = new StandardMaterial('matCottageRoof', scene);
      m.diffuseColor = new Color3(0.9, 0.95, 1.0);
      m.emissiveColor = new Color3(0.05, 0.08, 0.12);
      return m;
    })(),
    lampPost: (() => {
      const m = new StandardMaterial('matLampPost', scene);
      m.diffuseColor = new Color3(0.12, 0.16, 0.22);
      return m;
    })(),
    lampGlow: (() => {
      const m = new StandardMaterial('matLampGlow', scene);
      m.diffuseColor = new Color3(1.0, 0.85, 0.45);
      m.emissiveColor = new Color3(1.0, 0.78, 0.32);
      m.disableLighting = true;
      return m;
    })(),
    giftRed: (() => {
      const m = new StandardMaterial('matGiftRed', scene);
      m.diffuseColor = new Color3(0.85, 0.12, 0.18);
      m.emissiveColor = new Color3(0.14, 0.02, 0.03);
      return m;
    })(),
    giftGreen: (() => {
      const m = new StandardMaterial('matGiftGreen', scene);
      m.diffuseColor = new Color3(0.12, 0.65, 0.28);
      m.emissiveColor = new Color3(0.02, 0.12, 0.05);
      return m;
    })(),
  };

  function getMaterialForSurface(surfaceId) {
    switch (surfaceId) {
      case SURFACE_IDS.BLACK_ICE:
        return materials.blackIce;
      case SURFACE_IDS.BRIDGE_TIMBER:
        return materials.bridgeTimber;
      case SURFACE_IDS.SNOW_DUSTED:
        return materials.snowDusted;
      case SURFACE_IDS.RUMBLE_CURB:
        return materials.candyCurb;
      case SURFACE_IDS.DEEP_SNOW_OFFROAD:
        return materials.snowTerrain;
      case SURFACE_IDS.ASPHALT:
      default:
        return materials.asphalt;
    }
  }

  function dispose() {
    for (const mat of Object.values(materials)) {
      mat.dispose(false, false);
    }
    for (const tex of Object.values(textures)) {
      tex.dispose();
    }
    _sceneCache.delete(scene);
  }

  const bundle = {
    ...materials,
    textures,
    materials,
    getMaterialForSurface,
    dispose,
  };

  _sceneCache.set(scene, bundle);
  scene.onDisposeObservable.addOnce(() => {
    dispose();
  });

  return bundle;
}
