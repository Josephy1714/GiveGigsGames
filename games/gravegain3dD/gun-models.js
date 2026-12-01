// GraveGain3dD: detailed procedural gun models + visible attachment fits.
//
// One rig per gun per viewmodel (third-person + first-person). Each rig is a
// ~20-30 part build: receiver, rails, barrel, muzzle device, sights,
// handguard vents, magazine, grip, trigger group, stock, charging handle,
// ejection port, screws, glow inlays — plus per-slot attachment meshes that
// toggle with the gunsmith state (optic / muzzle / grip / magazine / ammo).
// Rebuilds are cheap (boxes/cylinders) and happen only on weapon switch or
// equip/strip, never per frame.
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';

const AMMO_TINT = {
  'ap-rounds': [1.0, 0.55, 0.15],
  'hollow-point': [1.0, 0.2, 0.2],
  'ion-tracer': [0.3, 1.0, 1.0],
};

// Per-gun silhouette + hardware spec. Local space: +Z = muzzle direction,
// origin at receiver center, y = 0 at bore line.
const GUN_SPECS = {
  fist: { skip: true },
  pulse: {
    body: [0.055, 0.095, 0.20], barrel: [0.028, 0.10], shroud: null,
    mag: { type: 'cell', w: 0.045, h: 0.10, z: -0.02 }, grip: { tilt: 0.28, len: 0.11 },
    stock: null, sight: 'dot', railLen: 0.14, accent: [0.15, 0.9, 1.0], tipY: 0.012,
  },
  smg: {
    body: [0.07, 0.10, 0.30], barrel: [0.034, 0.16], shroud: { w: 0.075, h: 0.085, l: 0.16 },
    mag: { type: 'stick', w: 0.05, h: 0.16, z: 0.02 }, grip: { tilt: 0.30, len: 0.11 },
    stock: 'wire', sight: 'reflex', railLen: 0.24, accent: [1.0, 0.82, 0.2], tipY: 0.015,
  },
  shotgun: {
    body: [0.075, 0.10, 0.34], barrel: [0.052, 0.30], shroud: null, tube: { dia: 0.045, len: 0.30 },
    mag: { type: 'saddle', w: 0.05, h: 0.05, z: -0.05 }, grip: { tilt: 0.32, len: 0.12 },
    stock: 'full', sight: 'bead', railLen: 0.20, accent: [1.0, 0.45, 0.12], tipY: 0.02,
    shells: 4,
  },
  rail: {
    body: [0.07, 0.11, 0.40], barrel: [0.024, 0.34], shroud: null, coils: 3,
    mag: { type: 'cell', w: 0.05, h: 0.12, z: 0.05 }, grip: { tilt: 0.26, len: 0.11 },
    stock: 'precision', sight: 'scope', railLen: 0.34, accent: [0.85, 0.32, 1.0], tipY: 0.015,
  },
  bubble: {
    body: [0.085, 0.11, 0.26], barrel: [0.05, 0.14], shroud: null, tank: { r: 0.085, z: -0.10 },
    mag: { type: 'hopper', w: 0.07, h: 0.07, z: 0.10 }, grip: { tilt: 0.34, len: 0.11 },
    stock: null, sight: 'dot', railLen: 0.16, accent: [0.28, 0.92, 1.0], tipY: 0.02,
  },
  disco: {
    body: [0.08, 0.10, 0.24], barrel: [0.03, 0.10], shroud: null, dish: { r: 0.095, z: 0.20 },
    mag: { type: 'drum', w: 0.10, h: 0.10, z: 0.0 }, grip: { tilt: 0.30, len: 0.11 },
    stock: null, sight: 'reflex', railLen: 0.16, accent: [0.93, 0.24, 1.0], tipY: 0.02,
  },
  boomer: {
    body: [0.07, 0.10, 0.22], barrel: [0.03, 0.12], shroud: null, blades: true,
    mag: { type: 'cell', w: 0.05, h: 0.10, z: 0.0 }, grip: { tilt: 0.30, len: 0.11 },
    stock: null, sight: 'dot', railLen: 0.14, accent: [0.35, 1.0, 0.38], tipY: 0.015,
  },
  pogo: {
    body: [0.075, 0.10, 0.26], barrel: [0.04, 0.16], shroud: null, spring: true,
    mag: { type: 'hopper', w: 0.075, h: 0.08, z: -0.06 }, grip: { tilt: 0.32, len: 0.11 },
    stock: null, sight: 'reflex', railLen: 0.16, accent: [1.0, 0.47, 0.12], tipY: 0.02,
  },
  confetti: {
    body: [0.10, 0.12, 0.26], barrel: [0.07, 0.14], shroud: null, cone: true,
    mag: { type: 'drum', w: 0.13, h: 0.11, z: -0.02 }, grip: { tilt: 0.34, len: 0.12 },
    stock: null, sight: 'dot', railLen: 0.14, accent: [1.0, 0.73, 0.2], tipY: 0.025,
  },
  moonball: {
    body: [0.095, 0.115, 0.30], barrel: [0.085, 0.22], shroud: null, cylinder: true,
    mag: { type: 'tube', w: 0.05, h: 0.05, z: 0.02 }, grip: { tilt: 0.30, len: 0.11 },
    stock: 'full', sight: 'lob', railLen: 0.20, accent: [0.68, 0.61, 1.0], tipY: 0.02,
  },
  glitter: {
    body: [0.065, 0.095, 0.28], barrel: [0.03, 0.18], shroud: { w: 0.07, h: 0.08, l: 0.14 },
    mag: { type: 'stick', w: 0.048, h: 0.15, z: 0.02 }, grip: { tilt: 0.28, len: 0.11 },
    stock: null, sight: 'reflex', railLen: 0.22, accent: [0.99, 0.22, 0.65], tipY: 0.015, fins: 3,
  },
  napalm: {
    body: [0.095, 0.115, 0.34], barrel: [0.075, 0.20], shroud: null, tank: { r: 0.10, z: -0.12 },
    mag: { type: 'hopper', w: 0.08, h: 0.09, z: 0.08 }, grip: { tilt: 0.34, len: 0.12 },
    stock: null, sight: 'dot', railLen: 0.18, accent: [1.0, 0.42, 0.08], tipY: 0.02,
  },
};

