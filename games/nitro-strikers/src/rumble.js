import { MeshBuilder, StandardMaterial, Color3, Vector3 } from '../vendor/babylon.js';
import { BALL_RADIUS } from './ball.js';
import { teleportBody, applyBodyImpulse, applyBodyAngularImpulse } from './physics.js';

export const BATTLE_GADGETS = [
  { id: 'haymaker', name: 'Haymaker', icon: '🥊', hint: 'Blast the ball', range: 28 },
  { id: 'grapple', name: 'Grapple Line', icon: '🪝', hint: 'Reel into ball', range: 46 },
  { id: 'plunger', name: 'Suction Plunger', icon: '🧲', hint: 'Yank ball to you', range: 32 },
  { id: 'spikes', name: 'Magno-Spikes', icon: '🦔', hint: 'Stick ball 6s', range: 999 },
  { id: 'powerram', name: 'Power Ram', icon: '⚡', hint: '1.75x Shot + Demo', range: 999 },
  { id: 'freeze', name: 'Cryo-Freeze', icon: '❄️', hint: 'Freeze ball 3.5s', range: 999 },
  { id: 'tornado', name: 'Vortex Tornado', icon: '🌪️', hint: 'Hoist ball & cars', range: 999 },
  { id: 'magnet', name: 'Gravity Magnet', icon: '🛸', hint: 'Pull ball 6.5s', range: 999 },
  { id: 'boot', name: 'Repulsor Boot', icon: '🥾', hint: 'Punt rival car', range: 32 },
  { id: 'swap', name: 'Phase Swap', icon: '✨', hint: 'Swap with rival', range: 52 },
  { id: 'overdrive', name: 'Turbo Overdrive', icon: '🔥', hint: 'Hack rival boost', range: 42 },
];

