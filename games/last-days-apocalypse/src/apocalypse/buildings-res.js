/**
 * Panel 2 — residential & small commercial procedural buildings.
 */

import {
  solidMat, rootAt, addBox, addCyl, rgb,
} from './helpers.js';

const M = {
  glass: (s) => solidMat(s, 'win', ...rgb('#6a9098'), { alpha: 0.82 }),
  glassDark: (s) => solidMat(s, 'wing', ...rgb('#3a5058'), { alpha: 0.88 }),
  door: (s) => solidMat(s, 'door', ...rgb('#5c4033')),
  white: (s) => solidMat(s, 'white', ...rgb('#e8e8e0')),
  concrete: (s) => solidMat(s, 'conc', ...rgb('#9a9a94')),
  debris: (s) => solidMat(s, 'debr', ...rgb('#6e6558')),
  trim: (s) => solidMat(s, 'trim', ...rgb('#d4cfc4')),
  metal: (s) => solidMat(s, 'met', ...rgb('#6a6a68')),
  wheel: (s) => solidMat(s, 'wheel', 0.15, 0.15, 0.15),
  sill: (s) => solidMat(s, 'sill', ...rgb('#c8c4bc')),
  frame: (s) => solidMat(s, 'frame', ...rgb('#4a4438')),
};

function fin(root, id, meshes) {
  return { root, id, meshes };
}

function foundationSkirt(parent, scene, id, meshes, w, d, y, mat) {
  meshes.push(addBox(parent, scene, `${id}_skirt_f`, w + 0.2, 0.35, 0.25, 0, y, d / 2 + 0.08, mat));
  meshes.push(addBox(parent, scene, `${id}_skirt_b`, w + 0.2, 0.35, 0.25, 0, y, -d / 2 - 0.08, mat));
  meshes.push(addBox(parent, scene, `${id}_skirt_l`, 0.25, 0.35, d, -w / 2 - 0.08, y, 0, mat));
  meshes.push(addBox(parent, scene, `${id}_skirt_r`, 0.25, 0.35, d, w / 2 + 0.08, y, 0, mat));
}

function gutters(parent, scene, id, meshes, w, d, y, mat) {
  meshes.push(addBox(parent, scene, `${id}_gut_f`, w + 0.6, 0.12, 0.18, 0, y, d / 2 + 0.28, mat));
  meshes.push(addBox(parent, scene, `${id}_gut_b`, w + 0.6, 0.12, 0.18, 0, y, -d / 2 - 0.28, mat));
  meshes.push(addCyl(parent, scene, `${id}_downspout`, 2.2, 0.14, w / 2 + 0.35, y - 1.0, d / 2 + 0.22, mat, 6));
}

function windowFramed(parent, scene, id, meshes, lx, ly, lz, face, ww, wh, depth = 0.1) {
  const fr = M.frame(scene);
  const sill = M.sill(scene);
  const pad = 0.08;
  const fz = face === 'f' ? lz : face === 'b' ? lz : face === 'l' ? lz : lz;
  const fd = face === 'f' || face === 'b' ? depth : depth;
  if (face === 'f' || face === 'b') {
    const z = fz;
    meshes.push(addBox(parent, scene, `${id}_wfr_t`, ww + pad * 2, pad, fd, lx, ly + wh / 2, z, fr));
    meshes.push(addBox(parent, scene, `${id}_wfr_b`, ww + pad * 2, pad, fd, lx, ly - wh / 2, z, fr));
    meshes.push(addBox(parent, scene, `${id}_wfr_l`, pad, wh, fd, lx - ww / 2 - pad / 2, ly, z, fr));
    meshes.push(addBox(parent, scene, `${id}_wfr_r`, pad, wh, fd, lx + ww / 2 + pad / 2, ly, z, fr));
    meshes.push(addBox(parent, scene, `${id}_wgl`, ww * 0.85, wh * 0.82, fd * 0.6, lx, ly, z + (face === 'f' ? 0.02 : -0.02), M.glassDark(scene)));
    meshes.push(addBox(parent, scene, `${id}_wsi`, ww + pad, 0.1, fd * 1.1, lx, ly - wh / 2 - 0.08, z, sill));
  } else {
    const x = lx;
    meshes.push(addBox(parent, scene, `${id}_wfr_t`, fd, pad, ww + pad * 2, x, ly + wh / 2, lz, fr));
    meshes.push(addBox(parent, scene, `${id}_wfr_b`, fd, pad, ww + pad * 2, x, ly - wh / 2, lz, fr));
    meshes.push(addBox(parent, scene, `${id}_wgl`, fd * 0.6, wh * 0.82, ww * 0.85, x, ly, lz, M.glassDark(scene)));
    meshes.push(addBox(parent, scene, `${id}_wsi`, fd * 1.1, 0.1, ww + pad, x, ly - wh / 2 - 0.08, lz, sill));
  }
}

