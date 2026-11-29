// pmount-music v1: adaptive WebAudio soundtrack + Thermal Updraft event.
// Loads AFTER game.js AND dlc-systems.js. Standalone draft (outside repo).
// Adds: (1) menu pad, altitude-driven climb layer, stomp thump, jetpack
// whoosh, fall-gameover gliss (mute-aware, modest gains, gesture start,
// hidden duck); (2) Thermal Updraft: every 400m max opens 8s of double
// own-milestone medals; (3) music toggle + report line. IIFE, guarded.
(function () {
  'use strict';
  try {
    if (window.__pipelineMountainMusic) return;
    var NS = { version: 1, name: 'pmount-music' };
    try { window.__pipelineMountainMusic = NS; } catch (_) { return; }

    // ---------- tiny utils (all guarded) ----------
    function $(id) { try { return document.getElementById(id); } catch (_) { return null; } }
    function clamp(v, lo, hi) {
      try {
        v = Number(v); lo = Number(lo); hi = Number(hi);
        if (!isFinite(v)) v = lo; if (!isFinite(lo)) lo = 0; if (!isFinite(hi)) hi = 1;
        return v < lo ? lo : (v > hi ? hi : v);
      } catch (_) { return 0; }
    }
    function lerp(a, b, t) { try { return a + (b - a) * clamp(t, 0, 1); } catch (_) { return a; } }
    function nowMs() { try { return Date.now(); } catch (_) { return 0; } }
    function storeGet(key, fallback) {
      try {
        var raw = null;
        try { raw = localStorage.getItem(key); } catch (_) { return fallback; }
        if (raw === null || raw === undefined || raw === '') return fallback;
        try { var p = JSON.parse(raw); return (p === undefined) ? fallback : p; }
        catch (_) { return fallback; }
      } catch (_) { return fallback; }
    }
    function storeSet(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
    }

    // ---------- persisted settings / lifetime state (distinct keys) ----------
    var SET_KEY = 'pmount-music-settings-v1';
    var STATE_KEY = 'pmount-music-state-v1';
    var settings = { musicOn: true, volume: 0.8, padBright: 0.6 };
    try {
      var s0 = storeGet(SET_KEY, {});
      if (s0 && typeof s0 === 'object') {
        if (typeof s0.musicOn === 'boolean') settings.musicOn = s0.musicOn;
        var vv = Number(s0.volume); if (isFinite(vv)) settings.volume = clamp(vv, 0, 1);
        var pb = Number(s0.padBright); if (isFinite(pb)) settings.padBright = clamp(pb, 0, 1);
      }
    } catch (_) {}
    function saveSettings() { try { storeSet(SET_KEY, settings); } catch (_) {} }
    var lifetime = { updrafts: 0, bonusPaid: 0, toggles: 0 };
    try {
      var l0 = storeGet(STATE_KEY, {});
      if (l0 && typeof l0 === 'object') {
        if (isFinite(Number(l0.updrafts))) lifetime.updrafts = Math.max(0, Number(l0.updrafts) | 0);
        if (isFinite(Number(l0.bonusPaid))) lifetime.bonusPaid = Math.max(0, Number(l0.bonusPaid) | 0);
        if (isFinite(Number(l0.toggles))) lifetime.toggles = Math.max(0, Number(l0.toggles) | 0);
      }
    } catch (_) {}
    function saveLifetime() { try { storeSet(STATE_KEY, lifetime); } catch (_) {} }

    // ---------- live run state ----------
    var run = {
      lastFeed: '', lastMedals: 0, lastAlt: 0, maxAlt: 0,
      nextMilestoneM: 100, nextUpdraftAt: 400,
      updraftUntil: 0, updraftCount: 0, bonusPaid: 0, lastJet: 0
    };

    // ---------- safe game reads (never throws) ----------
    function readGame() {
      try {
        var alt = 0, med = 0, streak = 0, active = false, jet = 0;
        try { alt = (typeof altitude !== 'undefined') ? Number(altitude) || 0 : 0; } catch (_) { alt = 0; }
        try { med = (typeof medals !== 'undefined') ? Number(medals) || 0 : 0; } catch (_) { med = 0; }
        try { streak = (typeof medalStreak !== 'undefined') ? Number(medalStreak) || 0 : 0; } catch (_) { streak = 0; }
        try { active = (typeof gameActive !== 'undefined') ? !!gameActive : false; } catch (_) { active = false; }
        try { jet = (typeof jetpackTimer !== 'undefined') ? Number(jetpackTimer) || 0 : 0; } catch (_) { jet = 0; }
        var muted = false;
        try { muted = (typeof isMuted !== 'undefined') ? !!isMuted : false; } catch (_) { muted = false; }
        var feed = '';
        try { var f = $('mountain-feed'); feed = f ? (f.textContent || '') : ''; } catch (_) { feed = ''; }
        return { alt: alt, medals: med, streak: streak, active: active, jet: jet, muted: muted, feed: feed };
      } catch (_) { return { alt: 0, medals: 0, streak: 0, active: false, jet: 0, muted: false, feed: '' }; }
    }
    function updraftActive() {
      try { return nowMs() < run.updraftUntil; } catch (_) { return false; }
    }
    function updraftLeftSec() {
      try { return Math.max(0, (run.updraftUntil - nowMs()) / 1000); } catch (_) { return 0; }
    }

    // ---------- toast + banner UI (pmm-* ids only) ----------
    var toastWrap = null;
    function ensureToasts() {
      try {
        if (toastWrap && toastWrap.parentElement) return toastWrap;
        var ex = $('pmm-music-toasts');
        if (ex) { toastWrap = ex; return toastWrap; }
        toastWrap = document.createElement('div');
        toastWrap.id = 'pmm-music-toasts';
        toastWrap.setAttribute('aria-live', 'polite');
        try {
          var cs = toastWrap.style;
          cs.position = 'absolute'; cs.left = '12px'; cs.top = '64px'; cs.zIndex = '29';
          cs.display = 'flex'; cs.flexDirection = 'column'; cs.gap = '8px';
          cs.maxWidth = 'min(320px, 70%)'; cs.pointerEvents = 'none';
        } catch (_) {}
        var host = null;
        try { host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body; }
        catch (_) { host = document.body; }
        try { host.appendChild(toastWrap); } catch (_) {}
        return toastWrap;
      } catch (_) { return null; }
    }
    function pmmToast(title, body, ms) {
      try {
        var wrap = ensureToasts(); if (!wrap) return;
        var el = document.createElement('div');
        try {
          var s = el.style;
          s.background = 'rgba(8,12,28,0.92)'; s.border = '1px solid #38bdf8';
          s.borderRadius = '10px'; s.color = '#f0f9ff';
          s.padding = '8px 12px'; s.font = '600 12px/1.4 system-ui';
          s.pointerEvents = 'auto'; s.boxShadow = '0 6px 24px rgba(0,0,0,0.45)';
        } catch (_) {}
        var h = document.createElement('div');
        try { h.textContent = String(title || ''); h.style.color = '#7dd3fc'; } catch (_) {}
        el.appendChild(h);
        if (body) {
          var sub = document.createElement('div');
          try { sub.textContent = String(body); sub.style.fontWeight = '400'; sub.style.color = '#e0f2fe'; } catch (_) {}
          el.appendChild(sub);
        }
        try {
          wrap.appendChild(el);
          while (wrap.children.length > 3) wrap.removeChild(wrap.firstChild);
        } catch (_) {}
        setTimeout(function () { try { el.remove(); } catch (_) {} }, ms || 3400);
      } catch (_) {}
    }
    var bannerEl = null; var bannerTimer = null;
    function showBanner(text, ms) {
      try {
        if (!bannerEl) {
          var ex = $('pmm-updraft-banner');
          if (ex) bannerEl = ex;
          else {
            bannerEl = document.createElement('div');
            bannerEl.id = 'pmm-updraft-banner';
            try {
              var b = bannerEl.style;
              b.position = 'absolute'; b.left = '50%'; b.top = '12px';
              b.transform = 'translateX(-50%)'; b.zIndex = '31';
              b.background = 'rgba(8,47,73,0.94)'; b.border = '1px solid #7dd3fc';
              b.borderRadius = '12px'; b.color = '#f0f9ff';
              b.padding = '8px 16px'; b.font = '700 13px/1.4 system-ui';
              b.textAlign = 'center'; b.display = 'none';
              b.boxShadow = '0 8px 28px rgba(56,189,248,0.35)';
              b.pointerEvents = 'none'; b.whiteSpace = 'nowrap';
              b.maxWidth = '92%'; b.overflow = 'hidden'; b.textOverflow = 'ellipsis';
            } catch (_) {}
            var host = null;
            try { host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body; }
            catch (_) { host = document.body; }
            try { host.appendChild(bannerEl); } catch (_) {}
          }
        }
        try {
          bannerEl.textContent = String(text || '');
          bannerEl.style.display = 'block';
        } catch (_) {}
        try { if (bannerTimer) clearTimeout(bannerTimer); } catch (_) {}
        bannerTimer = setTimeout(function () {
          try { if (bannerEl) bannerEl.style.display = 'none'; } catch (_) {}
        }, ms || 2600);
      } catch (_) {}
    }
    function hideBanner() { try { if (bannerEl) bannerEl.style.display = 'none'; } catch (_) {} }

    // ---------- adaptive WebAudio engine (zero assets) ----------
    var AE = {
      ctx: null, master: null, musicBus: null, sfxBus: null,
      padNodes: [], stepTimer: null, stepIdx: 0, nextStepAt: 0,
      noiseBuf: null, mode: 'menu', ducked: false, unlocked: false
    };
    var SCALE = [110, 130.81, 146.83, 164.81, 196, 220, 261.63, 293.66, 329.63, 392, 440, 523.25];
    function effVolume() {
      try { return settings.musicOn ? clamp(settings.volume, 0, 1) : 0; } catch (_) { return 0; }
    }
    function baseMuted() {
      try { return (typeof isMuted !== 'undefined') && !!isMuted; } catch (_) { return false; }
    }
    function ensureCtx() {
      try {
        if (AE.ctx) {
          try { if (AE.ctx.state === 'suspended' && !document.hidden) AE.ctx.resume(); } catch (_) {}
          return AE.ctx;
        }
        var AC = null;
        try { AC = window.AudioContext || window.webkitAudioContext; } catch (_) { AC = null; }
        if (!AC) return null;
        var ctx = null;
        try { ctx = new AC(); } catch (_) { return null; }
        AE.ctx = ctx;
        try {
          AE.master = ctx.createGain();
          AE.master.gain.value = 0.0;
          try { AE.master.connect(ctx.destination); } catch (_) {}
          AE.musicBus = ctx.createGain(); AE.musicBus.gain.value = 0.5;
          try { AE.musicBus.connect(AE.master); } catch (_) {}
          AE.sfxBus = ctx.createGain(); AE.sfxBus.gain.value = 0.6;
          try { AE.sfxBus.connect(AE.master); } catch (_) {}
          try {
            var len = Math.floor(ctx.sampleRate * 2);
            AE.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
            var d = AE.noiseBuf.getChannelData(0);
            for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
          } catch (_) { AE.noiseBuf = null; }
        } catch (_) {}
        applyGains();
        return AE.ctx;
      } catch (_) { return null; }
    }
    function applyGains() {
      try {
        if (!AE.ctx || !AE.master) return;
        var t = AE.ctx.currentTime;
        var silent = baseMuted() || !settings.musicOn;
        var target = silent ? 0.0 : (0.16 * (0.35 + 0.65 * effVolume()));
        if (AE.ducked) target *= 0.15;
        try {
          AE.master.gain.cancelScheduledValues(t);
          AE.master.gain.setTargetAtTime(target, t, 0.25);
        } catch (_) { try { AE.master.gain.value = target; } catch (_) {} }
      } catch (_) {}
    }
    function duckForHidden() {
      try {
        var hidden = false;
        try { hidden = !!document.hidden; } catch (_) { hidden = false; }
        AE.ducked = hidden;
        applyGains();
        if (hidden) stopStepper(); else if (AE.unlocked) startStepper();
      } catch (_) {}
    }
    function unlockAudio() {
      try {
        if (AE.unlocked && AE.ctx) {
          try { if (AE.ctx.state === 'suspended') AE.ctx.resume(); } catch (_) {}
          applyGains(); return;
        }
        var c = ensureCtx(); if (!c) return;
        try { if (c.state === 'suspended') c.resume(); } catch (_) {}
        AE.unlocked = true;
        applyGains();
        startPad();
        startStepper();
      } catch (_) {}
    }
    function installGestureStart() {
      try {
        var once = function () {
          try { unlockAudio(); } catch (_) {}
        };
        try { window.addEventListener('pointerdown', once, { passive: true }); } catch (_) {
          try { window.addEventListener('pointerdown', once); } catch (_) {}
        }
        try { window.addEventListener('keydown', once); } catch (_) {}
        try { window.addEventListener('touchstart', once, { passive: true }); } catch (_) {
          try { window.addEventListener('touchstart', once); } catch (_) {}
        }
        try { document.addEventListener('visibilitychange', duckForHidden); } catch (_) {}
      } catch (_) {}
    }
    function startPad() {
      try {
        if (!AE.ctx || !AE.musicBus) return;
        stopPad();
        var ctx = AE.ctx;
        var g = ctx.createGain(); g.gain.value = 0.0;
        var flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 900; flt.Q.value = 0.6;
        var o1 = ctx.createOscillator(); o1.type = 'triangle'; o1.frequency.value = 110;
        var o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 110 * 1.007;
        var o3 = ctx.createOscillator(); o3.type = 'sine'; o3.frequency.value = 220 * 0.998;
        var g3 = ctx.createGain(); g3.gain.value = 0.35;
        var lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.07;
        var lfoG = ctx.createGain(); lfoG.gain.value = 320;
        try {
          o1.connect(flt); o2.connect(flt); o3.connect(g3);
          g3.connect(flt); lfo.connect(lfoG); lfoG.connect(flt.frequency);
          flt.connect(g); g.connect(AE.musicBus);
          var t = ctx.currentTime;
          g.gain.setTargetAtTime(0.16, t, 1.2);
          o1.start(t); o2.start(t); o3.start(t); lfo.start(t);
        } catch (_) {}
        AE.padNodes = [o1, o2, o3, lfo];
        AE.padGain = g; AE.padFilter = flt;
      } catch (_) {}
    }
    function stopPad() {
      try {
        var nodes = AE.padNodes || [];
        AE.padNodes = [];
        for (var i = 0; i < nodes.length; i++) {
          try { nodes[i].stop(); } catch (_) {}
          try { nodes[i].disconnect(); } catch (_) {}
        }
        try { if (AE.padGain) AE.padGain.disconnect(); } catch (_) {}
        try { if (AE.padFilter) AE.padFilter.disconnect(); } catch (_) {}
        AE.padGain = null; AE.padFilter = null;
      } catch (_) {}
    }
    function padBrightForAlt(alt) {
      try { return clamp(700 + alt * 6, 700, 4200); } catch (_) { return 900; }
    }
    function climbTempo(alt) {
      try { return clamp(2.6 + alt / 160, 2.6, 7.5); } catch (_) { return 3; }
    }
    function climbDegree(alt, step) {
      try {
        var span = Math.floor(alt / 50);
        var idx = (step + span * 2) % SCALE.length;
        if (idx < 0) idx += SCALE.length;
        return SCALE[idx];
      } catch (_) { return 220; }
    }
    function startStepper() {
      try {
        if (!AE.ctx || AE.stepTimer) return;
        if (document.hidden) return;
        AE.stepIdx = 0;
        try { AE.nextStepAt = AE.ctx.currentTime + 0.1; } catch (_) { AE.nextStepAt = 0; }
        AE.stepTimer = setInterval(function () {
          try { scheduleSteps(); } catch (_) {}
        }, 90);
      } catch (_) {}
    }
    function stopStepper() {
      try { if (AE.stepTimer) clearInterval(AE.stepTimer); } catch (_) {}
      AE.stepTimer = null;
    }
    function scheduleSteps() {
      try {
        if (!AE.ctx || !AE.musicBus) return;
        if (baseMuted() || !settings.musicOn) return;
        if (document.hidden) return;
        var g = readGame();
        var climbing = g.active;
        AE.mode = climbing ? 'climb' : 'menu';
        var tempo = climbing ? climbTempo(g.alt) : 1.6;
        var ahead = 0.28, interval = 1 / tempo, t = null;
        try { t = AE.ctx.currentTime; } catch (_) { return; }
        if (!AE.nextStepAt || AE.nextStepAt < t - 0.5) AE.nextStepAt = t + 0.05;
        var guard = 0;
        while (AE.nextStepAt < t + ahead && guard < 8) {
          guard++;
          try { playStep(AE.stepIdx, AE.nextStepAt, g); } catch (_) {}
          AE.stepIdx++;
          AE.nextStepAt += interval;
        }
        try {
          if (AE.padFilter) AE.padFilter.frequency.setTargetAtTime(
            climbing ? padBrightForAlt(g.alt) : 750, t, 0.6);
        } catch (_) {}
      } catch (_) {}
    }
    function playStep(idx, when, g) {
      try {
        if (!AE.ctx || !AE.musicBus) return;
        var ctx = AE.ctx;
        var climbing = !!(g && g.active);
        var alt = (g && isFinite(g.alt)) ? g.alt : 0;
        var boosting = updraftActive() || (g && g.jet > 0);
        if (idx % 2 === 0) {
          try {
            var b = ctx.createOscillator(); b.type = 'sine';
            var bf = clamp(55 + alt * 0.05, 55, 130);
            b.frequency.setValueAtTime(bf, when);
            var bg = ctx.createGain();
            bg.gain.setValueAtTime(0.0, when);
            bg.gain.linearRampToValueAtTime(climbing ? 0.22 : 0.1, when + 0.02);
            bg.gain.exponentialRampToValueAtTime(0.001, when + 0.3);
            b.connect(bg); bg.connect(AE.musicBus);
            b.start(when); b.stop(when + 0.34);
          } catch (_) {}
        }
        if (climbing || idx % 4 === 0) {
          try {
            var o = ctx.createOscillator(); o.type = climbing ? 'triangle' : 'sine';
            var f = climbDegree(alt, idx) * (boosting ? 1.5 : 1);
            o.frequency.setValueAtTime(f, when);
            var gg = ctx.createGain();
            var peak = climbing ? (boosting ? 0.16 : 0.11) : 0.06;
            gg.gain.setValueAtTime(0.0, when);
            gg.gain.linearRampToValueAtTime(peak, when + 0.015);
            gg.gain.exponentialRampToValueAtTime(0.001, when + 0.42);
            o.connect(gg); gg.connect(AE.musicBus);
            o.start(when); o.stop(when + 0.46);
          } catch (_) {}
        }
      } catch (_) {}
    }
    function sfxAudible() {
      try {
        if (baseMuted() || !settings.musicOn) return false;
        if (!AE.ctx || !AE.unlocked) return false;
        if (document.hidden) return false;
        return true;
      } catch (_) { return false; }
    }
    function stompThump() {
      try {
        if (!sfxAudible()) return;
        var ctx = AE.ctx, t = ctx.currentTime;
        var o = ctx.createOscillator(); o.type = 'sine';
        try {
          o.frequency.setValueAtTime(180, t);
          o.frequency.exponentialRampToValueAtTime(42, t + 0.22);
          var g = ctx.createGain();
          g.gain.setValueAtTime(0.24, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
          o.connect(g); g.connect(AE.sfxBus);
          o.start(t); o.stop(t + 0.3);
        } catch (_) { try { o.stop(t + 0.3); } catch (_) {} }
      } catch (_) {}
    }
    function jetpackWhoosh(dur) {
      try {
        if (!sfxAudible() || !AE.noiseBuf) return;
        var ctx = AE.ctx, t = ctx.currentTime;
        var d = clamp(dur || 2.0, 0.6, 2.6);
        var src = ctx.createBufferSource(); src.buffer = AE.noiseBuf; src.loop = true;
        var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.1;
        try {
          bp.frequency.setValueAtTime(320, t);
          bp.frequency.exponentialRampToValueAtTime(2600, t + d * 0.55);
          bp.frequency.exponentialRampToValueAtTime(500, t + d);
          var g = ctx.createGain();
          g.gain.setValueAtTime(0.001, t);
          g.gain.exponentialRampToValueAtTime(0.2, t + 0.25);
          g.gain.exponentialRampToValueAtTime(0.001, t + d);
          src.connect(bp); bp.connect(g); g.connect(AE.sfxBus);
          src.start(t); src.stop(t + d + 0.05);
        } catch (_) { try { src.stop(t + d); } catch (_) {} }
      } catch (_) {}
    }
    function fallGliss() {
      try {
        if (!AE.ctx || !AE.unlocked) return;
        if (baseMuted()) return;
        var ctx = AE.ctx, t = ctx.currentTime;
        try {
          if (ctx.state === 'suspended') ctx.resume();
        } catch (_) {}
        var o = ctx.createOscillator(); o.type = 'sawtooth';
        try {
          o.frequency.setValueAtTime(620, t);
          o.frequency.exponentialRampToValueAtTime(68, t + 1.15);
          var g = ctx.createGain();
          g.gain.setValueAtTime(0.14, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 1.25);
          var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
          o.connect(lp); lp.connect(g); g.connect(AE.sfxBus);
          o.start(t); o.stop(t + 1.3);
        } catch (_) { try { o.stop(t + 1.3); } catch (_) {} }
      } catch (_) {}
    }
    function milestoneChime(doubled) {
      try {
        if (!sfxAudible()) return;
        var ctx = AE.ctx, t = ctx.currentTime;
        var seq = doubled ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 659.25, 783.99];
        for (var i = 0; i < seq.length; i++) {
          try {
            var at = t + i * 0.08;
            var o = ctx.createOscillator(); o.type = 'sine';
            o.frequency.setValueAtTime(seq[i], at);
            var g = ctx.createGain();
            g.gain.setValueAtTime(0.1, at);
            g.gain.exponentialRampToValueAtTime(0.001, at + 0.24);
            o.connect(g); g.connect(AE.sfxBus);
            o.start(at); o.stop(at + 0.26);
          } catch (_) {}
        }
      } catch (_) {}
    }
    var UPDRAFT_EVERY = 400, UPDRAFT_MS = 8000, MILE_EVERY = 100, MILE_BASE = 2;
    function openUpdraft(triggerAlt) {
      try {
        run.updraftUntil = nowMs() + UPDRAFT_MS;
        run.updraftCount++;
        try { lifetime.updrafts++; saveLifetime(); } catch (_) {}
        var secs = Math.round(UPDRAFT_MS / 1000);
        try { showBanner('🌪 THERMAL UPDRAFT! Milestone medals x2 for ' + secs + 's', 3000); } catch (_) {}
        try { pmmToast('🌪 Thermal Updraft', 'Ride it! Milestone medals pay DOUBLE for ' + secs + 's.', 3600); } catch (_) {}
        try {
          var f = $('mountain-feed');
          if (f) f.textContent = '🌪 THERMAL UPDRAFT! Milestone medals x2 for ' + secs + 's!';
        } catch (_) {}
        try { milestoneChime(true); } catch (_) {}
        try { refreshReport(); } catch (_) {}
      } catch (_) {}
    }
    function updateUpdraft(g) {
      try {
        if (!g.active) return;
        if (!isFinite(g.alt) || g.alt <= 0) return;
        if (g.alt > run.maxAlt) run.maxAlt = Math.floor(g.alt);
        if (run.maxAlt >= run.nextUpdraftAt) {
          try { openUpdraft(run.maxAlt); } catch (_) {}
          while (run.nextUpdraftAt <= run.maxAlt) run.nextUpdraftAt += UPDRAFT_EVERY;
        }
        try {
          if (run.updraftUntil && nowMs() >= run.updraftUntil) {
            run.updraftUntil = 0;
            try { hideBanner(); } catch (_) {}
            try { refreshReport(); } catch (_) {}
          } else if (updraftActive()) {
            try {
              if (bannerEl && bannerEl.style.display !== 'none') {
                bannerEl.textContent = '🌪 THERMAL UPDRAFT x2 — ' + updraftLeftSec().toFixed(0) + 's left';
              }
            } catch (_) {}
          }
        } catch (_) {}
      } catch (_) {}
    }
    function payOwnMilestone(crossedAlt) {
      try {
        var doubled = false;
        try { doubled = updraftActive(); } catch (_) { doubled = false; }
        var bonus = MILE_BASE * (doubled ? 2 : 1);
        try {
          medals += bonus;
          if (typeof updateHUD === 'function') updateHUD();
        } catch (_) { return; }
        run.bonusPaid += bonus;
        try { lifetime.bonusPaid += bonus; saveLifetime(); } catch (_) {}
        try {
          pmmToast(doubled ? '⛰ Encore +' + bonus + ' (UPDRAFT x2)' : '⛰ Encore +' + bonus,
            crossedAlt + 'm — soundtrack bonus' + (doubled ? ', doubled!' : '.'), 3000);
        } catch (_) {}
        try { milestoneChime(doubled); } catch (_) {}
        try { refreshReport(); } catch (_) {}
      } catch (_) {}
    }
    function updateOwnMilestones(g) {
      try {
        if (!g.active) return;
        if (!isFinite(g.alt)) return;
        var guard = 0;
        while (g.alt >= run.nextMilestoneM && guard < 12) {
          guard++;
          var crossed = run.nextMilestoneM;
          run.nextMilestoneM += MILE_EVERY;
          try { payOwnMilestone(crossed); } catch (_) {}
        }
      } catch (_) {}
    }
    var lastMuteSeen = null;
    function pmmPoll() {
      try {
        var g = readGame();
        try {
          if (lastMuteSeen !== g.muted) { lastMuteSeen = g.muted; applyGains(); }
        } catch (_) {}
        if (!g.active) { try { AE.mode = 'menu'; } catch (_) {} return; }
        try {
          if (g.feed !== run.lastFeed) {
            run.lastFeed = g.feed;
            try {
              if (/BUG STOMPED/i.test(g.feed)) stompThump();
              else if (/ROCKET JETPACK/i.test(g.feed)) jetpackWhoosh(2.0);
            } catch (_) {}
          }
        } catch (_) {}
        try {
          var wasJet = run.lastJet || 0;
          if (g.jet > 0 && wasJet <= 0) { try { jetpackWhoosh(2.2); } catch (_) {} }
          run.lastJet = g.jet;
        } catch (_) {}
        try { run.lastMedals = g.medals; } catch (_) {}
        try { run.lastAlt = g.alt; } catch (_) {}
        try { updateUpdraft(g); } catch (_) {}
        try { updateOwnMilestones(g); } catch (_) {}
        try { refreshReportThrottled(); } catch (_) {}
      } catch (_) {}
    }
    var barEl = null, toggleBtn = null, reportEl = null;
    var lastReportAt = 0;
    function musicLabel() {
      try { return settings.musicOn ? '🎵 Music ON' : '🎵 Music OFF'; } catch (_) { return '🎵 Music'; }
    }
    function describeState() {
      try {
        var g = readGame();
        var parts = [];
        try { parts.push('alt ' + Math.floor(g.alt) + 'm'); } catch (_) {}
        try { parts.push('max ' + Math.floor(run.maxAlt) + 'm'); } catch (_) {}
        try { parts.push(updraftActive() ? ('UPDRAFT x2 ' + updraftLeftSec().toFixed(0) + 's') : ('next 🌪 ' + run.nextUpdraftAt + 'm')); } catch (_) {}
        try { parts.push('encore ' + run.nextMilestoneM + 'm'); } catch (_) {}
        try { parts.push('bonus +' + run.bonusPaid); } catch (_) {}
        try { parts.push(g.active ? (AE.mode === 'climb' ? 'climbing ♪' : '♪') : 'menu pad ♪'); } catch (_) {}
        try { if (g.muted) parts.push('base muted'); } catch (_) {}
        return parts.join(' · ');
      } catch (_) { return ''; }
    }
    function refreshReport() {
      try {
        lastReportAt = nowMs();
        if (!reportEl) return;
        var label = musicLabel();
        var detail = '';
        try { detail = describeState(); } catch (_) { detail = ''; }
        var life = '';
        try { life = ' · lifetime 🌪x' + lifetime.updrafts + ' +' + lifetime.bonusPaid; } catch (_) {}
        try { reportEl.textContent = label + ' — ' + detail + life; } catch (_) {}
        try {
          if (toggleBtn) toggleBtn.textContent = settings.musicOn ? '🎵 Music: ON' : '🎵 Music: OFF';
        } catch (_) {}
      } catch (_) {}
    }
    function refreshReportThrottled() {
      try {
        var t = nowMs();
        if (t - lastReportAt < 900 && !updraftActive()) return;
        refreshReport();
      } catch (_) {}
    }
    function setMusicOn(on) {
      try {
        settings.musicOn = !!on;
        try { lifetime.toggles++; saveLifetime(); } catch (_) {}
        saveSettings();
        try { applyGains(); } catch (_) {}
        if (settings.musicOn) {
          try { unlockAudio(); } catch (_) {}
          try { startStepper(); } catch (_) {}
        }
        try { refreshReport(); } catch (_) {}
      } catch (_) {}
    }
    function nudgeVolume(delta) {
      try {
        settings.volume = clamp(settings.volume + delta, 0, 1);
        saveSettings();
        try { applyGains(); } catch (_) {}
        try { refreshReport(); } catch (_) {}
      } catch (_) {}
    }
    function buildMusicBar() {
      try {
        if ($('pmm-music-bar')) { try { barEl = $('pmm-music-bar'); } catch (_) {} }
        if (barEl) return;
        barEl = document.createElement('div');
        barEl.id = 'pmm-music-bar';
        try {
          var cs = barEl.style;
          cs.position = 'absolute'; cs.left = '12px'; cs.bottom = '56px'; cs.zIndex = '30';
          cs.display = 'flex'; cs.flexDirection = 'column'; cs.gap = '6px';
          cs.maxWidth = 'min(360px, 80%)';
        } catch (_) {}
        var row = document.createElement('div');
        try {
          row.style.display = 'flex'; row.style.gap = '6px'; row.style.alignItems = 'center';
        } catch (_) {}
        function mkBtn(id, text, title, fn) {
          try {
            var b = document.createElement('button');
            b.type = 'button'; b.id = id; b.textContent = text; b.title = title;
            try {
              var s = b.style;
              s.minHeight = '32px'; s.padding = '4px 10px'; s.borderRadius = '8px';
              s.border = '1px solid #38bdf8'; s.background = 'rgba(8,12,28,0.85)';
              s.color = '#e0f2fe'; s.font = '600 11px system-ui'; s.cursor = 'pointer';
            } catch (_) {}
            b.addEventListener('click', function (e) {
              try { e.stopPropagation(); } catch (_) {}
              try { fn(); } catch (_) {}
            });
            row.appendChild(b);
            return b;
          } catch (_) { return null; }
        }
        toggleBtn = mkBtn('pmm-music-toggle', '🎵 Music: ON', 'Toggle the adaptive soundtrack (M)', function () {
          try { setMusicOn(!settings.musicOn); } catch (_) {}
          try { pmmToast(settings.musicOn ? '🎵 Soundtrack on' : '🎵 Soundtrack off', describeState(), 2200); } catch (_) {}
        });
        mkBtn('pmm-music-quieter', '−', 'Quieter soundtrack', function () { nudgeVolume(-0.1); });
        mkBtn('pmm-music-louder', '+', 'Louder soundtrack', function () { nudgeVolume(0.1); });
        barEl.appendChild(row);
        reportEl = document.createElement('div');
        reportEl.id = 'pmm-music-report';
        try {
          var r = reportEl.style;
          r.color = '#bae6fd'; r.font = '600 11px/1.5 system-ui';
          r.background = 'rgba(8,12,28,0.72)'; r.border = '1px solid #164e63';
          r.borderRadius = '8px'; r.padding = '5px 9px';
          r.pointerEvents = 'none'; r.maxWidth = '100%';
          r.overflow = 'hidden'; r.textOverflow = 'ellipsis'; r.whiteSpace = 'nowrap';
        } catch (_) {}
        try { reportEl.setAttribute('aria-live', 'polite'); } catch (_) {}
        barEl.appendChild(reportEl);
        var host = null;
        try { host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body; }
        catch (_) { host = document.body; }
        try { host.appendChild(barEl); } catch (_) {}
        try { refreshReport(); } catch (_) {}
      } catch (_) {}
    }
    function pmmHook(name, fn) {
      try {
        var orig = window[name];
        if (typeof orig !== 'function') return;
        window[name] = function () {
          try { return fn.apply(null, [orig].concat([].slice.call(arguments))); }
          catch (_) {
            try { return orig.apply(null, arguments); } catch (_) { return undefined; }
          }
        };
      } catch (_) {}
    }
    function installHooks() {
      try {
        pmmHook('resetGame', function (orig) {
          var out = null;
          try { out = orig(); } catch (e) { throw e; }
          try {
            run.lastFeed = ''; run.lastMedals = 0; run.lastAlt = 0; run.maxAlt = 0;
            run.nextMilestoneM = 100; run.nextUpdraftAt = 400;
            run.updraftUntil = 0; run.bonusPaid = 0; run.lastJet = 0;
            try { hideBanner(); } catch (_) {}
            try { refreshReport(); } catch (_) {}
            try { unlockAudio(); } catch (_) {}
          } catch (_) {}
          return out;
        });
      } catch (_) {}
      try {
        pmmHook('endGame', function (orig, reason) {
          var fell = false;
          try { fell = /fell|below|crash|drone/i.test(String(reason || '')); } catch (_) { fell = false; }
          var out = null;
          try { out = orig(reason); } catch (e) { throw e; }
          try {
            run.updraftUntil = 0;
            try { hideBanner(); } catch (_) {}
            if (fell) { try { fallGliss(); } catch (_) {} }
            try { AE.mode = 'menu'; } catch (_) {}
            try {
              if (reportEl) {
                var g = readGame();
                reportEl.textContent = musicLabel() + ' — run ended ' + Math.floor(g.alt) +
                  'm · encore +' + run.bonusPaid + ' · 🌪x' + run.updraftCount +
                  ' · lifetime 🌪x' + lifetime.updrafts + ' +' + lifetime.bonusPaid;
              }
            } catch (_) {}
            run.updraftCount = 0;
          } catch (_) {}
          return out;
        });
      } catch (_) {}
    }
    function installKeys() {
      try {
        window.addEventListener('keydown', function (e) {
          try {
            if (!e) return;
            if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
            if (e.code === 'KeyM' && !e.repeat) {
              try { setMusicOn(!settings.musicOn); } catch (_) {}
              try { pmmToast(settings.musicOn ? '🎵 Soundtrack on' : '🎵 Soundtrack off', describeState(), 2000); } catch (_) {}
            }
          } catch (_) {}
        });
      } catch (_) {}
    }
    // ---------- boot ----------
    function boot() {
      try {
        try { buildMusicBar(); } catch (_) {}
        try { ensureToasts(); } catch (_) {}
        try { installGestureStart(); } catch (_) {}
        try { installHooks(); } catch (_) {}
        try { installKeys(); } catch (_) {}
        try {
          var g = readGame();
          run.lastMedals = g.medals || 0;
          run.lastAlt = g.alt || 0;
          run.maxAlt = Math.floor(g.alt || 0);
          run.nextMilestoneM = Math.floor(run.maxAlt / MILE_EVERY) * MILE_EVERY + MILE_EVERY;
          run.nextUpdraftAt = Math.floor(run.maxAlt / UPDRAFT_EVERY) * UPDRAFT_EVERY + UPDRAFT_EVERY;
        } catch (_) {}
        try { setInterval(function () { try { pmmPoll(); } catch (_) {} }, 350); } catch (_) {}
        try {
          NS.api = {
            toggle: function () { try { setMusicOn(!settings.musicOn); } catch (_) {} },
            report: function () { try { return describeState(); } catch (_) { return ''; } },
            updraft: function () { try { return updraftActive(); } catch (_) { return false; } }
          };
        } catch (_) {}
        try { refreshReport(); } catch (_) {}
      } catch (_) {}
    }
    try {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
      } else boot();
    } catch (_) { try { boot(); } catch (_) {} }
  } catch (_) { /* silent bail: music DLC never breaks the base game */ }
})();




