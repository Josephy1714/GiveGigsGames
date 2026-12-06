/** Occupations, traits, 20 skills — GDD §8 */

export const OCCUPATIONS = {
  paramedic: {
    name: 'Paramedic',
    skills: { firstAid: 3, fitness: 1 },
    points: 8,
    blurb: 'Starts with strong first aid and light fitness. Best at keeping blood inside people.',
  },
  engineer: {
    name: 'Structural Engineer',
    skills: { carpentry: 2, electrical: 2, metalworking: 1 },
    points: 8,
    blurb: 'Building, wiring, and metalwork come easier. Ideal for bases and Infinite Creation.',
  },
  ranger: {
    name: 'Park Ranger',
    skills: { foraging: 2, trapping: 2, fitness: 1 },
    points: 8,
    blurb: 'Reads the land — forage, traps, and staying on your feet farther from town.',
  },
  burglar: {
    name: 'Burglar',
    skills: { nimble: 2, shortBlade: 1, strength: 1 },
    points: 8,
    blurb: 'Quiet feet and close-range knives. Stronger opening loadout for tight rooms.',
  },
  veteran: {
    name: 'Veteran',
    skills: { firearms: 2, fitness: 1, shortBlunt: 1 },
    points: 8,
    blurb: 'Combat habits stick. Firearms and blunt tools start a step ahead.',
  },
  unemployed: {
    name: 'Unemployed',
    skills: {},
    points: 10,
    blurb: 'No trained edge — but two extra trait points to shape who you become.',
  },
};

/**
 * cost < 0 → beneficial (spends points). cost > 0 → disadvantage (refunds points).
 * effects keys are consumed by traitMods().
 */
