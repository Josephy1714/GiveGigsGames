(function () {
'use strict';
/* Sound Painter DLC (dlc-systems.js). Loads AFTER game.js. Never breaks base:
 * typeof guards + try/catch everywhere, wrappers call through, silent bail.
 * Base is an IIFE sandbox (8x6 tiles, score==tileCount), so detection is
 * DOM-based: #sp-edit-status, #TEMPLATE-4weird-high-score, .hidden flags. */
try {
if (typeof window === 'undefined' || typeof document === 'undefined') return;
} catch (e) { return; }

/* 0. Safe helpers */
function dlcSafe(fn, fallback) {
  try { return fn(); } catch (e) { return fallback; }
}
function dlcEl(id) {
  try { return document.getElementById(id) || null; } catch (e) { return null; }
}
function dlcHasHidden(el) {
  try { return !!el && !!(el.classList && el.classList.contains('hidden')); }
  catch (e) { return true; }
}
function bumpStat(key, n) {
  try { stats[key] = statNum(key) + (n || 1); saveStats(); } catch (e) {}
  try { recheck(); } catch (e2) {}
}

/* 1. Namespaced store */
var DLC_PREFIX = 'soundpainter-dlc-';
function dlcGet(key, fallback) {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    var raw = localStorage.getItem(DLC_PREFIX + key);
    if (raw === null || raw === undefined) return fallback;
    try { return JSON.parse(raw); } catch (e2) { return raw; }
  } catch (e) { return fallback; }
}
function dlcSet(key, value) {
  try {
    if (typeof localStorage === 'undefined') return;
    var raw = (typeof value === 'string') ? value : JSON.stringify(value);
    localStorage.setItem(DLC_PREFIX + key, raw);
  } catch (e) { /* storage full/blocked: stats simply stay in memory */ }
}

/* 2. Stats */
var DLC_STATS_KEY = 'stats-v1';
var stats = dlcSafe(function () {
  var s = dlcGet(DLC_STATS_KEY, null);
  if (s && typeof s === 'object') return s;
  return null;
}, null);
if (!stats || typeof stats !== 'object') stats = {};
function statNum(name) {
  try {
    var v = Number(stats[name]);
    return (isFinite(v) && v >= 0) ? v : 0;
  } catch (e) { return 0; }
}
var DEFAULT_STATS = {
  runs: 0, best: 0, totalTilesPainted: 0, totalTilesErased: 0,
  totalPlays: 0, totalChords: 0, totalUndos: 0, totalRedos: 0,
  totalResets: 0, maxTilesSingleRun: 0, fullCanvas: 0,
  brushesUsed: [], revivesUsed: 0, encoresUsed: 0, daysPlayed: [],
  dailyWins: 0
};
try {
  Object.keys(DEFAULT_STATS).forEach(function (k) {
    if (stats[k] === undefined) stats[k] = DEFAULT_STATS[k];
  });
  if (!Array.isArray(stats.brushesUsed)) stats.brushesUsed = [];
  if (!Array.isArray(stats.daysPlayed)) stats.daysPlayed = [];
} catch (e) {}
function saveStats() { dlcSafe(function () { dlcSet(DLC_STATS_KEY, stats); }); }
try {
  var storedBest = 0;
  try {
    storedBest = Number(localStorage.getItem('soundpainter_tilesCount')) || 0;
  } catch (e) {}
  if (storedBest > statNum('best')) { stats.best = storedBest; saveStats(); }
} catch (e) {}

/* 3. Toasts */
var toastBox = null;
function ensureToastBox() {
  try {
    if (toastBox && toastBox.isConnected) return toastBox;
    var cssId = 'soundpainter-dlc-toasts-style';
    if (!document.getElementById(cssId)) {
      var st = document.createElement('style');
      st.id = cssId;
      st.textContent = '.sp-dlc-toasts{position:absolute;top:8px;left:50%;transform:translateX(-50%);' +
        'display:flex;flex-direction:column;gap:6px;z-index:1200;pointer-events:none;width:min(92%,380px)}' +
        '.sp-dlc-toast{background:rgba(8,12,24,.94);border:1px solid #8b5cf6;color:#fff;' +
        'border-radius:10px;padding:8px 12px;font:600 12px/1.4 system-ui,sans-serif;text-align:center;' +
        'opacity:0;transition:opacity .25s ease}.sp-dlc-toast.show{opacity:1}' +
        '.sp-dlc-toast small{display:block;font-weight:400;color:#c4b5fd;font-size:11px}';
      document.head.appendChild(st);
    }
    var box = document.createElement('div');
    box.className = 'sp-dlc-toasts';
    box.setAttribute('aria-live', 'polite');
    var frame = dlcSafe(function () {
      var c = dlcEl('TEMPLATE-4weird-gameCanvas');
      return c && c.parentElement ? c.parentElement : document.body;
    }, document.body);
    try { if (window.getComputedStyle(frame).position === 'static') frame.style.position = 'relative'; }
    catch (e2) {}
    frame.appendChild(box);
    toastBox = box;
    return box;
  } catch (e) { return null; }
}
function toast(title, sub, ms) {
  try {
    var box = ensureToastBox();
    if (!box) return;
    var t = document.createElement('div');
    t.className = 'sp-dlc-toast';
    var b = document.createElement('div');
    b.textContent = String(title);
    t.appendChild(b);
    if (sub) {
      var s = document.createElement('small');
      s.textContent = String(sub);
      t.appendChild(s);
    }
    box.appendChild(t);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    dlcSafe(function () { void t.offsetWidth; t.classList.add('show'); });
    setTimeout(function () {
      try {
        t.classList.remove('show');
        var still = dlcGet('settings-motion', 'full') === 'reduced' ? 0 : 300;
        setTimeout(function () { try { t.remove(); } catch (e) {} }, still);
      } catch (e) {}
    }, ms || 3200);
  } catch (e) {}
}

/* 4. Achievements (15) + persistent unlocks */
var ACH_KEY = 'ach-v1';
var unlocked = dlcSafe(function () {
  var u = dlcGet(ACH_KEY, {});
  return (u && typeof u === 'object') ? u : {};
}, {});
if (!unlocked || typeof unlocked !== 'object') unlocked = {};
function saveAch() { dlcSafe(function () { dlcSet(ACH_KEY, unlocked); }); }
var ACH = [
  { id: 'first-note',   name: 'First Note',      desc: 'Paint your first tile.', check: function (c) { return c.tilesPainted >= 1; } },
  { id: 'warm-up',      name: 'Warming Up',      desc: 'Peak at 8 tiles in one run.', check: function (c) { return c.peak >= 8; } },
  { id: 'half-canvas',  name: 'Half Canvas',     desc: 'Peak at 24 tiles in one run.', check: function (c) { return c.peak >= 24; } },
  { id: 'full-house',   name: 'Full House',      desc: 'Fill all 48 tiles at once.', check: function (c) { return c.peak >= 48; } },
  { id: 'chord-player', name: 'Chord Player',    desc: 'Paint 2+ tiles within a second.', check: function (c) { return statNum('totalChords') >= 1; } },
  { id: 'performer',    name: 'Performer',       desc: 'Press Play once.', check: function (c) { return statNum('totalPlays') >= 1; } },
  { id: 'encore',       name: 'Encore!',         desc: 'Play your pattern 10 times total.', check: function (c) { return statNum('totalPlays') >= 10; } },
  { id: 'loop-head',    name: 'Loop Head',       desc: 'Hold Play to loop the pattern.', check: function (c) { return !!c.sawLoop; } },
  { id: 'undo-artist',  name: 'Undo Artist',     desc: 'Undo an edit.', check: function (c) { return statNum('totalUndos') >= 1; } },
  { id: 'second-draft', name: 'Second Draft',    desc: 'Redo an edit.', check: function (c) { return statNum('totalRedos') >= 1; } },
  { id: 'explorer',     name: 'Brush Explorer',  desc: 'Try 3 different instrument brushes.', check: function (c) { return statNumBrushes() >= 3; } },
  { id: 'tutti',        name: 'Tutti',           desc: 'Try all 6 instrument brushes.', check: function (c) { return statNumBrushes() >= 6; } },
  { id: 'marathon',     name: 'Marathon',        desc: 'Start 5 runs.', check: function (c) { return statNum('runs') >= 5; } },
  { id: 'best-day',     name: 'Personal Best',   desc: 'Hold 30+ tiles in one run.', check: function (c) { return c.peak >= 30; } },
  { id: 'daily-star',   name: 'Daily Star',      desc: 'Win a daily challenge.', check: function (c) { return statNum('dailyWins') >= 1; } }
];
function statNumBrushes() {
  try { return Array.isArray(stats.brushesUsed) ? stats.brushesUsed.length : 0; }
  catch (e) { return 0; }
}
function checkAchievements(ctx) {
  try {
    ACH.forEach(function (a) {
      try {
        if (unlocked[a.id]) return;
        var ok = false;
        try { ok = !!a.check(ctx || {}); } catch (e2) { ok = false; }
        if (ok) {
          unlocked[a.id] = Date.now();
          saveAch();
          try { toast('Achievement: ' + a.name, a.desc); } catch (e3) {}
        }
      } catch (e) {}
    });
  } catch (e) {}
}
function achievementCount() {
  try { return Object.keys(unlocked).length; } catch (e) { return 0; }
}
function recheck() {
  try {
    checkAchievements({ peak: run.peak, tilesPainted: run.tilesPainted, sawLoop: run.sawLoop });
  } catch (e) {}
}

/* 5. Run context + DOM-sensed game state */
var run = { active: false, peak: 0, tilesPainted: 0, plays: 0, sawLoop: false,
  startMs: 0, recentPaints: [], reviveUsed: false, encoresLeft: 3, dailyWon: false };
function readTileCount() {
  try {
    var st = dlcEl('sp-edit-status');
    if (st && st.textContent) {
      var m = /(\d+)\s*\/\s*48/.exec(st.textContent);
      if (m) return Math.max(0, Math.min(48, parseInt(m[1], 10) || 0));
    }
    var hs = dlcEl('TEMPLATE-4weird-high-score');
    if (hs && hs.textContent) {
      var n = parseInt(String(hs.textContent).replace(/[^0-9]/g, ''), 10);
      if (isFinite(n)) return Math.max(0, Math.min(48, n));
    }
  } catch (e) {}
  return 0;
}
function isRunActive() {
  try {
    var start = dlcEl('TEMPLATE-4weird-start-screen');
    var over = dlcEl('TEMPLATE-4weird-game-over-screen');
    var pause = dlcEl('TEMPLATE-4weird-pause-screen');
    if (start && !dlcHasHidden(start)) return false;
    if (over && !dlcHasHidden(over)) return false;
    if (pause && !dlcHasHidden(pause)) return run.active;
    return run.active;
  } catch (e) { return false; }
}
function activeBrushName() {
  try {
    var pal = dlcEl('sp-palette');
    if (!pal) return 'Free';
    var act = pal.querySelector('.sp-thumb.active .sp-name');
    if (act && act.textContent) return act.textContent.trim();
    var free = pal.querySelector('.sp-thumb.sp-free.active');
    if (free) return 'Free';
    return 'Free';
  } catch (e) { return 'Free'; }
}
function noteBrush(name) {
  try {
    if (!name || name === 'Free') return;
    if (!Array.isArray(stats.brushesUsed)) stats.brushesUsed = [];
    if (stats.brushesUsed.indexOf(name) < 0) { stats.brushesUsed.push(name); saveStats(); }
  } catch (e) {}
}

/* 6. Event poller (400ms): paints, chords, loops */
var lastCount = 0, pollTimer = null;
function pollOnce() {
  try {
    var now = Date.now();
    var count = readTileCount();
    var active = isRunActive();
    if (active && !run.active) {
      run.active = true; run.startMs = now; run.peak = count;
      run.tilesPainted = 0; run.plays = 0; run.sawLoop = false;
      run.recentPaints = []; run.reviveUsed = false;
      run.encoresLeft = 3; run.dailyWon = false;
      updateEncoreBtn();
    } else if (!active && run.active) {
      run.active = false;
      try { maybeDailyWin(count); } catch (e) {}
      try { appendRunReport(count); } catch (e2) {}
    }
    if (!run.active) { lastCount = count; return; }
    if (count > lastCount) {
      var gained = count - lastCount;
      run.tilesPainted += gained;
      run.recentPaints.push({ t: now, n: gained });
      stats.totalTilesPainted = statNum('totalTilesPainted') + gained;
      if (count > statNum('maxTilesSingleRun')) stats.maxTilesSingleRun = count;
      if (count > statNum('best')) stats.best = count;
      if (count > run.peak) run.peak = count;
      saveStats();
      if (gained >= 2 || recentPaintRate() >= 2) {
        stats.totalChords = statNum('totalChords') + 1;
        saveStats();
      }
      if (count === 48 && lastCount < 48) {
        stats.fullCanvas = statNum('fullCanvas') + 1;
        saveStats();
        try { toast('Full canvas!', 'All 48 notes painted at once.'); } catch (e) {}
      }
    } else if (count < lastCount) {
      stats.totalTilesErased = statNum('totalTilesErased') + (lastCount - count);
      saveStats();
    }
    lastCount = count;
    try {
      var pb = dlcEl('TEMPLATE-4weird-play-btn');
      if (pb && pb.classList && pb.classList.contains('playing')) run.sawLoop = true;
    } catch (e) {}
    try { noteBrush(activeBrushName()); } catch (e2) {}
    try { maybeDailyWin(count); } catch (e3) {}
    try { recheck(); } catch (e4) {}
  } catch (e) {}
}
function recentPaintRate() {
  try {
    var cutoff = Date.now() - 1000, total = 0, i;
    run.recentPaints = run.recentPaints.filter(function (p) { return p.t > cutoff; });
    for (i = 0; i < run.recentPaints.length; i++) total += run.recentPaints[i].n;
    return total;
  } catch (e) { return 0; }
}
function startPoller() {
  try {
    if (pollTimer) return;
    lastCount = readTileCount();
    pollTimer = setInterval(function () { try { pollOnce(); } catch (e) {} }, 400);
  } catch (e) {}
}

/* 7. NEW MECHANIC: Encore (3/run, +2) + Second Canvas revive (1/run). DOM-safe. */
var encoreBtn = null, reviveBtn = null;
function dlcBonus() { try { return statNum('encoresUsed') * 2; } catch (e) { return 0; } }
function updateEncoreBtn() {
  try {
    if (!encoreBtn || !encoreBtn.isConnected) return;
    encoreBtn.textContent = 'Encore (' + run.encoresLeft + ' left)';
    encoreBtn.disabled = !run.active || run.encoresLeft <= 0;
  } catch (e) {}
}
function pressEncore() {
  try {
    if (!run.active) { toast('Encore', 'Start creating first, then encore.'); return; }
    if (run.encoresLeft <= 0) { toast('Encore', 'No encore charges left this run.'); return; }
    var pb = dlcEl('TEMPLATE-4weird-play-btn');
    if (!pb) { toast('Encore', 'Play control not found; base game untouched.'); return; }
    run.encoresLeft -= 1;
    stats.encoresUsed = statNum('encoresUsed') + 1;
    stats.totalPlays = statNum('totalPlays') + 1;
    run.plays += 1;
    saveStats();
    try { pb.click(); } catch (e) {}
    try { toast('Encore! +2 bonus', 'Pattern replayed (' + run.encoresLeft + ' left).'); } catch (e2) {}
    updateEncoreBtn();
    recheck();
  } catch (e) {}
}
function ensureMechanicButtons() {
  try {
    var controls = dlcEl('TEMPLATE-4weird-game-controls');
    if (!controls) return;
    if (!dlcEl('sp-dlc-encore') && !encoreBtn) {
      var b = document.createElement('button');
      b.id = 'sp-dlc-encore';
      b.type = 'button';
      b.className = 'sound-painter-btn';
      b.textContent = 'Encore (3 left)';
      b.addEventListener('click', function (e) {
        try { e.preventDefault(); pressEncore(); } catch (err) {}
      });
      controls.appendChild(b);
      encoreBtn = b;
      updateEncoreBtn();
    }
  } catch (e) {}
}
function grantRevive(over) {
  try {
    if (run.reviveUsed || !run.active) return false;
    run.reviveUsed = true;
    stats.revivesUsed = statNum('revivesUsed') + 1;
    saveStats();
    if (over) { try { over.classList.add('hidden'); } catch (e) {} }
    run.active = true;
    run.encoresLeft = 3;
    try { updateEncoreBtn(); } catch (e2) {}
    try { toast('Second Canvas!', 'The ending was swallowed.'); } catch (e3) {}
    return true;
  } catch (e) { return false; }
}
function tryWrapEndGame() {
  try {
    if (typeof window.endGame !== 'function' || window.endGame.__dlcWrapped) return;
    var orig = window.endGame;
    var wrapped = function () {
      try { if (grantRevive(null)) return; } catch (e) {}
      try { return orig.apply(this, arguments); }
      catch (e4) { try { return orig(); } catch (e5) {} }
    };
    wrapped.__dlcWrapped = true;
    try { window.endGame = wrapped; } catch (e) {}
  } catch (e) {}
}
function maybeOfferRevive() {
  try {
    var over = dlcEl('TEMPLATE-4weird-game-over-screen');
    if (!over || dlcHasHidden(over)) {
      if (reviveBtn && reviveBtn.isConnected) { try { reviveBtn.remove(); } catch (e) {} reviveBtn = null; }
      return;
    }
    if (run.reviveUsed) return;
    if (reviveBtn && reviveBtn.isConnected) return;
    var content = over.querySelector('.TEMPLATE-4weird-overlay-content') || over;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn-primary';
    b.id = 'sp-dlc-revive';
    b.textContent = 'Second Canvas: keep painting (1/run)';
    b.addEventListener('click', function (ev) {
      try {
        ev.preventDefault();
        if (grantRevive(over)) { try { b.remove(); } catch (e2) {} reviveBtn = null; }
      } catch (e) {}
    });
    content.appendChild(b);
    reviveBtn = b;
  } catch (e) {}
}

/* 8. Seeded daily challenge (mode by day-of-year): banner + x2 bonus. */
function dayOfYear(d) {
  try { return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000); }
  catch (e) { return 1; }
}
function seededPick(seed, n) {
  try { return (((seed % 2147483647) || 1) * 16807 % 2147483647) % n; }
  catch (e) { return 0; }
}
var DAILY_MODES = [
  { id: 'minimalist', name: 'Minimalist Day', goal: 'Finish a run with 6-12 tiles.',
    check: function (peak) { return peak >= 6 && peak <= 12; } },
  { id: 'maximalist', name: 'Maximalist Day', goal: 'Reach 36+ tiles in one run.',
    check: function (peak) { return peak >= 36; } },
  { id: 'performer', name: 'Stage Day', goal: 'Press Play (or Encore) 4+ times in one run.',
    check: function () { return run.plays >= 4; } },
  { id: 'explorer', name: 'Timbre Day', goal: 'Use 3+ different brushes (total).',
    check: function () { return statNumBrushes() >= 3; } },
  { id: 'marathon', name: 'Gallery Day', goal: 'Start 3 runs today.',
    check: function () { return statNum('runsToday') >= 3; } }
];
function todayMode() {
  try {
    var now = new Date();
    var seed = now.getFullYear() * 1000 + dayOfYear(now);
    return DAILY_MODES[seededPick(seed, DAILY_MODES.length)];
  } catch (e) { return DAILY_MODES[0]; }
}
function dailyEnabled() {
  try { return dlcGet('daily-enabled', 'off') === 'on'; } catch (e) { return false; }
}
function todayStamp() {
  try {
    var n = new Date();
    return n.getFullYear() + '-' + (n.getMonth() + 1) + '-' + n.getDate();
  } catch (e) { return 'unknown'; }
}
function challengeBanner() {
  try {
    var bar = dlcEl('sp-dlc-daily');
    if (!dailyEnabled()) { if (bar) bar.remove(); return; }
    var mode = todayMode();
    if (!bar) {
      var anchor = dlcEl('TEMPLATE-4weird-game-controls');
      bar = document.createElement('p');
      bar.id = 'sp-dlc-daily';
      bar.setAttribute('role', 'status');
      try {
        bar.style.cssText = 'color:#fcd34d;font:600 12px/1.5 system-ui,sans-serif;text-align:center';
      } catch (e2) {}
      if (anchor && anchor.parentElement) anchor.parentElement.insertBefore(bar, anchor);
      else if (anchor) anchor.appendChild(bar);
      else return;
    }
    bar.textContent = 'Daily: ' + mode.name + ' — ' + mode.goal + ' (x2 DLC bonus)';
  } catch (e) {}
}
function maybeDailyWin(peak) {
  try {
    if (!dailyEnabled() || run.dailyWon) return;
    var mode = todayMode();
    var ok = false;
    try { ok = !!mode.check(peak); } catch (e) { ok = false; }
    if (ok) {
      run.dailyWon = true;
      stats.dailyWins = statNum('dailyWins') + 1;
      stats.encoresUsed = statNum('encoresUsed') + 1;
      saveStats();
      try { toast('Daily Star!', mode.name + ' complete. +2 DLC bonus banked.'); } catch (e2) {}
      recheck();
    }
  } catch (e) {}
}

