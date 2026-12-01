// WoW-style skill bar for GraveGain 3dE. Slots 1-2 alias the existing
// basic attack and racial special; slots 3-8 are spirit-fueled skills.
// Pure data plus validation helpers; simulation.js owns the effects.
export const SPIRIT_MAX = 100;
export const SPIRIT_REGEN = 8;

export const SKILLS = [
  {
    id: 'second-wind', name: 'Second Wind', icon: '\u{1F49A}', key: '3',
    cost: 40, cooldown: 25, effect: 'heal',
    desc: 'Catch your breath: restore 35% of max health instantly.'
  },
  {
    id: 'ghost-step', name: 'Ghost Step', icon: '\u{1F47B}', key: '4',
    cost: 25, cooldown: 12, effect: 'blink',
    desc: 'Slip 8 metres in your facing (or movement) direction.'
  },
  {
    id: 'bulwark', name: 'Bulwark', icon: '\u{1F6E1}\uFE0F', key: '5',
    cost: 30, cooldown: 20, effect: 'ward',
    desc: 'Raise a ward absorbing 40 damage plus 15 per cleared shrine for 6 seconds.'
  },
  {
    id: 'starfall', name: 'Starfall', icon: '\u{1F320}', key: '6',
    cost: 50, cooldown: 30, effect: 'aoe',
    desc: 'Call down starfire: heavy damage to every foe within 8 metres.'
  },
  {
    id: 'snare', name: 'Snare', icon: '\u{1F578}\uFE0F', key: '7',
    cost: 20, cooldown: 15, effect: 'slow',
    desc: 'Tangle every foe within 6 metres, halving their speed for 6 seconds.'
  },
  {
    id: 'rally', name: 'Rallying Cry', icon: '\u{1F4EF}', key: '8',
    cost: 30, cooldown: 30, effect: 'rally',
    desc: 'A war cry: +50% attack and special damage for 8 seconds.'
  }
];

export const BAR = [
  { key: '1', id: 'strike', name: 'Strike', icon: '\u2694\uFE0F', desc: 'A basic swing at the nearest foe in reach. (Space)' },
  { key: '2', id: 'special', name: 'Special', icon: '\u2726', desc: 'Your racial special: hits everything in reach. (Q, 5s cooldown)' },
  ...SKILLS.map(skill => ({ key: skill.key, id: skill.id, name: skill.name, icon: skill.icon, desc: skill.desc }))
];

const byId = id => SKILLS.find(skill => skill.id === id);

export function canCast(world, id) {
  const skill = byId(id);
  if (!skill) return { ok: false, reason: 'Unknown skill.' };
  if (world.player.dodge) return { ok: false, reason: 'Cannot cast while dodging.' };
  if ((world.skillCd?.[id] ?? 0) > 0) return { ok: false, reason: skill.name + ' is not ready.' };
  if ((world.spirit ?? SPIRIT_MAX) < skill.cost) return { ok: false, reason: 'Not enough spirit.' };
  return { ok: true, skill };
}

export function skillCooldown(id) {
  return byId(id)?.cooldown ?? 0;
}
