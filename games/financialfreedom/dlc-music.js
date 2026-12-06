/* Financial Freedom DLC: music + Bull Run (dlc-music.js)
 * Loads AFTER game.js and dlc-systems.js. Read-only wrt base globals:
 * wraps them, never redefines game logic. Silent bail on any error.
 * Namespace: window.__financialFreedomMusic | keys: financialfreedom-music-*
 * DOM ids: ff-music-* only. Zero audio assets: all WebAudio synth.
 */
(function () {
'use strict';

function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
function clamp(v, lo, hi) { try { v = Number(v); if (isNaN(v)) v = lo; return Math.max(lo, Math.min(hi, v)); } catch (e) { return lo; } }
function fmt(n) {
  try {
    n = Math.round(Number(n) || 0);
    return (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US');
  } catch (e) { return '$0'; }
}
function nowMs() { try { return Date.now(); } catch (e) { return 0; } }

var LS_SETTINGS = 'financialfreedom-music-settings';
var LS_STATE = 'financialfreedom-music-state';

function loadJSON(key, fallback) {
  try {
    var raw = null;
    try { raw = window.localStorage.getItem(key); } catch (e) { raw = null; }
    if (!raw) return fallback;
    var v = JSON.parse(raw);
    return (v === null || typeof v === 'undefined') ? fallback : v;
  } catch (e) { return fallback; }
}
function saveJSON(key, val) {
  try { try { window.localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} } catch (e) {}
}

var settings = loadJSON(LS_SETTINGS, null) || { musicOn: true, volume: 0.8, heard: false };
if (typeof settings.musicOn !== 'boolean') settings.musicOn = true;
if (typeof settings.volume !== 'number') settings.volume = 0.8;
function persistSettings() { safe(function () { saveJSON(LS_SETTINGS, settings); }); }

var bull = loadJSON(LS_STATE, null) || { active: false, monthsLeft: 0, announced: false, streak: 0, lastNw: null, lastMonth: 0, quacks: 0 };
if (typeof bull.active !== 'boolean') bull.active = false;
if (typeof bull.monthsLeft !== 'number') bull.monthsLeft = 0;
if (typeof bull.streak !== 'number') bull.streak = 0;
function persistBull() { safe(function () { saveJSON(LS_STATE, { active: bull.active, monthsLeft: bull.monthsLeft, announced: bull.announced, streak: bull.streak, lastNw: bull.lastNw, lastMonth: bull.lastMonth, quacks: bull.quacks }); }); }

function gameStateRef() {
  try { if (typeof gameState !== 'undefined' && gameState) return gameState; } catch (e) {}
  try { if (window.gameState && window.gameState.state) return window.gameState.state; } catch (e) {}
  return null;
}
function readNetWorth() {
  try {
    if (typeof calculateNetWorth === 'function') {
      var v = Number(calculateNetWorth());
      if (!isNaN(v)) return v;
    }
  } catch (e) {}
  try {
    var g = gameStateRef();
    if (g) return Number(g.netWorth) || 0;
  } catch (e) {}
  return 0;
}
function readRetireTotal() {
  try {
    var g = gameStateRef();
    if (!g) return 0;
    return (Number(g.retirement401k) || 0) + (Number(g.retirementRothIRA) || 0) + (Number(g.hsa) || 0);
  } catch (e) { return 0; }
}
function readSalary() {
  try {
    var g = gameStateRef();
    if (!g) return 0;
    return Number(g.monthlySalary) || 0;
  } catch (e) { return 0; }
}
function readMonth() {
  try {
    var g = gameStateRef();
    if (!g) return 0;
    return Number(g.month) || 0;
  } catch (e) { return 0; }
}
function fiTarget() {
  try {
    var g = gameStateRef();
    if (g && typeof g.fiNumber === 'number' && g.fiNumber > 0) return g.fiNumber;
  } catch (e) {}
  try {
    if (typeof getAnnualExpenses === 'function') return Number(getAnnualExpenses()) * 25 || 0;
  } catch (e) {}
  return 0;
}

/* ---------------- adaptive WebAudio engine (zero assets) ---------------- */
var Audio2 = {
  ctx: null, master: null, musicBus: null, sfxBus: null,
  step: 0, timer: null, noiseBuf: null, ducked: false, started: false,
  padOsc: [], shimmerOsc: null, shimmerGain: null
};
function ensureCtx() {
  try {
    if (Audio2.ctx) {
      try { if (Audio2.ctx.state === 'suspended') Audio2.ctx.resume(); } catch (e) {}
      return Audio2.ctx;
    }
    var AC = null;
    try { AC = window.AudioContext || window.webkitAudioContext; } catch (e) { AC = null; }
    if (!AC) return null;
    var ctx = new AC();
    var master = ctx.createGain();
    master.gain.value = 0.12; /* modest */
    master.connect(ctx.destination);
    var musicBus = ctx.createGain();
    musicBus.gain.value = 0.6;
    musicBus.connect(master);
    var sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.5;
    sfxBus.connect(master);
    Audio2.ctx = ctx; Audio2.master = master; Audio2.musicBus = musicBus; Audio2.sfxBus = sfxBus;
    try {
      var len = Math.floor(ctx.sampleRate * 0.5);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      Audio2.noiseBuf = buf;
    } catch (e) {}
    Audio2.started = true;
    return ctx;
  } catch (e) { return null; }
}
function midiHz(m) { try { return 440 * Math.pow(2, (Number(m) - 69) / 12); } catch (e) { return 440; } }
/* Lo-fi finance menu loop: ii-V-I-vi pads + soft bass + brushed hats.
 * Career layer: filter brightness follows net worth (high = bright),
 * shimmer arp density follows retirement savings progress. */
var LOOPS = {
  chords: [[45, 48, 52, 57], [41, 45, 48, 53], [48, 52, 55, 60], [43, 47, 50, 55]],
  roots: [33, 29, 36, 31]
};
function brightness() {
  try {
    var nw = readNetWorth();
    if (nw <= 0) return 0.15;
    if (nw >= 500000) return 1;
    return 0.15 + 0.85 * (Math.log10(nw + 10) - 1) / (Math.log10(500010) - 1);
  } catch (e) { return 0.4; }
}
function retireProgress() {
  try {
    var t = fiTarget();
    var r = readRetireTotal();
    if (!(t > 0)) return clamp(r / 200000, 0, 1);
    return clamp(r / (t * 0.25), 0, 1);
  } catch (e) { return 0; }
}
function playPad(freqs, secs, bright) {
  try {
    var ctx = Audio2.ctx; if (!ctx || !Audio2.musicBus) return;
    var t = ctx.currentTime;
    var cutoff = 400 + bright * 2400;
    var flt = ctx.createBiquadFilter();
    flt.type = 'lowpass'; flt.frequency.value = cutoff; flt.Q.value = 0.6;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.05 + bright * 0.03, t + 0.8);
    g.gain.setValueAtTime(0.05 + bright * 0.03, t + secs - 0.8);
    g.gain.linearRampToValueAtTime(0.0001, t + secs);
    flt.connect(g); g.connect(Audio2.musicBus);
    for (var i = 0; i < freqs.length; i++) {
      try {
        var o = ctx.createOscillator();
        o.type = i < 2 ? 'triangle' : 'sine';
        o.frequency.value = freqs[i];
        o.detune.value = (i % 2 === 0 ? 4 : -4);
        o.connect(flt);
        o.start(t + 0.02 * i);
        o.stop(t + secs + 0.05);
      } catch (e) {}
    }
  } catch (e) {}
}
function playBass(freq, secs) {
  try {
    var ctx = Audio2.ctx; if (!ctx || !Audio2.musicBus) return;
    var t = ctx.currentTime;
    var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t + secs);
    o.connect(g); g.connect(Audio2.musicBus);
    o.start(t); o.stop(t + secs + 0.05);
  } catch (e) {}
}
function playHat(open) {
  try {
    var ctx = Audio2.ctx; if (!ctx || !Audio2.noiseBuf || !Audio2.musicBus) return;
    var t = ctx.currentTime;
    var src = ctx.createBufferSource(); src.buffer = Audio2.noiseBuf;
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6500;
    var g = ctx.createGain();
    var dur = open ? 0.28 : 0.09;
    g.gain.setValueAtTime(open ? 0.05 : 0.035, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(hp); hp.connect(g); g.connect(Audio2.musicBus);
    src.start(t); src.stop(t + dur + 0.02);
  } catch (e) {}
}
function playShimmer(freqs, bright) {
  try {
    var ctx = Audio2.ctx; if (!ctx || !Audio2.musicBus) return;
    var rp = retireProgress();
    if (rp < 0.05) return; /* silent until the player saves for retirement */
    var n = 1 + Math.floor(rp * 3.99);
    var t = ctx.currentTime;
    for (var i = 0; i < n; i++) {
      try {
        var o = ctx.createOscillator(); o.type = 'sine';
        o.frequency.value = freqs[(Audio2.step + i) % freqs.length] * 2;
        var g = ctx.createGain();
        var s = t + i * 0.22;
        g.gain.setValueAtTime(0.0001, s);
        g.gain.linearRampToValueAtTime(0.02 + rp * 0.03, s + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.3);
        o.connect(g); g.connect(Audio2.musicBus);
        o.start(s); o.stop(s + 0.4);
      } catch (e) {}
    }
  } catch (e) {}
}
function loopTick() {
  try {
    if (!settings.musicOn) return;
    if (!Audio2.ctx) return;
    try { if (Audio2.ctx.state === 'suspended') return; } catch (e) { return; }
    if (typeof document !== 'undefined' && document.hidden) return; /* hidden duck: rest while tab hidden */
    var b = brightness();
    var idx = Audio2.step % 4;
    var chord = LOOPS.chords[idx];
    var freqs = [];
    for (var i = 0; i < chord.length; i++) freqs.push(midiHz(chord[i]));
    var barSecs = 2.2;
    try { playPad(freqs, barSecs, b); } catch (e) {}
    try { playBass(midiHz(LOOPS.roots[idx]), 1.1); } catch (e) {}
    try {
      var rp = retireProgress();
      if (rp > 0.6) playBass(midiHz(LOOPS.roots[idx] + 7), 0.9);
    } catch (e) {}
    try { playHat(Audio2.step % 2 === 1); } catch (e) {}
    try { playHat(false); } catch (e) {}
    try { playShimmer(freqs, b); } catch (e) {}
    Audio2.step++;
  } catch (e) {}
}
function startLoop() {
  try {
    if (Audio2.timer) return;
    Audio2.timer = setInterval(function () { try { loopTick(); } catch (e) {} }, 2200);
  } catch (e) {}
}
function stopLoop() {
  try { if (Audio2.timer) { clearInterval(Audio2.timer); Audio2.timer = null; } } catch (e) {}
}
/* Hidden duck: while the tab is hidden, duck the master gain instead of
 * stopping the clock, so return visits fade back in smoothly. */
function applyDuck() {
  try {
    if (!Audio2.ctx || !Audio2.master) return;
    var hidden = false;
    try { hidden = !!document.hidden; } catch (e) {}
    var target = hidden ? 0.02 : 0.12;
    try { Audio2.master.gain.setTargetAtTime(target, Audio2.ctx.currentTime, 0.4); } catch (e) {}
    Audio2.ducked = hidden;
  } catch (e) {}
}
/* ---------------- one-shot SFX (all synth, modest levels) ---------------- */
function tone(freq, at, dur, type, vol, bus) {
  try {
    var ctx = Audio2.ctx; if (!ctx) return;
    var dest = bus || Audio2.sfxBus; if (!dest) return;
    var t = ctx.currentTime + (at || 0);
    var o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.value = freq;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol || 0.08, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.05);
  } catch (e) {}
}
function paydayChime() {
  try {
    if (!settings.musicOn || !Audio2.ctx) return;
    var seq = [72, 76, 79, 84];
    for (var i = 0; i < seq.length; i++) tone(midiHz(seq[i]), i * 0.09, 0.5, 'triangle', 0.07);
  } catch (e) {}
}
function dipThud() {
  try {
    if (!settings.musicOn || !Audio2.ctx) return;
    tone(midiHz(36), 0, 0.6, 'sine', 0.16);
    tone(midiHz(31), 0.05, 0.7, 'sine', 0.12);
    try {
      var ctx = Audio2.ctx;
      if (ctx && Audio2.noiseBuf && Audio2.sfxBus) {
        var t = ctx.currentTime;
        var src = ctx.createBufferSource(); src.buffer = Audio2.noiseBuf;
        var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300;
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.06, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
        src.connect(lp); lp.connect(g); g.connect(Audio2.sfxBus);
        src.start(t); src.stop(t + 0.45);
      }
    } catch (e) {}
  } catch (e) {}
}
function fiFanfare() {
  try {
    if (!settings.musicOn || !Audio2.ctx) return;
    var seq = [60, 64, 67, 72, 76, 79, 84];
    for (var i = 0; i < seq.length; i++) {
      tone(midiHz(seq[i]), i * 0.13, 0.7, 'triangle', 0.08);
      tone(midiHz(seq[i] - 12), i * 0.13, 0.7, 'sine', 0.05);
    }
    tone(midiHz(96), seq.length * 0.13, 1.4, 'sine', 0.06);
  } catch (e) {}
}
function uiClick() {
  try { if (settings.musicOn && Audio2.ctx) tone(midiHz(88), 0, 0.12, 'sine', 0.04); } catch (e) {}
}
/* Hidden duck easter egg: triple-click the music toggle and a tiny synth
 * duck quacks back. Undocumented in the UI on purpose. */
function duckQuack() {
  try {
    if (!Audio2.ctx || !Audio2.sfxBus) return;
    var ctx = Audio2.ctx;
    for (var k = 0; k < 2; k++) {
      try {
        var t = ctx.currentTime + k * 0.22;
        var o = ctx.createOscillator(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(320, t);
        o.frequency.linearRampToValueAtTime(140, t + 0.16);
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.07, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
        o.connect(lp); lp.connect(g); g.connect(Audio2.sfxBus);
        o.start(t); o.stop(t + 0.22);
      } catch (e) {}
    }
    bull.quacks = (Number(bull.quacks) || 0) + 1;
    persistBull();
  } catch (e) {}
}
/* Gesture start: browsers require a user gesture before audio. The first
 * pointer/key contact unlocks the context; the loop itself stays lazy. */
var gestureArmed = false;
function armGestureStart() {
  try {
    if (gestureArmed) return;
    gestureArmed = true;
    function unlock() {
      try {
        if (!settings.musicOn) return;
        ensureCtx();
        try { if (Audio2.ctx && Audio2.ctx.state === 'suspended') Audio2.ctx.resume(); } catch (e) {}
        startLoop();
        if (!settings.heard) {
          settings.heard = true; persistSettings();
          try { if (typeof logEvent === 'function') logEvent('Radio', 'Lo-fi finance radio tuned in. M toggles music.', 'info'); } catch (e) {}
        }
      } catch (e) {}
    }
    try { document.addEventListener('pointerdown', unlock, { passive: true }); } catch (e) {
      try { document.addEventListener('pointerdown', unlock); } catch (e2) {}
    }
    try { document.addEventListener('keydown', unlock); } catch (e) {}
    try { document.addEventListener('visibilitychange', function () { try { applyDuck(); } catch (e) {} }); } catch (e) {}
  } catch (e) {}
}
/* ---------------- UI: toggle, banner, report line ---------------- */
function injectMusicCSS() {
  try {
    if ($('ff-music-style')) return;
    var s = document.createElement('style');
    s.id = 'ff-music-style';
    s.textContent = [
      '#ff-music-togglebar{position:sticky;bottom:0;z-index:8999;display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;background:#111827;border-top:1px solid #6d28d9;padding:6px 10px;color:#e9d5ff;font:500 12px/1.4 system-ui,sans-serif;}',
      '#ff-music-togglebar button{background:#1e1b4b;color:#e9d5ff;border:1px solid #6d28d9;border-radius:8px;padding:3px 12px;cursor:pointer;font-size:12px;}',
      '#ff-music-togglebar button[aria-pressed="true"]{background:#6d28d9;border-color:#a78bfa;color:#fff;}',
      '#ff-music-togglebar .ff-music-vol{width:90px;accent-color:#a78bfa;}',
      '#ff-music-togglebar .ff-music-hint{opacity:.7;font-size:11px;}',
      '#ff-music-banner{display:none;margin:10px auto;max-width:520px;background:linear-gradient(135deg,#065f46,#047857);border:1px solid #34d399;border-radius:12px;padding:10px 14px;color:#ecfdf5;font:600 13px/1.5 system-ui,sans-serif;text-align:center;box-shadow:0 0 18px rgba(52,211,153,.35);}',
      '#ff-music-banner.open{display:block;}',
      '#ff-music-banner small{display:block;font-weight:400;opacity:.85;}',
      '#ff-music-banner button{margin-top:6px;background:#ecfdf5;color:#065f46;border:0;border-radius:8px;padding:3px 14px;font-weight:700;cursor:pointer;}',
      '#ff-music-reportline{margin:10px auto 0;max-width:520px;background:rgba(109,40,217,.12);border:1px solid #6d28d9;border-radius:10px;padding:8px 14px;color:#e9d5ff;font:400 13px/1.6 system-ui,sans-serif;text-align:left;}',
      '#ff-music-reportline h3{margin:0 0 4px;color:#c4b5fd;font-size:13px;}',
      '#ff-music-reportline table{width:100%;border-collapse:collapse;}',
      '#ff-music-reportline td{padding:2px 4px;}',
      '#ff-music-reportline td:first-child{opacity:.75;}',
      '#ff-music-toasts{position:fixed;bottom:52px;left:14px;z-index:11900;display:flex;flex-direction:column;gap:8px;max-width:340px;}',
      '.ff-music-toast{background:rgba(30,27,75,.96);border:1px solid #a78bfa;color:#ede9fe;padding:9px 12px;border-radius:10px;font:500 13px/1.4 system-ui,sans-serif;}',
      '@media (prefers-reduced-motion:reduce){#ff-music-banner{box-shadow:none;}}'
    ].join('\n');
    document.head.appendChild(s);
  } catch (e) {}
}
var clickCount = 0, clickTimer = 0;
function buildToggleBar() {
  try {
    if ($('ff-music-togglebar')) return;
    var bar = document.createElement('div');
    bar.id = 'ff-music-togglebar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Music DLC controls');
    var label = document.createElement('span');
    label.textContent = '🎵 Lo-fi Finance Radio';
    bar.appendChild(label);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ff-music-toggle';
    btn.setAttribute('aria-pressed', settings.musicOn ? 'true' : 'false');
    btn.textContent = settings.musicOn ? '🔊 Music: on' : '🔇 Music: off';
    btn.title = 'Independent music toggle (M). Triple-click for a surprise.';
    btn.addEventListener('click', function () {
      try {
        clickCount++;
        try { clearTimeout(clickTimer); } catch (e) {}
        clickTimer = setTimeout(function () { try { clickCount = 0; } catch (e) {} }, 600);
        if (clickCount >= 3) {
          clickCount = 0;
          try { ensureCtx(); } catch (e) {}
          try { duckQuack(); } catch (e) {}
          try { musicToast('🦆 quack quack. Markets approve.'); } catch (e) {}
          return;
        }
        toggleMusic();
      } catch (e) {}
    });
    bar.appendChild(btn);
    var vol = document.createElement('input');
    vol.type = 'range'; vol.min = '0'; vol.max = '100';
    vol.className = 'ff-music-vol';
    vol.setAttribute('aria-label', 'Music volume');
    try { vol.value = String(Math.round(clamp(settings.volume, 0, 1) * 100)); } catch (e) {}
    vol.addEventListener('input', function () {
      try {
        settings.volume = clamp(Number(vol.value) / 100, 0, 1);
        persistSettings();
        applyVolume();
      } catch (e) {}
    });
    bar.appendChild(vol);
    var hint = document.createElement('span');
    hint.className = 'ff-music-hint';
    hint.textContent = 'M: music';
    bar.appendChild(hint);
    var host = $('ff-game-scroll') || document.body;
    if (!host) return;
    if (host === document.body) document.body.appendChild(bar);
    else if (host.parentNode) host.parentNode.insertBefore(bar, host.nextSibling);
    else document.body.appendChild(bar);
  } catch (e) {}
}
function refreshToggle() {
  try {
    var b = $('ff-music-toggle');
    if (!b) return;
    b.setAttribute('aria-pressed', settings.musicOn ? 'true' : 'false');
    b.textContent = settings.musicOn ? '🔊 Music: on' : '🔇 Music: off';
  } catch (e) {}
}
function applyVolume() {
  try {
    if (!Audio2.ctx || !Audio2.musicBus) return;
    var v = 0.6 * clamp(settings.volume, 0, 1);
    try { Audio2.musicBus.gain.setTargetAtTime(v, Audio2.ctx.currentTime, 0.2); } catch (e) {}
  } catch (e) {}
}
function toggleMusic(force) {
  try {
    settings.musicOn = (typeof force === 'boolean') ? force : !settings.musicOn;
    persistSettings();
    refreshToggle();
    if (settings.musicOn) {
      try { ensureCtx(); } catch (e) {}
      try { if (Audio2.ctx && Audio2.ctx.state === 'suspended') Audio2.ctx.resume(); } catch (e) {}
      startLoop();
      applyVolume();
      try { uiClick(); } catch (e) {}
    } else {
      stopLoop();
    }
    try { updateReportLine(); } catch (e) {}
    return settings.musicOn;
  } catch (e) { return settings.musicOn; }
}
function musicToast(msg, ms) {
  try {
    var box = $('ff-music-toasts');
    if (!box) {
      box = document.createElement('div');
      box.id = 'ff-music-toasts';
      document.body.appendChild(box);
    }
    var t = document.createElement('div');
    t.className = 'ff-music-toast';
    t.textContent = String(msg);
    box.appendChild(t);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { try { if (t.parentNode) t.parentNode.removeChild(t); } catch (e) {} }, ms || 4200);
  } catch (e) {}
}
function showBullBanner(monthsLeft) {
  try {
    var b = $('ff-music-banner');
    if (!b) {
      b = document.createElement('div');
      b.id = 'ff-music-banner';
      b.setAttribute('role', 'status');
      var host = $('ff-game-scroll') || document.body;
      if (host === document.body) document.body.insertBefore(b, document.body.firstChild);
      else if (host.parentNode) host.parentNode.insertBefore(b, host);
      else document.body.appendChild(b);
    }
    b.innerHTML = '';
    var big = document.createElement('div');
    big.textContent = '📈 BULL RUN! +10% income riff for ' + monthsLeft + ' months';
    var sub = document.createElement('small');
    sub.textContent = 'Three straight months of net-worth growth. Ride the rally — bonus pay hits each month.';
    var close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'Ride it 🤘';
    close.addEventListener('click', function () { try { b.classList.remove('open'); } catch (e) {} });
    b.appendChild(big); b.appendChild(sub); b.appendChild(close);
    b.classList.add('open');
  } catch (e) {}
}
function hideBullBanner() { try { var b = $('ff-music-banner'); if (b) b.classList.remove('open'); } catch (e) {} }
/* ---------------- run report line (music) ---------------- */
function musicReportRows() {
  try {
    var g = gameStateRef();
    var nw = 0;
    try { nw = Math.round(readNetWorth()); } catch (e) {}
    var bullTxt = 'inactive';
    try {
      if (bull.active) bullTxt = 'ACTIVE (' + bull.monthsLeft + ' mo left)';
      else if (bull.announced) bullTxt = 'played this run';
    } catch (e) {}
    return [
      ['Music', settings.musicOn ? ('on (' + Math.round(clamp(settings.volume, 0, 1) * 100) + '% vol)') : 'off'],
      ['Net-worth loop', brightness() > 0.66 ? 'bright ☀️' : (brightness() > 0.35 ? 'warming 🌤️' : 'mellow 🌙')],
      ['Retirement layer', Math.round(retireProgress() * 100) + '% shimmer'],
      ['Bull Run riff', bullTxt],
      ['Final net worth', fmt(nw)]
    ];
  } catch (e) { return []; }
}
function updateReportLine() {
  try {
    var hosts = [];
    try {
      var w = $('win-screen'); if (w) hosts.push(w);
      var l = $('lose-screen'); if (l) hosts.push(l);
    } catch (e) {}
    for (var h = 0; h < hosts.length; h++) {
      try {
        var host = hosts[h];
        var old = host.querySelector('[data-ff-music-report="1"]');
        if (old && old.parentNode) old.parentNode.removeChild(old);
        var box = document.createElement('div');
        box.id = 'ff-music-reportline';
        box.setAttribute('data-ff-music-report', '1');
        var title = document.createElement('h3');
        title.textContent = '🎵 Music DLC — session notes';
        box.appendChild(title);
        var t = document.createElement('table');
        var rows = musicReportRows();
        for (var i = 0; i < rows.length; i++) {
          var tr = document.createElement('tr');
          var a = document.createElement('td'); a.textContent = rows[i][0];
          var b2 = document.createElement('td'); b2.textContent = rows[i][1];
          tr.appendChild(a); tr.appendChild(b2); t.appendChild(tr);
        }
        box.appendChild(t);
        host.appendChild(box);
      } catch (e) {}
    }
  } catch (e) {}
}

