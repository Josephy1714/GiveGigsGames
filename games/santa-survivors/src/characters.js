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
  m.specularColor = new Color3(0.15, 0.15, 0.15);
  if (emissive) m.emissiveColor = Color3.FromHexString(emissive).scale(0.35);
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
  else buildCarol(scene, root, mats, limbs);

  const shadow = MeshBuilder.CreateCylinder('shadow', { diameter: 1.1, height: 0.04, tessellation: 20 }, scene);
  shadow.parent = root;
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
    if (limbs.arms) {
      limbs.arms.L.rotation.x = armSwing * 0.95;
      limbs.arms.R.rotation.x = -armSwing * 0.95;
      limbs.arms.L.rotation.z = 0.15 + (state.moving ? 0.2 : 0);
      limbs.arms.R.rotation.z = -0.15 - (state.moving ? 0.2 : 0);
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
  }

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

  const belt = part(MeshBuilder.CreateBox('belt', { width: 0.58, height: 0.1, depth: 0.36 }, scene), root, 'belt');
  belt.position.y = 0.85;
  belt.material = mats.dark;
  const buckle = part(MeshBuilder.CreateBox('buckle', { width: 0.14, height: 0.12, depth: 0.08 }, scene), root, 'buckle');
  buckle.position.set(0, 0.85, 0.2);
  buckle.material = mats.accent;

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
  void torso;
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
  trim.rotation.x = Math.PI / 2;
  trim.material = mats.accent;

  for (const side of [-1, 1]) {
    const ear = part(MeshBuilder.CreateCylinder(`ear${side}`, { diameterTop: 0.02, diameterBottom: 0.1, height: 0.22, tessellation: 6 }, scene), root, 'ear');
    ear.position.set(side * 0.22, head.position.y + 0.02, 0);
    ear.rotation.z = side * 0.9;
    ear.material = mats.skin;
  }
  limbs.extras.push({ kind: 'sway', node: hat, amp: 0.15 });
}

function buildReindeer(scene, root, mats, limbs) {
  mats.skin = mat(scene, 'rein_skin', '#8b5a2b');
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
  snout.material = mats.skin;
  const nose = part(MeshBuilder.CreateSphere('nose', { diameter: 0.14, segments: 8 }, scene), root, 'nose');
  nose.position.set(0, 1.18, 0.95);
  nose.material = mat(scene, 'rnose', '#ff2a2a', '#ff4444');

  for (const side of [-1, 1]) {
    const ant = part(MeshBuilder.CreateCylinder(`ant${side}`, { height: 0.55, diameter: 0.07, tessellation: 6 }, scene), root, 'ant');
    ant.position.set(side * 0.14, 1.55, 0.5);
    ant.rotation.z = side * 0.35;
    ant.material = mats.dark;
    const branch = part(MeshBuilder.CreateCylinder(`br${side}`, { height: 0.28, diameter: 0.05, tessellation: 5 }, scene), root, 'br');
    branch.position.set(side * 0.28, 1.7, 0.5);
    branch.rotation.z = side * 1.1;
    branch.material = mats.dark;
    limbs.extras.push({ kind: 'sway', node: ant, amp: 0.06 });
  }

  limbs.legs = limbPair(scene, root, mats, { x: 0.22, y: 0.4, z: 0.2, length: 0.55, thick: 0.12, matKey: 'dark' });
  const backLegs = limbPair(scene, root, mats, { x: 0.22, y: 0.4, z: -0.25, length: 0.55, thick: 0.12, matKey: 'dark' });
  limbs.extras.push({
    kind: 'flap',
    node: backLegs.L,
    amp: 0.5,
  });
  // sync back legs in animate via custom — store refs
  limbs.arms = backLegs;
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
}

