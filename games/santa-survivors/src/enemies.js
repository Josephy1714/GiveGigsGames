import { Vector3, Color3 } from '../vendor/babylon.js';
import { createEnemyMesh } from './characters.js';

let nextId = 1;

const MAX_ENEMIES = (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) ? 72 : 140;

const TYPES = [
  { id: 'coal', name: 'Lump of Coal', hp: 28, speed: 5.2, damage: 8, xp: 4, weight: 1 },
  { id: 'grinch', name: 'Naughty Grinchling', hp: 40, speed: 6.1, damage: 10, xp: 6, weight: 0.55 },
  { id: 'iceimp', name: 'Frost Imp', hp: 22, speed: 7.0, damage: 7, xp: 5, weight: 0.7 },
  { id: 'nutcracker', name: 'Rogue Nutcracker', hp: 70, speed: 3.8, damage: 16, xp: 12, weight: 0.25 },
];

const BOSSES = [
  { id: 'nutcracker', hp: 780, speed: 2.8, damage: 26, xp: 95, scale: 3.0, title: 'KING CRACKLE' },
  { id: 'grinch', hp: 640, speed: 3.8, damage: 22, xp: 85, scale: 2.75, title: 'THE GRINCH' },
  { id: 'iceimp', hp: 580, speed: 5.0, damage: 20, xp: 80, scale: 2.85, title: 'JACK FROST' },
];

