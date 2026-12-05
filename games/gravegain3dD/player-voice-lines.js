// Player barks synthesize on demand through shared Kokoro 82M TTS.
// Text bank: player-bark-texts.js (ids 1–500). No MP3 clips at boot.

import { PLAYER_BARK_TEXTS } from './player-bark-texts.js';
import { GGG_KOKORO } from '../_shared/kokoro-tts.js';

export const PLAYER_VOICES = { male: 'am_michael', female: 'af_heart' };

export const PLAYER_BARK_RANGES = {
  firing: [1, 100],
  reload: [101, 200],
  hurt: [201, 300],
  kill: [301, 400],
  combat: [401, 500],
};

/** Per-category gameplay labels. */
export const PLAYER_BARK_CATEGORIES = {
  firing: { label: 'Firing', mood: 'cold trigger discipline; dry action-hero timing', uniqueSlots: 50 },
  reload: { label: 'Reloading', mood: 'stressed magazine swaps; sarcasm under fire', uniqueSlots: 50 },
  hurt: { label: 'Taking damage', mood: 'grunt and quip through hits', uniqueSlots: 50 },
  kill: { label: 'Takedowns', mood: 'victory bark; dark humor', uniqueSlots: 50 },
  combat: { label: 'Combat callouts', mood: 'tactical shouts while moving', uniqueSlots: 50 },
};

/** Prefer authored unique lines over the duplicate “Firing!” / “Reloading!” slots. */
const UNIQUE_SLOT_BIAS = 0.78;

let activeClip = null;
let lastBarkAt = 0;
let warming = null;

function warmKokoro() {
  if (!warming) warming = GGG_KOKORO.ensureReady().catch(() => { warming = null; });
  return warming;
}

function pickLineId(first, last, uniqueSlots = 50) {
  const span = last - first + 1;
  const uniqueEnd = Math.min(first + uniqueSlots - 1, last);
  if (span > uniqueSlots && Math.random() < UNIQUE_SLOT_BIAS) {
    return first + Math.floor(Math.random() * (uniqueEnd - first + 1));
  }
  const repeatStart = uniqueEnd + 1;
  if (repeatStart > last) return first + Math.floor(Math.random() * span);
  return repeatStart + Math.floor(Math.random() * (last - repeatStart + 1));
}

export function getPlayerBarkCategory(lineId) {
  const id = Math.floor(Number(lineId) || 0);
  if (id >= 401 && id <= 500) return 'combat';
  if (id >= 301 && id <= 400) return 'kill';
  if (id >= 201 && id <= 300) return 'hurt';
  if (id >= 101 && id <= 200) return 'reload';
  if (id >= 1 && id <= 100) return 'firing';
  return null;
}

export function buildPlayerVoiceClipUrl(genderId, lineId) {
  // Legacy helper kept for tooling; Kokoro no longer uses file URLs.
  const voice = genderId === 'male' ? 'am_michael' : 'af_heart';
  return `kokoro://${voice}/${String(lineId).padStart(3, '0')}`;
}

function resolvePlayerKokoroVoice(genderId) {
  if (genderId === 'male') return PLAYER_VOICES.male;
  if (genderId === 'female' || genderId === 'trans-woman') return PLAYER_VOICES.female;
  return GGG_KOKORO.resolveVoice(genderId) || PLAYER_VOICES.male;
}

export function playPlayerVoiceLine(audio, genderId = 'male', category = 'combat') {
  try {
    if (!audio || audio.isMuted?.() || audio.isPaused?.()) return false;
    const now = performance.now();
    if (now - lastBarkAt < 1800 || activeClip) return false;
    if (audio.allowAmbientCue && !audio.allowAmbientCue()) return false;

    const [first, last] = PLAYER_BARK_RANGES[category] || PLAYER_BARK_RANGES.combat;
    const meta = PLAYER_BARK_CATEGORIES[category] || PLAYER_BARK_CATEGORIES.combat;
    const lineId = pickLineId(first, last, meta.uniqueSlots);
    const text = PLAYER_BARK_TEXTS[lineId];
    if (!text) return false;

    const { masterVolume = 0.8, voiceVolume = 1 } = audio.getVolumes?.() || {};
    const gain = 0.3;
    const volume = masterVolume * voiceVolume * gain;
    const ctx = audio.ensureCtx?.() || null;
    const destination = audio.routeVoiceOutput?.() || undefined;
    const voice = resolvePlayerKokoroVoice(genderId);

    warmKokoro();
    activeClip = { lineId, category };
    lastBarkAt = now;

    // Prefetch a sibling bark in the same category while this one speaks.
    const nextId = pickLineId(first, last, meta.uniqueSlots);
    const nextText = PLAYER_BARK_TEXTS[nextId];

    GGG_KOKORO.speak(text, {
      voice,
      volume,
      audioContext: ctx || undefined,
      destination,
      prefetchNext: nextText ? { text: nextText, voice } : null,
    }).then(({ ended }) => {
      ended.then(() => {
        if (activeClip?.lineId === lineId) activeClip = null;
      });
    }).catch(() => {
      if (activeClip?.lineId === lineId) activeClip = null;
    });
    return true;
  } catch {
    return false;
  }
}
