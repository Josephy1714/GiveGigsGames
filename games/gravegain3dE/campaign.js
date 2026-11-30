const creature = (id, x, z, hp, speed, damage, reach = 1.7) => ({ id, x, z, hp, speed, damage, reach });

export const chapters = [
  {
    name: 'The Beacon of Three Roads', location: 'Three Roads', x: 0, z: 19,
    hint: 'Follow the amber lanterns north to the beacon.',
    interaction: 'Interact to rekindle the beacon.',
    reward: 25, clear: 'The beacon reveals a trail west into the Elven Groves.',
    enemies: [
      creature('tomb-spider', -5, 24, 52, 4.4, 8),
      creature('ash-boar', 4, 25, 70, 3.8, 11, 1.9),
      creature('mire-toad', 0, 31, 64, 3.2, 10, 2)
    ]
  },
  {
    name: 'The Roots That Listen', location: 'Elven Groves', x: 28, z: 21,
    hint: 'Travel west to the green grove shrine.',
    interaction: 'Interact with the shrine to free the roots.',
    reward: 35, clear: 'The grove awakens. Its roots point east to a broken Dwarven forge.',
    enemies: [
      creature('grave-wolf', 34, 20, 68, 5.0, 11),
      creature('elf-ranger', 30, 27, 90, 5.1, 13, 2.2),
      creature('foxglove-serpent', 26, 24, 72, 4.0, 12, 2),
      // Rare occultist — necromancy is uncommon on MoonRock.
      creature('elven-necromancer', 24, 28, 100, 3.4, 16, 4)
    ]
  },
  {
    name: 'The Sparkite Oath', location: 'Dwarven Highlands', x: -28, z: 13,
    hint: 'Travel east to the amber forge in the Highlands.',
    interaction: 'Interact to reignite the forge.',
    reward: 45, clear: 'The forge tempers your weapon. Head south to the standing stones.',
    enemies: [
      creature('highland-ram', -24, 8, 78, 4.0, 12, 1.9),
      creature('orc-skirmisher', -30, 6, 95, 4.1, 14, 2),
      creature('iron-beetle', -26, 12, 70, 3.5, 11, 1.8),
      creature('dwarven-thane', -34, 14, 150, 3.1, 19, 2.3)
    ]
  },
  {
    name: 'The Bone Crown of MoonRock', location: 'Orc Southern Wastes', x: 0, z: -29,
    hint: 'Travel south to the violet standing stones.',
    interaction: 'Interact to challenge the Bone Goliath.',
    reward: 75, clear: 'The Bone Crown has fallen. Three Roads will remember your name.',
    enemies: [
      creature('waste-hyena', -6, -33, 75, 4.6, 12),
      creature('orc-berserker', 5, -34, 110, 4.0, 16, 2.1),
      creature('ember-drake', -2, -36, 95, 3.8, 15, 2.4),
      creature('bone-goliath', 0, -37, 285, 3.2, 28, 3.5)
    ]
  }
];
