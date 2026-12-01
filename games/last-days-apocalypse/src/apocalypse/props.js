/**
 * Procedural Simple Apocalypse props — detailed low-poly meshes (no GLB).
 */

import { Color3 } from '../../vendor/babylon-lda.js';
import {
  solidMat, rootAt, addBox, addCyl, addSphere, addWheel, rgb,
} from './helpers.js';

export const PROP_IDS = [
  'prop_container_blue', 'prop_container_red', 'prop_container_yellow', 'prop_container_green',
  'prop_fence_chain', 'prop_fence_wood', 'prop_jersey_barrier', 'prop_sandbags', 'prop_barricade_wood',
  'prop_couch_red', 'prop_chair_office', 'prop_chair_wood', 'prop_table_wood', 'prop_table_metal',
  'prop_bed', 'prop_desk', 'prop_bookshelf', 'prop_fridge',
  'prop_monitor', 'prop_pc_tower', 'prop_keyboard', 'prop_tv', 'prop_radio',
  'prop_barrel_metal', 'prop_barrel_toxic', 'prop_crate_wood', 'prop_crate_ammo', 'prop_pallet',
  'prop_tire', 'prop_tire_stack', 'prop_fuel_can', 'prop_water_jug', 'prop_wheelbarrow', 'prop_ladder',
  'prop_tent_small', 'prop_tent_camp', 'prop_sleeping_bag',
  'prop_light_pole', 'prop_traffic_cone', 'prop_stop_sign', 'prop_yield_sign', 'prop_mailbox',
  'prop_trash_can', 'prop_dumpster', 'prop_fire_hydrant', 'prop_bench', 'prop_picnic_table',
  'prop_swing_set', 'prop_slide', 'prop_seesaw',
  'prop_tombstone_a', 'prop_tombstone_b', 'prop_tombstone_c', 'prop_coffin', 'prop_grave_mound',
  'prop_shopping_cart', 'prop_vending', 'prop_payphone', 'prop_atm', 'prop_billboard',
  'prop_road_blocker', 'prop_spike_strip',
  'prop_generator_box', 'prop_toolbox', 'prop_gas_pump', 'prop_fuel_tank_ground', 'prop_pipe_stack',
  'prop_concrete_rubble', 'prop_wood_debris', 'prop_scrap_pile', 'prop_sandbag_wall',
  'prop_watchtower_small', 'prop_flag_pole', 'prop_satellite_dish', 'prop_ac_unit', 'prop_water_cooler',
  'prop_filing_cabinet', 'prop_safe',
  'prop_stretcher', 'prop_gurney', 'prop_iv_stand', 'prop_trash_bag', 'prop_cardboard_box',
  'prop_paint_can', 'prop_oil_drum_open', 'prop_cable_spool', 'prop_traffic_barrel', 'prop_caution_sign',
  'prop_road_sign_blank', 'prop_manhole', 'prop_parking_meter', 'prop_bike_rack', 'prop_newspaper_box',
  'prop_planter', 'prop_bollard', 'prop_chain_gate', 'prop_razor_wire', 'prop_camo_net',
  'prop_supply_drop', 'prop_radio_tower_kit',
];

function mats(scene) {
  return {
    wood: solidMat(scene, 'pwd', ...rgb('#8b6a42')),
    woodDk: solidMat(scene, 'pwd2', ...rgb('#5c4530')),
    metal: solidMat(scene, 'pmt', ...rgb('#6a6d72')),
    darkGrey: solidMat(scene, 'pdg', ...rgb('#3a3d40')),
    black: solidMat(scene, 'pbk', ...rgb('#1c1c1c')),
    white: solidMat(scene, 'pwh', ...rgb('#eaeaea')),
    grey: solidMat(scene, 'pgy', ...rgb('#8a8e94')),
    concrete: solidMat(scene, 'pcn', ...rgb('#9a9a98')),
    sand: solidMat(scene, 'psd', ...rgb('#b8a888')),
    blue: solidMat(scene, 'pbl', ...rgb('#2a4f8a')),
    red: solidMat(scene, 'prd', ...rgb('#b91c1c')),
    yellow: solidMat(scene, 'pyl', ...rgb('#e8c547')),
    green: solidMat(scene, 'pgn', ...rgb('#3d7a3a')),
    orange: solidMat(scene, 'por', ...rgb('#d96a1f')),
    toxic: solidMat(scene, 'ptx', ...rgb('#5a8a2a')),
    tan: solidMat(scene, 'ptn', ...rgb('#9a8b6e')),
    canvas: solidMat(scene, 'pcv', ...rgb('#6e7a5a')),
    chrome: solidMat(scene, 'pcr', ...rgb('#b0b4bc'), { spec: 0.2 }),
    glass: solidMat(scene, 'pgl', 0.45, 0.55, 0.62, { alpha: 0.5 }),
    cardboard: solidMat(scene, 'pcb', ...rgb('#b8956a')),
    dirt: solidMat(scene, 'pdt', ...rgb('#6b5a42')),
    dirtDk: solidMat(scene, 'pdd', ...rgb('#4a3e2e')),
    rust: solidMat(scene, 'prs', ...rgb('#8b4a2a')),
    camo: solidMat(scene, 'pcm', ...rgb('#4a6741')),
    olive: solidMat(scene, 'pol', ...rgb('#5a6b48')),
    stripe: solidMat(scene, 'pst', ...rgb('#ffffff')),
    amber: solidMat(scene, 'pam', ...rgb('#e8a020')),
  };
}

function bagStack(parent, scene, id, M, meshes, rows, lx0, lz0, w = 0.45) {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c <= r; c++) {
      meshes.push(addBox(parent, scene, `${id}_b${r}${c}`, w, 0.22, w * 0.7,
        lx0 + (c - r * 0.5) * w * 0.85, 0.11 + r * 0.22, lz0, M.sand));
    }
  }
}

function fenceSegment(parent, scene, id, M, meshes, wood) {
  const post = wood ? M.woodDk : M.metal;
  const rail = wood ? M.wood : M.grey;
  meshes.push(addCyl(parent, scene, `${id}_pl`, 1.1, 0.1, -1.8, 0.55, 0, post, 8));
  meshes.push(addCyl(parent, scene, `${id}_pr`, 1.1, 0.1, 1.8, 0.55, 0, post, 8));
  meshes.push(addBox(parent, scene, `${id}_capL`, 0.14, 0.08, 0.14, -1.8, 1.08, 0, post));
  meshes.push(addBox(parent, scene, `${id}_capR`, 0.14, 0.08, 0.14, 1.8, 1.08, 0, post));
  for (let z = -1.8; z <= 1.8; z += 0.9) {
    meshes.push(addBox(parent, scene, `${id}_r${z}`, wood ? 0.08 : 0.06, 1.0, 0.06, 0, 0.55, z, rail));
    if (wood) {
      meshes.push(addBox(parent, scene, `${id}_r2${z}`, 1.5, 0.08, 0.12, 0, 0.35, z, rail));
      meshes.push(addBox(parent, scene, `${id}_nail${z}`, 0.04, 0.04, 0.04, -0.72, 0.52, z, M.metal));
    }
  }
  if (!wood) {
    for (let y = 0.22; y <= 0.88; y += 0.22) {
      meshes.push(addBox(parent, scene, `${id}_wg${y}`, 1.9, 0.035, 0.035, -0.95, y, 0, M.grey));
      meshes.push(addBox(parent, scene, `${id}_wg2${y}`, 1.9, 0.035, 0.035, 0.95, y, 0, M.grey));
    }
    for (let z = -1.5; z <= 1.5; z += 0.75) {
      meshes.push(addCyl(parent, scene, `${id}_lk${z}`, 0.045, 0.07, 0, 0.55, z, M.chrome, 6));
    }
  }
}

function containerCorners(root, scene, id, M, meshes, y, key) {
  const xs = [-1.14, 1.14];
  const zs = [-2.92, 2.92];
  for (const lx of xs) {
    for (const lz of zs) {
      meshes.push(addBox(root, scene, `${id}_cast${key}${lx}${lz}`, 0.2, 0.2, 0.2, lx, y, lz, M.metal));
    }
  }
}

function makeContainer(root, scene, id, bodyMat, M, meshes) {
  meshes.push(addBox(root, scene, `${id}_body`, 2.4, 2.45, 6.0, 0, 1.22, 0, bodyMat));
  for (let z = -2.65; z <= 2.65; z += 0.42) {
    meshes.push(addBox(root, scene, `${id}_ribL${z}`, 0.05, 2.38, 0.1, -1.21, 1.2, z, M.darkGrey));
    meshes.push(addBox(root, scene, `${id}_ribR${z}`, 0.05, 2.38, 0.1, 1.21, 1.2, z, M.darkGrey));
  }
  for (let y = 0.2; y <= 2.25; y += 0.48) {
    meshes.push(addBox(root, scene, `${id}_ribHz${y}`, 2.32, 0.05, 0.08, 0, y, -2.98, M.darkGrey));
    meshes.push(addBox(root, scene, `${id}_ribHzB${y}`, 2.32, 0.05, 0.08, 0, y, 2.98, M.darkGrey));
  }
  meshes.push(addBox(root, scene, `${id}_door`, 2.08, 2.08, 0.1, 0, 1.05, 2.94, M.darkGrey));
  meshes.push(addBox(root, scene, `${id}_lockL`, 0.07, 1.85, 0.12, -0.96, 1.05, 2.99, M.metal));
  meshes.push(addBox(root, scene, `${id}_lockR`, 0.07, 1.85, 0.12, 0.96, 1.05, 2.99, M.metal));
  meshes.push(addBox(root, scene, `${id}_lockT`, 1.95, 0.07, 0.12, 0, 1.68, 2.99, M.metal));
  meshes.push(addBox(root, scene, `${id}_lockB`, 1.95, 0.07, 0.12, 0, 0.42, 2.99, M.metal));
  meshes.push(addCyl(root, scene, `${id}_lockRod`, 1.65, 0.05, 0.35, 1.05, 2.98, M.chrome, 6));
  meshes.push(addBox(root, scene, `${id}_doorSeam`, 0.04, 2.0, 0.06, 0, 1.05, 2.96, M.metal));
  containerCorners(root, scene, id, M, meshes, 0.1, 'b');
  containerCorners(root, scene, id, M, meshes, 2.34, 't');
  for (let z = -2.5; z <= 2.5; z += 2.5) {
    meshes.push(addBox(root, scene, `${id}_edge${z}`, 2.38, 0.08, 0.08, 0, 0.04, z, M.metal));
  }
}

