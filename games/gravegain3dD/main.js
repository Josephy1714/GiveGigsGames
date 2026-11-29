// GraveGain3dD: Earth Civilian Simulator — Futuristic Washington, D.C.
// Built on the GraveGain3dC Babylon.js 9.37.0 Engine
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import {
  WORLD_BOUNDS, DISTRICTS, LANDMARKS, GARAGES, KIOSKS, MISSIONS, LORE_SHARDS, getDistrictAt
} from './city-data.js';
import { buildFuturisticDC } from './city-builder.js';
import { createVehicleManager, MIN_BOOST_HULL } from './vehicles.js';
import { createCharacterManager } from './characters.js';
import { createAudioEngine } from './audio.js';
import { createMinimap } from './minimap.js';
import { createWorldSystems } from './world-systems.js';
import { createAtmosphericSky, configurePostProcessing } from './graphics-upgrade.js';

const MAX_PLAYER_HP = 100;
const HEALTH_REGEN_DELAY = 5;
const HEALTH_REGEN_PER_SECOND = 12;
const MAX_STAMINA = 100;
const STAMINA_DRAIN_PER_SECOND = 22;
const STAMINA_REGEN_PER_SECOND = 18;
const GAME_VERSION = '1.0.0-phase1';
const GAME_YEAR = 2847;

const SAVE_KEY = 'gravegain3dd_dc_save_v1';

const WEAPONS = [
  { name: 'KINETIC FIST', damage: 28, cooldown: 0.36, range: 3.6, speed: 0, pellets: 1, spread: 0, melee: true, color: [0.4, 0.9, 1.0], ammo: Infinity, recoil: 0.025, shake: 0.14, bloom: 0.45 },
  { name: 'PULSE PISTOL', damage: 34, cooldown: 0.26, range: 65, speed: 95, pellets: 1, spread: 0.015, color: [0.15, 0.9, 1.0], ammo: Infinity, recoil: 0.022, shake: 0.12, bloom: 0.38 },
  { name: 'STREET SMG', damage: 18, cooldown: 0.095, range: 58, speed: 90, pellets: 1, spread: 0.055, color: [1.0, 0.82, 0.2], ammo: 180, recoil: 0.014, shake: 0.09, bloom: 0.28 },
  { name: 'RIOT SHOTGUN', damage: 17, cooldown: 0.56, range: 34, speed: 82, pellets: 5, spread: 0.11, color: [1.0, 0.45, 0.12], ammo: 42, recoil: 0.062, shake: 0.34, bloom: 0.85 },
  { name: 'RAIL CARBINE', damage: 78, cooldown: 0.72, range: 115, speed: 155, pellets: 1, spread: 0.004, color: [0.85, 0.32, 1.0], ammo: 24, recoil: 0.052, shake: 0.30, bloom: 0.65 },
  { name: "BUBBLE BLASTER", damage: 18, cooldown: 0.3, range: 34, speed: 31, pellets: 1, spread: 0.014, color: [0.28,0.92,1], ammo: 90, resupply: 120, recoil: 0.024, shake: 0.15, bloom: 0.55, size: 2.7 },
  { name: "DISCO STAR", damage: 13, cooldown: 0.43, range: 49, speed: 76, pellets: 6, spread: 0.13, color: [0.93,0.24,1], ammo: 65, resupply: 85, recoil: 0.024, shake: 0.15, bloom: 0.55, rainbow: true },
  { name: "BOOMERANG BEAM", damage: 46, cooldown: 0.53, range: 67, speed: 55, pellets: 1, spread: 0.01, color: [0.35,1,0.38], ammo: 45, resupply: 60, recoil: 0.024, shake: 0.15, bloom: 0.55, curve: 0.92 },
  { name: "POGO POPPER", damage: 28, cooldown: 0.38, range: 52, speed: 66, pellets: 1, spread: 0.018, color: [1,0.47,0.12], ammo: 70, resupply: 90, recoil: 0.024, shake: 0.15, bloom: 0.55, bounces: 2 },
  { name: "CONFETTI CANNON", damage: 6, cooldown: 0.64, range: 24, speed: 62, pellets: 13, spread: 0.33, color: [1,0.73,0.2], ammo: 40, resupply: 55, recoil: 0.024, shake: 0.15, bloom: 0.55, rainbow: true, confetti: true },
  { name: "MOONBALL LAUNCHER", damage: 24, cooldown: 0.75, range: 56, speed: 37, pellets: 1, spread: 0.02, color: [0.68,0.61,1], ammo: 30, resupply: 42, recoil: 0.024, shake: 0.15, bloom: 0.55, lob: true, splash: true },
  { name: "GLITCH GLITTER", damage: 15, cooldown: 0.13, range: 46, speed: 71, pellets: 1, spread: 0.01, color: [0.99,0.22,0.65], ammo: 105, resupply: 145, recoil: 0.024, shake: 0.15, bloom: 0.55, wave: true },
];

const PARTY_COLORS = [[1, 0.23, 0.52], [0.22, 0.88, 1], [1, 0.78, 0.16], [0.35, 1, 0.44]];

const TAXI_SPOTS = [
  { name: 'Lincoln Cyber-Memorial', x: -124, z: 14 },
  { name: 'Neo-Capitol Plaza', x: 124, z: 16 },
  { name: 'White House South Gate', x: -17, z: 42 },
  { name: 'K Street Metro Hub', x: 22, z: 118 },
  { name: 'Georgetown Canal Pier', x: -146, z: 78 },
  { name: 'Tidal Basin Blossoms', x: -46, z: -42 },
  { name: 'LuckyStarShip420 Pad', x: 124, z: -136 },
  { name: 'Union Tech Market', x: 96, z: 42 }
];

// ---- DOM References ----
const canvas = document.getElementById('renderCanvas');
const overlay = document.getElementById('overlay');
const hud = document.getElementById('hud');
const mapModal = document.getElementById('map-modal');
const miniCanvas = document.getElementById('minimap-canvas');
const fullMapCanvas = document.getElementById('fullmap-canvas');

const ui = {
  district: document.getElementById('district-name'),
  districtSub: document.getElementById('district-sub'),
  clock: document.getElementById('game-clock'),
  stars: document.getElementById('wanted-stars'),
  cash: document.getElementById('cash-val'),
  shards: document.getElementById('shards-val'),
  hpVal: document.getElementById('hp-val'),
  hpBar: document.getElementById('hp-bar'),
  armorVal: document.getElementById('armor-val'),
  armorBar: document.getElementById('armor-bar'),
  weaponName: document.getElementById('weapon-name'),
  weaponAmmo: document.getElementById('weapon-ammo'),
  vehiclePanel: document.getElementById('vehicle-panel'),
  vehName: document.getElementById('veh-name'),
  vehSpeed: document.getElementById('veh-speed'),
  vehAlt: document.getElementById('veh-alt'),
  vehFlightHint: document.getElementById('veh-flight-hint'),
  vehBoost: document.getElementById('veh-boost'),
  vehHp: document.getElementById('veh-hp'),
  gpsInstruction: document.getElementById('gps-instruction'),
  vehBoostLabel: document.getElementById('veh-boost-label'),
  radioName: document.getElementById('radio-name'),
  btnFlyUp: document.getElementById('btn-fly-up'),
  btnFlyDown: document.getElementById('btn-fly-down'),
  missionTitle: document.getElementById('mission-title'),
  missionText: document.getElementById('mission-text'),
  interactPrompt: document.getElementById('interact-prompt'),
  banner: document.getElementById('event-banner'),
  crosshair: document.getElementById('crosshair'),
  aim: document.getElementById('btn-aim'),
  hitmarker: document.getElementById('hitmarker'),
  fxVignette: document.getElementById('fx-vignette'),
  speedLines: document.getElementById('speed-lines'),
  cashDelta: document.getElementById('cash-delta'),
  weaponCard: document.querySelector('.weapon-card'),
  missionList: document.getElementById('mission-log-list'),
  loreList: document.getElementById('lore-codex-list'),
  toastStack: document.getElementById('toast-stack'),
  compass: document.getElementById('hud-compass'),
  mobileMissionPill: document.getElementById('mobile-mission-pill'),
  mobileMissionTitle: document.getElementById('mobile-mission-title'),
  mobileObjective: document.getElementById('mobile-objective'),
  btnWeapon: document.getElementById('btn-weapon')
};

// ---- Babylon.js Engine & Scene (Exact GraveGain 3dC Setup) ----
const engine = new BABYLON.Engine(canvas, true, {
  preserveDrawingBuffer: false,
  stencil: false,
  powerPreference: 'high-performance'
});
const renderScales = [1, 1.18, 1.4, 1.67];
let renderScaleIndex = 0;
let renderWindowTime = 0;
let renderWindowFrames = 0;
let slowWindows = 0;
let fastWindows = 0;

function resetRenderTiming() {
  renderWindowTime = 0;
  renderWindowFrames = 0;
  slowWindows = 0;
  fastWindows = 0;
}

function sampleRenderTiming(seconds) {
  if (seconds <= 0) return;
  renderWindowTime += Math.min(seconds, 0.15);
  renderWindowFrames++;
  if (renderWindowTime < 0.85 || renderWindowFrames < 8) return;

  const mean = renderWindowTime / renderWindowFrames;
  renderWindowTime = 0;
  renderWindowFrames = 0;
  slowWindows = mean > 0.028 ? slowWindows + 1 : 0;
  fastWindows = mean < 0.019 ? fastWindows + 1 : 0;

  let next = renderScaleIndex;
  if (slowWindows >= 2) next = Math.min(renderScaleIndex + 1, renderScales.length - 1);
  if (fastWindows >= 5) next = Math.max(renderScaleIndex - 1, 0);
  if (next === renderScaleIndex) return;
  renderScaleIndex = next;
  engine.setHardwareScalingLevel(renderScales[next]);
  worldSys.setRainDetail(next);
  resetRenderTiming();
}

let graphicsLost = false;
const scene = new BABYLON.Scene(engine);
scene.skipPointerMovePicking = true;
scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
configurePostProcessing(scene);

const glow = new BABYLON.GlowLayer('dc-glow', scene, { mainTextureRatio: 0.4, blurKernelSize: 32 });
glow.intensity = 0.58;

const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
hemi.diffuse = new BABYLON.Color3(0.84, 0.91, 1.0);
hemi.groundColor = new BABYLON.Color3(0.14, 0.16, 0.28);
const dirLight = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(-0.4, -1, -0.3), scene);
dirLight.diffuse = new BABYLON.Color3(1.0, 0.94, 0.82);
dirLight.specular = new BABYLON.Color3(0.95, 0.96, 1.0);

const camera = new BABYLON.UniversalCamera('gtaCam', new BABYLON.Vector3(-25, 16, 48), scene);
camera.minZ = 0.2;
camera.maxZ = 950;
camera.fov = 1.02;

const chasePosition = new BABYLON.Vector3();
let chaseSubject = null;
let chaseDistance = 0;
const vehicleLook = { yaw: 0, pitch: 0, idle: 0 };

function turnVehicleCamera(yaw, pitch) {
  const angle = vehicleLook.yaw + yaw;
  vehicleLook.yaw = Math.atan2(Math.sin(angle), Math.cos(angle));
  vehicleLook.pitch = Math.max(-0.45, Math.min(0.62, vehicleLook.pitch + pitch));
  vehicleLook.idle = 0;
}

function updateChaseCamera(subject, anchor, desired, dt, followRate) {
  const changedSubject = chaseSubject !== subject;
  if (changedSubject) {
    chaseSubject = subject;
    chasePosition.copyFrom(desired);
  } else {
    BABYLON.Vector3.LerpToRef(chasePosition, desired, 1 - Math.exp(-dt * followRate), chasePosition);
  }

  const clearPosition = city.raycastOcclusion(anchor, chasePosition);
  const clearDistance = BABYLON.Vector3.Distance(anchor, clearPosition);
  // Pull in immediately to keep the view clear, then ease back out as space opens up.
  chaseDistance = changedSubject || clearDistance < chaseDistance
    ? clearDistance
    : chaseDistance + (clearDistance - chaseDistance) * (1 - Math.exp(-dt * 7));
  BABYLON.Vector3.LerpToRef(anchor, clearPosition, clearDistance > 0 ? chaseDistance / clearDistance : 1, camera.position);
}


// ---- Build Futuristic Washington, D.C. World ----
const city = buildFuturisticDC(scene);
const vehicleMgr = createVehicleManager(scene, city);
const charMgr = createCharacterManager(scene, city);
const audio = createAudioEngine();
const minimap = createMinimap(miniCanvas, fullMapCanvas);
const worldSys = createWorldSystems(scene, city);
const skySys = createAtmosphericSky(scene);

// 3D Waypoint Beacon Pillar (visible across the DC skyline!)
const beaconMat = new BABYLON.StandardMaterial('beacon-mat', scene);
beaconMat.diffuseColor = new BABYLON.Color3(1, 0.85, 0.15);
beaconMat.emissiveColor = new BABYLON.Color3(1, 0.82, 0.12);
beaconMat.alpha = 0.42;
const beaconMesh = BABYLON.MeshBuilder.CreateCylinder('mission-beacon', { diameter: 2.8, height: 68, tessellation: 14 }, scene);
beaconMesh.material = beaconMat;
beaconMesh.isPickable = false;
beaconMesh.setEnabled(false);

const taxiBay = new BABYLON.TransformNode('taxi-stop-bay', scene);
const taxiBayMat = new BABYLON.StandardMaterial('taxi-stop-marker', scene);
taxiBayMat.disableLighting = true;
taxiBayMat.emissiveColor = new BABYLON.Color3(1, 0.70, 0.14);
const taxiBayRing = BABYLON.MeshBuilder.CreateTorus('taxi-stop-ring', {
  diameter: 9.5, thickness: 0.16, tessellation: 48
}, scene);
taxiBayRing.parent = taxiBay;
taxiBayRing.material = taxiBayMat;
taxiBayRing.isPickable = false;
const taxiBayPips = [];
for (let i = 0; i < 8; i++) {
  const angle = i / 8 * Math.PI * 2;
  const pip = BABYLON.MeshBuilder.CreateBox('taxi-stop-pip-' + i, { width: 0.95, height: 0.04, depth: 0.22 }, scene);
  pip.parent = taxiBay;
  pip.position.set(Math.sin(angle) * 4.05, 0.01, Math.cos(angle) * 4.05);
  pip.rotation.y = angle;
  pip.isPickable = false;
  pip.material = taxiBayMat;
  taxiBayPips.push(pip);
}
taxiBay.setEnabled(false);
let shownTaxiSpot = null;