export function createEnemySystem(scene, heightAt) {
  const enemies = [];
  const gems = [];
  let spawnAcc = 0;
  let elapsed = 0;
  let lastRingSwarmSec = -1;
  let lastFunnelSec = -1;
  let lastBossMinute = -1;

  function pickType(difficulty) {
    const bag = [];
    for (const t of TYPES) {
      let w = t.weight;
      if (t.id === 'nutcracker') w *= 0.4 + difficulty * 0.4;
      if (t.id === 'grinch') w *= 0.6 + difficulty * 0.3;
      bag.push({ t, w });
    }
    const sum = bag.reduce((a, b) => a + b.w, 0);
    let r = Math.random() * sum;
    for (const b of bag) {
      r -= b.w;
      if (r <= 0) return b.t;
    }
    return TYPES[0];
  }

  function pushEnemy(x, z, type, difficulty, elite = false, boss = null, nearY = 40) {
    if (enemies.length >= MAX_ENEMIES) return null;
    const mesh = createEnemyMesh(scene, type.id || type);
    const y = heightAt(x, z, nearY + 2);
    mesh.root.position.set(x, y, z);
    const scale = boss?.scale || (elite ? 1.45 : 1);
    mesh.root.scaling.setAll(scale);
    const bossHpMul = boss ? 1.65 + difficulty * 0.42 : 1;
    const hpMul = (1 + difficulty * 0.55) * (elite ? 2.4 : 1) * bossHpMul;
    const baseHp = boss?.hp || type.hp;
    const baseSpd = boss?.speed || type.speed;
    const baseDmg = boss?.damage || type.damage;
    const baseXp = boss?.xp || type.xp * (elite ? 3 : 1);
    const enemy = {
      id: nextId++,
      type: type.id || type,
      mesh,
      pos: mesh.root.position,
      vel: new Vector3(0, 0, 0),
      hp: baseHp * hpMul,
      maxHp: baseHp * hpMul,
      speed: baseSpd * (0.9 + Math.random() * 0.25),
      damage: baseDmg * (1 + difficulty * 0.28) * (elite ? 1.4 : 1) * (boss ? 1.15 : 1),
      xp: Math.floor(baseXp * (1 + difficulty * 0.22)),
      hitFlash: 0,
      slow: 0,
      charm: 0,
      touchCd: 0,
      elite: !!elite,
      boss: boss ? boss.title : null,
      strafeSign: Math.random() < 0.5 ? -1 : 1,
      dashCd: 1.2 + Math.random() * 2.4,
      dashTime: 0,
      slamState: 'idle',
      slamWindup: 0,
      slamCharge: 0,
      slamCooldown: 0.8 + Math.random() * 1.6,
      slamCd: 3 + Math.random() * 2,
      slamActive: 0,
      slamPulse: 0,
    };
    enemies.push(enemy);
    return enemy;
  }

  function spawnAround(playerPos, count, difficulty) {
    for (let i = 0; i < count; i++) {
      if (enemies.length >= MAX_ENEMIES) break;
      const ang = Math.random() * Math.PI * 2;
      const dist = 18 + Math.random() * 10;
      const x = playerPos.x + Math.cos(ang) * dist;
      const z = playerPos.z + Math.sin(ang) * dist;
      const type = pickType(difficulty);
      const elite = Math.random() < 0.06 + difficulty * 0.015;
      pushEnemy(x, z, type, difficulty, elite, null, playerPos.y);
    }
  }

  function spawnRingSwarm(playerPos, count, difficulty) {
    const radius = 20 + Math.random() * 5;
    const slots = Math.min(count, MAX_ENEMIES - enemies.length);
    for (let i = 0; i < slots; i++) {
      const ang = (i / slots) * Math.PI * 2 + Math.random() * 0.15;
      const jitter = (Math.random() - 0.5) * 1.8;
      const x = playerPos.x + Math.cos(ang) * (radius + jitter);
      const z = playerPos.z + Math.sin(ang) * (radius + jitter);
      const type = pickType(difficulty);
      const elite = Math.random() < 0.12 + difficulty * 0.02;
      pushEnemy(x, z, type, difficulty, elite, null, playerPos.y);
    }
  }

  function spawnFunnelWave(playerPos, difficulty) {
    const edges = ['north', 'south', 'east', 'west'];
    const edge = edges[Math.floor(Math.random() * edges.length)];
    const spread = 10 + difficulty * 2.2;
    const far = 26 + Math.random() * 10;
    const count = Math.min(10 + Math.floor(difficulty * 3.5), MAX_ENEMIES - enemies.length);

    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) - 0.5 : 0;
      let x = playerPos.x;
      let z = playerPos.z;
      if (edge === 'north') {
        x += t * spread;
        z += far;
      } else if (edge === 'south') {
        x += t * spread;
        z -= far;
      } else if (edge === 'east') {
        x += far;
        z += t * spread;
      } else {
        x -= far;
        z += t * spread;
      }
      const type = pickType(difficulty);
      const elite = Math.random() < 0.08 + difficulty * 0.012;
      pushEnemy(x, z, type, difficulty, elite, null, playerPos.y);
    }
  }

  function spawnBoss(playerPos, difficulty) {
    const boss = BOSSES[Math.floor(Math.random() * BOSSES.length)];
    const ang = Math.random() * Math.PI * 2;
    const x = playerPos.x + Math.cos(ang) * 24;
    const z = playerPos.z + Math.sin(ang) * 24;
    return pushEnemy(
      x,
      z,
      { id: boss.id, hp: boss.hp, speed: boss.speed, damage: boss.damage, xp: boss.xp },
      difficulty,
      false,
      boss,
      playerPos.y,
    );
  }

  function tickTypeAi(e, dt, dir, dist, spd) {
    let moveDir = dir;
    let speedMul = 1;

    if (e.type === 'iceimp') {
      const perp = new Vector3(-dir.z, 0, dir.x).scale(e.strafeSign);
      const strafe = 0.52 + Math.sin(elapsed * 2.1 + e.id) * 0.12;
      moveDir = dir.add(perp.scale(strafe)).normalize();
    }

    if (e.type === 'nutcracker') {
      e.slamCooldown -= dt;
      if (e.slamState === 'windup') {
        speedMul = 0.12;
        e.slamWindup -= dt;
        if (e.slamWindup <= 0) {
          e.slamState = 'charge';
          e.slamCharge = 0.38;
        }
      } else if (e.slamState === 'charge') {
        speedMul = 3.1;
        e.slamCharge -= dt;
        if (e.slamCharge <= 0) {
          e.slamState = 'idle';
          e.slamCooldown = 2.0 + Math.random() * 1.8;
        }
      } else if (e.slamCooldown <= 0 && dist > 2.2 && dist < 11) {
        e.slamState = 'windup';
        e.slamWindup = 0.42;
      } else {
        speedMul = 0.68;
      }
    }

    if (e.elite && !e.boss) {
      e.dashCd -= dt;
      if (e.dashTime > 0) {
        e.dashTime -= dt;
        speedMul *= 2.75;
      } else if (e.dashCd <= 0 && dist > 2.8 && dist < 20) {
        e.dashCd = 2.2 + Math.random() * 2.6;
        e.dashTime = 0.32;
      }
    }

    const finalSpd = spd * speedMul;
    e.vel.x += moveDir.x * finalSpd * dt * 8;
    e.vel.z += moveDir.z * finalSpd * dt * 8;
    return { moveDir, speedMul };
  }

  return {
    enemies,
    gems,
    update(dt, player, onKill) {
      elapsed += dt;
      const difficulty = Math.min(8, elapsed / 45);
      spawnAcc += dt;
      const spawnEvery = Math.max(0.28, 1.05 - difficulty * 0.12);
      if (spawnAcc >= spawnEvery) {
        spawnAcc = 0;
        const burst = 3 + Math.floor(difficulty * 1.8) + (Math.random() < 0.35 ? 3 : 0);
        spawnAround(player.position, burst, difficulty);
      }

      const sec = Math.floor(elapsed);
      if (sec > 0 && sec % 30 === 0 && sec !== lastRingSwarmSec) {
        lastRingSwarmSec = sec;
        spawnRingSwarm(player.position, 14 + Math.floor(difficulty * 5), difficulty);
      }
      if (sec > 0 && sec % 45 === 0 && sec !== lastFunnelSec) {
        lastFunnelSec = sec;
        spawnFunnelWave(player.position, difficulty);
      }

      const minute = Math.floor(elapsed / 60);
      if (minute > 0 && minute !== lastBossMinute) {
        lastBossMinute = minute;
        spawnBoss(player.position, difficulty);
      }

      let contactDamage = 0;
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        e.hitFlash = Math.max(0, e.hitFlash - dt);
        e.slow = Math.max(0, e.slow - dt * 0.5);
        e.charm = Math.max(0, e.charm - dt);
        e.touchCd = Math.max(0, e.touchCd - dt);

        if (e.hp <= 0) {
          onKill?.(e);
          e.mesh.dispose();
          enemies.splice(i, 1);
          continue;
        }

        if (e.charm > 0) {
          e.mesh.animate(dt, 0.2);
          continue;
        }

        const toPlayer = player.position.subtract(e.pos);
        toPlayer.y = 0;
        const dist = toPlayer.length() || 1;
        const dir = toPlayer.scale(1 / dist);
        const spd = e.speed * (1 - Math.min(0.7, e.slow)) * (e.hitFlash > 0 ? 0.5 : 1);

        if (e.boss) {
          e.slamCd -= dt;
          if (e.slamActive > 0) {
            e.slamActive -= dt;
            e.slamPulse -= dt;
            e.vel.x *= 0.82;
            e.vel.z *= 0.82;
            if (e.slamPulse <= 0) {
              e.slamPulse = 0.18;
              if (dist < 6.2) contactDamage += e.damage * 0.95;
              if (dist < 4.0 && e.touchCd <= 0) {
                contactDamage += e.damage * 0.55;
                e.touchCd = 0.5;
              }
            }
          } else if (e.slamCd <= 0 && dist < 7) {
            e.slamCd = 4.2 + Math.random() * 2.4;
            e.slamActive = 0.62;
            e.slamPulse = 0;
          } else {
            tickTypeAi(e, dt, dir, dist, spd);
          }
        } else {
          tickTypeAi(e, dt, dir, dist, spd);
        }

        e.pos.x += e.vel.x * dt;
        e.pos.z += e.vel.z * dt;
        e.vel.x *= 0.9;
        e.vel.z *= 0.9;

        const probeY = Math.max(e.pos.y + 0.6, player.position.y + 1.5);
        e.pos.y = heightAt(e.pos.x, e.pos.z, probeY);
        e.mesh.root.rotation.y = Math.atan2(dir.x, dir.z);
        const animSpd = Math.sqrt(e.vel.x * e.vel.x + e.vel.z * e.vel.z) || spd * 0.3;
        e.mesh.animate(dt, animSpd, e.hp / e.maxHp);

        try {
          const body = e.mesh.root.getChildMeshes?.()[0];
          if (body?.material?.emissiveColor) {
            if (e.boss && e.slamActive > 0) {
              body.material.emissiveColor = new Color3(1, 0.45, 0.2);
            } else {
              body.material.emissiveColor = e.hitFlash > 0
                ? new Color3(1, 0.3, 0.2)
                : body.material.diffuseColor.scale(0.3);
            }
          }
        } catch { /* ignore */ }

        if (dist < 1.05 && e.touchCd <= 0 && !(e.boss && e.slamActive > 0.35)) {
          contactDamage += e.damage * 0.65;
          e.touchCd = 0.7;
        }
      }

      if (enemies.length > MAX_ENEMIES) {
        const overflow = enemies.splice(0, enemies.length - MAX_ENEMIES);
        overflow.forEach((en) => en.mesh.dispose());
      }

      return { contactDamage, difficulty, elapsed };
    },
    clear() {
      enemies.forEach((e) => e.mesh.dispose());
      enemies.length = 0;
      gems.forEach((g) => g.mesh.dispose());
      gems.length = 0;
      spawnAcc = 0;
      elapsed = 0;
      lastRingSwarmSec = -1;
      lastFunnelSec = -1;
      lastBossMinute = -1;
    },
    spawnBoss,
  };
}

