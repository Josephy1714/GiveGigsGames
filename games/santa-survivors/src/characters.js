import {
  MeshBuilder,
  StandardMaterial,
  Color3,
  Vector3,
  TransformNode,
} from '../vendor/babylon.js';

function mat(scene, name, diffuse, emissive = null, alpha = 1) {
  const m = new StandardMaterial(name, scene);
  m.diffuseColor = Color3.FromHexString(diffuse);
  m.specularColor = new Color3(0.28, 0.28, 0.32);
  m.specularPower = 56;
  if (emissive) m.emissiveColor = Color3.FromHexString(emissive).scale(0.48);
  else m.emissiveColor = Color3.FromHexString(diffuse).scale(0.06);
  m.alpha = alpha;
  return m;
}

function part(builder, parent, name) {
  const mesh = builder;
  mesh.parent = parent;
  mesh.name = name;
  mesh.isPickable = false;
  return mesh;
}

function oval(scene, parent, name, material, x, y, z, width, height, depth) {
  const mesh = part(MeshBuilder.CreateSphere(name, {
    diameterX: width, diameterY: height, diameterZ: depth, segments: 8,
  }, scene), parent, name);
  mesh.position.set(x, y, z);
  mesh.material = material;
  return mesh;
}

function detailBox(scene, parent, name, material, x, y, z, width, height, depth) {
  const mesh = part(MeshBuilder.CreateBox(name, { width, height, depth }, scene), parent, name);
  mesh.position.set(x, y, z);
  mesh.material = material;
  return mesh;
}

function band(scene, parent, name, material, x, y, z, diameter, thickness) {
  const mesh = part(MeshBuilder.CreateTorus(name, { diameter, thickness, tessellation: 14 }, scene), parent, name);
  mesh.position.set(x, y, z);
  mesh.material = material;
  return mesh;
}

function snowflake(scene, parent, material, x, y, z, size) {
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    const dx = Math.sin(angle);
    const dy = Math.cos(angle);
    detailBox(scene, parent, 'snowflake ray', material, x + dx * size / 4, y + dy * size / 4, z,
      size * 0.075, size / 2, size * 0.055).rotation.z = -angle;
    for (const side of [-1, 1]) {
      const fork = detailBox(scene, parent, 'snowflake fork', material,
        x + (dx * 0.36 + dy * side * 0.082) * size,
        y + (dy * 0.36 - dx * side * 0.082) * size, z,
        size * 0.058, size * 0.2, size * 0.055);
      fork.rotation.z = -angle + side * 0.78;
    }
  }
}

function attach(child, parent) {
  child.position.subtractInPlace(parent.position);
  child.parent = parent;
}

function limbPair(scene, parent, mats, opts) {
  const { y, z, length, thick, swing = 0, matKey = 'skin' } = opts;
  const L = part(
    MeshBuilder.CreateCylinder(`${parent.name}_L`, { height: length, diameter: thick, tessellation: 8 }, scene),
    parent,
    'L',
  );
  L.material = mats[matKey];
  L.position = new Vector3(-opts.x, y, z);
  L.rotation.x = swing;
  const R = part(
    MeshBuilder.CreateCylinder(`${parent.name}_R`, { height: length, diameter: thick, tessellation: 8 }, scene),
    parent,
    'R',
  );
  R.material = mats[matKey];
  R.position = new Vector3(opts.x, y, z);
  R.rotation.x = -swing;
  return { L, R };
}

/** Build a stylized animated Christmas character. Returns { root, animate, dispose }. */
export function createCharacterMesh(scene, classDef) {
  const root = new TransformNode(`char_${classDef.id}`, scene);
  const scale = classDef.stats.size || 1;
  root.scaling = new Vector3(scale, scale, scale);

  const mats = {
    skin: mat(scene, `${classDef.id}_skin`, '#f2c8a8'),
    cloth: mat(scene, `${classDef.id}_cloth`, classDef.color),
    accent: mat(scene, `${classDef.id}_accent`, classDef.accent),
    dark: mat(scene, `${classDef.id}_dark`, '#2a211c'),
    white: mat(scene, `${classDef.id}_white`, '#f7f4ef'),
    hair: mat(scene, `${classDef.id}_hair`, '#f5d76e'),
    boot: mat(scene, `${classDef.id}_boot`, '#1a1a1a'),
    candy: mat(scene, `${classDef.id}_candy`, '#e63946'),
    cookie: mat(scene, `${classDef.id}_cookie`, '#c47a3a'),
    gold: mat(scene, `${classDef.id}_gold`, '#e6b74e'),
    blush: mat(scene, `${classDef.id}_blush`, '#df866f'),
    frost: mat(scene, `${classDef.id}_frost`, '#e8f4ff', '#9fd3ff'),
  };

  const limbs = { arms: null, legs: null, extras: [] };
  const id = classDef.id;

  if (id === 'santa') buildSanta(scene, root, mats, limbs);
  else if (id === 'elf') buildElf(scene, root, mats, limbs);
  else if (id === 'reindeer') buildReindeer(scene, root, mats, limbs);
  else if (id === 'snowman') buildSnowman(scene, root, mats, limbs);
  else if (id === 'gingerbread') buildGingerbread(scene, root, mats, limbs);
  else if (id === 'candycane') buildCandyCane(scene, root, mats, limbs);
  else if (id === 'nutcracker') buildNutcracker(scene, root, mats, limbs);
  else buildCarol(scene, root, mats, limbs);

  if (id !== 'reindeer' && id !== 'snowman') {
    finishOutfit(scene, mats, limbs, id);
  }

  const shadow = MeshBuilder.CreateCylinder('shadow', { diameter: 1.1, height: 0.04, tessellation: 20 }, scene);
  shadow.parent = root;
  shadow.isPickable = false;
  shadow.position.y = 0.02;
  const sm = mat(scene, `${id}_shadow`, '#000000');
  sm.alpha = 0.28;
  shadow.material = sm;

  let phase = Math.random() * Math.PI * 2;
  let bob = 0;
  let squash = 1;
  let landKick = 0;
  let wasAir = false;
  const baseScale = root.scaling.x;

  function animate(dt, state) {
    const pace = state.moving ? 13.5 : 3.4;
    phase += dt * pace * (state.sliding ? 1.7 : 1) * (state.dashing ? 1.8 : 1);
    bob = Math.sin(phase) * (state.moving ? 0.08 : 0.025);
    const swing = state.moving ? Math.sin(phase) * (state.sliding ? 0.3 : 0.85) : Math.sin(phase) * 0.1;
    const armSwing = state.moving ? Math.sin(phase + Math.PI) * 1.05 : Math.sin(phase) * 0.14;

    if (limbs.legs) {
      limbs.legs.L.rotation.x = swing;
      limbs.legs.R.rotation.x = -swing;
      limbs.legs.L.rotation.z = state.moving ? Math.sin(phase) * 0.08 : 0;
      limbs.legs.R.rotation.z = state.moving ? -Math.sin(phase) * 0.08 : 0;
    }
    if (limbs.arms && !limbs.quadruped) {
      limbs.arms.L.rotation.x = armSwing * 0.95;
      limbs.arms.R.rotation.x = -armSwing * 0.95;
      limbs.arms.L.rotation.z = 0.15 + (state.moving ? 0.2 : 0);
      limbs.arms.R.rotation.z = -0.15 - (state.moving ? 0.2 : 0);
    }

    if (limbs.quadruped) {
      limbs.arms.L.rotation.x = -limbs.legs.L.rotation.x;
      limbs.arms.R.rotation.x = -limbs.legs.R.rotation.x;
    }

    for (const extra of limbs.extras) {
      if (extra.kind === 'bob') extra.node.position.y = extra.baseY + bob;
      if (extra.kind === 'spin') extra.node.rotation.y += dt * (extra.speed || (state.moving ? 8 : 1.5));
      if (extra.kind === 'sway') extra.node.rotation.z = Math.sin(phase * 0.7) * extra.amp;
      if (extra.kind === 'breath') {
        const s = 1 + Math.sin(phase * 0.55) * 0.04;
        extra.node.scaling.set(s, s, s);
      }
      if (extra.kind === 'flap') {
        extra.node.rotation.x = Math.sin(phase * 1.5) * extra.amp;
      }
      if (extra.kind === 'skirt') {
        extra.node.rotation.x = Math.sin(phase) * 0.12 + (state.moving ? 0.18 : 0.04);
        extra.node.scaling.x = 1 + Math.abs(Math.sin(phase)) * 0.07;
        extra.node.scaling.z = 1 + Math.abs(Math.cos(phase)) * 0.05;
      }
      if (extra.kind === 'hair') {
        extra.node.rotation.x = Math.sin(phase * 0.95) * 0.18 + (state.moving ? 0.22 : 0.05);
        extra.node.rotation.z = Math.sin(phase * 0.6) * 0.08;
      }
    }

    // Landing squash
    if (wasAir && !state.airborne) {
      landKick = 0.22;
      squash = 0.72;
    }
    wasAir = state.airborne;
    landKick = Math.max(0, landKick - dt);
    if (state.airborne) squash += (1.12 - squash) * Math.min(1, dt * 8);
    else squash += ((landKick > 0 ? 0.78 : 1) - squash) * Math.min(1, dt * 14);

    const lean = state.sliding ? 0.62 : (state.moving ? Math.min(0.22, (state.speed || 0) * 0.012) : 0);
    root.rotation.x += (lean - root.rotation.x) * Math.min(1, dt * 10);
    if (state.airborne) {
      if (limbs.legs) {
        limbs.legs.L.rotation.x = -0.65;
        limbs.legs.R.rotation.x = 0.45;
      }
      if (limbs.arms) {
        limbs.arms.L.rotation.x = -1.05;
        limbs.arms.R.rotation.x = 0.85;
      }
      root.rotation.x = Math.min(root.rotation.x, -0.08);
    }

    const sx = baseScale * (2 - squash);
    const sy = baseScale * squash;
    root.scaling.set(sx, sy, sx);
  }

  function dispose() {
    root.dispose(false, true);
  }

  return { root, animate, dispose, mats };
}