function updateTaxiBay(job) {
  if (!job) {
    if (shownTaxiSpot) taxiBay.setEnabled(false);
    shownTaxiSpot = null;
    return;
  }
  if (shownTaxiSpot !== job.spot) {
    shownTaxiSpot = job.spot;
    const { x, z } = job.spot;
    taxiBay.position.set(x, city.getSurfaceHeight(x, z, 2.8, 0.55) + 0.2, z);
    taxiBay.setEnabled(true);
  }
  if (job.pickup) taxiBayMat.emissiveColor.set(1, 0.70, 0.14);
  else taxiBayMat.emissiveColor.set(0.18, 1, 0.54);
  const holdDuration = job.passengerApproaching ? 3.2 : 0.85;
  const filled = Math.floor(Math.min(job.stopTime / holdDuration, 1) * taxiBayPips.length);
  for (let i = 0; i < taxiBayPips.length; i++) taxiBayPips[i].setEnabled(i < filled);
}

const raceGate = new BABYLON.TransformNode('race-gate', scene);
const raceGateMat = new BABYLON.StandardMaterial('race-gate-light', scene);
raceGateMat.disableLighting = true;
raceGateMat.emissiveColor = new BABYLON.Color3(0.22, 0.85, 1);
const raceGateParts = [
  ['left', -6.5, 2.3, 0.3, 4.6, 0.44],
  ['right', 6.5, 2.3, 0.3, 4.6, 0.44],
  ['header', 0, 4.6, 13.3, 0.28, 0.44]
];
for (const [label, x, y, width, height, depth] of raceGateParts) {
  const part = BABYLON.MeshBuilder.CreateBox('race-gate-' + label, { width, height, depth }, scene);
  part.parent = raceGate;
  part.position.set(x, y, 0);
  part.material = raceGateMat;
  part.isPickable = false;
}
raceGate.setEnabled(false);

function getRaceGateHeading(objective) {
  const mission = MISSIONS[state.activeMissionIdx];
  if (objective.step.type === 'race_start') {
    const next = mission.steps[0];
    return Math.atan2(next.x - objective.x, next.z - objective.z);
  }
  const previous = state.missionStep > 0
    ? mission.steps[state.missionStep - 1]
    : { x: mission.startX, z: mission.startZ };
  return Math.atan2(objective.x - previous.x, objective.z - previous.z);
}

function isAtRaceGate(objective, heading, pos) {
  const dx = pos.x - objective.x;
  const dz = pos.z - objective.z;
  const forwardX = Math.sin(heading);
  const forwardZ = Math.cos(heading);
  return Math.abs(dx * forwardX + dz * forwardZ) < 4.2 &&
    Math.abs(dx * forwardZ - dz * forwardX) < 6.5;
}


// Projectile Pool (per-color source meshes because Babylon InstancedMesh shares its source's material!)
const projSrcCache = new Map();
function getProjSrc(rgb) {
  const k = rgb.join(',');
  if (!projSrcCache.has(k)) {
    const m = new BABYLON.StandardMaterial('pm-' + k, scene);
    m.diffuseColor = new BABYLON.Color3(...rgb);
    m.emissiveColor = new BABYLON.Color3(...rgb);
    const src = BABYLON.MeshBuilder.CreateSphere('proj-src-' + k, { diameter: 0.36, segments: 6 }, scene);
    src.material = m;
    src.isVisible = false;
    src.isPickable = false;
    projSrcCache.set(k, src);
  }
  return projSrcCache.get(k);
}
const projectiles = [];

// ---- Persistent Player State ----
const state = {
  started: false,
  mapOpen: false,
  firstPerson: false,
  time: 0,
  dayPhase: 0.38, // Starts in crisp late-afternoon transitioning into glowing neon sunset!
  cash: 450,
  hp: MAX_PLAYER_HP,
  healthRegenDelay: 0,
  armor: 50,
  stamina: MAX_STAMINA,
  isSprinting: false,
  wanted: 0,
  wantedCooldown: 0,
  weaponIdx: 1,
  fireCd: 0,
  bloodDecalCount: 0,
  activeRagdolls: 0,
  dialogueOpen: false,
  activeNpcName: '',
  playerPos: new BABYLON.Vector3(-12, 0.12, 22), // Start on the National Mall facing the Washington Spire & parked cars!
  playerVel: new BABYLON.Vector3(0, 0, 0),
  playerYaw: Math.PI * 0.15,
  playerPitch: 0.18,
  playerGrounded: true,
  playerVehicle: null,
  activeMissionIdx: 0,
  missionStep: 0,
  raceElapsed: null,
  raceBest: null,
  completedMissions: [],
  collectedShards: [],
  taxiJob: null,
  customWaypoint: null, // { x, z }
  bannerTimer: 0,
  lastDistrictId: '',
  garageCooldown: 0,
  smokeTimer: 0
};

function loadSave() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!raw) return;
    if (Number.isFinite(raw.raceBest) && raw.raceBest > 0) state.raceBest = raw.raceBest;
    if (typeof raw.cash === 'number') state.cash = raw.cash;
    if (Array.isArray(raw.completedMissions)) state.completedMissions = raw.completedMissions;
    if (Array.isArray(raw.collectedShards)) {
      state.collectedShards = raw.collectedShards;
      for (const item of city.shardMeshes) {
        if (state.collectedShards.includes(item.data.id)) {
          item.collected = true;
          item.mesh.setEnabled(false);
        }
      }
    }
    if (raw.activeMissionIdx === -1) {
      state.activeMissionIdx = -1;
    } else if (Number.isInteger(raw.activeMissionIdx) && raw.activeMissionIdx >= 0 && raw.activeMissionIdx < MISSIONS.length) {
      state.activeMissionIdx = raw.activeMissionIdx;
      const count = MISSIONS[state.activeMissionIdx].steps.length;
      if (Number.isInteger(raw.missionStep) && raw.missionStep >= 0 && raw.missionStep < count) state.missionStep = raw.missionStep;
      if (MISSIONS[state.activeMissionIdx].steps[0].type === 'checkpoint') {
        if (Number.isFinite(raw.raceElapsed) && raw.raceElapsed >= 0) state.raceElapsed = raw.raceElapsed;
        else state.missionStep = 0;
      }
      if (MISSIONS[state.activeMissionIdx].steps[state.missionStep].type === 'lose_wanted' && Number.isInteger(raw.missionWanted)) {
        state.wanted = Math.max(0, Math.min(5, raw.missionWanted));
        state.wantedCooldown = state.wanted > 0 ? 22 : 0;
      }
    }
  } catch { /* ignore */ }
}

function saveProgress() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      cash: state.cash,
      completedMissions: state.completedMissions,
      collectedShards: state.collectedShards,
      activeMissionIdx: state.activeMissionIdx,
      missionStep: state.missionStep,
      raceElapsed: state.raceElapsed,
      raceBest: state.raceBest,
      missionWanted: MISSIONS[state.activeMissionIdx]?.steps[state.missionStep]?.type === 'lose_wanted' ? state.wanted : 0
    }));
  } catch { /* ignore */ }
}
loadSave();
window.addEventListener('pagehide', () => { if (state.raceElapsed !== null) saveProgress(); });

// ---- Gamefeel State & Helpers ----
const feel = {
  trauma: 0,
  hitStop: 0,
  recoilPitch: 0,
  chBloom: 0,
  camFov: 1.02,
  camRoll: 0,
  coyoteTimer: 0,
  jumpBufferTimer: 0,
  traversal: null,
  wasJumpHeld: false,
  bobPhase: 0,
  landDip: 0,
  onFootVx: 0,
  onFootVz: 0,
  vignetteTimer: 0,
  vignetteType: '',
  driftFxTimer: 0,
  wasBoosting: false
};

function addTrauma(amount) {
  feel.trauma = Math.min(1, feel.trauma + amount);
}

function triggerHitStop(sec) {
  feel.hitStop = Math.max(feel.hitStop, sec);
}

function triggerHitmarker(isKill = false) {
  audio.playHitMarker(isKill);
  if (!ui.hitmarker) return;
  ui.hitmarker.classList.remove('show', 'kill');
  void ui.hitmarker.offsetWidth;
  ui.hitmarker.classList.add('show');
  if (isKill) ui.hitmarker.classList.add('kill');
}

function flashVignette(type, dur = 0.24) {
  feel.vignetteType = type;
  feel.vignetteTimer = Math.max(feel.vignetteTimer, dur);
  if (ui.fxVignette) {
    ui.fxVignette.className = type;
  }
}

function addCash(amount) {
  if (!amount) return;
  state.cash = Math.max(0, state.cash + amount);
  if (ui.cashDelta) {
    ui.cashDelta.textContent = amount > 0 ? `+₡${amount.toLocaleString()}` : `-₡${Math.abs(amount).toLocaleString()}`;
    ui.cashDelta.style.color = amount > 0 ? '#22c55e' : '#f87171';
    ui.cashDelta.classList.remove('pop');
    void ui.cashDelta.offsetWidth;
    ui.cashDelta.classList.add('pop');
  }
}

function selectWeapon(idx, silent = false) {
  state.weaponIdx = (idx + WEAPONS.length) % WEAPONS.length;
  const w = WEAPONS[state.weaponIdx];
  charMgr.setPlayerWeaponVisual(state.weaponIdx, w.color);
  if (ui.crosshair) {
    const cssRgb = `rgb(${Math.round(w.color[0] * 255)}, ${Math.round(w.color[1] * 255)}, ${Math.round(w.color[2] * 255)})`;
    ui.crosshair.style.setProperty('--ch-color', cssRgb);
  }
  if (!silent) {
    audio.playWeaponSwitch();
    if (ui.weaponCard) {
      ui.weaponCard.classList.remove('pop');
      void ui.weaponCard.offsetWidth;
      ui.weaponCard.classList.add('pop');
      setTimeout(() => ui.weaponCard?.classList.remove('pop'), 150);
    }
  }
}
selectWeapon(state.weaponIdx, true);

// ---- Banner Helper ----
function showBanner(text, color = '#38bdf8', duration = 3.2) {
  ui.banner.textContent = text;
  ui.banner.style.color = color;
  ui.banner.classList.remove('hidden');
  ui.banner.style.animation = 'none';
  void ui.banner.offsetWidth;
  ui.banner.style.animation = '';
  state.bannerTimer = duration;
  pushToast(text, color);
}

function pushToast(text, color = '#38bdf8') {
  if (!ui.toastStack) return;
  const item = document.createElement('div');
  item.className = 'toast-item';
  item.dataset.toast = '1';
  item.style.borderColor = color;
  item.textContent = text;
  ui.toastStack.prepend(item);
  while (ui.toastStack.children.length > 4) ui.toastStack.lastChild.remove();
  setTimeout(() => item.remove(), 3200);
}

function missionStepLabel() {
  if (state.taxiJob) return state.taxiJob.pickup ? 'taxi-pickup' : 'taxi-dropoff';
  if (state.activeMissionIdx < 0) return 'free-roam';
  const mission = MISSIONS[state.activeMissionIdx];
  if (!mission) return 'free-roam';
  const step = mission.steps[state.missionStep];
  if (!step) return `${mission.id}-complete`;
  return `${mission.id}-step-${state.missionStep}-${step.type}`;
}

function getTelemetrySnapshot() {
  const district = getDistrictAt(state.playerPos.x, state.playerPos.z) || DISTRICTS[0];
  const weapon = WEAPONS[state.weaponIdx];
  return {
    version: GAME_VERSION,
    year: GAME_YEAR,
    mode: state.playerVehicle ? 'driving' : 'onfoot',
    playerPos: {
      x: state.playerPos.x,
      y: state.playerPos.y,
      z: state.playerPos.z
    },
    playerYaw: state.playerYaw,
    hp: Math.round(state.hp),
    armor: Math.round(state.armor),
    stamina: Math.round(state.stamina),
    isSprinting: !!state.isSprinting,
    isVaulting: !!feel.traversal,
    wanted: state.wanted,
    activeDistrict: district.name,
    activeBiome: district.id,
    missionStep: missionStepLabel(),
    campaignMissionIndex: state.activeMissionIdx < 0 ? 0 : Math.min(2, state.activeMissionIdx),
    campaignCompleted: state.completedMissions.includes('m1')
      && state.completedMissions.includes('m2')
      && state.completedMissions.includes('m3'),
    dialogueOpen: !!state.dialogueOpen,
    activeNpcName: state.activeNpcName || '',
    rampTruckCount: 0,
    bloodDecalCount: state.bloodDecalCount,
    activeRagdolls: state.activeRagdolls,
    weaponIdx: state.weaponIdx,
    weaponName: weapon?.name || '',
    weaponAmmo: Number.isFinite(weapon?.ammo) ? weapon.ammo : null,
    cash: state.cash,
    completedMissions: [...state.completedMissions],
    started: state.started
  };
}

window.GraveGainGame = getTelemetrySnapshot;
window.GraveGainGame.fire = (opts = {}) => {
  if (opts && opts.force) state.fireCd = 0;
  fireWeapon();
};
window.GraveGainGame.selectWeapon = (idx) => selectWeapon(idx);
window.GraveGainGame.buyKiosk = () => buyAtKiosk();
window.GraveGainGame.toggleVehicle = () => toggleVehicle();
window.GraveGainGame.nearestVehicleDist = (opts = {}) => {
  const groundOnly = !!opts.groundOnly;
  let best = null;
  let bestD = 80;
  for (const v of vehicleMgr.vehicles) {
    if (groundOnly && v.spec?.canFly) continue;
    if (Math.abs(v.pos.y - state.playerPos.y) > 4.5) continue;
    const d = Math.hypot(v.pos.x - state.playerPos.x, v.pos.z - state.playerPos.z);
    if (d < bestD) {
      bestD = d;
      best = v;
    }
  }
  if (!best) return null;
  return {
    dist: bestD,
    x: best.pos.x,
    z: best.pos.z,
    name: best.spec?.name || '',
    canFly: !!best.spec?.canFly
  };
};
window.GraveGainGame.grantCash = (amount) => {
  state.cash = Math.max(0, Math.round(Number(amount) || 0));
};
window.GraveGainGame.faceToward = (x, z) => {
  const yaw = Math.atan2(x - state.playerPos.x, z - state.playerPos.z);
  state.playerYaw = yaw;
  if (state.playerVehicle) {
    const v = state.playerVehicle;
    const yawDelta = Math.abs(Math.atan2(Math.sin(yaw - v.rotY), Math.cos(yaw - v.rotY)));
    v.rotY = yaw;
    if (v.root) v.root.rotation.y = yaw;
    // Large snap-steers must realign velocity or the car keeps sliding into curbs/bollards.
    if (yawDelta > 0.28) {
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      const spd = Number.isFinite(v.speed) ? v.speed : 0;
      v.vel.x = fx * spd;
      v.vel.z = fz * spd;
    }
  }
};
window.GraveGainGame.startMission = (idx) => startMission(idx);
window.GraveGainGame.touchJump = () => {
  touchState.jumpPressed = true;
  touchState.ascend = true;
};
window.GraveGainGame.getWeapons = () => WEAPONS.map((w) => ({
  name: w.name,
  ammo: Number.isFinite(w.ammo) ? w.ammo : null,
  resupply: w.resupply || null
}));

