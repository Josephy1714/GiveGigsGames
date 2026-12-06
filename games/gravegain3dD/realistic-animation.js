// GraveGain3dD: Realistic humanoid animation system (BUILD-16 / Agent-3 overhaul).
//
// Upgrades the box-built humanoid rigs from characters.js with:
//  - Locomotion: idle / walk / run with asymmetric weight blending, heel-toe
//    plant via two-bone IK, hip weight-shift, shoulder counter-swing, head
//    look-stability, idle breath / postural sway.
//  - Two-bone IK legs (hip + grafted knee + optional ankle/foot) with
//    procedural foot trajectories; analytic solver exported as solveTwoBone.
//  - Aim / combat / cower / cover / vehicle-driver / micro-rider / swim pose
//    layers (poseAim, poseCombatAim, poseCower, poseCover, poseVehicleDriver,
//    poseMicroRider, poseSwim, poseEnterVehicle, poseExitVehicle).
//  - Bone-based facial expression + auto-blink; staged death crumple; get-up.
//
// Babylon-free at import time so gait / IK / death / curve math is unit-testable.
// Mesh grafting takes BABYLON + scene from characters.js.
// Swim stroke sampling is shared with swimming.js (also Babylon-free).

import {
  sampleSwimStroke, swimStyleForSpeed, SWIM as SWIM_TUNING,
} from './swimming.js';
import {
  clamp, lerp, smoothstep, smootherstep, easeOutCubic, easeInOutCubic,
  expApproach, springDamp, envelope, sampleKeyRow, asymBlend, laggedSin,
  softClamp, raisedCosine,
} from './animation-curves.js';
import { RIG_CONTRACT } from './human-model.js';

export {
  clamp, lerp, smoothstep, smootherstep, easeOutCubic, expApproach, springDamp,
  envelope, sampleKeyRow, asymBlend,
} from './animation-curves.js';

/** Default two-bone lengths from Agent-2 RIG_CONTRACT (hip→knee, knee→ankle). */
export const IK_LIMB = Object.freeze({
  THIGH: RIG_CONTRACT.legLen * 0.5, // 0.42
  SHIN: RIG_CONTRACT.legLen * 0.5,  // 0.42
  /** Soft reach below hip so knees stay slightly bent at plant. */
  REACH: RIG_CONTRACT.legLen * 0.95, // ~0.80
  ARM: RIG_CONTRACT.armLen * 0.5,   // 0.30
  FOOT_FROM_KNEE: RIG_CONTRACT.legLen * 0.48, // ~0.40
});

// Locomotion speed bands (units/sec, matches civ/cop speed ranges in use).
export const GAIT = {
  WALK_BLEND_END: 1.55,
  RUN_BLEND_START: 4.8,
  RUN_BLEND_END: 6.5,
  WALK_FREQ: 6.85,
  RUN_FREQ: 10.4,
  WALK_SWING: 0.52,
  RUN_SWING: 0.92,
  /** Stance fraction of cycle (heel contact → toe-off). */
  STANCE: 0.62,
  /** Hip lateral sway amplitude (world-ish, root-local z plane). */
  WEIGHT_SHIFT: 0.045,
  /** Shoulder yaw counter-swing vs pelvis. */
  SHOULDER_YAW: 0.14,
  /** Head counter-yaw / counter-pitch vs torso (look stability). */
  HEAD_STAB: 0.72,
};

/**
 * Pick first live TransformNode/mesh from a list of candidate refs.
 * Prefers Agent-2 grafted nodes when present over our fallback grafts.
 */
function pickNode(...cands) {
  for (const n of cands) {
    if (n?.rotation || n?.position) return n;
  }
  return null;
}

function metaLen(node, key, fallback) {
  const v = node?.metadata?.[key];
  return (typeof v === 'number' && v > 0.05 && v < 2) ? v : fallback;
}

/**
 * Resolve hip/knee/foot chain for one side ('L'|'R').
 * Prefer Agent-2 clearer graft names when present:
 *   kneeL/R, shinL/R, footL/R, ankleL/R, thighL/R
 * Falls back to Agent-3 graftFullBodyIK nodes. Lengths from metadata or RIG_CONTRACT.
 *
 * @returns {{ hip, knee, foot, shin, thighLen, shinLen, hasIK }}
 */
export function resolveIkLeg(rig, side = 'L') {
  if (!rig) return { hip: null, knee: null, foot: null, shin: null, thighLen: IK_LIMB.THIGH, shinLen: IK_LIMB.SHIN, hasIK: false };
  const S = side === 'R' || side === 'r' ? 'R' : 'L';
  const hip = pickNode(rig['thigh' + S], rig['leg' + S]);
  const knee = pickNode(
    rig['knee' + S],
    rig['Knee' + S],
    hip?.metadata?.knee,
  );
  const foot = pickNode(
    rig['foot' + S],
    rig['ankle' + S],
    rig['Foot' + S],
    knee?.metadata?.foot,
    knee?.metadata?.ankle,
  );
  const shin = pickNode(rig['shin' + S], knee);
  // Prefer measured bind lengths stamped by Agent-2 / our grafter.
  let thighLen = metaLen(hip, 'thighLen', metaLen(knee, 'thighLen', IK_LIMB.THIGH));
  let shinLen = metaLen(knee, 'shinLen', metaLen(foot, 'shinLen', IK_LIMB.SHIN));
  // If knee has a local Y offset, trust that as thigh length.
  if (knee?.position && Math.abs(knee.position.y) > 0.15) {
    thighLen = Math.abs(knee.position.y);
  }
  if (foot?.position && Math.abs(foot.position.y) > 0.12) {
    shinLen = Math.abs(foot.position.y);
  }
  return {
    hip, knee, foot, shin,
    thighLen, shinLen,
    hasIK: !!(hip && knee),
  };
}

/** Cache both legs on the rig so poseLocomotion doesn't re-resolve every frame. */
export function ensureIkCache(rig) {
  if (!rig) return null;
  if (rig._ikCache && rig._ikCache.kneeL === rig.kneeL && rig._ikCache.footL === (rig.footL || rig.ankleL)) {
    return rig._ikCache;
  }
  const L = resolveIkLeg(rig, 'L');
  const R = resolveIkLeg(rig, 'R');
  rig._ikCache = {
    L, R,
    hasIK: L.hasIK && R.hasIK,
    kneeL: rig.kneeL,
    footL: rig.footL || rig.ankleL,
    reach: Math.min(L.thighLen + L.shinLen - 0.04, IK_LIMB.REACH),
  };
  return rig._ikCache;
}

export const EXPRESSIONS = ['neutral', 'alert', 'angry', 'fear', 'pain', 'dead'];

export function createAnimState() {
  return {
    phase: 0,
    lastT: -1,
    baseY: undefined,
    gaitW: { idle: 1, walk: 0, run: 0 },
    aimW: 0,
    coverW: 0,
    blinkT: 2.2 + Math.random() * 1.5,
    blink: 0,
    mood: 'neutral',
    exprW: { neutral: 1, alert: 0, angry: 0, fear: 0, pain: 0, dead: 0 },
    deathT: -1,
    dead: false,
    fallDir: { x: 0, z: -1 },
    // Soft state for realism layers
    _freqSm: 0,
    _bobSm: 0,
    _weightSide: 0,
    _headPitch: 0,
    _headYaw: 0,
    _shoulderYaw: 0,
    _accelSm: 0,
    _turnSm: 0,
    _recoilSm: 0,
    _reactEnv: 0,
    _idlePhase: Math.random() * Math.PI * 2,
    _breathPhase: Math.random() * Math.PI * 2,
    _mountSettle: 1,
    _steerSm: 0,
    _spring: {},
  };
}

export function ensureAnim(rig) {
  if (!rig) return null;
  if (!rig.anim) rig.anim = createAnimState();
  return rig.anim;
}

// Blended gait weights for a ground speed. Always sums to 1.
export function gaitTargets(speed) {
  const run = smootherstep(GAIT.RUN_BLEND_START, GAIT.RUN_BLEND_END, speed);
  const walk = smootherstep(0.28, GAIT.WALK_BLEND_END, speed) * (1 - run);
  const idle = Math.max(0, 1 - walk - run);
  return { idle, walk, run };
}

export function advanceGait(st, speed, dt) {
  const tgt = gaitTargets(speed);
  // Asymmetric: enter walk/run a bit faster than collapse back to idle so
  // takeoff reads decisive while stop settles soft.
  st.gaitW.idle = asymBlend(st.gaitW.idle, tgt.idle, dt, 2.2, 4.0);
  st.gaitW.walk = asymBlend(st.gaitW.walk, tgt.walk, dt, 4.2, 2.6);
  st.gaitW.run = asymBlend(st.gaitW.run, tgt.run, dt, 5.0, 3.2);
  // Renormalize so weights always sum ~1 after independent blends.
  const sum = st.gaitW.idle + st.gaitW.walk + st.gaitW.run || 1;
  st.gaitW.idle /= sum;
  st.gaitW.walk /= sum;
  st.gaitW.run /= sum;

  const freq = st.gaitW.walk * GAIT.WALK_FREQ + st.gaitW.run * GAIT.RUN_FREQ;
  const prev = st._freqSm ?? freq;
  st._freqSm = expApproach(prev, freq, 4.5, dt);
  // Idle micro-phase keeps breath/sway alive without advancing stride.
  st._idlePhase = (st._idlePhase || 0) + dt * 1.15;
  st._breathPhase = (st._breathPhase || 0) + dt * (1.55 + st.gaitW.idle * 0.25);
  st.phase += dt * st._freqSm;
  return st.gaitW;
}

function softBone(bone, x, y, z, k) {
  if (!bone?.rotation) return;
  const kk = clamp(k, 0, 1);
  bone.rotation.x = lerp(bone.rotation.x, x, kk);
  bone.rotation.y = lerp(bone.rotation.y, y, kk);
  bone.rotation.z = lerp(bone.rotation.z, z, kk);
}

