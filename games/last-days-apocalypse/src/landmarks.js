/**
 * Hand-authored landmark clusters for each New Haven Valley district (GDD §7.1).
 * Spawned once when the player streams within range of the landmark cell.
 */

import { Color3, MeshBuilder, StandardMaterial, Vector3 } from '../vendor/babylon-lda.js';
import { ZONES } from './zones.js';
import { buildEnterableBuilding } from './interiors.js';
import { spawnDistrictApocalypse } from './apocalypse/spawn.js';
import { dressLandmarkDistrict } from './dense-env.js';
import { createCanyonLightRegistry } from './street-canyon.js';
import { snapMeshToTerrain } from './env-terrain.js';

function mat(scene, name, color) {
  const m = new StandardMaterial(name, scene);
  m.diffuseColor = color;
  m.specularColor = new Color3(0.04, 0.04, 0.04);
  return m;
}

function box(scene, name, w, h, d, x, y, z, material) {
  const m = MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
  m.position = new Vector3(x, y, z);
  m.material = material;
  return m;
}

/** Barricades, watch perch, burn barrel — hostile camp read at distance. */
function buildHostileCampDressing(scene, cx, cz, mats, meshes, tag = 'hostile') {
  for (let i = -2; i <= 2; i++) {
    meshes.push(box(scene, `${tag}_tire_${i}`, 1.4, 0.9, 0.5, cx + i * 2.2, 0.45, cz - 8, mats.rust));
  }
  meshes.push(box(scene, `${tag}_watch`, 3.5, 4.5, 3.5, cx + 12, 2.25, cz + 6, mats.wood));
  meshes.push(box(scene, `${tag}_watchRoof`, 4, 0.25, 4, cx + 12, 4.6, cz + 6, mats.metal));
  const barrel = MeshBuilder.CreateCylinder(`${tag}_fire`, { height: 1.2, diameter: 0.9, tessellation: 8 }, scene);
  barrel.position = new Vector3(cx - 4, 0.6, cz + 3);
  barrel.material = mats.rust;
  meshes.push(barrel);
  const fireMat = mat(scene, `${tag}_ember`, new Color3(0.95, 0.45, 0.12));
  fireMat.emissiveColor = new Color3(0.75, 0.25, 0.05);
  const ember = MeshBuilder.CreateSphere(`${tag}_ember`, { diameter: 0.55, segments: 6 }, scene);
  ember.position = new Vector3(cx - 4, 1.15, cz + 3);
  ember.material = fireMat;
  meshes.push(ember);
  for (const [dx, dz] of [[-6, -5], [8, -3], [2, 10]]) {
    const pole = box(scene, `${tag}_skullP_${dx}`, 0.1, 2.8, 0.1, cx + dx, 1.4, cz + dz, mats.wood);
    meshes.push(pole);
    const sign = MeshBuilder.CreatePlane(`${tag}_sign_${dx}`, { width: 0.9, height: 0.6 }, scene);
    sign.position = new Vector3(cx + dx, 2.6, cz + dz);
    sign.rotation.y = Math.random() * 0.6 - 0.3;
    const signMat = mat(scene, `${tag}_signm_${dx}`, new Color3(0.55, 0.12, 0.1));
    signMat.emissiveColor = new Color3(0.2, 0.04, 0.03);
    sign.material = signMat;
    meshes.push(sign);
  }
  meshes.push(box(scene, `${tag}_wire`, 14, 1.6, 0.08, cx, 0.8, cz - 14, mats.metal));
  meshes.push(box(scene, `${tag}_wire2`, 0.08, 1.6, 10, cx - 7, 0.8, cz - 9, mats.metal));
}

/**
 * Landmark anchors — island map POIs (see zones.js).
 * oakridge: starter média sul · downtown: Grande NE · harbor: aeroporto leste
 * farmland: média oeste · campVance: base militar NW · pinecrest: hostil/floresta SE
 * industrial: instalação centro-sul · wildsWest: naufrágio + farol costa oeste
 */
