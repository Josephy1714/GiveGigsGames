/* dlc-systems.js for global-fashion-model-life. Loads AFTER game.js.
 * IIFE, 'use strict'. Never breaks the base game: try/catch everywhere,
 * typeof guards on foreign globals, call-through wrappers, silent bailout. */
(function () {
'use strict';

var DLC_TAG = '[gfml-dlc] ';
var POLL_MS = 400;
var LS_STATS = 'globalfashion-dlc-stats';
var LS_ACHV = 'globalfashion-dlc-achievements';
var LS_SETTINGS = 'globalfashion-dlc-settings';
var LS_TUTORIAL = 'globalfashion-dlc-tutorial';

/* ---------- tiny safe helpers (no foreign deps) ---------- */
function log(msg) {
  try { if (typeof console !== 'undefined' && console.log) console.log(DLC_TAG + msg); } catch (e) {}
}
function loadJSON(key, fallback) {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    var raw = localStorage.getItem(key);
    if (!raw) return fallback;
    var parsed = JSON.parse(raw);
    return (parsed && typeof parsed === 'object') ? parsed : fallback;
  } catch (e) { return fallback; }
}
function saveJSON(key, value) {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) { return false; }
}
function escHtml(value) {
  try {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  } catch (e) { return ''; }
}
function dayOfYear(date) {
  try {
    var start = new Date(date.getFullYear(), 0, 0);
    return Math.floor((date.getTime() - start.getTime()) / 86400000);
  } catch (e) { return 1; }
}
/* Seeded pick (mulberry32). */
function seededPick(dayNum, list) {
  try {
    if (!list || !list.length) return null;
    var seed = (dayNum * 2654435761) >>> 0;
    seed = (seed ^ (seed >>> 15)) >>> 0;
    seed = (seed * 2246822519) >>> 0;
    seed = (seed ^ (seed >>> 13)) >>> 0;
    return list[seed % list.length];
  } catch (e) { return null; }
}
function baseState() {
  try { if (typeof state !== 'undefined' && state) return state; } catch (e) {}
  return null;
}

/* Persistent stores. */
function defaultStats() {
  return {
    bookings: 0, sRanks: 0, aRanks: 0, bestScore: 0, trendWins: 0,
    photosTaken: 0, challengesSubmitted: 0, bestChallenge: 0,
    perfectCues: 0, socials: 0, flights: 0, revivesUsed: 0,
    chargesLeft: 1, chargesDay: 0, dayBookings: 0, dayBookingsDay: 0,
    dayLog: []
  };
}
var stats = loadJSON(LS_STATS, defaultStats());
if (!stats || typeof stats !== 'object') stats = defaultStats();
function persistStats() { try { saveJSON(LS_STATS, stats); } catch (e) {} }

function defaultSettings() {
  return { dailyMode: true, reduceMotion: false, highContrast: false };
}
var settings = loadJSON(LS_SETTINGS, defaultSettings());
if (!settings || typeof settings !== 'object') settings = defaultSettings();
function persistSettings() { try { saveJSON(LS_SETTINGS, settings); } catch (e) {} }

var unlocked = loadJSON(LS_ACHV, {});
if (!unlocked || typeof unlocked !== 'object') unlocked = {};
function persistUnlocked() { try { saveJSON(LS_ACHV, unlocked); } catch (e) {} }