function springBone(bone, x, y, z, st, key, dt, omega = 12) {
  if (!bone?.rotation || !st) {
    softBone(bone, x, y, z, Math.min(1, (dt || 0.016) * omega));
    return;
  }
  if (!st._spring) st._spring = {};
  let s = st._spring[key];
  if (!s) {
    s = st._spring[key] = {
      x: bone.rotation.x, y: bone.rotation.y, z: bone.rotation.z,
      vx: 0, vy: 0, vz: 0,
    };
  }
  const sx = { v: s.vx };
  const sy = { v: s.vy };
  const sz = { v: s.vz };
  s.x = springDamp(s.x, x, sx, dt, omega);
  s.y = springDamp(s.y, y, sy, dt, omega);
  s.z = springDamp(s.z, z, sz, dt, omega);
  s.vx = sx.v; s.vy = sy.v; s.vz = sz.v;
  bone.rotation.x = s.x;
  bone.rotation.y = s.y;
  bone.rotation.z = s.z;
}

// Analytic two-bone IK in the sagittal (z forward / y up) plane.
// Hip at origin, thigh length L1, shin length L2, foot target (tz, ty)
// with ty negative (below hip). Returns { hip, knee }.
export function solveTwoBone(L1, L2, tz, ty) {
  const eps = 1e-6;
  let d = Math.hypot(tz, ty);
  d = clamp(d, Math.abs(L1 - L2) + eps, L1 + L2 - eps);
  const aim = Math.atan2(tz, -ty);
  const cosKnee = clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1);
  const kneeInterior = Math.acos(cosKnee);
  const knee = -(Math.PI - kneeInterior);
  const cosHip = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  const off = Math.acos(cosHip);
  const h1 = aim + off;
  const h2 = aim - off;
  const e1 = (L1 * Math.sin(h1) + L2 * Math.sin(h1 + knee) - tz) ** 2
    + (-L1 * Math.cos(h1) - L2 * Math.cos(h1 + knee) - ty) ** 2;
  const e2 = (L1 * Math.sin(h2) + L2 * Math.sin(h2 + knee) - tz) ** 2
    + (-L1 * Math.cos(h2) - L2 * Math.cos(h2 + knee) - ty) ** 2;
  return { hip: e1 <= e2 ? h1 : h2, knee };
}

export function fkTwoBone(L1, L2, hip, knee) {
  return {
    z: L1 * Math.sin(hip) + L2 * Math.sin(hip + knee),
    y: -L1 * Math.cos(hip) - L2 * Math.cos(hip + knee),
  };
}

/**
 * Procedural foot target + pitch for a gait cycle.
 * u in [0,1), stride S, lift H. Stance: heel→flat→toe-off; swing: clearance arc.
 * Returns { z, y, pitch } where pitch > 0 = toes up (dorsiflex), < 0 = plantar.
 */
export function footTarget(u, stride, lift) {
  const uu = ((u % 1) + 1) % 1;
  const stance = GAIT.STANCE;
  if (uu < stance) {
    const k = uu / stance;
    // Heel strike → midstance flat → toe-off roll.
    const z = lerp(stride * 0.48, -stride * 0.52, easeInOutCubic(k));
    // Slight early sink then plant (heel), mid flat, late push-off rise on toes.
    let y = 0;
    let pitch = 0;
    if (k < 0.18) {
      const h = k / 0.18;
      y = lerp(0.012, 0, easeOutCubic(h));
      pitch = lerp(0.28, 0.02, easeOutCubic(h)); // heel down, toes up
    } else if (k < 0.72) {
      const h = (k - 0.18) / 0.54;
      y = 0;
      pitch = lerp(0.02, -0.08, h); // roll onto ball
    } else {
      const h = (k - 0.72) / 0.28;
      y = raisedCosine(h) * 0.018;
      pitch = lerp(-0.08, -0.42, easeInOutCubic(h)); // toe-off
    }
    return { z, y, pitch };
  }
  // Swing: clear ground, toes up mid-swing, prepare heel strike.
  const k = (uu - stance) / (1 - stance);
  const arc = Math.sin(Math.PI * k);
  const z = lerp(-stride * 0.52, stride * 0.48, easeInOutCubic(k));
  const y = lift * (0.15 + 0.85 * arc);
  const pitch = lerp(-0.2, 0.35, raisedCosine(k)) - 0.08 * (1 - k);
  return { z, y, pitch };
}

export function setMood(st, name) {
  if (!st || !EXPRESSIONS.includes(name)) return;
  st.mood = name;
}

export function smoothAim(st, target, dt) {
  if (!st) return 0;
  // Softer settle into / out of aim so civilians & cops aren't snappy.
  const tgt = clamp(target, 0, 1);
  const rate = tgt > (st.aimW || 0) ? 5.5 : 3.8;
  st.aimW = expApproach(st.aimW || 0, tgt, rate, dt > 0 ? dt : 0.016);
  return st.aimW;
}

export function smoothCover(st, target, dt) {
  if (!st) return 0;
  const tgt = clamp(target, 0, 1);
  const rate = tgt > (st.coverW || 0) ? 4.8 : 3.2;
  st.coverW = expApproach(st.coverW ?? 0, tgt, rate, dt > 0 ? dt : 0.016);
  return st.coverW;
}

// FK aim layer: blends raised weapon arm + optional support hand over locomotion.
export function poseAim(rig, w, opts = {}) {
  if (!rig || w < 0.001) return;
  const blend = clamp(w, 0, 1);
  const aimYaw = clamp(opts.aimYaw ?? 0, -1.15, 1.15);
  const aimPitch = clamp(opts.aimPitch ?? 0, -0.7, 0.7);
  const recoil = clamp(opts.recoil ?? 0, 0, 1);
  const twoHand = opts.twoHanded !== false;
  const settle = opts.settle ?? 1;
  const k = Math.min(1, blend * (0.55 + 0.45 * settle));
  const armRaise = -1.28 - recoil * 0.28 + aimPitch * 0.22;
  try {
    if (rig.armR) {
      softBone(rig.armR,
        armRaise,
        aimYaw * 0.92,
        0.04 + aimYaw * -0.04,
        k);
    }
    if (rig.armL) {
      if (twoHand) {
        softBone(rig.armL,
          -0.88 - recoil * 0.1 + aimPitch * 0.08,
          aimYaw * 0.48,
          0.16,
          k * 0.85);
      } else {
        softBone(rig.armL, -0.22, 0.04, 0.1, k * 0.4);
      }
    }
    if (rig.elbowR) softBone(rig.elbowR, -(0.58 + recoil * 0.36), 0, 0, k);
    if (rig.elbowL && twoHand) softBone(rig.elbowL, -0.4, 0, 0, k * 0.82);
    if (rig.torso && opts.additiveTorso !== false) {
      rig.torso.rotation.y += aimYaw * 0.28 * blend;
      rig.torso.rotation.x += aimPitch * 0.12 * blend - recoil * 0.055 * blend;
      // Mild shoulder shrug into the stock / pistol.
      rig.torso.rotation.z += aimYaw * -0.04 * blend;
    }
    if (rig.weaponMesh && typeof opts.recoil === 'number') {
      const bz = rig.weaponMesh.metadata?.baseZ ?? 0.22;
      rig.weaponMesh.position.z = bz - recoil * 0.3;
    }
  } catch (e) { /* disposed */ }
}

export function poseCombatAim(rig, w, opts = {}) {
  poseAim(rig, w, { twoHanded: false, settle: 0.85, ...opts });
  if (!rig?.armR || w < 0.01) return;
  const blend = clamp(w, 0, 1);
  const pitch = clamp(opts.aimPitch ?? -0.08, -0.5, 0.35);
  try {
    softBone(rig.armR, -1.18 + pitch * 0.18, clamp(opts.aimYaw ?? 0, -0.9, 0.9) * 0.7, -0.05, blend * 0.9);
    if (rig.elbowR) softBone(rig.elbowR, -0.52, 0, 0, blend * 0.85);
  } catch (e) { /* disposed */ }
}

export function poseCower(rig, w = 1, t = 0) {
  if (!rig || w < 0.01) return;
  // Slower tremble — fear reads better than vibration.
  const shake = Math.sin((t || 0) * 7.2) * 0.04 * w;
  const tremble = Math.sin((t || 0) * 11.4) * 0.022 * w;
  const breath = Math.sin((t || 0) * 2.1) * 0.02 * w;
  const k = w * 0.72;
  try {
    softBone(rig.armL, -1.12 + shake + breath, 0.14, 0.32 + tremble, k);
    softBone(rig.armR, -1.12 - shake + breath, -0.14, -0.32 - tremble, k);
    if (rig.torso) softBone(rig.torso, -0.22 + tremble * 0.4 + breath, shake * 0.35, tremble, k * 0.55);
    if (rig.root) softBone(rig.root, -0.14 + breath * 0.5, 0, shake * 0.22, k * 0.35);
    if (rig.legL) softBone(rig.legL, 0.26, 0, 0.1, k * 0.45);
    if (rig.legR) softBone(rig.legR, 0.2, 0, -0.08, k * 0.45);
    if (rig.elbowL) softBone(rig.elbowL, -0.62, 0, 0, k);
    if (rig.elbowR) softBone(rig.elbowR, -0.62, 0, 0, k);
    if (rig.kneeL) softBone(rig.kneeL, -0.72, 0, 0, k * 0.65);
    if (rig.kneeR) softBone(rig.kneeR, -0.66, 0, 0, k * 0.65);
  } catch (e) { /* disposed */ }
}

