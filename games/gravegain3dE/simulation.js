import { chapters } from './campaign.js';
import { distance } from './geometry.js';
import { canFight, city, craftBlade, dropLoot, emptyGear, enemyLoot, gearDamage, gearHaste, gearVitality, inventory, isSafe, items, stepPiles, takeLoot, townAt, transferBank } from './loot.js';
import { SPIRIT_MAX, SPIRIT_REGEN, canCast } from './skills.js';
import { enemyLabel } from './enemies.js';
import { SKILLS_RS, levelForXp } from './professions.js';
import { talentMods } from './talents.js';
import { WORLD_HALF } from './world.js';
export { distance, heightAt } from './geometry.js';

export const races = {
  orc: { hp: 120, speed: 6.9, attack: 36, special: 64, range: 3.8, ability: 'Cleaving swing' },
  dwarf: { hp: 145, speed: 6.4, attack: 31, special: 55, range: 3.6, ability: 'Sparkite shockwave' },
  elf: { hp: 100, speed: 7.7, attack: 28, special: 50, range: 6.2, ability: 'Moonstone flare' }
};

const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

export function chapterEnemies(chapter) {
  return (chapters[chapter]?.enemies ?? []).map(spawn => ({
    ...spawn, maxHp: spawn.hp, yaw: 0, cooldown: 0, windup: 0, hurt: 0, slow: 0, deadFor: 0, moving: false
  }));
}

export const maxHealth = world => {
  const mods = talentMods(world);
  const raw = races[world.race].hp + 12 * world.chapter +
    (Number.isFinite(world.vitality) ? world.vitality : 0) + gearVitality(world.gear) +
    (Number.isFinite(world.mountVitality) ? world.mountVitality : 0);
  return Math.round(raw * mods.hpMult);
};
export const encounterIndex = world => world.hunt ?? world.chapter;

export function prepareHunt(world) {
  if (!world.complete || world.active) return;
  const index = chapters.findIndex(site => distance(world.player, site) <= 4);
  world.hunt = index < 0 ? null : index;
  world.enemies = chapterEnemies(index);
}

export function createWorld(race, progress = {}) {
  const chapter = Number.isInteger(progress.chapter)
    ? Math.max(0, Math.min(chapters.length, progress.chapter))
    : Number(progress.complete === true);
  const checkpoint = city;
  const world = {
    race, chapter, complete: chapter === chapters.length, active: false, hunt: null,
    notice: '', carried: inventory(progress.carried ?? { moonstone: progress.complete ? 25 : 0 }),
    bank: inventory(progress.bank),
    gear: emptyGear(progress.gear),
    spirit: SPIRIT_MAX, skillCd: {},
    piles: Array.isArray(progress.piles) ? progress.piles.filter(pile => pile && Number.isFinite(pile.x) &&
      Number.isFinite(pile.z) && typeof pile.label === 'string').map(pile => ({
        x: pile.x, z: pile.z, label: pile.label, contents: inventory(pile.contents),
        age: Number.isFinite(pile.age) && pile.age > 0 ? pile.age : 0
      })) : [],
    player: {
      x: checkpoint.x, z: checkpoint.z, yaw: 0, hp: 0, attack: 0, special: 0,
      casting: false, hurt: 0, moving: false, dodge: 0, dodgeCooldown: 0, dodgeYaw: 0,
      combo: 0, comboT: 0, rally: 0, riposte: 0, ward: null, lastCrit: 0
    },
    enemies: chapterEnemies(chapter)
  };
  world.player.hp = maxHealth(world);
  return world;
}

const COMBO_MULT = [1, 1.15, 1.5];

export function combatPool(world) {
  const list = [];
  if (world.active && Array.isArray(world.enemies)) list.push(...world.enemies);
  if (world.dungeon?.active && Array.isArray(world.dungeon.enemies)) list.push(...world.dungeon.enemies);
  if (Array.isArray(world.wildFoes)) list.push(...world.wildFoes);
  return list;
}

export function applyDamage(actor, amount, onDamage, crit = false, hurt = false) {
  const previous = actor.hp;
  actor.hp = Math.max(0, previous - amount);
  if (actor.hp < previous) onDamage?.(actor, previous - actor.hp, crit, hurt);
}

