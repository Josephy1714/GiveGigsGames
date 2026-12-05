/** GraveGain canon races/classes/enemies/places for the RPG Podcast Bot. */

export const RACES = {
  human: {
    id: 'human', name: 'Human', emoji: '👩‍🚀',
    hp: 2, atk: 0, def: 0, spd: 0,
    blurb: 'Balanced line-holder. Shield Wall grit, steady boots, no race abandons another.',
  },
  elf: {
    id: 'elf', name: 'Elf', emoji: '🧝‍♀️',
    hp: -2, atk: 1, def: 0, spd: 1,
    blurb: 'Fast spellweaver. Frail frame, quick feet, keen eye on the ley-line.',
  },
  dwarf: {
    id: 'dwarf', name: 'Dwarf', emoji: '⛏️',
    hp: 8, atk: 0, def: 1, spd: -1,
    blurb: 'Stout forge-kin. Extra bulk and plating, slower march, poison-hardy grit.',
  },
  orc: {
    id: 'orc', name: 'Orc', emoji: '👹',
    hp: 5, atk: 1, def: 0, spd: 0,
    blurb: 'Fierce blood-kin. Heavy hits and heavy frame, honor-bound to the Compact.',
  },
};

export const CLASSES = {
  rifleman: {
    id: 'rifleman', name: 'Line Rifleman', emoji: '🔫',
    hp: 20, atk: 5, def: 1, spd: 3,
    ability: { id: 'burst_fire', name: 'Burst Fire', cd: 3, kind: 'aoe', bonus: 1, desc: 'Hit all foes for weapon damage +1' },
    blurb: 'Steady aim, sealed helm, no one left behind.',
  },
  sapper: {
    id: 'sapper', name: 'Forge Sapper', emoji: '🛠️',
    hp: 30, atk: 4, def: 3, spd: 1,
    ability: { id: 'stone_oath', name: 'Stone Oath', cd: 4, kind: 'guard', shield: 6, heal: 4, desc: 'Gain 6 shield and mend 4 HP' },
    blurb: 'Carry the big charge, light the dark, break the golems.',
  },
  runner: {
    id: 'runner', name: 'Grove Runner', emoji: '🌿',
    hp: 18, atk: 7, def: 0, spd: 4,
    ability: { id: 'hex_nova', name: 'Hex Nova', cd: 3, kind: 'aoe', bonus: 0, slow: 1, desc: 'Damage all foes and slow them one turn' },
    blurb: 'Fast feet, quiet steps, field-blessed.',
  },
  warrior: {
    id: 'warrior', name: 'Compact Warrior', emoji: '⚔️',
    hp: 24, atk: 6, def: 1, spd: 2,
    ability: { id: 'whirlwind', name: 'Whirlwind', cd: 3, kind: 'aoe', bonus: 0, desc: 'Strike every foe in reach' },
    blurb: 'Front-line blade of the Compact.',
  },
  mage: {
    id: 'mage', name: 'Ley Mage', emoji: '🔮',
    hp: 18, atk: 6, def: 0, spd: 2,
    ability: { id: 'arcane_storm', name: 'Arcane Storm', cd: 3, kind: 'aoe', bonus: 2, desc: 'Ley damage to all foes +2' },
    blurb: 'Channel the ley-line itself. Fragile frame, storm-grade aim.',
  },
  tank: {
    id: 'tank', name: 'Bulwark Tank', emoji: '🛡️',
    hp: 32, atk: 4, def: 3, spd: 1,
    ability: { id: 'bulwark', name: 'Bulwark Stance', cd: 4, kind: 'guard', shield: 8, heal: 2, desc: 'Gain 8 shield and mend 2 HP' },
    blurb: 'Walking wall. Take the hits so the line never has to.',
  },
  support: {
    id: 'support', name: 'Field Support', emoji: '⚕️',
    hp: 22, atk: 4, def: 1, spd: 3,
    ability: { id: 'mend_surge', name: 'Mend Surge', cd: 3, kind: 'heal', heal: 8, desc: 'Heal self or ally for 8' },
    blurb: 'Combat medic of the march. Patch wounds, keep feet moving east.',
  },
};

