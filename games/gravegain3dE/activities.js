import { distance } from './geometry.js';
import { isSafe, items } from './loot.js';
import { advanceEnemies, respawn } from './simulation.js';
import { placeById } from './world.js';
import { MATERIALS, SKILLS_RS, grantSkillXp, levelForXp, totalLevel } from './professions.js';
import { talentMods } from './talents.js';
import { WORLD_BOSSES, recordKill } from './wilderness.js';
import { questPoints } from './campaign.js';

const foe = (id, dx, dz, hp, speed, damage, reach = 1.9, boss = false) => ({
  id, dx, dz, hp, maxHp: hp, speed, damage, reach, boss,
  yaw: 0, cooldown: 0, windup: 0, hurt: 0, slow: 0, deadFor: 0, moving: false,
  _dungeon: true, _aggro: true
});

export const DUNGEONS = [
  {
    id: 'ashen-depths',
    name: 'Ashen Depths',
    desc: 'Three waves of highland raiders and the Forge Warden deep beneath Ashen Quarry.',
    x: -360, z: 40,
    rewardMoonstone: 45, rewardItem: 'blade_ember', rewardXp: 35,
    waves: [
      [foe('iron-beetle', -5, 6, 75, 3.8, 11), foe('highland-ram', 5, 6, 82, 4.0, 12)],
      [foe('orc-skirmisher', -6, 5, 98, 4.2, 14), foe('dwarf-outcast', 6, 5, 105, 3.8, 15)],
      [foe('dwarven-thane', 0, 8, 210, 3.3, 21, 2.5, true)]
    ]
  },
  {
    id: 'sunken-crypt',
    name: 'Sunken Crypt',
    desc: 'Flooded vaults under the Sunken Chapel guarded by shades and an Elder Occultist.',
    x: -160, z: 120,
    rewardMoonstone: 60, rewardItem: 'a_occultrobe', rewardXp: 45,
    waves: [
      [foe('goblin-skeleton', -5, 6, 70, 4.5, 11), foe('tomb-spider', 5, 6, 68, 4.6, 10)],
      [foe('void-shade', -5, 7, 120, 4.3, 16, 2.2), foe('flaming-skull', 5, 7, 95, 4.2, 15, 2.2)],
      [foe('elven-necromancer', 0, 9, 235, 3.5, 22, 3.6, true)]
    ]
  },
  {
    id: 'crown-colosseum',
    name: 'Crown Colosseum',
    desc: 'Ancient wastes arena beneath the Bone Crown Stones. Ends with a Necro-Array Titan.',
    x: 0, z: -290,
    rewardMoonstone: 85, rewardItem: 'w_titanedge', rewardXp: 65,
    waves: [
      [foe('waste-hyena', -6, -6, 90, 4.8, 14), foe('orc-raider', 6, -6, 120, 4.2, 17)],
      [foe('orc-berserker', -5, -7, 145, 4.1, 19, 2.2), foe('ember-drake', 5, -7, 130, 4.0, 18, 2.5)],
      [foe('necro-titan', 0, -9, 340, 3.4, 26, 3.2, true)]
    ]
  }
];

export const CLUE_POOL = [
  { id: 'bleached-ribs', riddle: 'Walk beneath the great white ribs where giants once fell in the wastes.' },
  { id: 'mirror-pool', riddle: 'Gaze into still black water in the south where Giantess sees her own face.' },
  { id: 'drowned-bell', riddle: 'Seek the sunken belfry tower and fallen beam in the north-west.' },
  { id: 'hollow-oak', riddle: 'Knock upon the colossal hollow trunk standing guard in the north-east.' },
  { id: 'star-observatory', riddle: 'Stand beside the bronze sky-tube pointed toward Giantess.' },
  { id: 'crystal-spring', riddle: 'Find the eastern spring whose cold waters grow raw moonstone.' },
  { id: 'moonwell', riddle: 'Visit the quiet western pool that wakes under Giantess at night.' },
  { id: 'sunken-chapel', riddle: 'Step to the tilted spire sinking slowly into the highland turf.' },
  { id: 'overlook', riddle: 'Climb to the stone ring at the very north cliff under Giantess.' },
  { id: 'thorngate', riddle: 'Pass beneath the briar-tangled timber arch on the eastern forest road.' },
  { id: 'mushroom-ring', riddle: 'Stand inside the red fairy circle south-west of Three Roads.' },
  { id: 'old-battlefield', riddle: 'Salute the rusted blades still planted in the southern soil.' }
];

