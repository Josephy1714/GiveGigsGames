import { NPC_LINES, NPC_LINE_COUNTS, NPC_VOICE_CATEGORIES } from './npc-lines.js';

/** OpenAI presets used for street life (Ash/Marin are reserved for the player). */
export const NPC_VOICES = ['alloy', 'ballad', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer', 'verse', 'cedar'];

/** TTS delivery hints — keep in sync with `scripts/generate-npc-voice-clips.mjs`. */
export const NPC_VOICE_DELIVERY = {
  greet: 'Speak as a relaxed, friendly city pedestrian. Keep it conversational, warm, and brief.',
  mad: 'Speak as an irritated city pedestrian. Sound annoyed and quick, with comic exasperation rather than menace.',
  scared: 'Speak as a frightened civilian reacting to sudden danger. Make it urgent, breathy, and clear.',
  flee: 'Speak as a civilian running from danger. Use breathless urgency, but keep every word intelligible.',
  phone: 'Speak as a panicked witness urgently reporting a crime to emergency dispatch. Keep the pacing brisk and clear.',
  reported: 'Speak as a vindicated witness warning a suspect that Metro-Sec has been called. Sound excited and indignant.',
  cop: 'Speak as a Metro-Sec officer in a fast-moving pursuit. Use confident command presence, clipped urgent delivery, and clear radio-call timing.',
};

const NPC_CLIPS = Object.create(null);
const NPC_CLIP_BY_ID = Object.create(null);
const NPC_CLIP_MANIFEST = [];
let nextClipId = 1;

for (const [category, lines] of Object.entries(NPC_LINES)) {
  NPC_CLIPS[category] = lines.map((text, index) => {
    const id = nextClipId++;
    const clip = {
      id,
      index,
      categoryIndex: index + 1,
      category,
      voice: NPC_VOICES[(id - 1) % NPC_VOICES.length],
      text,
      file: `clips/${NPC_VOICES[(id - 1) % NPC_VOICES.length]}/${String(id).padStart(3, '0')}.mp3`,
    };
    NPC_CLIP_BY_ID[id] = clip;
    NPC_CLIP_MANIFEST.push(clip);
    return clip;
  });
}

export { NPC_CLIPS, NPC_CLIP_MANIFEST, NPC_LINE_COUNTS, NPC_VOICE_CATEGORIES };

export function getNpcClipById(id) {
  return NPC_CLIP_BY_ID[id] ?? null;
}

export function getNpcClipsForCategory(category) {
  return NPC_CLIPS[category] ?? [];
}

/** Lines whose recorded voice preset matches an NPC's stable `voiceSeed`. */
export function getNpcClipsForVoice(voice, category) {
  const pool = NPC_CLIPS[category];
  if (!pool?.length) return [];
  return pool.filter(line => line.voice === voice);
}

let activeNpcClip = null;
let lastNpcVoiceAt = 0;

export function playNpcVoiceClip(audio, npc, category, gain = 1) {
  try {
    if (!audio || !npc || audio.isMuted?.() || audio.isPaused?.()) return false;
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
    clip.dataset.npcClipId = String(clipData.id);
    clip.dataset.npcCategory = category;
    const { masterVolume = 0.8, voiceVolume = 1 } = audio.getVolumes?.() || {};
    clip.volume = masterVolume * voiceVolume * gain;
    audio.trackExternalVoice?.(clip, gain);
    clip.addEventListener('ended', () => {
      if (activeNpcClip === clip) activeNpcClip = null;
    }, { once: true });
    activeNpcClip = clip;
    lastNpcVoiceAt = now;
    const play = clip.play();
    if (play?.catch) play.catch(() => {
      audio.untrackExternalVoice?.(clip);
      if (activeNpcClip === clip) activeNpcClip = null;
    });
    return true;
  } catch {
    return false;
  }
}