/* 9. Tutorial bar (first play) + field guide (H key) */
function ensureTutorial() {
  try {
    if (dlcGet('tutorial-seen', 'no') === 'yes') return;
    var start = dlcEl('TEMPLATE-4weird-start-screen');
    if (!start) return;
    var content = start.querySelector('.TEMPLATE-4weird-overlay-content') || start;
    if (dlcEl('sp-dlc-tutorial')) return;
    var bar = document.createElement('p');
    bar.id = 'sp-dlc-tutorial';
    try {
      bar.style.cssText = 'color:#e0e7ff;font:500 12px/1.6 system-ui,sans-serif;' +
        'background:#1e1b4b;border:1px solid #818cf8;border-radius:10px;' +
        'padding:8px 12px;max-width:440px;margin:10px auto 0';
    } catch (e2) {}
    bar.textContent = 'New? 1) Start Creating 2) Drag tiles to paint 3) Pick a brush ' +
      '4) Play Pattern performs. H = guide. Encore replays cost charges (3/run).';
    content.appendChild(bar);
    var dismiss = function () {
      try { dlcSet('tutorial-seen', 'yes'); } catch (e) {}
      try { bar.remove(); } catch (e2) {}
    };
    var sb = dlcEl('TEMPLATE-4weird-start-btn');
    if (sb) sb.addEventListener('click', dismiss);
    setTimeout(dismiss, 60000);
  } catch (e) {}
}
var guideEl = null;
function guideText() {
  return 'SOUND PAINTER FIELD GUIDE\n' +
    'Paint tiles; score = tile count of 48. No lives or waves.\n' +
    'Drag paints - arrows/Enter edit - Space plays - R resets - P pauses.\n' +
    'Free brush: one tile. Instrument brush: its row. Two fingers: chord.\n' +
    'DLC: Encore (3/run, +2) - Second Canvas revive (1/run) - Daily x2.\n' +
    'Achievements: ' + achievementCount() + '/15.';
}
function toggleGuide(force) {
  try {
    var show = (typeof force === 'boolean') ? force :
      !(guideEl && guideEl.isConnected && guideEl.style.display !== 'none');
    if (show) {
      if (!guideEl || !guideEl.isConnected) {
        guideEl = document.createElement('div');
        guideEl.id = 'sp-dlc-guide';
        guideEl.setAttribute('role', 'dialog');
        guideEl.setAttribute('aria-label', 'Sound Painter field guide');
        try {
          guideEl.style.cssText = 'position:absolute;inset:8% 6%;z-index:1300;overflow:auto;' +
            'background:#050812;border:1px solid #8b5cf6;border-radius:12px;' +
            'padding:16px;color:#e5e7eb;font:400 13px/1.6 system-ui,sans-serif;white-space:pre-wrap';
        } catch (e2) {}
        guideEl.addEventListener('click', function () {
          try { toggleGuide(false); } catch (e3) {}
        });
        var frame = dlcSafe(function () {
          var c = dlcEl('TEMPLATE-4weird-gameCanvas');
          return c && c.parentElement ? c.parentElement : document.body;
        }, document.body);
        frame.appendChild(guideEl);
      }
      guideEl.textContent = guideText() + '\n\n(click or H to close)';
      guideEl.style.display = 'block';
    } else if (guideEl) {
      guideEl.style.display = 'none';
    }
  } catch (e) {}
}