export function gunSpec(gunId) {
  return GUN_SPECS[gunId] || GUN_SPECS.pulse;
}

// Shared materials, one set per scene. Glow accent is cached per color key.
const kitCache = new WeakMap();
export function createGunKit(scene, mats) {
  if (kitCache.has(scene)) return kitCache.get(scene);
  const mk = (name, diff, emis = [0, 0, 0], alpha = 1) => {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = new BABYLON.Color3(...diff);
    m.emissiveColor = new BABYLON.Color3(...emis);
    m.specularColor = new BABYLON.Color3(0.3, 0.32, 0.36);
    if (alpha < 1) m.alpha = alpha;
    return m;
  };
  const steel = mk('gun-steel', [0.10, 0.12, 0.16], [0.02, 0.03, 0.05]);
  const polymer = mk('gun-polymer', [0.06, 0.07, 0.09], [0.01, 0.01, 0.02]);
  const darkMetal = mk('gun-darkmetal', [0.16, 0.17, 0.20], [0.03, 0.04, 0.06]);
  const brass = mk('gun-brass', [0.72, 0.52, 0.22], [0.30, 0.18, 0.05]);
  const glass = mk('gun-glass', [0.2, 0.5, 0.6], [0.1, 0.3, 0.4], 0.45);
  const rubber = mk('gun-rubber', [0.05, 0.05, 0.06], [0, 0, 0]);
  const glowCache = new Map();
  const glowFor = (rgb) => {
    const key = (rgb || [0.2, 0.9, 1]).map((v) => v.toFixed(2)).join(',');
    if (!glowCache.has(key)) {
      glowCache.set(key, mk('gun-glow-' + glowCache.size, rgb || [0.2, 0.9, 1], rgb || [0.2, 0.9, 1]));
    }
    return glowCache.get(key);
  };
  const kit = { scene, mats, steel, polymer, darkMetal, brass, glass, rubber, glowFor };
  kitCache.set(scene, kit);
  return kit;
}

function box(kit, parent, mat, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
  const m = BABYLON.MeshBuilder.CreateBox('gm-' + Math.random().toString(36).slice(2, 7), { size: 1 }, kit.scene);
  m.material = mat;
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.scaling.set(w, h, d);
  m.isPickable = false;
  m.parent = parent;
  return m;
}

function cyl(kit, parent, mat, x, y, z, dia, h, tess = 12, axisX = false) {
  const m = BABYLON.MeshBuilder.CreateCylinder('gm-' + Math.random().toString(36).slice(2, 7), { diameter: dia, height: h, tessellation: tess }, kit.scene);
  m.material = mat;
  m.position.set(x, y, z);
  if (axisX) m.rotation.x = Math.PI / 2;
  m.isPickable = false;
  m.parent = parent;
  return m;
}

