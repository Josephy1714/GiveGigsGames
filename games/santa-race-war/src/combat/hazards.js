import {
  Color3,
  MeshBuilder,
  PBRMaterial,
  StandardMaterial,
  TransformNode,
} from '../../vendor/babylon.js';
import { FIXED_DT, MODE_IDS } from '../contracts.js';
import { EVENT_TYPES } from '../core/events.js';
import { clamp, damp, dist3, lerp, normalizeTo } from '../core/math.js';
import { getDriverModifiers } from '../data/drivers.js';

/**
 * Unwrap a VehicleController or plain vehicle state object into its mutable state.
 * @param {any} vehicle
 */
export function getVehicleState(vehicle) {
  if (!vehicle) return null;
  if (typeof vehicle.getState === 'function') return vehicle.getState();
  return vehicle.state ?? vehicle;
}

/**
 * Resolve a stable string id for a vehicle or state object.
 * @param {any} vehicle
 */
export function getVehicleId(vehicle) {
  const s = getVehicleState(vehicle);
  return String(s?.id ?? vehicle?.id ?? '');
}

/**
 * Apply a world-space impulse to a VehicleController (with Havok) or directly
 * update velocity on a headless/Node vehicle state.
 * @param {any} vehicle
 * @param {{x:number,y:number,z:number}} impulse
 */
export function applyVehicleImpulse(vehicle, impulse) {
  const state = getVehicleState(vehicle);
  if (!state || !impulse) return;
  const hasBody = Boolean(vehicle?.aggregate?.body);
  if (hasBody && typeof vehicle.applyImpulse === 'function') {
    vehicle.applyImpulse(impulse);
    return;
  }
  const mass = Math.max(1, state.mass ?? vehicle?.mass ?? 650);
  if (!state.velocity) state.velocity = { x: 0, y: 0, z: 0 };
  state.velocity.x += (impulse.x || 0) / mass;
  state.velocity.y += (impulse.y || 0) / mass;
  state.velocity.z += (impulse.z || 0) / mass;
}

/**
 * Apply an instantaneous delta-velocity (m/s) to a vehicle.
 * @param {any} vehicle
 * @param {{x:number,y:number,z:number}} dv
 */
export function applyVehicleVelocityDelta(vehicle, dv) {
  const state = getVehicleState(vehicle);
  if (!state || !dv) return;
  const mass = Math.max(1, state.mass ?? vehicle?.mass ?? 650);
  applyVehicleImpulse(vehicle, {
    x: (dv.x || 0) * mass,
    y: (dv.y || 0) * mass,
    z: (dv.z || 0) * mass,
  });
}

/**
 * Apply or extend a temporary speed boost on a VehicleController or headless state.
 * @param {any} vehicle
 * @param {number} duration
 * @param {number} [mult=1.25]
 */
export function applyVehicleBoost(vehicle, duration, mult = 1.25) {
  const state = getVehicleState(vehicle);
  if (!state || duration <= 0) return;
  if (typeof vehicle?.applyBoost === 'function') {
    vehicle.applyBoost(duration, mult);
  }
  state.boostTimer = Math.max(state.boostTimer || 0, duration);
  state.boostMult = Math.max(state.boostMult || 1, mult);
}

/**
 * Query approximate ground height at world (x, z) from a TrackSpline or Arena.
 * @param {{x:number,y?:number,z:number}} pos
 * @param {any} [track]
 * @param {any} [arena]
 */
export function querySurfaceHeight(pos, track = null, arena = null) {
  if (arena && typeof arena.getGroundHeightAt === 'function') {
    const arenaRadius = Number.isFinite(arena.radius) ? arena.radius : 74;
    if (!track || Math.hypot(pos?.x || 0, pos?.z || 0) <= arenaRadius + 6) {
      const refY = Number.isFinite(pos?.y) ? pos.y : null;
      return arena.getGroundHeightAt(pos.x, pos.z, refY);
    }
  }
  if (track) {
    const hasRefY = Number.isFinite(pos?.y);
    let bestProj = null;
    let bestScore = Infinity;
    let bestHorizDist = Infinity;

    const consider = (proj) => {
      if (!proj || !proj.pos) return;
      const hDist = Math.hypot(pos.x - proj.pos.x, pos.z - proj.pos.z);
      const bankOffsetY = (proj.binormal?.y || 0) * (proj.lateralOffset || 0);
      const surfY = proj.pos.y + bankOffsetY;
      const dy = hasRefY ? Math.abs(pos.y - surfY) : 0;
      const score = hDist + dy * 1.35;
      if (score < bestScore) {
        bestScore = score;
        bestProj = proj;
        bestHorizDist = hDist;
      }
    };

    if (typeof track.projectPoint === 'function') {
      consider(track.projectPoint(pos));
    }

    if (typeof track.getAllBranches === 'function' && typeof track.projectToBranch === 'function') {
      const branches = track.getAllBranches();
      for (let i = 0; i < branches.length; i++) {
        const bp = track.projectToBranch(branches[i].id, pos);
        if (!bp || !bp.pos) continue;
        const bDist = Math.hypot(pos.x - bp.pos.x, pos.z - bp.pos.z);
        if (bDist <= (bp.halfWidth || 7) + 4.0) {
          consider(bp);
        }
      }
    }

    if (bestProj && bestProj.pos) {
      const hw = bestProj.halfWidth || 10;
      const surfY = bestProj.pos.y + (bestProj.binormal?.y || 0) * (bestProj.lateralOffset || 0);
      if (bestHorizDist <= hw + 6.5) {
        return surfY;
      }
    }
    if (typeof track.heightAt === 'function') {
      return track.heightAt(pos.x, pos.z);
    }
    if (bestProj && bestProj.pos) {
      return bestProj.pos.y + (bestProj.binormal?.y || 0) * (bestProj.lateralOffset || 0);
    }
  }
  return arena?.floorY ?? 0;
}

