/* GraveGain shared Kokoro 82M worker — loads once per page, speaks any text. */
/* global self */

const MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';
const CDN = 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm';

/** @type {import('kokoro-js').KokoroTTS | null} */
let tts = null;
let ready = false;

self.onmessage = async (event) => {
  const msg = event.data || {};
  try {
    if (msg.type === 'init') {
      if (ready && tts) {
        self.postMessage({ type: 'ready', voices: listVoiceIds() });
        return;
      }
      self.postMessage({ type: 'status', status: 'loading', detail: 'Downloading Kokoro 82M…' });
      const mod = await import(/* webpackIgnore: true */ CDN);
      const KokoroTTS = mod.KokoroTTS || mod.default?.KokoroTTS || mod.default;
      if (!KokoroTTS?.from_pretrained) {
        throw new Error('kokoro-js did not export KokoroTTS.from_pretrained');
      }
      const dtype = msg.dtype || 'q8';
      const device = msg.device || 'wasm';
      tts = await KokoroTTS.from_pretrained(msg.modelId || MODEL_ID, { dtype, device });
      ready = true;
      self.postMessage({ type: 'ready', voices: listVoiceIds() });
      return;
    }

    if (msg.type === 'synthesize') {
      if (!tts) throw new Error('Kokoro is not ready');
      const text = String(msg.text || '').trim();
      if (!text) throw new Error('Empty TTS text');
      const voice = msg.voice || 'af_heart';
      const speed = typeof msg.speed === 'number' ? msg.speed : 1;
      const audio = await tts.generate(text, { voice, speed });
      const samples = audio?.audio || audio?.data || null;
      const sampleRate = audio?.sampling_rate || audio?.sampleRate || 24000;
      if (!samples) throw new Error('Kokoro returned no audio samples');
      const copy = samples instanceof Float32Array ? samples : new Float32Array(samples);
      self.postMessage(
        { type: 'audio', id: msg.id, sampleRate, samples: copy, voice, text },
        [copy.buffer],
      );
      return;
    }

    if (msg.type === 'list') {
      self.postMessage({ type: 'voices', voices: listVoiceIds() });
    }
  } catch (err) {
    self.postMessage({
      type: 'error',
      id: msg.id,
      error: err?.message || String(err),
    });
  }
};

function listVoiceIds() {
  try {
    if (tts?.list_voices) {
      const listed = tts.list_voices();
      if (Array.isArray(listed) && listed.length) {
        return listed.map((v) => (typeof v === 'string' ? v : v?.id || v?.name)).filter(Boolean);
      }
      if (listed && typeof listed === 'object') return Object.keys(listed);
    }
  } catch {
    /* fall through to catalog */
  }
  return FALLBACK_VOICES.slice();
}

const FALLBACK_VOICES = [
  'af_heart', 'af_alloy', 'af_aoede', 'af_bella', 'af_jessica', 'af_kore',
  'af_nicole', 'af_nova', 'af_river', 'af_sarah', 'af_sky',
  'am_adam', 'am_echo', 'am_eric', 'am_fenrir', 'am_liam', 'am_michael',
  'am_onyx', 'am_puck', 'am_santa',
  'bf_alice', 'bf_emma', 'bf_isabella', 'bf_lily',
  'bm_daniel', 'bm_fable', 'bm_george', 'bm_lewis',
];
