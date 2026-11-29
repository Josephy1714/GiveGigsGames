(function () {
'use strict';
/* Sound Painter DLC v2 — dlc-music.js (Ambience+ & Duet).
 * After game.js + dlc-systems.js. Guards + try/catch, own ctx low gain,
 * DOM-only sensing, silent bail. NS window.__soundPainterMusic,
 * keys soundpainter-music-*, ids sp-muz-*. */
try {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
} catch (e) { return; }
if (typeof window.__soundPainterMusic !== 'undefined') return;

/* ---------- 1. Safe helpers (no-dependency, guarded) ---------- */
function muzSafe(fn, fallback) {
  try { return fn(); } catch (e) { return fallback; }
}
function muzEl(id) {
  try { return document.getElementById(id) || null; } catch (e) { return null; }
}
function muzQ(sel, root) {
  try { return (root || document).querySelector(sel) || null; } catch (e) { return null; }
}
function muzHidden(el) {
  try {
    if (!el || !el.classList) return true;
    return el.classList.contains('hidden');
  } catch (e) { return true; }
}
function muzClamp(v, lo, hi) {
  try {
    v = Number(v);
    if (!isFinite(v)) return lo;
    if (v < lo) return lo;
    if (v > hi) return hi;
    return v;
  } catch (e) { return lo; }
}
function muzNow() {
  try { return Date.now(); } catch (e) { return 0; }
}
function muzVisible() {
  try { return !document.hidden; } catch (e) { return true; }
}

/* ---------- 2. Namespaced store (soundpainter-music-*) ---------- */
var MUZ_PREFIX = 'soundpainter-music-';
function muzGet(key, fallback) {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    var raw = localStorage.getItem(MUZ_PREFIX + key);
    if (raw === null || raw === undefined) return fallback;
    try { return JSON.parse(raw); } catch (e2) { return raw; }
  } catch (e) { return fallback; }
}
function muzSet(key, value) {
  try {
    if (typeof localStorage === 'undefined') return;
    var raw = (typeof value === 'string') ? value : JSON.stringify(value);
    localStorage.setItem(MUZ_PREFIX + key, raw);
  } catch (e) { /* blocked storage: stay in memory */ }
}
function muzBool(key, dflt) {
  try {
    var v = muzGet(key, dflt ? 'on' : 'off');
    if (v === true || v === 'on' || v === 1 || v === '1') return true;
    if (v === false || v === 'off' || v === 0 || v === '0') return false;
    return !!dflt;
  } catch (e) { return !!dflt; }
}

/* ---------- 3. Config tables (zero assets; all synthesis) ---------- */
/* Base column notes mirror game.js NOTES (C4..C5) for harmonic fit. */
var MUZ_NOTES = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25];
/* Soft pentatonic ladder used for accompaniment (A C D E G across octaves). */
var MUZ_PENTA = [220.00, 261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25];
/* Gallery pad progression: Am7 — Fmaj7 — Cmaj7 — G6 (roots + color tones). */
var MUZ_PAD_CHORDS = [
  [110.00, 164.81, 196.00, 261.63],
  [87.31, 130.81, 174.61, 329.63],
  [130.81, 164.81, 196.00, 246.94],
  [98.00, 146.83, 196.00, 293.66]
];
var MUZ_BRUSHES = ['Free', 'Sine', 'Square', 'Saw', 'Triangle', 'Soft', 'Drive'];
var MUZ_WAVES = ['sine', 'sine', 'triangle', 'triangle', 'sine', 'sine', 'triangle'];
/* A major third above = +4 semitones. Duet answers with this ratio. */
var MUZ_THIRD = Math.pow(2, 4 / 12);
var MUZ_MASTER = 0.08;
var MUZ_VERSION = '2.0.0';

/* ---------- 4. State ---------- */
var st = {
  on: muzBool('on', true),
  muted: muzBool('muted', false),
  duet: muzBool('duet', false),
  ready: false,
  started: false,
  padStep: 0,
  lastCount: 0,
  lastBrush: 'Free',
  lastPadMs: 0,
  lastPaintMs: 0,
  echoes: 0,
  chimes: 0,
  sweeps: 0,
  stings: 0,
  padNotes: 0,
  paintNotes: 0,
  ducks: 0
};
try { st.lastCount = readTileCount(); } catch (e) {}
try { st.lastBrush = readBrushName(); } catch (e2) {}
function muzOn() { try { return st.on && !st.muted; } catch (e) { return false; } }
function saveFlags() {
  try { muzSet('on', st.on ? 'on' : 'off'); } catch (e) {}
  try { muzSet('muted', st.muted ? 'on' : 'off'); } catch (e2) {}
  try { muzSet('duet', st.duet ? 'on' : 'off'); } catch (e3) {}
}
function bumpMuz(key) {
  try {
    var raw = muzGet('stats', null);
    var o = (raw && typeof raw === 'object') ? raw : {};
    o[key] = (Number(o[key]) || 0) + 1;
    muzSet('stats', o);
  } catch (e) {}
}