export function applyKillRewards(world, enemy) {
  const mods = talentMods(world);
  if (mods.lifesteal > 0) {
    world.player.hp = Math.min(maxHealth(world), world.player.hp + Math.ceil(maxHealth(world) * mods.lifesteal));
  }
  if (!enemy._wild && !enemy._dungeon) {
    dropLoot(world.piles, enemy, inventory(enemyLoot(enemy.id)), enemy.id.replaceAll('-', ' '));
  }
}

function castSkill(world, input, move, id) {
  const { player } = world;
  const mods = talentMods(world);
  const check = canCast(world, id);
  if (!check.ok) {
    world.notice = check.reason;
    return;
  }
  const skill = check.skill;
  const pool = combatPool(world);
  if (id === 'starfall' && !world.active && !world.dungeon?.active && !pool.some(e => e.hp > 0 && distance(player, e) <= 8 + mods.starfallRadius)) {
    world.notice = 'Start the fight first (E).';
    return;
  }
  if (id === 'second-wind' && player.hp >= maxHealth(world)) {
    world.notice = 'Already whole. Save it for the road.';
    return;
  }
  world.spirit -= skill.cost;
  world.skillCd[id] = Math.max(4, skill.cooldown - (id === 'second-wind' ? mods.healCdCut : 0));
  player.attack = Math.max(player.attack, .3);
  const furyBuff = world.professions?.buffs?.fury > 0 ? 1.35 : 1;
  const rallyMult = (player.rally > 0 ? 1.5 : 1) * furyBuff;
  if (id === 'second-wind') {
    const frac = 0.35 + (mods.healMult - 1);
    player.hp = Math.min(maxHealth(world), player.hp + Math.floor(maxHealth(world) * frac));
    world.notice = 'Second Wind closes your wounds.';
  } else if (id === 'ghost-step') {
    const yaw = move ? Math.atan2(input.x, input.z) : player.yaw;
    player.yaw = yaw;
    player.x = clamp(player.x + Math.sin(yaw) * 8, WORLD_HALF);
    player.z = clamp(player.z + Math.cos(yaw) * 8, WORLD_HALF);
    world.notice = 'Ghost Step carries you through the fray.';
  } else if (id === 'bulwark') {
    player.ward = { hp: Math.round((40 + 15 * world.chapter) * mods.wardMult), t: 6 };
    world.notice = 'Bulwark raised. The next blows break on stone.';
  } else if (id === 'starfall') {
    const radius = 8 + mods.starfallRadius;
    const foes = pool.filter(enemy => enemy.hp > 0 && canFight(player, enemy) && distance(player, enemy) <= radius);
    if (foes.length) player.yaw = Math.atan2(foes[0].x - player.x, foes[0].z - player.z);
    for (const enemy of foes) {
      const dmg = Math.ceil((45 + 8 * world.chapter + gearDamage(world.carried, world.gear)) * rallyMult * mods.starfallMult);
      applyDamage(enemy, dmg, world.onDamage);
      enemy.hurt = .2;
      enemy._aggro = true;
      if (!enemy.hp) applyKillRewards(world, enemy);
    }
    world.notice = 'Starfall answers.';
  } else if (id === 'snare') {
    for (const enemy of pool) {
      if (enemy.hp > 0 && distance(player, enemy) <= 6) {
        enemy.slow = 6;
        enemy._aggro = true;
      }
    }
    world.notice = 'Snares take their legs.';
  } else if (id === 'rally') {
    player.rally = 8 + mods.rallyExtra;
    world.notice = 'Rallying Cry! Strike hard, strike now.';
  }
}

