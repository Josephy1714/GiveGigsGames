/**
 * Hand-authored landmark clusters for each New Haven Valley district (GDD §7.1).
 * Spawned once when the player streams within range of the landmark cell.
 */

import { Color3, MeshBuilder, StandardMaterial, Vector3 } from '../vendor/babylon-lda.js';
import { ZONES } from './zones.js';
import { buildEnterableBuilding } from './interiors.js';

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

/** Landmark anchors near each zone centroid. */
export const LANDMARK_SITES = {
  oakridge: { x: 0, z: -2, build: buildOakridgeExtra },
  downtown: { x: 0, z: 1100, build: buildDowntown },
  harbor: { x: 1200, z: 50, build: buildHarbor },
  farmland: { x: -1200, z: 50, build: buildFarmland },
  campVance: { x: 0, z: -1250, build: buildCampVance },
  pinecrest: { x: 1100, z: -1150, build: buildPinecrest },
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
    meshes.push(box(scene, `tower_${dx}`, w, h, d, ox + dx, h / 2, oz + dz, mats.glass));
  }
  meshes.push(box(scene, 'metro', 6, 1.2, 8, ox + 8, 0.6, oz + 18, mats.asphalt));
  meshes.push(box(scene, 'helipad', 10, 0.4, 10, ox - 18, 55.2, oz + 28, mats.asphalt));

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
  return meshes;
}

function buildHarbor(scene, ox, oz, mats, buildings) {
  const meshes = [];
  for (let i = 0; i < 5; i++) {
    meshes.push(box(scene, `wh_${i}`, 16, 8, 24, ox + i * 22 - 40, 4, oz, mats.metal));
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
  lake.position = new Vector3(ox - 30, 0.05, oz + 30);
  lake.material = mats.water;
  meshes.push(lake);
  return meshes;
}

export function createLandmarkSystem(scene) {
  const mats = {
    wall: mat(scene, 'lm_wall', new Color3(0.62, 0.58, 0.5)),
    roof: mat(scene, 'lm_roof', new Color3(0.35, 0.2, 0.18)),
    concrete: mat(scene, 'lm_conc', new Color3(0.45, 0.45, 0.48)),
    brick: mat(scene, 'lm_brick', new Color3(0.55, 0.32, 0.28)),
    glass: mat(scene, 'lm_glass', new Color3(0.35, 0.45, 0.55)),
    asphalt: mat(scene, 'lm_asp', new Color3(0.2, 0.2, 0.22)),
    metal: mat(scene, 'lm_metal', new Color3(0.4, 0.42, 0.45)),
    rust: mat(scene, 'lm_rust', new Color3(0.55, 0.3, 0.18)),
    wood: mat(scene, 'lm_wood', new Color3(0.4, 0.28, 0.16)),
    grass: mat(scene, 'lm_grass', new Color3(0.28, 0.4, 0.22)),
    water: mat(scene, 'lm_water', new Color3(0.2, 0.35, 0.45)),
  };
  mats.water.alpha = 0.85;

  const spawned = new Set();
  const allMeshes = [];
  const buildings = [];

  function ensureNear(px, pz, radius = 380) {
    for (const [id, site] of Object.entries(LANDMARK_SITES)) {
      if (spawned.has(id)) continue;
      if (Math.hypot(site.x - px, site.z - pz) > radius) continue;
      const meshes = site.build(scene, site.x, site.z, mats, buildings);
      allMeshes.push(...meshes);
      spawned.add(id);
    }
  }

  // Always spawn oakridge extras with the starting house
  ensureNear(0, 0, 100);

  return {
    spawned,
    ensureNear,
    buildings,
    sites: LANDMARK_SITES,
    zoneIds: Object.keys(ZONES),
  };
}