/* ---------- 5. DOM sensing (game.js is an IIFE sandbox: DOM only) ---------- */
function readTileCount() {
  try {
    var s = muzEl('sp-edit-status');
    if (s && s.textContent) {
      var m = /(\d+)\s*\/\s*48/.exec(s.textContent);
      if (m) {
        var n = parseInt(m[1], 10);
        if (isFinite(n)) return muzClamp(n, 0, 48);
      }
    }
    var hs = muzEl('TEMPLATE-4weird-high-score');
    if (hs && hs.textContent) {
      var h = parseInt(String(hs.textContent).replace(/[^0-9]/g, ''), 10);
      if (isFinite(h)) return muzClamp(h, 0, 48);
    }
  } catch (e) {}
  return 0;
}
function readBrushName() {
  try {
    var pal = muzEl('sp-palette');
    if (!pal) return 'Free';
    var act = null;
    try { act = pal.querySelector('.sp-thumb.active .sp-name'); } catch (e) { act = null; }
    if (act && act.textContent) {
      var t = String(act.textContent).trim();
      if (t) return t;
    }
    var free = null;
    try { free = pal.querySelector('.sp-thumb.sp-free.active'); } catch (e2) { free = null; }
    if (free) return 'Free';
    return 'Free';
  } catch (e) { return 'Free'; }
}
function brushIndex(name) {
  try {
    var i = MUZ_BRUSHES.indexOf(name);
    return i < 0 ? 0 : i;
  } catch (e) { return 0; }
}
function isMenuOpen() {
  try {
    var s = muzEl('TEMPLATE-4weird-start-screen');
    if (!s) return false;
    return !muzHidden(s);
  } catch (e) { return false; }
}
function isOverOpen() {
  try {
    var o = muzEl('TEMPLATE-4weird-game-over-screen');
    if (!o) return false;
    return !muzHidden(o);
  } catch (e) { return false; }
}
function isPaused() {
  try {
    var p = muzEl('TEMPLATE-4weird-pause-screen');
    if (!p) return false;
    return !muzHidden(p);
  } catch (e) { return false; }
}
function isRunLive() {
  try {
    if (isMenuOpen()) return false;
    if (isOverOpen()) return false;
    if (isPaused()) return false;
    return true;
  } catch (e) { return false; }
}
function baseIsLooping() {
  try {
    var pb = muzEl('TEMPLATE-4weird-play-btn');
    if (pb && pb.classList && pb.classList.contains('playing')) return true;
    return false;
  } catch (e) { return false; }
}

/* ---------- 6. Audio core: private ctx, low master, duckable ---------- */
var muzCtx = null;
var muzMaster = null;
var muzPadBus = null;
var muzPaintBus = null;
var muzSfxBus = null;
var muzDucked = false;
function ctxState() {
  try {
    if (!muzCtx) return 'none';
    return String(muzCtx.state || 'unknown');
  } catch (e) { return 'none'; }
}
function ensureCtx() {
  try {
    if (muzCtx) {
      try {
        if (muzCtx.state === 'suspended' && muzVisible() && muzOn()) muzCtx.resume();
      } catch (e2) {}
      return !!(muzCtx && muzCtx.currentTime !== undefined);
    }
    var AC = null;
    try { AC = window.AudioContext || window.webkitAudioContext; } catch (e3) { AC = null; }
    if (!AC) return false;
    var ctx = null;
    try { ctx = new AC(); } catch (e4) { return false; }
    if (!ctx) return false;
    var master = null, pad = null, paint = null, sfx = null;
    try {
      master = ctx.createGain();
      master.gain.value = MUZ_MASTER;
      pad = ctx.createGain(); pad.gain.value = 0.5;
      paint = ctx.createGain(); paint.gain.value = 0.9;
      sfx = ctx.createGain(); sfx.gain.value = 0.7;
      pad.connect(master); paint.connect(master); sfx.connect(master);
      master.connect(ctx.destination);
    } catch (e5) { return false; }
    muzCtx = ctx; muzMaster = master;
    muzPadBus = pad; muzPaintBus = paint; muzSfxBus = sfx;
    st.ready = true;
    try { applyDuck(true); } catch (e6) {}
    return true;
  } catch (e) { return false; }
}
function applyDuck(fromInit) {
  try {
    if (!muzCtx || !muzMaster) return;
    var target = MUZ_MASTER;
    try {
      if (!muzVisible()) target = MUZ_MASTER * 0.25;
      else if (baseIsLooping()) target = MUZ_MASTER * 0.55;
      else if (isMenuOpen()) target = MUZ_MASTER * 1.0;
    } catch (e2) {}
    try {
      if (muzDucked && muzVisible() && !baseIsLooping() && !fromInit) st.ducks += 1;
    } catch (e3) {}
    try { muzDucked = (target < MUZ_MASTER * 0.9); } catch (e4) { muzDucked = false; }
    try {
      var t = muzCtx.currentTime;
      muzMaster.gain.cancelScheduledValues(t);
      muzMaster.gain.setTargetAtTime(target, t, 0.4);
    } catch (e5) {
      try { muzMaster.gain.value = target; } catch (e6) {}
    }
  } catch (e) {}
}
function duckNow() {
  try { applyDuck(false); } catch (e) {}
}
function muzTone(freq, dur, type, vol, when, bus, glideTo) {
  try {
    if (!muzOn() || !muzCtx || !muzMaster) return false;
    if (!muzVisible() && bus !== muzSfxBus) return false;
    freq = Number(freq);
    if (!isFinite(freq) || freq < 40 || freq > 2400) return false;
    dur = muzClamp(Number(dur) || 0.5, 0.05, 4);
    vol = muzClamp(Number(vol) || 0.2, 0.01, 1);
    var t0 = null;
    try {
      t0 = (typeof when === 'number' && when > 0) ? when : muzCtx.currentTime + 0.02;
    } catch (e) { return false; }
    var osc = null, g = null;
    try {
      osc = muzCtx.createOscillator();
      g = muzCtx.createGain();
    } catch (e2) { return false; }
    try {
      osc.type = (type === 'sine' || type === 'triangle' || type === 'square' ||
        type === 'sawtooth') ? type : 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (isFinite(glideTo) && glideTo > 40 && glideTo < 2400) {
        try { osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur); } catch (e3) {}
      }
      var peak = vol * 0.5;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      var dest = bus || muzPaintBus || muzMaster;
      try { osc.connect(g); g.connect(dest); } catch (e4) { return false; }
      try { osc.start(t0); osc.stop(t0 + dur + 0.05); } catch (e5) { return false; }
      return true;
    } catch (e6) {
      try { osc.stop(); } catch (e7) {}
      try { osc.disconnect(); } catch (e8) {}
      return false;
    }
  } catch (e) { return false; }
}
function muzEnv(freq, dur, type, vol, bus) {
  try { return muzTone(freq, dur, type, vol, 0, bus, 0); } catch (e) { return false; }
}

