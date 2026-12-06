/**
 * Procedural Simple Apocalypse vehicles — detailed low-poly meshes (no GLB).
 */

import {
  solidMat, rootAt, addBox, addCyl, addSphere, rgb,
  addRimWheel, addBumper, addMirror, addPanelSeams,
} from './helpers.js';

export const VEHICLE_IDS = [
  'veh_tanker', 'veh_garbage', 'veh_log_truck', 'veh_fire', 'veh_monster', 'veh_armored_bus',
  'veh_tank', 'veh_apc', 'veh_cargo_van',
  'veh_buggy_white', 'veh_buggy_grey', 'veh_buggy_black',
  'veh_buggy_cage_white', 'veh_buggy_cage_grey', 'veh_buggy_cage_black',
  'veh_ambulance', 'veh_pickup_orange', 'veh_pickup_rusty', 'veh_pickup_grey', 'veh_pickup_blue',
  'veh_rv', 'veh_police',
  'veh_sedan_grey', 'veh_sedan_camo', 'veh_sedan_blue', 'veh_sedan_black',
  'veh_gen_trailer',
];

const WHEEL_TESS = 14;

function mats(scene) {
  return {
    wheel: solidMat(scene, 'vw', 0.12, 0.12, 0.12),
    glass: solidMat(scene, 'vgl', 0.45, 0.55, 0.62, { alpha: 0.55 }),
    chrome: solidMat(scene, 'vcr', 0.7, 0.72, 0.75, { spec: 0.25 }),
    black: solidMat(scene, 'vbk', ...rgb('#1c1c1c')),
    white: solidMat(scene, 'vwh', ...rgb('#eaeaea')),
    grey: solidMat(scene, 'vgy', ...rgb('#6a6d72')),
    darkGrey: solidMat(scene, 'vdg', ...rgb('#3d4044')),
    rust: solidMat(scene, 'vrs', ...rgb('#8b4a2a')),
    orange: solidMat(scene, 'vor', ...rgb('#d96a1f')),
    blue: solidMat(scene, 'vbl', ...rgb('#2a4f8a')),
    red: solidMat(scene, 'vrd', ...rgb('#b91c1c')),
    fireRed: solidMat(scene, 'vfr', ...rgb('#dc2626')),
    yellow: solidMat(scene, 'vyl', ...rgb('#e8c547')),
    busYellow: solidMat(scene, 'vby', ...rgb('#e5b82e')),
    green: solidMat(scene, 'vgn', ...rgb('#3d7a3a')),
    tankerGreen: solidMat(scene, 'vtg', ...rgb('#4a7c45')),
    olive: solidMat(scene, 'vol', ...rgb('#4f5d3a')),
    oliveDark: solidMat(scene, 'vod', ...rgb('#3a4530')),
    tan: solidMat(scene, 'vtn', ...rgb('#9a8b6e')),
    camoGrn: solidMat(scene, 'vcg', ...rgb('#4a6741')),
    camoTan: solidMat(scene, 'vct', ...rgb('#7a6b4f')),
    camoBrn: solidMat(scene, 'vcb', ...rgb('#5c4a38')),
    silver: solidMat(scene, 'vsv', ...rgb('#b8bcc4')),
    lightBar: solidMat(scene, 'vlb', 0.2, 0.45, 0.95),
    headLamp: solidMat(scene, 'vhl', 0.95, 0.92, 0.55),
    tailLamp: solidMat(scene, 'vtl', 0.85, 0.12, 0.1),
    seam: solidMat(scene, 'vsm', 0.08, 0.08, 0.09),
  };
}

const W4 = (hw, hz) => [
  [-hw, 0.32, hz], [hw, 0.32, hz], [-hw, 0.32, -hz], [hw, 0.32, -hz],
];

function rimAt(parent, scene, id, positions, d, M, meshes, w = 0.3, tess = WHEEL_TESS) {
  positions.forEach(([lx, ly, lz], i) => {
    meshes.push(...addRimWheel(parent, scene, `${id}_w${i}`, lx, ly, lz, d, M.wheel, M.chrome, M.darkGrey, w, tess));
  });
}

function undercarriage(parent, scene, id, w, d, lz, ly, mat, meshes) {
  meshes.push(addBox(parent, scene, `${id}_ucl`, w * 0.85, 0.06, d * 0.7, 0, ly, lz, mat));
}

function wheelArches(parent, scene, id, hw, zs, bodyY, bodyMat, meshes) {
  zs.forEach((z, i) => {
    meshes.push(addBox(parent, scene, `${id}_archL${i}`, 0.22, 0.18, 0.42, -hw + 0.02, bodyY + 0.22, z, bodyMat));
    meshes.push(addBox(parent, scene, `${id}_archR${i}`, 0.22, 0.18, 0.42, hw - 0.02, bodyY + 0.22, z, bodyMat));
  });
}

function grilleBars(parent, scene, id, w, y, z, M, meshes, n = 5) {
  meshes.push(addBox(parent, scene, `${id}_grille`, w, 0.42, 0.08, 0, y, z, M.darkGrey));
  const gap = 0.07;
  for (let i = 0; i < n; i++) {
    const oy = y - 0.14 + i * gap;
    meshes.push(addBox(parent, scene, `${id}_gr${i}`, w - 0.12, 0.04, 0.06, 0, oy, z + 0.02, M.chrome));
  }
}

function headTailLights(parent, scene, id, M, meshes, zF, zB, hw) {
  const wl = hw - 0.1;
  meshes.push(addBox(parent, scene, `${id}_hlbz`, 0.28, 0.18, 0.06, -wl, 0.52, zF, M.chrome));
  meshes.push(addBox(parent, scene, `${id}_hl`, 0.2, 0.12, 0.04, -wl, 0.52, zF + 0.02, M.headLamp));
  meshes.push(addBox(parent, scene, `${id}_hrbz`, 0.28, 0.18, 0.06, wl, 0.52, zF, M.chrome));
  meshes.push(addBox(parent, scene, `${id}_hr`, 0.2, 0.12, 0.04, wl, 0.52, zF + 0.02, M.headLamp));
  meshes.push(addBox(parent, scene, `${id}_tlcl`, 0.22, 0.14, 0.06, -wl, 0.48, zB, M.darkGrey));
  meshes.push(addBox(parent, scene, `${id}_tl`, 0.14, 0.1, 0.04, -wl, 0.48, zB - 0.02, M.tailLamp));
  meshes.push(addBox(parent, scene, `${id}_trcl`, 0.22, 0.14, 0.06, wl, 0.48, zB, M.darkGrey));
  meshes.push(addBox(parent, scene, `${id}_tr`, 0.14, 0.1, 0.04, wl, 0.48, zB - 0.02, M.tailLamp));
  meshes.push(addBox(parent, scene, `${id}_tctr`, 0.35, 0.08, 0.04, 0, 0.52, zB - 0.02, M.tailLamp));
}

