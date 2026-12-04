/* ============================================================================
 * BattleSharks 2D — DLC Systems Module (dlc-systems.js)
 * Loads AFTER game.js. Classic script, IIFE, 'use strict'.
 * Never breaks the base game: every foreign global is typeof-guarded,
 * every hook calls through to the original, everything runs in try/catch,
 * and the module bails out silently if its hooks are missing.
 * Storage namespace: battlesharks2-dlc-*
 * ========================================================================== */
(function () {
'use strict';

/* ------------------------------------------------------------------ */
/* 0. Bail-out guard: required DOM + required base-game hooks          */
/* ------------------------------------------------------------------ */
try {
  if (typeof document === 'undefined' || typeof window === 'undefined') { return; }
} catch (e) { return; }

function hasBaseHooks() {
  try {
    if (typeof state === 'undefined') { return false; }
    if (typeof player === 'undefined') { return false; }
    if (typeof resetGameState !== 'function') { return false; }
    if (typeof gameOver !== 'function') { return false; }
  } catch (e) { return false; }
  return true;
}
try {
  if (!hasBaseHooks()) { return; }
} catch (e) { return; }

/* ------------------------------------------------------------------ */
/* 1. Safe helpers                                                     */
/* ------------------------------------------------------------------ */
function $(id) {
  try {
    return document.getElementById(id);
  } catch (e) { return null; }
}

function mk(tag, cls, text) {
  try {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (typeof text === 'string') { n.textContent = text; }
    return n;
  } catch (e) { return null; }
}

function clampNum(v, lo, hi, fb) {
  try {
    var n = Number(v);
    if (!isFinite(n)) { return fb; }
    if (n < lo) { return lo; }
    if (n > hi) { return hi; }
    return n;
  } catch (e) { return fb; }
}

function todayKey() {
  try {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : '' + m) + '-' + (day < 10 ? '0' + day : '' + day);
  } catch (e) { return 'unknown-day'; }
}

/* Seeded RNG (mulberry32) for the daily challenge. */
function hashStr(s) {
  try {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  } catch (e) { return 0; }
}

function mulberry32(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* 2. Namespaced persistent store                                      */
/* ------------------------------------------------------------------ */
var LS_STATS = 'battlesharks2-dlc-stats';
var LS_ACH = 'battlesharks2-dlc-achievements';
var LS_SET = 'battlesharks2-dlc-settings';
var LS_DAILY = 'battlesharks2-dlc-daily';

function loadJSON(key, fb) {
  try {
    var raw = null;
    try { raw = window.localStorage.getItem(key); } catch (e2) { return fb; }
    if (!raw) { return fb; }
    var v = JSON.parse(raw);
    return (v && typeof v === 'object') ? v : fb;
  } catch (e) { return fb; }
}

function saveJSON(key, val) {
  try {
    try { window.localStorage.setItem(key, JSON.stringify(val)); } catch (e2) { /* private mode */ }
  } catch (e) { /* never throw */ }
}

function defaultStats() {
  return {
    runs: 0, totalBiomass: 0, totalDebris: 0, totalMutagens: 0,
    totalScore: 0, bestScore: 0, totalKills: 0, totalDashes: 0,
    totalMeals: 0, bossesSeen: 0, bossesSlain: 0, revivesUsed: 0,
    dailiesPlayed: 0, dailiesCompleted: 0, upgradesInstalled: 0, bestLevel: 1
  };
}

function defaultSettings() {
  return { reduceMotion: false, highContrast: false, showTips: false, tipsV2: true, dailyOn: false, tutorialSeen: false };
}

var dlcStats = defaultStats();
var dlcAch = {};
var dlcSettings = defaultSettings();

try {
  var s = loadJSON(LS_STATS, null);
  if (s) {
    var d = defaultStats();
    for (var k in d) {
      if (Object.prototype.hasOwnProperty.call(s, k) && isFinite(Number(s[k]))) {
        d[k] = Number(s[k]);
      }
    }
    dlcStats = d;
  }
} catch (e) { dlcStats = defaultStats(); }

try {
  var a = loadJSON(LS_ACH, null);
  dlcAch = (a && typeof a === 'object') ? a : {};
} catch (e) { dlcAch = {}; }

try {
  var st = loadJSON(LS_SET, null);
  if (st && typeof st === 'object') {
    var dd = defaultSettings();
    for (var sk in dd) {
      if (Object.prototype.hasOwnProperty.call(st, sk)) {
        if (typeof dd[sk] === 'boolean') { dd[sk] = !!st[sk]; }
        else { dd[sk] = st[sk]; }
      }
    }
    if (!Object.prototype.hasOwnProperty.call(st, 'tipsV2')) {
      dd.showTips = false;
      dd.tipsV2 = true;
    }
    dlcSettings = dd;
  }
} catch (e) { dlcSettings = defaultSettings(); }

function persistAll() {
  try {
    saveJSON(LS_STATS, dlcStats);
    saveJSON(LS_ACH, dlcAch);
    saveJSON(LS_SET, dlcSettings);
  } catch (e) { /* never throw */ }
}

function bumpStat(name, amt) {
  try {
    if (!isFinite(Number(dlcStats[name]))) { dlcStats[name] = 0; }
    dlcStats[name] += (isFinite(Number(amt)) ? Number(amt) : 1);
  } catch (e) { /* never throw */ }
}

/* ------------------------------------------------------------------ */
/* 3. Achievements (~15) + unlock toasts                               */
/* ------------------------------------------------------------------ */
/* Each def: id, name, desc, test(run, totals) -> boolean.
   `run` is the live per-run snapshot; `totals` is dlcStats. */
var ACH_DEFS = [
  { id: 'first-bite', name: 'First Bite', desc: 'Devour your first fish.', test: function (run) { return run.meals >= 1; } },
  { id: 'snack-attack', name: 'Snack Attack', desc: 'Eat 25 fish in one run.', test: function (run) { return run.meals >= 25; } },
  { id: 'apex-glutton', name: 'Apex Glutton', desc: 'Eat 80 fish in one run.', test: function (run) { return run.meals >= 80; } },
  { id: 'scorer-1k', name: 'Rising Predator', desc: 'Score 1,000 in one run.', test: function (run) { return run.score >= 1000; } },
  { id: 'scorer-5k', name: 'Terror of BS-07', desc: 'Score 5,000 in one run.', test: function (run) { return run.score >= 5000; } },
  { id: 'scorer-15k', name: 'Living Legend', desc: 'Score 15,000 in one run.', test: function (run) { return run.score >= 15000; } },
  { id: 'grow-2', name: 'Growth Spurt', desc: 'Reach shark level 2.', test: function (run) { return run.level >= 2; } },
  { id: 'grow-4', name: 'Hunter Prime', desc: 'Reach shark level 4.', test: function (run) { return run.level >= 4; } },
  { id: 'tinkerer', name: 'Lab Rat', desc: 'Install your first upgrade.', test: function (run) { return run.upgrades >= 1; } },
  { id: 'full-loadout', name: 'Full Arsenal', desc: 'Install 4 upgrades in one run.', test: function (run) { return run.upgrades >= 4; } },
  { id: 'boss-spotted', name: 'It Wakes', desc: 'Survive long enough to trigger the ROBO-KRAKEN alert.', test: function (run) { return run.bossSeen; } },
  { id: 'kraken-slayer', name: 'Kraken Slayer', desc: 'Defeat the ROBO-KRAKEN boss.', test: function (run) { return run.bossSlain; } },
  { id: 'second-heart', name: 'Nine Lives', desc: 'Cheat death with the Second Heart revive.', test: function (run, tot) { return tot.revivesUsed >= 1; } },
  { id: 'daily-diver', name: 'Daily Diver', desc: 'Finish a run with the Daily Challenge enabled.', test: function (run) { return run.dailyDone; } },
  { id: 'daredevil', name: 'Daredevil', desc: 'Dash 15 times in one run.', test: function (run) { return run.dashes >= 15; } }
];

var runUnlocks = [];

function isUnlocked(id) {
  try { return !!dlcAch[id]; } catch (e) { return false; }
}

function ensureToastLayer() {
  try {
    var layer = $('battlesharks2-dlc-toasts');
    if (layer) { return layer; }
    layer = mk('div', 'dlc-toast-layer', '');
    if (!layer) { return null; }
    layer.id = 'battlesharks2-dlc-toasts';
    document.body.appendChild(layer);
    return layer;
  } catch (e) { return null; }
}

function showToast(title, sub) {
  try {
    var layer = ensureToastLayer();
    if (!layer) { return; }
    while (layer.children.length >= 3) {
      try { layer.removeChild(layer.firstChild); } catch (e2) { break; }
    }
    var t = mk('div', 'dlc-toast', '');
    if (!t) { return; }
    var h = mk('div', 'dlc-toast-title', String(title));
    var p = mk('div', 'dlc-toast-sub', String(sub));
    if (h) { t.appendChild(h); }
    if (p) { t.appendChild(p); }
    layer.appendChild(t);
    window.setTimeout(function () {
      try {
        t.className += ' dlc-toast-out';
        window.setTimeout(function () {
          try { if (t.parentNode) { t.parentNode.removeChild(t); } } catch (e3) { /* noop */ }
        }, 450);
      } catch (e4) { /* noop */ }
    }, 3400);
  } catch (e) { /* never throw */ }
}

function feedStatus(msg) {
  /* Mirror important DLC events into the base game's feed when reachable. */
  try {
    if (typeof showNotification === 'function') {
      try { showNotification(String(msg)); } catch (e2) { /* base feed busy */ }
    }
  } catch (e) { /* never throw */ }
}

function unlockAchievement(id) {
  try {
    if (isUnlocked(id)) { return false; }
    var def = null;
    for (var i = 0; i < ACH_DEFS.length; i++) {
      if (ACH_DEFS[i].id === id) { def = ACH_DEFS[i]; break; }
    }
    if (!def) { return false; }
    try { dlcAch[id] = { t: Date.now() }; } catch (e2) { dlcAch[id] = { t: 0 }; }
    runUnlocks.push(def.name);
    persistAll();
    try { showToast('Achievement Unlocked', def.name + ' — ' + def.desc); } catch (e3) { /* toast optional */ }
    try { feedStatus('DLC: ' + def.name + ' unlocked!'); } catch (e4) { /* feed optional */ }
    refreshGuideList();
    return true;
  } catch (e) { return false; }
}

function checkAchievements() {
  try {
    for (var i = 0; i < ACH_DEFS.length; i++) {
      var def = ACH_DEFS[i];
      try {
        if (!isUnlocked(def.id) && def.test(runSnap, dlcStats)) {
          unlockAchievement(def.id);
        }
      } catch (e2) { /* one bad test must not kill the loop */ }
    }
  } catch (e) { /* never throw */ }
}

/* ------------------------------------------------------------------ */
/* 4. Per-run snapshot + 400ms event detection                         */
/* ------------------------------------------------------------------ */
function freshRunSnap() {
  return {
    active: false, score: 0, biomass: 0, debris: 0, mutagens: 0,
    level: 1, meals: 0, upgrades: 0, dashes: 0,
    bossSeen: false, bossSlain: false, reviveReady: true, reviveUsedRun: false,
    dailyOn: false, dailyDone: false,
    lastScore: 0, lastBiomass: 0, lastDebris: 0, lastMutagens: 0, lastLevel: 1
  };
}

var runSnap = freshRunSnap();
var origRandom = null;
var dailySeedInfo = '';

function readBaseNumbers() {
  /* Best-effort read of base state; never throws. */
  var out = { score: 0, biomass: 0, debris: 0, mutagens: 0, level: 1, upgrades: 0 };
  try {
    if (typeof state !== 'undefined' && state) {
      if (isFinite(Number(state.score))) { out.score = Number(state.score); }
      if (isFinite(Number(state.biomass))) { out.biomass = Number(state.biomass); }
      if (isFinite(Number(state.debris))) { out.debris = Number(state.debris); }
      if (isFinite(Number(state.mutagens))) { out.mutagens = Number(state.mutagens); }
      if (state.upgrades && typeof state.upgrades === 'object') {
        var n = 0;
        for (var k in state.upgrades) {
          try { if (state.upgrades[k]) { n++; } } catch (e2) { /* noop */ }
        }
        out.upgrades = n;
      }
    }
  } catch (e) { /* keep defaults */ }
  try {
    if (typeof player !== 'undefined' && player && isFinite(Number(player.level))) {
      out.level = Number(player.level);
    }
  } catch (e2) { /* keep default */ }
  return out;
}

function detectTick() {
  /* Runs on a 300-500ms interval; derives run events from base counters. */
  try {
    var live = false;
    try { live = !!(typeof state !== 'undefined' && state && state.running); } catch (e) { live = false; }
    if (!live) { return; }
    var cur;
    try { cur = readBaseNumbers(); } catch (e2) { return; }
    runSnap.active = true;
    runSnap.score = cur.score;
    runSnap.level = cur.level;
    runSnap.upgrades = cur.upgrades;

    /* Meals: biomass only grows when the shark eats (or devours). */
    try {
      if (cur.biomass > runSnap.lastBiomass) {
        var gained = cur.biomass - runSnap.lastBiomass;
        runSnap.meals += 1;
        runSnap.biomass = cur.biomass;
        bumpStat('totalMeals', 1);
        bumpStat('totalBiomass', gained);
      }
    } catch (e3) { /* noop */ }

    /* Pickups / kills surface through debris + mutagen deltas. */
    try {
      if (cur.debris > runSnap.lastDebris) { bumpStat('totalDebris', cur.debris - runSnap.lastDebris); }
      if (cur.mutagens > runSnap.lastMutagens) { bumpStat('totalMutagens', cur.mutagens - runSnap.lastMutagens); }
    } catch (e4) { /* noop */ }

    /* Score totals + best. */
    try {
      if (cur.score > runSnap.lastScore) {
        var ds = cur.score - runSnap.lastScore;
        if (ds > 0 && ds < 100000) { bumpStat('totalScore', ds); }
      }
      if (cur.score > dlcStats.bestScore) { dlcStats.bestScore = cur.score; }
    } catch (e5) { /* noop */ }

    /* Level best. */
    try {
      if (cur.level > dlcStats.bestLevel) { dlcStats.bestLevel = cur.level; }
    } catch (e6) { /* noop */ }

    /* Boss lifecycle (state flags owned by game.js). */
    try {
      if (typeof state !== 'undefined' && state) {
        if ((state.bossActive || state.bossSpawned) && !runSnap.bossSeen) {
          runSnap.bossSeen = true;
          bumpStat('bossesSeen', 1);
          try { showToast('DLC Intel', 'ROBO-KRAKEN detected. Good hunting.'); } catch (e7) { /* noop */ }
        }
        if (state.bossDefeated && !runSnap.bossSlain) {
          runSnap.bossSlain = true;
          bumpStat('bossesSlain', 1);
          try { showToast('Boss Down', '+BOSS BONUS secured by DLC tracker.'); } catch (e8) { /* noop */ }
        }
      }
    } catch (e9) { /* noop */ }

    runSnap.lastScore = cur.score;
    runSnap.lastBiomass = cur.biomass;
    runSnap.lastDebris = cur.debris;
    runSnap.lastMutagens = cur.mutagens;
    runSnap.lastLevel = cur.level;

    /* Reduce-motion assist: drain screenshake every tick when enabled. */
    try {
      if (dlcSettings.reduceMotion && typeof state !== 'undefined' && state) {
        if (isFinite(Number(state.cameraShake)) && state.cameraShake > 0) { state.cameraShake = 0; }
      }
    } catch (e10) { /* noop */ }

    try { checkAchievements(); } catch (e11) { /* noop */ }
    try { persistAll(); } catch (e12) { /* storage optional */ }
  } catch (e) { /* never throw */ }
}

/* ------------------------------------------------------------------ */
/* 5. ONE new safe mechanic: Second Heart (once-per-run revive)        */
/* ------------------------------------------------------------------ */
/* Intercepts lethal damage only. Non-lethal hits call straight through
   to the base function untouched, so balance is otherwise identical. */
var origDealDamage = null;

function lethalWouldKill(amount) {
  try {
    if (typeof player === 'undefined' || !player) { return false; }
    if (typeof state !== 'undefined' && state && state.shieldActive) { return false; }
    var hp = Number(player.health);
    var maxHp = Number(player.maxHealth) || 100;
    if (!isFinite(hp) || hp <= 0) { return false; }
    var dmg = Number(amount);
    if (!isFinite(dmg) || dmg <= 0) { return false; }
    var reduction = 1.0;
    try {
      if (typeof player !== 'undefined' && player && isFinite(Number(player.damageReduction))) {
        reduction = Number(player.damageReduction);
      }
    } catch (e) { reduction = 1.0; }
    return (hp - dmg * reduction) <= 0;
  } catch (e2) { return false; }
}

function doRevive() {
  try {
    runSnap.reviveReady = false;
    runSnap.reviveUsedRun = true;
    bumpStat('revivesUsed', 1);
    try {
      if (typeof player !== 'undefined' && player) {
        var maxHp = (isFinite(Number(player.maxHealth)) && Number(player.maxHealth) > 0)
          ? Number(player.maxHealth) : 100;
        player.health = Math.floor(maxHp * 0.5);
        try { player.vx = 0; player.vy = 0; } catch (e2) { /* noop */ }
      }
    } catch (e3) { /* noop */ }
    try {
      if (typeof state !== 'undefined' && state) { state.cameraShake = 0; }
    } catch (e4) { /* noop */ }
    try {
      if (typeof createExplosion === 'function' && typeof player !== 'undefined' && player) {
        try { createExplosion(player.x, player.y, '#7CFC00', 40); } catch (e5) { /* fx optional */ }
      }
    } catch (e6) { /* noop */ }
    try { showToast('Second Heart', 'Lethal hit absorbed — 50% hull restored (once per run).'); } catch (e7) { /* noop */ }
    try { feedStatus('DLC Second Heart absorbed a lethal hit!'); } catch (e8) { /* noop */ }
    try { updateDlcBar(); } catch (e9) { /* noop */ }
    try { checkAchievements(); persistAll(); } catch (e10) { /* noop */ }
  } catch (e) { /* never throw */ }
}

function installReviveHook() {
  try {
    if (typeof dealPlayerDamage !== 'function') { return; }
    if (origDealDamage) { return; }
    origDealDamage = dealPlayerDamage;
    var wrapped = function (amount) {
      try {
        var live = false;
        try { live = !!(typeof state !== 'undefined' && state && state.running && !state.dying); } catch (e0) { live = false; }
        if (live && runSnap.reviveReady && !runSnap.reviveUsedRun && lethalWouldKill(amount)) {
          try { doRevive(); } catch (e1) { /* fall through to base */ return origDealDamage(amount); }
          try { if (typeof updateStatsHUD === 'function') { updateStatsHUD(); } } catch (e2) { /* hud optional */ }
          return;
        }
      } catch (e3) { /* fall through to base on any doubt */ }
      return origDealDamage(amount);
    };
    try {
      dealPlayerDamage = wrapped;
      try { window.dealPlayerDamage = wrapped; } catch (e4) { /* window alias optional */ }
    } catch (e5) {
      /* Assignment failed (strict sandbox) — base game untouched. */
      origDealDamage = null;
    }
  } catch (e) { /* never throw */ }
}

/* ------------------------------------------------------------------ */
/* 6. Seeded daily challenge toggle                                    */
/* ------------------------------------------------------------------ */
function loadDailyRecord() {
  try { return loadJSON(LS_DAILY, {}); } catch (e) { return {}; }
}

function dailySeedForToday() {
  try { return 'battlesharks2-daily-' + todayKey(); } catch (e) { return 'battlesharks2-daily'; }
}

function installSeededRandom(seedStr) {
  try {
    if (origRandom) { return; }
    if (typeof Math === 'undefined' || typeof Math.random !== 'function') { return; }
    origRandom = Math.random;
    var rng = mulberry32(hashStr(String(seedStr)));
    dailySeedInfo = String(seedStr);
    try {
      Math.random = function () {
        try { return rng(); } catch (e) { return origRandom(); }
      };
    } catch (e2) { origRandom = null; }
  } catch (e) { /* never throw */ }
}

function restoreRandom() {
  try {
    if (origRandom && typeof Math !== 'undefined') {
      try { Math.random = origRandom; } catch (e2) { /* noop */ }
    }
  } catch (e) { /* noop */ }
  origRandom = null;
}

function setDaily(on) {
  try {
    dlcSettings.dailyOn = !!on;
    persistAll();
    try { updateDlcBar(); } catch (e2) { /* noop */ }
    try {
      showToast('Daily Challenge', dlcSettings.dailyOn
        ? 'ON — next run uses seed ' + todayKey() + ' (same seas for everyone today).'
        : 'OFF — next run uses chaotic seas again.');
    } catch (e3) { /* noop */ }
  } catch (e) { /* never throw */ }
}

function onRunStartDaily() {
  /* Called (via wrapper) whenever the base game resets state. */
  try {
    restoreRandom();
    dailySeedInfo = '';
    if (dlcSettings.dailyOn) {
      var seed = dailySeedForToday();
      installSeededRandom(seed);
      runSnap.dailyOn = true;
      try {
        var rec = loadDailyRecord();
        var dk = todayKey();
        if (!rec[dk]) { rec[dk] = { plays: 0, best: 0 }; }
        rec[dk].plays = (Number(rec[dk].plays) || 0) + 1;
        try { saveJSON(LS_DAILY, rec); } catch (e2) { /* noop */ }
        bumpStat('dailiesPlayed', 1);
      } catch (e3) { /* record optional */ }
    } else {
      runSnap.dailyOn = false;
    }
  } catch (e) { /* never throw */ }
}

function onRunEndDaily(finalScore) {
  try {
    restoreRandom();
    if (runSnap.dailyOn) {
      runSnap.dailyDone = true;
      bumpStat('dailiesCompleted', 1);
      try {
        var rec = loadDailyRecord();
        var dk = todayKey();
        if (!rec[dk]) { rec[dk] = { plays: 0, best: 0 }; }
        if (Number(finalScore) > (Number(rec[dk].best) || 0)) { rec[dk].best = Number(finalScore); }
        try { saveJSON(LS_DAILY, rec); } catch (e3) { /* noop */ }
      } catch (e4) { /* record optional */ }
    }
  } catch (e) { /* never throw */ }
}

/* ------------------------------------------------------------------ */
/* 7. Tutorial bar                                                     */
/* ------------------------------------------------------------------ */
var TIPS = [
  'Swim with MOUSE or WASD — your shark follows the cursor.',
  'Press E to open the R&D LAB and spend Biomass, Debris and Mutagens.',
  'Lasers need Cyber Debris — smash Mecha Sentinels and grab the gears.',
  'Jet Dash needs the Thruster mutation — then SPACE dashes through danger.',
  'Devour Cyber Divers and Sentinels whole for big Debris payouts.',
  'Mines drift down from the surface — never touch glowing ordnance.',
  'Level up by eating: each level adds +20 max health and size.',
  'The ROBO-KRAKEN arrives if you survive long enough. Keep moving.',
  'DLC: you carry ONE Second Heart per run — it eats a single lethal hit.',
  'DLC: press H any time for the illustrated Field Guide.'
];
var tipIdx = 0;
var tipTimer = null;

function ensureTutorialBar() {
  try {
    var bar = $('battlesharks2-dlc-tips');
    if (bar) { return bar; }
    var host = $('pauseOptionsHost');
    var vp = $('viewportContainer');
    bar = mk('div', 'dlc-tips', '');
    if (!bar) { return null; }
    bar.id = 'battlesharks2-dlc-tips';
    var label = mk('span', 'dlc-tips-label', 'TIP');
    var body = mk('span', 'dlc-tips-body', TIPS[0]);
    body.id = 'battlesharks2-dlc-tips-body';
    var hide = mk('button', 'dlc-tips-hide', 'hide');
    hide.type = 'button';
    hide.setAttribute('aria-label', 'Hide tutorial tips');
    try {
      hide.addEventListener('click', function () {
        try {
          dlcSettings.showTips = false;
          persistAll();
          applyTipsVisibility();
          updateDlcBar();
        } catch (e) { /* noop */ }
      });
    } catch (e2) { /* noop */ }
    bar.appendChild(label);
    bar.appendChild(body);
    bar.appendChild(hide);
    if (host) {
      try { host.appendChild(bar); return bar; } catch (e3) { /* fall through */ }
    }
    if (vp && vp.parentNode) {
      try { vp.parentNode.insertBefore(bar, vp); return bar; } catch (e3) { /* fall through */ }
    }
    try { document.body.appendChild(bar); } catch (e4) { return null; }
    return bar;
  } catch (e) { return null; }
}

function applyTipsVisibility() {
  try {
    var bar = $('battlesharks2-dlc-tips');
    if (!bar) { return; }
    var show = !!dlcSettings.showTips;
    bar.style.display = show ? '' : 'none';
  } catch (e) { /* noop */ }
}

function rotateTip() {
  try {
    if (!dlcSettings.showTips) { return; }
    var body = $('battlesharks2-dlc-tips-body');
    if (!body) { return; }
    tipIdx = (tipIdx + 1) % TIPS.length;
    body.textContent = TIPS[tipIdx];
  } catch (e) { /* noop */ }
}

/* ------------------------------------------------------------------ */
/* 8. H-key field guide                                                */
/* ------------------------------------------------------------------ */
var guideOpen = false;

var GUIDE_SECTIONS = [
  { h: 'Swim & Fight', rows: ['MOUSE / WASD — steer the shark', 'LEFT-CLICK / CTRL — fire lasers (needs Laser Cannon)', 'SPACE — jet dash (needs Jet Thruster)', 'E — open / close the R&D Lab', 'P or ESC — pause, M — mute, F — fullscreen'] },
  { h: 'Edible Prey', rows: ['Blue Fish / Tang / Puffer —- small Biomass + score', 'Shrimp / Crab — quick snacks, Crab hugs the floor', 'Octopus / Squid — big Biomass, Squid is fast', 'Eating heals you and fills the Growth bar'] },
  { h: 'Threats', rows: ['Naval Mine — huge damage, explodes on touch', 'Toxic Waste — drifts, burns on contact', 'Cyber Diver / Mecha Sentinel — shoot back, but EDIBLE', 'ROBO-KRAKEN — rams you; lasers + rams wear it down'] },
  { h: 'Workshop (E)', rows: ['Laser Cannon — 20 Debris', 'Jet Thruster — 30 Debris + 10 Biomass', 'Plasma Shield — 40 Debris + 1 Mutagen (blocks one hit)', 'Electric / Acid / Scales / Missiles — see Lab cards'] },
  { h: 'DLC Systems', rows: ['Second Heart — absorbs ONE lethal hit per run, restores 50%', 'Daily Challenge — seeded identical seas for everyone, one seed per day', 'Achievements — 15 hunts tracked below, progress is saved', 'Reduce Motion — kills screenshake; High Contrast — bright HUD'] }
];

function ensureGuide() {
  try {
    var g = $('battlesharks2-dlc-guide');
    if (g) { return g; }
    g = mk('div', 'dlc-guide hidden-dlc', '');
    if (!g) { return null; }
    g.id = 'battlesharks2-dlc-guide';
    g.setAttribute('role', 'dialog');
    g.setAttribute('aria-label', 'BattleSharks 2 field guide');
    var inner = mk('div', 'dlc-guide-inner', '');
    var title = mk('h2', 'dlc-guide-title', 'Field Guide  (H to close)');
    inner.appendChild(title);
    for (var s = 0; s < GUIDE_SECTIONS.length; s++) {
      var sec = GUIDE_SECTIONS[s];
      var h = mk('h3', 'dlc-guide-h', sec.h);
      inner.appendChild(h);
      var ul = document.createElement('ul');
      ul.className = 'dlc-guide-ul';
      for (var r = 0; r < sec.rows.length; r++) {
        var li = mk('li', '', sec.rows[r]);
        ul.appendChild(li);
      }
      inner.appendChild(ul);
    }
    var ah = mk('h3', 'dlc-guide-h', 'Achievements');
    inner.appendChild(ah);
    var alist = mk('ul', 'dlc-guide-ul', '');
    alist.id = 'battlesharks2-dlc-ach-list';
    inner.appendChild(alist);
    var close = mk('button', 'dlc-guide-close', 'Close (H)');
    close.type = 'button';
    try {
      close.addEventListener('click', function () { try { toggleGuide(false); } catch (e) { /* noop */ } });
    } catch (e2) { /* noop */ }
    inner.appendChild(close);
    g.appendChild(inner);
    try {
      g.addEventListener('click', function (ev) {
        try { if (ev.target === g) { toggleGuide(false); } } catch (e3) { /* noop */ }
      });
    } catch (e4) { /* noop */ }
    document.body.appendChild(g);
    refreshGuideList();
    return g;
  } catch (e) { return null; }
}

function refreshGuideList() {
  try {
    var ul = $('battlesharks2-dlc-ach-list');
    if (!ul) { return; }
    while (ul.firstChild) { try { ul.removeChild(ul.firstChild); } catch (e) { break; } }
    for (var i = 0; i < ACH_DEFS.length; i++) {
      var def = ACH_DEFS[i];
      var done = isUnlocked(def.id);
      var li = mk('li', done ? 'dlc-ach-done' : 'dlc-ach-todo', (done ? '[x] ' : '[ ] ') + def.name + ' — ' + def.desc);
      if (li) { ul.appendChild(li); }
    }
  } catch (e) { /* noop */ }
}

function toggleGuide(force) {
  try {
    var want = (typeof force === 'boolean') ? force : !guideOpen;
    var g = ensureGuide();
    if (!g) { return; }
    guideOpen = want;
    if (want) {
      try { refreshGuideList(); } catch (e2) { /* noop */ }
      g.classList.remove('hidden-dlc');
    } else {
      if (!g.classList.contains('hidden-dlc')) { g.classList.add('hidden-dlc'); }
    }
  } catch (e) { /* noop */ }
}

function installGuideKey() {
  try {
    document.addEventListener('keydown', function (ev) {
      try {
        if (!ev || ev.defaultPrevented) { return; }
        var tag = '';
        try { tag = (ev.target && ev.target.tagName) ? String(ev.target.tagName).toUpperCase() : ''; } catch (e2) { tag = ''; }
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') { return; }
        var key = '';
        try { key = String(ev.key || '').toLowerCase(); } catch (e3) { key = ''; }
        if (key === 'h') {
          try { toggleGuide(); } catch (e4) { /* noop */ }
        }
      } catch (e5) { /* never throw from a listener */ }
    });
  } catch (e) { /* noop */ }
}

/* ------------------------------------------------------------------ */
/* 9. Settings toggles + DLC status bar                                */
/* ------------------------------------------------------------------ */
function applyContrast() {
  try {
    var on = !!dlcSettings.highContrast;
    try {
      if (document.body) { document.body.classList.toggle('dlc-high-contrast', on); }
    } catch (e2) { /* noop */ }
    try {
      var c = $('gameCanvas');
      if (c) { c.classList.toggle('dlc-high-contrast-canvas', on); }
    } catch (e3) { /* noop */ }
  } catch (e) { /* noop */ }
}

function dlcBarText() {
  try {
    var parts = [];
    parts.push(runSnap.reviveReady ? 'SecondHeart: READY' : 'SecondHeart: spent');
    parts.push('Daily: ' + (dlcSettings.dailyOn ? todayKey() : 'off'));
    var n = 0;
    try {
      for (var i = 0; i < ACH_DEFS.length; i++) { if (isUnlocked(ACH_DEFS[i].id)) { n++; } }
    } catch (e2) { /* noop */ }
    parts.push('Ach: ' + n + '/' + ACH_DEFS.length);
    return parts.join('  ·  ');
  } catch (e) { return 'DLC ready'; }
}

function updateDlcBar() {
  try {
    var bar = $('battlesharks2-dlc-bar');
    if (bar) {
      var label = bar.querySelector('[data-dlc-status]');
      if (label) { label.textContent = dlcBarText(); }
      var btns = bar.querySelectorAll('button[data-dlc-toggle]');
      for (var i = 0; i < btns.length; i++) {
        try {
          var b = btns[i];
          var what = b.getAttribute('data-dlc-toggle');
          if (what === 'daily') { b.textContent = 'Daily: ' + (dlcSettings.dailyOn ? 'ON' : 'OFF'); }
          else if (what === 'motion') { b.textContent = 'Motion: ' + (dlcSettings.reduceMotion ? 'CALM' : 'FULL'); }
          else if (what === 'contrast') { b.textContent = 'Contrast: ' + (dlcSettings.highContrast ? 'HIGH' : 'STD'); }
          else if (what === 'tips') { b.textContent = 'Tips: ' + (dlcSettings.showTips ? 'ON' : 'OFF'); }
        } catch (e2) { /* one bad button must not kill the bar */ }
      }
    }
  } catch (e) { /* noop */ }
}

function makeToggleBtn(what, text) {
  var b = null;
  try {
    b = mk('button', 'dlc-bar-btn', text);
    if (!b) { return null; }
    b.type = 'button';
    b.setAttribute('data-dlc-toggle', what);
    b.addEventListener('click', function () {
      try {
        if (what === 'daily') { setDaily(!dlcSettings.dailyOn); }
        else if (what === 'motion') {
          dlcSettings.reduceMotion = !dlcSettings.reduceMotion;
          persistAll();
          updateDlcBar();
        } else if (what === 'contrast') {
          dlcSettings.highContrast = !dlcSettings.highContrast;
          persistAll();
          try { applyContrast(); } catch (e2) { /* noop */ }
          updateDlcBar();
        } else if (what === 'tips') {
          dlcSettings.showTips = !dlcSettings.showTips;
          persistAll();
          try { ensureTutorialBar(); applyTipsVisibility(); } catch (e3) { /* noop */ }
          updateDlcBar();
        } else if (what === 'guide') {
          toggleGuide(true);
        }
      } catch (e4) { /* never throw from a listener */ }
    });
  } catch (e) { return null; }
  return b;
}

function ensureDlcBar() {
  try {
    if ($('battlesharks2-dlc-bar')) { updateDlcBar(); return; }
    var host = $('pauseOptionsHost');
    var row = null;
    try {
      var rows = document.querySelectorAll('.action-row');
      if (rows && rows.length) { row = rows[rows.length - 1]; }
    } catch (e2) { row = null; }
    var bar = mk('div', 'dlc-bar', '');
    if (!bar) { return; }
    bar.id = 'battlesharks2-dlc-bar';
    var status = mk('span', 'dlc-bar-status', dlcBarText());
    status.setAttribute('data-dlc-status', '1');
    bar.appendChild(status);
    var defs = [
      ['guide', 'Guide (H)'], ['daily', 'Daily: OFF'], ['motion', 'Motion: FULL'],
      ['contrast', 'Contrast: STD'], ['tips', 'Tips: OFF']
    ];
    for (var i = 0; i < defs.length; i++) {
      var btn = makeToggleBtn(defs[i][0], defs[i][1]);
      if (btn) { bar.appendChild(btn); }
    }
    if (host) {
      try { host.appendChild(bar); } catch (e3) { /* fall through */ }
    } else if (row && row.parentNode) {
      try { row.parentNode.insertBefore(bar, row.nextSibling); } catch (e3) {
        try { document.body.appendChild(bar); } catch (e4) { /* noop */ }
      }
    } else {
      try { document.body.appendChild(bar); } catch (e5) { /* noop */ }
    }
    updateDlcBar();
  } catch (e) { /* noop */ }
}

/* ------------------------------------------------------------------ */
/* 10. Run report on the game-over screen                               */
/* ------------------------------------------------------------------ */
function clearRunReport() {
  try {
    var old = $('battlesharks2-dlc-report');
    if (old && old.parentNode) { try { old.parentNode.removeChild(old); } catch (e2) { /* noop */ } }
  } catch (e) { /* noop */ }
}

function injectRunReport() {
  try {
    clearRunReport();
    var screen = $('gameOverScreen');
    if (!screen) { return; }
    var box = mk('div', 'dlc-report', '');
    if (!box) { return; }
    box.id = 'battlesharks2-dlc-report';
    var title = mk('h3', 'dlc-report-title', 'DLC Run Report');
    box.appendChild(title);
    var lines = [];
    try {
      lines.push('Score (run): ' + runSnap.score);
      lines.push('Meals (run): ' + runSnap.meals + '  ·  Level: ' + runSnap.level);
      lines.push('Upgrades: ' + runSnap.upgrades + '  ·  Dashes: ' + runSnap.dashes);
      lines.push('Boss: ' + (runSnap.bossSlain ? 'SLAIN' : (runSnap.bossSeen ? 'seen' : 'not met')));
      lines.push('Second Heart: ' + (runSnap.reviveUsedRun ? 'USED' : (runSnap.reviveReady ? 'unused' : 'spent')));
      lines.push('Daily: ' + (runSnap.dailyOn ? ('seed ' + todayKey()) : 'off'));
      var n = 0;
      for (var i = 0; i < ACH_DEFS.length; i++) { if (isUnlocked(ACH_DEFS[i].id)) { n++; } }
      lines.push('Achievements: ' + n + '/' + ACH_DEFS.length);
      if (runUnlocks.length) { lines.push('Unlocked this run: ' + runUnlocks.join(', ')); }
      lines.push('All-time best (DLC): ' + dlcStats.bestScore + '  ·  Runs: ' + dlcStats.runs);
    } catch (e2) { lines.push('Report unavailable.'); }
    for (var l = 0; l < lines.length; l++) {
      var p = mk('p', 'dlc-report-line', lines[l]);
      if (p) { box.appendChild(p); }
    }
    try { screen.appendChild(box); } catch (e3) { /* screen busy */ }
  } catch (e) { /* noop */ }
}

/* ------------------------------------------------------------------ */
/* 11. Hidden-tab render pause (renderer reachable only)               */
/* ------------------------------------------------------------------ */
var tabHidden = false;
var origRender = null;

function installTabPause() {
  try {
    if (typeof render !== 'function') { return; }
    if (origRender) { return; }
    origRender = render;
    var wrapped = function (timestamp) {
      try {
        if (tabHidden) { return; }
      } catch (e2) { /* fall through on doubt */ }
      return origRender(timestamp);
    };
    try {
      render = wrapped;
      try { window.render = wrapped; } catch (e3) { /* alias optional */ }
    } catch (e4) { origRender = null; }
  } catch (e) { /* never throw */ }
  try {
    document.addEventListener('visibilitychange', function () {
      try { tabHidden = !!document.hidden; } catch (e5) { tabHidden = false; }
    });
  } catch (e6) { /* listener optional */ }
}

/* ------------------------------------------------------------------ */
/* 12. Lifecycle wrappers (call-through, reset/run bookkeeping)       */
/* ------------------------------------------------------------------ */
function snapshotBaselines() {
  try {
    var cur = readBaseNumbers();
    runSnap.lastScore = cur.score;
    runSnap.lastBiomass = cur.biomass;
    runSnap.lastDebris = cur.debris;
    runSnap.lastMutagens = cur.mutagens;
    runSnap.lastLevel = cur.level;
  } catch (e) { /* noop */ }
}

function onRunStartCommon() {
  try {
    var keepDaily = runSnap.dailyOn;
    var wasActive = runSnap.active;
    runSnap = freshRunSnap();
    runSnap.dailyOn = keepDaily && !wasActive ? keepDaily : dlcSettings.dailyOn;
    runUnlocks = [];
    try { bumpStat('runs', 1); } catch (e2) { /* noop */ }
    try { onRunStartDaily(); } catch (e3) { /* seed optional */ }
    try { snapshotBaselines(); } catch (e4) { /* noop */ }
    try { clearRunReport(); } catch (e5) { /* noop */ }
    try { updateDlcBar(); } catch (e6) { /* noop */ }
    try { persistAll(); } catch (e7) { /* noop */ }
  } catch (e) { /* never throw */ }
}

function wrapGlobal(name, before, after) {
  try {
    if (typeof window === 'undefined') { return; }
    var orig = null;
    try { orig = window[name]; } catch (e2) { return; }
    if (typeof orig !== 'function') { return; }
    try {
      if (orig.__dlcWrapped) { return; }
    } catch (e3) { /* noop */ }
    var wrapped = function () {
      var args = arguments;
      var self = this;
      try { if (typeof before === 'function') { before(); } } catch (e4) { /* noop */ }
      var out = null;
      try { out = orig.apply(self, args); } catch (e5) { /* base threw: still run after */ }
      try { if (typeof after === 'function') { after(); } } catch (e6) { /* noop */ }
      return out;
    };
    try { wrapped.__dlcWrapped = true; } catch (e7) { /* noop */ }
    try {
      window[name] = wrapped;
      try {
        /* Plain assignment keeps the global-lexical binding in sync where possible. */
        if (name === 'resetGameState' && typeof resetGameState === 'function') { resetGameState = wrapped; }
        if (name === 'gameOver' && typeof gameOver === 'function') { gameOver = wrapped; }
        if (name === 'triggerDash' && typeof triggerDash === 'function') { triggerDash = wrapped; }
        if (name === 'destroyEnemy' && typeof destroyEnemy === 'function') { destroyEnemy = wrapped; }
      } catch (e8) { /* lexical sync optional */ }
    } catch (e9) { /* leave base untouched */ }
  } catch (e) { /* never throw */ }
}

function installLifecycleHooks() {
  try {
    wrapGlobal('resetGameState', function () {
      /* before: nothing — base owns the reset */
    }, function () {
      try { onRunStartCommon(); } catch (e) { /* noop */ }
    });

    wrapGlobal('gameOver', null, function () {
      try {
        var finalScore = 0;
        try {
          if (typeof state !== 'undefined' && state && isFinite(Number(state.score))) {
            finalScore = Number(state.score);
          }
        } catch (e2) { /* noop */ }
        try { onRunEndDaily(finalScore); } catch (e3) { /* noop */ }
        try {
          if (finalScore > dlcStats.bestScore) { dlcStats.bestScore = finalScore; }
        } catch (e4) { /* noop */ }
        try { checkAchievements(); } catch (e5) { /* final check */ }
        try { persistAll(); } catch (e6) { /* noop */ }
        try {
          window.setTimeout(function () {
            try { injectRunReport(); } catch (e7) { /* screen optional */ }
          }, 60);
        } catch (e8) { /* timer optional */ }
      } catch (e9) { /* never throw */ }
    });

    wrapGlobal('triggerDash', null, function () {
      try {
        var live = false;
        try { live = !!(typeof state !== 'undefined' && state && state.running); } catch (e2) { live = false; }
        if (live) {
          runSnap.dashes += 1;
          bumpStat('totalDashes', 1);
        }
      } catch (e3) { /* noop */ }
    });

    wrapGlobal('destroyEnemy', null, function () {
      try {
        var live = false;
        try { live = !!(typeof state !== 'undefined' && state && state.running); } catch (e2) { live = false; }
        if (live) { bumpStat('totalKills', 1); }
      } catch (e3) { /* noop */ }
    });

    wrapGlobal('buyUpgrade', null, function () {
      try {
        var live = false;
        try { live = !!(typeof state !== 'undefined' && state && state.running); } catch (e2) { live = false; }
        if (live) { bumpStat('upgradesInstalled', 1); }
      } catch (e3) { /* noop */ }
    });
  } catch (e) { /* never throw */ }
}

/* ------------------------------------------------------------------ */
/* 13. DLC stylesheet                                                  */
/* ------------------------------------------------------------------ */
function injectCss() {
  try {
    if ($('battlesharks2-dlc-style')) { return; }
    var css = [
      '.dlc-toast-layer{position:fixed;right:10px;top:52px;z-index:9999;display:flex;flex-direction:column;gap:6px;max-width:min(300px,78vw);pointer-events:none;}',
      '.dlc-toast{background:rgba(6,10,20,.94);border:1px solid rgba(0,242,254,.55);border-radius:10px;padding:10px 12px;color:#e2e8f0;font:12px/1.45 system-ui,sans-serif;box-shadow:0 0 18px rgba(0,242,254,.35);}',
      '.dlc-toast-title{font-weight:800;color:#00f2fe;letter-spacing:.04em;margin-bottom:2px;}',
      '.dlc-toast-sub{color:#cbd5e1;}',
      '.dlc-toast-out{opacity:0;transition:opacity .4s;}',
      '.dlc-tips{display:flex;gap:8px;align-items:center;background:rgba(6,10,20,.85);border:1px solid rgba(139,92,246,.5);border-radius:8px;padding:6px 10px;margin:6px auto;max-width:1000px;color:#cbd5e1;font:12px/1.4 system-ui,sans-serif;}',
      '.dlc-tips-label{background:#8b5cf6;color:#fff;font-weight:800;font-size:10px;border-radius:4px;padding:2px 6px;}',
      '.dlc-tips-body{flex:1;}',
      '.dlc-tips-hide{background:none;border:1px solid #475569;color:#94a3b8;border-radius:4px;font-size:11px;cursor:pointer;}',
      '.dlc-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:rgba(6,10,20,.7);border:1px solid rgba(0,242,254,.3);border-radius:8px;padding:6px 10px;margin:6px auto;max-width:1000px;color:#cbd5e1;font:12px/1.4 system-ui,sans-serif;}',
      '.dlc-bar-status{flex:1;min-width:180px;}',
      '.dlc-bar-btn{background:#0b1626;border:1px solid rgba(0,242,254,.5);color:#a5f3fc;border-radius:6px;padding:4px 8px;font-size:11px;cursor:pointer;}',
      '.dlc-guide{position:fixed;inset:0;z-index:9998;background:rgba(2,6,12,.8);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;}',
      '.hidden-dlc{display:none!important;}',
      '.dlc-guide-inner{background:#0a1220;border:1px solid rgba(0,242,254,.5);border-radius:12px;max-width:560px;width:100%;max-height:85vh;overflow-y:auto;padding:18px 20px;color:#e2e8f0;font:13px/1.55 system-ui,sans-serif;}',
      '.dlc-guide-title{color:#00f2fe;margin:0 0 8px;font-size:18px;}',
      '.dlc-guide-h{color:#a5f3fc;margin:12px 0 4px;font-size:14px;}',
      '.dlc-guide-ul{margin:0 0 6px 18px;padding:0;}',
      '.dlc-ach-done{color:#7CFC00;}',
      '.dlc-ach-todo{color:#94a3b8;}',
      '.dlc-guide-close{background:#8b5cf6;color:#fff;border:none;border-radius:6px;padding:8px 16px;font-size:13px;cursor:pointer;margin-top:10px;}',
      '.dlc-report{background:rgba(6,10,20,.9);border:1px solid rgba(139,92,246,.55);border-radius:10px;padding:10px 14px;margin-top:12px;max-width:440px;color:#cbd5e1;font:12px/1.5 system-ui,sans-serif;text-align:left;}',
      '.dlc-report-title{color:#c4b5fd;margin:0 0 6px;font-size:14px;}',
      '.dlc-report-line{margin:2px 0;}',
      '.dlc-high-contrast .hud,.dlc-high-contrast .dlc-bar,.dlc-high-contrast .dlc-tips{background:#000!important;border-color:#fff!important;color:#fff!important;}',
      '.dlc-high-contrast-canvas{filter:contrast(1.25) saturate(1.3)!important;}'
    ].join('\n');
    var el = document.createElement('style');
    el.id = 'battlesharks2-dlc-style';
    el.type = 'text/css';
    try {
      el.appendChild(document.createTextNode(css));
    } catch (e2) {
      try { el.styleSheet.cssText = css; } catch (e3) { return; }
    }
    var head = null;
    try { head = document.head || document.getElementsByTagName('head')[0]; } catch (e4) { head = null; }
    if (head) {
      try { head.appendChild(el); } catch (e5) { /* noop */ }
    } else {
      try { document.documentElement.appendChild(el); } catch (e6) { /* noop */ }
    }
  } catch (e) { /* noop */ }
}

/* ------------------------------------------------------------------ */
/* 14. Boot                                                            */
/* ------------------------------------------------------------------ */
function boot() {
  try {
    try { injectCss(); } catch (e) { /* cosmetics optional */ }
    try { ensureTutorialBar(); applyTipsVisibility(); } catch (e2) { /* noop */ }
    try { ensureDlcBar(); } catch (e3) { /* noop */ }
    try { applyContrast(); } catch (e4) { /* noop */ }
    try { installGuideKey(); } catch (e5) { /* noop */ }
    try { installReviveHook(); } catch (e6) { /* combat hook optional */ }
    try { installTabPause(); } catch (e7) { /* render hook optional */ }
    try { installLifecycleHooks(); } catch (e8) { /* lifecycle hooks optional */ }
    try { snapshotBaselines(); } catch (e9) { /* noop */ }
    try {
      window.setInterval(function () {
        try { detectTick(); } catch (e10) { /* never throw from timer */ }
      }, 400);
    } catch (e11) { /* timer optional */ }
    try {
      tipTimer = window.setInterval(function () {
        try { rotateTip(); } catch (e12) { /* noop */ }
      }, 6000);
    } catch (e13) { /* tips rotation optional */ }
    try { updateDlcBar(); } catch (e14) { /* noop */ }
  } catch (e) { /* boot must never break the base game */ }
}

try {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      try { boot(); } catch (e) { /* noop */ }
    });
  } else {
    boot();
  }
} catch (e) { /* noop */ }

})();



