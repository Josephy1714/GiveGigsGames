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
  const helmet = material('runner-helmet', '#17223a');
  const steel = material('rail-steel', '#515e79');
  const teal = material('rail-teal', '#73f1ff', '#238097');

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
    for (const [part, x, y, z, w, h, d, material] of parts) {
      const mesh = box(part, x, y, z, w, h, d, material);
      mesh.parent = root;
      if (part.endsWith('leg')) legs.push(mesh);
    }
    return { root, legs, pos: root.position, hp: 100, shield: 0, cooldown: 0, stride: 0 };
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
  return { box, actor, runner, rivalMats, canopyMat, playerTracer, botTracer, pickupMaterials, wall };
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
  const rivals = Array.from({ length: RIVALS }, (_, i) => world.actor('rival-' + i, world.rivalMats[i % 3]));
  const contestants = [player, ...rivals];
  const loot = [];
  const traces = [];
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

  function setNotice(message, seconds = 2.1) {
    el('royale-notice').textContent = message;
    noticeTime = seconds;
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

  function updateCamera() {
    const focus = player.pos.add(V(0, 2.12, 0));
    const forward = aimDirection();
    const offset = player.pos.y > 5 ? 9.5 : 5.8;
    const desired = focus.subtract(forward.scale(offset)).add(V(Math.cos(yaw) * .96, .76, -Math.sin(yaw) * .96));
    desired.y = Math.max(desired.y, .4);
    const fraction = cameraFraction(city, focus, desired);
    camera.position.copyFrom(B.Vector3.Lerp(focus, desired, Math.max(.01, fraction - .045)));
    camera.setTarget(camera.position.add(forward));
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
    el('royale-health').textContent = `HP ${Math.ceil(player.hp)}`;
    el('royale-shield').textContent = `Shield ${Math.ceil(player.shield)}`;
    el('royale-hp').value = player.hp;
    el('royale-armor').value = player.shield;
    el('royale-weapon').textContent = `${slot + 1} · ${gun.name}   ${ammoLabel(gun)}${loadout.length > 1 ? ' · 1 / 2' : ''}`;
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

  function resetMatch() {
    while (loot.length) removeLoot(loot.length - 1);
    for (const trace of traces.splice(0)) trace.mesh.dispose();
    paused = false;
    phase = 'drop';
    canopy.setEnabled(true);
    for (const strap of straps) strap.setEnabled(true);
    dropTime = 0;
    matchTime = 0;
    noticeTime = hitTime = damageTime = hudTime = 0;
    eliminations = 0;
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
    move(player, (Math.sin(yaw) * forward + Math.cos(yaw) * right) * speed,
      (Math.cos(yaw) * forward - Math.sin(yaw) * right) * speed);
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

  function damage(target, amount, attacker = null) {
    if (target.hp <= 0) return;
    const absorbed = attacker ? Math.min(target.shield, amount) : 0;
    target.shield -= absorbed;
    target.hp = Math.max(0, target.hp - amount + absorbed);
    if (target === player) damageTime = .32;
    if (attacker === player) {
      hitTime = .15;
      audio.playHitMarker(target.hp === 0);
    }
    if (target.hp > 0) return;
    if (target === player) playerPlacement = 1 + rivals.filter((rival) => rival.hp > 0).length;
    target.root.setEnabled(false);
    if (target !== player && attacker) {
      addLoot(choose(['health', 'shield', 'ammo']), target.pos.x, target.pos.z);
      if (attacker === player) {
        eliminations++;
        setNotice('Rival eliminated');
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
    for (const rival of rivals) {
      if (rival.hp <= 0) continue;
      for (const [height, radius] of [[.47, .32], [1.22, .52], [1.88, .26]]) {
        const delta = rival.pos.add(V(0, height, 0)).subtract(origin);
        const projected = B.Vector3.Dot(delta, direction);
        const squared = delta.lengthSquared() - projected * projected;
        if (projected <= 0 || squared >= radius * radius) continue;
        const contact = Math.max(0, projected - Math.sqrt(radius * radius - squared));
        if (contact < nearest) {
          hit = rival;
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
    const dir = aimDirection();
    const from = chest(player).add(V(Math.cos(yaw) * .45, 0, -Math.sin(yaw) * .45));
    const rayLength = dir.y < 0 ? Math.min(gun.range, camera.position.y / -dir.y) : gun.range;
    const sightEnd = camera.position.add(dir.scale(rayLength));
    const sightFrac = sightFraction(city, camera.position, sightEnd, .05);
    const { hit, point } = aimAtRival(camera.position, dir, rayLength * sightFrac);
    const shotFraction = sightFraction(city, from, point, .05);
    tracer(from, B.Vector3.Lerp(from, point, shotFraction), world.playerTracer);
    if (hit && shotFraction >= .999 && B.Vector3.Distance(from, point) <= gun.range) {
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
      damage(target, bot.gun === 'rail' ? 20 : 12, bot);
    } else {
      const miss = to.add(V(2 - Math.random() * 4, -.8, 2 - Math.random() * 4));
      tracer(from, B.Vector3.Lerp(from, miss, sightFraction(city, from, miss)), world.botTracer);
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
    walk(dt);
    updateCamera();
    if (phase === 'fight') {
      updateStorm(dt);
      firePlayer(dt);
      for (const bot of rivals) {
        if (bot.hp > 0 && player.hp > 0) tickRival(bot, dt);
      }
      if (player.hp > 0 && rivals.every((rival) => rival.hp <= 0)) {
        finishMatch();
        return;
      }
      if (player.hp > 0) {
        for (const contestant of contestants) {
          if (stormOutside(contestant)) damage(contestant, (3.8 + storm.stage * 2.7) * dt);
          if (player.hp <= 0) break;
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
    noticeTime -= dt;
    if (noticeTime <= 0 && el('royale-notice').textContent) el('royale-notice').textContent = '';
    damageTime = Math.max(0, damageTime - dt);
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
    if (!active() || (event.pointerType === 'mouse' && event.button !== 0)) return;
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