function addWanted(stars) {
  const next = Math.min(5, Math.max(state.wanted, stars));
  if (next > state.wanted) {
    state.wanted = next;
    showBanner(`METRO-SEC ALERT · WANTED ${'★'.repeat(state.wanted)}`, '#f87171', 2.6);
  }
  state.wantedCooldown = 22;
}

function bumpWanted() {
  state.wanted = Math.min(5, state.wanted + 1);
  state.wantedCooldown = 22;
  showBanner(`METRO-SEC ALERT · WANTED ${'★'.repeat(state.wanted)}`, '#f87171', 2.4);
}

// ---- Active Waypoint Resolver ----
function getFlightInstruction(waypoint, vehicle) {
  if (!waypoint || !vehicle?.spec.canFly) return null;
  const dx = waypoint.x - vehicle.pos.x;
  const dz = waypoint.z - vehicle.pos.z;
  const distance = Math.hypot(dx, dz);
  const surface = city.getSurfaceHeight(waypoint.x, waypoint.z, 2.8, 0.3);
  const aboveDestination = vehicle.pos.y - surface;
  if (distance < 22 && aboveDestination > 5) {
    return { action: 'Descend to destination', distance: aboveDestination - 1 };
  }
  if (distance < 12) return { action: 'Destination ahead', distance };
  const lookAhead = Math.min(distance, 48);
  const start = new BABYLON.Vector3(vehicle.pos.x, vehicle.pos.y + 0.5, vehicle.pos.z);
  const ahead = new BABYLON.Vector3(start.x + dx / distance * lookAhead, start.y, start.z + dz / distance * lookAhead);
  const clear = city.raycastOcclusion(start, ahead, 0.25, false);
  if (BABYLON.Vector3.DistanceSquared(ahead, clear) > 1 && !vehicle.grounded) {
    return { action: 'Climb to clear route', distance: 0 };
  }
  const targetYaw = Math.atan2(dx, dz);
  const delta = targetYaw - vehicle.rotY;
  const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
  const action = Math.abs(turn) > 2.65 ? 'Turn around'
    : Math.abs(turn) < 0.25 ? 'Fly straight' : turn > 0 ? 'Bank right' : 'Bank left';
  return { action, distance };
}

function getActiveWaypoint() {
  if (state.customWaypoint) {
    return {
      x: state.customWaypoint.x,
      z: state.customWaypoint.z,
      color: '#f472b6',
      label: state.customWaypoint.name || 'CUSTOM GPS WAYPOINT',
      custom: true
    };
  }
  return getActiveObjective();
}

function formatRaceTime(seconds) {
  const tenths = Math.floor(seconds * 10);
  return Math.floor(tenths / 600) + ':' + String(Math.floor(tenths / 10) % 60).padStart(2, '0') + '.' + tenths % 10;
}

function getActiveObjective() {
  if (state.taxiJob) {
    return {
      x: state.taxiJob.spot.x,
      z: state.taxiJob.spot.z,
      color: '#facc15',
      label: state.taxiJob.pickup ? `TAXI PICKUP: ${state.taxiJob.spot.name}` : `TAXI DROP-OFF: ${state.taxiJob.spot.name}`
    };
  }
  if (state.activeMissionIdx >= 0 && state.activeMissionIdx < MISSIONS.length) {
    const m = MISSIONS[state.activeMissionIdx];
    if (m.steps[0].type === 'checkpoint' && state.raceElapsed === null) {
      const step = { type: 'race_start', radius: 12, prompt: 'Take a ground vehicle to the starting gate. The timer starts when you enter.' };
      return { x: m.startX, z: m.startZ, color: '#facc15', label: m.title, step };
    }
    const step = m.steps[state.missionStep];
    if (step) {
      return { x: step.x, z: step.z, color: '#38bdf8', label: m.title, step };
    }
  }
  return null;
}

function startMission(idx) {
  if (idx < 0 || idx >= MISSIONS.length) return;
  state.taxiJob = null;
  state.customWaypoint = null;
  state.activeMissionIdx = idx;
  state.missionStep = 0;
  state.raceElapsed = null;
  saveProgress();
  const m = MISSIONS[idx];
  const action = state.completedMissions.includes(m.id) ? 'GIG REPLAY' : 'GIG STARTED';
  showBanner(`${action}: ${m.title}`, '#38bdf8', 3.4);
  updateMapLists();
}

function toggleTaxiJob() {
  if (!state.playerVehicle) {
    showBanner('GET IN A VEHICLE TO RUN CYBER-CAB FARES', '#facc15', 2.5);
    return;
  }
  if (state.taxiJob) {
    state.taxiJob = null;
    showBanner('CYBER-CAB FARE CANCELLED', '#94a3b8', 2.0);
    return;
  }
  const spot = TAXI_SPOTS[Math.floor(Math.random() * TAXI_SPOTS.length)];
  state.taxiJob = { pickup: true, spot, vehicle: state.playerVehicle, stopTime: 0 };
  showBanner(`CYBER-CAB FARE: PICK UP PASSENGER AT ${spot.name.toUpperCase()}`, '#facc15', 3.4);
}

// ---- Vehicle Enter / Exit / Hijack ----
function beginTraversal(vx, vz) {
  const length = Math.hypot(vx, vz);
  if (length < 0.01) return false;
  const origin = state.playerPos;
  const obstacle = city.probeVaultOrMantle(origin, { x: vx / length, z: vz / length });
  if (!obstacle) return false;
  const landing = obstacle.landPos.clone();
  landing.y += 0.12;
  const apex = Math.max(origin.y, landing.y, obstacle.obstacleTopY + 0.18);
  const highStart = new BABYLON.Vector3(origin.x, apex + 1.5, origin.z);
  const highEnd = new BABYLON.Vector3(landing.x, apex + 1.5, landing.z);
  if (BABYLON.Vector3.DistanceSquared(highEnd, city.raycastOcclusion(highStart, highEnd, 0.1, false)) > 0.001) return false;
  feel.traversal = {
    origin: origin.clone(), landing, apex, elapsed: 0,
    duration: obstacle.kind === 'mantle' ? 0.52 : 0.43
  };
  feel.jumpBufferTimer = 0;
  feel.coyoteTimer = 0;
  feel.onFootVx = 0;
  feel.onFootVz = 0;
  state.playerGrounded = false;
  state.playerVel.set(0, 0, 0);
  audio.playJump();
  return true;
}

function advanceTraversal(dt) {
  const move = feel.traversal;
  move.elapsed += dt;
  const progress = Math.min(1, move.elapsed / move.duration);
  const across = Math.max(0, Math.min(1, (progress - 0.15) / 0.72));
  const travel = across * across * (3 - 2 * across);
  BABYLON.Vector3.LerpToRef(move.origin, move.landing, travel, state.playerPos);
  if (progress < 0.24) {
    state.playerPos.y = move.origin.y + (move.apex - move.origin.y) * (progress / 0.24);
  } else if (progress < 0.78) {
    state.playerPos.y = move.apex;
  } else {
    state.playerPos.y = move.apex + (move.landing.y - move.apex) * ((progress - 0.78) / 0.22);
  }
  if (progress < 1) return 1.7;
  state.playerPos.copyFrom(move.landing);
  state.playerGrounded = true;
  feel.traversal = null;
  feel.landDip = 0.11;
  audio.playLand(0.65, city.getFootstepSurface(state.playerPos));
  return 0;
}

function toggleVehicle() {
  if (state.playerVehicle) {
    const v = state.playerVehicle;
    if (state.taxiJob?.vehicle === v) {
      state.taxiJob = null;
      showBanner('CYBER-CAB FARE CANCELLED · VEHICLE LEFT', '#94a3b8', 2.5);
    }
    v.driver = null;
    state.playerVehicle = null;
    const exitX = v.pos.x - Math.cos(v.rotY) * 2.6;
    const exitZ = v.pos.z + Math.sin(v.rotY) * 2.6;
    const surfaceY = city.getSurfaceHeight ? city.getSurfaceHeight(exitX, exitZ, v.pos.y, 0.7) : 0;
    const exitY = Math.max(surfaceY + 0.12, v.pos.y - 0.35);
    state.playerPos.set(exitX, exitY, exitZ);
    state.playerVel.set(0, 0, 0);
    state.playerGrounded = exitY <= surfaceY + 0.25;
    city.resolveCircleCollision(state.playerPos, 0.7, 1.8);
    charMgr.playerAvatar.root.setEnabled(!state.firstPerson);
    audio.playCarDoor();
    return;
  }
  const v = vehicleMgr.findNearestVehicle(state.playerPos, 7.2);
  if (!v) return;
  const wasOccupied = v.driver === 'ai' || v.driver === 'police';
  const wasPolice = v.spec.isPolice;
  vehicleLook.yaw = 0;
  vehicleLook.pitch = 0;
  vehicleLook.idle = 0;
  feel.traversal = null;
  v.driver = 'player';
  v.ai = false;
  state.playerVehicle = v;
  charMgr.playerAvatar.root.setEnabled(false);
  audio.playCarDoor();
  if (v.spec.canFly) {
    showBanner(`${v.spec.name.toUpperCase()} · FLIGHT MODE [SPACE ↑ · CTRL/Q ↓]`, '#22d3ee', 3.2);
  } else {
    showBanner(`${v.spec.name.toUpperCase()} · ${audio.getStation().name}`, '#38bdf8', 2.4);
  }
  if (wasPolice) addWanted(2);
  else if (wasOccupied) addWanted(1);
}

let mobileAutoAim = false;
let mobileAimLock = null;

function updateMobileAim() {
  mobileAimLock = null;
  if (mobileAutoAim && !state.playerVehicle) {
    const origin = new BABYLON.Vector3(state.playerPos.x, state.playerPos.y + 1.45, state.playerPos.z);
    const weapon = WEAPONS[state.weaponIdx];
    const range = weapon.melee ? 24 : Math.min(weapon.range, 48);
    function nearestVisible(characters, isPolice) {
      let nearest = null;
      let bestDistance = range;
      for (const character of characters) {
        if (isPolice ? !character.active : character.state === 'down') continue;
        const point = new BABYLON.Vector3(character.pos.x, character.pos.y + 1.1, character.pos.z);
        const distance = BABYLON.Vector3.Distance(origin, point);
        if (distance >= bestDistance || distance < 0.01) continue;
        const clear = city.raycastOcclusion(origin, point, 0.05, false);
        if (BABYLON.Vector3.DistanceSquared(point, clear) > 0.0001) continue;
        nearest = { character, isPolice, point };
        bestDistance = distance;
      }
      return nearest;
    }

    mobileAimLock = nearestVisible(charMgr.cops, true) || nearestVisible(charMgr.civilians, false);
    if (mobileAimLock) {
      const direction = mobileAimLock.point.subtract(origin);
      state.playerYaw = Math.atan2(direction.x, direction.z);
      state.playerPitch = Math.atan2(-direction.y, Math.hypot(direction.x, direction.z));
    }
  }

  const locked = !!mobileAimLock;
  ui.aim?.classList.toggle('is-locked', locked);
  ui.crosshair?.classList.toggle('aim-locked', locked);
  if (ui.aim) {
    const label = locked ? 'LOCKED' : mobileAutoAim ? 'AIM ON' : 'AIM';
    if (ui.aim.textContent !== label) ui.aim.textContent = label;
  }
}

// ---- Weapons & Combat ----
function fireWeapon() {
  if (state.fireCd > 0 || state.playerVehicle) return;
  const w = WEAPONS[state.weaponIdx];
  if (w.ammo <= 0) {
    showBanner('OUT OF AMMO — VISIT AN ORANGE KIOSK', '#f97316', 2.0);
    return;
  }
  state.fireCd = w.cooldown;
  if (Number.isFinite(w.ammo)) w.ammo--;
  // Firing cancels sprint (GTA-style interrupt)
  state.isSprinting = false;
  audio.playWeapon(state.weaponIdx);
  charMgr.alertCivilians(state.playerPos, w.melee ? 10 : 32);

  // Tactile recoil, crosshair bloom, camera shake & avatar attack animation
  feel.recoilPitch = Math.min(0.14, feel.recoilPitch + (w.recoil || 0.02));
  feel.chBloom = Math.min(1.2, feel.chBloom + (w.bloom || 0.35));
  addTrauma(w.shake || 0.12);
  charMgr.triggerPlayerAttackAnim(!!w.melee, (w.recoil || 0.02) * 8);

  const forward = new BABYLON.Vector3(
    Math.sin(state.playerYaw) * Math.cos(state.playerPitch),
    -Math.sin(state.playerPitch),
    Math.cos(state.playerYaw) * Math.cos(state.playerPitch)
  ).normalize();

  if (w.melee) {
    if (mobileAimLock) {
      const { character, isPolice } = mobileAimLock;
      const distance = BABYLON.Vector3.Distance(state.playerPos, character.pos);
      if (distance < w.range) {
        if (isPolice) damageCop(character, w.damage, forward.x, forward.z);
        else damageCivilian(character, w.damage, forward.x, forward.z);
      }
      return;
    }
    // Melee cone check with knockback & hitmarker
    for (const c of charMgr.civilians) {
      if (c.state === 'down') continue;
      const dx = c.pos.x - state.playerPos.x;
      const dz = c.pos.z - state.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < w.range) {
        const nx = dist > 0.01 ? dx / dist : forward.x;
        const nz = dist > 0.01 ? dz / dist : forward.z;
        damageCivilian(c, w.damage, nx, nz);
      }
    }
    for (const cop of charMgr.cops) {
      if (!cop.active) continue;
      const dx = cop.pos.x - state.playerPos.x;
      const dz = cop.pos.z - state.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < w.range) {
        const nx = dist > 0.01 ? dx / dist : forward.x;
        const nz = dist > 0.01 ? dz / dist : forward.z;
        damageCop(cop, w.damage, nx, nz);
      }
    }
    return;
  }

  const muzzlePos = new BABYLON.Vector3(state.playerPos.x, state.playerPos.y + 1.45, state.playerPos.z).add(forward.scale(0.95));
  worldSys.spawnMuzzleFlash(muzzlePos, forward, state.weaponIdx === 3 ? 'fire' : 'cyan');

  for (let p = 0; p < w.pellets; p++) {
    const dir = forward.clone();
    dir.x += (Math.random() - 0.5) * w.spread;
    dir.y += (Math.random() - 0.5) * w.spread;
    dir.z += (Math.random() - 0.5) * w.spread;
    dir.normalize();
    const velocity = dir.scale(w.speed);
    if (w.lob) velocity.y += 11;
    const color = w.rainbow ? PARTY_COLORS[p % PARTY_COLORS.length] : w.color;
    spawnProjectile(
      muzzlePos.clone(),
      velocity,
      w.damage,
      color,
      'player',
      w.range / w.speed,
      w
    );
  }
}