/** Startle / flinch reaction for nearby civilians (hijack noise, gunfire). */
export function poseCivilianReact(rig, w = 1, t = 0, kind = 'startle') {
  if (!rig || w < 0.01) return;
  const k = clamp(w, 0, 1) * 0.78; // overall less snappy
  const wave = Math.sin((t || 0) * 8.5);
  const slow = Math.sin((t || 0) * 3.2);
  try {
    if (kind === 'flee') {
      softBone(rig.torso, 0.22 + wave * 0.025 + slow * 0.015, 0, 0, k * 0.7);
      softBone(rig.armL, -0.78 - wave * 0.1, 0.05, 0.28 + slow * 0.04, k * 0.75);
      softBone(rig.armR, -0.78 + wave * 0.1, -0.05, -0.28 - slow * 0.04, k * 0.75);
      if (rig.elbowL) softBone(rig.elbowL, -0.45 - Math.max(0, wave) * 0.15, 0, 0, k * 0.6);
      if (rig.elbowR) softBone(rig.elbowR, -0.45 - Math.max(0, -wave) * 0.15, 0, 0, k * 0.6);
    } else {
      softBone(rig.armL, -1.28 + wave * 0.04, 0.18, 0.4, k * 0.8);
      softBone(rig.armR, -1.28 - wave * 0.04, -0.18, -0.4, k * 0.8);
      softBone(rig.torso, -0.1 + slow * 0.02, 0, wave * 0.03, k * 0.5);
      if (rig.root) softBone(rig.root, 0.16, 0, 0, k * 0.35);
      if (rig.elbowL) softBone(rig.elbowL, -0.5, 0, 0, k * 0.7);
      if (rig.elbowR) softBone(rig.elbowR, -0.5, 0, 0, k * 0.7);
    }
  } catch (e) { /* disposed */ }
}

/** Low-ready firearm pose (weapon drawn, not ADS). */
export function poseFirearmReady(rig, w = 1, opts = {}) {
  if (!rig || w < 0.01) return;
  const blend = clamp(w, 0, 1) * 0.85;
  const pitch = clamp(opts.aimPitch ?? -0.12, -0.45, 0.25);
  try {
    softBone(rig.armR, -0.68 + pitch * 0.15, clamp(opts.aimYaw ?? 0, -0.4, 0.4) * 0.3, -0.05, blend);
    softBone(rig.armL, -0.2, 0.05, 0.1, blend * 0.5);
    if (rig.elbowR) softBone(rig.elbowR, -0.38, 0, 0, blend);
    if (rig.torso) {
      softBone(rig.torso,
        lerp(rig.torso.rotation.x, 0.05, blend * 0.35),
        (opts.aimYaw ?? 0) * 0.1 * blend,
        rig.torso.rotation.z * (1 - blend * 0.15),
        blend * 0.6);
    }
  } catch (e) { /* disposed */ }
}

/**
 * Enter / sit settle into a vehicle. progress 0..1 (door reach → foot in → seated).
 */
export function poseEnterVehicle(rig, progress = 0, opts = {}) {
  if (!rig) return;
  const p = clamp(progress, 0, 1);
  const reach = smootherstep(0, 0.32, p);
  const stepIn = smootherstep(0.18, 0.62, p);
  const sit = smootherstep(0.48, 1, p);
  const settle = smootherstep(0.7, 1, p);
  const side = opts.doorSide < 0 ? -1 : 1;
  const k = 0.42 + settle * 0.2;
  try {
    softBone(rig.armL, lerp(-0.18, -0.92, reach), 0.05 * side, lerp(0.08, 0.32 * side, reach), k);
    softBone(rig.armR, lerp(-0.12, -0.5, reach * 0.65), -0.04 * side, lerp(-0.06, -0.12, reach), k * 0.9);
    softBone(rig.legL, lerp(0, 0.5 + 0.12 * side, stepIn), 0, 0.06 * side, k);
    softBone(rig.legR, lerp(0, -0.98, sit), 0, -0.05 * side, k);
    softBone(rig.torso,
      lerp(0.04, 0.2, sit) - reach * 0.06 + settle * 0.02,
      side * 0.14 * (1 - sit),
      side * 0.04 * (1 - settle),
      k * 0.85);
    if (rig.kneeL) softBone(rig.kneeL, lerp(0, -0.82, stepIn), 0, 0, k);
    if (rig.kneeR) softBone(rig.kneeR, lerp(0, -1.22, sit), 0, 0, k);
    if (rig.elbowL) softBone(rig.elbowL, lerp(0, -0.35, reach), 0, 0, k * 0.7);
    if (rig.elbowR) softBone(rig.elbowR, lerp(0, -0.28, sit), 0, 0, k * 0.7);
    if (rig.root && opts.seatBias) {
      rig.root.position.y -= sit * 0.42 * opts.seatBias;
    }
  } catch (e) { /* disposed */ }
}

/** Exit vehicle: unbuckle → plant foot → stand. progress 0..1. */
export function poseExitVehicle(rig, progress = 0, opts = {}) {
  if (!rig) return;
  const p = clamp(progress, 0, 1);
  const unbuckle = smootherstep(0, 0.28, p);
  const plant = smootherstep(0.18, 0.68, p);
  const stand = smootherstep(0.52, 1, p);
  const side = opts.doorSide < 0 ? -1 : 1;
  const k = 0.42 + stand * 0.18;
  try {
    softBone(rig.armL, lerp(-0.55, -0.22, stand), 0, lerp(0.18, 0.06, stand), k);
    softBone(rig.armR, lerp(-0.48, -0.12, stand), 0, lerp(-0.1, -0.05, stand), k);
    softBone(rig.legL, lerp(-0.9, 0.12, plant), 0, 0.07 * side * (1 - stand), k);
    softBone(rig.legR, lerp(-0.35, 0.04, stand), 0, -0.04 * side * (1 - stand), k);
    softBone(rig.torso,
      lerp(0.2, 0.02, stand) - unbuckle * 0.04,
      side * 0.12 * (1 - stand),
      0,
      k * 0.85);
    if (rig.kneeL) softBone(rig.kneeL, lerp(-1.15, -0.08, plant), 0, 0, k);
    if (rig.kneeR) softBone(rig.kneeR, lerp(-0.4, -0.04, stand), 0, 0, k);
    if (rig.root && opts.rise) {
      rig.root.position.y += stand * 0.28 * opts.rise;
    }
  } catch (e) { /* disposed */ }
}

export function poseCover(rig, w = 1) {
  if (!rig || w < 0.01) return;
  const k = clamp(w, 0, 1) * 0.75;
  try {
    if (rig.root) softBone(rig.root, 0.36, 0, 0.04, k);
    if (rig.torso) softBone(rig.torso, 0.22, 0.05, 0.05, k);
    if (rig.armL) softBone(rig.armL, -0.55, 0.08, 0.12, k);
    if (rig.armR) softBone(rig.armR, -0.45, -0.06, -0.1, k);
    if (rig.kneeL) softBone(rig.kneeL, -0.92, 0, 0, k);
    if (rig.kneeR) softBone(rig.kneeR, -0.8, 0, 0, k);
    if (rig.legL) softBone(rig.legL, 0.14, 0, 0.06, k * 0.55);
    if (rig.legR) softBone(rig.legR, 0.1, 0, -0.05, k * 0.55);
  } catch (e) { /* disposed */ }
}

// Seated / wheel pose for hover-cruiser drive-by.
export function poseVehicleDriver(rig, st, s, t, dt) {
  if (!rig) return;
  st = st || ensureAnim(rig);
  const dti = dt > 0 ? dt : 0.016;
  const steer = clamp(s?.steer ?? 0, -1, 1);
  st._steerSm = expApproach(st._steerSm || 0, steer, 6, dti);
  const smSteer = st._steerSm;
  const spdN = clamp(s?.spdN ?? 0, 0, 1);
  const brake = s?.braking ? 1 : 0;
  const aimOn = !!(s?.firing || s?.aiming);
  smoothAim(st, aimOn ? 1 : 0, dti);
  // Mount settle: ease into seated posture after enter.
  st._mountSettle = expApproach(st._mountSettle ?? 0, 1, 2.8, dti);
  const settle = st._mountSettle;
  const breath = Math.sin((t || 0) * 1.6) * 0.01 * (1 - spdN * 0.5);
  const rumble = Math.sin((t || 0) * (4.5 + spdN * 6)) * 0.006 * spdN;
  try {
    if (rig.torso) {
      softBone(rig.torso,
        (0.1 + spdN * 0.05 - brake * 0.1 + breath + rumble) * settle,
        smSteer * 0.12 * settle,
        -smSteer * 0.08 * settle,
        0.28 + settle * 0.2);
    }
    if (rig.armL) {
      softBone(rig.armL,
        (-0.55 - smSteer * 0.16 - brake * 0.04) * settle,
        0.04,
        0.2 * settle,
        0.32);
    }
    if (rig.armR) {
      softBone(rig.armR,
        (-0.5 + smSteer * 0.1 - brake * 0.03) * settle,
        -0.03,
        -0.1 * settle,
        0.32);
    }
    if (rig.legL) softBone(rig.legL, -0.3 * settle, 0, 0.04, 0.22);
    if (rig.legR) softBone(rig.legR, (-0.35 - brake * 0.12) * settle, 0, -0.03, 0.22);
    if (rig.kneeL) softBone(rig.kneeL, -0.95 * settle, 0, 0, 0.25);
    if (rig.kneeR) softBone(rig.kneeR, (-1.05 - brake * 0.15) * settle, 0, 0, 0.25);
    if (rig.elbowL) softBone(rig.elbowL, -0.28 * settle, 0, 0, 0.28);
    if (rig.elbowR) softBone(rig.elbowR, -0.26 * settle, 0, 0, 0.28);
  } catch (e) { /* disposed */ }
  if (st.aimW > 0.01) {
    poseAim(rig, st.aimW, {
      aimYaw: s?.aimYaw ?? 0,
      aimPitch: s?.aimPitch ?? 0,
      recoil: s?.recoil ?? 0,
      twoHanded: false,
      settle: 0.9,
    });
  }
}

function updateExprWeights(st, dt) {
  const k = Math.min(1, dt * 4.2);
  for (const e of EXPRESSIONS) {
    st.exprW[e] = lerp(st.exprW[e], st.mood === e ? 1 : 0, k);
  }
}