export const CONTRACTS = [
  { id: 'c_slate', name: 'Quarry Stone Delivery', reqMat: 'slate_ore', qty: 3, reward: 20, skill: 'mining', xp: 40 },
  { id: 'c_timber', name: 'Palisade Timber Order', reqMat: 'grove_log', qty: 3, reward: 22, skill: 'woodcutting', xp: 40 },
  { id: 'c_fish', name: 'Tavern Catch Contract', reqMat: 'moon_perch', qty: 3, reward: 24, skill: 'fishing', xp: 45 },
  { id: 'c_herbs', name: 'Apothecary Herb Bundle', reqMat: 'glowcap_herb', qty: 3, reward: 22, skill: 'herbalism', xp: 45 },
  { id: 'c_bars', name: 'Ward Armory Ingots', reqMat: 'sparkite_bar', qty: 2, reward: 38, skill: 'smithing', xp: 65 },
  { id: 'c_carp', name: 'Royal Starfall Catch', reqMat: 'star_carp', qty: 2, reward: 48, skill: 'fishing', xp: 80 }
];

export function bossSlainCount(world) {
  const slain = world?.wilderness?.bossSlain || {};
  return WORLD_BOSSES.filter(b => slain[b.id]).length + (world?.complete ? 1 : 0);
}

export const TITLES = [
  { id: 'none', name: 'No Title' },
  { id: 'explorer', name: 'the Explorer' },
  { id: 'artisan', name: 'Master Artisan' },
  { id: 'angler', name: 'Grand Angler' },
  { id: 'slayer', name: 'Bane of Beasts' },
  { id: 'delver', name: 'Dungeon Delver' },
  { id: 'seeker', name: 'Treasure Seeker' },
  { id: 'titan', name: 'Boss Slayer' },
  { id: 'champion', name: 'Champion of MoonRock' },
  { id: 'completionist', name: 'the Completionist' }
];

