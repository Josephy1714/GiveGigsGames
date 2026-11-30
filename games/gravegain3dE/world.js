// MoonRock world bible for GraveGain 3dE.
// Dependency-free: landscape, atlas and chronicle all import from here.
// Coordinates live inside the simulation clamp of +/-43 and keep every
// shrine fight outside every town ward.

export const REGIONS = [
  { id: 'vale', name: 'Three Roads Vale', x: 0, z: -2, blurb: 'Lantern roads, market stalls and the first ward. The beacon road runs north.' },
  { id: 'highlands', name: 'Ember Highlands', x: -28, z: 0, blurb: 'Slate ridges, the dwarven forge and the Ashen Quarry. Iron Hearth keeps the east door.' },
  { id: 'reaches', name: 'Grove Reaches', x: 28, z: 0, blurb: 'Green groves, glowcaps and the Foxglove Terrace. Grovewatch keeps the west door.' },
  { id: 'wastes', name: 'Southern Wastes', x: 0, z: -30, blurb: 'Violet standing stones and bone fields. The Bone Goliath waits at the crown.' },
  { id: 'flats', name: 'Moonstone Flats', x: 26, z: -32, blurb: 'A fallen sky-field of exposed moonstone, south-east past Grovewatch.' },
  { id: 'mire', name: 'Spore Mire', x: -26, z: -32, blurb: 'Glowcap swamp south-west past Iron Hearth. Best walked in spore-rain.' }
];

export const PLACES = [
  { id: 'three-roads', name: 'Three Roads', kind: 'town', x: 0, z: -2, region: 'vale', blurb: 'The first ward on the north road.' },
  { id: 'iron-hearth', name: 'Iron Hearth', kind: 'town', x: -33, z: -16, region: 'highlands', blurb: 'Dwarven ward. Dora Embernail works the door.' },
  { id: 'grovewatch', name: 'Grovewatch', kind: 'town', x: 33, z: -16, region: 'reaches', blurb: 'Elven ward. Lira Moss keeps the watch.' },
  { id: 'ember-post', name: 'Ember Post', kind: 'town', x: -20, z: -2, region: 'highlands', blurb: 'A cinder halfway post between Three Roads and Iron Hearth.' },
  { id: 'mire-hollow', name: 'Mire Hollow', kind: 'town', x: 20, z: -2, region: 'reaches', blurb: 'A stilt halfway post between Three Roads and Grovewatch.' },
  { id: 'beacon', name: 'Beacon of Three Roads', kind: 'shrine', x: 0, z: 19, region: 'vale', blurb: 'The dark beacon north of the lantern road.' },
  { id: 'grove-shrine', name: 'Roots Shrine', kind: 'shrine', x: 28, z: 21, region: 'reaches', blurb: 'The green grove shrine in the east.' },
  { id: 'forge-shrine', name: 'Sparkite Forge', kind: 'shrine', x: -28, z: 13, region: 'highlands', blurb: 'The broken dwarven forge in the west.' },
  { id: 'crown-stones', name: 'Bone Crown Stones', kind: 'shrine', x: 0, z: -29, region: 'wastes', blurb: 'Violet standing stones in the southern wastes.' },
  { id: 'wardens-cross', name: "Warden's Cross", kind: 'landmark', x: 0, z: 8, region: 'vale', blurb: 'A roadside cross where wardens trade news.' },
  { id: 'drowned-bell', name: 'Drowned Bell', kind: 'landmark', x: -12, z: 28, region: 'highlands', blurb: 'A ruined bell tower in the north-west.' },
  { id: 'hollow-oak', name: 'Hollow Oak', kind: 'landmark', x: 14, z: 28, region: 'reaches', blurb: 'A vast hollow tree in the north-east.' },
  { id: 'overlook', name: "Giant's Overlook", kind: 'landmark', x: 0, z: 38, region: 'vale', blurb: 'A stone ring at the north edge, under Giantess.' },
  { id: 'moonstone-flats', name: 'Moonstone Flats', kind: 'landmark', x: 24, z: -32, region: 'flats', blurb: 'A crashed sky-field of raw moonstone.' },
  { id: 'spore-mire', name: 'Spore Mire', kind: 'landmark', x: -24, z: -32, region: 'mire', blurb: 'A glowcap swamp. Call spore-rain before you walk it.' },
  { id: 'ashen-quarry', name: 'Ashen Quarry', kind: 'landmark', x: -36, z: 4, region: 'highlands', blurb: 'A played-out slate quarry west of the forge road.' },
  { id: 'foxglove-terrace', name: 'Foxglove Terrace', kind: 'landmark', x: 36, z: 4, region: 'reaches', blurb: 'Terraced planting beds east of the grove road.' }
];

export const placeById = id => PLACES.find(place => place.id === id);

export function regionOf(x, z) {
  let nearest = REGIONS[0];
  let best = Infinity;
  for (const region of REGIONS) {
    const dx = x - region.x;
    const dz = z - region.z;
    const score = dx * dx + dz * dz;
    if (score < best) {
      best = score;
      nearest = region;
    }
  }
  return nearest;
}