function doorFramed(parent, scene, id, meshes, lx, ly, lz, dz, dw = 0.9, dh = 1.7) {
  const fr = M.frame(scene);
  meshes.push(addBox(parent, scene, `${id}_dfr_l`, 0.1, dh + 0.2, 0.14, lx - dw / 2 - 0.06, ly, lz, fr));
  meshes.push(addBox(parent, scene, `${id}_dfr_r`, 0.1, dh + 0.2, 0.14, lx + dw / 2 + 0.06, ly, lz, fr));
  meshes.push(addBox(parent, scene, `${id}_dfr_t`, dw + 0.22, 0.12, 0.14, lx, ly + dh / 2 + 0.06, lz, fr));
  meshes.push(addBox(parent, scene, `${id}_door`, dw, dh, 0.1, lx, ly, lz + 0.02, M.door(scene)));
  meshes.push(addBox(parent, scene, `${id}_step1`, dw + 0.5, 0.12, dz, lx, 0.06, lz + dz / 2, M.concrete(scene)));
  meshes.push(addBox(parent, scene, `${id}_step2`, dw + 0.7, 0.12, dz + 0.15, lx, -0.06, lz + dz / 2 + 0.2, M.concrete(scene)));
}

function roofCap(parent, scene, id, meshes, w, d, y, roofMat, trimMat, overhang = 0.45) {
  const rf = addBox(parent, scene, `${id}_roof`, w + overhang, 1.35, d + overhang * 0.85, 0, y, 0, roofMat);
  rf.rotation.z = 0.22;
  meshes.push(rf);
  meshes.push(addBox(parent, scene, `${id}_roof_oh_f`, w + overhang + 0.15, 0.18, 0.35, 0, y + 0.35, d / 2 + overhang * 0.4, trimMat));
  meshes.push(addBox(parent, scene, `${id}_roof_oh_b`, w + overhang + 0.15, 0.18, 0.35, 0, y + 0.35, -d / 2 - overhang * 0.4, trimMat));
}

function rubblePile(parent, scene, id, meshes, cx, cz, spread, count, mat) {
  for (let i = 0; i < count; i += 1) {
    const m = addBox(parent, scene, `${id}_rp${i}`, 0.25 + (i % 3) * 0.12, 0.2 + (i % 2) * 0.15,
      0.22 + (i % 4) * 0.1, cx + (i % 5 - 2) * spread * 0.35, 0.12 + (i % 3) * 0.08,
      cz + (Math.floor(i / 5) % 3 - 1) * spread * 0.4, mat);
    m.rotation.y = i * 0.55;
    meshes.push(m);
  }
}