export const TRAITS = {
  // —— original ——
  fieldSurgeon: {
    name: 'Field Surgeon',
    cost: -6,
    desc: 'Bandages and sutures work better; gore does not spike panic.',
    effects: { bandageMult: 1.35, gorePanicMult: 0 },
  },
  organizedPacker: {
    name: 'Organized Packer',
    cost: -4,
    desc: '+15% effective pack capacity (weight thresholds feel lighter).',
    effects: { packWeightMult: 1.15 },
  },
  ironStomach: {
    name: 'Iron Stomach',
    cost: -3,
    desc: '−50% chance of foodborne / dirty-water illness.',
    effects: { illnessRiskMult: 0.5 },
  },
  catsEyes: {
    name: "Cat's Eyes",
    cost: -2,
    desc: 'Better low-light vision — night fog and dusk cut zombie vision less against you.',
    effects: { nightVision: 1 },
  },
  hemophiliac: {
    name: 'Hemophiliac',
    cost: 6,
    desc: '+40% bleed rate from wounds.',
    effects: { bleedMult: 1.4 },
  },
  insomniac: {
    name: 'Insomniac',
    cost: 5,
    desc: 'Sleep recovers much more slowly.',
    effects: { sleepRecoveryMult: 0.55 },
  },
  asthmatic: {
    name: 'Asthmatic',
    cost: 5,
    desc: 'Sprint and combat drain stamina faster.',
    effects: { staminaDrainMult: 1.45 },
  },
  claustrophobic: {
    name: 'Claustrophobic',
    cost: 4,
    desc: 'Stress climbs inside tight buildings and interiors.',
    effects: { indoorStress: 1 },
  },
  heavySleeper: {
    name: 'Heavy Sleeper',
    cost: 3,
    desc: 'Harder to wake to noise — sleep ignores some disruption.',
    effects: { sleepNoiseIgnore: 1 },
  },
  curiousHands: {
    name: 'Curious Hands',
    cost: -3,
    desc: 'Infinite Creation: richer sparks; first discovery XP bonus.',
    effects: { discoveryXpBonus: 20, creationSparks: 1 },
  },

  // —— +15 beneficial ——
  lightStepper: {
    name: 'Light Stepper',
    cost: -3,
    desc: 'Footsteps are quieter (−6 dB).',
    effects: { footNoiseDb: -6 },
  },
  thickSkinned: {
    name: 'Thick Skinned',
    cost: -4,
    desc: 'Wounds bleed 25% less.',
    effects: { bleedMult: 0.75 },
  },
  athletic: {
    name: 'Athletic',
    cost: -5,
    desc: '−20% stamina drain when sprinting or fighting.',
    effects: { staminaDrainMult: 0.8 },
  },
  outdoorsman: {
    name: 'Outdoorsman',
    cost: -3,
    desc: 'Handles cold better (virtual clothing warmth).',
    effects: { clothingCloBonus: 0.25 },
  },
  nightOwl: {
    name: 'Night Owl',
    cost: -2,
    desc: '−15% sleep-pressure gain after dusk.',
    effects: { nightSleepPressureMult: 0.85 },
  },
  scavenger: {
    name: 'Scavenger',
    cost: -3,
    desc: '+25% chance to spot an extra scrap when looting piles.',
    effects: { extraLootChance: 0.25 },
  },
  strongBack: {
    name: 'Strong Back',
    cost: -4,
    desc: 'Encumbrance treats you as +2 Strength.',
    effects: { strengthBonus: 2 },
  },
  steadyHands: {
    name: 'Steady Hands',
    cost: -3,
    desc: '+12% melee damage.',
    effects: { meleeDamageMult: 1.12 },
  },
  brave: {
    name: 'Brave',
    cost: -3,
    desc: '−40% panic from taking wounds.',
    effects: { woundPanicMult: 0.6 },
  },
  resilient: {
    name: 'Resilient',
    cost: -4,
    desc: 'Wound infections climb 30% slower.',
    effects: { bacterialMult: 0.7 },
  },
  thriftyEater: {
    name: 'Thrifty Eater',
    cost: -2,
    desc: 'Food restores 20% more calories.',
    effects: { foodCalorieMult: 1.2 },
  },
  sprinter: {
    name: 'Sprinter',
    cost: -4,
    desc: '+12% sprint speed.',
    effects: { sprintSpeedMult: 1.12 },
  },
  quietCrafter: {
    name: 'Quiet Crafter',
    cost: -3,
    desc: 'Combining / hammering is −8 dB quieter.',
    effects: { craftNoiseDb: -8 },
  },
  traumaNurse: {
    name: 'Trauma Nurse',
    cost: -4,
    desc: 'Bandages are more effective (+25%).',
    effects: { bandageMult: 1.25 },
  },
  packMule: {
    name: 'Pack Mule',
    cost: -5,
    desc: '+20% carry weight before encumbrance tiers bite.',
    effects: { packWeightMult: 1.2 },
  },

  // —— +15 disadvantages ——
  clumsy: {
    name: 'Clumsy',
    cost: 3,
    desc: 'Louder footsteps (+8 dB).',
    effects: { footNoiseDb: 8 },
  },
  smoker: {
    name: 'Smoker',
    cost: 4,
    desc: '+30% stamina drain when sprinting.',
    effects: { staminaDrainMult: 1.3 },
  },
  weakStomach: {
    name: 'Weak Stomach',
    cost: 4,
    desc: '+60% food / dirty-water illness risk.',
    effects: { illnessRiskMult: 1.6 },
  },
  coward: {
    name: 'Coward',
    cost: 4,
    desc: '+50% panic when wounded.',
    effects: { woundPanicMult: 1.5 },
  },
  heartyAppetite: {
    name: 'Hearty Appetite',
    cost: 3,
    desc: 'Burns calories 20% faster.',
    effects: { calorieBurnMult: 1.2 },
  },
  shortSighted: {
    name: 'Short-Sighted',
    cost: 3,
    desc: 'Infected spot you from farther in low light.',
    effects: { enemyVisionBonus: 0.2 },
  },
  loudMouth: {
    cost: 4,
    name: 'Loud Mouth',
    desc: 'Even quiet movement radiates +5 dB.',
    effects: { footNoiseDb: 5 },
  },
  fragile: {
    name: 'Fragile',
    cost: 5,
    desc: 'Wounds bleed 30% harder.',
    effects: { bleedMult: 1.3 },
  },
  allergic: {
    name: 'Allergic',
    cost: 3,
    desc: 'Forage food is risky (+illness on berries / wild finds).',
    effects: { forageIllnessBonus: 0.25 },
  },
  unsteady: {
    name: 'Unsteady',
    cost: 4,
    desc: '−15% melee damage.',
    effects: { meleeDamageMult: 0.85 },
  },
  slowHealer: {
    name: 'Slow Healer',
    cost: 4,
    desc: 'Bandages are 30% less effective.',
    effects: { bandageMult: 0.7 },
  },
  conspicuous: {
    name: 'Conspicuous',
    cost: 5,
    desc: 'Infected vision range against you is +25%.',
    effects: { enemyVisionBonus: 0.25 },
  },
  dehydratedEasily: {
    name: 'Dehydrates Easily',
    cost: 3,
    desc: 'Thirst drains 25% faster.',
    effects: { thirstMult: 1.25 },
  },
  poorCirculation: {
    name: 'Poor Circulation',
    cost: 4,
    desc: 'Cold hits harder (−clothing warmth).',
    effects: { clothingCloBonus: -0.2 },
  },
  agoraphobic: {
    name: 'Agoraphobic',
    cost: 3,
    desc: 'Open ground raises stress; prefer interiors.',
    effects: { outdoorStress: 1 },
  },
};

export const SKILL_IDS = [
  'fitness', 'strength', 'sprinting', 'nimble',
  'shortBlunt', 'longBlunt', 'shortBlade', 'firearms', 'throwing',
  'carpentry', 'metalworking', 'electrical', 'mechanics', 'tailoring', 'chemistry',
  'firstAid', 'cooking', 'agriculture', 'foraging', 'trapping',
];