function spawnProjectile(pos, vel, damage, color, owner, life, effect = null) {
  const m = getProjSrc(color).createInstance('p');
  m.position.copyFrom(pos);
  m.isPickable = false;
  const size = effect?.size || 1;
  m.scaling.setAll(size);
  projectiles.push({
    mesh: m, pos: pos.clone(), vel, damage, owner, life, effect, size, age: 0,
    bounces: effect?.bounces || 0, waveX: -vel.z / (effect?.speed || 1), waveZ: vel.x / (effect?.speed || 1)
  });
}

function damageDrone(d, dmg) {
  d.hp -= dmg;
  worldSys.spawnSparks(d.pos, 'cyan', 6);
  const killed = d.hp <= 0;
  triggerHitmarker(killed);
  if (killed) {
    d.active = false;
    d.root.setEnabled(false);
    worldSys.spawnExplosion(d.pos, 1.35);
    audio.playExplosion();
    addTrauma(0.65);
    triggerHitStop(0.035);
    addCash(250);
    showBanner('METRO-SEC PURSUIT DRONE DESTROYED! +₡250', '#facc15', 3.0);
    bumpWanted();
    saveProgress();
  }
}

function damageVehicle(v, dmg) {
  if (!v) return;
  v.hp = Math.max(0, v.hp - dmg);
  if (v.hp <= 0) {
    worldSys.spawnExplosion(v.pos, 1.6);
    audio.playExplosion();
    const dist = BABYLON.Vector3.Distance(v.pos, state.playerPos);
    addTrauma(Math.max(0.25, Math.min(0.85, 1.1 - dist / 45)));
    triggerHitStop(0.042);
    if (v === state.playerVehicle) {
      toggleVehicle();
      damagePlayer(38);
      showBanner('VEHICLE DESTROYED! EJECTED FROM WRECK', '#ef4444', 3.2);
    }
    // Reset destroyed car cleanly onto an avenue / sky lane with full hull so traffic stays rich
    v.hp = v.maxHp;
    v.speed = 0;
    v.vel.set(0, 0, 0);
    v.vy = 0;
    v.boost = 1;
    const respawnY = v.spec.canFly ? (v.driver ? (v.cruiseY || 24) : 0.85) : 0.2;
    v.pos.set(124, respawnY, -38 + (Math.random() - 0.5) * 30);
    v.root.position.copyFrom(v.pos);
    addWanted(Math.max(2, state.wanted));
  }
}

function damageCivilian(c, dmg, dirX = 0, dirZ = 0) {
  c.hp -= dmg;
  c.state = 'flee';
  c.timer = 8;
  worldSys.spawnSparks(new BABYLON.Vector3(c.pos.x, c.pos.y + 1.1, c.pos.z), 'fire', 4);
  charMgr.applyHitFlinch(c, dirX, dirZ, 7.5);
  state.bloodDecalCount += 1;
  const killed = c.hp <= 0;
  triggerHitmarker(killed);
  if (killed) {
    c.state = 'down';
    c.respawnTimer = 15;
    c.rig.root.rotation.x = Math.PI / 2;
    state.activeRagdolls += 1;
    const drop = 35 + Math.floor(Math.random() * 55);
    addCash(drop);
    audio.playCash();
    addTrauma(0.16);
    addWanted(Math.max(1, state.wanted));
    saveProgress();
  }
}

function damageCop(cop, dmg, dirX = 0, dirZ = 0) {
  cop.hp -= dmg;
  worldSys.spawnSparks(new BABYLON.Vector3(cop.pos.x, cop.pos.y + 1.1, cop.pos.z), 'cyan', 5);
  charMgr.applyHitFlinch(cop, dirX, dirZ, 6.2);
  state.bloodDecalCount += 1;
  const killed = cop.hp <= 0;
  triggerHitmarker(killed);
  if (killed) {
    cop.active = false;
    cop.rig.root.setEnabled(false);
    worldSys.spawnSparks(new BABYLON.Vector3(cop.pos.x, cop.pos.y + 1.1, cop.pos.z), 'fire', 9);
    state.activeRagdolls += 1;
    addCash(120);
    audio.playCash();
    addTrauma(0.24);
    triggerHitStop(0.025);
    bumpWanted();
    saveProgress();
  }
}

function damagePlayer(dmg) {
  let shielded = false;
  if (state.armor > 0) {
    shielded = true;
    const absorbed = Math.min(state.armor, dmg * 0.7);
    state.armor = Math.max(0, state.armor - absorbed);
    dmg -= absorbed;
  }
  state.hp = Math.max(0, state.hp - dmg);
  state.healthRegenDelay = HEALTH_REGEN_DELAY;
  audio.playPlayerHit(shielded);
  addTrauma(Math.min(0.45, 0.14 + dmg * 0.01));
  flashVignette(shielded ? 'hit-armor' : 'hit-hp', 0.25);

  if (state.hp <= 0) {
    // GTA-style Wasted / Flatlined respawn!
    if (state.playerVehicle) toggleVehicle();
    state.hp = MAX_PLAYER_HP;
    state.armor = 25;
    state.wanted = 0;
    addCash(-100);
    feel.traversal = null;
    state.playerPos.set(-12, 0.12, 22);
    state.playerVel.set(0, 0, 0);
    feel.onFootVx = 0;
    feel.onFootVz = 0;
    addTrauma(0.6);
    flashVignette('hit-hp', 0.55);
    showBanner('FLATLINED · MED-DRONE EVAC (-₡100)', '#ef4444', 4.0);
    saveProgress();
  }
}

// ---- Kiosk Shopping ----
function buyAtKiosk() {
  const near = KIOSKS.find(k => Math.hypot(k.x - state.playerPos.x, k.z - state.playerPos.z) < 6.5);
  if (!near) return false;
  if (state.cash < 100) {
    showBanner('NEED ₡100 FOR GEAR RESUPPLY (HP + ARMOR + AMMO)', '#f97316', 2.4);
    return true;
  }
  addCash(-100);
  state.hp = MAX_PLAYER_HP;
  state.armor = 100;
  WEAPONS[2].ammo = Math.max(WEAPONS[2].ammo, 240);
  WEAPONS[3].ammo = Math.max(WEAPONS[3].ammo, 56);
  WEAPONS[4].ammo = Math.max(WEAPONS[4].ammo, 32);
  for (const weapon of WEAPONS) if (weapon.resupply) weapon.ammo = Math.max(weapon.ammo, weapon.resupply);
  audio.playCash();
  flashVignette('heal', 0.35);
  showBanner('BLACK-MARKET RESUPPLY: FULL HP, ARMOR & AMMO (-₡100)', '#22c55e', 3.0);
  saveProgress();
  return true;
}

// ---- Input Handling (Keyboard, Mouse Pointer-Lock, Drag Fallback & Touch) ----
const keys = new Set();
let mouseDown = false;
let dragging = false;
let lastMouseX = 0, lastMouseY = 0;
let pointerLockClickConsumed = false;

window.addEventListener('keydown', (e) => {
  if (!state.started || graphicsLost) return;
  const code = e.code;
  if (code === 'KeyM') {
    if (!e.repeat) toggleFullMap();
    return;
  }
  if (state.mapOpen) {
    if (code === 'Escape') toggleFullMap(false);
    return;
  }
  if (document.hidden || e.repeat) return;
  keys.add(code);

  if (code === 'KeyF') toggleVehicle();
  else if (code === 'KeyE') {
    if (!buyAtKiosk()) toggleVehicle();
  } else if (code === 'KeyV' || code === 'KeyC') {
    state.firstPerson = !state.firstPerson;
    if (!state.playerVehicle) charMgr.playerAvatar.root.setEnabled(!state.firstPerson);
    showBanner(state.firstPerson ? 'CAMERA: FIRST-PERSON' : 'CAMERA: THIRD-PERSON GTA', '#38bdf8', 1.8);
  } else if (code === 'KeyR' && state.playerVehicle) {
    const st = audio.cycleRadio();
    showBanner(`RADIO: ${st.name}`, '#a78bfa', 2.0);
  } else if (code === 'KeyT') {
    toggleTaxiJob();
  } else if (code === 'KeyL') {
    state.dayPhase = (state.dayPhase + 0.16) % 1;
    showBanner('TIME OF DAY SHIFTED', '#fde68a', 1.5);
  } else if (code === 'KeyK') {
    const raining = worldSys.toggleRain();
    showBanner(raining ? 'WEATHER: NEON RAIN' : 'WEATHER: CLEAR SKY', '#38bdf8', 1.8);
  } else if (code === 'KeyN') {
    startMission((state.activeMissionIdx + 1) % MISSIONS.length);
  }   else if (/^Digit[0-9]$/.test(code)) {
    // Digit1→0 … Digit9→8, Digit0→9 (first 10 weapons); [ ] cycle the rest
    selectWeapon((Number(code.slice(-1)) + 9) % 10);
  }
  else if (code === 'BracketLeft') selectWeapon(state.weaponIdx - 1);
  else if (code === 'BracketRight') selectWeapon(state.weaponIdx + 1);
});

window.addEventListener('keyup', (e) => keys.delete(e.code));

canvas.addEventListener('mousedown', (e) => {
  if (!state.started || state.mapOpen) return;
  audio.ensureCtx();
  if (e.button === 0) {
    const locked = document.pointerLockElement === canvas;
    dragging = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    if (!locked) {
      // First unlocked click only requests pointer lock (no ammo spend).
      // If lock never engages (headless / denied), later clicks still fire.
      if (!pointerLockClickConsumed) {
        pointerLockClickConsumed = true;
        mouseDown = false;
        canvas.requestPointerLock?.();
        return;
      }
      mouseDown = true;
      if (!state.playerVehicle) fireWeapon();
      return;
    }
    pointerLockClickConsumed = false;
    mouseDown = true;
    if (!state.playerVehicle) fireWeapon();
  }
}, { capture: true });

window.addEventListener('mouseup', () => { mouseDown = false; dragging = false; }, { capture: true });

function applyLook(yaw, pitch) {
  if (state.playerVehicle) {
    turnVehicleCamera(yaw, pitch);
  } else {
    state.playerYaw += yaw;
    state.playerPitch = Math.max(-0.55, Math.min(0.75, state.playerPitch + pitch));
  }
}

window.addEventListener('mousemove', (e) => {
  if (!state.started || state.mapOpen) return;
  if (document.pointerLockElement === canvas) {
    applyLook(e.movementX * 0.0024, e.movementY * 0.0022);
  } else if (dragging && !state.playerVehicle) {
    applyLook((e.clientX - lastMouseX) * 0.004, (e.clientY - lastMouseY) * 0.003);
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  }
}, { capture: true });

let vehicleLookPointer = null;
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !state.playerVehicle || state.mapOpen || vehicleLookPointer) return;
  vehicleLookPointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
  canvas.setPointerCapture(e.pointerId);
}, { capture: true });
canvas.addEventListener('pointermove', (e) => {
  if (vehicleLookPointer?.id !== e.pointerId || !state.playerVehicle || state.mapOpen) return;
  if (document.pointerLockElement !== canvas) {
    const touch = e.pointerType === 'touch';
    turnVehicleCamera(
      (e.clientX - vehicleLookPointer.x) * (touch ? 0.009 : 0.004),
      (e.clientY - vehicleLookPointer.y) * (touch ? 0.007 : 0.003)
    );
  }
  vehicleLookPointer.x = e.clientX;
  vehicleLookPointer.y = e.clientY;
}, { capture: true });
canvas.addEventListener('lostpointercapture', (e) => {
  if (vehicleLookPointer?.id === e.pointerId) vehicleLookPointer = null;
});

window.addEventListener('wheel', (e) => {
  if (!state.started || state.mapOpen || state.playerVehicle) return;
  selectWeapon(state.weaponIdx + (e.deltaY > 0 ? 1 : -1));
});

// Touch Controls
const touchState = { moveX: 0, moveY: 0, fire: false, boost: false, ascend: false, descend: false, jumpPressed: false };
let padId = null;

