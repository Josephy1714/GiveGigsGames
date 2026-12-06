/**
 * Procedural street dressing near spawn and streamed chunks — apocalypse props + primitives.
 */

import { Color3, MeshBuilder, StandardMaterial, Vector3 } from '../vendor/babylon-lda.js';
import { buildAsset } from './apocalypse/index.js';
import { sampleElevation } from './env-terrain.js';
import { buildStreetCanyon } from './street-canyon.js';

const STREET_PROPS = [
  'prop_fence_wood', 'prop_fence_chain', 'prop_mailbox', 'prop_stop_sign',
  'prop_yield_sign', 'prop_road_sign_blank', 'prop_light_pole', 'prop_traffic_cone',
  'prop_concrete_rubble', 'prop_wood_debris', 'prop_scrap_pile', 'prop_trash_can',
  'prop_trash_bag', 'prop_tire', 'prop_tire_stack', 'prop_jersey_barrier',
  'prop_planter', 'prop_parking_meter', 'prop_caution_sign',
];

const WRECK_IDS = ['wreck_car_burnt_a', 'wreck_car_rust_a'];

function chunkRand(cx, cz, i, salt = 0) {
  return Math.abs(Math.sin(cx * 12.9898 + cz * 78.233 + i * 43.758 + salt));
}

function tryPlace(scene, id, x, z, yaw, propsOut, castShadow) {
  try {
    const built = buildAsset(scene, id, x, z, yaw);
    if (!built?.root) return false;
    propsOut.push(built.root);
    for (const m of built.root.getChildMeshes?.() || built.meshes || []) {
      castShadow?.(m);
    }
    return true;
  } catch {
    return false;
  }
}

/** Extra dressing per chunk — denser within 1 chunk of origin. */
export function dressChunkEnvironment(scene, cx, cz, ox, oz, zone, mats, atmo, propsOut, castShadow) {
  const nearOak = Math.abs(cx) <= 1 && Math.abs(cz) <= 1;
  const n = nearOak ? 16 : zone?.density > 0.45 ? 9 : zone?.density > 0.25 ? 5 : 3;
  const margin = 8;

  for (let i = 0; i < n; i++) {
    const seed = chunkRand(cx, cz, i);
    const px = ox + (seed - 0.5) * (64 - margin);
    const pz = oz + (chunkRand(cx, cz, i, 1) - 0.5) * (64 - margin);
    if (nearOak && Math.hypot(px, pz + 2) < 7.5) continue;

    const propId = i === 0 && nearOak && seed > 0.4
      ? WRECK_IDS[Math.floor(seed * WRECK_IDS.length) % WRECK_IDS.length]
      : STREET_PROPS[Math.floor(seed * STREET_PROPS.length) % STREET_PROPS.length];
    const yaw = seed * 6.28 - 3.14;
    tryPlace(scene, propId, px, pz, yaw, propsOut, (m) => castShadow(atmo, m));
  }

  // Fence lines along chunk edges (suburban read)
  if (nearOak && cx === 0) {
    for (let f = 0; f < 4; f++) {
      const fx = ox + (f - 1.5) * 14;
      const fz = oz + (cz === 0 ? -28 : 28);
      tryPlace(scene, 'prop_fence_wood', fx, fz, Math.PI / 2, propsOut, (m) => castShadow(atmo, m));
    }
  }

  // Undergrowth tufts
  const bushes = nearOak ? 10 : 4;
  for (let b = 0; b < bushes; b++) {
    const seed = chunkRand(cx, cz, b, 2);
    const bx = ox + (seed - 0.5) * 58;
    const bz = oz + (chunkRand(cx, cz, b, 3) - 0.5) * 58;
    if (nearOak && Math.hypot(bx, bz + 2) < 6) continue;
    const by = sampleElevation(bx, bz);
    const bush = MeshBuilder.CreateSphere(`ug_${cx}_${cz}_${b}`, {
      diameter: 0.55 + seed * 0.45,
      segments: 5,
    }, scene);
    bush.position = new Vector3(bx, by + 0.25, bz);
    bush.scaling.y = 0.55 + seed * 0.15;
    bush.material = seed > 0.55 ? mats.foliageDry : mats.foliage;
    propsOut.push(bush);
    castShadow(atmo, bush);
  }

  // Cliff / steep-slope rock stacks
  for (let r = 0; r < (nearOak ? 6 : 4); r++) {
    const seed = chunkRand(cx, cz, r, 4);
    const rx = ox + (seed - 0.5) * 56;
    const rz = oz + (chunkRand(cx, cz, r, 5) - 0.5) * 56;
    const e0 = sampleElevation(rx, rz);
    const e1 = sampleElevation(rx + 2.5, rz);
    const e2 = sampleElevation(rx, rz + 2.5);
    const steep = Math.max(Math.abs(e1 - e0), Math.abs(e2 - e0)) > 1.8 || e0 > 6;
    if (!steep && !(zone?.id === 'campVance' && seed > 0.3)) continue;
    for (let layer = 0; layer < 2 + Math.floor(seed * 2); layer++) {
      const rock = MeshBuilder.CreateSphere(`cliff_${cx}_${cz}_${r}_${layer}`, {
        diameter: 0.5 + seed * (0.4 + layer * 0.2),
        segments: 4,
      }, scene);
      rock.position = new Vector3(rx + layer * 0.2, e0 + 0.2 + layer * 0.35, rz - layer * 0.15);
      rock.scaling.y = 0.5 + seed * 0.2;
      rock.material = layer % 2 ? mats.rock : mats.metal;
      propsOut.push(rock);
    }
  }
}