export function updateFace(rig, st, t, dt) {
  if (!rig || !rig.face || !st) return;
  updateExprWeights(st, dt);
  const w = st.exprW;
  st.blinkT -= dt;
  if (st.blinkT <= 0) {
    st.blink = 0.11 + Math.random() * 0.04;
    st.blinkT = 1.6 + Math.random() * 3.8;
  }
  if (st.blink > 0) st.blink -= dt;
  const lidShut = clamp((st.blink > 0 ? 1 : 0) + w.angry * 0.35 + w.dead * 0.85 + w.pain * 0.4, 0, 1);
  const f = rig.face;
  const t2 = t || 0;
  try {
    if (f.lidL) f.lidL.scaling.y = Math.max(0.06, (f.lidL.metadata?.baseY ?? 1) * (1 - 0.94 * lidShut));
    if (f.lidR) f.lidR.scaling.y = Math.max(0.06, (f.lidR.metadata?.baseY ?? 1) * (1 - 0.94 * lidShut));
    const browTilt = w.angry * 0.38 - w.fear * 0.22 - w.alert * 0.08;
    const browDrop = w.angry * 0.035 + w.pain * 0.02 - w.fear * 0.02;
    if (f.browL) {
      f.browL.rotation.z = -browTilt;
      f.browL.position.y = (f.browL.metadata?.baseY ?? f.browL.position.y) - browDrop;
    }
    if (f.browR) {
      f.browR.rotation.z = browTilt;
      f.browR.position.y = (f.browR.metadata?.baseY ?? f.browR.position.y) - browDrop;
    }
    const jawOpen = w.dead * 0.5 + w.pain * 0.34 + w.fear * 0.18 + w.angry * 0.06
      + (w.pain > 0.3 ? Math.abs(Math.sin(t2 * 28)) * 0.08 * w.pain : 0);
    if (f.jaw) f.jaw.rotation.x = clamp(jawOpen, 0, 0.65);
  } catch (e) { /* headless / disposed */ }
}

/**
 * Counter-rotate look pivot against torso so gaze stays world-stable.
 * Prefers rig.headLook (our pivot), then face.layer, then Agent-2 head/neck meshes.
 */
function applyHeadStability(rig, st, torsoYaw, torsoPitch, torsoRoll, dt, amount) {
  const look = rig.headLook || rig.face?.layer || rig.head || rig.neck;
  if (!look?.rotation || amount < 0.01) return;
  const stab = GAIT.HEAD_STAB * amount;
  const tgtPitch = -torsoPitch * stab + (st._breathPhase ? Math.sin(st._breathPhase) * 0.012 * (1 - amount * 0.5) : 0);
  const tgtYaw = -torsoYaw * stab * 0.85;
  const tgtRoll = -torsoRoll * stab * 0.5;
  st._headPitch = expApproach(st._headPitch || 0, tgtPitch, 9, dt);
  st._headYaw = expApproach(st._headYaw || 0, tgtYaw, 9, dt);
  const k = Math.min(1, dt * 10);
  softBone(look, st._headPitch, st._headYaw, tgtRoll, k);
  // Keep Agent-2 shell head/neck in soft sync when look pivot is separate.
  if (look !== rig.head && rig.head?.rotation && look === rig.headLook) {
    softBone(rig.head, st._headPitch * 0.85, st._headYaw * 0.85, tgtRoll * 0.6, k * 0.7);
  }
  if (look !== rig.neck && rig.neck?.rotation && look === rig.headLook) {
    softBone(rig.neck, st._headPitch * 0.45, st._headYaw * 0.4, tgtRoll * 0.3, k * 0.55);
  }
}

// Full locomotion pose. Owns limb + torso rotations and vertical bob only;
// root yaw/position (copyFrom) stays with the caller. dt<=0 derives from t.
export function poseLocomotion(rig, st, speed, t, dt, opts = {}) {
  if (!rig || !st || !rig.legL || !rig.legR) return st;
  if (st.deathT >= 0) return st;
  if (!(dt > 0)) {
    dt = st.lastT < 0 ? 0.016 : clamp(t - st.lastT, 0, 0.05);
  }
  st.lastT = t;
  if (opts.aimTarget !== undefined) smoothAim(st, opts.aimTarget, dt);
  if (opts.coverTarget !== undefined) smoothCover(st, opts.coverTarget, dt);
  if (rig.root?.position) {
    if (st.baseY === undefined || Math.abs(rig.root.position.y - st.baseY) > 0.5) {
      st.baseY = rig.root.position.y;
    }
  }
  advanceGait(st, Math.abs(speed), dt);
  const { idle, walk, run } = st.gaitW;
  const p = st.phase + (opts.phase || 0);
  const t2 = t || 0;
  const moveW = walk + run;

  // Smooth accel / turn inputs for lean (avoids twitchy torso).
  st._accelSm = expApproach(st._accelSm || 0, clamp(opts.accel ?? 0, -1, 1), 6, dt);
  st._turnSm = expApproach(st._turnSm || 0, clamp(opts.turn ?? 0, -1, 1), 7, dt);
  const accelLean = st._accelSm * 0.075;
  const turnLean = st._turnSm;

  // Weight-shift: which foot is in stance (phase 0 = L heel contact-ish).
  const cycle = ((p / (Math.PI * 2)) % 1 + 1) % 1;
  const stanceSide = cycle < 0.5 ? -1 : 1; // -1 = left stance early half
  const weightTgt = stanceSide * moveW * GAIT.WEIGHT_SHIFT;
  st._weightSide = expApproach(st._weightSide || 0, weightTgt, 8, dt);

  // Vertical bob (twice per stride) + idle breathing + plant compression.
  const bobAmp = walk * 0.028 + run * 0.052;
  const strideBob = -bobAmp * (0.5 - 0.5 * Math.cos(2 * p));
  const breath = idle * 0.011 * Math.sin(st._breathPhase || t2 * 1.55);
  const plantDip = moveW * 0.01 * Math.max(0, Math.sin(2 * p)); // compress on double-support-ish
  const idleSwayY = idle * 0.004 * Math.sin((st._idlePhase || 0) * 0.7);
  const bobRaw = strideBob + breath - plantDip + idleSwayY;
  st._bobSm = expApproach(st._bobSm || 0, bobRaw, 14, dt);
  const bob = st._bobSm;
  if (rig.root?.position && st.baseY !== undefined) {
    rig.root.position.y = st.baseY + bob;
    // Mild lateral weight shift on root (reads as hip sway).
    if (rig.root.position.x != null && opts.applyHipSway !== false) {
      // Don't fight caller XZ; use rotation.z lean instead below.
    }
  }

  const boneK = Math.min(1, dt * 9.5);
  const ik = ensureIkCache(rig);
  if (ik?.hasIK) {
    const stride = walk * 0.82 + run * 1.42;
    const lift = (0.045 + walk * 0.075 + run * 0.14) * moveW;
    const reach = ik.reach || IK_LIMB.REACH;
    const legs = [
      { ...ik.L, u: cycle, side: -1 },
      { ...ik.R, u: (cycle + 0.5) % 1, side: 1 },
    ];
    for (const leg of legs) {
      if (!leg.hip || !leg.knee) continue;
      const ft = footTarget(leg.u, Math.max(stride, 0.02), lift);
      // Stance lock: during mid-stance, pin Y closer to ground (less skate).
      const stance = GAIT.STANCE;
      const inStance = leg.u < stance;
      const stanceFlat = inStance ? smootherstep(0.12, 0.55, leg.u / stance) * (1 - smootherstep(0.7, 1, leg.u / stance)) : 0;
      const idleSway = idle * 0.028 * Math.sin((st._idlePhase || 0) + (leg.side > 0 ? Math.PI : 0));
      const sidePush = st._weightSide * leg.side * 0.15;
      const L1 = leg.thighLen || IK_LIMB.THIGH;
      const L2 = leg.shinLen || IK_LIMB.SHIN;
      const plantY = -reach + ft.y * moveW * (1 - stanceFlat * 0.85)
        - bob + idle * 0.008 * Math.abs(Math.sin(st._idlePhase || 0));
      const sol = solveTwoBone(
        L1, L2,
        ft.z * moveW + idleSway * 0.15 + sidePush,
        plantY,
      );
      // Hip abduction for weight shift + slight forward pelvic yaw opposing shoulders.
      const hipY = -st._shoulderYaw * 0.55 * moveW * leg.side * 0.15;
      const hipZ = leg.side * (idle * 0.04 + moveW * 0.03 + st._weightSide * leg.side * 2.2);
      softBone(leg.hip, clamp(sol.hip, -1.15, 1.15), softClamp(hipY, 0.08), softClamp(hipZ, 0.12), boneK);
      softBone(leg.knee, clamp(sol.knee, -2.15, -0.02 * idle), 0, 0, boneK);
      // Heel-toe ankle pitch when foot/ankle nodes exist (Agent-2 / graftFeet).
      if (leg.foot?.rotation) {
        const plantPitch = ft.pitch * moveW * (inStance ? 1 : 0.85)
          + idle * 0.02 * Math.sin(st._breathPhase || 0);
        softBone(leg.foot, plantPitch, 0, 0, boneK);
      }
    }
  } else {
    const sL = Math.sin(p);
    const sR = Math.sin(p + Math.PI);
    const sw = walk * GAIT.WALK_SWING + run * GAIT.RUN_SWING;
    softBone(rig.legL,
      sw * sL + walk * 0.09 * Math.sin(2 * p + 1.2) + run * 0.07 * Math.sin(2 * p + 0.8)
        + idle * 0.03 * Math.sin((st._idlePhase || 0) + 0.4),
      0, idle * 0.03 + st._weightSide * -0.4, boneK);
    softBone(rig.legR,
      sw * sR + walk * 0.09 * Math.sin(2 * (p + Math.PI) + 1.2) + run * 0.07 * Math.sin(2 * (p + Math.PI) + 0.8)
        + idle * 0.03 * Math.sin((st._idlePhase || 0) + 2.1),
      0, -idle * 0.03 + st._weightSide * 0.4, boneK);
  }

  const aimFade = 1 - (st.aimW || 0) * 0.92;
  const coverFade = 1 - (st.coverW || 0) * 0.88;
  const upperMul = aimFade * coverFade;

  // Pelvis / torso: run lean, stride counter-rotation, weight-shift roll, breath.
  const shoulderYawTgt = laggedSin(p, 0.35) * (walk * GAIT.SHOULDER_YAW + run * (GAIT.SHOULDER_YAW + 0.04));
  st._shoulderYaw = expApproach(st._shoulderYaw || 0, shoulderYawTgt, 10, dt);
  const torsoPitch = run * 0.2 + walk * 0.04 * Math.sin(2 * p + 0.4)
    + idle * 0.016 * Math.sin(st._breathPhase || t2 * 1.55)
    + accelLean + (opts.cover ?? st.coverW ?? 0) * 0.16;
  const torsoYaw = (st._shoulderYaw + turnLean * 0.18) * upperMul;
  const torsoRoll = (idle * 0.028 * Math.sin((st._idlePhase || 0) * 0.85)
    + st._weightSide * 3.5 * moveW
    + (opts.strafe || 0) * 0.1) * upperMul;

  if (rig.torso) {
    softBone(rig.torso, torsoPitch, torsoYaw, softClamp(torsoRoll, 0.14), boneK);
  }

  // Arms: opposite-phase counter-swing; shoulders lead slightly via torso yaw.
  const armSwing = (walk * 0.46 + run * 0.82) * upperMul;
  const elbows = rig.elbowL && rig.elbowR;
  if (rig.armL && rig.armR) {
    const sL = laggedSin(p, 0.22);
    const sR = laggedSin(p + Math.PI, 0.22);
    const idleArm = idle * 0.045;
    softBone(rig.armL,
      -(armSwing * sL) + idleArm * Math.sin((st._breathPhase || 0) + 0.5),
      -st._shoulderYaw * 0.35 * upperMul,
      0.07 + idle * 0.025 * Math.sin((st._idlePhase || 0) * 0.9) + moveW * 0.02,
      boneK);
    softBone(rig.armR,
      -(armSwing * sR) + idleArm * Math.sin((st._breathPhase || 0) + 1.0),
      st._shoulderYaw * 0.35 * upperMul,
      -0.07 - idle * 0.025 * Math.sin((st._idlePhase || 0) * 0.9) - moveW * 0.02,
      boneK);
    if (elbows) {
      const bend = (0.22 + walk * 0.22 + run * 0.72) * upperMul;
      softBone(rig.elbowL, -(bend + walk * 0.18 * Math.max(0, sL) + run * 0.22 * Math.max(0, sL)), 0, 0, boneK);
      softBone(rig.elbowR, -(bend + walk * 0.18 * Math.max(0, sR) + run * 0.22 * Math.max(0, sR)), 0, 0, boneK);
    }
  }

  // Head look-stability against torso motion (stronger when idle/walk).
  applyHeadStability(rig, st, torsoYaw, torsoPitch, torsoRoll, dt, (idle * 0.9 + walk * 0.7 + run * 0.35) * upperMul);

  const coverW = opts.cover ?? st.coverW ?? 0;
  if (coverW > 0.01) poseCover(rig, coverW);
  const cowerW = opts.cower ?? 0;
  if (cowerW > 0.01) poseCower(rig, cowerW, t2);

  // Civilian react: soft envelope so layers aren't binary snappy.
  if (opts.react > 0.01) {
    const env = envelope(opts.reactAge ?? 0.2, 0.1, 0.15, 0.75, 0.45, opts.reactHold ?? 0.5);
    const rw = (opts.react * env.value) || opts.react;
    st._reactEnv = expApproach(st._reactEnv || 0, rw, 5, dt);
    poseCivilianReact(rig, st._reactEnv, t2, opts.reactKind || 'startle');
  } else if (st._reactEnv > 0.01) {
    st._reactEnv = expApproach(st._reactEnv, 0, 3.5, dt);
    poseCivilianReact(rig, st._reactEnv, t2, opts.reactKind || 'startle');
  }

  if (opts.firearmReady > 0.01 && !(st.aimW > 0.2) && !(opts.combatAim > 0.01)) {
    poseFirearmReady(rig, opts.firearmReady, { aimYaw: opts.aimYaw, aimPitch: opts.aimPitch });
  }
  // Recoil spring for aim layer.
  if (opts.recoil != null) {
    st._recoilSm = expApproach(st._recoilSm || 0, clamp(opts.recoil, 0, 1), 18, dt);
  }
  if (opts.combatAim > 0.01) {
    poseCombatAim(rig, opts.combatAim, {
      aimYaw: opts.aimYaw, aimPitch: opts.aimPitch, recoil: st._recoilSm || opts.recoil,
    });
  } else if ((st.aimW > 0.05 || opts.applyAim) && !opts.skipAim) {
    poseAim(rig, st.aimW, {
      aimYaw: opts.aimYaw ?? 0,
      aimPitch: opts.aimPitch ?? 0,
      recoil: st._recoilSm || opts.recoil || 0,
      twoHanded: opts.twoHanded !== false,
    });
  }
  if (opts.enterVehicle != null && opts.enterVehicle > 0.001) {
    poseEnterVehicle(rig, opts.enterVehicle, { doorSide: opts.doorSide ?? -1, seatBias: opts.seatBias ?? 1 });
  }
  if (opts.exitVehicle != null && opts.exitVehicle > 0.001) {
    poseExitVehicle(rig, opts.exitVehicle, { doorSide: opts.doorSide ?? -1, rise: opts.rise ?? 1 });
  }

  updateFace(rig, st, t2, dt);
  return st;
}

