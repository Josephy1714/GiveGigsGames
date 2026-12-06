/* GraveGain 3DC — gg3dc-ux.js (onboarding UX DLC draft v1)
 * First-run coach marks + objective tracker chip + wave-start banner +
 * low-HP vignette cue + report appendix line.
 * Classic script, runs AFTER main.js module. DOM/CSS + polling only:
 * main.js is an ES module with closed scope, so all game state is read by
 * polling HUD ids (score-val, hp-val, lives-val, mode-label, map-label,
 * campaign-objective, overlay). Never touches engine internals. Silent bail.
 * Namespace: window.__gg3dcUx, localStorage key gg3dc_ux_v1,
 * DOM ids gg3dc-ux-*. No overlap with gg3dc-content.js (gg3dc-feed,
 * gg3dc-mod-chip, gg3dc-bounty-chip, gg3dc-codex, gg3dc_content_v1),
 * gg3dc-mech.js (gg3dc-toasts, gg3dc-combo, gg3dc-run-report, gg3dc-career,
 * gg3dc_mech_v1) or gg3dc-audio.js (gg3dc-audio-toggle, gg3dc-audio-report,
 * gg3dc_audio_v1).
 * Install: <script src="gg3dc-ux.js" defer><\/script> AFTER gg3dc-audio.js
 * in games/gravegain3dC/index.html.
 */
