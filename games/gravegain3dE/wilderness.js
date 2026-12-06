import { distance } from './geometry.js';
import { dropLoot, enemyLoot, inventory, isSafe } from './loot.js';
import { advanceEnemies, respawn } from './simulation.js';
import { PETS, petJoinText, unlockPet } from './enemies.js';
import { grantSkillXp, levelForXp } from './professions.js';
import { talentMods } from './talents.js';

const w = (uid, id, x, z, hp, speed, damage, reach = 1.8) => ({
  uid, id, x, z, homeX: x, homeZ: z, hp, maxHp: hp, speed, damage, reach,
  yaw: 0, cooldown: 0, windup: 0, hurt: 0, slow: 0, deadFor: 0, moving: false,
  respawn: 0, _wild: true, _aggro: false, _rewarded: false
});

// 24 roaming creatures across all 6 regions (all outside town wards, inside +/-460).
export const WILD_SPAWNS = [
  w('vale-boar', 'ash-boar', -24, 64, 68, 4.0, 10, 1.9),
  w('vale-spider', 'tomb-spider', 24, 72, 54, 4.5, 8, 1.7),
  w('vale-toad', 'mire-toad', 45, 130, 66, 3.4, 10, 2.0),
  w('vale-stag', 'moon-stag', -48, 155, 80, 4.8, 11, 1.9),
  w('vale-bat', 'spore-bat', 55, 240, 58, 4.7, 9, 1.8),

  w('high-ram', 'highland-ram', -235, 35, 82, 4.1, 12, 1.9),
  w('high-beetle', 'iron-beetle', -315, 15, 78, 3.6, 11, 1.8),
  w('high-skirm', 'orc-skirmisher', -175, 85, 98, 4.2, 14, 2.0),
  w('high-outcast', 'dwarf-outcast', -295, -90, 108, 3.7, 15, 2.1),
  w('high-prosp', 'dwarf-prospector', -240, 210, 94, 3.8, 13, 2.0),

  w('grove-wolf', 'grave-wolf', 235, 40, 74, 5.0, 11, 1.7),
  w('grove-serpent', 'foxglove-serpent', 325, 35, 76, 4.1, 12, 2.0),
  w('grove-scout', 'elf-scout', 170, 95, 84, 4.9, 12, 2.3),
  w('grove-sprite', 'briar-sprite', 255, 165, 72, 4.4, 11, 1.9),
  w('grove-wurm', 'root-wurm', 200, 275, 115, 3.3, 16, 2.2),

  w('waste-hyena', 'waste-hyena', -45, -165, 82, 4.7, 12, 1.8),
  w('waste-raider', 'orc-raider', 45, -210, 112, 4.1, 16, 2.1),
  w('waste-drake', 'ember-drake', -85, -260, 105, 3.9, 15, 2.4),
  w('waste-goblin', 'goblin-skeleton', 15, -145, 64, 4.4, 9, 1.7),

  w('mire-beast', 'mire-beast', -210, -280, 128, 3.4, 16, 2.1),
  w('mire-crab', 'grotto-crab', -285, -265, 88, 3.6, 13, 1.9),

  w('flats-moth', 'crystal-moth', 215, -275, 76, 4.6, 11, 2.0),
  w('flats-shade', 'void-shade', 285, -225, 118, 4.3, 17, 2.3),
  w('flats-scav', 'scrap-scavenger', 160, -215, 92, 4.0, 14, 1.9)
];

export const WORLD_BOSSES = [
  {
    ...w('wb-magma', 'dwarven-thane', -340, 75, 520, 3.4, 24, 3.1),
    boss: true, name: 'Highland Colossus', scale: 1.45, moonstone: 50, trophy: 'w_forgemaster'
  },
  {
    ...w('wb-leviathan', 'mire-beast', 165, 255, 480, 3.6, 22, 3.2),
    boss: true, name: 'Root Leviathan', scale: 1.45, moonstone: 45, trophy: 'w_grovewarden'
  },
  {
    ...w('wb-overlord', 'void-overlord', 265, -285, 680, 3.5, 27, 3.4),
    boss: true, name: 'Void Overlord', scale: 1.45, moonstone: 65, trophy: 'w_voidreaver'
  }
];

