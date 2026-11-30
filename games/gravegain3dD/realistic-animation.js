// GraveGain3dD: Realistic humanoid animation system (BUILD-16).
//
// Upgrades the box-built humanoid rigs from characters.js with:
//  - Locomotion state machine: idle / walk / run with smooth weight blending,
//    second-harmonic swing, torso counter-rotation/lean, vertical bob, blink.
//  - Two-bone IK legs (hip + grafted knee) with procedural foot trajectories
//    (stance + swing-lift) so feet plant instead of skating; analytic solver
//    exported as solveTwoBone for reuse (aim arms use FK + elbow graft).
//  - Aim / combat / cower / cover / vehicle-driver / micro-rider pose layers
//    (poseAim, poseCombatAim, poseCower, poseCover, poseVehicleDriver,
//    poseMicroRider) for consistent blends across on-foot and ride states.
//  - Bone-based facial expression: grafted brow / eyelid / jaw nodes driven by
//    mood weights (neutral, alert, angry, fear, pain, dead) plus auto-blink.
//  - Staged death: flinch -> crumple -> ground fall timeline (replaces the
//    instant rotation.x snap), with knockback direction and respawn reset.
//
// The module is dependency-free at import time (no BABYLON import) so the pure
// math (gait blending, IK solver, death curves) is unit-testable in node. Mesh
// grafting takes the Babylon namespace + scene as arguments from characters.js.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

// Locomotion speed bands (units/sec, matches civ/cop speed ranges in use).
export const GAIT = {
  WALK_BLEND_END: 1.6,
  RUN_BLEND_START: 5.0,
  RUN_BLEND_END: 6.6,
  WALK_FREQ: 7.2,
  RUN_FREQ: 11.0,
  WALK_SWING: 0.55,
  RUN_SWING: 0.95,
};

export const EXPRESSIONS = ['neutral', 'alert', 'angry', 'fear', 'pain', 'dead'];

export function createAnimState() {
  return {
    phase: 0,
    lastT: -1,
    baseY: undefined,
    gaitW: { idle: 1, walk: 0, run: 0 },
    aimW: 0,
    coverW: 0,
    blinkT: 2.2,
    blink: 0,
    mood: 'neutral',
    exprW: { neutral: 1, alert: 0, angry: 0, fear: 0, pain: 0, dead: 0 },
    deathT: -1,
    dead: false,
    fallDir: { x: 0, z: -1 },
  };
}

export function ensureAnim(rig) {
  if (!rig) return null;
  if (!rig.anim) rig.anim = createAnimState();
  return rig.anim;
}

// Blended gait weights for a ground speed. Always sums to 1.
export function gaitTargets(speed) {
  const run = smoothstep(GAIT.RUN_BLEND_START, GAIT.RUN_BLEND_END, speed);
  const walk = smoothstep(0.4, GAIT.WALK_BLEND_END, speed) * (1 - run);
  const idle = Math.max(0, 1 - walk - run);
  return { idle, walk, run };
}

export function advanceGait(st, speed, dt) {
  const tgt = gaitTargets(speed);
  const k = Math.min(1, dt * 6);
  st.gaitW.idle = lerp(st.gaitW.idle, tgt.idle, k);
  st.gaitW.walk = lerp(st.gaitW.walk, tgt.walk, k);
  st.gaitW.run = lerp(st.gaitW.run, tgt.run, k);
  const freq = st.gaitW.walk * GAIT.WALK_FREQ + st.gaitW.run * GAIT.RUN_FREQ;
  st.phase += dt * freq;
  return st.gaitW;
}

// Analytic two-bone IK in the sagittal (z forward / y up) plane.
// Hip at origin, thigh length L1, shin length L2, foot target (tz, ty)
// with ty negative (below hip). Returns { hip, knee }: hip = thigh pitch from
// vertical (positive = forward swing), knee = shin flexion relative to thigh
// (negative = anatomical backward bend). Foot error is ~0 for reachable targets.
export function solveTwoBone(L1, L2, tz, ty) {
  const eps = 1e-6;
  let d = Math.hypot(tz, ty);
  d = clamp(d, Math.abs(L1 - L2) + eps, L1 + L2 - eps);
  const aim = Math.atan2(tz, -ty); // 0 = straight down, + = forward
  const cosKnee = clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1);
  const kneeInterior = Math.acos(cosKnee); // PI = straight leg
  const knee = -(Math.PI - kneeInterior); // flexion, <= 0 (heel kicks back)
  const cosHip = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  const off = Math.acos(cosHip);
  // Two assemblies share this knee flexion; keep the one that reaches the
  // target (thigh leads toward it, heel kicks back).
  const h1 = aim + off;
  const h2 = aim - off;
  const e1 = (L1 * Math.sin(h1) + L2 * Math.sin(h1 + knee) - tz) ** 2
    + (-L1 * Math.cos(h1) - L2 * Math.cos(h1 + knee) - ty) ** 2;
  const e2 = (L1 * Math.sin(h2) + L2 * Math.sin(h2 + knee) - tz) ** 2
    + (-L1 * Math.cos(h2) - L2 * Math.cos(h2 + knee) - ty) ** 2;
  return { hip: e1 <= e2 ? h1 : h2, knee };
}

