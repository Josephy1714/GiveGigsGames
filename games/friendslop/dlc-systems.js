/* FriendSlop DLC Systems: post-load upgrade. Loads after game.js. Never breaks
 * base game: guarded blocks, typeof-checked globals, call-through wrappers,
 * silent bail-out when hooks are missing. Storage: friendslop-dlc-*. */
(function () {
'use strict';
try {

/* helpers */
function $(id) {
  try {
    if (typeof document === 'undefined') return null;
    return document.getElementById(id);
  } catch (e) { return null; }
}
function frameEl() {
  try {
    var c = $('friendslop-4weird-gameCanvas');
    if (c && c.parentElement) return c.parentElement;
    if (typeof document === 'undefined') return null;
    return document.querySelector('.friendslop-4weird-game-frame') || document.body;
  } catch (e) { return null; }
}
function loadJSON(key, fallback) {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    var raw = localStorage.getItem(key);
    if (!raw) return fallback;
    var v = JSON.parse(raw);
    return (v && typeof v === 'object') ? v : fallback;
  } catch (e) { return fallback; }
}
function saveJSON(key, val) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) { /* storage optional */ }
}
function num(v, d) {
  try {
    var n = Number(v);
    return (isFinite(n) ? n : d);
  } catch (e) { return d; }
}
function getGame() {
  try {
    if (typeof window === 'undefined') return null;
    return window.game || null;
  } catch (e) { return null; }
}
function getProto() {
  try {
    if (typeof FriendSlop === 'function' && FriendSlop.prototype) return FriendSlop.prototype;
  } catch (e) { /* base not loaded */ }
  return null;
}
function stateOf(g, name) {
  try {
    if (typeof GAME_STATE !== 'undefined' && GAME_STATE && GAME_STATE[name]) return GAME_STATE[name];
  } catch (e) { /* fall through */ }
  var map = { START: 'start', PLAYING: 'playing', PAUSED: 'paused', GAME_OVER: 'game_over' };
  return map[name] || name;
}
function hookMethod(obj, name, makeWrapper) {
  try {
    if (!obj || typeof obj[name] !== 'function') return false;
    var flag = '__dlc_wrapped_' + name;
    if (obj[flag]) return true;
    var orig = obj[name];
    try {
      obj[name] = makeWrapper(orig);
    } catch (e) { return false; }
    try { obj[flag] = true; } catch (e) { /* marker optional */ }
    return true;
  } catch (e) { return false; }
}

/* stores */
var K_STATS = 'friendslop-dlc-stats';
var K_ACH = 'friendslop-dlc-achievements';
var K_SET = 'friendslop-dlc-settings';
var K_TUT = 'friendslop-dlc-tutorial-seen';

var DLC = {};
try { DLC.stats = loadJSON(K_STATS, null) || {}; } catch (e) { DLC.stats = {}; }
try { DLC.unlocked = loadJSON(K_ACH, null) || {}; } catch (e) { DLC.unlocked = {}; }
try { DLC.settings = loadJSON(K_SET, null) || {}; } catch (e) { DLC.settings = {}; }
if (typeof DLC.settings.daily !== 'boolean') { try { DLC.settings.daily = true; } catch (e) {} }
if (typeof DLC.settings.revive !== 'boolean') { try { DLC.settings.revive = true; } catch (e) {} }
if (typeof DLC.settings.reduceMotion !== 'boolean') { try { DLC.settings.reduceMotion = false; } catch (e) {} }
if (typeof DLC.settings.highContrast !== 'boolean') { try { DLC.settings.highContrast = false; } catch (e) {} }
function defStat(k, v) {
  try { if (typeof DLC.stats[k] !== 'number' || !isFinite(DLC.stats[k])) DLC.stats[k] = v; } catch (e) {}
}
try {
  defStat('runs', 0);
  defStat('best', 0);
  defStat('totalScore', 0);
  defStat('catches', 0);
  defStat('feeds', 0);
  defStat('yeets', 0);
  defStat('taps', 0);
  defStat('revives', 0);
  defStat('maxWave', 0);
  defStat('maxCombo', 0);
  defStat('shares', 0);
  defStat('dailyRuns', 0);
} catch (e) {}
function saveStats() { try { saveJSON(K_STATS, DLC.stats); } catch (e) {} }
function saveAch() { try { saveJSON(K_ACH, DLC.unlocked); } catch (e) {} }
function saveSettings() { try { saveJSON(K_SET, DLC.settings); } catch (e) {} }