export const LANDMARK_SITES = {
  oakridge: { x: 0, z: 0, build: buildOakridgeExtra },
  downtown: { x: 1950, z: 1950, build: buildDowntown },
  harbor: { x: 2450, z: 250, build: buildHarbor },
  farmland: { x: -1650, z: 250, build: buildFarmland },
  campVance: { x: -1950, z: 1550, build: buildCampVance },
  pinecrest: { x: 1450, z: -1750, build: buildPinecrest },
  industrial: { x: 450, z: -1650, build: buildIndustrial },
  wildsWest: { x: -2550, z: 150, build: buildWildsWest },
};

function buildOakridgeExtra(scene, ox, oz, mats, buildings) {
  const meshes = [];
  const school = buildEnterableBuilding(scene, {
    id: 'oak_school', x: ox - 50, z: oz + 40, w: 16, d: 12, floors: 2,
    wallMat: mats.brick, floorMat: mats.wall, roofMat: mats.roof, woodMat: mats.wood,
    interiorLoot: [
      { defId: 'clean_cloth', ox: -4, oz: -2 },
      { defId: 'canned_beans', ox: 3, oz: 2 },
      { defId: 'alcohol', ox: -2, oz: 3, floor: 1 },
    ],
  });
  buildings.push(school);
  meshes.push(...school.meshes);

  const strip = buildEnterableBuilding(scene, {
    id: 'oak_strip', x: ox + 40, z: oz + 30, w: 14, d: 8, floors: 1,
    wallMat: mats.concrete, floorMat: mats.wall, roofMat: mats.roof, woodMat: mats.wood,
    interiorLoot: [
      { defId: 'nails', ox: -3, oz: 0 },
      { defId: 'screwdriver', ox: 2, oz: -1 },
      { defId: 'scrap_metal', ox: 4, oz: 2 },
    ],
  });
  buildings.push(strip);
  meshes.push(...strip.meshes);

  for (let i = 0; i < 4; i++) {
    const home = buildEnterableBuilding(scene, {
      id: `oak_home_${i}`,
      x: ox + 25 + i * 14,
      z: oz - 35,
      w: 8,
      d: 7,
      floors: 2,
      wallMat: mats.wall,
      floorMat: mats.wall,
      roofMat: mats.roof,
      woodMat: mats.wood,
      interiorLoot: [
        { defId: i % 2 ? 'rag' : 'berries', ox: -2, oz: 1 },
        { defId: 'water_bottle_dirty', ox: 2, oz: -1, floor: 1 },
      ],
    });
    buildings.push(home);
    meshes.push(...home.meshes);
  }

  // Street dressing — lamps, dumpsters, parked debris
  for (let i = 0; i < 6; i++) {
    const lx = ox - 20 + i * 12;
    const lz = oz + 8;
    const pole = box(scene, `lamp_${i}`, 0.12, 3.4, 0.12, lx, 1.7, lz, mats.metal);
    meshes.push(pole);
    const head = box(scene, `lampH_${i}`, 0.55, 0.18, 0.35, lx, 3.45, lz + 0.15, mats.scrap);
    meshes.push(head);
  }
  for (const [dx, dz] of [[-12, 18], [35, 22], [48, -10]]) {
    meshes.push(box(scene, `dump_${dx}`, 1.4, 1.1, 0.9, ox + dx, 0.55, oz + dz, mats.metal));
  }
  return meshes;
}