/* ---------- 7. Ambience+: gallery pad (menu) + paint layer ---------- */
function pentaFor(brushIdx, count) {
  try {
    var span = MUZ_PENTA.length;
    var step = ((count | 0) % span + span) % span;
    var oct = brushIdx % 3;
    var idx = (step + brushIdx + oct * 2) % span;
    var f = MUZ_PENTA[idx];
    if (oct === 2) f = f * 0.5;
    if (brushIdx === 0) f = MUZ_NOTES[((count | 0) % 8 + 8) % 8];
    return f;
  } catch (e) { return 329.63; }
}
function waveFor(brushIdx) {
  try {
    if (brushIdx < 0 || brushIdx >= MUZ_WAVES.length) return 'sine';
    return MUZ_WAVES[brushIdx];
  } catch (e) { return 'sine'; }
}
function playPadChord(stepIdx) {
  try {
    if (!muzOn() || !ensureCtx()) return 0;
    if (!muzVisible()) return 0;
    if (!isMenuOpen() && !isOverOpen()) return 0;
    var chord = MUZ_PAD_CHORDS[((stepIdx | 0) % MUZ_PAD_CHORDS.length + MUZ_PAD_CHORDS.length) % MUZ_PAD_CHORDS.length];
    var voiced = 0;
    for (var i = 0; i < chord.length; i++) {
      try {
        var soft = (i >= 2) ? 0.16 : 0.22;
        var dur = 3.4 + (i * 0.25);
        if (muzTone(chord[i], dur, 'sine', soft, 0, muzPadBus, 0)) voiced += 1;
      } catch (e) {}
    }
    try { st.padNotes += voiced; } catch (e3) {}
    return voiced;
  } catch (e) { return 0; }
}
function tickPad() {
  try {
    if (!muzOn() || !st.started) return;
    if (!ensureCtx()) return;
    if (!muzVisible()) return;
    var menu = false;
    try { menu = isMenuOpen() || isOverOpen(); } catch (e) { menu = false; }
    if (!menu) return;
    var now = muzNow();
    try {
      if (now - st.lastPadMs < 3600) return;
    } catch (e2) {}
    st.lastPadMs = now;
    var n = 0;
    try { n = playPadChord(st.padStep); } catch (e3) { n = 0; }
    if (n > 0) { try { st.padStep += 1; } catch (e4) {} }
  } catch (e) {}
}
function paintAccompaniment(gained, count, brush) {
  try {
    if (!muzOn() || !ensureCtx()) return 0;
    if (!isRunLive()) return 0;
    if (!muzVisible()) return 0;
    var bi = brushIndex(brush);
    var cap = muzClamp(gained, 1, 4);
    var played = 0;
    var duckMul = 1.0;
    try { duckMul = baseIsLooping() ? 0.6 : 1.0; } catch (e) { duckMul = 1.0; }
    for (var k = 0; k < cap; k++) {
      try {
        var f = pentaFor(bi, count - cap + 1 + k);
        var w = waveFor(bi);
        var vol = 0.30 * duckMul;
        var dur = 0.9 + (k * 0.12);
        var when = 0;
        try { when = muzCtx.currentTime + 0.02 + (k * 0.09); } catch (e2) { when = 0; }
        if (muzTone(f, dur, w, vol, when, muzPaintBus, 0)) played += 1;
        try {
          if (k === 0 && muzTone(f * 2, 0.5, 'sine', 0.10 * duckMul, when, muzPaintBus, 0)) {
            played += 1;
          }
        } catch (e3) {}
      } catch (e4) {}
    }
    try { st.paintNotes += played; } catch (e5) {}
    try { st.lastPaintMs = muzNow(); } catch (e6) {}
    return played;
  } catch (e) { return 0; }
}

