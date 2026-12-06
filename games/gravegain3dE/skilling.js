// RuneScape-style gathering skills for GraveGain 3dE: Woodcutting, Fishing,
// Mining, Cooking, and Smithing (via repeatable smith orders).
// Pure logic + data: no DOM, no Babylon. simulation owns movement/combat,
// chronicle owns input routing, persistence, and the hero sheet.
import { items } from './loot.js';
import { distance } from './geometry.js';

export const SKILL_IDS = ['woodcut', 'fish', 'mine', 'cook', 'smith'];
export const SKILL_NAMES = { woodcut: 'Woodcutting', fish: 'Fishing', mine: 'Mining', cook: 'Cooking', smith: 'Smithing' };

// Triangular XP curve over 100: level n needs 50*(n-1)*n/2 cumulative XP.
export const levelXp = level => (level <= 1 ? 0 : 50 * (level - 1) * level / 2);
export function levelFor(xp) {
  let level = 1;
  while (level < 99 && xp >= levelXp(level + 1)) level++;
  return level;
}

export const SPOTS = [
  { id: 'stump-drift', kind: 'wood', skill: 'woodcut', tool: 'axe', tier: 0, req: 1, x: 18, z: 30, stock: 8, verb: 'Chop', label: 'Driftwood stump', yield: { item: 'log_drift', xp: 15 } },
  { id: 'oak-west', kind: 'wood', skill: 'woodcut', tool: 'axe', tier: 1, req: 15, x: 250, z: 100, stock: 8, verb: 'Chop', label: 'Grove oak', yield: { item: 'log_oak', xp: 30 } },
  { id: 'oak-east', kind: 'wood', skill: 'woodcut', tool: 'axe', tier: 1, req: 15, x: 180, z: 170, stock: 8, verb: 'Chop', label: 'Grove oak', yield: { item: 'log_oak', xp: 30 } },
  { id: 'pine-low', kind: 'wood', skill: 'woodcut', tool: 'axe', tier: 2, req: 30, x: -220, z: 60, stock: 8, verb: 'Chop', label: 'Ember pine', yield: { item: 'log_ember', xp: 55 } },
  { id: 'pine-high', kind: 'wood', skill: 'woodcut', tool: 'axe', tier: 2, req: 30, x: -300, z: -40, stock: 8, verb: 'Chop', label: 'Ember pine', yield: { item: 'log_ember', xp: 55 } },
  { id: 'copper-seam', kind: 'mine', skill: 'mine', tool: 'pick', tier: 0, req: 1, x: -350, z: 30, stock: 8, verb: 'Mine', label: 'Copper seam', yield: { item: 'ore_copper', xp: 20 } },
  { id: 'iron-seam', kind: 'mine', skill: 'mine', tool: 'pick', tier: 1, req: 15, x: -290, z: 200, stock: 8, verb: 'Mine', label: 'Iron seam', yield: { item: 'ore_iron', xp: 35 } },
  { id: 'spark-vent', kind: 'mine', skill: 'mine', tool: 'pick', tier: 2, req: 30, x: 250, z: -300, stock: 8, verb: 'Mine', label: 'Sparkite vent', yield: { item: 'ore_spark', xp: 60 } },
  { id: 'sapphire-vent', kind: 'mine', skill: 'mine', tool: 'pick', tier: 2, req: 40, x: 200, z: -330, stock: 8, verb: 'Mine', label: 'Sapphire vent', yield: { item: 'gem_sapphire', xp: 80 } },
  { id: 'ruby-vent', kind: 'mine', skill: 'mine', tool: 'pick', tier: 2, req: 45, x: -40, z: -260, stock: 8, verb: 'Mine', label: 'Ruby vent', yield: { item: 'gem_ruby', xp: 90 } },
  { id: 'mire-pool', kind: 'fish', skill: 'fish', tool: 'rod', tier: 0, req: 1, x: -235, z: -315, stock: 8, verb: 'Fish', label: 'Mire pool', yield: { item: 'raw_krill', xp: 18 } },
  { id: 'spring-pool', kind: 'fish', skill: 'fish', tool: 'rod', tier: 1, req: 15, x: 298, z: -238, stock: 8, verb: 'Fish', label: 'Crystal spring', yield: { item: 'raw_trout', xp: 35 } },
  { id: 'mirror-pool', kind: 'fish', skill: 'fish', tool: 'rod', tier: 2, req: 30, x: -58, z: -238, stock: 8, verb: 'Fish', label: 'Mirror pool', yield: { item: 'raw_eel', xp: 60 } }
];

