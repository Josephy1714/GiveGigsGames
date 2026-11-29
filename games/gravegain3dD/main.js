// GraveGain 3dD: Earth Criminal Simulator — Futuristic Washington, D.C.
// Built on the GraveGain3dC Babylon.js 9.37.0 Engine
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import {
  WORLD_BOUNDS, DISTRICTS, LANDMARKS, GARAGES, KIOSKS, MISSIONS, LORE_SHARDS, getDistrictAt,
  WANTED_TUNING, ECONOMY, GIG_BOARD, CAREERS, CAREER_XP_RANKS
} from './city-data.js';
import { buildFuturisticDC } from './city-builder.js';
import { createVehicleManager, MIN_BOOST_HULL } from './vehicles.js';
import { createCharacterManager } from './characters.js';
import { createHologramRange } from './hologram-targets.js';
import { createAudioEngine } from './audio.js';
import { playMissionCue, speakVoice, VOICE_ROLES } from './voices.js';
import { playPlayerVoiceLine } from './player-voice-lines.js';
import { playNpcVoiceClip } from './npc-voice-clips.js';
import { NPC_LINES } from './npc-lines.js';
import { createMinimap } from './minimap.js';
import { createWorldSystems } from './world-systems.js';
import { createAtmosphericSky, configurePostProcessing } from './graphics-upgrade.js';
import { createLightingRig, attachCharacterAO, updateLightingRig, setRigQualityTier, isAoBlobMesh } from './lighting-rig.js';
import { buildGunShops, findNearestGunShop, GUN_CATALOG, GUN_SHOPS } from './gunshop.js';
import {
  GUN_ITEMS, gunItemByIdx, createGunState, canFire, consumeShot,
  startReload, updateReload, cancelReload, ammoLabel
} from './guns.js';
import { buildFiringRanges, FIRING_RANGES } from './firing-range.js';
import { buildGenderClinics, findNearestGenderClinic, applyGenderToAvatar, GENDER_OPTIONS } from './gender-clinic.js';
import { applyRealisticHumanGraphics } from './human-realism.js';
import { ensureAnim, startDeath } from './realistic-animation.js';

const MAX_PLAYER_HP = 100;
const HEALTH_REGEN_DELAY = 5;
const HEALTH_REGEN_PER_SECOND = 12;
const MAX_STAMINA = 100;
const STAMINA_DRAIN_PER_SECOND = 22;
const STAMINA_REGEN_PER_SECOND = 18;
const GAME_VERSION = '1.0.0-phase1';
const GAME_YEAR = 2847;

const SAVE_KEY = 'gravegain3dd_dc_save_v3';
const SAVE_KEY_V2 = 'gravegain3dd_dc_save_v2';
const SAVE_KEY_V1 = 'gravegain3dd_dc_save_v1';

const WEAPONS = [
  { name: 'KINETIC FIST', damage: 52, cooldown: 0.34, range: 3.8, speed: 0, pellets: 1, spread: 0, melee: true, color: [0.4, 0.9, 1.0], ammo: Infinity, recoil: 0.032, shake: 0.18, bloom: 0.55 },
  { name: 'PULSE PISTOL', damage: 48, cooldown: 0.24, range: 65, speed: 95, pellets: 1, spread: 0.015, color: [0.15, 0.9, 1.0], ammo: Infinity, recoil: 0.028, shake: 0.15, bloom: 0.42 },
  { name: 'STREET SMG', damage: 24, cooldown: 0.09, range: 58, speed: 90, pellets: 1, spread: 0.055, color: [1.0, 0.82, 0.2], ammo: 180, recoil: 0.016, shake: 0.11, bloom: 0.32 },
  { name: 'RIOT SHOTGUN', damage: 22, cooldown: 0.52, range: 34, speed: 82, pellets: 6, spread: 0.12, color: [1.0, 0.45, 0.12], ammo: 42, recoil: 0.072, shake: 0.42, bloom: 0.95 },
  { name: 'RAIL CARBINE', damage: 96, cooldown: 0.68, range: 115, speed: 155, pellets: 1, spread: 0.004, color: [0.85, 0.32, 1.0], ammo: 24, recoil: 0.062, shake: 0.38, bloom: 0.78 },
  { name: "BUBBLE BLASTER", damage: 18, cooldown: 0.3, range: 34, speed: 31, pellets: 1, spread: 0.014, color: [0.28,0.92,1], ammo: 90, resupply: 120, recoil: 0.024, shake: 0.15, bloom: 0.55, size: 2.7 },
  { name: "DISCO STAR", damage: 13, cooldown: 0.43, range: 49, speed: 76, pellets: 6, spread: 0.13, color: [0.93,0.24,1], ammo: 65, resupply: 85, recoil: 0.024, shake: 0.15, bloom: 0.55, rainbow: true },
  { name: "BOOMERANG BEAM", damage: 46, cooldown: 0.53, range: 67, speed: 55, pellets: 1, spread: 0.01, color: [0.35,1,0.38], ammo: 45, resupply: 60, recoil: 0.024, shake: 0.15, bloom: 0.55, curve: 0.92 },
  { name: "POGO POPPER", damage: 28, cooldown: 0.38, range: 52, speed: 66, pellets: 1, spread: 0.018, color: [1,0.47,0.12], ammo: 70, resupply: 90, recoil: 0.024, shake: 0.15, bloom: 0.55, bounces: 2 },
  { name: "CONFETTI CANNON", damage: 6, cooldown: 0.64, range: 24, speed: 62, pellets: 13, spread: 0.33, color: [1,0.73,0.2], ammo: 40, resupply: 55, recoil: 0.024, shake: 0.15, bloom: 0.55, rainbow: true, confetti: true },
  { name: "MOONBALL LAUNCHER", damage: 24, cooldown: 0.75, range: 56, speed: 37, pellets: 1, spread: 0.02, color: [0.68,0.61,1], ammo: 30, resupply: 42, recoil: 0.024, shake: 0.15, bloom: 0.55, lob: true, splash: true },
  { name: "GLITCH GLITTER", damage: 15, cooldown: 0.13, range: 46, speed: 71, pellets: 1, spread: 0.01, color: [0.99,0.22,0.65], ammo: 105, resupply: 145, recoil: 0.024, shake: 0.15, bloom: 0.55, wave: true },
];

// BUILD-11: merge canonical gun-item defs (id/price/magSize/reloadTime) onto each
// WEAPONS row and attach live mag/reserve reload state. `ammo` is kept as the
// reserve pool so kiosk/save/telemetry shapes stay compatible.
for (const w of WEAPONS) {
  const item = gunItemByIdx(WEAPONS.indexOf(w));
  w.id = item.id;
  w.price = item.price;
  w.magSize = item.magSize;
  w.reloadTime = item.reloadTime;
  const st = createGunState(item);
  w.mag = st.mag;
  w.reserve = st.reserve;
  // Keep the legacy `ammo` field as an alias for reserve while the magazine
  // state uses the new split-ammo model throughout HUD, reload and kiosk code.
  Object.defineProperty(w, 'ammo', {
    configurable: true,
    enumerable: true,
    get() { return this.reserve; },
    set(value) { this.reserve = value; }
  });
  w.reloading = false;
  w.reloadT = 0;
}

// Drive-by tuning per micro ride: muzzle origin = rider hand height above v.pos.y;
// cooldown/spread scale with speed; recoil scales per-ride feel. Cars (no allowDriveby) never read this.
const MICRO_DRIVEBY = {
  bike:        { hand: 1.45, cd: 1.00, recoil: 1.00 },
  ebike:       { hand: 1.45, cd: 1.00, recoil: 1.00 },
  escooter:    { hand: 1.35, cd: 1.05, recoil: 1.10 },
  scooter:     { hand: 1.35, cd: 1.05, recoil: 1.10 },
  esk8:        { hand: 1.10, cd: 1.15, recoil: 1.35 },
  eskate:      { hand: 1.45, cd: 1.05, recoil: 1.20 },
  hoverboard:  { hand: 1.10, cd: 1.15, recoil: 1.35 },
  hoverbike:   { hand: 1.50, cd: 1.00, recoil: 0.80 },
  hover_surf:  { hand: 1.20, cd: 1.10, recoil: 1.15 },
};
function microDriveby(v) { return (v && v.spec && v.spec.allowDriveby) ? (MICRO_DRIVEBY[v.spec.id] || { hand: 1.35, cd: 1.05, recoil: 1.10 }) : null; }
function drivebyMuzzleHeight(v) { const t = microDriveby(v); return t ? t.hand : 1.45; }
function drivebySpeedN(v) { return (!v || !v.spec) ? 0 : Math.min(1, Math.abs(v.speed || 0) / Math.max(1, v.spec.maxSpeed)); }

const PARTY_COLORS = [[1, 0.23, 0.52], [0.22, 0.88, 1], [1, 0.78, 0.16], [0.35, 1, 0.44]];

function segmentPointDistanceSq(pointX, pointY, pointZ, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const dz = end.z - start.z;
  const lengthSq = dx * dx + dy * dy + dz * dz;
  const t = lengthSq > 1e-8
    ? Math.max(0, Math.min(1, ((pointX - start.x) * dx + (pointY - start.y) * dy + (pointZ - start.z) * dz) / lengthSq))
    : 0;
  const ox = start.x + dx * t - pointX;
  const oy = start.y + dy * t - pointY;
  const oz = start.z + dz * t - pointZ;
  return ox * ox + oy * oy + oz * oz;
}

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
  heatPill: document.getElementById('heat-state'),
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
  careerRank: document.getElementById('career-rank'),
  careerRep: document.getElementById('career-rep'),
  careerProgress: document.getElementById('career-progress'),
  careerGigs: document.getElementById('career-gigs'),
  careerFares: document.getElementById('career-fares'),
  careerHijacks: document.getElementById('career-hijacks'),
  careerKills: document.getElementById('career-kills'),
  careerDistance: document.getElementById('career-distance'),
  careerHeat: document.getElementById('career-heat'),
  careerReleases: document.getElementById('career-releases'),
  careerLadder: document.getElementById('career-ladder'),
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

// ---- Slice 7: quality-tier detail state (additive; base renderScales/timing untouched) ----
let slice7Stars = null;
let slice7Citadel = null;
let slice7Shimmers = null;
let slice7Beams = null;
let slice7Pods = null;
let slice7CullTimer = 0;
let slice7ActiveDirty = false;
let slice7QualityHidden = false;

function applyRenderScaleDetail(idx) {
  if (idx <= 0) glow.intensity = 0.58;
  else if (idx === 1) glow.intensity = 0.48;
  else glow.intensity = 0.35;
  if (slice7Stars && slice7Citadel) {
    if (idx >= 2) {
      for (const m of slice7Stars) m.setEnabled(false);
      for (const m of slice7Citadel) m.setEnabled(false);
      slice7QualityHidden = true;
    } else if (slice7QualityHidden) {
      for (const m of slice7Citadel) m.setEnabled(true);
      slice7QualityHidden = false;
    }
  }
}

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
  applyRenderScaleDetail(next);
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

const camera = new BABYLON.UniversalCamera('chaseCam', new BABYLON.Vector3(-25, 16, 48), scene);
camera.minZ = 0.2;
camera.maxZ = 950;
camera.fov = 1.02;

const chasePosition = new BABYLON.Vector3();
let chaseSubject = null;
let chaseDistance = 0;
let camTransition = 0; // Slice 7: V-key 1st/3rd toggle ease (0.25s, ~3 frames), no snap.
const slice7FpPos = new BABYLON.Vector3();
const slice7DirTarget = new BABYLON.Vector3();
const vehicleLook = { yaw: 0, pitch: 0, idle: 0 };

function turnVehicleCamera(yaw, pitch) {
  const angle = vehicleLook.yaw + yaw;
  vehicleLook.yaw = Math.atan2(Math.sin(angle), Math.cos(angle));
  vehicleLook.pitch = Math.max(-0.45, Math.min(0.62, vehicleLook.pitch + pitch));
  vehicleLook.idle = 0;
}

// Micro-rider pose (local; characters.js untouched). s = v.riderState from vehicles.js.
// Extended optional fields (all defaulted, backward-compatible): airborne, airTime,
// trick ('ollie'|'kickflip'|null), trickT (0..1), grind (bool), grindSide (-1|1),
// manual (0..1), crashT (sec since impact, 0 = none), pushing (kick-push glide),
// firing (drive-by trigger held), aimYaw (rider-relative look yaw), recoil (0..1),
// dismountT (0..1 stance->neutral blend). Existing limbs only.
function poseMicroRider(rig, specId, s, t) {
  if (!rig || !rig.root || !rig.torso || !rig.armL || !rig.armR || !rig.legL || !rig.legR) return;
  const style = specId === 'bike' || specId === 'ebike' ? 'cycle'
    : specId === 'escooter' || specId === 'scooter' ? 'scoot'
    : specId === 'esk8' || specId === 'eskate' ? 'board'
    : specId === 'hoverbike' ? 'bike-tuck' : 'surf';
  const lean = s ? Math.min(1, s.spdN || 0) : 0;
  const steer = s ? s.steer || 0 : 0;
  const mount = s ? s.mountT ?? 1 : 1;
  const crouch = 1 - mount;
  const crashT = s ? s.crashT || 0 : 0;
  const crashing = crashT > 0;
  const airborne = !!(s && s.airborne);
  const airTime = (s && s.airTime) || 0;
  const trick = (s && s.trick) || null;
  const trickT = Math.max(0, Math.min(1, (s && s.trickT) || 0));
  const grinding = !!(s && s.grind);
  const grindSide = (s && s.grindSide) || 1;
  const manual = Math.max(0, Math.min(1, (s && s.manual) || 0));
  const firing = !!(s && s.firing);
  rig._aimBlend = (rig._aimBlend ?? 0) + ((firing ? 1 : 0) - (rig._aimBlend ?? 0)) * 0.18;
  const aimBlend = rig._aimBlend;
  const aimYaw = Math.max(-1.1, Math.min(1.1, (s && s.aimYaw) || 0));
  const recoil = Math.max(0, Math.min(1, (s && s.recoil) || 0));
  const dismount = Math.max(0, Math.min(1, (s && s.dismountT) || 0));
  const stanceW = 1 - dismount;
  rig.root.position.y -= crouch * 0.55;
  if (crashing) {
    const k = Math.max(0, crashT);
    rig.root.rotation.x = Math.sin(k * 9.0) * 0.55 * k;
    rig.root.rotation.z = Math.cos(k * 7.3) * 0.6 * k;
    const amp = Math.min(1, crashT * 1.4);
    rig.torso.rotation.set(Math.sin(crashT * 11) * 0.5 * amp, 0, Math.cos(crashT * 8.2) * 0.4 * amp);
    rig.armL.rotation.set(Math.sin(t * 31) * 1.3 * amp, 0, 1.1 * amp);
    rig.armR.rotation.set(Math.sin(t * 37 + 1.7) * 1.3 * amp, 0, -1.1 * amp);
    rig.legL.rotation.set(Math.sin(t * 41 + 0.6) * 1.1 * amp, 0, 0);
    rig.legR.rotation.set(Math.sin(t * 35 + 2.9) * 1.1 * amp, 0, 0);
    return;
  }
  rig.root.rotation.x *= 0.8;
  rig.root.rotation.z *= 0.8;
  if (style === 'cycle') {
    const stand = (s && s.sprint) ? 1 : 0;
    rig.root.position.y += stand * 0.08;
    rig.torso.rotation.set(((s && s.sprint ? 0.55 : 0.18 + lean * 0.25) + crouch * 0.5) * stanceW, 0, 0);
    rig.armL.rotation.set((-0.9 - lean * 0.3) * stanceW, 0, 0.08 * stanceW);
    rig.armR.rotation.set((-0.9 - lean * 0.3) * stanceW, 0, -0.08 * stanceW);
    const ped = t * (4 + lean * 10);
    rig.legL.rotation.set((Math.sin(ped) * 0.85 - crouch * 0.9) * stanceW, 0, 0);
    rig.legR.rotation.set((-Math.sin(ped) * 0.85 - crouch * 0.9) * stanceW, 0, 0);
  } else if (style === 'scoot') {
    rig.torso.rotation.set((0.12 + lean * 0.18 + crouch * 0.55) * stanceW, 0, 0);
    rig.armL.rotation.set(-0.85 * stanceW, 0, 0.06 * stanceW);
    rig.armR.rotation.set((-0.85 - steer * 0.25) * stanceW, 0, -0.06 * stanceW);
    const kick = Math.sin(t * 7) > 0.6 ? 0.55 : 0.12;
    rig.legL.rotation.set(-0.08 * stanceW, 0, 0);
    rig.legR.rotation.set((kick - crouch * 0.7) * stanceW, 0, 0);
  } else if (style === 'board') {
    const push = (s && s.pushing) || (specId === 'eskate' && Math.sin(t * 7) > 0.55) ? 0.9 : -0.35;
    rig.torso.rotation.set((0.30 + lean * 0.25 - (s && s.braking ? 0.22 : 0) + crouch * 0.4) * stanceW, 0.55 * stanceW, -steer * 0.25 * stanceW);
    rig.armL.rotation.set((-0.3 - steer * 0.5) * stanceW, 0, 0.7 * stanceW);
    rig.armR.rotation.set((-0.3 + steer * 0.5) * stanceW, 0, -0.7 * stanceW);
    rig.legL.rotation.set(-0.5 * stanceW, 0, 0);
    rig.legR.rotation.set(push * stanceW, 0, 0);
  } else if (style === 'bike-tuck') {
    rig.torso.rotation.set((0.62 + crouch * 0.3 - (s && s.boosting ? 0.12 : 0)) * stanceW, 0, 0);
    rig.armL.rotation.set(-1.1 * stanceW, 0, 0.05 * stanceW);
    rig.armR.rotation.set(-1.1 * stanceW, 0, -0.05 * stanceW);
    const tb = (-0.9 - lean * 0.25 - crouch * 0.4) * stanceW;
    rig.legL.rotation.set(tb, 0, 0);
    rig.legR.rotation.set(tb, 0, 0);
  } else {
    rig.torso.rotation.set((0.34 + lean * 0.2 + crouch * 0.45) * stanceW, 0.6 * stanceW, -steer * 0.3 * stanceW);
    rig.armL.rotation.set(-0.25 * stanceW, 0, 0.85 * stanceW);
    rig.armR.rotation.set(-0.25 * stanceW, 0, -0.85 * stanceW);
    rig.legL.rotation.set((-0.55 - lean * 0.2 - crouch * 0.5) * stanceW, 0, 0);
    rig.legR.rotation.set((-0.45 - lean * 0.2 - crouch * 0.5) * stanceW, 0, 0);
    rig.root.position.y += Math.sin(t * 3.4) * 0.03;
  }
  if (grinding) {
    rig.torso.rotation.x = (0.72 + lean * 0.1) * stanceW;
    rig.torso.rotation.z = 0.12 * grindSide * stanceW;
    rig.armL.rotation.set(-0.2, 0, 1.25 * stanceW);
    rig.armR.rotation.set(-0.2, 0, -1.25 * stanceW);
    rig.legL.rotation.set(-0.95 * stanceW, 0, 0);
    rig.legR.rotation.set(0.45 * stanceW, 0, 0);
    rig.root.position.y -= 0.12;
  } else if (airborne) {
    const pop = (trick === 'ollie' || trick === 'kickflip') ? Math.sin(trickT * Math.PI) : 0;
    const bal = Math.max(pop, Math.min(0.6, airTime * 1.2));
    rig.torso.rotation.x += 0.15 * bal;
    rig.legL.rotation.x += (-1.05 - rig.legL.rotation.x) * bal;
    rig.legR.rotation.x += (-1.05 - rig.legR.rotation.x) * bal;
    rig.armL.rotation.z += (1.15 - rig.armL.rotation.z) * bal;
    rig.armL.rotation.x += (-0.4 - rig.armL.rotation.x) * bal;
    rig.armR.rotation.z += (-1.15 - rig.armR.rotation.z) * bal;
    if (trick === 'kickflip') {
      const fl = Math.sin(trickT * Math.PI * 2);
      rig.legL.rotation.x += fl * 0.5;
      rig.legR.rotation.x -= fl * 0.5;
      rig.armL.rotation.x += -0.5 * pop;
    }
    if (pop > 0) rig.root.position.y += pop * 0.35;
  }
  if (manual > 0.01 && !grinding) {
    rig.torso.rotation.x += -0.42 * manual * stanceW;
    rig.armL.rotation.x += -0.35 * manual * stanceW;
    rig.armR.rotation.x += -0.35 * manual * stanceW;
    rig.legL.rotation.x += (0.25 - rig.legL.rotation.x) * manual * 0.7;
    rig.root.position.y -= 0.06 * manual;
  }
  if (s && s.braking) rig.torso.rotation.x -= 0.18 * stanceW;
  if (aimBlend > 0.01) {
    rig.armR.rotation.x = rig.armR.rotation.x * (1 - aimBlend) + (-1.3 - recoil * 0.28) * aimBlend;
    rig.armR.rotation.y = aimYaw * aimBlend;
    rig.armR.rotation.z *= (1 - aimBlend);
    rig.torso.rotation.y += aimYaw * 0.35 * aimBlend;
  }
  rig.root.rotation.z += (-steer * 0.18 - rig.root.rotation.z) * 0.35;
}

