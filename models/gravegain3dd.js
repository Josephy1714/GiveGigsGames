import { buildPreview } from './babylon-preview.js';
import { VEHICLE_TYPES, BOARD_TRUCKS, BOARD_WHEEL_SETS, createVehicleManager } from '../games/gravegain3dD/vehicles.js';
import { GUN_ITEMS } from '../games/gravegain3dD/guns.js';
import { ATTACHMENTS } from '../games/gravegain3dD/gun-attachments.js';
import { GUN_SHOPS, buildGunShops } from '../games/gravegain3dD/gunshop.js';
import { FIRING_RANGES, buildFiringRanges } from '../games/gravegain3dD/firing-range.js';
import { GENDER_CLINICS, GENDER_OPTIONS, applyGenderToAvatar, buildGenderClinics } from '../games/gravegain3dD/gender-clinic.js';
import { CAR_VISUAL_PARTS, BOARD_FINISHES, BOARD_RAILS, BOARD_STICKERS } from '../games/gravegain3dD/city-data.js';
import { SAFEHOUSES, buildSafehouses } from '../games/gravegain3dD/safehouse-cyber.js';

const game = 'GraveGain 3dD';
const models = [];
const add = (id, name, category, description, build, { includeDisabled = false, inspectOnly = false } = {}) => {
  models.push({
    id: 'gravegain3dd-' + id, name, game, category, description,
    tags: [id, 'gravegain3dd'],
    load: (THREE) => buildPreview(THREE, build, includeDisabled),
    inspectOnly
  });
};
const children = (root) => root.getChildMeshes();

for (const { id, name, canFly, isMicro } of VEHICLE_TYPES) {
  add('vehicle-' + id, name, 'Vehicles', `In-game ${canFly ? 'flying vehicle' : isMicro ? 'micro ride' : 'ground vehicle'}.`,
    scene => children(createVehicleManager(scene, null).spawnVehicle(id, 0, 0, 0, false).root));
}
for (const index of [0, 1]) {
  add('ramp-truck-' + index, 'Moving Ramp Truck ' + (index + 1), 'Vehicles', 'Stunt hauler with an inclined rear launch deck.',
    scene => children(createVehicleManager(scene, null).vehicles.filter(v => v.isRampTruck)[index].root));
}

for (const { id, name, slot } of CAR_VISUAL_PARTS) {
  add(id, name, 'Vehicle Parts', 'Vehicle customization fitted to the Potomac GT-99.', scene => {
    const manager = createVehicleManager(scene, null);
    const mods = slot === 'armor' ? { perf: { armor: 'armor-1' } } : { visual: { [slot]: id } };
    return children(manager.spawnVehicle('coupe', 0, 0, 0, false, null, { mods }).root);
  });
}
for (const [rows, options] of [
  [BOARD_FINISHES, row => ({ boardFinish: { finish: row } })],
  [BOARD_RAILS.filter(row => row.color), row => ({ boardFinish: { rail: row } })],
  [BOARD_STICKERS.filter(row => row.count), row => ({ boardFinish: { sticker: row } })],
  [BOARD_TRUCKS, row => ({ truckId: row.id })],
  [BOARD_WHEEL_SETS, row => ({ wheelId: row.id })]
]) {
  for (const row of rows) {
    add('board-' + row.id, row.name, 'Vehicle Parts', 'Skateboard customization fitted to the Volt Street Deck.', scene =>
      children(createVehicleManager(scene, null).spawnVehicle('esk8', 0, 0, 0, false, null, options(row)).root));
  }
}