function humanoidBase(scene, root, mats, limbs, opts = {}) {
  const torsoH = opts.torsoH || 0.7;
  const torso = part(MeshBuilder.CreateBox('torso', { width: 0.55, height: torsoH, depth: 0.32 }, scene), root, 'torso');
  torso.position.y = 1.05;
  torso.material = mats.cloth;

  const head = part(MeshBuilder.CreateSphere('head', { diameter: 0.42, segments: 12 }, scene), root, 'head');
  head.position.y = 1.05 + torsoH / 2 + 0.28;
  head.material = mats.skin;
  limbs.extras.push({ kind: 'bob', node: head, baseY: head.position.y });
  limbs.extras.push({ kind: 'breath', node: torso });

  const eyeMat = mat(scene, `${root.name}_eye`, '#1a1410', '#2a2018');
  const shineMat = mat(scene, `${root.name}_shine`, '#ffffff', '#ffffff');
  for (const side of [-1, 1]) {
    const eye = part(MeshBuilder.CreateSphere('eye', { diameter: 0.09, segments: 6 }, scene), root, 'eye');
    eye.position.set(side * 0.1, head.position.y + 0.02, 0.17);
    eye.material = eyeMat;
    const shine = part(MeshBuilder.CreateSphere('shine', { diameter: 0.035, segments: 5 }, scene), root, 'shine');
    shine.position.set(side * 0.1 + 0.015, head.position.y + 0.04, 0.2);
    shine.material = shineMat;
    attach(eye, head);
    attach(shine, head);
    oval(scene, head, 'brow', mats.dark, side * 0.10, 0.086, 0.166, 0.091, 0.025, 0.033)
      .rotation.z = side * -0.16;
    oval(scene, head, 'cheek', mats.blush, side * 0.134, -0.047, 0.148, 0.078, 0.052, 0.041);
  }
  oval(scene, head, 'nose', mats.skin, 0, -0.02, 0.2, 0.085, 0.079, 0.093);

  limbs.arms = limbPair(scene, root, mats, {
    x: 0.38, y: 1.05, z: 0, length: 0.55, thick: 0.12, matKey: opts.armMat || 'skin',
  });
  limbs.legs = limbPair(scene, root, mats, {
    x: 0.16, y: 0.45, z: 0, length: 0.55, thick: 0.14, matKey: opts.legMat || 'dark',
  });

  return { torso, head };
}

function buildSanta(scene, root, mats, limbs) {
  const { torso, head } = humanoidBase(scene, root, mats, limbs, { armMat: 'cloth', legMat: 'dark' });
  const belly = part(MeshBuilder.CreateSphere('belly', { diameter: 0.55, segments: 10 }, scene), root, 'belly');
  belly.position.set(0, 0.95, 0.12);
  belly.scaling = new Vector3(1, 0.85, 0.9);
  belly.material = mats.cloth;

  const belt = band(scene, root, 'leather belt', mats.dark, 0, 0.84, 0.103, 0.551, 0.075);
  belt.scaling.set(1.06, 1.32, 0.94);
  detailBox(scene, root, 'brass buckle frame', mats.gold, 0, 0.84, 0.382, 0.154, 0.115, 0.055);
  detailBox(scene, root, 'buckle inset', mats.dark, 0, 0.84, 0.413, 0.103, 0.063, 0.019);
  detailBox(scene, root, 'buckle prong', mats.gold, -0.014, 0.84, 0.425, 0.082, 0.019, 0.014);
  detailBox(scene, root, 'coat hem fur', mats.white, 0, 0.715, 0.015, 0.557, 0.065, 0.348);

  const beard = part(MeshBuilder.CreateSphere('beard', { diameter: 0.36, segments: 8 }, scene), root, 'beard');
  beard.position.set(0, head.position.y - 0.12, 0.14);
  beard.scaling = new Vector3(0.9, 1.1, 0.7);
  beard.material = mats.white;

  const hat = part(MeshBuilder.CreateCylinder('hat', { diameterTop: 0.05, diameterBottom: 0.4, height: 0.45, tessellation: 10 }, scene), root, 'hat');
  hat.position.y = head.position.y + 0.28;
  hat.material = mats.cloth;
  const pom = part(MeshBuilder.CreateSphere('pom', { diameter: 0.14, segments: 8 }, scene), root, 'pom');
  pom.position.set(0.12, head.position.y + 0.48, 0);
  pom.material = mats.white;
  limbs.extras.push({ kind: 'sway', node: pom, amp: 0.25 });
  limbs.extras.push({ kind: 'sway', node: hat, amp: 0.08 });
  for (const piece of [beard, hat, pom]) attach(piece, head);
  band(scene, head, 'fur hat trim', mats.white, 0, 0.083, 0, 0.39, 0.078);
  for (const side of [-1, 1]) {
    oval(scene, head, 'moustache curl', mats.white, side * 0.063, -0.058, 0.223, 0.15, 0.062, 0.06)
      .rotation.z = side * 0.27;
    for (let i = 0; i < 3; i++) {
      oval(scene, head, 'beard lock', mats.white, side * (0.04 + i * 0.041), -0.19 + i * 0.025, 0.193, 0.1, 0.18, 0.075);
    }
  }
  // Readable from the chase camera.
  const velvet = mat(scene, 'sack_velvet', '#6d203b');
  const sack = oval(scene, root, 'gift sack', velvet, 0, 1.12, -0.29, 0.57, 0.67, 0.45);
  const patch = oval(scene, sack, 'embroidered sack patch', mats.dark, 0, -0.015, -0.199, 0.28, 0.29, 0.078);
  snowflake(scene, patch, mats.gold, 0, 0, -0.041, 0.22);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const stitch = detailBox(scene, sack, 'sack stitch', mats.accent,
      Math.sin(a) * 0.196, Math.cos(a) * 0.222, -0.168, 0.052, 0.015, 0.023);
    stitch.rotation.z = -a;
  }
  for (const side of [-1, 1]) {
    const tube = detailBox(scene, root, 'leather sack strap', mats.dark, side * 0.202, 1.24, 0.125, 0.068, 0.44, 0.16);
    tube.rotation.z = side * -0.16;
    detailBox(scene, tube, 'strap clasp', mats.gold, 0, -0.104, 0.091, 0.079, 0.054, 0.029);
  }
  band(scene, root, 'sack tie', mats.gold, 0, 1.39, -0.37, 0.19, 0.045);
  detailBox(scene, root, 'gift in sack', mats.gold, 0.07, 1.48, -0.37, 0.19, 0.18, 0.15).rotation.z = 0.2;
  detailBox(scene, root, 'gift ribbon', mats.candy, 0.07, 1.48, -0.45, 0.038, 0.18, 0.015).rotation.z = 0.2;
  for (let i = 0; i < 3; i++) {
    oval(scene, torso, 'coat button', mats.gold, 0, 0.26 - i * 0.078, 0.205, 0.061, 0.061, 0.043);
  }
}

