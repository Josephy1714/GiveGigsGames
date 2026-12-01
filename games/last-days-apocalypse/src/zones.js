/**
 * Island map layout (~6.8 km) aligned to level-design reference (Portuguese legend).
 * World origin (0,0) = Oakridge starter — medium cidade on the south-central loop.
 * +X east · +Z north (coast / Grande city) · −X west (farmland, shipwreck, farol).
 */

export const WORLD_SIZE_M = 6800;
export const WORLD_HALF = WORLD_SIZE_M / 2;

/** Zone defs: axis-aligned regions; landmark anchors sit near zone centroids. */
export const ZONES = {
  oakridge: {
    id: 'oakridge',
    name: 'Oakridge (Cidade Média — starter)',
    bounds: { minX: -850, maxX: 850, minZ: -850, maxZ: 850 },
    density: 0.35,
    archetypes: ['shambler', 'shambler', 'sprinter', 'stalker', 'mimic'],
    lootBias: 'suburban',
    danger: 1,
  },
  downtown: {
    id: 'downtown',
    name: 'Grande Cidade (NE coast)',
    bounds: { minX: 1050, maxX: 2850, minZ: 1050, maxZ: 2850 },
    density: 1.4,
    archetypes: ['shambler', 'sprinter', 'screamer', 'bloater', 'alpha', 'brute'],
    lootBias: 'urban',
    danger: 4,
  },
  harbor: {
    id: 'harbor',
    name: 'Aeroporto & Porto (east)',
    bounds: { minX: 1550, maxX: 3250, minZ: -650, maxZ: 950 },
    density: 0.9,
    archetypes: ['shambler', 'brute', 'brute', 'sprinter', 'bloater'],
    lootBias: 'industrial',
    danger: 3,
  },
  farmland: {
    id: 'farmland',
    name: 'Campos & Cidade Média (west-central)',
    bounds: { minX: -2850, maxX: -950, minZ: -550, maxZ: 950 },
    density: 0.15,
    archetypes: ['shambler', 'stalker', 'mimic'],
    lootBias: 'farm',
    danger: 1,
  },
  campVance: {
    id: 'campVance',
    name: 'Base Militar (NW) & acampamento hostil',
    bounds: { minX: -2850, maxX: -1050, minZ: 750, maxZ: 2450 },
    density: 1.6,
    archetypes: ['brute', 'sprinter', 'bloater', 'alpha', 'screamer', 'shambler'],
    lootBias: 'military',
    danger: 5,
  },
  pinecrest: {
    id: 'pinecrest',
    name: 'Floresta boreal & hostil SE',
    bounds: { minX: 550, maxX: 2350, minZ: -2650, maxZ: -950 },
    density: 0.25,
    archetypes: ['shambler', 'stalker', 'stalker', 'mimic'],
    lootBias: 'forest',
    danger: 2,
  },
  industrial: {
    id: 'industrial',
    name: 'Instalação Industrial (center-south)',
    bounds: { minX: -250, maxX: 950, minZ: -2450, maxZ: -1050 },
    density: 0.55,
    archetypes: ['shambler', 'brute', 'sprinter'],
    lootBias: 'industrial',
    danger: 3,
  },
  wildsWest: {
    id: 'wildsWest',
    name: 'Costa oeste (naufrágio & farol)',
    bounds: { minX: -3050, maxX: -1750, minZ: -750, maxZ: 1150 },
    density: 0.18,
    archetypes: ['shambler', 'stalker'],
    lootBias: 'coastal',
    danger: 2,
  },
};

/** Overlap priority: coastal west before inland farmland on shared bounds. */
const ZONE_PICK_ORDER = [
  'oakridge',
  'wildsWest',
  'campVance',
  'downtown',
  'harbor',
  'pinecrest',
  'industrial',
  'farmland',
];

export function zoneAt(x, z) {
  for (const id of ZONE_PICK_ORDER) {
    const zone = ZONES[id];
    if (!zone) continue;
    const b = zone.bounds;
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) return zone;
  }
  return {
    id: 'wilds',
    name: 'Ilha selvagem',
    density: 0.2,
    archetypes: ['shambler', 'stalker'],
    lootBias: 'suburban',
    danger: 1,
  };
}

export function zoneLabel(x, z) {
  return zoneAt(x, z).name;
}