export const WORLD_EVENTS = [
  { id: 'meteor', name: 'Moonstone Meteor Shower', desc: 'Mining nodes yield 2x ore & XP across MoonRock.', region: 'flats', goalKills: 0, reward: 25, duration: 150 },
  { id: 'stampede', name: 'North Road Boar Stampede', desc: 'Slay 3 wild creatures anywhere to calm the road (+40 moonstone).', region: 'vale', goalKills: 3, reward: 40, duration: 180 },
  { id: 'spore-bloom', name: 'Mire Spore Bloom', desc: 'Herbalism nodes yield 2x herbs & XP across MoonRock.', region: 'mire', goalKills: 0, reward: 25, duration: 150 },
  { id: 'raider-surge', name: 'Highland Raider Surge', desc: 'Defeat 3 wild creatures in the Highlands or Wastes (+45 moonstone).', region: 'highlands', goalKills: 3, reward: 45, duration: 180 }
];

export const SLAYER_POOL = [
  { enemyId: 'tomb-spider', label: 'Tomb spiders', count: 4, reward: 22, xp: 65 },
  { enemyId: 'ash-boar', label: 'Ash boars', count: 4, reward: 24, xp: 70 },
  { enemyId: 'grave-wolf', label: 'Grave wolves', count: 5, reward: 28, xp: 85 },
  { enemyId: 'orc-skirmisher', label: 'Orc skirmishers', count: 4, reward: 32, xp: 95 },
  { enemyId: 'waste-hyena', label: 'Waste hyenas', count: 5, reward: 30, xp: 90 },
  { enemyId: 'mire-toad', label: 'Mire toads', count: 4, reward: 24, xp: 70 },
  { enemyId: 'iron-beetle', label: 'Iron beetles', count: 4, reward: 28, xp: 85 },
  { enemyId: 'orc-raider', label: 'Orc raiders', count: 4, reward: 36, xp: 110 }
];

export function attachWilderness(world, saved = {}) {
  const foes = [...WILD_SPAWNS, ...WORLD_BOSSES].map(entry => ({ ...entry }));
  const evIndex = Number.isInteger(saved?.eventIndex) ? Math.abs(saved.eventIndex) % WORLD_EVENTS.length : 0;
  const evDef = WORLD_EVENTS[evIndex];
  world.wilderness = {
    foes,
    wildKills: Number.isInteger(saved?.wildKills) && saved.wildKills > 0 ? saved.wildKills : 0,
    bossKills: Number.isInteger(saved?.bossKills) && saved.bossKills > 0 ? saved.bossKills : 0,
    slayerCompleted: Number.isInteger(saved?.slayerCompleted) && saved.slayerCompleted > 0 ? saved.slayerCompleted : 0,
    bossSlain: saved?.bossSlain && typeof saved.bossSlain === 'object' ? { ...saved.bossSlain } : {},
    slayerStreak: Number.isInteger(saved?.slayerStreak) && saved.slayerStreak > 0 ? saved.slayerStreak : 0,
    slayerPoints: Number.isInteger(saved?.slayerPoints) && saved.slayerPoints > 0 ? saved.slayerPoints : 0,
    slayer: saved?.slayer && saved.slayer.enemyId ? { ...saved.slayer } : null,
    petsUnlocked: Array.isArray(saved?.petsUnlocked) ? saved.petsUnlocked.filter(id => PETS.some(pet => pet.id === id)) : [],
    pet: saved?.pet && PETS.some(pet => pet.id === saved.pet.id) ? { id: saved.pet.id } : null,
    eventIndex: evIndex,
    event: { ...evDef, progress: 0, remaining: evDef.duration },
    time: 0
  };
  world.wildFoes = foes;
  return world.wilderness;
}

