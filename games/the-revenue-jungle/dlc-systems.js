/* dlc-systems.js - Revenue Jungle upgrade module. IIFE, strict, guarded; loads after game.js. */
(function () {
  'use strict';

  var NS = 'the-revenue-jungle-dlc-';
  var K_STATS = NS + 'stats';
  var K_UNLOCKS = NS + 'achievements';
  var K_SEEN = NS + 'tutorial-seen';
  var K_SET_MOTION = NS + 'setting-reduce-motion';
  var K_SET_CONTRAST = NS + 'setting-high-contrast';
  var K_SET_DAILY = NS + 'setting-daily';
  var K_SET_REVIVE = NS + 'setting-revive';
  var K_DAILY_DONE = NS + 'daily-done-';

  function safe(fn) {
    try {
      if (typeof fn === 'function') { fn(); }
    } catch (_e) { /* never break base game */ }
  }

  function $(id) {
    try {
      return document.getElementById(id) || null;
    } catch (_e) { return null; }
  }

  function readStore(key, fallback) {
    try {
      var raw = null;
      if (typeof localStorage === 'undefined') { return fallback; }
      raw = localStorage.getItem(key);
      if (raw === null || raw === undefined) { return fallback; }
      return JSON.parse(raw);
    } catch (_e) { return fallback; }
  }

  function writeStore(key, value) {
    try {
      if (typeof localStorage === 'undefined') { return; }
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_e) { /* quota / privacy mode: stats just stay in memory */ }
  }

  function blankStats() {
    return {
      runs: 0, bestScore: 0, bestRevenue: 0,
      coinEvents: 0, shieldPickups: 0, shieldSaves: 0,
      zoneGolden: 0, zoneTwilight: 0, zoneNeon: 0,
      maxComboEver: 1, longestRunSec: 0, totalRevenue: 0,
      revives: 0, dailies: 0
    };
  }

  var stats = blankStats();
  var unlocks = {};
  var settings = { motion: false, contrast: false, daily: true, revive: true };

  safe(function () {
    var s = readStore(K_STATS, null);
    if (s && typeof s === 'object') {
      for (var k in blankStats()) {
        if (Object.prototype.hasOwnProperty.call(s, k) && typeof s[k] === 'number') {
          stats[k] = s[k];
        }
      }
    }
    var u = readStore(K_UNLOCKS, null);
    if (u && typeof u === 'object') { unlocks = u; }
    settings.motion = readStore(K_SET_MOTION, false) === true;
    settings.contrast = readStore(K_SET_CONTRAST, false) === true;
    var dflt = readStore(K_SET_DAILY, null);
    settings.daily = (dflt === null) ? true : (dflt === true);
    var rflt = readStore(K_SET_REVIVE, null);
    settings.revive = (rflt === null) ? true : (rflt === true);
  });

  function persistStats() {
    safe(function () { writeStore(K_STATS, stats); });
  }

  function persistUnlocks() {
    safe(function () { writeStore(K_UNLOCKS, unlocks); });
  }

  /* Toast stack. */
  var toastBox = null;

  function ensureToastBox() {
    try {
      if (toastBox && toastBox.parentNode) { return toastBox; }
      var box = document.createElement('div');
      box.setAttribute('id', 'dlc-toasts');
      box.setAttribute('aria-live', 'polite');
      document.body.appendChild(box);
      toastBox = box;
      return box;
    } catch (_e) { return null; }
  }

  function toast(title, body) {
    safe(function () {
      var box = ensureToastBox();
      if (!box) { return; }
      var el = document.createElement('div');
      el.className = 'dlc-toast';
      var h = document.createElement('div');
      h.className = 'dlc-toast-title';
      h.textContent = String(title);
      var p = document.createElement('div');
      p.textContent = String(body);
      el.appendChild(h);
      el.appendChild(p);
      box.appendChild(el);
      while (box.children.length > 4) { box.removeChild(box.firstChild); }
      setTimeout(function () {
        try {
          if (el.parentNode === box) { box.removeChild(el); }
        } catch (_e) { /* gone already */ }
      }, 5e3);
    });
  }

  /* Achievements (15). */
  var ACH = [
    { id: 'first-paw', name: 'First Pawprints', desc: 'Finish one run.', test: function (r) { return r.runsSeen >= 1; } },
    { id: 'coin-starter', name: 'Coin Starter', desc: 'Grab a Revenue Coin.', test: function (r) { return r.coinEvents >= 1; } },
    { id: 'coin-25', name: 'Canopy Cashier', desc: 'Collect 25 coins, all runs.', test: function (r) { return r.coinEvents >= 25; } },
    { id: 'coin-150', name: 'Jungle Tycoon', desc: 'Collect 150 coins, all runs.', test: function (r) { return r.coinEvents >= 150; } },
    { id: 'combo-3', name: 'Hot Streak', desc: 'Reach Combo x3.', test: function (r) { return r.runMaxCombo >= 3; } },
    { id: 'combo-5', name: 'Apex Predator', desc: 'Reach Combo x5.', test: function (r) { return r.runMaxCombo >= 5; } },
    { id: 'shield-up', name: 'Emerald Ward', desc: 'Pick up a shield orb.', test: function (r) { return r.shieldsHeld >= 1; } },
    { id: 'shield-save', name: 'Nine Lives', desc: 'Shield takes a hit.', test: function (r) { return r.savesSeen >= 1; } },
    { id: 'zone-gold', name: 'Ruin Runner', desc: 'Reach the Golden Ruins.', test: function (r) { return r.zoneFlags.gold; } },
    { id: 'zone-twilight', name: 'Shrine Seeker', desc: 'Reach the Twilight Shrine.', test: function (r) { return r.zoneFlags.twilight; } },
    { id: 'zone-neon', name: 'Neon Apex', desc: 'Reach the Neon Apex.', test: function (r) { return r.zoneFlags.neon; } },
    { id: 'score-1k', name: 'Four Figures', desc: 'Score 1000.', test: function (r) { return r.score >= 1000; } },
    { id: 'score-2k', name: 'Canopy Legend', desc: 'Score 2000.', test: function (r) { return r.score >= 2000; } },
    { id: 'rev-5k', name: 'Revenue River', desc: 'Bank $5,000.', test: function (r) { return r.revenue >= 5000; } },
    { id: 'survivor', name: 'Deep Expedition', desc: 'Survive 90s.', test: function (r) { return r.runSec >= 90; } }
  ];

  function unlock(id, name, desc) {
    safe(function () {
      if (unlocks[id]) { return; }
      unlocks[id] = Date.now();
      persistUnlocks();
      toast('Achievement: ' + name, desc);
    });
  }

  function checkAchievements(snap) {
    safe(function () {
      for (var i = 0; i < ACH.length; i++) {
        var ok = false;
        try { ok = !!ACH[i].test(snap); } catch (_e) { ok = false; }
        if (ok) { unlock(ACH[i].id, ACH[i].name, ACH[i].desc); }
      }
    });
  }

  /* Live readers: poll DOM globals only. */
  function num(id) {
    try {
      var el = $(id);
      if (!el) { return 0; }
      var t = String(el.textContent || '0').replace(/[$,x\s]/g, '');
      var n = parseFloat(t);
      return isFinite(n) ? n : 0;
    } catch (_e) { return 0; }
  }

  function feedText() {
    try {
      var el = $('jungle-status');
      return el ? String(el.textContent || '') : '';
    } catch (_e) { return ''; }
  }

  function isHidden(el) {
    try { return !el || el.classList.contains('hidden'); } catch (_e) { return true; }
  }

  function runActive() {
    try {
      if (typeof window.gameState !== 'undefined' && window.gameState) {
        return !!window.gameState.active;
      }
      return isHidden($('TEMPLATE-4weird-start-screen')) && isHidden($('TEMPLATE-4weird-game-over-screen'));
    } catch (_e) { return false; }
  }

  function overVisible() {
    try {
      var ov = $('TEMPLATE-4weird-game-over-screen');
      return !!ov && !ov.classList.contains('hidden');
    } catch (_e) { return false; }
  }

  /* Run tracker and detectors. */
  var track = {
    inRun: false, runStartMs: 0, runSec: 0,
    lastScore: 0, lastRevenue: 0,
    runMaxCombo: 0, coinEvents: 0, shieldsHeld: 0, savesSeen: 0,
    zoneFlags: { gold: false, twilight: false, neon: false },
    lastFeed: '', reviveUsed: false, dailyWon: false, reported: false
  };

  function snapForChecks() {
    try {
      return {
        runsSeen: stats.runs, coinEvents: stats.coinEvents,
        runMaxCombo: Math.max(track.runMaxCombo, stats.maxComboEver),
        shieldsHeld: Math.max(track.shieldsHeld > 0 ? 1 : 0, stats.shieldPickups > 0 ? 1 : 0),
        savesSeen: stats.shieldSaves + track.savesSeen,
        zoneFlags: track.zoneFlags,
        score: track.lastScore, revenue: track.lastRevenue, runSec: track.runSec
      };
    } catch (_e) { return {}; }
  }

  function onRunStart() {
    safe(function () {
      markSeen();
      track.inRun = true;
      track.runStartMs = Date.now();
      track.runSec = 0;
      track.lastScore = 0;
      track.lastRevenue = 0;
      track.runMaxCombo = 1;
      track.coinEvents = 0;
      track.shieldsHeld = 0;
      track.savesSeen = 0;
      track.zoneFlags = { gold: false, twilight: false, neon: false };
      track.lastFeed = feedText();
      track.reviveUsed = false;
      track.dailyWon = false;
      track.reported = false;
    });
  }

  function onRunEnd() {
    safe(function () {
      track.inRun = false;
      try {
        stats.runs += 1;
        stats.coinEvents += track.coinEvents;
        stats.shieldPickups += track.shieldsHeld;
        stats.shieldSaves += track.savesSeen;
        if (track.runMaxCombo > stats.maxComboEver) { stats.maxComboEver = track.runMaxCombo; }
        if (track.runSec > stats.longestRunSec) { stats.longestRunSec = Math.round(track.runSec); }
        if (track.lastScore > stats.bestScore) { stats.bestScore = Math.floor(track.lastScore); }
        if (track.lastRevenue > stats.bestRevenue) { stats.bestRevenue = Math.floor(track.lastRevenue); }
        stats.totalRevenue += Math.floor(track.lastRevenue);
        persistStats();
      } catch (_e) { /* keep memory-only stats */ }
      checkAchievements({
        runsSeen: stats.runs, coinEvents: stats.coinEvents,
        runMaxCombo: Math.max(track.runMaxCombo, stats.maxComboEver),
        shieldsHeld: stats.shieldPickups > 0 ? 1 : 0,
        savesSeen: stats.shieldSaves,
        zoneFlags: track.zoneFlags,
        score: track.lastScore, revenue: track.lastRevenue, runSec: track.runSec
      });
      appendRunReport();
    });
  }

  function noteFeed(feed) {
    safe(function () {
      if (!feed || feed === track.lastFeed) { return; }
      track.lastFeed = feed;
      if (feed.indexOf('Revenue') === 0 || feed.indexOf('+$') === 0) {
        track.coinEvents += 1;
      } else if (feed.indexOf('Emerald Shield Online') === 0) {
        track.shieldsHeld += 1;
      } else if (feed.indexOf('Emerald Shield Absorbed') === 0) {
        track.savesSeen += 1;
      } else if (feed.indexOf('Golden Ruins') !== -1) {
        track.zoneFlags.gold = true;
        if (stats.zoneGolden === 0) { stats.zoneGolden = 1; persistStats(); }
      } else if (feed.indexOf('Twilight Shrine') !== -1) {
        track.zoneFlags.twilight = true;
        if (stats.zoneTwilight === 0) { stats.zoneTwilight = 1; persistStats(); }
      } else if (feed.indexOf('Neon Apex') !== -1) {
        track.zoneFlags.neon = true;
        if (stats.zoneNeon === 0) { stats.zoneNeon = 1; persistStats(); }
      }
    });
  }

/* Second Wind revive: game-over overlay observed, restart via original; no physics writes. */
  function callRestart() {
    safe(function () {
      try {
        if (window.game && typeof window.game.restart === 'function') {
          window.game.restart();
          return;
        }
        var btn = $('TEMPLATE-4weird-play-again-btn');
        if (btn && typeof btn.click === 'function') { btn.click(); }
      } catch (_e) { /* base game keeps its game-over screen */ }
    });
  }

  function maybeRevive() {
    safe(function () {
      if (!settings.revive) { return; }
      if (track.reviveUsed || track.reported) { return; }
      if (!overVisible()) { return; }
      if (track.lastScore < 120 && track.runSec < 10) { return; }
      track.reviveUsed = true;
      track.reported = true; /* this "death" never counts as a run end */
      try {
        stats.revives += 1;
        persistStats();
      } catch (_e) { /* ignore */ }
      toast('Second Wind!', 'The jungle spits you back out — one revive per run.');
      callRestart();
      safe(function () {
        track.inRun = true;
        track.runStartMs = Date.now() - Math.round(track.runSec * 1000);
      });
    });
  }

/* Seeded daily challenge: day-of-year % 3; tracked via polled HUD globals. */
  var DAILY_MODES = [
    { key: 'sprint', label: 'Emerald Sprint', goal: 'Score 600', win: function (t) { return t.lastScore >= 600; } },
    { key: 'hoard', label: 'Golden Hoard', goal: 'Bank $2,500', win: function (t) { return t.lastRevenue >= 2500; } },
    { key: 'survive', label: 'Twilight Trek', goal: 'Survive 120s', win: function (t) { return t.runSec >= 120; } }
  ];

  function dayOfYear(d) {
    try {
      return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
    } catch (_e) { return 1; }
  }

  function dailyMode() {
    try {
      var n = dayOfYear(new Date());
      return DAILY_MODES[n % DAILY_MODES.length];
    } catch (_e) { return DAILY_MODES[0]; }
  }

  function dailyKey() {
    try {
      var d = new Date();
      return K_DAILY_DONE + d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    } catch (_e) { return K_DAILY_DONE + 'unknown'; }
  }

  function checkDaily() {
    safe(function () {
      if (!settings.daily || track.dailyWon || !track.inRun) { return; }
      var done = readStore(dailyKey(), false);
      if (done === true) { track.dailyWon = true; return; }
      var mode = dailyMode();
      var won = false;
      try { won = !!mode.win(track); } catch (_e) { won = false; }
      if (won) {
        track.dailyWon = true;
        try {
          writeStore(dailyKey(), true);
          stats.dailies += 1;
          persistStats();
        } catch (_e) { /* ignore */ }
        unlock('daily-' + mode.key, mode.label, mode.goal + ' — challenge complete!');
        toast('Daily Complete', mode.label + ': ' + mode.goal);
      }
    });
  }

  function dailyChipText() {
    try {
      var mode = dailyMode();
      var done = readStore(dailyKey(), false) === true || track.dailyWon;
      return 'Daily: ' + mode.label + ' — ' + mode.goal + (done ? ' (done)' : '');
    } catch (_e) { return ''; }
  }

  /* CSS for toasts, tutorial bar, guide, DLC bar, daily chip, run report. */
  var DLC_CSS = '#dlc-toasts{position:fixed;right:10px;top:58px;z-index:1200;display:flex;flex-direction:column;gap:8px;max-width:min(45vw,260px);pointer-events:none}' +
    '.dlc-toast{background:rgba(6,20,14,.94);border:1px solid #34d399;border-radius:10px;padding:8px 10px;color:#ecfdf5;font:600 11px/1.35 system-ui,sans-serif;pointer-events:none}' +
    '.dlc-toast-title{color:#6ee7b7}' +
    '#dlc-tutorial{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:1150;background:rgba(6,20,14,.95);border:1px solid #38bdf8;' +
    'border-radius:12px;padding:10px 16px;color:#e0f2fe;font:500 13px/1.5 system-ui,sans-serif;display:flex;gap:12px;align-items:center;max-width:min(92vw,560px)}' +
    '#dlc-tutorial button{background:#0ea5e9;border:0;border-radius:8px;color:#fff;font-weight:700;padding:6px 12px;cursor:pointer}' +
    '#dlc-guide{position:fixed;inset:0;z-index:1180;display:flex;align-items:center;justify-content:center;background:rgba(2,8,6,.82)}' +
    '#dlc-guide.hidden{display:none}' +
    '#dlc-guide .card{background:#07130d;border:1px solid #34d399;border-radius:14px;padding:20px 24px;max-width:min(92vw,520px);' +
    'color:#d1fae5;font:500 14px/1.6 system-ui,sans-serif;max-height:86vh;overflow:auto}' +
    '#dlc-guide .card td{border-bottom:1px solid #065f46;padding:4px 6px}' +
    '#dlc-guide-header{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:8px}' +
    '#dlc-guide-header h2{margin:0;font-size:1.1rem}' +
    '#dlc-guide-close{background:rgba(6,40,24,.9);border:1px solid #34d399;border-radius:8px;color:#ecfdf5;font:700 13px/1 system-ui,sans-serif;padding:7px 12px;cursor:pointer}' +
    '#dlc-bar{margin-top:14px;padding-top:12px;border-top:1px solid #065f46;display:flex;gap:8px;flex-wrap:wrap}' +
    '#dlc-bar button{background:rgba(6,20,14,.9);border:1px solid #34d399;border-radius:8px;color:#a7f3d0;font:600 12px/1.3 system-ui,sans-serif;padding:7px 11px;cursor:pointer}' +
    '#dlc-bar button[aria-pressed="true"]{background:#065f46;color:#fff}' +
    '#dlc-guide-trigger-fallback{position:fixed;right:10px;top:10px;z-index:1145;background:rgba(6,28,18,.88);border:1px solid rgba(134,239,172,.5);border-radius:999px;color:#ecfdf5;font:700 12px/1.2 system-ui,sans-serif;padding:6px 12px;cursor:pointer}' +
    '#dlc-daily-chip{position:fixed;left:10px;top:58px;z-index:1140;max-width:min(48vw,280px);background:rgba(6,20,14,.84);border:1px solid rgba(250,204,21,.55);' +
    'border-radius:999px;color:#fef08a;font:600 11px/1.3 system-ui,sans-serif;padding:5px 10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}' +
    '#dlc-run-report{margin-top:12px;text-align:left;background:rgba(6,20,14,.85);border:1px solid #34d399;' +
    'border-radius:10px;padding:10px 14px;color:#d1fae5;font:500 13px/1.6 system-ui,sans-serif;max-width:420px}' +
    '.dlc-reduce-motion *{transition:none!important;animation:none!important}';

  function syncHudOffsets() {
    safe(function () {
      var topOffset = 58;
      try {
        var hud = document.querySelector('.jungle-hud');
        if (hud) {
          var rect = hud.getBoundingClientRect();
          if (rect && rect.bottom > 0) {
            topOffset = Math.ceil(rect.bottom) + 6;
          }
        }
      } catch (_e) {}
      var chip = $('dlc-daily-chip');
      if (chip) { chip.style.top = topOffset + 'px'; }
      var box = $('dlc-toasts');
      if (box) { box.style.top = topOffset + 'px'; }
    });
  }

  function injectCss() {
    safe(function () {
      if ($('dlc-style')) { return; }
      var st = document.createElement('style');
      st.setAttribute('id', 'dlc-style');
      st.setAttribute('type', 'text/css');
      st.appendChild(document.createTextNode(DLC_CSS));
      if (document.head) { document.head.appendChild(st); }
    });
  }

  function dismissTutorial() {
    safe(function () {
      var bar = $('dlc-tutorial');
      if (bar && bar.parentNode) { bar.parentNode.removeChild(bar); }
    });
  }

  /* Tutorial bar on first play (desktop only; removed as soon as run begins). */
  function maybeTutorial() {
    safe(function () {
      if ($('dlc-tutorial')) { return; }
      if (readStore(K_SEEN, false) === true) { return; }
      try {
        var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        if (coarse || window.innerWidth <= 640) { return; }
      } catch (_e) {}
      var bar = document.createElement('div');
      bar.setAttribute('id', 'dlc-tutorial');
      var span = document.createElement('span');
      span.textContent = 'Space/W/Up jumps (x2 = double-jump), S/Down slides, coins build Combo x5, green orbs = shields. Press H for the field guide.';
      var btn = document.createElement('button');
      btn.setAttribute('type', 'button');
      btn.textContent = 'Got it';
      btn.addEventListener('click', function () {
        safe(function () {
          writeStore(K_SEEN, true);
          dismissTutorial();
        });
      });
      bar.appendChild(span);
      bar.appendChild(btn);
      document.body.appendChild(bar);
    });
  }

  function markSeen() {
    try { writeStore(K_SEEN, true); } catch (_e) {}
    dismissTutorial();
  }

  /* Field guide overlay (H key). */
  var GUIDE_ROWS = [
    ['Vine Gate', 'Tall twin posts with thorns — JUMP or double-jump clean over.'],
    ['Quicksand', 'Low glowing pool — JUMP over; sliding will not save you.'],
    ['Fog Drone', 'High floating ring — SLIDE under it (Down/S).'],
    ['Revenue Coin', '+$100 x combo, +25 x combo score. Chain in 2.6s to reach x5.'],
    ['Emerald Orb', '+1 shield (max 2), +150 score. A shield absorbs one crash.'],
    ['Zones', 'Canopy (0) > Ruins (450) > Shrine (1100) > Neon (2000).'],
    ['Second Wind', 'DLC revive: your first crash of a run restarts the run once (toggle below).'],
    ['Daily', 'One seeded goal per day: 600 pts, $2,500, or 120s.']
  ];

  function toggleGuide(force) {
    safe(function () {
      var g = $('dlc-guide');
      if (!g) { buildGuide(); g = $('dlc-guide'); }
      if (!g) { return; }
      var show = (typeof force === 'boolean') ? force : g.classList.contains('hidden');
      if (show) { g.classList.remove('hidden'); }
      else { g.classList.add('hidden'); }
    });
  }

  function buildGuide() {
    safe(function () {
      if ($('dlc-guide')) { return; }
      var g = document.createElement('div');
      g.setAttribute('id', 'dlc-guide');
      g.classList.add('hidden');
      g.setAttribute('role', 'dialog');
      var card = document.createElement('div');
      card.className = 'card';
      var hdr = document.createElement('div');
      hdr.setAttribute('id', 'dlc-guide-header');
      var h = document.createElement('h2');
      h.textContent = 'Revenue Jungle — Field Guide';
      var closeBtn = document.createElement('button');
      closeBtn.setAttribute('id', 'dlc-guide-close');
      closeBtn.setAttribute('type', 'button');
      closeBtn.textContent = 'Close';
      closeBtn.addEventListener('click', function () { toggleGuide(false); });
      hdr.appendChild(h);
      hdr.appendChild(closeBtn);
      card.appendChild(hdr);
      var t = document.createElement('table');
      for (var i = 0; i < GUIDE_ROWS.length; i++) {
        var tr = document.createElement('tr');
        var a = document.createElement('td');
        a.textContent = GUIDE_ROWS[i][0];
        var b = document.createElement('td');
        b.textContent = GUIDE_ROWS[i][1];
        tr.appendChild(a);
        tr.appendChild(b);
        t.appendChild(tr);
      }
      card.appendChild(t);
      var p = document.createElement('div');
      var n = 0;
      try {
        for (var k in unlocks) {
          if (Object.prototype.hasOwnProperty.call(unlocks, k)) { n += 1; }
        }
      } catch (_e) { n = 0; }
      p.textContent = 'Achievements unlocked: ' + n + ' / ' + ACH.length +
        ' · Runs: ' + stats.runs + ' · Best: ' + stats.bestScore;
      card.appendChild(p);
      g.appendChild(card);
      g.addEventListener('click', function (e) {
        safe(function () {
          if (e && e.target === g) { toggleGuide(false); }
        });
      });
      document.body.appendChild(g);
    });
  }

  /* Settings: reduce motion, high contrast, daily, revive. */
  function applySettings() {
    safe(function () {
      try {
        if (settings.motion) { document.body.classList.add('dlc-reduce-motion'); }
        else { document.body.classList.remove('dlc-reduce-motion'); }
      } catch (_e) { /* ignore */ }
      try {
        var c = $('TEMPLATE-4weird-gameCanvas');
        if (c) { c.style.filter = settings.contrast ? 'contrast(1.28) saturate(1.35)' : ''; }
      } catch (_e) { /* ignore */ }
      refreshBar(); refreshChip();
    });
  }

  var barBtns = {};

  function refreshBar() {
    safe(function () {
      var pairs = [[barBtns.motion, settings.motion], [barBtns.contrast, settings.contrast], [barBtns.daily, settings.daily], [barBtns.revive, settings.revive]];
      for (var i = 0; i < pairs.length; i++) {
        if (pairs[i][0]) { pairs[i][0].setAttribute('aria-pressed', pairs[i][1] ? 'true' : 'false'); }
      }
    });
  }

  function mkBtn(label, title, onclick) {
    try {
      var b = document.createElement('button');
      b.setAttribute('type', 'button');
      b.setAttribute('title', title);
      b.textContent = label;
      b.addEventListener('click', function () { safe(onclick); });
      return b;
    } catch (_e) { return null; }
  }

  function buildBar() {
    safe(function () {
      if (!$('dlc-guide')) { buildGuide(); }
      if (!$('dlc-bar')) {
        var bar = document.createElement('div');
        bar.setAttribute('id', 'dlc-bar');
        barBtns.motion = mkBtn('Motion: reduced', 'Reduce motion', function () {
          settings.motion = !settings.motion;
          writeStore(K_SET_MOTION, settings.motion);
          applySettings();
        });
        barBtns.contrast = mkBtn('Contrast: high', 'High contrast', function () {
          settings.contrast = !settings.contrast;
          writeStore(K_SET_CONTRAST, settings.contrast);
          applySettings();
        });
        barBtns.daily = mkBtn('Daily: on', 'Daily challenge', function () {
          settings.daily = !settings.daily;
          writeStore(K_SET_DAILY, settings.daily);
          refreshBar(); refreshChip();
        });
        barBtns.revive = mkBtn('Revive: on', 'Second Wind revive', function () {
          settings.revive = !settings.revive;
          writeStore(K_SET_REVIVE, settings.revive);
          refreshBar();
        });
        var list = [barBtns.motion, barBtns.contrast, barBtns.daily, barBtns.revive];
        for (var i = 0; i < list.length; i++) {
          if (list[i]) { bar.appendChild(list[i]); }
        }
        var card = null;
        try {
          var g = $('dlc-guide');
          card = g ? g.querySelector('.card') : null;
        } catch (_e) { card = null; }
        (card || document.body).appendChild(bar);
      }

      if (!$('dlc-guide-trigger')) {
        var guideBtn = mkBtn('Guide', 'Field guide & settings (H)', function () { toggleGuide(); });
        if (guideBtn) {
          guideBtn.setAttribute('id', 'dlc-guide-trigger');
          var hud = null;
          try { hud = document.querySelector('.jungle-hud'); } catch (_e) { hud = null; }
          if (hud) {
            guideBtn.className = 'hud-action';
            hud.appendChild(guideBtn);
          } else {
            guideBtn.setAttribute('id', 'dlc-guide-trigger-fallback');
            document.body.appendChild(guideBtn);
          }
        }
      }
      syncHudOffsets();
    });
  }

  function refreshChip() {
    safe(function () {
      var chip = $('dlc-daily-chip');
      if (!chip) {
        chip = document.createElement('div');
        chip.setAttribute('id', 'dlc-daily-chip');
        document.body.appendChild(chip);
      }
      if (!settings.daily) {
        chip.style.display = 'none';
        return;
      }
      chip.style.display = '';
      chip.textContent = dailyChipText();
      syncHudOffsets();
    });
  }

  /* Run report appended to the game-over screen. */
  function appendRunReport() {
    safe(function () {
      var ov = $('TEMPLATE-4weird-game-over-screen');
      if (!ov) { return; }
      var box = $('dlc-run-report');
      if (!box) {
        box = document.createElement('div');
        box.setAttribute('id', 'dlc-run-report');
        var content = null;
        try {
          content = ov.querySelector('.TEMPLATE-4weird-overlay-content') || ov;
        } catch (_e) { content = ov; }
        content.appendChild(box);
      }
      var n = 0;
      try {
        for (var k in unlocks) {
          if (Object.prototype.hasOwnProperty.call(unlocks, k)) { n += 1; }
        }
      } catch (_e) { n = 0; }
      var mode = null;
      try { mode = dailyMode(); } catch (_e) { mode = null; }
      while (box.firstChild) { box.removeChild(box.firstChild); }
      var h = document.createElement('h3');
      h.textContent = 'Expedition Report';
      box.appendChild(h);
      var lines = [
        'Score: ' + Math.floor(track.lastScore) + ' · Revenue: $' + Math.floor(track.lastRevenue).toLocaleString(),
        'Best combo: x' + track.runMaxCombo + ' · Coins: ' + track.coinEvents,
        'Shields found: ' + track.shieldsHeld + ' · Hits absorbed: ' + track.savesSeen,
        'Zones: ' + [track.zoneFlags.gold ? 'Golden' : null, track.zoneFlags.twilight ? 'Twilight' : null, track.zoneFlags.neon ? 'Neon' : null].filter(Boolean).join(', ') || 'Canopy only',
        'Survived: ' + Math.round(track.runSec) + 's' + (track.reviveUsed ? ' · Second Wind used' : ''),
        'Daily (' + (mode ? mode.label : '?') + '): ' + (track.dailyWon ? 'complete' : 'not completed'),
        'Career: ' + stats.runs + ' runs · best ' + stats.bestScore + ' · ' + n + '/' + ACH.length + ' achievements'
      ];
      for (var i = 0; i < lines.length; i++) {
        var d = document.createElement('div');
        d.textContent = lines[i];
        box.appendChild(d);
      }
    });
  }

/* Hidden-tab pause: renderer is closure-private, so pause via original on hide. */
  function bindVisibility() {
    safe(function () {
      function onVis() {
        safe(function () {
          var h = false;
          try { h = !!document.hidden; } catch (_e) { h = false; }
          if (!h) { return; }
          if (!runActive()) { return; }
          try {
            if (window.game && typeof window.game.pause === 'function') {
              window.game.pause();
              toast('Paused', 'Tab hidden — run paused. Resume when you return.');
            }
          } catch (_e) { /* base pause keeps authority */ }
        });
      }
      try {
        document.addEventListener('visibilitychange', onVis);
      } catch (_e) { /* older browser: no visibility API */ }
    });
  }

  /* Call-through wrappers on base-game globals. */
  function wrapCallable(obj, name, before, after) {
    safe(function () {
      try {
        if (!obj || typeof obj[name] !== 'function') { return; }
        if (obj[name].__dlcWrapped) { return; }
        var orig = obj[name];
        var fn = function () {
          safe(before);
          var r = null;
          try { r = orig.apply(this, arguments); } catch (_e) { r = null; }
          safe(after);
          return r;
        };
        fn.__dlcWrapped = true;
        obj[name] = fn;
      } catch (_e) { /* keep original */ }
    });
  }

  function installWrappers() {
    safe(function () {
      var g = null;
      try { g = window.game || null; } catch (_e) { g = null; }
      if (g) {
        wrapCallable(g, 'start', function () { markSeen(); }, function () { onRunStart(); });
        wrapCallable(g, 'restart', function () { markSeen(); }, null);
      }
      try {
        wrapCallable(window, 'jump', null, null);
        wrapCallable(window, 'duck', null, null);
      } catch (_e) { /* keep originals */ }
    });
  }

  /* H key for the field guide. */
  function bindKeys() {
    safe(function () {
      window.addEventListener('keydown', function (e) {
        safe(function () {
          if (!e) { return; }
          var tag = '';
          try { tag = (e.target && e.target.tagName) || ''; } catch (_x) { tag = ''; }
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') { return; }
          var key = e.code || e.key;
          if (key === 'KeyH' || key === 'h' || key === 'H') {
            toggleGuide();
          }
        });
      });
    });
  }

  /* 400ms event-detection poll. */
  var pollCount = 0;

  function poll() {
    safe(function () {
      pollCount += 1;
      if (pollCount % 3 === 1) { syncHudOffsets(); }
      var active = false;
      try { active = runActive(); } catch (_e) { active = false; }
      var over = false;
      try { over = overVisible(); } catch (_e) { over = false; }

      if (active && !track.inRun) { onRunStart(); }
      if (active && track.inRun) {
        try {
          track.runSec = (Date.now() - track.runStartMs) / 1000;
          var s = num('game-score');
          var r = num('game-revenue');
          var c = num('game-combo');
          if (s > track.lastScore) { track.lastScore = s; }
          if (r >= track.lastRevenue) {
            if (r > track.lastRevenue && track.lastRevenue > 0) { track.coinEvents += 1; }
            track.lastRevenue = r;
          }
          if (c > track.runMaxCombo) { track.runMaxCombo = c; }
        } catch (_e) { /* keep last readings */ }
        try { noteFeed(feedText()); } catch (_e) { /* ignore */ }
        checkDaily();
        if (pollCount % 3 === 0) { checkAchievements(snapForChecks()); }
      }
      if (over && !track.reported) {
        maybeRevive();
        if (overVisible() && !track.reported) {
          track.reported = true;
          onRunEnd();
        }
      }
      if (!active && !over && track.inRun) {
        track.reported = true;
        onRunEnd();
      }
    });
  }

  /* Boot. */
  function boot() {
    safe(function () {
      if (typeof window === 'undefined' || typeof document === 'undefined') { return; }
      if (typeof window.game === 'undefined' && typeof window.gameState === 'undefined') { return; }
      injectCss();
      buildGuide();
      buildBar();
      refreshChip();
      applySettings();
      maybeTutorial();
      installWrappers();
      bindKeys();
      bindVisibility();
      syncHudOffsets();
      try { window.addEventListener('resize', syncHudOffsets); } catch (_e) {}
      try {
        setInterval(poll, 400);
      } catch (_e) { /* timers unavailable: module stays inert */ }
      try {
        if (runActive()) { onRunStart(); }
      } catch (_e) { /* ignore */ }
    });
  }

  safe(function () {
    try {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
      } else {
        boot();
      }
    } catch (_e) { /* never break the base game */ }
  });
})();
