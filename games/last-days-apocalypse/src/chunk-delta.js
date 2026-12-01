/**
 * Chunk-delta serialization — only persist mutations vs deterministic world seed (GDD §9.3).
 */

export function createWorldSeed(seed = 1) {
  return { seed, version: 1 };
}

/**
 * Build a compact delta from live gameplay mutations.
 */
export function buildChunkDelta({
  lootPiles = [],
  placedBuilds = [],
  vehicles = [],
  utilities = null,
  meta = null,
  player = null,
  phys = null,
  character = null,
  creationMemory = null,
  loadout = null,
  worldSeed = 1,
} = {}) {
  const takenLoot = lootPiles
    .filter((p) => p.taken)
    .map((p) => ({ x: round1(p.x), z: round1(p.z), defId: p.defId }));

  const builds = placedBuilds
    .filter((b) => b.hp > 0)
    .map((b) => ({
      defId: b.defId,
      x: round1(b.x),
      z: round1(b.z),
      hp: Math.round(b.hp),
      maxHp: Math.round(b.maxHp),
      yaw: b.mesh?.rotation?.y || 0,
    }));

  const vehicleDeltas = vehicles.map((v) => ({
    id: v.id,
    x: round1(v.x),
    z: round1(v.z),
    yaw: v.yaw,
    fuelL: +v.fuelL.toFixed(2),
    parts: v.parts,
    locked: v.locked,
    trunkIntact: v.trunkIntact,
  }));

  // Strip non-cloneable mesh refs from utilities
  let utilDelta = null;
  if (utilities) {
    utilDelta = {
      municipalPower: utilities.municipalPower,
      municipalWater: utilities.municipalWater,
      powerFailDay: utilities.powerFailDay,
      waterFailDay: utilities.waterFailDay,
      batteryWh: utilities.batteryWh,
      cisternMl: utilities.cisternMl,
      lastLog: utilities.lastLog,
      nodes: utilities.nodes.map((n) => ({
        id: n.id,
        kind: n.kind,
        x: n.x,
        z: n.z,
        on: n.on,
        watts: n.watts,
        fuelL: n.fuelL,
        fuelBurnLph: n.fuelBurnLph,
        noiseDb: n.noiseDb,
        baffled: n.baffled,
        wh: n.wh,
        whCap: n.whCap,
        ml: n.ml,
        mlCap: n.mlCap,
        filtered: n.filtered,
        label: n.label,
      })),
    };
  }

  return {
    format: 'lda-chunk-delta',
    version: 1,
    worldSeed,
    savedAt: Date.now(),
    player,
    phys,
    character,
    creationMemory,
    loadout,
    takenLoot,
    builds,
    vehicles: vehicleDeltas,
    utilities: utilDelta,
    meta,
  };
}

export function estimateDeltaBytes(delta) {
  return new Blob([JSON.stringify(delta)]).size;
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

/**
 * Apply taken-loot flags onto live piles (match by proximity + defId).
 */
export function applyLootDelta(lootPiles, takenLoot = []) {
  for (const t of takenLoot) {
    const pile = lootPiles.find(
      (p) => p.defId === t.defId && Math.hypot(p.x - t.x, p.z - t.z) < 1.5,
    );
    if (pile) {
      pile.taken = true;
      if (pile.mesh) pile.mesh.isVisible = false;
    }
  }
}
