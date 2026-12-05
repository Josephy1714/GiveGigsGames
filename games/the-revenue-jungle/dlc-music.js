/* dlc-music.js - Revenue Jungle music + Canopy Rhythm module. IIFE, strict, guarded; loads AFTER dlc-systems.js. */
(function () {
  'use strict';

  /* Storage keys: revenuejungle-music-* (v1 uses the-revenue-jungle-dlc-). */
  var NS = 'revenuejungle-music-';
  var K_MUTED = NS + 'muted';
  var K_STATS = NS + 'stats';
  var K_RHYTHM = NS + 'rhythm';
  var VER = '1.0.0';

  /* DOM ids: rjmusic-* only (v1 owns dlc-*, base owns game/combo/feed/mute ids). */
  var ID_CSS = 'rjmusic-css';
  var ID_TOGGLE = 'rjmusic-toggle';
  var ID_REPORT = 'rjmusic-report';
  var ID_TOASTS = 'rjmusic-toasts';

  function safe(fn) {
    try { if (typeof fn === 'function') { fn(); } } catch (_e) { /* silent bail: never break base game */ }
  }

  function $(id) {
    try { return document.getElementById(id) || null; } catch (_e) { return null; }
  }

  function elText(id) {
    try {
      var el = $(id);
      if (!el) { return ''; }
      var t = el.textContent;
      return (typeof t === 'string') ? t : '';
    } catch (_e) { return ''; }
  }

  function numFromHud(id) {
    try {
      var t = elText(id).replace(/[^0-9.\-]/g, '');
      if (!t) { return 0; }
      var n = parseFloat(t);
      return isFinite(n) ? n : 0;
    } catch (_e) { return 0; }
  }

  function comboFromHud() {
    try {
      var t = elText('game-combo');
      if (!t) { return 1; }
      var m = t.match(/(\d+(?:\.\d+)?)/);
      if (!m) { return 1; }
      var n = parseFloat(m[1]);
      if (!isFinite(n) || n < 1) { return 1; }
      return Math.floor(n);
    } catch (_e) { return 1; }
  }

  function clamp(v, lo, hi) {
    try {
      v = Number(v);
      if (!isFinite(v)) { return lo; }
      if (v < lo) { return lo; }
      if (v > hi) { return hi; }
      return v;
    } catch (_e) { return lo; }
  }

  function readStore(key, fallback) {
    try {
      if (typeof localStorage === 'undefined') { return fallback; }
      var raw = localStorage.getItem(key);
      if (raw === null || raw === undefined) { return fallback; }
      return JSON.parse(raw);
    } catch (_e) { return fallback; }
  }

  function writeStore(key, value) {
    try {
      if (typeof localStorage === 'undefined') { return; }
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_e) { /* quota / privacy mode: keep in memory */ }
  }

  function blankStats() {
    return {
      runsWithMusic: 0, runnerBars: 0, whooshes: 0,
      milestoneArps: 0, stings: 0, toggles: 0, rhythmBonuses: 0,
      rhythmLifetime: 0, rhythmPaid: 0, rhythmAnnounced: 0, version: VER
    };
  }

  var stats = blankStats();
  var rhythm = { lastStep: 0, runId: 0, paidThisRun: 0, announcedThisRun: 0 };
  var muted = false;

  safe(function () {
    var s = readStore(K_STATS, null);
    if (s && typeof s === 'object') {
      var b = blankStats();
      for (var k in b) {
        if (Object.prototype.hasOwnProperty.call(s, k) && typeof s[k] === 'number') { stats[k] = s[k]; }
      }
    }
    var r = readStore(K_RHYTHM, null);
    if (r && typeof r === 'object') {
      if (typeof r.lifetime === 'number') { stats.rhythmLifetime = r.lifetime; }
      if (typeof r.bonuses === 'number') { stats.rhythmBonuses = r.bonuses; }
    }
    muted = readStore(K_MUTED, false) === true;
  });

  function persistStats() { safe(function () { writeStore(K_STATS, stats); }); }
  function persistRhythm() {
    safe(function () {
      writeStore(K_RHYTHM, { lifetime: stats.rhythmLifetime, bonuses: stats.rhythmBonuses });
      persistMuted();
    });
  }
  function persistMuted() { try { writeStore(K_MUTED, muted === true); } catch (_e) {} }

  /* Adaptive WebAudio engine: zero assets, all synthesis. Modest gains throughout. */
  var AC = null, masterGain = null, musicBus = null, sfxBus = null, noiseBuf = null;
  var seqTimer = null, stepIdx = 0, nextStepTime = 0;
  var MODE = 'idle'; /* idle | menu | runner | over */
  var lastJumpScore = -1, lastArpCombo = 1, overStingAt = 0, gestureBound = false;

  var MODEST_MASTER = 0.22, MODEST_MUSIC = 0.5, MODEST_SFX = 0.6;
  var DUCK_LEVEL = 0.35, DUCK_MS = 140;

  function audioReady() {
    try { return !!(AC && masterGain && musicBus && sfxBus); } catch (_e) { return false; }
  }

  function ensureCtx() {
    try {
      if (muted) { return null; }
      if (typeof window === 'undefined') { return null; }
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) { return null; }
      if (!AC) {
        try { AC = new Ctx(); } catch (_e) { AC = null; return null; }
        try {
          masterGain = AC.createGain();
          masterGain.gain.value = MODEST_MASTER;
          masterGain.connect(AC.destination);
          musicBus = AC.createGain();
          musicBus.gain.value = MODEST_MUSIC;
          musicBus.connect(masterGain);
          sfxBus = AC.createGain();
          sfxBus.gain.value = MODEST_SFX;
          sfxBus.connect(masterGain);
        } catch (_e) { AC = null; return null; }
      }
      try {
        if (AC.state === 'suspended') { AC.resume().catch(function () {}); }
      } catch (_e) {}
      return AC;
    } catch (_e) { return null; }
  }

  function getNoise() {
    try {
      if (noiseBuf) { return noiseBuf; }
      if (!AC) { return null; }
      var len = Math.floor(AC.sampleRate * 1.0);
      var buf = AC.createBuffer(1, len, AC.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) { d[i] = Math.random() * 2 - 1; }
      noiseBuf = buf;
      return noiseBuf;
    } catch (_e) { return null; }
  }

  /* Hidden duck: dip the music bus under every SFX. */
  function duckMusic() {
    try {
      if (!audioReady() || muted) { return; }
      var t = AC.currentTime;
      try { musicBus.gain.cancelScheduledValues(t); } catch (_e) {}
      try {
        musicBus.gain.setValueAtTime(Math.max(0.001, musicBus.gain.value), t);
        musicBus.gain.linearRampToValueAtTime(MODEST_MUSIC * DUCK_LEVEL, t + 0.015);
        musicBus.gain.linearRampToValueAtTime(MODEST_MUSIC, t + DUCK_MS / 1000);
      } catch (_e) {}
    } catch (_e) { /* inaudible failure is fine */ }
  }

  /* Membrane kick: sine drop 150->45Hz. */
  function voiceKick(t, vol) {
    try {
      if (!audioReady()) { return; }
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(45, t + 0.11);
      g.gain.setValueAtTime(clamp(vol, 0, 1) * 0.9, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      o.connect(g); g.connect(musicBus);
      o.start(t); o.stop(t + 0.26);
    } catch (_e) {}
  }

  /* Shaker: highpassed noise tick. */
  function voiceShaker(t, vol, hp) {
    try {
      if (!audioReady()) { return; }
      var nb = getNoise();
      if (!nb) { return; }
      var src = AC.createBufferSource();
      src.buffer = nb; src.loop = true;
      var f = AC.createBiquadFilter();
      f.type = 'highpass'; f.frequency.value = hp || 6000;
      var g = AC.createGain();
      g.gain.setValueAtTime(clamp(vol, 0, 1) * 0.35, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      src.connect(f); f.connect(g); g.connect(musicBus);
      src.start(t); try { src.stop(t + 0.09); } catch (_e) {}
    } catch (_e) {}
  }

  /* Low tom: jungle-drum body for the menu loop. */
  function voiceTom(t, freq, vol) {
    try {
      if (!audioReady()) { return; }
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.55), t + 0.16);
      g.gain.setValueAtTime(clamp(vol, 0, 1) * 0.55, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(g); g.connect(musicBus);
      o.start(t); o.stop(t + 0.32);
    } catch (_e) {}
  }

  /* Bass: short lowpassed saw blip. */
  function voiceBass(t, freq, vol) {
    try {
      if (!audioReady()) { return; }
      var o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.value = freq;
      f.type = 'lowpass'; f.frequency.value = 420;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(clamp(vol, 0, 1) * 0.34, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      o.connect(f); f.connect(g); g.connect(musicBus);
      o.start(t); o.stop(t + 0.34);
    } catch (_e) {}
  }

  /* Canopy pluck: pentatonic accent. */
  function voicePluck(t, freq, vol) {
    try {
      if (!audioReady()) { return; }
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = 'triangle';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(clamp(vol, 0, 1) * 0.26, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      o.connect(g); g.connect(musicBus);
      o.start(t); o.stop(t + 0.44);
    } catch (_e) {}
  }

  /* Warm pad: soft triangle through a lowpass, very quiet. */
  function voicePad(t, freq, dur, vol) {
    try {
      if (!audioReady()) { return; }
      var o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter();
      o.type = 'triangle'; o.frequency.value = freq;
      f.type = 'lowpass'; f.frequency.value = 900;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(clamp(vol, 0, 1) * 0.12, t + Math.min(0.6, dur * 0.3));
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(f); f.connect(g); g.connect(musicBus);
      o.start(t); o.stop(t + dur + 0.05);
    } catch (_e) {}
  }

  /* Jump whoosh: filtered noise sweep up, on the SFX bus. */
  function sfxWhoosh() {
    try {
      if (!audioReady() || muted) { return; }
      var ctx = ensureCtx();
      if (!ctx) { return; }
      var t = ctx.currentTime;
      var nb = getNoise();
      if (!nb) { return; }
      duckMusic();
      var src = ctx.createBufferSource();
      src.buffer = nb; src.loop = true;
      var f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.Q.value = 1.4;
      f.frequency.setValueAtTime(420, t);
      f.frequency.exponentialRampToValueAtTime(3400, t + 0.22);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.3, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      src.connect(f); f.connect(g); g.connect(sfxBus);
      src.start(t); try { src.stop(t + 0.34); } catch (_e) {}
      stats.whooshes += 1;
    } catch (_e) {}
  }

  /* Combo milestone arp: bright rising run, length grows with combo tier. */
  var ARP_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
  function sfxMilestoneArp(combo) {
    try {
      if (!audioReady() || muted) { return; }
      var ctx = ensureCtx();
      if (!ctx) { return; }
      duckMusic();
      var t0 = ctx.currentTime + 0.01;
      var tier = clamp(Math.floor(combo / 10), 1, 4);
      var notes = 2 + tier;
      if (notes > ARP_SCALE.length) { notes = ARP_SCALE.length; }
      for (var i = 0; i < notes; i++) {
        try {
          (function (idx, tt) {
            var o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'square';
            o.frequency.value = ARP_SCALE[(idx + tier) % ARP_SCALE.length];
            g.gain.setValueAtTime(0.0001, tt);
            g.gain.linearRampToValueAtTime(0.12, tt + 0.015);
            g.gain.exponentialRampToValueAtTime(0.001, tt + 0.22);
            o.connect(g); g.connect(sfxBus);
            o.start(tt); o.stop(tt + 0.25);
          })(i, t0 + i * 0.085);
        } catch (_e) {}
      }
      stats.milestoneArps += 1;
    } catch (_e) {}
  }

  /* Game-over sting: short descending minor phrase. */
  var STING_NOTES = [392.0, 329.63, 261.63, 196.0];
  function sfxGameOver() {
    try {
      if (!audioReady() || muted) { return; }
      var ctx = ensureCtx();
      if (!ctx) { return; }
      duckMusic();
      var t0 = ctx.currentTime + 0.02;
      for (var i = 0; i < STING_NOTES.length; i++) {
        try {
          (function (idx, tt) {
            var o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'triangle';
            o.frequency.value = STING_NOTES[idx];
            g.gain.setValueAtTime(0.0001, tt);
            g.gain.linearRampToValueAtTime(0.22, tt + 0.03);
            g.gain.exponentialRampToValueAtTime(0.001, tt + 0.5);
            o.connect(g); g.connect(sfxBus);
            o.start(tt); o.stop(tt + 0.55);
          })(i, t0 + i * 0.21);
        } catch (_e) {}
      }
      stats.stings += 1;
    } catch (_e) {}
  }

  /* Canopy Rhythm beat tick. */
  function sfxRhythmTick(step) {
    try {
      if (!audioReady() || muted) { return; }
      var ctx = ensureCtx();
      if (!ctx) { return; }
      var t = ctx.currentTime;
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = (step % 2 === 0) ? 1244.5 : 1567.98;
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(g); g.connect(sfxBus);
      o.start(t); o.stop(t + 0.2);
    } catch (_e) {}
  }

  /* 16th-note scheduler: menu drum loop; runner layers track score/combo. */
  var MENU_BPM = 84, RUN_BASE_BPM = 104, RUN_MAX_BPM = 142;
  var MENU_KICK = [1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  var RUN_KICK = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0];
  var MENU_TOMS = [196.0, 0, 164.81, 0, 146.83, 0, 174.61, 146.83];
  var BASS_LINE = [110.0, 0, 130.81, 0, 98.0, 0, 146.83, 130.81];
  var PENTA = [440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
  var PAD_ROOTS = [220.0, 196.0, 164.81, 174.61];

  function runnerBpm(score, combo) {
    try {
      var bpm = RUN_BASE_BPM + Math.min(24, Math.floor(score / 400)) + Math.min(14, Math.floor(combo / 4));
      return clamp(bpm, RUN_BASE_BPM, RUN_MAX_BPM);
    } catch (_e) { return RUN_BASE_BPM; }
  }

  function stepDur(bpm) {
    try { return 60 / clamp(bpm, 60, 160) / 4; } catch (_e) { return 60 / 104 / 4; }
  }

  function playStep(idx, score, combo) {
    try {
      if (!audioReady() || muted) { return; }
      var t = nextStepTime;
      var s16 = ((idx % 16) + 16) % 16;
      var bar = Math.floor(idx / 16);
      var comboTier = clamp(Math.floor(combo / 10), 0, 4);
      if (MODE === 'menu') {
        if (MENU_KICK[s16]) { voiceKick(t, 0.8); }
        var tomF = MENU_TOMS[s16 % 8];
        if (tomF) { voiceTom(t, tomF, 0.7); }
        if (s16 % 2 === 0) { voiceShaker(t, s16 % 8 === 4 ? 0.8 : 0.45, 6500); }
        if (s16 === 0) { voiceBass(t, bar % 2 === 0 ? 110.0 : 98.0, 0.55); }
      } else if (MODE === 'runner') {
        if (RUN_KICK[s16]) { voiceKick(t, 0.85); }
        if (s16 % 2 === 1) { voiceShaker(t, 0.5 + comboTier * 0.08, 7000); }
        else if (s16 % 4 === 0) { voiceShaker(t, 0.7, 5500); }
        var bassF = BASS_LINE[s16 % 8];
        if (bassF && s16 % 2 === 0) { voiceBass(t, bassF, 0.6); }
        if (comboTier >= 1 && s16 % 4 === 2) {
          var pick = PENTA[(bar + s16 + comboTier) % PENTA.length];
          voicePluck(t, pick, 0.5 + comboTier * 0.1);
        }
        if (comboTier >= 2 && s16 === 12) {
          voicePluck(t, PENTA[(bar * 2 + 3) % PENTA.length] * 2, 0.4);
        }
        if (s16 === 0) {
          voicePad(t, PAD_ROOTS[bar % PAD_ROOTS.length], stepDur(runnerBpm(score, combo)) * 16, 0.7);
          stats.runnerBars += 1;
        }
        if (s16 === 8 && comboTier >= 3) { voiceTom(t, 146.83, 0.5); }
      } else if (MODE === 'over') {
        if (s16 === 0 && bar < 2) { voicePad(t, 196.0, stepDur(70) * 8, 0.8); }
        if (s16 === 0 && bar >= 2) { MODE = 'idle'; }
      }
    } catch (_e) {}
  }

  function schedulerTick() {
    try {
      if (muted || MODE === 'idle') { return; }
      var ctx = ensureCtx();
      if (!ctx) { return; }
      var score = numFromHud('game-score');
      var combo = comboFromHud();
      var bpm = (MODE === 'menu') ? MENU_BPM : runnerBpm(score, combo);
      var dur = stepDur(bpm);
      if (!nextStepTime || nextStepTime < ctx.currentTime - 0.5) {
        nextStepTime = ctx.currentTime + 0.06;
      }
      var guard = 0;
      while (nextStepTime < ctx.currentTime + 0.28 && guard < 12) {
        try { playStep(stepIdx, score, combo); } catch (_e) {}
        stepIdx += 1;
        nextStepTime += dur;
        guard += 1;
      }
    } catch (_e) { /* scheduler never throws */ }
  }

  function startScheduler() {
    try {
      if (seqTimer) { return; }
      stepIdx = 0;
      nextStepTime = 0;
      seqTimer = setInterval(function () {
        try { schedulerTick(); } catch (_e) {}
      }, 110);
    } catch (_e) { seqTimer = null; }
  }

  /* Run-state via DOM polls (HUD + overlays). No game internals. */
  function overlayHidden(id) {
    try {
      var el = $(id);
      if (!el) { return true; }
      if (el.classList && el.classList.contains('hidden')) { return true; }
      return el.style && el.style.display === 'none';
    } catch (_e) { return true; }
  }

  function runActive() {
    try {
      if (typeof window === 'undefined') { return false; }
      if (window.gameState && typeof window.gameState.active !== 'undefined') {
        try { return !!window.gameState.active; } catch (_e) {}
      }
      return overlayHidden('TEMPLATE-4weird-start-screen') && overlayHidden('TEMPLATE-4weird-game-over-screen');
    } catch (_e) { return false; }
  }

  function overVisible() {
    try { return !overlayHidden('TEMPLATE-4weird-game-over-screen'); } catch (_e) { return false; }
  }

  function menuVisible() {
    try { return !overlayHidden('TEMPLATE-4weird-start-screen'); } catch (_e) { return false; }
  }

  function feedText() {
    try {
      var el = $('jungle-status');
      if (!el) { return ''; }
      var t = el.textContent;
      return (typeof t === 'string') ? t : '';
    } catch (_e) { return ''; }
  }

  function setMode(m) {
    try {
      if (m !== 'menu' && m !== 'runner' && m !== 'over' && m !== 'idle') { return; }
      if (MODE === m) { return; }
      MODE = m;
      stepIdx = 0;
      if (m === 'runner') {
        stats.runsWithMusic += muted ? 0 : 1;
        persistStats();
      }
    } catch (_e) {}
  }

  /* Wrap base entry points; originals always run first. */
  var wrapped = { jump: false, game: false };
  function installWrappers() {
    safe(function () {
      try {
        if (!wrapped.jump && typeof window.jump === 'function') {
          var origJump = window.jump;
          window.jump = function () {
            var r = null;
            try { r = origJump.apply(this, arguments); } catch (_e) {}
            try { onJumpSeen(); } catch (_e) {}
            return r;
          };
          wrapped.jump = true;
        }
      } catch (_e) {}
      try {
        if (!wrapped.game && window.game && typeof window.game === 'object') {
          var g = window.game;
          var names = ['start', 'pause', 'resume', 'restart', 'jump', 'duck'];
          for (var i = 0; i < names.length; i++) {
            try {
              (function (nm) {
                if (typeof g[nm] !== 'function' || g[nm].__rjmusic) { return; }
                var orig = g[nm];
                var fn = function () {
                  var r = null;
                  try { r = orig.apply(this, arguments); } catch (_e) {}
                  try { onGameCall(nm); } catch (_e) {}
                  return r;
                };
                fn.__rjmusic = true;
                g[nm] = fn;
              })(names[i]);
            } catch (_e) {}
          }
          wrapped.game = true;
        }
      } catch (_e) {}
    });
  }

  function onGameCall(name) {
    try {
      ensureCtx();
      if (name === 'start' || name === 'restart' || name === 'resume') {
        if (runActive()) { setMode('runner'); onRunStart(); }
        else if (!overVisible()) { setMode('menu'); }
      } else if (name === 'pause') {
        setMode('idle');
      } else if (name === 'jump') {
        onJumpSeen();
      }
      /* duck() stays silent: the slide is music-duck only, no SFX. */
    } catch (_e) {}
  }

  function onJumpSeen() {
    try {
      if (muted) { return; }
      if (!runActive()) { return; }
      var s = numFromHud('game-score');
      if (s === lastJumpScore) { return; }
      lastJumpScore = s;
      ensureCtx();
      sfxWhoosh();
      persistStats();
    } catch (_e) {}
  }

  /* First gesture unlocks WebAudio. */
  function bindGesture() {
    try {
      if (gestureBound) { return; }
      gestureBound = true;
      var unlock = function () {
        try {
          if (!muted) {
            ensureCtx();
            startScheduler();
            if (MODE === 'idle') {
              if (runActive()) { setMode('runner'); }
              else if (menuVisible()) { setMode('menu'); }
            }
          }
        } catch (_e) {}
      };
      try {
        document.addEventListener('pointerdown', unlock, true);
        document.addEventListener('keydown', unlock, true);
      } catch (_e) {}
    } catch (_e) {}
  }

  /* ONE content addition: Canopy Rhythm. Streak beat paying +10 per 10-combo step via game-combo
     polls. Score-safe: ADDs only through a provably writable score path; otherwise announces + banks. */
  var RHYTHM_PER_STEP = 10;

  /* Writable score sink probe; null when the base game exposes none. */
  function findScoreSink() {
    try {
      if (typeof window === 'undefined') { return null; }
      try {
        if (window.game && typeof window.game.addScore === 'function') {
          return function (n) { window.game.addScore(n); };
        }
      } catch (_e) {}
      try {
        var gs = window.gameState;
        if (gs && typeof gs === 'object') {
          var desc = null;
          try { desc = Object.getOwnPropertyDescriptor(gs, 'score'); } catch (_e) { desc = null; }
          var canWrite = false;
          try {
            canWrite = (typeof gs.score === 'number') && (!desc || desc.writable !== false);
          } catch (_e) { canWrite = false; }
          if (canWrite) {
            return function (n) { window.gameState.score = window.gameState.score + n; };
          }
        }
      } catch (_e) {}
      try {
        if (typeof window.__revenueJungleScore === 'number') {
          return function (n) { window.__revenueJungleScore = window.__revenueJungleScore + n; };
        }
      } catch (_e) {}
      return null;
    } catch (_e) { return null; }
  }

  /* Guarded +10 through the safe path only. Never writes the HUD: game-score repaints every frame.
     The writability probe in findScoreSink is the guard; a throwing sink counts as unpaid. */
  function tryPayRhythmBonus(step) {
    try {
      var sink = findScoreSink();
      if (!sink) { return false; }
      try { sink(RHYTHM_PER_STEP); } catch (_e) { return false; }
      stats.rhythmPaid += 1;
      rhythm.paidThisRun += 1;
      return true;
    } catch (_e) { return false; }
  }

  function announceRhythm(step, paid) {
    try {
      toast('Canopy Rhythm', 'Streak x' + (step * 10) + ': +' + RHYTHM_PER_STEP + (paid ? ' score' : ' banked'));
      stats.rhythmAnnounced += 1;
    } catch (_e) {}
  }

  function onRunStart() {
    try {
      rhythm.lastStep = Math.floor(comboFromHud() / 10);
      if (!isFinite(rhythm.lastStep) || rhythm.lastStep < 0) { rhythm.lastStep = 0; }
      rhythm.runId += 1;
      rhythm.paidThisRun = 0;
      rhythm.announcedThisRun = 0;
      lastJumpScore = numFromHud('game-score');
      lastArpCombo = comboFromHud();
      persistStats();
    } catch (_e) {}
  }

  /* HUD-poll driver: comboStep = floor(combo/10); each new step = one beat. */
  function checkCanopyRhythm(combo) {
    try {
      if (!runActive()) { return; }
      var c = Math.floor(Number(combo));
      if (!isFinite(c) || c < 10) { return; }
      var step = Math.floor(c / 10);
      if (step <= rhythm.lastStep) { return; }
      var newly = step - rhythm.lastStep;
      if (newly > 5) { newly = 5; }
      for (var i = 0; i < newly; i++) {
        try {
          var thisStep = rhythm.lastStep + 1;
          var paid = tryPayRhythmBonus(thisStep);
          stats.rhythmBonuses += 1;
          stats.rhythmLifetime += RHYTHM_PER_STEP;
          rhythm.announcedThisRun += 1;
          rhythm.lastStep = thisStep;
          try { sfxRhythmTick(thisStep); } catch (_e) {}
          announceRhythm(thisStep, paid);
        } catch (_e) {}
      }
      persistStats();
      persistRhythm();
      try { renderReport(); } catch (_e) {}
    } catch (_e) {}
  }

  function checkMilestoneArp(combo) {
    try {
      if (!runActive() || muted) { return; }
      var c = Math.floor(Number(combo));
      if (!isFinite(c) || c < 10) { return; }
      if (c < lastArpCombo) { lastArpCombo = c; return; }
      var tier = Math.floor(c / 10);
      var lastTier = Math.floor(lastArpCombo / 10);
      lastArpCombo = c;
      if (tier > lastTier) {
        ensureCtx();
        sfxMilestoneArp(c);
        persistStats();
      }
    } catch (_e) {}
  }

  /* Music toggle + report line; rjmusic-* ids only. */
  var RJMUSIC_CSS = '#rjmusic-toggle.rjmusic-fixed{position:fixed;right:12px;bottom:12px;z-index:1160;background:rgba(8,18,28,.92);' +
    'border:1px solid #38bdf8;border-radius:9px;color:#bae6fd;font:700 12px/1.4 system-ui,sans-serif;padding:8px 12px;cursor:pointer}' +
    '#rjmusic-toggle.rjmusic-fixed[aria-pressed="true"]{background:#0c4a6e;color:#fff}' +
    '#rjmusic-report{display:none!important}' +
    '#rjmusic-toasts{position:fixed;right:10px;top:64px;z-index:1170;display:flex;flex-direction:column;gap:8px;max-width:min(78vw,280px);pointer-events:none}' +
    '.rjmusic-toast{background:rgba(8,18,40,.94);border:1px solid #38bdf8;border-radius:10px;padding:9px 12px;' +
    'color:#e0f2fe;font:600 12px/1.4 system-ui,sans-serif;pointer-events:none}' +
    '.rjmusic-toast-title{color:#7dd3fc;font-weight:800;margin-bottom:2px}';

  function syncToastOffset() {
    safe(function () {
      var box = $(ID_TOASTS);
      if (!box) { return; }
      var topOffset = 64;
      try {
        var hud = document.querySelector('.jungle-hud');
        if (hud) {
          var rect = hud.getBoundingClientRect();
          if (rect && rect.bottom > 0) { topOffset = Math.ceil(rect.bottom) + 6; }
        }
      } catch (_e) {}
      box.style.top = topOffset + 'px';
    });
  }

  function injectCss() {
    safe(function () {
      if ($(ID_CSS)) { return; }
      var st = document.createElement('style');
      st.setAttribute('id', ID_CSS);
      st.setAttribute('type', 'text/css');
      if (st.styleSheet) { st.styleSheet.cssText = RJMUSIC_CSS; }
      else { st.appendChild(document.createTextNode(RJMUSIC_CSS)); }
      var head = document.head || document.getElementsByTagName('head')[0];
      if (head) { head.appendChild(st); }
    });
  }

  function ensureToasts() {
    try {
      var box = $(ID_TOASTS);
      if (box && box.parentNode) { return box; }
      box = document.createElement('div');
      box.setAttribute('id', ID_TOASTS);
      box.setAttribute('aria-live', 'polite');
      document.body.appendChild(box);
      syncToastOffset();
      return box;
    } catch (_e) { return null; }
  }

  function toast(title, body) {
    safe(function () {
      var box = ensureToasts();
      if (!box) { return; }
      var el = document.createElement('div');
      el.className = 'rjmusic-toast';
      var h = document.createElement('div');
      h.className = 'rjmusic-toast-title';
      h.textContent = String(title);
      var p = document.createElement('div');
      p.textContent = String(body);
      el.appendChild(h);
      el.appendChild(p);
      box.appendChild(el);
      while (box.children.length > 3) { box.removeChild(box.firstChild); }
      setTimeout(function () {
        try { if (el.parentNode === box) { box.removeChild(el); } } catch (_e) {}
      }, 4200);
    });
  }

  function reportSummary() {
    try {
      return 'Music ' + (muted ? 'OFF' : 'ON') + ' ' + MODE +
        ' | Rhythm ' + stats.rhythmBonuses + ' beats, ' + stats.rhythmLifetime + ' banked' +
        ' | bars ' + stats.runnerBars + ' arps ' + stats.milestoneArps + ' stings ' + stats.stings;
    } catch (_e) { return 'Canopy Rhythm ready'; }
  }

  function renderReport() {
    safe(function () {
      var el = $(ID_REPORT);
      if (!el) { return; }
      while (el.firstChild) { el.removeChild(el.firstChild); }
      var big = document.createElement('div');
      try { big.style.color = '#fff'; } catch (_e) {}
      big.textContent = (muted ? 'Music off' : 'Now playing: ' + MODE) +
        ' | Rhythm ' + stats.rhythmLifetime + ' banked';
      var sub = document.createElement('div');
      sub.textContent = 'Rhythm ' + stats.rhythmBonuses + ' (run ' + rhythm.announcedThisRun +
        ') | bars ' + stats.runnerBars + ' | arps ' + stats.milestoneArps;
      el.appendChild(big);
      el.appendChild(sub);
      el.setAttribute('data-mode', MODE);
      el.setAttribute('data-muted', muted ? '1' : '0');
    });
  }

  function refreshToggle() {
    safe(function () {
      var b = $(ID_TOGGLE);
      if (!b) { return; }
      var inHud = !!(b.parentNode && b.parentNode.classList && b.parentNode.classList.contains('jungle-hud'));
      b.textContent = inHud ? (muted ? '🎵 Off' : '🎵 On') : (muted ? 'Music: Off' : 'Music: On');
      b.setAttribute('aria-label', muted ? 'Turn music on' : 'Turn music off');
      b.setAttribute('aria-pressed', muted ? 'false' : 'true');
    });
  }

  function setMuted(next, silent) {
    try {
      muted = (next === true);
      persistMuted();
      if (muted) {
        try { if (AC && AC.suspend) { AC.suspend().catch(function () {}); } } catch (_e) {}
      } else {
        ensureCtx();
        startScheduler();
        try {
          if (runActive()) { setMode('runner'); }
          else if (menuVisible()) { setMode('menu'); }
          else if (overVisible()) { setMode('over'); }
        } catch (_e) {}
      }
      stats.toggles += 1;
      persistStats();
      refreshToggle();
      renderReport();
      if (!silent) {
        try { toast('Music', muted ? 'Music muted.' : 'Music on.'); } catch (_e) {}
      }
    } catch (_e) {}
  }

  function buildUi() {
    safe(function () {
      injectCss();
      var report = $(ID_REPORT);
      if (!report) {
        report = document.createElement('div');
        report.setAttribute('id', ID_REPORT);
        report.setAttribute('aria-live', 'polite');
        try { document.body.appendChild(report); } catch (_e) { return; }
      }
      var btn = $(ID_TOGGLE);
      if (!btn) {
        btn = document.createElement('button');
        btn.setAttribute('id', ID_TOGGLE);
        btn.setAttribute('type', 'button');
        var hud = null;
        try { hud = document.querySelector('.jungle-hud'); } catch (_e) { hud = null; }
        if (hud) {
          btn.className = 'hud-action hud-action--music';
          var muteBtn = $('mute-btn');
          if (muteBtn && muteBtn.parentNode === hud) {
            if (muteBtn.nextSibling) { hud.insertBefore(btn, muteBtn.nextSibling); }
            else { hud.appendChild(btn); }
          } else {
            hud.appendChild(btn);
          }
        } else {
          btn.className = 'rjmusic-fixed';
          try { document.body.appendChild(btn); } catch (_e) { return; }
        }
        try {
          btn.addEventListener('click', function () {
            try { setMuted(!muted, false); } catch (_e) {}
          });
        } catch (_e) {}
      }
      refreshToggle();
      renderReport();
      syncToastOffset();
    });
  }

  function bindVisibility() {
    safe(function () {
      try { document.addEventListener('visibilitychange', function () {
        try {
          if (document.hidden) {
            if (AC && AC.state === 'running') { AC.suspend().catch(function () {}); }
          } else if (!muted) {
            ensureCtx();
            startScheduler();
          }
        } catch (_e) {}
      }); } catch (_e) {}
      try { window.addEventListener('pagehide', function () {
        try { if (AC) { AC.suspend().catch(function () {}); } } catch (_e) {}
      }); } catch (_e) {}
    });
  }

  /* HUD poll drives mode, arp, Rhythm, report line. */
  var pollCount = 0, lastMode = '';
  function poll() {
    try {
      pollCount += 1;
      var active = false, over = false, menu = false;
      try { active = runActive(); } catch (_e) { active = false; }
      try { over = overVisible(); } catch (_e) { over = false; }
      try { menu = menuVisible(); } catch (_e) { menu = false; }
      var mkey = (active ? 'R' : '') + (over ? 'O' : '') + (menu ? 'M' : '');
      if (mkey !== lastMode) {
        lastMode = mkey;
        if (active) {
          try { onRunStart(); } catch (_e) {}
          try { setMode('runner'); } catch (_e) {}
        } else if (over) {
          try { setMode('over'); } catch (_e) {}
          try {
            var now = 0;
            try { now = Date.now(); } catch (_e) { now = overStingAt + 1; }
            if (now - overStingAt > 2500) {
              overStingAt = now;
              ensureCtx();
              sfxGameOver();
              persistStats();
            }
          } catch (_e) {}
        } else if (menu && MODE !== 'runner') {
          try { setMode('menu'); } catch (_e) {}
        }
        try { renderReport(); } catch (_e) {}
      } else if (pollCount % 8 === 0) {
        try { renderReport(); } catch (_e) {}
      }

      var combo = 1;
      try { combo = comboFromHud(); } catch (_e) { combo = 1; }
      if (active) {
        try { checkMilestoneArp(combo); } catch (_e) {}
        try { checkCanopyRhythm(combo); } catch (_e) {}
      } else {
        try {
          if (combo < 10) { lastArpCombo = combo; }
          rhythm.lastStep = Math.max(rhythm.lastStep, Math.floor(combo / 10));
        } catch (_e) {}
      }

      if (pollCount % 20 === 0) {
        try { installWrappers(); } catch (_e) {}
      }
      try { feedText(); } catch (_e) {}
    } catch (_e) { /* poll never throws */ }
  }

  /* Boot: silent bail unless the base game surface exists. */
  function boot() {
    safe(function () {
      if (typeof window === 'undefined' || typeof document === 'undefined') { return; }
      try {
        if (typeof window.game === 'undefined' && typeof window.gameState === 'undefined') { return; }
      } catch (_e) { return; }
      injectCss();
      buildUi();
      bindGesture();
      bindVisibility();
      installWrappers();
      try {
        if (runActive()) { setMode('runner'); onRunStart(); }
        else if (menuVisible()) { setMode('menu'); }
        else if (overVisible()) { setMode('over'); }
      } catch (_e) {}
      try {
        setInterval(poll, 300);
      } catch (_e) {}
      try { renderReport(); } catch (_e) {}
      try { window.addEventListener('resize', syncToastOffset); } catch (_e) {}
      startScheduler();
    });
  }

  /* Public surface: window.__revenueJungleMusic. */
  safe(function () {
    try {
      window.__revenueJungleMusic = {
        version: VER,
        toggle: function () { try { setMuted(!muted, false); } catch (_e) {} return !muted; },
        enable: function () { try { setMuted(false, false); } catch (_e) {} },
        disable: function () { try { setMuted(true, false); } catch (_e) {} },
        isOn: function () { try { return !muted; } catch (_e) { return false; } },
        stats: function () {
          try { return JSON.parse(JSON.stringify(stats)); } catch (_e) { return null; }
        },
        report: function () { try { return reportSummary(); } catch (_e) { return ''; } }
      };
    } catch (_e) {}
  });

  safe(function () {
    try {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
      } else {
        boot();
      }
    } catch (_e) { /* never break the base game */ }
  });
})();
