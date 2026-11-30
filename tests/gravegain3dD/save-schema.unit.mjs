// GraveGain3dD save payload contract tests (Node).
// Keys mirror main.js saveProgress / loadSave (v3 primary, v1/v2 migration).
// Run: node tests/gravegain3dD/save-schema.unit.mjs
import { strict as assert } from 'node:assert';
import { MISSIONS } from '../../games/gravegain3dD/city-data.js';
import { sanitizeLoad } from '../../games/gravegain3dD/gun-attachments.js';
import { assignSide } from '../../games/gravegain3dD/canvass.js';
import { GUN_ITEMS } from '../../games/gravegain3dD/guns.js';

export const SAVE_KEYS = {
  v3: 'gravegain3dd_dc_save_v3',
  v2: 'gravegain3dd_dc_save_v2',
  v1: 'gravegain3dd_dc_save_v1',
};
export const FLEET_SAVE_VERSION = 3;

/** Fields written by saveProgress() in main.js — keep in sync when the engine adds keys. */
const SAVE_PAYLOAD_KEYS = [
  'v',
  'fleetVersion',
  'cash',
  'hypercube',
  'heat',
  'wanted',
  'ownedVehicles',
  'ownedFleet',
  'starterVehicleUid',
  'starterVehicleId',
  'starterCarId',
  'spawnWithStarter',
  'vehicleCustom',
  'boardFinishes',
  'phoneTab',
  'outfitId',
  'playerStats',
  'careerXP',
  'gigOffers',
  'gigCooldowns',
  'repairCostsPaid',
  'completedMissions',
  'collectedShards',
  'activeMissionIdx',
  'missionStep',
  'raceElapsed',
  'raceBest',
  'missionWanted',
  'tutorialDone',
  'tutorialStep',
  'settings',
  'genderId',
  'ownedGuns',
  'ownedAttachments',
  'gunMods',
  'cyberwareOwned',
  'unlockedSafehouses',
  'fleetFavoriteUids',
  'rangeBest',
  'canvassVotes',
  'canvassSide',
];

const KNOWN_MISSION_IDS = new Set(MISSIONS.map((m) => m.id));
const KNOWN_GUN_IDS = new Set(GUN_ITEMS.map((g) => g.id));
const PHONE_TABS = new Set(['fleet', 'map', 'gigs', 'garage', 'radio', 'contacts']);

function validateSaveShape(raw, { strictVersion = true } = {}) {
  const issues = [];
  if (!raw || typeof raw !== 'object') return ['payload must be object'];
  for (const key of SAVE_PAYLOAD_KEYS) {
    if (!(key in raw)) issues.push(`missing key: ${key}`);
  }
  if (strictVersion && raw.v !== FLEET_SAVE_VERSION) {
    issues.push(`v must be ${FLEET_SAVE_VERSION}, got ${raw.v}`);
  }
  if (typeof raw.cash !== 'number' || !Number.isFinite(raw.cash)) issues.push('cash must be finite number');
  if (!Array.isArray(raw.completedMissions)) issues.push('completedMissions must be array');
  else {
    for (const id of raw.completedMissions) {
      if (!KNOWN_MISSION_IDS.has(id)) issues.push(`unknown completedMission id: ${id}`);
    }
  }
  if (!Number.isInteger(raw.activeMissionIdx) || raw.activeMissionIdx < -1 || raw.activeMissionIdx >= MISSIONS.length) {
    issues.push('activeMissionIdx out of range');
  }
  if (!Number.isInteger(raw.missionStep) || raw.missionStep < 0) issues.push('missionStep invalid');
  if (raw.settings && typeof raw.settings === 'object') {
    for (const k of ['master', 'radio', 'engine']) {
      if (raw.settings[k] != null && (!Number.isFinite(raw.settings[k]) || raw.settings[k] < 0 || raw.settings[k] > 1)) {
        issues.push(`settings.${k} must be 0..1`);
      }
    }
  }
  if (Array.isArray(raw.ownedGuns)) {
    for (const g of raw.ownedGuns) {
      if (!KNOWN_GUN_IDS.has(g)) issues.push(`unknown ownedGun: ${g}`);
    }
  }
  if (raw.phoneTab != null && !PHONE_TABS.has(raw.phoneTab)) issues.push('phoneTab invalid');
  if (raw.canvassVotes != null) {
    for (const k of ['orange', 'green']) {
      if (!Number.isFinite(raw.canvassVotes[k]) || raw.canvassVotes[k] < 0) {
        issues.push(`canvassVotes.${k} must be a number >= 0`);
      }
    }
  }
  if (raw.canvassSide != null && !['orange', 'green'].includes(raw.canvassSide)) {
    issues.push('canvassSide must be orange|green');
  }
  if (raw.ownedAttachments != null || raw.gunMods != null) {
    try {
      sanitizeLoad(raw.ownedAttachments || [], raw.gunMods || {});
    } catch (e) {
      issues.push(`gun save sanitize threw: ${e.message}`);
    }
  }
  return issues;
}