/**
 * Clamp and reflect a moving point against circular or regular polygonal arena bounds.
 * @param {{x:number,y?:number,z:number}} pos
 * @param {{x:number,y?:number,z:number}} vel
 * @param {any} arena
 * @param {number} [fallbackRadius=0]
 * @param {number} [margin=0.5]
 * @param {number} [restitution=0.7]
 */
export function clampPointToArena(pos, vel, arena = null, fallbackRadius = 0, margin = 0.5, restitution = 0.7) {
  const baseRadius = arena?.radius || fallbackRadius || 0;
  if (!pos || baseRadius <= 2) return false;

  const r = Math.hypot(pos.x, pos.z);
  if (r <= 1e-4) return false;

  let maxR = baseRadius;
  if (typeof arena?.getMaxRadiusAt === 'function') {
    maxR = arena.getMaxRadiusAt(pos.x, pos.z);
  } else if (arena?.sides === 8) {
    const sectorAngle = Math.PI / 4;
    const halfSector = Math.PI / 8;
    const a = Math.atan2(pos.z, pos.x);
    const local = (((a - halfSector) % sectorAngle) + sectorAngle) % sectorAngle - halfSector;
    maxR = (baseRadius * Math.cos(halfSector)) / Math.max(0.5, Math.cos(local));
  }

  const limit = Math.max(2, maxR - margin);
  if (r > limit) {
    const nx = pos.x / r;
    const nz = pos.z / r;
    pos.x = nx * limit;
    pos.z = nz * limit;
    if (vel) {
      const vn = (vel.x || 0) * nx + (vel.z || 0) * nz;
      if (vn > 0) {
        const bounce = 1 + restitution;
        vel.x = (vel.x || 0) - bounce * vn * nx;
        vel.z = (vel.z || 0) - bounce * vn * nz;
      }
    }
    return true;
  }
  return false;
}

/**
 * Pure physics integrator for loose bouncing gift/crown/ornament/coin drops.
 * Supports gravity, ground bounce, horizontal damping, and Sleigh Magnet tethering.
 *
 * @param {Array<object>} drops
 * @param {number} [dt=FIXED_DT]
 * @param {object} [options]
 */
export function stepDroppedPickups(drops, dt = FIXED_DT, options = {}) {
  if (!Array.isArray(drops) || drops.length === 0) return [];
  const stepDt = clamp(dt || FIXED_DT, 0.001, 0.05);
  const gravity = options.gravity ?? 18.0;
  const restitution = options.restitution ?? 0.58;
  const arenaRadius = options.arenaRadius ?? 0;
  const track = options.track ?? null;
  const arena = options.arena ?? null;
  const vehicles = options.vehicles ?? [];
  const magnetRange = options.magnetRange ?? 22.0;
  const collected = [];

  for (let i = drops.length - 1; i >= 0; i--) {
    const drop = drops[i];
    if (!drop || drop.collected) {
      if (drop?.mesh) drop.mesh.dispose();
      drops.splice(i, 1);
      continue;
    }

    drop.age = (drop.age || 0) + stepDt;
    if (drop.graceTimer > 0) {
      drop.graceTimer = Math.max(0, drop.graceTimer - stepDt);
    }
    if (Number.isFinite(drop.maxAge) && drop.age >= drop.maxAge) {
      drop.expired = true;
      continue;
    }

    // Check active Sleigh Magnet pull (22m tether)
    let pulledBy = null;
    let bestMagnetDist = Infinity;
    for (let v = 0; v < vehicles.length; v++) {
      const vs = getVehicleState(vehicles[v]);
      if (!vs || vs.eliminated || !vs.position) continue;
      if ((vs.magnetTimer || 0) <= 0) continue;
      if (drop.graceTimer > 0 && drop.ignoreVehicleId === vs.id) continue;
      const d = dist3(drop.position, vs.position);
      if (d <= magnetRange && d < bestMagnetDist) {
        bestMagnetDist = d;
        pulledBy = vs;
      }
    }

    if (pulledBy) {
      const leadX = (pulledBy.velocity?.x || 0) * 0.14;
      const leadZ = (pulledBy.velocity?.z || 0) * 0.14;
      const dir = normalizeTo(
        { x: 0, y: 0, z: 0 },
        {
          x: pulledBy.position.x + leadX - drop.position.x,
          y: pulledBy.position.y + 0.55 - drop.position.y,
          z: pulledBy.position.z + leadZ - drop.position.z,
        }
      );
      const pullRatio = clamp(1 - bestMagnetDist / magnetRange, 0, 1);
      const targetSpeed = clamp(24 + pullRatio * 24, 22, 48);
      const blend = 1 - Math.exp(-15 * stepDt);
      drop.velocity.x = lerp(drop.velocity.x || 0, dir.x * targetSpeed, blend);
      drop.velocity.y = lerp(drop.velocity.y || 0, dir.y * targetSpeed, blend);
      drop.velocity.z = lerp(drop.velocity.z || 0, dir.z * targetSpeed, blend);
      drop.magnetOwnerId = pulledBy.id;
      drop.magnetPullRatio = pullRatio;
    } else {
      drop.magnetOwnerId = null;
      drop.magnetPullRatio = 0;
      drop.velocity.y -= gravity * stepDt;
    }

    drop.position.x += drop.velocity.x * stepDt;
    drop.position.y += drop.velocity.y * stepDt;
    drop.position.z += drop.velocity.z * stepDt;
    drop.spin = (drop.spin || 0) + stepDt * 3.2;

    // Ground bounce
    const groundY = querySurfaceHeight(drop.position, track, arena) + (drop.radius ?? 0.45);
    if (drop.position.y <= groundY) {
      drop.position.y = groundY;
      if (drop.velocity.y < -1.2) {
        drop.velocity.y = -drop.velocity.y * restitution;
      } else {
        drop.velocity.y = 0;
      }
      const damp = Math.exp(-3.2 * stepDt);
      drop.velocity.x *= damp;
      drop.velocity.z *= damp;
    }

    // Optional arena wall bounce (octagon-aware when arena has 8 sides)
    clampPointToArena(drop.position, drop.velocity, arena, arenaRadius, drop.radius ?? 0.45, 0.7);

    // Vehicle pickup check
    const pickRadius = drop.pickupRadius ?? 2.4;
    for (let v = 0; v < vehicles.length; v++) {
      const veh = vehicles[v];
      const vs = getVehicleState(veh);
      if (!vs || vs.eliminated || !vs.position) continue;
      if (drop.graceTimer > 0 && drop.ignoreVehicleId === vs.id) continue;
      const mods = vs.driverId ? getDriverModifiers(vs.driverId) : null;
      const effectiveRadius = pickRadius * (mods?.pickupRadiusMult ?? 1.0);
      if (dist3(drop.position, vs.position) <= effectiveRadius) {
        drop.collected = true;
        drop.collectorId = vs.id;
        collected.push({ drop, vehicle: veh, state: vs });
        break;
      }
    }
  }

  return collected;
}

