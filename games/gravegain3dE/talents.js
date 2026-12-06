import { isSafe } from './loot.js';

// WoW-style 3-tree talent specialization system for GraveGain 3dE.
export const TALENT_TREES = [
  {
    id: 'vanguard',
    name: 'Vanguard',
    color: '#6fb3d2',
    blurb: 'Fortress vitality, shields, and reflective ward armor.',
    talents: [
      { id: 'iron-skin', name: 'Iron Skin', maxRank: 3, desc: '+10% max health per rank.' },
      { id: 'thorns', name: 'Thorned Mail', maxRank: 3, desc: 'Reflects 15% of incoming melee hits per rank.' },
      { id: 'aegis', name: 'Stone Aegis', maxRank: 3, desc: '+30% Bulwark shield strength per rank.' },
      { id: 'vital-wind', name: 'Vital Wind', maxRank: 3, desc: '+12% Second Wind heal & -3s cooldown per rank.' }
    ]
  },
  {
    id: 'fury',
    name: 'Fury',
    color: '#e87a64',
    blurb: 'Critical strikes, combo escalation, and battle bloodlust.',
    talents: [
      { id: 'keen-edge', name: 'Keen Edge', maxRank: 3, desc: '+9% critical strike chance (1.75x dmg) per rank.' },
      { id: 'relentless', name: 'Relentless Strikes', maxRank: 3, desc: '+12% combo chain damage per rank.' },
      { id: 'bloodlust', name: 'Bloodlust', maxRank: 3, desc: 'Restore 6% max health per rank on every kill.' },
      { id: 'war-cry', name: 'Battle Cry', maxRank: 3, desc: '+3s Rallying Cry duration & +8% haste while active per rank.' }
    ]
  },
  {
    id: 'astral',
    name: 'Astral',
    color: '#b794f4',
    blurb: 'Deep spirit reserves, starfire radius, and moonstone fortune.',
    talents: [
      { id: 'spirit-well', name: 'Spirit Well', maxRank: 3, desc: '+20 max Spirit & +2.5/s regen per rank.' },
      { id: 'star-surge', name: 'Astral Surge', maxRank: 3, desc: '+25% Starfall damage & +1.5m radius per rank.' },
      { id: 'wind-step', name: 'Windstep', maxRank: 3, desc: '+7% movement speed per rank.' },
      { id: 'fortune', name: 'Moonstone Fortune', maxRank: 3, desc: '+20% bonus Moonstone from kills & bounties per rank.' }
    ]
  }
];

const ALL_TALENTS = TALENT_TREES.flatMap(tree => tree.talents);

export function attachTalents(world, saved = {}) {
  const ranks = {};
  for (const t of ALL_TALENTS) {
    const r = saved?.ranks?.[t.id];
    ranks[t.id] = Number.isInteger(r) && r > 0 ? Math.min(t.maxRank, r) : 0;
  }
  world.talents = {
    ranks,
    bonus: Number.isInteger(saved?.bonus) && saved.bonus > 0 ? Math.min(20, saved.bonus) : 0
  };
  return world.talents;
}

export function talentsSave(world) {
  if (!world.talents) return undefined;
  return { ranks: world.talents.ranks, bonus: world.talents.bonus || 0 };
}

export function totalTalentPoints(world) {
  const renownBonus = world.chronicle ? Math.max(0, (world.chronicle.level || 1) - 1) : 0;
  return 1 + renownBonus + (world.chapter || 0) + (world.talents?.bonus || 0);
}

export function spentTalentPoints(world) {
  if (!world.talents?.ranks) return 0;
  return Object.values(world.talents.ranks).reduce((sum, v) => sum + (v || 0), 0);
}

export function availableTalentPoints(world) {
  return Math.max(0, totalTalentPoints(world) - spentTalentPoints(world));
}

export function spendTalent(world, talentId) {
  if (!world.talents) attachTalents(world);
  const def = ALL_TALENTS.find(t => t.id === talentId);
  if (!def) return false;
  const current = world.talents.ranks[talentId] || 0;
  if (current >= def.maxRank) {
    world.notice = def.name + ' is already at max rank.';
    return false;
  }
  if (availableTalentPoints(world) <= 0) {
    world.notice = 'Earn Renown, clear Shrines, or complete Achievements for more talent points.';
    return false;
  }
  world.talents.ranks[talentId] = current + 1;
  world.notice = `Learned ${def.name} (Rank ${current + 1}/${def.maxRank}).`;
  if (world.chronicle) {
    world.chronicle.events?.push('level');
    world.chronicle.revision++;
  }
  return true;
}

export function respecTalents(world) {
  if (!world.talents) return false;
  if (!isSafe(world.player)) {
    world.notice = 'Return to a protected town to reset talents.';
    return false;
  }
  for (const t of ALL_TALENTS) world.talents.ranks[t.id] = 0;
  world.notice = 'Talents reset. All points refunded.';
  if (world.chronicle) world.chronicle.revision++;
  return true;
}

export function talentMods(world) {
  const r = world?.talents?.ranks || {};
  return {
    hpMult: 1 + 0.1 * (r['iron-skin'] || 0),
    thorns: 0.15 * (r['thorns'] || 0),
    wardMult: 1 + 0.3 * (r['aegis'] || 0),
    healMult: 1 + 0.12 * (r['vital-wind'] || 0),
    healCdCut: 3 * (r['vital-wind'] || 0),
    critChance: 0.09 * (r['keen-edge'] || 0),
    comboBonus: 0.12 * (r['relentless'] || 0),
    lifesteal: 0.06 * (r['bloodlust'] || 0),
    rallyExtra: 3 * (r['war-cry'] || 0),
    rallyHaste: 1 + 0.08 * (r['war-cry'] || 0),
    spiritMaxBonus: 20 * (r['spirit-well'] || 0),
    spiritRegenBonus: 2.5 * (r['spirit-well'] || 0),
    starfallMult: 1 + 0.25 * (r['star-surge'] || 0),
    starfallRadius: 1.5 * (r['star-surge'] || 0),
    speedMult: 1 + 0.07 * (r['wind-step'] || 0),
    lootMult: 1 + 0.2 * (r['fortune'] || 0)
  };
}