function buildElf(scene, root, mats, limbs) {
  const { head } = humanoidBase(scene, root, mats, limbs, { torsoH: 0.55, armMat: 'cloth', legMat: 'cloth' });
  root.scaling.multiplyInPlace(new Vector3(0.85, 0.85, 0.85));

  const hat = part(MeshBuilder.CreateCylinder('ehat', { diameterTop: 0.02, diameterBottom: 0.32, height: 0.55, tessellation: 8 }, scene), root, 'hat');
  hat.position.set(0, head.position.y + 0.32, 0);
  hat.rotation.z = 0.35;
  hat.material = mats.cloth;
  const trim = part(MeshBuilder.CreateTorus('trim', { diameter: 0.3, thickness: 0.05, tessellation: 12 }, scene), root, 'trim');
  trim.position.y = head.position.y + 0.12;

  trim.material = mats.accent;

  for (const side of [-1, 1]) {
    const ear = part(MeshBuilder.CreateCylinder(`ear${side}`, { diameterTop: 0.02, diameterBottom: 0.1, height: 0.22, tessellation: 6 }, scene), root, 'ear');
    ear.position.set(side * 0.22, head.position.y + 0.02, 0);
    ear.rotation.z = -side * 0.9;
    ear.material = mats.skin;
    attach(ear, head);
    oval(scene, head, 'inner ear', mats.blush, side * 0.229, 0.022, 0.034, 0.042, 0.105, 0.025)
      .rotation.z = -side * 0.9;
  }
  attach(trim, head);
  attach(hat, head);
  oval(scene, hat, 'hat bell', mats.gold, -0.09, 0.25, 0, 0.105, 0.105, 0.105);
  limbs.extras.push({ kind: 'sway', node: hat, amp: 0.15 });
  const satchel = detailBox(scene, root, 'workshop satchel', mats.dark, 0, 1.06, -0.23, 0.38, 0.36, 0.19);
  const leather = mat(scene, 'workshop_leather', '#a35b34');
  const flap = detailBox(scene, satchel, 'satchel flap', leather, 0, 0.11, -0.105, 0.34, 0.14, 0.044);
  detailBox(scene, flap, 'satchel clasp', mats.gold, 0, -0.062, -0.027, 0.084, 0.08, 0.041);
  const quiver = detailBox(scene, root, 'archer quiver', leather, 0.231, 1.15, -0.25, 0.15, 0.53, 0.18);
  quiver.rotation.z = -0.24;
  band(scene, quiver, 'quiver rim', mats.gold, 0, 0.254, 0, 0.151, 0.038);
  for (const offset of [-0.049, 0, 0.049]) {
    const arrow = detailBox(scene, quiver, 'jingle arrow shaft', mats.gold, offset, 0.346, 0, 0.018, 0.253, 0.019);
    detailBox(scene, arrow, 'red arrow fletching', mats.candy, 0, 0.091, -0.024, 0.041, 0.104, 0.04).rotation.z = -0.21;
    detailBox(scene, arrow, 'white arrow fletching', mats.white, 0, 0.082, 0.021, 0.034, 0.085, 0.038).rotation.z = 0.2;
  }
  for (let i = -3; i <= 3; i++) {
    detailBox(scene, satchel, 'satchel topstitch', mats.gold, i * 0.044, -0.13, -0.102, 0.025, 0.015, 0.014);
  }
  for (const side of [-1, 1]) {
    const strap = detailBox(scene, root, 'satchel strap', mats.dark, side * 0.17, 1.15, 0.172, 0.053, 0.36, 0.022);
    strap.rotation.z = side * 0.15;
  }
}