export function stepWorld(world, input, dt, sharedEncounter = false, invulnerable = false) {
  const { player } = world;
  const kit = races[world.race];
  const mods = talentMods(world);
  const profBuffs = world.professions?.buffs;
  const mountPace = Number(world.mountSpeed) > 1 ? Number(world.mountSpeed) : (world.mount ? 1.38 : 1);
  const rallyPace = player.rally > 0 ? mods.rallyHaste : 1;
  const feastPace = profBuffs?.feast > 0 ? 1.2 : 1;
  const pace = kit.speed * mountPace * (Number(world.haste) > 1 ? Number(world.haste) : 1) * gearHaste(world.gear) * mods.speedMult * rallyPace * feastPace;
  const move = Math.hypot(input.x, input.z);
  player.attack = Math.max(0, player.attack - dt);
  player.special = Math.max(0, player.special - dt);
  player.hurt = Math.max(0, player.hurt - dt);
  player.dodge = Math.max(0, player.dodge - dt);
  player.dodgeCooldown = Math.max(0, player.dodgeCooldown - dt);
  player.comboT = Math.max(0, (player.comboT || 0) - dt);
  player.lastCrit = Math.max(0, (player.lastCrit || 0) - dt);
  if (player.comboT <= 0) player.combo = 0;
  player.rally = Math.max(0, (player.rally || 0) - dt);
  player.riposte = Math.max(0, (player.riposte || 0) - dt);
  player._thorns = mods.thorns;
  if (player.ward) {
    player.ward.t -= dt;
    if (player.ward.t <= 0 || player.ward.hp <= 0) player.ward = null;
  }
  const spiritCap = SPIRIT_MAX + mods.spiritMaxBonus;
  const spiritRate = SPIRIT_REGEN + mods.spiritRegenBonus + (profBuffs?.spirit > 0 ? 6 : 0);
  world.spirit = Math.min(spiritCap, (Number.isFinite(world.spirit) ? world.spirit : spiritCap) + spiritRate * dt);
  if (world.skillCd) for (const id of Object.keys(world.skillCd)) world.skillCd[id] = Math.max(0, world.skillCd[id] - dt);
  if (input.dodge && !player.dodgeCooldown && !player.attack) {
    player.dodge = .24;
    player.dodgeCooldown = 1.5;
    player.dodgeYaw = move ? Math.atan2(input.x, input.z) : player.yaw;
  }
  player.moving = move > 0 || player.dodge > 0;
  if (player.dodge) {
    player.yaw = player.dodgeYaw;
    player.x = clamp(player.x + Math.sin(player.yaw) * 16 * dt, WORLD_HALF);
    player.z = clamp(player.z + Math.cos(player.yaw) * 16 * dt, WORLD_HALF);
  } else if (move) {
    player.x = clamp(player.x + input.x / Math.max(1, move) * pace * dt, WORLD_HALF);
    player.z = clamp(player.z + input.z / Math.max(1, move) * pace * dt, WORLD_HALF);
    player.yaw = Math.atan2(input.x, input.z);
  }

  if (typeof input.skill === 'string' && input.skill && !player.dodge) castSkill(world, input, move, input.skill);

  if (input.interact && !sharedEncounter) prepareHunt(world);
  const site = chapters[encounterIndex(world)];
  const enemies = world.enemies;
  stepPiles(world, dt);

  if (isSafe(player)) {
    player.hp = Math.min(maxHealth(world), player.hp + dt * 18);
    if (input.bank) {
      const count = transferBank(world.carried, world.bank, input.bankItem);
      const item = Object.hasOwn(items, input.bankItem) ? items[input.bankItem].name : 'carried loot';
      world.notice = count ? 'Deposited ' + item + ' in the town bank.' : 'Nothing to deposit.';
    }
    if (input.withdraw) {
      const count = transferBank(world.bank, world.carried, input.bankItem);
      const item = Object.hasOwn(items, input.bankItem) ? items[input.bankItem].name : 'banked loot';
      world.notice = count ? 'Withdrew ' + item + '.' : 'Nothing to withdraw.';
    }
    if (input.craft) {
      world.notice = craftBlade(world.carried) ? 'Forged a Sparkite blade. Equip it from Hero for +8 attack damage.' :
        'To forge a Sparkite blade, carry 10 moonstone, 1 tomb fang, and 1 warden relic.';
    }
  } else if (input.bank || input.withdraw || input.craft) {
    world.notice = 'Return to a protected town to bank or craft.';
  }

  if (input.interact) {
    const loot = takeLoot(world.piles, player, world.carried);
    if (loot) world.notice = 'Looted ' + loot + '.';
    else if (isSafe(player)) world.notice = townAt(player).name + ' is protected. Bank your loot or forge a Sparkite blade.';
    else if (!site) world.notice = 'Return to any shrine to start a repeatable wilderness hunt.';
    else if (world.active) world.notice = 'Watch for enemies winding up. Move away, then counterattack.';
    else if (distance(player, site) > 4) world.notice = site.hint;
    else {
      const unmet = world.hunt !== null || !world.professions ? [] : (site.req || []).filter(r => levelForXp(world.professions.xp?.[r.skill] || 0) < r.level);
      if (unmet.length) {
        const names = unmet.map(r => `${SKILLS_RS.find(s => s.id === r.skill)?.name || r.skill} ${r.level}`).join(' & ');
        world.notice = site.name + ' requires ' + names + '. Train across MoonRock, then return.';
      } else {
        world.active = true;
        world.notice = 'Defend ' + site.location + '.';
      }
    }
  }

  const special = input.special && !player.special && !player.attack;
  if (!player.dodge && (special || (input.attack && !player.attack))) {
    player.attack = .48;
    player.casting = special;
    if (special) {
      player.special = 5;
      world.notice = kit.ability;
    }
    const pool = combatPool(world);
    if (pool.length && !input.pvp) {
      const targets = pool.filter(enemy => enemy.hp > 0 && canFight(player, enemy) && distance(player, enemy) <= kit.range + (special ? 2 : 0))
        .sort((a, b) => distance(player, a) - distance(player, b));
      const aimed = input.aimedEnemy;
      const landed = special ? targets : aimed ? targets.filter(enemy => enemy === aimed) : targets.slice(0, 1);
      if (landed.length) player.yaw = Math.atan2(landed[0].x - player.x, landed[0].z - player.z);
      player.combo = player.comboT > 0 ? Math.min(3, player.combo + 1) : 1;
      player.comboT = .9;
      const comboBase = COMBO_MULT[player.combo - 1] + (player.combo > 1 ? mods.comboBonus : 0);
      const furyMult = profBuffs?.fury > 0 ? 1.35 : 1;
      let mult = comboBase * (player.rally > 0 ? 1.5 : 1) * furyMult;
      const hadRiposte = player.riposte > 0;
      if (hadRiposte) mult *= 1.5;
      const critChance = mods.critChance + (profBuffs?.fury > 0 ? 0.12 : 0);
      const isCrit = landed.length > 0 && critChance > 0 && (world.forceCrit === true || Math.random() < critChance);
      if (isCrit) {
        mult *= 1.75;
        player.lastCrit = .75;
      }
      if (landed.length) {
        if (hadRiposte) player.riposte = 0;
        for (const enemy of landed) {
          const damage = Math.round((special ? kit.special : kit.attack) * mult) + 5 * world.chapter + gearDamage(world.carried, world.gear);
          applyDamage(enemy, damage, world.onDamage, isCrit);
          enemy.hurt = .2;
          enemy._aggro = true;
          if (!enemy.hp) applyKillRewards(world, enemy);
        }
      }
    }
  }
  if (!world.active || sharedEncounter) return;

  const hpBefore = player.hp;
  advanceEnemies(enemies, [player], dt, invulnerable, world.onDamage, (enemy, added = []) => {
    world.notice = added.length
      ? `${enemyLabel(enemy.id)} flies into a rage and calls its brood! Watch every wind-up.`
      : `${enemyLabel(enemy.id)} flies into a rage! Heavier strikes incoming — dodge the wind-ups.`;
  });
  if (player.hp < hpBefore) player.combo = 0;
  if (!player.hp) respawn(world);
  else if (enemies.every(enemy => !enemy.hp)) finishEncounter(world);
}