function makeBarrel(root, scene, id, bodyMat, stripeMat, M, meshes, open = false) {
  const h = open ? 0.85 : 1.0;
  const cy = open ? 0.42 : 0.5;
  meshes.push(addCyl(root, scene, `${id}_body`, h, 0.68, 0, cy, 0, bodyMat, 12));
  meshes.push(addCyl(root, scene, `${id}_rimT`, 0.06, 0.72, 0, open ? 0.85 : 0.98, 0, stripeMat ?? M.darkGrey, 10));
  meshes.push(addCyl(root, scene, `${id}_rimB`, 0.05, 0.7, 0, open ? 0.08 : 0.03, 0, M.darkGrey, 10));
  for (let y = 0.15; y <= h - 0.1; y += 0.18) {
    meshes.push(addCyl(root, scene, `${id}_rib${y}`, 0.03, 0.71, 0, cy - h * 0.5 + y, 0, M.darkGrey, 10));
  }
  if (stripeMat && !open) {
    meshes.push(addBox(root, scene, `${id}_st`, 0.08, 0.35, 0.5, 0.36, cy + 0.05, 0, stripeMat));
    meshes.push(addBox(root, scene, `${id}_st2`, 0.08, 0.35, 0.5, -0.36, cy + 0.05, 0, stripeMat));
  }
  if (open) {
    meshes.push(addCyl(root, scene, `${id}_lip`, 0.04, 0.74, 0, 0.86, 0, M.rust, 10));
    meshes.push(addBox(root, scene, `${id}_drip`, 0.12, 0.08, 0.12, 0.25, 0.4, 0.15, bodyMat));
  }
}

function octSignPanels(root, scene, id, M, meshes, signMat, y) {
  const s = 0.28;
  const panels = [
    [s, s, 0], [s, s, Math.PI / 4], [s * 0.7, s * 1.4, 0], [s * 0.7, s * 1.4, Math.PI / 4],
    [s * 0.55, s * 0.55, Math.PI / 8], [s * 0.55, s * 0.55, -Math.PI / 8],
  ];
  panels.forEach(([pw, ph, rot], i) => {
    const b = addBox(root, scene, `${id}_oct${i}`, pw, ph, 0.06, 0, y, 0.05, signMat);
    b.rotation.y = rot;
    meshes.push(b);
  });
  meshes.push(addBox(root, scene, `${id}_octCore`, s * 0.9, s * 0.9, 0.05, 0, y, 0.04, signMat));
  meshes.push(addBox(root, scene, `${id}_stopTxt`, s * 0.5, s * 0.12, 0.04, 0, y - s * 0.15, 0.07, M.white));
}

function roadSignPost(root, scene, id, M, meshes, signMat, w, h, shape) {
  meshes.push(addCyl(root, scene, `${id}_post`, 2.4, 0.08, 0, 1.2, 0, M.metal, 8));
  meshes.push(addBox(root, scene, `${id}_stripe1`, 0.1, 0.14, 0.1, 0, 0.35, 0, M.white));
  meshes.push(addBox(root, scene, `${id}_stripe2`, 0.1, 0.14, 0.1, 0, 0.65, 0, M.white));
  meshes.push(addCyl(root, scene, `${id}_base`, 0.04, 0.22, 0, 0.02, 0, M.metal, 8));
  if (shape === 'oct') {
    octSignPanels(root, scene, id, M, meshes, signMat, 2.1);
  } else if (shape === 'tri') {
    meshes.push(addBox(root, scene, `${id}_sign`, w, h, 0.06, 0, 2.05, 0.05, signMat));
    meshes.push(addBox(root, scene, `${id}_trim`, w * 0.85, 0.08, 0.07, 0, 2.05 + h * 0.35, 0.05, M.white));
    meshes.push(addBox(root, scene, `${id}_tri1`, w * 0.6, 0.06, 0.05, 0, 2.28, 0.05, signMat));
  } else {
    meshes.push(addBox(root, scene, `${id}_sign`, w, h, 0.06, 0, 2.0, 0.05, signMat));
    meshes.push(addBox(root, scene, `${id}_refl`, w * 0.85, h * 0.35, 0.04, 0, 2.05, 0.07, M.stripe));
  }
}

// ─── Builders ─────────────────────────────────────────────────────────────

function buildContainerBlue(s, r, id, M, m) { makeContainer(r, s, id, M.blue, M, m); }
function buildContainerRed(s, r, id, M, m) { makeContainer(r, s, id, M.red, M, m); }
function buildContainerYellow(s, r, id, M, m) { makeContainer(r, s, id, M.yellow, M, m); }
function buildContainerGreen(s, r, id, M, m) { makeContainer(r, s, id, M.green, M, m); }

function buildFenceChain(s, r, id, M, m) { fenceSegment(r, s, id, M, m, false); }
function buildFenceWood(s, r, id, M, m) { fenceSegment(r, s, id, M, m, true); }

function buildJerseyBarrier(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_body`, 0.55, 0.75, 2.0, 0, 0.38, 0, M.concrete));
  m.push(addBox(r, s, `${id}_top`, 0.45, 0.2, 1.6, 0, 0.78, 0.05, M.concrete));
  m.push(addBox(r, s, `${id}_stl1`, 0.06, 0.14, 1.45, 0.22, 0.55, 0, M.yellow));
  m.push(addBox(r, s, `${id}_stl2`, 0.06, 0.14, 1.45, 0.22, 0.42, 0.35, M.yellow));
  m.push(addBox(r, s, `${id}_facetL`, 0.08, 0.55, 0.12, -0.24, 0.45, 0.85, M.concrete));
  m.push(addBox(r, s, `${id}_facetR`, 0.08, 0.55, 0.12, 0.24, 0.45, -0.85, M.concrete));
  m.push(addBox(r, s, `${id}_base`, 0.58, 0.06, 2.05, 0, 0.03, 0, M.darkGrey));
}

function buildSandbags(s, r, id, M, m) { bagStack(r, s, id, M, m, 3, 0, 0); }
function buildSandbagWall(s, r, id, M, m) {
  for (let z = -1.2; z <= 1.2; z += 0.55) bagStack(r, s, `${id}_${z}`, M, m, 2, 0, z, 0.4);
}

function buildBarricadeWood(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_p1`, 1.1, 0.12, -1.0, 0.55, 0, M.woodDk, 6));
  m.push(addCyl(r, s, `${id}_p2`, 1.1, 0.12, 1.0, 0.55, 0, M.woodDk, 6));
  m.push(addBox(r, s, `${id}_x1`, 0.15, 1.8, 0.15, 0, 0.5, 0, M.wood));
  m.push(addBox(r, s, `${id}_x2`, 0.15, 1.8, 0.15, 0, 0.5, 0, M.wood));
  const b1 = addBox(r, s, `${id}_b1`, 0.15, 1.8, 0.15, 0, 0.5, 0, M.wood);
  b1.rotation.y = Math.PI / 4;
  m.push(b1);
  const b2 = addBox(r, s, `${id}_b2`, 0.15, 1.8, 0.15, 0, 0.5, 0, M.wood);
  b2.rotation.y = -Math.PI / 4;
  m.push(b2);
}

function buildCouchRed(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_base`, 2.05, 0.22, 0.92, 0, 0.16, 0, M.woodDk));
  for (let x = -0.55; x <= 0.55; x += 1.1) {
    m.push(addBox(r, s, `${id}_cush${x}`, 0.95, 0.18, 0.82, x, 0.38, 0.02, M.red));
    m.push(addBox(r, s, `${id}_cushT${x}`, 0.88, 0.08, 0.75, x, 0.47, 0.02, M.red));
  }
  m.push(addBox(r, s, `${id}_back`, 2.0, 0.62, 0.2, 0, 0.72, -0.43, M.red));
  m.push(addBox(r, s, `${id}_backPad`, 1.9, 0.45, 0.12, 0, 0.68, -0.38, M.red));
  m.push(addBox(r, s, `${id}_armL`, 0.22, 0.55, 0.85, -1.0, 0.48, 0, M.red));
  m.push(addBox(r, s, `${id}_armR`, 0.22, 0.55, 0.85, 1.0, 0.48, 0, M.red));
  for (const lx of [-0.92, 0.92]) {
    m.push(addBox(r, s, `${id}_leg${lx}`, 0.08, 0.16, 0.35, lx, 0.08, 0.32, M.black));
    m.push(addBox(r, s, `${id}_legB${lx}`, 0.08, 0.16, 0.35, lx, 0.08, -0.32, M.black));
  }
}

function buildChairOffice(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_base`, 0.08, 0.55, 0, 0.22, 0, M.black, 8));
  for (let a = 0; a < 5; a++) {
    const ang = (a / 5) * Math.PI * 2;
    m.push(addBox(r, s, `${id}_cast${a}`, 0.18, 0.05, 0.08,
      Math.cos(ang) * 0.22, 0.08, Math.sin(ang) * 0.22, M.black));
  }
  m.push(addCyl(r, s, `${id}_post`, 0.45, 0.08, 0, 0.48, 0, M.metal, 8));
  m.push(addBox(r, s, `${id}_seat`, 0.55, 0.1, 0.55, 0, 0.52, 0, M.darkGrey));
  m.push(addBox(r, s, `${id}_seatPad`, 0.48, 0.06, 0.48, 0, 0.57, 0, M.darkGrey));
  m.push(addBox(r, s, `${id}_back`, 0.55, 0.55, 0.1, 0, 0.82, -0.25, M.darkGrey));
  m.push(addBox(r, s, `${id}_lumbar`, 0.42, 0.22, 0.08, 0, 0.65, -0.22, M.grey));
  m.push(addCyl(r, s, `${id}_armL`, 0.35, 0.06, -0.32, 0.62, 0, M.metal, 6));
  m.push(addCyl(r, s, `${id}_armR`, 0.35, 0.06, 0.32, 0.62, 0, M.metal, 6));
}