function buildReindeer(scene, root, mats, limbs) {
  mats.skin.diffuseColor = Color3.FromHexString('#8b5a2b');
  const body = part(MeshBuilder.CreateSphere('body', { diameter: 0.85, segments: 12 }, scene), root, 'body');
  body.position.y = 0.85;
  body.scaling = new Vector3(1.1, 0.85, 1.35);
  body.material = mats.skin;

  const head = part(MeshBuilder.CreateSphere('rhead', { diameter: 0.48, segments: 10 }, scene), root, 'head');
  head.position.set(0, 1.25, 0.55);
  head.material = mats.skin;
  limbs.extras.push({ kind: 'bob', node: head, baseY: head.position.y });

  const snout = part(MeshBuilder.CreateSphere('snout', { diameter: 0.28, segments: 8 }, scene), root, 'snout');
  snout.position.set(0, 1.15, 0.78);
  snout.material = mats.accent;
  attach(snout, head);
  const nose = part(MeshBuilder.CreateSphere('nose', { diameter: 0.14, segments: 8 }, scene), root, 'nose');
  nose.position.set(0, 1.18, 0.95);
  nose.material = mat(scene, 'rnose', '#ff2a2a', '#ff4444');
  attach(nose, head);
  oval(scene, body, 'cream chest', mats.accent, 0, -0.025, 0.36, 0.48, 0.55, 0.4);
  const tail = oval(scene, body, 'tail', mats.accent, 0, 0.15, -0.46, 0.22, 0.22, 0.23);
  oval(scene, tail, 'white tail underside', mats.white, 0, -0.05, -0.056, 0.16, 0.13, 0.18);
  limbs.extras.push({ kind: 'sway', node: tail, amp: 0.22 });
  const blanket = oval(scene, body, 'sleigh blanket trim', mats.gold, 0, 0.285, -0.075, 0.83, 0.317, 0.5);
  oval(scene, blanket, 'red sleigh blanket', mats.candy, 0, 0.028, 0, 0.78, 0.282, 0.458);
  for (const side of [-1, 1]) {
    const strap = detailBox(scene, body, 'rear harness strap', mats.candy, side * 0.357, 0.06, -0.116, 0.085, 0.4, 0.12);
    strap.rotation.z = -side * 0.31;
    detailBox(scene, strap, 'harness buckle', mats.gold, side * 0.049, 0.025, 0, 0.046, 0.107, 0.105);
    for (let i = 0; i < 3; i++) {
      oval(scene, body, 'dappled winter coat', mats.accent, side * (0.411 - i * 0.017), 0.025 + i * 0.068, -0.236 - i * 0.024,
        0.034, 0.045, 0.063);
    }
    const tine = detailBox(scene, head, 'rear antler tine', mats.dark, side * 0.24, 0.504, -0.103, 0.043, 0.23, 0.047);
    tine.rotation.set(-0.48, 0, -side * 0.3);
  }
  const collar = band(scene, root, 'sleigh harness', mats.candy, 0, 1.0, 0.32, 0.58, 0.072);
  collar.rotation.x = 0.58;
  oval(scene, root, 'sleigh bell', mats.gold, 0, 0.83, 0.58, 0.16, 0.16, 0.14);

  for (const side of [-1, 1]) {
    const ant = part(MeshBuilder.CreateCylinder(`ant${side}`, { height: 0.55, diameter: 0.07, tessellation: 6 }, scene), root, 'ant');
    ant.position.set(side * 0.14, 1.55, 0.5);
    ant.rotation.z = -side * 0.35;
    ant.material = mats.dark;
    const branch = part(MeshBuilder.CreateCylinder(`br${side}`, { height: 0.28, diameter: 0.05, tessellation: 5 }, scene), root, 'br');
    branch.position.set(side * 0.28, 1.7, 0.5);
    branch.rotation.z = -side * 1.1;
    branch.material = mats.dark;
    attach(ant, head);
    attach(branch, head);
    oval(scene, head, 'ear', mats.accent, side * 0.215, 0.1, -0.05, 0.27, 0.105, 0.105)
      .rotation.z = side * 0.32;
    oval(scene, head, 'eye', mats.dark, side * 0.155, 0.035, 0.16, 0.086, 0.095, 0.068);
    oval(scene, head, 'eye glint', mats.white, side * 0.16, 0.058, 0.192, 0.028, 0.027, 0.018);
  }

  limbs.legs = limbPair(scene, root, mats, { x: 0.22, y: 0.4, z: 0.2, length: 0.55, thick: 0.12, matKey: 'dark' });
  const backLegs = limbPair(scene, root, mats, { x: 0.22, y: 0.4, z: -0.25, length: 0.55, thick: 0.12, matKey: 'dark' });
  limbs.arms = backLegs;
  limbs.quadruped = true;
  for (const leg of [limbs.legs.L, limbs.legs.R, backLegs.L, backLegs.R]) {
    detailBox(scene, leg, 'split hoof', mats.boot, 0, -0.33, 0.025, 0.14, 0.14, 0.18);
    detailBox(scene, leg, 'hoof seam', mats.accent, 0, -0.33, 0.116, 0.013, 0.095, 0.012);
  }
}

function buildSnowman(scene, root, mats, limbs) {
  const base = part(MeshBuilder.CreateSphere('base', { diameter: 1.0, segments: 12 }, scene), root, 'base');
  base.position.y = 0.5;
  base.material = mats.frost;
  const mid = part(MeshBuilder.CreateSphere('mid', { diameter: 0.75, segments: 12 }, scene), root, 'mid');
  mid.position.y = 1.15;
  mid.material = mats.frost;
  const head = part(MeshBuilder.CreateSphere('shead', { diameter: 0.55, segments: 10 }, scene), root, 'head');
  head.position.y = 1.7;
  head.material = mats.frost;
  limbs.extras.push({ kind: 'breath', node: mid });
  limbs.extras.push({ kind: 'bob', node: head, baseY: head.position.y });

  const carrot = part(MeshBuilder.CreateCylinder('carrot', { diameterTop: 0.02, diameterBottom: 0.1, height: 0.28, tessellation: 6 }, scene), root, 'carrot');
  carrot.position.set(0, 1.7, 0.32);
  carrot.rotation.x = Math.PI / 2;
  carrot.material = mat(scene, 'carrot', '#ff7a18');

  const hat = part(MeshBuilder.CreateCylinder('top', { diameter: 0.42, height: 0.28, tessellation: 10 }, scene), root, 'hat');
  hat.position.y = 2.05;
  hat.material = mats.dark;
  const brim = part(MeshBuilder.CreateCylinder('brim', { diameter: 0.62, height: 0.05, tessellation: 12 }, scene), root, 'brim');
  brim.position.y = 1.92;
  brim.material = mats.dark;

  limbs.arms = limbPair(scene, root, mats, { x: 0.45, y: 1.2, z: 0, length: 0.55, thick: 0.08, matKey: 'dark' });
  limbs.legs = null;
  for (const piece of [carrot, hat, brim]) attach(piece, head);
  band(scene, hat, 'hat ribbon', mats.candy, 0, -0.092, 0, 0.41, 0.064);
  band(scene, root, 'knitted scarf', mats.accent, 0, 1.46, 0, 0.55, 0.13);
  const scarf = detailBox(scene, root, 'scarf tail', mats.accent, -0.15, 1.29, -0.29, 0.17, 0.39, 0.08);
  limbs.extras.push({ kind: 'flap', node: scarf, amp: 0.27 });
  snowflake(scene, scarf, mats.white, 0, 0.009, -0.046, 0.132);
  for (const y of [-0.151, -0.113, 0.123, 0.159]) {
    detailBox(scene, scarf, 'woven scarf stripe', mats.frost, 0, y, -0.045, 0.168, 0.016, 0.012);
  }
  for (const side of [-1, 1]) {
    oval(scene, hat, 'holly leaf', mats.accent, side * 0.057, -0.073, -0.197, 0.122, 0.057, 0.046)
      .rotation.z = side * 0.42;
  }
  for (let i = -1; i <= 1; i++) {
    oval(scene, hat, 'holly berry', mats.candy, i * 0.032, -0.056 + Math.abs(i) * 0.02, -0.226, 0.048, 0.048, 0.043);
  }
  const ice = mat(scene, 'snowman_ice', '#a7d6f0');
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.118;
    oval(scene, base, 'packed ice facets', ice, x, -0.185 + Math.abs(i) * 0.061, -0.45 + Math.abs(i) * 0.039,
      0.08, 0.053, 0.052);
  }
  for (let i = 0; i < 4; i++) {
    detailBox(scene, scarf, 'scarf fringe', mats.white, -0.064 + i * 0.043, -0.21, 0, 0.022, 0.055, 0.032);
  }
  for (const side of [-1, 1]) {
    oval(scene, head, 'coal eye', mats.dark, side * 0.105, 0.064, 0.245, 0.08, 0.093, 0.07);
    const arm = side < 0 ? limbs.arms.L : limbs.arms.R;
    detailBox(scene, arm, 'twig fork', mats.dark, side * 0.053, -0.22, 0, 0.055, 0.24, 0.056)
      .rotation.z = side * 0.58;
  }
  for (let i = -2; i <= 2; i++) {
    oval(scene, head, 'charcoal smile', mats.dark, i * 0.049, -0.12 + i * i * 0.012, 0.245, 0.041, 0.04, 0.038);
  }
  for (let i = 0; i < 3; i++) {
    oval(scene, mid, 'coal button', mats.dark, 0, 0.09 - i * 0.125, 0.357, 0.095, 0.095, 0.07);
  }
}

