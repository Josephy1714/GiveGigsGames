import {
  MeshBuilder,
  TransformNode,
  StandardMaterial,
  PBRMaterial,
  Vector3,
  Color3,
  Quaternion,
  PhysicsAggregate,
  PhysicsShapeType,
  PhysicsMotionType,
} from '../../vendor/babylon.js';
import { MODE_IDS } from '../contracts.js';
import { EVENT_TYPES } from '../core/events.js';
import { clamp, lerp } from '../core/math.js';

const DEFAULT_ARENA_RADIUS = 62;

function resolveVehicleState(veh) {
  if (!veh) return null;
  if (typeof veh.getState === 'function') return veh.getState();
  return veh.state || veh;
}

function resolveVehicleId(veh, state) {
  return state?.id ?? veh?.id ?? null;
}

export const DEFAULT_TRAIN_CYCLE = Object.freeze({
  periodSec: 24,
  warningSec: 3.5,
  crossingSec: 6.5,
  startOffsetSec: 6.0,
  crossingWidth: 46,
});

/**
 * Pure deterministic train crossing cycle evaluator (Node-testable).
 * @param {number} elapsedSec
 * @param {Partial<typeof DEFAULT_TRAIN_CYCLE>} [config]
 */
export function computeTrainCrossingState(elapsedSec, config = {}) {
  const period = Math.max(8, config.periodSec ?? DEFAULT_TRAIN_CYCLE.periodSec);
  const warningSec = clamp(config.warningSec ?? DEFAULT_TRAIN_CYCLE.warningSec, 1, period * 0.4);
  const crossingSec = clamp(config.crossingSec ?? DEFAULT_TRAIN_CYCLE.crossingSec, 1.5, period * 0.5);
  const offset = config.startOffsetSec ?? DEFAULT_TRAIN_CYCLE.startOffsetSec;
  const crossingWidth = config.crossingWidth ?? DEFAULT_TRAIN_CYCLE.crossingWidth;

  const idleSec = Math.max(0, period - warningSec - crossingSec);
  const raw = elapsedSec + offset;
  const phaseTime = ((raw % period) + period) % period;

  let phase = 'idle';
  let gateClosedRatio = 0;
  let lampsActive = false;
  let lampBlinkOn = false;
  let trainProgress = 0;
  let lateralOffset = -crossingWidth * 0.5;
  let trainVisible = false;

  if (phaseTime >= idleSec && phaseTime < idleSec + warningSec) {
    phase = 'warning';
    const wNorm = (phaseTime - idleSec) / warningSec;
    gateClosedRatio = clamp(wNorm * 1.25, 0, 1);
    lampsActive = true;
    lampBlinkOn = Math.floor(phaseTime * 6) % 2 === 0;
    trainVisible = true;
    trainProgress = 0;
    lateralOffset = -crossingWidth * 0.5;
  } else if (phaseTime >= idleSec + warningSec) {
    phase = 'crossing';
    const cNorm = (phaseTime - idleSec - warningSec) / crossingSec;
    gateClosedRatio = 1;
    lampsActive = true;
    lampBlinkOn = Math.floor(phaseTime * 8) % 2 === 0;
    trainVisible = true;
    trainProgress = clamp(cNorm, 0, 1);
    lateralOffset = lerp(-crossingWidth * 0.5, crossingWidth * 0.5, trainProgress);
  }

  return {
    phase,
    phaseTime,
    period,
    gateClosedRatio,
    lampsActive,
    lampBlinkOn,
    trainProgress,
    lateralOffset,
    trainVisible,
  };
}

function extractTrackSamples(track) {
  if (!track) return [];
  if (Array.isArray(track)) return track;
  if (Array.isArray(track.samples)) return track.samples;
  if (typeof track.getSamples === 'function') return track.getSamples();
  return [];
}

function getSampleAtNormalizedT(samples, tNorm) {
  if (!samples || samples.length === 0) return null;
  const wrapped = ((tNorm % 1) + 1) % 1;
  const idx = Math.floor(wrapped * samples.length) % samples.length;
  const s = samples[idx];
  return {
    pos: s.pos || { x: s.x || 0, y: s.y || 0, z: s.z || 0 },
    tangent: s.tangent || { x: Math.sin(s.yaw || 0), y: 0, z: Math.cos(s.yaw || 0) },
    normal: s.normal || { x: 0, y: 1, z: 0 },
    binormal: s.binormal || { x: Math.cos(s.yaw || 0), y: 0, z: -Math.sin(s.yaw || 0) },
    width: s.width || 16,
  };
}

function yawFromTangent(tangent) {
  return Math.atan2(tangent.x || 0, tangent.z || 1);
}

/**
 * Manages track & arena interactables:
 * - Dynamic Havok destructible snowmen & gift stacks
 * - Boost pads (chevrons) & stunt ramps
 * - Respawning Item Boxes & Coins/Presents
 * - Periodic North Pole Express Toy Train level-crossing in Sector 3
 */
export class InteractablesManager {
  constructor(scene, options = {}) {
    this.scene = scene || null;
    this.options = options;
    this.events = options.events || null;
    this.shadowGen = options.shadowGen || null;
    this.usePhysics = options.usePhysics !== false;
    this.itemBoxRespawnSec = options.itemBoxRespawnSec ?? 4.5;
    this.coinRespawnSec = options.coinRespawnSec ?? 12.0;
    this.propRespawnSec = options.propRespawnSec ?? 18.0;
    this.trainConfig = { ...DEFAULT_TRAIN_CYCLE, ...(options.trainConfig || {}) };

    this.root = this.scene ? new TransformNode('interactablesRoot', this.scene) : null;
    this.elapsed = 0;

    this.itemBoxes = [];
    this.coins = [];
    this.presents = [];
    this.boostPads = [];
    this.stuntRamps = [];
    this.snowmen = [];
    this.giftStacks = [];
    this.train = null;

    this._meshes = [];
    this._materials = [];
    this._aggregates = [];
    this._cooldowns = new Map();

    if (this.scene) {
      this._initSharedMaterials();
    }

    if (options.track) {
      this.buildFromTrack(options.track, options);
    } else if (options.arena || options.modeId === MODE_IDS.ORNAMENT_WAR || options.modeId === MODE_IDS.PRESENT_RUSH || options.modeId === MODE_IDS.STAR_CROWN || options.modeId === MODE_IDS.BLIZZARD_DERBY) {
      this.buildFromArena(options.arena || {}, options);
    }
  }

  _trackMesh(mesh, castShadow = false) {
    mesh.isPickable = false;
    this._meshes.push(mesh);
    if (castShadow && this.shadowGen && this.shadowGen.addShadowCaster) {
      this.shadowGen.addShadowCaster(mesh, false);
    }
    return mesh;
  }

  _trackMat(mat) {
    this._materials.push(mat);
    return mat;
  }

  _hasHavok() {
    return Boolean(
      this.usePhysics &&
      this.scene &&
      typeof this.scene.isPhysicsEnabled === 'function' &&
      this.scene.isPhysicsEnabled()
    );
  }