function exhaustPipe(parent, scene, id, lx, lz, M, meshes) {
  meshes.push(addCyl(parent, scene, `${id}_exh`, 0.55, 0.1, lx, 0.38, lz, M.chrome, 10));
  meshes.push(addBox(parent, scene, `${id}_exhm`, 0.14, 0.12, 0.22, lx, 0.42, lz - 0.15, M.darkGrey));
}

function antenna(parent, scene, id, z, M, meshes) {
  meshes.push(addCyl(parent, scene, `${id}_ant`, 0.55, 0.025, 0.35, 1.12, z, M.black, 6));
  meshes.push(addSphere(parent, scene, `${id}_antt`, 0.06, 0.35, 1.4, z, M.chrome, 6));
}

function mudflaps(parent, scene, id, hw, zs, M, meshes) {
  zs.forEach((z, i) => {
    meshes.push(addBox(parent, scene, `${id}_mfL${i}`, 0.04, 0.32, 0.22, -hw - 0.08, 0.38, z, M.black));
    meshes.push(addBox(parent, scene, `${id}_mfR${i}`, 0.04, 0.32, 0.22, hw + 0.08, 0.38, z, M.black));
  });
}

function sideFuelTanks(parent, scene, id, z, len, M, meshes) {
  meshes.push(addCyl(parent, scene, `${id}_ftL`, len, 0.35, -1.15, 0.55, z, M.silver, 10));
  meshes.push(addCyl(parent, scene, `${id}_ftR`, len, 0.35, 1.15, 0.55, z, M.silver, 10));
}

function makeSedan(parent, scene, id, bodyMat, M, meshes, opts = {}) {
  const { hw = 0.95, len = 4.2, cabinZ = 0.15 } = opts;
  const bodyY = 0.52;
  const bodyH = 0.52;

  meshes.push(addBox(parent, scene, `${id}_body`, hw * 2, bodyH, len, 0, bodyY, 0, bodyMat));
  meshes.push(addBox(parent, scene, `${id}_hood`, hw * 2 - 0.08, 0.28, len * 0.36, 0, bodyY + 0.12, len * 0.28, bodyMat));
  meshes.push(addBox(parent, scene, `${id}_cabin`, hw * 2 - 0.2, 0.58, 1.85, 0, 1.02, cabinZ, bodyMat));
  meshes.push(addBox(parent, scene, `${id}_roof`, hw * 2 - 0.28, 0.06, 1.72, 0, 1.32, cabinZ, bodyMat));
  meshes.push(addBox(parent, scene, `${id}_winf`, hw * 2 - 0.35, 0.38, 0.06, 0, 1.05, cabinZ + 0.52, M.glass));
  meshes.push(addBox(parent, scene, `${id}_winr`, hw * 2 - 0.35, 0.38, 0.06, 0, 1.05, cabinZ - 0.55, M.glass));
  meshes.push(addBox(parent, scene, `${id}_winl`, 0.06, 0.35, 1.5, -hw + 0.08, 1.02, cabinZ, M.glass));
  meshes.push(addBox(parent, scene, `${id}_winr2`, 0.06, 0.35, 1.5, hw - 0.08, 1.02, cabinZ, M.glass));
  meshes.push(addBox(parent, scene, `${id}_pillL`, 0.08, 0.42, 0.08, -hw + 0.18, 1.02, cabinZ + 0.35, bodyMat));
  meshes.push(addBox(parent, scene, `${id}_pillR`, 0.08, 0.42, 0.08, hw - 0.18, 1.02, cabinZ + 0.35, bodyMat));
  meshes.push(addBox(parent, scene, `${id}_rockerL`, 0.06, 0.12, len * 0.82, -hw + 0.02, bodyY - 0.18, 0, bodyMat));
  meshes.push(addBox(parent, scene, `${id}_rockerR`, 0.06, 0.12, len * 0.82, hw - 0.02, bodyY - 0.18, 0, bodyMat));

  addPanelSeams(parent, scene, id, meshes, hw * 2, bodyH, len, bodyY, 0, M.seam);
  meshes.push(addBumper(parent, scene, `${id}_bf`, hw * 2 - 0.05, 0, bodyY - 0.22, len * 0.48, M.darkGrey));
  meshes.push(addBumper(parent, scene, `${id}_br`, hw * 2 - 0.05, 0, bodyY - 0.2, -len * 0.48, M.darkGrey));
  grilleBars(parent, scene, id, hw * 2 - 0.35, bodyY + 0.02, len * 0.47, M, meshes);
  headTailLights(parent, scene, id, M, meshes, len * 0.47, -len * 0.47, hw);
  meshes.push(...addMirror(parent, scene, `${id}_mirL`, -hw - 0.02, 0.95, cabinZ + 0.35, bodyMat, M.glass, -1));
  meshes.push(...addMirror(parent, scene, `${id}_mirR`, hw + 0.02, 0.95, cabinZ + 0.35, bodyMat, M.glass, 1));

  const wz = len * 0.32;
  wheelArches(parent, scene, id, hw, [wz, -wz], bodyY, bodyMat, meshes);
  undercarriage(parent, scene, id, hw * 2, len, 0, 0.28, M.black, meshes);
  exhaustPipe(parent, scene, id, -0.55, -len * 0.38, M, meshes);
  antenna(parent, scene, id, -len * 0.15, M, meshes);
  meshes.push(addBox(parent, scene, `${id}_plat`, 0.42, 0.08, 0.04, 0, bodyY - 0.05, -len * 0.46, M.chrome));

  rimAt(parent, scene, id, W4(hw, wz), 0.62, M, meshes);
}

function camoPatches(parent, scene, id, M, meshes) {
  const patches = [
    [0.35, 0.2, 0.5, -0.4, 0.62, 0.3, M.camoGrn],
    [0.4, 0.18, 0.45, 0.35, 0.6, -0.2, M.camoTan],
    [0.3, 0.22, 0.55, -0.2, 0.65, -0.8, M.camoBrn],
    [0.5, 0.15, 0.4, 0.5, 0.58, 0.7, M.camoGrn],
    [0.28, 0.16, 0.38, -0.55, 0.88, 0.55, M.camoTan],
    [0.32, 0.14, 0.42, 0.45, 0.7, -0.65, M.camoBrn],
  ];
  for (let i = 0; i < patches.length; i++) {
    const [w, h, d, lx, ly, lz, mat] = patches[i];
    meshes.push(addBox(parent, scene, `${id}_cp${i}`, w, h, d, lx, ly, lz, mat));
  }
}

