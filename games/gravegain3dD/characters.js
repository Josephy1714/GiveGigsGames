// GraveGain3dD: Articulated 3D Player Avatar, Earth Civilians & Metro-Sec Enforcers
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import { WORLD_BOUNDS, WANTED_TUNING, getTrafficSignalPhase } from './city-data.js';

export function createCharacterManager(scene, city) {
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
  const weaponBodyMat = mkMat('ch-wbody', [0.14, 0.18, 0.25], [0.03, 0.05, 0.09]);
  const weaponGlowMat = mkMat('ch-wglow', [0.15, 0.92, 1.0], [0.18, 0.92, 1.0]);
  const poleMat = mkMat('ch-pole', [0.45, 0.50, 0.58], [0.05, 0.06, 0.08]);

  const droneBodyMat = mkMat('ch-dbody', [0.09, 0.13, 0.22], [0.03, 0.06, 0.14]);
  const droneRingMat = mkMat('ch-dring', [1.0, 0.22, 0.18], [1.0, 0.24, 0.18]);
  const droneAccentMat = mkMat('ch-dacc', [0.15, 0.85, 1.0], [0.18, 0.88, 1.0]);
  const droneBeamMat = mkMat('ch-dbeam', [1.0, 0.22, 0.18], [1.0, 0.20, 0.15]);
  droneBeamMat.alpha = 0.20;

  // Slice 3: player muzzle-flash + cop shoulder strobes (vehicle siren hues) + ped outfits
  const muzzleFlashMat = mkMat('ch-mflash', [1.0, 0.98, 0.9], [1.0, 0.95, 0.75]);
  muzzleFlashMat.disableLighting = true;
  muzzleFlashMat.backFaceCulling = false;
  muzzleFlashMat.alpha = 0.92;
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
    m.alpha = 0.62;
    m.backFaceCulling = false;
    return m;
  });
  const holoBarMat = mkMat('ch-holobar', [0.95, 0.98, 1.0], [0.92, 0.96, 1.0]);

  const civOutfits = [
    mkMat('civ-0', [0.78, 0.30, 0.36], [0.06, 0.02, 0.02]),
    mkMat('civ-1', [0.22, 0.68, 0.44], [0.02, 0.06, 0.03]),
    mkMat('civ-2', [0.85, 0.66, 0.24], [0.06, 0.04, 0.01]),
    mkMat('civ-3', [0.56, 0.34, 0.82], [0.04, 0.02, 0.08]),
    mkMat('civ-4', [0.72, 0.76, 0.82], [0.05, 0.05, 0.06])
  ];
  // District-specific civilian outfits (K Street suits, Georgetown preppy, Mall tourists)
  const kStreetSuitMat = mkMat('civ-kstreet', [0.14, 0.16, 0.22], [0.02, 0.02, 0.04]);
  const georgetownMat = mkMat('civ-gtown', [0.48, 0.18, 0.24], [0.04, 0.02, 0.03]);
  const touristMat = mkMat('civ-tourist', [0.18, 0.72, 0.78], [0.03, 0.08, 0.10]);
  const witnessEyeMat = mkMat('ch-witness-eye', [1.0, 0.85, 0.15], [1.0, 0.85, 0.15]);
  witnessEyeMat.disableLighting = true;
  const visionConeMat = mkMat('ch-vcone', [1.0, 0.85, 0.2], [0.9, 0.7, 0.1]);
  visionConeMat.alpha = 0.16;
  visionConeMat.backFaceCulling = false;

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

  function buildHumanoid(jacketMat, visorMat, headGear = null) {
    const root = new BABYLON.TransformNode('humanoid', scene);
    // Ground Contact Shadow
    const shadow = boxInst(shadowMat, root, 0, 0.03, 0, 0.78, 0.03, 0.78);
    // Torso + Glowing Cyber Collar Trim
    const torso = boxInst(jacketMat, root, 0, 1.18, 0, 0.56, 0.66, 0.32);
    if (visorMat) boxInst(visorMat, root, 0, 1.48, 0, 0.60, 0.07, 0.36);
    // Head + Cyber-Visor
    boxInst(skinMat, root, 0, 1.70, 0, 0.36, 0.36, 0.36);
    if (visorMat) boxInst(visorMat, root, 0, 1.72, 0.18, 0.34, 0.11, 0.06);
    // Slice 3 head variants: protest cap vs metro hood, built via the shared boxInst path
    if (headGear === 'cap') {
      boxInst(jacketMat, root, 0, 1.92, 0.02, 0.40, 0.09, 0.40);
      boxInst(jacketMat, root, 0, 1.89, 0.30, 0.34, 0.05, 0.22);
    } else if (headGear === 'hood') {
      boxInst(jacketMat, root, 0, 1.78, -0.06, 0.46, 0.42, 0.44);
    }
    // Articulated Limbs (pivoted via sub-nodes for clean walking animations)
    const mkLimb = (mat, x, y, w, h, d) => {
      const pivot = new BABYLON.TransformNode('limb', scene);
      pivot.parent = root;
      pivot.position.set(x, y, 0);
      boxInst(mat, pivot, 0, -h * 0.5, 0, w, h, d);
      return pivot;
    };
    const armL = mkLimb(jacketMat, -0.37, 1.44, 0.18, 0.60, 0.20);
    const armR = mkLimb(jacketMat, 0.37, 1.44, 0.18, 0.60, 0.20);
    const legL = mkLimb(darkPants, -0.15, 0.85, 0.21, 0.84, 0.24);
    const legR = mkLimb(darkPants, 0.15, 0.85, 0.21, 0.84, 0.24);
    return { root, torso, armL, armR, legL, legR, shadow };
  }

  function animateHumanoid(rig, speed, t, phase = 0) {
    const swing = Math.min(1, speed / 7) * 0.72;
    const s = Math.sin(t * 9.5 + phase) * swing;
    rig.legL.rotation.x = s;
    rig.legR.rotation.x = -s;
    rig.armL.rotation.x = -s * 0.85;
    rig.armR.rotation.x = s * 0.85;
  }

  // Player Third-Person Avatar + Visible Futuristic Weapon Mesh
  const playerAvatar = buildHumanoid(playerJacket, playerVisor);
  const weaponMesh = BABYLON.MeshBuilder.CreateBox('player-weapon-body', { width: 0.11, height: 0.15, depth: 0.56 }, scene);
  weaponMesh.material = weaponBodyMat;
  weaponMesh.parent = playerAvatar.armR;
  weaponMesh.position.set(0, -0.52, 0.22);
  weaponMesh.isPickable = false;

  const weaponRail = BABYLON.MeshBuilder.CreateBox('player-weapon-rail', { width: 0.05, height: 0.045, depth: 0.48 }, scene);
  weaponRail.material = weaponGlowMat;
  weaponRail.parent = weaponMesh;
  weaponRail.position.set(0, 0.07, 0.04);
  weaponRail.isPickable = false;

  const weaponMuzzle = BABYLON.MeshBuilder.CreateCylinder('player-weapon-muzzle', { diameter: 0.075, height: 0.14, tessellation: 8 }, scene);
  weaponMuzzle.material = weaponGlowMat;
  weaponMuzzle.parent = weaponMesh;
  weaponMuzzle.rotation.x = Math.PI / 2;
  weaponMuzzle.position.set(0, 0.01, 0.31);
  weaponMuzzle.isPickable = false;

  const weaponGrip = BABYLON.MeshBuilder.CreateBox('player-weapon-grip', { width: 0.08, height: 0.14, depth: 0.11 }, scene);
  weaponGrip.material = weaponBodyMat;
  weaponGrip.parent = weaponMesh;
  weaponGrip.position.set(0, -0.11, -0.14);
  weaponGrip.rotation.x = 0.22;
  weaponGrip.isPickable = false;

  // Slice 3 player trim: collar edging + visor stripe reusing playerVisor emissive, backpack + shoulder pads
  boxInst(playerVisor, playerAvatar.root, 0, 1.55, 0.05, 0.62, 0.05, 0.34);
  boxInst(playerVisor, playerAvatar.root, 0, 1.62, 0.185, 0.30, 0.05, 0.04);
  boxInst(playerJacket, playerAvatar.root, 0, 1.22, -0.26, 0.42, 0.52, 0.20);
  boxInst(playerJacket, playerAvatar.root, -0.38, 1.52, 0, 0.24, 0.12, 0.28);
  boxInst(playerJacket, playerAvatar.root, 0.38, 1.52, 0, 0.24, 0.12, 0.28);
  // Slice 3 muzzle-flash quad: toggled on fire, auto-hidden after 60ms
  const muzzleFlash = BABYLON.MeshBuilder.CreatePlane('player-muzzle-flash', { width: 0.34, height: 0.34 }, scene);
  muzzleFlash.material = muzzleFlashMat;
  muzzleFlash.parent = weaponMesh;
  muzzleFlash.position.set(0, 0.01, 0.44);
  muzzleFlash.isPickable = false;
  muzzleFlash.setEnabled(false);
  playerAvatar.muzzleFlash = muzzleFlash;
  playerAvatar.muzzleTimer = 0;

  playerAvatar.weaponMesh = weaponMesh;
  playerAvatar.weaponGlowMat = weaponGlowMat;
  playerAvatar.recoil = 0;
  playerAvatar.punchTimer = 0;
  playerAvatar.comboStep = 0;
  playerAvatar.comboTimer = 0;
  playerAvatar.slideTimer = 0;
  playerAvatar.slideDir = { x: 0, z: 1 };
  playerAvatar.rollTimer = 0;
  playerAvatar.rollDir = { x: 0, z: 1 };
  playerAvatar.isInvulnerable = false;
  playerAvatar.vaultTimer = 0;
  playerAvatar.isSwimming = false;
  playerAvatar.currentWeaponIdx = 0;
  playerAvatar.isSilenced = false;

  const SILENCED_WEAPON_INDICES = new Set([1]); // Pulse Pistol
  function getWeaponNoiseRadius(weaponIdx) {
    if (weaponIdx === 0) return 5;
    if (SILENCED_WEAPON_INDICES.has(weaponIdx)) return 4.5;
    return 24;
  }

  function setPlayerWeaponVisual(weaponIdx, rgb) {
    playerAvatar.currentWeaponIdx = weaponIdx;
    playerAvatar.isSilenced = SILENCED_WEAPON_INDICES.has(weaponIdx);
    const isMelee = weaponIdx === 0;
    weaponMesh.setEnabled(!isMelee);
    if (rgb) {
      weaponGlowMat.diffuseColor.set(rgb[0], rgb[1], rgb[2]);
      weaponGlowMat.emissiveColor.set(rgb[0], rgb[1], rgb[2]);
    }
  }

  function triggerPlayerAttackAnim(isMelee, kick = 0.22, opts = {}) {
    if (isMelee) {
      playerAvatar.comboStep = playerAvatar.comboTimer > 0 ? (playerAvatar.comboStep + 1) % 3 : 0;
      playerAvatar.comboTimer = 0.75;
      playerAvatar.punchTimer = playerAvatar.comboStep === 2 ? 0.32 : 0.24;
      return playerAvatar.comboStep;
    } else {
      const silenced = opts.isSilenced ?? playerAvatar.isSilenced;
      playerAvatar.recoil = Math.min(0.45, playerAvatar.recoil + (silenced ? kick * 0.45 : kick));
      if (playerAvatar.muzzleFlash) {
        playerAvatar.muzzleFlash.setEnabled(true);
        playerAvatar.muzzleFlash.scaling.setAll(silenced ? 0.45 : 1.0);
        playerAvatar.muzzleTimer = silenced ? 0.03 : 0.06;
      }
    }
    return 0;
  }

  function startSlide(dirX = 0, dirZ = 1) {
    if (playerAvatar.slideTimer > 0 || playerAvatar.rollTimer > 0 || playerAvatar.isSwimming) return false;
    const len = Math.hypot(dirX, dirZ) || 1;
    playerAvatar.slideDir = { x: dirX / len, z: dirZ / len };
    playerAvatar.slideTimer = 0.65;
    return true;
  }

  function startDodgeRoll(dirX = 0, dirZ = 1) {
    if (playerAvatar.rollTimer > 0 || playerAvatar.isSwimming) return false;
    const len = Math.hypot(dirX, dirZ) || 1;
    playerAvatar.rollDir = { x: dirX / len, z: dirZ / len };
    playerAvatar.rollTimer = 0.48;
    playerAvatar.isInvulnerable = true;
    return true;
  }

  function tryVaultOrMantle(playerPos, forwardX, forwardZ) {
    if (playerAvatar.vaultTimer > 0 || playerAvatar.isSwimming) return false;
    if (city?.raycastOcclusion) {
      const origin = new BABYLON.Vector3(playerPos.x, playerPos.y + 0.6, playerPos.z);
      const tgt = new BABYLON.Vector3(playerPos.x + forwardX * 1.6, playerPos.y + 0.6, playerPos.z + forwardZ * 1.6);
      const hit = city.raycastOcclusion(origin, tgt, 0.1, false);
      if (!hit) return false;
    }
    playerAvatar.vaultTimer = 0.42;
    return true;
  }

  function updateSwimState(inWater) {
    playerAvatar.isSwimming = !!inWater;
  }

  function updatePlayerAvatarAnim(speed, t, dt, isAiming = false) {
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
      const prog = 1 - playerAvatar.rollTimer / 0.48;
      playerAvatar.torso.rotation.x = prog * Math.PI * 2;
      playerAvatar.legL.rotation.x = 1.1;
      playerAvatar.legR.rotation.x = 1.1;
      if (playerAvatar.rollTimer === 0) {
        playerAvatar.isInvulnerable = false;
        playerAvatar.torso.rotation.x = 0;
      }
      return;
    }
    if (playerAvatar.vaultTimer > 0) {
      playerAvatar.vaultTimer = Math.max(0, playerAvatar.vaultTimer - dt);
      const arc = Math.sin((playerAvatar.vaultTimer / 0.42) * Math.PI);
      playerAvatar.torso.rotation.x = 0.45 * arc;
      playerAvatar.armL.rotation.x = -1.4 * arc;
      playerAvatar.armR.rotation.x = -1.4 * arc;
      playerAvatar.legL.rotation.x = 0.9 * arc;
      playerAvatar.legR.rotation.x = -0.5 * arc;
      return;
    }
    if (playerAvatar.isSwimming) {
      if (speed > 0.5) {
        playerAvatar.torso.rotation.x = 1.35;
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
      return;
    }
    playerAvatar.torso.rotation.x = 0;
    animateHumanoid(playerAvatar, speed, t);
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
      // Raise gun arm slightly when armed + kick back on recoil
      const aimBase = isAiming ? -1.35 : -0.75;
      playerAvatar.armR.rotation.x = aimBase - playerAvatar.recoil * 1.15;
      weaponMesh.position.z = 0.22 - playerAvatar.recoil * 0.32;
    } else {
      playerAvatar.torso.rotation.y = 0;
    }
  }

  // ---- Earth Civilians (40 walking around National Mall, Georgetown, K Street, Launchpad) ----
  // First 8 are Exodus Protesters around the Washington Spire & LuckyStarShip420 Launchpad
  const civilians = [];
  const protesterSpots = [
    // Washington Spire vigil (around 0, 0)
    [-14, 15], [14, 15], [-16, -13], [15, -14],
    // LuckyStarShip420 Launchpad vigil (around 158, -167, safely south of Potomac)
    [140, -146], [154, -144], [166, -148], [148, -154]
  ];
  const civSpots = [
    [-65, 16], [-20, 16], [28, 16], [78, 16], [116, 12],
    [-65, -16], [28, -16], [85, -16], [-135, 65], [-135, 105],
    [-40, 110], [10, 110], [50, 110], [95, 110], [-45, -52],
    [138, -135], [150, -135], [-128, 145], [35, 58], [140, 58]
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
    if (z > 65) return x < -60 ? 'georgetown' : 'kstreet';
    if (x > 95 && z < -90) return 'launchpad';
    return 'mall';
  }

  for (let i = 0; i < 40; i++) {
    const isProtester = i < protesterSpots.length;
    const base = isProtester ? protesterSpots[i] : civSpots[i % civSpots.length];
    const spreadX = isProtester ? 6 : 26;
    const spreadZ = isProtester ? 6 : 22;
    const x = base[0] + (Math.random() - 0.5) * spreadX;
    const z = base[1] + (Math.random() - 0.5) * spreadZ;
    const district = getDistrict(x, z);
    // District-specific civilian outfits
    const outfit = isProtester ? exodusOrange
      : district === 'kstreet' ? kStreetSuitMat
      : district === 'georgetown' ? georgetownMat
      : district === 'launchpad' ? (i % 2 === 0 ? exodusOrange : metroGrey)
      : (i % 4 === 3 ? touristMat : civOutfits[i % civOutfits.length]);
    const headGear = isProtester ? 'cap' : (district === 'georgetown' && i % 2 === 0 ? 'cap' : (i % 4 === 3 ? 'hood' : null));
    const rig = buildHumanoid(outfit, i % 3 === 0 ? playerVisor : null, headGear);
    rig.root.position.set(x, 0.12, z);
    const protestSign = isProtester ? attachProtestSign(rig, i) : null;
    const witnessEye = boxInst(witnessEyeMat, rig.root, 0, 2.35, 0, 0.24, 0.14, 0.14);
    witnessEye.setEnabled(false);
    civilians.push({
      rig,
      witnessEye,
      witnessTimer: 0,
      district,
      pos: new BABYLON.Vector3(x, 0.12, z),
      homePos: isProtester ? new BABYLON.Vector3(base[0], 0.12, base[1]) : null,
      isProtester,
      protestSign,
      rotY: Math.random() * Math.PI * 2,
      speed: isProtester ? (1.4 + Math.random() * 0.8) : district === 'kstreet' ? (2.8 + Math.random() * 1.2) : (2.2 + Math.random() * 1.4),
      crossing: null,
      crossingCooldown: 3 + Math.random() * 14,
      state: 'walk', // 'walk' | 'calm' | 'alert' | 'flee' | 'cower' | 'robbed' | 'down'
      timer: 2 + Math.random() * 5,
      hp: 45,
      respawnTimer: 0,
      phase: Math.random() * 6
    });
  }

  // ---- Metro-Sec Enforcers (dynamically active based on Wanted Level 1-5★) ----
  const cops = [];
  for (let i = 0; i < 10; i++) {
    const rig = buildHumanoid(copArmor, copVisor);
    rig.root.setEnabled(false);
    // Slice 3: red/blue shoulder strobes reusing the vehicle siren hues, phase offset per cop
    const strobeL = boxInst(copStrobeRed, rig.root, -0.38, 1.56, 0, 0.12, 0.08, 0.14);
    const strobeR = boxInst(copStrobeBlue, rig.root, 0.38, 1.56, 0, 0.12, 0.08, 0.14);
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
      hp: 90,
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
      hp: 85,
      fireCd: 1.1 + i * 0.4,
      orbitAngle: (i / 4) * Math.PI * 2,
      orbitSpeed: (i % 2 === 0 ? 1 : -1) * (0.62 + i * 0.08),
      orbitRadius: 14 + i * 2.4,
      hoverBaseY: 5.95 + (i % 3) * 0.52,
      phase: i * 1.57
    });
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
    return { x: vehicle.pos.x + x * 2.1, z: vehicle.pos.z + z * 2.1, sideX: x, sideZ: z };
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
    entity.flinchTimer = 0.16;
    entity.knockX = dirX * force;
    entity.knockZ = dirZ * force;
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

  function reportCrime(x, z, kind = 'gunfire') {
    recentCrimes.push({ x, z, kind, age: 0, reported: false });
    if (recentCrimes.length > 12) recentCrimes.shift();
  }

  function alertCivilians(origin, radius = 26) {
    for (const c of civilians) {
      if (c.state === 'down') continue;
      if (Math.hypot(c.pos.x - origin.x, c.pos.z - origin.z) < radius) {
        c.crossing = null;
        c.state = 'flee';
        c.timer = 6 + Math.random() * 4;
        c.witnessTimer = 4.5;
      }
    }
    reportCrime(origin.x, origin.z, 'disturbance');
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
    if (vehicle && vehicle.driverEntity === ent) vehicle.driverEntity = null;
    if (vehicle && vehicle.driver && vehicle.driver !== 'player') vehicle.driver = null;
    if (ent && ent.pos) {
      const door = vehicle && vehicle.pos
        ? { x: vehicle.pos.x + 2.1, z: vehicle.pos.z + 1.2 }
        : { x: ent.pos.x, z: ent.pos.z };
      ent.pos.set(door.x, ent.pos.y || 0.12, door.z);
      try { ent.rig?.root?.position?.copyFrom?.(ent.pos); } catch (e) { /* headless */ }
      try { ent.rig?.root?.setEnabled?.(true); } catch (e) { /* headless */ }
      cowerCivilian(ent, 6);
    }
    return ent;
  }

  function spawnDriver(vehicle, outfit = null) {
    const rig = buildHumanoid(outfit || metroGrey, null, 'hood');
    const sx = vehicle?.pos ? vehicle.pos.x + 2.1 : 0;
    const sz = vehicle?.pos ? vehicle.pos.z + 1.2 : 0;
    rig.root.position.set(sx, 0.12, sz);
    const civ = {
      rig,
      pos: new BABYLON.Vector3(sx, 0.12, sz),
      homePos: null,
      isProtester: false,
      protestSign: null,
      rotY: Math.random() * Math.PI * 2,
      speed: 2.2 + Math.random() * 1.4,
      crossing: null,
      crossingCooldown: 5,
      state: 'walk',
      timer: 3,
      hp: 45,
      respawnTimer: 0,
      phase: Math.random() * 6
    };
    civilians.push(civ);
    return civ;
  }

  function setCopTarget(cop, target) {
    if (!cop) return;
    cop.targetPos = target ? { x: target.x, z: target.z } : null;
  }

  function update(dt, t, playerPos, playerVehicle, wantedLevel, onCopShot, onCivilianHit, ctx = {}) {
    // Slice 3 trailing context: heat search state, noise, last-known position, witness/evade hooks
    const heat = ctx.heat ?? wantedLevel / 5;
    const heatState = ctx.heatState || (wantedLevel >= 3 ? 'hot' : wantedLevel >= 1 ? 'warm' : 'cold');
    const lastKnownPos = ctx.lastKnownPos || null;
    // Gunfire or impact noise within 14m flees via the alertCivilians radius param (once per event)
    if (ctx.noiseEvent && ctx.noiseEvent !== lastNoiseEvent) {
      lastNoiseEvent = ctx.noiseEvent;
      alertCivilians({ x: ctx.noiseEvent.x, z: ctx.noiseEvent.z }, ctx.noiseEvent.radius ?? 14);
    }
    // Slice 3 witness: a cop within 30m with LOS of the crime position within 6s calls onCrimeWitnessed
    for (let i = recentCrimes.length - 1; i >= 0; i--) {
      const crime = recentCrimes[i];
      crime.age += dt;
      if (crime.age > 6) { recentCrimes.splice(i, 1); continue; }
      if (crime.reported) continue;
      for (const cop of cops) {
        if (!cop.active) continue;
        if (Math.hypot(cop.pos.x - crime.x, cop.pos.z - crime.z) > 30) continue;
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
    for (const c of civilians) {
      if (c.state === 'down') {
        c.crossing = null;
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0) {
          c.state = 'walk';
          c.hp = 45;
          c.rig.root.rotation.x = 0;
          c.rig.root.setEnabled(true);
          if (c.isProtester && c.homePos) {
            c.pos.set(c.homePos.x + (Math.random() - 0.5) * 6, 0.12, c.homePos.z + (Math.random() - 0.5) * 6);
          } else {
            const base = civSpots[Math.floor(Math.random() * civSpots.length)];
            c.pos.set(base[0] + (Math.random() - 0.5) * 20, 0.12, base[1] + (Math.random() - 0.5) * 20);
          }
        }
        continue;
      }

      // Slice 3 ped LOD: hide far peds entirely, keep ground shadows only within 40m
      const lodDist = Math.hypot(c.pos.x - playerPos.x, c.pos.z - playerPos.z);
      if (c.rig.shadow) c.rig.shadow.setEnabled(lodDist < 40);
      if (lodDist > 150) { c.rig.root.setEnabled(false); continue; }
      c.rig.root.setEnabled(true);

      // Check if player vehicle hits civilian
      if (playerVehicle && Math.abs(playerVehicle.speed) > 9 && Math.abs(c.pos.y - playerVehicle.pos.y) < 1.8) {
        if (Math.hypot(c.pos.x - playerVehicle.pos.x, c.pos.z - playerVehicle.pos.z) < 2.6) {
          c.hp = 0;
          c.state = 'down';
          c.respawnTimer = 14;
          c.rig.root.rotation.x = Math.PI / 2;
          onCivilianHit?.(c);
          alertCivilians(c.pos, 14);
          continue;
        }
      }

      c.timer -= dt;
      c.crossingCooldown -= dt;
      let spd = c.speed;
      if (!c.isProtester && c.state === 'walk' && !c.crossing && c.crossingCooldown <= 0) {
        const entry = city.findCrosswalk(c.pos);
        if (entry) c.crossing = { entry, entered: false, timeRemaining: 24 };
        c.crossingCooldown = 7 + Math.random() * 13;
      }
      if (c.state === 'cower' || c.state === 'robbed') {
        // Hijack victims cower 6s (robbed holds longer), then flee
        spd = 0;
        c.rig.armL.rotation.x = -0.9;
        c.rig.armR.rotation.x = -0.9;
        if (c.timer <= 0) { c.state = 'flee'; c.timer = 6 + Math.random() * 4; }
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
      if (city.resolveCircleCollision(c.pos, 0.6, 1.8) ||
          Math.abs(c.pos.x) > WORLD_BOUNDS.maxX - 14 ||
          Math.abs(c.pos.z) > WORLD_BOUNDS.maxZ - 14 ||
          (c.pos.z < -98 && c.pos.z > -133)) {
        c.rotY += Math.PI * 0.75;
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
      c.rig.root.position.copyFrom(c.pos);
      c.rig.root.rotation.y = c.rotY;
      c.rig.root.rotation.x = c.flinchTimer > 0 ? -0.32 * (c.flinchTimer / 0.16) : 0;
      // Slice 3 LOD: skip limb swing beyond 60m; cower/robbed hold a hands-up pose
      if (lodDist < 60) animateHumanoid(c.rig, spd, t, c.phase);
      if (c.state === 'cower' || c.state === 'robbed') {
        c.rig.armL.rotation.x = -0.9;
        c.rig.armR.rotation.x = -0.9;
      }
      if (c.isProtester) {
        // Hold & gently pump the glowing holographic protest sign above shoulder
        c.rig.armL.rotation.x = -2.45 + Math.sin(t * 4.4 + c.phase) * 0.16;
      }
    }

    // Update Metro-Sec Enforcers based on Wanted Level
    // Slice 3: cop budget comes from WANTED_TUNING instead of wanted*2
    const budget = WANTED_TUNING?.copBudget;
    const clampedWanted = Math.max(0, Math.min(wantedLevel, (budget ? budget.length : 6) - 1, 5));
    const desiredCops = wantedLevel === 0 ? 0 : Math.min(cops.length, budget ? (budget[clampedWanted] ?? wantedLevel * 2) : wantedLevel * 2);
    let activeCount = 0;
    for (const cop of cops) if (cop.active) activeCount++;

    for (const cop of cops) {
      if (!cop.active) {
        if (activeCount < desiredCops) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 32 + Math.random() * 18;
          const sx = Math.max(WORLD_BOUNDS.minX + 20, Math.min(WORLD_BOUNDS.maxX - 20, playerPos.x + Math.cos(ang) * dist));
          const sz = Math.max(WORLD_BOUNDS.minZ + 20, Math.min(WORLD_BOUNDS.maxZ - 20, playerPos.z + Math.sin(ang) * dist));
          if (sz > -100 || sz < -134) {
            cop.pos.set(sx, 0.12, sz);
            cop.hp = 70 + wantedLevel * 18;
            cop.active = true;
            cop.rig.root.setEnabled(true);
            cop.rig.root.position.copyFrom(cop.pos);
            activeCount++;
          }
        }
        continue;
      }

      if (wantedLevel === 0) {
        cop.active = false;
        cop.rig.root.setEnabled(false);
        continue;
      }

      // Slice 3: manual target override, else converge on lastKnownPos + sweep when unseen
      const pursuit = cop.targetPos || playerPos;
      const seenDist = Math.hypot(playerPos.x - cop.pos.x, playerPos.z - cop.pos.z);
      const playerUnseen = !cop.targetPos && seenDist > 45;
      let dx = pursuit.x - cop.pos.x;
      let dz = pursuit.z - cop.pos.z;
      let dist = Math.hypot(dx, dz);
      if (playerUnseen && lastKnownPos && wantedLevel > 0) {
        const sweepR = 10 + (cops.indexOf(cop) % 4) * 10;
        dx = (lastKnownPos.x + Math.sin(t * 0.7 + cop.phase) * sweepR) - cop.pos.x;
        dz = (lastKnownPos.z + Math.cos(t * 0.7 + cop.phase) * sweepR) - cop.pos.z;
        dist = Math.hypot(dx, dz);
      }

      // Despawn if player outran them far away
      if (dist > 95) {
        cop.active = false;
        cop.rig.root.setEnabled(false);
        continue;
      }

      // Knock down if player rams them with vehicle
      if (playerVehicle && Math.abs(playerVehicle.speed) > 12 && dist < 2.7) {
        cop.hp = 0;
        cop.active = false;
        cop.rig.root.setEnabled(false);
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
      const moveSpd = (fxDisabled || immune || cop.inCover) ? 0
        : isInterceptor ? 9.6
        : (dist > 16 ? 7.8 + wantedLevel * 0.5 : (dist < 10 ? 0 : 4.2));
      if (moveSpd > 0) {
        const flankAngle = (cop.role === 'flank' && dist < 22) ? (cop.phase > 3 ? 0.55 : -0.55) : 0;
        cop.pos.x += Math.sin(cop.rotY + flankAngle) * moveSpd * dt;
        cop.pos.z += Math.cos(cop.rotY + flankAngle) * moveSpd * dt;
      }
      if (isInterceptor && playerVehicle?.pos && dist < 3.4) {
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
      cop.rig.root.position.copyFrom(cop.pos);
      cop.rig.root.rotation.y = cop.rotY;
      cop.rig.root.rotation.x = cop.flinchTimer > 0 ? -0.28 * (cop.flinchTimer / 0.16) : (cop.inCover ? 0.35 : 0);
      // Slice 3 LOD: limb swing only within 60m; ground shadows only within 40m
      if (seenDist < 60 && !fxDisabled) {
        animateHumanoid(cop.rig, moveSpd, t, cop.phase);
        if (immune) cop.rig.armR.rotation.x = -2.2; // Diplomatic Immunity salute
      }
      if (cop.rig.shadow) cop.rig.shadow.setEnabled(seenDist < 40);
      if (cop.visionCone) {
        cop.visionCone.setEnabled(seenDist < 55 && !immune);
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
      if (!fxDisabled && !immune && !cop.inCover && dist < 36 && cop.fireCd <= 0) {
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
          if (Math.hypot(playerPos.x - cop.pos.x, playerPos.z - cop.pos.z) < 40) { seen = true; break; }
        }
        if (!seen) {
          for (const d of drones) {
            if (!d.active) continue;
            if (Math.hypot(playerPos.x - d.pos.x, playerPos.z - d.pos.z) < 40) { seen = true; break; }
          }
        }
        if (!seen) { ctx.evadedFired = true; ctx.onEvaded?.(); }
      }
    }

    // Update Metro-Sec Aerial Pursuit Drones (active at Wanted >= 3★, up to 4 drones)
    const desiredDrones = wantedLevel < 3 ? 0 : Math.min(drones.length, wantedLevel - 1);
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
          d.hp = 75 + wantedLevel * 15;
          d.fireCd = 0.9 + Math.random() * 0.8;
          d.active = true;
          d.root.setEnabled(true);
          d.root.position.copyFrom(d.pos);
          activeDrones++;
        }
        continue;
      }

      if (wantedLevel < 3 || d.hp <= 0) {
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
      const horizDist = Math.hypot(dx, dz);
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
      if (horizDist < 38 && d.fireCd <= 0) {
        d.fireCd = Math.max(0.75, 1.85 - wantedLevel * 0.2);
        onCopShot?.(d);
      }
    }
  }

  return {
    playerAvatar,
    animateHumanoid,
    setPlayerWeaponVisual,
    triggerPlayerAttackAnim,
    updatePlayerAvatarAnim,
    startSlide,
    startDodgeRoll,
    tryVaultOrMantle,
    updateSwimState,
    getWeaponNoiseRadius,
    applyWeaponSynergy,
    setDiplomaticImmunity,
    applyHitFlinch,
    civilians,
    cops,
    drones,
    alertCivilians,
    reportCrime,
    setCivState,
    cowerCivilian,
    robCivilian,
    ejectDriver,
    spawnDriver,
    setCopTarget,
    updateTaxiPassenger,
    releaseTaxiPassenger,
    update
  };
}