/** One-shot ring around starter — landmark apocalypse props (called from world bootstrap). */
export function dressOakridgeRing(scene, atmo, castShadow) {
  const placed = [];
  const ring = [
    ['prop_sandbag_wall', 18, 12, 0.2],
    ['prop_barricade_wood', -16, 14, -0.4],
    ['prop_light_pole', 22, -18, 0],
    ['prop_stop_sign', -20, -12, 0.1],
    ['wreck_car_burnt_a', 28, 8, 0.7],
    ['veh_pickup_rusty', -28, 6, 1.2],
    ['prop_chain_gate', 0, 22, 0],
    ['prop_dumpster', -12, -18, 0.3],
    ['prop_billboard', 38, -22, 0.5],
    ['prop_power_line_kit', 0, 0, 0], // fallback if missing
  ];
  for (const [id, x, z, yaw] of ring) {
    if (id === 'prop_power_line_kit') {
      tryPlace(scene, 'prop_cable_spool', x + 30, z + 18, yaw, placed, (m) => castShadow(atmo, m));
      continue;
    }
    tryPlace(scene, id, x, z, yaw, placed, (m) => castShadow(atmo, m));
  }
  return placed;
}

const DISTRICT_PROP_POOLS = {
  downtown: [
    'prop_light_pole', 'prop_jersey_barrier', 'prop_trash_can', 'prop_dumpster',
    'prop_traffic_cone', 'prop_parking_meter', 'prop_stop_sign', 'prop_bench',
    'prop_vending', 'prop_payphone', 'prop_shopping_cart', 'prop_fire_hydrant',
    'prop_concrete_rubble', 'prop_scrap_pile', 'prop_barrel_metal', 'prop_crate_wood',
    'prop_road_blocker', 'prop_trash_bag', 'prop_mailbox', 'prop_atm',
  ],
  harbor: [
    'prop_light_pole', 'prop_container_blue', 'prop_container_red', 'prop_jersey_barrier',
    'prop_traffic_cone', 'prop_barrel_metal', 'prop_barrel_toxic', 'prop_crate_wood',
    'prop_pallet', 'prop_tire_stack', 'prop_fuel_tank_ground', 'prop_generator_box',
    'prop_chain_gate', 'prop_fence_chain', 'prop_toolbox', 'prop_pipe_stack',
  ],
  industrial: [
    'prop_barrel_toxic', 'prop_barrel_metal', 'prop_pallet', 'prop_crate_ammo',
    'prop_pipe_stack', 'prop_concrete_rubble', 'prop_scrap_pile', 'prop_jersey_barrier',
    'prop_fence_chain', 'prop_light_pole', 'prop_tire_stack', 'prop_generator_box',
  ],
  campVance: [
    'prop_sandbag_wall', 'prop_sandbags', 'prop_barricade_wood', 'prop_jersey_barrier',
    'prop_traffic_cone', 'prop_tire_stack', 'prop_crate_ammo', 'prop_watchtower_small',
    'prop_tent_camp', 'prop_flag_pole', 'prop_spike_strip', 'prop_road_blocker',
  ],
};

