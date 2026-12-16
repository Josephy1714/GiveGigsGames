import {
  DRIFT_TIERS,
  FACTION_IDS,
  FIXED_DT,
  ROLE_IDS,
  SURFACE_IDS,
  createVehicleState,
} from '../contracts.js';
import { EVENT_TYPES } from '../core/events.js';
import { DEG2RAD, clamp, damp, lerp } from '../core/math.js';
import {
  PhysicsAggregate,
  PhysicsMotionType,
  PhysicsRaycastResult,
  PhysicsShapeType,
  Quaternion,
  TransformNode,
  Vector3,
} from '../../vendor/babylon.js';
import { teleportBody } from './havok-init.js';
import { getSurfaceProps, resolveSurfaceFromMesh } from './surfaces.js';

export const DRIFT_TIER_THRESHOLDS = Object.freeze([0, 0.55, 1.25, 2.15]);

export const DRIFT_TURBO_REWARDS = Object.freeze([
  Object.freeze({ tier: DRIFT_TIERS.NONE, name: 'none', duration: 0, mult: 1.0, nitro: 0, punch: 0 }),
  Object.freeze({ tier: DRIFT_TIERS.BLUE, name: 'blue', duration: 0.70, mult: 1.16, nitro: 0.08, punch: 3.2 }),
  Object.freeze({ tier: DRIFT_TIERS.ORANGE, name: 'orange', duration: 1.15, mult: 1.25, nitro: 0.16, punch: 5.2 }),
  Object.freeze({ tier: DRIFT_TIERS.MAGENTA, name: 'magenta', duration: 1.70, mult: 1.34, nitro: 0.28, punch: 7.5 }),
]);

const GEAR_BANDS = Object.freeze([
  { gear: 1, minRatio: 0.00, maxRatio: 0.18, torqueMult: 1.45 },
  { gear: 2, minRatio: 0.18, maxRatio: 0.34, torqueMult: 1.22 },
  { gear: 3, minRatio: 0.34, maxRatio: 0.52, torqueMult: 1.06 },
  { gear: 4, minRatio: 0.52, maxRatio: 0.70, torqueMult: 0.94 },
  { gear: 5, minRatio: 0.70, maxRatio: 0.87, torqueMult: 0.84 },
  { gear: 6, minRatio: 0.87, maxRatio: 1.60, torqueMult: 0.76 },
]);

const WHEEL_OFFSETS = Object.freeze([
  { name: 'FL', isFront: true, isLeft: true, x: -0.78, y: 0.10, z: 1.05 },
  { name: 'FR', isFront: true, isLeft: false, x: 0.78, y: 0.10, z: 1.05 },
  { name: 'RL', isFront: false, isLeft: true, x: -0.82, y: 0.10, z: -1.05 },
  { name: 'RR', isFront: false, isLeft: false, x: 0.82, y: 0.10, z: -1.05 },
]);

/**
 * Pure spring-damper suspension force calculation with asymmetric rebound/compression
 * damping and force clamping to [0, maxForce].
 *
 * @param {object} params
 * @returns {{ grounded: boolean, compression: number, springLength: number, compressionVelocity: number, force: number }}
 */
export function computeSuspensionForce({
  hit = false,
  hitDistance = 0,
  restLength = 0.62,
  wheelRadius = 0.34,
  springStiffness = 29000,
  damperCompression = 3400,
  damperRebound = 2700,
  prevCompression = 0,
  dt = FIXED_DT,
  maxForce = 22000,
} = {}) {
  const maxRayLength = restLength + wheelRadius;
  if (!hit || hitDistance > maxRayLength || hitDistance < 0) {
    return {
      grounded: false,
      compression: 0,
      springLength: restLength,
      compressionVelocity: 0,
      force: 0,
    };
  }

  const springLength = clamp(hitDistance - wheelRadius, 0, restLength);
  const compression = clamp(restLength - springLength, 0, restLength);
  const safeDt = dt > 1e-6 ? dt : FIXED_DT;
  const compressionVelocity = (compression - prevCompression) / safeDt;
  const damperRate = compressionVelocity >= 0 ? damperCompression : damperRebound;
  const rawForce = springStiffness * compression + damperRate * compressionVelocity;
  const force = clamp(rawForce, 0, maxForce);

  return {
    grounded: true,
    compression,
    springLength,
    compressionVelocity,
    force,
  };
}

/**
 * Pacejka-inspired lateral tire force curve.
 * Odd/symmetric function of slipAngleRad: f(-alpha) === -f(alpha).
 *
 * @param {number} slipAngleRad
 * @param {number} normalLoad
 * @param {number} [surfaceGrip=1.0]
 * @param {object} [params]
 * @returns {number}
 */
export function computePacejkaLateralForce(
  slipAngleRad,
  normalLoad,
  surfaceGrip = 1.0,
  { B = 9.5, C = 1.5, E = 0.4, peakMu = 1.15 } = {}
) {
  if (!Number.isFinite(slipAngleRad) || normalLoad <= 0 || surfaceGrip <= 0) {
    return 0;
  }
  const mu = peakMu * surfaceGrip;
  const ba = B * slipAngleRad;
  const shapeArg = ba - E * (ba - Math.atan(ba));
  return mu * normalLoad * Math.sin(C * Math.atan(shapeArg));
}

/**
 * 6-speed virtual gearbox evaluation with RPM and torque curve.
 *
 * @param {number} forwardSpeedMps
 * @param {number} [throttle=0]
 * @param {object} [options]
 * @returns {{ gear: number, rpm: number, rpmNorm: number, torqueMultiplier: number, isReverse: boolean, justShifted: boolean }}
 */
export function computeGearboxState(
  forwardSpeedMps,
  throttle = 0,
  { topSpeed = 44, prevGear = null, hysteresis = 0.02 } = {}
) {
  const isReverse = forwardSpeedMps < -0.5 || (forwardSpeedMps <= 0.5 && throttle < -0.05);
  const speedRatio = clamp(Math.abs(forwardSpeedMps) / Math.max(1, topSpeed), 0, 1.5);

  let gear = 1;
  for (let i = 0; i < GEAR_BANDS.length; i++) {
    const band = GEAR_BANDS[i];
    if (speedRatio >= band.minRatio && speedRatio < band.maxRatio) {
      gear = band.gear;
      break;
    }
    if (i === GEAR_BANDS.length - 1) {
      gear = 6;
    }
  }

  if (prevGear !== null && prevGear >= 1 && prevGear <= 6 && gear !== prevGear && !isReverse) {
    const prevBand = GEAR_BANDS[prevGear - 1];
    if (
      speedRatio >= prevBand.minRatio - hysteresis &&
      speedRatio <= prevBand.maxRatio + hysteresis
    ) {
      gear = prevGear;
    }
  }

  const activeBand = GEAR_BANDS[gear - 1];
  const bandSpan = Math.max(0.05, activeBand.maxRatio - activeBand.minRatio);
  const inBandNorm = clamp((speedRatio - activeBand.minRatio) / bandSpan, 0, 1);
  const rpmNorm = clamp(0.18 + inBandNorm * 0.78 + Math.abs(throttle) * 0.04, 0, 1);
  const rpm = Math.round(lerp(1800, 8600, rpmNorm));

  return {
    gear: isReverse ? 0 : gear,
    rpm,
    rpmNorm,
    torqueMultiplier: isReverse ? 1.25 : activeBand.torqueMult,
    isReverse,
    justShifted: prevGear !== null && !isReverse && gear !== prevGear,
  };
}

/**
 * Speed-sensitive max steering angle (32 deg at low speed -> 11 deg at high speed).
 *
 * @param {number} steerInput
 * @param {number} speedMps
 * @param {number} [maxSpeedMps=44]
 * @returns {number} steering angle in radians
 */
export function computeSteerAngleRad(steerInput, speedMps, maxSpeedMps = 44) {
  const t = clamp(Math.abs(speedMps) / Math.max(1, maxSpeedMps), 0, 1);
  const maxDeg = lerp(32, 11, Math.pow(t, 0.85));
  return clamp(steerInput, -1, 1) * maxDeg * DEG2RAD;
}

/**
 * Coin top-speed bonus (+1.2% per coin up to +12% at 10 coins).
 *
 * @param {number} coins
 * @returns {number}
 */
export function computeCoinSpeedMultiplier(coins = 0) {
  const capped = clamp(Math.floor(coins || 0), 0, 10);
  return 1 + capped * 0.012;
}