function buildGingerbread(scene, root, mats, limbs) {
  const body = part(MeshBuilder.CreateBox('gbody', { width: 0.7, height: 0.85, depth: 0.28 }, scene), root, 'body');
  body.position.y = 1.0;
  body.material = mats.cookie;
  const head = part(MeshBuilder.CreateSphere('ghead', { diameter: 0.48, segments: 10 }, scene), root, 'head');
  head.position.y = 1.65;
  head.material = mats.cookie;
  limbs.extras.push({ kind: 'bob', node: head, baseY: head.position.y });

  for (const side of [-1, 1]) {
    oval(scene, head, 'icing eye', mats.white, side * 0.082, 0.043, 0.222, 0.068, 0.084, 0.038);
    oval(scene, head, 'chocolate pupil', mats.dark, side * 0.082, 0.043, 0.245, 0.032, 0.044, 0.024);
    oval(scene, head, 'gumdrop cheek', mats.candy, side * 0.142, -0.055, 0.184, 0.07, 0.055, 0.037);
    oval(scene, body, 'bow tie wing', mats.candy, side * 0.065, 0.325, 0.156, 0.14, 0.085, 0.068)
      .rotation.z = side * 0.35;
  }
  for (let i = -3; i <= 3; i++) {
    oval(scene, head, 'piped icing smile', mats.white, i * 0.026, -0.106 + i * i * 0.005, 0.221, 0.04, 0.035, 0.037);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    oval(scene, head, 'baked edge', mats.dark, Math.cos(a) * 0.19, Math.sin(a) * 0.19, -0.132, 0.032, 0.032, 0.023);
  }
  const crust = mat(scene, 'gingerbread_crust', '#8b4b28');
  const sugar = mat(scene, 'golden_sugar', '#ecc482');
  const wafer = oval(scene, body, 'iced cookie medallion', crust, 0, 0.064, -0.153, 0.438, 0.438, 0.081);
  const rim = band(scene, wafer, 'piped medallion border', mats.white, 0, 0, -0.027, 0.361, 0.025);
  rim.rotation.x = Math.PI / 2;
  snowflake(scene, wafer, mats.white, 0, 0, -0.047, 0.27);
  for (let i = 0; i < 12; i++) {
    const y = -0.32 + Math.floor(i / 2) * 0.12;
    const x = (i % 2 === 0 ? -1 : 1) * (0.242 + Math.abs(Math.sin(i * 2)) * 0.047);
    oval(scene, body, 'baked sugar speckle', i % 3 === 0 ? crust : sugar, x, y, -0.146, 0.033, 0.025, 0.027);
  }

  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const x = side * (0.245 + Math.cos(i * Math.PI / 2) * 0.024);
      oval(scene, body, 'piped coat border', mats.white, x, -0.263 + i * 0.073, 0.146, 0.049, 0.051, 0.029);
    }
  }
  oval(scene, body, 'bow tie icing knot', mats.white, 0, 0.325, 0.197, 0.069, 0.072, 0.044);

  const buttonMat = mat(scene, 'gbtn', '#e63946');
  for (let i = 0; i < 3; i++) {
    const b = part(MeshBuilder.CreateSphere(`btn${i}`, { diameter: 0.1, segments: 6 }, scene), root, 'btn');
    b.position.set(0, 1.2 - i * 0.18, 0.16);
    b.material = buttonMat;
  }

  limbs.arms = limbPair(scene, root, mats, { x: 0.45, y: 1.1, z: 0, length: 0.5, thick: 0.16, matKey: 'cookie' });
  limbs.legs = limbPair(scene, root, mats, { x: 0.18, y: 0.4, z: 0, length: 0.5, thick: 0.18, matKey: 'cookie' });
}

function buildCandyCane(scene, root, mats, limbs) {
  // Stickman body of striped segments
  const spine = part(MeshBuilder.CreateCylinder('candy spine', { height: 1.33, diameter: 0.18, tessellation: 12 }, scene), root, 'candy spine');
  spine.position.y = 0.98;
  spine.material = mats.white;
  for (let i = 0; i < 7; i++) {
    band(scene, spine, 'diagonal peppermint stripe', mats.candy, 0, -0.54 + i * 0.18, 0, 0.172, 0.046).rotation.z = 0.4;
  }
  const head = part(MeshBuilder.CreateSphere('chead', { diameter: 0.36, segments: 10 }, scene), root, 'head');
  head.position.y = 1.75;
  head.material = mats.candy;
  limbs.extras.push({ kind: 'bob', node: head, baseY: head.position.y });

  // Hook cane accessory
  const cane = new TransformNode('caneRoot', scene);
  cane.parent = root;
  cane.position.set(0.45, 1.2, 0);
  const shaft = part(MeshBuilder.CreateCylinder('shaft', { height: 0.9, diameter: 0.08, tessellation: 8 }, scene), cane, 'shaft');
  shaft.material = mats.white;
  for (let i = 0; i < 12; i++) {
    const angle = Math.PI * i / 11;
    oval(scene, cane, 'crook candy', i % 4 < 2 ? mats.white : mats.candy,
      0.137 - Math.cos(angle) * 0.137, 0.435 + Math.sin(angle) * 0.137, 0, 0.084, 0.084, 0.084);
  }
  for (let i = 0; i < 6; i++) {
    band(scene, cane, 'shaft stripe', mats.candy, 0, -0.38 + i * 0.14, 0, 0.075, 0.025).rotation.z = 0.35;
  }
  for (const side of [-1, 1]) {
    oval(scene, head, 'peppermint eye', mats.white, side * 0.068, 0.037, 0.159, 0.055, 0.077, 0.05);
    oval(scene, head, 'peppermint pupil', mats.dark, side * 0.068, 0.037, 0.183, 0.025, 0.039, 0.026);
  }
  band(scene, head, 'peppermint crown stripe', mats.white, 0, 0.092, 0, 0.298, 0.048).rotation.z = 0.28;
  oval(scene, head, 'candy smile', mats.white, 0, -0.06, 0.166, 0.102, 0.033, 0.03);
  limbs.extras.push({ kind: 'spin', node: cane, speed: 0 }); // spun during attacks via combat
  limbs.arms = limbPair(scene, root, mats, { x: 0.28, y: 1.2, z: 0, length: 0.5, thick: 0.09, matKey: 'candy' });
  limbs.legs = limbPair(scene, root, mats, { x: 0.12, y: 0.35, z: 0, length: 0.45, thick: 0.1, matKey: 'white' });
  attach(cane, limbs.arms.R);
  cane.position.set(0.04, -0.24, 0.09);
  root._cane = cane;
  const mint = oval(scene, spine, 'wrapped peppermint back badge', mats.white, 0, 0.19, -0.109, 0.4, 0.4, 0.128);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const stripe = oval(scene, mint, 'peppermint swirl', mats.candy, Math.sin(a) * 0.103, Math.cos(a) * 0.103, -0.05, 0.071, 0.172, 0.04);
    stripe.rotation.z = -a + 0.48;
  }
  for (const side of [-1, 1]) {
    const wrapper = detailBox(scene, mint, 'folded candy wrapper', mats.candy, side * 0.191, 0.015, 0, 0.17, 0.115, 0.072);
    wrapper.rotation.z = side * 0.29;
    for (const y of [-0.034, 0.027]) {
      detailBox(scene, wrapper, 'wrapper fold', mats.white, side * 0.019, y, -0.04, 0.095, 0.015, 0.015)
        .rotation.z = -side * y * 9;
    }
  }
  mats.candy.specularColor = new Color3(0.68, 0.48, 0.48);
  mats.candy.specularPower = 72;
}