export const ACHIEVEMENTS = [
  { id: 'first-blood', name: 'First Blood', tier: 'Novice', pts: 10, reward: 10, desc: 'Defeat your first creature in the wilds or a shrine.', test: w => (w.chronicle?.kills?.length || 0) > 0 || (w.wilderness?.wildKills || 0) > 0 },
  { id: 'beacon-lit', name: 'Light in the North', tier: 'Novice', pts: 10, reward: 15, desc: 'Rekindle the Beacon of Three Roads.', test: w => w.chapter >= 1 },
  { id: 'first-gather', name: 'Hands on the Land', tier: 'Novice', pts: 10, reward: 10, desc: 'Gather your first resource node.', test: w => (w.professions?.gathered || 0) >= 1 },
  { id: 'first-craft', name: 'Town Artisan', tier: 'Novice', pts: 10, reward: 12, desc: 'Craft any recipe in Skills & Crafting.', test: w => (w.professions?.crafted || 0) >= 1 },
  { id: 'first-bounty', name: 'Spider Stalker', tier: 'Novice', pts: 10, reward: 15, desc: 'Complete one of Nix’s bounty marks.', test: w => (w.chronicle?.bounties || 0) >= 1 },
  { id: 'three-sights', name: 'Trail Scout', tier: 'Novice', pts: 10, reward: 15, desc: 'Map 3 wild landmarks across MoonRock.', test: w => (w.chronicle?.sights?.length || 0) >= 3 },
  { id: 'slayer-one', name: 'Slayer Initiate', tier: 'Novice', pts: 15, reward: 18, desc: 'Complete a Slayer task.', test: w => (w.wilderness?.slayerCompleted || 0) >= 1 },
  { id: 'contract-one', name: 'Ward Supplier', tier: 'Novice', pts: 10, reward: 15, desc: 'Fulfill a town supply contract.', test: w => (w.activities?.contractsDone || 0) >= 1 },

  { id: 'skill-15', name: 'Apprentice of All Trades', tier: 'Journeyman', pts: 15, reward: 20, desc: 'Reach Total Skill Level 15 across the 8 RuneScape skills.', test: w => totalLevel(w.professions) >= 15 },
  { id: 'miner-3', name: 'Deep Seam Miner', tier: 'Journeyman', pts: 15, reward: 20, desc: 'Reach Mining level 3.', test: w => levelForXp(w.professions?.xp?.mining || 0) >= 3 },
  { id: 'angler-3', name: 'MoonRock Angler', tier: 'Journeyman', pts: 15, reward: 20, title: 'angler', desc: 'Reach Fishing level 3.', test: w => levelForXp(w.professions?.xp?.fishing || 0) >= 3 },
  { id: 'herbalist-3', name: 'Moonlit Botanist', tier: 'Journeyman', pts: 15, reward: 20, desc: 'Reach Herbalism level 3.', test: w => levelForXp(w.professions?.xp?.herbalism || 0) >= 3 },
  { id: 'clue-one', name: 'Treasure Trail Seeker', tier: 'Journeyman', pts: 20, reward: 25, title: 'seeker', desc: 'Solve your first Clue Scroll treasure trail.', test: w => (w.activities?.cluesSolved || 0) >= 1 },
  { id: 'dungeon-one', name: 'Dungeon Delver', tier: 'Journeyman', pts: 20, reward: 25, title: 'delver', desc: 'Clear any MoonRock Wave Dungeon.', test: w => (w.activities?.dungeonClears || 0) >= 1 },
  { id: 'towns-five', name: 'Road Traveler', tier: 'Journeyman', pts: 15, reward: 20, desc: 'Visit at least 5 of MoonRock’s 7 warded towns.', test: w => (w.chronicle?.seenTowns?.length || 0) >= 5 },
  { id: 'wild-ten', name: 'Beast Hunter', tier: 'Journeyman', pts: 15, reward: 22, title: 'slayer', desc: 'Defeat 10 roaming wild creatures.', test: w => (w.wilderness?.wildKills || 0) >= 10 },

  { id: 'sights-eight', name: 'Grand Cartographer', tier: 'Master', pts: 25, reward: 35, title: 'explorer', desc: 'Map 8 wild landmarks.', test: w => (w.chronicle?.sights?.length || 0) >= 8 },
  { id: 'gather-15', name: 'Bountiful Harvester', tier: 'Master', pts: 25, reward: 30, desc: 'Harvest 15 resource nodes across the world.', test: w => (w.professions?.gathered || 0) >= 15 },
  { id: 'craft-five', name: 'Master Craftsman', tier: 'Master', pts: 25, reward: 35, title: 'artisan', desc: 'Craft 5 items across Smithing, Cooking, or Alchemy.', test: w => (w.professions?.crafted || 0) >= 5 },
  { id: 'world-boss-1', name: 'Giant Killer', tier: 'Master', pts: 30, reward: 45, title: 'titan', desc: 'Defeat an open-world World Boss.', test: w => (w.wilderness?.bossKills || 0) >= 1 },
  { id: 'bounty-three', name: 'Nix’s Trusted Blade', tier: 'Master', pts: 25, reward: 30, desc: 'Complete 3 escalating spider bounties.', test: w => (w.chronicle?.bounties || 0) >= 3 },

  { id: 'skill-30', name: 'Paragon of Craft', tier: 'Grandmaster', pts: 40, reward: 60, desc: 'Reach Total Skill Level 30.', test: w => totalLevel(w.professions) >= 30 },
  { id: 'dungeon-three', name: 'Conqueror of Depths', tier: 'Grandmaster', pts: 40, reward: 60, desc: 'Clear 3 Wave Dungeons.', test: w => (w.activities?.dungeonClears || 0) >= 3 },
  { id: 'moonrock-champ', name: 'Champion of MoonRock', tier: 'Grandmaster', pts: 50, reward: 100, title: 'champion', desc: 'Defeat the Bone Goliath and finish the 4-shrine campaign.', test: w => Boolean(w.complete) },
  { id: 'cape-99', name: '99 & Done', tier: 'Master', pts: 35, reward: 120, desc: 'Reach level 99 in any artisan skill and claim its master cape.', test: w => SKILLS_RS.some(s => (w.professions?.bag?.['cape_' + s.id] || 0) > 0) },
  { id: 'completionist', name: 'Completionist', tier: 'Grandmaster', pts: 80, reward: 200, title: 'completionist', desc: 'Finish all shrines, learn all six melodies, fell all four bosses, and master any skill to 99.', test: w => questPoints(w) >= 8 && (w.chronicle?.tunes?.length || 0) >= 6 && bossSlainCount(w) >= 4 && SKILLS_RS.some(s => levelForXp(w.professions?.xp?.[s.id] || 0) >= 99) }
];

