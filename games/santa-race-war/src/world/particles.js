import {
  MeshBuilder,
  StandardMaterial,
  Color3,
} from '../../vendor/babylon.js';
import { DRIFT_TIERS, QUALITY_PRESETS, SURFACE_IDS } from '../contracts.js';
import { clamp } from '../core/math.js';

const SNOW_BOX_XZ = 56;
const SNOW_BOX_Y = 26;

function writeScaleTranslateMatrix(out, offset, sx, sy, sz, x, y, z) {
  out[offset] = sx;
  out[offset + 1] = 0;
  out[offset + 2] = 0;
  out[offset + 3] = 0;

  out[offset + 4] = 0;
  out[offset + 5] = sy;
  out[offset + 6] = 0;
  out[offset + 7] = 0;

  out[offset + 8] = 0;
  out[offset + 9] = 0;
  out[offset + 10] = sz;
  out[offset + 11] = 0;

  out[offset + 12] = x;
  out[offset + 13] = y;
  out[offset + 14] = z;
  out[offset + 15] = 1;
}

function writeSegmentMatrix(out, offset, yaw, pitch, sx, sy, sz, x, y, z) {
  const cy = Math.cos(yaw);
  const syaw = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);

  out[offset] = cy * sx;
  out[offset + 1] = 0;
  out[offset + 2] = -syaw * sx;
  out[offset + 3] = 0;

  out[offset + 4] = syaw * sp * sy;
  out[offset + 5] = cp * sy;
  out[offset + 6] = cy * sp * sy;
  out[offset + 7] = 0;

  out[offset + 8] = syaw * cp * sz;
  out[offset + 9] = -sp * sz;
  out[offset + 10] = cy * cp * sz;
  out[offset + 11] = 0;

  out[offset + 12] = x;
  out[offset + 13] = y;
  out[offset + 14] = z;
  out[offset + 15] = 1;
}

function wrapCoord(v, center, span) {
  const half = span * 0.5;
  let d = v - center;
  d = ((((d + half) % span) + span) % span) - half;
  return center + d;
}

/**
 * Zero-allocation pooled VFX particle, snow volume, and world-space tire skidmark / snow rut system.
 * Uses MeshBuilder + thinInstanceSetBuffer with raw 16-float Float32Array matrices.
 */
export class VfxParticles {
  constructor(scene, options = {}) {
    this.scene = scene || null;
    const requestedSnow = Math.max(32, options.snowCount ?? QUALITY_PRESETS.medium.snowCount);
    this.snowCount = Math.max(requestedSnow, options.maxSnowCount ?? 0);
    this._activeSnowCount = requestedSnow;
    this.maxParticles = Math.max(64, options.maxParticles ?? 360);
    this.maxSkidmarks = Math.max(64, options.maxSkidmarks ?? 480);

    this._elapsed = 0;
    this._pCursor = 0;
    this._skidCursor = 0;
    this._skidDirty = false;
    this._skidMaxLife = Math.max(2, options.skidMaxLife ?? 5.5);
    this._vehicleWheelPrev = new Map();
    this._vehiclePrevDriftTier = new Map();
    this._seed = 1337;

    // Snow buffers
    this._snowState = new Float32Array(this.snowCount * 4); // x, y, z, speed
    this._snowMatrices = new Float32Array(this.snowCount * 16);

    // Pooled particle buffers
    this._pPos = new Float32Array(this.maxParticles * 3);
    this._pVel = new Float32Array(this.maxParticles * 3);
    this._pColor = new Float32Array(this.maxParticles * 4);
    this._pBaseAlpha = new Float32Array(this.maxParticles);
    this._pLife = new Float32Array(this.maxParticles);
    this._pMaxLife = new Float32Array(this.maxParticles);
    this._pSize = new Float32Array(this.maxParticles);
    this._pGrav = new Float32Array(this.maxParticles);
    this._pMatrices = new Float32Array(this.maxParticles * 16);

    // Skidmark / snow-rut ring buffers
    this._skidMatrices = new Float32Array(this.maxSkidmarks * 16);
    this._skidColors = new Float32Array(this.maxSkidmarks * 4);
    this._skidAge = new Float32Array(this.maxSkidmarks);
    this._skidBaseAlpha = new Float32Array(this.maxSkidmarks);

    this._snowMesh = null;
    this._particleMesh = null;
    this._skidMesh = null;
    this._materials = [];

    this._initSnowField();
    if (this.scene) {
      this._initBabylonMeshes();
    }
    this.setSnowCount(this._activeSnowCount);
  }

