// GraveGain3dD: Futuristic DC Vehicles, Arcade Open-World Driving Physics & AI Traffic
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import { buildRoadGraph, WORLD_BOUNDS, getTrafficSignalPhase, RAMP_TRUCK_ROUTES, CUSTOM_PAINTS, PERF_MODS, NEON_OPTIONS } from './city-data.js';
import { createVolumetricHeadlights } from './volumetric-headlights.js';
import { facingDot, shouldRenderInView } from './view-cull.js';
import {
  cockpitLayoutFor,
  buildCockpit,
  disposeCockpit,
  updateCockpitDash,
  setCockpitWheel,
  cockpitStreamDecision,
  setCockpitShellVisible,
  findRouteOnGraph,
  followRouteStep,
} from './vehicle-cockpit.js';
import { addExteriorDetailKit } from './vehicle-detail.js';
import {
  trackClimb, crestLaunchVy, stepStrikePop, rollTripFromLateral, stepRollover, wrapAngle, rolloverDamage, ROOF_ANGLE,
} from './vehicle-stunts.js';

// ---- Garage customization integration (main.js hooks; do not remove exports) ----
// Save: prefer vehiclePersistKey(v) over numeric v.id; store serializeGarageBlob(v) per uid
//   in state.vehicleCustom[uid] and/or ownedFleet[].garage (see mergeGarageIntoFleetEntry).
// Load: vehicleMgr.applyGarageBlob(v, blob) after spawn reconcile (replaces manual mods merge).
// Buy: openGarageMenu -> tryBuyCustomAtGarage -> buyPerfModOnVehicle / buyVisualOnVehicle -> persistVehicleCustom.
// Fleet favorites: state.fleetFavoriteUids = normalizeFavoriteUids(raw); toggleFavoriteUid(list, uid).
// Phone GARAGE tab: call renderPhoneGarage with ownedFleet + favorites from normalizeFavoriteUids.
export const GARAGE_BLOB_VERSION = 1;
export const FLEET_FAVORITES_MAX = 6;

export const MIN_BOOST_HULL = 0.18;

export const VEHICLE_TYPES = [
  // Regular Ground Cars
  { id: 'coupe', name: 'Potomac GT-99', maxSpeed: 54, accel: 34, turn: 2.35, hp: 120, w: 2.3, h: 1.15, l: 4.9, color: [0.10, 0.72, 0.96], glow: [0.06, 0.55, 0.9], hotwireTime: 0.6, alarmChance: 0.05 },
  { id: 'sedan', name: 'Capitol Mag-Sedan', maxSpeed: 42, accel: 26, turn: 2.15, hp: 140, w: 2.25, h: 1.3, l: 4.8, color: [0.82, 0.85, 0.90], glow: [0.15, 0.75, 1.0], hotwireTime: 1.2, alarmChance: 0.10 },
  { id: 'taxi', name: 'DC Cyber-Cab', maxSpeed: 44, accel: 28, turn: 2.3, hp: 140, w: 2.25, h: 1.35, l: 4.7, color: [0.98, 0.76, 0.12], glow: [1.0, 0.82, 0.2], isTaxi: true, taxiMeter: true, hotwireTime: 1.2, alarmChance: 0.10 },
  { id: 'suv', name: 'K-Street Exec SUV', maxSpeed: 39, accel: 24, turn: 1.9, hp: 200, w: 2.55, h: 1.65, l: 5.3, color: [0.14, 0.16, 0.21], glow: [0.7, 0.35, 1.0], hotwireTime: 1.2, alarmChance: 0.08 },
  { id: 'sports', name: 'Valkyrie Vector X', maxSpeed: 62, accel: 40, turn: 2.55, hp: 110, w: 2.35, h: 1.05, l: 5.0, color: [0.96, 0.22, 0.36], glow: [1.0, 0.28, 0.48], hotwireTime: 1.8, alarmChance: 0.25 },
  { id: 'police', name: 'Metro-Sec Interceptor', maxSpeed: 56, accel: 36, turn: 2.4, hp: 185, w: 2.35, h: 1.32, l: 5.0, color: [0.09, 0.12, 0.18], glow: [0.15, 0.65, 1.0], isPolice: true, hotwireTime: 1.8, alarmChance: 0 },
  { id: 'van', name: 'Exodus Cargo Hauler', maxSpeed: 34, accel: 20, turn: 1.75, hp: 240, w: 2.6, h: 2.15, l: 5.8, color: [0.22, 0.48, 0.38], glow: [0.2, 0.95, 0.55], hotwireTime: 0.6, alarmChance: 0.05 },
  { id: 'pickup', name: 'Anacostia Hauler 6x6', maxSpeed: 42, accel: 26, turn: 2.15, hp: 140, w: 2.45, h: 1.45, l: 5.2, color: [0.42, 0.32, 0.14], glow: [1.0, 0.62, 0.15], hotwireTime: 0.6, alarmChance: 0.05 },
  { id: 'muscle', name: 'Benning Road Bruiser', maxSpeed: 42, accel: 26, turn: 2.15, hp: 140, w: 2.4, h: 1.2, l: 5.0, color: [0.45, 0.08, 0.28], glow: [1.0, 0.25, 0.65], hotwireTime: 1.2, alarmChance: 0.15 },
  // Flying Hover-Cars (VTOL Spinners)
  { id: 'sky_coupe', name: 'Aero-Potomac Spinner', maxSpeed: 64, accel: 38, turn: 2.45, hp: 135, w: 2.45, h: 1.15, l: 5.1, color: [0.08, 0.78, 0.98], glow: [0.14, 0.96, 1.0], canFly: true, cruiseY: 22, hotwireTime: 0.6, alarmChance: 0.05 },
  { id: 'sky_taxi', name: 'Sky-Cab 2847', maxSpeed: 54, accel: 32, turn: 2.35, hp: 145, w: 2.4, h: 1.32, l: 4.9, color: [0.98, 0.78, 0.14], glow: [1.0, 0.88, 0.25], isTaxi: true, taxiMeter: true, canFly: true, cruiseY: 28, hotwireTime: 1.2, alarmChance: 0.10 },
  { id: 'sky_sports', name: 'Valkyrie Aero-X', maxSpeed: 74, accel: 44, turn: 2.65, hp: 120, w: 2.5, h: 1.05, l: 5.3, color: [0.94, 0.18, 0.56], glow: [1.0, 0.32, 0.80], canFly: true, cruiseY: 34, hotwireTime: 1.8, alarmChance: 0.25 },
  { id: 'sky_police', name: 'Metro-Sec Sky-Cruiser', maxSpeed: 66, accel: 40, turn: 2.5, hp: 195, w: 2.45, h: 1.3, l: 5.1, color: [0.10, 0.14, 0.22], glow: [0.18, 0.72, 1.0], isPolice: true, canFly: true, cruiseY: 26, hotwireTime: 1.8, alarmChance: 0 },
  // Micro Rides: pedal bikes, e-scooters, e-skates & hover boards (ground arcade branch, drive-by ready)
  { id: 'bike', name: 'Capitol Courier Bike', maxSpeed: 24, accel: 20, turn: 3.0, hp: 60, w: 0.8, h: 1.4, l: 2.1, color: [0.20, 0.85, 0.45], glow: [0.25, 1.0, 0.55], hotwireTime: 0.3, alarmChance: 0, isMicro: true, microStyle: 'cycle', allowDriveby: true },
  { id: 'ebike', name: 'Anacostia E-Bike', maxSpeed: 30, accel: 22, turn: 3.1, hp: 65, w: 0.9, h: 1.25, l: 2.1, color: [0.16, 0.85, 0.55], glow: [0.25, 1.0, 0.6], hotwireTime: 0, alarmChance: 0, isMicro: true, microStyle: 'cycle', allowDriveby: true },
  { id: 'escooter', name: 'Volta Zip-Scoot', maxSpeed: 26, accel: 22, turn: 2.9, hp: 60, w: 0.7, h: 1.25, l: 1.6, color: [0.10, 0.85, 0.65], glow: [0.15, 1.0, 0.70], hotwireTime: 0.6, alarmChance: 0.05, isMicro: true, microStyle: 'scoot', allowDriveby: true },
  { id: 'scooter', name: 'Mall-Dart Kick Scooter', maxSpeed: 26, accel: 24, turn: 3.1, hp: 60, w: 0.7, h: 1.25, l: 2.1, color: [0.12, 0.85, 0.65], glow: [0.15, 1.0, 0.7], hotwireTime: 0.4, alarmChance: 0, isMicro: true, microStyle: 'scoot', allowDriveby: true },
  { id: 'esk8', name: 'Volt Street Deck', maxSpeed: 31, accel: 30, turn: 2.95, hp: 60, w: 0.7, h: 0.55, l: 1.9, color: [0.10, 0.85, 0.45], glow: [0.20, 1.0, 0.75], hotwireTime: 0.4, alarmChance: 0.02, isMicro: true, microStyle: 'board', allowDriveby: true },
  { id: 'eskate', name: 'Benning Kick-Flip Deck', maxSpeed: 27, accel: 22, turn: 3.15, hp: 60, w: 0.7, h: 0.55, l: 1.6, color: [0.85, 0.55, 0.18], glow: [1.0, 0.62, 0.15], hotwireTime: 0, alarmChance: 0, isMicro: true, microStyle: 'board', allowDriveby: true, kickPush: true, pushCadence: 1.15 },
  { id: 'hoverboard', name: 'Anacostia Hover-Board', maxSpeed: 38, accel: 30, turn: 3.1, hp: 60, w: 0.9, h: 0.55, l: 1.9, color: [0.12, 0.14, 0.20], glow: [0.15, 0.95, 1.0], hotwireTime: 0, alarmChance: 0, isMicro: true, microStyle: 'hover', allowDriveby: true },
  { id: 'hoverbike', name: 'Anacostia Hoverbike', maxSpeed: 58, accel: 44, turn: 2.9, hp: 90, w: 1.1, h: 1.2, l: 3.4, color: [0.08, 0.75, 0.85], glow: [0.15, 0.95, 1.0], hotwireTime: 0.6, alarmChance: 0.05, isMicro: true, microStyle: 'hover', allowDriveby: true },
  { id: 'hover_surf', name: 'Tidal Hover-Surf', maxSpeed: 48, accel: 30, turn: 2.9, hp: 100, w: 1.1, h: 0.9, l: 2.6, color: [0.05, 0.85, 0.75], glow: [0.10, 1.00, 0.85], hotwireTime: 0.6, alarmChance: 0.05, isMicro: true, microStyle: 'hover', allowDriveby: true }
];

// ---- Starter fleet: stable uids decouple ownership from spawn-index ids ----
export const FLEET_VERSION = 1;
export const FLEET_MAX = 40; // save-size cap: owned/customized rows only
export const FLEET_STARTER = [
  { uid: 'fleet:coupe:mall-1', typeId: 'coupe', x: -8, z: 26, rotY: Math.PI / 2 },
  { uid: 'fleet:sports:mall-1', typeId: 'sports', x: 14, z: 28, rotY: Math.PI / 2 },
  { uid: 'fleet:taxi:mall-1', typeId: 'taxi', x: -26, z: 28, rotY: -Math.PI / 2 },
  { uid: 'fleet:police:mall-1', typeId: 'police', x: -36, z: 48, rotY: 0 },
  { uid: 'fleet:suv:city-1', typeId: 'suv', x: 120, z: -112, rotY: 0 },
  { uid: 'fleet:sports:city-2', typeId: 'sports', x: -132, z: 86, rotY: Math.PI / 2 },
  { uid: 'fleet:bike:mall-1', typeId: 'bike', x: -12, z: 22, rotY: Math.PI / 2 },
  { uid: 'fleet:ebike:mall-1', typeId: 'ebike', x: -4, z: 22, rotY: Math.PI / 2 },
  { uid: 'fleet:escooter:mall-1', typeId: 'escooter', x: 4, z: 22, rotY: Math.PI / 2 },
  { uid: 'fleet:scooter:mall-1', typeId: 'scooter', x: 8, z: 24, rotY: Math.PI / 2 },
  { uid: 'fleet:esk8:mall-1', typeId: 'esk8', x: 20, z: 24, rotY: Math.PI / 2 },
  { uid: 'fleet:eskate:mall-1', typeId: 'eskate', x: 24, z: 22, rotY: Math.PI / 2 },
  { uid: 'fleet:hoverboard:mall-1', typeId: 'hoverboard', x: -14, z: 30, rotY: Math.PI / 2 },
  { uid: 'fleet:hoverbike:mall-1', typeId: 'hoverbike', x: 10, z: 32, rotY: Math.PI / 2 },
  { uid: 'fleet:hover_surf:mall-1', typeId: 'hover_surf', x: 18, z: 32, rotY: Math.PI / 2 },
  { uid: 'fleet:sky_coupe:mall-1', typeId: 'sky_coupe', x: 2, z: 32, rotY: Math.PI / 2 },
  { uid: 'fleet:sky_taxi:mall-1', typeId: 'sky_taxi', x: -18, z: 36, rotY: -Math.PI / 2 },
  { uid: 'fleet:sky_sports:far-1', typeId: 'sky_sports', x: 620, z: -640, rotY: -Math.PI / 4 },
  { uid: 'fleet:sky_sports:mall-2', typeId: 'sky_sports', x: -110, z: 26, rotY: Math.PI / 2 },
  { uid: 'fleet:sky_police:mall-1', typeId: 'sky_police', x: -36, z: 62, rotY: 0 }
];
let wildSeq = 0;
// Starter fleet: the parked player-enterable rides near the Mall (resolved by spec-id).
export const STARTER_FLEET_DEF = [
  { typeId: 'sky_coupe', label: 'Aero-Potomac Spinner (starter flyer)' },
  { typeId: 'coupe', label: 'Potomac GT-99 (starter car)' },
  { typeId: 'sports', label: 'Valkyrie Vector X (starter car)' },
  { typeId: 'taxi', label: 'DC Cyber-Cab' },
  { typeId: 'ebike', label: 'Anacostia E-Bike (starter micro)' },
  { typeId: 'escooter', label: 'Volta Zip-Scoot' },
  { typeId: 'hoverboard', label: 'Anacostia Hover-Board' }
];
export const STARTER_FLEET_TYPE_IDS = ['coupe', 'bike', 'ebike', 'escooter', 'scooter', 'esk8', 'eskate', 'hoverboard', 'hoverbike', 'hover_surf', 'sky_coupe'];
export function findStarterCandidate(vehicles, typeId) {
  return (vehicles || []).find((v) => v && v.spec && v.spec.id === typeId && !v.ai) || null;
}