export const SKILL_LABELS = {
  fitness: 'Fitness',
  strength: 'Strength',
  sprinting: 'Sprinting',
  nimble: 'Nimble',
  shortBlunt: 'Short Blunt',
  longBlunt: 'Long Blunt',
  shortBlade: 'Short Blade',
  firearms: 'Firearms',
  throwing: 'Throwing',
  carpentry: 'Carpentry',
  metalworking: 'Metalworking',
  electrical: 'Electrical',
  mechanics: 'Mechanics',
  tailoring: 'Tailoring',
  chemistry: 'Chemistry',
  firstAid: 'First Aid',
  cooking: 'Cooking',
  agriculture: 'Agriculture',
  foraging: 'Foraging',
  trapping: 'Trapping',
};

export function createCharacter(occupationId = 'unemployed', traitIds = ['curiousHands']) {
  const occ = OCCUPATIONS[occupationId] || OCCUPATIONS.unemployed;
  const skills = {};
  for (const id of SKILL_IDS) {
    skills[id] = { level: occ.skills[id] || 0, xp: 0, rust: 0, lastUsedDay: 1 };
  }
  return {
    name: 'Survivor',
    occupationId,
    traits: [...traitIds],
    skills,
    daySurvived: 1,
    minutes: 8 * 60, // start 08:00
  };
}

export function gainSkillXp(character, skillId, amount) {
  const s = character.skills[skillId];
  if (!s) return;
  s.xp += amount;
  s.lastUsedDay = character.daySurvived;
  s.rust = 0;
  const need = 50 + s.level * 40;
  while (s.xp >= need && s.level < 10) {
    s.xp -= need;
    s.level += 1;
  }
}

export function effectiveSkill(character, skillId) {
  const s = character.skills[skillId];
  if (!s) return 0;
  return Math.max(0, s.level - (s.rust > 0 ? 1 : 0));
}

export function hasTrait(character, traitId) {
  return character.traits.includes(traitId);
}

/** Remaining trait points after occupation + selected traits. Must be ≥ 0 to start. */
export function traitPointsRemaining(occupationId, traitIds) {
  const occ = OCCUPATIONS[occupationId] || OCCUPATIONS.unemployed;
  let pts = occ.points;
  for (const id of traitIds) {
    const t = TRAITS[id];
    if (t) pts += t.cost;
  }
  return pts;
}

/** Aggregate multiplicative / additive mods from selected traits. */
export function traitMods(character) {
  const mods = {
    bleedMult: 1,
    staminaDrainMult: 1,
    sleepRecoveryMult: 1,
    illnessRiskMult: 1,
    packWeightMult: 1,
    nightVision: 0,
    gorePanicMult: 1,
    discoveryXpBonus: 0,
    creationSparks: 0,
    footNoiseDb: 0,
    clothingCloBonus: 0,
    nightSleepPressureMult: 1,
    extraLootChance: 0,
    strengthBonus: 0,
    meleeDamageMult: 1,
    woundPanicMult: 1,
    bacterialMult: 1,
    foodCalorieMult: 1,
    sprintSpeedMult: 1,
    craftNoiseDb: 0,
    bandageMult: 1,
    calorieBurnMult: 1,
    enemyVisionBonus: 0,
    forageIllnessBonus: 0,
    thirstMult: 1,
    indoorStress: 0,
    outdoorStress: 0,
    sleepNoiseIgnore: 0,
  };
  for (const id of character?.traits || []) {
    const fx = TRAITS[id]?.effects;
    if (!fx) continue;
    for (const [k, v] of Object.entries(fx)) {
      if (typeof v !== 'number') continue;
      if (
        k.endsWith('Mult')
        || k === 'bandageMult'
        || k === 'meleeDamageMult'
        || k === 'packWeightMult'
        || k === 'foodCalorieMult'
        || k === 'sprintSpeedMult'
        || k === 'illnessRiskMult'
        || k === 'sleepRecoveryMult'
        || k === 'staminaDrainMult'
        || k === 'bleedMult'
        || k === 'woundPanicMult'
        || k === 'bacterialMult'
        || k === 'calorieBurnMult'
        || k === 'thirstMult'
        || k === 'nightSleepPressureMult'
        || k === 'gorePanicMult'
      ) {
        mods[k] = (mods[k] ?? 1) * v;
      } else {
        mods[k] = (mods[k] ?? 0) + v;
      }
    }
  }
  return mods;
}

export function formatOccupationSkills(occupationId) {
  const occ = OCCUPATIONS[occupationId];
  if (!occ) return 'No starting skills.';
  const entries = Object.entries(occ.skills);
  if (!entries.length) return 'No starting skill bonuses — spend the extra trait points wisely.';
  return entries
    .map(([id, lvl]) => `${SKILL_LABELS[id] || id} +${lvl}`)
    .join(' · ');
}

export function traitCostLabel(cost) {
  if (cost < 0) return `${cost} pts`;
  if (cost > 0) return `+${cost} pts`;
  return '0 pts';
}
