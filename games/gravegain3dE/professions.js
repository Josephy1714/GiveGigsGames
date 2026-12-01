import { distance } from './geometry.js';
import { isSafe, items } from './loot.js';
import { enemyLabel, petJoinText, unlockPet } from './enemies.js';

// RuneScape-inspired skilling, gathering nodes, crafting, cooking & alchemy.
export const SKILLS_RS = [
  { id: 'mining', name: 'Mining', icon: '⛏️' },
  { id: 'woodcutting', name: 'Woodcutting', icon: '🪓' },
  { id: 'fishing', name: 'Fishing', icon: '🎣' },
  { id: 'herbalism', name: 'Herbalism', icon: '🌿' },
  { id: 'smithing', name: 'Smithing', icon: '⚒️' },
  { id: 'cooking', name: 'Cooking', icon: '🍲' },
  { id: 'alchemy', name: 'Alchemy', icon: '⚗️' },
  { id: 'slayer', name: 'Slayer', icon: '💀' }
];

export const MATERIALS = {
  slate_ore: { name: 'Slate ore', kind: 'ore' },
  sparkite_ore: { name: 'Sparkite ore', kind: 'ore' },
  moon_ore: { name: 'Moonstone ore', kind: 'ore' },
  grove_log: { name: 'Grove timber', kind: 'log' },
  heartwood_log: { name: 'Elder heartwood', kind: 'log' },
  moon_perch: { name: 'Moon perch', kind: 'fish' },
  mire_eel: { name: 'Mire eel', kind: 'fish' },
  star_carp: { name: 'Starfall carp', kind: 'fish' },
  glowcap_herb: { name: 'Glowcap frond', kind: 'herb' },
  foxglove_leaf: { name: 'Moon foxglove', kind: 'herb' },
  moon_dust: { name: 'Refined moondust', kind: 'reagent' },
  sparkite_bar: { name: 'Sparkite ingot', kind: 'bar' },
  elixir_spirit: { name: 'Spirit draught', kind: 'elixir', desc: '+60 Spirit and +6/s Spirit regen for 30s.' },
  elixir_ironbark: { name: 'Ironbark tonic', kind: 'elixir', desc: '+80 ward shield and +20 HP for 20s.' },
  elixir_fury: { name: 'Fury elixir', kind: 'elixir', desc: '+35% damage and +12% crit chance for 25s.' },
  feast_carp: { name: 'Starfall feast', kind: 'elixir', desc: 'Restores 90 HP and grants 20% haste for 35s.' },
  cape_mining: { name: 'Mining master cape', kind: 'cape', desc: 'Worn with pride by level 99 miners. There is no higher honour.' },
  cape_woodcutting: { name: 'Woodcutting master cape', kind: 'cape', desc: 'Worn with pride by level 99 woodcutters. There is no higher honour.' },
  cape_fishing: { name: 'Fishing master cape', kind: 'cape', desc: 'Worn with pride by level 99 fishers. There is no higher honour.' },
  cape_herbalism: { name: 'Herbalism master cape', kind: 'cape', desc: 'Worn with pride by level 99 herbalists. There is no higher honour.' },
  cape_smithing: { name: 'Smithing master cape', kind: 'cape', desc: 'Worn with pride by level 99 smiths. There is no higher honour.' },
  cape_cooking: { name: 'Cooking master cape', kind: 'cape', desc: 'Worn with pride by level 99 cooks. There is no higher honour.' },
  cape_alchemy: { name: 'Alchemy master cape', kind: 'cape', desc: 'Worn with pride by level 99 alchemists. There is no higher honour.' },
  cape_slayer: { name: 'Slayer master cape', kind: 'cape', desc: 'Worn with pride by level 99 slayers. There is no higher honour.' },
  cape_completionist: { name: 'Completionist cape', kind: 'cape', desc: 'For doing absolutely everything. There is nothing higher.' }
};

export function xpForLevel(level) {
  const lvl = Math.max(1, Math.min(99, Math.floor(level)));
  if (lvl <= 1) return 0;
  return Math.floor(25 * (lvl - 1) * (lvl + 1) * 0.45 + (lvl - 1) * 35);
}

export function levelForXp(xp) {
  const safeXp = Math.max(0, Number(xp) || 0);
  let lvl = 1;
  while (lvl < 99 && safeXp >= xpForLevel(lvl + 1)) lvl++;
  return lvl;
}

