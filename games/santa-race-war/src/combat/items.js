import {
  Color3,
  MeshBuilder,
  PBRMaterial,
  StandardMaterial,
  TransformNode,
} from '../../vendor/babylon.js';
import { FIXED_DT, ITEM_IDS, MODE_IDS } from '../contracts.js';
import { EVENT_TYPES } from '../core/events.js';
import { clamp, dist3, lerp, normalizeTo } from '../core/math.js';
import { getDriverModifiers } from '../data/drivers.js';
import {
  HazardManager,
  applyVehicleBoost,
  applyVehicleImpulse,
  getVehicleId,
  getVehicleState,
  resolveCombatHit,
} from './hazards.js';
import { ProjectileManager } from './projectiles.js';

export const ROULETTE_DURATION_SEC = 1.1;

export const HOLDABLE_ITEM_IDS = Object.freeze([
  ITEM_IDS.EGGNOG_SLICK,
  ITEM_IDS.CANDY_CANE_MISSILE,
  ITEM_IDS.ORNAMENT_SHIELD,
]);

const HOLDABLE_SET = new Set(HOLDABLE_ITEM_IDS);

const BATTLE_MODES = new Set([
  MODE_IDS.ORNAMENT_WAR,
  MODE_IDS.PRESENT_RUSH,
  MODE_IDS.STAR_CROWN,
  MODE_IDS.BLIZZARD_DERBY,
]);

/**
 * Complete catalog of all 12 Holiday Warfare items.
 */
export const ITEM_DEFS = Object.freeze({
  [ITEM_IDS.ZIPPER_ROCKET]: Object.freeze({
    id: ITEM_IDS.ZIPPER_ROCKET,
    name: 'Zipper Rocket',
    icon: '🚀',
    category: 'boost',
    hint: 'Press E — 2.0s +35% surge & heavy ram',
    duration: 2.0,
    speedBonus: 0.35,
    holdable: false,
    rearFireable: false,
    description: '2.0s +35% speed surge with a heavy-ram shock aura.',
  }),
  [ITEM_IDS.CANDY_CANE_MISSILE]: Object.freeze({
    id: ITEM_IDS.CANDY_CANE_MISSILE,
    name: 'Candy Missile',
    icon: '🍬',
    category: 'projectile',
    hint: 'E homing · Hold trail · Q+E rear',
    duration: 5.5,
    holdable: true,
    rearFireable: true,
    description: '3D spline and proportional-navigation homing projectile.',
  }),
  [ITEM_IDS.EGGNOG_SLICK]: Object.freeze({
    id: ITEM_IDS.EGGNOG_SLICK,
    name: 'Eggnog Slick',
    icon: '🥛',
    category: 'hazard',
    hint: 'E toss · Hold trail · Q+E drop rear',
    duration: 18.0,
    radius: 4.5,
    holdable: true,
    rearFireable: true,
    description: '4.5m persistent eggnog & black-ice spin-out hazard.',
  }),
  [ITEM_IDS.ORNAMENT_SHIELD]: Object.freeze({
    id: ITEM_IDS.ORNAMENT_SHIELD,
    name: 'Ornament Shield',
    icon: '🔮',
    category: 'defense',
    hint: 'E forcefield · Hold trail',
    duration: 8.0,
    holdable: true,
    rearFireable: false,
    description: '8s Fresnel forcefield absorbing 1 hit + melee knockback (+1s Bruiser).',
  }),
  [ITEM_IDS.SLEIGH_MAGNET]: Object.freeze({
    id: ITEM_IDS.SLEIGH_MAGNET,
    name: 'Sleigh Magnet',
    icon: '🧲',
    category: 'utility',
    hint: 'Press E — 9s 22m coin, gift & Crown tether',
    duration: 9.0,
    range: 22.0,
    holdable: false,
    rearFireable: false,
    description: '9s tether pulling coins, gifts, and the Star Crown within 22m.',
  }),
  [ITEM_IDS.NORTH_STAR_RUSH]: Object.freeze({
    id: ITEM_IDS.NORTH_STAR_RUSH,
    name: 'North Star Rush',
    icon: '🌟',
    category: 'boost',
    hint: 'Press E — 6s invincibility +22% speed & KO',
    duration: 6.0,
    speedBonus: 0.22,
    holdable: false,
    rearFireable: false,
    description: '6s invincibility, +22% speed, and instant ram KO on contact.',
  }),
  [ITEM_IDS.REINDEER_DASH]: Object.freeze({
    id: ITEM_IDS.REINDEER_DASH,
    name: 'Reindeer Dash',
    icon: '🦌',
    category: 'boost',
    hint: 'Press E — 3 directional impulse dashes',
    duration: 10.0,
    charges: 3,
    holdable: false,
    rearFireable: true,
    description: '3 manual directional Havok impulse charges.',
  }),
  [ITEM_IDS.FREEZE_RAY]: Object.freeze({
    id: ITEM_IDS.FREEZE_RAY,
    name: 'Freeze Ray',
    icon: '❄️',
    category: 'projectile',
    hint: 'Press E — frost-lance freezes rival 1.6s',
    duration: 1.6,
    holdable: false,
    rearFireable: true,
    description: '3D frost-lance encasing rivals in a sliding ice cube for 1.6s (-25% Nutcracker).',
  }),
  [ITEM_IDS.BLIZZARD_TWISTER]: Object.freeze({
    id: ITEM_IDS.BLIZZARD_TWISTER,
    name: 'Blizzard Twister',
    icon: '🌪️',
    category: 'area',
    hint: 'Press E — 10m roaming lift vortex',
    duration: 7.5,
    radius: 10.0,
    holdable: false,
    rearFireable: true,
    description: '10m roaming vortex lifting cars and loose gifts.',
  }),
  [ITEM_IDS.SNOWBALL_QUAKE]: Object.freeze({
    id: ITEM_IDS.SNOWBALL_QUAKE,
    name: 'Snowball Quake',
    icon: '⛄',
    category: 'area',
    hint: 'Press E — 18m ground shockwave (+9 m/s)',
    duration: 0.55,
    radius: 18.0,
    holdable: false,
    rearFireable: false,
    description: '18m expanding ground shockwave launching grounded rivals +9 m/s.',
  }),
  [ITEM_IDS.EMP_AURORA]: Object.freeze({
    id: ITEM_IDS.EMP_AURORA,
    name: 'EMP Aurora',
    icon: '⚡',
    category: 'global',
    hint: 'Press E — 1.4s telegraph then 3.5s slow',
    duration: 3.5,
    telegraphDuration: 1.4,
    holdable: false,
    rearFireable: false,
    description: '1.4s telegraphed global equalizer slowing unshielded rivals for 3.5s.',
  }),
  [ITEM_IDS.HYPER_SHUNT]: Object.freeze({
    id: ITEM_IDS.HYPER_SHUNT,
    name: 'Hyper Shunt',
    icon: '💥',
    category: 'juggernaut',
    hint: 'Press E — 4.0s armored auto-tracking sled',
    duration: 4.0,
    holdable: false,
    rearFireable: false,
    description: '4.0s armored rocket-sled auto-tracking spline or nearest battle rival.',
  }),
});

