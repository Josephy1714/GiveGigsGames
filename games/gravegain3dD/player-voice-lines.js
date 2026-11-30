// Player barks use small MP3 clips requested only when a gameplay event needs one.
// The 1,000-file bank is intentionally absent from the startup/preload asset list.
// Each category holds 50 unique lines (ids …+0–49) plus 50 common-repeat slots (…+50–99).

export const PLAYER_VOICES = { male: 'ash', female: 'marin' };

export const PLAYER_BARK_RANGES = {
  firing: [1, 100],
  reload: [101, 200],
  hurt: [201, 300],
  kill: [301, 400],
  combat: [401, 500],
};

/** Per-category gameplay labels; ids map 1:1 to `audio/player-voice-lines/manifest.json`. */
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
  const voice = genderId === 'male' ? PLAYER_VOICES.male : PLAYER_VOICES.female;
  const filename = String(lineId).padStart(3, '0') + '.mp3';
  return new URL(`./audio/player-voice-lines/clips/${voice}/${filename}`, import.meta.url);
}

export function playPlayerVoiceLine(audio, genderId = 'male', category = 'combat') {
  try {
    if (!audio || audio.isMuted?.() || audio.isPaused?.()) return false;
    const now = performance.now();
    if (now - lastBarkAt < 1800 || (activeClip && !activeClip.paused && !activeClip.ended)) return false;
    if (audio.allowAmbientCue && !audio.allowAmbientCue()) return false;

    const [first, last] = PLAYER_BARK_RANGES[category] || PLAYER_BARK_RANGES.combat;
    const meta = PLAYER_BARK_CATEGORIES[category] || PLAYER_BARK_CATEGORIES.combat;
    const lineId = pickLineId(first, last, meta.uniqueSlots);
    const url = buildPlayerVoiceClipUrl(genderId, lineId);
    const clip = new Audio();
    clip.preload = 'none';
    clip.src = url.href;
    clip.dataset.playerBarkId = String(lineId);
    clip.dataset.playerBarkCategory = category;
    const { masterVolume = 0.8, voiceVolume = 1 } = audio.getVolumes?.() || {};
    const gain = 0.3;
    clip.volume = masterVolume * voiceVolume * gain;
    audio.trackExternalVoice?.(clip, gain);
    clip.addEventListener('ended', () => {
      if (activeClip === clip) activeClip = null;
    }, { once: true });
    activeClip = clip;
    lastBarkAt = now;
    const play = clip.play();
    if (play?.catch) play.catch(() => {
      audio.untrackExternalVoice?.(clip);
      if (activeClip === clip) activeClip = null;
    });
    return true;
  } catch {
    return false;
  }
}