DLC.run = {};
function resetRun() {
  try {
    DLC.run = {
      active: false, revived: false, maxCombo: 0, maxWave: 1,
      catches: 0, feeds: 0, yeets: 0, taps: 0, dailyMode: -1, unlocked: []
    };
  } catch (e) {}
}
try { resetRun(); } catch (e) {}

/* achievements (15) */
var ACH = [];
try {
  ACH = [
    { id: 'first-scoop', name: 'First Scoop', desc: 'Catch your first falling slop.' },
    { id: 'feeder', name: 'Friend Feeder', desc: 'Feed a friend (slop, tap, or throw).' },
    { id: 'combo-5', name: 'Tasty x5', desc: 'Reach a 5 combo.' },
    { id: 'combo-10', name: 'Tasty x10', desc: 'Reach a 10 combo.' },
    { id: 'combo-20', name: 'Slop Lord x20', desc: 'Reach a 20 combo.' },
    { id: 'wave-2', name: 'Warming Up', desc: 'Reach wave 2.' },
    { id: 'wave-4', name: 'Vibe Keeper', desc: 'Reach wave 4.' },
    { id: 'score-500', name: 'Snack Break', desc: 'Score 500 in one run.' },
    { id: 'score-1500', name: 'Full Course', desc: 'Score 1,500 in one run.' },
    { id: 'score-3000', name: 'Slop Banquet', desc: 'Score 3,000 in one run.' },
    { id: 'yeet-5', name: 'YEET Squad', desc: 'YEET 5 times in one run.' },
    { id: 'rhythm-3', name: 'Tap Rhythm', desc: 'Chain a tap streak of 3.' },
    { id: 'survivor-60', name: 'Vibe Survivor', desc: 'Survive 60 seconds in one run.' },
    { id: 'second-serving', name: 'Second Serving', desc: 'Revive once via Vibe Shield.' },
    { id: 'daily-taster', name: 'Daily Special', desc: 'Finish a run in Daily Challenge mode.' }
  ];
} catch (e) { ACH = []; }
/* toasts */
var toastBox = null;
function ensureToastBox() {
  try {
    if (toastBox && toastBox.isConnected) return toastBox;
    if (typeof document === 'undefined') return null;
    var f = frameEl();
    if (!f) return null;
    var box = document.createElement('div');
    box.id = 'friendslop-dlc-toasts';
    box.setAttribute('aria-live', 'polite');
    try {
      box.style.cssText = 'position:absolute;top:44px;left:50%;transform:translateX(-50%);' +
        'z-index:60;display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none;';
    } catch (e) {}
    try { f.appendChild(box); } catch (e) { return null; }
    toastBox = box;
    return box;
  } catch (e) { return null; }
}
function toast(msg, ms) {
  try {
    var box = ensureToastBox();
    if (!box) return;
    var d = document.createElement('div');
    try {
      d.style.cssText = 'background:rgba(10,16,32,.92);color:#ffe9a8;border:1px solid #f5c518;' +
        'border-radius:10px;padding:7px 12px;font:600 12px system-ui;max-width:88%;text-align:center;' +
        'box-shadow:0 4px 18px rgba(0,0,0,.5);';
    } catch (e) {}
    try { d.textContent = String(msg); } catch (e) { return; }
    try { box.appendChild(d); } catch (e) { return; }
    var life = num(ms, 2600);
    try {
      setTimeout(function () {
        try { if (d.parentNode) d.parentNode.removeChild(d); } catch (e) {}
      }, life);
    } catch (e) {}
  } catch (e) {}
}
function achName(id) {
  try {
    for (var i = 0; i < ACH.length; i++) {
      if (ACH[i] && ACH[i].id === id) return ACH[i].name;
    }
  } catch (e) {}
  return id;
}
function unlock(id) {
  try {
    var known = false;
    try {
      for (var i = 0; i < ACH.length; i++) {
        if (ACH[i] && ACH[i].id === id) { known = true; break; }
      }
    } catch (e) {}
    if (!known) return false;
    if (DLC.unlocked[id]) return false;
    DLC.unlocked[id] = 1;
    try { saveAch(); } catch (e) {}
    try {
      DLC.run.unlocked = DLC.run.unlocked || [];
      DLC.run.unlocked.push(id);
    } catch (e) {}
    try { toast('🏆 ' + achName(id) + ' unlocked!'); } catch (e) {}
    return true;
  } catch (e) { return false; }
}