/* ---------- 8. Gesture SFX: stroke chime, clear sweep, export sting ---------- */
function strokeChime(brush) {
  try {
    if (!muzOn() || !ensureCtx()) return false;
    if (!isRunLive() || !muzVisible()) return false;
    var bi = brushIndex(brush);
    var base = pentaFor(bi, st.lastCount);
    var t0 = 0;
    try { t0 = muzCtx.currentTime + 0.02; } catch (e) { t0 = 0; }
    var ok = false;
    try { ok = muzTone(base * 2, 0.35, 'sine', 0.14, t0, muzSfxBus, 0) || ok; } catch (e2) {}
    try { ok = muzTone(base * 3, 0.28, 'sine', 0.07, t0 + 0.05, muzSfxBus, 0) || ok; } catch (e3) {}
    if (ok) {
      try { st.chimes += 1; } catch (e4) {}
      try { bumpMuz('chimes'); } catch (e5) {}
    }
    return ok;
  } catch (e) { return false; }
}
function clearSweep(countBefore) {
  try {
    if (!muzOn() || !ensureCtx()) return false;
    if (!muzVisible()) return false;
    var steps = muzClamp(countBefore, 3, 8);
    var t0 = 0;
    try { t0 = muzCtx.currentTime + 0.02; } catch (e) { t0 = 0; }
    var okAny = false;
    for (var i = 0; i < steps; i++) {
      try {
        var f = 880 - (i * (640 / Math.max(1, steps - 1)));
        if (muzTone(f, 0.32, 'triangle', 0.12, t0 + (i * 0.07), muzSfxBus, f * 0.82)) okAny = true;
      } catch (e2) {}
    }
    if (okAny) {
      try { st.sweeps += 1; } catch (e3) {}
      try { bumpMuz('sweeps'); } catch (e4) {}
    }
    return okAny;
  } catch (e) { return false; }
}
function exportSting(kind) {
  try {
    if (!muzOn() || !ensureCtx()) return false;
    if (!muzVisible()) return false;
    var t0 = 0;
    try { t0 = muzCtx.currentTime + 0.02; } catch (e) { t0 = 0; }
    var seq = [523.25, 659.25, 783.99];
    try { if (kind === 'share') seq = [392.00, 523.25, 659.25, 783.99]; } catch (e2) {}
    try { if (kind === 'reset') seq = [659.25, 523.25, 392.00]; } catch (e3) {}
    try { if (kind === 'play') seq = [329.63, 440.00, 554.37]; } catch (e4) {}
    var ok = false;
    for (var i = 0; i < seq.length; i++) {
      try {
        if (muzTone(seq[i], 0.5, 'sine', 0.13, t0 + (i * 0.09), muzSfxBus, 0)) ok = true;
      } catch (e5) {}
    }
    if (ok) {
      try { st.stings += 1; } catch (e6) {}
      try { bumpMuz('stings'); } catch (e7) {}
    }
    return ok;
  } catch (e) { return false; }
}

/* ---------- 9. CONTENT: Duet Mode — third above after 300ms ---------- */
/* Guarded + toggleable, scheduled WebAudio only: no base/DOM interaction. */
function duetAnswer(freq, wave) {
  try {
    if (!st.duet) return false;
    if (!muzOn() || !ensureCtx()) return false;
    if (!isRunLive() || !muzVisible()) return false;
    freq = Number(freq);
    if (!isFinite(freq) || freq < 40 || freq > 2400) return false;
    var w = (wave === 'triangle' || wave === 'sine') ? wave : 'sine';
    var ans = 0;
    try { ans = freq * MUZ_THIRD; } catch (e) { return false; }
    if (!isFinite(ans) || ans < 40 || ans > 2400) return false;
    var when = 0;
    try { when = muzCtx.currentTime + 0.30; } catch (e2) { return false; }
    var duckMul = 1.0;
    try { duckMul = baseIsLooping() ? 0.6 : 1.0; } catch (e3) {}
    var ok = false;
    try { ok = muzTone(ans, 0.7, w, 0.22 * duckMul, when, muzPaintBus, 0); } catch (e4) { ok = false; }
    if (ok) {
      try { st.echoes += 1; } catch (e5) {}
      try { bumpMuz('echoes'); } catch (e6) {}
    }
    return ok;
  } catch (e) { return false; }
}
function duetForPaint(gained, count, brush) {
  try {
    if (!st.duet) return 0;
    if (!muzOn()) return 0;
    if (!isRunLive() || !muzVisible()) return 0;
    var bi = brushIndex(brush);
    var w = waveFor(bi);
    var cap = muzClamp(gained, 1, 3);
    var n = 0;
    for (var k = 0; k < cap; k++) {
      try {
        var f = pentaFor(bi, count - cap + 1 + k);
        if (duetAnswer(f, w)) n += 1;
      } catch (e) {}
    }
    return n;
  } catch (e) { return 0; }
}
function setDuet(v) {
  try {
    st.duet = !!v;
    saveFlags();
    try { refreshMuzUI(); } catch (e) {}
    try { reportMuz(); } catch (e2) {}
    return st.duet;
  } catch (e) { return false; }
}
function toggleDuet() {
  try { return setDuet(!st.duet); } catch (e) { return false; }
}

