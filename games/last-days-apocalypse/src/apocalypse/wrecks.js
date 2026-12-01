/**
 * Procedural Simple Apocalypse wrecks — detailed low-poly meshes (no GLB).
 */

import {
  solidMat, rootAt, addBox, addCyl, addSphere, addWheel, addWheels, addRimWheel, rgb,
} from './helpers.js';

export const WRECK_IDS = [
  'wreck_airliner_nose', 'wreck_airliner_tail', 'wreck_light_plane', 'wreck_helicopter',
  'wreck_tank', 'wreck_apc', 'wreck_humvee_a', 'wreck_humvee_b',
  'wreck_car_burnt_a', 'wreck_car_burnt_b', 'wreck_car_burnt_c',
  'wreck_car_rust_a', 'wreck_car_rust_b', 'wreck_car_flipped',
  'wreck_van_rust', 'wreck_van_burnt', 'wreck_bus_flipped', 'wreck_bus_burnt',
  'wreck_pickup_crushed', 'wreck_truck_cab', 'wreck_engine_block', 'wreck_wing_debris',
  'wreck_fuselage_chunk', 'wreck_rotor_blade', 'wreck_dirt_mound',
  'wreck_sedan_side', 'wreck_police_burnt', 'wreck_ambulance',
];

function mats(scene) {
  return {
    burnt: solidMat(scene, 'wbk', ...rgb('#1a1614')),
    burntMid: solidMat(scene, 'wbm', ...rgb('#2b2420')),
    rust: solidMat(scene, 'wrs', ...rgb('#8b4a2a')),
    rustLt: solidMat(scene, 'wrl', ...rgb('#a86a3a')),
    olive: solidMat(scene, 'wol', ...rgb('#4a5c38')),
    oliveDk: solidMat(scene, 'wod', ...rgb('#354028')),
    white: solidMat(scene, 'wwh', ...rgb('#c8ccd0')),
    grey: solidMat(scene, 'wgy', ...rgb('#6a6d72')),
    darkGrey: solidMat(scene, 'wdg', ...rgb('#3a3d40')),
    wheel: solidMat(scene, 'wwl', 0.1, 0.1, 0.1),
    glass: solidMat(scene, 'wgl', 0.35, 0.4, 0.45, { alpha: 0.4 }),
    orange: solidMat(scene, 'wor', ...rgb('#c85a18')),
    busYellow: solidMat(scene, 'wby', ...rgb('#7a6520')),
    red: solidMat(scene, 'wrd', ...rgb('#6a1818')),
    dirt: solidMat(scene, 'wdt', ...rgb('#6b5a42')),
    dirtDk: solidMat(scene, 'wdd', ...rgb('#4a3e2e')),
    metal: solidMat(scene, 'wmt', ...rgb('#5a5e62')),
    blue: solidMat(scene, 'wbl', ...rgb('#2a3f6a')),
    stripe: solidMat(scene, 'wst', ...rgb('#2244aa')),
  };
}

function scorchOverlay(parent, scene, id, meshes, mat, lx, ly, lz, w, h, d) {
  meshes.push(addBox(parent, scene, `${id}_sc${lx}${lz}`, w, h, d, lx, ly, lz, mat));
}

function stdWheels(parent, scene, id, hw, hz, M, meshes, r = 0.58, missing = -1) {
  const positions = [[-hw, 0.3, hz], [hw, 0.3, hz], [-hw, 0.3, -hz], [hw, 0.3, -hz]];
  positions.forEach(([lx, ly, lz], i) => {
    if (i === missing) return;
    meshes.push(...addRimWheel(parent, scene, `${id}_w${i}`, lx, ly, lz, r, M.wheel, M.grey, M.metal));
  });
}

