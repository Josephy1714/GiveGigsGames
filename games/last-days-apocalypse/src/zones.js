/**
 * New Haven Valley — 4 km × 4 km macro layout (GDD §7.1).
 * World coords: origin at Oakridge house; zones are axis-aligned regions.
 */

export const WORLD_SIZE_M = 4000;
export const WORLD_HALF = WORLD_SIZE_M / 2;

/** Zone defs: bounds in world meters relative to map center (0,0) = Oakridge start. */
export const ZONES = {
  oakridge: {
    id: 'oakridge',
    name: 'Oakridge Suburbs',
    bounds: { minX: -600, maxX: 600, minZ: -600, maxZ: 600 },
    density: 0.35,
    archetypes: ['shambler', 'shambler', 'sprinter', 'stalker', 'mimic'],
    lootBias: 'suburban',
    danger: 1,
  },
  downtown: {
    id: 'downtown',
    name: 'Downtown Core',
    bounds: { minX: -400, maxX: 400, minZ: 700, maxZ: 1600 },
    density: 1.4,
    archetypes: ['shambler', 'sprinter', 'screamer', 'bloater', 'alpha', 'brute'],
    lootBias: 'urban',
    danger: 4,
  },
  harbor: {
    id: 'harbor',
    name: 'Harbor & Industrial Rail Yard',
    bounds: { minX: 700, maxX: 1700, minZ: -400, maxZ: 500 },
    density: 0.9,
    archetypes: ['shambler', 'brute', 'brute', 'sprinter', 'bloater'],
    lootBias: 'industrial',
    danger: 3,
  },
  farmland: {
    id: 'farmland',
    name: 'Heartland Farmland & Orchards',
    bounds: { minX: -1700, maxX: -700, minZ: -400, maxZ: 500 },
    density: 0.15,
    archetypes: ['shambler', 'stalker', 'mimic'],
    lootBias: 'farm',
    danger: 1,
  },
  campVance: {
    id: 'campVance',
    name: 'Camp Vance',
    bounds: { minX: -300, maxX: 300, minZ: -1600, maxZ: -900 },
    density: 1.6,
    archetypes: ['brute', 'sprinter', 'bloater', 'alpha', 'screamer', 'shambler'],
    lootBias: 'military',
    danger: 5,
  },
  pinecrest: {
    id: 'pinecrest',
    name: 'Pinecrest Boreal Forest & Lake',
    bounds: { minX: 600, maxX: 1600, minZ: -1600, maxZ: -700 },
    density: 0.25,
    archetypes: ['shambler', 'stalker', 'stalker', 'mimic'],
    lootBias: 'forest',
    danger: 2,
  },
};

export function zoneAt(x, z) {
  for (const zone of Object.values(ZONES)) {
    const b = zone.bounds;
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) return zone;
  }
  // Wilderness between districts
  return {
    id: 'wilds',
    name: 'New Haven Wilds',
    density: 0.2,
    archetypes: ['shambler', 'stalker'],
    lootBias: 'suburban',
    danger: 1,
  };
}

export function zoneLabel(x, z) {
  return zoneAt(x, z).name;
}