  _rand() {
    this._seed = (Math.imul(this._seed, 1664525) + 1013904223) >>> 0;
    return this._seed / 4294967296;
  }

  _initSnowField() {
    for (let i = 0; i < this.snowCount; i++) {
      const s4 = i * 4;
      const x = (this._rand() - 0.5) * SNOW_BOX_XZ;
      const y = (this._rand() - 0.5) * SNOW_BOX_Y;
      const z = (this._rand() - 0.5) * SNOW_BOX_XZ;
      const speed = 2.8 + this._rand() * 3.2;
      this._snowState[s4] = x;
      this._snowState[s4 + 1] = y;
      this._snowState[s4 + 2] = z;
      this._snowState[s4 + 3] = speed;
      const sc = 0.45 + this._rand() * 0.45;
      writeScaleTranslateMatrix(this._snowMatrices, i * 16, sc, sc, sc, x, y, z);
    }
  }

  _initBabylonMeshes() {
    const s = this.scene;

    // 1. Falling snow volume (smaller, softer, non-blown-out flakes)
    const snowMat = new StandardMaterial('vfxSnowMat', s);
    snowMat.diffuseColor = new Color3(0.85, 0.92, 0.98);
    snowMat.emissiveColor = new Color3(0.34, 0.42, 0.52);
    snowMat.alpha = 0.68;
    snowMat.disableLighting = true;
    this._materials.push(snowMat);

    this._snowMesh = MeshBuilder.CreateBox('vfxSnowFlake', { size: 0.075 }, s);
    this._snowMesh.isPickable = false;
    this._snowMesh.doNotSyncBoundingInfo = true;
    this._snowMesh.alwaysSelectAsActiveMesh = true;
    this._snowMesh.material = snowMat;
    this._snowMesh.thinInstanceSetBuffer('matrix', this._snowMatrices, 16, false);

    // 2. Pooled sparks / nitro / snow spray / explosion particles
    const partMat = new StandardMaterial('vfxParticleMat', s);
    partMat.diffuseColor = Color3.White();
    partMat.emissiveColor = new Color3(0.84, 0.88, 0.92);
    partMat.hasVertexAlpha = true;
    partMat.disableLighting = true;
    this._materials.push(partMat);

    this._particleMesh = MeshBuilder.CreateBox('vfxParticleCube', { size: 0.24 }, s);
    this._particleMesh.isPickable = false;
    this._particleMesh.doNotSyncBoundingInfo = true;
    this._particleMesh.alwaysSelectAsActiveMesh = true;
    this._particleMesh.material = partMat;
    this._particleMesh.thinInstanceSetBuffer('matrix', this._pMatrices, 16, false);
    this._particleMesh.thinInstanceSetBuffer('color', this._pColor, 4, false);

    // 3. Ring-buffered world-space tire skidmarks & snow ruts
    const skidMat = new StandardMaterial('vfxSkidMat', s);
    skidMat.diffuseColor = Color3.White();
    skidMat.emissiveColor = new Color3(0.46, 0.52, 0.60);
    skidMat.hasVertexAlpha = true;
    skidMat.disableLighting = true;
    this._materials.push(skidMat);

    this._skidMesh = MeshBuilder.CreateBox('vfxSkidSeg', {
      width: 0.24,
      height: 0.015,
      depth: 0.78,
    }, s);
    this._skidMesh.isPickable = false;
    this._skidMesh.doNotSyncBoundingInfo = true;
    this._skidMesh.alwaysSelectAsActiveMesh = true;
    this._skidMesh.material = skidMat;
    this._skidMesh.thinInstanceSetBuffer('matrix', this._skidMatrices, 16, false);
    this._skidMesh.thinInstanceSetBuffer('color', this._skidColors, 4, false);
  }