/**
 * Default unified combat hit resolver used by HazardManager, ProjectileManager, and CombatManager.
 * Handles invulnerability, Ornament Shield / bumper-hold absorption, Nutcracker -25% stun/ice,
 * battle drops, and KO accounting.
 */
export function resolveCombatHit(targetVehicle, hit = {}, context = {}) {
  const target = getVehicleState(targetVehicle);
  if (!target || target.eliminated) {
    return { hit: false, absorbed: false, reason: 'invalid_target' };
  }

  const events = context.events || null;
  const attackerVehicle = context.attackerVehicle || null;
  const attacker = getVehicleState(attackerVehicle);
  const attackerId = hit.attackerId ?? attacker?.id ?? null;

  // 1. Invulnerability (North Star Rush / Hyper Shunt)
  if ((target.invulnTimer || 0) > 0 || (target.northStarTimer || 0) > 0 || (target.hyperShuntTimer || 0) > 0) {
    return { hit: false, absorbed: false, immune: true, reason: 'invulnerable' };
  }

  // 2. Trailing bumper defense OR active Ornament Shield absorbs 1 hit
  if (!hit.bypassShield) {
    if (target.trailingItem) {
      const absorbedBy = target.trailingItem;
      target.trailingItem = null;
      target.heldItem = null;
      target.invulnTimer = Math.max(target.invulnTimer || 0, 0.55);
      const payload = {
        type: hit.type || 'hazard',
        attackerId,
        targetId: target.id,
        victimId: target.id,
        absorbed: true,
        absorbedBy,
        point: hit.point || { ...target.position },
      };
      events?.emit?.(EVENT_TYPES.VEHICLE_HIT, payload);
      return { hit: true, absorbed: true, absorbedBy };
    }

    if ((target.shieldTimer || 0) > 0) {
      target.shieldTimer = 0;
      target.invulnTimer = Math.max(target.invulnTimer || 0, 0.55);
      const payload = {
        type: hit.type || 'hazard',
        attackerId,
        targetId: target.id,
        victimId: target.id,
        absorbed: true,
        absorbedBy: 'ornament_shield',
        point: hit.point || { ...target.position },
      };
      events?.emit?.(EVENT_TYPES.VEHICLE_HIT, payload);
      return { hit: true, absorbed: true, absorbedBy: 'ornament_shield' };
    }
  }

  const mods = target.driverId ? getDriverModifiers(target.driverId) : { stunDurationMult: 1.0 };
  const stunMult = mods.stunDurationMult ?? 1.0;

  // 3. Apply status effects
  if (hit.freezeDuration > 0) {
    const dur = hit.freezeDuration * stunMult;
    target.frozenTimer = Math.max(target.frozenTimer || 0, dur);
  }
  if (hit.empDuration > 0) {
    target.empTimer = Math.max(target.empTimer || 0, hit.empDuration);
  }
  if (hit.spinOutDuration > 0) {
    const inSpinGrace = (target.spinOutGraceTimer || 0) > 0 && !hit.bypassSpinGrace;
    // Overlapping ground slicks respect spin-out recovery grace completely; weapon hits still deal damage/impulses
    if (inSpinGrace && hit.type === 'eggnog_slick') {
      return {
        hit: false,
        absorbed: false,
        immune: true,
        reason: 'spin_out_grace',
      };
    }
    if (!inSpinGrace) {
      const dur = hit.spinOutDuration * stunMult;
      target.spinOutTimer = Math.max(target.spinOutTimer || 0, dur);
      target.spinOutGraceTimer = Math.max(target.spinOutGraceTimer || 0, dur + 0.85);
      // Damp forward speed & apply lateral/rotational kick
      const speedDamp = hit.speedDamp ?? 0.55;
      if (target.velocity) {
        target.velocity.x *= speedDamp;
        target.velocity.z *= speedDamp;
      }
      const body = targetVehicle?.aggregate?.body;
      if (typeof body?.getLinearVelocity === 'function' && typeof body?.setLinearVelocity === 'function') {
        const v = body.getLinearVelocity();
        if (v) {
          v.x *= speedDamp;
          v.z *= speedDamp;
          body.setLinearVelocity(v);
        }
        if (typeof body.setAngularVelocity === 'function') {
          const av = body.getAngularVelocity?.();
          if (av) {
            av.y += (hit.spinYawRate ?? 7.5);
            body.setAngularVelocity(av);
          }
        }
      }
    }
  }

  if (hit.velocityDelta) {
    applyVehicleVelocityDelta(targetVehicle, hit.velocityDelta);
  } else if (hit.impulse) {
    applyVehicleImpulse(targetVehicle, hit.impulse);
  }

  const modeId = context.modeId || null;
  const hazards = context.hazards || null;
  const deferModeRules = Boolean(context.deferModeRules);
  let koTriggered = false;

  if (!deferModeRules) {
    if (attacker && attacker.id !== target.id) {
      attacker.hits = (attacker.hits || 0) + 1;
    }

    // 4. Standalone battle drops / KO handling (skipped when ModeManager handles VEHICLE_HIT)
    if (modeId === MODE_IDS.ORNAMENT_WAR || hit.dropOrnament) {
      if ((target.ornaments || 0) > 0) {
        target.ornaments = Math.max(0, target.ornaments - 1);
        hazards?.spawnDroppedPickup?.('ornament', target.position, {
          ignoreVehicleId: target.id,
          graceTimer: 0.65,
        });
      }
      if (target.ornaments <= 0 || hit.instantKO) {
        target.eliminated = true;
        koTriggered = true;
      }
    } else if (modeId === MODE_IDS.PRESENT_RUSH && (target.presents || 0) > 0) {
      const dropCount = Math.min(3, Math.ceil(target.presents * 0.35));
      target.presents = Math.max(0, target.presents - dropCount);
      for (let k = 0; k < dropCount; k++) {
        hazards?.spawnDroppedPickup?.('gift', target.position, {
          ignoreVehicleId: target.id,
          graceTimer: 0.6,
        });
      }
    } else if (hit.instantKO) {
      target.eliminated = true;
      koTriggered = true;
    }

    if (target.hasCrown) {
      target.hasCrown = false;
      hazards?.spawnDroppedPickup?.('crown', target.position, {
        ignoreVehicleId: target.id,
        graceTimer: 0.75,
      });
      events?.emit?.(EVENT_TYPES.CROWN_CHANGE, {
        holderId: null,
        previousHolderId: target.id,
      });
    }
  }

  const payload = {
    type: hit.type || 'hazard',
    source: {
      type: hit.type || 'hazard',
      isHeavyRam: false,
      instantKO: Boolean(hit.instantKO),
      bypassShield: Boolean(hit.bypassShield),
      nonDamaging: Boolean(hit.nonDamaging),
      weapon: true,
    },
    attackerId,
    targetId: target.id,
    victimId: target.id,
    absorbed: false,
    frozenTimer: target.frozenTimer || 0,
    empTimer: target.empTimer || 0,
    spinOutTimer: target.spinOutTimer || 0,
    point: hit.point || { ...target.position },
  };
  events?.emit?.(EVENT_TYPES.VEHICLE_HIT, payload);

  if (!deferModeRules && koTriggered) {
    if (attacker && attacker.id !== target.id) {
      attacker.kos = (attacker.kos || 0) + 1;
    }
    events?.emit?.(EVENT_TYPES.KO, {
      attackerId,
      attackerIsPlayer: Boolean(attacker?.isPlayer),
      victimId: target.id,
      victimName: target.driverId || target.id,
      type: hit.type || 'hazard',
    });
  }

  return {
    hit: true,
    absorbed: false,
    ko: koTriggered,
    frozenTimer: target.frozenTimer || 0,
    spinOutTimer: target.spinOutTimer || 0,
    empTimer: target.empTimer || 0,
  };
}