function buildGingerbread(scene, root, mats, limbs) {
  const body = part(MeshBuilder.CreateBox('gbody', { width: 0.7, height: 0.85, depth: 0.28 }, scene), root, 'body');
  body.position.y = 1.0;
  body.material = mats.cookie;
  const head = part(MeshBuilder.CreateSphere('ghead', { diameter: 0.48, segments: 10 }, scene), root, 'head');
  head.position.y = 1.65;
  head.material = mats.cookie;
  limbs.extras.push({ kind: 'bob', node: head, baseY: head.position.y });

  // icing smile
  const icing = part(MeshBuilder.CreateTorus('icing', { diameter: 0.22, thickness: 0.04, tessellation: 10 }, scene), root, 'icing');
  icing.position.set(0, 1.58, 0.22);
  icing.rotation.x = Math.PI / 2;
  icing.scaling.y = 0.45;
  icing.material = mats.white;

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
  const segments = [];
  for (let i = 0; i < 6; i++) {
    const seg = part(MeshBuilder.CreateCylinder(`seg${i}`, { height: 0.22, diameter: 0.16, tessellation: 8 }, scene), root, 'seg');
    seg.position.y = 0.35 + i * 0.22;
    seg.material = i % 2 === 0 ? mats.candy : mats.white;
    segments.push(seg);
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
  const hook = part(MeshBuilder.CreateTorus('hook', { diameter: 0.28, thickness: 0.08, tessellation: 12 }, scene), cane, 'hook');
  hook.position.y = 0.5;
  hook.rotation.z = Math.PI / 2;
  hook.material = mats.candy;
  limbs.extras.push({ kind: 'spin', node: cane, speed: 0 }); // spun during attacks via combat
  limbs.arms = limbPair(scene, root, mats, { x: 0.28, y: 1.2, z: 0, length: 0.5, thick: 0.09, matKey: 'candy' });
  limbs.legs = limbPair(scene, root, mats, { x: 0.12, y: 0.35, z: 0, length: 0.45, thick: 0.1, matKey: 'white' });
  root._cane = cane;
}

function buildCarol(scene, root, mats, limbs) {
  // Carol Claus — blonde, festive short skirt + Christmas leggings
  mats.skin = mat(scene, 'carol_skin', '#f3c9b0');
  mats.hair = mat(scene, 'carol_hair', '#f2d15a', '#ffe08a');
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
  skirtTrim.rotation.x = Math.PI / 2;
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
  }
  const lips = part(MeshBuilder.CreateSphere('lips', { diameter: 0.1, segments: 6 }, scene), root, 'lips');
  lips.position.set(0, 1.52, 0.17);
  lips.scaling = new Vector3(1.2, 0.35, 0.6);
  lips.material = lipMat;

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
  for (const side of [-1, 1]) {
    const thigh = part(MeshBuilder.CreateCylinder(`thigh${side}`, { height: 0.28, diameter: 0.16, tessellation: 8 }, scene), root, 'thigh');
    thigh.position.set(side * 0.13, 0.58, 0);
    thigh.material = mats.leggings;
    const boot = part(MeshBuilder.CreateBox(`boot${side}`, { width: 0.16, height: 0.14, depth: 0.3 }, scene), root, 'boot');
    boot.position.set(side * 0.13, 0.09, 0.05);
    boot.material = mats.boot;
  }
  root.scaling.multiplyInPlace(new Vector3(1.08, 1.08, 1.08));

  // Earrings
  for (const side of [-1, 1]) {
    const e = part(MeshBuilder.CreateSphere(`ear${side}`, { diameter: 0.06, segments: 6 }, scene), root, 'ear');
    e.position.set(side * 0.2, 1.58, 0.05);
    e.material = mats.accent;
  }

  limbs.extras.push({ kind: 'breath', node: torso });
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
  } else if (type === 'iceimp') {
    body = MeshBuilder.CreateSphere('eb', { diameter: 0.75, segments: 10 }, scene);
    body.position.y = 0.42;
    const spike = MeshBuilder.CreateCylinder('spk', { diameterTop: 0.02, diameterBottom: 0.2, height: 0.4, tessellation: 5 }, scene);
    spike.position.y = 0.85;
    spike.material = accentMat;
    spike.parent = root;
    spike.isPickable = false;
  } else if (type === 'grinch') {
    body = MeshBuilder.CreateCapsule('eb', { height: 1.0, radius: 0.3 }, scene);
    body.position.y = 0.55;
    const earL = MeshBuilder.CreateSphere('el', { diameter: 0.22, segments: 6 }, scene);
    earL.position.set(-0.28, 0.95, 0);
    earL.material = bodyMat;
    earL.parent = root;
    const earR = earL.clone('er');
    earR.position.x = 0.28;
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
    eye.position.set(side * 0.15, eyeY, 0.3);
    eye.material = eyeMat;
    eye.isPickable = false;
  }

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
    body.position.y = (type === 'iceimp' ? 0.42 : type === 'nutcracker' ? 0.58 : 0.52) + bobY;
    root.rotation.y += dt * 0.35;
    const w = Math.max(0.05, 0.86 * Math.max(0, Math.min(1, hpRatio)));
    hpFill.scaling.x = w / 0.86;
    hpFill.position.x = -0.43 + w / 2;
    hpFill.setEnabled(hpRatio < 0.999);
    hpBack.setEnabled(hpRatio < 0.999);
  }

  return { root, animate, body, dispose: () => root.dispose(false, true) };
}