/* daily challenge */
function dayOfYear(d) {
  try {
    var t = (d instanceof Date) ? d : new Date();
    var start = new Date(t.getFullYear(), 0, 0);
    var diff = t - start;
    return Math.floor(diff / 86400000);
  } catch (e) { return 1; }
}
var DAILY_MODES = [];
try {
  DAILY_MODES = [
    { key: 'feast', label: 'Slop Feast (+100, vibe 100)' },
    { key: 'cringe', label: 'Cringe Storm (vibe 60, +25% gains)' },
    { key: 'marathon', label: 'Marathon (wave 3 start, vibe 80)' }
  ];
} catch (e) { DAILY_MODES = []; }
function dailyMode(now) {
  try {
    var doy = dayOfYear(now);
    if (!DAILY_MODES.length) return { idx: -1, key: 'off', label: 'off' };
    var idx = ((doy % DAILY_MODES.length) + DAILY_MODES.length) % DAILY_MODES.length;
    return { idx: idx, key: DAILY_MODES[idx].key, label: DAILY_MODES[idx].label };
  } catch (e) { return { idx: -1, key: 'off', label: 'off' }; }
}
function applyDaily(g) {
  try {
    if (!g) return;
    DLC.run.dailyMode = -1;
    if (!DLC.settings.daily) return;
    var m = dailyMode(new Date());
    DLC.run.dailyMode = m.idx;
    if (m.key === 'feast') {
      try { g.score = num(g.score, 0) + 100; } catch (e) {}
      try { g.vibeMeter = 100; } catch (e) {}
    } else if (m.key === 'cringe') {
      try { g.vibeMeter = 60; } catch (e) {}
    } else if (m.key === 'marathon') {
      try { g.time = 600; } catch (e) {}
      try { g.wave = 3; } catch (e) {}
      try { g.vibeMeter = 80; } catch (e) {}
    }
    try { DLC.stats.dailyRuns = num(DLC.stats.dailyRuns, 0) + 1; saveStats(); } catch (e) {}
    try { toast('📅 Daily: ' + m.label); } catch (e) {}
  } catch (e) {}
}
/* run lifecycle */
function hideOverlay(id) {
  try {
    var el = $(id);
    if (el && el.classList) el.classList.add('hidden');
  } catch (e) {}
}
function onRunStart(g) {
  try {
    resetRun();
    try { DLC.run.active = true; } catch (e) {}
    try { DLC.stats.runs = num(DLC.stats.runs, 0) + 1; saveStats(); } catch (e) {}
    try { applyDaily(g); } catch (e) {}
    try { clearReport(); } catch (e) {}
    try { maybeTutorial(); } catch (e) {}
  } catch (e) {}
}
function onRunEnd(g) {
  try {
    if (!g) return;
    var sc = 0;
    try { sc = Math.floor(num(g.score, 0)); } catch (e) {}
    try {
      DLC.stats.totalScore = num(DLC.stats.totalScore, 0) + sc;
      if (sc > num(DLC.stats.best, 0)) DLC.stats.best = sc;
      if (num(g.wave, 1) > num(DLC.stats.maxWave, 0)) DLC.stats.maxWave = Math.floor(num(g.wave, 1));
      if (num(DLC.run.maxCombo, 0) > num(DLC.stats.maxCombo, 0)) {
        DLC.stats.maxCombo = Math.floor(num(DLC.run.maxCombo, 0));
      }
      saveStats();
    } catch (e) {}
    try {
      if (DLC.run.dailyMode >= 0) unlock('daily-taster');
    } catch (e) {}
    try { appendReport(g); } catch (e) {}
  } catch (e) {}
}

