/** Spatial 2D grid inventory + encumbrance — GDD §4 */

import { createGridContainer, createGridItem, CONTAINER_PRESETS } from './schemas.js';
import { defOf, itemDims } from './materials.js';

export function makeContainer(kind, containerId = kind) {
  const preset = CONTAINER_PRESETS[kind];
  if (!preset) throw new Error(`Unknown container ${kind}`);
  return createGridContainer({ containerId, ...preset, items: [] });
}

export function createPlayerLoadout() {
  return {
    pantsL: makeContainer('pantsL'),
    pantsR: makeContainer('pantsR'),
    chestRig: makeContainer('chestRig'),
    backpack: makeContainer('schoolPack', 'backpack'),
    craftBench: makeContainer('craftBench', 'craftBench'),
    handPrimary: null,
    handSecondary: null,
  };
}

export function itemFootprint(item) {
  const dims = itemDims(item.defId, item.rotated);
  return { w: item.width || dims.w, h: item.height || dims.h };
}

export function cellsOccupied(item) {
  const { w, h } = itemFootprint(item);
  const cells = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) cells.push(`${item.gridX + x},${item.gridY + y}`);
  }
  return cells;
}

export function canPlace(container, item, gridX, gridY, rotated = item.rotated) {
  const trial = { ...item, gridX, gridY, rotated };
  const dims = itemDims(item.defId, rotated);
  trial.width = dims.w;
  trial.height = dims.h;
  if (gridX < 0 || gridY < 0 || gridX + dims.w > container.cols || gridY + dims.h > container.rows) {
    return false;
  }
  const used = new Set();
  for (const other of container.items) {
    if (other.instanceId === item.instanceId) continue;
    for (const c of cellsOccupied(other)) used.add(c);
  }
  for (const c of cellsOccupied(trial)) {
    if (used.has(c)) return false;
  }
  const weight = effectiveWeight(container);
  const add = itemMass(trial) * (1 - (container.weightReductionPct || 0) / 100);
  if (weight - (container.items.find((i) => i.instanceId === item.instanceId) ? itemMass(item) * (1 - (container.weightReductionPct || 0) / 100) : 0) + add > container.maxWeightKg + 1e-6) {
    return false;
  }
  return true;
}

export function itemMass(item) {
  const def = defOf(item.defId);
  let w = item.baseWeightKg ?? def?.weightKg ?? 0.1;
  if (item.fluidMl) w += item.fluidMl.amount / 1000;
  return w * (item.stackCount || 1);
}

export function effectiveWeight(container) {
  const raw = container.items.reduce((s, i) => s + itemMass(i), 0);
  return raw * (1 - (container.weightReductionPct || 0) / 100);
}

export function totalCarryKg(loadout) {
  let total = 0;
  for (const key of ['pantsL', 'pantsR', 'chestRig', 'backpack']) {
    total += effectiveWeight(loadout[key]);
  }
  if (loadout.handPrimary) total += itemMass(loadout.handPrimary);
  if (loadout.handSecondary) total += itemMass(loadout.handSecondary);
  return total;
}

export function maxCarryKg(strengthLevel = 0) {
  return 12 + strengthLevel * 2.5;
}

export function encumbranceTier(loadout, strengthLevel = 0, packWeightMult = 1) {
  const max = maxCarryKg(strengthLevel) * (packWeightMult || 1);
  const pct = (totalCarryKg(loadout) / max) * 100;
  if (pct > 95) return { tier: 'overburdened', pct, walkMult: 0.45, sprintDb: 12, canSprint: false, canClimb: false, staminaMult: 2.2 };
  if (pct > 65) return { tier: 'heavy', pct, walkMult: 0.7, noiseDb: 8, canSprint: false, canClimb: true, staminaMult: 1.6 };
  if (pct > 30) return { tier: 'moderate', pct, walkMult: 0.95, noiseDb: 5, canSprint: true, sprintMult: 0.9, staminaMult: 1.25 };
  return { tier: 'light', pct, walkMult: 1, noiseDb: 0, canSprint: true, sprintMult: 1, staminaMult: 1 };
}

export function placeItem(container, defId, opts = {}) {
  const dims = itemDims(defId, opts.rotated);
  const item = createGridItem({
    defId,
    width: dims.w,
    height: dims.h,
    rotated: !!opts.rotated,
    baseWeightKg: defOf(defId)?.weightKg ?? 0.1,
    ...opts,
  });
  for (let y = 0; y < container.rows; y++) {
    for (let x = 0; x < container.cols; x++) {
      if (canPlace(container, item, x, y, item.rotated)) {
        item.gridX = x;
        item.gridY = y;
        container.items.push(item);
        return item;
      }
    }
  }
  return null;
}

export function removeItem(container, instanceId) {
  const idx = container.items.findIndex((i) => i.instanceId === instanceId);
  if (idx < 0) return null;
  return container.items.splice(idx, 1)[0];
}

/**
 * Freely move an item to an exact grid cell (same bag or another).
 * Returns the placed item, or null if the cell is invalid (item restored to origin).
 */
export function moveItemTo(fromContainer, item, toContainer, gridX, gridY, rotated = item.rotated) {
  if (!fromContainer || !toContainer || !item) return null;
  const held = removeItem(fromContainer, item.instanceId);
  if (!held) return null;
  const dims = itemDims(held.defId, rotated);
  held.rotated = !!rotated;
  held.width = dims.w;
  held.height = dims.h;
  if (!canPlace(toContainer, held, gridX, gridY, held.rotated)) {
    // Restore original pose
    fromContainer.items.push(item);
    return null;
  }
  held.gridX = gridX;
  held.gridY = gridY;
  toContainer.items.push(held);
  return held;
}

/** First free cell that fits, or null. */
export function findFirstCell(container, item, rotated = item.rotated) {
  const dims = itemDims(item.defId, rotated);
  const trial = { ...item, width: dims.w, height: dims.h, rotated };
  for (let y = 0; y < container.rows; y++) {
    for (let x = 0; x < container.cols; x++) {
      if (canPlace(container, trial, x, y, rotated)) return { x, y };
    }
  }
  return null;
}

export function rotateItem(item) {
  item.rotated = !item.rotated;
  const dims = itemDims(item.defId, item.rotated);
  item.width = dims.w;
  item.height = dims.h;
}

export function findFirstFitAcross(loadout, defId) {
  for (const key of ['pantsL', 'pantsR', 'chestRig', 'backpack']) {
    const placed = placeItem(loadout[key], defId);
    if (placed) return { containerKey: key, item: placed };
  }
  return null;
}
