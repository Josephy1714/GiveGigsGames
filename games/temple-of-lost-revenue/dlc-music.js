// Temple of Lost Revenue - DLC Music (v1): adaptive WebAudio + Farsight Cartography.
// After dlc-systems.js. Wraps globals only; zero audio assets; silent bail.
(function () {
'use strict';
try {
if (window.__templeRevenueMusic) { return; }
window.__templeRevenueMusic = { version: 1, name: 'temple-dlc-music' };
} catch (_) { return; }

var MUSIC_SET_KEY = 'temple-music-settings-v1';
var MUSIC_REP_KEY = 'temple-music-report-v1';
var MUSIC_MAX_CHARGES = 3;
var MUSIC_CARTO_MS = 10000;

function musicEl(id) { try { return document.getElementById(id); } catch (_) { return null; } }
function musicNum(v, fb) { try { return (typeof v === 'number' && isFinite(v)) ? v : fb; } catch (_) { return fb; } }
function musicClamp(v, lo, hi) { v = musicNum(v, lo); if (v < lo) { return lo; } if (v > hi) { return hi; } return v; }
function musicStoreGet(key, fb) {
  try {
    var raw = null;
    try { raw = window.localStorage.getItem(key); } catch (_) { return fb; }
    if (!raw) { return fb; }
    var p = JSON.parse(raw);
    return (p && typeof p === 'object') ? p : fb;
  } catch (_) { return fb; }
}
function musicStoreSet(key, val) { try { window.localStorage.setItem(key, JSON.stringify(val)); } catch (_) {} }

function musicBasePresent() {
  try {
    if (typeof window.buildFloorMaze !== 'function') { return false; }
    if (typeof window.resetGame !== 'function') { return false; }
    if (typeof window.endGame !== 'function') { return false; }
    return true;
  } catch (_) { return false; }
}
try { if (!musicBasePresent()) { return; } } catch (_) { return; }

var musicPrefs = (function () {
  var d = { enabled: true, cartoUsed: 0 };
  try {
    var s = musicStoreGet(MUSIC_SET_KEY, {});
    if (s && typeof s.enabled === 'boolean') { d.enabled = s.enabled; }
  } catch (_) {}
  return d;
})();

var musicState = {
  started: false,
  charges: MUSIC_MAX_CHARGES,
  cartoUntil: 0,
  cartoExit: '',
  cartoLead: '',
  lastFloor: 1,
  lastLeads: 0,
  lastHearts: 3,
  lastRevenue: 0,
  lastActive: false,
  fanfareAt: 0,
  thudAt: 0,
  chimeAt: 0,
  ducked: false
};
try {
  musicState.lastFloor = musicGetFloor();
  musicState.lastLeads = musicGetLeads();
  musicState.lastHearts = musicGetHearts();
  musicState.lastRevenue = musicGetRevenue();
} catch (_) {}

var musicCtx = null;
var musicMaster = null;
var musicBus = null;
var musicSfx = null;
var musicDrone = null;
var musicMelodyBus = null;
var musicPercBus = null;
var musicScoreTimer = null;
var musicScoreStep = 0;
var musicScoreLastMs = 0;

function musicMuted() {
  try { if (typeof isMuted !== 'undefined' && isMuted) { return true; } } catch (_) {}
  return false;
}

// Base `let` globals live in shared script scope, not on window: bare reads only.
function musicGetFloor() { try { return musicNum(typeof floorNum !== 'undefined' ? floorNum : 1, 1); } catch (_) { return 1; } }
function musicGetHearts() { try { return musicNum(typeof hearts !== 'undefined' ? hearts : 3, 3); } catch (_) { return 3; } }
function musicGetLeads() { try { return musicNum(typeof collectedCount !== 'undefined' ? collectedCount : 0, 0); } catch (_) { return 0; } }
function musicGetRevenue() { try { return musicNum(typeof revenue !== 'undefined' ? revenue : 0, 0); } catch (_) { return 0; } }
function musicGetTime() { try { return musicNum(typeof timeLeft !== 'undefined' ? timeLeft : 60, 60); } catch (_) { return 60; } }
function musicGetActive() { try { return (typeof gameActive !== 'undefined') ? !!gameActive : false; } catch (_) { return false; } }
function musicGetTotal() { try { return musicNum(typeof totalItems !== 'undefined' ? totalItems : 5, 5); } catch (_) { return 5; } }
function musicAudible() {
  if (!musicPrefs.enabled) { return false; }
  if (musicMuted()) { return false; }
  return true;
}

function musicEnsureCtx() {
  try {
    if (musicCtx) {
      try { if (musicCtx.state === 'suspended') { musicCtx.resume(); } } catch (_) {}
      return musicCtx;
    }
    var AC = null;
    try { AC = window.AudioContext || window.webkitAudioContext; } catch (_) { AC = null; }
    if (!AC) { return null; }
    musicCtx = new AC();
    try { if (musicCtx.state === 'suspended') { musicCtx.resume(); } } catch (_) {}
    musicMaster = musicCtx.createGain();
    musicMaster.gain.value = 0.9;
    try { musicMaster.connect(musicCtx.destination); } catch (_) {}
    musicBus = musicCtx.createGain();
    musicBus.gain.value = 0.22;
    try { musicBus.connect(musicMaster); } catch (_) {}
    musicSfx = musicCtx.createGain();
    musicSfx.gain.value = 0.55;
    try { musicSfx.connect(musicMaster); } catch (_) {}
    musicMelodyBus = musicCtx.createGain();
    musicMelodyBus.gain.value = 0.0;
    try { musicMelodyBus.connect(musicMaster); } catch (_) {}
    musicPercBus = musicCtx.createGain();
    musicPercBus.gain.value = 0.0;
    try { musicPercBus.connect(musicMaster); } catch (_) {}
    musicBuildDrone();
    musicArmScoreLoop();
    return musicCtx;
  } catch (_) { return null; }
}

// Torch drone: detuned voices -> lowpass, breath LFO, danger pulse, depth echo.
function musicBuildDrone() {
  try {
    return;
    if (!musicCtx || !musicBus) { return; }
    if (musicDrone) { return; }
    var g = {};
    g.filter = musicCtx.createBiquadFilter();
    g.filter.type = 'lowpass';
    g.filter.frequency.value = 640;
    g.filter.Q.value = 0.7;
    try { g.filter.connect(musicBus); } catch (_) {}
    g.voices = [];
    var baseFreqs = [55, 82.5, 110.3];
    for (var i = 0; i < baseFreqs.length; i++) {
      try {
        var o = musicCtx.createOscillator();
        o.type = (i === 2) ? 'sine' : 'triangle';
        o.frequency.value = baseFreqs[i];
        try { o.detune.value = (i - 1) * 4; } catch (_) {}
        var vg = musicCtx.createGain();
        vg.gain.value = (i === 2) ? 0.35 : 0.5;
        try { o.connect(vg); vg.connect(g.filter); } catch (_) {}
        try { o.start(); } catch (_) {}
        g.voices.push({ osc: o, gain: vg, root: baseFreqs[i] });
      } catch (_) {}
    }
    // Slow torch-breath swell on the drone bus.
    try {
      g.breath = musicCtx.createOscillator();
      g.breath.type = 'sine';
      g.breath.frequency.value = 0.09;
      g.breathGain = musicCtx.createGain();
      g.breathGain.gain.value = 0.035;
      try { g.breath.connect(g.breathGain); g.breathGain.connect(musicBus.gain); } catch (_) {}
      try { g.breath.start(); } catch (_) {}
    } catch (_) {}
    // Danger pulse: square blip looped through its own gain (silent until hurt).
    try {
      g.danger = musicCtx.createOscillator();
      g.danger.type = 'square';
      g.danger.frequency.value = 3.1;
      g.dangerGain = musicCtx.createGain();
      g.dangerGain.gain.value = 0.0;
      var dg = musicCtx.createGain();
      dg.gain.value = 0.5;
      try { g.danger.connect(dg); dg.connect(g.dangerGain); g.dangerGain.connect(musicBus); } catch (_) {}
      try { g.danger.start(); } catch (_) {}
    } catch (_) {}
    // Depth echo: delay send off the drone filter, feedback scaled by floor.
    try {
      g.echo = musicCtx.createDelay(1.0);
      g.echo.delayTime.value = 0.34;
      g.echoFb = musicCtx.createGain();
      g.echoFb.gain.value = 0.22;
      g.echoWet = musicCtx.createGain();
      g.echoWet.gain.value = 0.4;
      try { g.filter.connect(g.echo); g.echo.connect(g.echoFb); g.echoFb.connect(g.echo); } catch (_) {}
      try { g.echo.connect(g.echoWet); g.echoWet.connect(musicBus); } catch (_) {}
    } catch (_) {}
    musicDrone = g;
  } catch (_) {}
}

function musicApplyDuck() {
  try {
    if (!musicCtx || !musicMaster) { return; }
    var target = 0.95;
    try { if (typeof document.hidden !== 'undefined' && document.hidden) { target = 0.12; musicState.ducked = true; } else { musicState.ducked = false; } } catch (_) {}
    try { musicMaster.gain.setTargetAtTime(target, musicCtx.currentTime, 0.4); } catch (_) {}
  } catch (_) {}
}

// Temple score: looping pentatonic melody + soft ritual percussion over the drone.
function musicScoreNote(bus, freq, at, dur, type, peak) {
  try {
    if (!musicCtx || !bus) { return; }
    var now = musicCtx.currentTime + Math.max(0, at || 0);
    var o = musicCtx.createOscillator();
    var g = musicCtx.createGain();
    var f = musicCtx.createBiquadFilter();
    try { f.type = 'lowpass'; f.frequency.value = Math.max(600, freq * 4); } catch (_) {}
    try { o.connect(f); f.connect(g); g.connect(bus); } catch (_) { return; }
    try { o.type = type || 'triangle'; } catch (_) {}
    try { o.frequency.setValueAtTime(Math.max(40, freq), now); } catch (_) {}
    try {
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0012, peak || 0.06), now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.08, dur || 0.25));
    } catch (_) {}
    try { o.start(now); o.stop(now + Math.max(0.1, dur || 0.25) + 0.04); } catch (_) {}
  } catch (_) {}
}