function buildChairWood(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_seat`, 0.45, 0.06, 0.45, 0, 0.52, 0, M.wood));
  m.push(addBox(r, s, `${id}_slat1`, 0.4, 0.03, 0.06, 0, 0.55, 0.12, M.woodDk));
  m.push(addBox(r, s, `${id}_slat2`, 0.4, 0.03, 0.06, 0, 0.55, -0.12, M.woodDk));
  m.push(addBox(r, s, `${id}_back`, 0.45, 0.5, 0.06, 0, 0.78, -0.22, M.wood));
  for (let y = 0.55; y <= 0.95; y += 0.14) {
    m.push(addBox(r, s, `${id}_br${y}`, 0.38, 0.03, 0.04, 0, y, -0.2, M.woodDk));
  }
  for (const [lx, lz] of [[-0.18, 0.18], [0.18, 0.18], [-0.18, -0.18], [0.18, -0.18]]) {
    m.push(addBox(r, s, `${id}_lg${lx}`, 0.06, 0.5, 0.06, lx, 0.25, lz, M.woodDk));
    m.push(addBox(r, s, `${id}_foot${lx}`, 0.1, 0.03, 0.1, lx, 0.02, lz, M.woodDk));
  }
  m.push(addBox(r, s, `${id}_braceL`, 0.04, 0.3, 0.04, -0.15, 0.4, -0.05, M.woodDk));
  m.push(addBox(r, s, `${id}_braceR`, 0.04, 0.3, 0.04, 0.15, 0.4, -0.05, M.woodDk));
}

function buildTableWood(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_top`, 1.4, 0.08, 0.8, 0, 0.78, 0, M.wood));
  m.push(addBox(r, s, `${id}_apronF`, 1.28, 0.06, 0.06, 0, 0.72, 0.36, M.woodDk));
  m.push(addBox(r, s, `${id}_apronB`, 1.28, 0.06, 0.06, 0, 0.72, -0.36, M.woodDk));
  m.push(addBox(r, s, `${id}_apronL`, 0.06, 0.06, 0.68, -0.65, 0.72, 0, M.woodDk));
  m.push(addBox(r, s, `${id}_apronR`, 0.06, 0.06, 0.68, 0.65, 0.72, 0, M.woodDk));
  for (const [lx, lz] of [[-0.58, 0.32], [0.58, 0.32], [-0.58, -0.32], [0.58, -0.32]]) {
    m.push(addBox(r, s, `${id}_l${lx}`, 0.08, 0.75, 0.08, lx, 0.38, lz, M.woodDk));
    m.push(addBox(r, s, `${id}_brac${lx}`, 0.06, 0.06, 0.45, lx * 0.85, 0.55, 0, M.woodDk));
  }
}

function buildTableMetal(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_top`, 1.4, 0.06, 0.8, 0, 0.76, 0, M.metal));
  m.push(addBox(r, s, `${id}_apronF`, 1.25, 0.05, 0.05, 0, 0.72, 0.36, M.darkGrey));
  m.push(addBox(r, s, `${id}_apronB`, 1.25, 0.05, 0.05, 0, 0.72, -0.36, M.darkGrey));
  for (const [lx, lz] of [[-0.58, 0.32], [0.58, 0.32], [-0.58, -0.32], [0.58, -0.32]]) {
    m.push(addCyl(r, s, `${id}_l${lx}`, 0.74, 0.06, lx, 0.37, lz, M.darkGrey, 8));
    m.push(addCyl(r, s, `${id}_foot${lx}`, 0.04, 0.12, lx, 0.02, lz, M.black, 8));
  }
  m.push(addBox(r, s, `${id}_stretchF`, 1.0, 0.04, 0.04, 0, 0.55, 0.34, M.metal));
  m.push(addBox(r, s, `${id}_stretchB`, 1.0, 0.04, 0.04, 0, 0.55, -0.34, M.metal));
}

function buildBed(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_frame`, 1.9, 0.35, 1.1, 0, 0.3, 0, M.woodDk));
  m.push(addBox(r, s, `${id}_head`, 1.95, 0.75, 0.1, 0, 0.72, -0.52, M.wood));
  m.push(addBox(r, s, `${id}_headRail`, 1.75, 0.12, 0.06, 0, 0.45, -0.54, M.woodDk));
  for (const lx of [-0.85, 0.85]) {
    m.push(addBox(r, s, `${id}_post${lx}`, 0.1, 0.55, 0.1, lx, 0.62, -0.5, M.woodDk));
  }
  m.push(addBox(r, s, `${id}_matt`, 1.85, 0.18, 1.05, 0, 0.52, 0, M.white));
  m.push(addBox(r, s, `${id}_sheet`, 1.8, 0.04, 0.95, 0, 0.62, 0.05, M.white));
  m.push(addBox(r, s, `${id}_pillowL`, 0.42, 0.1, 0.32, -0.32, 0.58, 0.38, M.tan));
  m.push(addBox(r, s, `${id}_pillowR`, 0.42, 0.1, 0.32, 0.32, 0.58, 0.38, M.tan));
  m.push(addBox(r, s, `${id}_blanket`, 1.5, 0.06, 0.65, 0, 0.6, -0.15, M.tan));
}

function buildDesk(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_top`, 1.55, 0.07, 0.75, 0, 0.76, 0, M.wood));
  m.push(addBox(r, s, `${id}_panelL`, 0.06, 0.7, 0.65, -0.72, 0.38, 0, M.woodDk));
  m.push(addBox(r, s, `${id}_panelR`, 0.06, 0.7, 0.65, 0.72, 0.38, 0, M.woodDk));
  m.push(addBox(r, s, `${id}_draw`, 0.55, 0.15, 0.5, 0.35, 0.58, 0.1, M.darkGrey));
}

function buildBookshelf(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_frame`, 0.95, 1.85, 0.35, 0, 0.92, 0, M.woodDk));
  for (let y = 0.35; y <= 1.65; y += 0.45) {
    m.push(addBox(r, s, `${id}_sh${y}`, 0.88, 0.05, 0.3, 0, y, 0, M.wood));
    const colors = [M.red, M.blue, M.green, M.tan];
    m.push(addBox(r, s, `${id}_bk${y}`, 0.12, 0.28, 0.22, -0.25, y + 0.17, 0, colors[Math.floor(y) % 4]));
  }
}

function buildFridge(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_body`, 0.75, 1.85, 0.75, 0, 0.92, 0, M.white));
  m.push(addBox(r, s, `${id}_seam`, 0.68, 0.04, 0.04, 0, 0.92, 0.36, M.grey));
  m.push(addBox(r, s, `${id}_door`, 0.7, 0.9, 0.06, 0, 0.52, 0.38, M.grey));
  m.push(addBox(r, s, `${id}_freezer`, 0.7, 0.5, 0.06, 0, 1.35, 0.38, M.grey));
  m.push(addCyl(r, s, `${id}_hdlF`, 0.22, 0.04, 0.28, 0.48, 0.4, M.chrome, 6));
  m.push(addCyl(r, s, `${id}_hdlZ`, 0.15, 0.04, 0.28, 1.05, 0.4, M.chrome, 6));
  m.push(addBox(r, s, `${id}_ventB`, 0.55, 0.06, 0.04, 0, 0.08, -0.35, M.darkGrey));
  m.push(addBox(r, s, `${id}_ventT`, 0.45, 0.04, 0.04, 0, 1.78, -0.35, M.darkGrey));
  for (let y = 0.18; y <= 1.65; y += 0.35) {
    m.push(addBox(r, s, `${id}_gasket${y}`, 0.04, 0.55, 0.03, 0.36, y, 0.37, M.black));
  }
}

function buildMonitor(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_screen`, 0.5, 0.4, 0.14, 0, 0.55, 0, M.darkGrey));
  m.push(addBox(r, s, `${id}_bezelT`, 0.48, 0.04, 0.12, 0, 0.76, 0.01, M.black));
  m.push(addBox(r, s, `${id}_bezelB`, 0.48, 0.06, 0.12, 0, 0.35, 0.01, M.black));
  m.push(addBox(r, s, `${id}_bezelL`, 0.04, 0.36, 0.12, -0.24, 0.55, 0.01, M.black));
  m.push(addBox(r, s, `${id}_bezelR`, 0.04, 0.36, 0.12, 0.24, 0.55, 0.01, M.black));
  m.push(addBox(r, s, `${id}_face`, 0.4, 0.3, 0.03, 0, 0.56, 0.08, M.glass));
  m.push(addBox(r, s, `${id}_led`, 0.06, 0.02, 0.02, 0.18, 0.38, 0.09, M.green));
  m.push(addBox(r, s, `${id}_standNeck`, 0.06, 0.14, 0.06, 0, 0.42, -0.02, M.metal));
  m.push(addBox(r, s, `${id}_stand`, 0.22, 0.06, 0.18, 0, 0.34, 0.02, M.metal));
  m.push(addCyl(r, s, `${id}_hinge`, 0.04, 0.08, 0, 0.34, -0.02, M.chrome, 6));
}

function buildPcTower(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_case`, 0.22, 0.48, 0.42, 0, 0.55, 0, M.black));
  m.push(addBox(r, s, `${id}_front`, 0.04, 0.46, 0.4, -0.1, 0.55, 0, M.darkGrey));
  m.push(addBox(r, s, `${id}_bay`, 0.06, 0.08, 0.32, -0.11, 0.62, 0.08, M.metal));
  m.push(addCyl(r, s, `${id}_fan`, 0.06, 0.12, 0, 0.18, 0.15, M.darkGrey, 8));
  for (let y = 0.35; y <= 0.72; y += 0.12) {
    m.push(addBox(r, s, `${id}_vent${y}`, 0.14, 0.02, 0.25, 0.12, y, 0.18, M.metal));
  }
  m.push(addCyl(r, s, `${id}_pwr`, 0.06, 0.05, 0, 0.32, 0.2, M.green, 6));
  m.push(addBox(r, s, `${id}_usb`, 0.04, 0.03, 0.06, 0.05, 0.38, 0.2, M.metal));
}

function buildKeyboard(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_body`, 0.48, 0.04, 0.18, 0, 0.28, 0, M.darkGrey));
  for (let row = 0; row < 4; row++) {
    m.push(addBox(r, s, `${id}_row${row}`, 0.4, 0.015, 0.03, 0, 0.3 + row * 0.005, -0.05 + row * 0.035, M.grey));
  }
  m.push(addBox(r, s, `${id}_space`, 0.18, 0.015, 0.04, 0, 0.31, 0.06, M.grey));
  m.push(addBox(r, s, `${id}_fn`, 0.32, 0.012, 0.025, 0, 0.298, -0.07, M.black));
}