async function weapon(scene, gunId, attachment) {
  const { createGunKit, buildGun, buildAttachments, applyGunAttachments } = await import('../games/gravegain3dD/gun-models.js');
  const kit = createGunKit(scene);
  const rig = buildGun(kit, gunId);
  if (attachment) {
    rig.att = buildAttachments(kit, gunId);
    rig.att.root.parent = rig.root;
    applyGunAttachments({ ...rig, kit }, gunId, { [attachment.slot]: attachment.id });
  }
  return children(rig.root);
}
for (const gun of GUN_ITEMS.filter(gun => gun.id !== 'fist')) {
  add('weapon-' + gun.id, gun.name, 'Weapons', 'Stock in-game weapon model.', scene => weapon(scene, gun.id));
}
for (const attachment of ATTACHMENTS) {
  const gun = GUN_ITEMS.find(gun => gun.id === attachment.guns[0]);
  add('attachment-' + attachment.id, attachment.name, 'Weapon Attachments', `Fitted to the ${gun.name.toLowerCase()}.`,
    scene => weapon(scene, gun.id, attachment));
}

async function characters(scene) {
  const { createCharacterManager } = await import('../games/gravegain3dD/characters.js');
  return createCharacterManager(scene, null);
}
for (const [id, name] of [
  ['street', 'Street Cyan'], ['kstreet', 'K-Street Suit'], ['gtown', 'Georgetown'],
  ['tourist', 'Mall Tourist'], ['exodus', 'Exodus Protest'], ['metrosec', 'Metro-Sec']
]) {
  add('outfit-' + id, 'Envoy — ' + name, 'Characters', 'Player avatar with this in-game outfit.',
    async scene => {
      const manager = await characters(scene);
      manager.setPlayerOutfit(id);
      return children(manager.playerMesh);
    });
}
for (const gender of GENDER_OPTIONS) {
  add('avatar-' + gender.id, 'Envoy — ' + gender.label, 'Characters', 'Player avatar appearance from the clinic.',
    async scene => {
      const manager = await characters(scene);
      applyGenderToAvatar(manager, gender.id);
      return children(manager.playerMesh);
    });
}
add('civilian', 'District Civilians', 'Characters', 'Pedestrian models with district-specific outfits and accessories.',
  async scene => {
    const { civilians } = await characters(scene);
    return civilians.flatMap(({ rig, witnessEye }, index) => {
      rig.root.position.set((index % 12) * 2, 0, Math.floor(index / 12) * 2);
      rig.root.rotation.y = 0;
      witnessEye.setEnabled(false);
      return children(rig.root);
    });
  }, { inspectOnly: true });
add('metro-sec', 'Metro-Sec Officer', 'Characters', 'Armored officer with visor and shoulder strobes.', async scene => {
  const { cops } = await characters(scene);
  const officer = cops[0];
  officer.rig.root.setEnabled(true);
  officer.visionCone.setEnabled(false);
  return children(officer.rig.root);
});
add('drone', 'Metro-Sec Scanner Drone', 'Characters', 'Patrol drone with scanner ring and searchlight.', async scene => {
  const { drones } = await characters(scene);
  drones[0].root.setEnabled(true);
  return children(drones[0].root);
});
for (const kind of ['patrol', 'porter', 'courier', 'sweeper', 'spider', 'hovercam']) {
  add('robot-' + kind, kind[0].toUpperCase() + kind.slice(1) + ' Robot', 'Characters', 'Robot from the city’s street population.',
    async scene => {
      const { robots } = await characters(scene);
      const bot = robots.find(robot => robot.kind === kind);
      const root = bot.rig?.root || bot.root;
      root.rotation.y = 0;
      return children(root);
    });
}
add('eyephone', 'EyePhone', 'Props', 'Handheld holographic projector.', async scene => {
  const manager = await characters(scene);
  const phone = manager.buildEyePhone(null);
  phone.rig.setEnabled(true);
  phone.beam.setEnabled(false);
  return children(phone.rig);
});
add('first-person-arms', 'Envoy First-Person Arms', 'Characters', 'First-person sleeve, cuff, and glove rig.', async scene => {
  const manager = await characters(scene);
  manager.fpRig.root.setEnabled(true);
  return children(manager.fpRig.root);
});