  setSnowCount(count) {
    // Adjust visible scale of unused snow instances beyond count without reallocating
    const active = clamp(count | 0, 0, this.snowCount);
    for (let i = active; i < this.snowCount; i++) {
      writeScaleTranslateMatrix(this._snowMatrices, i * 16, 0, 0, 0, 0, -999, 0);
    }
    this._activeSnowCount = active;
    if (this._snowMesh) {
      this._snowMesh.thinInstanceBufferUpdated('matrix');
    }
  }

  reset() {
    this._pCursor = 0;
    this._skidCursor = 0;
    this._skidDirty = false;
    this._pLife.fill(0);
    this._pColor.fill(0);
    for (let i = 0; i < this.maxParticles; i++) {
      writeScaleTranslateMatrix(this._pMatrices, i * 16, 0, 0, 0, 0, -999, 0);
    }
    this._skidAge.fill(0);
    this._skidBaseAlpha.fill(0);
    this._skidColors.fill(0);
    for (let i = 0; i < this.maxSkidmarks; i++) {
      writeScaleTranslateMatrix(this._skidMatrices, i * 16, 0, 0, 0, 0, -999, 0);
    }
    this._vehicleWheelPrev.clear();
    this._vehiclePrevDriftTier.clear();
    if (this._particleMesh) {
      this._particleMesh.thinInstanceBufferUpdated('matrix');
      this._particleMesh.thinInstanceBufferUpdated('color');
    }
    if (this._skidMesh) {
      this._skidMesh.thinInstanceBufferUpdated('matrix');
      this._skidMesh.thinInstanceBufferUpdated('color');
    }
  }

  spawnParticle(x, y, z, vx, vy, vz, r, g, b, a, size, life, gravity = 9.8) {
    const idx = this._pCursor;
    this._pCursor = (this._pCursor + 1) % this.maxParticles;

    const i3 = idx * 3;
    const i4 = idx * 4;
    this._pPos[i3] = x;
    this._pPos[i3 + 1] = y;
    this._pPos[i3 + 2] = z;

    this._pVel[i3] = vx;
    this._pVel[i3 + 1] = vy;
    this._pVel[i3 + 2] = vz;

    this._pColor[i4] = r;
    this._pColor[i4 + 1] = g;
    this._pColor[i4 + 2] = b;
    this._pColor[i4 + 3] = a;

    this._pBaseAlpha[idx] = a;
    this._pLife[idx] = life;
    this._pMaxLife[idx] = life;
    this._pSize[idx] = size;
    this._pGrav[idx] = gravity;

    writeScaleTranslateMatrix(this._pMatrices, idx * 16, size, size, size, x, y, z);
  }

  emitSkidSegment(x, y, z, yaw, length, r, g, b, a, pitch = 0) {
    const idx = this._skidCursor;
    this._skidCursor = (this._skidCursor + 1) % this.maxSkidmarks;
    const i4 = idx * 4;
    this._skidColors[i4] = r;
    this._skidColors[i4 + 1] = g;
    this._skidColors[i4 + 2] = b;
    this._skidColors[i4 + 3] = a;
    this._skidBaseAlpha[idx] = a;
    this._skidAge[idx] = 0;

    writeSegmentMatrix(this._skidMatrices, idx * 16, yaw, pitch, 0.92, 1, Math.max(0.75, length / 0.66), x, y + 0.025, z);
    this._skidDirty = true;
  }