function buildDowntown(scene, ox, oz, mats, buildings) {
  const meshes = [];
  const towers = [
    [0, 0, 18, 48, 18],
    [30, 10, 14, 36, 14],
    [-28, -8, 16, 42, 16],
    [12, -32, 12, 28, 12],
    [-18, 28, 20, 55, 14],
  ];
  for (const [dx, dz, w, h, d] of towers) {
    // Concrete podium + glass shaft reads less like a single glass brick
    const podiumH = Math.min(8, h * 0.18);
    meshes.push(box(scene, `pod_${dx}`, w + 1.2, podiumH, d + 1.2, ox + dx, podiumH / 2, oz + dz, mats.concrete));
    meshes.push(box(scene, `tower_${dx}`, w, h - podiumH, d, ox + dx, podiumH + (h - podiumH) / 2, oz + dz, mats.towerGlass || mats.glass));
    meshes.push(box(scene, `cap_${dx}`, w * 0.92, 1.2, d * 0.92, ox + dx, h + 0.4, oz + dz, mats.metal));
  }
  meshes.push(box(scene, 'metro', 6, 1.2, 8, ox + 8, 0.6, oz + 18, mats.asphalt));
  meshes.push(box(scene, 'helipad', 10, 0.4, 10, ox - 18, 55.2, oz + 28, mats.asphalt));
  // Plaza plaza trees / benches
  for (let i = 0; i < 5; i++) {
    meshes.push(box(scene, `plazaBench_${i}`, 1.6, 0.45, 0.45, ox - 8 + i * 4, 0.25, oz + 6, mats.wood));
  }

  const pharm = buildEnterableBuilding(scene, {
    id: 'dt_pharm', x: ox + 45, z: oz - 20, w: 10, d: 8, floors: 2,
    wallMat: mats.wall, floorMat: mats.wall, roofMat: mats.roof, woodMat: mats.wood,
    interiorLoot: [
      { defId: 'bandage_sterile', ox: -2, oz: 0 },
      { defId: 'painkillers', ox: 2, oz: 1 },
      { defId: 'alcohol', ox: 0, oz: -2, floor: 1 },
    ],
  });
  buildings.push(pharm);
  meshes.push(...pharm.meshes);

  const hardware = buildEnterableBuilding(scene, {
    id: 'dt_hardware', x: ox - 48, z: oz + 5, w: 12, d: 10, floors: 1,
    wallMat: mats.concrete, floorMat: mats.wall, roofMat: mats.roof, woodMat: mats.wood,
    interiorLoot: [
      { defId: 'hammer', ox: -3, oz: 2 },
      { defId: 'nails', ox: 0, oz: 0 },
      { defId: 'lumber_plank', ox: 4, oz: -2 },
      { defId: 'wire', ox: -1, oz: 3 },
    ],
  });
  buildings.push(hardware);
  meshes.push(...hardware.meshes);

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const home = buildEnterableBuilding(scene, {
        id: `dt_row_${row}_${col}`,
        x: ox - 42 + col * 11,
        z: oz + 18 + row * 12,
        w: 7.5,
        d: 7,
        floors: 2,
        wallMat: mats.brick,
        floorMat: mats.wall,
        roofMat: mats.roof,
        woodMat: mats.wood,
        interiorLoot: [
          { defId: col % 2 ? 'rag' : 'canned_beans', ox: -1.5, oz: 1 },
          { defId: 'scrap_metal', ox: 2, oz: -1, floor: row > 0 ? 1 : 0 },
        ],
      });
      buildings.push(home);
      meshes.push(...home.meshes);
    }
  }
  return meshes;
}

function buildHarbor(scene, ox, oz, mats, buildings) {
  const meshes = [];
  // Aeroporto — crossing runways (map east coast)
  for (const [rw, rd, rx, rz, rot] of [[52, 8, 0, 0, 0], [8, 36, 18, 8, 0.42]]) {
    const strip = MeshBuilder.CreateBox('runway', { width: rw, height: 0.2, depth: rd }, scene);
    strip.position = new Vector3(ox + rx, 0.1, oz + rz);
    strip.rotation.y = rot;
    strip.material = mats.asphalt;
    meshes.push(strip);
  }
  for (let i = 0; i < 5; i++) {
    meshes.push(box(scene, `wh_${i}`, 16, 8, 24, ox + i * 22 - 40, 4, oz - 35, mats.metal));
  }
  const weldShop = buildEnterableBuilding(scene, {
    id: 'harbor_weld', x: ox - 10, z: oz + 55, w: 12, d: 10, floors: 1,
    wallMat: mats.metal, floorMat: mats.concrete, roofMat: mats.metal, woodMat: mats.wood,
    interiorLoot: [
      { defId: 'scrap_metal', ox: -3, oz: 2 },
      { defId: 'screws', ox: 2, oz: -1 },
      { defId: 'crowbar', ox: 4, oz: 2 },
    ],
  });
  buildings.push(weldShop);
  meshes.push(...weldShop.meshes);
  // Shipping containers
  for (let i = 0; i < 8; i++) {
    meshes.push(box(scene, `ctr_${i}`, 6, 2.6, 2.5, ox - 20 + (i % 4) * 7, 1.3, oz + 40 + Math.floor(i / 4) * 4, mats.rust));
  }
  // Crane tower
  meshes.push(box(scene, 'crane', 2, 28, 2, ox + 50, 14, oz - 30, mats.metal));
  meshes.push(box(scene, 'boom', 30, 1.2, 1.2, ox + 35, 26, oz - 30, mats.metal));
  // Fuel depot
  const tank = MeshBuilder.CreateCylinder('fuel', { height: 8, diameter: 6 }, scene);
  tank.position = new Vector3(ox - 55, 4, oz + 20);
  tank.material = mats.rust;
  meshes.push(tank);
  return meshes;
}

