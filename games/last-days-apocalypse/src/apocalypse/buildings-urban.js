/**
 * Panels 5–6 — ruined urban / intact city procedural buildings.
 */

import { Color3 } from '../../vendor/babylon-lda.js';
import {
  solidMat, rootAt, addBox, addCyl, addSphere, rgb,
} from './helpers.js';

function fin(root, id, meshes) {
  return { root, id, meshes };
}

function rubblePile(parent, scene, id, meshes, cx, cz, spread, count, mat) {
  for (let i = 0; i < count; i += 1) {
    const m = addBox(parent, scene, `${id}_rp${i}`, 0.28 + (i % 3) * 0.14, 0.22 + (i % 2) * 0.18,
      0.25 + (i % 4) * 0.12, cx + (i % 5 - 2) * spread * 0.4, 0.14 + (i % 3) * 0.1,
      cz + (Math.floor(i / 5) % 3 - 1) * spread * 0.45, mat);
    m.rotation.y = i * 0.7;
    meshes.push(m);
  }
}

function rubbleCone(parent, scene, id, meshes, x, z, mat, layers = 4) {
  for (let i = 0; i < layers; i += 1) {
    const s = 1.0 - i * 0.18;
    meshes.push(addBox(parent, scene, `${id}_cone${i}`, 1.2 * s, 0.28, 1.0 * s, x, 0.16 + i * 0.22, z, mat));
  }
}

function windowGrid(parent, scene, id, meshes, w, d, h, stories, winMat, frameMat, faceZ = true) {
  const sh = h / stories;
  const cols = Math.max(2, Math.floor(w / 1.85));
  for (let f = 0; f < stories; f += 1) {
    const ly = sh * f + sh * 0.55;
    for (let c = 0; c < cols; c += 1) {
      const lx = -w / 2 + (c + 0.65) * (w / cols);
      const name = `${id}_wg${f}_${c}`;
      if (faceZ) {
        meshes.push(addBox(parent, scene, `${name}_fr`, 0.58, 0.72, 0.1, lx, ly, d / 2 + 0.04, frameMat));
        meshes.push(addBox(parent, scene, name, 0.46, 0.58, 0.08, lx, ly, d / 2 + 0.08, winMat));
      } else {
        meshes.push(addBox(parent, scene, name, 0.08, 0.58, 0.46, w / 2 + 0.08, ly, lx, winMat));
      }
    }
  }
}

function addBalcony(parent, scene, id, meshes, lx, ly, lz, bw, railMat, slabMat) {
  meshes.push(addBox(parent, scene, `${id}_bal_s`, bw, 0.12, 0.85, lx, ly, lz, slabMat));
  meshes.push(addBox(parent, scene, `${id}_bal_rf`, bw, 0.5, 0.08, lx, ly + 0.26, lz + 0.42, railMat));
}

function roofCap(parent, scene, id, meshes, w, d, y, capMat, extras = {}) {
  meshes.push(addBox(parent, scene, `${id}_cap`, w + 0.25, 0.35, d + 0.25, 0, y, 0, capMat));
  if (extras.antenna) {
    meshes.push(addCyl(parent, scene, `${id}_ant`, 3.5, 0.12, 0, y + 2.0, 0, extras.antenna, 6));
    meshes.push(addBox(parent, scene, `${id}_ant_dish`, 0.6, 0.08, 0.6, 0, y + 3.6, 0, extras.antenna));
  }
  if (extras.acCount) {
    for (let i = 0; i < extras.acCount; i += 1) {
      meshes.push(addBox(parent, scene, `${id}_ac${i}`, 0.85, 0.5, 0.65, -w / 4 + i * 1.3, y + 0.35, (i % 2) * 1.2 - 0.6,
        solidMat(scene, 'ac', ...rgb('#8a8a88'))));
    }
  }
}

function ruinedEdges(parent, scene, id, meshes, w, h, d, chunkMat, slabMat) {
  const corners = [
    [w / 2 - 0.4, h * 0.35, d / 2 - 0.4, 1.3, 1.1, 1.0],
    [-w / 2 + 0.5, h * 0.25, d / 2 - 0.3, 1.0, 0.9, 0.95],
    [w / 2 - 0.3, h * 0.2, -d / 2 + 0.5, 1.15, 0.85, 1.05],
    [-w / 2 + 0.35, h * 0.4, -d / 2 + 0.35, 0.95, 1.2, 0.9],
  ];
  corners.forEach(([x, y, z, cw, ch, cd], i) => {
    meshes.push(addBox(parent, scene, `${id}_ch${i}`, cw, ch, cd, x, y, z, chunkMat));
  });
  const floorCount = Math.max(2, Math.floor(h / 4));
  for (let f = 1; f <= floorCount; f += 1) {
    const fy = (h / floorCount) * f;
    meshes.push(addBox(parent, scene, `${id}_slab${f}`, w * 0.7, 0.18, d * 0.65, w / 6, fy, 0, slabMat));
  }
}

function hangingRebar(parent, scene, id, meshes, positions, mat) {
  positions.forEach(([x, y, z, len], i) => {
    meshes.push(addCyl(parent, scene, `${id}_rbar${i}`, len, 0.09, x, y + len / 2, z, mat, 6));
  });
}

