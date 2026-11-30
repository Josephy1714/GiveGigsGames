import { chapters } from './campaign.js';
import { distance } from './geometry.js';
import { canFight, city, craftBlade, dropLoot, emptyGear, enemyLoot, gearDamage, gearHaste, gearVitality, inventory, isSafe, items, takeLoot, townAt, transferBank } from './loot.js';
export { distance, heightAt } from './geometry.js';

export const races = {
  orc: { hp: 120, speed: 6.9, attack: 36, special: 64, range: 3.8, ability: 'Cleaving swing' },
  dwarf: { hp: 145, speed: 6.4, attack: 31, special: 55, range: 3.6, ability: 'Sparkite shockwave' },
  elf: { hp: 100, speed: 7.7, attack: 28, special: 50, range: 6.2, ability: 'Moonstone flare' }
};

const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

export function chapterEnemies(chapter) {
  return (chapters[chapter]?.enemies ?? []).map(spawn => ({
    ...spawn, yaw: 0, cooldown: 0, windup: 0, hurt: 0, deadFor: 0, moving: false
  }));
}

export const maxHealth = world => races[world.race].hp + 12 * world.chapter +
  (Number.isFinite(world.vitality) ? world.vitality : 0) + gearVitality(world.gear);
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
    piles: Array.isArray(progress.piles) ? progress.piles.filter(pile => pile && Number.isFinite(pile.x) &&
      Number.isFinite(pile.z) && typeof pile.label === 'string').map(pile => ({
        x: pile.x, z: pile.z, label: pile.label, contents: inventory(pile.contents)
      })) : [],
    player: {
      x: checkpoint.x, z: checkpoint.z, yaw: 0, hp: 0, attack: 0, special: 0,
      casting: false, hurt: 0, moving: false, dodge: 0, dodgeCooldown: 0, dodgeYaw: 0
    },
    enemies: chapterEnemies(chapter)
  };
  world.player.hp = maxHealth(world);
  return world;
}

export function stepWorld(world, input, dt, sharedEncounter = false) {
  const { player } = world;
  const kit = races[world.race];
  const pace = kit.speed * (world.mount ? 1.38 : 1) * (Number(world.haste) > 1 ? Number(world.haste) : 1) * gearHaste(world.gear);
  const move = Math.hypot(input.x, input.z);
  player.attack = Math.max(0, player.attack - dt);
  player.special = Math.max(0, player.special - dt);
  player.hurt = Math.max(0, player.hurt - dt);
  player.dodge = Math.max(0, player.dodge - dt);
  player.dodgeCooldown = Math.max(0, player.dodgeCooldown - dt);
  if (input.dodge && !player.dodgeCooldown && !player.attack) {
    player.dodge = .24;
    player.dodgeCooldown = 1.5;
    player.dodgeYaw = move ? Math.atan2(input.x, input.z) : player.yaw;
  }
  player.moving = move > 0 || player.dodge > 0;
  if (player.dodge) {
    player.yaw = player.dodgeYaw;
    player.x = clamp(player.x + Math.sin(player.yaw) * 16 * dt, 43);
    player.z = clamp(player.z + Math.cos(player.yaw) * 16 * dt, 43);
  } else if (move) {
    player.x = clamp(player.x + input.x / Math.max(1, move) * pace * dt, 43);
    player.z = clamp(player.z + input.z / Math.max(1, move) * pace * dt, 43);
    player.yaw = Math.atan2(input.x, input.z);
  }

  if (input.interact && !sharedEncounter) prepareHunt(world);
  const site = chapters[encounterIndex(world)];
  const enemies = world.enemies;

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
      world.active = true;
      world.notice = 'Defend ' + site.location + '.';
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
    if (world.active && !input.pvp) {
      const targets = enemies.filter(enemy => enemy.hp > 0 && canFight(player, enemy) && distance(player, enemy) <= kit.range + (special ? 2 : 0))
        .sort((a, b) => distance(player, a) - distance(player, b));
      if (targets.length) player.yaw = Math.atan2(targets[0].x - player.x, targets[0].z - player.z);
      for (const enemy of special ? targets : targets.slice(0, 1)) {
        const damage = (special ? kit.special : kit.attack) + 5 * world.chapter + gearDamage(world.carried, world.gear);
        enemy.hp = Math.max(0, enemy.hp - damage);
        enemy.hurt = .2;
        if (!enemy.hp) {
          dropLoot(world.piles, enemy, inventory(enemyLoot(enemy.id)), enemy.id.replaceAll('-', ' '));
        }
      }
    }
  }
  if (!world.active || sharedEncounter) return;

  advanceEnemies(enemies, [player], dt);
  if (!player.hp) respawn(world);
  else if (enemies.every(enemy => !enemy.hp)) finishEncounter(world);
}

export function advanceEnemies(enemies, players, dt) {
  const targets = players.filter(player => player.hp > 0 && !isSafe(player));
  for (const enemy of enemies) {
    enemy.moving = false;
    if (!enemy.hp) {
      enemy.deadFor += dt;
      continue;
    }
    enemy.cooldown = Math.max(0, enemy.cooldown - dt);
    enemy.hurt = Math.max(0, enemy.hurt - dt);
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
          if (target.dodge || !canFight(enemy, target) || distance(enemy, target) > enemy.reach + .25) continue;
          target.hp = Math.max(0, target.hp - enemy.damage);
          target.hurt = .28;
        }
      }
      continue;
    }
    enemy.yaw = Math.atan2(player.x - enemy.x, player.z - enemy.z);
    if (!enemy.hurt && range > enemy.reach) {
      const next = {
        x: enemy.x + Math.sin(enemy.yaw) * enemy.speed * dt,
        z: enemy.z + Math.cos(enemy.yaw) * enemy.speed * dt
      };
      if (!isSafe(next)) {
        enemy.moving = true;
        Object.assign(enemy, next);
      }
    } else if (!enemy.hurt && !enemy.cooldown) {
      enemy.windup = enemy.reach >= 3 ? .85 : .48;
      enemy.cooldown = 1.6;
    }
  }

}

export function respawn(world) {
  dropLoot(world.piles, world.player, world.carried, 'fallen adventurer’s pack');
  Object.assign(world, createWorld(world.race, world), {
    piles: world.piles,
    notice: 'You recovered in Three Roads. Everything you carried is on the ground where you fell.'
  });
}

export function finishEncounter(world) {
  const site = chapters[encounterIndex(world)];
  world.active = false;
  if (world.hunt !== null) {
    const reward = Math.ceil(site.reward / 2);
    world.hunt = null;
    world.enemies = [];
    world.carried.moonstone += reward;
    world.notice = 'Hunt complete. +' + reward + ' moonstone. Return to a shrine to hunt again.';
    return;
  }
  world.chapter++;
  world.complete = world.chapter === chapters.length;
  world.enemies = chapterEnemies(world.chapter);
  world.carried.moonstone += site.reward;
  world.notice = site.clear + ' +' + site.reward + ' moonstone';
  world.player.hp = maxHealth(world);
  world.player.special = 0;
}
