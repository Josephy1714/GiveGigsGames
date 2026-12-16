/**
 * Santa Race War — 100% Offline Procedural Web Audio Synthesizer
 * Pure Node-safe (all browser globals guarded). Zero external audio files.
 */

import { SURFACE_IDS } from '../contracts.js';
import { EVENT_TYPES } from '../core/events.js';
import { clamp } from '../core/math.js';

export const GEAR_THRESHOLDS_KMH = Object.freeze([0, 44, 82, 122, 164, 206, 265]);

export const SURFACE_AUDIO_PROFILES = Object.freeze({
  [SURFACE_IDS.ASPHALT]: { filterType: 'bandpass', freq: 720, q: 1.2, baseGain: 0.025, driftGain: 0.14 },
  [SURFACE_IDS.SNOW_DUSTED]: { filterType: 'lowpass', freq: 490, q: 0.9, baseGain: 0.068, driftGain: 0.19 },
  [SURFACE_IDS.BLACK_ICE]: { filterType: 'bandpass', freq: 2180, q: 4.1, baseGain: 0.042, driftGain: 0.18 },
  [SURFACE_IDS.BRIDGE_TIMBER]: { filterType: 'bandpass', freq: 310, q: 3.4, baseGain: 0.085, driftGain: 0.2 },
  [SURFACE_IDS.RUMBLE_CURB]: { filterType: 'bandpass', freq: 360, q: 2.8, baseGain: 0.09, driftGain: 0.19 },
  [SURFACE_IDS.DEEP_SNOW_OFFROAD]: { filterType: 'lowpass', freq: 340, q: 0.72, baseGain: 0.105, driftGain: 0.22 },
});

/**
 * Pure 6-gear RPM & oscillator frequency calculation for tests and synth loop.
 * @param {number} speedKmh
 * @param {object|number} [options]
 * @returns {{ gear: number, rpm: number, rpmNorm: number, subFreq: number, sawFreq: number, triFreq: number, turboFreq: number, turboGain: number }}
 */
export function computeEngineFreq(speedKmh, options = {}) {
  const speed = Math.max(0, Number(speedKmh) || 0);
  const opts = typeof options === 'number' ? { throttle: options } : (options || {});
  const throttle = clamp(Number(opts.throttle) || 0, 0, 1);
  const nitroActive = Boolean(opts.nitroActive || opts.boosting);
  const shiftDip = clamp(Number(opts.shiftDip) || 0, -0.15, 0.35);

  let gear = 1;
  for (let g = 1; g < GEAR_THRESHOLDS_KMH.length; g++) {
    if (speed >= GEAR_THRESHOLDS_KMH[g] && g < GEAR_THRESHOLDS_KMH.length - 1) {
      gear = g + 1;
    }
  }

  const low = GEAR_THRESHOLDS_KMH[gear - 1];
  const high = GEAR_THRESHOLDS_KMH[gear];
  const u = clamp((speed - low) / Math.max(1, high - low), 0, 1);

  const baseFloor = gear === 1 ? 0.18 : 0.30;
  const loadAdd = throttle * 0.09 + (nitroActive ? 0.13 : 0);
  const rpmNorm = clamp(baseFloor + u * (0.86 - baseFloor) + loadAdd - shiftDip, 0.14, 1.0);
  const rpm = Math.round(900 + rpmNorm * 6900);

  const sawFreq = Number((46 + rpmNorm * 132 + (gear - 1) * 5).toFixed(2));
  const subFreq = Number((sawFreq * 0.5).toFixed(2));
  const triFreq = Number((sawFreq * 2).toFixed(2));
  const turboFreq = Number((980 + rpmNorm * 1950 + (nitroActive ? 680 : 0)).toFixed(2));
  const turboGain = Number(clamp((rpmNorm - 0.35) * 0.12 + (nitroActive ? 0.08 : 0), 0, 0.18).toFixed(4));

  return { gear, rpm, rpmNorm, subFreq, sawFreq, triFreq, turboFreq, turboGain };
}

/**
 * Pure surface-aware tire noise filter parameters.
 */
export function computeSurfaceFilter(surfaceId, speedKmh, driftActive = false, grounded = true, phase = 0) {
  const profile = SURFACE_AUDIO_PROFILES[surfaceId] || SURFACE_AUDIO_PROFILES[SURFACE_IDS.ASPHALT];
  if (!grounded) {
    return { filterType: profile.filterType, freq: profile.freq, q: profile.q, gain: 0 };
  }
  const speedRatio = clamp((Number(speedKmh) || 0) / 180, 0, 1.3);
  let gain = speedRatio * profile.baseGain + (driftActive ? profile.driftGain * clamp(speedRatio + 0.25, 0.3, 1) : 0);
  let freq = profile.freq * (0.82 + speedRatio * 0.48 + (driftActive ? 0.22 : 0));

  if (surfaceId === SURFACE_IDS.BLACK_ICE) {
    // Crisp crystalline ice scrape shimmer
    const scrapeShimmer = 0.86 + 0.14 * Math.sin(phase * 34);
    freq *= 0.94 + 0.12 * Math.abs(Math.sin(phase * 19));
    gain *= scrapeShimmer;
  } else if (surfaceId === SURFACE_IDS.SNOW_DUSTED || surfaceId === SURFACE_IDS.DEEP_SNOW_OFFROAD) {
    // Granular snow crunch texture
    const crunch = 0.68 + 0.32 * Math.abs(Math.sin(phase * 15) * Math.cos(phase * 9));
    gain *= crunch;
  } else if (surfaceId === SURFACE_IDS.BRIDGE_TIMBER || surfaceId === SURFACE_IDS.RUMBLE_CURB) {
    // Rhythmic timber plank / curb clatter
    const clatter = 0.52 + 0.48 * Math.abs(Math.sin(phase * 24));
    gain *= clatter;
  }
  return {
    filterType: profile.filterType,
    freq: Math.round(freq),
    q: profile.q,
    gain: Number(clamp(gain, 0, 0.28).toFixed(4)),
  };
}