for (const [definitions, build, list, label] of [
  [GUN_SHOPS, buildGunShops, 'shops', 'Gun shop'],
  [FIRING_RANGES, buildFiringRanges, 'ranges', 'Firing range'],
  [GENDER_CLINICS, buildGenderClinics, 'clinics', 'Clinic'],
  [SAFEHOUSES, buildSafehouses, 'markers', 'Safehouse']
]) {
  for (const { id, name } of definitions) {
    add(id, name, 'Buildings', label + ' from the city.',
      scene => children(build(scene, null)[list].find(row => (row.data || row.def).id === id).root));
  }
}
add('hologram-range', 'Hologram Training Range', 'Props', 'Training arena with its holographic targets.',
  async scene => {
    const { createHologramRange } = await import('../games/gravegain3dD/hologram-targets.js');
    createHologramRange(scene);
  });

for (const [prefix, name, count, category] of [
  ['flyer', 'Air-Lane Shuttle', 3, 'Vehicles'],
  ['ambient-drone', 'Civilian Courier Drone', 3, 'Vehicles'],
  ['blimp', 'Advertising Blimp', 3, 'Vehicles'],
  ['adtug', 'Drone-Towed Billboard', 5, 'Vehicles']
]) {
  for (let index = 0; index < count; index++) {
    const id = prefix + '-' + index;
    add(id, name + ' ' + (index + 1), category, 'In-game skyline traffic model.', async scene => {
      if (prefix === 'blimp' || prefix === 'adtug') {
        const { createAtmosphericSky } = await import('../games/gravegain3dD/graphics-upgrade.js');
        createAtmosphericSky(scene);
        if (prefix === 'adtug') {
          const tug = scene.getMeshByName(id);
          const banner = scene.getMeshByName('adbanner-' + index);
          banner.position.z = -4;
          return [banner, tug, ...children(tug)];
        }
      } else {
        const { createWorldSystems } = await import('../games/gravegain3dD/world-systems.js');
        createWorldSystems(scene);
      }
      return children(scene.getTransformNodeByName(id));
    }, { includeDisabled: true });
  }
}
for (const [id, name, match] of [
  ['orbital-rings', 'Earth Orbital Rings and Station Pods', /^(earth-orbital-ring|orb-pod-\d)/],
  ['orbital-elevator', 'Orbital Elevator and Climber', /^(space-tether|tether-climber)$/],
  ['celestial-bodies', 'Sun and Moon', /^(sun|moon)-(orb|halo)$/],
  ['sky-layers', 'Clouds, Aurora and Starfield', /^(cl-\d|cir-\d|st-\d|ionosphere-aurora|sky-horizon)/],
  ['fireworks-platform', 'Fireworks Launch Platforms', /^fw-(pad|tube)-/]
]) {
  add(id, name, 'Worlds', 'Atmospheric scenery from Washington, D.C. 2847.', async scene => {
    const { createAtmosphericSky } = await import('../games/gravegain3dD/graphics-upgrade.js');
    createAtmosphericSky(scene);
    return scene.meshes.filter(mesh => match.test(mesh.name));
  }, { includeDisabled: true, inspectOnly: true });
}

for (const [id, name, select] of [
  ['pursuit-drone', 'Metro-Sec Pursuit Drone', world => world.drones[0]],
  ['bridge-barricade', 'Potomac Energy Barricade', world => world.potomacBarricades[0]]
]) {
  add(id, name, 'Props', 'In-game Metro-Sec model.', async scene => {
    const { createWorldSystems } = await import('../games/gravegain3dD/world-systems.js');
    return children(select(createWorldSystems(scene)).root);
  }, { includeDisabled: true });
}

