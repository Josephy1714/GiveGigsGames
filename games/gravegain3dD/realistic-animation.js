// GraveGain3dD: Realistic humanoid animation system (BUILD-16).
//
// Upgrades the box-built humanoid rigs from characters.js with:
//  - Locomotion state machine: idle / walk / run with smooth weight blending,
//    second-harmonic swing, torso counter-rotation/lean, vertical bob, blink.
//  - Two-bone IK legs (hip + grafted knee) with procedural foot trajectories
//    (stance + swing-lift) so feet plant instead of skating; analytic solver
//    exported as solveTwoBone for reuse (aim arms use FK + elbow graft).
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
  st.aimW = lerp(st.aimW, clamp(target, 0, 1), Math.min(1, dt * 8));
  return st.aimW;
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
  if (!(dt > 0)) {
    dt = st.lastT < 0 ? 0.016 : clamp(t - st.lastT, 0, 0.05);
  }
  st.lastT = t;
  if (rig.root?.position) {
    if (st.baseY === undefined || Math.abs(rig.root.position.y - st.baseY) > 0.5) {
      st.baseY = rig.root.position.y; // re-anchor after teleports (vehicle enter/exit, respawn)
    }
  }
  advanceGait(st, speed, dt);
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

  // Torso: run lean, stride counter-rotation, strafe/turn lean, breath.
  if (rig.torso) {
    rig.torso.rotation.x = run * 0.22 + walk * 0.05 * Math.sin(2 * p + 0.5) + idle * 0.018 * Math.sin(t2 * 1.7);
    rig.torso.rotation.y = (walk * 0.07 + run * 0.10) * Math.sin(p) + (opts.turn || 0) * 0.2;
    rig.torso.rotation.z = idle * 0.030 * Math.sin(t2 * 0.9) + (opts.strafe || 0) * 0.12;
  }

  // Arms: counter-swing with elbow bend; run pumps; idle micro-sway.
  const armSwing = walk * 0.48 + run * 0.85;
  const elbows = rig.elbowL && rig.elbowR;
  if (rig.armL && rig.armR) {
    const sL = Math.sin(p);
    const sR = Math.sin(p + Math.PI);
    rig.armL.rotation.x = -(armSwing * sL) + idle * 0.05 * Math.sin(t2 * 1.7 + 0.6);
    rig.armR.rotation.x = -(armSwing * sR) + idle * 0.05 * Math.sin(t2 * 1.7 + 1.1);
    rig.armL.rotation.z = 0.08 + idle * 0.03 * Math.sin(t2 * 0.9);
    rig.armR.rotation.z = -0.08 - idle * 0.03 * Math.sin(t2 * 0.9);
    if (elbows) {
      const bend = 0.25 + walk * 0.25 + run * 0.75;
      rig.elbowL.rotation.x = -(bend + walk * 0.2 * Math.max(0, sL) + run * 0.25 * Math.max(0, sL));
      rig.elbowR.rotation.x = -(bend + walk * 0.2 * Math.max(0, sR) + run * 0.25 * Math.max(0, sR));
    }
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
        rig.root.position.y = baseY - 0.22 * crumple * (1 - fall) - 0.78 * fall + flinch * 0.18;
      }
    }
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

export function resetAnim(rig, st) {
  st = st || rig?.anim;
  if (!st) return;
  st.deathT = -1;
  st.dead = false;
  st.mood = 'neutral';
  st.aimW = 0;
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
