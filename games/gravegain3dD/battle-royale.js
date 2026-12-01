import * as B from '../gravegain3dC/vendor/babylon-arena.js';
import { createAudioEngine } from './audio.js';
import {
  ammoLabel, cancelReload, consumeShot, createGunState, gunItemById, startReload, updateReload,
} from './guns.js';
import { buildFuturisticDC } from './city-builder.js';
import { WORLD_BOUNDS, DISTRICTS } from './city-data.js';

// Battle Royale across the whole of Neo-DC: drop in, loot up, outlast 15 rivals
// as the storm ring closes over the live city (buildings, streets, water and
// all). Movement, sight lines and ground height all run through the real
// city collision + surface queries — no separate arena.
const RIVALS = 15;
const STORM_RADII = [800, 520, 330, 190, 90, 0];
const DROP_HEIGHT = 130;
const WORLD = {
  minX: WORLD_BOUNDS.minX + 30,
  maxX: WORLD_BOUNDS.maxX - 30,
  minZ: WORLD_BOUNDS.minZ + 30,
  maxZ: WORLD_BOUNDS.maxZ - 30,
};
const WEAPONS = {
  pulse: { damage: 25, range: 57, interval: .39 },
  smg: { damage: 15, range: 38, interval: .11 },
  rail: { damage: 64, range: 110, interval: .82 },
};
const V = (x, y, z) => new B.Vector3(x, y, z);
const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const choose = (values) => values[Math.floor(Math.random() * values.length)];
const weapon = (id) => ({ ...gunItemById(id), ...createGunState(gunItemById(id)), ...WEAPONS[id] });

// Fraction of the segment [from, to] that stays visible before city geometry
// blocks it (1 = fully clear). Replaces the old arena-box ray march.
function sightFraction(city, from, to, margin = 0.05) {
  const total = B.Vector3.Distance(from, to);
  if (total < 1e-4) return 1;
  const clear = city.raycastOcclusion(from, to, margin, false);
  return Math.min(1, B.Vector3.Distance(from, clear) / total);
}

function cameraFraction(city, from, to) {
  const total = B.Vector3.Distance(from, to);
  if (total < 1e-4) return 1;
  const clear = city.raycastOcclusion(from, to, 0.45, true);
  return Math.min(1, B.Vector3.Distance(from, clear) / total);
}

export function buildBattleRoyaleModels(scene) {
  const material = (name, color, glow = null) => {
    const mat = new B.StandardMaterial(name, scene);
    mat.diffuseColor = B.Color3.FromHexString(color);
    mat.specularColor.set(.12, .12, .14);
    if (glow) mat.emissiveColor = B.Color3.FromHexString(glow);
    return mat;
  };
  const runner = material('envoy-armor', '#38658f');
  const rivalMats = ['#d76b6f', '#d8a258', '#a97ec2'].map((color) => material('rival-armor', color));
  const civMats = ['#7d8aa0', '#a08a7d', '#6f8a6f', '#8a7d9c'].map((color, i) => material('civ-cloth-' + i, color));
  const helmet = material('runner-helmet', '#17223a');
  const steel = material('rail-steel', '#515e79');
  const teal = material('rail-teal', '#73f1ff', '#238097');
  const buggyPaints = ['#e8b93c', '#3cc8e8', '#e85c5c'].map((color, i) => material('buggy-paint-' + i, color, null));
  const buggyDark = material('buggy-dark', '#1c2333');
  const tireMat = material('buggy-tire', '#0c0e14');

  function box(name, x, y, z, w, h, d, mat) {
    const mesh = B.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
    mesh.position.set(x, y, z);
    mesh.material = mat;
    mesh.isPickable = false;
    return mesh;
  }

  function actor(name, mat) {
    const root = new B.TransformNode(name, scene);
    const parts = [
      ['torso', 0, 1.21, 0, .79, .83, .43, mat],
      ['head', 0, 1.92, 0, .46, .39, .44, helmet],
      ['visor', 0, 1.92, .23, .36, .103, .065, teal],
      ['left-leg', -.22, .42, 0, .27, .81, .33, mat],
      ['right-leg', .22, .42, 0, .27, .81, .33, mat],
      ['left-arm', -.53, 1.23, .18, .23, .26, .64, mat],
      ['right-arm', .53, 1.23, .18, .23, .26, .64, mat],
      ['blaster', .49, 1.31, .58, .19, .18, .64, steel],
    ];
    const legs = [];
    let headMesh = null;
    let visorMesh = null;
    let armL = null;
    let armR = null;
    for (const [part, x, y, z, w, h, d, material] of parts) {
      const mesh = box(part, x, y, z, w, h, d, material);
      mesh.parent = root;
      if (part.endsWith('leg')) legs.push(mesh);
      if (part === 'head') headMesh = mesh;
      if (part === 'visor') visorMesh = mesh;
      if (part === 'left-arm') armL = mesh;
      if (part === 'right-arm') armR = mesh;
    }
    return { root, legs, headMesh, visorMesh, armL, armR, pos: root.position, hp: 100, shield: 0, cooldown: 0, stride: 0 };
  }

  // Driveable dune buggy: tub body, roll cage, bench, 4 spinning wheels.
  // Returns { root, wheels, pos } — physics lives in startBattleRoyale.
  function buggy(name, paint) {
    const root = new B.TransformNode(name, scene);
    const put = (part, x, y, z, w, h, d, mat) => {
      const mesh = box(part, x, y, z, w, h, d, mat);
      mesh.parent = root;
      return mesh;
    };
    put('tub', 0, .62, 0, 1.9, .55, 3.6, paint);
    put('hood', 0, .95, 1.35, 1.7, .28, 1.1, paint);
    put('bench', 0, .95, -.7, 1.5, .5, .7, buggyDark);
    put('dash', 0, 1.05, .45, 1.6, .3, .3, buggyDark);
    put('column', -.35, 1.0, .28, .09, .5, .09, buggyDark);
    const steerWheel = B.MeshBuilder.CreateTorus('wheel', { diameter: .52, thickness: .07, tessellation: 12 }, scene);
    steerWheel.parent = root;
    steerWheel.position.set(-.35, 1.28, .22);
    steerWheel.rotation.x = -.5;
    steerWheel.material = buggyDark;
    for (const sx of [-1, 1]) {
      put('cage-' + (sx < 0 ? 'l' : 'r'), sx * .8, 1.55, -.5, .09, 1.1, .09, steel);
    }
    put('cage-top', 0, 2.1, -.5, 1.7, .09, 1.2, steel);
    const lightbar = put('lightbar', 0, 1.35, 1.85, 1.2, .16, .16, teal);
    const wheels = [];
    for (const [sx, sz] of [[-1, 1.25], [1, 1.25], [-1, -1.25], [1, -1.25]]) {
      const tire = B.MeshBuilder.CreateCylinder('tire', { diameter: .78, height: .5, tessellation: 10 }, scene);
      tire.rotation.z = Math.PI / 2;
      tire.material = tireMat;
      tire.isPickable = false;
      const hub = new B.TransformNode('hub', scene);
      hub.parent = root;
      hub.position.set(sx * 1.05, .39, sz);
      tire.parent = hub;
      wheels.push({ mesh: tire, hub, front: sz > 0 });
    }
    return { root, wheels, lightbar, steerWheel, pos: root.position };
  }

  const canopyMat = material('glider-cloth', '#dfb777', '#765521');
  canopyMat.backFaceCulling = false;
  const playerTracer = material('envoy-round', '#93edff', '#72dcff');
  const botTracer = material('rival-round', '#ffb197', '#ff8d5e');
  const pickupMaterials = {
    smg: material('smg-pickup', '#99d2ff', '#3381b9'),
    rail: material('rail-pickup', '#e3bbff', '#8044bc'),
    ammo: material('ammo-pickup', '#ffe091', '#ad731c'),
    health: material('health-pickup', '#83ffae', '#29945b'),
    shield: material('shield-pickup', '#72eafd', '#1585ad'),
  };
  const stormMat = material('storm-wall', '#6344a9', '#503788');
  stormMat.alpha = .20;
  stormMat.backFaceCulling = false;
  const wall = B.MeshBuilder.CreateCylinder('storm-wall', {
    diameter: 2, height: 60, tessellation: 96, cap: 0,
  }, scene);
  wall.position.y = 30;
  wall.material = stormMat;
  return { box, actor, buggy, runner, rivalMats, civMats, buggyPaints, canopyMat, playerTracer, botTracer, pickupMaterials, wall };
}

export function buildDropCanopy(scene, world, root) {
  const canopy = B.MeshBuilder.CreateSphere('drop-canopy', {
    diameterX: 4.2, diameterY: 1.65, diameterZ: 2.5, slice: .5, segments: 12,
  }, scene);
  canopy.parent = root;
  canopy.position.y = 4.05;
  canopy.material = world.canopyMat;
  canopy.isPickable = false;
  const straps = [-1, 1].map((side) => {
    const strap = world.box('drop-strap', side * .91, 2.7, 0, .025, 3.43, .025, world.canopyMat);
    strap.rotation.z = side * -.56;
    strap.parent = root;
    return strap;
  });
  return { canopy, straps };
}

