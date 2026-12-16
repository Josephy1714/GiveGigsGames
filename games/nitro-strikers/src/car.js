import {
  MeshBuilder,
  StandardMaterial,
  PBRMaterial,
  Color3,
  Vector3,
  PhysicsAggregate,
  PhysicsShapeType,
} from '../vendor/babylon.js';
import { Quaternion } from '../vendor/babylon.js';
import { sampleStadiumSurface, ARENA } from './arena.js';
import { teleportBody, applyBodyImpulse } from './physics.js';

export const CHASSIS_SPECS = {
  vanguard: {
    name: 'Vanguard',
    mass: 150,
    bodyW: 1.95,
    bodyH: 0.72,
    bodyL: 3.65,
    cabinL: 1.7,
    cabinH: 0.52,
    wheelR: 0.42,
    hitRadius: 1.85,
    accel: 37,
    maxDrive: 28.4,
    maxReverse: 16.6,
    boostAccel: 16.4,
    turnRate: 3.12,
    driftRate: 4.65,
    pivotRate: 2.45,
    jumpImpulse: 9.55,
    inertia: [142, 190, 112],
    shotScale: 1.0,
    flickScale: 1.0,
    recoil: 0.13,
    fiftyScale: 1.0,
  },
  razorback: {
    name: 'Razorback',
    mass: 145,
    bodyW: 2.15,
    bodyH: 0.56,
    bodyL: 3.85,
    cabinL: 1.5,
    cabinH: 0.44,
    wheelR: 0.40,
    hitRadius: 1.92,
    accel: 43.5,
    maxDrive: 29.8,
    maxReverse: 17.4,
    boostAccel: 18.2,
    turnRate: 3.52,
    driftRate: 5.2,
    pivotRate: 2.85,
    jumpImpulse: 9.85,
    inertia: [126, 172, 102],
    shotScale: 1.02,
    flickScale: 1.12,
    recoil: 0.15,
    fiftyScale: 0.93,
  },
  titan: {
    name: 'Titan',
    mass: 175,
    bodyW: 2.18,
    bodyH: 0.92,
    bodyL: 3.55,
    cabinL: 2.25,
    cabinH: 0.62,
    wheelR: 0.46,
    hitRadius: 2.0,
    accel: 31.5,
    maxDrive: 27.1,
    maxReverse: 15.2,
    boostAccel: 14.4,
    turnRate: 2.58,
    driftRate: 4.05,
    pivotRate: 1.72,
    jumpImpulse: 9.05,
    inertia: [170, 224, 134],
    shotScale: 1.07,
    flickScale: 0.96,
    recoil: 0.09,
    fiftyScale: 1.14,
  },
};

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

/**
 * Builds a 16-vertex beveled convex hull chassis collider mesh.
 * Raised, inward-beveled bottom skid ring keeps pitching/rolling from snagging on floor/wall seams.
 */
function buildChassisColliderMesh(name, spec, scene) {
  const hw = spec.bodyW * 0.5;
  const hl = spec.bodyL * 0.5;
  const yBot = -0.32;
  const yLow = -0.08;
  const yHigh = spec.bodyH * 0.52;
  const yTop = spec.bodyH * 0.52 + spec.cabinH * 0.85;

  const rings = [
    { y: yBot, rx: hw * 0.68, rz: hl * 0.68 },
    { y: yLow, rx: hw, rz: hl },
    { y: yHigh, rx: hw * 0.96, rz: hl * 0.96 },
    { y: yTop, rx: hw * 0.72, rz: hl * 0.55 },
  ];

  const positions = [];
  const normals = [];
  for (const r of rings) {
    const corners = [
      [-r.rx, r.y, r.rz],
      [r.rx, r.y, r.rz],
      [r.rx, r.y, -r.rz],
      [-r.rx, r.y, -r.rz],
    ];
    for (const [cx, cy, cz] of corners) {
      positions.push(cx, cy, cz);
      const len = Math.hypot(cx, cy, cz) || 1;
      normals.push(cx / len, cy / len, cz / len);
    }
  }

  const indices = [
    // Bottom face
    0, 2, 1, 0, 3, 2,
    // Top face
    12, 13, 14, 12, 14, 15,
  ];
  // 3 side bands between rings
  for (let b = 0; b < 3; b++) {
    for (let k = 0; k < 4; k++) {
      const kNext = (k + 1) % 4;
      const a = b * 4 + k;
      const bIdx = b * 4 + kNext;
      const c = (b + 1) * 4 + kNext;
      const d = (b + 1) * 4 + k;
      indices.push(a, bIdx, c, a, c, d);
    }
  }

  const mesh = MeshBuilder.CreatePlane(name, { size: 1 }, scene);
  mesh.setVerticesData('position', positions);
  mesh.setVerticesData('normal', normals);
  mesh.setIndices(indices);
  mesh.refreshBoundingInfo();
  return mesh;
}

/**
 * Computes world-space angular velocity needed to rotate currentQuat toward targetQuat.
 */
function computeAlignOmega(currentQuat, targetQuat, gain, maxOmega) {
  const qErr = targetQuat.multiply(currentQuat.conjugate());
  if (qErr.w < 0) qErr.scaleInPlace(-1);
  const w = clamp(qErr.w, -1, 1);
  const angle = 2 * Math.acos(w);
  if (angle < 1e-4) return Vector3.Zero();
  const s = Math.sqrt(Math.max(1e-8, 1 - w * w));
  const axis = new Vector3(qErr.x / s, qErr.y / s, qErr.z / s);
  return axis.scale(Math.min(maxOmega, angle * gain));
}