function wreckSedan(parent, scene, id, bodyMat, M, meshes, opts = {}) {
  const {
    squash = 1, tiltX = 0, offsetY = 0, burnt = false, doorAjar = false, collapsedRoof = false,
    missingWheel = -1, ash = false,
  } = opts;
  const by = 0.5 + offsetY;
  const body = addBox(parent, scene, `${id}_body`, 1.9 * squash, 0.48, 4.2, 0, by, 0, bodyMat);
  body.rotation.x = tiltX;
  meshes.push(body);
  const roofH = collapsedRoof ? 0.22 : 0.55;
  const roofY = collapsedRoof ? 0.72 + offsetY : 0.95 + offsetY;
  const cab = addBox(parent, scene, `${id}_cab`, 1.75, roofH, 1.7, 0, roofY, 0.2, burnt ? M.burntMid : bodyMat);
  cab.rotation.x = tiltX + (collapsedRoof ? 0.15 : 0);
  meshes.push(cab);
  if (!burnt) {
    meshes.push(addBox(parent, scene, `${id}_belt`, 1.5, 0.08, 0.04, 0, by + 0.3, 0.05, M.stripe));
  }
  const win = addBox(parent, scene, `${id}_win`, 1.4, collapsedRoof ? 0.15 : 0.35, 0.06, 0, (collapsedRoof ? 0.78 : 1.0) + offsetY, 0.75, M.glass);
  win.rotation.x = tiltX;
  meshes.push(win);
  meshes.push(addBox(parent, scene, `${id}_winR`, 0.06, 0.28, 0.55, -0.92, by + 0.45, 0, M.glass));
  meshes.push(addBox(parent, scene, `${id}_winL`, 0.06, 0.28, 0.55, 0.92, by + 0.45, 0, M.glass));
  if (doorAjar) {
    const dr = addBox(parent, scene, `${id}_door`, 0.06, 0.38, 0.85, -0.95, by + 0.35, 0.15, M.burntMid);
    dr.rotation.y = 0.65;
    meshes.push(dr);
  }
  stdWheels(parent, scene, id, 0.88, 1.35, M, meshes, 0.58, missingWheel);
  if (burnt) {
    scorchOverlay(parent, scene, id, meshes, M.burnt, 0.2, by + 0.2, -0.6, 1.2, 0.35, 0.8);
    scorchOverlay(parent, scene, id, meshes, M.burntMid, -0.4, by + 0.5, 0.4, 0.5, 0.2, 0.6);
  }
  if (ash) {
    for (let i = 0; i < 5; i++) {
      meshes.push(addSphere(parent, scene, `${id}_ash${i}`, 0.25 + i * 0.05,
        (i - 2) * 0.35, 0.12, 0.6 + (i % 2) * 0.4, M.burnt, 6));
    }
  }
}

function buildAirlinerNose(scene, root, id, M, meshes) {
  meshes.push(addCyl(root, scene, `${id}_fuse`, 3.2, 3.8, 0, 1.6, 4.5, M.white, 12));
  meshes.push(addCyl(root, scene, `${id}_nose`, 2.8, 2.2, 0, 1.5, 7.8, M.white, 10));
  meshes.push(addSphere(root, scene, `${id}_tip`, 1.4, 0, 1.3, 9.2, M.grey, 8));
  meshes.push(addBox(root, scene, `${id}_wl`, 0.35, 6.5, 1.85, -2.05, 2.0, 3.5, M.white));
  meshes.push(addBox(root, scene, `${id}_wr`, 0.35, 6.5, 1.85, 2.05, 2.0, 3.5, M.white));
  for (const sx of [-1, 1]) {
    meshes.push(addCyl(root, scene, `${id}_eng${sx}`, 1.8, 0.85, sx * 2.1, 0.9, 3.2, M.metal, 8));
    meshes.push(addCyl(root, scene, `${id}_engFan${sx}`, 0.12, 0.65, sx * 2.1, 0.9, 4.1, M.darkGrey, 8));
  }
  for (let z = 4.8; z <= 7.2; z += 0.55) {
    meshes.push(addBox(root, scene, `${id}_wL${z}`, 0.32, 0.28, 0.22, -0.95, 1.75, z, M.glass));
    meshes.push(addBox(root, scene, `${id}_wR${z}`, 0.32, 0.28, 0.22, 0.95, 1.75, z, M.glass));
  }
  meshes.push(addCyl(root, scene, `${id}_gearL`, 0.65, 0.22, -0.85, 0.32, 3.8, M.metal, 6));
  meshes.push(addCyl(root, scene, `${id}_gearR`, 0.65, 0.22, 0.85, 0.32, 3.8, M.metal, 6));
  meshes.push(addCyl(root, scene, `${id}_gearN`, 0.55, 0.18, 0, 0.28, 8.2, M.metal, 6));
  for (let i = 0; i < 6; i++) {
    meshes.push(addBox(root, scene, `${id}_jag${i}`, 0.35 + i * 0.05, 0.25, 0.4,
      0.5 + i * 0.12, 1.0 - i * 0.08, 4.8 + i * 0.15, M.burnt));
  }
  meshes.push(addBox(root, scene, `${id}_dmg`, 1.4, 0.9, 1.6, 0.4, 1.15, 5.0, M.burnt));
  meshes.push(addSphere(root, scene, `${id}_dirt1`, 4.5, -1.2, 0.8, 2.0, M.dirt, 8));
  meshes.push(addSphere(root, scene, `${id}_dirt2`, 3.2, 0.8, 0.55, 2.5, M.dirtDk, 8));
  meshes.push(addBox(root, scene, `${id}_dirtRim`, 5.5, 0.12, 4.0, 0, 0.06, 1.8, M.dirt));
}