for (const [id, name, category, select] of [
  ['royale-envoy', 'Battle Royale Envoy', 'Characters', (scene, world, models) => {
    const { root } = world.actor('envoy', world.runner);
    models.buildDropCanopy(scene, world, root);
    return children(root);
  }],
  ...['Rose', 'Amber', 'Violet'].map((color, i) => [
    'royale-rival-' + i, 'Battle Royale Rival — ' + color, 'Characters',
    (_scene, world) => children(world.actor('rival-' + i, world.rivalMats[i]).root)
  ]),
  ...['smg', 'rail', 'ammo', 'health', 'shield'].map(kind => [
    'royale-loot-' + kind, 'Battle Royale Pickup — ' + kind.toUpperCase(), 'Props',
    (scene, world, models) => Object.values(models.buildLootPickup(scene, world, kind, 0, 0, 0))
  ]),
  ['royale-storm', 'Battle Royale Storm Wall', 'Props', (_scene, world) => [world.wall]]
]) {
  add(id, name, category, 'Model from the Battle Royale mode.', async scene => {
    const models = await import('../games/gravegain3dD/battle-royale.js');
    return select(scene, models.buildBattleRoyaleModels(scene), models);
  });
}

const citySections = [
  ['terrain', 'Terrain, Biomes and Water'],
  ['roads', 'Road Network, Bridges and Traffic Circles'],
  ['monuments', 'Washington Monuments'],
  ['civic-landmarks', 'Washington Civic Landmarks'],
  ['monorail', 'K Street Monorail'],
  ['neighborhoods', 'City Blocks and Towers'],
  ['block-infill', 'Rooftop Props and Block Infill'],
  ['mall-furniture', 'National Mall Trees and Furniture'],
  ['garages', 'Pay ’n’ Cloak Garages'],
  ['kiosks', 'Black Market Kiosks'],
  ['lore-shards', 'Collectible Lore Shards'],
  ['skybridges', 'Pedestrian Skybridges'],
  ['sky-traffic', 'Sky Traffic'],
  ['ferries', 'Potomac Hover-Ferries and Cargo Barge'],
  ['street-cover', 'Street Furniture, Shelters and Cafés'],
  ['density', 'Street Canopy and Facade Details'],
  ['mall-monuments', 'National Mall Monument Details'],
  ['capitol-complex', 'Capitol Complex'],
  ['capitol-boulevard', 'Capitol Boulevard'],
  ...[1, 2, 3, 4].map(n => ['capitol-annex' + n, 'Capitol Annex ' + n]),
  ['kstreet-canyon', 'K Street Canyon'],
  ['georgetown-row', 'Georgetown Rowhouses'],
  ['tidal-basin', 'Tidal Basin'],
  ['pentagon-fortress', 'Pentagon Fortress'],
  ['union-station', 'Union Station'],
  ['waterways', 'Waterways'],
  ['spaceport-pad', 'Spaceport Pad'],
  ['interiors', 'Landmark Interiors'],
  ['streetlife', 'Street Life'],
  ['parks-plazas', 'Parks and Plazas'],
  ['nightdressing', 'Nighttime District Dressing'],
  ['fleet-variety', 'City Fleet Props'],
  ['crowd-props', 'Crowd and Vendor Props'],
  ['skyline', 'Washington Skyline'],
  ['georgetown-canal-10mb', 'Georgetown Canal'],
  ['capitol-grounds-10mb', 'Capitol Grounds'],
  ['union-depot-10mb', 'Union Depot'],
  ['navy-yard-10mb', 'Navy Yard'],
  ['street-nav-10mb', 'Street Navigation Props'],
  ['parks-grove-10mb', 'Park Groves']
];
for (const [index, [id, name]] of citySections.entries()) {
  add('city-' + id, name, 'Worlds', 'Procedural Washington, D.C. 2847 scenery from the game.', async scene => {
    const { buildFuturisticDC } = await import('../games/gravegain3dD/city-builder.js');
    const city = buildFuturisticDC(scene, undefined, { megaDetail: index < 15 ? 0 : 3, previewSection: id });
    await city.detailReady;
    return city.previewMeshes;
  }, { includeDisabled: true, inspectOnly: true });
}

export { models as graveGain3dDModels };

export function buildGraveGain3dDModel(THREE, id) {
  const model = models.find(entry => entry.id === id);
  if (!model) throw new Error('Unknown GraveGain 3dD model: ' + id);
  return model.load(THREE);
}
