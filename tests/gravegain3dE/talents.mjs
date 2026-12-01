import assert from 'node:assert/strict';
import {
  TALENT_TREES, attachTalents, availableTalentPoints, respecTalents,
  spendTalent, spentTalentPoints, talentMods, talentsSave, totalTalentPoints
} from '../../games/gravegain3dE/talents.js';
import { createWorld, maxHealth, stepWorld } from '../../games/gravegain3dE/simulation.js';
import { attachChronicle } from '../../games/gravegain3dE/chronicle.js';
import { SPIRIT_MAX } from '../../games/gravegain3dE/skills.js';

assert.equal(TALENT_TREES.length, 3);
assert.equal(TALENT_TREES.reduce((sum, t) => sum + t.talents.length, 0), 12);

const world = createWorld('orc');
attachChronicle(world, 'orc');
attachTalents(world);

assert.equal(totalTalentPoints(world), 1);
assert.equal(spentTalentPoints(world), 0);
assert.equal(availableTalentPoints(world), 1);

// Iron Skin scales maxHealth by +10% per rank.
const baseHp = maxHealth(world);
assert.equal(baseHp, 120);
assert.equal(spendTalent(world, 'iron-skin'), true);
assert.equal(maxHealth(world), 132);
assert.equal(availableTalentPoints(world), 0);
assert.equal(spendTalent(world, 'keen-edge'), false, 'cannot spend when out of points');

// Grant bonus points and test maxRank cap (3), Windstep, Spirit Well, Aegis, Keen Edge, Thorns, Bloodlust.
world.talents.bonus = 15;
assert.equal(spendTalent(world, 'iron-skin'), true);
assert.equal(spendTalent(world, 'iron-skin'), true);
assert.equal(spendTalent(world, 'iron-skin'), false, 'capped at rank 3');
assert.equal(maxHealth(world), Math.round(120 * 1.3));

assert.equal(spendTalent(world, 'wind-step'), true);
assert.equal(spendTalent(world, 'spirit-well'), true);
assert.equal(spendTalent(world, 'aegis'), true);
assert.equal(spendTalent(world, 'keen-edge'), true);
assert.equal(spendTalent(world, 'thorns'), true);
assert.equal(spendTalent(world, 'bloodlust'), true);

// Windstep boosts move distance; Spirit Well expands Spirit pool above SPIRIT_MAX.
const baseWorld = createWorld('orc');
attachTalents(baseWorld);
baseWorld.player.x = 90;
baseWorld.player.z = 90;
stepWorld(baseWorld, { x: 0, z: 1 }, 0.5);
const baseMoved = baseWorld.player.z - 90;

world.player.x = 90;
world.player.z = 90;
world.spirit = SPIRIT_MAX + 50;
stepWorld(world, { x: 0, z: 1 }, 0.5);
const fastMoved = world.player.z - 90;
assert(fastMoved > baseMoved, 'wind-step increased movement speed');
assert.equal(world.spirit, SPIRIT_MAX + 20, 'spirit-well cap applied');

// Stone Aegis increases Bulwark ward shield strength by +30% at rank 1.
world.spirit = 100;
stepWorld(world, { x: 0, z: 0, skill: 'bulwark' }, 0.05);
assert.equal(world.player.ward.hp, Math.round(40 * 1.3));

// Keen Edge guarantees 1.75x critical hit when forceCrit is set.
world.player.x = 90;
world.player.z = 90;
world.player.attack = 0;
world.active = true;
world.forceCrit = true;
world.enemies = [
  {
    id: 'tomb-spider', x: 90, z: 91, hp: 500, damage: 100, speed: 0,
    reach: 2.0, cooldown: 0, windup: 0.05, hurt: 0, slow: 0, deadFor: 0
  },
  {
    id: 'tomb-spider', x: 90, z: 105, hp: 500, damage: 1, speed: 0,
    reach: 1.0, cooldown: 0, windup: 0, hurt: 0, slow: 0, deadFor: 0
  }
];
stepWorld(world, { x: 0, z: 0, attack: true }, 0.02);
assert(world.player.lastCrit > 0, 'critical strike timer set');
assert.equal(world.enemies[0].hp, 500 - Math.round(36 * 1.75));
world.forceCrit = false;

// Thorns reflects 15% of incoming melee hits when enemy finishes windup.
const preReflectHp = world.enemies[0].hp;
world.player.ward = null;
world.player.hp = 130;
stepWorld(world, { x: 0, z: 0 }, 0.05);
assert.equal(world.enemies[0].hp, preReflectHp - 15, 'thorns reflected 15% of 100 dmg');
assert.equal(world.player.hp, 30, 'melee hit landed');

// Bloodlust heals 6% maxHealth on kill.
world.player.hp = 40;
world.player.attack = 0;
world.enemies[0].hp = 10;
world.enemies[0].hurt = 0;
stepWorld(world, { x: 0, z: 0, attack: true }, 0.05);
assert.equal(world.enemies[0].hp, 0);
assert.equal(world.player.hp, 40 + Math.ceil(maxHealth(world) * 0.06));
world.active = false;

// Respec is blocked outside town, succeeds in town, and refunds all points.
assert.equal(respecTalents(world), false, 'cannot respec outside town');
world.player.x = 0;
world.player.z = 0;
assert.equal(respecTalents(world), true);
assert.equal(spentTalentPoints(world), 0);
assert.equal(talentMods(world).hpMult, 1);

// Save round-trip preserves bonus and spent ranks.
spendTalent(world, 'fortune');
const saved = talentsSave(world);
const world2 = createWorld('orc');
attachTalents(world2, saved);
assert.equal(world2.talents.bonus, 15);
assert.equal(world2.talents.ranks.fortune, 1);

console.log('Talents verified: 3 trees, 12 talents, Iron Skin, Windstep, Spirit Well, Aegis, Keen Edge crits, Thorns, Bloodlust, respec & save.');