function buildTv(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_cab`, 0.72, 0.55, 0.45, 0, 0.55, 0, M.black));
  m.push(addBox(r, s, `${id}_bezel`, 0.66, 0.48, 0.05, 0, 0.58, 0.23, M.darkGrey));
  m.push(addBox(r, s, `${id}_glass`, 0.58, 0.4, 0.04, 0, 0.58, 0.24, M.glass));
  m.push(addBox(r, s, `${id}_ctrl`, 0.25, 0.06, 0.12, 0, 0.32, 0.18, M.darkGrey));
  m.push(addCyl(r, s, `${id}_knob`, 0.05, 0.08, 0.12, 0.34, 0.2, M.chrome, 6));
  m.push(addBox(r, s, `${id}_vent`, 0.45, 0.05, 0.04, 0, 0.38, -0.2, M.metal));
  m.push(addBox(r, s, `${id}_ant`, 0.04, 0.35, 0.04, -0.15, 0.88, 0.15, M.metal));
  m.push(addBox(r, s, `${id}_ant2`, 0.03, 0.25, 0.03, 0.12, 0.82, 0.15, M.metal));
  m.push(addBox(r, s, `${id}_legL`, 0.06, 0.08, 0.18, -0.25, 0.24, 0, M.black));
  m.push(addBox(r, s, `${id}_legR`, 0.06, 0.08, 0.18, 0.25, 0.24, 0, M.black));
}

function buildRadio(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_body`, 0.38, 0.22, 0.22, 0, 0.28, 0, M.tan));
  m.push(addCyl(r, s, `${id}_dial`, 0.04, 0.12, 0.1, 0.32, 0.05, M.chrome, 8));
  m.push(addBox(r, s, `${id}_grill`, 0.28, 0.12, 0.04, 0, 0.28, -0.12, M.darkGrey));
}

function buildBarrelMetal(s, r, id, M, m) { makeBarrel(r, s, id, M.metal, null, M, m); }
function buildBarrelToxic(s, r, id, M, m) { makeBarrel(r, s, id, M.toxic, M.yellow, M, m); }

function buildCrateWood(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_box`, 0.85, 0.85, 0.85, 0, 0.42, 0, M.wood));
  m.push(addBox(r, s, `${id}_strap`, 0.9, 0.06, 0.12, 0, 0.42, 0.35, M.woodDk));
}

function buildCrateAmmo(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_box`, 0.85, 0.55, 0.55, 0, 0.28, 0, M.olive));
  m.push(addBox(r, s, `${id}_lbl`, 0.35, 0.18, 0.06, 0, 0.32, 0.28, M.yellow));
}

function buildPallet(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_top`, 1.15, 0.06, 0.95, 0, 0.18, 0, M.wood));
  for (let z = -0.35; z <= 0.35; z += 0.35) {
    m.push(addBox(r, s, `${id}_sl${z}`, 1.1, 0.06, 0.1, 0, 0.09, z, M.woodDk));
  }
}

function buildTire(s, r, id, M, m) {
  m.push(addWheel(r, s, `${id}_t`, 0, 0.35, 0, 0.72, M.black, 0.28));
  m.push(addCyl(r, s, `${id}_hub`, 0.12, 0.28, 0, 0.35, 0, M.metal, 8));
}

function buildTireStack(s, r, id, M, m) {
  for (let i = 0; i < 3; i++) {
    m.push(addCyl(r, s, `${id}_t${i}`, 0.26, 0.72, 0, 0.13 + i * 0.26, 0, M.black, 10));
  }
}

function buildFuelCan(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_body`, 0.32, 0.38, 0.22, 0, 0.35, 0, M.red));
  m.push(addBox(r, s, `${id}_spout`, 0.08, 0.12, 0.08, 0.12, 0.48, 0, M.black));
  m.push(addBox(r, s, `${id}_hdl`, 0.04, 0.18, 0.22, 0, 0.58, 0, M.black));
}

function buildWaterJug(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_jug`, 0.42, 0.35, 0, 0.35, 0, M.blue, 8));
  m.push(addCyl(r, s, `${id}_cap`, 0.08, 0.12, 0, 0.62, 0, M.white, 6));
  m.push(addBox(r, s, `${id}_hdl`, 0.04, 0.15, 0.18, 0.18, 0.45, 0, M.blue));
}

function buildWheelbarrow(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_tray`, 0.75, 0.18, 0.85, 0, 0.55, -0.15, M.metal));
  m.push(addBox(r, s, `${id}_trayLip`, 0.72, 0.05, 0.06, 0, 0.64, 0.28, M.metal));
  m.push(addCyl(r, s, `${id}_legL`, 0.65, 0.05, -0.15, 0.32, 0.42, M.darkGrey, 6));
  m.push(addCyl(r, s, `${id}_legR`, 0.65, 0.05, 0.15, 0.32, 0.42, M.darkGrey, 6));
  m.push(addWheel(r, s, `${id}_w`, 0, 0.35, 0.55, 0.45, M.black, 0.22));
  m.push(addCyl(r, s, `${id}_axle`, 0.04, 0.06, 0, 0.35, 0.55, M.metal, 6));
  m.push(addBox(r, s, `${id}_hdlL`, 0.04, 0.04, 0.62, -0.18, 0.72, -0.58, M.wood));
  m.push(addBox(r, s, `${id}_hdlR`, 0.04, 0.04, 0.62, 0.18, 0.72, -0.58, M.wood));
  m.push(addBox(r, s, `${id}_grip`, 0.38, 0.05, 0.05, 0, 0.76, -0.88, M.woodDk));
  m.push(addBox(r, s, `${id}_brace`, 0.04, 0.04, 0.35, 0, 0.62, -0.25, M.metal));
}

function buildLadder(s, r, id, M, m) {
  const rot = Math.PI / 6;
  const sideL = addBox(r, s, `${id}_sideL`, 0.06, 2.25, 0.1, -0.2, 1.1, 0, M.wood);
  sideL.rotation.x = rot;
  m.push(sideL);
  const sideR = addBox(r, s, `${id}_sideR`, 0.06, 2.25, 0.1, 0.2, 1.1, 0, M.wood);
  sideR.rotation.x = rot;
  m.push(sideR);
  for (let y = 0.32; y <= 1.88; y += 0.26) {
    const rung = addBox(r, s, `${id}_r${y}`, 0.38, 0.045, 0.07, 0, y, 0.06, M.woodDk);
    rung.rotation.x = rot;
    m.push(rung);
  }
  const cap = addBox(r, s, `${id}_cap`, 0.42, 0.05, 0.08, 0, 2.02, 0.08, M.metal);
  cap.rotation.x = rot;
  m.push(cap);
  m.push(addBox(r, s, `${id}_footPad`, 0.5, 0.04, 0.35, 0, 0.02, 0.15, M.black));
}

function buildTentSmall(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_base`, 2.0, 0.08, 2.0, 0, 0.04, 0, M.canvas));
  const panels = [
    [2.05, 0.05, 1.05, Math.PI / 4, 0],
    [2.05, 0.05, 1.05, -Math.PI / 4, 0],
    [2.05, 0.05, 1.05, 0, Math.PI / 2],
    [2.05, 0.05, 1.05, 0, -Math.PI / 2],
  ];
  panels.forEach(([w, h, d, rx, rz], i) => {
    const p = addBox(r, s, `${id}_panel${i}`, w, h, d, 0, 0.65, 0, i < 2 ? M.olive : M.canvas);
    p.rotation.x = rx;
    if (rz) p.rotation.z = rz;
    m.push(p);
  });
  for (const [lx, lz] of [[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95]]) {
    m.push(addCyl(r, s, `${id}_pole${lx}`, 1.05, 0.045, lx, 0.52, lz, M.woodDk, 6));
    m.push(addBox(r, s, `${id}_stake${lx}`, 0.06, 0.12, 0.06, lx, 0.06, lz, M.metal));
  }
  m.push(addCyl(r, s, `${id}_pole`, 1.15, 0.055, 0, 0.58, 0, M.woodDk, 8));
  m.push(addBox(r, s, `${id}_guyL`, 0.02, 0.02, 1.2, -0.95, 0.35, 0.45, M.tan));
  m.push(addBox(r, s, `${id}_guyR`, 0.02, 0.02, 1.2, 0.95, 0.35, -0.45, M.tan));
}

function buildTentCamp(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_base`, 2.8, 0.08, 2.4, 0, 0.04, 0, M.tan));
  const r1 = addBox(r, s, `${id}_r1`, 3.0, 0.08, 1.55, 0, 1.18, 0, M.canvas);
  r1.rotation.x = Math.PI / 5;
  m.push(r1);
  const r2 = addBox(r, s, `${id}_r2`, 3.0, 0.08, 1.55, 0, 1.18, 0, M.olive);
  r2.rotation.x = -Math.PI / 5;
  m.push(r2);
  const flap = addBox(r, s, `${id}_flap`, 1.0, 0.06, 0.85, 0, 0.55, 1.22, M.canvas);
  flap.rotation.x = 0.35;
  m.push(flap);
  for (const [lx, lz, h] of [[-1.35, 0, 1.25], [1.35, 0, 1.25], [0, -1.15, 1.15], [0, 1.15, 1.15]]) {
    m.push(addCyl(r, s, `${id}_pole${lx}${lz}`, h, 0.06, lx, h * 0.5, lz, M.woodDk, 8));
  }
  m.push(addCyl(r, s, `${id}_ridge`, 2.9, 0.05, 0, 1.22, 0, M.woodDk, 6));
  for (const z of [-1.0, 1.0]) {
    m.push(addBox(r, s, `${id}_wall${z}`, 2.6, 0.05, 0.06, 0, 0.65, z, M.canvas));
  }
}