function updateChaseCamera(subject, anchor, desired, dt, followRate) {
  const changedSubject = chaseSubject !== subject;
  if (changedSubject) {
    chaseSubject = subject;
    // Slice 7: ease into the new subject during the V-key transition window, snap otherwise.
    if (camTransition > 0) {
      BABYLON.Vector3.LerpToRef(chasePosition, desired, 1 - Math.exp(-dt * followRate * 4), chasePosition);
    } else {
      chasePosition.copyFrom(desired);
    }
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
const gunShopSys = buildGunShops(scene, city);
const firingRangeSys = buildFiringRanges(scene, city);
const genderClinicSys = buildGenderClinics(scene, city);
applyRealisticHumanGraphics(scene, charMgr);
const audio = createAudioEngine();
// Voice unlock: browsers gate AudioContext behind a user gesture, and one-shot
// voice lines (briefings, rank-ups) must not die if the first attempt lands
// while the context is still suspended — every input retries the resume.
const unlockAudio = () => { try { audio.ensureCtx(); } catch { /* engine not ready */ } };
window.addEventListener('pointerdown', unlockAudio);
window.addEventListener('keydown', unlockAudio);
const minimap = createMinimap(miniCanvas, fullMapCanvas);
const worldSys = createWorldSystems(scene, city);
// BUILD-13: Metro-Sec hologram firing range — human targets with holo shader
// look, hit flash, ragdoll-lite fall/dissolve and respawn waves. Rewards and
// banners route through the shared combat helpers so economy stays in main.js.
const holoRange = createHologramRange(scene, city, {
  // The range spawns its first wave while module setup is still running. Defer
  // its banner until `state` and the HUD handlers below have initialized.
  onBanner: (text, color, dur) => queueMicrotask(() => showBanner(text, color, dur)),
  onTargetDown: (info) => {
    worldSys.spawnSparks(new BABYLON.Vector3(info.x, info.y + 1.1, info.z), 'cyan', 10);
    triggerHitmarker(true);
    addTrauma(0.12);
    addCash(info.reward);
    audio.playCash();
    state.playerStats.kills++;
    if (state.playerStats.kills % 2 === 0) playPlayerVoiceLine(audio, state.genderId, 'kill');
    saveProgress();
  },
  onWaveClear: (clearedWave, bonus) => {
    addCash(bonus);
    audio.playCash();
    saveProgress();
    void clearedWave;
  }
});
const skySys = createAtmosphericSky(scene);

// ---- Slice 7: per-frame lighting/quality upkeep (shadows, spot pool, culls) ----
const slice7CasterCache = new Map();
function slice7MeshesFor(root) {
  let arr = slice7CasterCache.get(root);
  if (!arr) {
    arr = root.getChildMeshes(false);
    slice7CasterCache.set(root, arr);
  }
  return arr;
}

function updateSlice7Quality(dt, daylight) {
  // Single shadow map off at the lowest quality tier.
  if (renderScaleIndex >= 2) {
    if (dirLight.shadowEnabled !== false) dirLight.shadowEnabled = false;
  } else if (dirLight.shadowEnabled !== true) {
    dirLight.shadowEnabled = true;
  }

  slice7CullTimer -= dt;
  const refresh = slice7CullTimer <= 0;
  if (refresh) slice7CullTimer = 0.25;

  // Shadow casters: player avatar + player vehicle + nearest 8 vehicles (throttled).
  if (refresh && dirLight.shadowEnabled) {
    const list = shadowGen.getShadowMap().renderList;
    list.length = 0;
    const avRoot = charMgr.playerAvatar && charMgr.playerAvatar.root;
    if (avRoot && avRoot.isEnabled()) {
      // BUILD-17 AO contact discs ground the avatar; they must not cast.
      for (const m of slice7MeshesFor(avRoot)) if (m.isEnabled() && !isAoBlobMesh(m)) list.push(m);
    }
    const pv = state.playerVehicle;
    if (pv) {
      for (const m of slice7MeshesFor(pv.root)) if (m.isEnabled()) list.push(m);
    }
    const others = [];
    for (const v of vehicleMgr.vehicles) {
      if (v === pv) continue;
      const dx = v.pos.x - state.playerPos.x;
      const dz = v.pos.z - state.playerPos.z;
      if (dx * dx + dz * dz < 120 * 120) others.push([dx * dx + dz * dz, v]);
    }
    others.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < Math.min(8, others.length); i++) {
      for (const m of slice7MeshesFor(others[i][1].root)) if (m.isEnabled()) list.push(m);
    }
  }

  // Star/citadel visibility follows the quality tier (stars re-enabled by updateSky).
  if (renderScaleIndex >= 2) {
    if (!slice7QualityHidden) {
      for (const m of slice7Stars) m.setEnabled(false);
      for (const m of slice7Citadel) m.setEnabled(false);
      slice7QualityHidden = true;
    }
  } else if (slice7QualityHidden) {
    for (const m of slice7Citadel) m.setEnabled(true);
    slice7QualityHidden = false;
  }

  // Distance-cull far shimmers/beams/pods beyond 300m (hysteresis re-enable at 280m).
  if (refresh) {
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
    const cullFar = (arr) => {
      for (const m of arr) {
        const wp = m.getAbsolutePosition();
        const dx = wp.x - cx, dy = wp.y - cy, dz = wp.z - cz;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > 300 * 300) {
          if (m.isEnabled()) { m.setEnabled(false); m._slice7Culled = true; }
        } else if (m._slice7Culled && d2 < 280 * 280) {
          m.setEnabled(true);
          m._slice7Culled = false;
        }
      }
    };
    cullFar(slice7Shimmers);
    cullFar(slice7Beams);
    cullFar(slice7Pods);
  }

  // VTOL/headlight pool: 2 SpotLights max, player-only.
  const nightF = Math.min(1, Math.pow(1 - daylight, 1.5) + stormCover * 0.38);
  const pv = state.playerVehicle;
  const head = slice7Spots[0];
  const belly = slice7Spots[1];
  if (pv && !pv.spec.canFly && pv.grounded !== false && nightF > 0.03) {
    const dx = Math.sin(pv.rotY), dz = Math.cos(pv.rotY);
    head.position.set(pv.pos.x + dx * 2.4, pv.pos.y + 1.15, pv.pos.z + dz * 2.4);
    head.direction.set(dx, -0.16, dz);
    head.intensity = 0.5 + nightF * 2.4;
  } else {
    head.intensity = 0;
  }
  if (pv && pv.spec.canFly && !pv.grounded) {
    belly.position.set(pv.pos.x, pv.pos.y - 0.5, pv.pos.z);
    belly.direction.set(0, -1, 0);
    belly.intensity = 0.6 + nightF * 2.0;
  } else {
    belly.intensity = 0;
  }

  // Refreeze the active-mesh list when meshes were added/removed (frozen behind graphicsLost).
  // Freeze always happens after a frame evaluates (see onAfterRender below), never pre-render.
  if (slice7ActiveDirty && !graphicsLost) {
    try { scene.unfreezeActiveMeshes(); } catch (err) { /* keep rendering unfrozen */ }
    slice7ActiveDirty = false;
    slice7FreezeQueued = true;
  }
}

// ---- Slice 7: lighting/shadow/quality kit (additive; base hemi/dir/camera values kept) ----
const shadowGen = new BABYLON.ShadowGenerator(2048, dirLight);
shadowGen.useBlurExponentialShadowMap = true;
shadowGen.blurKernel = 16;
// Ground/buildings present at world-build time receive shadows.
const slice7Receivers = scene.meshes.slice();
for (const m of slice7Receivers) {
  try { m.receiveShadows = true; } catch (err) { /* non-mesh nodes */ }
}
// Cache far-field dressing for quality-tier + distance culls.
slice7Stars = scene.meshes.filter(m => (m.name || '').startsWith('st-'));
slice7Citadel = scene.meshes.filter(m => (m.name || '').startsWith('hc-'));
slice7Shimmers = scene.meshes.filter(m => (m.name || '').startsWith('sh-'));
slice7Beams = scene.meshes.filter(m => (m.name || '').startsWith('beam-'));
slice7Pods = scene.meshes.filter(m => (m.name || '').startsWith('orb-pod-'));
// Player-only light pool: [0] ground headlight spot, [1] VTOL belly spot.
const slice7Spots = [];
for (let i = 0; i < 2; i++) {
  const s = new BABYLON.SpotLight('slice7-spot-' + i,
    new BABYLON.Vector3(0, 6, 0), new BABYLON.Vector3(0, -1, 0), Math.PI / 3.2, 2, scene);
  s.diffuse = new BABYLON.Color3(0.78, 0.87, 1.0);
  s.specular = new BABYLON.Color3(0.6, 0.7, 1.0);
  s.intensity = 0;
  slice7Spots.push(s);
}
// BUILD-17 cinematic rig: rim/fill, tuned shadows, ACES verify, human AO.
const lightRig = createLightingRig(scene, { dirLight, shadowGen, camera });
attachCharacterAO(scene, lightRig, charMgr);
// Freeze verifiably-static city geometry (skip parented, instanced, and animated dressing).
const slice7Animated = /spire-ring|pentagon-radar|holo-drive|sculp|shard-|gar-|skycar|boat|train|metro|water|river|pool|basin|aurora|tether|climber|sun-|halo|horizon|orbital|flyer-|sh-|beam-|st-|hc-|orb-pod-|drone|rain|vfx|vp|rd-/i;
for (const m of slice7Receivers) {
  if (!m || m.parent) continue;
  if (typeof m.freezeWorldMatrix !== 'function') continue;
  if (m.isWorldMatrixFrozen) continue;
  if ((m.getClassName && m.getClassName() || '') === 'InstancedMesh') continue;
  if (slice7Animated.test(m.name || '')) continue;
  try { m.freezeWorldMatrix(); } catch (err) { /* leave dynamic */ }
}
let slice7FreezeQueued = true; // freeze after the first evaluated render, never pre-render.
scene.onAfterRenderObservable.add(() => {
  if (!slice7FreezeQueued || graphicsLost || document.hidden) return;
  slice7FreezeQueued = false;
  try {
    scene.freezeActiveMeshes();
    slice7ActiveDirty = false;
  } catch (err) { /* keep rendering unfrozen */ }
});
scene.onNewMeshAddedObservable.add(() => { slice7ActiveDirty = true; });
scene.onMeshRemovedObservable.add(() => { slice7ActiveDirty = true; });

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
  genderId: 'male',
  ownedGuns: ['pulse'],
  rangeBest: 0,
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
  // Slice 4: heat model (0..100 float, clamped with headroom so the 110 tuning tier is reachable).
  // `wanted` stays the 0-5 display tier derived from heat; `wantedCooldown` mirrors `searchTimer`.
  heat: 0,
  heatState: 'clean', // clean | witnessed | pursuit | search | evaded
  searchTimer: 0,
  evadeTimer: 0,
  bustedCooldown: 0,
  bustFreeze: 0,
  noiseEvent: { x: 0, z: 0, radius: 0, level: 0, t: -999 },
  lastKnownPos: null,
  ownedVehicles: [],
  playerStats: { kills: 0, hijacks: 0, faresCompleted: 0, cloaksUsed: 0, distanceDriven: 0, timeWanted: 0, diplomaticReleases: 0 },
  careerXP: {}, // gigId -> xp; drives CAREERS ranks + rank pay in city-data.js
  gigOffers: [],
  activeGigTimers: {},
  repairCostsPaid: 0,
  smokeTimer: 0,
  // Slice 5: hijack/hotwire session state, exit engine binding, gig flow, race countdown.
  hotwire: null, // { vid, t, dur } — 1.2s progress, cancelled by damage
  lastExitVehicle: null, // vehicle id whose engine stays bound after exit
  lastExitTimer: 0, // 8s re-enter window
  missionTimeLeft: null, // per-mission timeLimit countdown (m6)
  raceCountdown: null, // 3-2-1 GO seconds remaining for m3 race_start
  raceGateLock: null, // { x, z, radius } gate the countdown is pinned to
  raceCountdownTick: -1,
  taxiRating: 5.0,
  promptCooldown: 0,
  // Slice 13: pause/help overlays, first-run coach, persisted settings row.
  paused: false, // Esc/P freeze (rAF renders, sim halted, audio suspended)
  helpOpen: false, // H help modal
  tutorialDone: false, // first-run coach completed (persisted; skippable/resumable)
  tutorialStep: 0, // 0 move · 1 enter car · 2 drive · 3 map · 4 gig
  tutorialActive: false, // coach toast visible this run
  tutorialDriveAccum: 0, // metres driven toward step 2 while coaching
  settings: { master: 0.8, radio: 0.8, engine: 0.8, muted: false, reduceFlash: false, minimapZoom: 1 }
};

// Slice 4: reusable per-frame context for charMgr.update (mutated, never reallocated).
const heatCtx = { heat: 0, heatState: 'clean', noiseEvent: null, lastKnownPos: null, searchTimer: 0 };

function loadSave() {
  let raw = null;
  try {
    raw = JSON.parse(localStorage.getItem(SAVE_KEY));
  } catch { raw = null; }
  if (!raw) {
    try {
      raw = JSON.parse(localStorage.getItem(SAVE_KEY_V2));
    } catch { raw = null; }
  }
  if (!raw) {
    // Slice 4: v1 migration — parse the old key, then fill new defaults below.
    try {
      raw = JSON.parse(localStorage.getItem(SAVE_KEY_V1));
    } catch { raw = null; }
  }
  try {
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
        state.heat = state.wanted > 0 ? WANTED_TUNING.thresholds[state.wanted - 1] + 1 : 0;
        state.heatState = state.wanted > 0 ? 'search' : 'clean';
        state.searchTimer = state.wanted > 0 ? WANTED_TUNING.searchTime[Math.min(4, state.wanted)] : 0;
        state.wantedCooldown = state.searchTimer;
      }
    }
    // Slice 4: v2 fields (missing in v1 saves — defaults from initial state stay).
    if (Number.isFinite(raw.heat)) {
      state.heat = Math.max(0, Math.min(120, raw.heat));
      state.wanted = deriveWantedTier();
      state.heatState = state.wanted > 0 ? 'search' : 'clean';
      state.searchTimer = state.wanted > 0 ? WANTED_TUNING.searchTime[Math.min(4, state.wanted)] : 0;
      state.wantedCooldown = state.searchTimer;
    }
    if (Array.isArray(raw.ownedVehicles)) state.ownedVehicles = raw.ownedVehicles;
    if (typeof raw.genderId === 'string' && GENDER_OPTIONS.some((g) => g.id === raw.genderId)) state.genderId = raw.genderId;
    if (Array.isArray(raw.ownedGuns)) state.ownedGuns = raw.ownedGuns.filter((g) => typeof g === 'string');
    if (Number.isFinite(raw.rangeBest) && raw.rangeBest >= 0) state.rangeBest = raw.rangeBest;
    if (raw.playerStats && typeof raw.playerStats === 'object') {
      state.playerStats = { ...state.playerStats, ...raw.playerStats };
    }
    if (raw.careerXP && typeof raw.careerXP === 'object') {
      const clean = {};
      for (const [k, v] of Object.entries(raw.careerXP)) {
        if (typeof k === 'string' && Number.isFinite(Number(v)) && Number(v) >= 0) clean[k] = Math.floor(Number(v));
      }
      state.careerXP = clean;
    }
    if (Array.isArray(raw.gigOffers)) state.gigOffers = raw.gigOffers;
    const gigCd = raw.gigCooldowns || raw.activeGigTimers;
    if (gigCd && typeof gigCd === 'object') state.activeGigTimers = gigCd;
    if (Number.isFinite(raw.repairCostsPaid) && raw.repairCostsPaid >= 0) state.repairCostsPaid = raw.repairCostsPaid;
    // Slice 13: tutorial + settings row (missing in older saves — defaults above stay).
    if (raw.tutorialDone === true) { state.tutorialDone = true; state.tutorialActive = false; }
    if (Number.isInteger(raw.tutorialStep) && raw.tutorialStep >= 0 && raw.tutorialStep <= 4 && !state.tutorialDone) {
      state.tutorialStep = raw.tutorialStep;
    }
    if (raw.settings && typeof raw.settings === 'object') {
      const s = raw.settings;
      if (Number.isFinite(s.master)) state.settings.master = Math.max(0, Math.min(1, s.master));
      if (Number.isFinite(s.radio)) state.settings.radio = Math.max(0, Math.min(1, s.radio));
      if (Number.isFinite(s.engine)) state.settings.engine = Math.max(0, Math.min(1, s.engine));
      if (typeof s.muted === 'boolean') state.settings.muted = s.muted;
      if (typeof s.reduceFlash === 'boolean') state.settings.reduceFlash = s.reduceFlash;
      if (Number.isFinite(s.minimapZoom)) state.settings.minimapZoom = Math.max(0.5, Math.min(3, s.minimapZoom));
    } else {
      // Slice 10 legacy keys: fold the standalone rows into the settings row.
      try {
        if (typeof audio !== 'undefined' && audio.getSavePayload) {
          const legacy = audio.getSavePayload();
          if (typeof legacy.muted === 'boolean') state.settings.muted = legacy.muted;
          if (Number.isFinite(legacy.masterVolume)) state.settings.master = Math.max(0, Math.min(1, legacy.masterVolume));
          if (Number.isFinite(legacy.radioVolume)) state.settings.radio = Math.max(0, Math.min(1, legacy.radioVolume));
          if (Number.isFinite(legacy.engineVolume)) state.settings.engine = Math.max(0, Math.min(1, legacy.engineVolume));
        }
      } catch { /* storage blocked: keep defaults */ }
    }
  } catch { /* ignore */ }
}

// Slice 13: apply the persisted settings row to engine + DOM before the first frame.
function applySettingsToEngine() {
  const s = state.settings;
  try {
    audio.applySavePayload({ muted: s.muted, masterVolume: s.master, radioVolume: s.radio, engineVolume: s.engine });
  } catch { /* audio not ready: volumes apply on next ensureCtx */ }
  try { minimap.setRadarZoom(s.minimapZoom); } catch { /* ignore */ }
  document.documentElement.classList.toggle('reduce-flash', !!s.reduceFlash);
  const setRange = (id, v) => { const el = document.getElementById(id); if (el) el.value = String(Math.round(v * 100)); };
  setRange('setting-volume-master', s.master);
  setRange('setting-volume-radio', s.radio);
  setRange('setting-volume-engine', s.engine);
  const muteBox = document.getElementById('setting-audio-mute');
  if (muteBox) muteBox.checked = !!s.muted;
  const flashBox = document.getElementById('setting-reduce-flash');
  if (flashBox) flashBox.checked = !!s.reduceFlash;
  const zoom = document.getElementById('setting-minimap-zoom');
  if (zoom) zoom.value = String(s.minimapZoom);
  const muteBtn = document.getElementById('btn-mute');
  if (muteBtn) muteBtn.textContent = s.muted ? '🔇' : '🔊';
}

// Slice 4: every localStorage write goes through here so failures warn visibly.
function persistSave(data) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    showBanner('SAVE FAILED · STORAGE BLOCKED — PROGRESS NOT SAVED', '#f97316', 3.0);
  }
}

function saveProgress() {
  persistSave({
    v: 2,
    cash: state.cash,
    heat: state.heat,
    wanted: state.wanted,
    ownedVehicles: state.ownedVehicles,
    playerStats: state.playerStats,
    careerXP: state.careerXP,
    gigOffers: state.gigOffers,
    gigCooldowns: state.activeGigTimers,
    repairCostsPaid: state.repairCostsPaid,
    completedMissions: state.completedMissions,
    collectedShards: state.collectedShards,
    activeMissionIdx: state.activeMissionIdx,
    missionStep: state.missionStep,
    raceElapsed: state.raceElapsed,
    raceBest: state.raceBest,
    missionWanted: MISSIONS[state.activeMissionIdx]?.steps[state.missionStep]?.type === 'lose_wanted' ? state.wanted : 0,
    tutorialDone: state.tutorialDone,
    tutorialStep: state.tutorialStep,
    settings: { ...state.settings },
    genderId: state.genderId,
    ownedGuns: state.ownedGuns,
    rangeBest: state.rangeBest
  });
}
loadSave();
applyGenderToAvatar(charMgr, state.genderId);
applySettingsToEngine();
// Slice 4: persist on mission step / cash / shard / busted / wasted changes too, not only raceElapsed.
window.addEventListener('pagehide', () => { saveProgress(); });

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
  if (state.settings.reduceFlash) return; // Slice 13: photosensitive-safe mode (CSS also kills strobing).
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
  cancelReload(WEAPONS[state.weaponIdx]); // switching cancels a reload in progress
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

// Slice 4: heat model. `wanted` is the 0-5 display tier derived from heat via WANTED_TUNING.
const WANTED_TIER_NAMES = ['CLEAN', 'SUSPICIOUS', 'PURSUIT', 'LOCKDOWN', 'LOCKDOWN', 'MAXIMUM'];
const HEAT_MAX = 120; // headroom above the 0..100 band so the 110 tuning tier is reachable.

function deriveWantedTier() {
  const th = WANTED_TUNING.thresholds;
  let tier = 0;
  for (let i = 0; i < th.length; i++) if (state.heat >= th[i]) tier = i + 1;
  return Math.max(0, Math.min(5, tier));
}