function hexToColor3(hex) {
  const clean = (hex || '#00e5ff').replace('#', '');
  const n = parseInt(clean, 16);
  if (Number.isNaN(n)) return new Color3(0, 0.9, 1);
  return new Color3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

function quatFromForwardUp(forward, up) {
  const f = forward.clone().normalize();
  const u = up.clone().normalize();
  // Ensure orthogonal
  let r = Vector3.Cross(u, f);
  if (r.lengthSquared() < 1e-5) {
    r = Vector3.Cross(new Vector3(0, 1, 0), f);
    if (r.lengthSquared() < 1e-5) r = new Vector3(1, 0, 0);
  }
  r.normalize();
  const orthoUp = Vector3.Cross(f, r).normalize();
  return Quaternion.FromLookDirectionRH(f, orthoUp);
}

export function createCar(scene, physics, opts) {
  const {
    id,
    name,
    team, // 0 = Cobalt, 1 = Solar
    isPlayer = false,
    chassis = 'vanguard',
    trimHex = team === 0 ? '#00e5ff' : '#ff7a1a',
    boostHex = team === 0 ? '#38bdf8' : '#fb923c',
  } = opts;

  const spec = CHASSIS_SPECS[chassis] || CHASSIS_SPECS.vanguard;
  const wheelBottom = 0.26 + spec.wheelR;
  const teamBase = team === 0 ? new Color3(0.08, 0.22, 0.44) : new Color3(0.38, 0.16, 0.06);
  const trimCol = hexToColor3(trimHex);
  const boostCol = hexToColor3(boostHex);

  // Unified beveled convex-hull chassis collider (visual meshes parent directly to root)
  const root = buildChassisColliderMesh(`car_${id}`, spec, scene);
  root.isVisible = false;
  root.position = new Vector3(0, wheelBottom, 0);
  root.rotationQuaternion = Quaternion.Identity();
  const visualRoot = root;

  const bodyMat = new PBRMaterial(`carBodyMat_${id}`, scene);
  bodyMat.albedoColor = teamBase;
  bodyMat.metallic = 0.65;
  bodyMat.roughness = 0.26;

  const trimMat = new StandardMaterial(`carTrimMat_${id}`, scene);
  trimMat.diffuseColor = trimCol;
  trimMat.emissiveColor = trimCol.scale(0.85);

  const glassMat = new StandardMaterial(`carGlassMat_${id}`, scene);
  glassMat.diffuseColor = new Color3(0.06, 0.1, 0.18);
  glassMat.emissiveColor = trimCol.scale(0.18);

  const wheelMat = new StandardMaterial(`carWheelMat_${id}`, scene);
  wheelMat.diffuseColor = new Color3(0.1, 0.12, 0.16);
  const wheelRimMat = new StandardMaterial(`carWheelRimMat_${id}`, scene);
  wheelRimMat.emissiveColor = trimCol.scale(0.75);

  const flameMat = new StandardMaterial(`carFlameMat_${id}`, scene);
  flameMat.emissiveColor = boostCol;
  flameMat.diffuseColor = boostCol;
  flameMat.alpha = 0.88;
  flameMat.disableLighting = true;

  // Main Lower Hull
  const hull = MeshBuilder.CreateBox(`hull_${id}`, {
    width: spec.bodyW * 0.94,
    height: spec.bodyH,
    depth: spec.bodyL,
  }, scene);
  hull.parent = visualRoot;
  hull.position = new Vector3(0, -0.04, 0);
  hull.material = bodyMat;

  // Nose Wedge / Hood Trim
  const hood = MeshBuilder.CreateBox(`hood_${id}`, {
    width: spec.bodyW * 0.72,
    height: 0.16,
    depth: spec.bodyL * 0.42,
  }, scene);
  hood.parent = visualRoot;
  hood.position = new Vector3(0, spec.bodyH * 0.45, spec.bodyL * 0.25);
  hood.rotation.x = 0.14;
  hood.material = trimMat;

  // Cockpit Canopy
  const cabin = MeshBuilder.CreateBox(`cabin_${id}`, {
    width: spec.bodyW * 0.74,
    height: spec.cabinH,
    depth: spec.cabinL,
  }, scene);
  cabin.parent = visualRoot;
  cabin.position = new Vector3(0, spec.bodyH * 0.48 + spec.cabinH * 0.35, -spec.bodyL * 0.08);
  cabin.material = glassMat;

  // Side Neon Stripes
  for (const sx of [-1, 1]) {
    const stripe = MeshBuilder.CreateBox(`stripe_${id}_${sx}`, {
      width: 0.08,
      height: 0.14,
      depth: spec.bodyL * 0.84,
    }, scene);
    stripe.parent = visualRoot;
    stripe.position = new Vector3(sx * (spec.bodyW * 0.47), 0.02, 0);
    stripe.material = trimMat;
  }

  // Rear Spoiler Wing
  const wing = MeshBuilder.CreateBox(`wing_${id}`, {
    width: spec.bodyW * 0.98,
    height: 0.1,
    depth: 0.45,
  }, scene);
  wing.parent = visualRoot;
  wing.position = new Vector3(0, spec.bodyH * 0.68, -spec.bodyL * 0.46);
  wing.rotation.x = -0.18;
  wing.material = trimMat;

  // 4 Wheels + Glowing Rims
  const wheels = [];
  const wheelOffsets = [
    { x: -spec.bodyW * 0.48, z: spec.bodyL * 0.32, front: true },
    { x: spec.bodyW * 0.48, z: spec.bodyL * 0.32, front: true },
    { x: -spec.bodyW * 0.48, z: -spec.bodyL * 0.32, front: false },
    { x: spec.bodyW * 0.48, z: -spec.bodyL * 0.32, front: false },
  ];
  for (let i = 0; i < wheelOffsets.length; i++) {
    const wo = wheelOffsets[i];
    const wPivot = MeshBuilder.CreateBox(`wPivot_${id}_${i}`, { size: 0.05 }, scene);
    wPivot.isVisible = false;
    wPivot.parent = visualRoot;
    wPivot.position = new Vector3(wo.x, -0.26, wo.z);

    const tire = MeshBuilder.CreateCylinder(`tire_${id}_${i}`, {
      diameter: spec.wheelR * 2,
      height: 0.34,
      tessellation: 14,
    }, scene);
    tire.parent = wPivot;
    tire.rotation.z = Math.PI / 2;
    tire.material = wheelMat;

    const rim = MeshBuilder.CreateTorus(`rim_${id}_${i}`, {
      diameter: spec.wheelR * 1.25,
      thickness: 0.07,
      tessellation: 14,
    }, scene);
    rim.parent = wPivot;
    rim.rotation.z = Math.PI / 2;
    rim.position.x = wo.x > 0 ? 0.16 : -0.16;
    rim.material = wheelRimMat;

    wheels.push({ pivot: wPivot, tire, front: wo.front, offsetX: wo.x, offsetZ: wo.z, baseY: -0.26 });
  }

  // Twin Rocket Thruster Nozzles & Dynamic Boost Flames
  const flames = [];
  for (const sx of [-0.42, 0.42]) {
    const nozzle = MeshBuilder.CreateCylinder(`noz_${id}_${sx}`, { diameter: 0.34, height: 0.3, tessellation: 10 }, scene);
    nozzle.parent = visualRoot;
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position = new Vector3(sx, -0.05, -spec.bodyL * 0.52);
    nozzle.material = wheelMat;

    const flame = MeshBuilder.CreateCylinder(`flame_${id}_${sx}`, {
      diameterTop: 0.02,
      diameterBottom: 0.36,
      height: 1.5,
      tessellation: 10,
    }, scene);
    flame.parent = visualRoot;
    flame.rotation.x = -Math.PI / 2;
    flame.position = new Vector3(sx, -0.05, -spec.bodyL * 0.52 - 0.85);
    flame.material = flameMat;
    flame.isVisible = false;
    flames.push(flame);
  }

  // Battle Mode Attachment Visuals (Magno-Spikes, Power Ram Aura, Vortex Tornado)
  const spikesGroup = [];
  const spikeMat = new StandardMaterial(`spikeMat_${id}`, scene);
  spikeMat.emissiveColor = new Color3(1.0, 0.3, 0.6);
  spikeMat.diffuseColor = new Color3(1.0, 0.8, 0.9);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const sp = MeshBuilder.CreateCylinder(`spike_${id}_${i}`, {
      diameterTop: 0.02,
      diameterBottom: 0.22,
      height: 1.05,
      tessellation: 6,
    }, scene);
    sp.parent = visualRoot;
    sp.position = new Vector3(Math.cos(a) * 0.9, 0.35, Math.sin(a) * 1.35);
    sp.rotation.z = -Math.cos(a) * 0.65;
    sp.rotation.x = Math.sin(a) * 0.65;
    sp.material = spikeMat;
    sp.isVisible = false;
    spikesGroup.push(sp);
  }

  const powerAura = MeshBuilder.CreateSphere(`powerAura_${id}`, { diameter: 3.6, segments: 12 }, scene);
  powerAura.parent = visualRoot;
  const powerMat = new StandardMaterial(`powerMat_${id}`, scene);
  powerMat.emissiveColor = new Color3(1.0, 0.82, 0.1);
  powerMat.alpha = 0.28;
  powerMat.disableLighting = true;
  powerAura.material = powerMat;
  powerAura.isVisible = false;

  const tornadoRings = [];
  const tornMat = new StandardMaterial(`tornMat_${id}`, scene);
  tornMat.emissiveColor = new Color3(0.35, 0.95, 1.0);
  tornMat.alpha = 0.52;
  tornMat.disableLighting = true;
  for (let i = 0; i < 6; i++) {
    const ring = MeshBuilder.CreateTorus(`torn_${id}_${i}`, {
      diameter: 2.6 + i * 1.45,
      thickness: 0.22,
      tessellation: 20,
    }, scene);
    ring.parent = visualRoot;
    ring.position.y = 1.1 + i * 1.65;
    ring.material = tornMat;
    ring.isVisible = false;
    tornadoRings.push(ring);
  }

  // Player-only Car Cam Ball Indicator Arrow
  let ballArrow = null;
  if (isPlayer) {
    ballArrow = MeshBuilder.CreateCylinder('carBallArrow', {
      diameterTop: 0.02,
      diameterBottom: 0.7,
      height: 1.15,
      tessellation: 4,
    }, scene);
    const arrowMat = new StandardMaterial('ballArrowMat', scene);
    arrowMat.emissiveColor = new Color3(1, 0.95, 0.3);
    arrowMat.disableLighting = true;
    ballArrow.material = arrowMat;
    ballArrow.isVisible = false;
  }

  root.onDisposeObservable.add(() => {
    if (visualRoot !== root && !visualRoot.isDisposed()) visualRoot.dispose();
    if (ballArrow && !ballArrow.isDisposed()) ballArrow.dispose();
  });

  // Havok Physics Body (beveled convex-hull chassis collider)
  let aggregate = null;
  if (physics?.ok) {
    aggregate = new PhysicsAggregate(root, PhysicsShapeType.CONVEX_HULL, {
      mass: spec.mass,
      friction: 0.03,
      restitution: 0.06,
    }, scene);
    if (aggregate.shape) {
      aggregate.shape.material = {
        friction: 0.03,
        staticFriction: 0.03,
        restitution: 0.06,
        frictionCombine: 1, // MINIMUM: smooth floor & wall slides without snagging
        restitutionCombine: 1, // MINIMUM: zero bounce against walls, floor, or goalposts
      };
    }
    aggregate.body.setMassProperties({
      mass: spec.mass,
      centerOfMass: new Vector3(0, -0.05, 0),
      inertia: new Vector3(spec.inertia[0], spec.inertia[1], spec.inertia[2]),
    });
    aggregate.body.setLinearDamping(0.05);
    aggregate.body.setAngularDamping(0.45);
    aggregate.body.setCollisionCallbackEnabled(true);
  }

  const car = {
    id,
    name,
    team,
    isPlayer,
    chassis,
    spec,
    mass: spec.mass,
    wheelBottom,
    root,
    visualRoot,
    aggregate,
    pos: new Vector3(0, wheelBottom, 0),
    vel: new Vector3(0, 0, 0),
    angVel: new Vector3(0, 0, 0),
    quat: Quaternion.Identity(),
    forward: new Vector3(0, 0, 1),
    up: new Vector3(0, 1, 0),
    right: new Vector3(1, 0, 0),
    forwardXZ: new Vector3(0, 0, 1),
    speed: 0,
    boost: 33,
    boosting: false,
    isSupersonic: false,
    grounded: true,
    onSurfaceNormal: new Vector3(0, 1, 0),
    dodgeSurfaceNormal: new Vector3(0, 1, 0),
    wallDodgeTimer: 0,
    dodgePitchSign: 0,
    flipCanceled: false,
    carryingBall: false,
    ceilingTimer: 0,
    jumpGrace: 0,
    jumpHoldTimer: 0,
    airTime: 0,
    heldForwardOnTakeoff: false,
    airAngVel: new Vector3(0, 0, 0),
    impactSpinTimer: 0,
    lastSteer: 0,
    lastThrottle: 0,
    lastJumpDir: new Vector3(0, 0, 0),
    jumpDirTimer: 0,
    dodgeDir: new Vector3(0, 0, 0),
    dodgePowerTimer: 0,
    hasFlip: false,
    flipWindow: 0,
    flipSpinTimer: 0,
    flipDuration: 0.44,
    flipElapsed: 0,
    flipPrevAngle: 0,
    flipSpinAxis: new Vector3(1, 0, 0),
    flipSpinAngle: 0,
    flipBaseQuat: Quaternion.Identity(),
    flipStartQuat: Quaternion.Identity(),
    flipEndQuat: Quaternion.Identity(),
    ballHitCooldown: 0,
    carBumpCooldown: 0,
    demoTimer: 0,
    alive: true,
    // Battle mode state
    battleItem: null,
    battleChargeTimer: 10.0,
    spikesTimer: 0,
    powerRamTimer: 0,
    tornadoTimer: 0,
    magnetTimer: 0,
    overdriveTimer: 0,
    // Match stats
    score: 0,
    goals: 0,
    assists: 0,
    saves: 0,
    shots: 0,
    demos: 0,
    aerials: 0,
    wheelSpin: 0,

    setColors(newTrimHex, newBoostHex) {
      const tc = hexToColor3(newTrimHex);
      const bc = hexToColor3(newBoostHex);
      trimMat.diffuseColor = tc;
      trimMat.emissiveColor = tc.scale(0.85);
      wheelRimMat.emissiveColor = tc.scale(0.75);
      glassMat.emissiveColor = tc.scale(0.18);
      flameMat.emissiveColor = bc;
      flameMat.diffuseColor = bc;
    },

    spawnAt(pos, yawRad, boostAmt = 33) {
      this.alive = true;
      this.demoTimer = 0;
      root.setEnabled(true);
      if (visualRoot !== root) visualRoot.setEnabled(true);
      this.boost = boostAmt;
      this.boosting = false;
      this.isSupersonic = false;
      this.grounded = true;
      this.ceilingTimer = 0;
      this.jumpGrace = 0;
      this.jumpHoldTimer = 0;
      this.airTime = 0;
      this.heldForwardOnTakeoff = false;
      this.airAngVel.set(0, 0, 0);
      this.angVel.set(0, 0, 0);
      this.impactSpinTimer = 0;
      this.lastSteer = 0;
      this.lastThrottle = 0;
      this.lastJumpDir.set(0, 0, 0);
      this.jumpDirTimer = 0;
      this.dodgeDir.set(0, 0, 0);
      this.dodgePowerTimer = 0;
      this.hasFlip = false;
      this.flipWindow = 0;
      this.flipSpinTimer = 0;
      this.flipDuration = 0.44;
      this.flipElapsed = 0;
      this.flipPrevAngle = 0;
      this.carBumpCooldown = 0;
      this.spikesTimer = 0;
      this.powerRamTimer = 0;
      this.tornadoTimer = 0;
      this.magnetTimer = 0;
      this.overdriveTimer = 0;
      this.onSurfaceNormal.set(0, 1, 0);
      this.dodgeSurfaceNormal.set(0, 1, 0);
      this.wallDodgeTimer = 0;
      this.dodgePitchSign = 0;
      this.flipCanceled = false;
      this.carryingBall = false;

      const spawnPos = new Vector3(pos.x, Math.max(pos.y, wheelBottom), pos.z);
      this.quat = Quaternion.RotationYawPitchRoll(yawRad, 0, 0);
      this.pos.copyFrom(spawnPos);
      this.vel.set(0, 0, 0);
      this.speed = 0;
      this.updateBasis();

      if (aggregate?.body) {
        teleportBody(physics.plugin, aggregate, spawnPos, this.quat, Vector3.Zero(), Vector3.Zero());
      } else {
        root.position.copyFrom(spawnPos);
        root.rotationQuaternion.copyFrom(this.quat);
      }
      visualRoot.position.copyFrom(spawnPos);
      if (!visualRoot.rotationQuaternion) visualRoot.rotationQuaternion = this.quat.clone();
      else visualRoot.rotationQuaternion.copyFrom(this.quat);
      this.updateVisualAttachments(0);
    },

    demolish() {
      if (!this.alive) return;
      this.alive = false;
      this.demoTimer = 3.0;
      this.spikesTimer = 0;
      this.powerRamTimer = 0;
      this.tornadoTimer = 0;
      this.magnetTimer = 0;
      this.overdriveTimer = 0;
      root.setEnabled(false);
      if (visualRoot !== root) visualRoot.setEnabled(false);
      if (ballArrow) ballArrow.isVisible = false;
      if (aggregate?.body) {
        teleportBody(physics.plugin, aggregate, new Vector3(0, -40, 0), Quaternion.Identity(), Vector3.Zero(), Vector3.Zero());
      }
    },

    updateBasis() {
      new Vector3(0, 0, 1).rotateByQuaternionToRef(this.quat, this.forward);
      new Vector3(0, 1, 0).rotateByQuaternionToRef(this.quat, this.up);
      new Vector3(1, 0, 0).rotateByQuaternionToRef(this.quat, this.right);
      this.forward.normalize();
      this.up.normalize();
      this.right.normalize();
      const fx = this.forward.x;
      const fz = this.forward.z;
      const fl = Math.hypot(fx, fz);
      if (fl > 0.15) {
        this.forwardXZ.set(fx / fl, 0, fz / fl);
      }
    },

    updateVisualAttachments(dt, t = 0) {
      for (const f of flames) {
        if (this.boosting && this.alive) {
          f.isVisible = true;
          const pulse = 0.85 + Math.sin(t * 55 + id.length) * 0.28;
          f.scaling.set(1, pulse, 1);
        } else {
          f.isVisible = false;
        }
      }
      for (const sp of spikesGroup) sp.isVisible = this.spikesTimer > 0 && this.alive;
      powerAura.isVisible = this.powerRamTimer > 0 && this.alive;
      if (powerAura.isVisible) {
        const s = 0.96 + Math.sin(t * 16) * 0.08;
        powerAura.scaling.set(s, s, s);
      }
      for (let i = 0; i < tornadoRings.length; i++) {
        const r = tornadoRings[i];
        r.isVisible = this.tornadoTimer > 0 && this.alive;
        if (r.isVisible) {
          r.rotation.y += dt * (8 - i * 0.6);
          r.position.x = Math.sin(t * 6 + i) * 0.35;
          r.position.z = Math.cos(t * 6 + i) * 0.35;
        }
      }
    },

    update(dt, input, opts = {}) {
      const { unlimitedBoost = false, onJump = null, onFlip = null, onBoostTick = null, ballPos = null, showBallArrow = false, t = 0 } = opts;
      if (!this.alive) return;

      if (this.ballHitCooldown > 0) this.ballHitCooldown = Math.max(0, this.ballHitCooldown - dt);
      if (this.carBumpCooldown > 0) this.carBumpCooldown = Math.max(0, this.carBumpCooldown - dt);
      if (this.jumpGrace > 0) this.jumpGrace = Math.max(0, this.jumpGrace - dt);
      if (this.impactSpinTimer > 0) this.impactSpinTimer = Math.max(0, this.impactSpinTimer - dt);
      if (this.jumpDirTimer > 0) this.jumpDirTimer = Math.max(0, this.jumpDirTimer - dt);
      if (this.dodgePowerTimer > 0) this.dodgePowerTimer = Math.max(0, this.dodgePowerTimer - dt);
      if (this.wallDodgeTimer > 0) this.wallDodgeTimer = Math.max(0, this.wallDodgeTimer - dt);
      if (this.spikesTimer > 0) this.spikesTimer = Math.max(0, this.spikesTimer - dt);
      if (this.powerRamTimer > 0) this.powerRamTimer = Math.max(0, this.powerRamTimer - dt);
      if (this.tornadoTimer > 0) this.tornadoTimer = Math.max(0, this.tornadoTimer - dt);
      if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dt);
      if (this.overdriveTimer > 0) this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);

      // Read live Havok position, orientation, linear & angular velocity
      if (aggregate?.body) {
        this.pos.copyFrom(root.position);
        if (root.rotationQuaternion) {
          this.quat.copyFrom(root.rotationQuaternion);
          this.quat.normalize();
        }
        aggregate.body.getLinearVelocityToRef(this.vel);
        aggregate.body.getAngularVelocityToRef(this.angVel);
      }

      // Apply Turbo Overdrive disruption if active
      const forcedBoost = this.overdriveTimer > 0;
      const throttle = forcedBoost ? 1.0 : input.throttle;
      const steer = input.steer;
      const boostInput = forcedBoost || input.boost;
      const driftInput = input.drift;
      this.lastSteer = steer;
      this.lastThrottle = throttle;

      this.updateBasis();

      const deltaVel = new Vector3(0, 0, 0);
      let nextAngVel = this.angVel.clone();

      // Multi-point parametric stadium surface sampling (anticipates curved wall fillets)
      const forwardSpeed = Vector3.Dot(this.vel, this.forward);
      const surfC = sampleStadiumSurface(this.pos);
      const surfF = sampleStadiumSurface(this.pos.add(this.forward.scale(spec.bodyL * 0.36)));
      const surfR = sampleStadiumSurface(this.pos.subtract(this.forward.scale(spec.bodyL * 0.36)));
      const wasGrounded = this.grounded;
      const stickDist = wheelBottom + (wasGrounded ? 0.56 : 0.44);
      let smoothNormal = surfC.normal.clone();
      if (wasGrounded || surfC.dist <= stickDist + 0.35) {
        const wF = forwardSpeed >= -0.5 ? 0.45 : 0.20;
        const wC = 0.35;
        const wR = forwardSpeed >= -0.5 ? 0.20 : 0.45;
        const nF = surfF.inGoal ? surfC.normal : surfF.normal;
        const nR = surfR.inGoal ? surfC.normal : surfR.normal;
        smoothNormal = nF.scale(wF).add(surfC.normal.scale(wC)).add(nR.scale(wR)).normalize();
      }
      const surf = {
        dist: Math.min(surfC.dist, (surfF.dist + surfR.dist) * 0.5),
        normal: smoothNormal,
        inGoal: surfC.inGoal,
      };
      const upDotNorm = Vector3.Dot(this.up, surf.normal);
      const speedAlongNorm = Vector3.Dot(this.vel, surf.normal);

      // Ground / Wall / Ceiling adhesion check
      const minUpDot = wasGrounded ? 0.22 : 0.30;
      const curSpeed = this.vel.length();
      const wallHold = surf.normal.y >= 0.35 || curSpeed > 5.0 || boostInput || Math.abs(throttle) > 0.25;
      const canStick = this.jumpGrace <= 0 && this.flipSpinTimer <= 0 && surf.dist <= stickDist && upDotNorm > minUpDot && speedAlongNorm < 6.5 && wallHold;

      if (canStick) {
        // On ceiling (normal.y < -0.5): stick for up to 1.8s or while boosting forward, then peel off naturally
        if (surf.normal.y < -0.5) {
          this.ceilingTimer += dt;
          if (this.ceilingTimer > 1.8 && !boostInput) {
            this.grounded = false;
            this.hasFlip = true;
            this.flipWindow = 999; // ceiling fall preserves flip indefinitely!
          } else {
            this.grounded = true;
          }
        } else {
          this.ceilingTimer = 0;
          this.grounded = true;
        }
      } else {
        this.grounded = false;
        this.ceilingTimer = 0;
        if (wasGrounded && this.jumpGrace <= 0) {
          // Left ramp/ceiling without jumping -> unlimited flip!
          this.hasFlip = true;
          this.flipWindow = 999;
        }
      }

      if (wasGrounded && !this.grounded) {
        this.airTime = 0;
        this.heldForwardOnTakeoff = input.airPitch > 0.2;
        this.airAngVel.set(0, 0, 0);
      }

      if (this.grounded) {
        if (!wasGrounded && speedAlongNorm < -1.0) {
          // Absorb landing impact along surface normal so cars plant cleanly without bouncing
          deltaVel.addInPlace(surf.normal.scale(-speedAlongNorm * 0.75));
        }

        // Wavedash: land during a dodge to keep the flip's horizontal burst
        if (!wasGrounded && (this.dodgePowerTimer > 0.06 || this.flipSpinTimer > 0.04) && !this.flipCanceled) {
          const dashDir = this.dodgeDir.lengthSquared() > 0.08 ? this.dodgeDir.clone() : this.forward.clone();
          dashDir.subtractInPlace(surf.normal.scale(Vector3.Dot(dashDir, surf.normal)));
          if (dashDir.lengthSquared() > 1e-4) {
            dashDir.normalize();
            const dashBoost = 7.4 + this.dodgePowerTimer * 9.5;
            deltaVel.addInPlace(dashDir.scale(dashBoost));
          }
          this.flipSpinTimer = 0;
          this.dodgePowerTimer = 0.16;
        }

        this.onSurfaceNormal.copyFrom(surf.normal);
        if (surf.normal.y < 0.82) {
          this.dodgeSurfaceNormal.copyFrom(surf.normal);
          this.wallDodgeTimer = 0.38;
        } else if (this.wallDodgeTimer <= 0) {
          this.dodgeSurfaceNormal.set(0, 1, 0);
        }
        this.airTime = 0;
        this.heldForwardOnTakeoff = false;
        this.airAngVel.set(0, 0, 0);
        this.hasFlip = false;
        this.flipWindow = 0;
        this.flipSpinTimer = 0;
        this.flipCanceled = false;
        this.jumpHoldTimer = 0;

        // Tangent forward & smooth centripetal curve redirection on ramps/walls
        const projFwd = this.forward.subtract(surf.normal.scale(Vector3.Dot(this.forward, surf.normal)));
        const hasProjFwd = projFwd.lengthSquared() > 1e-4;
        if (hasProjFwd) projFwd.normalize();
        else projFwd.copyFrom(this.forwardXZ);

        if (surf.normal.y < 0.96 && speedAlongNorm < -0.25) {
          const cancelAmt = -speedAlongNorm * 0.85;
          deltaVel.addInPlace(surf.normal.scale(cancelAmt));
          const fwdDirSign = forwardSpeed >= -0.45 ? 1 : -1;
          deltaVel.addInPlace(projFwd.scale(fwdDirSign * cancelAmt * 0.70));
        }

        // Grounded 4-wheel spring-damper suspension along surface normal
        const err = wheelBottom - surf.dist;
        const gComp = Math.max(0, 19.5 * surf.normal.y);
        const absFwd = Math.abs(forwardSpeed);
        const wallStick = (!input.jumpPressed && surf.normal.y < 0.90 && (absFwd > 4.0 || boostInput)) ? -20.0 : 0;
        const aSusp = clamp(140 * err - 24 * speedAlongNorm + gComp + wallStick, -55, 110);
        deltaVel.addInPlace(surf.normal.scale(aSusp * dt));

        // Drive surface alignment & steering through Havok angular velocity
        let desiredAngVel = Vector3.Zero();
        if (hasProjFwd) {
          const targetQuat = quatFromForwardUp(projFwd, surf.normal);
          const alignGain = surf.normal.y < 0.95 ? 22 : 16;
          const alignMax = surf.normal.y < 0.95 ? 18 : 14;
          desiredAngVel.addInPlace(computeAlignOmega(this.quat, targetQuat, alignGain, alignMax));
          if (!aggregate?.body) {
            this.quat = Quaternion.Slerp(this.quat, targetQuat, Math.min(1, dt * 18));
            this.updateBasis();
          }
        }

        if (Math.abs(steer) > 0.04) {
          const dirSign = forwardSpeed >= -0.45 ? 1 : -1;
          const lowSpeedBlend = Math.min(1, Math.max(0.45, absFwd / 2.8));
          const speedFactor = Math.max(0.54, 1.0 - absFwd / 68);
          const moving = absFwd > 0.12 || Math.abs(throttle) > 0.05 || boostInput;
          const turnRate = moving
            ? (driftInput ? spec.driftRate : spec.turnRate) * speedFactor * lowSpeedBlend
            : spec.pivotRate;
          const steerOmega = steer * dirSign * turnRate;
          desiredAngVel.addInPlace(surf.normal.scale(steerOmega));
          if (!aggregate?.body) {
            const rot = Quaternion.RotationAxis(surf.normal, steerOmega * dt);
            this.quat = rot.multiply(this.quat);
            this.updateBasis();
          }
        }

        const angBlend = Math.min(1, dt * (this.impactSpinTimer > 0 ? 5.5 : 22));
        nextAngVel = Vector3.Lerp(this.angVel, desiredAngVel, angBlend);

        const newFwd = Vector3.Dot(this.vel, this.forward);
        const newRight = Vector3.Dot(this.vel, this.right);
        const prevPlanarSpeed = Math.hypot(newFwd, newRight);

        // Throttle & Reverse acceleration along carForward
        const maxDrive = spec.maxDrive;
        const maxReverse = spec.maxReverse;
        let accelFwd = 0;
        if (throttle > 0.04) {
          if (newFwd < 0) accelFwd = 58 * throttle; // hard brake
          else if (newFwd < maxDrive) accelFwd = (spec.accel * (1 - (newFwd / maxDrive) * 0.46)) * throttle;
        } else if (throttle < -0.04) {
          if (newFwd > 0.5) accelFwd = 56 * throttle; // brake
          else if (newFwd > -maxReverse) accelFwd = (spec.accel * 0.72) * throttle;
        } else {
          // Mild coasting drag
          accelFwd = -newFwd * 1.15;
        }

        // Lateral tire grip (low during powerslide drift, crisp otherwise)
        const lateralGrip = driftInput ? 2.4 : 15.5;
        const latKill = -newRight * Math.min(1, lateralGrip * dt);

        deltaVel.addInPlace(this.forward.scale(accelFwd * dt));
        deltaVel.addInPlace(this.right.scale(latKill));

        // Redirect cornering momentum cleanly forward when not drifting
        if (!driftInput && Math.abs(newFwd) > 1.5) {
          const postFwd = newFwd + accelFwd * dt;
          const postRight = newRight + latKill;
          const afterPlanarSpeed = Math.hypot(postFwd, postRight);
          const lostSpeed = Math.max(0, prevPlanarSpeed - afterPlanarSpeed);
          if (lostSpeed > 0) {
            deltaVel.addInPlace(this.forward.scale(Math.sign(newFwd) * lostSpeed * 0.75));
          }
        }
      } else {
        // Airborne physics!
        this.airTime += dt;
        if (input.airPitch < 0.15) {
          this.heldForwardOnTakeoff = false;
        }

        if (this.flipWindow > 0 && this.flipWindow < 900) {
          this.flipWindow = Math.max(0, this.flipWindow - dt);
          if (this.flipWindow <= 0) this.hasFlip = false;
        }

        const fXZ = this.forwardXZ;
        const rXZ = new Vector3(fXZ.z, 0, -fXZ.x).normalize();
        const dirFwd = Math.abs(input.airPitch) > 0.15 ? input.airPitch : throttle;
        const dirSide = steer;

        // Variable Hold-Jump boost + directional arc steering during first 0.20s of 1st jump
        if (this.jumpHoldTimer > 0 && input.jumpHeld) {
          deltaVel.addInPlace(this.up.scale(14.5 * dt));
          deltaVel.addInPlace(fXZ.scale(dirFwd * 10.5 * dt).add(rXZ.scale(dirSide * 10.5 * dt)));
          this.jumpHoldTimer = Math.max(0, this.jumpHoldTimer - dt);
        } else if (!input.jumpHeld) {
          this.jumpHoldTimer = 0;
        }

        // Responsive mid-air directional strafe (capped below 34 m/s per input axis so it refines jump arcs)
        if (this.flipSpinTimer <= 0) {
          const vSide = Vector3.Dot(this.vel, rXZ);
          const vFwdXZ = Vector3.Dot(this.vel, fXZ);
          if (Math.abs(dirSide) > 0.05 && dirSide * vSide < 34) {
            deltaVel.addInPlace(rXZ.scale(dirSide * 9.5 * dt));
          }
          if (Math.abs(dirFwd) > 0.05 && dirFwd * vFwdXZ < 34) {
            deltaVel.addInPlace(fXZ.scale(dirFwd * 7.2 * dt));
          }
        }

        // Dodge Flip Spin or Havok-driven Stabilized Aerial Pitch / Yaw / Roll
        if (this.flipSpinTimer > 0) {
          const cancelByPitch = this.dodgePitchSign !== 0 && input.airPitch * this.dodgePitchSign < -0.38;
          const cancelByJump = input.jumpPressed;
          if (cancelByPitch || cancelByJump) {
            this.flipSpinTimer = 0;
            this.flipCanceled = true;
            this.dodgePowerTimer = Math.max(this.dodgePowerTimer, 0.18);
            nextAngVel = this.angVel.scale(0.35);
          }
        }
        if (this.flipSpinTimer > 0) {
          this.flipSpinTimer = Math.max(0, this.flipSpinTimer - dt);
          const dur = this.flipDuration || 0.44;
          const prog = clamp(1 - this.flipSpinTimer / dur, 0, 1);
          const eased = 1 - Math.pow(1 - prog, 1.4);
          if (this.flipSpinAngle !== 0) {
            const targetAngle = eased * this.flipSpinAngle;
            const omegaMag = clamp((targetAngle - this.flipPrevAngle) / Math.max(dt, 0.008), -24, 24);
            this.flipPrevAngle = targetAngle;
            nextAngVel = this.flipSpinAxis.scale(omegaMag);
            if (this.flipSpinTimer < 0.07) {
              const uprightOmega = computeAlignOmega(this.quat, this.flipEndQuat, 12, 10);
              const uBlend = 1 - this.flipSpinTimer / 0.07;
              nextAngVel = Vector3.Lerp(nextAngVel, uprightOmega, uBlend * 0.65);
            }
          } else {
            nextAngVel = computeAlignOmega(this.quat, this.flipEndQuat, 14, 12);
          }
          if (!aggregate?.body) {
            const baseQuat = Quaternion.Slerp(this.flipStartQuat, this.flipEndQuat, prog);
            if (this.flipSpinAngle !== 0) {
              const spinRot = Quaternion.RotationAxis(this.flipSpinAxis, eased * this.flipSpinAngle);
              this.quat = spinRot.multiply(baseQuat);
            } else {
              this.quat = baseQuat;
            }
            this.quat.normalize();
            this.updateBasis();
          }
        } else {
          // Suppress accidental nose-dive when player was holding forward throttle while jumping
          let effectivePitch = input.airPitch;
          if (effectivePitch > 0) {
            if (this.jumpGrace > 0) {
              effectivePitch = 0;
            } else if (this.heldForwardOnTakeoff) {
              if (this.airTime > 0.35 && surf.dist > 3.5 && (boostInput || this.forward.y > 0.15)) {
                effectivePitch = this.forward.y > 0.05 ? effectivePitch * 0.5 : 0;
              } else {
                effectivePitch = 0;
              }
            }
          }

          const isRolling = Math.abs(input.airRoll) > 0.05 || (driftInput && Math.abs(steer) > 0.05);
          const targetPitchVel = effectivePitch * 2.75;
          const yawInput = input.airYawOverride && Number.isFinite(input.airYaw) ? input.airYaw : steer;
          const targetYawVel = !driftInput ? yawInput * 3.0 : 0;
          const targetRollVel = -input.airRoll * 4.4;

          const attackRate = Math.min(1, dt * 14);
          const dampRate = Math.min(1, dt * 11);
          this.airAngVel.x += (targetPitchVel - this.airAngVel.x) * (Math.abs(targetPitchVel) > 0.05 ? attackRate : dampRate);
          this.airAngVel.y += (targetYawVel - this.airAngVel.y) * (Math.abs(targetYawVel) > 0.05 ? attackRate : dampRate);
          this.airAngVel.z += (targetRollVel - this.airAngVel.z) * (Math.abs(targetRollVel) > 0.05 ? attackRate : dampRate);

          // Prevent extreme nose-down / past-vertical flipping unless explicitly rolling
          if (!isRolling) {
            if (this.forward.y < -0.82 && this.airAngVel.x > 0) this.airAngVel.x = 0;
            if (this.forward.y > 0.97 && this.airAngVel.x < 0) this.airAngVel.x = 0;
          }

          const yawAxis = (!isRolling && this.up.y > 0.25) ? Vector3.Up() : this.up;
          const desiredAirOmega = this.right.scale(this.airAngVel.x)
            .add(yawAxis.scale(this.airAngVel.y))
            .add(this.forward.scale(this.airAngVel.z));

          // Automatic turtle / low-altitude upright recovery. Player air control wins over auto-level.
          const playerAirControl = Math.abs(effectivePitch) > 0.08 || Math.abs(input.airRoll) > 0.08
            || Math.abs(yawInput) > 0.08 || boostInput;
          const levelScale = this.impactSpinTimer > 0 ? 0.25 : (playerAirControl ? 0.18 : 1.0);
          if (this.jumpGrace <= 0 && surf.dist <= wheelBottom + 0.78 && surf.normal.y > 0.55 && upDotNorm <= 0.55) {
            const rightTarget = quatFromForwardUp(this.forwardXZ, surf.normal);
            desiredAirOmega.addInPlace(computeAlignOmega(this.quat, rightTarget, 11.0, 9.0).scale(levelScale));
            if (upDotNorm < 0.25 && this.vel.y < 1.5) {
              deltaVel.y += Math.max(0, 3.8 - this.vel.y);
            }
          } else if (!isRolling && !playerAirControl) {
            if (surf.dist < 4.2 && this.vel.y < 1.5 && Math.abs(effectivePitch) < 0.1) {
              const levelQuat = quatFromForwardUp(this.forwardXZ, Vector3.Up());
              const rate = surf.dist < 2.2 ? 10.0 : 6.0;
              desiredAirOmega.addInPlace(computeAlignOmega(this.quat, levelQuat, rate, 8.0).scale(levelScale));
            } else if (this.airTime > 0.12) {
              const lvlFwd = this.forward.clone();
              if (Math.abs(lvlFwd.y) > 0.94) {
                lvlFwd.x = this.forwardXZ.x * 0.34;
                lvlFwd.z = this.forwardXZ.z * 0.34;
                lvlFwd.y = Math.sign(lvlFwd.y) * 0.94;
                lvlFwd.normalize();
              }
              const rollLevelQuat = quatFromForwardUp(lvlFwd, Vector3.Up());
              desiredAirOmega.addInPlace(computeAlignOmega(this.quat, rollLevelQuat, 4.2, 5.2).scale(levelScale));
            }
          }

          const airBlend = Math.min(1, dt * (this.impactSpinTimer > 0 ? 4.5 : 14));
          nextAngVel = Vector3.Lerp(this.angVel, desiredAirOmega, airBlend);

          if (!aggregate?.body) {
            if (Math.abs(this.airAngVel.x) > 1e-3) {
              this.quat = Quaternion.RotationAxis(this.right, this.airAngVel.x * dt).multiply(this.quat);
              this.updateBasis();
            }
            if (Math.abs(this.airAngVel.y) > 1e-3) {
              this.quat = Quaternion.RotationAxis(yawAxis, this.airAngVel.y * dt).multiply(this.quat);
              this.updateBasis();
            }
            if (Math.abs(this.airAngVel.z) > 1e-3) {
              this.quat = Quaternion.RotationAxis(this.forward, this.airAngVel.z * dt).multiply(this.quat);
              this.updateBasis();
            }
            this.quat.normalize();
            this.updateBasis();
          }
        }
      }

      // Directional Jump / Double Jump / Directional Dodge Flip / Turtle Recovery Trigger
      if (input.jumpPressed) {
        if (this.grounded) {
          // Directional 1st Jump!
          this.grounded = false;
          this.jumpGrace = 0.14;
          this.jumpHoldTimer = 0.20;
          this.airTime = 0;
          this.heldForwardOnTakeoff = input.airPitch > 0.2;
          this.airAngVel.set(0, 0, 0);
          this.hasFlip = true;
          this.flipWindow = 1.45;

          const dirFwd = Math.abs(input.airPitch) > 0.15 ? input.airPitch : throttle;
          const dirSide = steer;
          const tangentFwd = this.forward.subtract(surf.normal.scale(Vector3.Dot(this.forward, surf.normal)));
          if (tangentFwd.lengthSquared() < 1e-4) tangentFwd.copyFrom(this.forwardXZ);
          tangentFwd.normalize();
          const tangentRight = Vector3.Cross(surf.normal, tangentFwd);
          if (tangentRight.lengthSquared() < 1e-4) tangentRight.copyFrom(this.right);
          tangentRight.normalize();

          deltaVel.addInPlace(surf.normal.scale(spec.jumpImpulse));
          if (surf.normal.y < 0.82) {
            this.dodgeSurfaceNormal.copyFrom(surf.normal);
            this.wallDodgeTimer = 0.42;
          }

          const rawDir = tangentFwd.scale(dirFwd).add(tangentRight.scale(dirSide));
          if (rawDir.length() > 1) rawDir.normalize();

          if (Math.abs(dirSide) > 0.1) {
            const vRight = Vector3.Dot(this.vel, tangentRight);
            if (vRight * dirSide < 0) {
              deltaVel.addInPlace(tangentRight.scale(-vRight * 0.35));
            }
            deltaVel.addInPlace(tangentRight.scale(dirSide * 6.4));
          }
          if (Math.abs(dirFwd) > 0.1) {
            const vFwd = Vector3.Dot(this.vel, tangentFwd);
            if (dirFwd < -0.2 && vFwd > 1.0) {
              deltaVel.addInPlace(tangentFwd.scale(-vFwd * 0.35));
            }
            deltaVel.addInPlace(tangentFwd.scale(dirFwd * 4.8));
          }

          if (rawDir.lengthSquared() > 0.01) {
            this.lastJumpDir.copyFrom(rawDir).normalize();
          } else {
            this.lastJumpDir.set(0, 0, 0);
          }
          this.jumpDirTimer = 0.38;

          // Subtle directional lean kick into the hop
          const leanOmega = tangentFwd.scale(-dirSide * 1.35).add(tangentRight.scale(dirFwd * 0.9));
          nextAngVel.addInPlace(leanOmega);

          if (onJump) onJump(this, false);
        } else if (surf.dist <= wheelBottom + 0.85 && surf.normal.y > 0.5 && upDotNorm < 0.45) {
          // Turtle-recovery hop if tilted/upside-down near the pitch
          deltaVel.y += Math.max(0, 7.2 - this.vel.y);
          this.jumpGrace = 0.14;
          this.flipStartQuat.copyFrom(this.quat);
          this.flipEndQuat.copyFrom(quatFromForwardUp(this.forwardXZ, surf.normal));
          this.flipSpinAxis.copyFrom(this.forwardXZ);
          this.flipSpinAngle = 0;
          this.flipDuration = 0.32;
          this.flipSpinTimer = 0.32;
          this.flipElapsed = 0;
          this.flipPrevAngle = 0;
          this.airAngVel.set(0, 0, 0);
          nextAngVel = computeAlignOmega(this.quat, this.flipEndQuat, 14, 12);
          if (onJump) onJump(this, false);
        } else if (this.hasFlip && this.flipWindow > 0) {
          this.hasFlip = false;
          this.flipWindow = 0;
          this.jumpHoldTimer = 0;

          const pIn = input.airPitch;
          const sIn = steer;
          const mag = Math.hypot(pIn, sIn);

          if (mag < 0.22) {
            // Double Jump (blended upward relative to car roof + world up)
            const jumpUp = Vector3.Lerp(this.up, Vector3.Up(), 0.35).normalize();
            deltaVel.addInPlace(jumpUp.scale(9.6));
            if (onJump) onJump(this, true);
          } else {
            // Directional Dodge Flip with crisp velocity redirection!
            const surfN = this.wallDodgeTimer > 0 ? this.dodgeSurfaceNormal : Vector3.Up();
            let fTan = this.forward.subtract(surfN.scale(Vector3.Dot(this.forward, surfN)));
            if (fTan.lengthSquared() < 1e-4) fTan = this.forwardXZ.clone();
            fTan.normalize();
            let rTan = Vector3.Cross(surfN, fTan);
            if (rTan.lengthSquared() < 1e-4) rTan = new Vector3(fTan.z, 0, -fTan.x);
            rTan.normalize();
            const dodgeDir = fTan.scale(pIn).add(rTan.scale(sIn));
            if (dodgeDir.lengthSquared() > 1e-4) dodgeDir.normalize();
            this.dodgePitchSign = pIn >= 0 ? 1 : -1;
            this.flipCanceled = false;

            const velTan = this.vel.subtract(surfN.scale(Vector3.Dot(this.vel, surfN)));
            const vAlong = Vector3.Dot(velTan, dodgeDir);
            const vPerp = velTan.subtract(dodgeDir.scale(vAlong));
            if (vAlong < 0) {
              deltaVel.addInPlace(dodgeDir.scale(-vAlong * 0.75));
            }
            deltaVel.addInPlace(vPerp.scale(-0.45));

            // Floor dodges stay level; wall dodges keep the surface plane
            if (surfN.y > 0.55 && this.vel.y < 2.2) {
              deltaVel.y += (2.2 - this.vel.y) * 0.85;
            }
            deltaVel.addInPlace(dodgeDir.scale(14.2));

            this.dodgeDir.copyFrom(dodgeDir);
            this.dodgePowerTimer = 0.50;

            // Spin 360° around world-horizontal flip axis via Havok angular velocity
            const worldSpinAxis = rTan.scale(pIn).add(fTan.scale(-sIn));
            if (worldSpinAxis.lengthSquared() > 1e-4) worldSpinAxis.normalize();
            this.flipSpinAxis.copyFrom(worldSpinAxis);
            this.flipSpinAngle = Math.PI * 2;
            this.flipDuration = 0.44;
            this.flipSpinTimer = 0.44;
            this.flipElapsed = 0;
            this.flipPrevAngle = 0;
            this.flipStartQuat.copyFrom(this.quat);
            this.flipEndQuat.copyFrom(quatFromForwardUp(fTan, surfN.y > 0.55 ? Vector3.Up() : surfN));
            this.airAngVel.set(0, 0, 0);
            nextAngVel = this.flipSpinAxis.scale(Math.min(24, (Math.PI * 2 / 0.44) * 1.4));

            if (onFlip) onFlip(this, dodgeDir);
          }
        }
      }

      // Nitro Boost (Ground + Mid-Air Flight!)
      if (boostInput && (unlimitedBoost || this.boost > 0.2)) {
        this.boosting = true;
        if (!unlimitedBoost) {
          this.boost = Math.max(0, this.boost - 33.3 * dt);
        } else {
          this.boost = 100;
        }
        const boostAccel = spec.boostAccel * (this.speed > 40 ? 0.72 : this.speed > 32 ? 0.86 : 1);
        deltaVel.addInPlace(this.forward.scale(boostAccel * dt));
        if (onBoostTick) onBoostTick(this, dt);
      } else {
        this.boosting = false;
      }

      // Apply linear impulse via Havok & update local velocity cache
      if (aggregate?.body) {
        applyBodyImpulse(aggregate.body, deltaVel.scale(this.mass), this.pos);
        this.vel.addInPlace(deltaVel);
      } else {
        this.vel.addInPlace(deltaVel);
        this.pos.addInPlace(this.vel.scale(dt));
      }

      // Cap total max speed at Rocket League's ~46.5 m/s supersonic limit
      const maxSpeed = 46.5;
      const curSp = this.vel.length();
      if (curSp > maxSpeed) {
        this.vel.scaleInPlace(maxSpeed / curSp);
        if (aggregate?.body) {
          aggregate.body.setLinearVelocity(this.vel);
        }
      }
      if (this.grounded && this.jumpGrace <= 0) {
        const spdFwd = Vector3.Dot(this.vel, this.forward);
        const spdRight = Vector3.Dot(this.vel, this.right);
        this.speed = Math.hypot(spdFwd, spdRight);
      } else {
        this.speed = this.vel.length();
      }

      // Supersonic threshold with hysteresis
      if (!this.isSupersonic && this.speed >= 43.0) {
        this.isSupersonic = true;
      } else if (this.isSupersonic && (this.speed < 40.5 || (!boostInput && throttle <= 0.1))) {
        this.isSupersonic = false;
      }

      // Safety keep inside stadium bounds
      if (this.pos.y < -2 || this.pos.y > ARENA.H + 3 || Math.abs(this.pos.x) > ARENA.HX + 3 || Math.abs(this.pos.z) > ARENA.HZ + ARENA.GOAL_DEPTH + 3) {
        const clamped = new Vector3(
          Math.max(-ARENA.HX + 2, Math.min(ARENA.HX - 2, this.pos.x)),
          Math.max(wheelBottom, Math.min(ARENA.H - 1.5, this.pos.y)),
          Math.max(-ARENA.HZ - ARENA.GOAL_DEPTH + 1.5, Math.min(ARENA.HZ + ARENA.GOAL_DEPTH - 1.5, this.pos.z)),
        );
        this.pos.copyFrom(clamped);
        teleportBody(physics.plugin, aggregate, clamped, this.quat, this.vel, Vector3.Zero());
      } else if (aggregate?.body && nextAngVel) {
        aggregate.body.setAngularVelocity(nextAngVel);
      }

      if (!aggregate?.body) {
        visualRoot.position.copyFrom(this.pos);
        if (!visualRoot.rotationQuaternion) visualRoot.rotationQuaternion = this.quat.clone();
        else visualRoot.rotationQuaternion.copyFrom(this.quat);
      }

      // Spin, steer, and animate 4-wheel suspension visually
      this.wheelSpin += Vector3.Dot(this.vel, this.forward) * dt * 2.2;
      for (const w of wheels) {
        w.pivot.rotation.y = w.front ? steer * 0.42 : 0;
        w.tire.rotation.x = this.wheelSpin;
        if (this.grounded) {
          const worldWheelPos = this.pos
            .add(this.right.scale(w.offsetX))
            .add(this.forward.scale(w.offsetZ));
          const wSurf = sampleStadiumSurface(worldWheelPos);
          const comp = clamp((wheelBottom - wSurf.dist) * 0.55, -0.06, 0.12);
          w.pivot.position.y = clamp(w.baseY + comp, -0.32, -0.14);
        } else {
          w.pivot.position.y += (-0.30 - w.pivot.position.y) * Math.min(1, dt * 12);
        }
      }

      // Car Cam Ball Indicator Arrow
      if (ballArrow) {
        if (showBallArrow && ballPos) {
          ballArrow.isVisible = true;
          const toB = ballPos.subtract(this.pos);
          if (toB.lengthSquared() > 0.1) {
            toB.normalize();
            ballArrow.position = this.pos.add(new Vector3(0, 1.9, 0));
            const arrowUp = new Vector3(0, 1, 0);
            let side = Vector3.Cross(arrowUp, toB);
            if (side.lengthSquared() < 1e-4) side = new Vector3(1, 0, 0);
            side.normalize();
            // Point cone tip (top = +Y in Cylinder) toward ball
            const dirFwd = Vector3.Cross(toB, side).normalize();
            ballArrow.rotationQuaternion = Quaternion.FromLookDirectionRH(dirFwd, toB);
          }
        } else {
          ballArrow.isVisible = false;
        }
      }

      this.updateVisualAttachments(dt, t);
    },
  };

  return car;
}
