/**
 * GraveGain Table Noise — Compact d6 Rules (v1)
 *
 * DESIGN PILLARS
 * 1. One die: every check, attack, and initiative uses a single six-sided die.
 * 2. Contested core: attacker rolls d6 + ATK vs defender d6 + DEF (or a static TN).
 * 3. Damage is also d6-based: weapon die + ATK bonus − DEF, minimum 1 (0 on miss).
 * 4. Natural 6 is a Compact Critical; natural 1 is a Seal Fumble.
 * 5. Abilities spend cooldown turns and resolve with the same d6 language.
 *
 * STATS (from GraveGain race + class)
 * - HP: class HP + race HP (min 1)
 * - ATK: class ATK + race ATK (min 0)
 * - DEF: class DEF + race DEF (min 0)
 * - SPD: class SPD + race SPD (min 1) — used for initiative and turn order
 *
 * TURN ORDER
 * - Each round, every living actor rolls Initiative = d6 + SPD.
 * - Higher goes first; ties break by SPD, then by stable id.
 *
 * ATTACK (Melee / Ranged / Ley — same math)
 * - Attacker: attackTotal = d6 + ATK (+ ability bonus if any)
 * - Defender: defenseTotal = d6 + DEF (+ shield? shield absorbs damage after hit)
 * - Hit if attackTotal > defenseTotal
 * - Critical (nat 6 on attack die): automatic hit; damage die is maximized to 6 before bonuses
 * - Fumble (nat 1 on attack die): automatic miss; attacker is Exposed (−1 DEF until their next turn)
 *
 * DAMAGE
 * - On hit: damage = damageDie + floor(ATK / 2) − DEF, minimum 1
 * - damageDie is d6 normally; on critical it is 6
 * - Shield absorbs damage first, then HP
 * - Overkill is allowed (HP floors at 0)
 *
 * STATIC CHECKS (explore / lore / salvage)
 * - Roll d6 + relevant stat vs Target Number (TN)
 * - Easy 3 · Standard 5 · Hard 7 · Legendary 9
 * - Critical success on nat 6; failure on nat 1 even if math would pass
 *
 * ABILITIES
 * - Each class has one ability with a cooldown in rounds (ticks down at round start)
 * - Kinds:
 *   - aoe: attack each living foe once with +bonus ATK for the roll
 *   - guard: gain shield and optional self-heal (no attack roll)
 *   - heal: restore heal HP to lowest-HP living ally (no attack roll)
 *
 * HEALING & REST
 * - Mend effects restore HP up to maxHp
 * - Between sectors, party may take a Compact Rest: each living PC heals floor(maxHp/4)
 *
 * WIN / LOSS
 * - Encounter won when all foes are at 0 HP
 * - Party wiped when all PCs are at 0 HP
 * - Boss encounters use the same rules with elevated enemy stats
 *
 * This module is pure: pass an rng() -> [0,1) for determinism.
 */

import { RACES, CLASSES, ENEMIES } from './data.js';

export const RULES_VERSION = '1.0.0-d6';

export const TN = Object.freeze({
  easy: 3,
  standard: 5,
  hard: 7,
  legendary: 9,
});

