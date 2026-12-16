import { UniversalCamera, Vector3 } from '../../vendor/babylon.js';
import { DEG2RAD, clamp, damp, lerp, normalizeTo, rotateAroundAxisTo, wrapAngle } from '../core/math.js';

const WORLD_UP = { x: 0, y: 1, z: 0 };

/**
 * Pure camera math for chase camera placement, FOV expansion, hill pitch,
 * portrait mobile adaptation, rear-view look-back, and battle lock-on bias.
 * Zero Babylon dependency so Node unit tests can verify directly.
 *
 * @param {object} params
 */
export function computeChaseCameraTarget(params = {}) {
  const pos = params.pos || { x: 0, y: 0, z: 0 };
  const rawForward = params.forward || { x: 0, y: 0, z: 1 };
  const vel = params.velocity || { x: 0, y: 0, z: 0 };
  const speed = params.speed ?? Math.hypot(vel.x || 0, vel.y || 0, vel.z || 0);
  const maxSpeed = Math.max(10, params.maxSpeed ?? 55);
  const nitroActive = Boolean(params.nitroActive);
  const boostIntensity = clamp(params.boostIntensity ?? (nitroActive ? 1 : 0), 0, 1);
  const lookBack = Boolean(params.lookBack);
  const aspect = params.aspect ?? 16 / 9;
  const fovBaseDeg = params.fovBaseDeg ?? 58;
  const fovNitroDeg = params.fovNitroDeg ?? 74;

  // Normalize horizontal forward
  const fwdFlat = normalizeTo({ x: 0, y: 0, z: 1 }, { x: rawForward.x || 0, y: 0, z: rawForward.z || 0 });
  const velHorizLen = Math.hypot(vel.x || 0, vel.z || 0);

  // Blend chase direction behind velocity vector when moving fast
  let chaseDir = { x: fwdFlat.x, y: 0, z: fwdFlat.z };
  if (!lookBack && velHorizLen > 3.5 && speed > 4) {
    const velFlat = { x: vel.x / velHorizLen, y: 0, z: vel.z / velHorizLen };
    // Only follow velocity when mostly moving forward (not reversing)
    if (velFlat.x * fwdFlat.x + velFlat.z * fwdFlat.z > 0.15) {
      const velWeight = clamp((velHorizLen - 3.5) / 18, 0, 0.55);
      chaseDir = normalizeTo(
        { x: 0, y: 0, z: 1 },
        {
          x: lerp(fwdFlat.x, velFlat.x, velWeight),
          y: 0,
          z: lerp(fwdFlat.z, velFlat.z, velWeight),
        }
      );
    }
  }

  // Instant 180-degree rear-view flip
  if (lookBack) {
    chaseDir = { x: -fwdFlat.x, y: 0, z: -fwdFlat.z };
  }

  // Battle Lock-On soft yaw bias toward nearest rival or Crown holder
  let lockOnBiasRad = 0;
  if (!lookBack) {
    if (typeof params.lockOnBiasRad === 'number') {
      lockOnBiasRad = clamp(params.lockOnBiasRad, -0.24, 0.24);
    } else if (params.lockOnTarget) {
      const dx = params.lockOnTarget.x - pos.x;
      const dz = params.lockOnTarget.z - pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 2 && dist < 85) {
        const targetYaw = Math.atan2(dx, dz);
        const curYaw = Math.atan2(chaseDir.x, chaseDir.z);
        const delta = wrapAngle(targetYaw - curYaw);
        if (Math.abs(delta) < Math.PI * 0.65) {
          lockOnBiasRad = clamp(delta * 0.28, -0.22, 0.22);
        }
      }
    }
    if (Math.abs(lockOnBiasRad) > 1e-4) {
      chaseDir = rotateAroundAxisTo({ x: 0, y: 0, z: 1 }, chaseDir, WORLD_UP, lockOnBiasRad);
    }
  }

  // Portrait mobile distance & FOV adaptation
  const portraitFactor = aspect > 0 && aspect < 0.88
    ? clamp((0.88 - aspect) / 0.45, 0, 1)
    : 0;

  // FOV expansion (58° -> 74° on nitro, plus mild speed push & portrait widening)
  const speedNorm = clamp(speed / maxSpeed, 0, 1);
  const boostMix = nitroActive ? 1 : clamp(Math.max(boostIntensity, speedNorm * 0.35), 0, 1);
  const fovDeg = lerp(fovBaseDeg, fovNitroDeg, boostMix) + portraitFactor * 8.5;
  const fovRad = fovDeg * DEG2RAD;

  // Subtle camera roll into turns & drifts (0..3.5 deg)
  let rollDeg = 0;
  if (!lookBack) {
    const speedRollScale = clamp(speed / 14, 0, 1);
    let turnSignal = 0;
    if (params.steerAngle !== undefined || params.driftActive) {
      const steerPart = clamp((params.steerAngle || 0) * 1.9, -0.9, 0.9);
      const driftPart = params.driftActive ? Math.sign(params.driftDir || 0) * 0.55 : 0;
      turnSignal = clamp(steerPart + driftPart, -1, 1);
    } else if (velHorizLen > 4) {
      const slipCross = fwdFlat.x * chaseDir.z - fwdFlat.z * chaseDir.x;
      turnSignal = clamp(slipCross * 3.2, -1, 1);
    }
    rollDeg = clamp(turnSignal * 3.5 * speedRollScale, -3.5, 3.5);
  }
  const rollRad = rollDeg * DEG2RAD;

  // Hill pitch compensation & speed-responsive chase distance
  const pitch = params.hillPitch !== undefined
    ? clamp(params.hillPitch, -0.55, 0.55)
    : Math.asin(clamp(rawForward.y || 0, -0.55, 0.55));

  const speedDistPull = lookBack ? 0 : speedNorm * 0.85;
  const baseDist = (lookBack ? 6.2 : 6.45 + speedDistPull) + portraitFactor * 1.85 - boostMix * 0.32;
  const baseHeight = (lookBack ? 2.55 : 2.72 + speedNorm * 0.14) + portraitFactor * 0.55 + Math.max(0, -pitch) * 1.8;

  const camX = pos.x - chaseDir.x * baseDist;
  const camY = pos.y + baseHeight - Math.sin(pitch) * 1.5;
  const camZ = pos.z - chaseDir.z * baseDist;

  const lookAhead = lookBack ? 6.0 : 8.5 + speedNorm * 1.5;
  const targetX = pos.x + chaseDir.x * lookAhead;
  const targetY = pos.y + 1.15 + Math.sin(pitch) * 2.6;
  const targetZ = pos.z + chaseDir.z * lookAhead;

  return {
    position: { x: camX, y: camY, z: camZ },
    target: { x: targetX, y: targetY, z: targetZ },
    fovDeg,
    fovRad,
    rollDeg,
    rollRad,
    lookBack,
    lockOnBiasRad,
    portraitFactor,
    chaseDir,
  };
}