/* Toasts. */
var toastBox = null;
var toastQueue = [];
var toastBusy = false;
function ensureDlcCss() {
  try {
    if (typeof document === 'undefined' || document.getElementById('dlc-css')) return;
    var s = document.createElement('style');
    s.id = 'dlc-css';
    s.textContent = '#dlc-toasts{position:fixed;right:12px;bottom:12px;z-index:9999;display:flex;flex-direction:column;gap:8px;max-width:min(320px,90vw)}' +
      '.dlc-toast{background:#241a26;border:1px solid #c9a35c;color:#f5ead2;border-radius:10px;padding:10px 12px;font-size:13px}' +
      '.dlc-ov{position:fixed;inset:0;z-index:9997;background:rgba(10,6,10,.72);display:flex;align-items:center;justify-content:center;padding:16px}' +
      '.dlc-card{background:#241a26;color:#f5ead2;border:1px solid #c9a35c;border-radius:12px;padding:18px;max-width:560px;width:100%}' +
      '.dlc-scroll{max-height:70vh;overflow:auto;text-align:left}' +
      '.dlc-row{text-align:right;margin-top:10px;display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}' +
      '#dlc-tutorial{position:fixed;top:0;left:0;right:0;z-index:9998;background:#241a26;color:#f5ead2;border-bottom:2px solid #c9a35c;padding:8px 12px;font-size:13px}' +
      '#dlc-gear{position:fixed;left:12px;bottom:12px;z-index:9996;width:40px;height:40px;border-radius:50%;border:1px solid #c9a35c;background:#241a26;color:#f5ead2;font-size:18px;cursor:pointer}';
    document.head.appendChild(s);
  } catch (e) {}
}
function ensureToastBox() {
  try {
    if (toastBox && toastBox.isConnected) return toastBox;
    if (typeof document === 'undefined') return null;
    ensureDlcCss();
    toastBox = document.createElement('div');
    toastBox.id = 'dlc-toasts';
    toastBox.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastBox);
    return toastBox;
  } catch (e) { return null; }
}
function showToast(title, body) {
  try { toastQueue.push({ title: title, body: body }); pumpToasts(); } catch (e) {}
}
function pumpToasts() {
  try {
    if (toastBusy) return;
    var next = toastQueue.shift();
    if (!next) return;
    var box = ensureToastBox();
    if (!box) return;
    toastBusy = true;
    var el = document.createElement('div');
    el.className = 'dlc-toast';
    el.innerHTML = '<strong>\u2726 ' + escHtml(next.title) + '</strong><br>' + escHtml(next.body);
    box.appendChild(el);
    try {
      if (typeof soundFX !== 'undefined' && soundFX && typeof soundFX.cash === 'function') soundFX.cash();
    } catch (e2) {}
    setTimeout(function () {
      try { if (el.parentNode) el.parentNode.removeChild(el); } catch (e3) {}
      toastBusy = false;
      pumpToasts();
    }, 3400);
  } catch (e) { try { toastBusy = false; } catch (e2) {} }
}

/* 15 achievements. */
var ACHIEVEMENTS = [
  { id: 'debut', title: 'Call Sheet Debut', desc: 'Complete your first booking.' },
  { id: 's_rank', title: 'Cover Ready', desc: 'Earn an S-Rank (92%+) on a booking.' },
  { id: 'trend', title: 'Trend Spotter', desc: 'Finish a booking that matches the daily trend.' },
  { id: 'jet2', title: 'Second City', desc: 'Have 2 fashion cities in your visited list.' },
  { id: 'photos4', title: 'Contact Sheet', desc: 'Save 4 portfolio photos.' },
  { id: 'wardrobe7', title: 'Curated Closet', desc: 'Own 7 or more garments.' },
  { id: 'social', title: 'After-Show Regular', desc: 'Attend a dinner or after-party.' },
  { id: 'triple', title: 'Triple Bill', desc: 'Complete 3 bookings in a single day.' },
  { id: 'comeback', title: 'Second Fitting', desc: 'Use the Encore Stitch revive.' },
  { id: 'perfect_cue', title: 'Hit The Mark', desc: 'Land a Perfect cue on a runway beat.' },
  { id: 'cash2k', title: 'Paid In Full', desc: 'Hold $2,000 or more in cash.' },
  { id: 'fame100', title: 'Name In Lights', desc: 'Reach 100 reputation.' },
  { id: 'looks6', title: 'Look Archivist', desc: 'Keep 6 saved looks at once.' },
  { id: 'press', title: 'Front Page', desc: 'Complete a Press booking.' },
  { id: 'daily', title: 'Daily Muse', desc: 'Submit a look with Daily Muse on.' }
];
function unlockAchievement(id) {
  try {
    if (unlocked[id]) return false;
    var def = null;
    for (var i = 0; i < ACHIEVEMENTS.length; i++) {
      if (ACHIEVEMENTS[i].id === id) { def = ACHIEVEMENTS[i]; break; }
    }
    if (!def) return false;
    unlocked[id] = { day: dayOfYear(new Date()), at: Date.now() };
    persistUnlocked();
    showToast('Achievement: ' + def.title, def.desc);
    try {
      if (typeof soundFX !== 'undefined' && soundFX && typeof soundFX.fanfare === 'function') soundFX.fanfare();
    } catch (e2) {}
    return true;
  } catch (e) { return false; }
}
function unlockedCount() {
  try { return Object.keys(unlocked).length; } catch (e) { return 0; }
}