/* hooks (call through) */
function installHooks() {
  try {
    var p = getProto();
    if (!p) return false;

    try {
      hookMethod(p, 'start', function (orig) {
        return function (coop) {
          var r;
          try { r = orig.apply(this, arguments); } catch (e) { r = undefined; }
          try { onRunStart(this); } catch (e) {}
          return r;
        };
      });
    } catch (e) {}

    try {
      hookMethod(p, 'restart', function (orig) {
        return function () {
          var r;
          try { r = orig.apply(this, arguments); } catch (e) { r = undefined; }
          try { onRunStart(this); } catch (e) {}
          return r;
        };
      });
    } catch (e) {}

    /* new mechanic: Second Serving (once-per-run vibe revive) */
    try {
      hookMethod(p, 'gameOver', function (orig) {
        return function () {
          var g = null;
          try { g = this; } catch (e) {}
          var canRevive = false;
          try {
            canRevive = !!DLC.settings.revive && !!DLC.run.active &&
              !DLC.run.revived && !!g;
          } catch (e) { canRevive = false; }
          if (canRevive) {
            try { DLC.run.revived = true; } catch (e) {}
            try {
              DLC.stats.revives = num(DLC.stats.revives, 0) + 1;
              saveStats();
            } catch (e) {}
            try { g.vibeMeter = 50; } catch (e) {}
            try { g.combo = 0; } catch (e) {}
            try { g.state = stateOf(g, 'PLAYING'); } catch (e) {}
            try {
              if (g.hazards && typeof g.hazards.length === 'number') g.hazards.length = 0;
            } catch (e) {}
            try { hideOverlay('friendslop-4weird-game-over-screen'); } catch (e) {}
            try { unlock('second-serving'); } catch (e) {}
            try { toast('💖 Second Serving! Vibe 50 (once/run).', 3200); } catch (e) {}
            return;
          }
          var r;
          try { r = orig.apply(this, arguments); } catch (e) { r = undefined; }
          try { onRunEnd(this); } catch (e) {}
          return r;
        };
      });
    } catch (e) {}

    /* hidden-tab render pause */
    try {
      hookMethod(p, 'draw', function (orig) {
        return function () {
          try {
            if (typeof document !== 'undefined' && document.hidden) return;
          } catch (e) {}
          try { return orig.apply(this, arguments); } catch (e) { return undefined; }
        };
      });
    } catch (e) {}

    /* event counters + reduce-motion (suppress particles) */
    try {
      hookMethod(p, 'createParticles', function (orig) {
        return function (x, y, emoji) {
          try {
            if (emoji === '✨') {
              DLC.run.catches = num(DLC.run.catches, 0) + 1;
              DLC.stats.catches = num(DLC.stats.catches, 0) + 1;
              saveStats();
              try { unlock('first-scoop'); } catch (e) {}
            } else if (emoji === '🎉') {
              DLC.run.feeds = num(DLC.run.feeds, 0) + 1;
              DLC.stats.feeds = num(DLC.stats.feeds, 0) + 1;
              saveStats();
              try { unlock('feeder'); } catch (e) {}
            }
          } catch (e) {}
          try {
            if (DLC.settings.reduceMotion) return;
          } catch (e) {}
          try { return orig.apply(this, arguments); } catch (e) { return undefined; }
        };
      });
    } catch (e) {}

    try {
      hookMethod(p, 'pressYeet', function (orig) {
        return function () {
          var r;
          try { r = orig.apply(this, arguments); } catch (e) { r = undefined; }
          try {
            DLC.run.yeets = num(DLC.run.yeets, 0) + 1;
            DLC.stats.yeets = num(DLC.stats.yeets, 0) + 1;
            saveStats();
            if (num(DLC.run.yeets, 0) >= 5) unlock('yeet-5');
          } catch (e) {}
          return r;
        };
      });
    } catch (e) {}

    try {
      hookMethod(p, 'registerTapRhythm', function (orig) {
        return function () {
          var r;
          try { r = orig.apply(this, arguments); } catch (e) { r = undefined; }
          try {
            DLC.run.taps = num(DLC.run.taps, 0) + 1;
            DLC.stats.taps = num(DLC.stats.taps, 0) + 1;
            saveStats();
            var streak = 0;
            try { streak = this ? num(this.tapStreak, 0) : 0; } catch (e) {}
            if (streak >= 3) unlock('rhythm-3');
          } catch (e) {}
          return r;
        };
      });
    } catch (e) {}

    try {
      hookMethod(p, 'shareScore', function (orig) {
        return function () {
          var r;
          try { r = orig.apply(this, arguments); } catch (e) { r = undefined; }
          try {
            DLC.stats.shares = num(DLC.stats.shares, 0) + 1;
            saveStats();
          } catch (e) {}
          return r;
        };
      });
    } catch (e) {}
    return true;
  } catch (e) { return false; }
}
/* polling (400ms) */
var lastSeen = {};
try {
  lastSeen = { state: null, score: 0, combo: 0, wave: 1, vibe: 100, time: 0 };
} catch (e) {}
function checkThresholds(g) {
  try {
    if (!g) return;
    var score = 0, combo = 0, wave = 1, time = 0;
    try { score = Math.floor(num(g.score, 0)); } catch (e) {}
    try { combo = Math.floor(num(g.combo, 0)); } catch (e) {}
    try { wave = Math.floor(num(g.wave, 1)); } catch (e) {}
    try { time = Math.floor(num(g.time, 0)); } catch (e) {}
    try {
      if (combo > num(DLC.run.maxCombo, 0)) DLC.run.maxCombo = combo;
      if (wave > num(DLC.run.maxWave, 1)) DLC.run.maxWave = wave;
    } catch (e) {}
    try {
      if (combo >= 5) unlock('combo-5');
      if (combo >= 10) unlock('combo-10');
      if (combo >= 20) unlock('combo-20');
      if (wave >= 2) unlock('wave-2');
      if (wave >= 4) unlock('wave-4');
      if (score >= 500) unlock('score-500');
      if (score >= 1500) unlock('score-1500');
      if (score >= 3000) unlock('score-3000');
      if (time >= 3600) unlock('survivor-60');
    } catch (e) {}
    /* cringe-storm: +25% on detected score gains */
    try {
      if (DLC.run.dailyMode === 1 && DLC.settings.daily && score > num(lastSeen.score, 0)) {
        var gain = score - num(lastSeen.score, 0);
        var bonus = Math.floor(gain * 0.25);
        if (bonus >= 1) {
          try { g.score = num(g.score, 0) + bonus; } catch (e) {}
          score += bonus;
        }
      }
    } catch (e) {}
    try {
      lastSeen.score = score; lastSeen.combo = combo;
      lastSeen.wave = wave; lastSeen.time = time;
    } catch (e) {}
  } catch (e) {}
}
function pollOnce() {
  try {
    var g = getGame();
    if (!g) return;
    var st = null;
    try { st = g.state; } catch (e) { return; }
    var prev = null;
    try { prev = lastSeen.state; } catch (e) {}
    /* backup run-start detection (wrappers are primary) */
    try {
      if (st === stateOf(g, 'PLAYING') && prev !== stateOf(g, 'PLAYING')) {
        var fresh = false;
        try {
          fresh = (prev === stateOf(g, 'GAME_OVER') || prev === stateOf(g, 'START') ||
            prev === null || (num(g.time, 0) < 5 && num(g.score, 0) < 500));
        } catch (e) {}
        if (fresh && !DLC.run.active) {
          try { onRunStart(g); } catch (e) {}
        } else if (!DLC.run.active) {
          try { DLC.run.active = true; } catch (e) {}
        }
      }
      if (st !== stateOf(g, 'PLAYING') && st !== stateOf(g, 'PAUSED')) {
        try { DLC.run.active = false; } catch (e) {}
      }
    } catch (e) {}
    try {
      if (st === stateOf(g, 'PLAYING')) checkThresholds(g);
    } catch (e) {}
    try { lastSeen.state = st; } catch (e) {}
  } catch (e) {}
}
function startPolling() {
  try {
    if (typeof setInterval === 'undefined') return;
    setInterval(function () {
      try { pollOnce(); } catch (e) {}
    }, 400);
  } catch (e) {}
}

