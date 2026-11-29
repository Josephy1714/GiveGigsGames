import * as B from '../gravegain3dC/vendor/babylon-arena.js';
import { createAudioEngine } from './audio.js';
import {
  ammoLabel, cancelReload, consumeShot, createGunState, gunItemById, startReload, updateReload,
} from './guns.js';

const LIMIT = 124;
const RIVALS = 15;
const STORM_RADII = [116, 82, 51, 27, 12, 0];
const DISTRICTS = [
  [-66, 53, 'FREIGHT DEPOT', '#6c4c55'],
  [58, 56, 'SCRAP MARKET', '#5e536c'],
  [-57, -62, 'TRANSIT YARD', '#3e6274'],
  [57, -54, 'PUMP STATION', '#566250'],
];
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

// Return the first fraction along a finite segment that enters an arena obstacle.
function obstruction(boxes, from, to) {
  let nearest = 1;
  for (const box of boxes) {
    let enter = 0;
    let exit = nearest;
    for (const axis of ['x', 'y', 'z']) {
      const delta = to[axis] - from[axis];
      if (Math.abs(delta) < 1e-6) {
        if (from[axis] < box.min[axis] || from[axis] > box.max[axis]) {
          enter = Infinity;
          break;
        }
        continue;
      }
      const a = (box.min[axis] - from[axis]) / delta;
      const b = (box.max[axis] - from[axis]) / delta;
      enter = Math.max(enter, Math.min(a, b));
      exit = Math.min(exit, Math.max(a, b));
      if (enter > exit) break;
    }
    if (enter <= exit) nearest = enter;
  }
  return nearest;
}