function buildAirlinerTail(scene, root, id, M, meshes) {
  meshes.push(addCyl(root, scene, `${id}_fuse`, 2.8, 3.5, 0, 1.4, -3.5, M.white, 12));
  for (let z = -5.5; z <= -1.5; z += 0.55) {
    meshes.push(addBox(root, scene, `${id}_wL${z}`, 0.3, 0.26, 0.2, -0.92, 1.7, z, M.glass));
    meshes.push(addBox(root, scene, `${id}_wR${z}`, 0.3, 0.26, 0.2, 0.92, 1.7, z, M.glass));
  }
  meshes.push(addBox(root, scene, `${id}_fin`, 0.2, 3.5, 2.2, 0, 2.8, -6.2, M.white));
  meshes.push(addBox(root, scene, `${id}_stabL`, 2.8, 0.25, 1.4, -1.4, 1.8, -5.5, M.white));
  meshes.push(addBox(root, scene, `${id}_stabR`, 2.8, 0.25, 1.4, 1.4, 1.8, -5.5, M.white));
  meshes.push(addBox(root, scene, `${id}_stripe`, 0.08, 0.5, 4.0, 1.76, 1.55, -3.0, M.stripe));
  meshes.push(addBox(root, scene, `${id}_apu`, 0.45, 0.45, 0.55, 0, 1.45, -4.5, M.metal));
  for (let i = 0; i < 5; i++) {
    meshes.push(addBox(root, scene, `${id}_tear${i}`, 0.4, 0.3, 0.35, -0.2 + i * 0.1, 1.1 + i * 0.05, -2.5 - i * 0.35, M.burnt));
  }
  meshes.push(addBox(root, scene, `${id}_scorch`, 1.6, 1.05, 2.1, -0.5, 0.8, -2.0, M.burnt));
  scorchOverlay(root, scene, id, meshes, M.burntMid, 0.6, 1.2, -3.8, 0.8, 0.5, 1.2);
}

function buildLightPlane(scene, root, id, M, meshes) {
  meshes.push(addCyl(root, scene, `${id}_fuse`, 1.0, 0.85, 0, 0.65, 0.5, M.orange, 10));
  meshes.push(addBox(root, scene, `${id}_wing`, 4.5, 0.12, 0.9, 0, 0.75, 0.2, M.orange));
  meshes.push(addBox(root, scene, `${id}_wingTipL`, 0.35, 0.08, 0.65, -2.15, 0.76, 0.35, M.white));
  meshes.push(addBox(root, scene, `${id}_wingTipR`, 0.35, 0.08, 0.65, 2.15, 0.76, 0.35, M.white));
  meshes.push(addBox(root, scene, `${id}_tail`, 0.08, 0.65, 0.55, 0, 0.95, -1.4, M.orange));
  meshes.push(addBox(root, scene, `${id}_tailStab`, 1.2, 0.06, 0.45, 0, 0.85, -1.55, M.orange));
  meshes.push(addBox(root, scene, `${id}_cockpit`, 0.55, 0.35, 0.5, 0, 0.88, 0.65, M.glass));
  meshes.push(addCyl(root, scene, `${id}_prop`, 0.15, 0.55, 0, 0.7, 1.35, M.darkGrey, 8));
  for (let i = 0; i < 3; i++) {
    const ang = i * 2.1;
    meshes.push(addBox(root, scene, `${id}_bl${i}`, 0.08, 0.55, 0.12, Math.cos(ang) * 0.5, 0.7, 1.35 + Math.sin(ang) * 0.5, M.darkGrey));
  }
  meshes.push(...addRimWheel(root, scene, `${id}_wl`, -1.5, 0.35, 0.5, 0.45, M.wheel, M.grey, M.metal));
  meshes.push(...addRimWheel(root, scene, `${id}_wr`, 1.5, 0.35, 0.5, 0.45, M.wheel, M.grey, M.metal));
  meshes.push(addCyl(root, scene, `${id}_tailWh`, 0.35, 0.18, 0, 0.18, -1.55, M.wheel, 6));
  for (let j = 0; j < 4; j++) {
    meshes.push(addBox(root, scene, `${id}_dmg${j}`, 0.35, 0.22, 0.3, 0.15 + j * 0.08, 0.48, 0.6 + j * 0.15, M.burnt));
  }
}