function helpLetterBoxes(parent, scene, id, meshes, roofY) {
  const wt = M.white(scene);
  const red = solidMat(scene, 'help_r', ...rgb('#c62828'));
  const glyphs = [
    { x: -1.35, bars: [[0, 0.35, 0.12, 0.7], [-0.22, 0, 0.12, 0.7], [0.22, 0, 0.12, 0.7], [0, 0.35, 0.55, 0.12]] },
    { x: -0.45, bars: [[0, 0.28, 0.12, 0.55], [-0.22, 0, 0.12, 0.55], [0.22, 0, 0.12, 0.55], [0, 0.08, 0.55, 0.12]] },
    { x: 0.45, bars: [[-0.2, 0.28, 0.12, 0.55], [0, 0.28, 0.55, 0.12], [0.2, 0, 0.12, 0.55]] },
    { x: 1.35, bars: [[-0.2, 0.28, 0.12, 0.55], [0, 0.08, 0.55, 0.12], [0.2, 0.28, 0.12, 0.55]] },
  ];
  glyphs.forEach((g, gi) => {
    g.bars.forEach((b, bi) => {
      meshes.push(addBox(parent, scene, `${id}_hl${gi}_${bi}`, b[2], b[3], 0.32, g.x + b[0], roofY + 0.5 + b[1], 0.12,
        gi === 0 ? red : wt));
    });
  });
}

function windowGrid(parent, scene, prefix, meshes, w, d, storyH, stories, face = 'f') {
  const cols = Math.max(2, Math.floor(w / 2.1));
  for (let f = 0; f < stories; f += 1) {
    const ly = storyH * f + storyH * 0.55;
    for (let c = 0; c < cols; c += 1) {
      const lx = -w / 2 + (c + 0.75) * (w / cols);
      const z = face === 'f' ? d / 2 + 0.05 : -d / 2 - 0.05;
      windowFramed(parent, scene, `${prefix}_${f}_${c}`, meshes, lx, ly, z, face, 0.52, 0.68);
    }
  }
}

function addBalcony(parent, scene, id, meshes, lx, ly, lz, bw, bd, railMat, slabMat) {
  meshes.push(addBox(parent, scene, `${id}_bal_slab`, bw, 0.14, bd, lx, ly, lz, slabMat));
  meshes.push(addBox(parent, scene, `${id}_bal_rail_f`, bw, 0.55, 0.08, lx, ly + 0.28, lz + bd / 2, railMat));
  meshes.push(addBox(parent, scene, `${id}_bal_rail_l`, 0.08, 0.55, bd, lx - bw / 2, ly + 0.28, lz, railMat));
  meshes.push(addBox(parent, scene, `${id}_bal_rail_r`, 0.08, 0.55, bd, lx + bw / 2, ly + 0.28, lz, railMat));
}

function awningStriped(parent, scene, id, meshes, w, y, z, awningMat) {
  meshes.push(addBox(parent, scene, `${id}_awn`, w * 0.78, 0.38, 0.55, 0, y, z, awningMat));
  const stripe = solidMat(scene, 'strp', ...rgb('#f5f0e8'));
  for (let i = 0; i < 5; i += 1) {
    meshes.push(addBox(parent, scene, `${id}_st${i}`, w * 0.76 / 5, 0.08, 0.58,
      -w * 0.38 + (i + 0.5) * (w * 0.76 / 5), y + 0.14, z + 0.02, i % 2 ? stripe : awningMat));
  }
}