function buildSleepingBag(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_bag`, 0.65, 0.12, 1.9, 0, 0.12, 0, M.green));
  m.push(addBox(r, s, `${id}_hood`, 0.55, 0.18, 0.35, 0, 0.15, 0.75, M.olive));
}

function buildLightPole(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_pole`, 6.5, 0.18, 0, 3.25, 0, M.metal, 10));
  m.push(addCyl(r, s, `${id}_base`, 0.15, 0.35, 0, 0.08, 0, M.concrete, 8));
  for (let y = 0.8; y <= 6.0; y += 1.2) {
    m.push(addBox(r, s, `${id}_collar${y}`, 0.22, 0.05, 0.22, 0, y, 0, M.darkGrey));
  }
  m.push(addBox(r, s, `${id}_arm`, 1.55, 0.1, 0.1, 0.68, 6.38, 0, M.metal));
  m.push(addCyl(r, s, `${id}_armJ`, 0.12, 0.14, 0, 6.35, 0, M.metal, 6));
  m.push(addBox(r, s, `${id}_lampHousing`, 0.6, 0.22, 0.4, 1.38, 6.24, 0, M.darkGrey));
  m.push(addBox(r, s, `${id}_lens`, 0.48, 0.06, 0.32, 1.38, 6.12, 0, M.glass));
  m.push(addBox(r, s, `${id}_bulb`, 0.32, 0.08, 0.22, 1.38, 6.08, 0, M.amber));
  m.push(addBox(r, s, `${id}_cap`, 0.5, 0.06, 0.36, 1.38, 6.36, 0, M.metal));
}

function buildTrafficCone(s, r, id, M, m) {
  const cone = addCyl(r, s, `${id}_cone`, 0.72, 0.38, 0, 0.36, 0, M.orange, 8);
  m.push(cone);
  m.push(addCyl(r, s, `${id}_base`, 0.06, 0.42, 0, 0.03, 0, M.orange, 8));
  m.push(addBox(r, s, `${id}_stripe`, 0.06, 0.12, 0.28, 0, 0.45, 0, M.white));
}

function buildStopSign(s, r, id, M, m) {
  roadSignPost(r, s, id, M, m, M.red, 0.55, 0.55, 'oct');
  m.push(addBox(r, s, `${id}_reflBand`, 0.12, 0.1, 0.12, 0, 1.55, 0, M.white));
}
function buildYieldSign(s, r, id, M, m) { roadSignPost(r, s, id, M, m, M.yellow, 0.5, 0.5, 'tri'); }

function buildMailbox(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_post`, 1.1, 0.08, 0, 0.55, 0, M.black, 6));
  m.push(addBox(r, s, `${id}_box`, 0.42, 0.32, 0.55, 0, 1.0, 0.12, M.blue));
  m.push(addBox(r, s, `${id}_flag`, 0.02, 0.22, 0.12, 0.25, 1.05, 0.35, M.red));
}

function buildTrashCan(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_can`, 0.95, 0.52, 0, 0.48, 0, M.green, 10));
  m.push(addCyl(r, s, `${id}_lid`, 0.06, 0.55, 0, 0.96, 0, M.darkGrey, 10));
}

function buildDumpster(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_body`, 1.35, 1.2, 2.1, 0, 0.62, 0, M.green));
  for (let z = -0.85; z <= 0.85; z += 0.85) {
    m.push(addBox(r, s, `${id}_rib${z}`, 1.32, 0.06, 0.06, 0, 0.55, z, M.darkGrey));
  }
  const lid = addBox(r, s, `${id}_lid`, 1.3, 0.12, 2.05, 0, 1.25, -0.05, M.olive);
  lid.rotation.x = -0.12;
  m.push(lid);
  m.push(addBox(r, s, `${id}_lidHinge`, 1.25, 0.05, 0.08, 0, 1.2, -1.02, M.metal));
  m.push(addBox(r, s, `${id}_slot`, 0.8, 0.06, 0.06, 0, 1.18, 1.02, M.darkGrey));
  for (const [lx, lz] of [[-0.62, 0.95], [0.62, 0.95], [-0.62, -0.95], [0.62, -0.95]]) {
    m.push(addWheel(r, s, `${id}_w${lx}`, lx, 0.22, lz, 0.32, M.black, 0.14));
    m.push(addCyl(r, s, `${id}_ax${lx}`, 0.04, 0.08, lx, 0.22, lz, M.metal, 6));
  }
  m.push(addBox(r, s, `${id}_bar`, 0.06, 0.85, 0.06, 0.65, 0.72, 1.02, M.metal));
}

function buildFireHydrant(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_body`, 0.85, 0.32, 0, 0.42, 0, M.red, 8));
  m.push(addCyl(r, s, `${id}_cap`, 0.12, 0.28, 0, 0.9, 0, M.red, 8));
  m.push(addCyl(r, s, `${id}_nozL`, 0.08, 0.12, -0.22, 0.55, 0, M.chrome, 6));
  m.push(addCyl(r, s, `${id}_nozR`, 0.08, 0.12, 0.22, 0.55, 0, M.chrome, 6));
}

function buildBench(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_seat`, 1.55, 0.08, 0.5, 0, 0.52, 0, M.wood));
  m.push(addBox(r, s, `${id}_back`, 1.55, 0.45, 0.08, 0, 0.78, -0.22, M.wood));
  for (const lx of [-0.68, 0.68]) {
    m.push(addBox(r, s, `${id}_leg${lx}`, 0.08, 0.5, 0.45, lx, 0.25, 0, M.metal));
  }
}

function buildPicnicTable(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_top`, 1.85, 0.08, 1.1, 0, 0.78, 0, M.wood));
  for (const z of [-0.42, 0.42]) {
    m.push(addBox(r, s, `${id}_bench${z}`, 1.75, 0.08, 0.35, 0, 0.48, z, M.wood));
  }
  for (const [lx, lz] of [[-0.75, 0], [0.75, 0]]) {
    m.push(addBox(r, s, `${id}_leg${lx}`, 0.08, 0.75, 0.95, lx, 0.38, lz, M.woodDk));
  }
}

function buildSwingSet(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_pl`, 2.2, 0.1, -1.2, 1.1, 0, M.metal, 10));
  m.push(addCyl(r, s, `${id}_pr`, 2.2, 0.1, 1.2, 1.1, 0, M.metal, 10));
  for (const lx of [-1.2, 1.2]) {
    m.push(addBox(r, s, `${id}_foot${lx}`, 0.35, 0.05, 0.35, lx, 0.03, 0, M.metal));
    m.push(addBox(r, s, `${id}_brace${lx}`, 0.06, 0.06, 1.0, lx, 0.85, 0, M.metal));
  }
  m.push(addCyl(r, s, `${id}_bar`, 2.6, 0.08, 0, 2.25, 0, M.metal, 10));
  addBarSwing(r, s, id, M, m, -0.45);
  addBarSwing(r, s, id, M, m, 0.45);
}

function addBarSwing(parent, scene, id, M, meshes, lx) {
  meshes.push(addCyl(parent, scene, `${id}_chainA${lx}`, 0.65, 0.025, lx, 1.88, 0.08, M.metal, 6));
  meshes.push(addCyl(parent, scene, `${id}_chainB${lx}`, 0.65, 0.025, lx, 1.88, -0.08, M.metal, 6));
  meshes.push(addCyl(parent, scene, `${id}_chainC${lx}`, 0.58, 0.022, lx + 0.06, 1.28, 0, M.metal, 6));
  meshes.push(addCyl(parent, scene, `${id}_chainD${lx}`, 0.58, 0.022, lx - 0.06, 1.28, 0, M.metal, 6));
  meshes.push(addBox(parent, scene, `${id}_seat${lx}`, 0.38, 0.06, 0.22, lx, 0.92, 0, M.wood));
  meshes.push(addBox(parent, scene, `${id}_seatChain${lx}`, 0.32, 0.03, 0.06, lx, 0.96, 0, M.metal));
}

function buildSlide(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_pl`, 2.0, 0.1, -0.5, 1.0, 0, M.metal, 10));
  m.push(addCyl(r, s, `${id}_pr`, 2.0, 0.1, 0.5, 1.0, 0, M.metal, 10));
  const ramp = addBox(r, s, `${id}_slide`, 1.0, 0.06, 2.8, 0, 1.35, 0.8, M.red);
  ramp.rotation.x = -Math.PI / 5;
  m.push(ramp);
  const rampSideL = addBox(r, s, `${id}_railL`, 0.06, 0.12, 2.85, -0.48, 1.38, 0.78, M.yellow);
  rampSideL.rotation.x = -Math.PI / 5;
  m.push(rampSideL);
  const rampSideR = addBox(r, s, `${id}_railR`, 0.06, 0.12, 2.85, 0.48, 1.38, 0.78, M.yellow);
  rampSideR.rotation.x = -Math.PI / 5;
  m.push(rampSideR);
  for (let z = -0.4; z <= 1.8; z += 0.55) {
    const rail = addBox(r, s, `${id}_lat${z}`, 1.0, 0.05, 0.06, 0, 1.5 - z * 0.08, -0.1 + z, M.metal);
    rail.rotation.x = -Math.PI / 5;
    m.push(rail);
  }
  m.push(addBox(r, s, `${id}_plat`, 0.9, 0.08, 0.9, 0, 1.95, -0.55, M.metal));
  m.push(addBox(r, s, `${id}_guardL`, 0.06, 0.45, 0.9, -0.46, 2.15, -0.55, M.metal));
  m.push(addBox(r, s, `${id}_guardR`, 0.06, 0.45, 0.9, 0.46, 2.15, -0.55, M.metal));
  m.push(addCyl(r, s, `${id}_ladder`, 1.1, 0.06, 0.55, 0.55, 0.5, M.metal, 8));
  for (let y = 0.2; y <= 0.95; y += 0.18) {
    m.push(addBox(r, s, `${id}_rung${y}`, 0.35, 0.04, 0.06, 0.58, y, 0.52, M.metal));
  }
}