/* tutorial */
function tutSeen() {
  try {
    if (typeof localStorage === 'undefined') return true;
    return localStorage.getItem(K_TUT) === '1';
  } catch (e) { return true; }
}
function maybeTutorial() {
  try {
    if (tutSeen()) return;
    if (typeof document === 'undefined') return;
    if ($('friendslop-dlc-tutorial')) return;
    var f = frameEl();
    if (!f) return;
    var bar = document.createElement('div');
    bar.id = 'friendslop-dlc-tutorial';
    try {
      bar.style.cssText = 'position:absolute;bottom:8px;left:50%;transform:translateX(-50%);' +
        'z-index:61;background:rgba(8,14,28,.94);color:#d7e3ff;border:1px solid #38bdf8;' +
        'border-radius:10px;padding:8px 12px;font:500 12px system-ui;max-width:92%;text-align:center;';
    } catch (e) {}
    try {
      var touchMode = false;
      try { touchMode = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e) {}
      bar.textContent = touchMode
        ? '🤖 Drag to catch falling food · 🍝 THROW to feed friends · dodge 💩 to save your Vibe. '
        : 'Catch food · match a friend’s bubble · dodge cringe. ←/→ move · Space throw · E YEET. ';
    } catch (e) {}
    var btn = null;
    try {
      btn = document.createElement('button');
      btn.textContent = 'Got it!';
      btn.style.cssText = 'margin-left:8px;padding:3px 10px;border-radius:8px;border:1px solid #38bdf8;' +
        'background:#0ea5e9;color:#fff;font-weight:700;cursor:pointer;';
      btn.addEventListener('click', function () {
        try { localStorage.setItem(K_TUT, '1'); } catch (e) {}
        try { if (bar.parentNode) bar.parentNode.removeChild(bar); } catch (e) {}
      });
      bar.appendChild(btn);
    } catch (e) {}
    try { f.appendChild(bar); } catch (e) {}
  } catch (e) {}
}
/* field guide (H) */
function toggleGuide(force) {
  try {
    if (typeof document === 'undefined') return;
    var ov = $('friendslop-dlc-guide');
    var show = (typeof force === 'boolean') ? force : !(ov && !ov.classList.contains('hidden'));
    if (!ov) {
      var f = frameEl();
      if (!f) return;
      ov = document.createElement('div');
      ov.id = 'friendslop-dlc-guide';
      try {
        ov.style.cssText = 'position:absolute;inset:0;z-index:70;display:flex;align-items:center;' +
          'justify-content:center;background:rgba(4,8,18,.93);padding:16px;box-sizing:border-box;';
      } catch (e) {}
      var inner = null;
      try {
        inner = document.createElement('div');
        inner.style.cssText = 'background:#0b1226;border:1px solid #38bdf8;border-radius:12px;' +
          'padding:16px 18px;max-width:440px;width:92%;color:#e2e8f0;font:500 13px/1.55 system-ui;' +
          'max-height:92%;overflow-y:auto;text-align:left;';
        var rows = [
          ['🍝 Slop', 'Catch to hold food. Miss soft-drops combo; later waves hurt vibe more.'],
          ['😂 Friends', 'Craving bubbles! Matching throws = huge score. Hangry friends drain vibe.'],
          ['😬 Cringe', 'Basic / linger / drift / wide hazards. Storms after wave 2.'],
          ['🚀 YEET', 'E/Q/Y or button: 3-way spread, 800ms cooldown. Tap friend = aim lob.'],
          ['✨ Food mods', '🍔 vibe burst · 🍕 combo+ · 🥗 chill · 🍱 2× score.'],
          ['🔥 Combos', 'Tiers: NICE → ON FIRE → MAIN CHARACTER → SLOP GOD.'],
          ['Vibe', 'Grace period, then drain. Chill slows it. 0 = game over (or Second Serving).'],
          ['Keys', 'Arrows/WASD · Space · E YEET · P/Esc · H guide · G settings.']
        ];
        var html = '<h3 style="margin:0 0 8px;color:#fff;">🍝 FriendSlop Field Guide</h3><ul style="margin:0;padding-left:18px;">';
        for (var i = 0; i < rows.length; i++) {
          html += '<li><b>' + rows[i][0] + ':</b> ' + rows[i][1] + '</li>';
        }
        html += '</ul><p style="color:#94a3b8;margin:10px 0 0;">H closes. DLC: 15 achievements, daily, revive, reports.</p>';
        inner.innerHTML = html;
        var close = document.createElement('button');
        try {
          close.textContent = 'Close (H)';
          close.style.cssText = 'margin-top:10px;padding:6px 14px;border-radius:8px;border:1px solid #38bdf8;' +
            'background:#0ea5e9;color:#fff;font-weight:700;cursor:pointer;';
          close.addEventListener('click', function () { try { toggleGuide(false); } catch (e) {} });
        } catch (e) {}
        try { inner.appendChild(close); } catch (e) {}
        ov.appendChild(inner);
        ov.addEventListener('click', function (ev) {
          try { if (ev.target === ov) toggleGuide(false); } catch (e) {}
        });
      } catch (e) {}
      try { f.appendChild(ov); } catch (e) { return; }
    }
    try {
      if (show) ov.classList.remove('hidden');
      else ov.classList.add('hidden');
      if (!show) ov.style.display = '';
      else ov.style.display = 'flex';
      if (!show) ov.style.display = 'none';
    } catch (e) {}
  } catch (e) {}
}
function installGuideKey() {
  try {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    document.addEventListener('keydown', function (e) {
      try {
        if (!e) return;
        var t = e.target;
        if (t && t.matches && t.matches('input, textarea, select, [contenteditable="true"]')) return;
        if (e.key === 'h' || e.key === 'H') toggleGuide();
        else if (e.key === 'g' || e.key === 'G') toggleSettings();
      } catch (err) {}
    });
  } catch (e) {}
}

