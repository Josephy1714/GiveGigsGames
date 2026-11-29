// The MADI AI Universe - DLC Music Module (v2, adaptive audio + elite bounty)
// Loads AFTER games/the-madi-ai-universe/dlc-systems.js. Wraps globals only,
// adds zero assets: all music/SFX are synthesized with WebAudio. Silent bail
// on any failure so the base game and DLC v1 keep working untouched.
// Guard namespace: window.__madiUniverseMusic (DLC v1 uses __madiUniverseDLC).
// Storage keys: madiu-music-* (DLC v1 uses madiu-dlc-*).
// DOM ids: madiu-music-* (DLC v1 builds id-less panel/buttons).
(function () {
  'use strict';
  try {
    if (window.__madiUniverseMusic) return;
    window.__madiUniverseMusic = { version: 2, engine: 'webaudio', assets: 'none' };
  } catch (_) { return; }
  var MUSIC_ON_KEY = 'madiu-music-enabled-v1';
  var MUSIC_BOUNTY_KEY = 'madiu-music-bounty-v1';
  var MUSIC_PREF_KEY = 'madiu-music-prefs-v1';
  try {
    if (typeof window.damageGlitch !== 'function') return;
    if (typeof window.collectPacket !== 'function') return;
    if (typeof window.fireEmpPulse !== 'function') return;
  } catch (_) { return; }

  function $(id) { try { return document.getElementById(id); } catch (_) { return null; } }
  function now() { try { return Date.now(); } catch (_) { return 0; } }
  function read() {
    try {
      return {
        wave: (typeof wave !== 'undefined') ? wave : 1,
        score: (typeof score !== 'undefined') ? score : 0,
        combo: (typeof combo !== 'undefined') ? combo : 1,
        integrity: (typeof integrity !== 'undefined') ? integrity : 100,
        progress: (typeof waveProgress !== 'undefined') ? waveProgress : 0,
        target: (typeof waveTarget !== 'undefined') ? waveTarget : 8,
        active: (typeof gameActive !== 'undefined') ? gameActive : false,
        explore: (typeof exploreMode !== 'undefined') ? exploreMode : false,
        muted: (typeof isMuted !== 'undefined') ? !!isMuted : false
      };
    } catch (_) {
      return { wave: 1, score: 0, combo: 1, integrity: 100, progress: 0, target: 8, active: false, explore: false, muted: false };
    }
  }
  function storeGet(key, fallback) {
    try {
      var raw = null;
      try { raw = localStorage.getItem(key); } catch (_) { return fallback; }
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object') ? parsed : fallback;
    } catch (_) { return fallback; }
  }
  function storeSet(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {} }
  function storeBool(key, fallback) {
    try {
      var raw = null;
      try { raw = localStorage.getItem(key); } catch (_) { return fallback; }
      if (raw === null || typeof raw === 'undefined') return fallback;
      if (raw === '1' || raw === 'true') return true;
      if (raw === '0' || raw === 'false') return false;
      try { return !!JSON.parse(raw); } catch (_) { return fallback; }
    } catch (_) { return fallback; }
  }
  function storeBoolSet(key, v) { try { localStorage.setItem(key, v ? '1' : '0'); } catch (_) {} }

  var prefs = Object.assign({ enabled: true, volume: 0.8, battleGain: 0.9 }, storeGet(MUSIC_PREF_KEY, {}));
  var musicOn = storeBool(MUSIC_ON_KEY, prefs.enabled !== false);
  var bounty = Object.assign(
    { totalPaid: 0, waves: {}, bestWave: 1, bestPaidWave: 0, lifetimeElites: 0 },
    storeGet(MUSIC_BOUNTY_KEY, {})
  );
  function savePrefs() { try { storeSet(MUSIC_PREF_KEY, prefs); storeBoolSet(MUSIC_ON_KEY, musicOn); } catch (_) {} }
  function saveBounty() { try { storeSet(MUSIC_BOUNTY_KEY, bounty); } catch (_) {} }

  // ---- toast stack (own ids, own corner) ----
  var toastWrap = null;
  function ensureMusicToasts() {
    try {
      if (toastWrap && toastWrap.parentElement) return toastWrap;
      var found = $('madiu-music-toast-wrap');
      if (found) { toastWrap = found; return toastWrap; }
      toastWrap = document.createElement('div');
      toastWrap.id = 'madiu-music-toast-wrap';
      toastWrap.setAttribute('aria-live', 'polite');
      Object.assign(toastWrap.style, {
        position: 'absolute', left: '12px', bottom: '56px', zIndex: '32',
        display: 'flex', flexDirection: 'column', gap: '8px',
        maxWidth: 'min(330px, 72%)', pointerEvents: 'none'
      });
      var host = null;
      try { host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body; } catch (_) { host = document.body; }
      host.appendChild(toastWrap);
      return toastWrap;
    } catch (_) { return null; }
  }
  function musicToast(title, body, ms) {
    try {
      var wrap = ensureMusicToasts();
      if (!wrap) return;
      var el = document.createElement('div');
      el.className = 'madiu-music-toast';
      Object.assign(el.style, {
        background: 'rgba(12,4,32,0.93)', border: '1px solid #a78bfa', borderRadius: '10px',
        color: '#ede9fe', padding: '8px 12px', font: '600 12px/1.4 system-ui',
        boxShadow: '0 6px 24px rgba(0,0,0,0.45)', pointerEvents: 'auto'
      });
      var strong = document.createElement('div');
      strong.textContent = String(title);
      strong.style.color = '#c4b5fd';
      el.appendChild(strong);
      if (body) {
        var sub = document.createElement('div');
        sub.textContent = String(body);
        sub.style.fontWeight = '400';
        sub.style.color = '#ddd6fe';
        el.appendChild(sub);
      }
      wrap.appendChild(el);
      while (wrap.children.length > 3) { try { wrap.removeChild(wrap.firstChild); } catch (_) { break; } }
      setTimeout(function () { try { el.remove(); } catch (_) {} }, ms || 3400);
    } catch (_) {}
  }

  // ---- adaptive WebAudio engine (zero assets) ----
  var eng = {
    ctx: null, master: null, musicBus: null, padFilter: null, padNodes: [],
    battleTimer: null, arpStep: 0, lastPulseAt: 0, started: false,
    ducked: false, padMode: 'menu', beatCount: 0
  };
  function baseMuted() { try { return (typeof isMuted !== 'undefined') && !!isMuted; } catch (_) { return false; } }
  function effGain() {
    try {
      if (!musicOn) return 0;
      if (baseMuted()) return 0;
      if (document.hidden) return 0;
      if (eng.ducked) return 0.04;
      var v = Number(prefs.volume);
      if (!isFinite(v)) v = 0.8;
      v = Math.max(0, Math.min(1, v));
      return 0.16 * v;
    } catch (_) { return 0; }
  }
  function ensureCtx() {
    try {
      if (eng.ctx) {
        try { if (eng.ctx.state === 'suspended') eng.ctx.resume(); } catch (_) {}
        return eng.ctx;
      }
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      eng.ctx = new AC();
      try { if (eng.ctx.state === 'suspended') eng.ctx.resume(); } catch (_) {}
      eng.master = eng.ctx.createGain();
      eng.master.gain.setValueAtTime(effGain(), eng.ctx.currentTime);
      try {
        var comp = eng.ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-22, eng.ctx.currentTime);
        comp.ratio.setValueAtTime(8, eng.ctx.currentTime);
        eng.master.connect(comp);
        comp.connect(eng.ctx.destination);
      } catch (_) {
        try { eng.master.connect(eng.ctx.destination); } catch (_) {}
      }
      eng.musicBus = eng.ctx.createGain();
      eng.musicBus.gain.setValueAtTime(1, eng.ctx.currentTime);
      eng.musicBus.connect(eng.master);
      return eng.ctx;
    } catch (_) { return null; }
  }
  function applyGain() {
    try {
      if (!eng.ctx || !eng.master) return;
      eng.master.gain.setTargetAtTime(effGain(), eng.ctx.currentTime, 0.12);
    } catch (_) {}
  }
  // Space-ambient menu pad: two detuned triangles + slow beating fifth.
  function startMenuPad() {
    try {
      if (!ensureCtx()) return;
      stopPadNodes();
      var ctx = eng.ctx;
      eng.padMode = 'menu';
      eng.padFilter = ctx.createBiquadFilter();
      eng.padFilter.type = 'lowpass';
      eng.padFilter.frequency.setValueAtTime(720, ctx.currentTime);
      eng.padFilter.Q.setValueAtTime(0.6, ctx.currentTime);
      eng.padFilter.connect(eng.musicBus);
      var freqs = [110, 164.81, 220, 277.18];
      freqs.forEach(function (f, i) {
        try {
          var osc = ctx.createOscillator();
          osc.type = (i % 2 === 0) ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(f, ctx.currentTime);
          osc.detune.setValueAtTime((i - 1.5) * 4, ctx.currentTime);
          var g = ctx.createGain();
          g.gain.setValueAtTime(0.055, ctx.currentTime);
          var lfo = ctx.createOscillator();
          lfo.type = 'sine';
          lfo.frequency.setValueAtTime(0.05 + i * 0.03, ctx.currentTime);
          var lfoG = ctx.createGain();
          lfoG.gain.setValueAtTime(0.025, ctx.currentTime);
          lfo.connect(lfoG); lfoG.connect(g.gain);
          osc.connect(g); g.connect(eng.padFilter);
          osc.start(); lfo.start();
          eng.padNodes.push(osc, lfo);
        } catch (_) {}
      });
      eng.started = true;
    } catch (_) {}
  }
  function stopPadNodes() {
    try {
      (eng.padNodes || []).forEach(function (n) { try { n.stop(); } catch (_) {} try { n.disconnect(); } catch (_) {} });
      eng.padNodes = [];
      if (eng.padFilter) { try { eng.padFilter.disconnect(); } catch (_) {} eng.padFilter = null; }
    } catch (_) {}
  }
  function setBattlePad() {
    try {
      if (!eng.ctx || !eng.padFilter) return;
      eng.padMode = 'battle';
      eng.padFilter.frequency.setTargetAtTime(1400, eng.ctx.currentTime, 0.6);
    } catch (_) {}
  }
  function setMenuPad() {
    try {
      if (!eng.ctx || !eng.padFilter) return;
      eng.padMode = 'menu';
      eng.padFilter.frequency.setTargetAtTime(720, eng.ctx.currentTime, 0.8);
    } catch (_) {}
  }
  function blip(freq, at, dur, type, vol) {
    try {
      if (!eng.ctx || !eng.musicBus) return;
      var osc = eng.ctx.createOscillator();
      var g = eng.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, at);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(Math.max(0.001, vol || 0.06), at + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, at + (dur || 0.22));
      osc.connect(g); g.connect(eng.musicBus);
      osc.start(at); osc.stop(at + (dur || 0.22) + 0.05);
    } catch (_) {}
  }
  // Battle layer tick: heartbeat bass follows integrity, arp follows combo.
  function battleTick() {
    try {
      if (!musicOn) return;
      if (!eng.ctx || !eng.musicBus) return;
      var s = read();
      applyGain();
      if (!s.active) { setMenuPad(); return; }
      setBattlePad();
      var t = eng.ctx.currentTime + 0.02;
      var integrity = Math.max(0, Math.min(100, Number(s.integrity) || 0));
      var combo = Math.max(1, Math.min(5, Number(s.combo) || 1));
      var lowAlert = integrity < 35;
      eng.beatCount++;
      // Heartbeat bass: slow when healthy, urgent double-thump when critical.
      var bassVol = 0.09 * Number(prefs.battleGain || 0.9);
      if (lowAlert) {
        // Red-alert pulse: minor-second siren + double kick.
        blip(660, t, 0.16, 'square', 0.045);
        blip(622, t + 0.18, 0.16, 'square', 0.045);
        blip(55, t, 0.22, 'sine', bassVol + 0.03);
        blip(55, t + 0.24, 0.2, 'sine', bassVol);
        if (eng.beatCount % 2 === 0) blip(440, t + 0.1, 0.3, 'sawtooth', 0.03);
      } else if (integrity < 65) {
        blip(82.4, t, 0.24, 'sine', bassVol);
        blip(110, t + 0.24, 0.2, 'sine', bassVol * 0.8);
      } else {
        blip(65.4, t, 0.4, 'sine', bassVol * 0.9);
        if (eng.beatCount % 4 === 0) blip(98, t + 0.2, 0.35, 'triangle', 0.05);
      }
      // Combo arp: silent below x3, pentatonic climb at x3+, octave up at x5.
      if (combo >= 3) {
        var scale = combo >= 5
          ? [523.25, 587.33, 659.25, 783.99, 880, 1046.5]
          : [392, 440, 523.25, 587.33, 659.25, 783.99];
        var idx = eng.arpStep % scale.length;
        var note = scale[idx];
        if (lowAlert) note = scale[(idx + 2) % scale.length];
        blip(note, t + 0.05, 0.18, 'triangle', combo >= 5 ? 0.075 : 0.055);
        if (combo >= 4) blip(scale[(idx + 2) % scale.length], t + 0.16, 0.14, 'sine', 0.04);
        eng.arpStep++;
      }
      // Wave shimmer: gentle high ping on even beats keeps momentum.
      if (eng.beatCount % 8 === 0 && !lowAlert) blip(1568, t + 0.1, 0.5, 'sine', 0.02);
    } catch (_) {}
  }
  function startBattleLoop() {
    try {
      if (eng.battleTimer) return;
      eng.battleTimer = setInterval(function () { try { battleTick(); } catch (_) {} }, 480);
    } catch (_) {}
  }
  // One-shots: EMP boom, packet chime, wave-clear fanfare, bounty sting.
  function empBoom() {
    try {
      if (!musicOn || baseMuted()) return;
      if (!ensureCtx()) return;
      var ctx = eng.ctx, t = ctx.currentTime;
      var osc = ctx.createOscillator(); var g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.5);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(g); g.connect(eng.musicBus);
      osc.start(t); osc.stop(t + 0.7);
      var nz = ctx.createBufferSource();
      var len = Math.floor(ctx.sampleRate * 0.3);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
      nz.buffer = buf;
      var ng = ctx.createGain(); ng.gain.setValueAtTime(0.08, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.setValueAtTime(900, t);
      nz.connect(hp); hp.connect(ng); ng.connect(eng.musicBus);
      nz.start(t);
    } catch (_) {}
  }
  function packetChime() {
    try {
      if (!musicOn || baseMuted()) return;
      if (!ensureCtx()) return;
      var t = eng.ctx.currentTime + 0.01;
      var s = read();
      var base = (s.combo || 1) >= 4 ? 659.25 : 523.25;
      blip(base, t, 0.14, 'sine', 0.07);
      blip(base * 1.25, t + 0.07, 0.16, 'sine', 0.06);
      blip(base * 1.5, t + 0.14, 0.2, 'triangle', 0.05);
    } catch (_) {}
  }
  function waveFanfare() {
    try {
      if (!musicOn || baseMuted()) return;
      if (!ensureCtx()) return;
      var t = eng.ctx.currentTime + 0.01;
      var seq = [440, 554.37, 659.25, 880];
      seq.forEach(function (f, i) {
        blip(f, t + i * 0.11, 0.28, 'triangle', 0.08);
        blip(f / 2, t + i * 0.11, 0.3, 'sine', 0.05);
      });
      blip(1318.5, t + 0.46, 0.4, 'sine', 0.035);
    } catch (_) {}
  }
  function bountySting(count) {
    try {
      if (!musicOn || baseMuted()) return;
      if (!ensureCtx()) return;
      var t = eng.ctx.currentTime + 0.01;
      var n = Math.max(1, Math.min(4, Number(count) || 1));
      for (var i = 0; i < n; i++) {
        blip(987.77, t + i * 0.09, 0.16, 'square', 0.04);
        blip(1318.5, t + i * 0.09 + 0.045, 0.14, 'sine', 0.035);
      }
    } catch (_) {}
  }
  function hookMusic(name, fn) {
    try {
      var orig = window[name];
      if (typeof orig !== 'function') return;
      window[name] = function () {
        try { return fn.apply(null, [orig].concat([].slice.call(arguments))); }
        catch (_) { try { return orig.apply(null, arguments); } catch (_) {} }
      };
    } catch (_) {}
  }

  // ---- ONE content addition: Elite Bounty Board ----
  // Tracks elites destroyed per wave via poll + kill hooks. When a wave ends,
  // every elite beyond the first in that wave pays +100 score (guarded, once).
  var bountyRun = { wave: 1, elitesThisWave: 0, paidWaves: {}, lastPaidAt: 0 };
  var bountyPanel = null; var bountyLine = null; var reportLine = null; var musicBtn = null; var volDown = null; var volUp = null;
  function bountyInitWave(w) {
    try {
      bountyRun.wave = w;
      if (typeof bountyRun.elitesThisWave !== 'number') bountyRun.elitesThisWave = 0;
    } catch (_) {}
  }
  function payBountyForWave(w, eliteCount) {
    try {
      if (!eliteCount || eliteCount < 2) return;
      if (bountyRun.paidWaves[w]) return;
      if (typeof gameActive !== 'undefined' && !gameActive) return;
      var extra = eliteCount - 1;
      var bonus = extra * 100;
      if (!(bonus > 0)) return;
      bountyRun.paidWaves[w] = { elites: eliteCount, bonus: bonus, at: now() };
      bounty.totalPaid += bonus;
      bounty.lifetimeElites += eliteCount;
      if (w > bounty.bestWave) bounty.bestWave = w;
      if (bonus > (bounty.bestPaidWave || 0)) bounty.bestPaidWave = bonus;
      try { bounty.waves[String(w)] = { elites: eliteCount, bonus: bonus }; } catch (_) {}
      saveBounty();
      try {
        score += bonus;
        if (typeof saveBest === 'function') saveBest(score, wave);
        if (typeof updateHUD === 'function') updateHUD();
      } catch (_) {}
      bountySting(Math.min(4, extra));
      musicToast('🎯 Elite Bounty — Wave ' + w, '+' + bonus + ' for ' + extra + ' extra elite' + (extra > 1 ? 's' : '') + ' beyond the first (' + eliteCount + ' total).');
      refreshMusicUI();
    } catch (_) {}
  }
  function pollBounty() {
    try {
      var s = read();
      if (!s.active) return;
      var w = s.wave || 1;
      if (w !== bountyRun.wave) {
        // Wave rolled over: settle the wave we just left, then start the new one.
        var finished = bountyRun.wave;
        var count = bountyRun.elitesThisWave || 0;
        try { payBountyForWave(finished, count); } catch (_) {}
        bountyRun.wave = w;
        bountyRun.elitesThisWave = 0;
        try { waveFanfare(); } catch (_) {}
        refreshMusicUI();
      }
    } catch (_) {}
  }
  function refreshMusicUI() {
    try {
      var s = read();
      if (bountyLine) {
        var c = bountyRun.elitesThisWave || 0;
        var need = c <= 0 ? 'hunt an elite to open the bounty' : (c === 1 ? '1 elite banked — +100 per extra elite' : c + ' elites banked');
        bountyLine.textContent = '🎯 Bounty W' + (bountyRun.wave || s.wave) + ': ' + need + ' · lifetime + ' + (bounty.totalPaid || 0);
      }
      if (reportLine) {
        reportLine.textContent = '🎵 ' + (musicOn ? 'Music ON' : 'Music OFF') +
          ' · pad: ' + (s.active ? (s.integrity < 35 ? 'RED ALERT' : 'battle') : 'ambient') +
          ' · combo x' + s.combo + ' · bounty + ' + (bounty.totalPaid || 0) + ' · W' + s.wave;
      }
      if (musicBtn) {
        musicBtn.textContent = musicOn ? '🎵 Music: ON' : '🎵 Music: OFF';
        musicBtn.setAttribute('aria-pressed', musicOn ? 'true' : 'false');
      }
    } catch (_) {}
  }
  function setMusicOn(v) {
    try {
      musicOn = !!v;
      prefs.enabled = musicOn;
      savePrefs();
      applyGain();
      if (musicOn) {
        try { ensureCtx(); } catch (_) {}
        try { if (!eng.padFilter) startMenuPad(); } catch (_) {}
        startBattleLoop();
      } else {
        applyGain();
      }
      refreshMusicUI();
    } catch (_) {}
  }
  function bumpVolume(d) {
    try {
      var v = Number(prefs.volume);
      if (!isFinite(v)) v = 0.8;
      v = Math.max(0.2, Math.min(1, v + d));
      prefs.volume = Math.round(v * 100) / 100;
      savePrefs();
      applyGain();
      refreshMusicUI();
    } catch (_) {}
  }
  function buildMusicUI() {
    try {
      if ($('madiu-music-bounty-board')) {
        try {
          bountyPanel = $('madiu-music-bounty-board');
          bountyLine = $('madiu-music-bounty-line');
          reportLine = $('madiu-music-report-line');
          musicBtn = $('madiu-music-toggle-btn');
        } catch (_) {}
        refreshMusicUI();
        return;
      }
      bountyPanel = document.createElement('div');
      bountyPanel.id = 'madiu-music-bounty-board';
      Object.assign(bountyPanel.style, {
        position: 'absolute', left: '12px', top: '64px', zIndex: '29',
        display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'stretch',
        maxWidth: 'min(300px, 64%)'
      });
      musicBtn = document.createElement('button');
      musicBtn.type = 'button'; musicBtn.id = 'madiu-music-toggle-btn';
      musicBtn.title = 'Toggle adaptive music (M). Base mute always wins.';
      Object.assign(musicBtn.style, {
        minHeight: '36px', padding: '6px 10px', border: '1px solid #a78bfa',
        borderRadius: '8px', color: '#ede9fe', background: 'rgba(12,4,32,0.88)',
        font: '600 12px system-ui', cursor: 'pointer'
      });
      musicBtn.addEventListener('click', function (e) { try { e.stopPropagation(); } catch (_) {} setMusicOn(!musicOn); });
      bountyPanel.appendChild(musicBtn);
      var volRow = document.createElement('div');
      volRow.id = 'madiu-music-vol-row';
      Object.assign(volRow.style, { display: 'flex', gap: '6px' });
      volDown = document.createElement('button');
      volDown.type = 'button'; volDown.id = 'madiu-music-vol-down'; volDown.textContent = '− Vol';
      volDown.title = 'Quieter adaptive music';
      volUp = document.createElement('button');
      volUp.type = 'button'; volUp.id = 'madiu-music-vol-up'; volUp.textContent = '+ Vol';
      volUp.title = 'Louder adaptive music (still modest)';
      [volDown, volUp].forEach(function (b) {
        Object.assign(b.style, {
          flex: '1', minHeight: '30px', border: '1px solid #7c6bb0', borderRadius: '8px',
          color: '#ede9fe', background: 'rgba(12,4,32,0.8)', font: '600 11px system-ui', cursor: 'pointer'
        });
      });
      volDown.addEventListener('click', function (e) { try { e.stopPropagation(); } catch (_) {} bumpVolume(-0.1); });
      volUp.addEventListener('click', function (e) { try { e.stopPropagation(); } catch (_) {} bumpVolume(0.1); });
      volRow.appendChild(volDown); volRow.appendChild(volUp);
      bountyPanel.appendChild(volRow);
      bountyLine = document.createElement('div');
      bountyLine.id = 'madiu-music-bounty-line';
      bountyLine.style.cssText = 'color:#c4b5fd;font:600 11px system-ui;text-align:left;background:rgba(12,4,32,0.8);border:1px solid #6d5aa8;border-radius:8px;padding:6px 8px';
      bountyPanel.appendChild(bountyLine);
      reportLine = document.createElement('div');
      reportLine.id = 'madiu-music-report-line';
      reportLine.setAttribute('aria-live', 'polite');
      reportLine.style.cssText = 'color:#a5b4fc;font:400 11px system-ui;text-align:left;background:rgba(2,6,23,0.8);border:1px solid #4c5a8a;border-radius:8px;padding:6px 8px';
      bountyPanel.appendChild(reportLine);
      var host = null;
      try { host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body; } catch (_) { host = document.body; }
      host.appendChild(bountyPanel);
      refreshMusicUI();
    } catch (_) {}
  }
  // Key-shift the battle arp root by wave so long runs keep evolving.
  function waveRoot() {
    try {
      var s = read();
      var steps = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
      var semi = steps[((s.wave || 1) - 1) % steps.length];
      return Math.pow(2, semi / 12);
    } catch (_) { return 1; }
  }
  function integritySwell() {
    try {
      if (!eng.ctx || !eng.musicBus) return;
      var s = read();
      if (!s.active) return;
      var t = eng.ctx.currentTime + 0.02;
      var k = waveRoot();
      // Soft swell chord marks the current wave root; louder when hurt.
      var hurt = 1 - Math.max(0, Math.min(1, (s.integrity || 100) / 100));
      blip(220 * k, t, 0.7, 'sine', 0.025 + hurt * 0.03);
      blip(277.18 * k, t + 0.08, 0.7, 'sine', 0.02 + hurt * 0.025);
      blip(329.63 * k, t + 0.16, 0.7, 'sine', 0.018 + hurt * 0.02);
    } catch (_) {}
  }

  hookMusic('damageGlitch', function (orig, idx, originPos) {
    var victimElite = false; var victimHp = 0;
    try { var e = enemies[idx]; victimElite = !!(e && e.elite); victimHp = e ? e.hp : 0; } catch (_) {}
    var result = null;
    try { result = orig(idx, originPos); } catch (_) {}
    try {
      if (victimHp <= 1) {
        if (victimElite) {
          bountyRun.elitesThisWave = (bountyRun.elitesThisWave || 0) + 1;
          refreshMusicUI();
        }
      }
    } catch (_) {}
    return result;
  });
  hookMusic('collectPacket', function (orig, idx) {
    var result = null;
    try { result = orig(idx); } catch (_) {}
    try { packetChime(); } catch (_) {}
    try { refreshMusicUI(); } catch (_) {}
    return result;
  });
  hookMusic('fireEmpPulse', function (orig) {
    var result = null;
    try { result = orig(); } catch (_) {}
    try { empBoom(); } catch (_) {}
    return result;
  });
  hookMusic('resetRun', function (orig) {
    var result = null;
    try { result = orig(); } catch (_) {}
    try {
      var s = read();
      bountyRun = { wave: s.wave || 1, elitesThisWave: 0, paidWaves: {}, lastPaidAt: 0 };
      bountyInitWave(bountyRun.wave);
      ensureCtx();
      if (!eng.padFilter) startMenuPad();
      setBattlePad();
      startBattleLoop();
      integritySwell();
      refreshMusicUI();
    } catch (_) {}
    return result;
  });
  hookMusic('endGame', function (orig) {
    var result = null;
    try { result = orig(); } catch (_) {}
    try {
      // Settle the final wave's bounty before the run closes (guarded, once).
      payBountyForWave(bountyRun.wave, bountyRun.elitesThisWave || 0);
      try { setMenuPad(); } catch (_) {}
      try {
        var over = $('TEMPLATE-4weird-game-over-screen');
        if (over && !$('madiu-music-final-line')) {
          var d = document.createElement('div');
          d.id = 'madiu-music-final-line';
          d.style.cssText = 'margin:8px auto 0;max-width:420px;color:#c4b5fd;font:400 12px/1.6 system-ui;text-align:center';
          d.textContent = '🎵 Adaptive score: ' + (musicOn ? 'on' : 'muted') +
            ' · elite bounty lifetime + ' + (bounty.totalPaid || 0) +
            ' (best wave ' + (bounty.bestWave || 1) + ')';
          over.appendChild(d);
        } else if (over) {
          var again = $('madiu-music-final-line');
          if (again) again.textContent = '🎵 Adaptive score: ' + (musicOn ? 'on' : 'muted') +
            ' · elite bounty lifetime + ' + (bounty.totalPaid || 0) +
            ' (best wave ' + (bounty.bestWave || 1) + ')';
        }
      } catch (_) {}
      refreshMusicUI();
    } catch (_) {}
    return result;
  });

  // Gesture start (autoplay policy): first pointer/key unlocks the pad.
  function unlockOnGesture() {
    try {
      if (!musicOn) return;
      if (!ensureCtx()) return;
      if (!eng.padFilter) startMenuPad();
      startBattleLoop();
      applyGain();
    } catch (_) {}
  }
  // Hidden-tab duck: drop music to silence, restore on return (base mute wins).
  function onHideDuck() {
    try {
      eng.ducked = !!document.hidden;
      applyGain();
      if (!document.hidden) {
        try { if (eng.ctx && eng.ctx.state === 'suspended') eng.ctx.resume(); } catch (_) {}
        refreshMusicUI();
      }
    } catch (_) {}
  }
  try {
    document.addEventListener('pointerdown', function () { try { unlockOnGesture(); } catch (_) {} }, { passive: true });
    document.addEventListener('keydown', function (e) {
      try {
        if (e && e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
        try { unlockOnGesture(); } catch (_) {}
        if (e && (e.code === 'KeyM')) {
          try { setMusicOn(!musicOn); } catch (_) {}
          try { musicToast(musicOn ? '🎵 Adaptive music ON' : '🎵 Adaptive music OFF', 'Base mute (speaker button) always wins.'); } catch (_) {}
        }
      } catch (_) {}
    });
    document.addEventListener('visibilitychange', function () { try { onHideDuck(); } catch (_) {} });
    window.addEventListener('pagehide', function () { try { eng.ducked = true; applyGain(); } catch (_) {} });
    window.addEventListener('focus', function () { try { eng.ducked = !!document.hidden; applyGain(); } catch (_) {} });
    buildMusicUI();
    startBattleLoop();
    setInterval(function () { try { pollBounty(); } catch (_) {} }, 500);
    setInterval(function () { try { refreshMusicUI(); } catch (_) {} }, 1500);
    setInterval(function () { try { applyGain(); } catch (_) {} }, 2000);
    setInterval(function () {
      try {
        var s = read();
        if (s.active && (s.wave || 1) % 2 === 0) integritySwell();
      } catch (_) {}
    }, 9000);
    bountyInitWave(read().wave || 1);
    refreshMusicUI();
    try {
      window.__madiUniverseMusic.ready = true;
      window.__madiUniverseMusic.bounty = bountyRun;
    } catch (_) {}
  } catch (_) {}
})();
