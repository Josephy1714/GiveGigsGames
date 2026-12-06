/**
 * World materials for Infinite Creation.
 * Each def carries tags + physical traits the creation engine matches against.
 */

export const ITEM_DEFS = {
  // --- Raw finds ---
  scrap_wood: {
    name: 'Scrap Wood',
    w: 2, h: 1, weightKg: 1.2,
    tags: ['wood', 'structural', 'fuel', 'plankish'],
    traits: { hardness: 2, length: 1, flammable: true },
    scavHint: 'Broken fencing, pallets, furniture legs.',
  },
  lumber_plank: {
    name: 'Lumber Plank',
    w: 3, h: 1, weightKg: 2.4,
    tags: ['wood', 'structural', 'fuel', 'plankish'],
    traits: { hardness: 3, length: 2, flammable: true },
    scavHint: 'Construction sites and hardware sheds.',
  },
  stick: {
    name: 'Stick',
    w: 1, h: 3, weightKg: 0.35,
    tags: ['wood', 'shaft', 'fuel'],
    traits: { hardness: 1, length: 2, flammable: true },
    scavHint: 'Yards, parks, forest edges.',
  },
  nails: {
    name: 'Box of Nails',
    w: 1, h: 1, weightKg: 0.45,
    tags: ['metal', 'fastener'],
    traits: { count: 40, hardness: 4 },
    scavHint: 'Garages, tool benches, hardware aisles.',
  },
  screws: {
    name: 'Wood Screws',
    w: 1, h: 1, weightKg: 0.3,
    tags: ['metal', 'fastener'],
    traits: { count: 30, hardness: 4 },
    scavHint: 'Workshops and Ikea-era junk drawers.',
  },
  scrap_metal: {
    name: 'Scrap Metal',
    w: 2, h: 2, weightKg: 3.5,
    tags: ['metal', 'structural', 'blade_blank'],
    traits: { hardness: 5, length: 1 },
    scavHint: 'Industrial yards, wrecked cars, appliances.',
  },
  wire: {
    name: 'Copper Wire',
    w: 1, h: 2, weightKg: 0.25,
    tags: ['metal', 'conductor', 'binding'],
    traits: { length: 3, conductivity: 1 },
    scavHint: 'Electronics, wall conduits, scrap piles.',
  },
  rope: {
    name: 'Rope',
    w: 1, h: 2, weightKg: 0.6,
    tags: ['fiber', 'binding', 'climb'],
    traits: { length: 4, tensile: 3 },
    scavHint: 'Garages, docks, camping stores.',
  },
  duct_tape: {
    name: 'Duct Tape',
    w: 1, h: 1, weightKg: 0.2,
    tags: ['adhesive', 'binding', 'seal'],
    traits: { length: 5 },
    scavHint: 'Almost every American kitchen drawer.',
  },
  rag: {
    name: 'Dirty Rag',
    w: 1, h: 1, weightKg: 0.1,
    tags: ['cloth', 'absorbent', 'fuel'],
    traits: { absorb: 1, sterile: false, flammable: true },
    scavHint: 'Closets, laundry rooms, abandoned cars.',
  },
  clean_cloth: {
    name: 'Clean Cloth',
    w: 1, h: 1, weightKg: 0.1,
    tags: ['cloth', 'absorbent', 'bandage'],
    traits: { absorb: 1, sterile: true },
    scavHint: 'Linens, pharmacies, unused shirts.',
  },
  glass_shard: {
    name: 'Glass Shard',
    w: 1, h: 1, weightKg: 0.15,
    tags: ['glass', 'blade_blank', 'sharp'],
    traits: { hardness: 3, sharp: 4 },
    scavHint: 'Broken windows and bottles.',
  },
  bottle: {
    name: 'Empty Bottle',
    w: 1, h: 2, weightKg: 0.35,
    tags: ['glass', 'vessel', 'fuel_container'],
    traits: { volumeMl: 750 },
    scavHint: 'Bars, kitchens, litter.',
  },
  alcohol: {
    name: 'Isopropyl Alcohol',
    w: 1, h: 2, weightKg: 0.5,
    tags: ['chemical', 'antiseptic', 'fuel', 'solvent'],
    traits: { purity: 0.9, flammable: true },
    scavHint: 'Bathrooms and clinics.',
  },
  gasoline: {
    name: 'Gasoline Can (partial)',
    w: 2, h: 2, weightKg: 4.0,
    tags: ['chemical', 'fuel', 'volatile'],
    traits: { volumeMl: 2000, flammable: true },
    scavHint: 'Garages, lawn mowers, stations.',
  },
  matches: {
    name: 'Matches',
    w: 1, h: 1, weightKg: 0.05,
    tags: ['ignition'],
    traits: { count: 20 },
    scavHint: 'Kitchens, camping kits.',
  },
  stone: {
    name: 'Flat Stone',
    w: 1, h: 1, weightKg: 0.8,
    tags: ['stone', 'blunt', 'blade_blank'],
    traits: { hardness: 4, sharp: 1 },
    scavHint: 'Driveways, river beds, gardens.',
  },
  canned_beans: {
    name: 'Canned Beans',
    w: 1, h: 1, weightKg: 0.45,
    tags: ['food', 'protein', 'sealed'],
    traits: { kcal: 350, protein: 20, carbs: 40, lipids: 5, spoilageDays: 365 },
    scavHint: 'Pantries and convenience stores.',
  },
  berries: {
    name: 'Wild Berries',
    w: 1, h: 1, weightKg: 0.12,
    tags: ['food', 'carbs', 'forage'],
    traits: { kcal: 40, protein: 1, carbs: 10, lipids: 0, spoilageDays: 2 },
    scavHint: 'Parks and Pinecrest forest edges.',
  },
  water_bottle_dirty: {
    name: 'Murky Water Bottle',
    w: 1, h: 2, weightKg: 1.05,
    tags: ['water', 'vessel', 'dirty'],
    traits: { volumeMl: 1000, clean: false },
    scavHint: 'Rivers, rain barrels, toilets (last resort).',
  },
  crowbar: {
    name: 'Crowbar',
    w: 1, h: 5, weightKg: 2.8,
    tags: ['tool', 'melee', 'pry', 'metal'],
    traits: { damage: 28, noiseDb: 55, reach: 1.4 },
    scavHint: 'Tool sheds and trunks.',
  },
  kitchen_knife: {
    name: 'Kitchen Knife',
    w: 1, h: 2, weightKg: 0.25,
    tags: ['tool', 'melee', 'blade', 'cut'],
    traits: { damage: 18, noiseDb: 20, reach: 0.7 },
    scavHint: 'Kitchens.',
  },
  hammer: {
    name: 'Claw Hammer',
    w: 1, h: 2, weightKg: 0.7,
    tags: ['tool', 'melee', 'blunt', 'fastener_tool'],
    traits: { damage: 22, noiseDb: 48, reach: 0.8 },
    scavHint: 'Toolboxes.',
  },
  screwdriver: {
    name: 'Screwdriver',
    w: 1, h: 2, weightKg: 0.2,
    tags: ['tool', 'pry', 'fastener_tool'],
    traits: { damage: 10, noiseDb: 15, reach: 0.5 },
    scavHint: 'Junk drawers.',
  },
  bandage_sterile: {
    name: 'Sterile Bandage',
    w: 1, h: 1, weightKg: 0.08,
    tags: ['medical', 'bandage'],
    traits: { sterile: true, absorb: 2 },
    scavHint: 'Pharmacies and first-aid kits.',
  },
  painkillers: {
    name: 'Painkillers',
    w: 1, h: 1, weightKg: 0.05,
    tags: ['medical', 'analgesic'],
    traits: { painRelief: 35 },
    scavHint: 'Bathrooms and clinics.',
  },

  // --- Created / learned outputs ---
  nailed_plank: {
    name: 'Nailed Plank',
    w: 2, h: 1, weightKg: 1.5,
    tags: ['wood', 'structural', 'fortify', 'created', 'placeable'],
    traits: { hardness: 3, barricadeHp: 80 },
    scavHint: 'Learned: wood + nails (+ hammer helps).',
  },
  scrap_barricade: {
    name: 'Scrap Barricade Panel',
    w: 3, h: 2, weightKg: 6.0,
    tags: ['structural', 'fortify', 'created', 'placeable'],
    traits: { barricadeHp: 250, fortTier: 1 },
    scavHint: 'Learned: multiple structural + fasteners.',
  },
  spear_improv: {
    name: 'Improvised Spear',
    w: 1, h: 5, weightKg: 1.1,
    tags: ['melee', 'shaft', 'blade', 'created', 'weapon'],
    traits: { damage: 24, noiseDb: 25, reach: 2.0 },
    scavHint: 'Learned: shaft + sharp/blade blank + binding.',
  },
  club_spiked: {
    name: 'Spiked Club',
    w: 1, h: 3, weightKg: 1.8,
    tags: ['melee', 'blunt', 'created', 'weapon'],
    traits: { damage: 30, noiseDb: 40, reach: 1.0 },
    scavHint: 'Learned: structural wood + nails/screws.',
  },
  molotov: {
    name: 'Molotov Cocktail',
    w: 1, h: 2, weightKg: 0.7,
    tags: ['thrown', 'fire', 'created', 'volatile'],
    traits: { damage: 60, noiseDb: 70, radius: 3 },
    scavHint: 'Learned: bottle + fuel + cloth wick.',
  },
  rag_bandage: {
    name: 'Improvised Bandage',
    w: 1, h: 1, weightKg: 0.08,
    tags: ['medical', 'bandage', 'created'],
    traits: { sterile: false, absorb: 1.5 },
    scavHint: 'Learned: clean cloth (alcohol improves).',
  },
  torch_improv: {
    name: 'Torch',
    w: 1, h: 3, weightKg: 0.5,
    tags: ['light', 'fuel', 'created', 'tool'],
    traits: { burnMins: 25, lightRange: 12, noiseDb: 5 },
    scavHint: 'Learned: shaft + cloth + fuel.',
  },
  snare_wire: {
    name: 'Wire Snare',
    w: 1, h: 1, weightKg: 0.2,
    tags: ['trap', 'created', 'placeable'],
    traits: { trapDamage: 15, slowPct: 40 },
    scavHint: 'Learned: wire + binding.',
  },
  boarded_window_kit: {
    name: 'Window Board Kit',
    w: 2, h: 2, weightKg: 3.2,
    tags: ['fortify', 'created', 'placeable'],
    traits: { barricadeHp: 120, fortTier: 1 },
    scavHint: 'Learned: plankish wood + fasteners.',
  },
  sharpened_stick: {
    name: 'Sharpened Stick',
    w: 1, h: 3, weightKg: 0.35,
    tags: ['melee', 'shaft', 'created', 'weapon'],
    traits: { damage: 14, noiseDb: 18, reach: 1.6 },
    scavHint: 'Learned: stick + blade/stone (carve).',
  },
  bundle_wood: {
    name: 'Bound Wood Bundle',
    w: 2, h: 2, weightKg: 2.5,
    tags: ['wood', 'fuel', 'created', 'structural'],
    traits: { hardness: 2, flammable: true },
    scavHint: 'Learned: multiple wood + rope/tape/wire.',
  },
};

