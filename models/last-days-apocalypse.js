/**
 * Last Days: Apocalypse — Simple Apocalypse pack on /models/
 * Registers all catalog assets via Babylon→Three preview of the in-game builders.
 */

import { buildPreviewLda } from './babylon-preview-lda.js';
import {
  APOCALYPSE_ASSETS,
  APOCALYPSE_ASSET_COUNT,
  catalogSummary,
  buildAsset,
} from '../games/last-days-apocalypse/src/apocalypse/index.js';

const game = 'Last Days: Apocalypse';

const CATEGORY_MAP = {
  vehicle: 'Vehicles',
  building_res: 'Buildings',
  building_urban: 'Buildings',
  building_city: 'Buildings',
  prop: 'Props',
  wreck: 'Wrecks',
};

function meshesFromBuilt(built) {
  if (built?.meshes?.length) {
    return built.meshes.filter(Boolean);
  }
  if (built?.root?.getChildMeshes) {
    return built.root.getChildMeshes(false);
  }
  return [];
}

const models = APOCALYPSE_ASSETS.map((asset) => {
  const category = CATEGORY_MAP[asset.category] || 'Props';
  const panelTag = `panel-${asset.panel}`;
  return {
    id: `lda-${asset.id}`,
    name: asset.name,
    game,
    category,
    tags: [
      asset.id,
      asset.category,
      panelTag,
      'apocalypse',
      'simple-apocalypse',
      'last-days',
      'procedural',
    ],
    description: `Detailed procedural ${asset.category.replace(/_/g, ' ')} from the Simple Apocalypse pack (panel ${asset.panel}). In-game id: ${asset.id}.`,
    load: (THREE) => buildPreviewLda(THREE, (scene) => {
      const built = buildAsset(scene, asset.id, 0, 0, 0);
      const meshes = meshesFromBuilt(built);
      if (!meshes.length) throw new Error(`No meshes for ${asset.id}`);
      return meshes;
    }),
  };
});

export { models as lastDaysApocalypseModels, APOCALYPSE_ASSET_COUNT, catalogSummary };
