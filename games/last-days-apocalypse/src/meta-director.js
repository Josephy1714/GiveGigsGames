/**
 * Virtualized Meta-Director — GDD §5.3
 * Far cells store aggregate archetype counts; migrate toward noise heat every 15 in-game minutes.
 * Active zombies within ACTIVE_RADIUS are full agents; beyond that they live in cell bags.
 */

import { ARCHETYPES } from './zombies.js';
import { CHUNK_SIZE } from './world.js';
import { zoneAt } from './zones.js';

export const ACTIVE_RADIUS = 120;
export const CELL = CHUNK_SIZE; // 64m

const ARCH_IDS = Object.keys(ARCHETYPES);

function emptyBag() {
  const bag = {};
  for (const id of ARCH_IDS) bag[id] = 0;
  return bag;
}

export function cellKey(cx, cz) {
  return `${cx},${cz}`;
}

export function worldToCell(x, z) {
  return { cx: Math.floor(x / CELL), cz: Math.floor(z / CELL) };
}

export function createMetaDirector(seed = 1) {
  const cells = new Map();
  const noiseHeat = new Map(); // cellKey → heat 0+
  let tickCounter = 0;

  function ensureCell(cx, cz) {
    const key = cellKey(cx, cz);
    if (cells.has(key)) return cells.get(key);
    const wx = cx * CELL + CELL / 2;
    const wz = cz * CELL + CELL / 2;
    const zone = zoneAt(wx, wz);
    const bag = emptyBag();
    // Seed population from zone density (aggregate, not meshes)
    const base = Math.round(zone.density * 6 + (Math.abs(Math.sin(cx * 12.1 + cz * 7.7 + seed)) * 5));
    for (let i = 0; i < base; i++) {
      const type = zone.archetypes[Math.floor(Math.abs(Math.sin(seed + i + cx + cz)) * zone.archetypes.length) % zone.archetypes.length];
      bag[type] = (bag[type] || 0) + 1;
    }
    const entry = { cx, cz, bag, key };
    cells.set(key, entry);
    return entry;
  }

  function addNoise(x, z, db) {
    const { cx, cz } = worldToCell(x, z);
    const key = cellKey(cx, cz);
    ensureCell(cx, cz);
    const add = Math.max(0, (db - 40) / 10);
    noiseHeat.set(key, (noiseHeat.get(key) || 0) + add);
    // Bleed to neighbors
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nk = cellKey(cx + dx, cz + dz);
      ensureCell(cx + dx, cz + dz);
      noiseHeat.set(nk, (noiseHeat.get(nk) || 0) + add * 0.35);
    }
  }

  /** Fluid-diffusion migration step (call every 15 in-game minutes). */
  function migrateStep() {
    tickCounter += 1;
    const deltas = new Map(); // key → bag delta

    const keys = [...cells.keys()];
    for (const key of keys) {
      const cell = cells.get(key);
      const heat = noiseHeat.get(key) || 0;
      // Decay heat
      if (heat > 0) noiseHeat.set(key, heat * 0.72);

      let bestN = null;
      let bestHeat = heat;
      const [cx, cz] = key.split(',').map(Number);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nk = cellKey(cx + dx, cz + dz);
        ensureCell(cx + dx, cz + dz);
        const h = noiseHeat.get(nk) || 0;
        if (h > bestHeat) {
          bestHeat = h;
          bestN = nk;
        }
      }
      if (!bestN || bestHeat <= heat + 0.4) continue;

      // Move ~15% of population toward hotter cell
      const moveBag = emptyBag();
      let moved = 0;
      for (const id of ARCH_IDS) {
        const n = cell.bag[id] || 0;
        const m = Math.floor(n * 0.15);
        if (m > 0) {
          moveBag[id] = m;
          cell.bag[id] = n - m;
          moved += m;
        }
      }
      if (!moved) continue;
      if (!deltas.has(bestN)) deltas.set(bestN, emptyBag());
      const d = deltas.get(bestN);
      for (const id of ARCH_IDS) d[id] += moveBag[id];
    }

    for (const [key, bag] of deltas) {
      const cell = ensureCell(...key.split(',').map(Number));
      for (const id of ARCH_IDS) cell.bag[id] = (cell.bag[id] || 0) + bag[id];
    }
  }

  /** Pull virtual zombies into active agents near the player (returns spawn requests). */
  function activateNear(px, pz, existingActive, maxActivate = 8) {
    const { cx, cz } = worldToCell(px, pz);
    const requests = [];
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) {
        const cell = ensureCell(cx + dx, cz + dz);
        const wx = cell.cx * CELL + CELL / 2;
        const wz = cell.cz * CELL + CELL / 2;
        if (Math.hypot(wx - px, wz - pz) > ACTIVE_RADIUS + 40) continue;
        for (const id of ARCH_IDS) {
          while ((cell.bag[id] || 0) > 0 && requests.length < maxActivate) {
            // Don't over-activate if many already present in cell
            const already = existingActive.filter((z) => {
              const c = worldToCell(z.x, z.z);
              return c.cx === cell.cx && c.cz === cell.cz && z.hp > 0 && z.archetypeId === id;
            }).length;
            if (already >= 3) break;
            cell.bag[id] -= 1;
            const jitterX = (Math.random() - 0.5) * CELL * 0.7;
            const jitterZ = (Math.random() - 0.5) * CELL * 0.7;
            requests.push({
              archetypeId: id,
              x: wx + jitterX,
              z: wz + jitterZ,
              fromCell: cell.key,
            });
          }
        }
      }
    }
    return requests;
  }

  /** When an active zombie dies far away or leaves radius, fold count back into cell. */
  function virtualize(zombie) {
    if (zombie.hp > 0) {
      const { cx, cz } = worldToCell(zombie.x, zombie.z);
      const cell = ensureCell(cx, cz);
      cell.bag[zombie.archetypeId] = (cell.bag[zombie.archetypeId] || 0) + 1;
    }
  }

  function populationSummary() {
    let total = 0;
    const byType = emptyBag();
    for (const cell of cells.values()) {
      for (const id of ARCH_IDS) {
        byType[id] += cell.bag[id] || 0;
        total += cell.bag[id] || 0;
      }
    }
    return { total, byType, cells: cells.size, tickCounter };
  }

  function serialize() {
    const out = {};
    for (const [k, v] of cells) out[k] = { ...v.bag };
    return { cells: out, noise: Object.fromEntries(noiseHeat), tickCounter };
  }

  function deserialize(data) {
    if (!data?.cells) return;
    cells.clear();
    for (const [k, bag] of Object.entries(data.cells)) {
      const [cx, cz] = k.split(',').map(Number);
      cells.set(k, { cx, cz, key: k, bag: { ...emptyBag(), ...bag } });
    }
    noiseHeat.clear();
    if (data.noise) {
      for (const [k, v] of Object.entries(data.noise)) noiseHeat.set(k, v);
    }
    tickCounter = data.tickCounter || 0;
  }

  // Prefill a ring so migration has something to chew on
  for (let cz = -8; cz <= 8; cz++) {
    for (let cx = -8; cx <= 8; cx++) ensureCell(cx, cz);
  }

  return {
    cells,
    noiseHeat,
    ensureCell,
    addNoise,
    migrateStep,
    activateNear,
    virtualize,
    populationSummary,
    serialize,
    deserialize,
  };
}
