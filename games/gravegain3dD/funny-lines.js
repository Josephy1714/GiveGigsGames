// GraveGain 3dD — funny-lines router (25k generated bank across systems).
// Lazy-loads category modules; pickers are sync after first await ensureFunnyLines().
// New delivery channels: radio DJ, taxi passenger, food quips, wanted banners,
// vehicle banter, world ambient PA, arrest/death, player text barks.
// Also expands NPC ambient + civilian talk openers.

import { FUNNY_LINES_META } from './funny-lines-meta.js';

const cache = {
  talkOpeners: null,
  npc: null,
  radio: null,
  taxi: null,
  food: null,
  wanted: null,
  vehicle: null,
  world: null,
  arrest: null,
  playerBark: null,
};

let loadPromise = null;
let cursor = 0;

function nextIdx(len) {
  if (!len) return 0;
  cursor = (cursor + 1) % 1000003;
  return cursor % len;
}

function pickFrom(arr, salt = 0) {
  if (!arr?.length) return '';
  const i = (nextIdx(arr.length) + (salt | 0)) % arr.length;
  return arr[i];
}

export async function ensureFunnyLines() {
  if (cache.radio && cache.npc && cache.talkOpeners) return cache;
  if (loadPromise) return loadPromise;
  loadPromise = Promise.all([
    import('../_stream/gravegain3dD/funny-talk-openers-5k.js'),
    import('../_stream/gravegain3dD/funny-npc-5k.js'),
    import('../_stream/gravegain3dD/funny-radio-3k.js'),
    import('../_stream/gravegain3dD/funny-taxi-2k.js'),
    import('../_stream/gravegain3dD/funny-food-2k.js'),
    import('../_stream/gravegain3dD/funny-wanted-2k.js'),
    import('../_stream/gravegain3dD/funny-vehicle-2k.js'),
    import('../_stream/gravegain3dD/funny-world-3k.js'),
    import('../_stream/gravegain3dD/funny-arrest-1k.js'),
    import('../_stream/gravegain3dD/funny-player-bark-1k.js'),
  ]).then(([talk, npc, radio, taxi, food, wanted, vehicle, world, arrest, bark]) => {
    cache.talkOpeners = talk.FUNNY_TALK_OPENERS_5K;
    cache.npc = npc.FUNNY_NPC_LINES;
    cache.radio = radio.FUNNY_RADIO_DJ_3K;
    cache.taxi = taxi.FUNNY_TAXI_2K;
    cache.food = food.FUNNY_FOOD_2K;
    cache.wanted = wanted.FUNNY_WANTED_2K;
    cache.vehicle = vehicle.FUNNY_VEHICLE_2K;
    cache.world = world.FUNNY_WORLD_3K;
    cache.arrest = arrest.FUNNY_ARREST_1K;
    cache.playerBark = bark.FUNNY_PLAYER_BARK_TEXT;
    return cache;
  });
  return loadPromise;
}

export function funnyMeta() {
  return FUNNY_LINES_META;
}

export function pickFunnyNpc(category, salt = 0) {
  const pool = cache.npc?.[category];
  return pickFrom(pool, salt);
}

export function pickFunnyRadio(salt = 0) {
  return pickFrom(cache.radio, salt);
}

export function pickFunnyTaxi(salt = 0) {
  return pickFrom(cache.taxi, salt);
}

export function pickFunnyFood(salt = 0) {
  return pickFrom(cache.food, salt);
}

export function pickFunnyWanted(salt = 0) {
  return pickFrom(cache.wanted, salt);
}

export function pickFunnyVehicle(salt = 0) {
  return pickFrom(cache.vehicle, salt);
}

export function pickFunnyWorld(salt = 0) {
  return pickFrom(cache.world, salt);
}

export function pickFunnyArrest(salt = 0) {
  return pickFrom(cache.arrest, salt);
}

export function pickFunnyPlayerBark(salt = 0) {
  return pickFrom(cache.playerBark, salt);
}

export function pickFunnyTalkOpener(salt = 0) {
  return pickFrom(cache.talkOpeners, salt);
}

/** Merge generated NPC lines onto the live hand-written bank (mutates target). */
export function mergeFunnyNpcInto(npcLines) {
  if (!cache.npc || !npcLines) return npcLines;
  for (const [cat, lines] of Object.entries(cache.npc)) {
    if (!Array.isArray(lines) || !lines.length) continue;
    if (!Array.isArray(npcLines[cat])) npcLines[cat] = [];
    // Append once.
    if (!npcLines[cat]._funnyMerged) {
      npcLines[cat].push(...lines);
      Object.defineProperty(npcLines[cat], '_funnyMerged', { value: true, enumerable: false });
    }
  }
  return npcLines;
}

export function funnyReady() {
  return !!(cache.radio && cache.npc);
}