function setWantedTier() {
  const tier = deriveWantedTier();
  if (tier > state.wanted) {
    state.wanted = tier;
    showBanner(`METRO-SEC ALERT · ${WANTED_TIER_NAMES[tier]} ${'★'.repeat(tier)}`, '#f87171', 2.6);
  } else {
    state.wanted = tier;
  }
  return tier;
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

// Career ladder: per-gig XP ranks + rank pay (CAREERS / CAREER_XP_RANKS in city-data.js).
function careerInfo(gigId) {
  const career = CAREERS.find((c) => c.id === gigId) || { id: gigId, profession: 'FREELANCER', ranks: ['ROOKIE', 'PRO', 'ELITE', 'LEGEND'] };
  const xp = Math.max(0, Math.floor(Number(state.careerXP?.[gigId]) || 0));
  let idx = 0;
  for (let i = 1; i < CAREER_XP_RANKS.length; i++) if (xp >= CAREER_XP_RANKS[i].at) idx = i;
  const next = CAREER_XP_RANKS[idx + 1] || null;
  return { career, xp, idx, rankName: career.ranks[Math.min(idx, career.ranks.length - 1)], mult: CAREER_XP_RANKS[idx].mult, nextAt: next ? next.at : null };
}

function getTelemetrySnapshot() {
  const district = getDistrictAt(state.playerPos.x, state.playerPos.z) || DISTRICTS[0];
  const weapon = WEAPONS[state.weaponIdx];
  return {
    version: GAME_VERSION,
    year: GAME_YEAR,
    mode: state.playerVehicle ? 'driving' : 'onfoot',
    vehicleSpeed: state.playerVehicle ? Number(state.playerVehicle.speed) || 0 : null,
    vehiclePosition: state.playerVehicle ? {
      x: state.playerVehicle.pos.x,
      y: state.playerVehicle.pos.y,
      z: state.playerVehicle.pos.z
    } : null,
    vehicleName: state.playerVehicle?.spec?.id || null,
    inputKeys: [...keys],
    controlsForward: Boolean(state.lastControlsForward),
    vehicleGrounded: state.playerVehicle ? Boolean(state.playerVehicle.grounded) : null,
    vehicleWorldCollision: state.playerVehicle ? Boolean(state.playerVehicle.worldCollision) : null,
    vehicleThrottle: state.playerVehicle ? Number(state.playerVehicle.lastThrottle) || 0 : null,
    paused: Boolean(state.paused),
    mapOpen: Boolean(state.mapOpen),
    helpOpen: Boolean(state.helpOpen),
    bustFreeze: Number(state.bustFreeze) || 0,
    playerPos: {
      x: state.playerPos.x,
      y: state.playerPos.y,
      z: state.playerPos.z
    },
    playerYaw: state.playerYaw,
    playerPitch: state.playerPitch,
    hp: Math.round(state.hp),
    armor: Math.round(state.armor),
    stamina: Math.round(state.stamina),
    isSprinting: !!state.isSprinting,
    isVaulting: !!feel.traversal,
    wanted: state.wanted,
    activeDistrict: district.name,
    activeBiome: district.id,
    missionStep: missionStepLabel(),
    campaignMissionIndex: state.activeMissionIdx < 0 ? 0 : Math.min(9, state.activeMissionIdx),
    campaignCompleted: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10']
      .every((id) => state.completedMissions.includes(id)),
    dialogueOpen: !!state.dialogueOpen,
    activeNpcName: state.activeNpcName || '',
    rampTruckCount: vehicleMgr.vehicles.filter((vehicle) => vehicle.isRampTruck && vehicle.root?.isEnabled()).length,
    bloodDecalCount: state.bloodDecalCount,
    activeRagdolls: state.activeRagdolls,
    weaponIdx: state.weaponIdx,
    weaponName: weapon?.name || '',
    weaponAmmo: Number.isFinite(weapon?.mag) ? weapon.mag : Number.isFinite(weapon?.ammo) ? weapon.ammo : null,
    weaponReserve: Number.isFinite(weapon?.ammo) ? weapon.ammo : null,
    cash: state.cash,
    completedMissions: [...state.completedMissions],
    started: state.started
  };
}

window.GraveGainGame = getTelemetrySnapshot;
window.GraveGainGame.setAim = (yaw, pitch) => {
  if (!state.playerVehicle && Number.isFinite(yaw) && Number.isFinite(pitch)) {
    state.playerYaw = yaw;
    state.playerPitch = Math.max(-0.55, Math.min(0.75, pitch));
  }
};
window.GraveGainGame.getCombatTargets = () => {
  const origin = new BABYLON.Vector3(state.playerPos.x, state.playerPos.y + 1.45, state.playerPos.z);
  const nearby = [
    ...charMgr.civilians.filter((npc) => npc.state !== 'down').map((npc) => ({ x: npc.pos.x, y: npc.pos.y, z: npc.pos.z, kind: 'civilian' })),
    ...charMgr.cops.filter((npc) => npc.active).map((npc) => ({ x: npc.pos.x, y: npc.pos.y, z: npc.pos.z, kind: 'cop' })),
    // BUILD-13: live hologram range targets are valid combat targets (no heat).
    ...(typeof holoRange !== 'undefined' ? holoRange.targets.filter((t) => t.state === 'active' || t.state === 'spawning').map((t) => ({ x: t.pos.x, y: t.pos.y, z: t.pos.z, kind: 'holo' })) : [])
  ].sort((a, b) => {
    const ax = a.x - origin.x, ay = a.y + 1.1 - origin.y, az = a.z - origin.z;
    const bx = b.x - origin.x, by = b.y + 1.1 - origin.y, bz = b.z - origin.z;
    return ax * ax + ay * ay + az * az - (bx * bx + by * by + bz * bz);
  }).slice(0, 16);
  for (const target of nearby) {
    const point = new BABYLON.Vector3(target.x, target.y + 1.1, target.z);
    const clear = city.raycastOcclusion(origin, point, 0.05, false);
    if (BABYLON.Vector3.DistanceSquared(point, clear) < 0.0001) return [{ ...target, visible: true }];
  }
  return nearby.slice(0, 1).map((target) => ({ ...target, visible: false }));
};
// BUILD-13: hologram range state for smoke tests / debugging.
window.GraveGainGame.holoRange = () => (typeof holoRange !== 'undefined' ? holoRange.getState() : null);
window.GraveGainGame.fire = (opts = {}) => {
  if (opts && opts.force) state.fireCd = 0;
  fireWeapon();
};
window.GraveGainGame.selectWeapon = (idx) => selectWeapon(idx);
window.GraveGainGame.buyKiosk = () => buyAtKiosk();
window.GraveGainGame.toggleVehicle = () => toggleVehicle();
window.GraveGainGame.nearestVehicleDist = (opts = {}) => {
  const groundOnly = !!opts.groundOnly;
  const maxDist = Number.isFinite(opts.maxDist) && opts.maxDist >= 0 ? opts.maxDist : 80;
  let best = null;
  let bestD = maxDist;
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
    canFly: !!best.spec?.canFly,
    occupied: best.driver === 'ai' || best.driver === 'police'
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
  id: w.id,
  name: w.name,
  ammo: Number.isFinite(w.ammo) ? w.ammo : null,
  mag: Number.isFinite(w.mag) ? w.mag : null,
  reserve: Number.isFinite(w.ammo) ? w.ammo : null,
  reloading: !!w.reloading,
  resupply: w.resupply || null
}));
window.GraveGainGame.reload = () => tryReload();

// Reuses the single state.noiseEvent object — no per-frame allocation.
function emitNoiseEvent(x, z, radius, level, kind = null) {
  const n = state.noiseEvent;
  n.x = x; n.z = z; n.radius = radius; n.level = level; n.kind = kind; n.t = state.time;
}

function addHeat(amount, source = 'crime', pos = null) {
  if (!Number.isFinite(amount) || amount <= 0) return;
  state.heat = Math.max(0, Math.min(HEAT_MAX, state.heat + amount));
  const at = pos || state.playerPos;
  state.lastKnownPos = { x: at.x, z: at.z, t: state.time };
  emitNoiseEvent(at.x, at.z, 30, amount, source);
  if (state.heatState === 'clean' || state.heatState === 'evaded') state.heatState = 'witnessed';
  setWantedTier();
  if (state.wanted > 0) state.heatState = 'pursuit';
  state.searchTimer = WANTED_TUNING.searchTime[Math.min(4, state.wanted)];
  state.wantedCooldown = state.searchTimer; // migration alias
}

function addWanted(stars) {
  // Slice 4: legacy star API now maps onto the heat model.
  const target = Math.max(0, Math.min(5, Math.floor(stars)));
  if (target <= state.wanted) {
    state.searchTimer = Math.max(state.searchTimer, 8);
    state.wantedCooldown = state.searchTimer;
    return;
  }
  addHeat(Math.max(8, WANTED_TUNING.thresholds[target - 1] - state.heat + 1), 'crime', null);
}

function bumpWanted() {
  // Slice 4: one tier up through the heat model.
  const next = WANTED_TUNING.thresholds[Math.min(state.wanted, 4)];
  addHeat(Math.max(8, next - state.heat + 1), 'crime', null);
}

// Witness system: a crime only becomes wanted stars when a cop sees it happen
// or a phone caller finishes dialing. Kill the caller mid-call and nobody learns.
const CRIME_STARS = { gunfire: 1, crime: 1, hijack: 1, grandtheft: 2, vehicular: 2, murder: 2, mayhem: 1, copkill: 3, disturbance: 0, ramming: 0 };
function handleNpcVoice(npc, category) {
  if (!npc || !NPC_LINES[category]?.length) return;
  try { playNpcVoiceClip(audio, npc, category); } catch { /* recorded voice best-effort */ }
}
function handleCrimeWitnessed(crime) {
  const sev = CRIME_STARS[crime?.kind] ?? 1;
  if (!Number.isFinite(sev) || sev <= 0) return;
  addWanted(Math.max(sev, state.wanted));
  showBanner('SPOTTED BY METRO-SEC · CRIME WITNESSED', '#f97316', 3.0);
}
function handlePhoneStarted() {
  audio.playWantedSting?.(1);
  showBanner('WITNESS CALLING METRO-SEC — STOP THEM!', '#facc15', 4.0);
}
function handlePhoneReported(report) {
  const sev = CRIME_STARS[report?.kind] ?? 1;
  if (report?.caller) handleNpcVoice(report.caller, 'reported');
  if (Number.isFinite(sev) && sev > 0) addWanted(Math.max(sev, state.wanted));
  showBanner('REPORTED — METRO-SEC RESPONDING', '#ef4444', 4.0);
}
function handlePhoneStopped() {
  showBanner('WITNESS SILENCED', '#94a3b8', 2.2);
}

let bustOverlay = null;
function ensureBustOverlay() {
  if (!bustOverlay) {
    bustOverlay = document.createElement('div');
    bustOverlay.id = 'bust-overlay';
    bustOverlay.style.cssText = 'position:fixed;inset:0;background:#0b1120;opacity:0;pointer-events:none;transition:opacity 0.4s;z-index:60;';
    document.body.appendChild(bustOverlay);
  }
  return bustOverlay;
}

// Diplomatic immunity: Metro-Sec detains the player briefly, then releases them without charges or penalties.
function bustPlayer() {
  if (state.playerVehicle) toggleVehicle();
  state.bustFreeze = 1.6;
  ensureBustOverlay().style.opacity = '0.55';
  state.playerStats.diplomaticReleases = (Number(state.playerStats.diplomaticReleases) || 0) + 1;
  let best = null, bestD = Infinity;
  for (const g of [...GARAGES, ...KIOSKS]) {
    const d = Math.hypot(g.x - state.playerPos.x, g.z - state.playerPos.z);
    if (d < bestD) { bestD = d; best = g; }
  }
  if (best) {
    const gy = city.getSurfaceHeight ? city.getSurfaceHeight(best.x + 3.5, best.z + 3.5, 2.8, 0.55) : 0;
    state.playerPos.set(best.x + 3.5, gy + 0.12, best.z + 3.5);
    state.playerVel.set(0, 0, 0);
    state.playerGrounded = true;
  }
  state.wanted = 0;
  state.heat = 0;
  state.heatState = 'clean';
  state.searchTimer = 0;
  state.wantedCooldown = 0;
  state.bustedCooldown = 10; // immunity window
  feel.trauma = 0;
  showBanner('DIPLOMATIC IMMUNITY · RELEASED WITHOUT CHARGES', '#67e8f9', 4.0);
  saveProgress();
}

// Envoy health plan: full treatment is covered by the player's self-created diplomatic post.
function wastedFlow() {
  if (state.activeMissionIdx >= 0 && state.activeMissionIdx < MISSIONS.length) failMission('killed'); // Slice 5
  if (state.playerVehicle) toggleVehicle();
  state.hp = MAX_PLAYER_HP;
  state.armor = 50;
  state.wanted = 0;
  state.heat = 0;
  state.heatState = 'clean';
  state.searchTimer = 0;
  state.wantedCooldown = 0;
  feel.traversal = null;
  state.playerPos.set(-12, 0.12, 22);
  state.playerVel.set(0, 0, 0);
  feel.onFootVx = 0;
  feel.onFootVz = 0;
  addTrauma(0.6);
  flashVignette('hit-hp', 0.55);
  showBanner('ENVOY HEALTH PLAN · FULL MED-DRONE CARE COVERED ₡0', '#67e8f9', 4.0);
  saveProgress();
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
  const m = MISSIONS[idx];
  // Slice 5: taxi fare blocks gig pickup except the m7 race — prompt cancel-first.
  if (state.taxiJob && m.id !== 'm7') {
    showBanner('FINISH OR CANCEL THE FARE FIRST (T) BEFORE THE NEXT GIG', '#facc15', 3.0);
    return;
  }
  // Slice 5: gig states — offered/active/failed/cooldown. Cooldown gigs refuse pickup.
  const cd = state.activeGigTimers[m.id];
  if (cd > 0) {
    showBanner(`${m.title} COOLING DOWN · ${Math.ceil(cd)}S — CHECK THE FIXER BOARD`, '#94a3b8', 2.5);
    return;
  }
  state.taxiJob = null;
  state.customWaypoint = null;
  state.activeMissionIdx = idx;
  state.missionStep = 0;
  state.raceElapsed = null;
  state.raceCountdown = null;
  state.raceGateLock = null;
  state.raceCountdownTick = -1;
  state.missionTimeLeft = Number.isFinite(m.timeLimit) ? m.timeLimit : null;
  state.gigOffers = state.gigOffers.filter(id => id !== m.id);
  saveProgress();
  advanceTutorial(4); // Slice 13: coach graduates on the first gig start.
  const action = state.completedMissions.includes(m.id) ? 'GIG REPLAY' : 'GIG STARTED';
  showBanner(`${action}: ${m.title}`, '#38bdf8', 3.4);
  try {
    const line = playMissionCue(audio, m.id, 0);
    if (line) showBanner(`${VOICE_ROLES[line.r]?.name || 'FIXER'}: ${line.t}`, '#e2e8f0', 4.5);
  } catch { /* voice is best-effort */ }
  updateMapLists();
}

// Slice 5: gig failure — destroyed / killed / timeout / busted. 60s cooldown, re-offer via Fixer board.
function failMission(reason) {
  if (state.activeMissionIdx < 0 || state.activeMissionIdx >= MISSIONS.length) return;
  const m = MISSIONS[state.activeMissionIdx];
  const label = { destroyed: 'VEHICLE DESTROYED', killed: 'FLATLINED', timeout: 'METER EXPIRED', busted: 'BUSTED', abandoned: 'ABANDONED' }[reason] || 'FAILED';
  state.activeGigTimers[m.id] = GIG_BOARD.cooldownSec;
  state.activeMissionIdx = -1;
  state.missionStep = 0;
  state.raceElapsed = null;
  state.raceCountdown = null;
  state.raceGateLock = null;
  state.raceCountdownTick = -1;
  state.missionTimeLeft = null;
  showBanner(`GIG FAILED: ${m.title} · ${label} — RE-OFFER IN ${GIG_BOARD.cooldownSec}S (FIXER BOARD)`, '#ef4444', 4.2);
  saveProgress();
  updateMapLists();
}

// Slice 5: m3 3-2-1 countdown shared by the gig path and the on-fare m3 exception.
function startRaceCountdown(gx, gz, radius) {
  if (state.raceCountdown !== null) return;
  state.raceCountdown = 3.2;
  state.raceGateLock = { x: gx, z: gz, radius: radius || 13 };
  state.raceCountdownTick = 4;
  audio.playCash();
  showBanner('POTOMAC STREET CIRCUIT · ON YOUR MARKS…', '#facc15', 2.0);
}

function tickRaceCountdown(dt) {
  if (state.raceCountdown === null || !state.raceGateLock) return;
  const lock = state.raceGateLock;
  const offGate = Math.hypot(lock.x - state.playerPos.x, lock.z - state.playerPos.z) > lock.radius + 4;
  if (offGate) {
    // False start — leaving the gate resets to the gate.
    state.raceCountdown = null;
    state.raceGateLock = null;
    state.raceCountdownTick = -1;
    state.raceElapsed = null;
    showBanner('FALSE START — BACK TO THE GATE', '#ef4444', 2.8);
    return;
  }
  state.raceCountdown -= dt;
  const tick = Math.ceil(state.raceCountdown);
  if (tick !== state.raceCountdownTick && tick >= 0) {
    state.raceCountdownTick = tick;
    if (tick > 0) {
      showBanner(`··· ${tick} ···`, '#facc15', 0.9);
      audio.playCash();
    } else {
      state.raceCountdown = null;
      state.raceGateLock = null;
      state.raceElapsed = 0;
      audio.playCash();
      showBanner('POTOMAC STREET CIRCUIT · GO!', '#facc15', 2.5);
      saveProgress();
    }
  }
}

// Slice 5: keep the Fixer board stocked with unfinished, non-cooling gigs.
function ensureGigOffers() {
  for (const m of MISSIONS) {
    if (state.completedMissions.includes(m.id)) continue;
    if ((state.activeGigTimers[m.id] || 0) > 0) continue;
    if (state.gigOffers.includes(m.id)) continue;
    if (state.activeMissionIdx >= 0 && MISSIONS[state.activeMissionIdx]?.id === m.id) continue;
    if (state.gigOffers.length >= 4) break;
    state.gigOffers.push(m.id);
  }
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
  // Slice 5: fares need a cab (ground or sky taxi). Other cars get a prompt, not a fare.
  if (!state.playerVehicle.spec.isTaxi) {
    showBanner('CYBER-CAB FARES NEED A TAXI — FIND A YELLOW CAB', '#facc15', 2.8);
    return;
  }
  const spot = TAXI_SPOTS[Math.floor(Math.random() * TAXI_SPOTS.length)];
  // Slice 5: phase pickup/dropoff, meter, tip, timer, rating lifecycle.
  state.taxiJob = {
    pickup: true, phase: 'pickup', spot, vehicle: state.playerVehicle, stopTime: 0,
    distance: 0, meter: 0, tip: 60, timer: 0, idleTimer: 0, rating: state.taxiRating,
    startHull: state.playerVehicle.hp, lowestHull: state.playerVehicle.hp,
    atStop: false, passengerApproaching: false
  };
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
    // Slice 5: exit stores the 2.2m side transform; the engine stays bound for 8s.
    state.lastExitVehicle = v.id;
    state.lastExitTimer = 8;
    const exitX = v.pos.x - Math.cos(v.rotY) * 2.2;
    const exitZ = v.pos.z + Math.sin(v.rotY) * 2.2;
    const surfaceY = city.getSurfaceHeight ? city.getSurfaceHeight(exitX, exitZ, v.pos.y, 0.7) : 0;
    const exitY = Math.max(surfaceY + 0.12, v.pos.y - 0.35);
    state.playerPos.set(exitX, exitY, exitZ);
    state.playerVel.set(0, 0, 0);
    state.playerGrounded = exitY <= surfaceY + 0.25;
    city.resolveCircleCollision(state.playerPos, 0.7, 1.8);
    charMgr.playerAvatar.root.setEnabled(!state.firstPerson);
    // Reset any micro-rider pose (board/scoot/hover lean) back to neutral.
    {
      const r = charMgr.playerAvatar;
      r.root.rotation.z = 0;
      r.root.rotation.x = 0; // crash tumble writes pitch; dismount must level it
      r.torso.rotation.set(0, 0, 0);
      r.armL.rotation.set(0, 0, 0);
      r.armR.rotation.set(0, 0, 0);
      r.legL.rotation.set(0, 0, 0);
      r.legR.rotation.set(0, 0, 0);
    }
    audio.playCarDoor();
    return;
  }
  const v = vehicleMgr.findNearestVehicle(state.playerPos, 7.2);
  if (!v) return;
  if (state.hotwire && state.hotwire.vid === v.id) return; // hotwire already running — let it finish
  cancelReload(WEAPONS[state.weaponIdx]); // no reloading behind the wheel
  tryEnterVehicle(v);
}

// Slice 5: occupied + speed<6 + 3m on-foot hijack path; owned-memory skips hotwire,
// new vehicles get a 1.2s hotwire progress bar in the interact prompt, cancellable by damage.
function vehicleFingerprint(v) {
  return v.id;
}