function makePickup(parent, scene, id, bodyMat, M, meshes, opts = {}) {
  const { hw = 1.05, bedLen = 1.55, cabLen = 1.35 } = opts;
  const zCab = bedLen * 0.35;
  const bedZ = -bedLen * 0.35;

  meshes.push(addBox(parent, scene, `${id}_bed`, hw * 2, 0.48, bedLen, 0, 0.68, bedZ, bodyMat));
  meshes.push(addBox(parent, scene, `${id}_bedfl`, hw * 2 - 0.05, 0.12, bedLen - 0.1, 0, 0.48, bedZ, M.darkGrey));
  meshes.push(addBox(parent, scene, `${id}_railL`, 0.06, 0.22, bedLen, -hw + 0.04, 0.92, bedZ, M.chrome));
  meshes.push(addBox(parent, scene, `${id}_railR`, 0.06, 0.22, bedLen, hw - 0.04, 0.92, bedZ, M.chrome));
  meshes.push(addBox(parent, scene, `${id}_tg`, hw * 2 - 0.1, 0.38, 0.08, 0, 0.72, bedZ - bedLen * 0.48, bodyMat));
  meshes.push(addBox(parent, scene, `${id}_tgH`, hw * 2 - 0.2, 0.06, 0.04, 0, 0.92, bedZ - bedLen * 0.48, M.chrome));

  meshes.push(addBox(parent, scene, `${id}_cab`, hw * 2 - 0.08, 0.9, cabLen, 0, 0.92, zCab, bodyMat));
  meshes.push(addBox(parent, scene, `${id}_cabwin`, hw * 2 - 0.3, 0.42, 0.06, 0, 1.12, zCab + 0.35, M.glass));
  meshes.push(addBox(parent, scene, `${id}_hood`, hw * 2 - 0.15, 0.35, 0.85, 0, 0.72, zCab + cabLen * 0.55, bodyMat));
  meshes.push(addBox(parent, scene, `${id}_fendL`, 0.18, 0.28, 0.55, -hw - 0.02, 0.72, zCab + 0.45, bodyMat));
  meshes.push(addBox(parent, scene, `${id}_fendR`, 0.18, 0.28, 0.55, hw + 0.02, 0.72, zCab + 0.45, bodyMat));

  meshes.push(addBox(parent, scene, `${id}_stepL`, 0.08, 0.06, 0.65, -hw - 0.02, 0.42, zCab - 0.1, M.chrome));
  meshes.push(addBox(parent, scene, `${id}_stepR`, 0.08, 0.06, 0.65, hw + 0.02, 0.42, zCab - 0.1, M.chrome));
  meshes.push(addBox(parent, scene, `${id}_tbox`, 0.55, 0.32, 0.38, -hw + 0.45, 0.62, bedZ + 0.35, M.darkGrey));
  meshes.push(addBox(parent, scene, `${id}_tboxL`, 0.04, 0.28, 0.34, -hw + 0.22, 0.62, bedZ + 0.35, M.chrome));

  meshes.push(...addRimWheel(parent, scene, `${id}_spare`, 0, 0.22, bedZ - 0.15, 0.58, M.wheel, M.chrome, M.darkGrey, 0.26, 12));

  addPanelSeams(parent, scene, `${id}_pn`, meshes, hw * 2, 0.45, cabLen, 0.88, zCab, M.seam);
  meshes.push(addBumper(parent, scene, `${id}_bf`, hw * 2, 0, 0.52, 2.05, M.darkGrey));
  meshes.push(addBumper(parent, scene, `${id}_br`, hw * 2 - 0.1, 0, 0.5, bedZ - bedLen * 0.52, M.darkGrey));
  grilleBars(parent, scene, id, hw * 2 - 0.3, 0.65, 2.02, M, meshes, 4);
  headTailLights(parent, scene, id, M, meshes, 2.05, bedZ - bedLen * 0.48, hw);
  meshes.push(...addMirror(parent, scene, `${id}_mirL`, -hw - 0.02, 1.05, zCab + 0.25, bodyMat, M.glass, -1));
  meshes.push(...addMirror(parent, scene, `${id}_mirR`, hw + 0.02, 1.05, zCab + 0.25, bodyMat, M.glass, 1));

  wheelArches(parent, scene, id, hw, [1.35, -1.15], 0.68, bodyMat, meshes);
  undercarriage(parent, scene, id, hw * 2, 3.2, 0.2, 0.32, M.black, meshes);
  exhaustPipe(parent, scene, id, 0.65, bedZ + 0.2, M, meshes);

  rimAt(parent, scene, id, W4(hw, 1.35), 0.64, M, meshes);
}

function makeBuggy(parent, scene, id, bodyMat, M, meshes, cage = false) {
  meshes.push(addBox(parent, scene, `${id}_tub`, 1.5, 0.35, 2.4, 0, 0.42, 0.1, bodyMat));
  meshes.push(addBox(parent, scene, `${id}_nose`, 1.1, 0.28, 0.65, 0, 0.5, 1.05, bodyMat));
  meshes.push(addBox(parent, scene, `${id}_seat`, 0.9, 0.25, 0.5, 0, 0.62, -0.15, M.darkGrey));
  meshes.push(addBox(parent, scene, `${id}_seatbk`, 0.85, 0.35, 0.08, 0, 0.78, -0.38, M.darkGrey));
  meshes.push(addCyl(parent, scene, `${id}_col`, 0.55, 0.06, -0.15, 0.72, 0.35, M.black, 8));
  meshes.push(addBox(parent, scene, `${id}_wheel`, 0.42, 0.06, 0.04, -0.2, 0.68, 0.55, M.black));
  meshes.push(addBox(parent, scene, `${id}_skid`, 1.25, 0.04, 0.85, 0, 0.22, 0.15, M.darkGrey));

  const armZ = [0.7, -0.5];
  armZ.forEach((z, i) => {
    meshes.push(addBox(parent, scene, `${id}_armL${i}`, 0.55, 0.05, 0.05, -0.72, 0.35, z, M.black));
    meshes.push(addBox(parent, scene, `${id}_armR${i}`, 0.55, 0.05, 0.05, 0.72, 0.35, z, M.black));
  });

  meshes.push(addBumper(parent, scene, `${id}_bf`, 1.35, 0, 0.38, 1.35, M.darkGrey, 0.14, 0.18));
  meshes.push(addBox(parent, scene, `${id}_hl`, 0.18, 0.12, 0.06, -0.42, 0.52, 1.32, M.headLamp));
  meshes.push(addBox(parent, scene, `${id}_hr`, 0.18, 0.12, 0.06, 0.42, 0.52, 1.32, M.headLamp));
  exhaustPipe(parent, scene, id, -0.55, -0.85, M, meshes);

  if (cage) {
    const posts = [-0.55, 0.55];
    posts.forEach((x, pi) => {
      meshes.push(addCyl(parent, scene, `${id}_c${pi}a`, 0.75, 0.06, x, 1.05, 0.35, M.black, 8));
      meshes.push(addCyl(parent, scene, `${id}_c${pi}b`, 0.75, 0.06, x, 1.05, -0.35, M.black, 8));
    });
    meshes.push(addBox(parent, scene, `${id}_crf`, 1.35, 0.06, 0.06, 0, 1.45, 0.35, M.black));
    meshes.push(addBox(parent, scene, `${id}_crr`, 1.35, 0.06, 0.06, 0, 1.45, -0.35, M.black));
    meshes.push(addBox(parent, scene, `${id}_crs`, 0.06, 0.06, 0.75, -0.65, 1.42, 0, M.black));
    meshes.push(addBox(parent, scene, `${id}_crs2`, 0.06, 0.06, 0.75, 0.65, 1.42, 0, M.black));
    meshes.push(addBox(parent, scene, `${id}_crt`, 1.2, 0.05, 0.05, 0, 1.48, 0, M.black));
  } else {
    meshes.push(addCyl(parent, scene, `${id}_roll`, 1.35, 0.05, 0, 1.15, -0.05, M.black, 8));
    meshes.push(addCyl(parent, scene, `${id}_roll2`, 0.9, 0.04, -0.45, 0.95, 0.25, M.black, 6));
  }

  rimAt(parent, scene, id, [
    [-0.9, 0.38, 0.85], [0.9, 0.38, 0.85], [-0.75, 0.32, -0.75], [0.75, 0.32, -0.75],
  ], 0.85, M, meshes, 0.34, 16);
}