const ALL_ITEM_LIST = Object.values(ITEM_IDS);

function pickWeighted(entries, rng = Math.random) {
  let total = 0;
  for (let i = 0; i < entries.length; i++) {
    total += Math.max(0, entries[i][1]);
  }
  if (total <= 0) return entries[0]?.[0] ?? ITEM_IDS.ZIPPER_ROCKET;
  const r = clamp(typeof rng === 'function' ? rng() : Math.random(), 0, 0.9999999) * total;
  let acc = 0;
  for (let i = 0; i < entries.length; i++) {
    acc += Math.max(0, entries[i][1]);
    if (r < acc) return entries[i][0];
  }
  return entries[entries.length - 1][0];
}

/**
 * Place-based race roll table.
 * 1st place never receives Hyper Shunt, EMP Aurora, or North Star Rush.
 * Trailing places receive strong catch-up & equalizer items.
 *
 * @param {number} [rank=1]
 * @param {number} [totalRacers=8]
 * @param {() => number} [rng=Math.random]
 */
export function rollRaceItem(rank = 1, totalRacers = 8, rng = Math.random) {
  const safeTotal = Math.max(1, Math.floor(totalRacers || 8));
  const safeRank = clamp(Math.floor(rank || 1), 1, safeTotal);
  const norm = safeTotal <= 1 ? 0 : (safeRank - 1) / (safeTotal - 1);

  if (safeRank === 1 || norm <= 0.2) {
    // Leader / Front pack: defensive, traps, light boost. Never Hyper Shunt / EMP / North Star.
    return pickWeighted(
      [
        [ITEM_IDS.ORNAMENT_SHIELD, 34],
        [ITEM_IDS.EGGNOG_SLICK, 30],
        [ITEM_IDS.ZIPPER_ROCKET, 16],
        [ITEM_IDS.CANDY_CANE_MISSILE, 12],
        [ITEM_IDS.SLEIGH_MAGNET, 8],
      ],
      rng
    );
  }

  if (norm <= 0.65) {
    // Mid-pack: versatile offense, defense, tactical disruptors
    return pickWeighted(
      [
        [ITEM_IDS.CANDY_CANE_MISSILE, 20],
        [ITEM_IDS.FREEZE_RAY, 16],
        [ITEM_IDS.REINDEER_DASH, 14],
        [ITEM_IDS.ZIPPER_ROCKET, 14],
        [ITEM_IDS.ORNAMENT_SHIELD, 10],
        [ITEM_IDS.EGGNOG_SLICK, 10],
        [ITEM_IDS.SNOWBALL_QUAKE, 8],
        [ITEM_IDS.BLIZZARD_TWISTER, 8],
      ],
      rng
    );
  }

  // Trailing / Catch-up pack
  return pickWeighted(
    [
      [ITEM_IDS.HYPER_SHUNT, 24],
      [ITEM_IDS.NORTH_STAR_RUSH, 24],
      [ITEM_IDS.EMP_AURORA, 18],
      [ITEM_IDS.BLIZZARD_TWISTER, 12],
      [ITEM_IDS.ZIPPER_ROCKET, 10],
      [ITEM_IDS.REINDEER_DASH, 7],
      [ITEM_IDS.FREEZE_RAY, 5],
    ],
    rng
  );
}

/**
 * Adaptive battle-mode roll table for Ornament War, Present Rush, Star Crown, and Blizzard Derby.
 *
 * @param {object} [state]
 * @param {() => number} [rng=Math.random]
 */
export function rollBattleItem(state = {}, rng = Math.random) {
  const s = getVehicleState(state) || {};
  const hasCrown = Boolean(s.hasCrown);
  const lowOrnaments = typeof s.ornaments === 'number' && s.ornaments <= 1;
  const rank = s.rank ?? 1;
  const total = s.totalRacers ?? 8;
  const trailing = total > 1 && (rank - 1) / (total - 1) >= 0.65;

  if (hasCrown) {
    return pickWeighted(
      [
        [ITEM_IDS.ORNAMENT_SHIELD, 30],
        [ITEM_IDS.EGGNOG_SLICK, 24],
        [ITEM_IDS.SNOWBALL_QUAKE, 18],
        [ITEM_IDS.REINDEER_DASH, 14],
        [ITEM_IDS.FREEZE_RAY, 14],
      ],
      rng
    );
  }

  if (lowOrnaments || trailing) {
    return pickWeighted(
      [
        [ITEM_IDS.ORNAMENT_SHIELD, 18],
        [ITEM_IDS.NORTH_STAR_RUSH, 16],
        [ITEM_IDS.HYPER_SHUNT, 16],
        [ITEM_IDS.SLEIGH_MAGNET, 14],
        [ITEM_IDS.SNOWBALL_QUAKE, 12],
        [ITEM_IDS.EMP_AURORA, 10],
        [ITEM_IDS.CANDY_CANE_MISSILE, 8],
        [ITEM_IDS.BLIZZARD_TWISTER, 6],
      ],
      rng
    );
  }

  return pickWeighted(
    [
      [ITEM_IDS.CANDY_CANE_MISSILE, 16],
      [ITEM_IDS.FREEZE_RAY, 14],
      [ITEM_IDS.SNOWBALL_QUAKE, 14],
      [ITEM_IDS.ORNAMENT_SHIELD, 12],
      [ITEM_IDS.REINDEER_DASH, 10],
      [ITEM_IDS.BLIZZARD_TWISTER, 10],
      [ITEM_IDS.SLEIGH_MAGNET, 9],
      [ITEM_IDS.EGGNOG_SLICK, 8],
      [ITEM_IDS.ZIPPER_ROCKET, 7],
    ],
    rng
  );
}

/**
 * Detect whether a rival vehicle or incoming projectile poses a rear threat.
 *
 * @param {any} vehicle
 * @param {Array<any>} [allVehicles=[]]
 * @param {object} [options]
 * @returns {boolean}
 */
