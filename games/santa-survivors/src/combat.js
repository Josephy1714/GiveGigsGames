import { MeshBuilder, StandardMaterial, Color3, Vector3, TransformNode } from '../vendor/babylon.js';

function mat(scene, name, hex, emissive = true) {
  const m = new StandardMaterial(name, scene);
  const c = Color3.FromHexString(hex);
  m.diffuseColor = c;
  if (emissive) m.emissiveColor = c.scale(0.55);
  m.specularColor = new Color3(0.2, 0.2, 0.2);
  return m;
}

export function createCombatSystem(scene, classDef, hooks = {}) {
  const weapon = { ...classDef.weapon };
  const stats = {
    damage: 1,
    cooldown: 1,
    area: 1,
    projectiles: 0,
    duration: 1,
    speed: 1,
    crit: classDef.stats.crit || 0.05,
  };

  let cooldown = 0;
  const projectiles = [];
  const orbits = [];
  const rings = [];
  const fx = [];

  const mats = {
    present: mat(scene, 'w_present', '#c41e3a'),
    arrow: mat(scene, 'w_arrow', '#f0d060'),
    cookie: mat(scene, 'w_cookie', '#c47a3a'),
    frost: mat(scene, 'w_frost', '#8ecae6'),
    cane: mat(scene, 'w_cane', '#e63946'),
    carol: mat(scene, 'w_carol', '#ff4d6d'),
    slash: mat(scene, 'w_slash', '#ffffff'),
  };

  // Orbiting presents setup
  if (weapon.type === 'orbit') {
    const count = weapon.count;
    for (let i = 0; i < 8; i++) {
      const node = new TransformNode(`orb${i}`, scene);
      const mesh = MeshBuilder.CreateBox(`om${i}`, { size: 0.45 }, scene);
      mesh.parent = node;
      mesh.material = mats.present;
      mesh.isPickable = false;
      const rib = MeshBuilder.CreateBox(`or${i}`, { width: 0.1, height: 0.48, depth: 0.48 }, scene);
      rib.parent = node;
      rib.material = mat(scene, `rib${i}`, '#f0d060');
      node.setEnabled(i < count);
      orbits.push({ node, angle: (i / count) * Math.PI * 2, active: i < count });
    }
  }

  const auraMesh = weapon.type === 'aura'
    ? (() => {
      const t = MeshBuilder.CreateTorus('aura', { diameter: weapon.range * 2, thickness: 0.12, tessellation: 32 }, scene);
      t.rotation.x = Math.PI / 2;
      t.material = mats.frost;
      t.isPickable = false;
      return t;
    })()
    : null;

  function applyUpgrade(offer) {
    if (offer.stat === 'damage') stats.damage += offer.value;
    if (offer.stat === 'cooldown') stats.cooldown = Math.max(0.45, stats.cooldown - offer.value);
    if (offer.stat === 'area') stats.area += offer.value;
    if (offer.stat === 'projectiles') stats.projectiles += offer.value;
    if (offer.stat === 'duration') stats.duration += offer.value;
    if (offer.stat === 'speed') stats.speed += offer.value;
    if (offer.stat === 'crit') stats.crit += offer.value;
    if (offer.stat === 'weaponLevel') {
      weapon.damage *= 1.18;
      weapon.range *= 1.06;
      if (weapon.count) weapon.count = Math.min(8, weapon.count + (offer.value || 0));
    }
    // Refresh orbit count
    if (weapon.type === 'orbit') {
      const n = Math.min(8, weapon.count + stats.projectiles);
      orbits.forEach((o, i) => {
        o.active = i < n;
        o.node.setEnabled(o.active);
      });
    }
  }

  function spawnProjectile(origin, dir, kind) {
    const mesh = MeshBuilder.CreateSphere('proj', { diameter: kind === 'cookie' ? 0.35 : 0.22, segments: 6 }, scene);
    mesh.position.copyFrom(origin);
    mesh.material = kind === 'cookie' ? mats.cookie : mats.arrow;
    mesh.isPickable = false;
    projectiles.push({
      mesh,
      vel: dir.scale(weapon.speed * stats.speed),
      life: 1.4 * stats.duration,
      damage: weapon.damage * stats.damage,
      homing: weapon.homing || 0,
      knockback: weapon.knockback || 1,
    });
  }

  function spawnRing(origin) {
    const mesh = MeshBuilder.CreateTorus('ring', {
      diameter: 1.2,
      thickness: 0.14,
      tessellation: 24,
    }, scene);
    mesh.position.copyFrom(origin);
    mesh.position.y = origin.y - 0.9 + 0.35;
    mesh.rotation.x = Math.PI / 2;
    mesh.material = mats.carol;
    mesh.isPickable = false;
    rings.push({
      mesh,
      radius: 0.6,
      max: weapon.range * stats.area,
      speed: weapon.speed * stats.speed,
      damage: weapon.damage * stats.damage,
      charm: weapon.charm || 0,
      knockback: weapon.knockback || 1,
      hit: new Set(),
    });
  }

  function meleeBurst(origin, facing, enemies) {
    const range = weapon.range * stats.area;
    const dmg = weapon.damage * stats.damage;
    let hits = 0;
    for (const e of enemies) {
      if (e.hp <= 0) continue;
      const to = e.pos.subtract(origin);
      to.y = 0;
      const dist = to.length();
      if (dist > range) continue;
      const dir = to.normalize();
      const face = new Vector3(Math.sin(facing), 0, Math.cos(facing));
      if (Vector3.Dot(dir, face) < 0.15 && dist > 1.2) continue;
      let dealt = dmg;
      const crit = Math.random() < stats.crit;
      if (crit) dealt *= weapon.critMult || 2;
      e.hp -= dealt;
      e.hitFlash = 0.12;
      e.vel.x += dir.x * weapon.knockback;
      e.vel.z += dir.z * weapon.knockback;
      hooks.onHit?.(e, dealt, crit);
      hits++;
    }
    // Slash FX
    const slash = MeshBuilder.CreateTorus('slash', { diameter: range * 1.4, thickness: 0.08, tessellation: 16 }, scene);
    slash.position.copyFrom(origin);
    slash.position.y += 0.9;
    slash.rotation.x = Math.PI / 2;
    slash.material = mats.slash;
    slash.isPickable = false;
    fx.push({ mesh: slash, life: 0.18 });
    return hits;
  }

  function findNearest(origin, enemies, maxRange) {
    let best = null;
    let bestD = maxRange * maxRange;
    for (const e of enemies) {
      if (e.hp <= 0) continue;
      const d = Vector3.DistanceSquared(origin, e.pos);
      if (d < bestD) { bestD = d; best = e; }
    }
    return best;
  }

  function update(dt, player, enemies) {
    cooldown = Math.max(0, cooldown - dt);
    const origin = player.position.clone();
    origin.y += 1.1;
    const cd = weapon.cooldown * stats.cooldown;

    // Orbit presents
    if (weapon.type === 'orbit') {
      const n = orbits.filter((o) => o.active).length || 1;
      const radius = weapon.range * stats.area;
      orbits.forEach((o, i) => {
        if (!o.active) return;
        o.angle += dt * weapon.speed * stats.speed;
        o.node.position.x = player.position.x + Math.cos(o.angle + (i * Math.PI * 2) / n) * radius;
        o.node.position.z = player.position.z + Math.sin(o.angle + (i * Math.PI * 2) / n) * radius;
        o.node.position.y = player.position.y + 1.0 + Math.sin(o.angle * 2) * 0.15;
        o.node.rotation.y += dt * 4;
        for (const e of enemies) {
          if (e.hp <= 0) continue;
          const dx = o.node.position.x - e.pos.x;
          const dz = o.node.position.z - e.pos.z;
          if (dx * dx + dz * dz < 1.6 * 1.6) {
            const dealt = weapon.damage * stats.damage * dt * 6;
            e.hp -= dealt;
            e.hitFlash = 0.08;
            if (Math.random() < 0.12) hooks.onHit?.(e, dealt, false);
          }
        }
      });
      for (const e of enemies) {
        if (e.hp <= 0) continue;
        const odx = player.position.x - e.pos.x;
        const odz = player.position.z - e.pos.z;
        const od2 = odx * odx + odz * odz;
        if (od2 < (radius + 1.0) * (radius + 1.0) && od2 > (radius - 1.0) * (radius - 1.0)) {
          e.hp -= weapon.damage * stats.damage * dt * 1.4;
          e.hitFlash = 0.05;
        }
      }
    }

    // Aura
    if (weapon.type === 'aura' && auraMesh) {
      auraMesh.position.x = player.position.x;
      auraMesh.position.z = player.position.z;
      auraMesh.position.y = player.position.y + 0.15;
      auraMesh.scaling.setAll(stats.area);
      auraMesh.rotation.y += dt * 1.5;
      const range = weapon.range * stats.area;
      for (const e of enemies) {
        if (e.hp <= 0) continue;
        const dx = player.position.x - e.pos.x;
        const dz = player.position.z - e.pos.z;
        if (dx * dx + dz * dz < range * range) {
          e.hp -= weapon.damage * stats.damage * dt * 1.6;
          e.slow = Math.max(e.slow || 0, weapon.slow || 0.4);
          e.hitFlash = 0.05;
        }
      }
    }

    // Auto fire
    if (cooldown <= 0) {
      if (weapon.type === 'projectile') {
        const count = weapon.count + stats.projectiles;
        const target = findNearest(player.position, enemies, weapon.range * stats.area);
        if (target || true) {
          let baseDir;
          if (target) {
            baseDir = target.pos.subtract(origin).normalize();
          } else {
            baseDir = new Vector3(Math.sin(player.faceYaw), 0, Math.cos(player.faceYaw));
          }
          for (let i = 0; i < count; i++) {
            const spread = (weapon.spread || 0.15) * (i - (count - 1) / 2);
            const dir = new Vector3(
              baseDir.x * Math.cos(spread) - baseDir.z * Math.sin(spread),
              0.05,
              baseDir.x * Math.sin(spread) + baseDir.z * Math.cos(spread),
            ).normalize();
            spawnProjectile(origin, dir, weapon.id === 'cookies' ? 'cookie' : 'arrow');
          }
          cooldown = cd;
        }
      } else if (weapon.type === 'melee') {
        if (enemies.some((e) => e.hp > 0 && Vector3.Distance(player.position, e.pos) < weapon.range * stats.area * 1.4)) {
          meleeBurst(player.position, player.faceYaw, enemies);
          cooldown = cd;
        }
      } else if (weapon.type === 'ring') {
        spawnRing(player.position.clone());
        cooldown = cd;
      } else if (weapon.type === 'aura' || weapon.type === 'orbit') {
        cooldown = cd;
      }
    }

    // Projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.life -= dt;
      if (p.homing > 0) {
        const t = findNearest(p.mesh.position, enemies, 10);
        if (t) {
          const desired = t.pos.add(new Vector3(0, 0.8, 0)).subtract(p.mesh.position).normalize();
          const spd = p.vel.length();
          const cur = p.vel.normalize();
          p.vel = Vector3.Lerp(cur, desired, Math.min(1, p.homing * dt * 4)).scale(spd);
        }
      }
      p.mesh.position.addInPlace(p.vel.scale(dt));
      p.mesh.rotation.y += dt * 10;
      let dead = p.life <= 0;
      for (const e of enemies) {
        if (e.hp <= 0) continue;
        const pdx = p.mesh.position.x - e.pos.x;
        const pdz = p.mesh.position.z - e.pos.z;
        if (pdx * pdx + pdz * pdz < 0.7 * 0.7 && Math.abs(p.mesh.position.y - (e.pos.y + 0.6)) < 1.4) {
          let dmg = p.damage;
          const crit = Math.random() < stats.crit;
          if (crit) dmg *= 2;
          e.hp -= dmg;
          e.hitFlash = 0.12;
          const push = p.vel.clone().normalize();
          e.vel.x += push.x * p.knockback;
          e.vel.z += push.z * p.knockback;
          hooks.onHit?.(e, dmg, crit);
          dead = true;
          break;
        }
      }
      if (dead) {
        p.mesh.dispose();
        projectiles.splice(i, 1);
      }
    }

    // Rings
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.radius += r.speed * dt;
      r.mesh.scaling.setAll(r.radius / 0.6);
      r.mesh.rotation.y += dt * 3;
      for (const e of enemies) {
        if (e.hp <= 0 || r.hit.has(e.id)) continue;
        const d = Vector3.Distance(new Vector3(r.mesh.position.x, 0, r.mesh.position.z), new Vector3(e.pos.x, 0, e.pos.z));
        if (Math.abs(d - r.radius) < 0.7) {
          r.hit.add(e.id);
          e.hp -= r.damage;
          e.hitFlash = 0.12;
          if (r.charm > 0) e.charm = Math.max(e.charm || 0, r.charm);
          const push = e.pos.subtract(player.position).normalize();
          e.vel.x += push.x * r.knockback;
          e.vel.z += push.z * r.knockback;
          hooks.onHit?.(e, r.damage, false);
        }
      }
      if (r.radius >= r.max) {
        r.mesh.dispose();
        rings.splice(i, 1);
      }
    }

    for (let i = fx.length - 1; i >= 0; i--) {
      fx[i].life -= dt;
      fx[i].mesh.scaling.addInPlace(new Vector3(dt * 2, dt * 2, dt * 2));
      if (fx[i].life <= 0) {
        fx[i].mesh.dispose();
        fx.splice(i, 1);
      }
    }
  }

  function dispose() {
    projectiles.forEach((p) => p.mesh.dispose());
    rings.forEach((r) => r.mesh.dispose());
    fx.forEach((f) => f.mesh.dispose());
    orbits.forEach((o) => o.node.dispose(false, true));
    auraMesh?.dispose();
  }

  return { update, applyUpgrade, dispose, stats, weapon };
}