  emitDriftSparks(vehicleState, tier = DRIFT_TIERS.BLUE, burstBonus = 0) {
    if (!vehicleState || !vehicleState.position) return;
    const pos = vehicleState.position;
    const fwd = vehicleState.forward || { x: 0, y: 0, z: 1 };
    const right = vehicleState.right || { x: 1, y: 0, z: 0 };

    // Distinct Blue -> Orange -> Magenta drift-spark fountain palettes
    let r = 0.15, g = 0.78, b = 1.0;
    let cr = 0.72, cg = 0.96, cb = 1.0;
    if (tier >= DRIFT_TIERS.MAGENTA) {
      r = 1.0; g = 0.12; b = 0.92;
      cr = 1.0; cg = 0.56; cb = 1.0;
    } else if (tier >= DRIFT_TIERS.ORANGE) {
      r = 1.0; g = 0.52; b = 0.06;
      cr = 1.0; cg = 0.84; cb = 0.24;
    }

    const perTireCount = Math.min(5, 2 + Math.floor(tier * 0.65) + burstBonus);
    for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
      const side = sideIdx === 0 ? -1 : 1;
      const rw = vehicleState.wheels?.[2 + sideIdx];
      const useContact = Boolean(rw?.grounded && rw?.contactPoint);
      const wx = useContact ? rw.contactPoint.x : pos.x - fwd.x * 1.28 + right.x * (side * 0.84);
      const wy = useContact ? rw.contactPoint.y + 0.07 : pos.y - 0.34;
      const wz = useContact ? rw.contactPoint.z : pos.z - fwd.z * 1.28 + right.z * (side * 0.84);

      for (let k = 0; k < perTireCount; k++) {
        const isCore = k === 0;
        const outward = side * (1.8 + this._rand() * (2.2 + tier * 0.5));
        const backSpeed = 7.2 + tier * 1.9 + this._rand() * 2.5;
        const spreadX = right.x * outward + (this._rand() - 0.5) * 2.2;
        const spreadY = 2.4 + this._rand() * (2.6 + tier * 1.1);
        const spreadZ = right.z * outward + (this._rand() - 0.5) * 2.2;
        this.spawnParticle(
          wx, wy, wz,
          -fwd.x * backSpeed + spreadX, spreadY, -fwd.z * backSpeed + spreadZ,
          isCore ? cr : r, isCore ? cg : g, isCore ? cb : b, 0.92,
          (isCore ? 0.34 : 0.24) + tier * 0.065,
          0.22 + this._rand() * 0.18 + tier * 0.03,
          12.5
        );
      }
    }
  }

  emitWallSparks(point, normal = null, intensity = 0.7, tangentDir = null) {
    if (!point) return;
    const clamped = Math.max(0.15, Math.min(1.0, Number(intensity) || 0.7));
    const count = Math.max(4, Math.min(16, Math.round(5 + clamped * 10)));
    const nx = normal?.x ?? 0;
    const ny = normal?.y ?? 0;
    const nz = normal?.z ?? 1;
    const tx = tangentDir?.x ?? -nz;
    const ty = tangentDir?.y ?? 0;
    const tz = tangentDir?.z ?? nx;

    for (let i = 0; i < count; i++) {
      const isCore = i < 2;
      const outSpd = 3.5 + this._rand() * (5.5 * clamped + 2.5);
      const tangSpd = (this._rand() * 0.8 + 0.35) * (6.5 + clamped * 8.5);
      const upSpd = 1.8 + this._rand() * (3.6 + clamped * 2.2);
      this.spawnParticle(
        point.x + nx * 0.08,
        point.y + 0.12,
        point.z + nz * 0.08,
        nx * outSpd + tx * tangSpd + (this._rand() - 0.5) * 2.2,
        ny * outSpd + ty * tangSpd + upSpd,
        nz * outSpd + tz * tangSpd + (this._rand() - 0.5) * 2.2,
        isCore ? 1.0 : 1.0,
        isCore ? 0.92 : (0.5 + this._rand() * 0.3),
        isCore ? 0.55 : 0.08,
        0.95,
        (isCore ? 0.3 : 0.2) + this._rand() * 0.1,
        0.18 + this._rand() * 0.16,
        15.0
      );
    }
  }

  emitNitroBurst(vehicleState, count = 4) {
    if (!vehicleState || !vehicleState.position) return;
    const pos = vehicleState.position;
    const fwd = vehicleState.forward || { x: 0, y: 0, z: 1 };
    const right = vehicleState.right || { x: 1, y: 0, z: 0 };

    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -0.34 : 0.34;
      const ex = pos.x - fwd.x * 2.1 + right.x * side;
      const ey = pos.y + 0.55 + (this._rand() - 0.5) * 0.12;
      const ez = pos.z - fwd.z * 2.1 + right.z * side;
      const speed = 10 + this._rand() * 8;
      this.spawnParticle(
        ex, ey, ez,
        -fwd.x * speed + (this._rand() - 0.5) * 2.2,
        (this._rand() - 0.3) * 1.6,
        -fwd.z * speed + (this._rand() - 0.5) * 2.2,
        0.28, 0.9, 1.0, 0.9,
        0.75 + this._rand() * 0.45,
        0.2 + this._rand() * 0.14,
        -1.2
      );
    }
  }

  emitSnowSpray(vehicleState, count = 3) {
    if (!vehicleState || !vehicleState.position) return;
    const pos = vehicleState.position;
    const fwd = vehicleState.forward || { x: 0, y: 0, z: 1 };
    const right = vehicleState.right || { x: 1, y: 0, z: 0 };

    for (let i = 0; i < count; i++) {
      const sideIdx = i % 2;
      const side = sideIdx === 0 ? -0.88 : 0.88;
      const rw = vehicleState.wheels?.[2 + sideIdx];
      const useContact = Boolean(rw?.grounded && rw?.contactPoint);
      const wx = useContact ? rw.contactPoint.x : pos.x - fwd.x * 1.2 + right.x * side;
      const wy = useContact ? rw.contactPoint.y + 0.09 : pos.y - 0.32;
      const wz = useContact ? rw.contactPoint.z : pos.z - fwd.z * 1.2 + right.z * side;
      this.spawnParticle(
        wx, wy, wz,
        -fwd.x * 3.8 + right.x * side * 1.1 + (this._rand() - 0.5) * 2.2,
        1.8 + this._rand() * 2.1,
        -fwd.z * 3.8 + right.z * side * 1.1 + (this._rand() - 0.5) * 2.2,
        0.88, 0.94, 1.0, 0.48 + this._rand() * 0.14,
        0.24 + this._rand() * 0.20,
        0.26 + this._rand() * 0.16,
        8.2
      );
    }
  }

  emitExplosion(pos, colorTuple = null, count = 28) {
    if (!pos) return;
    const rawCol = colorTuple?.color || colorTuple;
    const parsed = Array.isArray(rawCol)
      ? rawCol
      : (rawCol && typeof rawCol === 'object' && 'r' in rawCol)
        ? [rawCol.r, rawCol.g, rawCol.b]
        : null;
    const hasCustom = Boolean(parsed && Number.isFinite(parsed[0]) && Number.isFinite(parsed[1]) && Number.isFinite(parsed[2]));

    for (let i = 0; i < count; i++) {
      const theta = this._rand() * Math.PI * 2;
      const phi = (this._rand() - 0.25) * Math.PI * 0.75;
      const spd = 6 + this._rand() * 14;
      const vx = Math.cos(theta) * Math.cos(phi) * spd;
      const vy = Math.abs(Math.sin(phi)) * spd + 2.5;
      const vz = Math.sin(theta) * Math.cos(phi) * spd;

      let r = 1.0, g = 0.52 + this._rand() * 0.38, b = 0.12;
      if (hasCustom) {
        r = clamp(parsed[0], 0, 1);
        g = clamp(parsed[1], 0, 1);
        b = clamp(parsed[2], 0, 1);
      } else if (i % 3 === 0) {
        r = 1.0; g = 0.2; b = 0.14;
      }

      this.spawnParticle(
        pos.x, pos.y + 0.6, pos.z,
        vx, vy, vz,
        r, g, b, 0.96,
        0.95 + this._rand() * 0.85,
        0.40 + this._rand() * 0.32,
        8.0
      );
    }
  }

  emitVehicleEffects(vehicleState, dt) {
    if (!vehicleState || vehicleState.eliminated || !vehicleState.position) return;

    const id = vehicleState.id || 'veh';
    const speed = vehicleState.speedMps || 0;
    const grounded = vehicleState.grounded !== false;
    const driftTier = vehicleState.driftTier || 0;
    const prevTier = this._vehiclePrevDriftTier.get(id) || 0;

    // Drift sparks + tier-up fountain burst
    if (grounded && vehicleState.driftActive && driftTier >= DRIFT_TIERS.BLUE) {
      const tierStepUp = driftTier > prevTier ? 2 : 0;
      this.emitDriftSparks(vehicleState, driftTier, tierStepUp);
      this._vehiclePrevDriftTier.set(id, driftTier);
    } else {
      this._vehiclePrevDriftTier.set(id, 0);
    }

    // Nitro / mini-turbo / rocket exhaust burst
    const boosting = Boolean(
      vehicleState.nitroActive ||
      (vehicleState.miniTurboTimer && vehicleState.miniTurboTimer > 0) ||
      (vehicleState.stuntBoostTimer && vehicleState.stuntBoostTimer > 0) ||
      (vehicleState.rocketTimer && vehicleState.rocketTimer > 0)
    );
    if (boosting) {
      this.emitNitroBurst(vehicleState, 3);
    }

    // Snow spray on snowy surfaces
    const surf = vehicleState.surfaceId;
    if (grounded && speed > 8 && (surf === SURFACE_IDS.SNOW_DUSTED || surf === SURFACE_IDS.DEEP_SNOW_OFFROAD)) {
      this.emitSnowSpray(vehicleState, 2);
    }

    // 4-wheel world-space tire skidmarks & snow ruts grounded to wheel contactPoint
    const isSnowSurface = surf === SURFACE_IDS.SNOW_DUSTED || surf === SURFACE_IDS.DEEP_SNOW_OFFROAD;
    const isIceSlide = surf === SURFACE_IDS.BLACK_ICE && (vehicleState.driftActive || (vehicleState.spinOutTimer || 0) > 0);
    const leaveMark = grounded && speed > 5 && (vehicleState.driftActive || isSnowSurface || isIceSlide);

    if (leaveMark) {
      let prevArr = this._vehicleWheelPrev.get(id);
      if (!prevArr) {
        // 4 wheels * (x, y, z, initializedFlag)
        prevArr = new Float32Array(16);
        this._vehicleWheelPrev.set(id, prevArr);
      }

      const pos = vehicleState.position;
      const fwd = vehicleState.forward || { x: 0, y: 0, z: 1 };
      const right = vehicleState.right || { x: 1, y: 0, z: 0 };
      const yaw = Math.atan2(fwd.x, fwd.z);
      const r = isSnowSurface ? 0.76 : 0.22;
      const g = isSnowSurface ? 0.86 : 0.26;
      const b = isSnowSurface ? 0.96 : 0.34;
      const a = vehicleState.driftActive ? 0.34 : 0.20;

      for (let w = 0; w < 4; w++) {
        const wheelState = vehicleState.wheels?.[w];
        const base = w * 4;
        if (wheelState && wheelState.grounded === false) {
          prevArr[base + 3] = 0;
          continue;
        }
        const cp = wheelState?.contactPoint;
        const hasValidContact = cp && Number.isFinite(cp.x) && Number.isFinite(cp.y) && Number.isFinite(cp.z) &&
          (cp.x !== 0 || cp.y !== 0 || cp.z !== 0);
        const isFront = w < 2;
        const side = w % 2 === 0 ? -0.84 : 0.84;
        const fOff = isFront ? 1.28 : -1.28;
        const wx = hasValidContact ? cp.x : pos.x + fwd.x * fOff + right.x * side;
        const wy = hasValidContact ? cp.y : pos.y - 0.45;
        const wz = hasValidContact ? cp.z : pos.z + fwd.z * fOff + right.z * side;

        if (prevArr[base + 3] === 0) {
          prevArr[base] = wx;
          prevArr[base + 1] = wy;
          prevArr[base + 2] = wz;
          prevArr[base + 3] = 1;
          continue;
        }

        const dx = wx - prevArr[base];
        const dy = wy - prevArr[base + 1];
        const dz = wz - prevArr[base + 2];
        const horizSq = dx * dx + dz * dz;
        if (horizSq >= 0.34 * 0.34) {
          const horiz = Math.sqrt(horizSq);
          const dist3D = Math.sqrt(horizSq + dy * dy);
          if (dist3D < 4.0 && Math.abs(dy) < 1.25) {
            const segYaw = Math.atan2(dx, dz);
            const segPitch = Math.atan2(dy, horiz);
            this.emitSkidSegment(
              (wx + prevArr[base]) * 0.5,
              (wy + prevArr[base + 1]) * 0.5,
              (wz + prevArr[base + 2]) * 0.5,
              Number.isFinite(segYaw) ? segYaw : yaw,
              dist3D,
              r, g, b, a,
              Number.isFinite(segPitch) ? segPitch : 0
            );
          }
          prevArr[base] = wx;
          prevArr[base + 1] = wy;
          prevArr[base + 2] = wz;
        }
      }
    } else {
      const prevArr = this._vehicleWheelPrev.get(id);
      if (prevArr) {
        prevArr[3] = 0;
        prevArr[7] = 0;
        prevArr[11] = 0;
        prevArr[15] = 0;
      }
    }
  }

  update(dt = 1 / 60, cameraPos = null, vehicles = [], heightAt = null) {
    const safeDt = clamp(dt || 1 / 60, 0, 0.08);
    this._elapsed += safeDt;

    // 1. Update falling snow wrapped around camera & kept cleanly above ground/snow terrain
    const cx = cameraPos ? cameraPos.x : 0;
    const cy = cameraPos ? cameraPos.y : 4;
    const cz = cameraPos ? cameraPos.z : 0;
    const windX = Math.sin(this._elapsed * 0.6) * 2.2;
    const windZ = Math.cos(this._elapsed * 0.45) * 1.4;
    const activeSnow = this._activeSnowCount ?? this.snowCount;
    const hasHeight = typeof heightAt === 'function';

    for (let i = 0; i < activeSnow; i++) {
      const s4 = i * 4;
      const spd = this._snowState[s4 + 3];
      let x = this._snowState[s4] + windX * safeDt;
      let y = this._snowState[s4 + 1] - spd * safeDt;
      let z = this._snowState[s4 + 2] + windZ * safeDt;

      x = wrapCoord(x, cx, SNOW_BOX_XZ);
      z = wrapCoord(z, cz, SNOW_BOX_XZ);

      // Push flakes out of a 1.9m XZ cylinder around camera lens so they never appear as blurry cubes near camera
      const camDx = x - cx;
      const camDz = z - cz;
      const camDistXZ = Math.hypot(camDx, camDz);
      if (camDistXZ < 1.9) {
        const pushScale = camDistXZ > 0.05 ? 2.4 / camDistXZ : 1;
        x = camDistXZ > 0.05 ? cx + camDx * pushScale : cx + 2.4 * Math.cos(i);
        z = camDistXZ > 0.05 ? cz + camDz * pushScale : cz + 2.4 * Math.sin(i);
      }

      if (hasHeight) {
        const gy = heightAt(x, z);
        const minFlakeY = gy + 0.35;
        const maxFlakeY = Math.max(cy + SNOW_BOX_Y * 0.5, gy + SNOW_BOX_Y * 0.85);
        if (y < minFlakeY || y > maxFlakeY) {
          y = minFlakeY + (((i * 0.6180339) + this._elapsed * 0.13) % 1) * (maxFlakeY - minFlakeY);
        }
      } else {
        y = wrapCoord(y, cy, SNOW_BOX_Y);
      }

      this._snowState[s4] = x;
      this._snowState[s4 + 1] = y;
      this._snowState[s4 + 2] = z;

      const sc = 0.42 + (i % 5) * 0.095;
      writeScaleTranslateMatrix(this._snowMatrices, i * 16, sc, sc, sc, x, y, z);
    }

    // 1b. Fade active skidmarks & snow ruts smoothly over time
    for (let i = 0; i < this.maxSkidmarks; i++) {
      const baseAlpha = this._skidBaseAlpha[i];
      if (baseAlpha <= 0) continue;
      const age = (this._skidAge[i] += safeDt);
      if (age >= this._skidMaxLife) {
        this._skidBaseAlpha[i] = 0;
        this._skidColors[i * 4 + 3] = 0;
        writeScaleTranslateMatrix(this._skidMatrices, i * 16, 0, 0, 0, 0, -999, 0);
        this._skidDirty = true;
      } else {
        const fade = 1 - age / this._skidMaxLife;
        this._skidColors[i * 4 + 3] = baseAlpha * fade * fade;
        this._skidDirty = true;
      }
    }

    // 2. Emit per-vehicle effects
    for (let i = 0; i < vehicles.length; i++) {
      this.emitVehicleEffects(vehicles[i], safeDt);
    }

    // 3. Integrate pooled particles
    for (let i = 0; i < this.maxParticles; i++) {
      const life = this._pLife[i];
      if (life <= 0) {
        if (this._pMatrices[i * 16] !== 0) {
          writeScaleTranslateMatrix(this._pMatrices, i * 16, 0, 0, 0, 0, -999, 0);
        }
        continue;
      }

      const nextLife = life - safeDt;
      this._pLife[i] = nextLife;
      if (nextLife <= 0) {
        writeScaleTranslateMatrix(this._pMatrices, i * 16, 0, 0, 0, 0, -999, 0);
        this._pColor[i * 4 + 3] = 0;
        continue;
      }

      const i3 = i * 3;
      this._pVel[i3 + 1] -= this._pGrav[i] * safeDt;
      const x = (this._pPos[i3] += this._pVel[i3] * safeDt);
      const y = (this._pPos[i3 + 1] += this._pVel[i3 + 1] * safeDt);
      const z = (this._pPos[i3 + 2] += this._pVel[i3 + 2] * safeDt);

      const ratio = clamp(nextLife / Math.max(0.01, this._pMaxLife[i]), 0, 1);
      const sz = this._pSize[i] * (0.3 + 0.7 * ratio);
      this._pColor[i * 4 + 3] = this._pBaseAlpha[i] * ratio;
      writeScaleTranslateMatrix(this._pMatrices, i * 16, sz, sz, sz, x, y, z);
    }

    // 4. Upload GPU thin-instance buffers in-place (zero allocation)
    if (this._snowMesh) {
      this._snowMesh.thinInstanceBufferUpdated('matrix');
    }
    if (this._particleMesh) {
      this._particleMesh.thinInstanceBufferUpdated('matrix');
      this._particleMesh.thinInstanceBufferUpdated('color');
    }
    if (this._skidDirty && this._skidMesh) {
      this._skidMesh.thinInstanceBufferUpdated('matrix');
      this._skidMesh.thinInstanceBufferUpdated('color');
      this._skidDirty = false;
    }
  }

  dispose() {
    if (this._snowMesh) {
      this._snowMesh.dispose();
      this._snowMesh = null;
    }
    if (this._particleMesh) {
      this._particleMesh.dispose();
      this._particleMesh = null;
    }
    if (this._skidMesh) {
      this._skidMesh.dispose();
      this._skidMesh = null;
    }
    for (let i = 0; i < this._materials.length; i++) {
      this._materials[i].dispose();
    }
    this._materials.length = 0;
    this._vehicleWheelPrev.clear();
    this._vehiclePrevDriftTier.clear();
  }
}