function releaseGameplayInputs() {
  keys.clear();
  mouseDown = false;
  dragging = false;
  padId = null;
  Object.assign(touchState, { moveX: 0, moveY: 0, fire: false, boost: false, ascend: false, descend: false, jumpPressed: false });
  const pointerId = vehicleLookPointer?.id;
  vehicleLookPointer = null;
  if (pointerId != null && canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
}

window.addEventListener('blur', releaseGameplayInputs);
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement !== canvas) {
    mouseDown = false;
    dragging = false;
    pointerLockClickConsumed = false;
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseGameplayInputs();
  audio.setPaused(document.hidden || state.mapOpen || graphicsLost);
  resetRenderTiming();
  lastTime = performance.now();
});
const touchPad = document.getElementById('touch-move');
if (touchPad) {
  let ox = 0, oy = 0;
  touchPad.addEventListener('touchstart', (e) => {
    if (state.mapOpen || document.hidden) return;
    const t = e.changedTouches[0];
    padId = t.identifier; ox = t.clientX; oy = t.clientY;
    audio.ensureCtx();
  }, { passive: true });
  touchPad.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier !== padId) continue;
      touchState.moveX = Math.max(-1, Math.min(1, (t.clientX - ox) / 36));
      touchState.moveY = Math.max(-1, Math.min(1, (oy - t.clientY) / 36));
    }
  }, { passive: true });
  const endPad = () => { padId = null; touchState.moveX = 0; touchState.moveY = 0; };
  touchPad.addEventListener('touchend', endPad, { passive: true });
  touchPad.addEventListener('touchcancel', endPad, { passive: true });
}
document.getElementById('btn-car')?.addEventListener('click', () => toggleVehicle());
document.getElementById('btn-fire')?.addEventListener('touchstart', () => { touchState.fire = true; }, { passive: true });
document.getElementById('btn-fire')?.addEventListener('touchend', () => { touchState.fire = false; }, { passive: true });
document.getElementById('btn-fire')?.addEventListener('touchcancel', () => { touchState.fire = false; }, { passive: true });
ui.aim?.addEventListener('click', () => {
  if (!state.started || state.mapOpen || state.playerVehicle) return;
  mobileAutoAim = !mobileAutoAim;
  ui.aim.setAttribute('aria-pressed', String(mobileAutoAim));
  updateMobileAim();
});
document.getElementById('btn-boost')?.addEventListener('touchstart', () => { touchState.boost = true; }, { passive: true });
document.getElementById('btn-boost')?.addEventListener('touchend', () => { touchState.boost = false; }, { passive: true });
document.getElementById('btn-boost')?.addEventListener('touchcancel', () => { touchState.boost = false; }, { passive: true });
ui.btnFlyUp?.addEventListener('touchstart', () => {
  touchState.ascend = true;
  if (!state.playerVehicle) touchState.jumpPressed = true;
}, { passive: true });
ui.btnFlyUp?.addEventListener('touchend', () => { touchState.ascend = false; }, { passive: true });
ui.btnFlyUp?.addEventListener('touchcancel', () => { touchState.ascend = false; }, { passive: true });
ui.btnFlyDown?.addEventListener('touchstart', () => { touchState.descend = true; }, { passive: true });
ui.btnFlyDown?.addEventListener('touchend', () => { touchState.descend = false; }, { passive: true });
ui.btnFlyDown?.addEventListener('touchcancel', () => { touchState.descend = false; }, { passive: true });
document.getElementById('btn-cam')?.addEventListener('click', () => {
  state.firstPerson = !state.firstPerson;
  if (!state.playerVehicle) charMgr.playerAvatar.root.setEnabled(!state.firstPerson);
});

// ---- Full Map & Mission Log Modal ----
function drawCurrentFullMap() {
  for (const button of document.querySelectorAll('[data-map-service]')) {
    button.setAttribute('aria-pressed', String(button.dataset.mapService === state.customWaypoint?.id));
  }
  minimap.drawFullMap({
    playerPos: state.playerPos,
    playerVehicle: state.playerVehicle,
    playerYaw: state.playerYaw,
    waypoint: getActiveWaypoint(),
    drones: [...worldSys.drones, ...charMgr.drones]
  });
}

function toggleFullMap(force) {
  state.mapOpen = force !== undefined ? force : !state.mapOpen;
  mapModal.classList.toggle('hidden', !state.mapOpen);
  resetRenderTiming();
  audio.setPaused(document.hidden || state.mapOpen || graphicsLost);
  if (state.mapOpen) {
    releaseGameplayInputs();
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
    updateMapLists();
    drawCurrentFullMap();
  }
}

function selectMapWaypoint(point) {
  const current = state.customWaypoint;
  const matches = current && (point.id ? current.id === point.id : !current.id && Math.hypot(current.x - point.x, current.z - point.z) < 18);
  if (matches) {
    state.customWaypoint = null;
    showBanner('GPS WAYPOINT CLEARED', '#94a3b8', 1.8);
  } else {
    state.customWaypoint = point;
    showBanner(point.name ? 'GPS ROUTE · ' + point.name : 'GPS WAYPOINT SET (' + point.x + ', ' + point.z + ')', '#f472b6', 2.4);
  }
  drawCurrentFullMap();
}

function updateMapLists() {
  const services = document.getElementById('map-service-list');
  if (!services.childElementCount) {
    for (const [type, locations] of [['Garage', GARAGES], ['Gear kiosk', KIOSKS]]) {
      for (const location of locations) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'gig-btn';
        button.dataset.mapService = location.id;
        button.textContent = type + ' · ' + location.name;
        button.addEventListener('click', () => selectMapWaypoint(location));
        services.append(button);
      }
    }
  }
  if (ui.missionList) {
    ui.missionList.innerHTML = MISSIONS.map((m, i) => {
      const done = state.completedMissions.includes(m.id);
      const active = state.activeMissionIdx === i;
      const action = active ? (done ? 'RESTART REPLAY' : 'RESTART') : done ? 'REPLAY' : 'START';
      const record = m.steps[0].type === 'checkpoint' && state.raceBest !== null ? ' · BEST ' + formatRaceTime(state.raceBest) : '';
      return `<button class="gig-btn ${active ? 'active' : ''} ${done ? 'done' : ''}" data-midx="${i}">
        <strong>${m.title}</strong>
        <span>${m.giver} · ₡${m.reward} · ${action}${record}</span>
      </button>`;
    }).join('');
    ui.missionList.querySelectorAll('.gig-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        startMission(Number(btn.dataset.midx));
        toggleFullMap(false);
      });
    });
  }
  if (ui.loreList) {
    ui.loreList.innerHTML = LORE_SHARDS.map(s => {
      const found = state.collectedShards.includes(s.id);
      return `<div class="lore-item ${found ? 'found' : ''}">
        <strong>${found ? s.title : 'ENCRYPTED SHARD #' + String(s.id + 1).padStart(2, '0')}</strong>
        <p>${found ? s.text : 'Explore Washington, D.C. landmarks to decrypt this Earth Exodus log.'}</p>
      </div>`;
    }).join('');
  }
}

// ---- HUD & Title Buttons ----
document.getElementById('start-btn').addEventListener('click', () => {
  audio.ensureCtx();
  state.started = true;
  overlay.classList.add('hidden');
  hud.classList.remove('hidden');
  showBanner('WELCOME TO NEO-WASHINGTON D.C. · PRESS F NEAR A CAR TO DRIVE', '#38bdf8', 4.5);
});
document.getElementById('btn-map').addEventListener('click', () => toggleFullMap());
document.getElementById('close-map-btn').addEventListener('click', () => toggleFullMap(false));
document.getElementById('btn-radio').addEventListener('click', () => {
  const st = audio.cycleRadio();
  showBanner(`RADIO: ${st.name}`, '#a78bfa', 2.0);
});
document.getElementById('btn-time').addEventListener('click', () => {
  state.dayPhase = (state.dayPhase + 0.16) % 1;
});
document.getElementById('btn-rain')?.addEventListener('click', () => {
  const raining = worldSys.toggleRain();
  showBanner(raining ? 'WEATHER: NEON RAIN' : 'WEATHER: CLEAR SKY', '#38bdf8', 1.8);
});
document.getElementById('btn-taxi').addEventListener('click', () => toggleTaxiJob());
const mapPointers = new Map();
let mapGestureMoved = false;
fullMapCanvas?.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  if (!mapPointers.size) mapGestureMoved = false;
  const p = minimap.fullMapPoint(e.clientX, e.clientY);
  mapPointers.set(e.pointerId, { ...p, startX: p.x, startY: p.y });
  if (mapPointers.size > 1) mapGestureMoved = true;
  fullMapCanvas.setPointerCapture(e.pointerId);
});
fullMapCanvas?.addEventListener('pointermove', (e) => {
  const previous = mapPointers.get(e.pointerId);
  if (!previous) return;
  const point = minimap.fullMapPoint(e.clientX, e.clientY);
  const other = [...mapPointers.entries()].find(([id]) => id !== e.pointerId)?.[1];
  if (other) {
    const distance = Math.hypot(previous.x - other.x, previous.y - other.y);
    const nextDistance = Math.hypot(point.x - other.x, point.y - other.y);
    if (distance > 1) minimap.zoomFullMap(nextDistance / distance, { x: (previous.x + other.x) / 2, y: (previous.y + other.y) / 2 });
    minimap.panFullMap((point.x - previous.x) / 2, (point.y - previous.y) / 2);
  } else {
    if (!mapGestureMoved && Math.hypot(point.x - previous.startX, point.y - previous.startY) < 5) return;
    mapGestureMoved = true;
    minimap.panFullMap(point.x - previous.x, point.y - previous.y);
  }
  Object.assign(previous, point);
  drawCurrentFullMap();
});
fullMapCanvas?.addEventListener('lostpointercapture', e => mapPointers.delete(e.pointerId));
fullMapCanvas?.addEventListener('wheel', (e) => {
  e.preventDefault();
  minimap.zoomFullMap(e.deltaY < 0 ? 1.25 : 0.8, minimap.fullMapPoint(e.clientX, e.clientY));
  drawCurrentFullMap();
}, { passive: false });
for (const [id, factor] of [['map-zoom-in', 1.25], ['map-zoom-out', 0.8], ['map-zoom-reset', 0]]) {
  document.getElementById(id).addEventListener('click', () => {
    minimap.zoomFullMap(factor);
    drawCurrentFullMap();
  });
}
fullMapCanvas?.addEventListener('click', (e) => {
  if (mapGestureMoved) {
    mapGestureMoved = false;
    return;
  }
  const point = minimap.findFullMapService(e.clientX, e.clientY) || minimap.fullMapScreenToWorld(e.clientX, e.clientY);
  if (point) selectMapWaypoint(point);

});
function cycleWeaponFromUi() {
  if (state.started && !state.mapOpen && !state.playerVehicle) selectWeapon(state.weaponIdx + 1);
}
document.getElementById('weapon-name').addEventListener('click', cycleWeaponFromUi);
ui.btnWeapon?.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  cycleWeaponFromUi();
});
ui.btnWeapon?.addEventListener('touchend', (e) => {
  e.preventDefault();
  cycleWeaponFromUi();
}, { passive: false });
document.getElementById('btn-mute').addEventListener('click', (e) => {
  const muted = audio.toggleMute();
  e.target.textContent = muted ? '🔇' : '🔊';
});

// ---- Main Frame Loop ----
let lastTime = performance.now();
let minimapTick = 0;
const districtFog = [...DISTRICTS[0].fogTint];
let districtHaze = 0;
let stormCover = 0;

const graphicsStatus = document.getElementById('graphics-status');
const graphicsRetry = document.getElementById('graphics-retry');
engine.onContextLostObservable.add(() => {
  graphicsLost = true;
  releaseGameplayInputs();
  if (document.pointerLockElement === canvas) document.exitPointerLock?.();
  audio.setPaused(true);
  document.getElementById('graphics-title').textContent = '3D graphics interrupted';
  document.getElementById('graphics-message').textContent =
    'The game is paused while graphics recover. If the view does not return, reload the game.';
  graphicsStatus.classList.remove('hidden');
  graphicsRetry.focus();
});
engine.onContextRestoredObservable.add(() => {
  graphicsLost = false;
  graphicsStatus.classList.add('hidden');
  if (document.activeElement === graphicsRetry) {
    (state.started && !state.mapOpen ? canvas : document.getElementById(state.mapOpen ? 'close-map-btn' : 'start-btn')).focus();
  }
  lastTime = performance.now();
  resetRenderTiming();
  audio.setPaused(document.hidden || state.mapOpen);
});

