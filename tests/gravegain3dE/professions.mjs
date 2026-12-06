import assert from 'node:assert/strict';
import {
  MATERIALS, RECIPES, RESOURCE_NODES, SKILLS_RS,
  attachProfessions, canCraft, craftRecipe, gatherNode, grantSkillXp,
  levelForXp, nearestNode, professionsSave, skillSummary, stepProfessions,
  totalLevel, useElixir, xpForLevel
} from '../../games/gravegain3dE/professions.js';
import { createWorld, maxHealth } from '../../games/gravegain3dE/simulation.js';
import { attachChronicle } from '../../games/gravegain3dE/chronicle.js';
import { WORLD_HALF } from '../../games/gravegain3dE/world.js';
import { isSafe } from '../../games/gravegain3dE/loot.js';

assert.equal(SKILLS_RS.length, 8);
assert.equal(Object.keys(MATERIALS).length, 25);
assert.equal(RESOURCE_NODES.length, 56);
assert.equal(RECIPES.length, 20);

// All 48 resource nodes live inside world bounds, outside town safe wards, and yield valid materials.
for (const node of RESOURCE_NODES) {
  assert(Math.abs(node.x) <= WORLD_HALF && Math.abs(node.z) <= WORLD_HALF, 'out of bounds: ' + node.id);
  assert(!isSafe(node), 'node inside town ward: ' + node.id);
  assert(SKILLS_RS.some(s => s.id === node.skill), 'invalid skill: ' + node.id);
  assert(Object.hasOwn(MATERIALS, node.yieldId), 'missing material: ' + node.yieldId);
  assert(node.reqLevel >= 1 && node.xp > 0 && node.respawn > 0, 'bad node params: ' + node.id);
}

// Level curves are strictly increasing and invert cleanly.
assert.equal(xpForLevel(1), 0);
for (let lvl = 2; lvl <= 20; lvl++) {
  assert(xpForLevel(lvl) > xpForLevel(lvl - 1), 'non-increasing xp at ' + lvl);
  assert.equal(levelForXp(xpForLevel(lvl)), lvl, 'inverse failed at ' + lvl);
}

const world = createWorld('orc');
attachChronicle(world, 'orc');
const prof = attachProfessions(world);
assert.equal(totalLevel(prof), 8);

// Gathering works on range, blocks during respawn cooldown, and doubles yield during Meteor Shower.
const vein = RESOURCE_NODES[0];
assert.equal(nearestNode(vein.x, vein.z)?.id, vein.id);
assert.equal(gatherNode(world, vein.id), false, 'too far initially');

world.player.x = vein.x;
world.player.z = vein.z;
assert.equal(gatherNode(world, vein.id, () => 0.5), true);
assert.equal(prof.bag[vein.yieldId], 1);
assert.equal(prof.gathered, 1);
assert.equal(gatherNode(world, vein.id), false, 'blocked by respawn cooldown');

stepProfessions(world, vein.respawn);
assert.equal(prof.cooldowns[vein.id], undefined);
world.wilderness = { event: { id: 'meteor' } };
assert.equal(gatherNode(world, vein.id, () => 0.5), true);
assert.equal(prof.bag[vein.yieldId], 3, 'meteor event grants 2x mining yield');

// Grant XP and test level-up notice.
assert.equal(grantSkillXp(world, 'smithing', xpForLevel(4)), true);
assert(levelForXp(prof.xp.smithing) >= 4);

// Smithing requires a town ward; Cooking and Alchemy work in the field.
prof.bag.sparkite_ore = 2;
prof.bag.slate_ore = 2;
const smelt = RECIPES.find(r => r.id === 'smelt_sparkite');
assert.equal(canCraft(world, smelt), false);
assert.equal(craftRecipe(world, 'smelt_sparkite'), false, 'smithing blocked outside town');

world.player.x = 0;
world.player.z = 0;
assert.equal(canCraft(world, smelt), true);
assert.equal(craftRecipe(world, 'smelt_sparkite'), true);
assert.equal(prof.bag.sparkite_bar, 1);

// Move outside ward and test Cooking & Alchemy crafting + Elixir effects.
world.player.x = 90;
world.player.z = 90;
prof.bag.moon_perch = 1;
prof.bag.glowcap_herb = 3;
prof.bag.foxglove_leaf = 3;
prof.bag.moon_dust = 2;
prof.bag.star_carp = 1;
prof.bag.heartwood_log = 1;
assert.equal(craftRecipe(world, 'cook_fishstew'), true);
assert.equal(world.carried.t_fishstew, 1);

assert.equal(craftRecipe(world, 'brew_spirit'), true);
assert.equal(grantSkillXp(world, 'alchemy', xpForLevel(3)), true);
assert.equal(craftRecipe(world, 'brew_ironbark'), true);
assert.equal(craftRecipe(world, 'brew_fury'), true);
assert.equal(grantSkillXp(world, 'cooking', xpForLevel(4)), true);
assert.equal(craftRecipe(world, 'cook_feast'), true);

world.spirit = 10;
assert.equal(useElixir(world, 'elixir_spirit', maxHealth), true);
assert.equal(world.spirit, 70);
assert.equal(prof.buffs.spirit, 30);

world.player.hp = 50;
assert.equal(useElixir(world, 'elixir_ironbark', maxHealth), true);
assert.equal(world.player.ward.hp, 80);
assert.equal(world.player.hp, 70);

assert.equal(useElixir(world, 'elixir_fury', maxHealth), true);
assert.equal(prof.buffs.fury, 25);

world.player.hp = 10;
assert.equal(useElixir(world, 'feast_carp', maxHealth), true);
assert.equal(world.player.hp, 100);
assert.equal(prof.buffs.feast, 35);

// Summary & save round-trip.
const summary = skillSummary(world);
assert.equal(summary.length, 8);
const saved = professionsSave(world);
const world2 = createWorld('orc');
const prof2 = attachProfessions(world2, saved);
assert.equal(prof2.xp.mining, prof.xp.mining);
assert.equal(prof2.bag.sparkite_bar, 1);
assert.equal(prof2.crafted, prof.crafted);

console.log('Professions verified: 8 skills, 25 materials, 56 nodes, 20 recipes, elixirs, and save round-trip.');