function makeApt(parent, scene, id, meshes, bodyMat, trimMat, stories, w, d, storyH, opts = {}) {
  const totalH = stories * storyH;
  meshes.push(addBox(parent, scene, `${id}_body`, w, totalH, d, 0, totalH / 2, 0, bodyMat));
  foundationSkirt(parent, scene, id, meshes, w, d, 0.18, M.concrete(scene));
  meshes.push(addBox(parent, scene, `${id}_roof`, w + 0.2, 0.3, d + 0.2, 0, totalH + 0.15, 0, trimMat));
  meshes.push(addBox(parent, scene, `${id}_ledge`, w + 0.35, 0.22, d + 0.35, 0, totalH + 0.35, 0, trimMat));
  windowGrid(parent, scene, id, meshes, w, d, storyH, stories, 'f');
  windowGrid(parent, scene, `${id}_bk`, meshes, w * 0.9, d, storyH, stories, 'b');
  const rail = M.metal(scene);
  const slab = M.concrete(scene);
  for (let f = 1; f < stories; f += 2) {
    addBalcony(parent, scene, `${id}_bal${f}`, meshes, -w / 4, storyH * f + 0.2, d / 2 + 0.55, 2.4, 0.9, rail, slab);
    if (f + 1 < stories) {
      addBalcony(parent, scene, `${id}_bal${f}a`, meshes, w / 4, storyH * f + 0.2, d / 2 + 0.55, 2.0, 0.85, rail, slab);
    }
  }
  meshes.push(addBox(parent, scene, `${id}_canopy`, 3.2, 0.2, 1.4, 0, 2.6, d / 2 + 0.85, trimMat));
  [[-1.4, 1.3], [1.4, 1.3]].forEach(([px, py], i) => {
    meshes.push(addCyl(parent, scene, `${id}_can_post${i}`, 2.5, 0.12, px, py, d / 2 + 0.5, rail, 6));
  });
  doorFramed(parent, scene, `${id}_entry`, meshes, 0, 1.0, d / 2 + 0.04, 0.35);
  [[-w / 3, 0], [w / 3, -0.3]].forEach(([ax, az], i) => {
    meshes.push(addBox(parent, scene, `${id}_ac${i}`, 0.9, 0.55, 0.7, ax, totalH + 0.55, az, M.metal(scene)));
  });
  gutters(parent, scene, id, meshes, w, d, totalH + 0.5, M.metal(scene));
  if (opts.stairwell) {
    const sw = 2.0;
    const extra = storyH * 1.15;
    meshes.push(addBox(parent, scene, `${id}_stair`, sw, totalH + extra, sw, w / 2 - sw / 2 + 0.15, (totalH + extra) / 2, 0, bodyMat));
    for (let f = 0; f < stories; f += 1) {
      meshes.push(addBox(parent, scene, `${id}_ladd${f}`, 0.08, storyH * 0.85, 0.08, w / 2 - 0.35, storyH * f + storyH * 0.45, sw / 2, rail));
      meshes.push(addBox(parent, scene, `${id}_lrun${f}`, 0.65, 0.08, 0.08, w / 2 - 0.55, storyH * f + storyH * 0.25, sw / 2, rail));
    }
  }
  if (opts.topTrim) {
    meshes.push(addBox(parent, scene, `${id}_cap`, w, 0.4, d, 0, totalH + 0.55, 0, M.white(scene)));
  }
}

function makeHouse(parent, scene, id, meshes, wallMat, roofMat, help = false) {
  const w = 5.5;
  const d = 5;
  const bh = 2.6;
  meshes.push(addBox(parent, scene, `${id}_body`, w, bh, d, 0, bh / 2, 0, wallMat));
  foundationSkirt(parent, scene, id, meshes, w, d, 0.18, M.concrete(scene));
  roofCap(parent, scene, id, meshes, w, d, bh + 0.55, roofMat, M.trim(scene));
  gutters(parent, scene, id, meshes, w, d, bh + 0.25, M.metal(scene));
  meshes.push(addCyl(parent, scene, `${id}_chim`, 1.6, 0.55, w / 2 - 0.9, bh + 1.2, -d / 3, solidMat(scene, 'chim', ...rgb('#5a5048')), 6));
  meshes.push(addBox(parent, scene, `${id}_chim_cap`, 0.75, 0.15, 0.75, w / 2 - 0.9, bh + 2.05, -d / 3, M.trim(scene)));
  doorFramed(parent, scene, id, meshes, 0, 0.85, d / 2 + 0.04, 0.4);
  windowFramed(parent, scene, `${id}_wl`, meshes, -1.4, 1.5, d / 2 + 0.05, 'f', 0.68, 0.68);
  windowFramed(parent, scene, `${id}_wr`, meshes, 1.4, 1.5, d / 2 + 0.05, 'f', 0.68, 0.68);
  windowFramed(parent, scene, `${id}_ws`, meshes, 0, 1.45, -d / 2 - 0.05, 'b', 0.55, 0.55);
  if (help === 'letters') helpLetterBoxes(parent, scene, id, meshes, bh + 1.0);
}

