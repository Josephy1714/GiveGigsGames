/**
 * GraveGain shared Kokoro 82M TTS (browser, local-after-download).
 *
 * Loaded by games/_shared/game-select.js for every catalog game, and importable
 * directly as `../_shared/kokoro-tts.js`. Exposes window.GGG_KOKORO singleton.
 *
 * Model + voices download from Hugging Face via kokoro-js on first ensureReady().
 * Subsequent pages on the same origin reuse the browser cache.
 */
(function initGraveGainKokoro(global) {
  'use strict';
  if (global.GGG_KOKORO?.__ggShared) return;

  const MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';

  /** Full English voice catalog shipped with Kokoro-82M-v1.0 (28 voices). */
  const VOICES = Object.freeze([
    'af_heart', 'af_alloy', 'af_aoede', 'af_bella', 'af_jessica', 'af_kore',
    'af_nicole', 'af_nova', 'af_river', 'af_sarah', 'af_sky',
    'am_adam', 'am_echo', 'am_eric', 'am_fenrir', 'am_liam', 'am_michael',
    'am_onyx', 'am_puck', 'am_santa',
    'bf_alice', 'bf_emma', 'bf_isabella', 'bf_lily',
    'bm_daniel', 'bm_fable', 'bm_george', 'bm_lewis',
  ]);

  const FEMALE = VOICES.filter((v) => v.startsWith('af_') || v.startsWith('bf_'));
  const MALE = VOICES.filter((v) => v.startsWith('am_') || v.startsWith('bm_'));

  /** Map legacy OpenAI / game voice labels onto Kokoro ids. */
  const LEGACY_VOICE_MAP = Object.freeze({
    alloy: 'af_alloy',
    ash: 'am_michael',
    ballad: 'bf_emma',
    cedar: 'am_fenrir',
    coral: 'af_aoede',
    echo: 'am_echo',
    fable: 'bm_fable',
    marin: 'af_heart',
    nova: 'af_nova',
    onyx: 'am_onyx',
    sage: 'af_sarah',
    shimmer: 'af_bella',
    verse: 'am_puck',
    male: 'am_michael',
    female: 'af_heart',
    'trans-woman': 'af_bella',
  });

  let worker = null;
  let initPromise = null;
  let status = 'idle'; // idle | loading | ready | error
  let lastError = null;
  let voices = VOICES.slice();
  let nextJobId = 1;
  const pending = new Map();
  const prefetchCache = new Map();
  const MAX_PREFETCH = 8;

  let audioCtx = null;
  let activeSources = new Set();

  function resolveVoice(voice) {
    if (!voice) return 'af_heart';
    const key = String(voice);
    if (VOICES.includes(key)) return key;
    const mapped = LEGACY_VOICE_MAP[key] || LEGACY_VOICE_MAP[key.toLowerCase()];
    if (mapped) return mapped;
    return 'af_heart';
  }

  function voiceForSeed(seed, gender) {
    const s = Math.abs(Math.floor(Number(seed) || 0));
    const pool = gender === 'f' || gender === 'female' || gender === 'trans-woman'
      ? FEMALE
      : (gender === 'm' || gender === 'male' ? MALE : VOICES);
    return pool[s % pool.length];
  }

  function pickVoices(count, rng = Math.random) {
    const n = Math.max(1, Math.min(VOICES.length, count | 0));
    const pool = VOICES.slice();
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, n);
  }

  function ensureWorker() {
    if (worker) return worker;
    const scriptUrl = new URL('kokoro-tts-worker.js', import.meta.url);
    worker = new Worker(scriptUrl, { type: 'module' });
    worker.onmessage = (event) => {
      const msg = event.data || {};
      if (msg.type === 'status') {
        status = msg.status || status;
        return;
      }
      if (msg.type === 'ready') {
        status = 'ready';
        if (Array.isArray(msg.voices) && msg.voices.length) voices = msg.voices;
        return;
      }
      if (msg.type === 'voices' && Array.isArray(msg.voices)) {
        voices = msg.voices;
        return;
      }
      if (msg.type === 'audio') {
        const job = pending.get(msg.id);
        if (!job) return;
        pending.delete(msg.id);
        job.resolve({
          sampleRate: msg.sampleRate || 24000,
          samples: msg.samples,
          voice: msg.voice,
          text: msg.text,
        });
        return;
      }
      if (msg.type === 'error') {
        const job = pending.get(msg.id);
        lastError = msg.error || 'Kokoro error';
        if (job) {
          pending.delete(msg.id);
          job.reject(new Error(lastError));
        } else if (status === 'loading') {
          status = 'error';
        }
      }
    };
    worker.onerror = (err) => {
      lastError = err?.message || 'Kokoro worker failed';
      status = 'error';
      for (const job of pending.values()) job.reject(new Error(lastError));
      pending.clear();
    };
    return worker;
  }

  function ensureReady(opts = {}) {
    if (status === 'ready') return Promise.resolve(api);
    if (initPromise) return initPromise;
    status = 'loading';
    initPromise = new Promise((resolve, reject) => {
      const w = ensureWorker();
      const cleanup = () => {
        w.removeEventListener('message', onMsg);
        w.removeEventListener('error', onError);
      };
      const onError = (event) => {
        cleanup();
        reject(new Error(event.message || 'Kokoro worker failed to start'));
      };
      const onMsg = (event) => {
        const msg = event.data || {};
        if (msg.type === 'ready') {
          cleanup();
          status = 'ready';
          resolve(api);
        } else if (msg.type === 'error' && !msg.id) {
          cleanup();
          status = 'error';
          initPromise = null;
          reject(new Error(msg.error || 'Kokoro init failed'));
        }
      };
      w.addEventListener('message', onMsg);
      w.addEventListener('error', onError, { once: true });
      w.postMessage({
        type: 'init',
        modelId: opts.modelId || MODEL_ID,
        dtype: opts.dtype || 'q8',
        device: opts.device || 'wasm',
      });
    }).catch((err) => {
      lastError = err?.message || String(err);
      status = 'error';
      initPromise = null;
      throw err;
    });
    return initPromise;
  }

  function synthesize(text, opts = {}) {
    const cleaned = String(text || '').trim();
    if (!cleaned) return Promise.reject(new Error('Empty TTS text'));
    const voice = resolveVoice(opts.voice);
    const cacheKey = opts.cacheKey || `${voice}::${cleaned}`;
    if (opts.useCache !== false && prefetchCache.has(cacheKey)) {
      return Promise.resolve(prefetchCache.get(cacheKey));
    }
    return ensureReady(opts).then(() => new Promise((resolve, reject) => {
      const id = nextJobId++;
      pending.set(id, { resolve, reject });
      ensureWorker().postMessage({
        type: 'synthesize',
        id,
        text: cleaned,
        voice,
        speed: opts.speed || 1,
      });
    })).then((result) => {
      if (opts.useCache !== false) {
        prefetchCache.set(cacheKey, result);
        while (prefetchCache.size > MAX_PREFETCH) {
          const first = prefetchCache.keys().next().value;
          prefetchCache.delete(first);
        }
      }
      return result;
    });
  }

  function prefetch(text, opts = {}) {
    const voice = resolveVoice(opts.voice);
    const cleaned = String(text || '').trim();
    const cacheKey = opts.cacheKey || `${voice}::${cleaned}`;
    if (prefetchCache.has(cacheKey)) return prefetchCache.get(cacheKey);
    const job = synthesize(cleaned, { ...opts, voice, cacheKey, useCache: true });
    prefetchCache.set(cacheKey, job);
    return job;
  }

  function getAudioContext(ctx) {
    if (ctx) {
      audioCtx = ctx;
      return ctx;
    }
    if (audioCtx) return audioCtx;
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) throw new Error('Web Audio unavailable');
    audioCtx = new AC();
    return audioCtx;
  }

  function stop() {
    for (const src of activeSources) {
      try { src.stop(); } catch { /* already stopped */ }
    }
    activeSources.clear();
  }

  async function playAudioData(result, opts = {}) {
    const ctx = getAudioContext(opts.audioContext);
    if (ctx.state === 'suspended') {
      try { await ctx.resume(); } catch { /* autoplay policy */ }
    }
    const samples = result.samples;
    const rate = result.sampleRate || 24000;
    const buffer = ctx.createBuffer(1, samples.length, rate);
    buffer.copyToChannel(samples instanceof Float32Array ? samples : new Float32Array(samples), 0);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    const volume = typeof opts.volume === 'number' ? opts.volume : 1;
    gain.gain.value = Math.max(0, Math.min(2, volume));
    const dest = opts.destination || ctx.destination;
    source.connect(gain).connect(dest);
    activeSources.add(source);
    const done = new Promise((resolve) => {
      source.onended = () => {
        activeSources.delete(source);
        resolve();
      };
    });
    source.start();
    return { source, duration: buffer.duration, ended: done };
  }

  async function speak(text, opts = {}) {
    const voice = resolveVoice(opts.voice);
    const cacheKey = opts.cacheKey || `${voice}::${String(text || '').trim()}`;
    let result;
    if (prefetchCache.has(cacheKey)) {
      result = await prefetchCache.get(cacheKey);
      prefetchCache.delete(cacheKey);
    } else {
      result = await synthesize(text, { ...opts, voice, cacheKey });
    }
    if (opts.prefetchNext?.text) {
      prefetch(opts.prefetchNext.text, {
        voice: opts.prefetchNext.voice || voice,
        speed: opts.prefetchNext.speed || opts.speed,
        cacheKey: opts.prefetchNext.cacheKey,
      }).catch(() => {});
    }
    return playAudioData(result, opts);
  }

  const api = {
    __ggShared: true,
    MODEL_ID,
    VOICES,
    FEMALE_VOICES: FEMALE,
    MALE_VOICES: MALE,
    LEGACY_VOICE_MAP,
    getStatus: () => status,
    getLastError: () => lastError,
    isReady: () => status === 'ready',
    listVoices: () => voices.slice(),
    resolveVoice,
    voiceForSeed,
    pickVoices,
    ensureReady,
    synthesize,
    prefetch,
    speak,
    playAudioData,
    stop,
    warm: () => ensureReady(),
  };

  global.GGG_KOKORO = api;

  if (typeof global.document !== 'undefined') {
    global.document.dispatchEvent(new CustomEvent('ggg-kokoro-ready-api', { detail: api }));
  }

  return api;
})(typeof globalThis !== 'undefined' ? globalThis : window);

export const GGG_KOKORO = (typeof globalThis !== 'undefined' ? globalThis : window).GGG_KOKORO;
export default GGG_KOKORO;