export class SynthAudio {
  /**
   * @param {{ AudioContext?: any, masterVol?: number, musicVol?: number, engineVol?: number, sfxVol?: number }} [opts]
   */
  constructor(opts = {}) {
    this._AudioContextCtor = opts.AudioContext || null;
    this._ctx = null;
    this._masterGain = null;
    this._musicGain = null;
    this._ambientGain = null;
    this._engineBusGain = null;
    this._sfxGain = null;

    // Continuous engine + turbo + tire noise nodes
    this._engineSub = null;
    this._engineSaw = null;
    this._engineTri = null;
    this._engineFilter = null;
    this._engineOutGain = null;
    this._turboOsc = null;
    this._turboGain = null;
    this._tireSrc = null;
    this._tireFilter = null;
    this._tireGain = null;

    this._prevGear = 1;
    this._shiftDip = 0;
    this._prevNitroActive = false;
    this._prevBoosting = false;
    this._prevDriftTier = 0;
    this._lastTimberStep = -1;

    this._volumes = {
      master: clamp(opts.masterVol ?? opts.master ?? 0.75, 0, 1),
      music: clamp(opts.musicVol ?? opts.music ?? 0.55, 0, 1),
      engine: clamp(opts.engineVol ?? opts.engine ?? 0.65, 0, 1),
      sfx: clamp(opts.sfxVol ?? opts.sfx ?? 0.8, 0, 1),
    };
    this._muted = false;
    this._unlocked = false;

    this._musicTimer = null;
    this._musicStep = 0;
    this._calmStep = 0;
    this._activeMusicMode = 'calm-menu';
    this._musicState = { playing: false, paused: false, finalLap: false, inMenu: true, menu: true };
    this._surfacePhase = 0;
    this._unsubs = [];
    this._unlockCleanup = null;
    this._visCleanup = null;
  }

  _getAudioContextClass() {
    if (this._AudioContextCtor) return this._AudioContextCtor;
    if (typeof window === 'undefined') return null;
    return window.AudioContext || window.webkitAudioContext || null;
  }