/**
 * Pure helper: compute split-screen camera viewports (side-by-side on landscape, stacked on portrait).
 * @param {number} [aspect=16/9]
 * @returns {[{x:number,y:number,width:number,height:number}, {x:number,y:number,width:number,height:number}]}
 */
export function computeSplitViewports(aspect = 16 / 9) {
  if (aspect >= 1.0) {
    // Left half = Player 1, Right half = Player 2
    return [
      { x: 0, y: 0, width: 0.5, height: 1 },
      { x: 0.5, y: 0, width: 0.5, height: 1 },
    ];
  }
  // Portrait: Top half = Player 1 (Babylon y=0.5..1), Bottom half = Player 2 (y=0..0.5)
  return [
    { x: 0, y: 0.5, width: 1, height: 0.5 },
    { x: 0, y: 0, width: 1, height: 0.5 },
  ];
}

export class CameraRig {
  constructor(scene, options = {}) {
    this.scene = scene || null;
    this.mode = options.mode || 'chase'; // 'chase' | 'hood' | 'garage'
    this.driveMode = 'chase'; // 'chase' | 'hood'
    this.driveModeP2 = 'chase';
    this.lookBack = false;
    this.lookBackP2 = false;
    this._wasLookBack = false;
    this._wasLookBackP2 = false;
    this.splitScreen = false;

    this.fovBaseDeg = options.fovBaseDeg ?? 58;
    this.fovNitroDeg = options.fovNitroDeg ?? 74;

    this.turntablePos = { ...(options.turntablePos || { x: 0, y: 0.4, z: 0 }) };
    this.garageYaw = options.garageYaw ?? 0.65;
    this.garagePitch = options.garagePitch ?? 0.24;
    this.garageRadius = options.garageRadius ?? 6.8;
    this.garageAutoOrbit = true;
    this._dragging = false;
    this._lastPointerX = 0;
    this._lastPointerY = 0;

    this.lockOnTarget = null;
    this.lockOnEnabled = false;

    this._shakeTime = 0;
    this._shakeDuration = 0;
    this._shakeIntensity = 0;

    this._curPos = { x: 0, y: 4, z: -8 };
    this._curTarget = { x: 0, y: 1, z: 4 };
    this._curFovRad = this.fovBaseDeg * DEG2RAD;
    this._curRollRad = 0;
    this._wasGrounded = true;
    this._prevVelY = 0;
    this._landingDip = 0;
    this._landingDipVel = 0;
    this._initialized = false;

    this._curPosP2 = { x: 0, y: 4, z: -8 };
    this._curTargetP2 = { x: 0, y: 1, z: 4 };
    this._curFovRadP2 = this.fovBaseDeg * DEG2RAD;
    this._curRollRadP2 = 0;
    this._wasGroundedP2 = true;
    this._prevVelYP2 = 0;
    this._landingDipP2 = 0;
    this._landingDipVelP2 = 0;
    this._initializedP2 = false;

    if (this.scene) {
      this.camera = new UniversalCamera('santaRaceCamera', new Vector3(0, 4, -8), this.scene);
      this.camera.minZ = 0.25;
      this.camera.maxZ = 2400;
      this.camera.fov = this._curFovRad;
      this.camera.setTarget(new Vector3(0, 1, 4));
      this.scene.activeCamera = this.camera;

      this.cameraP2 = new UniversalCamera('santaRaceCameraP2', new Vector3(0, 4, -8), this.scene);
      this.cameraP2.minZ = 0.25;
      this.cameraP2.maxZ = 2400;
      this.cameraP2.fov = this._curFovRadP2;
      this.cameraP2.setTarget(new Vector3(0, 1, 4));
    } else {
      this.camera = null;
      this.cameraP2 = null;
    }

    this._canvas = null;
    this._onPointerDown = null;
    this._onPointerMove = null;
    this._onPointerUp = null;
    this._onWheel = null;
    if (options.canvas) {
      this.attachControls(options.canvas);
    }
  }