function buildCarol(scene, root, mats, limbs) {
  // Carol Claus — blonde, festive short skirt + Christmas leggings
  mats.skin.diffuseColor = Color3.FromHexString('#f3c9b0');
  mats.hair.diffuseColor = Color3.FromHexString('#f2d15a');
  mats.skirt = mat(scene, 'carol_skirt', '#c41e3a', '#e63946');
  mats.leggings = mat(scene, 'carol_leg', '#1f6b3a', '#2a8f4e');
  mats.top = mat(scene, 'carol_top', '#c41e3a', '#e63946');
  mats.trim = mat(scene, 'carol_trim', '#f7f4ef', '#ffffff');

  // Torso / cropped festive top with a bit of shape
  const torso = part(MeshBuilder.CreateSphere('ctorso', { diameter: 0.52, segments: 12 }, scene), root, 'torso');
  torso.position.y = 1.28;
  torso.scaling = new Vector3(0.95, 0.85, 0.7);
  torso.material = mats.top;
  const trim = part(MeshBuilder.CreateBox('ctrim', { width: 0.48, height: 0.06, depth: 0.3 }, scene), root, 'trim');
  trim.position.y = 1.05;
  trim.material = mats.trim;

  // Hourglass mid / exposed midriff band
  const waist = part(MeshBuilder.CreateCylinder('waist', { diameterTop: 0.26, diameterBottom: 0.34, height: 0.2, tessellation: 12 }, scene), root, 'waist');
  waist.position.y = 0.98;
  waist.material = mats.skin;

  // Short flared skirt
  const skirt = part(MeshBuilder.CreateCylinder('skirt', { diameterTop: 0.4, diameterBottom: 0.85, height: 0.36, tessellation: 16 }, scene), root, 'skirt');
  skirt.position.y = 0.78;
  skirt.material = mats.skirt;
  limbs.extras.push({ kind: 'skirt', node: skirt });
  const skirtTrim = part(MeshBuilder.CreateTorus('skirtTrim', { diameter: 0.82, thickness: 0.06, tessellation: 18 }, scene), root, 'skirtTrim');
  skirtTrim.position.y = 0.62;
  attach(skirtTrim, skirt);
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    const pleat = detailBox(scene, skirt, 'skirt pleat', mats.cloth, Math.sin(a) * 0.316, -0.055, Math.cos(a) * 0.316, 0.026, 0.2, 0.042);
    pleat.rotation.set(-0.49, a, 0);
  }
  skirtTrim.material = mats.trim;

  // Head + blonde hair
  const head = part(MeshBuilder.CreateSphere('carolHead', { diameter: 0.4, segments: 12 }, scene), root, 'head');
  head.position.y = 1.62;
  head.material = mats.skin;
  limbs.extras.push({ kind: 'bob', node: head, baseY: head.position.y });

  const eyeMat = mat(scene, 'carol_eye', '#3a2818', '#2a1810');
  const shineMat = mat(scene, 'carol_shine', '#ffffff', '#ffffff');
  const lipMat = mat(scene, 'carol_lip', '#e63946', '#ff5566');
  for (const side of [-1, 1]) {
    const eye = part(MeshBuilder.CreateSphere('ceye', { diameter: 0.085, segments: 6 }, scene), root, 'eye');
    eye.position.set(side * 0.09, 1.64, 0.17);
    eye.material = eyeMat;
    const shine = part(MeshBuilder.CreateSphere('cshine', { diameter: 0.03, segments: 5 }, scene), root, 'shine');
    shine.position.set(side * 0.09 + 0.015, 1.66, 0.2);
    shine.material = shineMat;
    attach(eye, head);
    attach(shine, head);
    oval(scene, head, 'brow', mats.dark, side * 0.10, 0.086, 0.166, 0.091, 0.025, 0.033)
      .rotation.z = side * -0.16;
    oval(scene, head, 'cheek', mats.blush, side * 0.134, -0.047, 0.148, 0.078, 0.052, 0.041);
  }
  oval(scene, head, 'nose', mats.skin, 0, -0.02, 0.2, 0.085, 0.079, 0.093);
  const lips = part(MeshBuilder.CreateSphere('lips', { diameter: 0.1, segments: 6 }, scene), root, 'lips');
  lips.position.set(0, 1.52, 0.17);
  lips.scaling = new Vector3(1.2, 0.35, 0.6);
  lips.material = lipMat;
  attach(lips, head);

  const hairBack = part(MeshBuilder.CreateSphere('hairBack', { diameter: 0.46, segments: 10 }, scene), root, 'hairBack');
  hairBack.position.set(0, 1.68, -0.06);
  hairBack.scaling = new Vector3(1.05, 1.15, 0.95);
  hairBack.material = mats.hair;

  const hairL = part(MeshBuilder.CreateCapsule('hairL', { height: 0.7, radius: 0.09 }, scene), root, 'hairL');
  hairL.position.set(-0.18, 1.35, 0.02);
  hairL.material = mats.hair;
  const hairR = part(MeshBuilder.CreateCapsule('hairR', { height: 0.7, radius: 0.09 }, scene), root, 'hairR');
  hairR.position.set(0.18, 1.35, 0.02);
  hairR.material = mats.hair;
  limbs.extras.push({ kind: 'hair', node: hairL });
  limbs.extras.push({ kind: 'hair', node: hairR });

  // Bang
  const bang = part(MeshBuilder.CreateBox('bang', { width: 0.36, height: 0.1, depth: 0.12 }, scene), root, 'bang');
  bang.position.set(0, 1.78, 0.14);
  bang.material = mats.hair;

  // Santa-lite hat
  const hat = part(MeshBuilder.CreateCylinder('chat', { diameterTop: 0.04, diameterBottom: 0.34, height: 0.38, tessellation: 10 }, scene), root, 'hat');
  hat.position.set(0.05, 1.92, -0.02);
  hat.rotation.z = 0.4;
  hat.material = mats.top;
  const pom = part(MeshBuilder.CreateSphere('cpom', { diameter: 0.12, segments: 8 }, scene), root, 'pom');
  pom.position.set(0.22, 2.08, 0);
  pom.material = mats.trim;
  limbs.extras.push({ kind: 'sway', node: hat, amp: 0.12 });

  // Arms
  limbs.arms = limbPair(scene, root, mats, { x: 0.34, y: 1.2, z: 0, length: 0.52, thick: 0.11, matKey: 'skin' });

  // Form-fitting Christmas leggings + boots
  limbs.legs = limbPair(scene, root, mats, { x: 0.13, y: 0.4, z: 0, length: 0.58, thick: 0.12, matKey: 'leggings' });
  root.scaling.multiplyInPlace(new Vector3(1.08, 1.08, 1.08));

  // Earrings
  for (const side of [-1, 1]) {
    const e = part(MeshBuilder.CreateSphere(`ear${side}`, { diameter: 0.06, segments: 6 }, scene), root, 'ear');
    e.position.set(side * 0.2, 1.58, 0.05);
    e.material = mats.accent;
    attach(e, head);
  }
  for (const piece of [hairBack, hairL, hairR, bang, hat, pom]) attach(piece, head);
  band(scene, head, 'hat fur band', mats.trim, 0.027, 0.152, -0.02, 0.35, 0.065).rotation.z = 0.2;
  for (let i = -2; i <= 2; i++) {
    oval(scene, hairBack, 'layered blonde curl', mats.hair, i * 0.074, -0.15, -0.155, 0.104, 0.45, 0.11)
      .rotation.z = -i * 0.1;
  }
  oval(scene, torso, 'gold carol brooch', mats.gold, 0, 0.13, 0.159, 0.1, 0.12, 0.07);
  band(scene, root, 'skirt waistband', mats.gold, 0, 0.952, 0, 0.38, 0.032);
  const songbook = detailBox(scene, root, 'carol songbook cover', mats.dark, 0, 1.18, -0.188, 0.28, 0.33, 0.13);
  songbook.rotation.z = -0.17;
  detailBox(scene, songbook, 'gilded songbook pages', mats.gold, 0.017, 0.008, 0, 0.258, 0.285, 0.101);
  detailBox(scene, songbook, 'red songbook back', mats.top, 0, 0, -0.072, 0.271, 0.322, 0.036);
  snowflake(scene, songbook, mats.trim, 0, 0, -0.094, 0.2);
  for (const x of [-0.109, 0.109]) {
    oval(scene, songbook, 'songbook brass corner', mats.gold, x, -0.136, -0.095, 0.049, 0.049, 0.019);
  }
  for (let i = 0; i < 10; i++) {
    const a = (i + 0.5) * Math.PI / 5;
    oval(scene, skirt, 'gold hem stitch', mats.gold, Math.sin(a) * 0.37, -0.11, Math.cos(a) * 0.37, 0.051, 0.044, 0.052);
  }

  limbs.extras.push({ kind: 'breath', node: torso });
}