/* ---------- 10. Paint poller: harmonize with tiles + brush ---------- */
var muzPollT = null;
var muzPadT = null;
var muzLastReport = '';
var muzBrushCache = 'Free';
var muzBrushCacheMs = 0;
function cachedBrush() {
  try {
    var now = muzNow();
    if (now - muzBrushCacheMs < 700) return muzBrushCache;
    var b = readBrushName();
    muzBrushCache = b || 'Free';
    muzBrushCacheMs = now;
    return muzBrushCache;
  } catch (e) { return 'Free'; }
}
function pollPaintOnce() {
  try {
    if (!st.started) return;
    var count = 0, brush = 'Free', live = false;
    try { count = readTileCount(); } catch (e) { count = st.lastCount; }
    try { brush = cachedBrush(); } catch (e2) { brush = 'Free'; }
    try { live = isRunLive(); } catch (e3) { live = false; }
    try { st.lastBrush = brush; } catch (e4) {}
    if (!live) {
      try { st.lastCount = count; } catch (e5) {}
      return;
    }
    var prev = 0;
    try { prev = st.lastCount; } catch (e6) { prev = count; }
    if (count > prev) {
      var gained = 0;
      try { gained = muzClamp(count - prev, 1, 48); } catch (e7) { gained = 1; }
      try { paintAccompaniment(gained, count, brush); } catch (e8) {}
      try { strokeChime(brush); } catch (e9) {}
      try { duetForPaint(gained, count, brush); } catch (e10) {}
      try { refreshMuzUI(); } catch (e11) {}
    } else if (count === 0 && prev > 0) {
      try { clearSweep(prev); } catch (e12) {}
      try { refreshMuzUI(); } catch (e13) {}
    } else if (count < prev) {
      try { applyDuck(false); } catch (e14) {}
    }
    try { st.lastCount = count; } catch (e15) {}
  } catch (e) {}
}
function startPollers() {
  try {
    if (muzPollT) return;
    try { st.lastCount = readTileCount(); } catch (e) {}
    try { st.lastBrush = readBrushName(); } catch (e2) {}
    muzPollT = setInterval(function () {
      try { pollPaintOnce(); } catch (e3) {}
    }, 320);
  } catch (e) {}
  try {
    if (muzPadT) return;
    muzPadT = setInterval(function () {
      try { tickPad(); } catch (e4) {}
      try { applyDuck(false); } catch (e5) {}
    }, 1200);
  } catch (e6) {}
}

/* ---------- 11. Toasts (own sp-muz-* ids only) ---------- */
var muzToastBox = null;
function ensureMuzStyle() {
  try {
    if (muzEl('sp-muz-style')) return;
    var css = document.createElement('style');
    css.id = 'sp-muz-style';
    css.textContent =
      '.sp-muz-panel{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;align-items:center}' +
      '.sp-muz-report{color:#fcd34d;font:600 12px/1.5 system-ui,sans-serif;text-align:center;' +
      'margin:6px 0 0;min-height:18px}' +
      '.sp-muz-toasts{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);' +
      'display:flex;flex-direction:column;gap:6px;z-index:1250;pointer-events:none;' +
      'width:min(92%,360px)}' +
      '.sp-muz-toast{background:rgba(8,12,30,.94);border:1px solid #38bdf8;color:#fff;' +
      'border-radius:10px;padding:8px 12px;font:600 12px/1.4 system-ui,sans-serif;' +
      'text-align:center;opacity:0;transition:opacity .25s ease}' +
      '.sp-muz-toast.show{opacity:1}';
    document.head.appendChild(css);
  } catch (e) {}
}
function ensureMuzToasts() {
  try {
    if (muzToastBox && muzToastBox.isConnected) return muzToastBox;
    ensureMuzStyle();
    var box = document.createElement('div');
    box.id = 'sp-muz-toasts';
    box.className = 'sp-muz-toasts';
    box.setAttribute('aria-live', 'polite');
    var frame = null;
    try {
      var c = muzEl('TEMPLATE-4weird-gameCanvas');
      frame = (c && c.parentElement) ? c.parentElement : document.body;
    } catch (e2) { frame = document.body; }
    try {
      if (frame && window.getComputedStyle && window.getComputedStyle(frame).position === 'static') {
        frame.style.position = 'relative';
      }
    } catch (e3) {}
    try { frame.appendChild(box); } catch (e4) { return null; }
    muzToastBox = box;
    return box;
  } catch (e) { return null; }
}
function muzToast(msg) {
  try {
    var box = ensureMuzToasts();
    if (!box) return;
    var t = document.createElement('div');
    t.className = 'sp-muz-toast';
    t.textContent = String(msg);
    box.appendChild(t);
    while (box.children.length > 2) { try { box.removeChild(box.firstChild); } catch (e) { break; } }
    try { void t.offsetWidth; t.classList.add('show'); } catch (e2) {}
    setTimeout(function () {
      try {
        t.classList.remove('show');
        setTimeout(function () { try { t.remove(); } catch (e3) {} }, 300);
      } catch (e4) {}
    }, 2600);
  } catch (e) {}
}