function makeShop(parent, scene, id, meshes, wallMat, awningMat, signHex, w, d, h, awningW = 0.35) {
  meshes.push(addBox(parent, scene, `${id}_body`, w, h, d, 0, h / 2, 0, wallMat));
  foundationSkirt(parent, scene, id, meshes, w, d, 0.18, M.concrete(scene));
  meshes.push(addBox(parent, scene, `${id}_roof`, w + 0.25, 0.25, d + 0.25, 0, h + 0.12, 0, M.trim(scene)));
  meshes.push(addBox(parent, scene, `${id}_lip`, w + 0.8, 0.14, 0.55, 0, 0.07, d / 2 + 0.55, M.concrete(scene)));
  const gw = w * 0.58;
  meshes.push(addBox(parent, scene, `${id}_store_gl`, gw, h * 0.62, 0.12, 0, h * 0.38, d / 2 + 0.06, M.glass(scene)));
  meshes.push(addBox(parent, scene, `${id}_store_fr_t`, gw + 0.16, 0.1, 0.14, 0, h * 0.72, d / 2 + 0.06, M.frame(scene)));
  meshes.push(addBox(parent, scene, `${id}_store_fr_b`, gw + 0.16, 0.1, 0.14, 0, h * 0.06, d / 2 + 0.06, M.frame(scene)));
  awningStriped(parent, scene, id, meshes, w, h * 0.74, d / 2 + 0.22, awningMat);
  meshes.push(addBox(parent, scene, `${id}_sign_bd`, 2.4, 0.65, 0.12, 0, h + 0.45, d / 2 + 0.1, M.trim(scene)));
  meshes.push(addBox(parent, scene, `${id}_sign_pn`, 2.0, 0.45, 0.1, 0, h + 0.45, d / 2 + 0.18, solidMat(scene, 'sign', ...rgb(signHex))));
  doorFramed(parent, scene, `${id}_dr`, meshes, gw / 2 + 0.65, 1.0, d / 2 + 0.04, 0.3, 1.0, 2.0);
  meshes.push(addBox(parent, scene, `${id}_hvac`, 1.4, 0.7, 1.0, w / 3, h + 0.45, 0, M.metal(scene)));
  meshes.push(addCyl(parent, scene, `${id}_hvac_fan`, 0.25, 0.5, w / 3, h + 0.85, 0, M.metal(scene), 8));
}

function makeTrailer(parent, scene, id, meshes, bodyMat, accentMat, len, diner = false) {
  const w = 2.2;
  const h = 2.0;
  meshes.push(addBox(parent, scene, `${id}_body`, w, h, len, 0, h / 2 + 0.35, 0, bodyMat));
  meshes.push(addBox(parent, scene, `${id}_roof`, w + 0.15, 0.18, len + 0.1, 0, h + 0.42, 0, accentMat));
  meshes.push(addBox(parent, scene, `${id}_hitch`, 0.5, 0.25, 0.6, 0, 0.4, -len / 2 - 0.35, M.metal(scene)));
  if (diner) {
    meshes.push(addBox(parent, scene, `${id}_sign`, 1.6, 0.5, 0.4, 0, h + 0.75, len / 2 - 0.3, accentMat));
    meshes.push(addBox(parent, scene, `${id}_wrap`, w + 0.4, 0.25, len * 0.7, 0, h + 0.1, len / 2 - 0.15, accentMat));
    awningStriped(parent, scene, `${id}_dn`, meshes, w + 0.5, h + 0.05, len / 2 - 0.1, accentMat);
  }
  [[-w / 2 + 0.2, 0.32, len / 2 - 0.3], [w / 2 - 0.2, 0.32, len / 2 - 0.3],
    [-w / 2 + 0.2, 0.32, -len / 2 + 0.3], [w / 2 - 0.2, 0.32, -len / 2 + 0.3]].forEach(([x, y, z], i) => {
    meshes.push(addBox(parent, scene, `${id}_wh${i}`, 0.35, 0.35, 0.35, x, y, z, M.wheel(scene)));
  });
}