/* Seeded Daily Muse mode (picked by day-of-year). */
var DAILY_MODES = [
  { id: 'minimal', label: 'Minimal Muse', styles: ['Minimal'], note: 'Clean digitals, plain silhouette.' },
  { id: 'casual', label: 'Off-Duty Cool', styles: ['Casual'], note: 'Denim, resort sets, streetwear.' },
  { id: 'tailored', label: 'Boardroom Power', styles: ['Tailored'], note: 'Sharp shoulders, pressed lines.' },
  { id: 'evening', label: 'Evening Opulence', styles: ['Evening'], note: 'Gowns, satin, after-dark drama.' },
  { id: 'craft', label: 'Craft Heritage', styles: ['Craft'], note: 'Handwoven textiles, terno sleeves.' },
  { id: 'editorial', label: 'Editorial Edge', styles: ['Editorial'], note: 'Liquid metal, vinyl, avant-garde.' }
];
function dailyModeFor(date) {
  try {
    var doy = dayOfYear(date || new Date());
    return DAILY_MODES[doy % DAILY_MODES.length];
  } catch (e) { return DAILY_MODES[0]; }
}
function dailySuggestion(mode) {
  /* Seeded garment suggestion for the mode. */
  try {
    if (typeof garments === 'undefined' || !garments || !garments.length) return null;
    if (!mode) return null;
    var pool = [];
    for (var i = 0; i < garments.length; i++) {
      if (mode.styles.indexOf(garments[i].style) !== -1) pool.push(garments[i]);
    }
    if (!pool.length) return null;
    return seededPick(dayOfYear(new Date()), pool);
  } catch (e) { return null; }
}
function ensureDailyBanner() {
  /* Daily Muse banner at the top of the Challenges panel. */
  try {
    if (typeof document === 'undefined') return;
    if (!settings.dailyMode) { removeDailyBanner(); return; }
    var pageNow = null;
    try { if (typeof page !== 'undefined') pageNow = page; } catch (e) {}
    if (pageNow !== 'Challenges') { removeDailyBanner(); return; }
    var panelEl = null;
    try { if (typeof panel !== 'undefined' && panel) panelEl = panel; } catch (e2) {}
    if (!panelEl && typeof document !== 'undefined') panelEl = document.getElementById('panel');
    if (!panelEl) return;
    var fields = panelEl.querySelector('.fields, .stack');
    if (!fields && panelEl.firstChild) fields = panelEl;
    if (!fields) return;
    var mode = dailyModeFor(new Date());
    var pick = dailySuggestion(mode);
    if (document.getElementById('dlc-daily')) return;
    var html = '<article class="card" id="dlc-daily" style="border-color:#c9a35c">' +
      '<p class="eyebrow">Daily Muse \u00b7 Day ' + dayOfYear(new Date()) + '</p>' +
      '<h3>' + escHtml(mode.label) + '</h3><p class="muted">' + escHtml(mode.note) +
      (pick ? ' Try <strong>' + escHtml(pick.name) + '</strong>.' : '') + '</p></article>';
    var wrapper = document.createElement('div');
    wrapper.innerHTML = html;
    var node = wrapper.firstChild;
    if (!node) return;
    if (fields.firstChild) fields.insertBefore(node, fields.firstChild);
    else fields.appendChild(node);
  } catch (e) {}
}
function removeDailyBanner() {
  try {
    if (typeof document === 'undefined') return;
    var el = document.getElementById('dlc-daily');
    if (el && el.parentNode) el.parentNode.removeChild(el);
  } catch (e) {}
}

/* Booking result intake (stats + achievements). */
var lastWrapSeen = null;
function noteBookingResult(w) {
  try {
    if (!w || typeof w !== 'object') return;
    stats.bookings += 1;
    stats.dayBookings += 1;
    if (typeof w.score === 'number') {
      if (w.score > stats.bestScore) stats.bestScore = w.score;
      if (w.score >= 92) stats.sRanks += 1;
      else if (w.score >= 80) stats.aRanks += 1;
    }
    if (w.trendBonus) stats.trendWins += 1;
    if (w.grade === 'S') unlockAchievement('s_rank');
    if (w.trendBonus) unlockAchievement('trend');
    unlockAchievement('debut');
    if (stats.dayBookings >= 3) unlockAchievement('triple');
    try {
      if (w.kind === 'Press' || /press/i.test(String(w.name || ''))) unlockAchievement('press');
    } catch (e2) {}
    try {
      stats.dayLog.unshift({
        day: baseState() ? baseState().day : 0,
        name: String(w.name || 'Booking'),
        grade: String(w.grade || '?'),
        score: Number(w.score || 0)
      });
      stats.dayLog = stats.dayLog.slice(0, 12);
    } catch (e3) {}
    persistStats();
  } catch (e) {}
}
function scanForPerfectCue() {
  /* Detects the "Perfect cue!" text the base game writes via evaluate(). */
  try {
    var texts = [];
    try { if (typeof session !== 'undefined' && session && typeof session.last === 'string') texts.push(session.last); } catch (e) {}
    try {
      if (typeof document !== 'undefined') {
        var n = document.getElementById('notice');
        if (n && typeof n.textContent === 'string') texts.push(n.textContent);
      }
    } catch (e2) {}
    for (var i = 0; i < texts.length; i++) {
      if (texts[i].indexOf('Perfect cue!') !== -1) {
        if (!scanForPerfectCue.armed) {
          scanForPerfectCue.armed = true;
          stats.perfectCues += 1;
          persistStats();
          unlockAchievement('perfect_cue');
          setTimeout(function () { try { scanForPerfectCue.armed = false; } catch (e3) {} }, 5000);
        }
        break;
      }
    }
  } catch (e) {}
}
scanForPerfectCue.armed = false;

