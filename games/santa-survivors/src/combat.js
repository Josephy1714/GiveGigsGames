import { MeshBuilder, StandardMaterial, Color3, Vector3, TransformNode } from '../vendor/babylon.js';

function mat(scene, name, hex, emissive = true, emScale = 0.55) {
  const m = new StandardMaterial(name, scene);
  const c = Color3.FromHexString(hex);
  m.diffuseColor = c;
  if (emissive) m.emissiveColor = c.scale(emScale);
  m.specularColor = new Color3(0.2, 0.2, 0.2);
  m.disableLighting = emScale > 0.7;
  return m;
}

function spawnTrail(scene, mats, pos, hex, size = 0.12) {
  const mesh = MeshBuilder.CreateBox('trail', { size }, scene);
  mesh.position.copyFrom(pos);
  mesh.material = mats.trail || (mats.trail = mat(scene, 'w_trail', hex, true, 0.95));
  return { mesh, life: 0.22, max: 0.22 };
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
    pierce: 0,
    crit: classDef.stats.crit || 0.05,
  };

  let cooldown = 0;
  let auraPulse = 0;
  const projectiles = [];
  const orbits = [];
  const rings = [];
  const fx = [];
  const trails = [];
  const orbitTrails = [];

  const mats = {
    present: mat(scene, 'w_present', '#c41e3a', true, 0.82),
    presentGlow: mat(scene, 'w_present_g', '#ff6b7a', true, 1),
    arrow: mat(scene, 'w_arrow', '#f0d060', true, 0.75),
    cookie: mat(scene, 'w_cookie', '#c47a3a', true, 0.7),
    frost: mat(scene, 'w_frost', '#8ecae6', true, 0.65),
    cane: mat(scene, 'w_cane', '#e63946', true, 0.7),
    carol: mat(scene, 'w_carol', '#ff4d6d', true, 0.88),
    carolInner: mat(scene, 'w_carol_i', '#ffe08a', true, 0.95),
    slash: mat(scene, 'w_slash', '#ffffff', true, 0.9),
    slashCore: mat(scene, 'w_slash_c', '#f0d060', true, 1),
    hitRing: mat(scene, 'w_hitring', '#fff0d4', true, 0.85),
    ribbon: mat(scene, 'w_ribbon', '#2ecc71', true, 0.8),
    explode: mat(scene, 'w_explode', '#f5a623', true, 0.95),
  };

  if (weapon.type === 'orbit') {
    const count = weapon.count;
    for (let i = 0; i < 8; i++) {
      const node = new TransformNode(`orb${i}`, scene);
      const mesh = MeshBuilder.CreateBox(`om${i}`, { size: 0.52 }, scene);
      mesh.parent = node;
      mesh.material = mats.present;
      mesh.isPickable = false;
      const glow = MeshBuilder.CreateBox(`og${i}`, { size: 0.58 }, scene);
      glow.parent = node;
      glow.material = mats.presentGlow;
      glow.isPickable = false;
      const rib = MeshBuilder.CreateBox(`or${i}`, { width: 0.12, height: 0.54, depth: 0.54 }, scene);
      rib.parent = node;
      rib.material = mat(scene, `rib${i}`, '#f0d060', true, 0.9);
      const bow = MeshBuilder.CreateBox(`ob${i}`, { width: 0.48, height: 0.14, depth: 0.14 }, scene);
      bow.parent = node;
      bow.position.y = 0.22;
      bow.material = mats.ribbon;
      node.setEnabled(i < count);
      orbits.push({ node, mesh, angle: (i / count) * Math.PI * 2, active: i < count, trailCd: 0 });
    }
  }

  const auraMesh = weapon.type === 'aura'
    ? (() => {
      const t = MeshBuilder.CreateTorus('aura', { diameter: weapon.range * 2, thickness: 0.16, tessellation: 40 }, scene);
      t.rotation.x = Math.PI / 2;
      t.material = mats.frost;
      t.isPickable = false;
      const inner = MeshBuilder.CreateTorus('aura_i', { diameter: weapon.range * 1.55, thickness: 0.08, tessellation: 32 }, scene);
      inner.parent = t;
      inner.rotation.x = 0;
      inner.material = mat(scene, 'aura_inner', '#d4eeff', true, 0.7);
      return t;
    })()
    : null;

  function pierceCount() {
    return Math.max(1, 1 + Math.floor(stats.pierce));
  }

  function applyUpgrade(offer) {
    if (offer.stat === 'damage') stats.damage += offer.value;
    if (offer.stat === 'cooldown') stats.cooldown = Math.max(0.45, stats.cooldown - offer.value);
    if (offer.stat === 'area') stats.area += offer.value;
    if (offer.stat === 'projectiles') stats.projectiles += offer.value;
    if (offer.stat === 'duration') stats.duration += offer.value;
    if (offer.stat === 'speed') stats.speed += offer.value;
    if (offer.stat === 'crit') stats.crit += offer.value;
    if (offer.stat === 'pierce') stats.pierce += offer.value;
    if (offer.stat === 'weaponLevel') {
      weapon.damage *= 1.18;
      weapon.range *= 1.06;
      if (weapon.count) weapon.count = Math.min(8, weapon.count + (offer.value || 0));
    }
    if (weapon.type === 'orbit') {
      const n = Math.min(8, weapon.count + stats.projectiles);
      orbits.forEach((o, i) => {
        o.active = i < n;
        o.node.setEnabled(o.active);
      });
    }
  }

  function cookieExplode(pos, baseDamage, excludeEnemy = null) {
    const radius = 1.85 * stats.area;
    const dmg = baseDamage * 0.55;
    const ring = MeshBuilder.CreateTorus('ckboom', { diameter: 0.8, thickness: 0.18, tessellation: 20 }, scene);
    ring.position.copyFrom(pos);
    ring.position.y += 0.5;
    ring.rotation.x = Math.PI / 2;
    ring.material = mats.explode;
    ring.isPickable = false;
    fx.push({ mesh: ring, life: 0.28, grow: 5.5 });
    for (let i = 0; i < 8; i++) {
      const spark = MeshBuilder.CreateBox('cks', { size: 0.14 }, scene);
      spark.position.copyFrom(pos);
      spark.position.y += 0.6;
      spark.material = mats.explode;
      const ang = (i / 8) * Math.PI * 2;
      trails.push({
        mesh: spark,
        life: 0.25,
        max: 0.25,
        vel: new Vector3(Math.cos(ang) * 6, 2 + Math.random(), Math.sin(ang) * 6),
      });
    }
    return { radius, dmg, excludeEnemy };
  }

  function spawnProjectile(origin, dir, kind) {
    const isCookie = kind === 'cookie';
    const mesh = MeshBuilder.CreateSphere('proj', { diameter: isCookie ? 0.38 : 0.24, segments: 8 }, scene);
    mesh.position.copyFrom(origin);
    mesh.material = isCookie ? mats.cookie : mats.arrow;
    mesh.isPickable = false;
    if (isCookie) {
      const chip = MeshBuilder.CreateBox('chip', { size: 0.12 }, scene);
      chip.parent = mesh;
      chip.position.y = 0.12;
      chip.material = mat(scene, `chip_${Math.random()}`, '#5a3a1a', true, 0.5);
    }
    projectiles.push({
      mesh,
      vel: dir.scale(weapon.speed * stats.speed),
      life: 1.4 * stats.duration,
      damage: weapon.damage * stats.damage,
      homing: weapon.homing || 0,
      knockback: weapon.knockback || 1,
      kind,
      pierce: pierceCount(),
      hit: new Set(),
      spin: 8 + Math.random() * 6,
      trailCd: 0,
    });
  }

  function spawnRing(origin) {
    const mesh = MeshBuilder.CreateTorus('ring', {
      diameter: 1.2,
      thickness: 0.26,
      tessellation: 32,
    }, scene);
    mesh.position.copyFrom(origin);
    mesh.position.y = origin.y - 0.9 + 0.35;
    mesh.rotation.x = Math.PI / 2;
    mesh.material = mats.carol;
    mesh.isPickable = false;
    const inner = MeshBuilder.CreateTorus('ring_i', {
      diameter: 0.95,
      thickness: 0.12,
      tessellation: 24,
    }, scene);
    inner.parent = mesh;
    inner.material = mats.carolInner;
    rings.push({
      mesh,
      radius: 0.6,
      max: weapon.range * stats.area,
      speed: weapon.speed * stats.speed,
      damage: weapon.damage * stats.damage,
      charm: weapon.charm || 0,
      knockback: weapon.knockback || 1,
      hit: new Set(),
      wobble: Math.random() * Math.PI * 2,
    });
  }

  function dealDamage(e, dmg, crit, knockDir, knock = 1) {
    e.hp -= dmg;
    e.hitFlash = crit ? 0.16 : 0.12;
    if (knockDir) {
      const k = knockDir.clone();
      k.y = 0;
      if (k.lengthSquared() > 0.0001) {
        k.normalize();
        e.vel.x += k.x * knock;
        e.vel.z += k.z * knock;
      }
    }
    hooks.onHit?.(e, dmg, crit);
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
      dealDamage(e, dealt, crit, dir, weapon.knockback);
      hits++;
    }

    const slash = MeshBuilder.CreateTorus('slash', { diameter: range * 1.65, thickness: 0.14, tessellation: 20 }, scene);
    slash.position.copyFrom(origin);
    slash.position.y += 0.95;
    slash.rotation.x = Math.PI / 2;
    slash.rotation.z = facing;
    slash.material = mats.slash;
    slash.isPickable = false;
    fx.push({ mesh: slash, life: 0.22, grow: 3.2 });

    const core = MeshBuilder.CreateTorus('slash_c', { diameter: range * 1.1, thickness: 0.1, tessellation: 16 }, scene);
    core.position.copyFrom(slash.position);
    core.rotation.copyFrom(slash.rotation);
    core.material = mats.slashCore;
    core.isPickable = false;
    fx.push({ mesh: core, life: 0.16, grow: 2.4 });

    const hitRing = MeshBuilder.CreateTorus('hitring', { diameter: range * 0.9, thickness: 0.2, tessellation: 24 }, scene);
    hitRing.position.copyFrom(origin);
    hitRing.position.y += 0.7;
    hitRing.rotation.x = Math.PI / 2;
    hitRing.material = mats.hitRing;
    hitRing.isPickable = false;
    fx.push({ mesh: hitRing, life: 0.14, grow: 6 });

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

  function applyExplosionAoE(enemies, pos, radius, dmg, excludeId) {
    for (const e of enemies) {
      if (e.hp <= 0 || e.id === excludeId) continue;
      const dx = e.pos.x - pos.x;
      const dz = e.pos.z - pos.z;
      if (dx * dx + dz * dz > radius * radius) continue;
      const crit = Math.random() < stats.crit * 0.5;
      let dealt = dmg * (crit ? (weapon.critMult || 2) : 1);
      const push = new Vector3(dx, 0, dz).normalize();
      dealDamage(e, dealt, crit, push, weapon.knockback * 0.8);
    }
  }

  function update(dt, player, enemies) {
    cooldown = Math.max(0, cooldown - dt);
    auraPulse += dt * 4.5;
    const origin = player.position.clone();
    origin.y += 1.1;
    const cd = weapon.cooldown * stats.cooldown;

    if (weapon.type === 'orbit') {
      const n = orbits.filter((o) => o.active).length || 1;
      const radius = weapon.range * stats.area;
      orbits.forEach((o, i) => {
        if (!o.active) return;
        o.angle += dt * weapon.speed * stats.speed;
        o.node.position.x = player.position.x + Math.cos(o.angle + (i * Math.PI * 2) / n) * radius;
        o.node.position.z = player.position.z + Math.sin(o.angle + (i * Math.PI * 2) / n) * radius;
        o.node.position.y = player.position.y + 1.0 + Math.sin(o.angle * 2) * 0.18;
        o.node.rotation.y += dt * 6;
        o.node.rotation.x += dt * 3;
        o.mesh.rotation.z += dt * 8;

        o.trailCd -= dt;
        if (o.trailCd <= 0) {
          o.trailCd = 0.04;
          const rib = MeshBuilder.CreateBox('orbt', { width: 0.22, height: 0.06, depth: 0.06 }, scene);
          rib.position.copyFrom(o.node.position);
          rib.position.y -= 0.15;
          rib.material = mats.ribbon;
          rib.isPickable = false;
          orbitTrails.push({ mesh: rib, life: 0.35, max: 0.35 });
        }

        for (const e of enemies) {
          if (e.hp <= 0) continue;
          const dx = o.node.position.x - e.pos.x;
          const dz = o.node.position.z - e.pos.z;
          if (dx * dx + dz * dz < 1.75 * 1.75) {
            const dealt = weapon.damage * stats.damage * dt * 6.5;
            e.hp -= dealt;
            e.hitFlash = 0.1;
            const push = new Vector3(dx, 0, dz);
            if (push.lengthSquared() > 0.01) {
              push.normalize();
              e.vel.x += push.x * (weapon.knockback || 2) * dt * 8;
              e.vel.z += push.z * (weapon.knockback || 2) * dt * 8;
            }
            if (Math.random() < 0.14) hooks.onHit?.(e, dealt, false);
          }
        }
      });
      for (const e of enemies) {
        if (e.hp <= 0) continue;
        const odx = player.position.x - e.pos.x;
        const odz = player.position.z - e.pos.z;
        const od2 = odx * odx + odz * odz;
        if (od2 < (radius + 1.0) * (radius + 1.0) && od2 > (radius - 1.0) * (radius - 1.0)) {
          e.hp -= weapon.damage * stats.damage * dt * 1.5;
          e.hitFlash = 0.06;
        }
      }
    }

    if (weapon.type === 'aura' && auraMesh) {
      const pulse = 1 + Math.sin(auraPulse) * 0.12;
      const baseScale = stats.area * pulse;
      auraMesh.position.x = player.position.x;
      auraMesh.position.z = player.position.z;
      auraMesh.position.y = player.position.y + 0.15 + Math.sin(auraPulse * 0.5) * 0.05;
      auraMesh.scaling.setAll(baseScale);
      auraMesh.rotation.y += dt * 2.2;
      if (auraMesh.material) {
        auraMesh.material.alpha = 0.75 + Math.sin(auraPulse * 1.3) * 0.2;
      }
      const range = weapon.range * stats.area * pulse;
      for (const e of enemies) {
        if (e.hp <= 0) continue;
        const dx = player.position.x - e.pos.x;
        const dz = player.position.z - e.pos.z;
        if (dx * dx + dz * dz < range * range) {
          e.hp -= weapon.damage * stats.damage * dt * 1.75;
          e.slow = Math.max(e.slow || 0, weapon.slow || 0.4);
          e.hitFlash = 0.06;
        }
      }
    }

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

    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.life -= dt;
      p.trailCd -= dt;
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
      p.mesh.rotation.y += dt * p.spin;
      p.mesh.rotation.x += dt * (p.spin * 0.7);
      p.mesh.rotation.z += dt * (p.spin * 0.4);

      if (p.trailCd <= 0) {
        p.trailCd = 0.03;
        const t = spawnTrail(scene, mats, p.mesh.position, p.kind === 'cookie' ? '#e8a84a' : '#fff8c0', p.kind === 'cookie' ? 0.1 : 0.08);
        trails.push(t);
      }

      let dead = p.life <= 0;
      if (!dead) {
        for (const e of enemies) {
          if (e.hp <= 0 || p.hit.has(e.id)) continue;
          const pdx = p.mesh.position.x - e.pos.x;
          const pdz = p.mesh.position.z - e.pos.z;
          if (pdx * pdx + pdz * pdz < 0.75 * 0.75 && Math.abs(p.mesh.position.y - (e.pos.y + 0.6)) < 1.4) {
            let dmg = p.damage;
            const crit = Math.random() < stats.crit;
            if (crit) dmg *= weapon.critMult || 2;
            const push = p.vel.clone().normalize();
            p.hit.add(e.id);
            dealDamage(e, dmg, crit, push, p.knockback);

            if (p.kind === 'cookie') {
              const boom = cookieExplode(p.mesh.position.clone(), p.damage, e);
              applyExplosionAoE(enemies, p.mesh.position, boom.radius, boom.dmg, e.id);
            }

            p.pierce -= 1;
            if (p.pierce <= 0) dead = true;
          }
        }
      }
      if (dead) {
        p.mesh.dispose();
        projectiles.splice(i, 1);
      }
    }

    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.radius += r.speed * dt;
      const scale = r.radius / 0.6;
      r.mesh.scaling.setAll(scale);
      r.mesh.rotation.y += dt * 4.5;
      r.wobble += dt * 12;
      if (r.mesh.material) r.mesh.material.alpha = 0.92 + Math.sin(r.wobble) * 0.08;
      for (const e of enemies) {
        if (e.hp <= 0 || r.hit.has(e.id)) continue;
        const d = Vector3.Distance(new Vector3(r.mesh.position.x, 0, r.mesh.position.z), new Vector3(e.pos.x, 0, e.pos.z));
        if (Math.abs(d - r.radius) < 0.85) {
          r.hit.add(e.id);
          dealDamage(e, r.damage, false, e.pos.subtract(player.position), r.knockback);
          if (r.charm > 0) e.charm = Math.max(e.charm || 0, r.charm);
        }
      }
      if (r.radius >= r.max) {
        r.mesh.dispose();
        rings.splice(i, 1);
      }
    }

    for (let i = trails.length - 1; i >= 0; i--) {
      const t = trails[i];
      t.life -= dt;
      if (t.vel) {
        t.mesh.position.addInPlace(t.vel.scale(dt));
        t.vel.y -= 10 * dt;
      }
      const u = 1 - t.life / (t.max || 0.22);
      t.mesh.scaling.setAll(Math.max(0.02, 1 - u * 0.9));
      if (t.mesh.material) t.mesh.material.alpha = Math.max(0, t.life / (t.max || 0.22));
      if (t.life <= 0) {
        t.mesh.dispose();
        trails.splice(i, 1);
      }
    }

    for (let i = orbitTrails.length - 1; i >= 0; i--) {
      const t = orbitTrails[i];
      t.life -= dt;
      const u = 1 - t.life / t.max;
      t.mesh.position.y -= dt * 0.8;
      t.mesh.scaling.setAll(1 - u * 0.7, 1, 1 - u * 0.5);
      if (t.mesh.material) t.mesh.material.alpha = Math.max(0, t.life / t.max);
      if (t.life <= 0) {
        t.mesh.dispose();
        orbitTrails.splice(i, 1);
      }
    }

    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i];
      f.life -= dt;
      const g = f.grow || 2;
      f.mesh.scaling.addInPlace(new Vector3(dt * g, dt * g, dt * g));
      if (f.mesh.material) f.mesh.material.alpha = Math.max(0, f.life / 0.22);
      if (f.life <= 0) {
        f.mesh.dispose();
        fx.splice(i, 1);
      }
    }
  }

  function dispose() {
    projectiles.forEach((p) => p.mesh.dispose());
    rings.forEach((r) => r.mesh.dispose());
    fx.forEach((f) => f.mesh.dispose());
    trails.forEach((t) => t.mesh.dispose());
    orbitTrails.forEach((t) => t.mesh.dispose());
    orbits.forEach((o) => o.node.dispose(false, true));
    auraMesh?.dispose();
  }

  return { update, applyUpgrade, dispose, stats, weapon };
}