/**
 * Hop-to-Drift state machine with 3-tier Mini-Turbo (0.55s Blue, 1.25s Orange, 2.15s Magenta).
 * Pure function returning updated state + hop/turbo event triggers.
 *
 * @param {object} prevState
 * @param {{ drift?: boolean, steer?: number }} input
 * @param {object} [context]
 */
export function updateDriftState(
  prevState = {},
  input = {},
  {
    dt = FIXED_DT,
    speed = 0,
    grounded = true,
    driftBonus = 1.0,
    minDriftSpeed = 7.0,
  } = {}
) {
  const driftPressed = Boolean(input.drift);
  const steer = clamp(input.steer ?? 0, -1, 1);

  let isDrifting = Boolean(prevState.isDrifting);
  let driftDir = prevState.driftDir ?? 0;
  let driftTime = prevState.driftTime ?? 0;
  let driftTier = prevState.driftTier ?? DRIFT_TIERS.NONE;
  let hopTimer = Math.max(0, (prevState.hopTimer ?? 0) - dt);
  const wasDriftPressed = Boolean(prevState.wasDriftPressed);

  let hopTriggered = false;
  let releasedTurbo = null;

  const risingEdge = driftPressed && !wasDriftPressed;
  if (risingEdge && grounded && hopTimer <= 0) {
    hopTriggered = true;
    hopTimer = 0.25;
    if (Math.abs(steer) >= 0.12 && speed >= minDriftSpeed) {
      isDrifting = true;
      driftDir = Math.sign(steer);
      driftTime = 0;
      driftTier = DRIFT_TIERS.NONE;
    }
  }

  if (driftPressed) {
    // Allow locking drift direction shortly after hop if player steers mid-hop
    if (!isDrifting && hopTimer > 0 && Math.abs(steer) >= 0.12 && speed >= minDriftSpeed) {
      isDrifting = true;
      driftDir = Math.sign(steer);
      driftTime = 0;
      driftTier = DRIFT_TIERS.NONE;
    }

    if (isDrifting) {
      if (speed < minDriftSpeed * 0.55) {
        isDrifting = false;
        driftDir = 0;
        driftTime = 0;
        driftTier = DRIFT_TIERS.NONE;
      } else if (grounded) {
        const steerAlign = steer * driftDir;
        const chargeRate = (steerAlign > 0.2 ? 1.0 : 0.72) * Math.max(0.1, driftBonus);
        driftTime += dt * chargeRate;
        if (driftTime >= DRIFT_TIER_THRESHOLDS[3]) {
          driftTier = DRIFT_TIERS.MAGENTA;
        } else if (driftTime >= DRIFT_TIER_THRESHOLDS[2]) {
          driftTier = DRIFT_TIERS.ORANGE;
        } else if (driftTime >= DRIFT_TIER_THRESHOLDS[1]) {
          driftTier = DRIFT_TIERS.BLUE;
        } else {
          driftTier = DRIFT_TIERS.NONE;
        }
      }
    }
  } else if (isDrifting) {
    if (driftTier > DRIFT_TIERS.NONE) {
      releasedTurbo = DRIFT_TURBO_REWARDS[driftTier];
    }
    isDrifting = false;
    driftDir = 0;
    driftTime = 0;
    driftTier = DRIFT_TIERS.NONE;
  }

  const driftEntryBlend = isDrifting ? clamp(driftTime / 0.24, 0, 1) : 0;

  return {
    isDrifting,
    driftDir,
    driftTime,
    driftTier,
    driftEntryBlend,
    hopTimer,
    wasDriftPressed: driftPressed,
    hopTriggered,
    releasedTurbo,
  };
}

/**
 * 3D Slipstream Cone check (4-28 m ahead, dot > 0.95, |yDiff| < 3.5 m, 1.4s build -> +14% top speed).
 *
 * @param {object} selfState
 * @param {Array<object>} [otherVehicles]
 * @param {number} [prevCharge=0]
 * @param {number} [dt=FIXED_DT]
 * @param {object} [options]
 * @returns {{ inCone: boolean, active: boolean, charge: number, topSpeedMult: number, targetId: string|null, distance: number, dot: number }}
 */
export function computeSlipstream(
  selfState,
  otherVehicles = [],
  prevCharge = 0,
  dt = FIXED_DT,
  {
    minDist = 4,
    maxDist = 28,
    minDot = 0.95,
    maxYDiff = 3.5,
    buildTime = 1.4,
    decayTime = 0.7,
    speedBonus = 0.14,
    minSpeed = 8,
  } = {}
) {
  if (!selfState?.position || !selfState?.forward) {
    return {
      inCone: false,
      active: false,
      charge: 0,
      topSpeedMult: 1.0,
      targetId: null,
      distance: 0,
      dot: 0,
    };
  }

  const fLen = Math.hypot(selfState.forward.x, selfState.forward.y, selfState.forward.z) || 1;
  const fx = selfState.forward.x / fLen;
  const fy = selfState.forward.y / fLen;
  const fz = selfState.forward.z / fLen;

  const selfSpeed = selfState.speedMps ?? selfState.speed;
  const selfFastEnough = selfSpeed === undefined || selfSpeed >= minSpeed;

  let inCone = false;
  let bestTargetId = null;
  let bestDistance = Infinity;
  let bestDot = 0;

  if (selfFastEnough && Array.isArray(otherVehicles)) {
    for (let i = 0; i < otherVehicles.length; i++) {
      const candidate = otherVehicles[i]?.getState ? otherVehicles[i].getState() : otherVehicles[i];
      if (!candidate || !candidate.position || candidate.eliminated) continue;
      if (selfState.id !== undefined && candidate.id !== undefined && candidate.id === selfState.id) {
        continue;
      }

      if (candidate.forward) {
        const cfLen = Math.hypot(candidate.forward.x || 0, candidate.forward.y || 0, candidate.forward.z || 0);
        if (cfLen > 1e-4) {
          const fwdAlign = (fx * candidate.forward.x + fy * candidate.forward.y + fz * candidate.forward.z) / cfLen;
          if (fwdAlign <= 0.5) continue;
        }
      }

      const otherSpeed = candidate.speedMps ?? candidate.speed;
      if (otherSpeed !== undefined && otherSpeed < minSpeed) continue;

      const dx = candidate.position.x - selfState.position.x;
      const dy = candidate.position.y - selfState.position.y;
      const dz = candidate.position.z - selfState.position.z;

      if (Math.abs(dy) >= maxYDiff) continue;

      const dist = Math.hypot(dx, dy, dz);
      if (dist < minDist || dist > maxDist || dist < 1e-5) continue;

      const dot = (fx * dx + fy * dy + fz * dz) / dist;
      if (dot > minDot && dist < bestDistance) {
        inCone = true;
        bestDistance = dist;
        bestDot = dot;
        bestTargetId = candidate.id ?? null;
      }
    }
  }

  const charge = inCone
    ? clamp(prevCharge + dt / buildTime, 0, 1)
    : clamp(prevCharge - dt / decayTime, 0, 1);

  const active = charge >= 1.0 - 1e-6;
  const topSpeedMult = active ? 1 + speedBonus : 1.0;

  return {
    inCone,
    active,
    charge,
    topSpeedMult,
    targetId: bestTargetId,
    distance: inCone ? bestDistance : 0,
    dot: inCone ? bestDot : 0,
  };
}

/**
 * Havok-backed raycast vehicle controller with 4-wheel spring-damper suspension,
 * anti-roll bar, 6-speed gearbox, Pacejka lateral grip, Hop-to-Drift mini-turbos,
 * mid-air stunts, 3D slipstream, and coin speed bonuses.
 */
