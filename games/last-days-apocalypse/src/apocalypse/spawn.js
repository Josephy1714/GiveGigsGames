/**
 * Places every Simple Apocalypse catalog asset into New Haven Valley:
 * 1) Full showcase yard (all 220) east of Oakridge
 * 2) Thematic district clusters when landmarks stream in
 */

import { Color3, MeshBuilder, StandardMaterial, Vector3 } from '../../vendor/babylon-lda.js';
import { APOCALYPSE_ASSETS, APOCALYPSE_ASSET_COUNT, assetsByPanel, buildAsset } from './index.js';
import { solidMat, rgb } from './helpers.js';
import { sampleElevation } from '../env-terrain.js';

/** Showcase yard origin — walk east/southeast from the starter house. */
export const SHOWCASE_ORIGIN = { x: 90, z: -40 };

const PANEL_ROW_GAP = {
  1: 11,
  2: 16,
  3: 5.5,
  4: 14,
  5: 22,
  6: 20,
};

const PANEL_COL_GAP = {
  1: 10,
  2: 14,
  3: 5,
  4: 12,
  5: 24,
  6: 22,
};

const PANEL_COLS = {
  1: 7,
  2: 6,
  3: 12,
  4: 7,
  5: 5,
  6: 6,
};

function makeLabelMat(scene) {
  const m = new StandardMaterial('apoc_yard_mat', scene);
  m.diffuseColor = new Color3(0.35, 0.38, 0.32);
  m.specularColor = new Color3(0.02, 0.02, 0.02);
  return m;
}

function placePad(scene, x, z, w, d, mat) {
  const pad = MeshBuilder.CreateBox('apoc_pad', { width: w, height: 0.06, depth: d }, scene);
  const gy = sampleElevation(x, z);
  pad.position = new Vector3(x, gy + 0.03, z);
  pad.material = mat;
  return pad;
}

/**
 * Spawn the complete catalog in a walkable yard.
 * @returns {Promise<{ roots: object[], count: number, origin: {x,z} }>}
 */