/* settings (G) */
function applyVisualSettings() {
  try {
    var c = $('friendslop-4weird-gameCanvas');
    if (c && c.style) {
      try {
        c.style.filter = DLC.settings.highContrast ? 'contrast(1.35) saturate(1.45)' : '';
      } catch (e) {}
    }
  } catch (e) {}
}
function settingRow(key, label) {
  try {
    var wrap = document.createElement('label');
    try {
      wrap.style.cssText = 'display:flex;gap:8px;align-items:center;margin:6px 0;cursor:pointer;';
    } catch (e) {}
    var box = document.createElement('input');
    try {
      box.type = 'checkbox';
      box.checked = !!DLC.settings[key];
      box.addEventListener('change', function () {
        try {
          DLC.settings[key] = !!box.checked;
          saveSettings();
        } catch (e) {}
        try { applyVisualSettings(); } catch (e) {}
        try {
          if (key === 'daily') toast(DLC.settings.daily ? '📅 Daily challenge ON.' : '📅 Daily challenge OFF.');
          if (key === 'revive') toast(DLC.settings.revive ? '💖 Second Serving ON.' : '💖 Second Serving OFF.');
        } catch (e) {}
      });
    } catch (e) {}
    var span = document.createElement('span');
    try { span.textContent = label; } catch (e) {}
    try { wrap.appendChild(box); wrap.appendChild(span); } catch (e) {}
    return wrap;
  } catch (e) { return null; }
}
function toggleSettings(force) {
  try {
    if (typeof document === 'undefined') return;
    var p = $('friendslop-dlc-settings');
    var show = (typeof force === 'boolean') ? force : !(p && p.style.display !== 'none');
    if (!p) {
      var f = frameEl();
      if (!f) return;
      p = document.createElement('div');
      p.id = 'friendslop-dlc-settings';
      try {
        p.style.cssText = 'position:absolute;top:10px;right:10px;z-index:62;background:rgba(8,14,28,.95);' +
          'color:#e2e8f0;border:1px solid #64748b;border-radius:10px;padding:10px 12px;' +
          'font:500 12px system-ui;max-width:230px;display:none;';
      } catch (e) {}
      var title = document.createElement('div');
      try {
        title.textContent = '⚙ DLC Settings';
        title.style.cssText = 'font-weight:800;margin-bottom:4px;color:#fff;';
      } catch (e) {}
      try { p.appendChild(title); } catch (e) {}
      var defs = [
        ['daily', 'Daily challenge (seeded)'],
        ['revive', 'Second Serving revive'],
        ['reduceMotion', 'Reduce motion (no particles)'],
        ['highContrast', 'High contrast canvas']
      ];
      for (var i = 0; i < defs.length; i++) {
        try {
          var row = settingRow(defs[i][0], defs[i][1]);
          if (row) p.appendChild(row);
        } catch (e) {}
      }
      var m = null;
      try {
        m = document.createElement('div');
        m.style.cssText = 'color:#94a3b8;margin-top:4px;';
        m.textContent = 'Today: ' + dailyMode(new Date()).label;
        p.appendChild(m);
      } catch (e) {}
      try { f.appendChild(p); } catch (e) { return; }
    }
    try { p.style.display = show ? 'block' : 'none'; } catch (e) {}
  } catch (e) {}
}
function installSettingsButton() {
  try {
    if (typeof document === 'undefined') return;
    if ($('friendslop-dlc-gear')) return;
    var f = frameEl();
    if (!f) return;
    var b = document.createElement('button');
    b.id = 'friendslop-dlc-gear';
    try {
      b.textContent = '⚙ DLC';
      b.setAttribute('aria-label', 'DLC settings');
      b.style.cssText = 'position:absolute;top:10px;right:10px;z-index:63;padding:5px 9px;' +
        'border:1px solid #64748b;border-radius:8px;color:#fff;background:rgba(16,24,39,.9);' +
        'font:600 12px system-ui;cursor:pointer;';
      b.addEventListener('click', function () { try { toggleSettings(); } catch (e) {} });
    } catch (e) {}
    try { f.appendChild(b); } catch (e) {}
  } catch (e) {}
}