function musicKick(at) {
  try {
    if (!musicCtx || !musicPercBus) { return; }
    var now = musicCtx.currentTime + Math.max(0, at || 0);
    var o = musicCtx.createOscillator();
    var g = musicCtx.createGain();
    try { o.connect(g); g.connect(musicPercBus); } catch (_) { return; }
    try { o.type = 'sine'; } catch (_) {}
    try {
      o.frequency.setValueAtTime(95, now);
      o.frequency.exponentialRampToValueAtTime(42, now + 0.16);
    } catch (_) {}
    try {
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.22, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    } catch (_) {}
    try { o.start(now); o.stop(now + 0.28); } catch (_) {}
  } catch (_) {}
}

function musicShaker(at, peak) {
  try {
    if (!musicCtx || !musicPercBus) { return; }
    var now = musicCtx.currentTime + Math.max(0, at || 0);
    var len = Math.floor(musicCtx.sampleRate * 0.05);
    var buf = musicCtx.createBuffer(1, len, musicCtx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) { data[i] = (Math.random() * 2 - 1) * (1 - i / len); }
    var src = musicCtx.createBufferSource();
    src.buffer = buf;
    var f = musicCtx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 3200;
    f.Q.value = 0.8;
    var g = musicCtx.createGain();
    try { src.connect(f); f.connect(g); g.connect(musicPercBus); } catch (_) { return; }
    try {
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(Math.max(0.01, peak || 0.06), now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    } catch (_) {}
    try { src.start(now); src.stop(now + 0.06); } catch (_) {}
  } catch (_) {}
}

function musicArmScoreLoop() {
  try {
    if (musicScoreTimer) { return; }
    musicScoreTimer = setInterval(function () {
      try { musicAdvanceScore(); } catch (_) {}
    }, 140);
  } catch (_) {}
}

function musicAdvanceScore() {
  try {
    if (!musicCtx || !musicAudible()) { return; }
    if (!musicMelodyBus || !musicPercBus) { return; }
    var active = musicGetActive();
    var floor = musicClamp(musicGetFloor(), 1, 12);
    var hearts = musicGetHearts();
    var nowMs = Date.now();
    var stepMs = active ? Math.max(105, 168 - (floor - 1) * 5 - (hearts <= 1 ? 18 : 0)) : 210;
    if (nowMs - musicScoreLastMs < stepMs) { return; }
    musicScoreLastMs = nowMs;
    musicScoreStep = (musicScoreStep + 1) % 32;

    var roots = [196.0, 220.0, 233.08, 261.63, 293.66, 311.13];
    var root = roots[Math.min(roots.length - 1, Math.floor((floor - 1) / 2))];
    var scale = [1, 9 / 8, 6 / 5, 3 / 2, 8 / 5, 2];
    var phraseA = [0, 2, 4, 2, 3, 4, 5, 4, 3, 2, 0, 2, 4, 3, 1, 0];
    var phraseB = [4, 3, 2, 4, 5, 4, 2, 0, 1, 2, 3, 4, 2, 1, 0, 0];
    var phrase = (Math.floor(musicScoreStep / 16) % 2 === 0) ? phraseA : phraseB;
    var deg = phrase[musicScoreStep % 16];
    var freq = root * scale[deg];

    if (active) {
      if (musicScoreStep % 2 === 0) {
        musicScoreNote(musicMelodyBus, freq, 0, 0.28, 'triangle', 0.055);
        musicScoreNote(musicMelodyBus, freq * 1.5, 0.04, 0.22, 'sine', 0.028);
      } else if (musicScoreStep % 4 === 1) {
        musicScoreNote(musicMelodyBus, freq * 0.5, 0, 0.35, 'sine', 0.03);
      }
      if (musicScoreStep % 8 === 0) { musicKick(0); }
      if (musicScoreStep % 4 === 2) { musicShaker(0, 0.045); }
      if (hearts <= 1 && musicScoreStep % 4 === 0) {
        musicScoreNote(musicMelodyBus, root * 0.75, 0, 0.18, 'sawtooth', 0.022);
      }
    } else if (musicScoreStep % 4 === 0) {
      musicScoreNote(musicMelodyBus, freq, 0, 0.55, 'sine', 0.04);
      musicScoreNote(musicMelodyBus, freq * 2, 0.08, 0.4, 'sine', 0.018);
    }
  } catch (_) {}
}

// Per-tick adaptive mix: menu shimmer vs delve weight, depth darkness,
// low-heart danger pulse, and hard silence when muted or toggled off.
function musicUpdateMix() {
  try {
    if (!musicCtx) { return; }
    var active = musicGetActive();
    var hearts = musicGetHearts();
    var floor = musicClamp(musicGetFloor(), 1, 12);
    var t = musicCtx.currentTime;
    var on = musicAudible();
    var busTarget = 0.0;
    var melTarget = 0.0;
    var percTarget = 0.0;
    var cutoff = 640;
    var fb = 0.22;
    var danger = 0.0;
    if (on) {
      if (!active) {
        busTarget = 0.12;
        melTarget = 0.14;
        percTarget = 0.0;
        cutoff = 980;
        fb = 0.18;
        danger = 0.0;
      } else {
        busTarget = 0.20 + Math.min(0.12, (floor - 1) * 0.014);
        melTarget = 0.18 + Math.min(0.08, (floor - 1) * 0.01);
        percTarget = 0.12 + Math.min(0.08, (floor - 1) * 0.008);
        cutoff = Math.max(220, 640 - (floor - 1) * 46);
        fb = musicClamp(0.22 + (floor - 1) * 0.05, 0.22, 0.62);
        if (hearts <= 1) { danger = 0.5; busTarget += 0.04; melTarget += 0.04; percTarget += 0.05; }
        else if (hearts === 2) { danger = 0.16; }
      }
      if (musicState.ducked) {
        busTarget *= 0.15;
        melTarget *= 0.12;
        percTarget *= 0.12;
      }
    }
    try {
      if (musicDrone) {
        try { musicBus.gain.setTargetAtTime(busTarget, t, 0.6); } catch (_) {}
      } else {
        try { musicBus.gain.setTargetAtTime(0, t, 0.6); } catch (_) {}
      }
    } catch (_) {}
    try { if (musicMelodyBus) { musicMelodyBus.gain.setTargetAtTime(melTarget, t, 0.5); } } catch (_) {}
    try { if (musicPercBus) { musicPercBus.gain.setTargetAtTime(percTarget, t, 0.5); } } catch (_) {}
    if (musicDrone) {
      try { if (musicDrone.filter) { musicDrone.filter.frequency.setTargetAtTime(cutoff, t, 0.8); } } catch (_) {}
      try { if (musicDrone.echoFb) { musicDrone.echoFb.gain.setTargetAtTime(fb, t, 0.8); } } catch (_) {}
      try { if (musicDrone.dangerGain) { musicDrone.dangerGain.gain.setTargetAtTime(danger, t, 0.5); } } catch (_) {}
      try {
        if (musicDrone.voices && musicDrone.voices.length) {
          var drop = Math.min(6, Math.floor((floor - 1) / 2));
          for (var i = 0; i < musicDrone.voices.length; i++) {
            var v = musicDrone.voices[i];
            var f = v.root * Math.pow(2, -drop / 12);
            try { v.osc.frequency.setTargetAtTime(Math.max(30, f), t, 1.0); } catch (_) {}
          }
        }
      } catch (_) {}
    }
  } catch (_) {}
}

// Quiet helper: schedule one enveloped oscillator blip on the SFX bus.
function musicBlip(freq, at, dur, type, peak) {
  try {
    if (!musicCtx || !musicSfx) { return; }
    if (!musicAudible()) { return; }
    var now = musicCtx.currentTime + Math.max(0, at || 0);
    var o = musicCtx.createOscillator();
    var g = musicCtx.createGain();
    try { o.connect(g); g.connect(musicSfx); } catch (_) { return; }
    try { o.type = type || 'sine'; } catch (_) {}
    try { o.frequency.setValueAtTime(Math.max(20, freq), now); } catch (_) {}
    try {
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0011, peak || 0.08), now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.05, dur || 0.18));
    } catch (_) {}
    try { o.start(now); o.stop(now + Math.max(0.06, dur || 0.18) + 0.03); } catch (_) {}
  } catch (_) {}
}