function buildHelicopter(scene, root, id, M, meshes) {
  meshes.push(addBox(root, scene, `${id}_cab`, 1.65, 1.15, 2.2, 0, 0.85, 0.3, M.olive));
  meshes.push(addBox(root, scene, `${id}_boom`, 0.28, 0.28, 3.8, 0, 1.0, -2.8, M.oliveDk));
  meshes.push(addBox(root, scene, `${id}_fin`, 0.12, 0.55, 0.7, 0, 1.25, -4.5, M.olive));
  meshes.push(addCyl(root, scene, `${id}_mast`, 0.48, 0.14, 0, 1.35, 0.3, M.metal, 8));
  meshes.push(addCyl(root, scene, `${id}_hub`, 0.18, 0.35, 0, 1.58, 0.3, M.metal, 8));
  for (let b = 0; b < 4; b++) {
    const ang = (b / 4) * Math.PI * 2 + 0.2;
    const blade = addBox(root, scene, `${id}_blade${b}`, 0.08, 0.12, 2.4,
      Math.sin(ang) * 0.2, 1.58, 0.3 + Math.cos(ang) * 1.1, M.darkGrey);
    blade.rotation.y = ang;
    meshes.push(blade);
    meshes.push(addBox(root, scene, `${id}_tip${b}`, 0.12, 0.06, 0.18,
      Math.sin(ang) * 2.3, 1.58, 0.3 + Math.cos(ang) * 2.3, M.orange));
  }
  meshes.push(addCyl(root, scene, `${id}_tailMast`, 0.55, 0.06, 0, 1.12, -4.1, M.metal, 6));
  for (let t = 0; t < 2; t++) {
    const tb = addBox(root, scene, `${id}_tBlade${t}`, 0.06, 0.35, 0.08, 0.35 * (t ? -1 : 1), 1.15, -4.5, M.darkGrey);
    tb.rotation.x = t ? 0.4 : -0.4;
    meshes.push(tb);
  }
  for (const sx of [-1, 1]) {
    meshes.push(addBox(root, scene, `${id}_skid${sx}`, 0.1, 0.1, 1.85, sx * 0.68, 0.22, 0.15, M.darkGrey));
    meshes.push(addCyl(root, scene, `${id}_strutA${sx}`, 0.35, 0.05, sx * 0.55, 0.55, 0.35, M.metal, 6));
    meshes.push(addCyl(root, scene, `${id}_strutB${sx}`, 0.35, 0.05, sx * 0.55, 0.55, -0.35, M.metal, 6));
  }
  meshes.push(addBox(root, scene, `${id}_winF`, 1.15, 0.42, 0.06, 0, 1.05, 1.05, M.glass));
  meshes.push(addBox(root, scene, `${id}_winS`, 0.06, 0.38, 0.55, 0.78, 0.95, 0.15, M.glass));
  meshes.push(addBox(root, scene, `${id}_winS2`, 0.06, 0.38, 0.55, -0.78, 0.95, 0.15, M.glass));
  meshes.push(addBox(root, scene, `${id}_burn`, 0.9, 0.6, 1.0, -0.3, 0.6, -0.5, M.burnt));
  scorchOverlay(root, scene, id, meshes, M.burntMid, 0.5, 0.9, 0.2, 0.6, 0.35, 0.7);
}

function buildWreckTank(scene, root, id, M, meshes) {
  meshes.push(addBox(root, scene, `${id}_hull`, 2.4, 0.65, 4.8, 0.2, 0.55, -0.3, M.olive));
  const turr = addCyl(root, scene, `${id}_turr`, 0.35, 1.05, -0.5, 0.72, 0.05, M.burnt, 8);
  turr.rotation.z = 0.35;
  meshes.push(turr);
  meshes.push(addBox(root, scene, `${id}_turrGap`, 0.45, 0.25, 0.35, -0.35, 0.75, 0.2, M.rust));
  const bar = addCyl(root, scene, `${id}_bar`, 0.16, 1.45, 0.45, 0.68, 1.15, M.oliveDk, 8);
  bar.rotation.z = -0.2;
  meshes.push(bar);
  meshes.push(addBox(root, scene, `${id}_trkL`, 0.3, 0.45, 4.2, -1.3, 0.38, 0, M.burnt));
  meshes.push(addBox(root, scene, `${id}_trkR`, 0.3, 0.45, 4.2, 1.3, 0.38, 0, M.burnt));
  for (let z = -1.8; z <= 1.8; z += 1.8) {
    meshes.push(addCyl(root, scene, `${id}_roadw${z}`, 0.55, 0.35, -1.25, 0.32, z, M.metal, 8));
    meshes.push(addBox(root, scene, `${id}_missL${z}`, 0.28, 0.22, 0.35, -1.28, 0.35, z, M.rust));
  }
  scorchOverlay(root, scene, id, meshes, M.burnt, 0, 0.65, -1.2, 1.8, 0.45, 2.2);
  scorchOverlay(root, scene, id, meshes, M.burntMid, 0.8, 0.55, 0.5, 0.5, 0.35, 0.9);
}