function buildSeesaw(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_pivot`, 0.38, 0.28, 0, 0.19, 0, M.metal, 10));
  m.push(addBox(r, s, `${id}_base`, 0.55, 0.06, 0.55, 0, 0.03, 0, M.concrete));
  m.push(addCyl(r, s, `${id}_pin`, 0.12, 0.08, 0, 0.42, 0, M.chrome, 6));
  const plank = addBox(r, s, `${id}_plank`, 0.35, 0.06, 2.8, 0, 0.48, 0, M.wood);
  plank.rotation.z = 0.15;
  m.push(plank);
  m.push(addBox(r, s, `${id}_plankEdge`, 0.38, 0.04, 2.82, 0, 0.5, 0, M.woodDk));
  m.push(addBox(r, s, `${id}_h1`, 0.35, 0.12, 0.12, 0, 0.55, -1.15, M.metal));
  m.push(addBox(r, s, `${id}_h2`, 0.35, 0.12, 0.12, 0, 0.42, 1.1, M.metal));
  m.push(addBox(r, s, `${id}_grip1`, 0.25, 0.04, 0.08, 0, 0.62, -1.15, M.yellow));
  m.push(addBox(r, s, `${id}_grip2`, 0.25, 0.04, 0.08, 0, 0.49, 1.1, M.yellow));
}

function tombInscription(parent, scene, id, M, meshes, y, w) {
  meshes.push(addBox(parent, scene, `${id}_inset`, w * 0.55, 0.18, 0.04, 0, y, 0.05, M.darkGrey));
  meshes.push(addBox(parent, scene, `${id}_line1`, w * 0.4, 0.03, 0.03, 0, y + 0.05, 0.06, M.grey));
  meshes.push(addBox(parent, scene, `${id}_line2`, w * 0.32, 0.03, 0.03, 0, y - 0.05, 0.06, M.grey));
}

function buildTombstoneA(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_base`, 0.5, 0.08, 0.35, 0, 0.04, 0, M.concrete));
  m.push(addBox(r, s, `${id}_stem`, 0.12, 0.55, 0.12, 0, 0.35, 0, M.concrete));
  m.push(addBox(r, s, `${id}_cross`, 0.42, 0.12, 0.12, 0, 0.7, 0, M.concrete));
  tombInscription(r, s, id, M, m, 0.38, 0.45);
}

function buildTombstoneB(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_slab`, 0.55, 0.75, 0.12, 0, 0.38, 0, M.concrete));
  m.push(addBox(r, s, `${id}_arch`, 0.42, 0.15, 0.1, 0, 0.7, 0, M.concrete));
  m.push(addBox(r, s, `${id}_base`, 0.6, 0.1, 0.28, 0, 0.05, 0, M.concrete));
  tombInscription(r, s, id, M, m, 0.42, 0.5);
}

function buildTombstoneC(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_round`, 0.7, 0.55, 0, 0.35, 0, M.concrete, 10));
  m.push(addBox(r, s, `${id}_base`, 0.55, 0.1, 0.28, 0, 0.05, 0, M.concrete));
  m.push(addCyl(r, s, `${id}_insetRing`, 0.35, 0.38, 0, 0.35, 0.02, M.darkGrey, 10));
  tombInscription(r, s, id, M, m, 0.36, 0.42);
}

function buildCoffin(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_box`, 0.65, 0.35, 2.1, 0, 0.25, 0, M.woodDk));
  for (let z = -0.85; z <= 0.85; z += 0.85) {
    m.push(addBox(r, s, `${id}_band${z}`, 0.66, 0.05, 0.06, 0, 0.25, z, M.wood));
  }
  m.push(addBox(r, s, `${id}_lid`, 0.6, 0.08, 1.05, 0, 0.46, 0.32, M.wood));
  m.push(addBox(r, s, `${id}_lidSeam`, 0.58, 0.03, 0.04, 0, 0.42, 0.15, M.darkGrey));
  m.push(addBox(r, s, `${id}_lidSeam2`, 0.58, 0.03, 0.04, 0, 0.42, -0.2, M.darkGrey));
  m.push(addCyl(r, s, `${id}_hdlL`, 0.25, 0.05, -0.22, 0.48, -0.55, M.metal, 6));
  m.push(addCyl(r, s, `${id}_hdlR`, 0.25, 0.05, 0.22, 0.48, -0.55, M.metal, 6));
}

function buildGraveMound(s, r, id, M, m) {
  m.push(addSphere(r, s, `${id}_mound`, 2.2, 0, 0.55, 0, M.dirt, 10));
  m.push(addSphere(r, s, `${id}_mound2`, 1.4, -0.65, 0.38, 0.35, M.dirtDk, 8));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    m.push(addSphere(r, s, `${id}_clump${i}`, 0.35,
      Math.cos(a) * 0.85, 0.22 + (i % 3) * 0.08, Math.sin(a) * 0.85, M.dirt, 6));
  }
  m.push(addBox(r, s, `${id}_cross`, 0.08, 0.55, 0.08, 0, 0.95, 0.4, M.woodDk));
  m.push(addBox(r, s, `${id}_crossArm`, 0.35, 0.06, 0.06, 0, 1.05, 0.4, M.woodDk));
}

function buildShoppingCart(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_basket`, 0.55, 0.65, 0.75, 0, 0.72, 0, M.metal));
  m.push(addCyl(r, s, `${id}_frame`, 0.85, 0.05, 0, 0.42, 0, M.metal, 6));
  for (const [lx, lz] of [[-0.22, 0.28], [0.22, 0.28], [-0.22, -0.28]]) {
    m.push(addWheel(r, s, `${id}_w${lx}`, lx, 0.22, lz, 0.22, M.black, 0.08));
  }
  m.push(addBox(r, s, `${id}_hdl`, 0.04, 0.9, 0.04, 0, 0.95, -0.38, M.metal));
}

function buildVending(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_body`, 0.85, 1.75, 0.75, 0, 0.88, 0, M.red));
  m.push(addBox(r, s, `${id}_glass`, 0.65, 1.0, 0.06, 0, 1.0, 0.38, M.glass));
  m.push(addBox(r, s, `${id}_slot`, 0.35, 0.12, 0.06, 0, 0.35, 0.38, M.darkGrey));
}

function buildPayphone(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_hood`, 0.48, 1.1, 0.38, 0, 1.2, 0, M.blue));
  m.push(addBox(r, s, `${id}_base`, 0.42, 0.35, 0.35, 0, 0.42, 0, M.metal));
  m.push(addCyl(r, s, `${id}_cord`, 0.5, 0.03, 0.15, 0.75, 0.1, M.black, 6));
}

function buildAtm(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_body`, 0.58, 1.65, 0.48, 0, 0.82, 0, M.grey));
  m.push(addBox(r, s, `${id}_screen`, 0.38, 0.35, 0.06, 0, 1.05, 0.25, M.glass));
  m.push(addBox(r, s, `${id}_slot`, 0.28, 0.08, 0.06, 0, 0.55, 0.25, M.darkGrey));
}

function buildBillboard(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_p1`, 5.5, 0.2, -0.55, 2.75, 0, M.metal, 6));
  m.push(addCyl(r, s, `${id}_p2`, 5.5, 0.2, 0.55, 2.75, 0, M.metal, 6));
  m.push(addBox(r, s, `${id}_board`, 3.5, 2.0, 0.12, 0, 4.2, 0, M.white));
  m.push(addBox(r, s, `${id}_ad`, 3.2, 1.7, 0.06, 0, 4.25, 0.08, M.red));
}

function buildRoadBlocker(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_base`, 0.35, 0.85, 1.8, 0, 0.42, 0, M.concrete));
  m.push(addBox(r, s, `${id}_stripe`, 0.08, 0.25, 1.5, 0.15, 0.55, 0, M.yellow));
}

function buildSpikeStrip(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_base`, 0.35, 0.08, 2.8, 0, 0.12, 0, M.black));
  for (let z = -1.2; z <= 1.2; z += 0.35) {
    const spike = addBox(r, s, `${id}_sp${z}`, 0.06, 0.22, 0.06, 0, 0.28, z, M.metal);
    spike.rotation.x = 0.4;
    m.push(spike);
  }
}

function buildGeneratorBox(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_gen`, 0.85, 0.65, 0.65, 0, 0.52, 0, M.yellow));
  m.push(addCyl(r, s, `${id}_ex`, 0.35, 0.1, 0.35, 0.75, 0.2, M.black, 6));
  m.push(addBox(r, s, `${id}_panel`, 0.35, 0.25, 0.06, 0, 0.55, 0.32, M.darkGrey));
}

function buildToolbox(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_box`, 0.48, 0.28, 0.28, 0, 0.22, 0, M.red));
  m.push(addBox(r, s, `${id}_lid`, 0.48, 0.06, 0.28, 0, 0.38, 0, M.red));
  m.push(addCyl(r, s, `${id}_hdl`, 0.28, 0.05, 0, 0.48, 0, M.chrome, 6));
}

function buildGasPump(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_body`, 0.55, 1.35, 0.55, 0, 0.68, 0, M.white));
  m.push(addBox(r, s, `${id}_face`, 0.42, 0.55, 0.06, 0, 0.85, 0.28, M.red));
  m.push(addCyl(r, s, `${id}_hose`, 0.65, 0.05, 0.22, 0.35, 0.15, M.black, 6));
  m.push(addBox(r, s, `${id}_noz`, 0.08, 0.15, 0.08, 0.3, 0.25, 0.35, M.metal));
}

function buildFuelTankGround(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_tank`, 1.2, 1.4, 0, 0.6, 0, M.metal, 10));
  m.push(addBox(r, s, `${id}_legs`, 2.4, 0.12, 0.15, 0, 0.06, 0, M.darkGrey));
  m.push(addCyl(r, s, `${id}_cap`, 0.15, 0.22, 0, 1.28, 0, M.yellow, 6));
}

function buildPipeStack(s, r, id, M, m) {
  for (let i = 0; i < 3; i++) {
    m.push(addCyl(r, s, `${id}_p${i}`, 1.8, 0.28, -0.3 + i * 0.3, 0.9, 0.15, M.metal, 8));
  }
  m.push(addBox(r, s, `${id}_strap`, 0.08, 0.35, 1.0, 0, 0.5, 0, M.darkGrey));
}

function buildConcreteRubble(s, r, id, M, m) {
  const chunks = [
    [0.6, 0.35, 0.5, 0, 0.2, 0], [0.45, 0.22, 0.38, -0.35, 0.15, -0.3],
    [0.3, 0.28, 0.35, -0.2, 0.4, -0.35], [0.35, 0.18, 0.42, 0.28, 0.22, 0.32],
    [0.22, 0.15, 0.55, -0.12, 0.12, 0.42], [0.5, 0.12, 0.28, 0.45, 0.08, -0.22],
    [0.18, 0.25, 0.22, -0.42, 0.18, 0.15],
  ];
  chunks.forEach(([w, h, d, lx, ly, lz], i) => {
    const box = addBox(r, s, `${id}_c${i}`, w, h, d, lx, ly, lz, M.concrete);
    if (i % 2) box.rotation.y = i * 0.35;
    m.push(box);
    m.push(addBox(r, s, `${id}_rebar${i}`, 0.04, 0.35, 0.04, lx + 0.05, ly + h * 0.5, lz, M.rust));
  });
}

