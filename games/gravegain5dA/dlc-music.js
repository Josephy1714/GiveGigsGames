/* gravegain5dA dlc-music.js - adaptive WebAudio music + Relic Echo content.
 * Classic script, loads AFTER dlc-systems.js and AFTER savebridge.js.
 * IIFE, 'use strict', fail-open: try/catch everywhere, typeof-guard every
 * foreign global, silent bail if hooks miss. Zero assets: all sound is
 * synthesized with the Web Audio API. No DOM ids, storage keys, or globals
 * collide with dlc-systems.js (v1): this module owns the `Music` namespace,
 * `gg5dMusic*` DOM ids, and `gravegain5dA-music-*` storage keys only. */
(function () {
'use strict';
try {

var SLUG = 'gravegain5dA';
var LS_SETTINGS = 'gravegain5dA-music-settings';
var LS_STATS = 'gravegain5dA-music-echo-stats';

/* ---------------- tiny safe helpers (no-throw) ---------------- */
function safeJsonGet(key, fallback) {
try {
if (typeof window === 'undefined' || !window.localStorage) return fallback;
var raw = null;
try { raw = window.localStorage.getItem(key); } catch (_) { return fallback; }
if (!raw) return fallback;
try { return JSON.parse(raw); } catch (_) { return fallback; }
} catch (_) { return fallback; }
}
function safeJsonSet(key, val) {
try {
if (typeof window === 'undefined' || !window.localStorage) return;
try { window.localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
} catch (_) {}
}
function $(id) {
try { return document.getElementById(id); } catch (_) { return null; }
}
function hasFn(obj, name) {
try { return !!obj && typeof obj[name] === 'function'; } catch (_) { return false; }
}
function base() {
try { return (typeof window !== 'undefined' && window.GraveGain5D) ? window.GraveGain5D : null; }
catch (_) { return null; }
}
function runState() {
try {
var b = base();
if (!b || typeof b.getState !== 'function') return null;
var G = null;
try { G = b.getState(); } catch (_) { return null; }
if (!G || !G.run) return null;
return G.run;
} catch (_) { return null; }
}
function clampNum(v, a, b) {
try {
v = Number(v);
if (!isFinite(v)) return a;
return v < a ? a : (v > b ? b : v);
} catch (_) { return a; }
}
function nowMs() { try { return Date.now(); } catch (_) { return 0; } }

/* ---------------- persistent settings + stats ---------------- */
function defaultSettings() {
try { return { musicOn: true, volume: 0.8, heartbeatOn: true }; }
catch (_) { return { musicOn: true, volume: 0.8, heartbeatOn: true }; }
}
function loadSettings() {
try {
var s = safeJsonGet(LS_SETTINGS, null);
var d = defaultSettings();
if (!s || typeof s !== 'object') return d;
try { if (typeof s.musicOn === 'boolean') d.musicOn = s.musicOn; } catch (_) {}
try {
var v = Number(s.volume);
if (isFinite(v)) d.volume = clampNum(v, 0, 1);
} catch (_) {}
try { if (typeof s.heartbeatOn === 'boolean') d.heartbeatOn = s.heartbeatOn; } catch (_) {}
return d;
} catch (_) { return defaultSettings(); }
}
function saveSettings() { try { safeJsonSet(LS_SETTINGS, SETTINGS); } catch (_) {} }
function defaultStats() {
try { return { echoes: 0, echoGold: 0, toggles: 0, fanfares: 0, dirges: 0 }; }
catch (_) { return { echoes: 0, echoGold: 0, toggles: 0, fanfares: 0, dirges: 0 }; }
}
function loadEchoStats() {
try {
var s = safeJsonGet(LS_STATS, null);
var d = defaultStats();
if (!s || typeof s !== 'object') return d;
var keys = ['echoes', 'echoGold', 'toggles', 'fanfares', 'dirges'];
for (var i = 0; i < keys.length; i++) {
try {
var k = keys[i];
if (typeof s[k] === 'number' && isFinite(s[k]) && s[k] >= 0) d[k] = Math.floor(s[k]);
} catch (_) {}
}
return d;
} catch (_) { return defaultStats(); }
}
function saveEchoStats() { try { safeJsonSet(LS_STATS, ECHO_STATS); } catch (_) {} }

var SETTINGS = loadSettings();
var ECHO_STATS = loadEchoStats();

/* ---------------- mute discovery (respect any host mute flag) ----------------
 * Checks, in order: own toggle; fourweird-music adapter state; well-known
 * host mute flags; persisted host keys. Any positive hit silences output.
 * All probes are typeof-guarded so unknown hosts simply report unmuted. */
function hostMuted() {
try { if (!SETTINGS.musicOn) return true; } catch (_) { return true; }
try {
var w = (typeof window !== 'undefined') ? window : null;
if (!w) return false;
try {
var fm = w.FourweirdMusic || w.fourweirdMusic || w.__fourweirdMusic;
if (fm) {
try { if (typeof fm.isMuted === 'function' && fm.isMuted()) return true; } catch (_) {}
try { if (typeof fm.muted === 'boolean' && fm.muted) return true; } catch (_) {}
try { if (fm.state && fm.state.muted) return true; } catch (_) {}
try { if (typeof fm.getState === 'function') { var st = fm.getState(); if (st && st.muted) return true; } } catch (_) {}
}
} catch (_) {}
try { if (w.__gravegain5dMuted === true) return true; } catch (_) {}
try { if (w.GraveGainMuted === true) return true; } catch (_) {}
try { if (w.FOURWEIRD_MUTED === true) return true; } catch (_) {}
try {
var doc = (typeof document !== 'undefined') ? document : null;
if (doc && doc.documentElement) {
try { if (doc.documentElement.getAttribute('data-muted') === 'true') return true; } catch (_) {}
}
} catch (_) {}
try {
if (w.localStorage) {
var keys = ['fourweird-music-muted', 'fourweird-muted', 'gravegain5d-muted',
'gravegain5dA-muted', 'gg5d-muted', 'game-muted'];
for (var i = 0; i < keys.length; i++) {
try { if (w.localStorage.getItem(keys[i]) === '1') return true; } catch (_) {}
}
}
} catch (_) {}
return false;
} catch (_) { return false; }
}
function docHidden() {
try { return !!(typeof document !== 'undefined' && document.hidden); }
catch (_) { return false; }
}

/* ---------------- WebAudio engine (all synthesized, zero assets) ---------------- */
var AC = null;            /* AudioContext, created lazily on first gesture */
var masterGain = null;    /* overall modest output */
var musicBus = null;      /* loop + delve layers */
var sfxBus = null;        /* one-shots: thud, chime, fanfare, dirge */
var duckGain = null;      /* hidden-tab duck multiplier */
var gestureArmed = false; /* true once a user gesture unlocked audio */
var loopTimer = null;     /* menu/delve scheduler handle */
var loopStep = 0;         /* 8th-note step counter */
var heartTimer = null;    /* low-hp heartbeat handle */
var lastChordRoot = 0;

function audioReady() {
try { return !!AC && !!masterGain && gestureArmed; }
catch (_) { return false; }
}
function ensureCtx() {
try {
if (AC) {
try {
if (AC.state === 'suspended' && gestureArmed) AC.resume();
} catch (_) {}
return !!AC;
}
var Ctor = null;
try {
Ctor = window.AudioContext || window.webkitAudioContext || null;
} catch (_) { Ctor = null; }
if (!Ctor) return false;
try { AC = new Ctor(); } catch (_) { return false; }
if (!AC) return false;
try {
masterGain = AC.createGain();
masterGain.gain.value = 0.16;
duckGain = AC.createGain();
duckGain.gain.value = docHidden() ? 0.06 : 1.0;
musicBus = AC.createGain();
musicBus.gain.value = 0.55;
sfxBus = AC.createGain();
sfxBus.gain.value = 0.9;
musicBus.connect(duckGain);
sfxBus.connect(duckGain);
duckGain.connect(masterGain);
masterGain.connect(AC.destination);
} catch (_) { return false; }
try {
if (AC.state === 'suspended' && gestureArmed) AC.resume();
} catch (_) {}
return true;
} catch (_) { return false; }
}
function midiHz(m) {
try { return 440 * Math.pow(2, (Number(m) - 69) / 12); }
catch (_) { return 440; }
}
function adsr(g, t0, peak, attack, decay, sustain, release) {
try {
g.gain.setValueAtTime(0.0001, t0);
g.gain.linearRampToValueAtTime(Math.max(0.0001, peak), t0 + attack);
g.gain.exponentialRampToValueAtTime(Math.max(0.0001, sustain), t0 + attack + decay);
g.gain.setValueAtTime(Math.max(0.0001, sustain), t0 + attack + decay + 0.05);
g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay + 0.05 + release);
} catch (_) {}
}
function tone(opts) {
/* opts: {midi, type, dur, peak, attack, decay, release, when, bus, detune, slideTo} */
try {
if (!audioReady()) return false;
if (hostMuted()) return false;
var t0 = opts.when || AC.currentTime;
var osc = AC.createOscillator();
var g = AC.createGain();
try { osc.type = opts.type || 'triangle'; } catch (_) {}
try { osc.frequency.setValueAtTime(midiHz(opts.midi || 69), t0); } catch (_) {}
try {
if (opts.slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.slideTo), t0 + (opts.dur || 0.3));
} catch (_) {}
try { if (opts.detune) osc.detune.value = opts.detune; } catch (_) {}
adsr(g, t0, opts.peak || 0.2, opts.attack || 0.01, opts.decay || 0.08,
opts.sustain || 0.12, opts.release || 0.25);
try { osc.connect(g); } catch (_) { return false; }
try { g.connect(opts.bus || sfxBus); } catch (_) { return false; }
try { osc.start(t0); } catch (_) {}
try { osc.stop(t0 + (opts.dur || 0.3) + 0.6); } catch (_) {}
try { osc.onended = function () { try { osc.disconnect(); } catch (_) {} try { g.disconnect(); } catch (_) {} }; } catch (_) {}
return true;
} catch (_) { return false; }
}
function noiseBurst(opts) {
/* opts: {dur, peak, cutoff, when, bus} - filtered noise for thuds/hits */
try {
if (!audioReady()) return false;
if (hostMuted()) return false;
var t0 = opts.when || AC.currentTime;
var len = Math.max(1, Math.floor(AC.sampleRate * (opts.dur || 0.18)));
var buf = AC.createBuffer(1, len, AC.sampleRate);
var ch = buf.getChannelData(0);
for (var i = 0; i < len; i++) {
try { ch[i] = (Math.random() * 2 - 1) * (1 - i / len); } catch (_) {}
}
var src = AC.createBufferSource();
src.buffer = buf;
var filt = AC.createBiquadFilter();
try { filt.type = 'lowpass'; filt.frequency.value = opts.cutoff || 320; } catch (_) {}
var g = AC.createGain();
adsr(g, t0, opts.peak || 0.3, 0.005, 0.05, 0.1, opts.dur || 0.18);
try { src.connect(filt); filt.connect(g); g.connect(opts.bus || sfxBus); } catch (_) { return false; }
try { src.start(t0); } catch (_) {}
return true;
} catch (_) { return false; }
}

/* ---------------- adaptive layers ----------------
 * Layer A (menu): dungeon-synth loop - slow D-minor pads, i-VI-III-VII.
 * Layer B (delve): bass drone root that deepens with floor/wave depth plus
 * a sparse arp whose density rises with depth. Both run on one 8th-note
 * scheduler; menu layer plays when no run is active, delve layers fade in
 * once a run starts. Low hp fraction (< 0.35) adds a heartbeat pulse. */
var CHORDS = [
[50, 53, 57, 60],  /* Dm: D3 F3 A3 C4 */
[46, 50, 53, 58],  /* Bb: Bb2 D3 F3 Bb3 */
[41, 45, 48, 53],  /* F: F2 A2 C3 F3 */
[48, 52, 55, 60]   /* C: C3 E3 G3 C4 */
];
var ARP_SCALE = [0, 3, 5, 7, 10, 12, 15, 12, 10, 7, 5, 3];
function hpFraction(run) {
try {
if (!run || typeof run.hp !== 'number' || typeof run.maxHp !== 'number') return 1;
if (run.maxHp <= 0) return 0;
return clampNum(run.hp / run.maxHp, 0, 1);
} catch (_) { return 1; }
}
function delveDepth(run) {
/* 0..1 depth from floor (hole 0..9) blended with wave/paradox pressure */
try {
if (!run) return 0;
var h = (typeof run.hole === 'number') ? run.hole : 0;
var p = (typeof run.paradox === 'number') ? run.paradox : 0;
var d = (clampNum(h, 0, 9) / 9) * 0.75 + (clampNum(p, 0, 100) / 100) * 0.25;
return clampNum(d, 0, 1);
} catch (_) { return 0; }
}
function applyDuck() {
/* hidden duck: drop the duck gain while the tab is hidden, restore after */
try {
if (!AC || !duckGain) return;
var target = docHidden() ? 0.06 : 1.0;
try {
duckGain.gain.cancelScheduledValues(AC.currentTime);
duckGain.gain.setTargetAtTime(target, AC.currentTime, 0.25);
} catch (_) { try { duckGain.gain.value = target; } catch (_) {} }
try {
if (docHidden() && AC.state === 'running') AC.suspend();
else if (!docHidden() && AC.state === 'suspended' && gestureArmed) AC.resume();
} catch (_) {}
} catch (_) {}
}
function scheduleStep() {
/* one 8th-note tick: menu pad on bar starts, delve drone + arp while running */
try {
if (!audioReady() || hostMuted()) { loopStep++; return; }
var run = runState();
var inRun = !!(run && !run.over) || !!(run && run.over && run.win === false && run.hp > 0);
var hasRun = !!run;
var depth = hasRun ? delveDepth(run) : 0;
var step = loopStep % 32;
var bar = Math.floor(loopStep / 8) % 4;
var t0 = AC.currentTime + 0.03;
try {
/* Layer A: dungeon-synth menu pad, root position each bar (32 steps = 4 bars). */
if (step % 8 === 0) {
var chord = CHORDS[bar % CHORDS.length];
lastChordRoot = chord[0];
for (var i = 0; i < chord.length; i++) {
try {
tone({ midi: chord[i], type: 'triangle', dur: 1.9, peak: hasRun ? 0.05 : 0.11,
attack: 0.5, decay: 0.7, sustain: 0.05, release: 1.1,
when: t0 + i * 0.07, bus: musicBus, detune: (i % 2 ? 4 : -4) });
tone({ midi: chord[i] - 12, type: 'sine', dur: 2.1, peak: hasRun ? 0.04 : 0.08,
attack: 0.6, decay: 0.8, sustain: 0.04, release: 1.2,
when: t0 + 0.02, bus: musicBus });
} catch (_) {}
}
}
/* Layer B: delve drone - root two octaves down, darker as depth rises. */
if (hasRun && step % 16 === 0) {
try {
var root = 26 + Math.round((1 - depth) * 6);
tone({ midi: root, type: 'sawtooth', dur: 2.6, peak: 0.035 + depth * 0.05,
attack: 0.8, decay: 1.0, sustain: 0.03, release: 1.4, when: t0, bus: musicBus });
tone({ midi: root + 7, type: 'sine', dur: 2.6, peak: 0.03 + depth * 0.03,
attack: 0.9, decay: 1.0, sustain: 0.025, release: 1.4, when: t0 + 0.05, bus: musicBus });
} catch (_) {}
}
/* Layer B2: sparse depth arp - denser with floor depth. */
if (hasRun && inRun) {
var density = depth < 0.25 ? 8 : (depth < 0.5 ? 4 : (depth < 0.75 ? 2 : 1));
if (step % density === 0) {
try {
var idx = (loopStep + bar * 3) % ARP_SCALE.length;
var note = lastChordRoot + 12 + ARP_SCALE[idx];
tone({ midi: note, type: 'square', dur: 0.22, peak: 0.028 + depth * 0.03,
attack: 0.01, decay: 0.06, sustain: 0.02, release: 0.18, when: t0, bus: musicBus });
} catch (_) {}
}
}
} catch (_) {}
loopStep++;
} catch (_) { try { loopStep++; } catch (_) {} }
}
function startLoop() {
try {
if (loopTimer) return;
ensureCtx();
loopStep = 0;
try { loopTimer = setInterval(scheduleStep, 240); } catch (_) { loopTimer = null; }
} catch (_) {}
}
function stopLoop() {
try { if (loopTimer) { clearInterval(loopTimer); loopTimer = null; } } catch (_) {}
}
function heartbeatTick() {
/* low-hp heartbeat pulse: paired lub-dub sine drops, modest gain */
try {
if (!audioReady() || hostMuted()) return;
if (!SETTINGS.heartbeatOn) return;
var run = runState();
if (!run || run.over) return;
var frac = hpFraction(run);
if (frac >= 0.35 || frac <= 0) return;
var t0 = AC.currentTime + 0.02;
try { tone({ midi: 36, type: 'sine', dur: 0.16, peak: 0.22, attack: 0.005, decay: 0.05, sustain: 0.1, release: 0.14, when: t0, slideTo: 38, bus: sfxBus }); } catch (_) {}
try { tone({ midi: 36, type: 'sine', dur: 0.14, peak: 0.16, attack: 0.005, decay: 0.04, sustain: 0.08, release: 0.12, when: t0 + 0.24, slideTo: 40, bus: sfxBus }); } catch (_) {}
} catch (_) {}
}
function startHeartbeat() {
try {
if (heartTimer) return;
try { heartTimer = setInterval(heartbeatTick, 1100); } catch (_) { heartTimer = null; }
} catch (_) {}
}

/* ---------------- one-shots: hit thud, level chime, fanfare, dirge ---------------- */
function sfxHit(dmg) {
try {
if (!audioReady() || hostMuted()) return false;
var t0 = AC.currentTime + 0.01;
var hard = clampNum(Number(dmg) || 2, 1, 12) / 12;
try { noiseBurst({ dur: 0.14 + hard * 0.1, peak: 0.22 + hard * 0.18, cutoff: 260 + hard * 320, when: t0 }); } catch (_) {}
try { tone({ midi: 40, type: 'sine', dur: 0.2, peak: 0.24, attack: 0.004, decay: 0.06, sustain: 0.1, release: 0.18, when: t0, slideTo: 55, bus: sfxBus }); } catch (_) {}
return true;
} catch (_) { return false; }
}
function sfxLevel(level) {
try {
if (!audioReady() || hostMuted()) return false;
var t0 = AC.currentTime + 0.02;
var penta = [57, 60, 62, 64, 67, 69, 72];
var base = clampNum(Number(level) || 2, 2, 20);
for (var i = 0; i < 5; i++) {
try {
var n = penta[(base + i) % penta.length] + (base > 8 ? 12 : 0);
tone({ midi: n, type: 'triangle', dur: 0.4, peak: 0.16, attack: 0.01, decay: 0.1, sustain: 0.08, release: 0.35, when: t0 + i * 0.09, bus: sfxBus });
} catch (_) {}
}
try { tone({ midi: 33, type: 'sine', dur: 0.7, peak: 0.1, attack: 0.05, decay: 0.2, sustain: 0.06, release: 0.5, when: t0, bus: sfxBus }); } catch (_) {}
return true;
} catch (_) { return false; }
}
function sfxVictory() {
try {
if (!audioReady() || hostMuted()) return false;
var t0 = AC.currentTime + 0.02;
/* D-major transcendence fanfare: D F# A D across two octaves, timpani under. */
var seq = [50, 54, 57, 62, 66, 69, 74];
for (var i = 0; i < seq.length; i++) {
try {
tone({ midi: seq[i], type: 'triangle', dur: 0.5, peak: 0.17, attack: 0.01, decay: 0.12, sustain: 0.09, release: 0.4, when: t0 + i * 0.13, bus: sfxBus });
tone({ midi: seq[i] - 12, type: 'sine', dur: 0.5, peak: 0.08, attack: 0.02, decay: 0.14, sustain: 0.05, release: 0.4, when: t0 + i * 0.13, bus: sfxBus });
} catch (_) {}
}
try { noiseBurst({ dur: 0.5, peak: 0.1, cutoff: 200, when: t0 }); } catch (_) {}
try { ECHO_STATS.fanfares = (ECHO_STATS.fanfares || 0) + 1; saveEchoStats(); } catch (_) {}
return true;
} catch (_) { return false; }
}
function sfxDefeat() {
try {
if (!audioReady() || hostMuted()) return false;
var t0 = AC.currentTime + 0.02;
/* D-minor dirge: descending D C Bb A over a low D drone, bell tolls. */
var seq = [62, 60, 58, 57, 55, 53, 50];
for (var i = 0; i < seq.length; i++) {
try {
tone({ midi: seq[i], type: 'sine', dur: 0.8, peak: 0.14, attack: 0.05, decay: 0.25, sustain: 0.07, release: 0.6, when: t0 + i * 0.22, bus: sfxBus });
} catch (_) {}
}
try { tone({ midi: 26, type: 'sine', dur: 2.2, peak: 0.12, attack: 0.3, decay: 0.6, sustain: 0.07, release: 1.2, when: t0, bus: sfxBus }); } catch (_) {}
for (var k = 0; k < 3; k++) {
try { tone({ midi: 50, type: 'triangle', dur: 0.9, peak: 0.1, attack: 0.01, decay: 0.4, sustain: 0.04, release: 0.8, when: t0 + k * 0.7, bus: sfxBus }); } catch (_) {}
}
try { ECHO_STATS.dirges = (ECHO_STATS.dirges || 0) + 1; saveEchoStats(); } catch (_) {}
return true;
} catch (_) { return false; }
}
function sfxEchoBless() {
/* soft golden shimmer when Relic Echo pays out */
try {
if (!audioReady() || hostMuted()) return false;
var t0 = AC.currentTime + 0.01;
var notes = [69, 74, 78, 81];
for (var i = 0; i < notes.length; i++) {
try { tone({ midi: notes[i], type: 'sine', dur: 0.5, peak: 0.11, attack: 0.02, decay: 0.12, sustain: 0.05, release: 0.4, when: t0 + i * 0.08, bus: sfxBus }); } catch (_) {}
}
return true;
} catch (_) { return false; }
}

/* ---------------- Relic Echo (ONE content addition) ----------------
 * Once per floor, the first ELITE kill pays +50% gold. Elites are the
 * heavy haunts (brute/necro/voidReaver/staticJitter/dreamMaw/echoHusk
 * champions): kinds whose base xp >= 5 or base gold >= 4, resolved live
 * from window.GraveGain5D.ENEMIES so universe variants stay in sync.
 * Detection polls getState().run gold deltas + foe hp transitions (a foe
 * that was alive and is now at 0 hp with kills incremented). The bonus is
 * applied through the same gold-safe path v1 uses (direct run.gold write,
 * guarded, integer, non-negative); if the run object is frozen/sealed or
 * the write throws, we fall back to announce-only and still count the echo
 * as spent for the floor so it can never double-pay. Guarded per floor. */
var ELITE_FLOOR = -1;   /* hole index that already spent its echo */
var PREV = { kills: -1, gold: -1, level: -1, hp: -1, hole: -999, over: false, foeHp: [] };
function eliteKinds() {
try {
var b = base();
var table = (b && b.ENEMIES) ? b.ENEMIES : null;
var out = {};
var fallback = { brute: 1, necro: 1, voidReaver: 1, staticJitter: 1, dreamMaw: 1, echoHusk: 1 };
try {
if (table && typeof table === 'object') {
for (var k in table) {
try {
var e = table[k];
if (!e) continue;
var xp = Number(e.xp) || 0;
var gold = Number(e.gold) || 0;
if (xp >= 5 || gold >= 4) out[k] = 1;
} catch (_) {}
}
} else { out = fallback; }
} catch (_) { out = fallback; }
try { if (!Object.keys(out).length) out = fallback; } catch (_) {}
return out;
} catch (_) { return { brute: 1, necro: 1, voidReaver: 1, staticJitter: 1 }; }
}
function foeSnapshot(run) {
try {
var arr = [];
if (!run || !run.foes || !run.foes.length) return arr;
for (var i = 0; i < run.foes.length; i++) {
try {
var f = run.foes[i];
arr.push(f ? String(f.kind || f.name || '?') + ':' + (Number(f.hp) || 0) : '?');
} catch (_) { arr.push('?'); }
}
return arr;
} catch (_) { return []; }
}
function deadEliteKind(run, elites) {
try {
if (!run || !run.foes) return null;
var prev = PREV.foeHp || [];
for (var i = 0; i < run.foes.length; i++) {
try {
var f = run.foes[i];
if (!f) continue;
var kind = String(f.kind || '');
var hpNow = Number(f.hp) || 0;
var wasAlive = false;
try {
if (prev[i]) {
var parts = String(prev[i]).split(':');
var hpWas = Number(parts[parts.length - 1]) || 0;
wasAlive = hpWas > 0;
} else { wasAlive = hpNow <= 0; }
} catch (_) { wasAlive = false; }
if (wasAlive && hpNow <= 0 && elites[kind]) return kind;
} catch (_) {}
}
return null;
} catch (_) { return null; }
}
function relicEchoTick(run) {
/* returns bonus paid (0 when none/announce-only); never throws */
try {
if (!run || run.over) return 0;
var hole = (typeof run.hole === 'number') ? run.hole : 0;
if (ELITE_FLOOR === hole) return 0; /* echo already spent on this floor */
var kills = Number(run.kills) || 0;
var gold = Number(run.gold) || 0;
if (PREV.kills < 0) return 0; /* first sighting: seed only */
if (kills <= PREV.kills) return 0;
var elites = eliteKinds();
var kind = deadEliteKind(run, elites);
if (!kind) {
var grewByElite = false;
try {
var b = base();
var table = (b && b.ENEMIES) ? b.ENEMIES : null;
var delta = gold - (Number(PREV.gold) || 0);
if (table && delta > 0) {
for (var k in table) {
try {
if (elites[k] && Number(table[k].gold) === delta) { kind = k; grewByElite = true; break; }
} catch (_) {}
}
}
} catch (_) {}
if (!grewByElite) return 0;
}
var baseGold = 0;
try {
var b2 = base();
if (b2 && b2.ENEMIES && b2.ENEMIES[kind] && isFinite(Number(b2.ENEMIES[kind].gold))) {
baseGold = Math.max(1, Math.floor(Number(b2.ENEMIES[kind].gold)));
} else {
baseGold = Math.max(1, Math.floor(gold - (Number(PREV.gold) || 0)));
}
} catch (_) { baseGold = 2; }
var bonus = Math.max(1, Math.ceil(baseGold * 0.5));
var paid = 0;
try {
var frozen = false;
try { frozen = !!(Object.isFrozen && Object.isFrozen(run)) || !!(Object.isSealed && Object.isSealed(run)); } catch (_) {}
if (!frozen) {
var before = Number(run.gold) || 0;
try { run.gold = before + bonus; } catch (_) { frozen = true; }
if (!frozen && (Number(run.gold) || 0) >= before + bonus) paid = bonus;
}
} catch (_) { paid = 0; }
ELITE_FLOOR = hole; /* spent for this floor either way: never double-pay */
try {
ECHO_STATS.echoes = (ECHO_STATS.echoes || 0) + 1;
if (paid > 0) ECHO_STATS.echoGold = (ECHO_STATS.echoGold || 0) + paid;
saveEchoStats();
} catch (_) {}
try { sfxEchoBless(); } catch (_) {}
try {
musicToast('Relic Echo', (paid > 0 ? '+' + paid + 'g tribute' : 'tribute remembered') +
' - first elite haunt on floor ' + (hole + 1) + ' (' + kind + ').');
} catch (_) {}
try {
if (typeof window !== 'undefined' && typeof window.CustomEvent === 'function') {
window.dispatchEvent(new CustomEvent('gravegain5d:music-relic-echo',
{ detail: { kind: kind, bonus: paid, hole: hole } }));
}
} catch (_) {}
return paid;
} catch (_) { return 0; }
}

/* ---------------- music toast + toggle UI + report line ----------------
 * Own DOM ids (distinct from the v1 systems module ids): gg5dMusicToasts for toasts,
 * gg5dMusicToggle for the music switch, gg5dMusicReportLine for the
 * game-over report line. All nodes are created lazily and every access is
 * guarded so a missing menu/banner never throws. */
var MUSIC_TOAST_ID = 'gg5dMusicToasts';
var MUSIC_TOGGLE_ID = 'gg5dMusicToggle';
var MUSIC_REPORT_ID = 'gg5dMusicReportLine';
function musicToastBox() {
try {
var box = $(MUSIC_TOAST_ID);
if (box) return box;
box = document.createElement('div');
box.id = MUSIC_TOAST_ID;
box.setAttribute('role', 'status');
box.style.cssText = 'position:absolute;top:8px;left:8px;z-index:1210;display:flex;flex-direction:column;gap:6px;pointer-events:none;max-width:80%;';
var stage = $('gg5dStage');
if (stage) {
try { if (!stage.style.position) stage.style.position = 'relative'; } catch (_) {}
stage.appendChild(box);
} else if (document.body) document.body.appendChild(box);
return box;
} catch (_) { return null; }
}
function musicToast(title, text, ms) {
try {
var box = musicToastBox();
if (!box) return;
var n = document.createElement('div');
n.style.cssText = 'background:rgba(8,10,24,.94);border:1px solid rgba(34,211,238,.55);border-radius:10px;padding:8px 10px;color:#a5f3fc;font:600 12px/1.4 sans-serif;pointer-events:none;';
var t = document.createElement('div');
t.style.cssText = 'font-weight:800;color:#fff;margin-bottom:2px;';
try { t.textContent = String(title == null ? 'Music' : title); } catch (_) {}
n.appendChild(t);
if (text != null && String(text)) {
var p = document.createElement('p');
p.style.cssText = 'margin:0;color:#a5f3fc;';
try { p.textContent = String(text); } catch (_) {}
n.appendChild(p);
}
box.appendChild(n);
while (box.children.length > 3) { try { box.removeChild(box.firstChild); } catch (_) { break; } }
var ttl = (typeof ms === 'number' && ms > 0) ? ms : 3800;
setTimeout(function () { try { if (n.parentNode) n.parentNode.removeChild(n); } catch (_) {} }, ttl);
} catch (_) {}
}
function paintToggle() {
try {
var btn = $(MUSIC_TOGGLE_ID);
if (!btn) return;
var label = SETTINGS.musicOn ? 'Music: ON' : 'Music: OFF';
try { btn.textContent = label; } catch (_) {}
try { btn.setAttribute('aria-pressed', SETTINGS.musicOn ? 'true' : 'false'); } catch (_) {}
try { btn.title = SETTINGS.musicOn ? 'Mute the dungeon synth (persists)' : 'Unmute the dungeon synth (persists)'; } catch (_) {}
} catch (_) {}
}
function toggleMusic() {
try {
SETTINGS.musicOn = !SETTINGS.musicOn;
try { ECHO_STATS.toggles = (ECHO_STATS.toggles || 0) + 1; saveEchoStats(); } catch (_) {}
saveSettings();
paintToggle();
try {
if (!SETTINGS.musicOn) {
try { if (AC && AC.state === 'running') AC.suspend(); } catch (_) {}
} else {
try { if (AC && AC.state === 'suspended' && gestureArmed) AC.resume(); } catch (_) {}
}
} catch (_) {}
try { musicToast('Dungeon Synth', SETTINGS.musicOn ? 'Music on - delve deeper.' : 'Music off - silent delving.'); } catch (_) {}
return SETTINGS.musicOn;
} catch (_) { return false; }
}
function ensureToggleUI() {
try {
var menu = $('gg5dMenu');
if (!menu) return;
if ($(MUSIC_TOGGLE_ID)) { paintToggle(); return; }
var btn = document.createElement('button');
btn.id = MUSIC_TOGGLE_ID;
btn.type = 'button';
btn.style.cssText = 'margin-top:8px;background:#0b1220;border:1px solid rgba(34,211,238,.5);border-radius:8px;color:#a5f3fc;font-weight:800;padding:6px 12px;cursor:pointer;font-size:12px;';
try { btn.addEventListener('click', function () { try { armGesture(); toggleMusic(); } catch (_) {} }); } catch (_) {}
try { menu.appendChild(btn); } catch (_) {}
paintToggle();
} catch (_) {}
}
function appendMusicReport(run) {
try {
var card = $('gg5dBannerCard');
if (!card) return;
var old = $(MUSIC_REPORT_ID);
if (old && old.parentNode) { try { old.parentNode.removeChild(old); } catch (_) {} }
var div = document.createElement('div');
div.id = MUSIC_REPORT_ID;
div.style.cssText = 'margin-top:8px;text-align:left;background:rgba(34,211,238,.1);border:1px solid rgba(34,211,238,.4);border-radius:10px;padding:8px 10px;color:#cffafe;font:400 12px/1.5 system-ui,sans-serif;';
var rows = [];
try {
rows.push('Synth: ' + (SETTINGS.musicOn ? 'on' : 'muted'));
rows.push('Relic Echo x' + (ECHO_STATS.echoes || 0) + ' (+' + (ECHO_STATS.echoGold || 0) + 'g)');
rows.push('Fanfares ' + (ECHO_STATS.fanfares || 0) + ' / dirges ' + (ECHO_STATS.dirges || 0));
try {
if (run) {
var sc = 0;
var b = base();
if (b && typeof b.score === 'function') { try { sc = b.score(run); } catch (_) {} }
rows.push(run.win ? 'Transcended - score ' + sc : 'Fell on floor ' + ((Number(run.hole) || 0) + 1));
}
} catch (_) {}
} catch (_) {}
try { div.textContent = rows.join('  |  '); } catch (_) {}
try { card.appendChild(div); } catch (_) {}
} catch (_) {}
}
function clearMusicReport() {
try { var old = $(MUSIC_REPORT_ID); if (old && old.parentNode) old.parentNode.removeChild(old); } catch (_) {}
}

/* ---------------- gesture start + event poll ----------------
 * Browsers require a user gesture before AudioContext may run: the first
 * pointerdown/keydown/touchend arms the context and starts the schedulers.
 * The poll (every 500ms, offset from v1's 400ms cadence) reads
 * getState().run and drives: Relic Echo payouts, hit thuds on hp drops,
 * level-up chimes, victory fanfares, defeat dirges, per-floor echo resets,
 * and the hidden-duck gain. It never wraps doAction (v1 already does), so
 * the two modules cannot double-fire. */
function armGesture() {
try {
if (!gestureArmed) gestureArmed = true;
try { if (ensureCtx()) startLoop(); } catch (_) {}
try { startHeartbeat(); } catch (_) {}
} catch (_) {}
}
function bindGestures() {
try {
var opts = false;
try {
if (document.addEventListener) {
document.addEventListener('pointerdown', function () { try { armGesture(); } catch (_) {} }, opts);
document.addEventListener('keydown', function (ev) {
try {
armGesture();
if (!ev || ev.defaultPrevented) return;
var k = ev.key;
if (k === 'm' || k === 'M') { try { ev.preventDefault(); } catch (_) {} try { toggleMusic(); } catch (_) {} }
} catch (_) {}
}, opts);
document.addEventListener('touchend', function () { try { armGesture(); } catch (_) {} }, opts);
}
} catch (_) {}
try {
if (typeof document !== 'undefined' && document.addEventListener) {
document.addEventListener('visibilitychange', function () { try { applyDuck(); } catch (_) {} });
}
} catch (_) {}
try {
if (typeof window !== 'undefined' && window.addEventListener) {
window.addEventListener('gravegain5d:run-end', function (ev) {
try {
var d = (ev && ev.detail) ? ev.detail : null;
var run = runState();
try { appendMusicReport(run || d); } catch (_) {}
} catch (_) {}
});
}
} catch (_) {}
} catch (_) {}
}
function seedPrev(run) {
try {
PREV.kills = (run && typeof run.kills === 'number') ? run.kills : 0;
PREV.gold = (run && typeof run.gold === 'number') ? run.gold : 0;
PREV.level = (run && typeof run.level === 'number') ? run.level : 1;
PREV.hp = (run && typeof run.hp === 'number') ? run.hp : -1;
PREV.hole = (run && typeof run.hole === 'number') ? run.hole : 0;
PREV.over = !!(run && run.over);
PREV.foeHp = foeSnapshot(run);
} catch (_) {}
}
function musicPollTick() {
try {
var run = runState();
if (!run) return;
if (PREV.kills < 0 || PREV.hole === -999) { try { seedPrev(run); } catch (_) {} return; }
var hole = (typeof run.hole === 'number') ? run.hole : 0;
try {
if (typeof run.hp === 'number' && typeof PREV.hp === 'number' && run.hp < PREV.hp && !run.over) {
try { sfxHit(PREV.hp - run.hp); } catch (_) {}
}
} catch (_) {}
try {
if (typeof run.level === 'number' && typeof PREV.level === 'number' && run.level > PREV.level) {
try { sfxLevel(run.level); } catch (_) {}
}
} catch (_) {}
try { relicEchoTick(run); } catch (_) {}
try {
var nowOver = !!run.over;
if (nowOver && !PREV.over) {
try { if (run.win) sfxVictory(); else sfxDefeat(); } catch (_) {}
try { appendMusicReport(run); } catch (_) {}
} else if (!nowOver && PREV.over) {
try { clearMusicReport(); } catch (_) {}
ELITE_FLOOR = -1;
}
PREV.over = nowOver;
} catch (_) {}
try {
PREV.kills = (typeof run.kills === 'number') ? run.kills : PREV.kills;
PREV.gold = (typeof run.gold === 'number') ? run.gold : PREV.gold;
PREV.level = (typeof run.level === 'number') ? run.level : PREV.level;
PREV.hp = (typeof run.hp === 'number') ? run.hp : PREV.hp;
PREV.hole = hole;
PREV.foeHp = foeSnapshot(run);
} catch (_) {}
try { applyDuck(); } catch (_) {}
} catch (_) {}
}
function wrapStartRunMusic() {
/* Clear the per-run echo + report on each fresh run. Guarded so a missing
 * or already-wrapped startRun is a silent no-op; never breaks v1's wrap. */
try {
var b = base();
if (!b || typeof b.startRun !== 'function') return;
try { if (b.startRun.__gg5dMusicWrapped) return; } catch (_) {}
var orig = b.startRun;
var wrapped = function () {
try {
var out = orig.apply(this, arguments);
var run = null;
try {
var G = (typeof b.getState === 'function') ? b.getState() : null;
run = (G && G.run) ? G.run : null;
} catch (_) { run = null; }
try { ELITE_FLOOR = -1; } catch (_) {}
try { if (run) seedPrev(run); } catch (_) {}
try { clearMusicReport(); } catch (_) {}
try { armGesture(); } catch (_) {}
return out;
} catch (_) {
try { return orig.apply(this, arguments); } catch (_) {}
}
};
try { wrapped.__gg5dMusicWrapped = true; } catch (_) {}
try { b.startRun = wrapped; } catch (_) {}
} catch (_) {}
}

/* ---------------- boot (idempotent, fail-open) + public API ---------------- */
var MUSIC_BOOTED = false;
function bootMusic() {
try {
if (MUSIC_BOOTED) return;
MUSIC_BOOTED = true;
try { bindGestures(); } catch (_) {}
try { ensureToggleUI(); } catch (_) {}
try { wrapStartRunMusic(); } catch (_) {}
try {
var run = runState();
if (run) seedPrev(run);
} catch (_) {}
try { setInterval(musicPollTick, 500); } catch (_) {}
try { setTimeout(ensureToggleUI, 1500); } catch (_) {}
try { setTimeout(wrapStartRunMusic, 1500); } catch (_) {}
} catch (_) {}
}
try {
if (typeof window !== 'undefined') {
var api = {
toggle: function () { try { armGesture(); return toggleMusic(); } catch (_) { return false; } },
isOn: function () { try { return !!SETTINGS.musicOn && !hostMuted(); } catch (_) { return false; } },
echoes: function () { try { return { echoes: ECHO_STATS.echoes || 0, echoGold: ECHO_STATS.echoGold || 0 }; } catch (_) { return null; } },
report: function () { try { var r = runState(); appendMusicReport(r); return true; } catch (_) { return false; } },
hit: function (d) { try { return sfxHit(d); } catch (_) { return false; } },
fanfare: function () { try { return sfxVictory(); } catch (_) { return false; } },
dirge: function () { try { return sfxDefeat(); } catch (_) { return false; } }
};
try { window.GraveGain5DMusic = api; } catch (_) {}
try { window.__gravegain5dAMusic = api; } catch (_) {}
}
} catch (_) {}
try {
if (typeof document !== 'undefined' && document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', function () { try { bootMusic(); } catch (_) {} });
} else bootMusic();
try { setTimeout(bootMusic, 1500); } catch (_) {}
} catch (_) {}

} catch (_) { /* music DLC must never break the base game */ }
})();