export function totalLevel(prof) {
  return SKILLS_RS.reduce((sum, s) => sum + levelForXp(prof?.xp?.[s.id] || 0), 0);
}

// 48 resource nodes scattered across all 6 regions (all outside town wards, inside +/-465).
const n = (id, skill, name, x, z, yieldId, reqLevel, xp, respawn = 24) => ({
  id, skill, name, x, z, yieldId, reqLevel, xp, respawn
});

export const RESOURCE_NODES = [
  // Mining (12)
  n('mine-vale-1', 'mining', 'Roadside Slate Vein', -52, 42, 'slate_ore', 1, 18),
  n('mine-vale-2', 'mining', 'Beacon Ridge Slate', 26, 175, 'slate_ore', 1, 18),
  n('mine-quarry-1', 'mining', 'Quarry Slate Seam', -354, 48, 'slate_ore', 1, 20),
  n('mine-quarry-2', 'mining', 'Ashen Sparkite Vein', -368, 32, 'sparkite_ore', 2, 28),
  n('mine-high-1', 'mining', 'Highland Sparkite', -245, 95, 'sparkite_ore', 2, 28),
  n('mine-high-2', 'mining', 'Ember Crag Vein', -240, -45, 'slate_ore', 1, 20),
  n('mine-high-3', 'mining', 'Iron Outcrop', -295, -145, 'sparkite_ore', 2, 30),
  n('mine-wastes-1', 'mining', 'Wastes Basalt Seam', -42, -165, 'slate_ore', 1, 22),
  n('mine-wastes-2', 'mining', 'Crown Ore Outcrop', 38, -265, 'sparkite_ore', 3, 34),
  n('mine-flats-1', 'mining', 'Sky-Fall Moonstone', 235, -305, 'moon_ore', 4, 48),
  n('mine-flats-2', 'mining', 'Crater Rim Moonstone', 268, -335, 'moon_ore', 4, 50),
  n('mine-flats-3', 'mining', 'Starfall Crystal Seam', 290, -250, 'moon_ore', 5, 55),

  // Woodcutting (12)
  n('wood-vale-1', 'woodcutting', 'Northway Grove Oak', 48, 32, 'grove_log', 1, 18),
  n('wood-vale-2', 'woodcutting', 'Lovers Copse', -56, 68, 'grove_log', 1, 18),
  n('wood-vale-3', 'woodcutting', 'Travelers Timber', 48, 152, 'grove_log', 1, 20),
  n('wood-reaches-1', 'woodcutting', 'Eastgate Sapwood', 135, -18, 'grove_log', 1, 20),
  n('wood-reaches-2', 'woodcutting', 'Murmuring Elm', 178, 128, 'grove_log', 2, 26),
  n('wood-reaches-3', 'woodcutting', 'Thorngate Heartwood', 292, 74, 'heartwood_log', 3, 40),
  n('wood-reaches-4', 'woodcutting', 'Hollow Oak Bough', 152, 268, 'heartwood_log', 4, 46),
  n('wood-reaches-5', 'woodcutting', 'Roots Canopy Trunk', 262, 196, 'heartwood_log', 4, 48),
  n('wood-reaches-6', 'woodcutting', 'Grovewatch Pines', 298, -142, 'grove_log', 2, 26),
  n('wood-high-1', 'woodcutting', 'Chapel Yew', -145, 132, 'grove_log', 2, 26),
  n('wood-high-2', 'woodcutting', 'Hermit Ridge Pine', -248, 228, 'heartwood_log', 3, 38),
  n('wood-north-1', 'woodcutting', 'Overlook Timber', 32, 355, 'heartwood_log', 4, 45),

  // Fishing (12)
  n('fish-vale-1', 'fishing', 'Three Roads Brook', 56, -45, 'moon_perch', 1, 18),
  n('fish-mireh-1', 'fishing', 'Hollow Reed Pool', 172, -32, 'moon_perch', 1, 20),
  n('fish-mireh-2', 'fishing', 'Stilt-Water Shoal', 228, -32, 'moon_perch', 1, 20),
  n('fish-bell-1', 'fishing', 'Drowned Tarn', -112, 286, 'moon_perch', 2, 28),
  n('fish-bell-2', 'fishing', 'Bell Tower Deep', -128, 272, 'star_carp', 4, 48),
  n('fish-well-1', 'fishing', 'Moonwell Shallows', -194, -86, 'moon_perch', 2, 26),
  n('fish-mire-1', 'fishing', 'Spore Mire Lagoon', -232, -314, 'mire_eel', 2, 30),
  n('fish-mire-2', 'fishing', 'Mire Boardwalk Catch', -248, -328, 'mire_eel', 2, 32),
  n('fish-mire-3', 'fishing', 'South Marsh Eddy', -168, -280, 'mire_eel', 3, 36),
  n('fish-pool-1', 'fishing', 'Mirror Pool Rim', -52, -234, 'star_carp', 4, 48),
  n('fish-pool-2', 'fishing', 'Mirror Deep', -68, -246, 'star_carp', 5, 54),
  n('fish-spring-1', 'fishing', 'Crystal Spring Shoal', 308, -234, 'star_carp', 4, 50),

  // Herbalism (12)
  n('herb-vale-1', 'herbalism', 'Verge Glowcaps', -28, 72, 'glowcap_herb', 1, 16),
  n('herb-vale-2', 'herbalism', 'Foxfire Patch', 84, 194, 'glowcap_herb', 1, 18),
  n('herb-vale-3', 'herbalism', 'Beacon Verge Cap', 18, 208, 'glowcap_herb', 1, 18),
  n('herb-terrace-1', 'herbalism', 'Foxglove Planter', 352, 48, 'foxglove_leaf', 2, 30),
  n('herb-terrace-2', 'herbalism', 'Upper Terrace Bloom', 368, 32, 'foxglove_leaf', 2, 32),
  n('herb-reaches-1', 'herbalism', 'Tower Moss', 148, 34, 'glowcap_herb', 1, 20),
  n('herb-reaches-2', 'herbalism', 'Observatory Petals', 192, 310, 'foxglove_leaf', 3, 38),
  n('herb-mire-1', 'herbalism', 'Fairy Ring Caps', -144, -252, 'glowcap_herb', 2, 26),
  n('herb-mire-2', 'herbalism', 'Mire Spore Cluster', -255, -305, 'glowcap_herb', 2, 28),
  n('herb-wastes-1', 'herbalism', 'Bleached Moss', -82, -172, 'glowcap_herb', 1, 20),
  n('herb-high-1', 'herbalism', 'Cairn Herb', -46, 128, 'foxglove_leaf', 2, 28),
  n('herb-flats-1', 'herbalism', 'Moonlit Clover', 218, -278, 'foxglove_leaf', 3, 38),

  // Elite endgame (post-99 chase for the artisan professions): high-tier yields
  // in the remote map corners, far from every town ward and road.
  // Mining (moonstone, deep corners)
  n('elite-mine-1', 'mining', 'Waste-Edge Deep Moonstone', -430, -425, 'moon_ore', 6, 72, 60),
  n('elite-mine-2', 'mining', 'Starfall Crown Megaseam', 430, -425, 'moon_ore', 8, 88, 60),
  // Woodcutting (elder heartwood, northern cliffs)
  n('elite-wood-1', 'woodcutting', 'Giantess-Edge Elder', -430, 430, 'heartwood_log', 6, 64, 60),
  n('elite-wood-2', 'woodcutting', 'Starwatch Elder Heartwood', 430, 430, 'heartwood_log', 7, 76, 60),
  // Fishing (starfall carp, far waters)
  n('elite-fish-1', 'fishing', 'Mire Abyssal Eddy', -395, -445, 'star_carp', 6, 68, 60),
  n('elite-fish-2', 'fishing', 'Sky Mirror Deep Cut', 445, 395, 'star_carp', 8, 84, 60),
  // Herbalism (moon foxglove, crater and overlook)
  n('elite-herb-1', 'herbalism', 'Crater Moon Foxglove', 395, -445, 'foxglove_leaf', 6, 56, 60),
  n('elite-herb-2', 'herbalism', 'Overlook Frost Foxglove', -400, 445, 'foxglove_leaf', 7, 68, 60)
];