/* run report */
function clearReport() {
  try {
    var old = $('friendslop-dlc-report');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  } catch (e) {}
}
function appendReport(g) {
  try {
    if (typeof document === 'undefined') return;
    clearReport();
    var screen = $('friendslop-4weird-game-over-screen');
    if (!screen) return;
    var box = document.createElement('div');
    box.id = 'friendslop-dlc-report';
    try {
      box.style.cssText = 'margin-top:12px;max-width:420px;background:rgba(10,16,32,.9);' +
        'border:1px solid #f5c518;border-radius:10px;padding:10px 14px;color:#e2e8f0;' +
        'font:500 12px/1.6 system-ui;text-align:left;';
    } catch (e) {}
    var score = 0, wave = 1;
    try { score = Math.floor(num(g.score, 0)); } catch (e) {}
    try { wave = Math.floor(num(g.wave, 1)); } catch (e) {}
    var lines = [];
    try {
      lines.push('<b style="color:#fff;">📊 DLC Run Report</b>');
      lines.push('Score: <b>' + score + '</b> · Wave: <b>' + wave + '</b> · Max combo: <b>' +
        Math.floor(num(DLC.run.maxCombo, 0)) + '</b>');
      lines.push('Catches: ' + num(DLC.run.catches, 0) + ' · Feeds: ' + num(DLC.run.feeds, 0) +
        ' · YEETs: ' + num(DLC.run.yeets, 0) + ' · Taps: ' + num(DLC.run.taps, 0));
      lines.push('Revive used: ' + (DLC.run.revived ? 'yes 💖' : 'no') +
        ' · Daily mode: ' + (DLC.run.dailyMode >= 0 ? dailyMode(new Date()).label : 'off'));
      var un = DLC.run.unlocked || [];
      var names = [];
      for (var i = 0; i < un.length; i++) {
        try { names.push(achName(un[i])); } catch (e) {}
      }
      lines.push(names.length ? '🏆 This run: ' + names.join(', ') : '🏆 No new achievements this run.');
      var total = 0;
      try { for (var k in DLC.unlocked) { if (DLC.unlocked[k]) total++; } } catch (e) {}
      lines.push('Career: ' + num(DLC.stats.runs, 0) + ' runs · best ' + num(DLC.stats.best, 0) +
        ' · ' + total + '/' + ACH.length + ' achievements.');
    } catch (e) {}
    try { box.innerHTML = lines.join('<br>'); } catch (e) { return; }
    try { screen.appendChild(box); } catch (e) {
      try { screen.querySelector('.friendslop-4weird-overlay-content').appendChild(box); } catch (e2) {}
    }
  } catch (e) {}
}

/* boot */
function bootDLC() {
  try {
    var ok = false;
    try { ok = installHooks(); } catch (e) { ok = false; }
    if (!ok) return;
    try { startPolling(); } catch (e) {}
    try { installGuideKey(); } catch (e) {}
    try { applyVisualSettings(); } catch (e) {}
    var domReady = false;
    try {
      domReady = (typeof document !== 'undefined' && document.readyState !== 'loading');
    } catch (e) {}
    function domBoot() {
      try { installSettingsButton(); } catch (e) {}
      try { maybeTutorial(); } catch (e) {}
    }
    try {
      if (domReady) domBoot();
      else if (typeof document !== 'undefined' && document.addEventListener) {
        document.addEventListener('DOMContentLoaded', domBoot);
        if (typeof window !== 'undefined' && window.addEventListener) {
          window.addEventListener('load', domBoot);
        }
      }
    } catch (e) {}
  } catch (e) {}
}
try { bootDLC(); } catch (e) {}

} catch (e) { try { if (typeof console !== 'undefined') console.warn('dlc-systems disabled', e); } catch (_) {} }
})();