/* ---------- 12. Panel: independent music toggle + duet toggle + report ---------- */
function muzLabel() {
  try {
    if (st.muted || !st.on) return 'Music: off';
    return 'Music: on';
  } catch (e) { return 'Music'; }
}
function duetLabel() {
  try { return st.duet ? 'Duet: on' : 'Duet: off'; } catch (e) { return 'Duet'; }
}
function setMusic(v) {
  try {
    st.on = !!v;
    saveFlags();
    try {
      if (!st.on && muzCtx) applyDuck(false);
      else if (st.on) { ensureCtx(); tickPad(); }
    } catch (e) {}
    try { refreshMuzUI(); } catch (e2) {}
    try { reportMuz(); } catch (e3) {}
    return st.on;
  } catch (e) { return false; }
}
function toggleMusic() {
  try {
    if (st.muted) {
      try { st.muted = false; } catch (e) {}
      try { st.on = true; } catch (e2) {}
    } else {
      try { st.on = !st.on; } catch (e3) {}
    }
    saveFlags();
    try { ensureCtx(); } catch (e4) {}
    try { refreshMuzUI(); } catch (e5) {}
    try { reportMuz(); } catch (e6) {}
    return st.on && !st.muted;
  } catch (e) { return false; }
}
function toggleMuteOnly() {
  try {
    st.muted = !st.muted;
    saveFlags();
    try { applyDuck(false); } catch (e) {}
    try { refreshMuzUI(); } catch (e2) {}
    try { reportMuz(); } catch (e3) {}
    return st.muted;
  } catch (e) { return false; }
}
function muzReportText() {
  try {
    var last = 0;
    try { last = st.lastCount; } catch (e) { last = 0; }
    var brush = 'Free';
    try { brush = st.lastBrush || 'Free'; } catch (e2) {}
    var bits = [];
    try { bits.push(muzLabel()); } catch (e3) {}
    try { bits.push(duetLabel()); } catch (e4) {}
    try { bits.push(last + '/48 notes'); } catch (e5) {}
    try { bits.push(String(brush) + ' brush'); } catch (e6) {}
    try { bits.push(st.echoes + ' echoes'); } catch (e7) {}
    try { bits.push(st.padNotes + ' pad'); } catch (e8) {}
    return bits.join(' · ');
  } catch (e) { return 'Music'; }
}
function reportMuz() {
  try {
    var line = muzEl('sp-muz-report');
    if (!line || !line.isConnected) return '';
    var txt = '';
    try { txt = muzReportText(); } catch (e) { txt = 'Music'; }
    if (txt === muzLastReport) return txt;
    muzLastReport = txt;
    try { line.textContent = txt; } catch (e2) {}
    return txt;
  } catch (e) { return ''; }
}
function refreshMuzUI() {
  try {
    var t = muzEl('sp-muz-toggle');
    if (t && t.isConnected) {
      try { t.textContent = muzLabel(); } catch (e) {}
      try { t.setAttribute('aria-pressed', (st.on && !st.muted) ? 'true' : 'false'); } catch (e2) {}
    }
    var d = muzEl('sp-muz-duet');
    if (d && d.isConnected) {
      try { d.textContent = duetLabel() + ' (3rd +300ms)'; } catch (e3) {}
      try { d.setAttribute('aria-pressed', st.duet ? 'true' : 'false'); } catch (e4) {}
    }
    try { reportMuz(); } catch (e5) {}
  } catch (e) {}
}
function ensureMuzPanel() {
  try {
    ensureMuzStyle();
    if (muzEl('sp-muz-panel')) { try { refreshMuzUI(); } catch (e) {} return; }
    var controls = muzEl('TEMPLATE-4weird-game-controls');
    if (!controls) return;
    var panel = document.createElement('div');
    panel.id = 'sp-muz-panel';
    panel.className = 'sp-muz-panel';
    panel.setAttribute('role', 'group');
    panel.setAttribute('aria-label', 'Ambience and duet controls');
    var t = document.createElement('button');
    t.type = 'button'; t.id = 'sp-muz-toggle'; t.className = 'sound-painter-btn';
    t.textContent = muzLabel();
    t.addEventListener('click', function (ev) {
      try { ev.preventDefault(); } catch (e) {}
      try { ensureCtx(); } catch (e2) {}
      var was = false;
      try { was = st.on && !st.muted; } catch (e3) {}
      try { toggleMusic(); } catch (e4) {}
      try { muzToast(was ? 'Ambience off.' : 'Ambience on.'); } catch (e5) {}
    });
    var d = document.createElement('button');
    d.type = 'button'; d.id = 'sp-muz-duet'; d.className = 'sound-painter-btn';
    d.textContent = duetLabel() + ' (3rd +300ms)';
    d.addEventListener('click', function (ev) {
      try { ev.preventDefault(); } catch (e) {}
      try { ensureCtx(); } catch (e2) {}
      var now = false;
      try { now = toggleDuet(); } catch (e3) { now = false; }
      try { muzToast(now ? 'Duet on.' : 'Duet off.'); } catch (e4) {}
    });
    var rep = document.createElement('p');
    rep.id = 'sp-muz-report';
    rep.className = 'sp-muz-report';
    rep.setAttribute('role', 'status');
    rep.textContent = muzReportText();
    panel.appendChild(t);
    panel.appendChild(d);
    try { controls.appendChild(panel); } catch (e6) { return; }
    try {
      if (controls.parentElement) controls.parentElement.insertBefore(rep, controls.nextSibling);
      else controls.appendChild(rep);
    } catch (e7) {
      try { panel.appendChild(rep); } catch (e8) {}
    }
    try { refreshMuzUI(); } catch (e9) {}
  } catch (e) {}
}

