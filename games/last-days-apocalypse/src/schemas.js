/** Core data schemas from GDD §10.1 */

export const BODY_ZONES = [
  'head', 'neck', 'chest', 'abdomen',
  'lArm', 'rArm', 'lForearm', 'rForearm',
  'lThigh', 'rThigh', 'lLeg', 'rLeg',
];

export function createBodyZone(zoneId) {
  return {
    zoneId,
    skinIntegrity: 100,
    boneIntegrity: 100,
    bleedRateMlPerMin: 0,
    bacterialLoad: 0,
    bandageQuality: 0,
    tourniquetActiveMins: 0,
    splinted: false,
  };
}

export function createPhysiology() {
  const zones = {};
  for (const id of BODY_ZONES) zones[id] = createBodyZone(id);
  return {
    caloriesBalanceKcal: 2200,
    gastricFullnessPct: 55,
    proteinPct: 70,
    carbsPct: 70,
    lipidsPct: 70,
    hydrationPct: 85,
    electrolytesPct: 80,
    bloodVolumeMl: 5000,
    coreTempC: 37.0,
    staminaPct: 100,
    sleepPressureS: 25,
    circadianPhaseRad: 0,
    stressPct: 15,
    panicPct: 0,
    painScore: 0,
    bodyFatKg: 12,
    ashStrainInfection: { infected: false, stage: 0, suppressedUntilTick: 0 },
    zones,
  };
}

export function createGridItem(partial) {
  return {
    instanceId: partial.instanceId || crypto.randomUUID(),
    defId: partial.defId,
    gridX: partial.gridX ?? 0,
    gridY: partial.gridY ?? 0,
    width: partial.width ?? 1,
    height: partial.height ?? 1,
    rotated: partial.rotated ?? false,
    baseWeightKg: partial.baseWeightKg ?? 0.1,
    durabilityPct: partial.durabilityPct ?? 100,
    spoilageTicksRemaining: partial.spoilageTicksRemaining,
    fluidMl: partial.fluidMl,
    nestedContainerId: partial.nestedContainerId,
    stackCount: partial.stackCount ?? 1,
  };
}

export function createGridContainer({
  containerId,
  cols,
  rows,
  maxWeightKg,
  weightReductionPct = 0,
  accessDelayMs = 500,
  items = [],
}) {
  return { containerId, cols, rows, maxWeightKg, weightReductionPct, accessDelayMs, items };
}

export const CONTAINER_PRESETS = {
  pantsL: { cols: 2, rows: 2, maxWeightKg: 2, weightReductionPct: 0, accessDelayMs: 300 },
  pantsR: { cols: 2, rows: 2, maxWeightKg: 2, weightReductionPct: 0, accessDelayMs: 300 },
  chestRig: { cols: 4, rows: 2, maxWeightKg: 6, weightReductionPct: 20, accessDelayMs: 400 },
  schoolPack: { cols: 5, rows: 6, maxWeightKg: 14, weightReductionPct: 55, accessDelayMs: 1800 },
  alicePack: { cols: 8, rows: 10, maxWeightKg: 32, weightReductionPct: 75, accessDelayMs: 2600 },
  duffel: { cols: 6, rows: 4, maxWeightKg: 18, weightReductionPct: 30, accessDelayMs: 1200 },
  sedanTrunk: { cols: 12, rows: 8, maxWeightKg: 120, weightReductionPct: 100, accessDelayMs: 1000 },
  groundLoot: { cols: 4, rows: 4, maxWeightKg: 40, weightReductionPct: 0, accessDelayMs: 600 },
  craftBench: { cols: 6, rows: 4, maxWeightKg: 50, weightReductionPct: 0, accessDelayMs: 0 },
};