function buildWreckApc(scene, root, id, M, meshes) {
  meshes.push(addBox(root, scene, `${id}_body`, 2.3, 0.95, 5.2, 0, 0.8, 0, M.olive));
  const tur = addCyl(root, scene, `${id}_tur`, 0.28, 0.62, 0.25, 1.0, -0.75, M.burnt, 8);
  tur.rotation.y = 0.5;
  meshes.push(tur);
  meshes.push(addBox(root, scene, `${id}_turHole`, 0.35, 0.22, 0.25, 0.3, 1.08, -0.65, M.rust));
  meshes.push(addBox(root, scene, `${id}_gap`, 0.8, 0.5, 0.6, -0.5, 0.5, 1.5, M.rust));
  [[-1.05, 1.5], [1.05, 1.5], [-1.05, -1.5], [1.05, -1.5]].forEach(([lx, lz], i) => {
    if (i === 2) {
      meshes.push(addBox(root, scene, `${id}_whMissing`, 0.35, 0.08, 0.35, lx, 0.2, lz, M.rust));
      return;
    }
    meshes.push(...addRimWheel(root, scene, `${id}_w${i}`, lx, 0.38, lz, 0.55, M.wheel, M.grey, M.metal, 0.32));
  });
  scorchOverlay(root, scene, id, meshes, M.burnt, -0.6, 0.85, -0.8, 0.9, 0.4, 1.4);
  scorchOverlay(root, scene, id, meshes, M.burntMid, 0.4, 0.75, 1.2, 0.7, 0.35, 0.8);
}

function buildHumvee(scene, root, id, M, meshes, variant) {
  const tilt = variant === 'b' ? 0.25 : 0.12;
  const body = addBox(root, scene, `${id}_body`, 2.1, 0.85, 3.8, tilt * 0.3, 0.72, 0, M.olive);
  body.rotation.z = tilt;
  meshes.push(body);
  meshes.push(addBox(root, scene, `${id}_hood`, 2.0, 0.55, 1.0, 0, 0.55, 1.6, M.oliveDk));
  meshes.push(addBox(root, scene, `${id}_roof`, 1.85, 0.12, 2.2, 0, 1.25, -0.1, M.olive));
  meshes.push(addBox(root, scene, `${id}_winF`, 1.5, 0.42, 0.06, 0, 1.02, 1.45, M.glass));
  meshes.push(addBox(root, scene, `${id}_brush`, 2.05, 0.22, 0.12, 0, 1.32, 1.75, M.oliveDk));
  meshes.push(addBox(root, scene, `${id}_scorch`, 0.95, 0.52, 0.85, 0.4, 0.65, 0.5, M.burnt));
  scorchOverlay(root, scene, id, meshes, M.burntMid, -0.5, 0.8, -0.6, 0.7, 0.4, 0.9);
  if (variant === 'b') {
    meshes.push(addBox(root, scene, `${id}_doorOff`, 0.06, 0.65, 0.75, 1.05, 0.55, 0.2, M.oliveDk));
    stdWheels(root, scene, id, 0.95, 1.25, M, meshes, 0.58, 2);
  } else {
    stdWheels(root, scene, id, 0.95, 1.25, M, meshes);
  }
}

function buildCarBurnt(scene, root, id, M, meshes, variant) {
  const mats = [M.burnt, M.burntMid, M.burnt];
  wreckSedan(root, scene, id, mats[variant] ?? M.burnt, M, meshes, {
    burnt: true,
    collapsedRoof: variant >= 1,
    doorAjar: variant === 1,
    missingWheel: variant === 2 ? 1 : variant === 0 ? -1 : 3,
    ash: variant === 2,
  });
  meshes.push(addBox(root, scene, `${id}_hole`, 0.75, 0.38, 0.95, 0.3, 0.62, -0.5 + variant * 0.3, M.burntMid));
  if (variant === 1) {
    const warp = addWheel(root, scene, `${id}_warp`, 0.88, 0.28, -1.35, 0.5, M.burnt, 0.2);
    warp.rotation.z = 0.35;
    meshes.push(warp);
  }
  if (variant === 2) {
    meshes.push(addBox(root, scene, `${id}_ashPile`, 1.4, 0.22, 1.6, -0.2, 0.14, 0.85, M.burnt));
    meshes.push(addSphere(root, scene, `${id}_ember`, 0.2, 0.35, 0.55, -0.4, M.orange, 6));
  }
}

function buildCarRust(scene, root, id, M, meshes, variant) {
  wreckSedan(root, scene, id, variant === 0 ? M.rust : M.rustLt, M, meshes);
  meshes.push(addBox(root, scene, `${id}_pat`, 0.5, 0.3, 0.8, -0.5, 0.55, -0.8, M.rustLt));
  meshes.push(addCyl(root, scene, `${id}_ex`, 0.35, 0.12, 0.55, 0.55, 2.0, M.darkGrey, 6));
}

function buildCarFlipped(scene, root, id, M, meshes) {
  root.rotation.z = Math.PI;
  wreckSedan(root, scene, id, M.grey, M, meshes, { collapsedRoof: true });
  for (let i = 0; i < 7; i++) {
    meshes.push(addBox(root, scene, `${id}_deb${i}`, 0.25 + (i % 3) * 0.15, 0.12, 0.35,
      (i - 3) * 0.45, 0.08 + (i % 2) * 0.05, 1.5 + (i % 4) * 0.35, i % 2 ? M.rust : M.darkGrey));
  }
  meshes.push(addBox(root, scene, `${id}_skid`, 0.35, 0.18, 1.4, 0, 0.22, 0, M.darkGrey));
  meshes.push(addBox(root, scene, `${id}_glassShard`, 0.15, 0.04, 0.22, 0.55, 0.12, 0.65, M.glass));
  meshes.push(addWheel(root, scene, `${id}_loose`, 0.65, 0.35, 0.25, 0.45, M.wheel, 0.22));
}