/* ---------------- Bull Run: 3 straight up-months -> 12-month +10% riff ---------------- */
var BULL_MONTHS = 12;
var BULL_BONUS = 0.10;
function resetBullRun(reason) {
  try {
    bull.active = false; bull.monthsLeft = 0; bull.announced = false;
    bull.streak = 0; bull.lastNw = null; bull.lastMonth = readMonth();
    persistBull();
    hideBullBanner();
  } catch (e) {}
}
function noteMonthForStreak() {
  try {
    var g = gameStateRef();
    if (!g || !g.profile) return;
    var m = readMonth();
    if (!(m > 0)) return;
    if (bull.lastMonth === m) return; /* same month: nothing to score */
    var nw = readNetWorth();
    try {
      if (bull.lastNw !== null && bull.lastMonth === m - 1) {
        if (nw > bull.lastNw) bull.streak = (Number(bull.streak) || 0) + 1;
        else bull.streak = 0;
      } else if (bull.lastMonth !== m - 1) {
        bull.streak = 0; /* month jump (new run?): restart the count */
      }
    } catch (e) {}
    bull.lastNw = nw;
    bull.lastMonth = m;
    persistBull();
    try { maybeTriggerBullRun(); } catch (e) {}
  } catch (e) {}
}
function maybeTriggerBullRun() {
  try {
    var g = gameStateRef();
    if (!g || !g.profile) return;
    if (bull.active) return;
    if (bull.announced) return; /* one anthem per run (guarded) */
    if (!((Number(bull.streak) || 0) >= 3)) return;
    bull.active = true;
    bull.monthsLeft = BULL_MONTHS;
    bull.announced = true;
    persistBull();
    try {
      if (typeof logEvent === 'function') logEvent('Bull Run', 'Three straight up-months! A +10% income riff kicks in for the next ' + BULL_MONTHS + ' months.', 'info');
    } catch (e) {}
    try { showBullBanner(bull.monthsLeft); } catch (e) {}
    try { musicToast('📈 Bull Run! +10% income riff for ' + BULL_MONTHS + ' months.'); } catch (e) {}
    try { paydayChime(); } catch (e) {}
    try { updateReportLine(); } catch (e) {}
  } catch (e) {}
}
function tickBullRiff() {
  try {
    var g = gameStateRef();
    if (!g || !g.profile) return;
    if (!bull.active) return;
    if (!((Number(bull.monthsLeft) || 0) > 0)) { bull.active = false; persistBull(); return; }
    var salary = readSalary();
    var grant = Math.round(salary * BULL_BONUS);
    if (grant > 0) {
      try {
        g.cash = (Number(g.cash) || 0) + grant;
        if (typeof logEvent === 'function') logEvent('Bull Run', 'Rally riff pays +' + fmt(grant) + ' (' + bull.monthsLeft + ' mo left).', 'info');
      } catch (e) {}
    }
    bull.monthsLeft = (Number(bull.monthsLeft) || 0) - 1;
    if (bull.monthsLeft <= 0) {
      bull.active = false; bull.monthsLeft = 0;
      try { if (typeof logEvent === 'function') logEvent('Bull Run', 'The riff fades out. Rally over — gains are yours to keep.', 'info'); } catch (e) {}
      try { hideBullBanner(); } catch (e) {}
    } else {
      try { showBullBanner(bull.monthsLeft); } catch (e) {}
    }
    persistBull();
    try { updateReportLine(); } catch (e) {}
  } catch (e) {}
}
function pollMusic() {
  try {
    var g = gameStateRef();
    if (!g || !g.profile) return;
    try { noteMonthForStreak(); } catch (e) {}
    try {
      if (typeof document !== 'undefined' && !document.hidden) applyDuck();
    } catch (e) {}
  } catch (e) {}
}