export function hasRearThreat(vehicle, allVehicles = [], options = {}) {
  const self = getVehicleState(vehicle);
  if (!self || !self.position || !self.forward) return false;

  const maxDist = options.maxDist ?? 26;
  const projMaxDist = options.projMaxDist ?? 36;
  const fwd = normalizeTo({ x: 0, y: 0, z: 1 }, self.forward);
  const selfVel = self.velocity || { x: 0, y: 0, z: 0 };

  // 1. Check approaching projectile behind or locked onto self
  const projectiles = options.projectiles || [];
  for (let i = 0; i < projectiles.length; i++) {
    const p = projectiles[i];
    if (!p || p.done || p.ownerId === self.id || !p.position) continue;
    if (p.targetId && p.targetId === self.id) return true;
    const dx = p.position.x - self.position.x;
    const dy = p.position.y - self.position.y;
    const dz = p.position.z - self.position.z;
    const d = Math.hypot(dx, dy, dz);
    if (d <= projMaxDist && d > 1e-3) {
      const rearDot = (dx * fwd.x + dy * fwd.y + dz * fwd.z) / d;
      if (rearDot < -0.35 && p.velocity) {
        const closing = ((p.velocity.x - selfVel.x) * -dx + (p.velocity.z - selfVel.z) * -dz) / d;
        if (closing > 5) return true;
      }
    }
  }

  // 2. Check fast-closing / boosted rival vehicle behind bumper
  for (let i = 0; i < allVehicles.length; i++) {
    const other = getVehicleState(allVehicles[i]);
    if (!other || other.eliminated || other.id === self.id || !other.position) continue;
    const dx = other.position.x - self.position.x;
    const dy = other.position.y - self.position.y;
    const dz = other.position.z - self.position.z;
    const d = Math.hypot(dx, dy, dz);
    if (d < 0.5 || d > maxDist || Math.abs(dy) > 5.0) continue;

    const dirDot = (dx * fwd.x + dy * fwd.y + dz * fwd.z) / d;
    if (dirDot > -0.5) continue; // Not behind within ~60° rear cone

    const ov = other.velocity || { x: 0, y: 0, z: 0 };
    const closing = ((ov.x - selfVel.x) * -dx + (ov.y - selfVel.y) * -dy + (ov.z - selfVel.z) * -dz) / d;
    const threateningAura = (other.northStarTimer || 0) > 0 || (other.rocketTimer || 0) > 0 || (other.hyperShuntTimer || 0) > 0;
    if (closing > 3.5 || (threateningAura && d < 20)) {
      return true;
    }
  }

  return false;
}

/**
 * Orchestrates all 12 Holiday Warfare items, 1.1s roulette spin,
 * tap forward / bumper-hold trail / Q+E rear-aim, rear-threat detection,
 * and delegates projectiles & hazards to ProjectileManager and HazardManager.
 */
export class CombatManager {
  /**
   * @param {any} [scene=null]
   * @param {object} [options]
   */
  constructor(scene = null, options = {}) {
    this.scene = scene || null;
    this.events = options.events || options.eventBus || null;
    this.track = options.track || null;
    this.arena = options.arena || null;
    this.modeId = options.modeId || MODE_IDS.GRAND_PRIX;
    this.rng = options.rng || Math.random;
    this.tapHoldDelay = options.tapHoldDelay ?? 0.22;
    this.deferModeRules = Boolean(options.deferModeRules);

    this.hazards = options.hazards || new HazardManager(this.scene, {
      events: this.events,
      track: this.track,
      arena: this.arena,
      modeId: this.modeId,
      deferModeRules: this.deferModeRules,
    });
    this.projectiles = options.projectiles || new ProjectileManager(this.scene, {
      events: this.events,
      track: this.track,
      arena: this.arena,
      modeId: this.modeId,
      hazards: this.hazards,
      deferModeRules: this.deferModeRules,
    });

    this._roulettePending = new Map(); // vehicleId -> { targetItem, duration, elapsed, cycleTimer, displayIndex }
    this._pendingTaps = new Map(); // vehicleId -> { timer, rearView }
    this._auraCooldowns = new Map(); // pairKey -> cooldownSec
    this._dashCooldowns = new Map(); // vehicleId -> cooldownSec

    this._visualRoot = this.scene ? new TransformNode('combatVisualRoot', this.scene) : null;
    this._visualTime = 0;
    this._shieldMeshes = new Map();
    this._iceMeshes = new Map();
    this._trailMeshes = new Map();
    this._northStarMeshes = new Map();
    this._rocketMeshes = new Map();
    this._empMeshes = new Map();
    this._tetherMeshes = [];
    this._mats = null;
    if (this.scene) {
      this._initMaterials();
    }
  }

  _initMaterials() {
    const s = this.scene;
    const shield = new StandardMaterial('combatShieldMat', s);
    shield.diffuseColor = new Color3(0.25, 0.85, 1.0);
    shield.emissiveColor = new Color3(0.18, 0.72, 0.95);
    shield.alpha = 0.34;
    shield.wireframe = false;

    const shieldWarn = new StandardMaterial('combatShieldWarnMat', s);
    shieldWarn.diffuseColor = new Color3(1.0, 0.72, 0.25);
    shieldWarn.emissiveColor = new Color3(0.95, 0.48, 0.15);
    shieldWarn.alpha = 0.46;
    shieldWarn.wireframe = false;

    const ice = new PBRMaterial('combatIceCubeMat', s);
    ice.albedoColor = new Color3(0.65, 0.94, 1.0);
    ice.emissiveColor = new Color3(0.15, 0.45, 0.65);
    ice.metallic = 0.05;
    ice.roughness = 0.08;
    ice.alpha = 0.56;

    const trail = new PBRMaterial('combatTrailMat', s);
    trail.albedoColor = new Color3(0.96, 0.32, 0.38);
    trail.emissiveColor = new Color3(0.22, 0.08, 0.1);
    trail.roughness = 0.25;

    const trailSlick = new PBRMaterial('combatTrailSlickMat', s);
    trailSlick.albedoColor = new Color3(0.96, 0.86, 0.62);
    trailSlick.emissiveColor = new Color3(0.25, 0.18, 0.06);
    trailSlick.roughness = 0.06;
    trailSlick.metallic = 0.12;

    const trailShield = new PBRMaterial('combatTrailShieldMat', s);
    trailShield.albedoColor = new Color3(0.25, 0.88, 1.0);
    trailShield.emissiveColor = new Color3(0.18, 0.62, 0.85);
    trailShield.roughness = 0.12;
    trailShield.alpha = 0.75;

    const tether = new StandardMaterial('combatMagnetTetherMat', s);
    tether.diffuseColor = new Color3(1.0, 0.84, 0.28);
    tether.emissiveColor = new Color3(0.85, 0.68, 0.18);
    tether.alpha = 0.72;
    tether.disableLighting = true;

    const northStarAura = new StandardMaterial('combatNorthStarMat', s);
    northStarAura.diffuseColor = new Color3(1.0, 0.86, 0.22);
    northStarAura.emissiveColor = new Color3(1.0, 0.75, 0.14);
    northStarAura.alpha = 0.42;
    northStarAura.disableLighting = true;

    const rocketFlame = new StandardMaterial('combatRocketMat', s);
    rocketFlame.diffuseColor = new Color3(1.0, 0.36, 0.14);
    rocketFlame.emissiveColor = new Color3(1.0, 0.48, 0.12);
    rocketFlame.alpha = 0.68;
    rocketFlame.disableLighting = true;

    const empRing = new StandardMaterial('combatEmpMat', s);
    empRing.diffuseColor = new Color3(0.72, 0.35, 1.0);
    empRing.emissiveColor = new Color3(0.65, 0.28, 1.0);
    empRing.alpha = 0.56;
    empRing.disableLighting = true;

    this._mats = { shield, shieldWarn, ice, trail, trailSlick, trailShield, tether, northStarAura, rocketFlame, empRing };
  }