const golden = {
  v: FLEET_SAVE_VERSION,
  fleetVersion: 1,
  cash: 350,
  hypercube: { slots: { ramen: 2, coffee: 1 } },
  heat: 0,
  wanted: 0,
  ownedVehicles: [],
  ownedFleet: [],
  starterVehicleUid: null,
  starterVehicleId: 0,
  starterCarId: 0,
  spawnWithStarter: true,
  vehicleCustom: {},
  boardFinishes: {},
  phoneTab: 'gigs',
  outfitId: 'default',
  playerStats: {},
  careerXP: {},
  gigOffers: [],
  gigCooldowns: {},
  repairCostsPaid: 0,
  completedMissions: ['m1'],
  collectedShards: [],
  activeMissionIdx: 0,
  missionStep: 0,
  raceElapsed: 0,
  raceBest: 0,
  missionWanted: 0,
  tutorialDone: true,
  tutorialStep: 0,
  settings: { master: 0.8, radio: 0.8, engine: 0.8, muted: false, reduceFlash: false, minimapZoom: 1 },
  genderId: 'nb',
  ownedGuns: ['pulse', 'smg'],
  ownedAttachments: ['reflex-sight'],
  gunMods: { smg: { optic: 'reflex-sight' } },
  cyberwareOwned: [],
  unlockedSafehouses: [],
  fleetFavoriteUids: [],
  rangeBest: 0,
  canvassVotes: { orange: 0, green: 0 },
  canvassSide: 'green',
};

assert.deepEqual(validateSaveShape(golden), [], 'golden v3 save must pass shape checks');
assert.equal(golden.canvassSide, assignSide(golden.canvassVotes), 'golden canvassSide matches trailing-side rule');

const roundTrip = JSON.parse(JSON.stringify(golden));
assert.deepEqual(validateSaveShape(roundTrip), [], 'JSON round-trip must stay valid');
assert.ok(
  JSON.stringify(roundTrip).includes('"m1"'),
  'serialized save must embed completed mission ids'
);

const v1Subset = {
  cash: 100,
  completedMissions: ['m1'],
  activeMissionIdx: -1,
  missionStep: 0,
  ownedAttachments: [],
  gunMods: {},
};
assert.ok(!validateSaveShape(v1Subset, { strictVersion: false }).some((m) => m.startsWith('v must')),
  'legacy v1 subset is intentionally partial (loadSave fills defaults)');

const bad = { ...golden, completedMissions: ['m1', 'mx'], v: 2 };
const badIssues = validateSaveShape(bad, { strictVersion: false });
assert.ok(badIssues.some((m) => m.includes('mx')), 'unknown mission ids must be rejected');

assert.equal(SAVE_KEYS.v3, 'gravegain3dd_dc_save_v3', 'primary save key is v3');

console.log(
  `save-schema.unit.mjs: passed (${SAVE_PAYLOAD_KEYS.length} keys, golden v${FLEET_SAVE_VERSION} save).`
);