function buildFarmland(scene, ox, oz, mats, buildings) {
  const meshes = [];
  const barn = buildEnterableBuilding(scene, {
    id: 'farm_barn', x: ox, z: oz, w: 14, d: 10, floors: 1,
    wallMat: mats.wood, floorMat: mats.wood, roofMat: mats.roof, woodMat: mats.wood,
    interiorLoot: [
      { defId: 'rope', ox: -4, oz: 2 },
      { defId: 'scrap_wood', ox: 3, oz: -2 },
      { defId: 'matches', ox: 0, oz: 3 },
    ],
  });
  buildings.push(barn);
  meshes.push(...barn.meshes);
  const silo = MeshBuilder.CreateCylinder('siloC', { height: 14, diameter: 5 }, scene);
  silo.position = new Vector3(ox + 12, 7, oz - 4);
  silo.material = mats.metal;
  meshes.push(silo);
  meshes.push(box(scene, 'tractor', 3.5, 2, 6, ox - 10, 1, oz + 8, mats.rust));
  // Orchard rows (tree proxies)
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 6; c++) {
      const trunk = MeshBuilder.CreateCylinder(`orch_${r}_${c}`, { height: 2, diameter: 0.3 }, scene);
      trunk.position = new Vector3(ox - 30 + c * 5, 1, oz + 25 + r * 6);
      trunk.material = mats.wood;
      const canopy = MeshBuilder.CreateSphere(`orchc_${r}_${c}`, { diameter: 2.4, segments: 4 }, scene);
      canopy.position = new Vector3(ox - 30 + c * 5, 2.6, oz + 25 + r * 6);
      canopy.material = mats.grass;
      meshes.push(trunk, canopy);
    }
  }
  return meshes;
}

function buildCampVance(scene, ox, oz, mats, buildings) {
  const meshes = [];
  for (let i = -40; i <= 40; i += 5) {
    meshes.push(box(scene, `fenceN_${i}`, 0.2, 2.4, 0.2, ox + i, 1.2, oz - 40, mats.metal));
    meshes.push(box(scene, `fenceS_${i}`, 0.2, 2.4, 0.2, ox + i, 1.2, oz + 40, mats.metal));
    meshes.push(box(scene, `fenceE_${i}`, 0.2, 2.4, 0.2, ox + 40, 1.2, oz + i, mats.metal));
    meshes.push(box(scene, `fenceW_${i}`, 0.2, 2.4, 0.2, ox - 40, 1.2, oz + i, mats.metal));
  }
  const armory = buildEnterableBuilding(scene, {
    id: 'vance_armory', x: ox - 15, z: oz, w: 12, d: 8, floors: 1,
    wallMat: mats.concrete, floorMat: mats.concrete, roofMat: mats.metal, woodMat: mats.wood,
    interiorLoot: [
      { defId: 'crowbar', ox: -3, oz: 1 },
      { defId: 'duct_tape', ox: 2, oz: -2 },
      { defId: 'kitchen_knife', ox: 0, oz: 2 },
    ],
  });
  buildings.push(armory);
  meshes.push(...armory.meshes);

  const hospital = buildEnterableBuilding(scene, {
    id: 'vance_hospital', x: ox + 12, z: oz + 10, w: 14, d: 10, floors: 2,
    wallMat: mats.wall, floorMat: mats.wall, roofMat: mats.roof, woodMat: mats.wood,
    interiorLoot: [
      { defId: 'bandage_sterile', ox: -4, oz: 0 },
      { defId: 'painkillers', ox: 3, oz: 2 },
      { defId: 'alcohol', ox: 0, oz: -3, floor: 1 },
    ],
  });
  buildings.push(hospital);
  meshes.push(...hospital.meshes);

  meshes.push(box(scene, 'bio', 8, 3, 4, ox + 5, 1.5, oz - 18, mats.metal));
  meshes.push(box(scene, 'tent1', 6, 2.5, 8, ox - 8, 1.25, oz + 22, mats.wall));
  meshes.push(box(scene, 'tent2', 6, 2.5, 8, ox + 2, 1.25, oz + 22, mats.wall));
  meshes.push(box(scene, 'vance_tower', 6, 16, 6, ox - 28, 8, oz - 28, mats.concrete));
  meshes.push(box(scene, 'vance_radar', 1.2, 8, 1.2, ox - 28, 17, oz - 28, mats.metal));
  buildHostileCampDressing(scene, ox + 52, oz + 48, mats, meshes, 'vance_hostile');
  return meshes;
}