const DISTRICT_WRECKS = {
  downtown: ['wreck_car_burnt_a', 'wreck_car_rust_a', 'wreck_bus_burnt', 'veh_sedan_black', 'veh_sedan_grey'],
  harbor: ['wreck_car_rust_a', 'wreck_car_burnt_a', 'veh_cargo_van', 'veh_tanker'],
  industrial: ['wreck_car_burnt_a', 'veh_pickup_rusty', 'wreck_humvee_a'],
  campVance: ['wreck_humvee_a', 'wreck_humvee_b', 'veh_apc'],
};

function districtRand(districtId, i, salt = 0) {
  const h = districtId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  return Math.abs(Math.sin(h * 0.073 + i * 12.9898 + salt * 43.758));
}

function pushPrimitive(scene, meshesOut, castShadow, mesh) {
  meshesOut.push(mesh);
  castShadow?.(mesh);
  mesh.receiveShadows = true;
  return mesh;
}

/**
 * One-shot modular street dressing when a landmark district streams in.
 */
export function dressLandmarkDistrict(scene, districtId, ox, oz, mats, atmo, meshesOut, castShadow, canyonLights = null) {
  const pool = DISTRICT_PROP_POOLS[districtId];
  if (!pool) return [];
  const placed = [];

  const sidewalkMat = mats?.concrete || mats?.asphalt;
  const curbMat = mats?.asphalt || mats?.concrete;

  if (districtId === 'downtown') {
    for (let i = -5; i <= 5; i++) {
      const sw = MeshBuilder.CreateBox(`dt_sw_x_${i}`, { width: 2.2, height: 0.12, depth: 52 }, scene);
      sw.position = new Vector3(ox + i * 14, 0.06, oz);
      sw.material = sidewalkMat;
      pushPrimitive(scene, meshesOut, castShadow, sw);
      const sw2 = MeshBuilder.CreateBox(`dt_sw_z_${i}`, { width: 52, height: 0.12, depth: 2.2 }, scene);
      sw2.position = new Vector3(ox, 0.06, oz + i * 14);
      sw2.material = sidewalkMat;
      pushPrimitive(scene, meshesOut, castShadow, sw2);
    }
    for (let i = -4; i <= 4; i++) {
      for (const dz of [-24, 24]) {
        const awning = MeshBuilder.CreateBox(`dt_aw_${i}_${dz}`, { width: 3.2, height: 0.08, depth: 1.4 }, scene);
        awning.position = new Vector3(ox + i * 12, 2.6, oz + dz);
        const awMat = new StandardMaterial(`dt_awm_${i}`, scene);
        awMat.diffuseColor = new Color3(0.55 + (i % 3) * 0.08, 0.22, 0.18);
        awMat.specularColor = new Color3(0.04, 0.04, 0.04);
        awning.material = awMat;
        pushPrimitive(scene, meshesOut, castShadow, awning);
      }
    }
  }

  if (districtId === 'harbor') {
    for (let i = -3; i <= 3; i++) {
      const dock = MeshBuilder.CreateBox(`hb_dock_${i}`, { width: 5, height: 0.35, depth: 18 }, scene);
      dock.position = new Vector3(ox - 30 + i * 9, 0.18, oz + 48);
      dock.material = curbMat;
      pushPrimitive(scene, meshesOut, castShadow, dock);
    }
    const plaza = MeshBuilder.CreateBox('hb_plaza', { width: 28, height: 0.1, depth: 28 }, scene);
    plaza.position = new Vector3(ox + 8, 0.05, oz - 8);
    plaza.material = sidewalkMat;
    pushPrimitive(scene, meshesOut, castShadow, plaza);
  }

  if (districtId === 'industrial' || districtId === 'campVance') {
    for (let i = -4; i <= 4; i++) {
      const lane = MeshBuilder.CreateBox(`ind_lane_${districtId}_${i}`, { width: 3, height: 0.08, depth: 40 }, scene);
      lane.position = new Vector3(ox + i * 11, 0.04, oz + 6);
      lane.material = curbMat;
      pushPrimitive(scene, meshesOut, castShadow, lane);
    }
  }

  const count = districtId === 'downtown' ? 48
    : districtId === 'harbor' ? 40
      : districtId === 'campVance' ? 34
        : 28;
  const scatterR = districtId === 'downtown' ? 78 : 62;

  for (let i = 0; i < count; i++) {
    const seed = districtRand(districtId, i);
    const ring = 10 + districtRand(districtId, i, 1) * scatterR;
    const ang = seed * Math.PI * 2;
    let px = ox + Math.cos(ang) * ring;
    let pz = oz + Math.sin(ang) * ring;
    if (districtId === 'downtown') {
      px = ox + Math.round((px - ox) / 7) * 7;
      pz = oz + Math.round((pz - oz) / 7) * 7;
    }
    const isWreck = i % 9 === 0;
    if (isWreck) {
      const wrecks = DISTRICT_WRECKS[districtId] || WRECK_IDS;
      const wid = wrecks[Math.floor(seed * wrecks.length) % wrecks.length];
      if (tryPlace(scene, wid, px, pz, seed * 6.28 - 3.14, placed, castShadow)) continue;
    }
    const propId = pool[Math.floor(seed * pool.length) % pool.length];
    tryPlace(scene, propId, px, pz, seed * 5.5 - 2.75, placed, castShadow);
  }

  if (districtId === 'downtown' || districtId === 'harbor') {
    for (let i = -7; i <= 7; i++) {
      tryPlace(scene, 'prop_light_pole', ox + i * 10, oz + 20, 0, placed, castShadow);
      tryPlace(scene, 'prop_light_pole', ox + i * 10, oz - 18, Math.PI, placed, castShadow);
      if (i % 2 === 0) {
        tryPlace(scene, 'prop_jersey_barrier', ox + i * 8, oz + 3, 0.1, placed, castShadow);
        tryPlace(scene, 'prop_traffic_cone', ox + i * 6 + 2, oz - 5, 0, placed, castShadow);
      }
    }
  }

  if (districtId === 'campVance') {
    for (let i = -5; i <= 5; i++) {
      tryPlace(scene, 'prop_sandbag_wall', ox + i * 7, oz - 32, 0, placed, castShadow);
      tryPlace(scene, 'prop_barricade_wood', ox - 35, oz + i * 6, 1.57, placed, castShadow);
    }
  }

  for (const m of placed) meshesOut.push(m);
  for (const root of placed) {
    for (const child of root.getChildMeshes?.() || []) {
      castShadow?.(child);
      child.receiveShadows = true;
    }
  }

  if (['downtown', 'harbor', 'industrial', 'campVance'].includes(districtId)) {
    buildStreetCanyon(scene, districtId, ox, oz, mats, canyonLights, meshesOut, castShadow);
  }

  return placed;
}