export const ENEMIES = {
  shambler: { id: 'shambler', name: 'Risen Shambler', emoji: '🧟', hp: 12, atk: 2, def: 0, spd: 2, xp: 3, boss: false },
  swarm: { id: 'swarm', name: 'Skull Swarm', emoji: '💀', hp: 6, atk: 3, def: 0, spd: 4, xp: 2, boss: false },
  brute: { id: 'brute', name: 'Zed Brute', emoji: '👹', hp: 22, atk: 5, def: 1, spd: 1, xp: 5, boss: false },
  necro: { id: 'necro', name: 'Array Necromancer', emoji: '🧙', hp: 18, atk: 4, def: 0, spd: 2, xp: 7, boss: false },
  goblin: { id: 'goblin', name: 'Goblin Scout', emoji: '👺', hp: 8, atk: 2, def: 0, spd: 3, xp: 2, boss: false },
  wraith: { id: 'wraith', name: 'Grove Wraith', emoji: '👻', hp: 14, atk: 3, def: 0, spd: 3, xp: 4, boss: false },
  golem: { id: 'golem', name: 'Forge Golem Shard', emoji: '🗿', hp: 26, atk: 5, def: 2, spd: 1, xp: 6, boss: false },
  wright: { id: 'wright', name: 'James Wright, the First Risen', emoji: '🪦', hp: 32, atk: 3, def: 0, spd: 2, xp: 12, boss: true },
  mirathiel: { id: 'mirathiel', name: 'Mirathiel, Echo of the Elder', emoji: '👻', hp: 40, atk: 5, def: 0, spd: 3, xp: 14, boss: true },
  warden: { id: 'warden', name: 'The Vault Warden', emoji: '🗿', hp: 48, atk: 6, def: 2, spd: 1, xp: 16, boss: true },
  karguk: { id: 'karguk', name: 'Karguk, Blood-Bound Berserker', emoji: '😈', hp: 55, atk: 6, def: 1, spd: 2, xp: 18, boss: true },
  titan: { id: 'titan', name: 'Gate Titan, Herald of Necrogenesis', emoji: '👹', hp: 70, atk: 7, def: 2, spd: 1, xp: 24, boss: true },
};

export const SECTORS = [
  {
    id: 'crash_flats', name: 'Crash Flats',
    brief: 'Dropship 420 is down. Fifteen risen converging — helmet seals LOCKED.',
    foes: ['shambler', 'shambler', 'goblin', 'swarm'],
    boss: 'wright',
  },
  {
    id: 'whisper_groves', name: 'Whisper Groves',
    brief: 'The Mother Tree bleeds corruption. Free the fallen seers.',
    foes: ['shambler', 'swarm', 'wraith', 'necro'],
    boss: 'mirathiel',
  },
  {
    id: 'sparkite_cut', name: 'Sparkite Cut',
    brief: 'Lower forges overrun. Stay in the lit lanes.',
    foes: ['shambler', 'brute', 'golem', 'goblin'],
    boss: 'warden',
  },
  {
    id: 'ash_gate', name: 'Ash Gate',
    brief: 'Risen orcs ahead — Groknak’s blood, wrong eyes. Aim for the joints.',
    foes: ['brute', 'brute', 'swarm', 'necro'],
    boss: 'karguk',
  },
  {
    id: 'relay_approach', name: 'Relay Approach',
    brief: 'Hades’ spire on the horizon. Carry the charge by hand.',
    foes: ['brute', 'necro', 'wraith', 'golem', 'swarm'],
    boss: 'titan',
  },
];

export const CHARACTER_NAMES = [
  'Lisa', 'Borin', 'Aelindra', 'Groknak', 'Chen', 'Angel', 'Arty', 'Guy',
  'Rook', 'Nyx', 'Thorn', 'Pax', 'Mira', 'Jax', 'Sable', 'Quinn',
  'Iri', 'Vex', 'Dax', 'Lumen', 'Kael', 'Riven', 'Moss', 'Pike',
];

export const LORE_ASIDES = [
  'MoonRock air kills unsealed humans in ninety seconds.',
  'The Compact of Shared Blood: no race abandons another.',
  'MERCENARY dream-picked FarStar; it did not foresee Lucifer Hades.',
  'James Wright was the first colonist to breathe MoonRock air — and the first to rise.',
  'Sparkite powers dwarven forges and Hades’ Array alike.',
  'Giantess hangs purple overhead; her dreams become the magical field.',
  'LuckyStarShip slept 50,000 souls for 200 years.',
  'Angel Good authorized SafeSpaces, KillCredits, and the sky-hammer.',
];