  _initSharedMaterials() {
    const s = this.scene;

    this._mats = {
      snow: this._trackMat(new PBRMaterial('intSnowMat', s)),
      carrot: this._trackMat(new StandardMaterial('intCarrotMat', s)),
      coal: this._trackMat(new StandardMaterial('intCoalMat', s)),
      red: this._trackMat(new PBRMaterial('intRedMat', s)),
      green: this._trackMat(new PBRMaterial('intGreenMat', s)),
      blue: this._trackMat(new PBRMaterial('intBlueMat', s)),
      gold: this._trackMat(new PBRMaterial('intGoldMat', s)),
      boost: this._trackMat(new StandardMaterial('intBoostMat', s)),
      ramp: this._trackMat(new PBRMaterial('intRampMat', s)),
      itemOuter: this._trackMat(new StandardMaterial('intItemOuterMat', s)),
      itemCore: this._trackMat(new StandardMaterial('intItemCoreMat', s)),
      holoRibbon: this._trackMat(new StandardMaterial('intHoloRibbonMat', s)),
      holoQuestion: this._trackMat(new StandardMaterial('intHoloQuestionMat', s)),
      coin: this._trackMat(new PBRMaterial('intCoinMat', s)),
      coinHalo: this._trackMat(new StandardMaterial('intCoinHaloMat', s)),
      presentHalo: this._trackMat(new StandardMaterial('intPresentHaloMat', s)),
      trainBody: this._trackMat(new PBRMaterial('intTrainBodyMat', s)),
      trainBrass: this._trackMat(new PBRMaterial('intTrainBrassMat', s)),
      trainDark: this._trackMat(new PBRMaterial('intTrainDarkMat', s)),
      trainBeam: this._trackMat(new StandardMaterial('intTrainBeamMat', s)),
      trainSteam: this._trackMat(new StandardMaterial('intTrainSteamMat', s)),
      lampRedOn: this._trackMat(new StandardMaterial('intLampRedOn', s)),
      lampRedOff: this._trackMat(new StandardMaterial('intLampRedOff', s)),
    };

    this._boostWaveMats = [0, 1, 2].map((idx) => {
      const m = this._trackMat(new StandardMaterial(`intBoostWaveMat_${idx}`, s));
      m.diffuseColor = new Color3(0.2, 0.95, 1.0);
      m.emissiveColor = new Color3(0.35, 1.25, 1.45);
      m.disableLighting = true;
      return m;
    });

    this._mats.snow.albedoColor = new Color3(0.94, 0.97, 1.0);
    this._mats.snow.metallic = 0.02;
    this._mats.snow.roughness = 0.72;

    this._mats.carrot.diffuseColor = new Color3(1.0, 0.45, 0.08);
    this._mats.coal.diffuseColor = new Color3(0.08, 0.08, 0.1);

    this._mats.red.albedoColor = new Color3(0.86, 0.12, 0.18);
    this._mats.red.metallic = 0.35;
    this._mats.red.roughness = 0.35;

    this._mats.green.albedoColor = new Color3(0.12, 0.65, 0.28);
    this._mats.green.metallic = 0.35;
    this._mats.green.roughness = 0.35;

    this._mats.blue.albedoColor = new Color3(0.16, 0.48, 0.92);
    this._mats.blue.metallic = 0.4;
    this._mats.blue.roughness = 0.3;

    this._mats.gold.albedoColor = new Color3(0.98, 0.78, 0.2);
    this._mats.gold.metallic = 0.92;
    this._mats.gold.roughness = 0.18;

    this._mats.boost.diffuseColor = new Color3(0.2, 0.95, 1.0);
    this._mats.boost.emissiveColor = new Color3(0.35, 1.25, 1.45);
    this._mats.boost.disableLighting = true;

    this._mats.ramp.albedoColor = new Color3(0.16, 0.2, 0.28);
    this._mats.ramp.emissiveColor = new Color3(0.03, 0.06, 0.1);
    this._mats.ramp.metallic = 0.45;
    this._mats.ramp.roughness = 0.28;

    this._mats.itemOuter.diffuseColor = new Color3(0.45, 0.88, 1.0);
    this._mats.itemOuter.emissiveColor = new Color3(0.25, 0.7, 1.0);
    this._mats.itemOuter.alpha = 0.32;
    this._mats.itemOuter.disableLighting = true;

    this._mats.itemCore.diffuseColor = new Color3(1.0, 0.82, 0.24);
    this._mats.itemCore.emissiveColor = new Color3(0.95, 0.68, 0.15);

    this._mats.holoRibbon.diffuseColor = new Color3(0.5, 0.95, 1.0);
    this._mats.holoRibbon.emissiveColor = new Color3(0.45, 1.15, 1.4);
    this._mats.holoRibbon.alpha = 0.62;
    this._mats.holoRibbon.disableLighting = true;

    this._mats.holoQuestion.diffuseColor = new Color3(1.0, 0.94, 0.5);
    this._mats.holoQuestion.emissiveColor = new Color3(1.45, 1.22, 0.35);
    this._mats.holoQuestion.disableLighting = true;

    this._mats.coin.albedoColor = new Color3(1.0, 0.82, 0.22);
    this._mats.coin.emissiveColor = new Color3(0.35, 0.26, 0.04);
    this._mats.coin.metallic = 0.95;
    this._mats.coin.roughness = 0.16;

    this._mats.coinHalo.diffuseColor = new Color3(1.0, 0.88, 0.35);
    this._mats.coinHalo.emissiveColor = new Color3(0.95, 0.78, 0.24);
    this._mats.coinHalo.alpha = 0.18;
    this._mats.coinHalo.disableLighting = true;

    this._mats.presentHalo.diffuseColor = new Color3(1.0, 0.85, 0.3);
    this._mats.presentHalo.emissiveColor = new Color3(1.0, 0.78, 0.22);
    this._mats.presentHalo.alpha = 0.22;
    this._mats.presentHalo.disableLighting = true;

    this._mats.trainBody.albedoColor = new Color3(0.78, 0.1, 0.16);
    this._mats.trainBody.metallic = 0.55;
    this._mats.trainBody.roughness = 0.28;

    this._mats.trainBrass.albedoColor = new Color3(0.94, 0.72, 0.22);
    this._mats.trainBrass.metallic = 0.92;
    this._mats.trainBrass.roughness = 0.2;

    this._mats.trainDark.albedoColor = new Color3(0.1, 0.11, 0.14);
    this._mats.trainDark.metallic = 0.6;
    this._mats.trainDark.roughness = 0.45;

    this._mats.trainBeam.diffuseColor = new Color3(1.0, 0.95, 0.72);
    this._mats.trainBeam.emissiveColor = new Color3(1.25, 1.1, 0.65);
    this._mats.trainBeam.alpha = 0.16;
    this._mats.trainBeam.disableLighting = true;

    this._mats.trainSteam.diffuseColor = new Color3(0.9, 0.96, 1.0);
    this._mats.trainSteam.emissiveColor = new Color3(0.55, 0.72, 0.85);
    this._mats.trainSteam.alpha = 0.52;
    this._mats.trainSteam.disableLighting = true;

    this._mats.lampRedOn.diffuseColor = new Color3(1.0, 0.12, 0.12);
    this._mats.lampRedOn.emissiveColor = new Color3(1.8, 0.18, 0.15);
    this._mats.lampRedOn.disableLighting = true;

    this._mats.lampRedOff.diffuseColor = new Color3(0.28, 0.04, 0.04);
    this._mats.lampRedOff.emissiveColor = new Color3(0.05, 0.01, 0.01);
  }

