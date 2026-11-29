// AI Expedition DLC Music (v1): adaptive WebAudio + Rogue Node. Loads AFTER dlc-systems.js.
(function () {
  'use strict';
  try {
    if (window.__aiExpeditionMusic) return;
    window.__aiExpeditionMusic = { version: 1, engine: 'webaudio-adaptive', content: 'rogue-node' };
  } catch (_) { return; }

  var HOOKS_OK = false;
  try {
    HOOKS_OK = (typeof window.connectNode === 'function' && typeof window.setupStageNodes === 'function');
    if (!HOOKS_OK) return;
  } catch (_) { return; }

  /* utils */
  function $(id) { try { return document.getElementById(id); } catch (_) { return null; } }
  function clamp(v, a, b) { try { v = Number(v); if (!isFinite(v)) return a; return v < a ? a : (v > b ? b : v); } catch (_) { return a; } }
  function now_s() { try { return Date.now() / 1000; } catch (_) { return 0; } }
  function read() {
    try {
      return {
        stage: (typeof stage !== 'undefined') ? stage : 1,
        score: (typeof score !== 'undefined') ? score : 0,
        combo: (typeof combo !== 'undefined') ? combo : 1,
        maxCombo: (typeof maxCombo !== 'undefined') ? maxCombo : 1,
        connected: (typeof connectedCount !== 'undefined') ? connectedCount : 0,
        total: (typeof totalNodes !== 'undefined') ? totalNodes : 5,
        timeLeft: (typeof timeLeft !== 'undefined') ? timeLeft : 0,
        active: (typeof gameActive !== 'undefined') ? gameActive : false
      };
    } catch (_) { return { stage: 1, score: 0, combo: 1, maxCombo: 1, connected: 0, total: 5, timeLeft: 0, active: false }; }
  }
  function baseMuted() {
    try { return (typeof isMuted !== 'undefined') && !!isMuted; }
    catch (_) { return false; }
  }
  function nodes() {
    try {
      if (typeof outerNodes === 'undefined' || !outerNodes) return [];
      if (typeof outerNodes.length !== 'number') return [];
      return outerNodes;
    } catch (_) { return []; }
  }
  function storeGet(key, fallback) {
    try {
      var raw = null;
      try { raw = localStorage.getItem(key); } catch (_) { return fallback; }
      if (!raw) return fallback;
      var p = JSON.parse(raw);
      return (p && typeof p === 'object') ? p : fallback;
    } catch (_) { return fallback; }
  }
  function storeSet(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {} }
  function hook(name, fn) {
    try {
      var orig = window[name];
      if (typeof orig !== 'function') return false;
      window[name] = function () {
        try { return fn.apply(null, [orig].concat([].slice.call(arguments))); }
        catch (_) { try { return orig.apply(window, arguments); } catch (_) { return undefined; } }
      };
      return true;
    } catch (_) { return false; }
  }
  function setText(el, t) { try { if (el) el.textContent = String(t); } catch (_) {} }
  function announceBanner(msg) {
    try {
      var b = $('expedition-banner');
      if (b) b.textContent = String(msg);
    } catch (_) {}
  }

  /* settings + stats */
  var MUSIC_SET_KEY = 'aiex-music-settings-v1';
  var MUSIC_STAT_KEY = 'aiex-music-stats-v1';
  var musicSet = { enabled: true, intensity: 1.0, lastToggle: 0 };
  var musicStat = { runs: 0, rogueCaptures: 0, rogueBonus: 0, surgeZaps: 0, thuds: 0, fanfares: 0, urgentBars: 0 };
  try {
    var s0 = storeGet(MUSIC_SET_KEY, null);
    if (s0) {
      if (typeof s0.enabled === 'boolean') musicSet.enabled = s0.enabled;
      if (isFinite(s0.intensity)) musicSet.intensity = clamp(s0.intensity, 0.4, 1.4);
    }
    var m0 = storeGet(MUSIC_STAT_KEY, null);
    if (m0) {
      ['runs', 'rogueCaptures', 'rogueBonus', 'surgeZaps', 'thuds', 'fanfares', 'urgentBars'].forEach(function (k) {
        try { if (isFinite(m0[k])) musicStat[k] = m0[k]; } catch (_) {}
      });
    }
  } catch (_) {}
  function saveSet() { try { storeSet(MUSIC_SET_KEY, musicSet); } catch (_) {} }
  function saveStat() { try { storeSet(MUSIC_STAT_KEY, musicStat); } catch (_) {} }
  function musicOn() { try { return !!musicSet.enabled; } catch (_) { return true; } }
  function audible() { try { return musicOn() && !baseMuted(); } catch (_) { return false; } }

  /* core */
  var AC = null;
  var actx = null;
  var masterGain = null;
  var musicBus = null;
  var stingBus = null;
  var duckGain = null;
  var gestureArmed = false;
  var ctxStarted = false;
  var MASTER_CEIL = 0.5;
  var MUSIC_CEIL = 0.16;
  var STING_CEIL = 0.2;
  function resolveAC() {
    try {
      if (AC) return AC;
      AC = window.AudioContext || window.webkitAudioContext || null;
      return AC;
    } catch (_) { return null; }
  }
  function ensureGraph() {
    try {
      if (actx && masterGain && musicBus && stingBus && duckGain) return true;
      var Ctor = resolveAC();
      if (!Ctor) return false;
      if (!actx) {
        try { actx = new Ctor(); } catch (_) { return false; }
      }
      if (!actx) return false;
      try {
        if (!duckGain) {
          duckGain = actx.createGain();
          duckGain.gain.value = document.hidden ? 0.2 : 1.0;
          duckGain.connect(actx.destination);
        }
        if (!masterGain) {
          masterGain = actx.createGain();
          masterGain.gain.value = MASTER_CEIL;
          masterGain.connect(duckGain);
        }
        if (!musicBus) {
          musicBus = actx.createGain();
          musicBus.gain.value = MUSIC_CEIL;
          musicBus.connect(masterGain);
        }
        if (!stingBus) {
          stingBus = actx.createGain();
          stingBus.gain.value = STING_CEIL;
          stingBus.connect(masterGain);
        }
      } catch (_) { return false; }
      return true;
    } catch (_) { return false; }
  }
  function resumeCtx() {
    try {
      if (!actx) return;
      if (typeof actx.resume === 'function' && actx.state === 'suspended') {
        try { var p = actx.resume(); if (p && p.catch) p.catch(function () {}); } catch (_) {}
      }
    } catch (_) {}
  }
  function armGesture() {
    try {
      if (gestureArmed) { resumeCtx(); return; }
      gestureArmed = true;
      try {
        if (!musicOn()) return;
        if (!ensureGraph()) return;
        resumeCtx();
        ctxStarted = true;
        startScheduler();
      } catch (_) {}
    } catch (_) {}
  }
  function installGestureGate() {
    try {
      var opts = { passive: true, capture: true };
      ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) {
        try { window.addEventListener(ev, armGesture, opts); } catch (_) {}
      });
      ['pointerdown', 'touchstart'].forEach(function (ev) {
        try { document.addEventListener(ev, armGesture, opts); } catch (_) {}
      });
      [['TEMPLATE-4weird-start-btn'], ['TEMPLATE-4weird-resume-btn'],
       ['TEMPLATE-4weird-restart-btn'], ['TEMPLATE-4weird-play-again-btn']].forEach(function (ids) {
        try {
          var b = $(ids[0]);
          if (b) b.addEventListener('click', armGesture, { passive: true });
        } catch (_) {}
      });
    } catch (_) {}
  }
  function installDuck() {
    try {
      document.addEventListener('visibilitychange', function () {
        try {
          if (!actx || !duckGain) return;
          var t = actx.currentTime;
          var target = document.hidden ? 0.18 : 1.0;
          try {
            duckGain.gain.cancelScheduledValues(t);
            duckGain.gain.setValueAtTime(duckGain.gain.value, t);
            duckGain.gain.linearRampToValueAtTime(target, t + (document.hidden ? 0.15 : 0.4));
          } catch (_) { try { duckGain.gain.value = target; } catch (_) {} }
        } catch (_) {}
      });
      window.addEventListener('blur', function () {
        try {
          if (!actx || !duckGain) return;
          try { duckGain.gain.value = 0.35; } catch (_) {}
        } catch (_) {}
      });
      window.addEventListener('focus', function () {
        try {
          if (!actx || !duckGain) return;
          if (!document.hidden) { try { duckGain.gain.value = 1.0; } catch (_) {} }
        } catch (_) {}
      });
    } catch (_) {}
  }
  function effMusicLevel() {
    try {
      if (!audible()) return 0;
      if (!gestureArmed || !ctxStarted) return 0;
      var k = musicSet.intensity;
      if (!isFinite(k)) k = 1;
      return clamp(k, 0.4, 1.4);
    } catch (_) { return 0; }
  }

  /* synth voices */
  function midiHz(m) { try { return 440 * Math.pow(2, (m - 69) / 12); } catch (_) { return 440; } }
  function pluck(dest, t, freq, dur, peak, type, detune) {
    try {
      if (!actx || !dest) return;
      var o = actx.createOscillator();
      var g = actx.createGain();
      try { o.type = type || 'triangle'; } catch (_) {}
      try { o.frequency.setValueAtTime(Math.max(20, freq), t); } catch (_) {}
      try { if (detune) o.detune.value = detune; } catch (_) {}
      try {
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      } catch (_) {}
      try { o.connect(g); g.connect(dest); } catch (_) { return; }
      try { o.start(t); o.stop(t + dur + 0.05); } catch (_) {}
    } catch (_) {}
  }
  function padTone(dest, t, freq, dur, peak, type) {
    try {
      if (!actx || !dest) return;
      var o = actx.createOscillator();
      var g = actx.createGain();
      var f = actx.createBiquadFilter();
      try { o.type = type || 'sine'; } catch (_) {}
      try { o.frequency.setValueAtTime(Math.max(20, freq), t); } catch (_) {}
      try { f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 0.4; } catch (_) {}
      try {
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(Math.max(0.001, peak), t + Math.min(1.2, dur * 0.3));
        g.gain.setValueAtTime(Math.max(0.001, peak), t + Math.max(0.01, dur - 0.6));
        g.gain.linearRampToValueAtTime(0.0008, t + dur);
      } catch (_) {}
      try { o.connect(f); f.connect(g); g.connect(dest); } catch (_) { return; }
      try { o.start(t); o.stop(t + dur + 0.05); } catch (_) {}
    } catch (_) {}
  }
  function noiseHit(dest, t, dur, peak, filterFreq, q) {
    try {
      if (!actx || !dest) return null;
      var len = Math.max(1, Math.floor(actx.sampleRate * dur));
      var buf = actx.createBuffer(1, len, actx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        try { d[i] = (Math.random() * 2 - 1) * (1 - i / len); } catch (_) { d[i] = 0; }
      }
      var src = actx.createBufferSource();
      src.buffer = buf;
      var f = actx.createBiquadFilter();
      try { f.type = 'lowpass'; f.frequency.value = filterFreq || 800; f.Q.value = q || 0.7; } catch (_) {}
      var g = actx.createGain();
      try {
        g.gain.setValueAtTime(Math.max(0.001, peak), t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      } catch (_) {}
      try { src.connect(f); f.connect(g); g.connect(dest); } catch (_) { return null; }
      try { src.start(t); src.stop(t + dur + 0.02); } catch (_) {}
      return src;
    } catch (_) { return null; }
  }
  function sweepTone(dest, t, f0, f1, dur, peak, type) {
    try {
      if (!actx || !dest) return;
      var o = actx.createOscillator();
      var g = actx.createGain();
      try { o.type = type || 'sawtooth'; } catch (_) {}
      try {
        o.frequency.setValueAtTime(Math.max(20, f0), t);
        o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      } catch (_) {}
      try {
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      } catch (_) {}
      try { o.connect(g); g.connect(dest); } catch (_) { return; }
      try { o.start(t); o.stop(t + dur + 0.05); } catch (_) {}
    } catch (_) {}
  }

  /* scheduler */
  var schedTimer = null;
  var schedStep = 0;
  var nextBarAt = 0;
  var STEP_DUR = 0.24;
  var MENU_CHORDS = [
    [57, 60, 64, 67], [53, 57, 60, 65], [55, 59, 62, 67], [52, 57, 60, 64],
    [57, 60, 64, 69], [55, 59, 62, 65], [53, 57, 62, 65], [52, 55, 60, 64]
  ];
  var ARP_SCALE = [0, 3, 5, 7, 10, 12, 15, 12, 10, 7, 5, 3];
  var BASS_ROOTS = [45, 41, 43, 40, 45, 43, 41, 40];
  function urgencyOf(s) {
    try {
      if (!s.active) return 0;
      if (s.timeLeft <= 5) return 2;
      if (s.timeLeft <= 10) return 1;
      return 0;
    } catch (_) { return 0; }
  }
  function arpBright(s) {
    try {
      var c = clamp(s.combo || 1, 1, 5);
      return { steps: c >= 5 ? 8 : (c >= 4 ? 6 : (c >= 3 ? 5 : (c >= 2 ? 4 : 3))), oct: c >= 4 ? 12 : 0, peak: 0.05 + c * 0.012 };
    } catch (_) { return { steps: 3, oct: 0, peak: 0.06 }; }
  }
  function chordFor(bar, s) {
    try {
      var idx = ((bar | 0) % MENU_CHORDS.length + MENU_CHORDS.length) % MENU_CHORDS.length;
      if (s.active) {
        var st = clamp((s.stage || 1) - 1, 0, 7);
        idx = (idx + st) % MENU_CHORDS.length;
      }
      return MENU_CHORDS[idx];
    } catch (_) { return MENU_CHORDS[0]; }
  }
  function scheduleStep() {
    try {
      if (!actx || !musicBus) return;
      if (!audible()) return;
      var s = read();
      var lvl = effMusicLevel();
      if (lvl <= 0) return;
      var t = actx.currentTime + 0.02;
      try { t = Math.max(actx.currentTime + 0.02, nextBarAt || 0); } catch (_) {}
      var urg = urgencyOf(s);
      if (!s.active) {
        if (schedStep % 8 === 0) {
          var bar = Math.floor(schedStep / 8);
          var ch = chordFor(bar, s);
          var dur = STEP_DUR * 8 + 0.6;
          for (var i = 0; i < ch.length; i++) {
            try { padTone(musicBus, t + 0.01 * i, midiHz(ch[i]), dur, 0.05 * lvl, i % 2 ? 'sine' : 'triangle'); } catch (_) {}
          }
          try { pluck(musicBus, t + STEP_DUR * 4, midiHz(ch[2] + 12), 0.9, 0.035 * lvl, 'sine'); } catch (_) {}
        }
        if (schedStep % 16 === 14) {
          try { pluck(musicBus, t, midiHz(81), 1.4, 0.02 * lvl, 'sine'); } catch (_) {}
        }
      } else {
        var pulseEvery = urg === 2 ? 1 : (urg === 1 ? 2 : 4);
        if (schedStep % pulseEvery === 0) {
          var root = BASS_ROOTS[Math.floor(schedStep / 2) % BASS_ROOTS.length];
          var bp = urg === 2 ? 0.11 : (urg === 1 ? 0.085 : 0.06);
          try { pluck(musicBus, t, midiHz(root - 12), 0.32, bp * lvl, 'sine'); } catch (_) {}
          try { noiseHit(musicBus, t, 0.08, (urg > 0 ? 0.05 : 0.02) * lvl, urg > 0 ? 3200 : 1200, 0.8); } catch (_) {}
          if (urg === 2) { try { musicStat.urgentBars++; } catch (_) {} }
        }
        if (schedStep % 8 === 0) {
          var ch2 = chordFor(Math.floor(schedStep / 8), s);
          var bedPeak = urg === 2 ? 0.028 : 0.045;
          for (var j = 0; j < 3; j++) {
            try { padTone(musicBus, t, midiHz(ch2[j] - 12), STEP_DUR * 8, bedPeak * lvl, 'sine'); } catch (_) {}
          }
        }
        var ab = arpBright(s);
        if (schedStep % 2 === 0) {
          var deg = ARP_SCALE[(Math.floor(schedStep / 2)) % ARP_SCALE.length];
          var baseA = 69 + deg + ab.oct + clamp((s.stage || 1) - 1, 0, 4);
          try { pluck(musicBus, t, midiHz(baseA), 0.3, ab.peak * lvl, s.combo >= 4 ? 'square' : 'triangle'); } catch (_) {}
          if (ab.steps >= 5 && (schedStep % 4 === 2)) {
            try { pluck(musicBus, t + STEP_DUR / 2, midiHz(baseA + 7), 0.24, ab.peak * 0.7 * lvl, 'triangle'); } catch (_) {}
          }
          if (ab.steps >= 8 && (schedStep % 4 === 0)) {
            try { pluck(musicBus, t + STEP_DUR * 0.75, midiHz(baseA + 12), 0.2, ab.peak * 0.5 * lvl, 'sine'); } catch (_) {}
          }
        }
        if (schedStep % 4 === 0) {
          try { noiseHit(musicBus, t, 0.04, 0.018 * lvl, 6000, 1.2); } catch (_) {}
        }
      }
      nextBarAt = t + STEP_DUR;
      schedStep++;
      if ((schedStep % 32) === 0) { try { saveStat(); } catch (_) {} }
    } catch (_) {}
  }
  function startScheduler() {
    try {
      if (schedTimer) return;
      try { nextBarAt = actx ? actx.currentTime + 0.06 : 0; } catch (_) { nextBarAt = 0; }
      schedTimer = setInterval(function () {
        try {
          if (!audible()) return;
          if (!actx || actx.state !== 'running') { try { resumeCtx(); } catch (_) {} return; }
          scheduleStep();
        } catch (_) {}
      }, Math.floor(STEP_DUR * 1000));
    } catch (_) {}
  }
  /* stings */
  function stingTime() {
    try {
      if (!ensureGraph()) return -1;
      resumeCtx();
      return actx.currentTime + 0.01;
    } catch (_) { return -1; }
  }
  function stingAudible() {
    try {
      if (!musicOn() || baseMuted()) return false;
      if (!gestureArmed) return false;
      return true;
    } catch (_) { return false; }
  }
  function surgeZap() {
    try {
      if (!stingAudible()) return;
      var t = stingTime();
      if (t < 0) return;
      try { musicStat.surgeZaps++; saveStat(); } catch (_) {}
      try { sweepTone(stingBus, t, 1400, 240, 0.16, 0.14, 'sawtooth'); } catch (_) {}
      try { pluck(stingBus, t + 0.02, midiHz(88), 0.28, 0.1, 'square'); } catch (_) {}
      try { pluck(stingBus, t + 0.09, midiHz(93), 0.3, 0.09, 'square'); } catch (_) {}
      try { noiseHit(stingBus, t, 0.12, 0.05, 5200, 1.0); } catch (_) {}
    } catch (_) {}
  }
  function firewallThud() {
    try {
      if (!stingAudible()) return;
      var t = stingTime();
      if (t < 0) return;
      try { musicStat.thuds++; saveStat(); } catch (_) {}
      try { sweepTone(stingBus, t, 160, 45, 0.3, 0.16, 'sine'); } catch (_) {}
      try { noiseHit(stingBus, t, 0.22, 0.1, 420, 0.9); } catch (_) {}
      try { pluck(stingBus, t + 0.02, midiHz(38), 0.4, 0.08, 'triangle'); } catch (_) {}
    } catch (_) {}
  }
  function stageFanfare() {
    try {
      if (!stingAudible()) return;
      var t = stingTime();
      if (t < 0) return;
      try { musicStat.fanfares++; saveStat(); } catch (_) {}
      var seq = [72, 76, 79, 84];
      for (var i = 0; i < seq.length; i++) {
        try { pluck(stingBus, t + i * 0.11, midiHz(seq[i]), 0.5, 0.11, 'triangle'); } catch (_) {}
        try { pluck(stingBus, t + i * 0.11, midiHz(seq[i] - 12), 0.5, 0.05, 'sine'); } catch (_) {}
      }
      try { noiseHit(stingBus, t + 0.44, 0.3, 0.04, 7000, 0.8); } catch (_) {}
    } catch (_) {}
  }
  function linkBlip(comboN) {
    try {
      if (!stingAudible()) return;
      var t = stingTime();
      if (t < 0) return;
      var c = clamp(comboN || 1, 1, 5);
      var f = midiHz(76 + c * 2);
      try { pluck(stingBus, t, f, 0.18, 0.06, 'sine'); } catch (_) {}
    } catch (_) {}
  }
  function rogueChime() {
    try {
      if (!stingAudible()) return;
      var t = stingTime();
      if (t < 0) return;
      try { pluck(stingBus, t, midiHz(91), 0.4, 0.1, 'sine'); } catch (_) {}
      try { pluck(stingBus, t + 0.1, midiHz(96), 0.5, 0.09, 'sine'); } catch (_) {}
      try { pluck(stingBus, t + 0.2, midiHz(103), 0.6, 0.08, 'triangle'); } catch (_) {}
    } catch (_) {}
  }

  /* Rogue Node: one per stage, cycles 2x fast (poll drains stateTimer), pays 3x via score bonus. */
  var rogue = { idx: -1, stage: 0, captures: 0, bonus: 0, runCaptures: 0, runBonus: 0, announced: false };
  var roguePollTimer = null;
  var rogueLastPoll = 0;
  function rogueNode() {
    try {
      var list = nodes();
      if (!list.length) return null;
      if (rogue.idx < 0 || rogue.idx >= list.length) return null;
      var n = list[rogue.idx];
      if (!n || n.connected) return null;
      if (!n.rogueMusic) return null;
      return n;
    } catch (_) { return null; }
  }
  function clearRogueFlags() {
    try {
      var list = nodes();
      for (var i = 0; i < list.length; i++) {
        try { if (list[i]) list[i].rogueMusic = false; } catch (_) {}
      }
    } catch (_) {}
  }
  function electRogue(stg) {
    try {
      clearRogueFlags();
      rogue.idx = -1; rogue.announced = false;
      var list = nodes();
      if (!list || list.length < 2) return;
      var open = [];
      for (var i = 0; i < list.length; i++) {
        try { if (list[i] && !list[i].connected) open.push(i); } catch (_) {}
      }
      if (!open.length) return;
      var pref = [];
      for (var k = 0; k < open.length; k++) {
        try { if (list[open[k]].state !== 'surge') pref.push(open[k]); } catch (_) {}
      }
      var pool = pref.length ? pref : open;
      var pick = pool[Math.floor(Math.random() * pool.length) % pool.length];
      try {
        list[pick].rogueMusic = true;
        if (typeof list[pick].stateTimer === 'number' && isFinite(list[pick].stateTimer)) {
          list[pick].stateTimer = Math.min(list[pick].stateTimer, 1.6);
        } else {
          list[pick].stateTimer = 1.6;
        }
      } catch (_) {}
      rogue.idx = pick;
      rogue.stage = stg;
      try { rogueLastPoll = now_s(); } catch (_) {}
      try {
        if (typeof refreshNodeColors === 'function') refreshNodeColors();
      } catch (_) {}
      paintRogueLabel();
    } catch (_) {}
  }
  function pollRogue(extraBoost) {
    try {
      var n = rogueNode();
      if (!n) return;
      var tnow = now_s();
      var last = rogueLastPoll || tnow;
      var dt = tnow - last;
      if (!(dt > 0)) dt = 0.2;
      if (dt > 1.0) dt = 1.0;
      rogueLastPoll = tnow;
      var s = read();
      try { if (!s.active) return; } catch (_) { return; }
      try {
        if (n.connected) return;
        if (typeof n.stateTimer !== 'number' || !isFinite(n.stateTimer)) return;
        var extra = dt * (extraBoost || 1.0);
        n.stateTimer -= extra;
      } catch (_) {}
    } catch (_) {}
  }
  function startRoguePoll() {
    try {
      if (roguePollTimer) return;
      rogueLastPoll = now_s();
      roguePollTimer = setInterval(function () {
        try { pollRogue(1.0); } catch (_) {}
        try { paintRogueLabel(); } catch (_) {}
      }, 200);
    } catch (_) {}
  }
  function rogueDescribe() {
    try {
      var n = rogueNode();
      if (!n) {
        if (rogue.runCaptures > 0) return 'Rogue: cashed x' + rogue.runCaptures;
        return 'Rogue: —';
      }
      var st = 'ready';
      try { st = String(n.state || 'ready'); } catch (_) {}
      return 'Rogue #' + (rogue.idx + 1) + ' ' + st + ' · 3x';
    } catch (_) { return 'Rogue: —'; }
  }

  /* panel + toggle */
  var musicToastWrap = null;
  function ensureMusicToasts() {
    try {
      if (musicToastWrap && musicToastWrap.parentElement) return musicToastWrap;
      musicToastWrap = document.createElement('div');
      musicToastWrap.id = 'aiex-music-toast-wrap';
      musicToastWrap.setAttribute('aria-live', 'polite');
      Object.assign(musicToastWrap.style, {
        position: 'absolute', left: '12px', bottom: '56px', zIndex: '29',
        display: 'flex', flexDirection: 'column', gap: '6px',
        maxWidth: 'min(320px, 70%)', pointerEvents: 'none'
      });
      var host = null;
      try { host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body; } catch (_) { host = document.body; }
      host.appendChild(musicToastWrap);
      return musicToastWrap;
    } catch (_) { return null; }
  }
  function musicToast(title, body) {
    try {
      var wrap = ensureMusicToasts();
      if (!wrap) return;
      var el = document.createElement('div');
      Object.assign(el.style, {
        background: 'rgba(30,10,50,0.92)', border: '1px solid #c084fc', borderRadius: '10px',
        color: '#faf5ff', padding: '8px 12px', font: '600 12px/1.4 system-ui', pointerEvents: 'auto',
        boxShadow: '0 6px 24px rgba(0,0,0,0.45)'
      });
      var strong = document.createElement('div');
      strong.textContent = String(title);
      strong.style.color = '#e9d5ff';
      el.appendChild(strong);
      if (body) {
        var sub = document.createElement('div');
        sub.textContent = String(body);
        sub.style.fontWeight = '400';
        sub.style.color = '#f5d0fe';
        el.appendChild(sub);
      }
      wrap.appendChild(el);
      while (wrap.children.length > 3) { try { wrap.removeChild(wrap.firstChild); } catch (_) { break; } }
      setTimeout(function () { try { if (el.parentElement) el.remove(); } catch (_) {} }, 3400);
    } catch (_) {}
  }
  var musicPanel = null; var musicToggleBtn = null; var musicRogueEl = null; var musicStateEl = null;
  function paintMusicPanel() {
    try {
      var s = read();
      if (musicRogueEl) setText(musicRogueEl, rogueDescribe());
      if (musicStateEl) {
        var urg = urgencyOf(s);
        var tag = !musicOn() ? 'music OFF' : (baseMuted() ? 'muted (base)' : (!s.active ? 'menu pad' : (urg === 2 ? 'URGENT pulse' : (urg === 1 ? 'low-time pulse' : 'pulse x' + clamp(s.combo, 1, 5)))));
        setText(musicStateEl, '♪ ' + tag);
      }
      if (musicToggleBtn) setText(musicToggleBtn, musicOn() ? '♪ Music: ON' : '♪ Music: OFF');
    } catch (_) {}
  }
  function paintRogueLabel() { try { paintMusicPanel(); } catch (_) {} }
  function buildMusicPanel() {
    try {
      if (musicPanel && musicPanel.parentElement) { paintMusicPanel(); return; }
      musicPanel = document.createElement('div');
      musicPanel.id = 'aiex-music-panel';
      Object.assign(musicPanel.style, {
        position: 'absolute', left: '12px', top: '12px', zIndex: '28',
        display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'stretch',
        maxWidth: 'min(300px, 60%)'
      });
      musicToggleBtn = document.createElement('button');
      musicToggleBtn.type = 'button';
      musicToggleBtn.id = 'aiex-music-toggle';
      musicToggleBtn.title = 'Toggle adaptive music (M)';
      Object.assign(musicToggleBtn.style, {
        minHeight: '36px', padding: '6px 10px', border: '1px solid #c084fc',
        borderRadius: '8px', color: '#faf5ff', background: 'rgba(30,10,50,0.85)',
        font: '600 12px system-ui', cursor: 'pointer'
      });
      musicToggleBtn.addEventListener('click', function (e) {
        try { if (e && e.stopPropagation) e.stopPropagation(); } catch (_) {}
        try { armGesture(); } catch (_) {}
        toggleMusic();
      });
      musicPanel.appendChild(musicToggleBtn);
      musicRogueEl = document.createElement('div');
      musicRogueEl.id = 'aiex-music-rogue';
      musicRogueEl.style.cssText = 'color:#e9d5ff;font:600 11px system-ui;text-align:left';
      musicPanel.appendChild(musicRogueEl);
      musicStateEl = document.createElement('div');
      musicStateEl.id = 'aiex-music-state';
      musicStateEl.style.cssText = 'color:#c4b5fd;font:600 11px system-ui;text-align:left';
      musicPanel.appendChild(musicStateEl);
      var host = null;
      try { host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body; } catch (_) { host = document.body; }
      host.appendChild(musicPanel);
      paintMusicPanel();
      setInterval(function () { try { paintMusicPanel(); } catch (_) {} }, 1000);
    } catch (_) {}
  }
  function toggleMusic() {
    try {
      musicSet.enabled = !musicSet.enabled;
      musicSet.lastToggle = Date.now();
      saveSet();
      try {
        if (musicSet.enabled) { armGesture(); }
        else { try { if (musicBus) musicBus.gain.value = 0; } catch (_) {} }
      } catch (_) {}
      try { if (musicBus && musicSet.enabled) musicBus.gain.value = MUSIC_CEIL; } catch (_) {}
      paintMusicPanel();
      musicToast(musicSet.enabled ? '♪ Music ON' : '♪ Music OFF',
        musicSet.enabled ? 'Adaptive layers resume (menu pad + pulse + arp).' : 'Stings and layers silenced. Base SFX untouched.');
    } catch (_) {}
  }
  function installMusicKeys() {
    try {
      window.addEventListener('keydown', function (e) {
        try {
          if (!e) return;
          if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
          if (e.code === 'KeyM') { toggleMusic(); }
        } catch (_) {}
      });
    } catch (_) {}
  }
  /* run report */
  var musicReportEl = null;
  function showMusicReport() {
    try {
      var over = $('TEMPLATE-4weird-game-over-screen');
      if (!over) return;
      if (!musicReportEl) {
        musicReportEl = document.createElement('div');
        musicReportEl.id = 'aiex-music-report';
        musicReportEl.style.cssText = 'margin:8px auto 0;max-width:440px;color:#e9d5ff;font:400 12px/1.6 system-ui;text-align:center';
        over.appendChild(musicReportEl);
      }
      var s = read();
      musicReportEl.textContent = 'Music report — rogue captures: ' + rogue.runCaptures +
        ' (+' + rogue.runBonus + ' bonus) · surge zaps: ' + musicStat.surgeZaps +
        ' · thuds: ' + musicStat.thuds + ' · fanfares: ' + musicStat.fanfares +
        ' · urgent bars: ' + musicStat.urgentBars + ' · final score: ' + s.score;
    } catch (_) {}
  }
  function resetRunCounters() {
    try {
      rogue.runCaptures = 0; rogue.runBonus = 0;
      if (musicReportEl) { try { musicReportEl.textContent = ''; } catch (_) {} }
    } catch (_) {}
  }

  /* hooks */
  function installHooks() {
    try {
      hook('setupStageNodes', function (orig, stg) {
        var result = null;
        try { result = orig(stg); } catch (_) { return result; }
        try {
          electRogue(typeof stg === 'number' ? stg : read().stage);
          var n = rogueNode();
          if (n) {
            var label = 'unknown';
            try { label = String(n.label || ('node #' + (rogue.idx + 1))); } catch (_) {}
            announceBanner('Stage ' + rogue.stage + ' live — ROGUE node ' + label + ' pays TRIPLE but cycles 2x fast!');
            musicToast('◆ Rogue Node live', label + ' pays 3x — watch it flicker twice as fast.');
          }
        } catch (_) {}
        return result;
      });
      hook('refreshNodeColors', function (orig) {
        var result = null;
        try { result = orig(); } catch (_) { return result; }
        try {
          var n = rogueNode();
          if (n && n.mesh && n.mesh.material) {
            try {
              if (!n.connected) {
                n.mesh.material.color.setHex(0xd946ef);
                n.mesh.material.emissive.setHex(0x701a75);
              }
            } catch (_) {}
          }
        } catch (_) {}
        return result;
      });
      hook('connectNode', function (orig, node) {
        var before = read();
        var wasRogue = false;
        var wasSurge = false;
        var wasFirewall = false;
        try {
          wasRogue = !!(node && node.rogueMusic && !node.connected);
          wasSurge = !!(node && node.state === 'surge');
          wasFirewall = !!(node && node.state === 'firewall');
        } catch (_) {}
        var result = null;
        try { result = orig(node); } catch (_) { return result; }
        try {
          var after = read();
          var progressed = (after.connected !== before.connected) || (after.score !== before.score);
          if (!progressed) {
            return result;
          }
          if (wasFirewall) {
            try { firewallThud(); } catch (_) {}
            paintMusicPanel();
            return result;
          }
          if (wasRogue) {
            var delta = after.score - before.score;
            if (delta > 0) {
              var extra = delta * 2;
              try {
                rogue.captures++; rogue.bonus += extra;
                rogue.runCaptures++; rogue.runBonus += extra;
                musicStat.rogueCaptures++; musicStat.rogueBonus += extra;
                saveStat();
              } catch (_) {}
              try {
                score += extra;
                if (typeof updateHUD === 'function') updateHUD();
              } catch (_) {}
              try {
                var lbl = 'rogue';
                try { lbl = String((node && node.label) || ('node #' + (rogue.idx + 1))); } catch (_) {}
                announceBanner('ROGUE LINKED ' + lbl + ' (+' + (delta + extra) + ' TRIPLE, x' + after.combo + ')');
                musicToast('◆ Rogue cashed 3x!', lbl + ' +' + (delta + extra) + ' pts (was +' + delta + ').');
              } catch (_) {}
              try { rogueChime(); } catch (_) {}
            } else {
              try { linkBlip(after.combo); } catch (_) {}
            }
            paintMusicPanel();
            return result;
          }
          if (wasSurge) { try { surgeZap(); } catch (_) {} }
          else { try { linkBlip(after.combo); } catch (_) {} }
          try {
            var s2 = read();
            if (s2.connected >= s2.total && s2.total > 0) {
              try { stageFanfare(); } catch (_) {}
              if (rogue.runCaptures > 0) {
                try { musicToast('♪ Stage clear', 'Rogue bonus banked: +' + rogue.runBonus + ' this run.'); } catch (_) {}
              }
            }
          } catch (_) {}
          paintMusicPanel();
        } catch (_) {}
        return result;
      });
      hook('resetGame', function (orig) {
        var result = null;
        try { result = orig(); } catch (_) { return result; }
        try {
          resetRunCounters();
          try { musicStat.runs++; saveStat(); } catch (_) {}
          try {
            electRogue(read().stage || 1);
            announceBanner('Connect Blue nodes · Gold Surge +2s · ◆ ROGUE pays 3x · Avoid Red Firewalls!');
          } catch (_) {}
          paintMusicPanel();
        } catch (_) {}
        return result;
      });
      hook('endGame', function (orig) {
        var result = null;
        try { result = orig(); } catch (_) { return result; }
        try { showMusicReport(); } catch (_) {}
        try { saveStat(); } catch (_) {}
        try { paintMusicPanel(); } catch (_) {}
        return result;
      });
    } catch (_) {}
  }

  /* ---------------- boot ---------------- */
  function bootMusic() {
    try {
      installGestureGate();
      installDuck();
      buildMusicPanel();
      installMusicKeys();
      installHooks();
      startRoguePoll();
      try { electRogue(read().stage || 1); } catch (_) {}
      paintMusicPanel();
      try {
        window.__aiExpeditionMusic.ready = true;
        window.__aiExpeditionMusic.toggle = toggleMusic;
        window.__aiExpeditionMusic.rogue = function () {
          try { return { idx: rogue.idx, stage: rogue.stage, runCaptures: rogue.runCaptures, runBonus: rogue.runBonus }; } catch (_) { return null; }
        };
      } catch (_) {}
    } catch (_) {}
  }
  try {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { try { bootMusic(); } catch (_) {} }, { once: true });
    } else {
      bootMusic();
    }
  } catch (_) {
    try { bootMusic(); } catch (_) {}
  }
})();
