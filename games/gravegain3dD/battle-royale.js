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
  napalm: { damage: 7, range: 20, interval: .07 },
};
// Loot rarity: gray → green → blue → purple → gold. Damage scales, beams glow.
export const BR_RARITIES = {
  common: { name: 'COMMON', color: '#b8beca', mult: 1, weight: 42 },
  uncommon: { name: 'UNCOMMON', color: '#5ee87a', mult: 1.12, weight: 30 },
  rare: { name: 'RARE', color: '#5fb2ff', mult: 1.25, weight: 16 },
  epic: { name: 'EPIC', color: '#c77bff', mult: 1.4, weight: 8 },
  legendary: { name: 'LEGENDARY', color: '#ffb13d', mult: 1.6, weight: 4 },
};
const RARITY_IDS = Object.keys(BR_RARITIES);
// Pure steering helper (also unit-tested): signed yaw correction in [-PI, PI].
export function steerToward(current, target) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}
export function brRollRarity(roll = Math.random() * 100) {
  let acc = 0;
  for (const id of RARITY_IDS) {
    acc += BR_RARITIES[id].weight;
    if (roll < acc) return id;
  }
  return 'common';
}
const V = (x, y, z) => new B.Vector3(x, y, z);
const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const choose = (values) => values[Math.floor(Math.random() * values.length)];
const weapon = (id, rarityId = 'common') => {
  const base = { ...gunItemById(id), ...createGunState(gunItemById(id)), ...WEAPONS[id] };
  const rarity = BR_RARITIES[rarityId] || BR_RARITIES.common;
  base.rarity = rarityId;
  base.rarityColor = rarity.color;
  base.damage = Math.round(base.damage * rarity.mult);
  if (rarityId !== 'common') base.name = `${rarity.name} ${base.name}`;
  return base;
};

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
  const flameMat = material('napalm-flame', '#ff7a1a', '#ff5a00');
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
    medkit: material('medkit-pickup', '#f3f4f6', '#dc2626'),
    frag: material('frag-pickup', '#9fe870', '#2f7a33'),
  };
  const rarityMats = {};
  for (const [rarityId, rarity] of Object.entries(BR_RARITIES)) {
    rarityMats[rarityId] = material('rarity-' + rarityId, rarity.color, rarity.color);
  }
  const stormMat = material('storm-wall', '#6344a9', '#503788');
  stormMat.alpha = .20;
  stormMat.backFaceCulling = false;
  const wall = B.MeshBuilder.CreateCylinder('storm-wall', {
    diameter: 2, height: 60, tessellation: 96, cap: 0,
  }, scene);
  wall.position.y = 30;
  wall.material = stormMat;
  return { box, actor, buggy, runner, rivalMats, civMats, buggyPaints, canopyMat, playerTracer, botTracer, pickupMaterials, rarityMats, flameMat, wall };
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

