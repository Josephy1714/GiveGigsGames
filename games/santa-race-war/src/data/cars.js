/**
 * Santa Race War — Vehicles, 5-Track Upgrades, 12 Wraps, Wheels & Underglows.
 */

export const UPGRADE_PART_IDS = Object.freeze(['engine', 'tires', 'nitro', 'suspension', 'armor']);
export const MAX_UPGRADE_LEVEL = 5;

/**
 * 5 Upgrade tracks (Lv 1–5) with costs per step and multiplier curves.
 * Level 1 is stock (index 0). Upgrade costs[level] = cost to upgrade FROM level TO level + 1.
 */
export const UPGRADE_TRACKS = Object.freeze({
  engine: {
    id: 'engine',
    label: 'Cryo Engine',
    costs: [0, 220, 480, 880, 1450],
    topSpeedCurve: [1.0, 1.045, 1.09, 1.135, 1.18],
    accelCurve: [1.0, 1.06, 1.12, 1.19, 1.26],
  },
  tires: {
    id: 'tires',
    label: 'Ice-Grip Skids',
    costs: [0, 200, 440, 800, 1320],
    gripCurve: [1.0, 1.05, 1.10, 1.16, 1.22],
  },
  nitro: {
    id: 'nitro',
    label: 'Aurora Nitro',
    costs: [0, 190, 420, 760, 1280],
    nitroCapacityCurve: [1.0, 1.08, 1.16, 1.25, 1.35],
    nitroPowerCurve: [1.0, 1.04, 1.08, 1.12, 1.16],
  },
  suspension: {
    id: 'suspension',
    label: 'Torsion Skis',
    costs: [0, 180, 400, 720, 1200],
    stiffnessCurve: [1.0, 1.06, 1.12, 1.18, 1.24],
    dampingCurve: [1.0, 1.05, 1.10, 1.15, 1.20],
    handlingCurve: [1.0, 1.03, 1.06, 1.10, 1.14],
  },
  armor: {
    id: 'armor',
    label: 'Tungsten Bumper',
    costs: [0, 210, 460, 820, 1360],
    armorCurve: [1.0, 1.10, 1.20, 1.32, 1.45],
    massCurve: [1.0, 1.015, 1.03, 1.045, 1.06],
  },
});

/**
 * 6 Playable Holiday Combat Sleigh-Racers.
 * @type {ReadonlyArray<object>}
 */
export const CARS = Object.freeze([
  {
    id: 'sleigh-runner-90',
    name: 'Sleigh Runner 90',
    price: 0,
    defaultWrap: 'candy-crimson',
    visualArchetype: 'classic-sleigh',
    tagline: 'Balanced North Pole workhorse with forgiving drifts.',
    chassis: { width: 2.04, height: 0.78, length: 4.18 },
    mass: 1080,
    suspension: { restLength: 0.44, stiffness: 32000, damping: 4200, maxTravel: 0.28 },
    topSpeedMps: 40,
    accelForce: 12800,
    gripMult: 1.02,
    nitroCapacity: 100,
    armorRating: 1.0,
  },
  {
    id: 'tinsel-turbo-s',
    name: 'Tinsel Turbo S',
    price: 700,
    defaultWrap: 'evergreen-tactical',
    visualArchetype: 'turbo-coupe',
    tagline: 'Featherweight twin-spool drift specialist built for hairpins.',
    chassis: { width: 1.98, height: 0.72, length: 4.08 },
    mass: 960,
    suspension: { restLength: 0.40, stiffness: 34500, damping: 4400, maxTravel: 0.26 },
    topSpeedMps: 42.5,
    accelForce: 13400,
    gripMult: 1.09,
    nitroCapacity: 108,
    armorRating: 0.94,
  },
  {
    id: 'krampus-gt',
    name: 'Krampus GT',
    price: 1700,
    defaultWrap: 'krampus-obsidian',
    visualArchetype: 'brawler-gt',
    tagline: 'Heavy ironclad battle bruiser that dominates Heavy Rams.',
    chassis: { width: 2.22, height: 0.90, length: 4.46 },
    mass: 1380,
    suspension: { restLength: 0.48, stiffness: 39000, damping: 5100, maxTravel: 0.30 },
    topSpeedMps: 44,
    accelForce: 15800,
    gripMult: 1.0,
    nitroCapacity: 112,
    armorRating: 1.38,
  },
  {
    id: 'polar-prototype',
    name: 'Polar Prototype',
    price: 3400,
    defaultWrap: 'glacier-cobalt',
    visualArchetype: 'aero-prototype',
    tagline: 'Active-wing ice racer with razor-sharp downforce grip.',
    chassis: { width: 2.08, height: 0.68, length: 4.52 },
    mass: 1040,
    suspension: { restLength: 0.38, stiffness: 38000, damping: 4700, maxTravel: 0.24 },
    topSpeedMps: 47,
    accelForce: 15200,
    gripMult: 1.15,
    nitroCapacity: 120,
    armorRating: 1.08,
  },
  {
    id: 'blizzard-v12',
    name: 'Blizzard V12',
    price: 5200,
    defaultWrap: 'blizzard-pearl',
    visualArchetype: 'hyper-v12',
    tagline: 'Twelve-cylinder snowstorm missile with blistering top end.',
    chassis: { width: 2.14, height: 0.74, length: 4.62 },
    mass: 1180,
    suspension: { restLength: 0.41, stiffness: 40500, damping: 5000, maxTravel: 0.25 },
    topSpeedMps: 50.5,
    accelForce: 17200,
    gripMult: 1.11,
    nitroCapacity: 130,
    armorRating: 1.22,
  },
  {
    id: 'north-star-x',
    name: 'North Star X',
    price: 7800,
    defaultWrap: 'starlight-prism',
    visualArchetype: 'cosmic-x',
    tagline: 'Experimental aurora-reactor hyper-sleigh. Apex North Pole tech.',
    chassis: { width: 2.12, height: 0.70, length: 4.68 },
    mass: 1110,
    suspension: { restLength: 0.40, stiffness: 42000, damping: 5200, maxTravel: 0.26 },
    topSpeedMps: 53.5,
    accelForce: 18400,
    gripMult: 1.18,
    nitroCapacity: 145,
    armorRating: 1.32,
  },
]);

