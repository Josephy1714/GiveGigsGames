// The Cave of Bottlenecks - DLC Music Module (v2: adaptive audio + Crystal Bloom)
// Loads AFTER dlc-systems.js. Wraps globals only; never touches game.js.
// - Adaptive WebAudio engine, zero assets: cavern-drip ambient menu loop,
//   wave layer tracking shield (low-shield alarm pulse) and overdrive charge
//   (rising shimmer to full), melt zap, overdrive blast, wave-clear chime.
// - ONE content addition: Crystal Bloom - once per wave the next absorbed
//   emerald crystal pays double (base +28% / +80 already applied by game.js,
//   this module adds the matching extra +28% charge and +80 score so the
//   crystal totals +56% overdrive and +160 score; polled via charge/score
//   deltas around 'Crystal absorbed' lines, once per wave, guarded.
// - Own toggle + report line. Respects isMuted. Gesture start. Tab duck.
(function () {
  'use strict';
  try {
    if (window.__caveBottlenecksMusic) return;
    window.__caveBottlenecksMusic = { version: 2 };
  } catch (_) { return; }
  try {
    if (typeof window.resetGame !== 'function' || typeof window.triggerOverdrive !== 'function') return;
  } catch (_) { return; }

  // ---------- tiny helpers ----------
  function $(id) { try { return document.getElementById(id); } catch (_) { return null; } }
  function clamp(v, lo, hi) {
    try {
      v = Number(v);
      if (!isFinite(v)) return lo;
      return v < lo ? lo : (v > hi ? hi : v);
    } catch (_) { return lo; }
  }
  function read() {
    // Snapshot of base-game globals without throwing when they are missing.
    try {
      return {
        wave: (typeof wave !== 'undefined') ? wave : 1,
        score: (typeof score !== 'undefined') ? score : 0,
        combo: (typeof combo !== 'undefined') ? combo : 1,
        shield: (typeof shield !== 'undefined') ? shield : 3,
        charge: (typeof overdriveCharge !== 'undefined') ? overdriveCharge : 0,
        odTimer: (typeof overdriveActiveTimer !== 'undefined') ? overdriveActiveTimer : 0,
        cleared: (typeof waveCleared !== 'undefined') ? waveCleared : 0,
        spawned: (typeof waveSpawned !== 'undefined') ? waveSpawned : 0,
        target: (typeof waveTargetCount !== 'undefined') ? waveTargetCount : 5,
        active: (typeof gameActive !== 'undefined') ? gameActive : false,
        muted: (typeof isMuted !== 'undefined') ? !!isMuted : false
      };
    } catch (_) {
      return { wave: 1, score: 0, combo: 1, shield: 3, charge: 0, odTimer: 0,
        cleared: 0, spawned: 0, target: 5, active: false, muted: false };
    }
  }
  function storeGet(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object') ? parsed : fallback;
    } catch (_) { return fallback; }
  }
  function storeSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
  }

  // ---------- persistent music state (cave-music-* keys only) ----------
  var MUSIC_ON_KEY = 'cave-music-enabled-v1';
  var MUSIC_STATS_KEY = 'cave-music-stats-v1';
  var MUSIC_BLOOM_KEY = 'cave-music-bloom-v1';
  var musicOn = true;
  try {
    var savedOn = storeGet(MUSIC_ON_KEY, null);
    if (savedOn && typeof savedOn.on === 'boolean') musicOn = savedOn.on;
  } catch (_) { musicOn = true; }
  var mstats = { blooms: 0, zaps: 0, blasts: 0, chimes: 0, drips: 0 };
  try {
    var prev = storeGet(MUSIC_STATS_KEY, {});
    if (prev && typeof prev === 'object') {
      if (isFinite(Number(prev.blooms))) mstats.blooms = Number(prev.blooms) | 0;
      if (isFinite(Number(prev.zaps))) mstats.zaps = Number(prev.zaps) | 0;
      if (isFinite(Number(prev.blasts))) mstats.blasts = Number(prev.blasts) | 0;
      if (isFinite(Number(prev.chimes))) mstats.chimes = Number(prev.chimes) | 0;
      if (isFinite(Number(prev.drips))) mstats.drips = Number(prev.drips) | 0;
    }
  } catch (_) {}
  function saveMusicStats() { try { storeSet(MUSIC_STATS_KEY, mstats); } catch (_) {} }
  function saveMusicOn() { try { storeSet(MUSIC_ON_KEY, { on: !!musicOn }); } catch (_) {} }
  // ---------- Crystal Bloom tracking (polled, once per wave) ----------
  var bloom = { doneAtWave: 0, lastStatusSeen: '', lastWaveSeen: 1 };
  try {
    var savedBloom = storeGet(MUSIC_BLOOM_KEY, null);
    if (savedBloom && typeof savedBloom === 'object' && isFinite(Number(savedBloom.doneAtWave))) {
      bloom.doneAtWave = Number(savedBloom.doneAtWave) | 0;
    }
  } catch (_) {}
  function saveBloom() {
    try { storeSet(MUSIC_BLOOM_KEY, { doneAtWave: bloom.doneAtWave }); } catch (_) {}
  }

  // ---------- poll-edge memory for SFX triggers ----------
  var edge = { status: '', score: 0, charge: 0, cleared: 0, shield: 3,
    wave: 1, odTimer: 0, active: false, readyAnnounced: false };
  function syncEdge(s, status) {
    try {
      edge.status = status; edge.score = s.score; edge.charge = s.charge;
      edge.cleared = s.cleared; edge.shield = s.shield; edge.wave = s.wave;
      edge.odTimer = s.odTimer; edge.active = s.active;
    } catch (_) {}
  }

  // ---------- DOM: music toggle + report line (unique ids) ----------
  var musicToggleBtn = null;
  var musicReportLine = null;
  function paintToggle() {
    try {
      if (!musicToggleBtn) return;
      musicToggleBtn.textContent = musicOn ? '🎵 Cave Music: ON' : '🎵 Cave Music: OFF';
      musicToggleBtn.setAttribute('aria-pressed', musicOn ? 'true' : 'false');
      musicToggleBtn.classList.toggle('is-on', !!musicOn);
    } catch (_) {}
  }
  function paintReport() {
    try {
      var s = read();
      var bloomed = false;
      try { bloomed = (bloom.doneAtWave === s.wave); } catch (_) { bloomed = false; }
      var bloomBadge = $('cave-bloom-badge');
      if (bloomBadge) {
        bloomBadge.classList.toggle('is-armed', !bloomed);
        bloomBadge.classList.toggle('is-bloomed', bloomed);
        bloomBadge.title = bloomed
          ? ('Crystal Bloom already triggered on Wave ' + s.wave)
          : 'Crystal Bloom armed: next Emerald Crystal pays 2×';
      }
      if (!musicReportLine) return;
      var bloomState = bloomed ? ('bloomed W' + s.wave) : 'armed';
      musicReportLine.textContent = 'Crystal Bloom: ' + bloomState +
        ' · blooms ' + (mstats.blooms | 0) +
        ' · zaps ' + (mstats.zaps | 0) +
        ' · blasts ' + (mstats.blasts | 0) +
        ' · chimes ' + (mstats.chimes | 0);
    } catch (_) {}
  }
  function buildMusicUI() {
    if (musicToggleBtn || musicReportLine) return;
    try {
      var slot = $('cave-drawer-audio-slot');
      var host = slot || ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
      musicToggleBtn = document.createElement('button');
      musicToggleBtn.type = 'button';
      musicToggleBtn.id = 'cave-music-toggle-btn';
      musicToggleBtn.className = 'cave-drawer-btn';
      musicToggleBtn.title = 'Toggle the adaptive cave music engine (M)';
      musicToggleBtn.setAttribute('aria-label', 'Toggle cave music');
      try {
        musicToggleBtn.addEventListener('click', function (e) {
          try { if (e && e.stopPropagation) e.stopPropagation(); } catch (_) {}
          try {
            musicOn = !musicOn;
            saveMusicOn();
            paintToggle();
            paintReport();
            applyAudibility();
            if (musicOn) { try { ensureCtx(); } catch (_) {} }
          } catch (_) {}
        });
      } catch (_) {}
      musicReportLine = document.createElement('div');
      musicReportLine.id = 'cave-music-report-line';
      musicReportLine.className = 'cave-music-report';
      musicReportLine.setAttribute('aria-live', 'polite');
      try {
        host.appendChild(musicToggleBtn);
        host.appendChild(musicReportLine);
      } catch (_) {}
      paintToggle();
      paintReport();
    } catch (_) {}
  }
  // ---------- audio core: gesture-started context, modest master ----------
  var actx = null;
  var master = null;        // master gain (modest ceiling)
  var menuBus = null;       // ambient menu-loop bus
  var waveBus = null;       // adaptive wave-layer bus
  var sfxBus = null;        // one-shot stingers bus
  var ducked = false;       // hidden-tab ducking flag
  var ctxStarted = false;
  var MASTER_LEVEL = 0.5;   // overall ceiling: polite under base SFX
  var DUCK_LEVEL = 0.12;    // hidden-tab multiplier
  function audible() {
    try {
      if (!musicOn) return false;
      var s = read();
      if (s.muted) return false;
      if (!actx) return false;
      return true;
    } catch (_) { return false; }
  }
  function ensureCtx() {
    // First call must come from a user gesture; later calls no-op.
    try {
      if (actx) {
        try { if (actx.state === 'suspended' && ctxStarted) actx.resume(); } catch (_) {}
        return actx;
      }
      var AC = null;
      try { AC = window.AudioContext || window.webkitAudioContext; } catch (_) { AC = null; }
      if (!AC) return null;
      actx = new AC();
      ctxStarted = true;
      try { if (actx.state === 'suspended') actx.resume(); } catch (_) {}
      master = actx.createGain();
      master.gain.value = 0.0;
      try { master.connect(actx.destination); } catch (_) {}
      menuBus = actx.createGain(); menuBus.gain.value = 0.0;
      waveBus = actx.createGain(); waveBus.gain.value = 0.0;
      sfxBus = actx.createGain(); sfxBus.gain.value = 0.85;
      try { menuBus.connect(master); } catch (_) {}
      try { waveBus.connect(master); } catch (_) {}
      try { sfxBus.connect(master); } catch (_) {}
      try { startAmbient(); } catch (_) {}
      try { startWaveLayer(); } catch (_) {}
      try { applyAudibility(); } catch (_) {}
      return actx;
    } catch (_) { return null; }
  }
  function masterTarget() {
    try {
      if (!musicOn) return 0.0;
      var s = read();
      if (s.muted) return 0.0;
      var level = MASTER_LEVEL;
      if (ducked) level = MASTER_LEVEL * DUCK_LEVEL;
      return level;
    } catch (_) { return 0.0; }
  }
  function rampParam(param, value, t) {
    try {
      if (!param) return;
      var v = clamp(value, 0.0001, 4.0);
      try { param.cancelScheduledValues(t); } catch (_) {}
      try { param.setValueAtTime(Math.max(0.0001, param.value), t); } catch (_) {}
      try { param.linearRampToValueAtTime(v, t + 0.6); } catch (_) { try { param.value = v; } catch (_) {} }
    } catch (_) {}
  }
  function applyAudibility() {
    try {
      if (!actx || !master) return;
      var t = actx.currentTime;
      var target = masterTarget();
      try {
        var cur = master.gain.value;
        master.gain.cancelScheduledValues(t);
        master.gain.setValueAtTime(Math.max(0.0001, cur), t);
        master.gain.linearRampToValueAtTime(Math.max(0.0001, target), t + 0.45);
        if (target <= 0) master.gain.setValueAtTime(0, t + 0.46);
      } catch (_) { try { master.gain.value = target; } catch (_) {} }
    } catch (_) {}
  }
  function installDucking() {
    try {
      var onHide = function () {
        try {
          var hidden = false;
          try { hidden = !!document.hidden; } catch (_) { hidden = false; }
          ducked = hidden;
          if (!actx) return;
          if (hidden) {
            try { applyAudibility(); } catch (_) {}
          } else {
            try { if (actx.state === 'suspended') actx.resume(); } catch (_) {}
            try { applyAudibility(); } catch (_) {}
          }
        } catch (_) {}
      };
      try { document.addEventListener('visibilitychange', onHide); } catch (_) {}
      try { window.addEventListener('pagehide', function () { try { ducked = true; applyAudibility(); } catch (_) {} }); } catch (_) {}
    } catch (_) {}
  }
  // ---------- ambient menu loop: cavern drip + filtered noise + low sine ----------
  var ambient = { built: false, noise: null, noiseFilter: null, noiseGain: null,
    sub: null, subGain: null, lfo: null, lfoGain: null, dripTimer: null,
    menuLevel: 0.5, playLevel: 0.22 };
  // Pentatonic drip pitches (Hz) so random drops always sound cavernous.
  var DRIP_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.7, 1318.5];
  function dripPitch(step) {
    try {
      var i = ((step % DRIP_SCALE.length) + DRIP_SCALE.length) % DRIP_SCALE.length;
      return DRIP_SCALE[i];
    } catch (_) { return 660; }
  }
  function makeNoiseBuffer(seconds) {
    try {
      var len = Math.max(1, Math.floor(actx.sampleRate * seconds));
      var buf = actx.createBuffer(1, len, actx.sampleRate);
      var data = buf.getChannelData(0);
      var last = 0;
      for (var i = 0; i < len; i++) {
        var white = Math.random() * 2 - 1;
        last = last * 0.94 + white * 0.06;
        data[i] = last * 2.4;
      }
      return buf;
    } catch (_) { return null; }
  }
  function scheduleDrip() {
    // One cavern water-drop: sine ping, fast attack, long tail.
    try {
      if (!actx || !menuBus || !audible()) return;
      var t = actx.currentTime;
      var step = 0;
      try { step = (Math.random() * DRIP_SCALE.length) | 0; } catch (_) { step = 3; }
      var freq = dripPitch(step);
      var osc = actx.createOscillator();
      var gain = actx.createGain();
      osc.type = 'sine';
      try { osc.frequency.setValueAtTime(freq * 1.6, t); } catch (_) {}
      try { osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq), t + 0.09); } catch (_) {}
      try { gain.gain.setValueAtTime(0.0001, t); } catch (_) {}
      try { gain.gain.exponentialRampToValueAtTime(0.16, t + 0.012); } catch (_) {}
      try { gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.4); } catch (_) {}
      try { osc.connect(gain); gain.connect(menuBus); } catch (_) {}
      try { osc.start(t); osc.stop(t + 1.5); } catch (_) {}
      try { mstats.drips += 1; } catch (_) {}
    } catch (_) {}
  }
  function startAmbient() {
    if (ambient.built) return;
    try {
      if (!actx || !menuBus) return;
      // Bed 1: looped filtered noise wash.
      try {
        var buf = makeNoiseBuffer(3.0);
        if (buf) {
          var src = actx.createBufferSource();
          src.buffer = buf; src.loop = true;
          var filt = actx.createBiquadFilter();
          filt.type = 'lowpass'; filt.frequency.value = 420; filt.Q.value = 0.4;
          var ng = actx.createGain(); ng.gain.value = 0.5;
          src.connect(filt); filt.connect(ng); ng.connect(menuBus);
          src.start();
          ambient.noise = src; ambient.noiseFilter = filt; ambient.noiseGain = ng;
        }
      } catch (_) {}
      // Bed 2: low sub sine with breathing LFO.
      try {
        var sub = actx.createOscillator();
        sub.type = 'sine'; sub.frequency.value = 55;
        var sg = actx.createGain(); sg.gain.value = 0.35;
        var lfo = actx.createOscillator();
        lfo.type = 'sine'; lfo.frequency.value = 0.07;
        var lg = actx.createGain(); lg.gain.value = 0.12;
        lfo.connect(lg); lg.connect(sg.gain);
        sub.connect(sg); sg.connect(menuBus);
        sub.start(); lfo.start();
        ambient.sub = sub; ambient.subGain = sg; ambient.lfo = lfo; ambient.lfoGain = lg;
      } catch (_) {}
      // Bed 3: slow filter wander so the wash never sits still.
      try {
        if (ambient.noiseFilter) {
          var wander = actx.createOscillator();
          wander.type = 'sine'; wander.frequency.value = 0.05;
          var wg = actx.createGain(); wg.gain.value = 160;
          wander.connect(wg); wg.connect(ambient.noiseFilter.frequency);
          wander.start();
        }
      } catch (_) {}
      // Drip scheduler: recursive timeout, sparse in menu, sparser in waves.
      var tick = function () {
        try {
          var s = read();
          var active = false;
          try { active = !!s.active; } catch (_) {}
          var base = active ? 3600 : 1700;
          var spread = active ? 3400 : 1700;
          var gate = active ? 0.55 : 1.0;
          try { if (Math.random() < gate) scheduleDrip(); } catch (_) {}
          var next = base + Math.random() * spread;
          ambient.dripTimer = setTimeout(tick, next);
        } catch (_) {
          try { ambient.dripTimer = setTimeout(tick, 3000); } catch (_) {}
        }
      };
      try { ambient.dripTimer = setTimeout(tick, 900); } catch (_) {}
      ambient.built = true;
    } catch (_) {}
  }
  function updateAmbientMix(s) {
    try {
      if (!actx || !menuBus) return;
      var t = actx.currentTime;
      var target = 0.0;
      try { target = s.active ? ambient.playLevel : ambient.menuLevel; } catch (_) { target = 0.4; }
      if (!audible()) target = 0.0;
      rampParam(menuBus.gain, clamp(target, 0, 1), t);
    } catch (_) {}
  }
  // ---------- adaptive wave layer: shield alarm + charge shimmer ----------
  var wavel = { built: false, alarm: null, alarmGain: null, alarmLfo: null,
    alarmLfoGain: null, shimmer: null, shimmerGain: null, shimmerFilt: null,
    swell: null, swellGain: null, lastAlarm: -1, lastCharge: -1 };
  // Shimmer follows charge up the same pentatonic ladder as the drips.
  function shimmerFreqFor(charge) {
    try {
      var c = clamp(charge, 0, 100) / 100;
      var idx = Math.min(DRIP_SCALE.length - 1, Math.floor(c * DRIP_SCALE.length));
      return DRIP_SCALE[idx] * 2;
    } catch (_) { return 1046.5; }
  }
  function startWaveLayer() {
    if (wavel.built) return;
    try {
      if (!actx || !waveBus) return;
      // Voice 1: low-shield alarm pulse.
      try {
        var alarm = actx.createOscillator();
        alarm.type = 'square'; alarm.frequency.value = 196;
        var ag = actx.createGain(); ag.gain.value = 0.0;
        var chop = actx.createOscillator();
        chop.type = 'sine'; chop.frequency.value = 2.2;
        var cg = actx.createGain(); cg.gain.value = 0.0;
        chop.connect(cg); cg.connect(ag.gain);
        alarm.connect(ag); ag.connect(waveBus);
        alarm.start(); chop.start();
        wavel.alarm = alarm; wavel.alarmGain = ag;
        wavel.alarmLfo = chop; wavel.alarmLfoGain = cg;
      } catch (_) {}
      // Voice 2: charge shimmer.
      try {
        var sh = actx.createOscillator();
        sh.type = 'triangle'; sh.frequency.value = 1046.5;
        var sf = actx.createBiquadFilter();
        sf.type = 'bandpass'; sf.frequency.value = 2400; sf.Q.value = 1.1;
        var sg2 = actx.createGain(); sg2.gain.value = 0.0;
        sh.connect(sf); sf.connect(sg2); sg2.connect(waveBus);
        sh.start();
        wavel.shimmer = sh; wavel.shimmerGain = sg2; wavel.shimmerFilt = sf;
      } catch (_) {}
      // Voice 3: overdrive swell.
      try {
        var sw = actx.createOscillator();
        sw.type = 'sawtooth'; sw.frequency.value = 110;
        var swf = actx.createBiquadFilter();
        swf.type = 'lowpass'; swf.frequency.value = 900; swf.Q.value = 0.6;
        var swg = actx.createGain(); swg.gain.value = 0.0;
        sw.connect(swf); swf.connect(swg); swg.connect(waveBus);
        sw.start();
        wavel.swell = sw; wavel.swellGain = swg;
      } catch (_) {}
      wavel.built = true;
    } catch (_) {}
  }
  function updateWaveLayer(s) {
    try {
      if (!actx || !waveBus || !wavel.built) return;
      var t = actx.currentTime;
      var busTarget = 0.0;
      try { busTarget = (s.active && audible()) ? 0.6 : 0.0; } catch (_) {}
      rampParam(waveBus.gain, clamp(busTarget, 0, 1), t);
      if (busTarget <= 0.001) return;
      // Alarm: silent at 2-3 shields, gentle at 1, urgent at 0.
      try {
        var shield = clamp(s.shield, 0, 3);
        var alarmLevel = 0.0;
        var chopRate = 2.2;
        var chopDepth = 0.0;
        if (shield <= 0) { alarmLevel = 0.11; chopRate = 5.5; chopDepth = 0.11; }
        else if (shield <= 1) { alarmLevel = 0.06; chopRate = 3.4; chopDepth = 0.06; }
        if (wavel.alarmGain) rampParam(wavel.alarmGain.gain, alarmLevel, t);
        if (wavel.alarmLfoGain) rampParam(wavel.alarmLfoGain.gain, chopDepth, t);
        if (wavel.alarmLfo) {
          try { wavel.alarmLfo.frequency.setValueAtTime(chopRate, t); } catch (_) {}
        }
        if (wavel.alarm) {
          try { wavel.alarm.frequency.setValueAtTime(shield <= 0 ? 220 : 196, t); } catch (_) {}
        }
        wavel.lastAlarm = shield;
      } catch (_) {}
      // Shimmer: rises in pitch and presence with overdrive charge.
      try {
        var c = clamp(s.charge, 0, 100);
        var shLevel = 0.015 + (c / 100) * 0.11;
        var f = shimmerFreqFor(c);
        if (wavel.shimmer) {
          try { wavel.shimmer.frequency.setValueAtTime(f, t); } catch (_) {}
        }
        if (wavel.shimmerFilt) {
          try { wavel.shimmerFilt.frequency.setValueAtTime(1600 + (c / 100) * 3200, t); } catch (_) {}
        }
        if (wavel.shimmerGain) rampParam(wavel.shimmerGain.gain, shLevel, t);
        // At full charge the shimmer sparkles: brief extra lift each poll.
        if (c >= 100 && wavel.lastCharge < 100) {
          try { waveChime(0.5); } catch (_) {}
        }
        wavel.lastCharge = c;
      } catch (_) {}
      // Swell: only while OVERDRIVE ACTIVE.
      try {
        var odLive = false;
        try { odLive = s.odTimer > 0; } catch (_) {}
        if (wavel.swellGain) rampParam(wavel.swellGain.gain, odLive ? 0.09 : 0.0, t);
      } catch (_) {}
    } catch (_) {}
  }
  // ---------- one-shot stingers: melt zap, OD blast, clear chime ----------
  function pluck(freq, delay, dur, vol, type) {
    // Shared tiny voice: one osc + envelope into the SFX bus. Silent unless audible.
    try {
      if (!actx || !sfxBus || !audible()) return;
      var t = actx.currentTime + (delay || 0);
      var o = actx.createOscillator();
      var g = actx.createGain();
      o.type = type || 'sine';
      try { o.frequency.setValueAtTime(freq, t); } catch (_) {}
      try { g.gain.setValueAtTime(0.0001, t); } catch (_) {}
      try { g.gain.exponentialRampToValueAtTime(vol || 0.08, t + 0.012); } catch (_) {}
      try { g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.3)); } catch (_) {}
      try { o.connect(g); g.connect(sfxBus); } catch (_) {}
      try { o.start(t); o.stop(t + (dur || 0.3) + 0.05); } catch (_) {}
    } catch (_) {}
  }
  function zapSlide(f0, f1, dur, vol) {
    // Descending zap variant for melts.
    try {
      if (!actx || !sfxBus || !audible()) return;
      var t = actx.currentTime;
      var o = actx.createOscillator();
      var g = actx.createGain();
      o.type = 'square';
      try { o.frequency.setValueAtTime(f0, t); } catch (_) {}
      try { o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); } catch (_) {}
      try { g.gain.setValueAtTime(0.0001, t); } catch (_) {}
      try { g.gain.exponentialRampToValueAtTime(vol, t + 0.008); } catch (_) {}
      try { g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.02); } catch (_) {}
      try { o.connect(g); g.connect(sfxBus); } catch (_) {}
      try { o.start(t); o.stop(t + dur + 0.05); } catch (_) {}
    } catch (_) {}
  }
  function meltZap() {
    try { zapSlide(740, 180, 0.11, 0.09); } catch (_) {}
    try { mstats.zaps += 1; } catch (_) {}
  }
  function crystalTick() {
    try { pluck(1568.0, 0.05, 0.2, 0.07, 'sine'); } catch (_) {}
  }
  function overdriveBlast() {
    try {
      if (!actx || !sfxBus || !audible()) return;
      var t = actx.currentTime;
      try {
        var saw = actx.createOscillator();
        var sg = actx.createGain();
        saw.type = 'sawtooth';
        try { saw.frequency.setValueAtTime(140, t); } catch (_) {}
        try { saw.frequency.exponentialRampToValueAtTime(880, t + 0.35); } catch (_) {}
        try { sg.gain.setValueAtTime(0.0001, t); } catch (_) {}
        try { sg.gain.exponentialRampToValueAtTime(0.12, t + 0.03); } catch (_) {}
        try { sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.45); } catch (_) {}
        try { saw.connect(sg); sg.connect(sfxBus); } catch (_) {}
        try { saw.start(t); saw.stop(t + 0.5); } catch (_) {}
      } catch (_) {}
      try {
        var len = Math.max(1, Math.floor(actx.sampleRate * 0.3));
        var buf = actx.createBuffer(1, len, actx.sampleRate);
        var d = buf.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        var ns = actx.createBufferSource(); ns.buffer = buf;
        var nf = actx.createBiquadFilter();
        nf.type = 'highpass'; nf.frequency.value = 900;
        var ng = actx.createGain();
        try { ng.gain.setValueAtTime(0.08, t); } catch (_) {}
        try { ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); } catch (_) {}
        ns.connect(nf); nf.connect(ng); ng.connect(sfxBus);
        ns.start(t); ns.stop(t + 0.32);
      } catch (_) {}
      try {
        var sub = actx.createOscillator();
        var subg = actx.createGain();
        sub.type = 'sine';
        try { sub.frequency.setValueAtTime(120, t); } catch (_) {}
        try { sub.frequency.exponentialRampToValueAtTime(45, t + 0.3); } catch (_) {}
        try { subg.gain.setValueAtTime(0.0001, t); } catch (_) {}
        try { subg.gain.exponentialRampToValueAtTime(0.14, t + 0.02); } catch (_) {}
        try { subg.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); } catch (_) {}
        try { sub.connect(subg); subg.connect(sfxBus); } catch (_) {}
        try { sub.start(t); sub.stop(t + 0.42); } catch (_) {}
      } catch (_) {}
      try { mstats.blasts += 1; saveMusicStats(); } catch (_) {}
    } catch (_) {}
  }
  function waveChime(level) {
    // Three-note cavern chime on wave clear (level scales presence).
    try {
      var vol = 0.09;
      try { if (isFinite(Number(level)) && Number(level) > 0) vol = 0.09 * clamp(Number(level), 0.2, 1); } catch (_) { vol = 0.09; }
      var notes = [783.99, 1046.5, 1318.5];
      for (var i = 0; i < notes.length; i++) {
        try { pluck(notes[i], i * 0.11, 0.55, vol, 'triangle'); } catch (_) {}
      }
      try { mstats.chimes += 1; saveMusicStats(); } catch (_) {}
    } catch (_) {}
  }
  function bloomArp() {
    // Crystal Bloom sparkle: ascending 5-note arp on the drip scale.
    try {
      var seq = [0, 2, 4, 5, 7];
      for (var i = 0; i < seq.length; i++) {
        try { pluck(dripPitch(seq[i]) * 2, i * 0.07, 0.4, 0.08, 'sine'); } catch (_) {}
      }
    } catch (_) {}
  }
  // ---------- Crystal Bloom: polled double-pay, once per wave (extra +28%/+80) ----------
  var BLOOM_EXTRA_CHARGE = 28;
  var BLOOM_EXTRA_SCORE = 80;
  function tryCrystalBloom(s, status) {
    try {
      if (!s.active) return false;
      if (!/Crystal absorbed/i.test(status || '')) return false;
      // Edge trigger: the same status line must not pay twice.
      var lineKey = s.wave + '|' + status;
      if (bloom.lastStatusSeen === lineKey) return false;
      bloom.lastStatusSeen = lineKey;
      // Delta guard: base crystal reward landed around this line.
      var dCharge = 0, dScore = 0;
      try { dCharge = s.charge - edge.charge; } catch (_) { dCharge = 0; }
      try { dScore = s.score - edge.score; } catch (_) { dScore = 0; }
      var baseLanded = (dCharge > 0) || (dScore > 0);
      if (bloom.doneAtWave === s.wave) {
        try { crystalTick(); } catch (_) {}
        return false;
      }
      if (!baseLanded) {
        // Poll straddle: status changed but delta not yet visible. Stay armed.
        bloom.lastStatusSeen = '';
        try { crystalTick(); } catch (_) {}
        return false;
      }
      try {
        if (typeof overdriveCharge !== 'undefined' && isFinite(Number(overdriveCharge))) {
          overdriveCharge = clamp(Number(overdriveCharge) + BLOOM_EXTRA_CHARGE, 0, 100);
        }
      } catch (_) {}
      try {
        if (typeof score !== 'undefined' && isFinite(Number(score))) {
          score = Number(score) + BLOOM_EXTRA_SCORE;
        }
      } catch (_) {}
      try { if (typeof updateHUD === 'function') updateHUD(); } catch (_) {}
      bloom.doneAtWave = s.wave;
      try { saveBloom(); } catch (_) {}
      try { mstats.blooms += 1; saveMusicStats(); } catch (_) {}
      try { bloomArp(); } catch (_) {}
      try { crystalTick(); } catch (_) {}
      try { paintReport(); } catch (_) {}
      return true;
    } catch (_) { return false; }
  }

  // ---------- master poll: mixes, SFX edges, bloom, report ----------
  function musicPoll() {
    try {
      var s = read();
      var status = '';
      try { status = ($('cave-status') || {}).textContent || ''; } catch (_) { status = ''; }
      var statusChanged = status !== edge.status;
      try {
        if (s.wave !== bloom.lastWaveSeen) {
          bloom.lastWaveSeen = s.wave;
          bloom.lastStatusSeen = '';
        }
      } catch (_) {}
      if (!s.active) {
        // Menus / game-over: keep the ambient bed breathing, park the rest.
        try { updateAmbientMix(s); } catch (_) {}
        try { applyAudibility(); } catch (_) {}
        try { syncEdge(s, status); } catch (_) {}
        try { paintReport(); } catch (_) {}
        return;
      }
      try { updateAmbientMix(s); } catch (_) {}
      try { updateWaveLayer(s); } catch (_) {}
      try { applyAudibility(); } catch (_) {}
      // Melt zap: hostile melts raise cleared+score with shield unchanged.
      try {
        if (s.cleared > edge.cleared && s.shield >= edge.shield && s.score > edge.score) {
          try { meltZap(); } catch (_) {}
        }
      } catch (_) {}
      // Crystal absorb: tick always; bloom bonus via the guarded path.
      try {
        if (/Crystal absorbed/i.test(status) && statusChanged) {
          try { tryCrystalBloom(s, status); } catch (_) {}
        } else if (/Crystal absorbed/i.test(status)) {
          // Same line still showing: deltas may arrive a poll late.
          try { tryCrystalBloom(s, status + ''); } catch (_) {}
        }
      } catch (_) {}
      // Overdrive blast on the rising edge of the active timer.
      try {
        if (s.odTimer > 0 && !(edge.odTimer > 0)) {
          try { overdriveBlast(); } catch (_) {}
        }
      } catch (_) {}
      // OVERDRIVE READY shimmer cue: announce once per charge-up.
      try {
        if (/OVERDRIVE READY/i.test(status)) {
          if (!edge.readyAnnounced) {
            edge.readyAnnounced = true;
            try { waveChime(0.35); } catch (_) {}
          }
        } else if (s.charge < 100) {
          edge.readyAnnounced = false;
        }
      } catch (_) {}
      // Wave-clear chime: edge on the 'Wave N Cleared' status line.
      try {
        if (/Wave \d+ Cleared/i.test(status) && statusChanged) {
          try { waveChime(1.0); } catch (_) {}
        }
      } catch (_) {}
      try { syncEdge(s, status); } catch (_) {}
      try { paintReport(); } catch (_) {}
    } catch (_) {}
  }
  // ---------- hooks (chained; v1 wraps resetGame/endGame/spawnBurst only) ----------
  function hookMusic(name, fn) {
    try {
      var orig = window[name];
      if (typeof orig !== 'function') return false;
      window[name] = function () {
        var args = null;
        try { args = [].slice.call(arguments); } catch (_) { args = []; }
        return fn.apply(null, [orig].concat(args));
      };
      return true;
    } catch (_) { return false; }
  }
  // triggerOverdrive: blast stinger alongside the base wide-beam.
  function installOverdriveHook() {
    try {
      hookMusic('triggerOverdrive', function (orig) {
        var result = null;
        try { result = orig(); } catch (_) { result = null; }
        try {
          var s = read();
          if (s.active && s.odTimer > 0 && !(edge.odTimer > 0)) {
            edge.odTimer = s.odTimer;
            try { overdriveBlast(); } catch (_) {}
          }
        } catch (_) {}
        try { paintReport(); } catch (_) {}
        return result;
      });
    } catch (_) {}
  }
  function installResetHook() {
    try {
      hookMusic('resetGame', function (orig) {
        var res = null;
        try { res = orig(); } catch (_) { res = null; }
        try {
          bloom.doneAtWave = 0;
          bloom.lastStatusSeen = '';
          bloom.lastWaveSeen = 1;
          saveBloom();
          var s = read();
          var st = '';
          try { st = ($('cave-status') || {}).textContent || ''; } catch (_) { st = ''; }
          syncEdge(s, st);
          edge.readyAnnounced = false;
          paintReport();
        } catch (_) {}
        return res;
      });
    } catch (_) {}
  }

  // ---------- gesture start + keyboard toggle ----------
  function installGestureStart() {
    try {
      var kick = function () {
        try { ensureCtx(); } catch (_) {}
        try { applyAudibility(); } catch (_) {}
      };
      try { window.addEventListener('pointerdown', kick); } catch (_) {}
      try { window.addEventListener('keydown', kick); } catch (_) {}
      try { window.addEventListener('touchstart', kick); } catch (_) {}
    } catch (_) {}
  }
  function installMusicKeys() {
    try {
      window.addEventListener('keydown', function (e) {
        try {
          if (!e) return;
          if (e.target && e.target.matches &&
            e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
          if (e.code === 'KeyM') {
            try {
              musicOn = !musicOn;
              saveMusicOn();
              paintToggle();
              paintReport();
              applyAudibility();
              if (musicOn) { try { ensureCtx(); } catch (_) {} }
            } catch (_) {}
          }
        } catch (_) {}
      });
    } catch (_) {}
  }

  // ---------- public read-only API ----------
  function musicApi() {
    try {
      var s = read();
      return {
        version: 2, on: !!musicOn, ducked: !!ducked,
        bloomDoneAtWave: bloom.doneAtWave,
        bloomArmed: bloom.doneAtWave !== s.wave,
        stats: { blooms: mstats.blooms | 0, zaps: mstats.zaps | 0,
          blasts: mstats.blasts | 0, chimes: mstats.chimes | 0 }
      };
    } catch (_) { return { version: 2, on: false }; }
  }

  // ---------- init (read-only wrt game; owns only cave-music-* DOM/keys) ----------
  try {
    installDucking();
    installGestureStart();
    installMusicKeys();
    buildMusicUI();
    installOverdriveHook();
    installResetHook();
    try { window.addEventListener('cave-mute-changed', applyAudibility); } catch (_) {}
    // Prime edge memory so the first poll never fires a stale edge.
    try {
      var s0 = read();
      var st0 = '';
      try { st0 = ($('cave-status') || {}).textContent || ''; } catch (_) { st0 = ''; }
      syncEdge(s0, st0);
      bloom.lastWaveSeen = s0.wave;
    } catch (_) {}
    try { setInterval(musicPoll, 350); } catch (_) {}
    try { setInterval(function () { try { paintReport(); } catch (_) {} }, 2500); } catch (_) {}
    try { paintReport(); } catch (_) {}
    try {
      window.__caveBottlenecksMusic.toggle = function () {
        try {
          musicOn = !musicOn;
          saveMusicOn(); paintToggle(); paintReport(); applyAudibility();
          if (musicOn) { try { ensureCtx(); } catch (_) {} }
          return musicOn;
        } catch (_) { return musicOn; }
      };
    } catch (_) {}
    try { window.__caveBottlenecksMusic.status = musicApi; } catch (_) {}
    try {
      window.__caveBottlenecksMusic.bloom = function () {
        try { return { doneAtWave: bloom.doneAtWave }; }
        catch (_) { return { doneAtWave: 0 }; }
      };
    } catch (_) {}
  } catch (_) {}
})();