export const RECIPES = [
  // Smithing (town)
  { id: 'smelt_sparkite', skill: 'smithing', reqLevel: 1, xp: 24, townOnly: true, inputs: { sparkite_ore: 1, slate_ore: 1 }, outMat: { sparkite_bar: 1 }, name: 'Smelt Sparkite ingot' },
  { id: 'refine_moondust', skill: 'smithing', reqLevel: 2, xp: 30, townOnly: true, inputs: { moon_ore: 1 }, outMat: { moon_dust: 2 }, outItem: { moonstone: 2 }, name: 'Refine Moondust & Moonstone' },
  { id: 'smith_blade', skill: 'smithing', reqLevel: 2, xp: 45, townOnly: true, inputs: { sparkite_bar: 2, grove_log: 1 }, outItem: { blade: 1 }, name: 'Forge Sparkite blade (+8 dmg)' },
  { id: 'smith_plate', skill: 'smithing', reqLevel: 3, xp: 55, townOnly: true, inputs: { sparkite_bar: 2, slate_ore: 2 }, outItem: { plate: 1 }, name: 'Smith Ward plate (+40 HP)' },
  { id: 'smith_ember', skill: 'smithing', reqLevel: 4, xp: 70, townOnly: true, inputs: { sparkite_bar: 3, heartwood_log: 1 }, outItem: { blade_ember: 1 }, name: 'Forge Ember-edged blade (+9 dmg)' },
  { id: 'smith_mail', skill: 'smithing', reqLevel: 5, xp: 85, townOnly: true, inputs: { sparkite_bar: 4, moon_dust: 2 }, outItem: { mail: 1 }, name: 'Smith Sparkite mail (+65 HP)' },
  { id: 'smith_highland', skill: 'smithing', reqLevel: 6, xp: 95, townOnly: true, inputs: { sparkite_bar: 4, moon_ore: 1 }, outItem: { blade_highland: 1 }, name: 'Forge Highland claymore (+12 dmg)' },
  { id: 'smith_sparkplate', skill: 'smithing', reqLevel: 7, xp: 115, townOnly: true, inputs: { sparkite_bar: 5, moon_ore: 2 }, outItem: { a_sparkplate: 1 }, name: 'Smith Spark-plate (+68 HP)' },
  // Cooking
  { id: 'cook_rootsoup', skill: 'cooking', reqLevel: 1, xp: 18, townOnly: false, inputs: { mire_eel: 1, glowcap_herb: 1 }, outItem: { t_soup: 1 }, name: 'Cook Root soup (+20 HP)' },
  { id: 'cook_fishstew', skill: 'cooking', reqLevel: 1, xp: 24, townOnly: false, inputs: { moon_perch: 1, glowcap_herb: 1 }, outItem: { t_fishstew: 1 }, name: 'Cook Mire fish stew (+38 HP)' },
  { id: 'cook_moontea', skill: 'cooking', reqLevel: 2, xp: 34, townOnly: false, inputs: { foxglove_leaf: 1, glowcap_herb: 1 }, outItem: { t_moontea: 1 }, name: 'Steep Moon tea (+60 HP)' },
  { id: 'cook_feast', skill: 'cooking', reqLevel: 4, xp: 65, townOnly: false, inputs: { star_carp: 1, foxglove_leaf: 1, glowcap_herb: 1 }, outMat: { feast_carp: 1 }, name: 'Roast Starfall feast (+90 HP & Haste)' },
  // Alchemy
  { id: 'brew_spirit', skill: 'alchemy', reqLevel: 1, xp: 26, townOnly: false, inputs: { glowcap_herb: 1, moon_dust: 1 }, outMat: { elixir_spirit: 1 }, name: 'Brew Spirit draught' },
  { id: 'brew_ironbark', skill: 'alchemy', reqLevel: 2, xp: 36, townOnly: false, inputs: { heartwood_log: 1, slate_ore: 1, foxglove_leaf: 1 }, outMat: { elixir_ironbark: 1 }, name: 'Brew Ironbark tonic' },
  { id: 'brew_fury', skill: 'alchemy', reqLevel: 3, xp: 52, townOnly: false, inputs: { foxglove_leaf: 1, sparkite_ore: 1, moon_dust: 1 }, outMat: { elixir_fury: 1 }, name: 'Brew Fury elixir' },
  { id: 'transmute_moon', skill: 'alchemy', reqLevel: 2, xp: 30, townOnly: false, inputs: { moon_dust: 2, slate_ore: 1 }, outItem: { moonstone: 6 }, name: 'Transmute Moonstone (+6)' },

  // Elite endgame recipes: high-tier material costs, commensurate XP.
  { id: 'smith_thane', skill: 'smithing', reqLevel: 7, xp: 130, townOnly: true, inputs: { sparkite_bar: 5, moon_ore: 2 }, outItem: { blade_thane: 1 }, name: "Forge Thane's answer (+16 dmg)" },
  { id: 'smith_crownplate', skill: 'smithing', reqLevel: 8, xp: 150, townOnly: true, inputs: { sparkite_bar: 6, moon_dust: 3, moon_ore: 1 }, outItem: { a_crownplate: 1 }, name: 'Smith Crownsguard plate (+85 HP)' },
  { id: 'cook_grandfeast', skill: 'cooking', reqLevel: 8, xp: 95, townOnly: false, inputs: { star_carp: 2, foxglove_leaf: 2, moon_dust: 1 }, outMat: { feast_carp: 2 }, name: 'Roast Grand Starfall feast (+90 HP & Haste ×2)' },
  { id: 'brew_grandfury', skill: 'alchemy', reqLevel: 7, xp: 80, townOnly: false, inputs: { foxglove_leaf: 3, moon_dust: 2, sparkite_ore: 1 }, outMat: { elixir_fury: 2 }, name: 'Brew Grand Fury elixir ×2' }
];