/* 10. Settings: motion, contrast, daily toggle */
function applyMotion() {
  try {
    var reduce = dlcGet('settings-motion', 'full') === 'reduced';
    var cssId = 'sp-dlc-motion-style';
    var st = document.getElementById(cssId);
    if (reduce && !st) {
      st = document.createElement('style');
      st.id = cssId;
      st.textContent = '.sp-dlc-toasts *,.sp-dlc-panel *{animation:none!important;transition:none!important}';
      document.head.appendChild(st);
    } else if (!reduce && st) {
      st.remove();
    }
  } catch (e) {}
}
function applyContrast() {
  try {
    var hi = dlcGet('settings-contrast', 'standard') === 'high';
    var canvas = dlcEl('TEMPLATE-4weird-gameCanvas');
    if (!canvas) return;
    canvas.style.filter = hi ? 'contrast(1.35) saturate(1.4) brightness(1.1)' : '';
  } catch (e) {}
}
function ensureSettingsPanel() {
  try {
    if (dlcEl('sp-dlc-settings')) return;
    var controls = dlcEl('TEMPLATE-4weird-game-controls');
    if (!controls) return;
    var panel = document.createElement('div');
    panel.id = 'sp-dlc-settings';
    panel.className = 'sp-dlc-panel';
    try {
      panel.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:6px';
    } catch (e2) {}
    function mkBtn(id, label, get, set) {
      try {
        var b = document.createElement('button');
        b.type = 'button'; b.id = id; b.className = 'sound-painter-btn';
        function refresh() { try { b.textContent = label + ': ' + get(); } catch (e) {} }
        b.addEventListener('click', function (ev) {
          try { ev.preventDefault(); set(); refresh(); } catch (e3) {}
        });
        refresh();
        return b;
      } catch (e) { return null; }
    }
    function flip(key, a, b, apply) {
      try {
        dlcSet(key, dlcGet(key, a) === a ? b : a);
        try { apply(); } catch (e3) {}
      } catch (e) {}
    }
    [['sp-dlc-motion', 'Motion', function () { return dlcGet('settings-motion', 'full'); },
      function () { flip('settings-motion', 'full', 'reduced', applyMotion); }],
     ['sp-dlc-contrast', 'Contrast', function () { return dlcGet('settings-contrast', 'standard'); },
      function () { flip('settings-contrast', 'standard', 'high', applyContrast); }],
     ['sp-dlc-daily-toggle', 'Daily', function () { return dailyEnabled() ? 'on' : 'off'; },
      function () { flip('daily-enabled', 'off', 'on', challengeBanner); }]
    ].forEach(function (d) {
      var b = mkBtn(d[0], d[1], d[2], d[3]);
      if (b) panel.appendChild(b);
    });
    controls.appendChild(panel);
    applyMotion();
    applyContrast();
  } catch (e) {}
}