function buildWoodDebris(s, r, id, M, m) {
  for (let i = 0; i < 9; i++) {
    const p = addBox(r, s, `${id}_pl${i}`, 0.45 + (i % 3) * 0.12, 0.07, 0.16,
      (i - 4) * 0.22, 0.06 + (i % 4) * 0.05, (i % 3 - 1) * 0.18, i % 2 ? M.woodDk : M.wood);
    p.rotation.y = i * 0.38;
    p.rotation.x = (i % 3) * 0.08;
    m.push(p);
  }
  m.push(addBox(r, s, `${id}_beam`, 0.12, 0.12, 0.85, 0.15, 0.18, -0.12, M.woodDk));
  m.push(addCyl(r, s, `${id}_nail`, 0.08, 0.04, -0.2, 0.12, 0.25, M.metal, 6));
}

function buildScrapPile(s, r, id, M, m) {
  const glow = solidMat(s, `scrap_glow_${id}`, 0.75, 0.55, 0.2, {
    spec: 0.22,
    emissive: new Color3(0.18 + (id.length % 5) * 0.04, 0.1, 0.03),
  });
  const bits = [
    [0.65, 0.25, 0.45, 0, 0.15, 0, M.metal],
    [0.45, 0.18, 0.55, 0.25, 0.22, -0.2, M.darkGrey],
    [0.35, 0.15, 0.35, -0.22, 0.18, 0.18, M.rust],
    [0.28, 0.12, 0.5, 0.15, 0.28, 0.22, glow],
    [0.22, 0.1, 0.4, -0.35, 0.12, -0.15, M.darkGrey],
  ];
  bits.forEach(([w, h, d, lx, ly, lz, mat], i) => m.push(addBox(r, s, `${id}_s${i}`, w, h, d, lx, ly, lz, mat)));
  m.push(addCyl(r, s, `${id}_pipe`, 0.55, 0.18, 0.18, 0.28, -0.12, M.rust, 8));
  m.push(addCyl(r, s, `${id}_pipe2`, 0.42, 0.15, -0.28, 0.22, 0.32, M.metal, 8));
  for (let i = 0; i < 4; i++) {
    m.push(addBox(r, s, `${id}_shard${i}`, 0.12, 0.04, 0.35, (i - 1.5) * 0.2, 0.06, (i % 2) * 0.15, M.grey));
  }
}

function buildWatchtowerSmall(s, r, id, M, m) {
  for (const [lx, lz] of [[-1.0, -1.0], [1.0, -1.0], [-1.0, 1.0], [1.0, 1.0]]) {
    m.push(addCyl(r, s, `${id}_leg${lx}${lz}`, 3.5, 0.15, lx, 1.75, lz, M.woodDk, 6));
  }
  m.push(addBox(r, s, `${id}_deck`, 2.2, 0.12, 2.2, 0, 3.5, 0, M.wood));
  m.push(addBox(r, s, `${id}_rail`, 2.2, 0.65, 0.08, 0, 3.95, 1.05, M.woodDk));
  m.push(addBox(r, s, `${id}_roof`, 2.4, 0.08, 2.4, 0, 4.35, 0, M.olive));
  m.push(addBox(r, s, `${id}_ladder`, 0.35, 3.2, 0.08, 1.0, 1.6, 1.05, M.metal));
}

function buildFlagPole(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_pole`, 5.5, 0.08, 0, 2.75, 0, M.metal, 8));
  m.push(addBox(r, s, `${id}_flag`, 0.85, 0.55, 0.06, 0.35, 4.5, 0.05, M.red));
  m.push(addSphere(r, s, `${id}_ball`, 0.15, 0, 5.55, 0, M.yellow, 6));
}

function buildSatelliteDish(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_post`, 1.2, 0.12, 0, 0.6, 0, M.metal, 6));
  const dish = addCyl(r, s, `${id}_dish`, 0.12, 1.1, 0, 1.15, 0.2, M.white, 10);
  dish.rotation.x = Math.PI / 3;
  m.push(dish);
  m.push(addCyl(r, s, `${id}_feed`, 0.25, 0.08, 0, 1.35, 0.45, M.metal, 6));
}

function buildAcUnit(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_body`, 0.75, 0.55, 0.55, 0, 0.42, 0, M.grey));
  m.push(addCyl(r, s, `${id}_fan`, 0.08, 0.35, 0, 0.48, 0.35, M.darkGrey, 8));
  m.push(addBox(r, s, `${id}_vent`, 0.55, 0.08, 0.08, 0, 0.72, 0.28, M.metal));
}

function buildWaterCooler(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_jug`, 0.42, 0.38, 0, 0.55, 0, M.blue, 8));
  m.push(addBox(r, s, `${id}_base`, 0.35, 0.85, 0.35, 0, 0.42, 0, M.white));
  m.push(addBox(r, s, `${id}_tap`, 0.08, 0.12, 0.12, 0.18, 0.35, 0.2, M.red));
}

function buildFilingCabinet(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_cab`, 0.48, 1.25, 0.55, 0, 0.62, 0, M.grey));
  for (let y = 0.2; y <= 1.0; y += 0.25) {
    m.push(addBox(r, s, `${id}_dr${y}`, 0.4, 0.2, 0.06, 0, y, 0.28, M.darkGrey));
    m.push(addCyl(r, s, `${id}_kn${y}`, 0.06, 0.05, 0.15, y, 0.32, M.chrome, 6));
  }
}

function buildSafe(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_safe`, 0.58, 0.75, 0.58, 0, 0.38, 0, M.darkGrey));
  m.push(addCyl(r, s, `${id}_dial`, 0.12, 0.22, 0, 0.52, 0.28, M.chrome, 8));
  m.push(addBox(r, s, `${id}_hinge`, 0.08, 0.35, 0.06, 0.25, 0.55, 0.28, M.metal));
}

function buildStretcher(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_bed`, 0.65, 0.08, 1.85, 0, 0.42, 0, M.olive));
  m.push(addCyl(r, s, `${id}_fr`, 0.05, 0.45, 0, 0.22, 0.85, M.metal, 6));
  for (const z of [-0.75, 0.75]) {
    m.push(addCyl(r, s, `${id}_leg${z}`, 0.35, 0.05, 0, 0.2, z, M.metal, 6));
  }
}

function buildGurney(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_bed`, 0.75, 0.1, 2.0, 0, 0.55, 0, M.white));
  for (const [lx, lz] of [[-0.3, 0.85], [0.3, 0.85], [-0.3, -0.85], [0.3, -0.85]]) {
    m.push(addWheel(r, s, `${id}_w${lx}`, lx, 0.32, lz, 0.22, M.black, 0.12));
  }
  m.push(addCyl(r, s, `${id}_rail`, 1.9, 0.04, 0, 0.75, -0.95, M.metal, 6));
}

function buildIvStand(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_pole`, 1.6, 0.05, 0, 0.8, 0, M.chrome, 6));
  m.push(addCyl(r, s, `${id}_base`, 0.06, 0.45, 0, 0.03, 0, M.metal, 8));
  m.push(addBox(r, s, `${id}_bag`, 0.22, 0.32, 0.08, 0.15, 1.0, 0, M.white));
  m.push(addCyl(r, s, `${id}_drip`, 0.5, 0.02, 0, 0.35, 0.1, M.black, 6));
}

function buildTrashBag(s, r, id, M, m) {
  m.push(addSphere(r, s, `${id}_bag`, 0.55, 0, 0.28, 0, M.black, 6));
  m.push(addCyl(r, s, `${id}_tie`, 0.12, 0.22, 0, 0.52, 0, M.black, 6));
}

function buildCardboardBox(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_box`, 0.48, 0.48, 0.48, 0, 0.35, 0, M.cardboard));
  m.push(addBox(r, s, `${id}_flap`, 0.45, 0.06, 0.22, 0, 0.62, 0.12, M.cardboard));
}

function buildPaintCan(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_can`, 0.28, 0.22, 0, 0.22, 0, M.blue, 8));
  m.push(addCyl(r, s, `${id}_lid`, 0.04, 0.24, 0, 0.36, 0, M.metal, 8));
  m.push(addCyl(r, s, `${id}_wire`, 0.18, 0.04, 0, 0.42, 0, M.metal, 6));
}

function buildOilDrumOpen(s, r, id, M, m) { makeBarrel(r, s, id, M.black, M.yellow, M, m, true); }

function buildCableSpool(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_core`, 0.55, 0.35, 0, 0.28, 0, M.woodDk, 10));
  m.push(addCyl(r, s, `${id}_rim1`, 0.12, 1.05, 0, 0.28, 0, M.wood, 10));
  m.push(addCyl(r, s, `${id}_rim2`, 0.12, 1.05, 0, 0.16, 0, M.wood, 10));
  m.push(addCyl(r, s, `${id}_cable`, 0.35, 0.75, 0, 0.22, 0, M.black, 10));
}

function buildTrafficBarrel(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_barrel`, 0.95, 0.55, 0, 0.48, 0, M.orange, 10));
  m.push(addBox(r, s, `${id}_stripe1`, 0.08, 0.12, 0.52, 0.28, 0.55, 0, M.white));
  m.push(addBox(r, s, `${id}_stripe2`, 0.08, 0.12, 0.52, 0.28, 0.35, 0, M.white));
  m.push(addCyl(r, s, `${id}_base`, 0.08, 0.58, 0, 0.04, 0, M.black, 10));
}

function buildCautionSign(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_legs`, 0.7, 0.05, 0.05, -0.3, 0.45, 0, M.metal));
  m.push(addBox(r, s, `${id}_legs2`, 0.7, 0.05, 0.05, 0.3, 0.45, 0, M.metal));
  m.push(addBox(r, s, `${id}_sign`, 0.75, 0.55, 0.06, 0, 0.78, 0, M.yellow));
  m.push(addBox(r, s, `${id}_icon`, 0.35, 0.25, 0.06, 0, 0.8, 0.05, M.black));
}

