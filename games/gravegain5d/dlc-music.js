/* dlc-music.js: 2nd GraveGain5D upgrade. IIFE/strict, after dlc-systems.js.
 * Zero-asset WebAudio dungeon-synth + Delve Drums. Fail-open, silent bail. */
(function () {
    'use strict';
    try { if (typeof window === 'undefined') return; } catch (_) { return; }

    /* helpers */
    function el(id) {
        try { return document.getElementById(id); } catch (_) { return null; }
    }
    function mk(tag, css, text) {
        try {
            var n = document.createElement(tag);
            if (css) { try { n.style.cssText = css; } catch (_) {} }
            if (text != null) { try { n.textContent = String(text); } catch (_) {} }
            return n;
        } catch (_) { return null; }
    }
    function clamp(v, a, b) {
        try {
            v = Number(v);
            if (!isFinite(v)) return a;
            return v < a ? a : (v > b ? b : v);
        } catch (_) { return a; }
    }
    function num(v, fb) {
        try {
            var n = Number(v);
            return isFinite(n) ? n : fb;
        } catch (_) { return fb; }
    }
    function on(t, ev, fn) {
        try {
            if (t && t.addEventListener) t.addEventListener(ev, fn, { passive: true });
            else if (t && t.attachEvent) t.attachEvent('on' + ev, fn);
        } catch (_) {}
    }

    /* persistence (music-only keys) */
    var K_MSET = 'gravegain5d-music-settings-v1';
    var K_MSTATE = 'gravegain5d-music-state-v1';
    function lsGet(k, fb) {
        try {
            if (!window.localStorage) return fb;
            var raw = null;
            try { raw = window.localStorage.getItem(k); } catch (_) { return fb; }
            if (!raw) return fb;
            var v = null;
            try { v = JSON.parse(raw); } catch (_) { return fb; }
            return (v == null) ? fb : v;
        } catch (_) { return fb; }
    }
    function lsSet(k, v) {
        try {
            if (window.localStorage) window.localStorage.setItem(k, JSON.stringify(v));
        } catch (_) {}
    }
    var musicSettings = null;
    try {
        musicSettings = lsGet(K_MSET, null) || { on: true, menuGain: 1, delveGain: 1 };
        if (typeof musicSettings.on !== 'boolean') musicSettings.on = true;
    } catch (_) { musicSettings = { on: true, menuGain: 1, delveGain: 1 }; }
    function persistSettings() { try { lsSet(K_MSET, musicSettings); } catch (_) {} }

    /* base access (poll-based, read-only) */
    function base() {
        try { return (typeof window.GraveGain5D !== 'undefined') ? window.GraveGain5D : null; }
        catch (_) { return null; }
    }
    function snap() {
        // Returns { inRun, run, menu } without touching closure-private core.
        try {
            var b = base();
            if (!b || typeof b.getState !== 'function') return { inRun: false, run: null };
            var g = null;
            try { g = b.getState(); } catch (_) { return { inRun: false, run: null }; }
            if (!g) return { inRun: false, run: null };
            var r = g.run || null;
            if (!r || typeof r !== 'object') return { inRun: false, run: null };
            return { inRun: !!(r && (r.hp > 0 || r.over || r.hole > 0 || r.hops > 0)), run: r, top: g };
        } catch (_) { return { inRun: false, run: null }; }
    }
    function runNums(r) {
        // Sanitized numeric view of the run; never throws.
        var o = null;
        try {
            o = {
                hp: num(r.hp, 0), maxHp: num(r.maxHp, 1),
                hole: num(r.hole, 0) | 0, hops: num(r.hops, 0) | 0,
                kills: num(r.kills, 0) | 0, level: num(r.level, 1) | 0,
                gold: num(r.gold, 0) | 0, xp: num(r.xp, 0) | 0,
                paradox: num(r.paradox, 0), doom: num(r.doom, 0) | 0,
                chain: num(r.chain, 0) | 0, combo: num(r.combo, 1) | 0,
                over: r.over === true, win: r.win === true,
                universe: (typeof r.universe === 'string') ? r.universe : 'prime'
            };
            if (o.maxHp <= 0) o.maxHp = 1;
            if (o.level < 1) o.level = 1;
            return o;
        } catch (_) {
            return { hp: 0, maxHp: 1, hole: 0, hops: 0, kills: 0, level: 1, gold: 0, xp: 0, paradox: 0, doom: 0, chain: 0, combo: 1, over: false, win: false, universe: 'prime' };
        }
    }
    function hpFrac(r) {
        try {
            var v = runNums(r);
            return clamp(v.hp / v.maxHp, 0, 1);
        } catch (_) { return 1; }
    }
    function depth01(r) {
        try {
            var v = runNums(r);
            return clamp(v.hole / 9, 0, 1);
        } catch (_) { return 0; }
    }

    /* WebAudio engine (zero assets) */
    var AC = null;            // AudioContext, created on first gesture
    var master = null;        // modest overall gain
    var menuBus = null;       // dungeon-synth menu loop bus
    var delveBus = null;      // delve exploration layer bus
    var drumBus = null;       // Delve Drums percussion bus
    var sfxBus = null;        // one-shot sfx bus
    var duckGain = null;      // hidden auto-duck multiplier node
    var noiseBuf = null;      // shared synthesized noise buffer
    var started = false;
    var MODEST_MASTER = 0.16;
    var DUCK_ON = 0.45;       // hidden duck depth (doom / paradox / hidden tab)
    var DUCK_OFF = 1.0;

    function ensureCtx() {
        try {
            if (AC) return AC;
            var Ctor = null;
            try {
                Ctor = window.AudioContext || window.webkitAudioContext || null;
            } catch (_) { Ctor = null; }
            if (!Ctor) return null;
            try { AC = new Ctor(); } catch (_) { AC = null; }
            if (!AC) return null;
            try {
                master = AC.createGain();
                master.gain.value = musicSettings.on ? MODEST_MASTER : 0.0001;
                duckGain = AC.createGain();
                duckGain.gain.value = DUCK_OFF;
                duckGain.connect(master);
                try { master.connect(AC.destination); } catch (_) {}
                menuBus = AC.createGain(); menuBus.gain.value = 0.5;
                delveBus = AC.createGain(); delveBus.gain.value = 0.0;
                drumBus = AC.createGain(); drumBus.gain.value = 0.7;
                sfxBus = AC.createGain(); sfxBus.gain.value = 0.8;
                try {
                    menuBus.connect(duckGain); delveBus.connect(duckGain);
                    drumBus.connect(duckGain); sfxBus.connect(master);
                } catch (_) {}
                var len = 0;
                try { len = Math.floor(AC.sampleRate * 1.0); } catch (_) { len = 44100; }
                try {
                    noiseBuf = AC.createBuffer(1, len, AC.sampleRate);
                    var d = noiseBuf.getChannelData(0);
                    var seed = 22222;
                    for (var i = 0; i < d.length; i++) {
                        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
                        d[i] = (seed / 0x40000000) - 1.0;
                    }
                } catch (_) { noiseBuf = null; }
            } catch (_) {}
            return AC;
        } catch (_) { return null; }
    }
    function resumeCtx() {
        try {
            if (!AC) return;
            if (typeof AC.resume === 'function') {
                try {
                    var p = AC.resume();
                    if (p && typeof p.catch === 'function') p.catch(function () {});
                } catch (_) {}
            }
        } catch (_) {}
    }
    function gestureStart() {
        try {
            if (started) { resumeCtx(); return; }
            if (!ensureCtx()) return;
            resumeCtx();
            started = true;
        } catch (_) {}
    }
    function setDuck(depth) {
        try {
            if (!AC || !duckGain) return;
            var t = AC.currentTime;
            try { duckGain.gain.cancelScheduledValues(t); } catch (_) {}
            try { duckGain.gain.setTargetAtTime(depth, t, 0.25); } catch (_) {}
        } catch (_) {}
    }
    function midiHz(m) {
        try { return 440 * Math.pow(2, (num(m, 69) - 69) / 12); } catch (_) { return 440; }
    }
    function blip(when, freq, dur, type, vol, dest) {
        try {
            if (!AC) return;
            var o = null, g = null;
            try { o = AC.createOscillator(); g = AC.createGain(); } catch (_) { return; }
            if (!o || !g) return;
            try {
                o.type = type || 'sine';
                o.frequency.setValueAtTime(Math.max(20, freq), when);
                g.gain.setValueAtTime(0.0001, when);
                g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), when + 0.015);
                g.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.05, dur));
                o.connect(g);
                g.connect(dest || sfxBus || master);
                o.start(when);
                o.stop(when + Math.max(0.06, dur) + 0.05);
            } catch (_) {
                try { o.stop(); } catch (_) {}
            }
        } catch (_) {}
    }
    function thump(when, vol, dest) {
        try {
            if (!AC) return;
            var o = null, g = null;
            try { o = AC.createOscillator(); g = AC.createGain(); } catch (_) { return; }
            try {
                o.type = 'sine';
                o.frequency.setValueAtTime(120, when);
                o.frequency.exponentialRampToValueAtTime(38, when + 0.16);
                g.gain.setValueAtTime(0.0001, when);
                g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), when + 0.012);
                g.gain.exponentialRampToValueAtTime(0.0001, when + 0.28);
                o.connect(g);
                g.connect(dest || sfxBus || master);
                o.start(when);
                o.stop(when + 0.36);
            } catch (_) { try { o.stop(); } catch (_) {} }
            try {
                if (noiseBuf) {
                    var src = AC.createBufferSource();
                    src.buffer = noiseBuf;
                    var f = AC.createBiquadFilter();
                    f.type = 'lowpass'; f.frequency.value = 420;
                    var ng = AC.createGain();
                    ng.gain.setValueAtTime(Math.max(0.0001, vol * 0.35), when);
                    ng.gain.exponentialRampToValueAtTime(0.0001, when + 0.12);
                    src.connect(f); f.connect(ng); ng.connect(dest || sfxBus || master);
                    src.start(when);
                    src.stop(when + 0.16);
                }
            } catch (_) {}
        } catch (_) {}
    }
    function hatTick(when, vol, open) {
        try {
            if (!AC || !noiseBuf) return;
            var src = AC.createBufferSource();
            src.buffer = noiseBuf;
            src.playbackRate.value = 1.5;
            var f = AC.createBiquadFilter();
            f.type = 'highpass'; f.frequency.value = 6500;
            var g = AC.createGain();
            var d = open ? 0.16 : 0.05;
            g.gain.setValueAtTime(Math.max(0.0001, vol), when);
            g.gain.exponentialRampToValueAtTime(0.0001, when + d);
            src.connect(f); f.connect(g); g.connect(drumBus || master);
            src.start(when);
            src.stop(when + d + 0.03);
        } catch (_) {}
    }

    var MENU_CHORDS = null;
    try {
        MENU_CHORDS = [[45, 52, 57, 60], [41, 48, 53, 57], [48, 55, 60, 64], [43, 50, 55, 59]];
    } catch (_) { MENU_CHORDS = [[45, 52, 57]]; }
    var menuStep = 0;
    var menuNextT = 0;
    function menuTick() {
        try {
            if (!AC || !musicSettings.on) return;
            var now = 0;
            try { now = AC.currentTime; } catch (_) { return; }
            if (menuNextT < now) menuNextT = now + 0.05;
            var s = null;
            try { s = snap(); } catch (_) { s = null; }
            var inMenu = true;
            try { inMenu = !s || !s.inRun; } catch (_) { inMenu = true; }
            try {
                var tgt = inMenu ? 0.5 : 0.0;
                if (menuBus) menuBus.gain.setTargetAtTime(tgt, now, 0.6);
                if (delveBus) delveBus.gain.setTargetAtTime(inMenu ? 0.0 : 0.85, now, 0.6);
            } catch (_) {}
            if (!inMenu) return;
            if (menuNextT > now + 0.3) return;
            var chord = null;
            try { chord = MENU_CHORDS[menuStep % MENU_CHORDS.length]; } catch (_) { chord = null; }
            if (!chord) return;
            for (var i = 0; i < chord.length; i++) {
                try {
                    var f = midiHz(chord[i] - 12);
                    var o = AC.createOscillator();
                    var g = AC.createGain();
                    var fl = AC.createBiquadFilter();
                    fl.type = 'lowpass';
                    fl.frequency.value = 900;
                    o.type = (i % 2 === 0) ? 'triangle' : 'sine';
                    o.frequency.value = f;
                    var t0 = menuNextT;
                    g.gain.setValueAtTime(0.0001, t0);
                    g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.6);
                    g.gain.setValueAtTime(0.05, t0 + 1.6);
                    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.6);
                    o.connect(fl); fl.connect(g); g.connect(menuBus || master);
                    o.start(t0);
                    o.stop(t0 + 2.8);
                } catch (_) {}
            }
            try {
                if (menuStep % 2 === 0) blip(menuNextT + 0.4, midiHz(chord[3] + 12), 1.4, 'sine', 0.028, menuBus);
            } catch (_) {}
            menuStep += 1;
            menuNextT += 2.4;
        } catch (_) {}
    }

    /* Delve layer: heartbeat bass + wandering arp tracking hp + depth. */
    var delveNextT = 0;
    var delveBeat = 0;
    var ARP_MINOR = null;
    try { ARP_MINOR = [0, 3, 7, 12, 15, 12, 7, 3]; } catch (_) { ARP_MINOR = [0, 7, 12]; }
    function delveTick() {
        try {
            if (!AC || !musicSettings.on) return;
            var s = null;
            try { s = snap(); } catch (_) { return; }
            if (!s || !s.inRun || !s.run) return;
            var v = null;
            try { v = runNums(s.run); } catch (_) { return; }
            if (v.over) return; // victory / dirge own the ending
            var now = 0;
            try { now = AC.currentTime; } catch (_) { return; }
            if (delveNextT < now) delveNextT = now + 0.05;
            if (delveNextT > now + 0.3) return;
            var hf = 1;
            try { hf = clamp(v.hp / Math.max(1, v.maxHp), 0, 1); } catch (_) { hf = 1; }
            var dp = 0;
            try { dp = clamp(v.hole / 9, 0, 1); } catch (_) { dp = 0; }
            var root = 33 + Math.round(dp * 5);
            var beatLen = 0.42 - hf * 0.1 + dp * 0.04;
            if (beatLen < 0.28) beatLen = 0.28;
            try { thump(delveNextT, 0.10 + (1 - hf) * 0.10, delveBus); } catch (_) {}
            try {
                if (hf < 0.45) thump(delveNextT + beatLen * 0.5, 0.06, delveBus);
            } catch (_) {}
            var density = 1;
            try { density = dp < 0.25 ? 4 : (dp < 0.55 ? 3 : 2); } catch (_) { density = 3; }
            try {
                if (delveBeat % density === 0) {
                    var deg = 0;
                    try { deg = ARP_MINOR[delveBeat % ARP_MINOR.length]; } catch (_) { deg = 0; }
                    var bright = 0.02 + dp * 0.03;
                    blip(delveNextT + 0.02, midiHz(root + 24 + deg), 0.5, 'triangle', bright, delveBus);
                }
            } catch (_) {}
            try {
                if (v.doom > 0) blip(delveNextT + 0.01, midiHz(root + 25), 0.4, 'sawtooth', 0.016, delveBus);
            } catch (_) {}
            delveBeat += 1;
            delveNextT += beatLen;
        } catch (_) {}
    }

    /* One-shots: hit thud, level chime, victory fanfare, defeat dirge. */
    function sfxHit(hard) {
        try {
            if (!AC || !musicSettings.on) return;
            var t = 0;
            try { t = AC.currentTime; } catch (_) { return; }
            try { thump(t, hard ? 0.22 : 0.14, sfxBus); } catch (_) {}
            try { blip(t + 0.02, hard ? 90 : 110, 0.12, 'square', 0.02, sfxBus); } catch (_) {}
        } catch (_) {}
    }
    function sfxLevel() {
        try {
            if (!AC || !musicSettings.on) return;
            var t = 0;
            try { t = AC.currentTime; } catch (_) { return; }
            var seq = [72, 76, 79, 84];
            for (var i = 0; i < seq.length; i++) {
                try { blip(t + i * 0.11, midiHz(seq[i]), 0.5, 'triangle', 0.06, sfxBus); } catch (_) {}
            }
        } catch (_) {}
    }
    function sfxHole() {
        try {
            if (!AC || !musicSettings.on) return;
            var t = 0;
            try { t = AC.currentTime; } catch (_) { return; }
            try { blip(t, midiHz(67), 0.35, 'triangle', 0.055, sfxBus); } catch (_) {}
            try { blip(t + 0.12, midiHz(74), 0.5, 'triangle', 0.055, sfxBus); } catch (_) {}
        } catch (_) {}
    }
    function sfxVictory() {
        try {
            if (!AC || !musicSettings.on) return;
            var t = 0;
            try { t = AC.currentTime; } catch (_) { return; }
            var seq = [57, 60, 64, 67, 72, 76, 79, 84];
            for (var i = 0; i < seq.length; i++) {
                try { blip(t + i * 0.13, midiHz(seq[i]), 0.6, 'triangle', 0.06, sfxBus); } catch (_) {}
            }
            try { thump(t, 0.12, sfxBus); thump(t + seq.length * 0.13, 0.16, sfxBus); } catch (_) {}
        } catch (_) {}
    }
    function sfxDefeat() {
        try {
            if (!AC || !musicSettings.on) return;
            var t = 0;
            try { t = AC.currentTime; } catch (_) { return; }
            var seq = [57, 55, 52, 50, 45];
            for (var i = 0; i < seq.length; i++) {
                try { blip(t + i * 0.3, midiHz(seq[i]), 0.7, 'sine', 0.06, sfxBus); } catch (_) {}
            }
        } catch (_) {}
    }

    /* Delve Drums: streak percussion from getState() polls. Positive edges
     * (kill/hole/level/vent) raise the streak; damage/doom break it. Every
     * 10th step pays +3 gold (score counts gold 1:1), capped per run. */
    var drums = null;
    try {
        drums = {
            streak: 0, best: 0, lastAwarded: 0, awardedTotal: 0,
            runId: '', pulseCount: 0, muted: false
        };
    } catch (_) { drums = { streak: 0, best: 0, lastAwarded: 0, awardedTotal: 0, runId: '', pulseCount: 0, muted: false }; }
    var DRUM_PULSE_GOLD = 3;
    var DRUM_PULSE_EVERY = 10;
    var DRUM_PULSE_CAP = 30; // max bonus gold per run (10 pulses)
    function runFingerprint(r) {
        // Stable within one run (class + race never change mid-run); the
        // menu gap between runs resets the per-run drum economy separately.
        try {
            if (!r || typeof r !== 'object') return '';
            return String(r.cls || '?') + '|' + String(r.race || '?');
        } catch (_) { return ''; }
    }
    function drumLayersFor(streak) {
        try {
            var s = num(streak, 0) | 0;
            if (s <= 0) return { kick: false, hat: false, tom: false, open: false, dbl: false };
            return {
                kick: true,
                hat: s >= 2,
                tom: s >= 4,
                open: s >= 6,
                dbl: s >= 8
            };
        } catch (_) { return { kick: false, hat: false, tom: false, open: false, dbl: false }; }
    }
    var drumNextT = 0;
    var drumStep = 0;
    function drumTick() {
        try {
            if (!AC || !musicSettings.on) return;
            if (!drums || drums.streak <= 0 || drums.muted) return;
            var s = null;
            try { s = snap(); } catch (_) { return; }
            if (!s || !s.inRun || !s.run) return;
            var v = null;
            try { v = runNums(s.run); } catch (_) { return; }
            if (v.over) return;
            var now = 0;
            try { now = AC.currentTime; } catch (_) { return; }
            if (drumNextT < now) drumNextT = now + 0.05;
            if (drumNextT > now + 0.3) return;
            var layers = null;
            try { layers = drumLayersFor(drums.streak); } catch (_) { return; }
            var stepLen = 0.34 - Math.min(0.12, drums.streak * 0.006);
            var bar16 = drumStep % 16;
            var vel = 0.10 + Math.min(0.08, drums.streak * 0.004);
            try {
                if (layers.kick && (bar16 % 4 === 0)) thump(drumNextT, vel + 0.05, drumBus);
                if (layers.dbl && (bar16 === 14)) thump(drumNextT, vel, drumBus);
                if (layers.hat && (bar16 % 2 === 1)) hatTick(drumNextT, vel * 0.5, false);
                if (layers.open && (bar16 === 10)) hatTick(drumNextT, vel * 0.6, true);
                if (layers.tom && (bar16 === 4 || bar16 === 12)) {
                    blip(drumNextT, midiHz(45 + (bar16 === 12 ? 3 : 0)), 0.18, 'triangle', vel * 0.7, drumBus);
                }
            } catch (_) {}
            drumStep += 1;
            drumNextT += stepLen / 2;
        } catch (_) {}
    }
    function drumNotePositive() {
        try {
            if (!drums) return;
            drums.streak += 1;
            if (drums.streak > drums.best) {
                drums.best = drums.streak;
                try { lsSet(K_MSTATE, { best: drums.best }); } catch (_) {}
            }
            maybeDrumPulse();
            refreshMusicReport();
        } catch (_) {}
    }
    function drumNoteBreak() {
        try {
            if (!drums) return;
            drums.streak = 0;
            drums.lastAwarded = 0;
            try { refreshMusicReport(); } catch (_) {}
        } catch (_) {}
    }
    function maybeDrumPulse() {
        // Guarded +score pulse: every 10th streak step adds +3 gold, which
        // score() counts 1:1. Writes only the base game reads (gold), capped.
        try {
            if (!drums) return false;
            if ((drums.streak | 0) % DRUM_PULSE_EVERY !== 0) return false;
            if (drums.lastAwarded === (drums.streak | 0)) return false; // one pay per milestone
            if (drums.awardedTotal >= DRUM_PULSE_CAP) return false;
            var s = null;
            try { s = snap(); } catch (_) { return false; }
            if (!s || !s.run) return false;
            var r = s.run;
            if (r.over === true) return false;
            var g0 = num(r.gold, NaN);
            if (!isFinite(g0)) return false;
            if (g0 < 0 || g0 > 1000000) return false;
            try { r.gold = (g0 | 0) + DRUM_PULSE_GOLD; } catch (_) { return false; }
            drums.lastAwarded = (drums.streak | 0);
            drums.awardedTotal += DRUM_PULSE_GOLD;
            drums.pulseCount += 1;
            try { refreshMusicReport(); } catch (_) {}
            return true;
        } catch (_) { return false; }
    }

    /* poll watcher */
    var prev = null;
    try {
        prev = { hp: -1, level: -1, hole: -1, kills: -1, hops: -1, over: false, win: false, paradox: -1, doom: -1, fp: '' };
    } catch (_) { prev = null; }
    var endedKind = '';
    function pollWatcher() {
        try {
            var s = null;
            try { s = snap(); } catch (_) { return; }
            if (!s || !s.run) {
                try {
                    if (drums && prev && prev.fp !== '') {
                        drums.streak = 0; drums.lastAwarded = 0;
                        drums.awardedTotal = 0; drums.pulseCount = 0; drums.runId = '';
                    }
                } catch (_) {}
                try { if (prev) prev.fp = ''; } catch (_) {}
                try { endedKind = ''; } catch (_) {}
                try { setDuck(DUCK_OFF); } catch (_) {}
                try { refreshMusicReport(); } catch (_) {}
                return;
            }
            var v = null;
            try { v = runNums(s.run); } catch (_) { return; }
            var fp = '';
            try { fp = runFingerprint(s.run); } catch (_) { fp = ''; }
            var isNew = false;
            try { isNew = !prev || prev.fp === '' || prev.fp !== fp; } catch (_) { isNew = true; }
            try {
                // Same-loadout replay after a finished run: hole wrapped to 0.
                if (!isNew && prev && v.hole === 0 && (prev.over || prev.hole > 3)) isNew = true;
            } catch (_) {}
            if (isNew) {
                try {
                    prev = { hp: v.hp, level: v.level, hole: v.hole, kills: v.kills, hops: v.hops, over: v.over, win: v.win, paradox: v.paradox, doom: v.doom, fp: fp };
                    drums.streak = 0; drums.lastAwarded = 0;
                    drums.awardedTotal = 0; drums.pulseCount = 0; drums.runId = fp;
                    endedKind = '';
                } catch (_) {}
                try { refreshMusicReport(); } catch (_) {}
                return;
            }
            var first = false;
            try { first = (prev.hp === -1 && prev.level === -1); } catch (_) { first = false; }
            var tookHit = false;
            try { tookHit = !first && v.hp < prev.hp; } catch (_) { tookHit = false; }
            var doomOn = false;
            try { doomOn = !first && v.doom > 0 && prev.doom <= 0; } catch (_) { doomOn = false; }
            try {
                if (tookHit) {
                    var hard = false;
                    try { hard = (prev.hp - v.hp) >= 4 || v.hp <= 0; } catch (_) { hard = false; }
                    try { sfxHit(hard); } catch (_) {}
                    try { drumNoteBreak(); } catch (_) {}
                }
            } catch (_) {}
            try {
                if (doomOn) { try { drumNoteBreak(); } catch (_) {} }
            } catch (_) {}
            var pos = 0;
            try {
                if (!first && v.kills > prev.kills) pos += (v.kills - prev.kills);
                if (!first && v.hole > prev.hole) pos += (v.hole - prev.hole);
                if (!first && v.level > prev.level) pos += (v.level - prev.level);
                if (!first && v.paradox < prev.paradox - 3 && !tookHit) pos += 1;
            } catch (_) { pos = 0; }
            try {
                if (pos > 0 && !v.over) {
                    for (var i = 0; i < Math.min(pos, 4); i++) {
                        try { drumNotePositive('poll'); } catch (_) {}
                    }
                }
            } catch (_) {}
            try {
                if (!first && v.level > prev.level) { try { sfxLevel(); } catch (_) {} }
                else if (!first && v.hole > prev.hole) { try { sfxHole(); } catch (_) {} }
            } catch (_) {}
            try {
                if (v.over && !endedKind) {
                    if (v.win) { endedKind = 'win'; try { sfxVictory(); } catch (_) {} }
                    else { endedKind = 'loss'; try { sfxDefeat(); } catch (_) {} }
                    try { drumNoteBreak(); } catch (_) {}
                }
            } catch (_) {}
            try {
                var hidden = false;
                try { hidden = !!document.hidden; } catch (_) { hidden = false; }
                var danger = (v.doom > 0) || (v.paradox >= 95);
                setDuck((hidden || danger) ? DUCK_ON : DUCK_OFF);
            } catch (_) {}
            try {
                prev.hp = v.hp; prev.level = v.level; prev.hole = v.hole;
                prev.kills = v.kills; prev.hops = v.hops; prev.over = v.over;
                prev.win = v.win; prev.paradox = v.paradox; prev.doom = v.doom; prev.fp = fp;
            } catch (_) {}
            try { refreshMusicReport(); } catch (_) {}
        } catch (_) {}
    }

    /* toggle + report line */
    var musicToggleBtn = null;
    var musicReportLine = null;
    function applyOnOff() {
        try {
            if (!AC || !master) return;
            var t = 0;
            try { t = AC.currentTime; } catch (_) { return; }
            try {
                master.gain.setTargetAtTime(musicSettings.on ? MODEST_MASTER : 0.0001, t, 0.1);
            } catch (_) {}
        } catch (_) {}
    }
    function paintToggle() {
        try {
            if (!musicToggleBtn) return;
            var label = musicSettings.on ? 'MUSIC: ON' : 'MUSIC: OFF';
            try { musicToggleBtn.textContent = label; } catch (_) {}
            try { musicToggleBtn.setAttribute('aria-pressed', musicSettings.on ? 'true' : 'false'); } catch (_) {}
            try {
                musicToggleBtn.style.opacity = musicSettings.on ? '1' : '0.6';
            } catch (_) {}
        } catch (_) {}
    }
    function toggleMusic() {
        try {
            try { gestureStart(); } catch (_) {}
            try { musicSettings.on = !musicSettings.on; } catch (_) { return false; }
            try { persistSettings(); } catch (_) {}
            try { applyOnOff(); } catch (_) {}
            try { paintToggle(); } catch (_) {}
            try { refreshMusicReport(); } catch (_) {}
            return !!musicSettings.on;
        } catch (_) { return false; }
    }
    function ensureMusicUI() {
        try {
            if (typeof document === 'undefined' || !document.body) return;
            var menu = null;
            try { menu = el('gg5dMenu'); } catch (_) { menu = null; }
            var anchor = null;
            try { anchor = menu || el('gg5dWrap') || document.body; } catch (_) { anchor = document.body; }
            if (!anchor) return;
            try {
                musicToggleBtn = el('gg5dMusicToggleBtn');
                if (!musicToggleBtn) {
                    musicToggleBtn = mk('button', 'margin:6px 4px 0 0;padding:8px 12px;border-radius:9px;border:2px solid #7a5f8f;background:#1c1426;color:#dcc8f5;font:700 13px/1.3 system-ui,sans-serif;cursor:pointer;', 'MUSIC: ON');
                    try { musicToggleBtn.id = 'gg5dMusicToggleBtn'; } catch (_) {}
                    try { musicToggleBtn.type = 'button'; } catch (_) {}
                    try { musicToggleBtn.setAttribute('aria-label', 'Toggle dungeon-synth music'); } catch (_) {}
                    try { musicToggleBtn.setAttribute('aria-pressed', 'true'); } catch (_) {}
                    on(musicToggleBtn, 'click', function () { try { toggleMusic(); } catch (_) {} });
                    try {
                        var goBtn = el('gg5dGoBtn');
                        if (goBtn && goBtn.parentNode === anchor) anchor.insertBefore(musicToggleBtn, goBtn.nextSibling);
                        else anchor.appendChild(musicToggleBtn);
                    } catch (_) {
                        try { anchor.appendChild(musicToggleBtn); } catch (_) {}
                    }
                }
            } catch (_) {}
            try {
                musicReportLine = el('gg5dMusicReportLine');
                if (!musicReportLine) {
                    musicReportLine = mk('div', 'margin:6px auto 0;max-width:640px;padding:6px 10px;border-radius:8px;background:#141021;border:1px solid #5b4a78;color:#cfbdf0;font:600 12px/1.5 system-ui,sans-serif;', '');
                    try { musicReportLine.id = 'gg5dMusicReportLine'; } catch (_) {}
                    try { musicReportLine.setAttribute('data-music-report', '1'); } catch (_) {}
                    try { musicReportLine.setAttribute('role', 'status'); } catch (_) {}
                    try { anchor.appendChild(musicReportLine); } catch (_) {}
                }
            } catch (_) {}
            try { paintToggle(); } catch (_) {}
            try { refreshMusicReport(); } catch (_) {}
        } catch (_) {}
    }
    function musicReportText() {
        try {
            var parts = [];
            try { parts.push(musicSettings.on ? 'music on' : 'music off'); } catch (_) {}
            try {
                var s = snap();
                var v = (s && s.run) ? runNums(s.run) : null;
                if (v && s.inRun) {
                    parts.push('hp ' + v.hp + '/' + v.maxHp);
                    parts.push('hole ' + (v.hole + 1) + '/10');
                } else {
                    parts.push('menu loop');
                }
            } catch (_) {}
            try {
                parts.push('drums x' + (drums ? (drums.streak | 0) : 0));
                var best = 0;
                try { best = (drums && drums.best) || num((lsGet(K_MSTATE, null) || {}).best, 0) || 0; } catch (_) { best = 0; }
                parts.push('best x' + (best | 0));
                parts.push('pulses +' + ((drums ? drums.awardedTotal : 0) | 0));
            } catch (_) {}
            return '♪ ' + parts.join(' · ');
        } catch (_) { return '♪ music'; }
    }
    function refreshMusicReport() {
        try {
            if (!musicReportLine) {
                try { musicReportLine = el('gg5dMusicReportLine'); } catch (_) { musicReportLine = null; }
                if (!musicReportLine) return;
            }
            var t = '';
            try { t = musicReportText(); } catch (_) { t = '♪ music'; }
            try { musicReportLine.textContent = t; } catch (_) {}
        } catch (_) {}
    }

    /* boot */
    var booted = false;
    function bootMusic() {
        try {
            if (booted) return;
            booted = true;
            try {
                var best = lsGet(K_MSTATE, null) || null;
                if (best && isFinite(num(best.best, 0)) && drums) drums.best = num(best.best, 0) | 0;
            } catch (_) {}
            try {
                on(document, 'pointerdown', gestureStart);
                on(document, 'keydown', gestureStart);
                on(window, 'pointerdown', gestureStart);
            } catch (_) {}
            try {
                var go = el('gg5dGoBtn');
                if (go) on(go, 'click', function () { try { gestureStart(); } catch (_) {} });
            } catch (_) {}
            try {
                on(window, 'keydown', function (e) {
                    try {
                        if (!e) return;
                        if (e.key === 'm' || e.key === 'M') toggleMusic();
                    } catch (_) {}
                });
            } catch (_) {}
            try {
                setInterval(function () { try { menuTick(); } catch (_) {} }, 180);
                setInterval(function () { try { delveTick(); } catch (_) {} }, 120);
                setInterval(function () { try { drumTick(); } catch (_) {} }, 90);
                setInterval(function () { try { pollWatcher(); } catch (_) {} }, 350);
            } catch (_) {}
            function uiPass() {
                try { ensureMusicUI(); } catch (_) {}
            }
            try {
                if (document.readyState === 'loading') on(document, 'DOMContentLoaded', uiPass);
                else uiPass();
            } catch (_) {}
            try { setTimeout(function () { try { ensureMusicUI(); } catch (_) {} }, 1500); } catch (_) {}
        } catch (_) {}
    }

    var musicApi = null;
    try {
        musicApi = {
            VERSION: '0.1.0-music',
            toggle: toggleMusic,
            isOn: function () { try { return !!musicSettings.on; } catch (_) { return false; } },
            streak: function () { try { return (drums && drums.streak) | 0; } catch (_) { return 0; } },
            best: function () { try { return (drums && drums.best) | 0; } catch (_) { return 0; } },
            pulses: function () { try { return (drums && drums.awardedTotal) | 0; } catch (_) { return 0; } },
            report: function () { try { return musicReportText(); } catch (_) { return ''; } },
            layers: function () { try { return drumLayersFor(drums ? drums.streak : 0); } catch (_) { return null; } }
        };
    } catch (_) { musicApi = null; }
    try { if (musicApi) window.__gravegain5dMusic = musicApi; } catch (_) {}
    try { bootMusic(); } catch (_) {}
})();