function hideAll(node) {
  if (!node) return;
  node.setEnabled(false);
}

// Build the stock (non-attachment) gun. Returns { tip, nodes } where nodes
// holds named groups the attachment fitter toggles.
export function buildGun(kit, gunId, glowRgb) {
  const spec = gunSpec(gunId);
  const root = new BABYLON.TransformNode('gun-' + gunId, kit.scene);
  const bodyMat = kit.mats?.body || kit.steel;
  const glowMat = kit.glowFor(glowRgb || spec.accent);
  const nodes = {};
  if (spec.skip) return { root, tip: { x: 0, y: 0, z: 0.3 }, nodes };
  const [bw, bh, bl] = spec.body;
  const front = bl / 2; // receiver face, +Z

  // Receiver + top rail with slots + side plates + pins.
  box(kit, root, bodyMat, 0, 0, 0, bw, bh, bl);
  box(kit, root, kit.darkMetal, 0, bh / 2 + 0.008, -bl / 2 + 0.03, bw * 0.7, 0.016, 0.06); // rear block
  const railLen = spec.railLen || bl * 0.7;
  box(kit, root, kit.darkMetal, 0, bh / 2 + 0.006, front - railLen / 2, bw * 0.5, 0.012, railLen);
  const slots = Math.max(3, Math.floor(railLen / 0.035));
  for (let i = 0; i < slots; i++) {
    box(kit, root, kit.polymer, 0, bh / 2 + 0.014, front - 0.02 - i * 0.035, bw * 0.54, 0.008, 0.016);
  }
  box(kit, root, kit.polymer, bw / 2 + 0.002, 0, 0, 0.006, bh * 0.6, bl * 0.55); // side plates
  box(kit, root, kit.polymer, -bw / 2 - 0.002, 0, 0, 0.006, bh * 0.6, bl * 0.55);
  for (const pz of [-bl * 0.3, 0, bl * 0.3]) {
    cyl(kit, root, kit.brass, bw / 2 + 0.004, bh * 0.2, pz, 0.014, 0.01, 8); // takedown pins
    cyl(kit, root, kit.brass, -bw / 2 - 0.004, bh * 0.2, pz, 0.014, 0.01, 8);
  }
  // Ejection port + brass + charging handle.
  const portZ = -bl * 0.1;
  box(kit, root, kit.polymer, bw / 2 + 0.001, bh * 0.12, portZ, 0.008, 0.035, 0.09);
  box(kit, root, kit.brass, bw / 2 + 0.006, bh * 0.12, portZ + 0.01, 0.006, 0.02, 0.03);
  box(kit, root, kit.darkMetal, 0, bh / 2 - 0.01, -bl / 2 - 0.02, bw * 0.6, 0.025, 0.03); // charging handle
  // Glow inlay strips along both flanks.
  box(kit, root, glowMat, bw / 2 + 0.004, -bh * 0.18, bl * 0.05, 0.005, 0.014, bl * 0.5);
  box(kit, root, glowMat, -bw / 2 - 0.004, -bh * 0.18, bl * 0.05, 0.005, 0.014, bl * 0.5);

  // Barrel group (swappable long barrel lives beside it, hidden).
  const barrel = new BABYLON.TransformNode('gm-barrel', kit.scene);
  barrel.parent = root;
  const [bdia, blen] = spec.barrel;
  const barrelZ = front + blen / 2 - 0.02;
  cyl(kit, barrel, kit.steel, 0, spec.tipY || 0.015, barrelZ, bdia, blen, 14, true);
  cyl(kit, barrel, kit.darkMetal, 0, spec.tipY || 0.015, front + 0.015, bdia * 1.5, 0.05, 14, true); // barrel nut
  nodes.barrel = barrel;
  const longBarrel = new BABYLON.TransformNode('gm-barrel-long', kit.scene);
  longBarrel.parent = root;
  cyl(kit, longBarrel, kit.steel, 0, spec.tipY || 0.015, front + blen * 0.75, bdia * 0.92, blen * 1.5, 14, true);
  cyl(kit, longBarrel, kit.darkMetal, 0, spec.tipY || 0.015, front + 0.015, bdia * 1.5, 0.05, 14, true);
  hideAll(longBarrel);
  nodes.longBarrel = longBarrel;
  // Stock muzzle device (hidden when a muzzle attachment fits).
  const muzzle = new BABYLON.TransformNode('gm-muzzle-stock', kit.scene);
  muzzle.parent = root;
  const mz = front + blen - 0.02;
  cyl(kit, muzzle, kit.darkMetal, 0, spec.tipY || 0.015, mz + 0.02, bdia * 1.35, 0.06, 10, true);
  for (let i = 0; i < 3; i++) {
    box(kit, muzzle, kit.polymer, 0, (spec.tipY || 0.015) + bdia * 0.55, mz - 0.01 + i * 0.025, bdia * 0.5, 0.012, 0.014);
  }
  nodes.muzzleStock = muzzle;

  // Stock iron sights (hidden when an optic fits).
  const sights = new BABYLON.TransformNode('gm-sights-stock', kit.scene);
  sights.parent = root;
  const sightY = bh / 2 + 0.03;
  const rearZ = -bl / 2 + 0.03;
  box(kit, sights, kit.darkMetal, -0.016, sightY, rearZ, 0.012, 0.035, 0.014); // rear posts
  box(kit, sights, kit.darkMetal, 0.016, sightY, rearZ, 0.012, 0.035, 0.014);
  box(kit, sights, kit.polymer, 0, sightY - 0.014, rearZ, 0.044, 0.008, 0.014);
  box(kit, sights, kit.darkMetal, 0, sightY - 0.005, front - 0.035, 0.012, 0.035, 0.012); // front post
  box(kit, sights, glowMat, 0, sightY + 0.014, front - 0.035, 0.008, 0.008, 0.008); // tritium dot
  nodes.sightsStock = sights;

  // Handguard + cooling vents (pistols get a frame instead).
  if (spec.shroud) {
    const { w: sw, h: sh, l: sl } = spec.shroud;
    box(kit, root, bodyMat, 0, 0, front + sl / 2 - 0.01, sw, sh, sl);
    const vents = Math.max(2, Math.floor(sl / 0.04));
    for (let i = 0; i < vents; i++) {
      const vz = front + 0.02 + i * 0.04;
      box(kit, root, kit.polymer, sw / 2 + 0.001, 0, vz, 0.006, sh * 0.4, 0.022);
      box(kit, root, kit.polymer, -sw / 2 - 0.001, 0, vz, 0.006, sh * 0.4, 0.022);
    }
    box(kit, root, glowMat, 0, -sh / 2 - 0.002, front + sl / 2 - 0.01, sw * 0.5, 0.006, sl * 0.6);
  }

  // Magazine group (extended / drum variants live beside, hidden).
  const magG = new BABYLON.TransformNode('gm-mag', kit.scene);
  magG.parent = root;
  const mg = spec.mag;
  const magY = -bh / 2 - mg.h / 2 + 0.02;
  if (mg.type === 'stick' || mg.type === 'cell') {
    box(kit, magG, kit.darkMetal, 0, magY, mg.z, mg.w, mg.h, mg.w * 0.7);
    nodes.magWindow = box(kit, magG, glowMat, 0, magY - mg.h * 0.1, mg.z + mg.w * 0.36, mg.w * 0.7, mg.h * 0.3, 0.006); // ammo window
    nodes.magBase = box(kit, magG, kit.rubber, 0, magY - mg.h / 2 - 0.008, mg.z, mg.w * 1.15, 0.018, mg.w * 0.85); // baseplate
  } else if (mg.type === 'drum') {
    cyl(kit, magG, kit.darkMetal, 0, magY + 0.01, mg.z, mg.w, mg.w * 0.55, 16);
    cyl(kit, magG, glowMat, 0, magY + 0.01, mg.z + mg.w * 0.29, mg.w * 0.5, 0.012, 16);
    box(kit, magG, kit.darkMetal, 0, magY + mg.h / 2, mg.z, mg.w * 0.35, 0.05, mg.w * 0.3);
  } else if (mg.type === 'hopper' || mg.type === 'box') {
    box(kit, magG, kit.darkMetal, 0, magY, mg.z, mg.w, mg.h, mg.w);
    box(kit, magG, kit.glass, 0, magY + 0.005, mg.z, mg.w * 0.7, mg.h * 0.5, mg.w * 0.72);
  } else if (mg.type === 'tube') {
    cyl(kit, magG, kit.steel, 0, -bh / 2 - 0.01, mg.z + 0.05, mg.w, 0.22, 10, true);
  } else if (mg.type === 'saddle') {
    for (let i = 0; i < (spec.shells || 4); i++) {
      cyl(kit, magG, kit.brass, bw / 2 + 0.012, -0.01, -0.08 + i * 0.035, 0.022, 0.045, 8, true);
    }
  }
  nodes.mag = magG;
  const magExt = new BABYLON.TransformNode('gm-mag-ext', kit.scene);
  magExt.parent = root;
  if (mg.type === 'stick' || mg.type === 'cell') {
    box(kit, magExt, kit.darkMetal, 0, magY - mg.h * 0.25, mg.z, mg.w, mg.h * 1.5, mg.w * 0.7);
    nodes.magExtWindow = box(kit, magExt, glowMat, 0, magY - mg.h * 0.35, mg.z + mg.w * 0.36, mg.w * 0.7, mg.h * 0.4, 0.006);
    nodes.magExtBase = box(kit, magExt, kit.rubber, 0, magY - mg.h - 0.008, mg.z, mg.w * 1.15, 0.018, mg.w * 0.85);
  }
  hideAll(magExt);
  nodes.magExt = magExt;
  const magDrumAlt = new BABYLON.TransformNode('gm-mag-drumalt', kit.scene);
  magDrumAlt.parent = root;
  if (mg.type === 'stick' || mg.type === 'cell') {
    cyl(kit, magDrumAlt, kit.darkMetal, 0, magY, mg.z, mg.w * 2.1, mg.w * 1.1, 16);
    nodes.magDrumWindow = cyl(kit, magDrumAlt, glowMat, 0, magY, mg.z + mg.w * 1.06, mg.w, 0.012, 16);
  }
  hideAll(magDrumAlt);
  nodes.magDrumAlt = magDrumAlt;

  // Grip + trigger group.
  const gripG = new BABYLON.TransformNode('gm-grip', kit.scene);
  gripG.parent = root;
  const gz = -bl * 0.22;
  const gtilt = (spec.grip && spec.grip.tilt) || 0.3;
  const glen = (spec.grip && spec.grip.len) || 0.11;
  box(kit, gripG, kit.rubber, 0, -bh / 2 - glen / 2 + 0.02, gz, 0.055, glen, 0.075, gtilt);
  for (let i = 0; i < 3; i++) {
    box(kit, gripG, kit.polymer, 0, -bh / 2 - 0.03 - i * 0.028, gz + 0.038 - i * 0.008, 0.058, 0.008, 0.05, gtilt);
  }
  box(kit, gripG, kit.darkMetal, 0, -bh / 2 - 0.005, gz + 0.055, 0.012, 0.035, 0.07); // trigger guard
  box(kit, gripG, kit.steel, 0, -bh / 2 - 0.012, gz + 0.055, 0.010, 0.03, 0.014); // trigger
  box(kit, gripG, kit.darkMetal, 0, -bh / 2 + 0.008, gz - 0.045, 0.02, 0.02, 0.05); // mag release + safety
  nodes.grip = gripG;

  // Stock / brace.
  const stockG = new BABYLON.TransformNode('gm-stock', kit.scene);
  stockG.parent = root;
  const st = spec.stock;
  if (st === 'wire') {
    box(kit, stockG, kit.steel, -0.03, 0.01, -bl / 2 - 0.09, 0.014, 0.014, 0.18);
    box(kit, stockG, kit.steel, 0.03, 0.01, -bl / 2 - 0.09, 0.014, 0.014, 0.18);
    box(kit, stockG, kit.rubber, 0, 0.01, -bl / 2 - 0.19, 0.075, 0.09, 0.025);
  } else if (st === 'full') {
    box(kit, stockG, bodyMat, 0, -0.01, -bl / 2 - 0.10, bw * 0.8, 0.11, 0.20);
    box(kit, stockG, kit.rubber, 0, -0.01, -bl / 2 - 0.21, bw * 0.85, 0.12, 0.025);
  } else if (st === 'precision') {
    box(kit, stockG, bodyMat, 0, -0.005, -bl / 2 - 0.08, bw * 0.7, 0.07, 0.16);
    box(kit, stockG, kit.rubber, 0, -0.02, -bl / 2 - 0.17, 0.06, 0.10, 0.03); // monopod heel
    box(kit, stockG, kit.darkMetal, 0, 0.045, -bl / 2 - 0.08, 0.03, 0.03, 0.14); // cheek riser
  }
  nodes.stock = stockG;

  // Per-gun signature hardware.
  const extras = new BABYLON.TransformNode('gm-extras', kit.scene);
  extras.parent = root;
  if (spec.coils) {
    for (let i = 0; i < spec.coils; i++) {
      const cz = front + 0.06 + i * (blen / (spec.coils + 0.5));
      cyl(kit, extras, glowMat, 0, spec.tipY || 0.015, cz, bdia * 2.1, 0.022, 12, true);
      cyl(kit, extras, kit.darkMetal, 0, spec.tipY || 0.015, cz + 0.018, bdia * 1.4, 0.012, 10, true);
    }
  }
  if (spec.tank) {
    const ts = BABYLON.MeshBuilder.CreateSphere('gm-tank', { diameter: spec.tank.r * 2, segments: 14 }, kit.scene);
    ts.material = kit.steel; ts.position.set(0, -bh / 2 - 0.02, spec.tank.z);
    ts.isPickable = false; ts.parent = extras;
    box(kit, extras, glowMat, 0, -bh / 2 + 0.045, spec.tank.z, 0.02, 0.02, 0.05); // gauge
    cyl(kit, extras, kit.brass, 0.03, -bh / 2 + 0.02, spec.tank.z + 0.05, 0.02, 0.05, 8, true); // valve
  }
  if (spec.dish) {
    cyl(kit, extras, kit.darkMetal, 0, spec.tipY || 0.015, spec.dish.z, spec.dish.r * 2, 0.025, 20, true);
    cyl(kit, extras, glowMat, 0, spec.tipY || 0.015, spec.dish.z + 0.016, spec.dish.r * 1.5, 0.008, 20, true);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      box(kit, extras, kit.glass, Math.cos(a) * spec.dish.r * 0.8, (spec.tipY || 0.015) + Math.sin(a) * spec.dish.r * 0.8, spec.dish.z + 0.01, 0.02, 0.03, 0.006, 0, 0, a);
    }
  }
  if (spec.blades) {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        box(kit, extras, kit.steel, s * (0.05 + i * 0.035), 0.01, front + 0.02 + i * 0.03, 0.03, 0.012, 0.09, 0, s * 0.5, 0);
      }
      box(kit, extras, glowMat, s * 0.045, 0.01, front + 0.03, 0.012, 0.014, 0.10, 0, s * 0.5, 0);
    }
  }
  if (spec.spring) {
    for (let i = 0; i < 4; i++) {
      cyl(kit, extras, kit.steel, 0, -bh / 2 - 0.01, -0.02 + i * 0.035, 0.055, 0.012, 12, true);
    }
    cyl(kit, extras, glowMat, 0, -bh / 2 - 0.01, 0.10, 0.03, 0.05, 10, true); // plunger
  }
  if (spec.cone) {
    const cone = BABYLON.MeshBuilder.CreateCylinder('gm-cone', { diameterTop: bdia * 1.1, diameterBottom: bdia * 2.2, height: 0.10, tessellation: 14 }, kit.scene);
    cone.material = kit.darkMetal; cone.rotation.x = -Math.PI / 2;
    cone.position.set(0, spec.tipY || 0.02, front + blen + 0.03);
    cone.isPickable = false; cone.parent = extras;
    for (const stripe of [-0.02, 0.02]) {
      box(kit, extras, glowMat, stripe, (spec.tipY || 0.02) + 0.055, front + blen + 0.03, 0.012, 0.012, 0.06);
    }
  }
  if (spec.cylinder) {
    cyl(kit, extras, kit.darkMetal, 0, (spec.tipY || 0.02) - 0.02, front + 0.10, 0.10, 0.16, 14, true);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      box(kit, extras, kit.brass, Math.cos(a) * 0.035, (spec.tipY || 0.02) - 0.02 + Math.sin(a) * 0.035, front + 0.185, 0.014, 0.014, 0.02);
    }
  }
  if (spec.fins) {
    for (let i = 0; i < spec.fins; i++) {
      const fz = front - 0.05 - i * 0.05;
      box(kit, extras, kit.darkMetal, bw / 2 + 0.008, 0.01, fz, 0.006, 0.05, 0.035, 0, 0, 0.5);
      box(kit, extras, kit.darkMetal, -bw / 2 - 0.008, 0.01, fz, 0.006, 0.05, 0.035, 0, 0, -0.5);
    }
    cyl(kit, extras, glowMat, 0, -bh / 2 - 0.005, -0.02, 0.03, 0.12, 10, true); // tracer tank
  }
  if (spec.tube) {
    cyl(kit, extras, kit.steel, 0, -bh / 2 - 0.005, spec.tube.z || 0.02, spec.tube.dia, spec.tube.len, 12, true);
    const ringN = Math.max(2, Math.floor(spec.tube.len / 0.06));
    for (let i = 0; i < ringN; i++) {
      cyl(kit, extras, kit.darkMetal, 0, -bh / 2 - 0.005, (spec.tube.z || 0.02) - spec.tube.len / 2 + 0.03 + i * 0.06, spec.tube.dia * 1.25, 0.015, 12, true);
    }
  }
  nodes.extras = extras;

  // Muzzle tip (flash + projectile origin), accounts for long barrel later.
  const tipZ = front + blen + 0.03;
  const tip = { x: 0, y: spec.tipY || 0.015, z: tipZ, longZ: front + blen * 1.5 + 0.03 };
  return { root, tip, nodes };
}

