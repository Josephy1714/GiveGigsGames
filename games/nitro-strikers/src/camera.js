import { UniversalCamera, Vector3 } from '../vendor/babylon.js';
import { ARENA } from './arena.js';

export function createArenaCamera(scene) {
  const camera = new UniversalCamera('arenaCam', new Vector3(0, 8, -42), scene);
  camera.minZ = 0.4;
  camera.maxZ = 460;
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
      const backDir = car.forwardXZ.scale(-1);
      smoothPos = cPos.add(backDir.scale(9.5)).add(new Vector3(0, 3.3, 0));
      smoothTarget = ballCam && ballPos ? Vector3.Lerp(cPos, ballPos, 0.42) : cPos.add(car.forwardXZ.scale(10)).add(new Vector3(0, 1.2, 0));
      camera.position.copyFrom(smoothPos);
      camera.setTarget(smoothTarget);
    },
    updateOrbitLobby(t) {
      const r = 62;
      const a = t * 0.22;
      camera.position.set(Math.sin(a) * r, 20 + Math.sin(t * 0.4) * 2.5, Math.cos(a) * r);
      camera.setTarget(new Vector3(0, 3.2, 0));
      camera.fov = 0.92;
    },
    update(dt, car, ballPos, overrideTarget = null) {
      if (!car) return;
      const cPos = car.pos;
      shakeTrauma = Math.max(0, shakeTrauma - dt * 1.9);

      // Track the chassis heading, not its momentum, so bumps and ball hits
      // cannot pull the follow camera around to the side of the car.
      lastCarFwd = Vector3.Lerp(lastCarFwd, car.forwardXZ, Math.min(1, dt * 9.5)).normalize();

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
      } else {
        // Keep the camera behind the car in both modes. Ball Cam changes the look
        // target only; using the ball direction for the camera offset can orbit
        // the camera around the car as soon as a hit sends the ball away.
        const camForward = lastCarFwd;
        desiredPos = cPos.subtract(camForward.scale(9.2 + portraitDistBonus)).add(new Vector3(0, 3.05 + portraitHeightBonus, 0));
        if (ballCam && ballPos) {
          const toBall = ballPos.subtract(cPos);
          const vertRatio = Math.min(1.0, Math.max(0.0, toBall.y / 14.0));
          desiredTarget = cPos.add(toBall.scale(0.62)).add(new Vector3(0, 1.05 + vertRatio * 0.28, 0));
        } else {
          desiredTarget = cPos.add(camForward.scale(11.2)).add(new Vector3(0, 1.28, 0));
        }
      }

      // Clamp camera inside outer translucent arena shell so camera never gets clipped by floor/ceiling
      desiredPos.x = Math.max(-ARENA.HX + 0.6, Math.min(ARENA.HX - 0.6, desiredPos.x));
      desiredPos.z = Math.max(-ARENA.HZ - ARENA.GOAL_DEPTH + 1.2, Math.min(ARENA.HZ + ARENA.GOAL_DEPTH - 1.2, desiredPos.z));
      desiredPos.y = Math.max(1.15, Math.min(ARENA.H - 0.9, desiredPos.y));

      const lerpAlpha = 1 - Math.exp(-12.2 * dt);
      const targetAlpha = 1 - Math.exp(-14.4 * dt);
      smoothPos = Vector3.Lerp(smoothPos, desiredPos, lerpAlpha);
      smoothTarget = Vector3.Lerp(smoothTarget, desiredTarget, targetAlpha);

      camera.position.copyFrom(smoothPos);
      if (shakeTrauma > 0.005) {
        const mag = shakeTrauma * shakeTrauma * 0.16;
        camera.position.x += (Math.random() - 0.5) * mag;
        camera.position.y += (Math.random() - 0.5) * mag;
        camera.position.z += (Math.random() - 0.5) * mag;
      }
      camera.setTarget(smoothTarget);

      // Subtle dynamic FOV kick at supersonic speed (+ wider framing in portrait)
      const speedRatio = Math.max(0, Math.min(1, (car.speed - 18) / 16));
      const targetFov = 0.95 + portraitFovBonus + speedRatio * 0.08 + (car.boosting ? 0.018 : 0);
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
    },
  };
}