export function buildLootPickup(scene, world, kind, x, ground, z) {
  const mesh = B.MeshBuilder.CreateBox('loot-' + kind, { size: .72 }, scene);
  mesh.position.set(x, ground + .7, z);
  mesh.material = world.pickupMaterials[kind];
  mesh.isPickable = false;
  const beam = B.MeshBuilder.CreateCylinder('loot-beacon', {
    diameterTop: .025, diameterBottom: .12, height: 2.2, tessellation: 6,
  }, scene);
  beam.position.set(x, ground + 1.15, z);
  beam.material = mesh.material;
  beam.isPickable = false;
  return { mesh, beam };
}

export function startBattleRoyale() {
  const el = (id) => document.getElementById(id);
  const canvas = el('renderCanvas');
  const engine = new B.Engine(canvas, true, { stencil: true });
  const resize = () => {
    engine.setHardwareScalingLevel(Math.max(1, window.devicePixelRatio / 1.4));
    engine.resize();
  };
  resize();
  window.addEventListener('resize', resize);
  const scene = new B.Scene(engine);
  const hud = el('royale-hud');
  scene.clearColor = new B.Color4(.05, .07, .14, 1);
  scene.fogMode = B.Scene.FOGMODE_LINEAR;
  scene.fogColor = new B.Color3(.10, .12, .20);
  scene.fogStart = 260;
  scene.fogEnd = 1500;
  const light = new B.HemisphericLight('neodc-dusk', V(.55, 1, .28), scene);
  light.intensity = 1.22;
  light.groundColor = new B.Color3(.31, .28, .51);
  const sun = new B.DirectionalLight('neodc-sun', V(-.4, -1, -.25), scene);
  sun.diffuse = new B.Color3(1.0, .9, .78);
  sun.intensity = .85;
  const camera = new B.UniversalCamera('royale-camera', V(20, 96, -105), scene);
  camera.minZ = .12;
  camera.maxZ = 2600;
  camera.setTarget(V(0, 0, 0));
  const world = buildBattleRoyaleModels(scene);
  const audio = createAudioEngine();
  const map = el('royale-map').getContext('2d');
  const crosshair = document.querySelector('.royale-crosshair');
  // ---- First-person view rig: gun viewmodel, combat lights, hit widgets ----
  let aiming = false;
  let recoil = 0;
  let bloom = 0;
  let flashT = 0;
  let blastT = 0;
  let danceT = 0;
  let hitDirT = 0;
  let hitDirAngle = 0;
  let bobPhase = 0;
  let bobAmp = 0;
  let lastStride = 0;
  let slurpT = 0;
  const stats = { shots: 0, hits: 0, roadkills: 0, driven: 0 };
  const BASE_FOV = .85;
  camera.fov = BASE_FOV;
  // Warm headlight cone for the driven buggy + reusable combat flashes.
  const headlight = new B.SpotLight('buggy-headlight', V(0, 2, 0), V(0, -.25, 1), Math.PI / 3.4, 1.6, scene);
  headlight.diffuse = new B.Color3(1, .95, .82);
  headlight.specular = new B.Color3(1, .95, .82);
  headlight.intensity = 0;
  // The slimmed vendor build exports SpotLight but no PointLight, so the two
  // combat flashes are narrow spotlights aimed at the action instead.
  const blastLight = new B.SpotLight('blast-flash', V(0, 40, 0), V(0, -1, 0), Math.PI / 2.4, 1.2, scene);
  blastLight.diffuse = new B.Color3(1, .62, .25);
  blastLight.intensity = 0;
  const flashLight = new B.SpotLight('muzzle-flash', V(0, 40, 0), V(0, -1, 0), Math.PI / 2.8, 1.4, scene);
  flashLight.diffuse = new B.Color3(1, .85, .5);
  flashLight.intensity = 0;
  const fireBlast = (at, height = 1.2) => {
    blastLight.position.copyFrom(at.add(V(0, height + 6, 0)));
    blastLight.setDirectionToTarget(at);
    blastT = .28;
  };
  // In-view gun: receiver, barrel, glowing dot sight, grip, muzzle tip.
  const gunRig = new B.TransformNode('gun-rig', scene);
  gunRig.parent = camera;
  const gunMetal = new B.StandardMaterial('gun-view', scene);
  gunMetal.diffuseColor = B.Color3.FromHexString('#232a3d');
  gunMetal.specularColor.set(.35, .35, .4);
  const gunGlow = new B.StandardMaterial('gun-glow', scene);
  gunGlow.diffuseColor = B.Color3.FromHexString('#0c0e14');
  gunGlow.emissiveColor = B.Color3.FromHexString('#5ff2ff');
  const gunPart = (name, x, y, z, w, h, d, mat) => {
    const mesh = B.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
    mesh.parent = gunRig;
    mesh.position.set(x, y, z);
    mesh.material = mat;
    mesh.isPickable = false;
    return mesh;
  };
  gunPart('vm-receiver', .3, -.28, .55, .09, .13, .42, gunMetal);
  gunPart('vm-barrel', .3, -.26, .88, .05, .05, .34, gunMetal);
  gunPart('vm-sight', .3, -.2, .6, .035, .035, .035, gunGlow);
  gunPart('vm-grip', .3, -.37, .44, .07, .15, .08, gunMetal);
  gunPart('vm-stock', .3, -.29, .3, .08, .1, .14, gunMetal);
  const muzzleTip = new B.TransformNode('vm-muzzle', scene);
  muzzleTip.parent = gunRig;
  muzzleTip.position.set(.3, -.26, 1.06);
  const flashMat = new B.StandardMaterial('flash-core', scene);
  flashMat.diffuseColor = B.Color3.FromHexString('#201408');
  flashMat.emissiveColor = B.Color3.FromHexString('#ffb13d');
  const flashMesh = B.MeshBuilder.CreateSphere('flash-core', { diameter: .15 }, scene);
  flashMesh.parent = gunRig;
  flashMesh.position.copyFrom(muzzleTip.position);
  flashMesh.material = flashMat;
  flashMesh.isPickable = false;
  flashMesh.setEnabled(false);
  // Floating damage numbers (DOM, pooled).
  const dmgLayer = document.createElement('div');
  dmgLayer.style.cssText = 'position:absolute;left:50%;top:46%;pointer-events:none;';
  hud.appendChild(dmgLayer);
  const dmgPool = [];
  for (let i = 0; i < 10; i++) {
    const chip = document.createElement('div');
    chip.style.cssText = 'position:absolute;transform:translate(-50%,-50%);font:700 19px/1 system-ui;color:#fff;text-shadow:0 0 6px #000,0 2px 2px #000;opacity:0;';
    dmgLayer.appendChild(chip);
    dmgPool.push({ chip, ttl: 0, x: 0, y: 0 });
  }
  const showDamageNumber = (amount, kill) => {
    const slot = dmgPool.find((d) => d.ttl <= 0) || dmgPool[0];
    slot.ttl = .8;
    slot.x = (Math.random() - .5) * 90;
    slot.y = (Math.random() - .5) * 50 - 10;
    slot.chip.textContent = Math.round(amount);
    slot.chip.style.color = kill ? '#ffd94d' : '#ffffff';
    slot.chip.style.fontSize = kill ? '26px' : '19px';
  };
  const pumpDamageNumbers = (dt) => {
    for (const d of dmgPool) {
      if (d.ttl <= 0) { d.chip.style.opacity = 0; continue; }
      d.ttl -= dt;
      d.y -= dt * 46;
      d.chip.style.opacity = Math.min(1, d.ttl * 2.4);
      d.chip.style.transform = `translate(calc(-50% + ${d.x.toFixed(1)}px), calc(-50% + ${d.y.toFixed(1)}px))`;
    }
  };
  // Hit-direction arc: red slash on the side the shot came from.
  const hitDir = document.createElement('div');
  hitDir.style.cssText = 'position:absolute;left:50%;top:50%;width:150px;height:150px;margin:-75px 0 0 -75px;opacity:0;pointer-events:none;';
  const hitArc = document.createElement('div');
  hitArc.style.cssText = 'position:absolute;left:50%;top:-8px;width:64px;height:14px;margin-left:-32px;border-radius:8px;background:radial-gradient(ellipse at center,#ff5d7a 0%,rgba(255,93,122,0) 75%);';
  hitDir.appendChild(hitArc);
  hud.appendChild(hitDir);
  const deployBtn = el('royale-deploy');
  deployBtn.disabled = true;
  deployBtn.textContent = 'Building Neo-DC…';
  el('royale-title').textContent = 'Battle Royale';
  el('royale-description').textContent = 'Neo-DC · 16 drop in · last one standing. Building the city…';
  el('royale-panel').hidden = false;

  const params = new URLSearchParams(location.search || '');
  const softwareGL = /SwiftShader|llvmpipe|Software/i.test(String(engine.getGlInfo?.()?.renderer || ''));
  const megaOpt = Number(params.get('mega'));
  const megaDetail = Number.isFinite(megaOpt) ? Math.max(0, Math.min(3, megaOpt | 0)) : (softwareGL ? 1 : 3);
  const cityDetail = softwareGL ? 0 : 2;
  const city = buildFuturisticDC(scene, undefined, { megaDetail });

  const player = world.actor('envoy', world.runner);
  const { canopy, straps } = buildDropCanopy(scene, world, player.root);
  const RIVAL_TAGS = ['VEX', 'HALO', 'JOLT', 'GRIM', 'ONYX', 'PIKE', 'SLATE', 'RUIN', 'FLINT', 'MIRA', 'DUSK', 'REX', 'NOVA', 'KODA', 'ZEPH'];
const rivals = Array.from({ length: RIVALS }, (_, i) => {
  const bot = world.actor('rival-' + i, world.rivalMats[i % 3]);
  bot.tag = RIVAL_TAGS[i % RIVAL_TAGS.length];
  return bot;
});
  const contestants = [player, ...rivals];
  const loot = [];
  const traces = [];
  // Arena population: wandering civilians + driveable buggies.
  const CIVS = 12;
  const BUGGIES = 5;
  const civs = [];
  const buggies = [];
  let playerBuggy = null;
  let lastKillNotice = '';
  const storm = { stage: 0, time: 0, radius: STORM_RADII[0], center: V(0, 0, 0), end: V(0, 0, 0) };
  let phase = 'ready';
  let paused = false;
  let dropTime = 0;
  let yaw = 0;
  let pitch = 0;
  let jumpSpeed = 0;
  let loadout = [];
  let slot = 0;
  let eliminations = 0;
  let playerPlacement = 0;
  let noticeTime = 0;
  let damageTime = 0;
  let shake = 0;
  let hintCd = 0;
  let hitTime = 0;
  let hudTime = 0;
  let matchTime = 0;
  let worldTime = 0;
  const keys = new Set();
  let firing = false;
  let shotQueued = false;
  let jumping = false;
  let aimPointer = null;
  let movePointer = null;
  const stick = el('royale-move');
  const stickKnob = stick.firstElementChild;
  let stickX = 0;
  let stickY = 0;
  let reduceFlash = false;

  try {
    const settings = JSON.parse(localStorage.getItem('gravegain3dd_dc_save_v3'))?.settings;
    if (settings) {
      audio.applySavePayload({ muted: settings.muted, masterVolume: settings.master });
      reduceFlash = settings.reduceFlash === true;
    }
  } catch {
    // The arena works when browser storage is unavailable.
  }

  for (const contestant of contestants) contestant.root.setEnabled(false);

  // Queued notices: rapid kills line up instead of overwriting each other.
  const noticeQueue = [];
  function setNotice(message, seconds = 2.1) {
    noticeQueue.push({ message, seconds });
    if (noticeQueue.length > 4) noticeQueue.shift();
  }
  function pumpNotices(dt) {
    noticeTime -= dt;
    if (noticeTime > 0) return;
    const next = noticeQueue.shift();
    el('royale-notice').textContent = next ? next.message : '';
    noticeTime = next ? next.seconds : 0;
  }

  function showPanel(title, description, action) {
    el('royale-title').textContent = title;
    el('royale-description').textContent = description;
    el('royale-deploy').textContent = action;
    canvas.tabIndex = -1;
    hud.inert = true;
    el('royale-panel').hidden = false;
    el('royale-deploy').focus();
  }

  function clearInputs() {
    keys.clear();
    firing = shotQueued = jumping = false;
    aimPointer = movePointer = null;
    stickX = stickY = 0;
    stickKnob.style.translate = '';
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
  }

  function surfaceAt(pos) {
    return city.getSurfaceHeight(pos.x, pos.z, pos.y + 0.5, 0.55);
  }

  function openGround(x, z, y = 0) {
    if (x < WORLD.minX || x > WORLD.maxX || z < WORLD.minZ || z > WORLD.maxZ) return false;
    try {
      if (city.isWaterAt(x, z).inWater) return false;
    } catch { /* treat as land when the query is unavailable */ }
    const probe = { x, y, z };
    return !city.resolveCircleCollision(probe, 0.62, 2);
  }

  function move(contestant, dx, dz) {
    const { pos } = contestant;
    const x = pos.x;
    const z = pos.z;
    pos.x += dx;
    pos.z += dz;
    city.resolveCircleCollision(pos, 0.45, 1.9);
    const moved = Math.hypot(pos.x - x, pos.z - z);
    contestant.stride += moved * 3.45;
    const gait = moved > .006 ? Math.sin(contestant.stride) * .56 : 0;
    contestant.legs[0].rotation.x = gait;
    contestant.legs[1].rotation.x = -gait;
    return moved;
  }

  function addLoot(kind, x, z) {
    const ground = city.getSurfaceHeight(x, z, 60, 0.55);
    if (!openGround(x, z, ground)) return;
    const { mesh, beam } = buildLootPickup(scene, world, kind, x, ground, z);
    loot.push({ kind, mesh, beam, ground });
  }

  function removeLoot(index) {
    loot[index].mesh.dispose();
    loot[index].beam.dispose();
    loot.splice(index, 1);
  }

  function aimDirection() {
    return V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  }

  function updateCamera(dt = .016) {
    // First-person eye: driver-seat head in the buggy, boots-on-ground otherwise.
    const forward = aimDirection();
    const eye = playerBuggy
      ? playerBuggy.pos.add(V(Math.sin(playerBuggy.rotY) * .35, 1.66, Math.cos(playerBuggy.rotY) * .35))
      : player.pos.add(V(0, 1.66, 0));
    // Head bob tracks real stride so the sway freezes the moment you stop.
    const strideV = dt > 0 ? (player.stride - lastStride) / dt : 0;
    lastStride = player.stride;
    bobAmp += (clamp(strideV / 5, 0, 1) - bobAmp) * Math.min(1, 7 * dt);
    bobPhase += dt * (2 + strideV * 1.1);
    eye.y += Math.sin(bobPhase * 2) * .045 * bobAmp;
    eye.x += Math.cos(bobPhase) * .03 * bobAmp;
    if (shake > .01 && !reduceFlash) {
      eye.x += (Math.random() - .5) * shake * .9;
      eye.y += (Math.random() - .5) * shake * .6;
      eye.z += (Math.random() - .5) * shake * .9;
    }
    camera.position.copyFrom(eye);
    // Recoil nudges the view up for a kick that always recovers.
    const target = eye.add(forward);
    target.y += recoil * .5;
    camera.setTarget(target);
    // Sprint widens, ADS tightens the field of view.
    const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const wantFov = aiming ? .5 : sprinting ? .93 : BASE_FOV;
    camera.fov += (wantFov - camera.fov) * Math.min(1, 9 * dt);
    // Strafe lean + bob sway roll the horizon a touch.
    const lean = (Number(keys.has('KeyD')) - Number(keys.has('KeyA'))) * .035 + Math.sin(bobPhase) * .008 * bobAmp;
    const leanLen = Math.hypot(lean, 1);
    camera.upVector.set(lean / leanLen, 1 / leanLen, 0);
    // Your own head would block the lens: keep the body, lose the skull.
    if (player.headMesh.isEnabled()) {
      player.headMesh.setEnabled(false);
      player.visorMesh.setEnabled(false);
    }
    // Gun rig: ADS centers it, recoil kicks it, stride bobs it.
    const rigGoal = aiming ? { x: -.3, y: .1, z: .02 } : { x: 0, y: 0, z: 0 };
    const rigK = Math.min(1, 11 * dt);
    gunRig.position.x += (rigGoal.x - gunRig.position.x) * rigK;
    gunRig.position.y += ((rigGoal.y + Math.sin(bobPhase * 2) * .012 * bobAmp) - gunRig.position.y) * rigK;
    gunRig.position.z += (rigGoal.z + recoil * .22 - gunRig.position.z) * rigK;
    gunRig.rotation.x = recoil * .16;
    flashT = Math.max(0, flashT - dt);
    flashMesh.setEnabled(flashT > 0);
    flashLight.intensity = flashT > 0 ? 2.6 : 0;
    if (flashT > 0) {
      flashLight.position.copyFrom(muzzleTip.getAbsolutePosition());
      flashLight.setDirectionToTarget(muzzleTip.getAbsolutePosition().add(forward.scale(10)));
    }
    blastT = Math.max(0, blastT - dt);
    blastLight.intensity = blastT > 0 ? 3.2 * (blastT / .28) : 0;
    // The headlight tracks whichever frame you are driving.
    if (playerBuggy && playerBuggy.hp > 0) {
      headlight.position.set(playerBuggy.pos.x, playerBuggy.pos.y + 1.5, playerBuggy.pos.z);
      headlight.setDirectionToTarget(playerBuggy.pos.add(V(Math.sin(playerBuggy.rotY) * 12, .2, Math.cos(playerBuggy.rotY) * 12)));
      headlight.intensity = 1.7;
    } else {
      headlight.intensity = 0;
    }
    // Hit-direction arc + crosshair bloom.
    hitDirT = Math.max(0, hitDirT - dt);
    hitDir.style.opacity = hitDirT > 0 ? Math.min(1, hitDirT * 1.6) : 0;
    hitDir.style.transform = `rotate(${hitDirAngle}rad)`;
    crosshair.style.transform = `translate(-50%,-50%) scale(${(1 + (aiming ? .15 : .5) * bloom + (aiming ? .7 : 1)).toFixed(3)})`;
    pumpDamageNumbers(dt);
  }

  function drawMap() {
    const size = map.canvas.width;
    const spanX = WORLD.maxX - WORLD.minX;
    const spanZ = WORLD.maxZ - WORLD.minZ;
    const mx = (x) => (x - WORLD.minX) / spanX * size;
    const mz = (z) => size - (z - WORLD.minZ) / spanZ * size;
    map.fillStyle = '#171c32';
    map.fillRect(0, 0, size, size);
    map.strokeStyle = '#3a4666';
    map.lineWidth = 1;
    for (const d of DISTRICTS) {
      if (d.x1 <= WORLD.minX || d.x0 >= WORLD.maxX || d.z1 <= WORLD.minZ || d.z0 >= WORLD.maxZ) continue;
      map.strokeRect(mx(d.x0), mz(d.z1), (d.x1 - d.x0) / spanX * size, (d.z1 - d.z0) / spanZ * size);
    }
    const rx = storm.radius / spanX * size;
    const rz = storm.radius / spanZ * size;
    map.beginPath();
    map.rect(0, 0, size, size);
    map.moveTo(mx(storm.center.x) + rx, mz(storm.center.z));
    map.ellipse(mx(storm.center.x), mz(storm.center.z), rx, rz, 0, 0, Math.PI * 2);
    map.fillStyle = '#8542bc60';
    map.fill('evenodd');
    map.beginPath();
    map.ellipse(mx(storm.center.x), mz(storm.center.z), rx, rz, 0, 0, Math.PI * 2);
    map.strokeStyle = '#d8adff';
    map.lineWidth = 2;
    map.stroke();
    if (storm.stage < STORM_RADII.length - 1) {
      map.beginPath();
      map.ellipse(mx(storm.end.x), mz(storm.end.z),
        STORM_RADII[storm.stage + 1] / spanX * size, STORM_RADII[storm.stage + 1] / spanZ * size,
        0, 0, Math.PI * 2);
      map.setLineDash([3, 3]);
      map.strokeStyle = '#f7ebff';
      map.lineWidth = 1;
      map.stroke();
      map.setLineDash([]);
    }
    for (const bot of rivals) {
      if (bot.hp <= 0) continue;
      map.fillStyle = '#ff7d6b';
      map.fillRect(mx(bot.pos.x) - 2, mz(bot.pos.z) - 2, 4, 4);
    }
    for (const c of civs) {
      if (c.hp <= 0) continue;
      map.fillStyle = '#9aa3b5';
      map.fillRect(mx(c.pos.x) - 1, mz(c.pos.z) - 1, 2, 2);
    }
    for (const v of buggies) {
      if (v.hp <= 0 || v.driver) continue;
      map.fillStyle = '#e8b93c';
      map.fillRect(mx(v.pos.x) - 2, mz(v.pos.z) - 2, 4, 4);
    }
    map.save();
    map.translate(mx(player.pos.x), mz(player.pos.z));
    map.rotate(yaw);
    map.beginPath();
    map.moveTo(0, -7);
    map.lineTo(4.5, 5);
    map.lineTo(-4.5, 5);
    map.closePath();
    map.fillStyle = '#8cf3ff';
    map.fill();
    map.restore();
  }

  const stormWait = () => storm.stage === 0 ? 35 : 18;
  const stormClose = () => storm.stage < 2 ? 40 : 25;
  const stormOutside = (contestant) => distance(contestant.pos, storm.center) > storm.radius;
  function updateHud() {
    const gun = loadout[slot];
    const left = contestants.filter((contestant) => contestant.hp > 0).length;
    const label = phase === 'drop' ? 'Steer your drop'
      : storm.stage === STORM_RADII.length - 1 ? 'Storm closed'
      : storm.time < stormWait() ? `Storm closes in ${Math.ceil(stormWait() - storm.time)}s`
      : `Storm closing · ${Math.ceil(stormWait() + stormClose() - storm.time)}s`;
    el('royale-alive').textContent = `${left} alive`;
    el('royale-elims').textContent = `${eliminations} eliminations`;
    el('royale-storm').textContent = stormOutside(player) && phase === 'fight' ? 'In storm · Return to ring' : label;
    el('royale-health').textContent = playerBuggy
      ? `HP ${Math.ceil(player.hp)} · Buggy ${Math.ceil(playerBuggy.hp)}`
      : `HP ${Math.ceil(player.hp)}`;
    el('royale-shield').textContent = `Shield ${Math.ceil(player.shield)}`;
    el('royale-hp').value = player.hp;
    el('royale-armor').value = player.shield;
    el('royale-weapon').textContent = `${slot + 1} · ${gun.name}   ${ammoLabel(gun)}${loadout.length > 1 ? ` · ${slot + 1} / ${loadout.length}` : ''}`;
    drawMap();
  }

  function drawStorm() {
    world.wall.position.x = storm.center.x;
    world.wall.position.z = storm.center.z;
    world.wall.scaling.set(storm.radius, 1, storm.radius);
    world.wall.setEnabled(storm.radius > .1);
  }

  function updateStorm(dt) {
    if (storm.stage === STORM_RADII.length - 1) return;
    storm.time += dt;
    const fraction = clamp((storm.time - stormWait()) / stormClose(), 0, 1);
    storm.radius = B.Scalar.Lerp(STORM_RADII[storm.stage], STORM_RADII[storm.stage + 1], fraction);
    if (storm.stage === 0) storm.center.copyFrom(storm.end.scale(fraction));
    if (fraction === 1) {
      storm.stage++;
      storm.time = 0;
    }
    drawStorm();
  }

  function scatterPoint(minSeparation, others) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const x = WORLD.minX + Math.random() * (WORLD.maxX - WORLD.minX);
      const z = WORLD.minZ + Math.random() * (WORLD.maxZ - WORLD.minZ);
      const y = city.getSurfaceHeight(x, z, 60, 0.55);
      if (!openGround(x, z, y)) continue;
      if (others.every((p) => Math.hypot(p.x - x, p.z - z) >= minSeparation)) return { x, y, z };
    }
    const x = (WORLD.minX + WORLD.maxX) / 2;
    const z = (WORLD.minZ + WORLD.maxZ) / 2;
    return { x, y: city.getSurfaceHeight(x, z, 60, 0.55), z };
  }

  const CIV_NAMES = ['Mara', 'Theo', 'Priya', 'Dax', 'Lena', 'Rook', 'Ivy', 'Sol', 'Nadia', 'Finn', 'Cleo', 'Ezra', 'Wren', 'Otis', 'Sable', 'Juno'];
  function spawnCiv(spot, i) {
    const c = world.actor('civ-' + i, world.civMats[i % world.civMats.length]);
    // Civilians carry no blaster.
    c.root.getChildMeshes(false).forEach((m) => { if (m.name === 'blaster') m.setEnabled(false); });
    c.pos.set(spot.x, spot.y, spot.z);
    c.hp = 60;
    c.isCiv = true;
    c.civName = CIV_NAMES[i % CIV_NAMES.length];
    c.roam = null;
    c.fleeT = 0;
    c.root.rotation.y = Math.random() * Math.PI * 2;
    // Body-type variety: not every bystander is the same height.
    const build = .92 + Math.random() * .16;
    c.root.scaling.set(build, build, build);
    c.root.setEnabled(true);
    civs.push(c);
  }

  function spawnBuggy(spot, i) {
    const b = world.buggy('buggy-' + i, world.buggyPaints[i % world.buggyPaints.length]);
    b.pos.set(spot.x, spot.y, spot.z);
    b.rotY = Math.random() * Math.PI * 2;
    b.speed = 0;
    b.hp = 120;
    b.driver = null;
    b.root.position.copyFrom(b.pos);
    b.root.rotation.y = b.rotY;
    b.root.setEnabled(true);
    buggies.push(b);
  }

  function clearPopulation() {
    while (civs.length) {
      const c = civs.pop();
      try { c.root.dispose(); } catch { /* already gone */ }
    }
    while (buggies.length) {
      const b = buggies.pop();
      try { b.root.dispose(); } catch { /* already gone */ }
    }
    playerBuggy = null;
  }

  function resetMatch() {
    while (loot.length) removeLoot(loot.length - 1);
    for (const trace of traces.splice(0)) trace.mesh.dispose();
    clearPopulation();
    playerBuggy = null;
    player.root.setEnabled(true);
    paused = false;
    phase = 'drop';
    canopy.setEnabled(true);
    for (const strap of straps) strap.setEnabled(true);
    dropTime = 0;
    matchTime = 0;
    noticeTime = hitTime = damageTime = hudTime = 0;
    aiming = false;
    recoil = bloom = flashT = blastT = 0;
    danceT = hitDirT = slurpT = 0;
    bobPhase = bobAmp = lastStride = 0;
    stats.shots = stats.hits = stats.roadkills = stats.driven = 0;
    camera.fov = BASE_FOV;
    shake = hintCd = 0;
    noticeQueue.length = 0;
    eliminations = 0;
    lastKillNotice = '';
    playerPlacement = 0;
    jumpSpeed = 0;
    loadout = [weapon('pulse')];
    slot = 0;
    storm.stage = storm.time = 0;
    storm.radius = STORM_RADII[0];
    storm.center.set(0, 0, 0);
    const placed = [];
    for (let i = 0; i < 6; i++) {
      const x = (Math.random() - 0.5) * STORM_RADII[0] * 0.9;
      const z = (Math.random() - 0.5) * STORM_RADII[0] * 0.9;
      if (openGround(x, z)) {
        storm.end.set(x, 0, z);
        break;
      }
    }
    drawStorm();
    for (const [i, contestant] of contestants.entries()) {
      const spot = scatterPoint(120, placed);
      placed.push(spot);
      if (i === 0) {
        contestant.pos.set(spot.x, DROP_HEIGHT, spot.z);
      } else {
        contestant.pos.set(spot.x, spot.y, spot.z);
      }
      contestant.hp = 100;
      contestant.shield = i === 0 ? 0 : 20;
      contestant.cooldown = 0;
      contestant.stride = 0;
      contestant.root.rotation.y = Math.atan2(-spot.x, -spot.z);
      contestant.root.setEnabled(true);
      if (i > 0) {
        contestant.gun = 'pulse';
        contestant.scanTime = 0;
        contestant.target = null;
        contestant.detour = i % 2 ? 1 : -1;
        contestant.roam = null;
      }
    }
    for (let i = 0; i < 26; i++) {
      const spot = scatterPoint(0, []);
      addLoot(choose(['smg', 'rail', 'ammo', 'health', 'shield']), spot.x, spot.z);
    }
    const launch = player.pos;
    if (openGround(launch.x, launch.z)) addLoot(choose(['smg', 'rail']), launch.x, launch.z);
    // Populate the arena: wandering civilians + parked driveable buggies.
    for (let i = 0; i < CIVS; i++) spawnCiv(scatterPoint(60, placed), i);
    for (let i = 0; i < BUGGIES; i++) {
      const spot = scatterPoint(150, placed);
      placed.push(spot);
      spawnBuggy(spot, i);
    }
    const toCenter = Math.atan2(-player.pos.x, -player.pos.z);
    yaw = toCenter;
    pitch = -.28;
    el('royale-panel').hidden = true;
    hud.inert = false;
    hud.hidden = false;
    setNotice('Steer toward a glowing supply cache', 4.4);
    updateCamera();
    updateHud();
  }

  function walk(dt) {
    const forward = Number(keys.has('KeyW') || keys.has('ArrowUp'))
      - Number(keys.has('KeyS') || keys.has('ArrowDown')) - stickY;
    const right = Number(keys.has('KeyD') || keys.has('ArrowRight'))
      - Number(keys.has('KeyA') || keys.has('ArrowLeft')) + stickX;
    const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const speed = (phase === 'drop' ? 13 : sprinting ? 10.2 : 7.7) * dt
      / Math.max(1, Math.hypot(forward, right));
    player.root.rotation.y = yaw;
    if (danceT > 0 && phase !== 'drop') {
      // Emote: feet planted, bounce + arm wave. Still a valid target.
      danceT -= dt;
      const groove = worldTime * 9;
      player.legs[0].rotation.x = Math.sin(groove) * .7;
      player.legs[1].rotation.x = -Math.sin(groove) * .7;
      if (player.armL) {
        player.armL.rotation.x = -2.5 + Math.sin(groove) * .55;
        player.armR.rotation.x = -2.5 - Math.sin(groove) * .55;
      }
      player.root.rotation.y = yaw + Math.sin(worldTime * 2.2) * .4;
      if (danceT <= 0 && player.armL) {
        player.armL.rotation.x = 0;
        player.armR.rotation.x = 0;
      }
    } else {
      move(player, (Math.sin(yaw) * forward + Math.cos(yaw) * right) * speed,
        (Math.cos(yaw) * forward - Math.sin(yaw) * right) * speed);
    }
    const ground = surfaceAt(player.pos);
    if (phase === 'drop') {
      dropTime += dt;
      player.pos.y = Math.max(ground, DROP_HEIGHT * (1 - dropTime / 5));
      if (player.pos.y === ground) {
        phase = 'fight';
        canopy.setEnabled(false);
        for (const strap of straps) strap.setEnabled(false);
        audio.playLand();
        setNotice('Stay inside the ring · Walk over supplies to collect them', 3);
      }
    } else {
      if (jumping && player.pos.y <= ground + .01) jumpSpeed = 7.3;
      jumping = false;
      jumpSpeed -= 20 * dt;
      player.pos.y = Math.max(ground, player.pos.y + jumpSpeed * dt);
      if (player.pos.y === ground) jumpSpeed = 0;
    }
  }

  function damage(target, amount, attacker = null, cause = null) {
    if (target.hp <= 0) return;
    const absorbed = attacker ? Math.min(target.shield, amount) : 0;
    target.shield -= absorbed;
    target.hp = Math.max(0, target.hp - amount + absorbed);
    if (target === player) {
      damageTime = .32;
      if (!reduceFlash) shake = Math.min(1, shake + .45);
      if (attacker) {
        hitDirAngle = Math.atan2(attacker.pos.x - target.pos.x, attacker.pos.z - target.pos.z) - yaw;
        hitDirT = .9;
      }
    }
    if (attacker === player) {
      hitTime = .15;
      audio.playHitMarker(target.hp === 0);
      showDamageNumber(amount, target.hp === 0);
      if (cause === 'roadkill' && target.hp === 0) stats.roadkills++;
    }
    if (target.hp > 0) {
      if (target.isCiv) target.fleeT = 2.5;
      return;
    }
    if (target === player) {
      if (playerBuggy) exitBuggy();
      playerPlacement = 1 + rivals.filter((rival) => rival.hp > 0).length;
    }
    target.root.setEnabled(false);
    if (target !== player && attacker) {
      if (target.isCiv) {
        if (attacker === player) {
          const label = cause === 'roadkill' ? `Roadkill! (${target.civName})` : `Crossfire — ${target.civName} down`;
          lastKillNotice = label;
          setNotice(label);
        }
      } else {
        addLoot(choose(['health', 'shield', 'ammo']), target.pos.x, target.pos.z);
        if (attacker === player) {
          eliminations++;
          const label = cause === 'roadkill' ? `Roadkill! (${target.tag})` : `Eliminated ${target.tag}`;
          lastKillNotice = label;
          setNotice(label);
        }
      }
    }
  }

  function takeLoot(contestant, item) {
    const { kind } = item;
    if (kind === 'health') {
      if (contestant.hp >= 100) return false;
      contestant.hp = Math.min(100, contestant.hp + 45);
      if (contestant === player) setNotice('Health restored');
    } else if (kind === 'shield') {
      if (contestant.shield >= 100) return false;
      contestant.shield = Math.min(100, contestant.shield + 50);
      if (contestant === player) setNotice('Shield charged');
    } else if (contestant !== player) {
      if (!WEAPONS[kind] || contestant.gun === kind) return false;
      contestant.gun = kind;
    } else if (kind === 'ammo' || loadout[1]?.id === kind) {
      const special = loadout[1];
      if (!special || special.reserve >= special.reserveStart * 2) return false;
      special.reserve = Math.min(special.reserveStart * 2, special.reserve + special.magSize * 2);
      setNotice('Ammo resupplied');
    } else {
      cancelReload(loadout[slot]);
      loadout[1] = weapon(kind);
      slot = 1;
      setNotice(`Picked up ${loadout[1].name}`);
    }
    return true;
  }

  function tickLoot(dt) {
    for (let i = loot.length - 1; i >= 0; i--) {
      const item = loot[i];
      item.mesh.rotation.y += dt * 1.7;
      item.mesh.rotation.z = .26;
      item.mesh.position.y = item.ground + .73 + Math.sin(matchTime * 3 + item.mesh.position.x) * .17;
      for (const contestant of contestants) {
        if (contestant.hp > 0 && Math.abs(contestant.pos.y - item.ground) < 2.2
            && distance(contestant.pos, item.mesh.position) < 1.85
            && takeLoot(contestant, item)) {
          removeLoot(i);
          break;
        }
      }
    }
  }

  function tracer(from, to, material) {
    const delta = to.subtract(from);
    const length = delta.length();
    if (length < .03) return;
    const midpoint = B.Vector3.Lerp(from, to, .5);
    const mesh = world.box('round-trail', midpoint.x, midpoint.y, midpoint.z, .034, .034, length, material);
    mesh.rotation.y = Math.atan2(delta.x, delta.z);
    mesh.rotation.x = -Math.asin(delta.y / length);
    traces.push({ mesh, time: .095 });
  }
  const chest = (contestant) => contestant.pos.add(V(0, 1.35, 0));

  function aimAtRival(origin, direction, range) {
    let hit = null;
    let nearest = range;
    // Rivals first, then bystander civilians (stray rounds hit whoever is there).
    for (const target of [...rivals, ...civs]) {
      if (target.hp <= 0) continue;
      for (const [height, radius] of [[.47, .32], [1.22, .52], [1.88, .26]]) {
        const delta = target.pos.add(V(0, height, 0)).subtract(origin);
        const projected = B.Vector3.Dot(delta, direction);
        const squared = delta.lengthSquared() - projected * projected;
        if (projected <= 0 || squared >= radius * radius) continue;
        const contact = Math.max(0, projected - Math.sqrt(radius * radius - squared));
        if (contact < nearest) {
          hit = target;
          nearest = contact;
        }
      }
    }
    return { hit, point: origin.add(direction.scale(nearest)) };
  }

  function firePlayer(dt) {
    const gun = loadout[slot];
    updateReload(gun, dt);
    player.cooldown = Math.max(0, player.cooldown - dt);
    const wantsShot = firing || shotQueued;
    shotQueued = false;
    if (!wantsShot || player.cooldown > 0 || gun.reloading) return;
    if (!consumeShot(gun)) {
      if (startReload(gun)) audio.playReload();
      return;
    }
    player.cooldown = gun.interval;
    audio.playWeapon(gun.weaponIdx);
    stats.shots++;
    // Gun feel: recoil kick, muzzle flash, bloom that ADS mostly erases.
    recoil = Math.min(1, recoil + .34);
    bloom = Math.min(1.2, bloom + (gun.interval < .2 ? .3 : .5));
    flashT = .06;
    const dir = aimDirection();
    const cone = aiming ? .0022 : .013 + bloom * .008;
    dir.x += (Math.random() - .5) * cone * 2;
    dir.y += (Math.random() - .5) * cone * 2;
    dir.z += (Math.random() - .5) * cone * 2;
    dir.normalize();
    const from = chest(player).add(V(Math.cos(yaw) * .45, 0, -Math.sin(yaw) * .45));
    const rayLength = dir.y < 0 ? Math.min(gun.range, camera.position.y / -dir.y) : gun.range;
    const sightEnd = camera.position.add(dir.scale(rayLength));
    const sightFrac = sightFraction(city, camera.position, sightEnd, .05);
    const { hit, point } = aimAtRival(camera.position, dir, rayLength * sightFrac);
    const shotFraction = sightFraction(city, from, point, .05);
    const impact = B.Vector3.Lerp(from, point, shotFraction);
    tracer(from, impact, world.playerTracer);
    if (hit && shotFraction >= .999 && B.Vector3.Distance(from, point) <= gun.range) {
      stats.hits++;
      // Impact sparks where the round lands.
      for (let s = 0; s < 3; s++) {
        const a = Math.random() * Math.PI * 2;
        tracer(impact, impact.add(V(Math.sin(a) * 1.1, .4 + Math.random() * .8, Math.cos(a) * 1.1)), world.playerTracer);
      }
      damage(hit, gun.damage, player);
    }
  }

  function scanRival(bot) {
    const from = chest(bot);
    let best = 38;
    bot.target = null;
    for (const other of contestants) {
      if (other === bot || other.hp <= 0) continue;
      const gap = distance(other.pos, bot.pos);
      if (gap >= best || sightFraction(city, from, chest(other)) < .999) continue;
      bot.target = other;
      best = gap;
    }
    const limit = storm.stage < STORM_RADII.length - 1 ? STORM_RADII[storm.stage + 1] : 0;
    if (!bot.roam || distance(bot.pos, bot.roam) < 3 || distance(bot.roam, storm.end) > limit) {
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.max(1, limit - 4) * (.2 + Math.random() * .75);
      const point = storm.end.add(V(Math.sin(angle) * radius, 0, Math.cos(angle) * radius));
      bot.roam = openGround(point.x, point.z) ? point : storm.end;
    }
  }

  function tickRival(bot, dt) {
    bot.scanTime -= dt;
    bot.cooldown -= dt;
    if (bot.scanTime <= 0) {
      bot.scanTime = .42 + Math.random() * .22;
      scanRival(bot);
    }
    bot.pos.y = surfaceAt(bot.pos);
    const target = bot.target?.hp > 0 ? bot.target : null;
    const leavingStorm = stormOutside(bot);
    const destination = leavingStorm || !target ? bot.roam : target.pos;
    const gap = destination ? distance(bot.pos, destination) : 0;
    const angle = destination ? Math.atan2(destination.x - bot.pos.x, destination.z - bot.pos.z) : bot.root.rotation.y;
    const chase = leavingStorm || !target || gap > 15;
    const pace = (leavingStorm ? 8.0 : 5.7) * dt;
    const heading = chase ? angle : angle + bot.detour * Math.PI * .52;
    if (destination && gap > .5 && move(bot, Math.sin(heading) * pace, Math.cos(heading) * pace) < pace * .35) {
      const alternate = heading + bot.detour * Math.PI * .58;
      if (move(bot, Math.sin(alternate) * pace, Math.cos(alternate) * pace) < pace * .35) {
        bot.detour *= -1;
      }
    }
    if (!target) {
      bot.root.rotation.y = angle;
      return;
    }
    bot.root.rotation.y = Math.atan2(target.pos.x - bot.pos.x, target.pos.z - bot.pos.z);
    if (bot.cooldown > 0 || distance(bot.pos, target.pos) > (bot.gun === 'smg' ? 28 : 40)) return;
    const from = chest(bot);
    const to = chest(target);
    if (sightFraction(city, from, to) < .999) return;
    bot.cooldown = .55 + Math.random() * .70;
    const accuracy = target === player ? .48 : .76;
    if (Math.random() < accuracy) {
      tracer(from, to, world.botTracer);
      const shot = bot.gun === 'rail' ? 20 : 12;
      if (target === player && playerBuggy && playerBuggy.hp > 0) {
        // Armored buggy soaks most of the hit.
        damageBuggy(playerBuggy, shot * 0.7);
        damage(target, shot * 0.3, bot);
      } else {
        damage(target, shot, bot);
      }
    } else {
      const miss = to.add(V(2 - Math.random() * 4, -.8, 2 - Math.random() * 4));
      tracer(from, B.Vector3.Lerp(from, miss, sightFraction(city, from, miss)), world.botTracer);
    }
  }

  function tickCiv(civ, dt) {
    if (civ.hp <= 0) return;
    // Debug/test hold: stands still (storm still bites) so a ram line can be verified.
    if (civ.docileT > 0) {
      civ.docileT -= dt;
      civ.pos.y = surfaceAt(civ.pos);
      return;
    }
    civ.pos.y = surfaceAt(civ.pos);
    // Flee threats (contestants, fast buggies), drift to the ring, else roam.
    let tx = null;
    let tz = null;
    let best = 144;
    for (const other of contestants) {
      if (other.hp <= 0) continue;
      const dx = civ.pos.x - other.pos.x;
      const dz = civ.pos.z - other.pos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < best) { best = d2; tx = other.pos.x; tz = other.pos.z; }
    }
    if (playerBuggy && Math.abs(playerBuggy.speed) > 9) {
      const dx = civ.pos.x - playerBuggy.pos.x;
      const dz = civ.pos.z - playerBuggy.pos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < 196 && d2 < best * 1.4) { best = d2; tx = playerBuggy.pos.x; tz = playerBuggy.pos.z; }
    }
    if (civ.fleeT > 0) civ.fleeT -= dt;
    if (tx !== null && (best < 144 || civ.fleeT > 0)) {
      // Run directly away.
      const dx = civ.pos.x - tx;
      const dz = civ.pos.z - tz;
      const len = Math.hypot(dx, dz) || 1;
      const step = 6.5 * dt;
      if (move(civ, dx / len * step, dz / len * step) < step * .35) {
        civ.root.rotation.y += dt * 3;
      } else {
        civ.root.rotation.y = Math.atan2(dx, dz);
      }
      return;
    }
    if (stormOutside(civ)) {
      const dx = storm.center.x - civ.pos.x;
      const dz = storm.center.z - civ.pos.z;
      const len = Math.hypot(dx, dz) || 1;
      const step = 6.5 * dt;
      move(civ, dx / len * step, dz / len * step);
      civ.root.rotation.y = Math.atan2(dx, dz);
      return;
    }
    if (!civ.roam || distance(civ.pos, civ.roam) < 3) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 8 + Math.random() * 32;
      const point = V(civ.pos.x + Math.sin(angle) * radius, 0, civ.pos.z + Math.cos(angle) * radius);
      civ.roam = openGround(point.x, point.z) ? point : null;
      if (!civ.roam) return;
    }
    const dx = civ.roam.x - civ.pos.x;
    const dz = civ.roam.z - civ.pos.z;
    const len = Math.hypot(dx, dz) || 1;
    const step = 3.1 * dt;
    move(civ, dx / len * step, dz / len * step);
    civ.root.rotation.y = Math.atan2(dx, dz);
  }

  function nearestBuggy(maxD) {
    let best = null;
    let bestD = maxD;
    for (const b of buggies) {
      if (b.hp <= 0 || b.driver) continue;
      const d = distance(b.pos, player.pos);
      if (d < bestD) { bestD = d; best = b; }
    }
    return best;
  }

  function enterBuggy(b) {
    playerBuggy = b;
    b.driver = 'player';
    player.pos.copyFrom(b.pos);
    player.root.setEnabled(false);
    setNotice('Buggy — W/S drive · A/D steer · E exit · Space brake');
  }

  function exitBuggy() {
    const b = playerBuggy;
    playerBuggy = null;
    if (b) {
      b.driver = null;
      b.speed = 0;
      const side = b.rotY + Math.PI / 2;
      player.pos.set(b.pos.x + Math.sin(side) * 2.2, b.pos.y, b.pos.z + Math.cos(side) * 2.2);
      player.pos.y = surfaceAt(player.pos);
    }
    player.root.setEnabled(player.hp > 0);
  }

  function toggleBuggy() {
    if (phase !== 'fight' || player.hp <= 0) return;
    if (playerBuggy) { exitBuggy(); return; }
    const b = nearestBuggy(3.4);
    if (b) enterBuggy(b);
  }

  function damageBuggy(b, amount) {
    if (b.hp <= 0) return;
    b.hp = Math.max(0, b.hp - amount);
    if (b.hp > 0) return;
    // Wrecked: eject the driver, hurt anyone climbing out of the fireball.
    if (b.driver === 'player') {
      exitBuggy();
      damage(player, 25, null);
    }
    b.driver = null;
    // Burnt-out wreck: slumped, dark, lightbar dead, spark burst on death.
    b.root.rotation.z = .14;
    b.root.position.y -= .18;
    b.lightbar.setEnabled(false);
    const core = b.pos.add(V(0, 1.2, 0));
    for (let s = 0; s < 8; s++) {
      const a = Math.random() * Math.PI * 2;
      tracer(core, core.add(V(Math.sin(a) * 3.4, 1 + Math.random() * 2.4, Math.cos(a) * 3.4)), world.botTracer);
    }
    fireBlast(b.pos);
    audio.playCrash(1);
    setNotice('Buggy destroyed!');
  }

  function driveBuggy(dt) {
    const b = playerBuggy;
    if (!b || b.hp <= 0) { if (b) exitBuggy(); return; }
    let throttle = 0;
    let steer = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) throttle += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) throttle -= 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) steer -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) steer += 1;
    const braking = keys.has('Space');
    b.speed += throttle * 22 * dt;
    if (braking) b.speed -= b.speed * Math.min(1, 6 * dt);
    b.speed -= b.speed * Math.min(1, (throttle === 0 ? 1.6 : 0.35) * dt);
    b.speed = clamp(b.speed, -9, 27);
    b.rotY += steer * clamp(Math.abs(b.speed) / 9, 0, 1) * 2.1 * dt * (b.speed < 0 ? -1 : 1);
    const step = b.speed * dt;
    const nx = b.pos.x + Math.sin(b.rotY) * step;
    const nz = b.pos.z + Math.cos(b.rotY) * step;
    const ox = b.pos.x;
    const oz = b.pos.z;
    b.pos.x = nx;
    b.pos.z = nz;
    city.resolveCircleCollision(b.pos, 1.3, 1.6);
    const blocked = Math.hypot(b.pos.x - ox, b.pos.z - oz) < Math.abs(step) * 0.4;
    if (blocked) b.speed *= 0.4;
    b.bumpCd = Math.max(0, (b.bumpCd || 0) - dt);
    if (blocked && Math.abs(step) > .12 && b.bumpCd <= 0 && !reduceFlash) {
      b.bumpCd = .45;
      shake = Math.min(1, shake + .3);
    }
    b.pos.y = surfaceAt(b.pos);
    b.root.position.copyFrom(b.pos);
    b.root.rotation.y = b.rotY;
    for (const w of b.wheels) {
      w.mesh.rotation.x += b.speed * dt * 2.2;
      if (w.front) w.hub.rotation.y = steer * 0.42;
    }
    if (b.steerWheel) b.steerWheel.rotation.z = -steer * .55;
    if (b === playerBuggy) stats.driven += Math.abs(step);
    player.pos.copyFrom(b.pos);
    player.root.rotation.y = b.rotY;
    // Run over anything standing in the way at speed.
    if (Math.abs(b.speed) > 8) {
      b.hitCd = Math.max(0, (b.hitCd || 0) - dt);
      if (b.hitCd <= 0) {
        for (const target of [...rivals, ...civs]) {
          if (target.hp <= 0) continue;
          const dx = target.pos.x - b.pos.x;
          const dz = target.pos.z - b.pos.z;
          if (dx * dx + dz * dz > 2.4 * 2.4 || Math.abs(target.pos.y - b.pos.y) > 2) continue;
          b.hitCd = 0.5;
          b.speed *= 0.9;
          audio.playHitMarker(true);
          damage(target, 45 + Math.abs(b.speed) * 1.5, player, 'roadkill');
          break;
        }
      }
    }
  }

  function finishMatch() {
    phase = 'result';
    clearInputs();
    updateHud();
    const score = `${eliminations} ${eliminations === 1 ? 'elimination' : 'eliminations'}`;
    if (player.hp > 0) {
      showPanel('Victory', `1st of ${RIVALS + 1} · ${score}`, 'Deploy again');
    } else {
      showPanel('Eliminated', `Placed #${playerPlacement} of ${RIVALS + 1} · ${score}`, 'Deploy again');
    }
  }

  function tick(dt) {
    matchTime += dt;
    if (phase === 'fight' && playerBuggy && player.hp > 0) driveBuggy(dt);
    else walk(dt);
    updateCamera(dt);
    if (phase === 'fight') {
      updateStorm(dt);
      firePlayer(dt);
      for (const bot of rivals) {
        if (bot.hp > 0 && player.hp > 0) tickRival(bot, dt);
      }
      for (const civ of civs) {
        if (civ.hp > 0 && player.hp > 0) tickCiv(civ, dt);
      }
      if (player.hp > 0 && rivals.every((rival) => rival.hp <= 0)) {
        finishMatch();
        return;
      }
      if (player.hp > 0) {
        for (const contestant of contestants) {
          // The buggy's cabin shelters its driver from the worst of the storm.
          const shelter = contestant === player && playerBuggy ? .5 : 1;
          if (stormOutside(contestant)) damage(contestant, (3.8 + storm.stage * 2.7) * shelter * dt);
          if (player.hp <= 0) break;
        }
        hintCd = Math.max(0, hintCd - dt);
        if (!playerBuggy && player.hp > 0 && hintCd <= 0 && nearestBuggy(3.4)) {
          setNotice('Press E to drive', 1.4);
          hintCd = 8;
        }
        for (const civ of civs) {
          if (civ.hp > 0 && stormOutside(civ)) damage(civ, (3.8 + storm.stage * 2.7) * dt);
        }
      }
      tickLoot(dt);
      const left = contestants.filter((contestant) => contestant.hp > 0).length;
      if (player.hp <= 0 || left === 1) finishMatch();
    }
    for (let i = traces.length - 1; i >= 0; i--) {
      traces[i].time -= dt;
      if (traces[i].time <= 0) {
        traces[i].mesh.dispose();
        traces.splice(i, 1);
      }
    }
    pumpNotices(dt);
    damageTime = Math.max(0, damageTime - dt);
    shake = Math.max(0, shake - dt * 2.2);
    hitTime = Math.max(0, hitTime - dt);
    el('royale-hit').style.opacity = reduceFlash ? 0 : damageTime;
    crosshair.toggleAttribute('data-hit', hitTime > 0);
    hudTime -= dt;
    if (hudTime <= 0) {
      updateHud();
      hudTime = .10;
    }
  }

  const active = () => !paused && (phase === 'drop' || phase === 'fight');
  const look = (dx, dy, sensitivity) => {
    yaw = (yaw + dx * sensitivity) % (Math.PI * 2);
    pitch = clamp(pitch - dy * sensitivity, -1.17, .97);
  };
  function swap(next) {
    if (next === slot || !loadout[next]) return;
    cancelReload(loadout[slot]);
    slot = next;
    audio.playWeaponSwitch();
    updateHud();
  }
  function reload() {
    if (phase === 'fight' && startReload(loadout[slot])) audio.playReload();
  }

  function pauseMatch() {
    if (!active()) return;
    paused = true;
    clearInputs();
    showPanel('Match paused', 'Your match will resume from here.', 'Resume match');
  }

  function resumeMatch() {
    paused = false;
    el('royale-panel').hidden = true;
    hud.inert = false;
    canvas.tabIndex = 0;
    canvas.focus({ preventScroll: true });
  }

  let cityReady = false;
  el('royale-pause').addEventListener('click', pauseMatch);
  el('royale-deploy').addEventListener('click', () => {
    if (!cityReady) return;
    audio.ensureCtx();
    if (paused) {
      resumeMatch();
    } else {
      resetMatch();
      canvas.tabIndex = 0;
      canvas.focus({ preventScroll: true });
    }
  });
  canvas.tabIndex = -1;
  const movementKeys = new Set([
    'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight',
  ]);
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Escape' || event.code === 'KeyP') {
      if (paused && !event.repeat) {
        event.preventDefault();
        resumeMatch();
        return;
      }
    }
    if (!active()) return;
    if (event.code === 'Escape' || event.code === 'KeyP') {
      event.preventDefault();
      if (!event.repeat) pauseMatch();
    } else if (movementKeys.has(event.code)) {
      event.preventDefault();
      keys.add(event.code);
    } else if (event.code === 'Space') {
      if (event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      if (!event.repeat && phase === 'fight') jumping = true;
    } else if (event.code === 'KeyR') {
      reload();
    } else if (event.code === 'KeyE' && !event.repeat) {
      toggleBuggy();
    } else if (event.code === 'KeyB' && !event.repeat) {
      if (phase === 'fight' && !playerBuggy && player.hp > 0 && danceT <= 0) {
        danceT = 3;
        aiming = false;
        setNotice('You dance. Bold move.', 1.6);
      }
    } else if (event.code === 'Digit1' || event.code === 'Digit2') {
      swap(event.code === 'Digit1' ? 0 : 1);
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', pauseMatch);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseMatch();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  let canLock = Boolean(canvas.requestPointerLock);
  canvas.addEventListener('pointerdown', (event) => {
    if (!active()) return;
    if (event.pointerType === 'mouse' && event.button === 2) {
      aiming = phase === 'fight';
      return;
    }
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (event.pointerType === 'mouse') {
      firing = shotQueued = phase === 'fight';
      if (canLock && document.pointerLockElement !== canvas) {
        try {
          canvas.requestPointerLock()?.catch(() => { canLock = false; });
        } catch {
          canLock = false;
        }
      }
    }
    if (aimPointer === null) {
      aimPointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      if (event.pointerType !== 'mouse') canvas.setPointerCapture(event.pointerId);
    }
  });
  document.addEventListener('pointerlockchange', () => {
    const wasLocked = locked;
    locked = document.pointerLockElement === canvas;
    if (wasLocked && !locked) {
      firing = false;
      aiming = false;
      aimPointer = null;
      pauseMatch();
    }
  });
  let locked = false;
  document.addEventListener('pointermove', (event) => {
    if (!active()) return;
    if (document.pointerLockElement === canvas) {
      look(event.movementX, event.movementY, .00275);
    } else if (aimPointer?.id === event.pointerId) {
      look(event.clientX - aimPointer.x, event.clientY - aimPointer.y, event.pointerType === 'mouse' ? .004 : .006);
      aimPointer.x = event.clientX;
      aimPointer.y = event.clientY;
    }
  });
  const endAim = (event) => {
    if (aimPointer?.id === event.pointerId) aimPointer = null;
    if (event.pointerType === 'mouse' && event.button !== 2) firing = false;
    if (event.pointerType === 'mouse' && event.button === 2) aiming = false;
  };
  window.addEventListener('pointerup', endAim);
  canvas.addEventListener('pointercancel', endAim);

  function moveStick(event) {
    const rect = stick.getBoundingClientRect();
    const x = (event.clientX - rect.left - rect.width / 2) / 35;
    const y = (event.clientY - rect.top - rect.height / 2) / 35;
    const length = Math.max(1, Math.hypot(x, y));
    stickX = x / length;
    stickY = y / length;
    stickKnob.style.translate = `${stickX * 27}px ${stickY * 27}px`;
  }
  stick.addEventListener('pointerdown', (event) => {
    if (!active() || movePointer !== null) return;
    movePointer = event.pointerId;
    stick.setPointerCapture(event.pointerId);
    moveStick(event);
  });
  stick.addEventListener('pointermove', moveStick);
  stick.addEventListener('lostpointercapture', (event) => {
    if (movePointer === event.pointerId) return;
    movePointer = null;
    stickX = stickY = 0;
    stickKnob.style.translate = '';
  });
  el('royale-jump').addEventListener('click', () => { if (phase === 'fight') jumping = true; });
  el('royale-swap').addEventListener('click', () => swap(1 - slot));
  el('royale-reload').addEventListener('click', reload);
  const fire = el('royale-fire');
  fire.addEventListener('pointerdown', (event) => {
    if (!active() || phase !== 'fight') return;
    fire.setPointerCapture(event.pointerId);
    firing = shotQueued = true;
  });
  fire.addEventListener('lostpointercapture', () => { firing = false; });

  // Headless debug surface (mirrors the main-game GraveGainGame hooks).
  window.__royale = {
    state: () => ({
      phase,
      alive: contestants.filter((c) => c.hp > 0).length,
      elims: eliminations,
      civs: civs.filter((c) => c.hp > 0).length,
      buggies: buggies.length,
      runners: buggies.filter((b) => b.hp > 0).length,
      inVehicle: !!playerBuggy,
      buggyHp: playerBuggy ? Math.round(playerBuggy.hp) : null,
      lastKill: lastKillNotice,
      pos: { x: +player.pos.x.toFixed(1), z: +player.pos.z.toFixed(1) },
      hp: Math.round(player.hp),
      aiming,
      fov: +camera.fov.toFixed(3),
      eyeY: +camera.position.y.toFixed(2),
      eyeH: +(camera.position.y - player.pos.y).toFixed(2),
      shots: stats.shots,
      driven: Math.round(stats.driven),
    }),
    // Test helper: park the player next to the first driveable buggy.
    park: () => {
      const b = buggies.find((v) => v.hp > 0 && !v.driver);
      if (!b || phase !== 'fight') return false;
      if (playerBuggy) exitBuggy();
      player.pos.set(b.pos.x + 2.5, b.pos.y, b.pos.z);
      player.pos.y = surfaceAt(player.pos);
      return true;
    },
    // Test helper: line a live rival + civilian up ahead of the travel line.
    // Pass true to hold the civilian still for a deterministic ram.
    gather: (docile = false) => {
      if (phase !== 'fight' || player.hp <= 0) return false;
      const yaw = playerBuggy ? playerBuggy.rotY : player.root.rotation.y;
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      const foe = rivals.find((r) => r.hp > 0);
      const bystander = civs.find((c) => c.hp > 0);
      if (!foe || !bystander) return false;
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);
      const drop = (target, dist) => {
        // On-axis distances first; small lateral steps stay inside the buggy's
        // 2.4m roadkill corridor, so a placed victim is always hittable.
        for (const d of [dist, dist + 4, dist - 4, dist + 8, dist - 8, dist + 12]) {
          for (const lat of [0, 2, -2]) {
            const x = player.pos.x + fx * d + rightX * lat;
            const z = player.pos.z + fz * d + rightZ * lat;
            if (!openGround(x, z)) continue;
            target.pos.set(x, 0, z);
            target.pos.y = surfaceAt(target.pos);
            target.roam = null;
            return true;
          }
        }
        return false;
      };
      const ok = drop(foe, 10) && drop(bystander, 16);
      if (ok && docile) bystander.docileT = 8;
      return ok;
    },
    notice: () => { try { return document.getElementById('royale-notice').textContent || ''; } catch { return ''; } },
  };

  drawStorm();
  scene.render();
  (async () => {
    try {
      await city.detailReady;
    } catch (err) {
      console.warn('Battle Royale city detail failed to settle', err);
    }
    cityReady = true;
    deployBtn.disabled = false;
    deployBtn.textContent = 'Deploy';
    el('royale-title').textContent = 'Battle Royale';
    el('royale-description').textContent = 'Neo-DC · 16 drop in · last one standing';
    deployBtn.focus();
  })();
  engine.runRenderLoop(() => {
    const rawDt = Math.min(engine.getDeltaTime() / 1000, .20);
    worldTime += rawDt;
    try {
      city.update(worldTime, rawDt, camera.position, cityDetail);
    } catch (err) {
      console.warn('Battle Royale city update failed', err);
    }
    let remaining = rawDt;
    while (remaining > 0 && active()) {
      const step = Math.min(remaining, .04);
      tick(step);
      remaining -= step;
    }
    scene.render();
  });
}