// Visible attachment fits. Built once per rig (hidden), toggled by slot map.
export function buildAttachments(kit, gunId, glowRgb) {
  const spec = gunSpec(gunId);
  const glowMat = kit.glowFor(glowRgb || spec.accent);
  const root = new BABYLON.TransformNode('gm-att', kit.scene);
  const groups = {};
  const [bw, bh, bl] = spec.body || [0.07, 0.10, 0.30];
  const front = bl / 2;
  const [, blen] = spec.barrel || [0.03, 0.15];
  const topY = bh / 2 + 0.03;

  const mkGroup = (name) => {
    const g = new BABYLON.TransformNode('gm-att-' + name, kit.scene);
    g.parent = root;
    hideAll(g);
    groups[name] = g;
    return g;
  };
  // Optics (replace stock irons).
  const reflex = mkGroup('reflex-sight');
  box(kit, reflex, kit.darkMetal, 0, topY + 0.015, -0.02, 0.05, 0.03, 0.05);
  box(kit, reflex, kit.glass, 0, topY + 0.015, -0.02, 0.04, 0.022, 0.008);
  box(kit, reflex, glowMat, 0, topY + 0.015, -0.008, 0.006, 0.006, 0.006);
  box(kit, reflex, kit.darkMetal, 0, topY - 0.005, -0.02, 0.03, 0.015, 0.03);
  const holo = mkGroup('holo-sight');
  box(kit, holo, kit.darkMetal, 0, topY + 0.02, -0.02, 0.062, 0.05, 0.055);
  box(kit, holo, kit.glass, 0, topY + 0.02, -0.02, 0.05, 0.038, 0.006);
  box(kit, holo, glowMat, 0, topY + 0.02, -0.012, 0.008, 0.008, 0.004); // reticle
  box(kit, holo, kit.darkMetal, -0.02, topY - 0.005, -0.02, 0.012, 0.015, 0.03);
  box(kit, holo, kit.darkMetal, 0.02, topY - 0.005, -0.02, 0.012, 0.015, 0.03);
  const acog = mkGroup('acog-4x');
  cyl(kit, acog, kit.darkMetal, 0, topY + 0.025, -0.03, 0.045, 0.16, 14, true);
  cyl(kit, acog, kit.glass, 0, topY + 0.025, 0.055, 0.038, 0.008, 14, true); // objective
  cyl(kit, acog, kit.polymer, 0, topY + 0.025, -0.115, 0.032, 0.012, 12, true); // ocular
  box(kit, acog, kit.darkMetal, 0, topY - 0.002, -0.03, 0.035, 0.02, 0.09);
  // Muzzles (replace stock device; extended swaps the barrel).
  const mz = front + blen - 0.02;
  const sup = mkGroup('suppressor');
  cyl(kit, sup, kit.darkMetal, 0, spec.tipY || 0.015, mz + 0.09, (spec.barrel ? spec.barrel[0] : 0.03) * 2.2, 0.16, 14, true);
  for (let i = 0; i < 3; i++) {
    cyl(kit, sup, kit.polymer, 0, spec.tipY || 0.015, mz + 0.04 + i * 0.05, (spec.barrel ? spec.barrel[0] : 0.03) * 2.32, 0.012, 14, true);
  }
  box(kit, sup, glowMat, 0, (spec.tipY || 0.015) + 0.035, mz + 0.09, 0.008, 0.008, 0.10);
  const comp = mkGroup('compensator');
  box(kit, comp, kit.steel, 0, spec.tipY || 0.015, mz + 0.035, 0.055, 0.05, 0.09);
  for (let i = 0; i < 2; i++) {
    box(kit, comp, kit.polymer, 0.028, spec.tipY || 0.015, mz + 0.015 + i * 0.04, 0.006, 0.03, 0.025);
    box(kit, comp, kit.polymer, -0.028, spec.tipY || 0.015, mz + 0.015 + i * 0.04, 0.006, 0.03, 0.025);
  }
  // Grips (clamp under the handguard).
  const ggz = 0.06;
  const vert = mkGroup('vertical-grip');
  box(kit, vert, kit.rubber, 0, -bh / 2 - 0.06, ggz, 0.045, 0.11, 0.06, 0.12);
  box(kit, vert, kit.polymer, 0, -bh / 2 - 0.02, ggz, 0.05, 0.03, 0.065);
  const ang = mkGroup('angled-grip');
  box(kit, ang, kit.rubber, 0, -bh / 2 - 0.045, ggz + 0.01, 0.045, 0.09, 0.06, 0.5);
  const bip = mkGroup('bipod');
  for (const s of [-1, 1]) {
    box(kit, bip, kit.steel, s * 0.03, -bh / 2 - 0.09, ggz, 0.014, 0.16, 0.014, 0, 0, s * 0.28);
    box(kit, bip, kit.rubber, s * 0.055, -bh / 2 - 0.165, ggz, 0.03, 0.025, 0.03);
  }
  box(kit, bip, kit.darkMetal, 0, -bh / 2 - 0.015, ggz, 0.06, 0.03, 0.07);
  return { root, groups };
}

