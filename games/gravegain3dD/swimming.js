// GraveGain3dD: player swimming helpers (Potomac / canal / tidal basin / reflecting pool).
// Physics + stroke sampling only — pose writing lives in realistic-animation.poseSwim.
// Agent 3: import SWIM, sampleSwimStroke, swimStyleForSpeed for civilian swim posing.
// Stroke timing uses ease curves for catch→pull→recovery and frog-kick lag.

import {
  clamp, lerp, smootherstep, raisedCosine, easeInOutCubic, laggedSin,
} from './animation-curves.js';

export const SWIM = {
  /** Nominal water surface Y (visual slabs ≈ 0.09–0.12; bankPos.y ≈ 0.18). */
  SURFACE_Y: 0.12,
  /**
   * Player root (feet) relative to surface. Freestyle pitches the torso flat so
   * mid-chest sits near the surface when root ≈ SURFACE_Y + ROOT_OFFSET.
   */
  ROOT_OFFSET: -0.28,
  /** Horizontal swim speeds (land walk ≈ 8.8, sprint ≈ 14.8). */
  SPEED: 4.8,
  SPRINT_SPEED: 6.9,
  ACCEL: 9.5,
  DRAG: 0.68,
  /** Vertical spring toward buoyant height. */
  BUOYANCY: 22,
  VERT_DAMP: 7.5,
  /** How far below buoyant Y a held dive can go. */
  MAX_DIVE_DEPTH: 1.15,
  /** Space: brief surface surge (impulse on vel.y). */
  SURGE_IMPULSE: 5.4,
  SURGE_CD: 0.52,
  /** Q / descend: sustained dive accel while held. */
  DIVE_ACCEL: 11,
  /** Enter / exit blend windows (seconds). */
  ENTER_SEC: 0.30,
  EXIT_SEC: 0.38,
  /** Soft pull toward bankPos.xz for a few frames after leaving water. */
  EXIT_PULL: 3.2,
  EXIT_PULL_SEC: 0.45,
  /** Camera: eye / look height above root while swimming (land FP eye ≈ 1.72). */
  FP_EYE: 0.58,
  TP_LOOK_Y: 1.05,
  /**
   * Stroke cadence (rad/sec phase rates). Slightly slower freestyle so catch /
   * recovery read; breast uses a deliberate pull–glide rhythm.
   */
  FREE_FREQ: 6.55,
  BREAST_FREQ: 3.75,
  FLOAT_FREQ: 2.55,
  /** Kick lags arm cycle (radians) — legs trail the pull. */
  FREE_KICK_LAG: 0.55,
  BREAST_KICK_LAG: 0.85,
  /** Speed thresholds for auto stroke style. */
  BREAST_MAX: 5.3,
  MOVE_EPS: 0.55,
};

export function swimBuoyantY(surfaceY = SWIM.SURFACE_Y) {
  return surfaceY + SWIM.ROOT_OFFSET;
}

/** Prefer a surface slightly under bankPos when present; else nominal. */
export function sampleWaterSurfaceY(waterInfo) {
  if (waterInfo?.bankPos && Number.isFinite(waterInfo.bankPos.y)) {
    return Math.min(waterInfo.bankPos.y - 0.06, SWIM.SURFACE_Y + 0.02);
  }
  return SWIM.SURFACE_Y;
}

export function swimStyleForSpeed(speed, opts = {}) {
  if (opts.style && opts.style !== 'auto') return opts.style;
  if (opts.dive > 0.35) return 'dive';
  if (!(speed > SWIM.MOVE_EPS)) return 'float';
  return speed > SWIM.BREAST_MAX ? 'freestyle' : 'breaststroke';
}

/**
 * Pure limb/torso angle targets for one stroke sample.
 * Agent 3 can drive NPC rigs with these (or call poseSwim directly).
 *
 * Freestyle: catch (entry) → high-elbow pull → exit → recovery over water.
 * Breaststroke: outsweep → insweep → glide, with frog kick lagging the pull.
 *
 * @returns {{ style, torso:{x,y,z}, armL:{x,y,z}, armR:{x,y,z}, legL:{x,y,z}, legR:{x,y,z}, bob }}
 */