function finishOutfit(scene, mats, limbs, id) {
  const frosted = id === 'gingerbread' || id === 'candycane';
  const wrap = id === 'santa' || frosted ? mats.white : mats.accent;
  const legEnd = { santa: -0.34, elf: -0.34, gingerbread: -0.32, candycane: -0.28, carol: -0.33, nutcracker: -0.34 }[id];
  for (const side of ['L', 'R']) {
    const arm = limbs.arms[side];
    const leg = limbs.legs[side];
    band(scene, arm, frosted ? 'sugar wrist piping' : 'sleeve cuff', wrap, 0, -0.208, 0, frosted ? 0.162 : 0.125, 0.045);
    oval(scene, arm, 'hand', frosted ? mats[id === 'gingerbread' ? 'cookie' : 'candy'] : mats.dark,
      0, -0.267, 0, 0.129, 0.131, 0.115);
    const shoe = oval(scene, leg, 'toe', frosted ? mats[id === 'gingerbread' ? 'cookie' : 'candy'] : mats.boot,
      0, legEnd, 0.051, 0.18, 0.148, 0.29);
    shoe.rotation.x = id === 'elf' ? -0.25 : 0;
    band(scene, leg, frosted ? 'ankle icing' : 'boot trim', wrap, 0, legEnd + 0.088, 0, 0.156, 0.049);
    if (id === 'elf') oval(scene, shoe, 'shoe bell', mats.gold, 0, 0.048, 0.115, 0.078, 0.078, 0.078);
    if (id === 'carol' || id === 'candycane') {
      band(scene, leg, 'stocking stripe', wrap, 0, legEnd + 0.22, 0, 0.122, 0.034).rotation.z = 0.27;
    }
  }
}

function buildNutcracker(scene, root, mats, limbs) {
  const { head, torso } = humanoidBase(scene, root, mats, limbs, { armMat: 'cloth' });
  const navy = mat(scene, 'nutcracker_navy', '#142a4a');
  const steel = mat(scene, 'nutcracker_steel', '#c0d9e9');
  const shako = detailBox(scene, head, 'shako', navy, 0, 0.278, -0.015, 0.46, 0.33, 0.38);
  detailBox(scene, shako, 'shako visor', mats.dark, 0, -0.13, 0.13, 0.48, 0.057, 0.31);
  detailBox(scene, shako, 'gold shako band', mats.gold, 0, -0.075, 0.192, 0.45, 0.053, 0.04);
  oval(scene, shako, 'shako badge', mats.gold, 0, 0.025, 0.199, 0.11, 0.14, 0.05);
  oval(scene, shako, 'red plume', mats.candy, 0.126, 0.143, -0.02, 0.108, 0.28, 0.13).rotation.z = -0.3;
  detailBox(scene, head, 'hinged jaw', mats.skin, 0, -0.118, 0.132, 0.27, 0.19, 0.184);
  detailBox(scene, head, 'jaw opening', mats.dark, 0, -0.115, 0.23, 0.218, 0.073, 0.02);
  for (let i = 0; i < 5; i++) {
    detailBox(scene, head, 'painted tooth', mats.white, -0.076 + i * 0.038, -0.096, 0.244, 0.032, 0.032, 0.014);
  }
  for (const side of [-1, 1]) {
    oval(scene, head, 'painted moustache', mats.dark, side * 0.066, -0.052, 0.231, 0.142, 0.045, 0.055)
      .rotation.z = side * 0.22;
    oval(scene, head, 'white sideburn', mats.white, side * 0.187, -0.056, -0.026, 0.081, 0.29, 0.17);
    const arm = side < 0 ? limbs.arms.L : limbs.arms.R;
    detailBox(scene, arm, 'gold epaulette', mats.gold, 0, 0.25, 0, 0.22, 0.071, 0.245);
    detailBox(scene, arm, 'braided shoulder fringe', mats.gold, side * 0.096, 0.184, 0, 0.055, 0.102, 0.21);
  }
  for (let i = 0; i < 3; i++) {
    const y = 0.18 - i * 0.108;
    detailBox(scene, torso, 'tunic braid', mats.gold, 0, y, 0.171, 0.32, 0.028, 0.045);
    for (const side of [-1, 1]) oval(scene, torso, 'braid button', mats.gold, side * 0.15, y, 0.196, 0.054, 0.054, 0.045);
  }
  detailBox(scene, root, 'guard belt', navy, 0, 0.79, 0, 0.57, 0.1, 0.35);
  detailBox(scene, root, 'guard buckle', mats.gold, 0, 0.79, 0.189, 0.15, 0.104, 0.05);
  detailBox(scene, root, 'rear tunic sash', mats.gold, 0, 1.12, -0.178, 0.087, 0.56, 0.039).rotation.z = -0.61;
  const badge = oval(scene, root, 'guard regimental badge', navy, 0, 1.135, -0.2, 0.238, 0.238, 0.07);
  snowflake(scene, badge, mats.gold, 0, 0, -0.037, 0.184);
  const lever = detailBox(scene, root, 'wooden jaw lever', mats.skin, 0, 1.53, -0.235, 0.095, 0.3, 0.09);
  lever.rotation.x = -0.23;
  oval(scene, lever, 'painted lever cap', mats.cloth, 0, -0.131, -0.017, 0.128, 0.085, 0.103);
  detailBox(scene, shako, 'rear shako braid', mats.gold, 0, -0.074, -0.195, 0.44, 0.039, 0.029);
  for (const side of [-1, 1]) {
    const arm = side < 0 ? limbs.arms.L : limbs.arms.R;
    for (let i = -1; i <= 1; i++) {
      oval(scene, arm, 'gold shoulder tassel', mats.gold, side * 0.121, 0.132, i * 0.065, 0.044, 0.113, 0.043);
    }
    const leg = side < 0 ? limbs.legs.L : limbs.legs.R;
    detailBox(scene, leg, 'trouser piping', mats.cloth, side * 0.067, 0.014, 0, 0.03, 0.43, 0.028);
  }
  const grip = detailBox(scene, limbs.arms.R, 'saber grip', mats.dark, 0, -0.265, 0.105, 0.067, 0.069, 0.22);
  detailBox(scene, grip, 'saber guard', mats.gold, 0, 0, 0.127, 0.2, 0.048, 0.065);
  detailBox(scene, grip, 'saber blade', steel, 0, 0.034, 0.405, 0.093, 0.045, 0.55).rotation.x = -0.13;
  detailBox(scene, grip, 'saber tip', steel, 0, 0.069, 0.695, 0.067, 0.037, 0.077).rotation.y = 0.35;
}

