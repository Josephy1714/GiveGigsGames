/**
 * Simple Apocalypse asset pack — procedural low-poly models for Last Days.
 */

import {
  APOCALYPSE_ASSETS,
  APOCALYPSE_BY_ID,
  APOCALYPSE_ASSET_COUNT,
  catalogSummary,
  assetsByPanel,
  assetsByCategory,
} from './catalog.js';
import { buildVehicle } from './vehicles.js';
import { buildResidential } from './buildings-res.js';
import { buildUrban } from './buildings-urban.js';
import { buildProp } from './props.js';
import { buildWreck } from './wrecks.js';

export {
  APOCALYPSE_ASSETS,
  APOCALYPSE_BY_ID,
  APOCALYPSE_ASSET_COUNT,
  catalogSummary,
  assetsByPanel,
  assetsByCategory,
};

/**
 * Build any catalog asset by id.
 * @returns {{ root, id, meshes, def }}
 */
export function buildAsset(scene, id, x = 0, z = 0, yaw = 0) {
  const def = APOCALYPSE_BY_ID[id];
  if (!def) throw new Error(`Unknown apocalypse asset: ${id}`);

  let built;
  switch (def.category) {
    case 'vehicle':
      built = buildVehicle(scene, id, x, z, yaw);
      break;
    case 'building_res':
      built = buildResidential(scene, id, x, z, yaw);
      break;
    case 'building_urban':
    case 'building_city':
      built = buildUrban(scene, id, x, z, yaw);
      break;
    case 'prop':
      built = buildProp(scene, id, x, z, yaw);
      break;
    case 'wreck':
      built = buildWreck(scene, id, x, z, yaw);
      break;
    default:
      throw new Error(`No factory for category ${def.category}`);
  }

  if (built?.root) {
    built.root.metadata = { ...(built.root.metadata || {}), apocId: id, apocName: def.name, apocCategory: def.category };
  }
  return { ...built, def };
}