// Lead-pickup chime: bright two-note fifth shimmer (pentatonic, floor-aware).
function musicChime() {
  try {
    var now = Date.now();
    if (now - musicState.chimeAt < 180) { return; }
    musicState.chimeAt = now;
    if (!musicEnsureCtx()) { return; }
    if (!musicAudible()) { return; }
    var floor = musicClamp(musicGetFloor(), 1, 12);
    var penta = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    var root = penta[Math.min(penta.length - 1, (floor - 1) % penta.length)];
    musicBlip(root, 0, 0.22, 'triangle', 0.10);
    musicBlip(root * 1.5, 0.07, 0.3, 'sine', 0.09);
    musicBlip(root * 2.0, 0.14, 0.34, 'sine', 0.05);
  } catch (_) {}
}

// Golem-hit thud: low membrane drop plus a gritty click, ducked under drone.
function musicThud() {
  try {
    var now = Date.now();
    if (now - musicState.thudAt < 300) { return; }
    musicState.thudAt = now;
    if (!musicEnsureCtx()) { return; }
    if (!musicAudible()) { return; }
    try {
      var t = musicCtx.currentTime;
      var o = musicCtx.createOscillator();
      var g = musicCtx.createGain();
      try { o.connect(g); g.connect(musicSfx); } catch (_) { return; }
      try { o.type = 'sine'; } catch (_) {}
      try {
        o.frequency.setValueAtTime(120, t);
        o.frequency.exponentialRampToValueAtTime(38, t + 0.28);
      } catch (_) {}
      try {
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.22, t + 0.014);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      } catch (_) {}
      try { o.start(t); o.stop(t + 0.4); } catch (_) {}
    } catch (_) {}
    musicBlip(190, 0.01, 0.07, 'square', 0.045);
    musicBlip(95, 0.05, 0.12, 'triangle', 0.06);
  } catch (_) {}
}