export function mulberry32(seed) {
  let a = seed | 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Roll one d6 using rng in [0,1). */
export function d6(rng) {
  return 1 + Math.floor(rng() * 6);
}

export function clamp(n, lo, hi) {
  return n < lo ? lo : n > hi ? hi : n;
}

export function buildHero({ name, raceId, classId, voice, id }) {
  const race = RACES[raceId] || RACES.human;
  const cls = CLASSES[classId] || CLASSES.warrior;
  const maxHp = Math.max(1, cls.hp + race.hp);
  return {
    id: id || `pc-${name}`,
    side: 'pc',
    name,
    voice,
    raceId: race.id,
    raceName: race.name,
    classId: cls.id,
    className: cls.name,
    emoji: cls.emoji,
    atk: Math.max(0, cls.atk + race.atk),
    def: Math.max(0, cls.def + race.def),
    spd: Math.max(1, cls.spd + race.spd),
    hp: maxHp,
    maxHp,
    shield: 0,
    exposed: 0,
    ability: { ...cls.ability, cdLeft: 0 },
    xp: 0,
    level: 1,
    alive: true,
  };
}

export function buildFoe(kindId, { scale = 0, id } = {}) {
  const base = ENEMIES[kindId] || ENEMIES.shambler;
  // Podcast pacing: keep fights punchy so the relay arc can finish on-mic.
  const hpScale = base.boss ? 0.72 : 0.85;
  const hp = Math.max(1, Math.round((base.hp + scale * 2) * hpScale));
  return {
    id: id || `foe-${kindId}-${Math.random().toString(36).slice(2, 7)}`,
    side: 'foe',
    kindId: base.id,
    name: base.name,
    emoji: base.emoji,
    boss: !!base.boss,
    atk: Math.max(1, base.atk + Math.floor(scale / 3) - (base.boss ? 1 : 0)),
    def: base.def,
    spd: Math.max(1, base.spd),
    hp,
    maxHp: hp,
    shield: 0,
    exposed: 0,
    xp: base.xp + scale,
    alive: true,
  };
}

export function rollInitiative(actor, rng) {
  const die = d6(rng);
  return {
    actorId: actor.id,
    die,
    total: die + actor.spd,
    spd: actor.spd,
  };
}

export function sortInitiative(rolls) {
  return rolls.slice().sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    if (b.spd !== a.spd) return b.spd - a.spd;
    return String(a.actorId).localeCompare(String(b.actorId));
  });
}

/**
 * Contested attack resolution.
 * @returns detailed result for podcast narration
 */
export function resolveAttack(attacker, defender, rng, { bonusAtk = 0, abilityName = null } = {}) {
  const atkDie = d6(rng);
  const defDie = d6(rng);
  const crit = atkDie === 6;
  const fumble = atkDie === 1;
  const attackTotal = atkDie + attacker.atk + bonusAtk;
  const defenseTotal = defDie + Math.max(0, defender.def - (defender.exposed > 0 ? 1 : 0));

  let hit = attackTotal > defenseTotal;
  if (crit) hit = true;
  if (fumble) hit = false;

  let damageDie = 0;
  let damage = 0;
  let absorbed = 0;
  let hpLost = 0;

  if (hit) {
    damageDie = crit ? 6 : d6(rng);
    const raw = damageDie + Math.floor(attacker.atk / 2) - defender.def;
    damage = Math.max(1, raw);
    const afterShield = applyDamage(defender, damage);
    absorbed = afterShield.absorbed;
    hpLost = afterShield.hpLost;
  } else if (fumble) {
    attacker.exposed = 1;
  }

  return {
    type: 'attack',
    abilityName,
    attackerId: attacker.id,
    attackerName: attacker.name,
    defenderId: defender.id,
    defenderName: defender.name,
    atkDie,
    defDie,
    attackTotal,
    defenseTotal,
    crit,
    fumble,
    hit,
    damageDie,
    damage: hit ? damage : 0,
    absorbed,
    hpLost,
    defenderHp: defender.hp,
    defenderMaxHp: defender.maxHp,
    killed: hit && !defender.alive,
  };
}

export function applyDamage(target, amount) {
  let left = Math.max(0, amount | 0);
  let absorbed = 0;
  if (target.shield > 0 && left > 0) {
    absorbed = Math.min(target.shield, left);
    target.shield -= absorbed;
    left -= absorbed;
  }
  const hpLost = Math.min(target.hp, left);
  target.hp -= hpLost;
  if (target.hp <= 0) {
    target.hp = 0;
    target.alive = false;
  }
  return { absorbed, hpLost, total: absorbed + hpLost };
}

export function applyHeal(target, amount) {
  if (!target.alive && amount > 0) {
    // Field revive is out of scope; only living targets heal.
  }
  if (!target.alive) return { healed: 0 };
  const before = target.hp;
  target.hp = Math.min(target.maxHp, target.hp + Math.max(0, amount | 0));
  return { healed: target.hp - before, hp: target.hp };
}

export function resolveStaticCheck(actor, rng, { stat = 'atk', tn = TN.standard, label = 'check' } = {}) {
  const die = d6(rng);
  const bonus = actor[stat] || 0;
  const total = die + bonus;
  const crit = die === 6;
  const fumble = die === 1;
  let success = total >= tn;
  if (crit) success = true;
  if (fumble) success = false;
  return {
    type: 'check',
    label,
    actorId: actor.id,
    actorName: actor.name,
    die,
    bonus,
    total,
    tn,
    crit,
    fumble,
    success,
  };
}