  /**
   * Trigger a 1.1s item roulette spin for a vehicle picking up an Item Box.
   */
  pickupItemBox(vehicle, context = {}) {
    const state = getVehicleState(vehicle);
    if (!state || state.eliminated) return null;
    if ((state.heldItem || (state.rouletteTimer || 0) > 0) && !context.force) {
      return null;
    }

    const modeId = context.modeId ?? this.modeId;
    const isBattle = context.isBattle ?? BATTLE_MODES.has(modeId);
    const totalRacers = context.totalRacers ?? context.racerCount ?? 8;
    const targetItem = context.itemId || (
      isBattle
        ? rollBattleItem({ ...state, totalRacers }, this.rng)
        : rollRaceItem(state.rank ?? 1, totalRacers, this.rng)
    );

    const duration = clamp(context.duration ?? ROULETTE_DURATION_SEC, 0.2, 2.5);
    state.rouletteTimer = duration;
    state.rouletteProgress = 0;
    state.rouletteTickPulse = 1.0;
    const startIdx = Math.floor((typeof this.rng === 'function' ? this.rng() : Math.random()) * ALL_ITEM_LIST.length);
    state.rouletteDisplayItem = ALL_ITEM_LIST[startIdx];

    this._pendingTaps.delete(state.id);
    this._roulettePending.set(state.id, {
      targetItem,
      duration,
      elapsed: 0,
      cycleTimer: 0.045,
      displayIndex: startIdx,
    });
    return targetItem;
  }

  /**
   * Grant a specific item immediately (or with roulette when instant=false).
   */
  giveItem(vehicle, itemId, { instant = true } = {}) {
    const state = getVehicleState(vehicle);
    if (!state || !ITEM_DEFS[itemId]) return false;
    if (!instant) {
      this.pickupItemBox(vehicle, { itemId, force: true });
      return true;
    }
    this._roulettePending.delete(state.id);
    this._pendingTaps.delete(state.id);
    state.rouletteTimer = 0;
    state.rouletteDisplayItem = null;
    state.rouletteProgress = 0;
    state.rouletteTickPulse = 0;
    state.heldItem = itemId;
    state.trailingItem = null;
    if (itemId === ITEM_IDS.REINDEER_DASH) {
      state.dashCharges = ITEM_DEFS[ITEM_IDS.REINDEER_DASH].charges;
    } else {
      state.dashCharges = 0;
    }
    this.events?.emit?.(EVENT_TYPES.ITEM_PICKUP, { vehicleId: state.id, isPlayer: Boolean(state.isPlayer), itemId });
    return true;
  }

  /**
   * Check rear-threat status including active CombatManager projectiles.
   */
  hasRearThreat(vehicle, allVehicles = []) {
    return hasRearThreat(vehicle, allVehicles, {
      projectiles: this.projectiles.active,
    });
  }

  /**
   * Activate / fire the vehicle's currently held item immediately.
   */
  useItem(vehicle, input = {}, allVehicles = [], context = {}) {
    const state = getVehicleState(vehicle);
    if (!state || state.eliminated || !state.heldItem) return false;
    const itemId = state.heldItem;
    const def = ITEM_DEFS[itemId];
    if (!def) return false;

    const rearAim = Boolean(input.rearView);
    const fwd = normalizeTo({ x: 0, y: 0, z: 1 }, state.forward || { x: 0, y: 0, z: 1 });
    const right = normalizeTo({ x: 1, y: 0, z: 0 }, state.right || { x: fwd.z, y: 0, z: -fwd.x });
    const mods = state.driverId ? getDriverModifiers(state.driverId) : {};
    const modeId = context.modeId ?? this.modeId;

    let consumeItem = true;

    switch (itemId) {
      case ITEM_IDS.ZIPPER_ROCKET: {
        state.spinOutTimer = 0;
        state.slickTimer = 0;
        state.rocketTimer = Math.max(state.rocketTimer || 0, def.duration);
        applyVehicleBoost(vehicle, def.duration, 1 + def.speedBonus);
        if ((state.speedMps || 0) < 18) {
          const mass = Math.max(1, state.mass ?? vehicle?.mass ?? 650);
          applyVehicleImpulse(vehicle, { x: fwd.x * mass * 10, y: 0, z: fwd.z * mass * 10 });
        }
        break;
      }
      case ITEM_IDS.CANDY_CANE_MISSILE: {
        this.projectiles.spawnCandyMissile(vehicle, {
          rearAim,
          reverse: Boolean(context.reverse),
          vehicles: allVehicles,
          forward: fwd,
          position: state.position,
        });
        break;
      }
      case ITEM_IDS.EGGNOG_SLICK: {
        // Tap forward tosses ahead; Q+E rearView or bumper release drops behind
        const throwAhead = !rearAim && !input._dropBehind;
        this.hazards.spawnSlick({
          ownerId: state.id,
          position: state.position,
          forward: fwd,
          velocity: state.velocity,
          throwAhead,
          radius: def.radius,
        });
        break;
      }
      case ITEM_IDS.ORNAMENT_SHIELD: {
        const dur = def.duration + (mods.battleShieldBonusSec || 0);
        state.shieldTimer = Math.max(state.shieldTimer || 0, dur);
        // Immediate melee knockback pulse on activation
        for (let i = 0; i < allVehicles.length; i++) {
          const other = allVehicles[i];
          const os = getVehicleState(other);
          if (!os || os.eliminated || os.id === state.id || !os.position) continue;
          if (dist3(state.position, os.position) <= 4.2) {
            const push = normalizeTo(
              { x: 0, y: 0, z: 1 },
              { x: os.position.x - state.position.x, y: 0, z: os.position.z - state.position.z }
            );
            resolveCombatHit(
              other,
              {
                type: 'ornament_shield_pulse',
                attackerId: state.id,
                velocityDelta: { x: push.x * 10, y: 4.5, z: push.z * 10 },
                spinOutDuration: 0.7,
              },
              { events: this.events, modeId, hazards: this.hazards, attackerVehicle: vehicle, deferModeRules: context.deferModeRules ?? this.deferModeRules }
            );
          }
        }
        break;
      }
      case ITEM_IDS.SLEIGH_MAGNET: {
        state.magnetTimer = Math.max(state.magnetTimer || 0, def.duration);
        break;
      }
      case ITEM_IDS.NORTH_STAR_RUSH: {
        state.northStarTimer = Math.max(state.northStarTimer || 0, def.duration);
        state.invulnTimer = Math.max(state.invulnTimer || 0, def.duration);
        state.frozenTimer = 0;
        state.empTimer = 0;
        state.slickTimer = 0;
        state.spinOutTimer = 0;
        applyVehicleBoost(vehicle, def.duration, 1 + def.speedBonus);
        if ((state.speedMps || 0) < 16) {
          const mass = Math.max(1, state.mass ?? vehicle?.mass ?? 650);
          applyVehicleImpulse(vehicle, { x: fwd.x * mass * 10, y: 0, z: fwd.z * mass * 10 });
        }
        break;
      }
      case ITEM_IDS.REINDEER_DASH: {
        if (!state.dashCharges || state.dashCharges <= 0) {
          state.dashCharges = def.charges || 3;
        }
        this._dashCooldowns.set(state.id, 0.35);
        state.dashCharges -= 1;
        state.spinOutTimer = 0;
        state.slickTimer = 0;
        const steer = clamp(input.steer ?? 0, -1, 1);
        const longSign = rearAim ? -0.75 : 0.85;
        const dashDir = normalizeTo(
          { x: 0, y: 0, z: 1 },
          {
            x: fwd.x * longSign + right.x * steer * 0.65,
            y: 0.14,
            z: fwd.z * longSign + right.z * steer * 0.65,
          }
        );
        const mass = Math.max(1, state.mass ?? vehicle?.mass ?? 650);
        applyVehicleImpulse(vehicle, {
          x: dashDir.x * mass * 16,
          y: dashDir.y * mass * 16,
          z: dashDir.z * mass * 16,
        });
        applyVehicleBoost(vehicle, 0.45, 1.2);
        if (state.dashCharges > 0) {
          consumeItem = false;
        }
        break;
      }
      case ITEM_IDS.FREEZE_RAY: {
        this.projectiles.spawnFreezeRay(vehicle, {
          rearAim,
          forward: fwd,
          position: state.position,
          freezeDuration: def.duration,
        });
        break;
      }
      case ITEM_IDS.BLIZZARD_TWISTER: {
        this.projectiles.spawnBlizzardTwister(vehicle, {
          rearAim,
          reverse: Boolean(context.reverse),
          track: context.track ?? this.track,
          forward: fwd,
          position: state.position,
          radius: def.radius,
          duration: def.duration,
        });
        break;
      }
      case ITEM_IDS.SNOWBALL_QUAKE: {
        this.projectiles.spawnSnowballQuake(vehicle, {
          position: state.position,
          maxRadius: def.radius,
          duration: def.duration,
          launchSpeed: 9.0,
        });
        break;
      }
      case ITEM_IDS.EMP_AURORA: {
        this.projectiles.spawnEmpAurora(vehicle, {
          telegraphDuration: def.telegraphDuration,
          slowDuration: def.duration,
        });
        break;
      }
      case ITEM_IDS.HYPER_SHUNT: {
        this.projectiles.startHyperShunt(vehicle, {
          duration: def.duration,
          reverse: Boolean(context.reverse),
        });
        break;
      }
      default:
        return false;
    }

    if (consumeItem) {
      state.heldItem = null;
      state.trailingItem = null;
    }

    this.events?.emit?.(EVENT_TYPES.ITEM_USE, {
      vehicleId: state.id,
      itemId,
      rearAim,
      remainingCharges: state.dashCharges || 0,
    });
    return true;
  }