// Floor-clear fanfare: rising major triad arpeggio with a soft tonic bloom.
function musicFanfare() {
  try {
    var now = Date.now();
    if (now - musicState.fanfareAt < 900) { return; }
    musicState.fanfareAt = now;
    if (!musicEnsureCtx()) { return; }
    if (!musicAudible()) { return; }
    var floor = musicClamp(musicGetFloor(), 1, 12);
    var base = 261.63 * Math.pow(2, Math.min(4, Math.floor((floor - 1) / 3)) / 12);
    var steps = [1, 1.25, 1.5, 2.0];
    for (var i = 0; i < steps.length; i++) {
      musicBlip(base * steps[i], i * 0.11, 0.32, 'triangle', 0.11);
    }
    musicBlip(base * 2.0, steps.length * 0.11, 0.6, 'sine', 0.07);
    musicBlip(base * 3.0, steps.length * 0.11 + 0.02, 0.5, 'sine', 0.035);
  } catch (_) {}
}

// UI tick for toggle/cartography presses — deliberately the quietest voice.
function musicTick(high) {
  try {
    if (!musicEnsureCtx()) { return; }
    musicBlip(high ? 880 : 660, 0, 0.09, 'sine', 0.05);
  } catch (_) {}
}

// ---- Farsight Cartography (the ONE content addition) ----
// Compass helpers read live base globals each call; every access is guarded
// so half-built floors or a missing grid can never throw.

function musicCompass8(dr, dc) {
  try {
    if (dr === 0 && dc === 0) { return { arrow: '◎', name: 'here' }; }
    var angle = Math.atan2(dc, -dr);
    var oct = Math.round(angle / (Math.PI / 4));
    var table = [{ arrow: '▲', name: 'N' }, { arrow: '◤', name: 'NE' }, { arrow: '▶', name: 'E' }, { arrow: '◣', name: 'SE' },
    { arrow: '▼', name: 'S' }, { arrow: '◢', name: 'SW' }, { arrow: '◀', name: 'W' }, { arrow: '◥', name: 'NW' }];
    var idx = ((oct % 8) + 8) % 8;
    return table[idx];
  } catch (_) { return { arrow: '?', name: '?' }; }
}

function musicCellOf(v) {
  try {
    if (v && typeof v.r === 'number' && typeof v.c === 'number') { return { r: v.r, c: v.c }; }
    if (v && typeof v.gridR === 'number' && typeof v.gridC === 'number') { return { r: v.gridR, c: v.gridC }; }
  } catch (_) {}
  return null;
}
function musicReadCells() {
  var out = { player: null, exit: null, leads: [] };
  try {
    try { if (typeof playerGridPos !== 'undefined') { out.player = musicCellOf(playerGridPos); } } catch (_) {}
    try { if (typeof exitPos !== 'undefined') { out.exit = musicCellOf(exitPos); } } catch (_) {}
    try {
      if (typeof items !== 'undefined' && items && typeof items.length === 'number') {
        for (var i = 0; i < items.length; i++) {
          try { var c = musicCellOf(items[i]); if (c) { out.leads.push(c); } } catch (_) {}
        }
      }
    } catch (_) {}
  } catch (_) {}
  return out;
}