// Forward kinematics matching solveTwoBone's convention (for tests/tools).
export function fkTwoBone(L1, L2, hip, knee) {
  return {
    z: L1 * Math.sin(hip) + L2 * Math.sin(hip + knee),
    y: -L1 * Math.cos(hip) - L2 * Math.cos(hip + knee),
  };
}

// Procedural foot target for a gait cycle: u in [0,1), stride S, lift H.
// Stance 60%: foot slides back on the ground; swing 40%: ellipse forward+up.
export function footTarget(u, stride, lift) {
  const uu = ((u % 1) + 1) % 1;
  if (uu < 0.6) {
    const k = uu / 0.6;
    return { z: lerp(stride / 2, -stride / 2, k), y: 0 };
  }
  const k = (uu - 0.6) / 0.4;
  return { z: lerp(-stride / 2, stride / 2, k), y: lift * Math.sin(Math.PI * k) };
}

export function setMood(st, name) {
  if (!st || !EXPRESSIONS.includes(name)) return;
  st.mood = name;
}

export function smoothAim(st, target, dt) {
  if (!st) return 0;
  st.aimW = lerp(st.aimW, clamp(target, 0, 1), Math.min(1, (dt > 0 ? dt : 0.016) * 8));
  return st.aimW;
}

export function smoothCover(st, target, dt) {
  if (!st) return 0;
  st.coverW = lerp(st.coverW ?? 0, clamp(target, 0, 1), Math.min(1, (dt > 0 ? dt : 0.016) * 7));
  return st.coverW;
}

// FK aim layer: blends raised weapon arm + optional support hand over locomotion.
// opts: aimYaw, aimPitch, recoil (0..1), twoHanded (default true), additiveTorso (default true)
export function poseAim(rig, w, opts = {}) {
  if (!rig || w < 0.001) return;
  const blend = clamp(w, 0, 1);
  const aimYaw = clamp(opts.aimYaw ?? 0, -1.15, 1.15);
  const aimPitch = clamp(opts.aimPitch ?? 0, -0.7, 0.7);
  const recoil = clamp(opts.recoil ?? 0, 0, 1);
  const twoHand = opts.twoHanded !== false;
  const armRaise = -1.32 - recoil * 0.3 + aimPitch * 0.22;
  try {
    if (rig.armR) {
      rig.armR.rotation.x = lerp(rig.armR.rotation.x, armRaise, blend);
      rig.armR.rotation.y = lerp(rig.armR.rotation.y, aimYaw, blend);
      rig.armR.rotation.z = lerp(rig.armR.rotation.z, 0.05 * (1 - blend * 0.5), blend);
    }
    if (rig.armL) {
      if (twoHand) {
        rig.armL.rotation.x = lerp(rig.armL.rotation.x, -0.92 - recoil * 0.12, blend * 0.88);
        rig.armL.rotation.y = lerp(rig.armL.rotation.y, aimYaw * 0.55, blend * 0.75);
        rig.armL.rotation.z = lerp(rig.armL.rotation.z, 0.14, blend * 0.8);
      } else {
        rig.armL.rotation.x = lerp(rig.armL.rotation.x, -0.28, blend * 0.45);
      }
    }
    if (rig.elbowR) {
      rig.elbowR.rotation.x = lerp(rig.elbowR.rotation.x, -(0.62 + recoil * 0.38), blend);
    }
    if (rig.elbowL && twoHand) {
      rig.elbowL.rotation.x = lerp(rig.elbowL.rotation.x, -0.42, blend * 0.85);
    }
    if (rig.torso && opts.additiveTorso !== false) {
      rig.torso.rotation.y += aimYaw * 0.32 * blend;
      rig.torso.rotation.x += aimPitch * 0.14 * blend - recoil * 0.06 * blend;
    }
    if (rig.weaponMesh && typeof opts.recoil === 'number') {
      const bz = rig.weaponMesh.metadata?.baseZ ?? 0.22;
      rig.weaponMesh.position.z = bz - recoil * 0.32;
    }
  } catch (e) { /* disposed */ }
}

// One-handed combat ready (cops / pistols) — less left-arm override than full ADS.
export function poseCombatAim(rig, w, opts = {}) {
  poseAim(rig, w, { twoHanded: false, ...opts });
  if (!rig?.armR || w < 0.01) return;
  const blend = clamp(w, 0, 1);
  const pitch = clamp(opts.aimPitch ?? -0.08, -0.5, 0.35);
  try {
    rig.armR.rotation.x = lerp(rig.armR.rotation.x, -1.22 + pitch * 0.2, blend);
    if (rig.elbowR) rig.elbowR.rotation.x = lerp(rig.elbowR.rotation.x, -0.55, blend);
  } catch (e) { /* disposed */ }
}