/* 400ms event-detection poll. */
function countSocials(st) {
  try {
    var n = 0;
    var keys = Object.keys(st.record || {});
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].indexOf('social:') === 0) n++;
    }
    return n;
  } catch (e) { return 0; }
}
function onDayRollover(st) {
  try {
    stats.dayBookings = 0;
    stats.dayBookingsDay = st.day;
    stats.chargesLeft = 1;
    stats.chargesDay = st.day;
    persistStats();
    try {
      if (typeof say === 'function') say('New day: Encore Stitch recharged (1 charge).');
    } catch (e2) {}
  } catch (e) {}
}
function checkStateAchievements(st) {
  try {
    if (!st) return;
    if (st.cash >= 2000) unlockAchievement('cash2k');
    if (st.fame >= 100) unlockAchievement('fame100');
    try {
      var cities = (st.visited || []).length;
      var legs = Math.max(0, cities - 1);
      if (legs > stats.flights) { stats.flights = legs; persistStats(); }
      if (cities >= 2) unlockAchievement('jet2');
    } catch (e2) {}
    try { if ((st.photos || []).length >= 4) unlockAchievement('photos4'); } catch (e3) {}
    try { if ((st.owned || []).length >= 7) unlockAchievement('wardrobe7'); } catch (e4) {}
    try { if ((st.looks || []).length >= 6) unlockAchievement('looks6'); } catch (e5) {}
    try {
      var socials = countSocials(st);
      if (socials > stats.socials) { stats.socials = socials; persistStats(); }
      if (socials >= 1) unlockAchievement('social');
    } catch (e6) {}
  } catch (e) {}
}
function detectOnce() {
  try {
    var st = baseState();
    if (!st) return;
    try {
      if (stats.dayBookingsDay !== st.day) {
        if (stats.dayBookingsDay !== 0) onDayRollover(st);
        else { stats.dayBookingsDay = st.day; stats.chargesDay = st.day; stats.chargesLeft = 1; persistStats(); }
      }
    } catch (eDay) {}
    try {
      if (typeof wrap !== 'undefined' && wrap && wrap !== lastWrapSeen) {
        lastWrapSeen = wrap;
        noteBookingResult(wrap);
      }
    } catch (eWrap) {}
    scanForPerfectCue();
    checkStateAchievements(st);
    ensureDailyBanner();
    applyCanvasFilter();
  } catch (e) {}
}

/* Mechanic: Encore Stitch (once-per-day revive). Wraps the run-end
 * function finishJob: a C-grade wrap (score < 65) with a charge available
 * is swallowed — cash/fame/contacts/energy/record/log/session are restored
 * from a pre-finish snapshot so the player retries the booking. */