  attachControls(canvas) {
    if (!canvas || this._canvas === canvas) return;
    this.detachControls();
    this._canvas = canvas;

    this._onPointerDown = (e) => {
      if (this.mode !== 'garage') return;
      this._dragging = true;
      this._lastPointerX = e.clientX;
      this._lastPointerY = e.clientY;
    };
    this._onPointerMove = (e) => {
      if (!this._dragging || this.mode !== 'garage') return;
      const dx = e.clientX - this._lastPointerX;
      const dy = e.clientY - this._lastPointerY;
      this._lastPointerX = e.clientX;
      this._lastPointerY = e.clientY;
      this.garageYaw -= dx * 0.008;
      this.garagePitch = clamp(this.garagePitch + dy * 0.005, 0.08, 0.72);
    };
    this._onPointerUp = () => {
      this._dragging = false;
    };
    this._onWheel = (e) => {
      if (this.mode !== 'garage') return;
      this.garageRadius = clamp(this.garageRadius + e.deltaY * 0.004, 4.4, 11.5);
    };

    canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    canvas.addEventListener('wheel', this._onWheel, { passive: true });
  }

  detachControls() {
    if (!this._canvas) return;
    this._canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    this._canvas.removeEventListener('wheel', this._onWheel);
    this._canvas = null;
  }

  setMode(mode) {
    if (mode === 'chase' || mode === 'hood') {
      this.driveMode = mode;
      this.mode = mode;
      this._dragging = false;
    } else if (mode === 'garage') {
      this.mode = 'garage';
      this._dragging = false;
    }
  }

  cycleDriveMode(playerIndex = 0) {
    if (playerIndex === 1) {
      this.driveModeP2 = this.driveModeP2 === 'chase' ? 'hood' : 'chase';
      return this.driveModeP2;
    }
    this.driveMode = this.driveMode === 'chase' ? 'hood' : 'chase';
    if (this.mode !== 'garage') {
      this.mode = this.driveMode;
    }
    return this.driveMode;
  }