/* 11. Run report on the game-over screen */
function appendRunReport(finalCount) {
  try {
    var over = dlcEl('TEMPLATE-4weird-game-over-screen');
    if (!over) return;
    var old = dlcEl('sp-dlc-report');
    if (old) { try { old.remove(); } catch (e) {} }
    var content = over.querySelector('.TEMPLATE-4weird-overlay-content') || over;
    var div = document.createElement('div');
    div.id = 'sp-dlc-report';
    try {
      div.style.cssText = 'margin-top:10px;padding:10px 12px;border-radius:10px;text-align:left;' +
        'background:#0f172a;border:1px solid #8b5cf6;color:#e5e7eb;' +
        'font:400 12px/1.6 system-ui,sans-serif;max-width:440px';
    } catch (e2) {}
    var secs = 0;
    try { secs = Math.max(0, Math.round((Date.now() - run.startMs) / 1000)); } catch (e3) {}
    div.textContent = 'Run report: ' + finalCount + '/48 tiles, peak ' + run.peak +
      ', +' + dlcBonus() + ' bonus, ' + secs + 's, best ' +
      Math.max(statNum('best'), finalCount) + ', brushes ' + statNumBrushes() +
      '/6, achievements ' + achievementCount() + '/15, revives ' + statNum('revivesUsed');
    content.appendChild(div);
  } catch (e) {}
}

