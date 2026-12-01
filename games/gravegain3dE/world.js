// MoonRock world bible for GraveGain 3dE.
// Dependency-free: landscape, atlas and chronicle all import from here.
// One unit is one metre: the heath runs 1000 x 1000, a full square kilometre,
// and the playable clamp is +/-480. Shrine fights stay human-scale
// (4-metre interact rings); the roads and waystones carry the distances.
export const WORLD_HALF = 480;

export const REGIONS = [
  { id: 'vale', name: 'Three Roads Vale', x: 0, z: -2, blurb: 'Lantern roads, market stalls and the first ward. The beacon road runs north.' },
  { id: 'highlands', name: 'Ember Highlands', x: -280, z: 0, blurb: 'Slate ridges, the dwarven forge and the Ashen Quarry. Iron Hearth keeps the east door.' },
  { id: 'reaches', name: 'Grove Reaches', x: 280, z: 0, blurb: 'Green groves, glowcaps and the Foxglove Terrace. Grovewatch keeps the west door.' },
  { id: 'wastes', name: 'Southern Wastes', x: 0, z: -300, blurb: 'Violet standing stones and bone fields. The Bone Goliath waits at the crown.' },
  { id: 'flats', name: 'Moonstone Flats', x: 260, z: -320, blurb: 'A fallen sky-field of exposed moonstone, south-east past Grovewatch.' },
  { id: 'mire', name: 'Spore Mire', x: -260, z: -320, blurb: 'Glowcap swamp south-west past Iron Hearth. Best walked in spore-rain.' }
];

export const PLACES = [
  { id: 'three-roads', name: 'Three Roads', kind: 'town', x: 0, z: -2, region: 'vale', blurb: 'The first ward on the north road.' },
  { id: 'iron-hearth', name: 'Iron Hearth', kind: 'town', x: -330, z: -160, region: 'highlands', blurb: 'Dwarven ward. Dora Embernail works the door.' },
  { id: 'grovewatch', name: 'Grovewatch', kind: 'town', x: 330, z: -160, region: 'reaches', blurb: 'Elven ward. Lira Moss keeps the watch.' },
  { id: 'ember-post', name: 'Ember Post', kind: 'town', x: -200, z: -20, region: 'highlands', blurb: 'A cinder halfway post between Three Roads and Iron Hearth.' },
  { id: 'mire-hollow', name: 'Mire Hollow', kind: 'town', x: 200, z: -20, region: 'reaches', blurb: 'A stilt halfway post between Three Roads and Grovewatch.' },
  { id: 'northgate', name: 'Northgate', kind: 'town', x: -70, z: 330, region: 'vale', blurb: 'A granite halfway post under the northern sky.' },
  { id: 'southridge', name: 'Southridge', kind: 'town', x: 80, z: -340, region: 'wastes', blurb: 'A bone-pale halfway post above the southern wastes.' },
  { id: 'beacon', name: 'Beacon of Three Roads', kind: 'shrine', x: 0, z: 190, region: 'vale', blurb: 'The dark beacon north of the lantern road.' },
  { id: 'grove-shrine', name: 'Roots Shrine', kind: 'shrine', x: 280, z: 210, region: 'reaches', blurb: 'The green grove shrine in the east.' },
  { id: 'forge-shrine', name: 'Sparkite Forge', kind: 'shrine', x: -280, z: 130, region: 'highlands', blurb: 'The broken dwarven forge in the west.' },
  { id: 'crown-stones', name: 'Bone Crown Stones', kind: 'shrine', x: 0, z: -290, region: 'wastes', blurb: 'Violet standing stones in the southern wastes.' },
  { id: 'wardens-cross', name: "Warden's Cross", kind: 'landmark', x: 0, z: 80, region: 'vale', blurb: 'A roadside cross where wardens trade news.' },
  { id: 'drowned-bell', name: 'Drowned Bell', kind: 'landmark', x: -120, z: 280, region: 'highlands', blurb: 'A ruined bell tower in the north-west.' },
  { id: 'hollow-oak', name: 'Hollow Oak', kind: 'landmark', x: 140, z: 280, region: 'reaches', blurb: 'A vast hollow tree in the north-east.' },
  { id: 'overlook', name: 'Giant’s Overlook', kind: 'landmark', x: 0, z: 380, region: 'vale', blurb: 'A stone ring at the north edge, under Giantess.' },
  { id: 'moonstone-flats', name: 'Moonstone Flats', kind: 'landmark', x: 240, z: -320, region: 'flats', blurb: 'A crashed sky-field of raw moonstone.' },
  { id: 'spore-mire', name: 'Spore Mire', kind: 'landmark', x: -240, z: -320, region: 'mire', blurb: 'A glowcap swamp. Call spore-rain before you walk it.' },
  { id: 'ashen-quarry', name: 'Ashen Quarry', kind: 'landmark', x: -360, z: 40, region: 'highlands', blurb: 'A played-out slate quarry west of the forge road.' },
  { id: 'foxglove-terrace', name: 'Foxglove Terrace', kind: 'landmark', x: 360, z: 40, region: 'reaches', blurb: 'Terraced planting beds east of the grove road.' },
  { id: 'north-arch', name: 'Northroad Arch', kind: 'landmark', x: 0, z: 280, region: 'vale', blurb: 'A lone way-arch on the last north mile.' },
  { id: 'sunken-chapel', name: 'Sunken Chapel', kind: 'landmark', x: -160, z: 120, region: 'highlands', blurb: 'A drowned chapel sinking into the highland turf.' },
  { id: 'murmuring-stones', name: 'Murmuring Stones', kind: 'landmark', x: 160, z: 140, region: 'reaches', blurb: 'Stones that hum when the wind is right.' },
  { id: 'bleached-ribs', name: 'Bleached Ribs', kind: 'landmark', x: -90, z: -180, region: 'wastes', blurb: 'Ribs of something huge, picked clean by the wastes.' },
  { id: 'cinder-field', name: 'Cinder Field', kind: 'landmark', x: 150, z: -150, region: 'reaches', blurb: 'Warm ember vents crackling through cold soil.' },
  { id: 'mirror-pool', name: 'Mirror Pool', kind: 'landmark', x: -60, z: -240, region: 'wastes', blurb: 'Still black water that shows Giantess by day.' },
  { id: 'foxhollow', name: 'Foxhollow', kind: 'landmark', x: -300, z: 60, region: 'highlands', blurb: 'Den hollows under the western ridges.' },
  { id: 'thorngate', name: 'Thorngate', kind: 'landmark', x: 300, z: 60, region: 'reaches', blurb: 'A thorn-choked gate on the eastern trail.' }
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