function copyJson(value, fallback) {
  try { return JSON.parse(JSON.stringify(value)); } catch (e) { return fallback; }
}
function snapshotRun(st) {
  try {
    var snap = { cash: st.cash, fame: st.fame, contacts: st.contacts, energy: st.energy };
    snap.record = copyJson(st.record || {}, {});
    snap.log = copyJson(st.log || [], []);
    try {
      if (typeof session !== 'undefined' && session) {
        snap.session = copyJson(session, null);
        if (session.job && session.job[1]) snap.kind = String(session.job[1]);
      }
      if (typeof scene !== 'undefined') snap.scene = scene;
      if (typeof frame !== 'undefined') snap.frame = frame;
      if (typeof pose !== 'undefined') snap.pose = pose;
    } catch (e3) {}
    return snap;
  } catch (e) { return null; }
}
function restoreRun(st, snap) {
  try {
    if (!st || !snap) return false;
    st.cash = snap.cash;
    st.fame = snap.fame;
    st.contacts = snap.contacts;
    st.energy = snap.energy;
    st.record = snap.record || {};
    st.log = snap.log || [];
    try {
      session = snap.session || null;
      if (typeof snap.scene !== 'undefined') scene = snap.scene;
      if (typeof snap.frame !== 'undefined') frame = snap.frame;
      if (typeof snap.pose !== 'undefined') pose = snap.pose;
      wrap = null;
    } catch (e) { return false; }
    return true;
  } catch (e) { return false; }
}
function chargesReady(st) {
  try {
    if (!st) return false;
    if (stats.chargesDay !== st.day) { stats.chargesLeft = 1; stats.chargesDay = st.day; persistStats(); }
    return stats.chargesLeft > 0;
  } catch (e) { return false; }
}
function wrapGlobal(name, factory) {
  /* Typeof-guarded call-through wrap; refuses double-wrap; silent on miss. */
  try {
    if (typeof window === 'undefined') return false;
    var orig = window[name];
    if (typeof orig !== 'function' || orig.dlcWrapped) return false;
    var replacement = factory(orig);
    if (typeof replacement !== 'function') return false;
    try { replacement.dlcWrapped = name; } catch (e) {}
    window[name] = replacement;
    return true;
  } catch (e) { return false; }
}
function wrapFinishJob() {
  try {
    if (typeof finishJob === 'undefined') return;
    wrapGlobal('finishJob', function (original) {
      return function () {
      var st = null;
      var snap = null;
      var armed = false;
      try {
        st = baseState();
        if (st && chargesReady(st)) {
          try {
            if (typeof session !== 'undefined' && session && session.job) {
              snap = snapshotRun(st);
              armed = !!snap;
            }
          } catch (eSnap) { armed = false; }
        }
      } catch (e) { armed = false; }
      var ret = null;
      try { ret = original.apply(this, arguments); } catch (eCall) { throw eCall; }
      /* After the original runs, `wrap` holds the run-end screen. */
      try {
        var w = null;
        try { if (typeof wrap !== 'undefined') w = wrap; } catch (eW) {}
        try { if (w && snap && snap.kind && !w.kind) w.kind = snap.kind; } catch (eK) {}
        if (armed && st && snap && w && typeof w.score === 'number' && w.score < 65) {
          if (restoreRun(st, snap)) {
            stats.chargesLeft = 0;
            stats.revivesUsed += 1;
            persistStats();
            unlockAchievement('comeback');
            try {
              if (typeof addLog === 'function') addLog('Used the Encore Stitch to restage a ' + w.score + '% wrap.');
            } catch (eL) {}
            try { if (typeof render === 'function') render(); } catch (eR) {}
            try {
              if (typeof persist === 'function') persist('Encore Stitch: wrap restaged, one more try.');
              else if (typeof say === 'function') say('Encore Stitch: restage the booking and retry.');
            } catch (eS) {}
            showToast('Encore Stitch', 'The ' + w.score + '% wrap was restaged. Charges left today: 0.');
            try { lastWrapSeen = null; } catch (eLW) {}
            return ret;
          }
        }
      } catch (eRev) {}
      return ret;
      };
    });
  } catch (e) {}
}

/* Run report appended to the wrap (run-end) screen. */
function runReportHtml() {
  try {
    var rows = '';
    try {
      var log5 = (stats.dayLog || []).slice(0, 5);
      for (var i = 0; i < log5.length; i++) {
        rows += '<small>Day ' + log5[i].day + ' \u00b7 ' + escHtml(log5[i].name) +
          ' \u00b7 ' + escHtml(log5[i].grade) + ' (' + log5[i].score + '%)</small><br>';
      }
      if (!rows) rows = '<small class="muted">No DLC-tracked bookings yet today.</small>';
    } catch (e) { rows = '<small class="muted">Report unavailable.</small>'; }
    var mode = dailyModeFor(new Date());
    return '<article class="card" id="dlc-report" style="border-color:#c9a35c">' +
      '<p class="eyebrow">DLC Run Report \u00b7 Daily Muse: ' + escHtml(settings.dailyMode ? mode.label : 'off') + '</p>' +
      '<p class="muted">Bookings ' + stats.bookings + ' \u00b7 Best ' + stats.bestScore + '% \u00b7 S-Ranks ' +
      stats.sRanks + ' \u00b7 Encore charges ' + stats.chargesLeft + ' \u00b7 Flights ' + stats.flights + '</p>' +
      '<div>' + rows + '</div>' +
      '<small class="muted">Achievements: ' + unlockedCount() + '/' + ACHIEVEMENTS.length + '</small></article>';
  } catch (e) { return ''; }
}
function wrapWrapPanel() {
  try {
    if (typeof wrapPanel === 'undefined') return;
    wrapGlobal('wrapPanel', function (original) {
      return function () {
      var ret = null;
      try { ret = original.apply(this, arguments); } catch (eCall) { throw eCall; }
      try {
        var panelEl = null;
        try { if (typeof panel !== 'undefined' && panel) panelEl = panel; } catch (eP) {}
        if (!panelEl && typeof document !== 'undefined') panelEl = document.getElementById('panel');
        if (panelEl && !document.getElementById('dlc-report')) {
          var holder = panelEl.querySelector('.fields');
          if (holder) {
            var div = document.createElement('div');
            div.innerHTML = runReportHtml();
            var node = div.firstChild;
            if (node) holder.appendChild(node);
          }
        }
      } catch (eDom) {}
      return ret;
      };
    });
  } catch (e) {}
}

