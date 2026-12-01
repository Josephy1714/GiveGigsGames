/** Occupations, traits, 20 skills — GDD §8 */

export const OCCUPATIONS = {
  paramedic: { name: 'Paramedic', skills: { firstAid: 3, fitness: 1 }, points: 8 },
  engineer: { name: 'Structural Engineer', skills: { carpentry: 2, electrical: 2, metalworking: 1 }, points: 8 },
  ranger: { name: 'Park Ranger', skills: { foraging: 2, trapping: 2, fitness: 1 }, points: 8 },
  burglar: { name: 'Burglar', skills: { nimble: 2, shortBlade: 1, strength: 1 }, points: 8 },
  veteran: { name: 'Veteran', skills: { firearms: 2, fitness: 1, shortBlunt: 1 }, points: 8 },
  unemployed: { name: 'Unemployed', skills: {}, points: 10 },
};

export const TRAITS = {
  fieldSurgeon: { name: 'Field Surgeon', cost: -6, desc: 'Faster suturing; no gore panic.' },
  organizedPacker: { name: 'Organized Packer', cost: -4, desc: '+15% grid efficiency.' },
  ironStomach: { name: 'Iron Stomach', cost: -3, desc: '-50% foodborne illness.' },
  catsEyes: { name: "Cat's Eyes", cost: -2, desc: 'Better low-light vision.' },
  hemophiliac: { name: 'Hemophiliac', cost: 6, desc: '+40% bleed rate.' },
  insomniac: { name: 'Insomniac', cost: 5, desc: 'Slower sleep recovery.' },
  asthmatic: { name: 'Asthmatic', cost: 5, desc: 'Faster stamina drain.' },
  claustrophobic: { name: 'Claustrophobic', cost: 4, desc: 'Stress in tight rooms.' },
  heavySleeper: { name: 'Heavy Sleeper', cost: 3, desc: 'Harder to wake to noise.' },
  curiousHands: {
    name: 'Curious Hands',
    cost: -3,
    desc: 'Infinite Creation: +20% discovery chance sparks; first success XP bonus.',
  },
};

export const SKILL_IDS = [
  'fitness', 'strength', 'sprinting', 'nimble',
  'shortBlunt', 'longBlunt', 'shortBlade', 'firearms', 'throwing',
  'carpentry', 'metalworking', 'electrical', 'mechanics', 'tailoring', 'chemistry',
  'firstAid', 'cooking', 'agriculture', 'foraging', 'trapping',
];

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