export function sampleSwimStroke(t, speed = 0, opts = {}) {
  const style = swimStyleForSpeed(speed, opts);
  const dive = clamp(opts.dive || 0, 0, 1);
  const surge = clamp(opts.surge || 0, 0, 1);
  const T = t || 0;

  if (style === 'freestyle') {
    const p = T * SWIM.FREE_FREQ;
    // Alternate arms; each cycle uses a shaped pull (not pure sin).
    const stroke = (phase) => {
      const u = ((phase / (Math.PI * 2)) % 1 + 1) % 1;
      // 0–0.45 pull (underwater), 0.45–1 recovery (over).
      if (u < 0.45) {
        const k = u / 0.45;
        const pull = easeInOutCubic(k);
        return {
          x: lerp(0.35, -1.55, pull), // entry high → pull back
          y: lerp(0.08, 0.22, raisedCosine(k)),
          z: lerp(0.2, 0.55, Math.sin(Math.PI * k)),
        };
      }
      const k = (u - 0.45) / 0.55;
      const rec = smootherstep(0, 1, k);
      return {
        x: lerp(-1.55, 0.35, easeInOutCubic(rec)),
        y: lerp(0.15, 0.05, rec),
        z: lerp(0.45, 0.18, raisedCosine(rec)),
      };
    };
    const L = stroke(p);
    const R = stroke(p + Math.PI);
    // Flutter kick lags the stronger pull arm.
    const kickP = p * 1.12 - SWIM.FREE_KICK_LAG;
    const roll = laggedSin(p * 0.5, 0.2) * 0.07;
    return {
      style,
      torso: {
        x: 1.26 + dive * 0.32 - surge * 0.1,
        y: 0,
        z: roll,
      },
      armL: { x: L.x, y: L.y, z: L.z },
      armR: { x: R.x, y: -R.y, z: -R.z },
      legL: { x: Math.sin(kickP) * 0.68, y: 0, z: 0.04 },
      legR: { x: -Math.sin(kickP) * 0.68, y: 0, z: -0.04 },
      bob: Math.sin(p * 2) * 0.022 + surge * 0.015,
    };
  }

  if (style === 'breaststroke') {
    const p = T * SWIM.BREAST_FREQ;
    const u = ((p / (Math.PI * 2)) % 1 + 1) % 1;
    // Pull 0–0.4, glide/recover 0.4–1; kick peaks mid-pull lag.
    let pull;
    let armZ;
    let armY;
    if (u < 0.4) {
      const k = u / 0.4;
      pull = easeInOutCubic(k);
      armZ = lerp(0.25, 0.95, raisedCosine(k));
      armY = lerp(0.2, 0.55, k);
    } else {
      const k = (u - 0.4) / 0.6;
      pull = 1 - smootherstep(0, 1, k);
      armZ = lerp(0.85, 0.22, easeInOutCubic(k));
      armY = lerp(0.5, 0.18, k);
    }
    const kickU = ((u + SWIM.BREAST_KICK_LAG / (Math.PI * 2)) % 1 + 1) % 1;
    // Frog: bend+open → snap together → glide straight.
    let kickOpen;
    let kickBend;
    if (kickU < 0.35) {
      const k = kickU / 0.35;
      kickOpen = raisedCosine(k);
      kickBend = lerp(0.2, 1, easeInOutCubic(k));
    } else if (kickU < 0.55) {
      const k = (kickU - 0.35) / 0.2;
      kickOpen = 1 - easeInOutCubic(k);
      kickBend = lerp(1, 0.15, easeInOutCubic(k));
    } else {
      kickOpen = 0;
      kickBend = 0.12;
    }
    return {
      style,
      torso: { x: 0.92 + dive * 0.38 + pull * 0.06, y: 0, z: 0 },
      armL: { x: -0.5 + pull * 0.9, y: armY, z: armZ },
      armR: { x: -0.5 + pull * 0.9, y: -armY, z: -armZ },
      legL: { x: 0.3 + kickBend * 0.9, y: 0, z: 0.12 + kickOpen * 0.5 },
      legR: { x: 0.3 + kickBend * 0.9, y: 0, z: -(0.12 + kickOpen * 0.5) },
      bob: Math.sin(p) * 0.028 * (0.4 + pull * 0.6),
    };
  }

  if (style === 'dive') {
    const p = T * 5.2;
    return {
      style,
      torso: { x: 1.52, y: 0, z: 0 },
      armL: { x: -2.02 + Math.sin(p) * 0.06, y: 0, z: 0.1 },
      armR: { x: -2.02 - Math.sin(p) * 0.06, y: 0, z: -0.1 },
      legL: { x: Math.sin(p * 1.35) * 0.32, y: 0, z: 0.03 },
      legR: { x: -Math.sin(p * 1.35) * 0.32, y: 0, z: -0.03 },
      bob: 0,
    };
  }

  // Float / tread water — slow, asymmetric limb circles.
  const p = T * SWIM.FLOAT_FREQ;
  const tread = laggedSin(p, 0.4);
  return {
    style: 'float',
    torso: { x: 0.16 + Math.sin(p) * 0.035, y: 0, z: Math.sin(p * 0.65) * 0.025 },
    armL: { x: -0.12 + tread * 0.18, y: 0.08, z: 0.52 + Math.sin(p) * 0.2 },
    armR: { x: -0.12 - tread * 0.18, y: -0.08, z: -0.52 - Math.sin(p) * 0.2 },
    legL: { x: Math.sin(p * 1.25 + 0.3) * 0.26, y: 0, z: 0.05 },
    legR: { x: -Math.sin(p * 1.25 + 0.3) * 0.26, y: 0, z: -0.05 },
    bob: Math.sin(p) * 0.032,
  };
}

/**
 * Spring player root Y toward buoyant height with optional dive hold.
 * Mutates velY via return; caller assigns pos.y / vel.y.
 */
export function integrateSwimVertical(posY, velY, buoyantY, dt, opts = {}) {
  const diveHold = !!opts.diveHold;
  const target = diveHold
    ? buoyantY - SWIM.MAX_DIVE_DEPTH * Math.min(1, opts.diveDepth || 1)
    : buoyantY;
  let vy = velY;
  const err = target - posY;
  vy += err * SWIM.BUOYANCY * dt;
  vy *= Math.exp(-SWIM.VERT_DAMP * dt);
  if (opts.surgeImpulse) {
    vy += opts.surgeImpulse;
  }
  let y = posY + vy * dt;
  const minY = buoyantY - SWIM.MAX_DIVE_DEPTH - 0.05;
  const maxY = buoyantY + 0.55;
  if (y < minY) { y = minY; vy = Math.max(0, vy); }
  if (y > maxY) { y = maxY; vy = Math.min(0, vy); }
  return { y, vy };
}

/** Soft XZ pull toward bank when exiting water (avoids ledge stick). */
export function softExitTowardBank(pos, bankPos, dt, strength = SWIM.EXIT_PULL) {
  if (!pos || !bankPos) return;
  const k = 1 - Math.exp(-strength * dt);
  pos.x += (bankPos.x - pos.x) * k * 0.55;
  pos.z += (bankPos.z - pos.z) * k * 0.55;
  if (Number.isFinite(bankPos.y) && pos.y < bankPos.y) {
    pos.y += (bankPos.y - pos.y) * k;
  }
}