function buildIndustrial(scene, ox, oz, mats, buildings) {
  const meshes = [];
  const plant = buildEnterableBuilding(scene, {
    id: 'ind_plant', x: ox, z: oz, w: 16, d: 12, floors: 1,
    wallMat: mats.concrete, floorMat: mats.concrete, roofMat: mats.metal, woodMat: mats.wood,
    interiorLoot: [
      { defId: 'scrap_metal', ox: -4, oz: 2 },
      { defId: 'wire', ox: 3, oz: -2 },
      { defId: 'duct_tape', ox: 0, oz: 3 },
    ],
  });
  buildings.push(plant);
  meshes.push(...plant.meshes);
  const warehouse = buildEnterableBuilding(scene, {
    id: 'ind_wh', x: ox + 22, z: oz - 8, w: 14, d: 10, floors: 1,
    wallMat: mats.metal, floorMat: mats.concrete, roofMat: mats.metal, woodMat: mats.wood,
    interiorLoot: [
      { defId: 'lumber_plank', ox: -3, oz: 1 },
      { defId: 'nails', ox: 2, oz: -1 },
    ],
  });
  buildings.push(warehouse);
  meshes.push(...warehouse.meshes);
  meshes.push(box(scene, 'ind_smoke', 2.5, 14, 2.5, ox - 12, 7, oz + 8, mats.rust));
  return meshes;
}