export function attachProfessions(world, saved = {}) {
  const xp = {};
  for (const s of SKILLS_RS) {
    const val = saved?.xp?.[s.id];
    xp[s.id] = Number.isFinite(val) && val > 0 ? Math.min(500000, Math.floor(val)) : 0;
  }
  const bag = {};
  for (const id of Object.keys(MATERIALS)) {
    const count = saved?.bag?.[id];
    bag[id] = Number.isSafeInteger(count) && count > 0 ? Math.min(9999, count) : 0;
  }
  world.professions = {
    xp,
    bag,
    cooldowns: {},
    gathered: Number.isInteger(saved?.gathered) && saved.gathered > 0 ? saved.gathered : 0,
    crafted: Number.isInteger(saved?.crafted) && saved.crafted > 0 ? saved.crafted : 0,
    buffs: { spirit: 0, fury: 0, feast: 0 }
  };
  return world.professions;
}

export function professionsSave(world) {
  if (!world.professions) return undefined;
  return {
    xp: world.professions.xp,
    bag: world.professions.bag,
    gathered: world.professions.gathered,
    crafted: world.professions.crafted
  };
}

export function grantSkillXp(world, skillId, amount) {
  if (!world.professions || !(amount > 0)) return false;
  const before = levelForXp(world.professions.xp[skillId] || 0);
  world.professions.xp[skillId] = (world.professions.xp[skillId] || 0) + Math.floor(amount);
  const after = levelForXp(world.professions.xp[skillId]);
  if (after > before) {
    const name = SKILLS_RS.find(s => s.id === skillId)?.name || skillId;
    if (after >= 99 && before < 99) {
      const capeId = 'cape_' + skillId;
      world.professions.bag[capeId] = (world.professions.bag[capeId] || 0) + 1;
      world.notice = `👑 MASTER! ${name} level 99! The ${MATERIALS[capeId]?.name || 'master cape'} is yours.`;
      if (world.chronicle?.events) world.chronicle.events.push('quest');
    } else {
      world.notice = `${name} reached level ${after}!`;
    }
    if (world.chronicle?.events) world.chronicle.events.push('level');
  }
  return after > before;
}