export function createGemSystem(scene, MeshBuilder, StandardMaterial) {
  const gems = [];
  const cheerColors = ['#5cf2a0', '#e63946', '#f0d060', '#6ecbff'];
  const cheerMats = cheerColors.map((hex, i) => {
    const m = new StandardMaterial(`cheer${i}`, scene);
    m.diffuseColor = Color3.FromHexString(hex);
    m.emissiveColor = Color3.FromHexString(hex).scale(1.05);
    m.specularColor = new Color3(0.85, 1, 0.95);
    m.specularPower = 96;
    return m;
  });

  function spawn(pos, value) {
    const mesh = MeshBuilder.CreateSphere('cheer', { diameter: 0.42, segments: 8 }, scene);
    mesh.position = pos.clone();
    mesh.position.y += 0.55;
    mesh.material = cheerMats[Math.floor(Math.random() * cheerMats.length)];
    mesh.isPickable = false;
    const maxLife = 45;
    gems.push({
      mesh,
      value,
      life: maxLife,
      maxLife,
      bob: Math.random() * 10,
      baseDiam: 0.42,
    });
  }

  function update(dt, player, pickupRange, onPickup) {
    for (let i = gems.length - 1; i >= 0; i--) {
      const g = gems[i];
      g.life -= dt;
      g.bob += dt * 5;
      const urgency = 1 - Math.max(0, g.life / g.maxLife);
      const pulse = 1 + Math.sin(g.bob * 1.35) * (0.1 + urgency * 0.14);
      g.mesh.scaling.setAll(pulse);

      g.mesh.position.y += Math.sin(g.bob) * 0.0025;
      g.mesh.rotation.y += dt * (3 + urgency * 4);

      const to = player.position.subtract(g.mesh.position);
      const dist = to.length();
      const magnet = pickupRange + 3.2 + urgency * 9.5;
      if (dist < magnet && dist > 0.001) {
        const pull = Math.max(0.3, 1 - dist / magnet);
        const speed = 34 + urgency * 88;
        g.mesh.position.addInPlace(to.normalize().scale(speed * pull * dt));
      }
      if (dist < 1.15) {
        onPickup?.(g.value);
        g.mesh.dispose();
        gems.splice(i, 1);
        continue;
      }
      if (g.life <= 0) {
        g.mesh.dispose();
        gems.splice(i, 1);
      }
    }
  }

  function clear() {
    gems.forEach((g) => g.mesh.dispose());
    gems.length = 0;
  }

  return { spawn, update, clear, gems };
}