// ---- Death ----

export function startDeath(st, dirX = 0, dirZ = -1) {
  if (!st || st.deathT >= 0) return st;
  const len = Math.hypot(dirX, dirZ) || 1;
  st.deathT = 0;
  st.dead = false;
  st.fallDir = { x: dirX / len, z: dirZ / len };
  st.mood = 'dead';
  return st;
}

export function updateDeath(rig, st, dt) {
  if (!st || st.deathT < 0) return true;
  if (!(dt > 0)) dt = 0.016;
  st.deathT += dt;
  const T = st.deathT;
  if (st.baseY === undefined && rig?.root?.position) st.baseY = rig.root.position.y;
  const baseY = st.baseY ?? 0.12;
  updateExprWeights(st, Math.max(dt, 0.001));
  if (rig?.face) {
    try {
      if (rig.face.jaw) softBone(rig.face.jaw, 0.48, 0, 0, Math.min(1, dt * 6));
      if (rig.face.lidL) rig.face.lidL.scaling.y = lerp(rig.face.lidL.scaling.y, 0.06, Math.min(1, dt * 5));
      if (rig.face.lidR) rig.face.lidR.scaling.y = lerp(rig.face.lidR.scaling.y, 0.06, Math.min(1, dt * 5));
    } catch (e) { /* disposed */ }
  }
  // Staged crumple: flinch → buckle knees → torso fold → ground settle.
  const flinch = T < 0.28 ? Math.sin((T / 0.28) * Math.PI) : 0;
  const crumple = smootherstep(0.06, 0.55, T);
  const fall = smootherstep(0.35, 1.05, T);
  const slam = smootherstep(0.95, 1.25, T);
  const limp = smootherstep(0.5, 1.15, T);
  const dir = st.fallDir || { x: 0, z: -1 };
  const k = Math.min(1, dt * 8);
  try {
    if (rig?.root) {
      const yawBias = Math.atan2(dir.x, dir.z);
      const twist = 0.55 * crumple + 0.5 * fall;
      if (Number.isFinite(rig.root.rotation.y)) {
        rig.root.rotation.y += (yawBias - rig.root.rotation.y) * twist * Math.min(1, dt * 4.5);
      }
      const pitchTgt = -0.48 * flinch + lerp(0, Math.PI / 2 + 0.14, fall) + crumple * 0.48 * (1 - fall);
      rig.root.rotation.x = lerp(rig.root.rotation.x, pitchTgt, k);
      const rollTgt = (dir.x >= 0 ? 1 : -1) * (0.32 * crumple + 0.2 * fall) * (1 - slam * 0.55);
      rig.root.rotation.z = lerp(rig.root.rotation.z, rollTgt, k);
      if (rig.root.position) {
        const yTgt = baseY - 0.12 * crumple * (1 - fall) + 0.22 * fall + flinch * 0.14;
        rig.root.position.y = lerp(rig.root.position.y, yTgt, k);
      }
    }
    // Knees buckle first, then legs go limp.
    if (rig?.legL) softBone(rig.legL, -0.5 * crumple - 0.28 * fall, 0.08 * crumple, 0.05, k);
    if (rig?.legR) softBone(rig.legR, -0.38 * crumple - 0.22 * fall, -0.06 * crumple, -0.04, k);
    if (rig?.kneeL) softBone(rig.kneeL, -1.75 * crumple * (1 - fall * 0.3) - 0.35 * fall, 0, 0, k);
    if (rig?.kneeR) softBone(rig.kneeR, -1.4 * crumple * (1 - fall * 0.3) - 0.22 * fall, 0, 0, k);
    // Arms flail then settle outward on ground.
    const flail = (1 - limp) * (1 - fall * 0.5);
    if (rig?.armL) {
      softBone(rig.armL,
        -1.25 * crumple + 0.75 * fall + Math.sin(T * 14) * 0.28 * flail,
        0.1 * crumple,
        -0.85 * crumple - 0.35 * fall,
        k);
    }
    if (rig?.armR) {
      softBone(rig.armR,
        -1.05 * crumple + 0.88 * fall + Math.cos(T * 12.5) * 0.25 * flail,
        -0.1 * crumple,
        0.8 * crumple + 0.3 * fall,
        k);
    }
    if (rig?.elbowL) softBone(rig.elbowL, -0.7 * crumple - 0.2 * limp, 0, 0, k);
    if (rig?.elbowR) softBone(rig.elbowR, -0.65 * crumple - 0.2 * limp, 0, 0, k);
    if (rig?.torso) {
      softBone(rig.torso,
        0.5 * crumple * (1 - fall) - 0.18 * fall,
        Math.sin(T * 6.5) * 0.12 * (1 - fall),
        Math.sin(T * 7.5) * 0.2 * (1 - fall),
        k);
    }
    if (rig?.footL) softBone(rig.footL, 0.15 * fall, 0, 0, k * 0.6);
    if (rig?.footR) softBone(rig.footR, 0.12 * fall, 0, 0, k * 0.6);
  } catch (e) { /* disposed */ }
  if (T >= 1.2) {
    st.dead = true;
    return true;
  }
  return false;
}