export function poseCower(rig, w = 1, t = 0) {
  if (!rig || w < 0.01) return;
  const shake = Math.sin((t || 0) * 11.5) * 0.05 * w;
  try {
    if (rig.armL) {
      rig.armL.rotation.x = lerp(rig.armL.rotation.x, -0.95 + shake, w);
      rig.armL.rotation.z = lerp(rig.armL.rotation.z, 0.18, w);
    }
    if (rig.armR) {
      rig.armR.rotation.x = lerp(rig.armR.rotation.x, -0.95 - shake, w);
      rig.armR.rotation.z = lerp(rig.armR.rotation.z, -0.18, w);
    }
    if (rig.torso) rig.torso.rotation.x = lerp(rig.torso.rotation.x, -0.1, w * 0.45);
    if (rig.root) rig.root.rotation.x = lerp(rig.root.rotation.x, -0.14, w * 0.35);
    if (rig.elbowL) rig.elbowL.rotation.x = lerp(rig.elbowL.rotation.x, -0.35, w);
    if (rig.elbowR) rig.elbowR.rotation.x = lerp(rig.elbowR.rotation.x, -0.35, w);
  } catch (e) { /* disposed */ }
}

export function poseCover(rig, w = 1) {
  if (!rig || w < 0.01) return;
  try {
    if (rig.root) rig.root.rotation.x = lerp(rig.root.rotation.x, 0.38, w);
    if (rig.torso) {
      rig.torso.rotation.x = lerp(rig.torso.rotation.x, 0.24, w);
      rig.torso.rotation.z = lerp(rig.torso.rotation.z, 0.06, w);
    }
    if (rig.armL) rig.armL.rotation.x = lerp(rig.armL.rotation.x, -0.58, w);
    if (rig.armR) rig.armR.rotation.x = lerp(rig.armR.rotation.x, -0.48, w);
    if (rig.kneeL) rig.kneeL.rotation.x = lerp(rig.kneeL.rotation.x, -0.88, w);
    if (rig.kneeR) rig.kneeR.rotation.x = lerp(rig.kneeR.rotation.x, -0.78, w);
    if (rig.legL) rig.legL.rotation.x = lerp(rig.legL.rotation.x, 0.15, w * 0.6);
    if (rig.legR) rig.legR.rotation.x = lerp(rig.legR.rotation.x, 0.12, w * 0.6);
  } catch (e) { /* disposed */ }
}

// Seated / wheel pose for hover-cruiser drive-by (avatar still visible on some rides).
export function poseVehicleDriver(rig, st, s, t, dt) {
  if (!rig) return;
  st = st || ensureAnim(rig);
  const steer = clamp(s?.steer ?? 0, -1, 1);
  const spdN = clamp(s?.spdN ?? 0, 0, 1);
  const brake = s?.braking ? 1 : 0;
  const aimOn = !!(s?.firing || s?.aiming);
  smoothAim(st, aimOn ? 1 : 0, dt > 0 ? dt : 0.016);
  try {
    if (rig.torso) {
      rig.torso.rotation.x = 0.1 + spdN * 0.06 - brake * 0.12
        + Math.sin((t || 0) * 2.4) * 0.008 * (1 - spdN);
      rig.torso.rotation.z = lerp(rig.torso.rotation.z, -steer * 0.1, 0.35);
      rig.torso.rotation.y = lerp(rig.torso.rotation.y, steer * 0.14, 0.35);
    }
    if (rig.armL) {
      rig.armL.rotation.x = lerp(rig.armL.rotation.x, -0.58 - steer * 0.18, 0.4);
      rig.armL.rotation.z = lerp(rig.armL.rotation.z, 0.22, 0.4);
    }
    if (rig.armR) {
      rig.armR.rotation.x = lerp(rig.armR.rotation.x, -0.52 + steer * 0.12, 0.4);
      rig.armR.rotation.z = lerp(rig.armR.rotation.z, -0.12, 0.4);
    }
    if (rig.legL) rig.legL.rotation.x = lerp(rig.legL.rotation.x, -0.28, 0.25);
    if (rig.legR) rig.legR.rotation.x = lerp(rig.legR.rotation.x, -0.32, 0.25);
    if (rig.elbowL) rig.elbowL.rotation.x = lerp(rig.elbowL.rotation.x, -0.3, 0.3);
    if (rig.elbowR) rig.elbowR.rotation.x = lerp(rig.elbowR.rotation.x, -0.28, 0.3);
  } catch (e) { /* disposed */ }
  if (st.aimW > 0.01) {
    poseAim(rig, st.aimW, {
      aimYaw: s?.aimYaw ?? 0,
      aimPitch: s?.aimPitch ?? 0,
      recoil: s?.recoil ?? 0,
      twoHanded: false,
    });
  }
}