function makeFoundation(parent, scene, id, meshes, w, d, seed) {
  meshes.push(addBox(parent, scene, `${id}_slab`, w, 0.35, d, 0, 0.18, 0, M.concrete(scene)));
  const stubs = [
    [-w / 2 + 0.5, 1.2, d / 2 - 0.4, 0.45, 2.4, 0.4],
    [w / 2 - 0.8, 0.75, -d / 2 + 0.5, 0.5, 1.5, 0.45],
    [-w / 3, 1.8, -d / 2 + 0.35, 0.4, 3.6, 0.38],
    [w / 4, 0.55, d / 3, 0.35, 1.1, 0.35],
  ];
  stubs.forEach(([x, y, z, sw, sh, sd], i) => {
    meshes.push(addBox(parent, scene, `${id}_stub${i}`, sw, sh, sd, x, y, z, M.concrete(scene)));
  });
  rubblePile(parent, scene, id, meshes, seed[0] * 0.3, seed[1] * 0.3, 1.2, 14, M.debris(scene));
  rubblePile(parent, scene, `${id}_r2`, meshes, seed[2] * 0.25, seed[3] * 0.25, 1.0, 10, M.debris(scene));
  [[seed[0], seed[1]], [seed[2], seed[3]], [seed[4], seed[5]], [seed[6], seed[7]]].forEach(([x, z], i) => {
    meshes.push(addCyl(parent, scene, `${id}_rebar${i}`, 0.9 + (i % 2) * 0.4, 0.08, x, 0.55, z,
      solidMat(scene, 'rebar', ...rgb('#8a4038')), 6));
  });
}

function archedWindow(parent, scene, id, meshes, lx, ly, lz, scale = 1) {
  const fr = M.frame(scene);
  meshes.push(addBox(parent, scene, `${id}_arch_base`, 0.9 * scale, 1.1 * scale, 0.12, lx, ly - 0.15, lz, M.glassDark(scene)));
  meshes.push(addBox(parent, scene, `${id}_arch_l`, 0.1, 0.55 * scale, 0.14, lx - 0.42 * scale, ly + 0.45, lz, fr));
  meshes.push(addBox(parent, scene, `${id}_arch_r`, 0.1, 0.55 * scale, 0.14, lx + 0.42 * scale, ly + 0.45, lz, fr));
  meshes.push(addBox(parent, scene, `${id}_arch_top`, 0.95 * scale, 0.12, 0.14, lx, ly + 0.75 * scale, lz, fr));
}