/**
 * 12 Vehicle Paint Wraps.
 */
export const CAR_WRAPS = Object.freeze([
  { id: 'candy-crimson', name: 'Candy Crimson', primary: '#d91f2a', secondary: '#f8fafc', accent: '#fbbf24', metallic: 0.55, roughness: 0.26, price: 0 },
  { id: 'frosted-mint', name: 'Frosted Mint', primary: '#10b981', secondary: '#ecfdf5', accent: '#38bdf8', metallic: 0.48, roughness: 0.28, price: 0 },
  { id: 'glacier-cobalt', name: 'Glacier Cobalt', primary: '#1d4ed8', secondary: '#e0f2fe', accent: '#22d3ee', metallic: 0.65, roughness: 0.22, price: 150 },
  { id: 'aurora-violet', name: 'Aurora Violet', primary: '#7c3aed', secondary: '#1e1b4b', accent: '#34d399', metallic: 0.72, roughness: 0.20, price: 220 },
  { id: 'krampus-obsidian', name: 'Krampus Obsidian', primary: '#111827', secondary: '#991b1b', accent: '#f97316', metallic: 0.40, roughness: 0.35, price: 280 },
  { id: 'gilded-sleigh', name: 'Gilded Sleigh', primary: '#d97706', secondary: '#7f1d1d', accent: '#fef08a', metallic: 0.85, roughness: 0.18, price: 360 },
  { id: 'gingerbread-rally', name: 'Gingerbread Rally', primary: '#92400e', secondary: '#fef3c7', accent: '#ef4444', metallic: 0.22, roughness: 0.42, price: 180 },
  { id: 'blizzard-pearl', name: 'Blizzard Pearl', primary: '#f1f5f9', secondary: '#64748b', accent: '#0ea5e9', metallic: 0.62, roughness: 0.19, price: 260 },
  { id: 'peppermint-stripes', name: 'Peppermint Stripes', primary: '#e11d48', secondary: '#ffffff', accent: '#fda4af', metallic: 0.45, roughness: 0.25, price: 240 },
  { id: 'evergreen-tactical', name: 'Evergreen Tactical', primary: '#065f46', secondary: '#1f2937', accent: '#f59e0b', metallic: 0.35, roughness: 0.44, price: 300 },
  { id: 'polar-chrome', name: 'Polar Chrome', primary: '#cbd5e1', secondary: '#0f172a', accent: '#38bdf8', metallic: 0.94, roughness: 0.12, price: 450 },
  { id: 'starlight-prism', name: 'Starlight Prism', primary: '#0ea5e9', secondary: '#ec4899', accent: '#fde047', metallic: 0.88, roughness: 0.15, price: 550 },
]);

export const WHEEL_STYLES = Object.freeze([
  { id: 'alloy-star', name: 'Alloy Star', rimColor: '#e2e8f0', tireColor: '#1e293b', glowColor: null, price: 0 },
  { id: 'candy-turbofan', name: 'Candy Turbofan', rimColor: '#ef4444', tireColor: '#111827', glowColor: '#fca5a5', price: 180 },
  { id: 'gold-spoke', name: 'Gold Spoke', rimColor: '#fbbf24', tireColor: '#18181b', glowColor: null, price: 260 },
  { id: 'cryo-blade', name: 'Cryo Blade', rimColor: '#38bdf8', tireColor: '#0f172a', glowColor: '#22d3ee', price: 340 },
  { id: 'krampus-claw', name: 'Krampus Claw', rimColor: '#374151', tireColor: '#09090b', glowColor: '#f97316', price: 420 },
]);

