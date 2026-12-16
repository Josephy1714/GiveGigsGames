import {
  Color3,
  MeshBuilder,
  PBRMaterial,
  StandardMaterial,
  TransformNode,
} from '../../vendor/babylon.js';
import { FIXED_DT, ITEM_IDS, MODE_IDS } from '../contracts.js';
import { clamp, crossTo, dist3, dot3, lerp, normalizeTo } from '../core/math.js';
import {
  applyVehicleBoost,
  applyVehicleImpulse,
  clampPointToArena,
  getVehicleState,
  querySurfaceHeight,
  resolveCombatHit,
} from './hazards.js';

const BATTLE_MODES = new Set([
  MODE_IDS.ORNAMENT_WAR,
  MODE_IDS.PRESENT_RUSH,
  MODE_IDS.STAR_CROWN,
  MODE_IDS.BLIZZARD_DERBY,
]);

/**
 * Pure 3D proportional-navigation + spline-assisted homing steering helper.
 *
 * @param {{x:number,y:number,z:number}} pos
 * @param {{x:number,y:number,z:number}} vel
 * @param {{x:number,y:number,z:number}|null} targetPos
 * @param {{x:number,y:number,z:number}|object|null} [targetVel]
 * @param {object} [options]
 * @returns {{x:number,y:number,z:number}}
 */
export function computeHomingVelocity(
  pos,
  vel,
  targetPos,
  targetVel = { x: 0, y: 0, z: 0 },
  options = {}
) {
  let tVel = targetVel;
  let opts = options;
  if (
    tVel &&
    typeof tVel === 'object' &&
    tVel.x === undefined &&
    tVel.y === undefined &&
    tVel.z === undefined
  ) {
    opts = tVel;
    tVel = { x: 0, y: 0, z: 0 };
  }

  const speed = Math.max(1, opts.speed ?? (Math.hypot(vel?.x || 0, vel?.y || 0, vel?.z || 0) || 56));
  const dt = clamp(opts.dt ?? FIXED_DT, 0.001, 0.1);
  const maxTurnRate = opts.maxTurnRate ?? 4.8; // rad/s
  const navGain = opts.navGain ?? 3.2;
  const splineTangent = opts.splineTangent || null;
  const splineWeight = opts.splineWeight ?? 0.18;

  const curDir = normalizeTo({ x: 0, y: 0, z: 1 }, vel || { x: 0, y: 0, z: 1 });
  let desiredDir = { ...curDir };

  if (targetPos) {
    const rx = targetPos.x - pos.x;
    const ry = targetPos.y - pos.y;
    const rz = targetPos.z - pos.z;
    const dist = Math.hypot(rx, ry, rz);

    if (dist > 1e-4) {
      const los = { x: rx / dist, y: ry / dist, z: rz / dist };
      const vRel = {
        x: (tVel?.x || 0) - curDir.x * speed,
        y: (tVel?.y || 0) - curDir.y * speed,
        z: (tVel?.z || 0) - curDir.z * speed,
      };
      // Line-of-sight rotation vector omega = (r x vRel) / |r|^2
      const invR2 = 1 / Math.max(dist * dist, 4.0);
      const rCrossV = crossTo({ x: 0, y: 0, z: 0 }, { x: rx, y: ry, z: rz }, vRel);
      const omega = {
        x: rCrossV.x * invR2,
        y: rCrossV.y * invR2,
        z: rCrossV.z * invR2,
      };
      // Proportional Navigation steering acceleration perpendicular to velocity
      const pnAccel = crossTo({ x: 0, y: 0, z: 0 }, omega, curDir);
      const pnMag = Math.hypot(pnAccel.x, pnAccel.y, pnAccel.z);
      if (pnMag > 1.2) {
        const s = 1.2 / pnMag;
        pnAccel.x *= s;
        pnAccel.y *= s;
        pnAccel.z *= s;
      }
      const pnWeight = clamp(navGain * 0.35, 0.2, 1.5);

      desiredDir.x = los.x + pnAccel.x * pnWeight;
      desiredDir.y = los.y + pnAccel.y * pnWeight;
      desiredDir.z = los.z + pnAccel.z * pnWeight;

      if (splineTangent && dist > 18) {
        desiredDir.x += splineTangent.x * splineWeight;
        desiredDir.y += splineTangent.y * splineWeight;
        desiredDir.z += splineTangent.z * splineWeight;
      }
      normalizeTo(desiredDir, desiredDir, los);
    }
  } else if (splineTangent) {
    const tNorm = normalizeTo({ x: 0, y: 0, z: 1 }, splineTangent);
    desiredDir = normalizeTo(
      { x: 0, y: 0, z: 1 },
      {
        x: curDir.x * (1 - splineWeight) + tNorm.x * splineWeight,
        y: curDir.y * (1 - splineWeight) + tNorm.y * splineWeight,
        z: curDir.z * (1 - splineWeight) + tNorm.z * splineWeight,
      },
      curDir
    );
  }

  // Clamp turn angle by maxTurnRate * dt
  const cosTheta = clamp(dot3(curDir, desiredDir), -1, 1);
  const angle = Math.acos(cosTheta);
  const maxStepAngle = maxTurnRate * dt;

  let finalDir = desiredDir;
  if (angle > maxStepAngle && angle > 1e-5) {
    const t = maxStepAngle / angle;
    finalDir = normalizeTo(
      { x: 0, y: 0, z: 1 },
      {
        x: curDir.x + (desiredDir.x - curDir.x) * t,
        y: curDir.y + (desiredDir.y - curDir.y) * t,
        z: curDir.z + (desiredDir.z - curDir.z) * t,
      },
      curDir
    );
  }

  return {
    x: finalDir.x * speed,
    y: finalDir.y * speed,
    z: finalDir.z * speed,
  };
}