export class VehicleController {
  /**
   * @param {import('../../vendor/babylon.js').Scene} scene
   * @param {object} [options]
   */
  constructor(scene, options = {}) {
    this.scene = scene;
    this.id = options.id ?? `vehicle-${Math.random().toString(36).slice(2, 8)}`;
    this.isPlayer = Boolean(options.isPlayer);
    this.events = options.eventBus ?? options.events ?? null;
    const rawDriverStats = options.driverStats ?? {};
    this.driverStats = {
      topSpeedMult: 1.0,
      accelMult: 1.0,
      gripMult: 1.0,
      driftChargeMult: 1.0,
      boostMult: 1.0,
      slipstreamMult: 1.0,
      launchAccelMult: 1.0,
      nitroDurationMult: 1.0,
      heavyRamKnockbackMult: 1.0,
      massMult: 1.0,
      knockbackResist: 1.0,
      ...rawDriverStats,
    };

    const rawMass = options.mass ?? rawDriverStats.mass ?? 650;
    this.mass = rawMass * (this.driverStats.massMult ?? 1.0);
    this.baseTopSpeed = (options.baseTopSpeed ?? 44) * (this.driverStats.topSpeedMult ?? 1.0);
    this.baseEngineForce = (options.baseEngineForce ?? 12200) * (this.driverStats.accelMult ?? 1.0);
    this.gripMult = (options.gripMult ?? 1.0) * (this.driverStats.gripMult ?? 1.0);
    this.nitroCapacity = Math.max(40, options.nitroCapacity ?? 100);
    this.nitroPowerMult = options.nitroPowerMult ?? 1.0;
    this.armorRating = Math.max(0.5, options.armorRating ?? 1.0);

    const isYeti = this.driverStats.faction === FACTION_IDS.YETIS || (this.driverStats.heavyRamKnockbackMult ?? 1.0) > 1.0;
    const isBruiser = this.driverStats.role === ROLE_IDS.BRUISER;
    const yetiRam = this.driverStats.heavyRamKnockbackMult > 1.0 ? this.driverStats.heavyRamKnockbackMult : (isYeti ? 1.22 : 1.0);
    const bruiserRam = isBruiser ? 1.15 : 1.0;
    this.ramPower = rawDriverStats.ramPower ?? (yetiRam * bruiserRam);
    this.knockbackResist =
      (rawDriverStats.knockbackResist ?? 1.0) *
      (1 / clamp(this.armorRating, 0.75, 2.2)) *
      (isBruiser ? 0.85 : 1.0) *
      (isYeti ? 0.85 : 1.0);

    this.brakeForce = options.brakeForce ?? 16500;
    this.aeroDragCoeff = options.aeroDragCoeff ?? 0.42;
    this.rollingDragCoeff = options.rollingDragCoeff ?? 12.0;
    this.downforceCoeff = options.downforceCoeff ?? 2.8;

    this.wheelRadius = options.wheelRadius ?? 0.34;
    this.restLength = options.restLength ?? options.suspension?.restLength ?? 0.62;
    this.springStiffness = options.springStiffness ?? options.suspension?.stiffness ?? 29500;
    this.damperCompression = options.damperCompression ?? options.suspension?.damping ?? 3400;
    this.damperRebound = options.damperRebound ?? Math.round(this.damperCompression * 0.8);
    this.maxSuspensionForce = options.maxSuspensionForce ?? 22000;
    this.antiRollStiffness = options.antiRollStiffness ?? 7800;

    this.node =
      options.transformNode ??
      options.mesh ??
      new TransformNode(`veh-${this.id}`, scene);

    const startPos = options.position ?? { x: 0, y: 1.2, z: 0 };
    if (this.node.position?.set) {
      this.node.position.set(startPos.x, startPos.y, startPos.z);
    }
    if (options.rotationQuaternion) {
      this.node.rotationQuaternion = new Quaternion(
        options.rotationQuaternion.x,
        options.rotationQuaternion.y,
        options.rotationQuaternion.z,
        options.rotationQuaternion.w
      );
    } else if (typeof options.yaw === 'number') {
      this.node.rotationQuaternion = Quaternion.FromEulerAngles(0, options.yaw, 0);
    } else if (!this.node.rotationQuaternion) {
      this.node.rotationQuaternion = new Quaternion(0, 0, 0, 1);
    }

    this.state = createVehicleState(this.id, this.isPlayer);
    this.state.position.x = startPos.x;
    this.state.position.y = startPos.y;
    this.state.position.z = startPos.z;
    this.state.carId = options.carId ?? this.state.carId;
    this.state.driverId = options.driverId ?? this.state.driverId;
    this.state.factionId = this.driverStats.faction ?? null;
    this.state.roleId = this.driverStats.role ?? null;
    this.state.coins = options.coins ?? 0;
    this.state.coinsCollected = options.coins ?? 0;
    this.state.throttle = 0;
    this.state.brake = 0;
    this.state.reversing = false;
    this.state.nitro = options.nitro ?? 1.0;
    this.state.mass = this.mass;
    this.state.armorRating = this.armorRating;
    this.state.ramPower = this.ramPower;
    this.state.knockbackResist = this.knockbackResist;
    this.state.steerAngle = 0;
    this.state.snowSpray = 0;
    this.state.airTime = 0;
    this.state.isStunting = false;
    this.state.stuntArmed = false;
    this.state.stuntSpinRad = 0;
    this.state.stuntCount = 0;
    this.state.hopTimer = 0;
    this.state.boostTimer = 0;
    this.state.boostMult = 1.0;
    this.state.wheels = WHEEL_OFFSETS.map((w) => ({
      name: w.name,
      isFront: w.isFront,
      isLeft: w.isLeft,
      grounded: false,
      compression: 0,
      springLength: this.restLength,
      surfaceId: SURFACE_IDS.ASPHALT,
      steerAngle: 0,
      snowSpray: 0,
      contactPoint: { x: 0, y: 0, z: 0 },
    }));

    this._driftState = {
      isDrifting: false,
      driftDir: 0,
      driftTime: 0,
      driftTier: DRIFT_TIERS.NONE,
      driftEntryBlend: 0,
      hopTimer: 0,
      wasDriftPressed: false,
    };
    this._driftSlipBlend = 0;
    this._invertedTimer = 0;
    this._wallContactTimer = 0;
    this._launchGraceTimer = 0;
    this._singleWheelTouchTimer = 0;
    this._activeBoosts = [];
    this._smoothedTopSpeed = this.baseTopSpeed;
    this._prevCompressions = [0, 0, 0, 0];
    this._rayResults = [
      new PhysicsRaycastResult(),
      new PhysicsRaycastResult(),
      new PhysicsRaycastResult(),
      new PhysicsRaycastResult(),
    ];

    // Preallocated scratch vectors to avoid GC pressure inside 60 Hz loop
    this._vPos = Vector3.Zero();
    this._vVel = Vector3.Zero();
    this._vAngVel = Vector3.Zero();
    this._vForward = new Vector3(0, 0, 1);
    this._vRight = new Vector3(1, 0, 0);
    this._vUp = new Vector3(0, 1, 0);
    this._vRayFrom = Vector3.Zero();
    this._vRayTo = Vector3.Zero();
    this._vForce = Vector3.Zero();
    this._vWorldPt = Vector3.Zero();
    this._vImpulse = Vector3.Zero();
    this._qRot = new Quaternion(0, 0, 0, 1);
    this._syncOrientationState();

    this.aggregate = null;
    if (scene?.getPhysicsEngine?.()) {
      const colliderMesh = options.colliderMesh ?? (this.node.getTotalVertices?.() > 0 ? this.node : null);
      const shapeType = colliderMesh ? PhysicsShapeType.CONVEX_HULL : PhysicsShapeType.BOX;
      const shapeOpts = colliderMesh
        ? {
            mesh: colliderMesh,
            mass: this.mass,
            friction: 0.02,
            restitution: 0.14,
          }
        : {
            extents: options.hullExtents ?? new Vector3(1.74, 0.72, 3.2),
            center: options.hullCenter ?? new Vector3(0, 0.18, 0),
            mass: this.mass,
            friction: 0.02,
            restitution: 0.14,
          };

      this.aggregate = new PhysicsAggregate(this.node, shapeType, shapeOpts, scene);
      const body = this.aggregate.body;
      body.setMotionType(PhysicsMotionType.DYNAMIC);
      const computed = body.computeMassProperties?.();
      const baseI = computed?.inertia;
      body.setMassProperties({
        mass: this.mass,
        centerOfMass: new Vector3(0, -0.06, 0),
        // Havok scales this unit-mass inertia by body mass internally.
        inertia: new Vector3(
          Math.max(baseI?.x ?? 0, 2.4),
          Math.max(baseI?.y ?? 0, 1.45),
          Math.max(baseI?.z ?? 0, 2.8)
        ),
      });
      body.setLinearDamping(0.04);
      body.setAngularDamping(1.9);
      body.setCollisionCallbackEnabled?.(true);
    }
  }