  /**
   * Main 60Hz combat simulation step.
   *
   * @param {number} [dt=FIXED_DT]
   * @param {Array<any>} [vehicles=[]]
   * @param {Record<string, object>|Map<string, object>} [inputsById={}]
   * @param {object} [context={}]
   */
  step(dt = FIXED_DT, vehicles = [], inputsById = {}, context = {}) {
    const stepDt = clamp(dt || FIXED_DT, 0.001, 0.05);
    const modeId = context.modeId ?? this.modeId;
    const track = context.track ?? this.track;
    const arena = context.arena ?? this.arena;

    // Decay aura & dash cooldowns
    for (const [k, cd] of this._auraCooldowns.entries()) {
      if (cd - stepDt <= 0) this._auraCooldowns.delete(k);
      else this._auraCooldowns.set(k, cd - stepDt);
    }
    for (const [k, cd] of this._dashCooldowns.entries()) {
      if (cd - stepDt <= 0) this._dashCooldowns.delete(k);
      else this._dashCooldowns.set(k, cd - stepDt);
    }
    if (Array.isArray(context.collectibles)) {
      for (let c = 0; c < context.collectibles.length; c++) {
        const item = context.collectibles[c];
        if (item) {
          item.magnetOwnerId = null;
        }
      }
    }

    for (let i = 0; i < vehicles.length; i++) {
      const veh = vehicles[i];
      const state = getVehicleState(veh);
      if (!state) continue;
      const vid = getVehicleId(veh);

      // 1. Roulette 1.1s spin update with decelerating juicy tick & auto-clear safety
      state.rouletteTickPulse = Math.max(0, (state.rouletteTickPulse || 0) - stepDt * 8.0);
      if (state.eliminated) {
        this._roulettePending.delete(vid);
        this._pendingTaps.delete(vid);
        state.rouletteTimer = 0;
        state.rouletteDisplayItem = null;
        state.rouletteProgress = 0;
        state.rouletteTickPulse = 0;
      } else if (!Number.isFinite(state.rouletteTimer)) {
        this._roulettePending.delete(vid);
        state.rouletteTimer = 0;
        state.rouletteDisplayItem = null;
        state.rouletteProgress = 0;
      } else if (state.rouletteTimer > 0) {
        const pending = this._roulettePending.get(vid);
        if (!pending) {
          // Auto-clear orphaned roulette timer state
          state.rouletteTimer = 0;
          state.rouletteDisplayItem = null;
          state.rouletteProgress = 0;
          state.rouletteTickPulse = 0;
        } else {
          state.rouletteTimer = Math.max(0, state.rouletteTimer - stepDt);
          pending.elapsed += stepDt;
          const progress = clamp(1 - state.rouletteTimer / Math.max(0.1, pending.duration), 0, 1);
          state.rouletteProgress = progress;
          pending.cycleTimer -= stepDt;
          if (pending.cycleTimer <= 0 && state.rouletteTimer > 0) {
            pending.cycleTimer = lerp(0.042, 0.115, progress * progress);
            pending.displayIndex = (pending.displayIndex + 1) % ALL_ITEM_LIST.length;
            state.rouletteDisplayItem = ALL_ITEM_LIST[pending.displayIndex];
            state.rouletteTickPulse = 1.0;
            this.events?.emit?.('item:roulette_tick', {
              vehicleId: vid,
              displayItem: state.rouletteDisplayItem,
              progress,
            });
          }
          if (state.rouletteTimer <= 0 || pending.elapsed >= pending.duration + 0.15) {
            this.giveItem(veh, pending.targetItem, { instant: true });
          }
        }
      }

      // 2. Active item timers
      state.shieldTimer = Math.max(0, (state.shieldTimer || 0) - stepDt);
      state.shieldWarning = state.shieldTimer > 0 && state.shieldTimer <= 2.2;
      state.invulnTimer = Math.max(0, (state.invulnTimer || 0) - stepDt);
      state.northStarTimer = Math.max(0, (state.northStarTimer || 0) - stepDt);
      state.magnetTimer = Math.max(0, (state.magnetTimer || 0) - stepDt);
      state.rocketTimer = Math.max(0, (state.rocketTimer || 0) - stepDt);
      if (context.tickStatusTimers || typeof veh?.step !== 'function') {
        state.spinOutTimer = Math.max(0, (state.spinOutTimer || 0) - stepDt);
        state.spinOutGraceTimer = Math.max(0, (state.spinOutGraceTimer || 0) - stepDt);
      }
      if (context.tickStatusTimers) {
        state.frozenTimer = Math.max(0, (state.frozenTimer || 0) - stepDt);
        state.empTimer = Math.max(0, (state.empTimer || 0) - stepDt);
      }

      // 3. Process player / AI input
      const input = inputsById instanceof Map ? inputsById.get(vid) : inputsById?.[vid];
      if (input && !state.eliminated && (state.rouletteTimer || 0) <= 0) {
        const held = state.heldItem;
        const isHoldable = held && HOLDABLE_SET.has(held);

        if (input.itemHold && isHoldable) {
          this._pendingTaps.delete(vid);
          state.trailingItem = held;
        } else if (state.trailingItem && !input.itemHold) {
          // Released bumper hold (and wasn't consumed by absorbing a hit)
          const releasedItem = state.trailingItem;
          state.trailingItem = null;
          if (state.heldItem === releasedItem) {
            this.useItem(
              veh,
              {
                ...input,
                _dropBehind: releasedItem === ITEM_IDS.EGGNOG_SLICK,
              },
              vehicles,
              context
            );
          }
        } else if (input.itemPress && held) {
          if (held === ITEM_IDS.REINDEER_DASH && (this._dashCooldowns.get(vid) || 0) > 0) {
            // Brief anti-mash cooldown prevents draining all 3 Reindeer Dash charges simultaneously
          } else if (input.rearView || !isHoldable || this.tapHoldDelay <= 0) {
            this.useItem(veh, input, vehicles, context);
          } else {
            this._pendingTaps.set(vid, {
              timer: this.tapHoldDelay,
              input: { ...input },
            });
          }
        }

        // Resolve pending tap-vs-hold disambiguation (fire immediately when button released!)
        const pendingTap = this._pendingTaps.get(vid);
        if (pendingTap) {
          if (input.itemHold && isHoldable) {
            this._pendingTaps.delete(vid);
            state.trailingItem = state.heldItem;
          } else {
            const releasedQuickTap = input.itemDown !== true && !input.itemHold;
            pendingTap.timer -= stepDt;
            if (releasedQuickTap || pendingTap.timer <= 0) {
              this._pendingTaps.delete(vid);
              if (state.heldItem) {
                this.useItem(veh, pendingTap.input, vehicles, context);
              }
            }
          }
        }
      }

      // 4. Sleigh Magnet tether against external collectibles (track coins/presents/crown)
      if (!state.eliminated && (state.magnetTimer || 0) > 0 && Array.isArray(context.collectibles)) {
        const range = ITEM_DEFS[ITEM_IDS.SLEIGH_MAGNET].range;
        const leadX = (state.velocity?.x || 0) * 0.14;
        const leadZ = (state.velocity?.z || 0) * 0.14;
        for (let c = 0; c < context.collectibles.length; c++) {
          const item = context.collectibles[c];
          if (!item || item.collected || item.active === false || !item.position) continue;
          if ((item.pickupCooldown || 0) > 0 || (item.graceTimer || 0) > 0) continue;
          const d = dist3(item.position, state.position);
          if (d <= range && d > 0.5) {
            const pullDir = normalizeTo(
              { x: 0, y: 0, z: 0 },
              {
                x: state.position.x + leadX - item.position.x,
                y: state.position.y + 0.55 - item.position.y,
                z: state.position.z + leadZ - item.position.z,
              }
            );
            const pullRatio = clamp(1 - d / range, 0, 1);
            const targetSpeed = clamp(24 + pullRatio * 24, 22, 48);
            const blend = 1 - Math.exp(-15 * stepDt);
            if (!item._magnetVel) item._magnetVel = { x: 0, y: 0, z: 0 };
            item._magnetVel.x = lerp(item._magnetVel.x, pullDir.x * targetSpeed, blend);
            item._magnetVel.y = lerp(item._magnetVel.y, pullDir.y * targetSpeed, blend);
            item._magnetVel.z = lerp(item._magnetVel.z, pullDir.z * targetSpeed, blend);
            item.position.x += item._magnetVel.x * stepDt;
            item.position.y += item._magnetVel.y * stepDt;
            item.position.z += item._magnetVel.z * stepDt;
            item.magnetOwnerId = vid;
          } else if (item.magnetOwnerId === vid) {
            item.magnetOwnerId = null;
            item._magnetVel = null;
          }
        }
      }

      // 5. Rear-threat indicator
      state.rearThreat = this.hasRearThreat(veh, vehicles);
    }

    if (Array.isArray(context.collectibles)) {
      for (let c = 0; c < context.collectibles.length; c++) {
        const item = context.collectibles[c];
        if (item && !item.magnetOwnerId) {
          item._magnetVel = null;
        }
      }
    }

    const deferModeRules = context.deferModeRules ?? this.deferModeRules;

    // 6. Active melee/aura collisions (North Star Rush KO, Zipper Rocket Heavy Ram, Ornament Shield melee)
    this._stepAuraContacts(vehicles, modeId, deferModeRules);

    // 7. Delegate to ProjectileManager & HazardManager
    this.projectiles.step(stepDt, vehicles, {
      track,
      arena,
      modeId,
      reverse: Boolean(context.reverse),
      events: this.events,
      hazards: this.hazards,
      collectibles: context.collectibles,
      deferModeRules,
    });
    const collectedDrops = this.hazards.step(stepDt, vehicles, {
      track,
      arena,
      modeId,
      events: this.events,
      spawnArenaHazards: context.spawnArenaHazards,
      skipStatusTimers: true,
      deferModeRules,
    });

    // 8. Sync Babylon visuals when running with a scene
    if (this.scene) {
      this._syncVisuals(vehicles, stepDt, context);
    }

    return collectedDrops;
  }

