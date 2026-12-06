/* gg3dc-audio.js (adaptive zero-asset WebAudio DLC draft v1, classic script).
 * Loads AFTER main.js (defer). IIFE, no globals, DOM/HUD hooks only.
 * Namespace gg3dc-audio-*, key gg3dc_audio_v1. Avoids the sibling
 * content draft's feed/chip ids and its storage key.
 */
(function () {
'use strict';
try {

var NS = 'gg3dc-audio';
var STORE_KEY = 'gg3dc_audio_v1';
var TOGGLE_ID = 'gg3dc-audio-toggle';
var REPORT_ID = 'gg3dc-audio-report';
var STYLE_ID = 'gg3dc-audio-style';
var TAG = '[gg3dc-audio]';

/* Optional base-game mute controls (base ships no master mute; absence = unmuted). */
var BASE_MUTE_SELECTORS = [
  '#mute-btn',
  '#mute-toggle',
  '#sound-toggle',
  '#audio-toggle',
  '[data-mute]',
  '[data-sound-toggle]',
  '#menu-mute'
];

/* ---------- safe DOM helpers ---------- */
function $(id) {
  try { return document.getElementById(id); } catch (e) { return null; }
}
function q(sel) {
  try { return document.querySelector(sel); } catch (e) { return null; }
}
function txt(id) {
  try {
    var el = document.getElementById(id);
    if (!el) return '';
    var t = el.textContent;
    return (typeof t === 'string') ? t : '';
  } catch (e) { return ''; }
}
function num(id, fb) {
  try {
    var t = txt(id).replace(/[^0-9.\-]/g, '');
    if (t === '' || t === '-' || t === '.') return fb;
    var v = parseFloat(t);
    return isFinite(v) ? v : fb;
  } catch (e) { return fb; }
}
function clamp(v, lo, hi) {
  try {
    if (!isFinite(v)) return lo;
    if (v < lo) return lo;
    if (v > hi) return hi;
    return v;
  } catch (e) { return lo; }
}
function isHiddenEl(el) {
  try {
    if (!el) return true;
    if (el.classList && el.classList.contains('hidden')) return true;
    var cs = null;
    try { cs = window.getComputedStyle(el); } catch (e2) { cs = null; }
    if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return true;
    return false;
  } catch (e) { return true; }
}
function now() {
  try { return Date.now(); } catch (e) { return 0; }
}

/* ---------- persistent prefs (own key only) ---------- */
function loadPrefs() {
  var p = { on: true, level: 0.8 };
  try {
    var raw = null;
    try { raw = window.localStorage.getItem(STORE_KEY); } catch (e) { raw = null; }
    if (!raw) return p;
    var o = JSON.parse(raw);
    if (o && typeof o === 'object') {
      if (typeof o.on === 'boolean') p.on = o.on;
      if (isFinite(o.level)) p.level = clamp(o.level, 0, 1);
    }
  } catch (e) { /* corrupted prefs: keep defaults */ }
  return p;
}
function savePrefs(p) {
  try {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify({ on: !!p.on, level: clamp(p.level, 0, 1) })); }
    catch (e) { /* private mode: run session-only */ }
  } catch (e) { /* ignore */ }
}

/* ---------- shared state (all inside the closure) ---------- */
var S = {
  prefs: loadPrefs(),
  ctx: null,
  master: null,
  duck: null,
  comp: null,
  noiseBuf: null,
  started: false,
  hidden: false,
  baseMuted: false,
  inMenu: true,
  lastHp: -1,
  lastScore: -1,
  lastLives: -1,
  lastMode: '',
  lastObjective: '',
  lastMap: '',
  intensity: 0.25,
  combo: 0,
  comboAt: 0,
  menuTimer: 0,
  battleTimer: 0,
  menuStep: 0,
  battleStep: 0,
  reportTimer: 0,
  lastStingAt: 0
};

/* ---------- audio core: lazy ctx, modest gain chain ---------- */
function audioReady() {
  try {
    if (!S.ctx) return false;
    if (S.ctx.state === 'suspended') {
      try { S.ctx.resume().catch(function () {}); } catch (e) { /* ignore */ }
    }
    return true;
  } catch (e) { return false; }
}
function effectiveOn() {
  try {
    if (!S.prefs.on) return false;
    if (S.baseMuted) return false;
    return true;
  } catch (e) { return false; }
}
function ensureCtx() {
  try {
    if (S.ctx) { audioReady(); return true; }
    var AC = null;
    try { AC = window.AudioContext || window.webkitAudioContext; } catch (e) { AC = null; }
    if (!AC) return false;
    var ctx = null;
    try { ctx = new AC(); } catch (e) { return false; }
    if (!ctx) return false;
    S.ctx = ctx;
    var master = null, duck = null, comp = null;
    try {
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.knee.value = 18;
      comp.ratio.value = 8;
      comp.attack.value = 0.004;
      comp.release.value = 0.24;
      comp.connect(ctx.destination);
    } catch (e) { comp = null; }
    try {
      master = ctx.createGain();
      master.gain.value = effectiveOn() ? 0.22 * S.prefs.level : 0.0001;
      if (comp) master.connect(comp);
      else master.connect(ctx.destination);
    } catch (e) { return false; }
    try {
      duck = ctx.createGain();
      duck.gain.value = 1;
      duck.connect(master);
    } catch (e) { duck = null; }
    S.master = master;
    S.duck = duck || master;
    S.comp = comp;
    try {
      var len = Math.floor(ctx.sampleRate * 1.2);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        try { d[i] = Math.random() * 2 - 1; } catch (e2) { d[i] = 0; }
      }
      S.noiseBuf = buf;
    } catch (e) { S.noiseBuf = null; }
    applyGains();
    return true;
  } catch (e) { return false; }
}
function applyGains() {
  try {
    if (!S.ctx || !S.master) return;
    var t = S.ctx.currentTime;
    var target = effectiveOn() ? 0.22 * S.prefs.level : 0.0001;
    try { S.master.gain.cancelScheduledValues(t); } catch (e) { /* ignore */ }
    try { S.master.gain.setTargetAtTime(target, t, 0.08); } catch (e) { /* ignore */ }
    var duckT = 1;
    try { duckT = (S.hidden || (typeof document.hidden === 'boolean' && document.hidden)) ? 0.12 : 1; }
    catch (e) { duckT = 1; }
    if (S.duck && S.duck !== S.master) {
      try { S.duck.gain.cancelScheduledValues(t); } catch (e2) { /* ignore */ }
      try { S.duck.gain.setTargetAtTime(duckT, t, 0.15); } catch (e2) { /* ignore */ }
    }
  } catch (e) { /* ignore */ }
}
function bus() {
  try { return S.duck || S.master; } catch (e) { return null; }
}
/* Enveloped oscillator voice. All params clamped; silent on error. */
function tone(freq, dur, type, vol, delay, slideTo) {
  try {
    if (!S.ctx || !S.master || !effectiveOn()) return;
    freq = clamp(freq, 28, 5200);
    dur = clamp(dur, 0.03, 4);
    vol = clamp(vol, 0.0001, 0.5);
    delay = clamp(delay || 0, 0, 8);
    var ctx = S.ctx;
    var t0 = ctx.currentTime + delay;
    var osc = null, g = null;
    try { osc = ctx.createOscillator(); } catch (e) { return; }
    try { g = ctx.createGain(); } catch (e) { return; }
    try { osc.type = (type === 'sine' || type === 'square' || type === 'triangle' || type === 'sawtooth') ? type : 'sine'; } catch (e) { /* ignore */ }
    try { osc.frequency.setValueAtTime(freq, t0); } catch (e) { /* ignore */ }
    if (isFinite(slideTo) && slideTo > 0) {
      try { osc.frequency.exponentialRampToValueAtTime(clamp(slideTo, 28, 5200), t0 + dur); } catch (e) { /* ignore */ }
    }
    try {
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.02, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    } catch (e) { /* ignore */ }
    try { osc.connect(g); } catch (e) { return; }
    try { g.connect(bus()); } catch (e) { return; }
    try { osc.start(t0); } catch (e) { return; }
    try { osc.stop(t0 + dur + 0.05); } catch (e) { /* ignore */ }
    try { osc.onended = function () { try { osc.disconnect(); } catch (x) {} try { g.disconnect(); } catch (x) {} }; }
    catch (e) { /* ignore */ }
  } catch (e) { /* ignore */ }
}
/* Filtered noise hit: thuds, snares, riser tails. */
function noise(dur, vol, filterFreq, q, delay, filterType) {
  try {
    if (!S.ctx || !S.master || !S.noiseBuf || !effectiveOn()) return;
    dur = clamp(dur, 0.03, 3);
    vol = clamp(vol, 0.0001, 0.6);
    filterFreq = clamp(filterFreq || 800, 40, 12000);
    delay = clamp(delay || 0, 0, 8);
    var ctx = S.ctx;
    var t0 = ctx.currentTime + delay;
    var src = null, flt = null, g = null;
    try { src = ctx.createBufferSource(); } catch (e) { return; }
    try { src.buffer = S.noiseBuf; src.loop = true; } catch (e) { /* ignore */ }
    try { flt = ctx.createBiquadFilter(); } catch (e) { return; }
    try {
      flt.type = (filterType === 'highpass' || filterType === 'bandpass') ? filterType : 'lowpass';
      flt.frequency.value = filterFreq;
      flt.Q.value = clamp(q || 0.8, 0.1, 12);
    } catch (e) { /* ignore */ }
    try { g = ctx.createGain(); } catch (e) { return; }
    try {
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.015, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    } catch (e) { /* ignore */ }
    try { src.connect(flt); flt.connect(g); g.connect(bus()); } catch (e) { return; }
    try { src.start(t0); } catch (e) { return; }
    try { src.stop(t0 + dur + 0.05); } catch (e) { /* ignore */ }
    try { src.onended = function () { try { src.disconnect(); } catch (x) {} try { flt.disconnect(); } catch (x) {} try { g.disconnect(); } catch (x) {} }; }
    catch (e) { /* ignore */ }
  } catch (e) { /* ignore */ }
}