const BOSS_ADDS = {
  'bone-goliath': ['goblin-skeleton', 'goblin-skeleton'],
  'dwarven-thane': ['dwarf-outcast', 'dwarf-outcast'],
  'mire-beast': ['mire-toad', 'mire-toad'],
  'void-overlord': ['void-shade', 'void-shade'],
  'necro-titan': ['flaming-skull', 'flaming-skull'],
  'elven-necromancer': ['briar-sprite', 'briar-sprite']
};

export function advanceEnemies(enemies, players, dt, invulnerable = false, onDamage, onEnrage) {
  const targets = players.filter(player => player.hp > 0 && !isSafe(player));
  for (const enemy of enemies) {
    enemy.moving = false;
    if (!enemy.hp) {
      enemy.deadFor += dt;
      continue;
    }
    if (enemy.boss && !enemy.enraged && enemy.maxHp > 0 && enemy.hp <= enemy.maxHp / 2) {
      enemy.enraged = true;
      const brood = BOSS_ADDS[enemy.id] || [];
      const added = [];
      if (!enemy.summoned) {
        enemy.summoned = true;
        for (const [i, id] of brood.entries()) {
          const add = {
            id, x: enemy.x + 2 - i * 4, z: enemy.z + 2, homeX: enemy.x + 2 - i * 4, homeZ: enemy.z + 2,
            hp: 55, maxHp: 55, speed: 4.2, damage: 9, reach: 1.8,
            yaw: 0, cooldown: 1.5, windup: 0, hurt: 0, slow: 0, deadFor: 0, moving: false,
            uid: 'add-' + enemy.id + '-' + i, _summoned: true, _rewarded: false, respawn: 0, _aggro: true
          };
          enemies.push(add);
          added.push(add);
        }
      }
      onEnrage?.(enemy, added);
    }
    enemy.cooldown = Math.max(0, enemy.cooldown - dt);
    enemy.hurt = Math.max(0, enemy.hurt - dt);
    enemy.slow = Math.max(0, (enemy.slow || 0) - dt);
    const player = targets.reduce((nearest, candidate) =>
      !nearest || distance(enemy, candidate) < distance(enemy, nearest) ? candidate : nearest, null);
    if (!player) {
      enemy.windup = 0;
      continue;
    }
    const range = distance(player, enemy);
    if (enemy.windup > 0) {
      enemy.windup = Math.max(0, enemy.windup - dt);
      if (!enemy.windup) {
        for (const target of targets) {
          const inReach = canFight(enemy, target) && distance(enemy, target) <= enemy.reach + .25;
          if (target.dodge) {
            if (inReach) target.riposte = 3;
            continue;
          }
          if (!inReach) continue;
          if (target._thorns > 0) {
            applyDamage(enemy, Math.max(1, Math.round(enemy.damage * target._thorns)), onDamage);
          }
          let remaining = Math.round(enemy.damage * (enemy.enraged ? 1.5 : 1));
          const ward = target.ward;
          if (ward && ward.hp > 0) {
            ward.hp -= remaining;
            if (ward.hp < 0) {
              remaining = -ward.hp;
              ward.hp = 0;
            } else remaining = 0;
          }
          if (remaining <= 0) {
            target.hurt = Math.max(target.hurt, .1);
            continue;
          }
          if (!invulnerable || target !== player) applyDamage(target, remaining, onDamage, false, true);
          target.hurt = .28;
        }
      }
      continue;
    }
    enemy.yaw = Math.atan2(player.x - enemy.x, player.z - enemy.z);
    if (!enemy.hurt && range > enemy.reach) {
      const pace = enemy.speed * (enemy.slow > 0 ? .5 : 1) * (enemy.enraged ? 1.3 : 1);
      const next = {
        x: enemy.x + Math.sin(enemy.yaw) * pace * dt,
        z: enemy.z + Math.cos(enemy.yaw) * pace * dt
      };
      if (!isSafe(next)) {
        enemy.moving = true;
        Object.assign(enemy, next);
      }
    } else if (!enemy.hurt && !enemy.cooldown) {
      enemy.windup = enemy.reach >= 3 ? .85 : .48;
      enemy.cooldown = enemy.enraged ? 1.1 : 1.6;
    }
  }

}

export function respawn(world) {
  dropLoot(world.piles, world.player, world.carried, 'fallen adventurer’s pack');
  Object.assign(world, createWorld(world.race, world), {
    piles: world.piles,
    notice: 'You recovered in Three Roads. Everything you carried is on the ground where you fell — it crumbles in 5 minutes.'
  });
}

export function finishEncounter(world) {
  const site = chapters[encounterIndex(world)];
  const mult = talentMods(world).lootMult;
  world.active = false;
  if (world.hunt !== null) {
    const reward = Math.round(Math.ceil(site.reward / 2) * mult);
    world.hunt = null;
    world.enemies = [];
    world.carried.moonstone += reward;
    world.notice = 'Hunt complete. +' + reward + ' moonstone. Return to a shrine to hunt again.';
    return;
  }
  world.chapter++;
  world.complete = world.chapter === chapters.length;
  world.enemies = chapterEnemies(world.chapter);
  const reward = Math.round(site.reward * mult);
  world.carried.moonstone += reward;
  world.notice = site.clear + ' +' + reward + ' moonstone';
  world.player.hp = maxHealth(world);
  world.player.special = 0;
}