  setSplitScreen(enabled) {
    this.splitScreen = Boolean(enabled);
    if (!this.scene || !this.camera) return;
    const engine = this.scene.getEngine?.();
    const aspect = engine ? engine.getRenderWidth() / Math.max(1, engine.getRenderHeight()) : 16 / 9;
    if (this.splitScreen && this.cameraP2) {
      const [vp1, vp2] = computeSplitViewports(aspect);
      Object.assign(this.camera.viewport, vp1);
      Object.assign(this.cameraP2.viewport, vp2);
      this.scene.activeCameras = [this.camera, this.cameraP2];
    } else {
      Object.assign(this.camera.viewport, { x: 0, y: 0, width: 1, height: 1 });
      this.scene.activeCameras = [];
      this.scene.activeCamera = this.camera;
    }
  }

  setLookBack(active, playerIndex = 0) {
    if (playerIndex === 1) {
      this.lookBackP2 = Boolean(active);
    } else {
      this.lookBack = Boolean(active);
    }
  }

  setTurntableTarget(pos, radius) {
    if (pos) {
      this.turntablePos.x = pos.x;
      this.turntablePos.y = pos.y;
      this.turntablePos.z = pos.z;
    }
    if (typeof radius === 'number') {
      this.garageRadius = clamp(radius, 4.4, 11.5);
    }
  }

  setBattleLockOn(targetPos, enabled = true) {
    this.lockOnEnabled = Boolean(enabled && targetPos);
    this.lockOnTarget = targetPos || null;
  }

  triggerShake(intensity = 0.25, duration = 0.22) {
    this._shakeIntensity = Math.max(this._shakeIntensity, intensity);
    this._shakeDuration = Math.max(this._shakeDuration, duration);
    this._shakeTime = this._shakeDuration;
  }

  resetMotionState(playerIndex = 0) {
    if (playerIndex === 1) {
      this._landingDipP2 = 0;
      this._landingDipVelP2 = 0;
      this._wasGroundedP2 = true;
      return;
    }
    this._landingDip = 0;
    this._landingDipVel = 0;
    this._wasGrounded = true;
    this._shakeTime = 0;
    this._shakeDuration = 0;
    this._shakeIntensity = 0;
  }

  snapTo(pos, target) {
    this.resetMotionState(0);
    this._curPos.x = pos.x;
    this._curPos.y = pos.y;
    this._curPos.z = pos.z;
    this._curTarget.x = target.x;
    this._curTarget.y = target.y;
    this._curTarget.z = target.z;
    this._initialized = true;
    this._syncBabylon();
  }

  snapPlayer2To(pos, target) {
    this.resetMotionState(1);
    this._curPosP2.x = pos.x;
    this._curPosP2.y = pos.y;
    this._curPosP2.z = pos.z;
    this._curTargetP2.x = target.x;
    this._curTargetP2.y = target.y;
    this._curTargetP2.z = target.z;
    this._initializedP2 = true;
    if (this.cameraP2) {
      this.cameraP2.position.set(pos.x, pos.y, pos.z);
      this.cameraP2.setTarget(new Vector3(target.x, target.y, target.z));
      this.cameraP2.fov = this._curFovRadP2;
    }
  }

  _applyCameraRoll(camera, pos, target, rollRad) {
    if (!camera || !camera.upVector) return;
    if (Math.abs(rollRad) < 1e-4) {
      camera.upVector.set(0, 1, 0);
      return;
    }
    const dx = target.x - pos.x;
    const dy = target.y - pos.y;
    const dz = target.z - pos.z;
    const len = Math.hypot(dx, dy, dz) || 1;
    // Screen right vector = normalize(cross(WORLD_UP, forward)) in left-handed space
    let rx = dz / len;
    let rz = -dx / len;
    const rLen = Math.hypot(rx, rz);
    if (rLen > 1e-4) {
      rx /= rLen;
      rz /= rLen;
      const s = Math.sin(rollRad);
      const c = Math.cos(rollRad);
      camera.upVector.set(rx * s, c, rz * s);
    } else {
      camera.upVector.set(0, 1, 0);
    }
  }