export function createBattleManager(scene, physics, audio, onToast) {
  const activeProjectiles = [];
  const activeBeams = [];

  // Shared materials
  const matGold = new StandardMaterial('rumbleGold', scene);
  matGold.emissiveColor = new Color3(1, 0.8, 0.15);
  matGold.diffuseColor = new Color3(1, 0.9, 0.3);

  const matCyan = new StandardMaterial('rumbleCyan', scene);
  matCyan.emissiveColor = new Color3(0.0, 0.9, 1.0);
  matCyan.alpha = 0.8;

  const matRed = new StandardMaterial('rumbleRed', scene);
  matRed.emissiveColor = new Color3(1.0, 0.25, 0.35);

  const matPurple = new StandardMaterial('rumblePurple', scene);
  matPurple.emissiveColor = new Color3(0.75, 0.3, 1.0);
  matPurple.alpha = 0.78;

  const matGreen = new StandardMaterial('rumbleGreen', scene);
  matGreen.emissiveColor = new Color3(0.25, 1.0, 0.55);
  matGreen.alpha = 0.65;

  function spawnBeamEffect(fromPos, toPos, mat, duration = 0.35, radius = 0.24) {
    const diff = toPos.subtract(fromPos);
    const len = diff.length();
    if (len < 0.2) return;
    const cyl = MeshBuilder.CreateCylinder('rBeam', { diameter: radius * 2, height: len, tessellation: 8 }, scene);
    cyl.material = mat;
    cyl.position = fromPos.add(diff.scale(0.5));
    const up = new Vector3(0, 1, 0);
    const dir = diff.scale(1 / len);
    const axis = Vector3.Cross(up, dir);
    if (axis.lengthSquared() > 1e-5) {
      axis.normalize();
      const angle = Math.acos(Math.max(-1, Math.min(1, Vector3.Dot(up, dir))));
      cyl.rotationQuaternion = fromPos.toQuaternion().constructor.RotationAxis(axis, angle);
    }
    activeBeams.push({ mesh: cyl, life: duration, maxLife: duration });
  }

  function spawnGloveOrBoot(kind, startPos, targetPos, mat) {
    const mesh = kind === 'glove'
      ? MeshBuilder.CreateSphere('rGlove', { diameter: 2.1, segments: 10 }, scene)
      : MeshBuilder.CreateBox('rBoot', { width: 1.5, height: 1.8, depth: 2.4 }, scene);
    mesh.material = mat;
    mesh.position.copyFrom(startPos);
    activeProjectiles.push({
      mesh,
      start: startPos.clone(),
      end: targetPos.clone(),
      life: 0.28,
      maxLife: 0.28,
    });
    spawnBeamEffect(startPos, targetPos, mat, 0.32, 0.16);
  }

  function findNearestRival(car, cars, maxRange, preferGoalThreat = true, ballPos = null) {
    let best = null;
    let bestScore = Infinity;
    for (const other of cars) {
      if (!other.alive || other.team === car.team) continue;
      const dist = Vector3.Distance(car.pos, other.pos);
      if (dist > maxRange) continue;
      let score = dist;
      if (preferGoalThreat && ballPos) {
        score += Vector3.Distance(other.pos, ballPos) * 0.65;
      }
      if (score < bestScore) {
        bestScore = score;
        best = other;
      }
    }
    return best;
  }

  // Ongoing continuous tether state (grapple / plunger)
  let activeGrapple = null; // { car, timer }
  let activePlunger = null; // { car, timer }

  function clearEffects() {
    activeGrapple = null;
    activePlunger = null;
    while (activeProjectiles.length) {
      const p = activeProjectiles.pop();
      p.mesh.dispose();
    }
    while (activeBeams.length) {
      const b = activeBeams.pop();
      b.mesh.dispose();
    }
  }

  function pickRandomGadget() {
    return BATTLE_GADGETS[Math.floor(Math.random() * BATTLE_GADGETS.length)];
  }

  function tryActivate(car, cars, ball, spawnExplosion) {
    if (!car.alive || !car.battleItem) return { activated: false, reason: 'none' };
    const gadget = car.battleItem;
    const distToBall = Vector3.Distance(car.pos, ball.pos);

    if (gadget.id === 'haymaker') {
      if (distToBall > gadget.range) return { activated: false, reason: 'range' };
      const dir = ball.pos.subtract(car.pos);
      dir.y += 1.4;
      if (dir.lengthSquared() < 1e-4) dir.set(0, 0.3, car.team === 0 ? 1 : -1);
      dir.normalize();
      ball.unfreeze();
      ball.spikedToCar = null;
      ball.recordTouch(car);
      const punchVel = dir.scale(48);
      const punchDelta = punchVel.subtract(ball.vel);
      if (ball.aggregate?.body) {
        applyBodyImpulse(ball.aggregate.body, punchDelta.scale(ball.mass), ball.pos);
        applyBodyAngularImpulse(ball.aggregate.body, Vector3.Cross(dir, Vector3.Up()).scale(140));
      }
      ball.vel.copyFrom(punchVel);
      spawnGloveOrBoot('glove', car.pos.add(car.up), ball.pos, matRed);
      audio?.playGadget('haymaker');
      if (car.isPlayer && onToast) onToast('HAYMAKER!', 'gold');
    } else if (gadget.id === 'grapple') {
      if (distToBall > gadget.range) return { activated: false, reason: 'range' };
      activeGrapple = { car, timer: 1.25 };
      audio?.playGadget('grapple');
      if (car.isPlayer && onToast) onToast('GRAPPLE LOCKED!', 'cobalt');
    } else if (gadget.id === 'plunger') {
      if (distToBall > gadget.range) return { activated: false, reason: 'range' };
      ball.unfreeze();
      ball.spikedToCar = null;
      activePlunger = { car, timer: 1.35 };
      audio?.playGadget('plunger');
      if (car.isPlayer && onToast) onToast('PLUNGER YANK!', 'solar');
    } else if (gadget.id === 'spikes') {
      car.spikesTimer = 6.0;
      audio?.playGadget('spikes');
      if (car.isPlayer && onToast) onToast('MAGNO-SPIKES READY!', 'gold');
    } else if (gadget.id === 'powerram') {
      car.powerRamTimer = 6.5;
      audio?.playGadget('powerram');
      if (car.isPlayer && onToast) onToast('POWER RAM OVERCHARGE!', 'gold');
    } else if (gadget.id === 'freeze') {
      ball.freeze(3.5);
      ball.recordTouch(car);
      audio?.playGadget('freeze');
      if (car.isPlayer && onToast) onToast('CRYO-FREEZE!', 'cobalt');
    } else if (gadget.id === 'tornado') {
      car.tornadoTimer = 6.5;
      audio?.playGadget('tornado');
      if (car.isPlayer && onToast) onToast('VORTEX TORNADO!', 'cobalt');
    } else if (gadget.id === 'magnet') {
      car.magnetTimer = 6.5;
      audio?.playGadget('magnet');
      if (car.isPlayer && onToast) onToast('GRAVITY MAGNET!', 'cobalt');
    } else if (gadget.id === 'boot') {
      const target = findNearestRival(car, cars, gadget.range, true, ball.pos);
      if (!target) return { activated: false, reason: 'range' };
      const kickDir = target.pos.subtract(car.pos);
      kickDir.y = 0;
      if (kickDir.lengthSquared() < 1e-4) kickDir.copyFrom(car.forwardXZ);
      kickDir.normalize();
      const puntVel = kickDir.scale(34).add(new Vector3(0, 22, 0));
      target.grounded = false;
      target.jumpGrace = 0.25;
      target.impactSpinTimer = 1.2;
      const puntDelta = puntVel.subtract(target.vel);
      if (target.aggregate?.body) {
        applyBodyImpulse(target.aggregate.body, puntDelta.scale(target.mass), target.pos);
        applyBodyAngularImpulse(
          target.aggregate.body,
          new Vector3((Math.random() - 0.5) * 650, 500, (Math.random() - 0.5) * 650),
        );
      }
      target.vel.copyFrom(puntVel);
      if (ball.spikedToCar === target) ball.spikedToCar = null;
      spawnGloveOrBoot('boot', car.pos.add(car.up), target.pos.add(new Vector3(0, 1, 0)), matGold);
      audio?.playGadget('boot');
      if (car.isPlayer && onToast) onToast(`BOOTED ${target.name}!`, 'gold');
    } else if (gadget.id === 'swap') {
      const target = findNearestRival(car, cars, gadget.range, true, ball.pos);
      if (!target) return { activated: false, reason: 'range' };
      const posA = car.pos.clone();
      const quatA = car.quat.clone();
      const velA = car.vel.clone();
      const posB = target.pos.clone();
      const quatB = target.quat.clone();
      const velB = target.vel.clone();

      car.pos.copyFrom(posB);
      car.quat.copyFrom(quatB);
      car.vel.copyFrom(velB);
      car.grounded = false;
      target.pos.copyFrom(posA);
      target.quat.copyFrom(quatA);
      target.vel.copyFrom(velA);
      target.grounded = false;
      if (ball.spikedToCar === target) ball.spikedToCar = null;

      if (car.aggregate?.body) teleportBody(physics.plugin, car.aggregate, posB, quatB, velB, Vector3.Zero());
      if (target.aggregate?.body) teleportBody(physics.plugin, target.aggregate, posA, quatA, velA, Vector3.Zero());

      spawnBeamEffect(posA, posA.add(new Vector3(0, 12, 0)), matPurple, 0.55, 1.3);
      spawnBeamEffect(posB, posB.add(new Vector3(0, 12, 0)), matPurple, 0.55, 1.3);
      if (spawnExplosion) {
        spawnExplosion(posA, new Color3(0.75, 0.3, 1.0), 10);
        spawnExplosion(posB, new Color3(0.75, 0.3, 1.0), 10);
      }
      audio?.playGadget('swap');
      if (car.isPlayer && onToast) onToast(`PHASE SWAPPED ${target.name}!`, 'gold');
    } else if (gadget.id === 'overdrive') {
      const target = findNearestRival(car, cars, gadget.range, true, ball.pos);
      if (!target) return { activated: false, reason: 'range' };
      target.overdriveTimer = 4.5;
      spawnBeamEffect(car.pos.add(car.up), target.pos.add(target.up), matPurple, 0.45, 0.25);
      audio?.playGadget('overdrive');
      if (car.isPlayer && onToast) onToast(`OVERDRIVING ${target.name}!`, 'solar');
    }

    car.battleItem = null;
    car.battleChargeTimer = 10.0;
    return { activated: true };
  }

  function update(dt, cars, ball, isPlaying) {
    // Update temporary beams & projectile meshes
    for (let i = activeProjectiles.length - 1; i >= 0; i--) {
      const p = activeProjectiles[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.dispose();
        activeProjectiles.splice(i, 1);
      } else {
        const u = 1 - p.life / p.maxLife;
        p.mesh.position = Vector3.Lerp(p.start, p.end, u);
      }
    }
    for (let i = activeBeams.length - 1; i >= 0; i--) {
      const b = activeBeams[i];
      b.life -= dt;
      if (b.life <= 0) {
        b.mesh.dispose();
        activeBeams.splice(i, 1);
      }
    }

    if (!isPlaying) return;

    // 10-second item recharge per living car
    for (const car of cars) {
      if (!car.alive) continue;
      if (!car.battleItem && car.spikesTimer <= 0 && car.powerRamTimer <= 0 && car.tornadoTimer <= 0 && car.magnetTimer <= 0) {
        car.battleChargeTimer -= dt;
        if (car.battleChargeTimer <= 0) {
          car.battleItem = pickRandomGadget();
          car.battleChargeTimer = 0;
          if (car.isPlayer) audio?.playGadget('ready');
        }
      }
    }

    // Active Grapple reel
    if (activeGrapple) {
      const { car } = activeGrapple;
      activeGrapple.timer -= dt;
      if (!car.alive || activeGrapple.timer <= 0) {
        activeGrapple = null;
      } else {
        const toBall = ball.pos.subtract(car.pos);
        const dist = toBall.length();
        if (dist < BALL_RADIUS + car.spec.hitRadius + 0.5) {
          // Impact hit!
          const dir = toBall.normalize();
          ball.unfreeze();
          ball.recordTouch(car);
          const hitVel = dir.scale(38).add(new Vector3(0, 6, 0));
          const hitDelta = hitVel.subtract(ball.vel);
          if (ball.aggregate?.body) {
            applyBodyImpulse(ball.aggregate.body, hitDelta.scale(ball.mass), ball.pos);
          }
          ball.vel.copyFrom(hitVel);
          activeGrapple = null;
        } else {
          const dir = toBall.scale(1 / (dist || 1));
          const reelVel = dir.scale(43);
          car.grounded = false;
          car.jumpGrace = 0.15;
          const reelDelta = reelVel.subtract(car.vel).scale(Math.min(1, 10 * dt));
          car.vel.addInPlace(reelDelta);
          if (car.aggregate?.body) {
            applyBodyImpulse(car.aggregate.body, reelDelta.scale(car.mass), car.pos);
          }
          spawnBeamEffect(car.pos.add(car.up.scale(0.6)), ball.pos, matCyan, 0.04, 0.12);
        }
      }
    }

    // Active Plunger pull
    if (activePlunger) {
      const { car } = activePlunger;
      activePlunger.timer -= dt;
      if (!car.alive || activePlunger.timer <= 0 || ball.spikedToCar) {
        activePlunger = null;
      } else {
        const toCar = car.pos.add(new Vector3(0, 1.5, 0)).subtract(ball.pos);
        const dist = toCar.length();
        if (dist > 0.5 && ball.aggregate?.body) {
          const pullDir = toCar.scale(1 / dist);
          const pullDelta = pullDir.scale(52 * dt);
          applyBodyImpulse(ball.aggregate.body, pullDelta.scale(ball.mass), ball.pos);
          ball.vel.addInPlace(pullDelta);
          ball.recordTouch(car);
        }
        spawnBeamEffect(car.pos.add(car.up.scale(0.5)), ball.pos, matRed, 0.04, 0.12);
      }
    }

    // Active Magno-Spikes carry
    if (ball.spikedToCar) {
      const carrier = ball.spikedToCar;
      if (!carrier.alive || carrier.spikesTimer <= 0 || ball.frozenTimer > 0) {
        if (ball.aggregate?.body) {
          ball.aggregate.body.setGravityFactor(0.84);
          ball.aggregate.body.setLinearVelocity(carrier.vel.scale(1.12).add(carrier.up.scale(5)));
        }
        ball.spikedToCar = null;
      } else {
        const anchor = carrier.pos.add(carrier.up.scale(2.55)).add(carrier.forward.scale(1.35));
        if (ball.aggregate?.body) {
          ball.aggregate.body.setGravityFactor(0);
          teleportBody(physics.plugin, ball.aggregate, anchor, ball.mesh.rotationQuaternion, carrier.vel, Vector3.Zero());
        }
        ball.pos.copyFrom(anchor);
        ball.vel.copyFrom(carrier.vel);
      }
    }

    // Active Gravity Magnets & Vortex Tornadoes
    for (const car of cars) {
      if (!car.alive) continue;

      if (car.magnetTimer > 0 && !ball.spikedToCar && ball.frozenTimer <= 0) {
        const toCar = car.pos.add(car.up.scale(1.8)).subtract(ball.pos);
        const dist = toCar.length();
        if (dist < 26 && dist > 1.2 && ball.aggregate?.body) {
          const pull = toCar.scale(1 / dist);
          const strength = (1 - dist / 26) * 44 + 18;
          const pullDelta = pull.scale(strength * dt);
          applyBodyImpulse(ball.aggregate.body, pullDelta.scale(ball.mass), ball.pos);
          ball.vel.addInPlace(pullDelta);
          ball.recordTouch(car);
          spawnBeamEffect(car.pos.add(car.up), ball.pos, matGreen, 0.04, 0.1);
        }
      }

      if (car.tornadoTimer > 0) {
        // Pull ball and rival cars within 14m into swirling funnel lift
        const dBall = Vector3.Distance(car.pos, ball.pos);
        if (dBall < 14.5 && !ball.spikedToCar && ball.frozenTimer <= 0 && ball.aggregate?.body) {
          const toCenter = car.pos.subtract(ball.pos);
          const horiz = new Vector3(toCenter.x, 0, toCenter.z);
          const hLen = horiz.length() || 1;
          const radial = horiz.scale(1 / hLen);
          const tangent = new Vector3(-radial.z, 0, radial.x);
          const force = radial.scale(22 * dt).add(tangent.scale(28 * dt)).add(new Vector3(0, 32 * dt, 0));
          applyBodyImpulse(ball.aggregate.body, force.scale(ball.mass), ball.pos);
          applyBodyAngularImpulse(ball.aggregate.body, new Vector3(0, 45 * dt, 0));
          ball.vel.addInPlace(force);
          ball.recordTouch(car);
        }
        for (const other of cars) {
          if (!other.alive || other === car || other.team === car.team) continue;
          const dCar = Vector3.Distance(car.pos, other.pos);
          if (dCar < 13.5 && other.aggregate?.body) {
            const toCenter = car.pos.subtract(other.pos);
            const horiz = new Vector3(toCenter.x, 0, toCenter.z);
            const hLen = horiz.length() || 1;
            const radial = horiz.scale(1 / hLen);
            const tangent = new Vector3(-radial.z, 0, radial.x);
            other.grounded = false;
            other.jumpGrace = 0.15;
            other.impactSpinTimer = 0.5;
            const carDelta = radial.scale(18 * dt).add(tangent.scale(22 * dt)).add(new Vector3(0, 26 * dt, 0));
            applyBodyImpulse(other.aggregate.body, carDelta.scale(other.mass), other.pos);
            applyBodyAngularImpulse(other.aggregate.body, new Vector3(0, 120 * dt, 0));
            other.vel.addInPlace(carDelta);
          }
        }
      }
    }
  }

  return {
    update,
    tryActivate,
    clearEffects,
  };
}
