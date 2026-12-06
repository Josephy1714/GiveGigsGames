import { NPC_LINES, NPC_LINE_COUNTS, NPC_VOICE_CATEGORIES } from './npc-lines.js';
import { GGG_KOKORO } from '../_shared/kokoro-tts.js';

/** Legacy OpenAI preset labels kept for voiceSeed mapping → Kokoro ids. */
export const NPC_VOICES = ['alloy', 'ballad', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer', 'verse', 'cedar'];

/** TTS delivery hints (used by tooling / future style tags). */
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
    const legacyVoice = NPC_VOICES[(id - 1) % NPC_VOICES.length];
    const clip = {
      id,
      index,
      categoryIndex: index + 1,
      category,
      voice: legacyVoice,
      kokoroVoice: GGG_KOKORO.resolveVoice(legacyVoice),
      text,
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

/** Lines whose voice preset matches an NPC's stable `voiceSeed`. */
export function getNpcClipsForVoice(voice, category) {
  const pool = NPC_CLIPS[category];
  if (!pool?.length) return [];
  return pool.filter(line => line.voice === voice);
}

let activeNpcClip = null;
let lastNpcVoiceAt = 0;
let warming = null;

function warmKokoro() {
  if (!warming) warming = GGG_KOKORO.ensureReady().catch(() => { warming = null; });
  return warming;
}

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
    if (now - lastNpcVoiceAt < 550 || activeNpcClip) return false;
    const clipData = voiceLines[(seed + Math.floor(Math.random() * voiceLines.length)) % voiceLines.length];
    const { masterVolume = 0.8, voiceVolume = 1 } = audio.getVolumes?.() || {};
    const volume = masterVolume * voiceVolume * gain;
    const ctx = audio.ensureCtx?.() || null;
    const destination = audio.routeVoiceOutput?.() || undefined;

    warmKokoro();
    activeNpcClip = { id: clipData.id, category };
    lastNpcVoiceAt = now;

    GGG_KOKORO.speak(clipData.text, {
      voice: clipData.kokoroVoice || voice,
      volume,
      audioContext: ctx || undefined,
      destination,
      speed: category === 'flee' || category === 'scared' ? 1.08 : 1,
    }).then(({ ended }) => {
      ended.then(() => {
        if (activeNpcClip?.id === clipData.id) activeNpcClip = null;
      });
    }).catch(() => {
      if (activeNpcClip?.id === clipData.id) activeNpcClip = null;
    });
    return true;
  } catch {
    return false;
  }
}
