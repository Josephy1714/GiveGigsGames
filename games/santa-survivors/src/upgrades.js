const POOL = [
  { id: 'dmg', title: 'Hot Cocoa Damage', desc: '+18% damage — extra marshmallow heat', rarity: 'common', stat: 'damage', value: 0.18 },
  { id: 'aspd', title: 'Sleigh Tempo', desc: '−12% weapon cooldown — reindeer pace', rarity: 'common', stat: 'cooldown', value: 0.12 },
  { id: 'area', title: 'Bigger Stockings', desc: '+15% area / range — room for more coal', rarity: 'common', stat: 'area', value: 0.15 },
  { id: 'proj', title: 'Extra Ornament', desc: '+1 projectile / orbit — tree overcrowding', rarity: 'rare', stat: 'projectiles', value: 1 },
  { id: 'spd', title: 'Peppermint Rush', desc: '+12% move speed — candy-cane jet fuel', rarity: 'common', player: 'speed', value: 0.12 },
  { id: 'hp', title: 'Fruitcake Fortitude', desc: '+25 max HP & heal — denser than expected', rarity: 'common', player: 'hp', value: 25 },
  { id: 'pickup', title: 'Magnet Mittens', desc: '+20% cheer pickup range', rarity: 'common', player: 'pickup', value: 0.2 },
  { id: 'armor', title: 'Woolen Armor', desc: '+5% damage reduction — grandma knit', rarity: 'rare', player: 'armor', value: 0.05 },
  { id: 'crit', title: 'Mistletoe Crit', desc: '+8% crit chance — smooch of doom', rarity: 'rare', stat: 'crit', value: 0.08 },
  { id: 'wep', title: 'Workshop Polish', desc: 'Level up starting weapon — elf QC approved', rarity: 'rare', stat: 'weaponLevel', value: 1 },
  { id: 'luck', title: 'Lucky Ribbon', desc: '+15% luck — better stocking stuffers', rarity: 'rare', player: 'luck', value: 0.15 },
  { id: 'jump', title: 'Rooftop Spring', desc: '+10% jump height — chimney ready', rarity: 'common', player: 'jump', value: 0.1 },
  { id: 'regen', title: 'Eggnog Regen', desc: '+1.5 HP/sec — spiked convalescence', rarity: 'rare', player: 'regen', value: 1.5 },
  { id: 'duration', title: 'Longer Carol', desc: '+20% effect duration — one more verse', rarity: 'common', stat: 'duration', value: 0.2 },
  { id: 'holly', title: 'Holly Barricade', desc: '+8% armor & +10 HP — prickly defense', rarity: 'epic', player: 'armor', value: 0.08, alsoHp: 10 },
  { id: 'star', title: 'North Star Aim', desc: '+10% crit & +10% damage — guided by light', rarity: 'epic', stat: 'crit', value: 0.1, alsoDamage: 0.1 },
  { id: 'sleigh', title: 'Sleigh Turbo', desc: '+18% move speed — midnight express', rarity: 'epic', player: 'speed', value: 0.18 },
];

const RARITY_WEIGHT = { common: 1, rare: 0.42, epic: 0.16 };

export function rollOffers(count, luck = 1) {
  const offers = [];
  const used = new Set();
  let guard = 0;
  while (offers.length < count && guard++ < 40) {
    const item = weightedPick(luck);
    if (used.has(item.id)) continue;
    used.add(item.id);
    offers.push({ ...item });
  }
  return offers;
}

function weightedPick(luck) {
  const bag = POOL.map((p) => ({
    p,
    w: (RARITY_WEIGHT[p.rarity] || 0.2) * (p.rarity === 'common' ? 1 : luck),
  }));
  const sum = bag.reduce((a, b) => a + b.w, 0);
  let r = Math.random() * sum;
  for (const b of bag) {
    r -= b.w;
    if (r <= 0) return b.p;
  }
  return POOL[0];
}

export function rarityColor(r) {
  if (r === 'rare') return '#5ec8ff';
  if (r === 'epic') return '#f0d060';
  return '#d7e6f5';
}