function makeTruckCab(parent, scene, id, cabMat, M, meshes, opts = {}) {
  const { hw = 1.2, h = 1.05, d = 1.5, z = 2.6 } = opts;
  const wr = opts.wheelR ?? 0.68;

  meshes.push(addBox(parent, scene, `${id}_cab`, hw * 2, h, d, 0, h * 0.52 + 0.35, z, cabMat));
  meshes.push(addBox(parent, scene, `${id}_cabroof`, hw * 2 - 0.15, 0.08, d - 0.2, 0, h * 0.52 + 0.35 + h * 0.48, z, cabMat));
  meshes.push(addBox(parent, scene, `${id}_wins`, hw * 2 - 0.35, 0.42, 0.06, 0, h * 0.52 + 0.75, z + 0.15, M.glass));
  meshes.push(addBox(parent, scene, `${id}_wind`, hw * 2 - 0.32, 0.45, 0.06, 0, h * 0.52 + 0.72, z + d * 0.42, M.glass));
  meshes.push(addBox(parent, scene, `${id}_doorL`, 0.06, h * 0.75, 0.55, -hw + 0.04, h * 0.52 + 0.38, z - 0.15, M.seam));
  meshes.push(addBox(parent, scene, `${id}_doorR`, 0.06, h * 0.75, 0.55, hw - 0.04, h * 0.52 + 0.38, z - 0.15, M.seam));

  meshes.push(...addMirror(parent, scene, `${id}_mirL`, -hw - 0.05, h * 0.52 + 0.85, z + 0.35, cabMat, M.glass, -1));
  meshes.push(...addMirror(parent, scene, `${id}_mirR`, hw + 0.05, h * 0.52 + 0.85, z + 0.35, cabMat, M.glass, 1));
  meshes.push(addBumper(parent, scene, `${id}_bf`, hw * 2 + 0.1, 0, h * 0.52 + 0.12, z + d * 0.52, M.darkGrey, 0.28, 0.32));
  grilleBars(parent, scene, id, hw * 2 - 0.25, h * 0.52 + 0.15, z + d * 0.52, M, meshes, 6);
  headTailLights(parent, scene, id, M, meshes, z + d * 0.52, z - d * 0.55, hw);
  meshes.push(addBox(parent, scene, `${id}_ch`, hw * 2, 0.25, 4.2, 0, 0.48, 0.4, M.darkGrey));
  undercarriage(parent, scene, id, hw * 2, 5.5, 0, 0.32, M.black, meshes);
  sideFuelTanks(parent, scene, id, 0.5, 1.1, M, meshes);
  mudflaps(parent, scene, id, hw, [1.8, -2.0], M, meshes);
  antenna(parent, scene, id, z + 0.2, M, meshes);
  exhaustPipe(parent, scene, id, -0.75, z - 0.6, M, meshes);

  rimAt(parent, scene, id, W4(hw, 2.15), wr, M, meshes, 0.32);
  rimAt(parent, scene, `${id}r`, W4(hw, -2.35), wr, M, meshes, 0.32);
}

function buildTanker(scene, root, id, M, meshes) {
  makeTruckCab(root, scene, id, M.tankerGreen, M, meshes);
  meshes.push(addCyl(root, scene, `${id}_tank`, 1.15, 1.35, 0, 1.05, -1.8, M.silver, 12));
  meshes.push(addBox(root, scene, `${id}_stripe`, 1.38, 0.12, 4.8, 0, 1.2, -1.8, M.white));
  meshes.push(addBox(root, scene, `${id}_stripe2`, 1.38, 0.12, 4.8, 0, 0.72, -1.8, M.red));
  meshes.push(addCyl(root, scene, `${id}_cap`, 0.18, 0.22, 0.35, 1.35, -0.5, M.darkGrey, 8));
  meshes.push(addBox(root, scene, `${id}_ladder`, 0.35, 0.06, 1.2, 0.72, 1.35, -1.5, M.chrome));
  for (let i = 0; i < 4; i++) {
    meshes.push(addBox(root, scene, `${id}_rib${i}`, 0.04, 1.05, 0.04, 0.65 * (i % 2 ? 1 : -1), 1.05, -2.4 + i * 0.9, M.silver));
  }
  meshes.push(addBox(root, scene, `${id}_hose`, 0.12, 0.08, 0.65, -1.15, 0.62, -2.8, M.black));
}

