/** Tri-modal zombie ecology — GDD §5 (active zone + archetype matrix) */

import { steerToward } from './navigation.js';
import { feetYAt } from './env-terrain.js';

export const ARCHETYPES = {
  shambler: {
    id: 'shambler', name: 'Shambler', hp: 100, speed: 1.8,
    vision: 1, hearing: 1, scent: 1, color: [0.45, 0.55, 0.35], scale: 1,
  },
  sprinter: {
    id: 'sprinter', name: 'Sprinter', hp: 65, speed: 6.2,
    vision: 1.1, hearing: 1.4, scent: 0.8, color: [0.55, 0.35, 0.3], scale: 0.95,
  },
  brute: {
    id: 'brute', name: 'Brute', hp: 420, speed: 1.5,
    vision: 0.6, hearing: 0.9, scent: 0.7, color: [0.35, 0.35, 0.4], scale: 1.35,
  },
  stalker: {
    id: 'stalker', name: 'Stalker', hp: 80, speed: 2.1,
    vision: 0.8, hearing: 1, scent: 1.6, color: [0.3, 0.4, 0.3], scale: 0.7,
  },
  screamer: {
    id: 'screamer', name: 'Screamer', hp: 70, speed: 2.4,
    vision: 1.8, hearing: 1.2, scent: 0.9, color: [0.65, 0.45, 0.55], scale: 1,
  },
  bloater: {
    id: 'bloater', name: 'Bloater', hp: 180, speed: 1.3,
    vision: 0.7, hearing: 0.8, scent: 0.5, color: [0.4, 0.55, 0.4], scale: 1.25,
  },
  mimic: {
    id: 'mimic', name: 'Mimic', hp: 95, speed: 3.0,
    vision: 0.5, hearing: 1, scent: 1, color: [0.4, 0.4, 0.35], scale: 1, lurk: true,
  },
  alpha: {
    id: 'alpha', name: 'Alpha', hp: 260, speed: 3.4,
    vision: 1.3, hearing: 1.3, scent: 1.3, color: [0.5, 0.25, 0.25], scale: 1.15,
  },
};

const SOUND_REF = {
  crouchCarpet: 15,
  walkAsphalt: 42,
  sprint: 68,
  windowBreak: 95,
  meleeSwing: 38,
  shove: 45,
  craftHammer: 48,
};

export function createZombie(archetypeId, x, z, opts = {}) {
  const a = ARCHETYPES[archetypeId] || ARCHETYPES.shambler;
  return {
    id: opts.id || crypto.randomUUID(),
    archetypeId: a.id,
    hp: a.hp,
    maxHp: a.hp,
    x,
    z,
    y: feetYAt(x, z),
    yaw: Math.random() * Math.PI * 2,
    state: a.lurk ? 'lurk' : 'idle',
    alertX: null,
    alertZ: null,
    screamCd: 0,
    grabTimer: 0,
    attackWindup: 0,
    mesh: null,
  };
}

const GRAB_RANGE = 1.12;
const WINDUP_RANGE = 2.35;
const WINDUP_TIME = 0.38;

export function hearingRangeMeters(db, wallAttenuationDb = 0) {
  const effective = db - wallAttenuationDb;
  if (effective < 20) return 0;
  // Inverse-square-ish mapping: 40dB ~ 8m, 70dB ~ 35m, 100dB ~ 90m
  return Math.min(120, Math.pow(10, (effective - 20) / 35) * 4);
}

export function canSeePlayer(zombie, player, {
  daylight = true,
  fog = false,
  playerCrouched = false,
  lightSource = false,
  enemyVisionBonus = 0,
  nightVision = 0,
} = {}) {
  const a = ARCHETYPES[zombie.archetypeId];
  let range = daylight ? 22 : (nightVision ? 10 : 6);
  if (fog) range = Math.min(range, nightVision ? 8 : 6);
  if (lightSource) range = Math.max(range, 45);
  range *= a.vision * (1 + (enemyVisionBonus || 0));
  if (playerCrouched) range *= 0.55;

  const dx = player.x - zombie.x;
  const dz = player.z - zombie.z;
  const dist = Math.hypot(dx, dz);
  if (dist > range) return false;

  // 110° FOV cone
  const angleTo = Math.atan2(dx, dz);
  let diff = angleTo - zombie.yaw;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) > (110 * Math.PI) / 180 / 2) return false;
  return true;
}

export function scentDetects(zombie, player, wind = { x: 1, z: 0 }, bleeding = false) {
  const a = ARCHETYPES[zombie.archetypeId];
  if (a.scent < 1.2 && !bleeding) return false;
  const max = 18 * a.scent;
  const dx = player.x - zombie.x;
  const dz = player.z - zombie.z;
  const dist = Math.hypot(dx, dz);
  if (dist > max) return false;
  // Downwind: player roughly in wind direction from zombie
  const dot = (dx * wind.x + dz * wind.z) / (dist || 1);
  return dot > 0.25 && bleeding;
}

/**
 * Emit a sound event; alerts zombies in range.
 */
export function propagateSound(zombies, origin, db, wallDb = 0) {
  const range = hearingRangeMeters(db, wallDb);
  for (const z of zombies) {
    const a = ARCHETYPES[z.archetypeId];
    const dist = Math.hypot(z.x - origin.x, z.z - origin.z);
    if (dist <= range * a.hearing) {
      z.alertX = origin.x;
      z.alertZ = origin.z;
      if (z.state === 'idle' || z.state === 'lurk') z.state = 'investigate';
      if (z.state === 'lurk' && dist < 2.5) z.state = 'chase';
    }
  }
}

