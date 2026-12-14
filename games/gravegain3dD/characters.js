// GraveGain3dD: Articulated 3D Player Avatar, Earth Civilians & Metro-Sec Enforcers
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import {
  WORLD_BOUNDS, WANTED_TUNING, getTrafficSignalPhase, CYBERWARE_UPGRADES, terrainSlope,
  overlapsDrivableRoad
} from './city-data.js';
import {
  ensureAnim, poseLocomotion, updateFace, graftFullBodyIK, graftFace,
  setMood, smoothAim, startDeath, updateDeath, poseGetUp, resetAnim,
  poseSwim,
} from './realistic-animation.js';
import {
  startEntityRagdoll, updateRagdoll, impulseRagdoll, clearRagdoll, vehicleRagdollSurface
} from './ragdoll.js';
import { gunItemByIdx } from './guns.js';
import { createGunKit, buildGun, buildAttachments, applyGunAttachments, disposeRig } from './gun-models.js';
import {
  MICRO_CIVILIAN_FRACTION, pickMicroType, syncNpcToMicroMount
} from './npc-micro-riders.js';
import { facingDot, shouldRenderInView } from './view-cull.js';
import {
  SWIMMER_COUNT, SWIM_SUIT_COLORS, allocateSwimmerSlots, findShallowWaterNear,
  stepSwimmer, waterRootY, nudgeOffStreet, isIllegalLandFooting
} from './npc-swimmers.js';
import {
  RIG_CONTRACT, resolveProps, buildBodyShell, buildDetailLayers, buildHandDetail,
} from './human-model.js';