/**
 * Manages track & arena combat hazards:
 * - Eggnog / Black-Ice Slicks (4.5m persistent spin-out hazard)
 * - Falling icicles & bouncing snowballs (arena/cavern environmental hazards)
 * - Loose bouncing gift/crown/ornament/coin drops
 */
export class HazardManager {
  /**
   * @param {any} [scene=null]
   * @param {object} [options]
   */
  constructor(scene = null, options = {}) {
    this.scene = scene || null;
    this.events = options.events || options.eventBus || null;
    this.track = options.track || null;
    this.arena = options.arena || null;
    this.modeId = options.modeId || null;
    this.deferModeRules = Boolean(options.deferModeRules);
    this.hitResolver = options.hitResolver || resolveCombatHit;

    this.slicks = [];
    this.icicles = [];
    this.snowballs = [];
    this.drops = [];

    this._nextId = 1;
    this._seed = options.seed ?? 4242;
    this._envTimer = 0;
    this._root = this.scene ? new TransformNode('hazardsRoot', this.scene) : null;
    this._mats = null;
    if (this.scene) {
      this._initMaterials();
    }
  }

  _rand() {
    this._seed = (Math.imul(this._seed, 1664525) + 1013904223) >>> 0;
    return this._seed / 4294967296;
  }

  _initMaterials() {
    const s = this.scene;
    const slick = new PBRMaterial('hazSlickMat', s);
    slick.albedoColor = new Color3(0.96, 0.86, 0.62);
    slick.emissiveColor = new Color3(0.16, 0.12, 0.05);
    slick.metallic = 0.14;
    slick.roughness = 0.04;
    slick.alpha = 0.88;
    if (slick.clearCoat) {
      slick.clearCoat.isEnabled = true;
      slick.clearCoat.intensity = 1.0;
      slick.clearCoat.roughness = 0.04;
    }

    const icicle = new PBRMaterial('hazIcicleMat', s);
    icicle.albedoColor = new Color3(0.7, 0.92, 1.0);
    icicle.emissiveColor = new Color3(0.12, 0.35, 0.5);
    icicle.metallic = 0.1;
    icicle.roughness = 0.12;
    icicle.alpha = 0.88;

    const warn = new StandardMaterial('hazWarnMat', s);
    warn.diffuseColor = new Color3(1.0, 0.28, 0.28);
    warn.emissiveColor = new Color3(0.9, 0.2, 0.2);
    warn.alpha = 0.55;
    warn.disableLighting = true;

    const snowball = new PBRMaterial('hazSnowballMat', s);
    snowball.albedoColor = new Color3(0.94, 0.97, 1.0);
    snowball.roughness = 0.78;
    snowball.metallic = 0.02;

    const gift = new PBRMaterial('hazGiftMat', s);
    gift.albedoColor = new Color3(0.92, 0.18, 0.28);
    gift.emissiveColor = new Color3(0.25, 0.05, 0.08);
    gift.roughness = 0.35;

    const ornament = new PBRMaterial('hazOrnamentMat', s);
    ornament.albedoColor = new Color3(0.2, 0.82, 0.96);
    ornament.emissiveColor = new Color3(0.12, 0.45, 0.6);
    ornament.metallic = 0.85;
    ornament.roughness = 0.18;

    const crown = new PBRMaterial('hazCrownMat', s);
    crown.albedoColor = new Color3(1.0, 0.84, 0.18);
    crown.emissiveColor = new Color3(0.6, 0.45, 0.08);
    crown.metallic = 0.95;
    crown.roughness = 0.15;

    this._mats = { slick, icicle, warn, snowball, gift, ornament, crown };
  }