function findBestTarget(origin, forward, ownerId, vehicles, { rearAim = false, maxRange = 130, minDot = -0.25 } = {}) {
  const aimDir = rearAim
    ? { x: -forward.x, y: -forward.y, z: -forward.z }
    : forward;
  let best = null;
  let bestScore = Infinity;

  for (let i = 0; i < vehicles.length; i++) {
    const veh = vehicles[i];
    const vs = getVehicleState(veh);
    if (!vs || vs.eliminated || vs.id === ownerId || !vs.position) continue;
    const dx = vs.position.x - origin.x;
    const dy = vs.position.y - origin.y;
    const dz = vs.position.z - origin.z;
    const d = Math.hypot(dx, dy, dz);
    if (d < 1.0 || d > maxRange) continue;
    const dirDot = (dx * aimDir.x + dy * aimDir.y + dz * aimDir.z) / d;
    if (dirDot < minDot) continue;
    // Prefer targets well-aligned in front of aim direction and closer
    const score = d * (1.4 - 0.55 * dirDot);
    if (score < bestScore) {
      bestScore = score;
      best = veh;
    }
  }
  return best;
}

/**
 * Manages active 3D combat projectiles, vortices, shockwaves, telegraphed EMP storms,
 * and Hyper Sleigh Shunt juggernaut tracking.
 */
export class ProjectileManager {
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
    this.hazards = options.hazards || null;
    this.deferModeRules = Boolean(options.deferModeRules);
    this.hitResolver = options.hitResolver || resolveCombatHit;

