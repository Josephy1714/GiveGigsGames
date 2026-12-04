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
import { teleportBody } from './physics.js';

export const CHASSIS_SPECS = {
  vanguard: {
    name: 'Vanguard',
    bodyW: 1.95,
    bodyH: 0.72,
    bodyL: 3.65,
    cabinL: 1.7,
    cabinH: 0.52,
    wheelR: 0.42,
    hitRadius: 1.85,
  },
  razorback: {
    name: 'Razorback',
    bodyW: 2.15,
    bodyH: 0.56,
    bodyL: 3.85,
    cabinL: 1.5,
    cabinH: 0.44,
    wheelR: 0.40,
    hitRadius: 1.92,
  },
  titan: {
    name: 'Titan',
    bodyW: 2.18,
    bodyH: 0.92,
    bodyL: 3.55,
    cabinL: 2.25,
    cabinH: 0.62,
    wheelR: 0.46,
    hitRadius: 2.0,
  },
};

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
  const teamBase = team === 0 ? new Color3(0.08, 0.22, 0.44) : new Color3(0.38, 0.16, 0.06);
  const trimCol = hexToColor3(trimHex);
  const boostCol = hexToColor3(boostHex);

  // Physics root box
  const root = MeshBuilder.CreateBox(`car_${id}`, {
    width: spec.bodyW,
    height: 1.05,
    depth: spec.bodyL,
  }, scene);
  root.isVisible = false;
  root.position = new Vector3(0, 0.65, 0);
  root.rotationQuaternion = Quaternion.Identity();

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
  hull.parent = root;
  hull.position = new Vector3(0, -0.04, 0);
  hull.material = bodyMat;

  // Nose Wedge / Hood Trim
  const hood = MeshBuilder.CreateBox(`hood_${id}`, {
    width: spec.bodyW * 0.72,
    height: 0.16,
    depth: spec.bodyL * 0.42,
  }, scene);
  hood.parent = root;
  hood.position = new Vector3(0, spec.bodyH * 0.45, spec.bodyL * 0.25);
  hood.rotation.x = 0.14;
  hood.material = trimMat;

  // Cockpit Canopy
  const cabin = MeshBuilder.CreateBox(`cabin_${id}`, {
    width: spec.bodyW * 0.74,
    height: spec.cabinH,
    depth: spec.cabinL,
  }, scene);
  cabin.parent = root;
  cabin.position = new Vector3(0, spec.bodyH * 0.48 + spec.cabinH * 0.35, -spec.bodyL * 0.08);
  cabin.material = glassMat;

  // Side Neon Stripes
  for (const sx of [-1, 1]) {
    const stripe = MeshBuilder.CreateBox(`stripe_${id}_${sx}`, {
      width: 0.08,
      height: 0.14,
      depth: spec.bodyL * 0.84,
    }, scene);
    stripe.parent = root;
    stripe.position = new Vector3(sx * (spec.bodyW * 0.47), 0.02, 0);
    stripe.material = trimMat;
  }

  // Rear Spoiler Wing
  const wing = MeshBuilder.CreateBox(`wing_${id}`, {
    width: spec.bodyW * 0.98,
    height: 0.1,
    depth: 0.45,
  }, scene);
  wing.parent = root;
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
    wPivot.parent = root;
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

    wheels.push({ pivot: wPivot, tire, front: wo.front });
  }

  // Twin Rocket Thruster Nozzles & Dynamic Boost Flames
  const flames = [];
  for (const sx of [-0.42, 0.42]) {
    const nozzle = MeshBuilder.CreateCylinder(`noz_${id}_${sx}`, { diameter: 0.34, height: 0.3, tessellation: 10 }, scene);
    nozzle.parent = root;
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position = new Vector3(sx, -0.05, -spec.bodyL * 0.52);
    nozzle.material = wheelMat;

    const flame = MeshBuilder.CreateCylinder(`flame_${id}_${sx}`, {
      diameterTop: 0.02,
      diameterBottom: 0.36,
      height: 1.5,
      tessellation: 10,
    }, scene);
    flame.parent = root;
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
    sp.parent = root;
    sp.position = new Vector3(Math.cos(a) * 0.9, 0.35, Math.sin(a) * 1.35);
    sp.rotation.z = -Math.cos(a) * 0.65;
    sp.rotation.x = Math.sin(a) * 0.65;
    sp.material = spikeMat;
    sp.isVisible = false;
    spikesGroup.push(sp);
  }

  const powerAura = MeshBuilder.CreateSphere(`powerAura_${id}`, { diameter: 3.6, segments: 12 }, scene);
  powerAura.parent = root;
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
    ring.parent = root;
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

  // Havok Physics Body
  let aggregate = null;
  if (physics?.ok) {
    aggregate = new PhysicsAggregate(root, PhysicsShapeType.BOX, {
      mass: 150,
      friction: 0.03,
      restitution: 0.12,
    }, scene);
    aggregate.body.setLinearDamping(0.08);
    aggregate.body.setAngularDamping(0.65);
    // Keep inertia diagonal symmetric so body bounces predictably
    aggregate.body.setMassProperties({
      mass: 150,
      inertia: new Vector3(180, 220, 140),
    });
  }

  const car = {
    id,
    name,
    team,
    isPlayer,
    chassis,
    spec,
    root,
    aggregate,
    pos: new Vector3(0, 0.65, 0),
    vel: new Vector3(0, 0, 0),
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
    ceilingTimer: 0,
    jumpGrace: 0,
    jumpHoldTimer: 0,
    hasFlip: false,
    flipWindow: 0,
    flipSpinTimer: 0,
    flipSpinAxis: new Vector3(1, 0, 0),
    flipSpinAngle: 0,
    flipBaseQuat: Quaternion.Identity(),
    ballHitCooldown: 0,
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
      this.boost = boostAmt;
      this.boosting = false;
      this.isSupersonic = false;
      this.grounded = true;
      this.ceilingTimer = 0;
      this.jumpGrace = 0;
      this.jumpHoldTimer = 0;
      this.hasFlip = false;
      this.flipWindow = 0;
      this.flipSpinTimer = 0;
      this.spikesTimer = 0;
      this.powerRamTimer = 0;
      this.tornadoTimer = 0;
      this.magnetTimer = 0;
      this.overdriveTimer = 0;
      this.onSurfaceNormal.set(0, 1, 0);

      this.quat = Quaternion.RotationYawPitchRoll(yawRad, 0, 0);
      this.pos.copyFrom(pos);
      this.vel.set(0, 0, 0);
      this.speed = 0;
      this.updateBasis();

      if (aggregate?.body) {
        teleportBody(physics.plugin, aggregate, pos, this.quat, Vector3.Zero(), Vector3.Zero());
      } else {
        root.position.copyFrom(pos);
        root.rotationQuaternion.copyFrom(this.quat);
      }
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
      if (this.jumpGrace > 0) this.jumpGrace = Math.max(0, this.jumpGrace - dt);
      if (this.spikesTimer > 0) this.spikesTimer = Math.max(0, this.spikesTimer - dt);
      if (this.powerRamTimer > 0) this.powerRamTimer = Math.max(0, this.powerRamTimer - dt);
      if (this.tornadoTimer > 0) this.tornadoTimer = Math.max(0, this.tornadoTimer - dt);
      if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dt);
      if (this.overdriveTimer > 0) this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);

      // Read current Havok position and velocity
      if (aggregate?.body) {
        this.pos.copyFrom(root.position);
        aggregate.body.getLinearVelocityToRef(this.vel);
      }

      // Apply Turbo Overdrive disruption if active
      const forcedBoost = this.overdriveTimer > 0;
      const throttle = forcedBoost ? 1.0 : input.throttle;
      const steer = input.steer;
      const boostInput = forcedBoost || input.boost;
      const driftInput = input.drift;

      this.updateBasis();

      // Sample parametric curved stadium surface
      const surf = sampleStadiumSurface(this.pos);
      const upDotNorm = Vector3.Dot(this.up, surf.normal);
      const speedAlongNorm = Vector3.Dot(this.vel, surf.normal);

      // Ground / Wall / Ceiling adhesion check
      const wasGrounded = this.grounded;
      const canStick = this.jumpGrace <= 0 && surf.dist <= 1.15 && upDotNorm > 0.32 && speedAlongNorm < 5.5;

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

      if (this.grounded) {
        this.onSurfaceNormal.copyFrom(surf.normal);
        this.hasFlip = false;
        this.flipWindow = 0;
        this.flipSpinTimer = 0;
        this.jumpHoldTimer = 0;

        // Smoothly align carUp to surface normal while preserving carForward on tangent plane
        const projFwd = this.forward.subtract(surf.normal.scale(Vector3.Dot(this.forward, surf.normal)));
        if (projFwd.lengthSquared() > 1e-4) {
          projFwd.normalize();
          const targetQuat = quatFromForwardUp(projFwd, surf.normal);
          this.quat = Quaternion.Slerp(this.quat, targetQuat, Math.min(1, dt * 18));
          this.updateBasis();
        }

        // Steering on surface tangent plane
        const forwardSpeed = Vector3.Dot(this.vel, this.forward);
        const rightSpeed = Vector3.Dot(this.vel, this.right);
        const absFwd = Math.abs(forwardSpeed);

        if (Math.abs(steer) > 0.04 && absFwd > 0.35) {
          const dirSign = forwardSpeed >= -0.2 ? 1 : -1;
          const speedFactor = Math.max(0.45, 1.0 - absFwd / 54);
          const turnRate = (driftInput ? 4.35 : 2.65) * speedFactor;
          const yawDelta = steer * dirSign * turnRate * dt;
          const rot = Quaternion.RotationAxis(surf.normal, yawDelta);
          this.quat = rot.multiply(this.quat);
          this.updateBasis();
        }

        // Throttle & Reverse acceleration along carForward
        const maxDrive = 28.5;
        const maxReverse = 16.5;
        let accelFwd = 0;
        if (throttle > 0.04) {
          if (forwardSpeed < 0) accelFwd = 58 * throttle; // hard brake
          else if (forwardSpeed < maxDrive) accelFwd = (42 * (1 - (forwardSpeed / maxDrive) * 0.45)) * throttle;
        } else if (throttle < -0.04) {
          if (forwardSpeed > 0.5) accelFwd = 56 * throttle; // brake
          else if (forwardSpeed > -maxReverse) accelFwd = 32 * throttle;
        } else {
          // Mild coasting drag
          accelFwd = -forwardSpeed * 0.85;
        }

        // Lateral tire grip (low during powerslide drift, crisp otherwise)
        const lateralGrip = driftInput ? 1.8 : 11.5;
        const latKill = -rightSpeed * Math.min(1, lateralGrip * dt);

        this.vel.addInPlace(this.forward.scale(accelFwd * dt));
        this.vel.addInPlace(this.right.scale(latKill));

        // Sticky surface pressure on walls/ramps/ceiling
        if (surf.normal.y < 0.92 && (absFwd > 5.0 || boostInput)) {
          this.vel.addInPlace(surf.normal.scale(-24.0 * dt));
        } else if (surf.dist > 0.62) {
          this.vel.addInPlace(surf.normal.scale(-9.5 * dt));
        }

        // Pull normal bounce velocity gently onto curve
        const normVel = Vector3.Dot(this.vel, surf.normal);
        if (normVel > 0.4 && this.jumpGrace <= 0) {
          this.vel.addInPlace(surf.normal.scale(-normVel * 0.7));
        }
      } else {
        // Airborne physics!
        if (this.flipWindow > 0 && this.flipWindow < 900) {
          this.flipWindow = Math.max(0, this.flipWindow - dt);
          if (this.flipWindow <= 0) this.hasFlip = false;
        }

        // Variable Hold-Jump boost during first 0.20s of 1st jump
        if (this.jumpHoldTimer > 0 && input.jumpHeld) {
          this.vel.addInPlace(this.up.scale(15.0 * dt));
          this.jumpHoldTimer = Math.max(0, this.jumpHoldTimer - dt);
        } else if (!input.jumpHeld) {
          this.jumpHoldTimer = 0;
        }

        // Dodge Flip Spin or Free Aerial Pitch / Yaw / Roll
        if (this.flipSpinTimer > 0) {
          this.flipSpinTimer = Math.max(0, this.flipSpinTimer - dt);
          const prog = 1 - this.flipSpinTimer / 0.56;
          const spinRot = Quaternion.RotationAxis(this.flipSpinAxis, prog * this.flipSpinAngle);
          this.quat = spinRot.multiply(this.flipBaseQuat);
          this.updateBasis();
        } else {
          const pitchRate = 3.9;
          const yawRate = 3.5;
          const rollRate = 5.3;

          if (Math.abs(input.airPitch) > 0.04) {
            const pRot = Quaternion.RotationAxis(this.right, input.airPitch * pitchRate * dt);
            this.quat = pRot.multiply(this.quat);
          }
          if (Math.abs(steer) > 0.04 && !driftInput) {
            const yRot = Quaternion.RotationAxis(this.up, steer * yawRate * dt);
            this.quat = yRot.multiply(this.quat);
          }
          if (Math.abs(input.airRoll) > 0.04) {
            const rRot = Quaternion.RotationAxis(this.forward, -input.airRoll * rollRate * dt);
            this.quat = rRot.multiply(this.quat);
          }
          this.quat.normalize();
          this.updateBasis();
        }
      }

      // Jump / Double Jump / Directional Dodge Flip Trigger
      if (input.jumpPressed) {
        if (this.grounded) {
          // 1st Jump!
          this.grounded = false;
          this.jumpGrace = 0.14;
          this.jumpHoldTimer = 0.20;
          this.hasFlip = true;
          this.flipWindow = 1.45;
          this.vel.addInPlace(surf.normal.scale(9.8));
          if (onJump) onJump(this, false);
        } else if (this.hasFlip && this.flipWindow > 0) {
          this.hasFlip = false;
          this.flipWindow = 0;
          this.jumpHoldTimer = 0;

          const pIn = input.airPitch;
          const sIn = steer;
          const mag = Math.hypot(pIn, sIn);

          if (mag < 0.24) {
            // Double Jump (straight up relative to car roof)
            this.vel.addInPlace(this.up.scale(8.8));
            if (onJump) onJump(this, true);
          } else {
            // Directional Dodge Flip!
            const fXZ = this.forwardXZ.clone();
            const rXZ = new Vector3(fXZ.z, 0, -fXZ.x).normalize();
            const dodgeDir = fXZ.scale(pIn).add(rXZ.scale(sIn));
            if (dodgeDir.lengthSquared() > 1e-4) dodgeDir.normalize();

            // Rocket League vertical cancel: damp downward drop so flips stay horizontal
            if (this.vel.y < 1.5) {
              this.vel.y = Math.max(0.8, this.vel.y * 0.25);
            }
            this.vel.addInPlace(dodgeDir.scale(11.4));

            // Determine local spin axis for 360° flip visual
            const localAxis = this.right.scale(pIn).add(this.forward.scale(-sIn));
            if (localAxis.lengthSquared() > 1e-4) localAxis.normalize();
            this.flipSpinAxis.copyFrom(localAxis);
            this.flipSpinAngle = Math.PI * 2;
            this.flipSpinTimer = 0.56;
            this.flipBaseQuat.copyFrom(this.quat);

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
        this.vel.addInPlace(this.forward.scale(29.5 * dt));
        if (onBoostTick) onBoostTick(this, dt);
      } else {
        this.boosting = false;
      }

      // Cap total max speed at Rocket League's ~46.5 m/s supersonic limit
      const maxSpeed = 46.5;
      const curSp = this.vel.length();
      if (curSp > maxSpeed) {
        this.vel.scaleInPlace(maxSpeed / curSp);
      }
      this.speed = this.vel.length();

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
          Math.max(0.8, Math.min(ARENA.H - 1.5, this.pos.y)),
          Math.max(-ARENA.HZ - ARENA.GOAL_DEPTH + 1.5, Math.min(ARENA.HZ + ARENA.GOAL_DEPTH - 1.5, this.pos.z)),
        );
        this.pos.copyFrom(clamped);
        teleportBody(physics.plugin, aggregate, clamped, this.quat, this.vel, Vector3.Zero());
      } else if (aggregate?.body) {
        // Sync updated velocity & orientation to Havok rigid body
        aggregate.body.setLinearVelocity(this.vel);
        aggregate.body.setAngularVelocity(Vector3.Zero());
        if (physics.plugin?._hknp?.HP_Body_SetQTransform && aggregate.body._pluginData?.hpBodyId !== undefined) {
          try {
            physics.plugin._hknp.HP_Body_SetQTransform(aggregate.body._pluginData.hpBodyId, [
              [this.pos.x, this.pos.y, this.pos.z],
              [this.quat.x, this.quat.y, this.quat.z, this.quat.w],
            ]);
          } catch { /* ignore */ }
        }
        root.rotationQuaternion.copyFrom(this.quat);
      }

      // Spin & steer 4 wheels visually
      this.wheelSpin += Vector3.Dot(this.vel, this.forward) * dt * 2.2;
      for (const w of wheels) {
        w.pivot.rotation.y = w.front ? steer * 0.42 : 0;
        w.tire.rotation.x = this.wheelSpin;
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