function buildGarbage(scene, root, id, M, meshes) {
  makeTruckCab(root, scene, id, M.green, M, meshes, { z: 2.35 });
  meshes.push(addBox(root, scene, `${id}_hopper`, 2.15, 1.35, 3.6, 0, 1.15, -1.2, M.green));
  meshes.push(addBox(root, scene, `${id}_hoprim`, 2.05, 0.08, 3.45, 0, 1.85, -1.2, M.darkGrey));
  meshes.push(addBox(root, scene, `${id}_comp`, 2.05, 0.45, 0.7, 0, 1.95, -2.65, M.darkGrey));
  meshes.push(addCyl(root, scene, `${id}_hyd`, 1.1, 0.12, -0.85, 1.65, -2.5, M.black, 8));
  meshes.push(addCyl(root, scene, `${id}_hyd2`, 1.1, 0.12, 0.85, 1.65, -2.5, M.black, 8));
  meshes.push(addBox(root, scene, `${id}_tail`, 1.8, 0.55, 0.12, 0, 0.85, -2.95, M.darkGrey));
  for (let i = -1; i <= 1; i++) {
    meshes.push(addBox(root, scene, `${id}_rfl${i}`, 0.06, 0.55, 3.2, -1.02, 1.35, -1.2 + i * 1.1, M.chrome));
    meshes.push(addBox(root, scene, `${id}_rfr${i}`, 0.06, 0.55, 3.2, 1.02, 1.35, -1.2 + i * 1.1, M.chrome));
  }
}

function buildLogTruck(scene, root, id, M, meshes) {
  makeTruckCab(root, scene, id, M.rust, M, meshes);
  meshes.push(addBox(root, scene, `${id}_bed`, 2.2, 0.2, 4.5, 0, 0.82, -1.6, M.darkGrey));
  meshes.push(addBox(root, scene, `${id}_stakeL`, 0.08, 0.65, 4.2, -1.05, 1.05, -1.6, M.rust));
  meshes.push(addBox(root, scene, `${id}_stakeR`, 0.08, 0.65, 4.2, 1.05, 1.05, -1.6, M.rust));
  for (let i = 0; i < 5; i++) {
    meshes.push(addCyl(root, scene, `${id}_log${i}`, 0.45, 0.32, -0.35 + (i % 3) * 0.35, 1.05, -1.5 - i * 0.32, M.camoBrn, 10));
  }
  for (let i = 0; i < 3; i++) {
    meshes.push(addBox(root, scene, `${id}_strap${i}`, 2.15, 0.06, 0.08, 0, 1.15, -0.8 - i * 0.85, M.black));
  }
  meshes.push(addBox(root, scene, `${id}_crane`, 0.25, 0.12, 2.5, 0, 1.35, -1.2, M.yellow));
  meshes.push(addCyl(root, scene, `${id}_crn`, 0.35, 0.18, 0.55, 1.45, -1.0, M.rust, 8));
}

function buildFire(scene, root, id, M, meshes) {
  makeTruckCab(root, scene, id, M.fireRed, M, meshes, { z: 2.2 });
  meshes.push(addBox(root, scene, `${id}_body`, 2.1, 1.1, 3.5, 0, 1.05, -0.6, M.fireRed));
  meshes.push(addBox(root, scene, `${id}_compL`, 0.85, 0.65, 0.08, -0.95, 0.95, 1.15, M.silver));
  meshes.push(addBox(root, scene, `${id}_compR`, 0.85, 0.65, 0.08, 0.95, 0.95, 1.15, M.silver));
  meshes.push(addBox(root, scene, `${id}_ladder`, 0.35, 0.12, 3.8, 0, 1.75, -0.5, M.silver));
  for (let i = 0; i < 5; i++) {
    meshes.push(addBox(root, scene, `${id}_lrun${i}`, 0.28, 0.04, 0.04, 0, 1.62 + i * 0.04, -0.5, M.chrome));
  }
  meshes.push(addCyl(root, scene, `${id}_hose`, 0.5, 0.25, 0.85, 0.95, -0.2, M.black, 10));
  meshes.push(addCyl(root, scene, `${id}_reel`, 0.35, 0.55, -0.65, 1.05, 0.55, M.black, 12));
  meshes.push(addBox(root, scene, `${id}_bar`, 1.0, 0.12, 0.35, 0, 1.55, 2.35, M.lightBar));
  meshes.push(addBox(root, scene, `${id}_siren`, 0.22, 0.18, 0.22, 0, 1.68, 2.35, M.red));
}

function buildMonster(scene, root, id, M, meshes) {
  meshes.push(addBox(root, scene, `${id}_ch`, 1.7, 0.18, 2.6, 0, 0.75, 0.1, M.darkGrey));
  meshes.push(addBox(root, scene, `${id}_body`, 1.9, 0.55, 2.8, 0, 1.25, 0.1, M.orange));
  meshes.push(addBox(root, scene, `${id}_cab`, 1.65, 0.65, 1.2, 0, 1.75, 0.65, M.rust));
  meshes.push(addBox(root, scene, `${id}_cabwin`, 1.4, 0.38, 0.06, 0, 1.95, 1.1, M.glass));

  const cagePosts = [-0.75, 0.75];
  cagePosts.forEach((x, i) => {
    meshes.push(addCyl(root, scene, `${id}_cg${i}`, 0.65, 0.05, x, 2.05, 0.5, M.black, 8));
  });
  meshes.push(addBox(root, scene, `${id}_cgt`, 1.55, 0.05, 0.05, 0, 2.35, 0.5, M.black));

  meshes.push(addBumper(root, scene, `${id}_spk`, 2.1, 0, 0.55, 1.55, M.darkGrey, 0.35, 0.4));
  for (let i = -2; i <= 2; i++) {
    meshes.push(addCyl(root, scene, `${id}_sp${i}`, 0.25, 0.08, i * 0.22, 0.95, 1.68, M.chrome, 6));
  }

  rimAt(root, scene, id, [
    [-1.15, 0.85, 0.95], [1.15, 0.85, 0.95], [-1.15, 0.85, -0.85], [1.15, 0.85, -0.85],
  ], 1.15, M, meshes, 0.55, 16);

  meshes.push(addCyl(root, scene, `${id}_exh1`, 0.9, 0.22, -0.85, 1.85, -0.75, M.chrome, 10));
  meshes.push(addCyl(root, scene, `${id}_exh2`, 0.9, 0.22, 0.85, 1.85, -0.75, M.chrome, 10));
  headTailLights(root, scene, id, M, meshes, 1.45, -1.25, 0.85);
}