  /**
   * Step the vehicle simulation by dt seconds.
   *
   * @param {number} dt
   * @param {object} [input]
   * @param {Array<any>} [allVehicles]
   * @param {any} [trackOrArena]
   */
  step(dt, input = {}, allVehicles = [], trackOrArena = null) {
    const stepDt = clamp(dt || FIXED_DT, 0.001, 0.05);
    const body = this.aggregate?.body;
    const engine = this.scene?.getPhysicsEngine?.();
    const plugin = engine?.getPhysicsPlugin?.();

    // Sync basis vectors & velocities from node/body
    const pos = this.node.position;
    this._vPos.copyFrom(pos);
    if (this.node.rotationQuaternion) {
      this._qRot.copyFrom(this.node.rotationQuaternion);
    } else {
      Quaternion.FromEulerAnglesToRef(
        this.node.rotation?.x ?? 0,
        this.node.rotation?.y ?? 0,
        this.node.rotation?.z ?? 0,
        this._qRot
      );
    }

    Vector3.TransformNormalFromFloatsToRef(0, 0, 1, this._getRotationMatrix(this._qRot), this._vForward);
    Vector3.TransformNormalFromFloatsToRef(1, 0, 0, this._rotMat, this._vRight);
    Vector3.TransformNormalFromFloatsToRef(0, 1, 0, this._rotMat, this._vUp);
    this._vForward.normalize();
    this._vRight.normalize();
    this._vUp.normalize();

    if (body?.getLinearVelocityToRef) {
      body.getLinearVelocityToRef(this._vVel);
    }
    if (body?.getAngularVelocityToRef) {
      body.getAngularVelocityToRef(this._vAngVel);
    }

    const forwardSpeed = Vector3.Dot(this._vVel, this._vForward);
    const lateralSpeed = Vector3.Dot(this._vVel, this._vRight);
    const speedMps = this._vVel.length();

    // Spin-out status lock: temporarily removes throttle/steering/drift/nitro authority
    const isSpinningOut = (this.state.spinOutTimer || 0) > 0;
    this.state.spinOutTimer = Math.max(0, (this.state.spinOutTimer || 0) - stepDt);
    this.state.spinOutGraceTimer = Math.max(0, (this.state.spinOutGraceTimer || 0) - stepDt);
    this._wallContactTimer = Math.max(0, (this._wallContactTimer || 0) - stepDt);
    this._launchGraceTimer = Math.max(0, (this._launchGraceTimer || 0) - stepDt);
    this.state.wallContactTimer = this._wallContactTimer;
    this.state.coins = clamp(Math.floor(this.state.coins || 0), 0, 10);
    if ((this.state.coinsCollected || 0) < this.state.coins) {
      this.state.coinsCollected = this.state.coins;
    }
    const inputSuppressed = isSpinningOut || Boolean(this.state.eliminated);
    const activeInput = inputSuppressed
      ? { throttle: 0, brake: this.state.eliminated ? 1 : 0, steer: 0, drift: false, boost: false, nitro: false, stunt: false }
      : input;
    if (inputSuppressed && this._driftState?.isDrifting) {
      this._driftState.isDrifting = false;
      this._driftState.driftDir = 0;
      this._driftState.driftTime = 0;
      this._driftState.driftTier = DRIFT_TIERS.NONE;
    }

    // 1. 4-Wheel Raycast Suspension
    let groundedWheels = 0;
    let dragSum = 0;
    let maxCapSum = 0;
    let driftBonusSum = 0;
    let snowSprayMax = 0;
    let primarySurfaceId = SURFACE_IDS.ASPHALT;

    const rayLen = this.restLength + this.wheelRadius;
    const suspResults = [null, null, null, null];

    for (let i = 0; i < 4; i++) {
      const w = WHEEL_OFFSETS[i];
      this._localToWorld(w.x, w.y, w.z, this._vRayFrom);
      this._vRayTo.set(
        this._vRayFrom.x - this._vUp.x * rayLen,
        this._vRayFrom.y - this._vUp.y * rayLen,
        this._vRayFrom.z - this._vUp.z * rayLen
      );

      const rayRes = this._rayResults[i];
      rayRes.reset(this._vRayFrom, this._vRayTo);

      if (engine) {
        if (plugin && typeof plugin.raycast === 'function' && body?._pluginData?.hpBodyId) {
          plugin.raycast(this._vRayFrom, this._vRayTo, rayRes, { ignoreBody: body });
        } else {
          engine.raycastToRef(this._vRayFrom, this._vRayTo, rayRes);
        }
      }

      const hn = rayRes.hitNormalWorld;
      const hnLenSq = hn ? hn.x * hn.x + hn.y * hn.y + hn.z * hn.z : 0;
      const hitMotionType = rayRes.body?.getMotionType?.();
      const isDynamicBody = hitMotionType === PhysicsMotionType.DYNAMIC;
      const slopeOk = hnLenSq < 0.01 || (hn.y / Math.sqrt(hnLenSq)) >= 0.58;
      const validHit = rayRes.hasHit && rayRes.body !== body && !isDynamicBody && slopeOk;
      const sus = computeSuspensionForce({
        hit: validHit,
        hitDistance: rayRes.hitDistance,
        restLength: this.restLength,
        wheelRadius: this.wheelRadius,
        springStiffness: this.springStiffness,
        damperCompression: this.damperCompression,
        damperRebound: this.damperRebound,
        prevCompression: this._prevCompressions[i],
        dt: stepDt,
        maxForce: this.maxSuspensionForce,
      });

      this._prevCompressions[i] = sus.compression;
      suspResults[i] = sus;

      const wheelState = this.state.wheels[i];
      wheelState.grounded = sus.grounded;
      wheelState.compression = sus.compression;
      wheelState.springLength = sus.springLength;

      if (sus.grounded) {
        groundedWheels++;
        let surfaceId = resolveSurfaceFromMesh(rayRes.body?.transformNode);
        if (
          surfaceId === SURFACE_IDS.ASPHALT &&
          typeof trackOrArena?.getSurfaceAt === 'function'
        ) {
          const queried = trackOrArena.getSurfaceAt(rayRes.hitPointWorld);
          if (queried) surfaceId = queried;
        }
        const surf = getSurfaceProps(surfaceId);
        if (i === 0 || groundedWheels === 1) primarySurfaceId = surf.id;
        dragSum += surf.drag;
        maxCapSum += surf.maxSpeedCap;
        driftBonusSum += surf.driftBonus;
        snowSprayMax = Math.max(snowSprayMax, surf.snowSpray);

        wheelState.surfaceId = surf.id;
        wheelState.snowSpray = surf.snowSpray * clamp(speedMps / 22, 0, 1);
        wheelState.contactPoint.x = rayRes.hitPointWorld.x;
        wheelState.contactPoint.y = rayRes.hitPointWorld.y;
        wheelState.contactPoint.z = rayRes.hitPointWorld.z;
      } else {
        wheelState.surfaceId = SURFACE_IDS.ASPHALT;
        wheelState.snowSpray = 0;
      }
    }

    const grounded = groundedWheels > 0;
    const avgSurf = grounded
      ? {
          id: primarySurfaceId,
          drag: dragSum / groundedWheels,
          maxSpeedCap: maxCapSum / groundedWheels,
          driftBonus: driftBonusSum / groundedWheels,
        }
      : getSurfaceProps(SURFACE_IDS.ASPHALT);

    // Apply suspension + anti-roll bar forces per axle
    if (body && grounded) {
      const antiRollFront =
        (suspResults[0].compression - suspResults[1].compression) * this.antiRollStiffness;
      const antiRollRear =
        (suspResults[2].compression - suspResults[3].compression) * this.antiRollStiffness;
      const axleAntiRoll = [antiRollFront, -antiRollFront, antiRollRear, -antiRollRear];

      for (let i = 0; i < 4; i++) {
        if (!suspResults[i].grounded) continue;
        const w = WHEEL_OFFSETS[i];
        const fMag = clamp(suspResults[i].force + axleAntiRoll[i], 0, this.maxSuspensionForce);
        suspResults[i].normalLoad = fMag;
        this._localToWorld(w.x, w.y, w.z, this._vWorldPt);
        const normal = this._rayResults[i].hitNormalWorld;
        const nValid = normal && (normal.x * normal.x + normal.y * normal.y + normal.z * normal.z) >= 0.01;
        const nUse = nValid ? normal : this._vUp;
        this._vForce.set(nUse.x * fMag, nUse.y * fMag, nUse.z * fMag);
        body.applyForce(this._vForce, this._vWorldPt);
      }
    }

    // 2. Mid-Air Stunt Spin & Stunt Landing Boost (+0.9s surge + 15% nitro)
    const prevAirTime = this.state.airTime;
    if (!grounded) {
      this._singleWheelTouchTimer = 0;
      this.state.airTime += stepDt;
      if (isSpinningOut) {
        this.state.stuntArmed = false;
        this.state.isStunting = false;
      } else if (
        this.state.airTime >= 0.16 &&
        !this.state.stuntArmed &&
        (activeInput.stunt || activeInput.drift)
      ) {
        this.state.stuntArmed = true;
        this.state.isStunting = true;
        this._stuntSpinTarget = Math.PI * 2;
        this.state.stuntSpinRad = 0;
      }
      if (this.state.isStunting) {
        const targetSpin = this._stuntSpinTarget || Math.PI * 2;
        this.state.stuntSpinRad = Math.min(targetSpin, this.state.stuntSpinRad + stepDt * 13.5);
      }
    } else if (groundedWheels === 1 && !isSpinningOut && this.state.stuntArmed && this._singleWheelTouchTimer < 0.18) {
      // Preserve stuntArmed across a brief 1-wheel-first touchdown before remaining wheels settle
      this._singleWheelTouchTimer += stepDt;
    } else {
      this._singleWheelTouchTimer = 0;
      if (!isSpinningOut && groundedWheels >= 2 && prevAirTime >= 0.22 && this.state.stuntArmed) {
        this.state.stuntCount += 1;
        this.applyBoost(0.9, 1.24);
        this.state.stuntBoostTimer = 0.9;
        this.state.nitro = clamp(this.state.nitro + 0.15, 0, 1);
        this.events?.emit?.(EVENT_TYPES.STUNT_LAND, {
          vehicleId: this.id,
          airTime: prevAirTime,
          stuntCount: this.state.stuntCount,
        });
      }
      this.state.airTime = 0;
      this.state.isStunting = false;
      this.state.stuntArmed = false;
      this.state.stuntSpinRad = damp(this.state.stuntSpinRad, 0, 10, stepDt);
    }

    // 3. Hop-to-Drift with 3-tier Mini-Turbo (suppressed while spinning out)
    const driftNext = updateDriftState(this._driftState, activeInput, {
      dt: stepDt,
      speed: forwardSpeed,
      grounded,
      driftBonus: avgSurf.driftBonus * this.driverStats.driftChargeMult,
    });
    this._driftState = driftNext;

    if (driftNext.hopTriggered && body) {
      this._vImpulse.set(0, this.mass * 3.6, 0);
      body.applyImpulse(this._vImpulse, this._vPos);
      // Subtle yaw/roll entry kick into the turn for tactile hop-to-drift feel
      const hopSteer = clamp(activeInput.steer ?? 0, -1, 1);
      if (Math.abs(hopSteer) >= 0.12) {
        const yawKick = hopSteer * 0.45;
        const rollKick = -hopSteer * 0.35;
        this._vAngVel.set(
          this._vAngVel.x + this._vUp.x * yawKick + this._vForward.x * rollKick,
          this._vAngVel.y + this._vUp.y * yawKick + this._vForward.y * rollKick,
          this._vAngVel.z + this._vUp.z * yawKick + this._vForward.z * rollKick
        );
        body.setAngularVelocity(this._vAngVel);
      }
    }
    if (driftNext.releasedTurbo) {
      const turbo = driftNext.releasedTurbo;
      this.applyBoost(turbo.duration, turbo.mult);
      this.state.miniTurboTimer = turbo.duration;
      this.state.nitro = clamp(this.state.nitro + turbo.nitro, 0, 1);
      if (body && turbo.punch > 0) {
        const punchMag = this.mass * turbo.punch * this.driverStats.boostMult;
        this._vImpulse.set(
          this._vForward.x * punchMag,
          this._vForward.y * punchMag * 0.4,
          this._vForward.z * punchMag
        );
        body.applyImpulse(this._vImpulse, this._vPos);
      }
      this.events?.emit?.(EVENT_TYPES.DRIFT_TURBO, {
        vehicleId: this.id,
        tier: turbo.tier,
        name: turbo.name,
        duration: turbo.duration,
        mult: turbo.mult,
      });
    }

    // 4. Boost / Nitro / Status Timers
    if (this._activeBoosts.length > 0) {
      let maxRem = 0;
      let maxMult = 1.0;
      for (let i = this._activeBoosts.length - 1; i >= 0; i--) {
        const entry = this._activeBoosts[i];
        entry.remaining -= stepDt;
        if (entry.remaining <= 0) {
          this._activeBoosts.splice(i, 1);
        } else {
          if (entry.remaining > maxRem) maxRem = entry.remaining;
          if (entry.mult > maxMult) maxMult = entry.mult;
        }
      }
      this.state.boostTimer = maxRem;
      this.state.boostMult = maxMult;
    } else {
      this.state.boostTimer = Math.max(0, this.state.boostTimer - stepDt);
      if (this.state.boostTimer <= 0) {
        this.state.boostMult = 1.0;
      }
    }
    this.state.miniTurboTimer = Math.max(0, this.state.miniTurboTimer - stepDt);
    this.state.stuntBoostTimer = Math.max(0, this.state.stuntBoostTimer - stepDt);
    this.state.frozenTimer = Math.max(0, (this.state.frozenTimer ?? 0) - stepDt);
    this.state.empTimer = Math.max(0, (this.state.empTimer ?? 0) - stepDt);

    // 5. 3D Slipstream Cone (scaled by Santa slipstreamMult perk)
    const slipMult = Math.max(0.5, this.driverStats.slipstreamMult ?? 1.0);
    const slip = computeSlipstream(
      { id: this.id, position: this._vPos, forward: this._vForward, speedMps },
      allVehicles,
      this.state.slipstreamCharge,
      stepDt,
      {
        speedBonus: 0.14 * slipMult,
        buildTime: 1.4 / Math.sqrt(slipMult),
      }
    );
    this.state.slipstreamCharge = slip.charge;
    this.state.slipstreamActive = slip.active;

    const throttleRaw = clamp(activeInput.throttle ?? 0, -1, 1);
    const brakeIn = clamp(activeInput.brake ?? 0, 0, 1);
    const empBlocked = (this.state.empTimer ?? 0) > 0 && !(this.state.northStarTimer > 0);
    const rawNitroHeld = !isSpinningOut && !this.state.eliminated && !empBlocked && Boolean(activeInput.nitro || activeInput.boost);
    const canBurnNitro = rawNitroHeld && brakeIn <= 0.05;
    // Ignition hysteresis prevents empty-tank flicker when drifting/slipstreaming refills trickle
    const minNitroThreshold = this.state.nitroActive ? 0.004 : 0.06;
    const wantsNitro = grounded && canBurnNitro && this.state.nitro >= minNitroThreshold;
    this.state.nitroActive = wantsNitro;
    if (wantsNitro) {
      const nitroDurationScale = Math.max(0.5, (this.nitroCapacity / 100) * (this.driverStats.nitroDurationMult ?? 1.0));
      this.state.nitro = clamp(this.state.nitro - (stepDt * 0.36) / nitroDurationScale, 0, 1);
    } else if (!rawNitroHeld && (driftNext.isDrifting || slip.inCone || slip.active)) {
      // Smooth Nitro tank regeneration trickle (+2.5%/s while drifting or drafting when Nitro is released)
      this.state.nitro = clamp(this.state.nitro + stepDt * 0.025, 0, 1);
    }

    // 6. Gearbox, Engine Drive, Aero Drag & Downforce
    // Nitro and active speed-boost items automatically drive forward unless braking/reversing
    const boostAutoThrottle =
      !isSpinningOut &&
      !this.state.eliminated &&
      brakeIn <= 0.05 &&
      (wantsNitro ||
        this.state.boostTimer > 0 ||
        this.state.hyperShuntActive ||
        (this.state.northStarTimer ?? 0) > 0 ||
        (this.state.rocketTimer ?? 0) > 0);
    const throttleIn = boostAutoThrottle ? Math.max(throttleRaw, 1) : throttleRaw;
    const netThrottle = brakeIn > 0.05 ? -brakeIn : throttleIn;

    const coinMult = computeCoinSpeedMultiplier(this.state.coins);
    const nitroMult = wantsNitro ? 1.26 * this.nitroPowerMult * (this.driverStats.boostMult ?? 1.0) : 1.0;
    const activeBoostMult = Math.max(this.state.boostMult, nitroMult);
    const hazardScale =
      this.state.frozenTimer > 0 ? 0.55 : this.state.empTimer > 0 ? 0.72 : 1.0;
    const speedCapMult = activeInput.speedCapMult !== undefined
      ? clamp(activeInput.speedCapMult, 0.68, 1.15)
      : 1.0;

    const effectiveTopSpeed =
      this.baseTopSpeed *
      speedCapMult *
      coinMult *
      slip.topSpeedMult *
      activeBoostMult *
      avgSurf.maxSpeedCap *
      hazardScale;

    // Smooth top-speed cap blend (fast ramp up on boost, smooth bleed down on expiry/offroad)
    const capLambda = effectiveTopSpeed >= this._smoothedTopSpeed ? 16.0 : 5.5;
    this._smoothedTopSpeed = damp(this._smoothedTopSpeed, effectiveTopSpeed, capLambda, stepDt);
    const cappedTopSpeed = Math.max(4.0, this._smoothedTopSpeed);

    const gearbox = computeGearboxState(forwardSpeed, netThrottle, {
      topSpeed: this.baseTopSpeed,
      prevGear: this.state.gear ?? 1,
    });

    if (body) {
      if (grounded) {
        let longForce = 0;
        const miniTurboPunch = this.state.miniTurboTimer > 0 ? 1.28 : 1.0;
        if (netThrottle > 0.02) {
          const speedRatio = Math.max(0, forwardSpeed) / cappedTopSpeed;
          const capBlend = clamp((1.03 - speedRatio) / 0.11, 0, 1);
          if (capBlend > 0) {
            const headroom = clamp(1 - Math.pow(clamp(speedRatio, 0, 1), 3), 0.10, 1.25);
            const launchWindow = Math.max(1, this.baseTopSpeed * 0.45);
            const launchWeight = clamp(1 - Math.abs(forwardSpeed) / launchWindow, 0, 1);
            const launchMult = lerp(1.0, this.driverStats.launchAccelMult ?? 1.0, launchWeight);
            longForce =
              this.baseEngineForce *
              netThrottle *
              gearbox.torqueMultiplier *
              headroom *
              capBlend *
              activeBoostMult *
              miniTurboPunch *
              launchMult *
              hazardScale;
          }
          if (forwardSpeed > cappedTopSpeed * 1.03) {
            // Gentle engine-braking bleed when overspeeding after a boost ends
            longForce -= (forwardSpeed - cappedTopSpeed * 1.03) * this.mass * 1.35;
          }
        } else if (netThrottle < -0.02) {
          if (forwardSpeed > 1.2) {
            longForce = -this.brakeForce * Math.abs(netThrottle);
          } else if (forwardSpeed > -cappedTopSpeed * 0.42) {
            longForce = this.baseEngineForce * 0.72 * netThrottle;
          }
        }

        for (let i = 0; i < WHEEL_OFFSETS.length; i++) {
          if (!suspResults[i].grounded) continue;
          const wheel = this.state.wheels[i];
          const drag = getSurfaceProps(wheel.surfaceId).drag;
          const force = (longForce - forwardSpeed * this.rollingDragCoeff * drag) / WHEEL_OFFSETS.length;
          const ray = this._rayResults[i];
          const n = ray.hitNormalWorld;
          const slope = Vector3.Dot(this._vForward, n);
          this._vForce.set(
            (this._vForward.x - n.x * slope) * force,
            (this._vForward.y - n.y * slope) * force,
            (this._vForward.z - n.z * slope) * force
          );
          body.applyForce(this._vForce, ray.hitPointWorld);
        }
      }

      // Quadratic aerodynamic drag & downforce
      if (speedMps > 0.1) {
        const dragMag = this.aeroDragCoeff * speedMps * speedMps * avgSurf.drag;
        this._vForce.set(
          (-this._vVel.x / speedMps) * dragMag,
          (-this._vVel.y / speedMps) * dragMag * 0.35,
          (-this._vVel.z / speedMps) * dragMag
        );
        body.applyForce(this._vForce, this._vPos);
      }

      const downForceMag = this.downforceCoeff * forwardSpeed * forwardSpeed;
      this._vForce.set(0, -downForceMag, 0);
      body.applyForce(this._vForce, this._vPos);
    }

    // 7. Speed-Sensitive Steering + Pacejka Lateral Grip + Countersteer Assist + Air Leveling
    const steerInput = clamp(activeInput.steer ?? 0, -1, 1);
    const steerAngle = computeSteerAngleRad(steerInput, forwardSpeed, this.baseTopSpeed);
    this.state.steerAngle = steerAngle;
    this.state.wheels[0].steerAngle = steerAngle;
    this.state.wheels[1].steerAngle = steerAngle;

    // Progressive rear-slip blend for smooth drift entry & exit
    this._driftSlipBlend = damp(
      this._driftSlipBlend,
      driftNext.isDrifting ? 1 : 0,
      driftNext.isDrifting ? 11.0 : 14.0,
      stepDt
    );
    this.state.driftBlend = this._driftSlipBlend;

    // Track prolonged inversion (up.y < 0.35 for > 1.0s) for automatic upright recovery
    if (this._vUp.y < 0.35) {
      this._invertedTimer += stepDt;
    } else {
      this._invertedTimer = Math.max(0, this._invertedTimer - stepDt * 0.8);
    }

    if (this._invertedTimer > 1.0) {
      this._invertedTimer = 0;
      const fx = Math.hypot(this._vForward.x, this._vForward.z) > 0.2 ? this._vForward.x : this._vRight.z;
      const fz = Math.hypot(this._vForward.x, this._vForward.z) > 0.2 ? this._vForward.z : -this._vRight.x;
      const recoverYaw = Math.atan2(fx, fz);
      const uprightQuat = Quaternion.FromEulerAngles(0, recoverYaw, 0);
      const recoverPos = { x: this._vPos.x, y: this._vPos.y + 1.15, z: this._vPos.z };
      const recoverVel = { x: this._vVel.x * 0.5, y: 0, z: this._vVel.z * 0.5 };
      if (this.aggregate) {
        teleportBody(plugin, this.aggregate, recoverPos, uprightQuat, recoverVel, { x: 0, y: 0, z: 0 });
      } else if (this.node) {
        this.node.position.set(recoverPos.x, recoverPos.y, recoverPos.z);
        this.node.rotationQuaternion?.copyFrom(uprightQuat);
      }
      this._vPos.set(recoverPos.x, recoverPos.y, recoverPos.z);
      this._vVel.set(recoverVel.x, recoverVel.y, recoverVel.z);
      this._vAngVel.set(0, 0, 0);
      this._prevCompressions.fill(0);
      this._driftState.isDrifting = false;
      this._driftState.driftDir = 0;
      this._driftState.driftTime = 0;
      this._driftState.driftTier = DRIFT_TIERS.NONE;
      this._syncOrientationState();
      this.state.invulnTimer = Math.max(this.state.invulnTimer || 0, 0.6);
    } else if (body && grounded) {
      const driftGripScale = lerp(1.0, 0.66, this._driftSlipBlend);
      const spinGripScale = isSpinningOut ? 0.32 : 1.0;
      const freezeGripScale = this.state.frozenTimer > 0 ? 0.32 : 1.0;
      const gripScale = this.gripMult * driftGripScale * spinGripScale * freezeGripScale;

      const slipAngle = Math.atan2(lateralSpeed, Math.max(3.0, Math.abs(forwardSpeed)));
      for (let i = 0; i < WHEEL_OFFSETS.length; i++) {
        if (!suspResults[i].grounded) continue;
        const wheel = this.state.wheels[i];
        const normalLoad = Math.max(this.mass * 14 / WHEEL_OFFSETS.length, suspResults[i].normalLoad);
        const grip = getSurfaceProps(wheel.surfaceId).grip * gripScale;
        const force = -computePacejkaLateralForce(slipAngle, normalLoad, grip);
        const ray = this._rayResults[i];
        const n = ray.hitNormalWorld;
        const slope = Vector3.Dot(this._vRight, n);
        this._vForce.set(
          (this._vRight.x - n.x * slope) * force,
          (this._vRight.y - n.y * slope) * force,
          (this._vRight.z - n.z * slope) * force
        );
        body.applyForce(this._vForce, ray.hitPointWorld);
      }

      // Crisper low-speed yaw steering, countersteer assist & progressive drift yaw blend
      const speedTurnFactor = clamp(Math.abs(forwardSpeed) / 4.2, 0, 1);
      const lowSpeedGain = lerp(1.38, 1.0, clamp(Math.abs(forwardSpeed) / 18, 0, 1));
      const revSign = forwardSpeed < -1.0 ? -1 : 1;
      const freezeSteerScale = this.state.frozenTimer > 0 ? 0.30 : 1.0;

      const normalYawRate =
        (steerAngle / (32 * DEG2RAD)) * 2.45 * lowSpeedGain * revSign * speedTurnFactor * freezeSteerScale;
      const baseDriftYaw = driftNext.driftDir * 1.48;
      const modYaw = steerInput * 0.74;
      const driftYawRate = (baseDriftYaw + modYaw) * speedTurnFactor * freezeSteerScale;

      let targetYawRate = lerp(normalYawRate, driftYawRate, this._driftSlipBlend);

      // Hyper Shunt autopilot smooth yaw alignment along track tangent
      if (this.state.hyperShuntActive && this.state.hyperShuntDir && !isSpinningOut) {
        const hd = this.state.hyperShuntDir;
        const hLen = Math.hypot(hd.x || 0, hd.z || 0);
        if (hLen > 1e-4) {
          const hx = hd.x / hLen;
          const hz = hd.z / hLen;
          const crossY = this._vForward.z * hx - this._vForward.x * hz;
          const dotXZ = this._vForward.x * hx + this._vForward.z * hz;
          const yawErr = Math.atan2(crossY, dotXZ);
          targetYawRate = clamp(yawErr * 5.2, -3.4, 3.4) + steerInput * 0.45;
        }
      }

      // Countersteer assist when sliding outside drift (e.g. black ice or snap oversteer)
      let yawGain = 9.5 * lowSpeedGain;
      if (isSpinningOut) {
        const spinSign = Math.sign(Vector3.Dot(this._vAngVel, this._vUp) || 1);
        targetYawRate = spinSign * (this.state.spinOutTimer > 0.25 ? 5.2 : 0.8);
        yawGain = 2.0;
      } else if (!driftNext.isDrifting && Math.abs(forwardSpeed) > 6 && Math.abs(lateralSpeed) > 1.8) {
        if (steerInput * lateralSpeed > 0.05) {
          const slideNorm = clamp(Math.abs(lateralSpeed) / 10, 0, 1);
          yawGain *= 1 + slideNorm * 0.52;
        } else if (Math.abs(steerInput) < 0.15) {
          targetYawRate += (forwardSpeed >= 0 ? 1 : -1) * clamp(slipAngle * 0.45, -0.5, 0.5) * clamp(Math.abs(forwardSpeed) / 16, 0, 1);
        }
      }

      const currentYawRate = Vector3.Dot(this._vAngVel, this._vUp);
      const blendedYawRate = damp(
        currentYawRate,
        targetYawRate,
        yawGain * (groundedWheels / WHEEL_OFFSETS.length),
        stepDt
      );
      const yawDelta = clamp(blendedYawRate - currentYawRate, -22 * stepDt, 22 * stepDt);
      const rollDamp = -Vector3.Dot(this._vAngVel, this._vForward) * 8.5;
      const pitchDamp = -Vector3.Dot(this._vAngVel, this._vRight) * 6.5;

      // Uprightness spring: cross(chassisUp, worldUp) = (-up.z, 0, +up.x)
      const antiFlip = this._vUp.y < 0.85 ? 20.0 : 5.5;

      this._vAngVel.set(
        this._vAngVel.x + this._vUp.x * yawDelta + this._vForward.x * rollDamp * stepDt + this._vRight.x * pitchDamp * stepDt - this._vUp.z * antiFlip * stepDt,
        this._vAngVel.y + this._vUp.y * yawDelta + this._vForward.y * rollDamp * stepDt + this._vRight.y * pitchDamp * stepDt,
        this._vAngVel.z + this._vUp.z * yawDelta + this._vForward.z * rollDamp * stepDt + this._vRight.z * pitchDamp * stepDt + this._vUp.x * antiFlip * stepDt
      );
      body.setAngularVelocity(this._vAngVel);
    } else if (body && !grounded) {
      // Airborne pitch/roll leveling over ramps & mega-jump + anti-flip self-righting torque
      const targetFwdY = clamp(-this._vVel.y * 0.012, -0.18, 0.20);
      const pitchError = clamp(this._vForward.y - targetFwdY, -0.8, 0.8);
      const pitchRate = Vector3.Dot(this._vAngVel, this._vRight);
      const rollRate = Vector3.Dot(this._vAngVel, this._vForward);

      const pitchLevel = pitchError * 5.2 - pitchRate * 5.5;
      const rollLevel = -this._vRight.y * 9.0 - rollRate * 7.5;
      const antiFlipAir = this._vUp.y < 0.82 ? 18.0 : 5.0;

      this._vAngVel.set(
        this._vAngVel.x + this._vRight.x * pitchLevel * stepDt + this._vForward.x * rollLevel * stepDt - this._vUp.z * antiFlipAir * stepDt,
        this._vAngVel.y + this._vRight.y * pitchLevel * stepDt + this._vForward.y * rollLevel * stepDt,
        this._vAngVel.z + this._vRight.z * pitchLevel * stepDt + this._vForward.z * rollLevel * stepDt + this._vUp.x * antiFlipAir * stepDt
      );
      body.setAngularVelocity(this._vAngVel);
    }

    // 8. Update Telemetry Snapshot
    this.state.position.x = this._vPos.x;
    this.state.position.y = this._vPos.y;
    this.state.position.z = this._vPos.z;
    this.state.velocity.x = this._vVel.x;
    this.state.velocity.y = this._vVel.y;
    this.state.velocity.z = this._vVel.z;
    this.state.forward.x = this._vForward.x;
    this.state.forward.y = this._vForward.y;
    this.state.forward.z = this._vForward.z;
    this.state.up.x = this._vUp.x;
    this.state.up.y = this._vUp.y;
    this.state.up.z = this._vUp.z;
    this.state.right.x = this._vRight.x;
    this.state.right.y = this._vRight.y;
    this.state.right.z = this._vRight.z;

    this.state.speedMps = speedMps;
    this.state.forwardSpeedMps = forwardSpeed;
    // Clamp sub-0.6 km/h Havok resting micro-jitter to clean 0 KM/H while idle (BUG-07)
    const rawKmh = Math.hypot(this._vVel.x, this._vVel.z) * 3.6;
    const isIdlingAtRest = Math.abs(netThrottle) < 0.02 && rawKmh < 0.65 && grounded;
    this.state.speedKmh = isIdlingAtRest ? 0 : rawKmh;
    this.state.throttle = clamp(netThrottle, 0, 1);
    this.state.brake = clamp(Math.max(brakeIn, netThrottle < 0 ? -netThrottle : 0), 0, 1);
    this.state.reversing = forwardSpeed < -0.35 || gearbox.gear === 0 || gearbox.gear === 'R';
    this.state.gear = gearbox.gear;
    this.state.rpmNorm = gearbox.rpmNorm;
    this.state.grounded = grounded;
    this.state.groundCount = groundedWheels;
    this.state.surfaceId = avgSurf.id;
    this.state.snowSpray = grounded ? snowSprayMax * clamp(speedMps / 22, 0, 1) : 0;

    this.state.driftActive = driftNext.isDrifting;
    this.state.driftDir = driftNext.driftDir;
    this.state.driftTime = driftNext.driftTime;
    this.state.driftTier = driftNext.driftTier;
    this.state.hopTimer = driftNext.hopTimer;
  }