export const UNDERGLOW_STYLES = Object.freeze([
  { id: 'none', name: 'No Underglow', color: '#000000', intensity: 0, price: 0 },
  { id: 'frost-cyan', name: 'Frost Cyan', color: '#38bdf8', intensity: 0.85, price: 0 },
  { id: 'santa-crimson', name: 'Santa Crimson', color: '#ef4444', intensity: 0.9, price: 160 },
  { id: 'elf-emerald', name: 'Elf Emerald', color: '#10b981', intensity: 0.9, price: 160 },
  { id: 'aurora-magenta', name: 'Aurora Magenta', color: '#d946ef', intensity: 1.0, price: 260 },
  { id: 'north-gold', name: 'North Star Gold', color: '#facc15', intensity: 1.0, price: 320 },
]);

export function getCarById(carId) {
  return CARS.find((c) => c.id === carId) || CARS[0];
}

export function getWrapById(wrapId) {
  return CAR_WRAPS.find((w) => w.id === wrapId) || CAR_WRAPS[0];
}

export function getWheelById(wheelId) {
  return WHEEL_STYLES.find((w) => w.id === wheelId) || WHEEL_STYLES[0];
}

export function getUnderglowById(underglowId) {
  return UNDERGLOW_STYLES.find((u) => u.id === underglowId) || UNDERGLOW_STYLES[0];
}

/**
 * Get coin cost to upgrade `part` from `currentLevel` to `currentLevel + 1`.
 * Returns null if already at MAX_UPGRADE_LEVEL.
 */
export function getUpgradeCost(part, currentLevel = 1) {
  const track = UPGRADE_TRACKS[part];
  const lvl = Math.floor(Number(currentLevel) || 0);
  if (!track || lvl >= MAX_UPGRADE_LEVEL || lvl < 1) return null;
  return track.costs[lvl] ?? null;
}

function clampLevel(lvl) {
  const n = Math.floor(Number(lvl) || 1);
  return n < 1 ? 1 : n > MAX_UPGRADE_LEVEL ? MAX_UPGRADE_LEVEL : n;
}

/**
 * Compute full physics + display specs for a car given upgrade levels (Lv 1–5).
 * @param {string} carId
 * @param {Partial<Record<'engine'|'tires'|'nitro'|'suspension'|'armor', number>>} [upgrades]
 */
export function getComputedCarSpecs(carId, upgrades = {}) {
  const base = getCarById(carId);
  const levels = {
    engine: clampLevel(upgrades.engine),
    tires: clampLevel(upgrades.tires),
    nitro: clampLevel(upgrades.nitro),
    suspension: clampLevel(upgrades.suspension),
    armor: clampLevel(upgrades.armor),
  };

  const engIdx = levels.engine - 1;
  const tirIdx = levels.tires - 1;
  const nitIdx = levels.nitro - 1;
  const susIdx = levels.suspension - 1;
  const armIdx = levels.armor - 1;

  const topSpeedMps = +(base.topSpeedMps * UPGRADE_TRACKS.engine.topSpeedCurve[engIdx]).toFixed(2);
  const accelForce = Math.round(base.accelForce * UPGRADE_TRACKS.engine.accelCurve[engIdx]);
  const gripMult = +(
    base.gripMult *
    UPGRADE_TRACKS.tires.gripCurve[tirIdx] *
    UPGRADE_TRACKS.suspension.handlingCurve[susIdx]
  ).toFixed(3);
  const nitroCapacity = Math.round(
    base.nitroCapacity * UPGRADE_TRACKS.nitro.nitroCapacityCurve[nitIdx],
  );
  const nitroPowerMult = UPGRADE_TRACKS.nitro.nitroPowerCurve[nitIdx];
  const armorRating = +(base.armorRating * UPGRADE_TRACKS.armor.armorCurve[armIdx]).toFixed(3);
  const mass = Math.round(base.mass * UPGRADE_TRACKS.armor.massCurve[armIdx]);

  const suspension = {
    restLength: base.suspension.restLength,
    maxTravel: base.suspension.maxTravel,
    stiffness: Math.round(base.suspension.stiffness * UPGRADE_TRACKS.suspension.stiffnessCurve[susIdx]),
    damping: Math.round(base.suspension.damping * UPGRADE_TRACKS.suspension.dampingCurve[susIdx]),
  };

  const clampRating = (v) => Math.max(0, Math.min(100, Math.round(v)));
  const nitroScore = nitroCapacity * nitroPowerMult;
  const ratings = {
    speed: clampRating(((topSpeedMps - 34) / 30) * 100),
    accel: clampRating(((accelForce - 10000) / 14000) * 100),
    handling: clampRating(((gripMult - 0.85) / 0.80) * 100),
    nitro: clampRating(((nitroScore - 80) / 150) * 100),
    armor: clampRating(((armorRating - 0.75) / 1.3) * 100),
  };

  return {
    id: base.id,
    name: base.name,
    price: base.price,
    defaultWrap: base.defaultWrap || 'candy-crimson',
    visualArchetype: base.visualArchetype,
    chassis: { ...base.chassis },
    mass,
    suspension,
    topSpeedMps,
    topSpeedKmh: Math.round(topSpeedMps * 3.6),
    accelForce,
    gripMult,
    nitroCapacity,
    nitroPowerMult,
    armorRating,
    upgradeLevels: levels,
    ratings,
  };
}
