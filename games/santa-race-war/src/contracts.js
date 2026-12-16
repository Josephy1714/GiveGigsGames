/**
 * Santa Race War — Frozen Phase-0 Shared Contracts
 * All Wave 1–3 modules import enums, constants, and factory shapes from here.
 */

export const GAME_SLUG = 'santa-race-war';
export const SAVE_KEY = 'santa-race-war:save:v1';
export const GHOSTS_KEY = 'santa-race-war:ghosts:v1';

export const FIXED_DT = 1 / 60;
export const MAX_FRAME_DT = 0.05;
export const MAX_SUBSTEPS = 3;

export const GAME_STATES = Object.freeze({
  LOADING: 'loading',
  MENU: 'menu',
  GARAGE: 'garage',
  COUNTDOWN: 'countdown',
  PLAYING: 'playing',
  PAUSED: 'paused',
  RESULTS: 'results',
});

export const MODE_IDS = Object.freeze({
  GRAND_PRIX: 'grand-prix',
  TIME_TRIAL: 'time-trial',
  KNOCKOUT: 'knockout',
  ENDLESS: 'endless',
  FREE_ROAM: 'free-roam',
  ORNAMENT_WAR: 'ornament-war',
  PRESENT_RUSH: 'present-rush',
  STAR_CROWN: 'star-crown',
  BLIZZARD_DERBY: 'blizzard-derby',
});

export const SURFACE_IDS = Object.freeze({
  ASPHALT: 'asphalt',
  SNOW_DUSTED: 'snow_dusted',
  BLACK_ICE: 'black_ice',
  BRIDGE_TIMBER: 'bridge_timber',
  RUMBLE_CURB: 'rumble_curb',
  DEEP_SNOW_OFFROAD: 'deep_snow_offroad',
});

export const FACTION_IDS = Object.freeze({
  ELVES: 'elves',
  SANTAS: 'santas',
  YETIS: 'yetis',
  NUTCRACKERS: 'nutcrackers',
});

export const ROLE_IDS = Object.freeze({
  STRIKER: 'striker',
  BRUISER: 'bruiser',
  SCOUT: 'scout',
  TINKERER: 'tinkerer',
});

export const ITEM_IDS = Object.freeze({
  ZIPPER_ROCKET: 'zipper_rocket',
  CANDY_CANE_MISSILE: 'candy_cane_missile',
  EGGNOG_SLICK: 'eggnog_slick',
  ORNAMENT_SHIELD: 'ornament_shield',
  SLEIGH_MAGNET: 'sleigh_magnet',
  NORTH_STAR_RUSH: 'north_star_rush',
  REINDEER_DASH: 'reindeer_dash',
  FREEZE_RAY: 'freeze_ray',
  BLIZZARD_TWISTER: 'blizzard_twister',
  SNOWBALL_QUAKE: 'snowball_quake',
  EMP_AURORA: 'emp_aurora',
  HYPER_SHUNT: 'hyper_shunt',
});

export const DRIFT_TIERS = Object.freeze({
  NONE: 0,
  BLUE: 1,
  ORANGE: 2,
  MAGENTA: 3,
});

export const QUALITY_PRESETS = Object.freeze({
  low: { dprCap: 1.0, shadowSize: 0, glow: false, snowCount: 240, maxDrawCalls: 90 },
  medium: { dprCap: 1.5, shadowSize: 512, glow: true, snowCount: 520, maxDrawCalls: 110 },
  high: { dprCap: 1.75, shadowSize: 1024, glow: true, snowCount: 900, maxDrawCalls: 110 },
});

/**
 * @returns {{ throttle: number, brake: number, steer: number, drift: boolean, nitro: boolean, stunt: boolean, itemPress: boolean, itemHold: boolean, itemDown: boolean, rearView: boolean, cameraToggle: boolean, reset: boolean }}
 */
export function createVehicleInput() {
  return {
    throttle: 0,
    brake: 0,
    steer: 0,
    drift: false,
    nitro: false,
    stunt: false,
    itemPress: false,
    itemHold: false,
    itemDown: false,
    rearView: false,
    cameraToggle: false,
    reset: false,
  };
}

/**
 * @param {string} id
 * @param {boolean} isPlayer
 */
