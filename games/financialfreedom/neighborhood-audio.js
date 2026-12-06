(() => {
    'use strict';

    const PREFS_KEY = 'financialfreedom:audio';
    const DEFAULT_PREFS = { muted: false, music: false, volume: 0.45 };

    let ctx = null;
    let masterGain = null;
    let musicTimer = null;
    let musicStep = 0;
    let prefs = loadPrefs();

    function loadPrefs() {
        try {
            const raw = window.localStorage.getItem(PREFS_KEY);
            if (!raw) return { ...DEFAULT_PREFS };
            const parsed = JSON.parse(raw);
            return {
                muted: Boolean(parsed.muted),
                music: Boolean(parsed.music),
                volume: Number.isFinite(parsed.volume) ? Math.max(0, Math.min(1, parsed.volume)) : DEFAULT_PREFS.volume
            };
        } catch {
            return { ...DEFAULT_PREFS };
        }
    }

    function savePrefs() {
        try {
            window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
        } catch {
            // Storage may be disabled in guest or restricted sessions.
        }
    }

    function ensureContext() {
        if (ctx) return ctx;
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return null;
        try {
            ctx = new Ctor();
            masterGain = ctx.createGain();
            masterGain.gain.value = prefs.muted ? 0 : prefs.volume;
            masterGain.connect(ctx.destination);
            return ctx;
        } catch {
            ctx = null;
            return null;
        }
    }

    function unlock() {
        const audio = ensureContext();
        if (!audio) return false;
        if (audio.state === 'suspended') {
            audio.resume().catch(() => {});
        }
        if (prefs.music && !prefs.muted && !musicTimer) {
            startMusicLoop();
        }
        return true;
    }

    function tone(freq, startOffset, duration, type = 'sine', gainPeak = 0.18, endFreq = null) {
        if (prefs.muted) return;
        const audio = ensureContext();
        if (!audio || audio.state === 'suspended') return;
        const t0 = audio.currentTime + startOffset;
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(Math.max(40, freq), t0);
        if (endFreq && endFreq > 0) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration);
        }
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(0.015, duration * 0.25));
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(t0);
        osc.stop(t0 + duration + 0.02);
    }

    function play(soundName) {
        if (prefs.muted) return;
        unlock();
        switch (soundName) {
            case 'click':
                tone(540, 0, 0.045, 'triangle', 0.08, 420);
                break;
            case 'cash':
                tone(659.25, 0, 0.09, 'triangle', 0.16);
                tone(880, 0.06, 0.16, 'sine', 0.18);
                tone(1318.5, 0.12, 0.22, 'sine', 0.12);
                break;
            case 'transfer':
                tone(392, 0, 0.09, 'sine', 0.13, 523.25);
                tone(523.25, 0.07, 0.14, 'triangle', 0.13, 659.25);
                break;
            case 'atm':
                tone(987.77, 0, 0.055, 'square', 0.06);
                tone(1174.66, 0.07, 0.055, 'square', 0.06);
                tone(1318.51, 0.14, 0.11, 'triangle', 0.11);
                break;
            case 'stamp':
                tone(220, 0, 0.07, 'triangle', 0.2, 140);
                tone(330, 0.04, 0.09, 'sine', 0.12);
                break;
            case 'fanfare':
                tone(523.25, 0, 0.11, 'triangle', 0.16);
                tone(659.25, 0.09, 0.11, 'triangle', 0.16);
                tone(783.99, 0.18, 0.12, 'triangle', 0.17);
                tone(1046.5, 0.28, 0.3, 'sine', 0.19);
                break;
            case 'error':
                tone(240, 0, 0.12, 'sawtooth', 0.07, 190);
                tone(185, 0.1, 0.15, 'triangle', 0.09, 150);
                break;
            case 'rest':
                tone(440, 0, 0.22, 'sine', 0.11);
                tone(554.37, 0.12, 0.24, 'sine', 0.1);
                tone(659.25, 0.24, 0.35, 'sine', 0.09);
                break;
            case 'step':
                tone(175 + (Math.random() * 24 - 12), 0, 0.032, 'triangle', 0.035, 110);
                break;
            case 'engine':
                tone(110, 0, 0.18, 'sawtooth', 0.045, 145);
                tone(165, 0.04, 0.14, 'triangle', 0.04, 210);
                break;
            case 'event':
                tone(587.33, 0, 0.1, 'sine', 0.14);
                tone(783.99, 0.08, 0.18, 'triangle', 0.14);
                break;
            default:
                tone(480, 0, 0.05, 'sine', 0.07);
                break;
        }
    }

    const MARIMBA_PATTERN = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 392.0, 440.0, 523.25, 440.0, 349.23];

    function startMusicLoop() {
        stopMusicLoop();
        if (prefs.muted || !prefs.music) return;
        musicTimer = window.setInterval(() => {
            if (prefs.muted || !prefs.music || !ctx || ctx.state !== 'running') return;
            const note = MARIMBA_PATTERN[musicStep % MARIMBA_PATTERN.length];
            musicStep += 1;
            tone(note, 0, 0.28, 'sine', 0.045);
            if (musicStep % 4 === 1) {
                tone(note * 0.5, 0, 0.42, 'triangle', 0.03);
            }
        }, 560);
    }

    function stopMusicLoop() {
        if (musicTimer) {
            window.clearInterval(musicTimer);
            musicTimer = null;
        }
    }

    function setMuted(muted) {
        prefs.muted = Boolean(muted);
        if (masterGain && ctx) {
            masterGain.gain.setTargetAtTime(prefs.muted ? 0 : prefs.volume, ctx.currentTime, 0.02);
        }
        if (prefs.muted) stopMusicLoop();
        else if (prefs.music) {
            unlock();
            startMusicLoop();
        }
        savePrefs();
        return getPrefs();
    }

    function setMusic(enabled) {
        prefs.music = Boolean(enabled);
        if (prefs.music && !prefs.muted) {
            unlock();
            startMusicLoop();
        } else {
            stopMusicLoop();
        }
        savePrefs();
        return getPrefs();
    }

    function getPrefs() {
        return { ...prefs };
    }

    window.FFAudio = { unlock, play, setMuted, setMusic, getPrefs };
})();