/* ---------------- global hooks (wrap, never replace) ---------------- */
function wrapMusicGlobal(name, makeWrapper) {
  try {
    var orig = null;
    try { if (typeof window[name] === 'function') orig = window[name]; } catch (e) {}
    if (typeof orig !== 'function' || orig._ffMusicWrapped) return false;
    var w = null;
    try { w = makeWrapper(orig); } catch (e) { return false; }
    if (typeof w !== 'function') return false;
    w._ffMusicWrapped = true;
    try { window[name] = w; } catch (e) { return false; }
    return true;
  } catch (e) { return false; }
}
var lastWinVisible = false;
function winVisibleNow() {
  try {
    var w = $('win-screen');
    return !!(w && w.style && w.style.display === 'flex');
  } catch (e) { return false; }
}
function installMusicWrappers() {
  try {
    safe(function () {
      wrapMusicGlobal('selectProfile', function (orig) {
        return function (profile) {
          try {
            var r = orig.apply(this, arguments);
            try { resetBullRun('new-run'); } catch (e) {}
            try {
              var g = gameStateRef();
              if (g) { bull.lastNw = readNetWorth(); bull.lastMonth = readMonth(); persistBull(); }
            } catch (e) {}
            try { updateReportLine(); } catch (e) {}
            return r;
          } catch (e) { try { return orig.apply(this, arguments); } catch (e2) {} }
        };
      });
    });
    safe(function () {
      wrapMusicGlobal('advanceMonth', function (orig) {
        return function () {
          var cashBefore = 0, nwBefore = 0;
          try { var g0 = gameStateRef(); if (g0) { cashBefore = Number(g0.cash) || 0; } } catch (e) {}
          try { nwBefore = readNetWorth(); } catch (e) {}
          var out = orig.apply(this, arguments);
          try {
            var g = gameStateRef();
            if (g && g.profile) {
              var nwAfter = readNetWorth();
              var cashAfter = Number(g.cash) || 0;
              try { if (cashAfter > cashBefore) paydayChime(); } catch (e) {}
              try { if (nwAfter < nwBefore * 0.95 && nwBefore !== 0) dipThud(); } catch (e) {}
              try { tickBullRiff(); } catch (e) {}
              try { noteMonthForStreak(); } catch (e) {}
              try { updateReportLine(); } catch (e) {}
            }
          } catch (e) {}
          return out;
        };
      });
    });
    safe(function () {
      wrapMusicGlobal('checkGameConditions', function (orig) {
        return function (fiNumber) {
          try {
            var wasWin = winVisibleNow();
            var out = orig.apply(this, arguments);
            try {
              var nowWin = winVisibleNow();
              if (nowWin && !wasWin) {
                try { fiFanfare(); } catch (e) {}
                try { if (bull.active) { bull.active = false; bull.monthsLeft = 0; persistBull(); hideBullBanner(); } } catch (e) {}
              }
              updateReportLine();
            } catch (e) {}
            return out;
          } catch (e) { try { return orig.apply(this, arguments); } catch (e2) {} }
        };
      });
    });
    safe(function () {
      wrapMusicGlobal('logEvent', function (orig) {
        return function (sender, message, type) {
          try {
            var out = orig.apply(this, arguments);
            try {
              var m = String(message || '');
              if (/payday|paycheck|salary|bonus|promotion|windfall|bull run/i.test(m)) paydayChime();
              else if (/bear|recession|crash|dip|plunge|inflation spike/i.test(m)) dipThud();
            } catch (e) {}
            return out;
          } catch (e) { try { return orig.apply(this, arguments); } catch (e2) {} }
        };
      });
    });
    safe(function () {
      wrapMusicGlobal('drawNetWorthChart', function (orig) {
        return function () {
          try {
            /* Hidden-duck the chart redraw while tabbed away: skip the paint,
             * the data is untouched and the next visible tick redraws. */
            if (typeof document !== 'undefined' && document.hidden) return;
            return orig.apply(this, arguments);
          } catch (e) { try { return orig.apply(this, arguments); } catch (e2) {} }
        };
      });
    });
    safe(function () {
      wrapMusicGlobal('calculateNetWorth', function (orig) {
        return function () {
          try { return orig.apply(this, arguments); } catch (e) { try { return orig.apply(this, arguments); } catch (e2) {} }
        };
      });
    });
  } catch (e) {}
}