function buildWildsWest(scene, ox, oz, mats, buildings) {
  const meshes = [];
  const beach = MeshBuilder.CreateGround('wreck_beach', { width: 48, height: 22, subdivisions: 2 }, scene);
  beach.position = new Vector3(ox, 0.04, oz - 62);
  beach.material = mats.sand || mats.grass;
  meshes.push(beach);
  for (let i = 0; i < 5; i++) {
    meshes.push(box(scene, `wreck_rock_${i}`, 1.4 + (i % 2), 0.9, 1.1, ox - 10 + i * 4, 0.45, oz - 78 + (i % 3), mats.metal));
  }
  // Navio naufragado — hull on the beach
  const hull = MeshBuilder.CreateBox('wreck_hull', { width: 22, height: 6, depth: 8 }, scene);
  hull.position = new Vector3(ox, 2.5, oz - 55);
  hull.rotation.y = 0.35;
  hull.material = mats.rust;
  meshes.push(hull);
  meshes.push(box(scene, 'wreck_mast', 0.6, 12, 0.6, ox + 8, 8, oz - 48, mats.wood));
  meshes.push(box(scene, 'wreck_bow', 4, 3, 6, ox - 12, 1.5, oz - 58, mats.rust));
  meshes.push(box(scene, 'wreck_pier', 18, 0.35, 3, ox + 5, 0.2, oz - 72, mats.wood));
  const wreckCabin = buildEnterableBuilding(scene, {
    id: 'wreck_cabin', x: ox - 20, z: oz + 25, w: 6, d: 5, floors: 1,
    wallMat: mats.wood, floorMat: mats.wood, roofMat: mats.roof, woodMat: mats.wood,
    interiorLoot: [
      { defId: 'matches', ox: -1, oz: 0 },
      { defId: 'clean_cloth', ox: 1, oz: 1 },
    ],
  });
  buildings.push(wreckCabin);
  meshes.push(...wreckCabin.meshes);
  // Farol on rocky west tip
  meshes.push(box(scene, 'lh_base', 8, 2.5, 8, ox + 35, 1.25, oz + 75, mats.concrete));
  const tower = MeshBuilder.CreateCylinder('lighthouse', { height: 22, diameterTop: 3.2, diameterBottom: 5.5 }, scene);
  tower.position = new Vector3(ox + 35, 11, oz + 75);
  tower.material = mats.wall;
  meshes.push(tower);
  meshes.push(box(scene, 'lh_band', 5.6, 1.4, 5.6, ox + 35, 14, oz + 75, mats.rust));
  const lamp = MeshBuilder.CreateSphere('lamp', { diameter: 1.8, segments: 6 }, scene);
  lamp.position = new Vector3(ox + 35, 23, oz + 75);
  const lampMat = mat(scene, 'lamp', new Color3(0.9, 0.85, 0.5));
  lampMat.emissiveColor = new Color3(0.35, 0.32, 0.15);
  lamp.material = lampMat;
  meshes.push(lamp);
  const glowRing = MeshBuilder.CreateTorus('lh_glow', { diameter: 2.4, thickness: 0.08, tessellation: 10 }, scene);
  glowRing.position = new Vector3(ox + 35, 22.8, oz + 75);
  glowRing.rotation.x = Math.PI / 2;
  const glowMat = mat(scene, 'lh_glowm', new Color3(0.95, 0.9, 0.6));
  glowMat.emissiveColor = new Color3(0.45, 0.4, 0.2);
  glowRing.material = glowMat;
  meshes.push(glowRing);
  return meshes;
}

function buildPinecrest(scene, ox, oz, mats, buildings) {
  const meshes = [];
  for (let i = 0; i < 3; i++) {
    const cabin = buildEnterableBuilding(scene, {
      id: `pine_cabin_${i}`,
      x: ox + i * 18 - 18,
      z: oz + i * 4,
      w: 7,
      d: 6,
      floors: 1,
      wallMat: mats.wood,
      floorMat: mats.wood,
      roofMat: mats.roof,
      woodMat: mats.wood,
      interiorLoot: [
        { defId: 'stick', ox: -2, oz: 1 },
        { defId: 'matches', ox: 1, oz: -1 },
        { defId: 'berries', ox: 2, oz: 2 },
      ],
    });
    buildings.push(cabin);
    meshes.push(...cabin.meshes);
  }
  // Ranger tower
  meshes.push(box(scene, 'towerPost', 1.2, 12, 1.2, ox + 25, 6, oz - 20, mats.wood));
  meshes.push(box(scene, 'towerCab', 4, 3, 4, ox + 25, 13, oz - 20, mats.wood));
  // Lake disc
  const lake = MeshBuilder.CreateGround('lake', { width: 40, height: 28 }, scene);
  lake.position = new Vector3(ox - 30, 0.06, oz + 30);
  lake.material = mats.water;
  meshes.push(lake);
  buildHostileCampDressing(scene, ox + 38, oz - 32, mats, meshes, 'pine_hostile');
  for (let i = 0; i < 6; i++) {
    const stump = MeshBuilder.CreateCylinder(`pine_stump_${i}`, { height: 0.45, diameter: 0.8 }, scene);
    stump.position = new Vector3(ox - 20 + i * 5, 0.22, oz - 18);
    stump.material = mats.wood;
    meshes.push(stump);
  }
  return meshes;
}