function buildArmoredBus(scene, root, id, M, meshes) {
  meshes.push(addBox(root, scene, `${id}_hull`, 2.35, 1.35, 8.5, 0, 1.05, 0, M.busYellow));
  meshes.push(addBox(root, scene, `${id}_roof`, 2.25, 0.08, 8.2, 0, 1.78, 0, M.busYellow));
  meshes.push(addBox(root, scene, `${id}_pl1`, 2.4, 1.0, 0.15, 0, 1.1, 3.9, M.grey));
  meshes.push(addBox(root, scene, `${id}_pl2`, 2.4, 1.0, 0.15, 0, 1.1, -3.9, M.grey));
  for (let z = -3; z <= 3; z += 1.2) {
    meshes.push(addBox(root, scene, `${id}_win${z}`, 0.45, 0.55, 0.08, 1.08, 1.25, z, M.darkGrey));
    meshes.push(addBox(root, scene, `${id}_winb${z}`, 0.45, 0.55, 0.08, -1.08, 1.25, z, M.darkGrey));
    meshes.push(addBox(root, scene, `${id}_sill${z}`, 0.48, 0.06, 0.1, 1.08, 0.92, z, M.grey));
    meshes.push(addBox(root, scene, `${id}_sillb${z}`, 0.48, 0.06, 0.1, -1.08, 0.92, z, M.grey));
  }
  meshes.push(addBox(root, scene, `${id}_ram`, 2.5, 0.35, 0.85, 0, 0.55, 4.35, M.grey));
  meshes.push(addBumper(root, scene, `${id}_bf`, 2.4, 0, 0.45, 4.1, M.darkGrey));
  meshes.push(addBumper(root, scene, `${id}_br`, 2.4, 0, 0.42, -4.1, M.darkGrey));
  headTailLights(root, scene, id, M, meshes, 4.1, -4.15, 0.95);
  undercarriage(root, scene, id, 2.3, 8.2, 0, 0.35, M.black, meshes);
  exhaustPipe(root, scene, id, -0.95, -3.2, M, meshes);
  antenna(root, scene, id, 2.5, M, meshes);

  rimAt(root, scene, id, W4(1.05, 3.4), 0.62, M, meshes);
  rimAt(root, scene, `${id}t`, W4(1.05, -3.4), 0.62, M, meshes);
}

function tankRoadWheels(parent, scene, id, side, M, meshes) {
  const xs = side * 1.32;
  const zs = [-1.8, -1.0, -0.2, 0.6, 1.4, 2.0];
  zs.forEach((z, i) => {
    meshes.push(...addRimWheel(parent, scene, `${id}_rd${side > 0 ? 'R' : 'L'}${i}`, xs, 0.38, z, 0.48, M.wheel, M.oliveDark, M.darkGrey, 0.22, 12));
  });
}

function buildTank(scene, root, id, M, meshes) {
  meshes.push(addBox(root, scene, `${id}_hull`, 2.6, 0.75, 5.2, 0, 0.62, 0, M.olive));
  meshes.push(addBox(root, scene, `${id}_trkL`, 0.35, 0.55, 4.8, -1.35, 0.42, 0, M.oliveDark));
  meshes.push(addBox(root, scene, `${id}_trkR`, 0.35, 0.55, 4.8, 1.35, 0.42, 0, M.oliveDark));
  meshes.push(addBox(root, scene, `${id}_skirtL`, 0.08, 0.35, 4.5, -1.22, 0.55, 0, M.olive));
  meshes.push(addBox(root, scene, `${id}_skirtR`, 0.08, 0.35, 4.5, 1.22, 0.55, 0, M.olive));
  meshes.push(addCyl(root, scene, `${id}_turr`, 0.55, 1.35, 0, 0.95, 0.2, M.olive, 10));
  meshes.push(addCyl(root, scene, `${id}_bar`, 0.22, 2.4, 0, 0.95, 1.55, M.oliveDark, 10));
  meshes.push(addBox(root, scene, `${id}_hatch`, 0.42, 0.08, 0.42, 0.25, 1.22, 0.15, M.oliveDark));
  meshes.push(addBox(root, scene, `${id}_hatch2`, 0.35, 0.06, 0.35, -0.25, 1.18, -0.15, M.oliveDark));
  meshes.push(addCyl(root, scene, `${id}_mg`, 0.35, 0.12, 0.15, 1.05, 0.05, M.black, 8));
  antenna(root, scene, id, -0.8, M, meshes);
  tankRoadWheels(root, scene, id, -1, M, meshes);
  tankRoadWheels(root, scene, id, 1, M, meshes);
  for (let i = 0; i < 8; i++) {
    const z = -2.1 + i * 0.55;
    meshes.push(addBox(root, scene, `${id}_lnk${i}`, 2.55, 0.12, 0.18, 0, 0.48, z, M.black));
  }
}

function buildApc(scene, root, id, M, meshes) {
  meshes.push(addBox(root, scene, `${id}_body`, 2.45, 1.05, 5.6, 0, 0.88, 0, M.olive));
  meshes.push(addBox(root, scene, `${id}_ramp`, 2.2, 0.18, 0.35, 0, 0.52, 2.75, M.oliveDark));
  meshes.push(addBox(root, scene, `${id}_skirtL`, 0.1, 0.45, 5.0, -1.18, 0.58, 0, M.oliveDark));
  meshes.push(addBox(root, scene, `${id}_skirtR`, 0.1, 0.45, 5.0, 1.18, 0.58, 0, M.oliveDark));
  meshes.push(addCyl(root, scene, `${id}_tur`, 0.42, 0.85, 0, 1.12, -0.5, M.oliveDark, 10));
  meshes.push(addCyl(root, scene, `${id}_tbar`, 0.15, 1.1, 0, 1.12, 0.15, M.olive, 8));
  meshes.push(addBox(root, scene, `${id}_hatch`, 0.38, 0.08, 0.38, 0, 1.05, -0.35, M.oliveDark));
  meshes.push(addBox(root, scene, `${id}_vL`, 0.06, 0.35, 0.55, -1.05, 0.95, 0.5, M.darkGrey));
  meshes.push(addBox(root, scene, `${id}_vR`, 0.06, 0.35, 0.55, 1.05, 0.95, 0.5, M.darkGrey));
  antenna(root, scene, id, 1.2, M, meshes);

  const apcZs = [-1.8, 0, 1.8];
  apcZs.forEach((z, i) => {
    meshes.push(...addRimWheel(root, scene, `${id}_wL${i}`, -1.1, 0.42, z, 0.62, M.wheel, M.oliveDark, M.darkGrey, 0.28, 12));
    meshes.push(...addRimWheel(root, scene, `${id}_wR${i}`, 1.1, 0.42, z, 0.62, M.wheel, M.oliveDark, M.darkGrey, 0.28, 12));
  });
  headTailLights(root, scene, id, M, meshes, 2.65, -2.65, 0.95);
}

