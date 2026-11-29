/* dlc-music.js — 2nd Discover America module. Loads AFTER dlc-systems.js.
 * IIFE, strict. Own ns: window.__discoverAmericaMusic; keys:
 * discoveramerica-music-*; ids: musicDlcBar/musicToggleBtn/musicInstinctBtn;
 * report class music-report. (1) WebAudio folk engine: menu loop, puzzle
 * layer by correct placements, chime/thud/fanfare, modest gain, gesture
 * start, hidden duck. (2) Cartographer's Instinct, 3/voyage, DOM outline
 * hint. (3) Music toggle + report line. All guarded; silent bail. */
(function () {
'use strict';
try { if (typeof document === 'undefined' || typeof window === 'undefined') { return; } }
catch (e) { return; }
try { if (typeof Game === 'undefined' || !Game) { return; } }
catch (e) { return; }
try { if (typeof STAGES === 'undefined' || !STAGES || !STAGES.length) { return; } }
catch (e) { return; }
var __musicCanvas = null;
try { __musicCanvas = document.getElementById('mapCanvas'); if (!__musicCanvas) { return; } }
catch (e) { return; }
try { if (window.__discoverAmericaMusic && window.__discoverAmericaMusic.ready) { return; } }
catch (e) {}
/* ---------------- small safe helpers (music-owned names) ---------------- */
function musicGame() {
  try { if (typeof Game !== 'undefined' && Game) { return Game; } }
  catch (e) {}
  return null;
}
function musicStages() {
  try { if (typeof STAGES !== 'undefined' && STAGES && STAGES.length) { return STAGES; } }
  catch (e) {}
  return [];
}
function musicCallBase(name, args) {
  try {
    var f = null;
    try { f = window[name]; } catch (e) { f = null; }
    if (typeof f === 'function') { return f.apply(null, args || []); }
  } catch (e) {}
  return undefined;
}
function musicReadFeedback() {
  try {
    var n = document.getElementById('puzzleFeedback');
    if (n && typeof n.textContent === 'string') { return n.textContent; }
  } catch (e) {}
  return '';
}
function musicVictoryVisible() {
  try {
    var g = musicGame();
    if (g && g.mode === 'victory') { return true; }
    var v = document.getElementById('victoryScreen');
    if (v && !v.classList.contains('hidden')) { return true; }
  } catch (e) {}
  return false;
}
function musicCompletedCount() {
  try {
    var g = musicGame();
    if (g && g.completed && typeof g.completed.length === 'number') {
      var n = 0, i;
      for (i = 0; i < g.completed.length; i++) { if (g.completed[i]) { n++; } }
      return n;
    }
  } catch (e) {}
  return 0;
}
function musicSt(node, css) {
  try { node.setAttribute('style', css); } catch (e) {}
}
/* ---------------- persistent music state (music-* keys only) ---------------- */
var MUSIC_SETTINGS_KEY = 'discoveramerica-music-settings-v1';
var MUSIC_RUN_KEY = 'discoveramerica-music-run-v1';
function musicLsGet(key, fb) {
  try {
    var raw = null;
    try { raw = window.localStorage.getItem(key); } catch (e) { return fb; }
    if (raw === null || raw === undefined) { return fb; }
    return JSON.parse(raw);
  } catch (e) { return fb; }
}
function musicLsSet(k, v) {
  try { window.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
}
var musicSettings = musicLsGet(MUSIC_SETTINGS_KEY, null);
if (!musicSettings || typeof musicSettings !== 'object') { musicSettings = {}; }
if (typeof musicSettings.musicOn !== 'boolean') { musicSettings.musicOn = true; }
if (typeof musicSettings.volume !== 'number' || !(musicSettings.volume > 0)) { musicSettings.volume = 0.5; }
if (musicSettings.volume > 1) { musicSettings.volume = 1; }
function musicSaveSettings() { try { musicLsSet(MUSIC_SETTINGS_KEY, musicSettings); } catch (e) {} }
var musicRun = musicLsGet(MUSIC_RUN_KEY, null);
if (!musicRun || typeof musicRun !== 'object') { musicRun = {}; }
if (typeof musicRun.voyages !== 'number') { musicRun.voyages = 0; }
if (typeof musicRun.chimes !== 'number') { musicRun.chimes = 0; }
if (typeof musicRun.thuds !== 'number') { musicRun.thuds = 0; }
if (typeof musicRun.fanfares !== 'number') { musicRun.fanfares = 0; }
if (typeof musicRun.instinctUses !== 'number') { musicRun.instinctUses = 0; }
function musicSaveRun() { try { musicLsSet(MUSIC_RUN_KEY, musicRun); } catch (e) {} }
/* ---------------- per-voyage live state (never persisted mid-run) ---------------- */
var musicVoyage = null;
function musicFreshVoyage() {
  try {
    return {
      active: true, startTime: Date.now(), instinctCharges: 3,
      chimesThisRun: 0, thudsThisRun: 0, reported: false, fanfared: false
    };
  } catch (e) { return null; }
}
/* ---------------- WebAudio engine: zero assets, modest ~0.14 peak ---------------- */
var musicCtx = null;
var musicMaster = null;
var musicBus = null;
var musicSfxBus = null;
var musicStarted = false;
var musicDuckUntil = 0;
var musicStep = 0;
var musicSchedTimer = null;
var MUSIC_MODEST_GAIN = 0.14;
function musicModestLevel() {
  try {
    var v = Number(musicSettings.volume);
    if (!(v > 0)) { v = 0.5; }
    if (v > 1) { v = 1; }
    return MUSIC_MODEST_GAIN * v;
  } catch (e) { return MUSIC_MODEST_GAIN * 0.5; }
}
function musicEnsureCtx() {
  try {
    if (musicCtx) {
      try { if (musicCtx.state === 'suspended') { musicCtx.resume().catch(function () {}); } } catch (e) {}
      return musicCtx;
    }
    var AC = null;
    try { AC = window.AudioContext || window.webkitAudioContext; } catch (e) { AC = null; }
    if (!AC) { return null; }
    try { musicCtx = new AC(); } catch (e) { musicCtx = null; return null; }
    try {
      musicMaster = musicCtx.createGain();
      musicMaster.gain.setValueAtTime(musicModestLevel(), musicCtx.currentTime);
      musicMaster.connect(musicCtx.destination);
      musicBus = musicCtx.createGain();
      musicBus.gain.setValueAtTime(0.8, musicCtx.currentTime);
      musicBus.connect(musicMaster);
      musicSfxBus = musicCtx.createGain();
      musicSfxBus.gain.setValueAtTime(0.9, musicCtx.currentTime);
      musicSfxBus.connect(musicMaster);
    } catch (e) { return musicCtx; }
    return musicCtx;
  } catch (e) { return null; }
}
/* First-gesture start: browsers require a user gesture before audio. */
function musicGestureStart() {
  try {
    if (musicStarted) {
      try { musicEnsureCtx(); } catch (e) {}
      return;
    }
    musicStarted = true;
    try { musicEnsureCtx(); } catch (e) {}
    try { musicStartScheduler(); } catch (e) {}
  } catch (e) {}
}
/* Hidden duck: dip the music bed briefly under game feedback moments. */
function musicDuck(ms) {
  try {
    musicDuckUntil = Date.now() + (typeof ms === 'number' && ms > 0 ? ms : 700);
  } catch (e) {}
}
function musicApplyDuck() {
  try {
    if (!musicCtx || !musicMaster) { return; }
    var now = Date.now();
    var base = musicModestLevel();
    var target = now < musicDuckUntil ? base * 0.3 : base;
    try { musicMaster.gain.setTargetAtTime(target, musicCtx.currentTime, 0.08); } catch (e) {}
  } catch (e) {}
}
/* --- tiny folk instruments (all synthesized, no samples) --- */
function musicPluck(freq, at, dur, vol, type) {
  try {
    if (!musicCtx || !musicBus || !(freq > 0)) { return; }
    var o = musicCtx.createOscillator();
    var g = musicCtx.createGain();
    o.connect(g); g.connect(musicBus);
    o.type = type || 'triangle';
    try { o.frequency.setValueAtTime(freq, at); } catch (e) {}
    var v = typeof vol === 'number' ? vol : 0.2;
    try {
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), at + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0002, at + dur);
    } catch (e) {}
    try { o.start(at); o.stop(at + dur + 0.05); } catch (e) {}
  } catch (e) {}
}
function musicBass(freq, at, dur, vol) {
  try {
    if (!musicCtx || !musicBus || !(freq > 0)) { return; }
    var o = musicCtx.createOscillator();
    var g = musicCtx.createGain();
    o.connect(g); g.connect(musicBus);
    o.type = 'sine';
    try { o.frequency.setValueAtTime(freq, at); } catch (e) {}
    var v = typeof vol === 'number' ? vol : 0.16;
    try {
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), at + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0002, at + dur);
    } catch (e) {}
    try { o.start(at); o.stop(at + dur + 0.05); } catch (e) {}
  } catch (e) {}
}
function musicShaker(at, vol) {
  try {
    if (!musicCtx || !musicBus) { return; }
    var len = Math.floor(musicCtx.sampleRate * 0.06);
    var buf = musicCtx.createBuffer(1, Math.max(1, len), musicCtx.sampleRate);
    var d = buf.getChannelData(0);
    var i;
    for (i = 0; i < d.length; i++) { d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); }
    var src = musicCtx.createBufferSource();
    src.buffer = buf;
    var f = musicCtx.createBiquadFilter();
    f.type = 'highpass'; try { f.frequency.setValueAtTime(6000, at); } catch (e) {}
    var g = musicCtx.createGain();
    var v = typeof vol === 'number' ? vol : 0.05;
    try { g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.0002, at + 0.07); } catch (e) {}
    src.connect(f); f.connect(g); g.connect(musicBus);
    try { src.start(at); } catch (e) {}
  } catch (e) {}
}
function musicSfxTone(freq, at, dur, vol, type, slideTo) {
  try {
    if (!musicCtx || !musicSfxBus || !(freq > 0)) { return; }
    var o = musicCtx.createOscillator();
    var g = musicCtx.createGain();
    o.connect(g); g.connect(musicSfxBus);
    o.type = type || 'sine';
    try { o.frequency.setValueAtTime(freq, at); } catch (e) {}
    if (slideTo && slideTo > 0) {
      try { o.frequency.exponentialRampToValueAtTime(slideTo, at + dur); } catch (e) {}
    }
    var v = typeof vol === 'number' ? vol : 0.18;
    try {
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0002, at + dur);
    } catch (e) {}
    try { o.start(at); o.stop(at + dur + 0.05); } catch (e) {}
  } catch (e) {}
}
/* ---------------- folk songbook (Hz) ---------------- */
var MUSIC_LEAD = [
  523.25, 587.33, 659.25, 587.33, 523.25, 440.00, 392.00, 440.00,
  523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 0,
  440.00, 523.25, 587.33, 523.25, 440.00, 392.00, 329.63, 392.00,
  440.00, 392.00, 329.63, 392.00, 523.25, 440.00, 392.00, 0
];
var MUSIC_CHORDS = [
  [261.63, 329.63, 392.00],
  [196.00, 246.94, 293.66],
  [220.00, 261.63, 329.63],
  [174.61, 220.00, 261.63]
];
var MUSIC_CHORD_NAMES = ['C', 'G', 'Am', 'F'];
var MUSIC_BASSLINE = [130.81, 98.00, 110.00, 87.31];
var MUSIC_STEP_DUR = 0.26;
var MUSIC_BAR_STEPS = 8;
/* Puzzle layer brightens as fragments land correctly: 0..1 progress. */
function musicPuzzleProgress() {
  try {
    var g = musicGame();
    if (!g || g.mode !== 'puzzle' || !g.activeStage) { return 0; }
    var frags = g.activeStage.fragments || [];
    if (!frags.length) { return 0; }
    var place = g.placements || {};
    var good = 0, i;
    for (i = 0; i < frags.length; i++) {
      try { if (place[i] !== undefined && place[i] === frags[i].bin) { good++; } } catch (e) {}
    }
    return Math.max(0, Math.min(1, good / frags.length));
  } catch (e) { return 0; }
}
function musicCurrentScene() {
  try {
    var g = musicGame();
    if (!g) { return 'menu'; }
    var m = String(g.mode || 'start');
    if (m === 'puzzle') { return 'puzzle'; }
    if (m === 'victory') { return 'victory'; }
    return 'menu';
  } catch (e) { return 'menu'; }
}
function musicScheduleStep(step, at) {
  try {
    if (!musicCtx) { return; }
    var scene = 'menu';
    try { scene = musicCurrentScene(); } catch (e) {}
    var bar = Math.floor(step / MUSIC_BAR_STEPS) % MUSIC_CHORDS.length;
    var chord = MUSIC_CHORDS[bar];
    var bass = MUSIC_BASSLINE[bar % MUSIC_BASSLINE.length];
    var inBar = step % MUSIC_BAR_STEPS;
    var lead = 0;
    try { lead = musicActiveLead(step); } catch (e) { lead = MUSIC_LEAD[step % MUSIC_LEAD.length]; }
    if (scene === 'victory') {
      /* victory: slow warm pad on the tonic, no shaker. */
      if (inBar === 0 || inBar === 4) {
        var k;
        for (k = 0; k < chord.length; k++) {
          try { musicPluck(chord[k], at, 1.4, 0.10, 'sine'); } catch (e) {}
        }
      }
      if (lead && step % 2 === 0) {
        try { musicPluck(lead / 2, at, 0.5, 0.10, 'sine'); } catch (e) {}
      }
      return;
    }
    /* menu loop: bass on 1, chords on off-beats, lead throughout. */
    if (inBar === 0) { try { musicBass(bass, at, 0.9, 0.15); } catch (e) {} }
    if (inBar === 4) { try { musicBass(bass * 1.5, at, 0.6, 0.10); } catch (e) {} }
    if (inBar % 2 === 1) {
      var c;
      for (c = 0; c < chord.length; c++) {
        try { musicPluck(chord[c], at, 0.5, 0.055, 'triangle'); } catch (e) {}
      }
    }
    if (lead) { try { musicPluck(lead, at, 0.42, 0.11, 'triangle'); } catch (e) {} }
    if (step % 2 === 0) { try { musicShaker(at, scene === 'puzzle' ? 0.045 : 0.028); } catch (e) {} }
    if (scene === 'puzzle') {
      /* puzzle layer: high-string doubling, density follows progress. */
      var prog = 0;
      try { prog = musicPuzzleProgress(); } catch (e) { prog = 0; }
      if (lead && prog > 0) {
        var gate = 0.25 + prog * 0.75;
        var on = false;
        try { on = ((step * 37 + Math.floor(prog * 100)) % 100) / 100 < gate; } catch (e) { on = true; }
        if (on) {
          try { musicPluck(lead * 2, at, 0.3, 0.03 + prog * 0.075, 'sine'); } catch (e) {}
        }
      }
      if (prog >= 1 && inBar === 6) {
        try { musicPluck(chord[2] * 2, at, 0.4, 0.06, 'sine'); } catch (e) {}
      }
    }
  } catch (e) {}
}
function musicTick() {
  try {
    if (!musicStarted) { return; }
    if (!musicCtx) { try { musicEnsureCtx(); } catch (e) {} if (!musicCtx) { return; } }
    var on = true;
    try { on = !!musicSettings.musicOn; } catch (e) {}
    try { musicApplyDuck(); } catch (e) {}
    if (!on) { return; }
    if (typeof document.hidden !== 'undefined' && document.hidden) { return; }
    var at = 0;
    try { at = musicCtx.currentTime + 0.06; } catch (e) { return; }
    try { musicScheduleStep(musicStep, at); } catch (e) {}
    musicStep = (musicStep + 1) % (MUSIC_LEAD.length * 4);
  } catch (e) {}
}
function musicStartScheduler() {
  try {
    if (musicSchedTimer) { return; }
    var ms = Math.max(60, Math.floor(MUSIC_STEP_DUR * 1000));
    try {
      musicSchedTimer = setInterval(function () { try { musicTick(); } catch (e) {} }, ms);
    } catch (e) { musicSchedTimer = null; }
  } catch (e) {}
}
/* ---------------- one-shot SFX: chime / thud / fanfare ---------------- */
function musicNowPlus(sec) {
  try { if (musicCtx) { return musicCtx.currentTime + sec; } } catch (e) {}
  return 0;
}
function musicChimeCorrect() {
  try {
    if (!musicStarted) { return; }
    try { musicEnsureCtx(); } catch (e) {}
    if (!musicCtx) { return; }
    if (!musicSettings.musicOn) { return; }
    var t = musicNowPlus(0.02);
    try { musicSfxTone(659.25, t, 0.22, 0.16, 'sine', null); } catch (e) {}
    try { musicSfxTone(987.77, t + 0.09, 0.34, 0.14, 'sine', null); } catch (e) {}
    try { musicSfxTone(1318.5, t + 0.18, 0.42, 0.07, 'triangle', null); } catch (e) {}
    try { musicRun.chimes += 1; musicSaveRun(); } catch (e) {}
    if (musicVoyage && musicVoyage.active) {
      try { musicVoyage.chimesThisRun += 1; } catch (e) {}
    }
    try { musicDuck(650); } catch (e) {}
  } catch (e) {}
}
function musicThudWrong() {
  try {
    if (!musicStarted) { return; }
    try { musicEnsureCtx(); } catch (e) {}
    if (!musicCtx) { return; }
    if (!musicSettings.musicOn) { return; }
    var t = musicNowPlus(0.02);
    try { musicSfxTone(110.0, t, 0.28, 0.20, 'sine', 65.0); } catch (e) {}
    try { musicSfxTone(220.0, t, 0.12, 0.06, 'triangle', 180.0); } catch (e) {}
    try { musicRun.thuds += 1; musicSaveRun(); } catch (e) {}
    if (musicVoyage && musicVoyage.active) {
      try { musicVoyage.thudsThisRun += 1; } catch (e) {}
    }
    try { musicDuck(850); } catch (e) {}
  } catch (e) {}
}
function musicFanfareVoyage() {
  try {
    if (!musicStarted) { return; }
    try { musicEnsureCtx(); } catch (e) {}
    if (!musicCtx) { return; }
    if (!musicSettings.musicOn) { return; }
    var t = musicNowPlus(0.03);
    var seq = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    var i;
    for (i = 0; i < seq.length; i++) {
      try { musicSfxTone(seq[i], t + i * 0.13, 0.4, 0.15, 'triangle', null); } catch (e) {}
      try { musicSfxTone(seq[i] / 2, t + i * 0.13, 0.4, 0.08, 'sine', null); } catch (e) {}
    }
    try { musicSfxTone(2093.0, t + seq.length * 0.13, 0.9, 0.05, 'sine', null); } catch (e) {}
    try { musicRun.fanfares += 1; musicSaveRun(); } catch (e) {}
    try { musicDuck(1500); } catch (e) {}
  } catch (e) {}
}
/* ---------------- voyage/puzzle hooks via 400ms DOM poll ---------------- */
var musicPrev = null;
function musicSnapshot() {
  try {
    var g = musicGame();
    var place = null;
    try { place = g ? g.placements : null; } catch (e) { place = null; }
    var sel = null;
    try { sel = g ? g.selectedFragment : null; } catch (e) { sel = null; }
    var stageId = '';
    try { stageId = g && g.activeStage ? String(g.activeStage.id || '') : ''; } catch (e) {}
    return {
      score: g ? (Number(g.score) || 0) : 0,
      stage: g ? (Number(g.currentStage) || 0) : 0,
      done: musicCompletedCount(),
      mode: g ? String(g.mode || '') : '',
      feedback: musicReadFeedback(),
      victory: musicVictoryVisible(),
      placements: place,
      selected: sel,
      stageId: stageId
    };
  } catch (e) { return null; }
}
function musicOnVoyageStart() {
  try {
    musicVoyage = musicFreshVoyage();
    if (!musicVoyage) { return; }
    try { musicRun.voyages += 1; musicSaveRun(); } catch (e) {}
    try { musicRemoveReport(); } catch (e) {}
    try { musicClearHint(); } catch (e) {}
    try { refreshMusicBar(); } catch (e) {}
  } catch (e) {}
}
function musicOnPuzzleOpened() {
  try { musicClearHint(); } catch (e) {}
}
function musicOnCorrectSubmit() {
  try { musicChimeCorrect(); } catch (e) {}
}
function musicOnWrongSubmit() {
  try { musicThudWrong(); } catch (e) {}
}
function musicOnVictory() {
  try {
    if (!musicVoyage || !musicVoyage.active || musicVoyage.reported) {
      try {
        if (musicVoyage && musicVoyage.active && !musicVoyage.fanfared) {
          musicVoyage.fanfared = true;
          musicFanfareVoyage();
        }
      } catch (e) {}
      return;
    }
    musicVoyage.reported = true;
    musicVoyage.fanfared = true;
    try { musicFanfareVoyage(); } catch (e) {}
    try { musicAppendReport(); } catch (e) {}
  } catch (e) {}
}
function musicPoll() {
  try {
    var cur = musicSnapshot();
    if (!cur) { return; }
    if (!musicPrev) {
      musicPrev = cur;
      if (cur.score === 0 && !musicVoyage) { try { musicOnVoyageStart(); } catch (e) {} musicPrev = musicSnapshot() || cur; }
      return;
    }
    var started = false;
    try {
      if (cur.mode === 'map' && cur.score === 0 && cur.done === 0 &&
          (musicPrev.score !== 0 || musicPrev.done !== 0 || musicPrev.mode === 'victory' || !musicVoyage || !musicVoyage.active)) {
        started = true;
      }
    } catch (e) {}
    if (started) {
      try { musicOnVoyageStart(); } catch (e) {}
      musicPrev = musicSnapshot() || cur;
      return;
    }
    if (cur.mode === 'puzzle' && musicPrev.mode !== 'puzzle') {
      try { musicOnPuzzleOpened(); } catch (e) {}
    }
    var wasOk = false, isOk = false;
    try {
      wasOk = musicPrev.feedback.indexOf('Course confirmed') !== -1;
      isOk = cur.feedback.indexOf('Course confirmed') !== -1;
    } catch (e) {}
    if (isOk && !wasOk) { try { musicOnCorrectSubmit(); } catch (e) {} }
    var wasBad = false, isBad = false;
    try {
      wasBad = musicPrev.feedback.indexOf('Move the marked fragments') !== -1;
      isBad = cur.feedback.indexOf('Move the marked fragments') !== -1;
    } catch (e) {}
    if (isBad && !wasBad) { try { musicOnWrongSubmit(); } catch (e) {} }
    if (cur.victory && (!musicVoyage || !musicVoyage.reported)) {
      try { musicOnVictory(); } catch (e) {}
    }
    musicPrev = cur;
  } catch (e) {}
}
/* ---------------- Cartographer's Instinct: 3/voyage, DOM/CSS outline only ---------------- */
var musicHintTimer = null;
var MUSIC_HINT_OUTLINE = '3px solid #fbbf24';
var MUSIC_HINT_SOFT = '2px dashed #67e8f9';
function musicClearHint() {
  try {
    if (musicHintTimer) {
      try { clearTimeout(musicHintTimer); } catch (e) {}
      musicHintTimer = null;
    }
    var pool = null, zone = null;
    try { pool = document.getElementById('fragmentsPool'); } catch (e) { pool = null; }
    try { zone = document.getElementById('binsZone'); } catch (e) { zone = null; }
    var nodes = [], i;
    try { if (pool) { nodes = nodes.concat(Array.prototype.slice.call(pool.querySelectorAll('.fragment'))); } } catch (e) {}
    try { if (zone) { nodes = nodes.concat(Array.prototype.slice.call(zone.querySelectorAll('.bin'))); } } catch (e) {}
    for (i = 0; i < nodes.length; i++) {
      try {
        if (nodes[i] && nodes[i].classList && nodes[i].classList.contains('music-instinct-hint')) {
          nodes[i].classList.remove('music-instinct-hint');
          nodes[i].style.outline = '';
          nodes[i].style.outlineOffset = '';
        }
      } catch (e) {}
    }
  } catch (e) {}
}
function musicFindInstinctTarget() {
  try {
    var g = musicGame();
    if (!g || g.mode !== 'puzzle' || !g.activeStage) { return null; }
    var frags = g.activeStage.fragments || [];
    if (!frags.length) { return null; }
    var placements = g.placements || {};
    var sel = null;
    try { sel = g.selectedFragment; } catch (e) { sel = null; }
    function isUnresolved(idx) {
      try { return placements[idx] === undefined || placements[idx] !== frags[idx].bin; } catch (e) { return true; }
    }
    var idx = -1;
    try {
      if (typeof sel === 'number' && frags[sel] && isUnresolved(sel)) { idx = sel; }
    } catch (e) { idx = -1; }
    var i;
    if (idx < 0) {
      for (i = 0; i < frags.length; i++) {
        try { if (isUnresolved(i)) { idx = i; break; } } catch (e) {}
      }
    }
    if (idx < 0) { return null; }
    var binId = '';
    try { binId = String(frags[idx].bin); } catch (e) { return null; }
    var binTitle = binId;
    try {
      var bins = g.activeStage.bins || [];
      for (i = 0; i < bins.length; i++) {
        if (bins[i] && bins[i].id === frags[idx].bin) { binTitle = String(bins[i].title || binId); break; }
      }
    } catch (e) {}
    var label = '';
    try { label = String(frags[idx].label || ('fragment ' + idx)); } catch (e) {}
    var emoji = '';
    try { emoji = String(frags[idx].emoji || ''); } catch (e) {}
    return { idx: idx, binId: binId, binTitle: binTitle, label: label, emoji: emoji };
  } catch (e) { return null; }
}
function musicFlashInstinct(t) {
  try {
    if (!t) { return; }
    try { musicClearHint(); } catch (e) {}
    var pool = null, zone = null;
    try { pool = document.getElementById('fragmentsPool'); } catch (e) { pool = null; }
    try { zone = document.getElementById('binsZone'); } catch (e) { zone = null; }
    if (!pool || !zone) { return; }
    var fragNode = null, binNode = null;
    try { fragNode = pool.querySelector('.fragment[data-frag="' + t.idx + '"]'); } catch (e) { fragNode = null; }
    try { binNode = zone.querySelector('.bin[data-bin="' + t.binId + '"]'); } catch (e) { binNode = null; }
    if (!fragNode) {
      try { fragNode = zone.querySelector('.fragment[data-placed="' + t.idx + '"]'); } catch (e) { fragNode = null; }
    }
    if (fragNode) {
      try {
        fragNode.classList.add('music-instinct-hint');
        fragNode.style.outline = MUSIC_HINT_SOFT;
        fragNode.style.outlineOffset = '2px';
      } catch (e) {}
    }
    if (binNode) {
      (function (n) {
        try {
          n.classList.add('music-instinct-hint');
          n.style.outline = MUSIC_HINT_OUTLINE;
          n.style.outlineOffset = '3px';
          try {
            if (typeof n.scrollIntoView === 'function') {
              n.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            }
          } catch (e) {}
        } catch (e) {}
      })(binNode);
    }
    try {
      musicHintTimer = setTimeout(function () { try { musicClearHint(); } catch (e) {} }, 4000);
    } catch (e) { musicHintTimer = null; }
  } catch (e) {}
}
function musicInstinctChargesLeft() {
  try {
    if (musicVoyage && musicVoyage.active && typeof musicVoyage.instinctCharges === 'number') {
      return musicVoyage.instinctCharges;
    }
  } catch (e) {}
  return 0;
}
function musicToast(title, sub) {
  try {
    if (typeof document.hidden !== 'undefined' && document.hidden) { return; }
    var box = null;
    try { box = document.getElementById('musicToastBox'); } catch (e) { box = null; }
    if (!box) {
      try {
        box = document.createElement('div');
        box.id = 'musicToastBox';
        musicSt(box, 'position:fixed;top:52px;right:12px;z-index:5001;display:flex;flex-direction:column;gap:8px;pointer-events:none;max-width:300px;');
        document.body.appendChild(box);
      } catch (e) { return; }
    }
    var d = null;
    try {
      d = document.createElement('div');
      musicSt(d, 'background:#0a1830;color:#fff;border:1px solid #fbbf24;border-radius:10px;padding:9px 12px;font:13px system-ui;');
      var t = document.createElement('div');
      t.textContent = String(title);
      musicSt(t, 'font-weight:800;margin-bottom:2px;');
      d.appendChild(t);
      if (sub) {
        var s = document.createElement('div');
        s.textContent = String(sub);
        musicSt(s, 'opacity:.85;font-size:12px;');
        d.appendChild(s);
      }
      box.appendChild(d);
      while (box.children.length > 3) { try { box.removeChild(box.firstChild); } catch (e) { break; } }
      setTimeout(function () { try { if (d.parentNode) { d.parentNode.removeChild(d); } } catch (e) {} }, 4200);
    } catch (e) {}
  } catch (e) {}
}
function useMusicInstinct() {
  try {
    var g = musicGame();
    if (!g || g.mode !== 'puzzle') {
      try { musicToast('🧭 Instinct', 'Open a port puzzle first.'); } catch (e) {}
      return;
    }
    if (!musicVoyage || !musicVoyage.active) {
      try { musicOnVoyageStart(); } catch (e) {}
    }
    if (!musicVoyage || musicVoyage.instinctCharges <= 0) {
      try { musicToast('🧭 Instinct empty', 'No charges left this voyage.'); } catch (e) {}
      return;
    }
    var t = null;
    try { t = musicFindInstinctTarget(); } catch (e) { t = null; }
    if (!t) {
      try { musicToast('🧭 Instinct', 'Every fragment already rests true.'); } catch (e) {}
      return;
    }
    musicVoyage.instinctCharges -= 1;
    try { musicRun.instinctUses += 1; musicSaveRun(); } catch (e) {}
    try { musicFlashInstinct(t); } catch (e) {}
    try { musicToast('🧭 Instinct (' + musicVoyage.instinctCharges + ' left)', t.emoji + ' ' + t.label + ' → ' + t.binTitle); } catch (e) {}
    try {
      if (musicCtx && musicSettings.musicOn) {
        var at = musicNowPlus(0.02);
        musicSfxTone(880.0, at, 0.25, 0.10, 'sine', null);
        musicSfxTone(1174.66, at + 0.1, 0.3, 0.08, 'sine', null);
      }
    } catch (e) {}
    try { refreshMusicBar(); } catch (e) {}
  } catch (e) {}
}
/* ---------------- music toggle + voyage bar UI ---------------- */
var musicDlcBar = null;
var MUSIC_BTN = 'background:#0a1830;color:#fff;border:1px solid #fbbf24;border-radius:9px;padding:8px 11px;font-weight:700;cursor:pointer;';
function toggleMusicOn() {
  try {
    musicSettings.musicOn = !musicSettings.musicOn;
    try { musicSaveSettings(); } catch (e) {}
    if (musicSettings.musicOn) {
      try { musicEnsureCtx(); } catch (e) {}
      try { musicStarted = true; musicStartScheduler(); } catch (e) {}
    }
    try { refreshMusicBar(); } catch (e) {}
    try {
      musicToast(musicSettings.musicOn ? '🎵 Music on' : '🎵 Music off',
        musicSettings.musicOn ? 'Frontier-folk bed fades back in.' : 'SFX rest; toggle again to resume.');
    } catch (e) {}
  } catch (e) {}
}
function musicCycleVolume() {
  try {
    var v = Number(musicSettings.volume);
    if (!(v > 0)) { v = 0.5; }
    v = v >= 1 ? 0.25 : (v >= 0.5 ? 1 : 0.5);
    musicSettings.volume = v;
    try { musicSaveSettings(); } catch (e) {}
    try {
      if (musicCtx && musicMaster) {
        musicMaster.gain.setTargetAtTime(musicModestLevel(), musicCtx.currentTime, 0.05);
      }
    } catch (e) {}
    try { refreshMusicBar(); } catch (e) {}
  } catch (e) {}
}
function ensureMusicBar() {
  try {
    if (musicDlcBar && musicDlcBar.parentNode) { return musicDlcBar; }
    var bar = document.createElement('div');
    bar.id = 'musicDlcBar';
    musicSt(bar, 'position:fixed;right:12px;bottom:12px;z-index:4001;display:flex;gap:8px;');
    var tg = document.createElement('button');
    tg.id = 'musicToggleBtn';
    tg.textContent = '🎵 Music: On';
    tg.title = 'Toggle adaptive music (M)';
    musicSt(tg, MUSIC_BTN);
    try {
      tg.addEventListener('click', function () { try { toggleMusicOn(); } catch (e) {} });
    } catch (e) {}
    var vol = document.createElement('button');
    vol.id = 'musicVolBtn';
    vol.textContent = '🔉 Vol';
    vol.title = 'Cycle music volume (modest steps)';
    musicSt(vol, MUSIC_BTN);
    try {
      vol.addEventListener('click', function () { try { musicCycleVolume(); } catch (e) {} });
    } catch (e) {}
    var inst = document.createElement('button');
    inst.id = 'musicInstinctBtn';
    inst.textContent = '🧭 Instinct (3)';
    inst.title = 'Cartographer\'s Instinct: reveal a bin (I)';
    musicSt(inst, MUSIC_BTN);
    try {
      inst.addEventListener('click', function () { try { useMusicInstinct(); } catch (e) {} });
    } catch (e) {}
    bar.appendChild(tg); bar.appendChild(vol); bar.appendChild(inst);
    try { document.body.appendChild(bar); } catch (e) { return null; }
    musicDlcBar = bar;
    return bar;
  } catch (e) { return null; }
}
function refreshMusicBar() {
  try {
    var b = ensureMusicBar();
    if (!b) { return; }
    var tg = null, inst = null;
    try { tg = document.getElementById('musicToggleBtn'); } catch (e) { tg = null; }
    try { inst = document.getElementById('musicInstinctBtn'); } catch (e) { inst = null; }
    if (tg) {
      try { tg.textContent = musicSettings.musicOn ? '🎵 Music: On' : '🎵 Music: Off'; } catch (e) {}
    }
    if (inst) {
      try { inst.textContent = '🧭 Instinct (' + musicInstinctChargesLeft() + ')'; } catch (e) {}
    }
  } catch (e) {}
}
/* ---------------- report line (music-report, v1 uses dlc-report) ---------------- */
function musicRemoveReport() {
  try {
    var old = document.querySelectorAll('.music-report'), i;
    for (i = 0; i < old.length; i++) {
      try { if (old[i].parentNode) { old[i].parentNode.removeChild(old[i]); } } catch (e) {}
    }
  } catch (e) {}
}
function musicAppendReport() {
  try {
    var host = document.getElementById('victoryScreen');
    if (!host) { return; }
    try { musicRemoveReport(); } catch (e) {}
    var g = musicGame(), score = 0;
    try { score = g ? (Number(g.score) || 0) : 0; } catch (e) {}
    var div = document.createElement('div');
    div.className = 'music-report';
    musicSt(div, 'margin-top:14px;padding:11px 14px;background:rgba(251,191,36,.08);border:1px solid #fbbf24;border-radius:11px;color:#e2e8f0;font:12.5px/1.6 system-ui,sans-serif;');
    var h = document.createElement('div');
    h.textContent = '🎻 Voyage Music (DLC-2)';
    musicSt(h, 'font-weight:800;color:#fff;margin-bottom:4px;');
    div.appendChild(h);
    function mrow(label, val) {
      try {
        var r = document.createElement('div');
        r.textContent = label + ': ' + String(val);
        div.appendChild(r);
      } catch (e) {}
    }
    try {
      mrow('Final score', score);
      mrow('Music', musicSettings.musicOn ? 'on (' + Math.round(Number(musicSettings.volume) * 100) + '% modest)' : 'off');
      mrow('Correct chimes', (musicVoyage ? musicVoyage.chimesThisRun : 0) + ' this voyage / ' + musicRun.chimes + ' total');
      mrow('Soft thuds', (musicVoyage ? musicVoyage.thudsThisRun : 0) + ' this voyage / ' + musicRun.thuds + ' total');
      mrow('Fanfares', musicRun.fanfares);
      mrow('Instinct used', musicRun.instinctUses + ' total (' + musicInstinctChargesLeft() + ' charges left)');
      mrow('Voyages (music)', musicRun.voyages);
    } catch (e) {}
    try { host.appendChild(div); } catch (e) {}
  } catch (e) {}
}
/* ---------------- second verse (alternates each full cycle) ---------------- */
var MUSIC_LEAD_B = [
  659.25, 783.99, 880.00, 783.99, 659.25, 587.33, 523.25, 587.33,
  659.25, 587.33, 523.25, 440.00, 392.00, 440.00, 523.25, 0,
  523.25, 587.33, 659.25, 587.33, 659.25, 783.99, 880.00, 783.99,
  659.25, 587.33, 523.25, 392.00, 440.00, 392.00, 329.63, 0
];
function musicActiveLead(step) {
  try {
    var cycle = MUSIC_LEAD.length * 4;
    var turn = Math.floor(step / cycle) % 2;
    if (turn === 0) { return MUSIC_LEAD[step % MUSIC_LEAD.length]; }
    return MUSIC_LEAD_B[step % MUSIC_LEAD_B.length];
  } catch (e) { return 0; }
}
/* ---------------- keyboard: M music, I instinct, V volume ---------------- */
function musicKeyHandler(e) {
  try {
    if (!e) { return; }
    var tag = '';
    try { tag = (e.target && e.target.tagName) || ''; } catch (x) { tag = ''; }
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') { return; }
    var key = '';
    try { key = String(e.key || ''); } catch (x) { key = ''; }
    if (key === 'm' || key === 'M') { try { toggleMusicOn(); } catch (x) {} }
    else if (key === 'i' || key === 'I') { try { useMusicInstinct(); } catch (x) {} }
    else if (key === 'v' || key === 'V') { try { musicCycleVolume(); } catch (x) {} }
  } catch (e) {}
}
/* ---------------- boot (DOMContentLoaded-ready + 400ms poll, IIFE-safe) ---------------- */
var musicBooted = false;
function musicBoot() {
  try {
    if (musicBooted) { return; }
    musicBooted = true;
    if (!musicGame()) { return; }
    try { ensureMusicBar(); } catch (e) {}
    try { refreshMusicBar(); } catch (e) {}
    try { musicPrev = musicSnapshot(); } catch (e) {}
    try {
      setInterval(function () { try { musicPoll(); } catch (e) {} }, 400);
    } catch (e) {}
    try { window.__discoverAmericaMusic = window.__discoverAmericaMusic || {}; } catch (e) {}
    try {
      window.__discoverAmericaMusic.version = '2.0.0';
      window.__discoverAmericaMusic.ready = true;
      window.__discoverAmericaMusic.toggleMusic = function () { try { toggleMusicOn(); } catch (e) {} };
      window.__discoverAmericaMusic.useInstinct = function () { try { useMusicInstinct(); } catch (e) {} };
      window.__discoverAmericaMusic.chargesLeft = function () { try { return musicInstinctChargesLeft(); } catch (e) { return 0; } };
      window.__discoverAmericaMusic.scene = function () { try { return musicCurrentScene(); } catch (e) { return 'menu'; } };
      window.__discoverAmericaMusic.progress = function () { try { return musicPuzzleProgress(); } catch (e) { return 0; } };
    } catch (e) {}
  } catch (e) {}
}
try { window.addEventListener('pointerdown', musicGestureStart, { once: false }); }
catch (e) { try { document.addEventListener('pointerdown', musicGestureStart); } catch (x) {} }
try { window.addEventListener('keydown', musicGestureStart, { once: false }); }
catch (e) {}
try { document.addEventListener('keydown', musicKeyHandler); } catch (e) {}
try { document.addEventListener('visibilitychange', function () { try { musicApplyDuck(); } catch (e) {} }); } catch (e) {}
try {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { try { musicBoot(); } catch (e) {} });
  } else { musicBoot(); }
} catch (e) { try { musicBoot(); } catch (x) {} }
})();
