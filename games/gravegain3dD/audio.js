// GraveGain3dD: Procedural Web Audio SFX, Engine Hum, Sirens & Neo-DC In-Car Radio

// Slice 10: audio settings keys persisted by Slice 13 settings-row writes.
export const AUDIO_SAVE_KEYS = ['muted', 'masterVolume', 'radioVolume', 'engineVolume', 'voiceVolume'];

export const RADIO_STATIONS = [
  { id: 'off', name: 'RADIO OFF', bpm: 0 },
  { id: 'synth', name: 'DC-99 SYNTHWAVE', bpm: 118, notes: [110, 130.81, 146.83, 164.81, 196, 220], wave: 'sawtooth', style: 'synth' },
  { id: 'lofi', name: 'POTOMAC CHILLWAVE', bpm: 84, notes: [146.83, 174.61, 220, 261.63, 293.66], wave: 'triangle', style: 'lofi' },
  { id: 'news', name: 'EARTH EXODUS BROADCAST', bpm: 96, notes: [82.41, 98, 110, 123.47], wave: 'sine', style: 'news' },
  { id: 'kstreet', name: 'K-STREET CYBERPUNK', bpm: 132, notes: [98, 116.54, 130.81, 146.83, 174.61, 196], wave: 'sawtooth', style: 'cyber' },
  { id: 'neojazz', name: 'GEORGETOWN NEO-JAZZ', bpm: 98, notes: [130.81, 155.56, 196, 233.08, 293.66], wave: 'triangle', style: 'jazz' },
  { id: 'orbital', name: 'PAD 420 ORBITAL AMBIENT', bpm: 72, notes: [110, 164.81, 220, 246.94, 329.63], wave: 'sine', style: 'ambient' },
  { id: 'gogo', name: 'DC GO-GO 2847', bpm: 112, notes: [110, 130.81, 146.83, 164.81, 196], wave: 'square', style: 'gogo' }
];

