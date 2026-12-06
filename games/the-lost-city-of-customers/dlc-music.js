// Lost City DLC Music (v1): adaptive WebAudio + Night Ops. Loads AFTER dlc-systems.js.
// Keys lost-city-music-*, ids lost-city-music-*, flag window.__lostCityMusic; all guarded.
(function () {
  'use strict';
  try {
    if (window.__lostCityMusic) { return; }
  } catch (_) { return; }
  try {
    window.__lostCityMusic = { version: 1, engine: 'webaudio-synth', voices: 0 };
  } catch (_) { return; }

  // Bail silently when the base hooks this module needs are absent.
  try {
    if (typeof window.scanTile !== 'function') { return; }
    if (typeof window.setupSector !== 'function') { return; }
  } catch (_) { return; }

  // ---------------------------------------------------------- tiny utilities
  function music$(id) {
    try { return document.getElementById(id); } catch (_) { return null; }
  }
  function musicClamp(v, lo, hi) {
    try {
      if (!isFinite(v)) { return lo; }
      if (v < lo) { return lo; }
      if (v > hi) { return hi; }
      return v;
    } catch (_) { return lo; }
  }
  function musicNow() {
    try { return Date.now(); } catch (_) { return 0; }
  }
  function musicStoreGet(key, fallback) {
    try {
      var raw = null;
      try { raw = localStorage.getItem(key); } catch (_) { return fallback; }
      if (!raw) { return fallback; }
      try {
        var parsed = JSON.parse(raw);
        return (parsed && typeof parsed === 'object') ? parsed : fallback;
      } catch (_) { return fallback; }
    } catch (_) { return fallback; }
  }
  function musicStoreSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
  }

  // Snapshot base state (typeof-guarded).
  function musicReadState() {
    try {
      var s = { sector: 1, score: 0, streak: 0, found: 0, target: 5, scans: 0, active: false, muted: false };
      try { s.sector = (typeof sector !== 'undefined') ? sector : 1; s.score = (typeof score !== 'undefined') ? score : 0; } catch (_) {}
      try { s.streak = (typeof streak !== 'undefined') ? streak : 0; s.found = (typeof foundCount !== 'undefined') ? foundCount : 0; } catch (_) {}
      try { s.target = (typeof sectorTargetCount !== 'undefined') ? sectorTargetCount : 5; s.scans = (typeof scansLeft !== 'undefined') ? scansLeft : 0; } catch (_) {}
      try { s.active = (typeof gameActive !== 'undefined') ? !!gameActive : false; s.muted = (typeof isMuted !== 'undefined') ? !!isMuted : false; } catch (_) {}
      try {
        if (!isFinite(s.sector)) { s.sector = 1; } if (!isFinite(s.score)) { s.score = 0; }
        if (!isFinite(s.streak)) { s.streak = 0; } if (!isFinite(s.found)) { s.found = 0; }
        if (!isFinite(s.target) || s.target <= 0) { s.target = 5; } if (!isFinite(s.scans)) { s.scans = 0; }
      } catch (_) {}
      return s;
    } catch (_) { return { sector: 1, score: 0, streak: 0, found: 0, target: 5, scans: 0, active: false, muted: false }; }
  }
  function musicBaseMuted() {
    try {
      try { return (typeof isMuted !== 'undefined') ? !!isMuted : false; } catch (_) { return false; }
    } catch (_) { return false; }
  }


  // ------------------------------------------------------------- persistence
  var MUSIC_SETTINGS_KEY = 'lost-city-music-settings-v1';
  var MUSIC_STATS_KEY = 'lost-city-music-stats-v1';
  var MUSIC_NIGHT_KEY = 'lost-city-music-night-v1';
  var musicSettings = { musicOn: true, menuVolume: 1.0, gameVolume: 1.0, nightOps: true };
  var musicStats = { runsWithMusic: 0, capturesHeard: 0, nightOpsSeen: 0, nightBonus: 0, stingers: 0 };
  var musicNightSeen = {};
  try {
    var ms = musicStoreGet(MUSIC_SETTINGS_KEY, null);
    try { if (ms && typeof ms === 'object') { musicSettings = Object.assign(musicSettings, ms); } } catch (_) {}
  } catch (_) {}
  try {
    var mt = musicStoreGet(MUSIC_STATS_KEY, null);
    try { if (mt && typeof mt === 'object') { musicStats = Object.assign(musicStats, mt); } } catch (_) {}
    var mn = musicStoreGet(MUSIC_NIGHT_KEY, null);
    try { if (mn && typeof mn === 'object') { musicNightSeen = mn; } } catch (_) {}
  } catch (_) {}
  function musicSaveSettings() {
    try { musicStoreSet(MUSIC_SETTINGS_KEY, musicSettings); } catch (_) {}
  }
  function musicSaveStats() {
    try { musicStoreSet(MUSIC_STATS_KEY, musicStats); } catch (_) {}
  }
  function musicSaveNight() {
    try { musicStoreSet(MUSIC_NIGHT_KEY, musicNightSeen); } catch (_) {}
  }

  // ------------------------------------------------------------------ toasts
  var musicToastWrap = null;
  function musicEnsureToasts() {
    try {
      if (musicToastWrap && musicToastWrap.parentElement) { return musicToastWrap; }
      try {
        musicToastWrap = document.createElement('div');
      } catch (_) { return null; }
      try { musicToastWrap.id = 'lost-city-music-toast-wrap'; } catch (_) {}
      try { musicToastWrap.setAttribute('aria-live', 'polite'); } catch (_) {}
      try {
        Object.assign(musicToastWrap.style, { position: 'absolute', left: '12px', top: '56px', zIndex: '32', display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: 'min(330px, 72%)', pointerEvents: 'none' });
      } catch (_) {}
      try {
        var host = null;
        try { host = (music$('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body; } catch (_) { host = document.body; }
        try { if (host) { host.appendChild(musicToastWrap); } } catch (_) {}
      } catch (_) {}
      return musicToastWrap;
    } catch (_) { return null; }
  }
  function musicToast(title, body, ms) {
    try {
      var wrap = null;
      try { wrap = musicEnsureToasts(); } catch (_) { wrap = null; }
      if (!wrap) { return; }
      var el = null;
      try { el = document.createElement('div'); } catch (_) { return; }
      try {
        Object.assign(el.style, { background: 'rgba(8,8,30,0.93)', border: '1px solid #818cf8', borderRadius: '10px', color: '#eef2ff', padding: '8px 12px', font: '600 12px/1.4 system-ui', boxShadow: '0 6px 24px rgba(0,0,0,0.5)' });
      } catch (_) {}
      try {
        var strong = document.createElement('div');
        try { strong.textContent = String(title || ''); strong.style.color = '#c7d2fe'; el.appendChild(strong); } catch (_) {}
      } catch (_) {}
      try {
        if (body) {
          var sub = document.createElement('div');
          try { sub.textContent = String(body); sub.style.fontWeight = '400'; sub.style.color = '#cbd5e1'; el.appendChild(sub); } catch (_) {}
        }
      } catch (_) {}
      try { wrap.appendChild(el); } catch (_) { return; }
      try { while (wrap.children.length > 3) { wrap.removeChild(wrap.firstChild); } } catch (_) {}
      try {
        setTimeout(function () { try { if (el && el.remove) { el.remove(); } } catch (_) {} }, ms || 3400);
      } catch (_) {}
    } catch (_) {}
  }

  // Night Ops: every 3rd sector, fewer scans, 2x points.
  var musicNight = { active: false, sector: 0, bonusTotal: 0, badgeEl: null, announced: {} };
  function musicIsNightSector(sec) {
    try {
      var n = 0;
      try { n = parseInt(sec, 10); } catch (_) { return false; }
      if (!isFinite(n) || n <= 0) { return false; }
      return (n % 3 === 0);
    } catch (_) { return false; }
  }
  function musicHookGlobal(name, fn) {
    try {
      var orig = null;
      try { orig = window[name]; } catch (_) { return; }
      if (typeof orig !== 'function') { return; }
      try {
        window[name] = function () {
          try { return fn.apply(null, [orig].concat([].slice.call(arguments))); } catch (_) { return undefined; }
        };
      } catch (_) {}
    } catch (_) {}
  }
  function musicEnsureNightBadge() {
    try {
      if (musicNight.badgeEl && musicNight.badgeEl.parentElement) { return musicNight.badgeEl; }
      var badge = null;
      try { badge = document.createElement('div'); } catch (_) { return null; }
      try { badge.id = 'lost-city-music-night-badge'; } catch (_) {}
      try {
        Object.assign(badge.style, { position: 'absolute', left: '50%', top: '10px', transform: 'translateX(-50%)', zIndex: '31', background: 'rgba(8,8,30,0.9)', border: '1px solid #818cf8', borderRadius: '999px', color: '#e0e7ff', padding: '5px 14px', font: '700 11px/1.4 system-ui', letterSpacing: '0.08em', textTransform: 'uppercase', display: 'none', pointerEvents: 'none' });
      } catch (_) {}
      try { badge.textContent = 'Night Ops — 2x points, fewer scans'; } catch (_) {}
      try {
        var host = null;
        try { host = (music$('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body; } catch (_) { host = document.body; }
        try { if (host) { host.appendChild(badge); } } catch (_) {}
      } catch (_) {}
      try { musicNight.badgeEl = badge; } catch (_) {}
      return badge;
    } catch (_) { return null; }
  }
  function musicPaintNightBadge() {
    try {
      var badge = null;
      try { badge = musicEnsureNightBadge(); } catch (_) { badge = null; }
      if (!badge) { return; }
      try { badge.style.display = musicNight.active ? 'block' : 'none'; } catch (_) {}
      try { if (musicNight.active) { badge.textContent = 'Night Ops · Sector ' + musicNight.sector + ' — 2x points'; } } catch (_) {}
    } catch (_) {}
  }
  function musicDimForNight(on) {
    try {
      var canvas = null;
      try { canvas = music$('TEMPLATE-4weird-gameCanvas'); } catch (_) { canvas = null; }
      if (!canvas) { return; }
      try { if (on) { canvas.style.filter = 'brightness(0.72) saturate(1.35) hue-rotate(-12deg)'; } else if ((canvas.style.filter || '').indexOf('0.72') !== -1) { canvas.style.filter = ''; } } catch (_) {}
    } catch (_) {}
    try {
      if (typeof scene !== 'undefined' && scene && scene.background && scene.background.setHex) {
        try { scene.background.setHex(on ? 0x050518 : 0x020a07); } catch (_) {}
      }
    } catch (_) {}
  }
  function musicApplyNightTuning() {
    try {
      if (!musicNight.active || !musicSettings.nightOps) { return; }
      try {
        if (typeof scansLeft !== 'undefined' && isFinite(scansLeft)) {
          try { scansLeft = Math.max(4, scansLeft - 3); if (typeof updateHUD === 'function') { updateHUD(); } } catch (_) {}
        }
      } catch (_) {}
    } catch (_) {}
  }
  function musicAnnounceNight(sec) {
    try {
      if (!musicIsNightSector(sec)) { return; }
      var key = 's' + sec;
      try {
        if (musicNight.announced[key]) { return; }
        musicNight.announced[key] = true;
        if (!musicNightSeen[key]) {
          musicNightSeen[key] = musicNow();
          try { musicStats.nightOpsSeen++; musicSaveStats(); musicSaveNight(); } catch (_) {}
        }
      } catch (_) {}
      try { musicToast('Night Ops — Sector ' + sec, '-3 scans, every capture pays DOUBLE.', 4200); } catch (_) {}
      try { musicStingCapture(true); } catch (_) {}
    } catch (_) {}
  }
  function musicNightEnter(sec) {
    try {
      try { musicNight.active = true; musicNight.sector = sec; } catch (_) {}
      try { musicPaintNightBadge(); musicDimForNight(true); } catch (_) {}
      try { musicApplyNightTuning(); musicAnnounceNight(sec); } catch (_) {}
      try { musicEngineNightShift(true); } catch (_) {}
    } catch (_) {}
  }
  function musicNightExit() {
    try {
      try { musicNight.active = false; } catch (_) {}
      try { musicPaintNightBadge(); musicDimForNight(false); } catch (_) {}
      try { musicEngineNightShift(false); } catch (_) {}
    } catch (_) {}
  }
  function musicInstallNightWrappers() {
    try {
      try {
        musicHookGlobal('setupSector', function (orig, sec) {
          try {
            var result = null;
            try { result = orig(sec); } catch (_) { result = null; }
            try {
              var night = false;
              try { night = musicIsNightSector(sec); } catch (_) { night = false; }
              if (night && musicSettings.nightOps) { try { musicNightEnter(sec); } catch (_) {} }
              else { try { musicNightExit(); } catch (_) {} }
            } catch (_) {}
            return result;
          } catch (_) { return undefined; }
        });
      } catch (_) {}
      try {
        musicHookGlobal('scanTile', function (orig, tile) {
          try {
            var before = 0; var foundBefore = 0;
            try { var b = musicReadState(); if (b) { before = b.score; foundBefore = b.found; } } catch (_) {}
            var result = null;
            try { result = orig(tile); } catch (_) { result = null; }
            try {
              var after = musicReadState();
              if (after && after.found > foundBefore) {
                var gained = after.found - foundBefore;
                try { musicStats.capturesHeard += gained; musicSaveStats(); } catch (_) {}
                try { musicStingCapture(musicNight.active); } catch (_) {}
                try { musicEnginePulseCapture(after.streak); } catch (_) {}
                try {
                  if (after.found >= after.target && after.target > 0) { musicStingVictory(); }
                } catch (_) {}
                if (musicNight.active && musicSettings.nightOps) {
                  try {
                    var delta = after.score - before;
                    if (delta > 0 && isFinite(delta)) {
                      var dbl = Math.round(delta);
                      try { score += dbl; musicNight.bonusTotal += dbl; } catch (_) {}
                      try { musicStats.nightBonus += dbl; musicSaveStats(); } catch (_) {}
                      try { if (typeof updateHUD === 'function') { updateHUD(); } } catch (_) {}
                      try { if (typeof saveBest === 'function') { saveBest(); } } catch (_) {}
                      try { if (typeof feedEl !== 'undefined' && feedEl) { feedEl.textContent = 'NIGHT OPS CAPTURE! +' + (delta + dbl) + ' pts (2x) — streak x' + after.streak; } } catch (_) {}
                      try { musicToast('2x Night Ops bonus', '+' + dbl + ' pts · sector bonus +' + musicNight.bonusTotal, 2600); } catch (_) {}
                    }
                  } catch (_) {}
                }
              }
            } catch (_) {}
            return result;
          } catch (_) { return undefined; }
        });
      } catch (_) {}
      try {
        musicHookGlobal('resetGame', function (orig) {
          try {
            var result = null;
            try { result = orig(); } catch (_) { result = null; }
            try { musicNight.bonusTotal = 0; musicNight.announced = {}; musicNightExit(); } catch (_) {}
            try { musicStats.runsWithMusic++; musicSaveStats(); musicEngineMode('game'); } catch (_) {}
            return result;
          } catch (_) { return undefined; }
        });
      } catch (_) {}
      try {
        musicHookGlobal('endGame', function (orig) {
          try {
            var result = null;
            try { result = orig(); } catch (_) { result = null; }
            try { musicStingDefeat(); musicEngineMode('menu'); musicReportRun(); } catch (_) {}
            return result;
          } catch (_) { return undefined; }
        });
      } catch (_) {}
    } catch (_) {}
  }

  // Adaptive engine: menu pad + gameplay bass/arp.
  var musicEngine = {
    ctx: null, master: null, padBus: null, playBus: null, stingBus: null,
    mode: 'menu', unlocked: false, step: 0, timer: null, pollTimer: null,
    intensity: 0.35, tempo: 96, ducked: false, nightShift: false, lastPoll: null
  };
  var MUSIC_CHORDS = [[110.0, 130.81, 164.81, 196.0], [87.31, 110.0, 130.81, 174.61], [98.0, 123.47, 146.83, 196.0], [82.41, 103.83, 123.47, 164.81], [110.0, 138.59, 164.81, 220.0], [92.5, 116.54, 146.83, 185.0]];
  var MUSIC_ARP_SCALE = [220.0, 246.94, 261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25];
  var MUSIC_TENSE_CELL = [55.0, 58.27, 55.0, 65.41];
  function musicEngineAllowed() {
    try {
      if (!musicSettings.musicOn) { return false; }
      if (musicBaseMuted()) { return false; }
      return true;
    } catch (_) { return false; }
  }
  function musicEngineEnsure() {
    try {
      if (musicEngine.ctx) { return true; }
      var AC = null;
      try { AC = window.AudioContext || window.webkitAudioContext; } catch (_) { AC = null; }
      if (!AC) { return false; }
      try { musicEngine.ctx = new AC(); } catch (_) { return false; }
      if (!musicEngine.ctx) { return false; }
      try {
        musicEngine.master = musicEngine.ctx.createGain();
        musicEngine.master.gain.setValueAtTime(0.15, musicEngine.ctx.currentTime);
        musicEngine.master.connect(musicEngine.ctx.destination);
      } catch (_) { return false; }
      try {
        var defs = [['padBus', 0.5], ['playBus', 0.7], ['stingBus', 0.9]];
        for (var bi = 0; bi < defs.length; bi++) {
          try {
            var b = musicEngine.ctx.createGain();
            try { b.gain.setValueAtTime(defs[bi][1], musicEngine.ctx.currentTime); } catch (_) {}
            try { b.connect(musicEngine.master); } catch (_) {}
            try { musicEngine[defs[bi][0]] = b; } catch (_) {}
          } catch (_) {}
        }
      } catch (_) {}
      return true;
    } catch (_) { return false; }
  }
  function musicEngineResume() {
    try {
      if (!musicEngine.ctx) { return; }
      try { if (musicEngine.ctx.state === 'suspended') { musicEngine.ctx.resume(); } } catch (_) {}
    } catch (_) {}
  }
  function musicEngineSuspend() {
    try {
      if (!musicEngine.ctx) { return; }
      try { if (musicEngine.ctx.state === 'running') { musicEngine.ctx.suspend(); } } catch (_) {}
    } catch (_) {}
  }
  function musicEngineDuck(on) {
    try {
      if (!musicEngine.ctx || !musicEngine.master) { return; }
      try { musicEngine.ducked = !!on; } catch (_) {}
      try {
        var t = musicEngine.ctx.currentTime;
        if (on) { musicEngine.master.gain.setTargetAtTime(0.03, t, 0.25); }
        else { musicEngine.master.gain.setTargetAtTime(0.15, t, 0.25); }
      } catch (_) {}
    } catch (_) {}
  }
  function musicEngineNightShift(on) {
    try { musicEngine.nightShift = !!on; } catch (_) {}
  }
  function musicEngineMode(mode) {
    try {
      try { musicEngine.mode = (mode === 'game') ? 'game' : 'menu'; } catch (_) {}
      try { musicEngine.step = 0; } catch (_) {}
    } catch (_) {}
  }
  function musicTone(freq, dur, type, vol, bus, slideTo) {
    try {
      if (!musicEngine.ctx || !bus) { return; }
      if (!isFinite(freq) || !isFinite(dur) || dur <= 0) { return; }
      var t = 0;
      try { t = musicEngine.ctx.currentTime; } catch (_) { return; }
      var osc = null; var gain = null; var filt = null;
      try { osc = musicEngine.ctx.createOscillator(); gain = musicEngine.ctx.createGain(); } catch (_) { return; }
      try { filt = musicEngine.ctx.createBiquadFilter(); } catch (_) { filt = null; }
      try { osc.type = type || 'sine'; } catch (_) {}
      try { osc.frequency.setValueAtTime(freq, t); } catch (_) {}
      try { if (isFinite(slideTo) && slideTo > 0) { osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur); } } catch (_) {}
      try {
        var bright = musicClamp(musicEngine.intensity, 0, 1);
        try { filt.type = 'lowpass'; filt.Q.setValueAtTime(0.8, t); } catch (_) {}
        try { filt.frequency.setValueAtTime(500 + bright * 3800 + (musicEngine.nightShift ? -180 : 0), t); } catch (_) {}
        try { if (filt) { osc.connect(filt); filt.connect(gain); } else { osc.connect(gain); } } catch (_) { try { osc.connect(gain); } catch (_) {} }
      } catch (_) { try { osc.connect(gain); } catch (_) {} }
      try { gain.connect(bus); } catch (_) { return; }
      try {
        var v = musicClamp(vol || 0.1, 0.001, 0.4);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(v, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      } catch (_) {}
      try { osc.start(t); osc.stop(t + dur + 0.05); } catch (_) {}
      try {
        var holder = [osc, gain, filt];
        setTimeout(function () {
          try { for (var hi = 0; hi < holder.length; hi++) { if (holder[hi]) { holder[hi].disconnect(); } } } catch (_) {}
        }, Math.round((dur + 0.15) * 1000));
      } catch (_) {}
    } catch (_) {}
  }
  function musicPadChord(freqs, dur) {
    try {
      if (!freqs || !freqs.length) { return; }
      for (var i = 0; i < freqs.length; i++) {
        try { musicTone(freqs[i], dur, 'triangle', 0.055, musicEngine.padBus); musicTone(freqs[i] * 2.001, dur * 0.7, 'sine', 0.02, musicEngine.padBus); } catch (_) {}
      }
    } catch (_) {}
  }
  function musicBassNote(freq, dur) {
    try { musicTone(freq, dur, 'sine', 0.16, musicEngine.playBus, freq * 0.995); musicTone(freq * 2, dur * 0.5, 'triangle', 0.03, musicEngine.playBus); } catch (_) {}
  }
  function musicArpNote(freq, dur, vol) {
    try { musicTone(freq, dur, musicEngine.intensity > 0.62 ? 'square' : 'triangle', vol || 0.05, musicEngine.playBus); } catch (_) {}
  }
  function musicTensePulse(freq, dur) {
    try { musicTone(freq, dur, 'sawtooth', 0.07, musicEngine.playBus, freq * 0.94); musicTone(freq * 1.5, dur * 0.6, 'sine', 0.04, musicEngine.playBus); } catch (_) {}
  }
  function musicPollIntensity() {
    try {
      var st = null;
      try { st = musicReadState(); } catch (_) { st = null; }
      if (!st) { return; }
      try { musicEngineMode(st.active ? 'game' : 'menu'); } catch (_) {}
      var streakN = 0; var scansN = 0; var progN = 0;
      try { streakN = musicClamp(st.streak / 8, 0, 1); progN = musicClamp(st.found / st.target, 0, 1); } catch (_) { streakN = 0; }
      try {
        if (isFinite(st.scans)) { scansN = st.scans <= 0 ? 1 : st.scans <= 3 ? 0.95 : st.scans <= 6 ? 0.7 : st.scans <= 10 ? 0.4 : 0.12; }
      } catch (_) { scansN = 0; }
      try {
        if (!(isFinite(st.found) && isFinite(st.target) && st.target > 0)) { progN = 0; }
      } catch (_) { progN = 0; }
      try {
        var base = 0.32 + progN * 0.18 + streakN * 0.42;
        if (musicNight.active) { base += 0.06; }
        if (scansN > 0.6) { base = Math.max(base, 0.55 + scansN * 0.25); }
        musicEngine.intensity = musicClamp(base, 0.15, 1);
      } catch (_) {}
      try {
        var tempo = 92 + streakN * 44 + progN * 10;
        if (musicNight.active) { tempo -= 10; }
        if (scansN > 0.6) { tempo += 18; }
        musicEngine.tempo = musicClamp(tempo, 72, 168);
      } catch (_) {}
      try { musicEngine.lastPoll = st; } catch (_) {}
    } catch (_) {}
  }
  function musicEngineTick() {
    try {
      if (!musicEngine.unlocked) { return; }
      if (!musicEngine.ctx) { return; }
      if (typeof document !== 'undefined' && document.hidden) { return; }
      if (!musicEngineAllowed()) { return; }
      var step = 0;
      try { step = musicEngine.step || 0; } catch (_) { step = 0; }
      try {
        if (musicEngine.mode === 'menu') { musicMenuStep(step); }
        else { musicGameStep(step); }
      } catch (_) {}
      try { musicEngine.step = (step + 1) % 64; } catch (_) {}
    } catch (_) {}
  }
  function musicMenuStep(step) {
    try {
      var chord = null;
      try { chord = MUSIC_CHORDS[Math.floor(step / 8) % MUSIC_CHORDS.length]; } catch (_) { chord = null; }
      if (!chord) { return; }
      try {
        if (step % 8 === 0) { try { musicPadChord(chord, 60 / 72 * 8 * 0.95); } catch (_) {} }
        if (step % 4 === 2) {
          var idx = 0;
          try { idx = (step + Math.floor(step / 8)) % MUSIC_ARP_SCALE.length; } catch (_) { idx = 0; }
          try { musicTone(MUSIC_ARP_SCALE[idx] / 2, 0.6, 'sine', 0.028, musicEngine.padBus); } catch (_) {}
        }
        if (step % 16 === 8) { try { musicBassNote(chord[0] / 2, 1.4); } catch (_) {} }
      } catch (_) {}
    } catch (_) {}
  }
  function musicGameStep(step) {
    try {
      var chord = null;
      try { chord = MUSIC_CHORDS[Math.floor(step / 8) % MUSIC_CHORDS.length]; } catch (_) { chord = null; }
      if (!chord) { return; }
      var inten = 0.35;
      try { inten = musicEngine.intensity; } catch (_) {}
      try {
        if (step % 8 === 0) {
          var dur = 60 / musicClamp(musicEngine.tempo, 72, 168) * 8 * 0.9;
          try { musicPadChord(chord, dur); } catch (_) {}
        }
      } catch (_) {}
      try {
        var root = chord[0] / 2;
        try { if (musicEngine.nightShift) { root = root * 0.891; } } catch (_) {}
        if (step % 4 === 0) { try { musicBassNote(root, 0.55); } catch (_) {} }
        if (inten > 0.55 && step % 4 === 2) { try { musicBassNote(root * 1.5, 0.4); } catch (_) {} }
        if (inten > 0.75 && step % 2 === 1) { try { musicTensePulse(MUSIC_TENSE_CELL[step % 4], 0.3); } catch (_) {} }
      } catch (_) {}
      try {
        var density = 2;
        try {
          if (inten > 0.75) { density = 1; }
          else if (inten > 0.5) { density = 2; }
          else { density = 4; }
        } catch (_) { density = 2; }
        if (step % density === 1) {
          var f = 0;
          try { f = MUSIC_ARP_SCALE[(step * 5 + Math.floor(step / 8) * 3) % MUSIC_ARP_SCALE.length]; } catch (_) { f = 0; }
          try { if (musicEngine.nightShift) { f = f * 0.944; } } catch (_) {}
          var vol = 0.035 + inten * 0.05;
          try { musicArpNote(f, 0.32, vol); if (inten > 0.8 && step % 8 === 5) { musicArpNote(f * 2, 0.22, vol * 0.8); } } catch (_) {}
        }
      } catch (_) {}
      try {
        var low = false;
        try { var lp = musicEngine.lastPoll; if (lp && isFinite(lp.scans) && lp.scans <= 3 && lp.active) { low = true; } } catch (_) {}
        if (low && step % 2 === 0) { try { musicTensePulse(MUSIC_TENSE_CELL[(step / 2) % 4], 0.34); } catch (_) {} }
      } catch (_) {}
    } catch (_) {}
  }
  function musicEnginePulseCapture(streak) {
    try {
      var n = 0;
      try { n = isFinite(streak) ? Math.min(streak, 8) : 0; } catch (_) { n = 0; }
      try { musicEngine.intensity = musicClamp(musicEngine.intensity + 0.06 + n * 0.012, 0.15, 1); } catch (_) {}
    } catch (_) {}
  }
  function musicStingNotes(notes, gap, dur, type, vol) {
    try {
      if (!notes || !notes.length || !musicEngine.unlocked || !musicEngine.ctx || !musicEngine.stingBus || !musicEngineAllowed()) { return; }
      for (var i = 0; i < notes.length; i++) {
        (function (idx) {
          try {
            setTimeout(function () {
              try {
                if ((typeof document !== 'undefined' && document.hidden) || !musicEngineAllowed()) { return; }
                try { musicTone(notes[idx], dur, type, vol, musicEngine.stingBus); } catch (_) {}
              } catch (_) {}
            }, idx * gap);
          } catch (_) {}
        })(i);
      }
      try { musicStats.stingers++; musicSaveStats(); } catch (_) {}
    } catch (_) {}
  }
  function musicStingCapture(night) {
    try {
      if (!musicEngine.unlocked || !musicEngine.ctx || !musicEngineAllowed()) { return; }
      var seq = [523.25, 659.25, 783.99, 1046.5];
      try { if (night) { seq = [523.25, 659.25, 783.99, 1046.5, 1318.5]; } } catch (_) {}
      try { musicStingNotes(seq, 70, 0.32, 'triangle', 0.11); } catch (_) {}
      try { musicTone(130.81, 0.5, 'sine', 0.1, musicEngine.stingBus, 65.4); } catch (_) {}
    } catch (_) {}
  }
  function musicStingVictory() {
    try {
      if (!musicEngine.unlocked || !musicEngine.ctx || !musicEngineAllowed()) { return; }
      try { musicStingNotes([392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98], 110, 0.5, 'triangle', 0.1); } catch (_) {}
      try { setTimeout(function () { try { musicPadChord(MUSIC_CHORDS[4], 2.4); } catch (_) {} }, 770); } catch (_) {}
    } catch (_) {}
  }
  function musicStingDefeat() {
    try {
      if (!musicEngine.unlocked || !musicEngine.ctx || !musicEngineAllowed()) { return; }
      try { musicStingNotes([329.63, 293.66, 246.94, 196.0, 164.81], 150, 0.55, 'sawtooth', 0.06); } catch (_) {}
      try { musicTone(55.0, 1.4, 'sine', 0.12, musicEngine.stingBus, 38.0); } catch (_) {}
    } catch (_) {}
  }
  function musicEngineStartLoop() {
    try {
      if (musicEngine.timer) { return; }
      var stepMs = 240;
      try { stepMs = Math.round(60000 / musicClamp(musicEngine.tempo || 96, 72, 168) / 2); } catch (_) { stepMs = 240; }
      try {
        musicEngine.timer = setInterval(function () {
          try { musicEngineTick(); } catch (_) {}
          try {
            var want = Math.round(60000 / musicClamp(musicEngine.tempo || 96, 72, 168) / 2);
            if (Math.abs(want - stepMs) > 40) {
              stepMs = want;
              try { if (musicEngine.timer) { clearInterval(musicEngine.timer); } } catch (_) {}
              try { musicEngine.timer = null; } catch (_) {}
              try { musicEngineStartLoop(); } catch (_) {}
            }
          } catch (_) {}
        }, stepMs);
      } catch (_) {}
      try {
        musicEngine.pollTimer = setInterval(function () {
          try { musicPollIntensity(); } catch (_) {}
          try {
            if (musicEngine.ctx && musicEngine.master && !musicEngine.ducked) {
              try { musicEngine.master.gain.setTargetAtTime(musicEngineAllowed() ? 0.15 : 0.0001, musicEngine.ctx.currentTime, 0.2); } catch (_) {}
            }
          } catch (_) {}
        }, 500);
      } catch (_) {}
    } catch (_) {}
  }
  function musicEngineUnlock() {
    try {
      if (musicEngine.unlocked && musicEngine.ctx) { try { musicEngineResume(); } catch (_) {} return; }
      var ok = false;
      try { ok = musicEngineEnsure(); } catch (_) { ok = false; }
      if (!ok) { return; }
      try { musicEngineResume(); musicEngine.unlocked = true; } catch (_) {}
      try { musicPollIntensity(); musicEngineStartLoop(); } catch (_) {}
      try { window.__lostCityMusic.engine = 'running'; } catch (_) {}
    } catch (_) {}
  }
  function musicEngineHandleVisibility() {
    try {
      var hidden = false;
      try { hidden = !!(typeof document !== 'undefined' && document.hidden); } catch (_) { hidden = false; }
      if (hidden) {
        try { musicEngineDuck(true); } catch (_) {}
        try { setTimeout(function () { try { if (typeof document !== 'undefined' && document.hidden) { musicEngineSuspend(); } } catch (_) {} }, 600); } catch (_) {}
      } else {
        try {
          if (musicEngine.unlocked && musicEngineAllowed()) { try { musicEngineResume(); musicEngineDuck(false); } catch (_) {} }
        } catch (_) {}
      }
    } catch (_) {}
  }
  var musicToggleBtn = null; var musicReportEl = null; // toggle + run report
  function musicBuildToggle() {
    try {
      if (musicToggleBtn && musicToggleBtn.parentElement) { return; }
      var bar = null;
      try { bar = document.createElement('div'); } catch (_) { return; }
      try { bar.id = 'lost-city-music-bar'; } catch (_) {}
      try {
        Object.assign(bar.style, { position: 'absolute', right: '12px', bottom: '12px', zIndex: '33', display: 'flex', gap: '6px', alignItems: 'center' });
      } catch (_) {}
      var btn = null;
      try { btn = document.createElement('button'); } catch (_) { return; }
      try { btn.type = 'button'; btn.id = 'lost-city-music-toggle-btn'; btn.setAttribute('aria-label', 'Toggle adaptive music'); } catch (_) {}
      try {
        Object.assign(btn.style, { minHeight: '32px', padding: '4px 10px', borderRadius: '8px', border: '1px solid #818cf8', background: 'rgba(8,8,30,0.88)', color: '#e0e7ff', font: '600 11px system-ui', cursor: 'pointer' });
      } catch (_) {}
      function paint() {
        try { var on = !!musicSettings.musicOn; try { btn.textContent = (on ? 'Music on' : 'Music off') + (musicNight.active ? ' · Night' : ''); btn.style.opacity = on ? '1' : '0.72'; } catch (_) {} } catch (_) {}
      }
      try {
        btn.addEventListener('click', function (e) {
          try {
            try { if (e && e.stopPropagation) { e.stopPropagation(); } } catch (_) {}
            try { musicSettings.musicOn = !musicSettings.musicOn; musicSaveSettings(); } catch (_) {}
            try {
              if (musicSettings.musicOn) { musicEngineUnlock(); musicEngineDuck(false); }
              else { musicEngineDuck(true); }
            } catch (_) {}
            try { paint(); } catch (_) {}
            try { musicToast('Adaptive music ' + (musicSettings.musicOn ? 'on' : 'off'), musicSettings.musicOn ? 'Synth score follows streak and scans.' : 'Muted. Night Ops bonuses still apply.', 2600); } catch (_) {}
          } catch (_) {}
        });
      } catch (_) {}
      try {
        var host = null;
        try { host = (music$('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body; } catch (_) { host = document.body; }
        try { bar.appendChild(btn); if (host) { host.appendChild(bar); } } catch (_) {}
      } catch (_) {}
      try { musicToggleBtn = btn; } catch (_) {}
      try { paint(); } catch (_) {}
    } catch (_) {}
  }
  function musicReportRun() {
    try {
      var over = null;
      try { over = music$('TEMPLATE-4weird-game-over-screen'); } catch (_) { over = null; }
      if (!over) { return; }
      try {
        if (!musicReportEl || !musicReportEl.parentElement) {
          try { musicReportEl = document.createElement('div'); } catch (_) { return; }
          try { musicReportEl.id = 'lost-city-music-report'; } catch (_) {}
          try { musicReportEl.style.cssText = 'margin:8px auto 0;max-width:440px;color:#c7d2fe;font:400 12px/1.6 system-ui;text-align:center'; } catch (_) {}
          try { over.appendChild(musicReportEl); } catch (_) {}
        }
      } catch (_) {}
      try {
        var st = musicReadState();
        var line = 'Music DLC — night bonus this run: +' + (musicNight.bonusTotal || 0);
        try {
          if (st) {
            line += ' · sector ' + st.sector + ' · streak x' + st.streak + ' · score ' + st.score;
            line += ' · heard ' + (musicStats.capturesHeard || 0) + ' captures · lifetime night +' + (musicStats.nightBonus || 0);
            line += musicSettings.musicOn ? ' · score on' : ' · score off';
          }
        } catch (_) {}
        try { musicReportEl.textContent = line; } catch (_) {}
      } catch (_) {}
    } catch (_) {}
  }
  function musicInstallGestureUnlock() {
    try {
      var fired = false;
      function fire() {
        try {
          if (fired) { return; }
          fired = true;
          try { musicEngineUnlock(); if (musicEngineAllowed()) { musicEngineResume(); } } catch (_) {}
        } catch (_) {}
      }
      try { window.addEventListener('pointerdown', fire, { passive: true }); } catch (_) {
        try { window.addEventListener('pointerdown', fire); } catch (_) {}
      }
      try { window.addEventListener('keydown', fire); } catch (_) {}
      try { window.addEventListener('touchend', fire, { passive: true }); } catch (_) {
        try { window.addEventListener('touchend', fire); } catch (_) {}
      }
      try {
        var start = music$('TEMPLATE-4weird-start-btn');
        var canvas = music$('TEMPLATE-4weird-gameCanvas');
        try { if (start) { start.addEventListener('click', fire); } } catch (_) {}
        try { if (canvas) { canvas.addEventListener('click', fire); } } catch (_) {}
      } catch (_) {}
      try { document.addEventListener('visibilitychange', musicEngineHandleVisibility); } catch (_) {}
      try { window.addEventListener('pagehide', function () { try { musicEngineSuspend(); } catch (_) {} }); } catch (_) {}
    } catch (_) {}
  }

  // Boot.
  try {
    try { musicInstallNightWrappers(); musicBuildToggle(); } catch (_) {}
    try { musicInstallGestureUnlock(); musicPaintNightBadge(); } catch (_) {}
    try { musicPollIntensity(); } catch (_) {}
    try { window.__lostCityMusic.ready = true; window.__lostCityMusic.nightOps = true; } catch (_) {}
  } catch (_) {}
})();
