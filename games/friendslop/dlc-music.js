/* FriendSlop DLC Music: adaptive WebAudio + Fever Time. Loads AFTER dlc-systems.js.
 * Guarded, call-through, silent bail. Storage: friendslop-music-*.
 * Namespace: window.__friendSlopMusic. */
(function () {
'use strict';
try {

/* ---------- helpers ---------- */
function musicNum(v, d) {
  try {
    var n = Number(v);
    return (isFinite(n) ? n : d);
  } catch (e) { return d; }
}
function musicClamp(v, lo, hi) {
  try {
    v = musicNum(v, lo);
    if (v < lo) return lo;
    if (v > hi) return hi;
    return v;
  } catch (e) { return lo; }
}
function musicGet(id) {
  try {
    if (typeof document === 'undefined') return null;
    return document.getElementById(id);
  } catch (e) { return null; }
}
function musicFrame() {
  try {
    var c = musicGet('friendslop-4weird-gameCanvas');
    if (c && c.parentElement) return c.parentElement;
  } catch (e) {}
  try {
    if (typeof document === 'undefined') return null;
    return document.querySelector('.friendslop-4weird-game-frame') || document.body;
  } catch (e) { return null; }
}
function musicLoadJSON(key, fallback) {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    var raw = localStorage.getItem(key);
    if (!raw) return fallback;
    var v = JSON.parse(raw);
    return (v && typeof v === 'object') ? v : fallback;
  } catch (e) { return fallback; }
}
function musicSaveJSON(key, val) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) { /* storage optional */ }
}
function musicGame() {
  try {
    if (typeof window === 'undefined') return null;
    return window.game || null;
  } catch (e) { return null; }
}
function musicProto() {
  try {
    if (typeof FriendSlop === 'function' && FriendSlop.prototype) return FriendSlop.prototype;
  } catch (e) { /* base not loaded yet */ }
  return null;
}
function musicStateOf(name) {
  try {
    if (typeof GAME_STATE !== 'undefined' && GAME_STATE && GAME_STATE[name]) return GAME_STATE[name];
  } catch (e) { /* fall through to literal map */ }
  try {
    var map = { START: 'start', PLAYING: 'playing', PAUSED: 'paused', GAME_OVER: 'game_over' };
    return map[name] || name;
  } catch (e) { return name; }
}
function musicHook(obj, name, makeWrapper) {
  try {
    if (!obj || typeof obj[name] !== 'function') return false;
    var flag = '__music_wrapped_' + name;
    try { if (obj[flag]) return true; } catch (e) {}
    var orig = obj[name];
    try { obj[name] = makeWrapper(orig); } catch (e) { return false; }
    try { obj[flag] = true; } catch (e) { /* marker optional */ }
    return true;
  } catch (e) { return false; }
}
/* Base has no mute UI; honor an explicit base-mute flag when present. */
function musicBaseMuted() {
  try {
    if (typeof window !== 'undefined' && window.__friendSlopBaseMuted === true) return true;
  } catch (e) {}
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem('friendslop-muted') === '1') return true;
  } catch (e) {}
  return false;
}

/* ---------- settings + namespaced state ---------- */
var MUSIC_SET_KEY = 'friendslop-music-settings';
var MUSIC = {};
try { MUSIC.settings = musicLoadJSON(MUSIC_SET_KEY, null) || {}; } catch (e) { MUSIC.settings = {}; }
try { if (typeof MUSIC.settings.music !== 'boolean') MUSIC.settings.music = true; } catch (e) {}
function musicSaveSettings() { try { musicSaveJSON(MUSIC_SET_KEY, MUSIC.settings); } catch (e) {} }

var engine = null;
try {
  engine = {
    ctx: null, master: null, musicBus: null, sfxBus: null, duckBus: null,
    noiseBuf: null, timer: null, step: 0, nextAt: 0,
    mode: 'menu', bright: 1200, wobble: 0, intensity: 0,
    ducked: false, started: false
  };
} catch (e) { engine = null; }

var fever = null;
try {
  fever = {
    catches: 0, fevers: 0, active: false, until: 0,
    lastScore: 0, banner: null, bannerTick: null
  };
} catch (e) { fever = null; }