  /**
   * @returns {object}
   */
  getState() {
    return this.state;
  }

  _syncOrientationState() {
    if (!this.node || !this.state) return;
    if (this.node.position) {
      this._vPos.copyFrom(this.node.position);
      this.state.position.x = this._vPos.x;
      this.state.position.y = this._vPos.y;
      this.state.position.z = this._vPos.z;
    }
    if (this.node.rotationQuaternion) {
      this._qRot.copyFrom(this.node.rotationQuaternion);
    } else {
      Quaternion.FromEulerAnglesToRef(
        this.node.rotation?.x ?? 0,
        this.node.rotation?.y ?? 0,
        this.node.rotation?.z ?? 0,
        this._qRot
      );
    }
    if (!this.state.quaternion) {
      this.state.quaternion = { x: 0, y: 0, z: 0, w: 1 };
    }
    this.state.quaternion.x = this._qRot.x;
    this.state.quaternion.y = this._qRot.y;
    this.state.quaternion.z = this._qRot.z;
    this.state.quaternion.w = this._qRot.w;

    Vector3.TransformNormalFromFloatsToRef(0, 0, 1, this._getRotationMatrix(this._qRot), this._vForward);
    Vector3.TransformNormalFromFloatsToRef(1, 0, 0, this._rotMat, this._vRight);
    Vector3.TransformNormalFromFloatsToRef(0, 1, 0, this._rotMat, this._vUp);
    this._vForward.normalize();
    this._vRight.normalize();
    this._vUp.normalize();

    this.state.forward.x = this._vForward.x;
    this.state.forward.y = this._vForward.y;
    this.state.forward.z = this._vForward.z;
    this.state.right.x = this._vRight.x;
    this.state.right.y = this._vRight.y;
    this.state.right.z = this._vRight.z;
    this.state.up.x = this._vUp.x;
    this.state.up.y = this._vUp.y;
    this.state.up.z = this._vUp.z;
  }