  _stepAuraContacts(vehicles, modeId, deferModeRules = this.deferModeRules) {
    for (let i = 0; i < vehicles.length; i++) {
      const aVeh = vehicles[i];
      const a = getVehicleState(aVeh);
      if (!a || a.eliminated || !a.position) continue;

      const hasNorthStar = (a.northStarTimer || 0) > 0;
      const hasRocket = (a.rocketTimer || 0) > 0;
      if (!hasNorthStar && !hasRocket) continue;

      for (let j = 0; j < vehicles.length; j++) {
        if (i === j) continue;
        const bVeh = vehicles[j];
        const b = getVehicleState(bVeh);
        if (!b || b.eliminated || !b.position) continue;
        if (dist3(a.position, b.position) > 3.8) continue;

        const key = `${a.id}->${b.id}`;
        if (this._auraCooldowns.has(key)) continue;
        this._auraCooldowns.set(key, 0.9);

        const push = normalizeTo(
          { x: 0, y: 0, z: 1 },
          { x: b.position.x - a.position.x, y: 0, z: b.position.z - a.position.z }
        );

        if (hasNorthStar) {
          resolveCombatHit(
            bVeh,
            {
              type: ITEM_IDS.NORTH_STAR_RUSH,
              attackerId: a.id,
              instantKO: BATTLE_MODES.has(modeId),
              spinOutDuration: 1.5,
              velocityDelta: { x: push.x * 14, y: 9.0, z: push.z * 14 },
              point: { ...b.position },
            },
            { events: this.events, modeId, hazards: this.hazards, attackerVehicle: aVeh, deferModeRules }
          );
        } else if (hasRocket) {
          resolveCombatHit(
            bVeh,
            {
              type: ITEM_IDS.ZIPPER_ROCKET,
              attackerId: a.id,
              spinOutDuration: 1.1,
              velocityDelta: { x: push.x * 10, y: 5.5, z: push.z * 10 },
              point: { ...b.position },
            },
            { events: this.events, modeId, hazards: this.hazards, attackerVehicle: aVeh, deferModeRules }
          );
        }
      }
    }
  }