// Toggle fitted attachment visuals. slotMap: { optic, muzzle, grip, magazine, ammo }.
export function applyGunAttachments(rig, gunId, slotMap = {}, glowRgb) {
  if (!rig) return;
  const { nodes, att, tip } = rig;
  const glowMat = rig.kit ? rig.kit.glowFor(glowRgb || gunSpec(gunId).accent) : null;
  const show = (node, on) => { if (node) node.setEnabled(!!on); };
  const map = slotMap || {};
  // Optics hide stock irons.
  show(nodes.sightsStock, !map.optic);
  for (const [id, g] of Object.entries(att?.groups || {})) show(g, false);
  if (map.optic && att?.groups[map.optic]) show(att.groups[map.optic], true);
  // Muzzle: stock device off when fitted; extended swaps barrels.
  const hasMuzzle = !!map.muzzle;
  show(nodes.muzzleStock, !hasMuzzle);
  show(nodes.barrel, map.muzzle !== 'extended-barrel');
  show(nodes.longBarrel, map.muzzle === 'extended-barrel');
  if (map.muzzle && map.muzzle !== 'extended-barrel' && att?.groups[map.muzzle]) {
    show(att.groups[map.muzzle], true);
  }
  // Grips.
  if (map.grip && att?.groups[map.grip]) show(att.groups[map.grip], true);
  // Magazines.
  const magKind = map.magazine;
  show(nodes.mag, magKind !== 'extended-mag' && magKind !== 'drum-mag');
  show(nodes.magExt, magKind === 'extended-mag');
  show(nodes.magDrumAlt, magKind === 'drum-mag');
  // Ammo + fast-mag dress: tint the visible mag window and baseplate so the
  // loadout reads on the model. Reset to stock mats first (rigs are rebuilt
  // per switch, re-toggled per equip).
  if (glowMat) {
    const kit = rig.kit;
    const tintRgb = AMMO_TINT[map.ammo] || null;
    const tintMat = tintRgb ? kit.glowFor(tintRgb) : null;
    const fastMat = map.magazine === 'fast-mag' ? kit.glowFor([0.9, 0.95, 1.0]) : null;
    if (nodes.magWindow) nodes.magWindow.material = tintMat || glowMat;
    if (nodes.magExtWindow) nodes.magExtWindow.material = tintMat || glowMat;
    if (nodes.magDrumWindow) nodes.magDrumWindow.material = tintMat || glowMat;
    if (nodes.magBase) nodes.magBase.material = tintMat || fastMat || kit.rubber;
    if (nodes.magExtBase) nodes.magExtBase.material = tintMat || fastMat || kit.rubber;
  }
  if (tip) tip.long = map.muzzle === 'extended-barrel';
  return rig;
}

export function disposeRig(rig) {
  if (!rig) return;
  try { rig.root?.dispose(); } catch { /* already gone */ }
  try { rig.att?.root?.dispose(); } catch { /* already gone */ }
}