function validDaily(saved) {
  if (!saved || typeof saved !== 'object') return null;
  const kinds = ['gather', 'slay', 'clue', 'dungeon'];
  if (typeof saved.date !== 'string' || !kinds.includes(saved.kind)) return null;
  return {
    date: saved.date,
    kind: saved.kind,
    need: Number.isInteger(saved.need) && saved.need > 0 ? saved.need : 1,
    from: Number.isInteger(saved.from) && saved.from > 0 ? saved.from : 0,
    done: saved.done === true
  };
}

export function attachActivities(world, saved = {}) {
  const unlocked = Array.isArray(saved?.achievements) ? saved.achievements.filter(id => ACHIEVEMENTS.some(a => a.id === id)) : [];
  const clue = saved?.clue && Array.isArray(saved.clue.steps) ? saved.clue : null;
  world.activities = {
    achievements: unlocked,
    title: TITLES.some(t => t.id === saved?.title) ? saved.title : 'none',
    dungeonClears: Number.isInteger(saved?.dungeonClears) && saved.dungeonClears > 0 ? saved.dungeonClears : 0,
    cluesSolved: Number.isInteger(saved?.cluesSolved) && saved.cluesSolved > 0 ? saved.cluesSolved : 0,
    contractsDone: Number.isInteger(saved?.contractsDone) && saved.contractsDone > 0 ? saved.contractsDone : 0,
    daily: validDaily(saved?.daily),
    clue
  };
  world.dungeon = { active: false, id: null, wave: 0, enemies: [] };
  return world.activities;
}

export function activitiesSave(world) {
  const act = world.activities;
  if (!act) return undefined;
  return {
    achievements: act.achievements,
    title: act.title,
    dungeonClears: act.dungeonClears,
    cluesSolved: act.cluesSolved,
    contractsDone: act.contractsDone,
    daily: act.daily,
    clue: act.clue
  };
}

function spawnWave(dungeonDef, waveIndex, origin) {
  const wave = dungeonDef.waves[waveIndex] || [];
  return wave.map(entry => ({
    ...entry,
    x: origin.x + entry.dx,
    z: origin.z + entry.dz
  }));
}

export function startDungeon(world, dungeonId, teleportFromTown = false) {
  const def = DUNGEONS.find(d => d.id === dungeonId);
  if (!def) return false;
  if (world.active || world.dungeon?.active) {
    world.notice = 'Finish your current encounter first.';
    return false;
  }
  const nearPortal = distance(world.player, def) <= 12;
  if (!nearPortal) {
    if (teleportFromTown && isSafe(world.player)) {
      world.player.x = def.x;
      world.player.z = def.z;
    } else {
      world.notice = `Travel to ${def.name} (${def.x}, ${def.z}) or queue from inside a town.`;
      return false;
    }
  }
  world.dungeon = {
    active: true,
    id: def.id,
    name: def.name,
    wave: 0,
    enemies: spawnWave(def, 0, def)
  };
  world.notice = `${def.name} — Wave 1/${def.waves.length} begins!`;
  if (world.chronicle) world.chronicle.revision++;
  return true;
}