// Get-up: brace → kneel → push → stand. Angles: [t, rootX, yOff, leg, knee, armL, armR]
// Timing contract (death-ground.unit): still prone at 0.48s, kneeling at
// 1.03s, exactly standing at 1.50s. Root/knees set directly (exact timeline);
// arms/torso blend for softness.
const GET_UP_POSES = [
  [0.00, -1.52, 0.22, -0.25, -0.30, -0.35, 0.35],
  [0.58, -1.46, 0.20, -0.60, -1.20, -1.05, -0.85],
  [0.85, -0.95, 0.05, -1.00, -1.50, -1.25, -1.05],
  [1.10, -0.30, -0.12, -0.60, -1.00, -0.70, -0.45],
  [1.30, 0.05, -0.04, -0.15, -0.30, -0.20, -0.12],
  [1.50, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00],
];

export function poseGetUp(rig, elapsed, groundY) {
  if (!rig?.root) return elapsed >= GET_UP_POSES[GET_UP_POSES.length - 1][0];
  const vals = sampleKeyRow(GET_UP_POSES, elapsed, smootherstep);
  if (!vals.length) return true;
  const [rootX, yOff, leg, knee, armL, armR] = vals;
  try {
    // Load-bearing shape sets directly (exact, converges in one call);
    // flourish layers blend.
    rig.root.rotation.x = rootX;
    rig.root.rotation.z = lerp(rig.root.rotation.z, 0, 0.45);
    if (rig.root.position) rig.root.position.y = groundY + yOff;
    if (rig.legL) softBone(rig.legL, leg, 0, 0.04, 0.5);
    if (rig.legR) softBone(rig.legR, leg * 0.7, 0, -0.03, 0.5);
    if (rig.kneeL) rig.kneeL.rotation.x = knee;
    if (rig.kneeR) rig.kneeR.rotation.x = knee * 0.85;
    if (rig.armL) softBone(rig.armL, armL, 0, 0.12, 0.5);
    if (rig.armR) softBone(rig.armR, armR, 0, -0.1, 0.5);
    if (rig.elbowL) softBone(rig.elbowL, -0.45 * (1 - smootherstep(1.0, 1.55, elapsed)), 0, 0, 0.4);
    if (rig.elbowR) softBone(rig.elbowR, -0.4 * (1 - smootherstep(1.0, 1.55, elapsed)), 0, 0, 0.4);
    if (rig.torso) softBone(rig.torso, rootX * 0.25, 0, 0, 0.4);
  } catch (e) { /* disposed */ }
  return elapsed >= GET_UP_POSES[GET_UP_POSES.length - 1][0];
}

export function resetAnim(rig, st) {
  st = st || rig?.anim;
  if (!st) return;
  st.deathT = -1;
  st.dead = false;
  st.mood = 'neutral';
  st.aimW = 0;
  st.coverW = 0;
  st.blink = 0;
  st.gaitW = { idle: 1, walk: 0, run: 0 };
  st.baseY = undefined;
  st.fallDir = undefined;
  st._freqSm = 0;
  st._bobSm = 0;
  st._weightSide = 0;
  st._headPitch = 0;
  st._headYaw = 0;
  st._shoulderYaw = 0;
  st._accelSm = 0;
  st._turnSm = 0;
  st._recoilSm = 0;
  st._reactEnv = 0;
  st._mountSettle = 0;
  st._steerSm = 0;
  st._spring = {};
  for (const e of EXPRESSIONS) st.exprW[e] = e === 'neutral' ? 1 : 0;
  try {
    if (rig?.root) {
      rig.root.rotation.x = 0;
      rig.root.rotation.z = 0;
    }
    if (rig?.face?.jaw) softBone(rig.face.jaw, 0, 0, 0, 1);
    if (rig?.face?.layer) softBone(rig.face.layer, 0, 0, 0, 1);
  } catch (e) { /* disposed */ }
}

// ---- Mesh grafting (needs Babylon namespace + live scene) ----

function sharedMats(B, scene, cache) {
  if (cache.mats) return cache.mats;
  const get = (name) => {
    try { return scene.getMaterialByName?.(name) || null; } catch (e) { return null; }
  };
  cache.mats = {
    skin: get('ch-skin'),
    brow: get('ch-pants') || get('ch-cop'),
    jaw: get('ch-skin'),
    pants: get('ch-pants'),
  };
  return cache.mats;
}

/**
 * Adopt Agent-2 clearer graft nodes if they already exist on the rig
 * (or as named children under hip/knee). Does not create meshes.
 * Stamps thighLen/shinLen metadata for solveTwoBone.
 */
export function adoptAgent2IkNodes(rig) {
  if (!rig) return false;
  let adopted = false;
  for (const side of ['L', 'R']) {
    const hip = rig['leg' + side] || rig['thigh' + side];
    if (!hip) continue;
    // Prefer explicit rig fields; else scan children for Agent-2 names.
    if (!rig['knee' + side] && typeof hip.getChildren === 'function') {
      try {
        const kids = hip.getChildren() || [];
        const kn = kids.find((n) => {
          const nm = (n.name || '').toLowerCase();
          return nm.includes('knee') || nm === 'rknee-' + side.toLowerCase()
            || nm === 'knee-' + side.toLowerCase();
        });
        if (kn) { rig['knee' + side] = kn; adopted = true; }
      } catch { /* headless */ }
    }
    const knee = rig['knee' + side];
    if (knee && !rig['foot' + side] && !rig['ankle' + side] && typeof knee.getChildren === 'function') {
      try {
        const kids = knee.getChildren() || [];
        const ft = kids.find((n) => {
          const nm = (n.name || '').toLowerCase();
          return nm.includes('foot') || nm.includes('ankle') || nm.includes('rankle');
        });
        if (ft) {
          rig['foot' + side] = ft;
          rig['ankle' + side] = ft;
          adopted = true;
        }
      } catch { /* headless */ }
    }
    // Stamp lengths from RIG_CONTRACT / measured offsets.
    if (hip) {
      hip.metadata = {
        ...(hip.metadata || {}),
        thighLen: metaLen(hip, 'thighLen', IK_LIMB.THIGH),
      };
    }
    if (knee) {
      const thigh = Math.abs(knee.position?.y) > 0.15 ? Math.abs(knee.position.y) : IK_LIMB.THIGH;
      knee.metadata = {
        ...(knee.metadata || {}),
        thighLen: thigh,
        shinLen: metaLen(knee, 'shinLen', IK_LIMB.SHIN),
        foot: rig['foot' + side] || rig['ankle' + side] || null,
        ankle: rig['ankle' + side] || rig['foot' + side] || null,
      };
      if (hip) hip.metadata.knee = knee;
    }
  }
  rig._ikCache = null; // force re-resolve
  return adopted || !!(rig.kneeL && rig.kneeR);
}

/**
 * Split single-piece legs/arms into thigh+shin / upper+forearm with knee and
 * elbow pivots. Also grafts ankle/foot nodes under knees when missing so
 * heel-toe plant can drive pitch. Idempotent. Returns true when IK joints live.
 *
 * Prefers Agent-2 knee/foot graft nodes when already present (adoptAgent2IkNodes).
 * Lengths follow RIG_CONTRACT.legLen / armLen.
 *
 * Agent-2 rig expectations (optional but used when present):
 *   kneeL/kneeR, elbowL/elbowR, footL/footR (or ankleL/ankleR), head/neck
 */
export function graftFullBodyIK(rig, B, scene, cache = {}) {
  if (!rig || !B || !scene) return !!(rig && (rig.realismGraft === 'full' || rig.kneeL));
  // Always try to adopt clearer Agent-2 nodes first.
  adoptAgent2IkNodes(rig);
  if (rig.realismGraft === 'full' && rig.kneeL && rig.kneeR) {
    graftFeet(rig, B, scene, cache);
    adoptAgent2IkNodes(rig);
    return true;
  }
  try {
    const legLen = RIG_CONTRACT.legLen;
    const armLen = RIG_CONTRACT.armLen;
    const thighLen = IK_LIMB.THIGH;
    const shinLen = IK_LIMB.SHIN;
    const xform = (pivot) => pivot;
    for (const side of ['L', 'R']) {
      const hip = rig['leg' + side];
      if (!hip || rig['knee' + side]) {
        // Agent-2 already provided a knee — just stamp lengths.
        if (hip && rig['knee' + side]) {
          hip.metadata = { ...(hip.metadata || {}), thighLen, knee: rig['knee' + side] };
          rig['knee' + side].metadata = {
            ...(rig['knee' + side].metadata || {}),
            thighLen, shinLen,
          };
        }
        continue;
      }
      const kids = typeof hip.getChildMeshes === 'function' ? hip.getChildMeshes(false) : [];
      const thighMesh = kids[0] || null;
      if (thighMesh) {
        thighMesh.position.y = -thighLen * 0.5;
        if (thighMesh.scaling) thighMesh.scaling.y = thighLen;
      }
      const knee = new B.TransformNode('rknee-' + side, scene);
      knee.parent = xform(hip);
      knee.position.set(0, -thighLen, 0);
      knee.metadata = { thighLen, shinLen };
      const shin = B.MeshBuilder.CreateBox('rshin-' + side, {
        width: 0.21, height: shinLen, depth: 0.24,
      }, scene);
      if (thighMesh?.material) shin.material = thighMesh.material;
      shin.parent = knee;
      shin.position.set(0, -shinLen * 0.5, 0);
      shin.isPickable = false;
      hip.metadata = { ...(hip.metadata || {}), thighLen, knee };
      rig['knee' + side] = knee;
      rig['shin' + side] = shin;
    }
    for (const side of ['L', 'R']) {
      const shoulder = rig['arm' + side];
      if (!shoulder || rig['elbow' + side]) continue;
      const kids = typeof shoulder.getChildMeshes === 'function' ? shoulder.getChildMeshes(false) : [];
      for (const m of kids) {
        const n = (m.name || '').toLowerCase();
        if (n.includes('weapon') || n.includes('muzzle') || n.includes('sign')) continue;
        try {
          m.position.y = -armLen * 0.25;
          if (m.scaling) m.scaling.y = armLen / 2;
        } catch (e) { /* keep original */ }
      }
      const elbow = new B.TransformNode('relbow-' + side, scene);
      elbow.parent = xform(shoulder);
      elbow.position.set(0, -armLen / 2, 0);
      const mats = sharedMats(B, scene, cache);
      const fore = B.MeshBuilder.CreateBox('rfore-' + side, { width: 0.18, height: armLen / 2, depth: 0.20 }, scene);
      if (mats.skin) fore.material = mats.skin;
      fore.parent = elbow;
      fore.position.set(0, -armLen * 0.25, 0);
      fore.isPickable = false;
      rig['elbow' + side] = elbow;
      rig['fore' + side] = fore;
    }
    if (rig.weaponMesh && rig.elbowR) {
      rig.weaponMesh.parent = rig.elbowR;
      rig.weaponMesh.position.set(0, -0.22, 0.22);
    }
    graftFeet(rig, B, scene, cache);
    adoptAgent2IkNodes(rig);
    rig.realismGraft = 'full';
    rig._ikCache = null;
    return true;
  } catch (e) {
    return false;
  }
}