/* ---------- 13. Wiring: gesture start, hidden duck, call-through only ---------- */
function markStarted() {
  try {
    if (st.started) {
      try { ensureCtx(); } catch (e) {}
      return;
    }
    st.started = true;
    try { ensureCtx(); } catch (e2) {}
    try { startPollers(); } catch (e3) {}
    try { tickPad(); } catch (e4) {}
    try { refreshMuzUI(); } catch (e5) {}
  } catch (e) {}
}
function wireGesture() {
  try {
    if (document.__spMuzGesture) return;
    document.__spMuzGesture = true;
    var once = function () {
      try { markStarted(); } catch (e) {}
    };
    try { window.addEventListener('pointerdown', once, { capture: true }); } catch (e) {}
    try { window.addEventListener('keydown', once, { capture: true }); } catch (e2) {}
    try { window.addEventListener('touchstart', once, { capture: true, passive: true }); } catch (e3) {}
    try {
      var sb = muzEl('TEMPLATE-4weird-start-btn');
      if (sb && !sb.__spMuzWired) {
        sb.__spMuzWired = true;
        sb.addEventListener('click', function () {
          try { markStarted(); } catch (e4) {}
          try { ensureCtx(); tickPad(); } catch (e5) {}
        });
      }
    } catch (e6) {}
  } catch (e) {}
}
function wireHiddenDuck() {
  try {
    if (document.__spMuzHidden) return;
    document.__spMuzHidden = true;
    document.addEventListener('visibilitychange', function () {
      try {
        if (!muzCtx) return;
        if (document.hidden) {
          try { applyDuck(false); } catch (e) {}
          try {
            if (muzCtx.state === 'running') muzCtx.suspend();
          } catch (e2) {}
        } else {
          try {
            if (muzOn() && muzCtx.state === 'suspended') muzCtx.resume();
          } catch (e3) {}
          try { applyDuck(false); } catch (e4) {}
          try { pollPaintOnce(); } catch (e5) {}
        }
      } catch (e6) {}
    });
  } catch (e) {}
}
function wireCallThrough() {
  try {
    var bind = function (id, evt, fn) {
      try {
        var el = muzEl(id);
        if (!el || el.__spMuzWired) return;
        el.__spMuzWired = true;
        el.addEventListener(evt, fn);
      } catch (e) {}
    };
    bind('TEMPLATE-4weird-play-btn', 'click', function () {
      try {
        markStarted();
        try { exportSting('play'); } catch (e) {}
        try { duckNow(); } catch (e2) {}
        try { refreshMuzUI(); } catch (e3) {}
      } catch (e4) {}
    });
    bind('sp-reset-btn', 'click', function () {
      try {
        var before = 0;
        try { before = st.lastCount; } catch (e) {}
        try { exportSting('reset'); } catch (e2) {}
        if (before > 0) {
          try { setTimeout(function () { try { clearSweep(before); } catch (e3) {} }, 60); } catch (e4) {}
        }
        try { refreshMuzUI(); } catch (e5) {}
      } catch (e6) {}
    });
    bind('TEMPLATE-4weird-play-again-btn', 'click', function () {
      try {
        try { exportSting('share'); } catch (e) {}
        try { reportMuz(); } catch (e2) {}
        try { refreshMuzUI(); } catch (e3) {}
      } catch (e4) {}
    });
    bind('sp-undo', 'click', function () {
      try { applyDuck(false); } catch (e) {}
      try { setTimeout(function () { try { pollPaintOnce(); } catch (e2) {} }, 120); } catch (e3) {}
    });
    bind('sp-redo', 'click', function () {
      try { applyDuck(false); } catch (e) {}
      try { setTimeout(function () { try { pollPaintOnce(); } catch (e2) {} }, 120); } catch (e3) {}
    });
    try {
      var pal = muzEl('sp-palette');
      if (pal && !pal.__spMuzWired) {
        pal.__spMuzWired = true;
        pal.addEventListener('click', function () {
          try {
            markStarted();
            setTimeout(function () {
              try { muzBrushCache = readBrushName(); } catch (e) {}
              try { muzBrushCacheMs = muzNow(); } catch (e2) {}
              try { refreshMuzUI(); } catch (e3) {}
            }, 80);
          } catch (e4) {}
        });
      }
    } catch (e5) {}
  } catch (e) {}
}
function wireKeys() {
  try {
    if (document.__spMuzKeys) return;
    document.__spMuzKeys = true;
    document.addEventListener('keydown', function (e) {
      try {
        if (!e || e.repeat) return;
        var tag = '';
        try { tag = String((e.target && e.target.tagName) || ''); } catch (e2) {}
        if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
        if ((e.ctrlKey || e.metaKey || e.altKey)) return;
        if (e.code === 'KeyM') {
          try { e.preventDefault(); } catch (e3) {}
          try { markStarted(); ensureCtx(); } catch (e4) {}
          var onNow = false;
          try { onNow = toggleMusic(); } catch (e5) {}
          try { muzToast(onNow ? 'Ambience on.' : 'Ambience off.'); } catch (e6) {}
        } else if (e.code === 'KeyJ') {
          try { e.preventDefault(); } catch (e7) {}
          try { markStarted(); ensureCtx(); } catch (e8) {}
          var dNow = false;
          try { dNow = toggleDuet(); } catch (e9) {}
          try { muzToast(dNow ? 'Duet on.' : 'Duet off.'); } catch (e10) {}
        }
      } catch (err) {}
    });
  } catch (e) {}
}