function buildRoadSignBlank(s, r, id, M, m) {
  roadSignPost(r, s, id, M, m, M.grey, 0.65, 0.45, 'rect');
}

function buildManhole(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_cover`, 0.06, 0.95, 0, 0.03, 0, M.darkGrey, 10));
  m.push(addBox(r, s, `${id}_slot`, 0.35, 0.04, 0.06, 0, 0.05, 0, M.metal));
}

function buildParkingMeter(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_post`, 1.05, 0.1, 0, 0.52, 0, M.metal, 6));
  m.push(addCyl(r, s, `${id}_head`, 0.35, 0.22, 0, 0.95, 0, M.grey, 8));
  m.push(addBox(r, s, `${id}_coin`, 0.08, 0.12, 0.08, 0.1, 0.88, 0.12, M.chrome));
}

function buildBikeRack(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_loop`, 0.08, 1.8, -0.35, 0.35, 0, M.metal, 10));
  m.push(addCyl(r, s, `${id}_loop2`, 0.08, 1.8, 0.35, 0.35, 0, M.metal, 10));
  m.push(addBox(r, s, `${id}_base`, 1.0, 0.08, 0.12, 0, 0.04, 0, M.metal));
}

function buildNewspaperBox(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_box`, 0.42, 0.95, 0.38, 0, 0.48, 0, M.blue));
  m.push(addBox(r, s, `${id}_slot`, 0.35, 0.12, 0.06, 0, 0.55, 0.2, M.glass));
}

function buildPlanter(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_pot`, 0.75, 0.45, 0.75, 0, 0.22, 0, M.concrete));
  m.push(addSphere(r, s, `${id}_shrub`, 0.55, 0, 0.55, 0, M.green, 6));
}

function buildBollard(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_post`, 0.85, 0.22, 0, 0.42, 0, M.yellow, 8));
  m.push(addCyl(r, s, `${id}_cap`, 0.08, 0.26, 0, 0.88, 0, M.black, 8));
}

function buildChainGate(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_pl`, 1.8, 0.12, -1.35, 0.9, 0, M.metal, 6));
  m.push(addCyl(r, s, `${id}_pr`, 1.8, 0.12, 1.35, 0.9, 0, M.metal, 6));
  for (let z = -1.2; z <= 1.2; z += 0.35) {
    m.push(addCyl(r, s, `${id}_lk${z}`, 0.06, 0.08, 0, 0.85, z, M.chrome, 6));
  }
}

function buildRazorWire(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_coil`, 0.35, 1.05, 0, 0.2, 0, M.metal, 12));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    m.push(addBox(r, s, `${id}_barb${i}`, 0.06, 0.06, 0.06,
      Math.cos(a) * 0.45, 0.25 + (i % 3) * 0.08, Math.sin(a) * 0.45, M.darkGrey));
  }
}

function buildCamoNet(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_p1`, 2.2, 0.08, -1.35, 1.1, -1.35, M.woodDk, 6));
  m.push(addCyl(r, s, `${id}_p2`, 2.2, 0.08, 1.35, 1.1, -1.35, M.woodDk, 6));
  m.push(addCyl(r, s, `${id}_p3`, 2.2, 0.08, -1.35, 1.1, 1.35, M.woodDk, 6));
  m.push(addCyl(r, s, `${id}_p4`, 2.2, 0.08, 1.35, 1.1, 1.35, M.woodDk, 6));
  m.push(addBox(r, s, `${id}_top1`, 2.8, 0.04, 0.08, 0, 2.15, 0, M.camo));
  m.push(addBox(r, s, `${id}_top2`, 0.08, 0.04, 2.8, 0, 2.15, 0, M.camo));
  m.push(addBox(r, s, `${id}_drape`, 2.6, 0.06, 2.6, 0, 1.6, 0, M.camo));
}

function buildSupplyDrop(s, r, id, M, m) {
  m.push(addBox(r, s, `${id}_crate`, 1.1, 0.85, 1.1, 0, 0.42, 0, M.olive));
  m.push(addBox(r, s, `${id}_strap`, 1.15, 0.08, 0.15, 0, 0.45, 0.35, M.tan));
  m.push(addBox(r, s, `${id}_chute`, 0.85, 0.04, 0.85, 0, 1.05, 0, M.canvas));
  m.push(addBox(r, s, `${id}_mark`, 0.45, 0.35, 0.06, 0, 0.5, 0.52, M.white));
}

function buildRadioTowerKit(s, r, id, M, m) {
  m.push(addCyl(r, s, `${id}_mast`, 4.5, 0.12, 0, 2.25, 0, M.metal, 6));
  for (let y = 0.8; y <= 4.0; y += 0.9) {
    m.push(addBox(r, s, `${id}_br${y}`, 0.8, 0.04, 0.8, 0, y, 0, M.metal));
  }
  m.push(addBox(r, s, `${id}_ant1`, 0.04, 0.65, 0.04, 0, 4.6, 0, M.metal));
  m.push(addBox(r, s, `${id}_ant2`, 0.04, 0.45, 0.04, 0.25, 4.2, 0, M.metal));
  m.push(addBox(r, s, `${id}_case`, 0.55, 0.35, 0.45, 0, 0.22, 0.55, M.yellow));
}

const BUILDERS = {
  prop_container_blue: buildContainerBlue,
  prop_container_red: buildContainerRed,
  prop_container_yellow: buildContainerYellow,
  prop_container_green: buildContainerGreen,
  prop_fence_chain: buildFenceChain,
  prop_fence_wood: buildFenceWood,
  prop_jersey_barrier: buildJerseyBarrier,
  prop_sandbags: buildSandbags,
  prop_barricade_wood: buildBarricadeWood,
  prop_couch_red: buildCouchRed,
  prop_chair_office: buildChairOffice,
  prop_chair_wood: buildChairWood,
  prop_table_wood: buildTableWood,
  prop_table_metal: buildTableMetal,
  prop_bed: buildBed,
  prop_desk: buildDesk,
  prop_bookshelf: buildBookshelf,
  prop_fridge: buildFridge,
  prop_monitor: buildMonitor,
  prop_pc_tower: buildPcTower,
  prop_keyboard: buildKeyboard,
  prop_tv: buildTv,
  prop_radio: buildRadio,
  prop_barrel_metal: buildBarrelMetal,
  prop_barrel_toxic: buildBarrelToxic,
  prop_crate_wood: buildCrateWood,
  prop_crate_ammo: buildCrateAmmo,
  prop_pallet: buildPallet,
  prop_tire: buildTire,
  prop_tire_stack: buildTireStack,
  prop_fuel_can: buildFuelCan,
  prop_water_jug: buildWaterJug,
  prop_wheelbarrow: buildWheelbarrow,
  prop_ladder: buildLadder,
  prop_tent_small: buildTentSmall,
  prop_tent_camp: buildTentCamp,
  prop_sleeping_bag: buildSleepingBag,
  prop_light_pole: buildLightPole,
  prop_traffic_cone: buildTrafficCone,
  prop_stop_sign: buildStopSign,
  prop_yield_sign: buildYieldSign,
  prop_mailbox: buildMailbox,
  prop_trash_can: buildTrashCan,
  prop_dumpster: buildDumpster,
  prop_fire_hydrant: buildFireHydrant,
  prop_bench: buildBench,
  prop_picnic_table: buildPicnicTable,
  prop_swing_set: buildSwingSet,
  prop_slide: buildSlide,
  prop_seesaw: buildSeesaw,
  prop_tombstone_a: buildTombstoneA,
  prop_tombstone_b: buildTombstoneB,
  prop_tombstone_c: buildTombstoneC,
  prop_coffin: buildCoffin,
  prop_grave_mound: buildGraveMound,
  prop_shopping_cart: buildShoppingCart,
  prop_vending: buildVending,
  prop_payphone: buildPayphone,
  prop_atm: buildAtm,
  prop_billboard: buildBillboard,
  prop_road_blocker: buildRoadBlocker,
  prop_spike_strip: buildSpikeStrip,
  prop_generator_box: buildGeneratorBox,
  prop_toolbox: buildToolbox,
  prop_gas_pump: buildGasPump,
  prop_fuel_tank_ground: buildFuelTankGround,
  prop_pipe_stack: buildPipeStack,
  prop_concrete_rubble: buildConcreteRubble,
  prop_wood_debris: buildWoodDebris,
  prop_scrap_pile: buildScrapPile,
  prop_sandbag_wall: buildSandbagWall,
  prop_watchtower_small: buildWatchtowerSmall,
  prop_flag_pole: buildFlagPole,
  prop_satellite_dish: buildSatelliteDish,
  prop_ac_unit: buildAcUnit,
  prop_water_cooler: buildWaterCooler,
  prop_filing_cabinet: buildFilingCabinet,
  prop_safe: buildSafe,
  prop_stretcher: buildStretcher,
  prop_gurney: buildGurney,
  prop_iv_stand: buildIvStand,
  prop_trash_bag: buildTrashBag,
  prop_cardboard_box: buildCardboardBox,
  prop_paint_can: buildPaintCan,
  prop_oil_drum_open: buildOilDrumOpen,
  prop_cable_spool: buildCableSpool,
  prop_traffic_barrel: buildTrafficBarrel,
  prop_caution_sign: buildCautionSign,
  prop_road_sign_blank: buildRoadSignBlank,
  prop_manhole: buildManhole,
  prop_parking_meter: buildParkingMeter,
  prop_bike_rack: buildBikeRack,
  prop_newspaper_box: buildNewspaperBox,
  prop_planter: buildPlanter,
  prop_bollard: buildBollard,
  prop_chain_gate: buildChainGate,
  prop_razor_wire: buildRazorWire,
  prop_camo_net: buildCamoNet,
  prop_supply_drop: buildSupplyDrop,
  prop_radio_tower_kit: buildRadioTowerKit,
};

export function buildProp(scene, id, x, z, yaw = 0) {
  const fn = BUILDERS[id];
  if (!fn) throw new Error(`Unknown prop id: ${id}`);
  const root = rootAt(scene, `prop_${id}`, x, z, yaw);
  const M = mats(scene);
  const meshes = [];
  fn(scene, root, id, M, meshes);
  return { root, id, meshes };
}