function buildCargoVan(scene, root, id, M, meshes) {
  meshes.push(addBox(root, scene, `${id}_box`, 1.95, 1.55, 4.2, 0, 1.02, 0, M.white));
  meshes.push(addBox(root, scene, `${id}_cab`, 1.85, 0.65, 1.05, 0, 0.72, 1.85, M.darkGrey));
  meshes.push(addBox(root, scene, `${id}_w`, 1.5, 0.45, 0.06, 0, 0.95, 2.15, M.glass));
  meshes.push(addBox(root, scene, `${id}_slide`, 0.08, 1.2, 1.1, -0.96, 0.95, -0.35, M.white));
  meshes.push(addBox(root, scene, `${id}_hdl`, 0.12, 0.06, 0.04, -0.88, 0.55, 2.32, M.chrome));
  addPanelSeams(root, scene, `${id}_sl`, meshes, 1.9, 0.6, 1.0, 0.68, 1.85, M.seam);
  meshes.push(addBumper(root, scene, `${id}_bf`, 1.9, 0, 0.48, 2.35, M.darkGrey));
  meshes.push(addBumper(root, scene, `${id}_br`, 1.85, 0, 0.48, -2.15, M.darkGrey));
  grilleBars(root, scene, id, 1.55, 0.58, 2.32, M, meshes, 4);
  headTailLights(root, scene, id, M, meshes, 2.35, -2.15, 0.82);
  meshes.push(...addMirror(root, scene, `${id}_mirL`, -0.98, 0.88, 1.75, M.white, M.glass, -1));
  meshes.push(...addMirror(root, scene, `${id}_mirR`, 0.98, 0.88, 1.75, M.white, M.glass, 1));
  undercarriage(root, scene, id, 1.9, 4.0, 0, 0.32, M.black, meshes);
  exhaustPipe(root, scene, id, 0.75, -1.5, M, meshes);
  rimAt(root, scene, id, W4(0.92, 1.35), 0.62, M, meshes);
}

function buildAmbulance(scene, root, id, M, meshes) {
  meshes.push(addBox(root, scene, `${id}_body`, 2.05, 1.45, 4.5, 0, 0.98, 0, M.white));
  meshes.push(addBox(root, scene, `${id}_cab`, 1.95, 0.75, 1.2, 0, 0.88, 1.75, M.white));
  meshes.push(addBox(root, scene, `${id}_boxrear`, 1.95, 1.35, 2.9, 0, 1.05, -0.45, M.white));
  meshes.push(addBox(root, scene, `${id}_cross`, 0.35, 0.35, 0.06, 0.7, 1.15, 0.2, M.red));
  meshes.push(addBox(root, scene, `${id}_cross2`, 0.35, 0.35, 0.06, -0.7, 1.15, 0.2, M.red));
  meshes.push(addBox(root, scene, `${id}_crossh`, 0.65, 0.12, 0.06, 0, 1.28, 0.2, M.red));
  meshes.push(addBox(root, scene, `${id}_crossv`, 0.12, 0.65, 0.06, 0, 1.28, 0.2, M.red));
  meshes.push(addBox(root, scene, `${id}_stripe`, 1.9, 0.12, 3.2, 0, 0.72, -0.3, M.red));
  meshes.push(addBox(root, scene, `${id}_stripe2`, 1.9, 0.12, 3.2, 0, 1.55, -0.3, M.red));
  meshes.push(addBox(root, scene, `${id}_bar`, 0.85, 0.12, 0.3, 0, 1.62, 2.25, M.lightBar));
  meshes.push(addBox(root, scene, `${id}_rearDr`, 0.08, 1.15, 0.95, 0, 1.02, -2.18, M.seam));
  addPanelSeams(root, scene, id, meshes, 2.0, 0.52, 4.2, 0.88, 1.4, M.seam);
  meshes.push(addBumper(root, scene, `${id}_bf`, 2.0, 0, 0.5, 2.4, M.darkGrey));
  meshes.push(addBumper(root, scene, `${id}_br`, 1.95, 0, 0.48, -2.2, M.darkGrey));
  grilleBars(root, scene, id, 1.7, 0.62, 2.38, M, meshes);
  headTailLights(root, scene, id, M, meshes, 2.4, -2.2, 0.88);
  meshes.push(...addMirror(root, scene, `${id}_mirL`, -1.02, 0.95, 1.55, M.white, M.glass, -1));
  meshes.push(...addMirror(root, scene, `${id}_mirR`, 1.02, 0.95, 1.55, M.white, M.glass, 1));
  wheelArches(root, scene, id, 0.95, [1.45, -1.35], 0.88, M.white, meshes);
  undercarriage(root, scene, id, 2.0, 4.2, 0, 0.32, M.black, meshes);
  exhaustPipe(root, scene, id, -0.7, -1.2, M, meshes);
  antenna(root, scene, id, 0.5, M, meshes);
  rimAt(root, scene, id, W4(0.95, 1.45), 0.62, M, meshes);
}

function buildRv(scene, root, id, M, meshes) {
  meshes.push(addBox(root, scene, `${id}_body`, 2.25, 1.65, 6.2, 0, 1.1, 0, M.tan));
  meshes.push(addBox(root, scene, `${id}_cab`, 2.05, 0.8, 1.25, 0, 0.85, 2.45, M.darkGrey));
  meshes.push(addBox(root, scene, `${id}_stripe`, 2.15, 0.15, 4.5, 0, 0.85, -0.8, M.white));
  meshes.push(addBox(root, scene, `${id}_awn`, 1.8, 0.05, 1.2, 0, 1.92, -2.5, M.white));
  meshes.push(addBox(root, scene, `${id}_awnarm`, 0.06, 0.55, 0.06, -0.85, 1.65, -2.48, M.darkGrey));
  meshes.push(addBox(root, scene, `${id}_ac`, 0.65, 0.22, 0.45, 0, 1.98, -0.5, M.white));
  meshes.push(addBox(root, scene, `${id}_door`, 0.08, 1.15, 0.65, -1.02, 0.95, -0.35, M.darkGrey));
  meshes.push(addBox(root, scene, `${id}_doorh`, 0.1, 0.06, 0.04, -0.95, 0.55, -0.35, M.chrome));
  for (let i = 0; i < 5; i++) {
    const z = -2.2 + i * 0.95;
    meshes.push(addBox(root, scene, `${id}_win${i}`, 0.42, 0.48, 0.06, 0.92, 1.25, z, M.glass));
    meshes.push(addBox(root, scene, `${id}_winb${i}`, 0.42, 0.48, 0.06, -0.92, 1.25, z, M.glass));
  }
  meshes.push(addBumper(root, scene, `${id}_bf`, 2.1, 0, 0.52, 3.15, M.darkGrey));
  meshes.push(addBumper(root, scene, `${id}_br`, 2.05, 0, 0.5, -3.05, M.darkGrey));
  headTailLights(root, scene, id, M, meshes, 3.15, -3.05, 0.88);
  meshes.push(...addMirror(root, scene, `${id}_mirL`, -1.08, 1.05, 2.15, M.tan, M.glass, -1));
  meshes.push(...addMirror(root, scene, `${id}_mirR`, 1.08, 1.05, 2.15, M.tan, M.glass, 1));
  undercarriage(root, scene, id, 2.2, 6.0, 0, 0.35, M.black, meshes);
  exhaustPipe(root, scene, id, -0.85, 2.0, M, meshes);
  rimAt(root, scene, id, W4(1.0, 2.35), 0.62, M, meshes);
  rimAt(root, scene, `${id}r`, W4(1.0, -2.35), 0.62, M, meshes);
}