engine.runRenderLoop(() => {
  const now = performance.now();
  const frameSeconds = (now - lastTime) / 1000;
  const rawDt = Math.min(0.05, frameSeconds);
  lastTime = now;
  if (document.hidden || graphicsLost) return;
  if (state.started && !state.mapOpen) sampleRenderTiming(frameSeconds);

  // Brief impact hit-stop micro-freeze for juicy explosions & takedowns
  if (feel.hitStop > 0) {
    feel.hitStop = Math.max(0, feel.hitStop - rawDt);
    scene.render();
    return;
  }

  const dt = rawDt;
  state.time += dt;

  // Dynamic Day/Sunset/Night Cycle (1 full cycle ~ 4.5 minutes)
  if (state.started && !state.mapOpen) {
    state.dayPhase = (state.dayPhase + dt / 270) % 1;
  }
  const skyPosition = state.started ? state.playerPos : camera.position;
  const district = state.started ? getDistrictAt(skyPosition.x, skyPosition.z) : DISTRICTS[0];
  const atmosphereBlend = 1 - Math.exp(-dt * 1.6);
  for (let i = 0; i < districtFog.length; i++) {
    districtFog[i] += (district.fogTint[i] - districtFog[i]) * atmosphereBlend;
  }
  const hazeTarget = district.weatherBias === 'mist' ? 0.00075
    : district.weatherBias === 'solar_haze' || district.weatherBias === 'ash_amber' ? 0.00038 : 0;
  districtHaze += (hazeTarget - districtHaze) * atmosphereBlend;
  stormCover += ((worldSys.isRaining() ? 1 : 0) - stormCover) * atmosphereBlend;
  city.updateTimeOfDay(state.dayPhase, hemi, dirLight, districtFog, districtHaze, stormCover);
  city.update(state.time, dt, camera.position, renderScaleIndex);
  skySys.updateSky(state.dayPhase, state.time, skyPosition, districtFog, stormCover);

  if (!state.started) {
    worldSys.update(dt, state.time, state.playerPos, 0, null);
    // Cinematic orbiting skyline preview over the National Mall!
    const a = state.time * 0.14;
    camera.position.set(Math.cos(a) * 115, 42 + Math.sin(a * 2) * 8, Math.sin(a) * 95);
    camera.setTarget(new BABYLON.Vector3(10, 14, 0));
    scene.render();
    return;
  }

  if (state.mapOpen) {
    scene.render();
    return;
  }

  if (state.raceElapsed !== null) state.raceElapsed += dt;

  const regenTime = Math.max(0, dt - state.healthRegenDelay);
  state.healthRegenDelay = Math.max(0, state.healthRegenDelay - dt);
  state.hp = Math.min(MAX_PLAYER_HP, state.hp + regenTime * HEALTH_REGEN_PER_SECOND);

  // Banner countdown
  if (state.bannerTimer > 0) {
    state.bannerTimer -= dt;
    if (state.bannerTimer <= 0) ui.banner.classList.add('hidden');
  }

  // Controls snapshot
  const wantsSprintInput = keys.has('ShiftLeft') || keys.has('ShiftRight') || touchState.boost;
  const controls = {
    forward: keys.has('KeyW') || keys.has('ArrowUp') || touchState.moveY > 0.25,
    back: keys.has('KeyS') || keys.has('ArrowDown') || touchState.moveY < -0.25,
    left: keys.has('KeyA') || keys.has('ArrowLeft') || touchState.moveX < -0.25,
    right: keys.has('KeyD') || keys.has('ArrowRight') || touchState.moveX > 0.25,
    sprint: false,
    boost: keys.has('ShiftLeft') || keys.has('ShiftRight') || touchState.boost,
    jump: keys.has('Space') || (!state.playerVehicle && (touchState.ascend || touchState.jumpPressed)),
    handbrake: keys.has('Space'),
    ascend: keys.has('Space') || touchState.ascend,
    descend: keys.has('ControlLeft') || keys.has('ControlRight') || keys.has('KeyQ') || keys.has('KeyX') || touchState.descend
  };

  touchState.jumpPressed = false;

  // ---- Update Player (On-Foot OR Driving) ----
  let onFootSpeed = 0;
  if (state.playerVehicle) {
    const v = state.playerVehicle;
    state.playerPos.copyFrom(v.pos);
    state.playerYaw = v.rotY;
    feel.onFootVx = 0;
    feel.onFootVz = 0;
    state.isSprinting = false;
    state.stamina = Math.min(MAX_STAMINA, state.stamina + STAMINA_REGEN_PER_SECOND * dt);
    if (mobileAimLock) updateMobileAim();
  } else {
    // On-Foot Movement with snappy acceleration & deceleration
    const moveZ = (controls.forward ? 1 : 0) - (controls.back ? 1 : 0);
    const moveX = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
    const moving = moveZ !== 0 || moveX !== 0;
    const canSprint = wantsSprintInput && moving && state.stamina > 1 && state.fireCd <= 0;
    state.isSprinting = canSprint;
    controls.sprint = canSprint;
    if (canSprint) state.stamina = Math.max(0, state.stamina - STAMINA_DRAIN_PER_SECOND * dt);
    else state.stamina = Math.min(MAX_STAMINA, state.stamina + STAMINA_REGEN_PER_SECOND * dt);
    const spd = controls.sprint ? 14.8 : 8.8;

    let targetVx = 0, targetVz = 0;
    if (moveZ !== 0 || moveX !== 0) {
      const len = Math.hypot(moveX, moveZ);
      const nx = moveX / len, nz = moveZ / len;
      const sin = Math.sin(state.playerYaw), cos = Math.cos(state.playerYaw);
      targetVx = (sin * nz + cos * nx) * spd;
      targetVz = (cos * nz - sin * nx) * spd;
    }

    const wantsTraversal = controls.jump && !feel.wasJumpHeld && state.playerGrounded;
    if (!feel.traversal && wantsTraversal) beginTraversal(targetVx, targetVz);
    if (feel.traversal) {
      feel.wasJumpHeld = controls.jump;
      onFootSpeed = advanceTraversal(dt);
    } else {
      const moveAccel = (moveZ !== 0 || moveX !== 0) ? 16 : 14;
      const moveBlend = 1 - Math.exp(-moveAccel * dt);
      feel.onFootVx += (targetVx - feel.onFootVx) * moveBlend;
      feel.onFootVz += (targetVz - feel.onFootVz) * moveBlend;
      const startX = state.playerPos.x;
      const startZ = state.playerPos.z;

      state.playerPos.x += feel.onFootVx * dt;
      state.playerPos.z += feel.onFootVz * dt;

      // Responsive Jump with Coyote Time (110ms) & Jump Buffering (120ms)
      if (state.playerGrounded) {
        feel.coyoteTimer = 0.11;
      } else {
        feel.coyoteTimer = Math.max(0, feel.coyoteTimer - dt);
      }
      if (controls.jump && !feel.wasJumpHeld) {
        feel.jumpBufferTimer = 0.12;
      } else {
        feel.jumpBufferTimer = Math.max(0, feel.jumpBufferTimer - dt);
      }
      feel.wasJumpHeld = controls.jump;

      if (feel.jumpBufferTimer > 0 && feel.coyoteTimer > 0) {
        state.playerVel.y = 10.8;
        state.playerGrounded = false;
        feel.coyoteTimer = 0;
        feel.jumpBufferTimer = 0;
        audio.playJump();
        worldSys.spawnDustBurst(state.playerPos, 5, 2.2);
      }

      const prevVy = state.playerVel.y;
      state.playerVel.y -= 28 * dt;
      state.playerPos.y += state.playerVel.y * dt;
      const floorY = (city.getSurfaceHeight ? city.getSurfaceHeight(state.playerPos.x, state.playerPos.z, state.playerPos.y, 0.55) : 0) + 0.12;
      if (state.playerPos.y <= floorY) {
        if (!state.playerGrounded && prevVy < -5) {
          const impact = Math.min(1.6, Math.abs(prevVy) / 11);
          feel.landDip = Math.min(0.32, impact * 0.18);
          audio.playLand(impact, city.getFootstepSurface({ x: state.playerPos.x, y: floorY, z: state.playerPos.z }));
          worldSys.spawnDustBurst(state.playerPos, 6, 2.6);
          addTrauma(impact * 0.08);
        }
        state.playerPos.y = floorY;
        state.playerVel.y = 0;
        state.playerGrounded = true;
      } else if (state.playerPos.y > floorY + 0.35) {
        state.playerGrounded = false;
      }

      // Clamp to DC bounds & avoid deep river
      state.playerPos.x = Math.max(WORLD_BOUNDS.minX + 6, Math.min(WORLD_BOUNDS.maxX - 6, state.playerPos.x));
      state.playerPos.z = Math.max(WORLD_BOUNDS.minZ + 6, Math.min(WORLD_BOUNDS.maxZ - 6, state.playerPos.z));
      city.resolveCircleCollision(state.playerPos, 0.65, 1.9);

      const distanceMoved = Math.min(
        Math.hypot(state.playerPos.x - startX, state.playerPos.z - startZ),
        Math.hypot(feel.onFootVx, feel.onFootVz) * dt
      );
      onFootSpeed = dt > 0 ? distanceMoved / dt : 0;
      feel.landDip = Math.max(0, feel.landDip - dt * 1.4);
      if (state.playerGrounded && onFootSpeed > 1.5) {
        const stride = controls.sprint ? 4.0 : 3.5;
        const cycle = Math.PI * 2;
        feel.bobPhase += distanceMoved / stride * cycle;
        if (feel.bobPhase >= cycle) {
          feel.bobPhase %= cycle;
          audio.playFootstep(controls.sprint, city.getFootstepSurface(state.playerPos));
        }
      }

    }

    if (mobileAutoAim) updateMobileAim();

    // Update 3D Player Avatar & Equipped Weapon Mesh
    charMgr.playerAvatar.root.position.copyFrom(state.playerPos);
    charMgr.playerAvatar.root.rotation.y = state.playerYaw;
    charMgr.updatePlayerAvatarAnim(onFootSpeed, state.time, dt, mouseDown || touchState.fire);

    // Firing
    state.fireCd = Math.max(0, state.fireCd - dt);
    if (mouseDown || touchState.fire) fireWeapon();
  }

  // ---- Update Vehicles & AI Traffic ----
  vehicleMgr.update(
    dt, state.time, state.playerPos, state.playerVehicle, controls, state.wanted,
    (bonus) => {
      addCash(bonus);
      audio.playStuntLand();
      addTrauma(0.28);
      showBanner(`INSANE STUNT JUMP! +₡${bonus}`, '#facc15', 3.0);
      saveProgress();
    },
    (impactSpeed) => {
      audio.playCrash(impactSpeed / 22);
      addTrauma(Math.min(0.55, impactSpeed / 58));
      if (state.playerVehicle) {
        worldSys.spawnSparks(state.playerVehicle.pos, 'fire', 8);
        if (impactSpeed > 14) damageVehicle(state.playerVehicle, Math.round((impactSpeed - 11) * 1.1));
      }
    },
    (airTime, impactVy, landPos) => {
      audio.playLand(Math.min(1.8, impactVy / 9));
      addTrauma(Math.min(0.35, impactVy / 34));
      worldSys.spawnDustBurst(landPos, 8, 4.2);
    },
    (relSpeed, contactPos, otherVeh) => {
      audio.playCrash(relSpeed / 20);
      addTrauma(Math.min(0.45, relSpeed / 55));
      worldSys.spawnSparks(contactPos, 'fire', 7);
      if (relSpeed > 16 && state.playerVehicle) {
        damageVehicle(state.playerVehicle, Math.round((relSpeed - 13) * 0.75));
      }
      if (relSpeed > 22 && otherVeh) {
        damageVehicle(otherVeh, Math.round((relSpeed - 18) * 1.1));
      }
    },
    worldSys.getRoadWetness(),
    charMgr.civilians
  );

  // Boost exhaust, ignition punch, drift smoke & low-hull vehicle smoke VFX
  state.smokeTimer += dt;
  feel.driftFxTimer += dt;
  if (state.playerVehicle) {
    const pv = state.playerVehicle;
    if (pv.isBoosting && !feel.wasBoosting) {
      audio.playBoostStart();
      addTrauma(0.16);
    }
    feel.wasBoosting = !!pv.isBoosting;

    if (pv.isBoosting && Math.abs(pv.speed) > 10 && state.smokeTimer > 0.035) {
      worldSys.spawnBoostTrail(pv.pos, pv.rotY);
    }
    if (pv.isDrifting && feel.driftFxTimer > 0.045) {
      feel.driftFxTimer = 0;
      worldSys.spawnDriftSmoke(pv.pos, pv.rotY, pv.spec.w);
    }
    if (pv.hp < pv.maxHp * 0.45 && state.smokeTimer > 0.14) {
      worldSys.spawnSmokePuff(pv.pos);
    }
    if (state.smokeTimer > 0.14) state.smokeTimer = 0;
  } else {
    feel.wasBoosting = false;
  }

  // ---- Update Skyline Traffic, Metro-Sec Drones, Rain & VFX ----
  worldSys.update(dt, state.time, state.playerPos, state.wanted, (drone) => {
    const target = new BABYLON.Vector3(state.playerPos.x, state.playerPos.y + 1.0, state.playerPos.z);
    const dir = target.subtract(drone.pos).normalize();
    dir.x += (Math.random() - 0.5) * 0.06;
    dir.z += (Math.random() - 0.5) * 0.06;
    spawnProjectile(drone.pos.clone(), dir.scale(58), 9 + state.wanted * 2, [1.0, 0.25, 0.25], 'cop', 1.8);
  });
  city.setRoadWetness(worldSys.getRoadWetness());
  vehicleMgr.updateHeadlights(state.playerVehicle, state.dayPhase, stormCover);

  // ---- Update Civilians, Metro-Sec Enforcers & Aerial Pursuit Drones ----
  charMgr.update(
    dt, state.time, state.playerPos, state.playerVehicle, state.wanted,
    (cop) => {
      const target = new BABYLON.Vector3(state.playerPos.x, state.playerPos.y + 1.2, state.playerPos.z);
      const startY = cop.isDrone ? cop.pos.y - 0.25 : cop.pos.y + 1.4;
      const start = new BABYLON.Vector3(cop.pos.x, startY, cop.pos.z);
      const dir = target.subtract(start).normalize();
      dir.x += (Math.random() - 0.5) * 0.08;
      dir.z += (Math.random() - 0.5) * 0.08;
      spawnProjectile(start, dir.scale(52), 7 + state.wanted * 2, [1, 0.22, 0.18], 'cop', 1.5);
    },
    () => {
      addCash(40);
      audio.playCash();
      addTrauma(0.18);
      addWanted(Math.max(1, state.wanted));
    }
  );

  // ---- Update Projectiles ----
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.life -= dt;
    const lastAge = p.age;
    p.age += dt;
    if (p.effect?.curve) {
      const angle = p.effect.curve * dt;
      const x = p.vel.x * Math.cos(angle) - p.vel.z * Math.sin(angle);
      p.vel.z = p.vel.x * Math.sin(angle) + p.vel.z * Math.cos(angle);
      p.vel.x = x;
    }
    if (p.effect?.lob) p.vel.y -= 18 * dt;
    p.pos.addInPlace(p.vel.scale(dt));
    if (p.effect?.wave) {
      const shift = (Math.sin(p.age * 16) - Math.sin(lastAge * 16)) * 1.25;
      p.pos.x += p.waveX * shift;
      p.pos.z += p.waveZ * shift;
    }
    const hitX = p.pos.x;
    const hitZ = p.pos.z;
    let wallHit = city.resolveCircleCollision(p.pos, 0.25 * p.size, 0.5);
    if (wallHit && p.bounces > 0 && p.life > 0) {
      const dx = p.pos.x - hitX;
      const dz = p.pos.z - hitZ;
      const length = Math.hypot(dx, dz);
      if (length > 0.001) {
        const normalX = dx / length;
        const normalZ = dz / length;
        const inward = p.vel.x * normalX + p.vel.z * normalZ;
        if (inward < 0) {
          p.vel.x -= 2 * inward * normalX;
          p.vel.z -= 2 * inward * normalZ;
          p.bounces--;
          wallHit = false;
          worldSys.spawnSparks(p.pos, 'cyan', 4);
        }
      }
    }
    if (p.effect?.lob && p.pos.y < 0.15) {
      p.pos.y = 0.15;
      wallHit = true;
    }
    p.mesh.position.copyFrom(p.pos);
    if (wallHit) {
      worldSys.spawnSparks(p.pos, p.owner === 'player' ? 'cyan' : 'fire', 3);
    }
    let hit = p.life <= 0 || wallHit;
    if (!hit && p.owner === 'player') {
      const pSpd = Math.hypot(p.vel.x, p.vel.z) || 1;
      const pDirX = p.vel.x / pSpd;
      const pDirZ = p.vel.z / pSpd;

      for (const cop of charMgr.cops) {
        if (!cop.active) continue;
        if (Math.hypot(cop.pos.x - p.pos.x, cop.pos.z - p.pos.z) < 0.95 + (p.size - 1) * 0.32 && Math.abs(cop.pos.y + 1.1 - p.pos.y) < 1.3) {
          damageCop(cop, p.damage, pDirX, pDirZ);
          hit = true;
          break;
        }
      }
      if (!hit && charMgr.drones) {
        for (const drone of charMgr.drones) {
          if (!drone.active) continue;
          if (Math.hypot(drone.pos.x - p.pos.x, drone.pos.z - p.pos.z) < 1.35 && Math.abs(drone.pos.y - p.pos.y) < 1.35) {
            drone.hp -= p.damage;
            worldSys.spawnSparks(drone.pos, 'cyan', 5);
            const killed = drone.hp <= 0;
            triggerHitmarker(killed);
            if (killed) {
              drone.active = false;
              drone.root.setEnabled(false);
              worldSys.spawnExplosion(drone.pos, 1.15);
              audio.playExplosion();
              addTrauma(0.5);
              triggerHitStop(0.03);
              addCash(180);
              audio.playCash();
              showBanner('METRO-SEC DRONE DESTROYED! +₡180', '#22d3ee', 2.4);
              saveProgress();
            }
            hit = true;
            break;
          }
        }
      }
      if (!hit) {
        for (const d of worldSys.drones) {
          if (!d.active) continue;
          if (BABYLON.Vector3.Distance(d.pos, p.pos) < 2.2) {
            damageDrone(d, p.damage);
            hit = true;
            break;
          }
        }
      }
      if (!hit) {
        for (const v of vehicleMgr.vehicles) {
          if (v === state.playerVehicle) continue;
          if (Math.hypot(v.pos.x - p.pos.x, v.pos.z - p.pos.z) < 2.4 && Math.abs(v.pos.y + 0.9 - p.pos.y) < 1.6) {
            worldSys.spawnSparks(p.pos, 'fire', 5);
            triggerHitmarker(v.hp - p.damage <= 0);
            damageVehicle(v, p.damage);
            hit = true;
            break;
          }
        }
      }
      if (!hit) {
        for (const c of charMgr.civilians) {
          if (c.state === 'down') continue;
          if (Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z) < 0.85 && Math.abs(c.pos.y + 1.1 - p.pos.y) < 1.3) {
            damageCivilian(c, p.damage, pDirX, pDirZ);
            hit = true;
            break;
          }
        }
      }
    } else if (!hit && p.owner === 'cop') {
      const hitRad = state.playerVehicle ? 2.4 : 0.9;
      const hitY = state.playerVehicle ? 2.4 : 1.8;
      if (Math.hypot(state.playerPos.x - p.pos.x, state.playerPos.z - p.pos.z) < hitRad && Math.abs(state.playerPos.y + 1.0 - p.pos.y) < hitY) {
        damagePlayer(state.playerVehicle ? p.damage * 0.45 : p.damage);
        hit = true;
      }
    }

    if (hit) {
      if (p.effect?.confetti && p.age > 0.05) worldSys.spawnSparks(p.pos, 'cyan', 2);
      if (p.effect?.splash) {
        worldSys.spawnExplosion(p.pos, 0.65);
        for (let fragment = 0; fragment < 6; fragment++) {
          const angle = fragment / 6 * Math.PI * 2;
          const direction = new BABYLON.Vector3(Math.sin(angle), 0.2, Math.cos(angle));
          const origin = p.pos.add(direction.scale(0.85));
          spawnProjectile(origin, direction.scale(28), 13, PARTY_COLORS[fragment % PARTY_COLORS.length], 'player', 0.21);
        }
      }
      p.mesh.dispose();
      projectiles.splice(i, 1);
    }
  }

  // ---- Wanted Level Cooldown & Restricted Neo-Pentagon Check ----
  const distObj = getDistrictAt(state.playerPos.x, state.playerPos.z);
  if (distObj.id !== state.lastDistrictId) {
    state.lastDistrictId = distObj.id;
    ui.district.textContent = distObj.name;
    ui.districtSub.textContent = distObj.sub;
    if (distObj.restricted && state.wanted < 3) {
      addWanted(3);
      showBanner('RESTRICTED ZONE: NEO-PENTAGON · ★★★ LOCKDOWN!', '#f97316', 3.5);
    }
  }

  if (state.wanted > 0) {
    state.wantedCooldown -= dt;
    if (state.wantedCooldown <= 0) {
      state.wanted--;
      state.wantedCooldown = 18;
      if (MISSIONS[state.activeMissionIdx]?.steps[state.missionStep]?.type === 'lose_wanted') saveProgress();
      if (state.wanted === 0) showBanner('METRO-SEC PURSUIT EVADED', '#22c55e', 2.8);
    }
  }

  // ---- Pay 'n' Cloak Garages Check ----
  state.garageCooldown = Math.max(0, state.garageCooldown - dt);
  if (state.playerVehicle && state.playerPos.y < 8 && state.garageCooldown <= 0) {
    for (const g of GARAGES) {
      if (Math.hypot(g.x - state.playerPos.x, g.z - state.playerPos.z) < 7.2) {
        const fee = state.cash >= 150 ? 150 : 0;
        addCash(-fee);
        state.wanted = 0;
        vehicleMgr.resprayVehicle(state.playerVehicle);
        audio.playRespray();
        flashVignette('heal', 0.3);
        state.garageCooldown = 8;
        showBanner(`${g.name.toUpperCase()}: RESPRAYED & WANTED CLEARED! (-₡${fee})`, '#22c55e', 3.4);
        saveProgress();
        break;
      }
    }
  }

  // ---- Lore Shards Collection ----
  for (const item of city.shardMeshes) {
    if (item.collected) continue;
    if (Math.hypot(item.data.x - state.playerPos.x, item.data.z - state.playerPos.z) < 3.4 && Math.abs(state.playerPos.y - 1.5) < 5.5) {
      item.collected = true;
      item.mesh.setEnabled(false);
      state.collectedShards.push(item.data.id);
      addCash(200);
      audio.playCash();
      worldSys.spawnSparks(new BABYLON.Vector3(item.data.x, 1.4, item.data.z), 'cyan', 10);
      flashVignette('hit-armor', 0.22);
      showBanner(`LORE SHARD DECRYPTED (${state.collectedShards.length}/12): ${item.data.title}`, '#22d3ee', 4.2);
      saveProgress();
    }
  }

  // ---- Active Mission & Cyber-Cab Progress ----
  const marker = getActiveWaypoint();
  if (marker?.custom && Math.hypot(marker.x - state.playerPos.x, marker.z - state.playerPos.z) < 12 &&
      (!state.playerVehicle?.spec.canFly ||
       state.playerPos.y - city.getSurfaceHeight(marker.x, marker.z, 2.8, 0.3) < 5)) {
    state.customWaypoint = null;
    audio.playCash();
    showBanner('ARRIVED AT GPS WAYPOINT', '#f472b6', 2.4);
  }
  const wp = getActiveWaypoint();
  const objective = getActiveObjective();
  const gateType = objective?.step?.type;
  const isRaceGate = gateType === 'race_start' || gateType === 'checkpoint';
  const gateHeading = isRaceGate ? getRaceGateHeading(objective) : 0;
  raceGate.setEnabled(isRaceGate);
  if (isRaceGate) {
    const height = city.getSurfaceHeight(objective.x, objective.z, 2.8, 0.55);
    raceGate.position.set(objective.x, height + 0.12, objective.z);
    raceGate.rotation.y = gateHeading;
    if (gateType === 'race_start') raceGateMat.emissiveColor.set(1, 0.72, 0.12);
    else if (state.missionStep === MISSIONS[state.activeMissionIdx].steps.length - 1) raceGateMat.emissiveColor.set(0.24, 1, 0.50);
    else raceGateMat.emissiveColor.set(0.22, 0.85, 1);
  }
  if (wp && (!isRaceGate || wp.custom)) {
    beaconMesh.setEnabled(true);
    beaconMesh.position.set(wp.x, 34, wp.z);
    beaconMat.emissiveColor = wp.custom
      ? new BABYLON.Color3(0.96, 0.45, 0.72)
      : state.taxiJob
        ? new BABYLON.Color3(1, 0.85, 0.15)
        : new BABYLON.Color3(0.2, 0.85, 1.0);

  } else {
    beaconMesh.setEnabled(false);
  }

  if (objective) {
    const d = Math.hypot(objective.x - state.playerPos.x, objective.z - state.playerPos.z);
    const nearSurface = d < (objective.step?.radius || 13) &&
      state.playerPos.y - city.getSurfaceHeight(objective.x, objective.z, state.playerPos.y, 0.55) < 5;
    if (state.taxiJob) {
      const job = state.taxiJob;
      const cab = state.playerVehicle;
      if (!job.pickup) job.lowestHull = Math.min(job.lowestHull, job.vehicle.hp);
      job.atStop = cab === job.vehicle && nearSurface;
      const stopped = job.atStop &&
        Math.hypot(cab.vel.x, cab.vel.z) < 1.6 && Math.abs(cab.vy) < 1.4 &&
        (!cab.spec.canFly || cab.grounded);
      const passengerAtDoor = charMgr.updateTaxiPassenger(dt, state.time, job, stopped);
      job.stopTime = stopped ? job.stopTime + dt : 0;
      const ready = !job.pickup || passengerAtDoor || job.stopTime >= 3.2;
      job.passengerApproaching = stopped && !ready;
      if (ready && job.stopTime >= 0.85) {
        if (job.pickup) {
          const destinations = TAXI_SPOTS.filter(spot => spot !== job.spot);
          const next = destinations[Math.floor(Math.random() * destinations.length)];
          job.distance = Math.hypot(next.x - job.spot.x, next.z - job.spot.z);
          job.spot = next;
          job.pickup = false;
          job.stopTime = 0;
          job.atStop = false;
          job.passengerApproaching = false;
          job.startHull = cab.hp;
          job.lowestHull = cab.hp;
          audio.playCarDoor();
          showBanner('PASSENGER ABOARD · DRIVE TO ' + next.name.toUpperCase(), '#facc15', 3.4);
        } else {
          charMgr.releaseTaxiPassenger(cab);
          const safeRide = job.lowestHull === job.startHull ? 90 : 0;
          const fare = 200 + Math.round(job.distance * 0.65) + safeRide;
          addCash(fare);
          audio.playMissionComplete();
          showBanner('CYBER-CAB FARE COMPLETE · +₡' + fare + (safeRide ? ' · SAFE RIDE BONUS' : ''), '#22c55e', 3.5);
          state.taxiJob = null;
          saveProgress();
        }
      }
    } else if (objective.step) {
      const { type, wantedOnComplete } = objective.step;
      const hasGroundVehicle = state.playerVehicle && !state.playerVehicle.spec.canFly;
      const canFinish = (type !== 'lose_wanted' || state.wanted === 0) &&
        (type !== 'drive' || state.playerVehicle) &&
        ((type !== 'checkpoint' && type !== 'race_start') || hasGroundVehicle);
      const reached = nearSurface && canFinish && (!isRaceGate || isAtRaceGate(objective, gateHeading, state.playerPos));
      if (reached && type === 'race_start') {
        state.raceElapsed = 0;
        audio.playCash();
        showBanner('POTOMAC STREET CIRCUIT · GO!', '#facc15', 2.5);
        saveProgress();
      } else if (reached) {
        if (wantedOnComplete) addWanted(wantedOnComplete);
        const m = MISSIONS[state.activeMissionIdx];
        state.missionStep++;
        if (state.missionStep >= m.steps.length) {
          addCash(m.reward);
          if (!state.completedMissions.includes(m.id)) state.completedMissions.push(m.id);
          audio.playMissionComplete();
          if (type === 'checkpoint') {
            const elapsed = state.raceElapsed;
            const record = state.raceBest === null || elapsed < state.raceBest;
            if (record) state.raceBest = elapsed;
            showBanner((record ? 'NEW PERSONAL BEST' : 'CIRCUIT COMPLETE') + ' · ' + formatRaceTime(elapsed) + ' · +₡' + m.reward, '#22c55e', 5);
            state.raceElapsed = null;
          } else {
            showBanner('GIG COMPLETE: ' + m.title + ' (+₡' + m.reward + ')', '#22c55e', 4.2);
          }
          const nextUnfinished = MISSIONS.findIndex((_, offset) => {
            const next = MISSIONS[(state.activeMissionIdx + 1 + offset) % MISSIONS.length];
            return !state.completedMissions.includes(next.id);
          });
          state.activeMissionIdx = nextUnfinished < 0 ? -1 : (state.activeMissionIdx + 1 + nextUnfinished) % MISSIONS.length;
          state.missionStep = 0;
        } else {
          audio.playCash();
          showBanner('OBJECTIVE UPDATED', '#38bdf8', 2.2);
        }
        saveProgress();
      }
    }
  }

  if (!state.taxiJob) charMgr.updateTaxiPassenger(dt, state.time, null);
  updateTaxiBay(state.taxiJob);

  // ---- Smooth GTA Third-Person / First-Person Camera + Dynamic FOV, Shake & Banking ----
  feel.trauma = Math.max(0, feel.trauma - dt * 1.45);
  feel.recoilPitch = Math.max(0, feel.recoilPitch - dt * 0.36);
  feel.chBloom = Math.max(0, feel.chBloom - dt * 3.4);
  const shakeMag = feel.trauma * feel.trauma;
  const shakeX = Math.sin(state.time * 53.1) * shakeMag * 0.55;
  const shakeY = Math.cos(state.time * 61.7) * shakeMag * 0.48;
  const shakeZ = Math.sin(state.time * 47.3) * shakeMag * 0.45;
  const shakeRoll = Math.sin(state.time * 42.9) * shakeMag * 0.045;

  let targetFov = 1.02;
  let targetCamRoll = 0;

  if (state.firstPerson) chaseSubject = null;

  if (state.playerVehicle) {
    const v = state.playerVehicle;
    const absSpd = Math.abs(v.speed);
    const isFlyer = !!v.spec.canFly;
    vehicleLook.idle += dt;
    if (vehicleLook.idle > 1.35 && absSpd > 4 && !vehicleLookPointer) {
      const recenter = Math.exp(-dt * 2.5);
      vehicleLook.yaw *= recenter;
      vehicleLook.pitch *= recenter;
    }
    const viewYaw = v.rotY + vehicleLook.yaw;
    const viewPitch = vehicleLook.pitch;
    const viewX = Math.sin(viewYaw);
    const viewZ = Math.cos(viewYaw);
    targetFov = 1.02 + Math.min(0.16, absSpd * 0.0026) + (v.isBoosting ? 0.12 : 0) + (isFlyer && !v.grounded ? 0.04 : 0);
    const steerInput = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
    targetCamRoll = -steerInput * Math.min(1, isFlyer ? 0.85 : absSpd / 25) * (isFlyer ? 0.045 : v.isDrifting ? 0.055 : 0.022);

    if (state.firstPerson) {
      camera.position.set(v.pos.x + shakeX * 0.35, v.pos.y + v.spec.h * 0.92 + v.suspensionDip * 0.5 + shakeY * 0.35, v.pos.z + shakeZ * 0.35);
      camera.setTarget(new BABYLON.Vector3(
        v.pos.x + viewX * Math.cos(viewPitch) * 20,
        v.pos.y + v.spec.h * 0.85 - Math.sin(viewPitch) * 20 + (isFlyer ? v.vy * 0.25 : 0),
        v.pos.z + viewZ * Math.cos(viewPitch) * 20
      ));
    } else {
      const dist = (isFlyer ? 11.4 : 10.0) + Math.min(4.8, absSpd * 0.085) + (v.isBoosting ? 1.1 : 0);
      const desired = new BABYLON.Vector3(
        v.pos.x - viewX * dist + shakeX,
        v.pos.y + (isFlyer ? 5.0 : 4.5) + viewPitch * 5 + Math.min(1.4, absSpd * 0.02) - (isFlyer ? v.vy * 0.08 : 0) + shakeY,
        v.pos.z - viewZ * dist + shakeZ
      );
      const anchor = new BABYLON.Vector3(v.pos.x, v.pos.y + Math.max(1.65, v.spec.h * 0.85), v.pos.z);
      updateChaseCamera(v, anchor, desired, dt, 8.5);
      const lookAhead = 5.5 * Math.max(0, Math.cos(vehicleLook.yaw));
      camera.setTarget(new BABYLON.Vector3(
        v.pos.x + viewX * lookAhead,
        v.pos.y + 1.65 + (isFlyer ? v.vy * 0.12 : 0),
        v.pos.z + viewZ * lookAhead
      ));
    }
  } else {
    targetFov = 1.02 + (controls.sprint && onFootSpeed > 5 ? 0.07 : 0);
    const effPitch = Math.max(-0.62, Math.min(0.75, state.playerPitch - feel.recoilPitch));
    const bobY = (state.playerGrounded && onFootSpeed > 1.5)
      ? -Math.cos(feel.bobPhase) * (state.firstPerson ? 0.065 : 0.03)
      : 0;

    if (state.firstPerson) {
      camera.position.set(
        state.playerPos.x + shakeX * 0.25,
        state.playerPos.y + 1.72 + bobY - feel.landDip + shakeY * 0.25,
        state.playerPos.z + shakeZ * 0.25
      );
      camera.setTarget(new BABYLON.Vector3(
        state.playerPos.x + Math.sin(state.playerYaw) * Math.cos(effPitch) * 20,
        state.playerPos.y + 1.72 + bobY - feel.landDip - Math.sin(effPitch) * 20,
        state.playerPos.z + Math.cos(state.playerYaw) * Math.cos(effPitch) * 20
      ));
    } else {
      const camDist = 6.2;
      const desired = new BABYLON.Vector3(
        state.playerPos.x - Math.sin(state.playerYaw) * camDist + shakeX,
        state.playerPos.y + 3.2 + effPitch * 3.0 - feel.landDip * 0.6 + shakeY,
        state.playerPos.z - Math.cos(state.playerYaw) * camDist + shakeZ
      );
      const anchor = new BABYLON.Vector3(state.playerPos.x, state.playerPos.y + 1.72, state.playerPos.z);
      updateChaseCamera(state.playerPos, anchor, desired, dt, 12);
      camera.setTarget(new BABYLON.Vector3(
        state.playerPos.x + Math.sin(state.playerYaw) * 4,
        state.playerPos.y + 1.6 - effPitch * 2.5,
        state.playerPos.z + Math.cos(state.playerYaw) * 4
      ));
    }
  }

  if (!state.playerVehicle && mobileAimLock) camera.setTarget(mobileAimLock.point);

  feel.camFov += (targetFov - feel.camFov) * Math.min(1, dt * 7.5);
  feel.camRoll += (targetCamRoll - feel.camRoll) * Math.min(1, dt * 8.0);
  camera.fov = feel.camFov;
  camera.rotation.z = feel.camRoll + shakeRoll;

  // ---- Audio Update ----
  const vehSpeed = state.playerVehicle ? Math.abs(state.playerVehicle.speed) : 0;
  const isDrifting = !!(state.playerVehicle && state.playerVehicle.isDrifting);
  const isBoosting = !!(state.playerVehicle && state.playerVehicle.isBoosting);
  audio.update(
    dt, !!state.playerVehicle, vehSpeed, state.wanted, isDrifting, isBoosting,
    state.playerVehicle, controls.forward || controls.back || controls.ascend, worldSys.getRoadWetness()
  );
  audio.updateDroneAmbience(dt, worldSys.nearestAmbientDrone(camera.position), camera.position, camera.rotation.y);

  // ---- Screen Vignette, Speed Lines & Crosshair Bloom ----
  if (ui.fxVignette) {
    if (feel.vignetteTimer > 0) {
      feel.vignetteTimer = Math.max(0, feel.vignetteTimer - dt);
      if (feel.vignetteTimer <= 0) {
        ui.fxVignette.className = state.hp <= MAX_PLAYER_HP * 0.28 ? 'low-hp' : '';
      }
    } else {
      const wantLow = state.hp <= MAX_PLAYER_HP * 0.28;
      if (wantLow && !ui.fxVignette.classList.contains('low-hp')) ui.fxVignette.className = 'low-hp';
      else if (!wantLow && ui.fxVignette.classList.contains('low-hp')) ui.fxVignette.className = '';
    }
  }
  if (ui.speedLines) {
    const mph = vehSpeed * 2.4;
    const speedOpacity = state.playerVehicle
      ? Math.min(0.85, (isBoosting ? 0.55 : 0) + Math.max(0, (mph - 95) / 110))
      : 0;
    ui.speedLines.style.opacity = speedOpacity.toFixed(2);
  }
  if (ui.crosshair && !state.playerVehicle) {
    const moveBloom = Math.min(0.28, onFootSpeed / 48);
    ui.crosshair.style.setProperty('--ch-scale', (1 + feel.chBloom + moveBloom).toFixed(2));
  }

  // ---- HUD Updates ----
  const hours = Math.floor((state.dayPhase * 24 + 6) % 24);
  const mins = Math.floor(((state.dayPhase * 24 + 6) % 1) * 60);
  ui.clock.textContent = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  ui.stars.textContent = '★'.repeat(state.wanted) + '☆'.repeat(5 - state.wanted);
  ui.stars.classList.toggle('hot', state.wanted > 0);
  ui.cash.textContent = `₡${state.cash.toLocaleString()}`;
  ui.shards.textContent = `${state.collectedShards.length}/12`;
  ui.hpVal.textContent = Math.round(state.hp);
  ui.hpBar.value = state.hp;
  ui.armorVal.textContent = Math.round(state.armor);
  ui.armorBar.value = state.armor;

  const curW = WEAPONS[state.weaponIdx];
  ui.weaponName.textContent = curW.name;
  ui.weaponAmmo.textContent = Number.isFinite(curW.ammo) ? curW.ammo : '∞';
  ui.crosshair.classList.toggle('hidden', !!state.playerVehicle);
  if (ui.aim) ui.aim.disabled = !!state.playerVehicle;

  if (state.playerVehicle) {
    const pv = state.playerVehicle;
    const isFlyer = !!pv.spec.canFly;
    ui.vehiclePanel.classList.remove('hidden');
    ui.vehiclePanel.classList.toggle('flying', isFlyer);
    ui.vehName.textContent = isFlyer ? `✈ ${pv.spec.name}` : pv.spec.name;
    ui.vehSpeed.textContent = `${Math.round(Math.abs(pv.speed) * 2.4)} MPH`;
    ui.vehSpeed.classList.toggle('boosting', isBoosting);
    if (ui.vehAlt) {
      ui.vehAlt.classList.toggle('hidden', !isFlyer);
      if (isFlyer) ui.vehAlt.textContent = `ALT ${Math.max(0, Math.round(pv.pos.y - 0.85))}m · VTOL FLIGHT`;
    }
    if (ui.vehFlightHint) ui.vehFlightHint.classList.toggle('hidden', !isFlyer);
    if (ui.btnFlyUp) {
      ui.btnFlyUp.classList.toggle('hidden', !isFlyer);
      if (isFlyer) ui.btnFlyUp.textContent = 'UP ↑';
    }
    if (ui.btnFlyDown) ui.btnFlyDown.classList.toggle('hidden', !isFlyer);
    ui.vehBoost.value = pv.boost * 100;
    const hullRatio = pv.hp / pv.maxHp;
    if (ui.vehHp) ui.vehHp.value = hullRatio * 100;
    if (ui.vehBoostLabel) {
      const label = hullRatio <= MIN_BOOST_HULL ? 'BOOST OFFLINE' : 'BOOST';
      if (ui.vehBoostLabel.textContent !== label) ui.vehBoostLabel.textContent = label;
    }
    ui.radioName.textContent = audio.getStation().name;
  } else {
    ui.vehiclePanel.classList.add('hidden');
    if (ui.btnFlyUp) {
      ui.btnFlyUp.classList.remove('hidden');
      if (ui.btnFlyUp.textContent !== 'JUMP') ui.btnFlyUp.textContent = 'JUMP';
    }
    if (ui.btnFlyDown) ui.btnFlyDown.classList.add('hidden');
  }

  // Context interact prompt
  let prompt = '';
  if (!state.playerVehicle) {
    const nearCar = vehicleMgr.findNearestVehicle(state.playerPos, 7.2);
    const nearKiosk = KIOSKS.find(k => Math.hypot(k.x - state.playerPos.x, k.z - state.playerPos.z) < 6.5);
    if (nearKiosk) prompt = `[E] ${nearKiosk.name} — Resupply HP/Armor/Ammo (₡100)`;
    else if (nearCar) {
      const action = nearCar.driver ? 'Hijack' : nearCar.spec.canFly ? 'Fly' : 'Drive';
      const tag = nearCar.spec.canFly ? ' [FLYING CAR]' : '';
      prompt = `[F] ${action} ${nearCar.spec.name}${tag}`;
    }
  }
  ui.interactPrompt.textContent = prompt;
  ui.interactPrompt.classList.toggle('hidden', !prompt);

  // Mission objective bar (+ mobile compact pill + distance meter)
  let missionTitleText = 'FIXER GIGS';
  let missionBodyText = 'Open the map to replay a completed gig.';
  let objectiveDistanceM = null;
  if (state.taxiJob) {
    missionTitleText = 'CYBER-CAB FARE';
    const job = state.taxiJob;
    const action = job.pickup ? 'Pick up passenger' : 'Drop off passenger';
    const hint = job.passengerApproaching ? 'Passenger approaching'
      : job.stopTime > 0 ? 'Hold position · ' + Math.min(100, Math.floor(job.stopTime / 0.85 * 100)) + '%'
      : job.atStop ? 'Brake to a stop' : 'Follow the marker';
    missionBodyText = action + ' at ' + job.spot.name + ' · ' + hint;
    objectiveDistanceM = Math.hypot(job.spot.x - state.playerPos.x, job.spot.z - state.playerPos.z);
  } else {
    const current = getActiveObjective();
    if (current?.step) {
      missionTitleText = current.label;
      const clock = current.step.type === 'checkpoint' ? ' · ' + formatRaceTime(state.raceElapsed) : '';
      const best = (current.step.type === 'checkpoint' || current.step.type === 'race_start') && state.raceBest !== null
        ? ' · BEST ' + formatRaceTime(state.raceBest) : '';
      objectiveDistanceM = Math.hypot(current.x - state.playerPos.x, current.z - state.playerPos.z);
      const distLabel = ` · ${Math.round(objectiveDistanceM)}m`;
      missionBodyText = current.step.prompt + clock + best + distLabel;
    }
  }
  ui.missionTitle.textContent = missionTitleText;
  ui.missionText.textContent = missionBodyText;
  if (ui.mobileMissionTitle) ui.mobileMissionTitle.textContent = missionTitleText;
  if (ui.mobileObjective) {
    ui.mobileObjective.textContent = objectiveDistanceM != null
      ? `${missionBodyText}`
      : missionBodyText;
  }
  if (ui.mobileMissionPill) ui.mobileMissionPill.classList.toggle('hidden', !state.started || state.mapOpen);
  if (ui.compass && objectiveDistanceM != null) {
    const bearing = Math.atan2(
      (state.taxiJob ? state.taxiJob.spot.x : getActiveObjective()?.x || 0) - state.playerPos.x,
      (state.taxiJob ? state.taxiJob.spot.z : getActiveObjective()?.z || 0) - state.playerPos.z
    );
    const relative = bearing - state.playerYaw;
    ui.compass.style.transform = `translate(-50%, -120%) rotate(${relative}rad)`;
    ui.compass.style.opacity = state.playerVehicle ? '0.35' : '0.85';
  }

  // Minimap refresh (~20fps for crisp radar with zero overhead)
  minimapTick += dt;
  if (minimapTick >= 0.05) {
    minimapTick = 0;
    const roadInstruction = minimap.drawMinimap({
      playerPos: state.playerPos,
      playerYaw: state.playerYaw,
      playerVehicle: state.playerVehicle,
      vehicles: vehicleMgr.vehicles,
      cops: charMgr.cops,
      drones: [...(worldSys.drones || []), ...(charMgr.drones || [])],
      wantedLevel: state.wanted,
      waypoint: wp,
      time: state.time
    });
    const instruction = roadInstruction || getFlightInstruction(wp, state.playerVehicle);
    const hint = ui.gpsInstruction;
    const roundedDistance = instruction ? Math.round(instruction.distance / 5) * 5 : 0;
    const label = instruction ? instruction.action + (roundedDistance > 0 ? ' · ' + roundedDistance + ' m' : '') : '';
    if (hint.textContent !== label) hint.textContent = label;
    hint.classList.toggle('hidden', !instruction);
  }

  scene.render();
});

window.addEventListener('resize', () => {
  engine.resize();
  resetRenderTiming();
});