function makeRuinedTower(parent, scene, id, meshes, w, d, h, stories, wallHex, hospital = false) {
  const wall = solidMat(scene, `rw_${id}`, ...rgb(wallHex));
  const slab = solidMat(scene, `sl_${id}`, ...rgb('#7a7874'));
  const chunk = solidMat(scene, `ch_${id}`, ...rgb('#4a4844'));
  const win = solidMat(scene, `wn_${id}`, ...rgb('#3a3835'));
  const fr = solidMat(scene, `fr_${id}`, ...rgb('#3a3830'));
  const rebar = solidMat(scene, `rb_${id}`, ...rgb('#8a4038'));
  meshes.push(addBox(parent, scene, `${id}_core`, w, h, d, 0, h / 2, 0, wall));
  const gap = 2.5;
  meshes.push(addBox(parent, scene, `${id}_gap_f`, gap, h * 0.65, 0.18, w / 2 - gap / 2, h * 0.35, d / 2 - 0.2, slab));
  meshes.push(addBox(parent, scene, `${id}_gap_s`, 0.18, h * 0.55, gap, w / 2 - 0.3, h * 0.3, d / 2 - gap / 2, slab));
  ruinedEdges(parent, scene, id, meshes, w, h, d, chunk, slab);
  windowGrid(parent, scene, id, meshes, w * 0.88, d, h * 0.92, stories, win, fr);
  rubblePile(parent, scene, id, meshes, 0, d / 2 - 0.5, 1.5, 10, solidMat(scene, 'rubble', ...rgb('#5a5550')));
  rubbleCone(parent, scene, `${id}_rc1`, meshes, -w / 3, -d / 3, chunk, 5);
  rubbleCone(parent, scene, `${id}_rc2`, meshes, w / 4, d / 3, chunk, 4);
  hangingRebar(parent, scene, id, meshes, [
    [w / 2 - 0.5, h * 0.5, d / 2 - 0.15, 1.8],
    [w / 2 - 1.2, h * 0.25, d / 2 - 0.4, 2.4],
    [-w / 2 + 0.6, h * 0.6, -d / 2 + 0.2, 1.5],
  ], rebar);
  if (hospital) {
    const cross = solidMat(scene, 'hosp_x', ...rgb('#c62828'));
    meshes.push(addBox(parent, scene, `${id}_cross_v`, 0.25, 1.5, 0.2, -w / 2 + 1.5, h - 1.0, d / 2 + 0.15, cross));
    meshes.push(addBox(parent, scene, `${id}_cross_h`, 1.4, 0.25, 0.2, -w / 2 + 1.5, h - 0.55, d / 2 + 0.15, cross));
    meshes.push(addBox(parent, scene, `${id}_hbox`, 1.3, 1.0, 0.38, w / 2 - 1.4, h * 0.68, d / 2 + 0.18,
      solidMat(scene, 'h_w', ...rgb('#e8e8e0'))));
    meshes.push(addBox(parent, scene, `${id}_hmark_v`, 0.18, 0.55, 0.1, w / 2 - 1.4, h * 0.68, d / 2 + 0.32, cross));
    meshes.push(addBox(parent, scene, `${id}_hmark_h`, 0.45, 0.18, 0.1, w / 2 - 1.4, h * 0.68, d / 2 + 0.32, cross));
  }
}

function makeIntactTower(parent, scene, id, meshes, w, d, h, stories, wallHex, accent = null) {
  const wall = solidMat(scene, `iw_${id}`, ...rgb(wallHex));
  const win = solidMat(scene, `iwn_${id}`, ...rgb('#5a6a7a'));
  const fr = solidMat(scene, `ifr_${id}`, ...rgb('#c8c4bc'));
  const cap = solidMat(scene, 'cap', ...rgb('#d8d4cc'));
  meshes.push(addBox(parent, scene, `${id}_tower`, w, h, d, 0, h / 2, 0, wall));
  meshes.push(addBox(parent, scene, `${id}_base_plt`, w + 1.2, 0.18, d + 1.0, 0, 0.09, d / 2 + 0.6, cap));
  meshes.push(addCyl(parent, scene, `${id}_plt_post0`, 0.35, 0.22, -w / 3, 0.25, d / 2 + 0.5, fr, 6));
  meshes.push(addCyl(parent, scene, `${id}_plt_post1`, 0.35, 0.22, w / 3, 0.25, d / 2 + 0.5, fr, 6));
  windowGrid(parent, scene, id, meshes, w, d, h, stories, win, fr);
  windowGrid(parent, scene, `${id}_bk`, meshes, w * 0.85, d, h, stories, win, fr, false);
  roofCap(parent, scene, id, meshes, w, d, h + 0.15, cap, {
    antenna: solidMat(scene, 'ant', ...rgb('#5a5a58')),
    acCount: 3,
  });
  if (accent) {
    meshes.push(addBox(parent, scene, `${id}_acc`, w * 0.35, h * 0.14, 0.22, 0, h * 0.86, d / 2 + 0.12,
      solidMat(scene, 'acc', ...rgb(accent))));
  }
}

function waterTower(parent, scene, id, meshes, clean) {
  const leg = solidMat(scene, 'leg', ...rgb(clean ? '#6a6a68' : '#4a4844'));
  const tank = solidMat(scene, 'tank', ...rgb(clean ? '#b8c4d0' : '#8a8580'));
  [[-1.5, 4, -1.5], [1.5, 4, -1.5], [-1.5, 4, 1.5], [1.5, 4, 1.5]].forEach(([x, y, z], i) => {
    meshes.push(addCyl(parent, scene, `${id}_leg${i}`, 8, 0.35, x, y, z, leg, 6));
    meshes.push(addBox(parent, scene, `${id}_brace${i}`, 0.12, 0.12, 1.4, x * 0.5, 5.5, z * 0.5, leg));
  });
  meshes.push(addSphere(parent, scene, `${id}_tank`, 4.5, 0, 9.5, 0, tank, 8));
  meshes.push(addCyl(parent, scene, `${id}_tank_base`, 0.5, 4.8, 0, 7.2, 0, tank, 10));
  if (!clean) {
    rubblePile(parent, scene, id, meshes, 0, 0, 2.0, 8, solidMat(scene, 'rubble', ...rgb('#5a5550')));
  }
}