export function stepDungeon(world, dt) {
  const dg = world.dungeon;
  if (!dg?.active) return;
  const def = DUNGEONS.find(d => d.id === dg.id);
  if (!def) {
    dg.active = false;
    return;
  }
  for (const enemy of dg.enemies) {
    if (enemy.hp <= 0 && !enemy._rewarded) {
      enemy._rewarded = true;
      recordKill(world, enemy.id, Boolean(enemy.boss));
    }
  }
  const hpBefore = world.player.hp;
  advanceEnemies(dg.enemies, [world.player], dt, false, world.onDamage);
  if (world.player.hp < hpBefore) world.player.combo = 0;
  if (!world.player.hp) {
    dg.active = false;
    dg.enemies = [];
    respawn(world);
    return;
  }
  if (dg.enemies.every(e => e.hp <= 0)) {
    dg.wave++;
    if (dg.wave < def.waves.length) {
      dg.enemies = spawnWave(def, dg.wave, world.player);
      world.notice = `${def.name} — Wave ${dg.wave + 1}/${def.waves.length}!`;
    } else {
      dg.active = false;
      dg.enemies = [];
      const mult = talentMods(world).lootMult;
      const coin = Math.round(def.rewardMoonstone * mult);
      world.carried.moonstone = (world.carried.moonstone || 0) + coin;
      if (def.rewardItem && Object.hasOwn(items, def.rewardItem)) {
        world.carried[def.rewardItem] = (world.carried[def.rewardItem] || 0) + 1;
      }
      if (world.activities) world.activities.dungeonClears++;
      if (world.chronicle) {
        world.chronicle.xp = Math.min(2000, (world.chronicle.xp || 0) + def.rewardXp);
        world.chronicle.events?.push('clear');
        world.chronicle.revision++;
      }
      const lootName = items[def.rewardItem]?.name || 'treasure';
      world.notice = `${def.name} cleared! +${coin} moonstone and ${lootName}!`;
    }
  }
}

export const CLUE_TIERS = {
  easy: { name: 'Easy', steps: 2, qp: 0, coin: 45, xp: 30 },
  hard: { name: 'Hard', steps: 3, qp: 3, coin: 100, xp: 50 },
  master: { name: 'Master', steps: 4, qp: 8, coin: 175, xp: 80 }
};
const CLUE_OFFSETS = [0, 5, 2, 8];

export function claimClue(world, tier = 'easy') {
  if (!world.activities) attachActivities(world);
  const act = world.activities;
  const spec = CLUE_TIERS[tier] || CLUE_TIERS.easy;
  if (act.clue) {
    const cur = act.clue.steps[act.clue.step];
    world.notice = `Clue (${act.clue.step + 1}/${act.clue.steps.length}): ${cur.riddle}`;
    return act.clue;
  }
  if (questPoints(world) < spec.qp) {
    world.notice = `${spec.name} trails need ${spec.qp} quest points (you have ${questPoints(world)}).`;
    return null;
  }
  const idxA = (act.cluesSolved * 3 + (world.chapter || 0)) % CLUE_POOL.length;
  const steps = [];
  for (let i = 0; i < spec.steps; i++) steps.push(CLUE_POOL[(idxA + CLUE_OFFSETS[i]) % CLUE_POOL.length]);
  act.clue = { step: 0, steps, tier };
  world.notice = `New ${spec.name} Clue Scroll (${spec.steps} steps): ${act.clue.steps[0].riddle}`;
  if (world.chronicle) world.chronicle.revision++;
  return act.clue;
}

export function currentClueTarget(world) {
  const clue = world.activities?.clue;
  if (!clue) return null;
  const entry = clue.steps[clue.step];
  const place = placeById(entry?.id);
  return place ? { ...place, riddle: entry.riddle, step: clue.step } : null;
}

