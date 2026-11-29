// Player barks use small MP3 clips requested only when a gameplay event needs one.
// The 1,000-file bank is intentionally absent from the startup/preload asset list.
const PLAYER_BARK_RANGES = {
  firing: [1, 100],
  reload: [101, 200],
  hurt: [201, 300],
  kill: [301, 400],
  combat: [401, 500],
};

let activeClip = null;
let lastBarkAt = 0;

export function playPlayerVoiceLine(audio, genderId = 'male', category = 'combat') {
  try {
    if (!audio || audio.isMuted?.()) return false;
    const now = performance.now();
    if (now - lastBarkAt < 1800 || (activeClip && !activeClip.paused && !activeClip.ended)) return false;

    const [first, last] = PLAYER_BARK_RANGES[category] || PLAYER_BARK_RANGES.combat;
    const lineId = first + Math.floor(Math.random() * (last - first + 1));
    const voice = genderId === 'male' ? 'ash' : 'marin';
    const filename = String(lineId).padStart(3, '0') + '.mp3';
    const url = new URL(`./audio/player-voice-lines/clips/${voice}/${filename}`, import.meta.url);
    const clip = new Audio();
    clip.preload = 'none';
    clip.src = url.href;
    const volume = audio.getVolumes?.().masterVolume ?? 0.8;
    clip.volume = Math.max(0, Math.min(1, Number(volume) || 0));
    clip.addEventListener('ended', () => {
      if (activeClip === clip) activeClip = null;
    }, { once: true });
    activeClip = clip;
    lastBarkAt = now;
    const play = clip.play();
    if (play?.catch) play.catch(() => {
      if (activeClip === clip) activeClip = null;
    });
    return true;
  } catch {
    return false;
  }
}
