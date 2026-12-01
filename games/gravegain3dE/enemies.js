// Creature ids used by the campaign and hunts. Models are Three.js catalog entries
// (gravegain-enemies.js + gravegain-enemies-moonrock.js) with kit animators.
export const enemyKinds = {
  // Existing iconic set
  'goblin-skeleton': { model: 'gg-enemy-goblin-skeleton', label: 'Goblin skeleton', kind: 'monster' },
  'flaming-skull': { model: 'gg-enemy-flaming-skull', label: 'Flaming skull', kind: 'monster' },
  'elven-necromancer': { model: 'gg-enemy-elven-necromancer', label: 'Elven necromancer', kind: 'necro', gear: { weapon: 'blade', jewelry: 'charm' } },
  'dwarven-thane': { model: 'gg-enemy-dwarven-thane', label: 'Dwarven thane', kind: 'dwarf', gear: { weapon: 'blade', armor: 'mail', jewelry: 'amulet' } },
  'orc-berserker': { model: 'gg-enemy-orc-berserker', label: 'Orc berserker', kind: 'orc', gear: { weapon: 'blade', armor: 'plate' } },
  'mire-beast': { model: 'gg-enemy-chem-golem', label: 'Mire beast', kind: 'monster', scale: .88 },
  'tomb-spider': { model: 'gg-enemy-tomb-spider', label: 'Tomb spider', kind: 'wildlife' },
  'bone-goliath': { model: 'gg-enemy-bone-goliath', label: 'Bone goliath', kind: 'necro', scale: 1.05 },
  'necro-titan': { model: 'gg-enemy-necro-titan', label: 'Necro-array titan', kind: 'necro', scale: .92 },
  'void-overlord': { model: 'gg-enemy-lucifer-hades', label: 'Void overlord', kind: 'necro', scale: .85 },
  // MoonRock living roster
  'ash-boar': { model: 'gg-enemy-ash-boar', label: 'Ash boar', kind: 'wildlife' },
  'grave-wolf': { model: 'gg-enemy-grave-wolf', label: 'Grave wolf', kind: 'wildlife' },
  'moon-stag': { model: 'gg-enemy-moon-stag', label: 'Moon stag', kind: 'wildlife' },
  'highland-ram': { model: 'gg-enemy-highland-ram', label: 'Highland ram', kind: 'wildlife' },
  'waste-hyena': { model: 'gg-enemy-waste-hyena', label: 'Waste hyena', kind: 'wildlife' },
  'spore-bat': { model: 'gg-enemy-spore-bat', label: 'Spore bat', kind: 'wildlife' },
  'crystal-moth': { model: 'gg-enemy-crystal-moth', label: 'Crystal moth', kind: 'wildlife' },
  'ash-raven': { model: 'gg-enemy-ash-raven', label: 'Ash raven', kind: 'wildlife' },
  'briar-sprite': { model: 'gg-enemy-briar-sprite', label: 'Briar sprite', kind: 'monster' },
  'mire-toad': { model: 'gg-enemy-mire-toad', label: 'Mire toad', kind: 'wildlife' },
  'iron-beetle': { model: 'gg-enemy-iron-beetle', label: 'Iron beetle', kind: 'monster' },
  'grotto-crab': { model: 'gg-enemy-grotto-crab', label: 'Grotto crab', kind: 'wildlife' },
  'foxglove-serpent': { model: 'gg-enemy-foxglove-serpent', label: 'Foxglove serpent', kind: 'wildlife' },
  'root-wurm': { model: 'gg-enemy-root-wurm', label: 'Root wurm', kind: 'monster' },
  'ember-drake': { model: 'gg-enemy-ember-drake', label: 'Ember drake whelp', kind: 'monster' },
  'scrap-scavenger': { model: 'gg-enemy-scrap-scavenger', label: 'Scrap scavenger', kind: 'monster', gear: { weapon: 'blade', armor: 'hide' } },
  'orc-skirmisher': { model: 'gg-enemy-orc-skirmisher', label: 'Orc skirmisher', kind: 'orc', gear: { weapon: 'blade', armor: 'hide' } },
  'orc-raider': { model: 'gg-enemy-orc-skirmisher', label: 'Orc raider', kind: 'orc', gear: { weapon: 'blade', armor: 'hide' } },
  'elf-scout': { model: 'gg-enemy-elf-ranger', label: 'Elf scout', kind: 'elf', gear: { weapon: 'blade', jewelry: 'ring' } },
  'elf-ranger': { model: 'gg-enemy-elf-ranger', label: 'Elf ranger', kind: 'elf', gear: { weapon: 'blade', jewelry: 'ring' } },
  'dwarf-outcast': { model: 'gg-enemy-dwarf-prospector', label: 'Dwarf outcast', kind: 'dwarf', gear: { weapon: 'blade', armor: 'plate' } },
  'dwarf-prospector': { model: 'gg-enemy-dwarf-prospector', label: 'Dwarf prospector', kind: 'dwarf', gear: { weapon: 'blade', armor: 'plate' } },
  'void-shade': { model: 'gg-enemy-void-shade', label: 'Void shade', kind: 'necro' }
};