  _syncVisuals(vehicles, stepDt = FIXED_DT, context = {}) {
    this._visualTime += stepDt;
    const activeIds = new Set();
    let tetherCursor = 0;

    for (let i = 0; i < vehicles.length; i++) {
      const vs = getVehicleState(vehicles[i]);
      if (!vs || !vs.position) continue;
      const id = vs.id;
      activeIds.add(id);

      // Shield bubble with automatic expiry pulse warning (< 2.2s)
      let shieldMesh = this._shieldMeshes.get(id);
      if ((vs.shieldTimer || 0) > 0 && !vs.eliminated) {
        if (!shieldMesh) {
          shieldMesh = MeshBuilder.CreateSphere(`shield-${id}`, { diameter: 4.4, segments: 12 }, this.scene);
          shieldMesh.material = this._mats.shield;
          shieldMesh.isPickable = false;
          if (this._visualRoot) shieldMesh.parent = this._visualRoot;
          this._shieldMeshes.set(id, shieldMesh);
        }
        shieldMesh.position.set(vs.position.x, vs.position.y + 0.6, vs.position.z);
        if (vs.shieldTimer <= 2.2) {
          const urgency = 1 - clamp(vs.shieldTimer / 2.2, 0, 1);
          const freq = lerp(11, 26, urgency);
          const wave = Math.sin(this._visualTime * freq);
          const pulseScale = 1 + wave * lerp(0.04, 0.1, urgency);
          shieldMesh.scaling.set(pulseScale, pulseScale, pulseScale);
          shieldMesh.material = wave > 0 ? this._mats.shieldWarn : this._mats.shield;
          shieldMesh.visibility = 0.55 + 0.45 * (wave * 0.5 + 0.5);
        } else {
          const breath = 1 + Math.sin(this._visualTime * 4.2) * 0.025;
          shieldMesh.scaling.set(breath, breath, breath);
          shieldMesh.material = this._mats.shield;
          shieldMesh.visibility = 1.0;
        }
        shieldMesh.setEnabled?.(true);
      } else if (shieldMesh) {
        shieldMesh.setEnabled?.(false);
      }

      // Freeze Ray Ice Cube
      let iceMesh = this._iceMeshes.get(id);
      if ((vs.frozenTimer || 0) > 0 && !vs.eliminated) {
        if (!iceMesh) {
          iceMesh = MeshBuilder.CreateBox(`ice-${id}`, { width: 2.3, height: 1.5, depth: 3.8 }, this.scene);
          iceMesh.material = this._mats.ice;
          iceMesh.isPickable = false;
          if (this._visualRoot) iceMesh.parent = this._visualRoot;
          this._iceMeshes.set(id, iceMesh);
        }
        const fwd = normalizeTo({ x: 0, y: 0, z: 1 }, vs.forward || { x: 0, y: 0, z: 1 });
        iceMesh.position.set(vs.position.x, vs.position.y + 0.7, vs.position.z);
        iceMesh.rotation.y = Math.atan2(fwd.x, fwd.z);
        iceMesh.setEnabled?.(true);
      } else if (iceMesh) {
        iceMesh.setEnabled?.(false);
      }

      // Trailing Bumper Item (smooth bumper-aligned positioning + per-item look)
      let trailMesh = this._trailMeshes.get(id);
      if (vs.trailingItem && !vs.eliminated) {
        const justCreated = !trailMesh;
        if (!trailMesh) {
          trailMesh = MeshBuilder.CreateSphere(`trail-${id}`, { diameter: 0.92, segments: 10 }, this.scene);
          trailMesh.material = this._mats.trail;
          trailMesh.isPickable = false;
          if (this._visualRoot) trailMesh.parent = this._visualRoot;
          this._trailMeshes.set(id, trailMesh);
        }
        const fwd = normalizeTo({ x: 0, y: 0, z: 1 }, vs.forward || { x: 0, y: 0, z: 1 });
        const up = normalizeTo({ x: 0, y: 1, z: 0 }, vs.up || { x: 0, y: 1, z: 0 });
        const bob = Math.sin(this._visualTime * 6.5) * 0.06;
        const targetX = vs.position.x - fwd.x * 2.35 + up.x * (0.55 + bob);
        const targetY = vs.position.y - fwd.y * 2.35 + up.y * (0.55 + bob);
        const targetZ = vs.position.z - fwd.z * 2.35 + up.z * (0.55 + bob);

        if (justCreated || !trailMesh.isEnabled?.()) {
          trailMesh.position.set(targetX, targetY, targetZ);
        } else {
          const smooth = 1 - Math.exp(-22 * stepDt);
          trailMesh.position.set(
            lerp(trailMesh.position.x, targetX, smooth),
            lerp(trailMesh.position.y, targetY, smooth),
            lerp(trailMesh.position.z, targetZ, smooth)
          );
        }
        trailMesh.rotation.y += stepDt * 3.4;

        if (vs.trailingItem === ITEM_IDS.EGGNOG_SLICK) {
          trailMesh.material = this._mats.trailSlick;
          trailMesh.scaling.set(1.15, 0.52, 1.15);
        } else if (vs.trailingItem === ITEM_IDS.ORNAMENT_SHIELD) {
          trailMesh.material = this._mats.trailShield;
          trailMesh.scaling.set(1.05, 1.05, 1.05);
        } else {
          trailMesh.material = this._mats.trail;
          trailMesh.scaling.set(0.88, 0.88, 1.28);
        }
        trailMesh.setEnabled?.(true);
      } else if (trailMesh) {
        trailMesh.setEnabled?.(false);
      }

      // Sleigh Magnet visual energy tether beams to pulled drops/collectibles
      if ((vs.magnetTimer || 0) > 0 && !vs.eliminated) {
        const anchorX = vs.position.x;
        const anchorY = vs.position.y + 1.1;
        const anchorZ = vs.position.z;
        let drawnForCar = 0;

        const drawBeamTo = (targetPos) => {
          if (!targetPos || drawnForCar >= 4) return;
          const dx = targetPos.x - anchorX;
          const dy = targetPos.y - anchorY;
          const dz = targetPos.z - anchorZ;
          const dist = Math.hypot(dx, dy, dz);
          if (dist < 0.3 || dist > 23.0) return;

          let beam = this._tetherMeshes[tetherCursor];
          if (!beam) {
            beam = MeshBuilder.CreateCylinder(
              `magnet-tether-${tetherCursor}`,
              { diameter: 0.14, height: 1.0, tessellation: 6 },
              this.scene
            );
            beam.material = this._mats.tether;
            beam.isPickable = false;
            if (this._visualRoot) beam.parent = this._visualRoot;
            this._tetherMeshes.push(beam);
          }
          tetherCursor++;
          drawnForCar++;

          const pulse = 0.85 + Math.sin(this._visualTime * 18 + tetherCursor) * 0.25;
          beam.position.set(anchorX + dx * 0.5, anchorY + dy * 0.5, anchorZ + dz * 0.5);
          beam.scaling.set(pulse, dist, pulse);
          const horiz = Math.hypot(dx, dz);
          beam.rotation.set(Math.atan2(horiz, dy), Math.atan2(dx, dz), 0);
          beam.setEnabled?.(true);
        };

        const drops = this.hazards?.drops || [];
        for (let d = 0; d < drops.length && drawnForCar < 4; d++) {
          const drop = drops[d];
          if (drop && !drop.collected && drop.magnetOwnerId === id) {
            drawBeamTo(drop.position);
          }
        }
        const collectibles = context.collectibles || [];
        for (let c = 0; c < collectibles.length && drawnForCar < 4; c++) {
          const item = collectibles[c];
          if (item && !item.collected && item.magnetOwnerId === id) {
            drawBeamTo(item.position);
          }
        }
      }

      // North Star Rush Golden Orbit Ring
      let nsMesh = this._northStarMeshes.get(id);
      if ((vs.northStarTimer || 0) > 0 && !vs.eliminated) {
        if (!nsMesh) {
          nsMesh = MeshBuilder.CreateTorus(`northstar-${id}`, { diameter: 3.9, thickness: 0.24, tessellation: 18 }, this.scene);
          nsMesh.material = this._mats.northStarAura;
          nsMesh.isPickable = false;
          if (this._visualRoot) nsMesh.parent = this._visualRoot;
          this._northStarMeshes.set(id, nsMesh);
        }
        nsMesh.position.set(vs.position.x, vs.position.y + 0.72, vs.position.z);
        nsMesh.rotation.y = this._visualTime * 5.4;
        const sc = 1 + Math.sin(this._visualTime * 12) * 0.08;
        nsMesh.scaling.set(sc, sc, sc);
        nsMesh.setEnabled?.(true);
      } else if (nsMesh) {
        nsMesh.setEnabled?.(false);
      }

      // Zipper Rocket Rear Afterburner Ring
      let rkMesh = this._rocketMeshes.get(id);
      if ((vs.rocketTimer || 0) > 0 && !vs.eliminated) {
        if (!rkMesh) {
          rkMesh = MeshBuilder.CreateCylinder(`rocket-${id}`, { diameterTop: 0.35, diameterBottom: 1.4, height: 2.2, tessellation: 10 }, this.scene);
          rkMesh.material = this._mats.rocketFlame;
          rkMesh.isPickable = false;
          if (this._visualRoot) rkMesh.parent = this._visualRoot;
          this._rocketMeshes.set(id, rkMesh);
        }
        const fwd = normalizeTo({ x: 0, y: 0, z: 1 }, vs.forward || { x: 0, y: 0, z: 1 });
        rkMesh.position.set(vs.position.x - fwd.x * 2.4, vs.position.y + 0.55, vs.position.z - fwd.z * 2.4);
        rkMesh.rotation.y = Math.atan2(fwd.x, fwd.z);
        rkMesh.rotation.x = -Math.PI * 0.5;
        const fScale = 0.85 + Math.sin(this._visualTime * 28) * 0.25;
        rkMesh.scaling.set(1, fScale, 1);
        rkMesh.setEnabled?.(true);
      } else if (rkMesh) {
        rkMesh.setEnabled?.(false);
      }

      // EMP Incoming / Shock Ring
      let empMesh = this._empMeshes.get(id);
      const hasEmp = (vs.empWarningTimer || 0) > 0 || (vs.empTimer || 0) > 0;
      if (hasEmp && !vs.eliminated) {
        if (!empMesh) {
          empMesh = MeshBuilder.CreateTorus(`emp-${id}`, { diameter: 3.4, thickness: 0.16, tessellation: 16 }, this.scene);
          empMesh.material = this._mats.empRing;
          empMesh.isPickable = false;
          if (this._visualRoot) empMesh.parent = this._visualRoot;
          this._empMeshes.set(id, empMesh);
        }
        empMesh.position.set(vs.position.x, vs.position.y + 1.05 + Math.sin(this._visualTime * 16) * 0.22, vs.position.z);
        empMesh.rotation.y = -this._visualTime * 7.5;
        empMesh.rotation.z = Math.sin(this._visualTime * 9) * 0.28;
        empMesh.setEnabled?.(true);
      } else if (empMesh) {
        empMesh.setEnabled?.(false);
      }
    }

    for (let t = tetherCursor; t < this._tetherMeshes.length; t++) {
      this._tetherMeshes[t]?.setEnabled?.(false);
    }

    const disableMissing = (map) => {
      for (const [id, mesh] of map.entries()) {
        if (!activeIds.has(id)) mesh?.setEnabled?.(false);
      }
    };
    disableMissing(this._shieldMeshes);
    disableMissing(this._iceMeshes);
    disableMissing(this._trailMeshes);
    disableMissing(this._northStarMeshes);
    disableMissing(this._rocketMeshes);
    disableMissing(this._empMeshes);
  }