function tryEnterVehicle(v) {
  const dist = Math.hypot(v.pos.x - state.playerPos.x, v.pos.z - state.playerPos.z);
  const occupied = v.driver === 'ai' || v.driver === 'police' || (v.occupied && v.driver);
  const speed = Math.abs(v.speed || 0);
  if (occupied) {
    // On-foot hijack path: close, slow, outside the car.
    if (dist > 3) {
      showBanner('TOO FAR — GET WITHIN 3M TO HIJACK', '#f97316', 2.0);
      return;
    }
    if (speed >= 6) {
      showBanner('TOO FAST — WAIT FOR THE VEHICLE TO SLOW BELOW 6', '#f97316', 2.0);
      return;
    }
    charMgr.alertCivilians(state.playerPos, 26, 'hijack');
    addHeat(12, 'hijack', state.playerPos);
    if (v.driverEntity) charMgr.ejectDriver(v.driverEntity, v);
    else if (typeof charMgr.spawnDriver === 'function') { /* victim already fled */ }
    v.driver = null;
    v.occupied = false;
    v.driverEntity = null;
    state.playerStats.hijacks++;
    saveProgress();
    showBanner('HIJACK! DRIVER EJECTED · WITNESSES MAY TALK', '#ef4444', 2.8);
  }
  const wasPolice = v.spec.isPolice;
  const owned = state.ownedVehicles.includes(vehicleFingerprint(v)) ||
    (state.lastExitVehicle === v.id && state.lastExitTimer > 0);
  if (!owned && !wasPolice) {
    // New vehicle: spec hotwireTime (1.2s default); step-on rides skip it.
    const hwDur = v.spec.hotwireTime ?? 1.2;
    if (hwDur <= 0) {
      finishEnterVehicle(v, wasPolice, occupied);
      return;
    }
    state.hotwire = { vid: v.id, t: 0, dur: hwDur };
    showBanner('HOTWIRING… HOLD STILL — DAMAGE CANCELS', '#facc15', 1.6);
    return;
  }
  finishEnterVehicle(v, wasPolice, occupied);
}

function finishEnterVehicle(v, wasPolice = false, wasOccupied = false) {
  state.hotwire = null;
  vehicleLook.yaw = 0;
  vehicleLook.pitch = 0;
  vehicleLook.idle = 0;
  feel.traversal = null;
  v.driver = 'player';
  v.ai = false;
  v.occupied = true;
  state.playerVehicle = v;
  if (!state.ownedVehicles.includes(vehicleFingerprint(v))) {
    state.ownedVehicles.push(vehicleFingerprint(v));
    saveProgress();
  }
  // Micro rides keep the avatar visible (standing on the rider mount); cars hide it.
  const isMicroRide = !!v.spec.isMicro;
  charMgr.playerAvatar.root.setEnabled(isMicroRide ? (!state.firstPerson) : false);
  if (isMicroRide && v.micro) v.micro.mountT = 0;
  audio.playCarDoor();
  advanceTutorial(1); // Slice 13: coach step 1 clears on first vehicle entry.
  if (v.spec.canFly) {
    showBanner(`${v.spec.name.toUpperCase()} · FLIGHT MODE [SPACE ↑ · CTRL/Q ↓]`, '#22d3ee', 3.2);
  } else {
    showBanner(`${v.spec.name.toUpperCase()} · ${audio.getStation().name}`, '#38bdf8', 2.4);
  }
  // Carjacking only counts if a cop sees it or a witness phones it in.
  if (wasPolice || wasOccupied) charMgr.witnessCrime(state.playerPos.x, state.playerPos.z, wasPolice ? 'grandtheft' : 'hijack');
}

// Slice 5: damage cancels an in-progress hotwire.
function cancelHotwire() {
  if (!state.hotwire) return;
  state.hotwire = null;
  showBanner('HOTWIRE INTERRUPTED — TAKE COVER AND RETRY', '#ef4444', 2.2);
}

let mobileAutoAim = false;
let mobileAimLock = null;

function updateMobileAim() {
  mobileAimLock = null;
  if (mobileAutoAim && (!state.playerVehicle || state.playerVehicle.spec.allowDriveby)) {
    const origin = new BABYLON.Vector3(state.playerPos.x, state.playerPos.y + drivebyMuzzleHeight(state.playerVehicle), state.playerPos.z);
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
    // BUILD-13: hologram range targets are valid aim-lock assists (occlusion-checked).
    if (!mobileAimLock && typeof holoRange !== 'undefined') {
      const hl = holoRange.findAimTarget(origin, range);
      if (hl) {
        const clear = city.raycastOcclusion(origin, hl.point, 0.05, false);
        if (BABYLON.Vector3.DistanceSquared(hl.point, clear) < 0.0001) {
          mobileAimLock = { character: hl.character, isPolice: false, point: hl.point };
        }
      }
    }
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
// BUILD-11: manual reload (R on foot). Returns true when a reload starts.
function tryReload(silent = false) {
  const w = WEAPONS[state.weaponIdx];
  if (w.melee || (state.playerVehicle && !state.playerVehicle.spec.allowDriveby)) return false;
  if (!startReload(w)) return false;
  audio.playReload?.();
  playPlayerVoiceLine(audio, state.genderId, 'reload');
  if (!silent) showBanner(`RELOADING ${w.name}…`, '#38bdf8', Math.min(2.2, w.reloadTime + 0.3));
  return true;
}

function fireWeapon() {
  if (state.fireCd > 0 || (state.playerVehicle && !state.playerVehicle.spec.allowDriveby)) return;
  const ride = (state.playerVehicle && state.playerVehicle.spec.allowDriveby) ? state.playerVehicle : null;
  const rideTune = microDriveby(ride);
  const w0 = WEAPONS[state.weaponIdx];
  if (ride && w0.melee) { // melee excluded on rides: no swing from the saddle
    if (state.time - (ride._meleeHintT || -99) > 3) { ride._meleeHintT = state.time; showBanner('MELEE CAN\u2019T SWING WHILE RIDING \u2014 SWITCH GUNS TO SHOOT', '#f97316', 2.0); }
    state.fireCd = 0.3;
    return;
  }
  const w = WEAPONS[state.weaponIdx];
  if (w.reloading) return;
  if (!canFire(w)) {
    if (!w.melee && Number.isFinite(w.mag) && w.mag <= 0 && w.ammo > 0) {
      tryReload(); // empty mag, rounds in reserve: auto-reload
      state.fireCd = 0.25;
    } else if (!w.melee && w.ammo <= 0) {
      audio.playEmptyClick?.();
      showBanner('OUT OF AMMO — VISIT AN ORANGE KIOSK', '#f97316', 2.0);
      state.fireCd = 0.3;
    }
    return;
  }
  const spdN = ride ? drivebySpeedN(ride) : 0;
  state.fireCd = w.cooldown * (rideTune ? rideTune.cd * (1 + spdN * 0.30) : 1); // +30% cycle time at top speed on rides
  consumeShot(w);
  // Firing cancels sprint (open-world-style interrupt)
  state.isSprinting = false;
  audio.playWeapon(state.weaponIdx);
  playPlayerVoiceLine(audio, state.genderId, 'firing');
  charMgr.witnessCrime(state.playerPos.x, state.playerPos.z, 'gunfire', w.melee ? 10 : 32);
  emitNoiseEvent(state.playerPos.x, state.playerPos.z, w.melee ? 10 : 32, 1, 'gunfire');

  // Tactile recoil, crosshair bloom, camera shake & avatar attack animation
  const rMult = rideTune ? rideTune.recoil : 1;
  feel.recoilPitch = Math.min(0.14, feel.recoilPitch + (w.recoil || 0.02) * rMult);
  feel.chBloom = Math.min(1.2, feel.chBloom + (w.bloom || 0.35) * (ride ? (0.8 + spdN * 0.6) * rMult : 1));
  addTrauma(w.shake || 0.12);
  charMgr.triggerPlayerAttackAnim(!!w.melee, (w.recoil || 0.02) * 8);

  // Drive-by aim: ride heading + free-look offset (in-vehicle tick keeps playerYaw/pitch in sync; this recompute is the fallback).
  const aimYaw = ride ? ride.rotY + vehicleLook.yaw : state.playerYaw;
  const aimPitch = ride ? vehicleLook.pitch : state.playerPitch;
  const forward = new BABYLON.Vector3(
    Math.sin(aimYaw) * Math.cos(aimPitch),
    -Math.sin(aimPitch),
    Math.cos(aimYaw) * Math.cos(aimPitch)
  ).normalize();

  if (w.melee) {
    if (mobileAimLock) {
      const { character, isPolice } = mobileAimLock;
      const distance = BABYLON.Vector3.Distance(state.playerPos, character.pos);
      if (distance < w.range) {
        if (character && character.isHolo) {
          // BUILD-13: locked hologram target — no wanted heat, sparks + hitmarker only.
          const res = holoRange.damageTarget(character.holoRef, w.damage, forward.x, forward.z);
          if (res && !res.killed) {
            worldSys.spawnSparks(new BABYLON.Vector3(res.target.pos.x, res.target.pos.y + 1.1, res.target.pos.z), 'cyan', 5);
            triggerHitmarker(false);
          }
        }
        else if (isPolice) damageCop(character, w.damage, forward.x, forward.z);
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
    // BUILD-13: hologram targets take melee too (no wanted heat — training sim).
    for (const res of holoRange.damageMelee(state.playerPos, w.range, w.damage, forward.x, forward.z)) {
      if (!res.killed) {
        worldSys.spawnSparks(new BABYLON.Vector3(res.target.pos.x, res.target.pos.y + 1.1, res.target.pos.z), 'cyan', 5);
        triggerHitmarker(false);
      }
    }
    return;
  }

  // BUILD-11: first-person muzzle sits low-right of the view axis so the flash
  // reads in the FP view; third-person fires from chest height ahead.
  const muzzleH = ride ? drivebyMuzzleHeight(ride) : 1.45;
  const muzzlePos = new BABYLON.Vector3(state.playerPos.x, state.playerPos.y + muzzleH, state.playerPos.z).add(forward.scale(0.95));
  if (state.firstPerson) {
    const right = BABYLON.Vector3.Cross(forward, BABYLON.Vector3.Up()).normalize();
    muzzlePos.addInPlace(right.scale(0.28));
    muzzlePos.y -= 0.18;
  }
  worldSys.spawnMuzzleFlash(muzzlePos, forward, state.weaponIdx === 3 ? 'fire' : 'cyan');

  const moveSpread = ride ? spdN * 0.035 : 0; // riding fast widens the cone slightly
  for (let p = 0; p < w.pellets; p++) {
    const dir = forward.clone();
    dir.x += (Math.random() - 0.5) * (w.spread + moveSpread);
    dir.y += (Math.random() - 0.5) * (w.spread + moveSpread);
    dir.z += (Math.random() - 0.5) * (w.spread + moveSpread);
    dir.normalize();
    const velocity = dir.scale(w.speed);
    if (ride) { // inherit ~half the ride velocity so fast rides don't outrun slow ordnance
      const rvx = (ride.vel && Number.isFinite(ride.vel.x)) ? ride.vel.x : Math.sin(ride.rotY) * ride.speed;
      const rvz = (ride.vel && Number.isFinite(ride.vel.z)) ? ride.vel.z : Math.cos(ride.rotY) * ride.speed;
      velocity.x += rvx * 0.5;
      velocity.z += rvz * 0.5;
    }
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
  scoreRangeShot();
}

function spawnProjectile(pos, vel, damage, color, owner, life, effect = null) {
  const m = getProjSrc(color).createInstance('p');
  m.position.copyFrom(pos);
  m.isPickable = false;
  const size = effect?.size || 1;
  // BUILD-11: elongated tracer bolt along local +Z (oriented to velocity per-frame).
  m.scaling.set(size * 0.55, size * 0.55, size * 2.6);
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
    state.playerStats.kills++;
    if (state.playerStats.kills % 2 === 0) playPlayerVoiceLine(audio, state.genderId, 'kill');
    addCash(250);
    showBanner('METRO-SEC PURSUIT DRONE DESTROYED! +₡250', '#facc15', 3.0);
    bumpWanted();
    saveProgress();
  }
}

function damageVehicle(v, dmg) {
  if (!v) return;
  routeVehicleDamage(v, dmg, 'impact');
  v.hp = Math.max(0, v.hp - dmg);
  if (v.hp <= 0) {
    const boomX = v.pos.x, boomZ = v.pos.z; // capture before the clean respawn below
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
    // Blowing up a ride only counts if witnessed or phoned in.
    charMgr.witnessCrime(boomX, boomZ, 'mayhem');
  }
}

// Slice 5: onVehicleDamaged callback — routes fare tip decay + mission fail m3/m5 + ramming cop +8 heat.
function decayFareTip(amount) {
  const job = state.taxiJob;
  if (!job || job.phase !== 'dropoff') return;
  job.tip = Math.max(0, job.tip - amount); // damage decays tip, never below zero
  job.lowestHull = Math.min(job.lowestHull, job.vehicle.hp);
  job.rating = Math.max(1, job.rating - amount / 60);
}

function routeVehicleDamage(v, dmg, cause = 'impact') {
  if (v && v === state.playerVehicle) {
    decayFareTip(dmg * 0.5);
    // m7 race and m5 getaway fail when the ride is wrecked.
    const activeId = state.activeMissionIdx >= 0 ? MISSIONS[state.activeMissionIdx]?.id : null;
    if ((activeId === 'm7' || activeId === 'm5') && v.hp - dmg <= 0) {
      failMission('destroyed');
    }
  }
  if (cause === 'ram-cop' || cause === 'cop-ram') {
    addHeat(8, 'ramming', state.playerPos);
  }
}

function damageCivilian(c, dmg, dirX = 0, dirZ = 0) {
  c.hp -= dmg;
  c.state = 'flee';
  c.timer = 8;
  const hitPos = new BABYLON.Vector3(c.pos.x, c.pos.y, c.pos.z);
  const killed = c.hp <= 0;
  worldSys.spawnBloodBurst(hitPos, dirX, dirZ, killed ? 1.7 : 0.95);
  worldSys.spawnSparks(new BABYLON.Vector3(c.pos.x, c.pos.y + 1.1, c.pos.z), 'fire', killed ? 6 : 3);
  charMgr.applyHitFlinch(c, dirX, dirZ, killed ? 14.5 : 9.5);
  state.bloodDecalCount += 1;
  triggerHitmarker(killed);
  audio.playFleshHit?.(killed);
  if (killed) {
    c.state = 'down';
    c.respawnTimer = 15;
    // BUILD-16: staged death (flinch -> crumple -> ground fall, progressed in characters.js).
    startDeath(ensureAnim(c.rig), dirX, dirZ);
    state.activeRagdolls += 1;
    const drop = 35 + Math.floor(Math.random() * 55);
    addCash(drop);
    audio.playCash();
    addTrauma(0.28);
    triggerHitStop(0.032);
    // Murder only counts if a cop sees it or a witness phones it in.
    charMgr.witnessCrime(c.pos.x, c.pos.z, 'murder');
    saveProgress();
  } else {
    addTrauma(0.1);
  }
}

function damageCop(cop, dmg, dirX = 0, dirZ = 0) {
  cop.hp -= dmg;
  const hitPos = new BABYLON.Vector3(cop.pos.x, cop.pos.y, cop.pos.z);
  const killed = cop.hp <= 0;
  worldSys.spawnBloodBurst(hitPos, dirX, dirZ, killed ? 1.85 : 1.05);
  worldSys.spawnSparks(new BABYLON.Vector3(cop.pos.x, cop.pos.y + 1.1, cop.pos.z), 'cyan', killed ? 7 : 4);
  charMgr.applyHitFlinch(cop, dirX, dirZ, killed ? 13.0 : 8.0);
  state.bloodDecalCount += 1;
  triggerHitmarker(killed);
  audio.playFleshHit?.(killed);
  if (killed) {
    cop.active = false;
    // BUILD-16: staged death keeps the body visible while it falls (characters.js hides it when settled).
    startDeath(ensureAnim(cop.rig), dirX, dirZ);
    worldSys.spawnSparks(new BABYLON.Vector3(cop.pos.x, cop.pos.y + 1.1, cop.pos.z), 'fire', 11);
    worldSys.spawnBloodDecal(cop.pos.x, cop.pos.z, 1.35);
    state.playerStats.kills++;
    if (state.playerStats.kills % 2 === 0) playPlayerVoiceLine(audio, state.genderId, 'kill');
    state.activeRagdolls += 1;
    addCash(120);
    audio.playCash();
    addTrauma(0.38);
    triggerHitStop(0.045);
    // Cop-killing only counts if another cop sees it or a witness phones it in.
    charMgr.witnessCrime(cop.pos.x, cop.pos.z, 'copkill');
    saveProgress();
  } else {
    addTrauma(0.12);
  }
}

function damagePlayer(dmg) {
  cancelHotwire(); // Slice 5: damage cancels an in-progress hotwire.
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
  playPlayerVoiceLine(audio, state.genderId, 'hurt');
  addTrauma(Math.min(0.45, 0.14 + dmg * 0.01));
  flashVignette(shielded ? 'hit-armor' : 'hit-hp', 0.25);

  if (state.hp <= 0) {
    // Open-world Wasted / Flatlined respawn, now covered by the envoy health plan.
    wastedFlow();
  }
}

// ---- Kiosk Shopping ----
function cloakFee() {
  return Math.max(ECONOMY.cloakBase, state.wanted * ECONOMY.cloakPerStar);
}

function repairOfferCost(v) {
  const hullPct = Math.round(v.hp / v.maxHp * 100);
  if (hullPct >= 60) return 0;
  return Math.round((100 - hullPct) * ECONOMY.repairPerHull);
}

// Slice 5: kiosk bribe — ECONOMY.bribeCost for wanted-1, only search/evaded, never pursuit.
function tryBribeAtKiosk(near) {
  if (state.wanted <= 0) return false;
  if (state.heatState === 'pursuit') {
    showBanner('BRIBE REFUSED — SHAKE THE PURSUIT FIRST (SEARCH/EVADED ONLY)', '#f97316', 2.6);
    return true;
  }
  if (state.heatState !== 'search' && state.heatState !== 'evaded') {
    showBanner('BRIBE REFUSED — LAY LOW UNTIL METRO-SEC SEARCHES', '#f97316', 2.6);
    return true;
  }
  if (state.cash < ECONOMY.bribeCost) {
    showBanner(`BRIBE NEEDS ₡${ECONOMY.bribeCost} — HIT A GIG OR FARE FIRST`, '#f97316', 2.4);
    return true;
  }
  addCash(-ECONOMY.bribeCost);
  state.heat = state.wanted > 1 ? WANTED_TUNING.thresholds[state.wanted - 2] + 1 : 0;
  setWantedTier();
  if (state.wanted === 0) {
    state.heatState = 'evaded';
    state.evadeTimer = 6;
    state.searchTimer = 0;
    state.wantedCooldown = 0;
  } else {
    state.heatState = 'search';
    state.searchTimer = WANTED_TUNING.searchTime[Math.min(4, state.wanted)];
    state.wantedCooldown = state.searchTimer;
  }
  audio.playCash();
  showBanner(`KIOSK BRIBE ACCEPTED · HEAT DOWN TO ${'★'.repeat(state.wanted)}${'☆'.repeat(5 - state.wanted)} (-₡${ECONOMY.bribeCost})`, '#22c55e', 3.0);
  saveProgress();
  return true;
}

function buyAtKiosk() {
  const near = KIOSKS.find(k => Math.hypot(k.x - state.playerPos.x, k.z - state.playerPos.z) < 6.5);
  if (!near) return false;
  // Slice 5: wanted players get the bribe path first (search/evaded only, never pursuit).
  if (state.wanted > 0 && tryBribeAtKiosk(near)) return true;
  if (state.cash < 100) {
    showBanner('NEED ₡100 FOR GEAR RESUPPLY (HP + ARMOR + AMMO)', '#f97316', 2.4);
    return true;
  }
  addCash(-100);
  state.hp = MAX_PLAYER_HP;
  state.armor = 100;
  // BUILD-11: `ammo` is the reserve pool — kiosk tops up reserves, mags keep their rounds.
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

function ensureMenuRoot() {
  let el = document.getElementById('ggd-shop-menu');
  if (el) return el;
  el = document.createElement('div');
  el.id = 'ggd-shop-menu';
  el.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(3,8,18,0.72);z-index:80;';
  el.classList.add('hidden');
  el.innerHTML = '<div id="ggd-shop-card" style="min-width:320px;max-width:460px;background:#0b1526;border:1px solid rgba(56,189,248,0.4);border-radius:12px;padding:18px;color:#f1f5f9;font-family:system-ui"></div>';
  document.body.appendChild(el);
  el.addEventListener('click', (e) => { if (e.target === el) el.classList.add('hidden'); });
  return el;
}

function openGunShopMenu(shop) {
  const root = ensureMenuRoot();
  const card = root.querySelector('#ggd-shop-card');
  const rows = GUN_CATALOG.map((g) => {
    const owned = state.ownedGuns.includes(g.id);
    const afford = state.cash >= g.price;
    return `<div style="display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid rgba(148,163,184,0.2)">
      <div><strong>${g.name}</strong><br/><small style="color:#94a3b8">${g.desc}</small></div>
      <button data-gun="${g.id}" ${owned || !afford ? 'disabled' : ''} style="min-width:110px">${owned ? 'OWNED' : `BUY ₡${g.price}`}</button>
    </div>`;
  }).join('');
  card.innerHTML = `<h3 style="margin:0 0 4px">${shop.name}</h3>
    <p style="margin:0 0 8px;color:#94a3b8">Cash ₡${state.cash} · Range behind the shop · E closes</p>${rows}
    <p style="color:#94a3b8"><small>Buying also refills that weapon's ammo. Firing-range holograms: shoot the glowing people for points.</small></p>`;
  root.classList.remove('hidden');
  card.querySelectorAll('[data-gun]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = GUN_CATALOG.find((x) => x.id === btn.dataset.gun);
      if (!g || state.ownedGuns.includes(g.id) || state.cash < g.price) return;
      addCash(-g.price);
      if (!state.ownedGuns.includes(g.id)) state.ownedGuns.push(g.id);
      WEAPONS[g.weaponIdx].ammo = Math.max(WEAPONS[g.weaponIdx].ammo, WEAPONS[g.weaponIdx].ammo + g.ammoRefill);
      const row = WEAPONS[g.weaponIdx];
      if (Number.isFinite(row.reserve)) row.reserve += g.ammoRefill;
      if (Number.isFinite(row.mag) && Number.isFinite(row.magSize)) row.mag = row.magSize;
      selectWeapon(g.weaponIdx);
      audio.playCash();
      saveProgress();
      showBanner(`${g.name} PURCHASED · EQUIPPED`, '#22c55e', 2.6);
      openGunShopMenu(shop);
    });
  });
}

function openClinicMenu(clinic) {
  const root = ensureMenuRoot();
  const card = root.querySelector('#ggd-shop-card');
  const rows = GENDER_OPTIONS.map((g) => {
    const cur = state.genderId === g.id;
    return `<div style="display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid rgba(148,163,184,0.2)">
      <div><strong>${g.label}</strong> <small style="color:#94a3b8">${g.pronouns}</small><br/><small style="color:#94a3b8">${g.desc}</small></div>
      <button data-gender="${g.id}" ${cur ? 'disabled' : ''} style="min-width:110px">${cur ? 'CURRENT' : 'AFFIRM'}</button>
    </div>`;
  }).join('');
  card.innerHTML = `<h3 style="margin:0 0 4px">${clinic.name}</h3>
    <p style="margin:0 0 8px;color:#94a3b8">Envoy healthcare covers it — free, anytime. Switching updates your avatar immediately.</p>${rows}`;
  root.classList.remove('hidden');
  card.querySelectorAll('[data-gender]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.genderId = applyGenderToAvatar(charMgr, btn.dataset.gender);
      saveProgress();
      audio.playCash();
      const g = GENDER_OPTIONS.find((x) => x.id === state.genderId);
      showBanner(`GENDER AFFIRMED: ${g.label.toUpperCase()} (${g.pronouns})`, '#f472b6', 3.0);
      openClinicMenu(clinic);
    });
  });
}

