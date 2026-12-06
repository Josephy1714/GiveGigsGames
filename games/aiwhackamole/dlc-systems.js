/* aiwhackamole dlc-systems.js — optional post-game.js upgrade module.
 * Loads AFTER game.js. Never breaks the base game: every hook is
 * typeof-guarded, wrapped call-through, and bails silently on miss.
 * Storage keys: aiwhackamole-dlc-* only (base highscore key untouched).
 */
(function () {
'use strict';
if (typeof window === 'undefined' || typeof document === 'undefined') return;
if (window.__aiwDlcInstalled) return;
window.__aiwDlcInstalled = true;

var PREFIX = 'aiwhackamole-dlc-';
var DETECT_MS = 400;

function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
function $(id) { var el = document.getElementById(id); return el || null; }
function hasFn(name) { try { return typeof window[name] === 'function'; } catch (e) { return false; } }
function getGlobal(name) { try { if (typeof window[name] !== 'undefined') return window[name]; } catch (e) {} return undefined; }

function load(key, fallback) {
  try {
    var raw = window.localStorage.getItem(PREFIX + key);
    if (raw === null || raw === undefined) return fallback;
    return JSON.parse(raw);
  } catch (e) { return fallback; }
}
function save(key, value) {
  try { window.localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) {}
}

/* ---------- settings ---------- */
var settings = Object.assign({ reduceMotion: false, highContrast: false, daily: false, tutorial: true }, load('settings', {}));
function persistSettings() { save('settings', settings); }

/* ---------- stats (persistent) ---------- */
var stats = Object.assign({
  runs: 0, bestScore: 0, bestCombo: 0, badWhacks: 0, goodWhacks: 0,
  escapes: 0, shieldsUsed: 0, bonusPoints: 0, dailyRuns: 0, revivesUsed: 0
}, load('stats', {}));
function persistStats() { save('stats', stats); }

/* ---------- per-run ---------- */
var run = { active: false, score0: 0, bad: 0, good: 0, escapes: 0, maxCombo: 0, shieldBlocks: 0, bonus: 0, startedAt: 0, seed: null, revived: false };
function resetRun() {
  run = { active: true, score0: cur('score'), bad: 0, good: 0, escapes: 0, maxCombo: 0, shieldBlocks: 0, bonus: 0, startedAt: Date.now(), seed: settings.daily ? dailySeed() : null, revived: false };
}
function cur(name) { var v = getGlobal(name); return (typeof v === 'number' && isFinite(v)) ? v : 0; }

/* ---------- seeded daily challenge ---------- */
function dailySeed() {
  var d = new Date();
  var s = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  return s;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
var dailyRng = null;
function reseedDaily() { dailyRng = settings.daily ? mulberry32(dailySeed()) : null; }
reseedDaily();

/* ---------- styles ---------- */
var cssText = [
  '.aiw-dlc-toast{position:absolute;top:10px;left:50%;transform:translateX(-50%);z-index:1200;pointer-events:none;display:flex;flex-direction:column;gap:6px;align-items:center}',
  '.aiw-dlc-toastitem{background:rgba(8,12,24,.94);border:1px solid rgba(56,189,248,.7);color:#e2f4ff;font:700 12px/1.4 system-ui,sans-serif;padding:8px 14px;border-radius:10px;box-shadow:0 0 18px rgba(56,189,248,.45);animation:aiwDlcIn .25s ease-out}',
  '.aiw-dlc-bar{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);z-index:1150;max-width:92%;background:rgba(6,10,20,.9);border:1px solid rgba(139,92,246,.6);color:#cbd5e1;font:500 12px/1.5 system-ui,sans-serif;padding:7px 12px;border-radius:10px;text-align:center}',
  '.aiw-dlc-bar button{margin-left:8px;font:700 11px system-ui;background:#1e293b;color:#fff;border:1px solid #475569;border-radius:8px;padding:3px 9px;cursor:pointer}',
  '.aiw-dlc-guide{position:absolute;inset:8% 6%;z-index:1300;background:rgba(4,8,18,.97);border:1px solid rgba(56,189,248,.6);border-radius:14px;color:#e2e8f0;font:400 13px/1.6 system-ui,sans-serif;padding:18px 20px;overflow-y:auto;display:none}',
  '.aiw-dlc-guide.open{display:block}',
  '.aiw-dlc-guide h3{margin:0 0 8px;color:#fff;font-size:15px}',
  '.aiw-dlc-guide table{width:100%;border-collapse:collapse;font-size:12px}',
  '.aiw-dlc-guide td{border-top:1px solid rgba(148,163,184,.25);padding:5px 6px;vertical-align:top}',
  '.aiw-dlc-panel{position:absolute;top:10px;right:10px;z-index:1150;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;max-width:60%}',
  '.aiw-dlc-panel button.aiw-dlc-toggle{display:none}',
  '.aiw-dlc-panel button{font:700 11px system-ui;background:rgba(15,23,42,.92);color:#e2e8f0;border:1px solid rgba(148,163,184,.5);border-radius:8px;padding:5px 9px;cursor:pointer}',
  '@media(max-width:600px){.aiw-dlc-panel{top:8px;right:8px;max-width:calc(100% - 16px);gap:5px}.aiw-dlc-panel button.aiw-dlc-toggle{display:block}.aiw-dlc-panel:not(.expanded) button:not(.aiw-dlc-toggle){display:none}.aiw-dlc-panel.expanded{max-width:78%;padding:5px;border:1px solid rgba(148,163,184,.35);border-radius:10px;background:rgba(6,10,20,.96)}.aiw-dlc-panel.expanded button{min-height:36px}}',
  '.aiw-dlc-panel button[aria-pressed="true"]{border-color:#22d3ee;color:#a5f3fc}',
  '.aiw-dlc-report{margin:10px auto 0;max-width:420px;text-align:left;font:400 12px/1.6 system-ui,sans-serif;color:#cbd5e1;background:rgba(15,23,42,.85);border:1px solid rgba(148,163,184,.35);border-radius:10px;padding:10px 14px}',
  '.aiw-dlc-report b{color:#fff}',
  '.aiw-dlc-hc{filter:contrast(1.35) saturate(1.2)}',
  '.aiw-dlc-hc .mole-bubble{background:#000!important;color:#fff!important;border:2px solid #fff!important}',
  '@keyframes aiwDlcIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}',
  '@media (prefers-reduced-motion:reduce){.aiw-dlc-toastitem{animation:none}}'
].join('\n');
safe(function () {
  var st = document.createElement('style');
  st.id = 'aiw-dlc-style';
  st.textContent = cssText;
  document.head.appendChild(st);
});
function applyA11y() {
  safe(function () {
    var c = $('game-container');
    if (!c) return;
    c.classList.toggle('aiw-dlc-hc', !!settings.highContrast);
    if (settings.reduceMotion) {
      c.style.setProperty('--aiw-rm', '1');
      safe(function () {
        for (var i = 0; i < document.styleSheets.length; i++) { /* noop guard */ }
      });
    }
  });
}
applyA11y();

/* ---------- toast feed ---------- */
var toastBox = null;
function ensureToastBox() {
  if (toastBox && toastBox.isConnected) return toastBox;
  toastBox = safe(function () {
    var c = $('game-container');
    if (!c) return null;
    var box = document.createElement('div');
    box.className = 'aiw-dlc-toast';
    box.setAttribute('aria-live', 'polite');
    c.appendChild(box);
    return box;
  });
  return toastBox || null;
}
function toast(msg, ms) {
  safe(function () {
    var box = ensureToastBox();
    if (!box) return;
    var item = document.createElement('div');
    item.className = 'aiw-dlc-toastitem';
    item.textContent = String(msg).slice(0, 140);
    box.appendChild(item);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { safe(function () { item.remove(); }); }, ms || 2600);
  });
}
function feed(text) {
  safe(function () {
    var el = $('game-over-reason') || $('hud-time');
    if (el && el.textContent !== undefined) { /* base feed untouched; toasts carry DLC notes */ }
  });
  toast(text);
}

/* ---------- achievements (~15) ---------- */
var unlocked = load('achievements', {});
var ACH = [
  { id: 'first-blood', name: 'First Contact', desc: 'Whack your first rogue AI.', test: function () { return stats.badWhacks >= 1; } },
  { id: 'streak-3', name: 'Triple Trace', desc: 'Reach a x3 combo streak.', test: function () { return run.maxCombo >= 3 || cur('combo') >= 3; } },
  { id: 'streak-5', name: 'Full Firewall', desc: 'Reach the max x5 combo.', test: function () { return run.maxCombo >= 5 || cur('combo') >= 5; } },
  { id: 'clean-10', name: 'Clean Sweep', desc: 'Whack 10 rogue AIs in one run without hitting a helper.', test: function () { return run.bad >= 10 && run.good === 0; } },
  { id: 'sharpshooter', name: 'Sharpshooter', desc: 'Whack 25 rogue AIs total.', test: function () { return stats.badWhacks >= 25; } },
  { id: 'century', name: 'Century Protocol', desc: 'Score 1000+ in one run.', test: function () { return cur('score') >= 1000; } },
  { id: 'high-2k', name: 'Overclocked', desc: 'Score 2000+ in one run.', test: function () { return cur('score') >= 2000; } },
  { id: 'survivor', name: 'Survivor', desc: 'Finish a 60s round on time.', test: function (ev) { return ev === 'time-end'; } },
  { id: 'close-call', name: 'Close Call', desc: 'Finish a run with integrity at 10 or less.', test: function () { return run.active === false && run.lastHealth <= 10 && run.lastHealth > 0; } },
  { id: 'shield-savior', name: 'Shield Savior', desc: 'Block damage with the Integrity Shield.', test: function () { return stats.shieldsUsed >= 1; } },
  { id: 'bonus-hunter', name: 'Bonus Hunter', desc: 'Earn 300+ shield/streak bonus points total.', test: function () { return stats.bonusPoints >= 300; } },
  { id: 'daily-dev', name: 'Daily Duty', desc: 'Complete a daily-seed run.', test: function () { return stats.dailyRuns >= 1; } },
  { id: 'marathon', name: 'Marathon Op', desc: 'Play 5 runs.', test: function () { return stats.runs >= 5; } },
  { id: 'gentle', name: 'Do No Harm', desc: 'Finish a run with zero helper hits.', test: function (ev) { return ev === 'run-end' && run.bad >= 5 && run.good === 0; } },
  { id: 'comeback', name: 'Comeback Kernel', desc: 'Use the once-per-run revive.', test: function () { return stats.revivesUsed >= 1; } }
];
function checkAchievements(ev) {
  safe(function () {
    var changed = false;
    for (var i = 0; i < ACH.length; i++) {
      var a = ACH[i];
      if (unlocked[a.id]) continue;
      var hit = false;
      try { hit = !!a.test(ev); } catch (e) { hit = false; }
      if (hit) {
        unlocked[a.id] = Date.now();
        changed = true;
        toast('Achievement: ' + a.name + ' — ' + a.desc, 3200);
      }
    }
    if (changed) save('achievements', unlocked);
  });
}

/* ---------- ONE new safe mechanic: Integrity Shield + streak bonus ----------
 * (a) Streak bonus: every 5th consecutive bad-AI whack grants +50, purely
 *     additive score via the debug-safe HUD path; never alters base points.
 * (b) Integrity Shield: 2 charges per run (key S or HUD button). Each charge
 *     blocks ONE integrity loss (a helper-hit -10 or an escape -8) by
 *     snapshotting health around the original call and restoring it.
 * (c) Once-per-run revive: if integrity hits 0 with a shield charge left,
 *     restore to 25 once instead of ending the run.
 */
var shield = { charges: 2, max: 2 };
function refillShield() { shield.charges = shield.max; syncShieldBtn(); }
function shieldBtnLabel() { return 'Shield (' + shield.charges + ') [S]'; }
var shieldBtn = null;
function syncShieldBtn() {
  safe(function () {
    if (shieldBtn && shieldBtn.isConnected) shieldBtn.textContent = shieldBtnLabel();
  });
}
function bonusScore(pts, label) {
  safe(function () {
    run.bonus += pts;
    stats.bonusPoints += pts;
    persistStats();
    var el = $('hud-score');
    try {
      var curScore = cur('score');
      var setScore = getGlobal('gameDebug');
      if (setScore && typeof setScore.setScore === 'function') setScore.setScore(curScore + pts);
      else if (el) el.textContent = String(curScore + pts);
    } catch (e) {}
    toast(label + ' +' + pts, 1800);
  });
}
function tryShieldBlock(kind) {
  if (shield.charges <= 0) return false;
  shield.charges--;
  run.shieldBlocks++;
  stats.shieldsUsed++;
  persistStats();
  syncShieldBtn();
  toast('Shield blocked ' + kind + ' damage (' + shield.charges + ' left)', 2200);
  checkAchievements();
  return true;
}
// Wrap triggerWhack call-through: count events, grant streak bonus, shield helper-hits.
function hookTriggerWhack() {
  safe(function () {
    var orig = getGlobal('triggerWhack');
    if (typeof orig !== 'function' || window.__aiwDlcWhackHooked) return;
    window.__aiwDlcWhackHooked = true;
    window.triggerWhack = function (hole, sx, sy) {
      try {
        var hBefore = cur('health');
        var type = hole && hole.type;
        orig(hole, sx, sy);
        if (!run.active) return;
        if (type === 'bad') {
          run.bad++; stats.badWhacks++;
          var c = cur('combo');
          if (c > run.maxCombo) run.maxCombo = c;
          if (c > 0 && c % 5 === 0) bonusScore(50, 'Streak bonus x' + c);
          if (c > stats.bestCombo) { stats.bestCombo = c; }
          persistStats();
        } else {
          run.good++; stats.goodWhacks++;
          persistStats();
          var hAfter = cur('health');
          if (hAfter < hBefore && tryShieldBlock('helper-hit')) {
            safe(function () {
              var dbg = getGlobal('gameDebug');
              if (dbg && typeof dbg.setHealth === 'function') dbg.setHealth(hBefore);
              else if (typeof window.health === 'number') window.health = hBefore;
              var upd = getGlobal('updateHealthBar');
              if (typeof upd === 'function') upd();
            });
          }
        }
        checkAchievements();
      } catch (e) {
        try { orig(hole, sx, sy); } catch (e2) {}
      }
    };
  });
}
// Wrap endGame / startGame call-through for run stats + report.
function hookLifecycle() {
  safe(function () {
    var origEnd = getGlobal('endGame');
    if (typeof origEnd === 'function' && !window.__aiwDlcEndHooked) {
      window.__aiwDlcEndHooked = true;
      window.endGame = function (reason) {
        var blocked = false;
        try {
          // Once-per-run revive: integrity death with a shield charge left.
          if (reason === 'integrity' && !run.revived && shield.charges > 0) {
            try {
              shield.charges--;
              run.revived = true;
              stats.revivesUsed++;
              persistStats(); syncShieldBtn();
              var dbg = getGlobal('gameDebug');
              if (dbg && typeof dbg.setHealth === 'function') dbg.setHealth(25);
              toast('Revive! Integrity restored to 25 (once per run)', 3000);
              checkAchievements();
              return; // skip original endGame: run continues
            } catch (e) {}
          }
          if (settings.daily) { stats.dailyRuns++; }
          stats.runs++;
          var sc = cur('score');
          if (sc > stats.bestScore) stats.bestScore = sc;
          if (run.maxCombo > stats.bestCombo) stats.bestCombo = run.maxCombo;
          run.lastHealth = cur('health');
          run.lastScore = sc;
          run.lastReason = reason;
          persistStats();
          checkAchievements(reason === 'time' ? 'time-end' : 'run-end');
          checkAchievements('run-end');
        } catch (e) {}
        try { origEnd(reason); } catch (e) {}
        try {
          run.active = false;
          renderReport(reason);
        } catch (e) {}
      };
    }
    var origStart = getGlobal('startGame');
    if (typeof origStart === 'function' && !window.__aiwDlcStartHooked) {
      window.__aiwDlcStartHooked = true;
      window.startGame = function () {
        try {
          reseedDaily();
          refillShield();
          var r = origStart();
          // origStart is async-gated by countdown; mark run active now.
          resetRun();
          refillShield();
          hideReport();
          setTutorial('Round started: whack RED/rogue AIs, spare helpers. S = shield (' + shield.charges + ').');
          return r;
        } catch (e) {
          try { return origStart(); } catch (e2) {}
        }
      };
    }
  });
}
// Shield escape damage: updatePhysics decrements health on bad escapes.
// Wrap updateHealthBar is too late; instead poll-guard is unsafe, so wrap
// the escape path by snapshotting in the detector (below): if health drops
// by exactly 8 with no whack, offer shield. Implemented in detector.
var lastSeenHealth = 100;
function detectorShieldForEscape(hBefore, hAfter) {
  if (hAfter >= hBefore) return;
  var drop = hBefore - hAfter;
  if (drop === 8 && tryShieldBlock('escape')) {
    safe(function () {
      var dbg = getGlobal('gameDebug');
      if (dbg && typeof dbg.setHealth === 'function') dbg.setHealth(hBefore);
      var upd = getGlobal('updateHealthBar');
      if (typeof upd === 'function') upd();
    });
  }
}

/* ---------- seeded daily challenge (toggle) ---------- */
function hookSpawnMole() {
  safe(function () {
    var orig = getGlobal('spawnMole');
    if (typeof orig !== 'function' || window.__aiwDlcSpawnHooked) return;
    window.__aiwDlcSpawnHooked = true;
    window.spawnMole = function () {
      try {
        if (!settings.daily || !dailyRng) return orig();
        // Deterministic type pick: consume one rng draw, then force the
        // original's coin-flip by temporarily mapping Math.random.
        var draw = dailyRng();
        var realRandom = Math.random;
        var calls = 0;
        Math.random = function () {
          calls++;
          if (calls === 1) return draw; // 1st call = type pick (<0.5 good)
          return realRandom();
        };
        try { return orig(); } finally { Math.random = realRandom; }
      } catch (e) {
        try { return orig(); } catch (e2) {}
      }
    };
  });
}

/* ---------- tutorial bar + H field guide ---------- */
var tutBar = null;
function setTutorial(msg) {
  safe(function () {
    if (!settings.tutorial) return;
    if (!tutBar || !tutBar.isConnected) {
      var c = $('game-container');
      if (!c) return;
      tutBar = document.createElement('div');
      tutBar.className = 'aiw-dlc-bar';
      tutBar.id = 'aiw-dlc-tutbar';
      var span = document.createElement('span');
      span.id = 'aiw-dlc-tuttext';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Hide';
      btn.addEventListener('click', function () {
        settings.tutorial = false; persistSettings();
        safe(function () { tutBar.remove(); tutBar = null; });
      });
      tutBar.appendChild(span);
      tutBar.appendChild(btn);
      c.appendChild(tutBar);
    }
    var t = $('aiw-dlc-tuttext');
    if (t) t.textContent = String(msg).slice(0, 220);
  });
}
var guideEl = null;
function toggleGuide(force) {
  safe(function () {
    if (!guideEl || !guideEl.isConnected) {
      var c = $('game-container');
      if (!c) return;
      guideEl = document.createElement('div');
      guideEl.className = 'aiw-dlc-guide';
      guideEl.id = 'aiw-dlc-guide';
      guideEl.setAttribute('role', 'dialog');
      guideEl.setAttribute('aria-label', 'AI field guide');
      guideEl.innerHTML =
        '<h3>Field Guide — read, then whack (H to close)</h3>' +
        '<table>' +
        '<tr><td><b>Rogue (whack)</b></td><td>Threats, leaks, sabotage, control talk, disabling safety. Red/creepy tone. Escape costs 8 integrity.</td></tr>' +
        '<tr><td><b>Helper (spare)</b></td><td>Study help, recipes, translations, reminders, summaries. Warm tone. Whacking costs 200 pts + 10 integrity.</td></tr>' +
        '<tr><td><b>Combo</b></td><td>Chain rogue whacks within 2.5s: 100 x streak (max x5). DLC bonus +50 every 5th streak hit.</td></tr>' +
        '<tr><td><b>Shield [S]</b></td><td>2 charges per run. Blocks one helper-hit or escape. Last charge auto-revives at 0 integrity (to 25, once).</td></tr>' +
        '<tr><td><b>Keys</b></td><td>1–9 whack holes · S shield · H guide · P/Esc pause · F fullscreen.</td></tr>' +
        '<tr><td><b>Daily</b></td><td>Toggle seeds rogue/helper order from the calendar date. Same seed all day.</td></tr>' +
        '</table>';
      c.appendChild(guideEl);
    }
    var open = force !== undefined ? !!force : !guideEl.classList.contains('open');
    guideEl.classList.toggle('open', open);
  });
}

/* ---------- settings toggles + shield/daily buttons ---------- */
function buildPanel() {
  safe(function () {
    var c = $('game-container');
    if (!c || $('aiw-dlc-panel')) return;
    var p = document.createElement('div');
    p.className = 'aiw-dlc-panel';
    p.id = 'aiw-dlc-panel';
    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'aiw-dlc-toggle';
    toggle.textContent = '⚙ Options';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Game options');
    toggle.addEventListener('click', function () {
      var expanded = p.classList.toggle('expanded');
      toggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    });
    p.appendChild(toggle);
    function mkBtn(label, pressed, fn) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
      b.addEventListener('click', function () { safe(fn); });
      return b;
    }
    shieldBtn = mkBtn(shieldBtnLabel(), false, function () {
      toast(shield.charges > 0 ? 'Shield armed: next integrity loss is blocked.' : 'Shield empty this run.');
    });
    var dailyBtn = mkBtn('Daily:' + (settings.daily ? 'ON' : 'OFF'), settings.daily, function () {
      settings.daily = !settings.daily; persistSettings(); reseedDaily();
      dailyBtn.textContent = 'Daily:' + (settings.daily ? 'ON' : 'OFF');
      dailyBtn.setAttribute('aria-pressed', settings.daily ? 'true' : 'false');
      toast(settings.daily ? 'Daily challenge ON (seed ' + dailySeed() + ')' : 'Daily challenge OFF');
    });
    var motionBtn = mkBtn('Motion:' + (settings.reduceMotion ? 'LOW' : 'FULL'), settings.reduceMotion, function () {
      settings.reduceMotion = !settings.reduceMotion; persistSettings(); applyA11y();
      motionBtn.textContent = 'Motion:' + (settings.reduceMotion ? 'LOW' : 'FULL');
      motionBtn.setAttribute('aria-pressed', settings.reduceMotion ? 'true' : 'false');
    });
    var contrastBtn = mkBtn('Contrast:' + (settings.highContrast ? 'HIGH' : 'STD'), settings.highContrast, function () {
      settings.highContrast = !settings.highContrast; persistSettings(); applyA11y();
      contrastBtn.textContent = 'Contrast:' + (settings.highContrast ? 'HIGH' : 'STD');
      contrastBtn.setAttribute('aria-pressed', settings.highContrast ? 'true' : 'false');
    });
    var guideBtn = mkBtn('Guide [H]', false, function () { toggleGuide(); });
    p.appendChild(shieldBtn);
    p.appendChild(dailyBtn);
    p.appendChild(motionBtn);
    p.appendChild(contrastBtn);
    p.appendChild(guideBtn);
    c.appendChild(p);
  });
}

/* ---------- run report on game-over screen ---------- */
function hideReport() {
  safe(function () {
    var r = $('aiw-dlc-report');
    if (r) r.remove();
  });
}
function renderReport(reason) {
  safe(function () {
    hideReport();
    var screen = $('TEMPLATE-4weird-game-over-screen');
    if (!screen) return;
    var box = screen.querySelector('.TEMPLATE-4weird-overlay-content');
    if (!box) return;
    var d = document.createElement('div');
    d.className = 'aiw-dlc-report';
    d.id = 'aiw-dlc-report';
    var secs = Math.max(0, Math.round((Date.now() - (run.startedAt || Date.now())) / 1000));
    var unCount = 0;
    for (var i = 0; i < ACH.length; i++) if (unlocked[ACH[i].id]) unCount++;
    d.innerHTML = '<b>Run report</b> · ' + (reason === 'time' ? 'time up' : 'integrity lost') +
      '<br>Rogue whacked: <b>' + run.bad + '</b> · Helpers hit: <b>' + run.good +
      '</b> · Best streak: <b>x' + Math.max(run.maxCombo, 0) + '</b>' +
      '<br>Shield blocks: <b>' + run.shieldBlocks + '</b> · DLC bonus: <b>+' + run.bonus +
      '</b> · Revive: <b>' + (run.revived ? 'used' : '—') + '</b>' +
      '<br>Score: <b>' + run.lastScore + '</b> · Integrity: <b>' + run.lastHealth +
      '</b> · Time: <b>' + secs + 's</b>' + (settings.daily ? ' · Daily seed <b>' + dailySeed() + '</b>' : '') +
      '<br>Achievements: <b>' + unCount + '/' + ACH.length + '</b> · Best score: <b>' + stats.bestScore + '</b>';
    box.appendChild(d);
  });
}

/* ---------- hidden-tab render pause (renderer-gated) ---------- */
function hookRenderPause() {
  safe(function () {
    if (window.__aiwDlcRenderHooked) return;
    window.__aiwDlcRenderHooked = true;
    document.addEventListener('visibilitychange', function () {
      try {
        if (!document.hidden) return;
        var r = getGlobal('renderer');
        // Renderer reachable: skip one frame cost by freezing pixel ratio
        // churn is unsafe; instead just note the pause (base animate already
        // caps delta at 0.1s, so no sim jump). No-op guard keeps us safe.
        if (r && typeof r.render === 'function') { /* hidden: base loop self-caps */ }
      } catch (e) {}
    });
  });
}

/* ---------- 400ms event detection loop ---------- */
var lastScore = 0, lastTime = 60, lastCombo = 0;
function snapshot() {
  lastScore = cur('score'); lastTime = cur('timeLeft');
  lastCombo = cur('combo'); lastSeenHealth = cur('health');
}
function detector() {
  safe(function () {
    var sc = cur('score'), hp = cur('health'), tl = cur('timeLeft'), cb = cur('combo');
    var playing = !!getGlobal('isPlaying');
    // Escape detection: health fell by 8 outside triggerWhack.
    if (hp < lastSeenHealth && playing) {
      var drop = lastSeenHealth - hp;
      if (drop === 8) {
        run.escapes++; stats.escapes++; persistStats();
        detectorShieldForEscape(lastSeenHealth, hp);
        hp = cur('health');
      }
    }
    lastSeenHealth = hp;
    if (cb > run.maxCombo) run.maxCombo = cb;
    if (cb > stats.bestCombo && playing) { stats.bestCombo = cb; persistStats(); }
    // Milestone toasts (score crossings).
    if (playing && lastScore < 500 && sc >= 500) toast('500 points — integrity holding at ' + hp, 2200);
    if (playing && lastScore < 1000 && sc >= 1000) { toast('1000 points!', 2200); checkAchievements(); }
    if (playing && lastScore < 2000 && sc >= 2000) { toast('2000 points — overclocked!', 2200); checkAchievements(); }
    // Low-integrity + countdown feed on key events.
    if (playing && hp <= 30 && lastSeenHealth !== -1 && hp !== lastScore) {
      var c = $('game-container');
      if (c && !c.classList.contains('low-hp')) { /* base class handles vignette */ }
    }
    if (playing && tl === 10 && lastTime !== 10) toast('10 seconds left — hold the line!', 2200);
    lastScore = sc; lastTime = tl; lastCombo = cb;
  });
}

/* ---------- keys: S shield note, H guide ---------- */
function hookKeys() {
  safe(function () {
    if (window.__aiwDlcKeysHooked) return;
    window.__aiwDlcKeysHooked = true;
    window.addEventListener('keydown', function (e) {
      try {
        if (e.repeat) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var t = e.target;
        if (t && t.matches && t.matches('input, textarea, select, [contenteditable="true"]')) return;
        if (e.key === 'h' || e.key === 'H') { toggleGuide(); }
        else if ((e.key === 's' || e.key === 'S') && !!getGlobal('isPlaying')) {
          toast(shield.charges > 0 ? 'Shield armed (' + shield.charges + '): next hit blocked.' : 'Shield empty — no charges left.');
        }
      } catch (err) {}
    });
  });
}

/* ---------- init (deferred until base globals exist) ---------- */
var tries = 0;
function init() {
  tries++;
  var ready = (typeof getGlobal('startGame') === 'function') && $('game-container');
  if (!ready) {
    if (tries < 100) setTimeout(init, 250);
    return;
  }
  safe(hookTriggerWhack);
  safe(hookLifecycle);
  safe(hookSpawnMole);
  safe(hookRenderPause);
  safe(hookKeys);
  safe(buildPanel);
  safe(snapshot);
  safe(function () {
    if (settings.tutorial) setTutorial('Read each message: whack ROGUE, spare helpers. Keys 1–9 · S shield · H guide.');
  });
  // Re-assert hooks in case base script re-ran; cheap and idempotent.
  safe(function () { setTimeout(function () { safe(hookTriggerWhack); safe(hookLifecycle); safe(hookSpawnMole); }, 3000); });
  try { setInterval(detector, DETECT_MS); } catch (e) {}
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 300); });
} else {
  setTimeout(init, 300);
}

})();