/** Graft ankle/foot pivots under knees for heel-toe pitch. Idempotent.
 *  Skips sides where Agent-2 already attached footL/R or ankleL/R. */
export function graftFeet(rig, B, scene, cache = {}) {
  if (!rig || !B || !scene) return !!(rig?.footL && rig?.footR);
  try {
    const mats = sharedMats(B, scene, cache);
    const footY = -IK_LIMB.FOOT_FROM_KNEE;
    for (const side of ['L', 'R']) {
      if (rig['foot' + side] || rig['ankle' + side]) {
        // Agent-2 foot present — ensure knee metadata points at it.
        const knee = rig['knee' + side];
        const ft = rig['foot' + side] || rig['ankle' + side];
        if (knee) {
          knee.metadata = {
            ...(knee.metadata || {}),
            shinLen: metaLen(knee, 'shinLen', Math.abs(ft.position?.y) || IK_LIMB.SHIN),
            foot: ft,
            ankle: ft,
          };
        }
        continue;
      }
      const knee = rig['knee' + side];
      if (!knee) continue;
      const ankle = new B.TransformNode('rankle-' + side, scene);
      ankle.parent = knee;
      ankle.position.set(0, footY, 0.02);
      ankle.metadata = { shinLen: IK_LIMB.SHIN };
      const boot = B.MeshBuilder.CreateBox('rfoot-' + side, { width: 0.16, height: 0.08, depth: 0.28 }, scene);
      if (mats.pants || mats.skin) boot.material = mats.pants || mats.skin;
      boot.parent = ankle;
      boot.position.set(0, -0.02, 0.08);
      boot.isPickable = false;
      rig['ankle' + side] = ankle;
      rig['foot' + side] = ankle; // poseLocomotion drives foot* pitch
      knee.metadata = {
        ...(knee.metadata || {}),
        shinLen: IK_LIMB.SHIN,
        foot: ankle,
        ankle,
      };
    }
    rig._ikCache = null;
    return !!(rig.footL && rig.footR);
  } catch (e) {
    return false;
  }
}

export function graftFace(rig, B, scene, cache = {}) {
  if (!rig || rig.face || !B || !scene) return !!(rig && rig.face);
  try {
    const mats = sharedMats(B, scene, cache);
    if (!mats.skin) return false;
    const headY = RIG_CONTRACT.headY;
    // Look pivot at neck hinge — drives head stability without fighting Agent-2
    // head/neck mesh shells (which stay as visual geometry under root).
    let look = rig.headLook;
    if (!look) {
      look = new B.TransformNode('rhead-look', scene);
      look.parent = rig.root;
      look.position.set(0, headY - 0.14, 0);
      rig.headLook = look;
    }
    const layer = new B.TransformNode('rface', scene);
    layer.parent = look;
    // Face parts are local to look pivot (was absolute root Y before).
    const ly = (absY) => absY - (headY - 0.14);
    const mk = (name, mat, x, y, z, sx, sy, sz) => {
      const m = B.MeshBuilder.CreateBox(name, { width: 1, height: 1, depth: 1 }, scene);
      m.material = mat;
      m.position.set(x, y, z);
      m.scaling.set(sx, sy, sz);
      m.isPickable = false;
      m.parent = layer;
      m.metadata = { ...(m.metadata || {}), baseY: sy };
      return m;
    };
    const browL = mk('rbrow-L', mats.brow || mats.skin, -0.10, ly(1.86), 0.16, 0.11, 0.035, 0.05);
    const browR = mk('rbrow-R', mats.brow || mats.skin, 0.10, ly(1.86), 0.16, 0.11, 0.035, 0.05);
    browL.metadata.baseY = ly(1.86);
    browR.metadata.baseY = ly(1.86);
    const lidL = mk('rlid-L', mats.skin, -0.09, ly(1.74), 0.205, 0.085, 0.06, 0.03);
    const lidR = mk('rlid-R', mats.skin, 0.09, ly(1.74), 0.205, 0.085, 0.06, 0.03);
    const jaw = mk('rjaw', mats.jaw || mats.skin, 0, ly(1.56), 0.10, 0.20, 0.09, 0.16);
    const neckPivot = new B.TransformNode('rneck-look', scene);
    neckPivot.parent = look;
    neckPivot.position.set(0, ly(1.55), 0);
    rig.face = { layer, browL, browR, lidL, lidR, jaw, neck: neckPivot };
    // Never overwrite Agent-2 head/neck mesh shells — only fill gaps.
    if (!rig.head) rig.head = look;
    if (!rig.neck) rig.neck = neckPivot;
    return true;
  } catch (e) {
    return false;
  }
}