/* ---------- musical material (all synthesized, zero assets) ---------- */
var MENU_CHORDS = [
  [146.83, 174.61, 220.00],
  [130.81, 164.81, 196.00],
  [146.83, 174.61, 246.94],
  [116.54, 146.83, 174.61]
];
var BATTLE_RIFF = [73.42, 73.42, 87.31, 73.42, 98.00, 92.50, 82.41, 73.42,
                   73.42, 87.31, 98.00, 110.00, 98.00, 92.50, 87.31, 82.41];
function menuPad(step) {
  try {
    if (!effectiveOn()) return;
    var chord = MENU_CHORDS[step % MENU_CHORDS.length];
    for (var i = 0; i < chord.length; i++) {
      try {
        tone(chord[i], 3.6, 'sine', 0.055, i * 0.06);
        tone(chord[i] * 2.001, 3.2, 'triangle', 0.016, 0.12 + i * 0.06);
      } catch (e) { /* next voice */ }
    }
    if (step % 2 === 1) {
      try { tone(chord[2] * 4, 1.6, 'sine', 0.008, 1.4); } catch (e) { /* ignore */ }
    }
  } catch (e) { /* ignore */ }
}
function battlePulse(step, intensity) {
  try {
    if (!effectiveOn()) return;
    intensity = clamp(intensity, 0, 1);
    var root = BATTLE_RIFF[step % BATTLE_RIFF.length];
    var oct = intensity > 0.66 ? 2 : 1;
    try { tone(root * oct, 0.22, 'sawtooth', 0.05 + intensity * 0.05, 0, root * oct * 0.5); } catch (e) { /* ignore */ }
    if (step % 2 === 0) {
      try { tone(58, 0.16, 'sine', 0.10 + intensity * 0.06, 0, 34); } catch (e) { /* ignore */ }
    }
    if (step % 2 === 1 || intensity > 0.5) {
      try { noise(0.05, 0.02 + intensity * 0.02, 6500, 1.2, 0.02, 'highpass'); } catch (e) { /* ignore */ }
    }
    if (intensity > 0.66 && step % 4 === 3) {
      try { tone(root * 8, 0.3, 'triangle', 0.02, 0.05); } catch (e) { /* ignore */ }
    }
    var hp = S.lastHp;
    if (hp >= 0 && hp < 35 && step % 4 === 0) {
      try { tone(660, 0.09, 'square', 0.022, 0.1); } catch (e) { /* ignore */ }
      try { tone(660, 0.09, 'square', 0.022, 0.28); } catch (e) { /* ignore */ }
    }
  } catch (e) { /* ignore */ }
}
/* Wave-start sting. Throttled. */
function waveSting() {
  try {
    var t = now();
    if (t - S.lastStingAt < 2500) return;
    S.lastStingAt = t;
    if (!effectiveOn()) return;
    try { tone(196.00, 0.5, 'sawtooth', 0.07, 0, 196.00); } catch (e) { /* ignore */ }
    try { tone(293.66, 0.6, 'sawtooth', 0.07, 0.12, 293.66); } catch (e) { /* ignore */ }
    try { tone(392.00, 0.8, 'sawtooth', 0.08, 0.24); } catch (e) { /* ignore */ }
    try { tone(98.00, 0.9, 'triangle', 0.09, 0, 98.00); } catch (e) { /* ignore */ }
    try { noise(0.9, 0.03, 900, 0.7, 0); } catch (e) { /* ignore */ }
  } catch (e) { /* ignore */ }
}
/* Player-hit thud. */
function hitThud(hard) {
  try {
    if (!effectiveOn()) return;
    var v = hard ? 0.16 : 0.10;
    try { tone(120, 0.22, 'sine', v, 0, 38); } catch (e) { /* ignore */ }
    try { noise(0.18, hard ? 0.07 : 0.045, 320, 0.9, 0); } catch (e) { /* ignore */ }
    if (hard) {
      try { tone(82.41, 0.4, 'sawtooth', 0.05, 0.02, 55); } catch (e) { /* ignore */ }
    }
  } catch (e) { /* ignore */ }
}
/* Kill blip: pitch climbs with the combo chain. */
function killBlip() {
  try {
    if (!effectiveOn()) return;
    var t = now();
    if (t - S.comboAt > 3000) S.combo = 0;
    S.combo += 1;
    S.comboAt = t;
    var steps = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51];
    var f = steps[Math.min(S.combo - 1, steps.length - 1)];
    try { tone(f, 0.14, 'triangle', 0.055, 0); } catch (e) { /* ignore */ }
    try { tone(f * 2, 0.1, 'sine', 0.018, 0.02); } catch (e) { /* ignore */ }
    if (S.combo % 5 === 0) {
      try { tone(f * 3, 0.25, 'sine', 0.02, 0.08); } catch (e) { /* ignore */ }
    }
  } catch (e) { /* ignore */ }
}
/* Victory fanfare. */
function victoryFanfare() {
  try {
    var t = now();
    if (t - S.lastStingAt < 6000) return;
    S.lastStingAt = t;
    if (!effectiveOn()) return;
    var seq = [293.66, 392.00, 493.88, 587.33];
    for (var i = 0; i < seq.length; i++) {
      try { tone(seq[i], 0.5, 'triangle', 0.075, i * 0.16); } catch (e) { /* next */ }
      try { tone(seq[i] / 2, 0.5, 'sine', 0.05, i * 0.16); } catch (e) { /* next */ }
    }
    try { tone(1174.66, 1.4, 'triangle', 0.06, seq.length * 0.16); } catch (e) { /* ignore */ }
    try { tone(587.33, 1.4, 'sine', 0.05, seq.length * 0.16); } catch (e) { /* ignore */ }
    try { noise(1.2, 0.02, 5000, 0.8, 0.3, 'highpass'); } catch (e) { /* ignore */ }
  } catch (e) { /* ignore */ }
}
function uiTick() {
  try {
    if (!effectiveOn()) return;
    try { tone(880, 0.06, 'sine', 0.03, 0); } catch (e) { /* ignore */ }
  } catch (e) { /* ignore */ }
}