function makeChurch(parent, scene, id, meshes) {
  const hallW = 6;
  const hallD = 10;
  const hallH = 3.5;
  const white = M.white(scene);
  const roof = solidMat(scene, 'chr_rf', ...rgb('#4a4a48'));
  meshes.push(addBox(parent, scene, `${id}_hall`, hallW, hallH, hallD, 0, hallH / 2, 0, white));
  foundationSkirt(parent, scene, id, meshes, hallW, hallD, 0.18, M.concrete(scene));
  roofCap(parent, scene, id, meshes, hallW, hallD, hallH + 0.45, roof, M.trim(scene), 0.35);
  meshes.push(addBox(parent, scene, `${id}_steeple`, 1.35, 7.5, 1.35, 0, hallH + 4.0, -hallD / 2 + 1.5, white));
  meshes.push(addBox(parent, scene, `${id}_steeple_mid`, 1.6, 0.5, 1.6, 0, hallH + 7.8, -hallD / 2 + 1.5, roof));
  meshes.push(addBox(parent, scene, `${id}_steeple_cap`, 1.9, 0.45, 1.9, 0, hallH + 8.2, -hallD / 2 + 1.5, roof));
  const cross = solidMat(scene, 'cross', ...rgb('#2a2a2a'));
  meshes.push(addBox(parent, scene, `${id}_cross_v`, 0.12, 1.0, 0.12, 0, hallH + 8.65, -hallD / 2 + 1.5, cross));
  meshes.push(addBox(parent, scene, `${id}_cross_h`, 0.6, 0.12, 0.12, 0, hallH + 8.85, -hallD / 2 + 1.5, cross));
  archedWindow(parent, scene, `${id}_aw_l`, meshes, -1.8, 2.0, hallD / 2 + 0.06);
  archedWindow(parent, scene, `${id}_aw_r`, meshes, 1.8, 2.0, hallD / 2 + 0.06);
  archedWindow(parent, scene, `${id}_aw_c`, meshes, 0, 2.2, -hallD / 2 - 0.06, 1.1);
  meshes.push(addBox(parent, scene, `${id}_step_wide`, 3.5, 0.15, 1.0, 0, 0.08, hallD / 2 + 0.65, M.concrete(scene)));
  meshes.push(addBox(parent, scene, `${id}_step_mid`, 3.0, 0.15, 0.9, 0, -0.08, hallD / 2 + 0.5, M.concrete(scene)));
  doorFramed(parent, scene, `${id}_dr_l`, meshes, -0.55, 1.05, hallD / 2 + 0.04, 0.35, 0.85, 2.0);
  doorFramed(parent, scene, `${id}_dr_r`, meshes, 0.55, 1.05, hallD / 2 + 0.04, 0.35, 0.85, 2.0);
  gutters(parent, scene, id, meshes, hallW, hallD, hallH + 0.2, M.metal(scene));
}

const SHOP_CFG = {
  bld_shop_grocery: { wall: '#c4b89a', awning: '#c62828', sign: '#2e7d32', w: 8, d: 6, h: 3.2 },
  bld_shop_diner: { wall: '#d4a574', awning: '#e65100', sign: '#fdd835', w: 7.5, d: 5.5, h: 3.0, awningW: 0.45 },
  bld_shop_donut: { wall: '#f5e6c8', awning: '#ff69b4', sign: '#8e24aa', w: 6.5, d: 5, h: 2.8 },
  bld_shop_gas: { wall: '#e0e0d8', awning: '#1565c0', sign: '#e65100', w: 7, d: 5, h: 2.6 },
  bld_shop_hardware: { wall: '#8d6e4c', awning: '#fdd835', sign: '#37474f', w: 7, d: 5.5, h: 3.0 },
  bld_shop_pharmacy: { wall: '#e8f0f8', awning: '#43a047', sign: '#c62828', w: 6.5, d: 5, h: 2.8 },
  bld_shop_bar: { wall: '#5d4037', awning: '#7b1fa2', sign: '#ffc107', w: 6, d: 5, h: 3.0 },
  bld_shop_laundry: { wall: '#b0bec5', awning: '#00838f', sign: '#ffffff', w: 6.5, d: 5, h: 2.8 },
};

const HOUSE_CFG = {
  bld_house_a: { wall: '#5c7a9e', roof: '#3d5a73' },
  bld_house_b: { wall: '#a0524a', roof: '#6d3830', help: 'letters' },
  bld_house_c: { wall: '#d4a843', roof: '#9a7820' },
  bld_house_d: { wall: '#6b8e6b', roof: '#456845', help: 'letters' },
  bld_house_e: { wall: '#8b7d9c', roof: '#5c4f6e' },
};

