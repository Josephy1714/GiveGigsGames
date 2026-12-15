// GraveGain 3dD: Earth Criminal Simulator — Futuristic Washington, D.C.
// Built on the GraveGain3dC Babylon.js 9.37.0 Engine
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import {
  WORLD_BOUNDS, DISTRICTS, LANDMARKS, GARAGES, KIOSKS, MISSIONS, LORE_SHARDS, getDistrictAt,
  WANTED_TUNING, ECONOMY, GIG_BOARD, CANVASS, CAREERS, CAREER_XP_RANKS, CUSTOM_PAINTS,
  BOARD_FINISHES, BOARD_RAILS, BOARD_STICKERS, CAR_VISUAL_PARTS, PERF_MODS
} from './city-data.js';
import { buildFuturisticDC } from './city-builder.js';
import {
  createVehicleManager, MIN_BOOST_HULL, STARTER_FLEET_DEF, findStarterCandidate, FLEET_STARTER, FLEET_MAX,
  vehiclePersistKey, serializeGarageBlob, normalizeFavoriteUids, toggleFavoriteUid, FLEET_FAVORITES_MAX
} from './vehicles.js';
import { createCharacterManager } from './characters.js';
import { createHologramRange } from './hologram-targets.js';
import { createAudioEngine, RADIO_STATIONS } from './audio.js';
import { playMissionCue, speakVoice, VOICE_ROLES } from './voices.js';
import { playPlayerVoiceLine } from './player-voice-lines.js';
import { playNpcVoiceClip } from './npc-voice-clips.js';
import { NPC_LINES } from './npc-lines.js';
import {
  ensureFunnyLines, mergeFunnyNpcInto, pickFunnyArrest, pickFunnyFood, pickFunnyPlayerBark,
  pickFunnyRadio, pickFunnyTaxi, pickFunnyTalkOpener, pickFunnyVehicle, pickFunnyWanted, pickFunnyWorld,
  funnyReady,
} from './funny-lines.js';
import { assignSide, pickVoter, pickVoterFrom, resolveVoter, canvassPrompt, tallyText, encounterText } from './canvass.js';
import { QUEST_GIVERS, GIVER_BY_ID, generateQuest, questId, validateQuest, ACCEPT_LINES, DECLINE_LINES } from './quests.js';
let canvassVoters5k = null; // lazy 5000-line voter bank (preloaded on g10 start)
import { createMinimap } from './minimap.js';
import { createWorldSystems } from './world-systems.js';
import { createAtmosphericSky, configurePostProcessing } from './graphics-upgrade.js';
import { createLightingRig, attachCharacterAO, updateLightingRig, setRigQualityTier, isAoBlobMesh } from './lighting-rig.js';
import {
  TARGET_FRAME_MS, HARDWARE_FRAME_MS, QUALITY_PROFILES, computePixelBudgetScales, createFramePacer, createQualityGovernor
} from './perf-governor.js';
import { forwardFromCamera } from './view-cull.js';
import { buildGunShops, findNearestGunShop, GUN_CATALOG, GUN_SHOPS, shopCopyFor } from './gunshop.js';
import {
  buildGroceryStores, findNearestGrocery, GROCERY_CATALOG, GROCERY_STORES, groceryCopyFor,
} from './grocery.js';
import {
  buildClothingStores, findNearestClothingStore, CLOTHING_STORES, clothingCopyFor,
  OUTFIT_PRICES, DYE_PRICE,
} from './clothing-store.js';
import {
  applyPlayerAppearance, normalizeAppearance, defaultAppearance, facesForGender,
  CLOTHES_COLORS, ACCENT_COLORS, SKIN_TONES, HAIR_COLOR_IDS, HAIR_STYLE_IDS,
} from './appearance.js';
import { SLOTS, slotOptions, attachmentById, equipAttachment, unequipSlot, applyToRow, resetRow, sanitizeLoad, describeBuild, captureBase, adsSpreadMultiplier, adsSensitivityMultiplier } from './gun-attachments.js';
import {
  GUN_ITEMS, gunItemByIdx, createGunState, canFire, consumeShot,
  startReload, updateReload, cancelReload, ammoLabel
} from './guns.js';
import { buildFiringRanges, FIRING_RANGES } from './firing-range.js';
import { buildGenderClinics, findNearestGenderClinic, applyGenderToAvatar, GENDER_OPTIONS } from './gender-clinic.js';
import {
  buildSafehouses, findNearestSafehouse, isSafehouseUnlocked, unlockSafehouse,
  purchaseCyberware, cyberwareMods, maxArmorFor, CYBERWARE_UPGRADES, SAFEHOUSES
} from './safehouse-cyber.js';
import { CAMPAIGN } from './campaign/campaign.js';
import {
  GAME_MODES, STORY_IDS, nextStoryMissionId, travelTargetFor,
  epicTravelBanner, epicBriefingLines, campaignRow, campaignActFor, storyIndex,
} from './game-modes.js';
import { applyRealisticHumanGraphics, tickHumanPresence } from './human-realism.js';
import {
  FOOD_BY_ID, addFood, consumeFood, createEmptyInventory, deserializeInventory,
  describeFoodEffects, inventoryItemCount, listInventoryRows, randomFoodId, serializeInventory, tickBuffs,
} from './inventory.js';
import { decideGift } from './civic-gifts.js';
import {
  applyHijackThrowRagdoll, finishHijackRagdoll, clearRagdoll,
} from './ragdoll.js';
import {
  poseEnterVehicle, poseExitVehicle, poseFirearmReady,
} from './realistic-animation.js';
import {
  ARREST_TUNING, stepArrestMeters, resetArrestMeters,
} from './arrest-struggle.js';
import {
  CIN_PHASE, createHijackCinematic, createEnterCinematic, createExitCinematic,
  stepVehicleCinematic, cinematicProgress, smooth01,
} from './vehicle-cinematic.js';
import {
  SWIM, sampleWaterSurfaceY, swimBuoyantY, integrateSwimVertical, softExitTowardBank,
} from './swimming.js';

const CAMPAIGN_BY_ID = Object.fromEntries((CAMPAIGN?.missions || []).map((row) => [row.id, row]));

const MAX_PLAYER_HP = 100;
const HEALTH_REGEN_DELAY = 5;
const HEALTH_REGEN_PER_SECOND = 12;
const FLATLINE_EVAC_DELAY = 2.5; // FLATLINED ragdoll window before med-drone evac
const PLAYER_FOOT_CLEARANCE = 0.12;
const MAX_STAMINA = 100;
const STAMINA_DRAIN_PER_SECOND = 22;
const STAMINA_REGEN_PER_SECOND = 18;
const GAME_VERSION = '1.0.0-phase1';
const GAME_YEAR = 2847;

const SAVE_KEY = 'gravegain3dd_dc_save_v3';
const SAVE_KEY_V2 = 'gravegain3dd_dc_save_v2';
const SAVE_KEY_V1 = 'gravegain3dd_dc_save_v1';
const FLEET_SAVE_VERSION = 3;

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
  { name: "NAPALM THROWER", damage: 9, cooldown: 0.05, range: 22, speed: 36, pellets: 7, spread: 0.15, color: [1,0.42,0.08], ammo: 300, resupply: 400, recoil: 0.02, shake: 0.2, bloom: 0.9, napalm: true },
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
// Gun-attachment base snapshot: re-equips always recompute from stock.
for (const w of WEAPONS) captureBase(w);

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

// Enterable landmark shells (coords match megadetail/interiors.js interiorShell sites).
const LANDMARK_INTERIOR_SITES = [
  {
    id: 'capitol-rotunda', name: 'Capitol Holo-Rotunda',
    // Sit on the west steps / plaza (cx=632, halfW≈38 → edge ~594), not the mall/capitol seam void.
    outdoor: { x: 598, z: 0, r: 6.5 },
    indoor: { x: 612, z: 0, y: 2.35, floorY: 1.15, r: 20, yaw: -Math.PI / 2 }
  },
  {
    id: 'smithsonian-holo', name: 'Smithsonian Holo-Hall',
    outdoor: { x: 194, z: -94, r: 6.5 },
    indoor: { x: 208, z: -94, y: 2.05, floorY: 1.0, r: 18, yaw: -Math.PI / 2 }
  },
  {
    id: 'sh-georgetown', name: 'Georgetown Canal Cellar',
    outdoor: { x: -648, z: 528, r: 5.5 },
    indoor: { x: -648, z: 542, y: -0.6, floorY: -2.25, r: 12, yaw: Math.PI }
  }
];

const TAXI_SPOTS = [
  { name: 'Lincoln Cyber-Memorial', x: -124, z: 14 },
  { name: 'Neo-Capitol Plaza', x: 124, z: 16 },
  { name: 'White House South Gate', x: -17, z: 42 },
  { name: 'K Street Metro Hub', x: 22, z: 118 },
  { name: 'Georgetown Canal Pier', x: -146, z: 78 },
  { name: 'Tidal Basin Blossoms', x: -46, z: -42 },
  { name: 'LuckyStarShip420 Pad', x: 632, z: -668 },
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
  hypercubePanel: document.getElementById('hypercube-panel'),
  hypercubeGrid: document.getElementById('hypercube-grid'),
  hypercubeBuffs: document.getElementById('hypercube-buffs'),
  hypercubeCount: document.getElementById('hypercube-count'),
  btnHypercube: document.getElementById('btn-hypercube'),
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
  npcDialogue: document.getElementById('npc-dialogue'),
  npcDialogueName: document.getElementById('npc-dialogue-name'),
  npcDialoguePersona: document.getElementById('npc-dialogue-persona'),
  npcDialogueText: document.getElementById('npc-dialogue-text'),
  npcYes: document.getElementById('npc-yes'),
  npcNo: document.getElementById('npc-no'),
  npcLeave: document.getElementById('npc-leave'),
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
  btnWeapon: document.getElementById('btn-weapon'),
  weaponWheel: document.getElementById('weapon-wheel'),
  phoneClock: document.getElementById('phone-clock'),
  phoneContext: document.getElementById('phone-context'),
  phoneFleetList: document.getElementById('phone-fleet-list'),
  phoneServiceList: document.getElementById('phone-service-list'),
  phoneGigList: document.getElementById('phone-gig-list'),
  phonePaintList: document.getElementById('phone-paint-list'),
  phoneRadioList: document.getElementById('phone-radio-list'),
  phoneContactList: document.getElementById('phone-contact-list')
};

// ---- Babylon.js Engine & Scene (Exact GraveGain 3dC Setup) ----
const useAntialias = (window.devicePixelRatio || 1) <= 1.25;
const engine = new BABYLON.Engine(canvas, useAntialias, {
  preserveDrawingBuffer: false,
  stencil: false,
  powerPreference: 'high-performance'
});
const isSoftwareGL = /SwiftShader|llvmpipe|Software/i.test(String(engine.getGlInfo?.()?.renderer || ''));
const activeTargetFrameMs = isSoftwareGL ? TARGET_FRAME_MS : HARDWARE_FRAME_MS;
let renderScales = computePixelBudgetScales(window.devicePixelRatio || 1, window.innerWidth || 1280, window.innerHeight || 720);
let renderScaleIndex = isSoftwareGL ? 3 : 2;
let minimumRenderScaleIndex = 0;
const framePacer = createFramePacer({ targetFrameMs: activeTargetFrameMs });
const qualityGov = createQualityGovernor({ targetFrameMs: activeTargetFrameMs, initialTier: renderScaleIndex });
let activeProfile = qualityGov.getState().profile;
let lastFrameGenMs = 0;
let lastFrameIntervalMs = activeTargetFrameMs;
if (isSoftwareGL) {
  engine.setHardwareScalingLevel(Math.max(2.0, renderScales[renderScaleIndex]));
} else if (renderScales[renderScaleIndex] !== 1) {
  engine.setHardwareScalingLevel(renderScales[renderScaleIndex]);
}

// ---- Slice 7: quality-tier detail state (additive; base renderScales/timing untouched) ----
let slice7Stars = null;
let slice7Citadel = null;
let slice7Shimmers = null;
let slice7Beams = null;
let slice7Pods = null;
let slice7CullTimer = 0;
let slice7QualityHidden = false;

function applyRenderScaleDetail(idx) {
  const profile = QUALITY_PROFILES[idx] || QUALITY_PROFILES[0];
  activeProfile = profile;
  document.body.classList.toggle('reduced-effects', idx >= 2);
  glow.isEnabled = !isSoftwareGL && profile.glowEnabled;
  glow.intensity = profile.glowIntensity;
  if (typeof camera !== 'undefined' && camera) {
    camera.maxZ = profile.cameraMaxZ;
    // Keep fog band inside the far clip so the GPU never shades far-behind fill.
    if (typeof scene !== 'undefined' && scene) {
      scene.fogStart = Math.min(scene.fogStart || 180, profile.cameraMaxZ * 0.22);
      scene.fogEnd = Math.min(profile.cameraMaxZ * 0.92, profile.cameraMaxZ - 20);
    }
  }
  if (typeof shadowGen !== 'undefined' && shadowGen) {
    const sm = shadowGen.getShadowMap?.();
    if (sm && profile.shadowRefreshRate > 0) sm.refreshRate = profile.shadowRefreshRate;
    dirLight.shadowEnabled = !isSoftwareGL && profile.shadowRefreshRate > 0;
  }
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

function setRenderScale(index) {
  renderScaleIndex = index;
  qualityGov.setTier(index);
  const scale = isSoftwareGL ? Math.max(2.0, renderScales[index]) : renderScales[index];
  engine.setHardwareScalingLevel(scale);
  worldSys.setRainDetail(index);
  applyRenderScaleDetail(index);
  resetRenderTiming();
}

function resetRenderTiming() {
  qualityGov.resetWindow();
}

let graphicsLost = false;
const scene = new BABYLON.Scene(engine);
scene.skipPointerMovePicking = true;
scene.skipPointerDownPicking = true;
scene.skipPointerUpPicking = true;
try { scene.getBoundingBoxRenderer().enabled = false; } catch { /* optional */ }
scene.fogMode = BABYLON.Scene.FOGMODE_LINEAR;
configurePostProcessing(scene);

const glow = isSoftwareGL
  ? { intensity: 0.58, isEnabled: false }
  : new BABYLON.GlowLayer('dc-glow', scene, { mainTextureRatio: 0.3, blurKernelSize: 24 });
glow.intensity = 0.58;

const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
hemi.diffuse = new BABYLON.Color3(0.84, 0.91, 1.0);
hemi.groundColor = new BABYLON.Color3(0.14, 0.16, 0.28);
const dirLight = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(-0.4, -1, -0.3), scene);
dirLight.diffuse = new BABYLON.Color3(1.0, 0.94, 0.82);
dirLight.specular = new BABYLON.Color3(0.95, 0.96, 1.0);

const camera = new BABYLON.UniversalCamera('chaseCam', new BABYLON.Vector3(-25, 16, 48), scene);
camera.minZ = 0.2;
camera.maxZ = 1250;
camera.fov = 1.02;

const chasePosition = new BABYLON.Vector3();
let chaseSubject = null;
let chaseDistance = 0;
let camTransition = 0; // Slice 7: V-key 1st/3rd toggle ease (0.25s, ~3 frames), no snap.
const slice7FpPos = new BABYLON.Vector3();
const camDesiredScratch = new BABYLON.Vector3();
const camAnchorScratch = new BABYLON.Vector3();
const camTargetScratch = new BABYLON.Vector3();
const camEyeScratch = new BABYLON.Vector3();
// Projectile integration scratch (per-frame, per-tracer — never retained).
const projPrevScratch = new BABYLON.Vector3();
const projVelScratch = new BABYLON.Vector3();
const camDevScratch = new BABYLON.Vector3();
const vehicleLook = { yaw: 0, pitch: 0, idle: 0 };

function turnVehicleCamera(yaw, pitch) {
  const angle = vehicleLook.yaw + yaw;
  vehicleLook.yaw = Math.atan2(Math.sin(angle), Math.cos(angle));
  vehicleLook.pitch = Math.max(-1.1, Math.min(0.62, vehicleLook.pitch + pitch));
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
// Keep the city layout and interiors on software WebGL while reducing
// decorative geometry and district trim.
function resolveMegaDetail() {
  try {
    const params = new URLSearchParams(location.search || '');
    if (params.has('mega')) {
      const n = Number(params.get('mega'));
      if (Number.isFinite(n)) return Math.max(0, Math.min(3, n | 0));
    }
    if (params.get('lite') === '1' || params.get('lite') === 'true') return 1;
  } catch { /* non-browser */ }
  return isSoftwareGL ? 0 : 3;
}
// Determinate boot reporting: each heavy builder finishes, paints, then the
// next starts — the loading bar only moves on completed work.
const bootStage = async (key, label, pct) => {
  try { window.__ggBootStage?.(key, label, pct); } catch { /* loading UI is best-effort */ }
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => requestAnimationFrame(() => resolve()));
};
await bootStage('city', 'Raising the city grid + landmarks…', 12);
const city = buildFuturisticDC(scene, undefined, { megaDetail: resolveMegaDetail() });
await city.detailReady;
// Do not freezeActiveMeshes — streaming cars/dressing call setEnabled often and a
// frozen list would keep them invisible until an accidental unfreeze (e.g. water).
try { if (scene.isActiveMeshesFrozen) scene.unfreezeActiveMeshes(); } catch { /* optional */ }
await bootStage('traffic', 'Spawning traffic + vehicles…', 55);
const vehicleMgr = createVehicleManager(scene, city);
await bootStage('people', 'Waking civilians + Metro-Sec…', 65);
const charMgr = createCharacterManager(scene, city, camera);
charMgr.bindVehicleManager(vehicleMgr); // NPC micro riders (seed + per-frame sync)
const fpRig = charMgr.firstPersonRig;
// First-person feel state: aim blend, look-velocity sway, sprint/reload poses.
let fpPrevYaw = 0, fpPrevPitch = 0, fpSwayX = 0, fpSwayY = 0;
let fpAimBlend = 0, fpLower = 0, fpDip = 0;
let fpUiShift = 0; // eased lateral shift: implant panels dock right, so the viewmodel slides left to stay visible
await bootStage('services', 'Stocking shops, clinics, ranges…', 76);
const gunShopSys = buildGunShops(scene, city);
const firingRangeSys = buildFiringRanges(scene, city);
const grocerySys = buildGroceryStores(scene, city);
const clothingSys = buildClothingStores(scene, city);
const genderClinicSys = buildGenderClinics(scene, city);
const safehouseSys = buildSafehouses(scene, city, () => state.unlockedSafehouses);
applyRealisticHumanGraphics(scene, charMgr);
await bootStage('sky', 'Lighting the sky, weather, audio…', 86);
const audio = createAudioEngine();
// Voice unlock: browsers gate AudioContext behind a user gesture, and one-shot
// voice lines (briefings, rank-ups) must not die if the first attempt lands
// while the context is still suspended — every input retries the resume.
const unlockAudio = () => { try { audio.ensureCtx(); } catch { /* engine not ready */ } };
window.addEventListener('pointerdown', unlockAudio);
window.addEventListener('keydown', unlockAudio);
const minimap = createMinimap(miniCanvas, fullMapCanvas);
const worldSys = createWorldSystems(scene, city);
worldSys.setRainDetail(renderScaleIndex);
// BUILD-13: Metro-Sec hologram firing range — human targets with holo shader
// look, hit flash, ragdoll-lite fall/dissolve and respawn waves. Rewards and
// banners route through the shared combat helpers so economy stays in main.js.
const holoRange = createHologramRange(scene, city, {
  // The range spawns its first wave while module setup is still running. Defer
  // its banner until `state` and the HUD handlers below have initialized.
  onBanner: (text, color, dur) => setTimeout(() => showBanner(text, color, dur), 0),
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
  // Single shadow map off at the lowest quality tier or on software GL.
  if (isSoftwareGL || renderScaleIndex >= 2) {
    if (dirLight.shadowEnabled !== false) dirLight.shadowEnabled = false;
  } else if (dirLight.shadowEnabled !== true) {
    dirLight.shadowEnabled = true;
  }

  slice7CullTimer -= dt;
  const refresh = slice7CullTimer <= 0;
  if (refresh) slice7CullTimer = 0.25;

  // Shadow casters: player avatar + player vehicle + nearest 8 vehicles (throttled).
  if (refresh && dirLight.shadowEnabled && shadowGen) {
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

  // Distance-cull far shimmers/beams/pods (keep sides/rear within mid range).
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
    if (!head.isEnabled?.()) head.setEnabled(true);
  } else {
    head.intensity = 0;
    if (head.isEnabled?.()) head.setEnabled(false);
  }
  if (pv && pv.spec.canFly && !pv.grounded) {
    belly.position.set(pv.pos.x, pv.pos.y - 0.5, pv.pos.z);
    belly.direction.set(0, -1, 0);
    belly.intensity = 0.6 + nightF * 2.0;
    if (!belly.isEnabled?.()) belly.setEnabled(true);
  } else {
    belly.intensity = 0;
    if (belly.isEnabled?.()) belly.setEnabled(false);
  }

}

// ---- Slice 7: lighting/shadow/quality kit (additive; base hemi/dir/camera values kept) ----
const shadowGen = isSoftwareGL ? null : new BABYLON.ShadowGenerator(1024, dirLight);
if (shadowGen) {
  shadowGen.useBlurExponentialShadowMap = true;
  shadowGen.blurKernel = 16;
  shadowGen.getShadowMap().refreshRate = activeProfile.shadowRefreshRate || 2;
} else {
  dirLight.shadowEnabled = false;
}
// Ground/buildings present at world-build time receive shadows on hardware GPUs.
const slice7Receivers = scene.meshes.slice();
if (!isSoftwareGL) {
  for (const m of slice7Receivers) {
    try { m.receiveShadows = true; } catch (err) { /* non-mesh nodes */ }
  }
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
  s.setEnabled(false);
  slice7Spots.push(s);
}
// BUILD-17 cinematic rig: rim/fill, tuned shadows, ACES verify, human AO.
const lightRig = createLightingRig(scene, { dirLight, shadowGen, camera });
attachCharacterAO(scene, lightRig, charMgr);
applyRenderScaleDetail(renderScaleIndex);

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
    const bayY = job?.vehicle?.spec.canFly && !job.vehicle.grounded
      ? job.vehicle.pos.y
      : city.getSurfaceHeight(x, z, 2.8, 0.55) + 0.2;
    taxiBay.position.set(x, bayY, z);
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
    src.setEnabled(false);
    src.doNotSyncBoundingInfo = true;
    src.freezeWorldMatrix();
    projSrcCache.set(k, src);
  }
  return projSrcCache.get(k);
}
const projectiles = [];

// ---- Persistent Player State ----
// The starting point is on the raised Washington Spire plaza.
const mallSpawnX = -12;
const mallSpawnZ = 22;
const mallSpawnY = city.getSurfaceHeight(mallSpawnX, mallSpawnZ, 2.8, 0.55) + PLAYER_FOOT_CLEARANCE;
const mallSpawnPosition = new BABYLON.Vector3(mallSpawnX, mallSpawnY, mallSpawnZ);

const state = {
  started: false,
  mapOpen: false,
  firstPerson: false,
  aiming: false,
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
  ownedAttachments: [],
  gunMods: {},
  cyberwareOwned: [],
  unlockedSafehouses: [],
  rangeBest: 0,
  fireCd: 0,
  bloodDecalCount: 0,
  activeRagdolls: 0,
  dialogueOpen: false,
  activeNpcName: '',
  // Hypercube Eye Inventory — survives flatline + arrest; beams a HUD into the envoy eye.
  hypercube: createEmptyInventory(),
  hypercubeOpen: false,
  foodDrops: [], // world pickups { foodId, x, y, z, mesh, ttl }
  cashDrops: [], // world pickups { amount, x, y, z, mesh, ttl }
  activeBuffs: null, // last tickBuffs() snapshot (movement/combat read this)
  playerPos: mallSpawnPosition.clone(),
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
  arrestOfficer: null,
  arrestTime: 0,
  arrestEscape: 0, // struggle meter 0..100 — mash to break free
  arrestKeysPrev: 0, // movement-key bitmask last frame (mash = changing keys)
  arrestFirePrev: false, // punch edge for fight-back escape
  cuffTimer: 0, // >0 while the cuffed-kneel plays before booking
  flatlineTimer: 0, // >0 while FLATLINED (hp held at 0 until med-drone evac)
  recentShotTimes: [],
  noiseEvent: { x: 0, z: 0, radius: 0, level: 0, t: -999 },
  lastKnownPos: null,
  ownedVehicles: [], // v2 legacy: numeric vehicle ids (kept for rollback; ownership now checks ownedFleet first)
  ownedFleet: [], // v3 rich fleet: [{ uid, typeId, paintId, paintHex, hpPct }]
  starterVehicleUid: null, // fleet uid of the chosen starter (null = not chosen yet)
  legacyOwnedIds: [], // transient: v2 numeric ids not yet reconciled to fleet (never persisted)
  vehicleCustom: {}, // fingerprint -> { perf:{slot:modId}, visual:{slot:partId}, neonColor:[r,g,b]|null, paint:[r,g,b]|null }
  boardFinishes: {}, // specId -> { finishId, railId, stickerId } (one board per spec in starter fleet)
  starterVehicleId: null, // active starter = owned vehicle id (vehicleFingerprint); null = none yet
  starterCarId: null, // first vehicle id ever entered (spawn order is deterministic so it survives reloads)
  spawnWithStarter: true, // title-screen option: spawn next to starter on Start/respawn
  showcaseOpen: false,
  phoneOpen: false, // smartphone overlay (live world, audio stays up like the radio)
  phoneTab: 'fleet', // persisted last phone tab
  phonePrevFP: false, // first-person value to restore on phone close
  hypercubePrevFP: false, // first-person value to restore on inventory close
  phoneTap: 0, // FP hand tap impulse (decays)
  phoneSwipe: 0, // FP hand swipe impulse, signed (decays)
  phoneGlitch: 0, // retinal-projector tear amount (decays)
  phoneLastGesture: -99, // throttle for mouse-move gestures (state.time)
  photoOpen: false, // photo mode stills toolkit (live world, canvas input released)
  photoFovDeg: 58, // photo-mode field of view in degrees (drives camera while open)
  photoExposure: 1, // photo-mode brightness multiplier (baked into snapshots)
  photoRoll: 0, // photo-mode horizon roll in degrees (drives camera while open)
  photoTime: null, // photo-mode pinned time-of-day 0..1 (null = live cycle)
  photoGrid: false, // photo-mode rule-of-thirds overlay
  outfitId: 'street',
  appearance: defaultAppearance('male'),
  creationOpen: true,
  gameMode: 'openworld', // 'campaign' | 'openworld' | 'battleroyale'
  campaignPhase: 'idle', // idle | mission | travel | briefing | complete
  campaignTravel: null, // { missionId, x, z, radius, title, ... }
  campaignBriefingOpen: false,
  playerStats: { kills: 0, hijacks: 0, faresCompleted: 0, cloaksUsed: 0, distanceDriven: 0, timeWanted: 0, diplomaticReleases: 0 },
  careerXP: {}, // gigId -> xp; drives CAREERS ranks + rank pay in city-data.js
  gigOffers: [],
  activeGigTimers: {},
  questCycles: {}, // giverId -> next quest cycle index (dynamic sidequests; persisted)
  repairCostsPaid: 0,
  smokeTimer: 0,
  // Slice 5: hijack/hotwire session state, exit engine binding, gig flow, race countdown.
  hotwire: null, // { vid, t, dur } — 1.2s progress, cancelled by damage
  vehicleCinematic: null, // timed enter / exit / hijack state machine (see vehicle-cinematic.js)
  lastExitVehicle: null, // vehicle id whose engine stays bound after exit
  lastExitTimer: 0, // 8s re-enter window
  currentCarId: null, // last owned ride you drove (T on foot summons this)
  missionTimeLeft: null, // per-mission timeLimit countdown (m6)
  missionStepKills: 0, // kills toward active `clear` mission step
  canvassVotes: { orange: 0, green: 0 }, // persistent precinct tally (survives fail/abandon, persisted)
  canvassSide: null, // assigned g10 side: 'orange' | 'green' | null (set in startMission via assignSide)
  gigCanvassConvinced: 0, // convinced count toward the CURRENT canvass step only
  gigCanvassStepStart: 0, // missionStep value gigCanvassConvinced was counted from (stale-guard)
  missionPhotoReady: false, // paparazzi `photo` step captured this objective
  missionChannel: 0, // seconds held in-zone for `channel` steps (extinguish/stabilize/cover)
  fleetFavoriteUids: [], // starred fleet uids (phone FLEET ★)
  raceCountdown: null, // 3-2-1 GO seconds remaining for m3 race_start
  raceGateLock: null, // { x, z, radius } gate the countdown is pinned to
  raceCountdownTick: -1,
  taxiRating: 5.0,
  promptCooldown: 0,
  // Active landmark interior visit (outdoor pose saved for exit).
  interiorSession: null,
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
    if (typeof raw.cash === 'number') state.cash = Number.isFinite(raw.cash) ? Math.max(0, raw.cash) : state.cash;
    if (raw.hypercube) state.hypercube = deserializeInventory(raw.hypercube);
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
      const heatStates = ['clean', 'witnessed', 'pursuit', 'search', 'evaded'];
      if (typeof raw.heatState === 'string' && heatStates.includes(raw.heatState) && state.wanted > 0) {
        state.heatState = raw.heatState;
      } else {
        state.heatState = state.wanted > 0 ? 'search' : 'clean';
      }
      if (Number.isFinite(raw.searchTimer) && raw.searchTimer >= 0) state.searchTimer = raw.searchTimer;
      else state.searchTimer = state.wanted > 0 ? WANTED_TUNING.searchTime[Math.min(4, state.wanted)] : 0;
      if (Number.isFinite(raw.evadeTimer) && raw.evadeTimer >= 0) state.evadeTimer = raw.evadeTimer;
      state.wantedCooldown = state.searchTimer;
    }
    if (Array.isArray(raw.ownedVehicles)) state.ownedVehicles = raw.ownedVehicles.filter((n) => Number.isInteger(n));
    // v3 rich fleet: validate entry-by-entry; a corrupt row drops, never wipes the fleet.
    if (Array.isArray(raw.ownedFleet)) {
      state.ownedFleet = raw.ownedFleet.map(sanitizeFleetEntry).filter(Boolean);
    } else {
      state.ownedFleet = [];
    }
    if (typeof raw.starterVehicleUid === 'string' && raw.starterVehicleUid) {
      state.starterVehicleUid = raw.starterVehicleUid;
    }
    if (Number.isInteger(raw.starterVehicleId) && raw.starterVehicleId >= 0) state.starterVehicleId = raw.starterVehicleId;
    if (Number.isInteger(raw.starterCarId) && raw.starterCarId >= 0) state.starterCarId = raw.starterCarId;
    if (typeof raw.spawnWithStarter === 'boolean') state.spawnWithStarter = raw.spawnWithStarter;
    if (raw.vehicleCustom && typeof raw.vehicleCustom === 'object') {
      const clean = {};
      for (const [k, val] of Object.entries(raw.vehicleCustom)) {
        if (/^\d+$/.test(k) && val && typeof val === 'object') clean[k] = val;
      }
      state.vehicleCustom = clean;
    }
    if (raw.boardFinishes && typeof raw.boardFinishes === 'object') state.boardFinishes = raw.boardFinishes;
    if (typeof raw.phoneTab === 'string' && ['fleet', 'map', 'gigs', 'garage', 'radio', 'contacts'].includes(raw.phoneTab)) state.phoneTab = raw.phoneTab;
    if (typeof raw.outfitId === 'string') state.outfitId = raw.outfitId;
    if (raw.appearance && typeof raw.appearance === 'object') {
      state.appearance = normalizeAppearance({ ...raw.appearance, genderId: raw.genderId || raw.appearance.genderId || state.genderId, outfitId: raw.outfitId || raw.appearance.outfitId || state.outfitId }, state.genderId);
      state.outfitId = state.appearance.outfitId;
      state.genderId = state.appearance.genderId;
    } else {
      state.appearance = normalizeAppearance({
        genderId: state.genderId,
        outfitId: state.outfitId,
        skinTone: raw.skinTone,
        hairStyle: raw.hairStyle,
        hairColor: raw.hairColor,
        faceId: raw.faceId,
        iris: raw.iris,
        clothesColor: raw.clothesColor,
        accentColor: raw.accentColor,
      }, state.genderId);
    }
    if (raw.gameMode === 'campaign' || raw.gameMode === 'openworld') state.gameMode = raw.gameMode;
    if (typeof raw.campaignPhase === 'string') state.campaignPhase = raw.campaignPhase;
    if (typeof raw.campaignTravelId === 'string' && STORY_IDS.includes(raw.campaignTravelId)) {
      state.campaignTravel = travelTargetFor(raw.campaignTravelId, MISSIONS);
    }
    // v2 -> v3 reconciliation: numeric ids resolve against live spawns (vehicleMgr
    // exists here: created before loadSave is called). Unknown ids stay valid via
    // the legacy includes() path. Starter fleet is granted idempotently.
    try {
      const byIndex = (typeof vehicleMgr !== 'undefined' && vehicleMgr.vehicles) || [];
      for (const nid of state.ownedVehicles) {
        const live = byIndex[nid];
        if (live && live.spec && ensureVehicleUid(live) && !fleetEntryForUid(live.uid)) {
          state.ownedFleet.push({ uid: live.uid, typeId: live.spec.id, paintId: 'stock', paintHex: null, hpPct: 1 });
        } else if (!live || !live.spec) {
          if (!state.legacyOwnedIds.includes(nid)) state.legacyOwnedIds.push(nid);
        }
      }
      // Starter fleet grant (new games + idempotent backfill for pre-fleet saves).
      if (typeof vehicleMgr !== 'undefined' && Array.isArray(vehicleMgr.starterVehicleIds)) {
        let starterAdded = false;
        for (const id of vehicleMgr.starterVehicleIds) {
          if (!state.ownedVehicles.includes(id)) { state.ownedVehicles.push(id); starterAdded = true; }
          const live = byIndex[id];
          if (live && live.spec && ensureVehicleUid(live) && !fleetEntryForUid(live.uid)) {
            state.ownedFleet.push({ uid: live.uid, typeId: live.spec.id, paintId: 'stock', paintHex: null, hpPct: 1 });
            starterAdded = true;
          }
        }
        if (starterAdded) queueSaveAfterLoad = true; // persist the grant below
      }
      // Re-apply saved customs onto live vehicles (paint + hull + mods) after reconcile.
      for (const entry of state.ownedFleet) {
        const live = byIndex.find((c) => c && ensureVehicleUid(c) === entry.uid);
        if (live) applyFleetCustomToVehicle(entry, live);
      }
      for (const v of byIndex) {
        const uidKey = typeof vehiclePersistKey === 'function' ? vehiclePersistKey(v) : null;
        const saved = (uidKey && state.vehicleCustom[uidKey])
          || state.vehicleCustom[String(v.id)]
          || state.vehicleCustom[vehicleFingerprint(v)];
        if (saved) {
          if (typeof vehicleMgr.applyGarageBlob === 'function') {
            try { vehicleMgr.applyGarageBlob(v, saved); } catch { /* cosmetic only */ }
          } else {
            v.mods = { perf: { ...(saved.perf || {}) }, visual: { ...(saved.visual || {}) } };
            v.neonColor = saved.neonColor || null;
            if (Array.isArray(saved.paint) && v.bodyMat) v.bodyMat.diffuseColor.set(saved.paint[0], saved.paint[1], saved.paint[2]);
            try { vehicleMgr.applyCustomizationVisuals(v); } catch { /* cosmetic only */ }
            try {
              const eff = vehicleMgr.effectiveVehicleStats(v);
              const ratio = v.maxHp > 0 ? v.hp / v.maxHp : 1;
              v.maxHp = eff.maxHp;
              v.hp = Math.max(v.hp, Math.round(v.maxHp * ratio));
            } catch { /* cosmetic only */ }
          }
        }
        const savedFinish = state.boardFinishes[v.spec?.id];
        if (savedFinish && v.spec?.isMicro && vehicleMgr.applyBoardFinish) {
          try {
            vehicleMgr.applyBoardFinish(v, {
              finish: (BOARD_FINISHES || []).find((x) => x.id === savedFinish.finishId) || null,
              rail: (BOARD_RAILS || []).find((x) => x.id === savedFinish.railId) || null,
              sticker: (BOARD_STICKERS || []).find((x) => x.id === savedFinish.stickerId) || null
            });
          } catch { /* cosmetic only */ }
        }
      }
    } catch { /* pre-spawn or headless: legacy row still authorizes entry */ }
    if (typeof raw.genderId === 'string' && GENDER_OPTIONS.some((g) => g.id === raw.genderId)) state.genderId = raw.genderId;
    if (Array.isArray(raw.ownedGuns)) state.ownedGuns = raw.ownedGuns.filter((g) => typeof g === 'string');
    {
      const clean = sanitizeLoad(raw.ownedAttachments, raw.gunMods);
      state.ownedAttachments = clean.owned;
      state.gunMods = clean.equipped;
    }
    if (Number.isFinite(raw.rangeBest) && raw.rangeBest >= 0) state.rangeBest = raw.rangeBest;
    if (Array.isArray(raw.cyberwareOwned)) {
      state.cyberwareOwned = raw.cyberwareOwned.filter((id) => CYBERWARE_UPGRADES.some((u) => u.id === id));
    }
    if (Array.isArray(raw.unlockedSafehouses)) {
      state.unlockedSafehouses = raw.unlockedSafehouses.filter((id) => SAFEHOUSES.some((s) => s.id === id));
    }
    if (Array.isArray(raw.fleetFavoriteUids)) {
      state.fleetFavoriteUids = normalizeFavoriteUids(raw.fleetFavoriteUids);
    }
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
    if (raw.questCycles && typeof raw.questCycles === 'object') {
      const clean = {};
      for (const g of QUEST_GIVERS) {
        const v = Math.floor(Number(raw.questCycles[g.id]));
        if (Number.isFinite(v) && v >= 0 && v <= 50) clean[g.id] = v;
      }
      state.questCycles = clean;
    }
    if (raw.canvassVotes && typeof raw.canvassVotes === 'object') {
      const o = Math.max(0, Math.floor(Number(raw.canvassVotes.orange) || 0));
      const g = Math.max(0, Math.floor(Number(raw.canvassVotes.green) || 0));
      state.canvassVotes = { orange: o, green: g };
    }
    if (raw.canvassSide === 'orange' || raw.canvassSide === 'green') state.canvassSide = raw.canvassSide;
    else state.canvassSide = state.activeMissionIdx >= 0 && MISSIONS[state.activeMissionIdx]?.id === 'g10' ? assignSide(state.canvassVotes) : null;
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

// saveProgress() only queues: the frame loop flushes at most one write per
// SAVE_DEBOUNCE_SEC so event bursts (multi-kill payouts, pickups) never hitch
// the frame on synchronous localStorage writes. flushSave() forces the write
// (pause, tab-hide, page-hide paths call it so nothing is lost).
let pendingSavePayload = null;
let saveTimer = 0;
let saveQueued = false;
const SAVE_DEBOUNCE_SEC = 2.0;
function saveProgress() {
  syncOwnedFleet();
  pendingSavePayload = buildSavePayload();
  saveQueued = true;
  saveTimer = SAVE_DEBOUNCE_SEC;
}
function flushSave() {
  if (!saveQueued) return;
  saveQueued = false;
  saveTimer = 0;
  if (pendingSavePayload) persistSave(pendingSavePayload);
  pendingSavePayload = null;
}
function buildSavePayload() {
  syncOwnedFleet();
  return {
    v: FLEET_SAVE_VERSION,
    fleetVersion: 1,
    cash: state.cash,
    hypercube: serializeInventory(state.hypercube),
    heat: state.heat,
    heatState: state.heatState,
    searchTimer: state.searchTimer,
    evadeTimer: state.evadeTimer,
    wanted: state.wanted,
    ownedVehicles: state.ownedVehicles,
    ownedFleet: state.ownedFleet.filter(Boolean).map(sanitizeFleetEntry).filter(Boolean),
    starterVehicleUid: state.starterVehicleUid,
    starterVehicleId: state.starterVehicleId,
    starterCarId: state.starterCarId,
    spawnWithStarter: state.spawnWithStarter,
    vehicleCustom: state.vehicleCustom,
    boardFinishes: state.boardFinishes,
    phoneTab: state.phoneTab,
    outfitId: state.outfitId,
    appearance: normalizeAppearance({ ...state.appearance, genderId: state.genderId, outfitId: state.outfitId }, state.genderId),
    gameMode: state.gameMode === 'campaign' ? 'campaign' : 'openworld',
    campaignPhase: state.campaignPhase || 'idle',
    campaignTravelId: state.campaignTravel?.missionId || null,
    playerStats: state.playerStats,
    careerXP: state.careerXP,
    gigOffers: state.gigOffers,
    gigCooldowns: state.activeGigTimers,
    questCycles: { ...state.questCycles },
    repairCostsPaid: state.repairCostsPaid,
    completedMissions: state.completedMissions,
    collectedShards: state.collectedShards,
    activeMissionIdx: state.activeMissionIdx,
    missionStep: state.missionStep,
    raceElapsed: state.raceElapsed,
    raceBest: state.raceBest,
    canvassVotes: { orange: Math.max(0, Math.floor(Number(state.canvassVotes?.orange) || 0)), green: Math.max(0, Math.floor(Number(state.canvassVotes?.green) || 0)) },
    canvassSide: state.canvassSide === 'orange' || state.canvassSide === 'green' ? state.canvassSide : null,
    missionWanted: MISSIONS[state.activeMissionIdx]?.steps[state.missionStep]?.type === 'lose_wanted' ? state.wanted : 0,
    tutorialDone: state.tutorialDone,
    tutorialStep: state.tutorialStep,
    settings: { ...state.settings },
    genderId: state.genderId,
    ownedGuns: state.ownedGuns,
    ownedAttachments: state.ownedAttachments,
    gunMods: state.gunMods,
    cyberwareOwned: state.cyberwareOwned,
    unlockedSafehouses: state.unlockedSafehouses,
    fleetFavoriteUids: state.fleetFavoriteUids,
    rangeBest: state.rangeBest
  };
}
let queueSaveAfterLoad = false;
ensureDynamicQuestMissions(); // cycle-0 contracts exist before save validation
loadSave();
ensureDynamicQuestMissions(); // replay completed cycles so indices stay stable
if (queueSaveAfterLoad) { queueSaveAfterLoad = false; saveProgress(); }
// Re-fit saved attachments onto the live WEAPONS rows.
function reapplyGunMods() {
  for (const w of WEAPONS) {
    if (!w.id || w.id === 'fist') continue;
    const slots = state.gunMods[w.id];
    if (slots && Object.keys(slots).length) applyToRow(w, w.id, slots);
    else resetRow(w);
  }
}
reapplyGunMods();
state.appearance = normalizeAppearance({
  ...state.appearance,
  genderId: state.genderId,
  outfitId: state.outfitId || state.appearance?.outfitId || 'street',
}, state.genderId);
state.appearance = applyPlayerAppearance(charMgr, state.appearance);
state.genderId = state.appearance.genderId;
state.outfitId = state.appearance.outfitId;
if (typeof charMgr.setOwnedCyberware === 'function') charMgr.setOwnedCyberware(state.cyberwareOwned);
if (typeof charMgr.setFirstPersonVisible === 'function') charMgr.setFirstPersonVisible(state.firstPerson);
// FP eye-projector: camera-parented so it stays visible while the avatar hides in FP.
const eyePhone = (typeof charMgr.buildEyePhone === 'function') ? charMgr.buildEyePhone(camera) : null;
try { charMgr.attachFpRig?.(camera); } catch { /* rig not ready */ }
let eyePhoneT = 0;
applySettingsToEngine();
// Slice 4: persist on mission step / cash / shard / busted / wasted changes too, not only raceElapsed.
window.addEventListener('pagehide', () => { saveProgress(); });

// ---- Gamefeel State & Helpers ----
const feel = {
  trauma: 0,
  recoilPitch: 0,
  recoilYaw: 0, // Bodycam-style lateral kick (visual, decays fast)
  rollKick: 0, // horizon tilt impulse per shot
  spray: 0, // sustained-fire climb 0..1 (rapid follow-ups stack)
  lastShotT: -99,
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
  wasBoosting: false,
  // Swimming (Agent 2): water enter/exit blend + surge/dive
  swimWasInWater: false,
  swimEnterT: 0,
  swimExitT: 0,
  swimSurgeCd: 0,
  swimSurgeBlend: 0,
  swimDiveBlend: 0,
    swimExitBank: null,
  swimExitPullT: 0,
  swimLastBank: null,
};

function addTrauma(amount) {
  feel.trauma = Math.min(1, feel.trauma + amount);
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
  if (!amount || !Number.isFinite(amount) || !Number.isFinite(state.cash)) {
    if (!Number.isFinite(state.cash)) state.cash = 0;
    return;
  }
  state.cash = Math.max(0, state.cash + amount);
  if (ui.cashDelta) {
    ui.cashDelta.textContent = amount > 0 ? `+₡${amount.toLocaleString()}` : `-₡${Math.abs(amount).toLocaleString()}`;
    ui.cashDelta.style.color = amount > 0 ? '#22c55e' : '#f87171';
    ui.cashDelta.classList.remove('pop');
    void ui.cashDelta.offsetWidth;
    ui.cashDelta.classList.add('pop');
  }
}

function effectiveMaxHp() {
  const bonus = state.activeBuffs?.maxHp || 0;
  return MAX_PLAYER_HP + bonus;
}

function getFoodBuffs() {
  return state.activeBuffs || tickBuffs(state.hypercube, state.time);
}

const foodDropMaterials = new Map();

function foodDropMaterial(food) {
  let material = foodDropMaterials.get(food.id);
  if (material) return material;
  const texture = new BABYLON.DynamicTexture(`food-emoji-${food.id}`, 128, scene, false);
  const ctx = texture.getContext();
  ctx.font = '92px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(food.emoji, 64, 66);
  texture.hasAlpha = true;
  texture.update();

  material = new BABYLON.StandardMaterial(`food-drop-mat-${food.id}`, scene);
  material.diffuseTexture = texture;
  material.emissiveTexture = texture;
  material.useAlphaFromDiffuseTexture = true;
  material.disableLighting = true;
  material.specularColor.set(0, 0, 0);
  material.backFaceCulling = false;
  foodDropMaterials.set(food.id, material);
  return material;
}

/** Civilians drop whatever snack they were carrying into the street. */
function dropCivilianFood(civ, atX, atY, atZ) {
  const foodId = civ?.carriedFood || randomFoodId(Math.random());
  if (civ) civ.carriedFood = null;
  const food = FOOD_BY_ID[foodId];
  if (!food) return;
  const awayX = atX - state.playerPos.x;
  const awayZ = atZ - state.playerPos.z;
  const awayLen = Math.hypot(awayX, awayZ) || 1;
  const x = atX + (awayX / awayLen) * (0.55 + Math.random() * 0.5) + (Math.random() - 0.5) * 0.45;
  const z = atZ + (awayZ / awayLen) * (0.55 + Math.random() * 0.5) + (Math.random() - 0.5) * 0.45;
  const y = city.getSurfaceHeight(x, z, atY ?? 0.12, 0.2) + 0.6;
  const mesh = BABYLON.MeshBuilder.CreatePlane(`food-drop-${foodId}`, { size: 0.9 }, scene);
  mesh.position.set(x, y, z);
  mesh.isPickable = false;
  mesh.billboardMode = 7;
  mesh.material = foodDropMaterial(food);
  state.foodDrops.push({ foodId, x, y, z, ttl: 90, mesh, pickupAt: state.time + 0.45 });
  showBanner(`${food.emoji} DROPPED · ${food.name}`, '#fbbf24', 1.6);
}

let cashDropMat = null;
function cashDropMaterial() {
  if (cashDropMat) return cashDropMat;
  const texture = new BABYLON.DynamicTexture('cash-drop-tex', 128, scene, false);
  const ctx = texture.getContext();
  ctx.clearRect(0, 0, 128, 128);
  ctx.font = '92px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('💵', 64, 66);
  texture.hasAlpha = true;
  texture.update();

  cashDropMat = new BABYLON.StandardMaterial('cash-drop-mat', scene);
  cashDropMat.diffuseTexture = texture;
  cashDropMat.emissiveTexture = texture;
  cashDropMat.useAlphaFromDiffuseTexture = true;
  cashDropMat.disableLighting = true;
  cashDropMat.specularColor.set(0, 0, 0);
  cashDropMat.backFaceCulling = false;
  return cashDropMat;
}

/** Street loot: 💵 billboard the player walks over to collect. */
function dropCivilianCash(atX, atY, atZ, amount) {
  const pay = Math.max(1, Math.round(amount || economyPayout(ECONOMY.killPayout, 40)));
  // Bias away from the player so the billboard isn't under the camera/feet.
  const awayX = atX - state.playerPos.x;
  const awayZ = atZ - state.playerPos.z;
  const awayLen = Math.hypot(awayX, awayZ) || 1;
  const x = atX + (awayX / awayLen) * (0.7 + Math.random() * 0.6) + (Math.random() - 0.5) * 0.5;
  const z = atZ + (awayZ / awayLen) * (0.7 + Math.random() * 0.6) + (Math.random() - 0.5) * 0.5;
  const y = city.getSurfaceHeight(x, z, atY ?? 0.12, 0.2) + 0.55;
  const mesh = BABYLON.MeshBuilder.CreatePlane(`cash-drop-${state.cashDrops.length}`, { size: 0.85 }, scene);
  mesh.position.set(x, y, z);
  mesh.isPickable = false;
  mesh.billboardMode = 7;
  mesh.material = cashDropMaterial();
  // Brief pickup grace so point-blank kills still show the 💵 before magnetizing.
  state.cashDrops.push({ amount: pay, x, y, z, ttl: 75, mesh, pickupAt: state.time + 0.45 });
}

function updateFoodDrops(dt) {
  if (!state.started || state.mapOpen || state.paused || state.helpOpen || !state.foodDrops.length) return;
  const radius = 2.4 + (getFoodBuffs().pickupMagnet || 0) * 0.35;
  let pickedUp = null;
  for (let i = state.foodDrops.length - 1; i >= 0; i--) {
    const drop = state.foodDrops[i];
    drop.ttl -= dt;
    drop.mesh.position.y = drop.y + Math.sin(state.time * 3 + i) * 0.08;
    if (drop.ttl > 0) {
      const ready = !(drop.pickupAt > state.time);
      const near = ready && state.flatlineTimer <= 0 && Math.abs(drop.y - state.playerPos.y) < 1.7 &&
        (drop.x - state.playerPos.x) ** 2 + (drop.z - state.playerPos.z) ** 2 < radius ** 2;
      if (!near || !addFood(state.hypercube, drop.foodId, 1)) continue;
      pickedUp = FOOD_BY_ID[drop.foodId];
    }
    drop.mesh.dispose();
    state.foodDrops.splice(i, 1);
  }
  if (pickedUp) {
    showBanner(`${pickedUp.emoji} STORED IN HYPERCUBE · ${pickedUp.name}`, '#67e8f9', 2.2);
    refreshHypercubePanel();
    saveProgress();
  }
}

function updateCashDrops(dt) {
  if (!state.started || state.mapOpen || state.paused || state.helpOpen || !state.cashDrops.length) return;
  const radius = 2.6 + (getFoodBuffs().pickupMagnet || 0) * 0.35;
  let collected = 0;
  for (let i = state.cashDrops.length - 1; i >= 0; i--) {
    const drop = state.cashDrops[i];
    drop.ttl -= dt;
    drop.mesh.position.y = drop.y + Math.sin(state.time * 4 + i) * 0.1;
    drop.mesh.rotation.z = Math.sin(state.time * 2.2 + i) * 0.15;
    if (drop.ttl > 0) {
      const ready = !(drop.pickupAt > state.time);
      const near = ready && state.flatlineTimer <= 0 && Math.abs(drop.y - state.playerPos.y) < 1.8 &&
        (drop.x - state.playerPos.x) ** 2 + (drop.z - state.playerPos.z) ** 2 < radius ** 2;
      if (!near) continue;
      collected += drop.amount;
    }
    drop.mesh.dispose();
    state.cashDrops.splice(i, 1);
  }
  if (collected > 0) {
    addCash(collected);
    audio.playCash();
    showBanner(`💵 ₡${collected.toLocaleString()} PICKED UP`, '#4ade80', 1.8);
    saveProgress();
  }
}

function applyFoodInstant(key, value) {
  if (key === 'heal') {
    state.hp = Math.min(effectiveMaxHp(), state.hp + value);
  } else if (key === 'stamina') {
    state.stamina = Math.min(MAX_STAMINA, state.stamina + value);
  } else if (key === 'armor') {
    const cap = typeof maxArmorFor === 'function' ? maxArmorFor(state.cyberwareOwned) : 100;
    state.armor = Math.min(cap, state.armor + value);
  } else if (key === 'heatCool') {
    state.heat = Math.max(0, state.heat - value);
    if (state.heat <= 0) {
      state.wanted = 0;
      state.heatState = 'clean';
      state.searchTimer = 0;
      state.wantedCooldown = 0;
    } else {
      state.wanted = deriveWantedTier();
    }
  }
}

function eatHypercubeFood(foodId) {
  const res = consumeFood(state.hypercube, foodId, state.time, applyFoodInstant);
  if (!res.ok) {
    showBanner(res.message || 'CANNOT CONSUME', '#f97316', 1.8);
    return false;
  }
  state.activeBuffs = tickBuffs(state.hypercube, state.time);
  // Clamp HP if maxHp buff just applied / previous bonus faded later.
  state.hp = Math.min(effectiveMaxHp(), state.hp);
  const fx = describeFoodEffects(res.food);
  const quip = funnyReady() ? pickFunnyFood() : '';
  showBanner(`${res.message}${fx ? ` · ${fx}` : ''}`, '#fbbf24', 3.2);
  if (quip) pushToast(quip, '#fbbf24');
  refreshHypercubePanel();
  saveProgress();
  return true;
}

function refreshHypercubePanel() {
  if (ui.hypercubeCount) ui.hypercubeCount.textContent = String(inventoryItemCount(state.hypercube));
  if (!ui.hypercubeGrid) return;
  const rows = listInventoryRows(state.hypercube);
  ui.hypercubeGrid.innerHTML = '';
  if (!rows.length) {
    ui.hypercubeGrid.innerHTML = '<p class="hypercube-empty">Hypercube empty — civilians drop snacks when they fall.</p>';
  } else {
    for (const row of rows) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hypercube-slot';
      btn.title = `${row.food.name}\n${row.food.flavor}\n${describeFoodEffects(row.food)}`;
      btn.innerHTML = `<span class="hc-emoji">${row.food.emoji}</span><span class="hc-qty">×${row.qty}</span><span class="hc-name">${row.food.name}</span>`;
      btn.addEventListener('click', () => eatHypercubeFood(row.food.id));
      ui.hypercubeGrid.appendChild(btn);
    }
  }
  if (ui.hypercubeBuffs) {
    const buffs = state.hypercube.buffs || [];
    if (!buffs.length) ui.hypercubeBuffs.textContent = 'No active food buffs.';
    else {
      ui.hypercubeBuffs.textContent = buffs
        .map((b) => {
          const left = Math.max(0, b.until - state.time).toFixed(0);
          const food = FOOD_BY_ID[b.source];
          return `${food?.emoji || '•'} ${b.key} (${left}s)`;
        })
        .join(' · ');
    }
  }
}

function toggleHypercube(force) {
  const next = typeof force === 'boolean' ? force : !state.hypercubeOpen;
  state.hypercubeOpen = next;
  if (ui.hypercubePanel) ui.hypercubePanel.classList.toggle('hidden', !next);
  if (next) {
    closeNpcDialogue();
    window.GraveGainGame?.togglePhotoMode?.(false); // one fullscreen flow at a time
    // Retinal inventory: eyes-up first-person like the phone.
    state.hypercubePrevFP = state.firstPerson;
    state.firstPerson = true;
    camTransition = 0.25;
    try { charMgr.playerAvatar.root.setEnabled(false); } catch { /* avatar not ready */ }
    // Free the mouse so inventory slots are clickable (no auto-relock on close).
    if (document.pointerLockElement === canvas) { try { document.exitPointerLock(); } catch { /* ignore */ } }
    releaseGameplayInputs();
    refreshHypercubePanel();
    nudgePhoneHand({ swipe: 1 });
    showBanner('HYPERCUBE EYE · inventory beamed into retina', '#67e8f9', 2.0);
  } else {
    state.firstPerson = !!state.hypercubePrevFP;
    camTransition = 0.25;
    try {
      const isMicroRide = !!state.playerVehicle?.spec?.isMicro;
      if (!state.playerVehicle || isMicroRide) charMgr.playerAvatar.root.setEnabled(!state.firstPerson);
      charMgr.setFirstPersonVisible?.(state.firstPerson);
    } catch { /* avatar not ready */ }
  }
}

function selectWeapon(idx, silent = false) {
  if (!Number.isInteger(idx)) return;
  idx = ((idx % WEAPONS.length) + WEAPONS.length) % WEAPONS.length;
  if (idx === state.weaponIdx && !silent) return;
  cancelReload(WEAPONS[state.weaponIdx]); // switching cancels a reload in progress
  state.weaponIdx = idx;
  const w = WEAPONS[state.weaponIdx];
  if (ui.weaponName) ui.weaponName.textContent = w.name;
  if (ui.weaponAmmo) ui.weaponAmmo.textContent = ammoLabel(w);
  charMgr.setPlayerWeaponVisual(state.weaponIdx, w.color, state.gunMods[w.id] || {}, w.id);
  // Draw animation: freshly equipped FP gun rises into frame.
  if (typeof fpRig !== 'undefined' && fpRig) fpRig.draw = 1;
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
    const funny = funnyReady() ? pickFunnyWanted(tier) : '';
    showBanner(
      funny || `METRO-SEC ALERT · ${WANTED_TIER_NAMES[tier]} ${'★'.repeat(tier)}`,
      '#f87171',
      funny ? 3.2 : 2.6,
    );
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

function grantCareerXP(gigId, gain) {
  if (!CAREERS.some((c) => c.id === gigId) || !Number.isFinite(gain) || gain <= 0) return null;
  const before = careerInfo(gigId);
  const prev = Math.max(0, Math.floor(Number(state.careerXP[gigId]) || 0));
  state.careerXP[gigId] = prev + Math.floor(gain);
  const after = careerInfo(gigId);
  if (after.idx > before.idx) {
    const msg = `RANK UP · ${after.career.profession} ${after.rankName} · PAY ×${after.mult}`;
    setTimeout(() => showBanner(msg, '#facc15', 5), 800);
    try { setTimeout(() => speakVoice(audio, `Rank up! ${after.career.profession}. ${after.rankName}. Pay multiplied!`, 'dispatch'), 900); } catch { /* voice best-effort */ }
  }
  return after;
}

function findLandmarkInteriorPortal() {
  const inside = !!state.interiorSession;
  for (const site of LANDMARK_INTERIOR_SITES) {
    const anchor = inside && state.interiorSession?.siteId === site.id ? site.indoor : site.outdoor;
    if (inside && state.interiorSession?.siteId !== site.id) continue;
    const yOk = inside
      ? (state.playerPos.y >= site.indoor.floorY - 0.85 && state.playerPos.y <= site.indoor.floorY + 8.5)
      : (state.playerPos.y < 14);
    if (!yOk) continue;
    if (Math.hypot(state.playerPos.x - anchor.x, state.playerPos.z - anchor.z) < anchor.r) {
      return { site, mode: inside ? 'exit' : 'enter' };
    }
  }
  return null;
}

function tryInteriorPortal() {
  const portal = findLandmarkInteriorPortal();
  if (!portal) return false;
  if (state.playerVehicle) {
    showBanner('EXIT THE RIDE FIRST — INTERIORS ARE ON FOOT', '#f97316', 2.4);
    return true;
  }
  if (portal.mode === 'enter') {
    state.interiorSession = {
      siteId: portal.site.id,
      outX: state.playerPos.x,
      outY: state.playerPos.y,
      outZ: state.playerPos.z,
      outYaw: state.playerYaw
    };
    const { indoor } = portal.site;
    state.playerPos.set(indoor.x, indoor.y, indoor.z);
    if (Number.isFinite(indoor.yaw)) state.playerYaw = indoor.yaw;
    state.playerVehicle = null;
    feel.traversal = null;
    // Drop outdoor pursuit immediately; heat still decays faster while inside.
    if (state.heatState === 'pursuit' || state.heatState === 'witnessed') {
      state.heatState = 'search';
      state.searchTimer = Math.min(state.searchTimer || 0, 6);
      state.wantedCooldown = state.searchTimer;
    }
    // Stand down aerials now (don't wait for a render tick — headless/hidden
    // tabs can skip the sim loop and leave searchlights orbiting indoors).
    standDownPursuitDrones();
    const heatHint = state.wanted > 0 ? ' · HEAT COOLING' : '';
    showBanner(`${portal.site.name.toUpperCase()} — INSIDE · [E] EXIT${heatHint}`, '#38bdf8', 3.4);
  } else {
    const back = state.interiorSession;
    state.playerPos.set(back.outX, back.outY, back.outZ);
    state.playerYaw = back.outYaw;
    state.interiorSession = null;
    showBanner('BACK OUTSIDE', '#94a3b8', 2.0);
  }
  saveProgress();
  return true;
}

function isIndoors() {
  return !!state.interiorSession;
}

function standDownPursuitDrones() {
  for (const d of worldSys.drones || []) {
    if (!d.active) continue;
    d.active = false;
    if (d.root) d.root.setEnabled(false);
    if (d.spot) d.spot.intensity = 0;
  }
  for (const d of charMgr.drones || []) {
    if (!d.active) continue;
    d.active = false;
    if (d.root) d.root.setEnabled(false);
  }
}

function aerialHeatStateForWorld() {
  // Landmark interiors mute outdoor pursuit / searchlight escalation.
  if (isIndoors()) return 'clean';
  if (state.wanted >= 4 && state.heatState === 'search') return 'pursuit';
  return state.heatState;
}

function outdoorWantedLevel() {
  return isIndoors() ? 0 : state.wanted;
}

function rewriteClearPrompt(step, kills) {
  const need = Math.max(1, step.killCount || 3);
  const base = String(step.prompt || 'Clear the zone').replace(/\s*\(\d+\/\d+\)\s*$/, '');
  return `${base} (${Math.min(kills, need)}/${need})`;
}

function rewriteChannelPrompt(step, held) {
  const need = Math.max(1.5, step.channelTime || 5);
  const pct = Math.min(100, Math.floor((held / need) * 100));
  const base = String(step.prompt || 'Hold position').replace(/\s*[—-]\s*\d+%\s*$/, '');
  return `${base} — ${pct}%`;
}

function noteMissionKill(atX, atZ) {
  if (state.activeMissionIdx < 0 || state.activeMissionIdx >= MISSIONS.length) return;
  const step = MISSIONS[state.activeMissionIdx].steps[state.missionStep];
  if (!step || step.type !== 'clear') return;
  const r = (step.radius || 24) * 1.35;
  if (Math.hypot((atX ?? state.playerPos.x) - step.x, (atZ ?? state.playerPos.z) - step.z) > r) return;
  state.missionStepKills++;
  const need = Math.max(1, step.killCount || 3);
  if (state.missionStepKills < need && state.promptCooldown <= 0) {
    showBanner(rewriteClearPrompt(step, state.missionStepKills), '#f97316', 1.8);
    state.promptCooldown = 1.2;
  }
}

function noteMissionPhoto() {
  if (state.activeMissionIdx < 0 || state.activeMissionIdx >= MISSIONS.length) return false;
  const step = MISSIONS[state.activeMissionIdx].steps[state.missionStep];
  if (!step || step.type !== 'photo' || state.missionPhotoReady) return false;
  const r = step.radius || 22;
  if (Math.hypot(state.playerPos.x - step.x, state.playerPos.z - step.z) > r) return false;
  state.missionPhotoReady = true;
  flashVignette('hit-armor', 0.28);
  showBanner('SCOOP CAPTURED — FRAME LOCKED', '#f472b6', 2.4);
  return true;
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
    gameMode: state.gameMode || 'openworld',
    campaignPhase: state.campaignPhase || 'idle',
    campaignMissionId: state.campaignTravel?.missionId
      || (state.activeMissionIdx >= 0 ? MISSIONS[state.activeMissionIdx]?.id : null),
    wanted: state.wanted,
    heat: state.heat,
    heatState: state.heatState,
    indoors: isIndoors(),
    interiorSiteId: state.interiorSession?.siteId || null,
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
    started: state.started,
    frameTargetMs: TARGET_FRAME_MS,
    frameGenMs: Math.round(lastFrameGenMs * 100) / 100,
    frameIntervalMs: Math.round(lastFrameIntervalMs * 100) / 100,
    qualityTier: renderScaleIndex,
    volumetricCarBeams: vehicleMgr.getVolumetricHeadlightStats?.()?.activeCars ?? 0
  };
}

window.GraveGainGame = getTelemetrySnapshot;
window.GraveGainGame.setAim = (yaw, pitch) => {
  if (!state.playerVehicle && Number.isFinite(yaw) && Number.isFinite(pitch)) {
    state.playerYaw = yaw;
    state.playerPitch = Math.max(-1.45, Math.min(0.75, pitch));
  }
};
window.GraveGainGame.getAimRay = () => {
  const { origin, direction } = camera.getForwardRay();
  return { origin: { x: origin.x, y: origin.y, z: origin.z },
    direction: { x: direction.x, y: direction.y, z: direction.z } };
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
window.GraveGainGame.flushSave = () => { flushSave(); return true; };
window.GraveGainGame.toggleVehicle = () => toggleVehicle();
window.GraveGainGame.cancelHotwire = () => cancelHotwire();
window.GraveGainGame.tryTalkPedestrian = () => tryTalkPedestrian();
window.GraveGainGame.firePatchCount = () => firePatches.length;
window.GraveGainGame.questState = () => ({
  cycles: { ...state.questCycles },
  posts: questPosts.map((p) => ({ giver: p.giver.id, x: p.x, z: p.z })),
  quests: MISSIONS.filter((m) => m.questGiver).map((m) => m.id),
  activeId: state.activeMissionIdx >= 0 ? MISSIONS[state.activeMissionIdx]?.id || null : null,
  offers: [...state.gigOffers],
});
window.GraveGainGame.findTalkableCivilian = (maxDist = 24) => {
  const hit = findTalkableCivilian(maxDist);
  if (!hit) return null;
  return {
    x: hit.civ.pos.x,
    y: hit.civ.pos.y,
    z: hit.civ.pos.z,
    dist: hit.dist,
    name: PED_NAMES_2847[hit.idx % PED_NAMES_2847.length],
  };
};
window.GraveGainGame.nearestVehicleDist = (opts = {}) => {
  const groundOnly = !!opts.groundOnly;
  const parkedOnly = !!opts.parkedOnly;
  const excludeMicro = !!opts.excludeMicro;
  const maxDist = Number.isFinite(opts.maxDist) && opts.maxDist >= 0 ? opts.maxDist : 80;
  let best = null;
  let bestD = maxDist;
  for (const v of vehicleMgr.vehicles) {
    if (groundOnly && v.spec?.canFly) continue;
    if (parkedOnly && v.driver) continue;
    if (excludeMicro && v.spec?.isMicro) continue;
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
    occupied: best.driver === 'ai' || best.driver === 'police',
    speed: Number(best.speed) || 0
  };
};
window.GraveGainGame.grantCash = (amount) => {
  state.cash = Math.max(0, Math.round(Number(amount) || 0));
};
window.GraveGainGame.botCensus = () => charMgr.robots.map((r) => ({
  kind: r.kind,
  x: Math.round(r.pos.x * 10) / 10,
  y: Math.round(r.pos.y * 10) / 10,
  z: Math.round(r.pos.z * 10) / 10
}));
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
window.GraveGainGame.setGameMode = (mode) => {
  if (mode === 'campaign' || mode === 'openworld') {
    setSelectedGameMode(mode);
    saveProgress();
  }
  return state.gameMode;
};
window.GraveGainGame.campaignState = () => ({
  mode: state.gameMode,
  phase: state.campaignPhase,
  travel: state.campaignTravel ? {
    id: state.campaignTravel.missionId,
    x: state.campaignTravel.x,
    z: state.campaignTravel.z,
    title: state.campaignTravel.title,
  } : null,
  briefingOpen: !!state.campaignBriefingOpen,
  activeId: state.activeMissionIdx >= 0 ? MISSIONS[state.activeMissionIdx]?.id : null,
  completedStory: STORY_IDS.filter((id) => state.completedMissions.includes(id)),
});
window.GraveGainGame.beginCampaignTravel = (id) => {
  beginCampaignTravel(id || nextStoryMissionId(state.completedMissions) || 'm1');
  return window.GraveGainGame.campaignState();
};
window.GraveGainGame.startCampaignMission = (id) => startCampaignMission(id || 'm1');
window.GraveGainGame.openCampaignBriefing = () => {
  if (state.campaignTravel) openCampaignBriefing(state.campaignTravel);
  return !!state.campaignBriefingOpen;
};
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
window.GraveGainGame.forceWanted = (stars) => {
  const target = Math.max(0, Math.min(5, Math.floor(Number(stars) || 0)));
  if (target === 0) {
    state.wanted = 0;
    state.heat = 0;
    state.heatState = 'clean';
    state.searchTimer = 0;
    state.wantedCooldown = 0;
    // Drop any in-progress cuff/grab — leftover arrestOfficer kept the player
    // movement-slowed and "grabbed" after heat was cleared.
    state.arrestOfficer = null;
    state.arrestTime = 0;
    state.arrestEscape = 0;
    state.cuffTimer = 0;
    return getTelemetrySnapshot();
  }
  addWanted(target);
  state.lastKnownPos = { x: state.playerPos.x, z: state.playerPos.z, t: state.time };
  // Harness/debug: seed one nearby unit so pursuits are testable without waiting the full response delay.
  try {
    charMgr.accelerateHeatResponse?.(2.5);
    if (!(charMgr.cops || []).some((c) => c.active)) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 14 + Math.random() * 6;
      charMgr.spawnCopAt?.(
        state.playerPos.x + Math.cos(ang) * dist,
        state.playerPos.z + Math.sin(ang) * dist,
        40 + target * 6,
        (c) => handleNpcVoice(c, 'cop')
      );
    }
  } catch { /* optional */ }
  return getTelemetrySnapshot();
};
window.GraveGainGame.damagePlayer = (dmg) => {
  damagePlayer(Number(dmg) || 0);
  return getTelemetrySnapshot();
};
window.GraveGainGame.tryInterior = () => tryInteriorPortal();
window.GraveGainGame.teleport = (x, y, z) => {
  if (state.playerVehicle) {
    try { vehicleMgr.cancelAutopilot(state.playerVehicle, true); } catch (e) { /* noop */ }
    try { vehicleMgr.setCockpitView(state.playerVehicle, true); } catch (e) { /* noop */ }
    state.playerVehicle = null;
  }
  state.playerPos.set(Number(x) || 0, Number.isFinite(y) ? y : 0.2, Number(z) || 0);
  state.playerVel.set(0, 0, 0);
  return getTelemetrySnapshot();
};
/** Harness helper: move the driven car (or the player) onto a map point without exiting. */
window.GraveGainGame.snapTo = (x, z) => {
  const tx = Number(x) || 0;
  const tz = Number(z) || 0;
  const v = state.playerVehicle;
  if (v) {
    try { vehicleMgr.cancelAutopilot(v, true); } catch (e) { /* noop */ }
    const clear = v.spec?.canFly ? 0.85 : (v.spec?.isMicro ? 0.35 : 0.2);
    const floor = city.getSurfaceHeight(tx, tz, Math.max(2, v.pos.y || 2), 1.8) + clear;
    v.pos.set(tx, floor, tz);
    if (v.vel) v.vel.set(0, 0, 0);
    v.speed = 0;
    v.vy = 0;
    state.playerPos.set(tx, floor + 0.55, tz);
    state.playerVel.set(0, 0, 0);
    if (v.root) v.root.position.copyFrom(v.pos);
    return getTelemetrySnapshot();
  }
  const py = city.getSurfaceHeight(tx, tz, 2, 0.55) + PLAYER_FOOT_CLEARANCE;
  state.playerPos.set(tx, py, tz);
  state.playerVel.set(0, 0, 0);
  return getTelemetrySnapshot();
};
window.GraveGainGame.autopilotState = () => {
  const v = state.playerVehicle;
  if (!v) return { inVehicle: false };
  return {
    inVehicle: true, type: v.spec.id, speed: +Math.abs(v.speed || 0).toFixed(1),
    autopilot: !!v.autopilot, route: !!v.autopilotRoute,
    routeLabel: v.autopilotRoute?.label || null,
    routeNodes: v.autopilotRoute?.nodes?.length || 0,
    routeIdx: v.autopilotRoute?.idx || 0,
    routeHead: (v.autopilotRoute?.nodes || []).slice(0, 6).map((n) => [Math.round(n.x), Math.round(n.z)]),
    cockpit: !!v.cockpit, shellHidden: !!v._shellHidden,
    firstPerson: !!state.firstPerson,
  };
};
window.GraveGainGame.setWaypoint = (x, z, name = 'DEBUG WPT') => {
  selectMapWaypoint({ x: Number(x) || 0, z: Number(z) || 0, name });
  return getActiveWaypoint();
};
window.GraveGainGame.toggleAutopilot = () => { toggleWaypointAutopilot(); return window.GraveGainGame.autopilotState(); };
window.GraveGainGame.setRain = (on) => { try { return !!(worldSys.setRain ? worldSys.setRain(!!on) : false); } catch (e) { return false; } };
window.GraveGainGame.poolInfo = () => { try { const p = window.GraveGainGame().playerPos; return city.debugPools(p.x, p.z); } catch (e) { return { err: String(e && e.message || e).slice(0, 120) }; } };
window.GraveGainGame.arrestState = () => ({
  wanted: state.wanted, heatState: state.heatState,
  grabbed: !!(state.arrestOfficer && !state.playerVehicle),
  cuffT: +((state.cuffTimer || 0).toFixed(2)),
  escape: Math.round(state.arrestEscape || 0),
  contact: +((state.arrestTime || 0).toFixed(2)),
  hp: state.hp, bustedCd: +((state.bustedCooldown || 0).toFixed(1)),
  offD: (() => {
    try {
      const o = state.arrestOfficer;
      if (!o || !o.pos) return -1;
      return +Math.hypot(o.pos.x - state.playerPos.x, o.pos.z - state.playerPos.z).toFixed(2);
    } catch (e) { return -2; }
  })(),
  copsNear: (() => {
    try { return (charMgr.cops || []).filter((c) => c.active && Math.hypot(c.pos.x - state.playerPos.x, c.pos.z - state.playerPos.z) < 12).length; } catch (e) { return -1; }
  })(),
});
window.GraveGainGame.debugGrab = () => {
  try {
    addWanted(Math.max(3, state.wanted));
    const cop = charMgr.spawnCopAt?.(state.playerPos.x + 1.5, state.playerPos.z, 40, (c) => handleNpcVoice(c, 'cop'));
    return { spawned: !!cop, ...window.GraveGainGame.arrestState() };
  } catch (e) { return { spawned: false, err: String(e && e.message || e).slice(0, 120) }; }
};
window.GraveGainGame.nearVehicles = (radius = 40) => {
  try {
    const out = [];
    for (const v of vehicleMgr.vehicles) {
      const d = Math.hypot(v.pos.x - state.playerPos.x, v.pos.z - state.playerPos.z);
      if (d <= radius) out.push({ type: v.spec.id, x: Math.round(v.pos.x * 10) / 10, z: Math.round(v.pos.z * 10) / 10, d: Math.round(d * 10) / 10, driver: v.driver || null });
    }
    out.sort((a, b) => a.d - b.d);
    return out.slice(0, 12);
  } catch (e) { return []; }
};
window.GraveGainGame.skyProbe = () => (typeof skySys !== 'undefined' && skySys.debugSky ? skySys.debugSky() : null);
window.GraveGainGame.setSkyGroup = (group, on) => (typeof skySys !== 'undefined' && skySys.setSkyGroupVisible ? skySys.setSkyGroupVisible(group, !!on) : -1);
window.GraveGainGame.skyDbgTick = () => (typeof window !== 'undefined' ? window.__skyDbg || null : null);
window.GraveGainGame.groundInfo = () => {
  try {
    const x = state.playerPos.x, y = state.playerPos.y, z = state.playerPos.z;
    const surf = city.getSurfaceHeight ? city.getSurfaceHeight(x, z, y + 1.0, 0.55) : NaN;
    return { x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), surf: Number.isFinite(surf) ? +surf.toFixed(2) : null, grounded: !!state.playerGrounded, vy: +(state.playerVel.y || 0).toFixed(2) };
  } catch (e) { return { err: String(e && e.message || e).slice(0, 120) }; }
};
window.GraveGainGame.highMeshes = (minY = 40, cap = 400) => {
  try {
    const out = [];
    for (const m of scene.meshes) {
      if (!m || !m.position) continue;
      let wx = 0, wy = -1e9, wz = 0;
      try {
        const ap = m.getAbsolutePosition ? m.getAbsolutePosition() : m.position;
        wx = ap.x; wy = ap.y; wz = ap.z;
      } catch (e) { continue; }
      if (!(wy >= minY)) continue;
      let name = '';
      try { name = m.name || ''; } catch (e) { name = '?'; }
      let on = false;
      try { on = m.isEnabled(); } catch (e) { on = false; }
      out.push({ n: name, on, p: [Math.round(wx), Math.round(wy), Math.round(wz)] });
      if (out.length >= cap) break;
    }
    return out;
  } catch (e) { return []; }
};
window.GraveGainGame.droneCensus = () => ({
  charActive: (charMgr.drones || []).filter((d) => d.active).length,
  worldActive: (worldSys.drones || []).filter((d) => d.active).length,
  charTotal: (charMgr.drones || []).length,
  worldTotal: (worldSys.drones || []).length,
  indoors: isIndoors()
});
window.GraveGainGame.interiorSites = () => LANDMARK_INTERIOR_SITES.map((s) => ({
  id: s.id, name: s.name, outdoor: s.outdoor, indoor: s.indoor
}));
window.GraveGainGame.crowdCensus = (radius = 90) => {
  const list = charMgr.civilians || [];
  let near = 0, down = 0;
  for (const c of list) {
    if (c.state === 'down') { down++; continue; }
    const dx = c.pos.x - state.playerPos.x;
    const dz = c.pos.z - state.playerPos.z;
    if (dx * dx + dz * dz < radius * radius) near++;
  }
  return { near, down, total: list.length, radius };
};
window.GraveGainGame.copSpawnDebug = () => {
  try { return charMgr.copSpawnDebug?.() || null; } catch { return null; }
};
window.GraveGainGame.copCensus = () => {
  const list = (charMgr.cops || []);
  const active = list.filter((c) => c.active);
  return {
    active: active.length,
    total: list.length,
    wanted: state.wanted,
    heat: state.heat,
    heatState: state.heatState,
    positions: active.map((c) => ({ x: Math.round(c.pos.x), z: Math.round(c.pos.z) })),
  };
};
window.GraveGainGame.vehicleDebug = () => {
  const v = state.playerVehicle;
  if (!v) return { inVehicle: false };
  return {
    inVehicle: true,
    spec: v.spec?.id || v.spec?.name || null,
    hp: Math.round(v.hp ?? -1),
    maxHp: v.maxHp ?? null,
    speed: +((v.speed ?? 0).toFixed(2)),
    wanted: state.wanted,
  };
};
window.GraveGainGame.lootCensus = () => ({
  cashDrops: state.cashDrops.length,
  foodDrops: state.foodDrops.length,
  cash: state.cash,
  nearestCash: state.cashDrops.reduce((best, d) => {
    const dist = Math.hypot(d.x - state.playerPos.x, d.z - state.playerPos.z);
    return best == null || dist < best.dist ? { dist, amount: d.amount, x: d.x, z: d.z } : best;
  }, null),
  nearestFood: state.foodDrops.reduce((best, d) => {
    const dist = Math.hypot(d.x - state.playerPos.x, d.z - state.playerPos.z);
    return best == null || dist < best.dist ? { dist, foodId: d.foodId, x: d.x, z: d.z } : best;
  }, null),
});
window.GraveGainGame.vaultDebug = () => ({
  active: !!feel.traversal,
  style: feel.traversal?.style || charMgr.playerAvatar?.vaultStyle || null,
  kind: feel.traversal?.kind || null,
  elapsed: feel.traversal?.elapsed ?? 0,
  duration: feel.traversal?.duration ?? charMgr.playerAvatar?.vaultDuration ?? 0,
  vaultTimer: charMgr.playerAvatar?.vaultTimer ?? 0,
});

// Reuses the single state.noiseEvent object — no per-frame allocation.
function emitNoiseEvent(x, z, radius, level, kind = null) {
  const n = state.noiseEvent;
  n.x = x; n.z = z; n.radius = radius; n.level = level; n.kind = kind; n.t = state.time;
}

function economyPayout(range, fallback = 0) {
  if (Array.isArray(range) && range.length >= 2) {
    const a = Number(range[0]);
    const b = Number(range[1]);
    if (Number.isFinite(a) && Number.isFinite(b)) {
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      return Math.round(lo + Math.random() * (hi - lo));
    }
  }
  if (Number.isFinite(range)) return Math.round(range);
  return fallback;
}

function addHeat(amount, source = 'crime', pos = null) {
  if (!Number.isFinite(amount) || amount <= 0) return;
  // Indoors: mute outdoor heat escalation (interiors are hard cover from Metro-Sec eyes).
  if (isIndoors()) return;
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
  if (!npc?.pos || !NPC_LINES[category]?.length || isIndoors()) return;
  if (BABYLON.Vector3.DistanceSquared(npc.pos, state.playerPos) > 14 ** 2 || !audio.allowAmbientCue()) return;
  playNpcVoiceClip(audio, npc, category, 0.2);
}
function handleCrimeWitnessed(crime) {
  const sev = CRIME_STARS[crime?.kind] ?? 1;
  if (!Number.isFinite(sev) || sev <= 0) return;
  addWanted(Math.max(sev, state.wanted));
  showBanner('SPOTTED BY METRO-SEC · CRIME WITNESSED', '#f97316', 3.0);
}
function handlePhoneStarted() {
  if (audio.allowAmbientCue()) audio.playWantedSting(1);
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

let arrestMeter = null;
let arrestMeterFill = null;
let arrestMeterEscape = null;
function ensureArrestMeter() {
  if (!arrestMeter) {
    arrestMeter = document.createElement('div');
    arrestMeter.id = 'arrest-meter';
    arrestMeter.style.cssText = 'position:fixed;left:50%;bottom:17%;transform:translateX(-50%);width:min(420px,72vw);padding:8px 12px 10px;background:rgba(2,6,23,0.82);border:1px solid #f97316;border-radius:10px;z-index:60;pointer-events:none;font:600 11px/1.2 sans-serif;color:#fdba74;letter-spacing:0.08em;display:none;';
    arrestMeter.innerHTML = '<div id="arrest-meter-label">GRABBED — MASH MOVE / PUNCH TO BREAK FREE</div>'
      + '<div style="height:8px;background:#1e293b;border-radius:4px;margin-top:6px;overflow:hidden;"><div id="arrest-meter-cuff" style="height:100%;width:0%;background:#ef4444;"></div></div>'
      + '<div style="height:8px;background:#1e293b;border-radius:4px;margin-top:4px;overflow:hidden;"><div id="arrest-meter-escape" style="height:100%;width:0%;background:#22d3ee;"></div></div>';
    document.body.appendChild(arrestMeter);
    arrestMeterFill = arrestMeter.querySelector('#arrest-meter-cuff');
    arrestMeterEscape = arrestMeter.querySelector('#arrest-meter-escape');
  }
  return arrestMeter;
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
const ARREST_CONTACT_SECONDS = 8;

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
  // Hypercube Eye inventory is extradimensional — Metro-Sec cannot seize it.
  const funnyBust = funnyReady() ? pickFunnyArrest(1) : '';
  showBanner(funnyBust || 'DIPLOMATIC IMMUNITY · RELEASED · HYPERCUBE INTACT', '#67e8f9', 4.0);
  saveProgress();
}

// Hold hp at 0 for FLATLINE_EVAC_DELAY so telemetry / death-cam can observe flatline before med-drone.
function beginFlatline() {
  if (state.flatlineTimer > 0) return;
  if (state.activeMissionIdx >= 0 && state.activeMissionIdx < MISSIONS.length) failMission('killed'); // Slice 5
  if (state.playerVehicle) toggleVehicle();
  state.hp = 0;
  state.flatlineTimer = FLATLINE_EVAC_DELAY;
  state.isSprinting = false;
  feel.traversal = null;
  feel.onFootVx = 0;
  feel.onFootVz = 0;
  state.playerVel.set(0, 0, 0);
  state.activeRagdolls += 1;
  addTrauma(0.6);
  flashVignette('hit-hp', 0.55);
  showBanner('FLATLINED · MED-DRONE INBOUND', '#ef4444', FLATLINE_EVAC_DELAY);
}

// Envoy health plan: full treatment is covered by the player's self-created diplomatic post.
function wastedFlow() {
  state.flatlineTimer = 0;
  state.recentShotTimes.length = 0;
  state.hp = effectiveMaxHp();
  state.armor = 50;
  state.wanted = 0;
  state.heat = 0;
  state.heatState = 'clean';
  state.searchTimer = 0;
  state.wantedCooldown = 0;
  feel.traversal = null;
  state.playerPos.copyFrom(mallSpawnPosition);
  state.playerVel.set(0, 0, 0);
  state.playerGrounded = true;
  feel.onFootVx = 0;
  feel.onFootVz = 0;
  if (state.spawnWithStarter) placeStarterNearPlayer();
  addTrauma(0.35);
  flashVignette('hit-hp', 0.35);
  // Hypercube Eye inventory survives flatline — it never lived in your pockets.
  const funnyFlat = funnyReady() ? pickFunnyArrest(2) : '';
  showBanner(funnyFlat || 'ENVOY HEALTH PLAN · HYPERCUBE STILL BEAMING ₡0', '#67e8f9', 4.0);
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
  if (isCampaignMode() && (state.campaignPhase === 'travel' || state.campaignPhase === 'briefing') && state.campaignTravel) {
    const t = state.campaignTravel;
    return {
      x: t.x,
      z: t.z,
      color: '#facc15',
      label: `CAMPAIGN TRAVEL · ${t.title}`,
      step: { type: 'reach', radius: t.radius, prompt: `Travel to ${t.title}`, requireVehicle: 'none' },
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

function isCampaignMode() {
  return state.gameMode === 'campaign';
}

function storyMissionIndex(id) {
  return MISSIONS.findIndex((m) => m.id === id);
}

function updateCampaignRibbon() {
  const ribbon = document.getElementById('campaign-ribbon');
  if (!ribbon) return;
  if (!isCampaignMode() || !state.started) {
    ribbon.classList.add('hidden');
    return;
  }
  ribbon.classList.remove('hidden');
  const actEl = document.getElementById('campaign-act');
  const titleEl = document.getElementById('campaign-title');
  const phaseEl = document.getElementById('campaign-phase');
  let id = null;
  if (state.campaignPhase === 'travel' || state.campaignPhase === 'briefing') {
    id = state.campaignTravel?.missionId || null;
  } else if (state.activeMissionIdx >= 0) {
    id = MISSIONS[state.activeMissionIdx]?.id || null;
  } else if (state.campaignPhase === 'complete') {
    id = 'm10';
  }
  const act = id ? campaignActFor(id) : null;
  const row = id ? campaignRow(id) : null;
  if (actEl) actEl.textContent = state.campaignPhase === 'complete' ? 'FINALE' : `ACT ${act?.act || 1}`;
  if (titleEl) {
    titleEl.textContent = state.campaignPhase === 'complete'
      ? 'Orbital Reckoning'
      : (row?.title || state.campaignTravel?.title || 'Campaign');
  }
  if (phaseEl) {
    phaseEl.textContent = ({
      mission: 'MISSION',
      travel: 'TRAVEL · OPEN WORLD',
      briefing: 'BRIEFING',
      complete: 'SAGA COMPLETE',
      idle: 'READY',
    })[state.campaignPhase] || 'CAMPAIGN';
  }
}

function closeCampaignBriefing() {
  state.campaignBriefingOpen = false;
  document.getElementById('campaign-briefing')?.classList.add('hidden');
}

function openCampaignBriefing(target) {
  if (!target) return;
  state.campaignTravel = target;
  state.campaignBriefingOpen = true;
  state.campaignPhase = 'briefing';
  const lines = epicBriefingLines(target);
  const kicker = document.getElementById('campaign-brief-kicker');
  const title = document.getElementById('campaign-brief-title');
  const giver = document.getElementById('campaign-brief-giver');
  const body = document.getElementById('campaign-brief-body');
  const codex = document.getElementById('campaign-brief-codex');
  if (kicker) kicker.textContent = `ACT ${target.act} · ${target.actTitle}`.toUpperCase();
  if (title) title.textContent = lines.headline;
  if (giver) giver.textContent = lines.giver ? `HANDLER · ${lines.giver}` : '';
  if (body) body.textContent = lines.body;
  if (codex) {
    codex.textContent = lines.codex || '';
    codex.classList.toggle('hidden', !lines.codex);
  }
  document.getElementById('campaign-briefing')?.classList.remove('hidden');
  updateCampaignRibbon();
}

function beginCampaignTravel(nextId) {
  const target = travelTargetFor(nextId, MISSIONS);
  if (!target) {
    state.campaignPhase = 'complete';
    state.campaignTravel = null;
    state.customWaypoint = null;
    state.activeMissionIdx = -1;
    showBanner('SAGA COMPLETE — ORBITAL RECKONING · YOU ARE LEGEND IN 2847', '#facc15', 6.0);
    updateCampaignRibbon();
    saveProgress();
    return;
  }
  state.campaignPhase = 'travel';
  state.campaignTravel = target;
  state.activeMissionIdx = -1;
  state.missionStep = 0;
  state.customWaypoint = { x: target.x, z: target.z, name: target.title };
  showBanner(epicTravelBanner(target), '#38bdf8', 5.0);
  const lines = epicBriefingLines(target);
  pushToast(`${lines.giver || 'FIXER'}: ${target.objective || 'Get to the marker when you are ready.'}`, '#e2e8f0');
  updateCampaignRibbon();
  saveProgress();
}

function startCampaignMission(missionId) {
  const idx = storyMissionIndex(missionId);
  if (idx < 0) return false;
  closeCampaignBriefing();
  state.campaignTravel = null;
  state.campaignPhase = 'mission';
  startMission(idx);
  updateCampaignRibbon();
  return true;
}

function onCampaignMissionComplete(completedId) {
  if (!isCampaignMode()) return false;
  const nextId = nextStoryMissionId(state.completedMissions);
  if (!nextId) {
    state.campaignPhase = 'complete';
    state.campaignTravel = null;
    state.customWaypoint = null;
    state.activeMissionIdx = -1;
    state.missionStep = 0;
    showBanner('ORBITAL RECKONING COMPLETE — THE COMPACT STILL WRITES LAWS. YOU WRITE EXITS.', '#facc15', 7.0);
    updateCampaignRibbon();
    return true;
  }
  // Optional open-world travel leg to the next chapter marker.
  beginCampaignTravel(nextId);
  return true;
}

function tickCampaignTravel() {
  if (!isCampaignMode() || state.campaignPhase !== 'travel' || !state.campaignTravel) return;
  if (state.campaignBriefingOpen) return;
  const t = state.campaignTravel;
  const dist = Math.hypot(state.playerPos.x - t.x, state.playerPos.z - t.z);
  if (dist < t.radius) {
    openCampaignBriefing(t);
  }
}

function startMission(idx) {
  if (idx < 0 || idx >= MISSIONS.length) return;
  if (state.dialogueOpen) closeNpcDialogue(); // map/phone replay starts clean
  const m = MISSIONS[idx];
  // Campaign locks the player onto the story track (m1–m10); side gigs stay Open World.
  if (isCampaignMode() && m.type === 'story' && !STORY_IDS.includes(m.id)) {
    showBanner('CAMPAIGN MODE · STORY TRACK ONLY', '#f97316', 2.4);
    return;
  }
  if (isCampaignMode() && m.type !== 'story') {
    showBanner('SIDE GIGS ARE OPEN WORLD — FINISH THE SAGA OR SWITCH MODE', '#facc15', 3.0);
    return;
  }
  // Slice 5: taxi fare blocks gig pickup except the m7 race — prompt cancel-first.
  if (state.taxiJob && m.id !== 'm7') {
    showBanner('FINISH OR CANCEL THE FARE FIRST (T) BEFORE THE NEXT GIG', '#facc15', 3.0);
    return;
  }
  // Slice 5: gig states — offered/active/failed/cooldown. Cooldown gigs refuse pickup.
  const cd = state.activeGigTimers[m.id];
  if (cd > 0 && !isCampaignMode()) {
    showBanner(`${m.title} COOLING DOWN · ${Math.ceil(cd)}S — CHECK THE FIXER BOARD`, '#94a3b8', 2.5);
    return;
  }
  state.taxiJob = null;
  state.customWaypoint = null;
  if (isCampaignMode() && STORY_IDS.includes(m.id)) state.campaignPhase = 'mission';
  state.activeMissionIdx = idx;
  state.missionStep = 0;
  state.missionStepKills = 0;
  state.missionPhotoReady = false;
  state.missionChannel = 0;
  state.raceElapsed = null;
  state.raceCountdown = null;
  state.raceGateLock = null;
  state.raceCountdownTick = -1;
  state.missionTimeLeft = Number.isFinite(m.timeLimit) ? m.timeLimit : null;
  state.gigOffers = state.gigOffers.filter(id => id !== m.id);
  if (m.id === 'g10') {
    state.canvassSide = assignSide(state.canvassVotes); // trailing side; tie -> 'green'
    state.gigCanvassConvinced = 0;
    state.gigCanvassStepStart = 0; // startMission always resets missionStep to 0 above
    // Preload the 5000-line voter bank while the player walks to precinct 1;
    // encounters fall back to the hand-written bank until it lands.
    import('../_stream/gravegain3dD/canvass-voters-5k.js').then(
      (mod) => { canvassVoters5k = mod.CANVASS_VOTERS_5K; },
      () => { /* fallback bank covers offline play */ },
    );
  } else {
    state.canvassSide = null;
    state.gigCanvassConvinced = 0;
    state.gigCanvassStepStart = state.missionStep;
  }
  saveProgress();
  advanceTutorial(4); // Slice 13: coach graduates on the first gig start.
  const action = state.completedMissions.includes(m.id) ? 'GIG REPLAY' : 'GIG STARTED';
  const first = m.steps[0];
  const startPrompt = first?.type === 'clear'
    ? `${action}: ${m.title} — ${rewriteClearPrompt(first, 0)}`
    : m.id === 'g10' && state.canvassSide
      ? `${action}: ${m.title} — CANVASS FOR ${CANVASS.sides[state.canvassSide].name} ${CANVASS.sides[state.canvassSide].candidate} · ${tallyText(state.canvassVotes)} · YES touts, NO smears`
      : `${action}: ${m.title}`;
  showBanner(startPrompt, '#38bdf8', 3.4);
  try {
    const line = playMissionCue(audio, m.id, 0);
    if (line) pushToast(`${VOICE_ROLES[line.r]?.name || 'FIXER'}: ${line.t}`, '#e2e8f0');
  } catch { /* voice is best-effort */ }
  updateMapLists();
}

// Slice 5: gig failure — destroyed / killed / timeout / busted. 60s cooldown, re-offer via Fixer board.
function failMission(reason) {
  if (state.activeMissionIdx < 0 || state.activeMissionIdx >= MISSIONS.length) return;
  const m = MISSIONS[state.activeMissionIdx];
  const label = { destroyed: 'VEHICLE DESTROYED', killed: 'FLATLINED', timeout: 'METER EXPIRED', busted: 'BUSTED', abandoned: 'ABANDONED' }[reason] || 'FAILED';
  const campaignStory = isCampaignMode() && STORY_IDS.includes(m.id);
  if (!campaignStory) state.activeGigTimers[m.id] = GIG_BOARD.cooldownSec;
  state.activeMissionIdx = -1;
  state.missionStep = 0;
  state.missionStepKills = 0;
  state.missionPhotoReady = false;
  state.missionChannel = 0;
  state.raceElapsed = null;
  state.raceCountdown = null;
  state.raceGateLock = null;
  state.raceCountdownTick = -1;
  state.missionTimeLeft = null;
  if (campaignStory) {
    showBanner(`CHAPTER FAILED: ${m.title} · ${label} — RETURN TO THE MARKER TO RETRY`, '#ef4444', 4.5);
    beginCampaignTravel(m.id);
  } else {
    showBanner(`GIG FAILED: ${m.title} · ${label} — RE-OFFER IN ${GIG_BOARD.cooldownSec}S (FIXER BOARD)`, '#ef4444', 4.2);
  }
  saveProgress();
  updateMapLists();
}

// ---- Dynamic side quests: giver posts + endless generated contracts ----
// Giver posts are holo-job terminals tied to the standing gig families. Each
// hands out an endless cycle of delivery / race / assassination quests built
// by quests.js; completions advance the giver's cycle and post the next one.
let questAnimT = 0;
function questCycleOf(giverId) {
  return Math.max(0, Math.floor(Number(state.questCycles[giverId])) || 0);
}
// Idempotent: appends every generated mission up to each giver's cycle.
// Deterministic order (givers outer, cycles inner) keeps saved mission indices
// stable across loads. Safe to call before and after loadSave().
function ensureDynamicQuestMissions() {
  for (const giver of QUEST_GIVERS) {
    const cycle = questCycleOf(giver.id);
    for (let c = 0; c <= cycle; c++) {
      const id = questId(giver.id, c);
      if (MISSIONS.some((m) => m.id === id)) continue;
      const q = generateQuest(giver.id, c);
      const errs = validateQuest(q);
      if (!q || errs.length) {
        try { console.warn('Skipping invalid generated quest', id, errs); } catch { /* headless */ }
        continue;
      }
      MISSIONS.push(q);
      if (!state.completedMissions.includes(id) && !(state.activeGigTimers[id] > 0) && !state.gigOffers.includes(id)) {
        state.gigOffers.push(id);
      }
    }
  }
}
function currentGiverQuest(giverId) {
  const id = questId(giverId, questCycleOf(giverId));
  let m = MISSIONS.find((x) => x.id === id);
  if (!m) {
    ensureDynamicQuestMissions();
    m = MISSIONS.find((x) => x.id === id);
  }
  return m || null;
}
const questPosts = [];
let questPostsBuilt = false;
function ensureQuestPosts() {
  if (questPostsBuilt) return;
  questPostsBuilt = true;
  buildQuestPosts();
}
function buildQuestPosts() {
  for (const giver of QUEST_GIVERS) {
    const node = new BABYLON.TransformNode('quest-post-' + giver.id, scene);
    const y = city.getSurfaceHeight(giver.post.x, giver.post.z, 2.8, 0.55);
    node.position.set(giver.post.x, y, giver.post.z);
    const mat = new BABYLON.StandardMaterial('quest-post-mat-' + giver.id, scene);
    const col = BABYLON.Color3.FromHexString(giver.color);
    mat.disableLighting = true;
    mat.emissiveColor = col;
    const pole = BABYLON.MeshBuilder.CreateCylinder('quest-post-pole-' + giver.id, { diameter: 0.5, height: 3.4, tessellation: 8 }, scene);
    pole.parent = node;
    pole.position.set(0, 1.7, 0);
    pole.material = mat;
    pole.isPickable = false;
    const diamond = BABYLON.MeshBuilder.CreateBox('quest-post-mark-' + giver.id, { width: 0.9, height: 0.9, depth: 0.9 }, scene);
    diamond.parent = node;
    diamond.position.set(0, 4.6, 0);
    diamond.rotation.y = Math.PI / 4;
    diamond.material = mat;
    diamond.isPickable = false;
    const beamMat = new BABYLON.StandardMaterial('quest-post-beam-' + giver.id, scene);
    beamMat.disableLighting = true;
    beamMat.emissiveColor = col;
    beamMat.alpha = 0.22;
    const beam = BABYLON.MeshBuilder.CreateCylinder('quest-post-beam-' + giver.id, { diameter: 1.6, height: 42, tessellation: 10 }, scene);
    beam.parent = node;
    beam.position.set(0, 21, 0);
    beam.material = beamMat;
    beam.isPickable = false;
    questPosts.push({ giver, node, diamond, x: giver.post.x, z: giver.post.z, phase: Math.random() * 6.28 });
  }
}
function tickQuestPosts(dt) {
  ensureQuestPosts();
  questAnimT += dt;
  for (const p of questPosts) {
    p.diamond.rotation.y += dt * 1.4;
    p.diamond.position.y = 4.6 + Math.sin(questAnimT * 2 + p.phase) * 0.35;
  }
}
function nearestQuestPost(maxD) {
  ensureQuestPosts();
  let best = null;
  let bestD = maxD;
  for (const p of questPosts) {
    const d = Math.hypot(p.x - state.playerPos.x, p.z - state.playerPos.z);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}
function openQuestOffer(post) {
  const giver = post.giver;
  const q = currentGiverQuest(giver.id);
  state.activeNpcName = giver.name;
  activeDialogueTarget = { post };
  activeDialogueIdx = 0;
  state.dialogueOpen = true;
  state.isSprinting = false;
  if (document.pointerLockElement === canvas) { try { document.exitPointerLock(); } catch { /* ignore */ } }
  releaseGameplayInputs();
  if (!q) {
    renderCivTalk(giver.name, giver.title, 'Board is glitching — no contracts right now. Check back soon.', 'leave');
    civTalkSession = { kind: 'quest', giverId: giver.id, questId: null, name: giver.name, done: true };
    return;
  }
  const active = state.activeMissionIdx >= 0 ? MISSIONS[state.activeMissionIdx] : null;
  if (active && active.id === q.id) {
    renderCivTalk(giver.name, giver.title, `That contract is already on your board: ${q.title}. Get moving.`, 'leave');
    civTalkSession = { kind: 'quest', giverId: giver.id, questId: q.id, name: giver.name, done: true };
    return;
  }
  if ((state.activeGigTimers[q.id] || 0) > 0) {
    renderCivTalk(giver.name, giver.title, `That contract is cooling down (${Math.ceil(state.activeGigTimers[q.id])}s). Come back hungry.`, 'leave');
    civTalkSession = { kind: 'quest', giverId: giver.id, questId: q.id, name: giver.name, done: true };
    return;
  }
  const mins = Math.max(1, Math.round((q.timeLimit || 60) / 60));
  renderCivTalk(giver.name, giver.title,
    `${q.offer}\n\n${q.title}\n${q.brief}\n\nPAYOUT ₡${q.reward} · CLOCK ~${mins} MIN`, 'choose');
  civTalkSession = { kind: 'quest', giverId: giver.id, questId: q.id, name: giver.name, done: false };
}
function answerQuestOffer(agreed) {
  const s = civTalkSession;
  if (!s || s.kind !== 'quest' || s.done) return;
  const giver = GIVER_BY_ID[s.giverId];
  const giverTitle = giver ? giver.title : 'FIXER';
  if (!agreed) {
    s.done = true;
    const line = DECLINE_LINES[Math.floor(Math.random() * DECLINE_LINES.length)];
    renderCivTalk(s.name, giverTitle, `"${line}"`, 'leave');
    return;
  }
  const idx = MISSIONS.findIndex((m) => m.id === s.questId);
  s.done = true;
  if (idx < 0) {
    renderCivTalk(s.name, giverTitle, 'Contract just got claimed by another driver. Talk to me for the next one.', 'leave');
    return;
  }
  const line = ACCEPT_LINES[Math.floor(Math.random() * ACCEPT_LINES.length)];
  if (!state.gigOffers.includes(s.questId)) state.gigOffers.push(s.questId);
  startMission(idx);
  updateMapLists();
  try { pushToast(`${s.name}: ${line}`, '#e2e8f0'); } catch { /* toast best-effort */ }
}
function advanceQuestCycle(giverId) {
  state.questCycles[giverId] = questCycleOf(giverId) + 1;
  ensureDynamicQuestMissions();
  saveProgress();
  updateMapLists();
  const next = currentGiverQuest(giverId);
  if (next) showBanner(`NEW CONTRACT POSTED: ${next.title} · ${next.giver} (+₡${next.reward})`, '#4ade80', 4.0);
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

/** Prefer last-driven owned ride, then starter, then any owned fleet car. */
function getCurrentCar() {
  if (state.currentCarId != null) {
    const cur = ownedVehicleById(state.currentCarId);
    if (cur && isOwnedVehicle(cur)) return cur;
  }
  if (state.lastExitVehicle != null) {
    const last = ownedVehicleById(state.lastExitVehicle);
    if (last && isOwnedVehicle(last)) return last;
  }
  const starter = getStarterVehicle();
  if (starter) return starter;
  if (state.starterVehicleUid) {
    try {
      const byUid = vehicleMgr.vehicles.find((c) => c && ensureVehicleUid(c) === state.starterVehicleUid);
      if (byUid && isOwnedVehicle(byUid)) return byUid;
    } catch { /* ignore */ }
  }
  for (const id of state.ownedVehicles || []) {
    const v = ownedVehicleById(id);
    if (v) return v;
  }
  return null;
}

function noteCurrentCar(v) {
  if (!v) return;
  // After grantVehicleOwnership, fleet is owned; allow fingerprint even mid-enter.
  if (!isOwnedVehicle(v) && !state.ownedVehicles.includes(vehicleFingerprint(v))) return;
  state.currentCarId = vehicleFingerprint(v);
}

function toggleTaxiJob() {
  // On foot: T / CAB summons your current car (last driven → starter → fleet).
  if (!state.playerVehicle) {
    const car = getCurrentCar();
    if (!car) {
      showBanner('NO CURRENT CAR — ENTER A RIDE FIRST, THEN T CALLS IT BACK', '#f97316', 2.8);
      return;
    }
    const parked = placeVehicleNearPlayer(car, 6);
    if (parked) {
      showBanner(`${parked.spec.name.toUpperCase()} EN ROUTE · PARKED BESIDE YOU`, '#22c55e', 2.6);
    } else {
      showBanner('NO CLEAR CURB SPACE — MOVE AND TRY T AGAIN', '#f97316', 2.4);
    }
    return;
  }
  if (state.taxiJob) {
    if (state.taxiJob.phase === 'dropoff') charMgr.releaseTaxiPassenger(state.taxiJob.vehicle);
    state.taxiJob = null;
    showBanner('CYBER-CAB FARE CANCELLED', '#94a3b8', 2.0);
    return;
  }
  // Slice 5: fares need a cab (ground or sky taxi). Other cars get a prompt, not a fare.
  if (!state.playerVehicle.spec.isTaxi) {
    showBanner('CYBER-CAB FARES NEED A TAXI — FIND A YELLOW CAB · T ON FOOT RECALLS YOUR CAR', '#facc15', 2.8);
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
function classifyVaultStyle(obstacle, speed) {
  if (obstacle.kind === 'mantle') return 'mantle';
  const rise = obstacle.relTop ?? 1;
  const depth = obstacle.obstacleDepth || 1;
  if (speed >= 11 && rise <= 1.28 && depth <= 1.85) return 'kong';
  if (speed < 6.2) return 'lazy';
  return 'hurdle';
}

function beginTraversal(vx, vz) {
  const wishLen = Math.hypot(vx, vz);
  const carry = Math.hypot(feel.onFootVx, feel.onFootVz);
  let fx;
  let fz;
  if (wishLen > 0.35) {
    fx = vx / wishLen;
    fz = vz / wishLen;
  } else if (carry > 0.8) {
    fx = feel.onFootVx / carry;
    fz = feel.onFootVz / carry;
  } else {
    fx = Math.sin(state.playerYaw);
    fz = Math.cos(state.playerYaw);
  }
  const origin = state.playerPos;
  const obstacle = city.probeVaultOrMantle(origin, { x: fx, z: fz });
  if (!obstacle) return false;
  const landing = obstacle.landPos.clone();
  landing.y += PLAYER_FOOT_CLEARANCE;
  const apex = Math.max(origin.y, landing.y, obstacle.obstacleTopY + 0.22);
  if (obstacle.kind === 'hurdle') {
    const highStart = new BABYLON.Vector3(origin.x, apex + 1.5, origin.z);
    const highEnd = new BABYLON.Vector3(landing.x, apex + 1.5, landing.z);
    if (BABYLON.Vector3.DistanceSquared(highEnd, city.raycastOcclusion(highStart, highEnd, 0.1, false)) > 0.001) {
      return false;
    }
  }
  const speed = Math.max(wishLen, carry);
  const style = classifyVaultStyle(obstacle, speed);
  const rise = Math.max(0.18, obstacle.obstacleTopY - origin.y + (style === 'mantle' ? 0.38 : 0.26));
  const gravity = 28;
  const launchVy = Math.sqrt(Math.max(4, 2 * gravity * rise)) * (style === 'kong' ? 0.82 : style === 'lazy' ? 0.88 : 0.9);
  const cruise = style === 'mantle' ? Math.max(5.2, speed * 0.72)
    : style === 'kong' ? Math.max(12.5, speed * 1.08)
    : style === 'lazy' ? Math.max(6.4, speed * 0.9)
    : Math.max(9.4, speed * 1.02);

  feel.traversal = {
    origin: origin.clone(),
    landing,
    apex,
    elapsed: 0,
    duration: style === 'mantle' ? 0.64 : style === 'kong' ? 0.46 : style === 'lazy' ? 0.56 : 0.4,
    kind: obstacle.kind,
    style,
    fx,
    fz,
    obstacleTopY: obstacle.obstacleTopY,
    collider: obstacle.collider || null,
  };
  feel.jumpBufferTimer = 0;
  feel.coyoteTimer = 0;
  feel.onFootVx = fx * cruise;
  feel.onFootVz = fz * cruise;
  state.playerGrounded = false;
  state.playerVel.y = Math.max(state.playerVel.y, launchVy);
  audio.playJump();
  worldSys.spawnDustBurst?.(state.playerPos, 4, 1.8);
  charMgr.startVaultAnim?.(style, feel.traversal.duration);
  return true;
}

function advanceTraversal(dt) {
  const move = feel.traversal;
  move.elapsed += dt;
  const progress = Math.min(1, move.elapsed / move.duration);
  const dx = move.landing.x - state.playerPos.x;
  const dz = move.landing.z - state.playerPos.z;
  const dist = Math.hypot(dx, dz);
  const nx = dist > 1e-4 ? dx / dist : move.fx;
  const nz = dist > 1e-4 ? dz / dist : move.fz;
  const cruise = move.style === 'mantle' ? 7.2 : move.style === 'kong' ? 13.2 : move.style === 'lazy' ? 6.8 : 10.6;
  const steer = move.style === 'mantle' ? 10 : 7.5;
  feel.onFootVx += (nx * cruise - feel.onFootVx) * Math.min(1, steer * dt);
  feel.onFootVz += (nz * cruise - feel.onFootVz) * Math.min(1, steer * dt);

  state.playerPos.x += feel.onFootVx * dt;
  state.playerPos.z += feel.onFootVz * dt;

  const pulling = move.style === 'mantle' && progress > 0.22 && progress < 0.82;
  const gravity = pulling ? 11 : 28;
  state.playerVel.y -= gravity * dt;
  if (pulling) {
    const lift = move.landing.y + 0.06 - state.playerPos.y;
    if (lift > 0) state.playerVel.y = Math.max(state.playerVel.y, Math.min(11, lift * 9 + 2.4));
  }
  state.playerPos.y += state.playerVel.y * dt;

  const overLip = state.playerPos.y < move.obstacleTopY + 0.14;
  const stillCrossing = dist > 0.42 && progress < 0.92;
  if (overLip && stillCrossing && move.style !== 'mantle') {
    state.playerPos.y = Math.max(state.playerPos.y, move.obstacleTopY + 0.1);
    if (state.playerVel.y < 0.4) state.playerVel.y = 0.4;
  }

  city.resolveCircleCollision(state.playerPos, 0.65, 1.9, {
    ignoreCollider: move.collider,
    skipLowVaultable: true,
  });

  const fromY = state.playerPos.y;
  const floorY = city.getSurfaceHeight(state.playerPos.x, state.playerPos.z, fromY, 0.55, 0.85) + PLAYER_FOOT_CLEARANCE;
  const allowLand = move.style === 'mantle'
    ? progress > 0.36
    : progress > 0.7 || dist < 0.4;
  if (allowLand && state.playerPos.y <= floorY && state.playerVel.y <= 0.35) {
    state.playerPos.y = floorY;
    state.playerVel.y = 0;
    state.playerGrounded = true;
  } else {
    state.playerGrounded = false;
  }

  const landed = state.playerGrounded && allowLand;
  const arrived = dist < 0.32 && progress > 0.55 && state.playerPos.y <= move.landing.y + 0.45;
  const timedOut = move.elapsed > move.duration + 0.28;
  if (!(landed || arrived || timedOut || (progress >= 1 && state.playerGrounded))) {
    return Math.hypot(feel.onFootVx, feel.onFootVz);
  }

  if (arrived || timedOut) {
    state.playerPos.x = move.landing.x;
    state.playerPos.z = move.landing.z;
    const snapY = city.getSurfaceHeight(move.landing.x, move.landing.z, move.landing.y, 0.55, 0.85) + PLAYER_FOOT_CLEARANCE;
    state.playerPos.y = snapY;
    state.playerVel.y = 0;
    state.playerGrounded = true;
  }
  // Re-collide without ignoring the vaulted prop so we never rest inside it
  // (FP camera was clipping into barriers after hurdle landings).
  city.resolveCircleCollision(state.playerPos, 0.65, 1.9);
  {
    const solidY = city.getSurfaceHeight(state.playerPos.x, state.playerPos.z, state.playerPos.y + 0.5, 0.55, 0.85) + PLAYER_FOOT_CLEARANCE;
    if (state.playerPos.y < solidY) state.playerPos.y = solidY;
  }
  feel.traversal = null;
  feel.landDip = move.style === 'kong' ? 0.16 : 0.11;
  audio.playLand(move.style === 'kong' ? 0.8 : 0.62, city.getFootstepSurface(state.playerPos));
  worldSys.spawnDustBurst?.(state.playerPos, 5, 2.1);
  return Math.hypot(feel.onFootVx, feel.onFootVz);
}

function toggleVehicle() {
  if (state.vehicleCinematic) return; // locked during cinematic enter/exit/hijack
  if (state.playerVehicle) {
    const v = state.playerVehicle;
    if (state.taxiJob?.vehicle === v) {
      if (state.taxiJob.phase === 'dropoff') charMgr.releaseTaxiPassenger(v);
      state.taxiJob = null;
      showBanner('CYBER-CAB FARE CANCELLED · VEHICLE LEFT', '#94a3b8', 2.5);
    }
    // Micros: instant step-off (mountT already handles stance). Enclosed cars: door cinematic.
    if (v.spec.isMicro) {
      completeVehicleExit(v, true);
      return;
    }
    beginExitCinematic(v);
    return;
  }
  const v = vehicleMgr.findNearestVehicle(state.playerPos, 7.2);
  if (!v) return;
  if (state.hotwire && state.hotwire.vid === v.id) return; // hotwire already running — let it finish
  cancelReload(WEAPONS[state.weaponIdx]); // no reloading behind the wheel
  tryEnterVehicle(v);
}

function resetAvatarNeutralPose() {
  const r = charMgr.playerAvatar;
  if (!r) return;
  r.root.rotation.z = 0;
  r.root.rotation.x = 0;
  try {
    r.torso.rotation.set(0, 0, 0);
    r.armL.rotation.set(0, 0, 0);
    r.armR.rotation.set(0, 0, 0);
    r.legL.rotation.set(0, 0, 0);
    r.legR.rotation.set(0, 0, 0);
  } catch { /* rig partial */ }
}

function completeVehicleExit(v, playDoor = true) {
  v.driver = null;
  v.occupied = false;
  v.clickFlightTarget = null;
  try { vehicleMgr.cancelAutopilot(v, true); } catch (e) { /* noop */ }
  try { vehicleMgr.setCockpitView(v, true); } catch (e) { /* noop */ }
  try { vehicleMgr.setDoorOpen?.(v, -1, 0); vehicleMgr.setDoorOpen?.(v, 1, 0); } catch { /* ok */ }
  state.playerVehicle = null;
  state.lastExitVehicle = v.id;
  state.lastExitTimer = 8;
  noteCurrentCar(v);
  const door = resolveCinematicDoor(v, -1);
  const exitX = door.x;
  const exitZ = door.z;
  const exitY = door.y;
  const surfaceY = exitY - PLAYER_FOOT_CLEARANCE;
  state.playerPos.set(exitX, exitY, exitZ);
  state.playerVel.set(0, 0, 0);
  state.playerGrounded = exitY <= surfaceY + 0.25;
  city.resolveCircleCollision(state.playerPos, 0.7, 1.8);
  feel.coyoteTimer = 0;
  feel.jumpBufferTimer = 0;
  feel.wasJumpHeld = keys.has('Space') || touchState.ascend;
  camTransition = 0.25;
  charMgr.playerAvatar.root.position.copyFrom(state.playerPos);
  charMgr.playerAvatar.root.setEnabled(!state.firstPerson);
  try { charMgr.setFirstPersonVisible?.(state.firstPerson); } catch { /* rig not ready */ }
  resetAvatarNeutralPose();
  if (playDoor) audio.playCarDoor();
}

function beginExitCinematic(v) {
  const seat = resolveCinematicSeat(v);
  const door = resolveCinematicDoor(v, -1);
  // Release drive control immediately; cinematic owns the avatar until feet plant.
  v.driver = null;
  v.occupied = false;
  v.clickFlightTarget = null;
  try { vehicleMgr.cancelAutopilot(v, true); } catch (e) { /* noop */ }
  try { vehicleMgr.setCockpitView(v, true); } catch (e) { /* noop */ }
  state.playerVehicle = null;
  state.lastExitVehicle = v.id;
  state.lastExitTimer = 8;
  noteCurrentCar(v);
  state.playerVel.set(0, 0, 0);
  feel.onFootVx = 0;
  feel.onFootVz = 0;
  charMgr.playerAvatar.root.setEnabled(!state.firstPerson);
  try { charMgr.setFirstPersonVisible?.(state.firstPerson); } catch { /* ok */ }
  audio.playCarDoor();
  try { vehicleMgr.setDoorOpen?.(v, -1, 1); } catch { /* ok */ }
  state.vehicleCinematic = createExitCinematic(v, {
    x: door.x, y: door.y, z: door.z,
    seatX: seat.x, seatY: seat.y, seatZ: seat.z,
  });
  state.playerPos.set(seat.x, seat.y, seat.z);
  charMgr.playerAvatar.root.position.copyFrom(state.playerPos);
}

// Slice 5: occupied + speed<6 + 3m on-foot hijack path; owned-memory skips hotwire,
// new vehicles get a 1.2s hotwire progress bar in the interact prompt, cancellable by damage.
function vehicleFingerprint(v) {
  return v.id;
}

// ---- Owned-fleet (v3 save): stable uids + custom configs, v1/v2 migration-safe ----
// v1 saves: no `v` field, no ownedVehicles -> fleet stays [], starter null (defaults below hold).
// v2 saves: ownedVehicles = [numericId...] -> reconciled against vehicleMgr.vehicles at load,
//   unknown ids park in state.legacyOwnedIds and keep working through the legacy path.
// v3 saves: ownedFleet = [{uid,typeId,paintId,paintHex,hpPct}] validated field-by-field; any bad
//   entry drops, never fatal. Both rows are dual-written so a v3 client rolls back to v2 cleanly.
const STARTER_VEHICLE_OPTIONS = [
  { typeId: 'sky_coupe', paintId: 'paint-sakura', label: 'AERO-POTOMAC SPINNER · TIDAL BLOSSOM' },
  { typeId: 'coupe', paintId: 'paint-cyan', label: 'POTOMAC GT-99 · NEO-DC CYAN' },
  { typeId: 'ebike', paintId: 'paint-magenta', label: 'ANACOSTIA E-BIKE · K-STREET MAGENTA' },
  { typeId: 'escooter', paintId: 'paint-gold', label: 'VOLTA ZIP-SCOOT · CAPITOL GOLD' }
];
function fleetPaintById(paintId) {
  return (typeof CUSTOM_PAINTS !== 'undefined' ? CUSTOM_PAINTS : []).find((p) => p && p.id === paintId) || null;
}
function sanitizePaintHex(hex, fallback) {
  if (typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex)) return hex.toLowerCase();
  return fallback;
}
function hexToRgb01Local(hex) {
  const h = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
}
function sanitizeFleetEntry(e) {
  if (!e || typeof e !== 'object') return null;
  if (typeof e.uid !== 'string' || !e.uid) return null;
  if (typeof e.typeId !== 'string' || !e.typeId) return null;
  const paint = fleetPaintById(e.paintId) || fleetPaintById('paint-cyan');
  const paintHex = sanitizePaintHex(e.paintHex, paint ? paint.hex : '#22d3ee');
  const hpPct = Number.isFinite(Number(e.hpPct)) ? Math.max(0, Math.min(1, Number(e.hpPct))) : 1;
  return { uid: e.uid, typeId: e.typeId, paintId: paint ? paint.id : 'paint-cyan', paintHex, hpPct };
}
// Stable per-session uid for a live vehicle; parked/starter spawns get deterministic uids so
// reconciled v2 ids map onto the same uid across reloads (no dupes when spawn order is stable).
function ensureVehicleUid(v) {
  if (v.uid) return v.uid;
  v.uid = 'fleet-' + v.spec.id + '-' + v.id;
  return v.uid;
}
function fleetEntryForUid(uid) {
  return state.ownedFleet.find((e) => e.uid === uid) || null;
}
function isOwnedVehicle(v) {
  ensureVehicleUid(v);
  if (fleetEntryForUid(v.uid)) return true;
  if (state.ownedVehicles.includes(vehicleFingerprint(v))) return true; // v2 legacy row
  if (state.lastExitVehicle === v.id && state.lastExitTimer > 0) return true; // 8s re-enter window
  return false;
}
// Grants ownership with a custom config; idempotent per uid. Called from finishEnterVehicle
// (default config) and selectStarterVehicle / garage paint purchase (custom config).
function grantVehicleOwnership(v, custom = {}) {
  const uid = ensureVehicleUid(v);
  let entry = fleetEntryForUid(uid);
  if (!entry) {
    const paint = fleetPaintById(custom.paintId) || null;
    const base = {
      uid,
      typeId: v.spec.id,
      paintId: paint ? paint.id : (custom.paintId || 'stock'),
      paintHex: sanitizePaintHex(custom.paintHex || (paint && paint.hex), null),
      hpPct: Number.isFinite(v.maxHp) && v.maxHp > 0 ? Math.max(0, Math.min(1, v.hp / v.maxHp)) : 1
    };
    if (!base.paintHex) base.paintHex = null; // stock paint: no override applied
    entry = { uid: base.uid, typeId: base.typeId, paintId: base.paintId, paintHex: base.paintHex, hpPct: base.hpPct };
    state.ownedFleet.push(entry);
  } else {
    if (custom.paintId || custom.paintHex) {
      const paint = fleetPaintById(custom.paintId) || fleetPaintById(entry.paintId);
      entry.paintId = custom.paintId || entry.paintId;
      entry.paintHex = sanitizePaintHex(custom.paintHex || (paint && paint.hex), entry.paintHex);
    }
  }
  applyFleetCustomToVehicle(entry, v);
  if (!state.ownedVehicles.includes(vehicleFingerprint(v))) state.ownedVehicles.push(vehicleFingerprint(v));
  return entry;
}
// Applies a fleet entry's custom config onto a live vehicle (paint + hull). Stock paint skips.
function applyFleetCustomToVehicle(entry, v) {
  if (!entry || !v) return;
  try {
    if (entry.paintHex && v.bodyMat && v.bodyMat.diffuseColor && typeof v.bodyMat.diffuseColor.set === 'function') {
      const c = hexToRgb01Local(entry.paintHex);
      if (c) v.bodyMat.diffuseColor.set(c[0], c[1], c[2]);
    }
    if (Number.isFinite(entry.hpPct) && Number.isFinite(v.maxHp)) {
      v.hp = Math.max(1, Math.round(v.maxHp * Math.max(0, Math.min(1, entry.hpPct))));
      if (v.damageGlow && v.hp >= v.maxHp * 0.5) v.damageGlow.isVisible = false;
    }
  } catch { /* cosmetic only: never break entry/exit */ }
}
// Syncs live owned vehicles (hull wear) back into the fleet so saves capture current state.
function syncOwnedFleet() {
  try {
    for (const v of vehicleMgr.vehicles) {
      if (!v || v.driver !== 'player') continue;
      const entry = fleetEntryForUid(ensureVehicleUid(v));
      if (entry && Number.isFinite(v.maxHp) && v.maxHp > 0) {
        entry.hpPct = Math.max(0, Math.min(1, v.hp / v.maxHp));
      }
    }
  } catch { /* vehicleMgr not ready: save proceeds with last-synced fleet */ }
}
// Starter selection (phone-app/garage UI calls this; new games default to the Aero-Potomac Spinner).
// Marks the matching parked starter vehicle owned with its signature paint, no cash charged.
function selectStarterVehicle(typeId) {
  const opt = STARTER_VEHICLE_OPTIONS.find((o) => o.typeId === typeId) || STARTER_VEHICLE_OPTIONS[0];
  const paint = fleetPaintById(opt.paintId);
  let v = null;
  try {
    v = vehicleMgr.vehicles.find((c) => c && c.spec && c.spec.id === opt.typeId && !c.driver && c.ai === false) || null;
  } catch { v = null; }
  if (!v) return null;
  const entry = grantVehicleOwnership(v, { paintId: paint.id, paintHex: paint.hex });
  state.starterVehicleUid = entry.uid;
  saveProgress();
  return entry;
}
// ---- Starter fleet: active-starter get/set/switch + spawn-with-starter ----
function ownedVehicleById(vid) {
  return vehicleMgr.vehicles.find((v) => v && v.id === vid) || null;
}
function getStarterVehicle() {
  const s = ownedVehicleById(state.starterVehicleId);
  if (s && state.ownedVehicles.includes(vehicleFingerprint(s))) return s;
  return null;
}
function setStarterVehicle(v, silent = false) {
  if (!v || !state.ownedVehicles.includes(vehicleFingerprint(v))) {
    if (!silent) showBanner('OWN THAT RIDE FIRST (F TO ENTER IT) BEFORE SETTING IT AS STARTER', '#f97316', 2.4);
    return false;
  }
  state.starterVehicleId = vehicleFingerprint(v);
  noteCurrentCar(v);
  saveProgress();
  if (!silent) showBanner(`${v.spec.name.toUpperCase()} SET AS STARTER · SPAWNS WITH YOU`, '#22c55e', 2.6);
  try { audio.playCash?.(); } catch { /* cue is best-effort */ }
  return true;
}
function autoAdoptStarter() {
  // Preserve a saved selection; new games default to the Aero-Potomac Spinner.
  if (getStarterVehicle()) return;
  const preferred = findStarterCandidate(vehicleMgr.vehicles, 'sky_coupe');
  if (preferred) {
    if (!state.ownedVehicles.includes(vehicleFingerprint(preferred))) grantVehicleOwnership(preferred);
    if (setStarterVehicle(preferred, true)) {
      state.starterVehicleUid = ensureVehicleUid(preferred);
      saveProgress();
      return;
    }
  }
  const first = ownedVehicleById(state.ownedVehicles[0]);
  if (first) {
    state.starterVehicleId = vehicleFingerprint(first);
    state.starterVehicleUid = ensureVehicleUid(first);
    saveProgress();
  }
}
function placeVehicleNearPlayer(v, radius = 6) {
  if (!v) return null;
  if (state.playerVehicle === v) return v;
  const player = state.playerPos;
  const footprint = Math.hypot(v.spec.w, v.spec.l) * 0.5;
  const height = v.spec.h * 1.12 + 0.06;
  const anchor = new BABYLON.Vector3(player.x, player.y + 1.05, player.z);
  const parking = new BABYLON.Vector3();
  let heading = null;
  // Try behind the player first, then either side, staying within entry range.
  for (const offset of [0, 1, -1, 2, -2, 3, -3, 4]) {
    const a = state.playerYaw + offset * Math.PI / 4;
    const x = player.x - Math.sin(a) * radius;
    const z = player.z - Math.cos(a) * radius;
    if (x < WORLD_BOUNDS.minX + 6 || x > WORLD_BOUNDS.maxX - 6 ||
      z < WORLD_BOUNDS.minZ + 6 || z > WORLD_BOUNDS.maxZ - 6 || city.isWaterAt(x, z).inWater) continue;
    const floor = city.getSurfaceHeight(x, z, player.y, 0.55);
    if (Math.abs(floor - player.y) > 1.8) continue;
    parking.set(x, floor + (v.spec.canFly ? 0.85 : 0.2), z);
    if (city.resolveCircleCollision(parking, footprint, height)) continue;
    const occupied = vehicleMgr.vehicles.some((other) => other !== v &&
      Math.abs(other.pos.y - parking.y) < 2 &&
      Math.hypot(other.pos.x - x, other.pos.z - z) < footprint + Math.hypot(other.spec.w, other.spec.l) * 0.5);
    if (occupied) continue;
    const access = new BABYLON.Vector3(x, parking.y + 0.6, z);
    if (BABYLON.Vector3.DistanceSquared(access, city.raycastOcclusion(anchor, access, 0, false)) > 0.001) continue;
    heading = a;
    break;
  }
  if (heading === null) return null;
  v.pos.copyFrom(parking);
  v.rotY = heading;
  v.root.position.copyFrom(parking);
  v.root.rotation.set(0, heading, 0);
  v.speed = 0; v.vel.set(0, 0, 0); v.vy = 0;
  v.grounded = true; v.airborne = false; v.stuntTimer = 0;
  v.ai = false; v.occupied = false; v.driver = null; v.driverEntity = null;
  return v;
}

function placeStarterNearPlayer(radius = 6) {
  return placeVehicleNearPlayer(getStarterVehicle(), radius);
}
function dedupeStrings(list) { return [...new Set((list || []).filter((x) => typeof x === 'string'))]; }
// Persists a live vehicle's mod/paint state into vehicleCustom, then saves.
function persistVehicleCustom(v) {
  try {
    const key = typeof vehiclePersistKey === 'function' ? vehiclePersistKey(v) : vehicleFingerprint(v);
    if (typeof serializeGarageBlob === 'function') {
      state.vehicleCustom[key] = serializeGarageBlob(v);
      if (key !== String(v.id)) delete state.vehicleCustom[String(v.id)];
      return;
    }
  } catch { /* fall through to legacy fingerprint blob */ }
  state.vehicleCustom[vehicleFingerprint(v)] = {
    perf: { ...(v.mods?.perf || {}) },
    visual: { ...(v.mods?.visual || {}) },
    neonColor: v.neonColor ? v.neonColor.slice() : null,
    paint: [v.bodyMat.diffuseColor.r, v.bodyMat.diffuseColor.g, v.bodyMat.diffuseColor.b]
  };
  saveProgress();
}
// Purchase helper for garage-driven custom offers (perf mods + visual parts).
function tryBuyCustomAtGarage(v, offerId, paintRGB) {
  const cat = (PERF_MODS || []).find(m => m.id === offerId);
  const part = (CAR_VISUAL_PARTS || []).find(p => p.id === offerId);
  const entry = cat || part;
  if (!entry) return false;
  if (state.cash < entry.cost) { showBanner(`NEED ₡${entry.cost} — ${entry.name}`, '#f97316', 2.2); return true; }
  let r;
  if (cat) {
    r = vehicleMgr.buyPerfModOnVehicle(v, cat.id);
    if (!r.ok) { showBanner(r.reason.startsWith('requires') ? `NEEDS ${r.reason.split(':')[1]} FIRST` : 'ALREADY OWNED', '#f97316', 2.2); return true; }
    try { vehicleMgr.syncVehiclePerfStats?.(v); } catch { /* perf sync best-effort */ }
  } else {
    if (part.slot === 'spoiler' && v.spec.isMicro) { showBanner('NO SPOILERS ON MICRO RIDES', '#f97316', 2.2); return true; }
    r = vehicleMgr.buyVisualOnVehicle(v, part.id, paintRGB || null);
    if (!r.ok) { showBanner('ALREADY FITTED', '#f97316', 2.2); return true; }
  }
  addCash(-entry.cost);
  state.repairCostsPaid += entry.cost;
  persistVehicleCustom(v);
  try { audio.playCash?.(); } catch { /* cue is best-effort */ }
  showBanner(`${entry.name.toUpperCase()} FITTED (-₡${entry.cost})`, '#22c55e', 2.6);
  return true;
}

function tryEnterVehicle(v) {
  if (state.vehicleCinematic) return;
  const dist = Math.hypot(v.pos.x - state.playerPos.x, v.pos.z - state.playerPos.z);
  const occupied = v.driver === 'ai' || v.driver === 'police' || (v.occupied && v.driver);
  const speed = Math.abs(v.speed || 0);
  const wasPolice = !!v.spec.isPolice;
  const isMicro = !!v.spec.isMicro;

  if (occupied) {
    // On-foot hijack path: close, slow, outside the car — then cinematic.
    if (dist > 3) {
      showBanner('TOO FAR — GET WITHIN 3M TO HIJACK', '#f97316', 2.0);
      return;
    }
    if (speed >= 6) {
      showBanner('TOO FAST — WAIT FOR THE VEHICLE TO SLOW BELOW 6', '#f97316', 2.0);
      return;
    }
    if (isMicro) {
      // Step-on rides: keep instant jack (no door), still pay + heat.
      applyHijackRewards(v);
      if (v.driverEntity) {
        try { charMgr.ejectDriver(v.driverEntity, v); } catch { /* ok */ }
      }
      v.driver = null;
      v.occupied = false;
      v.driverEntity = null;
      finishEnterVehicle(v, wasPolice, true);
      return;
    }
    beginHijackCinematic(v, wasPolice);
    return;
  }

  const owned = isOwnedVehicle(v);
  if (!owned && !wasPolice) {
    // Empty unowned: hotwire progress (micros with hwDur<=0 skip straight in).
    const hwDur = v.spec.hotwireTime ?? 1.2;
    if (hwDur <= 0) {
      beginEnterCinematicOrFinish(v, wasPolice, false);
      return;
    }
    state.hotwire = { vid: v.id, t: 0, dur: hwDur };
    showBanner('HOTWIRING… HOLD STILL — DAMAGE CANCELS', '#facc15', 1.6);
    return;
  }
  beginEnterCinematicOrFinish(v, wasPolice, false);
}

function applyHijackRewards(v) {
  charMgr.alertCivilians(state.playerPos, 26, 'hijack');
  if (v.hasPassenger) {
    v.hasPassenger = false;
    try { charMgr.ejectPassenger(v, state.playerPos, state.time); } catch { /* ok */ }
  }
  state.playerStats.hijacks++;
  const jackPay = economyPayout(ECONOMY.jackPayout, 48);
  addCash(jackPay);
  audio.playCash();
  saveProgress();
  showBanner(`HIJACK! +₡${jackPay} · WITNESSES MAY TALK`, '#ef4444', 2.8);
}

function ensureHijackDriverEntity(v) {
  let ent = v.driverEntity;
  if (ent && ent.rig && ent.pos) return ent;
  try {
    ent = charMgr.spawnDriver(v);
    v.driverEntity = ent;
    return ent;
  } catch {
    return ent && ent.pos ? ent : null;
  }
}

function beginHijackCinematic(v, wasPolice) {
  cancelHotwireSilent();
  // Freeze the ride so the door/yank sequence isn't chasing traffic.
  v.ai = false;
  v.speed = 0;
  try { v.vel?.set?.(0, 0, 0); } catch { /* ok */ }
  feel.onFootVx = 0;
  feel.onFootVz = 0;
  state.playerVel.set(0, 0, 0);
  try { vehicleMgr.setDoorOpen?.(v, -1, 0); } catch { /* ok */ }
  audio.playCarDoor();
  const cin = createHijackCinematic(v, { wasPolice });
  cin.startX = state.playerPos.x;
  cin.startY = state.playerPos.y;
  cin.startZ = state.playerPos.z;
  state.vehicleCinematic = cin;
  showBanner('HIJACKING…', '#ef4444', 1.4);
}

function beginEnterCinematicOrFinish(v, wasPolice, wasOccupied) {
  if (v.spec.isMicro) {
    finishEnterVehicle(v, wasPolice, wasOccupied);
    return;
  }
  cancelHotwireSilent();
  feel.onFootVx = 0;
  feel.onFootVz = 0;
  state.playerVel.set(0, 0, 0);
  try { vehicleMgr.setDoorOpen?.(v, -1, 0); } catch { /* ok */ }
  audio.playCarDoor();
  const cin = createEnterCinematic(v, { wasPolice, wasOccupied });
  cin.startX = state.playerPos.x;
  cin.startY = state.playerPos.y;
  cin.startZ = state.playerPos.z;
  state.vehicleCinematic = cin;
}

function cancelHotwireSilent() {
  state.hotwire = null;
}

// Self-driving: ground cars route the road graph, flyers fly direct.
// Any manual drive input disengages (handled in the vehicle update).
function toggleWaypointAutopilot() {
  if (!state.started || state.mapOpen || state.paused || state.helpOpen || state.photoOpen) return;
  const v = state.playerVehicle;
  if (!v || v.spec.isMicro) {
    showBanner(v ? 'OPEN RIDES HAVE NO AUTOPILOT — TAKE A CAR OR SPINNER' : 'NO VEHICLE LINKED · PRESS F NEAR A CAR', '#94a3b8', 2.2);
    return;
  }
  if (v.autopilotRoute || (v.spec.canFly && v.autopilot)) {
    vehicleMgr.cancelAutopilot(v);
    showBanner('AUTOPILOT OFF — MANUAL CONTROL', '#94a3b8', 1.8);
    return;
  }
  const wp = getActiveWaypoint();
  if (!wp) {
    showBanner('NO WAYPOINT — SET ONE ON THE MAP (M)', '#f97316', 2.6);
    return;
  }
  const label = wp.label || 'WAYPOINT';
  const route = vehicleMgr.setAutopilotDestination(v, wp.x, wp.z, label);
  if (route) {
    showBanner(v.spec.canFly ? `AUTOPILOT ENGAGED → FLYING TO ${label}` : `AUTOPILOT ENGAGED → DRIVING TO ${label} · ANY INPUT DISENGAGES`, '#22d3ee', 3.2);
    audio.playUiClick?.();
  } else {
    showBanner('AUTOPILOT FAILED — NO ROAD ROUTE TO TARGET', '#ef4444', 2.6);
  }
}
function finishEnterVehicle(v, wasPolice = false, wasOccupied = false) {
  state.hotwire = null;
  state.vehicleCinematic = null;
  if (state.dialogueOpen) closeNpcDialogue(); // entering a ride ends street talk
  vehicleLook.yaw = 0;
  vehicleLook.pitch = 0;
  vehicleLook.idle = 0;
  feel.traversal = null;
  try { vehicleMgr.setDoorOpen?.(v, -1, 0); vehicleMgr.setDoorOpen?.(v, 1, 0); } catch { /* ok */ }
  v.driver = 'player';
  v.ai = false;
  v.occupied = true;
  v.driverEntity = null;
  state.playerVehicle = v;
  if (v.spec.canFly && !v.spec.allowDriveby && document.pointerLockElement === canvas) {
    document.exitPointerLock();
  }
  if (!isOwnedVehicle(v)) {
    grantVehicleOwnership(v);
    saveProgress();
  }
  noteCurrentCar(v);
  autoAdoptStarter();
  if (state.starterCarId === null || state.starterCarId === undefined) {
    state.starterCarId = v.id;
    showBanner(`${v.spec.name.toUpperCase()} DESIGNATED STARTER CAR — PRESS G AT A GARAGE TO SHOWCASE IT`, '#facc15', 4.0);
    saveProgress();
  }
  // Re-apply saved customs for this ride (fleet paint + mods + board finish).
  {
    const entry = fleetEntryForUid(ensureVehicleUid(v));
    if (entry) applyFleetCustomToVehicle(entry, v);
    const saved = state.vehicleCustom[vehicleFingerprint(v)];
    if (saved) {
      v.mods = { perf: { ...(saved.perf || {}) }, visual: { ...(saved.visual || {}) } };
      v.neonColor = saved.neonColor || null;
      if (Array.isArray(saved.paint) && v.bodyMat) v.bodyMat.diffuseColor.set(saved.paint[0], saved.paint[1], saved.paint[2]);
      try { vehicleMgr.applyCustomizationVisuals(v); } catch { /* cosmetic only */ }
    }
    const savedFinish = state.boardFinishes[v.spec?.id];
    if (savedFinish && v.spec?.isMicro && vehicleMgr.applyBoardFinish) {
      try {
        vehicleMgr.applyBoardFinish(v, {
          finish: (BOARD_FINISHES || []).find((x) => x.id === savedFinish.finishId) || null,
          rail: (BOARD_RAILS || []).find((x) => x.id === savedFinish.railId) || null,
          sticker: (BOARD_STICKERS || []).find((x) => x.id === savedFinish.stickerId) || null
        });
      } catch { /* cosmetic only */ }
    }
  }
  // Enclosed rides stream their cockpit interior on entry (close-range
  // streaming keeps it resident; micros are open rides and skip it).
  try { vehicleMgr.ensureCockpit(v); } catch (e) { /* cosmetic only */ }
  // Micro rides keep the avatar visible (standing on the rider mount); cars hide it.
  const isMicroRide = !!v.spec.isMicro;
  charMgr.playerAvatar.root.setEnabled(isMicroRide ? (!state.firstPerson) : false);
  try { charMgr.setFirstPersonVisible?.(state.firstPerson); } catch { /* rig not ready */ }
  if (isMicroRide && v.micro) v.micro.mountT = 0;
  audio.playCarDoor();
  advanceTutorial(1); // Slice 13: coach step 1 clears on first vehicle entry.
  if (v.spec.canFly) {
    showBanner(`${v.spec.name.toUpperCase()} · FLIGHT MODE [SPACE ↑ · Q ↓]`, '#22d3ee', 3.2);
  } else {
    showBanner(`${v.spec.name.toUpperCase()} · ${audio.getStation().name}`, '#38bdf8', 2.4);
  }
  // Carjacking only counts if a cop sees it or a witness phones it in.
  if (wasPolice || wasOccupied) charMgr.witnessCrime(state.playerPos.x, state.playerPos.z, wasPolice ? 'grandtheft' : 'hijack');
}

// Slice 5: damage cancels an in-progress hotwire (cinematic hijack is not cancelled by damage).
function cancelHotwire() {
  if (!state.hotwire) return;
  state.hotwire = null;
  showBanner('HOTWIRE INTERRUPTED — TAKE COVER AND RETRY', '#ef4444', 2.2);
}

function lerp3(ax, ay, az, bx, by, bz, t, out) {
  const k = smooth01(t);
  out.x = ax + (bx - ax) * k;
  out.y = ay + (by - ay) * k;
  out.z = az + (bz - az) * k;
  return out;
}

/** Foot plant beside a vehicle door — always drapes to city surface (pads/roads are not y≈0). */
function resolveCinematicDoor(v, side = -1) {
  const fromMgr = vehicleMgr.getDoorWorld?.(v, side);
  if (fromMgr) return fromMgr;
  const x = v.pos.x - Math.cos(v.rotY) * 2.2 * (side < 0 ? 1 : -1);
  const z = v.pos.z + Math.sin(v.rotY) * 2.2 * (side < 0 ? 1 : -1);
  const hint = Number.isFinite(v.pos?.y) ? v.pos.y : state.playerPos.y;
  const y = (city.getSurfaceHeight ? city.getSurfaceHeight(x, z, hint, 0.55) : hint) + PLAYER_FOOT_CLEARANCE;
  return { x, y, z };
}

/** Driver seat / hip mount — follows vehicle (terrain-draped); never hardcodes y≈0.15. */
function resolveCinematicSeat(v) {
  const fromMgr = vehicleMgr.getSeatWorld?.(v);
  if (fromMgr) return fromMgr;
  const hint = Number.isFinite(v.pos?.y) ? v.pos.y : state.playerPos.y;
  return {
    x: v.pos.x,
    y: hint + (v.spec?.h || 1.2) * 0.55,
    z: v.pos.z,
  };
}

/** Per-frame cinematic hijack / enter / exit. Returns true while active (locks foot control). */
function updateVehicleCinematic(dt) {
  const cin = state.vehicleCinematic;
  if (!cin) return false;
  const v = vehicleMgr.vehicles.find((car) => car.id === cin.vid);
  if (!v) {
    // Vehicle despawned mid-cin — drop lock cleanly.
    if (cin.ejected?._hijackRagdoll) {
      try { finishHijackRagdoll(cin.ejected, 'flee', 7); } catch { clearRagdoll(cin.ejected); }
    }
    state.vehicleCinematic = null;
    return false;
  }

  // Keep the target parked for the whole cin (AI already cleared on hijack start).
  if (cin.mode !== 'exit') {
    v.speed = 0;
    try { v.vel?.set?.(0, 0, 0); } catch { /* ok */ }
  }
  const step = stepVehicleCinematic(cin, dt);
  const door = resolveCinematicDoor(v, cin.doorSide);
  const seat = resolveCinematicSeat(v);
  const avatar = charMgr.playerAvatar;
  const showAvatar = !state.firstPerson;
  if (avatar?.root) avatar.root.setEnabled(showAvatar);

  if (cin.mode === 'exit') {
    try { vehicleMgr.setDoorOpen?.(v, -1, 1); } catch { /* ok */ }
    const fromX = cin.seatX ?? seat.x;
    const fromY = cin.seatY ?? seat.y;
    const fromZ = cin.seatZ ?? seat.z;
    if (cin.phase === CIN_PHASE.EXIT_DOOR) {
      state.playerPos.set(fromX, fromY, fromZ);
      poseExitVehicle(avatar, step.phaseT * 0.35, { doorSide: -1, rise: 0.4 });
    } else if (cin.phase === CIN_PHASE.EXIT_STEP || cin.phase === CIN_PHASE.DONE) {
      lerp3(fromX, fromY, fromZ, cin.exitX, cin.exitY, cin.exitZ, step.phaseT, state.playerPos);
      poseExitVehicle(avatar, 0.35 + step.phaseT * 0.65, { doorSide: -1, rise: 1 });
    }
    if (avatar?.root) {
      avatar.root.position.copyFrom(state.playerPos);
      avatar.root.rotation.y = v.rotY + Math.PI * 0.5;
    }
    if (step.done) {
      try { vehicleMgr.setDoorOpen?.(v, -1, 0); } catch { /* ok */ }
      state.playerPos.set(cin.exitX, cin.exitY, cin.exitZ);
      city.resolveCircleCollision(state.playerPos, 0.7, 1.8);
      state.playerGrounded = true;
      camTransition = 0.25;
      resetAvatarNeutralPose();
      if (avatar?.root) {
        avatar.root.position.copyFrom(state.playerPos);
        avatar.root.setEnabled(!state.firstPerson);
      }
      try { charMgr.setFirstPersonVisible?.(state.firstPerson); } catch { /* ok */ }
      state.vehicleCinematic = null;
    }
    return true;
  }

  // Enter / hijack shared door + seat path.
  if (cin.phase === CIN_PHASE.DOOR_OPEN) {
    try { vehicleMgr.setDoorOpen?.(v, -1, step.phaseT); } catch { /* ok */ }
    const approach = vehicleMgr.getDoorWorld?.(v, -1) || door;
    const sx = cin.startX ?? state.playerPos.x;
    const sy = cin.startY ?? state.playerPos.y;
    const sz = cin.startZ ?? state.playerPos.z;
    lerp3(sx, sy, sz, approach.x, Math.max(approach.y, door.y), approach.z, step.phaseT, state.playerPos);
    poseEnterVehicle(avatar, step.phaseT * 0.4, { doorSide: -1, seatBias: 0.2 });
  }

  if (cin.mode === 'hijack') {
    if (cin.phase === CIN_PHASE.YANK || (step.phaseChanged && cin.phase === CIN_PHASE.YANK)) {
      try { vehicleMgr.setDoorOpen?.(v, -1, 1); } catch { /* ok */ }
      if (!cin.rewardsApplied) {
        applyHijackRewards(v);
        cin.rewardsApplied = true;
      }
      if (!cin.yankDone) {
        const ent = ensureHijackDriverEntity(v);
        if (ent) {
          try { charMgr.ejectDriver(ent, v); } catch { /* ok */ }
          cin.ejected = ent;
          // Place at draped door foot before ragdoll impulse (never assume y≈0).
          ent.pos.set(door.x, door.y, door.z);
          try { ent.rig?.root?.position?.copyFrom?.(ent.pos); } catch { /* ok */ }
        }
        v.driver = null;
        v.occupied = false;
        v.driverEntity = null;
        cin.yankDone = true;
      }
      poseEnterVehicle(avatar, 0.35 + step.phaseT * 0.15, { doorSide: -1, seatBias: 0.25 });
    }
    if (cin.phase === CIN_PHASE.RAGDOLL) {
      try { vehicleMgr.setDoorOpen?.(v, -1, 1); } catch { /* ok */ }
      if (!cin.ragdollStarted && cin.ejected) {
        // Re-snap ejectee to current draped door before Verlet launch.
        const foot = resolveCinematicDoor(v, -1);
        cin.ejected.pos.set(foot.x, foot.y, foot.z);
        try { cin.ejected.rig?.root?.position?.copyFrom?.(cin.ejected.pos); } catch { /* ok */ }
        // state='down' so characters.js stepRagdollPhysics advances the Verlet body.
        applyHijackThrowRagdoll(cin.ejected, v, 17);
        cin.ragdollStarted = true;
      }
      poseEnterVehicle(avatar, 0.45, { doorSide: -1, seatBias: 0.3 });
      state.playerPos.set(door.x, door.y, door.z);
    }
  }

  if (cin.phase === CIN_PHASE.ENTER) {
    try { vehicleMgr.setDoorOpen?.(v, -1, 1 - step.phaseT * 0.35); } catch { /* ok */ }
    lerp3(door.x, door.y, door.z, seat.x, seat.y, seat.z, step.phaseT, state.playerPos);
    poseEnterVehicle(avatar, 0.45 + step.phaseT * 0.4, { doorSide: -1, seatBias: 0.85 });
  }
  if (cin.phase === CIN_PHASE.SIT) {
    try { vehicleMgr.setDoorOpen?.(v, -1, Math.max(0, 0.65 - step.phaseT)); } catch { /* ok */ }
    state.playerPos.set(seat.x, seat.y, seat.z);
    poseEnterVehicle(avatar, 0.85 + step.phaseT * 0.15, { doorSide: -1, seatBias: 1 });
  }

  if (avatar?.root) {
    avatar.root.position.copyFrom(state.playerPos);
    avatar.root.rotation.y = v.rotY;
  }

  if (step.done) {
    if (cin.ejected?._hijackRagdoll || cin.ejected?.ragdoll?.active) {
      try { finishHijackRagdoll(cin.ejected, 'cower', 6); } catch { /* ok */ }
    }
    const wasOcc = !!cin.wasOccupied;
    const wasPol = !!cin.wasPolice;
    state.vehicleCinematic = null;
    finishEnterVehicle(v, wasPol, wasOcc);
  }
  return true;
}

let mobileAutoAim = false;
let mobileAimLock = null;

function updateMobileAim() {
  mobileAimLock = null;
  if (mobileAutoAim && (!state.playerVehicle || state.playerVehicle.spec.allowDriveby)) {
    const origin = new BABYLON.Vector3(state.playerPos.x, state.playerPos.y + drivebyMuzzleHeight(state.playerVehicle), state.playerPos.z);
    const weapon = WEAPONS[state.weaponIdx];
    const range = Math.min(weapon.range, 48);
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
    if (mobileAimLock && !state.playerVehicle) {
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
function canUseWeapons() {
  return acceptsCanvasInput() && !document.hidden && !state.showcaseOpen &&
    state.flatlineTimer <= 0 && state.bustFreeze <= 0 &&
    (!ui.weaponWheel || ui.weaponWheel.classList.contains('hidden')) &&
    (!state.playerVehicle || state.playerVehicle.spec.allowDriveby);
}

function sweepShot(start, end, radius = 0) {
  const hit = city.sweepProjectile(start, end, radius);
  if (start.y >= radius && end.y < radius) {
    const t = (start.y - radius) / (start.y - end.y);
    if (!hit || t < hit.t) return { t, normalX: 0, normalY: 1, normalZ: 0 };
  }
  return hit;
}

function getCrosshairPoint(view, muzzle, weapon) {
  const { origin, direction } = view;
  let distance = weapon.range + BABYLON.Vector3.Distance(origin, muzzle);
  const end = origin.add(direction.scale(distance));
  const wall = sweepShot(origin, end);
  if (wall) distance *= wall.t;

  // Use the same hit volumes as projectile collision to select a depth on the sight line.
  let aimDistance = distance;
  let nearest = distance;
  function check(pos, height, radius) {
    const x = pos.x - origin.x, y = pos.y + height - origin.y, z = pos.z - origin.z;
    const along = x * direction.x + y * direction.y + z * direction.z;
    if (along <= 0 || along > distance) return;
    const offSq = (x - along * direction.x) ** 2 + (y - along * direction.y) ** 2 + (z - along * direction.z) ** 2;
    if (offSq >= radius * radius) return;
    const entry = along - Math.sqrt(radius * radius - offSq);
    if (entry >= nearest) return;
    nearest = entry;
    aimDistance = along;
  }
  const copRadius = 0.95 + ((weapon.size || 1) - 1) * 0.32;
  for (const cop of charMgr.cops) if (cop.active) check(cop.pos, 1.1, copRadius);
  for (const civilian of charMgr.civilians) if (civilian.state !== 'down') check(civilian.pos, 1.1, 1.55);
  for (const vehicle of vehicleMgr.vehicles) if (vehicle !== state.playerVehicle) check(vehicle.pos, 0.9, 2.4);
  for (const drone of charMgr.drones || []) if (drone.active) check(drone.pos, 0, 1.35);
  for (const drone of worldSys.drones) if (drone.active) check(drone.pos, 0, 2.2);
  for (const target of holoRange.targets) {
    if (target.state === 'active' || target.state === 'spawning') check(target.pos, 1.15, 1.12);
  }
  for (const target of firingRangeSys.targets) if (target.alive) check(target.pos, 1.1, 1.6);
  return origin.add(direction.scale(aimDistance));
}

// BUILD-11: manual reload (R on foot). Returns true when a reload starts.
function tryReload(silent = false) {
  const w = WEAPONS[state.weaponIdx];
  if (!canUseWeapons() || w.melee) return false;
  if (!startReload(w)) return false;
  const reloadMult = Math.max(0.55, getFoodBuffs().reload || 1);
  w.reloadT = (w.reloadT || w.reloadTime) / reloadMult;
  audio.playReload?.();
  playPlayerVoiceLine(audio, state.genderId, 'reload');
  if (!silent) showBanner(`RELOADING ${w.name}…`, '#38bdf8', Math.min(2.2, w.reloadT + 0.3));
  return true;
}

function fireWeapon() {
  if (!canUseWeapons() || state.fireCd > 0) return;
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
  noteMissionPhoto();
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
  const atkSpd = Math.max(0.55, getFoodBuffs().attackSpeed || 1);
  state.fireCd = (w.cooldown * (rideTune ? rideTune.cd * (1 + spdN * 0.30) : 1)) / atkSpd; // +30% cycle time at top speed on rides
  consumeShot(w);
  // Vietnam behavior: a near-dry tank coughs (weak sputter globs), and the
  // first trigger pull after a pause lights off with a fat ignition puff.
  let sputter = false;
  let ignition = false;
  if (w.napalm) {
    if (w.mag / w.magSize < 0.12 && Math.random() < 0.45) sputter = true;
    if (state.time - (w._napalmLastT ?? -99) > 1) ignition = true;
    w._napalmLastT = state.time;
  }
  // Firing cancels sprint (open-world-style interrupt)
  state.isSprinting = false;
  audio.playWeapon(state.weaponIdx);
  if (sputter) audio.playEmptyClick?.();
  playPlayerVoiceLine(audio, state.genderId, 'firing');
  if (funnyReady() && Math.random() < 0.12) {
    const bark = pickFunnyPlayerBark(3);
    if (bark) pushToast(bark, '#f87171');
  }
  let graceShot = false;
  if (!w.melee) {
    // Keep the last ten triggers. Each slot recovers 60 seconds after use.
    const shotTime = performance.now();
    const shots = state.recentShotTimes;
    graceShot = shots.length < 10 || shotTime - shots[0] >= 60_000;
    if (shots.length === 10) shots.shift();
    shots.push(shotTime);
  }
  if (!graceShot) {
    charMgr.witnessCrime(state.playerPos.x, state.playerPos.z, 'gunfire', w.melee ? 10 : 32);
    emitNoiseEvent(state.playerPos.x, state.playerPos.z, (w.melee ? 10 : 32) * (w.noiseMult ?? 1), 1, 'gunfire');
  }

  // Bodycam-style recoil: hard kick + lateral wander + sustained-fire climb,
  // spring recovery, viewmodel punch, roll tilt. Aim itself stays put.
  const foodFx = getFoodBuffs();
  const rMult = (rideTune ? rideTune.recoil : 1) * (foodFx.recoil || 1);
  const bloomFood = foodFx.bloom || 1;
  const adsK = (state.aiming && !w.melee && !ride) ? 0.62 : 1;
  const gap = state.time - feel.lastShotT;
  feel.spray = gap < 0.34 ? Math.min(1, feel.spray + 0.16) : Math.max(0, feel.spray - 0.5);
  feel.lastShotT = state.time;
  const kick = (w.recoil || 0.02) * rMult * adsK * (1 + feel.spray * 0.9);
  feel.recoilPitch = Math.min(0.30, feel.recoilPitch + kick);
  feel.recoilYaw = Math.max(-0.09, Math.min(0.09, feel.recoilYaw + (Math.random() * 2 - 1) * kick * 0.45));
  feel.rollKick += (Math.random() < 0.5 ? -1 : 1) * kick * 0.30;
  feel.chBloom = Math.min(1.2, feel.chBloom + (w.bloom || 0.35) * bloomFood * (ride ? (0.8 + spdN * 0.6) * rMult : 1));
  addTrauma((w.shake || 0.12) * (1 + feel.spray * 0.8));
  charMgr.triggerPlayerAttackAnim(!!w.melee, (w.recoil || 0.02) * 8 * (1 + feel.spray * 0.7));
  const dmgMult = foodFx.damage || 1;
  const shotDmg = w.damage * dmgMult;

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
          const res = holoRange.damageTarget(character.holoRef, shotDmg, forward.x, forward.z);
          if (res && !res.killed) {
            worldSys.spawnSparks(new BABYLON.Vector3(res.target.pos.x, res.target.pos.y + 1.1, res.target.pos.z), 'cyan', 5);
            triggerHitmarker(false);
          }
        }
        else if (isPolice) damageCop(character, shotDmg, forward.x, forward.z);
        else damageCivilian(character, shotDmg, forward.x, forward.z, true);
      }
      return;
    }
    const chest = new BABYLON.Vector3(state.playerPos.x, state.playerPos.y + 1.45, state.playerPos.z);
    const headingX = Math.sin(aimYaw);
    const headingZ = Math.cos(aimYaw);
    function inSwing(pos) {
      const dx = pos.x - chest.x, dz = pos.z - chest.z;
      const target = new BABYLON.Vector3(pos.x, pos.y + 1.1, pos.z);
      const dist = BABYLON.Vector3.Distance(chest, target);
      return dist < w.range && dx * headingX + dz * headingZ >= Math.hypot(dx, dz) * 0.5 &&
        !city.sweepProjectile(chest, target, 0);
    }
    for (const c of charMgr.civilians) {
      if (!inSwing(c.pos)) continue;
      const dx = c.pos.x - state.playerPos.x;
      const dz = c.pos.z - state.playerPos.z;
      const dist = Math.hypot(dx, dz);
      const nx = dist > 0.01 ? dx / dist : headingX;
      const nz = dist > 0.01 ? dz / dist : headingZ;
      if (c.state === 'down') impulseDeadBody(c, nx, nz, 13);
      else damageCivilian(c, shotDmg, nx, nz, true);
    }
    for (const cop of charMgr.cops) {
      const corpse = !cop.active && (cop.ragdoll?.active || (cop.hp || 0) <= 0);
      if ((!cop.active && !corpse) || !inSwing(cop.pos)) continue;
      const dx = cop.pos.x - state.playerPos.x;
      const dz = cop.pos.z - state.playerPos.z;
      const dist = Math.hypot(dx, dz);
      const nx = dist > 0.01 ? dx / dist : headingX;
      const nz = dist > 0.01 ? dz / dist : headingZ;
      if (corpse) impulseDeadBody(cop, nx, nz, 14);
      else damageCop(cop, shotDmg, nx, nz);
    }
    // BUILD-13: hologram targets take melee too (no wanted heat — training sim).
    for (const res of holoRange.damageMelee(state.playerPos, w.range, shotDmg, headingX, headingZ, inSwing)) {
      if (!res.killed) {
        worldSys.spawnSparks(new BABYLON.Vector3(res.target.pos.x, res.target.pos.y + 1.1, res.target.pos.z), 'cyan', 5);
        triggerHitmarker(false);
      }
    }
    return;
  }

  const muzzleH = ride ? drivebyMuzzleHeight(ride) : 1.45;
  const pos = ride?.pos || state.playerPos;
  const chest = new BABYLON.Vector3(pos.x, pos.y + muzzleH, pos.z);
  const muzzleOffset = new BABYLON.Vector3(Math.cos(aimYaw) * 0.28, -0.18, -Math.sin(aimYaw) * 0.28);
  const muzzleEnd = chest.add(muzzleOffset).add(forward.scale(0.55));
  const muzzlePos = city.raycastOcclusion(chest, muzzleEnd, 0.01, false);
  const view = camera.getForwardRay();
  const toSight = getCrosshairPoint(view, muzzlePos, w).subtract(muzzlePos);
  const shotDirection = BABYLON.Vector3.Dot(toSight, view.direction) > 0.01
    ? toSight.normalize() : forward;
  worldSys.spawnMuzzleFlash(muzzlePos, shotDirection, (w.napalm || state.weaponIdx === 3) ? 'fire' : 'cyan');

  const moveSpread = ride ? spdN * 0.035 : 0; // riding fast widens the cone slightly
  const adsSpread = adsSpreadMultiplier(state.aiming, !!state.playerVehicle) * (foodFx.bloom || 1); // ADS + food accuracy
  firingRangeSys.addShotsFired(1);
  const rangeShot = { scored: false, graceShot };
  const globSize = w.napalm ? (ignition ? 2.3 : sputter ? 0.7 : 1.4) : null;
  for (let p = 0; p < (sputter ? 2 : w.pellets); p++) {
    const dir = shotDirection.clone();
    dir.x += (Math.random() - 0.5) * (w.spread + moveSpread) * adsSpread;
    dir.y += (Math.random() - 0.5) * (w.spread + moveSpread) * adsSpread;
    dir.z += (Math.random() - 0.5) * (w.spread + moveSpread) * adsSpread;
    dir.normalize();
    const velocity = dir.scale(w.speed);
    if (sputter) velocity.scaleInPlace(0.4);
    if (ride) { // Carry the ride's speed along the shot without pulling it sideways.
      const rvx = (ride.vel && Number.isFinite(ride.vel.x)) ? ride.vel.x : Math.sin(ride.rotY) * ride.speed;
      const rvz = (ride.vel && Number.isFinite(ride.vel.z)) ? ride.vel.z : Math.cos(ride.rotY) * ride.speed;
      const boost = (rvx * dir.x + rvz * dir.z) * 0.5;
      velocity.addInPlace(dir.scale(Math.max(-w.speed * 0.5, boost)));
    }
    if (w.lob) velocity.y += 11;
    const color = w.rainbow ? PARTY_COLORS[p % PARTY_COLORS.length] : w.color;
    spawnProjectile(
      muzzlePos.clone(),
      velocity,
      shotDmg,
      color,
      'player',
      w.range / w.speed,
      w,
      rangeShot,
      globSize
    );
  }
}

// Napalm aftermath: soft additive flame billboards + embers + heat glow + smoke.
// No solid orange cones — crossed sprite sheets read as real fire from any angle.
const firePatches = [];
const scorchMarks = [];
let napalmMats = null;
let napalmFireTex = null;
let napalmSmokeTex = null;
let napalmLightPool = [];

function paintSoftBlob(ctx, w, h, stops) {
  const g = ctx.createRadialGradient(w * 0.5, h * 0.55, 0, w * 0.5, h * 0.5, w * 0.48);
  for (const [t, c] of stops) g.addColorStop(t, c);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function paintFlameTongue(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  // Tall soft teardrop: white core → yellow → orange → transparent edge.
  const g = ctx.createRadialGradient(w * 0.5, h * 0.72, w * 0.04, w * 0.5, h * 0.35, w * 0.42);
  g.addColorStop(0, 'rgba(255,255,240,1)');
  g.addColorStop(0.18, 'rgba(255,230,120,0.95)');
  g.addColorStop(0.42, 'rgba(255,140,30,0.75)');
  g.addColorStop(0.7, 'rgba(220,50,5,0.35)');
  g.addColorStop(1, 'rgba(40,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.08);
  ctx.bezierCurveTo(w * 0.78, h * 0.28, w * 0.92, h * 0.55, w * 0.72, h * 0.92);
  ctx.bezierCurveTo(w * 0.58, h * 0.99, w * 0.42, h * 0.99, w * 0.28, h * 0.92);
  ctx.bezierCurveTo(w * 0.08, h * 0.55, w * 0.22, h * 0.28, w * 0.5, h * 0.08);
  ctx.closePath();
  ctx.fill();
  // Hot core streak.
  const core = ctx.createLinearGradient(w * 0.5, h * 0.85, w * 0.5, h * 0.2);
  core.addColorStop(0, 'rgba(255,255,255,0.9)');
  core.addColorStop(0.45, 'rgba(255,210,80,0.45)');
  core.addColorStop(1, 'rgba(255,120,0,0)');
  ctx.fillStyle = core;
  ctx.fillRect(w * 0.42, h * 0.18, w * 0.16, h * 0.7);
}

function napalmTextures() {
  if (napalmFireTex && napalmSmokeTex) return;
  if (typeof BABYLON.DynamicTexture !== 'function') return;
  napalmFireTex = new BABYLON.DynamicTexture('napalm-flame-tex', { width: 128, height: 192 }, scene, false);
  paintFlameTongue(napalmFireTex.getContext(), 128, 192);
  napalmFireTex.hasAlpha = true;
  napalmFireTex.update();
  napalmSmokeTex = new BABYLON.DynamicTexture('napalm-smoke-tex', { width: 96, height: 96 }, scene, false);
  paintSoftBlob(napalmSmokeTex.getContext(), 96, 96, [
    [0, 'rgba(50,48,46,0.55)'],
    [0.45, 'rgba(30,28,28,0.28)'],
    [1, 'rgba(0,0,0,0)'],
  ]);
  napalmSmokeTex.hasAlpha = true;
  napalmSmokeTex.update();
}

function napalmMaterials() {
  if (napalmMats) return napalmMats;
  napalmTextures();
  const mk = (name, emis, alpha = 1, tex = null, additive = false) => {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = new BABYLON.Color3(0, 0, 0);
    m.emissiveColor = new BABYLON.Color3(...emis);
    m.disableLighting = true;
    m.backFaceCulling = false;
    m.alpha = alpha;
    if (tex) {
      m.diffuseTexture = tex;
      m.emissiveTexture = tex;
      m.opacityTexture = tex;
      m.diffuseTexture.hasAlpha = true;
      m.useAlphaFromDiffuseTexture = true;
    }
    if (additive) {
      try { m.alphaMode = BABYLON.Engine.ALPHA_ADD; } catch { /* older bundles */ }
    }
    m.disableDepthWrite = true;
    return m;
  };
  napalmMats = {
    flameA: mk('napalm-flame-a', [1.0, 0.55, 0.12], 0.95, napalmFireTex, true),
    flameB: mk('napalm-flame-b', [1.0, 0.35, 0.05], 0.85, napalmFireTex, true),
    core: mk('napalm-core-glow', [1.0, 0.95, 0.7], 0.9, null, true),
    ember: mk('napalm-ember', [1.0, 0.7, 0.2], 1, null, true),
    smoke: mk('napalm-smoke', [0.18, 0.17, 0.16], 0.45, napalmSmokeTex, false),
    glow: mk('napalm-glow', [1.0, 0.35, 0.05], 0.55, null, true),
    scorch: (() => {
      const m = new BABYLON.StandardMaterial('napalm-scorch', scene);
      m.diffuseColor = new BABYLON.Color3(0.04, 0.03, 0.02);
      m.emissiveColor = new BABYLON.Color3(0.02, 0.01, 0);
      m.alpha = 0.82;
      m.backFaceCulling = false;
      return m;
    })(),
  };
  return napalmMats;
}

function acquireNapalmLight(x, y, z) {
  let light = napalmLightPool.find((L) => !L._inUse);
  if (!light && napalmLightPool.length < 4 && typeof BABYLON.PointLight === 'function') {
    light = new BABYLON.PointLight('napalm-pl', new BABYLON.Vector3(x, y + 1.2, z), scene);
    light.diffuse = new BABYLON.Color3(1.0, 0.45, 0.12);
    light.specular = new BABYLON.Color3(0.4, 0.15, 0.05);
    light.range = 18;
    light.intensity = 0;
    napalmLightPool.push(light);
  }
  if (!light) return null;
  light._inUse = true;
  light.position.set(x, y + 1.4, z);
  light.intensity = 1.35;
  light.setEnabled(true);
  return light;
}

function releaseNapalmLight(light) {
  if (!light) return;
  light._inUse = false;
  light.intensity = 0;
  try { light.setEnabled(false); } catch { /* ok */ }
}

function buildFireVisual(mats, x, y, z, scale) {
  const root = new BABYLON.TransformNode('napalm-fire', scene);
  root.position.set(x, y, z);

  const tongues = [];
  // Crossed billboard pairs + a few offset tongues = volumetric flame read.
  for (let i = 0; i < 5; i++) {
    const plane = BABYLON.MeshBuilder.CreatePlane('napalm-tongue-' + i, {
      width: (1.1 + (i % 3) * 0.35) * scale,
      height: (2.2 + (i % 2) * 0.8) * scale,
    }, scene);
    plane.parent = root;
    plane.material = i % 2 === 0 ? mats.flameA : mats.flameB;
    plane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_Y;
    plane.position.set(
      (Math.random() - 0.5) * 0.55 * scale,
      (0.9 + Math.random() * 0.5) * scale,
      (Math.random() - 0.5) * 0.55 * scale
    );
    plane.rotation.z = (Math.random() - 0.5) * 0.25;
    plane.isPickable = false;
    tongues.push({ mesh: plane, phase: Math.random() * 6.28, baseY: plane.position.y, baseH: plane.scaling.y || 1 });
  }
  // Extra crossed fixed planes (not full billboard) for thickness when viewed edge-on.
  for (let i = 0; i < 2; i++) {
    const sheet = BABYLON.MeshBuilder.CreatePlane('napalm-sheet-' + i, {
      width: 2.0 * scale,
      height: 2.8 * scale,
    }, scene);
    sheet.parent = root;
    sheet.material = mats.flameB;
    sheet.position.set(0, 1.1 * scale, 0);
    sheet.rotation.y = i * Math.PI * 0.5 + 0.2;
    sheet.isPickable = false;
    tongues.push({ mesh: sheet, phase: i * 1.7, baseY: sheet.position.y, baseH: 1, sheet: true });
  }

  // White-hot core orb (tiny — sells heat without reading as a cone).
  const core = BABYLON.MeshBuilder.CreateSphere('napalm-core', { diameter: 0.55 * scale, segments: 6 }, scene);
  core.parent = root;
  core.position.y = 0.45 * scale;
  core.material = mats.core;
  core.isPickable = false;

  // Ground heat bloom.
  const glow = BABYLON.MeshBuilder.CreateDisc('napalm-glow', { radius: 2.2 * scale, tessellation: 20 }, scene);
  glow.parent = root;
  glow.rotation.x = Math.PI / 2;
  glow.position.y = 0.06;
  glow.material = mats.glow;
  glow.isPickable = false;

  // Embers that rise and die.
  const embers = [];
  for (let i = 0; i < 10; i++) {
    const e = BABYLON.MeshBuilder.CreateSphere('napalm-ember-' + i, { diameter: 0.08 + Math.random() * 0.1, segments: 4 }, scene);
    e.parent = root;
    e.material = mats.ember;
    e.position.set((Math.random() - 0.5) * 1.4 * scale, 0.2 + Math.random() * 0.6, (Math.random() - 0.5) * 1.4 * scale);
    e.isPickable = false;
    embers.push({
      mesh: e,
      vx: (Math.random() - 0.5) * 0.6,
      vy: 1.4 + Math.random() * 2.2,
      vz: (Math.random() - 0.5) * 0.6,
      life: 0.4 + Math.random() * 1.2,
      age: Math.random() * 1.2,
    });
  }

  // Soft smoke puffs (billboards drifting up).
  const smokes = [];
  for (let i = 0; i < 4; i++) {
    const s = BABYLON.MeshBuilder.CreatePlane('napalm-smk-' + i, { size: (1.6 + i * 0.35) * scale }, scene);
    s.parent = root;
    s.material = mats.smoke;
    s.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;
    s.position.set((Math.random() - 0.5) * 0.8, (1.8 + i * 0.55) * scale, (Math.random() - 0.5) * 0.8);
    s.isPickable = false;
    smokes.push({ mesh: s, phase: Math.random() * 6.28, baseY: s.position.y });
  }

  const scorch = BABYLON.MeshBuilder.CreateDisc('napalm-scorch', { radius: 2.6 * scale, tessellation: 18 }, scene);
  scorch.position.set(x, y + 0.04, z);
  scorch.rotation.x = Math.PI / 2;
  scorch.material = mats.scorch;
  scorch.isPickable = false;

  return { root, tongues, core, glow, embers, smokes, scorch, layers: tongues.map((t) => t.mesh) };
}

function disposeFireVisual(f) {
  try {
    releaseNapalmLight(f.light);
    f.root?.dispose(false, true);
    f.scorch && !f.scorchKept && f.scorch.dispose();
  } catch { /* already gone */ }
}

function igniteAt(pos, directDmg) {
  void directDmg;
  const mats = napalmMaterials();
  worldSys.spawnSparks(pos, 'fire', 14);
  const groundY = city.getSurfaceHeight(pos.x, pos.z, pos.y, 0.55) + 0.12;
  const gy = Math.min(pos.y, groundY);
  // Merge with a nearby living patch instead of stacking giant fires.
  for (const existing of firePatches) {
    const dx = existing.x - pos.x;
    const dz = existing.z - pos.z;
    if (dx * dx + dz * dz < 2.8 * 2.8) {
      existing.ttl = Math.min(10, existing.ttl + 2.2);
      existing.intensity = Math.min(1.6, (existing.intensity || 1) + 0.18);
      worldSys.spawnSparks(pos, 'fire', 6);
      return;
    }
  }
  if (firePatches.length >= 10) {
    const old = firePatches.shift();
    old.scorchKept = true;
    scorchMarks.push({ mesh: old.scorch, ttl: 22 });
    disposeFireVisual(old);
  }
  const scale = 0.75 + Math.random() * 0.35;
  const vis = buildFireVisual(mats, pos.x, gy, pos.z, scale);
  const light = acquireNapalmLight(pos.x, gy, pos.z);
  firePatches.push({
    ...vis,
    light,
    x: pos.x,
    z: pos.z,
    ground: gy,
    ttl: 6.5 + Math.random() * 1.5,
    acc: 0,
    seed: Math.random() * 6.28,
    intensity: 1,
    scale,
  });
  // Ignition whoosh particles.
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * Math.PI * 2;
    worldSys.spawnSparks(
      new BABYLON.Vector3(pos.x + Math.cos(a) * 0.4, gy + 0.4, pos.z + Math.sin(a) * 0.4),
      'fire',
      1
    );
  }
}
function burnPatchVictims(f, dmg) {
  const r2 = 3.4 * 3.4;
  for (const c of charMgr.civilians) {
    if (c.state === 'down') continue;
    const dx = c.pos.x - f.x;
    const dz = c.pos.z - f.z;
    if (dx * dx + dz * dz > r2 || Math.abs(c.pos.y - f.ground) > 3) continue;
    const len = Math.hypot(dx, dz) || 1;
    damageCivilian(c, dmg, dx / len, dz / len);
  }
  for (const cop of charMgr.cops) {
    if (!cop.active) continue;
    const dx = cop.pos.x - f.x;
    const dz = cop.pos.z - f.z;
    if (dx * dx + dz * dz > r2 || Math.abs(cop.pos.y - f.ground) > 3) continue;
    const len = Math.hypot(dx, dz) || 1;
    damageCop(cop, dmg, dx / len, dz / len);
  }
  for (const v of vehicleMgr.vehicles) {
    const dx = v.pos.x - f.x;
    const dz = v.pos.z - f.z;
    if (dx * dx + dz * dz > r2 + 2 || Math.abs(v.pos.y - f.ground) > 3.5) continue;
    damageVehicle(v, dmg, 'fire');
  }
  const pdx = state.playerPos.x - f.x;
  const pdz = state.playerPos.z - f.z;
  if (pdx * pdx + pdz * pdz < r2 && Math.abs(state.playerPos.y - f.ground) < 3) {
    damagePlayer(dmg * 1.2);
  }
}
function tickFirePatches(dt) {
  const t = state.time;
  for (let i = firePatches.length - 1; i >= 0; i--) {
    const f = firePatches[i];
    f.ttl -= dt;
    const life = Math.max(0, Math.min(1, f.ttl / 6.5));
    const punch = (f.intensity || 1) * (0.55 + 0.45 * life);
    // Tongue flicker — stretch, sway, pulse alpha via emissive.
    for (let li = 0; li < f.tongues.length; li++) {
      const tongue = f.tongues[li];
      const ph = f.seed + tongue.phase + li;
      const flicker = 0.72 + Math.abs(Math.sin(t * (11 + li * 1.7) + ph)) * 0.55;
      const sway = Math.sin(t * (3.2 + li * 0.4) + ph) * 0.18;
      tongue.mesh.scaling.y = flicker * punch;
      tongue.mesh.scaling.x = (0.85 + Math.sin(t * 6.5 + ph) * 0.2) * punch;
      tongue.mesh.position.y = tongue.baseY * (0.85 + flicker * 0.2);
      if (!tongue.sheet) tongue.mesh.rotation.z = sway;
      else tongue.mesh.rotation.y += dt * (0.35 + li * 0.15);
    }
    if (f.core) {
      const beat = 0.85 + Math.sin(t * 14 + f.seed) * 0.25;
      f.core.scaling.setAll(beat * punch);
      f.core.position.y = 0.35 * f.scale + Math.sin(t * 9 + f.seed) * 0.08;
    }
    if (f.glow) {
      const g = 0.9 + Math.sin(t * 7 + f.seed) * 0.15;
      f.glow.scaling.set(g * punch, 1, g * punch);
      if (f.glow.material?.emissiveColor) {
        f.glow.material.emissiveColor.set(1.0 * punch, 0.32 * punch, 0.04 * punch);
      }
    }
    if (f.light) {
      f.light.intensity = (1.0 + Math.sin(t * 16 + f.seed) * 0.35) * punch;
      f.light.position.y = f.ground + 1.2 + Math.sin(t * 8) * 0.15;
    }
    // Embers rise and recycle.
    for (const e of f.embers) {
      e.age += dt;
      if (e.age >= e.life) {
        e.age = 0;
        e.mesh.position.set((Math.random() - 0.5) * 1.2 * f.scale, 0.15, (Math.random() - 0.5) * 1.2 * f.scale);
        e.vy = 1.5 + Math.random() * 2.4;
        continue;
      }
      const u = e.age / e.life;
      e.mesh.position.x += e.vx * dt;
      e.mesh.position.y += e.vy * dt;
      e.mesh.position.z += e.vz * dt;
      e.mesh.scaling.setAll(Math.max(0.05, (1 - u) * punch));
      e.mesh.setEnabled(u < 0.95 && life > 0.08);
    }
    for (const s of f.smokes) {
      s.mesh.position.y = s.baseY + (1 - life) * 2.5 + Math.sin(t * 1.4 + s.phase) * 0.15;
      s.mesh.rotation.z = Math.sin(t * 0.7 + s.phase) * 0.2;
      const grow = 1 + (1 - life) * 1.4;
      s.mesh.scaling.setAll(grow);
      if (s.mesh.material) s.mesh.material.alpha = 0.18 + life * 0.28;
    }
    f.acc += dt;
    if (f.acc >= 0.45) {
      const dmg = 9 * f.acc * (f.intensity || 1);
      f.acc = 0;
      burnPatchVictims(f, dmg);
    }
    if (f.ttl <= 0) {
      f.scorchKept = true;
      scorchMarks.push({ mesh: f.scorch, ttl: 24 });
      disposeFireVisual(f);
      firePatches.splice(i, 1);
    }
  }
  for (let i = scorchMarks.length - 1; i >= 0; i--) {
    const s = scorchMarks[i];
    s.ttl -= dt;
    if (s.ttl < 5) {
      const k = Math.max(0.01, s.ttl / 5);
      s.mesh.scaling.set(k, 1, k);
    }
    if (s.ttl <= 0) {
      try { s.mesh.dispose(); } catch { /* already gone */ }
      scorchMarks.splice(i, 1);
    }
  }
}

function spawnProjectile(pos, vel, damage, color, owner, life, effect = null, rangeShot = null, sizeOverride = null) {
  const m = getProjSrc(color).createInstance('p');
  m.position.copyFrom(pos);
  m.isPickable = false;
  const size = sizeOverride ?? effect?.size ?? 1;
  // BUILD-11: elongated tracer bolt along local +Z (oriented to velocity per-frame).
  m.scaling.set(size * 0.55, size * 0.55, size * 2.6);
  projectiles.push({
    mesh: m, pos: pos.clone(), vel, damage, owner, life, effect, size, age: 0, rangeShot,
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
    state.playerStats.kills++;
    noteMissionKill(d.pos.x, d.pos.z);
    if (state.playerStats.kills % 2 === 0) playPlayerVoiceLine(audio, state.genderId, 'kill');
    addCash(250);
    showBanner('METRO-SEC PURSUIT DRONE DESTROYED! +₡250', '#facc15', 3.0);
    bumpWanted();
    saveProgress();
  }
}

function damageVehicle(v, dmg, cause = 'impact') {
  if (!v) return;
  routeVehicleDamage(v, dmg, cause);
  if (dmg <= 0) return true;
  v.hp = Math.max(0, v.hp - dmg);
  if (v.hp <= 0) {
    const boomX = v.pos.x, boomZ = v.pos.z; // capture before the clean respawn below
    worldSys.spawnExplosion(v.pos, 1.6);
    worldSys.spawnVehicleWreck(v);
    audio.playExplosion();
    const dist = BABYLON.Vector3.Distance(v.pos, state.playerPos);
    addTrauma(Math.max(0.25, Math.min(0.85, 1.1 - dist / 45)));
    const ejected = v === state.playerVehicle;
    if (ejected) toggleVehicle();
    // Reset destroyed car cleanly onto an avenue / sky lane with full hull so traffic stays rich
    v.hp = v.maxHp;
    v.speed = 0;
    v.vel.set(0, 0, 0);
    v.vy = 0;
    v.boost = 1;
    const respawnY = v.spec.canFly ? (v.driver ? (v.cruiseY || 24) : 0.85) : 0.2;
    v.pos.set(124, respawnY, -38 + (Math.random() - 0.5) * 30);
    v.root.position.copyFrom(v.pos);
    // Reset the live vehicle before damage can respawn the player and recall their ride.
    if (ejected) {
      showBanner('VEHICLE DESTROYED! EJECTED FROM WRECK', '#ef4444', 3.2);
      damagePlayer(38);
    }
    // Blowing up a ride only counts if witnessed or phoned in.
    charMgr.witnessCrime(boomX, boomZ, 'mayhem');
  }
  return true;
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

/** Shoot/melee a corpse — blood + hitmarker + ragdoll impulse, no cash/heat. */
function impulseDeadBody(entity, dirX, dirZ, force = 11, hitPos = null) {
  const hx = hitPos?.x ?? entity.pos.x;
  const hy = hitPos?.y ?? (entity.pos.y + 0.45);
  const hz = hitPos?.z ?? entity.pos.z;
  charMgr.impulseCorpse(entity, dirX, dirZ, force, hy, hx, hz);
  worldSys.spawnBloodBurst(new BABYLON.Vector3(hx, hy, hz), dirX, dirZ, 0.85);
  worldSys.spawnSparks(new BABYLON.Vector3(hx, hy, hz), 'fire', 3);
  state.bloodDecalCount += 1;
  triggerHitmarker(false);
  audio.playFleshHit?.(false);
}

function damageCivilian(c, dmg, dirX = 0, dirZ = 0, melee = false) {
  if (c.state === 'down') {
    impulseDeadBody(c, dirX, dirZ, 10 + Math.min(8, dmg * 0.12));
    return;
  }
  // Civilian health is 45. Use a stable per-person punch count and preserve
  // the existing health and damage for firearms and other forms of impact.
  const hitsToKill = 2 + (c.voiceSeed % 3);
  c.hp -= melee ? Math.ceil(45 / hitsToKill) : dmg;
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
    charMgr.beginRagdoll(c, dirX, dirZ, 16);
    state.activeRagdolls += 1;
    dropCivilianCash(c.pos.x, c.pos.y, c.pos.z, 35 + Math.floor(Math.random() * 55));
    dropCivilianFood(c, c.pos.x, c.pos.y, c.pos.z);
    addTrauma(0.28);
    // Murder only counts if a cop sees it or a witness phones it in.
    charMgr.witnessCrime(c.pos.x, c.pos.z, 'murder');
    state.playerStats.kills++;
    noteMissionKill(c.pos.x, c.pos.z);
    if (state.playerStats.kills % 2 === 0) playPlayerVoiceLine(audio, state.genderId, 'kill');
    saveProgress();
  } else {
    if (melee) charMgr.knockDownCivilian(c, dirX, dirZ, state.time);
    addTrauma(0.1);
  }
}

function damageCop(cop, dmg, dirX = 0, dirZ = 0) {
  if (!cop.active && (cop.ragdoll?.active || (cop.hp || 0) <= 0)) {
    impulseDeadBody(cop, dirX, dirZ, 11 + Math.min(8, dmg * 0.12));
    return;
  }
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
    charMgr.beginRagdoll(cop, dirX, dirZ, 15);
    worldSys.spawnSparks(new BABYLON.Vector3(cop.pos.x, cop.pos.y + 1.1, cop.pos.z), 'fire', 11);
    worldSys.spawnBloodDecal(cop.pos.x, cop.pos.z, 1.35);
    state.playerStats.kills++;
    noteMissionKill(cop.pos.x, cop.pos.z);
    if (state.playerStats.kills % 2 === 0) playPlayerVoiceLine(audio, state.genderId, 'kill');
    state.activeRagdolls += 1;
    addCash(120);
    audio.playCash();
    addTrauma(0.38);
    // Cop-killing only counts if another cop sees it or a witness phones it in.
    charMgr.witnessCrime(cop.pos.x, cop.pos.z, 'copkill');
    saveProgress();
  } else {
    addTrauma(0.12);
  }
}

const PED_NAMES_2847 = [
  'Kira Vance', 'Marcus Thorne', 'Elena Rostova', 'Devon Locke', 'Sora Takahashi',
  'Tariq Mercer', 'Nadia Kestrel', 'Julian Park', 'Zara Reyes', 'Cole Halcyon'
];
const PED_LINES_2847 = [
  'Careful near K Street — Metro-Sec drones scan every envoy badge twice.',
  'Heard LuckyStarShip420 cleared the Oort relay last cycle.',
  'Wait till you see Tidal Basin after sunset — those bio-blossoms glow.',
  'If heat spikes, hit a Pay \'n\' Cloak bay before the interceptors box you in.',
  'Word is the November 2026 loophole still holds up in District court.'
];
let activeDialogueTarget = null;
let activeDialogueIdx = 0;

function findTalkableCivilian(maxDist = 4.5) {
  if (state.playerVehicle || !charMgr?.civilians?.length) return null;
  let best = null;
  let bestD = maxDist;
  for (let i = 0; i < charMgr.civilians.length; i++) {
    const c = charMgr.civilians[i];
    if (!c || c.state === 'down' || c.state === 'flee' || c.state === 'fight' || c.state === 'cower' || c.state === 'calling') continue;
    const d = Math.hypot(c.pos.x - state.playerPos.x, c.pos.z - state.playerPos.z);
    if (d < bestD) { bestD = d; best = { civ: c, idx: i, dist: d }; }
  }
  return best;
}

function closeNpcDialogue() {
  // Release the street-talk freeze so the civilian resumes walking.
  try { if (activeDialogueTarget?.civ) activeDialogueTarget.civ.talkHold = false; } catch { /* civ gone */ }
  state.dialogueOpen = false;
  state.activeNpcName = '';
  activeDialogueTarget = null;
  activeDialogueIdx = 0;
  civTalkSession = null;
  try { ui.npcDialogue?.classList.add('hidden'); } catch { /* panel not ready */ }
}

// ---- Civilian street talk: 10k-line Yes/No engine (lazy-loaded on first talk) ----
let civTalkEngine = null;
let civTalkBank = null;
let civTalkDataById = null;
let civTalkLoading = false;
let civTalkWired = false;
let civTalkSession = null; // { kind: 'chat'|'canvass', session, entry, persona, name, done, voter, side, civKey }
const canvassedCivs = new Set(); // civilian keys already pitched (no farming)

// ---- Canvass talk-hook helpers (bridge between the step engine and panel) ----
function civCanvassKey(hit) {
  return 'canvass:' + (hit && Number.isFinite(hit.idx) ? hit.idx : -1);
}
function hasCivilianCanvassed(key) {
  return canvassedCivs.has(key);
}
function markCivilianCanvassed(key) {
  canvassedCivs.add(key);
  if (canvassedCivs.size > 400) {
    const oldest = canvassedCivs.values().next().value;
    canvassedCivs.delete(oldest);
  }
}
function getActiveCanvassStep() {
  if (state.activeMissionIdx < 0) return null;
  const m = MISSIONS[state.activeMissionIdx];
  if (!m || m.id !== 'g10') return null;
  const step = m.steps[state.missionStep];
  if (!step || step.type !== 'canvass') return null;
  const need = Math.max(1, step.need || 2);
  const have = Math.max(0, state.gigCanvassConvinced);
  return { step, need, have, side: state.canvassSide };
}
function isCanvassQuotaMet(step) {
  return !step || step.have >= step.need;
}
function recordCanvassResult({ convinced, side }) {
  if (convinced && (side === 'orange' || side === 'green')) {
    state.canvassVotes[side] = Math.max(0, (state.canvassVotes[side] | 0) + 1);
    state.gigCanvassConvinced = Math.max(0, state.gigCanvassConvinced + 1);
  }
}
let civTalkSeen = [];

async function ensureCivTalk() {
  if (civTalkEngine && civTalkBank && civTalkDataById) return true;
  if (civTalkLoading) return false;
  civTalkLoading = true;
  try {
    const [engine, bank, data] = await Promise.all([
      import('./civilian-talk.js'),
      import('./civilian-talk-bank.js'),
      import('../_stream/gravegain3dD/civilian-talk-10k.js'),
    ]);
    civTalkEngine = engine;
    civTalkBank = bank;
    civTalkDataById = new Map(data.CIVILIAN_TALK_10K.map((e) => [e.id, e]));
    if (!civTalkWired && ui.npcYes && ui.npcNo && ui.npcLeave) {
      ui.npcYes.addEventListener('click', () => answerCivTalk(true));
      ui.npcNo.addEventListener('click', () => answerCivTalk(false));
      ui.npcLeave.addEventListener('click', () => closeNpcDialogue());
      civTalkWired = true;
    }
    return true;
  } catch { return false; }
  finally { civTalkLoading = false; }
}

function ensureDialogueWired() {
  // Giver posts must answer on a fresh boot, before the lazy chat engine loads.
  if (civTalkWired || !ui.npcYes || !ui.npcNo || !ui.npcLeave) return;
  ui.npcYes.addEventListener('click', () => answerCivTalk(true));
  ui.npcNo.addEventListener('click', () => answerCivTalk(false));
  ui.npcLeave.addEventListener('click', () => closeNpcDialogue());
  civTalkWired = true;
}
function renderCivTalk(name, personaLabel, text, mode) {
  if (!ui.npcDialogue) return;
  ensureDialogueWired();
  ui.npcDialogueName.textContent = String(name || '—').toUpperCase();
  ui.npcDialoguePersona.textContent = String(personaLabel || '');
  ui.npcDialogueText.textContent = String(text || '');
  const choose = mode === 'choose';
  ui.npcYes.classList.toggle('hidden', !choose);
  ui.npcNo.classList.toggle('hidden', !choose);
  ui.npcLeave.classList.toggle('hidden', choose);
  ui.npcDialogue.classList.remove('hidden');
}

function openCivTalk(hit, name) {
  renderCivTalk(name, '…', 'Tuning their Grid implant…', 'leave');
  ensureFunnyLines().then((c) => { if (c?.npc) mergeFunnyNpcInto(NPC_LINES); }).catch(() => {});
  ensureCivTalk().then((ok) => {
    if (!state.dialogueOpen || activeDialogueTarget !== hit) return;
    if (!ok || !civTalkEngine || !civTalkBank) {
      // Offline fallback: legacy one-liner, no choices.
      const line = PED_LINES_2847[hit.idx % PED_LINES_2847.length];
      renderCivTalk(name, 'LOCAL', `"${line}"`, 'leave');
      return;
    }
    if (civTalkSeen.length > 4000) civTalkSeen = [];
    const persona = civTalkBank.PERSONAS[hit.idx % civTalkBank.PERSONAS.length];
    const entry = civTalkEngine.pickOpener(civTalkSeen, persona.id, null);
    civTalkSeen.push(entry.id);
    civTalkSession = {
      kind: 'chat',
      session: civTalkEngine.createTalkSession(entry.id),
      entry, persona, name, done: false,
      yesCount: 0, noCount: 0, lastAgreed: false, giftGiven: false,
    };
    // ~40% of openers layer in a spicy line from the funny-talk bank.
    let openerText = entry.text;
    if (funnyReady() && Math.random() < 0.4) {
      const alt = pickFunnyTalkOpener(hit.idx);
      if (alt) openerText = `${alt}\n\n${entry.text}`;
    }
    renderCivTalk(name, persona.label, openerText, 'choose');
  });
}

function answerCivTalk(agreed) {
  if (!civTalkSession || civTalkSession.done) return;
  if (civTalkSession.kind === 'canvass') { answerCanvass(agreed); return; }
  if (civTalkSession.kind === 'quest') { answerQuestOffer(agreed); return; }
  if (!civTalkEngine) return;
  const res = civTalkEngine.replyTo(civTalkSession.session, civTalkSeen, agreed);
  civTalkSession.session = res.session;
  if (agreed) civTalkSession.yesCount += 1; else civTalkSession.noCount += 1;
  civTalkSession.lastAgreed = agreed;
  if (res.replyId) civTalkSeen.push(res.replyId);
  const mood = res.emotion ? res.emotion.replace(/-/g, ' ').toUpperCase() : null;
  const stance = agreed ? 'YES' : 'NO';
  let text = mood
    ? `[${stance} · ${mood}]\n${res.replyText}`
    : res.replyText;
  const personaLabel = mood
    ? `${civTalkSession.persona.label} · ${mood}`
    : civTalkSession.persona.label;
  if (!res.done && res.nextEntryId) {
    const next = civTalkDataById.get(res.nextEntryId);
    civTalkSeen.push(res.nextEntryId);
    if (next) {
      civTalkSession.entry = next;
      text += `\n\n${civTalkSession.name.toUpperCase()} ADDS: "${next.text}"`;
      renderCivTalk(civTalkSession.name, personaLabel, text, 'choose');
      return;
    }
  }
  civTalkSession.done = true;
  renderCivTalk(civTalkSession.name, personaLabel, text, 'leave');
  awardCivicGift(civTalkSession);
}

function awardCivicGift(talk) {
  if (!talk || talk.giftGiven) return;
  talk.giftGiven = true;
  let gift = null;
  try {
    gift = decideGift({
      yesCount: talk.yesCount | 0,
      noCount: talk.noCount | 0,
      endedAgreed: talk.lastAgreed === true,
      personaId: talk.persona?.id || null,
    });
  } catch { return; }
  if (!gift) return;
  if (gift.kind === 'food') {
    if (!addFood(state.hypercube, gift.foodId, 1)) return;
    const food = FOOD_BY_ID[gift.foodId];
    showBanner(`${food?.emoji || '🍲'} CIVIC GIFT · ${food?.name || gift.foodId} — ${gift.line}`, '#4ade80', 3.2);
    refreshHypercubePanel();
  } else if (gift.kind === 'cash') {
    addCash(gift.amount);
    try { audio.playCash?.(); } catch { /* cue is best-effort */ }
    showBanner(`+₡${gift.amount} CIVIC GIFT — ${gift.line}`, '#4ade80', 3.2);
  } else {
    return;
  }
  saveProgress();
}

// Canvass talk-hook: active canvass step + quota unmet + civilian not yet
// canvassed -> canvass encounter. Anything else -> normal chat (return false).
function tryOpenCanvassEncounter(hit, name) {
  const step = (typeof getActiveCanvassStep === 'function') ? getActiveCanvassStep() : null;
  if (!step || isCanvassQuotaMet(step)) return false; // quota met -> normal chat
  const key = civCanvassKey(hit);
  if (hasCivilianCanvassed(key)) return false; // already pitched -> normal chat
  openCanvassEncounter(hit, name, step);
  return true;
}

function openCanvassEncounter(hit, name, step) {
  const side = step.side === 'orange' || step.side === 'green' ? step.side : assignSide(state.canvassVotes);
  const { voter } = Array.isArray(canvassVoters5k) && canvassVoters5k.length
    ? pickVoterFrom(canvassVoters5k, hit.idx)
    : pickVoter(hit.idx);
  civTalkSession = {
    kind: 'canvass', session: null, entry: null,
    persona: { label: 'CANVASS · ' + CANVASS.sides[side].party.toUpperCase() },
    name, done: false, voter, side, civKey: civCanvassKey(hit),
  };
  // encounterText = belief paragraph + `Tout the X plan? [YES] · Smear Y? [NO]`
  renderCivTalk(name, civTalkSession.persona.label, encounterText(voter, side), 'choose');
}

function answerCanvass(agreed) {
  const s = civTalkSession;
  if (!s || s.kind !== 'canvass' || s.done) return;
  const { convinced, pay, reply } = resolveVoter(s.voter, s.side, agreed);
  addCash(pay);
  try { audio.playCash?.(); } catch { /* cue is best-effort */ }
  markCivilianCanvassed(s.civKey); // no farming: each civilian pitched once
  recordCanvassResult({ convinced, side: s.side });
  s.done = true;
  const tag = convinced ? 'VOTE FLIPPED' : 'NOT MOVED';
  renderCivTalk(s.name, s.persona.label, `${reply}\n\n[${tag} · +₡${pay} · ${tallyText(state.canvassVotes)}]`, 'leave');
  saveProgress();
}

function tryTalkPedestrian() {
  if (state.playerVehicle) return false;
  if (state.dialogueOpen) {
    // E while talking = leave the conversation.
    closeNpcDialogue();
    return true;
  }
  // Dynamic side-quest giver posts take priority over street chat.
  const post = nearestQuestPost(4.5);
  if (post) {
    openQuestOffer(post);
    return true;
  }
  const hit = findTalkableCivilian(4.5);
  if (!hit) return false;
  const name = PED_NAMES_2847[hit.idx % PED_NAMES_2847.length];
  activeDialogueTarget = hit;
  activeDialogueIdx = 0;
  state.dialogueOpen = true;
  state.activeNpcName = name;
  state.isSprinting = false;
  // Freeze the civilian mid-step: plant feet and face the player for the chat.
  try {
    hit.civ.talkHold = true;
    hit.civ.rotY = Math.atan2(state.playerPos.x - hit.civ.pos.x, state.playerPos.z - hit.civ.pos.z);
  } catch { /* civ rig not ready */ }
  // Free the mouse so the player can click YES / NO / LEAVE.
  if (document.pointerLockElement === canvas) { try { document.exitPointerLock(); } catch { /* ignore */ } }
  releaseGameplayInputs();
  if (tryOpenCanvassEncounter(hit, name)) return true;
  openCivTalk(hit, name);
  return true;
}

function damagePlayer(dmg) {
  if ((window.frameElement?.id === "game-frame" && window.parent.GGGTestCheats?.isGodMode(window))) return;
  if (state.flatlineTimer > 0 || !Number.isFinite(dmg) || dmg <= 0) return;
  closeNpcDialogue();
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
    // Open-world FLATLINED window, then med-drone evac via wastedFlow.
    beginFlatline();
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

// ---- Starter-Car Garage Showcase (G near a Pay'n'Cloak garage) ----
let showcaseCar = null; // vehicle ref being orbited; null when closed
const showcaseCam = { yaw: 0.6, pitch: 0.32, dist: 11 }; // drag-rotated, wheel-zoomed
let showcasePaintIdx = 0;

function reapplyVehiclePaints() {
  if (!vehicleMgr || !vehicleMgr.vehicles || typeof vehicleMgr.setVehiclePaint !== 'function') return;
  for (const entry of state.ownedFleet || []) {
    if (!entry.paintHex) continue;
    const v = vehicleMgr.vehicles.find((cand) => cand && ensureVehicleUid(cand) === entry.uid);
    if (v) vehicleMgr.setVehiclePaint(v, hexToRgb01Local(entry.paintHex));
  }
}

function getShowcaseCandidate() {
  if (state.playerVehicle) return state.playerVehicle;
  if (state.starterCarId !== null && state.starterCarId !== undefined) {
    const v = vehicleMgr.vehicles.find((cand) => cand.id === state.starterCarId);
    if (v) return v;
  }
  return null;
}

function openShowcase() {
  const g = GARAGES.find((gg) => Math.hypot(gg.x - state.playerPos.x, gg.z - state.playerPos.z) < 14);
  if (!g) {
    showBanner('SHOWCASE NEEDS A GARAGE — DRIVE TO A GREEN PAY \'N\' CLOAK BAY [G]', '#f97316', 2.6);
    return;
  }
  const v = getShowcaseCandidate();
  if (!v) {
    showBanner('NO STARTER CAR YET — ENTER ANY PARKED CAR FIRST [F]', '#f97316', 2.6);
    return;
  }
  if (Math.hypot(v.pos.x - g.x, v.pos.z - g.z) > 20) {
    showBanner('STARTER CAR TOO FAR FROM THIS GARAGE — BRING IT WITHIN 20M', '#f97316', 2.6);
    return;
  }
  showcaseCar = v;
  showcaseCam.yaw = v.rotY + 0.6; showcaseCam.pitch = 0.32; showcaseCam.dist = Math.max(9, v.spec.l * 2.1);
  state.showcaseOpen = true;
  window.GraveGainGame?.togglePhotoMode?.(false); // one fullscreen flow at a time
  if (typeof keys !== 'undefined' && keys.clear) keys.clear(); // freeze held drive inputs
  if (document.exitPointerLock) { try { document.exitPointerLock(); } catch { /* ignore */ } }
  renderShowcasePanel(g);
  document.getElementById('showcase-modal')?.classList.remove('hidden');
  try { audio.playUiClick?.(); } catch { /* cue is best-effort */ }
  showBanner(`${v.spec.name.toUpperCase()} ON THE TURNTABLE — DRAG TO ROTATE · WHEEL TO ZOOM`, '#22d3ee', 3.0);
}

function closeShowcase(silent = false) {
  if (!state.showcaseOpen) return;
  state.showcaseOpen = false;
  showcaseCar = null;
  document.getElementById('showcase-modal')?.classList.add('hidden');
  if (!silent) { try { audio.playUiClick?.(); } catch { /* cue is best-effort */ } }
}

function turnShowcaseCamera(yaw, pitch) {
  showcaseCam.yaw += yaw;
  showcaseCam.pitch = Math.max(0.08, Math.min(1.1, showcaseCam.pitch + pitch));
}

function updateShowcaseCamera() {
  const v = showcaseCar;
  if (!v) return;
  const cx = v.pos.x + Math.sin(showcaseCam.yaw) * Math.cos(showcaseCam.pitch) * showcaseCam.dist;
  const cz = v.pos.z + Math.cos(showcaseCam.yaw) * Math.cos(showcaseCam.pitch) * showcaseCam.dist;
  const cy = v.pos.y + Math.sin(showcaseCam.pitch) * showcaseCam.dist + v.spec.h * 0.4;
  camera.position.set(cx, cy, cz);
  camera.setTarget(new BABYLON.Vector3(v.pos.x, v.pos.y + v.spec.h * 0.55, v.pos.z));
}

function renderShowcasePanel(garage) {
  const v = showcaseCar;
  if (!v) return;
  const el = (id) => document.getElementById(id);
  el('showcase-name').textContent = `${v.spec.name} ${v.id === state.starterCarId ? '· STARTER' : ''}`;
  const entry = fleetEntryForUid(ensureVehicleUid(v));
  el('showcase-stats').textContent =
    `TOP ${v.spec.maxSpeed} · ACCEL ${v.spec.accel} · HULL ${Math.round(v.hp)}/${v.maxHp}` +
    (entry?.paintHex ? ` · PAINT ${entry.paintHex.toUpperCase()}` : '') +
    (v.spec.canFly ? ' · VTOL' : '') + (v.spec.isMicro ? ' · MICRO' : '');
  el('showcase-garage').textContent = garage ? garage.name.toUpperCase() : '';
  const grid = el('showcase-paints');
  grid.innerHTML = '';
  (CUSTOM_PAINTS || []).forEach((p, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'showcase-swatch' + (i === showcasePaintIdx ? ' selected' : '');
    b.title = `${p.name} — ₡${p.cost}`;
    b.setAttribute('aria-label', `${p.name}, ${p.cost} credits`);
    const dot = document.createElement('span');
    dot.className = 'swatch-dot';
    dot.style.background = p.hex;
    b.appendChild(dot);
    const lab = document.createElement('span');
    lab.textContent = `₡${p.cost}`;
    b.appendChild(lab);
    b.addEventListener('click', () => { showcasePaintIdx = i; previewShowcasePaint(); renderShowcasePanel(garage); });
    grid.appendChild(b);
  });
  const paint = (CUSTOM_PAINTS || [])[showcasePaintIdx];
  el('showcase-paint-name').textContent = paint ? `${paint.name.toUpperCase()} — ₡${paint.cost}` : '';
  el('showcase-repair').textContent = `REPAIR HULL (₡${repairOfferCost(v)}) [R]`;
  el('showcase-cloak').textContent = `CLOAK + RESPRAY (₡${cloakFee()}) [C]`;
  el('showcase-lights').textContent = `HEADLIGHTS: ${v.headlightsOn ? 'ON' : 'OFF'}`;
  el('showcase-siren').style.display = v.spec.isPolice ? '' : 'none';
  el('showcase-siren').textContent = `SIREN: ${v.sirenOn ? 'ON' : 'OFF'}`;
}

function previewShowcasePaint() {
  if (!showcaseCar || typeof vehicleMgr.setVehiclePaint !== 'function') return;
  vehicleMgr.setVehiclePaint(showcaseCar, hexToRgb01Local((CUSTOM_PAINTS || [])[showcasePaintIdx]?.hex || '#22d3ee'));
  try { audio.playUiClick?.(); } catch { /* cue is best-effort */ }
}

function buyShowcasePaint() {
  const v = showcaseCar;
  const paint = (CUSTOM_PAINTS || [])[showcasePaintIdx];
  if (!v || !paint) return;
  if (state.cash < paint.cost) {
    showBanner(`CUSTOM PAINT NEEDS ₡${paint.cost} — RUN A FARE OR GIG FIRST`, '#f97316', 2.4);
    return;
  }
  addCash(-paint.cost);
  vehicleMgr.resprayVehicle(v, { paint: paint.hex, repair: false });
  grantVehicleOwnership(v, { paintId: paint.id, paintHex: paint.hex });
  state.playerStats.cloaksUsed++;
  try { audio.playCash?.(); } catch { /* cue is best-effort */ }
  try { audio.playRespray?.(); } catch { /* cue is best-effort */ }
  saveProgress();
  renderShowcasePanel(GARAGES.find((g) => Math.hypot(g.x - state.playerPos.x, g.z - state.playerPos.z) < 14));
  showBanner(`${v.spec.name.toUpperCase()} REPAINTED · ${paint.name.toUpperCase()} (-₡${paint.cost})`, '#22c55e', 3.0);
}

function repairShowcaseCar() {
  const v = showcaseCar;
  if (!v) return;
  const cost = repairOfferCost(v);
  if (cost <= 0) { showBanner('HULL ALREADY SHOWROOM-CLEAN (60%+)', '#22d3ee', 2.0); return; }
  if (state.cash < cost) {
    showBanner(`HULL REPAIR NEEDS ₡${cost}`, '#f97316', 2.2);
    return;
  }
  addCash(-cost);
  state.repairCostsPaid += cost;
  v.hp = v.maxHp;
  if (v.damageGlow) v.damageGlow.isVisible = false;
  try { audio.playRespray?.(); } catch { /* cue is best-effort */ }
  saveProgress();
  renderShowcasePanel(GARAGES.find((g) => Math.hypot(g.x - state.playerPos.x, g.z - state.playerPos.z) < 14));
  showBanner(`SHOWROOM RESTORATION COMPLETE (-₡${cost})`, '#22c55e', 2.6);
}

// Slice 5: kiosk bribe — ECONOMY.bribeCost for wanted-1, only search/evaded, never pursuit.
// Returns true only when a bribe is actually paid. Refusals return false so buyAtKiosk
// can still run the gear resupply path (wanted must not soft-lock ammo/HP tops).
function tryBribeAtKiosk(near) {
  if (state.wanted <= 0) return false;
  if (state.heatState === 'pursuit') {
    showBanner('BRIBE REFUSED — SHAKE THE PURSUIT FIRST (SEARCH/EVADED ONLY)', '#f97316', 2.6);
    return false;
  }
  if (state.heatState !== 'search' && state.heatState !== 'evaded') {
    showBanner('BRIBE REFUSED — LAY LOW UNTIL METRO-SEC SEARCHES', '#f97316', 2.6);
    return false;
  }
  if (state.cash < ECONOMY.bribeCost) {
    showBanner(`BRIBE NEEDS ₡${ECONOMY.bribeCost} — HIT A GIG OR FARE FIRST`, '#f97316', 2.4);
    return false;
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
  // Bribe only while Metro-Sec is searching/evaded. Pursuit (and any refused bribe)
  // falls through so gear resupply still works — wanted must not soft-lock ammo.
  if (
    state.wanted > 0 &&
    (state.heatState === 'search' || state.heatState === 'evaded') &&
    tryBribeAtKiosk(near)
  ) return true;
  if (state.cash < 100) {
    showBanner('NEED ₡100 FOR GEAR RESUPPLY (HP + ARMOR + AMMO)', '#f97316', 2.4);
    return true;
  }
  addCash(-100);
  state.hp = effectiveMaxHp();
  state.armor = maxArmorFor(state.cyberwareOwned);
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

function openGroceryMenu(shop) {
  const root = ensureMenuRoot();
  const card = root.querySelector('#ggd-shop-card');
  card.style.maxWidth = '560px';
  card.style.maxHeight = '78vh';
  card.style.overflow = 'auto';
  const copy = groceryCopyFor(shop.id);
  const rows = GROCERY_CATALOG.map((g) => {
    const owned = state.hypercube.slots[g.id] | 0;
    const afford = state.cash >= g.price;
    return `<div style="display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid rgba(148,163,184,0.18);align-items:center">
      <div style="display:flex;gap:10px;align-items:flex-start">
        <span style="font-size:22px;line-height:1">${g.emoji}</span>
        <div><strong>${g.name}</strong> <small style="color:#94a3b8">${g.rarity}${owned ? ` · HAVE ${owned}` : ''}</small><br/>
        <small style="color:#86efac">${g.desc}</small></div>
      </div>
      <button data-food="${g.id}" ${!afford ? 'disabled' : ''} style="min-width:108px">${afford ? `BUY ₡${g.price}` : `₡${g.price}`}</button>
    </div>`;
  }).join('');
  card.innerHTML = `<h3 style="margin:0 0 4px;color:${copy.accent || '#86efac'}">${shop.name}</h3>
    <p style="margin:0 0 4px;color:#94a3b8">${copy.tagline || 'Full Hypercube aisle.'}</p>
    <p style="margin:0 0 8px;color:#94a3b8">Cash ₡${state.cash} · ${GROCERY_CATALOG.length} foods · beams into Hypercube [I] · click outside / E closes</p>
    <div id="ggd-grocery-rows">${rows}</div>`;
  root.classList.remove('hidden');
  if (document.pointerLockElement === canvas) { try { document.exitPointerLock(); } catch { /* ignore */ } }
  releaseGameplayInputs();
  card.querySelectorAll('[data-food]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = GROCERY_CATALOG.find((x) => x.id === btn.dataset.food);
      if (!g || state.cash < g.price) return;
      if (!addFood(state.hypercube, g.id, 1)) {
        showBanner('HYPERCUBE REJECTED THAT SNACK', '#f97316', 2.0);
        return;
      }
      addCash(-g.price);
      audio.playCash();
      saveProgress();
      showBanner(`${g.emoji} ${g.name.toUpperCase()} · STOWED IN HYPERCUBE`, '#86efac', 2.2);
      openGroceryMenu(shop);
    });
  });
}

function openGunShopMenu(shop) {
  const root = ensureMenuRoot();
  const card = root.querySelector('#ggd-shop-card');
  card.style.maxWidth = '460px';
  card.style.maxHeight = '';
  card.style.overflow = '';
  const copy = shopCopyFor(shop.id);
  const rows = GUN_CATALOG.map((g) => {
    const owned = state.ownedGuns.includes(g.id);
    const afford = state.cash >= g.price;
    return `<div style="display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid rgba(148,163,184,0.2)">
      <div><strong>${g.name}</strong><br/><small style="color:#94a3b8">${g.desc}</small></div>
      <button data-gun="${g.id}" ${owned || !afford ? 'disabled' : ''} style="min-width:110px">${owned ? 'OWNED' : `BUY ₡${g.price}`}</button>
    </div>`;
  }).join('');
  const benchRows = state.ownedGuns
    .filter((id) => id !== 'fist' && WEAPONS.some((w) => w.id === id))
    .map((id) => {
      const row = WEAPONS.find((w) => w.id === id);
      const build = describeBuild(id, state.gunMods[id] || {});
      return `<div style="display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid rgba(148,163,184,0.2)">
      <div><strong>${row.name}</strong> <small style="color:#22d3ee">${build.count > 0 ? `+${build.count}` : 'STOCK'}</small><br/><small style="color:#94a3b8">${build.text}</small></div>
      <button data-bench="${id}" style="min-width:110px">GUNSMITH</button>
    </div>`;
    }).join('');
  card.innerHTML = `<h3 style="margin:0 0 4px;color:${copy.accent || '#38bdf8'}">${shop.name}</h3>
    <p style="margin:0 0 4px;color:#94a3b8">${copy.tagline || 'Envoy-licensed armory.'}</p>
    <p style="margin:0 0 8px;color:#94a3b8">Cash ₡${state.cash} · ${copy.rangeHint || 'Range behind the shop'} · E closes</p>${rows}
    <h3 style="margin:12px 0 4px">GUNSMITH BENCH <small style="color:#94a3b8">attachments change handling</small></h3>${benchRows || '<p style="color:#94a3b8"><small>Own a gun to customize it here.</small></p>'}
    <p style="color:#94a3b8"><small>Buying also refills that weapon's ammo. Firing-range holograms: shoot the glowing people for points.</small></p>`;
  root.classList.remove('hidden');
  card.querySelectorAll('[data-bench]').forEach((btn) => {
    btn.addEventListener('click', () => openGunsmithMenu(btn.dataset.bench, shop));
  });
  card.querySelectorAll('[data-gun]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = GUN_CATALOG.find((x) => x.id === btn.dataset.gun);
      if (!g || state.ownedGuns.includes(g.id) || state.cash < g.price) return;
      addCash(-g.price);
      if (!state.ownedGuns.includes(g.id)) state.ownedGuns.push(g.id);
      const row = WEAPONS[g.weaponIdx];
      // ammo is aliased to reserve — add the refill once, then top the mag.
      const refill = Number(g.ammoRefill) || 0;
      if (Number.isFinite(row.reserve)) row.reserve += refill;
      else if (Number.isFinite(row.ammo)) row.ammo += refill;
      if (Number.isFinite(row.mag) && Number.isFinite(row.magSize)) row.mag = row.magSize;
      selectWeapon(g.weaponIdx);
      audio.playCash();
      saveProgress();
      showBanner(`${g.name} PURCHASED · EQUIPPED`, '#22c55e', 2.6);
      openGunShopMenu(shop);
    });
  });
}

function openGunsmithMenu(gunId, returnShop) {
  const root = ensureMenuRoot();
  const card = root.querySelector('#ggd-shop-card');
  const row = WEAPONS.find((w) => w.id === gunId);
  if (!row) { openGunShopMenu(returnShop); return; }
  if (!state.gunMods[gunId]) state.gunMods[gunId] = {};
  const fitted = state.gunMods[gunId];
  const build = describeBuild(gunId, fitted);
  const sections = SLOTS.map((slot) => {
    const opts = slotOptions(gunId, slot.id);
    if (!opts.length) return '';
    const cur = fitted[slot.id];
    const optRows = opts.map((a) => {
      const owned = state.ownedAttachments.includes(a.id);
      const isFit = cur === a.id;
      const afford = state.cash >= a.price;
      const label = isFit ? 'FITTED' : owned ? 'FIT' : `BUY ₡${a.price}`;
      return `<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0 6px 12px;">
        <div><strong>${a.name}</strong><br/><small style="color:#94a3b8">${a.desc}</small></div>
        <button data-att="${a.id}" data-gun="${gunId}" ${isFit || (!owned && !afford) ? 'disabled' : ''} style="min-width:110px">${label}</button>
      </div>`;
    }).join('');
    return `<div style="margin-top:8px"><strong style="color:#22d3ee">${slot.label.toUpperCase()}</strong>${cur ? ` <button data-strip="${slot.id}" data-gun="${gunId}" style="min-width:70px">REMOVE</button>` : ''}${optRows}</div>`;
  }).join('');
  card.innerHTML = `<h3 style="margin:0 0 4px">GUNSMITH · ${row.name}</h3>
    <p style="margin:0 0 8px;color:#94a3b8">Cash ₡${state.cash} · ${build.text}</p>${sections}
    <button data-back="1" style="margin-top:12px;min-width:110px">← BACK TO SHOP</button>`;
  root.classList.remove('hidden');
  card.querySelectorAll('[data-att]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const a = attachmentById(btn.dataset.att);
      const gid = btn.dataset.gun;
      if (!a) return;
      if (!state.ownedAttachments.includes(a.id)) {
        if (state.cash < a.price) return;
        addCash(-a.price);
        state.ownedAttachments.push(a.id);
        audio.playCash();
      }
      const res = equipAttachment(state.gunMods, state.ownedAttachments, gid, a.id);
      if (!res.ok) { showBanner(res.reason.toUpperCase(), '#f97316', 2.2); return; }
      const wrow = WEAPONS.find((w) => w.id === gid);
      applyToRow(wrow, gid, state.gunMods[gid] || {});
      if (wrow && WEAPONS[state.weaponIdx] === wrow) {
        charMgr.setPlayerWeaponVisual(state.weaponIdx, wrow.color, state.gunMods[gid] || {}, gid);
      }
      saveProgress();
      showBanner(`${a.name} FITTED · ${describeBuild(gid, state.gunMods[gid] || {}).text.toUpperCase()}`, '#22d3ee', 2.6);
      openGunsmithMenu(gid, returnShop);
    });
  });
  card.querySelectorAll('[data-strip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const gid = btn.dataset.gun;
      unequipSlot(state.gunMods, gid, btn.dataset.strip);
      const srow = WEAPONS.find((w) => w.id === gid);
      applyToRow(srow, gid, state.gunMods[gid] || {});
      if (srow && WEAPONS[state.weaponIdx] === srow) {
        charMgr.setPlayerWeaponVisual(state.weaponIdx, srow.color, state.gunMods[gid] || {}, gid);
      }
      saveProgress();
      audio.playCash();
      openGunsmithMenu(gid, returnShop);
    });
  });
  card.querySelectorAll('[data-back]').forEach((btn) => {
    btn.addEventListener('click', () => openGunShopMenu(returnShop));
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

// ---- Pay'n'Cloak customization menu (reuses the shared shop overlay) ----
function openGarageMenu(garage) {
  const v = state.playerVehicle;
  if (!v) return;
  const root = ensureMenuRoot();
  const card = root.querySelector('#ggd-shop-card');
  const paintRows = (CUSTOM_PAINTS || []).map((p) => {
    const afford = state.cash >= p.cost;
    return `<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0 6px 12px;border-bottom:1px solid rgba(148,163,184,0.2)">
      <div><strong>${p.name}</strong><br/><small style="color:#94a3b8">₡${p.cost}</small></div>
      <button data-paint="${p.id}" ${!afford ? 'disabled' : ''} style="min-width:110px">PREVIEW · BUY</button>
    </div>`;
  }).join('');
  const cloakCost = cloakFee();
  const repairCost = repairOfferCost(v);
  const perfRows = (PERF_MODS || []).map((m) => {
    const owned = (v.mods?.perf || {})[m.slot] === m.id;
    const afford = state.cash >= m.cost;
    return `<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0 6px 12px;border-bottom:1px solid rgba(148,163,184,0.2)">
      <div><strong>${m.name}</strong><br/><small style="color:#94a3b8">${m.desc} · ₡${m.cost}</small></div>
      <button data-perf="${m.id}" ${owned || !afford ? 'disabled' : ''} style="min-width:110px">${owned ? 'OWNED' : 'BUY'}</button>
    </div>`;
  }).join('');
  const visualRows = (CAR_VISUAL_PARTS || []).filter((p) => p.cost > 0).map((p) => {
    const owned = (v.mods?.visual || {})[p.slot] === p.id || ((v.mods?.visual || {}).neon === p.id);
    const afford = state.cash >= p.cost;
    const blocked = p.slot === 'spoiler' && v.spec.isMicro;
    return `<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0 6px 12px;border-bottom:1px solid rgba(148,163,184,0.2)">
      <div><strong>${p.name}</strong><br/><small style="color:#94a3b8">${p.desc} · ₡${p.cost}</small></div>
      <button data-visual="${p.id}" ${owned || !afford || blocked ? 'disabled' : ''} style="min-width:110px">${blocked ? 'NO MICRO' : owned ? 'FITTED' : 'BUY'}</button>
    </div>`;
  }).join('');
  const origPaint = vehicleMgr.getVehiclePaint ? vehicleMgr.getVehiclePaint(v) : null;
  card.innerHTML = `<h3 style="margin:0 0 4px">${garage?.name || "PAY 'N' CLOAK"} · CUSTOMIZE</h3>
    <p style="margin:0 0 8px;color:#94a3b8">Riding: ${v.spec.name} · Cash ₡${state.cash} · Hover/preview is free — BUY commits</p>
    <div style="margin-top:8px"><strong style="color:#22d3ee">CUSTOM PAINT</strong>${paintRows}</div>
    <div style="margin-top:8px"><strong style="color:#22d3ee">PERFORMANCE</strong>${perfRows}</div>
    <div style="margin-top:8px"><strong style="color:#22d3ee">VISUAL KITS</strong>${visualRows}</div>
    <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
      <button data-cloak="1" style="min-width:130px" ${state.cash < cloakCost + repairCost ? 'disabled' : ''}>CLOAK + RESPRAY ₡${cloakCost + repairCost}</button>
      <button data-repair="1" style="min-width:130px" ${repairCost <= 0 || state.cash < repairCost ? 'disabled' : ''}>REPAIR HULL ₡${repairCost}</button>
      <button data-gclose="1" style="min-width:110px">DONE [E]</button>
    </div>
    <p style="color:#94a3b8"><small>Paint previews live on hover/focus; E closes and reverts unbought previews.</small></p>`;
  root.classList.remove('hidden');
  card.querySelectorAll('[data-paint]').forEach((btn) => {
    const preview = () => {
      const p = (CUSTOM_PAINTS || []).find((x) => x.id === btn.dataset.paint);
      const rgb = p && hexToRgb01Local(p.hex);
      if (rgb && vehicleMgr.setVehiclePaint) vehicleMgr.setVehiclePaint(v, rgb);
    };
    btn.addEventListener('mouseenter', preview);
    btn.addEventListener('focus', preview);
    btn.addEventListener('click', () => {
      const p = (CUSTOM_PAINTS || []).find((x) => x.id === btn.dataset.paint);
      if (!p) return;
      if (state.cash < p.cost) { showBanner(`CUSTOM PAINT NEEDS ₡${p.cost} — RUN A FARE OR GIG FIRST`, '#f97316', 2.4); return; }
      addCash(-p.cost);
      vehicleMgr.resprayVehicle(v, { paint: p.hex, repair: false });
      grantVehicleOwnership(v, { paintId: p.id, paintHex: p.hex });
      try { audio.playCash?.(); } catch { /* cue is best-effort */ }
      try { audio.playRespray?.(); } catch { /* cue is best-effort */ }
      saveProgress();
      showBanner(`${v.spec.name.toUpperCase()} REPAINTED · ${p.name.toUpperCase()} (-₡${p.cost})`, '#22c55e', 2.6);
      openGarageMenu(garage);
    });
  });
  card.querySelectorAll('[data-perf]').forEach((btn) => {
    btn.addEventListener('click', () => { if (tryBuyCustomAtGarage(v, btn.dataset.perf)) openGarageMenu(garage); });
  });
  card.querySelectorAll('[data-visual]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const part = (CAR_VISUAL_PARTS || []).find((p) => p.id === btn.dataset.visual);
      const paintRGB = part && part.slot === 'neon' ? hexToRgb01Local((fleetPaintById('paint-cyan') || {}).hex || '#22d3ee') : null;
      if (tryBuyCustomAtGarage(v, btn.dataset.visual, paintRGB)) openGarageMenu(garage);
    });
  });
  card.querySelectorAll('[data-cloak]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const fee = cloakFee();
      const rep = repairOfferCost(v);
      if (state.cash < fee + rep) { showBanner(`CLOAK NEEDS ₡${fee + rep}`, '#f97316', 2.2); return; }
      addCash(-(fee + rep));
      state.repairCostsPaid += fee + rep;
      state.wanted = 0; state.heat = 0; state.heatState = 'clean';
      state.searchTimer = 0; state.wantedCooldown = 0;
      vehicleMgr.resprayVehicle(v);
      try { audio.playRespray?.(); } catch { /* cue is best-effort */ }
      saveProgress();
      showBanner('CLOAKED · WANTED CLEARED', '#22c55e', 2.6);
      openGarageMenu(garage);
    });
  });
  card.querySelectorAll('[data-repair]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rep = repairOfferCost(v);
      if (rep <= 0) return;
      if (state.cash < rep) { showBanner(`HULL REPAIR NEEDS ₡${rep}`, '#f97316', 2.2); return; }
      addCash(-rep);
      state.repairCostsPaid += rep;
      v.hp = v.maxHp;
      if (v.damageGlow) v.damageGlow.isVisible = false;
      try { audio.playRespray?.(); } catch { /* cue is best-effort */ }
      saveProgress();
      showBanner('HULL RESTORED', '#22c55e', 2.2);
      openGarageMenu(garage);
    });
  });
  card.querySelectorAll('[data-gclose]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (origPaint && vehicleMgr.setVehiclePaint) vehicleMgr.setVehiclePaint(v, origPaint);
      root.classList.add('hidden');
    });
  });
}
// ---- Board-shop menu (micro rides: finish + rails + stickers, live preview) ----
function boardFinishRows() {
  const v = state.playerVehicle;
  const saved = state.boardFinishes[v?.spec?.id] || { finishId: null, railId: 'rail-stock', stickerId: 'sticker-none' };
  return { v, saved };
}
function lookupBoardSet(ids) {
  const f = (BOARD_FINISHES || []).find((x) => x.id === ids.finishId) || null;
  const r = (BOARD_RAILS || []).find((x) => x.id === ids.railId) || (BOARD_RAILS || [])[0];
  const s = (BOARD_STICKERS || []).find((x) => x.id === ids.stickerId) || (BOARD_STICKERS || [])[0];
  return { f, r, s };
}
function boardDraftCost(ids) {
  const { f, r, s } = lookupBoardSet(ids);
  return (f?.cost || 0) + (r?.cost || 0) + (s?.cost || 0);
}
function previewBoard(ids) {
  const { v } = boardFinishRows();
  if (!v) return;
  const { f, r, s } = lookupBoardSet(ids);
  try { vehicleMgr.applyBoardFinish(v, { finish: f, rail: r, sticker: s }); } catch { /* cosmetic only */ }
}
function openBoardFinishMenu(garage) {
  const { v, saved } = boardFinishRows();
  if (!v || !v.spec?.isMicro) return;
  let draft = { ...saved };
  previewBoard(draft); // show saved combo immediately so CURRENT state is visible
  const root = ensureMenuRoot();
  const card = root.querySelector('#ggd-shop-card');
  const sec = (title, rows, key) => `<div style="margin-top:8px"><strong style="color:#22d3ee">${title}</strong>` + rows.map((o) => {
    const cur = draft[key] === o.id || (!draft[key] && (o.id === 'rail-stock' || o.id === 'sticker-none'));
    const afford = state.cash >= (o.cost || 0);
    return `<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0 6px 12px;">
      <div><strong>${o.name}</strong><br/><small style="color:#94a3b8">${o.cost ? `₡${o.cost}` : 'FREE'}</small></div>
      <button data-bsec="${key}" data-bid="${o.id}" ${cur || !afford ? 'disabled' : ''} style="min-width:110px">${cur ? 'CURRENT' : 'PREVIEW'}</button>
    </div>`;
  }).join('') + `</div>`;
  const total = boardDraftCost(draft);
  card.innerHTML = `<h3 style="margin:0 0 4px">${garage?.name || "PAY 'N' CLOAK"} · BOARD SHOP</h3>
    <p style="margin:0 0 8px;color:#94a3b8">Riding: ${v.spec.name} · Cash ₡${state.cash} · Preview is free — BUY commits ₡${total}</p>`
    + sec('DECK FINISH', BOARD_FINISHES || [], 'finishId')
    + sec('RAILS', BOARD_RAILS || [], 'railId')
    + sec('STICKERS', BOARD_STICKERS || [], 'stickerId')
    + `<div style="display:flex;gap:8px;margin-top:12px">
      <button data-bbuy="1" style="min-width:130px" ${state.cash < total ? 'disabled' : ''}>BUY ₡${total}</button>
      <button data-bclose="1" style="min-width:110px">DONE [E]</button>
    </div>
    <p style="color:#94a3b8"><small>Finish repaints the deck · rails add neon edge strips (boards only) · stickers are deck slaps. E closes and reverts unbought previews.</small></p>`;
  root.classList.remove('hidden');
  card.querySelectorAll('[data-bsec]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draft[btn.dataset.bsec] = btn.dataset.bid;
      previewBoard(draft); // LIVE PREVIEW: applied to the board mesh under the menu
      try { audio.playCash?.(); } catch { /* cue is best-effort */ }
      openBoardFinishMenu(garage);
    });
  });
  card.querySelectorAll('[data-bbuy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cost = boardDraftCost(draft);
      if (state.cash < cost) { showBanner(`BOARD SHOP NEEDS ₡${cost}`, '#f97316', 2.2); return; }
      addCash(-cost);
      state.boardFinishes[v.spec.id] = { ...draft };
      previewBoard(draft);
      saveProgress();
      try { audio.playRespray?.(); } catch { /* cue is best-effort */ }
      showBanner('BOARD CUSTOMIZED · FINISH SAVED', '#22c55e', 2.6);
      openBoardFinishMenu(garage);
    });
  });
  card.querySelectorAll('[data-bclose]').forEach((btn) => {
    btn.addEventListener('click', () => root.classList.add('hidden'));
  });
}
function tryBoardGarage() {
  const v = state.playerVehicle;
  if (!v || !v.spec?.isMicro) return false;
  const g = GARAGES.find((x) => Math.hypot(x.x - state.playerPos.x, x.z - state.playerPos.z) < 7.2);
  if (!g) return false;
  const root = ensureMenuRoot();
  if (!root.classList.contains('hidden')) {
    // Close: revert to last SAVED combo (discards unbought preview), then hide.
    const saved = state.boardFinishes[v.spec.id] || { finishId: null, railId: 'rail-stock', stickerId: 'sticker-none' };
    previewBoard(saved);
    root.classList.add('hidden');
  } else {
    openBoardFinishMenu(g);
  }
  return true;
}
function tryGarageMenu() {
  const v = state.playerVehicle;
  if (!v) return false;
  const g = GARAGES.find((x) => Math.hypot(x.x - state.playerPos.x, x.z - state.playerPos.z) < 7.2);
  if (!g) return false;
  const root = ensureMenuRoot();
  if (!root.classList.contains('hidden')) {
    root.classList.add('hidden');
    return true;
  }
  if (v.spec?.isMicro) openBoardFinishMenu(g);
  else openGarageMenu(g);
  return true;
}

function openSafehouseMenu(sh) {
  const root = ensureMenuRoot();
  const card = root.querySelector('#ggd-shop-card');
  const unlocked = isSafehouseUnlocked(sh, state.unlockedSafehouses);
  const cwRows = CYBERWARE_UPGRADES.map((u) => {
    const owned = state.cyberwareOwned.includes(u.id);
    const afford = state.cash >= u.cost;
    return `<div style="display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid rgba(148,163,184,0.2)">
      <div><strong>${u.name}</strong><br/><small style="color:#94a3b8">${u.desc}</small></div>
      <button data-cw="${u.id}" ${owned || !afford ? 'disabled' : ''} style="min-width:120px">${owned ? 'INSTALLED' : `BUY ₡${u.cost}`}</button>
    </div>`;
  }).join('');
  const unlockBtn = unlocked
    ? `<p style="color:#22c55e;margin:0 0 8px">SAFEHOUSE ONLINE · heal · heat clear · cyberware · stash · map FT</p>
       <button id="sh-rest" style="width:100%;margin-bottom:8px">REST &amp; RECOVER (FREE)</button>
       <div style="display:flex;gap:8px;margin-bottom:10px">
         <button id="sh-recall" style="flex:1">CALL STARTER</button>
         <button id="sh-stash" style="flex:1">STASH CURRENT RIDE</button>
       </div>`
    : `<p style="color:#f97316;margin:0 0 8px">LOCKED · purchase deed for ₡${sh.cost || 0}</p>
       <button id="sh-unlock" ${state.cash < (sh.cost || 0) ? 'disabled' : ''} style="width:100%;margin-bottom:10px">UNLOCK ₡${sh.cost || 0}</button>`;
  card.innerHTML = `<h3 style="margin:0 0 4px">${sh.name}</h3>
    <p style="margin:0 0 8px;color:#94a3b8">Cash ₡${state.cash} · Cyberware ${state.cyberwareOwned.length}/${CYBERWARE_UPGRADES.length} · E closes</p>
    ${unlockBtn}
    <h3 style="margin:8px 0 4px">CYBERWARE BENCH</h3>${unlocked ? cwRows : '<p style="color:#94a3b8"><small>Unlock the loft to install implants.</small></p>'}`;
  root.classList.remove('hidden');
  card.querySelector('#sh-unlock')?.addEventListener('click', () => {
    const res = unlockSafehouse(sh.id, state.cash, state.unlockedSafehouses);
    if (!res.ok) {
      showBanner(res.reason === 'cash' ? `NEED ₡${sh.cost} TO UNLOCK ${sh.name}` : 'SAFEHOUSE ALREADY ONLINE', '#f97316', 2.4);
      return;
    }
    addCash(-res.cost);
    state.unlockedSafehouses = res.unlocked;
    audio.playCash();
    showBanner(`${sh.name.toUpperCase()} UNLOCKED — REST · STASH · CYBERWARE · MAP FT`, '#22c55e', 3.0);
    saveProgress();
    openSafehouseMenu(sh);
  });
  card.querySelector('#sh-rest')?.addEventListener('click', () => {
    state.hp = effectiveMaxHp();
    state.armor = maxArmorFor(state.cyberwareOwned);
    state.stamina = MAX_STAMINA;
    // Safehouse loft is hard cover — cool Metro-Sec heat like landmark interiors.
    const hadHeat = state.wanted > 0 || state.heat > 0;
    if (hadHeat) {
      state.wanted = 0;
      state.heat = 0;
      state.heatState = 'evaded';
      state.searchTimer = 0;
      state.wantedCooldown = 0;
      state.evadeTimer = 6;
      standDownPursuitDrones();
    }
    flashVignette('heal', 0.35);
    audio.playCash();
    showBanner(
      hadHeat
        ? `${sh.name.toUpperCase()} REST — FULL RECOVER · HEAT CLEARED`
        : `${sh.name.toUpperCase()} REST — HP/ARMOR/STAMINA FULL`,
      '#22c55e',
      2.8
    );
    saveProgress();
    root.classList.add('hidden');
  });
  card.querySelector('#sh-recall')?.addEventListener('click', () => {
    root.classList.add('hidden');
    const s = placeStarterNearPlayer(7);
    if (s) showBanner(`${s.spec.name.toUpperCase()} DELIVERED TO THE LOFT · F TO DRIVE`, '#38bdf8', 3.0);
    else showBanner('NO STARTER SET — ENTER A RIDE AND PRESS G', '#f97316', 2.8);
  });
  card.querySelector('#sh-stash')?.addEventListener('click', () => {
    const v = state.playerVehicle
      || vehicleMgr.findNearestVehicle(state.playerPos, 9);
    if (!v) {
      showBanner('NO RIDE NEARBY TO STASH — STAND NEXT TO ONE OR BE IN IT', '#f97316', 2.8);
      return;
    }
    if (!isOwnedVehicle(v)) grantVehicleOwnership(v);
    setStarterVehicle(v, true);
    persistVehicleCustom(v);
    if (state.playerVehicle === v) toggleVehicle();
    // Park at loft curb so CALL STARTER / X recall stays local.
    const curbX = sh.x + 6;
    const curbZ = sh.z - 4;
    const floor = city.getSurfaceHeight(curbX, curbZ, 0.2, 0.55);
    v.pos.set(curbX, floor + (v.spec.canFly ? 0.85 : 0.2), curbZ);
    v.rotY = Math.atan2(sh.x - curbX, sh.z - curbZ);
    v.root.position.copyFrom(v.pos);
    v.root.rotation.set(0, v.rotY, 0);
    v.speed = 0; v.vel.set(0, 0, 0); v.vy = 0;
    v.grounded = true; v.airborne = false; v.ai = false;
    v.occupied = false; v.driver = null; v.driverEntity = null;
    saveProgress();
    root.classList.add('hidden');
    showBanner(`${v.spec.name.toUpperCase()} STASHED AT ${sh.name.toUpperCase()} · X TO RECALL`, '#22c55e', 3.2);
  });
  card.querySelectorAll('[data-cw]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = purchaseCyberware(btn.getAttribute('data-cw'), state.cash, state.cyberwareOwned);
      if (!res.ok) {
        showBanner(res.reason === 'cash' ? `NEED ₡${res.upgrade?.cost}` : 'ALREADY INSTALLED', '#f97316', 2.2);
        return;
      }
      addCash(-res.cost);
      state.cyberwareOwned = res.owned;
      if (typeof charMgr.setOwnedCyberware === 'function') charMgr.setOwnedCyberware(state.cyberwareOwned);
      if (res.upgrade.id === 'cw-subdermal') state.armor = Math.min(maxArmorFor(state.cyberwareOwned), state.armor + 35);
      audio.playCash();
      showBanner(`INSTALLED ${res.upgrade.name.toUpperCase()}`, '#22d3ee', 2.8);
      saveProgress();
      openSafehouseMenu(sh);
    });
  });
}

function tryGunShopOrClinic() {
  const shop = findNearestGunShop(state.playerPos.x, state.playerPos.z, 9);
  if (shop) { openGunShopMenu(shop); return true; }
  const grocery = findNearestGrocery(state.playerPos.x, state.playerPos.z, 9);
  if (grocery) { openGroceryMenu(grocery); return true; }
  const clinic = findNearestGenderClinic(state.playerPos.x, state.playerPos.z, 9);
  if (clinic) { openClinicMenu(clinic); return true; }
  const safehouse = findNearestSafehouse(state.playerPos.x, state.playerPos.z, 8.5);
  if (safehouse) { openSafehouseMenu(safehouse); return true; }
  return false;
}

function scoreRangeImpact(projectile, start) {
  const delta = projectile.pos.subtract(start);
  const lengthSq = delta.lengthSquared();
  if (lengthSq <= 1e-8) return false;
  let point = null;
  let nearest = Infinity;
  for (const target of firingRangeSys.targets) {
    if (!target.alive) continue;
    const center = new BABYLON.Vector3(target.pos.x, target.pos.y + 1.1, target.pos.z);
    const fraction = Math.max(0, Math.min(1, BABYLON.Vector3.Dot(center.subtract(start), delta) / lengthSq));
    if (fraction >= nearest) continue;
    const impact = start.add(delta.scale(fraction));
    if (BABYLON.Vector3.DistanceSquared(impact, center) >= 1.6 ** 2) continue;
    point = impact;
    nearest = fraction;
  }
  const result = point && firingRangeSys.tryHit(point);
  if (!result) return false;
  projectile.rangeShot.scored = true;
  triggerHitmarker(true);
  if (result.score > state.rangeBest) { state.rangeBest = result.score; saveProgress(); }
  showBanner(`HOLO-HIT ${result.zone.toUpperCase()} +${result.pts} · RANGE SCORE ${result.score} (BEST ${state.rangeBest})`, '#22d3ee', 2.0);
  return true;
}

// ---- Input Handling (Keyboard, Mouse Pointer-Lock, Drag Fallback & Touch) ----
const keys = new Set();
let mouseDown = false;
let firePressed = false;
let jumpKeyPressed = false;
let dragging = false;
let pointerLockPending = false;
let pointerLockUnavailable = false;
let lastMouseX = 0, lastMouseY = 0;

window.addEventListener('keydown', (e) => {
  if (!state.started || graphicsLost) return;
  const code = e.code;
  if ((e.ctrlKey || e.metaKey) && code === 'KeyW') {
    e.preventDefault();
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (code === 'Space' || code.startsWith('Arrow')) e.preventDefault();
  // Slice 13: H opens help, Esc/P pauses (Esc resumes). Help closes first.
  // Phone closes first on Esc/U (never pauses through it).
  if (state.dialogueOpen && code === 'Escape') {
    closeNpcDialogue();
    return;
  }
  // Civilian street talk: Y/1 = agree, N/2 = disagree. Only two options.
  if (state.dialogueOpen && civTalkSession && !civTalkSession.done) {
    if (code === 'KeyY' || code === 'Digit1') { answerCivTalk(true); return; }
    if (code === 'KeyN' || code === 'Digit2') { answerCivTalk(false); return; }
  }
  // Photo mode owns Esc / P / H / O while open (never pauses or helps through it).
  if (state.photoOpen) {
    if (code === 'Escape' || code === 'KeyP' || code === 'KeyO') {
      if (!e.repeat) window.GraveGainGame?.togglePhotoMode?.(false);
      return;
    }
    if (code === 'KeyH' && !e.repeat) {
      document.body.classList.toggle('photo-hide-ui');
      return;
    }
  }
  if (code === 'KeyH' && !e.repeat && !state.mapOpen && !state.phoneOpen && !state.showcaseOpen && !state.photoOpen) {
    toggleHelp();
    return;
  }
  if (code === 'KeyO' && !e.repeat && !state.mapOpen && !state.phoneOpen && !state.showcaseOpen && !state.helpOpen && !state.paused && !state.hypercubeOpen && !state.dialogueOpen) {
    window.GraveGainGame?.togglePhotoMode?.();
    return;
  }
  if (state.helpOpen) {
    if (code === 'Escape' || code === 'KeyH') toggleHelp(false);
    return;
  }
  if (code === 'Escape' || code === 'KeyP') {
    if (state.phoneOpen) {
      if (!e.repeat && (code === 'Escape' || code === 'KeyU')) togglePhone(false);
    } else if (state.mapOpen) {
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
  // Showcase swallows all gameplay keys while open (drive input frozen).
  if (state.showcaseOpen) {
    if (code === 'KeyG' || code === 'Escape') closeShowcase();
    else if (code === 'KeyE') buyShowcasePaint();
    else if (code === 'KeyR') repairShowcaseCar();
    else if (code === 'KeyC' && showcaseCar) {
      if (state.cash >= cloakFee()) {
        addCash(-cloakFee());
        state.wanted = 0; state.heat = 0; state.heatState = 'clean';
        state.searchTimer = 0; state.wantedCooldown = 0;
        vehicleMgr.resprayVehicle(showcaseCar);
        try { audio.playRespray?.(); } catch { /* cue is best-effort */ }
        saveProgress();
        showBanner('SHOWCASE CLOAKED · WANTED CLEARED', '#22c55e', 2.6);
      } else showBanner('CLOAK DENIED — INSUFFICIENT CREDITS', '#f97316', 2.2);
    }
    return;
  }
  // Smartphone on U (phone stays live-world; Esc/U closes, never pauses through).
  if (code === 'KeyI' && !e.repeat) {
    toggleHypercube();
    return;
  }
  if (state.hypercubeOpen) {
    if (code === 'Escape' || code === 'KeyI') toggleHypercube(false);
    return;
  }
  if (code === 'KeyU') {
    if (!e.repeat && !state.mapOpen && !state.paused && !state.helpOpen) togglePhone();
    return;
  }
  if (state.phoneOpen) {
    if (code === 'Escape' || code === 'KeyU') togglePhone(false);
    return;
  }
  // G: garage-context (showcase near a bay, else set starter) · X: recall starter.
  if (code === 'KeyG') {
    if (!e.repeat && !state.mapOpen && !state.paused && !state.helpOpen) {
      const nearBay = GARAGES.some((g) => Math.hypot(g.x - state.playerPos.x, g.z - state.playerPos.z) < 14);
      if (nearBay) openShowcase();
      else if (state.playerVehicle) setStarterVehicle(state.playerVehicle);
      else { const near = vehicleMgr.findNearestVehicle(state.playerPos, 7.2); if (near) setStarterVehicle(near); }
    }
    return;
  }
  if (code === 'KeyX') {
    if (!e.repeat && !state.mapOpen && !state.paused && !state.helpOpen) {
      const s = placeStarterNearPlayer(6);
      const message = s ? `${s.spec.name.toUpperCase()} PARKED NEARBY`
        : getStarterVehicle() ? 'NO CLEAR SPACE TO PARK NEARBY' : 'NO STARTER SET — ENTER A RIDE THEN PRESS G';
      showBanner(message, s ? '#22c55e' : '#f97316', 2.4);
    }
    return;
  }
  if (document.hidden || e.repeat) return;
  // Slice 13: coach step 0 clears on the first move key.
  if (code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD' ||
      code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight') {
    advanceTutorial(0);
  }
  keys.add(code);
  if (code === 'Space') jumpKeyPressed = true;

  if (code === 'KeyF') toggleVehicle();
  else if (code === 'KeyE') {
    const shopMenu = document.getElementById('ggd-shop-menu');
    if (shopMenu && !shopMenu.classList.contains('hidden')) {
      shopMenu.classList.add('hidden');
    } else if (!tryInteriorPortal() && !tryGunShopOrClinic() && !tryGarageMenu() && !buyAtKiosk() && !tryTalkPedestrian()) {
      toggleVehicle();
    }
  } else if (code === 'KeyX' && !e.repeat) {
    toggleWaypointAutopilot();
  } else if (code === 'KeyV' || code === 'KeyC') {
    state.firstPerson = !state.firstPerson;
    camTransition = 0.25;
    if (!state.playerVehicle) charMgr.playerAvatar.root.setEnabled(!state.firstPerson);
    try { charMgr.setFirstPersonVisible?.(state.firstPerson); } catch { /* rig not ready */ }
    showBanner(state.firstPerson ? 'CAMERA: FIRST-PERSON' : 'CAMERA: THIRD-PERSON', '#38bdf8', 1.8);
  } else if (code === 'KeyR') {
    if (state.playerVehicle) {
      const st = audio.cycleRadio();
      const dj = funnyReady() ? pickFunnyRadio() : '';
      showBanner(dj || `RADIO: ${st.name}`, '#a78bfa', dj ? 3.4 : 2.0);
    } else if (!e.repeat) {
      tryReload();
      if (funnyReady() && Math.random() < 0.35) {
        const bark = pickFunnyPlayerBark(1);
        if (bark) pushToast(bark, '#94a3b8');
      }
    }
  } else if (code === 'KeyT') {
    toggleTaxiJob();
  } else if (code === 'KeyL') {
    const todAnchors = [0.38, 0.50, 0.70];
    let best = 0;
    let bestD = 1;
    for (let i = 0; i < todAnchors.length; i++) {
      const d = Math.min(Math.abs(state.dayPhase - todAnchors[i]), 1 - Math.abs(state.dayPhase - todAnchors[i]));
      if (d < bestD) { bestD = d; best = i; }
    }
    state.dayPhase = todAnchors[(best + 1) % todAnchors.length];
    const labels = ['AFTERNOON', 'SUNSET', 'NEON NIGHT'];
    showBanner(`TIME OF DAY · ${labels[(best + 1) % labels.length]}`, '#fde68a', 1.5);
  } else if (code === 'KeyK') {
    const raining = worldSys.toggleRain();
    showBanner(raining ? 'WEATHER: NEON RAIN' : 'WEATHER: CLEAR SKY', '#38bdf8', 1.8);
  } else if (code === 'KeyN') {
    startMission((state.activeMissionIdx + 1) % MISSIONS.length);
  } else if (canUseWeapons() && /^Digit[0-9]$/.test(code)) {
    // Digit1→0 … Digit9→8, Digit0→9 (first 10 weapons); [ ] cycle the rest
    selectWeapon((Number(code.slice(-1)) + 9) % 10);
  }
  else if (canUseWeapons() && code === 'BracketLeft') selectWeapon(state.weaponIdx - 1);
  else if (canUseWeapons() && code === 'BracketRight') selectWeapon(state.weaponIdx + 1);
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (!keys.has('ShiftLeft') && !keys.has('ShiftRight')) state.isSprinting = false;
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

function finishMouseInput(e) {
  if (e.pointerType !== 'mouse') return;
  if (e.type === 'pointercancel' || !(e.buttons & 1)) {
    mouseDown = false;
    dragging = false;
  }
  if (e.type === 'pointercancel' || !(e.buttons & 2)) state.aiming = false;
}
window.addEventListener('pointerup', finishMouseInput, { capture: true });
window.addEventListener('pointercancel', finishMouseInput, { capture: true });

function acceptsCanvasInput() {
  return state.started && !graphicsLost && !state.mapOpen && !state.phoneOpen &&
    !state.hypercubeOpen && !state.dialogueOpen && !state.photoOpen &&
    !state.paused && !state.helpOpen;
}

function clickToFly(e) {
  const ride = state.playerVehicle;
  if (!ride?.spec.canFly || state.showcaseOpen || state.bustFreeze > 0 || state.flatlineTimer > 0 ||
      (ride.spec.allowDriveby && !WEAPONS[state.weaponIdx].melee)) return false;

  const bounds = canvas.getBoundingClientRect();
  const locked = document.pointerLockElement === canvas;
  const x = locked ? bounds.width * 0.5 : e.clientX - bounds.left;
  const y = locked ? bounds.height * 0.5 : e.clientY - bounds.top;
  const ray = scene.createPickingRay(x, y, null, camera);
  const depth = 48 + BABYLON.Vector3.Distance(ray.origin, ride.pos);
  const target = ray.origin.add(ray.direction.scale(depth));
  target.x = Math.max(WORLD_BOUNDS.minX + 6, Math.min(WORLD_BOUNDS.maxX - 6, target.x));
  target.z = Math.max(WORLD_BOUNDS.minZ + 6, Math.min(WORLD_BOUNDS.maxZ - 6, target.z));
  const floor = city.getSurfaceHeight(target.x, target.z, ride.pos.y, 1.8);
  target.y = Math.min(88, Math.max(floor + 0.85, target.y));
  ride.autopilot = false;
  ride.clickFlightTarget = target;
  return true;
}

function onPointerLockError() {
  if (!pointerLockPending) return;
  pointerLockPending = false;
  pointerLockUnavailable = true;
}

function beginMouseFire(e) {
  if (!state.showcaseOpen && !canUseWeapons()) return;
  dragging = document.pointerLockElement !== canvas;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
  if (!state.showcaseOpen) mouseDown = firePressed = true;
  if (dragging) canvas.setPointerCapture(e.pointerId);
}

function applyLook(yaw, pitch) {
  if (state.showcaseOpen && showcaseCar) {
    turnShowcaseCamera(yaw, pitch);
    return;
  }
  if (state.playerVehicle) {
    turnVehicleCamera(yaw, pitch);
  } else {
    // Aim-down-sights steadies the look.
    const sens = adsSensitivityMultiplier(state.aiming, !!state.playerVehicle);
    state.playerYaw += yaw * sens;
    state.playerPitch = Math.max(-1.45, Math.min(0.75, state.playerPitch + pitch * sens));
  }
}

window.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || !acceptsCanvasInput()) return;
  // A mouse with one button already held reports the next press or release
  // as pointermove. Keep fire and aim independent when both buttons are used.
  if (e.button !== -1) {
    finishMouseInput(e);
    if (e.target === canvas || document.pointerLockElement === canvas) {
      if (e.button === 0 && (e.buttons & 1) && !clickToFly(e)) beginMouseFire(e);
      if (e.button === 2 && (e.buttons & 2)) state.aiming = true;
    }
  }
  if (document.pointerLockElement === canvas) {
    const mx = Number.isFinite(e.movementX) ? Math.max(-120, Math.min(120, e.movementX)) : 0;
    const my = Number.isFinite(e.movementY) ? Math.max(-120, Math.min(120, e.movementY)) : 0;
    applyLook(mx * 0.0024, my * 0.0022);
  } else if (dragging && !aimLookPointer) {
    if (!(e.buttons & 1)) {
      dragging = false;
      mouseDown = false;
      return;
    }
    applyLook((e.clientX - lastMouseX) * 0.004, (e.clientY - lastMouseY) * 0.003);
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  }
}, { capture: true });

let aimLookPointer = null;
let canvasLookPointer = null;
canvas.addEventListener('pointerdown', (e) => {
  if (!acceptsCanvasInput()) return;
  if (e.pointerType === 'mouse' && e.button === 2 && !aimLookPointer) {
    // Dedicated right-drag aim/look works without pointer lock and does not fire.
    // Holding right mouse is also aim-down-sights (desktop + touch-drag).
    e.preventDefault();
    state.aiming = true;
    if (document.pointerLockElement !== canvas) {
      aimLookPointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    }
    return;
  }
  if (e.button !== 0) return;
  if (e.pointerType === 'mouse') {
    audio.ensureCtx();
    if (clickToFly(e)) return;
    if (pointerLockPending) return;
    if (document.pointerLockElement !== canvas && !pointerLockUnavailable && canvas.requestPointerLock) {
      // Babylon can suppress compatibility mouse events. Request capture from
      // the trusted pointer event while the user gesture is still active.
      pointerLockPending = true;
      try {
        canvas.requestPointerLock()?.catch(onPointerLockError);
        return;
      } catch {
        onPointerLockError();
      }
    }
    beginMouseFire(e);
    return;
  }
  if (canvasLookPointer) return;
  canvasLookPointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
  canvas.setPointerCapture(e.pointerId);
}, { capture: true });
canvas.addEventListener('pointermove', (e) => {
  if (!acceptsCanvasInput()) return;
  if (aimLookPointer?.id === e.pointerId && document.pointerLockElement !== canvas) {
    if (e.pointerType === 'mouse' && !(e.buttons & 2)) {
      aimLookPointer = null;
      state.aiming = false;
      return;
    }
    const dx = e.clientX - aimLookPointer.x;
    const dy = e.clientY - aimLookPointer.y;
    applyLook(dx * 0.004, dy * 0.003);
    aimLookPointer.x = e.clientX;
    aimLookPointer.y = e.clientY;
    return;
  }
  if (canvasLookPointer?.id !== e.pointerId) return;
  if (e.pointerType === 'mouse' && e.buttons === 0) {
    canvasLookPointer = null;
    return;
  }
  if (document.pointerLockElement !== canvas) {
    applyLook((e.clientX - canvasLookPointer.x) * 0.009, (e.clientY - canvasLookPointer.y) * 0.007);
  }
  canvasLookPointer.x = e.clientX;
  canvasLookPointer.y = e.clientY;
}, { capture: true });
canvas.addEventListener('pointerup', (e) => {
  if (aimLookPointer?.id === e.pointerId) aimLookPointer = null;
  if (canvasLookPointer?.id === e.pointerId) canvasLookPointer = null;
  if (e.button === 2) state.aiming = false;
}, { capture: true });
canvas.addEventListener('lostpointercapture', (e) => {
  if (aimLookPointer?.id === e.pointerId) { aimLookPointer = null; state.aiming = false; }
  if (canvasLookPointer?.id === e.pointerId) canvasLookPointer = null;
  if (e.pointerType === 'mouse') finishMouseInput(e);
});

window.addEventListener('wheel', (e) => {
  if (!acceptsCanvasInput() || !e.deltaY) return;
  if (state.showcaseOpen && showcaseCar) {
    showcaseCam.dist = Math.max(6, Math.min(22, showcaseCam.dist + (e.deltaY > 0 ? 1.2 : -1.2)));
    return;
  }
  if (canUseWeapons()) selectWeapon(state.weaponIdx + Math.sign(e.deltaY));
});

// Touch Controls
const touchState = { moveX: 0, moveY: 0, fire: false, boost: false, ascend: false, descend: false, jumpPressed: false };
const fireButton = document.getElementById('btn-fire');
let firePointerId = null;
let padId = null;

function releaseGameplayInputs() {
  keys.clear();
  if (state.playerVehicle) state.playerVehicle.clickFlightTarget = null;
  mouseDown = false;
  firePressed = false;
  jumpKeyPressed = false;
  dragging = false;
  state.aiming = false;
  padId = null;
  Object.assign(touchState, { moveX: 0, moveY: 0, fire: false, boost: false, ascend: false, descend: false, jumpPressed: false });
  const fireId = firePointerId;
  firePointerId = null;
  if (fireId != null && fireButton?.hasPointerCapture(fireId)) fireButton.releasePointerCapture(fireId);
  const aimPointerId = aimLookPointer?.id;
  aimLookPointer = null;
  const pointerId = canvasLookPointer?.id;
  canvasLookPointer = null;
  if (aimPointerId != null && canvas.hasPointerCapture(aimPointerId)) canvas.releasePointerCapture(aimPointerId);
  if (pointerId != null && canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
}

window.addEventListener('blur', () => {
  releaseGameplayInputs();
  pointerLockUnavailable = false;
});
document.addEventListener('pointerlockchange', () => {
  pointerLockPending = false;
  pointerLockUnavailable = false;
  if (document.pointerLockElement !== canvas) {
    releaseGameplayInputs();
  } else if (!acceptsCanvasInput()) {
    document.exitPointerLock();
  }
});
document.addEventListener('pointerlockerror', onPointerLockError);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseGameplayInputs();
  if (document.hidden) flushSave();
  updateAudioPause();
  framePacer.reset();
  resetRenderTiming();
  lastTime = performance.now();
});
window.addEventListener('pagehide', () => flushSave());
const touchPad = document.getElementById('touch-move');
if (touchPad) {
  let ox = 0, oy = 0;
  touchPad.addEventListener('touchstart', (e) => {
    if (state.mapOpen || state.phoneOpen || document.hidden) return;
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
fireButton?.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !canUseWeapons() || firePointerId != null) return;
  fireButton.setPointerCapture(e.pointerId);
  firePointerId = e.pointerId;
  touchState.fire = true;
  firePressed = true;
});
fireButton?.addEventListener('lostpointercapture', (e) => {
  if (e.pointerId !== firePointerId) return;
  firePointerId = null;
  touchState.fire = false;
});
fireButton?.addEventListener('click', (e) => {
  if (e.detail === 0 && canUseWeapons()) firePressed = true;
});
ui.aim?.addEventListener('click', () => {
  if (!canUseWeapons()) return;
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
  if (state.phoneOpen || state.showcaseOpen) return;
  state.firstPerson = !state.firstPerson;
  camTransition = 0.25;
  if (!state.playerVehicle) charMgr.playerAvatar.root.setEnabled(!state.firstPerson);
  try { charMgr.setFirstPersonVisible?.(state.firstPerson); } catch { /* rig not ready */ }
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
    groceryStores: GROCERY_STORES,
    questGivers: QUEST_GIVERS,
    missionPins: collectMapMissionPins(),
    gigSteps: collectActiveMissionSteps(),
    unlockedSafehouses: state.unlockedSafehouses,
    drones: [...(worldSys.drones || [])],
    cash: state.cash,
    wanted: state.wanted,
    heatState: state.heatState,
    garageCooldown: state.garageCooldown,
    time: state.time,
    lastKnownPos: state.lastKnownPos,
    searchTimer: state.searchTimer,
  });
}

/** Pins for story + gig mission starts (and active step) on the tactical map. */
function collectMapMissionPins() {
  return MISSIONS.map((m, i) => {
    const step = m.steps?.[0];
    if (!step || !Number.isFinite(step.x) || !Number.isFinite(step.z)) return null;
    const active = state.activeMissionIdx === i;
    const done = state.completedMissions.includes(m.id);
    return {
      id: m.id,
      name: m.title,
      x: active && m.steps[state.missionStep] ? m.steps[state.missionStep].x : step.x,
      z: active && m.steps[state.missionStep] ? m.steps[state.missionStep].z : step.z,
      kind: m.type === 'gig' ? 'gig' : 'story',
      active,
      done,
      giver: m.giver,
      reward: m.reward,
    };
  }).filter(Boolean);
}

/** Remaining steps of the active mission for multi-dot GPS preview. */
function collectActiveMissionSteps() {
  if (state.activeMissionIdx < 0) return [];
  const m = MISSIONS[state.activeMissionIdx];
  if (!m?.steps?.length) return [];
  return m.steps.slice(state.missionStep).map((step, i) => ({
    x: step.x,
    z: step.z,
    color: i === 0 ? '#38bdf8' : '#7dd3fc',
    label: step.prompt || m.title,
  }));
}

function toggleFullMap(force) {
  state.mapOpen = force !== undefined ? force : !state.mapOpen;
  mapModal.classList.toggle('hidden', !state.mapOpen);
  resetRenderTiming();
  updateAudioPause();
  if (state.mapOpen) {
    releaseGameplayInputs();
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
    window.GraveGainGame?.togglePhotoMode?.(false); // one fullscreen flow at a time
    updateMapLists();
    drawCurrentFullMap();
    advanceTutorial(3); // Slice 13: coach step 3 clears on first map open.
  }
}

// ---- Smartphone (U / touch): holo-slab overlay, live world, guarded cues ----
const phoneModal = document.getElementById('phone-modal');

function setPhoneTab(tab) {
  const valid = ['fleet', 'map', 'gigs', 'garage', 'radio', 'contacts'];
  const next = valid.includes(tab) ? tab : 'fleet';
  if (state.phoneTab === next) { applyPhoneTab(); return; }
  state.phoneTab = next;
  nudgePhoneHand({ swipe: 'auto', glitch: 0.5 });
  applyPhoneTab();
  try { audio.playUiHover?.(); } catch { /* cue is best-effort */ }
  saveProgress();
}

function applyPhoneTab() {
  const tab = state.phoneTab || 'fleet';
  for (const btn of document.querySelectorAll('[data-ptab]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.ptab === tab));
  }
  for (const panel of document.querySelectorAll('[data-pscreen]')) {
    panel.classList.toggle('hidden', panel.dataset.pscreen !== tab);
  }
}

function togglePhone(force) {
  if (!state.started || typeof graphicsLost !== 'undefined' && graphicsLost || !phoneModal) return;
  const next = force !== undefined ? force : !state.phoneOpen;
  if (next === state.phoneOpen) return;
  if (next) {
    if (state.mapOpen || state.paused || state.helpOpen) return;
    window.GraveGainGame?.togglePhotoMode?.(false); // one fullscreen flow at a time
    try { audio.playUiClick?.(); } catch { /* cue is best-effort */ }
    state.phonePrevFP = state.firstPerson;
    state.phoneOpen = true;
    state.firstPerson = true; // reading glass up: FP keeps the 3D context steady
    camTransition = 0.25;
    try { charMgr.playerAvatar.root.setEnabled(false); } catch { /* avatar not ready */ }
    phoneModal.classList.toggle('hidden', false);
    if (ui.interactPrompt) ui.interactPrompt.classList.add('hidden');
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
    renderPhoneFleet();
    renderPhoneServices();
    renderPhoneGigs();
    renderPhoneGarage();
    renderPhoneRadio();
    renderPhoneContacts();
    applyPhoneTab();
    refreshPhoneStatus();
    document.getElementById('phone-close-btn')?.focus();
  } else {
    state.phoneOpen = false;
    state.firstPerson = !!state.phonePrevFP;
    camTransition = 0.25;
    try {
      const isMicroRide = !!state.playerVehicle?.spec?.isMicro;
      if (!state.playerVehicle || isMicroRide) charMgr.playerAvatar.root.setEnabled(!state.firstPerson);
      charMgr.setFirstPersonVisible?.(state.firstPerson);
    } catch { /* avatar not ready */ }
    phoneModal.classList.toggle('hidden', true);
    try { audio.playUiClick?.(); } catch { /* cue is best-effort */ }
    if (!state.paused && !state.mapOpen && state.started) canvas.focus?.();
  }
}

function refreshPhoneStatus() {
  if (ui.phoneClock) ui.phoneClock.textContent = ui.clock?.textContent || '15:00';
  if (ui.phoneContext) ui.phoneContext.textContent = `NEO-DC · ${state.heatState?.toUpperCase() || 'CLEAN'} · ${'★'.repeat(state.wanted || 0) || '☆☆☆☆☆'}`;
}

function renderPhoneFleet() {
  const host = ui.phoneFleetList;
  if (!host) return;
  const favs = normalizeFavoriteUids(state.fleetFavoriteUids);
  const ordered = [...(state.ownedFleet || [])].sort((a, b) => {
    const af = favs.includes(a.uid) ? 0 : 1;
    const bf = favs.includes(b.uid) ? 0 : 1;
    return af - bf;
  });
  const rows = ordered.map((e) => {
    const live = vehicleMgr.vehicles.find((c) => c && ensureVehicleUid(c) === e.uid);
    const active = e.uid === state.starterVehicleUid;
    const fav = favs.includes(e.uid);
    return `<div class="phone-fleet-row" style="display:flex;gap:6px;align-items:stretch;margin-bottom:6px">
      <button type="button" data-fleet-fav="${e.uid}" title="Favorite (max ${FLEET_FAVORITES_MAX})" style="min-width:44px">${fav ? '★' : '☆'}</button>
      <button type="button" data-fleet-uid="${e.uid}" style="flex:1;text-align:left"><strong>${e.typeId.toUpperCase()}${active ? ' · STARTER' : ''}${fav ? ' · FAV' : ''}</strong><span>${live ? `HULL ${Math.round(live.hp)}/${live.maxHp}` : 'IN STORAGE'} · ${e.paintId || 'stock'}</span></button>
    </div>`;
  }).join('');
  host.innerHTML = rows || '<p class="phone-hint">No owned rides yet — press F near a parked car.</p>';
  if (rows) host.insertAdjacentHTML('beforeend', `<p class="phone-hint">★ favorites pin to the top (${favs.length}/${FLEET_FAVORITES_MAX}). Tap a ride to set starter.</p>`);
  host.querySelectorAll('[data-fleet-fav]').forEach((b) => {
    b.addEventListener('click', (ev) => {
      ev.stopPropagation();
      state.fleetFavoriteUids = toggleFavoriteUid(state.fleetFavoriteUids, b.dataset.fleetFav);
      state.phoneTap = 1;
      saveProgress();
      renderPhoneFleet();
      showBanner(state.fleetFavoriteUids.includes(b.dataset.fleetFav) ? 'FAVORITE SAVED' : 'FAVORITE CLEARED', '#22d3ee', 1.6);
    });
  });
  host.querySelectorAll('[data-fleet-uid]').forEach((b) => {
    b.addEventListener('click', () => {
      state.starterVehicleUid = b.dataset.fleetUid;
      const live = vehicleMgr.vehicles.find((c) => c && ensureVehicleUid(c) === state.starterVehicleUid);
      if (live && state.ownedVehicles.includes(live.id)) setStarterVehicle(live, true);
      state.phoneTap = 1;
      saveProgress();
      renderPhoneFleet();
      showBanner('STARTER UPDATED', '#22c55e', 1.8);
    });
  });
}

function renderPhoneServices() {
  const host = ui.phoneServiceList;
  if (!host || host.childElementCount) return;
  for (const [type, locations] of [
    ['Garage', GARAGES],
    ['Gear kiosk', KIOSKS],
    ['Gun shop', GUN_SHOPS],
    ['Grocery', GROCERY_STORES],
    ['Safehouse', SAFEHOUSES],
    ['Side quest', QUEST_GIVERS.map((g) => ({ id: `qg-${g.id}`, name: `${g.name} · ${g.title}`, x: g.post.x, z: g.post.z }))],
  ]) {
    for (const location of locations) {
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = `<strong>${type} · ${location.name}</strong><span>SET GPS PIN</span>`;
      b.addEventListener('click', () => { selectMapWaypoint(location); refreshPhoneStatus(); });
      host.append(b);
    }
  }
}

function renderPhoneGigs() {
  const host = ui.phoneGigList;
  if (!host) return;
  host.innerHTML = MISSIONS.map((m, i) => {
    const done = state.completedMissions.includes(m.id);
    const active = state.activeMissionIdx === i;
    const cd = state.activeGigTimers[m.id] || 0;
    const offered = state.gigOffers.includes(m.id);
    const action = active ? 'RESTART' : cd > 0 ? `COOLDOWN ${Math.ceil(cd)}S` : done ? 'REPLAY' : offered ? 'START · OFFERED' : 'START';
    return `<button data-pgig="${i}" ${cd > 0 ? 'disabled' : ''}><strong>${m.title}${active ? ' · ACTIVE' : ''}</strong><span>${m.giver} · ₡${m.reward} · ${action}</span></button>`;
  }).join('');
  host.querySelectorAll('[data-pgig]').forEach((b) => b.addEventListener('click', () => {
    startMission(Number(b.dataset.pgig));
    renderPhoneGigs();
  }));
}

function renderPhoneGarage() {
  const host = ui.phonePaintList;
  if (!host) return;
  host.innerHTML = (CUSTOM_PAINTS || []).map((p) => `<button data-paint="${p.id}"><strong>${p.name}</strong><span>₡${p.cost} · AT PAY 'N' CLOAK BAY</span></button>`).join('');
  host.querySelectorAll('[data-paint]').forEach((b) => b.addEventListener('click', () => {
    const p = (CUSTOM_PAINTS || []).find((x) => x.id === b.dataset.paint);
    if (p) showBanner(`${p.name} · ₡${p.cost} · DRIVE INTO A CLOAK GARAGE TO APPLY`, '#22d3ee', 2.6);
    state.phoneTap = 1;
  }));
}

function renderPhoneRadio() {
  const host = ui.phoneRadioList;
  if (!host) return;
  host.innerHTML = RADIO_STATIONS.map((s) => `<button data-radio="${s.id}"><strong>${s.name}</strong><span>${s.bpm ? `${s.bpm} BPM · ${s.style || ''}` : 'MUTED'}</span></button>`).join('');
  host.querySelectorAll('[data-radio]').forEach((b) => b.addEventListener('click', () => {
    const st = audio.setRadio ? audio.setRadio(b.dataset.radio) : audio.cycleRadio();
    showBanner(`RADIO: ${st.name}`, '#a78bfa', 2.0);
  }));
}

function renderPhoneContacts() {
  const host = ui.phoneContactList;
  if (!host || host.childElementCount) return;
  const dial = (label, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<strong>${label[0]}</strong><span>${label[1]}</span>`;
    b.addEventListener('click', fn);
    host.append(b);
  };
  dial(['FIXER · K-MAMA', 'Next offered gig / open gig board'], () => {
    const next = MISSIONS.findIndex((m) => state.gigOffers.includes(m.id));
    if (next >= 0) { togglePhone(false); startMission(next); }
    else setPhoneTab('gigs');
  });
  dial(['MECHANIC · OCTANE', 'GPS: nearest cloak garage'], () => {
    const g = [...GARAGES].sort((a, b) => (Math.hypot(a.x - state.playerPos.x, a.z - state.playerPos.z) - Math.hypot(b.x - state.playerPos.x, b.z - state.playerPos.z)))[0];
    if (g) { selectMapWaypoint(g); refreshPhoneStatus(); }
  });
  dial(['DEALER · CANAL DOC', 'GPS: nearest gear kiosk'], () => {
    const k = [...KIOSKS].sort((a, b) => (Math.hypot(a.x - state.playerPos.x, a.z - state.playerPos.z) - Math.hypot(b.x - state.playerPos.x, b.z - state.playerPos.z)))[0];
    if (k) { selectMapWaypoint(k); refreshPhoneStatus(); }
  });
  dial(['DISPATCH · CYBER-CAB', 'Toggle taxi fare job'], () => toggleTaxiJob());
  dial(['INFORMANT · STATIC', 'Snitch the heat readout'], () => showBanner(`HEAT: ${state.heatState?.toUpperCase()} · WANTED ${'★'.repeat(state.wanted || 0) || 'NONE'}`, '#f87171', 2.4));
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
    saveProgress();
    flushSave();
  } else {
    // Close Manage Saves drawer + wipe arming when resuming.
    try { resetPauseSavesUi?.(); } catch { /* wired below */ }
  }
  updateAudioPause();
}

let wipeConfirmStep = 0;
function resetPauseSavesUi() {
  wipeConfirmStep = 0;
  document.getElementById('pause-saves-panel')?.classList.add('hidden');
  document.getElementById('pause-manage-saves')?.setAttribute('aria-expanded', 'false');
  const wipe = document.getElementById('pause-wipe-save');
  wipe?.classList.remove('wipe-armed', 'wipe-final');
  if (wipe) wipe.textContent = 'WIPE SAVE…';
  const st = document.getElementById('pause-wipe-status');
  if (st) { st.textContent = ''; st.classList.add('hidden'); }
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
  // Rebuild services each open so grocery / side-quest pins stay current.
  if (services) {
  services.innerHTML = '';
  for (const [type, locations] of [
    ['Garage', GARAGES],
    ['Gear kiosk', KIOSKS],
    ['Gun shop', GUN_SHOPS],
    ['Grocery', GROCERY_STORES],
    ['Safehouse', SAFEHOUSES],
    ['Side quest', QUEST_GIVERS.map((g) => ({
      id: `qg-${g.id}`,
      name: `${g.name} · ${g.title}`,
      x: g.post.x,
      z: g.post.z,
    }))],
  ]) {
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
  const missionPinsHost = document.getElementById('map-mission-pins');
  if (missionPinsHost) {
    const pins = collectMapMissionPins();
    missionPinsHost.innerHTML = pins.map((p) => {
      const tag = p.active ? 'ACTIVE' : p.done ? 'DONE' : p.kind === 'gig' ? 'GIG' : 'STORY';
      return `<button type="button" class="gig-btn ${p.active ? 'active' : ''} ${p.done ? 'done' : ''}" data-mpin="${p.id}">
        <strong>${p.name}</strong><span>${tag} · ${p.giver || 'Fixer'} · ₡${p.reward || 0} · SET GPS</span>
      </button>`;
    }).join('');
    missionPinsHost.querySelectorAll('[data-mpin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pin = pins.find((p) => p.id === btn.dataset.mpin);
        if (pin) selectMapWaypoint(pin);
      });
    });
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
      const saga = CAMPAIGN_BY_ID[m.id];
      const blurb = saga?.briefLong || m.brief || m.objectiveText || '';
      const actTag = saga?.sagaAct ? ` · ACT ${saga.sagaAct}` : '';
      return `<button class="gig-btn ${active ? 'active' : ''} ${done ? 'done' : ''}" data-midx="${i}" ${cd > 0 ? 'disabled' : ''} title="${String(blurb).replace(/"/g, '&quot;')}">
        <strong>${m.title}${actTag}</strong>
        <span>${m.giver} · ₡${m.reward}${careerTag} · ${action}${record}</span>
        <small style="display:block;color:#94a3b8;margin-top:4px">${String(blurb).slice(0, 140)}${blurb.length > 140 ? '…' : ''}</small>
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
  try {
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
      b.setAttribute('aria-pressed', String(g.id === state.genderId));
      b.title = g.desc;
      b.style.cssText = 'flex:1;min-width:140px;padding:8px;border-radius:8px;border:1px solid rgba(56,189,248,0.5);background:#0b1526;color:#f1f5f9;cursor:pointer';
      if (g.id === state.genderId) { b.style.outline = '2px solid #f472b6'; }
      b.addEventListener('click', () => {
        state.genderId = applyGenderToAvatar(charMgr, g.id);
        saveProgress();
        for (const x of row.querySelectorAll('[data-gender-pick]')) {
          x.style.outline = '';
          x.setAttribute('aria-pressed', 'false');
        }
        b.style.outline = '2px solid #f472b6';
        b.setAttribute('aria-pressed', 'true');
      });
      row.appendChild(b);
    }
    wrap.appendChild(row);
    // Envoy-loadout column in the spread menu; fall back to the old flow.
    const col = document.getElementById('tcol-pickers');
    if (col) col.appendChild(wrap);
    else {
      const modeChoices = host.querySelector('.mode-choices');
      if (modeChoices && modeChoices.parentNode === host) host.insertBefore(wrap, modeChoices);
      else host.appendChild(wrap);
    }
  } catch (err) {
    console.warn('initGenderPicker skipped', err);
  }
})();

// ---- Title-screen starter picker + spawn-with-starter toggle (mirrors initGenderPicker pattern) ----
(function initStarterPicker() {
  try {
    const host = document.querySelector('#overlay .title-card');
    if (!host || document.getElementById('ggd-starter-pick')) return;
    autoAdoptStarter();
    const selectedStarter = getStarterVehicle();
    const wrap = document.createElement('div');
    wrap.id = 'ggd-starter-pick';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Choose your starter ride');
    wrap.style.cssText = 'margin:12px 0;padding:10px;border:1px solid rgba(56,189,248,0.4);border-radius:10px;background:rgba(12,20,36,0.6)';
    const title = document.createElement('div');
    title.innerHTML = '<strong>CHOOSE YOUR STARTER</strong> <small style=color:#94a3b8>(G in-game re-sets it · X recalls it)</small>';
    title.style.marginBottom = '8px';
    wrap.appendChild(title);
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
    for (const def of STARTER_FLEET_DEF) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.starterPick = def.typeId;
      b.textContent = def.label;
      b.title = def.label;
      b.setAttribute('aria-pressed', String(selectedStarter?.spec.id === def.typeId));
      b.style.cssText = 'flex:1;min-width:140px;padding:8px;border-radius:8px;border:1px solid rgba(56,189,248,0.5);background:#0b1526;color:#f1f5f9;cursor:pointer';
      if (selectedStarter?.spec.id === def.typeId) b.style.outline = '2px solid #38bdf8';
      b.addEventListener('click', () => {
        const cand = findStarterCandidate(vehicleMgr.vehicles, def.typeId);
        if (cand && !state.ownedVehicles.includes(vehicleFingerprint(cand))) {
          state.ownedVehicles.push(vehicleFingerprint(cand));
          grantVehicleOwnership(cand);
        }
        const target = cand || getStarterVehicle();
        if (target) { setStarterVehicle(target, true); showBanner(`${target.spec.name.toUpperCase()} SET AS STARTER`, '#22c55e', 2.2); }
        for (const x of row.querySelectorAll('[data-starter-pick]')) {
          x.style.outline = '';
          x.setAttribute('aria-pressed', 'false');
        }
        b.style.outline = '2px solid #38bdf8';
        b.setAttribute('aria-pressed', 'true');
        saveProgress();
      });
      row.appendChild(b);
    }
    wrap.appendChild(row);
    const opt = document.createElement('label');
    opt.style.cssText = 'display:flex;gap:8px;align-items:center;margin-top:8px;color:#e2e8f0;cursor:pointer';
    const box = document.createElement('input');
    box.type = 'checkbox'; box.id = 'ggd-spawn-with-starter'; box.checked = !!state.spawnWithStarter;
    box.addEventListener('change', () => { state.spawnWithStarter = box.checked; saveProgress(); });
    opt.appendChild(box);
    opt.appendChild(document.createTextNode('Spawn with starter beside me (Start + respawn)'));
    wrap.appendChild(opt);
    const col2 = document.getElementById('tcol-pickers');
    if (col2) col2.appendChild(wrap);
    else {
      const modeChoices = host.querySelector('.mode-choices');
      if (modeChoices && modeChoices.parentNode === host) host.insertBefore(wrap, modeChoices);
      else host.appendChild(wrap);
    }
  } catch (err) {
    console.warn('initStarterPicker skipped', err);
  }
})();

// ---- Character creation (first screen): envoy + look + ride, then enter ----
function markPicked(row, btn, accent) {
  for (const x of row.querySelectorAll('button')) {
    x.style.outline = '';
    x.setAttribute('aria-pressed', 'false');
  }
  btn.style.outline = `2px solid ${accent}`;
  btn.setAttribute('aria-pressed', 'true');
}
function initCreationScreen() {
  const screen = document.getElementById('creation');
  if (!screen) return;
  try {
    const gRow = document.getElementById('creation-genders');
    gRow.innerHTML = '';
    for (const g of GENDER_OPTIONS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `${g.label} · ${g.pronouns}`;
      b.title = g.desc;
      b.setAttribute('aria-pressed', String(g.id === state.genderId));
      if (g.id === state.genderId) b.style.outline = '2px solid #f472b6';
      b.addEventListener('click', () => {
        state.genderId = applyGenderToAvatar(charMgr, g.id);
        saveProgress();
        markPicked(gRow, b, '#f472b6');
      });
      gRow.appendChild(b);
    }
    const oRow = document.getElementById('creation-outfits');
    oRow.innerHTML = '';
    for (const o of charMgr.PLAYER_OUTFITS || []) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = o.label || o.id;
      b.title = o.label || o.id;
      b.setAttribute('aria-pressed', String(o.id === state.outfitId));
      if (o.id === state.outfitId) b.style.outline = '2px solid #38bdf8';
      b.addEventListener('click', () => {
        if (typeof charMgr.setPlayerOutfit === 'function') state.outfitId = charMgr.setPlayerOutfit(o.id);
        saveProgress();
        markPicked(oRow, b, '#38bdf8');
      });
      oRow.appendChild(b);
    }
    const sRow = document.getElementById('creation-starters');
    sRow.innerHTML = '';
    autoAdoptStarter();
    const selectedStarter = getStarterVehicle();
    for (const def of STARTER_FLEET_DEF) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = def.label;
      b.title = def.label;
      b.setAttribute('aria-pressed', String(selectedStarter?.spec.id === def.typeId));
      if (selectedStarter?.spec.id === def.typeId) b.style.outline = '2px solid #facc15';
      b.addEventListener('click', () => {
        const cand = findStarterCandidate(vehicleMgr.vehicles, def.typeId);
        if (cand && !state.ownedVehicles.includes(vehicleFingerprint(cand))) {
          state.ownedVehicles.push(vehicleFingerprint(cand));
          grantVehicleOwnership(cand);
        }
        const target = cand || getStarterVehicle();
        if (target) setStarterVehicle(target, true);
        saveProgress();
        markPicked(sRow, b, '#facc15');
      });
      sRow.appendChild(b);
    }
    const spawnBox = document.getElementById('creation-spawn-check');
    if (spawnBox) {
      spawnBox.checked = !!state.spawnWithStarter;
      spawnBox.addEventListener('change', () => { state.spawnWithStarter = spawnBox.checked; saveProgress(); });
    }
    document.getElementById('creation-enter')?.addEventListener('click', () => {
      screen.classList.add('hidden');
      overlay.classList.remove('hidden');
      document.getElementById('start-btn')?.focus();
    });
    document.getElementById('creation-quick-start')?.addEventListener('click', () => {
      screen.classList.add('hidden');
      setSelectedGameMode('openworld');
      launchSelectedMode({ forceStarter: true });
    });
    // Creation is the entry point: title menu waits behind it.
    overlay.classList.add('hidden');
    screen.classList.remove('hidden');
  } catch (err) {
    console.warn('initCreationScreen skipped', err);
  }
}
initCreationScreen();

// ---- Mode select (Campaign / Open World / Battle Royale) ----
function setSelectedGameMode(modeId) {
  if (modeId === 'battleroyale') return; // navigates away via href
  if (modeId !== 'campaign' && modeId !== 'openworld') modeId = 'openworld';
  state.gameMode = modeId;
  const meta = GAME_MODES[modeId];
  for (const btn of document.querySelectorAll('.mode-choices [data-mode]')) {
    const on = btn.getAttribute('data-mode') === modeId;
    btn.classList.toggle('mode-selected', on);
    if (btn.tagName === 'BUTTON') btn.setAttribute('aria-pressed', String(on));
  }
  const blurb = document.getElementById('mode-blurb');
  if (blurb && meta) blurb.textContent = meta.blurb;
  const start = document.getElementById('start-btn');
  if (start) start.textContent = modeId === 'campaign' ? '▶ Launch Campaign' : '▶ Launch Open World';
}

for (const btn of document.querySelectorAll('.mode-choices [data-mode]')) {
  if (btn.tagName !== 'BUTTON') continue;
  btn.addEventListener('click', () => setSelectedGameMode(btn.getAttribute('data-mode')));
}
setSelectedGameMode(state.gameMode === 'campaign' ? 'campaign' : 'openworld');

document.getElementById('campaign-brief-start')?.addEventListener('click', () => {
  const id = state.campaignTravel?.missionId || nextStoryMissionId(state.completedMissions) || 'm1';
  startCampaignMission(id);
});
document.getElementById('campaign-brief-travel')?.addEventListener('click', () => {
  closeCampaignBriefing();
  state.campaignPhase = 'travel';
  showBanner('OPEN WORLD LEG — REACH THE MARKER WHEN READY · OR OPEN THE BRIEFING FROM THE RIBBON', '#94a3b8', 3.6);
  updateCampaignRibbon();
});

// ---- HUD & Title Buttons ----
function launchSelectedMode({ forceStarter = false } = {}) {
  audio.ensureCtx();
  state.genderId = applyGenderToAvatar(charMgr, state.genderId);
  state.started = true;
  overlay.classList.add('hidden');
  hud.classList.remove('hidden');
  try { if (scene.isActiveMeshesFrozen) scene.unfreezeActiveMeshes(); } catch { /* optional */ }
  // Preload 25k funny-line banks; merge into NPC ambient once ready.
  ensureFunnyLines().then(() => {
    mergeFunnyNpcInto(NPC_LINES);
    const world = pickFunnyWorld(0);
    if (world) pushToast(world, '#67e8f9');
  }).catch(() => { /* funny banks optional */ });
  autoAdoptStarter();
  if (forceStarter || state.spawnWithStarter) {
    const s = placeStarterNearPlayer(6);
    if (s) showBanner(`${s.spec.name.toUpperCase()} READY BESIDE YOU · F TO DRIVE · G TO CHANGE STARTER`, '#38bdf8', 4.0);
    else showBanner('WELCOME TO NEO-WASHINGTON D.C. · PRESS F NEAR A CAR TO DRIVE', '#38bdf8', 4.5);
  } else {
    showBanner('WELCOME TO NEO-WASHINGTON D.C. · PRESS F NEAR A CAR TO DRIVE', '#38bdf8', 4.5);
  }
  if (isCampaignMode()) {
    const nextId = nextStoryMissionId(state.completedMissions) || 'm1';
    const idx = storyMissionIndex(nextId);
    // Don't leave the default activeMissionIdx=0 tracking m1 until the player confirms the briefing.
    state.activeMissionIdx = -1;
    state.missionStep = 0;
    if (state.campaignPhase === 'travel' && state.campaignTravel) {
      showBanner(epicTravelBanner(state.campaignTravel), '#38bdf8', 4.5);
      state.customWaypoint = {
        x: state.campaignTravel.x,
        z: state.campaignTravel.z,
        name: state.campaignTravel.title,
      };
    } else if (idx >= 0) {
      const target = travelTargetFor(nextId, MISSIONS);
      openCampaignBriefing(target);
      showBanner(`CAMPAIGN · ${CAMPAIGN.logline}`, '#facc15', 5.5);
    }
    updateCampaignRibbon();
  } else {
    startTutorial(false); // Slice 13: first-run coach resumes at the saved step; no-op when done.
  }
  saveProgress();
}
document.getElementById('start-btn').addEventListener('click', () => launchSelectedMode());
document.getElementById('btn-map').addEventListener('click', () => toggleFullMap());
document.getElementById('close-map-btn').addEventListener('click', () => toggleFullMap(false));
document.getElementById('btn-radio').addEventListener('click', () => {
  const st = audio.cycleRadio();
  const dj = funnyReady() ? pickFunnyRadio() : '';
  showBanner(dj || `RADIO: ${st.name}`, '#a78bfa', dj ? 3.4 : 2.0);
});
// Retinal-implant hand gestures: the FP hands swipe/tap the eye-projector
// whenever the player works the phone or inventory UI.
let phoneSwipeDir = 1;
function nudgePhoneHand({ tap = 0, swipe = 0, glitch = 0, cssPulse = true } = {}) {
  if (!state.started) return;
  if (!(state.phoneOpen || state.hypercubeOpen)) return;
  if (tap) state.phoneTap = Math.max(state.phoneTap || 0, Math.min(1, tap));
  if (swipe) {
    phoneSwipeDir = swipe < 0 ? -1 : 1;
    // Alternate swipe direction so back-and-forth browsing reads as gestures.
    if (swipe === 'auto') phoneSwipeDir = (phoneSwipeDir || 1) > 0 ? -1 : 1;
    state.phoneSwipe = swipe === 'auto' ? phoneSwipeDir : Math.max(-1, Math.min(1, swipe));
  }
  if (glitch) state.phoneGlitch = Math.max(state.phoneGlitch || 0, Math.min(1, glitch));
  if (cssPulse) {
    for (const sel of ['#phone-modal .phone-shell', '#hypercube-panel']) {
      const el = document.querySelector(sel);
      if (!el || el.classList.contains('hidden')) continue;
      el.classList.remove('glitching');
      void el.offsetWidth;
      el.classList.add('glitching');
      setTimeout(() => el.classList.remove('glitching'), 450);
    }
  }
}
// Mouse travel over either implant UI reads as a hand swipe (throttled).
document.addEventListener('mousemove', (e) => {
  if (!state.started || state.paused) return;
  if (!state.phoneOpen && !state.hypercubeOpen) return;
  if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
  if (state.time - (state.phoneLastGesture || -99) < 0.18) return;
  state.phoneLastGesture = state.time;
  nudgePhoneHand({ swipe: 'auto', glitch: 0.3, cssPulse: false });
}, { passive: true });
// Taps / selections punch harder.
phoneModal?.addEventListener('click', () => nudgePhoneHand({ tap: 1, glitch: 0.6 }));
ui.hypercubePanel?.addEventListener('click', () => nudgePhoneHand({ tap: 1, glitch: 0.6 }));

// Smartphone wiring (U key + touch button; live world, guarded cues).
document.getElementById('btn-hypercube')?.addEventListener('click', () => toggleHypercube());
document.getElementById('hypercube-close')?.addEventListener('click', () => toggleHypercube(false));
document.getElementById('btn-phone')?.addEventListener('click', () => {
  if (!state.started) return;
  togglePhone();
});
document.getElementById('btn-phone-touch')?.addEventListener('click', () => {
  if (!state.started || state.mapOpen || state.paused || state.helpOpen) return;
  togglePhone();
});
document.getElementById('phone-close-btn')?.addEventListener('click', () => togglePhone(false));
for (const btn of document.querySelectorAll('[data-ptab]')) {
  btn.addEventListener('click', () => setPhoneTab(btn.dataset.ptab));
}
document.getElementById('phone-clear-wp')?.addEventListener('click', () => selectMapWaypoint(state.customWaypoint || { x: state.playerPos.x, z: state.playerPos.z }));
document.getElementById('phone-lights')?.addEventListener('click', () => {
  if (state.playerVehicle) { vehicleMgr.toggleHeadlights?.(state.playerVehicle); showBanner('HEADLIGHTS TOGGLED', '#fde68a', 1.5); }
  else showBanner('GARAGE REMOTE NEEDS A RIDE · PRESS F NEAR A CAR', '#94a3b8', 2.0);
});
document.getElementById('phone-siren')?.addEventListener('click', () => {
  if (state.playerVehicle) { vehicleMgr.toggleSiren?.(state.playerVehicle); showBanner('SIREN TOGGLED', '#f87171', 1.5); }
  else showBanner('NO VEHICLE LINKED', '#94a3b8', 2.0);
});
document.getElementById('phone-autopilot')?.addEventListener('click', () => {
  if (state.playerVehicle) { vehicleMgr.toggleAutopilot?.(state.playerVehicle); showBanner('AUTOPILOT TOGGLED', '#38bdf8', 1.5); }
  else showBanner('NO VEHICLE LINKED', '#94a3b8', 2.0);
});
document.getElementById('phone-pin-garage')?.addEventListener('click', () => {
  const g = [...GARAGES].sort((a, b) => (Math.hypot(a.x - state.playerPos.x, a.z - state.playerPos.z) - Math.hypot(b.x - state.playerPos.x, b.z - state.playerPos.z)))[0];
  if (g) selectMapWaypoint(g);
});
document.getElementById('phone-abandon-gig')?.addEventListener('click', () => { abandonGig(); renderPhoneGigs(); });
// Starter-car showcase modal wiring.
document.getElementById('showcase-buy')?.addEventListener('click', buyShowcasePaint);
document.getElementById('showcase-repair')?.addEventListener('click', repairShowcaseCar);
document.getElementById('showcase-cloak-btn')?.addEventListener('click', () => {
  if (!showcaseCar) return;
  if (state.cash < cloakFee()) { showBanner(`CLOAK NEEDS ₡${cloakFee()}`, '#f97316', 2.2); return; }
  addCash(-cloakFee()); state.wanted = 0; state.heat = 0; state.heatState = 'clean';
  state.searchTimer = 0; state.wantedCooldown = 0;
  vehicleMgr.resprayVehicle(showcaseCar);
  try { audio.playRespray?.(); } catch { /* cue is best-effort */ }
  saveProgress();
  showBanner('SHOWCASE CLOAKED · WANTED CLEARED', '#22c55e', 2.6);
});
document.getElementById('showcase-lights')?.addEventListener('click', () => {
  if (!showcaseCar) return;
  vehicleMgr.toggleHeadlights(showcaseCar);
  try { audio.playUiClick?.(); } catch { /* cue is best-effort */ }
  renderShowcasePanel(GARAGES.find((g) => Math.hypot(g.x - state.playerPos.x, g.z - state.playerPos.z) < 14));
});
document.getElementById('showcase-siren')?.addEventListener('click', () => {
  if (!showcaseCar || !showcaseCar.spec.isPolice) return;
  vehicleMgr.toggleSiren(showcaseCar);
  try { audio.playUiClick?.(); } catch { /* cue is best-effort */ }
  renderShowcasePanel(GARAGES.find((g) => Math.hypot(g.x - state.playerPos.x, g.z - state.playerPos.z) < 14));
});
document.getElementById('showcase-close')?.addEventListener('click', () => closeShowcase());
document.getElementById('btn-time').addEventListener('click', () => {
  const todAnchors = [0.38, 0.50, 0.70];
  let best = 0, bestD = 1;
  for (let i = 0; i < todAnchors.length; i++) {
    const d = Math.min(Math.abs(state.dayPhase - todAnchors[i]), 1 - Math.abs(state.dayPhase - todAnchors[i]));
    if (d < bestD) { bestD = d; best = i; }
  }
  state.dayPhase = todAnchors[(best + 1) % todAnchors.length];
  const labels = ['AFTERNOON', 'SUNSET', 'NEON NIGHT'];
  showBanner(`TIME OF DAY · ${labels[(best + 1) % labels.length]}`, '#fde68a', 1.5);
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
  if (canUseWeapons()) selectWeapon(state.weaponIdx + 1);
}
document.getElementById('weapon-name').addEventListener('click', cycleWeaponFromUi);
ui.btnWeapon?.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  cycleWeaponFromUi();
});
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
const pauseSavesPanel = document.getElementById('pause-saves-panel');
const pauseManageSaves = document.getElementById('pause-manage-saves');
const pauseWipeBtn = document.getElementById('pause-wipe-save');
const pauseWipeStatus = document.getElementById('pause-wipe-status');

function setPauseSavesOpen(open) {
  if (!pauseSavesPanel || !pauseManageSaves) return;
  pauseSavesPanel.classList.toggle('hidden', !open);
  pauseManageSaves.setAttribute('aria-expanded', String(!!open));
  if (!open) resetPauseSavesUi();
  else {
    // Opening keeps panel visible; only clear wipe arming.
    wipeConfirmStep = 0;
    pauseWipeBtn?.classList.remove('wipe-armed', 'wipe-final');
    if (pauseWipeBtn) pauseWipeBtn.textContent = 'WIPE SAVE…';
    if (pauseWipeStatus) { pauseWipeStatus.textContent = ''; pauseWipeStatus.classList.add('hidden'); }
    pauseSavesPanel.classList.remove('hidden');
    pauseManageSaves.setAttribute('aria-expanded', 'true');
  }
}

pauseManageSaves?.addEventListener('click', () => {
  const open = pauseSavesPanel?.classList.contains('hidden');
  setPauseSavesOpen(open);
});

document.getElementById('pause-save')?.addEventListener('click', () => {
  saveProgress();
  showBanner('PROGRESS SAVED · CASH · GIG · SHARDS · SETTINGS', '#22c55e', 2.5);
});

pauseWipeBtn?.addEventListener('click', () => {
  wipeConfirmStep += 1;
  if (wipeConfirmStep === 1) {
    pauseWipeBtn.classList.add('wipe-armed');
    pauseWipeBtn.textContent = 'CLICK AGAIN · THIS ERASES EVERYTHING';
    if (pauseWipeStatus) {
      pauseWipeStatus.textContent = 'Step 1/3 — wipe is irreversible (cash, gigs, shards, settings).';
      pauseWipeStatus.classList.remove('hidden');
    }
    return;
  }
  if (wipeConfirmStep === 2) {
    pauseWipeBtn.classList.remove('wipe-armed');
    pauseWipeBtn.classList.add('wipe-final');
    pauseWipeBtn.textContent = 'FINAL CLICK · THEN CONFIRM DIALOG';
    if (pauseWipeStatus) {
      pauseWipeStatus.textContent = 'Step 2/3 — one more click, then a browser confirm.';
      pauseWipeStatus.classList.remove('hidden');
    }
    return;
  }
  // Step 3: two browser confirms still required (5 total gated actions).
  if (!window.confirm('WIPE SAVE PERMANENTLY?\n\nCash, gigs, shards, tutorial & settings reset to defaults.\nThis cannot be undone.')) {
    resetPauseSavesUi();
    setPauseSavesOpen(true);
    return;
  }
  if (!window.confirm('Last chance: wipe this save and reload Neo-D.C. from scratch?')) {
    resetPauseSavesUi();
    setPauseSavesOpen(true);
    return;
  }
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(SAVE_KEY_V2);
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
function setHudText(el, value) {
  if (el && el.textContent !== value) el.textContent = value;
}

const prevHudStyle = {
  speedOpacity: '',
  chScale: '',
  hpVal: -1,
  armorMax: -1,
  armorVal: -1,
  heatColor: '',
  vehBoost: -1,
  vehHp: -1,
  compassTransform: '',
  compassOpacity: ''
};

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
  minimumRenderScaleIndex = renderScales.length - 1;
  qualityGov.setMinTier(minimumRenderScaleIndex);
  setRenderScale(minimumRenderScaleIndex);
  graphicsLost = false;
  graphicsStatus.classList.add('hidden');
  if (document.activeElement === graphicsRetry) {
    (state.started && !state.mapOpen ? canvas : document.getElementById(state.mapOpen ? 'close-map-btn' : 'start-btn')).focus();
  }
  lastTime = performance.now();
  framePacer.reset();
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

// Resolve walking against nearby vehicle hulls. Low roofs become platforms,
// while the oriented body footprint blocks the player from passing through cars.
function resolveOnFootVehicleCollision(position, previousY) {
  let roofFloor = -Infinity;
  const playerRadius = 0.65;
  for (const vehicle of vehicleMgr?.vehicles || []) {
    const spec = vehicle?.spec;
    if (!spec || !vehicle.pos || vehicle.driver === 'player') continue;
    const dx = position.x - vehicle.pos.x;
    const dz = position.z - vehicle.pos.z;
    if (dx * dx + dz * dz > 9 ** 2) continue;

    const sin = Math.sin(vehicle.rotY || 0);
    const cos = Math.cos(vehicle.rotY || 0);
    let localX = dx * cos - dz * sin;
    let localZ = dx * sin + dz * cos;
    const bodyHalfW = Math.max(0.45, spec.w * 0.5);
    const bodyHalfL = Math.max(0.65, spec.l * 0.5);
    const roofY = vehicle.pos.y + spec.h * 1.18;
    const cabLen = spec.id === 'van' ? spec.l * 0.82 : spec.l * 0.52;
    const roofHalfW = spec.w * 0.4;
    const roofHalfL = cabLen * 0.425;
    const roofOffsetZ = spec.id === 'van' ? -0.15 : -0.22;
    const onRoofFootprint = Math.abs(localX) <= roofHalfW + 0.22
      && Math.abs(localZ - roofOffsetZ) <= roofHalfL + 0.22;
    const canLandOnRoof = !spec.isMicro && !spec.canFly && onRoofFootprint
      && previousY >= roofY - 0.3 && position.y <= roofY + 0.08;
    if (canLandOnRoof) roofFloor = Math.max(roofFloor, roofY);

    const playerFeet = position.y;
    const playerHead = position.y + 1.9;
    const vehicleTop = vehicle.pos.y + spec.h * 1.18;
    if (canLandOnRoof || playerFeet >= vehicleTop - 0.2 || playerHead <= vehicle.pos.y + 0.12) continue;

    const nearestX = Math.max(-bodyHalfW, Math.min(bodyHalfW, localX));
    const nearestZ = Math.max(-bodyHalfL, Math.min(bodyHalfL, localZ));
    const outX = localX - nearestX;
    const outZ = localZ - nearestZ;
    const distSq = outX * outX + outZ * outZ;
    if (distSq >= playerRadius * playerRadius) continue;
    if (distSq > 1e-6) {
      const distance = Math.sqrt(distSq);
      const scale = (playerRadius - distance) / distance;
      localX += outX * scale;
      localZ += outZ * scale;
    } else {
      const pushX = bodyHalfW + playerRadius - Math.abs(localX);
      const pushZ = bodyHalfL + playerRadius - Math.abs(localZ);
      if (pushX < pushZ) localX = (localX < 0 ? -1 : 1) * (bodyHalfW + playerRadius);
      else localZ = (localZ < 0 ? -1 : 1) * (bodyHalfL + playerRadius);
    }
    position.x = vehicle.pos.x + localX * cos + localZ * sin;
    position.z = vehicle.pos.z - localX * sin + localZ * cos;
  }
  return roofFloor;
}

function optimizeStaticScene() {
  try { scene.cleanCachedTextureBuffer(); } catch { /* ignore */ }
  for (const m of scene.meshes) {
    if (!m || m.isDisposed?.()) continue;
    if (m.isPickable === false && !m.skeleton && (!m.animations || m.animations.length === 0)) {
      m.doNotSyncBoundingInfo = true;
    }
  }
}

optimizeStaticScene();
let envUpdateAcc = 0.1;

engine.runRenderLoop(() => {
  const now = performance.now();
  if (document.hidden || graphicsLost) return;
  // Leave browser time for the DOM overlays while the 3D world is in the background.
  if (((!state.started && isSoftwareGL) || state.mapOpen || state.paused || state.helpOpen) && now - lastTime < 90) return;
  const pace = framePacer.shouldRender(now, false);
  if (!pace.render) return;
  const frameStart = performance.now();
  const frameSeconds = (now - lastTime) / 1000;
  const rawDt = Math.min(0.05, Math.max(0.001, frameSeconds));
  const hotwireDt = Math.min(0.25, Math.max(rawDt, frameSeconds));
  lastTime = now;

  const dt = rawDt;
  state.time += dt;
  // Hypercube food buffs tick every frame; inventory itself is never cleared on death/arrest.
  state.activeBuffs = tickBuffs(state.hypercube, state.time);
  if (state.hp > effectiveMaxHp()) state.hp = effectiveMaxHp();
  updateFoodDrops(dt);
  updateCashDrops(dt);
  if (state.hypercubeOpen && (state.time * 2 | 0) !== ((state.time - dt) * 2 | 0)) refreshHypercubePanel();
  // World ambient funny PA / pigeon / drone lines (~every 18–28s while playing).
  if (state.started && !state.paused && !state.mapOpen && funnyReady()) {
    if (!state._funnyWorldAt) state._funnyWorldAt = state.time + 12 + Math.random() * 8;
    if (state.time >= state._funnyWorldAt) {
      state._funnyWorldAt = state.time + 18 + Math.random() * 10;
      const ambient = pickFunnyWorld(Math.floor(state.time));
      if (ambient && !state.dialogueOpen && !state.hypercubeOpen) pushToast(ambient, '#94a3b8');
    }
  }

  // Dynamic Day/Sunset/Night Cycle (1 full cycle ~ 4.5 minutes)
  if (state.photoOpen && state.photoTime != null) {
    state.dayPhase = state.photoTime; // photo mode pinned the sky
  } else if (state.started && !state.mapOpen && !state.paused && !state.helpOpen) {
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
  envUpdateAcc += dt;
  const shouldUpdateEnv = state.photoOpen || envUpdateAcc >= 0.1;
  if (shouldUpdateEnv) envUpdateAcc = 0;
  if (shouldUpdateEnv) city.updateTimeOfDay(state.dayPhase, hemi, dirLight, districtFog, districtHaze, stormCover, camera.position.y, isIndoors());
  // Camera-front streaming: chunks prefer the view cone so zone crosses fill ahead first.
  const viewFwd = forwardFromCamera(camera);
  city.update(
    state.time,
    dt,
    { x: camera.position.x, y: camera.position.y, z: camera.position.z, fx: viewFwd.x, fz: viewFwd.z },
    isSoftwareGL ? 0 : Math.max(0, 3 - renderScaleIndex),
  );
  try { gunShopSys.update(state.time); } catch { /* ignore */ }
  try { firingRangeSys.update(state.time, dt); } catch { /* ignore */ }
  try { grocerySys.update(state.time); } catch { /* ignore */ }
  try { genderClinicSys.update(state.time); } catch { /* ignore */ }
  try { safehouseSys.update(state.time); } catch { /* ignore */ }
  if (shouldUpdateEnv) skySys.updateSky(state.dayPhase, state.time, skyPosition, districtFog, stormCover, renderScaleIndex);
  const slice7Daylight = Math.max(0, Math.min(1, (Math.sin(state.dayPhase * Math.PI * 2) + 0.25) / 1.1));
  updateSlice7Quality(dt, slice7Daylight);
  // BUILD-17: ease rim/fill + human AO off the same daylight value.
  setRigQualityTier(lightRig, renderScaleIndex);
  if (shouldUpdateEnv) updateLightingRig(lightRig, state.dayPhase, { stormCover });

  if (!state.started) {
    worldSys.update(dt, state.time, state.playerPos, 0, null, 'clean');
    // Cinematic orbiting skyline preview over the National Mall!
    const a = state.time * 0.14;
    camera.position.set(Math.cos(a) * 115, 42 + Math.sin(a * 2) * 8, Math.sin(a) * 95);
    camera.setTarget(camTargetScratch.set(10, 14, 0));
    scene.render();
    lastFrameGenMs = performance.now() - frameStart;
    lastFrameIntervalMs = frameSeconds * 1000;
    return;
  }

  // Slice 13: map / pause / help all freeze the sim (render-only, audio suspended).
  if (state.mapOpen || state.paused || state.helpOpen) {
    scene.render();
    lastFrameGenMs = performance.now() - frameStart;
    lastFrameIntervalMs = frameSeconds * 1000;
    return;
  }

  if (state.raceElapsed !== null) state.raceElapsed += dt;

  // FLATLINED → med-drone evac after FLATLINE_EVAC_DELAY (hp stays 0 for telemetry / death cam).
  if (state.flatlineTimer > 0) {
    state.flatlineTimer = Math.max(0, state.flatlineTimer - dt);
    if (state.flatlineTimer <= 0) wastedFlow();
  }

  if (state.flatlineTimer <= 0) {
    const regenTime = Math.max(0, dt - state.healthRegenDelay);
    state.healthRegenDelay = Math.max(0, state.healthRegenDelay - dt);
    state.hp = Math.min(effectiveMaxHp(), state.hp + regenTime * HEALTH_REGEN_PER_SECOND);
  }

  // Banner countdown
  if (state.bannerTimer > 0) {
    state.bannerTimer -= dt;
    if (state.bannerTimer <= 0) ui.banner.classList.add('hidden');
  }

  // Controls snapshot
  const wantsSprintInput = keys.has('ShiftLeft') || keys.has('ShiftRight') || touchState.boost;
  const cwMods = cyberwareMods(state.cyberwareOwned);
  const controls = {
    forward: keys.has('KeyW') || keys.has('ArrowUp') || touchState.moveY > 0.25,
    back: keys.has('KeyS') || keys.has('ArrowDown') || touchState.moveY < -0.25,
    left: keys.has('KeyA') || keys.has('ArrowLeft') || touchState.moveX < -0.25,
    right: keys.has('KeyD') || keys.has('ArrowRight') || touchState.moveX > 0.25,
    sprint: false,
    boost: keys.has('ShiftLeft') || keys.has('ShiftRight') || touchState.boost,
    jump: keys.has('Space') || jumpKeyPressed || touchState.ascend || touchState.jumpPressed,
    handbrake: keys.has('Space'),
    ascend: keys.has('Space') || touchState.ascend,
    descend: keys.has('KeyQ') || touchState.descend,
    turboRechargeMult: cwMods.rechargeMult,
    senseMult: cwMods.senseMult
  };

  jumpKeyPressed = false;
  touchState.jumpPressed = false;

  // Slice 4: BUSTED / FLATLINED freeze — ignore all controls while the fade / death cam holds.
  // Cuffed-kneel also locks input until booking.
  if (state.bustFreeze > 0 || state.flatlineTimer > 0 || state.cuffTimer > 0) {
    for (const k of Object.keys(controls)) controls[k] = false;
  }
  // Cockpit dash compass: live waypoint for the current ride (null on foot).
  try {
    controls.autopilotWp = (state.playerVehicle && state.playerVehicle.cockpit) ? (getActiveWaypoint() || null) : null;
  } catch (e) { controls.autopilotWp = null; }

  // ---- Update Player (On-Foot OR Driving) ----
  let onFootSpeed = 0;
  const cinActive = updateVehicleCinematic(dt);
  if (cinActive) {
    feel.onFootVx = 0;
    feel.onFootVz = 0;
    state.isSprinting = false;
    state.fireCd = Math.max(0, state.fireCd - dt);
    // Lock swim off during enter/exit/hijack so mid-cinematic never "drowns".
    try { charMgr.updateSwimState?.(false); } catch { /* ok */ }
    feel.swimWasInWater = false;
    feel.swimDiveBlend = 0;
    feel.swimSurgeBlend = 0;
    try { tickHumanPresence(charMgr.playerAvatar, state.time, dt, 0.7); } catch { /* ok */ }
  } else if (state.playerVehicle) {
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
    try { charMgr.updateSwimState?.(false); } catch { /* ok */ }
    feel.swimWasInWater = false;
    {
      const buffs = getFoodBuffs();
      state.stamina = Math.min(MAX_STAMINA, state.stamina + STAMINA_REGEN_PER_SECOND * (buffs.staminaRegen || 1) * dt);
      if (buffs.armorRegen > 0) {
        const cap = typeof maxArmorFor === 'function' ? maxArmorFor(state.cyberwareOwned) : 100;
        state.armor = Math.min(cap, state.armor + buffs.armorRegen * dt);
      }
    }
    feel.landDip = Math.max(0, feel.landDip - dt * 1.8);
    if (mobileAutoAim) updateMobileAim();
    // Drive-by: micro rides keep the fire cooldown ticking and fire on input; reload ticks too.
    state.fireCd = Math.max(0, state.fireCd - dt);
    if (v.spec.allowDriveby) {
      const rw = WEAPONS[state.weaponIdx];
      if (rw.reloading && updateReload(rw, dt) === 'done') {
        audio.playWeaponSwitch?.();
        if (ui.weaponAmmo) ui.weaponAmmo.textContent = ammoLabel(rw);
      }
      // Micro-rider mount: stand the avatar on the board deck while riding.
      if (v.spec.isMicro && v.micro && v.micro.rider && charMgr.playerAvatar && charMgr.playerAvatar.root.isEnabled()) {
        const wp = v.micro.rider.getAbsolutePosition();
        charMgr.playerAvatar.root.position.copyFrom(wp);
        charMgr.playerAvatar.root.rotation.y = v.rotY + (v.spec.microStyle === 'board' || String(v.spec.id).indexOf('hover') === 0 ? 0.55 : 0);
        const rs = v.riderState || { spdN: Math.min(1, Math.abs(v.speed || 0) / Math.max(1, v.spec.maxSpeed)), steer: v.steerVis || 0, braking: !!v.isDrifting, mountT: (v.micro && v.micro.mountT) || 0, sprint: Math.abs(v.speed || 0) > v.spec.maxSpeed * 0.72 };
        // Input-layer pose flags (vehicles.js owns physics state; main owns aim/fire input).
        rs.firing = !!(mouseDown || touchState.fire) && !WEAPONS[state.weaponIdx].melee;
        rs.aimYaw = mobileAimLock
          ? Math.atan2(mobileAimLock.point.x - v.pos.x, mobileAimLock.point.z - v.pos.z) - v.rotY
          : vehicleLook.yaw;
        rs.aimYaw = Math.atan2(Math.sin(rs.aimYaw), Math.cos(rs.aimYaw));
        rs.recoil = Math.max(0, Math.min(1, feel.recoilPitch / 0.30));
        poseMicroRider(charMgr.playerAvatar, v.spec.id, rs, state.time);
      }
    }
  } else {
    // On-Foot Movement with snappy acceleration & deceleration (+ swimming)
    const moveZ = (controls.forward ? 1 : 0) - (controls.back ? 1 : 0);
    const moveX = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
    const moving = moveZ !== 0 || moveX !== 0;
    const foodBuffs = getFoodBuffs();

    // Water probe every foot-control frame (Potomac / canal / basin / reflecting pool).
    const waterInfo = (typeof city.isWaterAt === 'function')
      ? city.isWaterAt(state.playerPos.x, state.playerPos.z)
      : { inWater: false, bankPos: null };
    const inWater = !!waterInfo.inWater;
    if (inWater && waterInfo.bankPos) {
      if (!feel.swimLastBank) feel.swimLastBank = waterInfo.bankPos.clone();
      else feel.swimLastBank.copyFrom(waterInfo.bankPos);
    }
    if (inWater && !feel.swimWasInWater) {
      feel.swimEnterT = SWIM.ENTER_SEC;
      // Dampen hard falls into the Potomac so entry feels buoyant, not a slam.
      if (state.playerVel.y < -4) state.playerVel.y *= 0.35;
      if (feel.traversal) feel.traversal = null;
    }
    if (!inWater && feel.swimWasInWater) {
      feel.swimExitT = SWIM.EXIT_SEC;
      feel.swimExitBank = feel.swimLastBank ? feel.swimLastBank.clone() : null;
      feel.swimExitPullT = SWIM.EXIT_PULL_SEC;
    }
    feel.swimWasInWater = inWater;
    feel.swimEnterT = Math.max(0, feel.swimEnterT - dt);
    feel.swimExitT = Math.max(0, feel.swimExitT - dt);
    feel.swimSurgeCd = Math.max(0, feel.swimSurgeCd - dt);
    feel.swimSurgeBlend = Math.max(0, feel.swimSurgeBlend - dt * 2.4);
    if (inWater && controls.descend) {
      feel.swimDiveBlend = Math.min(1, feel.swimDiveBlend + dt * 3.2);
    } else {
      feel.swimDiveBlend = Math.max(0, feel.swimDiveBlend - dt * 2.6);
    }

    const swimming = inWater;
    const canSprint = wantsSprintInput && moving && state.stamina > 1 && state.fireCd <= 0;
    state.isSprinting = canSprint;
    controls.sprint = canSprint;
    if (canSprint) {
      const drain = (STAMINA_DRAIN_PER_SECOND * (foodBuffs.staminaDrain || 1) * (swimming ? 0.72 : 1))
        / Math.max(0.5, cyberwareMods(state.cyberwareOwned).sprintMult);
      state.stamina = Math.max(0, state.stamina - drain * dt);
    }
    else state.stamina = Math.min(MAX_STAMINA, state.stamina + STAMINA_REGEN_PER_SECOND * (foodBuffs.staminaRegen || 1) * dt);
    if (foodBuffs.armorRegen > 0) {
      const cap = typeof maxArmorFor === 'function' ? maxArmorFor(state.cyberwareOwned) : 100;
      state.armor = Math.min(cap, state.armor + foodBuffs.armorRegen * dt);
    }
    const landSpd = (controls.sprint ? 14.8 * (foodBuffs.sprintSpeed || 1) : 8.8 * (foodBuffs.moveSpeed || 1));
    const swimSpd = (controls.sprint ? SWIM.SPRINT_SPEED : SWIM.SPEED) * (foodBuffs.moveSpeed || 1);
    // Grabbed by Metro-Sec: cuffed shuffle, heavy but not rooted (sprint can still break the 2.4m grip).
    const grabSlow = (state.arrestOfficer && !state.playerVehicle && state.cuffTimer <= 0) ? 0.35 : 1;
    const spd = (swimming ? swimSpd : landSpd) * grabSlow;

    let targetVx = 0, targetVz = 0;
    if (moveZ !== 0 || moveX !== 0) {
      const len = Math.hypot(moveX, moveZ);
      const nx = moveX / len, nz = moveZ / len;
      const sin = Math.sin(state.playerYaw), cos = Math.cos(state.playerYaw);
      targetVx = (sin * nz + cos * nx) * spd;
      targetVz = (cos * nz - sin * nx) * spd;
    }

    // Jump into a vault/mantle when a ledge is in front (grounded or air).
    if (!swimming && !feel.traversal && controls.jump && !feel.wasJumpHeld) {
      beginTraversal(targetVx, targetVz);
    }
    if (feel.traversal) {
      feel.wasJumpHeld = controls.jump;
      onFootSpeed = advanceTraversal(dt);
      try { charMgr.updateSwimState?.(false); } catch { /* ok */ }
    } else if (swimming) {
      const moveAccel = moving ? SWIM.ACCEL : SWIM.DRAG * 10;
      const moveBlend = 1 - Math.exp(-moveAccel * dt);
      feel.onFootVx += (targetVx - feel.onFootVx) * moveBlend;
      feel.onFootVz += (targetVz - feel.onFootVz) * moveBlend;
      if (!moving) {
        const drag = Math.exp(-SWIM.DRAG * 4 * dt);
        feel.onFootVx *= drag;
        feel.onFootVz *= drag;
      }
      const startX = state.playerPos.x;
      const startZ = state.playerPos.z;
      state.playerPos.x += feel.onFootVx * dt;
      state.playerPos.z += feel.onFootVz * dt;

      // Space = brief surge; Q/descend = dive (held).
      let surgeImpulse = 0;
      if (controls.jump && !feel.wasJumpHeld && feel.swimSurgeCd <= 0) {
        surgeImpulse = SWIM.SURGE_IMPULSE * (foodBuffs.jump || 1);
        feel.swimSurgeCd = SWIM.SURGE_CD;
        feel.swimSurgeBlend = 1;
        audio.playJump();
      }
      feel.wasJumpHeld = controls.jump;

      const surfaceY = sampleWaterSurfaceY(waterInfo);
      const buoyY = swimBuoyantY(surfaceY);
      const vert = integrateSwimVertical(
        state.playerPos.y, state.playerVel.y, buoyY, dt,
        {
          diveHold: controls.descend || feel.swimDiveBlend > 0.4,
          diveDepth: Math.max(feel.swimDiveBlend, controls.descend ? 1 : 0),
          surgeImpulse,
        }
      );
      state.playerPos.y = vert.y;
      state.playerVel.y = vert.vy;
      // Treat swimming as "grounded" for coyote-free UI, but not for land jumps.
      state.playerGrounded = false;
      feel.coyoteTimer = 0;
      feel.jumpBufferTimer = 0;

      city.resolveCircleCollision(state.playerPos, 0.65, 1.2);

      const distanceMoved = Math.min(
        Math.hypot(state.playerPos.x - startX, state.playerPos.z - startZ),
        Math.hypot(feel.onFootVx, feel.onFootVz) * dt
      );
      onFootSpeed = dt > 0 ? distanceMoved / dt : 0;
      feel.landDip = Math.max(0, feel.landDip - dt * 1.4);

      try {
        charMgr.updateSwimState?.(true, {
          speed: onFootSpeed,
          style: 'auto',
          dive: feel.swimDiveBlend,
          surge: feel.swimSurgeBlend,
        });
      } catch { /* ok */ }
    } else {
      const moveAccel = (moveZ !== 0 || moveX !== 0) ? 16 : 14;
      const moveBlend = 1 - Math.exp(-moveAccel * dt);
      feel.onFootVx += (targetVx - feel.onFootVx) * moveBlend;
      feel.onFootVz += (targetVz - feel.onFootVz) * moveBlend;
      const startX = state.playerPos.x;
      const startZ = state.playerPos.z;

      state.playerPos.x += feel.onFootVx * dt;
      state.playerPos.z += feel.onFootVz * dt;

      // Soft bank assist right after leaving water.
      if (feel.swimExitPullT > 0 && feel.swimExitBank) {
        softExitTowardBank(state.playerPos, feel.swimExitBank, dt);
        feel.swimExitPullT = Math.max(0, feel.swimExitPullT - dt);
      } else {
        feel.swimExitPullT = 0;
        feel.swimExitBank = null;
      }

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
        state.playerVel.y = 10.8 * (foodBuffs.jump || 1);
        state.playerGrounded = false;
        feel.coyoteTimer = 0;
        feel.jumpBufferTimer = 0;
        audio.playJump();
        worldSys.spawnDustBurst(state.playerPos, 5, 2.2);
      }

      const fromY = state.playerPos.y;
      const prevVy = state.playerVel.y;
      state.playerVel.y -= 28 * dt;
      state.playerPos.y += state.playerVel.y * dt;
      const stepHeight = state.playerGrounded ? 0.45 : 0.02;
      const terrainFloorY = city.getSurfaceHeight(state.playerPos.x, state.playerPos.z, fromY - PLAYER_FOOT_CLEARANCE, 0.55, stepHeight) + PLAYER_FOOT_CLEARANCE;
      const vehicleFloorY = resolveOnFootVehicleCollision(state.playerPos, fromY);
      const floorY = Math.max(terrainFloorY, vehicleFloorY);
      if (state.playerVel.y > 0) {
        const ceiling = city.getCeilingHeight(state.playerPos.x, state.playerPos.z, fromY + 1.9, 0.65);
        if (state.playerPos.y + 1.9 > ceiling) {
          state.playerPos.y = ceiling - 1.9;
          state.playerVel.y = 0;
        }
      }
      if (state.playerPos.y <= floorY) {
        if (!state.playerGrounded && prevVy < -5) {
          const impact = Math.min(1.6, Math.abs(prevVy) / 11) * (foodBuffs.fallResist || 1);
          feel.landDip = Math.min(0.40, impact * 0.22);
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
      // Stair/curb assist: walking into a riser lifts the feet (up to 0.65m,
      // below vault height) instead of burying the body; walking off a low
      // tread sticks the landing instead of going airborne every step.
      if (state.playerGrounded && !state.playerVehicle && state.playerVel.y <= 0.01) {
        const hSpd = Math.hypot(feel.onFootVx, feel.onFootVz);
        if (hSpd > 0.6) {
          const inv = 1 / hSpd;
          const ax = state.playerPos.x + feel.onFootVx * inv * 0.9;
          const az = state.playerPos.z + feel.onFootVz * inv * 0.9;
          const aheadFloor = city.getSurfaceHeight(ax, az, state.playerPos.y, 0.55, 1.1) + PLAYER_FOOT_CLEARANCE;
          const rise = aheadFloor - state.playerPos.y;
          // Up-steps need standing room (never pop onto a low deck you walked under).
          const headroom = rise > 0.001
            ? city.getCeilingHeight(ax, az, state.playerPos.y + 1.9, 0.65) - aheadFloor
            : 99;
          if (((rise > 0.001 && rise <= 0.65 && headroom > 1.7)) || (rise < -0.35 && rise >= -1.0)) {
            state.playerPos.y = aheadFloor;
            state.playerVel.y = 0;
            state.playerGrounded = true;
          }
        }
      }

      // Infinite procedural DC: no WORLD_BOUNDS clamp on state.playerPos
      city.resolveCircleCollision(state.playerPos, 0.65, 1.9);

      const distanceMoved = Math.min(
        Math.hypot(state.playerPos.x - startX, state.playerPos.z - startZ),
        Math.hypot(feel.onFootVx, feel.onFootVz) * dt
      );
      onFootSpeed = dt > 0 ? distanceMoved / dt : 0;
      feel.landDip = Math.max(0, feel.landDip - dt * 1.4);
      // Wall-slam stumble: sprinting into a collider scrubs speed, shakes the
      // camera and dips the body instead of dead-stopping (GTA-style fail).
      feel.stumbleCd = Math.max(0, (feel.stumbleCd || 0) - dt);
      {
        const want = Math.hypot(feel.onFootVx, feel.onFootVz) * dt;
        const wantSpeed = dt > 0 ? want / dt : 0;
        if (state.playerGrounded && !state.playerVehicle && want > 0.05 && feel.stumbleCd <= 0) {
          const blocked = want - distanceMoved;
          if (blocked > want * 0.55 && wantSpeed > 5) {
            feel.stumbleCd = 0.9;
            feel.onFootVx *= 0.35;
            feel.onFootVz *= 0.35;
            feel.landDip = Math.min(0.42, feel.landDip + 0.22);
            addTrauma(0.14);
            state.stamina = Math.max(0, state.stamina - 6);
            audio.playLand(0.5, city.getFootstepSurface(state.playerPos));
          }
        }
      }
      if (state.playerGrounded && onFootSpeed > 1.5) {
        const stride = controls.sprint ? 4.0 : 3.5;
        const cycle = Math.PI * 2;
        feel.bobPhase += distanceMoved / stride * cycle;
        if (feel.bobPhase >= cycle) {
          feel.bobPhase %= cycle;
          audio.playFootstep(controls.sprint, city.getFootstepSurface(state.playerPos));
        }
      }

      try { charMgr.updateSwimState?.(false); } catch { /* ok */ }
    }

    if (mobileAutoAim) updateMobileAim();

    // Update 3D Player Avatar & Equipped Weapon Mesh
    // (micro rides own the avatar through the rider-mount block above —
    // the on-foot walk cycle would stomp the ride stance, so it is skipped there).
    // Cinematic enter/exit/hijack owns the pose via updateVehicleCinematic.
    const ridingMicroForAvatar = !!(state.playerVehicle && state.playerVehicle.spec.isMicro);
    if (!ridingMicroForAvatar && !cinActive) {
      charMgr.playerAvatar.root.position.copyFrom(state.playerPos);
      charMgr.playerAvatar.root.rotation.x = 0;
      charMgr.playerAvatar.root.rotation.y = state.playerYaw;
      charMgr.playerAvatar.root.rotation.z = 0;
      charMgr.updatePlayerAvatarAnim(onFootSpeed, state.time, dt, mouseDown || touchState.fire);
      // Soft firearm low-ready when armed & not ADS — less snappy than binary aim.
      // Skip while swimming (arms own the stroke).
      const wpn = WEAPONS[state.weaponIdx];
      const avatarSwimming = !!charMgr.playerAvatar.isSwimming;
      if (!avatarSwimming && wpn && !wpn.melee && !(mouseDown || touchState.fire) && !state.aiming) {
        try {
          poseFirearmReady(charMgr.playerAvatar, 0.55, {
            aimYaw: 0,
            aimPitch: state.playerPitch * 0.25,
          });
        } catch { /* ok */ }
      }
      try {
        tickHumanPresence(
          charMgr.playerAvatar, state.time, dt,
          avatarSwimming ? (onFootSpeed < 0.5 ? 0.85 : 0.25) : (onFootSpeed < 0.4 ? 1 : 0.35)
        );
      } catch { /* ok */ }
      // Arrest acting: grabbed struggle (hands up, trembling) and cuffed
      // kneel (slumped, knees down). Runs last so it wins the pose stack.
      try {
        const pav = charMgr.playerAvatar;
        // Walk-cycle base orientation: lean adds onto it (never += onto a
        // stale value, or the pose integrates into a faceplant).
        const baseRX = pav.root.rotation.x;
        const baseRZ = pav.root.rotation.z;
        const isGrabbed = !!(state.arrestOfficer && !state.playerVehicle && state.cuffTimer <= 0);
        if (state.cuffTimer > 0) {
          pav.root.position.y -= 0.55;
          pav.root.rotation.x = 0.14;
          if (pav.torso) pav.torso.rotation.x = 0.22;
          if (pav.armL) pav.armL.rotation.set(-0.5, 0, 0.25);
          if (pav.armR) pav.armR.rotation.set(-0.5, 0, -0.25);
          if (pav.legL) pav.legL.rotation.set(1.05, 0, 0.08);
          if (pav.legR) pav.legR.rotation.set(0.95, 0, -0.08);
        } else if (isGrabbed) {
          const sh = Math.sin(state.time * 31) * 0.07;
          const sh2 = Math.sin(state.time * 47 + 1.3) * 0.05;
          if (pav.armL) pav.armL.rotation.set(-2.45 + sh, 0, 0.5 + sh2);
          if (pav.armR) pav.armR.rotation.set(-2.45 - sh, 0, -0.5 - sh2);
          if (pav.torso) pav.torso.rotation.x = -0.16;
          pav.root.rotation.x = -0.08 + sh * 0.3;
        } else if (!state.playerVehicle) {
          // Physics posture: hunch into a sprint, roll into strafes, sink
          // with hard landings and stumbles. Subtle — the walk cycle owns it.
          const hSpd = Math.hypot(feel.onFootVx, feel.onFootVz);
          const sy2 = Math.sin(state.playerYaw);
          const cy2 = Math.cos(state.playerYaw);
          const rVel = feel.onFootVx * cy2 - feel.onFootVz * sy2;
          const kLean = 1 - Math.exp(-8 * dt);
          feel.leanR = (feel.leanR || 0) + (Math.max(-0.07, Math.min(0.07, -rVel * 0.012)) - (feel.leanR || 0)) * kLean;
          pav.root.rotation.x = baseRX + Math.min(0.10, hSpd * 0.007);
          pav.root.rotation.z = baseRZ + feel.leanR;
          if (feel.landDip > 0.02) pav.root.position.y -= Math.min(0.25, feel.landDip * 0.85);
        }
      } catch { /* cosmetic only */ }
    }
    // First-person: never leave the third-person body in the lens.
    try {
      if (state.firstPerson || (state.playerVehicle && !state.playerVehicle.spec?.isMicro)) {
        charMgr.playerAvatar.root.setEnabled(false);
      } else if (state.started && !state.playerVehicle) {
        charMgr.playerAvatar.root.setEnabled(true);
      }
    } catch { /* avatar optional */ }
    // First-person viewmodel: hip pose, ADS center, look sway, sprint
    // carry, reload dip, draw rise, fire kick. Flash auto-hides.
    if (fpRig) {
      fpRig.root.setEnabled(state.started && state.firstPerson && !state.playerVehicle);
      if (fpRig.flashT > 0) {
        fpRig.flashT -= dt;
        if (fpRig.flashT <= 0 && fpRig.flash) fpRig.flash.setEnabled(false);
      }
      if (fpRig.kick > 0) fpRig.kick = Math.max(0, fpRig.kick - dt * 2.2);
      if (fpRig.draw > 0) fpRig.draw = Math.max(0, fpRig.draw - dt * 2.5);
      const adsOn = state.aiming && !WEAPONS[state.weaponIdx].melee;
      fpAimBlend += ((adsOn ? 1 : 0) - fpAimBlend) * Math.min(1, dt * 12);
      const yawV = (state.playerYaw - fpPrevYaw) / Math.max(dt, 1e-4);
      const pitchV = (state.playerPitch - fpPrevPitch) / Math.max(dt, 1e-4);
      fpPrevYaw = state.playerYaw;
      fpPrevPitch = state.playerPitch;
      fpSwayX += (Math.max(-1, Math.min(1, -yawV * 0.03)) - fpSwayX) * Math.min(1, dt * 8);
      fpSwayY += (Math.max(-1, Math.min(1, pitchV * 0.03)) - fpSwayY) * Math.min(1, dt * 8);
      const lowering = (state.isSprinting && onFootSpeed > 5 && !adsOn) ? 1 : 0;
      fpLower += (lowering - fpLower) * Math.min(1, dt * 8);
      const dipping = WEAPONS[state.weaponIdx].reloading ? 1 : 0;
      fpDip += (dipping - fpDip) * Math.min(1, dt * 10);
      const b = fpAimBlend;
      const swayDamp = 1 - b * 0.7;
      const fk = fpRig.kick;
      const uiShiftTarget = (state.phoneOpen || state.hypercubeOpen) ? -0.15 : 0;
      fpUiShift += (uiShiftTarget - fpUiShift) * Math.min(1, dt * 8);
      fpRig.root.position.set(
        0.28 + fpUiShift + (0.02 - 0.28) * b + fpSwayX * 0.05 * swayDamp,
        -0.32 + (-0.22 + 0.32) * b + fpSwayY * 0.04 * swayDamp - fpDip * 0.12 - fpRig.draw * 0.18 - fpLower * 0.1 + fk * 0.18,
        0.62 + (0.48 - 0.62) * b - fk * 0.55 + fpLower * 0.08
      );
      fpRig.root.rotation.x = fk * 0.9 - fpDip * 0.55 - fpRig.draw * 0.7;
      fpRig.root.rotation.z = -fpLower * 0.35;
    }
    if (ridingMicroForAvatar) {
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
  }

  // Debounced save flush: at most one localStorage write per window.
  if (saveQueued) {
    saveTimer -= dt;
    if (saveTimer <= 0) flushSave();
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
    { onVehicleDamaged: damageVehicle, audio, viewPosition: camera.position,
      viewForward: (typeof viewFwd !== 'undefined' ? viewFwd : forwardFromCamera(camera)),
      playerInVehicle: !!state.playerVehicle,
      onPoliceRam: (veh, speed = 0) => {
        // A chasing interceptor connected with the on-foot player: PIT damage +
        // shove along the car's travel direction (cooldown lives on the car).
        if (state.playerVehicle || state.flatlineTimer > 0) return;
        const hit = Math.round(10 + Math.min(40, speed) * 1.1);
        damagePlayer(hit);
        const px = Math.sin(veh.rotY), pz = Math.cos(veh.rotY);
        state.playerPos.x += px * 1.6;
        state.playerPos.z += pz * 1.6;
        city.resolveCircleCollision(state.playerPos, 0.6, 1.8);
        audio.playCrash(Math.min(1, speed / 22));
        worldSys.spawnSparks(state.playerPos, 'fire', 6);
        addTrauma(Math.min(0.5, 0.2 + speed * 0.012));
        showBanner(`PIT MANEUVER! METRO-SEC RAMMED YOU (-${hit} HP)`, '#f87171', 2.4);
      },
      onPoliceDismount: (veh) => {
        // Interceptor pulled up short: the driver gets out to finish on foot.
        // The empty cruiser stays behind (and stays stealable).
        if (state.playerVehicle) { veh.driver = 'police'; veh.dismountCd = 6; return; }
        const sx = veh.pos.x - Math.cos(veh.rotY) * 1.6;
        const sz = veh.pos.z + Math.sin(veh.rotY) * 1.6;
        const cop = charMgr.spawnCopAt?.(sx, sz, 40 + state.wanted * 6, (c) => handleNpcVoice(c, 'cop'));
        if (cop) {
          showBanner('METRO-SEC DISMOUNT — OFFICER OUT OF THE CAR', '#f87171', 2.2);
        } else {
          // Whole squad committed: keep hunting with the car.
          veh.driver = 'police';
          veh.dismountCd = 6;
        }
      },
      vehicleVisualRange: activeProfile.vehicleVisualRange,
      onAutopilotArrive: (veh, label) => {
        if (veh !== state.playerVehicle) return;
        showBanner(`AUTOPILOT ARRIVED${label ? ' · ' + label : ''}`, '#22d3ee', 3.4);
        audio.playUiClick?.();
        saveProgress();
      },
      onAutopilotCancel: (veh) => {
        if (veh !== state.playerVehicle) return;
        showBanner('AUTOPILOT OFF — MANUAL CONTROL', '#94a3b8', 1.6);
      },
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
  // Flyer waypoint arrival: the click target clears on approach.
  if (state.playerVehicle && state.playerVehicle.autopilotRoute && state.playerVehicle.autopilotRoute.flyer &&
      !state.playerVehicle.clickFlightTarget) {
    const apLabel = state.playerVehicle.autopilotRoute.label;
    try { vehicleMgr.cancelAutopilot(state.playerVehicle, true); } catch (e) { /* noop */ }
    showBanner(`AUTOPILOT ARRIVED${apLabel ? ' · ' + apLabel : ''}`, '#22d3ee', 3.4);
    saveProgress();
  }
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
  // worldSys owns pursuit aerials; outdoorWanted/heat go to 0 while indoors.
  worldSys.update(dt, state.time, state.playerPos, outdoorWantedLevel(), (drone) => {
    const target = new BABYLON.Vector3(state.playerPos.x, state.playerPos.y + 1.0, state.playerPos.z);
    const dir = target.subtract(drone.pos).normalize();
    dir.x += (Math.random() - 0.5) * 0.06;
    dir.z += (Math.random() - 0.5) * 0.06;
    spawnProjectile(drone.pos.clone(), dir.scale(58), 9 + state.wanted * 2, [1.0, 0.25, 0.25], 'cop', 1.8);
  }, {
    heatState: aerialHeatStateForWorld(),
    weatherBias: district.weatherBias || 'clear'
  });
  city.setRoadWetness(worldSys.getRoadWetness(), 1 - slice7Daylight);
  vehicleMgr.updateHeadlights(state.playerVehicle, state.dayPhase, stormCover, {
    viewPos: camera.position,
    districtHaze,
    quality: activeProfile
  });

  // ---- Potomac energy barricades (4–5★): hard-stop + hull chip ----
  if (state.playerVehicle && typeof worldSys.getActiveBridgeBarricades === 'function') {
    const blocks = worldSys.getActiveBridgeBarricades();
    const v = state.playerVehicle;
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      const dx = v.pos.x - b.x;
      const dz = v.pos.z - b.z;
      const cos = Math.cos(-(b.rotY || 0));
      const sin = Math.sin(-(b.rotY || 0));
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (Math.abs(lx) < (b.halfW || 5) + 1.4 && Math.abs(lz) < (b.halfD || 0.85) + 1.4) {
        const speed = Math.abs(v.speed || 0);
        v.speed *= -0.32;
        if (v.vel) { v.vel.x *= -0.45; v.vel.z *= -0.45; }
        if (speed > 7) {
          damageVehicle(v, Math.round(10 + speed * 0.85));
          addTrauma(Math.min(0.55, 0.22 + speed / 40));
          worldSys.spawnSparks(v.pos, 'cyan', 10);
          if (state.promptCooldown <= 0) {
            showBanner('METRO-SEC ENERGY BARRICADE — FIND ANOTHER BRIDGE', '#f97316', 2.4);
            state.promptCooldown = 2.2;
          }
        }
        break;
      }
    }
  }

  const canAttemptArrest = !isIndoors() && state.wanted > 0 &&
    (state.heatState === 'pursuit' || state.heatState === 'search') &&
    state.bustedCooldown <= 0 && state.bustFreeze <= 0 && state.flatlineTimer <= 0;

  // ---- Update Civilians, Metro-Sec Enforcers (aerials owned by worldSys) ----
  charMgr.update(
    dt, state.time, state.playerPos, state.playerVehicle, outdoorWantedLevel(),
    (cop) => {
      const target = new BABYLON.Vector3(state.playerPos.x, state.playerPos.y + 1.2, state.playerPos.z);
      const startY = cop.isDrone ? cop.pos.y - 0.25 : cop.pos.y + 1.4;
      const start = new BABYLON.Vector3(cop.pos.x, startY, cop.pos.z);
      const dir = target.subtract(start).normalize();
      dir.x += (Math.random() - 0.5) * 0.08;
      dir.z += (Math.random() - 0.5) * 0.08;
      spawnProjectile(start, dir.scale(52), 7 + state.wanted * 2, [1, 0.22, 0.18], 'cop', 1.5);
    },
    (victim, killed) => {
      if (!killed) {
        audio.playFleshHit?.(false);
        charMgr.witnessCrime(victim.pos.x, victim.pos.z, 'vehicular');
        return;
      }
      addTrauma(0.32);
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
        dropCivilianCash(victim.pos.x, victim.pos.y, victim.pos.z, economyPayout(ECONOMY.killPayout, 40));
        dropCivilianFood(victim, victim.pos.x, victim.pos.y, victim.pos.z);
        state.playerStats.kills++;
        noteMissionKill(victim.pos.x, victim.pos.z);
      }
    },
    (heatCtx.heat = isIndoors() ? 0 : state.heat,
      heatCtx.heatState = isIndoors() ? 'clean' : state.heatState,
      heatCtx.noiseEvent = isIndoors() ? null : state.noiseEvent,
      heatCtx.lastKnownPos = isIndoors() ? null : state.lastKnownPos,
      heatCtx.searchTimer = state.searchTimer,
      heatCtx.canAttemptArrest = canAttemptArrest,
      heatCtx.arrestOfficer = state.arrestOfficer,
      heatCtx.onCivilianPunch = damagePlayer,
      heatCtx.suppressDrones = true, // worldSys owns Metro-Sec aerial pursuit
      heatCtx.onCrimeWitnessed = handleCrimeWitnessed, heatCtx.onNpcVoice = handleNpcVoice,
      heatCtx.onPhoneStarted = handlePhoneStarted, heatCtx.onPhoneReported = handlePhoneReported,
      heatCtx.onPhoneStopped = handlePhoneStopped,
      heatCtx.vehicleMgr = vehicleMgr,
      heatCtx.viewForward = (typeof viewFwd !== 'undefined' ? viewFwd : forwardFromCamera(camera)),
      heatCtx)
  );

  // BUILD-13: hologram firing-range targets (scanline/flicker shader look,
  // hit flash, ragdoll-lite fall/dissolve, respawn waves).
  holoRange.update(dt, state.time, state.playerPos);

  // ---- Update Projectiles ----
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    const previousPosition = projPrevScratch.copyFrom(p.pos);
    const step = Math.min(dt, p.life);
    p.life -= step;
    const lastAge = p.age;
    p.age += step;
    if (p.effect?.curve) {
      const angle = p.effect.curve * step;
      const x = p.vel.x * Math.cos(angle) - p.vel.z * Math.sin(angle);
      p.vel.z = p.vel.x * Math.sin(angle) + p.vel.z * Math.cos(angle);
      p.vel.x = x;
    }
    if (p.effect?.lob) p.vel.y -= 18 * step;
    if (p.effect?.napalm) p.vel.y -= 30 * step; // gelled fuel arcs hard and falls fast
    p.pos.addInPlace(projVelScratch.copyFrom(p.vel).scaleInPlace(step));
    if (p.effect?.wave) {
      const shift = (Math.sin(p.age * 16) - Math.sin(lastAge * 16)) * 1.25;
      p.pos.x += p.waveX * shift;
      p.pos.z += p.waveZ * shift;
    }
    const contact = sweepShot(previousPosition, p.pos, 0.275 * p.size);
    let wallHit = !!contact;
    if (contact) {
      const { t, normalX, normalY, normalZ } = contact;
      BABYLON.Vector3.LerpToRef(previousPosition, p.pos, t, p.pos);
      const inward = p.vel.x * normalX + p.vel.y * normalY + p.vel.z * normalZ;
      if (inward < 0 && p.bounces > 0 && p.life > 0) {
        p.vel.x -= 2 * inward * normalX;
        p.vel.y -= 2 * inward * normalY;
        p.vel.z -= 2 * inward * normalZ;
        // Step off the contact plane so the next sweep can leave it.
        p.pos.x += 0.002 * normalX;
        p.pos.y += 0.002 * normalY;
        p.pos.z += 0.002 * normalZ;
        p.bounces--;
        wallHit = false;
        worldSys.spawnSparks(p.pos, 'cyan', 4);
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
    let hit = wallHit;
    if (!hit && p.owner === 'player') {
      const pSpd = Math.hypot(p.vel.x, p.vel.z) || 1;
      const pDirX = p.vel.x / pSpd;
      const pDirZ = p.vel.z / pSpd;

      for (const cop of charMgr.cops) {
        const corpse = !cop.active && (cop.ragdoll?.active || ((cop.hp || 0) <= 0 && cop.rig?.root?.isEnabled?.()));
        if (!cop.active && !corpse) continue;
        const hitY = corpse ? cop.pos.y + 0.4 : cop.pos.y + 1.1;
        const hitRadius = (corpse ? 1.15 : 0.95) + (p.size - 1) * 0.32;
        if (segmentPointDistanceSq(cop.pos.x, hitY, cop.pos.z, previousPosition, p.pos) < hitRadius * hitRadius) {
          if (corpse) {
            impulseDeadBody(cop, pDirX, pDirZ, 10 + Math.min(10, p.damage * 0.15), p.pos);
          } else {
            damageCop(cop, p.damage, pDirX, pDirZ);
          }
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
          const down = c.state === 'down';
          const hitY = down ? c.pos.y + 0.4 : c.pos.y + 1.1;
          const rad = down ? 1.35 : 1.55;
          if (segmentPointDistanceSq(c.pos.x, hitY, c.pos.z, previousPosition, p.pos) < rad * rad) {
            if (down) impulseDeadBody(c, pDirX, pDirZ, 10 + Math.min(10, p.damage * 0.15), p.pos);
            else damageCivilian(c, p.damage, pDirX, pDirZ);
            hit = true;
            break;
          }
        }
      }
      if (hit && p.rangeShot?.graceShot) {
        p.rangeShot.graceShot = false;
        addWanted(1);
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
      if (!hit && p.rangeShot && !p.rangeShot.scored) hit = scoreRangeImpact(p, previousPosition);
    } else if (!hit && p.owner === 'cop') {
      const hitRad = state.playerVehicle ? 2.4 : 0.9;
      const hitY = state.playerVehicle ? 2.4 : 1.8;
      if (Math.hypot(state.playerPos.x - p.pos.x, state.playerPos.z - p.pos.z) < hitRad && Math.abs(state.playerPos.y + 1.0 - p.pos.y) < hitY) {
        damagePlayer(state.playerVehicle ? p.damage * 0.45 : p.damage);
        hit = true;
      }
    }

    if (hit || p.life <= 0) {
      if (p.effect?.confetti && p.age > 0.05) worldSys.spawnSparks(p.pos, 'cyan', 2);
      if (p.effect?.napalm && p.age > 0.03) igniteAt(p.pos, p.damage);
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

  tickFirePatches(dt);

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
    const indoorBoost = isIndoors() ? 2.6 : 1;
    if (state.heatState === 'pursuit' || state.heatState === 'witnessed') {
      state.searchTimer -= dt * indoorBoost;
      state.wantedCooldown = Math.max(0, state.searchTimer); // migration alias
      if (state.searchTimer <= 0) state.heatState = 'search';
    } else if (state.heatState === 'search') {
      const decayIdx = state.wanted > 0 ? Math.min(WANTED_TUNING.decayPerSeg.length - 1, state.wanted - 1) : 0;
      state.heat = Math.max(0, state.heat - WANTED_TUNING.decayPerSeg[decayIdx] * dt * indoorBoost);
      const prevTier = state.wanted;
      state.wanted = deriveWantedTier();
      if (state.wanted === 0 && prevTier > 0) {
        state.heatState = 'evaded';
        state.evadeTimer = 6;
        if (MISSIONS[state.activeMissionIdx]?.steps[state.missionStep]?.type === 'lose_wanted') saveProgress();
        showBanner(isIndoors() ? 'HEAT COOLED INSIDE — METRO-SEC LOST YOU' : 'METRO-SEC PURSUIT EVADED', '#22c55e', 2.8);
      }
    } else if (state.heatState === 'evaded') {
      state.evadeTimer -= dt * indoorBoost;
      if (state.evadeTimer <= 0) state.heatState = 'clean';
      if (state.heat <= 0 && state.wanted <= 0) state.heatState = state.evadeTimer <= 0 ? 'clean' : 'evaded';
    }
  }

  // An officer needs sustained close contact. Combat and movement stay active.
  const canReachPlayer = (cop) => cop && cop.active && cop.hp > 0 && !cop.isDrone && !(cop.flinchTimer > 0) &&
    Math.abs(cop.pos.y - state.playerPos.y) < 2 &&
    (cop.pos.x - state.playerPos.x) ** 2 + (cop.pos.z - state.playerPos.z) ** 2 < 2.4 ** 2;
  let arrestOfficer = null;
  if (canAttemptArrest && state.wanted > 0 && state.flatlineTimer <= 0) {
    arrestOfficer = canReachPlayer(state.arrestOfficer) ? state.arrestOfficer
      : charMgr.cops.find(canReachPlayer) ?? null;
  }
  if (arrestOfficer !== state.arrestOfficer) {
    state.arrestOfficer = arrestOfficer;
    resetArrestMeters(state);
    if (arrestOfficer && !state.playerVehicle) showBanner('GRABBED · MASH MOVE / PUNCH TO BREAK FREE', '#f97316', 3.5);
    else if (arrestOfficer) showBanner('ARREST ATTEMPT · BREAK AWAY OR FIGHT BACK', '#f97316', 3.5);
  }
  // On-foot grab: visible struggle you can fight out of (pure meter math in
  // arrest-struggle.js; effects stay here).
  const grabbed = !!(arrestOfficer && !state.playerVehicle && state.cuffTimer <= 0);
  if (state.cuffTimer > 0) {
    // Cuffed-kneel beat: locked, then booking.
    const evt = stepArrestMeters(state, false, 0, false, dt, ARREST_CONTACT_SECONDS);
    ensureArrestMeter().style.display = 'block';
    if (arrestMeterFill) arrestMeterFill.style.width = '100%';
    if (arrestMeterEscape) arrestMeterEscape.style.width = Math.round(state.arrestEscape) + '%';
    if (evt === 'booked') {
      state.arrestOfficer = null;
      resetArrestMeters(state);
      ensureArrestMeter().style.display = 'none';
      bustPlayer();
    }
  } else if (grabbed) {
    const mashMask = (controls.forward ? 1 : 0) | (controls.back ? 2 : 0) | (controls.left ? 4 : 0) | (controls.right ? 8 : 0) | (controls.jump ? 16 : 0);
    const firing = !!(mouseDown || touchState.fire);
    const evt = stepArrestMeters(state, true, mashMask, firing, dt, ARREST_CONTACT_SECONDS);
    ensureArrestMeter().style.display = 'block';
    if (arrestMeterFill) arrestMeterFill.style.width = Math.min(100, state.arrestTime / ARREST_CONTACT_SECONDS * 100) + '%';
    if (arrestMeterEscape) arrestMeterEscape.style.width = Math.round(state.arrestEscape) + '%';
    if (evt === 'breakfree') {
      // BREAK FREE: shove the officer down, heat up, brief window to run.
      const off = state.arrestOfficer;
      state.arrestOfficer = null;
      resetArrestMeters(state);
      ensureArrestMeter().style.display = 'none';
      if (off) {
        off.flinchTimer = 2.2;
        const dx = state.playerPos.x - off.pos.x;
        const dz = state.playerPos.z - off.pos.z;
        const dl = Math.hypot(dx, dz) || 1;
        off.knockX = (off.knockX || 0) + dx / dl * 9;
        off.knockZ = (off.knockZ || 0) + dz / dl * 9;
      }
      addWanted(Math.min(5, state.wanted + 1));
      state.bustedCooldown = Math.max(state.bustedCooldown, 3);
      addTrauma(0.15);
      state.stamina = Math.min(MAX_STAMINA, state.stamina + 30);
      showBanner('BROKE FREE · RUN!', '#22d3ee', 2.6);
      audio.playUiClick?.();
    } else if (evt === 'cuffed') {
      // CUFFED: drop to knees, then booking.
      state.cuffTimer = ARREST_TUNING.CUFF_SECONDS;
      state.arrestEscape = 0;
      showBanner('CUFFED', '#ef4444', 1.6);
    }
  } else {
    if (arrestMeter) arrestMeter.style.display = 'none';
    stepArrestMeters(state, false, 0, false, dt, ARREST_CONTACT_SECONDS);
    if (arrestOfficer) {
      // In-vehicle contact keeps the legacy book path.
      state.arrestTime += dt;
      if (state.arrestTime >= ARREST_CONTACT_SECONDS) {
        state.arrestOfficer = null;
        state.arrestTime = 0;
        bustPlayer();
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
  const shardPickupR = 3.4 * (controls.senseMult || 1);
  for (const item of city.shardMeshes) {
    if (item.collected) continue;
    if (Math.hypot(item.data.x - state.playerPos.x, item.data.z - state.playerPos.z) < shardPickupR && Math.abs(state.playerPos.y - 1.5) < 5.5) {
      item.collected = true;
      item.mesh.setEnabled(false);
      state.collectedShards.push(item.data.id);
      addCash(200);
      audio.playCash();
      worldSys.spawnSparks(new BABYLON.Vector3(item.data.x, 1.4, item.data.z), 'cyan', 10);
      flashVignette('hit-armor', 0.22);
      showBanner(`LORE SHARD DECRYPTED (${state.collectedShards.length}/${LORE_SHARDS.length}): ${item.data.title}`, '#22d3ee', 4.2);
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
  tickQuestPosts(dt);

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
  // On success: cinematic enter (enclosed) or instant finish (micro).
  if (state.hotwire && !state.playerVehicle && !state.vehicleCinematic) {
    const hw = vehicleMgr.vehicles.find(v => v.id === state.hotwire.vid);
    const hwDist = hw ? Math.hypot(hw.pos.x - state.playerPos.x, hw.pos.z - state.playerPos.z) : Infinity;
    if (!hw || hwDist > 7.2 || hw.driver === 'player') {
      state.hotwire = null;
    } else {
      state.hotwire.t += hotwireDt;
      if (state.hotwire.t >= state.hotwire.dur) {
        const wasOcc = hw.driver === 'ai' || hw.driver === 'police';
        const wasPol = !!hw.spec.isPolice;
        state.hotwire = null;
        beginEnterCinematicOrFinish(hw, wasPol, wasOcc);
        if (funnyReady()) {
          const line = pickFunnyVehicle(wasOcc ? 2 : 1);
          if (line) pushToast(line, '#f97316');
        }
      }
    }
  } else if (state.hotwire && (state.playerVehicle || state.vehicleCinematic)) {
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
    // VTOL taxi: a flying cab hovering over the bay counts as at the stop.
    // Ground-cab path (nearSurface) is untouched.
    const HOVER_TAXI_R = 13;
    const HOVER_TAXI_CEIL = 14;
    const surfY = city.getSurfaceHeight(objective.x, objective.z, state.playerPos.y, 0.55);
    const hoverAgL = state.playerPos.y - surfY;
    const hoverInRadius = state.playerVehicle?.spec.canFly &&
      d < HOVER_TAXI_R && hoverAgL >= 0 && hoverAgL <= HOVER_TAXI_CEIL;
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
      job.atStop = cab === job.vehicle && (nearSurface || hoverInRadius);
      const hoverHold = cab.spec.canFly && !cab.grounded && hoverInRadius &&
        Math.hypot(cab.vel.x, cab.vel.z) < 1.6 && Math.abs(cab.vy) < 1.4;
      job.hoverHold = cab === job.vehicle && !!hoverHold;
      const stopped = job.atStop &&
        Math.hypot(cab.vel.x, cab.vel.z) < 1.6 && Math.abs(cab.vy) < 1.4 &&
        ((!cab.spec.canFly || cab.grounded) || hoverHold);
      const passengerAtDoor = charMgr.updateTaxiPassenger(dt, state.time, job, stopped);
      job.stopTime = stopped ? job.stopTime + dt : 0;
      // Slice 5: 25s idle pickup cancels the fare + rating hit.
      // Hovering over the bay holds the fare — the walk-out only fires when truly absent.
      if (job.phase === 'pickup' && !job.atStop && !job.hoverHold) {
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
      if (job.hoverHold && !ready && !job.holdCued) {
        job.holdCued = true;
        showBanner('HOLD POSITION OVER THE BAY', '#38bdf8', 2.0);
      }
      if (!job.hoverHold) job.holdCued = false;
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
          job.hoverHold = false;
          job.holdCued = false;
          if (funnyReady()) {
            const chatter = pickFunnyTaxi();
            if (chatter) showBanner(`PASSENGER: ${chatter}`, '#fbbf24', 3.6);
          }
          job.passengerApproaching = false;
          job.idleTimer = 0;
          job.dropoffTime = 0;
          job.startHull = cab.hp;
          job.lowestHull = cab.hp;
          audio.playCarDoor();
          if (job.hoverHold) showBanner('HOLD POSITION — PASSENGER BOARDING BY LIFT', '#38bdf8', 2.0);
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
          grantCareerXP('g5', Math.max(18, Math.round(14 + job.distance * 0.35)));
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
      if (type === 'channel') {
        const needHold = Math.max(1.5, objective.step.channelTime || 5);
        if (nearSurface && reqOk) {
          state.missionChannel = Math.min(needHold, state.missionChannel + dt);
          if (state.promptCooldown <= 0 && state.missionChannel < needHold) {
            showBanner(rewriteChannelPrompt(objective.step, state.missionChannel), '#38bdf8', 1.1);
            state.promptCooldown = 0.9;
          }
        } else {
          state.missionChannel = Math.max(0, state.missionChannel - dt * 1.6);
        }
      }
      const clearNeed = type === 'clear' ? Math.max(1, objective.step.killCount || 3) : 0;
      const clearDone = type !== 'clear' || state.missionStepKills >= clearNeed;
      const photoDone = type !== 'photo' || state.missionPhotoReady;
      const channelDone = type !== 'channel' || state.missionChannel >= Math.max(1.5, objective.step.channelTime || 5);
      const canvassNeed = type === 'canvass' ? Math.max(1, objective.step.need || 2) : 0;
      const canvassDone = type !== 'canvass' || state.gigCanvassConvinced >= canvassNeed;
      const canFinish = (type !== 'lose_wanted' || state.wanted === 0) && reqOk && clearDone && photoDone && channelDone && canvassDone;
      const reached = nearSurface && canFinish && (!isRaceGate || isAtRaceGate(objective, gateHeading, state.playerPos));
      if (reached && type === 'race_start') {
        // Slice 5: m3 3-2-1 countdown. False start (leaving the gate) resets to the gate.
        startRaceCountdown(objective.x, objective.z, objective.step.radius);
      } else if (reached) {
        if (wantedOnComplete) addWanted(wantedOnComplete);
        const m = MISSIONS[state.activeMissionIdx];
        state.missionStep++;
        state.missionStepKills = 0;
        state.gigCanvassConvinced = 0;
        state.gigCanvassStepStart = state.missionStep;
        state.missionPhotoReady = false;
        state.missionChannel = 0;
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
          if (gigInfo) grantCareerXP(m.id, 60 + 20 * m.steps.length);
          if (m.questGiver) advanceQuestCycle(m.questGiver);
          if (isCampaignMode() && STORY_IDS.includes(m.id) && onCampaignMissionComplete(m.id)) {
            // Campaign owns the next beat (travel / finale). Do not auto-chain gigs.
          } else {
            const nextUnfinished = MISSIONS.findIndex((_, offset) => {
              const next = MISSIONS[(state.activeMissionIdx + 1 + offset) % MISSIONS.length];
              return !state.completedMissions.includes(next.id);
            });
            state.activeMissionIdx = nextUnfinished < 0 ? -1 : (state.activeMissionIdx + 1 + nextUnfinished) % MISSIONS.length;
            state.missionStep = 0;
            state.missionTimeLeft = state.activeMissionIdx >= 0 && Number.isFinite(MISSIONS[state.activeMissionIdx].timeLimit)
              ? MISSIONS[state.activeMissionIdx].timeLimit : null;
          }
        } else {
          audio.playCash();
          const nextStep = m.steps[state.missionStep];
          const updated = nextStep?.type === 'clear'
            ? rewriteClearPrompt(nextStep, 0)
            : (nextStep?.prompt || 'OBJECTIVE UPDATED');
          try {
            const mid = playMissionCue(audio, m.id, 1);
            showBanner(mid ? `${VOICE_ROLES[mid.r]?.name || 'FIXER'}: ${mid.t}` : updated, '#38bdf8', 3.2);
          } catch { showBanner(updated, '#38bdf8', 2.2); }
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
  tickCampaignTravel();
  if (isCampaignMode() && (state.time * 2 | 0) !== ((state.time - dt) * 2 | 0)) updateCampaignRibbon();

  // ---- Smooth Open-World Third-Person / First-Person Camera + Dynamic FOV, Shake & Banking ----
  feel.trauma = Math.max(0, feel.trauma - dt * 1.45);
  // Bodycam spring return: violent out, firm settle back (yaw fastest).
  feel.recoilPitch = Math.max(0, feel.recoilPitch - Math.max(dt * 0.9, feel.recoilPitch * dt * 7));
  feel.recoilYaw -= feel.recoilYaw * Math.min(1, dt * 8);
  if (Math.abs(feel.recoilYaw) < 1e-4) feel.recoilYaw = 0;
  feel.rollKick -= feel.rollKick * Math.min(1, dt * 6);
  if (Math.abs(feel.rollKick) < 1e-4) feel.rollKick = 0;
  feel.spray = Math.max(0, feel.spray - dt * 2.2);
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

  if (state.showcaseOpen && showcaseCar) {
    updateShowcaseCamera();
  } else if (state.playerVehicle) {
    // On-foot viewmodel never rides along: hide it the moment we drive.
    if (fpRig) fpRig.root.setEnabled(false);
    const v = state.playerVehicle;
    const absSpd = Math.abs(v.speed);
    const isFlyer = !!v.spec.canFly;
    vehicleLook.idle += dt;
    if (vehicleLook.idle > 1.35 && absSpd > 4 && !canvasLookPointer && !state.aiming && !mouseDown && !touchState.fire) {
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
      // Cockpit cam: keep the full exterior (cabin/roof) rendered while flying or driving.
      const cockpit = v.cockpit && v.cockpit.layout ? v.cockpit : null;
      try { vehicleMgr.setCockpitView(v, true); } catch (e) { /* cosmetic only */ }
      if (cockpit) {
        const le = cockpit.layout.eye;
        const sy = Math.sin(v.rotY);
        const cy = Math.cos(v.rotY);
        slice7FpPos.set(
          v.pos.x + le.x * cy + le.z * sy + shakeX * 0.35,
          v.pos.y + le.y + v.suspensionDip * 0.5 + shakeY * 0.35,
          v.pos.z - le.x * sy + le.z * cy + shakeZ * 0.35
        );
      } else {
        const eyeHeight = v.spec.allowDriveby ? drivebyMuzzleHeight(v) + 0.27 : v.spec.h * 0.92;
        slice7FpPos.set(v.pos.x + shakeX * 0.35, v.pos.y + eyeHeight + v.suspensionDip * 0.5 + shakeY * 0.35, v.pos.z + shakeZ * 0.35);
      }
      if (camTransition > 0) {
        BABYLON.Vector3.LerpToRef(camera.position, slice7FpPos, 1 - Math.exp(-dt * 14), camera.position);
      } else {
        camera.position.copyFrom(slice7FpPos);
      }
      camera.setTarget(camTargetScratch.set(
        slice7FpPos.x + viewX * Math.cos(viewPitch) * 20,
        slice7FpPos.y - 0.12 - Math.sin(viewPitch) * 20 + (isFlyer ? v.vy * 0.25 : 0),
        slice7FpPos.z + viewZ * Math.cos(viewPitch) * 20
      ));
    } else {
      try { vehicleMgr.setCockpitView(v, true); } catch (e) { /* cosmetic only */ }
      const dist = (isFlyer ? 11.4 : 10.0) + Math.min(4.8, absSpd * 0.085) + (v.isBoosting ? 1.1 : 0);
      camDesiredScratch.set(
        v.pos.x - viewX * dist + shakeX,
        v.pos.y + (isFlyer ? 5.0 : 4.5) + viewPitch * 5 + Math.min(1.4, absSpd * 0.02) - (isFlyer ? v.vy * 0.08 : 0) + shakeY - feel.landDip * 0.7,
        v.pos.z - viewZ * dist + shakeZ
      );
      camAnchorScratch.set(v.pos.x, v.pos.y + Math.max(1.65, v.spec.h * 0.85), v.pos.z);
      updateChaseCamera(v, camAnchorScratch, camDesiredScratch, dt, 8.5);
      const lookAhead = Math.min(16, 5.5 + absSpd * 0.14) * Math.max(0, Math.cos(vehicleLook.yaw));
      if (v.spec.allowDriveby) {
        const sightDistance = dist + lookAhead;
        camera.setTarget(camTargetScratch.set(
          v.pos.x + viewX * lookAhead,
          v.pos.y + 1.65 - Math.tan(viewPitch) * sightDistance,
          v.pos.z + viewZ * lookAhead
        ));
      } else {
        camera.setTarget(camTargetScratch.set(
          v.pos.x + viewX * lookAhead,
          v.pos.y + 1.65 + (isFlyer ? v.vy * 0.12 : 0),
          v.pos.z + viewZ * lookAhead
        ));
      }
    }
  } else {
    // ADS zooms the eye; strafe leans the horizon a touch.
    const adsZoom = state.aiming && !WEAPONS[state.weaponIdx].melee;
    const swimmingCam = !!charMgr.playerAvatar?.isSwimming;
    targetFov = adsZoom ? 0.78 : 1.02 + (controls.sprint && onFootSpeed > 5 && !swimmingCam ? 0.07 : 0)
      + (swimmingCam ? 0.04 : 0);
    const strafeIn = ((controls.right ? 1 : 0) - (controls.left ? 1 : 0)) + (touchState.moveX || 0);
    targetCamRoll = Math.max(-1, Math.min(1, strafeIn)) * -0.012;
    const effPitch = Math.max(-1.45, Math.min(0.75, state.playerPitch - feel.recoilPitch));
    const bobY = (state.playerGrounded && onFootSpeed > 1.5)
      ? -Math.cos(feel.bobPhase) * (state.firstPerson ? 0.065 : 0.03)
      : (swimmingCam ? Math.sin(state.time * SWIM.FLOAT_FREQ) * 0.028 : 0);
    // FP avatar root is already hidden; eye sits near waterline while swimming.
    const eyeH = swimmingCam ? SWIM.FP_EYE : 1.72;
    const lookH = swimmingCam ? SWIM.TP_LOOK_Y : 1.72;

    if (state.firstPerson) {
      // Nudge the eye slightly forward so any residual body mesh stays behind the lens.
      const fwdX = Math.sin(state.playerYaw) * 0.12;
      const fwdZ = Math.cos(state.playerYaw) * 0.12;
      slice7FpPos.set(
        state.playerPos.x + fwdX + shakeX * 0.25,
        state.playerPos.y + eyeH + bobY - feel.landDip + shakeY * 0.25,
        state.playerPos.z + fwdZ + shakeZ * 0.25
      );
      if (camTransition > 0) {
        BABYLON.Vector3.LerpToRef(camera.position, slice7FpPos, 1 - Math.exp(-dt * 14), camera.position);
      } else {
        camera.position.copyFrom(slice7FpPos);
      }
      camera.setTarget(camTargetScratch.set(
        state.playerPos.x + Math.sin(state.playerYaw) * Math.cos(effPitch) * 20,
        state.playerPos.y + eyeH + bobY - feel.landDip - Math.sin(effPitch) * 20,
        state.playerPos.z + Math.cos(state.playerYaw) * Math.cos(effPitch) * 20
      ));
      // FP phone hand + eye-projector: on-foot first-person only, hidden in vehicles.
      try {
        const wantPhone = !!state.firstPerson && !state.playerVehicle;
        const spd = (typeof onFootSpeed !== 'undefined' ? onFootSpeed : 0) || 0;
        if (charMgr.updateFpPhoneArm && charMgr.fpRig) {
          // Sleeve arms only while phone/hypercube is up — never in plain FPS.
          const showPhoneArms = wantPhone && !!(state.phoneOpen || state.hypercubeOpen);
          charMgr.updateFpPhoneArm(charMgr.fpRig, state.time, {
            visible: showPhoneArms,
            bobY: (typeof bobY !== 'undefined' ? bobY : 0),
            moving: Math.min(1, spd / 7),
            tap: state.phoneTap || 0,
            swipe: state.phoneSwipe || 0
          });
          if (typeof state.phoneTap === 'number' && state.phoneTap > 0) state.phoneTap = Math.max(0, state.phoneTap - dt * 4);
          if (typeof state.phoneSwipe === 'number' && state.phoneSwipe !== 0) {
            const s = Math.sign(state.phoneSwipe) * Math.max(0, Math.abs(state.phoneSwipe) - dt * 3.2);
            state.phoneSwipe = Math.abs(s) < 0.02 ? 0 : s;
          }
          if (typeof state.phoneGlitch === 'number' && state.phoneGlitch > 0) state.phoneGlitch = Math.max(0, state.phoneGlitch - dt * 2.4);
        }
        if (eyePhone && charMgr.updateEyePhone) {
          // Retinal projector serves the phone AND the Hypercube inventory.
          const target = ((state.phoneOpen || state.hypercubeOpen) && wantPhone) ? 1 : 0;
          eyePhoneT += (target - eyePhoneT) * Math.min(1, dt * 6);
          if (Math.abs(target - eyePhoneT) < 0.005) eyePhoneT = target;
          camEyeScratch.set(state.playerPos.x, state.playerPos.y + eyeH + bobY, state.playerPos.z);
          const fx = Math.sin(state.playerYaw) * Math.cos(effPitch);
          const fz = Math.cos(state.playerYaw) * Math.cos(effPitch);
          camDevScratch.set(camEyeScratch.x + fx * 0.45 - fz * 0.20, camEyeScratch.y - Math.sin(effPitch) * 0.45 - 0.08, camEyeScratch.z + fz * 0.45 + fx * 0.20);
          charMgr.updateEyePhone(eyePhone, camDevScratch, camEyeScratch, eyePhoneT, state.time, state.phoneGlitch || 0, fpUiShift);
        }
      } catch { /* cosmetic rigs only */ }
    } else {
      const camDist = swimmingCam ? 7.4 : 6.2;
      // Slice 7: 0.9m right shoulder offset on foot (0 in vehicle).
      const shoulderX = Math.cos(state.playerYaw) * 0.9;
      const shoulderZ = -Math.sin(state.playerYaw) * 0.9;
      camDesiredScratch.set(
        state.playerPos.x - Math.sin(state.playerYaw) * camDist + shoulderX + shakeX,
        state.playerPos.y + Math.max(0.6, (swimmingCam ? 2.4 : 3.2) + effPitch * 3.0) - feel.landDip * 0.6 + shakeY,
        state.playerPos.z - Math.cos(state.playerYaw) * camDist + shoulderZ + shakeZ
      );
      camAnchorScratch.set(state.playerPos.x, state.playerPos.y + lookH, state.playerPos.z);
      updateChaseCamera(state.playerPos, camAnchorScratch, camDesiredScratch, dt, swimmingCam ? 9 : 12);
      camera.setTarget(camTargetScratch.set(
        camAnchorScratch.x + Math.sin(state.playerYaw) * Math.cos(effPitch) * 16,
        camAnchorScratch.y - Math.sin(effPitch) * 16,
        camAnchorScratch.z + Math.cos(state.playerYaw) * Math.cos(effPitch) * 16
      ));
    }
  }

  if (mobileAimLock && !state.showcaseOpen) camera.setTarget(mobileAimLock.point);

  // Photo mode drives the lens: FOV + horizon roll sliders win over gameplay feel.
  if (state.photoOpen) {
    targetFov = ((Number(state.photoFovDeg) || 58) * Math.PI) / 180;
    targetCamRoll = ((Number(state.photoRoll) || 0) * Math.PI) / 180;
  }
  feel.camFov += (targetFov - feel.camFov) * Math.min(1, dt * 7.5);
  feel.camRoll += (targetCamRoll - feel.camRoll) * Math.min(1, dt * 8.0);
  camera.fov = feel.camFov;
  camera.rotation.z = feel.camRoll + shakeRoll + feel.rollKick;
  camera.rotation.y += feel.recoilYaw; // transient lateral kick (setTarget resets it)

  if (firePressed || mouseDown || touchState.fire) fireWeapon();
  firePressed = false;

  // Slice 13: coach step 2 clears after ~80m of driving.
  if (state.tutorialActive && !state.tutorialDone && state.tutorialStep === 2 && state.playerVehicle) {
    state.tutorialDriveAccum += Math.abs(state.playerVehicle.speed || 0) * dt;
    if (state.tutorialDriveAccum >= 80) advanceTutorial(2);
  }

  // ---- Audio Update ----
  const vehSpeed = state.playerVehicle ? Math.abs(state.playerVehicle.speed) : 0;
  const isDrifting = !!(state.playerVehicle && state.playerVehicle.isDrifting);
  const isBoosting = !!(state.playerVehicle && state.playerVehicle.isBoosting);
  const maxHp = effectiveMaxHp();
  audio.update(
    dt, !!state.playerVehicle, vehSpeed, state.wanted, isDrifting, isBoosting,
    state.playerVehicle, controls.forward || controls.back || controls.ascend || controls.descend, worldSys.getRoadWetness(),
    { pursuit: aerialHeatStateForWorld() === 'pursuit', hpFrac: state.hp / maxHp }
  );
  if (!isIndoors()) audio.updateDroneAmbience(worldSys.nearestAmbientDrone(camera.position), camera.position);

  // ---- Screen Vignette, Speed Lines & Crosshair Bloom ----
  if (ui.fxVignette) {
    if (feel.vignetteTimer > 0) {
      feel.vignetteTimer = Math.max(0, feel.vignetteTimer - dt);
      if (feel.vignetteTimer <= 0) {
        ui.fxVignette.className = state.hp <= maxHp * 0.28 ? 'low-hp' : '';
      }
    } else {
      const wantLow = state.hp <= maxHp * 0.28;
      if (wantLow && !ui.fxVignette.classList.contains('low-hp')) ui.fxVignette.className = 'low-hp';
      else if (!wantLow && ui.fxVignette.classList.contains('low-hp')) ui.fxVignette.className = '';
    }
  }
  if (ui.speedLines) {
    const mph = vehSpeed * 2.4;
    const speedOpacity = (state.playerVehicle
      ? Math.min(0.85, (isBoosting ? 0.55 : 0) + Math.max(0, (mph - 95) / 110))
      : (state.isSprinting && onFootSpeed > 5 ? 0.35 : 0)).toFixed(2);
    if (prevHudStyle.speedOpacity !== speedOpacity) {
      prevHudStyle.speedOpacity = speedOpacity;
      ui.speedLines.style.opacity = speedOpacity;
    }
  }
  if (ui.crosshair && (!state.playerVehicle || state.playerVehicle.spec.allowDriveby)) {
    const rideSpd = state.playerVehicle ? Math.abs(state.playerVehicle.speed || 0) * 1.6 : 0;
    const moveBloom = Math.min(0.28, (state.playerVehicle ? rideSpd : onFootSpeed) / 48);
    const chScale = (1 + feel.chBloom + moveBloom).toFixed(2);
    if (prevHudStyle.chScale !== chScale) {
      prevHudStyle.chScale = chScale;
      ui.crosshair.style.setProperty('--ch-scale', chScale);
    }
  }

  // ---- HUD Updates ----
  const hours = Math.floor((state.dayPhase * 24 + 6) % 24);
  const mins = Math.floor(((state.dayPhase * 24 + 6) % 1) * 60);
  setHudText(ui.clock, `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`);
  // Slice 4: heat-pip augmentation of the wanted stars + heat-state pill.
  const heatShown = Math.max(0, Math.round(state.heat));
  setHudText(ui.stars, '★'.repeat(state.wanted) + '☆'.repeat(5 - state.wanted) + (state.heat > 0 ? ` ·${heatShown}` : ''));
  ui.stars.classList.toggle('hot', state.wanted > 0);
  const pillLabel = state.arrestOfficer
    ? `ARREST · ${Math.ceil(ARREST_CONTACT_SECONDS - state.arrestTime)}S`
    : state.heatState.toUpperCase() + (state.wanted > 0 ? ` ·${state.wanted}` : '');
  if (ui.heatPill.textContent !== pillLabel) ui.heatPill.textContent = pillLabel;
  ui.heatPill.classList.toggle('hidden', state.heatState === 'clean');
  const nextHeatColor = state.wanted > 0 ? '#f87171' : '#38bdf8';
  if (prevHudStyle.heatColor !== nextHeatColor) {
    prevHudStyle.heatColor = nextHeatColor;
    ui.heatPill.style.color = nextHeatColor;
    ui.heatPill.style.borderColor = nextHeatColor;
  }
  setHudText(ui.cash, `₡${state.cash.toLocaleString()}`);
  setHudText(ui.shards, `${state.collectedShards.length}/${LORE_SHARDS.length}`);
  setHudText(ui.hpVal, String(Math.round(state.hp)));
  if (prevHudStyle.hpVal !== state.hp) {
    prevHudStyle.hpVal = state.hp;
    ui.hpBar.value = state.hp;
  }
  setHudText(ui.armorVal, String(Math.round(state.armor)));
  const armorCap = maxArmorFor(state.cyberwareOwned);
  if (prevHudStyle.armorMax !== armorCap) {
    prevHudStyle.armorMax = armorCap;
    ui.armorBar.max = armorCap;
  }
  const nextArmor = Math.min(armorCap, state.armor);
  if (prevHudStyle.armorVal !== nextArmor) {
    prevHudStyle.armorVal = nextArmor;
    ui.armorBar.value = nextArmor;
  }

  const curW = WEAPONS[state.weaponIdx];
  setHudText(ui.weaponName, curW.name);
  setHudText(ui.weaponAmmo, ammoLabel(curW));
  ui.crosshair.classList.toggle('hidden', !canUseWeapons());
  ui.crosshair.classList.toggle('ads', state.firstPerson && fpAimBlend > 0.5 && !state.playerVehicle);
  if (ui.aim) ui.aim.disabled = !!(state.playerVehicle && !state.playerVehicle.spec.allowDriveby);

  if (state.playerVehicle) {
    const pv = state.playerVehicle;
    const isFlyer = !!pv.spec.canFly;
    ui.vehiclePanel.classList.remove('hidden');
    ui.vehiclePanel.classList.toggle('flying', isFlyer);
    setHudText(ui.vehName, isFlyer ? `✈ ${pv.spec.name}` : pv.spec.name);
    setHudText(ui.vehSpeed, `${Math.round(Math.abs(pv.speed) * 2.4)} MPH`);
    ui.vehSpeed.classList.toggle('boosting', isBoosting);
    if (ui.vehAlt) {
      ui.vehAlt.classList.toggle('hidden', !isFlyer);
      if (isFlyer) setHudText(ui.vehAlt, `ALT ${Math.max(0, Math.round(pv.pos.y - 0.85))}m · VTOL FLIGHT`);
    }
    if (ui.vehFlightHint) ui.vehFlightHint.classList.toggle('hidden', !isFlyer);
    if (ui.btnFlyUp) {
      ui.btnFlyUp.classList.toggle('hidden', !isFlyer);
      if (isFlyer) setHudText(ui.btnFlyUp, 'UP ↑');
    }
    if (ui.btnFlyDown) ui.btnFlyDown.classList.toggle('hidden', !isFlyer);
    const isTrickRideHud = !!pv.spec.isMicro && (pv.spec.microStyle === 'board' || pv.spec.microStyle === 'scoot');
    if (ui.btnFlyUp && isTrickRideHud) { ui.btnFlyUp.classList.remove('hidden'); if (ui.btnFlyUp.textContent !== 'JUMP') ui.btnFlyUp.textContent = 'JUMP'; }
    if (ui.btnFlyDown && isTrickRideHud) ui.btnFlyDown.classList.add('hidden');
    const nextBoost = pv.boost * 100;
    if (prevHudStyle.vehBoost !== nextBoost) {
      prevHudStyle.vehBoost = nextBoost;
      ui.vehBoost.value = nextBoost;
    }
    const hullRatio = pv.hp / pv.maxHp;
    const nextVehHp = hullRatio * 100;
    if (ui.vehHp && prevHudStyle.vehHp !== nextVehHp) {
      prevHudStyle.vehHp = nextVehHp;
      ui.vehHp.value = nextVehHp;
    }
    if (ui.vehBoostLabel) {
      const label = hullRatio <= MIN_BOOST_HULL ? 'BOOST OFFLINE' : 'BOOST';
      if (ui.vehBoostLabel.textContent !== label) ui.vehBoostLabel.textContent = label;
    }
    setHudText(ui.radioName, audio.getStation().name);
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
    const interiorPortal = findLandmarkInteriorPortal();
    const nearCar = vehicleMgr.findNearestVehicle(state.playerPos, 7.2);
    const nearKiosk = KIOSKS.find(k => Math.hypot(k.x - state.playerPos.x, k.z - state.playerPos.z) < 6.5);
    const nearGarage = GARAGES.find(g => Math.hypot(g.x - state.playerPos.x, g.z - state.playerPos.z) < 7.2);
    const nearGunShop = findNearestGunShop(state.playerPos.x, state.playerPos.z, 9);
    const nearGrocery = nearGunShop ? null : findNearestGrocery(state.playerPos.x, state.playerPos.z, 9);
    const nearClinic = (nearGunShop || nearGrocery) ? null : findNearestGenderClinic(state.playerPos.x, state.playerPos.z, 9);
    const nearSafehouse = (nearGunShop || nearGrocery || nearClinic) ? null : findNearestSafehouse(state.playerPos.x, state.playerPos.z, 8.5);
    if (interiorPortal) {
      prompt = interiorPortal.mode === 'enter'
        ? `[E] ENTER ${interiorPortal.site.name.toUpperCase()}`
        : `[E] EXIT ${interiorPortal.site.name.toUpperCase()}`;
    } else if (nearGunShop) {
      prompt = `[E] ${nearGunShop.name} — BUY GUNS · RANGE BEHIND SHOP (BEST ${state.rangeBest})`;
    } else if (nearGrocery) {
      prompt = `[E] ${nearGrocery.name} — BUY ALL ${GROCERY_CATALOG.length} FOODS · HYPERCUBE AISLE`;
    } else if (nearClinic) {
      prompt = `[E] ${nearClinic.name} — AFFIRM GENDER (CURRENT: ${state.genderId.toUpperCase()}) · FREE`;
    } else if (nearSafehouse) {
      const open = isSafehouseUnlocked(nearSafehouse, state.unlockedSafehouses);
      prompt = open
        ? `[E] ${nearSafehouse.name} — REST · CYBERWARE (${state.cyberwareOwned.length}/${CYBERWARE_UPGRADES.length})`
        : `[E] ${nearSafehouse.name} — UNLOCK SAFEHOUSE (₡${nearSafehouse.cost || 0})`;
    } else if (state.vehicleCinematic) {
      const cv = vehicleMgr.vehicles.find(v => v.id === state.vehicleCinematic.vid);
      const pct = Math.floor(cinematicProgress(state.vehicleCinematic) * 100);
      const mode = state.vehicleCinematic.mode;
      const label = mode === 'hijack' ? 'HIJACKING' : mode === 'exit' ? 'EXITING' : 'ENTERING';
      prompt = cv ? `[F] ${label} ${cv.spec.name}… ${Math.min(99, pct)}%` : `${label}…`;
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
      prompt = `${nearGarage.name} — DRIVE IN TO REPAIR + CLOAK · [G] STARTER-CAR SHOWCASE · G SETS STARTER · X RECALLS STARTER`;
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
    } else {
      // Mid-chat revalidation: the target may despawn, flee, or be left behind.
      if (state.dialogueOpen && activeDialogueTarget?.civ) {
        const t = activeDialogueTarget.civ;
        const gone = !charMgr?.civilians?.includes(t)
          || t.state === 'down' || t.state === 'flee' || t.state === 'fight' || t.state === 'cower' || t.state === 'calling'
          || Math.hypot(t.pos.x - state.playerPos.x, t.pos.z - state.playerPos.z) > 7;
        if (gone) closeNpcDialogue();
      }
      const talkCiv = findTalkableCivilian(4.5);
      if (talkCiv) {
        prompt = `[E] TALK TO ${PED_NAMES_2847[talkCiv.idx % PED_NAMES_2847.length].toUpperCase()}`;
      } else if (objective && !objective.custom && !state.taxiJob && objective.step) {
        const gd = Math.hypot(objective.x - state.playerPos.x, objective.z - state.playerPos.z);
        if (gd < 30) prompt = `GIG PICKUP: ${objective.label} — DRIVE INTO THE BEACON`;
      }
    }
  } else {
    const nearGarage = GARAGES.find(g => Math.hypot(g.x - state.playerPos.x, g.z - state.playerPos.z) < 7.2);
    if (nearGarage) {
      const fee = cloakFee();
      const repair = repairOfferCost(state.playerVehicle);
      if (nearGarage && state.playerVehicle?.spec?.isMicro) {
        prompt = `[E] ${nearGarage.name} — BOARD SHOP (finish · rails · stickers, live preview)`;
      } else if (nearGarage) {
        prompt = state.cash >= fee + repair
          ? `[GARAGE] CLOAK ${nearGarage.name} — respray + wanted clear (₡${fee}${repair ? ` + repair ₡${repair}` : ''}) · [G] SHOWCASE · [E] CUSTOMIZE`
          : `[GARAGE] CLOAK ${nearGarage.name} — NEED ₡${fee + repair} (KIOSK BRIBE ₡${ECONOMY.bribeCost}?) · [G] SHOWCASE`;
      }
    }
  }
  setHudText(ui.interactPrompt, prompt);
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
      const clearHud = current.step.type === 'clear'
        ? rewriteClearPrompt(current.step, state.missionStepKills)
        : current.step.type === 'channel'
          ? rewriteChannelPrompt(current.step, state.missionChannel)
          : current.step.type === 'photo' && state.missionPhotoReady
            ? 'SCOOP CAPTURED — leave the carpet to sell it'
            : current.step.type === 'canvass'
              ? canvassPrompt(current.step, state.gigCanvassConvinced)
              : current.step.prompt;
      missionBodyText = clearHud + cd + limit + clock + best + ` · ${Math.round(objectiveDistanceM)}m`;
    } else {
      missionTitleText = 'FIXER GIGS';
      missionBodyText = 'Open the map to replay a completed gig.';
    }
  }
  setHudText(ui.missionTitle, missionTitleText);
  setHudText(ui.missionText, missionBodyText);
  setHudText(ui.mobileMissionTitle, missionTitleText);
  setHudText(ui.mobileObjective, missionBodyText);
  if (ui.mobileMissionPill) ui.mobileMissionPill.classList.toggle('hidden', !state.started || state.mapOpen);
  if (ui.compass && objectiveDistanceM != null) {
    const bearing = Math.atan2(
      (state.taxiJob ? state.taxiJob.spot.x : getActiveObjective()?.x || 0) - state.playerPos.x,
      (state.taxiJob ? state.taxiJob.spot.z : getActiveObjective()?.z || 0) - state.playerPos.z
    );
    const relative = bearing - state.playerYaw;
    const compassTransform = `translate(-50%, -120%) rotate(${relative.toFixed(3)}rad)`;
    if (prevHudStyle.compassTransform !== compassTransform) {
      prevHudStyle.compassTransform = compassTransform;
      ui.compass.style.transform = compassTransform;
    }
    const compassOpacity = state.playerVehicle ? '0.35' : '0.85';
    if (prevHudStyle.compassOpacity !== compassOpacity) {
      prevHudStyle.compassOpacity = compassOpacity;
      ui.compass.style.opacity = compassOpacity;
    }
  }

  // Redraw the radar at the quality tier's minimap cadence.
  minimapTick += dt;
  if (minimapTick >= activeProfile.minimapInterval) {
    minimapTick = 0;
    const roadInstruction = minimap.drawMinimap({
      playerPos: state.playerPos,
      playerYaw: state.playerYaw,
      playerVehicle: state.playerVehicle,
      vehicles: vehicleMgr.vehicles,
      cops: charMgr.cops,
      drones: worldSys.drones,
      wantedLevel: state.wanted,
      waypoint: wp,
      gunShops: GUN_SHOPS,
      firingRanges: FIRING_RANGES,
      groceryStores: GROCERY_STORES,
      questGivers: QUEST_GIVERS,
      unlockedSafehouses: state.unlockedSafehouses,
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
  lastFrameGenMs = performance.now() - frameStart;
  lastFrameIntervalMs = frameSeconds * 1000;
  const gov = qualityGov.recordFrame(lastFrameGenMs, lastFrameIntervalMs);
  if (gov.changed) setRenderScale(gov.tier);
});

window.addEventListener('resize', () => {
  renderScales = computePixelBudgetScales(window.devicePixelRatio || 1, window.innerWidth || 1280, window.innerHeight || 720);
  engine.setHardwareScalingLevel(isSoftwareGL ? Math.max(2.0, renderScales[renderScaleIndex]) : renderScales[renderScaleIndex]);
  engine.resize();
  framePacer.reset();
  resetRenderTiming();
});

// === HUD & UX Upgrade Wiring (Weapon Wheel, Photo Mode, Fast-Travel, Gamepad, Thumbstick, Gauges) ===
(function initHudUxUpgrades() {
  const startBtnEl = document.getElementById('start-btn');
  if (startBtnEl) startBtnEl.disabled = false;
  const quickStart = document.getElementById('creation-quick-start');
  if (quickStart) quickStart.disabled = false;
  const wheelEl = ui.weaponWheel;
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
        if (wheelDescEl) wheelDescEl.textContent = w.melee ? 'Melee · ∞' : `DMG ${w.damage} · RNG ${w.range}m · MAG ${Number.isFinite(w.magSize) ? w.magSize : '∞'}`;
      });
      btn.addEventListener('click', () => {
        if (typeof selectWeapon === 'function') selectWeapon(idx);
        wheelEl.classList.add('hidden');
      });
      wheelSlotsEl.appendChild(btn);
    });
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      if (!wheelEl.classList.contains('hidden')) {
        e.preventDefault();
        return;
      }
      if (!canUseWeapons() || e.repeat) return;
      e.preventDefault();
      releaseGameplayInputs();
      if (document.pointerLockElement === canvas) document.exitPointerLock?.();
      wheelEl.classList.remove('hidden');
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

  // Photo Mode — stills toolkit (FOV / exposure / roll / time / filters / grid).
  // Sim keeps running (live world like the phone); canvas input is released so
  // sliders and buttons are clickable. Esc / P / O / H are owned by the main
  // keydown handler while state.photoOpen — no local key listener (no doubles).
  const photoHud = document.getElementById('photo-mode-hud');
  const photoGrid = document.getElementById('photo-grid');
  const btnPhoto = document.getElementById('btn-photo');
  const photoFov = document.getElementById('photo-fov');
  const photoExposure = document.getElementById('photo-exposure');
  const photoRoll = document.getElementById('photo-roll');
  const photoTime = document.getElementById('photo-time');
  const photoTimeLiveBtn = document.getElementById('photo-time-live-btn');
  const photoGridBtn = document.getElementById('photo-grid-btn');
  const photoFilterBtn = document.getElementById('photo-filter-btn');
  const photoHideBtn = document.getElementById('photo-hide-btn');
  const photoSnapBtn = document.getElementById('photo-snap-btn');
  const photoExitBtn = document.getElementById('photo-exit-btn');
  const PHOTO_FILTERS = [
    { name: 'NONE', css: 'none' },
    { name: 'NEON', css: 'contrast(1.22) saturate(1.45)' },
    { name: 'NOIR', css: 'grayscale(1) contrast(1.2)' },
    { name: 'NOIR+', css: 'grayscale(1) contrast(1.45) brightness(1.08)' },
    { name: 'CYBER', css: 'sepia(0.45) hue-rotate(175deg) saturate(1.3)' },
    { name: 'SUNSET', css: 'sepia(0.5) saturate(1.6) hue-rotate(-25deg) contrast(1.1)' },
    { name: 'TOXIC', css: 'hue-rotate(90deg) saturate(1.7) contrast(1.12)' },
    { name: 'VHS', css: 'saturate(1.5) contrast(1.15) sepia(0.25)' }
  ];
  let photoFilterIdx = 0;
  function applyPhotoPreview() {
    if (!canvas) return;
    const parts = [];
    if (Number.isFinite(state.photoExposure) && state.photoExposure !== 1) {
      parts.push(`brightness(${state.photoExposure})`);
    }
    const f = PHOTO_FILTERS[photoFilterIdx];
    if (f && f.css && f.css !== 'none') parts.push(f.css);
    canvas.style.filter = parts.length ? parts.join(' ') : 'none';
  }
  function syncPhotoControls() {
    if (photoFov) photoFov.value = String(Math.round(state.photoFovDeg));
    if (photoExposure) photoExposure.value = String(Math.round(state.photoExposure * 100));
    if (photoRoll) photoRoll.value = String(state.photoRoll);
    if (photoTime && state.photoTime != null) {
      photoTime.value = String((((state.photoTime * 24 + 6) % 24)).toFixed(2));
    }
    if (photoTime) photoTime.disabled = state.photoTime == null;
    if (photoTimeLiveBtn) photoTimeLiveBtn.textContent = state.photoTime == null ? 'TIME: LIVE' : 'TIME: PINNED';
    if (photoGridBtn) photoGridBtn.textContent = state.photoGrid ? 'GRID: ON' : 'GRID: OFF';
    if (photoGrid) photoGrid.classList.toggle('hidden', !state.photoGrid);
  }
  function togglePhotoMode(force) {
    const next = typeof force === 'boolean' ? force : !state.photoOpen;
    if (next === state.photoOpen) return next;
    if (next) {
      // No photo over another fullscreen flow; close-out always allowed.
      if (state.mapOpen || state.paused || state.helpOpen || state.phoneOpen ||
          state.hypercubeOpen || state.dialogueOpen || state.showcaseOpen) {
        showBanner('CLOSE THE OPEN PANEL FIRST — THEN STRIKE A POSE [O]', '#f97316', 2.2);
        return state.photoOpen;
      }
      state.photoOpen = true;
      // Start from the live frame: current lens + current sky.
      state.photoFovDeg = Math.round((feel.camFov * 180) / Math.PI);
      state.photoExposure = 1;
      state.photoRoll = 0;
      state.photoTime = null;
      photoFilterIdx = 0;
      if (photoFilterBtn) photoFilterBtn.textContent = 'FILTER: NONE';
      // Free the mouse for sliders/buttons; stop look + fire, keep the world live.
      if (document.pointerLockElement === canvas) { try { document.exitPointerLock(); } catch { /* ignore */ } }
      releaseGameplayInputs();
      applyPhotoPreview();
      syncPhotoControls();
      if (photoHud) photoHud.classList.remove('hidden');
      showBanner('PHOTO MODE · FOV / EXPO / ROLL / TIME / FILTER / GRID · SNAP SAVES PNG', '#22d3ee', 3.0);
    } else {
      state.photoOpen = false;
      state.photoTime = null;
      if (photoHud) photoHud.classList.add('hidden');
      if (photoGrid) photoGrid.classList.add('hidden');
      document.body.classList.remove('photo-hide-ui');
      if (canvas) canvas.style.filter = 'none';
      // Lens eases back to gameplay on its own via feel.camFov.
    }
    return state.photoOpen;
  }
  // Exposed for the main keydown handler (Esc / P / O own photo mode while open).
  window.GraveGainGame = window.GraveGainGame || {};
  window.GraveGainGame.togglePhotoMode = togglePhotoMode;
  if (btnPhoto) btnPhoto.addEventListener('click', () => togglePhotoMode());
  if (photoExitBtn) photoExitBtn.addEventListener('click', () => togglePhotoMode(false));
  if (photoHideBtn) photoHideBtn.addEventListener('click', () => document.body.classList.toggle('photo-hide-ui'));
  if (photoFov) {
    photoFov.addEventListener('input', () => {
      state.photoFovDeg = Math.max(20, Math.min(120, Number(photoFov.value) || 58));
    });
  }
  if (photoExposure) {
    photoExposure.addEventListener('input', () => {
      state.photoExposure = Math.max(0.3, Math.min(2, (Number(photoExposure.value) || 100) / 100));
      applyPhotoPreview();
    });
  }
  if (photoRoll) {
    photoRoll.addEventListener('input', () => {
      state.photoRoll = Math.max(-15, Math.min(15, Number(photoRoll.value) || 0));
    });
  }
  if (photoTime) {
    photoTime.addEventListener('input', () => {
      const h = Number(photoTime.value);
      if (Number.isFinite(h)) state.photoTime = ((((h - 6) % 24) + 24) % 24) / 24;
      if (photoTimeLiveBtn) photoTimeLiveBtn.textContent = 'TIME: PINNED';
    });
  }
  if (photoTimeLiveBtn) {
    photoTimeLiveBtn.addEventListener('click', () => {
      if (state.photoTime == null) {
        state.photoTime = state.dayPhase; // pin the current sky
        if (photoTime) {
          photoTime.disabled = false;
          photoTime.value = String((((state.photoTime * 24 + 6) % 24)).toFixed(2));
        }
        photoTimeLiveBtn.textContent = 'TIME: PINNED';
      } else {
        state.photoTime = null; // resume the live day cycle
        if (photoTime) photoTime.disabled = true;
        photoTimeLiveBtn.textContent = 'TIME: LIVE';
      }
    });
  }
  if (photoGridBtn) {
    photoGridBtn.addEventListener('click', () => {
      state.photoGrid = !state.photoGrid;
      if (photoGrid) photoGrid.classList.toggle('hidden', !state.photoGrid);
      photoGridBtn.textContent = state.photoGrid ? 'GRID: ON' : 'GRID: OFF';
    });
  }
  if (photoFilterBtn) {
    photoFilterBtn.addEventListener('click', () => {
      photoFilterIdx = (photoFilterIdx + 1) % PHOTO_FILTERS.length;
      const f = PHOTO_FILTERS[photoFilterIdx];
      photoFilterBtn.textContent = `FILTER: ${f.name}`;
      applyPhotoPreview();
    });
  }
  if (photoSnapBtn && canvas) {
    photoSnapBtn.addEventListener('click', () => {
      try {
        // Fresh frame into the drawing buffer first: preserveDrawingBuffer is
        // off, so capture synchronously in this task or the PNG goes blank.
        scene.render();
        const out = document.createElement('canvas');
        out.width = canvas.width;
        out.height = canvas.height;
        const ctx2d = out.getContext('2d');
        const f = PHOTO_FILTERS[photoFilterIdx];
        const parts = [];
        if (Number.isFinite(state.photoExposure) && state.photoExposure !== 1) {
          parts.push(`brightness(${state.photoExposure})`);
        }
        if (f && f.css && f.css !== 'none') parts.push(f.css);
        try { ctx2d.filter = parts.length ? parts.join(' ') : 'none'; } catch { /* 2d filter unsupported */ }
        ctx2d.drawImage(canvas, 0, 0);
        const a = document.createElement('a');
        a.download = `gravegain3dd-photo-${Date.now()}.png`;
        a.href = out.toDataURL('image/png');
        a.click();
        showBanner('PHOTO SNAPPED · SAVED TO DOWNLOADS', '#22c55e', 2.2);
      } catch {
        showBanner('SNAP FAILED — TRY AGAIN', '#f87171', 2.2);
      }
    });
  }

  // Fast-Travel on M Map (Shift+Click or Double-Click)
  const fullMapCanvas = document.getElementById('fullmap-canvas');
  if (fullMapCanvas && typeof minimap !== 'undefined' && minimap.findFastTravelTarget) {
    const tryFastTravel = (e) => {
      if (state && state.wanted > 0) {
        if (typeof pushToast === 'function') pushToast('Cannot fast-travel while wanted!', '#ef4444');
        return;
      }
      // Refresh unlocked loft markers before hit-test (map may have been open a while).
      if (typeof minimap.drawFullMap === 'function') drawCurrentFullMap();
      const target = minimap.findFastTravelTarget(e.clientX, e.clientY);
      if (!target) return;
      if (state && state.playerPos) {
        const floor = city.getSurfaceHeight(target.x, target.z, state.playerPos.y, 0.55);
        const y = floor + 0.2;
        state.playerPos.set(target.x, y, target.z);
        state.playerVel.set(0, 0, 0);
        if (state.playerVehicle) {
          const v = state.playerVehicle;
          v.pos.set(target.x, floor + (v.spec?.canFly ? 0.85 : 0.2), target.z);
          v.root.position.copyFrom(v.pos);
          v.speed = 0; v.vel.set(0, 0, 0); v.vy = 0;
        } else if (charMgr && charMgr.playerMesh) {
          charMgr.playerMesh.position.copyFrom(state.playerPos);
        }
        if (typeof pushToast === 'function') {
          pushToast(
            target.kind === 'safehouse'
              ? `Fast-traveled to safehouse · ${target.name}`
              : `Fast-traveled to ${target.name}`,
            '#38bdf8'
          );
        }
        toggleFullMap(false);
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
        if (lx < -0.25) keys.add('KeyA'); else keys.delete('KeyA');
        if (lx > 0.25) keys.add('KeyD'); else keys.delete('KeyD');
        if (ly < -0.25 || (gp.buttons[7]?.pressed ?? false)) keys.add('KeyW'); else keys.delete('KeyW');
        if (ly > 0.25 || (gp.buttons[6]?.pressed ?? false)) keys.add('KeyS'); else keys.delete('KeyS');
        if (gp.buttons[0]?.pressed ?? false) keys.add('Space'); else keys.delete('Space');
      }
    }
  }, 60);
})();

if (window.frameElement?.id === "game-frame" && new URLSearchParams(location.search).get("ggTester") === "1") {
  window.parent.GGGTestCheats?.register(window, {
    heal: ["Restore health", () => {
      state.hp = effectiveMaxHp();
    }],
    cash: ["Add $10,000", () => {
      state.cash += 10000;
    }],
  }, () => {
    state.hp = effectiveMaxHp();
  });
}
