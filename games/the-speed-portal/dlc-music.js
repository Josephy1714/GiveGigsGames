// The Speed Portal - DLC Music Module (v2): adaptive synthwave engine + Slipstream Drafting.
// Loads AFTER game.js and dlc-systems.js. Additive only: wraps globals, poll-based.
// Requires: window.resetGame, window.endGame (else silent bail). Never duplicates
// window.__speedPortalDLC, sportal-dlc-* keys, or v1 DOM ids.
(function () {
'use strict';
try {
if (window.__speedPortalMusic) return;
window.__speedPortalMusic = { version: 2 };
} catch (_) { return; }
try {
if (typeof window.resetGame !== 'function' || typeof window.endGame !== 'function') return;
} catch (_) { return; }

var SET_KEY = 'sportal-music-settings-v1';
var STAT_KEY = 'sportal-music-stats-v1';
var REP_KEY = 'sportal-music-report-v1';

function $(id) { try { return document.getElementById(id); } catch (_) { return null; } }
function clamp(v, lo, hi) { try { v = Number(v); if (!isFinite(v)) return lo; return v < lo ? lo : (v > hi ? hi : v); } catch (_) { return lo; } }
function now_s() { try { return Date.now() / 1000; } catch (_) { return 0; } }

function storeGet(key, fallback) {
try {
var raw = null;
try { raw = localStorage.getItem(key); } catch (_) { return fallback; }
if (!raw) return fallback;
var p = null;
try { p = JSON.parse(raw); } catch (_) { return fallback; }
return (p && typeof p === 'object') ? p : fallback;
} catch (_) { return fallback; }
}
function storeSet(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {} }

function read() {
try {
var d = 0, sp = 26, combo = 0, sh = false, inv = 0, act = false, boost = 0;
try { if (typeof distance !== 'undefined' && isFinite(distance)) d = distance; } catch (_) {}
try { if (typeof baseSpeed !== 'undefined' && isFinite(baseSpeed)) sp = baseSpeed; } catch (_) {}
try { if (typeof ringCombo !== 'undefined' && isFinite(ringCombo)) combo = ringCombo | 0; } catch (_) {}
try { if (typeof hasShield !== 'undefined') sh = !!hasShield; } catch (_) {}
try { if (typeof invulnTimer !== 'undefined' && isFinite(invulnTimer)) inv = invulnTimer; } catch (_) {}
try { if (typeof gameActive !== 'undefined') act = !!gameActive; } catch (_) {}
try { if (typeof boostTimer !== 'undefined' && isFinite(boostTimer)) boost = boostTimer; } catch (_) {}
return { distance: d, speed: sp, ringCombo: combo, shield: sh, invuln: inv, active: act, boost: boost };
} catch (_) { return { distance: 0, speed: 26, ringCombo: 0, shield: false, invuln: 0, active: false, boost: 0 }; }
}
function baseMuted() { try { return (typeof isMuted !== 'undefined') ? !!isMuted : false; } catch (_) { return false; } }

var settings = Object.assign({ musicOn: true, rideGain: 0.8, menuGain: 0.7 }, storeGet(SET_KEY, {}));
function saveSettings() { try { storeSet(SET_KEY, settings); } catch (_) {} }
var stats = Object.assign({ drafts: 0, warpBonus: 0, fanfares: 0, whooshes: 0, arps: 0, crashes: 0, toggles: 0 }, storeGet(STAT_KEY, {}));
function saveStats() { try { storeSet(STAT_KEY, stats); } catch (_) {} }

var run = {
lastFeed: '', lastCombo: 0, lastShield: true, lastDist: 0, lastRate: 0,
lastPollT: 0, lastPollDist: 0, effSpeed: 26,
draftHold: 0, draftGranted: false, draftWindow: false, draftBest: 0,
nextFanfare: 500, menuBars: 0, rideSteps: 0
};

// ---- Audio core: one lazy AudioContext, three sub-buses, modest gains ----
var AC = null, master = null, menuBus = null, rideBus = null, sfxBus = null;
var noiseBuf = null, started = false, ducked = false;
var MENU_GAIN = 0.16, RIDE_GAIN = 0.20, SFX_GAIN = 0.22;

function ac() {
try {
if (AC) return AC;
var Ctor = window.AudioContext || window.webkitAudioContext;
if (!Ctor) return null;
AC = new Ctor();
try {
master = AC.createGain(); master.gain.value = 0.9; master.connect(AC.destination);
menuBus = AC.createGain(); menuBus.gain.value = MENU_GAIN * (settings.menuGain || 0.7); menuBus.connect(master);
rideBus = AC.createGain(); rideBus.gain.value = RIDE_GAIN * (settings.rideGain || 0.8); rideBus.connect(master);
sfxBus = AC.createGain(); sfxBus.gain.value = SFX_GAIN; sfxBus.connect(master);
var len = Math.floor(AC.sampleRate * 1.0);
noiseBuf = AC.createBuffer(1, len, AC.sampleRate);
var ch = noiseBuf.getChannelData(0);
for (var i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
} catch (_) {}
return AC;
} catch (_) { return null; }
}
function resumeAc() {
try {
var c = ac();
if (!c) return;
if (c.state === 'suspended') { try { c.resume(); } catch (_) {} }
} catch (_) {}
}
function effectiveAudible() {
try { return settings.musicOn && !baseMuted() && !document.hidden; } catch (_) { return settings.musicOn && !baseMuted(); }
}
function applyDuck() {
try {
if (!AC || !master) return;
var t = AC.currentTime;
var target = 0.9;
try {
if (baseMuted() || !settings.musicOn) target = 0.0;
else if (document.hidden || ducked) target = 0.12;
} catch (_) {}
try { master.gain.cancelScheduledValues(t); } catch (_) {}
try { master.gain.setTargetAtTime(target, t, 0.08); } catch (_) {}
} catch (_) {}
}
function midiHz(m) { try { return 440 * Math.pow(2, (m - 69) / 12); } catch (_) { return 440; } }
function tone(bus, type, freq, t0, dur, vol, slideTo) {
try {
if (!AC || !bus) return;
freq = Number(freq); if (!isFinite(freq) || freq <= 0) return;
vol = clamp(vol, 0.0001, 0.5); dur = clamp(dur, 0.03, 2.5);
var o = AC.createOscillator(), g = AC.createGain();
o.type = type; o.frequency.setValueAtTime(freq, t0);
if (slideTo && isFinite(slideTo) && slideTo > 0) { try { o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur); } catch (_) {} }
g.gain.setValueAtTime(0.0001, t0);
g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
o.connect(g); g.connect(bus);
try { o.start(t0); o.stop(t0 + dur + 0.05); } catch (_) {}
} catch (_) {}
}
function noiseHit(bus, t0, dur, vol, filterType, freq, q, slideTo) {
try {
if (!AC || !bus || !noiseBuf) return;
dur = clamp(dur, 0.03, 2.0); vol = clamp(vol, 0.0001, 0.5);
var src = AC.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
var f = AC.createBiquadFilter(); f.type = filterType || 'bandpass';
f.frequency.setValueAtTime(freq || 1200, t0); f.Q.value = q || 1.0;
if (slideTo && isFinite(slideTo)) { try { f.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur); } catch (_) {} }
var g = AC.createGain();
g.gain.setValueAtTime(0.0001, t0);
g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
src.connect(f); f.connect(g); g.connect(bus);
try { src.start(t0); src.stop(t0 + dur + 0.05); } catch (_) {}
} catch (_) {}
}

// ---- Synthwave menu loop: minor-pad + gated bass, 8 bars, zero assets ----
var MENU_CHORDS = [
[45, 48, 52, 55], [41, 45, 48, 52], [43, 47, 50, 55], [43, 47, 50, 53],
[45, 48, 52, 55], [41, 45, 48, 52], [48, 52, 55, 59], [43, 47, 55, 59]
];
var MENU_BASS_PAT = [0, 0, 7, 0, 3, 0, 5, 7, 0, 0, 7, 0, 10, 7, 5, 3];
var menuTimer = null, menuStep = 0, menuNextT = 0;
function menuBpm() { try { return 96; } catch (_) { return 96; } }
function menuTick() {
try {
if (!AC || !started) return;
if (!settings.musicOn || baseMuted()) { try { menuNextT = AC.currentTime + 0.1; } catch (_) {} return; }
var s = null; try { s = read(); } catch (_) { s = null; }
if (s && s.active) { try { menuNextT = AC.currentTime + 0.1; } catch (_) {} return; }
var spb = 60 / menuBpm() / 2;
try {
while (menuNextT < AC.currentTime + 0.35) {
var idx = menuStep % 128;
var bar = Math.floor(idx / 16) % MENU_CHORDS.length;
var chord = MENU_CHORDS[bar];
var six = idx % 16;
if (six === 0) {
for (var v = 0; v < chord.length; v++) {
try { tone(menuBus, 'sawtooth', midiHz(chord[v]), menuNextT, 1.9, 0.028); } catch (_) {}
try { tone(menuBus, 'triangle', midiHz(chord[v] + 12), menuNextT, 1.7, 0.020); } catch (_) {}
}
try { run.menuBars++; } catch (_) {}
}
var bassIv = MENU_BASS_PAT[six];
try { tone(menuBus, 'square', midiHz(chord[0] - 12 + bassIv), menuNextT, 0.16, six % 4 === 2 ? 0.055 : 0.038); } catch (_) {}
if (six % 4 === 0) { try { noiseHit(menuBus, menuNextT, 0.05, 0.020, 'highpass', 6000, 0.8); } catch (_) {} }
if (six % 8 === 4) { try { noiseHit(menuBus, menuNextT, 0.09, 0.030, 'bandpass', 1800, 1.2); } catch (_) {} }
if (six === 12 && bar === 7) { try { tone(menuBus, 'sine', midiHz(79), menuNextT, 0.3, 0.030, midiHz(91)); } catch (_) {} }
menuNextT += spb; menuStep++;
}
} catch (_) {}
} catch (_) {}
}
function startMenuLoop() {
try {
if (menuTimer) return;
resumeAc(); if (!AC) return;
try { menuNextT = AC.currentTime + 0.08; } catch (_) { menuNextT = 0; }
menuStep = 0;
menuTimer = setInterval(function () { try { menuTick(); } catch (_) {} }, 90);
} catch (_) {}
}

// ---- Ride layer: 16th-note sequencer whose tempo follows polled speed ----
var RIDE_ROOTS = [33, 33, 29, 31, 33, 33, 36, 31];
var RIDE_ARP_OFF = [0, 3, 7, 12, 7, 3, 10, 7, 0, 3, 7, 12, 15, 12, 7, 3];
var rideTimer = null, rideStep = 0, rideNextT = 0, lastRideBpm = 118;
function rideBpmFor(speed, dist) {
try {
var bpm = 104 + (Number(speed) - 26) * 2.6 + Math.min(24, Number(dist) / 1200);
if (!isFinite(bpm)) bpm = 118;
return clamp(bpm, 100, 172);
} catch (_) { return 118; }
}
function rideTick() {
try {
if (!AC || !started) return;
if (!settings.musicOn || baseMuted()) { try { rideNextT = AC.currentTime + 0.1; } catch (_) {} return; }
var s = null; try { s = read(); } catch (_) { s = null; }
if (!s || !s.active) { try { rideNextT = AC.currentTime + 0.1; } catch (_) {} return; }
var bpm = rideBpmFor(s.eff !== undefined ? s.eff : s.speed, s.distance);
try { lastRideBpm = bpm; } catch (_) {}
var spb = 60 / bpm / 4;
try {
while (rideNextT < AC.currentTime + 0.30) {
var idx = rideStep % 128;
var bar = Math.floor(idx / 16) % RIDE_ROOTS.length;
var root = RIDE_ROOTS[bar];
var six = idx % 16;
var boostOn = false;
try { boostOn = (typeof boostTimer !== 'undefined') ? boostTimer > 0 : (s.boost > 0); } catch (_) {}
if (six % 2 === 0) {
try { tone(rideBus, 'sawtooth', midiHz(root), rideNextT, 0.14, boostOn ? 0.075 : 0.058); } catch (_) {}
}
if (six % 4 === 2) { try { noiseHit(rideBus, rideNextT, 0.04, 0.022, 'highpass', 7000, 0.7); } catch (_) {} }
if (six % 8 === 4) { try { noiseHit(rideBus, rideNextT, 0.10, 0.035, 'bandpass', 1900, 1.1); } catch (_) {} }
var arpIv = RIDE_ARP_OFF[six];
try { tone(rideBus, 'square', midiHz(root + 24 + arpIv), rideNextT, 0.09, six % 4 === 0 ? 0.028 : 0.018); } catch (_) {}
if (six === 0) { try { tone(rideBus, 'sine', midiHz(root - 12), rideNextT, 0.5, 0.060); } catch (_) {} }
if (boostOn && six % 2 === 1) { try { tone(rideBus, 'triangle', midiHz(root + 36), rideNextT, 0.07, 0.020); } catch (_) {} }
if (six === 14 && bar === 3) { try { tone(rideBus, 'sawtooth', midiHz(root + 12), rideNextT, 0.12, 0.030, midiHz(root + 19)); } catch (_) {} }
try { run.rideSteps++; } catch (_) {}
rideNextT += spb; rideStep++;
}
} catch (_) {}
} catch (_) {}
}
function startRideLoop() {
try {
if (rideTimer) return;
resumeAc(); if (!AC) return;
try { rideNextT = AC.currentTime + 0.08; } catch (_) { rideNextT = 0; }
rideStep = 0;
rideTimer = setInterval(function () { try { rideTick(); } catch (_) {} }, 80);
} catch (_) {}
}

// ---- One-shot SFX: ring-thread arp, near-miss whoosh, shatter crash, fanfare ----
function sfxArp(streak) {
try {
if (!AC || !started || !settings.musicOn || baseMuted()) return;
resumeAc();
var t0 = 0; try { t0 = AC.currentTime + 0.01; } catch (_) { return; }
var base = 76 + (clamp(streak, 0, 24) % 8);
var notes = [base, base + 4, base + 7, base + 12, base + 16];
for (var i = 0; i < notes.length; i++) {
try { tone(sfxBus, 'triangle', midiHz(notes[i]), t0 + i * 0.055, 0.16, 0.075); } catch (_) {}
try { tone(sfxBus, 'sine', midiHz(notes[i] + 12), t0 + i * 0.055, 0.12, 0.030); } catch (_) {}
}
try { stats.arps++; saveStats(); } catch (_) {}
} catch (_) {}
}
function sfxWhoosh() {
try {
if (!AC || !started || !settings.musicOn || baseMuted()) return;
resumeAc();
var t0 = 0; try { t0 = AC.currentTime + 0.01; } catch (_) { return; }
try { noiseHit(sfxBus, t0, 0.32, 0.10, 'bandpass', 900, 1.4, 4200); } catch (_) {}
try { tone(sfxBus, 'sine', 220, t0, 0.30, 0.045, 880); } catch (_) {}
try { tone(sfxBus, 'triangle', 440, t0 + 0.05, 0.22, 0.030, 1320); } catch (_) {}
try { stats.whooshes++; saveStats(); } catch (_) {}
} catch (_) {}
}
function sfxCrash() {
try {
if (!AC || !started || !settings.musicOn || baseMuted()) return;
resumeAc();
var t0 = 0; try { t0 = AC.currentTime + 0.01; } catch (_) { return; }
try { noiseHit(sfxBus, t0, 0.5, 0.13, 'lowpass', 3200, 0.6, 220); } catch (_) {}
try { tone(sfxBus, 'sawtooth', 330, t0, 0.45, 0.10, 55); } catch (_) {}
try { tone(sfxBus, 'square', 165, t0 + 0.02, 0.40, 0.055, 41); } catch (_) {}
try { tone(sfxBus, 'triangle', 660, t0 + 0.22, 0.25, 0.035, 220); } catch (_) {}
try { stats.crashes++; saveStats(); } catch (_) {}
} catch (_) {}
}
function sfxFanfare(milestone) {
try {
if (!AC || !started || !settings.musicOn || baseMuted()) return;
resumeAc();
var t0 = 0; try { t0 = AC.currentTime + 0.01; } catch (_) { return; }
var root = 60 + ((Math.floor(milestone / 500) % 4) * 2);
var seq = [root, root + 4, root + 7, root + 12, root + 7, root + 12, root + 16];
for (var i = 0; i < seq.length; i++) {
try { tone(sfxBus, 'square', midiHz(seq[i]), t0 + i * 0.09, 0.20, 0.055); } catch (_) {}
try { tone(sfxBus, 'triangle', midiHz(seq[i] - 12), t0 + i * 0.09, 0.22, 0.040); } catch (_) {}
}
try { noiseHit(sfxBus, t0 + seq.length * 0.09, 0.25, 0.040, 'highpass', 6500, 0.7); } catch (_) {}
try { stats.fanfares++; saveStats(); } catch (_) {}
} catch (_) {}
}
function sfxDraftWarp() {
try {
if (!AC || !started) return;
if (!settings.musicOn || baseMuted()) return;
resumeAc();
var t0 = 0; try { t0 = AC.currentTime + 0.01; } catch (_) { return; }
var seq = [57, 60, 64, 67, 72, 76, 79, 84];
for (var i = 0; i < seq.length; i++) {
try { tone(sfxBus, 'sawtooth', midiHz(seq[i]), t0 + i * 0.07, 0.18, 0.050); } catch (_) {}
}
try { noiseHit(sfxBus, t0, 0.6, 0.07, 'bandpass', 700, 1.0, 5200); } catch (_) {}
} catch (_) {}
}
function sfxToggleBlip(on) {
try {
if (!AC || !started) return;
resumeAc();
var t0 = 0; try { t0 = AC.currentTime + 0.01; } catch (_) { return; }
try { tone(sfxBus, 'sine', on ? 660 : 520, t0, 0.12, 0.060, on ? 990 : 390); } catch (_) {}
} catch (_) {}
}

// ---- Speed sensing: prefer baseSpeed, else distance-rate fallback ----
var DRAFT_LO = 34, DRAFT_HI = 48, DRAFT_NEED = 10.0, DRAFT_BONUS = 150;
function effSpeedOf(s, dt) {
try {
var v = NaN;
try { if (typeof baseSpeed !== 'undefined' && isFinite(baseSpeed)) v = baseSpeed; } catch (_) {}
if (isFinite(v) && v > 0) {
var b = 0;
try { b = (typeof boostTimer !== 'undefined' && boostTimer > 0) ? 18 : 0; } catch (_) {}
try { run.effSpeed = v + b; } catch (_) {}
return v + b;
}
if (s && isFinite(s.distance) && dt > 0.05) {
var rate = (s.distance - run.lastPollDist) / dt / 0.55;
if (isFinite(rate) && rate > 0 && rate < 200) {
try { run.effSpeed = rate; } catch (_) {}
return rate;
}
}
return run.effSpeed || 26;
} catch (_) { return 26; }
}
function inDraftWindow(eff) {
try {
eff = Number(eff); if (!isFinite(eff)) return false;
var lo = DRAFT_LO, hi = DRAFT_HI;
try {
var span = hi - lo, mid = (lo + hi) / 2;
var wob = Math.sin(now_s() / 9) * 1.5;
lo = mid - span / 2 + wob * 0.2; hi = mid + span / 2 + wob * 0.2;
} catch (_) {}
return eff >= lo && eff <= hi;
} catch (_) { return false; }
}

// ---- Banner + toast UI (unique ids, never v1 ids) ----
var musicToastWrap = null;
function ensureMusicToasts() {
try {
if (musicToastWrap && musicToastWrap.parentElement) return musicToastWrap;
musicToastWrap = document.createElement('div');
musicToastWrap.id = 'sportal-music-toast-wrap';
musicToastWrap.setAttribute('aria-live', 'polite');
Object.assign(musicToastWrap.style, {
position: 'absolute', left: '12px', bottom: '56px', zIndex: '32',
display: 'flex', flexDirection: 'column', gap: '8px',
maxWidth: 'min(330px, 72%)', pointerEvents: 'none'
});
var host = null;
try { host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body; } catch (_) { host = document.body; }
host.appendChild(musicToastWrap);
return musicToastWrap;
} catch (_) { return null; }
}
function musicToast(title, body, ms) {
try {
var wrap = ensureMusicToasts(); if (!wrap) return;
var el = document.createElement('div');
el.className = 'sportal-music-toast';
Object.assign(el.style, {
background: 'rgba(30,10,50,0.93)', border: '1px solid #c084fc', borderRadius: '10px',
color: '#f5f3ff', padding: '8px 12px', font: '600 12px/1.4 system-ui',
boxShadow: '0 6px 24px rgba(0,0,0,0.45)', pointerEvents: 'auto'
});
var h = document.createElement('div');
h.textContent = title; h.style.color = '#d8b4fe';
el.appendChild(h);
if (body) {
var sub = document.createElement('div');
sub.textContent = body; sub.style.fontWeight = '400'; sub.style.color = '#ede9fe';
el.appendChild(sub);
}
wrap.appendChild(el);
while (wrap.children.length > 3) { try { wrap.removeChild(wrap.firstChild); } catch (_) { break; } }
setTimeout(function () { try { el.remove(); } catch (_) {} }, ms || 3400);
} catch (_) {}
}
function announceDraftWarp(held) {
try {
try {
if (typeof feedEl !== 'undefined' && feedEl) {
feedEl.textContent = 'SLIPSTREAM DRAFT! Held the window ' + held.toFixed(1) + 's — +' + DRAFT_BONUS + 'm warp jump!';
} else {
var f = $('portal-feed');
if (f) f.textContent = 'SLIPSTREAM DRAFT! +' + DRAFT_BONUS + 'm warp jump!';
}
} catch (_) {}
try { musicToast('🌪️ SLIPSTREAM DRAFT!', 'Held the slip window ' + held.toFixed(1) + 's — +' + DRAFT_BONUS + 'm warp jump!'); } catch (_) {}
try { if (typeof updateHUD === 'function') updateHUD(); } catch (_) {}
} catch (_) {}
}

// ---- Master poll (250ms): feed SFX, fanfare, tempo sense + Slipstream Drafting ----
var pollTimer = null, POLL_MS = 250;
function pollTick() {
try {
var t = now_s();
var dt = run.lastPollT ? (t - run.lastPollT) : (POLL_MS / 1000);
if (!isFinite(dt) || dt <= 0) dt = POLL_MS / 1000;
if (dt > 2) dt = 2;
run.lastPollT = t;
var s = null; try { s = read(); } catch (_) { return; }
var eff = 26;
try { eff = effSpeedOf(s, dt); } catch (_) {}
try { applyDuck(); } catch (_) {}
if (!s.active) {
try { run.lastPollDist = s.distance; run.lastDist = s.distance; } catch (_) {}
return;
}
// Feed-driven SFX (guarded text reads; base game owns the feed).
var feedText = '';
try {
if (typeof feedEl !== 'undefined' && feedEl && feedEl.textContent) feedText = feedEl.textContent;
else { var f = $('portal-feed'); feedText = f ? (f.textContent || '') : ''; }
} catch (_) { feedText = ''; }
try {
if (feedText !== run.lastFeed) {
run.lastFeed = feedText;
if (/NEAR MISS/i.test(feedText)) { try { sfxWhoosh(); } catch (_) {} }
else if (/SHIELD SHATTERED/i.test(feedText)) { try { sfxCrash(); } catch (_) {} }
else if (/HYPER RING/i.test(feedText)) { try { sfxArp(Math.max(4, s.ringCombo)); } catch (_) {} }
else if (/RAMP LAUNCH/i.test(feedText)) { try { sfxWhoosh(); } catch (_) {} }
else if (/SHIELD RECHARGED/i.test(feedText)) { try { sfxArp(6); } catch (_) {} }
else if (/PHASE DIVE/i.test(feedText)) { try { sfxWhoosh(); } catch (_) {} }
}
} catch (_) {}
// Ring-thread arp on fresh combo growth.
try {
if (s.ringCombo > run.lastCombo && s.ringCombo >= 2) { try { sfxArp(s.ringCombo); } catch (_) {} }
run.lastCombo = s.ringCombo;
} catch (_) {}
// Shield edge -> crash SFX (independent of feed wording).
try {
if (run.lastShield && !s.shield) { try { sfxCrash(); } catch (_) {} }
run.lastShield = s.shield;
} catch (_) {}
// Milestone fanfare every 500m of new max distance (own lane; v1 uses 1000m).
try {
if (s.distance >= run.nextFanfare) {
try { sfxFanfare(run.nextFanfare); } catch (_) {}
try {
musicToast('🎺 ' + run.nextFanfare + 'm', 'Synth fanfare for the warp choir.');
} catch (_) {}
run.nextFanfare += 500;
try { refreshMusicReport(); } catch (_) {}
}
} catch (_) {}
// Slipstream Drafting: hold the speed window 10s -> +150m warp bonus (guarded).
try {
var inside = false;
try { inside = inDraftWindow(eff); } catch (_) { inside = false; }
try { run.draftWindow = inside; } catch (_) {}
if (inside && !run.draftGranted) {
run.draftHold += dt;
if (run.draftHold > run.draftBest) { try { run.draftBest = run.draftHold; } catch (_) {} }
if (run.draftHold >= DRAFT_NEED) {
run.draftGranted = true;
try {
if (typeof distance !== 'undefined') {
distance += DRAFT_BONUS;
if (typeof updateHUD === 'function') updateHUD();
}
} catch (_) {}
try { stats.drafts++; stats.warpBonus += DRAFT_BONUS; saveStats(); } catch (_) {}
try { announceDraftWarp(run.draftHold); } catch (_) {}
try { sfxDraftWarp(); } catch (_) {}
try { refreshMusicReport(); } catch (_) {}
try { saveRunReport(); } catch (_) {}
}
} else if (!inside) {
run.draftHold = 0;
}
} catch (_) {}
try { run.lastPollDist = s.distance; run.lastDist = s.distance; } catch (_) {}
try { updateDraftMeter(eff); } catch (_) {}
} catch (_) {}
}

// ---- Slipstream meter: thin progress bar under the feed (own DOM id) ----
var draftMeter = null, draftFill = null, draftNote = null;
function ensureDraftMeter() {
try {
if (draftMeter && draftMeter.parentElement) return draftMeter;
var feed = $('portal-feed');
draftMeter = document.createElement('div');
draftMeter.id = 'sportal-music-draft-meter';
Object.assign(draftMeter.style, {
height: '8px', borderRadius: '6px', background: 'rgba(88,28,135,0.55)',
border: '1px solid #c084fc', margin: '6px 12px 0 12px', overflow: 'hidden', zIndex: '9'
});
draftFill = document.createElement('div');
draftFill.id = 'sportal-music-draft-fill';
Object.assign(draftFill.style, {
height: '100%', width: '0%', background: 'linear-gradient(90deg,#22d3ee,#c084fc)',
transition: 'width 0.25s linear'
});
draftMeter.appendChild(draftFill);
draftNote = document.createElement('div');
draftNote.id = 'sportal-music-draft-note';
draftNote.style.cssText = 'color:#d8b4fe;font:600 10px system-ui;margin:2px 12px 0 12px;min-height:13px';
if (feed && feed.parentElement) {
try { feed.parentElement.insertBefore(draftNote, feed.nextSibling); } catch (_) {}
try { feed.parentElement.insertBefore(draftMeter, feed.nextSibling); } catch (_) {}
} else {
var host = null;
try { host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body; } catch (_) { host = document.body; }
try { host.appendChild(draftMeter); host.appendChild(draftNote); } catch (_) {}
}
return draftMeter;
} catch (_) { return null; }
}
function updateDraftMeter(eff) {
try {
ensureDraftMeter();
if (!draftFill || !draftNote) return;
var pct = clamp((run.draftHold / DRAFT_NEED) * 100, 0, 100);
try { draftFill.style.width = pct.toFixed(1) + '%'; } catch (_) {}
var label = '';
try {
if (run.draftGranted) label = '🌪️ drafted +' + DRAFT_BONUS + 'm — hold window again next ride';
else if (run.draftWindow) label = '🌪️ drafting… ' + run.draftHold.toFixed(1) + 's / ' + DRAFT_NEED.toFixed(0) + 's (' + Math.round(eff) + ' window ' + DRAFT_LO + '–' + DRAFT_HI + ')';
else label = 'slip window ' + DRAFT_LO + '–' + DRAFT_HI + ' speed · now ' + Math.round(eff);
} catch (_) {}
try { draftNote.textContent = label; } catch (_) {}
} catch (_) {}
}

// ---- Music toggle + report line (own DOM ids) ----
var musicBar = null, musicToggle = null, musicVol = null, musicReport = null;
function reportText() {
try {
var s = null; try { s = read(); } catch (_) { s = null; }
var tempo = 118; try { tempo = Math.round(lastRideBpm); } catch (_) {}
var dist = 0; try { dist = Math.floor(s ? s.distance : run.lastDist); } catch (_) {}
return '🎵 music ' + (settings.musicOn ? 'ON' : 'OFF') +
' · ride ' + tempo + 'bpm' +
' · draft ' + run.draftHold.toFixed(1) + 's/' + DRAFT_NEED.toFixed(0) + 's' +
(run.draftGranted ? ' ✅' : '') +
' · drafts ' + stats.drafts + ' (+' + stats.warpBonus + 'm)' +
' · dist ' + dist + 'm';
} catch (_) { return '🎵 music report unavailable'; }
}
function refreshMusicReport() {
try {
if (musicReport) { try { musicReport.textContent = reportText(); } catch (_) {} }
try { storeSet(REP_KEY, { t: Date.now(), text: reportText(), stats: stats }); } catch (_) {}
} catch (_) {}
}
function saveRunReport() {
try {
var line = reportText();
try { storeSet(REP_KEY, { t: Date.now(), text: line, stats: stats, run: { best: run.draftBest, dist: Math.floor(run.lastDist) } }); } catch (_) {}
try {
var over = $('TEMPLATE-4weird-game-over-screen');
if (over && ! $('sportal-music-run-line')) {
var d = document.createElement('div');
d.id = 'sportal-music-run-line';
d.style.cssText = 'margin:8px auto 0;max-width:420px;color:#d8b4fe;font:400 12px/1.6 system-ui;text-align:center';
d.textContent = line;
try { over.appendChild(d); } catch (_) {}
} else if (over) {
var ex = $('sportal-music-run-line');
if (ex) ex.textContent = line;
}
} catch (_) {}
} catch (_) {}
}
function buildMusicBar() {
try {
if (musicBar && musicBar.parentElement) return;
musicBar = document.createElement('div');
musicBar.id = 'sportal-music-bar';
Object.assign(musicBar.style, {
position: 'absolute', left: '12px', bottom: '12px', zIndex: '31',
display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap', maxWidth: '70%'
});
musicToggle = document.createElement('button');
musicToggle.type = 'button'; musicToggle.id = 'sportal-music-toggle-btn';
musicToggle.title = 'Toggle adaptive music (M)';
Object.assign(musicToggle.style, {
minHeight: '32px', padding: '4px 10px', borderRadius: '8px',
border: '1px solid #c084fc', background: 'rgba(30,10,50,0.88)',
color: '#f5f3ff', font: '600 11px system-ui', cursor: 'pointer'
});
function paintToggle() { try { musicToggle.textContent = settings.musicOn ? '🎵 Music: ON' : '🎵 Music: OFF'; } catch (_) {} }
musicToggle.addEventListener('click', function (e) {
try { e.stopPropagation(); } catch (_) {}
try {
settings.musicOn = !settings.musicOn; saveSettings();
try { stats.toggles++; saveStats(); } catch (_) {}
paintToggle(); applyDuck(); refreshMusicReport();
try { sfxToggleBlip(settings.musicOn); } catch (_) {}
try { musicToast('🎵 Music ' + (settings.musicOn ? 'ON' : 'OFF'), settings.musicOn ? 'Adaptive synthwave resumed.' : 'Silenced. Base SFX untouched.'); } catch (_) {}
} catch (_) {}
});
musicBar.appendChild(musicToggle);
musicVol = document.createElement('button');
musicVol.type = 'button'; musicVol.id = 'sportal-music-vol-btn';
musicVol.title = 'Cycle ride volume';
Object.assign(musicVol.style, {
minHeight: '32px', padding: '4px 10px', borderRadius: '8px',
border: '1px solid #64748b', background: 'rgba(2,6,23,0.85)',
color: '#e2e8f0', font: '600 11px system-ui', cursor: 'pointer'
});
function paintVol() { try { musicVol.textContent = '🔊 ride ' + Math.round((settings.rideGain || 0.8) * 100) + '%'; } catch (_) {} }
musicVol.addEventListener('click', function (e) {
try { e.stopPropagation(); } catch (_) {}
try {
var steps = [0.5, 0.8, 1.0];
var cur = settings.rideGain || 0.8;
var nx = steps[0];
for (var i = 0; i < steps.length; i++) { if (cur < steps[i] - 0.01) { nx = steps[i]; break; } if (i === steps.length - 1) nx = steps[0]; }
settings.rideGain = nx; saveSettings();
try { if (AC && rideBus) rideBus.gain.setTargetAtTime(RIDE_GAIN * nx, AC.currentTime, 0.05); } catch (_) {}
paintVol(); refreshMusicReport();
} catch (_) {}
});
musicBar.appendChild(musicVol);
musicReport = document.createElement('div');
musicReport.id = 'sportal-music-report-line';
musicReport.style.cssText = 'color:#d8b4fe;font:500 10px/1.5 system-ui;flex-basis:100%';
try { musicReport.textContent = reportText(); } catch (_) {}
musicBar.appendChild(musicReport);
var host = null;
try { host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body; } catch (_) { host = document.body; }
try { host.appendChild(musicBar); } catch (_) {}
paintToggle(); paintVol();
} catch (_) {}
}

// ---- Hooks: reset/endGame wrap, gesture start, hidden duck, keys ----
function hookFn(name, fn) {
try {
var orig = null;
try { orig = window[name]; } catch (_) { orig = null; }
if (typeof orig !== 'function') return;
window[name] = function () {
try { return fn.apply(null, [orig].concat([].slice.call(arguments))); } catch (_) { try { return orig.apply(this, arguments); } catch (_) {} }
};
} catch (_) {}
}
function resetRunState() {
try {
run.lastFeed = ''; run.lastCombo = 0; run.lastShield = true;
run.lastDist = 0; run.lastPollDist = 0; run.lastPollT = 0;
run.draftHold = 0; run.draftGranted = false; run.draftWindow = false; run.draftBest = 0;
run.nextFanfare = 500; run.menuBars = 0; run.rideSteps = 0;
try {
var s = read();
run.lastPollDist = s.distance; run.lastDist = s.distance;
run.lastCombo = s.ringCombo; run.lastShield = s.shield;
} catch (_) {}
try { refreshMusicReport(); } catch (_) {}
try { updateDraftMeter(run.effSpeed || 26); } catch (_) {}
try {
var ex = $('sportal-music-run-line');
if (ex) { try { ex.remove(); } catch (_) {} }
} catch (_) {}
} catch (_) {}
}
function gestureStart() {
try {
if (started) { try { resumeAc(); applyDuck(); } catch (_) {} return; }
started = true;
try { resumeAc(); } catch (_) {}
try { startMenuLoop(); } catch (_) {}
try { startRideLoop(); } catch (_) {}
try { applyDuck(); } catch (_) {}
try { refreshMusicReport(); } catch (_) {}
} catch (_) {}
}
function installGesture() {
try {
var opts = { capture: true };
var once = function () { try { gestureStart(); } catch (_) {} };
try { window.addEventListener('pointerdown', once, opts); } catch (_) {}
try { window.addEventListener('keydown', once, opts); } catch (_) {}
try { window.addEventListener('touchstart', once, opts); } catch (_) {}
try {
var sb = $('TEMPLATE-4weird-start-btn');
if (sb) sb.addEventListener('click', once, { capture: true });
} catch (_) {}
} catch (_) {}
}
function installDuck() {
try {
var onHide = function () {
try {
ducked = !!document.hidden;
try { applyDuck(); } catch (_) {}
if (!document.hidden) {
try { resumeAc(); } catch (_) {}
try { applyDuck(); } catch (_) {}
if (AC) {
try { rideNextT = Math.max(rideNextT, AC.currentTime + 0.08); } catch (_) {}
try { menuNextT = Math.max(menuNextT, AC.currentTime + 0.08); } catch (_) {}
}
}
} catch (_) {}
};
try { document.addEventListener('visibilitychange', onHide); } catch (_) {}
try { window.addEventListener('pagehide', function () { try { ducked = true; applyDuck(); } catch (_) {} }); } catch (_) {}
try { window.addEventListener('blur', function () { try { ducked = true; applyDuck(); } catch (_) {} }); } catch (_) {}
try { window.addEventListener('focus', function () { try { ducked = false; applyDuck(); } catch (_) {} }); } catch (_) {}
} catch (_) {}
}
function installKeys() {
try {
window.addEventListener('keydown', function (e) {
try {
if (!e) return;
var tag = '';
try { tag = (e.target && e.target.tagName) || ''; } catch (_) {}
if (tag === 'INPUT' || tag === 'TEXTAREA') return;
try { if (e.target && e.target.matches && e.target.matches('select, [contenteditable="true"]')) return; } catch (_) {}
if (e.code === 'KeyM') {
try {
settings.musicOn = !settings.musicOn; saveSettings();
try { stats.toggles++; saveStats(); } catch (_) {}
try { if (musicToggle) musicToggle.textContent = settings.musicOn ? '🎵 Music: ON' : '🎵 Music: OFF'; } catch (_) {}
try { applyDuck(); refreshMusicReport(); } catch (_) {}
try { sfxToggleBlip(settings.musicOn); } catch (_) {}
} catch (_) {}
} else if (e.code === 'KeyN') {
try { musicToast('🌪️ Slip window', 'Hold ' + DRAFT_LO + '–' + DRAFT_HI + ' speed for ' + DRAFT_NEED.toFixed(0) + 's → +' + DRAFT_BONUS + 'm.'); } catch (_) {}
}
} catch (_) {}
});
} catch (_) {}
}
hookFn('resetGame', function (orig) {
var r = null; try { r = orig(); } catch (_) {}
try { resetRunState(); } catch (_) {}
return r;
});
hookFn('endGame', function (orig) {
var r = null;
try {
try { run.lastDist = read().distance; } catch (_) {}
r = orig();
} catch (_) {}
try { saveRunReport(); } catch (_) {}
try { refreshMusicReport(); } catch (_) {}
try { run.draftHold = 0; updateDraftMeter(run.effSpeed || 26); } catch (_) {}
return r;
});
try {
buildMusicBar();
ensureDraftMeter();
ensureMusicToasts();
installGesture();
installDuck();
installKeys();
resetRunState();
pollTimer = setInterval(function () { try { pollTick(); } catch (_) {} }, POLL_MS);
setInterval(function () { try { refreshMusicReport(); } catch (_) {} }, 2000);
if (!started) { try { startMenuLoop(); } catch (_) {} try { startRideLoop(); } catch (_) {} }
try {
window.__speedPortalMusic.api = {
toggle: function () { try { settings.musicOn = !settings.musicOn; saveSettings(); applyDuck(); refreshMusicReport(); return settings.musicOn; } catch (_) { return false; } },
report: function () { try { return reportText(); } catch (_) { return ''; } },
draft: function () { try { return { hold: run.draftHold, granted: run.draftGranted, window: [DRAFT_LO, DRAFT_HI], bonus: DRAFT_BONUS }; } catch (_) { return null; } },
tempo: function () { try { return Math.round(lastRideBpm); } catch (_) { return 0; } }
};
} catch (_) {}
} catch (_) {}
})();