function musicNearestLeadCell(cells, player) {
  try {
    if (!cells || !cells.length || !player) { return null; }
    var best = null;
    var bestD = 1e9;
    for (var i = 0; i < cells.length; i++) {
      try {
        var d = Math.abs(cells[i].r - player.r) + Math.abs(cells[i].c - player.c);
        if (d < bestD) { bestD = d; best = cells[i]; }
      } catch (_) {}
    }
    if (!best) { return null; }
    return { cell: best, dist: bestD };
  } catch (_) { return null; }
}

function musicCartoActive() {
  try { return Date.now() < musicState.cartoUntil; } catch (_) { return false; }
}

function musicCartoRemaining() {
  try {
    var ms = musicState.cartoUntil - Date.now();
    return ms > 0 ? Math.ceil(ms / 1000) : 0;
  } catch (_) { return 0; }
}

function musicFireCartography() {
  try {
    var active = musicGetActive();
    if (!active) {
      musicToast('🧭 Farsight Cartography', 'Begin a delve first — the charts only read live stone.');
      return;
    }
    if (musicCartoActive()) {
      musicToast('🧭 Chart already inked', musicCartoRemaining() + 's of sight remain — watch the readout.');
      return;
    }
    if (musicState.charges <= 0) {
      musicToast('🧭 Charts exhausted', 'No charges left this floor. Clear the floor to re-ink.');
      try { musicTick(false); } catch (_) {}
      return;
    }
    var cells = null;
    try { cells = musicReadCells(); } catch (_) { cells = null; }
    if (!cells || !cells.player || !cells.exit) {
      musicToast('🧭 Charts blurred', 'The temple shifts — try again in a moment.');
      return;
    }
    musicState.charges -= 1;
    musicState.cartoUntil = Date.now() + MUSIC_CARTO_MS;
    try {
      var edr = cells.exit.r - cells.player.r;
      var edc = cells.exit.c - cells.player.c;
      var ec = musicCompass8(edr, edc);
      var ed = Math.abs(edr) + Math.abs(edc);
      musicState.cartoExit = ec.arrow + ' ' + ec.name + ' · ' + ed + ' steps';
    } catch (_) { musicState.cartoExit = ''; }
    try {
      var near = musicNearestLeadCell(cells.leads, cells.player);
      if (!near) {
        musicState.cartoLead = 'no leads remain — seek the exit';
      } else {
        var lc = musicCompass8(near.cell.r - cells.player.r, near.cell.c - cells.player.c);
        musicState.cartoLead = lc.arrow + ' ' + lc.name + ' · ' + near.dist + ' steps';
      }
    } catch (_) { musicState.cartoLead = ''; }
    try { musicTick(true); } catch (_) {}
    try {
      musicToast('🧭 Farsight Cartography', 'Exit ' + musicState.cartoExit + ' · Lead ' + musicState.cartoLead + ' (' + musicState.charges + ' charts left)');
    } catch (_) {}
    try { musicPaintPanel(); } catch (_) {}
    try { musicSaveReport('cartography'); } catch (_) {}
  } catch (_) {}
}

// ---- Toasts (own wrap) ----

