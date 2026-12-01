import { canFight, gearDamage, isSafe } from './loot.js';
import { advanceEnemies, chapterEnemies, createWorld, distance, encounterIndex, finishEncounter, prepareHunt, races, respawn, stepWorld } from './simulation.js';

import { chapters } from './campaign.js';

const fixedStep = 1 / 60;
const axis = value => Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0;

// The realm owns positions, cooldowns, banks and ground loot. Callers supply
// authenticated player IDs and input intents; snapshots never share live state.
export function createRealm(savedPiles = []) {
  const players = new Map();
  const piles = structuredClone(savedPiles);
  const encounters = chapters.map((_, index) => chapterEnemies(index));
  const started = new Set();

  function join(id, race, saved) {
    if (players.has(id) || !Object.hasOwn(races, race)) return false;
    const world = createWorld(race, saved);
    if (Number.isFinite(saved?.position?.x) && Number.isFinite(saved.position.z)) {
      world.player.x = saved.position.x;
      world.player.z = saved.position.z;
    }
    if (!isSafe(world.player) && Number.isFinite(saved?.hp)) {
      world.player.hp = Math.max(1, Math.min(world.player.hp, saved.hp));
    }
    world.piles = piles;
    players.set(id, world);
    return true;
  }

  function step(intents) {
    const strikes = [];
    for (const [id, world] of players) {
      const input = intents.get(id);
      if (input?.interact) prepareHunt(world);
      world.enemies = encounters[encounterIndex(world)] ?? [];
      const target = players.get(input?.target);
      const pvp = Boolean(target && target !== world);
      const previousPlayer = world.player;
      const previousAttack = previousPlayer.attack;
      stepWorld(world, {
        x: axis(input?.x), z: axis(input?.z),
        attack: input?.attack === true, special: input?.special === true,
        interact: input?.interact === true, bank: input?.bank === true,
        withdraw: input?.withdraw === true, bankItem: input?.bankItem,
        craft: input?.craft === true, dodge: input?.dodge === true, pvp,
        aimedEnemy: Number.isInteger(input?.enemyIndex) && input?.enemyEncounter === encounterIndex(world)
          ? world.enemies[input.enemyIndex] : undefined
      }, fixedStep, true);
      if (pvp && previousPlayer === world.player && previousAttack <= fixedStep && world.player.attack === .48) {
        strikes.push({ world, target });
      }
    }

    const damage = new Map();
    for (const { world, target } of strikes) {
      const attacker = world.player;
      const defender = target.player;
      const kit = races[world.race];
      const range = kit.range + (attacker.casting ? 2 : 0);
      if (defender.dodge || !canFight(attacker, defender) || distance(attacker, defender) > range) continue;
      attacker.yaw = Math.atan2(defender.x - attacker.x, defender.z - attacker.z);
      const amount = (attacker.casting ? kit.special : kit.attack) + 5 * world.chapter + gearDamage(world.carried, world.gear);
      damage.set(target, (damage.get(target) ?? 0) + amount);
    }

    for (const [world, amount] of damage) {
      world.player.hp = Math.max(0, world.player.hp - amount);
      world.player.hurt = .28;
      if (world.player.hp) continue;
      respawn(world);
    }

    for (const [index, enemies] of encounters.entries()) {
      const participants = [...players.values()].filter(world => encounterIndex(world) === index && world.active);
      if (!participants.length) {
        if (started.delete(index)) encounters[index] = chapterEnemies(index);
        continue;
      }
      started.add(index);
      advanceEnemies(enemies, participants.map(world => world.player), fixedStep);
      for (const world of participants) {
        if (!world.player.hp) respawn(world);
        else if (enemies.every(enemy => !enemy.hp)) {
          if (isSafe(world.player)) {
            world.active = false;
            world.hunt = null;
          }
          else finishEncounter(world);
        }
      }
    }
  }
  function snapshot(id) {
    const world = players.get(id);
    if (!world) return null;
    const nearby = [...players].filter(([peerId, peer]) => peerId !== id && distance(world.player, peer.player) <= 35);
    return structuredClone({
      ...world, enemies: encounters[encounterIndex(world)] ?? [],
      peers: nearby.map(([peerId, peer]) => ({ id: peerId, race: peer.race, ...peer.player }))
    });
  }

  function progress(id) {
    const world = players.get(id);
    if (!world) return null;
    return structuredClone({
      race: world.race, chapter: world.chapter, carried: world.carried, bank: world.bank,
      position: { x: world.player.x, z: world.player.z }, hp: world.player.hp
    });
  }

  return {
    join, step, snapshot, progress,
    groundLoot: () => structuredClone(piles),
    leave(id) {
      const world = players.get(id);
      if (world && !isSafe(world.player)) respawn(world);
      const saved = progress(id);
      players.delete(id);
      return saved;
    }
  };
}

