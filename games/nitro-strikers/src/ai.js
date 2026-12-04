import { Vector3 } from '../vendor/babylon.js';
import { ARENA } from './arena.js';

function signedAngle2D(ax, az, bx, bz) {
  const cross = ax * bz - az * bx;
  const dot = ax * bx + az * bz;
  return Math.atan2(cross, dot);
}

export function createBotController() {
  const stuckTimers = new Map();

  function assignTeamRoles(teamCars, ballPos, ownGoalZ) {
    const alive = teamCars.filter((c) => c.alive);
    if (!alive.length) return new Map();
    const roles = new Map();

    // Sort by weighted score (distance to ball + penalty for being on wrong side of ball)
    const scored = alive.map((c) => {
      const dist = Vector3.Distance(c.pos, ballPos);
      const wrongSide = (c.pos.z - ballPos.z) * Math.sign(ownGoalZ) < 0 ? 12 : 0;
      return { car: c, score: dist + wrongSide };
    }).sort((a, b) => a.score - b.score);

    roles.set(scored[0].car.id, 'striker');
    if (scored.length === 2) {
      roles.set(scored[1].car.id, 'goalie');
    } else if (scored.length >= 3) {
      roles.set(scored[scored.length - 1].car.id, 'goalie');
      for (let i = 1; i < scored.length - 1; i++) {
        roles.set(scored[i].car.id, 'support');
      }
    }
    return roles;
  }

  function decideBotInput(dt, car, role, ball, cars, arena, difficulty, mode) {
    const out = {
      throttle: 0,
      steer: 0,
      airPitch: 0,
      airRoll: 0,
      jumpHeld: false,
      jumpPressed: false,
      boost: false,
      drift: false,
      itemPressed: false,
    };
    if (!car.alive) return out;

    const skill = difficulty === 'rookie' ? 0.58 : difficulty === 'grand' ? 1.0 : 0.82;
    const ownGoalZ = car.team === 0 ? -ARENA.HZ : ARENA.HZ;
    const enemyGoalZ = -ownGoalZ;
    const enemyGoal = new Vector3(0, 2.2, enemyGoalZ);
    const ownGoal = new Vector3(0, 1.5, ownGoalZ + (car.team === 0 ? 3.5 : -3.5));

    // Predict ball forward briefly
    const lookT = difficulty === 'rookie' ? 0.18 : 0.42;
    const predBall = ball.pos.add(ball.vel.scale(lookT));
    predBall.x = Math.max(-ARENA.HX + 3, Math.min(ARENA.HX - 3, predBall.x));
    predBall.z = Math.max(-ARENA.HZ + 1, Math.min(ARENA.HZ - 1, predBall.z));
    predBall.y = Math.max(2.2, Math.min(ARENA.H - 3, predBall.y));

    let target = predBall.clone();
    const distToBall = Vector3.Distance(car.pos, ball.pos);

    // If carrying ball on Magno-Spikes, rush straight into enemy goal!
    if (ball.spikedToCar === car) {
      target.copyFrom(enemyGoal);
      out.boost = true;
    } else if (role === 'striker') {
      // Position behind ball along enemy goal attack line
      const bToEnemy = enemyGoal.subtract(predBall);
      bToEnemy.y = 0;
      if (bToEnemy.lengthSquared() < 0.1) bToEnemy.set(0, 0, Math.sign(enemyGoalZ));
      bToEnemy.normalize();

      const carToBallZ = predBall.z - car.pos.z;
      const attackingForward = carToBallZ * Math.sign(enemyGoalZ) > -1.0;

      if (distToBall < 11 && attackingForward) {
        // Commit through ball toward goal
        target = predBall.add(bToEnemy.scale(1.6));
      } else if (attackingForward) {
        target = predBall.subtract(bToEnemy.scale(4.2));
      } else {
        // Loop wide around ball so we never own-goal
        const sideOffset = car.pos.x >= predBall.x ? 11 : -11;
        target = new Vector3(
          Math.max(-ARENA.HX + 6, Math.min(ARENA.HX - 6, predBall.x + sideOffset)),
          1,
          predBall.z + Math.sign(ownGoalZ) * 14,
        );
      }
    } else if (role === 'goalie') {
      const ballThreatening = (ball.pos.z - ownGoalZ) * Math.sign(ownGoalZ) < 0 && Math.abs(ball.pos.z - ownGoalZ) < 38;
      if (ballThreatening && distToBall < 24) {
        // Clear ball out toward corner
        target = predBall.clone();
      } else {
        // Shadow between ball and own goal
        const gToB = predBall.subtract(ownGoal);
        gToB.y = 0;
        const gLen = gToB.length() || 1;
        target = ownGoal.add(gToB.scale(Math.min(12, gLen * 0.22) / gLen));
      }
    } else {
      // Support: grab nearby full boost if low, else hold midfield shadow
      let boostTarget = null;
      if (car.boost < 38) {
        let bestD = 32;
        for (const pad of arena.boostPads) {
          if (!pad.active || !pad.big) continue;
          const d = Math.hypot(pad.x - car.pos.x, pad.z - car.pos.z);
          if (d < bestD) {
            bestD = d;
            boostTarget = new Vector3(pad.x, 1, pad.z);
          }
        }
      }
      if (boostTarget) {
        target = boostTarget;
      } else {
        target = new Vector3(
          predBall.x > 0 ? -14 : 14,
          1,
          predBall.z * 0.55 + ownGoalZ * 0.35,
        );
      }
    }

    // Steering & Throttle toward target
    const toTarget = target.subtract(car.pos);
    const tx = toTarget.x;
    const tz = toTarget.z;
    const dist2D = Math.hypot(tx, tz) || 1;
    const dirX = tx / dist2D;
    const dirZ = tz / dist2D;

    // Angle between car forwardXZ and target direction (+ = right, - = left)
    const angErr = signedAngle2D(dirX, dirZ, car.forwardXZ.x, car.forwardXZ.z);

    if (car.grounded) {
      // Detect wall/post jam
      const st = (stuckTimers.get(car.id) || 0) + (car.speed < 2.2 ? dt : -dt * 2);
      const clampedStuck = Math.max(0, Math.min(2.5, st));
      stuckTimers.set(car.id, clampedStuck);

      if (clampedStuck > 1.0 && clampedStuck < 1.85) {
        out.throttle = -1.0;
        out.steer = angErr >= 0 ? -1 : 1;
      } else {
        const sharpTurn = Math.abs(angErr) > 1.15;
        out.steer = Math.max(-1, Math.min(1, angErr * 2.3));
        out.throttle = sharpTurn && dist2D < 16 ? 0.55 : 1.0;
        if (Math.abs(angErr) > 1.4 && car.speed > 10) out.drift = true;

        // Boost when aligned & skill permits
        const isKickoff = Math.abs(ball.pos.x) < 1 && Math.abs(ball.pos.z) < 1 && ball.speed < 1;
        if ((isKickoff || (Math.abs(angErr) < 0.28 && dist2D > 12)) && car.boost > 8 && Math.random() < skill) {
          out.boost = true;
        }

        // Jump for shots / aerials / kickoff flip
        if (role === 'striker' && Math.abs(angErr) < 0.32) {
          const wantKickoffFlip = isKickoff && distToBall < 14 && distToBall > 5.5 && skill > 0.65;
          const wantLowShot = distToBall < 7.0 && ball.pos.y > 2.2 && ball.pos.y < 5.2 && skill > 0.6;
          const wantAerial = distToBall < 19.0 && ball.pos.y >= 5.2 && ball.pos.y < 10.5 && car.boost > 35 && difficulty === 'grand';
          if (wantKickoffFlip || wantLowShot || wantAerial) {
            out.jumpPressed = true;
            out.jumpHeld = true;
          }
        }
      }
    } else {
      // Airborne: trigger dodge flip into ball or recover wheels down
      if (car.hasFlip && car.flipWindow > 0 && distToBall < 6.5 && Math.abs(angErr) < 0.45 && ball.pos.y < car.pos.y + 3.2 && skill > 0.6) {
        out.jumpPressed = true;
        out.airPitch = 1.0;
        out.steer = Math.max(-0.5, Math.min(0.5, angErr));
      } else if (ball.pos.y > 4.5 && role === 'striker' && car.boost > 18 && distToBall < 18 && difficulty !== 'rookie') {
        // Simple aerial pitch-up + boost toward elevated ball
        const pitchNeed = ball.pos.y > car.pos.y + 0.5 ? -0.75 : 0.4;
        out.airPitch = pitchNeed;
        out.steer = Math.max(-1, Math.min(1, angErr * 1.8));
        if (Math.abs(angErr) < 0.4) out.boost = true;
      } else {
        // Recover wheels-down upright
        const rollErr = car.right.y;
        const pitchErr = car.forward.y;
        out.airRoll = Math.max(-1, Math.min(1, -rollErr * 2.2));
        out.airPitch = Math.max(-1, Math.min(1, pitchErr * 1.8));
        out.steer = Math.max(-1, Math.min(1, angErr * 1.4));
      }
    }

    // Tactical Battle Mode Item Evaluation
    if (mode === 'battle' && car.battleItem && Math.random() < 0.28 * skill) {
      const gid = car.battleItem.id;
      const ballThreatOwn = (ball.pos.z - ownGoalZ) * Math.sign(ownGoalZ) < 0 && Math.abs(ball.pos.z - ownGoalZ) < 28;
      if (gid === 'freeze' && ballThreatOwn && ball.speed > 10) {
        out.itemPressed = true;
      } else if (gid === 'haymaker' && distToBall < 24 && (ball.pos.z - car.pos.z) * Math.sign(enemyGoalZ) > 0) {
        out.itemPressed = true;
      } else if (gid === 'grapple' && distToBall > 14 && distToBall < 42 && role === 'striker') {
        out.itemPressed = true;
      } else if (gid === 'plunger' && distToBall < 28 && (car.pos.z - ball.pos.z) * Math.sign(enemyGoalZ) > -4) {
        out.itemPressed = true;
      } else if ((gid === 'spikes' || gid === 'powerram') && distToBall < 15) {
        out.itemPressed = true;
      } else if ((gid === 'tornado' || gid === 'magnet') && distToBall < 20) {
        out.itemPressed = true;
      } else if (gid === 'boot' || gid === 'swap' || gid === 'overdrive') {
        out.itemPressed = true;
      }
    }

    return out;
  }

  return {
    assignTeamRoles,
    decideBotInput,
    clear() {
      stuckTimers.clear();
    },
  };
}