/* 12. Hidden-tab render pause: guarded call-through wrappers. */
function wrapRenderers() {
  try {
    function guard(obj, name) {
      try {
        if (!obj || typeof obj[name] !== 'function' || obj[name].__dlcGuard) return;
        var orig = obj[name];
        var w = function () {
          try { if (document.hidden) return; } catch (e) {}
          try { return orig.apply(this, arguments); }
          catch (e2) { try { return orig(); } catch (e3) {} }
        };
        w.__dlcGuard = true;
        try { obj[name] = w; } catch (e4) {}
      } catch (e) {}
    }
    try {
      if (typeof window.renderer === 'object' && window.renderer) guard(window.renderer, 'render');
    } catch (e) {}
    try { guard(window, 'render'); } catch (e2) {}
    try { guard(window, 'playNote'); } catch (e3) {}
    try { guard(window, 'spawnParticles'); } catch (e4) {}
  } catch (e) {}
}
function ensureHiddenPause() {
  try {
    if (document.__dlcHiddenHook) return;
    document.__dlcHiddenHook = true;
    document.addEventListener('visibilitychange', function () {
      try {
        if (!document.hidden) wrapRenderers();
      } catch (e) {}
      try { pollOnce(); } catch (e2) {}
    });
  } catch (e) {}
}

