import assert from 'node:assert/strict';
import {
  MATERIALS, RECIPES, RESOURCE_NODES, SKILLS_RS,
  attachProfessions, canCraft, craftRecipe, gatherNode, grantSkillXp,
  levelForXp, nearestNode, professionsSave, skillSummary, stepProfessions,
  totalLevel, useElixir, xpForLevel
} from '../../games/gravegain3dE/professions.js';
import { items, isSafe } from '../../games/gravegain3dE/loot.js';
import { WORLD_HALF } from '../../games/gravegain3dE/world.js';
import { roadFactor } from '../../games/gravegain3dE/world-roads.js';
import { createWorld, maxHealth } from '../../games/gravegain3dE/simulation.js';
import { attachChronicle } from '../../games/gravegain3dE/chronicle.js';

// Elite endgame: 8 elite gathering nodes + 4 elite recipes appended to the
// profession tables. Baseline = everything added before this endgame.
const ELITE_NODE_IDS = [
  'elite-mine-1', 'elite-mine-2',
  'elite-wood-1', 'elite-wood-2',
  'elite-fish-1', 'elite-fish-2',
  'elite-herb-1', 'elite-herb-2'
];
const ELITE_RECIPE_IDS = ['smith_thane', 'smith_crownplate', 'cook_grandfeast', 'brew_grandfury'];
const HIGH_TIER_MATS = new Set(['moon_ore', 'heartwood_log', 'sparkite_bar', 'moon_dust']);

const eliteNodes = ELITE_NODE_IDS.map(id => {
  const node = RESOURCE_NODES.find(n => n.id === id);
  assert(node, 'missing elite node: ' + id);
  return node;
});
const baseNodes = RESOURCE_NODES.filter(n => !ELITE_NODE_IDS.includes(n.id));
const eliteRecipes = ELITE_RECIPE_IDS.map(id => {
  const recipe = RECIPES.find(r => r.id === id);
  assert(recipe, 'missing elite recipe: ' + id);
  return recipe;
});
const baseRecipes = RECIPES.filter(r => !ELITE_RECIPE_IDS.includes(r.id));

// ---- Table totals & id uniqueness ----
assert.equal(baseNodes.length, 48, 'baseline node count moved');
assert.equal(baseRecipes.length, 16, 'baseline recipe count moved');
assert.equal(RESOURCE_NODES.length, 56);
assert.equal(RECIPES.length, 20);
assert.equal(new Set(RESOURCE_NODES.map(n => n.id)).size, RESOURCE_NODES.length, 'duplicate node id');
assert.equal(new Set(RECIPES.map(r => r.id)).size, RECIPES.length, 'duplicate recipe id');

// ---- XP curve untouched ----
assert.equal(xpForLevel(6), 568);
assert.equal(xpForLevel(7), 750);
assert.equal(xpForLevel(8), 953);

// ---- A. Elite nodes: placement, validity, elite tuning ----
for (const node of eliteNodes) {
  assert(Math.abs(node.x) <= 465 && Math.abs(node.z) <= 465, 'outside +/-465: ' + node.id);
  assert(Math.abs(node.x) <= WORLD_HALF && Math.abs(node.z) <= WORLD_HALF, 'out of bounds: ' + node.id);
  assert(!isSafe(node), 'node inside town ward: ' + node.id);
  assert.equal(roadFactor(node.x, node.z), 0, 'node on/near a road: ' + node.id);
  assert(SKILLS_RS.some(s => s.id === node.skill), 'invalid skill: ' + node.id);
  assert(Object.hasOwn(MATERIALS, node.yieldId), 'missing material: ' + node.yieldId);
  assert(node.reqLevel >= 6 && node.reqLevel <= 8, 'elite reqLevel out of 6-8: ' + node.id);
  assert(node.xp > 0 && node.respawn > 0, 'bad node params: ' + node.id);
  const baseBest = Math.max(...baseNodes.filter(n => n.skill === node.skill).map(n => n.xp));
  assert(node.xp > baseBest, `${node.id} xp ${node.xp} not above baseline best ${baseBest}`);
  assert(node.xp <= 200, 'unreasonable elite node xp: ' + node.id);
  for (const other of RESOURCE_NODES) {
    if (other.id === node.id) continue;
    assert(Math.hypot(other.x - node.x, other.z - node.z) > 10, `${node.id} stacked on ${other.id}`);
  }
}
// One elite node per gathering skill at req 6, plus a req 7/8 step-up.
for (const skill of ['mining', 'woodcutting', 'fishing', 'herbalism']) {
  const reqs = eliteNodes.filter(n => n.skill === skill).map(n => n.reqLevel).sort();
  assert.equal(reqs.length, 2, 'expected 2 elite nodes for ' + skill);
  assert.equal(reqs[0], 6);
  assert(reqs[1] >= 7 && reqs[1] <= 8);
}