export const RESIDENTIAL_IDS = [
  'bld_apt_green', 'bld_apt_red', 'bld_apt_brown',
  'bld_house_a', 'bld_house_b', 'bld_house_c', 'bld_house_d', 'bld_house_e',
  'bld_shop_grocery', 'bld_shop_diner', 'bld_shop_donut', 'bld_shop_gas',
  'bld_shop_hardware', 'bld_shop_pharmacy', 'bld_shop_bar', 'bld_shop_laundry',
  'bld_church', 'bld_food_trailer', 'bld_diner_trailer',
  'bld_foundation_a', 'bld_foundation_b', 'bld_foundation_c',
];

export function buildResidential(scene, id, x, z, yaw = 0) {
  const root = rootAt(scene, id, x, z, yaw);
  const meshes = [];

  if (id === 'bld_apt_green') {
    makeApt(root, scene, id, meshes, solidMat(scene, 'apt_g', ...rgb('#4a6b4a')),
      M.trim(scene), 4, 9, 8, 3.0);
  } else if (id === 'bld_apt_red') {
    makeApt(root, scene, id, meshes, solidMat(scene, 'apt_r', ...rgb('#8b4513')),
      M.white(scene), 3, 9, 8, 3.0, { topTrim: true });
  } else if (id === 'bld_apt_brown') {
    makeApt(root, scene, id, meshes, solidMat(scene, 'apt_b', ...rgb('#a08060')),
      M.trim(scene), 4, 9, 8, 2.8, { stairwell: true });
  } else if (HOUSE_CFG[id]) {
    const c = HOUSE_CFG[id];
    makeHouse(root, scene, id, meshes,
      solidMat(scene, `hw_${id}`, ...rgb(c.wall)),
      solidMat(scene, `hr_${id}`, ...rgb(c.roof)),
      c.help || false);
  } else if (SHOP_CFG[id]) {
    const c = SHOP_CFG[id];
    makeShop(root, scene, id, meshes,
      solidMat(scene, `sw_${id}`, ...rgb(c.wall)),
      solidMat(scene, `sa_${id}`, ...rgb(c.awning)),
      c.sign, c.w, c.d, c.h, c.awningW);
  } else if (id === 'bld_church') {
    makeChurch(root, scene, id, meshes);
  } else if (id === 'bld_food_trailer') {
    makeTrailer(root, scene, id, meshes,
      solidMat(scene, 'ft_b', ...rgb('#c62828')),
      solidMat(scene, 'ft_a', ...rgb('#fdd835')), 5.5, false);
  } else if (id === 'bld_diner_trailer') {
    makeTrailer(root, scene, id, meshes,
      solidMat(scene, 'dt_b', ...rgb('#e0e0d8')),
      solidMat(scene, 'dt_a', ...rgb('#e65100')), 6.5, true);
  } else if (id === 'bld_foundation_a') {
    makeFoundation(root, scene, id, meshes, 7, 7,
      [-2.5, 2.2, 1.8, -1.5, 2.8, 1.2, -0.5, 2.5]);
  } else if (id === 'bld_foundation_b') {
    makeFoundation(root, scene, id, meshes, 8, 6,
      [2.5, 1.8, -2, 2.5, 0.5, -2.2, 1.2, 1.0]);
  } else if (id === 'bld_foundation_c') {
    makeFoundation(root, scene, id, meshes, 6.5, 8,
      [-1.5, -2.5, 2, -2.8, -1, 2.8, -0.8, -2]);
  } else {
    meshes.push(addBox(root, scene, `${id}_stub`, 2, 2, 2, 0, 1, 0,
      solidMat(scene, 'stub', 0.5, 0.5, 0.5)));
  }

  return fin(root, id, meshes);
}