export function atClueSpot(world) {
  const target = currentClueTarget(world);
  return target && distance(world.player, target) <= 14 ? target : null;
}

const CASKET_LOOT = ['blade_crown', 'a_starfall', 'j_stormring', 'bow_spell', 'mace_thane', 'a_titanweave', 'j_titanamulet'];

export function digClue(world) {
  const act = world.activities;
  if (!act?.clue) return false;
  const target = atClueSpot(world);
  if (!target) {
    const t = currentClueTarget(world);
    world.notice = t ? `Walk closer to the riddle location: ${t.riddle}` : 'No active clue.';
    return false;
  }
  const spec = CLUE_TIERS[act.clue.tier] || CLUE_TIERS.easy;
  if (act.clue.step < act.clue.steps.length - 1) {
    act.clue.step++;
    const next = act.clue.steps[act.clue.step];
    world.notice = `Clue ${act.clue.step} solved at ${target.name}! Next riddle (${act.clue.step + 1}/${act.clue.steps.length}): ${next.riddle}`;
    if (world.chronicle) {
      world.chronicle.xp = Math.min(2000, (world.chronicle.xp || 0) + 12);
      world.chronicle.events?.push('travel');
      world.chronicle.revision++;
    }
    return true;
  }
  const lootId = CASKET_LOOT[act.cluesSolved % CASKET_LOOT.length];
  const coin = Math.round((spec.coin + (act.cluesSolved % 4) * 5) * talentMods(world).lootMult);
  world.carried.moonstone = (world.carried.moonstone || 0) + coin;
  if (Object.hasOwn(items, lootId)) world.carried[lootId] = (world.carried[lootId] || 0) + 1;
  act.cluesSolved++;
  act.clue = null;
  world.notice = `Unearthed a ${spec.name} Treasure Casket at ${target.name}! +${coin} moonstone & ${items[lootId]?.name || 'relic'}!`;
  if (world.chronicle) {
    world.chronicle.xp = Math.min(2000, (world.chronicle.xp || 0) + spec.xp);
    world.chronicle.events?.push('quest');
    world.chronicle.revision++;
  }
  return true;
}

// Daily challenges: one rotating bonus objective per UTC calendar day.
// Progress is measured against the lifetime counters, snapshotted when the
// day rolls, so nothing extra needs persisting per action.
export const DAILY_KINDS = [
  { kind: 'gather', need: 12, reward: 60 },
  { kind: 'slay', need: 15, reward: 60 },
  { kind: 'clue', need: 1, reward: 80 },
  { kind: 'dungeon', need: 1, reward: 100 }
];

export function dailyText(daily) {
  if (!daily) return 'No challenge today.';
  if (daily.kind === 'gather') return `Gather ${daily.need} resources`;
  if (daily.kind === 'slay') return `Slay ${daily.need} wild creatures`;
  if (daily.kind === 'clue') return 'Solve a treasure trail';
  return 'Clear a wave dungeon';
}

function dailyCounter(world, kind) {
  if (kind === 'gather') return world.professions?.gathered || 0;
  if (kind === 'slay') return world.wilderness?.wildKills || 0;
  if (kind === 'clue') return world.activities?.cluesSolved || 0;
  return world.activities?.dungeonClears || 0;
}

export function dailyChallenge(world, now = Date.now()) {
  if (!world.activities) attachActivities(world);
  const act = world.activities;
  const today = new Date(now).toISOString().slice(0, 10);
  if (!act.daily || act.daily.date !== today) {
    const def = DAILY_KINDS[Math.floor(now / 86400000) % DAILY_KINDS.length];
    act.daily = { date: today, kind: def.kind, need: def.need, from: dailyCounter(world, def.kind), done: false };
    if (world.chronicle) world.chronicle.revision++;
  }
  return act.daily;
}

export function dailyProgress(world) {
  const d = world.activities?.daily;
  if (!d) return 0;
  return Math.max(0, dailyCounter(world, d.kind) - (d.from || 0));
}