function pylon(parent, scene, id, meshes, clean) {
  const m = solidMat(scene, 'pyl', ...rgb(clean ? '#7a7a78' : '#5a5854'));
  meshes.push(addBox(parent, scene, `${id}_base`, 0.85, 14, 0.85, 0, 7, 0, m));
  meshes.push(addBox(parent, scene, `${id}_arm_l`, 5.2, 0.35, 0.38, -2.6, 12, 0, m));
  meshes.push(addBox(parent, scene, `${id}_arm_r`, 5.2, 0.35, 0.38, 2.6, 12, 0, m));
  meshes.push(addBox(parent, scene, `${id}_brace1`, 0.22, 4.2, 0.22, -2, 10, 0, m));
  meshes.push(addBox(parent, scene, `${id}_brace2`, 0.22, 4.2, 0.22, 2, 10, 0, m));
  meshes.push(addCyl(parent, scene, `${id}_ins0`, 0.4, 0.35, -4.5, 12, 0, solidMat(scene, 'ins', ...rgb('#8a2820')), 8));
  meshes.push(addCyl(parent, scene, `${id}_ins1`, 0.4, 0.35, 4.5, 12, 0, solidMat(scene, 'ins', ...rgb('#8a2820')), 8));
  if (!clean) rubblePile(parent, scene, id, meshes, 0, 1, 1.2, 5, solidMat(scene, 'rub', ...rgb('#5a5550')));
}

function silo(parent, scene, id, meshes, h, d, clean) {
  const body = solidMat(scene, 'silo', ...rgb(clean ? '#e8e6e0' : '#b8b4a8'));
  const top = solidMat(scene, 'dome', ...rgb(clean ? '#c0beb8' : '#969188'));
  meshes.push(addCyl(parent, scene, `${id}_body`, h, d, 0, h / 2, 0, body, 10));
  meshes.push(addSphere(parent, scene, `${id}_top`, d * 0.85, 0, h + d * 0.25, 0, top, 8));
  meshes.push(addCyl(parent, scene, `${id}_ladder`, h * 0.85, 0.08, d / 2 + 0.05, h / 2, 0, solidMat(scene, 'lad', ...rgb('#6a6a68')), 6));
  if (!clean) rubblePile(parent, scene, id, meshes, d / 2, 0, d * 0.5, 6, solidMat(scene, 'rub', ...rgb('#5a5550')));
}

function coolingTower(parent, scene, id, meshes) {
  const grey = solidMat(scene, 'cool', ...rgb('#b0aca4'));
  const rim = solidMat(scene, 'rim', ...rgb('#5a5854'));
  const lattice = solidMat(scene, 'lat', ...rgb('#6a6864'));
  meshes.push(addCyl(parent, scene, `${id}_shell`, 22, 16, 0, 11, 0, grey, 14));
  meshes.push(addCyl(parent, scene, `${id}_rim`, 0.85, 17.8, 0, 22.25, 0, rim, 14));
  meshes.push(addCyl(parent, scene, `${id}_walk`, 0.35, 17.2, 0, 22.0, 0, rim, 14));
  meshes.push(addCyl(parent, scene, `${id}_mouth`, -1.5, 11, 0, 21, 0, solidMat(scene, 'in', ...rgb('#3a3835')), 10));
  for (let i = 0; i < 8; i += 1) {
    const ang = (i / 8) * Math.PI * 2;
    const px = Math.cos(ang) * 9.5;
    const pz = Math.sin(ang) * 9.5;
    meshes.push(addBox(parent, scene, `${id}_lat${i}`, 0.18, 20, 0.18, px, 10, pz, lattice));
    meshes.push(addBox(parent, scene, `${id}_lat_h${i}`, 0.18, 0.18, 2.2, px, 8 + (i % 3) * 5, pz, lattice));
  }
}

function parkingStripes(parent, scene, id, meshes, cracked = false) {
  const yl = solidMat(scene, 'yl', ...rgb(cracked ? '#c0a818' : '#f0c020'));
  const crack = solidMat(scene, 'crk', ...rgb('#2a2825'));
  for (let i = 0; i < 6; i += 1) {
    meshes.push(addBox(parent, scene, `${id}_stripe${i}`, 0.25, 0.14, 3, -4 + i * 3, 0.08, -5, yl));
    if (cracked) {
      meshes.push(addBox(parent, scene, `${id}_crk${i}`, 0.08, 0.15, 1.2, -4 + i * 3 + 0.3, 0.085, -4.2, crack));
    }
  }
}