export async function spawnApocalypseShowcase(scene) {
  const roots = [];
  const pads = [];
  const padMat = makeLabelMat(scene);
  const ox = SHOWCASE_ORIGIN.x;
  const oz = SHOWCASE_ORIGIN.z;

  // Let the title screen render before building this large optional showcase.
  await new Promise((resolve) => requestAnimationFrame(resolve));
  let builtSinceYield = 0;

  // Yard marker block
  const marker = MeshBuilder.CreateBox('apoc_yard_marker', { width: 2, height: 4, depth: 2 }, scene);
  const mkY = sampleElevation(ox - 8, oz);
  marker.position = new Vector3(ox - 8, mkY + 2, oz);
  marker.material = solidMat(scene, 'yard_mk', ...rgb('#c45c26'));
  pads.push(marker);

  let rowBaseZ = oz;
  for (let panel = 1; panel <= 6; panel++) {
    const items = assetsByPanel(panel);
    const cols = PANEL_COLS[panel];
    const cg = PANEL_COL_GAP[panel];
    const rg = PANEL_ROW_GAP[panel];
    const rows = Math.ceil(items.length / cols);

    for (let i = 0; i < items.length; i++) {
      const def = items[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = ox + col * cg;
      const z = rowBaseZ + row * rg;
      const yaw = (i % 5) * 0.15 - 0.3;
      try {
        const built = buildAsset(scene, def.id, x, z, yaw);
        if (built?.root) roots.push(built);
        const [fw, fd] = def.footprint;
        pads.push(placePad(scene, x, z, Math.max(fw, 2) + 0.6, Math.max(fd, 2) + 0.6, padMat));
      } catch (err) {
        console.warn(`[apocalypse] failed to build ${def.id}:`, err);
      }

      // Yield regularly so input, navigation, and rendering remain responsive.
      if (++builtSinceYield >= 1) {
        builtSinceYield = 0;
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    }
    rowBaseZ += rows * rg + 18;
  }

  if (roots.length !== APOCALYPSE_ASSET_COUNT) {
    console.warn(`[apocalypse] showcase built ${roots.length}/${APOCALYPSE_ASSET_COUNT}`);
  } else {
    console.info(`[apocalypse] showcase ready: ${roots.length} models`);
  }

  return { roots, pads, count: roots.length, origin: { ...SHOWCASE_ORIGIN } };
}

/** District flavor placements (extra copies — catalog already fully shown in yard). */
const DISTRICT_PLACEMENTS = {
  oakridge: [
    { id: 'prop_mailbox', x: 6, z: 4, yaw: 0.1 },
    { id: 'prop_trash_can', x: -5, z: 5, yaw: 0.4 },
    { id: 'prop_crate_wood', x: 4, z: -6, yaw: 0.2 },
    { id: 'prop_fence_wood', x: 12, z: -6, yaw: 1.57 },
    { id: 'prop_fence_wood', x: 12, z: -2, yaw: 1.57 },
    { id: 'prop_light_pole', x: 16, z: 8, yaw: 0 },
    { id: 'prop_stop_sign', x: -14, z: 12, yaw: 0.2 },
    { id: 'prop_wood_debris', x: 8, z: 12, yaw: 0.5 },
    { id: 'prop_concrete_rubble', x: -10, z: -14, yaw: 0.1 },
    { id: 'wreck_car_burnt_a', x: 14, z: 10, yaw: 0.9 },
    { id: 'wreck_car_rust_a', x: 20, z: 6, yaw: -0.3 },
    { id: 'veh_pickup_blue', x: 10, z: 14, yaw: -0.5 },
    { id: 'prop_dumpster', x: -8, z: -8, yaw: 0.3 },
    { id: 'prop_jersey_barrier', x: -18, z: 6, yaw: 0.4 },
    { id: 'prop_tire_stack', x: 22, z: -10, yaw: 0 },
    { id: 'prop_parking_meter', x: 5, z: 18, yaw: 0 },
    { id: 'veh_police', x: 35, z: 15, yaw: 0.4 },
    { id: 'veh_ambulance', x: -40, z: 25, yaw: 1.1 },
    { id: 'bld_house_b', x: -30, z: -45, yaw: 0 },
    { id: 'bld_shop_donut', x: 55, z: 35, yaw: 0.2 },
    { id: 'prop_vending', x: 42, z: 20, yaw: 0 },
    { id: 'prop_bench', x: 38, z: 12, yaw: 0.3 },
    { id: 'wreck_car_burnt_a', x: 60, z: 10, yaw: 0.7 },
    { id: 'prop_traffic_cone', x: -6, z: 16, yaw: 0 },
    { id: 'prop_traffic_cone', x: -4, z: 16, yaw: 0.2 },
  ],
  downtown: [
    { id: 'city_skyscraper_a', x: -40, z: 40, yaw: 0 },
    { id: 'city_hospital', x: 55, z: -30, yaw: 0.1 },
    { id: 'city_police', x: -50, z: -25, yaw: 0 },
    { id: 'city_fire', x: 40, z: 50, yaw: 0 },
    { id: 'city_gas_station', x: 70, z: 10, yaw: -0.2 },
    { id: 'city_fountain', x: 5, z: 5, yaw: 0 },
    { id: 'urb_parking_lot', x: -60, z: 20, yaw: 0 },
    { id: 'veh_sedan_black', x: 20, z: -40, yaw: 1.2 },
    { id: 'veh_sedan_grey', x: 26, z: -42, yaw: 1.1 },
    { id: 'veh_sedan_blue', x: 32, z: -38, yaw: 0.8 },
    { id: 'wreck_bus_burnt', x: -20, z: 60, yaw: 0.3 },
    { id: 'wreck_car_burnt_a', x: -35, z: 12, yaw: 0.5 },
    { id: 'wreck_car_rust_a', x: 48, z: -8, yaw: -0.3 },
    { id: 'prop_vending', x: 12, z: 8, yaw: 0 },
    { id: 'prop_billboard', x: 80, z: -10, yaw: 0.5 },
    { id: 'prop_light_pole', x: -15, z: 22, yaw: 0 },
    { id: 'prop_light_pole', x: 18, z: 22, yaw: 0 },
    { id: 'prop_light_pole', x: -15, z: -18, yaw: 0 },
    { id: 'prop_dumpster', x: -8, z: 15, yaw: 0.2 },
    { id: 'prop_dumpster', x: 22, z: -12, yaw: 0.4 },
    { id: 'prop_jersey_barrier', x: -28, z: 5, yaw: 0.5 },
    { id: 'prop_jersey_barrier', x: 35, z: 18, yaw: -0.2 },
    { id: 'prop_parking_meter', x: 8, z: 24, yaw: 0 },
    { id: 'prop_parking_meter', x: 14, z: 24, yaw: 0 },
    { id: 'prop_shopping_cart', x: -12, z: -8, yaw: 0.6 },
    { id: 'prop_traffic_cone', x: 5, z: -28, yaw: 0 },
    { id: 'prop_traffic_cone', x: 7, z: -28, yaw: 0.1 },
    { id: 'prop_fire_hydrant', x: -5, z: 18, yaw: 0 },
    { id: 'prop_bench', x: -2, z: 10, yaw: 0.3 },
    { id: 'prop_payphone', x: 28, z: 12, yaw: 1.2 },
    { id: 'prop_atm', x: -42, z: -5, yaw: 0 },
    { id: 'prop_road_blocker', x: 60, z: 25, yaw: 0.4 },
    { id: 'prop_concrete_rubble', x: -55, z: 35, yaw: 0 },
    { id: 'bld_shop_donut', x: 38, z: -22, yaw: 0.2 },
    { id: 'prop_crate_wood', x: -18, z: -28, yaw: 0.3 },
  ],
  harbor: [
    { id: 'prop_container_blue', x: 20, z: 10, yaw: 0 },
    { id: 'prop_container_red', x: 24, z: 10, yaw: 0 },
    { id: 'prop_container_yellow', x: 28, z: 10, yaw: 0 },
    { id: 'prop_container_green', x: 32, z: 10, yaw: 0 },
    { id: 'prop_container_blue', x: 36, z: 14, yaw: 0 },
    { id: 'prop_container_red', x: 16, z: 14, yaw: 0 },
    { id: 'veh_tanker', x: -15, z: 25, yaw: 0.4 },
    { id: 'veh_cargo_van', x: 10, z: -20, yaw: -0.6 },
    { id: 'wreck_airliner_nose', x: 80, z: 40, yaw: 0.2 },
    { id: 'wreck_airliner_tail', x: 100, z: 55, yaw: 0.35 },
    { id: 'wreck_dirt_mound', x: 90, z: 48, yaw: 0 },
    { id: 'city_lighthouse', x: 60, z: -40, yaw: 0 },
    { id: 'prop_fuel_tank_ground', x: -25, z: 5, yaw: 0.5 },
    { id: 'prop_light_pole', x: -8, z: 35, yaw: 0 },
    { id: 'prop_light_pole', x: 12, z: 35, yaw: 0 },
    { id: 'prop_jersey_barrier', x: 45, z: 8, yaw: 0.3 },
    { id: 'prop_traffic_cone', x: 50, z: 5, yaw: 0 },
    { id: 'prop_traffic_cone', x: 52, z: 6, yaw: 0.2 },
    { id: 'wreck_car_burnt_a', x: -22, z: -12, yaw: 0.7 },
    { id: 'prop_pallet', x: -35, z: 18, yaw: 0.5 },
    { id: 'prop_barrel_toxic', x: -30, z: 22, yaw: 0 },
    { id: 'prop_chain_gate', x: 5, z: 42, yaw: 1.57 },
    { id: 'prop_pipe_stack', x: 55, z: -25, yaw: 0 },
    { id: 'prop_toolbox', x: 8, z: 28, yaw: 0.4 },
    { id: 'prop_tire_stack', x: -18, z: 8, yaw: 0 },
    { id: 'prop_generator_box', x: -40, z: -8, yaw: 0.2 },
  ],
  farmland: [
    { id: 'veh_log_truck', x: 30, z: 20, yaw: 0.3 },
    { id: 'veh_pickup_rusty', x: -20, z: 15, yaw: -0.4 },
    { id: 'veh_rv', x: 40, z: -25, yaw: 1.0 },
    { id: 'urb_silo_a', x: -35, z: -10, yaw: 0 },
    { id: 'urb_silo_b', x: -28, z: -10, yaw: 0 },
    { id: 'prop_wheelbarrow', x: 10, z: 5, yaw: 0.8 },
    { id: 'prop_crate_wood', x: 12, z: 6, yaw: 0 },
    { id: 'bld_food_trailer', x: 50, z: 10, yaw: 0.2 },
    { id: 'city_cabin', x: -50, z: 30, yaw: 0.1 },
  ],
  campVance: [
    { id: 'veh_tank', x: 25, z: 20, yaw: 0.5 },
    { id: 'veh_apc', x: 35, z: 15, yaw: 0.4 },
    { id: 'wreck_humvee_b', x: 15, z: 25, yaw: 0 },
    { id: 'veh_monster', x: -20, z: 10, yaw: -0.3 },
    { id: 'veh_armored_bus', x: -35, z: 20, yaw: 0.6 },
    { id: 'prop_sandbags', x: 5, z: 5, yaw: 0 },
    { id: 'prop_sandbag_wall', x: 8, z: 5, yaw: 0.2 },
    { id: 'prop_watchtower_small', x: 40, z: -15, yaw: 0 },
    { id: 'prop_tent_camp', x: -10, z: -20, yaw: 0.4 },
    { id: 'prop_supply_drop', x: 0, z: 15, yaw: 0 },
    { id: 'wreck_humvee_a', x: 50, z: 30, yaw: 1.2 },
    { id: 'city_tent_a', x: -15, z: -25, yaw: 0 },
    { id: 'city_tent_b', x: -12, z: -28, yaw: 0.3 },
  ],
  pinecrest: [
    { id: 'veh_buggy_cage_black', x: 20, z: 10, yaw: 0.7 },
    { id: 'veh_buggy_white', x: 25, z: 12, yaw: 0.5 },
    { id: 'bld_church', x: -25, z: 15, yaw: 0 },
    { id: 'prop_tombstone_a', x: -30, z: 20, yaw: 0 },
    { id: 'prop_tombstone_b', x: -28, z: 22, yaw: 0.1 },
    { id: 'prop_coffin', x: -32, z: 18, yaw: 0.4 },
    { id: 'prop_swing_set', x: 15, z: -20, yaw: 0 },
    { id: 'prop_slide', x: 18, z: -22, yaw: 0.2 },
    { id: 'wreck_helicopter', x: 45, z: -30, yaw: 0.8 },
    { id: 'wreck_light_plane', x: 55, z: -40, yaw: -0.4 },
  ],
};

/**
 * Place thematic copies around a landmark origin. Safe to call once per district.
 */
export function spawnDistrictApocalypse(scene, districtId, ox, oz) {
  const list = DISTRICT_PLACEMENTS[districtId];
  if (!list) return [];
  const placed = [];
  for (const p of list) {
    if (!APOCALYPSE_ASSETS.find((a) => a.id === p.id)) continue;
    try {
      const built = buildAsset(scene, p.id, ox + p.x, oz + p.z, p.yaw || 0);
      if (built?.root) placed.push(built);
    } catch (err) {
      console.warn(`[apocalypse] district ${districtId} skip ${p.id}:`, err.message || err);
    }
  }
  return placed;
}

export function apocalypseSpawnSummary() {
  return {
    catalogCount: APOCALYPSE_ASSET_COUNT,
    showcaseOrigin: SHOWCASE_ORIGIN,
    districts: Object.keys(DISTRICT_PLACEMENTS),
  };
}