/* 13. Event wiring (call-through listeners only) */
function wireButtons() {
  try {
    function on(id, evt, fn) {
      try {
        var el = dlcEl(id);
        if (el && !el.__dlcWired) { el.__dlcWired = true; el.addEventListener(evt, fn); }
      } catch (e) {}
    }
    on('TEMPLATE-4weird-start-btn', 'click', function () {
      try {
        stats.runs = statNum('runs') + 1;
        var t = todayStamp();
        if (!Array.isArray(stats.daysPlayed)) stats.daysPlayed = [];
        if (stats.daysPlayed.indexOf(t) < 0) stats.daysPlayed.push(t);
        if (stats.lastRunDay === t) stats.runsToday = statNum('runsToday') + 1;
        else { stats.runsToday = 1; stats.lastRunDay = t; }
        saveStats();
        run.active = true;
        run.startMs = Date.now();
        lastCount = readTileCount();
        updateEncoreBtn();
        recheck();
      } catch (e) {}
    });
    on('TEMPLATE-4weird-play-btn', 'click', function () {
      try { run.plays += 1; bumpStat('totalPlays', 1); } catch (e) {}
    });
    on('sp-reset-btn', 'click', function () {
      try { bumpStat('totalResets', 1); maybeOfferRevive(); } catch (e) {}
    });
    on('sp-undo', 'click', function () {
      try { bumpStat('totalUndos', 1); } catch (e) {}
    });
    on('sp-redo', 'click', function () {
      try { bumpStat('totalRedos', 1); } catch (e) {}
    });
    try {
      var pal = dlcEl('sp-palette');
      if (pal && !pal.__dlcWired) {
        pal.__dlcWired = true;
        pal.addEventListener('click', function () {
          try {
            setTimeout(function () {
              try { noteBrush(activeBrushName()); } catch (e) {}
              try { recheck(); } catch (e2) {}
            }, 60);
          } catch (e) {}
        });
      }
    } catch (e) {}
  } catch (e) {}
}
function wireKeys() {
  try {
    if (document.__dlcKeys) return;
    document.__dlcKeys = true;
    document.addEventListener('keydown', function (e) {
      try {
        if (!e || e.repeat) return;
        var tag = '';
        try { tag = (e.target && e.target.tagName) || ''; } catch (e2) {}
        if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
        if (e.code === 'KeyH' && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          toggleGuide();
        }
      } catch (err) {}
    });
  } catch (e) {}
}