// ---- B. Elite recipes: inputs exist, outputs exist, XP commensurate ----
for (const recipe of eliteRecipes) {
  assert(SKILLS_RS.some(s => s.id === recipe.skill), 'invalid skill: ' + recipe.id);
  assert(recipe.reqLevel >= 6 && recipe.reqLevel <= 8, 'elite reqLevel out of 6-8: ' + recipe.id);
  assert(recipe.xp > 0, 'bad recipe xp: ' + recipe.id);
  assert(Object.keys(recipe.inputs).length > 0, 'empty inputs: ' + recipe.id);
  for (const [mat, qty] of Object.entries(recipe.inputs)) {
    assert(Object.hasOwn(MATERIALS, mat), `missing input material ${mat} in ${recipe.id}`);
    assert(qty >= 1, `bad input qty ${mat} in ${recipe.id}`);
  }
  assert(Object.keys(recipe.inputs).some(m => HIGH_TIER_MATS.has(m)), 'no high-tier input: ' + recipe.id);
  if (recipe.outMat) {
    for (const [mat, qty] of Object.entries(recipe.outMat)) {
      assert(Object.hasOwn(MATERIALS, mat), `missing output material ${mat} in ${recipe.id}`);
      assert(qty >= 1, `bad output qty ${mat} in ${recipe.id}`);
    }
  }
  if (recipe.outItem) {
    for (const [itemId, qty] of Object.entries(recipe.outItem)) {
      assert(Object.hasOwn(items, itemId), `missing output item ${itemId} in ${recipe.id}`);
      assert(qty >= 1, `bad output qty ${itemId} in ${recipe.id}`);
    }
  }
  assert(recipe.outMat || recipe.outItem, 'recipe has no output: ' + recipe.id);
  const baseBest = Math.max(...baseRecipes.filter(r => r.skill === recipe.skill).map(r => r.xp));
  assert(recipe.xp >= baseBest, `${recipe.id} xp ${recipe.xp} below baseline best ${baseBest}`);
}

// ---- C. Reachability: every elite requirement is earnable from lower-tier content ----
// Staged proof: to reach reqLevel L, grind only baseline entries with reqLevel < L.
function baselineRate(skill, belowReq, table) {
  const pool = table.filter(e => e.skill === skill && e.reqLevel < belowReq);
  assert(pool.length > 0, `no baseline path to ${skill} ${belowReq}`);
  return Math.max(...pool.map(e => e.xp));
}
for (const node of eliteNodes) {
  const rate = baselineRate(node.skill, node.reqLevel, baseNodes);
  const actions = Math.ceil(xpForLevel(node.reqLevel) / rate);
  assert(actions <= 60, `${node.id} unreachable: ${actions} baseline gathers to level ${node.reqLevel}`);
}
for (const recipe of eliteRecipes) {
  const rate = baselineRate(recipe.skill, recipe.reqLevel, baseRecipes);
  const actions = Math.ceil(xpForLevel(recipe.reqLevel) / rate);
  assert(actions <= 60, `${recipe.id} unreachable: ${actions} baseline crafts to level ${recipe.reqLevel}`);
}

