/* Financial Freedom DLC systems (dlc-systems.js): loads after game.js, wraps globals, never breaks base. */
(function () {
'use strict';

function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
function fmt(n) {
  try {
    n = Math.round(Number(n) || 0);
    return (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US');
  } catch (e) { return '$0'; }
}
function todayKey() {
  try {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  } catch (e) { return 'unknown'; }
}
function dayOfYear() {
  try { return Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000); }
  catch (e) { return 1; }
}
function seeded(str) {
  try {
    var h = 2166136261;
    str = String(str);
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h = (h + 0x6D2B79F5) | 0;
      var t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  } catch (e) { return Math.random; }
}

var LS_STATS = 'financialfreedom-dlc-stats';
var LS_ACH = 'financialfreedom-dlc-achievements';
var LS_SET = 'financialfreedom-dlc-settings';
var LS_FIRST = 'financialfreedom-dlc-seen-tutorial';
var LS_DAILY = 'financialfreedom-dlc-daily';

function loadJSON(key, fallback) {
  try {
    var raw = null;
    try { raw = window.localStorage.getItem(key); } catch (e) { raw = null; }
    if (!raw) return fallback;
    var v = JSON.parse(raw);
    return (v === null || typeof v === 'undefined') ? fallback : v;
  } catch (e) { return fallback; }
}
function saveJSON(key, val) {
  try { try { window.localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} } catch (e) {}
}

var stats = loadJSON(LS_STATS, null) || {
  runs: 0, months: 0, wins: 0, bankruptcies: 0, revives: 0,
  bestNetWorth: 0, peakCash: 0, totalBonusPaid: 0, eventsSeen: 0,
  promotions: 0, bonuses: 0, homesBought: 0, hustlesStarted: 0, lastPlayed: null
};
var dlcAch = loadJSON(LS_ACH, null) || {};
var settings = loadJSON(LS_SET, null) || { reduceMotion: false, highContrast: false, dailyEnabled: false };
var daily = loadJSON(LS_DAILY, null) || { date: null, profileId: null, modifierId: null };

function persistStats() { safe(function () { stats.lastPlayed = todayKey(); saveJSON(LS_STATS, stats); }); }
function persistAch() { safe(function () { saveJSON(LS_ACH, dlcAch); }); }
function persistSettings() { safe(function () { saveJSON(LS_SET, settings); }); }
function persistDaily() { safe(function () { saveJSON(LS_DAILY, daily); }); }

function gameStateRef() {
  try { if (typeof gameState !== 'undefined' && gameState) return gameState; } catch (e) {}
  try { if (window.gameState && window.gameState.state) return window.gameState.state; } catch (e) {}
  return null;
}

var toastBox = null;
function ensureToastBox() {
  try {
    if (toastBox && document.body.contains(toastBox)) return toastBox;
    toastBox = document.createElement('div');
    toastBox.id = 'ff-dlc-toasts';
    document.body.appendChild(toastBox);
    return toastBox;
  } catch (e) { return null; }
}
function toast(msg, ms) {
  try {
    var box = ensureToastBox();
    if (!box) return;
    var t = document.createElement('div');
    t.className = 'ff-dlc-toast';
    t.textContent = String(msg);
    box.appendChild(t);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(function () { try { if (t.parentNode) t.parentNode.removeChild(t); } catch (e) {} }, ms || 4200);
  } catch (e) {}
}

function injectCSS() {
  try {
    if ($('ff-dlc-style')) return;
    var s = document.createElement('style');
    s.id = 'ff-dlc-style';
    s.textContent = [
      '#ff-dlc-toasts{position:fixed;top:14px;right:14px;z-index:12000;display:flex;flex-direction:column;gap:8px;max-width:340px;}',
      '.ff-dlc-toast{background:rgba(8,12,24,.96);border:1px solid #38bdf8;color:#e2e8f0;padding:10px 12px;border-radius:10px;font:500 13px/1.4 system-ui,sans-serif;}',
      '#ff-dlc-tutorbar{position:sticky;top:0;z-index:9000;display:flex;gap:10px;align-items:center;justify-content:center;background:#0e7490;color:#fff;font:500 13px/1.4 system-ui,sans-serif;padding:8px 12px;}',
      '#ff-dlc-tutorbar button{background:#fff;color:#0f172a;border:0;border-radius:9999px;padding:4px 14px;font-weight:700;cursor:pointer;}',
      '#ff-dlc-fieldguide{position:fixed;inset:0;z-index:11500;display:none;align-items:center;justify-content:center;background:rgba(2,6,16,.8);}',
      '#ff-dlc-fieldguide.open{display:flex;}',
      '#ff-dlc-fieldguide .ff-dlc-fg-card{background:#0b1220;border:1px solid #475569;border-radius:14px;max-width:560px;width:calc(100vw - 48px);max-height:80vh;overflow:auto;padding:20px;color:#cbd5e1;font:400 14px/1.6 system-ui,sans-serif;}',
      '#ff-dlc-fieldguide h2{color:#fff;margin:0 0 8px;font-size:18px;}',
      '#ff-dlc-fieldguide h3{color:#67e8f9;margin:14px 0 4px;font-size:14px;}',
      '#ff-dlc-fieldguide kbd{background:#1e293b;border:1px solid #475569;border-radius:4px;padding:0 6px;color:#fff;}',
      '#ff-dlc-bar{position:sticky;bottom:0;z-index:9000;display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;background:#0b1220;border-top:1px solid #475569;padding:6px 10px;color:#cbd5e1;font:500 12px/1.4 system-ui,sans-serif;}',
      '#ff-dlc-bar button{background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:8px;padding:3px 10px;cursor:pointer;font-size:12px;}',
      '#ff-dlc-bar button[aria-pressed="true"]{background:#0e7490;border-color:#22d3ee;color:#fff;}',
      '#ff-dlc-runreport{margin:12px auto 0;max-width:520px;background:rgba(14,116,144,.12);border:1px solid #38bdf8;border-radius:10px;padding:10px 14px;color:#cbd5e1;font:400 13px/1.6 system-ui,sans-serif;text-align:left;}',
      '#ff-dlc-runreport h3{margin:0 0 6px;color:#67e8f9;font-size:14px;}',
      '#ff-dlc-runreport table{width:100%;border-collapse:collapse;}',
      '#ff-dlc-runreport td{padding:2px 4px;}#ff-dlc-runreport td:last-child{text-align:right;color:#fff;}',
      '.ff-dlc-reduce-motion *{animation:none!important;transition:none!important;}',
      '.ff-dlc-high-contrast{filter:contrast(1.25);}'
    ].join('\n');
    document.head.appendChild(s);
  } catch (e) {}
}

var DLC_ACHS = [
  { id: 'dlc_first_steps', name: 'First Paycheck', emoji: '💼', desc: 'Advance 1 month.' },
  { id: 'dlc_year_one', name: 'Year One Survivor', emoji: '🗓️', desc: 'Reach month 12.' },
  { id: 'dlc_veteran', name: 'Five-Year Plan', emoji: '🎖️', desc: 'Reach month 60.' },
  { id: 'dlc_50k', name: 'Momentum Builder', emoji: '🚀', desc: '$50,000 net worth.' },
  { id: 'dlc_250k', name: 'Quarter Million', emoji: '💎', desc: '$250,000 net worth.' },
  { id: 'dlc_million', name: 'Seven-Figure Mindset', emoji: '👑', desc: '$1,000,000 net worth.' },
  { id: 'dlc_cash_cushion', name: 'Cash Cushion', emoji: '🧱', desc: 'Hold $20,000+ cash.' },
  { id: 'dlc_stock_10k', name: 'Index Disciple', emoji: '📊', desc: 'Hold $10,000+ in stocks.' },
  { id: 'dlc_401k_25k', name: 'Nest Egg', emoji: '🥚', desc: '401(k) to $25,000+.' },
  { id: 'dlc_roth_10k', name: 'Tax-Free Future', emoji: '🌱', desc: 'Roth IRA to $10,000+.' },
  { id: 'dlc_credit_750', name: 'Prime Borrower', emoji: '💳', desc: '750+ credit score.' },
  { id: 'dlc_credit_800', name: 'Untouchable Score', emoji: '🏆', desc: '800+ credit score.' },
  { id: 'dlc_happy_100', name: 'Picture of Balance', emoji: '😊', desc: '100% happy.' },
  { id: 'dlc_hustler', name: 'Side Hustler', emoji: '🛵', desc: 'Run a side hustle.' },
  { id: 'dlc_bull_rider', name: 'Bull Rider', emoji: '🐂', desc: 'Live through a Bull Market.' },
  { id: 'dlc_comeback', name: 'Comeback Kid', emoji: '🛟', desc: 'Survive via Bailout Shield.' }
];

function unlockDlc(id) {
  try {
    if (dlcAch[id]) return false;
    dlcAch[id] = todayKey();
    persistAch();
    var def = null;
    for (var i = 0; i < DLC_ACHS.length; i++) { if (DLC_ACHS[i].id === id) { def = DLC_ACHS[i]; break; } }
    if (def) {
      toast('🏅 DLC: ' + def.emoji + ' ' + def.name + ' — ' + def.desc);
      try {
        if (typeof logEvent === 'function') logEvent('DLC Achievement', def.emoji + ' ' + def.name + ': ' + def.desc, 'warning');
        else if (typeof window.logEvent === 'function') window.logEvent('DLC Achievement', def.emoji + ' ' + def.name, 'warning');
      } catch (e) {}
    }
    return true;
  } catch (e) { return false; }
}

var snap = { month: 0, netWorth: 0, cash: 0, credit: 0, happy: 0, stocks: 0, k401: 0, roth: 0, cycle: '', hustle: null };
var runPeakNW = 0, runMonthsPlayed = 0;
var reviveUsedThisRun = false, reviveCharges = 1;

function takeSnap(g) {
  try {
    if (!g) return;
    snap.month = Number(g.month) || 0;
    snap.credit = Number(g.creditScore) || 0;
    snap.happy = Number(g.happiness) || 0;
    snap.cycle = String(g.economicCycle || '');
    snap.hustle = g.hustleActive || null;
    snap.cash = Number(g.cash) || 0;
    snap.stocks = Number(g.stocks) || 0;
    snap.k401 = Number(g.retirement401k) || 0;
    snap.roth = Number(g.retirementRothIRA) || 0;
    try {
      if (typeof calculateNetWorth === 'function') snap.netWorth = Number(calculateNetWorth()) || 0;
      else if (typeof window.calculateNetWorth === 'function') snap.netWorth = Number(window.calculateNetWorth()) || 0;
      else snap.netWorth = Number(g.netWorth) || 0;
    } catch (e) { snap.netWorth = Number(g.netWorth) || 0; }
  } catch (e) {}
}

function payBonus(amount, reason) {
  try {
    var g = gameStateRef();
    if (!g || !amount) return;
    g.cash = (Number(g.cash) || 0) + amount;
    stats.totalBonusPaid = (Number(stats.totalBonusPaid) || 0) + amount;
    persistStats();
    try {
      if (typeof logEvent === 'function') logEvent('DLC Bonus', '+' + fmt(amount) + ' cash — ' + reason, 'info');
    } catch (e) {}
  } catch (e) {}
}

function pollOnce() {
  try {
    var g = gameStateRef();
    if (!g || !g.profile) return;
    var prev = { month: snap.month };
    takeSnap(g);
    try {
      if (snap.netWorth > (Number(stats.bestNetWorth) || 0)) { stats.bestNetWorth = Math.round(snap.netWorth); }
      if (snap.cash > (Number(stats.peakCash) || 0)) { stats.peakCash = Math.round(snap.cash); }
      if (snap.netWorth > runPeakNW) runPeakNW = snap.netWorth;
    } catch (e) {}
    try {
      if (snap.month >= 2) unlockDlc('dlc_first_steps');
      if (snap.month >= 12) unlockDlc('dlc_year_one');
      if (snap.month >= 60) unlockDlc('dlc_veteran');
      if (snap.netWorth >= 50000) unlockDlc('dlc_50k');
      if (snap.netWorth >= 250000) unlockDlc('dlc_250k');
      if (snap.netWorth >= 1000000) unlockDlc('dlc_million');
      if (snap.cash >= 20000) unlockDlc('dlc_cash_cushion');
      if (snap.stocks >= 10000) unlockDlc('dlc_stock_10k');
      if (snap.k401 >= 25000) unlockDlc('dlc_401k_25k');
      if (snap.roth >= 10000) unlockDlc('dlc_roth_10k');
      if (snap.credit >= 750) unlockDlc('dlc_credit_750');
      if (snap.credit >= 800) unlockDlc('dlc_credit_800');
      if (snap.happy >= 100) unlockDlc('dlc_happy_100');
      if (snap.hustle) unlockDlc('dlc_hustler');
      if (snap.cycle === 'Bull Market') unlockDlc('dlc_bull_rider');
    } catch (e) {}
    try {
      var salaryNow = Number(g.monthlySalary) || 0;
      if (typeof pollOnce._lastSalary === 'number' && salaryNow > pollOnce._lastSalary * 1.1 && pollOnce._lastSalary > 0) {
        stats.promotions = (Number(stats.promotions) || 0) + 1;
        payBonus(150, 'promotion gift');
        toast('⬆️ <b>Promotion!</b> DLC signing gift +$150.');
      }
      pollOnce._lastSalary = salaryNow;
    } catch (e) {}
    try {
      if (prev.month && snap.month === prev.month + 1) {
        stats.months = (Number(stats.months) || 0) + 1;
        runMonthsPlayed++;
        persistStats();
      }
    } catch (e) {}
    persistStats();
  } catch (e) {}
}

function wrapGlobal(name, makeWrapper) {
  try {
    var orig = null;
    try { if (typeof window[name] === 'function') orig = window[name]; } catch (e) {}
    if (typeof orig !== 'function' || orig._ffDlcWrapped) return false;
    var w = null;
    try { w = makeWrapper(orig); } catch (e) { return false; }
    if (typeof w !== 'function') return false;
    w._ffDlcWrapped = true;
    try { window[name] = w; } catch (e) { return false; }
    return true;
  } catch (e) { return false; }
}

function installWrappers() {
  try {
    safe(function () {
      wrapGlobal('selectProfile', function (orig) {
        return function (profile) {
          try {
            var r = orig.apply(this, arguments);
            try {
              stats.runs = (Number(stats.runs) || 0) + 1;
              runPeakNW = 0; runMonthsPlayed = 0;
              reviveUsedThisRun = false; reviveCharges = 1;
              try {
                var g = gameStateRef();
                if (g) { takeSnap(g); pollOnce._lastSalary = Number(g.monthlySalary) || 0; }
              } catch (e) {}
              persistStats();
              refreshDlcBar();
              hideTutorialIfSeen();
            } catch (e) {}
            return r;
          } catch (e) { try { return orig.apply(this, arguments); } catch (e2) {} }
        };
      });
    });
    safe(function () {
      wrapGlobal('advanceMonth', function (orig) {
        return function () {
          try {
            var out = orig.apply(this, arguments);
            try { pollOnce(); } catch (e) {}
            try { refreshDlcBar(); } catch (e) {}
            return out;
          } catch (e) { try { return orig.apply(this, arguments); } catch (e2) {} }
        };
      });
    });
    safe(function () {
      wrapGlobal('checkGameConditions', function (orig) {
        return function (fiNumber) {
          try {
            var g = gameStateRef();
            if (g && Number(g.cash) < 0 && !reviveUsedThisRun && reviveCharges > 0) {
              try {
                reviveCharges--;
                reviveUsedThisRun = true;
                g.cash = 1500;
                g.happiness = Math.max(0, Math.min(100, Number(g.happiness) || 0));
                stats.revives = (Number(stats.revives) || 0) + 1;
                persistStats();
                unlockDlc('dlc_comeback');
                try {
                  if (typeof logEvent === 'function') logEvent('Bailout Shield', 'Bankruptcy swallowed! +$1,500 grant. Shield consumed.', 'warning');
                } catch (e) {}
                toast('🛟 <b>Bailout Shield!</b> Bankruptcy swallowed — +$1,500.');
                try { refreshDlcBar(); } catch (e) {}
                return;
              } catch (e) {}
            }
            var wasWin = false, wasLose = false;
            try {
              var wEl = $('win-screen'), lEl = $('lose-screen');
              wasWin = !!(wEl && wEl.style && wEl.style.display === 'flex');
              wasLose = !!(lEl && lEl.style && lEl.style.display === 'flex');
            } catch (e) {}
            var out = orig.apply(this, arguments);
            try {
              var wEl2 = $('win-screen'), lEl2 = $('lose-screen');
              var nowWin = !!(wEl2 && wEl2.style && wEl2.style.display === 'flex');
              var nowLose = !!(lEl2 && lEl2.style && lEl2.style.display === 'flex');
              if (nowWin && !wasWin) { stats.wins = (Number(stats.wins) || 0) + 1; persistStats(); appendRunReport('win'); }
              if (nowLose && !wasLose) { stats.bankruptcies = (Number(stats.bankruptcies) || 0) + 1; persistStats(); appendRunReport('lose'); }
            } catch (e) {}
            return out;
          } catch (e) { try { return orig.apply(this, arguments); } catch (e2) {} }
        };
      });
    });
    safe(function () {
      wrapGlobal('logEvent', function (orig) {
        return function (sender, message, type) {
          try {
            var out = orig.apply(this, arguments);
            try {
              var m = String(message || '');
              if (/bonus/i.test(m)) stats.bonuses = (Number(stats.bonuses) || 0) + 1;
              if (/primary family home/i.test(m)) stats.homesBought = (Number(stats.homesBought) || 0) + 1;
              if (/side hustle/i.test(m)) stats.hustlesStarted = (Number(stats.hustlesStarted) || 0) + 1;
              stats.eventsSeen = (Number(stats.eventsSeen) || 0) + 1;
              persistStats();
            } catch (e) {}
            return out;
          } catch (e) { try { return orig.apply(this, arguments); } catch (e2) {} }
        };
      });
    });
    safe(function () {
      wrapGlobal('showEventModal', function (orig) {
        return function (title, text, btnLabel) {
          try {
            var out = orig.apply(this, arguments);
            try { stats.eventsSeen = (Number(stats.eventsSeen) || 0) + 1; persistStats(); } catch (e) {}
            return out;
          } catch (e) { try { return orig.apply(this, arguments); } catch (e2) {} }
        };
      });
    });
    safe(function () {
      wrapGlobal('drawNetWorthChart', function (orig) {
        return function () {
          try {
            if (typeof document !== 'undefined' && document.hidden) return;
            return orig.apply(this, arguments);
          } catch (e) { try { return orig.apply(this, arguments); } catch (e2) {} }
        };
      });
    });
  } catch (e) {}
}

var DAILY_MODS = [
  { id: 'steady', name: 'Steady Hand', desc: 'No modifiers.' },
  { id: 'bull', name: 'Bull Dawn', desc: 'Start in a Bull Market.' },
  { id: 'bear', name: 'Bear Trial', desc: 'Start in a Bear Market.' },
  { id: 'windfall', name: 'Windfall', desc: '+$2,000 starting cash.' },
  { id: 'frugal', name: 'Frugal Month', desc: 'Fun budget capped at $150.' },
  { id: 'scholar', name: 'Scholar Sprint', desc: '$600 training rebate.' }
];
function dailyPick() {
  try {
    var key = todayKey();
    var rng = seeded('financialfreedom-dlc-' + key);
    var profiles = ['graduate', 'couple', 'solopreneur'];
    var pi = Math.floor(rng() * profiles.length) % profiles.length;
    var mi = Math.floor(rng() * DAILY_MODS.length) % DAILY_MODS.length;
    return { date: key, profileId: profiles[pi], modifierId: DAILY_MODS[mi].id, day: dayOfYear() };
  } catch (e) { return { date: todayKey(), profileId: 'graduate', modifierId: 'steady', day: 1 }; }
}
function ensureDaily() {
  try {
    var key = todayKey();
    if (!daily || daily.date !== key) {
      var p = dailyPick();
      daily = p;
      persistDaily();
    }
    return daily;
  } catch (e) { return daily; }
}
function dailyModDef() {
  try {
    ensureDaily();
    for (var i = 0; i < DAILY_MODS.length; i++) { if (DAILY_MODS[i].id === daily.modifierId) return DAILY_MODS[i]; }
    return DAILY_MODS[0];
  } catch (e) { return DAILY_MODS[0]; }
}
function applyDailyModifiers() {
  try {
    if (!settings.dailyEnabled) return;
    ensureDaily();
    var g = gameStateRef();
    if (!g) return;
    var mod = daily.modifierId;
    try {
      if (mod === 'bull') g.economicCycle = 'Bull Market';
      else if (mod === 'bear') g.economicCycle = 'Bear Market';
      else if (mod === 'windfall') {
        if (!applyDailyModifiers._gave || applyDailyModifiers._gave !== daily.date) {
          g.cash = (Number(g.cash) || 0) + 2000;
          applyDailyModifiers._gave = daily.date;
          if (typeof logEvent === 'function') logEvent('Daily Challenge', 'Windfall: +$2,000 cash.', 'info');
        }
      } else if (mod === 'frugal') {
        if (Number(g.budgetFun) > 150) {
          g.budgetFun = 150;
          var s = $('slider-fun'); if (s) s.value = 150;
          var v = $('val-fun'); if (v) v.textContent = '$150';
        }
      } else if (mod === 'scholar') {
        if (!applyDailyModifiers._reb || applyDailyModifiers._reb !== daily.date) {
          g.cash = (Number(g.cash) || 0) + 600;
          applyDailyModifiers._gave = daily.date; applyDailyModifiers._reb = daily.date;
          if (typeof logEvent === 'function') logEvent('Daily Challenge', 'Scholar Sprint: +$600 rebate.', 'info');
        }
      }
    } catch (e) {}
    try { takeSnap(g); } catch (e) {}
  } catch (e) {}
}

function hideTutorialIfSeen() {
  try {
    var b = $('ff-dlc-tutorbar');
    if (b && b.parentNode) b.parentNode.removeChild(b);
  } catch (e) {}
}
function showTutorialBar() {
  try {
    var seen = null;
    try { seen = window.localStorage.getItem(LS_FIRST); } catch (e) {}
    if (seen) return;
    if ($('ff-dlc-tutorbar')) return;
    var host = $('ff-game-scroll') || document.body;
    if (!host) return;
    var bar = document.createElement('div');
    bar.id = 'ff-dlc-tutorbar';
    var span = document.createElement('span');
    span.textContent = '👋 Pick a scenario, set a budget, press Next Month. H: guide.';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Got it';
    btn.addEventListener('click', function () {
      try { window.localStorage.setItem(LS_FIRST, todayKey()); } catch (e) {}
      hideTutorialIfSeen();
    });
    bar.appendChild(span);
    bar.appendChild(btn);
    if (host === document.body) document.body.insertBefore(bar, document.body.firstChild);
    else host.insertBefore(bar, host.firstChild);
  } catch (e) {}
}
function buildFieldGuide() {
  try {
    if ($('ff-dlc-fieldguide')) return;
    var ov = document.createElement('div');
    ov.id = 'ff-dlc-fieldguide';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-label', 'DLC field guide');
    var card = document.createElement('div');
    card.className = 'ff-dlc-fg-card';
    function sec(h, body) {
      var h3 = document.createElement('h3'); h3.textContent = h; card.appendChild(h3);
      var p = document.createElement('div'); p.innerHTML = body; card.appendChild(p);
    }
    var h2 = document.createElement('h2'); h2.textContent = '📖 Field Guide (DLC)'; card.appendChild(h2);
    var intro = document.createElement('div');
    intro.textContent = 'Goal: 25x expenses as net worth. The Shield swallows the first bankruptcy per run (+$1,500).';
    card.appendChild(intro);
    sec('Loop', 'Pick a scenario, set sliders, press <kbd>Next Month</kbd>.');
    sec('DLC', '16 achievements · daily toggle · run report.');
    sec('Keys', '<kbd>H</kbd> guide &nbsp; <kbd>F</kbd> fullscreen &nbsp; <kbd>Esc</kbd> close.');
    var dlcH = document.createElement('h3'); dlcH.textContent = 'DLC achievements'; card.appendChild(dlcH);
    var ul = document.createElement('ul');
    DLC_ACHS.forEach(function (a) {
      var li = document.createElement('li');
      li.textContent = (dlcAch[a.id] ? '✅ ' : '🔒 ') + a.emoji + ' ' + a.name + ' — ' + a.desc;
      ul.appendChild(li);
    });
    card.appendChild(ul);
    var close = document.createElement('button');
    close.type = 'button'; close.textContent = 'Close (H)';
    close.style.cssText = 'margin-top:12px;background:#0e7490;color:#fff;border:0;border-radius:8px;padding:6px 16px;';
    close.addEventListener('click', function () { ov.classList.remove('open'); });
    card.appendChild(close);
    ov.addEventListener('click', function (e) { if (e.target === ov) ov.classList.remove('open'); });
    ov.appendChild(card);
    document.body.appendChild(ov);
  } catch (e) {}
}
function toggleFieldGuide(force) {
  try {
    buildFieldGuide();
    var ov = $('ff-dlc-fieldguide');
    if (!ov) return;
    var open = (typeof force === 'boolean') ? force : !ov.classList.contains('open');
    ov.classList.toggle('open', !!open);
  } catch (e) {}
}

function applySettings() {
  try {
    if (settings.reduceMotion) document.body.classList.add('ff-dlc-reduce-motion');
    else document.body.classList.remove('ff-dlc-reduce-motion');
    if (settings.highContrast) document.body.classList.add('ff-dlc-high-contrast');
    else document.body.classList.remove('ff-dlc-high-contrast');
  } catch (e) {}
}
var dlcBarEl = null;
function refreshDlcBar() {
  try {
    if (!dlcBarEl || !document.body.contains(dlcBarEl)) { dlcBarEl = null; buildDlcBar(); }
    if (!dlcBarEl) return;
    var s = dlcBarEl.querySelector('[data-dlc="shield"]');
    if (s) s.textContent = '🛟 Shield: ' + (reviveUsedThisRun ? 'used' : (reviveCharges + ' left'));
    var d = dlcBarEl.querySelector('[data-dlc="daily"]');
    if (d) {
      var mod = dailyModDef();
      d.textContent = settings.dailyEnabled ? ('📅 Daily ON: ' + daily.profileId + '/' + mod.name) : '📅 Daily: off';
      d.setAttribute('aria-pressed', settings.dailyEnabled ? 'true' : 'false');
    }
    var ach = dlcBarEl.querySelector('[data-dlc="achs"]');
    if (ach) {
      var n = 0;
      for (var i = 0; i < DLC_ACHS.length; i++) { if (dlcAch[DLC_ACHS[i].id]) n++; }
      ach.textContent = '🏅 DLC ' + n + '/' + DLC_ACHS.length;
    }
  } catch (e) {}
}
function buildDlcBar() {
  try {
    if ($('ff-dlc-bar')) { dlcBarEl = $('ff-dlc-bar'); applySettingsToBar(); return; }
    var bar = document.createElement('div');
    bar.id = 'ff-dlc-bar';
    function mkBtn(key, label, pressed, title, onclick) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-dlc', key);
      b.textContent = label;
      b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
      if (title) b.title = title;
      b.addEventListener('click', onclick);
      bar.appendChild(b);
      return b;
    }
    mkBtn('shield', '🛟 Shield: 1 left', false, 'Once-per-run revive: auto-swallows the next bankruptcy.', function () {
      toast(reviveUsedThisRun ? '🛟 Shield consumed this run.' : '🛟 Shield armed: next bankruptcy swallowed (+$1,500).');
    });
    var d = dailyModDef();
    mkBtn('daily', settings.dailyEnabled ? '📅 Daily ON' : '📅 Daily: off', !!settings.dailyEnabled,
      'Seeded daily: ' + d.name + '.',
      function (e) {
        settings.dailyEnabled = !settings.dailyEnabled;
        persistSettings();
        e.target.setAttribute('aria-pressed', settings.dailyEnabled ? 'true' : 'false');
        toast(settings.dailyEnabled ? ('📅 Daily ON — ' + daily.profileId + ' / ' + dailyModDef().name) : '📅 Daily off.');
        refreshDlcBar();
      });
    mkBtn('motion', '🎞️ Motion', !settings.reduceMotion, 'Reduced motion.', function (e) {
      settings.reduceMotion = !settings.reduceMotion; persistSettings(); applySettings();
      e.target.setAttribute('aria-pressed', settings.reduceMotion ? 'true' : 'false');
    });
    mkBtn('contrast', '🔆 Contrast', !!settings.highContrast, 'High contrast.', function (e) {
      settings.highContrast = !settings.highContrast; persistSettings(); applySettings();
      e.target.setAttribute('aria-pressed', settings.highContrast ? 'true' : 'false');
    });
    mkBtn('achs', '🏅 DLC 0/16', false, 'DLC achievements (click for guide).', function () { toggleFieldGuide(true); });
    var host = $('ff-game-scroll') || document.body;
    if (host === document.body) document.body.appendChild(bar);
    else if (host.parentNode) host.parentNode.insertBefore(bar, host.nextSibling);
    else document.body.appendChild(bar);
    dlcBarEl = bar;
    applySettingsToBar();
  } catch (e) {}
}
function applySettingsToBar() { try { refreshDlcBar(); } catch (e) {} }

function runSummaryRows(kind) {
  try {
    var g = gameStateRef();
    var nw = 0, months = runMonthsPlayed, peak = Math.round(runPeakNW);
    try {
      if (typeof calculateNetWorth === 'function') nw = Math.round(Number(calculateNetWorth()));
      else if (g) nw = Math.round(Number(g.netWorth) || 0);
    } catch (e) { if (g) { try { nw = Math.round(Number(g.netWorth) || 0); } catch (e2) {} } }
    var n = 0;
    for (var i = 0; i < DLC_ACHS.length; i++) { if (dlcAch[DLC_ACHS[i].id]) n++; }
    return [
      ['Outcome', (kind === 'win' ? 'Financial Independence' : 'Bankruptcy')],
      ['Months', String(months)],
      ['Final net worth', fmt(nw)],
      ['Peak net worth', fmt(peak)],
      ['Shield', reviveUsedThisRun ? 'used' : 'unused'],
      ['DLC achievements', n + '/' + DLC_ACHS.length],
      ['Best net worth ever', fmt(stats.bestNetWorth)],
      ['Wins / bankruptcies', stats.wins + ' / ' + stats.bankruptcies]
    ];
  } catch (e) { return []; }
}
function appendRunReport(kind) {
  try {
    var hostId = kind === 'win' ? 'win-screen' : 'lose-screen';
    var host = $(hostId);
    if (!host) return;
    var old = $('ff-dlc-runreport');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var box = document.createElement('div');
    box.id = 'ff-dlc-runreport';
    var h = document.createElement('h3');
    h.textContent = kind === 'win' ? '📋 DLC Run Report' : '📋 DLC Restructure Notes';
    box.appendChild(h);
    var t = document.createElement('table');
    var rows = runSummaryRows(kind);
    rows.forEach(function (r) {
      var tr = document.createElement('tr');
      var a = document.createElement('td'); a.textContent = r[0];
      var b = document.createElement('td'); b.textContent = r[1];
      tr.appendChild(a); tr.appendChild(b); t.appendChild(tr);
    });
    box.appendChild(t);
    host.appendChild(box);
  } catch (e) {}
}

var booted = false;
function boot() {
  try {
    if (booted) return;
    booted = true;
    safe(injectCSS);
    safe(applySettings);
    safe(ensureDaily);
    safe(buildDlcBar);
    safe(showTutorialBar);
    safe(buildFieldGuide);
    safe(installWrappers);
    try {
      var g = gameStateRef();
      if (g && g.profile) takeSnap(g);
    } catch (e) {}
    try {
      setInterval(function () {
        try { pollOnce(); } catch (e) {}
        try { if (settings.dailyEnabled) applyDailyModifiers(); } catch (e) {}
      }, 400);
    } catch (e) {}
    try {
      document.addEventListener('keydown', function (e) {
        try {
          var t = e.target;
          if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
          if (e.key === 'h' || e.key === 'H') toggleFieldGuide();
          else if (e.key === 'Escape') toggleFieldGuide(false);
        } catch (err) {}
      });
    } catch (e) {}
    try { setTimeout(function () { try { refreshDlcBar(); } catch (e) {} }, 1200); } catch (e) {}
  } catch (e) {}
}

try {
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
    try { setTimeout(function () { try { installWrappers(); refreshDlcBar(); } catch (e) {} }, 2500); } catch (e) {}
  }
} catch (e) {}

})();