function buildPolice(scene, root, id, M, meshes) {
  makeSedan(root, scene, id, M.white, M, meshes);
  meshes.push(addBox(root, scene, `${id}_door`, 0.06, 0.38, 1.2, -0.96, 0.62, 0.2, M.black));
  meshes.push(addBox(root, scene, `${id}_door2`, 0.06, 0.38, 1.2, 0.96, 0.62, 0.2, M.black));
  meshes.push(addBox(root, scene, `${id}_doorLbl`, 0.04, 0.22, 0.35, -0.98, 0.58, 0.45, M.white));
  meshes.push(addBox(root, scene, `${id}_doorLbl2`, 0.04, 0.22, 0.35, 0.98, 0.58, 0.45, M.white));
  meshes.push(addBox(root, scene, `${id}_bar`, 0.75, 0.12, 0.32, 0, 1.38, 0.1, M.lightBar));
  meshes.push(addBox(root, scene, `${id}_barR`, 0.18, 0.1, 0.1, -0.22, 1.42, 0.1, M.red));
  meshes.push(addBox(root, scene, `${id}_barB`, 0.18, 0.1, 0.1, 0.22, 1.42, 0.1, M.blue));
}

function buildGenTrailer(scene, root, id, M, meshes) {
  meshes.push(addBox(root, scene, `${id}_deck`, 1.75, 0.18, 2.8, 0, 0.42, 0, M.darkGrey));
  meshes.push(addBox(root, scene, `${id}_gen`, 1.2, 0.85, 1.1, 0, 0.95, -0.15, M.yellow));
  meshes.push(addBox(root, scene, `${id}_gentop`, 1.15, 0.08, 1.05, 0, 1.4, -0.15, M.yellow));
  for (let i = 0; i < 3; i++) {
    meshes.push(addBox(root, scene, `${id}_vent${i}`, 0.22, 0.08, 0.35, -0.35 + i * 0.35, 1.12, -0.15, M.darkGrey));
  }
  meshes.push(addBox(root, scene, `${id}_panel`, 0.08, 0.55, 0.45, 0.58, 0.88, 0.35, M.black));
  meshes.push(addCyl(root, scene, `${id}_ex`, 0.45, 0.25, 0.55, 0.88, 0.35, M.black, 10));
  meshes.push(addBox(root, scene, `${id}_tongue`, 0.14, 0.08, 0.85, 0, 0.35, 1.35, M.chrome));
  meshes.push(addCyl(root, scene, `${id}_hitch`, 0.12, 0.14, 0, 0.2, 1.75, M.chrome, 10));
  meshes.push(addCyl(root, scene, `${id}_jackL`, 0.35, 0.08, -0.55, 0.2, 0.95, M.darkGrey, 8));
  meshes.push(addCyl(root, scene, `${id}_jackR`, 0.35, 0.08, 0.55, 0.2, 0.95, M.darkGrey, 8));
  meshes.push(addBox(root, scene, `${id}_warnL`, 0.12, 0.1, 0.06, -0.72, 0.52, -1.25, M.red));
  meshes.push(addBox(root, scene, `${id}_warnR`, 0.12, 0.1, 0.06, 0.72, 0.52, -1.25, M.red));
  meshes.push(addBox(root, scene, `${id}_refl`, 1.65, 0.06, 0.06, 0, 0.48, -1.38, M.orange));

  meshes.push(...addRimWheel(root, scene, `${id}_w0`, -0.72, 0.32, -0.9, 0.48, M.wheel, M.chrome, M.darkGrey, 0.22, 12));
  meshes.push(...addRimWheel(root, scene, `${id}_w1`, 0.72, 0.32, -0.9, 0.48, M.wheel, M.chrome, M.darkGrey, 0.22, 12));
}

const BUILDERS = {
  veh_tanker: buildTanker,
  veh_garbage: buildGarbage,
  veh_log_truck: buildLogTruck,
  veh_fire: buildFire,
  veh_monster: buildMonster,
  veh_armored_bus: buildArmoredBus,
  veh_tank: buildTank,
  veh_apc: buildApc,
  veh_cargo_van: buildCargoVan,
  veh_ambulance: buildAmbulance,
  veh_rv: buildRv,
  veh_police: buildPolice,
  veh_gen_trailer: buildGenTrailer,
};

const BUGGY_COLORS = {
  veh_buggy_white: 'white',
  veh_buggy_grey: 'grey',
  veh_buggy_black: 'black',
  veh_buggy_cage_white: 'white',
  veh_buggy_cage_grey: 'grey',
  veh_buggy_cage_black: 'black',
};

const PICKUP_COLORS = {
  veh_pickup_orange: 'orange',
  veh_pickup_rusty: 'rust',
  veh_pickup_grey: 'grey',
  veh_pickup_blue: 'blue',
};

const SEDAN_COLORS = {
  veh_sedan_grey: 'grey',
  veh_sedan_blue: 'blue',
  veh_sedan_black: 'black',
};

export function buildVehicle(scene, id, x, z, yaw = 0) {
  const fn = BUILDERS[id];
  const buggyKey = BUGGY_COLORS[id];
  const pickupKey = PICKUP_COLORS[id];
  const sedanKey = SEDAN_COLORS[id];
  const isCamo = id === 'veh_sedan_camo';

  if (!fn && !buggyKey && !pickupKey && !sedanKey && !isCamo) {
    throw new Error(`Unknown vehicle id: ${id}`);
  }

  const root = rootAt(scene, `veh_${id}`, x, z, yaw);
  const M = mats(scene);
  const meshes = [];

  if (fn) {
    fn(scene, root, id, M, meshes);
  } else if (buggyKey) {
    const cage = id.includes('_cage_');
    makeBuggy(root, scene, id, M[buggyKey], M, meshes, cage);
  } else if (pickupKey) {
    makePickup(root, scene, id, M[pickupKey], M, meshes,
      id === 'veh_pickup_orange' ? { hw: 1.12, bedLen: 1.65 } : undefined);
  } else if (isCamo) {
    makeSedan(root, scene, id, M.camoGrn, M, meshes);
    camoPatches(root, scene, id, M, meshes);
  } else if (sedanKey) {
    makeSedan(root, scene, id, M[sedanKey], M, meshes);
  }

  return { root, id, meshes };
}