// Micro-rider pose with soft mount settle + steer smoothing.
export function poseMicroRider(rig, specId, s, t, dt = 0.016) {
  if (!rig?.root || !rig?.torso || !rig?.armL || !rig?.armR || !rig?.legL || !rig?.legR) return;
  const style = specId === 'bike' || specId === 'ebike' ? 'cycle'
    : specId === 'escooter' || specId === 'scooter' ? 'scoot'
    : specId === 'esk8' || specId === 'eskate' ? 'board'
    : specId === 'hoverbike' ? 'bike-tuck' : 'surf';
  const lean = s ? Math.min(1, s.spdN || 0) : 0;
  const steerRaw = s?.steer || 0;
  const mount = s?.mountT ?? 1;
  const crouch = 1 - mount;
  const crashT = s?.crashT || 0;
  const airborne = !!(s && s.airborne);
  const airTime = (s && s.airTime) || 0;
  const trick = (s && s.trick) || null;
  const trickT = Math.max(0, Math.min(1, (s && s.trickT) || 0));
  const grinding = !!(s && s.grind);
  const grindSide = (s && s.grindSide) || 1;
  const manual = Math.max(0, Math.min(1, (s && s.manual) || 0));
  const st = ensureAnim(rig);
  const dti = dt > 0 ? dt : 0.016;
  st._steerSm = expApproach(st._steerSm || 0, steerRaw, 7, dti);
  const steer = st._steerSm;
  // Settle into riding posture after mount (0→1).
  const mountTgt = clamp(mount, 0, 1);
  st._mountSettle = expApproach(st._mountSettle ?? 0, mountTgt, 3.2, dti);
  const settle = st._mountSettle;
  smoothAim(st, s?.firing ? 1 : 0, dti);
  const aimBlend = st.aimW;
  const aimYaw = clamp(s?.aimYaw ?? 0, -1.1, 1.1);
  const recoil = clamp(s?.recoil ?? 0, 0, 1);
  const stanceW = (1 - clamp(s?.dismountT ?? 0, 0, 1)) * settle;
  const k = 0.35 + settle * 0.25;
  const breath = Math.sin((t || 0) * 1.7) * 0.012 * (1 - lean * 0.4);
  try {
    rig.root.position.y -= crouch * 0.55 * settle;
    if (crashT > 0) {
      const amp = Math.min(1, crashT * 1.4);
      softBone(rig.root, Math.sin(crashT * 9) * 0.5 * crashT, 0, Math.cos(crashT * 7.3) * 0.55 * crashT, 0.55);
      softBone(rig.torso, Math.sin(crashT * 11) * 0.45 * amp, 0, Math.cos(crashT * 8.2) * 0.35 * amp, 0.55);
      softBone(rig.armL, Math.sin(t * 28) * 1.2 * amp, 0, 1.0 * amp, 0.5);
      softBone(rig.armR, Math.sin(t * 33 + 1.7) * 1.2 * amp, 0, -1.0 * amp, 0.5);
      softBone(rig.legL, Math.sin(t * 36 + 0.6) * 1.0 * amp, 0, 0, 0.5);
      softBone(rig.legR, Math.sin(t * 31 + 2.9) * 1.0 * amp, 0, 0, 0.5);
      return;
    }
    softBone(rig.root, rig.root.rotation.x * 0.75, 0, -steer * 0.16 * stanceW, 0.4);

    if (style === 'cycle') {
      const stand = (s && s.sprint) ? 1 : 0;
      rig.root.position.y += stand * 0.08 * settle;
      softBone(rig.torso, ((s && s.sprint ? 0.52 : 0.16 + lean * 0.22) + crouch * 0.45 + breath) * stanceW, 0, -steer * 0.06, k);
      softBone(rig.armL, (-0.88 - lean * 0.25 - steer * 0.08) * stanceW, 0, 0.07 * stanceW, k);
      softBone(rig.armR, (-0.88 - lean * 0.25 + steer * 0.08) * stanceW, 0, -0.07 * stanceW, k);
      const ped = t * (3.6 + lean * 9.5);
      softBone(rig.legL, (Math.sin(ped) * 0.82 - crouch * 0.85) * stanceW, 0, 0, k);
      softBone(rig.legR, (-Math.sin(ped) * 0.82 - crouch * 0.85) * stanceW, 0, 0, k);
      if (rig.kneeL) softBone(rig.kneeL, -0.55 - Math.max(0, Math.sin(ped)) * 0.55, 0, 0, k * 0.8);
      if (rig.kneeR) softBone(rig.kneeR, -0.55 - Math.max(0, -Math.sin(ped)) * 0.55, 0, 0, k * 0.8);
    } else if (style === 'scoot') {
      softBone(rig.torso, (0.1 + lean * 0.16 + crouch * 0.5 + breath) * stanceW, 0, -steer * 0.08, k);
      softBone(rig.armL, -0.82 * stanceW, 0, 0.05 * stanceW, k);
      softBone(rig.armR, (-0.82 - steer * 0.22) * stanceW, 0, -0.05 * stanceW, k);
      const kickPhase = Math.sin(t * 6.2);
      const kick = kickPhase > 0.55 ? 0.5 * raisedCosine((kickPhase - 0.55) / 0.45) : 0.1;
      softBone(rig.legL, -0.06 * stanceW, 0, 0, k);
      softBone(rig.legR, (kick - crouch * 0.65) * stanceW, 0, 0, k);
    } else if (style === 'board') {
      const push = (s && s.pushing) || (specId === 'eskate' && Math.sin(t * 6.5) > 0.55) ? 0.85 : -0.32;
      softBone(rig.torso, (0.28 + lean * 0.22 - (s && s.braking ? 0.2 : 0) + crouch * 0.35 + breath) * stanceW, 0.5 * stanceW, -steer * 0.22 * stanceW, k);
      softBone(rig.armL, (-0.28 - steer * 0.45) * stanceW, 0, 0.65 * stanceW, k);
      softBone(rig.armR, (-0.28 + steer * 0.45) * stanceW, 0, -0.65 * stanceW, k);
      softBone(rig.legL, -0.48 * stanceW, 0, 0.05, k);
      softBone(rig.legR, push * stanceW, 0, -0.04, k);
    } else if (style === 'bike-tuck') {
      softBone(rig.torso, (0.58 + crouch * 0.28 - (s && s.boosting ? 0.1 : 0) + breath) * stanceW, 0, -steer * 0.05, k);
      softBone(rig.armL, -1.05 * stanceW, 0, 0.04 * stanceW, k);
      softBone(rig.armR, -1.05 * stanceW, 0, -0.04 * stanceW, k);
      const tb = (-0.88 - lean * 0.22 - crouch * 0.35) * stanceW;
      softBone(rig.legL, tb, 0, 0, k);
      softBone(rig.legR, tb, 0, 0, k);
    } else {
      softBone(rig.torso, (0.32 + lean * 0.18 + crouch * 0.4 + breath) * stanceW, 0.55 * stanceW, -steer * 0.26 * stanceW, k);
      softBone(rig.armL, -0.22 * stanceW, 0, 0.8 * stanceW, k);
      softBone(rig.armR, -0.22 * stanceW, 0, -0.8 * stanceW, k);
      softBone(rig.legL, (-0.52 - lean * 0.18 - crouch * 0.45) * stanceW, 0, 0, k);
      softBone(rig.legR, (-0.42 - lean * 0.18 - crouch * 0.45) * stanceW, 0, 0, k);
      rig.root.position.y += Math.sin(t * 3.2) * 0.025 * settle;
    }

    if (grinding) {
      softBone(rig.torso, (0.68 + lean * 0.08) * stanceW, 0, 0.1 * grindSide * stanceW, k);
      softBone(rig.armL, -0.18, 0, 1.15 * stanceW, k);
      softBone(rig.armR, -0.18, 0, -1.15 * stanceW, k);
      softBone(rig.legL, -0.9 * stanceW, 0, 0, k);
      softBone(rig.legR, 0.4 * stanceW, 0, 0, k);
      rig.root.position.y -= 0.1;
    } else if (airborne) {
      const pop = (trick === 'ollie' || trick === 'kickflip') ? Math.sin(trickT * Math.PI) : 0;
      const bal = Math.max(pop, Math.min(0.55, airTime * 1.1));
      rig.torso.rotation.x += 0.12 * bal;
      softBone(rig.legL, lerp(rig.legL.rotation.x, -1.0, bal), 0, 0, 0.45);
      softBone(rig.legR, lerp(rig.legR.rotation.x, -1.0, bal), 0, 0, 0.45);
      softBone(rig.armL, lerp(rig.armL.rotation.x, -0.35, bal), 0, lerp(rig.armL.rotation.z, 1.1, bal), 0.45);
      softBone(rig.armR, lerp(rig.armR.rotation.x, -0.35, bal), 0, lerp(rig.armR.rotation.z, -1.1, bal), 0.45);
      if (trick === 'kickflip') {
        const fl = Math.sin(trickT * Math.PI * 2);
        softBone(rig.legL, rig.legL.rotation.x + fl * 0.45, 0, 0, 0.5);
        softBone(rig.legR, rig.legR.rotation.x - fl * 0.45, 0, 0, 0.5);
      }
      if (pop > 0) rig.root.position.y += pop * 0.32;
    }
    if (manual > 0.01 && !grinding) {
      softBone(rig.torso, rig.torso.rotation.x - 0.38 * manual * stanceW, rig.torso.rotation.y, rig.torso.rotation.z, 0.4);
      softBone(rig.armL, rig.armL.rotation.x - 0.3 * manual, 0, rig.armL.rotation.z, 0.4);
      softBone(rig.armR, rig.armR.rotation.x - 0.3 * manual, 0, rig.armR.rotation.z, 0.4);
      softBone(rig.legL, lerp(rig.legL.rotation.x, 0.22, manual * 0.65), 0, 0, 0.4);
      rig.root.position.y -= 0.05 * manual;
    }
    if (s && s.braking) softBone(rig.torso, rig.torso.rotation.x - 0.15 * stanceW, rig.torso.rotation.y, rig.torso.rotation.z, 0.35);
    if (aimBlend > 0.01) poseAim(rig, aimBlend, { aimYaw, recoil, twoHanded: false, settle: 0.85 });
  } catch (e) { /* disposed */ }
}

/**
 * Apply freestyle / breaststroke / float / dive limb pose.
 * Soft-blends; knees + elbows follow stroke style for more natural water motion.
 */
export function poseSwim(rig, speed, t, dt = 0.016, opts = {}) {
  if (!rig?.torso || !rig?.armL || !rig?.armR || !rig?.legL || !rig?.legR) return 'none';
  const sample = sampleSwimStroke(t, speed, opts);
  const w = clamp(opts.weight == null ? 1 : opts.weight, 0, 1);
  // Softer enter into stroke so bank→water doesn't snap limbs.
  const k = Math.min(1, (dt > 0 ? dt : 0.016) * 7.5) * w;
  try {
    softBone(rig.torso, sample.torso.x, sample.torso.y, sample.torso.z, k);
    softBone(rig.armL, sample.armL.x, sample.armL.y, sample.armL.z, k);
    softBone(rig.armR, sample.armR.x, sample.armR.y, sample.armR.z, k);
    softBone(rig.legL, sample.legL.x, sample.legL.y, sample.legL.z, k);
    softBone(rig.legR, sample.legR.x, sample.legR.y, sample.legR.z, k);

    const style = sample.style;
    if (rig.elbowL?.rotation) {
      const el = style === 'freestyle' ? -0.55 - Math.max(0, Math.sin((t || 0) * SWIM_TUNING.FREE_FREQ)) * 0.45
        : style === 'breaststroke' ? -0.75 - Math.max(0, Math.sin((t || 0) * SWIM_TUNING.BREAST_FREQ + 0.4)) * 0.35
          : style === 'dive' ? -0.15 : -0.35;
      softBone(rig.elbowL, el, 0, 0, k);
    }
    if (rig.elbowR?.rotation) {
      const er = style === 'freestyle' ? -0.55 - Math.max(0, Math.sin((t || 0) * SWIM_TUNING.FREE_FREQ + Math.PI)) * 0.45
        : style === 'breaststroke' ? -0.75 - Math.max(0, Math.sin((t || 0) * SWIM_TUNING.BREAST_FREQ + 0.4)) * 0.35
          : style === 'dive' ? -0.15 : -0.35;
      softBone(rig.elbowR, er, 0, 0, k);
    }
    // Knees: flutter slight bend; breast frog kick folds then snaps.
    if (rig.kneeL?.rotation) {
      let kn = -0.2;
      if (style === 'breaststroke') {
        const kick = 0.5 + 0.5 * Math.sin((t || 0) * SWIM_TUNING.BREAST_FREQ);
        kn = lerp(-0.25, -1.15, kick);
      } else if (style === 'freestyle') {
        kn = -0.22 - Math.max(0, Math.sin((t || 0) * SWIM_TUNING.FREE_FREQ * 1.15)) * 0.28;
      } else if (style === 'float') {
        kn = -0.35 + Math.sin((t || 0) * SWIM_TUNING.FLOAT_FREQ * 1.3) * 0.12;
      }
      softBone(rig.kneeL, kn, 0, 0, k);
    }
    if (rig.kneeR?.rotation) {
      let kn = -0.2;
      if (style === 'breaststroke') {
        const kick = 0.5 + 0.5 * Math.sin((t || 0) * SWIM_TUNING.BREAST_FREQ);
        kn = lerp(-0.25, -1.15, kick);
      } else if (style === 'freestyle') {
        kn = -0.22 - Math.max(0, -Math.sin((t || 0) * SWIM_TUNING.FREE_FREQ * 1.15)) * 0.28;
      } else if (style === 'float') {
        kn = -0.35 - Math.sin((t || 0) * SWIM_TUNING.FLOAT_FREQ * 1.3) * 0.12;
      }
      softBone(rig.kneeR, kn, 0, 0, k);
    }
    if (rig.footL?.rotation && style === 'freestyle') {
      softBone(rig.footL, Math.sin((t || 0) * SWIM_TUNING.FREE_FREQ * 1.15) * 0.35, 0, 0, k * 0.7);
    }
    if (rig.footR?.rotation && style === 'freestyle') {
      softBone(rig.footR, -Math.sin((t || 0) * SWIM_TUNING.FREE_FREQ * 1.15) * 0.35, 0, 0, k * 0.7);
    }
    if (rig.root?.position && sample.bob) {
      rig.root.position.y += sample.bob * w;
    }
  } catch (e) { /* disposed */ }
  return sample.style;
}

export { sampleSwimStroke, swimStyleForSpeed, SWIM_TUNING };