export function stepProfessions(world, dt) {
  const prof = world.professions;
  if (!prof) return;
  for (const id of Object.keys(prof.cooldowns)) {
    prof.cooldowns[id] = Math.max(0, prof.cooldowns[id] - dt);
    if (!prof.cooldowns[id]) delete prof.cooldowns[id];
  }
  if (prof.buffs) {
    prof.buffs.spirit = Math.max(0, (prof.buffs.spirit || 0) - dt);
    prof.buffs.fury = Math.max(0, (prof.buffs.fury || 0) - dt);
    prof.buffs.feast = Math.max(0, (prof.buffs.feast || 0) - dt);
  }
}

export function nearestNode(x, z, maxDist = 5.5) {
  let best = null;
  let bestD = maxDist;
  for (const node of RESOURCE_NODES) {
    const d = Math.hypot(node.x - x, node.z - z);
    if (d <= bestD) {
      bestD = d;
      best = node;
    }
  }
  return best;
}

// Skilling surprises: rich finds double a haul, and the wild sometimes answers
// back with an ambush scaled to the campaign chapter. Pure data in/out on
// world; the wilderness loop owns the spawned foe from here.
const AMBUSH_KIND = {
  mining: 'iron-beetle', woodcutting: 'grave-wolf', fishing: 'grotto-crab',
  herbalism: 'briar-sprite', smithing: 'iron-beetle', cooking: 'spore-bat',
  alchemy: 'briar-sprite', slayer: 'waste-hyena'
};