  _computeBoostTelemetry(vehicleState = {}) {
    const nitroFull = Boolean(vehicleState.nitroActive || (vehicleState.rocketTimer && vehicleState.rocketTimer > 0));
    const miniTurbo = vehicleState.miniTurboTimer || 0;
    const stuntBoost = vehicleState.stuntBoostTimer || 0;
    const boostIntensity = nitroFull
      ? 1.0
      : miniTurbo > 0
        ? clamp(0.65 + miniTurbo * 0.25, 0.65, 0.94)
        : stuntBoost > 0
          ? clamp(0.6 + stuntBoost * 0.25, 0.6, 0.9)
          : 0;
    return {
      nitroActive: nitroFull,
      boostIntensity,
    };
  }

  _syncBabylon(shakeOffset = null) {
    if (!this.camera) return;
    const sx = shakeOffset ? shakeOffset.x : 0;
    const sy = shakeOffset ? shakeOffset.y : 0;
    const sz = shakeOffset ? shakeOffset.z : 0;
    this.camera.position.set(this._curPos.x + sx, this._curPos.y + sy, this._curPos.z + sz);
    this._applyCameraRoll(this.camera, this._curPos, this._curTarget, this._curRollRad);
    this.camera.setTarget(new Vector3(this._curTarget.x, this._curTarget.y, this._curTarget.z));
    this.camera.fov = this._curFovRad;
  }

