import { UniversalCamera, Vector3 } from '../vendor/babylon.js';
import { ARENA } from './arena.js';

export function createArenaCamera(scene) {
  const camera = new UniversalCamera('arenaCam', new Vector3(0, 8, -42), scene);
  camera.minZ = 0.4;
  camera.maxZ = 340;
  camera.fov = 0.96;

  let ballCam = true;
  let shakeTrauma = 0;
  let smoothPos = new Vector3(0, 8, -42);
  let smoothTarget = new Vector3(0, 2, 0);
  let lastCarFwd = new Vector3(0, 0, 1);

  return {
    camera,
    isBallCam: () => ballCam,
    setBallCam(v) {
      ballCam = !!v;
    },
    toggleBallCam() {
      ballCam = !ballCam;
      return ballCam;
    },
    addShake(amount) {
      shakeTrauma = Math.min(1.0, shakeTrauma + amount);
    },
    snapTo(car, ballPos) {
      if (!car) return;
      const cPos = car.pos;
      let backDir;
      if (ballCam && ballPos) {
        const toBall = ballPos.subtract(cPos);
        toBall.y = 0;
        if (toBall.lengthSquared() > 0.25) toBall.normalize();
        else toBall.copyFrom(car.forwardXZ);
        backDir = toBall.scale(-1);
      } else {
        backDir = car.forwardXZ.scale(-1);
      }
      smoothPos = cPos.add(backDir.scale(9.5)).add(new Vector3(0, 3.3, 0));
      smoothTarget = ballCam && ballPos ? Vector3.Lerp(cPos, ballPos, 0.52) : cPos.add(car.forwardXZ.scale(10)).add(new Vector3(0, 1.2, 0));
      camera.position.copyFrom(smoothPos);
      camera.setTarget(smoothTarget);
    },
    updateOrbitLobby(t) {
      const r = 46;
      const a = t * 0.22;
      camera.position.set(Math.sin(a) * r, 15 + Math.sin(t * 0.4) * 2.5, Math.cos(a) * r);
      camera.setTarget(new Vector3(0, 3.2, 0));
      camera.fov = 0.92;
    },
    update(dt, car, ballPos, overrideTarget = null) {
      if (!car) return;
      const cPos = car.pos;
      shakeTrauma = Math.max(0, shakeTrauma - dt * 1.9);

      // Update fallback horizontal forward vector (never whip 180 deg when reversing)
      if (car.speed > 3.0) {
        const horizVel = new Vector3(car.vel.x, 0, car.vel.z);
        if (horizVel.lengthSquared() > 1.5) {
          horizVel.normalize();
          if (Vector3.Dot(horizVel, car.forwardXZ) > 0.25) {
            lastCarFwd = Vector3.Lerp(lastCarFwd, horizVel, Math.min(1, dt * 8)).normalize();
          } else {
            lastCarFwd = Vector3.Lerp(lastCarFwd, car.forwardXZ, Math.min(1, dt * 8)).normalize();
          }
        }
      } else {
        lastCarFwd = Vector3.Lerp(lastCarFwd, car.forwardXZ, Math.min(1, dt * 8)).normalize();
      }

      const aspect = camera.getEngine()?.getAspectRatio?.(camera) || 1.6;
      const portraitFactor = aspect < 0.85 ? (0.85 - aspect) : 0;
      const portraitFovBonus = Math.min(0.28, portraitFactor * 0.55);
      const portraitDistBonus = Math.min(2.2, portraitFactor * 4.5);
      const portraitHeightBonus = Math.min(0.55, portraitFactor * 1.1);

      let desiredPos;
      let desiredTarget;

      if (overrideTarget) {
        desiredPos = overrideTarget.pos;
        desiredTarget = overrideTarget.look;
      } else if (ballCam && ballPos) {
        const toBall = ballPos.subtract(cPos);
        const horiz = new Vector3(toBall.x, 0, toBall.z);
        const hLen = horiz.length();
        const dirXZ = hLen > 0.8 ? horiz.scale(1 / hLen) : lastCarFwd;

        // Avoid overhead camera gimbal flip when ball is straight above the car
        const vertRatio = Math.min(1.0, Math.max(0.0, toBall.y / 14.0));
        const camDist = 9.4 + vertRatio * 2.0 + portraitDistBonus;
        const camHeight = 3.1 + vertRatio * 1.1 + portraitHeightBonus;

        desiredPos = cPos.subtract(dirXZ.scale(camDist)).add(new Vector3(0, camHeight, 0));
        desiredTarget = cPos.add(toBall.scale(0.58)).add(new Vector3(0, 1.15, 0));
      } else {
        desiredPos = cPos.subtract(lastCarFwd.scale(9.0 + portraitDistBonus)).add(new Vector3(0, 3.15 + portraitHeightBonus, 0));
        desiredTarget = cPos.add(lastCarFwd.scale(10.5)).add(new Vector3(0, 1.35, 0));
      }

      // Clamp camera inside outer translucent arena shell so camera never gets clipped by floor/ceiling
      desiredPos.x = Math.max(-ARENA.HX + 0.6, Math.min(ARENA.HX - 0.6, desiredPos.x));
      desiredPos.z = Math.max(-ARENA.HZ - 5.5, Math.min(ARENA.HZ + 5.5, desiredPos.z));
      desiredPos.y = Math.max(1.15, Math.min(ARENA.H - 0.9, desiredPos.y));

      const lerpAlpha = 1 - Math.exp(-13.5 * dt);
      const targetAlpha = 1 - Math.exp(-16.0 * dt);
      smoothPos = Vector3.Lerp(smoothPos, desiredPos, lerpAlpha);
      smoothTarget = Vector3.Lerp(smoothTarget, desiredTarget, targetAlpha);

      camera.position.copyFrom(smoothPos);
      if (shakeTrauma > 0.005) {
        const mag = shakeTrauma * shakeTrauma * 0.85;
        camera.position.x += (Math.random() - 0.5) * mag;
        camera.position.y += (Math.random() - 0.5) * mag;
        camera.position.z += (Math.random() - 0.5) * mag;
      }
      camera.setTarget(smoothTarget);

      // Subtle dynamic FOV kick at supersonic speed (+ wider framing in portrait)
      const speedRatio = Math.max(0, Math.min(1, (car.speed - 24) / 22));
      const targetFov = 0.95 + portraitFovBonus + speedRatio * 0.12 + (car.boosting ? 0.025 : 0);
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8);
    },
  };
}