export function maybeSkillingEvent(world, skillId, rand = Math.random) {
  const prof = world.professions;
  if (!prof || !world.wilderness || isSafe(world.player)) return null;
  const roll = rand();
  if (roll < 0.06) return 'rich';
  if (roll < 0.062) {
    const spec = unlockPet(world, 'spore-bat');
    if (!spec) return null;
    world.notice = petJoinText(spec);
    if (world.chronicle?.events) world.chronicle.events.push('quest');
    return 'pet!';
  }
  if (roll > 0.94) {
    const live = (world.wilderness.foes || []).filter(foe => foe._ambush && foe.hp > 0).length;
    if (live >= 2) return null;
    const id = AMBUSH_KIND[skillId] || 'waste-hyena';
    const ch = world.chapter || 0;
    const hx = world.player.x + 3;
    const hz = world.player.z + 3;
    const foe = {
      uid: 'ambush-' + prof.gathered + '-' + prof.crafted, id,
      x: hx, z: hz, homeX: hx, homeZ: hz,
      hp: 40 + 15 * ch, maxHp: 40 + 15 * ch, speed: 4.2, damage: 6 + 2 * ch, reach: 1.9,
      yaw: 0, cooldown: 0, windup: 0, hurt: 0, slow: 0, deadFor: 0, moving: false,
      respawn: 0, _wild: true, _aggro: false, _rewarded: false, _ambush: true
    };
    if (!Array.isArray(world.wilderness.foes)) world.wilderness.foes = [];
    world.wilderness.foes.push(foe);
    if (world.chronicle) world.chronicle.revision++;
    return 'ambush:' + id;
  }
  return null;
}

export function gatherNode(world, nodeId, rand = Math.random) {
  const prof = world.professions;
  if (!prof) return false;
  const node = RESOURCE_NODES.find(entry => entry.id === nodeId);
  if (!node) return false;
  if (distance(world.player, node) > 6.5) {
    world.notice = 'Move closer to ' + node.name + '.';
    return false;
  }
  if ((prof.cooldowns[node.id] || 0) > 0) {
    world.notice = node.name + ' is depleted (' + Math.ceil(prof.cooldowns[node.id]) + 's).';
    return false;
  }
  const lvl = levelForXp(prof.xp[node.skill] || 0);
  if (lvl < node.reqLevel) {
    const sk = SKILLS_RS.find(s => s.id === node.skill)?.name || node.skill;
    world.notice = `Requires ${sk} level ${node.reqLevel} for ${node.name}.`;
    return false;
  }
  const event = maybeSkillingEvent(world, node.skill, rand);
  const bonus = world.wilderness?.event?.id === 'meteor' && node.skill === 'mining' ? 2 :
    world.wilderness?.event?.id === 'spore-bloom' && node.skill === 'herbalism' ? 2 : 1;
  const rich = event === 'rich' ? 2 : 1;
  prof.bag[node.yieldId] = (prof.bag[node.yieldId] || 0) + bonus * rich;
  if (node.yieldId === 'moon_ore') world.carried.moonstone = (world.carried.moonstone || 0) + rich;
  prof.cooldowns[node.id] = node.respawn;
  prof.gathered++;
  const leveled = grantSkillXp(world, node.skill, node.xp * bonus * rich);
  if (!leveled && event !== 'pet!') {
    const prefix = event === 'rich' ? 'Rich find! ' : event && event.startsWith('ambush') ? `An ambush! A wild ${enemyLabel(event.slice(7))} bursts from cover! ` : '';
    world.notice = `${prefix}Gathered ${MATERIALS[node.yieldId].name} ×${bonus * rich} (+${node.xp * bonus * rich} ${node.skill} XP).`;
  }
  if (world.chronicle) {
    world.chronicle.xp = (world.chronicle.xp || 0) + 4;
    world.chronicle.events?.push('quest');
    world.chronicle.revision++;
  }
  return true;
}

