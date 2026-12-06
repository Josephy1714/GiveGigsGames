// The MADI AI Universe - DLC Music Module (v3, sector-aware adaptive audio + elite bounty)
// Loads AFTER games/the-madi-ai-universe/dlc-systems.js. Wraps globals only,
// adds zero assets: all music/SFX are synthesized with WebAudio. Silent bail
// on any failure so the base game and DLC v1 keep working untouched.
// Guard namespace: window.__madiUniverseMusic (DLC v1 uses __madiUniverseDLC).
// Storage keys: madiu-music-* (DLC v1 uses madiu-dlc-*).
// DOM ids: madiu-music-*, hud-* extras, game-over-explore-btn (game.js owns
// the TEMPLATE-4weird-*, game-*, map-tooltip, end-*, explore-hub-btn ids and
// the damageGlitch/collectPacket/fireEmpPulse/resetRun/endGame globals this
// module hooks — those names and signatures are never changed here).
(function () {
  'use strict';
  try {
    if (window.__madiUniverseMusic) return;
    window.__madiUniverseMusic = { version: 3, engine: 'webaudio', assets: 'none' };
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
        muted: (typeof isMuted !== 'undefined') ? !!isMuted : false,
        emp: (typeof empCooldown !== 'undefined') ? Number(empCooldown) || 0 : 0,
        overdrive: (typeof overdriveTimer !== 'undefined') ? Number(overdriveTimer) || 0 : 0
      };
    } catch (_) {
      return { wave: 1, score: 0, combo: 1, integrity: 100, progress: 0, target: 8, active: false, explore: false, muted: false, emp: 0, overdrive: 0 };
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

  // ---- sector-aware track table (mirrors the 6 home sectors in game.js) ----
  // Each sector re-colors the generative score: root offset (semitones from A),
  // mode (scale recipe in semitones), pulse (battle tick ms), and brightness
  // (pad filter target Hz). Indexed by wave so long runs keep evolving.
  var SECTORS = [
    { slug: 'the-revenue-jungle', name: 'Revenue Jungle', root: 0, mode: [0, 2, 4, 7, 9], pulse: 480, bright: 1500 },
    { slug: 'temple-of-lost-revenue', name: 'Temple of Lost Revenue', root: 3, mode: [0, 2, 3, 7, 8], pulse: 520, bright: 1100 },
    { slug: 'the-pipeline-mountain', name: 'Pipeline Mountain', root: 5, mode: [0, 2, 4, 7, 9], pulse: 460, bright: 1700 },
    { slug: 'the-speed-portal', name: 'Speed Portal', root: 7, mode: [0, 2, 4, 6, 9], pulse: 400, bright: 1900 },
    { slug: 'the-revenue-dragon', name: 'Revenue Dragon', root: 10, mode: [0, 3, 5, 7, 10], pulse: 440, bright: 1300 },
    { slug: 'treasure-hunters', name: 'Treasure Hunters', root: 12, mode: [0, 2, 4, 7, 11], pulse: 500, bright: 1600 }
  ];
  function sectorForWave(w) {
    try {
      var idx = ((Math.max(1, Number(w) || 1) - 1) % SECTORS.length + SECTORS.length) % SECTORS.length;
      return SECTORS[idx];
    } catch (_) { return SECTORS[0]; }
  }
  function sectorFreq(semi, octave) {
    try { return 110 * Math.pow(2, semi / 12) * (octave || 1); }
    catch (_) { return 220; }
  }
  function sectorScaleFreqs(sector, degree, octave) {
    try {
      var scale = sector.mode;
      var oct = Math.floor(degree / scale.length);
      var note = scale[((degree % scale.length) + scale.length) % scale.length];
      return sectorFreq(sector.root + note, (octave || 2) * Math.pow(2, oct));
    } catch (_) { return 440; }
  }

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
        position: 'absolute', left: '12px', bottom: '122px', zIndex: '32',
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
    ctx: null, master: null, musicBus: null, echoBus: null, padFilter: null, padNodes: [],
    battleTimer: null, exploreTimer: null, arpStep: 0, lastPulseAt: 0, started: false,
    ducked: false, padMode: 'menu', beatCount: 0, chordStep: 0, noiseBuf: null, lastSector: ''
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
      // Space-echo send: one feedback delay so lead plucks trail off like
      // radar pings. Built once; blip() routes lead voices through it.
      try {
        var delay = eng.ctx.createDelay(1.0);
        delay.delayTime.setValueAtTime(0.31, eng.ctx.currentTime);
        var fb = eng.ctx.createGain();
        fb.gain.setValueAtTime(0.34, eng.ctx.currentTime);
        var wet = eng.ctx.createGain();
        wet.gain.setValueAtTime(0.22, eng.ctx.currentTime);
        eng.echoBus = eng.ctx.createGain();
        eng.echoBus.gain.setValueAtTime(1, eng.ctx.currentTime);
        eng.echoBus.connect(eng.musicBus);
        eng.echoBus.connect(delay);
        delay.connect(fb); fb.connect(delay);
        delay.connect(wet); wet.connect(eng.musicBus);
      } catch (_) { eng.echoBus = eng.musicBus; }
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
      return;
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
  function setBattlePad(sector) {
    try {
      if (!eng.ctx || !eng.padFilter) return;
      eng.padMode = 'battle';
      var bright = (sector && sector.bright) || 1400;
      eng.padFilter.frequency.setTargetAtTime(bright, eng.ctx.currentTime, 0.6);
    } catch (_) {}
  }
  function setMenuPad() {
    try {
      if (!eng.ctx || !eng.padFilter) return;
      eng.padMode = 'menu';
      eng.padFilter.frequency.setTargetAtTime(720, eng.ctx.currentTime, 0.8);
    } catch (_) {}
  }
  function blip(freq, at, dur, type, vol, echo) {
    try {
      if (!eng.ctx || !eng.musicBus) return;
      var osc = eng.ctx.createOscillator();
      var g = eng.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, at);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(Math.max(0.001, vol || 0.06), at + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, at + (dur || 0.22));
      osc.connect(g);
      var dest = (echo && eng.echoBus) ? eng.echoBus : eng.musicBus;
      g.connect(dest);
      osc.start(at); osc.stop(at + (dur || 0.22) + 0.05);
    } catch (_) {}
  }
  function noiseBuf() {
    try {
      if (eng.noiseBuf) return eng.noiseBuf;
      var len = Math.floor(eng.ctx.sampleRate * 0.5);
      var buf = eng.ctx.createBuffer(1, len, eng.ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      eng.noiseBuf = buf;
      return buf;
    } catch (_) { return null; }
  }
  // Tiny filtered noise tick: hats and snare snaps without samples.
  function hat(at, vol, hpFreq) {
    try {
      if (!eng.ctx || !eng.musicBus) return;
      var buf = noiseBuf();
      if (!buf) return;
      var src = eng.ctx.createBufferSource();
      src.buffer = buf;
      var f = eng.ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.setValueAtTime(hpFreq || 7000, at);
      var g = eng.ctx.createGain();
      g.gain.setValueAtTime(Math.max(0.001, vol || 0.02), at);
      g.gain.exponentialRampToValueAtTime(0.001, at + 0.06);
      src.connect(f); f.connect(g); g.connect(eng.musicBus);
      src.start(at, Math.random() * 0.3); src.stop(at + 0.09);
    } catch (_) {}
  }
  // Slow two-note pad swell spelling the sector root: i–VI–III–VII walk.
  function padChord(sector, hurt) {
    try {
      if (!eng.ctx || !eng.musicBus) return;
      var t = eng.ctx.currentTime + 0.02;
      var prog = [0, -4, 3, -2];
      var step = prog[eng.chordStep % prog.length];
      var base = sectorFreq(sector.root + step, 1);
      var v = 0.02 + hurt * 0.022;
      blip(base, t, 1.6, 'sine', v);
      blip(base * 1.5, t + 0.12, 1.6, 'triangle', v * 0.8);
      blip(base * 2, t + 0.24, 1.4, 'sine', v * 0.55, true);
      eng.chordStep++;
    } catch (_) {}
  }
  // Explore-hub generative pluck: sparse pentatonic pings over the menu pad.
  function explorePluck() {
    try {
      if (!musicOn || !eng.ctx || !eng.musicBus) return;
      var s = read();
      if (s.active || !s.explore) { return; }
      var sector = sectorForWave(s.wave);
      var t = eng.ctx.currentTime + 0.02;
      var deg = Math.floor(Math.random() * 8);
      var note = sectorScaleFreqs(sector, deg, 2);
      blip(note, t, 0.9, 'sine', 0.045, true);
      if (Math.random() < 0.4) blip(sectorScaleFreqs(sector, deg + 2, 2), t + 0.22, 0.8, 'triangle', 0.03, true);
    } catch (_) {}
  }
  // Battle layer tick: sector-colored groove. Heartbeat bass follows
  // integrity, the arp climbs the current sector's mode with combo.
  function battleTick() {
    try {
      if (!musicOn) return;
      if (!eng.ctx || !eng.musicBus) return;
      var s = read();
      applyGain();
      if (!s.active) { setMenuPad(); return; }
      var sector = sectorForWave(s.wave);
      setBattlePad(sector);
      if (eng.lastSector !== sector.slug) {
        eng.lastSector = sector.slug;
        try {
          var rl = $('madiu-music-report-line');
          if (rl) rl.setAttribute('data-sector', sector.slug);
        } catch (_) {}
      }
      var t = eng.ctx.currentTime + 0.02;
      var integrity = Math.max(0, Math.min(100, Number(s.integrity) || 0));
      var combo = Math.max(1, Math.min(8, Number(s.combo) || 1));
      var lowAlert = integrity < 35;
      var od = s.overdrive > 0;
      eng.beatCount++;
      // Heartbeat bass on the sector root: slow when healthy, urgent
      // double-thump when critical. Overdrive pushes it up an octave.
      var bassVol = 0.09 * Number(prefs.battleGain || 0.9);
      var rootHz = sectorFreq(sector.root, od ? 1 : 0.5);
      if (lowAlert) {
        // Red-alert pulse: minor-second siren + double kick.
        blip(sectorFreq(sector.root + 6, 4), t, 0.16, 'square', 0.045);
        blip(sectorFreq(sector.root + 5, 4), t + 0.18, 0.16, 'square', 0.045);
        blip(55, t, 0.22, 'sine', bassVol + 0.03);
        blip(55, t + 0.24, 0.2, 'sine', bassVol);
        if (eng.beatCount % 2 === 0) blip(sectorFreq(sector.root, 2), t + 0.1, 0.3, 'sawtooth', 0.03);
      } else if (integrity < 65) {
        blip(rootHz, t, 0.24, 'sine', bassVol);
        blip(rootHz * 1.5, t + 0.24, 0.2, 'sine', bassVol * 0.8);
        hat(t + 0.12, 0.014);
      } else {
        blip(rootHz, t, 0.4, 'sine', bassVol * 0.9);
        if (eng.beatCount % 4 === 0) blip(rootHz * 1.5, t + 0.2, 0.35, 'triangle', 0.05);
        hat(t + 0.12, 0.011);
        if (eng.beatCount % 2 === 0) hat(t + 0.36, 0.008);
      }
      // Combo arp in the sector mode: silent below x3, climbs with combo,
      // octave up at x5+, echoed like radar pings.
      if (combo >= 3) {
        var deg = eng.arpStep % 8;
        var note = sectorScaleFreqs(sector, lowAlert ? deg + 2 : deg, combo >= 5 ? 4 : 2);
        blip(note, t + 0.05, 0.18, 'triangle', combo >= 5 ? 0.075 : 0.055, true);
        if (combo >= 4) blip(sectorScaleFreqs(sector, deg + 2, 2), t + 0.16, 0.14, 'sine', 0.04, true);
        eng.arpStep++;
      }
      // Sector pad swell every 8 beats keeps the harmony moving.
      if (eng.beatCount % 8 === 0) {
        if (lowAlert) blip(sectorFreq(sector.root + 6, 4), t + 0.1, 0.5, 'sine', 0.02);
        else padChord(sector, 1 - integrity / 100);
      }
    } catch (_) {}
  }
  function startBattleLoop() {
    try {
      if (eng.battleTimer) return;
      // Self-re-arming timeout so each sector's pulse (tempo) applies.
      var arm = function () {
        try {
          var ms = 480;
          try { ms = sectorForWave(read().wave).pulse || 480; } catch (_) {}
          eng.battleTimer = setTimeout(function () {
            try { battleTick(); } catch (_) {}
            try { eng.battleTimer = null; startBattleLoop(); } catch (_) {}
          }, ms);
        } catch (_) {}
      };
      arm();
    } catch (_) {}
  }
  function startExploreLoop() {
    try {
      if (eng.exploreTimer) return;
      eng.exploreTimer = setInterval(function () { try { explorePluck(); } catch (_) {} }, 1400);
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
        var sectorName = sectorForWave(s.wave).name;
        reportLine.textContent = '🎵 ' + (musicOn ? 'Music ON' : 'Music OFF') +
          ' · ' + sectorName + ' W' + s.wave +
          ' · pad: ' + (s.active ? (s.integrity < 35 ? 'RED ALERT' : 'battle') : (s.explore ? 'explore' : 'ambient')) +
          ' · combo x' + s.combo + ' · bounty + ' + (bounty.totalPaid || 0);
      }
      try { driveShellHud(s); } catch (_) {}
      try { wireGameOverExplore(); } catch (_) {}
      if (musicBtn) {
        musicBtn.textContent = musicOn ? '🎵 Music: ON' : '🎵 Music: OFF';
        musicBtn.setAttribute('aria-pressed', musicOn ? 'true' : 'false');
      }
    } catch (_) {}
  }
  // ---- shell-owned HUD extras (game.js never touches these ids) ----
  // game.js writes the raw Wave/Score/Integrity/Best spans; this driver adds
  // the live bar, combo pill, wave-progress readout, and EMP state around them.
  function driveShellHud(s) {
    try {
      var integ = Math.max(0, Math.min(100, Number(s.integrity) || 0));
      var fill = $('hud-integrity-fill');
      if (fill) {
        fill.style.width = integ + '%';
        var pill = fill.closest ? fill.closest('.hud-item') : null;
        if (pill) {
          pill.classList.toggle('is-warn', integ < 65 && integ >= 35);
          pill.classList.toggle('is-crit', integ < 35);
        }
      }
      var comboPill = $('hud-combo');
      if (comboPill) {
        var c = Math.max(1, Math.min(8, Number(s.combo) || 1));
        if (s.active && c >= 2) {
          comboPill.textContent = 'x' + c;
          comboPill.classList.remove('is-hidden');
        } else {
          comboPill.classList.add('is-hidden');
        }
      }
      var wp = $('hud-wave-progress');
      if (wp) {
        var prog = Number(s.progress) || 0;
        var tgt = Number(s.target) || 0;
        wp.textContent = (s.active && tgt > 0) ? ('· ' + prog + '/' + tgt) : '';
      }
      var emp = $('hud-emp');
      var empState = $('hud-emp-state');
      if (emp && empState) {
        if (s.active) {
          emp.classList.remove('is-hidden');
          var cd = Number(s.emp) || 0;
          empState.textContent = s.overdrive > 0 ? 'OVERDRIVE' : (cd > 0 ? cd.toFixed(1) + 's' : 'READY');
          emp.classList.toggle('is-ready', cd <= 0);
        } else {
          emp.classList.add('is-hidden');
        }
      }
    } catch (_) {}
  }
  // The game-over "Explore & Warp" shell button reuses game.js's own explore
  // flow by pressing its explore-hub button — no game.js changes needed.
  var exploreWired = false;
  function wireGameOverExplore() {
    try {
      if (exploreWired) return;
      var btn = $('game-over-explore-btn');
      var hub = $('explore-hub-btn');
      if (!btn || !hub) return;
      exploreWired = true;
      btn.addEventListener('click', function () {
        try { hub.click(); } catch (_) {}
      });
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
      // Small-screen collapse toggle (shell-owned): keeps the panel from
      // covering the scene on phones. Defaults collapsed on narrow screens.
      try {
        var collapseBtn = document.createElement('button');
        collapseBtn.type = 'button';
        collapseBtn.id = 'madiu-music-collapse-btn';
        collapseBtn.title = 'Show/hide music details';
        collapseBtn.setAttribute('aria-expanded', 'true');
        Object.assign(collapseBtn.style, {
          minHeight: '30px', padding: '4px 10px', border: '1px solid #7c6bb0',
          borderRadius: '8px', color: '#c4b5fd', background: 'rgba(12,4,32,0.85)',
          font: '600 11px system-ui', cursor: 'pointer', textAlign: 'left'
        });
        var setCollapsed = function (collapsed) {
          try {
            bountyPanel.classList.toggle('is-collapsed', !!collapsed);
            collapseBtn.textContent = collapsed ? '🎵 Details ▸' : '🎵 Details ▾';
            collapseBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
          } catch (_) {}
        };
        collapseBtn.addEventListener('click', function (e) {
          try { e.stopPropagation(); } catch (_) {}
          setCollapsed(!bountyPanel.classList.contains('is-collapsed'));
        });
        bountyPanel.appendChild(collapseBtn);
        try {
          if (window.matchMedia && window.matchMedia('(max-width: 640px)').matches) setCollapsed(true);
          else setCollapsed(false);
        } catch (_) { setCollapsed(false); }
      } catch (_) {}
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
      startExploreLoop();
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
    startExploreLoop();
    // Additive public API on the existing namespace (game.js calls none of
    // these; they are for the shell, debuggers, and future callers).
    try {
      var api = window.__madiUniverseMusic;
      api.toggle = function () { try { setMusicOn(!musicOn); return musicOn; } catch (_) { return musicOn; } };
      api.setVolume = function (v) { try { prefs.volume = Math.max(0, Math.min(1, Number(v))); savePrefs(); applyGain(); return prefs.volume; } catch (_) {} };
      api.bumpVolume = bumpVolume;
      api.sector = function () { try { return sectorForWave(read().wave); } catch (_) { return null; } };
      api.state = function () { try { return { on: musicOn, volume: prefs.volume, sector: sectorForWave(read().wave), bounty: bounty }; } catch (_) { return null; } };
      api.version = 3;
    } catch (_) {}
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