function updateExprWeights(st, dt) {
  const k = Math.min(1, dt * 5);
  for (const e of EXPRESSIONS) {
    st.exprW[e] = lerp(st.exprW[e], st.mood === e ? 1 : 0, k);
  }
}

// Drives grafted face nodes (rig.face = { browL, browR, lidL, lidR, jaw }).
// No-ops on rigs without a face graft (lite civilian rigs).
export function updateFace(rig, st, t, dt) {
  if (!rig || !rig.face || !st) return;
  updateExprWeights(st, dt);
  const w = st.exprW;
  // Auto-blink.
  st.blinkT -= dt;
  if (st.blinkT <= 0) {
    st.blink = 0.13;
    st.blinkT = 1.8 + Math.random() * 3.4;
  }
  if (st.blink > 0) st.blink -= dt;
  const lidShut = clamp((st.blink > 0 ? 1 : 0) + w.angry * 0.35 + w.dead * 0.85 + w.pain * 0.4, 0, 1);
  const f = rig.face;
  const t2 = t || 0;
  try {
    if (f.lidL) f.lidL.scaling.y = Math.max(0.06, (f.lidL.metadata?.baseY ?? 1) * (1 - 0.94 * lidShut));
    if (f.lidR) f.lidR.scaling.y = Math.max(0.06, (f.lidR.metadata?.baseY ?? 1) * (1 - 0.94 * lidShut));
    // Angry brows angle down toward the nose; fear raises them.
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
    // Jaw: pain/fear/death open it; alert keeps a firm line; talking wobble via pain tremble.
    const jawOpen = w.dead * 0.5 + w.pain * 0.34 + w.fear * 0.18 + w.angry * 0.06
      + (w.pain > 0.3 ? Math.abs(Math.sin(t2 * 31)) * 0.1 * w.pain : 0);
    if (f.jaw) f.jaw.rotation.x = clamp(jawOpen, 0, 0.65);
  } catch (e) { /* headless / disposed scene: face stays frozen */ }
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
      st.baseY = rig.root.position.y; // re-anchor after teleports (vehicle enter/exit, respawn)
    }
  }
  advanceGait(st, Math.abs(speed), dt);
  const { idle, walk, run } = st.gaitW;
  const p = st.phase + (opts.phase || 0);
  const t2 = t || 0;

  // Vertical bob (twice per stride) + idle breathing. Computed before the
  // legs so IK feet can compensate and stay planted while the body bobs.
  const bobAmp = walk * 0.030 + run * 0.058;
  const bob = -bobAmp * (0.5 - 0.5 * Math.cos(2 * p)) + idle * 0.008 * Math.sin(t2 * 1.7);
  if (rig.root?.position && st.baseY !== undefined) {
    rig.root.position.y = st.baseY + bob;
  }

  const hasIK = !!(rig.kneeL && rig.kneeR);
  if (hasIK) {
    // IK legs: procedural foot trajectories per gait, solved analytically.
    // Targets are root-local; subtracting the bob keeps feet planted in world
    // space while the hips ride the bob (soft-knee reach of 0.80 < 0.84 max).
    const stride = walk * 0.85 + run * 1.5;
    const lift = (0.05 + walk * 0.08 + run * 0.15) * (walk + run);
    const reach = 0.80;
    const legs = [
      { hip: rig.legL, knee: rig.kneeL, u: p / (Math.PI * 2), side: -1 },
      { hip: rig.legR, knee: rig.kneeR, u: p / (Math.PI * 2) + 0.5, side: 1 },
    ];
    for (const leg of legs) {
      const ft = footTarget(leg.u, Math.max(stride, 0.02), lift);
      // Idle: feet planted; tiny weight-shift sway.
      const sway = idle * 0.03 * Math.sin(t2 * 0.9 + (leg.side > 0 ? Math.PI : 0));
      const sol = solveTwoBone(0.42, 0.42, ft.z + sway * 0.2, -reach + ft.y - bob);
      leg.hip.rotation.x = clamp(sol.hip, -1.2, 1.2);
      leg.knee.rotation.x = clamp(sol.knee, -2.2, 0);
    }
  } else {
    // FK fallback (lite rigs): two-harmonic swing reads as knee-less but alive.
    const sL = Math.sin(p);
    const sR = Math.sin(p + Math.PI);
    const sw = walk * GAIT.WALK_SWING + run * GAIT.RUN_SWING;
    rig.legL.rotation.x = sw * sL + walk * 0.10 * Math.sin(2 * p + 1.3) + run * 0.08 * Math.sin(2 * p + 0.9);
    rig.legR.rotation.x = sw * sR + walk * 0.10 * Math.sin(2 * (p + Math.PI) + 1.3) + run * 0.08 * Math.sin(2 * (p + Math.PI) + 0.9);
  }

  const aimFade = 1 - (st.aimW || 0) * 0.92;
  const coverFade = 1 - (st.coverW || 0) * 0.88;
  const upperMul = aimFade * coverFade;
  const accelLean = clamp(opts.accel ?? 0, -1, 1) * 0.06;

  // Torso: run lean, stride counter-rotation, strafe/turn lean, breath.
  if (rig.torso) {
    rig.torso.rotation.x = run * 0.22 + walk * 0.05 * Math.sin(2 * p + 0.5) + idle * 0.018 * Math.sin(t2 * 1.7)
      + accelLean + (opts.cover ?? st.coverW ?? 0) * 0.18;
    rig.torso.rotation.y = ((walk * 0.07 + run * 0.10) * Math.sin(p) + (opts.turn || 0) * 0.2) * upperMul;
    rig.torso.rotation.z = (idle * 0.030 * Math.sin(t2 * 0.9) + (opts.strafe || 0) * 0.12) * upperMul;
  }

  // Arms: counter-swing with elbow bend; run pumps; idle micro-sway.
  const armSwing = (walk * 0.48 + run * 0.85) * upperMul;
  const elbows = rig.elbowL && rig.elbowR;
  if (rig.armL && rig.armR) {
    const sL = Math.sin(p);
    const sR = Math.sin(p + Math.PI);
    rig.armL.rotation.x = -(armSwing * sL) + idle * 0.05 * Math.sin(t2 * 1.7 + 0.6);
    rig.armR.rotation.x = -(armSwing * sR) + idle * 0.05 * Math.sin(t2 * 1.7 + 1.1);
    rig.armL.rotation.z = 0.08 + idle * 0.03 * Math.sin(t2 * 0.9);
    rig.armR.rotation.z = -0.08 - idle * 0.03 * Math.sin(t2 * 0.9);
    if (elbows) {
      const bend = (0.25 + walk * 0.25 + run * 0.75) * upperMul;
      rig.elbowL.rotation.x = -(bend + walk * 0.2 * Math.max(0, sL) + run * 0.25 * Math.max(0, sL));
      rig.elbowR.rotation.x = -(bend + walk * 0.2 * Math.max(0, sR) + run * 0.25 * Math.max(0, sR));
    }
  }

  const coverW = opts.cover ?? st.coverW ?? 0;
  if (coverW > 0.01) poseCover(rig, coverW);
  const cowerW = opts.cower ?? 0;
  if (cowerW > 0.01) poseCower(rig, cowerW, t2);
  if (opts.combatAim > 0.01) poseCombatAim(rig, opts.combatAim, { aimYaw: opts.aimYaw, aimPitch: opts.aimPitch });
  else if ((st.aimW > 0.05 || opts.applyAim) && !opts.skipAim) {
    poseAim(rig, st.aimW, {
      aimYaw: opts.aimYaw ?? 0,
      aimPitch: opts.aimPitch ?? 0,
      recoil: opts.recoil ?? 0,
      twoHanded: opts.twoHanded !== false,
    });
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

// Staged fall driven per-frame by the owner update loop. Returns true settled.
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
      if (rig.face.jaw) rig.face.jaw.rotation.x = 0.5;
      if (rig.face.lidL) rig.face.lidL.scaling.y = 0.06;
      if (rig.face.lidR) rig.face.lidR.scaling.y = 0.06;
    } catch (e) { /* disposed scene */ }
  }
  // Phase curves — violent tumble: hard flinch, yaw twist, limb flail, slam.
  // Horizontal slide is owned by knockback on the entity; this only poses the body.
  const flinch = T < 0.22 ? Math.sin((T / 0.22) * Math.PI) : 0;
  const crumple = smoothstep(0.08, 0.48, T);
  const fall = smoothstep(0.38, 0.92, T);
  const slam = smoothstep(0.88, 1.05, T);
  const dir = st.fallDir || { x: 0, z: -1 };
  try {
    if (rig?.root) {
      const yawBias = Math.atan2(dir.x, dir.z);
      // Twist into the impact direction rather than overwriting locomotion yaw entirely.
      const twist = 0.65 * crumple + 0.45 * fall;
      if (Number.isFinite(rig.root.rotation.y)) {
        rig.root.rotation.y += (yawBias - rig.root.rotation.y) * twist * Math.min(1, dt * 6);
      }
      rig.root.rotation.x = -0.55 * flinch + lerp(0, Math.PI / 2 + 0.18, fall) + crumple * 0.55 * (1 - fall);
      rig.root.rotation.z = (dir.x >= 0 ? 1 : -1) * (0.35 * crumple + 0.22 * fall) * (1 - slam * 0.6);
      if (rig.root.position) {
        // Rest the prone body ON the ground: root ends at ~0.35 so the
        // ~0.3-thick torso clears the dirt instead of sinking through it.
        rig.root.position.y = baseY - 0.10 * crumple * (1 - fall) + 0.23 * fall + flinch * 0.18;
      }
    }
    if (rig?.legL) rig.legL.rotation.x = -0.55 * crumple - 0.25 * fall;
    if (rig?.legR) rig.legR.rotation.x = -0.42 * crumple - 0.18 * fall;
    if (rig?.kneeL) rig.kneeL.rotation.x = -1.7 * crumple * (1 - fall * 0.35) - 0.4 * fall;
    if (rig?.kneeR) rig.kneeR.rotation.x = -1.35 * crumple * (1 - fall * 0.35) - 0.25 * fall;
    if (rig?.armL) {
      rig.armL.rotation.x = -1.35 * crumple + 0.85 * fall + Math.sin(T * 18) * 0.35 * (1 - fall);
      rig.armL.rotation.z = -0.9 * crumple - 0.4 * fall;
    }
    if (rig?.armR) {
      rig.armR.rotation.x = -1.15 * crumple + 0.95 * fall + Math.cos(T * 16) * 0.3 * (1 - fall);
      rig.armR.rotation.z = 0.85 * crumple + 0.35 * fall;
    }
    if (rig?.torso) {
      rig.torso.rotation.x = 0.55 * crumple * (1 - fall) - 0.2 * fall;
      rig.torso.rotation.z = Math.sin(T * 9) * 0.25 * (1 - fall);
    }
  } catch (e) { /* disposed scene */ }
  if (T >= 1.0) {
    st.dead = true;
    return true;
  }
  return false;
}

