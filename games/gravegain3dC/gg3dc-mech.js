/* gg3dc-mech.js — GraveGain 3dC companion mechanic DLC (classic script).
 * Install: <script src="gg3dc-mech.js" defer><\/script> AFTER main.js in index.html.
 * Read-only wrt game state: polls DOM + localStorage only, writes only its own
 * overlay nodes + its own localStorage keys. Never touches game vars or nodes.
 * Mechanic: STREAK COMBO + CLEAN-KILL weak-point bonus + SECOND-WIND revive callout.
 */
(function () {
'use strict';

var DLC_KEY = 'gg3dc_mech_v1';
var POLL_MS = 400;
var COMBO_WINDOW_MS = 8000;
var COMBO_TIERS = [[3, 2], [5, 3], [8, 5]];
var LOW_HP_ARM = 25;
var WIND_RECOVER = 60;
var TOAST_MS = 5200;

/* ---------- tiny safe helpers (all guarded, never throw) ---------- */
function isFn(f) { try { return typeof f === 'function'; } catch (e) { return false; } }
function isNum(n) { try { return typeof n === 'number' && isFinite(n); } catch (e) { return false; } }
function isStr(s) { try { return typeof s === 'string'; } catch (e) { return false; } }
function $(id) {
  try {
    if (typeof document === 'undefined' || !isFn(document.getElementById)) return null;
    return document.getElementById(id);
  } catch (e) { return null; }
}
function textOf(el) {
  try { return (el && isStr(el.textContent)) ? el.textContent : ''; } catch (e) { return ''; }
}
function numOf(id, fallback) {
  try {
    var t = textOf($(id)).replace(/[^0-9-]/g, '');
    var n = parseInt(t, 10);
    return isNum(n) ? n : fallback;
  } catch (e) { return fallback; }
}
function hidden(el) {
  try { return !!(el && el.classList && el.classList.contains('hidden')); } catch (e) { return true; }
}
function now() { try { return Date.now(); } catch (e) { return 0; } }
function on(elm, ev, fn) {
  try {
    if (elm && isFn(elm.addEventListener) && isFn(fn)) elm.addEventListener(ev, fn, { passive: true });
  } catch (e) { /* silent */
  }
}

/* ---------- persistent store (own key only) ---------- */
function defaultStore() {
  return {
    v: 1, seenTutorial: false, runs: 0,
    totalKills: 0, bestCombo: 0, combosBanked: 0, cleanKills: 0,
    secondWinds: 0, marksmanRuns: 0, pushesCleared: 0, weapons: {}, mapsSeen: {},
    ach: {}, lastReport: ''
  };
}
function loadStore() {
  try {
    var raw = null;
    try {
      if (typeof localStorage === 'undefined') return defaultStore();
      raw = localStorage.getItem(DLC_KEY);
    } catch (e) { return defaultStore(); }
    if (!raw) return defaultStore();
    var p = JSON.parse(raw);
    if (!p || typeof p !== 'object') return defaultStore();
    var d = defaultStore();
    for (var k in d) {
      try { if (typeof p[k] !== 'undefined') d[k] = p[k]; } catch (e) { /* keep default */ }
    }
    if (!d.ach || typeof d.ach !== 'object') d.ach = {};
    if (!d.mapsSeen || typeof d.mapsSeen !== 'object') d.mapsSeen = {};
    return d;
  } catch (e) { return defaultStore(); }
}
function saveStore(s) {
  try {
    if (typeof localStorage === 'undefined') return;
    try { localStorage.setItem(DLC_KEY, JSON.stringify(s)); } catch (e) { /* silent */ }
  } catch (e) { /* silent */ }
}

/* ---------- overlay UI (own nodes only) ---------- */
var toastBox = null;
var comboBadge = null;
function css(elm, styles) {
  try {
    if (!elm || !elm.style) return;
    for (var k in styles) {
      try { elm.style[k] = styles[k]; } catch (e) { /* next prop */ }
    }
  } catch (e) { /* silent */ }
}
function ensureUI() {
  try {
    if (typeof document === 'undefined' || !document.body) return false;
    if (!toastBox) {
      toastBox = document.createElement('div');
      try { toastBox.id = 'gg3dc-toasts'; } catch (e) { /* silent */ }
      css(toastBox, {
        position: 'fixed', right: '12px', bottom: '110px', zIndex: '9999',
        display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '320px',
        pointerEvents: 'none', fontFamily: 'Verdana,sans-serif'
      });
      try { document.body.appendChild(toastBox); } catch (e) { return false; }
    }
    if (!comboBadge) {
      comboBadge = document.createElement('div');
      try { comboBadge.id = 'gg3dc-combo'; } catch (e) { /* silent */ }
      try { comboBadge.setAttribute('aria-live', 'polite'); } catch (e) { /* silent */ }
      css(comboBadge, {
        position: 'fixed', left: '50%', top: '64px', zIndex: '9998',
        transform: 'translateX(-50%)', padding: '4px 14px', borderRadius: '14px',
        background: 'rgba(10,12,20,.72)', color: '#ffd257', display: 'none',
        fontFamily: 'Verdana,sans-serif', fontSize: '15px', fontWeight: '700',
        letterSpacing: '.06em', pointerEvents: 'none', border: '1px solid #ffd25755'
      });
      try { document.body.appendChild(comboBadge); } catch (e) { /* silent */ }
    }
    return true;
  } catch (e) { return false; }
}
function toast(msg, accent) {
  try {
    if (!ensureUI() || !isStr(msg) || !msg) return;
    var div = document.createElement('div');
    css(div, {
      background: 'rgba(8,10,16,.88)', color: '#fff', padding: '9px 12px',
      borderRadius: '10px', fontSize: '13px', lineHeight: '1.35',
      borderLeft: '4px solid ' + (accent || '#5865f2'), pointerEvents: 'none'
    });
    try { div.textContent = msg; } catch (e) { return; }
    try { toastBox.appendChild(div); } catch (e) { return; }
    while (toastBox.children.length > 4) {
      try { toastBox.removeChild(toastBox.firstChild); } catch (e) { break; }
    }
    window.setTimeout(function () {
      try { if (div.parentNode === toastBox) toastBox.removeChild(div); } catch (e) { /* gone */ }
    }, TOAST_MS);
  } catch (e) { /* silent */ }
}
function paintCombo(count, mult) {
  try {
    if (!ensureUI()) return;
    if (!isNum(count) || count < 2) {
      try { comboBadge.style.display = 'none'; } catch (e) { /* silent */ }
      return;
    }
    try {
      comboBadge.textContent = 'STREAK x' + count + (mult > 1 ? '  ·  BONUS x' + mult : '');
      comboBadge.style.display = 'block';
    } catch (e) { /* silent */ }
  } catch (e) { /* silent */ }
}
function hideCombo() { try { paintCombo(0, 1); } catch (e) { /* silent */ } }

/* ---------- run report line (own node inside #overlay menu) ---------- */
var reportEl = null;
function ensureReport() {
  try {
    var overlay = $('overlay');
    if (!overlay || !isFn(document.createElement)) return null;
    if (!reportEl || reportEl.parentNode !== overlay) {
      reportEl = document.createElement('p');
      try { reportEl.id = 'gg3dc-run-report'; } catch (e) { /* silent */ }
      css(reportEl, {
        marginTop: '10px', fontSize: '13px', color: '#9fe8ff',
        fontFamily: 'Verdana,sans-serif'
      });
      try { overlay.appendChild(reportEl); } catch (e) { return null; }
    }
    return reportEl;
  } catch (e) { return null; }
}
function paintReport(s) {
  try {
    var el = ensureReport();
    if (!el) {
      try { if (s && s.lastReport) toast(s.lastReport, '#2ebd6b'); } catch (e) { /* silent */ }
      return;
    }
    try { el.textContent = s.lastReport || ''; } catch (e) { /* silent */ }
  } catch (e) { /* silent */ }
}

/* ---------- achievements (10) ---------- */
var ACH = [
  { id: 'first-blood', name: 'First Blood', desc: 'Score your first tracked kill.' },
  { id: 'streak-3', name: 'Warming Up', desc: 'Reach a 3-kill streak.' },
  { id: 'streak-5', name: 'Unstoppable', desc: 'Reach a 5-kill streak (BONUS x3).' },
  { id: 'streak-8', name: 'GraveGain Legend', desc: 'Reach an 8-kill streak (BONUS x5).' },
  { id: 'clean-kill', name: 'Weak Point', desc: 'Land a kill at full HP: weak-point bonus.' },
  { id: 'second-wind', name: 'Second Wind', desc: 'Recover from low HP without dying.' },
  { id: 'marksman', name: 'Marksman', desc: '5 kills in a run without taking damage.' },
  { id: 'survivor-10', name: 'Survivor', desc: '10 kills in a single run.' },
  { id: 'scrapper', name: 'Scrapper', desc: 'Hold 10+ field scrap in one run.' },
  { id: 'tourist', name: 'Dimension Tourist', desc: 'Fight on 3 different arenas.' }
];
function unlock(s, id) {
  try {
    if (!s || !s.ach || s.ach[id]) return false;
    var def = null;
    try {
      for (var i = 0; i < ACH.length; i++) {
        if (ACH[i].id === id) { def = ACH[i]; break; }
      }
    } catch (e) { def = null; }
    s.ach[id] = now();
    try { saveStore(s); } catch (e) { /* silent */ }
    try { toast('Achievement: ' + (def ? def.name : id) + ' — ' + (def ? def.desc : ''), '#ffd257'); } catch (e) { /* silent */ }
    return true;
  } catch (e) { return false; }
}

/* ---------- game-state readers (DOM + localStorage only) ---------- */
function readGame() {
  var g = { kills: -1, hp: -1, maxHp: 100, lives: -1, scrap: -1, mode: '', map: '', inMenu: true, objective: '' };
  try { g.kills = numOf('score-val', -1); } catch (e) { /* silent */ }
  try { g.hp = numOf('hp-val', -1); } catch (e) { /* silent */ }
  try {
    var bar = $('hp-bar');
    var m = bar ? parseInt(bar.max, 10) : NaN;
    g.maxHp = isNum(m) && m > 0 ? m : 100;
  } catch (e) { /* silent */ }
  try { g.lives = numOf('lives-val', -1); } catch (e) { /* silent */ }
  try { g.scrap = numOf('field-scrap', -1); } catch (e) { /* silent */ }
  try { g.mode = textOf($('mode-label')).toUpperCase(); } catch (e) { /* silent */ }
  try { g.map = textOf($('map-label')); } catch (e) { /* silent */ }
  try { g.objective = textOf($('campaign-objective')); } catch (e) { /* silent */ }
  try { g.inMenu = !hidden($('overlay')); } catch (e) { g.inMenu = true; }
  return g;
}

/* ---------- core mechanic: streak combo + weak-point + second wind ---------- */
function tierFor(streak) {
  try {
    var mult = 1;
    for (var i = 0; i < COMBO_TIERS.length; i++) {
      if (streak >= COMBO_TIERS[i][0]) mult = COMBO_TIERS[i][1];
    }
    return mult;
  } catch (e) { return 1; }
}
function makeRun() {
  return {
    kills: 0, bestStreak: 0, banked: 0, clean: 0,
    tookDamage: false, winds: 0, windArmed: false, maxScrap: 0
  };
}
var S = loadStore();
var R = makeRun();
var streak = 0;
var lastKillT = 0;
var lastKills = -1;
var lastHp = -1;
var lastMode = '';
var running = false;

function onKill(t, g) {
  try {
    R.kills++;
    S.totalKills++;
    var gap = t - lastKillT;
    streak = (lastKillT > 0 && gap <= COMBO_WINDOW_MS) ? streak + 1 : 1;
    lastKillT = t;
    if (streak > R.bestStreak) R.bestStreak = streak;
    if (streak > S.bestCombo) S.bestCombo = streak;
    var mult = tierFor(streak);
    if (mult > 1) {
      R.banked += (mult - 1);
      S.combosBanked += (mult - 1);
      try { toast('Streak x' + streak + ': style bonus x' + mult + ' (cosmetic — no score change)', '#ff8235'); } catch (e) { /* silent */ }
    }
    /* clean kill = struck at full HP: weak-point precision bonus */
    try {
      if (g.hp >= g.maxHp && g.maxHp > 0) {
        R.clean++;
        S.cleanKills++;
        try { toast('WEAK POINT +1 — clean kill at full HP', '#3af4ff'); } catch (e) { /* silent */ }
        unlock(S, 'clean-kill');
      }
    } catch (e) { /* silent */ }
    try {
      paintCombo(streak, mult);
      unlock(S, 'first-blood');
      if (streak >= 3) unlock(S, 'streak-3');
      if (streak >= 5) unlock(S, 'streak-5');
      if (streak >= 8) unlock(S, 'streak-8');
      if (R.kills >= 10) unlock(S, 'survivor-10');
      if (!R.tookDamage && R.kills >= 5) { S.marksmanRuns++; unlock(S, 'marksman'); }
    } catch (e) { /* silent */ }
    try { saveStore(S); } catch (e) { /* silent */ }
  } catch (e) { /* silent */ }
}
function onDamage(g) {
  try {
    R.tookDamage = true;
    if (streak >= 2) {
      try { toast('Streak lost at x' + streak + ' — find cover, reset, rebuild.', '#ff3d5a'); } catch (e) { /* silent */ }
    }
    streak = 0;
    try { hideCombo(); } catch (e) { /* silent */ }
    /* arm second-wind watch when HP sinks low */
    try {
      if (g.hp >= 0 && g.hp <= LOW_HP_ARM) R.windArmed = true;
    } catch (e) { /* silent */ }
  } catch (e) { /* silent */ }
}
function onHealCheck(g) {
  try {
    if (R.windArmed && g.hp >= WIND_RECOVER) {
      R.windArmed = false;
      R.winds++;
      S.secondWinds++;
      try { saveStore(S); } catch (e) { /* silent */ }
      try { toast('SECOND WIND — back above ' + WIND_RECOVER + ' HP without dying. Bonus grit +1.', '#2ebd6b'); } catch (e) { /* silent */ }
      try { unlock(S, 'second-wind'); } catch (e) { /* silent */ }
    }
  } catch (e) { /* silent */ }
}
function onScrapCheck(g) {
  try {
    if (isNum(g.scrap) && g.scrap > R.maxScrap) R.maxScrap = g.scrap;
    if (isNum(g.scrap) && g.scrap >= 10) unlock(S, 'scrapper');
  } catch (e) { /* silent */ }
}
function onMapCheck(g) {
  try {
    if (isStr(g.map) && g.map) {
      if (!S.mapsSeen[g.map]) {
        S.mapsSeen[g.map] = 1;
        try { saveStore(S); } catch (e) { /* silent */ }
      }
      var n = 0;
      try { for (var k in S.mapsSeen) n++; } catch (e) { /* count failed */ }
      if (n >= 3) unlock(S, 'tourist');
    }
  } catch (e) { /* silent */ }
}

/* ---------- call-through wrappers (guarded natives, same signature) ---------- */
function wrapTimeout(fn, ms) {
  try {
    if (!isFn(fn)) return 0;
    if (typeof window !== 'undefined' && isFn(window.setTimeout)) {
      return window.setTimeout(function () { try { fn(); } catch (e) { /* silent */ } }, ms);
    }
    if (isFn(setTimeout)) return setTimeout(function () { try { fn(); } catch (e) { /* silent */ } }, ms);
  } catch (e) { /* silent */ }
  return 0;
}
function wrapInterval(fn, ms) {
  try {
    if (!isFn(fn)) return 0;
    if (typeof window !== 'undefined' && isFn(window.setInterval)) {
      return window.setInterval(function () { try { fn(); } catch (e) { /* silent */ } }, ms);
    }
    if (isFn(setInterval)) return setInterval(function () { try { fn(); } catch (e) { /* silent */ } }, ms);
  } catch (e) { /* silent */ }
  return 0;
}
function lsGet(key) {
  try {
    if (typeof localStorage === 'undefined' || !key) return null;
    return localStorage.getItem(key);
  } catch (e) { return null; }
}
function lsSet(key, val) {
  try {
    if (typeof localStorage === 'undefined' || !key) return false;
    localStorage.setItem(key, val);
    return true;
  } catch (e) { return false; }
}

/* ---------- run start / end / restart ---------- */
function startRun(g) {
  try {
    running = true;
    R = makeRun();
    streak = 0;
    lastKillT = 0;
    lastKills = isNum(g.kills) ? g.kills : -1;
    lastHp = isNum(g.hp) ? g.hp : -1;
    if (isStr(g.mode)) lastMode = g.mode;
    try { hideCombo(); } catch (e) { /* silent */ }
    if (isStr(g.mode) && /RTS/i.test(g.mode)) return;
    try { onMapCheck(g); } catch (e) { /* silent */ }
    try {
      if (!S.seenTutorial) {
        S.seenTutorial = true;
        try { saveStore(S); } catch (e) { /* silent */ }
        toast('GG3DC STREAKS: chain kills within 8s to build a streak — x3 pays x2, x5 pays x3, x8 pays x5. Damage resets it. Full-HP kills score WEAK POINT bonuses; clawing back from low HP earns SECOND WIND.', '#5865f2');
      } else {
        toast('Run started — streak window is 8s. Good hunting.', '#5865f2');
      }
    } catch (e) { /* silent */ }
  } catch (e) { /* silent */ }
}
function endRun(reason) {
  try {
    if (!running) return;
    running = false;
    try { hideCombo(); } catch (e) { /* silent */ }
    S.runs++;
    var line = 'GG3DC STREAKS run report — kills ' + R.kills +
      ', best streak x' + R.bestStreak +
      ', weak-point clean kills ' + R.clean +
      ', streak bonuses banked ' + R.banked +
      ', second winds ' + R.winds +
      ', peak scrap ' + R.maxScrap +
      ', pushes cleared ' + (R.pushes || 0) +
      ' (' + reason + '). Career kills ' + S.totalKills + ', best streak x' + S.bestCombo +
      ', top weapon ' + topWeapon() + '.';
    S.lastReport = line;
    try { saveStore(S); } catch (e) { /* silent */ }
    try { paintReport(S); } catch (e) { /* silent */ }
    try { paintCareer(); } catch (e) { /* silent */ }
    /* DLC stays in its own nodes: the report line already lives in #gg3dc-run-report via paintReport(S) above. */
  } catch (e) { /* silent */ }
}

/* ---------- wave / push tracking (campaign-objective text) ---------- */
var lastPushTag = '';
function pushTag(g) {
  try {
    var o = isStr(g.objective) ? g.objective : '';
    var m = null;
    try { m = o.match(/Push\s+(\d+)\s*\/\s*(\d+)/i); } catch (e) { m = null; }
    if (m) return 'push-' + m[1] + '-of-' + m[2];
    try { if (/push clear/i.test(o)) return 'push-clear'; } catch (e) { /* silent */ }
    try { if (/exercise clear/i.test(o)) return 'exercise-clear'; } catch (e) { /* silent */ }
    return '';
  } catch (e) { return ''; }
}
function hostilesLeft(g) {
  try {
    var o = isStr(g.objective) ? g.objective : '';
    var m = null;
    try { m = o.match(/(\d+)\s+hostiles?\s+remain/i); } catch (e) { m = null; }
    if (m) return parseInt(m[1], 10);
  } catch (e) { /* silent */ }
  return -1;
}
function onObjectiveCheck(g) {
  try {
    var tag = pushTag(g);
    if (tag && tag !== lastPushTag) {
      var prev = lastPushTag;
      lastPushTag = tag;
      if (running && prev && tag !== 'push-clear') {
        R.pushes = (R.pushes || 0) + 1;
        S.pushesCleared = (S.pushesCleared || 0) + 1;
        try { saveStore(S); } catch (e) { /* silent */ }
        try { toast('Push cleared — streak bonuses banked so far: +' + R.banked, '#2ebd6b'); } catch (e) { /* silent */ }
      } else if (running && tag === 'exercise-clear') {
        try { toast('Exercise clear — LuckyStarShip420 simulator scenario complete.', '#ffd257'); } catch (e) { /* silent */ }
      }
    }
    /* final-hostile callout: 1 hostile left in the push */
    try {
      var n = hostilesLeft(g);
      if (running && n === 1 && R.lastHostileCallout !== lastPushTag) {
        R.lastHostileCallout = lastPushTag;
        try { toast('One hostile left in this push — finish the streak.', '#ff8235'); } catch (e) { /* silent */ }
      }
    } catch (e) { /* silent */ }
  } catch (e) { /* silent */ }
}

/* ---------- per-weapon kill tracking (weapon-val text) ---------- */
function currentWeapon() {
  try {
    var w = textOf($('weapon-val'));
    try { w = w.replace(/\s*\(OVERHEAT\)\s*/gi, '').trim().toUpperCase(); } catch (e) { /* silent */ }
    return isStr(w) && w ? w.slice(0, 24) : 'UNKNOWN';
  } catch (e) { return 'UNKNOWN'; }
}
function onKillWeapon() {
  try {
    var w = currentWeapon();
    if (!S.weapons || typeof S.weapons !== 'object') S.weapons = {};
    S.weapons[w] = (S.weapons[w] | 0) + 1;
    R.weapon = w;
  } catch (e) { /* silent */ }
}
function topWeapon() {
  try {
    var best = '', bestN = 0;
    if (S.weapons && typeof S.weapons === 'object') {
      for (var k in S.weapons) {
        try { if (S.weapons[k] > bestN) { bestN = S.weapons[k]; best = k; } } catch (e) { /* next */ }
      }
    }
    return best ? best + ' (' + bestN + ')' : '—';
  } catch (e) { return '—'; }
}

/* ---------- career panel (own <details> inside #overlay) ---------- */
var careerEl = null;
function ensureCareer() {
  try {
    var overlay = $('overlay');
    if (!overlay || !isFn(document.createElement)) return null;
    if (!careerEl || careerEl.parentNode !== overlay) {
      careerEl = document.createElement('details');
      try { careerEl.id = 'gg3dc-career'; } catch (e) { /* silent */ }
      css(careerEl, { marginTop: '10px', fontSize: '12px', color: '#cfe3ff', fontFamily: 'Verdana,sans-serif', textAlign: 'left', maxWidth: '520px' });
      try { overlay.appendChild(careerEl); } catch (e) { return null; }
    }
    return careerEl;
  } catch (e) { return null; }
}
function paintCareer() {
  try {
    var el = ensureCareer();
    if (!el) return;
    var unlocked = 0;
    try { for (var i = 0; i < ACH.length; i++) if (S.ach[ACH[i].id]) unlocked++; } catch (e) { /* silent */ }
    var html = '';
    try {
      html += '<summary>GG3DC STREAKS career — ' + unlocked + '/' + ACH.length +
        ' achievements · ' + S.totalKills + ' kills · best x' + S.bestCombo + '</summary><ul>';
      for (var j = 0; j < ACH.length; j++) {
        var got = !!S.ach[ACH[j].id];
        html += '<li>' + (got ? '&#9733;' : '&#9734;') + ' <b>' + ACH[j].name + '</b> — ' + ACH[j].desc + '</li>';
      }
      html += '</ul><div>Top weapon: ' + topWeapon() + ' · Second winds: ' + S.secondWinds +
        ' · Clean kills: ' + S.cleanKills + ' · Runs: ' + S.runs + '</div>';
    } catch (e) { return; }
    try {
      if (el.innerHTML !== html) el.innerHTML = html;
    } catch (e) { /* static-hostile DOM: leave as-is */ }
  } catch (e) { /* silent */ }
}

/* ---------- fast kill observer (guarded, polling remains source of truth) ---------- */
var moArmed = false;
function armFastObserver() {
  try {
    if (moArmed) return;
    if (typeof MutationObserver === 'undefined' || !isFn(MutationObserver)) return;
    var target = $('score-val');
    if (!target || !target.nodeType) return;
    var mo = new MutationObserver(function () {
      try { poll(); } catch (e) { /* silent */ }
    });
    try {
      mo.observe(target, { childList: true, characterData: true, subtree: true });
      moArmed = true;
    } catch (e) { /* polling covers it */ }
  } catch (e) { /* silent */ }
}

/* ---------- poll loop ---------- */
var ticks = 0;
function poll() {
  try {
    ticks++;
    var g = null;
    try { g = readGame(); } catch (e) { return; }
    if (!g) return;
    /* silent bail: core HUD absent (wrong page / game not loaded) */
    if (!isNum(g.kills) || g.kills < 0) return;
    if (g.inMenu) {
      try { if (running) endRun('back to menu'); } catch (e) { /* silent */ }
      try { if (ticks === 3) paintReport(S); } catch (e) { /* silent */ }
      lastKills = g.kills;
      lastHp = g.hp;
      return;
    }
    if (!running) {
      try { startRun(g); } catch (e) { /* silent */ }
      return;
    }
    /* mode switch mid-run (player/autobattler/rts/campaign) = fresh run */
    try {
      if (isStr(g.mode) && isStr(lastMode) && lastMode && g.mode !== lastMode) {
        lastMode = g.mode;
        try { endRun('mode change'); } catch (e) { /* silent */ }
        try { startRun(g); } catch (e) { /* silent */ }
        return;
      }
      lastMode = g.mode;
    } catch (e) { /* silent */ }
    if (isStr(g.mode) && /RTS/i.test(g.mode)) {
      try { hideCombo(); } catch (e) { /* silent */ }
      lastKills = g.kills;
      lastHp = g.hp;
      return;
    }
    var t = now();
    /* kills: score-val only rises on kills (player.score++ per kill) */
    try {
      if (isNum(lastKills) && lastKills >= 0 && g.kills > lastKills) {
        var diff = g.kills - lastKills;
        var guard = 0;
        while (diff > 0 && guard < 25) { try { onKill(t, g); } catch (e) { /* silent */ } try { onKillWeapon(); } catch (e) { /* silent */ } diff--; guard++; }
      } else if (isNum(lastKills) && g.kills < lastKills) {
        /* score reset (respawn / new wave tally) ends the streak, not the run */
        streak = 0;
        try { hideCombo(); } catch (e) { /* silent */ }
      }
    } catch (e) { /* silent */ }
    /* damage vs heal: hp-val deltas */
    try {
      if (isNum(lastHp) && lastHp >= 0 && isNum(g.hp) && g.hp >= 0) {
        if (g.hp < lastHp) { try { onDamage(g); } catch (e) { /* silent */ } }
        else if (g.hp > lastHp) { try { onHealCheck(g); } catch (e) { /* silent */ } }
      }
    } catch (e) { /* silent */ }
    /* streak expiry without a kill */
    try {
      if (streak > 0 && lastKillT > 0 && (t - lastKillT) > COMBO_WINDOW_MS) {
        streak = 0;
        try { hideCombo(); } catch (e) { /* silent */ }
      }
    } catch (e) { /* silent */ }
    try { onScrapCheck(g); } catch (e) { /* silent */ }
    try { onObjectiveCheck(g); } catch (e) { /* silent */ }
    try { if (ticks % 5 === 0) onMapCheck(g); } catch (e) { /* silent */ }
    try { if (ticks % 25 === 0) paintCareer(); } catch (e) { /* silent */ }
    lastKills = g.kills;
    lastHp = g.hp;
  } catch (e) { /* silent */ }
}

/* ---------- boot (typeof-guarded, silent bail) ---------- */
function boot() {
  try {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    if (!isFn(document.getElementById) || !isFn(document.createElement)) return;
    /* game HUD must exist or we are on the wrong page: bail silently */
    var probe = null;
    try { probe = document.getElementById('score-val'); } catch (e) { probe = null; }
    if (!probe) {
      /* game may load after us: one deferred re-probe, then give up quietly */
      try {
        wrapTimeout(function () {
          try {
            var p2 = document.getElementById('score-val');
            if (!p2) return;
            try { ensureUI(); } catch (e) { /* silent */ }
            try { paintReport(S); } catch (e) { /* silent */ }
            wrapInterval(poll, POLL_MS);
          } catch (e) { /* silent */ }
        }, 4000);
      } catch (e) { /* silent */ }
      return;
    }
    try { ensureUI(); } catch (e) { /* silent */ }
    try { paintReport(S); } catch (e) { /* silent */ }
    try { paintCareer(); } catch (e) { /* silent */ }
    try { armFastObserver(); } catch (e) { /* silent */ }
    try { lastMode = textOf($('mode-label')).toUpperCase(); } catch (e) { /* silent */ }
    wrapInterval(poll, POLL_MS);
  } catch (e) { /* silent */ }
}
try {
  if (typeof document !== 'undefined' && document.readyState === 'loading' && isFn(document.addEventListener)) {
    on(document, 'DOMContentLoaded', boot);
    wrapTimeout(function () { try { if (ticks === 0) boot(); } catch (e) { /* silent */ } }, 6000);
  } else {
    boot();
  }
} catch (e) { /* silent */ }

})();