function buildVan(scene, root, id, M, meshes, rust) {
  const bodyMat = rust ? M.rust : M.burnt;
  meshes.push(addBox(root, scene, `${id}_box`, 1.95, 1.5, 4.0, 0, 0.95, 0, bodyMat));
  meshes.push(addBox(root, scene, `${id}_cab`, 1.85, 0.65, 1.0, 0, 0.68, 1.65, rust ? M.rustLt : M.burntMid));
  meshes.push(addBox(root, scene, `${id}_w`, 1.4, 0.42, 0.06, 0, 0.88, 2.05, M.glass));
  if (!rust) meshes.push(addBox(root, scene, `${id}_burn`, 1.0, 0.8, 1.2, 0, 0.9, -0.5, M.burnt));
  stdWheels(root, scene, id, 0.92, 1.3, M, meshes);
}

function buildBus(scene, root, id, M, meshes, flipped) {
  if (flipped) root.rotation.z = Math.PI;
  const bodyMat = flipped ? M.busYellow : M.burnt;
  meshes.push(addBox(root, scene, `${id}_hull`, 2.5, 1.3, 8.0, 0, 0.95, 0, bodyMat));
  for (let z = -3; z <= 3; z += 1.5) {
    meshes.push(addBox(root, scene, `${id}_w${z}`, 0.4, 0.5, 0.06, 1.15, 1.15, z, M.darkGrey));
    meshes.push(addBox(root, scene, `${id}_wb${z}`, 0.4, 0.5, 0.06, -1.15, 1.15, z, M.darkGrey));
  }
  if (!flipped) meshes.push(addBox(root, scene, `${id}_scorch`, 1.8, 1.0, 3.0, 0, 0.8, -1.0, M.burntMid));
  addWheels(root, scene, id, [
    [-1.0, 0.38, 2.8], [1.0, 0.38, 2.8], [-1.0, 0.38, -2.8], [1.0, 0.38, -2.8],
  ], 0.62, M.wheel, 0.35).forEach((w) => meshes.push(w));
}

function buildPickupCrushed(scene, root, id, M, meshes) {
  meshes.push(addBox(root, scene, `${id}_bed`, 2.0, 0.35, 1.5, 0, 0.55, -1.0, M.rust));
  meshes.push(addBox(root, scene, `${id}_cab`, 1.8, 0.55, 1.2, 0.3, 0.62, 0.6, M.rustLt));
  meshes.push(addBox(root, scene, `${id}_crush`, 1.6, 0.25, 0.8, -0.4, 0.45, 0.9, M.burnt));
  stdWheels(root, scene, id, 0.95, 1.0, M, meshes, 0.5);
}

function buildTruckCab(scene, root, id, M, meshes) {
  meshes.push(addBox(root, scene, `${id}_cab`, 2.2, 1.1, 1.6, 0.4, 0.85, 0, M.rust));
  meshes.push(addBox(root, scene, `${id}_grill`, 2.0, 0.5, 0.12, 0.4, 0.55, 1.0, M.darkGrey));
  meshes.push(addBox(root, scene, `${id}_dmg`, 1.0, 0.6, 0.8, -0.6, 0.5, -0.5, M.burnt));
  addWheels(root, scene, id, [
    [-1.0, 0.38, 0.6], [1.0, 0.38, 0.6], [-1.0, 0.38, -0.6], [1.0, 0.38, -0.6],
  ], 0.65, M.wheel, 0.38).forEach((w) => meshes.push(w));
}

function buildEngineBlock(scene, root, id, M, meshes) {
  meshes.push(addBox(root, scene, `${id}_block`, 1.0, 0.65, 1.2, 0, 0.35, 0, M.metal));
  for (let i = 0; i < 4; i++) {
    const lx = (i % 2 ? 1 : -1) * 0.25;
    const lz = (i < 2 ? 1 : -1) * 0.2;
    meshes.push(addCyl(root, scene, `${id}_cyl${i}`, 0.35, 0.2, lx, 0.55, lz, M.darkGrey, 8));
    meshes.push(addCyl(root, scene, `${id}_plug${i}`, 0.08, 0.08, lx, 0.72, lz, M.rust, 6));
  }
  meshes.push(addBox(root, scene, `${id}_pan`, 1.1, 0.12, 1.0, 0, 0.12, 0, M.rust));
  meshes.push(addBox(root, scene, `${id}_head`, 1.05, 0.08, 0.35, 0, 0.68, 0.25, M.metal));
  meshes.push(addBox(root, scene, `${id}_part`, 0.35, 0.2, 0.5, 0.6, 0.2, 0.4, M.burnt));
  meshes.push(addCyl(root, scene, `${id}_exh`, 0.45, 0.14, 0.48, 0.42, -0.25, M.rust, 6));
}

