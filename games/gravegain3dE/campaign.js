const creature = (id, x, z, hp, speed, damage, reach = 1.7, boss = false) => ({ id, x, z, hp, speed, damage, reach, boss });

export const chapters = [
  {
    name: 'The Beacon of Three Roads', location: 'Three Roads', x: 0, z: 190,
    hint: 'Follow the amber lanterns north to the beacon.',
    interaction: 'Interact to rekindle the beacon.',
    reward: 25, clear: 'The beacon reveals a trail west into the Elven Groves.',
    req: [], qp: 1,
    enemies: [
      creature('tomb-spider', -5, 195, 52, 4.4, 8),
      creature('ash-boar', 4, 196, 70, 3.8, 11, 1.9),
      creature('mire-toad', 0, 202, 64, 3.2, 10, 2)
    ]
  },
  {
    name: 'The Roots That Listen', location: 'Elven Groves', x: 280, z: 210,
    hint: 'Travel west to the green grove shrine.',
    interaction: 'Interact with the shrine to free the roots.',
    reward: 35, clear: 'The grove awakens. Its roots point east to a broken Dwarven forge.',
    req: [{ skill: 'woodcutting', level: 3 }], qp: 2,
    enemies: [
      creature('grave-wolf', 286, 209, 68, 5.0, 11),
      creature('elf-ranger', 282, 216, 90, 5.1, 13, 2.2),
      creature('foxglove-serpent', 278, 213, 72, 4.0, 12, 2),
      // Rare occultist — necromancy is uncommon on MoonRock.
      creature('elven-necromancer', 276, 217, 100, 3.4, 16, 4)
    ]
  },
  {
    name: 'The Sparkite Oath', location: 'Dwarven Highlands', x: -280, z: 130,
    hint: 'Travel east to the amber forge in the Highlands.',
    interaction: 'Interact to reignite the forge.',
    reward: 45, clear: 'The forge tempers your weapon. Head south to the standing stones.',
    req: [{ skill: 'mining', level: 4 }, { skill: 'smithing', level: 2 }], qp: 2,
    enemies: [
      creature('highland-ram', -276, 125, 78, 4.0, 12, 1.9),
      creature('orc-skirmisher', -282, 123, 95, 4.1, 14, 2),
      creature('iron-beetle', -278, 129, 70, 3.5, 11, 1.8),
      creature('dwarven-thane', -286, 131, 150, 3.1, 19, 2.3)
    ]
  },
  {
    name: 'The Bone Crown of MoonRock', location: 'Orc Southern Wastes', x: 0, z: -290,
    hint: 'Travel south to the violet standing stones.',
    interaction: 'Interact to challenge the Bone Goliath.',
    reward: 75, clear: 'The Bone Crown has fallen. Three Roads will remember your name.',
    req: [{ skill: 'slayer', level: 4 }], qp: 3,
    enemies: [
      creature('waste-hyena', -6, -294, 75, 4.6, 12),
      creature('orc-berserker', 5, -295, 110, 4.0, 16, 2.1),
      creature('ember-drake', -2, -297, 95, 3.8, 15, 2.4),
      creature('bone-goliath', 0, -298, 285, 3.2, 28, 3.5, true)
    ]
  }
];

// Quest points: the sum of qp over cleared chapters (index < world.chapter).
export function questPoints(world) {
  const cleared = Math.max(0, Math.min(chapters.length, world?.chapter ?? 0));
  let sum = 0;
  for (let i = 0; i < cleared; i++) sum += chapters[i].qp || 0;
  return sum;
}

export function questPointTotal() {
  return chapters.reduce((sum, site) => sum + (site.qp || 0), 0);
}
