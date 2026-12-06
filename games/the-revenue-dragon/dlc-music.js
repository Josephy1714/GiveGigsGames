// The Revenue Dragon - DLC Music Module (v1): adaptive dark-fantasy score + Execution Window.
// Loads AFTER dlc-systems.js. Wraps globals only; never touches base files.
// (1) Zero-asset WebAudio engine: menu drone, duel layer following boss HP +
// hearts, breath-telegraph warning, player-hit thud, per-tier victory fanfare.
// (2) ONE content addition: Execution Window - first time boss HP drops below
// 15% each fight, beam-hit score gains double for 10s (poll + bonus + banner).
// (3) Music toggle button + run-report line. try/catch everywhere; silent bail.
(function () {
  'use strict';
  if (window.__revenueDragonMusic) return;
  window.__revenueDragonMusic = { version: 1 };
  try {
    if (typeof window.resetRun !== 'function' || typeof window.endBattle !== 'function') return;
    if (typeof window.damagePlayer !== 'function' || typeof window.updateHUD !== 'function') return;
  } catch (_) { return; }

  function $(id) { try { return document.getElementById(id); } catch (_) { return null; } }
  function read() {
    try {
      return {
        tier: (typeof tier !== 'undefined') ? tier : 1,
        score: (typeof score !== 'undefined') ? score : 0,
        hp: (typeof dragonHP !== 'undefined') ? dragonHP : 100,
        maxHp: (typeof dragonMaxHP !== 'undefined') ? dragonMaxHP : 100,
        hearts: (typeof hearts !== 'undefined') ? hearts : 3,
        phase: (typeof breathPhase !== 'undefined') ? breathPhase : 'idle',
        active: (typeof gameActive !== 'undefined') ? gameActive : false
      };
    } catch (_) {
      return { tier: 1, score: 0, hp: 100, maxHp: 100, hearts: 3, phase: 'idle', active: false };
    }
  }
  function baseMuted() {
    try { if (typeof isMuted !== 'undefined') return !!isMuted; } catch (_) {}
    return false;
  }
  function storeGet(key, fallback) {
    try {
      var raw = null;
      try { raw = localStorage.getItem(key); } catch (_) { return fallback; }
      if (!raw) return fallback;
      var p = JSON.parse(raw);
      return (p !== undefined) ? p : fallback;
    } catch (_) { return fallback; }
  }
  function storeSet(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {} }
  function clampNum(v, lo, hi) {
    try {
      var n = Number(v);
      if (!isFinite(n)) return lo;
      if (n < lo) return lo;
      if (n > hi) return hi;
      return n;
    } catch (_) { return lo; }
  }

  var ENABLED_KEY = 'rdragon-music-enabled-v1';
  var REPORT_KEY = 'rdragon-music-report-v1';
  var musicOn = storeGet(ENABLED_KEY, true);
  if (musicOn !== false && musicOn !== true) musicOn = true;
  var lastReport = storeGet(REPORT_KEY, null);

  // Musical data: dark-fantasy minor colours per tier, lifted in triumph.
  var DRONE_ROOTS = [55, 58.27, 61.74, 55, 49];
  var TIER_SCALES = {
    1: [110, 130.81, 146.83, 164.81, 196, 220, 246.94, 293.66],
    2: [116.54, 138.59, 155.56, 174.61, 207.65, 233.08, 261.63, 311.13],
    3: [123.47, 146.83, 164.81, 185, 220, 246.94, 277.18, 329.63]
  };
  var TRIUMPH_SCALES = {
    1: [110, 138.59, 164.81, 196, 220, 277.18, 329.63, 440],
    2: [116.54, 146.83, 174.61, 207.65, 233.08, 293.66, 349.23, 466.16],
    3: [123.47, 155.56, 185, 220, 246.94, 311.13, 369.99, 493.88]
  };
  var BASS_LINES = {
    1: [0, 0, 3, 2, 0, 4, 2, 3],
    2: [0, 2, 0, 4, 3, 2, 4, 5],
    3: [0, 3, 2, 4, 0, 5, 4, 2]
  };
  var FANFARES = {
    1: [220, 261.63, 329.63, 440, 523.25, 659.25],
    2: [233.08, 277.18, 349.23, 466.16, 554.37, 698.46],
    3: [246.94, 293.66, 369.99, 493.88, 587.33, 739.99]
  };
  var DANGER_PULSE = [660, 523.25, 660, 415.3];
  var WARN_TICKS = [880, 932.33, 987.77, 1046.5];

  var S = {
    ctx: null, master: null, musicBus: null, sfxBus: null, ducked: false,
    unlocked: false, drone: null, warnNodes: null, dangerOn: false,
    step: 0, nextStepTime: 0, intensity: 0.4, triumph: false,
    lastPhase: 'idle', lastHearts: 3, lastTier: 1
  };
  var EXEC = {
    armed: true, live: false, endsAt: 0, lastScore: 0,
    bonus: 0, triggers: 0, announced: false, lastHp: 100
  };

  function ensureCtx() {
    try {
      if (S.ctx) {
        try { if (S.ctx.state === 'suspended' && S.unlocked) S.ctx.resume(); } catch (_) {}
        return S.ctx;
      }
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      var ctx = new AC();
      S.ctx = ctx;
      S.master = ctx.createGain();
      S.master.gain.value = 0.9;
      S.master.connect(ctx.destination);
      S.musicBus = ctx.createGain();
      S.musicBus.gain.value = musicOn ? 0.16 : 0.0;
      S.musicBus.connect(S.master);
      S.sfxBus = ctx.createGain();
      S.sfxBus.gain.value = 0.5;
      S.sfxBus.connect(S.master);
      S.nextStepTime = ctx.currentTime + 0.15;
      try { if (ctx.state === 'suspended' && S.unlocked) ctx.resume(); } catch (_) {}
      return ctx;
    } catch (_) { return null; }
  }
  function effMuted() {
    try { if (baseMuted()) return true; } catch (_) {}
    try { if (!musicOn) return true; } catch (_) {}
    return false;
  }
  function applyMute() {
    try {
      if (!S.ctx || !S.musicBus || !S.sfxBus) return;
      var t = S.ctx.currentTime;
      var m = effMuted() || (document.hidden && false);
      S.musicBus.gain.cancelScheduledValues(t);
      S.musicBus.gain.setTargetAtTime(m ? 0.0 : (S.ducked ? 0.05 : 0.16), t, 0.08);
      S.sfxBus.gain.cancelScheduledValues(t);
      S.sfxBus.gain.setTargetAtTime(baseMuted() ? 0.0 : 0.5, t, 0.05);
    } catch (_) {}
  }
  function applyDuck() {
    try {
      S.ducked = !!document.hidden;
      if (!S.ctx || !S.musicBus) return;
      var t = S.ctx.currentTime;
      S.musicBus.gain.cancelScheduledValues(t);
      if (effMuted()) S.musicBus.gain.setTargetAtTime(0.0, t, 0.1);
      else S.musicBus.gain.setTargetAtTime(S.ducked ? 0.05 : 0.16, t, 0.12);
    } catch (_) {}
  }
  function unlock() {
    try {
      if (S.unlocked && S.ctx) {
        try { if (S.ctx.state === 'suspended') S.ctx.resume(); } catch (_) {}
        return;
      }
      S.unlocked = true;
      ensureCtx();
      applyMute();
      startDrone();
    } catch (_) {}
  }

  function startDrone() {
    try {
      return;
      var ctx = ensureCtx();
      if (!ctx || S.drone) return;
      var g = ctx.createGain();
      g.gain.value = 0.0;
      var lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 320; lp.Q.value = 0.7;
      lp.connect(g); g.connect(S.musicBus);
      var oscs = [];
      var roots = [55, 55 * 1.5, 110.3];
      for (var i = 0; i < roots.length; i++) {
        try {
          var o = ctx.createOscillator();
          o.type = (i === 2) ? 'triangle' : 'sawtooth';
          o.frequency.value = roots[i];
          o.detune.value = (i - 1) * 4;
          o.connect(lp);
          o.start();
          oscs.push(o);
        } catch (_) {}
      }
      var lfo = null;
      try {
        lfo = ctx.createOscillator();
        lfo.type = 'sine'; lfo.frequency.value = 0.07;
        var lg = ctx.createGain(); lg.gain.value = 90;
        lfo.connect(lg); lg.connect(lp.frequency);
        lfo.start();
      } catch (_) {}
      var t = ctx.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setTargetAtTime(0.5, t, 1.2);
      S.drone = { gain: g, filter: lp, oscs: oscs, lfo: lfo };
    } catch (_) {}
  }
  function stopDrone() {
    try {
      if (!S.drone || !S.ctx) return;
      var d = S.drone; S.drone = null;
      var t = S.ctx.currentTime;
      try { d.gain.gain.setTargetAtTime(0.0, t, 0.4); } catch (_) {}
      setTimeout(function () {
        try {
          for (var i = 0; i < d.oscs.length; i++) { try { d.oscs[i].stop(); } catch (_) {} }
          try { if (d.lfo) d.lfo.stop(); } catch (_) {}
          try { d.gain.disconnect(); } catch (_) {}
        } catch (_) {}
      }, 1600);
    } catch (_) {}
  }
  function retuneDrone(tier, triumph) {
    try {
      if (!S.drone || !S.ctx) return;
      var idx = clampNum(Math.round(tier) - 1, 0, 4);
      var root = DRONE_ROOTS[idx] || 55;
      var t = S.ctx.currentTime;
      var targets = triumph
        ? [root, root * 2, root * 2.52]
        : [root, root * 1.5, root * 2.0];
      for (var i = 0; i < S.drone.oscs.length && i < targets.length; i++) {
        try { S.drone.oscs[i].frequency.setTargetAtTime(targets[i], t, 0.6); } catch (_) {}
      }
      try { S.drone.filter.frequency.setTargetAtTime(triumph ? 900 : 320, t, 0.8); } catch (_) {}
    } catch (_) {}
  }

  function pluck(freq, t, dur, vol, type) {
    try {
      var ctx = S.ctx;
      if (!ctx || !S.musicBus) return;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = type || 'triangle';
      o.frequency.setValueAtTime(Math.max(20, freq), t);
      g.gain.setValueAtTime(0.0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(S.musicBus);
      o.start(t);
      try { o.stop(t + dur + 0.05); } catch (_) {}
    } catch (_) {}
  }
  function bassHit(freq, t, dur, vol) {
    try {
      var ctx = S.ctx;
      if (!ctx || !S.musicBus) return;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      var f = ctx.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(Math.max(20, freq), t);
      f.type = 'lowpass'; f.frequency.value = 240; f.Q.value = 0.8;
      g.gain.setValueAtTime(0.0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(f); f.connect(g); g.connect(S.musicBus);
      o.start(t);
      try { o.stop(t + dur + 0.05); } catch (_) {}
    } catch (_) {}
  }
  function hatTick(t, vol) {
    try {
      var ctx = S.ctx;
      if (!ctx || !S.musicBus) return;
      var len = Math.floor(ctx.sampleRate * 0.03);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var hp = ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 6500;
      var g = ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
      src.connect(hp); hp.connect(g); g.connect(S.musicBus);
      src.start(t);
    } catch (_) {}
  }
  function stepDur(intensity, triumph) {
    try {
      var base = 0.30 - clampNum(intensity, 0, 1) * 0.12;
      if (triumph) base *= 0.92;
      return Math.max(0.14, base);
    } catch (_) { return 0.26; }
  }
  function playStep(st, s) {
    try {
      var ctx = S.ctx;
      if (!ctx) return;
      var tierKey = (s.tier >= 3) ? 3 : (s.tier === 2 ? 2 : 1);
      var scale = S.triumph ? (TRIUMPH_SCALES[tierKey] || TRIUMPH_SCALES[1]) : (TIER_SCALES[tierKey] || TIER_SCALES[1]);
      var line = BASS_LINES[tierKey] || BASS_LINES[1];
      var t = S.nextStepTime;
      var idx = st % 8;
      var deg = line[idx % line.length] || 0;
      var bassFreq = (scale[0] / 2) * Math.pow(2, deg / 7);
      bassHit(bassFreq, t, stepDur(S.intensity, S.triumph) * 1.8, 0.20);
      var arpDeg = (st * 3 + (S.triumph ? 2 : 0)) % scale.length;
      var arpFreq = scale[arpDeg] * (S.triumph ? 2 : 1);
      pluck(arpFreq, t, 0.34, S.triumph ? 0.11 : 0.075, 'triangle');
      if (idx === 4) pluck(scale[4] * (S.triumph ? 2 : 1), t + 0.02, 0.4, 0.06, 'sine');
      if (S.intensity > 0.55 || S.triumph) hatTick(t, S.triumph ? 0.05 : 0.03);
      if (S.dangerOn && (st % 2 === 0)) {
        try {
          var dp = DANGER_PULSE[(st / 2) % DANGER_PULSE.length | 0] || 660;
          pluck(dp, t + stepDur(S.intensity, S.triumph) / 2, 0.16, 0.09, 'square');
        } catch (_) {}
      }
    } catch (_) {}
  }
  function schedulerTick() {
    try {
      if (!S.ctx || !S.unlocked || effMuted() || S.ducked) {
        try { if (S.ctx) S.nextStepTime = Math.max(S.nextStepTime, S.ctx.currentTime + 0.1); } catch (_) {}
        return;
      }
      var s = read();
      var ahead = S.ctx.currentTime + 0.35;
      var guard = 0;
      while (S.nextStepTime < ahead && guard < 8) {
        guard++;
        try {
          if (s.active) playStep(S.step, s);
          else {
            if (S.step % 4 === 0) {
              var tierKey = (s.tier >= 3) ? 3 : (s.tier === 2 ? 2 : 1);
              var sc = TIER_SCALES[tierKey] || TIER_SCALES[1];
              pluck(sc[0] / 2, S.nextStepTime, 1.4, 0.05, 'sine');
              if (S.step % 8 === 4) pluck(sc[4] / 2, S.nextStepTime, 1.2, 0.04, 'sine');
            }
          }
        } catch (_) {}
        S.nextStepTime += stepDur(S.intensity, S.triumph);
        S.step = (S.step + 1) % 64;
      }
    } catch (_) {}
  }
  function updateAdaptive(s) {
    try {
      var frac = 1;
      try { frac = (s.maxHp > 0) ? clampNum(s.hp / s.maxHp, 0, 1) : 1; } catch (_) { frac = 1; }
      var target = 0.35 + (1 - frac) * 0.55;
      if (!s.active) target = 0.22;
      if (s.phase === 'firing') target = Math.min(1, target + 0.15);
      if (EXEC.live) target = Math.min(1, target + 0.1);
      S.intensity += (target - S.intensity) * 0.25;
      var tri = !!s.active && frac <= 0.30;
      if (tri !== S.triumph) {
        S.triumph = tri;
        try { retuneDrone(s.tier, tri); } catch (_) {}
      }
      var danger = !!s.active && (s.hearts <= 1) && frac > 0;
      if (danger !== S.dangerOn) S.dangerOn = danger;
      S.lastHearts = s.hearts; S.lastTier = s.tier;
      try { paintToggle(); } catch (_) {}
      try { paintExecClock(); } catch (_) {}
      if (s.phase !== S.lastPhase) {
        try {
          if (s.phase === 'telegraph') startWarning();
          else stopWarning();
        } catch (_) {}
        S.lastPhase = s.phase;
      }
    } catch (_) {}
  }

  function startWarning() {
    try {
      var ctx = ensureCtx();
      if (!ctx || S.warnNodes || effMuted()) return;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = 'square';
      o.frequency.value = WARN_TICKS[0];
      g.gain.value = 0.0;
      o.connect(g); g.connect(S.sfxBus);
      o.start();
      var t = ctx.currentTime;
      g.gain.setTargetAtTime(0.10, t, 0.03);
      var k = 0;
      var iv = setInterval(function () {
        try {
          k = (k + 1) % WARN_TICKS.length;
          o.frequency.setTargetAtTime(WARN_TICKS[k], ctx.currentTime, 0.03);
          if (!S.warnNodes || S.warnNodes.dead) { try { clearInterval(iv); } catch (_) {} }
        } catch (_) { try { clearInterval(iv); } catch (_) {} }
      }, 130);
      S.warnNodes = { osc: o, gain: g, iv: iv, dead: false };
    } catch (_) {}
  }
  function stopWarning() {
    try {
      if (!S.warnNodes) return;
      var w = S.warnNodes; S.warnNodes = null;
      w.dead = true;
      try { clearInterval(w.iv); } catch (_) {}
      try {
        var t = S.ctx ? S.ctx.currentTime : 0;
        w.gain.gain.setTargetAtTime(0.0, t, 0.04);
      } catch (_) {}
      setTimeout(function () {
        try { w.osc.stop(); } catch (_) {}
        try { w.osc.disconnect(); } catch (_) {}
        try { w.gain.disconnect(); } catch (_) {}
      }, 350);
    } catch (_) {}
  }
  function thud() {
    try {
      if (baseMuted()) return;
      var ctx = ensureCtx();
      if (!ctx || !S.unlocked) return;
      var t = ctx.currentTime;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(130, t);
      o.frequency.exponentialRampToValueAtTime(34, t + 0.28);
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      o.connect(g); g.connect(S.sfxBus);
      o.start(t);
      try { o.stop(t + 0.34); } catch (_) {}
      var o2 = ctx.createOscillator();
      var g2 = ctx.createGain();
      o2.type = 'sawtooth';
      o2.frequency.setValueAtTime(90, t);
      o2.frequency.exponentialRampToValueAtTime(45, t + 0.18);
      g2.gain.setValueAtTime(0.16, t);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o2.connect(g2); g2.connect(S.sfxBus);
      o2.start(t);
      try { o2.stop(t + 0.22); } catch (_) {}
    } catch (_) {}
  }
  function fanfare(tier) {
    try {
      if (baseMuted()) return;
      var ctx = ensureCtx();
      if (!ctx || !S.unlocked) return;
      var key = (tier >= 3) ? 3 : (tier === 2 ? 2 : 1);
      var seq = FANFARES[key] || FANFARES[1];
      var t0 = ctx.currentTime + 0.03;
      for (var i = 0; i < seq.length; i++) {
        (function (n, f) {
          try {
            var t = t0 + n * 0.11;
            var o = ctx.createOscillator();
            var g = ctx.createGain();
            var o2 = ctx.createOscillator();
            var g2 = ctx.createGain();
            o.type = 'triangle'; o.frequency.setValueAtTime(f, t);
            o2.type = 'sine'; o2.frequency.setValueAtTime(f * 2, t);
            g.gain.setValueAtTime(0.0, t);
            g.gain.linearRampToValueAtTime(0.22, t + 0.015);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
            g2.gain.setValueAtTime(0.0, t);
            g2.gain.linearRampToValueAtTime(0.07, t + 0.015);
            g2.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
            o.connect(g); g.connect(S.sfxBus);
            o2.connect(g2); g2.connect(S.sfxBus);
            o.start(t); o2.start(t);
            try { o.stop(t + 0.46); } catch (_) {}
            try { o2.stop(t + 0.34); } catch (_) {}
            if (n === seq.length - 1) {
              var tail = ctx.createOscillator();
              var tg = ctx.createGain();
              tail.type = 'triangle';
              tail.frequency.setValueAtTime(f * 1.5, t + 0.11);
              tg.gain.setValueAtTime(0.0, t + 0.11);
              tg.gain.linearRampToValueAtTime(0.14, t + 0.13);
              tg.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
              tail.connect(tg); tg.connect(S.sfxBus);
              tail.start(t + 0.11);
              try { tail.stop(t + 0.85); } catch (_) {}
            }
          } catch (_) {}
        })(i, seq[i]);
      }
    } catch (_) {}
  }
  function defeatSting() {
    try {
      if (baseMuted()) return;
      var ctx = ensureCtx();
      if (!ctx || !S.unlocked) return;
      var t0 = ctx.currentTime + 0.02;
      var seq = [196, 164.81, 130.81, 98];
      for (var i = 0; i < seq.length; i++) {
        (function (n, f) {
          try {
            var t = t0 + n * 0.22;
            var o = ctx.createOscillator();
            var g = ctx.createGain();
            o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t);
            var lp = ctx.createBiquadFilter();
            lp.type = 'lowpass'; lp.frequency.value = 700;
            g.gain.setValueAtTime(0.0, t);
            g.gain.linearRampToValueAtTime(0.14, t + 0.02);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
            o.connect(lp); lp.connect(g); g.connect(S.sfxBus);
            o.start(t);
            try { o.stop(t + 0.55); } catch (_) {}
          } catch (_) {}
        })(i, seq[i]);
      }
    } catch (_) {}
  }

  var toggleBtn = null;
  function hostEl() {
    try {
      var c = $('TEMPLATE-4weird-gameCanvas');
      if (c && c.parentElement) return c.parentElement;
    } catch (_) {}
    try { return document.body; } catch (_) { return null; }
  }
  function buildToggle() {
    try {
      if (toggleBtn) return;
      var slot = $('drawer-audio-slot');
      var host = slot || hostEl();
      if (!host) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.id = 'rdragon-music-toggle';
      b.setAttribute('aria-label', 'Toggle adaptive music');
      b.setAttribute('aria-pressed', musicOn ? 'true' : 'false');
      if (slot) {
        b.className = 'rd-drawer-btn rd-drawer-btn-music';
      } else {
        try {
          Object.assign(b.style, {
            position: 'absolute', left: '12px', bottom: '12px', zIndex: '32',
            minHeight: '36px', padding: '6px 12px', borderRadius: '9px',
            border: '1px solid #a78bfa', background: 'rgba(15,10,40,0.88)',
            color: '#ede9fe', font: '600 12px system-ui', cursor: 'pointer'
          });
        } catch (_) {}
      }
      b.addEventListener('click', function (e) {
        try {
          e.stopPropagation();
          musicOn = !musicOn;
          storeSet(ENABLED_KEY, musicOn);
          if (musicOn) { try { unlock(); } catch (_) {} }
          applyMute();
          paintToggle();
        } catch (_) {}
      });
      host.appendChild(b);
      toggleBtn = b;
      paintToggle();
    } catch (_) {}
  }
  function paintToggle() {
    try {
      if (!toggleBtn) return;
      var s = read();
      var bits = [];
      try {
        bits.push(s.active ? 'duel' : 'menu');
        if (S.triumph && s.active) bits.push('triumph');
        if (S.dangerOn) bits.push('danger');
        if (EXEC.live) bits.push('2x ' + Math.max(0, Math.ceil((EXEC.endsAt - Date.now()) / 1000)) + 's');
      } catch (_) {}
      toggleBtn.textContent = (musicOn ? '🎵 Music: on' : '🎵 Music: off') + ' · ' + bits.join(' · ');
      toggleBtn.setAttribute('aria-pressed', musicOn ? 'true' : 'false');
      toggleBtn.title = musicOn
        ? 'Adaptive dragon score is ON (' + bits.join(', ') + '). Click to mute music (SFX follow the base mute).'
        : 'Adaptive dragon score is OFF. Click to re-enable.';
    } catch (_) {}
  }

  var execBanner = null;
  var execClock = null;
  function buildBanner() {
    try {
      if (execBanner) return;
      var host = hostEl();
      if (!host) return;
      var bar = document.createElement('div');
      bar.id = 'rdragon-music-exec-banner';
      bar.setAttribute('role', 'status');
      bar.setAttribute('aria-live', 'polite');
      try {
        Object.assign(bar.style, {
          position: 'absolute', left: '50%', top: '112px', transform: 'translateX(-50%)',
          zIndex: '33', display: 'none', alignItems: 'center', justifyContent: 'center', gap: '10px',
          background: 'linear-gradient(135deg, rgba(88,28,135,0.95), rgba(30,27,75,0.95))',
          border: '1px solid #f0abfc', borderRadius: '12px', color: '#fdf4ff',
          padding: '8px 14px', font: '700 12px/1.35 system-ui',
          boxShadow: '0 0 24px rgba(240,171,252,0.45)',
          maxWidth: 'calc(100% - 24px)', whiteSpace: 'normal', textAlign: 'center'
        });
      } catch (_) {}
      var label = document.createElement('span');
      label.id = 'rdragon-music-exec-label';
      label.textContent = '⚔️ EXECUTION WINDOW — beam score x2!';
      bar.appendChild(label);
      var clock = document.createElement('span');
      clock.id = 'rdragon-music-exec-clock';
      try { clock.style.cssText = 'font-weight:800;color:#fde047'; } catch (_) {}
      clock.textContent = '10s';
      bar.appendChild(clock);
      host.appendChild(bar);
      execBanner = bar;
      execClock = clock;
    } catch (_) {}
  }
  function showExecBanner() {
    try {
      buildBanner();
      if (!execBanner) return;
      execBanner.style.display = 'flex';
      paintExecClock();
    } catch (_) {}
  }
  function hideExecBanner() {
    try { if (execBanner) execBanner.style.display = 'none'; } catch (_) {}
  }
  function paintExecClock() {
    try {
      if (!execClock) return;
      if (!EXEC.live) return;
      var left = Math.max(0, Math.ceil((EXEC.endsAt - Date.now()) / 1000));
      execClock.textContent = left + 's';
    } catch (_) {}
  }
  function announceExec(tier) {
    try {
      showExecBanner();
      try {
        var feed = $('dragon-feed');
        if (feed) feed.textContent = '⚔️ EXECUTION WINDOW! Boss staggered — all beam score DOUBLED for 10s!';
      } catch (_) {}
      if (!musicOn || baseMuted()) return;
      var ctx = ensureCtx();
      if (!ctx || !S.unlocked) return;
      var t0 = ctx.currentTime + 0.02;
      var seq = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < seq.length; i++) {
        (function (n, f) {
          try {
            var t = t0 + n * 0.07;
            var o = ctx.createOscillator();
            var g = ctx.createGain();
            o.type = 'square'; o.frequency.setValueAtTime(f, t);
            g.gain.setValueAtTime(0.0, t);
            g.gain.linearRampToValueAtTime(0.08, t + 0.01);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
            o.connect(g); g.connect(S.sfxBus);
            o.start(t);
            try { o.stop(t + 0.2); } catch (_) {}
          } catch (_) {}
        })(i, seq[i]);
      }
    } catch (_) {}
  }

  var reportLine = null;
  function appendReport(won, tier, bonus, triggers) {
    try {
      var over = $('TEMPLATE-4weird-game-over-screen');
      if (!over) return;
      if (!reportLine) {
        reportLine = document.createElement('div');
        reportLine.id = 'rdragon-music-report-line';
        try {
          reportLine.style.cssText = 'margin:8px auto 0;max-width:440px;color:#e9d5ff;font:400 12px/1.6 system-ui;text-align:center';
        } catch (_) {}
        over.appendChild(reportLine);
      }
      var mode = won ? 'Triumph scored live' : 'Dirge in the menu drone';
      reportLine.textContent = '🎵 ' + mode + ' (tier ' + tier + ' motif) · ' +
        'Execution Windows: ' + triggers + ' · bonus +' + bonus +
        ' · music ' + (musicOn ? 'on' : 'muted');
      try { storeSet(REPORT_KEY, { won: !!won, tier: tier, bonus: bonus, triggers: triggers, at: Date.now() }); } catch (_) {}
      lastReport = { won: !!won, tier: tier, bonus: bonus };
    } catch (_) {}
  }

  function resetExec(reason) {
    try {
      EXEC.armed = true;
      EXEC.live = false;
      EXEC.endsAt = 0;
      EXEC.bonus = 0;
      EXEC.triggers = 0;
      EXEC.announced = false;
      try { EXEC.lastScore = read().score; } catch (_) { EXEC.lastScore = 0; }
      try { EXEC.lastHp = read().hp; } catch (_) { EXEC.lastHp = 100; }
      hideExecBanner();
      try { stopWarning(); } catch (_) {}
      S.triumph = false;
      S.dangerOn = false;
      S.lastPhase = 'idle';
    } catch (_) {}
  }
  function triggerExec(s) {
    try {
      EXEC.live = true;
      EXEC.armed = false;
      EXEC.announced = true;
      EXEC.triggers++;
      EXEC.endsAt = Date.now() + 10000;
      try { EXEC.lastScore = s.score; } catch (_) {}
      announceExec(s.tier);
      try { paintToggle(); } catch (_) {}
    } catch (_) {}
  }
  function expireExec() {
    try {
      EXEC.live = false;
      hideExecBanner();
      try {
        var feed = $('dragon-feed');
        if (feed && /EXECUTION WINDOW/.test(feed.textContent || '')) {
          var s = read();
          var frac = (s.maxHp > 0) ? Math.round((100 * s.hp) / s.maxHp) : 0;
          feed.textContent = 'Execution Window closed — boss at ' + frac + '% HP. Finish it!';
        }
      } catch (_) {}
      try { paintToggle(); } catch (_) {}
    } catch (_) {}
  }
  function pollExec() {
    try {
      var s = read();
      if (!s.active) {
        try { EXEC.lastScore = s.score; } catch (_) {}
        if (EXEC.live) expireExec();
        updateAdaptive(s);
        return;
      }
      var frac = 1;
      try { frac = (s.maxHp > 0) ? (s.hp / s.maxHp) : 1; } catch (_) { frac = 1; }
      if (EXEC.armed && !EXEC.live && frac < 0.15 && frac > 0 && s.hp > 0) {
        triggerExec(s);
        s = read();
      }
      if (EXEC.live) {
        if (Date.now() >= EXEC.endsAt || s.hp <= 0) {
          try { EXEC.lastScore = read().score; } catch (_) {}
          expireExec();
        } else {
          try {
            var now = read();
            var delta = now.score - EXEC.lastScore;
            if (delta > 0 && delta <= 2000 && typeof score !== 'undefined') {
              var add = Math.round(delta);
              score += add;
              EXEC.bonus += add;
              try { if (typeof updateHUD === 'function') updateHUD(); } catch (_) {}
            }
            EXEC.lastScore = read().score;
          } catch (_) { try { EXEC.lastScore = read().score; } catch (_) {} }
          paintExecClock();
        }
      } else {
        try { EXEC.lastScore = s.score; } catch (_) {}
      }
      try { EXEC.lastHp = s.hp; } catch (_) {}
      updateAdaptive(read());
    } catch (_) {}
  }

  function hook(name, fn) {
    try {
      var orig = window[name];
      if (typeof orig !== 'function') return;
      window[name] = function () {
        var args = [].slice.call(arguments);
        return fn.apply(null, [orig].concat(args));
      };
    } catch (_) {}
  }
  function syncBaseMuteBtn() {
    try {
      if (toggleBtn) paintToggle();
      applyMute();
    } catch (_) {}
  }

  try {
    hook('damagePlayer', function (orig, msg) {
      var out = orig(msg);
      try { thud(); } catch (_) {}
      try { updateAdaptive(read()); } catch (_) {}
      return out;
    });
  } catch (_) {}
  try {
    hook('resetRun', function (orig, newTier, keepScore) {
      var out = orig(newTier, keepScore);
      try { resetExec('reset'); } catch (_) {}
      try {
        var s = read();
        EXEC.lastScore = s.score;
        retuneDrone(s.tier, false);
        applyMute();
        paintToggle();
      } catch (_) {}
      return out;
    });
  } catch (_) {}
  try {
    hook('endBattle', function (orig, won) {
      var s0 = null;
      try { s0 = read(); } catch (_) { s0 = null; }
      var out = orig(won);
      try {
        stopWarning();
        if (EXEC.live) expireExec();
        var s = s0 || read();
        var tier = 1;
        try { tier = s.tier || 1; } catch (_) { tier = 1; }
        if (won) { try { fanfare(tier); } catch (_) {} }
        else { try { defeatSting(); } catch (_) {} }
        appendReport(!!won, tier, EXEC.bonus, EXEC.triggers);
      } catch (_) {}
      return out;
    });
  } catch (_) {}

  function installGestureGate() {
    try {
      var fire = function () { try { unlock(); } catch (_) {} };
      var evts = ['pointerdown', 'touchstart', 'keydown'];
      for (var i = 0; i < evts.length; i++) {
        try { window.addEventListener(evts[i], fire, { passive: true }); } catch (_) {
          try { window.addEventListener(evts[i], fire); } catch (_) {}
        }
      }
      try {
        var sb = $('TEMPLATE-4weird-start-btn');
        if (sb) sb.addEventListener('click', fire);
      } catch (_) {}
      try {
        var fb = $('btn-fire');
        if (fb) fb.addEventListener('pointerdown', fire);
      } catch (_) {}
    } catch (_) {}
  }
  function installVisibilityDuck() {
    try {
      document.addEventListener('visibilitychange', function () {
        try { applyDuck(); } catch (_) {}
      });
      window.addEventListener('pagehide', function () {
        try { applyDuck(); } catch (_) {}
      });
      window.addEventListener('blur', function () {
        try {
          S.ducked = true;
          applyMute();
        } catch (_) {}
      });
      window.addEventListener('focus', function () {
        try {
          S.ducked = !!document.hidden;
          applyMute();
        } catch (_) {}
      });
    } catch (_) {}
  }
  function installKeys() {
    try {
      window.addEventListener('keydown', function (e) {
        try {
          if (!e) return;
          if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
          if (e.code === 'KeyM') {
            musicOn = !musicOn;
            storeSet(ENABLED_KEY, musicOn);
            if (musicOn) { try { unlock(); } catch (_) {} }
            applyMute();
            paintToggle();
          }
        } catch (_) {}
      });
    } catch (_) {}
  }
  function installMuteSync() {
    try {
      var iv = setInterval(function () {
        try { applyMute(); } catch (_) {}
      }, 2500);
      try {
        if (iv && typeof iv.unref === 'function') iv.unref();
      } catch (_) {}
    } catch (_) {}
  }
  function bootReport() {
    try {
      if (!lastReport || typeof lastReport !== 'object') return;
      if (typeof lastReport.bonus !== 'number') return;
    } catch (_) {}
  }

  try {
    buildToggle();
    buildBanner();
    installGestureGate();
    installVisibilityDuck();
    installKeys();
    installMuteSync();
    bootReport();
    try { EXEC.lastScore = read().score; } catch (_) {}
    try { EXEC.lastHp = read().hp; } catch (_) {}
    try { setInterval(schedulerTick, 110); } catch (_) {}
    try { setInterval(pollExec, 200); } catch (_) {}
    try { setInterval(function () { try { syncBaseMuteBtn(); } catch (_) {} }, 3000); } catch (_) {}
  } catch (_) {}
})();