  update(vehicleState = {}, dt = 1 / 60, context = {}) {
    const safeDt = clamp(dt || 1 / 60, 0.0001, 0.1);
    const engine = this.scene?.getEngine?.();
    const rawAspect = context.aspect ?? (
      engine ? engine.getRenderWidth() / Math.max(1, engine.getRenderHeight()) : 16 / 9
    );
    let aspect = rawAspect;
    if (this.splitScreen && this.mode !== 'garage') {
      const [vp1, vp2] = computeSplitViewports(rawAspect);
      if (this.camera?.viewport) Object.assign(this.camera.viewport, vp1);
      if (this.cameraP2?.viewport) Object.assign(this.cameraP2.viewport, vp2);
      aspect = rawAspect * (vp1.width / vp1.height);
    }

    if (context.mode) this.setMode(context.mode);
    if (context.lookBack !== undefined) this.lookBack = Boolean(context.lookBack);
    if (context.lockOnTarget !== undefined) this.setBattleLockOn(context.lockOnTarget, true);
    if (context.turntablePos) this.setTurntableTarget(context.turntablePos);

    let desiredPos;
    let desiredTarget;
    let desiredFovRad;
    let desiredRollRad = 0;
    let snapInstant = false;

    if (this.mode === 'garage') {
      if (this.garageAutoOrbit && !this._dragging) {
        this.garageYaw += safeDt * 0.28;
      }
      const cp = Math.cos(this.garagePitch);
      const sp = Math.sin(this.garagePitch);
      desiredPos = {
        x: this.turntablePos.x + Math.sin(this.garageYaw) * cp * this.garageRadius,
        y: this.turntablePos.y + 0.9 + sp * this.garageRadius,
        z: this.turntablePos.z + Math.cos(this.garageYaw) * cp * this.garageRadius,
      };
      desiredTarget = {
        x: this.turntablePos.x,
        y: this.turntablePos.y + 0.75,
        z: this.turntablePos.z,
      };
      desiredFovRad = 48 * DEG2RAD;
      this._landingDip = 0;
      this._landingDipVel = 0;
    } else if (this.mode === 'hood') {
      const pos = vehicleState.position || { x: 0, y: 0, z: 0 };
      const fwd = vehicleState.forward || { x: 0, y: 0, z: 1 };
      const up = vehicleState.up || WORLD_UP;
      const dir = this.lookBack ? { x: -fwd.x, y: -fwd.y, z: -fwd.z } : fwd;
      const fwdOffset = this.lookBack ? -1.6 : 1.15;
      const upOffset = this.lookBack ? 1.15 : 1.05;
      desiredPos = {
        x: pos.x + fwd.x * fwdOffset + up.x * upOffset,
        y: pos.y + fwd.y * fwdOffset + up.y * upOffset,
        z: pos.z + fwd.z * fwdOffset + up.z * upOffset,
      };
      desiredTarget = {
        x: desiredPos.x + dir.x * 18,
        y: desiredPos.y + dir.y * 18 - 0.5,
        z: desiredPos.z + dir.z * 18,
      };
      const { nitroActive, boostIntensity } = this._computeBoostTelemetry(vehicleState);
      const fovDeg = lerp(this.fovBaseDeg, this.fovNitroDeg, nitroActive ? 1 : boostIntensity);
      desiredFovRad = fovDeg * DEG2RAD;
      snapInstant = true;
    } else {
      const grounded = vehicleState.grounded !== false;
      const velY = vehicleState.velocity?.y ?? 0;
      if (grounded && !this._wasGrounded && this._prevVelY < -2.2) {
        const impact = clamp(-this._prevVelY * 0.045, 0.08, 0.42);
        this._landingDipVel += impact * 12;
      }
      this._wasGrounded = grounded;
      this._prevVelY = velY;

      this._landingDipVel += (-115 * this._landingDip - 15 * this._landingDipVel) * safeDt;
      this._landingDip = clamp(this._landingDip + this._landingDipVel * safeDt, -0.15, 0.45);

      const { nitroActive, boostIntensity } = this._computeBoostTelemetry(vehicleState);
      const calc = computeChaseCameraTarget({
        pos: vehicleState.position,
        forward: vehicleState.forward,
        velocity: vehicleState.velocity,
        speed: vehicleState.speedMps,
        maxSpeed: context.maxSpeed ?? 55,
        nitroActive,
        boostIntensity,
        steerAngle: vehicleState.steerAngle,
        driftActive: vehicleState.driftActive,
        driftDir: vehicleState.driftDir,
        lookBack: this.lookBack,
        lockOnTarget: this.lockOnEnabled ? this.lockOnTarget : null,
        aspect,
        fovBaseDeg: this.fovBaseDeg,
        fovNitroDeg: this.fovNitroDeg,
      });
      desiredPos = {
        x: calc.position.x,
        y: calc.position.y - this._landingDip,
        z: calc.position.z,
      };
      desiredTarget = {
        x: calc.target.x,
        y: calc.target.y - this._landingDip * 0.45,
        z: calc.target.z,
      };
      desiredFovRad = calc.fovRad;
      desiredRollRad = calc.rollRad;
      if (this.lookBack !== this._wasLookBack) {
        snapInstant = true;
      }
    }

    this._wasLookBack = this.lookBack;

    if (!this._initialized || snapInstant) {
      this._curPos.x = desiredPos.x;
      this._curPos.y = desiredPos.y;
      this._curPos.z = desiredPos.z;
      this._curTarget.x = desiredTarget.x;
      this._curTarget.y = desiredTarget.y;
      this._curTarget.z = desiredTarget.z;
      this._curFovRad = desiredFovRad;
      this._curRollRad = desiredRollRad;
      this._initialized = true;
    } else {
      const posLambda = this.mode === 'garage' ? 6.5 : 10.5;
      const tgtLambda = this.mode === 'garage' ? 8.0 : 14.0;
      const fovLambda = desiredFovRad > this._curFovRad ? 11.5 : 5.2;
      this._curPos.x = damp(this._curPos.x, desiredPos.x, posLambda, safeDt);
      this._curPos.y = damp(this._curPos.y, desiredPos.y, posLambda, safeDt);
      this._curPos.z = damp(this._curPos.z, desiredPos.z, posLambda, safeDt);
      this._curTarget.x = damp(this._curTarget.x, desiredTarget.x, tgtLambda, safeDt);
      this._curTarget.y = damp(this._curTarget.y, desiredTarget.y, tgtLambda, safeDt);
      this._curTarget.z = damp(this._curTarget.z, desiredTarget.z, tgtLambda, safeDt);
      this._curFovRad = damp(this._curFovRad, desiredFovRad, fovLambda, safeDt);
      this._curRollRad = damp(this._curRollRad, desiredRollRad, 9.0, safeDt);
    }

    if (this.mode === 'chase' && typeof context.groundHeightAt === 'function') {
      const vp = vehicleState.position || this._curTarget;
      const midX = (this._curPos.x + vp.x) * 0.5;
      const midZ = (this._curPos.z + vp.z) * 0.5;
      const refY = Number.isFinite(vp.y) ? vp.y : 2;
      const maxRoofGuard = refY + 3.8;
      const gCam = Math.min(maxRoofGuard, context.groundHeightAt(this._curPos.x, this._curPos.z, refY + 1.5) ?? -100);
      const gMid = Math.min(maxRoofGuard, context.groundHeightAt(midX, midZ, refY + 1.5) ?? -100);
      const minCamY = Math.max(gCam + 1.15, gMid + 0.55);
      if (Number.isFinite(minCamY) && this._curPos.y < minCamY) {
        this._curPos.y = minCamY;
      }
    }

    let shake = null;
    if (this._shakeTime > 0) {
      this._shakeTime = Math.max(0, this._shakeTime - safeDt);
      const decay = this._shakeDuration > 0 ? this._shakeTime / this._shakeDuration : 0;
      const mag = this._shakeIntensity * decay;
      const t = this._shakeTime * 67;
      shake = {
        x: Math.sin(t * 1.7) * mag,
        y: Math.cos(t * 2.3) * mag * 0.7,
        z: Math.sin(t * 1.1) * mag * 0.5,
      };
      if (this._shakeTime === 0) {
        this._shakeDuration = 0;
        this._shakeIntensity = 0;
      }
    }

    this._syncBabylon(shake);
    return {
      position: this._curPos,
      target: this._curTarget,
      fovRad: this._curFovRad,
      mode: this.mode,
    };
  }