function tryGunShopOrClinic() {
  const shop = findNearestGunShop(state.playerPos.x, state.playerPos.z, 9);
  if (shop) { openGunShopMenu(shop); return true; }
  const clinic = findNearestGenderClinic(state.playerPos.x, state.playerPos.z, 9);
  if (clinic) { openClinicMenu(clinic); return true; }
  return false;
}

function scoreRangeShot() {
  if (!firingRangeSys) return;
  firingRangeSys.addShotsFired(1);
  const yaw = state.playerYaw;
  const pitch = state.playerPitch;
  const fx = Math.sin(yaw) * Math.cos(pitch);
  const fy = -Math.sin(pitch);
  const fz = Math.cos(yaw) * Math.cos(pitch);
  let best = null;
  let bestT = 42;
  for (const t of firingRangeSys.targets) {
    if (!t.alive) continue;
    const dx = t.pos.x - state.playerPos.x;
    const dy = 1.1 - (state.playerPos.y + 1.45);
    const dz = t.pos.z - state.playerPos.z;
    const along = dx * fx + dy * fy + dz * fz;
    if (along < 2 || along > 42) continue;
    const px = state.playerPos.x + fx * along;
    const pz = state.playerPos.z + fz * along;
    const off = Math.hypot(px - t.pos.x, pz - t.pos.z);
    if (off < 1.6 && along < bestT) { bestT = along; best = t; }
  }
  if (best) {
    const py = (state.playerPos.y + 1.45) + fy * bestT;
    const zone = Math.abs(py - 1.68) < 0.3 ? 'head' : Math.abs(py - 1.18) < 0.45 ? 'torso' : 'arm';
    const res = firingRangeSys.tryHit(new BABYLON.Vector3(best.pos.x, py, best.pos.z));
    if (res) {
      triggerHitmarker(true);
      const stats = firingRangeSys.getStats();
      if (stats.score > state.rangeBest) { state.rangeBest = stats.score; saveProgress(); }
      showBanner(`HOLO-HIT ${res.zone.toUpperCase()} +${res.pts} · RANGE SCORE ${stats.score} (BEST ${state.rangeBest})`, '#22d3ee', 2.0);
    }
  }
}

// ---- Input Handling (Keyboard, Mouse Pointer-Lock, Drag Fallback & Touch) ----
const keys = new Set();
let mouseDown = false;
let dragging = false;
let pointerLockAttempted = false;
let fallbackAimMoved = false;
let lastMouseX = 0, lastMouseY = 0;

window.addEventListener('keydown', (e) => {
  if (!state.started || graphicsLost) return;
  const code = e.code;
  // Slice 13: H opens help, Esc/P pauses (Esc resumes). Help closes first.
  if (code === 'KeyH' && !e.repeat && !state.mapOpen) {
    toggleHelp();
    return;
  }
  if (state.helpOpen) {
    if (code === 'Escape' || code === 'KeyH') toggleHelp(false);
    return;
  }
  if (code === 'Escape' || code === 'KeyP') {
    if (state.mapOpen) {
      if (code === 'Escape') toggleFullMap(false);
    } else if (!e.repeat) {
      togglePause();
    }
    return;
  }
  // Slice 13: +/- minimap zoom (works paused or live; never a gameplay key).
  if (code === 'Equal' || code === 'NumpadAdd') {
    if (!e.repeat) minimapZoomStep(0.5);
    return;
  }
  if (code === 'Minus' || code === 'NumpadSubtract') {
    if (!e.repeat) minimapZoomStep(-0.5);
    return;
  }
  if (state.paused) return;
  if (code === 'KeyM') {
    if (!e.repeat) toggleFullMap();
    return;
  }
  if (state.mapOpen) {
    if (code === 'Escape') toggleFullMap(false);
    return;
  }
  if (document.hidden || e.repeat) return;
  // Slice 13: coach step 0 clears on the first move key.
  if (code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD' ||
      code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight') {
    advanceTutorial(0);
  }
  keys.add(code);

  if (code === 'KeyF') toggleVehicle();
  else if (code === 'KeyE') {
    if (!tryGunShopOrClinic() && !buyAtKiosk()) toggleVehicle();
  } else if (code === 'KeyV' || code === 'KeyC') {
    state.firstPerson = !state.firstPerson;
    camTransition = 0.25;
    if (!state.playerVehicle) charMgr.playerAvatar.root.setEnabled(!state.firstPerson);
    showBanner(state.firstPerson ? 'CAMERA: FIRST-PERSON' : 'CAMERA: THIRD-PERSON', '#38bdf8', 1.8);
  } else if (code === 'KeyR') {
    if (state.playerVehicle) {
      const st = audio.cycleRadio();
      showBanner(`RADIO: ${st.name}`, '#a78bfa', 2.0);
    } else if (!e.repeat) {
      tryReload();
    }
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
    if (!locked && !pointerLockAttempted && !fallbackAimMoved) {
      // The first click only acquires pointer lock. If lock is unavailable,
      // the next click fires, and right-drag can aim before that first shot.
      pointerLockAttempted = true;
      try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch (err) { /* click-to-fire remains available */ }
      return;
    }
    fallbackAimMoved = false;
    dragging = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    mouseDown = true;
    if (!state.playerVehicle || state.playerVehicle.spec.allowDriveby) fireWeapon();
  }
}, { capture: true });

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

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
  } else if (dragging) {
    applyLook((e.clientX - lastMouseX) * 0.004, (e.clientY - lastMouseY) * 0.003);
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  }
}, { capture: true });