/* ---------- adaptive WebAudio engine (zero assets) ---------- */
function musicEnsureCtx() {
  try {
    if (!engine) return null;
    if (engine.ctx) {
      try {
        if (engine.ctx.state === 'suspended') engine.ctx.resume().catch(function () {});
      } catch (e) {}
      return engine.ctx;
    }
    var AC = null;
    try {
      AC = window.AudioContext || window.webkitAudioContext;
    } catch (e) { AC = null; }
    if (!AC) return null;
    var ctx = null;
    try { ctx = new AC(); } catch (e) { return null; }
    if (!ctx) return null;
    try { engine.ctx = ctx; } catch (e) { return null; }
    try {
      engine.master = ctx.createGain();
      engine.master.gain.value = 0.0;
      engine.master.connect(ctx.destination);
    } catch (e) { return ctx; }
    try {
      engine.duckBus = ctx.createGain();
      engine.duckBus.gain.value = 1.0;
      engine.duckBus.connect(engine.master);
      engine.musicBus = ctx.createGain();
      engine.musicBus.gain.value = 0.55;
      engine.musicBus.connect(engine.duckBus);
      engine.sfxBus = ctx.createGain();
      engine.sfxBus.gain.value = 0.8;
      engine.sfxBus.connect(engine.duckBus);
    } catch (e) {}
    try {
      var len = Math.floor(ctx.sampleRate * 1);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var ch = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        try { ch[i] = Math.random() * 2 - 1; } catch (e2) {}
      }
      engine.noiseBuf = buf;
    } catch (e) { engine.noiseBuf = null; }
    try {
      if (ctx.state === 'suspended') ctx.resume().catch(function () {});
    } catch (e) {}
    return ctx;
  } catch (e) { return null; }
}
function musicMasterTarget() {
  /* Modest level; 0 when off, base-muted, or pre-gesture. */
  try {
    if (!engine) return 0;
    var on = false;
    try { on = !!MUSIC.settings.music; } catch (e) {}
    if (!on) return 0;
    if (musicBaseMuted()) return 0;
    try { if (!engine.ctx) return 0; } catch (e) { return 0; }
    try { if (engine.ctx.state !== 'running') return 0.0; } catch (e) {}
    return 0.16;
  } catch (e) { return 0; }
}
function musicApplyGains() {
  try {
    if (!engine || !engine.ctx || !engine.master) return;
    var t = musicMasterTarget();
    try {
      if (engine.ducked) t = 0.0;
      engine.master.gain.setTargetAtTime(t, engine.ctx.currentTime, 0.12);
    } catch (e) {}
  } catch (e) {}
}
/* Slop-pop: C - G - Am - F. */
var MUSIC_CHORDS = null;
try {
  MUSIC_CHORDS = [
    [130.81, 164.81, 196.00],
    [98.00, 146.83, 196.00],
    [110.00, 130.81, 164.81],
    [87.31, 130.81, 174.61]
  ];
} catch (e) { MUSIC_CHORDS = []; }
var MUSIC_PENTA = null;
try { MUSIC_PENTA = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50]; } catch (e) { MUSIC_PENTA = []; }
function musicBpm() {
  try {
    if (fever && fever.active) return 128;
    if (engine && engine.mode === 'game') return 116;
    return 92;
  } catch (e) { return 100; }
}
function musicReadGame() {
  /* combo -> brightness, vibeMeter -> wobble. */
  try {
    if (!engine) return;
    var g = musicGame();
    if (!g) return;
    var combo = 0, vibe = 100;
    try { combo = musicClamp(g.combo, 0, 40); } catch (e) {}
    try { vibe = musicClamp(g.vibeMeter, 0, 100); } catch (e) {}
    try { engine.bright = 700 + combo * 160; } catch (e) {}
    try { engine.wobble = vibe < 45 ? musicClamp((45 - vibe) / 45, 0, 1) : 0; } catch (e) {}
    try { engine.intensity = combo >= 12 ? 2 : (combo >= 6 ? 1 : 0); } catch (e) {}
  } catch (e) {}
}
function musicPluck(freq, at, dur, kind, vol, cutoff) {
  try {
    if (!engine || !engine.ctx || !engine.musicBus) return;
    var ctx = engine.ctx;
    var osc = null, g = null, f = null;
    try { osc = ctx.createOscillator(); } catch (e) { return; }
    try { g = ctx.createGain(); } catch (e) { return; }
    try { f = ctx.createBiquadFilter(); } catch (e) { f = null; }
    try {
      osc.type = kind || 'triangle';
      osc.frequency.setValueAtTime(Math.max(20, freq), at);
      /* low vibe -> pitch wobble LFO */
      var wob = 0;
      try { wob = engine.wobble || 0; } catch (e) {}
      if (wob > 0.02) {
        try {
          var lfo = ctx.createOscillator();
          var lg = ctx.createGain();
          lfo.type = 'sine';
          lfo.frequency.value = 5 + wob * 4;
          lg.gain.value = freq * 0.02 * wob;
          lfo.connect(lg);
          lg.connect(osc.frequency);
          lfo.start(at);
          lfo.stop(at + dur + 0.05);
        } catch (e) {}
      }
    } catch (e) {}
    try {
      var v = musicClamp(vol, 0.001, 0.4);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(v, at + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    } catch (e) {}
    try {
      if (f) {
        f.type = 'lowpass';
        f.frequency.value = musicClamp(cutoff || 1400, 200, 9000);
        f.Q.value = 0.8;
        osc.connect(f);
        f.connect(g);
      } else {
        osc.connect(g);
      }
      g.connect(engine.musicBus);
    } catch (e) { return; }
    try { osc.start(at); osc.stop(at + dur + 0.05); } catch (e) {}
  } catch (e) {}
}
function musicKick(at, vol) {
  try {
    if (!engine || !engine.ctx || !engine.musicBus) return;
    var ctx = engine.ctx;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    try {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, at);
      osc.frequency.exponentialRampToValueAtTime(42, at + 0.11);
      g.gain.setValueAtTime(musicClamp(vol, 0.001, 0.5), at);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
      osc.connect(g);
      g.connect(engine.musicBus);
      osc.start(at);
      osc.stop(at + 0.2);
    } catch (e) {}
  } catch (e) {}
}
function musicHat(at, vol, open) {
  try {
    if (!engine || !engine.ctx || !engine.musicBus || !engine.noiseBuf) return;
    var ctx = engine.ctx;
    var src = ctx.createBufferSource();
    var g = ctx.createGain();
    var f = ctx.createBiquadFilter();
    try {
      src.buffer = engine.noiseBuf;
      src.playbackRate.value = 1.2;
      f.type = 'highpass';
      f.frequency.value = 6500;
      var d = open ? 0.16 : 0.045;
      var v = musicClamp(vol, 0.001, 0.3);
      g.gain.setValueAtTime(v, at);
      g.gain.exponentialRampToValueAtTime(0.0001, at + d);
      src.connect(f);
      f.connect(g);
      g.connect(engine.musicBus);
      src.start(at, Math.random() * 0.4);
      src.stop(at + d + 0.02);
    } catch (e) {}
  } catch (e) {}
}
function musicScheduleStep(step, at) {
  try {
    if (!engine) return;
    var bar16 = step % 16;
    var bar = Math.floor(step / 16);
    var chords = MUSIC_CHORDS && MUSIC_CHORDS.length ? MUSIC_CHORDS : [[262, 330, 392]];
    var chord = chords[bar % chords.length] || chords[0];
    var menu = false;
    try { menu = (engine.mode !== 'game'); } catch (e) {}
    var cut = 900;
    try { cut = menu ? 950 : musicClamp(engine.bright || 1200, 300, 8000); } catch (e) {}
    var inten = 0;
    try { inten = menu ? 0 : (engine.intensity || 0); } catch (e) {}
    /* kick */
    try {
      if (menu) {
        if (bar16 === 0 || bar16 === 8) musicKick(at, 0.20);
      } else {
        if (bar16 % 4 === 0) musicKick(at, 0.30);
        if (fever && fever.active && bar16 % 4 === 2) musicKick(at, 0.18);
      }
    } catch (e) {}
    /* hats */
    try {
      if (bar16 % 2 === 0) musicHat(at, menu ? 0.05 : 0.09, false);
      if (inten >= 2 && bar16 % 2 === 1) musicHat(at, 0.05, false);
      if (bar16 === 14 && !menu) musicHat(at, 0.10, true);
    } catch (e) {}
    /* bass */
    try {
      if (bar16 % 2 === 0) {
        var root = (chord && chord[0]) || 130.81;
        if (bar16 === 10) root = (chord && chord[2]) || root;
        musicPluck(root, at, 0.22, 'triangle', menu ? 0.10 : 0.16, cut * 0.5);
        if (inten >= 1 && bar16 % 4 === 2) {
          musicPluck(root * 2, at + 0.02, 0.14, 'sine', 0.07, cut * 0.6);
        }
      }
    } catch (e) {}
    /* lead */
    try {
      var playLead = menu ? (bar16 === 0 || bar16 === 4 || bar16 === 8 || bar16 === 12)
        : (inten >= 2 ? (bar16 % 2 === 0) : (bar16 % 4 === 2 || bar16 === 12));
      if (playLead && MUSIC_PENTA && MUSIC_PENTA.length) {
        var idx = (bar * 3 + bar16 + (inten * 2)) % MUSIC_PENTA.length;
        if (idx < 0) idx += MUSIC_PENTA.length;
        var n = MUSIC_PENTA[idx] || 659.25;
        musicPluck(n, at, menu ? 0.3 : 0.22, menu ? 'sine' : 'square', menu ? 0.05 : 0.06, cut);
        if (inten >= 2 && bar16 === 12) {
          musicPluck(n * 2, at + 0.03, 0.18, 'sine', 0.045, cut);
        }
      }
      /* bar-start stab */
      if (bar16 === 0 && chord) {
        for (var i = 0; i < chord.length; i++) {
          try { musicPluck(chord[i] * 2, at, 0.5, 'triangle', 0.035, cut * 0.8); } catch (e2) {}
        }
      }
    } catch (e) {}
  } catch (e) {}
}
function musicTick() {
  try {
    if (!engine || !engine.ctx) return;
    var ctx = engine.ctx;
    try { if (ctx.state !== 'running') return; } catch (e) { return; }
    try { if (!MUSIC.settings.music) return; } catch (e) { return; }
    try { if (musicBaseMuted()) return; } catch (e) {}
    try { musicReadGame(); } catch (e) {}
    var ahead = 0.32;
    try {
      if (!engine.nextAt || engine.nextAt < ctx.currentTime - 0.5) {
        engine.nextAt = ctx.currentTime + 0.06;
      }
      var spb = 60 / musicBpm() / 4;
      var guard = 0;
      while (engine.nextAt < ctx.currentTime + ahead && guard < 16) {
        guard++;
        try { musicScheduleStep(engine.step, engine.nextAt); } catch (e) {}
        try { engine.step = (engine.step + 1) % 256; } catch (e2) {}
        engine.nextAt += spb;
      }
    } catch (e) {}
    try { musicApplyGains(); } catch (e) {}
  } catch (e) {}
}
function musicStartScheduler() {
  try {
    if (!engine) return;
    if (!musicEnsureCtx()) return;
    try {
      if (engine.timer) return;
    } catch (e) {}
    try {
      engine.step = 0;
      engine.nextAt = 0;
      engine.started = true;
      engine.timer = setInterval(function () {
        try { musicTick(); } catch (e) {}
      }, 110);
    } catch (e) {}
    try { musicApplyGains(); } catch (e) {}
  } catch (e) {}
}
function musicSetMode(m) {
  try {
    if (!engine) return;
    var want = (m === 'game') ? 'game' : 'menu';
    try { if (engine.mode !== want) engine.step = 0; } catch (e) {}
    try { engine.mode = want; } catch (e) {}
  } catch (e) {}
}
/* ---------- one-shot SFX (own bus only) ---------- */
function musicAudible() {
  try {
    if (!engine || !engine.ctx) return false;
    if (!MUSIC.settings.music) return false;
    if (musicBaseMuted()) return false;
    if (engine.ctx.state !== 'running') return false;
    return true;
  } catch (e) { return false; }
}
function musicBlip(combo) {
  /* catch blip climbs the pentatonic with combo */
  try {
    if (!musicAudible()) return;
    var ctx = engine.ctx;
    var scale = MUSIC_PENTA && MUSIC_PENTA.length ? MUSIC_PENTA : [660];
    var c = musicClamp(Math.floor(musicNum(combo, 0)), 0, 60);
    var n = scale[c % scale.length] || 660;
    var at = 0;
    try { at = ctx.currentTime; } catch (e) { return; }
    var osc = null, g = null;
    try { osc = ctx.createOscillator(); } catch (e) { return; }
    try { g = ctx.createGain(); } catch (e) { return; }
    try {
      osc.type = c >= 12 ? 'square' : 'sine';
      osc.frequency.setValueAtTime(n, at);
      var v = c >= 12 ? 0.10 : 0.14;
      g.gain.setValueAtTime(v, at);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.14);
      osc.connect(g);
      g.connect(engine.sfxBus);
      osc.start(at);
      osc.stop(at + 0.16);
    } catch (e) {}
    /* hot-combo sparkle */
    try {
      if (c >= 8) {
        var o2 = ctx.createOscillator();
        var g2 = ctx.createGain();
        o2.type = 'sine';
        o2.frequency.setValueAtTime(n * 2, at + 0.04);
        g2.gain.setValueAtTime(0.06, at + 0.04);
        g2.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
        o2.connect(g2);
        g2.connect(engine.sfxBus);
        o2.start(at + 0.04);
        o2.stop(at + 0.2);
      }
    } catch (e) {}
  } catch (e) {}
}
function musicZap() {
  /* YEET zap */
  try {
    if (!musicAudible()) return;
    var ctx = engine.ctx;
    var at = 0;
    try { at = ctx.currentTime; } catch (e) { return; }
    try {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(920, at);
      osc.frequency.exponentialRampToValueAtTime(110, at + 0.24);
      g.gain.setValueAtTime(0.13, at);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.26);
      osc.connect(g);
      g.connect(engine.sfxBus);
      osc.start(at);
      osc.stop(at + 0.28);
    } catch (e) {}
    try {
      if (engine.noiseBuf) {
        var src = ctx.createBufferSource();
        var ng = ctx.createGain();
        var nf = ctx.createBiquadFilter();
        src.buffer = engine.noiseBuf;
        nf.type = 'bandpass';
        nf.frequency.value = 2400;
        nf.Q.value = 1.2;
        ng.gain.setValueAtTime(0.08, at);
        ng.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
        src.connect(nf);
        nf.connect(ng);
        ng.connect(engine.sfxBus);
        src.start(at, Math.random() * 0.5);
        src.stop(at + 0.2);
      }
    } catch (e) {}
  } catch (e) {}
}
function musicSting() {
  /* game-over sting */
  try {
    if (!musicAudible()) return;
    var ctx = engine.ctx;
    var notes = [392.00, 311.13, 261.63];
    var at0 = 0;
    try { at0 = ctx.currentTime; } catch (e) { return; }
    for (var i = 0; i < notes.length; i++) {
      (function (idx) {
        try {
          var at = at0 + idx * 0.22;
          var osc = ctx.createOscillator();
          var g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(notes[idx], at);
          g.gain.setValueAtTime(0.0001, at);
          g.gain.exponentialRampToValueAtTime(0.16, at + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0001, at + 0.34);
          osc.connect(g);
          g.connect(engine.sfxBus);
          osc.start(at);
          osc.stop(at + 0.38);
        } catch (e) {}
      })(i);
    }
    try {
      var o = ctx.createOscillator();
      var gg = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(120, at0 + 0.6);
      o.frequency.exponentialRampToValueAtTime(38, at0 + 0.95);
      gg.gain.setValueAtTime(0.16, at0 + 0.6);
      gg.gain.exponentialRampToValueAtTime(0.0001, at0 + 1.0);
      o.connect(gg);
      gg.connect(engine.sfxBus);
      o.start(at0 + 0.6);
      o.stop(at0 + 1.05);
    } catch (e) {}
  } catch (e) {}
}
function musicGestureUnlock() {
  /* gesture unlock for autoplay policy */
  try {
    try { musicEnsureCtx(); } catch (e) {}
    try { musicStartScheduler(); } catch (e) {}
    try { musicApplyGains(); } catch (e) {}
  } catch (e) {}
}
function musicInstallGesture() {
  try {
    if (typeof window === 'undefined') return;
    try {
      window.addEventListener('pointerdown', musicGestureUnlock, { once: true });
    } catch (e) {
      try { window.addEventListener('pointerdown', musicGestureUnlock); } catch (e2) {}
    }
    try {
      window.addEventListener('keydown', musicGestureUnlock, { once: true });
    } catch (e) {
      try { window.addEventListener('keydown', musicGestureUnlock); } catch (e2) {}
    }
    try {
      window.addEventListener('touchend', musicGestureUnlock, { once: true });
    } catch (e) {}
  } catch (e) {}
}