/* ---------- 14. Game-over music line + self-heal ---------- */
function enrichOverScreen() {
  try {
    var over = muzEl('TEMPLATE-4weird-game-over-screen');
    if (!over || muzHidden(over)) {
      var old = muzEl('sp-muz-final');
      if (old && old.isConnected) { try { old.remove(); } catch (e) {} }
      return;
    }
    if (muzEl('sp-muz-final')) { try { reportMuz(); } catch (e2) {} return; }
    var content = null;
    try { content = over.querySelector('.TEMPLATE-4weird-overlay-content') || over; } catch (e3) { content = over; }
    if (!content) return;
    var div = document.createElement('div');
    div.id = 'sp-muz-final';
    try {
      div.style.cssText = 'margin-top:10px;padding:10px 12px;border-radius:10px;text-align:left;' +
        'background:#082f49;border:1px solid #38bdf8;color:#e0f2fe;' +
        'font:400 12px/1.6 system-ui,sans-serif;max-width:440px';
    } catch (e4) {}
    var txt = '';
    try { txt = muzReportText(); } catch (e5) { txt = 'Music'; }
    try { div.textContent = 'Music line: ' + txt; } catch (e6) {}
    try { content.appendChild(div); } catch (e7) {}
  } catch (e) {}
}
function selfHeal() {
  try { ensureMuzPanel(); } catch (a) {}
  try { wireCallThrough(); } catch (b) {}
  try { wireGesture(); } catch (c) {}
  try { enrichOverScreen(); } catch (d) {}
  try { reportMuz(); } catch (f) {}
}
function muzStats() {
  try {
    var stored = muzGet('stats', null);
    var o = (stored && typeof stored === 'object') ? stored : {};
    return {
      version: MUZ_VERSION,
      on: !!st.on,
      muted: !!st.muted,
      duet: !!st.duet,
      ctx: ctxState(),
      tiles: st.lastCount,
      brush: st.lastBrush,
      echoes: st.echoes,
      chimes: st.chimes,
      sweeps: st.sweeps,
      stings: st.stings,
      padNotes: st.padNotes,
      paintNotes: st.paintNotes,
      ducks: st.ducks,
      stored: o
    };
  } catch (e) { return { version: MUZ_VERSION }; }
}

/* ---------- 15. Init + public hook ---------- */
function initMuz() {
  try {
    var steps = [wireGesture, wireHiddenDuck, wireCallThrough, wireKeys,
      ensureMuzPanel, startPollers, enrichOverScreen, refreshMuzUI, reportMuz];
    for (var i = 0; i < steps.length; i++) {
      try { steps[i](); } catch (e) {}
    }
    try { markStartedOnVisibleMenu(); } catch (e2) {}
  } catch (e) {}
  try {
    setInterval(function () {
      try { selfHeal(); } catch (a) {}
    }, 900);
  } catch (e3) {}
}
function markStartedOnVisibleMenu() {
  try {
    if (st.started) return;
    try { startPollers(); } catch (e) {}
    try { st.lastCount = readTileCount(); } catch (e2) {}
  } catch (e3) {}
}
try {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      try { initMuz(); } catch (e) {}
    });
  } else {
    try { initMuz(); } catch (e) {}
  }
} catch (e) {
  try { setTimeout(initMuz, 500); } catch (e2) {}
}
try {
  window.__soundPainterMusic = {
    version: MUZ_VERSION,
    toggle: toggleMusic,
    set: setMusic,
    mute: toggleMuteOnly,
    duet: toggleDuet,
    setDuet: setDuet,
    sting: exportSting,
    sweep: clearSweep,
    chime: strokeChime,
    report: reportMuz,
    stats: muzStats
  };
} catch (e) {}
})();