// ---- Custom paint / finish system (pure resolvers; applied in buildVehicleMesh) ----
export const PAINT_FINISHES = {
  gloss: { specular: [0.45, 0.50, 0.55], specularPower: 64, emissiveBoost: 0.00, trimAlpha: 0.86 },
  metallic: { specular: [0.90, 0.92, 0.95], specularPower: 128, emissiveBoost: 0.00, trimAlpha: 0.90 },
  matte: { specular: [0.12, 0.12, 0.13], specularPower: 8, emissiveBoost: 0.00, trimAlpha: 0.70 },
  neon: { specular: [0.50, 0.55, 0.60], specularPower: 32, emissiveBoost: 0.55, trimAlpha: 1.00 },
  stealth: { specular: [0.20, 0.22, 0.25], specularPower: 16, emissiveBoost: 0.00, trimAlpha: 0.45 }
};
export const LIVERY_DEFS = {
  stock: {},
  taxi: { body: [0.98, 0.76, 0.12], trim: [1.00, 0.82, 0.20] },
  shadow: { body: [0.09, 0.12, 0.18], trimDim: 0.35 },
  racing: { trimBoost: 1.6 }
};
export const BODY_EMIS_BASE = [0.04, 0.05, 0.07];
export function hexToRgb01(hex) {
  const h = String(hex || '').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  if (!Number.isFinite(n)) return null;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
function defaultFinishFor(spec) {
  if (spec.isMicro) return 'matte';
  if (spec.canFly) return 'metallic';
  return 'gloss';
}
// Normalizes every accepted paint arg: undefined | [r,g,b] (legacy) | '#hex' | { color, finish, livery }.
export function resolvePaint(spec, paint) {
  const dflt = { color: (spec.color || [0.5, 0.5, 0.5]).slice(), finish: defaultFinishFor(spec), livery: 'stock' };
  if (paint == null) return dflt;
  if (Array.isArray(paint)) return { ...dflt, color: paint.slice(0, 3) };
  if (typeof paint === 'string') return { ...dflt, color: hexToRgb01(paint) || dflt.color };
  if (typeof paint === 'object') {
    const out = { ...dflt, finish: paint.finish || dflt.finish, livery: paint.livery || 'stock' };
    if (Array.isArray(paint.color)) out.color = paint.color.slice(0, 3);
    else if (typeof paint.color === 'string') out.color = hexToRgb01(paint.color) || dflt.color;
    if (!PAINT_FINISHES[out.finish]) out.finish = dflt.finish;
    if (!LIVERY_DEFS[out.livery]) out.livery = 'stock';
    return out;
  }
  return dflt;
}
// Livery = preset body/trim treatment using EXISTING mats only (no new meshes/materials).
export function applyPaintFinish(bodyMat, trimMat, paint, spec) {
  const fin = PAINT_FINISHES[paint.finish] || PAINT_FINISHES.gloss;
  const liv = LIVERY_DEFS[paint.livery] || {};
  let body = paint.color;
  let trim = spec.glow;
  if (paint.livery === 'taxi' || paint.livery === 'shadow') { body = liv.body; trim = liv.trim || spec.glow; }
  bodyMat.diffuseColor.set(body[0], body[1], body[2]);
  bodyMat.specularColor.set(fin.specular[0], fin.specular[1], fin.specular[2]);
  bodyMat.specularPower = fin.specularPower;
  bodyMat.emissiveColor.set(
    BODY_EMIS_BASE[0] + body[0] * fin.emissiveBoost,
    BODY_EMIS_BASE[1] + body[1] * fin.emissiveBoost,
    BODY_EMIS_BASE[2] + body[2] * fin.emissiveBoost
  );
  if (trimMat) {
    const boost = (liv.trimBoost || 1) * (liv.trimDim || 1);
    trimMat.diffuseColor.set(trim[0], trim[1], trim[2]);
    trimMat.emissiveColor.set(trim[0] * boost, trim[1] * boost, trim[2] * boost);
    trimMat.alpha = Math.min(1, fin.trimAlpha);
    if (liv.trimDim) trimMat.alpha = Math.min(1, fin.trimAlpha * liv.trimDim);
  }
  return paint;
}
export function getVehiclePaint(v) {
  try { const c = v.bodyMat.diffuseColor; return [c.r, c.g, c.b]; } catch { return null; }
}
export function setVehiclePaint(v, rgb) {
  if (!v || !v.bodyMat || !Array.isArray(rgb)) return;
  v.bodyMat.diffuseColor.set(rgb[0], rgb[1], rgb[2]);
  v.alarmOn = false;
  v.heatLink = false;
}

// ---- Custom vehicle data model (static catalogs live in city-data.js) ----
export const CUSTOM_CLASS_OF = (spec) => spec.canFly ? 'flyer' : !spec.isMicro ? 'car' : (spec.microStyle || 'board');
export function defaultVehicleCustom(spec) {
  const c = CUSTOM_CLASS_OF(spec);
  const d = { paint: null, finish: 'gloss', neon: spec.glow ? null : 'neon-cyan', wheels: 'wheel-stock', perf: [] };
  if (c === 'board') { d.deck = 'deck-stock'; d.grip = 'grip-black'; d.trucks = 'truck-stock'; d.rails = true; }
  else { d.deck = null; d.grip = null; d.trucks = null; d.rails = false; }
  return d;
}
export function normalizeVehicleCustom(spec, raw) {
  const d = defaultVehicleCustom(spec);
  if (!raw || typeof raw !== 'object') return d;
  const o = { ...d };
  for (const k of ['paint', 'finish', 'neon', 'wheels', 'deck', 'grip', 'trucks']) {
    if (typeof raw[k] === 'string') o[k] = raw[k];
  }
  if (typeof raw.rails === 'boolean') o.rails = raw.rails;
  if (Array.isArray(raw.perf)) o.perf = raw.perf.filter(x => typeof x === 'string').slice(0, 4);
  else if (raw.perf && typeof raw.perf === 'object') o.perf = Object.values(raw.perf).filter(x => typeof x === 'string').slice(0, 4);
  if (o.deck && CUSTOM_CLASS_OF(spec) !== 'board') o.deck = null;
  return o;
}
// Stat derivation shared by tunedStats + effectiveVehicleStats (PERF_MODS delta form,
// tolerant of a legacy { maxSpeed } multiplier shape).
function statsWithMods(spec, baseMaxHp, perfIds) {
  let maxSpeed = spec.maxSpeed, accel = spec.accel, turn = spec.turn, armorHp = 0;
  const done = new Set();
  for (const id of perfIds || []) {
    if (done.has(id)) continue;
    done.add(id);
    const m = (PERF_MODS || []).find(x => x.id === id);
    if (!m) continue;
    const d = m.delta || m.mods || {};
    if (m.slot === 'armor') { armorHp = Math.max(armorHp, d.maxHp || d.hp || 0); maxSpeed += (d.maxSpeed || 0); }
    else if (m.mods && !m.delta) { if (d.maxSpeed) maxSpeed *= d.maxSpeed; if (d.accel) accel *= d.accel; if (d.turn) turn *= d.turn; }
    else { maxSpeed += (d.maxSpeed || 0); accel += (d.accel || 0); turn += (d.turn || 0); }
  }
  return { maxSpeed: Math.max(8, maxSpeed), accel: Math.max(6, accel), turn: Math.max(0.8, turn), maxHp: (baseMaxHp || spec.hp) + armorHp };
}
export function tunedStats(spec, custom) {
  const ids = Array.isArray(custom?.perf) ? custom.perf : (custom?.perf ? Object.values(custom.perf) : []);
  const s = statsWithMods(spec, spec.hp, ids);
  return { maxSpeed: s.maxSpeed, accel: s.accel, turn: s.turn, hp: s.maxHp };
}
const PERF_BY_ID = Object.fromEntries((PERF_MODS || []).map(m => [m.id, m]));
export function perfTierOf(mods, slot) {
  const s = String(slot);
  let best = 0;
  for (const id of Object.values(mods?.perf || {})) { const m = PERF_BY_ID[id]; if (m && m.slot === s) best = Math.max(best, m.tier || 0); }
  return best;
}
export function effectiveVehicleStats(v) {
  const s = v.spec;
  const ids = Object.values(v?.mods?.perf || {});
  const out = statsWithMods(s, v.baseMaxHp || s.hp, ids);
  return { maxSpeed: out.maxSpeed, accel: out.accel, turn: out.turn, maxHp: out.maxHp };
}
export function syncVehiclePerfStats(v) {
  if (!v || !v.spec) return null;
  const eff = effectiveVehicleStats(v);
  const ratio = v.maxHp > 0 ? Math.min(1, Math.max(0, v.hp / v.maxHp)) : 1;
  v.maxHp = Math.round(eff.maxHp);
  v.hp = Math.min(v.maxHp, Math.max(v.hp > 0 ? 1 : 0, Math.round(v.maxHp * ratio)) || v.maxHp);
  if (v.damageGlow && v.hp >= v.maxHp * 0.5) v.damageGlow.isVisible = false;
  return eff;
}
function neonRgbFromId(neonId) {
  const n = (NEON_OPTIONS || []).find((x) => x && x.id === neonId);
  if (!n || !n.hex) return null;
  return hexToRgb01(n.hex);
}
export function vehiclePersistKey(v) {
  if (!v) return '';
  return v.uid ? String(v.uid) : (v.id != null ? String(v.id) : '');
}
export function sanitizeGarageBlob(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const perf = {};
  const visual = {};
  if (raw.perf && typeof raw.perf === 'object') {
    for (const [slot, id] of Object.entries(raw.perf)) {
      if (typeof slot === 'string' && typeof id === 'string' && (PERF_MODS || []).some((m) => m && m.id === id)) perf[slot] = id;
    }
  }
  if (raw.visual && typeof raw.visual === 'object') {
    for (const [slot, id] of Object.entries(raw.visual)) {
      if (typeof slot === 'string' && typeof id === 'string') visual[slot] = id;
    }
  }
  let neonColor = null;
  if (Array.isArray(raw.neonColor) && raw.neonColor.length >= 3) {
    neonColor = [Number(raw.neonColor[0]) || 0, Number(raw.neonColor[1]) || 0, Number(raw.neonColor[2]) || 0];
  }
  const neonId = typeof raw.neonId === 'string' ? raw.neonId : null;
  if (!neonColor && neonId) neonColor = neonRgbFromId(neonId);
  let paint = null;
  if (Array.isArray(raw.paint) && raw.paint.length >= 3) {
    paint = [Number(raw.paint[0]) || 0, Number(raw.paint[1]) || 0, Number(raw.paint[2]) || 0];
  }
  return {
    v: GARAGE_BLOB_VERSION,
    perf,
    visual,
    neonColor,
    neonId,
    paint,
    favorite: !!raw.favorite
  };
}
export function serializeGarageBlob(v) {
  if (!v) return null;
  const paint = getVehiclePaint(v);
  return sanitizeGarageBlob({
    v: GARAGE_BLOB_VERSION,
    perf: v.mods?.perf || {},
    visual: v.mods?.visual || {},
    neonColor: v.neonColor ? v.neonColor.slice(0, 3) : null,
    neonId: v.neonId || null,
    paint: paint || undefined,
    favorite: !!v.favorite
  });
}
export function mergeGarageIntoFleetEntry(entry, blob) {
  if (!entry || typeof entry !== 'object') return null;
  const g = sanitizeGarageBlob(blob);
  if (!g) return { ...entry };
  const out = { ...entry, garage: g };
  if (g.favorite) out.favorite = true;
  return out;
}
export function normalizeFavoriteUids(list, max = FLEET_FAVORITES_MAX) {
  const out = [];
  const seen = new Set();
  for (const uid of list || []) {
    if (typeof uid !== 'string' || !uid || seen.has(uid)) continue;
    seen.add(uid);
    out.push(uid);
    if (out.length >= max) break;
  }
  return out;
}
export function toggleFavoriteUid(list, uid) {
  const cur = normalizeFavoriteUids(list);
  if (!uid) return cur;
  const i = cur.indexOf(uid);
  if (i >= 0) { cur.splice(i, 1); return cur; }
  if (cur.length >= FLEET_FAVORITES_MAX) cur.shift();
  cur.push(uid);
  return cur;
}
function turboTuning(v) {
  const eng = perfTierOf(v?.mods, 'engine');
  const susp = perfTierOf(v?.mods, 'susp');
  return {
    boostSpeed: 1.40 + eng * 0.05,
    boostAccel: 1.72 + eng * 0.07,
    flyBoostSpeed: 1.42 + eng * 0.05,
    flyBoostAccel: 1.70 + eng * 0.07,
    recharge: 1 + eng * 0.14 + susp * 0.06,
    drain: 1 / (1 + eng * 0.10)
  };
}

// ---- Skateboard trucks + wheels (turn/grip/speed mults; boards only) ----
export const BOARD_TRUCKS = [
  { id: 'stock-cast', name: 'Stock Cast Trucks', price: 0, turnMult: 1.00, turnLowAdd: 0.00, gripMult: 1.00, carveAdd: 0, steerLagAdd: 0, track: 0.56, desc: 'Neutral baseline.' },
  { id: 'carver-cx', name: 'Carver CX Surf', price: 220, turnMult: 1.18, turnLowAdd: 0.06, gripMult: 0.92, carveAdd: 0.3, steerLagAdd: -1, track: 0.64, desc: 'Loose carve/pump, less slide grip.' },
  { id: 'street-tkp', name: 'Street TKP', price: 180, turnMult: 1.08, turnLowAdd: 0.04, gripMult: 1.08, carveAdd: 0, steerLagAdd: 2, track: 0.50, desc: 'Stable pop/grind platform.' },
  { id: 'precision-dh', name: 'Precision DH', price: 350, turnMult: 0.85, turnLowAdd: 0.12, gripMult: 1.15, carveAdd: 0.1, steerLagAdd: 2, track: 0.60, desc: 'High-speed stability, sluggish low-speed.' }
];
export const BOARD_WHEEL_SETS = [
  { id: 'street-54', name: 'Street 54mm', price: 0, dia: 0.30, speedMult: 1.00, accelMult: 1.05, gripMult: 0.95, coastAdd: -0.02, glow: [1.0, 0.62, 0.15], desc: 'Light pop wheels.' },
  { id: 'cruiser-70', name: 'Cruiser 70mm', price: 120, dia: 0.34, speedMult: 1.08, accelMult: 0.97, gripMult: 1.05, coastAdd: 0.02, glow: [0.20, 1.0, 0.75], desc: 'Balanced urethane.' },
  { id: 'terrain-105', name: 'All-Terrain 105mm', price: 300, dia: 0.42, speedMult: 1.15, accelMult: 0.88, gripMult: 1.12, coastAdd: 0.04, glow: [0.15, 0.95, 1.0], desc: 'Pneumatic; fast, slow to spool.' },
  { id: 'led-60', name: 'LED Glow 60mm', price: 200, dia: 0.32, speedMult: 1.02, accelMult: 1.00, gripMult: 1.00, coastAdd: 0.00, glow: [1.0, 0.32, 0.80], desc: 'Cosmetic LED glow.' }
];
function isBoardRide(v) { return !!v && !!v.spec && !!v.spec.isMicro && v.spec.microStyle === 'board'; }
export function boardTruckOf(v) {
  const id = (v && v.truckId) || (v && v.spec && v.spec.id === 'eskate' ? 'street-tkp' : 'stock-cast');
  return BOARD_TRUCKS.find(t => t.id === id) || BOARD_TRUCKS[0];
}
export function boardWheelOf(v) {
  const id = (v && v.wheelId) || (v && v.spec && v.spec.id === 'esk8' ? 'cruiser-70' : 'street-54');
  return BOARD_WHEEL_SETS.find(w => w.id === id) || BOARD_WHEEL_SETS[0];
}

// ---- AI customs roaming traffic tuning (stock specs + custom paint only; zero mesh churn) ----
const CUSTOM_TRAFFIC = {
  groundMax: 6, skyMax: 3, roamFraction: 0.18,
  despawnGround: 380, despawnSky: 520, respawnMin: 140, respawnMax: 260,
  sweepEvery: 0.5
};
const CUSTOM_PAINT_RGB = [
  [0.13, 0.83, 0.93], [0.91, 0.47, 0.98], [0.98, 0.75, 0.14],
  [0.94, 0.27, 0.27], [0.06, 0.09, 0.16], [0.96, 0.45, 0.71]
];
function customPaintRGB() {
  if (Array.isArray(CUSTOM_PAINTS) && CUSTOM_PAINTS.length) {
    const entry = CUSTOM_PAINTS[Math.floor(Math.random() * CUSTOM_PAINTS.length)];
    const m = /^#([0-9a-f]{6})$/i.exec(entry.hex || '');
    if (m) {
      const n = parseInt(m[1], 16);
      return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }
  }
  return CUSTOM_PAINT_RGB[Math.floor(Math.random() * CUSTOM_PAINT_RGB.length)];
}
function countCustoms(list, canFly) {
  let n = 0;
  for (const v of list) {
    if (!v.isCustom || v.driver === 'player') continue;
    if (!!v.spec.canFly === !!canFly) n++;
  }
  return n;
}

// Skate-3 ground-arcade tuning for micro rides (additive lookup; cars never read it).
// coast is a pow() base per second: larger = MORE momentum than the car 0.28 baseline.
// gripHi at rest -> gripLo at top speed; turnLow = fraction of turn kept at top speed.
const MICRO_TUNE = {
  bike: { powered: false, coast: 0.62, gripHi: 5.2, gripLo: 3.4, turnLow: 0.55, turnFall: 18, steerLag: 8, carve: 0, pump: 0, pushPeriod: 1.1, pushImp: 9.5 },
  ebike: { powered: true, soft: 0.6, coast: 0.55, gripHi: 5.6, gripLo: 3.8, turnLow: 0.60, turnFall: 20, steerLag: 9, carve: 0.15, pump: 0 },
  escooter: { powered: true, coast: 0.60, gripHi: 5.8, gripLo: 4.0, turnLow: 0.62, turnFall: 20, steerLag: 10, carve: 0.1, pump: 0 },
  scooter: { powered: false, coast: 0.66, gripHi: 5.4, gripLo: 3.6, turnLow: 0.58, turnFall: 18, steerLag: 9, carve: 0.1, pump: 0, pushPeriod: 0.95, pushImp: 9.0 },
  esk8: { powered: true, assist: true, coast: 0.58, gripHi: 6.2, gripLo: 4.6, turnLow: 0.66, turnFall: 22, steerLag: 7, carve: 1.0, pump: 0.8 },
  eskate: { powered: false, coast: 0.60, gripHi: 6.4, gripLo: 4.8, turnLow: 0.68, turnFall: 24, steerLag: 7, carve: 1.0, pump: 1.0, pushPeriod: 1.05, pushImp: 9.5 },
  hoverboard: { powered: true, coast: 0.70, gripHi: 4.6, gripLo: 3.2, turnLow: 0.60, turnFall: 22, steerLag: 6, carve: 1.3, pump: 0.8, slide: 1.2 },
  hoverbike: { powered: true, coast: 0.52, gripHi: 5.0, gripLo: 3.6, turnLow: 0.45, turnFall: 30, steerLag: 5, carve: 0.6, pump: 0, bank: 1.4 },
  hover_surf: { powered: true, coast: 0.64, gripHi: 4.6, gripLo: 3.4, turnLow: 0.62, turnFall: 24, steerLag: 6, carve: 1.4, pump: 1.3, slide: 1.1 }
};
function microTune(v) { return MICRO_TUNE[v.spec.id] || null; }

// ---- Slice T1: board/scooter trick system (ollie / flip / grind / manual). Cars + hover never enter: every entry checks isTrickRide. ----
const TRICK_RIDE_STYLES = { board: true, scoot: true };
function isTrickRide(v) { return !!v && !!v.spec && !!v.spec.isMicro && !!TRICK_RIDE_STYLES[v.spec.microStyle]; }
const TRICK_DEFS = {
  ollie:     { base: 50,  window: 0 },
  kickflip:  { base: 150, window: 0.45 },
  heelflip:  { base: 150, window: 0.45 },
  'shove-it':{ base: 180, window: 0.45 },
  nosegrab:  { base: 120, window: 0.45 },
  grind50:   { base: 200, tick: 90 },
  boardslide:{ base: 220, tick: 95 },
  manual:    { base: 80,  tick: 60 },
};
const TRICK_BAIL = { impactVy: 13.5, yawMisalign: 0.9, minGrindSpeed: 4.0, maxGrindGapY: 1.1 };
function trickState() { return { mode: 'ride', airT: 0, flick: null, flickT: 0, ollieT: -99, yawAtTakeoff: 0, vyAtTakeoff: 0, combo: [], staleness: Object.create(null), grind: null, bal: 0, manualT: 0, jumpHeld: 0, spaceTap: 0, prevJump: false, cool: 0, manTick: 0, prevJumpConsumed: false }; }
function trickMult(st, name) { const n = st.staleness[name] || 0; return Math.max(0.4, 1 - 0.25 * n); }
function trickAdd(st, name) {
  const def = TRICK_DEFS[name] || { base: 60 };
  const pts = Math.round(def.base * trickMult(st, name));
  st.combo.push({ name, pts }); st.staleness[name] = (st.staleness[name] || 0) + 1;
  return pts;
}
function trickBank(v, st, onStunt) {
  if (!st.combo.length) return 0;
  let total = 0; for (const c of st.combo) total += c.pts;
  if (st.combo.length >= 3) total = Math.round(total * (1 + 0.1 * (st.combo.length - 2)));
  st.combo.length = 0; if (onStunt) onStunt(total); return total;
}
function trickBail(v, st, why, hooks, onStunt, damageVehicle) {
  trickResetCombo(v, true);
  st.mode = 'ride'; st.flick = null; st.grind = null; st.manualT = 0;
  const spd = Math.abs(v.speed);
  const damage = Math.round(6 + spd * 0.55 + (why === 'slam' ? 8 : 0));
  const destroyed = damage >= v.hp;
  damageVehicle(v, damage, 'trick-bail');
  if (destroyed) return;
  v.speed *= 0.25; if (v.vel && v.vel.scaleInPlace) v.vel.scaleInPlace(0.25);
  v.crashT = 1.0; v.trickFx = null; v.trickFxT = 0;
  if (hooks && typeof hooks.onBail === 'function') hooks.onBail({ why, speed: spd, pos: v.pos.clone ? v.pos.clone() : { x: v.pos.x, y: v.pos.y, z: v.pos.z } });
  else if (onStunt) onStunt(0);
}
function trickResetCombo(v, keepStale) { const st = v.trick; st.combo.length = 0; st.grind = null; st.manualT = 0; if (!keepStale) st.staleness = Object.create(null); }
// Grind probe: direct colliders scan (resolveCircleCollision skips low vaultables, so it cannot find rails).
function probeGrindRail(colliders, v) {
  const list = colliders; if (!list || !list.length) return null;
  const fx = Math.sin(v.rotY), fz = Math.cos(v.rotY);
  const px = v.pos.x, pz = v.pos.z, py = v.pos.y;
  let best = null, bestD = 1.35;
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    if (!b || b.vaultable === false) continue;
    const k = b.kind || '';
    const grindable = k === 'railing' || k === 'guardrail' || k === 'seawall' || k === 'jersey_barrier' || k === 'bench' || k === 'ledge' || k === 'fountain';
    if (!grindable) continue;
    const top = b.maxY;
    if (top < py + 0.05 || top > py + TRICK_BAIL.maxGrindGapY) continue;
    let cx, cz, axisX, axisZ;
    if (b.isOBB) { cx = b.cx; cz = b.cz; const along = Math.abs(fx * b.cosY + fz * b.sinY) >= Math.abs(-fx * b.sinY + fz * b.cosY); axisX = along ? b.cosY : -b.sinY; axisZ = along ? b.sinY : b.cosY; }
    else { cx = (b.minX + b.maxX) * 0.5; cz = (b.minZ + b.maxZ) * 0.5; const dx = b.maxX - b.minX, dz = b.maxZ - b.minZ; if (dx >= dz) { axisX = 1; axisZ = 0; } else { axisX = 0; axisZ = 1; } }
    const d = Math.hypot(px - cx, pz - cz);
    const align = Math.abs(fx * axisX + fz * axisZ);
    if (d < bestD && align > 0.55) { bestD = d; best = { b, top, axisX, axisZ }; }
  }
  return best;
}

const TRAFFIC_LANE_OFFSET = 2.15;
/** Extra lateral push toward the curb for AI micros (same lane side as cars). */
const MICRO_CURB_EXTRA = 1.45;
// Slice 2 traffic tuning (additive constants).
const STOP_LINE_QUEUE_GAP = 3.2;
const HONK_INTERVAL = 9;
const OVERTAKE_LEADER_SPEED = 4.0;
const OVERTAKE_WAIT_TIME = 5.0;
const OVERTAKE_DURATION = 2.5;
const PANIC_RADIUS = 12.0;
const PANIC_DURATION = 6.0;

function getTrafficLane(from, to, curbExtra = 0) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const length = Math.hypot(dx, dz) || 1;
  const forwardX = dx / length;
  const forwardZ = dz / length;
  const off = TRAFFIC_LANE_OFFSET + (curbExtra || 0);
  return {
    forwardX,
    forwardZ,
    offsetX: forwardZ * off,
    offsetZ: -forwardX * off
  };
}

function getSignalSpeedLimit(vehicle, lane, node, time) {
  const phase = getTrafficSignalPhase(time, Math.abs(lane.forwardX) > Math.abs(lane.forwardZ));
  if (phase === 'green') return Infinity;
  const ahead = (node.x - vehicle.pos.x) * lane.forwardX + (node.z - vehicle.pos.z) * lane.forwardZ;
  const stopDistance = 10.4 + vehicle.spec.l * 0.5;
  if (ahead < stopDistance - 0.75) return Infinity;
  if (phase === 'amber' && vehicle.speed > 4 && ahead - stopDistance < vehicle.speed * 0.65) return Infinity;
  return Math.max(0, (ahead - stopDistance) * 1.6);
}

const _contactAxes = [
  { x: 0, z: 0 },
  { x: 0, z: 0 },
  { x: 0, z: 0 },
  { x: 0, z: 0 }
];
const _contactResult = { x: 0, z: 0, overlap: 0 };

function getVehicleContact(a, b, aForward, bForward) {
  if (a.pos.y >= b.pos.y + b.spec.h + 0.3 || b.pos.y >= a.pos.y + a.spec.h + 0.3) return null;
  const dx = b.pos.x - a.pos.x;
  const dz = b.pos.z - a.pos.z;
  if (dx * dx + dz * dz >= (aForward.radius + bForward.radius) ** 2) return null;

  _contactAxes[0].x = aForward.x;  _contactAxes[0].z = aForward.z;
  _contactAxes[1].x = aForward.z;  _contactAxes[1].z = -aForward.x;
  _contactAxes[2].x = bForward.x;  _contactAxes[2].z = bForward.z;
  _contactAxes[3].x = bForward.z;  _contactAxes[3].z = -bForward.x;

  let bestOverlap = Infinity;
  let bestX = 0;
  let bestZ = 0;
  for (let i = 0; i < 4; i++) {
    const axis = _contactAxes[i];
    const center = dx * axis.x + dz * axis.z;
    const aHalf = (a.spec.l * Math.abs(axis.x * aForward.x + axis.z * aForward.z)
      + a.spec.w * Math.abs(axis.x * aForward.z - axis.z * aForward.x)) * 0.5;
    const bHalf = (b.spec.l * Math.abs(axis.x * bForward.x + axis.z * bForward.z)
      + b.spec.w * Math.abs(axis.x * bForward.z - axis.z * bForward.x)) * 0.5;
    const overlap = aHalf + bHalf - Math.abs(center);
    if (overlap <= 0) return null;
    if (overlap < bestOverlap) {
      const sign = center < 0 ? -1 : 1;
      bestOverlap = overlap;
      bestX = axis.x * sign;
      bestZ = axis.z * sign;
    }
  }
  _contactResult.x = bestX;
  _contactResult.z = bestZ;
  _contactResult.overlap = bestOverlap;
  return _contactResult;
}