/* ---------- HUD snapshot + change detection (DOM layer only) ---------- */
function readHUD() {
  var snap = { hp: -1, score: -1, lives: -1, mode: '', objective: '', map: '', overlayOpen: true };
  try {
    snap.hp = num('hp-val', -1);
    snap.score = num('score-val', -1);
    snap.lives = num('lives-val', -1);
    snap.mode = txt('mode-label');
    snap.objective = txt('campaign-objective');
    snap.map = txt('map-label');
    var ov = $('overlay');
    snap.overlayOpen = ov ? !isHiddenEl(ov) : true;
    /* Overlay menu shows/hides via inline style in some builds; double-check. */
    if (ov && !snap.overlayOpen) {
      try { if (ov.style && ov.style.display === 'none') snap.overlayOpen = false; } catch (e) { /* ignore */ }
    }
  } catch (e) { /* partial snapshot still usable */ }
  return snap;
}
function modeKey(modeText) {
  try {
    var t = (modeText || '').toUpperCase();
    if (t.indexOf('CAMPAIGN') >= 0) return 'campaign';
    if (t.indexOf('AUTO') >= 0) return 'autobattler';
    if (t.indexOf('RTS') >= 0) return 'rts';
    return 'player';
  } catch (e) { return 'player'; }
}
function computeIntensity(snap) {
  try {
    var v = 0.3;
    var mk = modeKey(snap.mode);
    if (mk === 'campaign') v += 0.12;
    else if (mk === 'autobattler') v += 0.06;
    else if (mk === 'rts') v += 0.10;
    if (snap.hp >= 0) {
      if (snap.hp < 25) v += 0.30;
      else if (snap.hp < 50) v += 0.16;
      else if (snap.hp < 80) v += 0.06;
    }
    if (snap.score >= 0) v += clamp(snap.score / 60, 0, 0.25);
    if (snap.lives >= 0 && snap.lives <= 1) v += 0.12;
    return clamp(v, 0.05, 1);
  } catch (e) { return 0.3; }
}
function isVictoryText(s) {
  try {
    var t = (s || '').toUpperCase();
    return t.indexOf('VICTORY') >= 0 || t.indexOf('COMPLETE') >= 0 ||
           t.indexOf('CLEARED') >= 0 || t.indexOf('MISSION ACCOMPLISHED') >= 0 ||
           t.indexOf('SECTOR CLEAR') >= 0;
  } catch (e) { return false; }
}
/* Push-tag classifier: wave-sting fires on push change, not on every kill-count tick. */
function pushTagOf(objective) {
  try {
    var o = (typeof objective === 'string') ? objective : '';
    var m = null;
    try { m = o.match(/Push\s+(\d+)\s*\/\s*(\d+)/i); } catch (e) { m = null; }
    if (m) return 'push-' + m[1] + '-of-' + m[2];
    try { if (/push clear/i.test(o)) return 'push-clear'; } catch (e) { /* next */ }
    try { if (/exercise clear/i.test(o)) return 'exercise-clear'; } catch (e) { /* next */ }
    return '';
  } catch (e) { return ''; }
}
/* React to one HUD snapshot. */
function digest(snap) {
  try {
    if (!snap) return;
    var first = (S.lastHp < 0 && S.lastScore < 0);
    if (!first && snap.objective && pushTagOf(snap.objective) !== pushTagOf(S.lastObjective) && !snap.overlayOpen) {
      try { waveSting(); } catch (e) { /* ignore */ }
    }
    if (!first && snap.hp >= 0 && S.lastHp >= 0) {
      var drop = S.lastHp - snap.hp;
      if (drop >= 35) { try { hitThud(true); } catch (e) { /* ignore */ } }
      else if (drop >= 12) { try { hitThud(false); } catch (e) { /* ignore */ } }
    }
    if (!first && snap.lives >= 0 && S.lastLives >= 0 && snap.lives < S.lastLives) {
      try { hitThud(true); } catch (e) { /* ignore */ }
    }
    if (!first && snap.score >= 0 && S.lastScore >= 0 && snap.score > S.lastScore) {
      try { killBlip(); } catch (e) { /* ignore */ }
    }
    if (!first && isVictoryText(snap.objective)) {
      try { victoryFanfare(); } catch (e) { /* ignore */ }
    } else if (!first && snap.overlayOpen && S.inMenu === false && snap.score > 0) {
      try { victoryFanfare(); } catch (e) { /* ignore */ }
    }
    if (snap.hp >= 0) S.lastHp = snap.hp;
    if (snap.score >= 0) S.lastScore = snap.score;
    if (snap.lives >= 0) S.lastLives = snap.lives;
    if (snap.mode) S.lastMode = snap.mode;
    if (snap.objective) S.lastObjective = snap.objective;
    if (snap.map) S.lastMap = snap.map;
    S.inMenu = !!snap.overlayOpen;
    try { S.intensity = computeIntensity(snap); } catch (e) { /* keep */ }
  } catch (e) { /* ignore */ }
}
/* Poll for a base-game mute control. */
function pollBaseMute() {
  try {
    var muted = false;
    for (var i = 0; i < BASE_MUTE_SELECTORS.length; i++) {
      var el = null;
      try { el = q(BASE_MUTE_SELECTORS[i]); } catch (e) { el = null; }
      if (!el) continue;
      try {
        if (el.tagName === 'INPUT' && (el.type === 'checkbox' || el.type === 'radio')) {
          var nm = ((el.id || '') + ' ' + (el.name || '')).toLowerCase();
          if (nm.indexOf('mute') >= 0 && el.checked) { muted = true; break; }
        } else {
          var ap = null;
          try { ap = el.getAttribute('aria-pressed'); } catch (e2) { ap = null; }
          if (ap === 'true') { muted = true; break; }
          if (el.classList && (el.classList.contains('muted') || el.classList.contains('is-muted'))) { muted = true; break; }
        }
      } catch (e) { /* next candidate */ }
    }
    if (muted !== S.baseMuted) {
      S.baseMuted = muted;
      try { applyGains(); } catch (e) { /* ignore */ }
    }
  } catch (e) { /* ignore */ }
}