export function updateZombies(zombies, player, dt, ctx = {}) {
  const grabs = [];
  const events = [];
  const barricades = ctx.barricades || [];

  // Alpha rally aura
  const alphas = zombies.filter((z) => z.hp > 0 && z.archetypeId === 'alpha');
  const buffed = new Set();
  for (const alpha of alphas) {
    for (const z of zombies) {
      if (z.hp <= 0 || z === alpha) continue;
      if (Math.hypot(z.x - alpha.x, z.z - alpha.z) < 14) buffed.add(z.id);
    }
  }

  for (const z of zombies) {
    if (z.hp <= 0) {
      if (z._sporePending) {
        events.push({ type: 'spore', x: z.x, z: z.z, radius: 5, duration: 45 });
        z._sporePending = false;
      }
      if (z._alphaDeath) {
        events.push({ type: 'alphaDown', x: z.x, z: z.z });
        for (const o of zombies) {
          if (o.hp > 0 && Math.hypot(o.x - z.x, o.z - z.z) < 16) {
            o.state = 'confused';
            o.confusedT = 4;
          }
        }
        z._alphaDeath = false;
      }
      continue;
    }
    const a = ARCHETYPES[z.archetypeId];

    if (z.state === 'confused') {
      z.confusedT = (z.confusedT || 0) - dt;
      if (z.confusedT <= 0) z.state = 'idle';
      continue;
    }

    if (z.state === 'lurk') {
      if (Math.hypot(player.x - z.x, player.z - z.z) < 2.5) z.state = 'chase';
      continue;
    }

    const sees = canSeePlayer(z, player, ctx);
    const smells = scentDetects(z, player, ctx.wind, ctx.bleeding);
    if (sees || smells) {
      z.state = 'chase';
      z.alertX = player.x;
      z.alertZ = player.z;
    }

    // Brutes smash nearest barricade instead of pathing through
    if (z.archetypeId === 'brute' && barricades.length && z.state === 'chase') {
      let nearest = null;
      let nd = 4;
      for (const b of barricades) {
        if (b.hp <= 0) continue;
        const d = Math.hypot(b.x - z.x, b.z - z.z);
        if (d < nd) {
          nd = d;
          nearest = b;
        }
      }
      if (nearest) {
        if (nd > 1.2) {
          const dx = nearest.x - z.x;
          const dz = nearest.z - z.z;
          z.x += (dx / nd) * a.speed * dt;
          z.z += (dz / nd) * a.speed * dt;
          z.yaw = Math.atan2(dx, dz);
        } else {
          nearest.hp -= 40 * 4 * dt; // 4× structural damage
          nearest._hitFxCd = (nearest._hitFxCd || 0) - dt;
          if (nearest._hitFxCd <= 0) {
            nearest._hitFxCd = 0.16;
            events.push({
              type: 'barricadeHit',
              x: nearest.x,
              z: nearest.z,
              y: nearest.mesh?.position?.y,
            });
          }
          if (nearest.hp <= 0) {
            events.push({ type: 'barricadeDown', barricade: nearest });
          }
        }
        continue;
      }
    }

    if (z.archetypeId === 'screamer' && z.state === 'chase') {
      z.screamCd -= dt;
      if (z.screamCd <= 0) {
        z.screamCd = 8;
        propagateSound(zombies, { x: z.x, z: z.z }, 125);
        z.alertX = player.x;
        z.alertZ = player.z;
        events.push({ type: 'scream', x: z.x, z: z.z });
      }
      const dist = Math.hypot(player.x - z.x, player.z - z.z);
      if (dist < 9) {
        const ang = Math.atan2(z.x - player.x, z.z - player.z);
        z.x += Math.sin(ang) * a.speed * dt;
        z.z += Math.cos(ang) * a.speed * dt;
        z.yaw = ang + Math.PI;
        continue;
      }
    }

    let tx = z.alertX;
    let tz = z.alertZ;
    if (z.state === 'chase') {
      tx = player.x;
      tz = player.z;
    }
    const distP = Math.hypot(player.x - z.x, player.z - z.z);
    if (z.state === 'chase' && distP < WINDUP_RANGE) {
      z.attackWindup = Math.min(WINDUP_TIME, (z.attackWindup || 0) + dt);
    } else if (z.state !== 'chase') {
      z.attackWindup = 0;
    }

    if (tx != null && (z.state === 'chase' || z.state === 'investigate')) {
      let sp = a.speed * (z.archetypeId === 'alpha' ? 1.2 : 1);
      if (buffed.has(z.id)) sp *= 1.2;
      if (z.state === 'chase' && distP < WINDUP_RANGE && (z.attackWindup || 0) < WINDUP_TIME) {
        sp *= 0.35 + (z.attackWindup / WINDUP_TIME) * 0.45;
      }
      const steer = ctx.steer || steerToward;
      const dist = steer(z, tx, tz, sp, dt, ctx.obstacles || []);
      if (dist <= 0.4 && z.state === 'investigate') {
        z.state = 'idle';
        z.alertX = null;
        z.alertZ = null;
      }
    }

    if (distP < GRAB_RANGE && z.state === 'chase' && (z.attackWindup || 0) >= WINDUP_TIME * 0.92) {
      grabs.push(z);
    }
  }

  const shamblers = grabs.filter((z) => z.archetypeId === 'shambler');
  return { grabbers: grabs, shamblerSurround: shamblers.length >= 3, events };
}

/** Mark special death side-effects before hp hits 0. */
export function onZombieKilled(zombie) {
  if (zombie.archetypeId === 'bloater') zombie._sporePending = true;
  if (zombie.archetypeId === 'alpha') zombie._alphaDeath = true;
}

export { SOUND_REF };