  /** Limit upward wall climb while retaining collision pitch and roll. */
  postPhysicsStabilize() {
    const body = this.aggregate?.body;
    if (!body || this.state.eliminated || this.state.isStunting || this._launchGraceTimer > 0 || this._wallContactTimer <= 0) return;
    body.getLinearVelocityToRef(this._vVel);
    if (this._vVel.y > 0.45) {
      this._vVel.y = 0.45;
      body.setLinearVelocity(this._vVel);
    }
  }

  /**
   * Teleport vehicle safely via Havok HP_Body_SetQTransform and clear transient timers.
   */
  teleport(pos, quat, linVel = { x: 0, y: 0, z: 0 }, angVel = { x: 0, y: 0, z: 0 }) {
    const plugin = this.scene?.getPhysicsEngine?.()?.getPhysicsPlugin?.();
    if (this.aggregate) {
      teleportBody(plugin, this.aggregate, pos, quat, linVel, angVel);
    }
    if (this.node) {
      if (this.node.position?.set) {
        this.node.position.set(pos.x, pos.y, pos.z);
      } else {
        this.node.position = new Vector3(pos.x, pos.y, pos.z);
      }
      if (quat) {
        if (this.node.rotationQuaternion?.set) {
          this.node.rotationQuaternion.set(quat.x, quat.y, quat.z, quat.w);
        } else {
          this.node.rotationQuaternion = new Quaternion(quat.x, quat.y, quat.z, quat.w);
        }
      }
    }
    this.node?.computeWorldMatrix?.(true);

    this.state.position.x = pos.x;
    this.state.position.y = pos.y;
    this.state.position.z = pos.z;
    this.state.velocity.x = linVel.x;
    this.state.velocity.y = linVel.y;
    this.state.velocity.z = linVel.z;
    this._vVel.set(linVel.x, linVel.y, linVel.z);
    this.state.speedMps = this._vVel.length();
    this.state.speedKmh = Math.hypot(linVel.x, linVel.z) * 3.6;
    this._syncOrientationState();
    this.state.forwardSpeedMps = Vector3.Dot(this._vVel, this._vForward);

    this.state.airTime = 0;
    this.state.isStunting = false;
    this.state.stuntArmed = false;
    this.state.stuntSpinRad = 0;
    this._prevCompressions.fill(0);
    this._driftSlipBlend = 0;
    this._invertedTimer = 0;
    this._wallContactTimer = 0;
    this._launchGraceTimer = 0;
    this._singleWheelTouchTimer = 0;
    this._activeBoosts = [];
    this.state.boostTimer = 0;
    this.state.boostMult = 1.0;
    this._smoothedTopSpeed = this.baseTopSpeed;
    this._driftState = {
      isDrifting: false,
      driftDir: 0,
      driftTime: 0,
      driftTier: DRIFT_TIERS.NONE,
      driftEntryBlend: 0,
      hopTimer: 0,
      wasDriftPressed: false,
    };
    this.state.driftActive = false;
    this.state.driftDir = 0;
    this.state.driftTime = 0;
    this.state.driftTier = DRIFT_TIERS.NONE;
    this.state.nitroActive = false;
    this.state.hyperShuntActive = false;
    this.state.hyperShuntDir = null;
    this.state.spinOutTimer = 0;
    this.state.spinOutGraceTimer = 0;
  }

