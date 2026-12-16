import {
  MeshBuilder,
  StandardMaterial,
  PBRMaterial,
  DynamicTexture,
  Color3,
  Vector3,
  PhysicsAggregate,
  PhysicsShapeType,
} from '../vendor/babylon.js';
import { Quaternion } from '../vendor/babylon.js';
import { teleportBody, applyBodyImpulse } from './physics.js';
import { ARENA } from './arena.js';

export const BALL_RADIUS = 2.25;

function createBallTexture(scene) {
  const tex = new DynamicTexture('ballHexTex', { width: 512, height: 256 }, scene, true);
  const ctx = tex.getContext();
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 256);

  // Futuristic armored hex/panel bands
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  for (let x = 0; x <= 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 32, 128);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(512, 128);
  ctx.stroke();

  for (let x = 32; x < 512; x += 64) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.arc(x, 64, 14, 0, Math.PI * 2);
    ctx.arc(x, 192, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  tex.update();
  return tex;
}

export function createBall(scene, physics) {
  const mesh = MeshBuilder.CreateSphere('arenaBall', { diameter: BALL_RADIUS * 2, segments: 24 }, scene);
  mesh.position = new Vector3(0, BALL_RADIUS + 0.05, 0);
  mesh.rotationQuaternion = Quaternion.Identity();

  const mat = new PBRMaterial('ballMat', scene);
  mat.albedoTexture = createBallTexture(scene);
  mat.metallic = 0.55;
  mat.roughness = 0.25;
  mat.emissiveColor = new Color3(0.08, 0.16, 0.28);
  mesh.material = mat;

  // Inner glowing equatorial core ring
  const coreRing = MeshBuilder.CreateTorus('ballCoreRing', { diameter: BALL_RADIUS * 2.02, thickness: 0.12, tessellation: 28 }, scene);
  coreRing.parent = mesh;
  const ringMat = new StandardMaterial('ballCoreMat', scene);
  ringMat.emissiveColor = new Color3(0.6, 0.85, 1.0);
  ringMat.disableLighting = true;
  coreRing.material = ringMat;

  // Ground Target Ring + Height Stem under ball
  const groundRing = MeshBuilder.CreateTorus('ballGroundRing', { diameter: BALL_RADIUS * 2.05, thickness: 0.16, tessellation: 28 }, scene);
  groundRing.position = new Vector3(0, 0.05, 0);
  const gMat = new StandardMaterial('ballGroundMat', scene);
  gMat.emissiveColor = new Color3(0.7, 0.9, 1.0);
  gMat.alpha = 0.72;
  gMat.disableLighting = true;
  groundRing.material = gMat;

  const groundDisc = MeshBuilder.CreateCylinder('ballGroundDisc', { diameter: BALL_RADIUS * 1.84, height: 0.02, tessellation: 24 }, scene);
  groundDisc.position = new Vector3(0, 0.04, 0);
  const dMat = new StandardMaterial('ballDiscMat', scene);
  dMat.emissiveColor = new Color3(0.25, 0.55, 0.85);
  dMat.alpha = 0.22;
  dMat.disableLighting = true;
  groundDisc.material = dMat;

  // Cryo-Freeze ice crystal shell (hidden unless frozen in Battle Mode)
  const iceShell = MeshBuilder.CreateSphere('ballIceShell', { diameter: BALL_RADIUS * 2.38, segments: 6 }, scene);
  iceShell.parent = mesh;
  const iceMat = new StandardMaterial('ballIceMat', scene);
  iceMat.diffuseColor = new Color3(0.45, 0.92, 1.0);
  iceMat.emissiveColor = new Color3(0.18, 0.65, 0.95);
  iceMat.alpha = 0.58;
  iceShell.material = iceMat;
  iceShell.isVisible = false;

  // Trail spheres for high-speed shots
  const trailNodes = [];
  const trailMat = new StandardMaterial('ballTrailMat', scene);
  trailMat.emissiveColor = new Color3(0.4, 0.85, 1.0);
  trailMat.alpha = 0.35;
  trailMat.disableLighting = true;
  for (let i = 0; i < 8; i++) {
    const tSphere = MeshBuilder.CreateSphere(`ballTrail_${i}`, { diameter: BALL_RADIUS * (1.25 - i * 0.12), segments: 8 }, scene);
    tSphere.material = trailMat;
    tSphere.isVisible = false;
    trailNodes.push({ mesh: tSphere, pos: new Vector3(0, BALL_RADIUS, 0) });
  }

  let aggregate = null;
  if (physics?.ok) {
    aggregate = new PhysicsAggregate(mesh, PhysicsShapeType.SPHERE, {
      mass: 30,
      restitution: 0.72,
      friction: 0.34,
    }, scene);
    if (aggregate.shape) {
      aggregate.shape.material = {
        friction: 0.34,
        staticFriction: 0.34,
        restitution: 0.72,
        frictionCombine: 3, // ARITHMETIC_MEAN: spins naturally on wall/floor contact
        restitutionCombine: 2, // MAXIMUM: crisp rebounds off stadium walls, floor & goalposts
      };
    }
    aggregate.body.setLinearDamping(0.09);
    aggregate.body.setAngularDamping(0.22);
    aggregate.body.setGravityFactor(0.84);
    aggregate.body.setCollisionCallbackEnabled(true);
  }

  const state = {
    mesh,
    aggregate,
    iceShell,
    mass: 30,
    pos: new Vector3(0, BALL_RADIUS + 0.05, 0),
    vel: new Vector3(0, 0, 0),
    angVel: new Vector3(0, 0, 0),
    speed: 0,
    lastTouchCar: null,
    lastTouchTeam: -1,
    prevTouchCar: null,
    prevTouchTeam: -1,
    frozenTimer: 0,
    spikedToCar: null,
    touchedGroundAtZero: false,
    visible: true,
    trailTimer: 0,
    reset(pos = new Vector3(0, BALL_RADIUS + 0.06, 0)) {
      this.frozenTimer = 0;
      this.spikedToCar = null;
      this.iceShell.isVisible = false;
      this.lastTouchCar = null;
      this.lastTouchTeam = -1;
      this.prevTouchCar = null;
      this.prevTouchTeam = -1;
      this.touchedGroundAtZero = false;
      this.visible = true;
      mesh.setEnabled(true);
      groundRing.setEnabled(true);
      groundDisc.setEnabled(true);
      if (aggregate?.body) {
        aggregate.body.setGravityFactor(0.84);
        teleportBody(physics.plugin, aggregate, pos, Quaternion.Identity(), Vector3.Zero(), Vector3.Zero());
      } else {
        mesh.position.copyFrom(pos);
      }
      this.pos.copyFrom(pos);
      this.vel.set(0, 0, 0);
      this.angVel.set(0, 0, 0);
      this.speed = 0;
      setTeamTint(-1);
      for (const t of trailNodes) t.mesh.isVisible = false;
    },
    setVisible(v) {
      this.visible = v;
      mesh.setEnabled(v);
      groundRing.setEnabled(v);
      groundDisc.setEnabled(v);
      if (!v) for (const t of trailNodes) t.mesh.isVisible = false;
    },
    freeze(duration = 3.5) {
      this.frozenTimer = duration;
      this.spikedToCar = null;
      this.iceShell.isVisible = true;
      if (aggregate?.body) {
        aggregate.body.setGravityFactor(0);
        aggregate.body.setLinearVelocity(Vector3.Zero());
        aggregate.body.setAngularVelocity(Vector3.Zero());
      }
      this.vel.set(0, 0, 0);
      this.angVel.set(0, 0, 0);
      this.speed = 0;
    },
    unfreeze() {
      if (this.frozenTimer <= 0 && !this.iceShell.isVisible) return;
      this.frozenTimer = 0;
      this.iceShell.isVisible = false;
      if (aggregate?.body) {
        aggregate.body.setGravityFactor(0.84);
      }
    },
    recordTouch(car) {
      if (!car) return;
      if (this.lastTouchCar && this.lastTouchCar !== car && this.lastTouchCar.team === car.team) {
        this.prevTouchCar = this.lastTouchCar;
        this.prevTouchTeam = this.lastTouchTeam;
      }
      this.lastTouchCar = car;
      this.lastTouchTeam = car.team;
      setTeamTint(car.team);
    },
    syncFromPhysics(dt) {
      if (!this.visible) return;
      if (this.frozenTimer > 0) {
        this.frozenTimer -= dt;
        if (aggregate?.body) {
          aggregate.body.setLinearVelocity(Vector3.Zero());
          aggregate.body.setAngularVelocity(Vector3.Zero());
        }
        if (this.frozenTimer <= 0) {
          this.unfreeze();
        }
      }

      if (aggregate?.body) {
        this.pos.copyFrom(mesh.position);
        aggregate.body.getLinearVelocityToRef(this.vel);
        aggregate.body.getAngularVelocityToRef(this.angVel);
        // Clamp extreme physics linear & angular velocity
        const sp = this.vel.length();
        if (sp > 76) {
          this.vel.scaleInPlace(76 / sp);
          aggregate.body.setLinearVelocity(this.vel);
        }
        const asp = this.angVel.length();
        if (asp > 32) {
          this.angVel.scaleInPlace(32 / asp);
          aggregate.body.setAngularVelocity(this.angVel);
        }
        this.speed = this.vel.length();

        // Magnus aerodynamic curve from ball spin in flight
        if (!this.spikedToCar && this.frozenTimer <= 0 && this.speed > 8.0 && this.angVel.lengthSquared() > 1.5) {
          const magnus = Vector3.Cross(this.angVel, this.vel).scale(0.018);
          const mLen = magnus.length();
          if (mLen > 8.5) magnus.scaleInPlace(8.5 / mLen);
          applyBodyImpulse(aggregate.body, magnus.scale(this.mass * dt), this.pos);
        }

        // Safety keep-inside-stadium guard
        if (this.pos.y < BALL_RADIUS - 0.4 || this.pos.y > ARENA.H + 3 || Math.abs(this.pos.x) > ARENA.HX + 3 || Math.abs(this.pos.z) > ARENA.HZ + ARENA.GOAL_DEPTH + 3) {
          const clamped = new Vector3(
            Math.max(-ARENA.HX + BALL_RADIUS, Math.min(ARENA.HX - BALL_RADIUS, this.pos.x)),
            Math.max(BALL_RADIUS, Math.min(ARENA.H - BALL_RADIUS, this.pos.y)),
            Math.max(-ARENA.HZ - ARENA.GOAL_DEPTH + 0.5, Math.min(ARENA.HZ + ARENA.GOAL_DEPTH - 0.5, this.pos.z)),
          );
          teleportBody(physics.plugin, aggregate, clamped, mesh.rotationQuaternion || Quaternion.Identity(), this.vel, null);
          this.pos.copyFrom(clamped);
        }
      }

      // Update ground reticle
      groundRing.position.set(this.pos.x, 0.05, this.pos.z);
      groundDisc.position.set(this.pos.x, 0.04, this.pos.z);
      const heightScale = Math.max(0.45, 1.0 - (this.pos.y - BALL_RADIUS) / (ARENA.H + 8));
      groundRing.scaling.set(heightScale, 1, heightScale);
      groundDisc.scaling.set(heightScale, 1, heightScale);

      // Update supersonic ball trail
      if (this.speed > 24) {
        this.trailTimer += dt;
        if (this.trailTimer >= 0.02) {
          this.trailTimer = 0;
          for (let i = trailNodes.length - 1; i > 0; i--) {
            trailNodes[i].pos.copyFrom(trailNodes[i - 1].pos);
          }
          trailNodes[0].pos.copyFrom(this.pos);
        }
        for (let i = 0; i < trailNodes.length; i++) {
          trailNodes[i].mesh.position.copyFrom(trailNodes[i].pos);
          trailNodes[i].mesh.isVisible = true;
        }
      } else {
        for (const t of trailNodes) t.mesh.isVisible = false;
      }
    },
  };

  function setTeamTint(teamIdx) {
    if (teamIdx === 0) {
      ringMat.emissiveColor = new Color3(0.0, 0.9, 1.0);
      gMat.emissiveColor = new Color3(0.0, 0.85, 1.0);
      trailMat.emissiveColor = new Color3(0.0, 0.85, 1.0);
      mat.emissiveColor = new Color3(0.04, 0.22, 0.34);
    } else if (teamIdx === 1) {
      ringMat.emissiveColor = new Color3(1.0, 0.5, 0.08);
      gMat.emissiveColor = new Color3(1.0, 0.5, 0.08);
      trailMat.emissiveColor = new Color3(1.0, 0.5, 0.08);
      mat.emissiveColor = new Color3(0.32, 0.14, 0.03);
    } else {
      ringMat.emissiveColor = new Color3(0.75, 0.9, 1.0);
      gMat.emissiveColor = new Color3(0.75, 0.9, 1.0);
      trailMat.emissiveColor = new Color3(0.6, 0.85, 1.0);
      mat.emissiveColor = new Color3(0.08, 0.16, 0.28);
    }
  }

  return state;
}