/* ---------- schedulers: menu loop vs battle layer ---------- */
function menuTick() {
  try {
    if (!S.started || !audioReady()) return;
    var snap = null;
    try { snap = readHUD(); } catch (e) { snap = null; }
    var inMenu = snap ? !!snap.overlayOpen : true;
    try { S.inMenu = inMenu; } catch (e) { /* ignore */ }
    if (!inMenu) return;
    if (!effectiveOn()) return;
    try { menuPad(S.menuStep); } catch (e) { /* ignore */ }
    S.menuStep += 1;
  } catch (e) { /* ignore */ }
}
function battleTick() {
  try {
    if (!S.started || !audioReady()) return;
    var snap = null;
    try { snap = readHUD(); } catch (e) { snap = null; }
    if (snap) {
      try { S.inMenu = !!snap.overlayOpen; } catch (e) { /* ignore */ }
      if (!snap.overlayOpen) {
        try { S.intensity = computeIntensity(snap); } catch (e) { /* keep */ }
      } else {
        return;
      }
    } else if (S.inMenu) {
      return;
    }
    if (!effectiveOn()) return;
    try { battlePulse(S.battleStep, S.intensity); } catch (e) { /* ignore */ }
    S.battleStep += 1;
  } catch (e) { /* ignore */ }
}
function pollTick() {
  try {
    try { pollBaseMute(); } catch (e) { /* ignore */ }
    var snap = null;
    try { snap = readHUD(); } catch (e) { snap = null; }
    if (snap) { try { digest(snap); } catch (e) { /* ignore */ } }
    try { updateReport(); } catch (e) { /* ignore */ }
  } catch (e) { /* ignore */ }
}
function startSchedulers() {
  try {
    if (S.menuTimer) { try { clearInterval(S.menuTimer); } catch (e) { /* ignore */ } }
    if (S.battleTimer) { try { clearInterval(S.battleTimer); } catch (e) { /* ignore */ } }
    if (S.reportTimer) { try { clearInterval(S.reportTimer); } catch (e) { /* ignore */ } }
    try { S.menuTimer = setInterval(function () { try { menuTick(); } catch (e) { /* ignore */ } }, 3400); } catch (e) { /* ignore */ }
    try { S.battleTimer = setInterval(function () { try { battleTick(); } catch (e) { /* ignore */ } }, 228); } catch (e) { /* ignore */ }
    try { S.reportTimer = setInterval(function () { try { pollTick(); } catch (e) { /* ignore */ } }, 600); } catch (e) { /* ignore */ }
  } catch (e) { /* ignore */ }
}
/* MutationObserver for instant reactions between polls. */
function startObservers() {
  try {
    var MO = null;
    try { MO = window.MutationObserver || window.WebKitMutationObserver; } catch (e) { MO = null; }
    if (!MO) return;
    var targets = [];
    try {
      var ids = ['hp-val', 'score-val', 'lives-val', 'mode-label', 'campaign-objective', 'overlay'];
      for (var i = 0; i < ids.length; i++) {
        var el = null;
        try { el = document.getElementById(ids[i]); } catch (e) { el = null; }
        if (el) targets.push(el);
      }
    } catch (e) { targets = []; }
    if (!targets.length) return;
    var pending = false;
    var cb = function () {
      try {
        if (pending) return;
        pending = true;
        setTimeout(function () {
          try {
            pending = false;
            var snap = null;
            try { snap = readHUD(); } catch (e2) { snap = null; }
            if (snap) { try { digest(snap); } catch (e2) { /* ignore */ } }
          } catch (e) { /* ignore */ }
        }, 60);
      } catch (e) { /* ignore */ }
    };
    for (var k = 0; k < targets.length; k++) {
      try {
        var ob = new MO(cb);
        ob.observe(targets[k], { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
      } catch (e) { /* next target */ }
    }
  } catch (e) { /* polling still covers us */ }
}

/* ---------- gesture gate ---------- */
function onGesture() {
  try {
    if (S.started && S.ctx) { try { audioReady(); } catch (e) { /* ignore */ } return; }
    var ok = false;
    try { ok = ensureCtx(); } catch (e) { ok = false; }
    if (!ok) return;
    S.started = true;
    try { audioReady(); } catch (e) { /* ignore */ }
    try {
      var snap = readHUD();
      if (snap) digest(snap);
    } catch (e) { /* ignore */ }
    try { updateReport(); } catch (e) { /* ignore */ }
  } catch (e) { /* ignore */ }
}
function armGestureGate() {
  try {
    var opts = false;
    try { opts = { passive: true, capture: true }; } catch (e) { opts = false; }
    var evts = ['pointerdown', 'keydown', 'touchstart', 'mousedown'];
    for (var i = 0; i < evts.length; i++) {
      try { document.addEventListener(evts[i], onGesture, opts); } catch (e) { /* next */ }
      try { window.addEventListener(evts[i], onGesture, opts); } catch (e) { /* next */ }
    }
    try {
      var ov = $('overlay');
      if (ov) ov.addEventListener('click', onGesture, opts);
    } catch (e) { /* ignore */ }
  } catch (e) { /* ignore */ }
}
/* ---------- hidden-tab duck ---------- */
function armDuck() {
  try {
    var h = function () {
      try {
        var hid = false;
        try { hid = !!document.hidden; } catch (e) { hid = false; }
        S.hidden = hid;
        applyGains();
      } catch (e) { /* ignore */ }
    };
    try { document.addEventListener('visibilitychange', h, false); } catch (e) { /* ignore */ }
    try { window.addEventListener('pagehide', function () { try { S.hidden = true; applyGains(); } catch (e) { /* ignore */ } }, false); } catch (e) { /* ignore */ }
    try { window.addEventListener('pageshow', function () { try { S.hidden = false; applyGains(); } catch (e) { /* ignore */ } }, false); } catch (e) { /* ignore */ }
  } catch (e) { /* ignore */ }
}

/* ---------- own UI: toggle + report line ---------- */
function injectStyle() {
  try {
    if (document.getElementById(STYLE_ID)) return;
    var st = null;
    try { st = document.createElement('style'); } catch (e) { return; }
    if (!st) return;
    try { st.id = STYLE_ID; } catch (e) { /* ignore */ }
    st.textContent =
      '#' + TOGGLE_ID + '{position:fixed;right:10px;bottom:10px;z-index:60;' +
      'background:rgba(8,10,18,.85);color:#cdd3ff;border:1px solid #5865f2;' +
      'border-radius:6px;padding:6px 10px;font:600 11px/1.4 Verdana,sans-serif;' +
      'letter-spacing:.05em;cursor:pointer;opacity:.92}' +
      '#' + TOGGLE_ID + ':hover{opacity:1}' +
      '#' + TOGGLE_ID + '[aria-pressed="false"]{border-color:#555;color:#888}' +
      '#' + REPORT_ID + '{position:fixed;right:10px;bottom:44px;z-index:60;' +
      'color:#8f96c9;font:11px/1.4 Verdana,sans-serif;letter-spacing:.04em;' +
      'background:rgba(8,10,18,.7);padding:2px 8px;border-radius:4px;' +
      'pointer-events:none;max-width:44vw;white-space:nowrap;overflow:hidden;' +
      'text-overflow:ellipsis}';
    try { document.head.appendChild(st); } catch (e) {
      try { document.documentElement.appendChild(st); } catch (e2) { /* ignore */ }
    }
  } catch (e) { /* unstyled but functional */ }
}
function reportText() {
  try {
    var parts = [TAG];
    parts.push(S.prefs.on ? 'on' : 'off');
    if (S.baseMuted) parts.push('base-muted');
    if (!S.started) parts.push('tap-to-start');
    else parts.push(S.inMenu ? 'menu' : ('battle:' + modeKey(S.lastMode) + '@' + Math.round(S.intensity * 100) + '%'));
    if (S.lastScore > 0) parts.push('kills:' + S.lastScore);
    if (S.lastHp >= 0 && !S.inMenu) parts.push('hp:' + Math.round(S.lastHp));
    return parts.join(' ');
  } catch (e) { return TAG; }
}
function updateReport() {
  try {
    var el = null;
    try { el = document.getElementById(REPORT_ID); } catch (e) { el = null; }
    if (!el) return;
    var t = '';
    try { t = reportText(); } catch (e) { t = TAG; }
    try { el.textContent = t; } catch (e) { /* ignore */ }
    var btn = null;
    try { btn = document.getElementById(TOGGLE_ID); } catch (e) { btn = null; }
    if (btn) {
      try { btn.setAttribute('aria-pressed', S.prefs.on ? 'true' : 'false'); } catch (e) { /* ignore */ }
      try { btn.textContent = S.prefs.on ? 'GG-AUDIO ON' : 'GG-AUDIO OFF'; } catch (e) { /* ignore */ }
      try { btn.title = t; } catch (e) { /* ignore */ }
    }
  } catch (e) { /* ignore */ }
}
function toggleOn() {
  try {
    S.prefs.on = !S.prefs.on;
    try { savePrefs(S.prefs); } catch (e) { /* ignore */ }
    if (S.prefs.on) {
      try { if (ensureCtx()) S.started = true; } catch (e) { /* ignore */ }
    }
    try { applyGains(); } catch (e) { /* ignore */ }
    try { uiTick(); } catch (e) { /* ignore */ }
    try { updateReport(); } catch (e) { /* ignore */ }
  } catch (e) { /* ignore */ }
}
function injectUI() {
  try {
    injectStyle();
    var btn = null;
    try { btn = document.getElementById(TOGGLE_ID); } catch (e) { btn = null; }
    if (!btn) {
      try { btn = document.createElement('button'); } catch (e) { btn = null; }
      if (btn) {
        try { btn.id = TOGGLE_ID; btn.type = 'button'; } catch (e) { /* ignore */ }
        try { btn.setAttribute('aria-pressed', S.prefs.on ? 'true' : 'false'); } catch (e) { /* ignore */ }
        try { btn.setAttribute('aria-label', 'Toggle GraveGain adaptive audio'); } catch (e) { /* ignore */ }
        try { btn.textContent = S.prefs.on ? 'GG-AUDIO ON' : 'GG-AUDIO OFF'; } catch (e) { /* ignore */ }
        try { btn.addEventListener('click', function (ev) { try { ev.stopPropagation(); } catch (x) {} toggleOn(); }); } catch (e) { /* ignore */ }
        try { (document.body || document.documentElement).appendChild(btn); } catch (e) { /* ignore */ }
      }
    }
    var rep = null;
    try { rep = document.getElementById(REPORT_ID); } catch (e) { rep = null; }
    if (!rep) {
      try { rep = document.createElement('div'); } catch (e) { rep = null; }
      if (rep) {
        try { rep.id = REPORT_ID; } catch (e) { /* ignore */ }
        try { rep.setAttribute('role', 'status'); } catch (e) { /* ignore */ }
        try { rep.setAttribute('aria-live', 'polite'); } catch (e) { /* ignore */ }
        try { rep.textContent = reportText(); } catch (e) { /* ignore */ }
        try { (document.body || document.documentElement).appendChild(rep); } catch (e) { /* ignore */ }
      }
    }
    try { updateReport(); } catch (e) { /* ignore */ }
  } catch (e) { /* ignore */ }
}

/* ---------- boot (silent bail without the HUD) ---------- */
function boot() {
  try {
    if (!document || !document.getElementById) return;
    var probe = null;
    try { probe = document.getElementById('hud') || document.getElementById('renderCanvas'); } catch (e) { probe = null; }
    if (!probe) return;
    try { injectUI(); } catch (e) { /* ignore */ }
    try { armGestureGate(); } catch (e) { /* ignore */ }
    try { armDuck(); } catch (e) { /* ignore */ }
    try { startObservers(); } catch (e) { /* ignore */ }
    try { startSchedulers(); } catch (e) { /* ignore */ }
    try {
      var snap = readHUD();
      if (snap) digest(snap);
    } catch (e) { /* ignore */ }
    try { pollBaseMute(); } catch (e) { /* ignore */ }
    try { updateReport(); } catch (e) { /* ignore */ }
  } catch (e) { /* silent bail */ }
}

if (document.readyState === 'loading') {
  try { document.addEventListener('DOMContentLoaded', boot, false); } catch (e) { try { boot(); } catch (e2) { /* ignore */ } }
} else {
  try { boot(); } catch (e) { /* silent bail */ }
}

} catch (fatal) { /* never break the base game */ }
})();