export function createVehicleManager(scene, city) {
  const roadGraph = buildRoadGraph();
  const { nodes } = roadGraph;
  const vehicles = [];
  const volumetricHeadlights = createVolumetricHeadlights(scene);
  let vehFrame = 0;

  const mkMat = (name, diff, emis = [0, 0, 0]) => {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = new BABYLON.Color3(...diff);
    m.emissiveColor = new BABYLON.Color3(...emis);
    m.specularColor = new BABYLON.Color3(0.45, 0.5, 0.55);
    return m;
  };

  const glassMat = mkMat('veh-glass', [0.05, 0.12, 0.20], [0.04, 0.18, 0.30]);
  const wheelMat = mkMat('veh-wheel', [0.07, 0.08, 0.10], [0.02, 0.02, 0.03]);
  const headMat = mkMat('veh-head', [1, 0.98, 0.85], [0.95, 0.95, 0.8]);
  const tailMat = mkMat('veh-tail', [0.75, 0.10, 0.08], [0.65, 0.08, 0.06]);
  const brakeMat = mkMat('veh-brake', [1.0, 0.18, 0.12], [1.65, 0.20, 0.12]);
  const sirenRed = mkMat('veh-sred', [1, 0.1, 0.1], [1, 0.15, 0.1]);
  const sirenBlue = mkMat('veh-sblu', [0.1, 0.45, 1], [0.15, 0.55, 1]);
  const taxiSignMat = mkMat('veh-taxi', [1, 0.85, 0.15], [1, 0.78, 0.1]);

  const headGlowMat = mkMat('veh-headglow', [0.92, 0.97, 1.0], [0.85, 0.94, 1.0]);
  headGlowMat.alpha = 0.22;
  headGlowMat.backFaceCulling = false;
  headGlowMat.disableDepthWrite = true;
  try { headGlowMat.alphaMode = BABYLON.Engine.ALPHA_ADD; } catch { /* older bundles */ }

  const boostCyanMat = mkMat('veh-boost-cyan', [0.12, 0.95, 1.0], [0.18, 1.0, 1.0]);
  boostCyanMat.alpha = 0.86;
  boostCyanMat.backFaceCulling = false;

  const boostPinkMat = mkMat('veh-boost-pink', [1.0, 0.22, 0.74], [1.0, 0.26, 0.82]);
  boostPinkMat.alpha = 0.92;
  boostPinkMat.backFaceCulling = false;

  const damageMat = mkMat('veh-dmg-glow', [0.85, 0.26, 0.04], [0.92, 0.28, 0.04]);
  damageMat.alpha = 0.72;
  damageMat.backFaceCulling = false;

  function buildVehicleMesh(spec, paintColor, withRamp = false) {
    const root = new BABYLON.TransformNode('veh-' + spec.id, scene);
    const paint = resolvePaint(spec, paintColor);
    const bodyMat = mkMat('vbody-' + Math.random().toString(36).slice(2, 7), paint.color, BODY_EMIS_BASE);
    const trimMat = mkMat('vtrim-' + Math.random().toString(36).slice(2, 7), spec.glow, spec.glow);
    trimMat.backFaceCulling = false;
    applyPaintFinish(bodyMat, trimMat, paint, spec);

    const part = (mesh, m, x, y, z) => {
      mesh.parent = root;
      mesh.material = m;
      mesh.position.set(x, y, z);
      mesh.isPickable = false;
      return mesh;
    };

    // Micro rides (bikes / scooters / skates / hover boards) use their own
    // lightweight kit below; every other spec falls through to the car path.
    if (spec.isMicro) return buildMicroMesh(spec, bodyMat, trimMat, part, root);

    // Lower sleek chassis
    part(BABYLON.MeshBuilder.CreateBox('chassis', { width: spec.w, height: spec.h * 0.52, depth: spec.l }, scene), bodyMat, 0, spec.h * 0.42, 0);
    // Upper cabin
    const cabLen = spec.id === 'van' ? spec.l * 0.82 : spec.l * 0.52;
    const cabZ = spec.id === 'van' ? -0.15 : -0.22;
    part(BABYLON.MeshBuilder.CreateBox('cabin', { width: spec.w * 0.84, height: spec.h * 0.46, depth: cabLen }, scene), glassMat, 0, spec.h * 0.86, cabZ);
    // Roof cap
    part(BABYLON.MeshBuilder.CreateBox('roof', { width: spec.w * 0.8, height: 0.12, depth: cabLen * 0.85 }, scene), bodyMat, 0, spec.h * 1.12, cabZ);
    // Neon underglow / side trim strip
    part(BABYLON.MeshBuilder.CreateBox('trim', { width: spec.w + 0.08, height: 0.12, depth: spec.l * 0.92 }, scene), trimMat, 0, 0.32, 0);

    // Headlights, Taillights, Headlight Ground Glow Strips & Boost Thruster Flames
    const tailLights = [];
    const boostFlames = [];
    const hoverPods = [];
    const wheels = [];
    let wheelSrc = null;
    for (const sx of [-1, 1]) {
      part(BABYLON.MeshBuilder.CreateBox('hl', { width: 0.48, height: 0.18, depth: 0.1 }, scene), headMat, sx * (spec.w * 0.34), spec.h * 0.46, spec.l * 0.505);
      const tl = part(BABYLON.MeshBuilder.CreateBox('tl', { width: 0.52, height: 0.18, depth: 0.1 }, scene), tailMat, sx * (spec.w * 0.34), spec.h * 0.48, -spec.l * 0.505);
      tailLights.push(tl);

      // Dual cyan/pink turbo boost thruster flame cones at rear
      const flame = part(
        BABYLON.MeshBuilder.CreateCylinder('bfl', { diameterTop: 0, diameterBottom: spec.canFly ? 0.42 : 0.34, height: spec.canFly ? 1.55 : 1.25, tessellation: 8 }, scene),
        boostCyanMat,
        sx * (spec.w * 0.23),
        spec.h * 0.34,
        -spec.l * 0.5 - (spec.canFly ? 0.78 : 0.62)
      );
      flame.rotation.x = -Math.PI / 2;
      const core = BABYLON.MeshBuilder.CreateCylinder('bfc', { diameterTop: 0, diameterBottom: 0.19, height: 0.85, tessellation: 8 }, scene);
      core.parent = flame;
      core.material = boostPinkMat;
      core.position.set(0, -0.14, 0);
      core.isPickable = false;
      flame.isVisible = false;
      core.isVisible = false;
      boostFlames.push({ outer: flame, core });

      if (spec.canFly) {
        // Swept aero-winglets, glowing leading-edge trim & rear stabilizer fins
        const wing = part(
          BABYLON.MeshBuilder.CreateBox('wing', { width: 1.05, height: 0.12, depth: spec.l * 0.48 }, scene),
          bodyMat,
          sx * (spec.w * 0.5 + 0.42),
          spec.h * 0.36,
          -spec.l * 0.06
        );
        wing.rotation.y = sx * -0.22;
        const wingTrim = part(
          BABYLON.MeshBuilder.CreateBox('wtrim', { width: 1.08, height: 0.08, depth: 0.18 }, scene),
          trimMat,
          sx * (spec.w * 0.5 + 0.44),
          spec.h * 0.38,
          spec.l * 0.14
        );
        wingTrim.rotation.y = sx * -0.22;
        const fin = part(
          BABYLON.MeshBuilder.CreateBox('fin', { width: 0.12, height: 0.68, depth: 1.05 }, scene),
          bodyMat,
          sx * (spec.w * 0.46),
          spec.h * 0.86,
          -spec.l * 0.36
        );
        fin.rotation.z = sx * -0.26;

        // 4 Horizontal VTOL Repulsor Hover-Pods underneath
        for (const sz of [-1, 1]) {
          part(
            BABYLON.MeshBuilder.CreateCylinder('hpod', { diameter: 0.88, height: 0.22, tessellation: 12 }, scene),
            wheelMat,
            sx * (spec.w * 0.48),
            0.22,
            sz * (spec.l * 0.31)
          );
          const glowDisc = part(
            BABYLON.MeshBuilder.CreateCylinder('hdisc', { diameter: 0.64, height: 0.14, tessellation: 12 }, scene),
            trimMat,
            sx * (spec.w * 0.48),
            0.09,
            sz * (spec.l * 0.31)
          );
          hoverPods.push(glowDisc);
        }
      } else {
        // 4 Futuristic Wheel / Mag-Pods (instanced cylinders; spun + front-steered in update)
        for (const sz of [-1, 1]) {
          const pivot = new BABYLON.TransformNode('wh-pivot', scene);
          pivot.parent = root;
          pivot.position.set(sx * (spec.w * 0.48), 0.36, sz * (spec.l * 0.31));
          let w;
          if (!wheelSrc) {
            wheelSrc = BABYLON.MeshBuilder.CreateCylinder('wh', { diameter: 0.72, height: 0.36, tessellation: 10 }, scene);
            wheelSrc.material = wheelMat;
            wheelSrc.parent = pivot;
            wheelSrc.isPickable = false;
            w = wheelSrc;
          } else {
            w = wheelSrc.createInstance('wh-' + (sx > 0 ? 'r' : 'l') + (sz > 0 ? 'f' : 'b'));
            w.parent = pivot;
            w.isPickable = false;
          }
          w.rotation.z = Math.PI / 2;
          w.doNotSyncBoundingInfo = true;
          wheels.push({ pivot, mesh: w, front: sz > 0 });
        }
      }
    }

    // Visual Damage Hood Warning Glow (shown when hp < 50% maxHp)
    const damageGlow = part(
      BABYLON.MeshBuilder.CreateBox('dmg-hood', { width: spec.w * 0.66, height: 0.09, depth: spec.l * 0.32 }, scene),
      damageMat,
      0,
      spec.h * 0.69,
      spec.l * 0.27
    );
    damageGlow.isVisible = false;

    let sirenL = null, sirenR = null, taxiSign = null;
    if (spec.isPolice) {
      sirenL = part(BABYLON.MeshBuilder.CreateBox('srL', { width: 0.55, height: 0.22, depth: 0.32 }, scene), sirenRed, -0.35, spec.h * 1.24, cabZ);
      sirenR = part(BABYLON.MeshBuilder.CreateBox('srR', { width: 0.55, height: 0.22, depth: 0.32 }, scene), sirenBlue, 0.35, spec.h * 1.24, cabZ);
    } else if (spec.isTaxi) {
      taxiSign = part(BABYLON.MeshBuilder.CreateBox('tx', { width: 0.72, height: 0.24, depth: 0.36 }, scene), taxiSignMat, 0, spec.h * 1.25, cabZ);
    }

    // Slice 2 mesh kit (additive: 3 boxes + 1 underglow plane, shared mats only,
    // no new StandardMaterials, statics frozen, isPickable=false via part()).
    const canopy = part(BABYLON.MeshBuilder.CreateBox('canopy', { width: spec.w * 0.7, height: spec.h * 0.1, depth: cabLen * 0.6 }, scene), glassMat, 0, spec.h * 1.17, cabZ);
    const frontBar = part(BABYLON.MeshBuilder.CreateBox('lbar-f', { width: spec.w * 0.72, height: 0.12, depth: 0.1 }, scene), headMat, 0, spec.h * 0.46, spec.l * 0.505);
    const rearBar = part(BABYLON.MeshBuilder.CreateBox('lbar-r', { width: spec.w * 0.72, height: 0.12, depth: 0.1 }, scene), tailMat, 0, spec.h * 0.48, -spec.l * 0.505);
    const underglow = part(BABYLON.MeshBuilder.CreateGround('uglow', { width: spec.w + 0.5, height: spec.l + 0.5 }, scene), trimMat, 0, 0.06, 0);
    if (withRamp) {
      const deck = part(BABYLON.MeshBuilder.CreateBox('ramp-deck', { width: 2.8, height: 0.16, depth: 3.2 }, scene), bodyMat, 0, 1.05, -3.65);
      const incline = part(BABYLON.MeshBuilder.CreateBox('ramp-incline', { width: 2.65, height: 0.14, depth: 3.0 }, scene), trimMat, 0, 0.63, -6.15);
      incline.rotation.x = -0.28;
      for (const side of [-1, 1]) {
        const rail = part(BABYLON.MeshBuilder.CreateBox('ramp-rail', { width: 0.12, height: 0.32, depth: 5.5 }, scene), trimMat, side * 1.28, 1.16, -5.05);
        rail.rotation.x = -0.18;
      }
      deck.isPickable = incline.isPickable = false;
    }
    for (const m of [canopy, frontBar, rearBar, underglow]) {
      m.freezeNormals();
      m.doNotSyncBoundingInfo = true;
    }

    // Driver + passenger door hinges (TransformNode swing) + thin door panels.
    // Used by cinematic hijack / enter / exit; micros skip this path entirely.
    const doors = attachCarDoors(scene, root, spec, bodyMat, glassMat, cabLen, cabZ);
    const seatMount = new BABYLON.TransformNode('seat-mount', scene);
    seatMount.parent = root;
    seatMount.position.set(-spec.w * 0.18, spec.h * 0.55, cabZ + cabLen * 0.08);
    seatMount.isPickable = false;

    return {
      root, bodyMat, trimMat, paint, sirenL, sirenR, taxiSign, tailLights, boostFlames,
      hoverPods, rotorDiscs: hoverPods, wheels, frontBar, rearBar, underglow, damageGlow,
      doors, seatMount,
    };
  }

  function attachCarDoors(scn, root, spec, bodyMat, glassMat, cabLen, cabZ) {
    const doors = { L: null, R: null, openL: 0, openR: 0, targetL: 0, targetR: 0 };
    for (const side of [-1, 1]) {
      const key = side < 0 ? 'L' : 'R';
      const hinge = new BABYLON.TransformNode('door-hinge-' + key, scn);
      hinge.parent = root;
      hinge.position.set(side * (spec.w * 0.5 - 0.02), spec.h * 0.62, cabZ + cabLen * 0.12);
      hinge.isPickable = false;
      const panel = BABYLON.MeshBuilder.CreateBox('door-' + key, {
        width: 0.08,
        height: spec.h * 0.52,
        depth: Math.min(1.35, cabLen * 0.55),
      }, scn);
      panel.parent = hinge;
      panel.material = bodyMat;
      panel.position.set(side * 0.04, 0, 0.02);
      panel.isPickable = false;
      panel.freezeNormals();
      panel.doNotSyncBoundingInfo = true;
      const glass = BABYLON.MeshBuilder.CreateBox('door-glass-' + key, {
        width: 0.04,
        height: spec.h * 0.28,
        depth: Math.min(1.05, cabLen * 0.42),
      }, scn);
      glass.parent = hinge;
      glass.material = glassMat;
      glass.position.set(side * 0.06, spec.h * 0.18, 0.02);
      glass.isPickable = false;
      glass.freezeNormals();
      glass.doNotSyncBoundingInfo = true;
      doors[key] = { hinge, panel, glass, side };
    }
    return doors;
  }

  // Micro-ride mesh kit: one parametrized builder for all 9 micro specs
  // (cycle / scoot / board / hover). Shared materials only — no new
  // StandardMaterials; every mesh is isPickable=false and statics are frozen.
  // Returns the same visual-bag shape as buildVehicleMesh plus a `micro` rig
  // (deckTilt / mastGlow / crank) driven by the per-frame block below.
  function buildMicroMesh(spec, bodyMat, trimMat, part, root) {
    const style = spec.microStyle || 'board';
    const tailLights = [];
    const boostFlames = [];
    const hoverPods = [];
    const wheels = [];
    const micro = { phase: Math.random() * Math.PI * 2, prevSpeed: 0, deckTilt: null, mastGlow: null, crank: null, kickPush: null, mountT: 1, rider: null, jumpPrev: false };
    const S = (m) => { m.freezeNormals(); m.doNotSyncBoundingInfo = true; return m; };

    // Tilt node: deck + rider load lean together (never fights root yaw).
    const deckTilt = new BABYLON.TransformNode('micro-tilt', scene);
    deckTilt.parent = root;
    deckTilt.position.set(0, style === 'scoot' ? 0.22 : 0.34, 0);
    deckTilt.isPickable = false;
    micro.deckTilt = deckTilt;
    // Rider mount: avatar stands here on boards/scoots (additive TransformNode, never pickable).
    const riderMount = new BABYLON.TransformNode('micro-rider', scene);
    riderMount.parent = root;
    riderMount.position.set(0, 0.12, spec.id === 'eskate' || spec.id === 'esk8' ? 0 : spec.microStyle === 'cycle' ? -0.35 : spec.microStyle === 'scoot' ? -0.15 : -0.1);
    riderMount.isPickable = false;
    micro.rider = riderMount;
    const dpart = (mesh, m, x, y, z) => {
      mesh.parent = deckTilt;
      mesh.material = m;
      mesh.position.set(x, y, z);
      mesh.isPickable = false;
      return mesh;
    };

    // Deck + neon edge (silhouette readable at range on every style).
    const deckW = style === 'scoot' ? 0.42 : spec.w;
    const deckL = style === 'scoot' ? 1.15 : spec.l;
    S(dpart(BABYLON.MeshBuilder.CreateBox('mdeck', { width: deckW, height: 0.12, depth: deckL }, scene), bodyMat, 0, 0, 0));
    S(dpart(BABYLON.MeshBuilder.CreateBox('medge', { width: deckW + 0.08, height: 0.06, depth: deckL * 0.94 }, scene), trimMat, 0, -0.02, 0));
    const underglow = S(part(BABYLON.MeshBuilder.CreateGround('muglow', { width: spec.w + 0.6, height: deckL + 0.6 }, scene), trimMat, 0, 0.06, 0));

    // Headlight + ground throw strip + taillight (brake-flare block drives tl).
    S(part(BABYLON.MeshBuilder.CreateBox('mhl', { width: 0.22, height: 0.12, depth: 0.08 }, scene), headMat, 0, style === 'scoot' ? 1.22 : 0.55, deckL * 0.5));
    if (style !== 'hover') {
      S(part(BABYLON.MeshBuilder.CreateBox('mhlg', { width: 0.6, height: 0.02, depth: 2.2 }, scene), headGlowMat, 0, 0.05, deckL * 0.5 + 1.1));
    }
    const tl = part(BABYLON.MeshBuilder.CreateBox('mtl', { width: 0.3, height: 0.12, depth: 0.08 }, scene), tailMat, 0, 0.42, -deckL * 0.5 - 0.02);
    tailLights.push(tl);

    // Single rear boost flame (generic flicker block animates length-1 arrays).
    const flame = part(BABYLON.MeshBuilder.CreateCylinder('mbfl', { diameterTop: 0, diameterBottom: 0.3, height: 1.1, tessellation: 8 }, scene), boostCyanMat, 0, 0.42, -deckL * 0.5 - 0.55);
    flame.rotation.x = -Math.PI / 2;
    const core = BABYLON.MeshBuilder.CreateCylinder('mbfc', { diameterTop: 0, diameterBottom: 0.16, height: 0.75, tessellation: 8 }, scene);
    core.parent = flame;
    core.material = boostPinkMat;
    core.position.set(0, -0.12, 0);
    core.isPickable = false;
    flame.isVisible = false;
    core.isVisible = false;
    boostFlames.push({ outer: flame, core });

    // Damage hood glow (generic damage-lerp block pulses it under 50% hull).
    const damageGlow = part(BABYLON.MeshBuilder.CreateBox('mdmg', { width: deckW * 0.7, height: 0.07, depth: 0.4 }, scene), damageMat, 0, 0.42, 0.2);
    damageGlow.isVisible = false;

    // Wheels: one source cylinder + instances on steerable pivots (front steers
    // via the generic wheel-spin block; handlebars ride the front pivot).
    let wheelSrc = null;
    const mkWheel = (px, pz, front, dia) => {
      const pivot = new BABYLON.TransformNode('mwh-pivot', scene);
      pivot.parent = root;
      pivot.position.set(px, dia * 0.5, pz);
      pivot.isPickable = false;
      let w;
      if (!wheelSrc) {
        wheelSrc = BABYLON.MeshBuilder.CreateCylinder('mwh', { diameter: dia, height: 0.14, tessellation: 10 }, scene);
        wheelSrc.material = wheelMat;
        wheelSrc.parent = pivot;
        wheelSrc.isPickable = false;
        w = wheelSrc;
      } else {
        w = wheelSrc.createInstance('mwh-i');
        w.parent = pivot;
        w.isPickable = false;
      }
      w.rotation.z = Math.PI / 2;
      w.doNotSyncBoundingInfo = true;
      wheels.push({ pivot, mesh: w, front });
      return pivot;
    };

    if (style === 'cycle') {
      // Bicycle / e-bike: 2 inline wheels, A-frame tubes, saddle, steerable
      // front fork + handlebar (bars parented to the front pivot yaw together).
      const frontPivot = mkWheel(0, deckL * 0.38, true, 0.68);
      mkWheel(0, -deckL * 0.38, false, 0.68);
      const downTube = S(dpart(BABYLON.MeshBuilder.CreateBox('mframe', { width: 0.09, height: 0.09, depth: 1.3 }, scene), bodyMat, 0, 0.55, 0.05));
      downTube.rotation.x = 0.5;
      S(dpart(BABYLON.MeshBuilder.CreateBox('mseat-t', { width: 0.08, height: 0.6, depth: 0.08 }, scene), bodyMat, 0, 0.6, -0.45));
      S(dpart(BABYLON.MeshBuilder.CreateBox('msaddle', { width: 0.24, height: 0.09, depth: 0.4 }, scene), glassMat, 0, 0.92, -0.5));
      if (spec.id === 'ebike') {
        S(dpart(BABYLON.MeshBuilder.CreateBox('mbatt', { width: 0.16, height: 0.22, depth: 0.62 }, scene), bodyMat, 0, 0.38, 0.12));
        const ebStrip = dpart(BABYLON.MeshBuilder.CreateBox('mstrip', { width: 0.05, height: 0.05, depth: 1.0 }, scene), trimMat, 0, 0.72, 0.05);
        ebStrip.rotation.x = 0.5;
        S(ebStrip);
        micro.mastGlow = ebStrip;
      }
      const fork = BABYLON.MeshBuilder.CreateBox('mfork', { width: 0.07, height: 0.8, depth: 0.07 }, scene);
      fork.parent = frontPivot;
      fork.material = bodyMat;
      fork.position.set(0, 0.42, 0);
      fork.isPickable = false;
      S(fork);
      const bar = BABYLON.MeshBuilder.CreateBox('mbar', { width: 0.6, height: 0.07, depth: 0.08 }, scene);
      bar.parent = frontPivot;
      bar.material = bodyMat;
      bar.position.set(0, 0.82, 0);
      bar.isPickable = false;
      S(bar);
      // Pedal crank spins with speed (per-frame block).
      const crank = new BABYLON.TransformNode('mcrank', scene);
      crank.parent = root;
      crank.position.set(0, 0.35, -0.05);
      crank.isPickable = false;
      micro.crank = crank;
      for (const sx of [-1, 1]) {
        const pedal = BABYLON.MeshBuilder.CreateBox('mpedal', { width: 0.16, height: 0.05, depth: 0.22 }, scene);
        pedal.parent = crank;
        pedal.material = wheelMat;
        pedal.position.set(sx * 0.14, sx * 0.15, 0);
        pedal.isPickable = false;
      }
    } else if (style === 'scoot') {
      // Kick / e-scooter: 2 inline wheels, low deck, tall mast + glow strip,
      // handlebar parented to the front pivot so bars yaw with the wheel.
      const frontPivot = mkWheel(0, 0.55, true, 0.4);
      mkWheel(0, -0.62, false, 0.4);
      if (spec.id === 'escooter') {
        S(part(BABYLON.MeshBuilder.CreateCylinder('mmast', { diameter: 0.10, height: 1.10, tessellation: 8 }, scene), bodyMat, 0, 0.82, 0.52));
        const scootStrip = part(BABYLON.MeshBuilder.CreateBox('mstrip', { width: 0.06, height: 1.0, depth: 0.06 }, scene), trimMat, 0, 0.82, 0.585);
        micro.mastGlow = scootStrip;
        S(part(BABYLON.MeshBuilder.CreateBox('mbatt', { width: 0.34, height: 0.14, depth: 0.7 }, scene), bodyMat, 0, -0.02, -0.1));
      } else {
        S(part(BABYLON.MeshBuilder.CreateCylinder('mmast', { diameter: 0.07, height: 0.95, tessellation: 8 }, scene), bodyMat, 0, 0.70, 0.52));
        S(part(BABYLON.MeshBuilder.CreateBox('mhinge', { width: 0.16, height: 0.10, depth: 0.12 }, scene), wheelMat, 0, 0.22, 0.52));
        micro.mastGlow = null;
      }
      const bar = BABYLON.MeshBuilder.CreateBox('mbar', { width: 0.56, height: 0.07, depth: 0.07 }, scene);
      bar.parent = frontPivot;
      bar.material = bodyMat;
      bar.position.set(0, 1.06, -0.03);
      bar.isPickable = false;
      S(bar);
      for (const sx of [-1, 1]) {
        const grip = BABYLON.MeshBuilder.CreateCylinder('mgrip', { diameter: 0.08, height: 0.14, tessellation: 8 }, scene);
        grip.parent = frontPivot;
        grip.material = wheelMat;
        grip.position.set(sx * 0.3, 1.06, -0.03);
        grip.isPickable = false;
        S(grip);
      }
      const fender = S(part(BABYLON.MeshBuilder.CreateBox('mfender', { width: 0.3, height: 0.06, depth: 0.55 }, scene), bodyMat, 0, 0.5, 0.55));
      void fender;
    } else if (style === 'board') {
      // Boards: 4 wheels on steered pivots. esk8 = e-deck (battery + strip + fin);
      // eskate = true kick board (kicked tail/nose + rails, no mast, no motor glow).
      for (const sz of [-1, 1]) for (const sx of [-1, 1]) {
        mkWheel(sx * 0.28, sz * (deckL * 0.33), sz > 0, spec.id === 'esk8' ? 0.34 : 0.30);
      }
      if (spec.id === 'esk8') {
        S(dpart(BABYLON.MeshBuilder.CreateBox('mbatt', { width: deckW * 0.6, height: 0.10, depth: deckL * 0.55 }, scene), bodyMat, 0, -0.10, 0));
        const eskStrip = S(dpart(BABYLON.MeshBuilder.CreateBox('mstrip', { width: 0.06, height: 0.05, depth: deckL * 0.8 }, scene), trimMat, deckW * 0.5 + 0.02, 0.02, 0));
        micro.mastGlow = eskStrip;
        const fin = S(dpart(BABYLON.MeshBuilder.CreateBox('mfin', { width: 0.08, height: 0.42, depth: 0.30 }, scene), bodyMat, 0, 0.28, -deckL * 0.44));
        void fin;
      } else {
        for (const ez of [1, -1]) {
          const kick = S(dpart(BABYLON.MeshBuilder.CreateBox('mkick', { width: deckW * 0.92, height: 0.09, depth: 0.28 }, scene), bodyMat, 0, 0.06, ez * (deckL * 0.5 + 0.08)));
          kick.rotation.x = ez * 0.38;
        }
        for (const sx of [-1, 1]) {
          S(dpart(BABYLON.MeshBuilder.CreateBox('mrail', { width: 0.05, height: 0.05, depth: deckL * 0.9 }, scene), trimMat, sx * (deckW * 0.5), 0.05, 0));
        }
        micro.mastGlow = null;
        micro.kickPush = { t: Math.random() * 2, side: 1 };
      }
    } else {
      // Hover board / bike / surf: 4 repulsor pods + glow discs. Discs feed
      // the generic hover-pulse + rotor-spin blocks, so they animate free.
      let podSrc = null;
      let di = 0;
      for (const px of [-spec.w * 0.42, spec.w * 0.42]) for (const pz of [-deckL * 0.32, deckL * 0.32]) {
        let hous;
        if (!podSrc) {
          podSrc = BABYLON.MeshBuilder.CreateCylinder('mpod', { diameter: 0.42, height: 0.18, tessellation: 10 }, scene);
          podSrc.material = wheelMat;
          podSrc.parent = root;
          podSrc.position.set(px, 0.3, pz);
          podSrc.isPickable = false;
          podSrc.doNotSyncBoundingInfo = true;
          hous = podSrc;
        } else {
          hous = podSrc.createInstance('mpod-' + (di++));
          hous.parent = root;
          hous.position.set(px, 0.3, pz);
          hous.isPickable = false;
          hous.doNotSyncBoundingInfo = true;
        }
        const disc = part(BABYLON.MeshBuilder.CreateCylinder('mdisc', { diameter: 0.32, height: 0.12, tessellation: 10 }, scene), trimMat, px, 0.18, pz);
        disc.doNotSyncBoundingInfo = true;
        hoverPods.push(disc);
      }
      // Tail fin(s): hoverbike narrow fin + seat + bar; surf twin fins + nose + rails;
      // hoverboard stays flat with a single low tail lip (no tall fins).
      if (spec.id === 'hoverbike') {
        S(part(BABYLON.MeshBuilder.CreateBox('mfin', { width: 0.08, height: 1.15, depth: 0.85 }, scene), bodyMat, 0, 1.0, -deckL * 0.42));
        const finGlow = part(BABYLON.MeshBuilder.CreateBox('mfinglow', { width: 0.13, height: 0.95, depth: 0.12 }, scene), trimMat, 0, 0.97, -deckL * 0.42 - 0.42);
        micro.mastGlow = finGlow;
        S(part(BABYLON.MeshBuilder.CreateBox('mseat', { width: 0.42, height: 0.14, depth: 0.9 }, scene), wheelMat, 0, 0.5, -0.25));
        S(part(BABYLON.MeshBuilder.CreateBox('mbar', { width: 0.86, height: 0.09, depth: 0.12 }, scene), wheelMat, 0, 0.72, deckL * 0.38));
      } else if (spec.id === 'hover_surf') {
        for (const sx of [-1, 1]) {
          const fin = S(part(BABYLON.MeshBuilder.CreateBox('mfin', { width: 0.08, height: 0.62, depth: 0.55 }, scene), bodyMat, sx * 0.32, 0.65, -deckL * 0.42));
          fin.rotation.z = sx * -0.14;
        }
        const nose = S(dpart(BABYLON.MeshBuilder.CreateBox('mnose', { width: spec.w * 0.86, height: 0.1, depth: 0.9 }, scene), bodyMat, 0, 0.12, deckL * 0.5 + 0.2));
        nose.rotation.x = -0.28;
        for (const sx of [-1, 1]) {
          S(dpart(BABYLON.MeshBuilder.CreateBox('mrail', { width: 0.08, height: 0.08, depth: deckL * 0.9 }, scene), trimMat, sx * (spec.w * 0.5), 0.02, 0));
        }
      } else {
        S(part(BABYLON.MeshBuilder.CreateBox('mfin', { width: 0.5, height: 0.18, depth: 0.3 }, scene), bodyMat, 0, 0.42, -deckL * 0.42));
      }
    }

    for (const m of [tl, flame, damageGlow]) { m.freezeNormals(); m.doNotSyncBoundingInfo = true; }
    // Rotor fix: micro hover pods pulse/shimmer only (per-frame block below); they must
    // not spin like wheels via rotorDiscs. Non-hover styles have empty hoverPods anyway.
    return { root, bodyMat, trimMat, sirenL: null, sirenR: null, taxiSign: null, tailLights, boostFlames, hoverPods, rotorDiscs: (style === 'hover' ? [] : hoverPods), wheels, frontBar: null, rearBar: null, underglow, damageGlow, micro };
  }

  // Slice T-custom: visual applicators (all additive; zero new StandardMaterials —
  // overlays reuse the per-vehicle bodyMat/trimMat or shared kit mats, every new
  // mesh is isPickable=false with frozen statics, statics never move per-frame).
  function snapshotBoardBase(v) {
    if (!v?.micro || v.micro.finishBase) return;
    v.micro.finishBase = {
      body: [v.bodyMat.diffuseColor.r, v.bodyMat.diffuseColor.g, v.bodyMat.diffuseColor.b],
      bodySpec: [v.bodyMat.specularColor.r, v.bodyMat.specularColor.g, v.bodyMat.specularColor.b],
      trim: [v.trimMat.emissiveColor.r, v.trimMat.emissiveColor.g, v.trimMat.emissiveColor.b],
      trimDiff: [v.trimMat.diffuseColor.r, v.trimMat.diffuseColor.g, v.trimMat.diffuseColor.b]
    };
    v.micro.finishNodes = [];
  }
  function clearBoardFinishNodes(v) {
    for (const n of (v?.micro?.finishNodes || [])) { try { n.dispose(); } catch { /* ignore */ } }
    if (v?.micro) v.micro.finishNodes = [];
  }
  function getBoardFinish(v) {
    return v?.boardFinish || { finishId: null, railId: 'rail-stock', stickerId: 'sticker-none' };
  }
  // finish/rail/sticker rows come from city-data BOARD_* catalogs (or null).
  // Boards + hovers accept finish+sticker; rails are boards-only.
  function applyBoardFinish(v, { finish = null, rail = null, sticker = null } = {}) {
    if (!v || !v.spec?.isMicro || !v.micro?.deckTilt) return false;
    snapshotBoardBase(v);
    clearBoardFinishNodes(v);
    const base = v.micro.finishBase;
    const isHover = v.spec.microStyle === 'hover';
    if (finish && finish.color) {
      v.bodyMat.diffuseColor.set(finish.color[0], finish.color[1], finish.color[2]);
      const s = finish.spec ?? 0.45;
      v.bodyMat.specularColor.set(s, s, s);
    } else {
      v.bodyMat.diffuseColor.set(base.body[0], base.body[1], base.body[2]);
      v.bodyMat.specularColor.set(base.bodySpec[0], base.bodySpec[1], base.bodySpec[2]);
    }
    if (finish?.trimBoost) v.trimMat.emissiveColor.set(finish.trimBoost[0], finish.trimBoost[1], finish.trimBoost[2]);
    else if (rail?.color && !isHover) {
      v.trimMat.emissiveColor.set(rail.color[0], rail.color[1], rail.color[2]);
      v.trimMat.diffuseColor.set(rail.color[0], rail.color[1], rail.color[2]);
    } else {
      v.trimMat.emissiveColor.set(base.trim[0], base.trim[1], base.trim[2]);
      v.trimMat.diffuseColor.set(base.trimDiff[0], base.trimDiff[1], base.trimDiff[2]);
    }
    // Rails: additive side strips over the deck edge (eskate already has trimMat
    // rails underneath; overlays sit outboard so both read as one rail).
    if (!isHover && rail?.color && rail.id !== 'rail-stock') {
      const deckW = v.spec.microStyle === 'scoot' ? 0.42 : v.spec.w;
      const deckL = v.spec.microStyle === 'scoot' ? 1.15 : v.spec.l;
      for (const sx of [-1, 1]) {
        const m = BABYLON.MeshBuilder.CreateBox('mfinish-rail', { width: 0.06, height: 0.07, depth: deckL * 0.9 }, scene);
        m.parent = v.micro.deckTilt;
        m.material = v.trimMat;
        m.position.set(sx * (deckW * 0.5 + 0.06), 0.05, 0);
        m.isPickable = false;
        m.freezeNormals(); m.doNotSyncBoundingInfo = true;
        v.micro.finishNodes.push(m);
      }
    }
    // Stickers: thin slap boxes on the deck top face, reusing shared kit mats
    // (never tinted, never created) so no new materials are allocated.
    if (sticker && sticker.count > 0 && sticker.color) {
      const stMat = sticker.id === 'sticker-blossom' ? boostPinkMat : sticker.id === 'sticker-ghost' ? headGlowMat : taxiSignMat;
      const deckL = v.spec.microStyle === 'scoot' ? 1.15 : v.spec.l;
      const deckW = v.spec.microStyle === 'scoot' ? 0.42 : v.spec.w;
      const slots = sticker.count >= 2 ? [deckL * 0.22, -deckL * 0.22] : [0];
      for (const z of slots) {
        const m = BABYLON.MeshBuilder.CreateBox('mfinish-sticker', { width: Math.min(0.3, deckW * 0.5), height: 0.015, depth: 0.3 }, scene);
        m.parent = v.micro.deckTilt;
        m.material = stMat;
        m.position.set(0, 0.072, z);
        m.rotation.y = z >= 0 ? 0.18 : -0.18;
        m.isPickable = false;
        m.freezeNormals(); m.doNotSyncBoundingInfo = true;
        v.micro.finishNodes.push(m);
      }
    }
    v.boardFinish = { finishId: finish?.id || null, railId: rail?.id || 'rail-stock', stickerId: sticker?.id || 'sticker-none' };
    return true;
  }
  // Visual kit: rescale board wheels to the selected diameter, set truck stance,
  // and tint the per-vehicle trimMat (strip + edge + underglow share it — no new materials).
  function applyBoardKitToVehicle(v) {
    if (!isBoardRide(v) || !v.wheels || !v.trimMat) return;
    const T = boardTruckOf(v), W = boardWheelOf(v);
    for (const w of v.wheels) {
      const cur = w.pivot.position.y > 0 ? w.pivot.position.y * 2 : W.dia;
      const s = W.dia / cur;
      if (w.mesh && w.mesh.scaling && typeof w.mesh.scaling.set === 'function') w.mesh.scaling.set(s, s, s);
      w.pivot.position.y = W.dia * 0.5;
      const sx = Math.sign(w.pivot.position.x) || 1;
      w.pivot.position.x = sx * (T.track / 2);
    }
    try {
      v.trimMat.emissiveColor.set(W.glow[0], W.glow[1], W.glow[2]);
      v.trimMat.diffuseColor.set(W.glow[0], W.glow[1], W.glow[2]);
    } catch { /* headless/material-mock safe */ }
  }
  // Applies a normalized custom descriptor onto a live vehicle (paint + hull).
  function applyVehicleCustom(v) {
    const c = v.custom || (v.custom = normalizeVehicleCustom(v.spec, null));
    if (c.paint && v.bodyMat) {
      const p = (CUSTOM_PAINTS || []).find(x => x.id === c.paint);
      if (p) { const rgb = hexToRgb01(p.hex); if (rgb) setVehiclePaint(v, rgb); }
    }
    if (c.neon && c.neon !== 'neon-none' && v.trimMat) {
      const rgb = neonRgbFromId(c.neon);
      if (rgb) {
        v.neonColor = rgb;
        v.neonId = c.neon;
        if (!v.mods) v.mods = { perf: {}, visual: {} };
        v.mods.visual.neon = 'neon-kit';
      }
    }
    v.customFinish = c.finish || 'gloss';
    v.customDeck = c.deck; v.customGrip = c.grip; v.customTrucks = c.trucks; v.customRails = c.rails; v.customWheels = c.wheels;
    const t = tunedStats(v.spec, c);
    v.maxHp = Math.round(t.hp);
    v.hp = Math.min(v.hp, v.maxHp);
    if (v.mods?.visual?.neon === 'neon-kit' || v.neonColor) applyCustomizationVisuals(v);
  }
  function clearSlotMeshes(v, slot) {
    v.customNodes = v.customNodes || {};
    const arr = v.customNodes[slot] || [];
    for (const m of arr) { try { m.dispose(); } catch { /* ignore */ } }
    v.customNodes[slot] = [];
  }
  function trackNode(v, slot, m) {
    v.customNodes = v.customNodes || {};
    (v.customNodes[slot] = v.customNodes[slot] || []).push(m);
    return m;
  }
  function applyCustomizationVisuals(v) {
    const vis = v.mods?.visual || {};
    const spec = v.spec;
    for (const slot of ['wheels', 'spoiler', 'neon', 'armor']) clearSlotMeshes(v, slot);
    // Wheels: trim rings on each wheel pivot (cars/flyers) reusing bodyMat/trimMat.
    if (vis.wheels) {
      const isHalo = vis.wheels === 'wheels-halo';
      for (const w of (v.wheels || [])) {
        const ring = BABYLON.MeshBuilder.CreateTorus('cust-ring', { diameter: 0.74, thickness: isHalo ? 0.09 : 0.05, tessellation: 12 }, scene);
        ring.parent = w.pivot || v.root;
        ring.material = isHalo ? v.trimMat : v.bodyMat;
        ring.rotation.y = Math.PI / 2;
        ring.isPickable = false;
        ring.freezeNormals(); ring.doNotSyncBoundingInfo = true;
        trackNode(v, 'wheels', ring);
      }
    }
    // Spoiler (cars/flyers only; rejected for micro at purchase, guarded here too).
    if (vis.spoiler && !spec.isMicro) {
      const gt = vis.spoiler === 'spoiler-gt';
      const blade = BABYLON.MeshBuilder.CreateBox('cust-spoil', { width: spec.w * 0.78, height: gt ? 0.1 : 0.08, depth: gt ? 0.5 : 0.3 }, scene);
      blade.parent = v.root; blade.material = v.bodyMat;
      blade.position.set(0, spec.h * (gt ? 1.25 : 1.16), -spec.l * 0.48);
      blade.isPickable = false;
      blade.freezeNormals(); blade.doNotSyncBoundingInfo = true;
      trackNode(v, 'spoiler', blade);
      if (gt) {
        for (const sx of [-1, 1]) {
          const strut = BABYLON.MeshBuilder.CreateBox('cust-strut', { width: 0.09, height: 0.34, depth: 0.12 }, scene);
          strut.parent = v.root; strut.material = v.bodyMat;
          strut.position.set(sx * spec.w * 0.3, spec.h * 1.05, -spec.l * 0.48);
          strut.isPickable = false;
          strut.freezeNormals(); strut.doNotSyncBoundingInfo = true;
          trackNode(v, 'spoiler', strut);
        }
      }
    }
    const neonActive = vis.neon === 'neon-kit' || (!!vis.neon && !!v.neonColor);
    if (v.underglow) {
      v.underglow.isVisible = neonActive;
      if (neonActive) v.underglow.material = v.trimMat;
    }
    // Neon: tint trim + underglow plane (shared trimMat — no extra materials).
    if (neonActive && v.neonColor && v.trimMat) {
      const [r, g, b] = v.neonColor;
      v.trimMat.emissiveColor.set(r * 1.25, g * 1.25, b * 1.25);
      v.trimMat.diffuseColor.set(r, g, b);
      v.trimMat.alpha = 0.92;
    } else if (v.trimMat && v.spec) {
      const glow = v.spec.glow || [0.2, 0.8, 1];
      v.trimMat.emissiveColor.set(glow[0], glow[1], glow[2]);
      v.trimMat.diffuseColor.set(glow[0], glow[1], glow[2]);
      v.trimMat.alpha = 1;
    }
    // Armor shell: side plates scale with armor tier, reusing bodyMat.
    const armorTier = perfTierOf(v.mods, 'armor');
    if (armorTier > 0) {
      for (const sx of [-1, 1]) {
        const plate = BABYLON.MeshBuilder.CreateBox('cust-armor', { width: 0.1, height: 0.3 + 0.12 * armorTier, depth: spec.l * 0.5 }, scene);
        plate.parent = v.root; plate.material = v.bodyMat;
        plate.position.set(sx * (spec.w * 0.5 + 0.06), spec.h * 0.45, 0);
        plate.isPickable = false;
        plate.freezeNormals(); plate.doNotSyncBoundingInfo = true;
        trackNode(v, 'armor', plate);
      }
    }
  }
  function applyGarageBlob(v, raw) {
    const b = sanitizeGarageBlob(raw);
    if (!b || !v) return false;
    v.mods = { perf: { ...b.perf }, visual: { ...b.visual } };
    v.neonColor = b.neonColor;
    v.neonId = b.neonId;
    v.favorite = b.favorite;
    if (b.paint && v.bodyMat) setVehiclePaint(v, b.paint);
    syncVehiclePerfStats(v);
    applyCustomizationVisuals(v);
    return true;
  }
  function buyPerfModOnVehicle(v, modId) {
    const m = PERF_BY_ID[modId];
    if (!m || m.slot === '__none') return { ok: false, reason: 'unknown' };
    const cur = v.mods.perf[m.slot];
    if (cur === modId) return { ok: false, reason: 'owned' };
    if (m.requires && cur !== m.requires) return { ok: false, reason: 'requires:' + m.requires };
    if (m.slot === 'spoiler') return { ok: false, reason: 'visual-only' };
    v.mods.perf[m.slot] = modId;
    const stats = syncVehiclePerfStats(v);
    applyCustomizationVisuals(v);
    return { ok: true, mod: m, stats };
  }
  function setVehicleNeon(v, { color, neonId, paintRGB } = {}) {
    if (!v || !v.mods) return false;
    v.mods.visual.neon = 'neon-kit';
    if (Array.isArray(paintRGB) && paintRGB.length >= 3) v.neonColor = paintRGB.slice(0, 3);
    else if (Array.isArray(color) && color.length >= 3) v.neonColor = color.slice(0, 3);
    else if (neonId) {
      v.neonId = neonId;
      const rgb = neonRgbFromId(neonId);
      if (rgb) v.neonColor = rgb;
    }
    applyCustomizationVisuals(v);
    return !!v.neonColor;
  }
  function buyVisualOnVehicle(v, partId, paintRGB) {
    if (partId === 'neon-kit') {
      setVehicleNeon(v, { paintRGB: paintRGB || neonRgbFromId(v.neonId) || getVehiclePaint(v) });
      return { ok: true };
    }
    if (partId === 'armor-shell') return { ok: false, reason: 'auto' };
    const slot = partId.startsWith('wheels') ? 'wheels' : partId.startsWith('spoiler') ? 'spoiler' : null;
    if (!slot) return { ok: false, reason: 'unknown' };
    if (slot === 'spoiler' && v.spec.isMicro) return { ok: false, reason: 'no-spoiler-on-micro' };
    v.mods.visual[slot] = partId;
    applyCustomizationVisuals(v);
    return { ok: true };
  }
  function spawnCustomVehicle(typeId, x, z, rotY = 0, ai = true, startY = null) {
    const fly = (VEHICLE_TYPES.find(s => s.id === typeId) || {}).canFly === true;
    const cap = fly ? CUSTOM_TRAFFIC.skyMax : CUSTOM_TRAFFIC.groundMax;
    const cur = countCustoms(vehicles, fly);
    if (ai && cur >= cap) return null; // perf cap: recycle, don't grow
    const v = spawnVehicle(typeId, x, z, rotY, ai, startY, { paintColor: customPaintRGB() });
    if (!v) return null;
    v.isCustom = true;
    return v;
  }
  function seedCustomTraffic() {
    // Parked showcase customs next to the starter fleet (ai=false => never recycled, enterable as usual).
    const parked = [
      ['sports', 20, 28], ['coupe', -14, 26], ['suv', 126, -112],
      ['sky_coupe', 8, 32], ['sky_taxi', -24, 36]
    ];
    for (const [type, x, z] of parked) {
      const v = spawnVehicle(type, x, z, Math.PI / 2, false, null, { paintColor: customPaintRGB() });
      if (v) { v.isCustom = true; v.isCustomParked = true; }
    }
    // Convert a slice of already-spawned stock AI into roaming customs (no new meshes).
    let groundBudget = CUSTOM_TRAFFIC.groundMax, skyBudget = CUSTOM_TRAFFIC.skyMax;
    for (const v of vehicles) {
      if (groundBudget <= 0 && skyBudget <= 0) break;
      if (!v.ai || v.driver === 'player' || v.isRampTruck || v.isCustom) continue;
      if (v.spec.canFly && skyBudget > 0) {
        v.bodyMat.diffuseColor.set(...customPaintRGB());
        v.isCustom = true; skyBudget--;
      } else if (!v.spec.canFly && skyBudget >= 0 && groundBudget > 0 && Math.random() < 0.35) {
        v.bodyMat.diffuseColor.set(...customPaintRGB());
        v.isCustom = true; groundBudget--;
      }
    }
  }
  function recycleFarTraffic(playerPos, playerVehicle, wantedLevel) {
    for (const v of vehicles) {
      if (!v.ai || v === playerVehicle || v.isRampTruck) continue;
      if (!v.driver || v.driver === 'player') continue; // parked/empty never recycled
      if (v.driver === 'police' && wantedLevel >= (v.spec.canFly ? 3 : 2)) continue; // active chaser
      const fly = !!v.spec.canFly;
      const dx = v.pos.x - playerPos.x, dz = v.pos.z - playerPos.z;
      const dist = Math.hypot(dx, dz);
      const limit = fly ? CUSTOM_TRAFFIC.despawnSky : CUSTOM_TRAFFIC.despawnGround;
      if (dist < limit) continue;
      // Teleport-recycle to a road-graph node in a ring around the player.
      let node = null;
      for (let tries = 0; tries < 8; tries++) {
        const c = nodes[Math.floor(Math.random() * nodes.length)];
        if (!c || !c.neighbors || !c.neighbors.length) continue;
        const d = Math.hypot(c.x - playerPos.x, c.z - playerPos.z);
        if (d >= CUSTOM_TRAFFIC.respawnMin && d <= CUSTOM_TRAFFIC.respawnMax + 160) { node = c; break; }
      }
      if (!node || !node.neighbors.length) continue;
      const next = nodes[node.neighbors[Math.floor(Math.random() * node.neighbors.length)]];
      if (!next) continue;
      const curb = (!fly && v.spec?.isMicro) ? MICRO_CURB_EXTRA : 0;
      const lane = fly ? null : getTrafficLane(node, next, curb);
      const t = 0.15 + Math.random() * 0.6;
      const rx = node.x + (next.x - node.x) * t + (lane ? lane.offsetX : 0);
      const rz = node.z + (next.z - node.z) * t + (lane ? lane.offsetZ : 0);
      let ry = fly ? (v.cruiseY || v.spec.cruiseY || 24) : 0.2;
      if (!fly) {
        try {
          const clear = v.spec?.isMicro ? 0.18 : 0.2;
          ry = city.getSurfaceHeight(rx, rz, v.pos.y || 0.2, 1.8) + clear;
        } catch { /* keep ry */ }
      }
      v.pos.set(rx, ry, rz);
      v.prevNode = node.id;
      v.targetNode = next;
      v.rotY = Math.atan2(next.x - node.x, next.z - node.z);
      v.speed = 0; v.vel.set(0, 0, 0);
      v.panicTimer = 0; v.overtakeT = 0; v.overtakeWait = 0; v.leadSpeed = Infinity;
      v.root.position.copyFrom(v.pos);
      v.root.rotation.y = v.rotY;
      // Refresh the custom mix without growing the pool.
      if (!v.isCustom && Math.random() < CUSTOM_TRAFFIC.roamFraction) {
        const cur = countCustoms(vehicles, fly);
        const cap = fly ? CUSTOM_TRAFFIC.skyMax : CUSTOM_TRAFFIC.groundMax;
        if (cur < cap) {
          v.bodyMat.diffuseColor.set(...customPaintRGB());
          v.isCustom = true;
        }
      }
    }
  }
  let vCustomSweepT = 0;
  let cockpitSweepT = 0;

  // Build (or reuse) the streamed cockpit interior for a vehicle.
  function ensureCockpit(v) {
    if (!v || v.cockpit || !cockpitLayoutFor(v.spec)) return v ? v.cockpit : null;
    try {
      const iv = buildCockpit(scene, BABYLON, v.spec);
      if (!iv) return null;
      iv.root.parent = v.root;
      v.cockpit = iv;
      return iv;
    } catch (e) { return null; }
  }

  // Slice 2: shared police/taxi/alarm strobe callback (additive; preserves prior siren gating).
  function animateEmergencyLights(v, t, wantedLevel) {
    if (v.sirenL && v.sirenR) {
      const active = (v.sirenOn && (v.driver === 'player' || wantedLevel > 0)) || v.alarmOn;
      const blink = Math.floor(t * 9) % 2 === 0;
      v.sirenL.scaling.y = active && blink ? 1.45 : 0.7;
      v.sirenR.scaling.y = active && !blink ? 1.45 : 0.7;
    } else if (v.alarmOn) {
      // Siren-lite for alarmed civilian cars: pulse the tail lights.
      const blink = Math.floor(t * 6) % 2 === 0;
      for (const tl of v.tailLights || []) tl.scaling.set(blink ? 1.3 : 1, blink ? 1.4 : 1, 1);
    }
    if (v.taxiSign) {
      const blink = Math.floor(t * 2.2) % 2 === 0;
      v.taxiSign.scaling.set(1, blink ? 1.15 : 0.85, 1);
    }
  }

  function spawnVehicle(typeId, x, z, rotY = 0, ai = true, startY = null, opts = {}) {
    const spec = VEHICLE_TYPES.find(v => v.id === typeId) || VEHICLE_TYPES[0];
    const visual = buildVehicleMesh(spec, opts.paintColor, !!opts.rampTruck);
    // Exterior detail kit: grille, bumpers, mirrors, handles, exhausts,
    // spoilers/rails/flaps by shell (shared mats, frozen statics).
    try {
      addExteriorDetailKit(BABYLON, scene, visual.root, spec, {
        body: visual.bodyMat, trim: visual.trimMat, dark: wheelMat, glass: glassMat,
      });
    } catch (e) { /* cosmetic only */ }
    const groundClear = spec.isMicro ? 0.18 : 0.2;
    let initialY = startY !== null
      ? startY
      : spec.canFly
        ? (ai ? (spec.cruiseY || 24) + (vehicles.length % 3) * 4.5 : 0.85)
        : groundClear;
    // Drape ground spawns onto terrainHeight (pads/roads are no longer ≈0).
    if (startY === null && !spec.canFly) {
      try {
        initialY = city.getSurfaceHeight(x, z, 2.8, 1.8) + groundClear;
      } catch { /* keep groundClear */ }
    }
    const v = {
      id: vehicles.length, // runtime row index only — never persisted; use uid
      uid: opts.uid || ('wild:' + spec.id + ':' + (wildSeq++)),
      spec,
      root: visual.root,
      bodyMat: visual.bodyMat,
      trimMat: visual.trimMat,
      paint: visual.paint || null,
      baseMaxHp: spec.hp,
      mods: (opts.mods && typeof opts.mods === 'object') ? { perf: { ...(opts.mods.perf || {}) }, visual: { ...(opts.mods.visual || {}) } } : { perf: {}, visual: {} },
      neonColor: opts.neonColor || null,
      custom: normalizeVehicleCustom(spec, opts.custom || null),
      boardFinish: null,
      truckId: opts.truckId || null,
      wheelId: opts.wheelId || null,
      sirenL: visual.sirenL,
      sirenR: visual.sirenR,
      taxiSign: visual.taxiSign,
      tailLights: visual.tailLights,
      boostFlames: visual.boostFlames,
      hoverPods: visual.hoverPods,
      rotorDiscs: visual.rotorDiscs,
      wheels: visual.wheels,
      frontBar: visual.frontBar,
      rearBar: visual.rearBar,
      underglow: visual.underglow,
      damageGlow: visual.damageGlow,
      doors: visual.doors || null,
      seatMount: visual.seatMount || null,
      neonId: opts.neonId || null,
      favorite: !!opts.favorite,
      micro: visual.micro || null,
      pos: new BABYLON.Vector3(x, initialY, z),
      vel: new BABYLON.Vector3(0, 0, 0),
      rotY,
      speed: 0,
      vy: 0,
      hp: spec.hp,
      maxHp: spec.hp,
      driver: null, // 'player' | 'ai' | 'police' | null
      ai,
      occupied: opts.occupied ?? ai,
      driverEntity: opts.driverEntity ?? null,
      hasPassenger: opts.hasPassenger ?? (ai && !spec.isPolice && !spec.canFly && !spec.isMicro
        && (spec.isTaxi || vehicles.length % 3 === 0)),
      engineOn: opts.engineOn ?? ai,
      alarmOn: opts.alarmOn ?? false,
      heatLink: opts.heatLink ?? false,
      leadSpeed: Infinity,
      honkTimer: HONK_INTERVAL,
      overtakeWait: 0,
      overtakeT: 0,
      panicTimer: 0,
      alarmFxTimer: 0,
      smokeFxTimer: 0,
      steerVis: 0,
      bodyEmisBase: [0.04, 0.05, 0.07],
      targetNode: null,
      prevNode: null,
      sirenOn: !!spec.isPolice,
      boost: 1.0,
      airborne: !!spec.canFly && initialY > 1.2,
      stuntTimer: 0,
      grounded: !spec.canFly || initialY <= 1.2,
      visualRoll: 0,
      visualPitch: 0,
      suspensionDip: 0,
      suspensionVel: 0,
      isDrifting: false,
      isBoosting: false,
      isDrafting: false,
      draftTimer: 0,
      driftScore: 0,
      driftTimer: 0,
      nearMissCd: 0,
      grindT: 0, grindCd: 0, grindFxT: 0, grinding: false,
      microHopCd: 0, jumpWasHeld: false, crashT: 0, grindSide: 1, trickFx: null, trickFxT: 0, trickCd: 0, manualT: 0,
      headlightsOn: true,
      autopilot: false,
      airPitch: 0,
      airRoll: 0,
      bumpCd: 0,
      ramCd: 0, // PIT-hit cooldown vs on-foot player
      dismountCd: 0, // driver-exit cooldown after a dismount
      rollA: 0, // rollover angle, unbounded (wrap for display/logic)
      rollV: 0, // rollover angular velocity (rad/s)
      rollLatched: false, // tipped past the point of no return
      rollTurtleT: 0, // time spent roof-down and nearly still
      rolled: false, // currently tipped (controls damped, auto-recovers)
      climbVy: 0, // smoothed vertical climb rate while grounded (launch source)
      prevFloorY: null, // last frame's ground height (edge/step detection)
      cruiseY: (spec.cruiseY || 24) + (vehicles.length % 3) * 4.5,
      hoverPhase: vehicles.length * 1.37,
      // Micro-only smoothed state (unused by cars; additive numeric fields).
      steerSm: 0, pushT: Math.random(), pumpPrev: 0, pumpCd: 0, carveSm: 0,
      trick: trickState()
    };
    if (v.spec.isMicro && v.spec.microStyle === 'board') applyBoardKitToVehicle(v);
    if (opts.boardFinish) applyBoardFinish(v, opts.boardFinish);
    if (v.underglow) v.underglow.isVisible = false;
    if (opts.garage) applyGarageBlob(v, opts.garage);
    if (v.mods && (Object.keys(v.mods.perf).length || Object.keys(v.mods.visual).length || v.neonColor)) {
      syncVehiclePerfStats(v);
      applyCustomizationVisuals(v);
    }
    if (opts.customPaint && !v.custom.paint) v.custom.paint = null;
    applyVehicleCustom(v);
    if (v.mods?.visual?.neon === 'neon-kit' || v.neonColor) applyCustomizationVisuals(v);
    if (opts.custom) v.hp = v.maxHp;
    if (opts.rampTruck) {
      v.isRampTruck = true;
      v.rampRoute = opts.rampTruck.route;
      v.rampWaypoint = 1;
      v.rampSpeed = opts.rampTruck.speed || 14;
    }
    v.root.position.copyFrom(v.pos);
    v.root.rotation.y = rotY;
    if (ai) {
      v.driver = spec.isPolice ? 'police' : 'ai';
      if (!v.driverEntity) v.driverEntity = { kind: v.driver };
      pickNearestNode(v);
    }
    vehicles.push(v);
    return v;
  }

  function pickNearestNode(v) {
    let best = nodes[0], bestD = Infinity;
    for (const n of nodes) {
      const d = Math.hypot(n.x - v.pos.x, n.z - v.pos.z);
      if (d < bestD) { bestD = d; best = n; }
    }
    v.prevNode = best.id;
    const nextId = best.neighbors[Math.floor(Math.random() * best.neighbors.length)];
    v.targetNode = nodes[nextId] || best;
  }

  // Spawn curated starter cars near the National Mall / Launchpad + living DC AI traffic!
  // Same 20 parked player-enterable rides at the same coordinates (uid-tagged for
  // save-stable ownership); ambient steals stay bare spawnVehicle calls below.
  const starterVehicleIds = [];
  const parkStarter = (typeId, x, z, rotY, uid) => {
    const v = spawnVehicle(typeId, x, z, rotY, false, null, uid ? { uid } : {});
    // Starter fleet grant = 1 car + 1 VTOL + all 9 micros; police/taxi/suv/sky
    // variants stay ambient stealables (hotwire/hijack path unchanged).
    if (STARTER_FLEET_TYPE_IDS.includes(typeId)) starterVehicleIds.push(v.id);
    return v;
  };
  for (const s of FLEET_STARTER) parkStarter(s.typeId, s.x, s.z, s.rotY, s.uid);

  // 42 Regular AI Traffic Vehicles cruising the full L'Enfant grid.
  // ~Every 5th spawn is a curb-riding micro (bike/scoot/board) with extra lane offset.
  const trafficPool = ['sedan', 'taxi', 'coupe', 'suv', 'van', 'sports', 'police', 'pickup', 'muscle'];
  const microTrafficPool = ['bike', 'ebike', 'escooter', 'scooter', 'esk8', 'eskate'];
  for (let i = 0; i < 42; i++) {
    const n = nodes[(i * 3) % nodes.length];
    if (!n.neighbors || !n.neighbors.length) continue;
    const next = nodes[n.neighbors[0]];
    if (!next) continue;
    const t = 0.18 + (i % 5) * 0.15;
    const x = n.x + (next.x - n.x) * t;
    const z = n.z + (next.z - n.z) * t;
    const useMicro = i % 5 === 4;
    const curb = useMicro ? MICRO_CURB_EXTRA : 0;
    const lane = getTrafficLane(n, next, curb);
    const rot = Math.atan2(lane.forwardX, lane.forwardZ);
    const type = useMicro
      ? microTrafficPool[i % microTrafficPool.length]
      : (i % 7 === 0 ? 'police' : trafficPool[i % trafficPool.length]);
    const v = spawnVehicle(type, x + lane.offsetX, z + lane.offsetZ, rot, true);
    v.prevNode = n.id;
    v.targetNode = next;
  }

  // 18 AI Flying Cars cruising DC sky lanes above the avenues
  const skyTrafficPool = ['sky_coupe', 'sky_taxi', 'sky_sports', 'sky_police'];
  for (let i = 0; i < 18; i++) {
    const n = nodes[(i * 5 + 2) % nodes.length];
    if (!n.neighbors || !n.neighbors.length) continue;
    const next = nodes[n.neighbors[0]];
    if (!next) continue;
    const t = 0.15 + (i % 5) * 0.16;
    const x = n.x + (next.x - n.x) * t;
    const z = n.z + (next.z - n.z) * t;
    const rot = Math.atan2(next.x - n.x, next.z - n.z);
    const type = i % 4 === 3 ? 'sky_police' : skyTrafficPool[i % skyTrafficPool.length];
    const v = spawnVehicle(type, x, z, rot, true);
    v.prevNode = n.id;
    v.targetNode = next;
  }

  seedCustomTraffic();

  // Moving stunt haulers carry a solid, visibly inclined rear ramp. They follow
  // authored DC routes so their launch decks are easy to find while exploring.
  for (const [index, route] of RAMP_TRUCK_ROUTES.slice(0, 2).entries()) {
    const start = route.waypoints[0];
    const truck = spawnVehicle('van', start.x, start.z, 0, false, null, {
      rampTruck: { route, speed: route.speed },
      paintColor: index === 0 ? [0.82, 0.26, 0.12] : [0.14, 0.32, 0.58]
    });
    truck.driver = 'ramp';
    truck.engineOn = true;
    truck.occupied = false;
  }

  // opts.paint ([r,g,b] triple, '#hex', or { color, finish, livery }) = explicit
  // garage/fleet choice; absent = legacy random Pay'n'Cloak roll. opts.repair
  // (default true) restores hull; cloak flow keeps calling resprayVehicle(v).
  function resprayVehicle(v, opts = {}) {
    if (!v || !v.bodyMat) return;
    const { repair = true, paint, paintColor, color, finish, livery } = opts;
    let paintRec;
    const explicit = paint !== undefined ? paint : (paintColor !== undefined ? paintColor : (color !== undefined || finish !== undefined || livery !== undefined ? { color, finish, livery } : undefined));
    if (explicit !== undefined) {
      paintRec = resolvePaint(v.spec, explicit);
    } else {
      const colors = [
        [0.10, 0.82, 1.0], [1.0, 0.24, 0.56], [0.22, 0.96, 0.45],
        [1.0, 0.72, 0.12], [0.65, 0.32, 1.0], [0.95, 0.95, 0.98]
      ];
      const c = colors[Math.floor(Math.random() * colors.length)];
      paintRec = { color: c, finish: (v.paint && v.paint.finish) || defaultFinishFor(v.spec), livery: (v.paint && v.paint.livery) || 'stock' };
    }
    applyPaintFinish(v.bodyMat, v.trimMat || null, paintRec, v.spec);
    v.paint = paintRec;
    if (repair) {
      v.hp = v.maxHp;
      if (v.damageGlow) v.damageGlow.isVisible = false;
    }
    v.alarmOn = false;
    v.heatLink = false;
  }

  // Slice 2: optional damage routing + panic broadcast (all additive).
  let onVehicleDamagedCb = null;
  let audioHook = null;
  let worldSysHook = null;

  function setOnVehicleDamaged(cb) {
    onVehicleDamagedCb = typeof cb === 'function' ? cb : null;
  }

  function emitVehicleDamaged(v, dmg, cause = 'impact') {
    if (typeof onVehicleDamagedCb === 'function') return onVehicleDamagedCb(v, dmg, cause);
    return undefined;
  }

  function damageVehicle(v, dmg, cause = 'impact') {
    if (!v) return;
    const handled = emitVehicleDamaged(v, dmg, cause);
    if (handled === true) return;
    v.hp = Math.max(0, v.hp - dmg);
    if (v.hp < v.maxHp * 0.5 && worldSysHook && typeof worldSysHook.spawnSmokePuff === 'function') {
      worldSysHook.spawnSmokePuff(v.pos);
    }
  }

  function panicTraffic(x, z, radius = PANIC_RADIUS) {
    for (const v of vehicles) {
      if (!v.driver || v.driver === 'player') continue;
      if (Math.hypot(v.pos.x - x, v.pos.z - z) <= radius) {
        v.panicTimer = PANIC_DURATION;
        v.overtakeWait = 0;
        v.honkTimer = HONK_INTERVAL;
      }
    }
  }

  function trafficSpeedLimit(vehicle, playerPos, playerVehicle, cruiseSpeed, civilians) {
    const forwardX = Math.sin(vehicle.rotY);
    const forwardZ = Math.cos(vehicle.rotY);
    const lookAhead = 7 + Math.max(vehicle.speed, cruiseSpeed) * 0.9;
    const halfLength = vehicle.spec.l * 0.5;
    const halfWidth = vehicle.spec.w * 0.5;
    let limit = cruiseSpeed;

    for (const other of vehicles) {
      if (other === vehicle || Math.abs(other.pos.y - vehicle.pos.y) >= 3) continue;
      const dx = other.pos.x - vehicle.pos.x;
      const dz = other.pos.z - vehicle.pos.z;
      const ahead = dx * forwardX + dz * forwardZ;
      if (ahead <= 0 || ahead >= lookAhead) continue;
      const side = Math.abs(dx * forwardZ - dz * forwardX);
      const headingCos = Math.cos(other.rotY - vehicle.rotY);
      const headingSin = Math.abs(Math.sin(other.rotY - vehicle.rotY));
      // The road graph has shared centerlines. Yield to traffic flowing in our direction
      // and stopped vehicles without locking both directions of a road in place.
      if (other !== playerVehicle && other.driver && headingCos < 0.5) continue;
      const otherHalfWidth = (other.spec.w * Math.abs(headingCos) + other.spec.l * headingSin) * 0.5;
      if (side > halfWidth + otherHalfWidth + 0.35) continue;
      const otherHalfLength = (other.spec.l * Math.abs(headingCos) + other.spec.w * headingSin) * 0.5;
      const gap = ahead - halfLength - otherHalfLength;
      const leadSpeed = Math.max(0, other.speed * headingCos);
      if (leadSpeed < vehicle.leadSpeed) vehicle.leadSpeed = leadSpeed;
      limit = Math.min(limit, Math.max(0, leadSpeed + (gap - STOP_LINE_QUEUE_GAP) / 0.8));
    }

    if (!playerVehicle && Math.abs(playerPos.y - vehicle.pos.y) < 2.5) {
      const dx = playerPos.x - vehicle.pos.x;
      const dz = playerPos.z - vehicle.pos.z;
      const ahead = dx * forwardX + dz * forwardZ;
      const side = Math.abs(dx * forwardZ - dz * forwardX);
      if (ahead > 0 && ahead < lookAhead && side < halfWidth + 0.8) {
        limit = Math.min(limit, Math.max(0, (ahead - halfLength - 2.5) / 0.8));
      }
    }
    if (!vehicle.spec.canFly) {
      for (const pedestrian of civilians) {
        if (!pedestrian.crossing?.entered || pedestrian.state !== 'walk' || Math.abs(pedestrian.pos.y - vehicle.pos.y) >= 1.8) continue;
        const dx = pedestrian.pos.x - vehicle.pos.x;
        const dz = pedestrian.pos.z - vehicle.pos.z;
        const ahead = dx * forwardX + dz * forwardZ;
        const side = Math.abs(dx * forwardZ - dz * forwardX);
        if (ahead > 0 && ahead < lookAhead && side < halfWidth + 1.25) {
          limit = Math.min(limit, Math.max(0, (ahead - halfLength - 2.5) / 0.8));
        }
      }
    }
    return limit;
  }

  const _headings = [];
  const _surfaceGrip = { gripMult: 1, dragMult: 1, maxSpeedMult: 1 };
  const _bailOutResult = { speed: 0, vx: 0, vz: 0, rotY: 0 };

  function getSurfaceGrip(x, z, roadWetness) {
    const surface = city.getSurfaceType ? city.getSurfaceType(x, z) : 'asphalt';
    let gripMult = 1 - roadWetness * 0.24;
    let dragMult = 1.0;
    let maxSpeedMult = 1.0;
    if (surface === 'grass' || surface === 'dirt') {
      gripMult *= 0.68;
      dragMult = 1.35;
      maxSpeedMult = 0.84;
    } else if (surface === 'water') {
      gripMult *= 0.45;
      dragMult = 1.8;
      maxSpeedMult = 0.55;
    } else if (surface === 'ramp') {
      gripMult *= 1.08;
    }
    _surfaceGrip.gripMult = gripMult;
    _surfaceGrip.dragMult = dragMult;
    _surfaceGrip.maxSpeedMult = maxSpeedMult;
    return _surfaceGrip;
  }

  function isSlipstreaming(v) {
    if (Math.abs(v.speed) < 14) return false;
    const fx = Math.sin(v.rotY);
    const fz = Math.cos(v.rotY);
    for (let i = 0; i < vehicles.length; i++) {
      const other = vehicles[i];
      if (other === v || other.speed < 12) continue;
      const dx = other.pos.x - v.pos.x;
      const dz = other.pos.z - v.pos.z;
      const distSq = dx * dx + dz * dz;
      if (distSq < 36 || distSq > 784) continue; // 6m to 28m
      const dist = Math.sqrt(distSq);
      const dot = (dx * fx + dz * fz) / dist;
      if (dot > 0.92) return true;
    }
    return false;
  }

  function toggleSiren(v) {
    if (!v || !v.spec.isPolice) return false;
    v.sirenOn = !v.sirenOn;
    return v.sirenOn;
  }

  function toggleHeadlights(v) {
    if (!v) return false;
    v.headlightsOn = !v.headlightsOn;
    return v.headlightsOn;
  }

  function toggleAutopilot(v) {
    if (!v || !v.spec.canFly) return false;
    v.autopilot = !v.autopilot;
    return v.autopilot;
  }

  // Waypoint self-driving: ground cars route over the road graph, flyers
  // fly direct. Returns the route object, or null when unroutable.
  function setAutopilotDestination(v, x, z, label = '') {
    if (!v || !v.spec || v.spec.isMicro) return null;
    cancelAutopilot(v, true);
    if (v.spec.canFly) {
      const cruise = v.cruiseY || v.spec.cruiseY || 24;
      let surface = 0;
      try { surface = city.getSurfaceHeight(x, z, cruise, 1.8, 0.02); } catch (e) { surface = 0; }
      v.clickFlightTarget = { x, y: Math.max(surface + 8, cruise), z };
      v.autopilotRoute = { flyer: true, label, destX: x, destZ: z };
      v.autopilot = true;
      return v.autopilotRoute;
    }
    const route = findRouteOnGraph(roadGraph, v.pos.x, v.pos.z, x, z);
    if (!route) return null;
    v.autopilotRoute = {
      nodes: route.nodes, direct: !!route.direct, idx: 0, label,
      destX: x, destZ: z, stuckT: 0, reroutes: 0,
    };
    v.autopilot = true;
    return v.autopilotRoute;
  }

  function cancelAutopilot(v, silent = false) {
    if (!v) return false;
    const had = !!(v.autopilotRoute || v.autopilot);
    v.autopilotRoute = null;
    v.autopilot = false;
    if (v.spec && v.spec.canFly && !silent) v.clickFlightTarget = null;
    return had;
  }

  function bailOut(v) {
    if (!v) return null;
    v.driver = null;
    v.occupied = false;
    v.engineOn = false;
    v.autopilotRoute = null;
    v.autopilot = false;
    _bailOutResult.speed = v.speed;
    _bailOutResult.vx = v.vel.x;
    _bailOutResult.vz = v.vel.z;
    _bailOutResult.rotY = v.rotY;
    return _bailOutResult;
  }

  const worldCollision = { skipLowVaultable: true };
  const groundClearance = 0.2;
  const hoverClearance = 0.85;

  function groundSupport(v) {
    const step = v.grounded ? 0.45 : 0.02;
    const radius = Math.max(0.3, v.spec.w * 0.38);
    return city.getSurfaceHeight(v.pos.x, v.pos.z, v.pos.y - groundClearance, radius, step) + groundClearance;
  }

  function settleGroundVehicle(v, dt) {
    const floor = groundSupport(v);
    v.vy -= 30 * dt;
    v.pos.y = Math.max(floor, v.pos.y + v.vy * dt);
    v.grounded = v.pos.y <= floor;
    if (v.grounded) v.vy = 0;
  }

  function update(dt, t, playerPos, playerVehicle, controls, wantedLevel, onStunt, onHitWall, onLand, onHitVehicle, roadWetness = 0, civilians = [], hooks = {}) {
    vehFrame++;
    if (hooks) {
      if (typeof hooks.onVehicleDamaged === 'function') onVehicleDamagedCb = hooks.onVehicleDamaged;
      if (hooks.audio) audioHook = hooks.audio;
      if (hooks.worldSys) worldSysHook = hooks.worldSys;
    }
    vCustomSweepT += dt;
    if (vCustomSweepT >= CUSTOM_TRAFFIC.sweepEvery) {
      vCustomSweepT = 0;
      recycleFarTraffic(playerPos, playerVehicle, wantedLevel);
    }
    // Cockpit interior streaming: build near the player, drop far ones.
    cockpitSweepT += dt;
    if (cockpitSweepT >= 0.6) {
      cockpitSweepT = 0;
      try {
        const plan = cockpitStreamDecision(vehicles, playerPos, playerVehicle);
        for (const target of plan.drop) {
          disposeCockpit(target.cockpit);
          target.cockpit = null;
          target._shellHidden = false;
        }
        for (const target of plan.build) {
          if (!ensureCockpit(target)) break;
        }
      } catch (e) { /* streaming never breaks the frame */ }
    }
    // Pulse shared dark-orange hood damage material
    const dmgPulse = 0.5 + 0.5 * Math.sin(t * 8.5);
    damageMat.emissiveColor.set(0.68 + dmgPulse * 0.42, 0.18 + dmgPulse * 0.18, 0.02 + dmgPulse * 0.03);
    damageMat.alpha = 0.48 + dmgPulse * 0.34;

    const visualRange = hooks.vehicleVisualRange ?? 250;
    const view = hooks.viewPosition ?? playerPos;
    const viewFx = hooks.viewForward?.x ?? 0;
    const viewFz = hooks.viewForward?.z ?? 1;
    const driving = !!(playerVehicle || hooks.playerInVehicle);
    // While driving: full 360° traffic bubble (rear/side cars must stay visible).
    // On foot: mild behind cull only for far cars.
    const driveRange = visualRange + (driving ? 70 : 0);
    // Staggered dispatch: only a few interceptors join the chase at once, so
    // the first crime pulls 1-2 units instead of the whole fleet. Slots free
    // up when a chaser dismounts, is stolen, or heat drops.
    const maxChasers = wantedLevel >= 5 ? 8 : wantedLevel >= 4 ? 6 : wantedLevel >= 3 ? 4 : wantedLevel === 2 ? 2 : 1;
    let chaserCount = 0;
    for (const v of vehicles) if (v.chaser && v.driver === 'police') chaserCount++;
    for (const v of vehicles) {
      const fromX = v.pos.x;
      const fromZ = v.pos.z;
      const distanceSq = (fromX - view.x) ** 2 + (fromZ - view.z) ** 2;
      const visible = v.root.isEnabled();
      const renderRange = driveRange + (v.spec.canFly ? 75 : 0);
      // Active ride is never culled. In a vehicle, nearby traffic is distance-only
      // so mirrors/sides don't pop out. On foot, a soft front cone trims far rear.
      let inView = distanceSq <= renderRange ** 2;
      if (!driving && inView) {
        const facing = facingDot(view.x, view.z, viewFx, viewFz, fromX, fromZ);
        inView = shouldRenderInView({
          distSq: distanceSq,
          facing,
          range: renderRange,
          visible,
          keepClose: 90,
          frontDot: -0.75,
          keepDot: -0.92,
          rangeHysteresis: 40,
        });
      }
      const renderNear = v === playerVehicle || v.driver === 'player' || v.chaser || inView;
      if (renderNear !== visible) v.root.setEnabled(renderNear);
      // Occupied ride: root + cabin/roof always on (flyers included).
      if (v === playerVehicle || v.driver === 'player') {
        if (!v.root.isEnabled()) v.root.setEnabled(true);
        v._shellHidden = false;
        try {
          if (typeof v.root.getChildMeshes === 'function') {
            for (const m of v.root.getChildMeshes(false)) {
              if (m?.name === 'cabin' || m?.name === 'roof') m.setEnabled(true);
            }
          }
        } catch { /* mesh walk optional */ }
      }
      let isBoosting = false;
      const hullRatio = v.hp / v.maxHp;
      const engineWear = Math.max(0, Math.min(1, (0.60 - hullRatio) / 0.60));
      const speedFactorFromHull = 1 - engineWear * 0.38;
      const powerFactorFromHull = 1 - engineWear * 0.52;
      const boostAvailable = hullRatio > MIN_BOOST_HULL && v.boost > 0.05;
      let isBraking = false;
      if (v.bumpCd > 0) v.bumpCd = Math.max(0, v.bumpCd - dt);
      v.isDrifting = false;
      v.isBoosting = false;

      // Police / taxi / alarm strobes (Slice 2 shared callback).
      if (renderNear) animateEmergencyLights(v, t, wantedLevel);

      let stepDt = dt;
      if (!renderNear && v !== playerVehicle && !v.chaser && !v.isRampTruck) {
        v._simAccum = (v._simAccum || 0) + dt;
        if (((vehFrame + (v.id | 0)) & 3) !== 0) continue;
        stepDt = Math.min(0.16, v._simAccum);
        v._simAccum = 0;
      } else {
        v._simAccum = 0;
      }

      if (v === playerVehicle && v.spec.canFly) {
        // ---- PLAYER FLYING CAR (VTOL SPINNER) 3D ARCADE FLIGHT PHYSICS ----
        if (controls.toggleAutopilot) toggleAutopilot(v);
        if (controls.toggleSiren) toggleSiren(v);
        if (controls.toggleHeadlights) toggleHeadlights(v);
        let throttle = (controls.forward ? 1 : 0) - (controls.back ? 1 : 0);
        let steer = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
        let climb = (controls.ascend ? 1 : 0) - (controls.descend ? 1 : 0);
        const manualFly = controls.forward || controls.back || controls.left || controls.right ||
            controls.ascend || controls.descend;
        const routeTarget = v.autopilotRoute && v.autopilotRoute.flyer && !manualFly;
        if ((manualFly || v.autopilot) && !routeTarget) v.clickFlightTarget = null;
        if (manualFly && v.autopilotRoute) {
          cancelAutopilot(v);
          hooks.onAutopilotCancel && hooks.onAutopilotCancel(v);
        }
        const target = v.clickFlightTarget;
        let targetSpeed = 0;
        if (target) {
          const dx = target.x - v.pos.x, dz = target.z - v.pos.z;
          const distance = Math.hypot(dx, dz);
          const altitudeError = target.y - v.pos.y;
          if (distance < 2.5 && Math.abs(altitudeError) < 0.75 && Math.abs(v.speed) < 2 && Math.abs(v.vy) < 2) {
            v.clickFlightTarget = null;
          } else {
            if (distance >= 2.5) {
              const yawError = Math.atan2(dx, dz) - v.rotY;
              const turn = Math.atan2(Math.sin(yawError), Math.cos(yawError));
              steer = Math.max(-1, Math.min(1, turn * 2));
              targetSpeed = Math.min(26, Math.max(0, distance - 1.8) * 2.2) * Math.max(0, Math.cos(turn * 1.5));
            }
            climb = Math.max(-1, Math.min(1, (altitudeError - v.vy * 0.18) * 0.2));
          }
        }
        // Cruise control only when no waypoint route owns the target block.
        if (v.autopilot && !(v.autopilotRoute && v.autopilotRoute.flyer)) {
          if (throttle === 0 && steer === 0 && climb === 0) {
            throttle = 0.65;
            const altDiff = v.cruiseY - v.pos.y;
            if (Math.abs(altDiff) > 1.0) climb = Math.max(-0.8, Math.min(0.8, altDiff * 0.15));
          } else if (Math.abs(steer) > 0 || throttle < 0) {
            v.autopilot = false;
          }
        }
        const boosting = controls.boost && boostAvailable && (throttle > 0 || climb > 0);
        isBoosting = boosting;
        isBraking = throttle < 0;
        v.isBoosting = boosting;
        v.isDrifting = false;

        const TURBO = turboTuning(v);
        const turboRechargeMult = Math.max(0.5, controls.turboRechargeMult || 1);
        if (boosting) v.boost = Math.max(0, v.boost - dt * 0.36 * TURBO.drain);
        else v.boost = Math.min(1, v.boost + dt * 0.18 * TURBO.recharge * turboRechargeMult);

        const EFFFLY = effectiveVehicleStats(v);
        const maxSpd = EFFFLY.maxSpeed * speedFactorFromHull * (boosting ? TURBO.flyBoostSpeed : 1.0);
        const acc = EFFFLY.accel * powerFactorFromHull * (boosting ? TURBO.flyBoostAccel : 1.0);

        if (target) {
          const change = Math.max(-acc * dt, Math.min(acc * dt, Math.min(targetSpeed, maxSpd) - v.speed));
          v.speed += change;
        } else if (throttle > 0) {
          v.speed = Math.min(maxSpd, v.speed + acc * dt);
        } else if (throttle < 0) {
          v.speed = Math.max(-EFFFLY.maxSpeed * speedFactorFromHull * 0.42, v.speed - acc * 1.15 * dt);
        } else {
          // Smooth air-drag damping to hover
          v.speed *= Math.pow(0.32, dt);
          if (Math.abs(v.speed) < 0.2) v.speed = 0;
        }

        // Responsive yaw steering even while hovering in place!
        const speedFactor = Math.min(1, Math.abs(v.speed) / 14);
        const dirSign = v.speed >= -0.5 ? 1 : -1;
        const yawFactor = 0.65 + 0.35 * speedFactor;
        v.rotY += steer * EFFFLY.turn * yawFactor * dirSign * dt;
        v.steerVis = steer * 0.45;

        const fx = Math.sin(v.rotY);
        const fz = Math.cos(v.rotY);
        const airGrip = 5.4;
        const blend = 1 - Math.exp(-airGrip * dt);
        v.vel.x += (fx * v.speed - v.vel.x) * blend;
        v.vel.z += (fz * v.speed - v.vel.z) * blend;

        v.pos.x += v.vel.x * dt;
        v.pos.z += v.vel.z * dt;

        // Sweep the lateral move before testing the vertical path at the
        // resulting location. This also prevents landing on the far side
        // of a wall that stopped the vehicle.
        const bodyHeight = v.spec.h * 1.12 + 0.06;
        v.pos.x = Math.max(WORLD_BOUNDS.minX + 6, Math.min(WORLD_BOUNDS.maxX - 6, v.pos.x));
        v.pos.z = Math.max(WORLD_BOUNDS.minZ + 6, Math.min(WORLD_BOUNDS.maxZ - 6, v.pos.z));
        if (city.resolveCircleMotion(v.pos, fromX, fromZ, 2.3, bodyHeight, worldCollision)) {
          v.clickFlightTarget = null;
          const hitSpd = Math.abs(v.speed);
          if (hitSpd > 10 && onHitWall) onHitWall(hitSpd);
          v.speed *= -0.25;
          v.vel.scaleInPlace(0.35);
        }

        // Vertical VTOL Thrusters + Automatic Altitude Hold
        const fromY = v.pos.y;
        const targetVy = (climb > 0 ? (boosting ? 28 : 20) * speedFactorFromHull : climb < 0 ? -19 : 0) *
          (target ? Math.abs(climb) : 1);
        v.vy += (targetVy - v.vy) * Math.min(1, dt * (climb !== 0 ? 6.5 : 5.5));
        v.pos.y += v.vy * dt;

        const surfaceY = city.getSurfaceHeight(v.pos.x, v.pos.z, fromY - hoverClearance, 1.8, 0.02);
        const minY = surfaceY + hoverClearance;
        const ceiling = v.vy > 0 ? city.getCeilingHeight(v.pos.x, v.pos.z, fromY + bodyHeight, 2.3) : Infinity;
        const maxY = Math.min(88, ceiling - bodyHeight);
        if (v.pos.y <= minY) {
          v.pos.y = minY;
          if (!v.grounded && Math.abs(v.vy) > 8) {
            onLand && onLand(0, Math.abs(v.vy), v.pos);
          }
          if (v.vy < 0) v.vy = 0;
          v.grounded = true;
          v.airborne = false;
        } else {
          if (v.pos.y > maxY) {
            v.pos.y = maxY;
            if (v.vy > 0) v.vy = 0;
          }
          v.grounded = false;
          v.airborne = true;
        }

        // Smooth aerial banking, climb/dive pitch & subtle hover bob
        const hoverBob = Math.sin(t * 3.1 + v.hoverPhase) * (v.grounded ? 0.08 : 0.16);
        const targetRoll = -steer * (0.12 + speedFactor * 0.24);
        const targetPitch = Math.max(-0.34, Math.min(0.34, -v.vy * 0.015 + throttle * 0.065 + (boosting ? -0.04 : 0)));
        const attBlend = 1 - Math.exp(-9 * dt);
        v.visualRoll += (targetRoll - v.visualRoll) * attBlend;
        v.visualPitch += (targetPitch - v.visualPitch) * attBlend;

        v.root.position.set(v.pos.x, v.pos.y + hoverBob, v.pos.z);
        v.root.rotation.y = v.rotY;
        v.root.rotation.z = v.visualRoll;
        v.root.rotation.x = v.visualPitch;
        v._cockpitSteer = steer;
      } else if (v === playerVehicle) {
        // ---- PLAYER ARCADE OPEN-WORLD DRIVING PHYSICS (REGULAR GROUND CARS) ----
        if (controls.toggleSiren) toggleSiren(v);
        if (controls.toggleHeadlights) toggleHeadlights(v);
        if (v.nearMissCd > 0) v.nearMissCd = Math.max(0, v.nearMissCd - dt);

        let throttle = (controls.forward ? 1 : 0) - (controls.back ? 1 : 0);
        let steer = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
        // Rolled over: no power, dulled steering until it settles back.
        if (v.rolled) { throttle = 0; steer *= 0.25; }
        // Waypoint self-driving: manual drive input disengages, otherwise
        // pure-pursuit follows the road-graph route (arrival via hook).
        if (v.autopilotRoute && !v.autopilotRoute.flyer) {
          const manual = controls.forward || controls.back || controls.left || controls.right || controls.handbrake;
          if (manual) {
            cancelAutopilot(v);
            hooks.onAutopilotCancel && hooks.onAutopilotCancel(v);
          } else {
            const EFFMS = effectiveVehicleStats(v);
            const step = followRouteStep(v.pos, v.rotY, v.speed, v.autopilotRoute, {
              maxSpeed: EFFMS.maxSpeed,
              cruiseSpeed: EFFMS.maxSpeed * 0.55,
              arriveRadius: 9,
            });
            if (step.arrived) {
              throttle = 0; steer = 0;
              const label = v.autopilotRoute.label;
              cancelAutopilot(v, true);
              hooks.onAutopilotArrive && hooks.onAutopilotArrive(v, label);
            } else if (v.autopilotRoute.unstickT > 0) {
              // Unstick maneuver: reverse out with lock, then resume.
              v.autopilotRoute.unstickT -= dt;
              throttle = -0.7;
              steer = 0.8;
            } else {
              throttle = step.throttle;
              steer = step.steer;
              const ap = v.autopilotRoute;
              if (Math.abs(v.speed) < 1.2) ap.stuckT = (ap.stuckT || 0) + dt;
              else { ap.stuckT = 0; ap.unstickN = 0; }
              if (ap.stuckT > 4) {
                ap.stuckT = 0;
                ap.unstickN = (ap.unstickN || 0) + 1;
                if (ap.unstickN <= 3) {
                  ap.unstickT = 1.2;
                } else if ((ap.reroutes || 0) < 2) {
                  const fresh = findRouteOnGraph(roadGraph, v.pos.x, v.pos.z, ap.destX, ap.destZ);
                  if (fresh) { ap.nodes = fresh.nodes; ap.idx = 0; ap.direct = fresh.direct; ap.reroutes++; ap.unstickN = 0; }
                } else {
                  cancelAutopilot(v);
                  hooks.onAutopilotCancel && hooks.onAutopilotCancel(v);
                }
              }
            }
          }
        }
        const drifting = controls.handbrake && !v.autopilotRoute;
        const boosting = controls.boost && boostAvailable && throttle > 0;
        const activeDrift = drifting && v.grounded && Math.abs(v.speed) > 9;
        const surf = getSurfaceGrip(v.pos.x, v.pos.z, roadWetness);
        const drafting = isSlipstreaming(v);

        isBoosting = boosting;
        isBraking = !!(controls.back || controls.handbrake || throttle < 0);
        v.isBoosting = boosting;
        v.isDrifting = activeDrift;
        v.isDrafting = drafting;
        v.draftTimer = drafting ? v.draftTimer + dt : 0;

        if (activeDrift) {
          v.driftTimer += dt;
          v.driftScore += Math.abs(v.speed) * (0.6 + Math.abs(steer) * 0.8) * 3.5 * dt;
        } else if (v.driftTimer > 0) {
          if (v.driftTimer > 0.4 && v.driftScore >= 25) {
            const pts = Math.round(v.driftScore);
            onStunt && onStunt(pts);
            hooks.onDriftScore && hooks.onDriftScore(pts);
          }
          v.driftTimer = 0;
          v.driftScore = 0;
        }

        const TURBO = turboTuning(v);
        const turboRechargeMult = Math.max(0.5, controls.turboRechargeMult || 1);
        if (boosting) v.boost = Math.max(0, v.boost - dt * 0.40 * TURBO.drain);
        else {
          // Drifting around corners or slipstreaming recharges turbo capacitor faster!
          const driftRecharge = (activeDrift && steer !== 0) ? 0.24 : 0;
          const draftRecharge = drafting ? 0.18 : 0;
          v.boost = Math.min(1, v.boost + dt * (0.16 + driftRecharge + draftRecharge) * TURBO.recharge * turboRechargeMult);
        }

        const MT = v.spec.isMicro ? microTune(v) : null;
        // Board-kit + perf-mod multipliers (1.0 for stock rides, so old-car feel is unchanged).
        const BOARDK = (v.spec.isMicro && v.spec.microStyle === 'board')
          ? { T: boardTruckOf(v), W: boardWheelOf(v) } : null;
        const PEFFG = effectiveVehicleStats(v);
        const pSpdG = v.spec.maxSpeed > 0 ? PEFFG.maxSpeed / v.spec.maxSpeed : 1;
        const pAccG = v.spec.accel > 0 ? PEFFG.accel / v.spec.accel : 1;
        const pTrnG = v.spec.turn > 0 ? PEFFG.turn / v.spec.turn : 1;
        const bTurnG = BOARDK ? BOARDK.T.turnMult : 1;
        const bGripG = BOARDK ? BOARDK.T.gripMult * BOARDK.W.gripMult : 1;
        const bSpdG = BOARDK ? BOARDK.W.speedMult : 1;
        const bAccG = BOARDK ? BOARDK.W.accelMult : 1;
        // FEEL + T1 unified micro hop/ollie: single jump rising-edge for trick rides only.
        // Space doubles as handbrake: tap = ollie/hop, hold = drift (intended).
        if (v.microHopCd > 0) v.microHopCd = Math.max(0, v.microHopCd - dt);
        if (v.trickCd > 0) v.trickCd = Math.max(0, v.trickCd - dt);
        if (isTrickRide(v)) {
          const st = v.trick;
          const jumpDown = !!(controls && controls.jump);
          const tap = jumpDown && !st.prevJump; st.prevJump = jumpDown;
          v.jumpWasHeld = jumpDown;
          if (jumpDown) st.jumpHeld += dt; else st.jumpHeld = 0;
          if (st.mode === 'ride') { st.cool += dt; if (st.cool > 4) { st.staleness = Object.create(null); st.cool = 0; } }
          if (v.grounded && tap && st.jumpHeld < 0.28 && Math.abs(v.speed) > 1.2 && v.microHopCd <= 0 && !v.grinding) {
            const pop = 8.6 + Math.min(2.4, Math.abs(v.speed) * 0.06) + (controls.forward ? 0.9 : 0);
            v.vy = Math.max(v.vy, pop); v.grounded = false; st.mode = 'air'; st.airT = 0; st.flick = null; st.flickT = 0;
            st.yawAtTakeoff = v.rotY; st.vyAtTakeoff = pop; st.ollieT = performance.now() / 1000; st.cool = 0;
            v.microHopCd = 0.5; v.trickCd = 0.9; v.trickFx = 'ollie'; v.trickFxT = 0;
            trickAdd(st, 'ollie');
            const ah0 = hooks.audio; if (ah0 && typeof ah0.playKickPush === 'function') ah0.playKickPush(0.6);
            else if (ah0 && typeof ah0.playJump === 'function') ah0.playJump();
            if (hooks.onRideTrick) hooks.onRideTrick({ trick: 'hop', airTime: 0.1, impactVy: 0, pos: v.pos });
          }
          if (st.mode === 'air' && !v.grounded) {
            st.airT += dt;
            const fTap = (controls.left ? 'heelflip' : controls.right ? 'kickflip' : controls.back ? 'shove-it' : controls.forward ? 'nosegrab' : null);
            if (!st.flick && fTap && st.airT < 0.5) { st.flick = fTap; st.flickT = st.airT; v.trickFx = fTap === 'nosegrab' ? null : 'kickflip'; v.trickFxT = 0; trickAdd(st, fTap); const ahf = hooks.audio; if (ahf && typeof ahf.playKickPush === 'function') ahf.playKickPush(0.9); }
            const steerAx = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
            const pitchAx = (controls.forward ? 1 : 0) - (controls.back ? 1 : 0);
            v.airRoll = Math.max(-0.6, Math.min(0.6, v.airRoll - steerAx * 2.2 * dt));
            v.airPitch = Math.max(-0.6, Math.min(0.6, v.airPitch - pitchAx * 1.6 * dt));
            v.rotY += steerAx * 0.9 * dt;
            if (v.vy < 1.5 && city && Array.isArray(city.colliders)) {
              const rail = probeGrindRail(city.colliders, v);
              if (rail && Math.abs(v.speed) > TRICK_BAIL.minGrindSpeed) {
                st.mode = 'grind';
                st.grind = { top: rail.top, axisX: rail.axisX, axisZ: rail.axisZ, kind: rail.b.kind, tickT: 0 };
                st.bal = 0; v.pos.y = rail.top + 0.32; v.vy = 0; v.grounded = false;
                v.rotY = Math.atan2(rail.axisX, rail.axisZ);
                v.grinding = true; v.grindT = 0; v.grindCd = 0.6;
                trickAdd(st, Math.abs(rail.axisX) > 0.7 ? 'boardslide' : 'grind50');
                if (hooks.onRideTrick) hooks.onRideTrick({ trick: 'grindStart', pos: v.pos });
                const ahg = hooks.audio; if (ahg && typeof ahg.playKickPush === 'function') ahg.playKickPush(1.0);
              }
            }
          } else if (st.mode === 'grind') {
            const g = st.grind;
            v.pos.y += ((g.top + 0.32) - v.pos.y) * Math.min(1, dt * 14);
            v.vy = 0; v.grounded = false;
            v.rotY = Math.atan2(g.axisX, g.axisZ);
            const along = Math.sign(v.speed) || 1;
            v.speed -= along * Math.min(Math.abs(v.speed), 3.2 * dt);
            g.tickT += dt; v.grindT += dt; v.grindCd = 0.6;
            const balRate = (Math.sin(performance.now() / 380 + v.pos.x * 0.2) * 1.4 + (Math.abs(v.speed) > 14 ? 0.6 : 0)) * dt;
            st.bal += balRate;
            const correct = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
            st.bal -= correct * 2.4 * dt;
            v.visualRoll += (st.bal * 0.35 - v.visualRoll) * Math.min(1, dt * 6);
            v.grindFxT -= dt;
            if (g.tickT > 0.25) { g.tickT = 0; trickAdd(st, g.kind === 'railing' || g.kind === 'guardrail' ? 'grind50' : 'boardslide'); if (hooks.onRideTrick) hooks.onRideTrick({ trick: 'grindTick', pos: v.pos }); }
            if (hooks.onRideTrick && v.grindFxT <= 0) { v.grindFxT = 0.12; hooks.onRideTrick({ trick: 'grindTick', pos: v.pos }); }
            if (Math.abs(st.bal) > 1.0) { v.grinding = false; trickBail(v, st, 'grind-slip', hooks, onStunt, damageVehicle); }
            else if (jumpDown && !st.prevJumpConsumed) { const gt = v.grindT; st.mode = 'air'; st.airT = 0; st.flick = null; v.vy = 5.5; v.grinding = false; if (hooks.onRideTrick) hooks.onRideTrick({ trick: 'grindEnd', grindTime: gt, pos: v.pos }); }
            st.prevJumpConsumed = jumpDown;
            if (st.mode !== 'grind' || Math.abs(v.speed) < 1.5 || v.pos.y < g.top - 0.5) { if (st.mode !== 'grind') { /* exited above */ } else { const gt = v.grindT; st.mode = v.grounded ? 'ride' : 'air'; v.grinding = false; if (hooks.onRideTrick) hooks.onRideTrick({ trick: 'grindEnd', grindTime: gt, pos: v.pos }); trickBank(v, st, onStunt); } }
          }
          if (st.mode === 'air' && v.grounded) st.mode = 'ride';
          if (v.trickFx) { v.trickFxT += dt / 0.55; if (v.trickFxT >= 1) { v.trickFx = null; v.trickFxT = 0; } }
          if (st.mode !== 'grind') { v.grindT = Math.max(0, v.grindT - dt * 3); if (v.grindT <= 0) v.grinding = false; }
          if (v.crashT > 0) v.crashT = Math.max(0, v.crashT - dt);
          if (v.trick.mode === 'manual') {
            const mst = v.trick;
            if (!v.grounded || !controls.back || Math.abs(v.speed) < 3) { mst.mode = 'ride'; trickBank(v, mst, onStunt); }
            else {
              mst.manualT += dt; mst.bal += Math.sin(performance.now() / 420) * 1.1 * dt;
              mst.bal -= (((controls.right ? 1 : 0) - (controls.left ? 1 : 0))) * 2.0 * dt;
              v.visualPitch += (-0.22 - v.visualPitch) * Math.min(1, dt * 5);
              if (Math.abs(mst.bal) > 1.0) { v.grinding = false; trickBail(v, mst, 'manual-loop', hooks, onStunt, damageVehicle); }
              else if (mst.manualT > 0.5) { mst.manTick += dt; if (mst.manTick > 0.5) { mst.manTick = 0; trickAdd(mst, 'manual'); } }
            }
          }
        }
        const maxSpd = v.spec.maxSpeed * speedFactorFromHull * surf.maxSpeedMult * (boosting ? TURBO.boostSpeed : 1.0) * (drafting ? 1.14 : 1.0) * bSpdG * pSpdG;
        let acc = v.spec.accel * powerFactorFromHull * (boosting ? TURBO.boostAccel : 1.0) * (drafting ? 1.20 : 1.0) * bAccG * pAccG;
        if (MT && MT.soft && throttle > 0) acc *= (0.55 + 0.45 * Math.min(1, Math.abs(v.speed) / 12)); // ebike torque-soft launch, full pull at speed

        if (MT && !MT.powered && throttle > 0 && v.grounded) {
          // Kick-push cadence: impulse once per pushPeriod, glide between (Skate-3 push feel).
          v.pushT += dt;
          if (v.pushT >= MT.pushPeriod) { v.pushT = 0; v.speed = Math.min(maxSpd, v.speed + MT.pushImp * dt * MT.pushPeriod + 1.6); }
          else v.speed = Math.min(maxSpd, v.speed + acc * 0.25 * dt);
        } else if (throttle > 0) {
          v.speed = Math.min(maxSpd, v.speed + acc * dt);
        } else if (throttle < 0) {
          v.speed = Math.max(-v.spec.maxSpeed * speedFactorFromHull * 0.42 * pSpdG, v.speed - acc * 1.18 * dt);
        } else {
          // Natural coasting friction (micro keeps momentum: own coast base)
          v.speed *= Math.pow(MT ? MT.coast + (BOARDK ? BOARDK.W.coastAdd : 0) : 0.28, dt);
          if (Math.abs(v.speed) < 0.2) v.speed = 0;
        }
        if (MT && throttle <= 0 && v.grounded) {
          // Pump: rhythmic weight shift (steer sign flip at speed) adds speed on boards/hovers.
          const flip = (Math.sign(steer) !== Math.sign(v.pumpPrev) && Math.abs(steer) > 0.2 && Math.abs(v.speed) > 6) ? 1 : 0;
          v.pumpCd -= dt;
          if (flip && v.pumpCd <= 0 && (MT.pump || 0) > 0) { v.speed = Math.min(maxSpd, v.speed + MT.pump * 2.6); v.pumpCd = 0.38; if (hooks.onRideTrick) hooks.onRideTrick({ trick: 'pump', pos: v.pos }); }
          v.pumpPrev = steer;
          // Carve retention: smooth sustained lean scrubs less than the shared handbrake drag below.
          if ((MT.carve || 0) > 0 && Math.abs(v.steerSm || 0) > 0.15 && !drifting) v.speed *= Math.pow(0.985, -(MT.carve + (BOARDK ? BOARDK.T.carveAdd : 0)) * dt * 10 * 0.1);
        }

        if (drifting) v.speed *= Math.pow(0.52, dt);

        // Weight-shift steering: smoothed steer per micro ride; speed-sensitive turn bleeds at speed.
        if (MT) { v.steerSm += (steer - v.steerSm) * Math.min(1, dt * (MT.steerLag + (BOARDK ? BOARDK.T.steerLagAdd : 0))); } else { v.steerSm = steer; }
        const effSteer = MT ? v.steerSm : steer;
        // Steering scales with speed & reverses when backing up
        const speedFactor = MT
          ? Math.min(1, Math.abs(v.speed) / 8) * ((MT.turnLow + (BOARDK ? BOARDK.T.turnLowAdd : 0)) + (1 - (MT.turnLow + (BOARDK ? BOARDK.T.turnLowAdd : 0))) * Math.exp(-Math.abs(v.speed) / MT.turnFall))
          : Math.min(1, Math.abs(v.speed) / 8);
        const dirSign = v.speed >= -0.2 ? 1 : -1;
        const turnRate = MT
          ? v.spec.turn * bTurnG * pTrnG * (drifting ? 1.48 * (MT.slide || 1.0) : 1.0) * (v.spec.microStyle === 'hover' && Math.abs(v.speed) > 25 ? (MT.bank || 1.0) : 1.0)
          : v.spec.turn * (drifting ? 1.48 : 1.0);
        v.rotY += effSteer * turnRate * speedFactor * dirSign * dt;
        v.steerVis = effSteer * 0.45;
        v._cockpitSteer = effSteer;
        if (MT) v.carveSm += ((Math.abs(effSteer) > 0.15 && !drifting ? 1 : 0) - v.carveSm) * Math.min(1, dt * 4);

        const fx = Math.sin(v.rotY);
        const fz = Math.cos(v.rotY);
        // Drift lateral slip blend + surface grip (micro: grip falls with speed = momentum, carve keeps lateral grip)
        const gripBase = MT ? (MT.gripHi * bGripG + (MT.gripLo * bGripG - MT.gripHi * bGripG) * Math.min(1, Math.abs(v.speed) / (v.spec.maxSpeed * bSpdG * pSpdG))) : 7.8;
        const gripDrift = MT ? 2.3 * (MT.slide || 1.0) : 2.3;
        const grip = ((drifting ? gripDrift : gripBase) + (MT && !drifting ? (MT.carve || 0) * (v.carveSm || 0) * 1.6 : 0)) * surf.gripMult;
        const blend = 1 - Math.exp(-grip * dt);
        v.vel.x += (fx * v.speed - v.vel.x) * blend;
        v.vel.z += (fz * v.speed - v.vel.z) * blend;
        if (surf.dragMult > 1) {
          v.speed *= Math.pow(0.82, (surf.dragMult - 1) * dt * 5);
        }

        // Near-miss speed bonus when passing close to AI traffic at high speed
        if (Math.abs(v.speed) > 22 && v.nearMissCd <= 0 && v.bumpCd <= 0) {
          for (let ni = 0; ni < vehicles.length; ni++) {
            const other = vehicles[ni];
            if (other === v || other.spec.canFly) continue;
            const ndx = other.pos.x - v.pos.x;
            const ndz = other.pos.z - v.pos.z;
            const dSq = ndx * ndx + ndz * ndz;
            if (dSq > 6.5 && dSq < 23.0) { // ~2.5m to 4.8m
              v.nearMissCd = 1.6;
              v.boost = Math.min(1, v.boost + 0.15);
              if (v.spec.isMicro) hooks.onNearMiss && hooks.onNearMiss(150);
              else onStunt && onStunt(150);
              break;
            }
          }
        }

        v.pos.x += v.vel.x * dt;
        v.pos.z += v.vel.z * dt;

        // Ramp / Jump Physics
        let movingRampHit = null;
        if (Math.abs(v.speed) > 10 && v.speed > 0) {
          for (const truck of vehicles) {
            if (!truck.isRampTruck) continue;
            const dx = v.pos.x - truck.pos.x;
            const dz = v.pos.z - truck.pos.z;
            const sin = Math.sin(truck.rotY);
            const cos = Math.cos(truck.rotY);
            const localX = dx * cos - dz * sin;
            const localZ = dx * sin + dz * cos;
            // The sloped deck occupies the rear 7.5m behind the van.
            if (Math.abs(localX) < 1.35 && localZ < -2.2 && localZ > -8.0 && v.pos.y <= truck.pos.y + 1.6) {
              movingRampHit = { height: Math.max(0.2, 1.1 + (-localZ - 2.2) * 0.28) };
              break;
            }
          }
        }
        const rampHit = movingRampHit || city.getRampHeight(v.pos.x, v.pos.z);
        const groundY = Math.max(groundSupport(v), groundClearance + (rampHit ? rampHit.height : 0));
        if (rampHit && v.speed > 20 && v.pos.y <= groundY + 0.6) {
          v.vy = Math.max(v.vy, Math.min(18.5, v.speed * 0.35));
          v.grounded = false;
        }
        // Crest + step launch: track climb rate while grounded; rolling off a
        // ledge / stair-top / terrain crest carries it into real air, and
        // slamming a tall step face pops the nose instead of dead-stopping.
        // (Boards and bikes get the pop too; rollover below covers cars best.)
        const prevFloor = (typeof v.prevFloorY === 'number' && Number.isFinite(v.prevFloorY)) ? v.prevFloorY : groundY;
        v.prevFloorY = groundY;
        if (v.grounded && dt > 0) {
          v.climbVy = trackClimb(v.climbVy, groundY, prevFloor, dt);
          const rise = groundY - prevFloor;
          if (rise > 0.28 && Math.abs(v.speed) > 10) {
            const pop = stepStrikePop({ rise, speed: v.speed });
            if (pop > 0) {
              v.vy = Math.max(v.vy, pop);
              v.suspensionVel -= 1.4;
              v.grounded = false;
              if (worldSysHook && typeof worldSysHook.spawnSparks === 'function' && Math.abs(v.speed) > 18) {
                worldSysHook.spawnSparks(v.pos, 'cyan', 4);
              }
            }
          }
          const drop = prevFloor - groundY;
          if (drop > 0.3 && Math.abs(v.speed) > 8) {
            const launch = crestLaunchVy({ climbVy: v.climbVy || 0, drop, speed: v.speed });
            if (launch > 0) {
              v.vy = Math.max(v.vy, launch);
              v.grounded = false;
            }
          }
        } else if (!v.grounded) {
          v.climbVy = 0;
        }
        v.vy -= (MT ? 26 : 30) * dt;
        v.pos.y += v.vy * dt;
        if (v.pos.y <= groundY) {
          if (!v.grounded && isTrickRide(v)) {
            const st = v.trick;
            const impactVy = Math.abs(v.vy);
            const yawErr = Math.abs(((v.rotY - st.yawAtTakeoff + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
            const wet = city.isWaterAt ? city.isWaterAt(v.pos.x, v.pos.z).inWater : false;
            const badAir = st.mode === 'air' && (impactVy > TRICK_BAIL.impactVy || yawErr > TRICK_BAIL.yawMisalign || wet);
            const badGrind = st.mode === 'grind' && Math.abs(st.bal) > 1.0;
            if (badAir || badGrind || wet) { v.grinding = false; trickBail(v, st, wet ? 'splash' : impactVy > TRICK_BAIL.impactVy ? 'slam' : 'slip', hooks, onStunt, damageVehicle); }
            else {
              const banked = trickBank(v, st, onStunt);
              if (controls.back && Math.abs(v.speed) > 6 && impactVy < 8) { st.mode = 'manual'; st.manualT = 0; st.bal = 0; }
              else { st.mode = 'ride'; }
              void banked;
            }
          }
          if (!v.grounded) {
            const impactVy = Math.abs(v.vy);
            // Sideways touchdown trips into a roll; landing roof-down wrecks the hull.
            {
              const fxl = Math.sin(v.rotY), fzl = Math.cos(v.rotY);
              const vxl = (v.vel && Number.isFinite(v.vel.x)) ? v.vel.x : fxl * v.speed;
              const vzl = (v.vel && Number.isFinite(v.vel.z)) ? v.vel.z : fzl * v.speed;
              const tripL = rollTripFromLateral(fzl * vxl - fxl * vzl, v.speed);
              if (tripL !== 0) v.rollV = (v.rollV || 0) + tripL * (v.spec.isMicro ? 0.5 : 1);
              const roofDmg = v.spec.isMicro ? 0 : rolloverDamage({ impactVy, rollVel: v.rollV || 0, angle: v.rollA || 0 });
              if (roofDmg > 0) {
                damageVehicle(v, roofDmg, 'rollover');
                if (audioHook && audioHook.playCrash) audioHook.playCrash(Math.min(1, impactVy / 22));
                if (worldSysHook && typeof worldSysHook.spawnSparks === 'function') worldSysHook.spawnSparks(v.pos, 'fire', 8);
              }
            }
            if (impactVy > 5) {
              v.suspensionVel -= Math.min(5.5, impactVy * 0.32);
              onLand && onLand(v.stuntTimer, impactVy, v.pos);
              if (v.spec.isMicro && impactVy > 9) { v.crashT = 1.0; v.trickFx = null; v.trickFxT = 0; }
            }
            if (v.stuntTimer > 0.65) {
              onStunt && onStunt(Math.round(v.stuntTimer * 180));
              if (MT) hooks.onRideTrick && hooks.onRideTrick({ trick: 'air', airTime: v.stuntTimer, impactVy, pos: v.pos });
            } else if (MT && v.stuntTimer > 0.3) {
              hooks.onRideTrick && hooks.onRideTrick({ trick: 'hop', airTime: v.stuntTimer, impactVy, pos: v.pos });
            }
          }
          v.pos.y = groundY;
          v.vy = 0;
          v.grounded = true;
          v.stuntTimer = 0;
        } else {
          v.grounded = false;
          v.stuntTimer += dt;
        }

        // World bounds & building collision
        v.pos.x = Math.max(WORLD_BOUNDS.minX + 6, Math.min(WORLD_BOUNDS.maxX - 6, v.pos.x));
        v.pos.z = Math.max(WORLD_BOUNDS.minZ + 6, Math.min(WORLD_BOUNDS.maxZ - 6, v.pos.z));
        // Keep the world collision footprint close to the actual ride width.
        // A fixed 2.2m circle trapped bikes and parked cars beside bollards and
        // curb props, so throttle acceleration was reversed every frame.
        const worldCollisionRadius = v.spec.isMicro
          ? Math.max(0.55, v.spec.w * 0.65)
          : Math.max(1.25, Math.min(1.7, v.spec.w * 0.62));
        // Wall contact: edge-triggered rollover trip (into the slide) so a
        // sustained grind doesn't machine-gun the roll state.
        const walledNow = city.resolveCircleMotion(v.pos, fromX, fromZ, worldCollisionRadius, 2.2, worldCollision);
        if (walledNow && !v._wasWalled) {
          const fxw = Math.sin(v.rotY), fzw = Math.cos(v.rotY);
          const vxw = (v.vel && Number.isFinite(v.vel.x)) ? v.vel.x : fxw * v.speed;
          const vzw = (v.vel && Number.isFinite(v.vel.z)) ? v.vel.z : fzw * v.speed;
          const tripW = rollTripFromLateral(fzw * vxw - fxw * vzw, v.speed);
          if (tripW !== 0) v.rollV = (v.rollV || 0) + tripW * (v.spec.isMicro ? 0.5 : 1);
        }
        v._wasWalled = walledNow;
        if (walledNow) {
          const hitSpd = Math.abs(v.speed);
          if (hitSpd > 10) {
            v.suspensionVel -= Math.min(3.0, hitSpd * 0.08);
            if (onHitWall) onHitWall(hitSpd);
            if (v.spec.isMicro && hitSpd > 12) { v.crashT = 1.2; v.trickFx = null; v.trickFxT = 0; }
          }
          v.speed *= -0.25;
          v.vel.scaleInPlace(0.35);
        }
        if (v.spec.isMicro && v.grindCd > 0 && !(v.trick && v.trick.mode === 'grind')) v.grindCd = Math.max(0, v.grindCd - dt);

        // Spring-damped suspension dip & smooth body pitch/roll for juicy open-world game feel!
        const springK = 140;
        const dampC = 14;
        v.suspensionVel += (-springK * v.suspensionDip - dampC * v.suspensionVel) * dt;
        v.suspensionDip = Math.max(-0.28, Math.min(0.22, v.suspensionDip + v.suspensionVel * dt));

        const targetRoll = v.grounded
          ? -steer * speedFactor * (drifting ? 0.16 : 0.075)
          : (v.airRoll = Math.max(-0.45, Math.min(0.45, v.airRoll - steer * 1.4 * dt)));
        const boostPitch = boosting ? -0.055 : 0;
        const brakePitch = (isBraking && v.speed > 5) ? 0.055 : 0;
        const targetPitch = v.grounded
          ? ((v.airPitch = 0), (v.airRoll = 0), (-throttle * 0.035 + boostPitch + brakePitch))
          : (v.airPitch = Math.max(-0.45, Math.min(0.45, v.airPitch - throttle * 1.2 * dt - v.vy * 0.008)));

        const attBlend = 1 - Math.exp(-12 * dt);
        v.visualRoll += (targetRoll - v.visualRoll) * attBlend;
        v.visualPitch += (targetPitch - v.visualPitch) * attBlend;

        // Rollover integrator: trips banked by wall/landing code above. Body
        // can tip past 90 deg, holds turtle briefly with sparks, then
        // barrel-rolls back onto its wheels. Roof-down rides lifted so the
        // shell doesn't clip through the street.
        const rollState = stepRollover(
          { a: v.rollA || 0, v: v.rollV || 0, latched: !!v.rollLatched, turtleT: v.rollTurtleT || 0 }, dt, 0);
        v.rollA = rollState.a; v.rollV = rollState.v;
        v.rollLatched = rollState.latched; v.rollTurtleT = rollState.turtleT;
        const wasRolled = !!v.rolled;
        v.rolled = rollState.rolled;
        if (v.rolled && !wasRolled && audioHook && audioHook.playCrash) audioHook.playCrash(0.5);
        if (rollState.turtled && v.grounded && Math.random() < dt * 22 && worldSysHook && typeof worldSysHook.spawnSparks === 'function') {
          worldSysHook.spawnSparks(v.pos, 'fire', 2);
        }
        const roofDownNow = Math.abs(wrapAngle(v.rollA || 0)) > ROOF_ANGLE;

        v.root.position.set(v.pos.x, v.pos.y + v.suspensionDip + (roofDownNow ? v.spec.h * 0.45 : 0), v.pos.z);
        v.root.rotation.y = v.rotY;
        v.root.rotation.z = v.visualRoll + (v.rollA || 0);
        v.root.rotation.x = v.visualPitch;
      } else if (v.isRampTruck) {
        const route = v.rampRoute;
        const point = route?.waypoints[v.rampWaypoint];
        if (point) {
          const dx = point.x - v.pos.x;
          const dz = point.z - v.pos.z;
          const distance = Math.hypot(dx, dz);
          if (distance < Math.max(2, v.rampSpeed * dt)) {
            v.pos.x = point.x;
            v.pos.z = point.z;
            v.rampWaypoint = (v.rampWaypoint + 1) % route.waypoints.length;
          } else {
            const step = Math.min(distance, v.rampSpeed * dt);
            v.pos.x += dx / distance * step;
            v.pos.z += dz / distance * step;
          }
          v.rotY = Math.atan2(dx, dz);
          v.speed = v.rampSpeed;
        }
        v.root.position.copyFrom(v.pos);
        v.root.rotation.y = v.rotY;
      } else if (v.driver === 'ai' || v.driver === 'police') {
        // ---- AI TRAFFIC & POLICE INTERCEPTORS (GROUND & FLYING) ----
        const wantsChase = v.driver === 'police' && wantedLevel >= (v.spec.canFly ? 3 : 2);
        if (wantsChase && !v.chaser && chaserCount < maxChasers) {
          v.chaser = true;
          v.chaseDelay = 2 + Math.random() * 3; // dispatch beat, not instant
          chaserCount++;
        }
        if (!wantsChase && v.chaser) { v.chaser = false; v.chaseDelay = 0; }
        if (v.chaser) v.chaseDelay = Math.max(0, (v.chaseDelay || 0) - dt);
        const chasing = !!v.chaser && (v.chaseDelay || 0) <= 0 && wantsChase;
        let tx, tz, desiredSpeed;
        let signalBraking = false;
        if (chasing) {
          tx = playerPos.x;
          tz = playerPos.z;
          desiredSpeed = v.spec.canFly ? Math.min(54, 28 + wantedLevel * 5) : Math.min(44, 24 + wantedLevel * 5);
          if (!v.spec.canFly && !playerVehicle && Math.abs(playerPos.y - v.pos.y) < 2.2) {
            // Pull up short of an on-foot player: the ram below or the
            // dismount resolves it instead of circling through them.
            const pdist = Math.hypot(playerPos.x - v.pos.x, playerPos.z - v.pos.z);
            if (pdist < 12) desiredSpeed = 0;
          }
        } else {
          if (!v.targetNode) pickNearestNode(v);
          const node = v.targetNode;
          const curb = v.spec.isMicro ? MICRO_CURB_EXTRA : 0;
          const lane = v.spec.canFly ? null : getTrafficLane(nodes[v.prevNode], node, curb);
          tx = node.x + (lane?.offsetX ?? 0);
          tz = node.z + (lane?.offsetZ ?? 0);
          desiredSpeed = v.spec.canFly ? 25 : (v.spec.isMicro ? 12 : 16);
          if (v.panicTimer > 0) v.panicTimer = Math.max(0, v.panicTimer - stepDt);
          const panicking = v.panicTimer > 0;
          if (panicking) desiredSpeed *= 1.5;
          if (lane && !panicking && city.hasTrafficSignal(node.x, node.z)) {
            const limit = getSignalSpeedLimit(v, lane, node, t);
            signalBraking = limit < desiredSpeed;
            desiredSpeed = Math.min(desiredSpeed, limit);
          }
          const dx = tx - v.pos.x;
          const dz = tz - v.pos.z;
          const reached = lane
            ? dx * lane.forwardX + dz * lane.forwardZ < 3.8 && Math.hypot(dx, dz) < 8
            : Math.hypot(dx, dz) < 14;
          if (reached) {
            const choices = node.neighbors.filter(id => id !== v.prevNode);
            const nextId = choices.length ? choices[Math.floor(Math.random() * choices.length)] : node.neighbors[0];
            v.prevNode = node.id;
            v.targetNode = nodes[nextId];
            const nextLane = lane ? getTrafficLane(node, v.targetNode, curb) : null;
            tx = v.targetNode.x + (nextLane?.offsetX ?? 0);
            tz = v.targetNode.z + (nextLane?.offsetZ ?? 0);
          }
          if (lane && !reached) {
            // Target a point a short distance ahead so cars return to their lane
            // after a shove instead of drifting back over the entire road segment.
            const along = dx * lane.forwardX + dz * lane.forwardZ;
            const remaining = Math.max(0, along - 12);
            tx -= lane.forwardX * remaining;
            tz -= lane.forwardZ * remaining;
          }
          // Slice 2: overtake a stalled leader (<4 m/s for 5s+) via the adjacent
          // lane (mirrored getTrafficLane offset), when that lane reads clear.
          if (lane && v.overtakeT <= 0) {
            if (v.leadSpeed < OVERTAKE_LEADER_SPEED && v.speed < OVERTAKE_LEADER_SPEED) v.overtakeWait += stepDt;
            else v.overtakeWait = 0;
            if (v.overtakeWait > OVERTAKE_WAIT_TIME) {
              const ax = v.pos.x - lane.offsetX * 2;
              const az = v.pos.z - lane.offsetZ * 2;
              let clear = true;
              for (const other of vehicles) {
                if (other === v || Math.abs(other.pos.y - v.pos.y) >= 3) continue;
                const ox = other.pos.x - v.pos.x;
                const oz = other.pos.z - v.pos.z;
                const ahead = ox * lane.forwardX + oz * lane.forwardZ;
                if (ahead < -2 || ahead > 10) continue;
                const sideAdj = Math.abs((other.pos.x - ax) * lane.forwardZ - (other.pos.z - az) * lane.forwardX);
                if (sideAdj < 2.2) { clear = false; break; }
              }
              if (clear) {
                v.overtakeT = OVERTAKE_DURATION;
                v.overtakeWait = 0;
              } else {
                v.overtakeWait = OVERTAKE_WAIT_TIME;
              }
            }
          }
          if (lane && v.overtakeT > 0) {
            v.overtakeT -= stepDt;
            tx -= lane.offsetX * 2;
            tz -= lane.offsetZ * 2;
          }
        }

        const desiredAngle = Math.atan2(tx - v.pos.x, tz - v.pos.z);
        let diff = desiredAngle - v.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (!chasing) {
          desiredSpeed *= 1 - 0.64 * Math.min(1, Math.abs(diff) / (Math.PI * 0.65));
          v.leadSpeed = Infinity;
          desiredSpeed = trafficSpeedLimit(v, playerPos, playerVehicle, desiredSpeed, civilians);
        }
        if (!chasing && !v.spec.canFly) {
          // Slice 2: panic-flee burst (x1.5 cruise floor; signals already ignored).
          if (v.panicTimer > 0) desiredSpeed = Math.max(desiredSpeed, 24);
          // Queue honks are local to the player and share the ambience cooldown.
          const queued = desiredSpeed < 1.5 && v.speed < 1.5;
          if (queued) {
            v.honkTimer -= stepDt;
            if (v.honkTimer <= 0) {
              v.honkTimer = HONK_INTERVAL;
              const ah = audioHook || hooks.audio;
              if (BABYLON.Vector3.DistanceSquared(v.pos, playerPos) < 24 ** 2) ah?.playHonk?.();
            }
          } else {
            v.honkTimer = HONK_INTERVAL;
          }
        }
        isBraking = desiredSpeed < v.speed - 2.5 || (signalBraking && desiredSpeed < 0.5);
        const turnDelta = Math.max(-2.4 * stepDt, Math.min(2.4 * stepDt, diff * 3.5 * stepDt));
        v.rotY += turnDelta;
        v.steerVis = Math.max(-0.5, Math.min(0.5, diff * 0.6));

        const speedResponse = signalBraking && desiredSpeed < v.speed ? 8 : 3;
        v.speed += (desiredSpeed - v.speed) * Math.min(1, stepDt * speedResponse);
        v.pos.x += Math.sin(v.rotY) * v.speed * stepDt;
        v.pos.z += Math.cos(v.rotY) * v.speed * stepDt;

        if (v.spec.canFly) {
          const targetY = chasing
            ? Math.max(10, playerPos.y + 4.5)
            : v.cruiseY + Math.sin(t * 1.15 + v.hoverPhase) * 1.4;
          v.pos.y += (targetY - v.pos.y) * Math.min(1, stepDt * 2.2);
          if (city.resolveCircleMotion(v.pos, fromX, fromZ, 2.3, 2.0, worldCollision)) {
            v.pos.y += 8 * stepDt;
            v.rotY += 0.7 * stepDt;
          }
          const bank = Math.max(-0.28, Math.min(0.28, -diff * 0.35));
          v.root.position.copyFrom(v.pos);
          v.root.rotation.set(0.03, v.rotY, bank);
        } else {
          settleGroundVehicle(v, stepDt);
          if (city.resolveCircleMotion(v.pos, fromX, fromZ, 2.2, 2.2, worldCollision)) {
            v.rotY += 0.8 * stepDt;
            v.speed *= 0.5;
          }
          v.root.position.copyFrom(v.pos);
          v.root.rotation.set(0, v.rotY, 0);
        }

        // Metro-Sec PIT + dismount: a chasing ground interceptor connects with
        // an on-foot player at speed, then stops and sends the driver out on
        // foot instead of ghosting through them forever.
        v.ramCd = Math.max(0, (v.ramCd || 0) - stepDt);
        v.dismountCd = Math.max(0, (v.dismountCd || 0) - stepDt);
        if (v.driver === 'police' && chasing && !v.spec.canFly && !playerVehicle &&
            Math.abs(playerPos.y - v.pos.y) < 2.2) {
          const pdx = playerPos.x - v.pos.x;
          const pdz = playerPos.z - v.pos.z;
          const pdist = Math.hypot(pdx, pdz);
          if (pdist < 2.6 && v.ramCd <= 0 && Math.abs(v.speed) > 4) {
            v.ramCd = 1.2;
            hooks.onPoliceRam?.(v, Math.abs(v.speed));
            v.speed *= 0.3;
          } else if (pdist < 11 && Math.abs(v.speed) < 4 && v.dismountCd <= 0) {
            v.dismountCd = 25;
            v.driver = null;
            v.speed = 0;
            hooks.onPoliceDismount?.(v);
          }
        }
      } else {
        // Parked / empty vehicle coasts to a halt (flying cars gently auto-land & hover!)
        v.speed *= Math.pow(0.15, stepDt);
        if (Math.abs(v.speed) > 0.15) {
          v.pos.x += Math.sin(v.rotY) * v.speed * stepDt;
          v.pos.z += Math.cos(v.rotY) * v.speed * stepDt;
          city.resolveCircleMotion(v.pos, fromX, fromZ, 2.2, 2.2, worldCollision);
        }
        if (v.spec.canFly) {
          const surfaceY = city.getSurfaceHeight(v.pos.x, v.pos.z, v.pos.y - hoverClearance, 1.8, 0.02);
          const restY = surfaceY + hoverClearance;
          if (v.pos.y > restY + 0.05) {
            v.pos.y = Math.max(restY, v.pos.y - 7.5 * stepDt);
          } else {
            v.pos.y = restY;
          }
          v.grounded = v.pos.y <= restY + 0.1;
          v.airborne = !v.grounded;
          const bob = Math.sin(t * 2.8 + v.hoverPhase) * 0.11;
          v.root.position.set(v.pos.x, v.pos.y + bob, v.pos.z);
          v.root.rotation.x *= Math.pow(0.1, stepDt);
          v.root.rotation.z *= Math.pow(0.1, stepDt);
        } else if (Math.abs(v.speed) > 0.15 || !v.grounded) {
          settleGroundVehicle(v, stepDt);
          v.root.position.copyFrom(v.pos);
        }
      }

      if (!renderNear) continue;

      // ---- VTOL Hover-Pod Repulsor Pulse (Flying Cars) ----
      if (v.hoverPods && v.hoverPods.length) {
        const thrustBoost = (v === playerVehicle && (controls.ascend || isBoosting)) ? 1.38 : 1.0;
        const pulse = (0.9 + Math.sin(t * 14 + v.hoverPhase) * 0.12) * thrustBoost;
        for (const pod of v.hoverPods) {
          pod.scaling.set(pulse, thrustBoost, pulse);
        }
      }

      // ---- Turbo Boost Thruster Flames ----
      if (v.boostFlames) {
        const engTier = perfTierOf(v.mods, 'engine');
        for (let fi = 0; fi < v.boostFlames.length; fi++) {
          const fl = v.boostFlames[fi];
          fl.outer.isVisible = isBoosting;
          fl.core.isVisible = isBoosting;
          if (isBoosting) {
            const flicker = 1.05 + Math.sin(t * (44 + engTier * 6) + fi * 1.9) * (0.28 + engTier * 0.05);
            const widthPulse = 0.92 + Math.cos(t * 36 + fi) * 0.14;
            fl.outer.scaling.set(widthPulse, flicker * (1.35 + engTier * 0.08), widthPulse);
          } else {
            fl.outer.scaling.set(1, 1, 1);
          }
        }
      }

      // ---- Neon underglow pulse (garage neon-kit only) ----
      if (v.underglow && v.underglow.isVisible && v.mods?.visual?.neon === 'neon-kit' && v.neonColor) {
        const pulse = 0.82 + 0.18 * Math.sin(t * 5.5 + (v.hoverPhase || 0));
        v.underglow.scaling.set(1, pulse, 1);
      }

      // ---- Brake Light Flare ----
      if (v.tailLights) {
        const targetMat = isBraking ? brakeMat : tailMat;
        for (const tl of v.tailLights) {
          if (tl.material !== targetMat) tl.material = targetMat;
          if (isBraking) {
            tl.scaling.set(1.36, 1.48, 1.85);
          } else {
            tl.scaling.set(1, 1, 1);
          }
        }
      }

      // ---- Slice 2: wheel spin + front steering yaw (instanced mag-pods) ----
      if (v.wheels && v.wheels.length && (distanceSq <= 9025 || ((vehFrame + (v.id | 0)) & 1) === 0)) {
        const spin = (v.speed / 0.36) * (distanceSq <= 9025 ? dt : dt * 2);
        for (const w of v.wheels) {
          w.mesh.rotate(BABYLON.Axis.Y, spin, BABYLON.Space.LOCAL);
          if (w.front) w.pivot.rotation.y = v.steerVis || 0;
        }
      }

      // ---- Cockpit interiors: steering wheel + live dash cluster ----
      if (v.cockpit && (v === playerVehicle || distanceSq <= 3600)) {
        setCockpitWheel(v.cockpit, v._cockpitSteer || 0);
        let wpAngle = 0;
        let wpDist = null;
        const wp = controls ? controls.autopilotWp : null;
        if (wp && Number.isFinite(wp.x) && Number.isFinite(wp.z) && v.pos) {
          wpDist = Math.hypot(wp.x - v.pos.x, wp.z - v.pos.z);
          wpAngle = Math.atan2(Math.sin(Math.atan2(wp.x - v.pos.x, wp.z - v.pos.z) - v.rotY), Math.cos(Math.atan2(wp.x - v.pos.x, wp.z - v.pos.z) - v.rotY));
        }
        updateCockpitDash(v.cockpit, {
          speed: v.speed || 0,
          boost: v.boost == null ? 1 : v.boost,
          wpAngle,
          wpDist,
          autopilot: !!(v.autopilotRoute || v.autopilot),
          t,
        });
      }

      // ---- Slice 2: VTOL rotor-disc spin-up tied to grounded ----
      if (v.rotorDiscs && v.rotorDiscs.length) {
        const spinUp = v.grounded ? 0.25 : 1.0;
        for (const disc of v.rotorDiscs) {
          disc.rotation.y += dt * (6 + 26 * spinUp);
          const rs = 0.9 + 0.1 * spinUp;
          disc.scaling.set(rs, 1, rs);
        }
      }

      // Enclosed-car door swing (cinematic hijack / enter / exit targets).
      if (v.doors && !v.spec.isMicro) updateDoorSwing(v, dt);

      // ---- Micro rides: deck-tilt lean + pedal crank + mast-glow + hover shimmer ----
      // Additive only: deckTilt/crank/mastGlow are micro-local; the root bob is a
      // small += applied after the branch root sets above, so it never fights them.
      if (v.micro) {
        if (v.crashT > 0 && !isTrickRide(v)) v.crashT = Math.max(0, v.crashT - dt);
        const m = v.micro;
        const spd = Math.abs(v.speed || 0);
        const spdN = Math.min(1, spd / Math.max(1, v.spec.maxSpeed));
        const steer = v.steerVis || 0;
        const accel = dt > 0 ? ((v.speed || 0) - (m.prevSpeed || 0)) / dt : 0;
        m.prevSpeed = v.speed || 0;
        const riding = (v === playerVehicle) && v.driver === 'player';
        // Softer step-on settle (was dt*2.2) so micro mounts aren't teleporty.
        if (riding && m.mountT < 1) m.mountT = Math.min(1, m.mountT + dt * 1.55);
        if (!riding) m.mountT = Math.max(0, m.mountT - dt * 2.8);
        const k = Math.min(1, dt * 7);
        if (m.deckTilt) {
          const styleGain = v.spec.microStyle === 'board' ? 1.35 : v.spec.microStyle === 'hover' ? 1.5 : v.spec.microStyle === 'cycle' ? 0.8 : 1.0;
          const carveGain = (v.spec.id === 'esk8' || v.spec.id === 'eskate') ? 1.35 : 1.0;
          const tiltRoll = -steer * (0.22 + spdN * 0.30) * styleGain * carveGain;
          const air = v.grounded === false;
          let tiltPitch = -Math.max(-0.12, Math.min(0.12, accel * 0.004)) - spdN * (v.spec.kickPush ? 0.02 : 0.05);
          if (air) tiltPitch += -0.08;
          if (spd < 0.5) tiltPitch *= 0.25;
          m.deckTilt.rotation.z += (tiltRoll - m.deckTilt.rotation.z) * k;
          m.deckTilt.rotation.x += (tiltPitch - m.deckTilt.rotation.x) * k;
        }
        if (m.crank && spd > 0.3) {
          const backpedal = (v.speed || 0) < 0 ? -1 : 1;
          m.crank.rotation.x += (spd / 0.34) * dt * backpedal;
        } else if (m.crank && spd <= 0.3) {
          m.crank.rotation.x *= Math.pow(0.05, dt);
        }
        if (m.mastGlow) {
          const g = 1 + spdN * 0.6 + (isBoosting ? Math.sin(t * 44) * 0.25 + 0.35 : 0);
          m.mastGlow.scaling.set(g, 1, g);
        }
        if (v.spec.microStyle === 'hover') {
          const sh = v.grounded === false ? 0.06 : 0.035;
          v.root.position.y += Math.sin(t * 3.4 + m.phase) * (sh + spdN * 0.02) + Math.sin(t * 9.1 + m.phase * 2) * 0.012;
          if (v.hoverPods) for (let pi = 0; pi < v.hoverPods.length; pi++) {
            const pod = v.hoverPods[pi];
            const ps = 1 + Math.sin(t * 14 + m.phase + pi * 1.7) * 0.10 * (0.5 + spdN);
            pod.scaling.set(ps, 1, ps);
          }
        } else if (v.spec.microStyle === 'board') {
          v.root.position.y += Math.sin(t * 3.4 + m.phase) * (0.02 + spdN * 0.035) * (v.grounded === false ? 1.6 : 1.0);
        }
        let pushing = false;
        if (m.kickPush) {
          pushing = riding && controls && controls.forward && spd < 20 && v.grounded !== false;
          m.kickPush.t += dt * (pushing ? 2.4 : 0.6);
          if (pushing && Math.sin(m.kickPush.t * Math.PI * 2 * 0.5) > 0.92) {
            if (hooks.audio && typeof hooks.audio.playKickPush === 'function') hooks.audio.playKickPush(spdN);
          }
        }
        // Manual lean: eased 0..1 for the pose blend (human-powered push-coast; powered boards/hovers lean back on brake-drag).
        if (v.spec.isMicro && !isTrickRide(v)) {
          let manualTarget = 0;
          if (riding && v.grounded !== false && spd > 10 && v.grindT <= 0) {
            const mTune = microTune(v);
            if (mTune && !mTune.powered) manualTarget = (controls && controls.forward) ? 1 : 0;
            else if (v.spec.microStyle === 'board' || v.spec.microStyle === 'hover') manualTarget = (controls && controls.back) ? 1 : 0;
          }
          v.manualT += (manualTarget - v.manualT) * Math.min(1, dt * 5);
        } else if (v.trick && v.trick.mode === 'manual') {
          v.manualT += (1 - v.manualT) * Math.min(1, dt * 5);
        } else {
          v.manualT += (0 - v.manualT) * Math.min(1, dt * 5);
        }
        v.riderState = { spdN, steer, braking: !!isBraking, boosting: !!isBoosting, mountT: m.mountT || 0, sprint: spd > (v.spec.maxSpeed * 0.72),
          airborne: v.grounded === false, airTime: v.stuntTimer || 0,
          trick: v.trickFx || null, trickT: v.trickFxT || 0,
          grind: (v.grindT || 0) > 0.12, grindT: v.grindT || 0, grindSide: v.grindSide || 1,
          manual: v.manualT || 0, crashT: v.crashT || 0, pushing };
      }

      // ---- Slice 2: damage lerp (body emissive toward damage glow) + pooled smoke ----
      {
        const hull = v.maxHp > 0 ? Math.max(0, Math.min(1, v.hp / v.maxHp)) : 1;
        const wear = 1 - hull;
        const de = damageMat.emissiveColor;
        const be = v.bodyEmisBase || [0.04, 0.05, 0.07];
        v.bodyMat.emissiveColor.set(
          be[0] + (de.r - be[0]) * wear,
          be[1] + (de.g - be[1]) * wear,
          be[2] + (de.b - be[2]) * wear
        );
        if (v.driver === 'player') v.engineOn = true;
        if (hull < 0.60 && worldSysHook && typeof worldSysHook.spawnSmokePuff === 'function') {
          v.smokeFxTimer -= dt;
          if (v.smokeFxTimer <= 0) {
            v.smokeFxTimer = hull < 0.22 ? 0.10 : hull < 0.40 ? 0.22 : 0.42;
            worldSysHook.spawnSmokePuff(v.pos);
            if (hull < 0.22 && typeof worldSysHook.spawnSparks === 'function') {
              worldSysHook.spawnSparks(v.pos, 'fire', 3);
            }
          }
        }
      }

      // ---- Slice 2: alarmOn siren-lite audio loop (existence-guarded) ----
      if (v.alarmOn) {
        v.alarmFxTimer -= dt;
        if (v.alarmFxTimer <= 0) {
          v.alarmFxTimer = 6;
          const ah2 = audioHook || hooks.audio;
          if (BABYLON.Vector3.DistanceSquared(v.pos, playerPos) < 20 ** 2) ah2?.playAlarm?.();
        }
      }

      // ---- Visual Damage Indicator (Pulsing Dark-Orange Hood Glow < 50% HP) ----
      if (v.damageGlow) {
        const damaged = v.hp < v.maxHp * 0.5;
        v.damageGlow.isVisible = damaged;
        if (damaged) {
          const s = 0.96 + dmgPulse * 0.1;
          v.damageGlow.scaling.set(s, 1 + dmgPulse * 0.35, s);
        }
      }
    }

    // Resolve vehicle contacts along the shallowest overlapping axis (zero-alloc).
    while (_headings.length < vehicles.length) _headings.push({ x: 0, z: 0, radius: 0 });
    for (let i = 0; i < vehicles.length; i++) {
      const { rotY, spec } = vehicles[i];
      _headings[i].x = Math.sin(rotY);
      _headings[i].z = Math.cos(rotY);
      _headings[i].radius = Math.hypot(spec.l, spec.w) * 0.5;
    }
    for (let i = 0; i < vehicles.length; i++) {
      const a = vehicles[i];
      const fa = _headings[i];
      for (let j = i + 1; j < vehicles.length; j++) {
        const b = vehicles[j];
        const fb = _headings[j];
        const contact = getVehicleContact(a, b, fa, fb);
        if (!contact) continue;
        const { x: nx, z: nz, overlap } = contact;
        const massA = a.spec.l * a.spec.w * a.spec.h;
        const massB = b.spec.l * b.spec.w * b.spec.h;
        const shareA = massB / (massA + massB);
        const shareB = 1 - shareA;
        const contactX = (a.pos.x + b.pos.x) * 0.5;
        const contactZ = (a.pos.z + b.pos.z) * 0.5;
        a.pos.x -= nx * overlap * shareA;
        a.pos.z -= nz * overlap * shareA;
        b.pos.x += nx * overlap * shareB;
        b.pos.z += nz * overlap * shareB;
        a.root.position.x = a.pos.x;
        a.root.position.z = a.pos.z;
        b.root.position.x = b.pos.x;
        b.root.position.z = b.pos.z;

        if (a !== playerVehicle && b !== playerVehicle) {
          // AI-vs-AI crash physics: interceptors piling into each other (or
          // traffic) bounce, spin, and take hull damage like everything else.
          if (Math.abs(a.pos.y - b.pos.y) < 3) {
            const avx = fa.x * a.speed, avz = fa.z * a.speed;
            const bvx = fb.x * b.speed, bvz = fb.z * b.speed;
            const closing = (avx - bvx) * nx + (avz - bvz) * nz;
            if (closing > 0.5 && (a.bumpCd <= 0 || b.bumpCd <= 0)) {
              const rest = 0.25;
              const an = avx * nx + avz * nz;
              const bn = bvx * nx + bvz * nz;
              const an2 = (an * (massA - rest * massB) + bn * massB * (1 + rest)) / (massA + massB);
              const bn2 = (bn * (massB - rest * massA) + an * massA * (1 + rest)) / (massA + massB);
              a.speed += (fa.x * nx + fa.z * nz) * (an2 - an);
              b.speed += (fb.x * nx + fb.z * nz) * (bn2 - bn);
              // Spin-out kick from the tangential component (deterministic side).
              const tang = (avx - bvx) * nz - (avz - bvz) * nx;
              const kick = Math.min(1.1, closing * 0.04) * (tang >= 0 ? 1 : -1);
              a.rotY -= kick * shareA;
              b.rotY += kick * shareB;
              a.bumpCd = b.bumpCd = 0.3;
              if (closing > 12) {
                const dmg = Math.round((closing - 10) * 0.9);
                emitVehicleDamaged(a, dmg, 'ai-crash');
                emitVehicleDamaged(b, dmg, 'ai-crash');
              }
              const mdx = contactX - playerPos.x, mdz = contactZ - playerPos.z;
              if (mdx * mdx + mdz * mdz < 3600) {
                const ah3 = audioHook || hooks.audio;
                ah3?.playCrash?.(Math.min(1, closing / 24));
                if (worldSysHook && typeof worldSysHook.spawnSparks === 'function' && closing > 8) {
                  worldSysHook.spawnSparks({ x: contactX, y: Math.max(a.pos.y, b.pos.y) + 0.7, z: contactZ }, 'fire', 5);
                }
              }
            }
          }
          continue;
        }
        const avx = a === playerVehicle ? a.vel.x : fa.x * a.speed;
        const avz = a === playerVehicle ? a.vel.z : fa.z * a.speed;
        const bvx = b === playerVehicle ? b.vel.x : fb.x * b.speed;
        const bvz = b === playerVehicle ? b.vel.z : fb.z * b.speed;
        const closingSpeed = (avx - bvx) * nx + (avz - bvz) * nz;
        if (closingSpeed <= 0) continue;

        const impulse = closingSpeed * 1.15;
        const pv = a === playerVehicle ? a : b;
        const other = a === playerVehicle ? b : a;
        const playerImpulse = a === playerVehicle ? -impulse * shareA : impulse * shareB;
        const playerHeading = a === playerVehicle ? fa : fb;
        const otherHeading = a === playerVehicle ? fb : fa;
        pv.vel.x += nx * playerImpulse;
        pv.vel.z += nz * playerImpulse;
        pv.speed = pv.vel.x * playerHeading.x + pv.vel.z * playerHeading.z;
        const otherImpulse = a === playerVehicle ? impulse * shareB : -impulse * shareA;
        other.speed += (nx * otherHeading.x + nz * otherHeading.z) * otherImpulse;

        if (closingSpeed > 7 && pv.bumpCd <= 0) {
          pv.bumpCd = 0.22;
          pv.suspensionVel -= Math.min(2.6, closingSpeed * 0.07);
          onHitVehicle?.(closingSpeed, new BABYLON.Vector3(contactX, Math.max(a.pos.y, b.pos.y) + 0.7, contactZ), other);
        }
        // Slice 2: ramming a cop car reports cause 'ram-cop' through the damage callback.
        if (closingSpeed > 7 && other.spec && other.spec.isPolice) {
          emitVehicleDamaged(other, 0, 'ram-cop');
        }
      }
    }
  }

  const headlightBeam = BABYLON.MeshBuilder.CreateGround('player-headlight-beam', {
    width: 2, height: 1, subdivisions: 8
  }, scene);
  const beamVertices = headlightBeam.getVerticesData('position');
  const beamColors = [];
  for (let i = 0; i < beamVertices.length; i += 3) {
    const across = beamVertices[i];
    const along = beamVertices[i + 2] + 0.5;
    beamVertices[i] = across * (0.29 + along * 0.71);
    beamVertices[i + 2] = along;
    const edge = (1 - Math.abs(across)) ** 1.4;
    const fade = Math.min(1, along * 9) * (1 - along) ** 1.25;
    beamColors.push(1, 1, 1, edge * fade);
  }
  headlightBeam.setVerticesData('position', beamVertices);
  headlightBeam.setVerticesData('color', beamColors);
  headlightBeam.hasVertexAlpha = true;
  headlightBeam.isPickable = false;
  const beamMaterial = mkMat('player-headlight-beam-material', [0, 0, 0], [0.52, 0.47, 0.34]);
  beamMaterial.disableLighting = true;
  beamMaterial.disableDepthWrite = true;
  beamMaterial.alphaMode = BABYLON.Engine.ALPHA_ADD;
  beamMaterial.alpha = 0;
  headlightBeam.material = beamMaterial;
  headlightBeam.setEnabled(false);
  const beamOrigin = new BABYLON.Vector3();
  const beamTarget = new BABYLON.Vector3();

  function updateHeadlights(vehicle, dayPhase, stormCover, opts = {}) {
    const daylight = Math.max(0, Math.min(1, (Math.sin(dayPhase * Math.PI * 2) + 0.25) / 1.1));
    const intensity = Math.min(1, (1 - daylight) ** 1.5 + stormCover * 0.38);
    let playerBeamDist = null;
    if (!vehicle || vehicle.spec.canFly || !vehicle.grounded || intensity < 0.025 || vehicle.headlightsOn === false) {
      if (headlightBeam.isEnabled()) headlightBeam.setEnabled(false);
    } else {
      const dx = Math.sin(vehicle.rotY);
      const dz = Math.cos(vehicle.rotY);
      const length = 22 + Math.min(Math.abs(vehicle.speed) * 0.16, 7);
      const startX = vehicle.pos.x + dx * vehicle.spec.l * 0.53;
      const startZ = vehicle.pos.z + dz * vehicle.spec.l * 0.53;
      beamOrigin.set(startX, vehicle.pos.y + 0.52, startZ);
      beamTarget.set(startX + dx * length, beamOrigin.y, startZ + dz * length);
      const clear = city.raycastOcclusion(beamOrigin, beamTarget, 0.25, false);
      const distance = Math.hypot(clear.x - startX, clear.z - startZ);
      playerBeamDist = distance;
      if (distance < 0.5) {
        if (headlightBeam.isEnabled()) headlightBeam.setEnabled(false);
      } else {
        const surface = city.getSurfaceHeight(startX, startZ, vehicle.pos.y + 0.25, 0.3);
        const endSurface = city.getSurfaceHeight(clear.x, clear.z, vehicle.pos.y + 0.25, 0.3);
        headlightBeam.position.set(startX, Math.max(0.20, surface + 0.035, vehicle.pos.y + 0.015), startZ);
        headlightBeam.rotation.set(-Math.atan2(endSurface - surface, distance), vehicle.rotY, 0);
        headlightBeam.scaling.set(Math.min(5.1, 1.9 + distance * 0.13), 1, distance);
        beamMaterial.alpha = intensity * 0.5;
        if (!headlightBeam.isEnabled()) headlightBeam.setEnabled(true);
      }
    }
    volumetricHeadlights.update(
      vehicles,
      vehicle,
      opts?.viewPos || vehicle?.pos || null,
      dayPhase,
      stormCover,
      opts?.districtHaze || 0,
      opts?.quality || {},
      playerBeamDist
    );
  }

  function updateDoorSwing(v, dt) {
    const d = v.doors;
    if (!d) return;
    const k = Math.min(1, (dt > 0 ? dt : 0.016) * 5.5);
    d.openL += ((d.targetL || 0) - (d.openL || 0)) * k;
    d.openR += ((d.targetR || 0) - (d.openR || 0)) * k;
    const maxAng = 1.15;
    if (d.L?.hinge) d.L.hinge.rotation.y = -(d.openL || 0) * maxAng;
    if (d.R?.hinge) d.R.hinge.rotation.y = (d.openR || 0) * maxAng;
  }

  /** 0..1 open amount for driver (L) or passenger (R) door. */
  function setDoorOpen(v, side, amount) {
    if (!v?.doors || v.spec?.isMicro) return;
    const a = Math.max(0, Math.min(1, amount));
    if (side < 0) v.doors.targetL = a;
    else v.doors.targetR = a;
  }

  function surfaceFootY(x, z, hintY = 0.2) {
    try {
      if (typeof city.getSurfaceHeight === 'function') {
        return city.getSurfaceHeight(x, z, hintY, 0.55) + 0.12;
      }
    } catch { /* fall through */ }
    return (Number.isFinite(hintY) ? hintY : 0.2) + 0.12;
  }

  /** Foot plant beside the driver/passenger door — drapes to terrainHeight. */
  function getDoorWorld(v, side = -1) {
    if (!v) return null;
    const cos = Math.cos(v.rotY || 0);
    const sin = Math.sin(v.rotY || 0);
    const lat = (side < 0 ? -1 : 1) * Math.max(2.05, (v.spec?.w || 2.3) * 0.5 + 0.7);
    const along = (v.spec?.id === 'van' ? -0.1 : -0.15);
    const x = v.pos.x + cos * lat + sin * along;
    const z = v.pos.z - sin * lat + cos * along;
    const hint = Number.isFinite(v.pos?.y) ? v.pos.y : 0.2;
    return { x, y: surfaceFootY(x, z, hint), z };
  }

  /** Driver hip/seat point. Prefers seatMount; Y follows vehicle (already terrain-draped). */
  function getSeatWorld(v) {
    if (!v) return null;
    if (v.seatMount?.getAbsolutePosition) {
      try {
        const p = v.seatMount.getAbsolutePosition();
        return { x: p.x, y: p.y, z: p.z };
      } catch { /* fall through */ }
    }
    const cos = Math.cos(v.rotY || 0);
    const sin = Math.sin(v.rotY || 0);
    const lat = -(v.spec?.w || 2.3) * 0.18;
    const along = v.spec?.id === 'van' ? -0.05 : -0.12;
    const x = v.pos.x + cos * lat + sin * along;
    const z = v.pos.z - sin * lat + cos * along;
    const y = (Number.isFinite(v.pos?.y) ? v.pos.y : surfaceFootY(x, z, 0.2)) + (v.spec?.h || 1.2) * 0.55;
    return { x, y, z };
  }

  function findNearestVehicle(pos, maxDist = 7.5) {
    let best = null, bestD = maxDist;
    let bestEnterable = null, bestEnterableD = maxDist;
    for (const v of vehicles) {
      if (Math.abs(v.pos.y - pos.y) > 4.5) continue;
      const d = Math.hypot(v.pos.x - pos.x, v.pos.z - pos.z);
      if (d < bestD) { bestD = d; best = v; }
      const occupied = v.driver === 'ai' || v.driver === 'police' || (v.occupied && v.driver);
      const enterable = !occupied || (d <= 3 && Math.abs(v.speed || 0) < 6);
      if (enterable && d < bestEnterableD) { bestEnterableD = d; bestEnterable = v; }
    }
    // Prefer a parked/owned car or a valid slow hijack target. Otherwise keep
    // the closest occupied car so tryEnterVehicle can show its helpful refusal.
    return bestEnterable || best;
  }

  return {
    vehicles,
    spawnVehicle,
    spawnCustomVehicle,
    resprayVehicle,
    setVehiclePaint,
    getVehiclePaint,
    resolvePaint,
    applyPaintFinish,
    applyVehicleCustom,
    applyBoardFinish,
    getBoardFinish,
    applyBoardKitToVehicle,
    boardTruckOf,
    boardWheelOf,
    applyCustomizationVisuals,
    applyGarageBlob,
    buyPerfModOnVehicle,
    buyVisualOnVehicle,
    setVehicleNeon,
    defaultVehicleCustom,
    normalizeVehicleCustom,
    tunedStats,
    effectiveVehicleStats,
    syncVehiclePerfStats,
    serializeGarageBlob,
    sanitizeGarageBlob,
    vehiclePersistKey,
    perfTierOf,
    starterVehicleIds,
    damageVehicle,
    setOnVehicleDamaged,
    panicTraffic,
    toggleSiren,
    toggleHeadlights,
    toggleAutopilot,
    setAutopilotDestination,
    cancelAutopilot,
    ensureCockpit,
    setCockpitView: (v, on) => setCockpitShellVisible(v, on),
    bailOut,
    update,
    updateHeadlights,
    getVolumetricHeadlightStats: () => volumetricHeadlights.getStats(),
    findNearestVehicle,
    setDoorOpen,
    getDoorWorld,
    getSeatWorld,
    updateDoorSwing,
  };
}