export function wildernessSave(world) {
  const wd = world.wilderness;
  if (!wd) return undefined;
  return {
    wildKills: wd.wildKills,
    bossKills: wd.bossKills,
    slayerCompleted: wd.slayerCompleted,
    bossSlain: wd.bossSlain,
    slayerStreak: wd.slayerStreak,
    slayerPoints: wd.slayerPoints,
    petsUnlocked: wd.petsUnlocked,
    pet: wd.pet ? { id: wd.pet.id } : null,
    slayer: wd.slayer,
    eventIndex: wd.eventIndex
  };
}

export const SLAYER_MASTERS = {
  pell: {
    name: 'Pell’s Garden Watch', points: 8, req: null,
    pool: [
      { enemyId: 'mire-toad', label: 'Mire toads', count: 5, reward: 18, xp: 55 },
      { enemyId: 'spore-bat', label: 'Spore bats', count: 5, reward: 18, xp: 55 },
      { enemyId: 'crystal-moth', label: 'Crystal moths', count: 4, reward: 20, xp: 60 },
      { enemyId: 'moon-stag', label: 'Moon stags', count: 4, reward: 22, xp: 65 }
    ]
  },
  nix: { name: 'Nix’s Wild Hunts', points: 15, req: null, pool: SLAYER_POOL },
  dora: {
    name: 'Dora’s Elite Marks', points: 25, req: { skill: 'slayer', level: 5 },
    pool: [
      { enemyId: 'iron-beetle', label: 'Iron beetles', count: 4, reward: 40, xp: 120 },
      { enemyId: 'ember-drake', label: 'Ember drakes', count: 3, reward: 48, xp: 150 },
      { enemyId: 'orc-raider', label: 'Orc raiders', count: 4, reward: 45, xp: 140 },
      { enemyId: 'void-shade', label: 'Void shades', count: 3, reward: 55, xp: 170 }
    ]
  }
};

export function assignSlayerTask(world, master = 'nix') {
  if (!world.wilderness) attachWilderness(world);
  const wd = world.wilderness;
  if (wd.slayer && wd.slayer.done < wd.slayer.count) {
    world.notice = `Current Slayer task: ${wd.slayer.done}/${wd.slayer.count} ${wd.slayer.label}.`;
    return wd.slayer;
  }
  const key = SLAYER_MASTERS[master] ? master : 'nix';
  const spec = SLAYER_MASTERS[key];
  if (spec.req && levelForXp(world.professions?.xp?.[spec.req.skill] || 0) < spec.req.level) {
    world.notice = `${spec.name} needs Slayer ${spec.req.level} (you are ${levelForXp(world.professions?.xp?.slayer || 0)}).`;
    return null;
  }
  const pick = spec.pool[(wd.slayerCompleted + (world.chapter || 0)) % spec.pool.length];
  wd.slayer = { ...pick, done: 0, points: spec.points, master: key };
  world.notice = `Slayer assignment (${spec.name}): slay ${pick.count} ${pick.label} (+${pick.reward} moonstone, +${pick.xp} Slayer XP, +${spec.points} points).`;
  if (world.chronicle) world.chronicle.revision++;
  return wd.slayer;
}

export function skipSlayerTask(world) {
  const wd = world.wilderness;
  if (!wd?.slayer) {
    world.notice = 'No active Slayer task to skip.';
    return false;
  }
  if ((wd.slayerPoints || 0) < 30) {
    world.notice = `Skipping costs 30 Slayer points (you have ${wd.slayerPoints || 0}).`;
    return false;
  }
  wd.slayerPoints -= 30;
  wd.slayer = null;
  world.notice = 'Slayer task skipped (30 points). Your streak stands.';
  if (world.chronicle) world.chronicle.revision++;
  return true;
}

export function triggerWorldEvent(world, index = null) {
  if (!world.wilderness) attachWilderness(world);
  const wd = world.wilderness;
  const nextIdx = Number.isInteger(index) ? ((index % WORLD_EVENTS.length) + WORLD_EVENTS.length) % WORLD_EVENTS.length : (wd.eventIndex + 1) % WORLD_EVENTS.length;
  wd.eventIndex = nextIdx;
  const ev = WORLD_EVENTS[nextIdx];
  wd.event = { ...ev, progress: 0, remaining: ev.duration };
  world.notice = `World Event: ${ev.name} — ${ev.desc}`;
  if (world.chronicle) world.chronicle.revision++;
  return wd.event;
}