export function createAudioEngine() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let muted = false;
  let paused = false;
  let output = null;
  let radioIdx = 1; // Default DC-99 Synthwave when entering car
  let radioStep = 0;
  let radioTimer = 0;
  let sirenTimer = 0;
  let contactNoise = null;
  // Slice 10: mix buses (additive; output stays the master gain)
  let radioBus = null;
  let engineBus = null;
  let sfxBus = null;
  let masterVolume = 1;
  let radioVolume = 1;
  let engineVolume = 1;
  let voiceVolume = 1;
  let voiceBus = null;
  let voiceDuckSec = 0;
  const externalVoices = new Set();
  const audioStateListeners = new Set();
  // Slice 10: mute persistence (Slice 13 settings row writes these save payload keys)
  const MUTE_STORAGE_KEY = 'gravegain3dD.muted';
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_STORAGE_KEY) === '1') muted = true;
  } catch { /* storage blocked: stay unmuted */ }
  function persistMute() {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
    } catch { /* ignore */ }
  }
  // Slice 10: pursuit / sting / heartbeat state
  let alarmActive = false;
  let alarmTimer = 0;
  let lastWanted = 0;
  let heartbeatTimer = 0;
  let sirenVoices = null;
  let rainNodes = null;

  // Lazily-initialized continuous vehicle audio graph (engine hum, drift screech, turbo boost whoosh)
  let vehNodes = null;
  let engineVehicle = null;
  let droneAudio = null;
  let engineGear = 0;
  let engineTime = 0;
  const gearBoundaries = [0, 0.2, 0.41, 0.64, 0.86, 1.38];

  function ensureCtx() {
    if (!AudioCtx || muted || paused) return null;
    if (!ctx) {
      ctx = new AudioCtx();
      output = ctx.createGain();
      output.gain.value = muted || paused ? 0 : masterVolume;
      if (typeof ctx.createDynamicsCompressor === 'function') {
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -14;
        compressor.knee.value = 12;
        compressor.ratio.value = 4;
        compressor.attack.value = 0.004;
        compressor.release.value = 0.18;
        output.connect(compressor);
        compressor.connect(ctx.destination);
      } else {
        output.connect(ctx.destination);
      }
      // Slice 10: sub-mix buses reused by radio / engine graph / one-shots
      radioBus = ctx.createGain();
      radioBus.gain.value = radioVolume;
      radioBus.connect(output);
      engineBus = ctx.createGain();
      engineBus.gain.value = engineVolume;
      engineBus.connect(output);
      sfxBus = ctx.createGain();
      sfxBus.gain.value = 1;
      sfxBus.connect(output);
      voiceBus = ctx.createGain();
      voiceBus.gain.value = voiceVolume;
      voiceBus.connect(output);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function ensureVehicleNodes() {
    if (vehNodes || !ctx || ctx.state !== 'running') return vehNodes;
    const now = ctx.currentTime;

    // 1. Continuous Vehicle Engine Hum (low-pass filtered sawtooth + warm triangle sub)
    const engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.setValueAtTime(52, now);

    const engineSub = ctx.createOscillator();
    engineSub.type = 'triangle';
    engineSub.frequency.setValueAtTime(26, now);

    const engineSubGain = ctx.createGain();
    engineSubGain.gain.setValueAtTime(0.65, now);

    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.setValueAtTime(180, now);
    engineFilter.Q.setValueAtTime(2.2, now);

    const engineGain = ctx.createGain();
    engineGain.gain.setValueAtTime(0, now);

    const engineOut = typeof engineBus !== 'undefined' && engineBus ? engineBus : output;
    engineOsc.connect(engineFilter);
    engineSub.connect(engineSubGain).connect(engineFilter);
    engineFilter.connect(engineGain).connect(engineOut);
    engineOsc.start(now);
    engineSub.start(now);

    // Shared looping white-noise buffer for subtle drift screech & turbo boost whoosh
    const noiseLen = Math.floor(ctx.sampleRate * 1.5);
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) data[i] = Math.random() * 2 - 1;

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;

    // 2. Subtle Drift Tire Screech (narrow bandpass noise)
    const driftFilter = ctx.createBiquadFilter();
    driftFilter.type = 'bandpass';
    driftFilter.frequency.setValueAtTime(1550, now);
    driftFilter.Q.setValueAtTime(6.8, now);

    const driftGain = ctx.createGain();
    driftGain.gain.setValueAtTime(0, now);

    noiseSrc.connect(driftFilter).connect(driftGain).connect(engineOut);

    // 3. Turbo Boost Whoosh (swept bandpass noise + subtle turbine whine)
    const boostFilter = ctx.createBiquadFilter();
    boostFilter.type = 'bandpass';
    boostFilter.frequency.setValueAtTime(480, now);
    boostFilter.Q.setValueAtTime(1.8, now);

    const boostGain = ctx.createGain();
    boostGain.gain.setValueAtTime(0, now);

    const turbineOsc = ctx.createOscillator();
    turbineOsc.type = 'triangle';
    turbineOsc.frequency.setValueAtTime(280, now);
    const turbineGain = ctx.createGain();
    turbineGain.gain.setValueAtTime(0.18, now);

    noiseSrc.connect(boostFilter).connect(boostGain).connect(engineOut);
    turbineOsc.connect(turbineGain).connect(boostGain);

    const flightGain = ctx.createGain();
    flightGain.gain.setValueAtTime(0, now);
    turbineOsc.connect(flightGain).connect(engineOut);

    const tireFilter = ctx.createBiquadFilter();
    tireFilter.type = 'lowpass';
    const tireGain = ctx.createGain();
    tireGain.gain.setValueAtTime(0, now);
    noiseSrc.connect(tireFilter).connect(tireGain).connect(engineOut);

    // Slice 10: rain-on-canopy hiss reuses the same looping noise source (engine graph reused)
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'highpass';
    rainFilter.frequency.setValueAtTime(3800, now);
    const rainGain = ctx.createGain();
    rainGain.gain.setValueAtTime(0, now);
    noiseSrc.connect(rainFilter).connect(rainGain).connect(engineOut);
    rainNodes = { rainFilter, rainGain };

    noiseSrc.start(now);
    turbineOsc.start(now);

    vehNodes = {
      engineOsc,
      engineSub,
      engineFilter,
      engineGain,
      driftFilter,
      driftGain,
      boostFilter,
      boostGain,
      turbineOsc,
      flightGain,
      tireFilter,
      tireGain
    };
    return vehNodes;
  }

  function updateDroneAmbience(dt, drone, listener, yaw) {
    if (!ctx || ctx.state !== 'running' || muted || paused) return;
    if (!drone) {
      if (droneAudio) {
        droneAudio.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.17);
        droneAudio.source = null;
      }
      return;
    }
    if (!droneAudio) {
      const rotor = ctx.createOscillator();
      rotor.type = 'triangle';
      const gain = ctx.createGain();
      gain.gain.value = 0;
      const pan = ctx.createStereoPanner?.();
      rotor.connect(gain);
      if (pan) gain.connect(pan).connect(output);
      else gain.connect(output);
      rotor.start();
      droneAudio = { rotor, gain, pan, source: null, distance: 0 };
    }
    const dx = drone.position.x - listener.x;
    const dz = drone.position.z - listener.z;
    const distance = Math.hypot(dx, drone.position.y - listener.y, dz);
    const level = Math.max(0, 1 - distance / 42);
    const approach = droneAudio.source === drone && dt > 0 ? (droneAudio.distance - distance) / dt : 0;
    const doppler = Math.max(-26, Math.min(26, approach * 0.8));
    const side = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(8, distance);
    const now = ctx.currentTime;
    droneAudio.rotor.frequency.setTargetAtTime(182 + doppler, now, 0.15);
    droneAudio.gain.gain.setTargetAtTime(level * level * 0.046, now, 0.15);
    droneAudio.pan?.pan.setTargetAtTime(side, now, 0.15);
    droneAudio.source = drone;
    droneAudio.distance = distance;
  }

  // Slice 10: ground-unit siren voices extend the drone-ambience distance/pan model
  // to the nearest 4 cop cars. Intensity follows the copBudget table; when the table
  // is missing, Wanted >= 2 falls back to a base wail.
  function sirenBudgetFor(wantedLevel, copBudget) {
    if (Array.isArray(copBudget)) {
      const idx = Math.max(0, Math.min(Math.floor(wantedLevel), copBudget.length - 1, 5));
      const v = Number(copBudget[idx]);
      if (Number.isFinite(v)) return Math.max(0, v);
    }
    return wantedLevel >= 2 ? 2 : 0;
  }

  function ensureSirenVoices() {
    if (sirenVoices || !ctx || ctx.state !== 'running') return sirenVoices;
    sirenVoices = [];
    for (let i = 0; i < 4; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(i % 2 === 0 ? 660 : 880, ctx.currentTime);
      const gain = ctx.createGain();
      gain.gain.value = 0;
      const pan = ctx.createStereoPanner?.();
      osc.connect(gain);
      if (pan) gain.connect(pan).connect(sfxBus || output);
      else gain.connect(sfxBus || output);
      osc.start();
      sirenVoices.push({ osc, gain, pan, source: null, distance: 0, phase: i });
    }
    return sirenVoices;
  }

  function updateGroundSirens(dt, wantedLevel, cops, listener, yaw, copBudget) {
    if (!canPlay()) return 0;
    const budget = sirenBudgetFor(wantedLevel, copBudget);
    if (wantedLevel < 2 || budget <= 0) {
      if (sirenVoices) {
        const now = ctx.currentTime;
        for (const v of sirenVoices) {
          v.gain.gain.setTargetAtTime(0, now, 0.12);
          v.source = null;
        }
      }
      return 0;
    }
    const voices = ensureSirenVoices();
    if (!voices) return 0;
    const now = ctx.currentTime;
    // Nearest-4 selection by XZ distance when listener/cops are known.
    let units = [];
    if (Array.isArray(cops) && cops.length && listener) {
      units = cops
        .map((c) => {
          const p = c?.position || c?.pos || c;
          if (!p) return null;
          const dx = (p.x ?? 0) - (listener.x ?? 0);
          const dz = (p.z ?? 0) - (listener.z ?? 0);
          const dy = (p.y ?? 0) - (listener.y ?? 0);
          return { cop: c, dx, dz, distance: Math.hypot(dx, dy, dz) };
        })
        .filter(Boolean)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 4);
    }
    const intensity = Math.max(0, Math.min(1.4, budget / 6));
    for (let i = 0; i < voices.length; i++) {
      const v = voices[i];
      const unit = units[i];
      if (unit) {
        const level = Math.max(0, 1 - unit.distance / 55);
        const side = yaw !== undefined && yaw !== null
          ? (unit.dx * Math.cos(yaw) - unit.dz * Math.sin(yaw)) / Math.max(8, unit.distance)
          : 0;
        const hi = (Math.floor(now / 0.65) + v.phase) % 2 === 0;
        v.osc.frequency.setTargetAtTime(hi ? 660 : 880, now, 0.06);
        v.gain.gain.setTargetAtTime(level * level * 0.05 * (0.5 + intensity), now, 0.12);
        v.pan?.pan.setTargetAtTime(Math.max(-1, Math.min(1, side)), now, 0.12);
        v.source = unit.cop;
        v.distance = unit.distance;
      } else if (!units.length) {
        // No positional data: voice 0 carries the legacy base wail; the rest stay silent.
        if (i === 0) {
          const hi = Math.floor(now / 0.65) % 2 === 0;
          v.osc.frequency.setTargetAtTime(hi ? 660 : 880, now, 0.06);
          v.gain.gain.setTargetAtTime(0.028 * (0.5 + intensity), now, 0.12);
          v.pan?.pan.setTargetAtTime(0, now, 0.12);
        } else {
          v.gain.gain.setTargetAtTime(0, now, 0.12);
          v.source = null;
        }
      } else {
        v.gain.gain.setTargetAtTime(0, now, 0.12);
        v.source = null;
      }
    }
    return intensity;
  }

  function silenceVehicleNodes() {
    if (!ctx) return;
    const now = ctx.currentTime;
    if (vehNodes) {
      vehNodes.engineGain.gain.setTargetAtTime(0, now, 0.05);
      vehNodes.driftGain.gain.setTargetAtTime(0, now, 0.04);
      vehNodes.boostGain.gain.setTargetAtTime(0, now, 0.05);
      vehNodes.flightGain.gain.setTargetAtTime(0, now, 0.05);
      vehNodes.tireGain.gain.setTargetAtTime(0, now, 0.05);
    }
    if (rainNodes) rainNodes.rainGain.gain.setTargetAtTime(0, now, 0.1);
    if (sirenVoices) {
      for (const v of sirenVoices) {
        v.gain.gain.setTargetAtTime(0, now, 0.1);
        v.source = null;
      }
    }
  }

  // Slice 10: engine-ready guard — new cues stay silent (never construct AudioContext)
  // when booting without a user gesture, so autoplay policy never throws.
  function canPlay() {
    return !!ctx && ctx.state === 'running' && !muted && !paused;
  }

  function emitAudioState() {
    const snapshot = { muted, paused, canPlay: canPlay(), canPlayVoices: !muted && !paused };
    for (const fn of audioStateListeners) {
      try { fn(snapshot); } catch { /* listener best-effort */ }
    }
  }

  function syncExternalVoices() {
    const active = !muted && !paused;
    const vol = Math.max(0, Math.min(1, masterVolume * voiceVolume));
    for (const clip of externalVoices) {
      if (!clip || typeof clip !== 'object') continue;
      try {
        if (!active) {
          if (!clip.paused && !clip.ended) clip._ggResume = true;
          clip.pause();
          clip.volume = 0;
        } else {
          clip.volume = vol;
          if (clip._ggResume && clip.paused && !clip.ended) {
            clip._ggResume = false;
            const p = clip.play();
            if (p?.catch) p.catch(() => {});
          }
        }
      } catch { /* DOM clip best-effort */ }
    }
  }

  function trackExternalVoice(clip) {
    if (!clip) return clip;
    externalVoices.add(clip);
    const drop = () => externalVoices.delete(clip);
    clip.addEventListener?.('ended', drop, { once: true });
    clip.addEventListener?.('error', drop, { once: true });
    syncExternalVoices();
    return clip;
  }

  function untrackExternalVoice(clip) {
    if (clip) externalVoices.delete(clip);
  }

  // Managed HTML Audio for player/NPC barks — mute/pause follows the Web Audio director.
  function playManagedClip(url, opts = {}) {
    if (muted || paused) return null;
    try {
      const clip = new Audio();
      clip.preload = opts.preload || 'none';
      clip.src = url;
      const vol = Math.max(0, Math.min(1, Number(opts.volume ?? masterVolume * voiceVolume) || 0));
      clip.volume = vol;
      trackExternalVoice(clip);
      const play = clip.play();
      if (play?.catch) play.catch(() => untrackExternalVoice(clip));
      return clip;
    } catch {
      return null;
    }
  }

  function setVoiceDuck(seconds = 0) {
    voiceDuckSec = Math.max(voiceDuckSec, Math.max(0, Number(seconds) || 0));
  }

  // Slice 10: one-shot synth that never creates/resumes a context on its own.
  function blip(freq, dur = 0.1, type = 'sine', vol = 0.06, endFreq = null, when = 0) {
    if (!canPlay()) return;
    const now = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain).connect(sfxBus || output);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function radioBlip(freq, dur = 0.1, type = 'sine', vol = 0.05, endFreq = null, when = 0) {
    if (!canPlay()) return;
    const now = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain).connect(radioBus || output);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function tone(freq, dur = 0.1, type = 'sawtooth', vol = 0.06, endFreq = null) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain).connect(output);
    osc.start(now);
    osc.stop(now + dur);
  }

  function playWeapon(idx) {
    if (idx === 0) {
      tone(150, 0.08, 'triangle', 0.10, 42); // Kinetic punch whoosh
      tone(88, 0.11, 'sine', 0.08, 36);
    } else if (idx === 1) {
      tone(540, 0.11, 'square', 0.068, 135); // Pulse Pistol
      tone(240, 0.06, 'triangle', 0.05, 80);
    } else if (idx === 2) {
      tone(440 + Math.random() * 45, 0.065, 'sawtooth', 0.052, 155); // Street SMG
    } else if (idx === 3) {
      tone(125, 0.20, 'sawtooth', 0.12, 38); // Riot Shotgun boom
      tone(310, 0.13, 'square', 0.065, 62);
      tone(72, 0.22, 'triangle', 0.10, 28);
    } else if (idx === 4) {
      tone(920, 0.24, 'triangle', 0.095, 190); // Rail Carbine crack
      tone(180, 0.18, 'sawtooth', 0.085, 55);
    } else {
      const sounds = [
        [280, 0.17, 'sine', 610], [440, 0.19, 'triangle', 880],
        [780, 0.25, 'sine', 310], [230, 0.12, 'triangle', 730],
        [950, 0.11, 'triangle', 225], [165, 0.25, 'sine', 65],
        [1020, 0.085, 'square', 350]
      ];
      const [frequency, duration, wave, ending] = sounds[idx - 5];
      tone(frequency, duration, wave, 0.055, ending);
    }
  }

  function playHitMarker(isKill = false) {
    if (isKill) {
      tone(1280, 0.06, 'triangle', 0.075, 1680);
      setTimeout(() => tone(1760, 0.09, 'sine', 0.065, 2040), 38);
    } else {
      tone(1120, 0.04, 'triangle', 0.055, 860);
    }
  }

  // Wet impact thump for flesh hits; heavier low end on kills.
  function playFleshHit(isKill = false) {
    const c = ensureCtx();
    if (!c || c.state !== 'running') return;
    tone(isKill ? 95 : 140, isKill ? 0.11 : 0.06, 'sawtooth', isKill ? 0.07 : 0.045, isKill ? 55 : 90);
    tone(isKill ? 210 : 280, isKill ? 0.08 : 0.045, 'triangle', isKill ? 0.055 : 0.035, isKill ? 70 : 150);
    if (isKill) setTimeout(() => tone(70, 0.14, 'sine', 0.06, 40), 28);
  }

  function playWeaponSwitch() {
    tone(420, 0.04, 'triangle', 0.04, 640);
  }

  function playReload() {
    tone(300, 0.05, 'square', 0.05, 180); // mag out click
    setTimeout(() => tone(520, 0.06, 'triangle', 0.055, 760), 90); // mag in clack
  }

  function playEmptyClick() {
    tone(190, 0.03, 'square', 0.045, 120); // dry-fire click
  }

  function playJump() {
    tone(190, 0.09, 'sine', 0.055, 360);
  }

  function playGroundContact(surface, strength, landing) {
    const c = ensureCtx();
    if (!c || c.state !== 'running') return;
    if (!contactNoise) {
      contactNoise = c.createBuffer(1, Math.ceil(c.sampleRate * 0.4), c.sampleRate);
      const samples = contactNoise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }

    const soft = surface === 'soft';
    const now = c.currentTime;
    const duration = (landing ? 0.13 : 0.065) + (soft ? 0.025 : 0);
    const source = c.createBufferSource();
    const filter = c.createBiquadFilter();
    const gain = c.createGain();
    source.buffer = contactNoise;
    filter.type = 'bandpass';
    filter.frequency.value = (soft ? 620 : 1700) * (0.85 + Math.random() * 0.3);
    filter.Q.value = soft ? 0.7 : 1.2;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.min(0.16, strength * (soft ? 0.085 : 0.13)), now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter).connect(gain).connect(output);
    source.start(now, Math.random() * 0.2, duration);
  }

  function playLand(intensity = 1, surface = 'hard') {
    playGroundContact(surface, intensity, true);
    tone(110, 0.09, 'triangle', Math.min(0.075, 0.035 * intensity), 42);
  }

  function playFootstep(sprint = false, surface = 'hard') {
    playGroundContact(surface, sprint ? 0.8 : 0.55, false);
    tone(95 + Math.random() * 25, 0.035, 'triangle', sprint ? 0.022 : 0.014, 50);
  }

  function playBoostStart() {
    tone(220, 0.18, 'sawtooth', 0.07, 540);
    tone(110, 0.24, 'triangle', 0.08, 280);
  }

  function playPlayerHit(shielded = false) {
    if (shielded) {
      tone(620, 0.09, 'sine', 0.07, 290);
      tone(220, 0.08, 'triangle', 0.06, 95);
    } else {
      tone(130, 0.14, 'sawtooth', 0.095, 44);
      tone(82, 0.16, 'triangle', 0.085, 32);
    }
  }

  function playStuntLand() {
    tone(130, 0.16, 'triangle', 0.10, 46);
    setTimeout(() => tone(520, 0.12, 'sine', 0.06, 780), 60);
  }

  function playCash() {
    tone(660, 0.09, 'sine', 0.07, 880);
    setTimeout(() => tone(990, 0.14, 'sine', 0.07, 1320), 65);
  }

  function playMissionComplete() {
    [440, 554.37, 659.25, 880].forEach((n, i) => {
      setTimeout(() => tone(n, 0.22, 'triangle', 0.08), i * 95);
    });
  }

  function playCrash(intensity = 1) {
    tone(95, 0.16, 'sawtooth', Math.min(0.12, 0.05 * intensity), 32);
  }

  function playExplosion() {
    tone(110, 0.55, 'sawtooth', 0.14, 24);
    tone(68, 0.72, 'triangle', 0.12, 18);
    setTimeout(() => tone(85, 0.35, 'square', 0.08, 22), 70);
  }

  function playRespray() {
    tone(320, 0.25, 'sine', 0.06, 980);
    setTimeout(() => tone(520, 0.28, 'triangle', 0.06, 1240), 140);
  }

  function playCarDoor() {
    tone(160, 0.08, 'triangle', 0.07, 70);
  }

  function playKickPush(spdN = 0.3) {
    if (!canPlay()) return;
    const f = 300 + spdN * 260 + Math.random() * 40;
    blip(f, 0.07, 'triangle', 0.05, f * 0.82);
    blip(140 + spdN * 60, 0.05, 'sine', 0.035, 90);
  }

  // FEEL: single guarded micro-feel cue (grind tick / near-miss whoosh / trick callout / pump puff).
  function playMicroFeel(kind, opt = 0) {
    if (!canPlay()) return;
    if (kind === 'grind') { blip(2400 + Math.random() * 900, 0.05, 'square', 0.022, 1400); }
    else if (kind === 'whoosh') { blip(320, 0.22, 'sawtooth', 0.05, 1400); blip(640, 0.18, 'sine', 0.035, 1800, 0.03); }
    else if (kind === 'trick') { blip(660, 0.09, 'triangle', 0.055, 990); blip(990, 0.12, 'triangle', 0.05, 1320, 0.08); }
    else if (kind === 'pump') { blip(180 + Number(opt) * 40, 0.09, 'sine', 0.035, 320); }
  }

  // Slice 10: new one-shot cues. Every one is engine-ready guarded (canPlay/blip),
  // so booting without a gesture stays silent and error-free. Callers should still
  // use optional chaining (audio.playAlarm?.()) for older engine builds.
  function playAlarm() {
    if (!canPlay()) return;
    alarmActive = true;
    alarmTimer = 6;
    for (let i = 0; i < 4; i++) {
      blip(i % 2 === 0 ? 740 : 554, 0.16, 'square', 0.055, null, i * 0.19);
      blip(i % 2 === 0 ? 370 : 277, 0.16, 'triangle', 0.05, null, i * 0.19);
    }
  }

  function playHonk(kind = 'car') {
    if (!canPlay()) return;
    if (kind === 'truck') {
      blip(174, 0.28, 'sawtooth', 0.08, 165);
      blip(220, 0.28, 'sawtooth', 0.07, 208);
    } else {
      blip(392, 0.16, 'square', 0.06, 370);
      blip(494, 0.16, 'square', 0.05, 466, 0.02);
    }
  }

  function playHotwire() {
    if (!canPlay()) return;
    blip(180, 0.05, 'square', 0.05, 90);
    blip(320, 0.05, 'square', 0.045, 140, 0.09);
    blip(240, 0.05, 'square', 0.05, 110, 0.18);
    blip(520, 0.22, 'sawtooth', 0.07, 760, 0.3); // starter catches
  }

  function playStarterCrank() {
    if (!canPlay()) return;
    for (let i = 0; i < 3; i++) {
      blip(95 + Math.random() * 15, 0.09, 'sawtooth', 0.075, 60, i * 0.12);
    }
    blip(160, 0.3, 'triangle', 0.06, 320, 0.38); // engine catches
  }

  function playBusted() {
    if (!canPlay()) return;
    [330, 262, 208, 156].forEach((n, i) => blip(n, 0.24, 'triangle', 0.075, n * 0.97, i * 0.16));
    blip(98, 0.5, 'sine', 0.08, 49, 0.1);
  }

  function playFareTick() {
    if (!canPlay()) return;
    blip(1320, 0.05, 'sine', 0.05, 1560);
  }

  function playWantedSting(stars = 1) {
    if (!canPlay()) return;
    const s = Math.max(1, Math.min(5, Math.floor(stars) || 1));
    const base = 220 * Math.pow(2, (s - 1) * 2 / 12);
    blip(base, 0.14, 'sawtooth', 0.08, base * 0.99);
    blip(base * 1.335, 0.16, 'sawtooth', 0.07, base * 1.33, 0.1);
    if (s >= 3) blip(base * 2, 0.2, 'square', 0.05, base * 1.99, 0.2);
  }

  function playCooldownClear() {
    if (!canPlay()) return;
    blip(660, 0.12, 'sine', 0.06, 660);
    blip(990, 0.2, 'sine', 0.06, 990, 0.11);
  }

  function playShard() {
    if (!canPlay()) return;
    blip(1568, 0.1, 'sine', 0.06, 2093);
    blip(2093, 0.16, 'sine', 0.05, 2637, 0.07);
  }

  function playGigAccept() {
    if (!canPlay()) return;
    blip(523.25, 0.12, 'triangle', 0.07);
    blip(783.99, 0.2, 'triangle', 0.07, null, 0.1);
  }

  function playGigFail() {
    if (!canPlay()) return;
    blip(311, 0.16, 'sawtooth', 0.06, 294);
    blip(208, 0.26, 'sawtooth', 0.06, 185, 0.14);
  }

  function playHeartbeat() {
    if (!canPlay()) return;
    blip(58, 0.1, 'sine', 0.11, 40);
    blip(52, 0.09, 'sine', 0.09, 38, 0.16);
  }

  function playUiClick() {
    if (!canPlay()) return;
    blip(880, 0.035, 'sine', 0.04, 660);
  }

  function playUiHover() {
    if (!canPlay()) return;
    blip(1320, 0.025, 'sine', 0.022, 1180);
  }

  function playPause(entering = true) {
    if (!canPlay()) return;
    if (entering) {
      blip(900, 0.22, 'sine', 0.055, 240);
      blip(300, 0.2, 'triangle', 0.04, 120, 0.02);
    } else {
      blip(240, 0.22, 'sine', 0.055, 900);
    }
  }

  function cycleRadio() {
    radioIdx = (radioIdx + 1) % RADIO_STATIONS.length;
    tone(740, 0.05, 'sine', 0.04, 520);
    return RADIO_STATIONS[radioIdx];
  }

  function setRadio(id) {
    const i = RADIO_STATIONS.findIndex((s) => s.id === id);
    if (i >= 0) radioIdx = i;
    tone(740, 0.05, 'sine', 0.04, 520);
    return RADIO_STATIONS[radioIdx];
  }

  // Slice 10: trailing extras stay optional so existing 9-arg callers keep working.
  // Accepts either a legacy heatState string or an object:
  // { heatState, cops, listener, yaw, copBudget, hpFrac, pursuit }
  function update(dt, inVehicle, speed, wantedLevel, isDrifting = false, isBoosting = false, vehicle = null, underPower = false, wetness = 0, extras = null) {
    if (muted || paused || !ctx || ctx.state !== 'running') {
      silenceVehicleNodes();
      return;
    }
    let heatState = typeof extras === 'string' ? extras : extras?.heatState;
    const cops = Array.isArray(extras) ? extras : extras?.cops;
    const listener = extras?.listener;
    const yaw = extras?.yaw;
    const copBudget = extras?.copBudget;
    const pursuit = extras?.pursuit ?? (wantedLevel >= 2);
    let hpFrac = extras?.hpFrac;
    if (!Number.isFinite(hpFrac) && vehicle && Number.isFinite(vehicle.hp) && Number.isFinite(vehicle.maxHp) && vehicle.maxHp > 0) {
      hpFrac = vehicle.hp / vehicle.maxHp;
    }

    // Continuous vehicle engine hum (low-pass filtered sawtooth + triangle sub), drift screech & turbo boost whoosh
    const nodes = ensureVehicleNodes();
    if (nodes) {
      const now = ctx.currentTime;
      const absSpeed = Math.abs(speed || 0);
      const spdNorm = Math.min(1.5, absSpeed / 36);

      if (inVehicle) {
        engineTime += dt;
        if (engineVehicle !== vehicle) {
          engineVehicle = vehicle;
          engineGear = 0;
        }
        const flying = !!vehicle?.spec.canFly;
        const boostAdd = isBoosting ? 1 : 0;
        const load = underPower ? 1 : 0;
        const speedRatio = absSpeed / (vehicle?.spec.maxSpeed || 48);
        while (engineGear < 4 && speedRatio > gearBoundaries[engineGear + 1] + 0.02) engineGear++;
        while (engineGear > 0 && speedRatio < gearBoundaries[engineGear] - 0.035) engineGear--;
        if (vehicle?.speed < 0) engineGear = 0;
        const lower = gearBoundaries[engineGear];
        const span = gearBoundaries[engineGear + 1] - lower;
        const revs = Math.max(0, Math.min(1.2, (speedRatio - lower) / span));
        const lift = flying ? Math.min(1, Math.max(0, vehicle.vy) / 20) : 0;
        const hull = vehicle ? vehicle.hp / vehicle.maxHp : 1;
        const roughness = Math.max(0, Math.min(1, (0.36 - hull) / 0.36));
        const sputter = (Math.sin(engineTime * 20) + 0.5 * Math.sin(engineTime * 43)) * roughness;
        // Engine profile by vehicle class (hover, sport/cyber, heavy, bike, standard)
        const maxSpd = vehicle?.spec?.maxSpeed || 48;
        const vName = String(vehicle?.spec?.name || vehicle?.spec?.id || '').toLowerCase();
        const isBike = vName.includes('bike') || vName.includes('cycle') || vName.includes('scoot') || vName.includes('deck') || vName.includes('zip-');
        const isMicroRide = !!vehicle?.spec?.isMicro || vName.includes('hover') || vName.includes('surf') || vName.includes('volt');
        void isMicroRide;
        const isHeavy = vName.includes('truck') || vName.includes('van') || vName.includes('riot') || maxSpd < 40;
        const isSport = !flying && !isHeavy && maxSpd >= 56;
        const profPitch = flying ? 1.0 : isBike ? 1.38 : isHeavy ? 0.72 : isSport ? 1.18 : 1.0;
        const profCutoff = flying ? 1.0 : isBike ? 1.25 : isHeavy ? 0.75 : isSport ? 1.3 : 1.0;

        const targetFreq = (flying
          ? 54 + spdNorm * 40 + lift * 23 + boostAdd * 22 + sputter * 6
          : 48 + revs * 88 + load * 10 + boostAdd * 18 + sputter * 9) * profPitch;
        const targetCutoff = (flying ? 145 + spdNorm * 155 : 155 + revs * 310 + load * 105) * profCutoff;
        const targetEngGain = (flying ? 0.017 : 0.022) + load * 0.01 + boostAdd * 0.007 + sputter * 0.004;
        nodes.flightGain.gain.setTargetAtTime(flying ? 0.01 + lift * 0.011 + spdNorm * 0.005 : 0, now, 0.08);
        nodes.tireFilter.frequency.setTargetAtTime(650 + spdNorm * 440 + wetness * 650, now, 0.1);
        nodes.tireGain.gain.setTargetAtTime(flying ? 0 : Math.min(0.025, spdNorm * (0.012 + wetness * 0.006)), now, 0.1);

        nodes.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
        nodes.engineSub.frequency.setTargetAtTime(targetFreq * 0.5, now, 0.08);
        nodes.engineFilter.frequency.setTargetAtTime(targetCutoff + boostAdd * 190, now, 0.08);
        nodes.engineGain.gain.setTargetAtTime(targetEngGain, now, 0.08);

        // Slice 10: skid intensity follows lateral slip when the vehicle reports it
        const slipRaw = vehicle?.lateralSlip ?? vehicle?.slip ?? vehicle?.driftAmount ?? (isDrifting ? 1 : 0);
        const slip = Math.max(0, Math.min(1.2, Number(slipRaw) || 0));
        const driftingNow = !flying && (Boolean(isDrifting) || slip > 0.15) && absSpeed > 4;
        nodes.driftFilter.frequency.setTargetAtTime(1480 + Math.min(420, absSpeed * 9), now, 0.07);
        nodes.driftGain.gain.setTargetAtTime(driftingNow ? Math.min(0.038, 0.010 + slip * 0.024) : 0, now, 0.06);

        // Subtle turbo boost whoosh when boosting
        const boostingNow = Boolean(isBoosting);
        nodes.boostFilter.frequency.setTargetAtTime(420 + spdNorm * 460, now, 0.08);
        nodes.turbineOsc.frequency.setTargetAtTime(260 + spdNorm * 260 + lift * 180, now, 0.09);
        nodes.boostGain.gain.setTargetAtTime(boostingNow ? 0.034 : 0, now, 0.07);

        // Slice 10: rain-on-canopy hiss tied to wetness (engine graph reused)
        if (rainNodes) {
          const wet = Math.max(0, Math.min(1, Number(wetness) || 0));
          rainNodes.rainFilter.frequency.setTargetAtTime(3400 + wet * 1600, now, 0.15);
          rainNodes.rainGain.gain.setTargetAtTime(wet * 0.02, now, 0.15);
        }
      } else {
        engineVehicle = null;
        engineGear = 0;
        silenceVehicleNodes();
      }
    }

    // Slice 10: rain-on-canopy hiss tied to wetness is driven inside the nodes block above.

    // Slice 10: wanted stings per star on escalation, cooldown-clear chime on clear
    if (wantedLevel !== lastWanted) {
      if (wantedLevel > lastWanted && wantedLevel >= 1) playWantedSting(wantedLevel);
      if (wantedLevel === 0 && lastWanted > 0) playCooldownClear();
      lastWanted = wantedLevel;
    }

    // Slice 10: positional ground-unit sirens (nearest 4 cop cars); intensity follows
    // the copBudget table with a Wanted >= 2 base wail when the table is missing.
    const sirenIntensity = updateGroundSirens(dt, wantedLevel, cops, listener, yaw, copBudget);
    if (wantedLevel >= 2 && sirenIntensity <= 0) {
      // Table explicitly budgets zero (or no voices yet): keep the legacy base wail.
      sirenTimer -= dt;
      if (sirenTimer <= 0) {
        sirenTimer = 0.65;
        const hi = Math.random() > 0.5;
        tone(hi ? 660 : 880, 0.55, 'sine', 0.025, hi ? 880 : 660);
      }
    } else {
      sirenTimer = Math.min(sirenTimer, 0.1);
    }

    // Slice 10: alarm ducks the radio bus by ~6dB during pursuit; the news station
    // ducks further under active sirens so broadcasts stay intelligible.
    if (alarmTimer > 0) {
      alarmTimer -= dt;
      if (alarmTimer <= 0) alarmActive = false;
    }
    if (!alarmActive && pursuit && wantedLevel >= 2) alarmActive = true;
    if (alarmActive && !(pursuit && wantedLevel >= 2)) alarmActive = alarmTimer > 0;
    if (voiceDuckSec > 0) voiceDuckSec = Math.max(0, voiceDuckSec - dt);
    const voiceDucking = voiceDuckSec > 0;

    const station = RADIO_STATIONS[radioIdx];
    if (radioBus) {
      let duck = alarmActive ? 0.5 : 1; // -6dB
      if (voiceDucking) duck *= 0.38;
      if (station.id === 'news' && (sirenIntensity > 0 || (wantedLevel >= 2 && pursuit))) duck *= 0.5;
      radioBus.gain.setTargetAtTime(duck * radioVolume, ctx.currentTime, 0.12);
    }
    if (engineBus && voiceDucking) {
      engineBus.gain.setTargetAtTime(0.58 * engineVolume, ctx.currentTime, 0.14);
    } else if (engineBus) {
      engineBus.gain.setTargetAtTime(engineVolume, ctx.currentTime, 0.14);
    }

    // Slice 10: low-HP heartbeat when hull/player fraction drops below 28%
    if (Number.isFinite(hpFrac) && hpFrac < 0.28) {
      heartbeatTimer -= dt;
      if (heartbeatTimer <= 0) {
        heartbeatTimer = 0.55 + hpFrac * 1.1;
        playHeartbeat();
      }
    } else {
      heartbeatTimer = 0;
    }

    // In-car Neo-DC multi-track generative radio (routed through the radio bus)
    if (inVehicle && station.bpm > 0) {
      const stepDur = 60 / station.bpm / 2;
      radioTimer -= dt;
      if (radioTimer <= 0) {
        radioTimer = stepDur;
        const step = radioStep % 16;
        const note = station.notes[radioStep % station.notes.length];
        const style = station.style || station.id;

        // Track 1: Kick / Sub-drum
        if (style === 'gogo' ? (step % 4 === 0 || step === 6 || step === 10 || step === 14) : (step % 4 === 0)) {
          radioBlip(style === 'cyber' ? 68 : 56, 0.11, 'sine', 0.032, 28);
        }
        // Track 2: Snare / Percussion
        if (style === 'gogo' ? (step % 4 === 2 || step === 7 || step === 11) : (step % 8 === 4)) {
          radioBlip(210, 0.07, 'triangle', 0.018, 95);
        }
        // Track 3: Hi-hat / Cowbell pulse
        if (style !== 'ambient' && style !== 'news' && (step % 2 === 1 || style === 'cyber')) {
          radioBlip(style === 'gogo' ? 880 : 1420, 0.03, 'square', 0.008, 620);
        }
        // Track 4: Bassline
        if (step % 2 === 0 || style === 'cyber') {
          radioBlip(note * 0.5, stepDur * 0.9, style === 'jazz' ? 'triangle' : 'sawtooth', 0.018, note * 0.495);
        }
        // Track 5: Lead / Pad melody
        const octave = (step % 8 === 0) ? 1 : (step % 3 === 0 ? 2 : 1);
        const leadDur = style === 'ambient' ? stepDur * 2.4 : stepDur * 0.85;
        radioBlip(note * octave, leadDur, station.wave, style === 'ambient' ? 0.016 : 0.02, note * octave * 0.992);
        radioStep++;
      }
    }
  }

  return {
    ensureCtx,
    playWeapon,
    updateDroneAmbience,
    playHitMarker,
    playFleshHit,
    playWeaponSwitch,
    playReload,
    playEmptyClick,
    playJump,
    playLand,
    playFootstep,
    playBoostStart,
    playPlayerHit,
    playStuntLand,
    playCash,
    playMissionComplete,
    playCrash,
    playExplosion,
    playRespray,
    playCarDoor,
    playKickPush,
    playMicroFeel,
    cycleRadio,
    setRadio,
    getStation: () => RADIO_STATIONS[radioIdx],
    // Slice 10: new cues (all engine-ready guarded; call with optional chaining)
    playAlarm,
    playHonk,
    playHotwire,
    playStarterCrank,
    playBusted,
    playFareTick,
    playWantedSting,
    playCooldownClear,
    playShard,
    playGigAccept,
    playGigFail,
    playHeartbeat,
    playUiClick,
    playUiHover,
    playPause,
    sirenBudgetFor,
    toggleMute: () => {
      muted = !muted;
      persistMute();
      if (output && ctx) output.gain.setTargetAtTime(muted || paused ? 0 : masterVolume, ctx.currentTime, 0.025);
      if (muted) silenceVehicleNodes();
      syncExternalVoices();
      emitAudioState();
      return muted;
    },
    isMuted: () => muted,
    isPaused: () => paused,
    canPlayVoices: () => !muted && !paused,
    onAudioStateChange: (fn) => {
      if (typeof fn === 'function') audioStateListeners.add(fn);
      return () => audioStateListeners.delete(fn);
    },
    routeVoiceOutput: () => (voiceBus && ctx ? voiceBus : output),
    trackExternalVoice,
    untrackExternalVoice,
    playManagedClip,
    setVoiceDuck,
    setMuted(value) {
      muted = !!value;
      persistMute();
      if (output && ctx) output.gain.setTargetAtTime(muted || paused ? 0 : masterVolume, ctx.currentTime, 0.025);
      if (muted) silenceVehicleNodes();
      syncExternalVoices();
      emitAudioState();
      return muted;
    },
    setPaused(value) {
      if (paused === value) return;
      paused = value;
      if (output && ctx) output.gain.setTargetAtTime(paused || muted ? 0 : masterVolume, ctx.currentTime, 0.025);
      if (paused) silenceVehicleNodes();
      syncExternalVoices();
      emitAudioState();
    },
    // Slice 10: master/radio/engine sub-mix gains
    setMasterVolume(v) {
      masterVolume = Math.max(0, Math.min(2, Number(v) || 0));
      if (output && ctx && !muted && !paused) output.gain.setTargetAtTime(masterVolume, ctx.currentTime, 0.025);
    },
    setRadioVolume(v) {
      radioVolume = Math.max(0, Math.min(2, Number(v) || 0));
      if (radioBus && ctx) radioBus.gain.setTargetAtTime(radioVolume, ctx.currentTime, 0.025);
    },
    setEngineVolume(v) {
      engineVolume = Math.max(0, Math.min(2, Number(v) || 0));
      if (engineBus && ctx) engineBus.gain.setTargetAtTime(engineVolume, ctx.currentTime, 0.025);
    },
    setVoiceVolume(v) {
      voiceVolume = Math.max(0, Math.min(2, Number(v) || 0));
      if (voiceBus && ctx) voiceBus.gain.setTargetAtTime(voiceVolume, ctx.currentTime, 0.025);
      syncExternalVoices();
    },
    getVolumes: () => ({ masterVolume, radioVolume, engineVolume, voiceVolume }),
  // Slice 10: save payload keys for Slice 13 settings-row writes
    getSavePayload: () => ({ muted, masterVolume, radioVolume, engineVolume, voiceVolume }),
    applySavePayload: (save) => {
      if (!save || typeof save !== 'object') return;
      if (typeof save.muted === 'boolean') muted = save.muted;
      if (Number.isFinite(save.masterVolume)) masterVolume = Math.max(0, Math.min(2, save.masterVolume));
      if (Number.isFinite(save.radioVolume)) radioVolume = Math.max(0, Math.min(2, save.radioVolume));
      if (Number.isFinite(save.engineVolume)) engineVolume = Math.max(0, Math.min(2, save.engineVolume));
      if (Number.isFinite(save.voiceVolume)) voiceVolume = Math.max(0, Math.min(2, save.voiceVolume));
      persistMute();
      if (output && ctx) output.gain.setTargetAtTime(muted || paused ? 0 : masterVolume, ctx.currentTime, 0.025);
      if (voiceBus && ctx) voiceBus.gain.setTargetAtTime(voiceVolume, ctx.currentTime, 0.025);
      syncExternalVoices();
    },
    getMuteStorageKey: () => MUTE_STORAGE_KEY,
    update
  };
}