export function enemyModelId(id) {
  return enemyKinds[id]?.model || ('gg-enemy-' + id);
}

export function enemyAction(id, enemy) {
  if (!enemy.hp) return 'death';
  if (enemy.hurt) return 'hurt';
  if (enemy.windup > 0) return enemy.reach >= 3 ? 'special' : 'attack';
  if (enemy.moving) return 'move';
  return 'idle';
}

export function enemyGear(enemy) {
  return enemy.gear || enemyKinds[enemy.id]?.gear || null;
}

export const rosterIds = Object.keys(enemyKinds);

// The fight's boss: the toughest enemy still standing, for boss bars.
export function bossOf(enemies) {
  let boss = null;
  for (const enemy of enemies || []) {
    if (!enemy?.hp) continue;
    if (!boss || enemy.hp > boss.hp) boss = enemy;
  }
  return boss;
}

export function enemyLabel(id) {
  return enemyKinds[id]?.label || id.replaceAll('-', ' ');
}

// Follower pets: rare companions from wild kills, bosses, and skilling.
// Pure data plus the unlock helper; wilderness.js owns movement and saving.
export const PETS = [
  { id: 'tomb-spider', name: 'Skitter', source: 'wild', rate: 1 / 100 },
  { id: 'grave-wolf', name: 'Fang', source: 'wild', rate: 1 / 150 },
  { id: 'spore-bat', name: 'Squeaks', source: 'skilling', rate: 1 / 300 },
  { id: 'dwarven-thane', name: 'Mini Thane', source: 'boss', rate: 1 / 25 },
  { id: 'mire-beast', name: 'Boglet', source: 'boss', rate: 1 / 25 },
  { id: 'void-overlord', name: 'Imp', source: 'boss', rate: 1 / 25 },
  { id: 'necro-titan', name: 'Tiny Titan', source: 'boss', rate: 1 / 25 }
];

export function petById(id) {
  return PETS.find(pet => pet.id === id) || null;
}

export function unlockPet(world, petId) {
  const spec = petById(petId);
  const wd = world?.wilderness;
  if (!spec || !wd) return null;
  wd.petsUnlocked = Array.isArray(wd.petsUnlocked) ? wd.petsUnlocked : [];
  if (wd.petsUnlocked.includes(petId)) return null;
  wd.petsUnlocked.push(petId);
  if (!wd.pet) wd.pet = { id: petId };
  if (world.chronicle) world.chronicle.revision++;
  return spec;
}

export function petJoinText(spec) {
  return `${spec.name} the ${enemyLabel(spec.id).toLowerCase()} has taken a liking to you!`;
}