/* Pass-through stat wrappers. */
function wrapEvaluateChallenge() {
  try {
    if (typeof evaluateChallenge === 'undefined') return;
    wrapGlobal('evaluateChallenge', function (original) {
      return function (ch) {
      var res = original.apply(this, arguments);
      try {
        if (res && typeof res.score === 'number') {
          stats.challengesSubmitted += 1;
          if (res.score > stats.bestChallenge) stats.bestChallenge = res.score;
          if (settings.dailyMode) unlockAchievement('daily');
          persistStats();
        }
      } catch (e) {}
      return res;
      };
    });
  } catch (e) {}
}
function wrapTakePhoto() {
  try {
    if (typeof takePhoto === 'undefined') return;
    wrapGlobal('takePhoto', function (original) {
      return function () {
      var before = 0;
      try {
        var st = baseState();
        if (st && st.photos) before = st.photos.length;
      } catch (e) {}
      var ret = original.apply(this, arguments);
      try {
        var st2 = baseState();
        if (st2 && st2.photos && st2.photos.length > before) {
          stats.photosTaken += 1;
          persistStats();
          if (st2.photos.length >= 4) unlockAchievement('photos4');
        }
      } catch (e2) {}
      return ret;
      };
    });
  } catch (e) {}
}
/* Hidden-tab pause + reduce-motion funnel through draw(). */
function wrapDraw() {
  try {
    if (typeof draw === 'undefined') return;
    wrapGlobal('draw', function (original) {
      return function (walking, travel) {
        try {
          if (typeof document !== 'undefined' && document.hidden) return;
        } catch (e) {}
        try {
          if (settings.reduceMotion) { walking = 0; travel = 0; }
        } catch (e2) {}
        return original.call(this, walking, travel);
      };
    });
  } catch (e) {}
}
function applyCanvasFilter() {
  /* High-contrast canvas CSS filter; clears when off. */
  try {
    if (typeof document === 'undefined') return;
    var c = null;
    try { if (typeof canvas !== 'undefined' && canvas) c = canvas; } catch (e) {}
    if (!c) c = document.getElementById('portrait');
    if (!c || !c.style) return;
    if (settings.highContrast) {
      if (c.dataset.dlcFilter !== '1') {
        c.style.filter = 'contrast(1.28) saturate(1.35) brightness(1.04)';
        c.dataset.dlcFilter = '1';
      }
    } else if (c.dataset.dlcFilter === '1') {
      c.style.filter = '';
      c.dataset.dlcFilter = '';
    }
  } catch (e) {}
}

/* Tutorial bar (first play). */
function tutorialSeen() {
  try {
    if (typeof localStorage === 'undefined') return true;
    return localStorage.getItem(LS_TUTORIAL) === '1';
  } catch (e) { return true; }
}
function ensureTutorialBar() {
  try {
    if (typeof document === 'undefined') return;
    if (tutorialSeen()) return;
    if (document.getElementById('dlc-tutorial')) return;
    ensureDlcCss();
    var bar = document.createElement('div');
    bar.id = 'dlc-tutorial';
    bar.setAttribute('role', 'status');
    var mode = dailyModeFor(new Date());
    bar.innerHTML = '<strong>\u2726 Welcome to the Studio!</strong> ' +
      '<span>Style a look, take bookings, today\u2019s Muse: ' + escHtml(mode.label) + '. Press H for the field guide.</span> ' +
      '<button type="button" id="dlc-tutorial-ok">Got it</button>';
    document.querySelector('footer').before(bar);
    var ok = document.getElementById('dlc-tutorial-ok');
    if (ok) {
      ok.addEventListener('click', function () {
        try { localStorage.setItem(LS_TUTORIAL, '1'); } catch (e) {}
        try { if (bar.parentNode) bar.parentNode.removeChild(bar); } catch (e2) {}
      });
    }
  } catch (e) {}
}