/** Compact enemy mesh — naughty creatures with HP pip. */
export function createEnemyMesh(scene, type = 'coal') {
  const root = new TransformNode(`enemy_${type}`, scene);
  const palette = {
    coal: { body: '#2b2b2b', eye: '#ff3344', accent: '#555555' },
    grinch: { body: '#2f8f4e', eye: '#ffee55', accent: '#1a5c32' },
    nutcracker: { body: '#c41e3a', eye: '#111111', accent: '#f0d060' },
    iceimp: { body: '#8ecae6', eye: '#023047', accent: '#e8f4ff' },
  }[type] || { body: '#443322', eye: '#ff0000', accent: '#886644' };

  const bodyMat = mat(scene, `e_${type}_${Math.random()}`, palette.body, palette.body);
  const eyeMat = mat(scene, `e_eye_${Math.random()}`, palette.eye, palette.eye);
  const accentMat = mat(scene, `e_ac_${Math.random()}`, palette.accent, palette.accent);

  let body;
  const eyeY = type === 'nutcracker' ? 0.9 : 0.72;
  if (type === 'nutcracker') {
    body = MeshBuilder.CreateBox('eb', { width: 0.6, height: 1.15, depth: 0.42 }, scene);
    body.position.y = 0.58;
    const hat = MeshBuilder.CreateCylinder('ehat', { diameter: 0.5, height: 0.28, tessellation: 8 }, scene);
    hat.position.y = 1.3;
    hat.material = accentMat;
    hat.parent = root;
    hat.isPickable = false;
    attach(hat, body);
  } else if (type === 'iceimp') {
    body = MeshBuilder.CreateSphere('eb', { diameter: 0.75, segments: 10 }, scene);
    body.position.y = 0.42;
    const spike = MeshBuilder.CreateCylinder('spk', { diameterTop: 0.02, diameterBottom: 0.2, height: 0.4, tessellation: 5 }, scene);
    spike.position.y = 0.85;
    spike.material = accentMat;
    spike.parent = root;
    spike.isPickable = false;
    attach(spike, body);
  } else if (type === 'grinch') {
    body = MeshBuilder.CreateCapsule('eb', { height: 1.0, radius: 0.3 }, scene);
    body.position.y = 0.55;
    const earL = MeshBuilder.CreateSphere('el', { diameter: 0.22, segments: 6 }, scene);
    earL.position.set(-0.28, 0.95, 0);
    earL.material = bodyMat;
    earL.parent = root;
    const earR = earL.clone('er');
    earR.position.x = 0.28;
    for (const ear of [earL, earR]) {
      ear.isPickable = false;
      attach(ear, body);
    }
  } else {
    body = MeshBuilder.CreateCapsule('eb', { height: 0.95, radius: 0.3 }, scene);
    body.position.y = 0.52;
  }
  body.parent = root;
  body.material = bodyMat;
  body.isPickable = false;

  for (const side of [-1, 1]) {
    const eye = MeshBuilder.CreateSphere('eye', { diameter: 0.14, segments: 6 }, scene);
    eye.parent = root;
    eye.position.set(side * 0.15, eyeY, type === 'nutcracker' ? 0.226 : 0.269);
    eye.material = eyeMat;
    eye.isPickable = false;
    attach(eye, body);
    if (type === 'nutcracker') {
      detailBox(scene, body, 'painted enemy brow', eyeMat, side * 0.15, 0.423, 0.226, 0.147, 0.032, 0.037)
        .rotation.z = side * 0.28;
      detailBox(scene, body, 'enemy epaulette', accentMat, side * 0.305, 0.295, 0, 0.158, 0.11, 0.38);
    } else if (type === 'iceimp') {
      const shard = detailBox(scene, body, 'frost crystal', accentMat, side * 0.24, 0.27, -0.055, 0.119, 0.29, 0.126);
      shard.rotation.z = -side * 0.53;
    } else if (type === 'grinch') {
      oval(scene, body, 'grinch cheek', accentMat, side * 0.179, 0.05, 0.24, 0.2, 0.18, 0.113);
    } else {
      detailBox(scene, body, 'coal fissure', eyeMat, side * 0.13, -0.07, 0.278, 0.033, 0.17, 0.032)
        .rotation.z = side * 0.65;
    }
  }
  if (type === 'nutcracker') {
    detailBox(scene, body, 'jaw gap', eyeMat, 0, 0.15, 0.226, 0.36, 0.126, 0.048);
    for (let i = -2; i <= 2; i++) {
      detailBox(scene, body, 'wooden tooth', accentMat, i * 0.06, 0.172, 0.258, 0.048, 0.072, 0.021);
    }
  } else if (type === 'iceimp') {
    oval(scene, body, 'ice core', accentMat, 0, -0.05, 0.349, 0.2, 0.23, 0.081);
  } else if (type === 'grinch') {
    oval(scene, body, 'grinch nose', bodyMat, 0, 0.12, 0.29, 0.145, 0.105, 0.15);
  } else {
    const chunk = detailBox(scene, body, 'coal ridge', accentMat, 0.08, 0.22, -0.195, 0.33, 0.36, 0.33);
    chunk.rotation.set(0.24, 0.43, -0.39);
  }

  const restY = body.position.y;
  // HP bar
  const hpBack = MeshBuilder.CreateBox('hpb', { width: 0.9, height: 0.1, depth: 0.08 }, scene);
  hpBack.position.y = type === 'nutcracker' ? 1.55 : 1.35;
  hpBack.material = mat(scene, `hpb_${Math.random()}`, '#1a1010');
  hpBack.parent = root;
  hpBack.isPickable = false;
  const hpFill = MeshBuilder.CreateBox('hpf', { width: 0.86, height: 0.07, depth: 0.09 }, scene);
  hpFill.position.y = hpBack.position.y;
  hpFill.material = mat(scene, `hpf_${Math.random()}`, '#e63946', '#ff5566');
  hpFill.parent = root;
  hpFill.isPickable = false;
  hpFill.billboardMode = 2;

  let t = Math.random() * 10;
  function animate(dt, speed = 1, hpRatio = 1) {
    t += dt * (7 + speed * 5);
    const bobY = Math.abs(Math.sin(t)) * 0.1;
    body.position.y = restY + bobY;
    root.rotation.y += dt * 0.35;
    const w = Math.max(0.05, 0.86 * Math.max(0, Math.min(1, hpRatio)));
    hpFill.scaling.x = w / 0.86;
    hpFill.position.x = -0.43 + w / 2;
    hpFill.setEnabled(hpRatio < 0.999);
    hpBack.setEnabled(hpRatio < 0.999);
  }

  return { root, animate, body, dispose: () => root.dispose(false, true) };
}