export function createVehicleState(id, isPlayer = false) {
  return {
    id,
    isPlayer,
    carId: 'sleigh-runner-90',
    driverId: 'nick-prime',
    position: { x: 0, y: 0, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
    forward: { x: 0, y: 0, z: 1 },
    up: { x: 0, y: 1, z: 0 },
    right: { x: 1, y: 0, z: 0 },
    speedMps: 0,
    forwardSpeedMps: 0,
    speedKmh: 0,
    gear: 1,
    rpmNorm: 0.2,
    grounded: false,
    groundCount: 0,
    surfaceId: SURFACE_IDS.ASPHALT,
    nitro: 1.0,
    nitroActive: false,
    driftActive: false,
    driftDir: 0,
    driftTime: 0,
    driftTier: DRIFT_TIERS.NONE,
    miniTurboTimer: 0,
    stuntBoostTimer: 0,
    slipstreamCharge: 0,
    slipstreamActive: false,
    coins: 0,
    shieldTimer: 0,
    invulnTimer: 0,
    frozenTimer: 0,
    empTimer: 0,
    magnetTimer: 0,
    rocketTimer: 0,
    dashCharges: 0,
    heldItem: null,
    trailingItem: null,
    rouletteTimer: 0,
    // Race & battle progress
    lap: 1,
    maxCheckpoint: 0,
    splineS: 0,
    totalProgress: 0,
    rank: 1,
    finished: false,
    finishTime: 0,
    wrongWay: false,
    eliminated: false,
    // Battle telemetry
    ornaments: 3,
    presents: 0,
    crownScore: 0,
    hasCrown: false,
    score: 0,
    kos: 0,
    hits: 0,
  };
}

/**
 * @returns {{ s: number, t: number, pos: {x:number,y:number,z:number}, tangent: {x:number,y:number,z:number}, normal: {x:number,y:number,z:number}, binormal: {x:number,y:number,z:number}, width: number, bankRad: number, curvature: number, surfaceId: string }}
 */
export function createTrackSample() {
  return {
    s: 0,
    t: 0,
    pos: { x: 0, y: 0, z: 0 },
    tangent: { x: 0, y: 0, z: 1 },
    normal: { x: 0, y: 1, z: 0 },
    binormal: { x: 1, y: 0, z: 0 },
    width: 16,
    bankRad: 0,
    curvature: 0,
    surfaceId: SURFACE_IDS.ASPHALT,
  };
}

/**
 * @returns {object}
 */
export function createModeContext(overrides = {}) {
  return {
    modeId: MODE_IDS.GRAND_PRIX,
    difficulty: 'pro',
    reverse: false,
    itemsEnabled: true,
    racerCount: 8,
    totalLaps: 3,
    vehicles: [],
    track: null,
    arena: null,
    events: null,
    combat: null,
    audio: null,
    particles: null,
    elapsed: 0,
    countdown: 3.0,
    finished: false,
    ...overrides,
  };
}

/**
 * @returns {object}
 */
export function createDefaultSaveData() {
  return {
    version: 1,
    coins: 350,
    selectedCar: 'sleigh-runner-90',
    selectedDriver: 'nick-prime',
    unlockedCars: ['sleigh-runner-90'],
    unlockedCosmetics: [],
    exploreDiscovered: [],
    unlockedDrivers: [
      'nick-prime',
      'jingle-spark',
      'boulder-frost',
      'captain-walnut',
      'ss-santa',
      'ss-elf',
      'ss-reindeer',
      'ss-snowman',
      'ss-gingerbread',
      'ss-candycane',
      'ss-carol',
      'ss-nutcracker',
    ],
    carCustomizations: {
      'sleigh-runner-90': {
        wrapId: 'candy-crimson',
        wheelId: 'alloy-star',
        underglowId: 'frost-cyan',
        upgrades: { engine: 1, tires: 1, nitro: 1, suspension: 1, armor: 1 },
      },
    },
    career: {
      racesPlayed: 0,
      wins: 0,
      podiums: 0,
      battlesPlayed: 0,
      battleWins: 0,
      kos: 0,
      hitsLanded: 0,
      stunts: 0,
      overtakes: 0,
      driftsMagenta: 0,
      itemsUsed: 0,
      totalDistanceKm: 0,
      bestLapMs: null,
      bestTimeTrialMs: null,
    },
    achievements: {},
    challenges: {
      seed: 1,
      progress: {},
      completed: {},
    },
    settings: {
      quality: 'medium',
      speedUnit: 'kmh',
      highContrastHud: false,
      compactHud: false,
      reducedMotion: false,
      autoAccelerate: false,
      gyroSteer: false,
      masterVol: 0.75,
      musicVol: 0.55,
      engineVol: 0.65,
      sfxVol: 0.8,
    },
  };
}