function buildWingDebris(scene, root, id, M, meshes) {
  meshes.push(addBox(root, scene, `${id}_wing`, 0.25, 7.5, 2.2, 0, 0.35, 0, M.white));
  meshes.push(addBox(root, scene, `${id}_flap`, 0.18, 1.5, 0.8, 0, 0.5, -2.5, M.grey));
  meshes.push(addBox(root, scene, `${id}_aileron`, 0.15, 0.9, 0.55, 0, 0.42, 2.6, M.grey));
  meshes.push(addCyl(root, scene, `${id}_engPod`, 1.2, 0.65, 0.55, 0.55, 1.8, M.metal, 8));
  for (let i = 0; i < 6; i++) {
    meshes.push(addBox(root, scene, `${id}_jag${i}`, 0.3, 0.2, 0.25, 0.12, 0.28 + i * 0.02, -3.0 + i * 0.4, M.burnt));
  }
  meshes.push(addBox(root, scene, `${id}_burn`, 1.0, 0.15, 1.2, 0.2, 0.32, 1.5, M.burnt));
  meshes.push(addBox(root, scene, `${id}_stripe`, 0.06, 0.35, 3.5, 0.12, 0.36, 0, M.stripe));
}

function buildFuselageChunk(scene, root, id, M, meshes) {
  meshes.push(addCyl(root, scene, `${id}_chunk`, 2.2, 2.8, 0, 1.1, 0, M.white, 12));
  for (let z = -0.8; z <= 0.8; z += 0.4) {
    meshes.push(addBox(root, scene, `${id}_win${z}`, 0.35, 0.28, 0.18, 0.92, 1.25, z, M.glass));
    meshes.push(addBox(root, scene, `${id}_winL${z}`, 0.35, 0.28, 0.18, -0.92, 1.25, z, M.glass));
  }
  meshes.push(addBox(root, scene, `${id}_rip`, 1.05, 0.85, 0.85, 0.5, 0.58, -0.8, M.burnt));
  for (let f = 0; f < 4; f++) {
    meshes.push(addBox(root, scene, `${id}_frame${f}`, 0.1, 1.6, 0.1, -0.75 + f * 0.5, 0.85, 0.25 + f * 0.15, M.metal));
  }
  meshes.push(addCyl(root, scene, `${id}_gearStub`, 0.45, 0.2, -0.35, 0.22, 0.6, M.metal, 6));
}

function buildRotorBlade(scene, root, id, M, meshes) {
  meshes.push(addBox(root, scene, `${id}_blade`, 0.12, 0.35, 5.0, 0, 0.2, 0, M.darkGrey));
  meshes.push(addBox(root, scene, `${id}_blade2`, 0.1, 0.32, 3.8, 0.15, 0.15, -1.2, M.darkGrey));
  meshes.push(addBox(root, scene, `${id}_tip`, 0.2, 0.08, 0.35, 0, 0.22, 2.6, M.orange));
  meshes.push(addBox(root, scene, `${id}_tip2`, 0.18, 0.07, 0.3, 0.1, 0.18, -2.9, M.orange));
  meshes.push(addCyl(root, scene, `${id}_hub`, 0.1, 0.28, 0, 0.2, 0, M.metal, 8));
  for (let b = 0; b < 3; b++) {
    meshes.push(addBox(root, scene, `${id}_wound${b}`, 0.08, 0.06, 0.4, 0.05, 0.19, 0.8 + b * 1.1, M.rust));
  }
}

function buildDirtMound(scene, root, id, M, meshes) {
  meshes.push(addSphere(root, scene, `${id}_m1`, 6.5, -1.5, 1.2, -1.0, M.dirt, 10));
  meshes.push(addSphere(root, scene, `${id}_m2`, 5.5, 1.8, 1.0, 0.5, M.dirtDk, 10));
  meshes.push(addSphere(root, scene, `${id}_m3`, 4.0, 0, 0.6, 1.8, M.dirt, 8));
  meshes.push(addSphere(root, scene, `${id}_m4`, 2.8, 0.6, 0.45, -0.5, M.dirtDk, 8));
  for (let layer = 0; layer < 4; layer++) {
    meshes.push(addBox(root, scene, `${id}_layer${layer}`, 5.5 - layer * 0.6, 0.08, 4.5 - layer * 0.4,
      0, 0.04 + layer * 0.1, layer * 0.15, layer % 2 ? M.dirtDk : M.dirt));
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    meshes.push(addSphere(root, scene, `${id}_cl${i}`, 0.4 + (i % 3) * 0.12,
      Math.cos(a) * 2.2, 0.35 + (i % 4) * 0.06, Math.sin(a) * 2.2, M.dirt, 6));
  }
  meshes.push(addBox(root, scene, `${id}_scrap`, 0.8, 0.25, 0.6, 0.5, 0.35, -0.8, M.metal));
  meshes.push(addBox(root, scene, `${id}_scrap2`, 0.5, 0.2, 1.2, -1.2, 0.3, 0.5, M.burnt));
  meshes.push(addBox(root, scene, `${id}_wingBit`, 0.2, 0.08, 1.8, 1.0, 0.42, 0.2, M.white));
}