  buildFromTrack(track, options = {}) {
    const samples = extractTrackSamples(track);
    if (samples.length === 0) return;

    // 1. Item Box rows (skip when itemsEnabled === false; respect track.itemBoxes & banking)
    if (options.itemsEnabled !== false) {
      if (Array.isArray(track?.itemBoxes) && track.itemBoxes.length > 0) {
        for (const row of track.itemBoxes) {
          const s = typeof track.sampleAtT === 'function'
            ? track.sampleAtT(row.t)
            : getSampleAtNormalizedT(samples, row.t);
          if (!s) continue;
          const count = Math.max(1, row.count || 4);
          const spread = row.spread ?? 12;
          const n = s.normal || { x: 0, y: 1, z: 0 };
          for (let c = 0; c < count; c++) {
            const lat = count > 1 ? lerp(-spread * 0.5, spread * 0.5, c / (count - 1)) : 0;
            const x = s.pos.x + s.binormal.x * lat + n.x * 1.15;
            const y = s.pos.y + (s.binormal?.y || 0) * lat + n.y * 1.15;
            const z = s.pos.z + s.binormal.z * lat + n.z * 1.15;
            this.spawnItemBox(x, y, z);
          }
        }
      } else {
        const boxRows = [0.14, 0.38, 0.62, 0.86];
        for (const t of boxRows) {
          const s = getSampleAtNormalizedT(samples, t);
          if (!s) continue;
          const n = s.normal || { x: 0, y: 1, z: 0 };
          for (const lat of [-4.2, -1.4, 1.4, 4.2]) {
            const x = s.pos.x + s.binormal.x * lat + n.x * 1.15;
            const y = s.pos.y + (s.binormal?.y || 0) * lat + n.y * 1.15;
            const z = s.pos.z + s.binormal.z * lat + n.z * 1.15;
            this.spawnItemBox(x, y, z);
          }
        }
      }
    }

    // 2. Boost Pads (animated chevrons aligned directly to 3D track surface & track.boostPads when present)
    if (Array.isArray(track?.boostPads) && track.boostPads.length > 0) {
      for (const b of track.boostPads) {
        const s = typeof track.sampleAtT === 'function'
          ? track.sampleAtT(b.t)
          : getSampleAtNormalizedT(samples, b.t);
        if (!s) continue;
        const lat = b.lateralOffset || 0;
        const n = s.normal || { x: 0, y: 1, z: 0 };
        this.spawnBoostPad(
          s.pos.x + s.binormal.x * lat + n.x * 0.06,
          s.pos.y + (s.binormal?.y || 0) * lat + n.y * 0.06,
          s.pos.z + s.binormal.z * lat + n.z * 0.06,
          yawFromTangent(s.tangent),
          { width: b.width, length: b.length, power: b.power, sample: s }
        );
      }
    } else {
      const boostSpots = [
        { t: 0.08, lat: 2.5 },
        { t: 0.26, lat: -2.8 },
        { t: 0.48, lat: 0 },
        { t: 0.66, lat: 3.0 },
        { t: 0.91, lat: -2.0 },
      ];
      for (const b of boostSpots) {
        const s = getSampleAtNormalizedT(samples, b.t);
        if (!s) continue;
        const n = s.normal || { x: 0, y: 1, z: 0 };
        this.spawnBoostPad(
          s.pos.x + s.binormal.x * b.lat + n.x * 0.06,
          s.pos.y + (s.binormal?.y || 0) * b.lat + n.y * 0.06,
          s.pos.z + s.binormal.z * b.lat + n.z * 0.06,
          yawFromTangent(s.tangent),
          { sample: s }
        );
      }
    }

    // 3. Stunt Ramps (surface-aligned so downhill viaduct ramps still incline +16 deg upward cleanly)
    // Keep stunt ramps off shortcut mouths and shortcut spans on every circuit.
    const rampSpots = [
      { t: 0.10, lat: 0 },
      { t: 0.44, lat: -2.4 },
      { t: 0.96, lat: 2.2 },
    ];
    for (const r of rampSpots) {
      const s = getSampleAtNormalizedT(samples, r.t);
      if (!s) continue;
      this.spawnStuntRamp(
        s.pos.x + s.binormal.x * r.lat,
        s.pos.y + (s.binormal?.y || 0) * r.lat,
        s.pos.z + s.binormal.z * r.lat,
        yawFromTangent(s.tangent),
        { sample: s }
      );
    }

    // 4. Racing-line Coin Arcs
    const coinArcs = [0.05, 0.31, 0.52, 0.77];
    for (const baseT of coinArcs) {
      for (let k = 0; k < 5; k++) {
        const s = getSampleAtNormalizedT(samples, baseT + k * 0.008);
        if (!s) continue;
        const lat = Math.sin(k * 0.5) * 2.8;
        const n = s.normal || { x: 0, y: 1, z: 0 };
        this.spawnCoin(
          s.pos.x + s.binormal.x * lat + n.x * 0.85,
          s.pos.y + (s.binormal?.y || 0) * lat + n.y * 0.85,
          s.pos.z + s.binormal.z * lat + n.z * 0.85,
          'coin'
        );
      }
    }

    // 5. Destructible Snowmen & Gift Stacks kept safely inside drivable bounds & off viaduct rails (BUG-10 & BUG-17)
    const propSpots = [0.11, 0.20, 0.28, 0.34, 0.60, 0.79, 0.93];
    for (let i = 0; i < propSpots.length; i++) {
      let t = propSpots[i];
      let s = getSampleAtNormalizedT(samples, t);
      if (s && (s.pos.y > 14.5 || s.zone === 'glacier-viaduct')) {
        t = (t + 0.16) % 1;
        s = getSampleAtNormalizedT(samples, t);
      }
      if (!s) continue;
      const side = i % 2 === 0 ? 1 : -1;
      const hw = (s.width || 16) * 0.5;
      if (i % 2 === 0) {
        // Place snowmen on flat shoulders inside the barrier clearance without curb clipping
        const lat = Math.abs(s.binormal?.y || 0) < 0.07
          ? side * Math.max(4.5, hw - 1.35)
          : side * Math.max(3.5, hw * 0.42);
        const px = s.pos.x + s.binormal.x * lat;
        const py = s.pos.y + (s.binormal?.y || 0) * lat;
        const pz = s.pos.z + s.binormal.z * lat;
        this.spawnSnowman(px, py, pz);
      } else {
        const lat = side * Math.min(hw - 3.0, (s.width || 16) * 0.32);
        const px = s.pos.x + s.binormal.x * lat;
        const py = s.pos.y + (s.binormal?.y || 0) * lat;
        const pz = s.pos.z + s.binormal.z * lat;
        this.spawnGiftStack(px, py, pz);
      }
    }

    // 6. North Pole Express Toy Train level-crossing outside cavern/connector junctions
    const defaultCrossingT = track?.id === 'north-pole-gp' ? 0.78 : 0.72;
    const crossingT = options.trainCrossingT ?? track?.trainCrossingT ?? defaultCrossingT;
    const crossSample = typeof track?.sampleAtT === 'function'
      ? track.sampleAtT(crossingT)
      : getSampleAtNormalizedT(samples, crossingT);
    if (crossSample) {
      this.spawnTrainCrossing(crossSample);
    }
  }

  buildFromArena(arena = {}, options = {}) {
    const radius = arena.radius || DEFAULT_ARENA_RADIUS;
    const floorY = arena.floorY || 0;

    // 1. Item Boxes (use detailed arena node definitions when provided)
    if (options.itemsEnabled !== false) {
      if (Array.isArray(arena.itemBoxes) && arena.itemBoxes.length > 0) {
        for (let i = 0; i < arena.itemBoxes.length; i++) {
          const b = arena.itemBoxes[i];
          this.spawnItemBox(b.x, b.y, b.z);
        }
      } else {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const r = i % 2 === 0 ? radius * 0.52 : radius * 0.28;
          this.spawnItemBox(Math.cos(a) * r, floorY + 1.15, Math.sin(a) * r);
        }
      }
    }

    // 2. Boost Pads
    this.addArenaBoostPads(arena);

    // 3. Stunt Ramp trigger zones (arenaLaunchRamps already provides the smooth Havok ramp geometry)
    if (Array.isArray(arena.ramps) && arena.ramps.length > 0) {
      for (let i = 0; i < arena.ramps.length; i++) {
        const r = arena.ramps[i];
        const rx = lerp(r.start.x, r.end.x, 0.78);
        const rz = lerp(r.start.z, r.end.z, 0.78);
        const u = 0.78;
        const ease = 0.2;
        const rise = u > 1 - ease ? 1 - ease - (1 - u) ** 2 / (2 * ease) : u - ease * 0.5;
        const ry = r.start.y + (r.end.y - r.start.y) * rise / (1 - ease);
        this.spawnStuntRamp(rx, ry, rz, r.yaw || 0, { triggerOnly: true });
      }
    } else {
      this.spawnStuntRamp(-12, floorY, 0, Math.PI / 2);
      this.spawnStuntRamp(12, floorY, 0, -Math.PI / 2);
    }