/* Field-guide overlay (H key). */
function fieldGuideHtml() {
  try {
    var styleRows = '';
    try {
      if (typeof garments !== 'undefined' && garments) {
        var seen = {};
        for (var i = 0; i < garments.length; i++) {
          var s = garments[i].style;
          if (!seen[s]) { seen[s] = garments[i].name; }
        }
        var keys = Object.keys(seen);
        for (var k = 0; k < keys.length; k++) {
          styleRows += '<li><strong>' + escHtml(keys[k]) + '</strong> \u2014 e.g. ' + escHtml(seen[keys[k]]) + '</li>';
        }
      }
    } catch (e) {}
    if (!styleRows) styleRows = '<li>Minimal, Casual, Tailored, Evening, Craft, Editorial</li>';
    return '<div class="dlc-scroll">' +
      '<h2 style="margin-top:0">Field Guide</h2>' +
      '<h3>Booking kinds</h3><ul><li><strong>Casting/Shoot</strong> \u2014 match pose + framing cues.</li>' +
      '<li><strong>Fitting</strong> \u2014 respect the garment and the team.</li>' +
      '<li><strong>Runway</strong> \u2014 hit the cue in the zone; streaks build combo.</li>' +
      '<li><strong>Press</strong> \u2014 approved talking points, credit the makers.</li></ul>' +
      '<h3>Garment styles</h3><ul>' + styleRows + '</ul>' +
      '<h3>Scoring</h3><p class="muted">S \u226592%, A \u226580%, B \u226565%, else C. ' +
      'Brief match +18, trend +20% fee. Challenges to 100.</p>' +
      '<h3>DLC</h3><p class="muted">Encore Stitch: 1/day C-wrap retry. ' +
      'Daily Muse: seeded theme. 15 achievements. Settings: \u2699.</p></div>';
  } catch (e) { return '<p>Field guide unavailable.</p>'; }
}
function makeOverlay(id, label, inner) {
  /* Shared overlay shell; returns the overlay element or null. */
  try {
    if (typeof document === 'undefined') return null;
    ensureDlcCss();
    var overlay = document.createElement('div');
    overlay.id = id;
    overlay.className = 'dlc-ov';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', label);
    overlay.innerHTML = '<div class="dlc-card">' + inner + '</div>';
    document.body.appendChild(overlay);
    return overlay;
  } catch (e) { return null; }
}
function toggleFieldGuide(force) {
  try {
    if (typeof document === 'undefined') return;
    var el = document.getElementById('dlc-guide');
    var want = (typeof force === 'boolean') ? force : !el;
    if (!want) {
      if (el && el.parentNode) el.parentNode.removeChild(el);
      return;
    }
    if (el) return;
    var overlay = makeOverlay('dlc-guide', 'Field guide', fieldGuideHtml() +
      '<div class="dlc-row"><button type="button" id="dlc-guide-ok">Close (H)</button></div>');
    if (!overlay) return;
    var ok = document.getElementById('dlc-guide-ok');
    if (ok) ok.addEventListener('click', function () { toggleFieldGuide(false); });
    overlay.addEventListener('click', function (ev) {
      try { if (ev.target === overlay) toggleFieldGuide(false); } catch (e) {}
    });
  } catch (e) {}
}
function bindGuideKey() {
  try {
    if (typeof document === 'undefined') return;
    document.addEventListener('keydown', function (ev) {
      try {
        if (!ev || (ev.key !== 'h' && ev.key !== 'H' && ev.key !== 'Escape')) return;
        var t = ev.target;
        if (t && t.closest && t.closest('input,select,textarea')) return;
        if (ev.key === 'Escape') { toggleFieldGuide(false); return; }
        ev.preventDefault();
        toggleFieldGuide();
      } catch (e) {}
    });
  } catch (e) {}
}