export function recordKill(world, enemyId, isWildBoss = false, rand = Math.random) {
  const wd = world.wilderness;
  if (!wd) return;
  if (isWildBoss) wd.bossSlain = { ...(wd.bossSlain || {}), [enemyId]: true };
  const pet = PETS.find(entry => entry.id === enemyId && (entry.source === 'boss' ? isWildBoss : entry.source === 'wild'));
  if (pet && rand() < pet.rate && unlockPet(world, pet.id)) {
    world.notice = petJoinText(pet);
    if (world.chronicle?.events) world.chronicle.events.push('quest');
  }
  const mult = talentMods(world).lootMult;
  if (world.chronicle) {
    world.chronicle.xp = Math.min(2000, (world.chronicle.xp || 0) + (isWildBoss ? 45 : 10));
    if (!world.chronicle.kills.includes(enemyId)) {
      if (world.chronicle.kills.length < 40) world.chronicle.kills.push(enemyId);
    }
    world.chronicle.revision++;
  }
  if (wd.slayer && wd.slayer.enemyId === enemyId && wd.slayer.done < wd.slayer.count) {
    wd.slayer.done++;
    if (wd.slayer.done >= wd.slayer.count) {
      const payout = Math.round(wd.slayer.reward * mult);
      world.carried.moonstone = (world.carried.moonstone || 0) + payout;
      wd.slayerCompleted++;
      wd.slayerStreak = (wd.slayerStreak || 0) + 1;
      const milestone = wd.slayerStreak % 10 === 0;
      const pts = milestone ? 150 : (wd.slayer.points ?? 15);
      wd.slayerPoints = (wd.slayerPoints || 0) + pts;
      grantSkillXp(world, 'slayer', wd.slayer.xp);
      world.notice = `Slayer task complete! +${payout} moonstone, +${wd.slayer.xp} Slayer XP & +${pts} points${milestone ? ' — 10-task streak!' : ''}.`;
      if (world.chronicle?.events) world.chronicle.events.push('quest');
      wd.slayer = null;
    } else {
      grantSkillXp(world, 'slayer', 12);
    }
  }
  if (wd.event?.goalKills > 0) {
    wd.event.progress++;
    if (wd.event.progress >= wd.event.goalKills) {
      const reward = Math.round(wd.event.reward * mult);
      world.carried.moonstone = (world.carried.moonstone || 0) + reward;
      world.notice = `${wd.event.name} cleared! +${reward} moonstone.`;
      if (world.chronicle?.events) world.chronicle.events.push('quest');
      triggerWorldEvent(world);
    }
  }
}

export function stepPet(world, dt) {
  const pet = world.wilderness?.pet;
  const player = world.player;
  if (!pet || !player || player.hp <= 0) return;
  if (pet.x === undefined || pet.z === undefined) {
    pet.x = player.x;
    pet.z = player.z;
    pet.yaw = player.yaw || 0;
    pet.moving = false;
  }
  const yaw = player.yaw || 0;
  const tx = player.x - Math.sin(yaw) * 2.4;
  const tz = player.z - Math.cos(yaw) * 2.4;
  const d = Math.hypot(tx - pet.x, tz - pet.z);
  if (d > 30) {
    pet.x = tx;
    pet.z = tz;
    pet.moving = false;
  } else if (d > 0.9) {
    const s = Math.min(d, 7.4 * dt) / (d || 1);
    pet.x += (tx - pet.x) * s;
    pet.z += (tz - pet.z) * s;
    pet.yaw = Math.atan2(tx - pet.x, tz - pet.z);
    pet.moving = true;
  } else {
    pet.moving = false;
  }
}

export function setActivePet(world, petId) {
  const wd = world.wilderness;
  if (!wd) return false;
  if (petId === null || petId === undefined) {
    wd.pet = null;
    return true;
  }
  if (!(wd.petsUnlocked || []).includes(petId)) return false;
  wd.pet = { id: petId };
  if (world.chronicle) world.chronicle.revision++;
  return true;
}