  /**
   * Spawn a 4.5m persistent Eggnog / Black-Ice Slick hazard (dropped behind or thrown ahead).
   */
  spawnSlick({
    ownerId = null,
    position = { x: 0, y: 0, z: 0 },
    forward = { x: 0, y: 0, z: 1 },
    velocity = { x: 0, y: 0, z: 0 },
    throwAhead = false,
    radius = 4.5,
    duration = 18.0,
    spinDuration = 1.35,
  } = {}) {
    const id = `slick-${this._nextId++}`;
    const fwd = normalizeTo({ x: 0, y: 0, z: 1 }, forward);
    const startPos = throwAhead
      ? {
          x: position.x + fwd.x * 2.4,
          y: position.y + 1.1,
          z: position.z + fwd.z * 2.4,
        }
      : {
          x: position.x - fwd.x * 2.8,
          y: querySurfaceHeight(
            { x: position.x - fwd.x * 2.8, y: position.y, z: position.z - fwd.z * 2.8 },
            this.track,
            this.arena
          ) + 0.06,
          z: position.z - fwd.z * 2.8,
        };

    const fwdSpeed = Math.hypot(velocity.x || 0, velocity.z || 0);
    const throwHorizSpeed = Math.max(24, fwdSpeed + 18);
    const launchVel = throwAhead
      ? {
          x: fwd.x * throwHorizSpeed,
          y: 7.5,
          z: fwd.z * throwHorizSpeed,
        }
      : { x: 0, y: 0, z: 0 };

    const slick = {
      id,
      type: 'eggnog_slick',
      ownerId,
      ownerCleared: false,
      position: startPos,
      velocity: launchVel,
      settled: !throwAhead,
      settleTime: !throwAhead ? 0 : null,
      radius,
      age: 0,
      duration,
      spinDuration,
      armedDelay: throwAhead ? 0.15 : 0.45,
      victimCooldowns: new Map(),
      mesh: null,
    };

    if (this.scene) {
      const disc = MeshBuilder.CreateCylinder(
        id,
        { diameter: radius * 2, height: 0.07, tessellation: 24 },
        this.scene
      );
      disc.position.set(startPos.x, startPos.y, startPos.z);
      disc.scaling.set(0.55, 1, 0.55);
      disc.material = this._mats.slick;
      disc.isPickable = false;
      if (this._root) disc.parent = this._root;
      slick.mesh = disc;
    }

    this.slicks.push(slick);
    return slick;
  }