    // 4. Arena Presents / Coins
    const isPresentMode = options.modeId === MODE_IDS.PRESENT_RUSH;
    if (Array.isArray(arena.giftNodes) && arena.giftNodes.length > 0) {
      for (let i = 0; i < arena.giftNodes.length; i++) {
        const gn = arena.giftNodes[i];
        const isGolden = isPresentMode && i % 6 === 0;
        const kind = isPresentMode || i % 3 === 0 ? 'present' : 'coin';
        const value = isPresentMode ? (isGolden ? 5 : 1) : 1;
        this.spawnCoin(gn.x, gn.y, gn.z, kind, value);
      }
    } else {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const r = radius * (0.4 + (i % 3) * 0.16);
        this.spawnCoin(
          Math.cos(a) * r,
          floorY + 0.9,
          Math.sin(a) * r,
          isPresentMode || i % 3 === 0 ? 'present' : 'coin',
          1
        );
      }
    }

    // 5. Arena destructible snowmen & gift stacks
    const propR = radius * 0.68;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 12;
      const py = arena.getGroundHeightAt ? arena.getGroundHeightAt(Math.cos(a) * propR, Math.sin(a) * propR) : floorY;
      if (i % 2 === 0) {
        this.spawnSnowman(Math.cos(a) * propR, py, Math.sin(a) * propR);
      } else {
        this.spawnGiftStack(Math.cos(a) * propR, py, Math.sin(a) * propR);
      }
    }
  }

  spawnItemBox(x, y, z) {
    const idx = this.itemBoxes.length;
    const entry = {
      x, y, z,
      active: true,
      respawnTimer: 0,
      node: null,
      outerMesh: null,
      coreMesh: null,
      holoRing: null,
      qMarkNode: null,
      qMeshes: [],
      phase: (x + z) * 0.17,
    };

    if (this.scene) {
      const node = new TransformNode(`itemBox_${idx}`, this.scene);
      node.parent = this.root;
      node.position.set(x, y, z);

      const outer = this._trackMesh(MeshBuilder.CreateBox(`itemOuter_${idx}`, {
        size: 1.45,
      }, this.scene));
      outer.parent = node;
      outer.material = this._mats.itemOuter;

      const core = this._trackMesh(MeshBuilder.CreateBox(`itemCore_${idx}`, {
        size: 0.68,
      }, this.scene));
      core.parent = node;
      core.material = this._mats.itemCore;

      // Glowing holographic ribbon ring around the box
      const holoRing = this._trackMesh(MeshBuilder.CreateTorus(`itemHoloRing_${idx}`, {
        diameter: 1.75,
        thickness: 0.055,
        tessellation: 18,
      }, this.scene));
      holoRing.parent = node;
      holoRing.rotation.x = Math.PI / 5;
      holoRing.rotation.z = Math.PI / 6;
      holoRing.material = this._mats.holoRibbon;

      // Floating holographic '?' symbol above/within the box
      const qMarkNode = new TransformNode(`itemQNode_${idx}`, this.scene);
      qMarkNode.parent = node;
      qMarkNode.position.set(0, 1.15, 0);

      const qParts = [
        { w: 0.34, h: 0.09, d: 0.09, x: 0, y: 0.24 },
        { w: 0.09, h: 0.18, d: 0.09, x: 0.13, y: 0.13 },
        { w: 0.18, h: 0.09, d: 0.09, x: 0.05, y: 0.02 },
        { w: 0.09, h: 0.14, d: 0.09, x: 0, y: -0.07 },
        { w: 0.1, h: 0.1, d: 0.1, x: 0, y: -0.24 },
      ];
      for (let q = 0; q < qParts.length; q++) {
        const qp = qParts[q];
        const seg = this._trackMesh(MeshBuilder.CreateBox(`itemQSeg_${idx}_${q}`, {
          width: qp.w,
          height: qp.h,
          depth: qp.d,
        }, this.scene));
        seg.parent = qMarkNode;
        seg.position.set(qp.x, qp.y, 0);
        seg.material = this._mats.holoQuestion;
        entry.qMeshes.push(seg);
      }

      entry.node = node;
      entry.outerMesh = outer;
      entry.coreMesh = core;
      entry.holoRing = holoRing;
      entry.qMarkNode = qMarkNode;
    }

    this.itemBoxes.push(entry);
    return entry;
  }

  _setItemBoxVisible(box, visible) {
    if (box.outerMesh) box.outerMesh.isVisible = visible;
    if (box.coreMesh) box.coreMesh.isVisible = visible;
    if (box.holoRing) box.holoRing.isVisible = visible;
    for (let i = 0; i < box.qMeshes.length; i++) {
      box.qMeshes[i].isVisible = visible;
    }
  }

  spawnCoin(x, y, z, kind = 'coin', value = 1) {
    const idx = this.coins.length;
    const entry = {
      x, y, z,
      homeX: x,
      homeY: y,
      homeZ: z,
      position: { x, y, z },
      kind,
      value: value || 1,
      golden: value >= 5,
      active: true,
      get collected() {
        return !this.active;
      },
      magnetOwnerId: null,
      _magnetVel: null,
      respawnTimer: 0,
      node: null,
      mesh: null,
      haloMesh: null,
      phase: (x * 0.23 + z * 0.11),
    };

    if (this.scene) {
      const node = new TransformNode(`pickup_${idx}`, this.scene);
      node.parent = this.root;
      node.position.set(x, y, z);

      // Subtle vertical halo pillar around collectible
      const halo = this._trackMesh(MeshBuilder.CreateCylinder(`pickupHalo_${idx}`, {
        diameterTop: kind === 'present' ? 0.32 : 0.22,
        diameterBottom: kind === 'present' ? 1.15 : 0.85,
        height: 1.55,
        tessellation: 12,
      }, this.scene));
      halo.parent = node;
      halo.position.set(0, 0.2, 0);
      halo.material = kind === 'present' ? this._mats.presentHalo : this._mats.coinHalo;
      entry.haloMesh = halo;

      if (kind === 'present') {
        const box = this._trackMesh(MeshBuilder.CreateBox(`presentBox_${idx}`, {
          size: 0.92,
        }, this.scene), true);
        box.parent = node;
        box.material = idx % 2 === 0 ? this._mats.red : this._mats.green;

        const ribbon = this._trackMesh(MeshBuilder.CreateBox(`presentRibbon_${idx}`, {
          width: 0.96,
          height: 0.96,
          depth: 0.22,
        }, this.scene));
        ribbon.parent = box;
        ribbon.material = this._mats.gold;

        const ribbonCross = this._trackMesh(MeshBuilder.CreateBox(`presentRibbonCross_${idx}`, {
          width: 0.22,
          height: 0.96,
          depth: 0.96,
        }, this.scene));
        ribbonCross.parent = box;
        ribbonCross.material = this._mats.gold;

        const bow = this._trackMesh(MeshBuilder.CreateTorus(`presentBow_${idx}`, {
          diameter: 0.38,
          thickness: 0.08,
          tessellation: 10,
        }, this.scene));
        bow.parent = box;
        bow.position.set(0, 0.5, 0);
        bow.rotation.x = Math.PI / 3;
        bow.material = this._mats.gold;

        entry.mesh = box;
      } else {
        const coin = this._trackMesh(MeshBuilder.CreateCylinder(`coinMesh_${idx}`, {
          diameter: 0.95,
          height: 0.16,
          tessellation: 16,
        }, this.scene));
        coin.parent = node;
        coin.rotation.x = Math.PI / 2;
        coin.material = this._mats.coin;
        entry.mesh = coin;
      }
      entry.node = node;
    }

    this.coins.push(entry);
    if (kind === 'present') this.presents.push(entry);
    return entry;
  }

  _orientNodeToSample(node, sample, yaw = 0) {
    if (!node) return;
    if (sample?.binormal && sample?.normal && sample?.tangent && typeof Quaternion.RotationQuaternionFromAxis === 'function') {
      const xAxis = new Vector3(sample.binormal.x, sample.binormal.y, sample.binormal.z).normalize();
      const yAxis = new Vector3(sample.normal.x, sample.normal.y, sample.normal.z).normalize();
      const zAxis = new Vector3(sample.tangent.x, sample.tangent.y, sample.tangent.z).normalize();
      node.rotationQuaternion = Quaternion.RotationQuaternionFromAxis(xAxis, yAxis, zAxis);
    } else {
      node.rotation.y = yaw;
    }
  }

  spawnBoostPad(x, y, z, yaw = 0, opts = {}) {
    const padW = opts.width || 3.8;
    const padL = opts.length || 5.8;
    const tangent = opts.sample?.tangent;
    const tLenXZ = tangent ? Math.hypot(tangent.x, tangent.z) || 1 : 1;
    const entry = {
      x, y, z, yaw,
      width: padW,
      length: padL,
      power: opts.power || 1.32,
      dirX: tangent ? tangent.x / tLenXZ : Math.sin(yaw),
      dirZ: tangent ? tangent.z / tLenXZ : Math.cos(yaw),
      node: null,
      chevrons: [],
    };

    if (this.scene) {
      const node = new TransformNode(`boostPad_${this.boostPads.length}`, this.scene);
      node.parent = this.root;
      node.position.set(x, y, z);
      this._orientNodeToSample(node, opts.sample, yaw);

      const base = this._trackMesh(MeshBuilder.CreateBox(`boostBase_${this.boostPads.length}`, {
        width: padW,
        height: 0.08,
        depth: padL,
      }, this.scene));
      base.parent = node;
      base.material = this._mats.trainDark;

      for (const side of [-1, 1]) {
        const trim = this._trackMesh(MeshBuilder.CreateBox(`boostRail_${this.boostPads.length}_${side}`, {
          width: 0.16,
          height: 0.1,
          depth: padL,
        }, this.scene));
        trim.parent = node;
        trim.position.set(side * (padW * 0.5 - 0.08), 0.02, 0);
        trim.material = this._mats.boost;
      }

      const chevHalf = Math.min(padW * 0.38, 1.55);
      for (let i = 0; i < 3; i++) {
        const cz = (-0.28 + i * 0.28) * padL;
        for (const side of [-1, 1]) {
          const bar = this._trackMesh(MeshBuilder.CreateBox(`chevron_${this.boostPads.length}_${i}_${side}`, {
            width: chevHalf,
            height: 0.11,
            depth: 0.46,
          }, this.scene));
          bar.parent = node;
          bar.position.set(side * chevHalf * 0.42, 0.065, cz);
          bar.rotation.y = -side * 0.55;
          bar.material = this._boostWaveMats ? this._boostWaveMats[i] : this._mats.boost;
          entry.chevrons.push(bar);
        }
      }
      entry.node = node;
    }

    this.boostPads.push(entry);
    return entry;
  }

  addArenaBoostPads(arena = {}) {
    const radius = arena.radius || DEFAULT_ARENA_RADIUS;
    const floorY = arena.floorY || 0;
    if (Array.isArray(arena.boostPads) && arena.boostPads.length > 0) {
      for (let i = 0; i < arena.boostPads.length; i++) {
        const bp = arena.boostPads[i];
        this.spawnBoostPad(bp.x, bp.y + 0.02, bp.z, bp.yaw || 0, {
          width: bp.width,
          length: bp.length,
        });
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const r = radius * 0.65;
        this.spawnBoostPad(Math.cos(a) * r, floorY + 0.08, Math.sin(a) * r, a + Math.PI / 2);
      }
    }
  }

  spawnStuntRamp(x, y, z, yaw = 0, opts = {}) {
    const tangent = opts.sample?.tangent;
    const tLenXZ = tangent ? Math.hypot(tangent.x, tangent.z) || 1 : 1;
    const entry = {
      x, y, z, yaw,
      dirX: tangent ? tangent.x / tLenXZ : Math.sin(yaw),
      dirZ: tangent ? tangent.z / tLenXZ : Math.cos(yaw),
      node: null,
      chevrons: [],
    };

    if (this.scene && !opts.triggerOnly) {
      const node = new TransformNode(`stuntRamp_${this.stuntRamps.length}`, this.scene);
      node.parent = this.root;
      node.position.set(x, y, z);
      this._orientNodeToSample(node, opts.sample, yaw);

      const rampDeck = this._trackMesh(MeshBuilder.CreateBox(`rampDeck_${this.stuntRamps.length}`, {
        width: 4.4,
        height: 0.28,
        depth: 5.8,
      }, this.scene), true);
      rampDeck.parent = node;
      rampDeck.position.set(0, 0.78, 0);
      rampDeck.rotation.x = -0.28;
      rampDeck.material = this._mats.ramp;

      // Animated pulsing neon chevron strips up the stunt ramp deck
      for (let i = 0; i < 3; i++) {
        const cz = -1.6 + i * 1.6;
        for (const side of [-1, 1]) {
          const chev = this._trackMesh(MeshBuilder.CreateBox(`rampChevron_${this.stuntRamps.length}_${i}_${side}`, {
            width: 1.5,
            height: 0.08,
            depth: 0.4,
          }, this.scene));
          chev.parent = rampDeck;
          chev.position.set(side * 0.6, 0.16, cz);
          chev.rotation.y = side * 0.55;
          chev.material = this._boostWaveMats ? this._boostWaveMats[i] : this._mats.boost;
          entry.chevrons.push(chev);
        }
      }

      for (const side of [-1, 1]) {
        const rail = this._trackMesh(MeshBuilder.CreateBox(`rampRail_${this.stuntRamps.length}_${side}`, {
          width: 0.18,
          height: 0.34,
          depth: 5.8,
        }, this.scene));
        rail.parent = rampDeck;
        rail.position.set(side * 2.15, 0.2, 0);
        rail.material = this._mats.gold;
      }

      // Solid launch lip skirt beneath elevated front edge
      const skirt = this._trackMesh(MeshBuilder.CreateBox(`rampSkirt_${this.stuntRamps.length}`, {
        width: 4.3,
        height: 1.45,
        depth: 0.45,
      }, this.scene));
      skirt.parent = node;
      skirt.position.set(0, 0.72, 2.55);
      skirt.material = this._mats.gold;

      if (this._hasHavok()) {
        const agg = new PhysicsAggregate(rampDeck, PhysicsShapeType.BOX, {
          mass: 0,
          friction: 0.2,
          restitution: 0.05,
        }, this.scene);
        this._aggregates.push(agg);
      }

      entry.node = node;
    }

    this.stuntRamps.push(entry);
    return entry;
  }

  spawnSnowman(x, y, z) {
    const entry = {
      homeX: x,
      homeY: y,
      homeZ: z,
      active: true,
      respawnTimer: 0,
      node: null,
      aggregate: null,
    };

    if (this.scene) {
      const collider = this._trackMesh(MeshBuilder.CreateCylinder(`snowman_${this.snowmen.length}`, {
        diameter: 1.25,
        height: 2.35,
        tessellation: 10,
      }, this.scene));
      collider.parent = this.root;
      collider.position.set(x, y + 1.2, z);
      collider.isVisible = false;

      const radii = [1.2, 0.88, 0.62];
      const ys = [-0.65, 0.15, 0.78];
      for (let i = 0; i < 3; i++) {
        const ball = this._trackMesh(MeshBuilder.CreateSphere(`snowBall_${this.snowmen.length}_${i}`, {
          diameter: radii[i],
          segments: 10,
        }, this.scene), true);
        ball.parent = collider;
        ball.position.set(0, ys[i], 0);
        ball.material = this._mats.snow;
      }

      const nose = this._trackMesh(MeshBuilder.CreateCylinder(`snowNose_${this.snowmen.length}`, {
        diameterTop: 0.02,
        diameterBottom: 0.12,
        height: 0.34,
        tessellation: 8,
      }, this.scene));
      nose.parent = collider;
      nose.position.set(0, 0.78, 0.38);
      nose.rotation.x = Math.PI / 2;
      nose.material = this._mats.carrot;

      const hat = this._trackMesh(MeshBuilder.CreateCylinder(`snowHat_${this.snowmen.length}`, {
        diameter: 0.52,
        height: 0.42,
        tessellation: 10,
      }, this.scene));
      hat.parent = collider;
      hat.position.set(0, 1.22, 0);
      hat.material = this._mats.coal;

      if (this._hasHavok()) {
        const agg = new PhysicsAggregate(collider, PhysicsShapeType.CYLINDER, {
          mass: 16,
          friction: 0.45,
          restitution: 0.28,
        }, this.scene);
        agg.body.disablePreStep = false;
        this._aggregates.push(agg);
        entry.aggregate = agg;
      }

      entry.node = collider;
    }

    this.snowmen.push(entry);
    return entry;
  }

  spawnGiftStack(x, y, z) {
    const entry = {
      homeX: x,
      homeY: y,
      homeZ: z,
      active: true,
      respawnTimer: 0,
      boxes: [],
    };

    if (this.scene) {
      const offsets = [
        { dx: -0.5, dy: 0.45, dz: 0, size: 0.88, mat: this._mats.red },
        { dx: 0.5, dy: 0.45, dz: 0.08, size: 0.88, mat: this._mats.green },
        { dx: 0, dy: 1.28, dz: 0.04, size: 0.78, mat: this._mats.blue },
      ];

      for (let i = 0; i < offsets.length; i++) {
        const o = offsets[i];
        const box = this._trackMesh(MeshBuilder.CreateBox(`giftBox_${this.giftStacks.length}_${i}`, {
          size: o.size,
        }, this.scene), true);
        box.parent = this.root;
        box.position.set(x + o.dx, y + o.dy, z + o.dz);
        box.material = o.mat;

        const ribbon = this._trackMesh(MeshBuilder.CreateBox(`giftRibbon_${this.giftStacks.length}_${i}`, {
          width: o.size + 0.04,
          height: o.size + 0.04,
          depth: o.size * 0.22,
        }, this.scene));
        ribbon.parent = box;
        ribbon.material = this._mats.gold;

        let agg = null;
        if (this._hasHavok()) {
          agg = new PhysicsAggregate(box, PhysicsShapeType.BOX, {
            mass: 8,
            friction: 0.4,
            restitution: 0.3,
          }, this.scene);
          agg.body.disablePreStep = false;
          this._aggregates.push(agg);
        }

        entry.boxes.push({
          mesh: box,
          aggregate: agg,
          dx: o.dx,
          dy: o.dy,
          dz: o.dz,
        });
      }
    }

    this.giftStacks.push(entry);
    return entry;
  }

  spawnTrainCrossing(sample) {
    const pos = sample.pos;
    const yaw = yawFromTangent(sample.tangent);
    const binorm = sample.binormal || { x: Math.cos(yaw), y: 0, z: -Math.sin(yaw) };
    const roadHalf = (sample.width || 16) * 0.5 + 1.4;

    const trainData = {
      origin: { x: pos.x, y: pos.y, z: pos.z },
      yaw,
      axisX: binorm.x,
      axisZ: binorm.z,
      root: null,
      trainNode: null,
      gates: [],
      lamps: [],
      cars: [],
      carOffsets: [3.2, -2.2, -7.2, -12.2],
    };

    if (this.scene) {
      const crossRoot = new TransformNode('trainCrossingRoot', this.scene);
      crossRoot.parent = this.root;
      crossRoot.position.set(pos.x, pos.y, pos.z);
      this._orientNodeToSample(crossRoot, sample, yaw);

      // Railway track bed across the road
      const trackWidth = this.trainConfig.crossingWidth + 14;
      for (const rz of [-0.85, 0.85]) {
        const rail = this._trackMesh(MeshBuilder.CreateBox(`trainRail_${rz}`, {
          width: trackWidth,
          height: 0.1,
          depth: 0.14,
        }, this.scene));
        rail.parent = crossRoot;
        rail.position.set(0, 0.05, rz);
        rail.material = this._mats.trainBrass;
      }

      const tieCount = 26;
      for (let i = 0; i < tieCount; i++) {
        const tx = lerp(-trackWidth * 0.48, trackWidth * 0.48, i / (tieCount - 1));
        const tie = this._trackMesh(MeshBuilder.CreateBox(`trainTie_${i}`, {
          width: 0.34,
          height: 0.06,
          depth: 2.3,
        }, this.scene));
        tie.parent = crossRoot;
        tie.position.set(tx, 0.02, 0);
        tie.material = this._mats.trainDark;
      }

      // Level-crossing warning posts & barrier gates
      for (const side of [-1, 1]) {
        const post = this._trackMesh(MeshBuilder.CreateCylinder(`crossPost_${side}`, {
          diameter: 0.26,
          height: 3.4,
          tessellation: 10,
        }, this.scene));
        post.parent = crossRoot;
        post.position.set(side * roadHalf, 1.7, -side * 2.2);
        post.material = this._mats.trainDark;

        const lamp = this._trackMesh(MeshBuilder.CreateSphere(`crossLamp_${side}`, {
          diameter: 0.42,
          segments: 10,
        }, this.scene));
        lamp.parent = post;
        lamp.position.set(0, 1.65, 0);
        lamp.material = this._mats.lampRedOff;
        trainData.lamps.push(lamp);

        const gatePivot = new TransformNode(`gatePivot_${side}`, this.scene);
        gatePivot.parent = crossRoot;
        gatePivot.position.set(side * roadHalf, 1.15, -side * 2.2);

        const arm = this._trackMesh(MeshBuilder.CreateBox(`gateArm_${side}`, {
          width: roadHalf * 1.15,
          height: 0.16,
          depth: 0.16,
        }, this.scene));
        arm.parent = gatePivot;
        arm.position.set(-side * (roadHalf * 0.56), 0, 0);
        arm.material = this._mats.red;
        trainData.gates.push({ pivot: gatePivot, side });
      }

      // North Pole Express Toy Train (locomotive + 3 festive toy cars)
      const trainNode = new TransformNode('northPoleExpressTrain', this.scene);
      trainNode.parent = crossRoot;
      trainNode.position.set(-this.trainConfig.crossingWidth * 0.5, 0.1, 0);

      // Locomotive
      const loco = this._trackMesh(MeshBuilder.CreateBox('trainLoco', {
        width: 4.8,
        height: 2.2,
        depth: 2.2,
      }, this.scene), true);
      loco.parent = trainNode;
      loco.position.set(3.2, 1.25, 0);
      loco.material = this._mats.trainBody;

      const boiler = this._trackMesh(MeshBuilder.CreateCylinder('trainBoiler', {
        diameter: 1.7,
        height: 3.4,
        tessellation: 14,
      }, this.scene), true);
      boiler.parent = loco;
      boiler.position.set(0.7, 0.25, 0);
      boiler.rotation.z = Math.PI / 2;
      boiler.material = this._mats.trainDark;

      const stack = this._trackMesh(MeshBuilder.CreateCylinder('trainStack', {
        diameterTop: 0.72,
        diameterBottom: 0.42,
        height: 1.1,
        tessellation: 12,
      }, this.scene));
      stack.parent = loco;
      stack.position.set(1.6, 1.45, 0);
      stack.material = this._mats.trainBrass;

      const locoLamp = this._trackMesh(MeshBuilder.CreateSphere('trainHeadlight', {
        diameter: 0.52,
        segments: 10,
      }, this.scene));
      locoLamp.parent = loco;
      locoLamp.position.set(2.45, 0.4, 0);
      locoLamp.material = this._mats.gold;

      // Glowing headlight cone ahead of locomotive
      const headlightCone = this._trackMesh(MeshBuilder.CreateCylinder('trainHeadlightCone', {
        diameterTop: 0.46,
        diameterBottom: 3.6,
        height: 9.5,
        tessellation: 14,
      }, this.scene));
      headlightCone.parent = loco;
      headlightCone.position.set(7.2, 0.1, 0);
      headlightCone.rotation.z = Math.PI / 2 + 0.06;
      headlightCone.material = this._mats.trainBeam;
      trainData.headlightCone = headlightCone;

      // Puffing festive steam spheres above smokestack
      trainData.steamPuffs = [];
      for (let sp = 0; sp < 10; sp++) {
        const puff = this._trackMesh(MeshBuilder.CreateSphere(`trainSteam_${sp}`, {
          diameter: 0.65,
          segments: 8,
        }, this.scene));
        puff.parent = loco;
        puff.position.set(1.6, 2.0, 0);
        puff.material = this._mats.trainSteam;
        puff.isVisible = false;
        trainData.steamPuffs.push(puff);
      }

      trainData.cars.push(loco);

      // 3 Festive Toy Freight/Passenger Cars
      const carMats = [this._mats.green, this._mats.gold, this._mats.blue];
      for (let i = 0; i < 3; i++) {
        const car = this._trackMesh(MeshBuilder.CreateBox(`trainCar_${i}`, {
          width: 4.1,
          height: 2.0,
          depth: 2.1,
        }, this.scene), true);
        car.parent = trainNode;
        car.position.set(-2.2 - i * 5.0, 1.15, 0);
        car.material = carMats[i];
        trainData.cars.push(car);
      }

      if (this._hasHavok()) {
        for (const carMesh of trainData.cars) {
          const agg = new PhysicsAggregate(carMesh, PhysicsShapeType.BOX, {
            mass: 0,
            friction: 0.3,
            restitution: 0.6,
          }, this.scene);
          agg.body.setMotionType(PhysicsMotionType.ANIMATED);
          agg.body.disablePreStep = false;
          this._aggregates.push(agg);
        }
      }

      trainData.root = crossRoot;
      trainData.trainNode = trainNode;
    }

    this.train = trainData;
    return trainData;
  }

  _canTrigger(key, cooldownSec) {
    const until = this._cooldowns.get(key) || 0;
    if (this.elapsed < until) return false;
    this._cooldowns.set(key, this.elapsed + cooldownSec);
    return true;
  }

  update(dt, vehicles = [], callbacks = {}) {
    const safeDt = clamp(dt || 0, 0, 0.1);
    this.elapsed += safeDt;

    // 0. Shimmer shared holographic & neon wave materials
    if (this._mats) {
      const shimmer = 0.5 + 0.5 * Math.sin(this.elapsed * 4.6);
      this._mats.holoRibbon.emissiveColor.set(
        lerp(0.28, 0.72, shimmer),
        lerp(0.92, 1.45, shimmer),
        lerp(1.2, 1.75, shimmer)
      );
      this._mats.holoRibbon.alpha = lerp(0.45, 0.78, shimmer);
      this._mats.holoQuestion.emissiveColor.set(
        lerp(1.15, 1.65, shimmer),
        lerp(0.95, 1.42, shimmer),
        lerp(0.24, 0.52, shimmer)
      );
      this._mats.coinHalo.alpha = lerp(0.12, 0.26, shimmer);
      this._mats.presentHalo.alpha = lerp(0.14, 0.3, shimmer);
    }

    if (this._boostWaveMats) {
      for (let row = 0; row < this._boostWaveMats.length; row++) {
        const wave = 0.5 + 0.5 * Math.sin(this.elapsed * 10.5 - row * 1.45);
        this._boostWaveMats[row].emissiveColor.set(
          lerp(0.14, 0.65, wave),
          lerp(0.65, 1.75, wave),
          lerp(0.95, 2.05, wave)
        );
      }
    }

    // 1. Update Item Boxes
    for (let i = 0; i < this.itemBoxes.length; i++) {
      const box = this.itemBoxes[i];
      if (!box.active) {
        box.respawnTimer -= safeDt;
        if (box.respawnTimer <= 0) {
          box.active = true;
          this._setItemBoxVisible(box, true);
        }
        continue;
      }
      if (box.node) {
        box.node.rotation.y += safeDt * 1.9;
        box.node.position.y = box.y + Math.sin(this.elapsed * 3.1 + box.phase) * 0.24;
      }
      if (box.coreMesh) {
        box.coreMesh.rotation.x += safeDt * 2.4;
        box.coreMesh.rotation.y -= safeDt * 1.8;
      }
      if (box.holoRing) {
        box.holoRing.rotation.y -= safeDt * 2.8;
      }
      if (box.qMarkNode) {
        box.qMarkNode.rotation.y += safeDt * 2.4;
        box.qMarkNode.position.y = 1.15 + Math.sin(this.elapsed * 4.4 + box.phase) * 0.14;
      }

      for (let v = 0; v < vehicles.length; v++) {
        const veh = vehicles[v];
        const vs = resolveVehicleState(veh);
        if (!vs || vs.eliminated || !vs.position) continue;
        const vid = resolveVehicleId(veh, vs);
        const pickMult = veh?.driverStats?.pickupRadiusMult ?? vs?.driverStats?.pickupRadiusMult ?? 1.0;
        const pickR = 2.65 * pickMult;
        const dx = vs.position.x - box.x;
        const dy = vs.position.y - box.y;
        const dz = vs.position.z - box.z;
        if (dx * dx + dz * dz < pickR * pickR && Math.abs(dy) < 2.4) {
          box.active = false;
          box.respawnTimer = this.itemBoxRespawnSec;
          this._setItemBoxVisible(box, false);
          const itemBoxCb = callbacks.onItemBoxPickup || callbacks.onItemBox;
          if (itemBoxCb) {
            itemBoxCb(veh, box);
          }
          this.events?.emit(EVENT_TYPES.ITEM_PICKUP, { vehicleId: vid, isPlayer: Boolean(vs.isPlayer), x: box.x, y: box.y, z: box.z });
          break;
        }
      }
    }

    // 2. Update Coins & Presents
    for (let i = 0; i < this.coins.length; i++) {
      const p = this.coins[i];
      if (!p.active) {
        p.respawnTimer -= safeDt;
        if (p.respawnTimer <= 0) {
          p.active = true;
          p.x = p.homeX;
          p.y = p.homeY;
          p.z = p.homeZ;
          p.position.x = p.homeX;
          p.position.y = p.homeY;
          p.position.z = p.homeZ;
          p.magnetOwnerId = null;
          p._magnetVel = null;
          if (p.node) {
            p.node.position.set(p.x, p.y, p.z);
            p.node.setEnabled(true);
          }
        }
        continue;
      }
      // Keep scalar coordinates synced if external tether (Sleigh Magnet) moved p.position
      if (p.position) {
        p.x = p.position.x;
        p.y = p.position.y;
        p.z = p.position.z;
      }
      if (p.node) {
        p.node.rotation.y += safeDt * (p.kind === 'present' ? 2.1 : 3.0);
        const bobY = p.y + Math.sin(this.elapsed * 3.6 + p.phase) * (p.kind === 'present' ? 0.16 : 0.13);
        p.node.position.set(p.x, bobY, p.z);
      }
      if (p.mesh && p.kind === 'present') {
        p.mesh.rotation.z = Math.sin(this.elapsed * 2.6 + p.phase) * 0.08;
      }
      if (p.haloMesh) {
        const hPulse = 0.9 + Math.sin(this.elapsed * 4.2 + p.phase) * 0.14;
        p.haloMesh.scaling.set(hPulse, 0.95 + Math.cos(this.elapsed * 3.1 + p.phase) * 0.08, hPulse);
      }

      for (let v = 0; v < vehicles.length; v++) {
        const veh = vehicles[v];
        const vs = resolveVehicleState(veh);
        if (!vs || vs.eliminated || !vs.position) continue;
        const dx = vs.position.x - p.x;
        const dy = vs.position.y - p.y;
        const dz = vs.position.z - p.z;
        const pickMult = veh?.driverStats?.pickupRadiusMult ?? vs?.driverStats?.pickupRadiusMult ?? 1.0;
        const basePick = (p.kind === 'present' ? 2.75 : 2.1) * pickMult;
        const magnetBonus = vs.magnetTimer && vs.magnetTimer > 0 ? 5.2 * pickMult : basePick;
        if (dx * dx + dy * dy + dz * dz < magnetBonus * magnetBonus) {
          p.active = false;
          p.magnetOwnerId = null;
          p._magnetVel = null;
          p.respawnTimer = p.kind === 'present' && (p.value || 1) >= 5 ? 14 : this.coinRespawnSec;
          if (p.node) p.node.setEnabled(false);
          if (p.kind === 'present') {
            if (callbacks.onPresentPickup) {
              callbacks.onPresentPickup(veh, p);
            } else {
              vs.presents = (vs.presents || 0) + (p.value || 1);
            }
          } else {
            if (callbacks.onCoinPickup) {
              callbacks.onCoinPickup(veh, p);
            } else if (typeof veh.addCoins === 'function') {
              veh.addCoins(p.value || 1);
            } else {
              const add = Math.max(0, Number(p.value || 1) || 0);
              vs.coinsCollected = (vs.coinsCollected || 0) + add;
              vs.coins = clamp((vs.coins || 0) + add, 0, 10);
            }
          }
          break;
        }
      }
    }

    // 3. Boost Pads (rectangular trigger volume matched to pad width/length)
    for (let i = 0; i < this.boostPads.length; i++) {
      const pad = this.boostPads[i];
      const halfW = (pad.width || 3.8) * 0.5 + 1.7;
      const halfL = (pad.length || 5.8) * 0.5 + 1.6;
      for (let v = 0; v < vehicles.length; v++) {
        const veh = vehicles[v];
        const vs = resolveVehicleState(veh);
        if (!vs || vs.eliminated || !vs.position) continue;
        const vid = resolveVehicleId(veh, vs);
        const dx = vs.position.x - pad.x;
        const dy = vs.position.y - pad.y;
        const dz = vs.position.z - pad.z;
        const fwdDot = dx * (pad.dirX || 0) + dz * (pad.dirZ || 1);
        const latDot = dx * (pad.dirZ || 1) - dz * (pad.dirX || 0);
        const hitPad = (Math.abs(latDot) <= halfW && Math.abs(fwdDot) <= halfL) || (dx * dx + dz * dz < 3.1 * 3.1);
        if (hitPad && Math.abs(dy) < 3.2) {
          if (this._canTrigger(`boost_${i}_${vid}`, 0.75)) {
            if (callbacks.onBoostPad) {
              callbacks.onBoostPad(veh, pad);
            } else if (typeof veh.applyBoost === 'function') {
              const power = Math.max(pad.power || 1.32, 1.32);
              veh.applyBoost(1.45, power);
              vs.stuntBoostTimer = Math.max(vs.stuntBoostTimer || 0, 1.45);
              vs.nitro = clamp((vs.nitro || 0) + 0.18, 0, 1);
            }
          }
        }
      }
    }

    // 4. Stunt Ramps (oriented footprint matching ramp width/depth)
    for (let i = 0; i < this.stuntRamps.length; i++) {
      const ramp = this.stuntRamps[i];
      for (let v = 0; v < vehicles.length; v++) {
        const veh = vehicles[v];
        const vs = resolveVehicleState(veh);
        if (!vs || vs.eliminated || !vs.position) continue;
        const vid = resolveVehicleId(veh, vs);
        const dx = vs.position.x - ramp.x;
        const dy = vs.position.y - ramp.y;
        const dz = vs.position.z - ramp.z;
        const fwdDot = dx * (ramp.dirX || 0) + dz * (ramp.dirZ || 1);
        const latDot = dx * (ramp.dirZ || 1) - dz * (ramp.dirX || 0);
        const hitRamp = (Math.abs(latDot) <= 2.6 && Math.abs(fwdDot) <= 3.2) || (dx * dx + dz * dz < 3.4 * 3.4);
        if (hitRamp && Math.abs(dy) < 2.8 && (vs.speedMps || 0) > 6) {
          if (this._canTrigger(`ramp_${i}_${vid}`, 1.1)) {
            if (callbacks.onStuntRamp) {
              callbacks.onStuntRamp(veh, ramp);
            } else {
              if (typeof veh.applyBoost === 'function') veh.applyBoost(1.2, 1.24);
              vs.stuntBoostTimer = Math.max(vs.stuntBoostTimer || 0, 1.25);
            }
            this.events?.emit(EVENT_TYPES.STUNT_LAUNCH, { vehicleId: vid, isPlayer: Boolean(vs.isPlayer) });
          }
        }
      }
    }

    // 5. Dynamic Snowmen: shatter cleanly instead of lingering toppled inside curbs (BUG-17)
    for (let i = 0; i < this.snowmen.length; i++) {
      const sm = this.snowmen[i];
      if (!sm.node) continue;
      if (!sm.active) {
        sm.respawnTimer -= safeDt;
        if (sm.respawnTimer <= 0) {
          sm.active = true;
          sm.respawnTimer = 0;
          sm.node.setEnabled?.(true);
          sm.node.isVisible = false; // collider proxy stays invisible while children render
          const children = sm.node.getChildMeshes?.() || [];
          for (let c = 0; c < children.length; c++) children[c].isVisible = true;
          sm.node.position.set(sm.homeX, sm.homeY + 1.2, sm.homeZ);
          sm.node.rotationQuaternion = Quaternion.Identity();
          if (sm.aggregate?.body) {
            sm.aggregate.body.setLinearVelocity(Vector3.Zero());
            sm.aggregate.body.setAngularVelocity(Vector3.Zero());
          }
        }
        continue;
      }
      const rq = sm.node.rotationQuaternion;
      const upY = rq ? 1 - 2 * (rq.x * rq.x + rq.z * rq.z) : 1;
      const distSq = (sm.node.position.x - sm.homeX) ** 2 + (sm.node.position.z - sm.homeZ) ** 2;
      if (upY < 0.62 || distSq > 4 || sm.node.position.y < sm.homeY - 4) {
        sm.active = false;
        sm.respawnTimer = this.propRespawnSec;
        if (sm.aggregate?.body) {
          sm.aggregate.body.setLinearVelocity(Vector3.Zero());
          sm.aggregate.body.setAngularVelocity(Vector3.Zero());
        }
        sm.node.position.set(sm.homeX, -999, sm.homeZ);
        sm.node.isVisible = false;
        sm.node.setEnabled?.(false);
        const children = sm.node.getChildMeshes?.() || [];
        for (let c = 0; c < children.length; c++) children[c].isVisible = false;
      }
    }

    // 5b. Gift Stacks: smash/collect on contact instead of pushing endlessly across the road/arena
    for (let i = 0; i < this.giftStacks.length; i++) {
      const gs = this.giftStacks[i];
      if (!gs.active) {
        gs.respawnTimer -= safeDt;
        if (gs.respawnTimer <= 0) {
          gs.active = true;
          gs.respawnTimer = 0;
          for (let b = 0; b < gs.boxes.length; b++) {
            const gb = gs.boxes[b];
            if (gb.mesh) {
              gb.mesh.setEnabled?.(true);
              gb.mesh.isVisible = true;
              gb.mesh.position.set(gs.homeX + gb.dx, gs.homeY + gb.dy, gs.homeZ + gb.dz);
              gb.mesh.rotationQuaternion = Quaternion.Identity();
            }
            if (gb.aggregate?.body) {
              gb.aggregate.body.setLinearVelocity(Vector3.Zero());
              gb.aggregate.body.setAngularVelocity(Vector3.Zero());
            }
          }
        }
        continue;
      }

      let collector = null;
      for (let v = 0; v < vehicles.length; v++) {
        const veh = vehicles[v];
        const vs = resolveVehicleState(veh);
        if (!vs || vs.eliminated || !vs.position) continue;
        const dxh = vs.position.x - gs.homeX;
        const dzh = vs.position.z - gs.homeZ;
        const dyh = Math.abs(vs.position.y - (gs.homeY + 0.7));
        if (dxh * dxh + dzh * dzh < 2.75 * 2.75 && dyh < 2.4) {
          collector = veh;
          break;
        }
        for (let b = 0; b < gs.boxes.length; b++) {
          const bm = gs.boxes[b].mesh;
          if (!bm) continue;
          const dxb = vs.position.x - bm.position.x;
          const dzb = vs.position.z - bm.position.z;
          const dyb = Math.abs(vs.position.y - bm.position.y);
          if (dxb * dxb + dzb * dzb < 2.1 * 2.1 && dyb < 2.2) {
            collector = veh;
            break;
          }
        }
        if (collector) break;
      }

      if (collector) {
        gs.active = false;
        gs.respawnTimer = this.propRespawnSec;
        for (let b = 0; b < gs.boxes.length; b++) {
          const gb = gs.boxes[b];
          if (gb.aggregate?.body) {
            gb.aggregate.body.setLinearVelocity(Vector3.Zero());
            gb.aggregate.body.setAngularVelocity(Vector3.Zero());
          }
          if (gb.mesh) {
            gb.mesh.position.set(gs.homeX, -999, gs.homeZ);
            gb.mesh.isVisible = false;
            gb.mesh.setEnabled?.(false);
          }
        }
        if (callbacks.onGiftStackCollect) {
          callbacks.onGiftStackCollect(collector, gs);
        } else {
          const cs = resolveVehicleState(collector);
          if (typeof collector.addCoins === 'function') collector.addCoins(1);
          else if (cs) cs.coins = (cs.coins || 0) + 1;
          if (cs) cs.nitro = clamp((cs.nitro || 0) + 0.18, 0, 1);
        }
      }
    }

    // 6. North Pole Express Toy Train level-crossing (Sector 3)
    const trainState = this.getTrainState();
    if (this.train) {
      if (this.train.gates) {
        for (const g of this.train.gates) {
          // Open = raised upward (-g.side * 1.25), Closed = horizontal (0 rad)
          const openAngle = -g.side * 1.25;
          g.pivot.rotation.z = lerp(openAngle, 0, trainState.gateClosedRatio);
        }
      }
      if (this.train.lamps && this.train.lamps.length > 0 && this._mats) {
        const mat = trainState.lampBlinkOn ? this._mats.lampRedOn : this._mats.lampRedOff;
        for (let i = 0; i < this.train.lamps.length; i++) {
          this.train.lamps[i].material = mat;
        }
      }
      if (this.train.trainNode) {
        this.train.trainNode.position.x = trainState.lateralOffset;
        this.train.trainNode.position.y = trainState.trainVisible ? 0.1 : -999;
        this.train.trainNode.setEnabled(trainState.trainVisible);
      }
      if (this.train.headlightCone) {
        this.train.headlightCone.isVisible = trainState.trainVisible;
        if (trainState.trainVisible && this._mats) {
          const beamPulse = trainState.phase === 'warning'
            ? (trainState.lampBlinkOn ? 0.24 : 0.1)
            : (0.18 + Math.sin(this.elapsed * 12) * 0.03);
          this._mats.trainBeam.alpha = beamPulse;
        }
      }
      if (this.train.steamPuffs && this.train.steamPuffs.length > 0) {
        const puffs = this.train.steamPuffs;
        const speedDrift = trainState.phase === 'crossing' ? 5.2 : 1.4;
        for (let sp = 0; sp < puffs.length; sp++) {
          const puff = puffs[sp];
          if (!trainState.trainVisible) {
            puff.isVisible = false;
            continue;
          }
          puff.isVisible = true;
          const life = ((this.elapsed * 0.85 + sp / puffs.length) % 1 + 1) % 1;
          const sc = life < 0.8 ? lerp(0.45, 1.85, life / 0.8) : lerp(1.85, 0.05, (life - 0.8) / 0.2);
          puff.position.set(
            1.6 - life * speedDrift,
            1.95 + life * 3.4,
            Math.sin(this.elapsed * 4.5 + sp * 1.3) * 0.28 * life
          );
          puff.scaling.set(sc, sc * 0.85, sc);
        }
      }

      if (trainState.phase === 'crossing') {
        for (let c = 0; c < this.train.carOffsets.length; c++) {
          const localX = trainState.lateralOffset + this.train.carOffsets[c];
          const wx = this.train.origin.x + this.train.axisX * localX;
          const wy = this.train.origin.y + 1.2;
          const wz = this.train.origin.z + this.train.axisZ * localX;
          for (let v = 0; v < vehicles.length; v++) {
            const veh = vehicles[v];
            const vs = resolveVehicleState(veh);
            if (!vs || vs.eliminated || !vs.position) continue;
            const vid = resolveVehicleId(veh, vs);
            const dx = vs.position.x - wx;
            const dy = vs.position.y - wy;
            const dz = vs.position.z - wz;
            if (dx * dx + dy * dy + dz * dz < 2.8 * 2.8) {
              if (this._canTrigger(`trainHit_${vid}`, 1.25)) {
                const hitPoint = { x: wx, y: wy, z: wz };
                if (callbacks.onTrainHit) {
                  callbacks.onTrainHit(veh, hitPoint);
                } else {
                  this.events?.emit(EVENT_TYPES.VEHICLE_HIT, {
                    attackerId: null,
                    targetId: vid,
                    victimId: vid,
                    sourceId: 'north-pole-express',
                    source: { type: 'train', sourceId: 'north-pole-express', kind: 'train' },
                    kind: 'train',
                    point: hitPoint,
                  });
                }
              }
            }
          }
        }
      }
    }

    return trainState;
  }

  getTrainState() {
    return computeTrainCrossingState(this.elapsed, this.trainConfig);
  }

  dispose() {
    for (let i = 0; i < this._aggregates.length; i++) {
      this._aggregates[i].dispose();
    }
    this._aggregates.length = 0;
    for (let i = 0; i < this._meshes.length; i++) {
      this._meshes[i].dispose();
    }
    this._meshes.length = 0;
    for (let i = 0; i < this._materials.length; i++) {
      this._materials[i].dispose();
    }
    this._materials.length = 0;
    if (this.root) {
      this.root.dispose();
      this.root = null;
    }
    this.itemBoxes.length = 0;
    this.coins.length = 0;
    this.presents.length = 0;
    this.boostPads.length = 0;
    this.stuntRamps.length = 0;
    this.snowmen.length = 0;
    this.giftStacks.length = 0;
    this.train = null;
    this._mats = null;
    this._boostWaveMats = null;
    this._cooldowns.clear();
  }
}