export function canCraft(world, recipe) {
  const prof = world.professions;
  if (!prof || !recipe) return false;
  if (recipe.townOnly && !isSafe(world.player)) return false;
  if (levelForXp(prof.xp[recipe.skill] || 0) < recipe.reqLevel) return false;
  for (const [mat, qty] of Object.entries(recipe.inputs)) {
    if ((prof.bag[mat] || 0) < qty) return false;
  }
  return true;
}

export function craftRecipe(world, recipeId, rand = Math.random) {
  const prof = world.professions;
  const recipe = RECIPES.find(r => r.id === recipeId);
  if (!prof || !recipe) return false;
  if (recipe.townOnly && !isSafe(world.player)) {
    world.notice = recipe.name + ' must be crafted inside a town ward.';
    return false;
  }
  const lvl = levelForXp(prof.xp[recipe.skill] || 0);
  if (lvl < recipe.reqLevel) {
    world.notice = `Requires ${recipe.skill} level ${recipe.reqLevel}.`;
    return false;
  }
  for (const [mat, qty] of Object.entries(recipe.inputs)) {
    if ((prof.bag[mat] || 0) < qty) {
      world.notice = `Need ${qty}× ${MATERIALS[mat].name} to ${recipe.name.toLowerCase()}.`;
      return false;
    }
  }
  for (const [mat, qty] of Object.entries(recipe.inputs)) prof.bag[mat] -= qty;
  if (recipe.outMat) {
    for (const [mat, qty] of Object.entries(recipe.outMat)) prof.bag[mat] = (prof.bag[mat] || 0) + qty;
  }
  if (recipe.outItem) {
    for (const [itemId, qty] of Object.entries(recipe.outItem)) {
      if (Object.hasOwn(items, itemId)) world.carried[itemId] = (world.carried[itemId] || 0) + qty;
    }
  }
  prof.crafted++;
  const event = maybeSkillingEvent(world, recipe.skill, rand);
  const leveled = grantSkillXp(world, recipe.skill, recipe.xp);
  if (!leveled && event !== 'pet!') {
    const prefix = event && event.startsWith('ambush') ? `An ambush! A wild ${enemyLabel(event.slice(7))} bursts from cover! ` : '';
    world.notice = `${prefix}Crafted ${recipe.name} (+${recipe.xp} ${recipe.skill} XP).`;
  }
  if (world.chronicle) {
    world.chronicle.xp = (world.chronicle.xp || 0) + 6;
    world.chronicle.events?.push('quest');
    world.chronicle.revision++;
  }
  return true;
}

export function useElixir(world, matId, maxHpFn) {
  const prof = world.professions;
  const mat = MATERIALS[matId];
  if (!prof || mat?.kind !== 'elixir' || !(prof.bag[matId] > 0)) return false;
  prof.bag[matId]--;
  const maxHp = typeof maxHpFn === 'function' ? maxHpFn(world) : 120;
  if (matId === 'elixir_spirit') {
    world.spirit = Math.min(140, (world.spirit || 0) + 60);
    prof.buffs.spirit = 30;
    world.notice = 'Drank Spirit draught: +60 Spirit and surging Spirit regen!';
  } else if (matId === 'elixir_ironbark') {
    world.player.ward = { hp: Math.max(world.player.ward?.hp || 0, 80), t: 20 };
    world.player.hp = Math.min(maxHp, world.player.hp + 20);
    world.notice = 'Drank Ironbark tonic: +80 ward shield for 20s!';
  } else if (matId === 'elixir_fury') {
    prof.buffs.fury = 25;
    world.notice = 'Drank Fury elixir: +35% damage and +12% crit chance for 25s!';
  } else if (matId === 'feast_carp') {
    world.player.hp = Math.min(maxHp, world.player.hp + 90);
    prof.buffs.feast = 35;
    world.notice = 'Ate Starfall feast: +90 HP and 20% haste for 35s!';
  }
  if (world.chronicle) world.chronicle.revision++;
  return true;
}

export function skillSummary(world) {
  const prof = world.professions;
  if (!prof) return [];
  return SKILLS_RS.map(s => {
    const xp = prof.xp[s.id] || 0;
    const level = levelForXp(xp);
    const prev = xpForLevel(level);
    const next = level < 99 ? xpForLevel(level + 1) : prev;
    return { ...s, xp, level, prev, next };
  });
}