/* Settings overlay (gear button). */
function settingsHtml() {
  try {
    var ach = '';
    for (var i = 0; i < ACHIEVEMENTS.length; i++) {
      var a = ACHIEVEMENTS[i];
      ach += '<li>' + (!!unlocked[a.id] ? '\u2726 ' : '\u00b7 ') + escHtml(a.title) + '</li>';
    }
    var boxes = [
      ['dlc-set-daily', 'Daily Muse theme banner', settings.dailyMode],
      ['dlc-set-motion', 'Reduce motion (freezes runway sway)', settings.reduceMotion],
      ['dlc-set-contrast', 'High contrast canvas', settings.highContrast]
    ];
    var opts = '';
    for (var j = 0; j < boxes.length; j++) {
      opts += '<label style="display:block;margin:6px 0"><input type="checkbox" id="' + boxes[j][0] + '"' +
        (boxes[j][2] ? ' checked' : '') + '> ' + boxes[j][1] + '</label>';
    }
    return '<div class="dlc-scroll">' +
      '<h2 style="margin-top:0">DLC Settings</h2>' + opts +
      '<p class="muted">Encore Stitch charges today: <strong>' + stats.chargesLeft + '</strong> \u00b7 ' +
      'Revives used: ' + stats.revivesUsed + ' \u00b7 Bookings tracked: ' + stats.bookings + '</p>' +
      '<h3>Achievements (' + unlockedCount() + '/' + ACHIEVEMENTS.length + ')</h3>' +
      '<ul style="margin:0 0 0 18px;padding:0;font-size:13px">' + ach + '</ul>' +
      '<div class="dlc-row">' +
      '<button type="button" id="dlc-reset">Reset DLC data</button>' +
      '<button type="button" id="dlc-set-ok">Close</button></div></div>';
  } catch (e) { return '<p>Settings unavailable.</p>'; }
}
function toggleSettings(force) {
  try {
    if (typeof document === 'undefined') return;
    var el = document.getElementById('dlc-settings');
    var want = (typeof force === 'boolean') ? force : !el;
    if (!want) {
      if (el && el.parentNode) el.parentNode.removeChild(el);
      return;
    }
    if (el) return;
    var overlay = makeOverlay('dlc-settings', 'DLC settings', settingsHtml());
    if (!overlay) return;
    var close = function () { toggleSettings(false); };
    try {
      var binds = [
        ['dlc-set-daily', 'dailyMode', function () { ensureDailyBanner(); }],
        ['dlc-set-motion', 'reduceMotion', null],
        ['dlc-set-contrast', 'highContrast', function () { applyCanvasFilter(); }]
      ];
      for (var bi = 0; bi < binds.length; bi++) {
        (function (def) {
          try {
            var el = document.getElementById(def[0]);
            if (!el) return;
            el.addEventListener('change', function () {
              try {
                settings[def[1]] = !!el.checked;
                persistSettings();
                if (def[2]) def[2]();
              } catch (e) {}
            });
          } catch (eB) {}
        })(binds[bi]);
      }
      var reset = document.getElementById('dlc-reset');
      if (reset) reset.addEventListener('click', function () {
        try {
          var okReset = false;
          try { okReset = window.confirm('Reset DLC achievements, stats and settings?'); } catch (eC) { okReset = false; }
          if (!okReset) return;
          var keys = [LS_STATS, LS_ACHV, LS_SETTINGS, LS_TUTORIAL];
          for (var ki = 0; ki < keys.length; ki++) {
            try { localStorage.removeItem(keys[ki]); } catch (eR) {}
          }
          stats = defaultStats(); persistStats();
          settings = defaultSettings(); persistSettings();
          unlocked = {}; persistUnlocked();
          applyCanvasFilter();
          ensureDailyBanner();
          toggleSettings(false);
          showToast('DLC data reset', 'Achievements, stats and settings were cleared.');
        } catch (e) {}
      });
      var okBtn = document.getElementById('dlc-set-ok');
      if (okBtn) okBtn.addEventListener('click', close);
    } catch (eBind) {}
    overlay.addEventListener('click', function (ev) {
      try { if (ev.target === overlay) toggleSettings(false); } catch (e) {}
    });
  } catch (e) {}
}
function ensureGearButton() {
  try {
    if (typeof document === 'undefined') return;
    if (document.getElementById('dlc-gear')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'dlc-gear';
    btn.title = 'DLC settings and achievements';
    btn.setAttribute('aria-label', 'DLC settings and achievements');
    ensureDlcCss();
    btn.textContent = '\u2699';
    btn.addEventListener('click', function () { toggleSettings(); });
    document.body.appendChild(btn);
  } catch (e) {}
}

/* Hidden-tab pause driver. */
function bindVisibilityPause() {
  try {
    if (typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', function () {
      try {
        if (!document.hidden) {
          var hasRenderer = false;
          try { if (typeof renderer !== 'undefined' && renderer) hasRenderer = true; } catch (e) {}
          if (hasRenderer && typeof draw === 'function') draw(0, 0);
        }
      } catch (e) {}
    });
  } catch (e) {}
}

/* Init (silent bailout when hooks are missing). */
var dlcStarted = false;
function dlcInit() {
  try {
    if (dlcStarted) return;
    dlcStarted = true;
    if (typeof document === 'undefined') return;
    if (typeof window === 'undefined') return;
    var st = baseState();
    if (!st && typeof finishJob === 'undefined' && typeof wrapPanel === 'undefined') {
      log('base-game hooks missing; DLC idle');
      return;
    }
    wrapFinishJob();
    wrapWrapPanel();
    wrapEvaluateChallenge();
    wrapTakePhoto();
    wrapDraw();
    bindGuideKey();
    bindVisibilityPause();
    ensureGearButton();
    ensureTutorialBar();
    try {
      if (stats.dayBookingsDay === 0 && st) {
        stats.dayBookingsDay = st.day;
        stats.chargesDay = st.day;
        persistStats();
      }
    } catch (e) {}
    try { setInterval(function () { try { detectOnce(); } catch (eI) {} }, POLL_MS); } catch (eS) {}
    log('dlc-systems ready (' + ACHIEVEMENTS.length + ' achievements, Encore Stitch armed)');
  } catch (e) {}
}
try {
  if (typeof document !== 'undefined' && document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { try { dlcInit(); } catch (e) {} });
  } else {
    dlcInit();
  }
} catch (e) {}

})();