function hospitalMark(parent, scene, id, meshes, x, y, z, scale = 1) {
  const cross = solidMat(scene, 'hc', ...rgb('#c62828'));
  meshes.push(addBox(parent, scene, `${id}_hx_v`, 0.22 * scale, 1.4 * scale, 0.16, x, y, z, cross));
  meshes.push(addBox(parent, scene, `${id}_hx_h`, 1.1 * scale, 0.22 * scale, 0.16, x, y, z, cross));
  meshes.push(addBox(parent, scene, `${id}_h_leg_l`, 0.2 * scale, 0.65 * scale, 0.12, x - 0.32 * scale, y - 0.35 * scale, z, cross));
  meshes.push(addBox(parent, scene, `${id}_h_leg_r`, 0.65 * scale, 0.2 * scale, 0.12, x + 0.12 * scale, y - 0.35 * scale, z, cross));
}

export const URBAN_IDS = [
  'urb_cooling_tower',
  'urb_hospital_ruined_a', 'urb_hospital_ruined_b',
  'urb_office_ruined_a', 'urb_office_ruined_b',
  'urb_water_tower', 'urb_pylon', 'urb_silo_a', 'urb_silo_b',
  'urb_strip_mall', 'urb_parking_lot', 'urb_fountain_ruined', 'urb_park_bench_set',
  'urb_office_smashed_a', 'urb_office_smashed_b', 'urb_office_smashed_c',
  'urb_warehouse_ruined', 'urb_factory_shell', 'urb_bridge_ruin', 'urb_chimney_stack',
  'city_skyscraper_a', 'city_skyscraper_b', 'city_skyscraper_c',
  'city_office_a', 'city_office_b', 'city_office_c',
  'city_lighthouse', 'city_water_tower', 'city_pylon',
  'city_police', 'city_fire', 'city_hospital',
  'city_cafe', 'city_hotel', 'city_gas_station',
  'city_fountain', 'city_tent_a', 'city_tent_b', 'city_cabin',
  'city_bus_stop', 'city_bus_shelter', 'city_subway_entrance', 'city_parking_garage',
];