  _ensureContext() {
    if (this._ctx) {
      if (this._ctx.state === 'suspended' && typeof this._ctx.resume === 'function') {
        this._ctx.resume().catch(() => {});
      }
      return this._ctx;
    }

    const AC = this._getAudioContextClass();
    if (!AC) return null;

    const ctx = new AC();
    this._ctx = ctx;

    this._masterGain = ctx.createGain();
    this._masterGain.gain.value = this._muted ? 0 : this._volumes.master;
    this._masterGain.connect(ctx.destination);

    this._musicGain = ctx.createGain();
    this._musicGain.gain.value = this._volumes.music * 0.34;
    this._musicGain.connect(this._masterGain);

    this._ambientGain = ctx.createGain();
    this._ambientGain.gain.value = 0;
    this._ambientGain.connect(this._masterGain);

    this._engineBusGain = ctx.createGain();
    this._engineBusGain.gain.value = this._volumes.engine * 0.45;
    this._engineBusGain.connect(this._masterGain);

    this._sfxGain = ctx.createGain();
    this._sfxGain.gain.value = this._volumes.sfx * 0.85;
    this._sfxGain.connect(this._masterGain);

    // 6-gear sub-bass rumble + harmonic sawtooth + triangle engine synth
    this._engineSub = ctx.createOscillator();
    this._engineSub.type = 'sine';
    this._engineSub.frequency.value = 32.5;

    this._engineSaw = ctx.createOscillator();
    this._engineSaw.type = 'sawtooth';
    this._engineSaw.frequency.value = 65;

    this._engineTri = ctx.createOscillator();
    this._engineTri.type = 'triangle';
    this._engineTri.frequency.value = 130;

    this._engineFilter = ctx.createBiquadFilter();
    this._engineFilter.type = 'lowpass';
    this._engineFilter.frequency.value = 340;
    this._engineFilter.Q.value = 1.6;

    this._engineOutGain = ctx.createGain();
    this._engineOutGain.gain.value = 0;

    const subTrim = ctx.createGain();
    subTrim.gain.value = 0.62;

    const triTrim = ctx.createGain();
    triTrim.gain.value = 0.45;

    this._engineSub.connect(subTrim);
    subTrim.connect(this._engineFilter);
    this._engineSaw.connect(this._engineFilter);
    this._engineTri.connect(triTrim);
    triTrim.connect(this._engineFilter);
    this._engineFilter.connect(this._engineOutGain);
    this._engineOutGain.connect(this._engineBusGain);

    this._engineSub.start();
    this._engineSaw.start();
    this._engineTri.start();

    // Turbo whistle oscillator
    this._turboOsc = ctx.createOscillator();
    this._turboOsc.type = 'sine';
    this._turboOsc.frequency.value = 1100;
    this._turboGain = ctx.createGain();
    this._turboGain.gain.value = 0;
    this._turboOsc.connect(this._turboGain);
    this._turboGain.connect(this._engineBusGain);
    this._turboOsc.start();

    // Surface-aware filtered noise buffer for tires
    if (typeof ctx.createBuffer === 'function' && typeof ctx.createBufferSource === 'function') {
      const sampleRate = ctx.sampleRate || 44100;
      const len = sampleRate;
      const noiseBuf = ctx.createBuffer(1, len, sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this._tireSrc = ctx.createBufferSource();
      this._tireSrc.buffer = noiseBuf;
      this._tireSrc.loop = true;

      this._tireFilter = ctx.createBiquadFilter();
      this._tireFilter.type = 'bandpass';
      this._tireFilter.frequency.value = 700;
      this._tireFilter.Q.value = 1.2;

      this._tireGain = ctx.createGain();
      this._tireGain.gain.value = 0;

      this._tireSrc.connect(this._tireFilter);
      this._tireFilter.connect(this._tireGain);
      this._tireGain.connect(this._sfxGain);
      this._tireSrc.start();
    }

    return ctx;
  }

  unlock() {
    this._unlocked = true;
    const ctx = this._ensureContext();
    if (ctx) {
      this._syncGains();
      this._startMusicLoop();
    }
    return Boolean(ctx);
  }

  attachUnlockListeners(target = typeof window !== 'undefined' ? window : null) {
    if (!target || typeof target.addEventListener !== 'function') return () => {};
    if (this._unlockCleanup) return this._unlockCleanup;

    const cleanupUnlock = () => {
      if (this._unlockCleanup) {
        this._unlockCleanup();
        this._unlockCleanup = null;
      }
    };

    const handler = () => {
      this.unlock();
      if (this._ctx?.state === 'running') {
        cleanupUnlock();
      } else if (typeof this._ctx?.resume === 'function') {
        this._ctx.resume().then(() => {
          if (this._ctx?.state === 'running') cleanupUnlock();
        }).catch(() => {});
      }
    };
    const events = ['pointerdown', 'keydown', 'touchstart'];
    for (const ev of events) target.addEventListener(ev, handler, { passive: true });
    this._unlockCleanup = () => {
      for (const ev of events) target.removeEventListener(ev, handler);
    };

    if (!this._visCleanup && typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      const onVis = () => {
        if (!this._ctx) return;
        if (document.hidden) {
          this.stopContinuous();
          this._ctx.suspend?.().catch?.(() => {});
        } else if (this._unlocked && !this._muted) {
          this._ctx.resume?.().catch?.(() => {});
        }
      };
      document.addEventListener('visibilitychange', onVis);
      this._visCleanup = () => document.removeEventListener('visibilitychange', onVis);
    }

    return this._unlockCleanup;
  }

  setVolumes(vols = {}) {
    if (vols.master !== undefined || vols.masterVol !== undefined) {
      this._volumes.master = clamp(Number(vols.master ?? vols.masterVol) || 0, 0, 1);
    }
    if (vols.music !== undefined || vols.musicVol !== undefined) {
      this._volumes.music = clamp(Number(vols.music ?? vols.musicVol) || 0, 0, 1);
    }
    if (vols.engine !== undefined || vols.engineVol !== undefined) {
      this._volumes.engine = clamp(Number(vols.engine ?? vols.engineVol) || 0, 0, 1);
    }
    if (vols.sfx !== undefined || vols.sfxVol !== undefined) {
      this._volumes.sfx = clamp(Number(vols.sfx ?? vols.sfxVol) || 0, 0, 1);
    }
    this._syncGains();
  }

  getVolumes() {
    return { ...this._volumes };
  }

  setMuted(muted) {
    this._muted = Boolean(muted);
    this._syncGains();
    return this._muted;
  }

  isMuted() {
    return this._muted;
  }

  _syncGains() {
    if (!this._ctx) return;
    const now = this._ctx.currentTime || 0;
    const tc = 0.04;
    const paused = Boolean(this._musicState.paused);
    const musicActive = !this._muted && !paused;
    const pauseAmbientActive = !this._muted && paused;
    this._masterGain?.gain?.setTargetAtTime(this._muted ? 0 : this._volumes.master, now, tc);
    this._musicGain?.gain?.setTargetAtTime(musicActive ? this._volumes.music * 0.34 : 0, now, tc);
    this._ambientGain?.gain?.setTargetAtTime(pauseAmbientActive ? this._volumes.music * 0.24 : 0, now, 0.08);
    this._engineBusGain?.gain?.setTargetAtTime(this._volumes.engine * 0.45, now, tc);
    this._sfxGain?.gain?.setTargetAtTime(this._volumes.sfx * 0.85, now, tc);
  }

  /**
   * Immediately silence continuous oscillators and tire noise without losing volume settings.
   */
  stopContinuous() {
    this._prevNitroActive = false;
    this._prevBoosting = false;
    this._prevDriftTier = 0;
    this._lastTimberStep = -1;
    this._shiftDip = 0;
    if (!this._ctx) return;
    const now = this._ctx.currentTime || 0;
    this._engineOutGain?.gain?.setTargetAtTime(0, now, 0.02);
    this._turboGain?.gain?.setTargetAtTime(0, now, 0.02);
    this._tireGain?.gain?.setTargetAtTime(0, now, 0.02);
  }

  /**
   * Update continuous 6-gear engine synth, turbo whistle, and surface tire noise.
   * @param {{ speedKmh?: number, throttle?: number, nitroActive?: boolean, driftActive?: boolean, driftTier?: number, miniTurboTimer?: number, stuntBoostTimer?: number, grounded?: boolean, surfaceId?: string, active?: boolean, dt?: number }} state
   */
  updateEngine(state = {}) {
    const active = state.active !== false;
    const dt = clamp(Number(state.dt) || 1 / 60, 0, 0.1);
    const speedKmh = Math.max(0, Number(state.speedKmh) || 0);
    const nitroActive = Boolean(state.nitroActive);
    const boosting = Boolean(nitroActive || state.boosting || (state.miniTurboTimer || 0) > 0 || (state.stuntBoostTimer || 0) > 0);
    const surfaceId = state.surfaceId || SURFACE_IDS.ASPHALT;
    const grounded = state.grounded !== false;

    const baseEng = computeEngineFreq(speedKmh, {
      throttle: state.throttle ?? 0,
      nitroActive: boosting,
    });

    // Smooth gear-shift rev drop on upshift / subtle blip on downshift (skip while paused/muted/inactive)
    if (active && !this._muted && !this._musicState.paused) {
      if (baseEng.gear > this._prevGear && speedKmh > 25) {
        this._shiftDip = 0.22;
        if (this._ctx?.state === 'running') {
          this._noiseBurst(0.045, 760, 'lowpass', 0.06);
        }
      } else if (baseEng.gear < this._prevGear && speedKmh > 25) {
        this._shiftDip = -0.09;
      }
    } else {
      this._shiftDip = 0;
    }
    this._prevGear = baseEng.gear;
    this._shiftDip *= Math.max(0, 1 - dt * 5.4);
    if (Math.abs(this._shiftDip) < 0.004) this._shiftDip = 0;

    const eng = this._shiftDip !== 0
      ? computeEngineFreq(speedKmh, { throttle: state.throttle ?? 0, nitroActive: boosting, shiftDip: this._shiftDip })
      : baseEng;

    this._surfacePhase += (speedKmh / 3.6) * dt;
    const surf = computeSurfaceFilter(
      surfaceId,
      speedKmh,
      Boolean(state.driftActive),
      grounded,
      this._surfacePhase
    );

    if (!this._ctx || this._ctx.state !== 'running') {
      if (!active || this._muted || this._musicState.paused) {
        this.stopContinuous();
      } else {
        this._prevNitroActive = nitroActive;
        this._prevBoosting = boosting;
        this._prevDriftTier = state.driftActive ? clamp(Number(state.driftTier) || 0, 0, 3) : 0;
      }
      return { engine: eng, surface: surf };
    }

    const now = this._ctx.currentTime || 0;
    if (!active || this._muted || this._musicState.paused) {
      this.stopContinuous();
      return { engine: eng, surface: surf };
    }

    // Nitro ignition whoosh & turbo blow-off chirp
    if (!this._prevBoosting && boosting) {
      this.playNitroIgnite();
    } else if (this._prevNitroActive && !nitroActive && speedKmh > 55) {
      this.playTurboBlowOff();
    }
    this._prevNitroActive = nitroActive;
    this._prevBoosting = boosting;

    // Ascending drift-tier charge chimes (Blue -> Orange -> Magenta)
    const curTier = state.driftActive ? clamp(Number(state.driftTier) || 0, 0, 3) : 0;
    if (curTier > this._prevDriftTier && curTier >= 1) {
      this.playDriftTierCharge(curTier);
    }
    this._prevDriftTier = curTier;

    // Timber bridge hollow plank resonance pulse
    if (surfaceId === SURFACE_IDS.BRIDGE_TIMBER && grounded && speedKmh > 28) {
      const plankStep = Math.floor(this._surfacePhase * 0.65);
      if (plankStep !== this._lastTimberStep) {
        this._lastTimberStep = plankStep;
        this._tone(118, 0.045, 'triangle', 0.042, 74);
      }
    } else {
      this._lastTimberStep = -1;
    }

    const shiftTc = Math.abs(this._shiftDip) > 0.02 ? 0.068 : 0.042;
    this._engineSub?.frequency?.setTargetAtTime(eng.subFreq, now, shiftTc);
    this._engineSaw?.frequency?.setTargetAtTime(eng.sawFreq, now, shiftTc);
    this._engineTri?.frequency?.setTargetAtTime(eng.triFreq, now, shiftTc);
    this._engineFilter?.frequency?.setTargetAtTime(220 + eng.rpmNorm * 1020 + (boosting ? 240 : 0), now, 0.05);
    this._engineOutGain?.gain?.setTargetAtTime(0.08 + eng.rpmNorm * 0.16, now, 0.05);

    this._turboOsc?.frequency?.setTargetAtTime(eng.turboFreq, now, 0.05);
    this._turboGain?.gain?.setTargetAtTime(eng.turboGain, now, 0.05);

    if (this._tireFilter && this._tireGain) {
      this._tireFilter.type = surf.filterType;
      this._tireFilter.frequency.setTargetAtTime(surf.freq, now, 0.04);
      this._tireFilter.Q.setTargetAtTime(surf.q, now, 0.04);
      this._tireGain.gain.setTargetAtTime(surf.gain, now, 0.04);
    }

    return { engine: eng, surface: surf };
  }

  _tone(freq, dur, type = 'sine', gainVal = 0.18, slideTo = null, bus = 'sfx', delay = 0) {
    const ctx = this._ctx;
    if (!ctx || ctx.state !== 'running' || this._muted) return;
    const start = (ctx.currentTime || 0) + delay;
    const safeGain = Math.max(0.0002, Number(gainVal) || 0.0002);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), start);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + dur);
    }
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(safeGain, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    const targetBus = bus === 'ambient'
      ? (this._ambientGain || this._musicGain)
      : bus === 'music'
        ? this._musicGain
        : this._sfxGain;
    g.connect(targetBus);
    osc.onended = () => {
      osc.disconnect?.();
      g.disconnect?.();
    };
    osc.start(start);
    osc.stop(start + dur + 0.025);
  }

  _calmNote(freq, dur, type = 'sine', gainVal = 0.06, bus = 'ambient', delay = 0, attackSec = 0.08, cutoffHz = 1200) {
    const ctx = this._ctx;
    if (!ctx || ctx.state !== 'running' || this._muted) return;
    const start = (ctx.currentTime || 0) + delay;
    const atk = Math.min(attackSec, dur * 0.42);
    const safeGain = Math.max(0.0002, Number(gainVal) || 0.0002);
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), start);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(safeGain, start + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(filter);
    filter.connect(g);
    const targetBus = bus === 'ambient' ? (this._ambientGain || this._musicGain) : this._musicGain;
    g.connect(targetBus);
    osc.onended = () => {
      osc.disconnect?.();
      filter.disconnect?.();
      g.disconnect?.();
    };
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  _noiseBurst(dur, filterFreq = 2400, filterType = 'highpass', gainVal = 0.12, bus = 'sfx', delay = 0) {
    const ctx = this._ctx;
    if (!ctx || ctx.state !== 'running' || this._muted || !this._tireSrc?.buffer) return;
    const start = (ctx.currentTime || 0) + delay;
    const safeGain = Math.max(0.0002, Number(gainVal) || 0.0002);
    const src = ctx.createBufferSource();
    src.buffer = this._tireSrc.buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, start);
    const g = ctx.createGain();
    g.gain.setValueAtTime(safeGain, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(bus === 'music' ? this._musicGain : this._sfxGain);
    src.onended = () => {
      src.disconnect?.();
      filter.disconnect?.();
      g.disconnect?.();
    };
    src.start(start);
    src.stop(start + dur + 0.02);
  }

  playCountdown(step = 3) {
    if (step === 'go' || step === 0) {
      this._tone(880, 0.34, 'triangle', 0.22, 1046.5);
      this._tone(587.33, 0.34, 'square', 0.10, null);
    } else {
      const freq = step === 1 ? 523.25 : 440;
      this._tone(freq, 0.15, 'square', 0.14);
    }
  }

  playPickup(type = 'item') {
    if (type === 'coin') {
      this._tone(987.77, 0.07, 'triangle', 0.15);
      this._tone(1318.51, 0.12, 'sine', 0.16, null, 'sfx', 0.06);
      return;
    }
    // Sleigh-bell holiday item pickup jingle
    this._tone(659.25, 0.08, 'triangle', 0.15, null, 'sfx', 0);
    this._tone(783.99, 0.08, 'triangle', 0.15, null, 'sfx', 0.06);
    this._tone(1046.5, 0.16, 'sine', 0.18, null, 'sfx', 0.12);
    this._noiseBurst(0.09, 6200, 'highpass', 0.06, 'sfx', 0.12);
  }

  playItemUse(itemId = '') {
    if (itemId === 'emp_aurora') {
      this._tone(960, 0.14, 'sawtooth', 0.16, 420);
      this._tone(540, 0.24, 'sine', 0.18, 1280, 'sfx', 0.08);
      this._noiseBurst(0.24, 3800, 'bandpass', 0.15);
    } else if (itemId === 'snowball_quake') {
      this._tone(135, 0.34, 'triangle', 0.24, 48);
      this._noiseBurst(0.26, 720, 'lowpass', 0.20);
    } else if (itemId === 'eggnog_slick') {
      this._tone(420, 0.12, 'sine', 0.14, 240);
      this._noiseBurst(0.11, 1400, 'bandpass', 0.10, 'sfx', 0.04);
    } else if (itemId === 'zipper_rocket' || itemId === 'hyper_shunt') {
      this._tone(210, 0.32, 'sawtooth', 0.18, 860);
      this._noiseBurst(0.28, 1300, 'bandpass', 0.18);
    } else if (itemId.includes('freeze') || itemId.includes('blizzard')) {
      this._tone(1180, 0.24, 'sine', 0.18, 1760);
      this._noiseBurst(0.22, 3200, 'bandpass', 0.14);
    } else if (itemId.includes('shield') || itemId.includes('magnet')) {
      this._tone(340, 0.25, 'triangle', 0.18, 680);
      this._tone(510, 0.2, 'sine', 0.12, 820, 'sfx', 0.06);
    } else if (itemId.includes('rush') || itemId.includes('dash')) {
      this._tone(240, 0.3, 'sawtooth', 0.16, 740);
      this._noiseBurst(0.25, 900, 'bandpass', 0.16);
    } else {
      this._tone(480, 0.18, 'sawtooth', 0.16, 210);
      this._noiseBurst(0.12, 1600, 'bandpass', 0.12);
    }
  }

  playNitroIgnite() {
    this._noiseBurst(0.28, 1150, 'bandpass', 0.16);
    this._tone(165, 0.22, 'sawtooth', 0.14, 540);
    this._tone(920, 0.18, 'sine', 0.08, 2240);
  }

  playTurboBlowOff() {
    this._tone(2420, 0.07, 'sine', 0.085, 1340);
    this._tone(1960, 0.06, 'sine', 0.055, 1080, 'sfx', 0.055);
    this._noiseBurst(0.11, 3600, 'bandpass', 0.085);
  }

  playDriftTierCharge(tier = 1) {
    const t = clamp(Number(tier) || 1, 1, 3);
    if (t === 1) {
      this._tone(523.25, 0.09, 'sine', 0.11, null, 'sfx', 0);
      this._tone(659.25, 0.13, 'triangle', 0.12, null, 'sfx', 0.045);
    } else if (t === 2) {
      this._tone(783.99, 0.09, 'sine', 0.12, null, 'sfx', 0);
      this._tone(987.77, 0.15, 'triangle', 0.13, null, 'sfx', 0.045);
    } else {
      this._tone(1046.5, 0.09, 'sine', 0.13, null, 'sfx', 0);
      this._tone(1318.51, 0.1, 'triangle', 0.13, null, 'sfx', 0.045);
      this._tone(1567.98, 0.18, 'sine', 0.14, null, 'sfx', 0.09);
      this._noiseBurst(0.06, 6800, 'highpass', 0.04, 'sfx', 0.09);
    }
  }

  playDriftMiniTurbo(tier = 1) {
    const t = clamp(Number(tier) || 1, 1, 3);
    const notes = t === 1
      ? [523.25, 659.25]
      : t === 2
        ? [659.25, 783.99, 987.77]
        : [783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((f, i) => {
      this._tone(f, 0.12 + i * 0.03, i % 2 === 0 ? 'triangle' : 'sine', 0.16, f * 1.12, 'sfx', i * 0.045);
    });
    this._noiseBurst(0.18 + t * 0.04, 1400 + t * 380, 'bandpass', 0.11 + t * 0.02);
  }

  playCombatHit(strength = 0.7) {
    const s = clamp(Number(strength) || 0.7, 0.2, 1.5);
    this._tone(160 + s * 40, 0.14, 'sawtooth', 0.18 * s, 52);
    this._noiseBurst(0.11, 1200, 'lowpass', 0.14 * s);
  }

  playHeavyRam(strength = 1) {
    const s = clamp(Number(strength) || 1, 0.4, 1.5);
    this._tone(95, 0.31, 'triangle', 0.3 * s, 29);
    this._tone(240, 0.13, 'sawtooth', 0.15 * s, 69);
    this._tone(690, 0.11, 'triangle', 0.075 * s, 340, 'sfx', 0.024);
    this._noiseBurst(0.065, 2600, 'bandpass', 0.23 * s);
    this._noiseBurst(0.24, 880, 'lowpass', 0.17 * s);
  }

  playKO() {
    this._tone(130, 0.42, 'sawtooth', 0.26, 30);
    this._tone(587.33, 0.16, 'triangle', 0.16, null, 'sfx', 0.08);
    this._tone(880, 0.26, 'sine', 0.18, null, 'sfx', 0.18);
  }

  playStuntLand() {
    this._tone(587.33, 0.1, 'triangle', 0.14);
    this._tone(880, 0.18, 'sine', 0.16, null, 'sfx', 0.07);
  }

  playLapComplete(isFinalLap = false) {
    this.setMusicState({ finalLap: Boolean(isFinalLap) });
    this._tone(523.25, 0.11, 'triangle', 0.16, null, 'sfx', 0);
    this._tone(659.25, 0.11, 'triangle', 0.16, null, 'sfx', 0.09);
    this._tone(783.99, 0.16, 'triangle', 0.18, null, 'sfx', 0.18);
    if (isFinalLap) {
      this._tone(1046.5, 0.34, 'sine', 0.22, null, 'sfx', 0.27);
    }
  }

  playRaceFinish(rank = 1) {
    const notes = rank <= 3
      ? [523.25, 659.25, 783.99, 1046.5]
      : [392.0, 493.88, 587.33, 659.25];
    notes.forEach((f, i) => {
      this._tone(f, i === notes.length - 1 ? 0.45 : 0.14, 'triangle', 0.18, null, 'sfx', i * 0.11);
    });
  }

  playUiClick() {
    this._tone(680, 0.05, 'sine', 0.09, 820);
  }

  _resolveMusicMode() {
    if (this._musicState.paused) return 'calm-pause';
    if (this._musicState.inMenu || !this._musicState.playing) return 'calm-menu';
    return this._musicState.finalLap ? 'race-final' : 'race';
  }

  getMusicMode() {
    return {
      mode: this._activeMusicMode || this._resolveMusicMode(),
      timerActive: Boolean(this._musicTimer),
      calmStep: this._calmStep,
      raceStep: this._musicStep,
      muted: this._muted,
    };
  }

  setMusicState(next = {}) {
    const prevMode = this._activeMusicMode || this._resolveMusicMode();
    const prevPaused = this._musicState.paused;

    Object.assign(this._musicState, next);
    if (next.inMenu !== undefined) {
      this._musicState.menu = Boolean(next.inMenu);
      this._musicState.inMenu = Boolean(next.inMenu);
    } else if (next.menu !== undefined) {
      this._musicState.inMenu = Boolean(next.menu);
    }

    const nextMode = this._resolveMusicMode();
    this._activeMusicMode = nextMode;

    if (this._musicState.paused) {
      this.stopContinuous();
    }
    this._syncGains();

    if (this._unlocked && this._ctx && (!this._musicTimer || prevMode !== nextMode || prevPaused !== this._musicState.paused)) {
      if (prevMode !== nextMode) {
        this._stopMusicLoop();
      }
      if (!this._musicTimer) {
        this._startMusicLoop();
      }
    }
  }

  _startMusicLoop() {
    if (this._musicTimer || typeof setInterval === 'undefined') return;
    const mode = this._resolveMusicMode();
    this._activeMusicMode = mode;

    // 1. Calm Original Winter Ambient Suite (used smoothly across Pause & Menus, Fmaj7 -> C/E -> Dm9 -> Bbmaj7 -> Gm9 -> F/A -> Bb6 -> C9sus4)
    if (mode === 'calm-pause' || mode === 'calm-menu') {
      const bus = mode === 'calm-pause' ? 'ambient' : 'music';
      const padChords = [
        [174.61, 261.63, 329.63], // Fmaj7 low pad
        [164.81, 261.63, 392.0],  // C/E pad
        [146.83, 220.0, 329.63],  // Dm9 pad
        [116.54, 233.08, 293.66], // Bbmaj7 pad
        [196.0, 293.66, 349.23],  // Gm9 pad
        [110.0, 220.0, 329.63],   // Fmaj7/A pad
        [116.54, 174.61, 293.66], // Bb6 pad
        [130.81, 196.0, 293.66],  // C9sus4 pad
      ];
      // Original gentle felt-piano / winter celesta arpeggio phrases (8 bars x 4 steps = 32 steps)
      const pianoNotes = [
        349.23, 440.0, 523.25, 659.25,
        392.0, 523.25, 659.25, 587.33,
        329.63, 440.0, 587.33, 698.46,
        349.23, 466.16, 587.33, 523.25,
        293.66, 392.0, 466.16, 587.33,
        329.63, 440.0, 523.25, 698.46,
        349.23, 466.16, 587.33, 783.99,
        392.0, 523.25, 587.33, 659.25,
      ];
      const bellOvertones = [
        1046.5, 0, 0, 1318.51,
        0, 0, 1174.66, 0,
        1046.5, 0, 0, 0,
        932.33, 0, 1174.66, 0,
        0, 0, 1046.5, 0,
        1318.51, 0, 0, 0,
        1174.66, 0, 1567.98, 0,
        0, 1046.5, 0, 0,
      ];

      this._musicTimer = setInterval(() => {
        if (!this._ctx || this._ctx.state !== 'running' || this._muted || this._volumes.music <= 0.005) return;
        const curMode = this._resolveMusicMode();
        if (curMode !== 'calm-pause' && curMode !== 'calm-menu') return;
        const activeBus = curMode === 'calm-pause' ? 'ambient' : 'music';

        const step = this._calmStep++;
        const chordIdx = Math.floor((step % 32) / 4);
        if (step % 4 === 0) {
          const chord = padChords[chordIdx];
          for (let k = 0; k < chord.length; k++) {
            this._calmNote(chord[k], 1.75, k === 0 ? 'sine' : 'triangle', 0.042, activeBus, k * 0.03, 0.3, 760);
          }
        }

        const pFreq = pianoNotes[step % pianoNotes.length];
        if (pFreq > 0) {
          this._calmNote(pFreq, 0.88, 'triangle', 0.064, activeBus, 0, 0.055, 1320);
        }

        const bFreq = bellOvertones[step % bellOvertones.length];
        if (bFreq > 0) {
          this._calmNote(bFreq, 1.05, 'sine', 0.026, activeBus, 0.14, 0.03, 2100);
        }
      }, 420);
      return;
    }

    // 2. High-energy gameplay synthwave loop (active racing & final-lap boost)
    const bassLoop = [
      130.81, 130.81, 155.56, 174.61, 146.83, 146.83, 174.61, 196.0,
      110.0, 110.0, 174.61, 196.0, 130.81, 196.0, 174.61, 196.0,
    ];
    const leadLoop = [
      523.25, 622.25, 587.33, 523.25, 659.25, 587.33, 523.25, 493.88,
      523.25, 659.25, 783.99, 659.25, 587.33, 622.25, 659.25, 783.99,
    ];
    const harmonyLoop = [
      392.0, 466.16, 440.0, 392.0, 523.25, 440.0, 392.0, 349.23,
      392.0, 523.25, 659.25, 523.25, 440.0, 493.88, 523.25, 587.33,
    ];
    const intervalMs = mode === 'race-final' ? 155 : 200;

    this._musicTimer = setInterval(() => {
      if (!this._ctx || this._ctx.state !== 'running' || this._muted || this._volumes.music <= 0.005) return;
      if (this._musicState.paused) return;

      const step = this._musicStep++;
      const isFinal = Boolean(this._musicState.finalLap);
      const bass = bassLoop[step % bassLoop.length];
      this._tone(bass, 0.16, 'sawtooth', 0.15, null, 'music');
      this._tone(bass * 0.5, 0.18, 'triangle', 0.10, null, 'music');

      if (step % 2 === 0) {
        const idx = (step >> 1) % leadLoop.length;
        const octaveMult = isFinal ? 2.0 : 1.0;
        this._tone(leadLoop[idx] * octaveMult, 0.14, 'triangle', 0.11, null, 'music');
        this._tone(harmonyLoop[idx], 0.15, 'sine', 0.075, null, 'music');
      }

      // Sleigh-bell shimmer + crystalline bell sparkle
      if (step % 2 === 1) {
        this._noiseBurst(0.045, 7400, 'highpass', isFinal ? 0.085 : 0.045, 'music');
        if (this._musicState.playing || isFinal) {
          this._tone(isFinal ? 3135.96 : 2637.02, 0.055, 'sine', isFinal ? 0.05 : 0.03, null, 'music');
        }
      }
      if (isFinal && step % 4 === 0) {
        const counter = leadLoop[(step >> 1) % leadLoop.length] * 1.5;
        this._tone(counter, 0.12, 'sine', 0.085, null, 'music');
      }
    }, intervalMs);
  }

  _stopMusicLoop() {
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
  }

  /**
   * Bind EventBus events automatically with optional player ownership filtering.
   * @param {import('../core/events.js').EventBus} eventBus
   * @param {{ isPlayerId?: (id: string) => boolean }} [options]
   */
  bindEvents(eventBus, options = {}) {
    if (!eventBus || typeof eventBus.on !== 'function') return () => {};
    const isPlayerId = typeof options.isPlayerId === 'function' ? options.isPlayerId : null;
    const isPlayerPayload = (p) => {
      if (!p) return false;
      if (p.isPlayer !== undefined) return Boolean(p.isPlayer);
      if (isPlayerId && p.vehicleId !== undefined) return Boolean(isPlayerId(p.vehicleId));
      return true;
    };
    const isInvolvedPlayerHit = (p) => {
      if (!p) return false;
      if (p.attackerIsPlayer || p.victimIsPlayer || p.isPlayer) return true;
      if (!isPlayerId) return true;
      const vid = p.victimId ?? p.targetId;
      return Boolean((p.attackerId && isPlayerId(p.attackerId)) || (vid && isPlayerId(vid)));
    };

    const unsubs = [
      eventBus.on(EVENT_TYPES.ITEM_PICKUP, (p) => {
        if (!isPlayerPayload(p)) return;
        this.playPickup(p?.type || 'item');
      }),
      eventBus.on(EVENT_TYPES.ITEM_USE, (p) => {
        if (!isPlayerPayload(p)) return;
        this.playItemUse(p?.itemId || '');
      }),
      eventBus.on(EVENT_TYPES.DRIFT_TURBO, (p) => {
        if (!isPlayerPayload(p)) return;
        this.playDriftMiniTurbo(p?.tier || 1);
      }),
      eventBus.on(EVENT_TYPES.VEHICLE_HIT, (p) => {
        if (!p || p.isHeavyRam || p.source === 'heavy_ram' || p.source?.isHeavyRam) return;
        if (!isInvolvedPlayerHit(p)) return;
        this.playCombatHit(p?.strength || 0.7);
      }),
      eventBus.on(EVENT_TYPES.HEAVY_RAM, (p) => {
        if (!isInvolvedPlayerHit(p)) return;
        this.playHeavyRam(p?.strength || 1);
      }),
      eventBus.on(EVENT_TYPES.KO, (p) => {
        if (!p) return;
        const playerKO = Boolean(p.attackerIsPlayer || p.victimIsPlayer || (isPlayerId && p.victimId && isPlayerId(p.victimId)));
        if (!playerKO) return;
        this.playKO();
      }),
      eventBus.on(EVENT_TYPES.STUNT_LAND, (p) => {
        if (!isPlayerPayload(p)) return;
        this.playStuntLand();
      }),
      eventBus.on(EVENT_TYPES.LAP_COMPLETE, (p) => {
        if (!p) return;
        const playerLap = p.isPlayer === true || (isPlayerId && p.vehicleId && isPlayerId(p.vehicleId)) || (!isPlayerId && p.isPlayer !== false);
        if (!playerLap) return;
        this.playLapComplete(Boolean(p.finalLap ?? p.isFinalLap));
      }),
    ];
    this._unsubs.push(...unsubs);
    return () => unsubs.forEach((u) => u());
  }

  dispose() {
    this.stopContinuous();
    this._stopMusicLoop();
    this._unsubs.forEach((u) => u());
    this._unsubs.length = 0;
    if (this._unlockCleanup) {
      this._unlockCleanup();
      this._unlockCleanup = null;
    }
    if (this._visCleanup) {
      this._visCleanup();
      this._visCleanup = null;
    }
    if (this._ctx && typeof this._ctx.close === 'function') {
      this._ctx.close().catch(() => {});
    }
    this._ctx = null;
  }
}