    this.active = [];
    this.shunts = new Map(); // ownerId -> shunt state
    this._nextId = 1;
    this._root = this.scene ? new TransformNode('projectilesRoot', this.scene) : null;
    this._mats = null;
    if (this.scene) {
      this._initMaterials();
    }
  }

  _initMaterials() {
    const s = this.scene;
    const candy = new PBRMaterial('projCandyMat', s);
    candy.albedoColor = new Color3(0.95, 0.14, 0.24);
    candy.emissiveColor = new Color3(0.35, 0.05, 0.08);
    candy.metallic = 0.25;
    candy.roughness = 0.25;

    const freeze = new PBRMaterial('projFreezeMat', s);
    freeze.albedoColor = new Color3(0.45, 0.92, 1.0);
    freeze.emissiveColor = new Color3(0.18, 0.58, 0.85);
    freeze.metallic = 0.15;
    freeze.roughness = 0.1;

    const twister = new StandardMaterial('projTwisterMat', s);
    twister.diffuseColor = new Color3(0.75, 0.92, 1.0);
    twister.emissiveColor = new Color3(0.28, 0.55, 0.72);
    twister.alpha = 0.42;
    twister.disableLighting = true;

    const quake = new StandardMaterial('projQuakeMat', s);
    quake.diffuseColor = new Color3(0.9, 0.96, 1.0);
    quake.emissiveColor = new Color3(0.45, 0.78, 1.0);
    quake.alpha = 0.55;
    quake.disableLighting = true;

    const shuntAura = new StandardMaterial('projShuntAuraMat', s);
    shuntAura.diffuseColor = new Color3(1.0, 0.58, 0.14);
    shuntAura.emissiveColor = new Color3(1.0, 0.42, 0.08);
    shuntAura.alpha = 0.48;
    shuntAura.disableLighting = true;

    this._mats = { candy, freeze, twister, quake, shuntAura };
  }

  /**
   * 1. Candy-Cane Homing Missile (proportional-nav / spline-assisted 3D homing).
   */
  spawnCandyMissile(owner, options = {}) {
    const ownerState = getVehicleState(owner);
    const ownerId = ownerState?.id ?? options.ownerId ?? null;
    const fwd = normalizeTo({ x: 0, y: 0, z: 1 }, options.forward || ownerState?.forward || { x: 0, y: 0, z: 1 });
    const rearAim = Boolean(options.rearAim);
    const launchDir = rearAim ? { x: -fwd.x, y: -fwd.y, z: -fwd.z } : fwd;
    const origin = options.position || ownerState?.position || { x: 0, y: 0.8, z: 0 };
    const startPos = {
      x: origin.x + launchDir.x * 2.6,
      y: origin.y + 0.7,
      z: origin.z + launchDir.z * 2.6,
    };
    const speed = options.speed ?? 58;
    const vehicles = options.vehicles || [];
    const targetVeh = options.target || (rearAim
      ? findBestTarget(origin, fwd, ownerId, vehicles, { rearAim: true, maxRange: 65, minDot: 0.35 })
      : findBestTarget(origin, fwd, ownerId, vehicles, { rearAim: false, maxRange: 140, minDot: -0.1 }));

    const id = `missile-${this._nextId++}`;
    const proj = {
      id,
      type: ITEM_IDS.CANDY_CANE_MISSILE,
      ownerId,
      ownerVehicle: owner || null,
      targetId: targetVeh ? getVehicleState(targetVeh)?.id : null,
      targetVehicle: targetVeh || null,
      rearAim,
      reverse: Boolean(options.reverse),
      position: startPos,
      velocity: {
        x: launchDir.x * speed,
        y: launchDir.y * speed,
        z: launchDir.z * speed,
      },
      speed,
      hitRadius: options.hitRadius ?? 2.8,
      age: 0,
      duration: options.duration ?? 5.5,
      done: false,
      mesh: null,
    };

    if (this.scene) {
      const m = MeshBuilder.CreateCylinder(
        id,
        { diameterTop: 0.35, diameterBottom: 0.5, height: 1.8, tessellation: 10 },
        this.scene
      );
      m.rotation.x = Math.PI * 0.5;
      m.position.set(startPos.x, startPos.y, startPos.z);
      m.material = this._mats.candy;
      m.isPickable = false;
      if (this._root) m.parent = this._root;
      proj.mesh = m;
    }

    this.active.push(proj);
    return proj;
  }

  /**
   * 2. Freeze Ray 3D frost-lance (encases hit rival in sliding ice cube for 1.6s, -25% Nutcracker).
   */
  spawnFreezeRay(owner, options = {}) {
    const ownerState = getVehicleState(owner);
    const ownerId = ownerState?.id ?? options.ownerId ?? null;
    const fwd = normalizeTo({ x: 0, y: 0, z: 1 }, options.forward || ownerState?.forward || { x: 0, y: 0, z: 1 });
    const rearAim = Boolean(options.rearAim);
    const dir = rearAim ? { x: -fwd.x, y: -fwd.y, z: -fwd.z } : fwd;
    const origin = options.position || ownerState?.position || { x: 0, y: 0.8, z: 0 };
    const startPos = {
      x: origin.x + dir.x * 2.5,
      y: origin.y + 0.75,
      z: origin.z + dir.z * 2.5,
    };
    const speed = options.speed ?? 76;

    const id = `freeze-${this._nextId++}`;
    const proj = {
      id,
      type: ITEM_IDS.FREEZE_RAY,
      ownerId,
      ownerVehicle: owner || null,
      rearAim,
      position: startPos,
      velocity: {
        x: dir.x * speed,
        y: dir.y * speed,
        z: dir.z * speed,
      },
      speed,
      hitRadius: options.hitRadius ?? 2.6,
      freezeDuration: options.freezeDuration ?? 1.6,
      age: 0,
      duration: options.duration ?? 2.0,
      done: false,
      mesh: null,
    };

    if (this.scene) {
      const lance = MeshBuilder.CreateCylinder(
        id,
        { diameterTop: 0.08, diameterBottom: 0.42, height: 2.4, tessellation: 8 },
        this.scene
      );
      lance.rotation.x = Math.PI * 0.5;
      lance.position.set(startPos.x, startPos.y, startPos.z);
      lance.material = this._mats.freeze;
      lance.isPickable = false;
      if (this._root) lance.parent = this._root;
      proj.mesh = lance;
    }

    this.active.push(proj);
    return proj;
  }

  /**
   * 3. Blizzard Twister (10m roaming vortex lifting cars & loose gifts).
   */
  spawnBlizzardTwister(owner, options = {}) {
    const ownerState = getVehicleState(owner);
    const ownerId = ownerState?.id ?? options.ownerId ?? null;
    const fwd = normalizeTo({ x: 0, y: 0, z: 1 }, options.forward || ownerState?.forward || { x: 0, y: 0, z: 1 });
    const rearAim = Boolean(options.rearAim);
    const dir = rearAim ? { x: -fwd.x, y: -fwd.y, z: -fwd.z } : fwd;
    const origin = options.position || ownerState?.position || { x: 0, y: 0, z: 0 };
    const startPos = {
      x: origin.x + dir.x * 5.0,
      y: origin.y,
      z: origin.z + dir.z * 5.0,
    };
    const speed = options.speed ?? 26;
    const track = options.track ?? this.track;
    let travelSign = rearAim ? -1 : 1;
    if (track) {
      const initProj =
        typeof track.projectWithBranches === 'function'
          ? track.projectWithBranches(origin)
          : typeof track.projectPoint === 'function'
            ? track.projectPoint(origin)
            : null;
      if (initProj?.tangent) {
        const d = dot3(dir, initProj.tangent);
        if (Math.abs(d) > 0.05) travelSign = d >= 0 ? 1 : -1;
      }
    }

    const id = `twister-${this._nextId++}`;
    const vortex = {
      id,
      type: ITEM_IDS.BLIZZARD_TWISTER,
      ownerId,
      ownerVehicle: owner || null,
      rearAim,
      travelSign,
      position: startPos,
      velocity: {
        x: dir.x * speed,
        y: 0,
        z: dir.z * speed,
      },
      speed,
      radius: options.radius ?? 10.0,
      age: 0,
      duration: options.duration ?? 7.5,
      victimCooldowns: new Map(),
      done: false,
      mesh: null,
    };

    if (this.scene) {
      const cone = MeshBuilder.CreateCylinder(
        id,
        { diameterTop: 8.5, diameterBottom: 2.2, height: 9.0, tessellation: 16 },
        this.scene
      );
      cone.position.set(startPos.x, startPos.y + 4.5, startPos.z);
      cone.material = this._mats.twister;
      cone.isPickable = false;
      if (this._root) cone.parent = this._root;
      vortex.mesh = cone;
    }

    this.active.push(vortex);
    return vortex;
  }

  /**
   * 4. Snowball Quake (18m expanding ground shockwave launching grounded rivals +9 m/s).
   */
  spawnSnowballQuake(owner, options = {}) {
    const ownerState = getVehicleState(owner);
    const ownerId = ownerState?.id ?? options.ownerId ?? null;
    const origin = options.position || ownerState?.position || { x: 0, y: 0, z: 0 };

    const id = `quake-${this._nextId++}`;
    const quake = {
      id,
      type: ITEM_IDS.SNOWBALL_QUAKE,
      ownerId,
      ownerVehicle: owner || null,
      position: { ...origin },
      currentRadius: 1.5,
      maxRadius: options.maxRadius ?? 18.0,
      launchSpeed: options.launchSpeed ?? 9.0,
      age: 0,
      duration: options.duration ?? 0.55,
      hitIds: new Set(),
      done: false,
      mesh: null,
    };

    if (this.scene) {
      const ring = MeshBuilder.CreateTorus(
        id,
        { diameter: 2.0, thickness: 0.45, tessellation: 24 },
        this.scene
      );
      ring.position.set(origin.x, origin.y + 0.35, origin.z);
      ring.material = this._mats.quake;
      ring.isPickable = false;
      if (this._root) ring.parent = this._root;
      quake.mesh = ring;
    }

    this.active.push(quake);
    return quake;
  }

  /**
   * 5. EMP Aurora Storm (1.4s telegraphed global equalizer slowing unshielded rivals for 3.5s).
   */
  spawnEmpAurora(owner, options = {}) {
    const ownerState = getVehicleState(owner);
    const ownerId = ownerState?.id ?? options.ownerId ?? null;
    const id = `emp-${this._nextId++}`;
    const storm = {
      id,
      type: ITEM_IDS.EMP_AURORA,
      ownerId,
      ownerVehicle: owner || null,
      telegraphDuration: options.telegraphDuration ?? 1.4,
      slowDuration: options.slowDuration ?? 3.5,
      age: 0,
      detonated: false,
      done: false,
    };
    this.active.push(storm);
    return storm;
  }

  /**
   * 6. Hyper Sleigh Shunt (4.0s armored rocket-sled auto-tracking spline or nearest battle rival).
   */
  startHyperShunt(owner, options = {}) {
    const ownerState = getVehicleState(owner);
    if (!ownerState) return null;
    const prevShunt = this.shunts.get(ownerState.id);
    if (prevShunt) {
      prevShunt.auraMesh?.dispose?.();
      this.shunts.delete(ownerState.id);
    }
    const duration = options.duration ?? 4.0;
    const dirSign = options.reverse ? -1 : 1;
    ownerState.hyperShuntTimer = Math.max(ownerState.hyperShuntTimer || 0, duration);
    ownerState.invulnTimer = Math.max(ownerState.invulnTimer || 0, duration);
    ownerState.spinOutTimer = 0;
    ownerState.frozenTimer = 0;
    ownerState.empTimer = 0;
    ownerState.slickTimer = 0;
    applyVehicleBoost(owner, duration, options.speedMult ?? 1.42);

    const shunt = {
      id: `shunt-${this._nextId++}`,
      type: ITEM_IDS.HYPER_SHUNT,
      ownerId: ownerState.id,
      ownerVehicle: owner,
      dirSign,
      age: 0,
      remaining: duration,
      speed: options.speed ?? 58,
      hitRadius: options.hitRadius ?? 3.2,
      smoothedDir: null,
      auraMesh: null,
      victimCooldowns: new Map(),
    };

    if (this.scene) {
      const auraRoot = new TransformNode(shunt.id, this.scene);
      const wake = MeshBuilder.CreateCylinder(
        `${shunt.id}-wake`,
        { diameterTop: 2.2, diameterBottom: 3.4, height: 4.6, tessellation: 14 },
        this.scene
      );
      wake.rotation.x = Math.PI * 0.5;
      wake.material = this._mats.shuntAura;
      wake.isPickable = false;
      wake.parent = auraRoot;

      const ring = MeshBuilder.CreateTorus(
        `${shunt.id}-ring`,
        { diameter: 3.6, thickness: 0.24, tessellation: 18 },
        this.scene
      );
      ring.rotation.x = Math.PI * 0.5;
      ring.position.z = 0.6;
      ring.material = this._mats.shuntAura;
      ring.isPickable = false;
      ring.parent = auraRoot;

      if (this._root) auraRoot.parent = this._root;
      if (ownerState.position) {
        auraRoot.position.set(ownerState.position.x, ownerState.position.y + 0.7, ownerState.position.z);
      }
      shunt.auraMesh = auraRoot;
    }

    this.shunts.set(ownerState.id, shunt);
    return shunt;
  }

  /**
   * Cancel and clean up an active Hyper Shunt (e.g., when a vehicle resets/recovers).
   */
  cancelShunt(vehicleId) {
    const shunt = this.shunts.get(vehicleId);
    if (!shunt) return;
    const vs = getVehicleState(shunt.ownerVehicle);
    if (vs) {
      vs.hyperShuntTimer = 0;
      vs.hyperShuntActive = false;
      vs.hyperShuntDir = null;
    }
    shunt.auraMesh?.dispose?.();
    this.shunts.delete(vehicleId);
  }

  /**
   * Step all projectiles, vortices, quakes, EMP storms, and active Hyper Shunts.
   */
  step(dt = FIXED_DT, vehicles = [], context = {}) {
    const stepDt = clamp(dt || FIXED_DT, 0.001, 0.05);
    const track = context.track ?? this.track;
    const arena = context.arena ?? this.arena;
    const events = context.events ?? this.events;
    const modeId = context.modeId ?? this.modeId;
    const hazards = context.hazards ?? this.hazards;
    const hitFn = context.hitResolver ?? this.hitResolver;
    const deferModeRules = context.deferModeRules ?? this.deferModeRules;

    const makeHitContext = (attackerVehicle) => ({
      events,
      modeId,
      hazards,
      attackerVehicle,
      deferModeRules,
    });

    // Clear per-frame EMP warning flag before updating active EMP storms
    for (let v = 0; v < vehicles.length; v++) {
      const vs = getVehicleState(vehicles[v]);
      if (vs) vs.empWarningTimer = 0;
    }

    // 1. Active Projectiles / Storms
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i];
      p.age += stepDt;

      if (p.type === ITEM_IDS.CANDY_CANE_MISSILE) {
        let target =
          p.targetVehicle ||
          vehicles.find((v) => getVehicleState(v)?.id === p.targetId) ||
          null;
        let targetState = getVehicleState(target);
        let validTarget = targetState && !targetState.eliminated ? targetState : null;
        if (!validTarget && vehicles.length > 1) {
          target = findBestTarget(
            p.position,
            normalizeTo({ x: 0, y: 0, z: 1 }, p.velocity),
            p.ownerId,
            vehicles,
            { rearAim: false, maxRange: 95, minDot: 0.45 }
          );
          targetState = getVehicleState(target);
          validTarget = targetState && !targetState.eliminated ? targetState : null;
          p.targetVehicle = target;
          p.targetId = validTarget?.id || null;
        }

        let splineTangent = null;
        if (track) {
          const proj =
            typeof track.projectWithBranches === 'function'
              ? track.projectWithBranches(p.position)
              : typeof track.projectPoint === 'function'
                ? track.projectPoint(p.position)
                : null;
          if (proj?.tangent) {
            const mSign = (p.rearAim ? -1 : 1) * ((p.reverse || context.reverse) ? -1 : 1);
            splineTangent = {
              x: proj.tangent.x * mSign,
              y: proj.tangent.y * mSign,
              z: proj.tangent.z * mSign,
            };
          }
        }

        const nextVel = computeHomingVelocity(
          p.position,
          p.velocity,
          validTarget ? { x: validTarget.position.x, y: validTarget.position.y + 0.6, z: validTarget.position.z } : null,
          validTarget?.velocity || { x: 0, y: 0, z: 0 },
          {
            speed: p.speed,
            dt: stepDt,
            maxTurnRate: validTarget ? 5.2 : 2.8,
            navGain: 3.4,
            splineTangent,
          }
        );
        p.velocity = nextVel;
        p.position.x += p.velocity.x * stepDt;
        p.position.y += p.velocity.y * stepDt;
        p.position.z += p.velocity.z * stepDt;

        if (arena && clampPointToArena(p.position, p.velocity, arena, arena.radius ?? 0, 0.8, 0.2)) {
          p.done = true;
        }

        // Smooth 3D terrain/track-hugging elevation tracking (climbs ramps/viaducts cleanly)
        const vDir = normalizeTo({ x: 0, y: 0, z: 1 }, p.velocity);
        const groundY = querySurfaceHeight(p.position, track, arena);
        const aheadPos = {
          x: p.position.x + vDir.x * 5.0,
          y: p.position.y,
          z: p.position.z + vDir.z * 5.0,
        };
        const aheadGroundY = querySurfaceHeight(aheadPos, track, arena);
        const surfTargetY = Math.max(groundY, aheadGroundY) + 0.85;

        if (!validTarget) {
          const climbRate = p.position.y < surfTargetY ? 14.0 : 6.5;
          p.position.y = lerp(p.position.y, surfTargetY, 1 - Math.exp(-climbRate * stepDt));
          if (p.position.y < groundY + 0.65) p.position.y = groundY + 0.65;
          const desiredVy = clamp((surfTargetY - p.position.y) * 4.5, -18, 22);
          p.velocity.y = lerp(p.velocity.y, desiredVy, 1 - Math.exp(-8 * stepDt));
        } else {
          const minClearanceY = Math.max(groundY, aheadGroundY) + 0.6;
          if (p.position.y < minClearanceY) {
            p.position.y = lerp(p.position.y, minClearanceY, 1 - Math.exp(-18 * stepDt));
            p.velocity.y = Math.max(p.velocity.y, (minClearanceY - p.position.y) * 6.0);
          }
        }

        if (p.mesh) {
          p.mesh.position.set(p.position.x, p.position.y, p.position.z);
          const horiz = Math.hypot(p.velocity.x, p.velocity.z);
          p.mesh.rotation.y = Math.atan2(p.velocity.x, p.velocity.z);
          p.mesh.rotation.x = Math.PI * 0.5 - Math.atan2(p.velocity.y, Math.max(0.1, horiz));
        }

        // Hit detection
        for (let v = 0; v < vehicles.length; v++) {
          const veh = vehicles[v];
          const vs = getVehicleState(veh);
          if (!vs || vs.eliminated || !vs.position) continue;
          if (vs.id === p.ownerId && (!p.rearAim || p.age < 0.85)) continue;
          if (dist3(p.position, vs.position) <= p.hitRadius) {
            hitFn(
              veh,
              {
                type: ITEM_IDS.CANDY_CANE_MISSILE,
                attackerId: p.ownerId,
                spinOutDuration: 1.25,
                velocityDelta: { x: 0, y: 6.5, z: 0 },
                point: { ...p.position },
              },
              makeHitContext(p.ownerVehicle)
            );
            p.done = true;
            break;
          }
        }
      } else if (p.type === ITEM_IDS.FREEZE_RAY) {
        if (track || arena) {
          const curDir = normalizeTo({ x: 0, y: 0, z: 1 }, p.velocity);
          const aimTarget = findBestTarget(p.position, curDir, p.ownerId, vehicles, {
            rearAim: false,
            maxRange: 50,
            minDot: 0.94,
          });
          if (aimTarget) {
            const ts = getVehicleState(aimTarget);
            if (ts?.position) {
              p.velocity = computeHomingVelocity(
                p.position,
                p.velocity,
                { x: ts.position.x, y: ts.position.y + 0.7, z: ts.position.z },
                ts.velocity || { x: 0, y: 0, z: 0 },
                { speed: p.speed, dt: stepDt, maxTurnRate: 2.2, navGain: 2.4 }
              );
            }
          }
          p.position.x += p.velocity.x * stepDt;
          p.position.y += p.velocity.y * stepDt;
          p.position.z += p.velocity.z * stepDt;
          const surfY = querySurfaceHeight(p.position, track, arena);
          p.position.y = clamp(p.position.y, surfY + 0.55, surfY + 3.2);
          p.position.y = lerp(p.position.y, surfY + 0.85, 1 - Math.exp(-10 * stepDt));
        } else {
          p.position.x += p.velocity.x * stepDt;
          p.position.y += p.velocity.y * stepDt;
          p.position.z += p.velocity.z * stepDt;
        }
        if (p.mesh) {
          p.mesh.position.set(p.position.x, p.position.y, p.position.z);
          p.mesh.rotation.y = Math.atan2(p.velocity.x, p.velocity.z);
        }

        for (let v = 0; v < vehicles.length; v++) {
          const veh = vehicles[v];
          const vs = getVehicleState(veh);
          if (!vs || vs.eliminated || !vs.position) continue;
          if (vs.id === p.ownerId && p.age < 0.2) continue;
          if (dist3(p.position, vs.position) <= p.hitRadius) {
            hitFn(
              veh,
              {
                type: ITEM_IDS.FREEZE_RAY,
                attackerId: p.ownerId,
                freezeDuration: p.freezeDuration,
                point: { ...p.position },
              },
              makeHitContext(p.ownerVehicle)
            );
            p.done = true;
            break;
          }
        }
      } else if (p.type === ITEM_IDS.BLIZZARD_TWISTER) {
        for (const [vid, cd] of p.victimCooldowns.entries()) {
          if (cd - stepDt <= 0) p.victimCooldowns.delete(vid);
          else p.victimCooldowns.set(vid, cd - stepDt);
        }

        // Gently follow track tangent (in launch travelSign direction) or bounce off arena bounds
        if (track) {
          const proj =
            typeof track.projectWithBranches === 'function'
              ? track.projectWithBranches(p.position)
              : typeof track.projectPoint === 'function'
                ? track.projectPoint(p.position)
                : null;
          if (proj?.tangent) {
            const sign = p.travelSign || (dot3(p.velocity, proj.tangent) >= 0 ? 1 : -1);
            const desired = {
              x: proj.tangent.x * sign * p.speed,
              y: 0,
              z: proj.tangent.z * sign * p.speed,
            };
            p.velocity.x = p.velocity.x * 0.92 + desired.x * 0.08;
            p.velocity.z = p.velocity.z * 0.92 + desired.z * 0.08;
            const hLen = Math.hypot(p.velocity.x, p.velocity.z);
            if (hLen > 1e-4) {
              const s = p.speed / hLen;
              p.velocity.x *= s;
              p.velocity.z *= s;
            }
          }
        }
        p.position.x += p.velocity.x * stepDt;
        p.position.z += p.velocity.z * stepDt;
        p.position.y = querySurfaceHeight(p.position, track, arena);

        clampPointToArena(p.position, p.velocity, arena, arena?.radius ?? 0, 4.0, 1.0);

        if (p.mesh) {
          const envIn = clamp(p.age / 0.35, 0.25, 1);
          const envOut = clamp((p.duration - p.age) / 0.5, 0.1, 1);
          const env = Math.min(envIn, envOut);
          const heightScale = env * (1.0 + Math.sin(p.age * 5.5) * 0.12);
          const widthScale = env * (0.95 + Math.cos(p.age * 4.2) * 0.08);
          p.mesh.position.set(p.position.x, p.position.y + 4.5 * heightScale, p.position.z);
          p.mesh.scaling.set(widthScale, heightScale, widthScale);
          p.mesh.rotation.y += stepDt * 11.5;
          p.mesh.rotation.x = clamp(p.velocity.z / Math.max(1, p.speed), -1, 1) * 0.08;
          p.mesh.rotation.z = -clamp(p.velocity.x / Math.max(1, p.speed), -1, 1) * 0.08;
        }

        // Lift cars inside 10m vortex with smoother helical orbital lift (never hit caster)
        for (let v = 0; v < vehicles.length; v++) {
          const veh = vehicles[v];
          const vs = getVehicleState(veh);
          if (!vs || vs.eliminated || !vs.position) continue;
          if (vs.id === p.ownerId) continue;
          const dx = vs.position.x - p.position.x;
          const dz = vs.position.z - p.position.z;
          const horizDist = Math.hypot(dx, dz);
          if (horizDist <= p.radius && Math.abs(vs.position.y - p.position.y) <= 10) {
            const inv = horizDist > 1e-4 ? 1 / horizDist : 0;
            const radX = dx * inv;
            const radZ = dz * inv;
            const tangX = -radZ;
            const tangZ = radX;
            const mass = Math.max(1, vs.mass ?? veh?.mass ?? 650);
            if (!p.victimCooldowns.has(vs.id)) {
              p.victimCooldowns.set(vs.id, 1.35);
              hitFn(
                veh,
                {
                  type: ITEM_IDS.BLIZZARD_TWISTER,
                  attackerId: p.ownerId,
                  spinOutDuration: 1.0,
                  velocityDelta: {
                    x: tangX * 6.5 - radX * 2.5,
                    y: 10.5,
                    z: tangZ * 6.5 - radZ * 2.5,
                  },
                  point: { ...p.position },
                },
                makeHitContext(p.ownerVehicle)
              );
            } else if (
              (vs.invulnTimer || 0) <= 0 &&
              (vs.northStarTimer || 0) <= 0 &&
              (vs.hyperShuntTimer || 0) <= 0 &&
              (vs.shieldTimer || 0) <= 0
            ) {
              const heightAboveBase = clamp((vs.position.y - p.position.y) / 9.0, 0, 1);
              const liftFactor = lerp(1.0, 0.18, heightAboveBase);
              applyVehicleImpulse(veh, {
                x: (tangX * 11.0 - radX * 5.0) * mass * stepDt,
                y: 19.5 * liftFactor * mass * stepDt,
                z: (tangZ * 11.0 - radZ * 5.0) * mass * stepDt,
              });
            }
          }
        }

        // Lift loose gifts / drops / collectibles within 10m vortex
        if (hazards?.drops) {
          for (let d = 0; d < hazards.drops.length; d++) {
            const drop = hazards.drops[d];
            if (!drop || drop.collected) continue;
            const dx = drop.position.x - p.position.x;
            const dz = drop.position.z - p.position.z;
            const hDist = Math.hypot(dx, dz);
            if (hDist <= p.radius) {
              const inv = hDist > 1e-4 ? 1 / hDist : 0;
              drop.velocity.x += (-dz * inv * 12 - dx * inv * 6) * stepDt;
              drop.velocity.z += (dx * inv * 12 - dz * inv * 6) * stepDt;
              drop.velocity.y += 28 * stepDt;
            }
          }
        }
        if (Array.isArray(context.collectibles)) {
          for (let c = 0; c < context.collectibles.length; c++) {
            const item = context.collectibles[c];
            if (!item || item.collected || item.active === false || !item.velocity || !item.position) continue;
            const dx = item.position.x - p.position.x;
            const dz = item.position.z - p.position.z;
            const hDist = Math.hypot(dx, dz);
            if (hDist <= p.radius) {
              const inv = hDist > 1e-4 ? 1 / hDist : 0;
              item.velocity.x += (-dz * inv * 12 - dx * inv * 6) * stepDt;
              item.velocity.z += (dx * inv * 12 - dz * inv * 6) * stepDt;
              item.velocity.y += 28 * stepDt;
            }
          }
        }
      } else if (p.type === ITEM_IDS.SNOWBALL_QUAKE) {
        const progress = clamp(p.age / Math.max(0.05, p.duration), 0, 1);
        p.currentRadius = p.maxRadius * progress;
        if (track || arena) {
          const groundY = querySurfaceHeight(p.position, track, arena);
          p.position.y = lerp(p.position.y, groundY, 1 - Math.exp(-16 * stepDt));
        }
        if (p.mesh) {
          const s = Math.max(0.6, p.currentRadius);
          const ringHeight = clamp(1.3 - progress * 0.75, 0.35, 1.3);
          p.mesh.position.set(p.position.x, p.position.y + 0.25, p.position.z);
          p.mesh.scaling.set(s, ringHeight, s);
          p.mesh.visibility = clamp(1 - Math.pow(progress, 2.2), 0.08, 1.0);
        }

        for (let v = 0; v < vehicles.length; v++) {
          const veh = vehicles[v];
          const vs = getVehicleState(veh);
          if (!vs || vs.eliminated || !vs.position) continue;
          if (vs.id === p.ownerId || p.hitIds.has(vs.id)) continue;
          const dx = vs.position.x - p.position.x;
          const dz = vs.position.z - p.position.z;
          const dy = Math.abs(vs.position.y - p.position.y);
          const horizDist = Math.hypot(dx, dz);
          if (horizDist <= p.currentRadius && dy <= 3.5 && vs.grounded) {
            p.hitIds.add(vs.id);
            const push = normalizeTo({ x: 0, y: 0, z: 1 }, { x: dx, y: 0, z: dz });
            const pushSpeed = lerp(7.5, 4.2, clamp(horizDist / Math.max(1, p.maxRadius), 0, 1));
            hitFn(
              veh,
              {
                type: ITEM_IDS.SNOWBALL_QUAKE,
                attackerId: p.ownerId,
                spinOutDuration: 0.85,
                spinYawRate: 6.5,
                velocityDelta: {
                  x: push.x * pushSpeed,
                  y: p.launchSpeed,
                  z: push.z * pushSpeed,
                },
                point: { ...p.position },
              },
              makeHitContext(p.ownerVehicle)
            );
          }
        }
      } else if (p.type === ITEM_IDS.EMP_AURORA) {
        if (!p.detonated) {
          const remainingWarn = Math.max(0, p.telegraphDuration - p.age);
          for (let v = 0; v < vehicles.length; v++) {
            const vs = getVehicleState(vehicles[v]);
            if (vs && !vs.eliminated && vs.id !== p.ownerId) {
              vs.empWarningTimer = Math.max(vs.empWarningTimer || 0, remainingWarn);
            }
          }
          if (p.age >= p.telegraphDuration) {
            p.detonated = true;
            for (let v = 0; v < vehicles.length; v++) {
              const veh = vehicles[v];
              const vs = getVehicleState(veh);
              if (!vs || vs.eliminated || vs.id === p.ownerId) continue;
              hitFn(
                veh,
                {
                  type: ITEM_IDS.EMP_AURORA,
                  attackerId: p.ownerId,
                  empDuration: p.slowDuration,
                  nonDamaging: true,
                  point: { ...vs.position },
                },
                makeHitContext(p.ownerVehicle)
              );
            }
            p.done = true;
          }
        }
      }

      if (p.age >= p.duration && p.type !== ITEM_IDS.EMP_AURORA) {
        p.done = true;
      }
      if (p.done) {
        if (p.mesh) p.mesh.dispose();
        this.active.splice(i, 1);
      }
    }

    // 2. Active Hyper Sleigh Shunt Juggernaut Tracking (4.0s)
    for (const [ownerId, shunt] of this.shunts.entries()) {
      shunt.age += stepDt;
      shunt.remaining -= stepDt;
      const veh = shunt.ownerVehicle;
      const vs = getVehicleState(veh);
      if (!vs || vs.eliminated || shunt.remaining <= 0) {
        if (vs) {
          vs.hyperShuntTimer = 0;
          vs.hyperShuntActive = false;
          vs.hyperShuntDir = null;
        }
        shunt.auraMesh?.dispose?.();
        this.shunts.delete(ownerId);
        continue;
      }
      vs.hyperShuntTimer = shunt.remaining;
      vs.hyperShuntActive = true;
      vs.invulnTimer = Math.max(vs.invulnTimer || 0, shunt.remaining);
      vs.spinOutTimer = 0;
      vs.frozenTimer = 0;
      vs.empTimer = 0;

      for (const [vid, cd] of shunt.victimCooldowns.entries()) {
        if (cd - stepDt <= 0) shunt.victimCooldowns.delete(vid);
        else shunt.victimCooldowns.set(vid, cd - stepDt);
      }

      // Compute auto-tracking steering vector (battle rival OR smooth lookahead track spline)
      const isBattle = BATTLE_MODES.has(modeId) || !track;
      let trackDir = null;
      if (isBattle) {
        const target = findBestTarget(vs.position, vs.forward || { x: 0, y: 0, z: 1 }, ownerId, vehicles, {
          rearAim: false,
          maxRange: 140,
          minDot: -1,
        });
        if (target) {
          const ts = getVehicleState(target);
          trackDir = normalizeTo(
            { x: 0, y: 0, z: 1 },
            {
              x: ts.position.x - vs.position.x,
              y: ts.position.y - vs.position.y,
              z: ts.position.z - vs.position.z,
            }
          );
        }
      } else if (typeof track.projectWithBranches === 'function' || typeof track.projectPoint === 'function') {
        const proj =
          typeof track.projectWithBranches === 'function'
            ? track.projectWithBranches(vs.position)
            : track.projectPoint(vs.position);
        const dirSign = shunt.dirSign || (context.reverse ? -1 : 1);
        if (proj) {
          const ahead = proj.branchId && typeof track.sampleBranchAtS === 'function'
            ? track.sampleBranchAtS(proj.branchId, proj.s + 14 * dirSign)
            : typeof track.sampleAtS === 'function'
              ? track.sampleAtS(proj.s + 14 * dirSign)
              : null;
          const aimPt = ahead?.pos || proj.pos;
          const toAim = normalizeTo(
            { x: 0, y: 0, z: 1 },
            {
              x: aimPt.x - vs.position.x,
              y: aimPt.y - vs.position.y,
              z: aimPt.z - vs.position.z,
            }
          );
          const centerPullX = clamp((proj.pos.x - vs.position.x) * 0.08, -0.35, 0.35);
          const centerPullZ = clamp((proj.pos.z - vs.position.z) * 0.08, -0.35, 0.35);
          trackDir = normalizeTo(
            { x: 0, y: 0, z: 1 },
            {
              x: proj.tangent.x * dirSign * 0.55 + toAim.x * 0.45 + centerPullX,
              y: proj.tangent.y * dirSign * 0.5 + toAim.y * 0.5,
              z: proj.tangent.z * dirSign * 0.55 + toAim.z * 0.45 + centerPullZ,
            }
          );
        }
      }

      if (trackDir) {
        if (!shunt.smoothedDir) {
          shunt.smoothedDir = { ...trackDir };
        } else {
          const dirBlend = 1 - Math.exp(-10 * stepDt);
          shunt.smoothedDir = normalizeTo(
            { x: 0, y: 0, z: 1 },
            {
              x: lerp(shunt.smoothedDir.x, trackDir.x, dirBlend),
              y: lerp(shunt.smoothedDir.y, trackDir.y, dirBlend),
              z: lerp(shunt.smoothedDir.z, trackDir.z, dirBlend),
            }
          );
        }

        const dir = shunt.smoothedDir;
        vs.hyperShuntDir = { x: dir.x, z: dir.z };
        const mass = Math.max(1, vs.mass ?? veh?.mass ?? 650);
        const curVel = vs.velocity || { x: 0, y: 0, z: 0 };
        const launchRamp = clamp(shunt.age / 0.25, 0.55, 1.0);
        const targetSpeed = shunt.speed * launchRamp;
        const desiredVx = dir.x * targetSpeed;
        const desiredVz = dir.z * targetSpeed;
        const steerForceScale = 4.6 * stepDt;
        const hillAssistY = dir.y > 0.04 ? (dir.y * targetSpeed - curVel.y) * mass * 2.2 * stepDt : 0;
        applyVehicleImpulse(veh, {
          x: (desiredVx - curVel.x) * mass * steerForceScale,
          y: Math.max(0, hillAssistY),
          z: (desiredVz - curVel.z) * mass * steerForceScale,
        });
      } else {
        vs.hyperShuntDir = null;
      }

      if (shunt.auraMesh && vs.position) {
        const auraDir = shunt.smoothedDir || vs.forward || { x: 0, y: 0, z: 1 };
        shunt.auraMesh.position.set(vs.position.x, vs.position.y + 0.72, vs.position.z);
        shunt.auraMesh.rotation.y = Math.atan2(auraDir.x, auraDir.z);
        const pulse = 1 + Math.sin(shunt.age * 22) * 0.08;
        shunt.auraMesh.scaling.set(pulse, pulse, 1 + Math.sin(shunt.age * 16) * 0.12);
      }

      // Ram any rival within hitRadius
      for (let v = 0; v < vehicles.length; v++) {
        const targetVeh = vehicles[v];
        const ts = getVehicleState(targetVeh);
        if (!ts || ts.eliminated || ts.id === ownerId || !ts.position) continue;
        if (shunt.victimCooldowns.has(ts.id)) continue;
        if (dist3(vs.position, ts.position) <= shunt.hitRadius) {
          shunt.victimCooldowns.set(ts.id, 1.0);
          const push = normalizeTo(
            { x: 0, y: 0, z: 1 },
            { x: ts.position.x - vs.position.x, y: 0, z: ts.position.z - vs.position.z }
          );
          hitFn(
            targetVeh,
            {
              type: ITEM_IDS.HYPER_SHUNT,
              attackerId: ownerId,
              spinOutDuration: 1.4,
              velocityDelta: { x: push.x * 12, y: 8.5, z: push.z * 12 },
              point: { ...ts.position },
            },
            makeHitContext(veh)
          );
        }
      }
    }
  }

  clear() {
    for (const p of this.active) {
      p.mesh?.dispose?.();
    }
    this.active.length = 0;
    for (const shunt of this.shunts.values()) {
      const vs = getVehicleState(shunt.ownerVehicle);
      if (vs) {
        vs.hyperShuntTimer = 0;
        vs.hyperShuntActive = false;
        vs.hyperShuntDir = null;
      }
      shunt.auraMesh?.dispose?.();
    }
    this.shunts.clear();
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