  /**
   * Spawn a telegraphed falling icicle environmental hazard.
   */
  spawnFallingIcicle({
    position = { x: 0, y: 0, z: 0 },
    warningTime = 1.1,
    dropHeight = 16,
    fallSpeed = 28,
    radius = 2.8,
    stunDuration = 1.15,
  } = {}) {
    const id = `icicle-${this._nextId++}`;
    const groundY = querySurfaceHeight(position, this.track, this.arena);
    const icicle = {
      id,
      type: 'falling_icicle',
      phase: 'warning',
      groundPos: { x: position.x, y: groundY, z: position.z },
      position: { x: position.x, y: groundY + dropHeight, z: position.z },
      warningTime,
      timer: 0,
      fallSpeed,
      radius,
      stunDuration,
      impacted: false,
      done: false,
      mesh: null,
      warnMesh: null,
    };

    if (this.scene) {
      const cone = MeshBuilder.CreateCylinder(
        id,
        { diameterTop: 1.5, diameterBottom: 0.08, height: 3.4, tessellation: 10 },
        this.scene
      );
      cone.position.set(icicle.position.x, icicle.position.y, icicle.position.z);
      cone.material = this._mats.icicle;
      cone.isPickable = false;
      if (this._root) cone.parent = this._root;
      icicle.mesh = cone;

      const warnRing = MeshBuilder.CreateCylinder(
        `${id}-warn`,
        { diameter: radius * 2, height: 0.06, tessellation: 20 },
        this.scene
      );
      warnRing.position.set(position.x, groundY + 0.08, position.z);
      warnRing.material = this._mats.warn;
      warnRing.isPickable = false;
      if (this._root) warnRing.parent = this._root;
      icicle.warnMesh = warnRing;
    }

    this.icicles.push(icicle);
    return icicle;
  }

  /**
   * Spawn a giant bouncing snowball arena/cavern hazard.
   */
  spawnBouncingSnowball({
    position = { x: 0, y: 3, z: 0 },
    velocity = { x: 12, y: 4, z: 8 },
    radius = 1.65,
    hitRadius = 2.8,
    duration = 12.0,
    restitution = 0.82,
    gravity = 16.0,
  } = {}) {
    const id = `snowball-${this._nextId++}`;
    const ball = {
      id,
      type: 'bouncing_snowball',
      position: { ...position },
      velocity: { ...velocity },
      radius,
      hitRadius,
      age: 0,
      duration,
      restitution,
      gravity,
      victimCooldowns: new Map(),
      mesh: null,
    };

    if (this.scene) {
      const sphere = MeshBuilder.CreateSphere(
        id,
        { diameter: radius * 2, segments: 12 },
        this.scene
      );
      sphere.position.set(position.x, position.y, position.z);
      sphere.material = this._mats.snowball;
      sphere.isPickable = false;
      if (this._root) sphere.parent = this._root;
      ball.mesh = sphere;
    }

    this.snowballs.push(ball);
    return ball;
  }

  /**
   * Spawn a loose bouncing collectible drop ('gift', 'ornament', 'crown', 'coin').
   */
  spawnDroppedPickup(kind = 'gift', origin = { x: 0, y: 1, z: 0 }, options = {}) {
    const id = `drop-${this._nextId++}`;
    const angle = options.angle ?? this._rand() * Math.PI * 2;
    const hSpeed = options.horizontalSpeed ?? (6 + this._rand() * 6);
    const vSpeed = options.verticalSpeed ?? (7 + this._rand() * 4);
    const drop = {
      id,
      kind,
      position: {
        x: (origin?.x ?? 0) + Math.cos(angle) * 0.8,
        y: (origin?.y ?? 0) + 1.0,
        z: (origin?.z ?? 0) + Math.sin(angle) * 0.8,
      },
      velocity: {
        x: Math.cos(angle) * hSpeed,
        y: vSpeed,
        z: Math.sin(angle) * hSpeed,
      },
      radius: kind === 'crown' ? 0.7 : 0.5,
      pickupRadius: options.pickupRadius ?? 2.6,
      graceTimer: options.graceTimer ?? 0.55,
      ignoreVehicleId: options.ignoreVehicleId ?? null,
      age: 0,
      maxAge: kind === 'crown' ? Infinity : (options.maxAge ?? 18.0),
      spin: 0,
      collected: false,
      expired: false,
      mesh: null,
    };

    if (this.scene) {
      let mesh;
      if (kind === 'gift') {
        mesh = MeshBuilder.CreateBox(id, { size: 0.9 }, this.scene);
        mesh.material = this._mats.gift;
      } else if (kind === 'crown') {
        mesh = MeshBuilder.CreateTorus(id, { diameter: 1.3, thickness: 0.28, tessellation: 14 }, this.scene);
        mesh.material = this._mats.crown;
      } else {
        mesh = MeshBuilder.CreateSphere(id, { diameter: 0.9, segments: 10 }, this.scene);
        mesh.material = this._mats.ornament;
      }
      mesh.position.set(drop.position.x, drop.position.y, drop.position.z);
      mesh.isPickable = false;
      if (this._root) mesh.parent = this._root;
      drop.mesh = mesh;
    }

    this.drops.push(drop);
    return drop;
  }