/* ---------- base hooks (call-through) ---------- */
function musicIsCatchEmoji(emoji) {
  try {
    return emoji === '✨' || emoji === '🎉';
  } catch (e) { return false; }
}
function musicInstallHooks() {
  try {
    var p = musicProto();
    if (!p) return false;
    try {
      musicHook(p, 'start', function (orig) {
        return function (coop) {
          var r;
          try { r = orig.apply(this, arguments); } catch (e) { r = undefined; }
          try { musicEnsureCtx(); } catch (e) {}
          try { musicStartScheduler(); } catch (e) {}
          try { musicSetMode('game'); } catch (e) {}
          try { musicFeverReset(this); } catch (e) {}
          try { musicSyncToggle(); } catch (e) {}
          return r;
        };
      });
    } catch (e) {}
    try {
      musicHook(p, 'restart', function (orig) {
        return function () {
          var r;
          try { r = orig.apply(this, arguments); } catch (e) { r = undefined; }
          try { musicEnsureCtx(); } catch (e) {}
          try { musicStartScheduler(); } catch (e) {}
          try { musicSetMode('game'); } catch (e) {}
          try { musicFeverReset(this); } catch (e) {}
          try { musicSyncToggle(); } catch (e) {}
          return r;
        };
      });
    } catch (e) {}
    try {
      musicHook(p, 'gameOver', function (orig) {
        return function () {
          var r;
          try { r = orig.apply(this, arguments); } catch (e) { r = undefined; }
          try { musicSting(); } catch (e) {}
          try { musicSetMode('menu'); } catch (e) {}
          try { musicFeverEnd(true); } catch (e) {}
          try { musicAppendReport(this); } catch (e) {}
          return r;
        };
      });
    } catch (e) {}
    /* hidden duck via draw wrapper */
    try {
      musicHook(p, 'draw', function (orig) {
        return function () {
          try {
            var hidden = false;
            try { hidden = !!(typeof document !== 'undefined' && document.hidden); } catch (e) {}
            if (engine) {
              try {
                if (engine.ducked !== hidden) {
                  engine.ducked = hidden;
                  musicApplyGains();
                }
              } catch (e) {}
            }
          } catch (e) {}
          try { return orig.apply(this, arguments); } catch (e) { return undefined; }
        };
      });
    } catch (e) {}
    try {
      musicHook(p, 'createParticles', function (orig) {
        return function (x, y, emoji) {
          var r;
          try { r = orig.apply(this, arguments); } catch (e) { r = undefined; }
          try {
            if (musicIsCatchEmoji(emoji)) {
              var combo = 0;
              try { combo = this ? musicNum(this.combo, 0) : 0; } catch (e) {}
              try { musicBlip(combo); } catch (e) {}
              try { musicFeverCatch(); } catch (e) {}
            }
          } catch (e) {}
          return r;
        };
      });
    } catch (e) {}
    try {
      musicHook(p, 'pressYeet', function (orig) {
        return function () {
          var r;
          try { r = orig.apply(this, arguments); } catch (e) { r = undefined; }
          try { musicZap(); } catch (e) {}
          return r;
        };
      });
    } catch (e) {}
    return true;
  } catch (e) { return false; }
}
/* ---------- Fever Time: every 25th catch -> 8s of double score ---------- */
function musicFeverPlaying() {
  try {
    var g = musicGame();
    if (!g) return false;
    var st = null;
    try { st = g.state; } catch (e) { return false; }
    return st === musicStateOf('PLAYING');
  } catch (e) { return false; }
}
function musicFeverScore() {
  try {
    var g = musicGame();
    if (!g) return 0;
    var s = Math.floor(musicNum(g.score, 0));
    return isFinite(s) ? s : 0;
  } catch (e) { return 0; }
}
function musicFeverReset(g) {
  try {
    if (!fever) return;
    try { fever.catches = 0; } catch (e) {}
    try { fever.active = false; } catch (e) {}
    try { fever.until = 0; } catch (e) {}
    try { musicFeverHideBanner(); } catch (e) {}
    try { fever.lastScore = musicFeverScore(); } catch (e) {}
  } catch (e) {}
}
function musicFeverCatch() {
  /* from the createParticles wrapper on scoring events */
  try {
    if (!fever) return;
    if (!musicFeverPlaying()) return;
    try { fever.catches = musicNum(fever.catches, 0) + 1; } catch (e) { return; }
    try { fever.lastScore = musicFeverScore(); } catch (e) {}
    var n = 0;
    try { n = Math.floor(musicNum(fever.catches, 0)); } catch (e) { return; }
    if (n <= 0 || n % 25 !== 0) return;
    try {
      if (fever.active) return; /* no stacking */
    } catch (e) { return; }
    try { musicFeverStart(); } catch (e) {}
  } catch (e) {}
}
function musicFeverStart() {
  try {
    if (!fever) return;
    if (!musicFeverPlaying()) return;
    var now = 0;
    try { now = Date.now(); } catch (e) { return; }
    try { fever.active = true; } catch (e) {}
    try { fever.until = now + 8000; } catch (e) {}
    try { fever.fevers = musicNum(fever.fevers, 0) + 1; } catch (e) {}
    try { fever.lastScore = musicFeverScore(); } catch (e) {}
    try { musicFeverShowBanner(); } catch (e) {}
    try { musicBlip(20); } catch (e) {}
    try { musicSetMode('game'); } catch (e) {}
  } catch (e) {}
}
function musicFeverEnd(silent) {
  try {
    if (!fever) return;
    var was = false;
    try { was = !!fever.active; } catch (e) {}
    try { fever.active = false; } catch (e) {}
    try { fever.until = 0; } catch (e) {}
    try { fever.lastScore = musicFeverScore(); } catch (e) {}
    try { musicFeverHideBanner(); } catch (e) {}
  } catch (e) {}
}
function musicFeverPoll() {
  /* score-delta doubling: match what the base game awarded since last tick */
  try {
    if (!fever) return;
    if (!fever.active) {
      try { fever.lastScore = musicFeverScore(); } catch (e) {}
      return;
    }
    var now = 0;
    try { now = Date.now(); } catch (e) { return; }
    try {
      if (now >= fever.until) {
        musicFeverEnd(false);
        return;
      }
    } catch (e) {}
    if (!musicFeverPlaying()) {
      try { musicFeverEnd(true); } catch (e) {}
      return;
    }
    var cur = musicFeverScore();
    var prev = 0;
    try { prev = Math.floor(musicNum(fever.lastScore, 0)); } catch (e) {}
    try {
      if (cur > prev && isFinite(cur - prev)) {
        var delta = cur - prev;
        /* per-tick cap against runaway stacking */
        if (delta > 0 && delta <= 2000) {
          var g = musicGame();
          if (g) {
            try { g.score = musicNum(g.score, 0) + delta; } catch (e) {}
            try { cur = musicFeverScore(); } catch (e2) {}
          }
        }
      }
    } catch (e) {}
    try { fever.lastScore = cur; } catch (e) {}
    try { musicFeverPaintBanner(now); } catch (e) {}
  } catch (e) {}
}
function musicFeverShowBanner() {
  try {
    if (typeof document === 'undefined') return;
    try { musicFeverHideBanner(); } catch (e) {}
    var f = musicFrame();
    if (!f) return;
    var b = document.createElement('div');
    b.id = 'friendslop-music-fever-banner';
    try {
      b.style.cssText = 'position:absolute;top:12px;left:50%;transform:translateX(-50%);' +
        'z-index:64;padding:8px 18px;border-radius:9999px;color:#1a0b00;' +
        'background:linear-gradient(135deg,#ffd166,#ff6b35);border:2px solid #fff;' +
        'font:800 14px system-ui;letter-spacing:.04em;pointer-events:none;' +
        'box-shadow:0 0 24px rgba(255,150,40,.8);white-space:nowrap;';
    } catch (e) {}
    try { b.textContent = '🔥 FEVER TIME x2 — 8.0s'; } catch (e) {}
    try { f.appendChild(b); } catch (e) { return; }
    try { fever.banner = b; } catch (e) {}
  } catch (e) {}
}
function musicFeverPaintBanner(now) {
  try {
    var b = null;
    try { b = fever ? fever.banner : null; } catch (e) {}
    if (!b) {
      try { musicFeverShowBanner(); } catch (e) {}
      try { b = fever ? fever.banner : null; } catch (e) {}
    }
    if (!b || !b.isConnected) return;
    var ms = 0;
    try { ms = Math.max(0, (fever.until || 0) - (now || Date.now())); } catch (e) {}
    try { b.textContent = '🔥 FEVER TIME x2 — ' + (ms / 1000).toFixed(1) + 's'; } catch (e) {}
  } catch (e) {}
}
function musicFeverHideBanner() {
  try {
    var b = null;
    try { b = fever ? fever.banner : null; } catch (e) {}
    try { fever.banner = null; } catch (e) {}
    try {
      if (b && b.parentNode) b.parentNode.removeChild(b);
    } catch (e) {}
    try {
      var stale = musicGet('friendslop-music-fever-banner');
      if (stale && stale !== b && stale.parentNode) stale.parentNode.removeChild(stale);
    } catch (e) {}
  } catch (e) {}
}
/* ---------- music toggle + report line ---------- */
function musicToggleLabel() {
  try {
    var on = !!MUSIC.settings.music;
    return on ? '♪ Music: ON' : '♪ Music: OFF';
  } catch (e) { return '♪ Music'; }
}
function musicFlip() {
  try {
    MUSIC.settings.music = !MUSIC.settings.music;
    musicSaveSettings();
  } catch (e) {}
  try { musicEnsureCtx(); } catch (e) {}
  try { musicApplyGains(); } catch (e) {}
  try { musicSyncToggle(); } catch (e) {}
}
function musicSyncToggle() {
  try {
    var b = musicGet('friendslop-music-toggle');
    if (!b) return;
    try { b.textContent = musicToggleLabel(); } catch (e) {}
    try {
      var on = !!MUSIC.settings.music;
      b.style.opacity = on ? '1' : '0.62';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    } catch (e) {}
  } catch (e) {}
}
function musicInstallToggle() {
  try {
    if (typeof document === 'undefined') return;
    if (musicGet('friendslop-music-toggle')) {
      try { musicSyncToggle(); } catch (e) {}
      return;
    }
    var f = musicFrame();
    if (!f) return;
    var b = document.createElement('button');
    b.id = 'friendslop-music-toggle';
    b.type = 'button';
    try {
      b.textContent = musicToggleLabel();
      b.setAttribute('aria-label', 'Toggle FriendSlop music DLC');
      b.setAttribute('aria-pressed', MUSIC.settings.music ? 'true' : 'false');
      /* bottom-right: dlc-systems.js owns top-right (gear), base owns the rest */
      b.style.cssText = 'position:absolute;bottom:10px;right:10px;z-index:63;' +
        'padding:6px 12px;border:1px solid #a78bfa;border-radius:8px;color:#fff;' +
        'background:rgba(24,16,48,.92);font:700 12px system-ui;cursor:pointer;';
      b.addEventListener('click', function (ev) {
        try { if (ev) ev.stopPropagation(); } catch (e) {}
        try { musicGestureUnlock(); } catch (e) {}
        try { musicFlip(); } catch (e) {}
      });
    } catch (e) {}
    try { f.appendChild(b); } catch (e) {}
  } catch (e) {}
}
function musicInstallToggleKey() {
  try {
    if (typeof document === 'undefined') return;
    document.addEventListener('keydown', function (e) {
      try {
        if (!e) return;
        var t = e.target;
        if (t && t.matches && t.matches('input, textarea, select, [contenteditable="true"]')) return;
        if (e.key === 'm' || e.key === 'M') {
          try { musicGestureUnlock(); } catch (err) {}
          try { musicFlip(); } catch (err) {}
        }
      } catch (err) {}
    });
  } catch (e) {}
}
function musicAppendReport(g) {
  /* own game-over line; never touches friendslop-dlc-report */
  try {
    if (typeof document === 'undefined') return;
    var stateOK = false;
    try { stateOK = g && g.state === musicStateOf('GAME_OVER'); } catch (e) {}
    if (!stateOK) return; /* revived by Second Serving: no report yet */
    var screen = musicGet('friendslop-4weird-game-over-screen');
    if (!screen) return;
    try {
      var old = musicGet('friendslop-music-report-line');
      if (old && old.parentNode) old.parentNode.removeChild(old);
    } catch (e) {}
    var box = document.createElement('div');
    box.id = 'friendslop-music-report-line';
    try {
      box.style.cssText = 'margin-top:10px;max-width:420px;background:rgba(24,16,48,.92);' +
        'border:1px solid #a78bfa;border-radius:10px;padding:8px 14px;color:#e9e4ff;' +
        'font:500 12px/1.6 system-ui;text-align:left;';
    } catch (e) {}
    var catches = 0, fevers = 0;
    try { catches = fever ? Math.floor(musicNum(fever.catches, 0)) : 0; } catch (e) {}
    try { fevers = fever ? Math.floor(musicNum(fever.fevers, 0)) : 0; } catch (e) {}
    var html = '';
    try {
      html += '<b style="color:#fff;">🎵 Music DLC</b> — ' + musicToggleLabel() + ' (M)';
      html += '<br>Catches: <b>' + catches + '</b> · Fever Time x2: <b>' + fevers + '</b> this run';
    } catch (e) { html = '🎵 Music DLC'; }
    try { box.innerHTML = html; } catch (e) { return; }
    try { screen.appendChild(box); } catch (e) {
      try {
        var inner = screen.querySelector('.friendslop-4weird-overlay-content');
        if (inner) inner.appendChild(box);
      } catch (e2) {}
    }
  } catch (e) {}
}