export function claimDaily(world, now = Date.now()) {
  const d = dailyChallenge(world, now);
  if (d.done) {
    world.notice = "Today's challenge is already claimed.";
    return false;
  }
  if (dailyProgress(world) < d.need) {
    world.notice = `Daily: ${dailyText(d)} (${dailyProgress(world)}/${d.need}).`;
    return false;
  }
  d.done = true;
  const coin = (DAILY_KINDS.find(k => k.kind === d.kind) || DAILY_KINDS[0]).reward;
  world.carried.moonstone = (world.carried.moonstone || 0) + coin;
  if (world.chronicle) {
    world.chronicle.xp = Math.min(2000, (world.chronicle.xp || 0) + 40);
    world.chronicle.events?.push('quest');
    world.chronicle.revision++;
  }
  world.notice = `Daily challenge complete! +${coin} moonstone & bonus XP.`;
  return true;
}

export function completeContract(world, contractId) {
  const prof = world.professions;
  const act = world.activities;
  const c = CONTRACTS.find(entry => entry.id === contractId);
  if (!prof || !act || !c) return false;
  if (!isSafe(world.player)) {
    world.notice = 'Deliver supply contracts inside a protected town.';
    return false;
  }
  if ((prof.bag[c.reqMat] || 0) < c.qty) {
    world.notice = `Need ${c.qty}× ${MATERIALS[c.reqMat].name} to fulfill ${c.name}.`;
    return false;
  }
  prof.bag[c.reqMat] -= c.qty;
  const coin = Math.round(c.reward * talentMods(world).lootMult);
  world.carried.moonstone = (world.carried.moonstone || 0) + coin;
  act.contractsDone++;
  grantSkillXp(world, c.skill, c.xp);
  if (world.chronicle) {
    world.chronicle.xp = Math.min(2000, (world.chronicle.xp || 0) + 15);
    world.chronicle.events?.push('quest');
    world.chronicle.revision++;
  }
  world.notice = `Delivered ${c.name}! +${coin} moonstone & +${c.xp} ${c.skill} XP.`;
  return true;
}

export function setTitle(world, titleId) {
  const act = world.activities;
  if (!act) return false;
  if (titleId !== 'none' && !unlockedTitles(world).some(t => t.id === titleId)) return false;
  act.title = titleId;
  const name = TITLES.find(t => t.id === titleId)?.name || 'No Title';
  world.notice = titleId === 'none' ? 'Cleared character title.' : `Equipped title: ${name}.`;
  if (world.chronicle) world.chronicle.revision++;
  return true;
}

export function unlockedTitles(world) {
  const done = new Set(world.activities?.achievements || []);
  const ids = new Set(['none']);
  for (const a of ACHIEVEMENTS) {
    if (a.title && done.has(a.id)) ids.add(a.title);
  }
  return TITLES.filter(t => ids.has(t.id));
}

export function achievementPoints(world) {
  const done = new Set(world.activities?.achievements || []);
  return ACHIEVEMENTS.reduce((sum, a) => sum + (done.has(a.id) ? a.pts : 0), 0);
}

export function checkAchievements(world) {
  const act = world.activities;
  if (!act) return [];
  const newly = [];
  for (const a of ACHIEVEMENTS) {
    if (act.achievements.includes(a.id)) continue;
    if (a.test(world)) {
      act.achievements.push(a.id);
      newly.push(a);
      world.carried.moonstone = (world.carried.moonstone || 0) + a.reward;
      if (world.chronicle) {
        world.chronicle.xp = Math.min(2000, (world.chronicle.xp || 0) + 12);
        world.chronicle.events?.push('quest');
        world.chronicle.revision++;
      }
      if (a.tier === 'Grandmaster' && world.talents) {
        world.talents.bonus = Math.min(20, (world.talents.bonus || 0) + 1);
      }
      if (a.id === 'completionist' && world.professions) {
        world.professions.bag.cape_completionist = (world.professions.bag.cape_completionist || 0) + 1;
      }
      world.notice = `Achievement Unlocked: ${a.name} (+${a.reward} moonstone)!`;
    }
  }
  return newly;
}