(function () {
'use strict';

/* ---------- identity (unique to this DLC) ---------- */
var DLC_TAG = '[gg3dc-ux]';
var STORE_KEY = 'gg3dc_ux_v1';
var STYLE_ID = 'gg3dc-ux-style';
var CHIP_ID = 'gg3dc-ux-objective';
var COACH_ID = 'gg3dc-ux-coach';
var COACH_CLOSE_ID = 'gg3dc-ux-coach-close';
var COACH_AGAIN_ID = 'gg3dc-ux-coach-again';
var BANNER_ID = 'gg3dc-ux-wave-banner';
var VIGNETTE_ID = 'gg3dc-ux-vignette';
var REPORT_ID = 'gg3dc-ux-report';
var POLL_MS = 500;
var BANNER_MS = 3500;
var LOW_HP_ARM = 30;
var LOW_HP_CLEAR = 60;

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
function trim(s) {
  try { return isStr(s) ? s.replace(/^\s+|\s+$/g, '') : ''; } catch (e) { return ''; }
}
function numOf(id, fallback) {
  try {
    var t = textOf($(id)).replace(/[^0-9\-]/g, '');
    if (t === '' || t === '-') return fallback;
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
  } catch (e) { /* silent */ }
}
function wrapTimeout(fn, ms) {
  try {
    if (typeof setTimeout === 'function' && isFn(fn)) return setTimeout(fn, ms);
  } catch (e) { /* silent */ }
  return 0;
}
function wrapInterval(fn, ms) {
  try {
    if (typeof setInterval === 'function' && isFn(fn)) return setInterval(fn, ms);
  } catch (e) { /* silent */ }
  return 0;
}
function css(el, props) {
  try {
    if (!el || !el.style || !props) return;
    for (var k in props) {
      try { el.style[k] = props[k]; } catch (e) { /* next prop */ }
    }
  } catch (e) { /* silent */ }
}

/* ---------- persistent store (own key only: gg3dc_ux_v1) ---------- */
function defaultStore() {
  try {
    return {
      v: 1, coachSeen: false, coachOff: false, runs: 0,
      wavesSeen: 0, lowHpEvents: 0, recoveries: 0, lastReport: ''
    };
  } catch (e) { return { v: 1 }; }
}
function loadStore() {
  var s = null;
  try { s = defaultStore(); } catch (e) { s = { v: 1 }; }
  try {
    var raw = null;
    try {
      if (typeof window !== 'undefined' && window.localStorage && isFn(window.localStorage.getItem)) {
        raw = window.localStorage.getItem(STORE_KEY);
      }
    } catch (e) { raw = null; }
    if (raw) {
      var p = null;
      try { p = JSON.parse(raw); } catch (e) { p = null; }
      if (p && typeof p === 'object') {
        try { if (p.coachSeen === true) s.coachSeen = true; } catch (e) { /* keep */ }
        try { if (p.coachOff === true) s.coachOff = true; } catch (e) { /* keep */ }
        try { if (isNum(+p.runs) && +p.runs >= 0) s.runs = Math.floor(+p.runs); } catch (e) { /* keep */ }
        try { if (isNum(+p.wavesSeen) && +p.wavesSeen >= 0) s.wavesSeen = Math.floor(+p.wavesSeen); } catch (e) { /* keep */ }
        try { if (isNum(+p.lowHpEvents) && +p.lowHpEvents >= 0) s.lowHpEvents = Math.floor(+p.lowHpEvents); } catch (e) { /* keep */ }
        try { if (isNum(+p.recoveries) && +p.recoveries >= 0) s.recoveries = Math.floor(+p.recoveries); } catch (e) { /* keep */ }
        try { if (isStr(p.lastReport)) s.lastReport = p.lastReport.slice(0, 240); } catch (e) { /* keep */ }
      }
    }
  } catch (e) { /* corrupted save: keep defaults */ }
  return s;
}
function saveStore(s) {
  try {
    try {
      if (typeof window !== 'undefined' && window.localStorage && isFn(window.localStorage.setItem)) {
        window.localStorage.setItem(STORE_KEY, JSON.stringify(s));
      }
    } catch (e) { /* private mode */ }
  } catch (e) { /* ignore */ }
}
var S = null;
try { S = loadStore(); } catch (e) { try { S = defaultStore(); } catch (e2) { S = null; } }

/* ---------- stylesheet (own <style id="gg3dc-ux-style"> only) ---------- */
function ensureStyle() {
  try {
    if (typeof document === 'undefined' || !isFn(document.createElement)) return;
    var old = null;
    try { old = document.getElementById(STYLE_ID); } catch (e) { old = null; }
    if (old) return;
    var st = null;
    try { st = document.createElement('style'); } catch (e) { return; }
    if (!st) return;
    try { st.id = STYLE_ID; } catch (e) { /* silent */ }
    try { st.type = 'text/css'; } catch (e) { /* silent */ }
    var rules = '';
    try {
      rules =
        '#' + CHIP_ID + '{position:fixed;top:46px;left:50%;transform:translateX(-50%);z-index:55;' +
        'max-width:min(640px,92vw);padding:6px 12px;border-radius:8px;pointer-events:none;' +
        'background:rgba(8,10,18,.82);border:1px solid #2ebd6b;border-left:4px solid #2ebd6b;' +
        'color:#d7ffe6;font-family:Verdana,sans-serif;font-size:12px;letter-spacing:.02em;' +
        'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:none;}' +
        '#' + CHIP_ID + ' .gg3dc-ux-k{font-weight:700;color:#7dffb0;margin-right:8px;letter-spacing:.08em;}' +
        '#' + COACH_ID + '{position:fixed;left:10px;bottom:64px;z-index:56;width:248px;' +
        'padding:10px 12px;border-radius:10px;background:rgba(8,10,18,.92);' +
        'border:1px solid #5865f2;color:#e6e9ff;font-family:Verdana,sans-serif;font-size:12px;display:none;}' +
        '#' + COACH_ID + ' h2{margin:0 0 6px;font-size:12px;letter-spacing:.08em;color:#aeb6ff;}' +
        '#' + COACH_ID + ' ol{margin:0 0 8px;padding-left:20px;}' +
        '#' + COACH_ID + ' li{margin:3px 0;line-height:1.35;}' +
        '#' + COACH_ID + ' kbd{background:#23263a;border:1px solid #5865f2;border-radius:4px;' +
        'padding:0 5px;font-family:inherit;font-size:11px;}' +
        '#' + COACH_CLOSE_ID + '{width:100%;padding:6px;border:0;border-radius:6px;cursor:pointer;' +
        'background:#5865f2;color:#fff;font-weight:700;font-size:12px;font-family:inherit;}' +
        '#' + COACH_AGAIN_ID + '{display:block;margin:6px auto 0;padding:0;border:0;background:none;' +
        'cursor:pointer;color:#8f96c9;font-size:11px;text-decoration:underline;font-family:inherit;}' +
        '#' + BANNER_ID + '{position:fixed;top:32%;left:50%;transform:translate(-50%,-50%) scale(1);' +
        'z-index:57;padding:12px 26px;border-radius:12px;pointer-events:none;opacity:0;' +
        'background:rgba(8,10,18,.88);border:1px solid #e8b53a;color:#ffe9b0;' +
        'font-family:Verdana,sans-serif;font-size:18px;font-weight:700;letter-spacing:.1em;' +
        'transition:opacity .35s ease,transform .35s ease;text-align:center;max-width:90vw;}' +
        '#' + BANNER_ID + '.gg3dc-ux-show{opacity:1;transform:translate(-50%,-50%) scale(1.04);}' +
        '#' + BANNER_ID + ' small{display:block;font-size:11px;font-weight:400;letter-spacing:.04em;color:#d8c98f;}' +
        '#' + VIGNETTE_ID + '{position:fixed;inset:0;z-index:54;pointer-events:none;display:none;' +
        'background:radial-gradient(ellipse at center,rgba(255,0,0,0) 52%,rgba(220,20,20,.55) 100%);}' +
        '#' + REPORT_ID + '{margin-top:10px;font-size:13px;color:#b9f5cf;font-family:Verdana,sans-serif;}';
    } catch (e) { rules = ''; }
    try {
      if ('textContent' in st) st.textContent = rules;
      else if ('styleSheet' in st) st.styleSheet.cssText = rules;
    } catch (e) { /* static-hostile DOM */ }
    try { (document.head || document.documentElement).appendChild(st); } catch (e) { /* silent */ }
  } catch (e) { /* silent */ }
}

/* ---------- node builders (own ids only, never base-game nodes) ---------- */
function ensureChip() {
  try {
    var el = $(CHIP_ID);
    if (el && el.parentNode === document.body) return el;
    if (typeof document.createElement !== 'function') return null;
    el = document.createElement('div');
    try { el.id = CHIP_ID; } catch (e) { return null; }
    try { el.setAttribute('role', 'status'); } catch (e) { /* silent */ }
    try { el.setAttribute('aria-live', 'polite'); } catch (e) { /* silent */ }
    try { el.style.display = 'none'; } catch (e) { /* silent */ }
    try { document.body.appendChild(el); } catch (e) { return null; }
    return el;
  } catch (e) { return null; }
}
function paintChip(objectiveText) {
  try {
    var el = ensureChip();
    if (!el) return;
    var t = trim(objectiveText);
    if (!t) { try { el.style.display = 'none'; } catch (e) { /* silent */ } return; }
    var html = '';
    try {
      var safe = t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').slice(0, 160);
      html = '<span class="gg3dc-ux-k">OBJECTIVE</span>' + safe;
    } catch (e) { return; }
    try { if (el.innerHTML !== html) el.innerHTML = html; } catch (e) { /* leave */ }
    try { el.style.display = 'block'; } catch (e) { /* silent */ }
  } catch (e) { /* silent */ }
}
/* ---------- (b) first-run coach marks (dismissable, persisted) ---------- */
var COACH_STEPS = null;
try {
  COACH_STEPS = [
    { k: 'W A S D', v: 'Move — Space jumps / wall-jumps.' },
    { k: 'CLICK', v: 'Hold to fire. 1\u20134 switch weapons.' },
    { k: 'SHIFT', v: 'Dash to dodge. Q holds squad, E upgrades.' },
    { k: 'P', v: 'Stats tracks kills, deaths and K/D.' }
  ];
} catch (e) { COACH_STEPS = []; }
function coachHtml() {
  try {
    var h = '<h2>FIRST DEPLOYMENT</h2><ol>';
    for (var i = 0; i < COACH_STEPS.length; i++) {
      try { h += '<li><kbd>' + COACH_STEPS[i].k + '</kbd> ' + COACH_STEPS[i].v + '</li>'; } catch (e) { /* next */ }
    }
    h += '</ol><button type="button" id="' + COACH_CLOSE_ID + '">GOT IT</button>';
    h += '<button type="button" id="' + COACH_AGAIN_ID + '">show every visit</button>';
    return h;
  } catch (e) { return ''; }
}
function ensureCoach() {
  try {
    var el = $(COACH_ID);
    if (el && el.parentNode === document.body) return el;
    if (typeof document.createElement !== 'function') return null;
    el = document.createElement('aside');
    try { el.id = COACH_ID; } catch (e) { return null; }
    try { el.setAttribute('aria-label', 'First-run controls coach'); } catch (e) { /* silent */ }
    try { el.innerHTML = coachHtml(); } catch (e) { /* static-hostile DOM */ }
    try {
      var close = el.querySelector ? el.querySelector('#' + COACH_CLOSE_ID) : null;
      if (close) on(close, 'click', dismissCoach);
    } catch (e) { /* silent */ }
    try {
      var again = el.querySelector ? el.querySelector('#' + COACH_AGAIN_ID) : null;
      if (again) on(again, 'click', coachEveryVisit);
    } catch (e) { /* silent */ }
    try { document.body.appendChild(el); } catch (e) { return null; }
    return el;
  } catch (e) { return null; }
}
function dismissCoach() {
  try {
    if (S) { try { S.coachSeen = true; S.coachOff = true; saveStore(S); } catch (e) { /* silent */ } }
    var el = $(COACH_ID);
    if (el) { try { el.style.display = 'none'; } catch (e) { /* silent */ } }
  } catch (e) { /* silent */ }
}
function coachEveryVisit() {
  try {
    if (S) { try { S.coachSeen = true; S.coachOff = false; saveStore(S); } catch (e) { /* silent */ } }
    var el = $(COACH_ID);
    if (el) { try { el.style.display = 'none'; } catch (e) { /* silent */ } }
  } catch (e) { /* silent */ }
}
function maybeShowCoach(inMenu) {
  try {
    if (!S || S.coachOff === true) return;
    var el = ensureCoach();
    if (!el) return;
    /* coach lives on the menu overlay so it never covers a firefight */
    var show = false;
    try { show = !!inMenu; } catch (e) { show = false; }
    try { el.style.display = show ? 'block' : 'none'; } catch (e) { /* silent */ }
    if (show) { try { S.coachSeen = true; saveStore(S); } catch (e) { /* silent */ } }
  } catch (e) { /* silent */ }
}

/* ---------- (c1) wave-start banner ---------- */
var bannerTimer = 0;
function ensureBanner() {
  try {
    var el = $(BANNER_ID);
    if (el && el.parentNode === document.body) return el;
    if (typeof document.createElement !== 'function') return null;
    el = document.createElement('div');
    try { el.id = BANNER_ID; } catch (e) { return null; }
    try { el.setAttribute('role', 'status'); } catch (e) { /* silent */ }
    try { el.setAttribute('aria-live', 'polite'); } catch (e) { /* silent */ }
    try { document.body.appendChild(el); } catch (e) { return null; }
    return el;
  } catch (e) { return null; }
}
function showBanner(title, sub) {
  try {
    var el = ensureBanner();
    if (!el) return;
    var html = '';
    try {
      var t = trim(title).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').slice(0, 80);
      var s = trim(sub).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').slice(0, 160);
      html = (t || 'WAVE START') + (s ? '<small>' + s + '</small>' : '');
    } catch (e) { return; }
    try { el.innerHTML = html; } catch (e) { /* leave */ }
    try {
      if (el.classList && isFn(el.classList.add)) el.classList.add('gg3dc-ux-show');
    } catch (e) { /* silent */ }
    try { if (bannerTimer) { try { clearTimeout(bannerTimer); } catch (e) { /* silent */ } bannerTimer = 0; } } catch (e) { /* silent */ }
    try {
      bannerTimer = wrapTimeout(function () {
        try {
          var b = $(BANNER_ID);
          if (b && b.classList && isFn(b.classList.remove)) b.classList.remove('gg3dc-ux-show');
        } catch (e) { /* silent */ }
        bannerTimer = 0;
      }, BANNER_MS);
    } catch (e) { /* silent */ }
  } catch (e) { /* silent */ }
}

/* ---------- (c2) low-HP vignette cue ---------- */
var wasLowHp = false;
function ensureVignette() {
  try {
    var el = $(VIGNETTE_ID);
    if (el && el.parentNode === document.body) return el;
    if (typeof document.createElement !== 'function') return null;
    el = document.createElement('div');
    try { el.id = VIGNETTE_ID; } catch (e) { return null; }
    try { el.setAttribute('aria-hidden', 'true'); } catch (e) { /* silent */ }
    try { document.body.appendChild(el); } catch (e) { return null; }
    return el;
  } catch (e) { return null; }
}
function paintVignette(hp, inRun) {
  try {
    var el = ensureVignette();
    if (!el) return;
    var low = false;
    try { low = !!inRun && isNum(hp) && hp >= 0 && hp <= LOW_HP_ARM; } catch (e) { low = false; }
    if (low && !wasLowHp) {
      try { if (S) { S.lowHpEvents = (S.lowHpEvents | 0) + 1; saveStore(S); } } catch (e) { /* silent */ }
    }
    if (!low && wasLowHp) {
      /* climbed back out of danger: a recovery the report appendix counts */
      try {
        if (isNum(hp) && hp >= LOW_HP_CLEAR && S) { S.recoveries = (S.recoveries | 0) + 1; saveStore(S); }
      } catch (e) { /* silent */ }
    }
    wasLowHp = low;
    try { el.style.display = low ? 'block' : 'none'; } catch (e) { /* silent */ }
  } catch (e) { /* silent */ }
}

/* ---------- (d) report appendix line (own <p> inside #overlay) ---------- */
function reportText() {
  try {
    if (!S) return '';
    var runs = 0, waves = 0, lows = 0, rec = 0;
    try { runs = S.runs | 0; } catch (e) { /* keep */ }
    try { waves = S.wavesSeen | 0; } catch (e) { /* keep */ }
    try { lows = S.lowHpEvents | 0; } catch (e) { /* keep */ }
    try { rec = S.recoveries | 0; } catch (e) { /* keep */ }
    var coach = 'coach on';
    try { coach = (S.coachOff === true) ? 'coach off' : 'coach on'; } catch (e) { /* keep */ }
    return 'UX onboarding \u2014 ' + runs + ' guided runs \u00b7 ' + waves + ' waves called \u00b7 ' +
      lows + ' low-HP alerts \u00b7 ' + rec + ' recoveries \u00b7 ' + coach + '.';
  } catch (e) { return ''; }
}
function ensureReport() {
  try {
    var overlay = $('overlay');
    if (!overlay || !isFn(document.createElement)) return null;
    var el = $(REPORT_ID);
    if (!el || el.parentNode !== overlay) {
      try { el = document.createElement('p'); } catch (e) { return null; }
      if (!el) return null;
      try { el.id = REPORT_ID; } catch (e) { return null; }
      try { overlay.appendChild(el); } catch (e) { return null; }
    }
    return el;
  } catch (e) { return null; }
}
function paintReport() {
  try {
    var el = ensureReport();
    var t = '';
    try { t = reportText(); } catch (e) { t = ''; }
    if (!el) {
      try { if (S && t) { S.lastReport = t; saveStore(S); } } catch (e) { /* silent */ }
      return;
    }
    try { if (el.textContent !== t) el.textContent = t; } catch (e) { /* static-hostile DOM */ }
    try { if (S && t) { S.lastReport = t; saveStore(S); } } catch (e) { /* silent */ }
  } catch (e) { /* silent */ }
}

/* ---------- game-state readers (DOM + localStorage only) ---------- */
function readGame() {
  var g = null;
  try {
    g = {
      kills: -1, hp: -1, lives: -1, mode: '', map: '',
      objective: '', briefing: '', inMenu: true
    };
  } catch (e) { return null; }
  try { g.kills = numOf('score-val', -1); } catch (e) { /* silent */ }
  try { g.hp = numOf('hp-val', -1); } catch (e) { /* silent */ }
  try { g.lives = numOf('lives-val', -1); } catch (e) { /* silent */ }
  try { g.mode = textOf($('mode-label')); } catch (e) { /* silent */ }
  try { g.map = textOf($('map-label')); } catch (e) { /* silent */ }
  try { g.objective = trim(textOf($('campaign-objective'))); } catch (e) { /* silent */ }
  try { g.briefing = trim(textOf($('campaign-briefing'))); } catch (e) { /* silent */ }
  try {
    var ov = $('overlay');
    g.inMenu = !ov || !hidden(ov) ? true : false;
    /* overlay uses inline display:none when a run starts; class .hidden is the fallback */
    if (ov && ov.style && isStr(ov.style.display) && ov.style.display === 'none') g.inMenu = false;
    if (ov && hidden(ov)) g.inMenu = false;
    if (!ov) g.inMenu = false;
  } catch (e) { /* silent */ }
  return g;
}

/* ---------- run / wave tracking ---------- */
var ticks = 0;
var running = false;
var lastKills = -1;
var lastLives = -1;
var lastObjective = '';
function startRun(g) {
  try {
    running = true;
    try { if (S) { S.runs = (S.runs | 0) + 1; saveStore(S); } } catch (e) { /* silent */ }
    try { lastObjective = isStr(g.objective) ? g.objective : ''; } catch (e) { /* silent */ }
    try { if (g.objective) showBanner('PUSH START', g.objective); } catch (e) { /* silent */ }
  } catch (e) { /* silent */ }
}
function endRun() {
  try {
    running = false;
    wasLowHp = false;
    try {
      var v = $(VIGNETTE_ID);
      if (v) v.style.display = 'none';
    } catch (e) { /* silent */ }
    try { paintReport(); } catch (e) { /* silent */ }
  } catch (e) { /* silent */ }
}
function onObjectiveCheck(g) {
  try {
    if (!g || !isStr(g.objective) || !g.objective) return;
    if (!running) return;
    var prev = '';
    try { prev = isStr(lastObjective) ? lastObjective : ''; } catch (e) { prev = ''; }
    if (g.objective !== prev) {
      try { lastObjective = g.objective; } catch (e) { /* silent */ }
      try { if (S) { S.wavesSeen = (S.wavesSeen | 0) + 1; saveStore(S); } } catch (e) { /* silent */ }
      try { showBanner('WAVE START', g.objective); } catch (e) { /* silent */ }
    }
  } catch (e) { /* silent */ }
}
function onKillsCheck(g) {
  try {
    if (!g || !isNum(g.kills) || g.kills < 0) return;
    if (!running) return;
    /* score reset mid-run (respawn / new tally) reads as a fresh wave */
    if (isNum(lastKills) && lastKills >= 0 && g.kills < lastKills) {
      try { if (S) { S.wavesSeen = (S.wavesSeen | 0) + 1; saveStore(S); } } catch (e) { /* silent */ }
      try { showBanner('WAVE START', g.objective || g.map); } catch (e) { /* silent */ }
    }
  } catch (e) { /* silent */ }
}

/* ---------- poll loop ---------- */
function poll() {
  try {
    ticks++;
    var g = null;
    try { g = readGame(); } catch (e) { return; }
    if (!g) return;
    /* silent bail: core HUD absent (wrong page / game not loaded) */
    if (!isNum(g.kills) || g.kills < 0) return;
    if (g.inMenu) {
      try { if (running) endRun(); } catch (e) { /* silent */ }
      try { paintChip(''); } catch (e) { /* silent */ }
      try { paintVignette(-1, false); } catch (e) { /* silent */ }
      try { maybeShowCoach(true); } catch (e) { /* silent */ }
      try { if (ticks === 3 || ticks % 10 === 0) paintReport(); } catch (e) { /* silent */ }
      try { lastKills = g.kills; } catch (e) { /* silent */ }
      try { lastLives = g.lives; } catch (e) { /* silent */ }
      try { lastObjective = isStr(g.objective) ? g.objective : ''; } catch (e) { /* silent */ }
      return;
    }
    if (!running) {
      try { startRun(g); } catch (e) { /* silent */ }
    }
    try { maybeShowCoach(false); } catch (e) { /* silent */ }
    try { paintChip(g.objective); } catch (e) { /* silent */ }
    try { onObjectiveCheck(g); } catch (e) { /* silent */ }
    try { onKillsCheck(g); } catch (e) { /* silent */ }
    try { paintVignette(g.hp, true); } catch (e) { /* silent */ }
    try { lastKills = g.kills; } catch (e) { /* silent */ }
    try { lastLives = g.lives; } catch (e) { /* silent */ }
  } catch (e) { /* silent */ }
}

/* ---------- public snapshot (own namespace only: window.__gg3dcUx) ---------- */
function exportApi() {
  try {
    if (typeof window === 'undefined') return;
    var api = null;
    try {
      api = {
        version: 1,
        tag: DLC_TAG,
        storeKey: STORE_KEY,
        snapshot: function () {
          try { return JSON.parse(JSON.stringify(S || {})); } catch (e) { return {}; }
        }
      };
    } catch (e) { return; }
    try {
      if (!window.__gg3dcUx) {
        Object.defineProperty(window, '__gg3dcUx', {
          value: api, writable: false, configurable: false, enumerable: false
        });
      }
    } catch (e) {
      try { if (!window.__gg3dcUx) window.__gg3dcUx = api; } catch (e2) { /* silent */ }
    }
  } catch (e) { /* silent */ }
}

/* ---------- boot (typeof-guarded, silent bail) ---------- */
function boot() {
  try {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    if (!isFn(document.getElementById) || !isFn(document.createElement)) return;
    /* game HUD must exist or we are on the wrong page: bail silently */
    var probe = null;
    try { probe = document.getElementById('score-val') || document.getElementById('hud'); } catch (e) { probe = null; }
    if (!probe) {
      /* game may load after us: one deferred re-probe, then give up quietly */
      try {
        wrapTimeout(function () {
          try {
            var p2 = document.getElementById('score-val') || document.getElementById('hud');
            if (!p2) return;
            try { ensureStyle(); } catch (e) { /* silent */ }
            try { paintReport(); } catch (e) { /* silent */ }
            try { exportApi(); } catch (e) { /* silent */ }
            wrapInterval(poll, POLL_MS);
          } catch (e) { /* silent */ }
        }, 4000);
      } catch (e) { /* silent */ }
      return;
    }
    try { ensureStyle(); } catch (e) { /* silent */ }
    try { ensureChip(); } catch (e) { /* silent */ }
    try { ensureCoach(); } catch (e) { /* silent */ }
    try { ensureBanner(); } catch (e) { /* silent */ }
    try { ensureVignette(); } catch (e) { /* silent */ }
    try { paintReport(); } catch (e) { /* silent */ }
    try { exportApi(); } catch (e) { /* silent */ }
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