  /**
   * Step all slicks, icicles, bouncing snowballs, and loose drops.
   */
  step(dt = FIXED_DT, vehicles = [], context = {}) {
    const stepDt = clamp(dt || FIXED_DT, 0.001, 0.05);
    const track = context.track ?? this.track;
    const arena = context.arena ?? this.arena;
    const events = context.events ?? this.events;
    const modeId = context.modeId ?? this.modeId;
    const hitFn = context.hitResolver ?? this.hitResolver;

    const deferModeRules = context.deferModeRules ?? this.deferModeRules;

    const hitContext = {
      events,
      modeId,
      hazards: this,
      deferModeRules,
    };

    // Optional periodic arena environmental spawns
    if (context.spawnArenaHazards && arena) {
      this._envTimer += stepDt;
      const interval = context.arenaHazardInterval ?? 5.5;
      if (this._envTimer >= interval) {
        this._envTimer = 0;
        const r = (arena.radius ?? 55) * 0.7 * Math.sqrt(this._rand());
        const a = this._rand() * Math.PI * 2;
        if (this._rand() < 0.65) {
          this.spawnFallingIcicle({ position: { x: Math.cos(a) * r, y: null, z: Math.sin(a) * r } });
        } else {
          this.spawnBouncingSnowball({
            position: { x: Math.cos(a) * r, y: 5, z: Math.sin(a) * r },
            velocity: { x: (this._rand() - 0.5) * 24, y: 4, z: (this._rand() - 0.5) * 24 },
          });
        }
      }
    }

    // Decay spin-out recovery grace timers only when physics controller does not tick them
    for (let v = 0; v < vehicles.length; v++) {
      const veh = vehicles[v];
      if (context.skipStatusTimers || (!context.tickStatusTimers && typeof veh?.step === 'function')) continue;
      const vs = getVehicleState(veh);
      if (vs && (vs.spinOutGraceTimer || 0) > 0) {
        vs.spinOutGraceTimer = Math.max(0, vs.spinOutGraceTimer - stepDt);
      }
    }

    // 1. Eggnog / Black-Ice Slicks
    for (let i = this.slicks.length - 1; i >= 0; i--) {
      const slick = this.slicks[i];
      slick.age += stepDt;

      // Decay per-victim cooldowns
      for (const [vid, cd] of slick.victimCooldowns.entries()) {
        if (cd - stepDt <= 0) slick.victimCooldowns.delete(vid);
        else slick.victimCooldowns.set(vid, cd - stepDt);
      }

      if (!slick.settled) {
        slick.velocity.y -= 22 * stepDt;
        slick.position.x += slick.velocity.x * stepDt;
        slick.position.y += slick.velocity.y * stepDt;
        slick.position.z += slick.velocity.z * stepDt;
        clampPointToArena(slick.position, slick.velocity, arena, arena?.radius ?? 0, slick.radius * 0.5, 0.7);
        const groundY = querySurfaceHeight(slick.position, track, arena) + 0.05;
        if (slick.position.y <= groundY) {
          slick.position.y = groundY;
          slick.velocity.x = 0;
          slick.velocity.y = 0;
          slick.velocity.z = 0;
          slick.settled = true;
          slick.settleTime = slick.age;
        }
      }

      if (slick.mesh) {
        slick.mesh.position.set(slick.position.x, slick.position.y, slick.position.z);
        const sinceSettle = slick.settled ? Math.max(0, slick.age - (slick.settleTime ?? 0)) : 0;
        const spread = slick.settled ? damp(0.55, 1.0, 14, Math.min(sinceSettle, 0.4)) : 0.45;
        const shimmer = 1 + Math.sin(slick.age * 3.4) * 0.02;
        slick.mesh.scaling.set(spread * 1.04 * shimmer, 1, spread * 0.96 * shimmer);
        const remaining = slick.duration - slick.age;
        slick.mesh.visibility = remaining < 1.5 ? clamp(remaining / 1.5, 0.05, 1.0) : 1.0;
      }

      // Trigger spin-out on vehicles entering the 4.5m radius once landed (respecting owner departure & recovery grace)
      if (slick.settled && (slick.settleTime === 0 || slick.age >= slick.armedDelay)) {
        for (let v = 0; v < vehicles.length; v++) {
          const veh = vehicles[v];
          const vs = getVehicleState(veh);
          if (!vs || vs.eliminated || !vs.position) continue;
          const dx = vs.position.x - slick.position.x;
          const dz = vs.position.z - slick.position.z;
          const dy = Math.abs(vs.position.y - slick.position.y);
          const distSq = dx * dx + dz * dz;
          if (vs.id === slick.ownerId) {
            if (!slick.ownerCleared) {
              if (distSq > (slick.radius + 1.0) * (slick.radius + 1.0)) {
                slick.ownerCleared = true;
              }
              if (slick.age < 1.2) continue;
            }
          }
          if (slick.victimCooldowns.has(vs.id)) continue;
          if ((vs.spinOutTimer || 0) > 0 || (vs.spinOutGraceTimer || 0) > 0) continue;

          if (distSq <= slick.radius * slick.radius && dy <= 2.6) {
            slick.victimCooldowns.set(vs.id, 2.2);
            hitFn(
              veh,
              {
                type: 'eggnog_slick',
                attackerId: slick.ownerId,
                spinOutDuration: slick.spinDuration,
                speedDamp: 0.55,
                spinYawRate: 8.5,
                point: { ...slick.position },
              },
              hitContext
            );
          }
        }
      }

      if (slick.age >= slick.duration) {
        if (slick.mesh) slick.mesh.dispose();
        this.slicks.splice(i, 1);
      }
    }

    // 2. Falling Icicles
    for (let i = this.icicles.length - 1; i >= 0; i--) {
      const ic = this.icicles[i];
      ic.timer += stepDt;

      if (ic.phase === 'warning') {
        if (ic.warnMesh) {
          const pulse = 0.85 + Math.sin(ic.timer * 14) * 0.15;
          ic.warnMesh.scaling.set(pulse, 1, pulse);
        }
        if (ic.timer >= ic.warningTime) {
          ic.phase = 'falling';
        }
      } else if (ic.phase === 'falling') {
        ic.position.y -= ic.fallSpeed * stepDt;
        if (ic.mesh) {
          ic.mesh.position.set(ic.position.x, ic.position.y, ic.position.z);
        }
        if (ic.position.y <= ic.groundPos.y + 1.0) {
          ic.phase = 'impact';
          ic.impacted = true;
          for (let v = 0; v < vehicles.length; v++) {
            const veh = vehicles[v];
            const vs = getVehicleState(veh);
            if (!vs || vs.eliminated || !vs.position) continue;
            const d = dist3(vs.position, ic.groundPos);
            if (d <= ic.radius) {
              hitFn(
                veh,
                {
                  type: 'falling_icicle',
                  spinOutDuration: ic.stunDuration,
                  velocityDelta: { x: 0, y: 5.5, z: 0 },
                  point: { ...ic.groundPos },
                },
                hitContext
              );
            }
          }
          ic.done = true;
        }
      }

      if (ic.done) {
        if (ic.mesh) ic.mesh.dispose();
        if (ic.warnMesh) ic.warnMesh.dispose();
        this.icicles.splice(i, 1);
      }
    }

    // 3. Bouncing Snowballs
    const arenaRadius = arena?.radius ?? 0;
    for (let i = this.snowballs.length - 1; i >= 0; i--) {
      const sb = this.snowballs[i];
      sb.age += stepDt;

      for (const [vid, cd] of sb.victimCooldowns.entries()) {
        if (cd - stepDt <= 0) sb.victimCooldowns.delete(vid);
        else sb.victimCooldowns.set(vid, cd - stepDt);
      }

      sb.velocity.y -= sb.gravity * stepDt;
      sb.position.x += sb.velocity.x * stepDt;
      sb.position.y += sb.velocity.y * stepDt;
      sb.position.z += sb.velocity.z * stepDt;

      const floorY = querySurfaceHeight(sb.position, track, arena) + sb.radius;
      if (sb.position.y <= floorY) {
        sb.position.y = floorY;
        sb.velocity.y = Math.max(5.5, Math.abs(sb.velocity.y) * sb.restitution);
      }

      clampPointToArena(sb.position, sb.velocity, arena, arenaRadius, sb.radius, 0.9);

      if (sb.mesh) {
        sb.mesh.position.set(sb.position.x, sb.position.y, sb.position.z);
        sb.mesh.rotation.x += sb.velocity.z * stepDt * 0.6;
        sb.mesh.rotation.z -= sb.velocity.x * stepDt * 0.6;
      }

      for (let v = 0; v < vehicles.length; v++) {
        const veh = vehicles[v];
        const vs = getVehicleState(veh);
        if (!vs || vs.eliminated || !vs.position) continue;
        if (sb.victimCooldowns.has(vs.id)) continue;
        if (dist3(vs.position, sb.position) <= sb.hitRadius) {
          sb.victimCooldowns.set(vs.id, 1.2);
          const pushDir = normalizeTo(
            { x: 0, y: 0, z: 1 },
            {
              x: vs.position.x - sb.position.x,
              y: 0,
              z: vs.position.z - sb.position.z,
            }
          );
          hitFn(
            veh,
            {
              type: 'bouncing_snowball',
              spinOutDuration: 0.9,
              velocityDelta: { x: pushDir.x * 9, y: 6.0, z: pushDir.z * 9 },
              point: { ...sb.position },
            },
            hitContext
          );
        }
      }

      if (sb.age >= sb.duration) {
        if (sb.mesh) sb.mesh.dispose();
        this.snowballs.splice(i, 1);
      }
    }

    // 4. Loose Bouncing Drops (gifts / ornaments / crown / coins)
    const collected = stepDroppedPickups(this.drops, stepDt, {
      track,
      arena,
      arenaRadius,
      vehicles,
    });

    if (!deferModeRules) {
      for (let i = 0; i < collected.length; i++) {
        const { drop, state: collector } = collected[i];
        if (drop.kind === 'ornament') {
          collector.ornaments = (collector.ornaments || 0) + 1;
        } else if (drop.kind === 'gift') {
          collector.presents = (collector.presents || 0) + 1;
          collector.score = (collector.score || 0) + 1;
        } else if (drop.kind === 'coin') {
          collector.coinsCollected = (collector.coinsCollected || 0) + 1;
          collector.coins = clamp((collector.coins || 0) + 1, 0, 10);
        } else if (drop.kind === 'crown') {
          collector.hasCrown = true;
          events?.emit?.(EVENT_TYPES.CROWN_CHANGE, {
            holderId: collector.id,
            previousHolderId: null,
          });
        }
      }
    }

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const drop = this.drops[i];
      if (drop.collected || drop.expired) {
        if (drop.mesh) drop.mesh.dispose();
        this.drops.splice(i, 1);
      } else if (drop.mesh) {
        drop.mesh.position.set(drop.position.x, drop.position.y, drop.position.z);
        drop.mesh.rotation.y = drop.spin;
      }
    }

    return collected;
  }

  clear() {
    for (const s of this.slicks) s.mesh?.dispose?.();
    for (const ic of this.icicles) {
      ic.mesh?.dispose?.();
      ic.warnMesh?.dispose?.();
    }
    for (const sb of this.snowballs) sb.mesh?.dispose?.();
    for (const d of this.drops) d.mesh?.dispose?.();
    this.slicks.length = 0;
    this.icicles.length = 0;
    this.snowballs.length = 0;
    this.drops.length = 0;
    this._envTimer = 0;
  }

  dispose() {
    this.clear();
    if (this._mats) {
      for (const m of Object.values(this._mats)) m?.dispose?.();
      this._mats = null;
    }
    if (this._root) {
      this._root.dispose();
      this._root = null;
    }
  }
}