  clear() {
    this._roulettePending.clear();
    this._pendingTaps.clear();
    this._auraCooldowns.clear();
    this._dashCooldowns.clear();
    for (const m of this._shieldMeshes.values()) m?.setEnabled?.(false);
    for (const m of this._iceMeshes.values()) m?.setEnabled?.(false);
    for (const m of this._trailMeshes.values()) m?.setEnabled?.(false);
    for (const m of this._northStarMeshes.values()) m?.setEnabled?.(false);
    for (const m of this._rocketMeshes.values()) m?.setEnabled?.(false);
    for (const m of this._empMeshes.values()) m?.setEnabled?.(false);
    for (const m of this._tetherMeshes) m?.setEnabled?.(false);
    this.projectiles.clear();
    this.hazards.clear();
  }

  dispose() {
    this.clear();
    this.projectiles.dispose();
    this.hazards.dispose();
    for (const m of this._shieldMeshes.values()) m?.dispose?.();
    for (const m of this._iceMeshes.values()) m?.dispose?.();
    for (const m of this._trailMeshes.values()) m?.dispose?.();
    for (const m of this._northStarMeshes.values()) m?.dispose?.();
    for (const m of this._rocketMeshes.values()) m?.dispose?.();
    for (const m of this._empMeshes.values()) m?.dispose?.();
    for (const m of this._tetherMeshes) m?.dispose?.();
    this._shieldMeshes.clear();
    this._iceMeshes.clear();
    this._trailMeshes.clear();
    this._northStarMeshes.clear();
    this._rocketMeshes.clear();
    this._empMeshes.clear();
    this._tetherMeshes.length = 0;
    if (this._mats) {
      for (const m of Object.values(this._mats)) m?.dispose?.();
      this._mats = null;
    }
    if (this._visualRoot) {
      this._visualRoot.dispose();
      this._visualRoot = null;
    }
  }
}