export function createLandmarkSystem(scene, sharedMats = null, atmo = null) {
  // Prefer shared DynamicTexture library so landmarks match chunk art.
  const mats = {
    wall: sharedMats?.plaster || mat(scene, 'lm_wall', new Color3(0.62, 0.58, 0.5)),
    roof: sharedMats?.roof || mat(scene, 'lm_roof', new Color3(0.35, 0.2, 0.18)),
    concrete: sharedMats?.concrete || mat(scene, 'lm_conc', new Color3(0.45, 0.45, 0.48)),
    brick: sharedMats?.wall || mat(scene, 'lm_brick', new Color3(0.55, 0.32, 0.28)),
    glass: sharedMats?.glass || mat(scene, 'lm_glass', new Color3(0.35, 0.45, 0.55)),
    asphalt: sharedMats?.asphalt || mat(scene, 'lm_asp', new Color3(0.2, 0.2, 0.22)),
    metal: sharedMats?.metal || mat(scene, 'lm_metal', new Color3(0.4, 0.42, 0.45)),
    rust: sharedMats?.rust || mat(scene, 'lm_rust', new Color3(0.55, 0.3, 0.18)),
    wood: sharedMats?.wood || mat(scene, 'lm_wood', new Color3(0.4, 0.28, 0.16)),
    grass: sharedMats?.grass || mat(scene, 'lm_grass', new Color3(0.28, 0.4, 0.22)),
    water: sharedMats?.water || mat(scene, 'lm_water', new Color3(0.2, 0.35, 0.45)),
    sand: sharedMats?.sand || mat(scene, 'lm_sand', new Color3(0.78, 0.72, 0.52)),
    pbrAsphalt: sharedMats?.pbrAsphalt || null,
    pbrConcrete: sharedMats?.pbrConcrete || null,
    pbrMetal: sharedMats?.pbrMetal || null,
    pbrGlass: sharedMats?.pbrGlass || null,
    pbrBrick: sharedMats?.pbrBrick || null,
    towerGlass: sharedMats?.pbrGlass || sharedMats?.glass || null,
  };
  if (mats.water && mats.water.alpha == null) mats.water.alpha = 0.85;

  const spawned = new Set();
  const allMeshes = [];
  const buildings = [];
  const canyonLights = createCanyonLightRegistry(atmo?.glow);

  function ensureNear(px, pz, radius = 380) {
    for (const [id, site] of Object.entries(LANDMARK_SITES)) {
      if (spawned.has(id)) continue;
      if (Math.hypot(site.x - px, site.z - pz) > radius) continue;
      const buildingMeshSkip = new Set();
      for (const b of buildings) {
        for (const m of b.meshes || []) buildingMeshSkip.add(m);
      }
      const buildingCountBefore = buildings.length;
      const meshes = site.build(scene, site.x, site.z, mats, buildings);
      for (let i = buildingCountBefore; i < buildings.length; i++) {
        for (const m of buildings[i].meshes || []) buildingMeshSkip.add(m);
      }
      for (const m of meshes) {
        if (!buildingMeshSkip.has(m)) snapMeshToTerrain(m);
      }
      allMeshes.push(...meshes);
      const apoc = spawnDistrictApocalypse(scene, id, site.x, site.z);
      for (const built of apoc) {
        if (built?.root) allMeshes.push(built.root);
        if (built?.meshes?.length) allMeshes.push(...built.meshes);
      }
      const cast = (m) => {
        if (!m || !atmo?.shadowGen) return;
        try { atmo.shadowGen.addShadowCaster(m); } catch { /* ignore */ }
      };
      dressLandmarkDistrict(scene, id, site.x, site.z, mats, atmo, allMeshes, cast, canyonLights);
      for (const m of meshes) {
        if (!m) continue;
        m.receiveShadows = true;
        if (atmo?.shadowGen && m.getBoundingInfo) {
          try {
            const size = m.getBoundingInfo().boundingBox.extendSizeWorld;
            const vol = Math.abs(size.x * size.y * size.z);
            // Skip giant slabs as casters (cost); cast from mid props/buildings
            if (vol > 0.2 && vol < 800) atmo.shadowGen.addShadowCaster(m);
          } catch { /* ignore */ }
        }
      }
      spawned.add(id);
    }
  }

  // Always spawn oakridge extras with the starting house
  // Boot only Oakridge suburb extras; other POIs stream as you travel the island loop.
  ensureNear(0, 0, 480);

  return {
    spawned,
    ensureNear,
    buildings,
    canyonLights,
    sites: LANDMARK_SITES,
    zoneIds: Object.keys(ZONES),
  };
}