export function buildLootPickup(scene, world, kind, x, ground, z, rarityId = null) {
  const mesh = B.MeshBuilder.CreateBox('loot-' + kind, { size: .72 }, scene);
  mesh.position.set(x, ground + .7, z);
  mesh.material = (rarityId && world.rarityMats[rarityId]) || world.pickupMaterials[kind];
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
  const useAntialias = (window.devicePixelRatio || 1) <= 1.25;
  const engine = new B.Engine(canvas, useAntialias, { stencil: true, powerPreference: 'high-performance' });
  const resize = () => {
    engine.setHardwareScalingLevel(Math.max(1, window.devicePixelRatio / 1.4));
    engine.resize();
  };
  resize();
  window.addEventListener('resize', resize);
  const scene = new B.Scene(engine);
  scene.skipPointerMovePicking = true;
  scene.skipPointerDownPicking = true;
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
  let medkitT = 0;
  let hitDirT = 0;
  let hitDirAngle = 0;
  let bobPhase = 0;
  let bobAmp = 0;
  let lastStride = 0;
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
  const fireMat = new B.StandardMaterial('fire-zone', scene);
  fireMat.diffuseColor = B.Color3.FromHexString('#1a0c04');
  fireMat.emissiveColor = B.Color3.FromHexString('#ff6a1a');
  const fireCoreMat = new B.StandardMaterial('fire-core', scene);
  fireCoreMat.diffuseColor = B.Color3.FromHexString('#401a04');
  fireCoreMat.emissiveColor = B.Color3.FromHexString('#ffd76a');
  const fireSmokeMat = new B.StandardMaterial('fire-smoke', scene);
  fireSmokeMat.diffuseColor = B.Color3.FromHexString('#0a0a0c');
  fireSmokeMat.emissiveColor = B.Color3.FromHexString('#020203');
  fireSmokeMat.alpha = .5;
  const fireScorchMat = new B.StandardMaterial('fire-scorch', scene);
  fireScorchMat.diffuseColor = B.Color3.FromHexString('#050505');
  fireScorchMat.emissiveColor = B.Color3.FromHexString('#000000');
  fireScorchMat.alpha = .85;
  const fires = [];
  const fireScorchMarks = [];
  let strikeT = 6;
  // Wind bends flames and carries smoke; rerolled every match.
  const wind = { x: 0, z: 0 };
  function burnVictims(list, x, z, ground, radius, amount, vTol) {
    for (const v of list) {
      if (v.hp <= 0) continue;
      if (Math.hypot(v.pos.x - x, v.pos.z - z) < radius && Math.abs(v.pos.y - ground) < vTol) {
        damage(v, amount, null);
      }
    }
  }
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
  gunMetal.diffuseColor = B.Color3.FromHexString('#3a4560');
  gunMetal.specularColor.set(.55, .55, .6);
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
  gunPart('vm-receiver', .3, -.24, .55, .09, .13, .42, gunMetal);
  gunPart('vm-barrel', .3, -.22, .88, .05, .05, .34, gunMetal);
  gunPart('vm-sight', .3, -.16, .6, .035, .035, .035, gunGlow);
  gunPart('vm-grip', .3, -.33, .44, .07, .15, .08, gunMetal);
  gunPart('vm-stock', .3, -.25, .3, .08, .1, .14, gunMetal);
  const muzzleTip = new B.TransformNode('vm-muzzle', scene);
  muzzleTip.parent = gunRig;
  muzzleTip.position.set(.3, -.22, 1.06);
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
  // Compass strip (every BR has one): cardinal ticks scroll past center.
  const compass = document.createElement('div');
  compass.style.cssText = 'position:absolute;top:8px;left:50%;translate:-50% 0;width:280px;height:22px;overflow:hidden;pointer-events:none;font:700 13px/22px system-ui;color:#e2e8f0;text-shadow:0 0 6px #000;';
  const compassInner = document.createElement('div');
  compassInner.style.cssText = 'position:absolute;top:0;left:0;height:22px;white-space:nowrap;';
  for (let deg = 0; deg < 360; deg += 15) {
    const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
    const tick = document.createElement('span');
    tick.textContent = names[deg] || '·';
    tick.style.cssText = `display:inline-block;width:40px;text-align:center;color:${names[deg] ? '#ffd94d' : '#94a3b8'};`;
    compassInner.appendChild(tick);
  }
  compass.appendChild(compassInner);
  const compassCaret = document.createElement('div');
  compassCaret.style.cssText = 'position:absolute;top:0;left:50%;translate:-50% 0;color:#ffd94d;font:700 13px/1 system-ui;';
  compassCaret.textContent = '▼';
  compass.appendChild(compassCaret);
  const compassHeading = document.createElement('div');
  compassHeading.style.cssText = 'position:absolute;top:22px;left:50%;translate:-50% 0;color:#ffd94d;font:700 15px/1 system-ui;text-shadow:0 0 6px #000;';
  compassHeading.textContent = 'N';
  hud.appendChild(compassHeading);
  hud.appendChild(compass);
  const pumpCompass = () => {
    // yaw 0 = +Z = North; strip repeats every 90deg of ticks (24 ticks shown).
    const deg = ((yaw * 180 / Math.PI) % 360 + 360) % 360;
    const pxPerDeg = 40 / 15;
    compassInner.style.transform = `translateX(${140 - deg * pxPerDeg}px)`;
    const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    compassHeading.textContent = names[Math.round(deg / 45) % 8];
  };
  // Hit-direction arc: red slash on the side the shot came from.
  const hitDir = document.createElement('div');
  hitDir.style.cssText = 'position:absolute;left:50%;top:50%;width:150px;height:150px;margin:-75px 0 0 -75px;opacity:0;pointer-events:none;';
  const hitArc = document.createElement('div');
  hitArc.style.cssText = 'position:absolute;left:50%;top:-8px;width:64px;height:14px;margin-left:-32px;border-radius:8px;background:radial-gradient(ellipse at center,#ff5d7a 0%,rgba(255,93,122,0) 75%);';
  hitDir.appendChild(hitArc);
  hud.appendChild(hitDir);
  // Elimination feed: every rival death, gold for yours, red for theirs.
  const feedLayer = document.createElement('div');
  feedLayer.style.cssText = 'position:absolute;top:64px;left:12px;width:340px;pointer-events:none;font:600 13px/1.55 system-ui;';
  hud.appendChild(feedLayer);
  const feedItems = [];
  const MAX_FEED = 5;
  function feedEvent(text, color = '#e2e8f0') {
    const div = document.createElement('div');
    div.textContent = text;
    div.style.cssText = `color:${color};text-shadow:0 0 6px #000,0 2px 2px #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;`;
    feedLayer.prepend(div);
    feedItems.unshift({ div, ttl: 6 });
    while (feedItems.length > MAX_FEED) feedItems.pop().div.remove();
  }
  function pumpFeed(dt) {
    for (let i = feedItems.length - 1; i >= 0; i--) {
      const f = feedItems[i];
      f.ttl -= dt;
      if (f.ttl <= 0) { f.div.remove(); feedItems.splice(i, 1); continue; }
      f.div.style.opacity = Math.min(1, f.ttl * 1.5);
    }
  }
  function clearFeed() {
    while (feedItems.length) feedItems.pop().div.remove();
  }
  let firstBloodDone = false;
  let killStreak = 0;
  let killStreakT = 0;
  let aliveMarks = null;
  // Bounty board (Apex-style): a marked rival pays bonus shields to whoever
  // drops them. Loadout drops (Warzone-style) land mid-match with gold guns.
  let bounty = null;
  let bountyT = 25;
  // Kill leader (Apex-style): the living rival with the most elims gets named.
  let killLeaderTag = null;
  let loadoutMarks = [];
  let loadoutFlags = null;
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
  // Care package transport (PUBG-style): drab military hauler on a loud flyover.
  const carePlaneMesh = (() => {
    const root = new B.TransformNode('care-plane', scene);
    const put = (name, x, y, z, w, h, d, material) => {
      const mesh = B.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
      mesh.parent = root;
      mesh.position.set(x, y, z);
      mesh.material = material;
      mesh.isPickable = false;
      return mesh;
    };
    const drabMat = new B.StandardMaterial('plane-drab', scene);
    drabMat.diffuseColor = B.Color3.FromHexString('#4a4f45');
    drabMat.emissiveColor = B.Color3.FromHexString('#101208');
    const darkMat = new B.StandardMaterial('plane-dark', scene);
    darkMat.diffuseColor = B.Color3.FromHexString('#1c1e1a');
    darkMat.emissiveColor = B.Color3.FromHexString('#0a0c0a');
    put('plane-hull', 0, 0, 0, 2.4, 2.4, 11, drabMat);
    put('plane-nose', 0, -.2, 6, 1.8, 1.6, 2, drabMat);
    put('plane-wing', 0, .6, -1, 15, .3, 2.2, drabMat);
    put('plane-fin', 0, 2.2, -5, .35, 3, 1.6, drabMat);
    put('plane-engine-l', -3.4, -.2, .5, 1.1, 1.1, 2.6, darkMat);
    put('plane-engine-r', 3.4, -.2, .5, 1.1, 1.1, 2.6, darkMat);
    put('plane-crate', 0, -1.8, -2, 1.6, 1, 1.6, darkMat);
    root.setEnabled(false);
    return root;
  })();
  let carePlane = null;
  function tickCarePlane(dt) {
    if (phase !== 'fight') return;
    if (!carePlane && matchTime >= 100 && storm.stage < STORM_RADII.length - 1) {
      const angle = Math.random() * Math.PI * 2;
      const dx = Math.sin(angle);
      const dz = Math.cos(angle);
      carePlane = {
        t: 0,
        dropped: false,
        from: V(storm.center.x - dx * 900, BUS_Y + 50, storm.center.z - dz * 900),
        to: V(storm.center.x + dx * 900, BUS_Y + 50, storm.center.z + dz * 900),
      };
      carePlaneMesh.position.copyFrom(carePlane.from);
      carePlaneMesh.rotation.y = Math.atan2(dx, dz);
      carePlaneMesh.setEnabled(true);
      feedEvent('CARE PACKAGE INBOUND — watch the sky', '#ffb13d');
      setNotice('Care package plane inbound!');
    }
    if (!carePlane) return;
    carePlane.t += dt;
    const f = Math.min(1, carePlane.t / 20);
    carePlaneMesh.position.set(
      carePlane.from.x + (carePlane.to.x - carePlane.from.x) * f,
      BUS_Y + 50,
      carePlane.from.z + (carePlane.to.z - carePlane.from.z) * f);
    if (!carePlane.dropped && carePlane.t >= 10) {
      carePlane.dropped = true;
      const spot = scatterPoint(45, []);
      spawnChest(spot);
      loadoutMarks.push({ x: spot.x, z: spot.z });
      feedEvent('CARE PACKAGE DROPPED · gold crate on the deck', '#ffb13d');
      setNotice('Care package dropped — check the gold ping');
      audio.playCash();
    }
    if (carePlane.t >= 20) {
      carePlaneMesh.setEnabled(false);
      carePlane = null;
    }
  }
  // Twin-boom party dropship: tub hull, delta wing, tail fins, engine glows.
  const busMesh = (() => {
    const root = new B.TransformNode('dropship', scene);
    const put = (name, x, y, z, w, h, d, material) => {
      const mesh = B.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
      mesh.parent = root;
      mesh.position.set(x, y, z);
      mesh.material = material;
      mesh.isPickable = false;
      return mesh;
    };
    const hullMat = new B.StandardMaterial('bus-hull', scene);
    hullMat.diffuseColor = B.Color3.FromHexString('#2b3f66');
    hullMat.emissiveColor = B.Color3.FromHexString('#16233d');
    const trimMat = new B.StandardMaterial('bus-trim', scene);
    trimMat.diffuseColor = B.Color3.FromHexString('#0c0e14');
    trimMat.emissiveColor = B.Color3.FromHexString('#5ff2ff');
    put('bus-hull', 0, 0, 0, 3.4, 2.6, 13, hullMat);
    put('bus-nose', 0, .2, 7.4, 2.6, 2, 2.2, hullMat);
    put('bus-wing-l', -6.4, .4, -1, 9.6, .3, 2.6, hullMat);
    put('bus-wing-r', 6.4, .4, -1, 9.6, .3, 2.6, hullMat);
    put('bus-tail', 0, 2.6, -6, .5, 3.4, 1.6, hullMat);
    put('bus-stripe', 0, 1.05, 0, 3.5, .3, 13.1, trimMat);
    for (const sx of [-1.4, 1.4]) {
      const glow = B.MeshBuilder.CreateSphere('bus-engine-' + sx, { diameter: .9 }, scene);
      glow.parent = root;
      glow.position.set(sx, -.4, -5.4);
      glow.material = trimMat;
      glow.isPickable = false;
    }
    const canopyGlass = new B.StandardMaterial('bus-glass', scene);
    canopyGlass.diffuseColor = B.Color3.FromHexString('#0c0e14');
    canopyGlass.emissiveColor = B.Color3.FromHexString('#5ff2ff');
    put('bus-cockpit', 0, 1.8, 5.2, 2.2, 1.1, 2.6, canopyGlass);
    put('bus-wing-main', 0, 3.4, -2, 22, .35, 7, hullMat);
    put('bus-fin-l', -7.5, 5, -4.5, .35, 3.6, 3, hullMat);
    put('bus-fin-r', 7.5, 5, -4.5, .35, 3.6, 3, hullMat);
    put('bus-spine', 0, 2.2, -3, 1.2, 1.6, 9, trimMat);
    root.setEnabled(false);
    return root;
  })();
  function setupBusRoute() {
    const angle = Math.random() * Math.PI * 2;
    const dx = Math.sin(angle);
    const dz = Math.cos(angle);
    busFrom.set(-dx * 950, BUS_Y, -dz * 950);
    busTo.set(dx * 950, BUS_Y, dz * 950);
    busT = 0;
    busMesh.position.copyFrom(busPos());
    busMesh.rotation.y = Math.atan2(dx, dz);
    busMesh.setEnabled(true);
  }
  function jumpBus(forced = false) {
    if (phase !== 'drop' || !busRiding || player.hp <= 0) return;
    busRiding = false;
    dropTime = 0;
    dropStartY = player.pos.y;
    canopy.setEnabled(true);
    for (const strap of straps) strap.setEnabled(true);
    busMesh.setEnabled(busT < BUS_DUR);
    audio.playJump();
    if (!forced) setNotice('Steer your landing', 2.5);
  }
  function tickBus(dt) {
    if (phase !== 'drop') return;
    busT += dt;
    if (busT < BUS_DUR) {
      busMesh.position.copyFrom(busPos());
    } else if (busMesh.isEnabled()) {
      busMesh.setEnabled(false);
    }
    if (busRiding) {
      busPos(player.pos);
      player.root.rotation.y = busMesh.rotation.y;
      if (busT >= BUS_DUR) jumpBus(true);
    }
    for (const bot of rivals) {
      if (!bot.riding) {
        if (bot.hp > 0 && bot.pos.y > 0) {
          bot.pos.y = Math.max(surfaceAt(bot.pos), bot.pos.y - 55 * dt);
        }
        continue;
      }
      bot.jumpT -= dt;
      if (bot.jumpT <= 0 || busT >= BUS_DUR) {
        bot.riding = false;
      } else {
        busPos(bot.pos);
        bot.root.rotation.y = busMesh.rotation.y;
      }
    }
  }
  const RIVAL_TAGS = ['VEX', 'HALO', 'JOLT', 'GRIM', 'ONYX', 'PIKE', 'SLATE', 'RUIN', 'FLINT', 'MIRA', 'DUSK', 'REX', 'NOVA', 'KODA', 'ZEPH'];
const rivals = Array.from({ length: RIVALS }, (_, i) => {
  const bot = world.actor('rival-' + i, world.rivalMats[i % 3]);
  bot.tag = RIVAL_TAGS[i % RIVAL_TAGS.length];
  return bot;
});
  const contestants = [player, ...rivals];
  const loot = [];
  const traces = [];
  const chests = [];
  const fragNades = [];
  let frags = 2;
  let lastNapalmShot = -99;
  let fragAt = -99;
  let pingAt = -99;
  let llama = null;
  const CHEST_COUNT = 10;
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
  // Dropship flight: the whole lobby rides one twin-boom carrier across Neo-DC.
  let busT = 0;
  let busRiding = true;
  let dropStartY = DROP_HEIGHT;
  const BUS_Y = DROP_HEIGHT + 40;
  const BUS_DUR = 30;
  const busFrom = V(0, 0, 0);
  const busTo = V(0, 0, 0);
  const busPos = (out) => {
    const f = Math.min(1, busT / BUS_DUR);
    return (out || V(0, 0, 0)).set(
      busFrom.x + (busTo.x - busFrom.x) * f, BUS_Y, busFrom.z + (busTo.z - busFrom.z) * f);
  };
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

  function addLoot(kind, x, z, rarityId = null) {
    const ground = city.getSurfaceHeight(x, z, 60, 0.55);
    if (!openGround(x, z, ground)) return;
    // Guns roll rarity; everything else spawns plain.
    const rarity = WEAPONS[kind] ? (rarityId || brRollRarity()) : null;
    const { mesh, beam } = buildLootPickup(scene, world, kind, x, ground, z, rarity);
    loot.push({ kind, rarity, mesh, beam, ground });
  }

  function removeLoot(index) {
    loot[index].mesh.dispose();
    loot[index].beam.dispose();
    loot.splice(index, 1);
  }

  // Golden supply crates: walk up to crack one open for a burst of loot.
  function spawnChest(spot) {
    const gold = world.rarityMats.legendary;
    const base = world.box('chest-base', spot.x, spot.y + .45, spot.z, 1.5, .8, 1.1, gold);
    const lid = world.box('chest-lid', spot.x, spot.y + .95, spot.z - .1, 1.5, .25, 1.1, gold);
    lid.rotation.x = -.28;
    const beam = B.MeshBuilder.CreateCylinder('chest-beam', {
      diameterTop: .3, diameterBottom: .06, height: 5, tessellation: 6,
    }, scene);
    beam.position.set(spot.x, spot.y + 2.8, spot.z);
    beam.material = gold;
    beam.isPickable = false;
    base.isPickable = lid.isPickable = false;
    chests.push({ base, lid, beam, x: spot.x, z: spot.z, ground: spot.y, opened: false });
  }
  function openChest(index) {
    const chest = chests[index];
    if (!chest || chest.opened) return;
    chest.opened = true;
    // 2-3 drops; gun pulls get a rarity floor so chests feel worth the detour.
    const drops = 2 + (Math.random() < .5 ? 1 : 0);
    const kinds = [];
    for (let i = 0; i < drops; i++) {
      const kind = choose(['smg', 'rail', 'smg', 'napalm', 'frag', 'ammo', 'shield', 'health', 'medkit']);
      kinds.push(kind);
      const floor = WEAPONS[kind] && Math.random() < .45
        ? (Math.random() < .5 ? 'epic' : 'legendary')
        : null;
      const angle = Math.random() * Math.PI * 2;
      addLoot(kind, chest.x + Math.sin(angle) * 2.2, chest.z + Math.cos(angle) * 2.2, floor);
    }
    setNotice(`Supply crate cracked: ${kinds.join(' + ')}`);
    audio.playCash();
    chest.base.dispose();
    chest.lid.dispose();
    chest.beam.dispose();
    chests.splice(index, 1);
  }
  // Golden bling runner: fast, cowardly, stuffed with loot. Chase it down.
  let llamaMat = null;
  function spawnLlama(spot) {
    if (!llamaMat) {
      llamaMat = new B.StandardMaterial('llama-hide', scene);
      llamaMat.diffuseColor = B.Color3.FromHexString('#e8b93c');
      llamaMat.emissiveColor = B.Color3.FromHexString('#7a4d12');
      llamaMat.specularColor.set(.5, .4, .3);
    }
    const l = world.actor('supply-llama', llamaMat);
    l.pos.set(spot.x, spot.y, spot.z);
    l.hp = 40;
    l.isLlama = true;
    l.roam = null;
    l.fleeT = 0;
    l.docileT = 0;
    l.root.rotation.y = Math.random() * Math.PI * 2;
    l.root.setEnabled(true);
    llama = l;
  }
  function tickLlama(dt) {
    const l = llama;
    if (!l || l.hp <= 0) return;
    tickBurn(l, dt);
    if (l.hp <= 0) return;
    l.pos.y = surfaceAt(l.pos);
    // Spooked by contestants and fast buggies at long range; never fights.
    let tx = null;
    let tz = null;
    let best = 400;
    for (const other of contestants) {
      if (other.hp <= 0) continue;
      const dx = l.pos.x - other.pos.x;
      const dz = l.pos.z - other.pos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < best) { best = d2; tx = other.pos.x; tz = other.pos.z; }
    }
    if (playerBuggy && Math.abs(playerBuggy.speed) > 6) {
      const dx = l.pos.x - playerBuggy.pos.x;
      const dz = l.pos.z - playerBuggy.pos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < 576) { best = d2; tx = playerBuggy.pos.x; tz = playerBuggy.pos.z; }
    }
    if (tx !== null) {
      const dx = l.pos.x - tx;
      const dz = l.pos.z - tz;
      const len = Math.hypot(dx, dz) || 1;
      if (move(l, dx / len * 9 * dt, dz / len * 9 * dt) < 9 * dt * .35) {
        l.root.rotation.y += dt * 4;
      } else {
        l.root.rotation.y = Math.atan2(dx, dz);
      }
      return;
    }
    if (stormOutside(l)) {
      const dx = storm.center.x - l.pos.x;
      const dz = storm.center.z - l.pos.z;
      const len = Math.hypot(dx, dz) || 1;
      move(l, dx / len * 9 * dt, dz / len * 9 * dt);
      l.root.rotation.y = Math.atan2(dx, dz);
      return;
    }
    if (!l.roam || distance(l.pos, l.roam) < 3) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 10 + Math.random() * 30;
      const point = V(l.pos.x + Math.sin(angle) * radius, 0, l.pos.z + Math.cos(angle) * radius);
      l.roam = openGround(point.x, point.z) ? point : null;
      if (!l.roam) return;
    }
    const dx = l.roam.x - l.pos.x;
    const dz = l.roam.z - l.pos.z;
    const len = Math.hypot(dx, dz) || 1;
    move(l, dx / len * 5.5 * dt, dz / len * 5.5 * dt);
    l.root.rotation.y = Math.atan2(dx, dz);
  }
  function tickChests(dt) {
    for (let i = chests.length - 1; i >= 0; i--) {
      const chest = chests[i];
      chest.lid.rotation.y += dt * .8;
      chest.beam.rotation.y -= dt * .5;
      if (player.hp > 0 && Math.abs(player.pos.y - chest.ground) < 2.4
        && distance(player.pos, { x: chest.x, z: chest.z }) < 2) {
        openChest(i);
      }
    }
  }

  function aimDirection() {
    return V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  }

  function updateCamera(dt = .016) {
    // First-person eye: driver-seat head in the buggy, boots-on-ground otherwise.
    const forward = aimDirection();
    const eye = playerBuggy
      ? playerBuggy.pos.add(V(-Math.sin(playerBuggy.rotY) * .25, 1.85, -Math.cos(playerBuggy.rotY) * .25))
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
      const hfx = Math.sin(playerBuggy.rotY);
      const hfz = Math.cos(playerBuggy.rotY);
      headlight.position.set(playerBuggy.pos.x + hfx * 3, playerBuggy.pos.y + 1.6, playerBuggy.pos.z + hfz * 3);
      headlight.setDirectionToTarget(playerBuggy.pos.add(V(hfx * 14, -.6, hfz * 14)));
      headlight.intensity = 1.25;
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
      if (bounty && bot.tag === bounty.tag) {
        map.fillStyle = '#ffffff';
        map.fillRect(mx(bot.pos.x) - 3, mz(bot.pos.z) - 3, 6, 6);
      }
      map.fillStyle = '#ff7d6b';
      map.fillRect(mx(bot.pos.x) - 2, mz(bot.pos.z) - 2, 4, 4);
    }
    for (const mark of loadoutMarks) {
      map.fillStyle = '#ffb13d';
      map.fillRect(mx(mark.x) - 2, mz(mark.z) - 2, 4, 4);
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
    if (llama && llama.hp > 0) {
      map.fillStyle = '#ffb13d';
      map.fillRect(mx(llama.pos.x) - 2, mz(llama.pos.z) - 2, 4, 4);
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
  let stormBeepSec = -1;
  const stormOutside = (contestant) => distance(contestant.pos, storm.center) > storm.radius;
  const fmtClock = (t) => {
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };
  function updateHud() {
    const gun = loadout[slot];
    const left = contestants.filter((contestant) => contestant.hp > 0).length;
    const label = phase === 'drop' ? (busRiding ? 'Ride the dropship · SPACE to jump' : 'Steer your drop')
      : storm.stage === STORM_RADII.length - 1 ? 'Storm closed'
      : storm.time < stormWait() ? `Storm closes in ${Math.ceil(stormWait() - storm.time)}s`
      : `Storm closing · ${Math.ceil(stormWait() + stormClose() - storm.time)}s`;
    el('royale-alive').textContent = `${left} alive · ${fmtClock(matchTime)}`;
    el('royale-elims').textContent = `${eliminations} eliminations`;
    el('royale-storm').textContent = stormOutside(player) && phase === 'fight' ? 'In storm · Return to ring' : label;
    el('royale-health').textContent = playerBuggy
      ? `HP ${Math.ceil(player.hp)} · Buggy ${Math.ceil(playerBuggy.hp)} · Boost ${Math.round(playerBuggy.boost ?? 100)}%`
      : `HP ${Math.ceil(player.hp)}`;
    el('royale-shield').textContent = `Shield ${Math.ceil(player.shield)}`;
    el('royale-hp').value = player.hp;
    el('royale-armor').value = player.shield;
    el('royale-weapon').textContent = `${slot + 1} · ${gun.name}   ${ammoLabel(gun)}${loadout.length > 1 ? ` · ${slot + 1} / ${loadout.length}` : ''} · ◉${frags}`;
    el('royale-weapon').style.color = gun.rarityColor || '';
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
    // Final-ten countdown beeps while the ring is closing.
    const closingSecs = stormWait() + stormClose() - storm.time;
    if (storm.time >= stormWait() && closingSecs <= 10.5 && closingSecs > 0) {
      const s = Math.ceil(closingSecs);
      if (s !== stormBeepSec) {
        stormBeepSec = s;
        audio.playWeaponSwitch();
      }
    }
    const fraction = clamp((storm.time - stormWait()) / stormClose(), 0, 1);
    storm.radius = B.Scalar.Lerp(STORM_RADII[storm.stage], STORM_RADII[storm.stage + 1], fraction);
    if (storm.stage === 0) storm.center.copyFrom(storm.end.scale(fraction));
    if (fraction === 1) {
      storm.stage++;
      storm.time = 0;
    }
    drawStorm();
  }

  // Storm lightning: strikes land near the action while the ring closes,
  // leaving short-lived fire zones that punish camping.
  function stormVictims() {
    return llama && llama.hp > 0 ? [player, ...rivals, ...civs, llama] : [player, ...rivals, ...civs];
  }
  function tickStormStrikes(dt) {
    if (phase !== 'fight' || storm.stage >= STORM_RADII.length - 1) return;
    const closing = storm.time >= stormWait() && storm.time <= stormWait() + stormClose();
    strikeT -= dt;
    if (!closing || strikeT > 0) return;
    strikeT = 4 + Math.random() * 5;
    let sx = player.pos.x + (Math.random() - .5) * 220;
    let sz = player.pos.z + (Math.random() - .5) * 220;
    const d = Math.hypot(sx - storm.center.x, sz - storm.center.z);
    if (d > storm.radius - 10) {
      const f = (storm.radius - 10) / (d || 1);
      sx = storm.center.x + (sx - storm.center.x) * f;
      sz = storm.center.z + (sz - storm.center.z) * f;
    }
    const sy = city.getSurfaceHeight(sx, sz, 60, 0.55);
    fireBlast(V(sx, sy, sz));
    audio.playCrash(1);
    burnVictims(stormVictims(), sx, sz, sy, 7, 30, 4);
    if (fires.length >= 5) {
      const old = fires.shift();
      try { for (const m of [...old.layers, ...(old.smoke ? [old.smoke] : []), old.scorch]) m.dispose(); } catch { /* already gone */ }
    }
    const mkLayer = (name, dia, h, mat, yOff) => {
      const layer = B.MeshBuilder.CreateCylinder(name, { diameterTop: dia * .25, diameterBottom: dia, height: h, tessellation: 8 }, scene);
      layer.position.set(sx, sy + yOff, sz);
      layer.material = mat;
      layer.isPickable = false;
      return layer;
    };
    const layers = [
      mkLayer('strike-outer', 5.4, 3.2, fireMat, 1.6),
      mkLayer('strike-mid', 3.4, 2.4, fireMat, 1.2),
      mkLayer('strike-core', 1.7, 1.6, fireCoreMat, .8),
    ];
    const smoke = B.MeshBuilder.CreateCylinder('strike-smoke', { diameterTop: 3.6, diameterBottom: 1.6, height: 7, tessellation: 8 }, scene);
    smoke.position.set(sx, sy + 7, sz);
    smoke.material = fireSmokeMat;
    smoke.isPickable = false;
    const scorch = B.MeshBuilder.CreateCylinder('strike-scorch', { diameterTop: 7, diameterBottom: 7, height: .06, tessellation: 12 }, scene);
    scorch.position.set(sx, sy + .05, sz);
    scorch.material = fireScorchMat;
    scorch.isPickable = false;
    fires.push({ layers, smoke, scorch, x: sx, z: sz, ground: sy, ttl: 9, seed: Math.random() * 6.28 });
  }
  function tickFires(dt) {
    for (let i = fires.length - 1; i >= 0; i--) {
      const f = fires[i];
      f.ttl -= dt;
      for (let li = 0; li < f.layers.length; li++) {
        const layer = f.layers[li];
        const ph = f.seed + li * 2.1;
        layer.scaling.y = 0.75 + Math.abs(Math.sin(matchTime * (9 + li * 2.3) + ph)) * 0.7;
        layer.scaling.x = layer.scaling.z = 0.9 + Math.sin(matchTime * 5.1 + ph) * 0.12;
        layer.rotation.y += dt * (0.6 + li * 0.5);
        // Wind visibly bends the flames.
        layer.rotation.z = -wind.x * 0.12;
        layer.rotation.x = wind.z * 0.12;
      }
      if (f.smoke) {
        f.smoke.position.y += dt * 2.2;
        f.smoke.position.x += wind.x * dt * 1.4;
        f.smoke.position.z += wind.z * dt * 1.4;
        f.smoke.rotation.y -= dt * 0.4;
      }
      burnVictims(stormVictims(), f.x, f.z, f.ground, 6, 9 * dt, 3);
      if (f.ttl <= 0) {
        try { for (const m of [...f.layers, ...(f.smoke ? [f.smoke] : [])]) m.dispose(); } catch { /* already gone */ }
        fireScorchMarks.push({ mesh: f.scorch, ttl: 30 });
        fires.splice(i, 1);
      }
    }
    for (let i = fireScorchMarks.length - 1; i >= 0; i--) {
      const s = fireScorchMarks[i];
      s.ttl -= dt;
      if (s.ttl < 6) {
        const k = Math.max(0.01, s.ttl / 6);
        s.mesh.scaling.set(k, 1, k);
      }
      if (s.ttl <= 0) {
        try { s.mesh.dispose(); } catch { /* already gone */ }
        fireScorchMarks.splice(i, 1);
      }
    }
  }
  function tickBounty(dt) {
    if (phase !== 'fight') return;
    if (bounty) {
      bounty.timeLeft -= dt;
      if (bounty.timeLeft <= 0) {
        feedEvent(`BOUNTY ESCAPED · ${bounty.tag}`, '#94a3b8');
        bounty = null;
        bountyT = 20;
        return;
      }
      const holder = rivals.find((r) => r.tag === bounty.tag);
      if (!holder || holder.hp <= 0) {
        bounty = null;
        bountyT = 25;
        return;
      }
    } else {
      bountyT -= dt;
      if (bountyT > 0) return;
      const left = contestants.filter((c) => c.hp > 0).length;
      if (left <= 3) return;
      const options = rivals.filter((r) => r.hp > 0);
      if (!options.length) return;
      const mark = options[Math.floor(Math.random() * options.length)];
      bounty = { tag: mark.tag, timeLeft: 75 };
      feedEvent(`BOUNTY · ${mark.tag} · +50 SHIELD · 75s`, '#ffb13d');
      setNotice(`Bounty: drop ${mark.tag} for +50 shield`);
    }
  }
  function resolveBounty(target, attacker) {
    if (!bounty || target.tag !== bounty.tag) return;
    if (attacker === player) {
      player.shield = Math.min(100, player.shield + 50);
      feedEvent(`BOUNTY CLAIMED · +50 SHIELD`, '#ffd94d');
      setNotice('Bounty claimed: +50 shield');
    } else {
      feedEvent(`BOUNTY LOST · ${target.tag} down`, '#94a3b8');
    }
    bounty = null;
    bountyT = 25;
  }
  function tickLoadoutDrops() {
    if (phase !== 'fight' || !loadoutFlags) return;
    for (const mark of [{ at: 60, done: 'a' }, { at: 150, done: 'b' }]) {
      if (loadoutFlags[mark.done] || matchTime < mark.at) continue;
      loadoutFlags[mark.done] = true;
      const spot = scatterPoint(0, []);
      addLoot(Math.random() < .5 ? 'smg' : 'rail', spot.x, spot.z, 'legendary');
      loadoutMarks.push({ x: spot.x, z: spot.z });
      feedEvent('LOADOUT DROP · gold gun on the deck', '#ffb13d');
      setNotice('Loadout drop inbound — check the gold ping');
    }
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
    b.boost = 100;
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
    while (chests.length) {
      const chest = chests.pop();
      try { chest.base.dispose(); } catch { /* already gone */ }
      try { chest.lid.dispose(); } catch { /* already gone */ }
      try { chest.beam.dispose(); } catch { /* already gone */ }
    }
    if (llama) {
      try { llama.root.dispose(); } catch { /* already gone */ }
      llama = null;
    }
    playerBuggy = null;
  }

  function resetMatch() {
    while (loot.length) removeLoot(loot.length - 1);
    for (const n of fragNades.splice(0)) {
      try { n.mesh.dispose(); } catch { /* already gone */ }
    }
    frags = 2;
    for (const trace of traces.splice(0)) trace.mesh.dispose();
    for (const f of fires.splice(0)) {
      try { for (const m of [...f.layers, ...(f.smoke ? [f.smoke] : []), f.scorch]) m.dispose(); } catch { /* already gone */ }
    }
    for (const s of fireScorchMarks.splice(0)) {
      try { s.mesh.dispose(); } catch { /* already gone */ }
    }
    strikeT = 6;
    stormBeepSec = -1;
    {
      const wa = Math.random() * Math.PI * 2;
      const ws = 1 + Math.random() * 2;
      wind.x = Math.sin(wa) * ws;
      wind.z = Math.cos(wa) * ws;
    }
    clearPopulation();
    playerBuggy = null;
    player.root.setEnabled(true);
    paused = false;
    phase = 'drop';
    // Canopy stays packed until you leave the bus.
    canopy.setEnabled(false);
    for (const strap of straps) strap.setEnabled(false);
    setupBusRoute();
    busRiding = true;
    dropStartY = BUS_Y;
    dropTime = 0;
    matchTime = 0;
    noticeTime = hitTime = damageTime = hudTime = 0;
    aiming = false;
    recoil = bloom = flashT = blastT = 0;
    danceT = hitDirT = medkitT = 0;
    bobPhase = bobAmp = lastStride = 0;
    stats.shots = stats.hits = stats.roadkills = stats.driven = 0;
    camera.fov = BASE_FOV;
    shake = hintCd = 0;
    noticeQueue.length = 0;
    eliminations = 0;
    lastKillNotice = '';
    clearFeed();
    firstBloodDone = false;
    killStreak = killStreakT = 0;
    aliveMarks = { 10: false, 5: false, 3: false, duel: false, leader: false };
    killLeaderTag = null;
    bounty = null;
    bountyT = 25;
    loadoutMarks = [];
    loadoutFlags = { a: false, b: false };
    carePlane = null;
    carePlaneMesh.setEnabled(false);
    if (pingMark) {
      try { pingMark.mesh.dispose(); } catch { /* already gone */ }
      pingMark = null;
    }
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
    // The whole lobby rides the bus; rivals hop out on staggered timers.
    for (const [i, contestant] of contestants.entries()) {
      busPos(contestant.pos);
      contestant.hp = 100;
      contestant.shield = i === 0 ? 0 : 20;
      contestant.cooldown = 0;
      contestant.stride = 0;
      contestant.burnT = 0;
      contestant.burnAcc = 0;
      contestant.burner = null;
      contestant.elims = 0;
      contestant.root.rotation.y = busMesh.rotation.y;
      contestant.root.setEnabled(true);
      if (i > 0) {
        const gunRoll = Math.random();
        contestant.gun = gunRoll < .62 ? 'pulse' : gunRoll < .86 ? 'smg' : 'rail';
        contestant.dmgMult = contestant.gun === 'pulse' ? 1 : BR_RARITIES[brRollRarity()].mult;
        contestant.drives = false;
        contestant.buggy = null;
        contestant.scanTime = 0;
        contestant.target = null;
        contestant.detour = i % 2 ? 1 : -1;
        contestant.roam = null;
        contestant.riding = true;
        contestant.jumpT = 2.5 + i * 1.15 + Math.random() * 4;
      }
    }
    for (let i = 0; i < 26; i++) {
      const spot = scatterPoint(0, []);
      addLoot(choose(['smg', 'rail', 'ammo', 'health', 'shield', 'medkit', 'frag', 'napalm']), spot.x, spot.z);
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
    // Golden crates to crack + one very nervous bling runner.
    for (let i = 0; i < CHEST_COUNT; i++) spawnChest(scatterPoint(45, placed));
    spawnLlama(scatterPoint(60, placed));
    // Two rivals would rather drive: they grab the nearest free buggy.
    const driverPool = [...rivals];
    for (let d = 0; d < Math.min(2, driverPool.length); d++) {
      const pick = driverPool.splice(Math.floor(Math.random() * driverPool.length), 1)[0];
      pick.drives = true;
    }
    const toCenter = Math.atan2(-player.pos.x, -player.pos.z);
    yaw = toCenter;
    pitch = -.28;
    el('royale-panel').hidden = true;
    hud.inert = false;
    hud.hidden = false;
    setNotice('Ride the dropship · SPACE to jump when you like the view', 5);
    updateCamera();
    updateHud();
  }

  function walk(dt) {
    let forward = Number(keys.has('KeyW') || keys.has('ArrowUp'))
      - Number(keys.has('KeyS') || keys.has('ArrowDown')) - stickY;
    let right = Number(keys.has('KeyD') || keys.has('ArrowRight'))
      - Number(keys.has('KeyA') || keys.has('ArrowLeft')) + stickX;
    if (phase === 'drop' && busRiding) {
      forward = 0;
      right = 0;
    }
    const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight');
    // The loaded thrower is heavy: -10% foot speed while it's out.
    const packWeight = loadout[slot]?.id === 'napalm' && phase !== 'drop' ? .9 : 1;
    const speed = (phase === 'drop' ? 13 : sprinting ? 10.2 : 7.7) * packWeight * dt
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
      if (busRiding) return;
      dropTime += dt;
      player.pos.y = Math.max(ground, dropStartY * (1 - dropTime / 5));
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
      if (target.isCiv || target.isLlama) target.fleeT = 2.5;
      return;
    }
    if (target === player) {
      if (playerBuggy) exitBuggy();
      playerPlacement = 1 + rivals.filter((rival) => rival.hp > 0).length;
    } else if (target.buggy) {
      target.buggy.driver = null;
      target.buggy.speed = 0;
      target.buggy = null;
    }
    target.root.setEnabled(false);
    if (target.isLlama) llama = null;
    if (target !== player && attacker) {
      if (target.isCiv) {
        if (attacker === player) {
          const label = cause === 'roadkill' ? `Roadkill! (${target.civName})`
            : cause === 'napalm' ? `Burned — ${target.civName} down` : `Crossfire — ${target.civName} down`;
          lastKillNotice = label;
          setNotice(label);
        }
      } else if (target.isLlama) {
        if (attacker === player) {
          lastKillNotice = 'Bling runner down!';
          setNotice('Bling runner down! Legendary spoils!');
          audio.playCash();
          for (let i = 0; i < 3; i++) {
            const angle = Math.random() * Math.PI * 2;
            const kind = choose(['smg', 'rail', 'napalm', 'frag', 'shield', 'health', 'ammo', 'medkit']);
            addLoot(kind, target.pos.x + Math.sin(angle) * 2.4, target.pos.z + Math.cos(angle) * 2.4,
              WEAPONS[kind] && i === 0 ? 'legendary' : null);
          }
        }
      } else {
        addLoot(choose(['health', 'shield', 'ammo']), target.pos.x, target.pos.z);
        if (attacker === player) {
          eliminations++;
          const label = cause === 'roadkill' ? `Roadkill! (${target.tag})`
            : cause === 'napalm' ? `Torched ${target.tag}` : `Eliminated ${target.tag}`;
          lastKillNotice = label;
          setNotice(label);
        }
      }
    }
    // Elimination feed: every rival death, whoever dealt it.
    if (target !== player && !target.isCiv && !target.isLlama) {
      if (attacker && attacker !== player && attacker.tag && target.tag) {
        attacker.elims = (attacker.elims || 0) + 1;
      }
      resolveBounty(target, attacker);
      const killer = !attacker ? 'STORM' : attacker === player ? 'YOU' : (attacker.tag || 'RIVAL');
      if (!firstBloodDone) {
        firstBloodDone = true;
        feedEvent(`FIRST BLOOD · ${killer} ⚔ ${target.tag}`, '#ffd94d');
      }
      feedEvent(`${killer} ⚔ ${target.tag}`, attacker === player ? '#ffd94d' : '#f87171');
      if (attacker === player) {
        killStreak++;
        killStreakT = 4;
        if (killStreak === 2) setNotice('DOUBLE ELIMINATION!');
        else if (killStreak === 3) setNotice('TRIPLE ELIMINATION!');
        else if (killStreak >= 4) setNotice(`${killStreak}x RAMPAGE!`);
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
    } else if (kind === 'medkit') {
      if (contestant !== player || contestant.hp >= 100) return false;
      medkitT = 4;
      setNotice('Medkit on — healing…');
    } else if (kind === 'frag') {
      if (contestant !== player || frags >= 3) return false;
      frags++;
      setNotice(`+1 frag (${frags} total)`);
    } else if (contestant !== player) {
      if (!WEAPONS[kind] || contestant.gun === kind) return false;
      contestant.gun = kind;
    } else if (loadout[1]?.id === kind && (BR_RARITIES[item.rarity]?.mult || 1) > (BR_RARITIES[loadout[1].rarity]?.mult || 1)) {
      const prevReserve = loadout[1].reserve || 0;
      cancelReload(loadout[slot]);
      loadout[1] = weapon(kind, item.rarity);
      loadout[1].reserve = Math.max(loadout[1].reserve, prevReserve);
      slot = 1;
      setNotice(`Upgraded to ${loadout[1].name}`);
    } else if (kind === 'ammo' || loadout[1]?.id === kind) {
      const special = loadout[1];
      if (!special || special.reserve >= special.reserveStart * 2) return false;
      special.reserve = Math.min(special.reserveStart * 2, special.reserve + special.magSize * 2);
      setNotice('Ammo resupplied');
    } else {
      cancelReload(loadout[slot]);
      loadout[1] = weapon(kind, item.rarity);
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

  // Squad ping (Apex-style): Q tags whatever the crosshair rests on, 8s.
  let pingMark = null;
  function dropPing() {
    if (phase !== 'fight' || player.hp <= 0) return;
    if (matchTime - pingAt < 1) return;
    pingAt = matchTime;
    const dir = aimDirection();
    const frac = sightFraction(city, camera.position, camera.position.add(dir.scale(120)), .05);
    if (frac >= 1) {
      setNotice('Ping: nothing in range');
      return;
    }
    if (pingMark) {
      try { pingMark.mesh.dispose(); } catch { /* already gone */ }
      pingMark = null;
    }
    const at = camera.position.add(dir.scale(120 * frac));
    const mesh = world.box('ping-mark', at.x, at.y + 1, at.z, .55, .55, .55, world.rarityMats.uncommon);
    pingMark = { mesh, x: at.x, z: at.z, ttl: 8 };
    setNotice('Pinged');
    audio.playWeaponSwitch();
  }
  function tickPing(dt) {
    if (!pingMark) return;
    pingMark.ttl -= dt;
    pingMark.mesh.rotation.y += dt * 2;
    pingMark.mesh.position.y += Math.sin(matchTime * 4) * dt * .5;
    if (pingMark.ttl <= 0) {
      try { pingMark.mesh.dispose(); } catch { /* already gone */ }
      pingMark = null;
    }
  }
  // Horn (every BR with cars has one): honk scatters nearby civilians.
  function honkHorn() {
    if (phase !== 'fight' || !playerBuggy || player.hp <= 0) return;
    if (matchTime - (playerBuggy.hornAt || -99) < 1) return;
    playerBuggy.hornAt = matchTime;
    audio.playHonk();
    for (const c of civs) {
      if (c.hp > 0 && distance(c.pos, playerBuggy.pos) < 18) c.fleeT = 2;
    }
  }

  function aimAtRival(origin, direction, range) {
    let hit = null;
    let nearest = range;
    // Rivals first, then bystander civilians (stray rounds hit whoever is there).
    // The golden bling runner is shootable too.
    for (const target of [...rivals, ...civs, ...(llama && llama.hp > 0 ? [llama] : [])]) {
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
    if (gun.id === 'napalm') {
      fireNapalm(gun);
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
      if (hit.buggy && hit.buggy.hp > 0) {
        // Shooting the wheelman: the buggy soaks most of the round.
        damageBuggy(hit.buggy, gun.damage * .6);
        damage(hit, gun.damage * .4, player);
      } else {
        damage(hit, gun.damage, player);
      }
    }
  }

  // Cookable-free frags (PUBG-style): throw with G, 2.2s fuse, big AoE.
  function throwFrag() {
    if (phase !== 'fight' || frags <= 0 || player.hp <= 0 || playerBuggy) return;
    if (matchTime - fragAt < .8) return;
    fragAt = matchTime;
    frags--;
    const dir = aimDirection();
    const from = chest(player).add(V(Math.cos(yaw) * .45, 0, -Math.sin(yaw) * .45));
    const mesh = B.MeshBuilder.CreateSphere('frag-live', { diameter: .3 }, scene);
    mesh.position.copyFrom(from);
    mesh.material = world.pickupMaterials.frag;
    mesh.isPickable = false;
    fragNades.push({ mesh, vel: dir.scale(26).add(V(0, 6, 0)), fuse: 2.2 });
    audio.playWeapon(0);
    setNotice(frags > 0 ? `Frag out! (${frags} left)` : 'Frag out! Last one!');
  }
  function tickFrags(dt) {
    for (let i = fragNades.length - 1; i >= 0; i--) {
      const n = fragNades[i];
      n.fuse -= dt;
      n.vel.y -= 22 * dt;
      n.mesh.position.addInPlace(n.vel.scale(dt));
      const ground = surfaceAt(n.mesh.position) + .15;
      if (n.mesh.position.y < ground) {
        n.mesh.position.y = ground;
        if (Math.abs(n.vel.y) > 3) {
          n.vel.y *= -.42;
          n.vel.x *= .7;
          n.vel.z *= .7;
          audio.playCrash(.6);
        } else {
          n.vel.set(0, 0, 0);
        }
      }
      if (n.fuse > 0) continue;
      const at = n.mesh.position.clone();
      try { n.mesh.dispose(); } catch { /* already gone */ }
      fragNades.splice(i, 1);
      fireBlast(at);
      audio.playCrash(1);
      for (let s = 0; s < 10; s++) {
        const a = Math.random() * Math.PI * 2;
        tracer(at, at.add(V(Math.sin(a) * 4.5, 1 + Math.random() * 3, Math.cos(a) * 4.5)), world.playerTracer);
      }
      for (const v of stormVictims()) {
        if (v.hp <= 0) continue;
        const gap = Math.hypot(v.pos.x - at.x, v.pos.z - at.z);
        if (gap > 7 || Math.abs(v.pos.y - at.y) > 4) continue;
        damage(v, gap < 4 ? 65 : 32, player);
      }
    }
  }
  // Napalm cone (multi-BR staple): short fan of ignited gel. Direct hits sting;
  // everything in the cone catches fire for 2s of burn ticks.
  function fireNapalm(gun) {
    player.cooldown = gun.interval;
    stats.shots++;
    // Near-dry tank coughs: weak fizzle puffs, fuel wasted.
    const sputter = gun.mag / gun.magSize < .12 && Math.random() < .45;
    // First pull after a pause lights off with a fat ignition burst.
    const ignition = matchTime - lastNapalmShot > 1;
    lastNapalmShot = matchTime;
    if (sputter) {
      audio.playEmptyClick();
      flashT = .03;
      return;
    }
    audio.playWeapon(gun.weaponIdx);
    recoil = Math.min(1, recoil + (ignition ? .3 : .12));
    bloom = Math.min(1.2, bloom + .18);
    flashT = ignition ? .2 : .09;
    const aim = aimDirection();
    const from = chest(player).add(V(Math.cos(yaw) * .45, 0, -Math.sin(yaw) * .45));
    for (let s = 0; s < 6; s++) {
      const fan = aim.clone().add(V((Math.random() - .5) * .22, (Math.random() - .5) * .14, (Math.random() - .5) * .22));
      fan.normalize();
      const tip = from.clone().add(fan.scale(gun.range * (0.55 + Math.random() * 0.45)));
      const frac = sightFraction(city, from, tip, .05);
      tracer(from, B.Vector3.Lerp(from, tip, frac), world.flameMat);
    }
    for (const target of stormVictims()) {
      if (target === player || target.hp <= 0) continue;
      const to = target.pos.add(V(0, 1.2, 0)).subtract(from);
      const dist = to.length();
      if (dist > gun.range + 2) continue;
      to.normalize();
      if (B.Vector3.Dot(to, aim) < .962) continue;
      target.burnT = 2;
      target.burner = player;
      stats.hits++;
      // Gel cools with distance: full burn up close, weaker at the cone tip.
      damage(target, dist > 12 ? Math.round(gun.damage * .6) : gun.damage, player, 'napalm');
    }
    // Gel sticks to hulls too: buggies in the cone take direct heat.
    for (const b of buggies) {
      if (b.hp <= 0) continue;
      const to = b.pos.add(V(0, 1, 0)).subtract(from);
      if (to.length() > gun.range + 2) continue;
      to.normalize();
      if (B.Vector3.Dot(to, aim) < .962) continue;
      damageBuggy(b, gun.damage * 1.5);
    }
    // Light the ground where the cone lands: a short napalm patch.
    const tip = from.clone().add(aim.clone().scale(gun.range));
    const gy = city.getSurfaceHeight(tip.x, tip.z, from.y, 0.55);
    if (Math.abs(tip.y - gy) < 9) {
      spawnNapalmPatch(tip.x, gy, tip.z);
    }
  }
  // Short-lived ground fire from the thrower's own cone.
  function spawnNapalmPatch(x, groundY, z) {
    const mkLayer = (name, dia, h, mat, yOff) => {
      const layer = B.MeshBuilder.CreateCylinder(name, { diameterTop: dia * .25, diameterBottom: dia, height: h, tessellation: 8 }, scene);
      layer.position.set(x, groundY + yOff, z);
      layer.material = mat;
      layer.isPickable = false;
      return layer;
    };
    const scorch = B.MeshBuilder.CreateCylinder('napalm-scorch', { diameterTop: 6, diameterBottom: 6, height: .06, tessellation: 12 }, scene);
    scorch.position.set(x, groundY + .05, z);
    scorch.material = fireScorchMat;
    scorch.isPickable = false;
    fires.push({
      layers: [mkLayer('napalm-outer', 4.6, 2.6, fireMat, 1.3), mkLayer('napalm-core', 1.5, 1.4, fireCoreMat, .7)],
      smoke: null, scorch, x, z, ground: groundY, ttl: 5, seed: Math.random() * 6.28,
    });
    if (fires.length > 7) {
      const old = fires.shift();
      try { for (const m of [...old.layers, old.scorch]) m.dispose(); if (old.smoke) old.smoke.dispose(); } catch { /* already gone */ }
    }
  }
  // Burn ticks land in 4-damage chunks so hitmarkers and numbers stay readable.
  function tickBurn(v, dt) {
    if (!(v.burnT > 0)) return;
    v.burnT -= dt;
    v.burnAcc = (v.burnAcc || 0) + 9 * dt;
    if (v.burnAcc >= 4) {
      const amt = v.burnAcc;
      v.burnAcc = 0;
      damage(v, amt, v.burner || null, 'napalm');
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

  // Rival wheelman: cruise toward the target (or the ring), run over
  // anything standing in the way. No drive-bys — the bumper is the weapon.
  function driveRivalBuggy(bot, dt) {
    const b = bot.buggy;
    if (!b || b.hp <= 0) {
      if (b) {
        b.driver = null;
        damage(bot, 25, null);
      }
      bot.buggy = null;
      return;
    }
    const target = bot.target?.hp > 0 ? bot.target.pos : bot.roam;
    const want = target ? Math.atan2(target.x - b.pos.x, target.z - b.pos.z) : b.rotY;
    b.rotY += clamp(steerToward(b.rotY, want), -1, 1) * 1.6 * dt;
    b.speed += (11 - b.speed) * Math.min(1, 1.1 * dt);
    const step = b.speed * dt;
    const ox = b.pos.x;
    const oz = b.pos.z;
    b.pos.x += Math.sin(b.rotY) * step;
    b.pos.z += Math.cos(b.rotY) * step;
    city.resolveCircleCollision(b.pos, 1.3, 1.6);
    const blocked = Math.hypot(b.pos.x - ox, b.pos.z - oz) < Math.abs(step) * 0.4;
    if (blocked && Math.abs(step) > .05) {
      b.pos.x = ox;
      b.pos.z = oz;
      b.pos.y = surfaceAt(b.pos);
      b.root.position.copyFrom(b.pos);
      b.root.rotation.y = b.rotY;
      b.speed *= 0.2;
    } else if (blocked) {
      b.speed *= 0.35;
    }
    b.pos.y = surfaceAt(b.pos);
    b.root.position.copyFrom(b.pos);
    b.root.rotation.y = b.rotY;
    for (const w of b.wheels) {
      w.mesh.rotation.x += b.speed * dt * 2.2;
      if (w.front) w.hub.rotation.y = clamp(steerToward(b.rotY, want), -1, 1) * 0.42;
    }
    bot.pos.copyFrom(b.pos);
    bot.root.rotation.y = b.rotY;
    b.hitCd = Math.max(0, (b.hitCd || 0) - dt);
    if (Math.abs(b.speed) > 8 && b.hitCd <= 0) {
      const victims = llama && llama.hp > 0 ? [player, ...rivals, ...civs, llama] : [player, ...rivals, ...civs];
      for (const victim of victims) {
        if (victim === bot || victim.hp <= 0) continue;
        const dx = victim.pos.x - b.pos.x;
        const dz = victim.pos.z - b.pos.z;
        if (dx * dx + dz * dz > 2.4 * 2.4 || Math.abs(victim.pos.y - b.pos.y) > 2) continue;
        b.hitCd = 0.5;
        b.speed *= 0.9;
        damage(victim, 45 + Math.abs(b.speed) * 1.5, bot, 'roadkill');
        break;
      }
    }
  }
  // On-foot driver-to-be: walk to the nearest free buggy and climb in.
  function seekRivalBuggy(bot) {
    let best = null;
    let bestD = 150;
    for (const b of buggies) {
      if (b.hp <= 0 || b.driver) continue;
      const d = distance(bot.pos, b.pos);
      if (d < bestD) { bestD = d; best = b; }
    }
    if (!best) {
      bot.drives = false;
      return;
    }
    if (bestD < 3.5) {
      best.driver = bot;
      best.speed = 0;
      bot.buggy = best;
      bot.roam = null;
      return;
    }
    bot.target = null;
    bot.roam = { x: best.pos.x, y: best.pos.y, z: best.pos.z };
  }
  function tickRival(bot, dt) {
    bot.scanTime -= dt;
    bot.cooldown -= dt;
    if (bot.scanTime <= 0) {
      bot.scanTime = .42 + Math.random() * .22;
      scanRival(bot);
    }
    if (bot.buggy) {
      if (player.hp > 0) driveRivalBuggy(bot, dt);
      return;
    }
    if (bot.drives && player.hp > 0) seekRivalBuggy(bot);
    if (bot.burnT > 0 && player.hp > 0) {
      // Burning soldiers stop shooting and run.
      bot.target = null;
      bot.roam = { x: bot.pos.x + (Math.random() - .5) * 60, y: bot.pos.y, z: bot.pos.z + (Math.random() - .5) * 60 };
    }
    tickBurn(bot, dt);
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
      const shot = (bot.gun === 'rail' ? 20 : 12) * (bot.dmgMult || 1);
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
    tickBurn(civ, dt);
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
      const altSide = b.rotY - Math.PI / 2;
      const rx = b.pos.x + Math.sin(side) * 2.2;
      const rz = b.pos.z + Math.cos(side) * 2.2;
      const lx = b.pos.x + Math.sin(altSide) * 2.2;
      const lz = b.pos.z + Math.cos(altSide) * 2.2;
      if (openGround(rx, rz, b.pos.y)) player.pos.set(rx, b.pos.y, rz);
      else if (openGround(lx, lz, b.pos.y)) player.pos.set(lx, b.pos.y, lz);
      else player.pos.set(b.pos.x, b.pos.y, b.pos.z);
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
    } else if (b.driver && b.driver.buggy === b) {
      b.driver.buggy = null;
      damage(b.driver, 25, null);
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
    // Shift burns boost: harder accel, higher top speed, then it must refill.
    const boosting = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && throttle > 0 && (b.boost || 0) > 1;
    if (boosting) {
      if (!b.wasBoost) {
        b.wasBoost = true;
        audio.playBoostStart();
      }
      b.boost = Math.max(0, b.boost - 30 * dt);
    } else {
      b.wasBoost = false;
      b.boost = Math.min(100, (b.boost ?? 100) + 12 * dt);
    }
    b.speed += throttle * (boosting ? 34 : 22) * dt;
    if (braking) b.speed -= b.speed * Math.min(1, 6 * dt);
    b.speed -= b.speed * Math.min(1, (throttle === 0 ? 1.6 : 0.35) * dt);
    b.speed = clamp(b.speed, -9, boosting ? 40 : 27);
    if (boosting && !reduceFlash) shake = Math.min(.5, shake + dt * 1.2);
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
    // A hard stop beats grinding into the masonry: restore the pre-move spot
    // so the camera (and the hood) never ends up inside the wall.
    if (blocked && Math.abs(step) > .05) {
      b.pos.x = ox;
      b.pos.z = oz;
      b.pos.y = surfaceAt(b.pos);
      b.root.position.copyFrom(b.pos);
      b.speed *= 0.2;
    } else if (blocked) {
      b.speed *= 0.4;
    }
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
        const victims = llama && llama.hp > 0 ? [...rivals, ...civs, llama] : [...rivals, ...civs];
        for (const target of victims) {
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
    const acc = stats.shots > 0 ? Math.round(stats.hits / stats.shots * 100) : 0;
    const extra = ` · ${Math.round(stats.driven)}m driven · ${acc}% accuracy`;
    const road = stats.roadkills > 0 ? ` · ${stats.roadkills} roadkill${stats.roadkills === 1 ? '' : 's'}` : '';
    const placed = player.hp > 0 ? 1 : playerPlacement;
    let bestTag = '';
    try {
      const prev = Number(localStorage.getItem('gg-br-best')) || null;
      const best = !prev || placed < prev ? placed : prev;
      if (best !== prev) localStorage.setItem('gg-br-best', String(best));
      bestTag = ` · BEST #${best}`;
    } catch { /* storage blocked: no best tracking */ }
    if (player.hp > 0) {
      showPanel('WINNER WINNER!', `CHICKEN DINNER · #1 of ${RIVALS + 1} · ${score}${road}${extra}${bestTag}`, 'Deploy again');
      feedEvent(`CHICKEN DINNER · YOU #1 · ${score}`, '#ffd94d');
      const core = player.pos.add(V(0, 2, 0));
      const confettiMats = [world.playerTracer, world.botTracer, world.rarityMats.legendary, world.rarityMats.epic];
      for (let i = 0; i < 36; i++) {
        const a = Math.random() * Math.PI * 2;
        tracer(core, core.add(V(Math.sin(a) * 6, 2 + Math.random() * 5, Math.cos(a) * 6)), confettiMats[i % confettiMats.length]);
      }
      fireBlast(player.pos);
      audio.playMissionComplete();
    } else {
      showPanel('Eliminated', `Placed #${playerPlacement} of ${RIVALS + 1} · ${score}${road}${extra}${bestTag}`, 'Deploy again');
    }
  }

  function tick(dt) {
    matchTime += dt;
    if (phase === 'drop') tickBus(dt);
    if (phase === 'fight' && playerBuggy && player.hp > 0) driveBuggy(dt);
    else walk(dt);
    updateCamera(dt);
    if (phase === 'fight') {
      updateStorm(dt);
      tickStormStrikes(dt);
      tickFires(dt);
      tickBounty(dt);
      tickLoadoutDrops();
      tickCarePlane(dt);
      tickPing(dt);
      firePlayer(dt);
      for (const bot of rivals) {
        if (bot.hp > 0 && player.hp > 0) tickRival(bot, dt);
      }
      for (const civ of civs) {
        if (civ.hp > 0 && player.hp > 0) tickCiv(civ, dt);
      }
      if (player.hp > 0) tickLlama(dt);
      tickChests(dt);
      tickFrags(dt);
      if (player.hp > 0 && rivals.every((rival) => rival.hp <= 0)) {
        finishMatch();
        return;
      }
      killStreakT = Math.max(0, killStreakT - dt);
      if (killStreakT <= 0) killStreak = 0;
      const leftCount = contestants.filter((c) => c.hp > 0).length;
      for (const mark of [10, 5, 3]) {
        if (leftCount <= mark && aliveMarks && !aliveMarks[mark]) {
          aliveMarks[mark] = true;
          feedEvent(`${leftCount} REMAIN`, '#38bdf8');
          setNotice(leftCount === 3 ? 'FINAL 3 — hold your nerve' : `${leftCount} remain`);
        }
      }
      if (leftCount === 2 && aliveMarks && !aliveMarks.duel) {
        aliveMarks.duel = true;
        feedEvent('FINAL DUEL · 1v1', '#ffd94d');
        setNotice('FINAL DUEL — 1v1!');
      }
      if (aliveMarks && !aliveMarks.leader) {
        let champ = null;
        for (const r of rivals) {
          if (r.hp <= 0) continue;
          if (!champ || (r.elims || 0) > (champ.elims || 0)) champ = r;
        }
        if (champ && (champ.elims || 0) >= 2 && champ.tag !== killLeaderTag) {
          killLeaderTag = champ.tag;
          feedEvent(`KILL LEADER · ${champ.tag} (${champ.elims})`, '#c77bff');
        }
        if (leftCount <= 5) aliveMarks.leader = true;
      }
      if (medkitT > 0 && player.hp > 0) {
        medkitT -= dt;
        if (player.hp < 100) player.hp = Math.min(100, player.hp + 15 * dt);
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
        if (llama && llama.hp > 0 && stormOutside(llama)) damage(llama, (3.8 + storm.stage * 2.7) * dt);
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
    pumpFeed(dt);
    pumpCompass();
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
      if (!event.repeat && phase === 'drop') jumpBus();
      else if (!event.repeat && phase === 'fight') jumping = true;
    } else if (event.code === 'KeyR') {
      reload();
    } else if (event.code === 'KeyG' && !event.repeat) {
      if (phase === 'fight' && player.hp > 0) throwFrag();
    } else if (event.code === 'KeyQ' && !event.repeat) {
      if (phase === 'fight' && player.hp > 0) dropPing();
    } else if (event.code === 'KeyH' && !event.repeat) {
      honkHorn();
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
      const mx = Number.isFinite(event.movementX) ? Math.max(-120, Math.min(120, event.movementX)) : 0;
      const my = Number.isFinite(event.movementY) ? Math.max(-120, Math.min(120, event.movementY)) : 0;
      look(mx, my, .00275);
    } else if (aimPointer?.id === event.pointerId) {
      if (event.pointerType === 'mouse' && event.buttons === 0) {
        aimPointer = null;
        firing = false;
        aiming = false;
        return;
      }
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

  // Shared lineup helper for the gather test hook.
  function tryGatherDrop(foe, bystander, yaw, docile) {
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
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
  }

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
      drivers: buggies.filter((b) => b.hp > 0 && b.driver && b.driver !== 'player').length,
      lastKill: lastKillNotice,
      pos: { x: +player.pos.x.toFixed(1), z: +player.pos.z.toFixed(1) },
      hp: Math.round(player.hp),
      aiming,
      fov: +camera.fov.toFixed(3),
      eyeY: +camera.position.y.toFixed(2),
      eyeH: +(camera.position.y - player.pos.y).toFixed(2),
      shots: stats.shots,
      driven: Math.round(stats.driven),
      roadkills: stats.roadkills,
      boost: playerBuggy ? Math.round(playerBuggy.boost ?? 100) : null,
      medkit: medkitT > 0,
      bounty: bounty ? bounty.tag : null,
      fragCount: frags,
      ping: !!pingMark,
      plane: !!carePlane,
      leader: killLeaderTag,
      storm: storm.stage,
      throwingNapalm: loadout[slot]?.id === 'napalm',
      fragsLive: fragNades.length,
      fires: fires.length,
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
      const foe = rivals.find((r) => r.hp > 0);
      const bystander = civs.find((c) => c.hp > 0);
      if (!foe || !bystander) return false;
      for (let attempt = 0; attempt < 12; attempt++) {
        const yaw = playerBuggy ? playerBuggy.rotY : player.root.rotation.y;
        if (tryGatherDrop(foe, bystander, yaw, docile)) {
          return { ok: true, foe: { x: foe.pos.x, z: foe.pos.z }, civ: { x: bystander.pos.x, z: bystander.pos.z } };
        }
        // Bad spot (inside geometry, water, or walled in): relocate to open
        // ground on a fresh heading and retry the lineup.
        const spot = scatterPoint(0, []);
        const nyaw = Math.random() * Math.PI * 2;
        if (playerBuggy) {
          playerBuggy.pos.set(spot.x, spot.y, spot.z);
          playerBuggy.rotY = nyaw;
          playerBuggy.speed = 0;
          playerBuggy.root.position.copyFrom(playerBuggy.pos);
          playerBuggy.root.rotation.y = nyaw;
          player.pos.copyFrom(playerBuggy.pos);
          player.root.rotation.y = nyaw;
        } else {
          player.pos.set(spot.x, spot.y, spot.z);
          player.root.rotation.y = nyaw;
        }
      }
      return false;
    },
    notice: () => { try { return document.getElementById('royale-notice').textContent || ''; } catch { return ''; } },
    // Test helpers: arm any gun, face a point, fire one trigger pull.
    give: (kind) => {
      if (phase !== 'fight' || !WEAPONS[kind]) return false;
      cancelReload(loadout[slot]);
      loadout[1] = weapon(kind);
      slot = 1;
      updateHud();
      return true;
    },
    aimAt: (x, z) => {
      yaw = Math.atan2(x - player.pos.x, z - player.pos.z);
      pitch = 0;
      return true;
    },
    trigger: () => {
      if (phase !== 'fight' || player.hp <= 0) return false;
      shotQueued = true;
      return true;
    },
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
    try { scene.cleanCachedTextureBuffer(); } catch { /* ignore */ }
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