  updatePlayer2(vehicleState = {}, dt = 1 / 60, context = {}) {
    if (!this.splitScreen || !this.cameraP2) return null;
    const safeDt = clamp(dt || 1 / 60, 0.0001, 0.1);
    const engine = this.scene?.getEngine?.();
    const rawAspect = context.aspect ?? (
      engine ? engine.getRenderWidth() / Math.max(1, engine.getRenderHeight()) : 16 / 9
    );
    const [, vp2] = computeSplitViewports(rawAspect);
    const aspect = rawAspect * (vp2.width / vp2.height);
    if (context.lookBack !== undefined) this.lookBackP2 = Boolean(context.lookBack);

    const driveMode = this.driveModeP2;
    const { nitroActive, boostIntensity } = this._computeBoostTelemetry(vehicleState);

    let desiredPos;
    let desiredTarget;
    let desiredFovRad;
    let desiredRollRad = 0;
    let snapInstant = false;

    if (driveMode === 'hood') {
      const pos = vehicleState.position || { x: 0, y: 0, z: 0 };
      const fwd = vehicleState.forward || { x: 0, y: 0, z: 1 };
      const up = vehicleState.up || WORLD_UP;
      const dir = this.lookBackP2 ? { x: -fwd.x, y: -fwd.y, z: -fwd.z } : fwd;
      const fwdOffset = this.lookBackP2 ? -1.6 : 1.15;
      const upOffset = this.lookBackP2 ? 1.15 : 1.05;
      desiredPos = {
        x: pos.x + fwd.x * fwdOffset + up.x * upOffset,
        y: pos.y + fwd.y * fwdOffset + up.y * upOffset,
        z: pos.z + fwd.z * fwdOffset + up.z * upOffset,
      };
      desiredTarget = {
        x: desiredPos.x + dir.x * 18,
        y: desiredPos.y + dir.y * 18 - 0.5,
        z: desiredPos.z + dir.z * 18,
      };
      desiredFovRad = lerp(this.fovBaseDeg, this.fovNitroDeg, nitroActive ? 1 : boostIntensity) * DEG2RAD;
      snapInstant = true;
    } else {
      const grounded = vehicleState.grounded !== false;
      const velY = vehicleState.velocity?.y ?? 0;
      if (grounded && !this._wasGroundedP2 && this._prevVelYP2 < -2.2) {
        const impact = clamp(-this._prevVelYP2 * 0.045, 0.08, 0.42);
        this._landingDipVelP2 += impact * 12;
      }
      this._wasGroundedP2 = grounded;
      this._prevVelYP2 = velY;

      this._landingDipVelP2 += (-115 * this._landingDipP2 - 15 * this._landingDipVelP2) * safeDt;
      this._landingDipP2 = clamp(this._landingDipP2 + this._landingDipVelP2 * safeDt, -0.15, 0.45);

      const calc = computeChaseCameraTarget({
        pos: vehicleState.position,
        forward: vehicleState.forward,
        velocity: vehicleState.velocity,
        speed: vehicleState.speedMps,
        maxSpeed: context.maxSpeed ?? 55,
        nitroActive,
        boostIntensity,
        steerAngle: vehicleState.steerAngle,
        driftActive: vehicleState.driftActive,
        driftDir: vehicleState.driftDir,
        lookBack: this.lookBackP2,
        lockOnTarget: context.lockOnTarget || null,
        aspect,
        fovBaseDeg: this.fovBaseDeg,
        fovNitroDeg: this.fovNitroDeg,
      });
      desiredPos = {
        x: calc.position.x,
        y: calc.position.y - this._landingDipP2,
        z: calc.position.z,
      };
      desiredTarget = {
        x: calc.target.x,
        y: calc.target.y - this._landingDipP2 * 0.45,
        z: calc.target.z,
      };
      desiredFovRad = calc.fovRad;
      desiredRollRad = calc.rollRad;
      if (this.lookBackP2 !== this._wasLookBackP2) snapInstant = true;
    }

    this._wasLookBackP2 = this.lookBackP2;

    if (!this._initializedP2 || snapInstant) {
      this._curPosP2.x = desiredPos.x;
      this._curPosP2.y = desiredPos.y;
      this._curPosP2.z = desiredPos.z;
      this._curTargetP2.x = desiredTarget.x;
      this._curTargetP2.y = desiredTarget.y;
      this._curTargetP2.z = desiredTarget.z;
      this._curFovRadP2 = desiredFovRad;
      this._curRollRadP2 = desiredRollRad;
      this._initializedP2 = true;
    } else {
      const fovLambdaP2 = desiredFovRad > this._curFovRadP2 ? 11.5 : 5.2;
      this._curPosP2.x = damp(this._curPosP2.x, desiredPos.x, 10.5, safeDt);
      this._curPosP2.y = damp(this._curPosP2.y, desiredPos.y, 10.5, safeDt);
      this._curPosP2.z = damp(this._curPosP2.z, desiredPos.z, 10.5, safeDt);
      this._curTargetP2.x = damp(this._curTargetP2.x, desiredTarget.x, 14.0, safeDt);
      this._curTargetP2.y = damp(this._curTargetP2.y, desiredTarget.y, 14.0, safeDt);
      this._curTargetP2.z = damp(this._curTargetP2.z, desiredTarget.z, 14.0, safeDt);
      this._curFovRadP2 = damp(this._curFovRadP2, desiredFovRad, fovLambdaP2, safeDt);
      this._curRollRadP2 = damp(this._curRollRadP2, desiredRollRad, 9.0, safeDt);
    }

    if (driveMode === 'chase' && typeof context.groundHeightAt === 'function') {
      const vp = vehicleState.position || this._curTargetP2;
      const midX = (this._curPosP2.x + vp.x) * 0.5;
      const midZ = (this._curPosP2.z + vp.z) * 0.5;
      const refY = Number.isFinite(vp.y) ? vp.y : 2;
      const maxRoofGuard = refY + 3.8;
      const gCam = Math.min(maxRoofGuard, context.groundHeightAt(this._curPosP2.x, this._curPosP2.z, refY + 1.5) ?? -100);
      const gMid = Math.min(maxRoofGuard, context.groundHeightAt(midX, midZ, refY + 1.5) ?? -100);
      const minCamY = Math.max(gCam + 1.15, gMid + 0.55);
      if (Number.isFinite(minCamY) && this._curPosP2.y < minCamY) {
        this._curPosP2.y = minCamY;
      }
    }

    this.cameraP2.position.set(this._curPosP2.x, this._curPosP2.y, this._curPosP2.z);
    this._applyCameraRoll(this.cameraP2, this._curPosP2, this._curTargetP2, this._curRollRadP2);
    this.cameraP2.setTarget(new Vector3(this._curTargetP2.x, this._curTargetP2.y, this._curTargetP2.z));
    this.cameraP2.fov = this._curFovRadP2;
    return {
      position: this._curPosP2,
      target: this._curTargetP2,
      fovRad: this._curFovRadP2,
      mode: driveMode,
    };
  }

  dispose() {
    this.detachControls();
    if (this.scene) {
      this.scene.activeCameras = [];
      if (this.scene.activeCamera === this.camera || this.scene.activeCamera === this.cameraP2) {
        this.scene.activeCamera = null;
      }
    }
    if (this.cameraP2) {
      this.cameraP2.dispose();
      this.cameraP2 = null;
    }
    if (this.camera) {
      this.camera.dispose();
      this.camera = null;
    }
  }
}