var musicToastWrap = null;
function musicEnsureToasts() {
  try {
    if (musicToastWrap && musicToastWrap.parentElement) { return musicToastWrap; }
    musicToastWrap = document.createElement('div');
    musicToastWrap.id = 'temple-music-toast-wrap';
    musicToastWrap.setAttribute('aria-live', 'polite');
    try { musicToastWrap.style.cssText = 'position:absolute;left:12px;bottom:64px;z-index:30;display:flex;flex-direction:column;gap:8px;max-width:min(320px,70%);pointer-events:none'; } catch (_) {}
    var host = null;
    try { host = (musicEl('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body; } catch (_) { host = document.body; }
    try { host.appendChild(musicToastWrap); } catch (_) {}
    return musicToastWrap;
  } catch (_) { return null; }
}
function musicToast(title, body) {
  try {
    var wrap = musicEnsureToasts();
    if (!wrap) { return; }
    var el = document.createElement('div');
    try { el.style.cssText = 'background:rgba(12,8,20,0.94);border:1px solid #a78bfa;border-radius:10px;color:#ede9fe;padding:8px 12px;font:600 12px/1.4 system-ui;pointer-events:auto;box-shadow:0 6px 24px rgba(0,0,0,0.45)'; } catch (_) {}
    var strong = document.createElement('div');
    try { strong.textContent = String(title); strong.style.color = '#c4b5fd'; } catch (_) {}
    try { el.appendChild(strong); } catch (_) {}
    if (body) {
      var sub = document.createElement('div');
      try { sub.textContent = String(body); sub.style.cssText = 'font-weight:400;color:#ddd6fe'; } catch (_) {}
      try { el.appendChild(sub); } catch (_) {}
    }
    try { wrap.appendChild(el); } catch (_) {}
    try { while (wrap.children.length > 3) { wrap.removeChild(wrap.firstChild); } } catch (_) {}
    try { setTimeout(function () { try { if (el.parentElement) { el.parentElement.removeChild(el); } } catch (_) {} }, 3600); } catch (_) {}
  } catch (_) {}
}

// ---- Panel: music toggle + cartography button + report line ----

var musicPanel = null;
var musicToggleBtn = null;
var musicCartoBtn = null;
var musicCartoLine = null;
var musicReportLine = null;

function musicHost() {
  try { return (musicEl('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body; } catch (_) { return document.body; }
}

function musicMkBtn(label, title, fn) {
  var b = null;
  try {
    b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.title = title;
    try { b.style.cssText = 'min-height:36px;padding:6px 10px;border:1px solid #a78bfa;border-radius:8px;color:#ede9fe;background:rgba(12,8,20,0.88);font:600 12px system-ui;cursor:pointer'; } catch (_) {}
    b.addEventListener('click', function (e) {
      try { if (e && e.stopPropagation) { e.stopPropagation(); } } catch (_) {}
      try { musicEnsureCtx(); } catch (_) {}
      try { fn(); } catch (_) {}
    });
  } catch (_) {}
  return b;
}

function musicBuildPanel() {
  try {
    if (musicPanel && musicPanel.parentElement) { return; }
    if (musicEl('temple-music-panel')) { try { musicPanel = musicEl('temple-music-panel'); return; } catch (_) {} }
    musicPanel = document.createElement('div');
    musicPanel.id = 'temple-music-panel';
    try { musicPanel.style.cssText = 'position:absolute;left:12px;top:120px;z-index:30;display:flex;flex-direction:column;gap:6px;align-items:stretch;max-width:min(300px,60%)'; } catch (_) {}
    musicToggleBtn = musicMkBtn('🎵 Music: on', 'Toggle the adaptive temple score (M)', function () { musicFlipEnabled(); });
    musicCartoBtn = musicMkBtn('🧭 Farsight (3)', 'Reveal exit + nearest lead for 10s (C)', function () { musicFireCartography(); });
    musicCartoLine = document.createElement('div');
    musicCartoLine.id = 'temple-music-carto-line';
    try { musicCartoLine.style.cssText = 'color:#c4b5fd;font:600 11px system-ui;text-align:left'; } catch (_) {}
    musicReportLine = document.createElement('div');
    musicReportLine.id = 'temple-music-report-line';
    try { musicReportLine.style.cssText = 'color:#a5b4fc;font:400 11px system-ui;text-align:left'; } catch (_) {}
    try {
      musicPanel.appendChild(musicToggleBtn);
      musicPanel.appendChild(musicCartoBtn);
      musicPanel.appendChild(musicCartoLine);
      musicPanel.appendChild(musicReportLine);
    } catch (_) {}
    try { musicHost().appendChild(musicPanel); } catch (_) {}
    try { musicPaintPanel(); } catch (_) {}
  } catch (_) {}
}

function musicFlipEnabled() {
  try {
    musicPrefs.enabled = !musicPrefs.enabled;
    try { musicStoreSet(MUSIC_SET_KEY, { enabled: !!musicPrefs.enabled }); } catch (_) {}
    try { musicTick(!!musicPrefs.enabled); } catch (_) {}
    try { musicUpdateMix(); } catch (_) {}
    try { musicPaintPanel(); } catch (_) {}
    try {
      musicToast(musicPrefs.enabled ? '🎵 Score unmuted' : '🎵 Score muted',
        musicPrefs.enabled ? 'Adaptive delve mix restored.' : 'Drone and stingers silenced (base SFX untouched).');
    } catch (_) {}
    try { musicSaveReport('toggle'); } catch (_) {}
  } catch (_) {}
}

function musicPaintPanel() {
  try {
    var floor = musicClamp(musicGetFloor(), 1, 12);
    var hearts = musicGetHearts();
    if (musicToggleBtn) {
      try { musicToggleBtn.textContent = musicPrefs.enabled ? '🎵 Music: on' : '🎵 Music: off'; } catch (_) {}
    }
    if (musicCartoBtn) {
      try {
        if (musicCartoActive()) {
          musicCartoBtn.textContent = '🧭 Sight: ' + musicCartoRemaining() + 's';
        } else {
          musicCartoBtn.textContent = '🧭 Farsight (' + Math.max(0, musicState.charges) + ')';
        }
      } catch (_) {}
    }
    if (musicCartoLine) {
      try {
        if (musicCartoActive()) {
          musicCartoLine.textContent = 'Exit ' + musicState.cartoExit + ' · Lead ' + musicState.cartoLead;
        } else if (musicState.charges > 0) {
          musicCartoLine.textContent = musicState.charges + ' charts ready — press for 10s of sight.';
        } else {
          musicCartoLine.textContent = 'Charts spent — clear the floor to re-ink.';
        }
      } catch (_) {}
    }
    if (musicReportLine) {
      try {
        var depth = floor <= 2 ? 'sunlit shallows' : (floor <= 4 ? 'echoing deep' : (floor <= 6 ? 'lightless crypt' : 'abyssal dark'));
        var pulse = hearts <= 1 ? 'danger pulse' : (hearts === 2 ? 'uneasy rhythm' : 'steady torchbeat');
        musicReportLine.textContent = 'Score: ' + (musicPrefs.enabled ? (musicMuted() ? 'ducked by base mute' : 'live') : 'off') +
          ' · floor ' + floor + ' ' + depth + ' · ' + pulse + '.';
      } catch (_) {}
    }
  } catch (_) {}
}

// ---- Run report (own key) ----

function musicSaveReport(why) {
  try {
    var rep = null;
    try { rep = musicStoreGet(MUSIC_REP_KEY, {}); } catch (_) { rep = {}; }
    if (!rep || typeof rep !== 'object') { rep = {}; }
    try {
      rep.why = String(why || 'tick');
      rep.at = Date.now();
      rep.floor = musicClamp(musicGetFloor(), 1, 12);
      rep.hearts = musicGetHearts();
      rep.leads = musicGetLeads();
      rep.revenue = musicGetRevenue();
      rep.musicOn = !!musicPrefs.enabled;
      rep.charges = Math.max(0, musicState.charges);
      rep.sight = musicCartoActive() ? musicCartoRemaining() : 0;
    } catch (_) {}
    musicStoreSet(MUSIC_REP_KEY, rep);
    try { musicPaintPanel(); } catch (_) {}
  } catch (_) {}
}

function musicShowReport() {
  try {
    var rep = null;
    try { rep = musicStoreGet(MUSIC_REP_KEY, null); } catch (_) { rep = null; }
    if (!rep) {
      musicToast('🎼 Score report', 'No delve recorded yet — the first floor writes it.');
      return;
    }
    musicToast('🎼 Score report',
      'Floor ' + rep.floor + ' · ' + rep.leads + ' leads · ' + rep.hearts + ' hearts · ' +
      (rep.musicOn ? 'score live' : 'score off') + ' · charts left ' + rep.charges + '.');
  } catch (_) {}
}

// ---- Non-invasive hooks: wrap window fns installed by game.js ----

function musicHook(name, fn) {
  try {
    var orig = window[name];
    if (typeof orig !== 'function') { return false; }
    window[name] = function () {
      var args = null;
      try { args = [].slice.call(arguments); } catch (_) { args = []; }
      try { return fn.apply(null, [orig].concat(args)); } catch (_) {
        try { return orig.apply(this, args); } catch (_) { return undefined; }
      }
    };
    return true;
  } catch (_) { return false; }
}

function musicPoll() {
  try {
    var floor = musicClamp(musicGetFloor(), 1, 12);
    var leads = musicGetLeads();
    var heartCount = musicGetHearts();
    var rev = musicGetRevenue();
    var active = musicGetActive();
    // Lead pickup while live.
    try {
      if (active && leads > musicState.lastLeads) {
        try { musicChime(); } catch (_) {}
        try { musicSaveReport('lead'); } catch (_) {}
      } else if (active && (rev - musicState.lastRevenue) >= 400 && leads === musicState.lastLeads) {
        try { musicChime(); } catch (_) {}
      }
    } catch (_) {}
    // Golem hit: hearts fell.
    try {
      if (active && heartCount < musicState.lastHearts) {
        try { musicThud(); } catch (_) {}
        try { musicSaveReport('hit'); } catch (_) {}
      }
    } catch (_) {}
    // Floor-change fallback beside the hook.
    try {
      if (floor !== musicState.lastFloor) {
        if (floor > musicState.lastFloor && active) {
          try { musicFanfare(); } catch (_) {}
        }
        musicState.charges = MUSIC_MAX_CHARGES;
        musicState.cartoUntil = 0;
        musicState.cartoExit = '';
        musicState.cartoLead = '';
        try { musicSaveReport('floor'); } catch (_) {}
      }
    } catch (_) {}
    // Clear readout on sight expiry.
    try {
      if (!musicCartoActive() && (musicState.cartoExit || musicState.cartoLead)) {
        var wasLive = (musicState.cartoExit !== '' || musicState.cartoLead !== '');
        musicState.cartoExit = '';
        musicState.cartoLead = '';
        if (wasLive) { try { musicPaintPanel(); } catch (_) {} }
      }
    } catch (_) {}
    musicState.lastFloor = floor;
    musicState.lastLeads = leads;
    musicState.lastHearts = heartCount;
    if (rev >= musicState.lastRevenue) { musicState.lastRevenue = rev; }
    else if (!active) { musicState.lastRevenue = rev; }
    // Glue mix to hearts/depth/mute.
    try { musicUpdateMix(); } catch (_) {}
    // Live sight: re-poll each tick while charted so arrows track the player.
    try {
      if (musicCartoActive()) {
        try {
          var live = musicReadCells();
          if (live && live.player && live.exit) {
            try {
              var lr = live.exit.r - live.player.r;
              var lc2 = live.exit.c - live.player.c;
              var le = musicCompass8(lr, lc2);
              musicState.cartoExit = le.arrow + ' ' + le.name + ' · ' + (Math.abs(lr) + Math.abs(lc2)) + ' steps';
            } catch (_) {}
            try {
              var ln = musicNearestLeadCell(live.leads, live.player);
              if (!ln) { musicState.cartoLead = 'no leads remain — seek the exit'; }
              else {
                var dcc = musicCompass8(ln.cell.r - live.player.r, ln.cell.c - live.player.c);
                musicState.cartoLead = dcc.arrow + ' ' + dcc.name + ' · ' + ln.dist + ' steps';
              }
            } catch (_) {}
          }
        } catch (_) {}
        try { musicPaintPanel(); } catch (_) {}
      }
    } catch (_) {}
    // 1s report refresh on every 4th tick.
    try {
      musicPoll.n = ((typeof musicPoll.n === 'number') ? musicPoll.n : 0) + 1;
      if (musicPoll.n % 4 === 0) { try { musicPaintPanel(); } catch (_) {} }
    } catch (_) {}
  } catch (_) {}
}

function musicArmGestureStart() {
  try {
    var arm = function () {
      try {
        if (!musicState.started) {
          musicState.started = true;
          try { musicEnsureCtx(); } catch (_) {}
          try { musicUpdateMix(); } catch (_) {}
        } else {
          try {
            if (musicCtx && musicCtx.state === 'suspended') { musicCtx.resume(); }
          } catch (_) {}
        }
      } catch (_) {}
    };
    try { window.addEventListener('pointerdown', arm, { passive: true }); } catch (_) {
      try { window.addEventListener('pointerdown', arm); } catch (_) {}
    }
    try { window.addEventListener('keydown', arm); } catch (_) {}
    try { window.addEventListener('touchend', arm, { passive: true }); } catch (_) {
      try { window.addEventListener('touchend', arm); } catch (_) {}
    }
  } catch (_) {}
}

function musicArmKeys() {
  try {
    window.addEventListener('keydown', function (e) {
      try {
        if (!e) { return; }
        var tag = false;
        try {
          if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) { tag = true; }
        } catch (_) {}
        if (tag) { return; }
        if (e.repeat) { return; }
        if (e.code === 'KeyM') {
          try { musicEnsureCtx(); } catch (_) {}
          musicFlipEnabled();
        } else if (e.code === 'KeyC') {
          try { musicEnsureCtx(); } catch (_) {}
          musicFireCartography();
        } else if (e.code === 'KeyR' && e.shiftKey) {
          musicShowReport();
        }
      } catch (_) {}
    });
  } catch (_) {}
}

// Menu shimmer: one soft pentatonic ember every few seconds while idling.
var musicEmberAt = 0;
function musicMenuShimmer() {
  try {
    if (!musicAudible()) { return; }
    if (musicGetActive()) { return; }
    if (!musicCtx) { return; }
    var now = Date.now();
    if (now - musicEmberAt < 5200) { return; }
    musicEmberAt = now;
    var penta = [392.0, 440.0, 523.25, 587.33, 659.25];
    var pick = penta[Math.floor(Math.random() * penta.length)];
    try { musicBlip(pick, 0, 1.1, 'sine', 0.035); } catch (_) {}
    try { musicBlip(pick * 2.0, 0.09, 0.9, 'sine', 0.018); } catch (_) {}
  } catch (_) {}
}

function musicArmDuck() {
  try {
    var onVis = function () { try { musicApplyDuck(); musicUpdateMix(); } catch (_) {} };
    try { document.addEventListener('visibilitychange', onVis); } catch (_) {}
    try { window.addEventListener('pagehide', onVis); } catch (_) {}
    try { window.addEventListener('blur', function () { try { musicApplyDuck(); } catch (_) {} }); } catch (_) {}
    try { window.addEventListener('focus', function () { try { musicApplyDuck(); musicUpdateMix(); } catch (_) {} }); } catch (_) {}
  } catch (_) {}
}

// ---- Install ----

try {
  musicHook('buildFloorMaze', function (orig, fNum) {
    var out = null;
    try { out = orig(fNum); } catch (e) { throw e; }
    try {
      var nf = musicClamp(musicNum(typeof fNum !== 'undefined' ? fNum : musicGetFloor(), musicGetFloor()), 1, 12);
      if (nf > musicState.lastFloor) {
        try { musicFanfare(); } catch (_) {}
        try { musicToast('🎺 Floor ' + nf + ' — the dark deepens', 'Drone drops darker; the echo grows longer. Charts re-inked (3).'); } catch (_) {}
      }
      musicState.charges = MUSIC_MAX_CHARGES;
      musicState.cartoUntil = 0;
      musicState.cartoExit = '';
      musicState.cartoLead = '';
      musicState.lastFloor = nf;
      try { musicSaveReport('floor'); } catch (_) {}
      try { musicPaintPanel(); } catch (_) {}
      try { musicUpdateMix(); } catch (_) {}
    } catch (_) {}
    return out;
  });
} catch (_) {}

try {
  musicHook('checkCellEvents', function (orig) {
    var before = musicGetLeads();
    var out = null;
    try { out = orig(); } catch (e) { throw e; }
    try {
      var after = musicGetLeads();
      if (after > before) {
        try { musicChime(); } catch (_) {}
        musicState.lastLeads = after;
        try { musicSaveReport('lead'); } catch (_) {}
      }
      try { musicUpdateMix(); } catch (_) {}
    } catch (_) {}
    return out;
  });
} catch (_) {}

try {
  musicHook('triggerPulse', function (orig) {
    var out = null;
    try { out = orig(); } catch (e) { throw e; }
    try {
      // Soft answering shimmer.
      try { if (musicAudible()) { musicBlip(1174.7, 0.05, 0.4, 'sine', 0.045); } } catch (_) {}
      try { musicBlip(880.0, 0.12, 0.4, 'sine', 0.04); } catch (_) {}
    } catch (_) {}
    return out;
  });
} catch (_) {}

try {
  musicHook('resetGame', function (orig) {
    var out = null;
    try { out = orig(); } catch (e) { throw e; }
    try {
      musicState.charges = MUSIC_MAX_CHARGES;
      musicState.cartoUntil = 0;
      musicState.cartoExit = '';
      musicState.cartoLead = '';
      musicState.lastFloor = musicGetFloor();
      musicState.lastLeads = musicGetLeads();
      musicState.lastHearts = musicGetHearts();
      musicState.lastRevenue = musicGetRevenue();
      musicState.lastActive = true;
      try { musicEnsureCtx(); } catch (_) {}
      try { musicUpdateMix(); } catch (_) {}
      try { musicPaintPanel(); } catch (_) {}
      try { musicSaveReport('reset'); } catch (_) {}
      try { musicToast('🎵 Delve score live', 'Torches lit — M toggles music, C spends a farsight chart.'); } catch (_) {}
    } catch (_) {}
    return out;
  });
} catch (_) {}

try {
  musicHook('endGame', function (orig, reason) {
    var out = null;
    try { out = orig(reason); } catch (e) { throw e; }
    try {
      musicState.cartoUntil = 0;
      try { musicSaveReport('end'); } catch (_) {}
      try { musicShowReport(); } catch (_) {}
      try { musicUpdateMix(); } catch (_) {}
      try { musicPaintPanel(); } catch (_) {}
    } catch (_) {}
    return out;
  });
} catch (_) {}

try {
  musicBuildPanel();
  musicArmGestureStart();
  musicArmKeys();
  musicArmDuck();
  musicApplyDuck();
  try { setInterval(function () { try { musicPoll(); } catch (_) {} }, 250); } catch (_) {}
  try { setInterval(function () { try { musicPaintPanel(); } catch (_) {} try { musicMenuShimmer(); } catch (_) {} }, 1000); } catch (_) {}
  try { musicPoll(); } catch (_) {}
  try { musicPaintPanel(); } catch (_) {}
  try {
    window.__templeRevenueMusic.ready = true;
    window.__templeRevenueMusic.setMuted = function (m) {
      try {
        // Host mute button flips shared isMuted; also force mix refresh.
        try { musicUpdateMix(); } catch (_) {}
        return !!m;
      } catch (_) { return false; }
    };
    window.__templeRevenueMusic.describe = function () {
      try { return 'adaptive temple score (drone + melody + ritual percussion) + farsight cartography (M music, C chart, Shift+R report)'; } catch (_) { return ''; }
    };
  } catch (_) {}
} catch (_) {}
})();