// ---- D. Elite recipes work end to end ----
{
  const world = createWorld('orc');
  attachChronicle(world, 'orc');
  const prof = attachProfessions(world);

  // Smithing stays town-gated at the top tier too.
  world.player.x = 0;
  world.player.z = 0;
  assert.equal(grantSkillXp(world, 'smithing', xpForLevel(7)), true);
  prof.bag.sparkite_bar = 5;
  prof.bag.moon_ore = 2;
  assert.equal(canCraft(world, RECIPES.find(r => r.id === 'smith_thane')), true);
  assert.equal(craftRecipe(world, 'smith_thane', () => 0.5), true);
  assert.equal(world.carried.blade_thane, 1);
  assert.equal(canCraft(world, RECIPES.find(r => r.id === 'smith_crownplate')), false, 'req 8 locked at 7');
  assert.equal(grantSkillXp(world, 'smithing', xpForLevel(8)), true);
  prof.bag.sparkite_bar = 6;
  prof.bag.moon_dust = 3;
  prof.bag.moon_ore = 1;
  assert.equal(craftRecipe(world, 'smith_crownplate', () => 0.5), true);
  assert.equal(world.carried.a_crownplate, 1);

  // Cooking & alchemy elite crafts work in the field.
  world.player.x = 90;
  world.player.z = 90;
  assert.equal(grantSkillXp(world, 'cooking', xpForLevel(8)), true);
  prof.bag.star_carp = 2;
  prof.bag.foxglove_leaf = 2;
  prof.bag.moon_dust = 1;
  assert.equal(craftRecipe(world, 'cook_grandfeast', () => 0.5), true);
  assert.equal(prof.bag.feast_carp, 2);
  assert.equal(grantSkillXp(world, 'alchemy', xpForLevel(7)), true);
  prof.bag.foxglove_leaf = 3;
  prof.bag.moon_dust = 2;
  prof.bag.sparkite_ore = 1;
  assert.equal(craftRecipe(world, 'brew_grandfury', () => 0.5), true);
  assert.equal(prof.bag.elixir_fury, 2);

  // Elite nodes gather with the standard rules.
  const deep = RESOURCE_NODES.find(n => n.id === 'elite-mine-2');
  world.player.x = deep.x;
  world.player.z = deep.z;
  assert.equal(gatherNode(world, deep.id, () => 0.5), false, 'req 8 mining locked at low level');
  assert.equal(grantSkillXp(world, 'mining', xpForLevel(8)), true);
  assert.equal(gatherNode(world, deep.id, () => 0.5), true);
  assert.equal(prof.gathered, 1);
}

// ---- E. Pre-existing professions battery, count-agnostic ----
// Same predicates and flows as tests/gravegain3dE/professions.mjs, over the
// full tables, so the old suite's substance is proven intact. That suite's
// two exact-count lines (48 nodes / 16 recipes) now read 56 / 20.
assert.equal(SKILLS_RS.length, 8);
assert.equal(Object.keys(MATERIALS).length, 24);
assert(RESOURCE_NODES.length >= 48 && RECIPES.length >= 16);
for (const node of RESOURCE_NODES) {
  assert(Math.abs(node.x) <= WORLD_HALF && Math.abs(node.z) <= WORLD_HALF, 'out of bounds: ' + node.id);
  assert(!isSafe(node), 'node inside town ward: ' + node.id);
  assert(SKILLS_RS.some(s => s.id === node.skill), 'invalid skill: ' + node.id);
  assert(Object.hasOwn(MATERIALS, node.yieldId), 'missing material: ' + node.yieldId);
  assert(node.reqLevel >= 1 && node.xp > 0 && node.respawn > 0, 'bad node params: ' + node.id);
}
assert.equal(xpForLevel(1), 0);
for (let lvl = 2; lvl <= 99; lvl++) {
  assert(xpForLevel(lvl) > xpForLevel(lvl - 1), 'non-increasing xp at ' + lvl);
  assert.equal(levelForXp(xpForLevel(lvl)), lvl, 'inverse failed at ' + lvl);
}
{
  const world = createWorld('orc');
  attachChronicle(world, 'orc');
  const prof = attachProfessions(world);
  assert.equal(totalLevel(prof), 8);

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

  assert.equal(grantSkillXp(world, 'smithing', xpForLevel(4)), true);
  assert(levelForXp(prof.xp.smithing) >= 4);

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
  assert.equal(world.player.hp, 70);
  world.player.hp = 10;
  assert.equal(useElixir(world, 'feast_carp', maxHealth), true);
  assert.equal(world.player.hp, 100);
  assert.equal(prof.buffs.feast, 35);

  const summary = skillSummary(world);
  assert.equal(summary.length, 8);
  const saved = professionsSave(world);
  const world2 = createWorld('orc');
  const prof2 = attachProfessions(world2, saved);
  assert.equal(prof2.xp.mining, prof.xp.mining);
  assert.equal(prof2.bag.sparkite_bar, 1);
  assert.equal(prof2.crafted, prof.crafted);
}

console.log('Elite verified: 8 elite nodes (req 6-8, remote corners), 4 elite recipes (req 7-8), staged XP paths, and the full pre-existing professions battery.');