function buildArena(scene) {
  const material = (name, color, glow = null) => {
    const mat = new B.StandardMaterial(name, scene);
    mat.diffuseColor = B.Color3.FromHexString(color);
    mat.specularColor.set(.12, .12, .14);
    if (glow) mat.emissiveColor = B.Color3.FromHexString(glow);
    return mat;
  };
  const concrete = material('rail-concrete', '#293649');
  const asphalt = material('rail-asphalt', '#171e30');
  const steel = material('rail-steel', '#515e79');
  const trim = material('rail-trim', '#dfb777', '#765521');
  const teal = material('rail-teal', '#73f1ff', '#238097');
  const boxes = [];
  function box(name, x, y, z, width, height, depth, mat, solid = false) {
    const mesh = B.MeshBuilder.CreateBox(name, { width, height, depth }, scene);
    mesh.position.set(x, y, z);
    mesh.material = mat;
    mesh.isPickable = false;
    if (solid) {
      boxes.push({
        min: V(x - width / 2, y - height / 2, z - depth / 2),
        max: V(x + width / 2, y + height / 2, z + depth / 2),
      });
    }
    return mesh;
  }
  function cargo(x, z, w, d, h, mat) {
    box('cargo', x, h / 2, z, w, h, d, mat, true);
    box('cargo-roof', x, h + .13, z, w + .28, .26, d + .28, steel);
    for (const edge of [-1, 1]) {
      box('cargo-stripe', x + w * .28 * edge, h * .62, z, .18, .24, d + .05, trim);
    }
  }
  box('arena-base', 0, -1.02, 0, 258, 2, 258, concrete);
  box('north-south-line', 0, -.025, 0, 16, .05, 248, asphalt);
  box('east-west-line', 0, -.024, 0, 248, .05, 16, asphalt);
  for (const x of [-4, 4]) box('rail-line', x, .015, 0, .12, .035, 248, steel);
  for (let z = -120; z <= 120; z += 6) box('rail-sleeper', 0, .008, z, 10, .04, .27, steel);
  for (const [x, z, name, color] of DISTRICTS) {
    const paint = material(name, color);
    box('platform', x, -.045, z, 58, .10, 53, asphalt);
    cargo(x - 15, z - 12, 15, 7, 4.2, paint);
    cargo(x + 10, z + 13, 9, 16, 4.2, paint);
    cargo(x + 19, z - 13, 10, 8, 7.5, paint);
    cargo(x - 15, z + 11, 7, 12, 2.7, paint);
    cargo(x + 1, z - 10, 5, 4, 2, steel);
    box('district-beacon', x - 21, 6, z + 20, .6, 12, .6, steel, true);
    box('beacon-light', x - 21, 12, z + 20, 3.2, .32, 1.6, teal);
  }
  for (const [x, z] of [[-12, -12], [12, 12], [15, -13], [-13, 15], [33, 2], [-34, -4], [1, 34], [-2, -40]]) {
    cargo(x, z, 5, 5, 2.4, steel);
  }
  for (const side of [-1, 1]) {
    box('perimeter', side * LIMIT, 1.35, 0, 1, 2.7, 250, steel, true);
    box('perimeter', 0, 1.35, side * LIMIT, 250, 2.7, 1, steel, true);
    for (let skyline = -125; skyline <= 125; skyline += 15) {
      const height = 12 + Math.random() * 40;
      box('city-skyline', skyline, height / 2, side * 150, 10, height, 12, asphalt);
      box('skyline-light', skyline, height, side * 150, 5, .18, 4, teal);
    }
  }
  for (const mesh of scene.meshes) mesh.freezeWorldMatrix();
  const ringMat = material('storm-edge', '#c7a0ff', '#b17aff');
  const ring = B.MeshBuilder.CreateTorus('storm-ring', { diameter: 2, thickness: .029, tessellation: 96 }, scene);
  ring.position.y = .15;
  ring.material = ringMat;
  const stormMat = material('storm-wall', '#6344a9', '#503788');
  stormMat.alpha = .20;
  stormMat.backFaceCulling = false;
  const wall = B.MeshBuilder.CreateCylinder('storm-wall', {
    diameter: 2, height: 44, tessellation: 96, cap: 0,
  }, scene);
  wall.position.y = 22;
  wall.material = stormMat;
  const pickupMaterials = {
    smg: material('smg-pickup', '#99d2ff', '#3381b9'),
    rail: material('rail-pickup', '#e3bbff', '#8044bc'),
    ammo: material('ammo-pickup', '#ffe091', '#ad731c'),
    health: material('health-pickup', '#83ffae', '#29945b'),
    shield: material('shield-pickup', '#72eafd', '#1585ad'),
  };
  const runner = material('envoy-armor', '#38658f');
  const rivalMats = ['#d76b6f', '#d8a258', '#a97ec2'].map((color) => material('rival-armor', color));
  const helmet = material('runner-helmet', '#17223a');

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
  return { boxes, box, ring, wall, pickupMaterials, actor, runner, rivalMats, canopyMat, playerTracer, botTracer };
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
  scene.clearColor = new B.Color4(.14, .12, .23, 1);
  scene.fogMode = B.Scene.FOGMODE_LINEAR;
  scene.fogColor = new B.Color3(.18, .15, .28);
  scene.fogStart = 107;
  scene.fogEnd = 245;
  const light = new B.HemisphericLight('railyard-dusk', V(.55, 1, .28), scene);
  light.intensity = 1.22;
  light.groundColor = new B.Color3(.31, .28, .51);
  const camera = new B.UniversalCamera('royale-camera', V(20, 96, -105), scene);
  camera.minZ = .12;
  camera.maxZ = 420;
  camera.setTarget(V(0, 0, 0));
  const arena = buildArena(scene);
  const audio = createAudioEngine();
  const map = el('royale-map').getContext('2d');
  const crosshair = document.querySelector('.royale-crosshair');
  const player = arena.actor('envoy', arena.runner);
  const canopy = B.MeshBuilder.CreateSphere('drop-canopy', {
    diameterX: 4.2, diameterY: 1.65, diameterZ: 2.5, slice: .5, segments: 12,
  }, scene);
  canopy.parent = player.root;
  canopy.position.y = 4.05;
  canopy.material = arena.canopyMat;
  canopy.isPickable = false;
  const straps = [-1, 1].map((side) => {
    const strap = arena.box('drop-strap', side * .91, 2.7, 0, .025, 3.43, .025, arena.canopyMat);
    strap.rotation.z = side * -.56;
    strap.parent = player.root;
    return strap;
  });
  const rivals = Array.from({ length: RIVALS }, (_, i) => arena.actor('rival-' + i, arena.rivalMats[i % 3]));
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
  const keys = new Set();
  let firing = false;
  let shotQueued = false;
  let jumping = false;
  let aimPointer = null;
  let movePointer = null;
  let stickX = 0;
  let stickY = 0;
  const stick = el('royale-move');
  const stickKnob = stick.firstElementChild;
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

  function openGround(x, z, y = 0) {
    if (Math.abs(x) > LIMIT - 1.15 || Math.abs(z) > LIMIT - 1.15) return false;
    return !arena.boxes.some(({ min, max }) => (
      x > min.x - .62 && x < max.x + .62 && z > min.z - .62 && z < max.z + .62
      && y < max.y && y + 2 > min.y
    ));
  }

  function move(contestant, dx, dz) {
    const { pos } = contestant;
    const x = pos.x;
    const z = pos.z;
    if (openGround(pos.x + dx, pos.z, pos.y)) pos.x += dx;
    if (openGround(pos.x, pos.z + dz, pos.y)) pos.z += dz;
    const moved = Math.hypot(pos.x - x, pos.z - z);
    contestant.stride += moved * 3.45;
    const gait = moved > .006 ? Math.sin(contestant.stride) * .56 : 0;
    contestant.legs[0].rotation.x = gait;
    contestant.legs[1].rotation.x = -gait;
    return moved;
  }

  function addLoot(kind, x, z) {
    if (!openGround(x, z)) return;
    const mesh = B.MeshBuilder.CreateBox('loot-' + kind, { size: .72 }, scene);
    mesh.position.set(x, .7, z);
    mesh.material = arena.pickupMaterials[kind];
    mesh.isPickable = false;
    const beam = B.MeshBuilder.CreateCylinder('loot-beacon', {
      diameterTop: .025, diameterBottom: .12, height: 2.2, tessellation: 6,
    }, scene);
    beam.position.set(x, 1.15, z);
    beam.material = mesh.material;
    beam.isPickable = false;
    loot.push({ kind, mesh, beam });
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
    const fraction = obstruction(arena.boxes, focus, desired);
    camera.position.copyFrom(B.Vector3.Lerp(focus, desired, Math.max(.01, fraction - .045)));
    camera.setTarget(camera.position.add(forward));
  }

  function drawMap() {
    const size = map.canvas.width;
    const scale = size / (LIMIT * 2);
    const mx = (x) => size / 2 + x * scale;
    const mz = (z) => size / 2 - z * scale;
    map.fillStyle = '#171c32';
    map.fillRect(0, 0, size, size);
    map.fillStyle = '#333e59';
    map.fillRect(mx(-6), 0, 12 * scale, size);
    map.fillRect(0, mz(6), size, 12 * scale);
    map.fillStyle = '#65728c';
    for (const { min, max } of arena.boxes) {
      map.fillRect(mx(min.x), mz(max.z), (max.x - min.x) * scale, (max.z - min.z) * scale);
    }
    map.beginPath();
    map.rect(0, 0, size, size);
    map.moveTo(mx(storm.center.x + storm.radius), mz(storm.center.z));
    map.arc(mx(storm.center.x), mz(storm.center.z), storm.radius * scale, 0, Math.PI * 2);
    map.fillStyle = '#8542bc60';
    map.fill('evenodd');
    map.beginPath();
    map.arc(mx(storm.center.x), mz(storm.center.z), storm.radius * scale, 0, Math.PI * 2);
    map.strokeStyle = '#d8adff';
    map.lineWidth = 2;
    map.stroke();
    if (storm.stage < STORM_RADII.length - 1) {
      map.beginPath();
      map.arc(mx(storm.end.x), mz(storm.end.z), STORM_RADII[storm.stage + 1] * scale, 0, Math.PI * 2);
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

  const stormWait = () => storm.stage === 0 ? 26 : 14;
  const stormClose = () => storm.stage < 2 ? 27 : 18;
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
    arena.ring.scaling.set(storm.radius, 1, storm.radius);
    arena.wall.scaling.set(storm.radius, 1, storm.radius);
    for (const mesh of [arena.ring, arena.wall]) {
      mesh.position.x = storm.center.x;
      mesh.position.z = storm.center.z;
      mesh.setEnabled(storm.radius > .1);
    }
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
    storm.end.set(0, 0, 0);
    for (let i = 0; i < 6; i++) {
      const x = Math.random() * 36 - 18;
      const z = Math.random() * 36 - 18;
      if (openGround(x, z)) {
        storm.end.set(x, 0, z);
        break;
      }
    }
    drawStorm();
    const offset = Math.random() * Math.PI * 2;
    for (const [i, contestant] of contestants.entries()) {
      const angle = offset + i * Math.PI * 2 / contestants.length;
      const x = Math.sin(angle) * 103;
      const z = Math.cos(angle) * 103;
      contestant.pos.set(x, i === 0 ? 32 : 0, z);
      if (!openGround(x, z)) contestant.pos.set(x * 1.10, contestant.pos.y, z * 1.10);
      contestant.hp = 100;
      contestant.shield = i === 0 ? 0 : 20;
      contestant.cooldown = 0;
      contestant.stride = 0;
      contestant.root.rotation.y = angle + Math.PI;
      contestant.root.setEnabled(true);
      if (i > 0) {
        contestant.gun = 'pulse';
        contestant.scanTime = 0;
        contestant.target = null;
        contestant.detour = i % 2 ? 1 : -1;
        contestant.roam = null;
      }
    }
    for (const [x, z] of DISTRICTS) {
      addLoot('smg', x - 21, z);
      addLoot('rail', x + 22, z + 5);
      addLoot('ammo', x + 8, z - 18);
      addLoot('shield', x, z + 13);
      addLoot('health', x - 5, z - 4);
    }
    for (const [x, z] of [[-8, -8], [8, 8], [-29, 22], [28, -24], [3, 62], [3, -67], [-64, 4], [64, 4]]) {
      addLoot(x % 2 === 0 ? 'shield' : 'health', x, z);
    }
    const launch = player.pos.scale(.78);
    if (openGround(launch.x, launch.z)) addLoot(choose(['smg', 'rail']), launch.x, launch.z);
    yaw = offset + Math.PI;
    pitch = -.28;
    el('royale-panel').hidden = true;
    hud.inert = false;
    hud.hidden = false;
    setNotice('Steer toward a glowing supply cache', 4.4);
    updateCamera();
    updateHud();
  }

  function surfaceAt(pos) {
    let height = 0;
    for (const { min, max } of arena.boxes) {
      if (pos.x > min.x - .46 && pos.x < max.x + .46 && pos.z > min.z - .46 && pos.z < max.z + .46
          && pos.y >= max.y - .05) {
        height = Math.max(height, max.y);
      }
    }
    return height;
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
      player.pos.y = Math.max(ground, 32 * (1 - dropTime / 4.15));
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
      item.mesh.position.y = .73 + Math.sin(matchTime * 3 + item.mesh.position.x) * .17;
      for (const contestant of contestants) {
        if (contestant.hp > 0 && contestant.pos.y < 1.25 && distance(contestant.pos, item.mesh.position) < 1.85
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
    const mesh = arena.box('round-trail', midpoint.x, midpoint.y, midpoint.z, .034, .034, length, material);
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
    const sightFraction = obstruction(arena.boxes, camera.position, sightEnd);
    const { hit, point } = aimAtRival(camera.position, dir, rayLength * sightFraction);
    const shotFraction = obstruction(arena.boxes, from, point);
    tracer(from, B.Vector3.Lerp(from, point, shotFraction), arena.playerTracer);
    if (hit && shotFraction === 1 && B.Vector3.Distance(from, point) <= gun.range) {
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
      if (gap >= best || obstruction(arena.boxes, from, chest(other)) < 1) continue;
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
    const target = bot.target?.hp > 0 ? bot.target : null;
    const leavingStorm = stormOutside(bot);
    const destination = leavingStorm || !target ? bot.roam : target.pos;
    const gap = distance(bot.pos, destination);
    const angle = Math.atan2(destination.x - bot.pos.x, destination.z - bot.pos.z);
    const chase = leavingStorm || !target || gap > 15;
    const pace = (leavingStorm ? 8.0 : 5.7) * dt;
    const heading = chase ? angle : angle + bot.detour * Math.PI * .52;
    if (gap > .5 && move(bot, Math.sin(heading) * pace, Math.cos(heading) * pace) < pace * .35) {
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
    if (obstruction(arena.boxes, from, to) < 1) return;
    bot.cooldown = .55 + Math.random() * .70;
    const accuracy = target === player ? .48 : .76;
    if (Math.random() < accuracy) {
      tracer(from, to, arena.botTracer);
      damage(target, bot.gun === 'rail' ? 20 : 12, bot);
    } else {
      const miss = to.add(V(2 - Math.random() * 4, -.8, 2 - Math.random() * 4));
      tracer(from, B.Vector3.Lerp(from, miss, obstruction(arena.boxes, from, miss)), arena.botTracer);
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

  el('royale-pause').addEventListener('click', pauseMatch);
  el('royale-deploy').addEventListener('click', () => {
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
    if (paused && !event.repeat && (event.code === 'Escape' || event.code === 'KeyP')) {
      event.preventDefault();
      resumeMatch();
      return;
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
  document.addEventListener('pointerlockerror', () => { canLock = false; });
  let locked = false;
  document.addEventListener('pointerlockchange', () => {
    const wasLocked = locked;
    locked = document.pointerLockElement === canvas;
    if (wasLocked && !locked) {
      firing = false;
      aimPointer = null;
      pauseMatch();
    }
  });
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
    if (movePointer !== event.pointerId) return;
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
    if (movePointer !== event.pointerId) return;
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
  const deploy = el('royale-deploy');
  deploy.disabled = false;
  deploy.textContent = 'Deploy';
  engine.runRenderLoop(() => {
    let remaining = Math.min(engine.getDeltaTime() / 1000, .20);
    while (remaining > 0 && active()) {
      const step = Math.min(remaining, .04);
      tick(step);
      remaining -= step;
    }
    scene.render();
  });
}
