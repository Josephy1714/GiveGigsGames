import { Vector3, Color3 } from '../vendor/babylon.js';
import { createEnemyMesh } from './characters.js';

let nextId = 1;

const TYPES = [
  { id: 'coal', name: 'Lump of Coal', hp: 28, speed: 5.2, damage: 8, xp: 4, weight: 1 },
  { id: 'grinch', name: 'Naughty Grinchling', hp: 40, speed: 6.1, damage: 10, xp: 6, weight: 0.55 },
  { id: 'iceimp', name: 'Frost Imp', hp: 22, speed: 7.0, damage: 7, xp: 5, weight: 0.7 },
  { id: 'nutcracker', name: 'Rogue Nutcracker', hp: 70, speed: 3.8, damage: 16, xp: 12, weight: 0.25 },
];

const BOSSES = [
  { id: 'nutcracker', hp: 520, speed: 2.9, damage: 22, xp: 80, scale: 2.4, title: 'KING CRACKLE' },
  { id: 'grinch', hp: 420, speed: 4.0, damage: 18, xp: 70, scale: 2.1, title: 'THE GRINCH' },
  { id: 'iceimp', hp: 380, speed: 5.2, damage: 16, xp: 65, scale: 2.2, title: 'JACK FROST' },
];

export function createEnemySystem(scene, heightAt) {
  const enemies = [];
  const gems = [];
  let spawnAcc = 0;
  let elapsed = 0;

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
    const mesh = createEnemyMesh(scene, type.id || type);
    const y = heightAt(x, z, nearY + 2);
    mesh.root.position.set(x, y, z);
    const scale = boss?.scale || (elite ? 1.45 : 1);
    mesh.root.scaling.setAll(scale);
    const hpMul = (1 + difficulty * 0.55) * (elite ? 2.4 : 1) * (boss ? 1 : 1);
    const baseHp = boss?.hp || type.hp;
    const baseSpd = boss?.speed || type.speed;
    const baseDmg = boss?.damage || type.damage;
    const baseXp = boss?.xp || type.xp * (elite ? 3 : 1);
    enemies.push({
      id: nextId++,
      type: type.id || type,
      mesh,
      pos: mesh.root.position,
      vel: new Vector3(0, 0, 0),
      hp: baseHp * hpMul,
      maxHp: baseHp * hpMul,
      speed: baseSpd * (0.9 + Math.random() * 0.25),
      damage: baseDmg * (1 + difficulty * 0.25) * (elite ? 1.4 : 1),
      xp: Math.floor(baseXp * (1 + difficulty * 0.2)),
      hitFlash: 0,
      slow: 0,
      charm: 0,
      touchCd: 0,
      elite: !!elite,
      boss: boss ? boss.title : null,
    });
    return enemies[enemies.length - 1];
  }

  function spawnAround(playerPos, count, difficulty) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 12 + Math.random() * 10;
      const x = playerPos.x + Math.cos(ang) * dist;
      const z = playerPos.z + Math.sin(ang) * dist;
      const type = pickType(difficulty);
      const elite = Math.random() < 0.06 + difficulty * 0.015;
      pushEnemy(x, z, type, difficulty, elite, null, playerPos.y);
    }
  }

  function spawnBoss(playerPos, difficulty) {
    const boss = BOSSES[Math.floor(Math.random() * BOSSES.length)];
    const ang = Math.random() * Math.PI * 2;
    const x = playerPos.x + Math.cos(ang) * 22;
    const z = playerPos.z + Math.sin(ang) * 22;
    return pushEnemy(x, z, { id: boss.id, hp: boss.hp, speed: boss.speed, damage: boss.damage, xp: boss.xp }, difficulty, false, boss, playerPos.y);
  }

  let lastBossMinute = -1;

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
      // Periodic swarm every 30s
      const sec = Math.floor(elapsed);
      if (sec > 0 && sec % 30 === 0 && spawnAcc < dt * 2) {
        spawnAround(player.position, 12 + Math.floor(difficulty * 4), difficulty);
      }
      // Boss each minute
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
        e.vel.x = dir.x * spd;
        e.vel.z = dir.z * spd;
        // knockback decay already in vel from combat — blend
        e.pos.x += e.vel.x * dt;
        e.pos.z += e.vel.z * dt;
        e.vel.x *= 0.9;
        e.vel.z *= 0.9;
        // Match nearby decks/platforms (follow player altitude when close)
        const probeY = Math.max(e.pos.y + 0.6, player.position.y + 1.5);
        e.pos.y = heightAt(e.pos.x, e.pos.z, probeY);
        e.mesh.root.rotation.y = Math.atan2(dir.x, dir.z);
        e.mesh.animate(dt, spd, e.hp / e.maxHp);

        // Flash tint
        try {
          const body = e.mesh.root.getChildMeshes?.()[0];
          if (body?.material?.emissiveColor) {
            body.material.emissiveColor = e.hitFlash > 0
              ? new Color3(1, 0.3, 0.2)
              : body.material.diffuseColor.scale(0.3);
          }
        } catch { /* ignore */ }

        if (dist < 1.05 && e.touchCd <= 0) {
          contactDamage += e.damage * 0.65;
          e.touchCd = 0.7;
        }
      }

      // Cap count for performance
      if (enemies.length > 120) {
        const overflow = enemies.splice(0, enemies.length - 120);
        overflow.forEach((e) => e.mesh.dispose());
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
    m.emissiveColor = Color3.FromHexString(hex).scale(0.85);
    m.specularColor = new Color3(0.7, 0.9, 0.8);
    return m;
  });

  function spawn(pos, value) {
    const mesh = MeshBuilder.CreateSphere('cheer', { diameter: 0.42, segments: 8 }, scene);
    mesh.position = pos.clone();
    mesh.position.y += 0.55;
    mesh.material = cheerMats[Math.floor(Math.random() * cheerMats.length)];
    mesh.isPickable = false;
    gems.push({ mesh, value, life: 45, bob: Math.random() * 10 });
  }

  function update(dt, player, pickupRange, onPickup) {
    for (let i = gems.length - 1; i >= 0; i--) {
      const g = gems[i];
      g.life -= dt;
      g.bob += dt * 5;
      g.mesh.position.y += Math.sin(g.bob) * 0.002;
      g.mesh.rotation.y += dt * 3;

      const to = player.position.subtract(g.mesh.position);
      const dist = to.length();
      const magnet = pickupRange + 3.2;
      if (dist < magnet) {
        const pull = Math.max(0.25, 1 - dist / magnet);
        g.mesh.position.addInPlace(to.normalize().scale(36 * pull * dt));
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