let aimLookPointer = null;
let vehicleLookPointer = null;
canvas.addEventListener('pointerdown', (e) => {
  if (e.button === 2 && !state.mapOpen && !aimLookPointer) {
    // Dedicated right-drag aim/look works without pointer lock and does not fire.
    e.preventDefault();
    aimLookPointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
    return;
  }
  if (e.button !== 0 || !state.playerVehicle || state.mapOpen || vehicleLookPointer) return;
  vehicleLookPointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
  canvas.setPointerCapture(e.pointerId);
}, { capture: true });
canvas.addEventListener('pointermove', (e) => {
  if (aimLookPointer?.id === e.pointerId && !state.mapOpen) {
    const dx = e.clientX - aimLookPointer.x;
    const dy = e.clientY - aimLookPointer.y;
    if (dx || dy) fallbackAimMoved = true;
    applyLook(dx * 0.004, dy * 0.003);
    aimLookPointer.x = e.clientX;
    aimLookPointer.y = e.clientY;
    return;
  }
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
canvas.addEventListener('pointerup', (e) => {
  if (aimLookPointer?.id === e.pointerId) aimLookPointer = null;
}, { capture: true });
canvas.addEventListener('lostpointercapture', (e) => {
  if (aimLookPointer?.id === e.pointerId) aimLookPointer = null;
  if (vehicleLookPointer?.id === e.pointerId) vehicleLookPointer = null;
});

window.addEventListener('wheel', (e) => {
  if (!state.started || state.mapOpen || (state.playerVehicle && !state.playerVehicle.spec.allowDriveby)) return;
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
  const aimPointerId = aimLookPointer?.id;
  aimLookPointer = null;
  const pointerId = vehicleLookPointer?.id;
  vehicleLookPointer = null;
  if (aimPointerId != null && canvas.hasPointerCapture(aimPointerId)) canvas.releasePointerCapture(aimPointerId);
  if (pointerId != null && canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
}

window.addEventListener('blur', releaseGameplayInputs);
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement !== canvas) {
    mouseDown = false;
    dragging = false;
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseGameplayInputs();
  updateAudioPause();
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
  touchState.jumpPressed = true;
}, { passive: true });
ui.btnFlyUp?.addEventListener('touchend', () => { touchState.ascend = false; }, { passive: true });
ui.btnFlyUp?.addEventListener('touchcancel', () => { touchState.ascend = false; }, { passive: true });
ui.btnFlyDown?.addEventListener('touchstart', () => { touchState.descend = true; }, { passive: true });
ui.btnFlyDown?.addEventListener('touchend', () => { touchState.descend = false; }, { passive: true });
ui.btnFlyDown?.addEventListener('touchcancel', () => { touchState.descend = false; }, { passive: true });
document.getElementById('btn-cam')?.addEventListener('click', () => {
  state.firstPerson = !state.firstPerson;
  camTransition = 0.25;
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
    gunShops: GUN_SHOPS,
    firingRanges: FIRING_RANGES,
    drones: [...worldSys.drones, ...charMgr.drones]
  });
}

function toggleFullMap(force) {
  state.mapOpen = force !== undefined ? force : !state.mapOpen;
  mapModal.classList.toggle('hidden', !state.mapOpen);
  resetRenderTiming();
  updateAudioPause();
  if (state.mapOpen) {
    releaseGameplayInputs();
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
    updateMapLists();
    drawCurrentFullMap();
    advanceTutorial(3); // Slice 13: coach step 3 clears on first map open.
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

// Slice 13: pause / help / tutorial coach (additive; map + audio pause paths untouched).
const pauseModal = document.getElementById('pause-modal');
const helpModal = document.getElementById('help-modal');
const tutorialToast = document.getElementById('tutorial-toast');

function updateAudioPause() {
  audio.setPaused(document.hidden || state.mapOpen || state.paused || graphicsLost);
}

const TUTORIAL_TEXTS = [
  'COACH · Move with WASD / Arrows — click here to skip coaching',
  'COACH · Press F near a car to ENTER it (E works too) — click to skip',
  'COACH · Drive! Hold W + SHIFT for turbo boost — click to skip',
  'COACH · Press M for the city map, Fixer gigs & Lore Codex — click to skip',
  'COACH · Start a Fixer gig from the map board to graduate — click to skip'
];

function showTutorialStep() {
  if (!tutorialToast) return;
  if (!state.tutorialActive || state.tutorialDone) {
    tutorialToast.classList.add('hidden');
    return;
  }
  tutorialToast.textContent = TUTORIAL_TEXTS[Math.min(state.tutorialStep, TUTORIAL_TEXTS.length - 1)];
  tutorialToast.classList.remove('hidden');
  tutorialToast.classList.add('coach');
}

function startTutorial(fresh) {
  if (state.tutorialDone && !fresh) return;
  if (fresh) { state.tutorialDone = false; state.tutorialStep = 0; }
  state.tutorialActive = true;
  state.tutorialDriveAccum = 0;
  showTutorialStep();
  saveProgress();
}

function advanceTutorial(step) {
  if (!state.tutorialActive || state.tutorialDone || state.tutorialStep !== step) return;
  state.tutorialStep = step + 1;
  if (state.tutorialStep >= TUTORIAL_TEXTS.length) {
    state.tutorialDone = true;
    state.tutorialActive = false;
    if (tutorialToast) tutorialToast.classList.add('hidden');
    showBanner('COACH COMPLETE · TUTORIAL DONE (RESTART ANYTIME IN HELP [H])', '#22c55e', 4.0);
  } else {
    showTutorialStep();
  }
  saveProgress();
}

function skipTutorial() {
  if (!state.tutorialActive) return;
  state.tutorialDone = true;
  state.tutorialActive = false;
  if (tutorialToast) tutorialToast.classList.add('hidden');
  showBanner('COACHING SKIPPED · RESTART ANYTIME IN HELP [H]', '#94a3b8', 3.0);
  saveProgress();
}

function toggleHelp(force) {
  state.helpOpen = force !== undefined ? force : !state.helpOpen;
  if (!helpModal) return;
  helpModal.classList.toggle('hidden', !state.helpOpen);
  if (state.helpOpen) {
    releaseGameplayInputs();
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
    document.getElementById('help-close')?.focus();
  } else if (!state.paused && !state.mapOpen && state.started) {
    canvas.focus?.();
  }
  updateAudioPause();
}

function togglePause(force) {
  if (!state.started || state.mapOpen || graphicsLost) return;
  state.paused = force !== undefined ? force : !state.paused;
  if (!pauseModal) return;
  pauseModal.classList.toggle('hidden', !state.paused);
  if (state.paused) {
    releaseGameplayInputs();
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
    document.getElementById('pause-resume')?.focus();
    try { audio.playPause?.(); } catch { /* optional cue */ }
  }
  updateAudioPause();
}

// Slice 13: abandon = fail path without a destruction penalty (same 60s board cooldown).
function abandonGig() {
  if (state.activeMissionIdx < 0 || state.activeMissionIdx >= MISSIONS.length) {
    showBanner('NO ACTIVE GIG TO ABANDON', '#94a3b8', 2.0);
    return;
  }
  failMission('abandoned');
}

function minimapZoomStep(delta) {
  const next = Math.max(0.5, Math.min(3, (Number(state.settings.minimapZoom) || 1) + delta));
  state.settings.minimapZoom = Math.round(next * 2) / 2;
  try { minimap.setRadarZoom(state.settings.minimapZoom); } catch { /* ignore */ }
  const zoom = document.getElementById('setting-minimap-zoom');
  if (zoom) zoom.value = String(state.settings.minimapZoom);
  saveProgress();
}

function updateMapLists() {
  updateCareerDossier();
  const services = document.getElementById('map-service-list');
  if (!services.childElementCount) {
    for (const [type, locations] of [['Garage', GARAGES], ['Gear kiosk', KIOSKS], ['Gun shop', GUN_SHOPS]]) {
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
    // Slice 5: Fixer board — gig states offered / active / failed-cooldown via GIG_BOARD.
    ui.missionList.innerHTML = MISSIONS.map((m, i) => {
      const done = state.completedMissions.includes(m.id);
      const active = state.activeMissionIdx === i;
      const cd = state.activeGigTimers[m.id] || 0;
      const offered = state.gigOffers.includes(m.id);
      const action = active ? (done ? 'RESTART REPLAY' : 'RESTART')
        : cd > 0 ? `COOLDOWN ${Math.ceil(cd)}S` : done ? 'REPLAY' : offered ? 'START · OFFERED' : 'START';
      const record = m.steps[0].type === 'checkpoint' && state.raceBest !== null ? ' · BEST ' + formatRaceTime(state.raceBest) : '';
      const career = m.type === 'gig' ? careerInfo(m.id) : null;
      const careerTag = career ? ` · ${career.rankName} ×${career.mult}` : '';
      return `<button class="gig-btn ${active ? 'active' : ''} ${done ? 'done' : ''}" data-midx="${i}" ${cd > 0 ? 'disabled' : ''}>
        <strong>${m.title}</strong>
        <span>${m.giver} · ₡${m.reward}${careerTag} · ${action}${record}</span>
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

function updateCareerDossier() {
  const stats = state.playerStats || {};
  const count = (value) => Math.max(0, Math.floor(Number(value) || 0));
  const gigs = new Set(state.completedMissions).size;
  const fares = count(stats.faresCompleted);
  const hijacks = count(stats.hijacks);
  const takedowns = count(stats.kills);
  const releases = count(stats.diplomaticReleases);
  const miles = Math.max(0, Number(stats.distanceDriven) || 0) / 1609.344;
  const wantedMinutes = Math.max(0, Number(stats.timeWanted) || 0) / 60;
  const rep = gigs * 250 + fares * 65 + hijacks * 25 + takedowns * 10 + Math.floor(miles * 20);
  const ranks = [
    { name: 'UNKNOWN', at: 0 },
    { name: 'GETAWAY DRIVER', at: 250 },
    { name: 'FIXER REGULAR', at: 700 },
    { name: 'DISTRICT OPERATOR', at: 1450 },
    { name: 'UNDERWORLD ACE', at: 2600 },
    { name: 'NEO-DC LEGEND', at: 4200 }
  ];
  let rankIndex = 0;
  for (let i = 1; i < ranks.length; i++) if (rep >= ranks[i].at) rankIndex = i;
  const rank = ranks[rankIndex];
  const next = ranks[rankIndex + 1];
  ui.careerRank.textContent = rank.name;
  ui.careerRep.textContent = `${rep.toLocaleString()} REP`;
  ui.careerProgress.value = next ? Math.round((rep - rank.at) / (next.at - rank.at) * 100) : 100;
  ui.careerProgress.setAttribute('aria-valuetext', next ? `${next.at - rep} reputation to ${next.name}` : 'Maximum reputation rank');
  ui.careerGigs.textContent = `${gigs} / ${MISSIONS.length}`;
  ui.careerFares.textContent = fares.toLocaleString();
  ui.careerHijacks.textContent = hijacks.toLocaleString();
  ui.careerKills.textContent = takedowns.toLocaleString();
  ui.careerDistance.textContent = `${miles.toFixed(1)} mi`;
  ui.careerHeat.textContent = `${wantedMinutes.toFixed(1)} min`;
  ui.careerReleases.textContent = releases.toLocaleString();
  if (ui.careerLadder) {
    ui.careerLadder.innerHTML = CAREERS.map((c) => {
      const info = careerInfo(c.id);
      const pct = info.nextAt ? Math.min(100, Math.round(info.xp / info.nextAt * 100)) : 100;
      const goal = info.nextAt ? `${info.xp}/${info.nextAt} XP` : `${info.xp} XP · MAX`;
      return `<div class="ladder-row"><span>${c.profession}</span><strong>${info.rankName}</strong><span>${goal}</span>`
        + `<progress value="${pct}" max="100" aria-label="${c.profession} rank progress"></progress></div>`;
    }).join('');
  }
}

// ---- Title-screen gender picker (play as Male / Female / Trans Woman) ----
(function initGenderPicker() {
  const host = document.querySelector('#overlay .title-card');
  if (!host || document.getElementById('ggd-gender-pick')) return;
  const wrap = document.createElement('div');
  wrap.id = 'ggd-gender-pick';
  wrap.setAttribute('role', 'group');
  wrap.setAttribute('aria-label', 'Choose your envoy');
  wrap.style.cssText = 'margin:12px 0;padding:10px;border:1px solid rgba(244,114,182,0.4);border-radius:10px;background:rgba(12,20,36,0.6)';
  const title = document.createElement('div');
  title.innerHTML = '<strong>CHOOSE YOUR ENVOY</strong> <small style="color:#94a3b8">(change anytime at a clinic — free)</small>';
  title.style.marginBottom = '8px';
  wrap.appendChild(title);
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
  for (const g of GENDER_OPTIONS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.genderPick = g.id;
    b.textContent = `${g.label} · ${g.pronouns}`;
    b.title = g.desc;
    b.style.cssText = 'flex:1;min-width:140px;padding:8px;border-radius:8px;border:1px solid rgba(56,189,248,0.5);background:#0b1526;color:#f1f5f9;cursor:pointer';
    if (g.id === state.genderId) { b.style.outline = '2px solid #f472b6'; }
    b.addEventListener('click', () => {
      state.genderId = applyGenderToAvatar(charMgr, g.id);
      saveProgress();
      for (const x of row.querySelectorAll('[data-gender-pick]')) x.style.outline = '';
      b.style.outline = '2px solid #f472b6';
    });
    row.appendChild(b);
  }
  wrap.appendChild(row);
  const startBtn = document.getElementById('start-btn');
  host.insertBefore(wrap, startBtn);
})();

// ---- HUD & Title Buttons ----
document.getElementById('start-btn').addEventListener('click', () => {
  audio.ensureCtx();
  state.genderId = applyGenderToAvatar(charMgr, state.genderId);
  state.started = true;
  overlay.classList.add('hidden');
  hud.classList.remove('hidden');
  showBanner('WELCOME TO NEO-WASHINGTON D.C. · PRESS F NEAR A CAR TO DRIVE', '#38bdf8', 4.5);
  startTutorial(false); // Slice 13: first-run coach resumes at the saved step; no-op when done.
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
  const muteBox = document.getElementById('setting-audio-mute');
  if (muteBox) muteBox.checked = muted;
  state.settings.muted = muted;
  saveProgress();
});

// Slice 13: pause menu, help modal, settings row, coach toast wiring (additive).
document.getElementById('pause-resume')?.addEventListener('click', () => togglePause(false));
document.getElementById('pause-restart-gig')?.addEventListener('click', () => {
  if (state.activeMissionIdx >= 0 && state.activeMissionIdx < MISSIONS.length) {
    const idx = state.activeMissionIdx;
    togglePause(false);
    startMission(idx);
  } else {
    showBanner('NO ACTIVE GIG TO RESTART', '#94a3b8', 2.0);
  }
});
document.getElementById('pause-abandon-gig')?.addEventListener('click', () => {
  abandonGig();
  togglePause(false);
});
document.getElementById('pause-save')?.addEventListener('click', () => {
  saveProgress();
  showBanner('PROGRESS SAVED · CASH · GIG · SHARDS · SETTINGS', '#22c55e', 2.5);
});
document.getElementById('pause-wipe-save')?.addEventListener('click', () => {
  if (!window.confirm('WIPE SAVE? Cash, gigs, shards, tutorial & settings reset to defaults.')) return;
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(SAVE_KEY_V1);
  } catch { /* storage blocked */ }
  location.reload();
});
document.getElementById('pause-help')?.addEventListener('click', () => toggleHelp(true));
document.getElementById('help-close')?.addEventListener('click', () => toggleHelp(false));
document.getElementById('help-tutorial')?.addEventListener('click', () => {
  toggleHelp(false);
  startTutorial(true);
});
document.getElementById('overlay-help-btn')?.addEventListener('click', () => toggleHelp(true));
tutorialToast?.addEventListener('click', () => skipTutorial());

function bindSettingsRow() {
  const master = document.getElementById('setting-volume-master');
  const radio = document.getElementById('setting-volume-radio');
  const engineIn = document.getElementById('setting-volume-engine');
  const muteBox = document.getElementById('setting-audio-mute');
  const flashBox = document.getElementById('setting-reduce-flash');
  const zoom = document.getElementById('setting-minimap-zoom');
  master?.addEventListener('input', () => {
    state.settings.master = Math.max(0, Math.min(1, Number(master.value) / 100));
    audio.setMasterVolume(state.settings.master);
    saveProgress();
  });
  radio?.addEventListener('input', () => {
    state.settings.radio = Math.max(0, Math.min(1, Number(radio.value) / 100));
    audio.setRadioVolume(state.settings.radio);
    saveProgress();
  });
  engineIn?.addEventListener('input', () => {
    state.settings.engine = Math.max(0, Math.min(1, Number(engineIn.value) / 100));
    audio.setEngineVolume(state.settings.engine);
    saveProgress();
  });
  muteBox?.addEventListener('change', () => {
    state.settings.muted = !!muteBox.checked;
    audio.setMuted(state.settings.muted);
    const muteBtn = document.getElementById('btn-mute');
    if (muteBtn) muteBtn.textContent = state.settings.muted ? '🔇' : '🔊';
    saveProgress();
  });
  flashBox?.addEventListener('change', () => {
    state.settings.reduceFlash = !!flashBox.checked;
    document.documentElement.classList.toggle('reduce-flash', state.settings.reduceFlash);
    saveProgress();
  });
  zoom?.addEventListener('input', () => {
    state.settings.minimapZoom = Math.max(0.5, Math.min(3, Number(zoom.value) || 1));
    try { minimap.setRadarZoom(state.settings.minimapZoom); } catch { /* ignore */ }
    saveProgress();
  });
}
bindSettingsRow();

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
  try { scene.unfreezeActiveMeshes(); } catch (err) { /* already unfrozen */ }
  slice7ActiveDirty = false;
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
  slice7FreezeQueued = true; // refreeze after the next evaluated render, never pre-render.
  updateAudioPause();
});

// Slice 7: every VFX/rain/shimmer/beacon mesh stays non-pickable (skipPointerMovePicking).
for (const m of scene.meshes) {
  const n = m.name || '';
  if (n === 'mission-beacon' || n === 'p' || n === 'rain-src' ||
    n.startsWith('taxi-stop-') || n.startsWith('race-gate') || n.startsWith('proj-src') ||
    n.startsWith('rd-') || n.startsWith('vp') || n.startsWith('vfx') ||
    n.startsWith('sh-') || n.startsWith('beam-') || n.startsWith('st-') ||
    n.startsWith('hc-') || n.startsWith('orb-pod-')) {
    try { m.isPickable = false; } catch (err) { /* ignore */ }
  }
}

engine.runRenderLoop(() => {
  const now = performance.now();
  const frameSeconds = (now - lastTime) / 1000;
  const rawDt = Math.min(0.05, frameSeconds);
  lastTime = now;
  if (document.hidden || graphicsLost) return;
  if (state.started && !state.mapOpen && !state.paused && !state.helpOpen) sampleRenderTiming(frameSeconds);

  // Brief impact hit-stop micro-freeze for juicy explosions & takedowns
  if (feel.hitStop > 0) {
    feel.hitStop = Math.max(0, feel.hitStop - rawDt);
    scene.render();
    return;
  }

  const dt = rawDt;
  state.time += dt;

  // Dynamic Day/Sunset/Night Cycle (1 full cycle ~ 4.5 minutes)
  if (state.started && !state.mapOpen && !state.paused && !state.helpOpen) {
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
  try { gunShopSys.update(state.time); } catch { /* ignore */ }
  try { firingRangeSys.update(state.time, dt); } catch { /* ignore */ }
  try { genderClinicSys.update(state.time); } catch { /* ignore */ }
  skySys.updateSky(state.dayPhase, state.time, skyPosition, districtFog, stormCover);
  // Slice 7: ease hemi/dir intensity + dir direction off the same daylight value the sky uses.
  const slice7Daylight = Math.max(0, Math.min(1, (Math.sin(state.dayPhase * Math.PI * 2) + 0.25) / 1.1));
  const slice7Ease = 1 - Math.exp(-dt * 2);
  hemi.intensity += ((0.42 + slice7Daylight * 0.58) - hemi.intensity) * slice7Ease;
  dirLight.intensity += (((0.28 + slice7Daylight * 0.85) * (1 - stormCover * 0.58)) - dirLight.intensity) * slice7Ease;
  slice7DirTarget.set(
    Math.cos(state.dayPhase * Math.PI * 2) * 0.6,
    -Math.max(0.25, Math.abs(Math.sin(state.dayPhase * Math.PI * 2))),
    -0.35
  );
  dirLight.direction.x += (slice7DirTarget.x - dirLight.direction.x) * slice7Ease;
  dirLight.direction.y += (slice7DirTarget.y - dirLight.direction.y) * slice7Ease;
  dirLight.direction.z += (slice7DirTarget.z - dirLight.direction.z) * slice7Ease;
  updateSlice7Quality(dt, slice7Daylight);
  // BUILD-17: ease rim/fill + human AO off the same daylight value.
  setRigQualityTier(lightRig, renderScaleIndex);
  updateLightingRig(lightRig, state.dayPhase, { stormCover });

  if (!state.started) {
    worldSys.update(dt, state.time, state.playerPos, 0, null, 'clean');
    // Cinematic orbiting skyline preview over the National Mall!
    const a = state.time * 0.14;
    camera.position.set(Math.cos(a) * 115, 42 + Math.sin(a * 2) * 8, Math.sin(a) * 95);
    camera.setTarget(new BABYLON.Vector3(10, 14, 0));
    scene.render();
    return;
  }

  // Slice 13: map / pause / help all freeze the sim (render-only, audio suspended).
  if (state.mapOpen || state.paused || state.helpOpen) {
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
    jump: keys.has('Space') || touchState.ascend || touchState.jumpPressed,
    handbrake: keys.has('Space'),
    ascend: keys.has('Space') || touchState.ascend,
    descend: keys.has('ControlLeft') || keys.has('ControlRight') || keys.has('KeyQ') || keys.has('KeyX') || touchState.descend
  };
  state.lastControlsForward = controls.forward;

  touchState.jumpPressed = false;

  // Slice 4: BUSTED freeze — ignore all controls while the fade holds.
  if (state.bustFreeze > 0) {
    for (const k of Object.keys(controls)) controls[k] = false;
  }

  // ---- Update Player (On-Foot OR Driving) ----
  let onFootSpeed = 0;
  if (state.playerVehicle) {
    const v = state.playerVehicle;
    state.playerPos.copyFrom(v.pos);
    if (v.spec.allowDriveby) { // drive-by aim: base = ride heading, rider aims with look offset
      state.playerYaw = v.rotY + vehicleLook.yaw;
      state.playerPitch = vehicleLook.pitch;
    } else {
      state.playerYaw = v.rotY; // old cars: heading-locked, no drive-by (unchanged)
    }
    feel.onFootVx = 0;
    feel.onFootVz = 0;
    state.isSprinting = false;
    state.stamina = Math.min(MAX_STAMINA, state.stamina + STAMINA_REGEN_PER_SECOND * dt);
    feel.landDip = Math.max(0, feel.landDip - dt * 1.8);
    if (mobileAimLock) updateMobileAim();
    // Drive-by: micro rides keep the fire cooldown ticking and fire on input; reload ticks too.
    state.fireCd = Math.max(0, state.fireCd - dt);
    if (v.spec.allowDriveby) {
      const rw = WEAPONS[state.weaponIdx];
      if (rw.reloading && updateReload(rw, dt) === 'done') {
        audio.playWeaponSwitch?.();
        if (ui.weaponAmmo) ui.weaponAmmo.textContent = ammoLabel(rw);
      }
      if (mouseDown || touchState.fire) fireWeapon();
      // Micro-rider mount: stand the avatar on the board deck while riding.
      if (v.spec.isMicro && v.micro && v.micro.rider && charMgr.playerAvatar && charMgr.playerAvatar.root.isEnabled()) {
        const wp = v.micro.rider.getAbsolutePosition();
        charMgr.playerAvatar.root.position.copyFrom(wp);
        charMgr.playerAvatar.root.rotation.y = v.rotY + (v.spec.microStyle === 'board' || String(v.spec.id).indexOf('hover') === 0 ? 0.55 : 0);
        const rs = v.riderState || { spdN: Math.min(1, Math.abs(v.speed || 0) / Math.max(1, v.spec.maxSpeed)), steer: v.steerVis || 0, braking: !!v.isDrifting, mountT: (v.micro && v.micro.mountT) || 0, sprint: Math.abs(v.speed || 0) > v.spec.maxSpeed * 0.72 };
        // Input-layer pose flags (vehicles.js owns physics state; main owns aim/fire input).
        rs.firing = !!(mouseDown || touchState.fire) && !WEAPONS[state.weaponIdx].melee;
        rs.aimYaw = vehicleLook.yaw;
        rs.recoil = Math.max(0, Math.min(1, feel.recoilPitch / 0.14));
        poseMicroRider(charMgr.playerAvatar, v.spec.id, rs, state.time);
      }
    }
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

      // Infinite procedural DC: no WORLD_BOUNDS clamp on state.playerPos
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
    // (micro rides own the avatar through the rider-mount block above —
    // the on-foot walk cycle would stomp the ride stance, so it is skipped there).
    const ridingMicroForAvatar = !!(state.playerVehicle && state.playerVehicle.spec.isMicro);
    if (!ridingMicroForAvatar) {
      charMgr.playerAvatar.root.position.copyFrom(state.playerPos);
      charMgr.playerAvatar.root.rotation.y = state.playerYaw;
      charMgr.updatePlayerAvatarAnim(onFootSpeed, state.time, dt, mouseDown || touchState.fire);
    } else {
      // Timer-only decay: the ride pose owns all joints, but these must still tick.
      const pa = charMgr.playerAvatar;
      if (pa.comboTimer > 0) { pa.comboTimer = Math.max(0, pa.comboTimer - dt); if (pa.comboTimer === 0) pa.comboStep = 0; }
      if (pa.slideTimer > 0) pa.slideTimer = Math.max(0, pa.slideTimer - dt);
      if (pa.rollTimer > 0) { pa.rollTimer = Math.max(0, pa.rollTimer - dt); if (pa.rollTimer === 0) pa.isInvulnerable = false; }
      if (pa.vaultTimer > 0) pa.vaultTimer = Math.max(0, pa.vaultTimer - dt);
      if (pa.muzzleTimer > 0) { pa.muzzleTimer -= dt; if (pa.muzzleTimer <= 0 && pa.muzzleFlash) pa.muzzleFlash.setEnabled(false); }
      if (pa.recoil > 0) pa.recoil = Math.max(0, pa.recoil - dt * 2.8);
      if (pa.punchTimer > 0) pa.punchTimer = Math.max(0, pa.punchTimer - dt);
    }

    // Firing + BUILD-11 reload tick
    state.fireCd = Math.max(0, state.fireCd - dt);
    const rw = WEAPONS[state.weaponIdx];
    if (rw.reloading && updateReload(rw, dt) === 'done') {
      audio.playWeaponSwitch?.();
      if (ui.weaponAmmo) ui.weaponAmmo.textContent = ammoLabel(rw);
    }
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
      if (state.playerVehicle && state.playerVehicle.spec.isMicro && audio.playMicroFeel) audio.playMicroFeel('trick');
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
      const ride = state.playerVehicle && state.playerVehicle.spec.isMicro ? state.playerVehicle : null;
      if (!ride) {
        audio.playLand(Math.min(1.8, impactVy / 9));
        addTrauma(Math.min(0.35, impactVy / 34));
        worldSys.spawnDustBurst(landPos, 8, 4.2);
        return;
      }
      const airK = Math.min(1.6, 0.6 + airTime * 0.9);
      audio.playLand(Math.min(1.8, (impactVy / 9) * airK));
      addTrauma(Math.min(0.5, (impactVy / 34) * airK));
      feel.landDip = Math.min(0.4, feel.landDip + Math.min(0.3, airTime * 0.22 + impactVy * 0.008));
      worldSys.spawnDustBurst(landPos, Math.round(6 + Math.min(10, airTime * 8)), 3.4 + Math.min(2.4, airTime * 2));
      if (airTime > 1.1) pushToast(airTime > 1.8 ? `HUGE AIR ${airTime.toFixed(1)}s!` : `BIG AIR ${airTime.toFixed(1)}s`, '#7dd3fc');
    },
    (relSpeed, contactPos, otherVeh) => {
      audio.playCrash(relSpeed / 20);
      addTrauma(Math.min(0.45, relSpeed / 55));
      worldSys.spawnSparks(contactPos, 'fire', 7);
      // Slice 5: ramming a cop is +8 heat; contact decays the fare tip.
      if (otherVeh?.spec?.isPolice && state.playerVehicle && relSpeed > 10) {
        routeVehicleDamage(state.playerVehicle, 0, 'ram-cop');
      }
      if (relSpeed > 16 && state.playerVehicle) {
        damageVehicle(state.playerVehicle, Math.round((relSpeed - 13) * 0.75));
      }
      if (relSpeed > 22 && otherVeh) {
        damageVehicle(otherVeh, Math.round((relSpeed - 18) * 1.1));
      }
    },
    worldSys.getRoadWetness(),
    charMgr.civilians,
    { onVehicleDamaged: (v, dmg, cause) => routeVehicleDamage(v, dmg, cause), audio,
      onNearMiss: (pts) => {
        const micro = !!(state.playerVehicle && state.playerVehicle.spec.isMicro);
        if (!micro) {
          addCash(pts);
          audio.playStuntLand();
          addTrauma(0.28);
          showBanner(`INSANE STUNT JUMP! +₡${pts}`, '#facc15', 3.0);
          saveProgress();
          return;
        }
        addCash(pts); if (audio.playMicroFeel) audio.playMicroFeel('whoosh');
        addTrauma(0.12);
        pushToast(`CLOSE! +₡${pts}`, '#a5f3fc');
        saveProgress();
      },
      onRideTrick: (ev = {}) => {
        if (ev.trick === 'grindTick') { worldSys.spawnSparks(ev.pos, 'cyan', 2); if (audio.playMicroFeel) audio.playMicroFeel('grind'); }
        else if (ev.trick === 'grindStart') pushToast('GRIND!', '#67e8f9');
        else if (ev.trick === 'grindEnd' && (ev.grindTime || 0) > 1.0) {
          const bonus = Math.round(ev.grindTime * 120); addCash(bonus); if (audio.playMicroFeel) audio.playMicroFeel('trick');
          pushToast(`RAIL RIDE ${ev.grindTime.toFixed(1)}s +₡${bonus}`, '#67e8f9'); saveProgress();
        }
        else if (ev.trick === 'air') { if (audio.playMicroFeel) audio.playMicroFeel('trick'); }
        else if (ev.trick === 'pump') { if (audio.playMicroFeel) audio.playMicroFeel('pump', state.playerVehicle ? Math.abs(state.playerVehicle.speed) / 10 : 0); }
      },
      onBail: ({ why, speed, pos }) => {
        if (state.playerVehicle) { toggleVehicle(); state.playerPos.set(pos.x, Math.max(pos.y + 0.4, (city.getSurfaceHeight ? city.getSurfaceHeight(pos.x, pos.z, pos.y, 0.7) : 0) + 0.12), pos.z); }
        damagePlayer(Math.round(10 + speed * 0.5));
        audio.playCrash(Math.min(1, speed / 20));
        worldSys.spawnSparks(state.playerPos, 'fire', 6);
        showBanner(why === 'splash' ? 'WIPEOUT! FISH OUT OF WATER' : why === 'slam' ? 'BAIL! SLAMMED THE LANDING' : 'BAIL! LOST THE BALANCE', '#ef4444', 2.4);
      } }
  );

  // Boost exhaust, ignition punch, drift smoke & low-hull vehicle smoke VFX
  if (state.playerVehicle) state.playerStats.distanceDriven += Math.abs(state.playerVehicle.speed || 0) * dt;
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
  }, {
    heatState: state.heatState,
    weatherBias: district.weatherBias || 'clear'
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
    (victim) => {
      addCash(40);
      audio.playCash();
      addTrauma(0.32);
      triggerHitStop(0.028);
      if (victim?.pos) {
        const vx = state.playerVehicle ? Math.sin(state.playerVehicle.rotY) : 0;
        const vz = state.playerVehicle ? Math.cos(state.playerVehicle.rotY) : 0;
        worldSys.spawnBloodBurst(victim.pos, vx, vz, 2.1);
        worldSys.spawnBloodDecal(victim.pos.x, victim.pos.z, 1.6);
        state.bloodDecalCount += 2;
        state.activeRagdolls += 1;
        audio.playFleshHit?.(true);
        // Vehicular manslaughter only counts if witnessed or phoned in.
        charMgr.witnessCrime(victim.pos.x, victim.pos.z, 'vehicular');
      }
    },
    (heatCtx.heat = state.heat, heatCtx.heatState = state.heatState,
      heatCtx.noiseEvent = state.noiseEvent, heatCtx.lastKnownPos = state.lastKnownPos,
      heatCtx.searchTimer = state.searchTimer,
      heatCtx.onCrimeWitnessed = handleCrimeWitnessed, heatCtx.onNpcVoice = handleNpcVoice,
      heatCtx.onPhoneStarted = handlePhoneStarted, heatCtx.onPhoneReported = handlePhoneReported,
      heatCtx.onPhoneStopped = handlePhoneStopped, heatCtx)
  );

  // BUILD-13: hologram firing-range targets (scanline/flicker shader look,
  // hit flash, ragdoll-lite fall/dissolve, respawn waves).
  holoRange.update(dt, state.time, state.playerPos);

  // ---- Update Projectiles ----
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    const previousPosition = p.pos.clone();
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
        const hitRadius = 0.95 + (p.size - 1) * 0.32;
        if (segmentPointDistanceSq(cop.pos.x, cop.pos.y + 1.1, cop.pos.z, previousPosition, p.pos) < hitRadius * hitRadius) {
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
              state.playerStats.kills++;
              if (state.playerStats.kills % 2 === 0) playPlayerVoiceLine(audio, state.genderId, 'kill');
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
          if (segmentPointDistanceSq(v.pos.x, v.pos.y + 0.9, v.pos.z, previousPosition, p.pos) < 2.4 * 2.4) {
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
          if (segmentPointDistanceSq(c.pos.x, c.pos.y + 1.1, c.pos.z, previousPosition, p.pos) < 1.55 * 1.55) {
            damageCivilian(c, p.damage, pDirX, pDirZ);
            hit = true;
            break;
          }
        }
      }
      // BUILD-13: player rounds strike hologram range targets (kill rewards via
      // onTargetDown; non-killing hits flash + spark + hitmarker here).
      if (!hit) {
        const hr = holoRange.damageFromSegment(previousPosition, p.pos, p.damage);
        if (hr) {
          hit = true;
          if (!hr.killed) {
            worldSys.spawnSparks(new BABYLON.Vector3(hr.target.pos.x, hr.target.pos.y + 1.1, hr.target.pos.z), 'cyan', 5);
            triggerHitmarker(false);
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

  // ---- Slice 4: Heat decay (decayPerSeg table), search timer (searchTime table) & evade ----
  state.bustedCooldown = Math.max(0, state.bustedCooldown - dt);
  state.bustFreeze = Math.max(0, state.bustFreeze - dt);
  if (bustOverlay) bustOverlay.style.opacity = state.bustFreeze > 0 ? '0.55' : '0';
  if (state.wanted > 0 || state.heat > 0) {
    state.playerStats.timeWanted += dt;
    if (state.heatState === 'pursuit' || state.heatState === 'witnessed') {
      state.searchTimer -= dt;
      state.wantedCooldown = Math.max(0, state.searchTimer); // migration alias
      if (state.searchTimer <= 0) state.heatState = 'search';
    } else if (state.heatState === 'search') {
      const decayIdx = state.wanted > 0 ? Math.min(WANTED_TUNING.decayPerSeg.length - 1, state.wanted - 1) : 0;
      state.heat = Math.max(0, state.heat - WANTED_TUNING.decayPerSeg[decayIdx] * dt);
      const prevTier = state.wanted;
      state.wanted = deriveWantedTier();
      if (state.wanted === 0 && prevTier > 0) {
        state.heatState = 'evaded';
        state.evadeTimer = 6;
        if (MISSIONS[state.activeMissionIdx]?.steps[state.missionStep]?.type === 'lose_wanted') saveProgress();
        showBanner('METRO-SEC PURSUIT EVADED', '#22c55e', 2.8);
      }
    } else if (state.heatState === 'evaded') {
      state.evadeTimer -= dt;
      if (state.evadeTimer <= 0) state.heatState = 'clean';
      if (state.heat <= 0 && state.wanted <= 0) state.heatState = state.evadeTimer <= 0 ? 'clean' : 'evaded';
    }
  }

  // ---- Slice 4: BUSTED on cop contact during pursuit (close range, no immunity) ----
  if (state.heatState === 'pursuit' && state.bustedCooldown <= 0 && state.bustFreeze <= 0) {
    for (const cop of charMgr.cops) {
      if (!cop.active || cop.isDrone) continue;
      if (Math.hypot(cop.pos.x - state.playerPos.x, cop.pos.z - state.playerPos.z) < 2.4) {
        bustPlayer();
        break;
      }
    }
  }

  // ---- Slice 5: Pay 'n' Cloak Garages ----
  // Fee = max(ECONOMY.cloakBase, wanted * ECONOMY.cloakPerStar); broke denies with a KIOSK hint.
  // Hull below 60 offers a (100-hull) * ECONOMY.repairPerHull repair first via addCash.
  state.garageCooldown = Math.max(0, state.garageCooldown - dt);
  if (state.playerVehicle && state.playerPos.y < 8 && state.garageCooldown <= 0) {
    for (const g of GARAGES) {
      if (Math.hypot(g.x - state.playerPos.x, g.z - state.playerPos.z) < 7.2) {
        const fee = cloakFee();
        const repair = repairOfferCost(state.playerVehicle);
        if (state.cash < fee + repair) {
          if (state.promptCooldown <= 0) {
            showBanner(`PAY 'N' CLOAK NEEDS ₡${fee + repair} — RUN A FARE OR GIG (OR BRIBE AT A KIOSK)`, '#f97316', 2.6);
            state.promptCooldown = 3;
          }
          break;
        }
        if (repair > 0) {
          addCash(-repair);
          state.repairCostsPaid += repair;
        }
        addCash(-fee);
        state.repairCostsPaid += fee;
        state.playerStats.cloaksUsed++;
        state.wanted = 0;
        state.heat = 0;
        state.heatState = 'clean';
        state.searchTimer = 0;
        state.wantedCooldown = 0;
        vehicleMgr.resprayVehicle(state.playerVehicle);
        audio.playRespray();
        flashVignette('heal', 0.3);
        state.garageCooldown = 8;
        showBanner(`${g.name.toUpperCase()}: RESPRAYED & WANTED CLEARED! (-₡${fee + repair})`, '#22c55e', 3.4);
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

  // ---- Slice 5: gig timers, hotwire progress, exit binding, prompt throttle ----
  state.promptCooldown = Math.max(0, state.promptCooldown - dt);
  state.lastExitTimer = Math.max(0, state.lastExitTimer - dt);
  if (state.lastExitTimer <= 0) state.lastExitVehicle = null;
  for (const gid of Object.keys(state.activeGigTimers)) {
    state.activeGigTimers[gid] -= dt;
    if (state.activeGigTimers[gid] <= 0) {
      delete state.activeGigTimers[gid];
      const gm = MISSIONS.find(m => m.id === gid);
      if (gm && !state.completedMissions.includes(gid) &&
        !(state.activeMissionIdx >= 0 && MISSIONS[state.activeMissionIdx]?.id === gid) &&
        !state.gigOffers.includes(gid)) {
        state.gigOffers.push(gid);
        showBanner(`FIXER BOARD: ${gm.title} RE-OFFERED — OPEN THE MAP`, '#38bdf8', 3.0);
        updateMapLists();
      }
    }
  }
  ensureGigOffers();
  // Hotwire 1.2s progress — needs the player on foot, close, and undamaged.
  if (state.hotwire && !state.playerVehicle) {
    const hw = vehicleMgr.vehicles.find(v => v.id === state.hotwire.vid);
    const hwDist = hw ? Math.hypot(hw.pos.x - state.playerPos.x, hw.pos.z - state.playerPos.z) : Infinity;
    if (!hw || hwDist > 7.2 || hw.driver === 'player') {
      state.hotwire = null;
    } else {
      state.hotwire.t += dt;
      if (state.hotwire.t >= state.hotwire.dur) {
        const wasOcc = hw.driver === 'ai' || hw.driver === 'police';
        finishEnterVehicle(hw, hw.spec.isPolice, wasOcc);
      }
    }
  } else if (state.hotwire && state.playerVehicle) {
    state.hotwire = null;
  }
  // Per-step / per-mission time limits fail the gig on expiry.
  if (state.missionTimeLeft !== null && state.activeMissionIdx >= 0) {
    state.missionTimeLeft -= dt;
    if (state.missionTimeLeft <= 0) failMission('timeout');
  }

  if (objective) {
    const d = Math.hypot(objective.x - state.playerPos.x, objective.z - state.playerPos.z);
    const nearSurface = d < (objective.step?.radius || 13) &&
      state.playerPos.y - city.getSurfaceHeight(objective.x, objective.z, state.playerPos.y, 0.55) < 5;
    if (state.taxiJob) {
      const job = state.taxiJob;
      job.timer += dt;
      const cab = state.playerVehicle;
      if (cab !== job.vehicle) {
        // Lost the cab mid-fare — prompt, then the toggleVehicle cancel path clears it.
        state.taxiJob = null;
        showBanner('CYBER-CAB FARE LOST · CAB ABANDONED', '#94a3b8', 2.5);
      } else {
      if (job.phase === 'dropoff') job.lowestHull = Math.min(job.lowestHull, job.vehicle.hp);
      job.atStop = cab === job.vehicle && nearSurface;
      const stopped = job.atStop &&
        Math.hypot(cab.vel.x, cab.vel.z) < 1.6 && Math.abs(cab.vy) < 1.4 &&
        (!cab.spec.canFly || cab.grounded);
      const passengerAtDoor = charMgr.updateTaxiPassenger(dt, state.time, job, stopped);
      job.stopTime = stopped ? job.stopTime + dt : 0;
      // Slice 5: 25s idle pickup cancels the fare + rating hit.
      if (job.phase === 'pickup' && !job.atStop) {
        job.idleTimer += dt;
        if (job.idleTimer > 25) {
          state.taxiJob = null;
          state.taxiRating = Math.max(1, state.taxiRating - 1);
          charMgr.updateTaxiPassenger(dt, state.time, null);
          showBanner('FARE CANCELLED · PASSENGER WALKED OUT — RATING HIT', '#f97316', 3.5);
          saveProgress();
        }
      } else {
        job.idleTimer = 0;
      }
      if (state.taxiJob) {
      // Live meter: ECONOMY base + per-unit distance + current tip.
      job.meter = Math.round(ECONOMY.fareBase + ECONOMY.farePerUnit * (job.distance || 0)) + Math.max(0, Math.round(job.tip));
      const ready = job.phase === 'dropoff' || passengerAtDoor || job.stopTime >= 3.2;
      job.passengerApproaching = stopped && !ready;
      if (ready && job.stopTime >= 0.85) {
        if (job.phase === 'pickup') {
          const destinations = TAXI_SPOTS.filter(spot => spot !== job.spot);
          const next = destinations[Math.floor(Math.random() * destinations.length)];
          job.distance = Math.hypot(next.x - job.spot.x, next.z - job.spot.z);
          job.spot = next;
          job.pickup = false;
          job.phase = 'dropoff';
          job.stopTime = 0;
          job.atStop = false;
          job.passengerApproaching = false;
          job.idleTimer = 0;
          job.dropoffTime = 0;
          job.startHull = cab.hp;
          job.lowestHull = cab.hp;
          audio.playCarDoor();
          showBanner('PASSENGER ABOARD · DRIVE TO ' + next.name.toUpperCase(), '#facc15', 3.4);
        } else {
          charMgr.releaseTaxiPassenger(cab);
          // Slice 5: fare = ECONOMY.fareBase + farePerUnit * distance + tip;
          // tip rewards speed-without-damage, decays with damage, never below zero.
          job.dropoffTime = Math.max(1, job.timer);
          const speedBonus = Math.min(40, Math.round(job.distance / job.dropoffTime * 0.8));
          const finalTip = Math.max(0, Math.round(job.tip) + speedBonus);
          const fare = Math.round(ECONOMY.fareBase + ECONOMY.farePerUnit * job.distance) + finalTip;
          state.playerStats.faresCompleted++;
          state.taxiRating = Math.max(1, Math.min(5, state.taxiRating + (job.lowestHull >= job.startHull ? 0.2 : -0.3)));
          addCash(fare);
          audio.playMissionComplete();
          showBanner(`CYBER-CAB FARE COMPLETE · +₡${fare} (TIP +₡${finalTip})`, '#22c55e', 3.5);
          state.taxiJob = null;
          saveProgress();
        }
      }
      }
      // Slice 5: fare blocks gig beacon pickup except the m3 race.
      const gm = state.activeMissionIdx >= 0 ? MISSIONS[state.activeMissionIdx] : null;
      if (gm && state.taxiJob) {
        const gstep = gm.steps[state.missionStep];
        if (gstep) {
          const gd = Math.hypot(gstep.x - state.playerPos.x, gstep.z - state.playerPos.z);
          const gsurf = state.playerPos.y - city.getSurfaceHeight(gstep.x, gstep.z, state.playerPos.y, 0.55) < 5;
          if (gd < (gstep.radius || 13) && gsurf) {
            if (gm.id === 'm7' && (gstep.type === 'race_start' || gstep.type === 'checkpoint')) {
              const inGroundCab = state.playerVehicle && !state.playerVehicle.spec.canFly;
              const gateObj = { x: gstep.x, z: gstep.z, step: gstep };
              if (gstep.type !== 'race_start' || (inGroundCab && isAtRaceGate(gateObj, getRaceGateHeading(gateObj), state.playerPos))) {
                startRaceCountdown(gstep.x, gstep.z, gstep.radius);
              }
            } else if (state.promptCooldown <= 0) {
              showBanner('FINISH OR CANCEL THE FARE FIRST (T) BEFORE THE GIG', '#facc15', 2.5);
              state.promptCooldown = 3;
            }
          }
          tickRaceCountdown(dt);
        }
      }
      } // end cab check
    } else if (objective.step && state.activeMissionIdx >= 0) {
      const activeMission = MISSIONS[state.activeMissionIdx];
      // Slice 5: an active fare blocks gig beacon pickup except the m3 race.
      if (state.taxiJob && activeMission?.id !== 'm7') {
        if (nearSurface && state.promptCooldown <= 0) {
          showBanner('FINISH OR CANCEL THE FARE FIRST (T) BEFORE THE GIG', '#facc15', 2.5);
          state.promptCooldown = 3;
        }
      } else {
      const { type, wantedOnComplete } = objective.step;
      const req = objective.step.requireVehicle;
      const pv = state.playerVehicle;
      const reqOk = req === 'ground' ? !!(pv && !pv.spec.canFly)
        : req === 'canFly' ? !!(pv && pv.spec.canFly)
        : req === 'taxi' ? !!(pv && pv.spec.isTaxi)
        : req === 'any' ? !!pv
        : req === 'none' ? true
        : type === 'drive' ? !!pv // legacy bare drive = any vehicle
        : (type !== 'checkpoint' && type !== 'race_start') ? true
        : !!(pv && !pv.spec.canFly); // legacy race gates need ground cars
      const needText = objective.step.failText || activeMission?.failText ||
        (req === 'canFly' ? 'Repo needs a VTOL spinner'
          : req === 'taxi' ? 'THIS GIG NEEDS A CAB'
          : req === 'ground' ? 'NEED A GROUND VEHICLE — NOT ON FOOT'
          : 'NEED WHEELS — GRAB A VEHICLE');
      // Slice 5: drive steps fail on-foot with a prompt (no silent skip).
      if (!reqOk && nearSurface && state.promptCooldown <= 0) {
        showBanner(needText, '#f97316', 2.5);
        state.promptCooldown = 3;
      }
      const canFinish = (type !== 'lose_wanted' || state.wanted === 0) && reqOk;
      const reached = nearSurface && canFinish && (!isRaceGate || isAtRaceGate(objective, gateHeading, state.playerPos));
      if (reached && type === 'race_start') {
        // Slice 5: m3 3-2-1 countdown. False start (leaving the gate) resets to the gate.
        startRaceCountdown(objective.x, objective.z, objective.step.radius);
      } else if (reached) {
        if (wantedOnComplete) addWanted(wantedOnComplete);
        const m = MISSIONS[state.activeMissionIdx];
        state.missionStep++;
        if (state.missionStep < m.steps.length && Number.isFinite(m.steps[state.missionStep].timeLimit)) {
          state.missionTimeLeft = m.steps[state.missionStep].timeLimit;
        }
        if (state.missionStep >= m.steps.length) {
          const gigInfo = m.type === 'gig' ? careerInfo(m.id) : null;
          const careerBonus = gigInfo ? Math.round(m.reward * (gigInfo.mult - 1)) : 0;
          addCash(m.reward + careerBonus);
          if (!state.completedMissions.includes(m.id)) state.completedMissions.push(m.id);
          audio.playMissionComplete();
          if (type === 'checkpoint') {
            const elapsed = state.raceElapsed;
            const record = state.raceBest === null || elapsed < state.raceBest;
            if (record) state.raceBest = elapsed;
            showBanner((record ? 'NEW PERSONAL BEST' : 'CIRCUIT COMPLETE') + ' · ' + formatRaceTime(elapsed) + ' · +₡' + m.reward, '#22c55e', 5);
            state.raceElapsed = null;
          } else {
            const careerTag = gigInfo ? ` · ${gigInfo.career.profession} ${gigInfo.rankName}${careerBonus > 0 ? ` RANK PAY +₡${careerBonus}` : ''}` : '';
            showBanner(`GIG COMPLETE: ${m.title} (+₡${m.reward + careerBonus})${careerTag}`, '#22c55e', 4.2);
            try {
              const done = playMissionCue(audio, m.id, 2);
              if (done) setTimeout(() => showBanner(`${VOICE_ROLES[done.r]?.name || 'FIXER'}: ${done.t}`, '#22c55e', 4.5), 1200);
            } catch { /* voice best-effort */ }
            setTimeout(() => playPlayerVoiceLine(audio, state.genderId, 'combat'), 6500);
          }
          if (gigInfo) {
            state.careerXP[m.id] = gigInfo.xp + 60 + 20 * m.steps.length;
            const after = careerInfo(m.id);
            if (after.idx > gigInfo.idx) {
              const msg = `RANK UP · ${after.career.profession} ${after.rankName} · PAY ×${after.mult}`;
              setTimeout(() => showBanner(msg, '#facc15', 5), 2600);
              try { setTimeout(() => speakVoice(audio, `Rank up! ${after.career.profession}. ${after.rankName}. Pay multiplied!`, 'dispatch'), 2600); } catch { /* voice best-effort */ }
            }
          }
          const nextUnfinished = MISSIONS.findIndex((_, offset) => {
            const next = MISSIONS[(state.activeMissionIdx + 1 + offset) % MISSIONS.length];
            return !state.completedMissions.includes(next.id);
          });
          state.activeMissionIdx = nextUnfinished < 0 ? -1 : (state.activeMissionIdx + 1 + nextUnfinished) % MISSIONS.length;
          state.missionStep = 0;
          state.missionTimeLeft = state.activeMissionIdx >= 0 && Number.isFinite(MISSIONS[state.activeMissionIdx].timeLimit)
            ? MISSIONS[state.activeMissionIdx].timeLimit : null;
        } else {
          audio.playCash();
          try {
            const mid = playMissionCue(audio, m.id, 1);
            showBanner(mid ? `${VOICE_ROLES[mid.r]?.name || 'FIXER'}: ${mid.t}` : 'OBJECTIVE UPDATED', '#38bdf8', 3.2);
          } catch { showBanner('OBJECTIVE UPDATED', '#38bdf8', 2.2); }
        }
        saveProgress();
      }
      } // end fare-block else
      // Slice 5: race countdown ticks + false-start reset, independent of the reach edge.
      tickRaceCountdown(dt);
    }
  }

  if (!state.taxiJob) charMgr.updateTaxiPassenger(dt, state.time, null);
  updateTaxiBay(state.taxiJob);

  // ---- Smooth Open-World Third-Person / First-Person Camera + Dynamic FOV, Shake & Banking ----
  feel.trauma = Math.max(0, feel.trauma - dt * 1.45);
  feel.recoilPitch = Math.max(0, feel.recoilPitch - dt * 0.36);
  feel.chBloom = Math.max(0, feel.chBloom - dt * 3.4);
  camTransition = Math.max(0, camTransition - dt);
  const shakeMag = feel.trauma * feel.trauma;
  const shakeScale = state.playerVehicle ? 0.35 : 0.25;
  const shakeX = Math.sin(state.time * 53.1) * shakeMag * 0.55 * shakeScale;
  const shakeY = Math.cos(state.time * 61.7) * shakeMag * 0.48 * shakeScale;
  const shakeZ = Math.sin(state.time * 47.3) * shakeMag * 0.45 * shakeScale;
  const shakeRoll = Math.sin(state.time * 42.9) * shakeMag * 0.045 * shakeScale;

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
      slice7FpPos.set(v.pos.x + shakeX * 0.35, v.pos.y + v.spec.h * 0.92 + v.suspensionDip * 0.5 + shakeY * 0.35, v.pos.z + shakeZ * 0.35);
      if (camTransition > 0) {
        BABYLON.Vector3.LerpToRef(camera.position, slice7FpPos, 1 - Math.exp(-dt * 14), camera.position);
      } else {
        camera.position.copyFrom(slice7FpPos);
      }
      camera.setTarget(new BABYLON.Vector3(
        v.pos.x + viewX * Math.cos(viewPitch) * 20,
        v.pos.y + v.spec.h * 0.85 - Math.sin(viewPitch) * 20 + (isFlyer ? v.vy * 0.25 : 0),
        v.pos.z + viewZ * Math.cos(viewPitch) * 20
      ));
    } else {
      const dist = (isFlyer ? 11.4 : 10.0) + Math.min(4.8, absSpd * 0.085) + (v.isBoosting ? 1.1 : 0);
      const desired = new BABYLON.Vector3(
        v.pos.x - viewX * dist + shakeX,
        v.pos.y + (isFlyer ? 5.0 : 4.5) + viewPitch * 5 + Math.min(1.4, absSpd * 0.02) - (isFlyer ? v.vy * 0.08 : 0) + shakeY - feel.landDip * 0.7,
        v.pos.z - viewZ * dist + shakeZ
      );
      const anchor = new BABYLON.Vector3(v.pos.x, v.pos.y + Math.max(1.65, v.spec.h * 0.85), v.pos.z);
      updateChaseCamera(v, anchor, desired, dt, 8.5);
      const lookAhead = Math.min(16, 5.5 + absSpd * 0.14) * Math.max(0, Math.cos(vehicleLook.yaw));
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
      slice7FpPos.set(
        state.playerPos.x + shakeX * 0.25,
        state.playerPos.y + 1.72 + bobY - feel.landDip + shakeY * 0.25,
        state.playerPos.z + shakeZ * 0.25
      );
      if (camTransition > 0) {
        BABYLON.Vector3.LerpToRef(camera.position, slice7FpPos, 1 - Math.exp(-dt * 14), camera.position);
      } else {
        camera.position.copyFrom(slice7FpPos);
      }
      camera.setTarget(new BABYLON.Vector3(
        state.playerPos.x + Math.sin(state.playerYaw) * Math.cos(effPitch) * 20,
        state.playerPos.y + 1.72 + bobY - feel.landDip - Math.sin(effPitch) * 20,
        state.playerPos.z + Math.cos(state.playerYaw) * Math.cos(effPitch) * 20
      ));
    } else {
      const camDist = 6.2;
      // Slice 7: 0.9m right shoulder offset on foot (0 in vehicle).
      const shoulderX = Math.cos(state.playerYaw) * 0.9;
      const shoulderZ = -Math.sin(state.playerYaw) * 0.9;
      const desired = new BABYLON.Vector3(
        state.playerPos.x - Math.sin(state.playerYaw) * camDist + shoulderX + shakeX,
        state.playerPos.y + 3.2 + effPitch * 3.0 - feel.landDip * 0.6 + shakeY,
        state.playerPos.z - Math.cos(state.playerYaw) * camDist + shoulderZ + shakeZ
      );
      const anchor = new BABYLON.Vector3(state.playerPos.x, state.playerPos.y + 1.72, state.playerPos.z);
      updateChaseCamera(state.playerPos, anchor, desired, dt, 12);
      camera.setTarget(new BABYLON.Vector3(
        state.playerPos.x + Math.sin(state.playerYaw) * 4 + shoulderX,
        state.playerPos.y + 1.6 - effPitch * 2.5,
        state.playerPos.z + Math.cos(state.playerYaw) * 4 + shoulderZ
      ));
    }
  }

  if (!state.playerVehicle && mobileAimLock) camera.setTarget(mobileAimLock.point);

  feel.camFov += (targetFov - feel.camFov) * Math.min(1, dt * 7.5);
  feel.camRoll += (targetCamRoll - feel.camRoll) * Math.min(1, dt * 8.0);
  camera.fov = feel.camFov;
  camera.rotation.z = feel.camRoll + shakeRoll;

  // Slice 13: coach step 2 clears after ~80m of driving.
  if (state.tutorialActive && !state.tutorialDone && state.tutorialStep === 2 && state.playerVehicle) {
    state.tutorialDriveAccum += Math.abs(state.playerVehicle.speed || 0) * dt;
    if (state.tutorialDriveAccum >= 80) advanceTutorial(2);
  }

  // ---- Audio Update ----
  const vehSpeed = state.playerVehicle ? Math.abs(state.playerVehicle.speed) : 0;
  const isDrifting = !!(state.playerVehicle && state.playerVehicle.isDrifting);
  const isBoosting = !!(state.playerVehicle && state.playerVehicle.isBoosting);
  audio.update(
    dt, !!state.playerVehicle, vehSpeed, state.wanted, isDrifting, isBoosting,
    state.playerVehicle, controls.forward || controls.back || controls.ascend, worldSys.getRoadWetness(),
    state.heatState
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
  if (ui.crosshair && (!state.playerVehicle || state.playerVehicle.spec.allowDriveby)) {
    const rideSpd = state.playerVehicle ? Math.abs(state.playerVehicle.speed || 0) * 1.6 : 0;
    const moveBloom = Math.min(0.28, (state.playerVehicle ? rideSpd : onFootSpeed) / 48);
    ui.crosshair.style.setProperty('--ch-scale', (1 + feel.chBloom + moveBloom).toFixed(2));
  }

  // ---- HUD Updates ----
  const hours = Math.floor((state.dayPhase * 24 + 6) % 24);
  const mins = Math.floor(((state.dayPhase * 24 + 6) % 1) * 60);
  ui.clock.textContent = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  // Slice 4: heat-pip augmentation of the wanted stars + heat-state pill.
  const heatShown = Math.max(0, Math.round(state.heat));
  ui.stars.textContent = '★'.repeat(state.wanted) + '☆'.repeat(5 - state.wanted) + (state.heat > 0 ? ` ·${heatShown}` : '');
  ui.stars.classList.toggle('hot', state.wanted > 0);
  const pillLabel = state.heatState.toUpperCase() + (state.wanted > 0 ? ` ·${state.wanted}` : '');
  if (ui.heatPill.textContent !== pillLabel) ui.heatPill.textContent = pillLabel;
  ui.heatPill.classList.toggle('hidden', state.heatState === 'clean');
  ui.heatPill.style.color = state.wanted > 0 ? '#f87171' : '#38bdf8';
  ui.heatPill.style.borderColor = state.wanted > 0 ? '#f87171' : '#38bdf8';
  ui.cash.textContent = `₡${state.cash.toLocaleString()}`;
  ui.shards.textContent = `${state.collectedShards.length}/12`;
  ui.hpVal.textContent = Math.round(state.hp);
  ui.hpBar.value = state.hp;
  ui.armorVal.textContent = Math.round(state.armor);
  ui.armorBar.value = state.armor;

  const curW = WEAPONS[state.weaponIdx];
  ui.weaponName.textContent = curW.name;
  ui.weaponAmmo.textContent = ammoLabel(curW);
  ui.crosshair.classList.toggle('hidden', !!(state.playerVehicle && !state.playerVehicle.spec.allowDriveby));
  if (ui.aim) ui.aim.disabled = !!(state.playerVehicle && !state.playerVehicle.spec.allowDriveby);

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
    const isTrickRideHud = !!pv.spec.isMicro && (pv.spec.microStyle === 'board' || pv.spec.microStyle === 'scoot');
    if (ui.btnFlyUp && isTrickRideHud) { ui.btnFlyUp.classList.remove('hidden'); if (ui.btnFlyUp.textContent !== 'JUMP') ui.btnFlyUp.textContent = 'JUMP'; }
    if (ui.btnFlyDown && isTrickRideHud) ui.btnFlyDown.classList.add('hidden');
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

  // Slice 5: distinct interact prompts — hijack / hotwire / repair / cloak / gig-pickup / bribe.
  let prompt = '';
  if (!state.playerVehicle) {
    const nearCar = vehicleMgr.findNearestVehicle(state.playerPos, 7.2);
    const nearKiosk = KIOSKS.find(k => Math.hypot(k.x - state.playerPos.x, k.z - state.playerPos.z) < 6.5);
    const nearGarage = GARAGES.find(g => Math.hypot(g.x - state.playerPos.x, g.z - state.playerPos.z) < 7.2);
    const nearGunShop = findNearestGunShop(state.playerPos.x, state.playerPos.z, 9);
    const nearClinic = nearGunShop ? null : findNearestGenderClinic(state.playerPos.x, state.playerPos.z, 9);
    if (nearGunShop) {
      prompt = `[E] ${nearGunShop.name} — BUY GUNS · RANGE BEHIND SHOP (BEST ${state.rangeBest})`;
    } else if (nearClinic) {
      prompt = `[E] ${nearClinic.name} — AFFIRM GENDER (CURRENT: ${state.genderId.toUpperCase()}) · FREE`;
    } else if (state.hotwire) {
      const hw = vehicleMgr.vehicles.find(v => v.id === state.hotwire.vid);
      const pct = Math.floor(state.hotwire.t / state.hotwire.dur * 100);
      prompt = hw ? `[F] HOTWIRING ${hw.spec.name}… ${Math.min(99, pct)}% — DAMAGE CANCELS` : '';
    } else if (nearKiosk) {
      if (state.wanted > 0 && (state.heatState === 'search' || state.heatState === 'evaded')) {
        prompt = state.cash >= ECONOMY.bribeCost
          ? `[E] BRIBE ${nearKiosk.name} — wanted -1 (₡${ECONOMY.bribeCost})`
          : `[E] BRIBE ${nearKiosk.name} — NEED ₡${ECONOMY.bribeCost}`;
      } else if (state.wanted > 0) {
        prompt = `${nearKiosk.name} — BRIBE UNAVAILABLE IN PURSUIT, EVADE FIRST`;
      } else {
        prompt = `[E] ${nearKiosk.name} — Resupply HP/Armor/Ammo (₡100)`;
      }
    } else if (nearGarage) {
      prompt = `${nearGarage.name} — DRIVE IN TO REPAIR + CLOAK`;
    } else if (nearCar) {
      const occupied = nearCar.driver === 'ai' || nearCar.driver === 'police';
      const speed = Math.abs(nearCar.speed || 0);
      const tag = nearCar.spec.canFly ? ' [FLYING CAR]' : '';
      if (occupied) {
        prompt = (Math.hypot(nearCar.pos.x - state.playerPos.x, nearCar.pos.z - state.playerPos.z) <= 3 && speed < 6)
          ? `[F] HIJACK ${nearCar.spec.name}${tag} — DRIVER INSIDE`
          : `[F] HIJACK ${nearCar.spec.name}${tag} — SLOW IT DOWN, GET CLOSE`;
      } else if (!state.ownedVehicles.includes(nearCar.id) && !(state.lastExitVehicle === nearCar.id && state.lastExitTimer > 0) && !nearCar.spec.isPolice) {
        prompt = `[F] HOTWIRE ${nearCar.spec.name}${tag} — 1.2S, HOLD STILL`;
      } else {
        const action = nearCar.spec.canFly ? 'Fly' : 'Drive';
        prompt = `[F] ${action} ${nearCar.spec.name}${tag}`;
      }
    } else if (objective && !objective.custom && !state.taxiJob && objective.step) {
      const gd = Math.hypot(objective.x - state.playerPos.x, objective.z - state.playerPos.z);
      if (gd < 30) prompt = `GIG PICKUP: ${objective.label} — DRIVE INTO THE BEACON`;
    }
  } else {
    const nearGarage = GARAGES.find(g => Math.hypot(g.x - state.playerPos.x, g.z - state.playerPos.z) < 7.2);
    if (nearGarage) {
      const fee = cloakFee();
      const repair = repairOfferCost(state.playerVehicle);
      prompt = state.cash >= fee + repair
        ? `[GARAGE] CLOAK ${nearGarage.name} — respray + wanted clear (₡${fee}${repair ? ` + repair ₡${repair}` : ''})`
        : `[GARAGE] CLOAK ${nearGarage.name} — NEED ₡${fee + repair} (KIOSK BRIBE ₡${ECONOMY.bribeCost}?)`;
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
    const action = job.phase === 'pickup' ? 'Pick up passenger' : 'Drop off passenger';
    const hint = job.passengerApproaching ? 'Passenger approaching'
      : job.stopTime > 0 ? 'Hold position · ' + Math.min(100, Math.floor(job.stopTime / 0.85 * 100)) + '%'
      : job.atStop ? 'Brake to a stop' : 'Follow the marker';
    // Slice 5: meter + tip + timer + rating readout.
    const meter = `METER ₡${job.meter || 0} · TIP ₡${Math.max(0, Math.round(job.tip || 0))}`;
    const clock = ` · ${Math.floor(job.timer / 60)}:${String(Math.floor(job.timer % 60)).padStart(2, '0')}`;
    const rating = ` · ★${Number(job.rating ?? state.taxiRating).toFixed(1)}`;
    missionBodyText = action + ' at ' + job.spot.name + ' · ' + hint + ' · ' + meter + clock + rating;
    objectiveDistanceM = Math.hypot(job.spot.x - state.playerPos.x, job.spot.z - state.playerPos.z);
  } else {
    const current = getActiveObjective();
    if (current?.step) {
      missionTitleText = current.label;
      // Slice 5: 3-2-1 countdown + per-step time limit + race timer readout.
      const cd = state.raceCountdown !== null ? ' · START IN ' + Math.max(1, Math.ceil(state.raceCountdown)) : '';
      const limit = state.missionTimeLeft !== null ? ' · ⏱' + Math.ceil(state.missionTimeLeft) + 'S' : '';
      const clock = current.step.type === 'checkpoint' && state.raceElapsed !== null ? ' · ' + formatRaceTime(state.raceElapsed) : '';
      const best = (current.step.type === 'checkpoint' || current.step.type === 'race_start') && state.raceBest !== null
        ? ' · BEST ' + formatRaceTime(state.raceBest) : '';
      objectiveDistanceM = Math.hypot(current.x - state.playerPos.x, current.z - state.playerPos.z);
      missionBodyText = current.step.prompt + cd + limit + clock + best + ` · ${Math.round(objectiveDistanceM)}m`;
    } else {
      missionTitleText = 'FIXER GIGS';
      missionBodyText = 'Open the map to replay a completed gig.';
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
      gunShops: GUN_SHOPS,
      firingRanges: FIRING_RANGES,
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

// === HUD & UX Upgrade Wiring (Weapon Wheel, Photo Mode, Fast-Travel, Gamepad, Thumbstick, Gauges) ===
(function initHudUxUpgrades() {
  const startBtnEl = document.getElementById('start-btn');
  if (startBtnEl) startBtnEl.disabled = false;
  const wheelEl = document.getElementById('weapon-wheel');
  const wheelSlotsEl = document.getElementById('weapon-wheel-slots');
  const wheelNameEl = document.getElementById('wheel-selected-name');
  const wheelDescEl = document.getElementById('wheel-selected-desc');
  if (wheelEl && wheelSlotsEl && typeof WEAPONS !== 'undefined') {
    const count = WEAPONS.length;
    const radius = 128;
    WEAPONS.forEach((w, idx) => {
      const angle = (idx / count) * Math.PI * 2 - Math.PI / 2;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wheel-slot';
      btn.textContent = w.name;
      btn.style.left = `${170 + Math.cos(angle) * radius}px`;
      btn.style.top = `${170 + Math.sin(angle) * radius}px`;
      btn.addEventListener('mouseenter', () => {
        if (wheelNameEl) wheelNameEl.textContent = w.name;
        if (wheelDescEl) wheelDescEl.textContent = w.melee || !Number.isFinite(w.magSize) ? 'Melee · ∞' : `DMG ${w.damage} · RNG ${w.range}m · MAG ${w.magSize}`;
      });
      btn.addEventListener('click', () => {
        if (typeof selectWeapon === 'function') selectWeapon(idx);
        wheelEl.classList.add('hidden');
      });
      wheelSlotsEl.appendChild(btn);
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Tab' && state && state.started && !state.paused) {
        e.preventDefault();
        wheelEl.classList.remove('hidden');
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === 'Tab') wheelEl.classList.add('hidden');
    });
  }

  // Post-Gig Summary Card
  const postGigCard = document.getElementById('post-gig-card');
  const postGigDismiss = document.getElementById('post-gig-dismiss');
  if (postGigDismiss && postGigCard) {
    postGigDismiss.addEventListener('click', () => postGigCard.classList.add('hidden'));
  }
  window.showPostGigCard = function showPostGigCard(title, payout, rep, bonus = 'CLEAN RUN') {
    if (!postGigCard) return;
    const tEl = document.getElementById('post-gig-title');
    const pEl = document.getElementById('post-gig-payout');
    const rEl = document.getElementById('post-gig-rep');
    const bEl = document.getElementById('post-gig-bonus');
    if (tEl) tEl.textContent = title || 'FIXER GIG COMPLETE';
    if (pEl) pEl.textContent = `+₡${payout || 0}`;
    if (rEl) rEl.textContent = `+${rep || 0}`;
    if (bEl) bEl.textContent = bonus;
    postGigCard.classList.remove('hidden');
  };

  // Photo Mode
  const photoHud = document.getElementById('photo-mode-hud');
  const btnPhoto = document.getElementById('btn-photo');
  const photoFov = document.getElementById('photo-fov');
  const photoFilterBtn = document.getElementById('photo-filter-btn');
  const photoHideBtn = document.getElementById('photo-hide-btn');
  const photoSnapBtn = document.getElementById('photo-snap-btn');
  const photoExitBtn = document.getElementById('photo-exit-btn');
  const PHOTO_FILTERS = [
    { name: 'NONE', css: 'none' },
    { name: 'NEON', css: 'contrast(1.22) saturate(1.45)' },
    { name: 'NOIR', css: 'grayscale(1) contrast(1.2)' },
    { name: 'CYBER', css: 'sepia(0.45) hue-rotate(175deg) saturate(1.3)' }
  ];
  let photoFilterIdx = 0;
  let photoActive = false;
  function togglePhotoMode(force) {
    photoActive = typeof force === 'boolean' ? force : !photoActive;
    if (photoHud) photoHud.classList.toggle('hidden', !photoActive);
    if (!photoActive) {
      document.body.classList.remove('photo-hide-ui');
      if (canvas) canvas.style.filter = 'none';
      if (camera) camera.fov = 0.85;
    }
  }
  if (btnPhoto) btnPhoto.addEventListener('click', () => togglePhotoMode());
  if (photoExitBtn) photoExitBtn.addEventListener('click', () => togglePhotoMode(false));
  if (photoHideBtn) photoHideBtn.addEventListener('click', () => document.body.classList.toggle('photo-hide-ui'));
  if (photoFov) {
    photoFov.addEventListener('input', () => {
      if (camera) camera.fov = (Number(photoFov.value) * Math.PI) / 180;
    });
  }
  if (photoFilterBtn) {
    photoFilterBtn.addEventListener('click', () => {
      photoFilterIdx = (photoFilterIdx + 1) % PHOTO_FILTERS.length;
      const f = PHOTO_FILTERS[photoFilterIdx];
      photoFilterBtn.textContent = `FILTER: ${f.name}`;
      if (canvas) canvas.style.filter = f.css;
    });
  }
  if (photoSnapBtn && canvas) {
    photoSnapBtn.addEventListener('click', () => {
      try {
        const a = document.createElement('a');
        a.download = `gravegain3dd-photo-${Date.now()}.png`;
        a.href = canvas.toDataURL('image/png');
        a.click();
      } catch { /* ignore tainted canvas */ }
    });
  }
  window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'p' && state && state.started && !state.mapOpen) togglePhotoMode();
    if (e.key === 'Escape' && photoActive) togglePhotoMode(false);
    if (e.key.toLowerCase() === 'h' && photoActive) document.body.classList.toggle('photo-hide-ui');
  });

  // Fast-Travel on M Map (Shift+Click or Double-Click)
  const fullMapCanvas = document.getElementById('fullmap-canvas');
  if (fullMapCanvas && typeof minimap !== 'undefined' && minimap.findFastTravelTarget) {
    const tryFastTravel = (e) => {
      if (state && state.wanted > 0) {
        if (typeof pushToast === 'function') pushToast('Cannot fast-travel while wanted!', '#ef4444');
        return;
      }
      const target = minimap.findFastTravelTarget(e.clientX, e.clientY);
      if (!target) return;
      if (state && state.playerPos) {
        state.playerPos.x = target.x;
        state.playerPos.z = target.z;
        if (state.playerVehicle && state.playerVehicle.mesh) {
          state.playerVehicle.mesh.position.x = target.x;
          state.playerVehicle.mesh.position.z = target.z;
        } else if (charMgr && charMgr.playerMesh) {
          charMgr.playerMesh.position.x = target.x;
          charMgr.playerMesh.position.z = target.z;
        }
        if (typeof pushToast === 'function') pushToast(`Fast-traveled to ${target.name}`, '#38bdf8');
      }
    };
    fullMapCanvas.addEventListener('dblclick', tryFastTravel);
    fullMapCanvas.addEventListener('click', (e) => { if (e.shiftKey) tryFastTravel(e); });
  }

  // Mobile Dynamic Thumbstick Visual
  const touchMove = document.getElementById('touch-move');
  const touchThumb = document.getElementById('touch-thumb');
  if (touchMove && touchThumb) {
    const resetThumb = () => { touchThumb.style.transform = 'translate(-50%, -50%)'; };
    const moveThumb = (clientX, clientY) => {
      const r = touchMove.getBoundingClientRect();
      const dx = Math.max(-28, Math.min(28, clientX - (r.left + r.width / 2)));
      const dy = Math.max(-28, Math.min(28, clientY - (r.top + r.height / 2)));
      touchThumb.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    };
    touchMove.addEventListener('pointermove', (e) => { if (e.buttons > 0 || e.pointerType === 'touch') moveThumb(e.clientX, e.clientY); });
    touchMove.addEventListener('pointerup', resetThumb);
    touchMove.addEventListener('pointercancel', resetThumb);
  }

  // Speedometer/Altimeter Arc, Wanted Cooldown Ring & Gamepad Polling
  const speedArc = document.getElementById('veh-speed-arc');
  const altArc = document.getElementById('veh-alt-arc');
  const wantedRing = document.getElementById('wanted-ring');
  const wantedRingFill = document.getElementById('wanted-ring-fill');
  setInterval(() => {
    if (!state || !state.started) return;
    if (speedArc && state.playerVehicle) {
      const spd = Math.min(180, Math.abs(state.playerVehicle.speed || 0) * 2.237);
      speedArc.style.strokeDashoffset = String(144.5 * (1 - spd / 180));
    }
    if (altArc && state.playerVehicle) {
      const isFly = Boolean(state.playerVehicle.spec && state.playerVehicle.spec.canFly);
      altArc.classList.toggle('hidden', !isFly);
      if (isFly) {
        const alt = Math.max(0, Math.min(120, (state.playerPos?.y || 0)));
        altArc.style.strokeDashoffset = String(113.1 * (1 - alt / 120));
      }
    }
    if (wantedRing && wantedRingFill) {
      const timer = state.searchTimer || 0;
      wantedRing.classList.toggle('hidden', timer <= 0);
      if (timer > 0) {
        const frac = Math.max(0, Math.min(1, timer / 25));
        wantedRingFill.style.strokeDashoffset = String(94.25 * (1 - frac));
      }
    }
    if (navigator.getGamepads) {
      const gp = navigator.getGamepads()[0];
      if (gp && typeof keys !== 'undefined') {
        const lx = Math.abs(gp.axes[0] || 0) > 0.2 ? gp.axes[0] : 0;
        const ly = Math.abs(gp.axes[1] || 0) > 0.2 ? gp.axes[1] : 0;
        keys.KeyA = lx < -0.25;
        keys.KeyD = lx > 0.25;
        keys.KeyW = ly < -0.25 || (gp.buttons[7]?.pressed ?? false);
        keys.KeyS = ly > 0.25 || (gp.buttons[6]?.pressed ?? false);
        keys.Space = gp.buttons[0]?.pressed ?? false;
      }
    }
  }, 60);
})();