function buildSedanSide(scene, root, id, M, meshes) {
  wreckSedan(root, scene, id, M.rust, M, meshes, { squash: 0.65, tiltX: 0.08, offsetY: 0.05 });
  meshes.push(addBox(root, scene, `${id}_dent`, 0.35, 0.6, 1.8, -0.85, 0.55, 0, M.rustLt));
}

function buildPoliceBurnt(scene, root, id, M, meshes) {
  wreckSedan(root, scene, id, M.burnt, M, meshes);
  meshes.push(addBox(root, scene, `${id}_door`, 0.06, 0.35, 1.0, -0.9, 0.6, 0.2, M.burntMid));
  meshes.push(addBox(root, scene, `${id}_bar`, 0.65, 0.1, 0.25, 0, 1.1, 0.1, M.darkGrey));
  meshes.push(addBox(root, scene, `${id}_stripe`, 1.6, 0.1, 0.35, 0, 0.52, -0.4, M.blue));
}

function buildWreckAmbulance(scene, root, id, M, meshes) {
  meshes.push(addBox(root, scene, `${id}_body`, 2.0, 1.35, 4.4, 0, 0.92, 0, M.white));
  meshes.push(addBox(root, scene, `${id}_cab`, 1.9, 0.7, 1.15, 0, 0.82, 1.7, M.burntMid));
  meshes.push(addBox(root, scene, `${id}_cross`, 0.3, 0.3, 0.06, 0.65, 1.08, 0.15, M.red));
  meshes.push(addBox(root, scene, `${id}_dmg`, 1.2, 0.7, 1.5, -0.4, 0.75, -1.0, M.burnt));
  stdWheels(root, scene, id, 0.92, 1.4, M, meshes);
}

const BUILDERS = {
  wreck_airliner_nose: buildAirlinerNose,
  wreck_airliner_tail: buildAirlinerTail,
  wreck_light_plane: buildLightPlane,
  wreck_helicopter: buildHelicopter,
  wreck_tank: buildWreckTank,
  wreck_apc: buildWreckApc,
  wreck_humvee_a: (s, r, id, M, m) => buildHumvee(s, r, id, M, m, 'a'),
  wreck_humvee_b: (s, r, id, M, m) => buildHumvee(s, r, id, M, m, 'b'),
  wreck_car_burnt_a: (s, r, id, M, m) => buildCarBurnt(s, r, id, M, m, 0),
  wreck_car_burnt_b: (s, r, id, M, m) => buildCarBurnt(s, r, id, M, m, 1),
  wreck_car_burnt_c: (s, r, id, M, m) => buildCarBurnt(s, r, id, M, m, 2),
  wreck_car_rust_a: (s, r, id, M, m) => buildCarRust(s, r, id, M, m, 0),
  wreck_car_rust_b: (s, r, id, M, m) => buildCarRust(s, r, id, M, m, 1),
  wreck_car_flipped: buildCarFlipped,
  wreck_van_rust: (s, r, id, M, m) => buildVan(s, r, id, M, m, true),
  wreck_van_burnt: (s, r, id, M, m) => buildVan(s, r, id, M, m, false),
  wreck_bus_flipped: (s, r, id, M, m) => buildBus(s, r, id, M, m, true),
  wreck_bus_burnt: (s, r, id, M, m) => buildBus(s, r, id, M, m, false),
  wreck_pickup_crushed: buildPickupCrushed,
  wreck_truck_cab: buildTruckCab,
  wreck_engine_block: buildEngineBlock,
  wreck_wing_debris: buildWingDebris,
  wreck_fuselage_chunk: buildFuselageChunk,
  wreck_rotor_blade: buildRotorBlade,
  wreck_dirt_mound: buildDirtMound,
  wreck_sedan_side: buildSedanSide,
  wreck_police_burnt: buildPoliceBurnt,
  wreck_ambulance: buildWreckAmbulance,
};

export function buildWreck(scene, id, x, z, yaw = 0) {
  const fn = BUILDERS[id];
  if (!fn) throw new Error(`Unknown wreck id: ${id}`);
  const root = rootAt(scene, `wreck_${id}`, x, z, yaw);
  const M = mats(scene);
  const meshes = [];
  fn(scene, root, id, M, meshes);
  return { root, id, meshes };
}