export function stepWilderness(world, dt) {
  const wd = world.wilderness;
  if (!wd) return;
  wd.time += dt;
  stepPet(world, dt);
  const { player } = world;
  const safe = isSafe(player);

  if (wd.event) {
    wd.event.remaining -= dt;
    if (wd.event.remaining <= 0) triggerWorldEvent(world);
  }

  for (const foe of wd.foes) {
    if (foe.hp <= 0) {
      if (!foe._rewarded) {
        foe._rewarded = true;
        foe.respawn = foe.boss ? 90 : 30;
        wd.wildKills++;
        if (foe.boss) wd.bossKills++;
        const loot = enemyLoot(foe.id);
        if (foe.boss) {
          loot.moonstone = Math.round((foe.moonstone || 45) * talentMods(world).lootMult);
          if (foe.trophy) loot[foe.trophy] = 1;
        }
        dropLoot(world.piles, foe, inventory(loot), foe.name || foe.id.replaceAll('-', ' '));
        recordKill(world, foe.id, Boolean(foe.boss));
      }
      foe.deadFor += dt;
      foe.respawn -= dt;
      if (foe.respawn <= 0 && !foe._summoned) {
        foe.hp = foe.maxHp;
        foe.x = foe.homeX;
        foe.z = foe.homeZ;
        foe.deadFor = 0;
        foe.windup = 0;
        foe.hurt = 0;
        foe.slow = 0;
        foe._aggro = false;
        foe._rewarded = false;
      }
      continue;
    }

    const dPlayer = distance(foe, player);
    const dHome = Math.hypot(foe.x - foe.homeX, foe.z - foe.homeZ);
    if (safe || dHome > 55) {
      foe._aggro = false;
      foe.windup = 0;
    } else if (dPlayer <= (foe.boss ? 19 : 15)) {
      foe._aggro = true;
    }

    if (foe._aggro && !safe) {
      const hpBefore = player.hp;
      advanceEnemies([foe], [player], dt, false, world.onDamage);
      if (player.hp < hpBefore) player.combo = 0;
      if (!player.hp) respawn(world);
    } else {
      foe.hurt = Math.max(0, foe.hurt - dt);
      foe.cooldown = Math.max(0, foe.cooldown - dt);
      foe.slow = Math.max(0, foe.slow - dt);
      if (dHome > 4) {
        foe.yaw = Math.atan2(foe.homeX - foe.x, foe.homeZ - foe.z);
        foe.x += Math.sin(foe.yaw) * foe.speed * 0.7 * dt;
        foe.z += Math.cos(foe.yaw) * foe.speed * 0.7 * dt;
        foe.moving = true;
        if (dHome < 5) foe.hp = foe.maxHp;
      } else {
        const angle = wd.time * 0.45 + foe.homeX * 0.1;
        const tx = foe.homeX + Math.sin(angle) * 3.5;
        const tz = foe.homeZ + Math.cos(angle) * 3.5;
        foe.yaw = Math.atan2(tx - foe.x, tz - foe.z);
        foe.x += (tx - foe.x) * Math.min(1, dt * 1.5);
        foe.z += (tz - foe.z) * Math.min(1, dt * 1.5);
        foe.moving = true;
      }
    }
  }
  world.wildFoes = wd.foes;
}

export function nearestEngagedFoe(world) {
  const candidates = [];
  if (world.active && Array.isArray(world.enemies)) candidates.push(...world.enemies);
  if (world.dungeon?.active && Array.isArray(world.dungeon.enemies)) candidates.push(...world.dungeon.enemies);
  if (Array.isArray(world.wildFoes)) {
    for (const f of world.wildFoes) {
      if (f.hp > 0 && (f._aggro || f.hurt > 0 || distance(world.player, f) <= 18)) candidates.push(f);
    }
  }
  let best = null;
  let bestD = Infinity;
  for (const c of candidates) {
    if (!c || c.hp <= 0) continue;
    const d = distance(world.player, c);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}