  /**
   * Apply a world-space impulse to the vehicle body.
   *
   * @param {{x:number,y:number,z:number}} vec
   * @param {{x:number,y:number,z:number}} [worldPoint]
   */
  applyImpulse(vec, worldPoint = null) {
    const body = this.aggregate?.body;
    if (!body || !vec || !Number.isFinite(vec.x) || !Number.isFinite(vec.y) || !Number.isFinite(vec.z)) return;
    if (vec.y > this.mass * 1.0) {
      this._launchGraceTimer = Math.max(this._launchGraceTimer || 0, 0.35);
    }
    this._vImpulse.set(vec.x, vec.y, vec.z);
    if (worldPoint && Number.isFinite(worldPoint.x) && Number.isFinite(worldPoint.y) && Number.isFinite(worldPoint.z)) {
      this._vWorldPt.set(worldPoint.x, worldPoint.y, worldPoint.z);
      body.applyImpulse(this._vImpulse, this._vWorldPt);
    } else {
      body.applyImpulse(this._vImpulse, this.node.position);
    }
  }

  /**
   * Trigger or extend a temporary speed/acceleration boost.
   *
   * @param {number} duration
   * @param {number} [mult=1.25]
   */
  applyBoost(duration, mult = 1.25) {
    if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(mult)) return;
    const existing = this._activeBoosts.find((b) => Math.abs(b.mult - mult) < 1e-4);
    if (existing) {
      existing.remaining = Math.max(existing.remaining, duration);
    } else {
      this._activeBoosts.push({ remaining: duration, mult });
    }
    this.state.boostTimer = Math.max(this.state.boostTimer || 0, duration);
    this.state.boostMult = Math.max(this.state.boostMult || 1.0, mult);
  }

  setCoins(count) {
    const val = Math.max(0, Math.floor(Number(count) || 0));
    this.state.coins = Math.min(10, val);
    return this.state.coins;
  }

  addCoins(delta) {
    const d = Math.floor(Number(delta) || 0);
    if (d > 0) {
      this.state.coinsCollected = (this.state.coinsCollected || 0) + d;
    }
    return this.setCoins((this.state.coins || 0) + d);
  }

  dispose() {
    if (this.aggregate) {
      this.aggregate.dispose();
      this.aggregate = null;
    }
    if (Array.isArray(this._rayResults)) {
      for (let i = 0; i < this._rayResults.length; i++) {
        this._rayResults[i].reset();
      }
    }
  }

  _getRotationMatrix(quat) {
    if (!this._rotMat) {
      const m = new Float32Array(16);
      this._rotMat = { m };
    }
    const x = quat.x, y = quat.y, z = quat.z, w = quat.w;
    const xx = x * x, yy = y * y, zz = z * z;
    const xy = x * y, xz = x * z, yz = y * z;
    const wx = w * x, wy = w * y, wz = w * z;
    const m = this._rotMat.m;
    m[0] = 1 - 2 * (yy + zz);
    m[1] = 2 * (xy + wz);
    m[2] = 2 * (xz - wy);
    m[3] = 0;
    m[4] = 2 * (xy - wz);
    m[5] = 1 - 2 * (xx + zz);
    m[6] = 2 * (yz + wx);
    m[7] = 0;
    m[8] = 2 * (xz + wy);
    m[9] = 2 * (yz - wx);
    m[10] = 1 - 2 * (xx + yy);
    m[11] = 0;
    m[12] = 0;
    m[13] = 0;
    m[14] = 0;
    m[15] = 1;
    return this._rotMat;
  }

  _localToWorld(lx, ly, lz, out) {
    out.set(
      this._vPos.x + this._vRight.x * lx + this._vUp.x * ly + this._vForward.x * lz,
      this._vPos.y + this._vRight.y * lx + this._vUp.y * ly + this._vForward.y * lz,
      this._vPos.z + this._vRight.z * lx + this._vUp.z * ly + this._vForward.z * lz
    );
    return out;
  }
}