export function buildUrban(scene, id, x, z, yaw = 0) {
  const root = rootAt(scene, id, x, z, yaw);
  const meshes = [];
  const win = solidMat(scene, 'urb_win', ...rgb('#4a5058'));
  const fr = solidMat(scene, 'urb_fr', ...rgb('#6a6864'));

  if (id === 'urb_cooling_tower') {
    coolingTower(root, scene, id, meshes);
  } else if (id === 'urb_hospital_ruined_a') {
    makeRuinedTower(root, scene, id, meshes, 14, 12, 16, 5, '#8a8880', true);
  } else if (id === 'urb_hospital_ruined_b') {
    makeRuinedTower(root, scene, id, meshes, 12, 10, 12, 4, '#9a9488', true);
  } else if (id === 'urb_office_ruined_a') {
    makeRuinedTower(root, scene, id, meshes, 10, 10, 18, 6, '#7a7870');
  } else if (id === 'urb_office_ruined_b') {
    makeRuinedTower(root, scene, id, meshes, 9, 9, 14, 5, '#6e6c66');
  } else if (id === 'urb_water_tower') {
    waterTower(root, scene, id, meshes, false);
  } else if (id === 'urb_pylon') {
    pylon(root, scene, id, meshes, false);
  } else if (id === 'urb_silo_a') {
    silo(root, scene, id, meshes, 18, 5, false);
  } else if (id === 'urb_silo_b') {
    silo(root, scene, id, meshes, 14, 3.5, false);
  } else if (id === 'urb_strip_mall') {
    const wall = solidMat(scene, 'strip', ...rgb('#8a8478'));
    const roof = solidMat(scene, 'sr', ...rgb('#5a5850'));
    meshes.push(addBox(root, scene, `${id}_leg_a`, 24, 3.5, 8, -2, 1.75, 4, wall));
    meshes.push(addBox(root, scene, `${id}_leg_b`, 8, 3.5, 14, 10, 1.75, -2, wall));
    meshes.push(addBox(root, scene, `${id}_roof_a`, 24, 0.3, 8.5, -2, 3.6, 4, roof));
    meshes.push(addBox(root, scene, `${id}_roof_b`, 8.5, 0.3, 14, 10, 3.6, -2, roof));
    meshes.push(addBox(root, scene, `${id}_park`, 18, 0.12, 10, 2, 0.06, -5, solidMat(scene, 'asph', ...rgb('#3a3835'))));
    parkingStripes(root, scene, id, meshes, true);
    rubblePile(root, scene, id, meshes, 0, 0, 3.5, 12, solidMat(scene, 'rub', ...rgb('#5a5550')));
  } else if (id === 'urb_parking_lot') {
    const lot = solidMat(scene, 'lot', ...rgb('#3a3a38'));
    meshes.push(addBox(root, scene, `${id}_pad`, 18, 0.15, 14, 0, 0.08, 0, lot));
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 5; c += 1) {
        meshes.push(addBox(root, scene, `${id}_s${r}_${c}`, 0.2, 0.16, 2.2,
          -7 + c * 3.5, 0.09, -5 + r * 3.5, solidMat(scene, 'yls', ...rgb('#e0b820'))));
        if ((r + c) % 3 === 0) {
          meshes.push(addBox(root, scene, `${id}_cr${r}_${c}`, 0.06, 0.17, 0.9, -7 + c * 3.5 + 0.4, 0.09, -5 + r * 3.5,
            solidMat(scene, 'cr', ...rgb('#2a2825'))));
        }
      }
    }
  } else if (id === 'urb_fountain_ruined') {
    meshes.push(addCyl(root, scene, `${id}_bowl`, 0.8, 5.5, 0, 0.4, 0, solidMat(scene, 'fnt', ...rgb('#8a8880')), 10));
    meshes.push(addCyl(root, scene, `${id}_inner`, 1.2, 2, 0, 0.5, 0, solidMat(scene, 'fnt2', ...rgb('#6a6864')), 8));
    for (let i = 0; i < 4; i += 1) {
      const ang = i * Math.PI / 2;
      meshes.push(addBox(root, scene, `${id}_jg${i}`, 0.8, 1.2, 0.6,
        Math.cos(ang) * 1.8, 0.5, Math.sin(ang) * 1.8, solidMat(scene, 'jg', ...rgb('#5a5854'))));
    }
    rubblePile(root, scene, id, meshes, 0, 0, 2.5, 8, solidMat(scene, 'rub', ...rgb('#5a5550')));
  } else if (id === 'urb_park_bench_set') {
    const wood = solidMat(scene, 'bench', ...rgb('#6a5c48'));
    const metal = solidMat(scene, 'bmet', ...rgb('#4a4a48'));
    [[-1.2, 0], [1.2, 0]].forEach(([bx, bz], i) => {
      meshes.push(addBox(root, scene, `${id}_seat${i}`, 1.4, 0.12, 0.5, bx, 0.55, bz, wood));
      meshes.push(addBox(root, scene, `${id}_back${i}`, 1.4, 0.55, 0.1, bx, 0.82, bz + 0.22, wood));
      meshes.push(addBox(root, scene, `${id}_leg${i}a`, 0.08, 0.55, 0.5, bx - 0.6, 0.28, bz, metal));
      meshes.push(addBox(root, scene, `${id}_leg${i}b`, 0.08, 0.55, 0.5, bx + 0.6, 0.28, bz, metal));
    });
  } else if (id === 'urb_office_smashed_a') {
    makeRuinedTower(root, scene, id, meshes, 9, 8, 10, 4, '#6a6860');
  } else if (id === 'urb_office_smashed_b') {
    makeRuinedTower(root, scene, id, meshes, 8, 8, 8, 3, '#5a5850');
  } else if (id === 'urb_office_smashed_c') {
    makeRuinedTower(root, scene, id, meshes, 10, 7, 9, 3, '#727068');
  } else if (id === 'urb_warehouse_ruined') {
    const w = solidMat(scene, 'wh', ...rgb('#7a7468'));
    meshes.push(addBox(root, scene, `${id}_shell`, 15, 5, 11, 0, 2.5, 0, w));
    meshes.push(addBox(root, scene, `${id}_hole`, 4, 3, 0.2, 3, 1.8, 5.6, solidMat(scene, 'hole', ...rgb('#3a3835'))));
    ruinedEdges(root, scene, id, meshes, 15, 5, 11, solidMat(scene, 'whc', ...rgb('#4a4840')), solidMat(scene, 'wsl', ...rgb('#6a6864')));
    rubblePile(root, scene, id, meshes, 0, 0, 4, 14, solidMat(scene, 'rub', ...rgb('#5a5550')));
  } else if (id === 'urb_factory_shell') {
    const f = solidMat(scene, 'fac', ...rgb('#6e6a62'));
    meshes.push(addBox(root, scene, `${id}_main`, 17, 7, 12, 0, 3.5, 0, f));
    meshes.push(addBox(root, scene, `${id}_bay`, 6, 4.5, 0.2, -4, 2.5, 6.1, solidMat(scene, 'open', ...rgb('#2a2825'))));
    meshes.push(addBox(root, scene, `${id}_roof_sk`, 8, 0.25, 6, 4, 7.2, -2, f));
    meshes.push(addCyl(root, scene, `${id}_stack`, 5, 1.2, 6, 8.5, -3, solidMat(scene, 'stk', ...rgb('#5a5550')), 8));
    rubblePile(root, scene, id, meshes, 0, 0, 5, 12, solidMat(scene, 'rub', ...rgb('#5a5550')));
  } else if (id === 'urb_bridge_ruin') {
    const br = solidMat(scene, 'br', ...rgb('#8a8884'));
    meshes.push(addBox(root, scene, `${id}_deck_l`, 7, 0.6, 8, -5, 3, 0, br));
    meshes.push(addBox(root, scene, `${id}_deck_r`, 5, 0.6, 8, 6, 2.2, 0, br));
    meshes.push(addBox(root, scene, `${id}_rail_l`, 0.4, 1.2, 8, -8.5, 3.5, 0, br));
    meshes.push(addBox(root, scene, `${id}_rail_r`, 0.4, 1.2, 5, 9, 2.7, 0, br));
    const chunk = addBox(root, scene, `${id}_fallen`, 3, 0.5, 4, 0, 0.3, 4, br);
    chunk.rotation.y = 0.4;
    meshes.push(chunk);
    hangingRebar(root, scene, id, meshes, [[0, 2.5, 4, 2.0], [5, 1.8, -2, 1.5]], solidMat(scene, 'rbr', ...rgb('#8a4038')));
    rubblePile(root, scene, id, meshes, 0, 4, 3, 10, solidMat(scene, 'rub', ...rgb('#5a5550')));
  } else if (id === 'urb_chimney_stack') {
    const ch = solidMat(scene, 'chim', ...rgb('#8a8580'));
    meshes.push(addCyl(root, scene, `${id}_stack`, 24, 2.8, 0, 12, 0, ch, 10));
    meshes.push(addCyl(root, scene, `${id}_band`, 0.5, 3.2, 0, 18, 0, solidMat(scene, 'band', ...rgb('#5a5550')), 10));
    meshes.push(addCyl(root, scene, `${id}_band2`, 0.4, 3.0, 0, 8, 0, solidMat(scene, 'bd2', ...rgb('#5a5550')), 10));
    rubblePile(root, scene, id, meshes, 0, 0, 1.5, 7, solidMat(scene, 'rub', ...rgb('#5a5550')));
  } else if (id === 'city_skyscraper_a') {
    makeIntactTower(root, scene, id, meshes, 12, 12, 32, 10, '#d8d4c8');
    addBalcony(root, scene, `${id}_b12`, meshes, 0, 24, 6.2, 3.5, fr, solidMat(scene, 'bsl', ...rgb('#c8c4bc')));
  } else if (id === 'city_skyscraper_b') {
    makeIntactTower(root, scene, id, meshes, 10, 10, 28, 9, '#c8ccd4');
  } else if (id === 'city_skyscraper_c') {
    makeIntactTower(root, scene, id, meshes, 11, 9, 26, 8, '#e0dcd4');
  } else if (id === 'city_office_a') {
    makeIntactTower(root, scene, id, meshes, 10, 8, 14, 5, '#b8c4d0');
  } else if (id === 'city_office_b') {
    makeIntactTower(root, scene, id, meshes, 9, 9, 12, 4, '#c0bcb4');
  } else if (id === 'city_office_c') {
    makeIntactTower(root, scene, id, meshes, 8, 10, 13, 4, '#d0ccc4');
  } else if (id === 'city_lighthouse') {
    const red = solidMat(scene, 'lred', ...rgb('#c62828'));
    const white = solidMat(scene, 'lwhite', ...rgb('#e8e8e0'));
    const rail = solidMat(scene, 'lrail', ...rgb('#4a4a48'));
    meshes.push(addCyl(root, scene, `${id}_base`, 3, 3.5, 0, 1.5, 0, white, 10));
    for (let i = 0; i < 6; i += 1) {
      const stripe = i % 2 === 0 ? red : white;
      meshes.push(addCyl(root, scene, `${id}_s${i}`, 2.2, 3.2 - i * 0.08, 0, 3.5 + i * 2.2, 0, stripe, 10));
    }
    meshes.push(addBox(root, scene, `${id}_lantern`, 2.4, 1.4, 2.4, 0, 16.5, 0,
      solidMat(scene, 'lan', ...rgb('#f0e8c0'), { emissive: new Color3(0.3, 0.28, 0.15) })));
    meshes.push(addBox(root, scene, `${id}_bal_rail_f`, 2.6, 0.55, 0.1, 0, 17.5, 1.25, rail));
    meshes.push(addBox(root, scene, `${id}_bal_rail_b`, 2.6, 0.55, 0.1, 0, 17.5, -1.25, rail));
    meshes.push(addBox(root, scene, `${id}_bal_rail_l`, 0.1, 0.55, 2.6, -1.25, 17.5, 0, rail));
    meshes.push(addBox(root, scene, `${id}_bal_rail_r`, 0.1, 0.55, 2.6, 1.25, 17.5, 0, rail));
    meshes.push(addBox(root, scene, `${id}_bal_floor`, 2.6, 0.12, 2.6, 0, 17.2, 0, white));
  } else if (id === 'city_water_tower') {
    waterTower(root, scene, id, meshes, true);
  } else if (id === 'city_pylon') {
    pylon(root, scene, id, meshes, true);
  } else if (id === 'city_police') {
    makeIntactTower(root, scene, id, meshes, 12, 10, 6, 2, '#607d9a', '#1565c0');
    meshes.push(addBox(root, scene, `${id}_garage`, 8, 3.5, 6, 0, 1.75, 6, solidMat(scene, 'gar', ...rgb('#4a5a6a'))));
    meshes.push(addBox(root, scene, `${id}_door`, 5, 2.8, 0.15, 0, 1.6, 9.05, solidMat(scene, 'gdr', ...rgb('#2a3a48'))));
    meshes.push(addCyl(root, scene, `${id}_flag`, 3, 0.08, 5, 5.5, 6, fr, 6));
  } else if (id === 'city_fire') {
    makeIntactTower(root, scene, id, meshes, 12, 10, 6, 2, '#b85450', '#c62828');
    meshes.push(addBox(root, scene, `${id}_bay`, 9, 4, 6, 0, 2, 6.5, solidMat(scene, 'fire_g', ...rgb('#8a4038'))));
    meshes.push(addBox(root, scene, `${id}_bay_d`, 7, 3.2, 0.15, 0, 1.6, 9.55, solidMat(scene, 'fdr', ...rgb('#5a2820'))));
    meshes.push(addBox(root, scene, `${id}_siren`, 0.5, 0.5, 0.5, 0, 6.8, 5.2, solidMat(scene, 'sir', ...rgb('#c62828'))));
  } else if (id === 'city_hospital') {
    makeIntactTower(root, scene, id, meshes, 14, 12, 10, 4, '#e8e8e0');
    hospitalMark(root, scene, id, meshes, 0, 8.5, 6.12, 1.2);
  } else if (id === 'city_cafe') {
    makeIntactTower(root, scene, id, meshes, 6, 5, 3.5, 1, '#d4a574');
    meshes.push(addBox(root, scene, `${id}_awn`, 7, 0.35, 1.2, 0, 2.8, 2.8, solidMat(scene, 'cawn', ...rgb('#5d4037'))));
    meshes.push(addBox(root, scene, `${id}_tables`, 2.5, 0.12, 1.8, 0, 0.55, 3.5, solidMat(scene, 'tbl', ...rgb('#6a5040'))));
  } else if (id === 'city_hotel') {
    makeIntactTower(root, scene, id, meshes, 11, 13, 16, 5, '#c8b8a0');
    meshes.push(addBox(root, scene, `${id}_canopy`, 5.5, 0.3, 2.2, 0, 8.5, 6.8, solidMat(scene, 'hcan', ...rgb('#8a7a68'))));
    [[-2, 8.2], [2, 8.2]].forEach(([px, py], i) => {
      meshes.push(addCyl(root, scene, `${id}_can_p${i}`, 8.2, 0.14, px, py, 6.5, fr, 6));
    });
    addBalcony(root, scene, `${id}_hbal`, meshes, 0, 10, 6.6, 4, fr, solidMat(scene, 'hbs', ...rgb('#b8b0a0')));
  } else if (id === 'city_gas_station') {
    const store = solidMat(scene, 'gs', ...rgb('#e0e0d8'));
    meshes.push(addBox(root, scene, `${id}_store`, 6, 3, 5, -4, 1.5, 0, store));
    meshes.push(addBox(root, scene, `${id}_store_roof`, 6.4, 0.25, 5.4, -4, 3.1, 0, solidMat(scene, 'gsr', ...rgb('#c8c8c0'))));
    const canopy = solidMat(scene, 'gcan', ...rgb('#f0f0e8'));
    meshes.push(addBox(root, scene, `${id}_canopy`, 12, 0.38, 10, 3, 3.25, 0, canopy));
    meshes.push(addBox(root, scene, `${id}_can_trim`, 12.2, 0.12, 10.2, 3, 3.1, 0, solidMat(scene, 'gct', ...rgb('#e65100'))));
    [[-2, 3.2, -3], [2, 3.2, -3], [-2, 3.2, 3], [2, 3.2, 3]].forEach(([px, py, pz], i) => {
      meshes.push(addCyl(root, scene, `${id}_post${i}`, 3.25, 0.38, px, py, pz, solidMat(scene, 'post', ...rgb('#c0c0b8')), 6));
    });
    for (let p = 0; p < 3; p += 1) {
      meshes.push(addBox(root, scene, `${id}_pump${p}`, 0.55, 1.45, 0.48, -2 + p * 2, 0.72, 2, solidMat(scene, 'pump', ...rgb('#e65100'))));
      meshes.push(addBox(root, scene, `${id}_pump_hd${p}`, 0.35, 0.25, 0.35, -2 + p * 2, 1.55, 2, solidMat(scene, 'phd', ...rgb('#37474f'))));
      meshes.push(addCyl(root, scene, `${id}_hose${p}`, 0.8, 0.08, -2 + p * 2, 0.9, 2.4, solidMat(scene, 'hose', ...rgb('#212121')), 6));
    }
    meshes.push(addBox(root, scene, `${id}_price_sign`, 2.2, 1.4, 0.15, -4, 2.5, 2.6, solidMat(scene, 'prc', ...rgb('#1565c0'))));
  } else if (id === 'city_fountain') {
    meshes.push(addCyl(root, scene, `${id}_pool`, 0.5, 8, 0, 0.25, 0, solidMat(scene, 'pool', ...rgb('#6a9ab8'), { alpha: 0.75 }), 12));
    meshes.push(addCyl(root, scene, `${id}_jet`, 2.5, 1.2, 0, 1.5, 0, solidMat(scene, 'jet', ...rgb('#b0c8d8')), 8));
    meshes.push(addSphere(root, scene, `${id}_ball`, 0.8, 0, 2.8, 0, solidMat(scene, 'fball', ...rgb('#d8e8f0')), 6));
    meshes.push(addCyl(root, scene, `${id}_rim`, 0.35, 8.4, 0, 0.5, 0, solidMat(scene, 'frm', ...rgb('#b0aca4')), 12));
  } else if (id === 'city_tent_a') {
    const t = solidMat(scene, 'tent', ...rgb('#4a6a8a'));
    const m = addBox(root, scene, `${id}_tent`, 2.8, 1.8, 2.5, 0, 1.1, 0, t);
    m.rotation.z = 0.15;
    meshes.push(m);
    meshes.push(addBox(root, scene, `${id}_pole`, 0.12, 2.2, 0.12, 0, 1.1, 0, solidMat(scene, 'tp', ...rgb('#5a5a58'))));
    meshes.push(addBox(root, scene, `${id}_stake0`, 0.08, 0.2, 0.08, 1.4, 0.1, 1.2, solidMat(scene, 'stk', ...rgb('#5a5a58'))));
  } else if (id === 'city_tent_b') {
    const t = solidMat(scene, 'tent2', ...rgb('#8a6a4a'));
    meshes.push(addBox(root, scene, `${id}_body`, 3.2, 1.6, 2.8, 0, 1.0, 0, t));
    const peak = addBox(root, scene, `${id}_peak`, 3.4, 0.9, 2.9, 0, 1.85, 0, t);
    peak.rotation.z = 0.12;
    meshes.push(peak);
    meshes.push(addBox(root, scene, `${id}_flap`, 0.8, 1.2, 0.08, 0, 0.8, 1.45, t));
  } else if (id === 'city_cabin') {
    const wood = solidMat(scene, 'cab', ...rgb('#6a5040'));
    const roof = solidMat(scene, 'croof', ...rgb('#4a3828'));
    meshes.push(addBox(root, scene, `${id}_body`, 5, 2.8, 4.5, 0, 1.4, 0, wood));
    meshes.push(addBox(root, scene, `${id}_roof`, 5.5, 0.35, 5, 0, 3.0, 0, roof));
    meshes.push(addBox(root, scene, `${id}_chim`, 0.5, 1.2, 0.5, 2, 3.5, -1, solidMat(scene, 'cch', ...rgb('#5a5048'))));
    meshes.push(addBox(root, scene, `${id}_door`, 0.9, 1.8, 0.1, 0, 0.9, 2.3, solidMat(scene, 'cdr', ...rgb('#3a2818'))));
    meshes.push(addBox(root, scene, `${id}_win`, 0.6, 0.5, 0.08, -1.5, 1.6, 2.28, win));
  } else if (id === 'city_bus_stop') {
    meshes.push(addBox(root, scene, `${id}_post`, 0.15, 2.5, 0.15, 0, 1.25, 0, solidMat(scene, 'bsp', ...rgb('#4a4a48'))));
    meshes.push(addBox(root, scene, `${id}_sign`, 1.2, 0.8, 0.08, 0, 2.0, 0.1, solidMat(scene, 'bss', ...rgb('#1565c0'))));
    meshes.push(addBox(root, scene, `${id}_bench`, 1.2, 0.12, 0.45, 0.8, 0.45, 0, solidMat(scene, 'bsn', ...rgb('#6a5c48'))));
  } else if (id === 'city_bus_shelter') {
    const frame = solidMat(scene, 'bsf', ...rgb('#5a5a58'));
    meshes.push(addBox(root, scene, `${id}_roof`, 2.4, 0.15, 1.2, 0, 2.4, 0, frame));
    [[-1.1, 1.2, 0.55], [1.1, 1.2, 0.55], [-1.1, 1.2, -0.55], [1.1, 1.2, -0.55]].forEach(([px, py, pz], i) => {
      meshes.push(addBox(root, scene, `${id}_p${i}`, 0.1, 2.4, 0.1, px, py, pz, frame));
    });
    meshes.push(addBox(root, scene, `${id}_back`, 2.2, 2.0, 0.08, 0, 1.1, -0.55, solidMat(scene, 'bsb', ...rgb('#8ab4c4'), { alpha: 0.7 })));
    meshes.push(addBox(root, scene, `${id}_side_l`, 0.08, 2.0, 1.0, -1.1, 1.1, 0, solidMat(scene, 'bsl', ...rgb('#8ab4c4'), { alpha: 0.7 })));
    meshes.push(addBox(root, scene, `${id}_seat`, 2.0, 0.12, 0.45, 0, 0.55, 0.15, solidMat(scene, 'bss', ...rgb('#6a5c48'))));
  } else if (id === 'city_subway_entrance') {
    const conc = solidMat(scene, 'sub', ...rgb('#8a8884'));
    meshes.push(addBox(root, scene, `${id}_stairs`, 3.5, 0.6, 5, 0, 0.3, 0, conc));
    meshes.push(addBox(root, scene, `${id}_well`, 3, 2.5, 4, 0, 0.9, 0, solidMat(scene, 'well', ...rgb('#4a4844'))));
    meshes.push(addBox(root, scene, `${id}_rail`, 3.8, 0.8, 0.15, 0, 0.45, 2.6, conc));
    meshes.push(addBox(root, scene, `${id}_sign`, 1.8, 0.6, 0.1, 0, 2.0, 2.65, solidMat(scene, 'subsign', ...rgb('#f0c020'))));
    meshes.push(addCyl(root, scene, `${id}_hand_l`, 2.2, 0.06, -1.5, 0.8, 1, conc, 6));
    meshes.push(addCyl(root, scene, `${id}_hand_r`, 2.2, 0.06, 1.5, 0.8, 1, conc, 6));
  } else if (id === 'city_parking_garage') {
    const g = solidMat(scene, 'garage', ...rgb('#a8a8a4'));
    meshes.push(addBox(root, scene, `${id}_block`, 14, 9, 12, 0, 4.5, 0, g));
    for (let lvl = 0; lvl < 3; lvl += 1) {
      meshes.push(addBox(root, scene, `${id}_open${lvl}`, 12, 2.2, 0.15, 0, 2 + lvl * 2.5, 6.05,
        solidMat(scene, 'gopen', ...rgb('#2a2a28'))));
      meshes.push(addBox(root, scene, `${id}_slab${lvl}`, 12, 0.2, 11.8, 0, 2 + lvl * 2.5 - 1.1, 0,
        solidMat(scene, 'gsl', ...rgb('#989894'))));
    }
    meshes.push(addBox(root, scene, `${id}_ramp`, 4, 0.22, 10, -5, 0.5, 0, g));
    meshes.push(addBox(root, scene, `${id}_ramp2`, 4, 0.22, 8, -5, 1.8, 0, g));
    meshes.push(addBox(root, scene, `${id}_ramp3`, 4, 0.22, 6, -5, 3.1, 0, g));
    windowGrid(root, scene, id, meshes, 12, 12, 9, 3, win, fr, false);
  } else {
    meshes.push(addBox(root, scene, `${id}_stub`, 2, 3, 2, 0, 1.5, 0,
      solidMat(scene, 'ustub', 0.5, 0.5, 0.5)));
  }

  return fin(root, id, meshes);
}