export function tickCooldowns(actors) {
  for (const a of actors) {
    if (!a.ability) continue;
    if (a.ability.cdLeft > 0) a.ability.cdLeft -= 1;
    if (a.exposed > 0) a.exposed -= 1;
  }
}

export function canUseAbility(actor) {
  return !!(actor?.alive && actor.ability && actor.ability.cdLeft <= 0);
}

/**
 * Resolve a class ability. Mutates combatants. Returns event list.
 */
export function resolveAbility(actor, allies, foes, rng) {
  if (!canUseAbility(actor)) return [];
  const ab = actor.ability;
  ab.cdLeft = ab.cd;
  const events = [];

  if (ab.kind === 'guard') {
    actor.shield += ab.shield || 0;
    const heal = applyHeal(actor, ab.heal || 0);
    events.push({
      type: 'ability',
      kind: 'guard',
      abilityName: ab.name,
      actorId: actor.id,
      actorName: actor.name,
      shield: ab.shield || 0,
      healed: heal.healed,
      hp: actor.hp,
      roll: null,
      damage: 0,
    });
    return events;
  }

  if (ab.kind === 'heal') {
    const living = allies.filter((a) => a.alive);
    living.sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
    const target = living[0] || actor;
    const heal = applyHeal(target, ab.heal || 0);
    events.push({
      type: 'ability',
      kind: 'heal',
      abilityName: ab.name,
      actorId: actor.id,
      actorName: actor.name,
      targetId: target.id,
      targetName: target.name,
      healed: heal.healed,
      hp: target.hp,
      damage: heal.healed,
      roll: null,
    });
    return events;
  }

  // aoe
  const livingFoes = foes.filter((f) => f.alive);
  for (const foe of livingFoes) {
    const result = resolveAttack(actor, foe, rng, {
      bonusAtk: ab.bonus || 0,
      abilityName: ab.name,
    });
    if (ab.slow && foe.alive) foe.exposed = Math.max(foe.exposed, 1);
    events.push({ ...result, type: 'ability_attack', abilityName: ab.name, kind: 'aoe' });
  }
  if (!livingFoes.length) {
    events.push({
      type: 'ability',
      kind: 'aoe',
      abilityName: ab.name,
      actorId: actor.id,
      actorName: actor.name,
      note: 'No living foes in reach',
      damage: 0,
      roll: null,
    });
  }
  return events;
}

export function compactRest(party) {
  const events = [];
  for (const pc of party) {
    if (!pc.alive) continue;
    const amount = Math.max(1, Math.floor(pc.maxHp / 4));
    const heal = applyHeal(pc, amount);
    pc.shield = 0;
    pc.exposed = 0;
    events.push({
      type: 'rest',
      actorId: pc.id,
      actorName: pc.name,
      healed: heal.healed,
      hp: pc.hp,
    });
  }
  return events;
}

export function xpToLevel(level) {
  return 8 + level * 6;
}

export function grantXp(hero, amount) {
  if (!hero.alive) return { leveled: false };
  hero.xp += amount;
  let leveled = false;
  while (hero.xp >= xpToLevel(hero.level)) {
    hero.xp -= xpToLevel(hero.level);
    hero.level += 1;
    hero.maxHp += 2;
    hero.hp = Math.min(hero.maxHp, hero.hp + 2);
    hero.atk += hero.level % 2 === 0 ? 1 : 0;
    leveled = true;
  }
  return { leveled, level: hero.level, xp: hero.xp };
}

/** Human-readable rules card for the UI. */
export const RULES_CARD = `
Compact d6 Rules (GraveGain Table Noise)
• One d6 for initiative, attacks, checks, and damage.
• Attack: d6+ATK vs d6+DEF. Higher wins. Tie = miss.
• Nat 6 = Compact Critical (auto-hit, damage die = 6).
• Nat 1 = Seal Fumble (auto-miss, −1 DEF until your next turn).
• Damage on hit: d6 + ⌊ATK/2⌋ − DEF (min 1). Shield absorbs first.
• Checks: d6 + stat vs TN (Easy 3 / Standard 5 / Hard 7 / Legendary 9).
• Abilities: one per class, cooldown in rounds (AoE / Guard / Heal).
• Between sectors: Compact Rest heals ⌊maxHP/4⌋.
• Win: all foes at 0 HP. Loss: all PCs at 0 HP.
`.trim();