// Time, body pitch, ground offset, and the angles of a fall, brace and rise.
const GET_UP_POSES = [
  [0, 0, 0, 0, 0, 0, 0],
  [0.24, -1.48, 0.23, -0.3, -0.35, -0.4, 0.4],
  [0.55, -1.48, 0.23, -0.3, -0.35, -0.4, 0.4],
  [0.88, -0.6, 0.08, -1.3, -1.5, -1.1, -0.55],
  [1.15, 0.24, -0.19, -0.7, -1.1, -0.65, -0.3],
  [1.48, 0, 0, 0, 0, 0, 0],
];

export function poseGetUp(rig, elapsed, groundY) {
  let i = 1;
  while (i < GET_UP_POSES.length - 1 && elapsed > GET_UP_POSES[i][0]) i++;
  const from = GET_UP_POSES[i - 1], to = GET_UP_POSES[i];
  const weight = smoothstep(from[0], to[0], elapsed);
  const angle = (index) => lerp(from[index], to[index], weight);
  rig.root.rotation.x = angle(1);
  rig.root.rotation.z = 0;
  rig.root.position.y = groundY + angle(2);
  rig.legL.rotation.x = angle(3);
  rig.legR.rotation.x = angle(3) * 0.65;
  if (rig.kneeL) rig.kneeL.rotation.x = angle(4);
  if (rig.kneeR) rig.kneeR.rotation.x = angle(4) * 0.8;
  rig.armL.rotation.x = angle(5);
  rig.armR.rotation.x = angle(6);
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
  for (const e of EXPRESSIONS) st.exprW[e] = e === 'neutral' ? 1 : 0;
  try {
    if (rig?.root) {
      rig.root.rotation.x = 0;
      rig.root.rotation.z = 0;
    }
    if (rig?.face?.jaw) rig.face.jaw.rotation.x = 0;
  } catch (e) { /* disposed scene */ }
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

// Split single-piece legs/arms into thigh+shin / upper+forearm with knee and
// elbow pivots. Idempotent per rig. Returns true when IK joints are live.
export function graftFullBodyIK(rig, B, scene, cache = {}) {
  if (!rig || rig.realismGraft || !B || !scene) return !!(rig && rig.realismGraft === 'full');
  try {
    const legLen = 0.84;
    const armLen = 0.60;
    const xform = (pivot) => pivot;
    for (const side of ['L', 'R']) {
      const hip = rig['leg' + side];
      if (!hip || rig['knee' + side]) continue;
      const kids = typeof hip.getChildMeshes === 'function' ? hip.getChildMeshes(false) : [];
      const thighMesh = kids[0] || null;
      if (thighMesh) {
        thighMesh.position.y = -legLen * 0.25;
        if (thighMesh.scaling) thighMesh.scaling.y = legLen / 2;
      }
      const knee = new B.TransformNode('rknee-' + side, scene);
      knee.parent = xform(hip);
      knee.position.set(0, -legLen / 2, 0);
      const shin = B.MeshBuilder.CreateBox('rshin-' + side, { width: 0.21, height: legLen / 2, depth: 0.24 }, scene);
      if (thighMesh?.material) shin.material = thighMesh.material;
      shin.parent = knee;
      shin.position.set(0, -legLen * 0.25, 0);
      shin.isPickable = false;
      rig['knee' + side] = knee;
      rig['shin' + side] = shin;
    }
    for (const side of ['L', 'R']) {
      const shoulder = rig['arm' + side];
      if (!shoulder || rig['elbow' + side]) continue;
      const kids = typeof shoulder.getChildMeshes === 'function' ? shoulder.getChildMeshes(false) : [];
      // Keep weapon/prop children on the shoulder; only shrink limb boxes.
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
    // Re-parent the gun to the forearm so aim bends carry it.
    if (rig.weaponMesh && rig.elbowR) {
      rig.weaponMesh.parent = rig.elbowR;
      rig.weaponMesh.position.set(0, -0.22, 0.22);
    }
    rig.realismGraft = 'full';
    return true;
  } catch (e) {
    return false;
  }
}

// Bone-based face: brow bar pair, eyelid covers, jaw hinge. Shared materials,
// per-rig nodes. Idempotent. Returns true when expression nodes are live.
export function graftFace(rig, B, scene, cache = {}) {
  if (!rig || rig.face || !B || !scene) return !!(rig && rig.face);
  try {
    const mats = sharedMats(B, scene, cache);
    if (!mats.skin) return false;
    const layer = new B.TransformNode('rface', scene);
    layer.parent = rig.root;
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
    const browL = mk('rbrow-L', mats.brow || mats.skin, -0.10, 1.86, 0.16, 0.11, 0.035, 0.05);
    const browR = mk('rbrow-R', mats.brow || mats.skin, 0.10, 1.86, 0.16, 0.11, 0.035, 0.05);
    browL.metadata.baseY = 1.86;
    browR.metadata.baseY = 1.86;
    const lidL = mk('rlid-L', mats.skin, -0.09, 1.74, 0.205, 0.085, 0.06, 0.03);
    const lidR = mk('rlid-R', mats.skin, 0.09, 1.74, 0.205, 0.085, 0.06, 0.03);
    const jaw = mk('rjaw', mats.jaw || mats.skin, 0, 1.56, 0.10, 0.20, 0.09, 0.16);
    rig.face = { layer, browL, browR, lidL, lidR, jaw };
    return true;
  } catch (e) {
    return false;
  }
}

// Micro-rider pose (e-scooters, boards, bikes). s = riderState from vehicles.js.
export function poseMicroRider(rig, specId, s, t, dt = 0.016) {
  if (!rig?.root || !rig?.torso || !rig?.armL || !rig?.armR || !rig?.legL || !rig?.legR) return;
  const style = specId === 'bike' || specId === 'ebike' ? 'cycle'
    : specId === 'escooter' || specId === 'scooter' ? 'scoot'
    : specId === 'esk8' || specId === 'eskate' ? 'board'
    : specId === 'hoverbike' ? 'bike-tuck' : 'surf';
  const lean = s ? Math.min(1, s.spdN || 0) : 0;
  const steer = s?.steer || 0;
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
  smoothAim(st, s?.firing ? 1 : 0, dt);
  const aimBlend = st.aimW;
  const aimYaw = clamp(s?.aimYaw ?? 0, -1.1, 1.1);
  const recoil = clamp(s?.recoil ?? 0, 0, 1);
  const stanceW = 1 - clamp(s?.dismountT ?? 0, 0, 1);
  try {
    rig.root.position.y -= crouch * 0.55;
    if (crashT > 0) {
      const k = Math.max(0, crashT);
      const amp = Math.min(1, crashT * 1.4);
      rig.root.rotation.x = Math.sin(k * 9.0) * 0.55 * k;
      rig.root.rotation.z = Math.cos(k * 7.3) * 0.6 * k;
      rig.torso.rotation.set(Math.sin(crashT * 11) * 0.5 * amp, 0, Math.cos(crashT * 8.2) * 0.4 * amp);
      rig.armL.rotation.set(Math.sin(t * 31) * 1.3 * amp, 0, 1.1 * amp);
      rig.armR.rotation.set(Math.sin(t * 37 + 1.7) * 1.3 * amp, 0, -1.1 * amp);
      rig.legL.rotation.set(Math.sin(t * 41 + 0.6) * 1.1 * amp, 0, 0);
      rig.legR.rotation.set(Math.sin(t * 35 + 2.9) * 1.1 * amp, 0, 0);
      return;
    }
    rig.root.rotation.x *= 0.8;
    rig.root.rotation.z *= 0.8;
    if (style === 'cycle') {
      const stand = (s && s.sprint) ? 1 : 0;
      rig.root.position.y += stand * 0.08;
      rig.torso.rotation.set(((s && s.sprint ? 0.55 : 0.18 + lean * 0.25) + crouch * 0.5) * stanceW, 0, 0);
      rig.armL.rotation.set((-0.9 - lean * 0.3) * stanceW, 0, 0.08 * stanceW);
      rig.armR.rotation.set((-0.9 - lean * 0.3) * stanceW, 0, -0.08 * stanceW);
      const ped = t * (4 + lean * 10);
      rig.legL.rotation.set((Math.sin(ped) * 0.85 - crouch * 0.9) * stanceW, 0, 0);
      rig.legR.rotation.set((-Math.sin(ped) * 0.85 - crouch * 0.9) * stanceW, 0, 0);
    } else if (style === 'scoot') {
      rig.torso.rotation.set((0.12 + lean * 0.18 + crouch * 0.55) * stanceW, 0, 0);
      rig.armL.rotation.set(-0.85 * stanceW, 0, 0.06 * stanceW);
      rig.armR.rotation.set((-0.85 - steer * 0.25) * stanceW, 0, -0.06 * stanceW);
      const kick = Math.sin(t * 7) > 0.6 ? 0.55 : 0.12;
      rig.legL.rotation.set(-0.08 * stanceW, 0, 0);
      rig.legR.rotation.set((kick - crouch * 0.7) * stanceW, 0, 0);
    } else if (style === 'board') {
      const push = (s && s.pushing) || (specId === 'eskate' && Math.sin(t * 7) > 0.55) ? 0.9 : -0.35;
      rig.torso.rotation.set((0.30 + lean * 0.25 - (s && s.braking ? 0.22 : 0) + crouch * 0.4) * stanceW, 0.55 * stanceW, -steer * 0.25 * stanceW);
      rig.armL.rotation.set((-0.3 - steer * 0.5) * stanceW, 0, 0.7 * stanceW);
      rig.armR.rotation.set((-0.3 + steer * 0.5) * stanceW, 0, -0.7 * stanceW);
      rig.legL.rotation.set(-0.5 * stanceW, 0, 0);
      rig.legR.rotation.set(push * stanceW, 0, 0);
    } else if (style === 'bike-tuck') {
      rig.torso.rotation.set((0.62 + crouch * 0.3 - (s && s.boosting ? 0.12 : 0)) * stanceW, 0, 0);
      rig.armL.rotation.set(-1.1 * stanceW, 0, 0.05 * stanceW);
      rig.armR.rotation.set(-1.1 * stanceW, 0, -0.05 * stanceW);
      const tb = (-0.9 - lean * 0.25 - crouch * 0.4) * stanceW;
      rig.legL.rotation.set(tb, 0, 0);
      rig.legR.rotation.set(tb, 0, 0);
    } else {
      rig.torso.rotation.set((0.34 + lean * 0.2 + crouch * 0.45) * stanceW, 0.6 * stanceW, -steer * 0.3 * stanceW);
      rig.armL.rotation.set(-0.25 * stanceW, 0, 0.85 * stanceW);
      rig.armR.rotation.set(-0.25 * stanceW, 0, -0.85 * stanceW);
      rig.legL.rotation.set((-0.55 - lean * 0.2 - crouch * 0.5) * stanceW, 0, 0);
      rig.legR.rotation.set((-0.45 - lean * 0.2 - crouch * 0.5) * stanceW, 0, 0);
      rig.root.position.y += Math.sin(t * 3.4) * 0.03;
    }
    if (grinding) {
      rig.torso.rotation.x = (0.72 + lean * 0.1) * stanceW;
      rig.torso.rotation.z = 0.12 * grindSide * stanceW;
      rig.armL.rotation.set(-0.2, 0, 1.25 * stanceW);
      rig.armR.rotation.set(-0.2, 0, -1.25 * stanceW);
      rig.legL.rotation.set(-0.95 * stanceW, 0, 0);
      rig.legR.rotation.set(0.45 * stanceW, 0, 0);
      rig.root.position.y -= 0.12;
    } else if (airborne) {
      const pop = (trick === 'ollie' || trick === 'kickflip') ? Math.sin(trickT * Math.PI) : 0;
      const bal = Math.max(pop, Math.min(0.6, airTime * 1.2));
      rig.torso.rotation.x += 0.15 * bal;
      rig.legL.rotation.x += (-1.05 - rig.legL.rotation.x) * bal;
      rig.legR.rotation.x += (-1.05 - rig.legR.rotation.x) * bal;
      rig.armL.rotation.z += (1.15 - rig.armL.rotation.z) * bal;
      rig.armL.rotation.x += (-0.4 - rig.armL.rotation.x) * bal;
      rig.armR.rotation.z += (-1.15 - rig.armR.rotation.z) * bal;
      if (trick === 'kickflip') {
        const fl = Math.sin(trickT * Math.PI * 2);
        rig.legL.rotation.x += fl * 0.5;
        rig.legR.rotation.x -= fl * 0.5;
        rig.armL.rotation.x += -0.5 * pop;
      }
      if (pop > 0) rig.root.position.y += pop * 0.35;
    }
    if (manual > 0.01 && !grinding) {
      rig.torso.rotation.x += -0.42 * manual * stanceW;
      rig.armL.rotation.x += -0.35 * manual * stanceW;
      rig.armR.rotation.x += -0.35 * manual * stanceW;
      rig.legL.rotation.x += (0.25 - rig.legL.rotation.x) * manual * 0.7;
      rig.root.position.y -= 0.06 * manual;
    }
    if (s && s.braking) rig.torso.rotation.x -= 0.18 * stanceW;
    if (aimBlend > 0.01) poseAim(rig, aimBlend, { aimYaw, recoil, twoHanded: false });
    rig.root.rotation.z += (-steer * 0.18 - rig.root.rotation.z) * 0.35;
  } catch (e) { /* disposed */ }
}