/* ---------------- boot ---------------- */
var musicBooted = false;
function bootMusic() {
  try {
    if (musicBooted) return;
    musicBooted = true;
    safe(injectMusicCSS);
    safe(buildToggleBar);
    safe(armGestureStart);
    safe(installMusicWrappers);
    try {
      var g = gameStateRef();
      if (g && g.profile) { bull.lastNw = readNetWorth(); bull.lastMonth = readMonth(); persistBull(); }
    } catch (e) {}
    try {
      setInterval(function () { try { pollMusic(); } catch (e) {} }, 700);
    } catch (e) {}
    try {
      document.addEventListener('keydown', function (e) {
        try {
          var t = e.target;
          if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
          if (e.key === 'm' || e.key === 'M') toggleMusic();
        } catch (err) {}
      });
    } catch (e) {}
    try { setTimeout(function () { try { refreshToggle(); updateReportLine(); } catch (e) {} }, 1500); } catch (e) {}
  } catch (e) {}
}

try {
  var api = null;
  try {
    api = {
      toggle: function (f) { try { return toggleMusic(f); } catch (e) { return settings.musicOn; } },
      quack: function () { try { ensureCtx(); duckQuack(); } catch (e) {} },
      bullRun: function () { try { return { active: !!bull.active, monthsLeft: Number(bull.monthsLeft) || 0, streak: Number(bull.streak) || 0 }; } catch (e) { return {}; } },
      brightness: function () { try { return brightness(); } catch (e) { return 0; } },
      version: 'music-1'
    };
  } catch (e) { api = { version: 'music-1' }; }
  try { window.__financialFreedomMusic = api; } catch (e) {}
} catch (e) {}

try {
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootMusic);
    else bootMusic();
    try { setTimeout(function () { try { installMusicWrappers(); refreshToggle(); } catch (e) {} }, 2600); } catch (e) {}
  }
} catch (e) {}

})();