export const COOK_FIRES = [
  [30, 120], [-150, 40], [120, -60], [-40, -220], [230, 180], [-230, -80], [-194, -28]
];

export const RAW_FISH = [
  { raw: 'raw_krill', cooked: 'cook_krill', xp: 25 },
  { raw: 'raw_trout', cooked: 'cook_trout', xp: 25 },
  { raw: 'raw_eel', cooked: 'cook_eel', xp: 25 }
];

export const SMITH_ORDER = { need: 'ore_spark', count: 3, moonstone: 22, xp: 30 };
export const FIREWOOD_ORDER = { need: 'log_oak', count: 3, moonstone: 14, xp: 25 };

export function skillXp(chronicle, skill) {
  return chronicle?.skills?.[skill] | 0;
}

export function skillLevel(chronicle, skill) {
  return levelFor(skillXp(chronicle, skill));
}

export function addXp(chronicle, skill, amount) {
  const before = levelFor(chronicle.skills[skill] | 0);
  chronicle.skills[skill] = (chronicle.skills[skill] | 0) + amount;
  const after = levelFor(chronicle.skills[skill]);
  if (after <= before) return '';
  if (chronicle.events) chronicle.events.push('level');
  return ` Level up! ${SKILL_NAMES[skill]} level ${after}.`;
}

function hasTool(carried, kind, tier) {
  return Object.keys(items).some(id => carried[id] > 0 && items[id].tool === kind && items[id].tier >= tier);
}

function stockLeft(world, spot) {
  return world.skilling?.[spot.id] ?? spot.stock;
}

export function nearestSpot(world) {
  let best = null;
  let bestD = 4;
  for (const spot of SPOTS) {
    const d = distance(world.player, spot);
    if (d <= bestD && stockLeft(world, spot) > 0) {
      best = spot;
      bestD = d;
    }
  }
  return best;
}

export function nearestFire(world) {
  for (const [x, z] of COOK_FIRES) {
    if (Math.hypot(world.player.x - x, world.player.z - z) <= 4) return { x, z };
  }
  return null;
}

// Attempt one gather. Returns true when the E press is consumed.
export function tryGather(world) {
  const chronicle = world.chronicle;
  if (!chronicle) return false;
  const spot = nearestSpot(world);
  if (!spot) return false;
  if ((world.gatherCd || 0) > 0) return true;
  if (!hasTool(world.carried, spot.tool, spot.tier)) {
    const names = { axe: 'an axe', pick: 'a pickaxe', rod: 'a fishing rod' };
    world.notice = `Need ${names[spot.tool]} (tier ${spot.tier}) in the pack.`;
    return true;
  }
  if (skillLevel(chronicle, spot.skill) < spot.req) {
    world.notice = `Requires ${SKILL_NAMES[spot.skill]} level ${spot.req}.`;
    return true;
  }
  world.skilling[spot.id] = stockLeft(world, spot) - 1;
  world.carried[spot.yield.item] = (world.carried[spot.yield.item] || 0) + 1;
  world.gatherCd = 1;
  const levelText = addXp(chronicle, spot.skill, spot.yield.xp);
  world.notice = `${spot.verb} ${spot.label}: +1 ${items[spot.yield.item].name} (+${spot.yield.xp} XP).${levelText}`;
  return true;
}

// Cook one raw fish at a fire. Returns true when the E press is consumed.
export function tryCook(world) {
  const chronicle = world.chronicle;
  if (!chronicle || !nearestFire(world)) return false;
  if ((world.gatherCd || 0) > 0) return true;
  const recipe = RAW_FISH.find(entry => (world.carried[entry.raw] || 0) > 0);
  if (!recipe) return false;
  world.carried[recipe.raw]--;
  world.carried[recipe.cooked] = (world.carried[recipe.cooked] || 0) + 1;
  world.gatherCd = 1;
  const levelText = addXp(chronicle, 'cook', recipe.xp);
  world.notice = `Cooked ${items[recipe.cooked].name} (+${recipe.xp} XP).${levelText}`;
  return true;
}