export function defOf(defId) {
  return ITEM_DEFS[defId] || null;
}

export function itemDims(defId, rotated = false) {
  const d = defOf(defId);
  if (!d) return { w: 1, h: 1 };
  return rotated ? { w: d.h, h: d.w } : { w: d.w, h: d.h };
}

/** Common ground scatter table for Oakridge suburbs */
export const SUBURBAN_LOOT_TABLE = [
  { defId: 'scrap_wood', weight: 18 },
  { defId: 'nails', weight: 10 },
  { defId: 'screws', weight: 6 },
  { defId: 'stick', weight: 12 },
  { defId: 'rag', weight: 10 },
  { defId: 'clean_cloth', weight: 4 },
  { defId: 'duct_tape', weight: 5 },
  { defId: 'wire', weight: 4 },
  { defId: 'rope', weight: 3 },
  { defId: 'glass_shard', weight: 6 },
  { defId: 'bottle', weight: 5 },
  { defId: 'stone', weight: 7 },
  { defId: 'canned_beans', weight: 4 },
  { defId: 'berries', weight: 5 },
  { defId: 'water_bottle_dirty', weight: 3 },
  { defId: 'kitchen_knife', weight: 2 },
  { defId: 'hammer', weight: 2 },
  { defId: 'screwdriver', weight: 2 },
  { defId: 'alcohol', weight: 2 },
  { defId: 'matches', weight: 3 },
  { defId: 'bandage_sterile', weight: 1 },
  { defId: 'scrap_metal', weight: 3 },
  { defId: 'lumber_plank', weight: 3 },
];

export function rollLoot(rng = Math.random) {
  const total = SUBURBAN_LOOT_TABLE.reduce((s, e) => s + e.weight, 0);
  let r = rng() * total;
  for (const entry of SUBURBAN_LOOT_TABLE) {
    r -= entry.weight;
    if (r <= 0) return entry.defId;
  }
  return 'scrap_wood';
}