/* 14. Init */
function initDLC() {
  var steps = [ensureMechanicButtons, ensureSettingsPanel, ensureTutorial,
    challengeBanner, wireButtons, wireKeys, wrapRenderers, ensureHiddenPause,
    tryWrapEndGame, startPoller];
  for (var i = 0; i < steps.length; i++) { try { steps[i](); } catch (e) {} }
  try {
    setInterval(function () {
      try { wrapRenderers(); } catch (a) {}
      try { tryWrapEndGame(); } catch (b) {}
      try { ensureMechanicButtons(); } catch (c) {}
      try { ensureSettingsPanel(); } catch (d) {}
      try { maybeOfferRevive(); } catch (f) {}
      try { challengeBanner(); } catch (g) {}
    }, 450);
  } catch (e11) {}
  try {
    checkAchievements({ peak: readTileCount(), tilesPainted: 0, sawLoop: false });
  } catch (e12) {}
}
try {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      try { initDLC(); } catch (e) {}
    });
  } else {
    initDLC();
  }
} catch (e) {
  try { setTimeout(initDLC, 500); } catch (e2) {}
}
try {
  window.SoundPainterDLC = {
    stats: function () { try { return JSON.parse(JSON.stringify(stats)); } catch (e) { return {}; } },
    achievements: function () { try { return JSON.parse(JSON.stringify(unlocked)); } catch (e) { return {}; } },
    guide: toggleGuide,
    encore: pressEncore
  };
} catch (e) {}
})();
