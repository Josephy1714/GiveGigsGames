import { NPC_LINES } from './npc-lines.js';

const NPC_VOICES = ['alloy', 'ballad', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer', 'verse', 'cedar'];
const NPC_CLIPS = Object.create(null);
let nextClipId = 1;

for (const [category, lines] of Object.entries(NPC_LINES)) {
  NPC_CLIPS[category] = lines.map((text, index) => {
    const clip = { id: nextClipId, index, voice: NPC_VOICES[(nextClipId - 1) % NPC_VOICES.length], text };
    nextClipId++;
    return clip;
  });
}

let activeNpcClip = null;
let lastNpcVoiceAt = 0;

export function playNpcVoiceClip(audio, npc, category) {
  try {
    if (!audio || !npc || audio.isMuted?.()) return false;
    const candidates = NPC_CLIPS[category];
    if (!candidates?.length) return false;

    const seed = Math.abs(Math.floor(Number(npc.voiceSeed) || 0));
    const voice = NPC_VOICES[seed % NPC_VOICES.length];
    const voiceLines = candidates.filter(line => line.voice === voice);
    if (!voiceLines.length) return false;

    const now = performance.now();
    if (now - lastNpcVoiceAt < 550 || (activeNpcClip && !activeNpcClip.paused && !activeNpcClip.ended)) return false;
    const clipData = voiceLines[(seed + Math.floor(Math.random() * voiceLines.length)) % voiceLines.length];
    const filename = String(clipData.id).padStart(3, '0') + '.mp3';
    const url = new URL(`./audio/npc-voice-lines/clips/${voice}/${filename}`, import.meta.url);
    const clip = new Audio();
    clip.preload = 'none';
    clip.src = url.href;
    const volume = audio.getVolumes?.().masterVolume ?? 0.8;
    clip.volume = Math.max(0, Math.min(1, Number(volume) || 0));
    clip.addEventListener('ended', () => {
      if (activeNpcClip === clip) activeNpcClip = null;
    }, { once: true });
    activeNpcClip = clip;
    lastNpcVoiceAt = now;
    const play = clip.play();
    if (play?.catch) play.catch(() => {
      if (activeNpcClip === clip) activeNpcClip = null;
    });
    return true;
  } catch {
    return false;
  }
}