/* ---------- poll + boot ---------- */
function musicPollOnce() {
  try { musicFeverPoll(); } catch (e) {}
  try {
    var g = musicGame();
    if (g && engine) {
      var want = 'menu';
      try { want = (g.state === musicStateOf('PLAYING')) ? 'game' : 'menu'; } catch (e) {}
      try { musicSetMode(want); } catch (e2) {}
    }
  } catch (e) {}
  try {
    if (fever && fever.active) musicFeverPaintBanner(0);
  } catch (e) {}
}
function musicStartPolling() {
  try {
    if (typeof setInterval === 'undefined') return;
    setInterval(function () {
      try { musicPollOnce(); } catch (e) {}
    }, 300);
  } catch (e) {}
}
function musicBootDom() {
  try { musicInstallToggle(); } catch (e) {}
  try { musicSyncToggle(); } catch (e) {}
}
function musicBoot(retries) {
  try {
    var left = (typeof retries === 'number') ? retries : 20;
    var ok = false;
    try { ok = musicInstallHooks(); } catch (e) { ok = false; }
    if (!ok) {
      /* base script slow / deferred: retry briefly, then give up silently */
      if (left > 0) {
        try {
          setTimeout(function () {
            try { musicBoot(left - 1); } catch (e) {}
          }, 250);
        } catch (e) {}
      }
      return;
    }
    try { musicInstallGesture(); } catch (e) {}
    try { musicInstallToggleKey(); } catch (e) {}
    try { musicStartPolling(); } catch (e) {}
    try {
      var ready = false;
      try { ready = (typeof document !== 'undefined' && document.readyState !== 'loading'); } catch (e) {}
      if (ready) {
        musicBootDom();
      } else if (typeof document !== 'undefined' && document.addEventListener) {
        document.addEventListener('DOMContentLoaded', musicBootDom);
        if (typeof window !== 'undefined' && window.addEventListener) {
          window.addEventListener('load', musicBootDom);
        }
      }
    } catch (e) {}
    try { musicSetMode('menu'); } catch (e) {}
    /* collision-free handle */
    try {
      if (typeof window !== 'undefined' && !window.__friendSlopMusic) {
        window.__friendSlopMusic = {
          toggle: function () { try { musicFlip(); } catch (e) {} },
          enabled: function () { try { return !!MUSIC.settings.music; } catch (e) { return false; } },
          fever: function () {
            try {
              return {
                catches: fever ? Math.floor(musicNum(fever.catches, 0)) : 0,
                fevers: fever ? Math.floor(musicNum(fever.fevers, 0)) : 0,
                active: fever ? !!fever.active : false
              };
            } catch (e) { return null; }
          },
          mode: function () { try { return engine ? engine.mode : 'menu'; } catch (e) { return 'menu'; } }
        };
      }
    } catch (e) {}
  } catch (e) {}
}
try { musicBoot(20); } catch (e) {}

} catch (e) { try { if (typeof console !== 'undefined') console.warn('dlc-music disabled', e); } catch (_) {} }
})();