export function createCharacterManager(scene, city, camera = null) {
  const mkMat = (name, diff, emis = [0, 0, 0]) => {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = new BABYLON.Color3(...diff);
    m.emissiveColor = new BABYLON.Color3(...emis);
    m.specularColor = new BABYLON.Color3(0.25, 0.28, 0.32);
    return m;
  };

  const skinMat = mkMat('ch-skin', [0.82, 0.66, 0.54], [0.05, 0.03, 0.02]);
  const darkPants = mkMat('ch-pants', [0.12, 0.14, 0.19], [0.02, 0.02, 0.03]);
  const playerJacket = mkMat('ch-pjacket', [0.08, 0.62, 0.88], [0.05, 0.25, 0.40]);
  const playerVisor = mkMat('ch-pvisor', [0.2, 0.95, 1.0], [0.2, 0.95, 1.0]);
  const copArmor = mkMat('ch-cop', [0.10, 0.14, 0.24], [0.03, 0.05, 0.12]);
  const copVisor = mkMat('ch-cvisor', [1.0, 0.22, 0.18], [1.0, 0.22, 0.15]);
  const shadowMat = mkMat('ch-shadow', [0.02, 0.03, 0.05], [0, 0, 0]);
  shadowMat.alpha = 0.48;
  shadowMat.disableDepthWrite = true;
  shadowMat.backFaceCulling = false;
  const weaponBodyMat = mkMat('ch-wbody', [0.14, 0.18, 0.25], [0.03, 0.05, 0.09]);
  const weaponGlowMat = mkMat('ch-wglow', [0.15, 0.92, 1.0], [0.18, 0.92, 1.0]);
  // Detailed procedural gun kit: per-gun rigs + visible attachment fits.
  const gunKit = createGunKit(scene, { body: weaponBodyMat, glow: weaponGlowMat });
  const poleMat = mkMat('ch-pole', [0.45, 0.50, 0.58], [0.05, 0.06, 0.08]);

  const droneBodyMat = mkMat('ch-dbody', [0.09, 0.13, 0.22], [0.03, 0.06, 0.14]);
  const droneRingMat = mkMat('ch-dring', [1.0, 0.22, 0.18], [1.0, 0.24, 0.18]);
  const droneAccentMat = mkMat('ch-dacc', [0.15, 0.85, 1.0], [0.18, 0.88, 1.0]);
  const droneBeamMat = mkMat('ch-dbeam', [1.0, 0.22, 0.18], [1.0, 0.20, 0.15]);
  droneBeamMat.alpha = 0.20;
  droneBeamMat.disableDepthWrite = true;
  try { droneBeamMat.alphaMode = BABYLON.Engine.ALPHA_ADD; } catch { /* older bundles */ }

  // Slice 3: player muzzle-flash + cop shoulder strobes (vehicle siren hues) + ped outfits
  const muzzleFlashMat = mkMat('ch-mflash', [1.0, 0.98, 0.9], [1.0, 0.95, 0.75]);
  muzzleFlashMat.disableLighting = true;
  muzzleFlashMat.backFaceCulling = false;
  muzzleFlashMat.disableDepthWrite = true;
  muzzleFlashMat.alpha = 0.92;
  try { muzzleFlashMat.alphaMode = BABYLON.Engine.ALPHA_ADD; } catch { /* older bundles */ }
  const copStrobeRed = mkMat('ch-sred', [1, 0.1, 0.1], [1, 0.15, 0.1]);
  const copStrobeBlue = mkMat('ch-sblu', [0.1, 0.45, 1], [0.15, 0.55, 1]);
  const exodusOrange = mkMat('civ-exodus', [0.98, 0.45, 0.10], [0.35, 0.12, 0.02]);
  const metroGrey = mkMat('civ-metro', [0.42, 0.45, 0.50], [0.06, 0.06, 0.07]);

  const holoSignMats = [
    [0.12, 0.90, 1.0],
    [1.0, 0.78, 0.18],
    [1.0, 0.32, 0.68],
    [1.0, 0.46, 0.14]
  ].map((rgb, idx) => {
    const m = mkMat('ch-holosign-' + idx, rgb, rgb);
    m.alpha = 0.42;
    m.backFaceCulling = false;
    m.disableDepthWrite = true;
    try { m.alphaMode = BABYLON.Engine.ALPHA_ADD; } catch { /* older bundles */ }
    return m;
  });
  const holoBarMat = mkMat('ch-holobar', [0.95, 0.98, 1.0], [0.92, 0.96, 1.0]);

  const civOutfits = [
    mkMat('civ-0', [0.78, 0.30, 0.36], [0.06, 0.02, 0.02]),
    mkMat('civ-1', [0.22, 0.68, 0.44], [0.02, 0.06, 0.03]),
    mkMat('civ-2', [0.85, 0.66, 0.24], [0.06, 0.04, 0.01]),
    mkMat('civ-3', [0.22, 0.42, 0.48], [0.03, 0.06, 0.08]), // civic teal-slate (no purple)
    mkMat('civ-4', [0.72, 0.76, 0.82], [0.05, 0.05, 0.06])
  ];
  // District-specific civilian outfits (K Street suits, Georgetown preppy, Mall tourists)
  const kStreetSuitMat = mkMat('civ-kstreet', [0.14, 0.16, 0.22], [0.02, 0.02, 0.04]);
  const georgetownMat = mkMat('civ-gtown', [0.48, 0.18, 0.24], [0.04, 0.02, 0.03]);
  const touristMat = mkMat('civ-tourist', [0.18, 0.72, 0.78], [0.03, 0.08, 0.10]);
  // Swimsuit top/bottom pairs for water civilians (male trunks / female one-piece accents).
  const swimSuitTops = SWIM_SUIT_COLORS.map((c, i) =>
    mkMat('civ-swim-top-' + i, c.top, c.emis));
  const swimSuitBottoms = SWIM_SUIT_COLORS.map((c, i) =>
    mkMat('civ-swim-bot-' + i, c.bottom, c.emis.map((v) => v * 0.6)));
  const witnessEyeMat = mkMat('ch-witness-eye', [1.0, 0.85, 0.15], [1.0, 0.85, 0.15]);
  witnessEyeMat.disableLighting = true;
  const visionConeMat = mkMat('ch-vcone', [1.0, 0.85, 0.2], [0.9, 0.7, 0.1]);
  visionConeMat.alpha = 0.16;
  visionConeMat.backFaceCulling = false;
  const cyberChromeMat = mkMat('ch-cychrome', [0.52, 0.56, 0.62], [0.06, 0.08, 0.12]);
  const cyberGlowMat = mkMat('ch-cyglow', [0.18, 0.92, 1.0], [0.22, 0.95, 1.0]);
  const cyberPulseMat = mkMat('ch-cypulse', [0.95, 0.28, 0.48], [0.85, 0.2, 0.4]);
  cyberGlowMat.disableLighting = true;
  cyberPulseMat.disableLighting = true;

  // ARM+HAND: clothing-dependent arm/hand variants. sleeveMat colors the arm
  // boxes, cuffMat draws the wrist band, gloveMat draws the hand box.
  // Existing materials only — outfits reuse civ mats, zero new textures.
  const PLAYER_OUTFITS = [
    { id: 'street', label: 'Street Cyan', sleeve: playerJacket, cuff: playerVisor, glove: darkPants },
    { id: 'kstreet', label: 'K-Street Suit', sleeve: kStreetSuitMat, cuff: civOutfits[2], glove: copArmor },
    { id: 'gtown', label: 'Georgetown', sleeve: georgetownMat, cuff: civOutfits[4], glove: darkPants },
    { id: 'tourist', label: 'Mall Tourist', sleeve: touristMat, cuff: civOutfits[4], glove: skinMat },
    { id: 'exodus', label: 'Exodus Protest', sleeve: exodusOrange, cuff: metroGrey, glove: exodusOrange },
    { id: 'metrosec', label: 'Metro-Sec', sleeve: copArmor, cuff: metroGrey, glove: darkPants }
  ];

  // Shared primitive sources for fast instancing
  const boxSrc = new Map();
  function boxInst(mat, parent, x, y, z, w, h, d) {
    let src = boxSrc.get(mat.name);
    if (!src) {
      src = BABYLON.MeshBuilder.CreateBox('chsrc-' + mat.name, { size: 1 }, scene);
      src.material = mat;
      src.isVisible = false;
      src.isPickable = false;
      boxSrc.set(mat.name, src);
    }
    const inst = src.createInstance('cp');
    inst.parent = parent;
    inst.position.set(x, y, z);
    inst.scaling.set(w, h, d);
    inst.isPickable = false;
    return inst;
  }

  function buildHumanoid(jacketMat, visorMat, headGear = null, detail = 'lite', pantsMat = null, opts = {}) {
    const root = new BABYLON.TransformNode('humanoid', scene);
    const legMat = pantsMat || darkPants;
    const swim = detail === 'swim';
    const props = resolveProps(opts.gender);
    const C = RIG_CONTRACT;
    // Ground Contact Shadow
    const shadow = boxInst(shadowMat, root, 0, 0.03, 0, 0.72, 0.03, 0.82);
    // Adult body shell: egg head, neck, waist/pelvis layering, animatable torso.
    const { torso, head, neck } = buildBodyShell({
      boxInst, root, skinMat, jacketMat, visorMat, headGear, props, swim,
    });
    // Articulated Limbs — pivot Y/lengths locked to RIG_CONTRACT for IK/ragdoll.
    const mkLimb = (mat, x, y, w, h, d) => {
      const pivot = new BABYLON.TransformNode('limb', scene);
      pivot.parent = root;
      pivot.position.set(x, y, 0);
      boxInst(mat, pivot, 0, -h * 0.5, 0, w, h, d);
      return pivot;
    };
    // Swimsuits: bare arms (skin) + colored trunks/bottoms; street clothes use jacket sleeves.
    const sleeveMat = swim ? skinMat : jacketMat;
    const armL = mkLimb(sleeveMat, -props.shoulderX, C.shoulderY, props.armW, C.armLen, props.armD);
    const armR = mkLimb(sleeveMat, props.shoulderX, C.shoulderY, props.armW, C.armLen, props.armD);
    const legL = mkLimb(legMat, -props.hipX, C.hipY, props.legW, C.legLen, props.legD);
    const legR = mkLimb(legMat, props.hipX, C.hipY, props.legW, C.legLen, props.legD);
    // Rig contract for Agent 3: armL/armR/legL/legR/torso/head (+ neck optional).
    return { root, torso, head, neck, armL, armR, legL, legR, shadow, props, gender: props.gender };
  }

  // Dresses a rig's arms for one outfit: recolors arm boxes via per-arm
  // sleeve instances, adds a cuff band + articulated hand at each wrist.
  // Idempotent: removes prior variant nodes before rebuilding.
  function applyArmHandVariant(rig, outfitId) {
    const outfit = PLAYER_OUTFITS.find((o) => o.id === outfitId) || PLAYER_OUTFITS[0];
    const sleeveMat = outfit.sleeve || playerJacket;
    const cuffMat = outfit.cuff || playerVisor;
    const gloveMat = outfit.glove || darkPants;
    const props = rig.props || resolveProps(rig.genderId || rig.gender || 'm');
    const C = RIG_CONTRACT;
    for (const key of ['armL', 'armR']) {
      const pivot = rig[key];
      if (!pivot) continue;
      for (const child of [...pivot.getChildren()]) {
        if (child.name === 'sleeve-var' || child.name === 'cuff-var' || child.name === 'glove-var') child.dispose();
      }
      const armBox = boxInst(sleeveMat, pivot, 0, -C.armLen * 0.5, 0, props.armW, C.armLen, props.armD);
      armBox.name = 'sleeve-var';
      const cuff = boxInst(cuffMat, pivot, 0, -C.armLen + 0.08, 0, props.armW + 0.025, 0.07, props.armD + 0.03);
      cuff.name = 'cuff-var';
      const sideSign = key === 'armL' ? -1 : 1;
      buildHandDetail(boxInst, pivot, gloveMat, sideSign, props);
    }
    rig.armVariant = outfit.id;
    return outfit.id;
  }

  // High-detail human layer: shared skin/hair/pants palette + per-rig anatomy.
  // Heads get skull, jaw, nose, ears, eyes + pupils, hair; torsos get collar,
  // chest plate, belt, shoulder pads, pack/vest; limbs get elbows, knees,
  // boots. All parts live under rig.detailRoot so crowds LOD them by distance.
  const skinTones = [
    skinMat,
    mkMat('ch-skin-tan', [0.72, 0.52, 0.38], [0.04, 0.02, 0.01]),
    mkMat('ch-skin-deep', [0.45, 0.30, 0.22], [0.03, 0.02, 0.01]),
    mkMat('ch-skin-pale', [0.90, 0.76, 0.64], [0.06, 0.04, 0.03]),
  ];
  const hairMats = [
    mkMat('ch-hair-blk', [0.07, 0.06, 0.07], [0.01, 0.01, 0.01]),
    mkMat('ch-hair-brn', [0.28, 0.16, 0.08], [0.05, 0.02, 0.01]),
    mkMat('ch-hair-red', [0.55, 0.20, 0.08], [0.12, 0.03, 0.01]),
    mkMat('ch-hair-gry', [0.62, 0.62, 0.65], [0.10, 0.10, 0.11]),
    mkMat('ch-hair-cyan', [0.10, 0.75, 0.85], [0.05, 0.35, 0.40]),
  ];
  const pantsMats = [
    darkPants,
    mkMat('ch-pants-denim', [0.16, 0.22, 0.38], [0.02, 0.03, 0.06]),
    mkMat('ch-pants-khaki', [0.45, 0.38, 0.26], [0.06, 0.05, 0.03]),
  ];
  const eyeWhiteMat = mkMat('ch-eye', [0.92, 0.93, 0.95], [0.10, 0.10, 0.10]);
  const pupilMat = mkMat('ch-pupil', [0.03, 0.03, 0.04], [0.0, 0.0, 0.0]);
  const helmetMat = mkMat('ch-helmet', [0.12, 0.15, 0.20], [0.04, 0.06, 0.10]);

  function addHumanDetail(rig, o = {}) {
    const skin = o.skin || skinMat;
    const hair = o.hair || hairMats[0];
    const jacket = o.jacket || playerJacket;
    const pants = o.pants || darkPants;
    const accent = o.accent || playerVisor;
    const props = o.props || rig.props || resolveProps(o.gender || rig.gender || 'm');
    const detail = new BABYLON.TransformNode('human-detail', scene);
    detail.parent = rig.root;
    rig.detailRoot = detail;
    const D = (mat, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, parent = detail) => {
      const m = boxInst(mat, parent, x, y, z, w, h, d);
      if (rx) m.rotation.x = rx;
      if (ry) m.rotation.y = ry;
      if (rz) m.rotation.z = rz;
      return m;
    };
    buildDetailLayers(D, rig, { ...o, props }, {
      skin, hair, jacket, pants, accent,
      eyeWhite: eyeWhiteMat, pupil: pupilMat, helmet: helmetMat,
      kitDark, kitBrass,
    });
    return detail;
  }
  const _kitDarkMemo = { m: null };
  function kitDark() {
    if (!_kitDarkMemo.m) _kitDarkMemo.m = mkMat('ch-gear-dark', [0.09, 0.10, 0.13], [0.02, 0.02, 0.03]);
    return _kitDarkMemo.m;
  }
  const _kitBrassMemo = { m: null };
  function kitBrass() {
    if (!_kitBrassMemo.m) _kitBrassMemo.m = mkMat('ch-gear-brass', [0.55, 0.40, 0.16], [0.18, 0.10, 0.02]);
    return _kitBrassMemo.m;
  }

  // Shortest-arc yaw helper for smooth turn lean (no snap spins).
  function dampAngleKeys(cur, target, rate, dt) {
    let d = (target - cur) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    const step = Math.max(-Math.abs(rate * dt), Math.min(Math.abs(rate * dt), d));
    return cur + step;
  }

  function animateHumanoid(rig, speed, t, phase = 0, opts = {}) {
    const swing = Math.min(1, speed / 7) * 0.72;
    const s = Math.sin(t * 9.5 + phase) * swing;
    rig.legL.rotation.x = s;
    rig.legR.rotation.x = -s;
    rig.armL.rotation.x = -s * 0.85;
    rig.armR.rotation.x = s * 0.85;
    // BUILD-16: realistic animation upgrade (additive — legacy swing above
    // stays as the fallback pose). Grafts IK knees + face nodes once per rig,
    // then blends gait locomotion and facial expression over the base pose.
    try {
      if (!rig.animGrafted) {
        rig.animGrafted = true;
        try { graftFullBodyIK(rig, BABYLON, scene); } catch { /* fallback: FK legs */ }
        try { graftFace(rig, BABYLON, scene); } catch { /* fallback: no face nodes */ }
      }
      const st = ensureAnim(rig);
      if (st) {
        poseLocomotion(rig, st, speed, t, 0, {
          phase,
          accel: opts.accel || 0,
          turn: opts.turn || 0,
          strafe: opts.strafe || 0,
          aimYaw: opts.aimYaw || 0,
          aimPitch: opts.aimPitch || 0,
          recoil: opts.recoil || 0,
          // Soft reaction layers (Agent-3) — preferred over hard arm snaps.
          cower: opts.cower || 0,
          react: opts.react || 0,
          reactKind: opts.reactKind || 'startle',
          reactAge: opts.reactAge,
          reactHold: opts.reactHold,
          cover: opts.cover || 0,
          combatAim: opts.combatAim || 0,
          firearmReady: opts.firearmReady || 0,
        });
        if (opts.mood) st.mood = opts.mood;
        else if (st.mood === 'fear') st.mood = 'neutral';
        updateFace(rig, st, t, 0);
      }
    } catch { /* legacy pose stands */ }
  }

  // Player Third-Person Avatar + Detailed Procedural Weapon Mount
  // The mount holds a per-gun rig (receiver, barrel, sights, mag, grip, stock,
  // signature hardware) plus the fitted attachment meshes; rebuilt on weapon
  // switch or gunsmith equip/strip, never per frame.
  const playerAvatar = buildHumanoid(playerJacket, playerVisor);
  const weaponMesh = new BABYLON.TransformNode('player-weapon-mount', scene);
  weaponMesh.parent = playerAvatar.armR;
  weaponMesh.position.set(0, -0.52, 0.22);
  let tpGun = null; // { root, tip, nodes, att } — third-person viewmodel rig

  // Player trim: collar edging + visor stripe, backpack + shoulder pads (adult proportions).
  {
    const pp = playerAvatar.props || resolveProps('m');
    const C = RIG_CONTRACT;
    boxInst(playerVisor, playerAvatar.root, 0, C.collarY + 0.05, 0.04, 0.60, 0.045, 0.32);
    boxInst(playerVisor, playerAvatar.root, 0, C.collarY + 0.12, 0.17, 0.28, 0.04, 0.04);
    boxInst(playerJacket, playerAvatar.root, 0, C.torsoY + 0.02, -0.24, 0.38, 0.48, 0.18);
    boxInst(playerJacket, playerAvatar.root, -pp.shoulderX, C.shoulderY + 0.06, 0, 0.22, 0.11, 0.26);
    boxInst(playerJacket, playerAvatar.root, pp.shoulderX, C.shoulderY + 0.06, 0, 0.22, 0.11, 0.26);
  }
  applyArmHandVariant(playerAvatar, 'street');
  addHumanDetail(playerAvatar, {
    skin: skinMat, hair: hairMats[1], jacket: playerJacket, pants: darkPants,
    accent: playerVisor, hairStyle: 0, pack: null, gender: 'm', props: playerAvatar.props,
  });
  // First-person arm rig: camera-attached (attachFpRig), visible ONLY in first person.
  // Built from the same outfit mats so sleeves/cuffs/gloves always match.
  const fpRigRoot = new BABYLON.TransformNode('fp-arms', scene);
  const fpArmL = new BABYLON.TransformNode('fp-armL', scene);
  fpArmL.parent = fpRigRoot; fpArmL.position.set(-0.28, -0.30, 0.55);
  const fpArmR = new BABYLON.TransformNode('fp-armR', scene);
  fpArmR.parent = fpRigRoot; fpArmR.position.set(0.28, -0.30, 0.55);
  const fpRig = { root: fpRigRoot, armL: fpArmL, armR: fpArmR, armVariant: 'street' };
  function rebuildFpArms() {
    for (const pivot of [fpArmL, fpArmR]) {
      for (const child of [...pivot.getChildren()]) child.dispose();
      const outfit = PLAYER_OUTFITS.find((o) => o.id === fpRig.armVariant) || PLAYER_OUTFITS[0];
      boxInst(outfit.sleeve || playerJacket, pivot, 0, -0.10, 0, 0.13, 0.34, 0.15).name = 'fp-sleeve';
      boxInst(outfit.cuff || playerVisor, pivot, 0, -0.28, 0, 0.14, 0.06, 0.16).name = 'fp-cuff';
      boxInst(outfit.glove || darkPants, pivot, 0, -0.38, 0.02, 0.12, 0.14, 0.16).name = 'fp-glove';
    }
  }
  rebuildFpArms();
  fpRigRoot.setEnabled(false);
  playerAvatar.fpRig = fpRig;
  const OUTFIT_MAT_NAMES = new Set([
    'ch-pjacket', 'civ-kstreet', 'civ-gtown', 'civ-tourist', 'civ-exodus', 'ch-cop',
    'civ-0', 'civ-1', 'civ-2', 'civ-3', 'civ-4', 'civ-metro',
  ]);
  function visitClothMeshes(node, fn) {
    if (!node) return;
    if (node.material) fn(node);
    const kids = node.getChildren?.() || [];
    for (const c of kids) visitClothMeshes(c, fn);
  }
  /** Full-body outfit: sleeves + torso/trim/detail jacket meshes all use outfit sleeve mat. */
  function setPlayerOutfit(outfitId, opts = {}) {
    const outfit = PLAYER_OUTFITS.find((o) => o.id === outfitId) || PLAYER_OUTFITS[0];
    const id = applyArmHandVariant(playerAvatar, outfit.id);
    fpRig.armVariant = id;
    rebuildFpArms();
    if (opts.fullBody !== false) {
      const sleeve = outfit.sleeve || playerJacket;
      const cuff = outfit.cuff || playerVisor;
      visitClothMeshes(playerAvatar.root, (mesh) => {
        const n = mesh.material?.name || '';
        if (mesh.metadata?.playerCloth === 'jacket' || OUTFIT_MAT_NAMES.has(n) || n === playerJacket.name) {
          // Keep pants / skin / visor accents; only body cloth + prior outfit jackets.
          if (/pants|skin|pvisor|cvisor|hair|shadow|wbody|wglow|boot|shoe/i.test(n)) return;
          if (n === cuff.name) return;
          mesh.material = sleeve;
          mesh.metadata = { ...(mesh.metadata || {}), playerCloth: 'jacket' };
        }
      });
      // Shoulder pads / backpack built with playerJacket at spawn.
      visitClothMeshes(playerAvatar.root, (mesh) => {
        if (mesh.material === playerJacket) {
          mesh.material = sleeve;
          mesh.metadata = { ...(mesh.metadata || {}), playerCloth: 'jacket' };
        }
      });
    }
    playerAvatar.outfitId = id;
    return id;
  }
  // Phone/inventory sleeve arms only — not the normal FPS viewmodel (firstPersonRig).
  // Keeping these off in plain FP stops giant sleeve boxes from filling the lens.
  function setFirstPersonVisible(isFP) {
    if (!isFP) fpRigRoot.setEnabled(false);
  }
  function attachFpRig(camera) {
    fpRigRoot.parent = camera;
    fpRigRoot.position.set(0, 0, 0);
    fpRigRoot.rotation.set(0, 0, 0);
    return fpRig;
  }
  // FP eye-projector: scene-parented mini rig (visible in FP where avatar root
  // is disabled). Zero new materials — reuses jacket/visor/glow mats. All
  // meshes isPickable=false. Camera-forward is +Z local (matches the FP-arm
  // framing); the beam runs fixed-forward from the device.
  function buildEyePhone(camera) {
    const rig = new BABYLON.TransformNode('fp-eyephone-rig', scene);
    rig.parent = camera;
    rig.position.set(0.24, -0.26, 0.42);
    rig.rotation.set(-0.28, -0.38, 0.10);
    const mk = (name, mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, parent = rig) => {
      const m = BABYLON.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
      m.material = mat;
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.parent = parent;
      m.isPickable = false;
      return m;
    };
    const device = new BABYLON.TransformNode('fp-eyephone-dev', scene);
    device.parent = rig;
    device.position.set(-0.01, -0.01, 0.175);
    device.rotation.set(-0.35, 0, 0.06);
    mk('fp-eyephone-body', weaponBodyMat, 0.078, 0.012, 0.158, 0, 0, 0, 0, 0, 0, device);
    const screen = BABYLON.MeshBuilder.CreatePlane('fp-eyephone-screen', { width: 0.068, height: 0.142 }, scene);
    screen.material = weaponGlowMat;
    screen.parent = device;
    screen.rotation.x = -Math.PI / 2;
    screen.position.set(0, 0.0075, 0.004);
    screen.isPickable = false;
    mk('fp-eyephone-notch', weaponBodyMat, 0.03, 0.004, 0.008, 0, 0.0075, -0.068, 0, 0, 0, device);
    const glare = mk('fp-eyephone-glare', playerVisor, 0.012, 0.002, 0.13, -0.02, 0.008, 0.004, 0, 0.08, 0, device);
    glare.isPickable = false;
    // Lens: small emissive dot above the device; beam: fixed-forward projector cone.
    const lens = BABYLON.MeshBuilder.CreateBox('fp-eyephone-lens', { width: 0.03, height: 0.02, depth: 0.02 }, scene);
    lens.material = weaponGlowMat;
    lens.parent = device;
    lens.position.set(0, 0.03, 0.10);
    lens.isPickable = false;
    const beam = BABYLON.MeshBuilder.CreateCylinder('fp-eyephone-beam', { diameterTop: 0.012, diameterBottom: 0.16, height: 1, tessellation: 10 }, scene);
    beam.material = visionConeMat;
    beam.parent = device;
    beam.rotation.x = Math.PI / 2;
    beam.position.set(0, 0.10, 0.60);
    beam.isPickable = false;
    rig.setEnabled(false);
    return { rig, device, screen, lens, beam, sway: Math.random() * 10 };
  }
  // Per-frame eye-projector motion: breathing sway + open/close pop. T 0..1.
  function updateEyePhone(fp, devicePos, eyePos, T, t, glitch = 0, xShift = 0) {
    if (!fp?.rig) return;
    fp.rig.setEnabled(T > 0.02);
    if (T <= 0.02) return;
    const g = Math.max(0, Math.min(1, glitch));
    fp.sway += 0.016;
    const swayAmp = 0.006;
    // Retinal glitch: beam jitters + tears while the user works the implant.
    const tear = g * (0.5 + 0.5 * Math.sin(t * 61.7));
    fp.rig.position.y = -0.26 + Math.sin(t * 1.7 + fp.sway) * swayAmp + tear * 0.012 * Math.sin(t * 53);
    fp.rig.position.x = 0.24 + xShift + Math.sin(t * 1.1 + fp.sway * 1.3) * swayAmp * 0.6 + tear * 0.014 * Math.sin(t * 47 + 1.3);
    fp.rig.rotation.z = 0.10 + Math.sin(t * 0.9) * 0.008 + tear * 0.02 * Math.sin(t * 59);
    // Device pop-in + lens pulse; beam length flickers with T.
    const pop = 0.6 + 0.4 * T;
    fp.device.position.z = 0.175 * pop;
    fp.device.scaling.set(pop, pop, pop);
    const pulse = 1 + Math.sin(t * 9) * 0.12 + g * 0.25 * Math.sin(t * 83);
    fp.lens.scaling.set(pulse, pulse, pulse);
    const flick = T * (0.9 + 0.1 * Math.sin(t * 47) - g * 0.45 * Math.max(0, Math.sin(t * 71 + 0.5)));
    const len = 0.9;
    fp.beam.scaling.set(Math.max(0.001, flick), Math.max(0.001, len * T), Math.max(0.001, flick));
    fp.beam.position.x = tear * 0.05 * Math.sin(t * 67);
    void devicePos; void eyePos;
  }
  // Per-frame FP arm motion: breathing sway + walk bob + thumb tap + swipe gesture.
  // opts: { visible, bobY (camera bob meters), moving (0..1), tap (0..1 impulse), swipe (-1..1 signed impulse) }
  function updateFpPhoneArm(fp, t, opts = {}) {
    if (!fp?.root) return;
    const { visible = true, bobY = 0, moving = 0, tap = 0, swipe = 0 } = opts;
    fp.root.setEnabled(visible);
    if (!visible) return;
    fp.swayT = (fp.swayT || 0) + 0.016;
    const swayAmp = 0.006 + moving * 0.012;
    const sw = Math.max(-1, Math.min(1, swipe));
    // Root is camera-parented at origin; sway the arm pivots, not the root.
    // Right hand leads the swipe, left hand trails at half amplitude.
    for (const pivot of [fp.armL, fp.armR]) {
      if (!pivot) continue;
      const side = pivot === fp.armL ? -1 : 1;
      const lead = pivot === fp.armR ? 1 : 0.5;
      pivot.position.y = -0.30 + Math.sin(t * 1.7 + fp.swayT) * swayAmp + bobY * 0.35 + Math.abs(sw) * 0.03 * lead;
      pivot.position.x = side * 0.28 + Math.sin(t * 1.1 + fp.swayT * 1.3) * swayAmp * 0.6 + sw * 0.09 * lead;
    }
    const k = Math.max(0, Math.min(1, tap));
    for (const pivot of [fp.armL, fp.armR]) {
      if (!pivot) continue;
      const lead = pivot === fp.armR ? 1 : 0.5;
      pivot.rotation.x = -k * 0.18;
      pivot.rotation.z = sw * 0.30 * lead * (pivot === fp.armL ? 1 : -1);
      pivot.rotation.y = sw * 0.22 * lead;
    }
  }
  // Slice 3 muzzle-flash quad: toggled on fire, auto-hidden after 60ms
  const muzzleFlash = BABYLON.MeshBuilder.CreatePlane('player-muzzle-flash', { width: 0.34, height: 0.34 }, scene);
  muzzleFlash.material = muzzleFlashMat;
  muzzleFlash.parent = weaponMesh;
  muzzleFlash.position.set(0, 0.01, 0.44);
  muzzleFlash.isPickable = false;
  muzzleFlash.setEnabled(false);
  playerAvatar.muzzleFlash = muzzleFlash;
  playerAvatar.muzzleTimer = 0;

  // First-person viewmodel: camera-mounted hands + gun, shown only in FP.
  // Reuses the shared weapon/skin/jacket materials so attachments, weapon
  // swaps, gender and realism retunes all carry over automatically.
  const fpRoot = new BABYLON.TransformNode('fp-rig', scene);
  if (camera) fpRoot.parent = camera;
  // Low in the frame so hands/gun never cover the center of the screen.
  fpRoot.position.set(0.28, -0.32, 0.62);
  fpRoot.setEnabled(false);
  const fpGun = new BABYLON.TransformNode('fp-gun', scene);
  fpGun.parent = fpRoot;
  const fpAdd = (mat, parent, x, y, z, w, h, d, rotX = 0) => {
    const m = BABYLON.MeshBuilder.CreateBox('fp-part', { size: 1 }, scene);
    m.material = mat;
    m.position.set(x, y, z);
    m.scaling.set(w, h, d);
    if (rotX) m.rotation.x = rotX;
    m.isPickable = false;
    m.parent = parent;
    return m;
  };
  const fpGunModel = new BABYLON.TransformNode('fp-gun-model', scene);
  fpGunModel.parent = fpGun;
  let fpGunRig = null; // { root, tip, nodes, att } — first-person viewmodel rig
  // Hands: right on the grip, left forward on the guard. Skin + jacket mats
  // are shared with the third-person avatar (same hands, same tone).
  fpAdd(skinMat, fpRoot, 0.02, -0.13, 0.02, 0.09, 0.1, 0.12);
  fpAdd(playerJacket, fpRoot, 0.03, -0.17, -0.14, 0.11, 0.11, 0.2);
  fpAdd(skinMat, fpRoot, -0.13, -0.1, 0.28, 0.085, 0.095, 0.11);
  fpAdd(playerJacket, fpRoot, -0.17, -0.13, 0.12, 0.1, 0.1, 0.18);
  const fpFlashMat = mkMat('ch-fpflash', [1.0, 0.98, 0.9], [1.0, 0.95, 0.75]);
  fpFlashMat.disableLighting = true;
  fpFlashMat.backFaceCulling = false;
  fpFlashMat.alpha = 0.95;
  const fpFlash = BABYLON.MeshBuilder.CreatePlane('fp-flash', { width: 0.4, height: 0.4 }, scene);
  fpFlash.material = fpFlashMat;
  fpFlash.position.set(0, 0.01, 0.5);
  fpFlash.isPickable = false;
  fpFlash.setEnabled(false);
  fpFlash.parent = fpGun;
  const firstPersonRig = { root: fpRoot, gun: fpGun, flash: fpFlash, kick: 0, flashT: 0, draw: 0 };

  playerAvatar.weaponMesh = weaponMesh;
  playerAvatar.weaponGlowMat = weaponGlowMat;
  playerAvatar.recoil = 0;
  playerAvatar.punchTimer = 0;
  playerAvatar.comboStep = 0;
  playerAvatar.comboTimer = 0;
  playerAvatar.slideTimer = 0;
  playerAvatar.slideDir = { x: 0, z: 1 };
  playerAvatar.rollTimer = 0;
  playerAvatar.rollDuration = 0.48;
  playerAvatar.slideDuration = 0.65;
  playerAvatar.rollDir = { x: 0, z: 1 };
  playerAvatar.isInvulnerable = false;
  playerAvatar.vaultTimer = 0;
  playerAvatar.vaultDuration = 0.42;
  playerAvatar.vaultStyle = null;
  playerAvatar.isSwimming = false;
  playerAvatar.swimSpeed = 0;
  playerAvatar.swimStyle = 'auto';
  playerAvatar.swimDive = 0;
  playerAvatar.swimSurge = 0;
  playerAvatar.currentWeaponIdx = 0;
  playerAvatar.isSilenced = false;
  playerAvatar.ownedCyberware = new Set();
  playerAvatar.cyberwareIds = [];
  const cyberwareNodes = { layer: null, parts: {}, fpOptic: null };

  function sanitizeOwnedCyberware(ids) {
    const valid = new Set(CYBERWARE_UPGRADES.map((u) => u.id));
    const out = [];
    for (const id of Array.isArray(ids) ? ids : []) {
      if (valid.has(id) && !out.includes(id)) out.push(id);
    }
    return out;
  }

  function getCyberwareModifiers() {
    const owned = playerAvatar.ownedCyberware;
    const has = (id) => owned.has(id);
    return {
      sprintMult: has('cw-reflex') ? 1.2 : 1,
      dodgeSpeedMult: has('cw-reflex') ? 1.2 : 1,
      slideSpeedMult: has('cw-reflex') ? 1.2 : 1,
      maxArmorBonus: has('cw-subdermal') ? 35 : 0,
      witnessRadiusMult: has('cw-optic') ? 1.28 : 1,
      witnessLosBonus: has('cw-optic') ? 6 : 0,
      turboRechargeMult: has('cw-capacitor') ? 1.25 : 1,
      abilityRechargeMult: has('cw-capacitor') ? 1.25 : 1,
    };
  }

  function applyCyberwareVisuals(ownedIds = null) {
    const ids = ownedIds == null
      ? [...playerAvatar.ownedCyberware]
      : sanitizeOwnedCyberware(ownedIds);
    playerAvatar.ownedCyberware = new Set(ids);
    let layer = cyberwareNodes.layer;
    if (!layer) {
      layer = scene.getTransformNodeByName('avatar-cyberware-layer');
      if (!layer) {
        layer = new BABYLON.TransformNode('avatar-cyberware-layer', scene);
        layer.parent = playerAvatar.root;
      }
      cyberwareNodes.layer = layer;
    }
    for (const child of [...layer.getChildren()]) child.dispose();
    cyberwareNodes.parts = {};
    const mkPart = (name, mat, x, y, z, w, h, d) => {
      const p = boxInst(mat, layer, x, y, z, w, h, d);
      p.name = name;
      cyberwareNodes.parts[name] = p;
      return p;
    };
    if (ids.includes('cw-reflex')) {
      mkPart('cw-reflex-spine', cyberGlowMat, 0, 1.05, -0.19, 0.08, 0.55, 0.06);
      mkPart('cw-reflex-neck', cyberChromeMat, 0, 1.52, -0.12, 0.22, 0.05, 0.08);
    }
    if (ids.includes('cw-subdermal')) {
      mkPart('cw-subdermal-l', cyberChromeMat, -0.22, 1.12, 0.14, 0.06, 0.42, 0.04);
      mkPart('cw-subdermal-r', cyberChromeMat, 0.22, 1.12, 0.14, 0.06, 0.42, 0.04);
      mkPart('cw-subdermal-core', cyberPulseMat, 0, 1.08, 0.16, 0.18, 0.22, 0.05);
    }
    if (ids.includes('cw-optic')) {
      mkPart('cw-optic-rim', cyberGlowMat, 0, 1.72, 0.20, 0.38, 0.13, 0.08);
      mkPart('cw-optic-scan', playerVisor, 0, 1.73, 0.22, 0.28, 0.04, 0.02);
    }
    if (ids.includes('cw-capacitor')) {
      mkPart('cw-cap-hip', cyberPulseMat, -0.28, 0.92, -0.18, 0.14, 0.22, 0.10);
      mkPart('cw-cap-cable', cyberChromeMat, -0.26, 1.02, -0.14, 0.05, 0.35, 0.05);
    }
    if (cyberwareNodes.fpOptic) {
      try { cyberwareNodes.fpOptic.dispose(); } catch { /* disposed */ }
      cyberwareNodes.fpOptic = null;
    }
    if (ids.includes('cw-optic') && firstPersonRig?.gun) {
      const bracket = BABYLON.MeshBuilder.CreateBox('fp-cw-optic', { width: 0.16, height: 0.05, depth: 0.03 }, scene);
      bracket.material = cyberGlowMat;
      bracket.parent = firstPersonRig.gun;
      bracket.position.set(0, 0.09, 0.18);
      bracket.isPickable = false;
      cyberwareNodes.fpOptic = bracket;
    }
    playerAvatar.cyberwareIds = ids.slice();
    return ids;
  }

  function setOwnedCyberware(ids) {
    return applyCyberwareVisuals(ids);
  }

  function getOwnedCyberware() {
    return [...playerAvatar.ownedCyberware];
  }

  function hasCyberware(id) {
    return playerAvatar.ownedCyberware.has(id);
  }

  function describeCyberwareBuild() {
    const owned = getOwnedCyberware();
    if (!owned.length) {
      return { count: 0, text: 'Baseline chrome — no cyberware installed.', mods: getCyberwareModifiers() };
    }
    const names = owned.map((cid) => CYBERWARE_UPGRADES.find((u) => u.id === cid)?.name || cid);
    return { count: owned.length, text: names.join(' · '), mods: getCyberwareModifiers() };
  }

  function updateCyberwareAnim(t, dt) {
    const parts = cyberwareNodes.parts;
    if (parts['cw-optic-scan']) {
      const pulse = 0.85 + Math.sin(t * 5.5) * 0.15;
      parts['cw-optic-scan'].scaling.y = 0.04 * pulse;
    }
    if (parts['cw-cap-hip']) {
      const pulse = 0.9 + Math.sin(t * 3.2 + 1.1) * 0.1;
      parts['cw-cap-hip'].scaling.set(pulse, pulse, pulse);
    }
    if (parts['cw-reflex-spine']) {
      cyberGlowMat.emissiveColor.set(0.22 + Math.sin(t * 4) * 0.06, 0.95, 1.0);
    }
    if (cyberwareNodes.fpOptic) {
      cyberwareNodes.fpOptic.scaling.y = 0.9 + Math.sin(t * 6) * 0.12;
    }
    void dt;
  }

  applyCyberwareVisuals([]);

  const SILENCED_WEAPON_INDICES = new Set([1]); // Pulse Pistol
  function getWeaponNoiseRadius(weaponIdx) {
    if (weaponIdx === 0) return 5;
    if (SILENCED_WEAPON_INDICES.has(weaponIdx)) return 4.5;
    return 24;
  }

  function refreshGunRig(mount, oldRig, gunId, rgb, slotMap) {
    disposeRig(oldRig);
    if (!gunId) return null;
    const built = buildGun(gunKit, gunId, rgb);
    built.root.parent = mount;
    const att = buildAttachments(gunKit, gunId, rgb);
    att.root.parent = built.root;
    const rig = { ...built, att, kit: gunKit };
    applyGunAttachments(rig, gunId, slotMap, rgb);
    return rig;
  }
  function seatFlashAtTip(flash, rig, slotMap) {
    if (!flash || !rig?.tip) return;
    flash.parent = rig.root;
    const z = (rig.tip.long || slotMap?.muzzle === 'extended-barrel') ? rig.tip.longZ : rig.tip.z;
    flash.position.set(rig.tip.x, rig.tip.y, z + 0.06);
  }
  function setPlayerWeaponVisual(weaponIdx, rgb, slotMap = {}, gunId = null) {
    playerAvatar.currentWeaponIdx = weaponIdx;
    playerAvatar.isSilenced = SILENCED_WEAPON_INDICES.has(weaponIdx);
    const isMelee = weaponIdx === 0;
    const item = gunItemByIdx(weaponIdx);
    const gid = gunId || (item && item.id) || 'pulse';
    tpGun = refreshGunRig(weaponMesh, tpGun, isMelee ? null : gid, rgb, slotMap);
    fpGunRig = refreshGunRig(fpGunModel, fpGunRig, isMelee ? null : gid, rgb, slotMap);
    if (tpGun) seatFlashAtTip(muzzleFlash, tpGun, slotMap);
    if (fpGunRig) seatFlashAtTip(fpFlash, fpGunRig, slotMap);
    weaponMesh.setEnabled(!isMelee);
    if (typeof firstPersonRig !== 'undefined' && firstPersonRig.gun) firstPersonRig.gun.setEnabled(!isMelee);
    if (rgb) {
      weaponGlowMat.diffuseColor.set(rgb[0], rgb[1], rgb[2]);
      weaponGlowMat.emissiveColor.set(rgb[0], rgb[1], rgb[2]);
    }
  }

  function triggerPlayerAttackAnim(isMelee, kick = 0.22, opts = {}) {
    // First-person viewmodel feedback (mirrors the third-person flash/recoil).
    const fpKick = (amount) => {
      if (typeof firstPersonRig === 'undefined' || !firstPersonRig) return;
      firstPersonRig.kick = Math.min(0.35, firstPersonRig.kick + amount);
    };
    const fpFlash = (silenced) => {
      if (typeof firstPersonRig === 'undefined' || !firstPersonRig || !firstPersonRig.flash) return;
      firstPersonRig.flash.setEnabled(true);
      firstPersonRig.flashT = silenced ? 0.03 : 0.06;
    };
    if (isMelee) {
      playerAvatar.comboStep = playerAvatar.comboTimer > 0 ? (playerAvatar.comboStep + 1) % 3 : 0;
      playerAvatar.comboTimer = 0.75;
      playerAvatar.punchTimer = playerAvatar.comboStep === 2 ? 0.32 : 0.24;
      fpKick(0.12);
      return playerAvatar.comboStep;
    } else {
      const silenced = opts.isSilenced ?? playerAvatar.isSilenced;
      playerAvatar.recoil = Math.min(0.45, playerAvatar.recoil + (silenced ? kick * 0.45 : kick));
      if (playerAvatar.muzzleFlash) {
        playerAvatar.muzzleFlash.setEnabled(true);
        playerAvatar.muzzleFlash.scaling.setAll(silenced ? 0.45 : 1.0);
        playerAvatar.muzzleTimer = silenced ? 0.03 : 0.06;
      }
      fpKick(silenced ? kick * 0.45 : kick);
      fpFlash(silenced);
    }
    return 0;
  }

  function startSlide(dirX = 0, dirZ = 1) {
    if (playerAvatar.slideTimer > 0 || playerAvatar.rollTimer > 0 || playerAvatar.isSwimming) return false;
    const len = Math.hypot(dirX, dirZ) || 1;
    playerAvatar.slideDir = { x: dirX / len, z: dirZ / len };
    const slideMult = getCyberwareModifiers().slideSpeedMult;
    playerAvatar.slideTimer = 0.65 / slideMult;
    playerAvatar.slideDuration = playerAvatar.slideTimer;
    return true;
  }

  function startDodgeRoll(dirX = 0, dirZ = 1) {
    if (playerAvatar.rollTimer > 0 || playerAvatar.isSwimming) return false;
    const len = Math.hypot(dirX, dirZ) || 1;
    playerAvatar.rollDir = { x: dirX / len, z: dirZ / len };
    const dodgeMult = getCyberwareModifiers().dodgeSpeedMult;
    playerAvatar.rollTimer = 0.48 / dodgeMult;
    playerAvatar.rollDuration = playerAvatar.rollTimer;
    playerAvatar.isInvulnerable = true;
    return true;
  }

  function startVaultAnim(style = 'hurdle', duration = 0.42) {
    if (playerAvatar.isSwimming) return false;
    playerAvatar.vaultStyle = style;
    playerAvatar.vaultDuration = Math.max(0.28, duration);
    playerAvatar.vaultTimer = playerAvatar.vaultDuration;
    return true;
  }

  function tryVaultOrMantle(playerPos, forwardX, forwardZ, style = 'hurdle', duration = 0.42) {
    if (playerAvatar.vaultTimer > 0 || playerAvatar.isSwimming) return false;
    if (city?.raycastOcclusion) {
      const origin = new BABYLON.Vector3(playerPos.x, playerPos.y + 0.6, playerPos.z);
      const tgt = new BABYLON.Vector3(playerPos.x + forwardX * 1.6, playerPos.y + 0.6, playerPos.z + forwardZ * 1.6);
      const hit = city.raycastOcclusion(origin, tgt, 0.1, false);
      if (!hit) return false;
    }
    return startVaultAnim(style, duration);
  }

  function poseVault(p, style) {
    const a = playerAvatar;
    a.torso.rotation.y = 0;
    a.armL.rotation.z = 0;
    a.armR.rotation.z = 0;
    const k = Math.sin(p * Math.PI);
    if (style === 'mantle') {
      const reach = p < 0.32 ? p / 0.32 : p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28;
      const pull = p < 0.28 ? 0 : p < 0.78 ? (p - 0.28) / 0.5 : 1;
      a.torso.rotation.x = 0.55 * reach - 0.22 * pull;
      a.armL.rotation.x = -1.85 * reach + 0.4 * pull;
      a.armR.rotation.x = -1.7 * reach + 0.35 * pull;
      a.armL.rotation.z = 0.28 * reach;
      a.armR.rotation.z = -0.22 * reach;
      a.legL.rotation.x = 1.15 * pull * (p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3);
      a.legR.rotation.x = 0.55 * reach + 0.7 * pull * (p < 0.82 ? 1 : 0.2);
      return;
    }
    if (style === 'kong') {
      a.torso.rotation.x = 0.95 * k;
      a.armL.rotation.x = 0.85 * k;
      a.armR.rotation.x = 0.85 * k;
      a.legL.rotation.x = 1.35 * k;
      a.legR.rotation.x = 1.2 * k;
      return;
    }
    if (style === 'lazy') {
      a.torso.rotation.x = 0.32 * k;
      a.torso.rotation.y = 0.42 * k;
      a.armL.rotation.x = -1.55 * k;
      a.armR.rotation.x = 0.45 * k;
      a.armL.rotation.z = 0.35 * k;
      a.legL.rotation.x = 1.05 * k;
      a.legR.rotation.x = -0.35 * k;
      return;
    }
    // Speed hurdle: lead knee + opposite arm, trailing leg snaps through.
    const lead = Math.sin(Math.min(1, p * 1.35) * Math.PI);
    const trail = Math.sin(Math.max(0, p - 0.18) / 0.82 * Math.PI);
    a.torso.rotation.x = 0.38 * k;
    a.torso.rotation.y = -0.28 * lead + 0.18 * trail;
    a.armL.rotation.x = -1.25 * lead;
    a.armR.rotation.x = -0.35 * k + 0.7 * trail;
    a.legL.rotation.x = 1.25 * lead;
    a.legR.rotation.x = -0.55 * lead + 0.95 * trail;
  }

  /**
   * Wire water presence into the player avatar. Cancels vault/slide/roll on enter.
   * @param {boolean} inWater
   * @param {object} [opts]
   * @param {number} [opts.speed] horizontal swim speed for stroke selection
   * @param {string} [opts.style] 'auto'|'freestyle'|'breaststroke'|'float'|'dive'
   * @param {number} [opts.dive] 0..1 dive blend
   * @param {number} [opts.surge] 0..1 surge blend
   */
  function updateSwimState(inWater, opts = {}) {
    const was = playerAvatar.isSwimming;
    playerAvatar.isSwimming = !!inWater;
    if (opts.speed != null) playerAvatar.swimSpeed = opts.speed;
    if (opts.style) playerAvatar.swimStyle = opts.style;
    if (opts.dive != null) playerAvatar.swimDive = opts.dive;
    if (opts.surge != null) playerAvatar.swimSurge = opts.surge;
    if (inWater && !was) {
      playerAvatar.slideTimer = 0;
      playerAvatar.rollTimer = 0;
      playerAvatar.vaultTimer = 0;
      playerAvatar.vaultStyle = null;
      playerAvatar.isInvulnerable = false;
      playerAvatar.torso.rotation.set(0, 0, 0);
      playerAvatar.armL.rotation.set(0, 0, 0);
      playerAvatar.armR.rotation.set(0, 0, 0);
      playerAvatar.legL.rotation.set(0, 0, 0);
      playerAvatar.legR.rotation.set(0, 0, 0);
    }
    if (!inWater && was) {
      playerAvatar.swimDive = 0;
      playerAvatar.swimSurge = 0;
      playerAvatar.swimStyle = 'auto';
    }
  }

  function updatePlayerAvatarAnim(speed, t, dt, isAiming = false) {
    // Landing impact tracking: watch vertical velocity for a hard touchdown,
    // then play a squash-and-recover on the avatar root.
    try {
      const py = playerAvatar.root.position.y;
      const pdt = Math.max(dt, 0.001);
      if (playerAvatar._prevY === undefined) playerAvatar._prevY = py;
      const vy = (playerAvatar._prevY - py) / pdt;
      if (vy > 4) playerAvatar._fallPeak = Math.max(playerAvatar._fallPeak || 0, vy);
      if ((playerAvatar._fallPeak || 0) > 0 && Math.abs(vy) < 1.0) {
        playerAvatar.landT = Math.min(0.35, 0.15 + playerAvatar._fallPeak * 0.02);
        playerAvatar.landDur = playerAvatar.landT;
        playerAvatar._fallPeak = 0;
      }
      playerAvatar._prevY = py;
      if (playerAvatar.landT > 0) {
        playerAvatar.landT = Math.max(0, playerAvatar.landT - dt);
        const k = Math.sin((playerAvatar.landT / (playerAvatar.landDur || 0.28)) * Math.PI);
        playerAvatar.root.scaling.y = 1 - 0.20 * k;
        playerAvatar.root.scaling.x = 1 + 0.07 * k;
        playerAvatar.root.scaling.z = 1 + 0.07 * k;
        if (playerAvatar.landT === 0) playerAvatar.root.scaling.set(1, 1, 1);
      }
      // Locomotion dynamics for the IK rig: accel lean + turn lean.
      const yaw = playerAvatar.root.rotation.y;
      const pAccel = Math.max(-1, Math.min(1, (speed - (playerAvatar._ps ?? 0)) / (pdt * 9)));
      let pTurn = (yaw - (playerAvatar._py ?? yaw)) / pdt;
      pTurn = Math.max(-3, Math.min(3, pTurn));
      playerAvatar._ps = speed;
      playerAvatar._py = yaw;
      playerAvatar._gaitTurn = pTurn;
      playerAvatar._gaitAccel = pAccel;
    } catch { /* cosmetic only */ }
    if (playerAvatar.comboTimer > 0) {
      playerAvatar.comboTimer = Math.max(0, playerAvatar.comboTimer - dt);
      if (playerAvatar.comboTimer === 0) playerAvatar.comboStep = 0;
    }
    if (playerAvatar.slideTimer > 0) {
      playerAvatar.slideTimer = Math.max(0, playerAvatar.slideTimer - dt);
      playerAvatar.torso.rotation.x = -0.65;
      playerAvatar.legL.rotation.x = 1.15;
      playerAvatar.legR.rotation.x = 0.35;
      playerAvatar.armL.rotation.x = 0.6;
      playerAvatar.armR.rotation.x = -0.4;
      return;
    }
    if (playerAvatar.rollTimer > 0) {
      playerAvatar.rollTimer = Math.max(0, playerAvatar.rollTimer - dt);
      const rollDur = playerAvatar.rollDuration || 0.48;
      const prog = Math.max(0, Math.min(1, 1 - playerAvatar.rollTimer / rollDur));
      playerAvatar.torso.rotation.x = prog * Math.PI * 2;
      playerAvatar.legL.rotation.x = 1.1;
      playerAvatar.legR.rotation.x = 1.1;
      if (playerAvatar.rollTimer <= 0) {
        playerAvatar.isInvulnerable = false;
        playerAvatar.torso.rotation.x = 0;
      }
      return;
    }
    if (playerAvatar.vaultTimer > 0) {
      playerAvatar.vaultTimer = Math.max(0, playerAvatar.vaultTimer - dt);
      const dur = playerAvatar.vaultDuration || 0.42;
      const p = 1 - playerAvatar.vaultTimer / dur;
      poseVault(Math.max(0, Math.min(1, p)), playerAvatar.vaultStyle || 'hurdle');
      if (playerAvatar.vaultTimer <= 0) {
        playerAvatar.torso.rotation.set(0, 0, 0);
        playerAvatar.armL.rotation.set(0, 0, 0);
        playerAvatar.armR.rotation.set(0, 0, 0);
        playerAvatar.legL.rotation.set(0, 0, 0);
        playerAvatar.legR.rotation.set(0, 0, 0);
      }
      return;
    }
    if (playerAvatar.isSwimming) {
      const swimSpd = playerAvatar.swimSpeed != null ? playerAvatar.swimSpeed : speed;
      try {
        if (!playerAvatar.animGrafted) {
          playerAvatar.animGrafted = true;
          try { graftFullBodyIK(playerAvatar, BABYLON, scene); } catch { /* ok */ }
          try { graftFace(playerAvatar, BABYLON, scene); } catch { /* ok */ }
        }
        ensureAnim(playerAvatar);
        const style = poseSwim(playerAvatar, swimSpd, t, dt, {
          style: playerAvatar.swimStyle || 'auto',
          dive: playerAvatar.swimDive || 0,
          surge: playerAvatar.swimSurge || 0,
        });
        playerAvatar.swimStyleResolved = style;
        if (playerAvatar.anim) {
          setMood(playerAvatar.anim, swimSpd > 5.5 ? 'alert' : 'neutral');
          updateFace(playerAvatar, playerAvatar.anim, t, dt);
        }
      } catch {
        // Fallback: simple freestyle / tread if poseSwim unavailable.
        if (swimSpd > 0.5) {
          playerAvatar.torso.rotation.x = 1.28;
          playerAvatar.armL.rotation.x = Math.sin(t * 7) * 1.4;
          playerAvatar.armR.rotation.x = Math.sin(t * 7 + Math.PI) * 1.4;
          playerAvatar.legL.rotation.x = Math.sin(t * 9) * 0.6;
          playerAvatar.legR.rotation.x = -Math.sin(t * 9) * 0.6;
        } else {
          playerAvatar.torso.rotation.x = 0.15;
          playerAvatar.armL.rotation.z = 0.45 + Math.sin(t * 3.5) * 0.25;
          playerAvatar.armR.rotation.z = -0.45 - Math.sin(t * 3.5) * 0.25;
          playerAvatar.legL.rotation.x = Math.sin(t * 4) * 0.3;
          playerAvatar.legR.rotation.x = -Math.sin(t * 4) * 0.3;
        }
      }
      if (playerAvatar.muzzleTimer > 0) {
        playerAvatar.muzzleTimer -= dt;
        if (playerAvatar.muzzleTimer <= 0) playerAvatar.muzzleFlash?.setEnabled(false);
      }
      if (playerAvatar.recoil > 0) playerAvatar.recoil = Math.max(0, playerAvatar.recoil - dt * 2.8);
      return;
    }
    playerAvatar.torso.rotation.x = 0;
    animateHumanoid(playerAvatar, speed, t, 0, {
      accel: playerAvatar._gaitAccel || 0,
      turn: playerAvatar._gaitTurn || 0
    });
    // BUILD-16: smooth aim blend (instead of a binary aim snap) + pain face.
    smoothAim(ensureAnim(playerAvatar), isAiming ? 1 : 0, dt);
    if (playerAvatar.recoil > 0.25) setMood(playerAvatar.anim, 'pain');
    else if (playerAvatar.anim?.mood === 'pain' && playerAvatar.recoil <= 0.1) setMood(playerAvatar.anim, 'neutral');
    if (playerAvatar.muzzleTimer > 0) {
      playerAvatar.muzzleTimer -= dt;
      if (playerAvatar.muzzleTimer <= 0) playerAvatar.muzzleFlash?.setEnabled(false);
    }
    if (playerAvatar.recoil > 0) {
      playerAvatar.recoil = Math.max(0, playerAvatar.recoil - dt * 2.8);
    }
    if (playerAvatar.punchTimer > 0) {
      playerAvatar.punchTimer = Math.max(0, playerAvatar.punchTimer - dt);
      const dur = playerAvatar.comboStep === 2 ? 0.32 : 0.24;
      const p = Math.sin((playerAvatar.punchTimer / dur) * Math.PI);
      if (playerAvatar.comboStep === 0) {
        playerAvatar.armR.rotation.x = -1.65 * p;
        playerAvatar.armL.rotation.x = 0.55 * p;
      } else if (playerAvatar.comboStep === 1) {
        playerAvatar.armL.rotation.x = -1.75 * p;
        playerAvatar.armR.rotation.x = 0.45 * p;
        playerAvatar.torso.rotation.y = 0.35 * p;
      } else {
        playerAvatar.armR.rotation.x = -2.25 * p;
        playerAvatar.armL.rotation.x = -0.8 * p;
        playerAvatar.torso.rotation.y = -0.65 * p;
      }
    } else if (weaponMesh.isEnabled()) {
      playerAvatar.torso.rotation.y = 0;
      // Raise gun arm slightly when armed + kick back on recoil (aim blends smoothly)
      const aimBase = -0.75 - (playerAvatar.anim?.aimW ?? (isAiming ? 1 : 0)) * 0.6;
      playerAvatar.armR.rotation.x = aimBase - playerAvatar.recoil * 1.15;
      weaponMesh.position.z = 0.22 - playerAvatar.recoil * 0.32;
    } else {
      playerAvatar.torso.rotation.y = 0;
    }
    try { updateCyberwareAnim(t, dt); } catch { /* visuals optional */ }
  }

  // ---- Earth Civilians (96 walking Neo-DC districts — denser than a tour-bus crowd) ----
  // First 12 are Exodus Protesters around the Washington Spire & LuckyStarShip420 Launchpad
  const civilians = [];
  const protesterSpots = [
    // Washington Spire vigil (0, 0)
    [-14, 15], [14, 15], [-16, -13], [15, -14], [-22, 8], [22, -8],
    // LuckyStarShip420 Launchpad vigil (632, -668)
    [612, -652], [640, -648], [656, -660], [624, -680], [648, -684], [608, -672]
  ];
  const civSpots = [
    // National Mall
    [-65, 16], [-20, 16], [28, 16], [78, 16], [200, 12], [400, 20],
    [-65, -16], [28, -16], [85, -16], [280, -20], [500, -16], [-200, 40],
    // Georgetown / Canal
    [-640, 280], [-720, 400], [-580, 520], [-800, 600], [-680, 700], [-560, 200],
    // K Street / Dupont arcology
    [-200, 520], [40, 520], [200, 560], [400, 600], [-300, 720], [100, 760], [500, 720],
    // Downtown / Union Tech
    [200, 280], [360, 320], [480, 360], [640, 400], [120, 200], [300, 200],
    // Executive / Foggy Bottom / Kennedy
    [-100, 280], [-300, 360], [-200, 400], [-60, 360],
    // Capitol Hill
    [600, 80], [700, 40], [800, 20], [680, -80], [820, -100],
    // Tidal / Navy Yard / Spaceport
    [-200, -280], [-40, -240], [280, -320], [400, -360], [600, -560], [700, -640],
    // South Bank near Pentagon fringe
    [-400, -560], [-200, -580], [200, -600]
  ];

  function attachProtestSign(rig, idx) {
    const signRoot = new BABYLON.TransformNode('protest-sign-' + idx, scene);
    signRoot.parent = rig.armL;
    signRoot.position.set(0, -0.52, 0.08);
    // Counter-rotate so pole & holographic placard stay upright above the shoulder when armL is raised
    signRoot.rotation.x = 2.45;

    boxInst(poleMat, signRoot, 0, 0.56, 0, 0.045, 1.18, 0.045);
    const signMat = holoSignMats[idx % holoSignMats.length];
    const placard = BABYLON.MeshBuilder.CreateBox('holo-placard-' + idx, { width: 1.04, height: 0.54, depth: 0.04 }, scene);
    placard.material = signMat;
    placard.parent = signRoot;
    placard.position.set(0, 1.24, 0);
    placard.isPickable = false;

    // Bright holographic text bars across both faces of the placard
    boxInst(holoBarMat, placard, 0, 0.11, 0, 0.80, 0.06, 0.055);
    boxInst(holoBarMat, placard, -0.06, -0.02, 0, 0.66, 0.05, 0.055);
    boxInst(holoBarMat, placard, 0.04, -0.14, 0, 0.54, 0.045, 0.055);
    return signRoot;
  }

  function getDistrict(x, z) {
    if (x > 500 && z < -480) return 'launchpad';
    if (x < -470 && z > 150) return 'georgetown';
    if (z > 450) return 'kstreet';
    if (z > 150 && x > 80) return 'kstreet';
    if (Math.abs(z) < 150 && x > -200 && x < 500) return 'mall';
    return 'mall';
  }

  /** Prefer sidewalks/plazas: nudge land NPC spawns off asphalt + out of water. */
  function safeLandXZ(x, z, seed = 0) {
    const p = nudgeOffStreet(x, z, city, { seed, maxR: 16, steps: 12 });
    return p;
  }

  for (let i = 0; i < 96; i++) {
    const isProtester = i < protesterSpots.length;
    const base = isProtester ? protesterSpots[i] : civSpots[i % civSpots.length];
    const spreadX = isProtester ? 10 : 36;
    const spreadZ = isProtester ? 10 : 28;
    let x = base[0] + (Math.random() - 0.5) * spreadX;
    let z = base[1] + (Math.random() - 0.5) * spreadZ;
    if (!isProtester) {
      const safe = safeLandXZ(x, z, i * 0.37);
      x = safe.x; z = safe.z;
    }
    const district = getDistrict(x, z);
    // District-specific civilian outfits
    const outfit = isProtester ? exodusOrange
      : district === 'kstreet' ? kStreetSuitMat
      : district === 'georgetown' ? georgetownMat
      : district === 'launchpad' ? (i % 2 === 0 ? exodusOrange : metroGrey)
      : (i % 4 === 3 ? touristMat : civOutfits[i % civOutfits.length]);
    const headGear = isProtester ? 'cap' : (district === 'georgetown' && i % 2 === 0 ? 'cap' : (i % 4 === 3 ? 'hood' : null));
    const gender = Math.random() < 0.5 ? 'f' : 'm';
    const rig = buildHumanoid(outfit, i % 3 === 0 ? playerVisor : null, headGear, 'lite', null, { gender });
    addHumanDetail(rig, {
      skin: skinTones[i % skinTones.length],
      hair: hairMats[(i * 2 + 1) % hairMats.length],
      jacket: outfit,
      pants: pantsMats[i % pantsMats.length],
      accent: i % 3 === 0 ? playerVisor : civOutfits[(i + 1) % civOutfits.length],
      hairStyle: gender === 'f' ? (i % 2 === 0 ? 1 : 2) : (i % 3),
      pack: !isProtester && i % 5 === 0 ? 'backpack' : null,
      hat: headGear != null,
      gender,
      props: rig.props,
    });
    if (!isProtester && i % 6 === 2) {
      boxInst(cyberChromeMat, rig.root, 0.17, 1.71, 0.12, 0.06, 0.05, 0.04);
    }
    const spawnY = (city && typeof city.getSurfaceHeight === 'function')
      ? city.getSurfaceHeight(x, z, 6, 0.55) + 0.12
      : 0.12;
    rig.root.position.set(x, spawnY, z);
    const protestSign = isProtester ? attachProtestSign(rig, i) : null;
    const witnessEye = boxInst(witnessEyeMat, rig.root, 0, 2.35, 0, 0.24, 0.14, 0.14);
    witnessEye.setEnabled(false);
    // Everyone carries a street snack — dropped into the Hypercube loot stream on death.
    const FOOD_CARRY = [
      'apple', 'pear', 'orange', 'lemon', 'banana', 'watermelon', 'grapes', 'strawberry', 'blueberry', 'melon',
      'cherry', 'peach', 'mango', 'pineapple', 'coconut', 'kiwi', 'tomato', 'eggplant', 'avocado', 'broccoli',
      'coffee', 'cucumber', 'pepper', 'honey', 'corn', 'carrot', 'olive', 'garlic', 'soda', 'potato',
      'candy', 'croissant', 'bagel', 'bread', 'baguette', 'pretzel', 'cheese', 'egg', 'friedegg', 'butter',
      'pancake', 'waffle', 'bacon', 'steak', 'poultry', 'meat', 'hotdog', 'burger', 'fries', 'pizza',
      'sandwich', 'taco', 'burrito', 'tamale', 'falafel', 'salad', 'popcorn', 'bento', 'riceball', 'cake',
      'curry', 'ramen', 'spaghetti', 'sushi', 'friedshrimp', 'dumpling', 'icecream', 'doughnut', 'cookie',
    ];
    civilians.push({
      rig,
      witnessEye,
      witnessTimer: 0,
      district,
      pos: new BABYLON.Vector3(x, spawnY, z),
      homePos: isProtester ? new BABYLON.Vector3(base[0], spawnY, base[1]) : null,
      isProtester,
      protestSign,
      rotY: Math.random() * Math.PI * 2,
      speed: isProtester ? (1.4 + Math.random() * 0.8) : district === 'kstreet' ? (2.8 + Math.random() * 1.2) : (2.2 + Math.random() * 1.4),
      crossing: null,
      crossingCooldown: 3 + Math.random() * 14,
      gender,
      voiceSeed: Math.floor(Math.random() * 1000000),
      voiceCd: 5 + Math.random() * 20,
      callTimer: 0,
      callKind: null,
      callNotified: false,
      lastState: 'walk',
      state: 'walk', // 'walk' | 'calm' | 'alert' | 'flee' | 'cower' | 'robbed' | 'calling' | 'down'
      talkHold: false, // street-talk freeze: set while the player talks to this civilian
      timer: 2 + Math.random() * 5,
      hp: 45,
      respawnTimer: 0,
      phase: Math.random() * 6,
      carriedFood: FOOD_CARRY[i % FOOD_CARRY.length],
      rideVehicle: null, // micro mount (vehicleMgr vehicle) when riding
      isSwimmer: false,
      isSwimming: false, // gated each tick via city.isWaterAt (player-style flag)
    });
  }

  // ---- Water civilians (swimsuit + swim state) in Potomac / basin / pool / canal ----
  {
    const slots = allocateSwimmerSlots(SWIMMER_COUNT);
    for (let si = 0; si < slots.length; si++) {
      const slot = slots[si];
      const found = findShallowWaterNear(city, slot, 14);
      if (!found) continue;
      const gender = si % 2 === 0 ? 'f' : 'm';
      const palette = si % SWIM_SUIT_COLORS.length;
      // Male: skin torso + trunks; female: swimsuit top + matching bottoms.
      const topMat = gender === 'm' ? skinTones[si % skinTones.length] : swimSuitTops[palette];
      const botMat = swimSuitBottoms[palette];
      const accentMat = swimSuitTops[(palette + 2) % swimSuitTops.length];
      const rig = buildHumanoid(topMat, null, null, 'swim', botMat, { gender });
      addHumanDetail(rig, {
        skin: skinTones[si % skinTones.length],
        hair: hairMats[(si * 3 + 1) % hairMats.length],
        jacket: gender === 'm' ? accentMat : topMat,
        pants: botMat,
        accent: accentMat,
        hairStyle: gender === 'f' ? (si % 2 === 0 ? 1 : 2) : 0,
        pack: null,
        hat: false,
        swimsuit: true,
        gender,
        barefoot: true,
        props: rig.props,
      });
      // Soften ground shadow in water (still useful for LOD).
      if (rig.shadow) {
        try { rig.shadow.scaling.set(1.1, 1, 1.4); } catch { /* ok */ }
      }
      const sy = waterRootY();
      rig.root.position.set(found.x, sy, found.z);
      const witnessEye = boxInst(witnessEyeMat, rig.root, 0, 2.35, 0, 0.24, 0.14, 0.14);
      witnessEye.setEnabled(false);
      civilians.push({
        rig,
        witnessEye,
        witnessTimer: 0,
        district: 'waterfront',
        pos: new BABYLON.Vector3(found.x, sy, found.z),
        homePos: new BABYLON.Vector3(found.x, sy, found.z),
        isProtester: false,
        protestSign: null,
        rotY: Math.random() * Math.PI * 2,
        speed: 2.0 + Math.random() * 1.2,
        crossing: null,
        crossingCooldown: 999,
        gender,
        voiceSeed: Math.floor(Math.random() * 1000000),
        voiceCd: 8 + Math.random() * 20,
        callTimer: 0,
        callKind: null,
        callNotified: false,
        lastState: 'swim',
        state: 'swim',
        talkHold: false,
        timer: 3 + Math.random() * 5,
        hp: 45,
        respawnTimer: 0,
        phase: Math.random() * 6,
        carriedFood: null,
        rideVehicle: null,
        isSwimmer: true,
        isSwimming: true,
        swimMode: slot.mode,
        swimLapKind: found.lapKind,
        swimShore: found.shore || ((si % 2) * 2 - 1),
        swimPhase: Math.random() * Math.PI * 2,
        swimDir: si % 2 === 0 ? 1 : -1,
        swimRadius: found.lapKind === 'basin' ? (0.68 + (si % 4) * 0.05) : null,
        swimTarget: null,
      });
    }
  }

  // ---- Metro-Sec Enforcers (dynamically active based on Wanted Level 1-5★) ----
  const cops = [];
  for (let i = 0; i < 10; i++) {
    const copGender = Math.random() < 0.5 ? 'f' : 'm';
    const rig = buildHumanoid(copArmor, copVisor, null, 'lite', null, { gender: copGender });
    addHumanDetail(rig, {
      skin: skinTones[i % skinTones.length],
      hair: hairMats[0],
      jacket: copArmor,
      pants: darkPants,
      accent: copVisor,
      hairStyle: 3,
      pack: 'vest',
      gender: copGender,
      props: rig.props,
    });
    rig.root.setEnabled(false);
    // Slice 3: red/blue shoulder strobes reusing the vehicle siren hues, phase offset per cop
    const sx = (rig.props || resolveProps(copGender)).shoulderX;
    const strobeL = boxInst(copStrobeRed, rig.root, -sx, RIG_CONTRACT.shoulderY + 0.10, 0, 0.11, 0.07, 0.12);
    const strobeR = boxInst(copStrobeBlue, rig.root, sx, RIG_CONTRACT.shoulderY + 0.10, 0, 0.11, 0.07, 0.12);
    const visionCone = BABYLON.MeshBuilder.CreateCylinder('cop-vcone-' + i, {
      diameterTop: 0.4, diameterBottom: 7.5, height: 10, tessellation: 12
    }, scene);
    visionCone.material = visionConeMat;
    visionCone.parent = rig.root;
    visionCone.rotation.x = Math.PI / 2;
    visionCone.position.set(0, 0.9, 5.2);
    visionCone.isPickable = false;
    cops.push({
      rig,
      gender: copGender,
      voiceSeed: Math.floor(Math.random() * 1000000),
      voiceCd: 0,
      strobeL,
      strobeR,
      visionCone,
      role: i % 3 === 0 ? 'flank' : 'suppress',
      inCover: false,
      coverTimer: 0,
      pos: new BABYLON.Vector3(0, 0.12, 0),
      rotY: 0,
      active: false,
      role: i < 2 ? 'interceptor' : 'foot',
      targetPos: null,
      hp: 40,
      fireCd: 0.8 + Math.random(),
      phase: i * 1.3
    });
  }

  // ---- Metro-Sec Aerial Pursuit Drones (up to 4, active at Wanted >= 3★) ----
  const drones = [];
  for (let i = 0; i < 4; i++) {
    const root = new BABYLON.TransformNode('metro-drone-' + i, scene);

    const core = BABYLON.MeshBuilder.CreateSphere('drone-core-' + i, { diameter: 1.15, segments: 10 }, scene);
    core.material = droneBodyMat;
    core.parent = root;
    core.scaling.set(1.05, 0.62, 1.15);
    core.isPickable = false;

    const eye = BABYLON.MeshBuilder.CreateSphere('drone-eye-' + i, { diameter: 0.36, segments: 8 }, scene);
    eye.material = droneRingMat;
    eye.parent = root;
    eye.position.set(0, -0.06, 0.56);
    eye.isPickable = false;

    // Side thruster nacelles
    boxInst(droneAccentMat, root, -0.82, 0.02, 0, 0.24, 0.16, 0.58);
    boxInst(droneAccentMat, root, 0.82, 0.02, 0, 0.24, 0.16, 0.58);

    // Rotating glowing scanner ring
    const ring = BABYLON.MeshBuilder.CreateTorus('drone-ring-' + i, { diameter: 2.35, thickness: 0.11, tessellation: 20 }, scene);
    ring.material = droneRingMat;
    ring.parent = root;
    ring.isPickable = false;

    // Subtle downward holographic searchlight cone
    const beam = BABYLON.MeshBuilder.CreateCylinder('drone-beam-' + i, {
      diameterTop: 0.24, diameterBottom: 2.3, height: 4.4, tessellation: 10
    }, scene);
    beam.material = droneBeamMat;
    beam.parent = root;
    beam.position.set(0, -2.35, 0);
    beam.isPickable = false;

    root.setEnabled(false);
    drones.push({
      root,
      rig: { root },
      ring,
      beam,
      pos: new BABYLON.Vector3(0, 6.5, 0),
      rotY: 0,
      active: false,
      isDrone: true,
      hp: 45,
      fireCd: 1.1 + i * 0.4,
      orbitAngle: (i / 4) * Math.PI * 2,
      orbitSpeed: (i % 2 === 0 ? 1 : -1) * (0.62 + i * 0.08),
      orbitRadius: 14 + i * 2.4,
      hoverBaseY: 5.95 + (i % 3) * 0.52,
      phase: i * 1.57
    });
  }

  // ---- City Automatons: bipedal service units, wheeled couriers & utility bots ----
  // Ambient machines that share the streets with civilians: Metro-Sec patrol
  // bipeds, porter bipeds, courier + sweeper wheeled units, hexapod maintenance
  // spiders and a hovering traffic camera. They wander waypoints, never fight.
  const botSteel = mkMat('bot-steel', [0.52, 0.58, 0.66], [0.06, 0.07, 0.09]);
  const botDark = mkMat('bot-dark', [0.10, 0.12, 0.16], [0.02, 0.02, 0.03]);
  const botCyan = mkMat('bot-cyan', [0.2, 0.9, 1.0], [0.2, 0.9, 1.0]);
  const botAmber = mkMat('bot-amber', [1.0, 0.62, 0.12], [1.0, 0.55, 0.10]);
  const botRust = mkMat('bot-rust', [0.72, 0.34, 0.12], [0.20, 0.08, 0.02]);
  const botWhite = mkMat('bot-white', [0.85, 0.87, 0.90], [0.08, 0.08, 0.09]);

  const robots = [];

  function botLimb(mat, parent, x, y, w, h, d) {
    const pivot = new BABYLON.TransformNode('botlimb', scene);
    pivot.parent = parent;
    pivot.position.set(x, y, 0);
    boxInst(mat, pivot, 0, -h * 0.5, 0, w, h, d);
    return pivot;
  }

  function buildBipedBot(shellMat, eyeMat, cargo) {
    const rig = buildHumanoid(shellMat, eyeMat);
    // Antenna fin + glowing chest core mark it as machine, not civilian.
    boxInst(botDark, rig.root, 0.14, 2.02, 0, 0.05, 0.28, 0.05);
    boxInst(eyeMat, rig.root, 0.14, 2.18, 0, 0.09, 0.09, 0.09);
    rig.coreMesh = boxInst(eyeMat, rig.root, 0, 1.18, 0.17, 0.20, 0.20, 0.04);
    if (cargo) boxInst(botDark, rig.root, 0, 1.30, -0.28, 0.48, 0.55, 0.30);
    return rig;
  }

  function buildWheeledBot(bodyMat, stripeMat, wide) {
    const root = new BABYLON.TransformNode('wheeledbot', scene);
    const shadow = boxInst(shadowMat, root, 0, 0.03, 0, 1.0, 0.03, 1.3);
    const w = wide ? 0.95 : 0.62;
    boxInst(bodyMat, root, 0, 0.52, 0, w, 0.5, 1.25);
    boxInst(stripeMat, root, 0, 0.62, 0, w + 0.02, 0.10, 1.27);
    boxInst(botDark, root, 0, 0.86, 0.35, w * 0.7, 0.22, 0.4);
    boxInst(stripeMat, root, 0, 0.88, 0.56, w * 0.5, 0.08, 0.04);
    const wheels = [];
    const wy = 0.30, wz = 0.48, wx = w / 2 + 0.10;
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const wheel = BABYLON.MeshBuilder.CreateCylinder('botwheel', { diameter: 0.6, height: 0.22, tessellation: 12 }, scene);
      wheel.material = botDark;
      wheel.parent = root;
      wheel.position.set(sx * wx, wy, sz * wz);
      wheel.rotation.z = Math.PI / 2;
      wheel.isPickable = false;
      const hub = BABYLON.MeshBuilder.CreateCylinder('bothub', { diameter: 0.22, height: 0.24, tessellation: 8 }, scene);
      hub.material = stripeMat;
      hub.parent = wheel;
      hub.isPickable = false;
      wheels.push(wheel);
    }
    return { root, shadow, wheels };
  }

  function buildSpiderBot() {
    const root = new BABYLON.TransformNode('spiderbot', scene);
    const shadow = boxInst(shadowMat, root, 0, 0.03, 0, 1.2, 0.03, 1.2);
    boxInst(botDark, root, 0, 0.62, 0, 0.55, 0.35, 0.8);
    boxInst(botAmber, root, 0, 0.66, 0.42, 0.30, 0.10, 0.06);
    boxInst(botAmber, root, 0, 0.95, 0, 0.16, 0.16, 0.16);
    const legs = [];
    const rows = [-0.28, 0, 0.28];
    for (const sz of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const pivot = new BABYLON.TransformNode('spiderleg', scene);
        pivot.parent = root;
        pivot.position.set(sz * 0.28, 0.55, rows[k]);
        const leg = boxInst(botSteel, pivot, sz * 0.30, -0.22, 0, 0.09, 0.09, 0.62);
        leg.rotation.y = sz * 0.5;
        // Tripod gait groups: (left 0,2 + right 1) vs (right 0,2 + left 1).
        legs.push({ pivot, grp: (k + (sz < 0 ? 0 : 1)) % 2, baseY: sz * 0.5 });
      }
    }
    return { root, shadow, legs };
  }

  function buildHoverCam() {
    const root = new BABYLON.TransformNode('hovercam', scene);
    const core = BABYLON.MeshBuilder.CreateSphere('hover-core', { diameter: 0.55, segments: 10 }, scene);
    core.material = botSteel;
    core.parent = root;
    core.isPickable = false;
    const eye = BABYLON.MeshBuilder.CreateSphere('hover-eye', { diameter: 0.20, segments: 8 }, scene);
    eye.material = botCyan;
    eye.parent = root;
    eye.position.set(0, 0, 0.26);
    eye.isPickable = false;
    const ring = BABYLON.MeshBuilder.CreateTorus('hover-ring', { diameter: 1.0, thickness: 0.06, tessellation: 16 }, scene);
    ring.material = botDark;
    ring.parent = root;
    ring.rotation.x = Math.PI / 2;
    ring.isPickable = false;
    return { root, ring, eye };
  }

  const ROBOT_DEFS = [
    { kind: 'patrol', speed: 2.6 }, { kind: 'patrol', speed: 2.9 },
    { kind: 'porter', speed: 1.8 }, { kind: 'porter', speed: 2.0 },
    { kind: 'courier', speed: 5.2 }, { kind: 'courier', speed: 5.6 },
    { kind: 'sweeper', speed: 1.4 },
    { kind: 'spider', speed: 3.0 }, { kind: 'spider', speed: 3.3 },
    { kind: 'hovercam', speed: 2.2 }
  ];

  ROBOT_DEFS.forEach((def, i) => {
    const base = civSpots[(i * 5 + 2) % civSpots.length];
    let x = base[0] + 3 + (Math.random() - 0.5) * 10;
    let z = base[1] - 3 + (Math.random() - 0.5) * 10;
    {
      const safe = nudgeOffStreet(x, z, city, { seed: i * 1.1, maxR: 14, steps: 10 });
      x = safe.x; z = safe.z;
    }
    const botY = (city && typeof city.getSurfaceHeight === 'function')
      ? city.getSurfaceHeight(x, z, 6, 0.55) + 0.12
      : 0.12;
    const bot = {
      kind: def.kind,
      speed: def.speed,
      pos: new BABYLON.Vector3(x, botY, z),
      target: null,
      rotY: Math.random() * Math.PI * 2,
      timer: 1 + Math.random() * 3,
      phase: Math.random() * 6,
      wheels: null, legs: null, brush: null, ring: null, bobY: 0
    };
    if (def.kind === 'patrol') {
      bot.rig = buildBipedBot(copArmor, copVisor, false);
    } else if (def.kind === 'porter') {
      bot.rig = buildBipedBot(botWhite, botCyan, true);
    } else if (def.kind === 'courier') {
      const b = buildWheeledBot(botSteel, botCyan, false);
      bot.root = b.root; bot.shadow = b.shadow; bot.wheels = b.wheels;
    } else if (def.kind === 'sweeper') {
      const b = buildWheeledBot(botRust, botAmber, true);
      bot.root = b.root; bot.shadow = b.shadow; bot.wheels = b.wheels;
      const brush = BABYLON.MeshBuilder.CreateCylinder('sweep-brush', { diameter: 0.34, height: 1.1, tessellation: 10 }, scene);
      brush.material = botDark;
      brush.parent = b.root;
      brush.position.set(0, 0.20, 0.85);
      brush.rotation.z = Math.PI / 2;
      brush.isPickable = false;
      bot.brush = brush;
    } else if (def.kind === 'spider') {
      const b = buildSpiderBot();
      bot.root = b.root; bot.shadow = b.shadow; bot.legs = b.legs;
    } else {
      const b = buildHoverCam();
      bot.root = b.root; bot.ring = b.ring; bot.eye = b.eye; bot.bobY = 2.8 + (i % 3) * 0.4;
      bot.pos.y = bot.bobY;
    }
    const root = bot.rig ? bot.rig.root : bot.root;
    root.position.copyFrom(bot.pos);
    root.rotation.y = bot.rotY;
    robots.push(bot);
  });

  function updateRobots(dt, t, playerPos, viewForward = null) {
    const fx = viewForward?.x ?? 0;
    const fz = viewForward?.z ?? 1;
    for (const r of robots) {
      const root = r.rig ? r.rig.root : r.root;
      const dx = r.pos.x - playerPos.x;
      const dz = r.pos.z - playerPos.z;
      const distSq = dx * dx + dz * dz;
      if (r.shadow) r.shadow.setEnabled(distSq < 1600);
      const facing = facingDot(playerPos.x, playerPos.z, fx, fz, r.pos.x, r.pos.z);
      const keep = shouldRenderInView({
        distSq, facing, range: 160, visible: root.isEnabled(),
        keepClose: 70, frontDot: -0.7, keepDot: -0.9, rangeHysteresis: 30,
      });
      if (!keep) { root.setEnabled(false); continue; }
      root.setEnabled(true);
      if (distSq > 3600 && ((aiFrame + ((r.phase * 7) | 0)) & 1) === 0) {
        root.position.copyFrom(r.pos);
        root.rotation.y = r.rotY;
        continue;
      }
      r.timer -= dt;
      const tx = r.target ? r.target.x : r.pos.x;
      const tz = r.target ? r.target.z : r.pos.z;
      const tdx = tx - r.pos.x;
      const tdz = tz - r.pos.z;
      // Servo smoothing: ease speed toward cruise/stop instead of stepping.
      const wantSpd = (!r.target || (tdx * tdx + tdz * tdz < 4) || r.timer <= 0) ? 0 : r.speed;
      r.spd = (r.spd ?? 0) + (wantSpd - (r.spd ?? 0)) * Math.min(1, dt * 3.2);
      const rAccel = Math.max(-1, Math.min(1, (r.spd - (r._ps ?? 0)) / (Math.max(dt, 0.001) * 6)));
      r._ps = r.spd;
      if (!r.target || (tdx * tdx + tdz * tdz < 4) || r.timer <= 0) {
        let nx = r.pos.x + (Math.random() - 0.5) * 110;
        let nz = r.pos.z + (Math.random() - 0.5) * 110;
        nx = Math.max(-900, Math.min(900, nx));
        nz = Math.max(-840, Math.min(840, nz));
        const safe = nudgeOffStreet(nx, nz, city, { seed: r.phase || 0, maxR: 18, steps: 10 });
        r.target = { x: safe.x, z: safe.z };
        r.timer = 6 + Math.random() * 8;
      } else if (r.spd > 0.15) {
        // Shortest-arc steering: curved paths, no snap spins.
        const wantYaw = Math.atan2(tdx, tdz);
        r.rotY = dampAngleKeys(r.rotY, wantYaw, 3.4, dt);
        r.pos.x += Math.sin(r.rotY) * r.spd * dt;
        r.pos.z += Math.cos(r.rotY) * r.spd * dt;
        if (city.resolveCircleCollision(r.pos, 0.6, 1.8) ||
            Math.abs(r.pos.x) > WORLD_BOUNDS.maxX - 14 ||
            Math.abs(r.pos.z) > WORLD_BOUNDS.maxZ - 14 ||
            isIllegalLandFooting(r.pos.x, r.pos.z, city)) {
          r.rotY += Math.PI * 0.75;
          r.target = null;
          if (isIllegalLandFooting(r.pos.x, r.pos.z, city)) {
            const safe = nudgeOffStreet(r.pos.x, r.pos.z, city, { seed: r.phase || 0 });
            r.pos.x = safe.x; r.pos.z = safe.z;
          }
        }
      }
      if (r.kind !== 'hovercam') {
        r.pos.y = floorAt(r.pos.x, r.pos.z, r.pos.y + 0.4) + 0.12;
      }
      const rTurn = Math.max(-3, Math.min(3, (r.rotY - (r._pr ?? r.rotY)) / Math.max(dt, 0.001)));
      r._pr = r.rotY;
      root.position.copyFrom(r.pos);
      root.rotation.y = r.rotY;
      const near = Math.sqrt(distSq) < 60;
      if (r.rig) {
        // Idle servo scan: look around slowly when stopped.
        const idleScan = r.spd < 0.3 ? Math.sin(t * 0.55 + r.phase) * 0.9 : 0;
        if (near) animateHumanoid(r.rig, r.spd, t, r.phase, { accel: rAccel, turn: rTurn + idleScan });
        // Chest core breathes while idle, burns steady at cruise.
        if (r.rig.coreMesh) {
          const pulse = r.spd < 0.3 ? 1 + 0.10 * Math.sin(t * 2.6 + r.phase) : 1.02;
          r.rig.coreMesh.scaling.set(pulse, pulse, 1);
        }
      }
      if (r.wheels) {
        for (const w of r.wheels) w.rotation.x += r.spd * dt * 2.4;
        // Suspension bob + lean into accel and turns.
        root.position.y = r.pos.y + Math.abs(Math.sin(t * 11 + r.phase)) * 0.022 * Math.min(1, r.spd / 3);
        root.rotation.x = -rAccel * 0.05;
        root.rotation.z = -rTurn * 0.06;
      }
      if (r.brush) {
        r.brush.rotation.x += dt * (4 + r.spd * 3);
        root.position.y = r.pos.y + Math.abs(Math.sin(t * 23 + r.phase)) * 0.012;
      }
      if (r.legs) {
        // Alternating tripod gait: lift + swing per group, body sway + bob.
        r.stride = (r.stride || 0) + dt * (1.5 + r.spd * 1.6);
        for (const leg of r.legs) {
          const g = Math.sin(r.stride * 2 + leg.grp * Math.PI);
          leg.pivot.rotation.y = leg.baseY + g * 0.34 * Math.min(1, r.spd / 2);
          leg.pivot.rotation.x = Math.max(0, g) * 0.5 * Math.min(1, r.spd / 2);
        }
        root.rotation.z = Math.sin(r.stride * 2) * 0.035 * Math.min(1, r.spd / 2);
        root.position.y = r.pos.y + Math.abs(Math.sin(r.stride * 2)) * 0.05 * Math.min(1, r.spd / 2);
      }
      if (r.ring) {
        r.ring.rotation.z += dt * (1.2 + r.spd);
        // Bank into turns, sweep the eye, breathe altitude.
        root.rotation.z = -rTurn * 0.12;
        root.rotation.x = Math.min(0.18, r.spd * 0.03);
        root.position.y = r.bobY + Math.sin(t * 1.7 + r.phase) * 0.25 + Math.sin(t * 0.4 + r.phase * 2) * 0.2;
        if (r.eye) r.eye.position.x = Math.sin(t * 0.8 + r.phase) * 0.10;
      }
    }
  }

  let taxiPassenger = null;
  let passengerJob = null;
  let passengerExit = null;

  function passengerDoor(vehicle, passengerPos = null) {
    let x = Math.cos(vehicle.rotY);
    let z = -Math.sin(vehicle.rotY);
    if (passengerPos && (passengerPos.x - vehicle.pos.x) * x + (passengerPos.z - vehicle.pos.z) * z < 0) {
      x = -x;
      z = -z;
    }
    const doorOffset = Math.max(2.1, vehicle.spec.w * 0.5 + 0.75);
    return { x: vehicle.pos.x + x * doorOffset, z: vehicle.pos.z + z * doorOffset, sideX: x, sideZ: z };
  }

  function releaseTaxiPassenger(vehicle) {
    if (!taxiPassenger) return;
    const door = passengerDoor(vehicle);
    taxiPassenger.root.position.set(door.x, vehicle.pos.y, door.z);
    passengerExit = { x: door.x + door.sideX * 6, z: door.z + door.sideZ * 6, remaining: 3.6 };
  }

  function updateTaxiPassenger(dt, t, job, stopped = false) {
    if (!job?.pickup && !passengerExit) {
      taxiPassenger?.root.setEnabled(false);
      passengerJob = null;
      return false;
    }
    if (!taxiPassenger) {
      taxiPassenger = buildHumanoid(civOutfits[2], playerVisor);
      taxiPassenger.root.name = 'cyber-cab-passenger';
    }
    const { root } = taxiPassenger;
    const pos = root.position;
    if (job?.pickup && passengerJob !== job) {
      passengerJob = job;
      passengerExit = null;
      pos.set(job.spot.x + 2.8, 0.12, job.spot.z - 1.8);
      city.resolveCircleCollision(pos, 0.48, 1.8);
    }
    const target = job?.pickup && stopped ? passengerDoor(job.vehicle, pos) : passengerExit;
    // Slice 3: pickup civ waits facing the cab, then embarks via the door target once stopped
    if (job?.pickup && !stopped && job.vehicle) {
      root.rotation.y = Math.atan2(job.vehicle.pos.x - pos.x, job.vehicle.pos.z - pos.z);
    }
    let speed = 0;
    let reached = false;
    if (target) {
      const dx = target.x - pos.x;
      const dz = target.z - pos.z;
      const distance = Math.hypot(dx, dz);
      reached = distance < 1.4;
      if (!reached) {
        speed = passengerExit ? 2.6 : 4.6;
        root.rotation.y = Math.atan2(dx, dz);
        const travel = Math.min(distance, speed * dt);
        pos.x += dx / distance * travel;
        pos.z += dz / distance * travel;
        city.resolveCircleCollision(pos, 0.48, 1.8);
      }
    }
    const surface = city.getSurfaceHeight(pos.x, pos.z, pos.y + 0.35, 0.45);
    pos.y = surface + 0.12;
    if (passengerExit) {
      passengerExit.remaining -= dt;
      if (reached || passengerExit.remaining <= 0) passengerExit = null;
    }
    root.setEnabled(!!job?.pickup || !!passengerExit);
    animateHumanoid(taxiPassenger, speed, t);
    if (!job) passengerJob = null;
    return stopped && reached;
  }

  function applyHitFlinch(entity, dirX, dirZ, force = 6.5) {
    entity.flinchTimer = 0.22;
    entity.knockX = dirX * force;
    entity.knockZ = dirZ * force;
    // Snap torso/arms into a pain recoil so hits read before the knock slides.
    if (entity.rig) {
      try {
        if (entity.rig.torso) entity.rig.torso.rotation.x = -0.35;
        if (entity.rig.armL) entity.rig.armL.rotation.x = -1.1;
        if (entity.rig.armR) entity.rig.armR.rotation.x = -0.85;
      } catch (e) { /* disposed */ }
    }
  }

  function knockDownCivilian(civ, dirX, dirZ, time) {
    if (civ.knockedDownAt != null) return;
    civ.knockedDownAt = time;
    civ.rotY = Math.atan2(-dirX, -dirZ);
    setCivState(civ, 'flee', 8);
  }

  function floorAt(x, z, y = 2) {
    if (city && typeof city.getSurfaceHeight === 'function') {
      return city.getSurfaceHeight(x, z, y, 0.35);
    }
    return 0.12;
  }

  function entityInWater(ent) {
    try {
      return !!(city?.isWaterAt && city.isWaterAt(ent.pos.x, ent.pos.z).inWater);
    } catch { return false; }
  }

  function waterInfoAt(ent) {
    try {
      return city?.isWaterAt?.(ent.pos.x, ent.pos.z) || null;
    } catch { return null; }
  }

  /** Snap an on-foot entity to terrain and apply mild slope lean along facing.
   *  Swimmers / anyone still in water stay on water-surface Y — never lakebed snap. */
  function plantFeet(ent, footClear = 0.12, lean = true) {
    if (!ent?.pos) return;
    if (ent.isSwimming || (ent.isSwimmer && (ent.state === 'swim' || entityInWater(ent)))) {
      ent.pos.y = waterRootY(waterInfoAt(ent));
      return;
    }
    const fy = floorAt(ent.pos.x, ent.pos.z, (ent.pos.y || 2) + 0.5);
    ent.pos.y = fy + footClear;
    if (!lean || !ent.rig?.root) return;
    try {
      const slope = terrainSlope(ent.pos.x, ent.pos.z, 1.6);
      const along = slope.gx * Math.sin(ent.rotY || 0) + slope.gz * Math.cos(ent.rotY || 0);
      if (!(ent.flinchTimer > 0)) ent.rig.root.rotation.x = -along * 0.42;
    } catch { /* analytic slope optional */ }
  }

  // ---- NPC microvehicle riders (bikes / scoots / boards / hover) ----
  // Needs vehicleMgr.spawnVehicle; bind via bindVehicleManager or ctx.vehicleMgr.
  let vehicleMgrRef = null;
  let microRidersSeeded = false;

  function bindVehicleManager(mgr) {
    vehicleMgrRef = mgr || null;
    if (vehicleMgrRef && !microRidersSeeded) seedCivilianMicroRiders();
  }

  function dismountMicro(civ, opts = {}) {
    if (!civ) return;
    const v = civ.rideVehicle;
    if (v) {
      if (v.driverEntity === civ) v.driverEntity = null;
      if (v.driver && v.driver !== 'player') {
        v.driver = null;
        v.ai = false;
        v.occupied = false;
        v.engineOn = false;
        v.speed = 0;
        if (v.vel) v.vel.set(0, 0, 0);
      }
      // Park the orphaned micro curb-side so the player can still steal it.
      if (v.pos && civ.pos) {
        const side = Math.cos(v.rotY || 0);
        const fwd = -Math.sin(v.rotY || 0);
        v.pos.x = civ.pos.x + side * 1.4;
        v.pos.z = civ.pos.z + fwd * 1.4;
        try {
          v.pos.y = floorAt(v.pos.x, v.pos.z, v.pos.y || 2) + 0.2;
          v.root?.position?.copyFrom?.(v.pos);
        } catch { /* disposed */ }
      }
    }
    civ.rideVehicle = null;
    if (opts.cower) cowerCivilian(civ, opts.cowerDur ?? 6);
    else if (opts.flee) setCivState(civ, 'flee', opts.fleeDur ?? 7);
    if (civ.pos) {
      plantFeet(civ);
      try {
        civ.rig?.root?.setEnabled?.(true);
        civ.rig?.root?.position?.copyFrom?.(civ.pos);
      } catch { /* disposed */ }
    }
  }

  function mountCivilianOnMicro(civ, typeId = null) {
    if (!vehicleMgrRef?.spawnVehicle || !civ?.pos || civ.isProtester || civ.rideVehicle) return null;
    const id = typeId || pickMicroType((civ.voiceSeed || 0) / 1e6);
    const rotY = civ.rotY || 0;
    let v = null;
    try {
      v = vehicleMgrRef.spawnVehicle(id, civ.pos.x, civ.pos.z, rotY, true, null, {
        driverEntity: civ,
        occupied: true,
        engineOn: true
      });
    } catch { return null; }
    if (!v || !v.spec?.isMicro) {
      // Non-micro fallback should not keep a car with a ped driverEntity.
      if (v) {
        v.driverEntity = null;
        v.ai = false;
        v.occupied = false;
      }
      return null;
    }
    v.driver = 'ai';
    v.ai = true;
    v.occupied = true;
    v.engineOn = true;
    v.driverEntity = civ;
    if (v.micro) v.micro.mountT = 0.35;
    // Nudge onto a curb-ish offset so boards/scoots aren't dead-center traffic.
    try {
      const curb = 3.2 + (civ.voiceSeed % 5) * 0.35;
      v.pos.x += Math.cos(rotY) * curb * 0.35;
      v.pos.z += -Math.sin(rotY) * curb * 0.35;
      v.pos.y = floorAt(v.pos.x, v.pos.z, 4) + 0.2;
      v.root?.position?.copyFrom?.(v.pos);
    } catch { /* ok */ }
    civ.rideVehicle = v;
    civ.crossing = null;
    civ.state = 'walk';
    return v;
  }

  function seedCivilianMicroRiders() {
    if (microRidersSeeded || !vehicleMgrRef?.spawnVehicle) return;
    microRidersSeeded = true;
    const walkers = civilians.filter((c) => !c.isProtester && !c.isSwimmer && c.state === 'walk' && !c.rideVehicle);
    const want = Math.max(1, Math.floor(walkers.length * MICRO_CIVILIAN_FRACTION));
    // Spread picks across the list so districts stay mixed.
    const step = Math.max(1, Math.floor(walkers.length / want));
    let mounted = 0;
    for (let i = 0; i < walkers.length && mounted < want; i += step) {
      if (mountCivilianOnMicro(walkers[i])) mounted++;
    }
  }

  /** Kick off Verlet ragdoll on kill (replaces staged death as the live corpse). */
  function beginRagdoll(entity, dirX = 0, dirZ = -1, force = 14) {
    if (!entity?.pos || !entity.rig) return null;
    entity.knockedDownAt = null;
    entity.knockX = dirX * force * 0.35;
    entity.knockZ = dirZ * force * 0.35;
    entity.flinchTimer = 0.18;
    entity.corpseTimer = Math.max(entity.corpseTimer || 0, 14);
    entity.rig.root.setEnabled(true);
    // Seed a short staged pose so limbs aren't T-pose on the first physics frame.
    try { startDeath(ensureAnim(entity.rig), dirX, dirZ); } catch { /* ok */ }
    return startEntityRagdoll(entity, dirX, dirZ, force);
  }

  /** Apply shot/melee impulse to an already-dead body (creates ragdoll if needed). */
  function impulseCorpse(entity, dirX = 0, dirZ = -1, force = 11, hitY = null, hitX = null, hitZ = null) {
    if (!entity?.pos) return;
    entity.corpseTimer = Math.max(entity.corpseTimer || 0, 8);
    if (!entity.ragdoll?.active) {
      beginRagdoll(entity, dirX, dirZ, Math.max(force, 9));
      return;
    }
    impulseRagdoll(
      entity.ragdoll,
      hitY ?? (entity.pos.y + 0.55),
      dirX,
      dirZ,
      force,
      hitX ?? entity.pos.x,
      hitZ ?? entity.pos.z
    );
    entity.rig?.root?.setEnabled(true);
  }

  function stepRagdollPhysics(entity, dt) {
    if (!entity?.ragdoll?.active) return false;
    const vehicle = entity.ragdoll.impactVehicle;
    const vehicleSurface = vehicle ? vehicleRagdollSurface(vehicle) : null;
    updateRagdoll(entity, dt, (x, z, y) => {
      const ground = floorAt(x, z, y);
      if (!vehicleSurface) return ground;
      const body = vehicleSurface(x, z);
      return body <= y + 1.35 ? Math.max(ground, body) : ground;
    });
    return true;
  }

  let diplomaticImmunity = false;
  function setDiplomaticImmunity(active) {
    diplomaticImmunity = !!active;
  }

  // 12-weapon + party arsenal synergy system
  function applyWeaponSynergy(entity, weaponName, sourcePos = null) {
    if (!entity || !entity.pos) return null;
    if (!entity.effects) entity.effects = {};
    const key = String(weaponName || '').toLowerCase();
    let synergy = null;
    if (key.includes('bubble')) {
      entity.effects.bubble = 4.0;
      if (entity.effects.disco > 0) { entity.effects.partyFloat = 4.5; synergy = 'party-float'; }
    } else if (key.includes('disco')) {
      entity.effects.disco = 5.0;
      if (entity.effects.bubble > 0) { entity.effects.partyFloat = 4.5; synergy = 'party-float'; }
    } else if (key.includes('boomerang')) {
      entity.effects.boomerang = 2.5;
    } else if (key.includes('pogo')) {
      entity.effects.pogo = 3.0;
      entity.velY = 9.5;
    } else if (key.includes('confetti')) {
      entity.effects.confetti = 3.5;
      if (entity.effects.glitch > 0) { entity.effects.systemCrash = 4.0; synergy = 'system-crash'; }
    } else if (key.includes('moonball')) {
      entity.effects.moonball = 4.0;
      if (sourcePos) {
        const dx = entity.pos.x - sourcePos.x;
        const dz = entity.pos.z - sourcePos.z;
        const len = Math.hypot(dx, dz) || 1;
        applyHitFlinch(entity, dx / len, dz / len, 12.0);
      }
    } else if (key.includes('glitch')) {
      entity.effects.glitch = 4.0;
      if (entity.effects.confetti > 0) { entity.effects.systemCrash = 4.0; synergy = 'system-crash'; }
    }
    return synergy;
  }

  function updateEntityEffects(entity, dt, t) {
    const fx = entity.effects;
    if (!fx) return false;
    let disabled = false;
    for (const k of Object.keys(fx)) {
      if (fx[k] > 0) fx[k] = Math.max(0, fx[k] - dt);
    }
    if (fx.bubble > 0 || fx.partyFloat > 0) {
      entity.pos.y = Math.max(entity.pos.y, 1.4 + Math.sin(t * 3.5 + (entity.phase || 0)) * 0.45);
      disabled = true;
    }
    if (fx.disco > 0 || fx.partyFloat > 0) {
      if (entity.rig) {
        entity.rig.armL.rotation.z = 0.8 + Math.sin(t * 10) * 0.6;
        entity.rig.armR.rotation.z = -0.8 - Math.sin(t * 10) * 0.6;
        entity.rig.torso.rotation.y = Math.sin(t * 6) * 0.4;
      }
      disabled = true;
    }
    if (fx.pogo > 0) {
      entity.pos.y = 0.12 + Math.abs(Math.sin(t * 7 + (entity.phase || 0))) * 2.4;
    }
    if (fx.glitch > 0 || fx.systemCrash > 0) {
      entity.rotY += (Math.random() - 0.5) * 14 * dt;
      disabled = true;
    }
    if (fx.confetti > 0 || fx.boomerang > 0) {
      disabled = true;
    }
    return disabled;
  }

  // Slice 3 crime + witness memory: gunfire/impacts are reported, cops confirm by LOS within 6s
  const recentCrimes = [];
  let lastNoiseEvent = null;
  // Diet: witness LOS scan runs every 3rd frame; far ambient peds tick every 2nd.
  let witnessStagger = 0;
  let aiFrame = 0;
  let ambTimer = 0;
  let copSpawnTimer = 0;
  let heatElapsed = 0;

  /** Debug/harness: pretend heat has already been live for `seconds` so spawns arm sooner. */
  function accelerateHeatResponse(seconds = 8) {
    heatElapsed = Math.max(heatElapsed, Number(seconds) || 0);
    copSpawnTimer = 0;
  }
  // Live spawn-gate readout for the debug census (tuning aid, no gameplay use).
  const spawnDbg = { heatElapsed: 0, desired: 0, firstDelay: 0, ready: false, active: 0, timer: 0, wanted: 0 };

  function reportCrime(x, z, kind = 'gunfire') {
    recentCrimes.push({ x, z, kind, age: 0, reported: false });
    if (recentCrimes.length > 12) recentCrimes.shift();
  }

  function alertCivilians(origin, radius = 26, kind = 'disturbance') {
    const rSq = radius * radius;
    for (const c of civilians) {
      if (c.state === 'down' || c.state === 'calling') continue;
      const adx = c.pos.x - origin.x;
      const adz = c.pos.z - origin.z;
      if (adx * adx + adz * adz < rSq) {
        if (c.rideVehicle) dismountMicro(c);
        c.crossing = null;
        c.state = 'flee';
        c.timer = 6 + Math.random() * 4;
        c.witnessTimer = 4.5;
      }
    }
    reportCrime(origin.x, origin.z, kind);
  }

  function hasLos(ax, az, bx, bz) {
    if (!city.raycastOcclusion) return true;
    try {
      const eye = new BABYLON.Vector3(ax, 1.6, az);
      const tgt = new BABYLON.Vector3(bx, 1.2, bz);
      const hit = city.raycastOcclusion(eye, tgt, 0.1, false);
      return !hit || BABYLON.Vector3.DistanceSquared(tgt, hit) <= 0.01;
    } catch { return true; }
  }

  // Phone-call witness system: up to 2 nearest civilians with line-of-sight to
  // the crime stop to phone it in (state 'calling', 15s to silence them).
  // Kill them — or make sure nobody sees — and the cops never learn.
  // Everyone else panics and flees.
  function witnessCrime(x, z, kind = 'crime', radius = 38) {
    reportCrime(x, z, kind);
    const cw = getCyberwareModifiers();
    const witnessReach = radius * cw.witnessRadiusMult + cw.witnessLosBonus;
    let activeCallers = 0;
    for (const c of civilians) if (c.state === 'calling' && c.callTimer > 0) activeCallers++;
    const maxNew = Math.max(0, 2 - activeCallers);
    const cands = [];
    const rSq = witnessReach * witnessReach;
    for (const c of civilians) {
      if (c.state === 'down' || c.state === 'calling') continue;
      const wdx = c.pos.x - x;
      const wdz = c.pos.z - z;
      const dSq = wdx * wdx + wdz * wdz;
      if (dSq > rSq) continue;
      cands.push({ c, d: dSq });
    }
    cands.sort((a, b) => a.d - b.d);
    let callers = 0;
    for (const { c } of cands) {
      if (callers < maxNew && hasLos(c.pos.x, c.pos.z, x, z)) {
        c.crossing = null;
        c.state = 'calling';
        c.timer = 999;
        c.callTimer = 15; // 15s to silence the witness before the call goes out
        c.callKind = kind;
        c.callNotified = false;
        c.phoneChatter = 1.5;
        if (c.witnessEye) c.witnessEye.setEnabled(true);
        callers++;
      } else {
        c.crossing = null;
        c.state = 'flee';
        c.timer = 6 + Math.random() * 4;
        c.witnessTimer = 4.5;
      }
    }
  }

  function setCivState(civ, next, dur = 6) {
    if (!civ || civ.state === 'down') return;
    civ.crossing = null;
    civ.state = next;
    civ.timer = dur;
  }

  function cowerCivilian(civ, dur = 6) { setCivState(civ, 'cower', dur); }
  function robCivilian(civ, dur = 8) { setCivState(civ, 'robbed', dur); }

  // Slice 3 driver APIs: hijack victims cower 6s then flee via the cower state machine
  function ejectDriver(ent, vehicle = null) {
    if (ent?.rideVehicle) {
      dismountMicro(ent, { cower: true, cowerDur: 6 });
      return ent;
    }
    if (vehicle && vehicle.driverEntity === ent) vehicle.driverEntity = null;
    if (vehicle && vehicle.driver && vehicle.driver !== 'player') vehicle.driver = null;
    if (ent && ent.pos) {
      const door = vehicle && vehicle.pos
        ? { x: vehicle.pos.x + 2.1, z: vehicle.pos.z + 1.2 }
        : { x: ent.pos.x, z: ent.pos.z };
      const y = floorAt(door.x, door.z, (vehicle?.pos?.y ?? ent.pos.y) + 0.5) + 0.12;
      ent.pos.set(door.x, y, door.z);
      try { ent.rig?.root?.position?.copyFrom?.(ent.pos); } catch (e) { /* headless */ }
      try { ent.rig?.root?.setEnabled?.(true); } catch (e) { /* headless */ }
      cowerCivilian(ent, 6);
    }
    return ent;
  }

  function spawnDriver(vehicle, outfit = null) {
    const gender = Math.random() < 0.5 ? 'f' : 'm';
    const rig = buildHumanoid(outfit || metroGrey, null, 'hood', 'lite', null, { gender });
    const sx = vehicle?.pos ? vehicle.pos.x + 2.1 : 0;
    const sz = vehicle?.pos ? vehicle.pos.z + 1.2 : 0;
    const sy = floorAt(sx, sz, (vehicle?.pos?.y ?? 2) + 0.5) + 0.12;
    rig.root.position.set(sx, sy, sz);
    const civ = {
      rig,
      gender,
      voiceSeed: Math.floor(Math.random() * 1000000),
      voiceCd: 8 + Math.random() * 15,
      callTimer: 0,
      callKind: null,
      callNotified: false,
      lastState: 'walk',
      pos: new BABYLON.Vector3(sx, sy, sz),
      homePos: null,
      isProtester: false,
      protestSign: null,
      rotY: Math.random() * Math.PI * 2,
      speed: 2.2 + Math.random() * 1.4,
      crossing: null,
      crossingCooldown: 5,
      state: 'walk',
      talkHold: false, // street-talk freeze: set while the player talks to this civilian
      timer: 3,
      hp: 45,
      respawnTimer: 0,
      phase: Math.random() * 6,
      rideVehicle: null
    };
    civilians.push(civ);
    return civ;
  }

  function ejectPassenger(vehicle, playerPos, time) {
    const door = passengerDoor(vehicle);
    const passenger = spawnDriver(vehicle, civOutfits[2]);
    passenger.pos.set(door.x, city.getSurfaceHeight(door.x, door.z, vehicle.pos.y, 0.45) + 0.12, door.z);
    city.resolveCircleCollision(passenger.pos, 0.48, 1.8);
    passenger.rig.root.position.copyFrom(passenger.pos);
    passenger.rotY = Math.atan2(passenger.pos.x - playerPos.x, passenger.pos.z - playerPos.z);
    passenger.rig.root.rotation.y = passenger.rotY;
    passenger.exitExpiresAt = time + 20;
    setCivState(passenger, 'flee', 8);
  }

  function setCopTarget(cop, target) {
    if (!cop) return;
    cop.targetPos = target ? { x: target.x, z: target.z } : null;
  }

  // Shared Metro-Sec deployment: wake an inactive cop at (x, z). Returns the
  // cop or null when the whole squad is already committed (incl. corpses).
  function deployCop(cop, x, z, hp, shout) {
    if (!cop) return null;
    clearRagdoll(cop);
    const safe = safeLandXZ(x, z, (cop.phase || 0) + hp * 0.01);
    cop.pos.set(safe.x, floorAt(safe.x, safe.z, 6) + 0.12, safe.z);
    cop.hp = hp;
    cop.active = true;
    cop.corpseTimer = 0;
    cop.fireCd = Math.max(cop.fireCd || 0, 0.9); // beat before the first shot
    resetAnim(cop.rig, cop.rig.anim);
    cop.rig.root.rotation.x = 0;
    cop.rig.root.rotation.z = 0;
    cop.rig.root.setEnabled(true);
    cop.rig.root.position.copyFrom(cop.pos);
    if ((cop.voiceCd || 0) <= 0 && typeof shout === 'function') {
      cop.voiceCd = 30;
      shout(cop);
    }
    return cop;
  }

  // Dismount target: an interceptor driver getting out next to their car.
  // Prefers a fully recycled unit so fresh kills still read as corpses.
  function spawnCopAt(x, z, hp = 40, shout) {
    const cop = cops.find((c) => !c.active && (c.corpseTimer ?? 0) <= 0 && !c.ragdoll?.active);
    return deployCop(cop || null, x, z, hp, shout);
  }

  function update(dt, t, playerPos, playerVehicle, wantedLevel, onCopShot, onCivilianHit, ctx = {}) {
    // Lazy-bind vehicle manager when main/Agent 3 passes it on heatCtx.
    if (!vehicleMgrRef && ctx.vehicleMgr) bindVehicleManager(ctx.vehicleMgr);
    else if (vehicleMgrRef && !microRidersSeeded) seedCivilianMicroRiders();
    const viewFx = ctx.viewForward?.x ?? 0;
    const viewFz = ctx.viewForward?.z ?? 1;
    // Slice 3 trailing context: heat search state, noise, last-known position, witness/evade hooks
    const heat = ctx.heat ?? wantedLevel / 5;
    const heatState = ctx.heatState || (wantedLevel >= 3 ? 'hot' : wantedLevel >= 1 ? 'warm' : 'cold');
    const lastKnownPos = ctx.lastKnownPos || null;
    // Gunfire or impact noise within 14m flees via the alertCivilians radius param (once per event)
    if (ctx.noiseEvent && ctx.noiseEvent !== lastNoiseEvent) {
      lastNoiseEvent = ctx.noiseEvent;
      alertCivilians({ x: ctx.noiseEvent.x, z: ctx.noiseEvent.z }, ctx.noiseEvent.radius ?? 14, ctx.noiseEvent.kind || 'disturbance');
    }
    // Slice 3 witness: a cop within 30m with LOS of the crime position within 6s calls onCrimeWitnessed
    // Diet: expiry ticks every frame, but the LOS/raycast scan runs every 3rd frame.
    witnessStagger = (witnessStagger + 1) % 3;
    aiFrame++;
    for (let i = recentCrimes.length - 1; i >= 0; i--) {
      const crime = recentCrimes[i];
      crime.age += dt;
      if (crime.age > 6) { recentCrimes.splice(i, 1); continue; }
      if (crime.reported || witnessStagger !== 0) continue;
      for (const cop of cops) {
        if (!cop.active) continue;
        const cdx = cop.pos.x - crime.x;
        const cdz = cop.pos.z - crime.z;
        if (cdx * cdx + cdz * cdz > 900) continue;
        let clear = true;
        if (city.raycastOcclusion) {
          const eye = new BABYLON.Vector3(cop.pos.x, cop.pos.y + 1.5, cop.pos.z);
          const tgt = new BABYLON.Vector3(crime.x, cop.pos.y + 1.0, crime.z);
          const hit = city.raycastOcclusion(eye, tgt, 0.1, false);
          if (hit && BABYLON.Vector3.DistanceSquared(tgt, hit) > 0.01) clear = false;
        }
        if (clear) { crime.reported = true; ctx.onCrimeWitnessed?.(crime); break; }
      }
    }
    // Update Civilians
    // Released riders use normal pedestrian movement, then retire out of view.
    for (let i = civilians.length - 1; i >= 0; i--) {
      const rider = civilians[i];
      if (rider.exitExpiresAt > t || !rider.exitExpiresAt || rider.talkHold) continue;
      if ((rider.pos.x - playerPos.x) ** 2 + (rider.pos.z - playerPos.z) ** 2 < 45 ** 2) continue;
      rider.rig.root.dispose();
      civilians.splice(i, 1);
    }
    for (const c of civilians) {
      // Caller silenced mid-call: killed before the report went out.
      if (c.state === 'down' && c.lastState === 'calling' && (c.callTimer || 0) > 0) {
        if (c.witnessEye) c.witnessEye.setEnabled(false);
        ctx.onPhoneStopped?.(c);
        c.callTimer = 0;
      }
      if (c.state === 'down') {
        c.crossing = null;
        if (c.rideVehicle) dismountMicro(c);
        if (!stepRagdollPhysics(c, dt)) {
          // Fallback staged death if ragdoll never started.
          if (c.flinchTimer > 0) {
            c.flinchTimer = Math.max(0, c.flinchTimer - dt);
            c.pos.x += (c.knockX || 0) * dt;
            c.pos.z += (c.knockZ || 0) * dt;
            c.knockX = (c.knockX || 0) * Math.pow(0.04, dt);
            c.knockZ = (c.knockZ || 0) * Math.pow(0.04, dt);
            c.rig.root.position.x = c.pos.x;
            c.rig.root.position.z = c.pos.z;
          }
          if (c.rig.anim) updateDeath(c.rig, c.rig.anim, dt);
          if (c.rig.anim?.dead && !c.ragdoll) {
            beginRagdoll(c, c.knockX || 0, c.knockZ || -1, 5);
          }
        }
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0) {
          c.state = 'walk';
          c.hp = 45;
          c.talkHold = false;
          clearRagdoll(c);
          // Fresh street snack for the next life.
          const carryPool = [
            'apple', 'burger', 'ramen', 'coffee', 'soda', 'sushi', 'pizza', 'doughnut', 'steak', 'candy',
            'taco', 'honey', 'cake', 'fries', 'cookie', 'avocado', 'banana', 'hotdog', 'salad', 'bento',
          ];
          c.carriedFood = carryPool[Math.floor(Math.random() * carryPool.length)];
          resetAnim(c.rig, c.rig.anim);
          c.rig.root.rotation.x = 0;
          c.rig.root.rotation.z = 0;
          c.rig.root.setEnabled(true);
          if (c.isSwimmer && c.homePos) {
            c.state = 'swim';
            c.pos.set(c.homePos.x, waterRootY(), c.homePos.z);
            c.swimTarget = null;
            c.crossing = null;
          } else if (c.isProtester && c.homePos) {
            const hx = c.homePos.x + (Math.random() - 0.5) * 6;
            const hz = c.homePos.z + (Math.random() - 0.5) * 6;
            c.pos.set(hx, floorAt(hx, hz, 6) + 0.12, hz);
          } else {
            const base = civSpots[Math.floor(Math.random() * civSpots.length)];
            let rx = base[0] + (Math.random() - 0.5) * 20;
            let rz = base[1] + (Math.random() - 0.5) * 20;
            const safe = safeLandXZ(rx, rz, c.phase || 0);
            rx = safe.x; rz = safe.z;
            c.pos.set(rx, floorAt(rx, rz, 6) + 0.12, rz);
          }
        }
        continue;
      }

      // Micro riders: stay glued to the vehicle mount; bail when fleeing / calling / down.
      if (c.rideVehicle) {
        const ride = c.rideVehicle;
        const rideDead = !ride || ride.hp <= 0 || ride.driver === 'player' ||
          (ride.driverEntity && ride.driverEntity !== c);
        if (rideDead || c.state === 'flee' || c.state === 'calling' || c.state === 'down' ||
            c.state === 'fight' || c.state === 'cower' || c.state === 'robbed') {
          dismountMicro(c, { flee: c.state === 'flee' || c.state === 'calling' });
        } else {
          const lodDxR = c.pos.x - playerPos.x;
          const lodDzR = c.pos.z - playerPos.z;
          const lodR = lodDxR * lodDxR + lodDzR * lodDzR;
          if (c.rig.shadow) c.rig.shadow.setEnabled(lodR < 1600);
          {
            const facingR = facingDot(playerPos.x, playerPos.z, viewFx, viewFz, c.pos.x, c.pos.z);
            const keepR = shouldRenderInView({
              distSq: lodR, facing: facingR, range: 160, visible: c.rig.root.isEnabled(),
              keepClose: 70, frontDot: -0.7, keepDot: -0.9, rangeHysteresis: 30,
            });
            if (!keepR) { c.rig.root.setEnabled(false); continue; }
          }
          c.rig.root.setEnabled(true);
          // Impact / player vehicle still hurts mounted peds via shared hit checks below
          // only when close — sync first so distance tests use live mount coords.
          syncNpcToMicroMount(c, ride, t);
          // Soft panic if the player rams near the micro while it's occupied.
          if (playerVehicle && Math.abs(playerVehicle.speed || 0) > 10 &&
              (c.pos.x - playerVehicle.pos.x) ** 2 + (c.pos.z - playerVehicle.pos.z) ** 2 < 12) {
            dismountMicro(c, { flee: true, fleeDur: 8 });
            continue;
          }
          c.lastState = c.state;
          continue;
        }
      }

      // Ped LOD: distance + camera-front cone. Close / engaged peds always keep.
      const lodDx = c.pos.x - playerPos.x;
      const lodDz = c.pos.z - playerPos.z;
      const lodDistSq = lodDx * lodDx + lodDz * lodDz;
      if (c.rig.shadow) c.rig.shadow.setEnabled(lodDistSq < 1600);
      {
        const engaged = c.state === 'flee' || c.state === 'fight' || c.state === 'calling'
          || c.state === 'down' || c.state === 'cower' || c.state === 'robbed';
        const facing = facingDot(playerPos.x, playerPos.z, viewFx, viewFz, c.pos.x, c.pos.z);
        const keep = engaged || shouldRenderInView({
          distSq: lodDistSq, facing, range: 160, visible: c.rig.root.isEnabled(),
          keepClose: 70, frontDot: -0.7, keepDot: -0.9, rangeHysteresis: 30,
        });
        if (!keep) { c.rig.root.setEnabled(false); continue; }
      }
      c.rig.root.setEnabled(true);
      if (lodDistSq > 3600 && (c.state === 'walk' || c.state === 'swim') &&
          ((aiFrame + ((c.phase * 7) | 0)) & 1) === 0) {
        plantFeet(c, 0.12, false);
        c.rig.root.position.copyFrom(c.pos);
        c.rig.root.rotation.y = c.rotY;
        continue;
      }
      const lodDist = Math.sqrt(lodDistSq);
      // Crowd detail LOD: full anatomy only inside 45m.
      if (c.rig.detailRoot) {
        const wantDetail = lodDist < 45;
        if ((c.rig._detailOn ?? true) !== wantDetail) {
          c.rig.detailRoot.setEnabled(wantDetail);
          c.rig._detailOn = wantDetail;
        }
      }

      // Gate swim flag with city.isWaterAt — anyone in water must swim (not walk on water).
      {
        const wetNow = entityInWater(c);
        const canSwim = c.state !== 'down' && !c.ragdoll?.active && !c.rideVehicle;
        c.isSwimming = !!(wetNow && canSwim);
        if (c.isSwimming && (c.state === 'walk' || c.state === 'calm' || c.state === 'alert')) {
          c.state = 'swim';
          c.crossing = null;
          if (!c.isSwimmer) {
            // Accidental dunk: stroke to the nearest bank, then leave water.
            c.swimMode = 'shore';
            try {
              const info = city.isWaterAt(c.pos.x, c.pos.z);
              if (info?.bankPos) {
                c.swimTarget = { x: info.bankPos.x, z: info.bankPos.z };
                c.timer = 3.5;
              }
            } catch { /* bank optional */ }
          }
        } else if (!wetNow && c.state === 'swim') {
          if (c.isSwimmer && c.homePos) {
            // Designated swimmer drifted ashore — pull back into home water.
            c.pos.x += (c.homePos.x - c.pos.x) * 0.4;
            c.pos.z += (c.homePos.z - c.pos.z) * 0.4;
          } else {
            c.state = 'walk';
            c.swimTarget = null;
            c.swimMode = null;
          }
        }
      }

      // Water civilians: shore/laps (swimsuit seeds) or bank egress; Agent-2 poseSwim.
      if (c.isSwimming && c.state === 'swim') {
        c.timer -= dt;
        const talking = !!c.talkHold;
        let spd = 0;
        if (talking) {
          c.rotY = Math.atan2(playerPos.x - c.pos.x, playerPos.z - c.pos.z);
        } else {
          spd = stepSwimmer(c, dt, city, t);
        }
        plantFeet(c);
        c.rig.root.position.copyFrom(c.pos);
        c.rig.root.rotation.y = c.rotY;
        // Clear land lean so poseSwim owns torso pitch.
        if (c.rig.root) { c.rig.root.rotation.x = 0; c.rig.root.rotation.z = 0; }
        if (lodDist < 60) {
          ensureAnim(c.rig);
          poseSwim(c.rig, talking ? 0 : spd, t, dt, {
            style: 'auto', dive: 0, surge: 0, weight: 1
          });
        }
        c.lastState = c.state;
        continue;
      }

      // Low-speed impacts can knock a pedestrian down. Use a short contact
      // cooldown so a single pass does not apply damage on successive frames.
      const impactSpeed = Math.abs(playerVehicle?.speed || 0);
      if (impactSpeed > 7 && (c.nextVehicleHitAt ?? 0) <= t &&
          Math.abs(c.pos.y - playerVehicle.pos.y) < 1.8 &&
          (c.pos.x - playerVehicle.pos.x) ** 2 + (c.pos.z - playerVehicle.pos.z) ** 2 < 8.41) {
        c.nextVehicleHitAt = t + 0.85;
        const direction = Math.sign(playerVehicle.speed);
        const dirX = Math.sin(playerVehicle.rotY) * direction;
        const dirZ = Math.cos(playerVehicle.rotY) * direction;
        const damage = impactSpeed >= 18 ? 45 : Math.round(9 + (impactSpeed - 7) * 2.8);
        c.hp = Math.max(0, c.hp - damage);
        const force = Math.min(18, 3 + impactSpeed * 0.5);
        if (c.hp === 0) {
          c.state = 'down';
          c.respawnTimer = 14;
          beginRagdoll(c, dirX, dirZ, force);
        } else {
          knockDownCivilian(c, dirX, dirZ, t);
          c.knockedDownAt = t;
          if (c.ragdoll?.active) impulseRagdoll(c.ragdoll, playerVehicle.pos.y + 0.8, dirX, dirZ, force);
          else startEntityRagdoll(c, dirX, dirZ, force);
        }
        c.ragdoll.impactVehicle = playerVehicle;
        onCivilianHit?.(c, c.hp === 0);
        continue;
      }

      if (c.knockedDownAt != null) {
        if (stepRagdollPhysics(c, dt)) {
          const body = c.ragdoll;
          const onVehicle = body.impactVehicle && Number.isFinite(vehicleRagdollSurface(body.impactVehicle)(c.pos.x, c.pos.z));
          const elapsed = t - c.knockedDownAt;
          if (elapsed < 0.65 || (elapsed < 2.4 && (!body.settled || onVehicle))) continue;
          clearRagdoll(c);
          c.rotY += Math.PI;
          c.knockedDownAt = t - 0.55;
          c.flinchTimer = 0;
          c.knockX = c.knockZ = 0;
        }
        const elapsed = t - c.knockedDownAt;
        if (elapsed < 0.22) {
          const slide = (1 - elapsed / 0.22) * dt;
          c.pos.x += (c.knockX || 0) * slide;
          c.pos.z += (c.knockZ || 0) * slide;
          city.resolveCircleCollision(c.pos, 0.6, 1.8);
        }
        c.pos.y = floorAt(c.pos.x, c.pos.z, c.pos.y) + 0.12;
        c.rig.root.position.copyFrom(c.pos);
        c.rig.root.rotation.y = c.rotY;
        if (poseGetUp(c.rig, elapsed, c.pos.y)) {
          c.knockedDownAt = null;
          c.flinchTimer = 0;
          c.knockX = c.knockZ = 0;
          setCivState(c, c.voiceSeed % 2 === 0 ? 'fight' : 'flee', 8);
          c.fightCooldown = 0.45;
        }
        continue;
      }

      c.timer -= dt;
      c.crossingCooldown -= dt;
      let spd = c.speed;
      const talking = !!c.talkHold && c.state !== 'down';
      if (talking) {
        // Street-talk freeze: plant feet, face the player, hold the chat pose.
        spd = 0;
        c.rotY = Math.atan2(playerPos.x - c.pos.x, playerPos.z - c.pos.z);
        c.crossing = null;
      }
      if (!talking && !c.isProtester && c.state === 'walk' && !c.crossing && c.crossingCooldown <= 0) {
        const entry = city.findCrosswalk(c.pos);
        if (entry) c.crossing = { entry, entered: false, timeRemaining: 24 };
        c.crossingCooldown = 7 + Math.random() * 13;
      }
      if (talking) {
        // Frozen mid-chat: hold still below (spd already 0, rotY faces player).
      } else if (c.state === 'cower' || c.state === 'robbed') {
        // Hijack victims cower 6s (robbed holds longer), then flee
        spd = 0;
        c.rig.armL.rotation.x = -0.9;
        c.rig.armR.rotation.x = -0.9;
        if (c.timer <= 0) { c.state = 'flee'; c.timer = 6 + Math.random() * 4; }
      } else if (c.state === 'calling') {
        // Phone witness: stands still, staring at the player, narrating the 911 call.
        spd = 0;
        c.rotY = Math.atan2(playerPos.x - c.pos.x, playerPos.z - c.pos.z);
        c.rig.armR.rotation.x = -2.2; // phone to the ear
        c.callTimer -= dt;
        c.phoneChatter -= dt;
        if (c.witnessEye) c.witnessEye.setEnabled(true);
        if (!c.callNotified) {
          c.callNotified = true;
          ctx.onPhoneStarted?.(c);
          ctx.onNpcVoice?.(c, 'phone');
        } else if (c.phoneChatter <= 0 && c.callTimer > 1.5) {
          c.phoneChatter = 2.6 + Math.random() * 1.5;
          ctx.onNpcVoice?.(c, 'phone');
        }
        if (c.callTimer <= 0) {
          if (c.witnessEye) c.witnessEye.setEnabled(false);
          c.state = 'flee';
          c.timer = 6 + Math.random() * 4;
          ctx.onPhoneReported?.({ x: c.pos.x, z: c.pos.z, kind: c.callKind || 'crime', caller: c });
        }
      } else if (c.state === 'fight') {
        c.rotY = Math.atan2(playerPos.x - c.pos.x, playerPos.z - c.pos.z);
        spd = lodDist > 1.6 ? 4.6 : 0;
        const previousCooldown = c.fightCooldown;
        c.fightCooldown = Math.max(0, previousCooldown - dt);
        if (c.timer <= 0 || lodDist > 16 || playerVehicle) {
          setCivState(c, 'flee', 6);
        } else if (lodDist <= 1.8 && Math.abs(c.pos.y - playerPos.y) < 1.2 && !c.fightCooldown) {
          c.fightCooldown = 1.35;
        } else if (previousCooldown > 1.14 && c.fightCooldown <= 1.14 &&
            lodDist <= 2 && Math.abs(c.pos.y - playerPos.y) < 1.2 &&
            !city.sweepProjectile(c.pos, playerPos, 0)) {
          ctx.onCivilianPunch?.(8);
        }
      } else if (c.state === 'flee') {
        spd = 7.4;
        c.rotY = Math.atan2(c.pos.x - playerPos.x, c.pos.z - playerPos.z);
        if (c.timer <= 0) { c.state = 'alert'; c.timer = 3; }
      } else if (c.state === 'alert') {
        spd = 0;
        if (c.timer <= 0) { c.state = 'calm'; c.timer = 2 + Math.random() * 2; }
      } else if (c.state === 'calm') {
        spd = c.speed * 0.5;
        if (c.timer <= 0) c.state = 'walk';
      } else if (!c.crossing && c.timer <= 0) {
        if (c.isProtester && c.homePos && Math.hypot(c.pos.x - c.homePos.x, c.pos.z - c.homePos.z) > 10) {
          c.rotY = Math.atan2(c.homePos.x - c.pos.x, c.homePos.z - c.pos.z) + (Math.random() - 0.5) * 0.6;
        } else {
          c.rotY += (Math.random() - 0.5) * 2.2;
        }
        c.timer = 3 + Math.random() * 5;
      }

      if (c.crossing) {
        const crossing = c.crossing;
        const { entry } = crossing;
        crossing.timeRemaining -= dt;
        const entryDistance = Math.hypot(entry.x - c.pos.x, entry.z - c.pos.z);
        const exitDistance = Math.hypot(entry.exitX - c.pos.x, entry.exitZ - c.pos.z);
        if ((crossing.entered && exitDistance < 0.5) || crossing.timeRemaining <= 0) {
          c.crossing = null;
          c.crossingCooldown = 12 + Math.random() * 10;
        } else {
          const crossingSpeed = Math.max(c.speed, 3.65);
          const needed = exitDistance / crossingSpeed + 0.6;
          if (!crossing.entered && entryDistance < 0.55 &&
              getTrafficSignalPhase(t, entry.eastWest) === 'green' &&
              getTrafficSignalPhase(t + needed, entry.eastWest) === 'green') {
            crossing.entered = true;
          }
          if (crossing.entered) {
            c.rotY = Math.atan2(entry.exitX - c.pos.x, entry.exitZ - c.pos.z);
            spd = crossingSpeed;
          } else if (entryDistance < 0.55) {
            c.rotY = Math.atan2(entry.exitX - c.pos.x, entry.exitZ - c.pos.z);
            spd = 0;
          } else {
            c.rotY = Math.atan2(entry.x - c.pos.x, entry.z - c.pos.z);
          }
        }
      }

      c.pos.x += Math.sin(c.rotY) * spd * dt;
      c.pos.z += Math.cos(c.rotY) * spd * dt;
      if (c.flinchTimer > 0) {
        c.flinchTimer = Math.max(0, c.flinchTimer - dt);
        c.pos.x += (c.knockX || 0) * dt;
        c.pos.z += (c.knockZ || 0) * dt;
        c.knockX = (c.knockX || 0) * Math.pow(0.02, dt);
        c.knockZ = (c.knockZ || 0) * Math.pow(0.02, dt);
      }
      if (!talking && (city.resolveCircleCollision(c.pos, 0.6, 1.8) ||
          Math.abs(c.pos.x) > WORLD_BOUNDS.maxX - 14 ||
          Math.abs(c.pos.z) > WORLD_BOUNDS.maxZ - 14 ||
          (!c.isSwimmer && isIllegalLandFooting(c.pos.x, c.pos.z, city, 0.35)))) {
        c.rotY += Math.PI * 0.75;
        if (!c.isSwimmer && overlapsDrivableRoad(c.pos.x, c.pos.z, 1.0, 1.0, 0, 0.2)) {
          const safe = nudgeOffStreet(c.pos.x, c.pos.z, city, { seed: c.phase || 0 });
          c.pos.x = safe.x; c.pos.z = safe.z;
        }
      }
      // Keep walkers on the draped terrain (street-nav paint + hills).
      // Swimmers already early-continued; land NPCs never plant onto water/asphalt here.
      if (!(c.effects?.bubble > 0 || c.effects?.partyFloat > 0 || c.effects?.pogo > 0)) {
        plantFeet(c);
      }
      updateEntityEffects(c, dt, t);
      if (c.witnessTimer > 0) {
        c.witnessTimer = Math.max(0, c.witnessTimer - dt);
        if (c.witnessEye) {
          c.witnessEye.setEnabled(true);
          c.witnessEye.position.y = 2.35 + Math.sin(t * 6 + c.phase) * 0.08;
          c.witnessEye.rotation.y += dt * 3;
        }
      } else if (c.witnessEye) {
        c.witnessEye.setEnabled(false);
      }
      // Street-voice triggers: greetings up close, anger when victimized, panic on the run.
      c.voiceCd = Math.max(0, (c.voiceCd || 0) - dt);
      if (!talking && c.state === 'walk' && lodDist < 7 && c.voiceCd <= 0 && Math.random() < dt * 0.6) {
        c.voiceCd = 22 + Math.random() * 25;
        ctx.onNpcVoice?.(c, 'greet');
      }
      if (c.lastState !== undefined && c.lastState !== c.state) {
        if ((c.state === 'cower' || c.state === 'robbed') && c.voiceCd <= 0) {
          c.voiceCd = 12 + Math.random() * 10;
          ctx.onNpcVoice?.(c, 'mad');
        } else if (c.state === 'flee' && c.voiceCd <= 0 && c.lastState !== 'calling') {
          c.voiceCd = 10 + Math.random() * 8;
          ctx.onNpcVoice?.(c, Math.random() < 0.5 ? 'scared' : 'flee');
        }
      }
      c.lastState = c.state;
      c.rig.root.position.copyFrom(c.pos);
      c.rig.root.rotation.y = c.rotY;
      if (c.flinchTimer > 0) {
        c.rig.root.rotation.x = -0.42 * Math.min(1, c.flinchTimer / 0.22);
      }
      // else plantFeet already set mild slope lean on rotation.x
      // Slice 3 LOD: skip limb swing beyond 60m; cower/robbed hold a hands-up pose.
      // Swim flag (set above via isWaterAt) gates poseSwim before land locomotion.
      if (lodDist < 60) {
        const cdt = Math.max(dt, 0.001);
        const cAccel = Math.max(-1, Math.min(1, (spd - (c._ps ?? 0)) / (cdt * 8)));
        let cTurn = (c.rotY - (c._pr ?? c.rotY)) / cdt;
        cTurn = Math.max(-3, Math.min(3, cTurn));
        c._ps = spd;
        c._pr = c.rotY;
        if (c.isSwimming) {
          if (c.rig.root) { c.rig.root.rotation.x = 0; c.rig.root.rotation.z = 0; }
          ensureAnim(c.rig);
          poseSwim(c.rig, spd, t, dt, { style: 'auto', dive: 0, surge: 0, weight: 1 });
        } else {
          const isCower = c.state === 'cower' || c.state === 'robbed';
          const isFlee = c.state === 'flee';
          animateHumanoid(c.rig, spd, t, c.phase, {
            accel: cAccel,
            turn: cTurn,
            mood: c.state === 'fight' ? 'angry' : (isFlee || isCower) ? 'fear' : undefined,
            // Soft pose layers instead of hard arm snaps (Agent-3).
            cower: isCower ? 0.92 : 0,
            react: isFlee ? 0.7 : (c.flinchTimer > 0 ? Math.min(1, c.flinchTimer / 0.25) : 0),
            reactKind: isFlee ? 'flee' : 'startle',
            reactAge: isCower ? Math.max(0, 6 - (c.timer || 0)) : (c.flinchTimer > 0 ? 0.15 : 0.25),
            reactHold: isFlee ? 0.8 : 0.45,
          });
        }
      }
      // Cower/robbed: poseCower via animateHumanoid opts (no hard arm snap).
      if (c.state === 'fight' && c.fightCooldown > 0.94) {
        const punch = (1.35 - c.fightCooldown) / 0.41;
        c.rig.armR.rotation.x = punch < 0.4 ? 0.6 * (punch / 0.4) : -1.4 * Math.sin(Math.PI * (punch - 0.4) / 0.6);
      }
      if (c.isProtester) {
        // Hold & gently pump the glowing holographic protest sign above shoulder
        c.rig.armL.rotation.x = -2.45 + Math.sin(t * 4.4 + c.phase) * 0.16;
      }
    }

    // Ambient density: keep the streets populated wherever the player goes.
    // Instead of spawning new rigs, drift far-off walkers into the 60-90m
    // ring (max 2 per half-second so nobody pops in visibly).
    ambTimer -= dt;
    if (ambTimer <= 0) {
      ambTimer = 0.5;
      let near = 0;
      for (const c of civilians) {
        if (c.state !== 'walk' || c.isProtester || c.isSwimmer || c.talkHold) continue;
        const dx = c.pos.x - playerPos.x;
        const dz = c.pos.z - playerPos.z;
        if (dx * dx + dz * dz < 8100) near++;
      }
      if (near < 12) {
        let moved = 0;
        for (const c of civilians) {
          if (moved >= 2) break;
          if (c.state !== 'walk' || c.isProtester || c.isSwimmer || c.talkHold) continue;
          const dx = c.pos.x - playerPos.x;
          const dz = c.pos.z - playerPos.z;
          if (dx * dx + dz * dz <= 62500) continue;
          // Try a few ring angles so the recycled ped doesn't land inside a wall / street / water.
          let placed = false;
          for (let attempt = 0; attempt < 8 && !placed; attempt++) {
            const a = Math.random() * Math.PI * 2;
            const r = 60 + Math.random() * 30;
            let nx = playerPos.x + Math.cos(a) * r;
            let nz = playerPos.z + Math.sin(a) * r;
            const safe = safeLandXZ(nx, nz, (c.phase || 0) + attempt);
            nx = safe.x; nz = safe.z;
            let ny = 0.12;
            try {
              if (city && typeof city.getSurfaceHeight === 'function') {
                ny = city.getSurfaceHeight(nx, nz, 6, 0.55);
              }
            } catch { /* keep sidewalk default */ }
            let blocked = false;
            try {
              if (city && typeof city.resolveCircleCollision === 'function') {
                const probe = { x: nx, y: ny, z: nz };
                blocked = !!city.resolveCircleCollision(probe, 0.5, 1.8);
              }
            } catch { /* treat as walkable */ }
            if (blocked || isIllegalLandFooting(nx, nz, city)) continue;
            c.pos.set(nx, ny + 0.12, nz);
            c.rotY = Math.random() * Math.PI * 2;
            c.timer = 2 + Math.random() * 4;
            c.crossing = null;
            if (c.rideVehicle) dismountMicro(c);
            placed = true;
          }
          if (placed) moved++;
        }
      }
    }

    // Update City Automatons (biped patrol/porters, wheeled couriers/sweepers,
    // spider maintenance bots, hover traffic cam) on the civilian tick.
    updateRobots(dt, t, playerPos, ctx.viewForward || null);

    // Update Metro-Sec Enforcers based on Wanted Level
    // Slice 3: cop budget comes from WANTED_TUNING instead of wanted*2.
    // Escalation: responders arrive over time, not instantly — a per-star
    // response delay plus a paced spawn interval, so heat ramps up.
    const budget = WANTED_TUNING?.copBudget;
    const clampedWanted = Math.max(0, Math.min(wantedLevel, (budget ? budget.length : 6) - 1, 5));
    const desiredCops = wantedLevel === 0 ? 0 : Math.min(cops.length, budget ? (budget[clampedWanted] ?? wantedLevel * 2) : wantedLevel * 2);
    if (wantedLevel > 0) heatElapsed += dt;
    else { heatElapsed = 0; copSpawnTimer = 0; }
    if (copSpawnTimer > 0) copSpawnTimer -= dt;
    // Snappy first response so 1–3★ pursuits don't feel empty for ~10s.
    const firstDelay = Math.max(2.0, 6.2 - clampedWanted * 1.15);
    const spawnInterval = Math.max(2.4, 7.5 - clampedWanted * 1.1);
    const heatReady = wantedLevel > 0 && heatElapsed >= firstDelay;
    let activeCount = 0;
    for (const cop of cops) if (cop.active) activeCount++;
    spawnDbg.heatElapsed = heatElapsed;
    spawnDbg.desired = desiredCops;
    spawnDbg.firstDelay = firstDelay;
    spawnDbg.ready = heatReady;
    spawnDbg.active = activeCount;
    spawnDbg.timer = copSpawnTimer;
    spawnDbg.wanted = wantedLevel;
    let arrestApproachAssigned = false;

    for (const cop of cops) {
      if (!cop.active) {
        // Keep dead Metro-Sec as shootable ragdolls until corpse timer expires.
        if (stepRagdollPhysics(cop, dt)) {
          cop.corpseTimer = (cop.corpseTimer ?? 12) - dt;
          if (cop.corpseTimer > 0) continue;
          clearRagdoll(cop);
          cop.rig.root.setEnabled(false);
        } else if (cop.rig.anim?.deathT >= 0 && !cop.rig.anim.dead) {
          if (cop.flinchTimer > 0) {
            cop.flinchTimer = Math.max(0, cop.flinchTimer - dt);
            cop.pos.x += (cop.knockX || 0) * dt;
            cop.pos.z += (cop.knockZ || 0) * dt;
            cop.knockX = (cop.knockX || 0) * Math.pow(0.04, dt);
            cop.knockZ = (cop.knockZ || 0) * Math.pow(0.04, dt);
            cop.rig.root.position.x = cop.pos.x;
            cop.rig.root.position.z = cop.pos.z;
          }
          updateDeath(cop.rig, cop.rig.anim, dt);
          if (cop.rig.anim.dead) beginRagdoll(cop, cop.knockX || 0, cop.knockZ || -1, 5);
          continue;
        } else if (cop.rig.anim?.deathT >= 0 && !cop.ragdoll) {
          cop.rig.root.setEnabled(false);
        }
        if (activeCount < desiredCops && heatReady && copSpawnTimer <= 0) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 60 + Math.random() * 30;
          const sx = Math.max(WORLD_BOUNDS.minX + 20, Math.min(WORLD_BOUNDS.maxX - 20, playerPos.x + Math.cos(ang) * dist));
          const sz = Math.max(WORLD_BOUNDS.minZ + 20, Math.min(WORLD_BOUNDS.maxZ - 20, playerPos.z + Math.sin(ang) * dist));
          if (sz > -100 || sz < -134) {
            deployCop(cop, sx, sz, 40 + wantedLevel * 6, (c) => ctx.onNpcVoice?.(c, 'cop'));
            activeCount++;
            copSpawnTimer = spawnInterval;
          }
        }
        continue;
      }

      if (wantedLevel === 0) {
        cop.active = false;
        resetAnim(cop.rig, cop.rig.anim);
        cop.rig.root.setEnabled(false);
        continue;
      }

      // Slice 3: manual target override, else converge on lastKnownPos + sweep when unseen
      // Diet: squared-distance early-outs, one sqrt per cop per frame.
      const pursuit = cop.targetPos || playerPos;
      const sDx = playerPos.x - cop.pos.x;
      const sDz = playerPos.z - cop.pos.z;
      const seenDistSq = sDx * sDx + sDz * sDz;
      const seenDist = Math.sqrt(seenDistSq);
      // Enforcer detail LOD: full anatomy only inside 50m.
      if (cop.rig.detailRoot) {
        const wantCopDetail = seenDist < 50;
        if ((cop.rig._detailOn ?? true) !== wantCopDetail) {
          cop.rig.detailRoot.setEnabled(wantCopDetail);
          cop.rig._detailOn = wantCopDetail;
        }
      }
      const playerUnseen = !cop.targetPos && seenDistSq > 2025;
      let dx = pursuit.x - cop.pos.x;
      let dz = pursuit.z - cop.pos.z;
      if (playerUnseen && lastKnownPos && wantedLevel > 0) {
        const sweepR = 10 + (cops.indexOf(cop) % 4) * 10;
        dx = (lastKnownPos.x + Math.sin(t * 0.7 + cop.phase) * sweepR) - cop.pos.x;
        dz = (lastKnownPos.z + Math.cos(t * 0.7 + cop.phase) * sweepR) - cop.pos.z;
      }
      let distSq = dx * dx + dz * dz;
      let dist = Math.sqrt(distSq);

      // Despawn if player outran them far away
      if (distSq > 9025) {
        cop.active = false;
        cop.rig.root.setEnabled(false);
        continue;
      }

      // Knock down if player rams them with vehicle
      if (playerVehicle && Math.abs(playerVehicle.speed) > 9 && distSq < 9) {
        cop.hp = 0;
        cop.active = false;
        const dx = cop.pos.x - playerVehicle.pos.x;
        const dz = cop.pos.z - playerVehicle.pos.z;
        beginRagdoll(
          cop,
          Math.sin(playerVehicle.rotY) || dx,
          Math.cos(playerVehicle.rotY) || dz,
          Math.min(16, Math.abs(playerVehicle.speed) * 0.5)
        );
        continue;
      }

      const fxDisabled = updateEntityEffects(cop, dt, t);
      const immune = (ctx.diplomaticImmunity ?? diplomaticImmunity) && wantedLevel < 5;

      cop.rotY = Math.atan2(dx, dz);
      if (cop.flinchTimer > 0 && cop.coverTimer <= 0 && Math.random() < 0.35) {
        cop.inCover = true;
        cop.coverTimer = 1.6;
      }
      if (cop.coverTimer > 0) {
        cop.coverTimer -= dt;
        if (cop.coverTimer <= 0) cop.inCover = false;
      }

      // Slice 3 roles: interceptors (cops 1-2) ram/pit via vehicle contact, flankers strafe, others suppress
      const isInterceptor = cop.role === 'interceptor' && playerVehicle && wantedLevel >= 1;
      const approachForArrest = !fxDisabled && !cop.inCover && !arrestApproachAssigned &&
        ctx.canAttemptArrest && !playerVehicle && distSq < 100 && Math.abs(cop.pos.y - playerPos.y) < 2;
      if (approachForArrest) arrestApproachAssigned = true;
      const moveSpd = approachForArrest ? (distSq > 1.5 ** 2 ? 3 : 0)
        : (fxDisabled || immune || cop.inCover) ? 0
        : isInterceptor ? 9.6
        : (distSq > 256 ? 7.8 + wantedLevel * 0.5 : (distSq < 100 ? 0 : 4.2));
      if (moveSpd > 0) {
        const flankAngle = (!approachForArrest && cop.role === 'flank' && distSq < 484) ? (cop.phase > 3 ? 0.55 : -0.55) : 0;
        cop.pos.x += Math.sin(cop.rotY + flankAngle) * moveSpd * dt;
        cop.pos.z += Math.cos(cop.rotY + flankAngle) * moveSpd * dt;
      }
      if (isInterceptor && playerVehicle?.pos && distSq < 11.56) {
        const px = playerVehicle.pos.x - cop.pos.x;
        const pz = playerVehicle.pos.z - cop.pos.z;
        const pl = Math.hypot(px, pz) || 1;
        const shove = (4.5 - dist) * 2.2 * dt;
        playerVehicle.pos.x += (px / pl) * shove;
        playerVehicle.pos.z += (pz / pl) * shove;
      }
      if (cop.flinchTimer > 0) {
        cop.flinchTimer = Math.max(0, cop.flinchTimer - dt);
        cop.pos.x += (cop.knockX || 0) * dt;
        cop.pos.z += (cop.knockZ || 0) * dt;
        cop.knockX = (cop.knockX || 0) * Math.pow(0.02, dt);
        cop.knockZ = (cop.knockZ || 0) * Math.pow(0.02, dt);
      }
      if (moveSpd > 0 || cop.flinchTimer > 0) {
        city.resolveCircleCollision(cop.pos, 0.7, 1.9);
      }
      plantFeet(cop, 0.12, !(cop.flinchTimer > 0) && !cop.inCover);
      cop.rig.root.position.copyFrom(cop.pos);
      cop.rig.root.rotation.y = cop.rotY;
      if (cop.flinchTimer > 0) {
        cop.rig.root.rotation.x = -0.38 * Math.min(1, cop.flinchTimer / 0.22);
      } else if (cop.inCover) {
        cop.rig.root.rotation.x = 0.35;
      }
      // Slice 3 LOD: limb swing only within 60m; ground shadows only within 40m.
      // Feed gait dynamics into the IK rig so interceptors lean into the chase.
      if (seenDistSq < 3600 && !fxDisabled) {
        const kdt = Math.max(dt, 0.001);
        const kAccel = Math.max(-1, Math.min(1, (moveSpd - (cop._ps ?? 0)) / (kdt * 8)));
        let kTurn = (cop.rotY - (cop._pr ?? cop.rotY)) / kdt;
        kTurn = Math.max(-3, Math.min(3, kTurn));
        cop._ps = moveSpd;
        cop._pr = cop.rotY;
        animateHumanoid(cop.rig, moveSpd, t, cop.phase, { accel: kAccel, turn: kTurn });
        if (immune) cop.rig.armR.rotation.x = -2.2; // Diplomatic Immunity salute
        else if (distSq < 484 && !cop.inCover) cop.rig.armR.rotation.x = -1.25; // BUILD-16: aim at the player
        if (ctx.arrestOfficer === cop) {
          cop.rig.armR.rotation.x = -1.7; // reaching grab for the cuffs
          cop.rig.armL.rotation.x = -0.55;
          cop.rig.root.rotation.x = -0.18; // leaning into the struggle
        }
      }
      // BUILD-16: bone-based expression follows cop intent (faces grafted lazily).
      setMood(ensureAnim(cop.rig), cop.inCover || distSq < 484 ? 'angry' : 'alert');
      if (cop.rig.shadow) cop.rig.shadow.setEnabled(seenDistSq < 1600);
      if (cop.visionCone) {
        cop.visionCone.setEnabled(seenDistSq < 3025 && !immune);
        const coneScale = heatState === 'hot' ? 1.25 : 0.9;
        cop.visionCone.scaling.set(coneScale, 1, coneScale);
        if (heatState === 'warm') cop.visionCone.rotation.y = Math.sin(t * 2.2 + cop.phase) * 0.45;
        else cop.visionCone.rotation.y = 0;
      }
      // Slice 3 shoulder strobes alternate red/blue with a per-cop phase offset
      const strobeOn = Math.sin(t * 9 + cop.phase) > 0;
      if (cop.strobeL) cop.strobeL.setEnabled(strobeOn);
      if (cop.strobeR) cop.strobeR.setEnabled(!strobeOn);

      // Fire pulse bolts when within 36 units (suppressed if Diplomatic Immunity or party-disabled)
      cop.fireCd -= dt;
      cop.voiceCd = Math.max(0, (cop.voiceCd || 0) - dt);
      if (!approachForArrest && cop !== ctx.arrestOfficer && !fxDisabled && !immune && !cop.inCover && distSq < 1296 && cop.fireCd <= 0) {
        cop.fireCd = Math.max(0.55, 1.45 - wantedLevel * 0.16);
        // Slice 3 accuracy falloff beyond 40m: gate long-range shots instead of firing blind
        if (seenDist <= 40 || Math.random() < 40 / seenDist) onCopShot?.(cop);
      }
    }

    // Slice 3 search expiry: sweep ran out over searchTimer while unseen -> evaded
    if (wantedLevel > 0 && typeof ctx.searchTimer === 'number') {
      ctx.searchTimer -= dt;
      if (ctx.searchTimer <= 0 && !ctx.evadedFired) {
        let seen = false;
        for (const cop of cops) {
          if (!cop.active) continue;
          if ((playerPos.x - cop.pos.x) ** 2 + (playerPos.z - cop.pos.z) ** 2 < 1600) { seen = true; break; }
        }
        if (!seen) {
          for (const d of drones) {
            if (!d.active) continue;
            if ((playerPos.x - d.pos.x) ** 2 + (playerPos.z - d.pos.z) ** 2 < 1600) { seen = true; break; }
          }
        }
        if (!seen) { ctx.evadedFired = true; ctx.onEvaded?.(); }
      }
    }

    // Update Metro-Sec Aerial Pursuit Drones (active at Wanted >= 3★, up to 4 drones).
    // When suppressDrones is set (main.js — worldSys owns aerial pursuit), stand down.
    const desiredDrones = ctx.suppressDrones || wantedLevel < 3
      ? 0
      : Math.min(drones.length, wantedLevel - 1);
    let activeDrones = 0;
    for (const d of drones) if (d.active) activeDrones++;

    for (const d of drones) {
      if (!d.active) {
        if (activeDrones < desiredDrones) {
          const ang = d.orbitAngle;
          const spawnDist = 28 + Math.random() * 10;
          const sx = Math.max(WORLD_BOUNDS.minX + 16, Math.min(WORLD_BOUNDS.maxX - 16, playerPos.x + Math.cos(ang) * spawnDist));
          const sz = Math.max(WORLD_BOUNDS.minZ + 16, Math.min(WORLD_BOUNDS.maxZ - 16, playerPos.z + Math.sin(ang) * spawnDist));
          d.pos.set(sx, d.hoverBaseY, sz);
          d.hp = 40 + wantedLevel * 8;
          d.fireCd = 0.9 + Math.random() * 0.8;
          d.active = true;
          d.root.setEnabled(true);
          d.root.position.copyFrom(d.pos);
          activeDrones++;
        }
        continue;
      }

      // Hard stand-down when suppressed or heat drops (mirrors world-systems.js).
      if (desiredDrones === 0 || d.hp <= 0) {
        d.active = false;
        d.root.setEnabled(false);
        continue;
      }

      d.orbitAngle += d.orbitSpeed * dt;
      const targetX = Math.max(WORLD_BOUNDS.minX + 14, Math.min(WORLD_BOUNDS.maxX - 14, playerPos.x + Math.cos(d.orbitAngle) * d.orbitRadius));
      const targetZ = Math.max(WORLD_BOUNDS.minZ + 14, Math.min(WORLD_BOUNDS.maxZ - 14, playerPos.z + Math.sin(d.orbitAngle) * d.orbitRadius));
      const targetY = Math.max(5.5, Math.min(7.5, d.hoverBaseY + Math.sin(t * 2.4 + d.phase) * 0.45));

      const follow = Math.min(1, dt * 3.4);
      d.pos.x += (targetX - d.pos.x) * follow;
      d.pos.y = Math.max(5.5, Math.min(7.5, d.pos.y + (targetY - d.pos.y) * follow));
      d.pos.z += (targetZ - d.pos.z) * follow;

      const dx = playerPos.x - d.pos.x;
      const dz = playerPos.z - d.pos.z;
      const horizDistSq = dx * dx + dz * dz;
      d.rotY = Math.atan2(dx, dz);

      d.root.position.copyFrom(d.pos);
      d.root.rotation.y = d.rotY;
      d.root.rotation.x = 0.14; // slight forward/downward pursuit pitch
      d.ring.rotation.y += dt * 3.5;
      d.ring.rotation.x = Math.sin(t * 2.8 + d.phase) * 0.22;
      // Slice 3: searchlight cone scales with heatState, reusing the drone beam material
      const beamScale = (heatState === 'hot' ? 1.35 : heatState === 'warm' ? 1.0 : 0.7) * (0.8 + heat * 0.4);
      if (d.beam) d.beam.scaling.set(beamScale, 1, beamScale);

      // Fire downward energy bolts via onCopShot when within 38 units
      d.fireCd -= dt;
      if (horizDistSq < 1444 && d.fireCd <= 0) {
        d.fireCd = Math.max(0.75, 1.85 - wantedLevel * 0.2);
        onCopShot?.(d);
      }
    }
  }

  return {
    playerAvatar,
    playerMesh: playerAvatar.root,
    firstPersonRig,
    PLAYER_OUTFITS,
    CYBERWARE_UPGRADES,
    applyArmHandVariant,
    setPlayerOutfit,
    setFirstPersonVisible,
    attachFpRig,
    updateFpPhoneArm,
    buildEyePhone,
    updateEyePhone,
    fpRig: playerAvatar.fpRig,
    animateHumanoid,
    setPlayerWeaponVisual,
    triggerPlayerAttackAnim,
    updatePlayerAvatarAnim,
    startSlide,
    startDodgeRoll,
    startVaultAnim,
    tryVaultOrMantle,
    updateSwimState,
    getWeaponNoiseRadius,
    sanitizeOwnedCyberware,
    setOwnedCyberware,
    getOwnedCyberware,
    hasCyberware,
    getCyberwareModifiers,
    applyCyberwareVisuals,
    describeCyberwareBuild,
    updateCyberwareAnim,
    applyWeaponSynergy,
    setDiplomaticImmunity,
    applyHitFlinch,
    knockDownCivilian,
    beginRagdoll,
    impulseCorpse,
    civilians,
    cops,
    drones,
    robots,
    alertCivilians,
    reportCrime,
    witnessCrime,
    setCivState,
    cowerCivilian,
    robCivilian,
    ejectDriver,
    ejectPassenger,
    spawnDriver,
    setCopTarget,
    spawnCopAt,
    accelerateHeatResponse,
    bindVehicleManager,
    mountCivilianOnMicro,
    dismountMicro,
    seedCivilianMicroRiders,
    copSpawnDebug: () => ({ ...spawnDbg }),
    updateTaxiPassenger,
    releaseTaxiPassenger,
    update
  };
}
