// The Lost City of Customers - DLC Systems Module (v1)
// Additive gameplay systems: achievements, run stats, Deep Scan charges,
// daily challenge mode, tutorial, settings, milestone toasts and a
// hidden-tab render pause. Loads AFTER game.js and only wraps globals.
(function () {
  'use strict';
  if (window.__lostCityDLC) return;
  window.__lostCityDLC = { version: 1 };
  try {
    if (typeof window.scanTile !== 'function' || typeof window.setupSector !== 'function') return;
  } catch (_) { return; }

  // ---------------------------------------------------------------- utils
  function $(id) { try { return document.getElementById(id); } catch (_) { return null; } }
  function read() { // snapshot shared game state without throwing
    try {
      return {
        sector: (typeof sector !== 'undefined') ? sector : 1,
        score: (typeof score !== 'undefined') ? score : 0,
        streak: (typeof streak !== 'undefined') ? streak : 0,
        found: (typeof foundCount !== 'undefined') ? foundCount : 0,
        target: (typeof sectorTargetCount !== 'undefined') ? sectorTargetCount : 5,
        scansLeft: (typeof scansLeft !== 'undefined') ? scansLeft : 0,
        active: (typeof gameActive !== 'undefined') ? gameActive : false
      };
    } catch (_) { return { sector: 1, score: 0, streak: 0, found: 0, target: 5, scansLeft: 0, active: false }; }
  }
  function storeGet(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object') ? parsed : fallback;
    } catch (_) { return fallback; }
  }
  function storeSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
  }

  var STATS_KEY = 'lost-city-dlc-stats-v1';
  var ACH_KEY = 'lost-city-dlc-achievements-v1';
  var TUT_KEY = 'lost-city-dlc-tutorial-v1';
  var SET_KEY = 'lost-city-dlc-settings-v1';

  var stats = Object.assign(
    { runs: 0, captures: 0, scans: 0, bestStreak: 0, bestScore: 0, bestSector: 1, deepScansUsed: 0, challengesWon: 0 },
    storeGet(STATS_KEY, {})
  );
  var unlocked = storeGet(ACH_KEY, {});
  var settings = Object.assign({ reducedMotion: false, highContrast: false }, storeGet(SET_KEY, {}));
  function saveStats() { storeSet(STATS_KEY, stats); }
  function saveAch() { storeSet(ACH_KEY, unlocked); }
  function saveSettings() { storeSet(SET_KEY, settings); }

  // Per-sector / per-run trackers (reset by wrapped lifecycle hooks).
  var run = { scoreStart: 0, scans: 0, captures: 0, misses: 0, deepUsed: 0, maxStreak: 0 };
  var challenge = { active: false, mult: 1, label: '', scansDelta: 0 };
  var deepCharges = 0;

  // ---------------------------------------------------------------- toasts
  var toastWrap = null;
  function ensureToasts() {
    if (toastWrap) return toastWrap;
    toastWrap = document.createElement('div');
    toastWrap.setAttribute('aria-live', 'polite');
    Object.assign(toastWrap.style, {
      position: 'absolute', left: '12px', top: '12px', zIndex: '30',
      display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: 'min(320px, 70%)',
      pointerEvents: 'none'
    });
    const host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
    try { host.style.position = host.style.position || 'relative'; } catch (_) {}
    host.appendChild(toastWrap);
    return toastWrap;
  }
  function toast(title, body, ms) {
    try {
      const wrap = ensureToasts();
      const el = document.createElement('div');
      Object.assign(el.style, {
        background: 'rgba(2,6,23,0.92)', border: '1px solid #34d399', borderRadius: '10px',
        color: '#ecfdf5', padding: '8px 12px', font: '600 12px/1.4 system-ui', pointerEvents: 'auto',
        boxShadow: '0 6px 24px rgba(0,0,0,0.45)'
      });
      const strong = document.createElement('div');
      strong.textContent = title;
      strong.style.color = '#6ee7b7';
      el.appendChild(strong);
      if (body) {
        const sub = document.createElement('div');
        sub.textContent = body;
        sub.style.fontWeight = '400';
        sub.style.color = '#d1fae5';
        el.appendChild(sub);
      }
      wrap.appendChild(el);
      while (wrap.children.length > 3) wrap.removeChild(wrap.firstChild);
      setTimeout(function () { try { el.remove(); } catch (_) {} }, ms || 3200);
    } catch (_) {}
  }

  // ------------------------------------------------------------ achievements
  var ACHIEVEMENTS = [
    { id: 'first-capture', name: 'First Contact', desc: 'Capture your first customer database.' },
    { id: 'streak-3', name: 'Hot Streak x3', desc: 'Capture 3 in a row without missing.' },
    { id: 'streak-5', name: 'Signal Locked x5', desc: 'Capture 5 in a row without missing.' },
    { id: 'streak-8', name: 'Unstoppable x8', desc: 'Capture 8 in a row without missing.' },
    { id: 'sector-2', name: 'Sector Explorer', desc: 'Reach Sector 2.' },
    { id: 'sector-3', name: 'Deep Sweep', desc: 'Reach Sector 3.' },
    { id: 'sector-5', name: 'Lost City Legend', desc: 'Reach Sector 5.' },
    { id: 'sector-8', name: 'Beyond the Grid', desc: 'Reach Sector 8.' },
    { id: 'perfect-sector', name: 'Flawless Sweep', desc: 'Clear a sector with zero missed scans.' },
    { id: 'deep-1', name: 'Deep Vision', desc: 'Spend a Deep Scan charge.' },
    { id: 'deep-10', name: 'Cartographer', desc: 'Spend 10 Deep Scan charges across runs.' },
    { id: 'score-5k', name: 'Signal Tycoon', desc: 'Score 5,000 points in one run.' },
    { id: 'score-15k', name: 'Grid Overlord', desc: 'Score 15,000 points in one run.' },
    { id: 'caps-25', name: 'Database Hunter', desc: 'Capture 25 customers across runs.' },
    { id: 'caps-100', name: 'Archivist', desc: 'Capture 100 customers across runs.' },
    { id: 'runs-5', name: 'Persistent Probe', desc: 'Start 5 runs.' },
    { id: 'runs-25', name: 'Veteran Scanner', desc: 'Start 25 runs.' },
    { id: 'challenge-1', name: 'Daily Daredevil', desc: 'Clear a sector in Daily Challenge mode.' },
    { id: 'comeback', name: 'Last Ping', desc: 'Clear a sector with 3 or fewer scans left.' },
    { id: 'decoy-dodge', name: 'Noise Filter', desc: 'Clear a sector without hitting a decoy.' }
  ];
  var decoyHitThisSector = false;
  function unlock(id) {
    if (unlocked[id]) return;
    const def = ACHIEVEMENTS.find(function (a) { return a.id === id; });
    unlocked[id] = Date.now();
    saveAch();
    toast('🏆 ' + (def ? def.name : id), def ? def.desc : '');
  }
  function checkScoreAch(s) {
    if (s >= 5000) unlock('score-5k');
    if (s >= 15000) unlock('score-15k');
    if (stats.captures >= 25) unlock('caps-25');
    if (stats.captures >= 100) unlock('caps-100');
    if (stats.runs >= 5) unlock('runs-5');
    if (stats.runs >= 25) unlock('runs-25');
    if (stats.deepScansUsed >= 10) unlock('deep-10');
  }

  // ------------------------------------------------------- victory / feedback
  var jingleCtx = null;
  function jingle(kind) {
    try {
      if (typeof isMuted !== 'undefined' && isMuted) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!jingleCtx) jingleCtx = new AC();
      if (jingleCtx.state === 'suspended') jingleCtx.resume();
      const seq = kind === 'sector' ? [523, 659, 784, 1047] : kind === 'streak' ? [660, 880] : [392, 523];
      seq.forEach(function (freq, i) {
        const now = jingleCtx.currentTime + i * 0.09;
        const osc = jingleCtx.createOscillator();
        const gain = jingleCtx.createGain();
        osc.connect(gain); gain.connect(jingleCtx.destination);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now); osc.stop(now + 0.24);
      });
    } catch (_) {}
  }
  var lastStreakToast = 0;
  function streakFeedback(streak) {
    if (streak >= 8 && lastStreakToast < 8) { lastStreakToast = 8; unlock('streak-8'); toast('🔥 8-capture streak!', 'The grid fears you. +combo heat'); jingle('streak'); }
    else if (streak >= 5 && lastStreakToast < 5) { lastStreakToast = 5; unlock('streak-5'); toast('⚡ 5-capture streak!', 'Signal locked on.'); jingle('streak'); }
    else if (streak >= 3 && lastStreakToast < 3) { lastStreakToast = 3; unlock('streak-3'); toast('✨ 3-capture streak!', 'Keep it clean for milestone bonuses.'); }
  }

  // ------------------------------------------------------------- deep scan
  function nearestUnfound() {
    try {
      if (typeof targets === 'undefined' || typeof terrainTiles === 'undefined') return null;
      const cr = (typeof cursorR !== 'undefined') ? cursorR : 0;
      const cc = (typeof cursorC !== 'undefined') ? cursorC : 0;
      let best = null; let bestD = 1e9;
      for (const t of targets) {
        if (t.found) continue;
        const d = Math.hypot(t.r - cr, t.c - cc);
        if (d < bestD) { bestD = d; best = t; }
      }
      return best;
    } catch (_) { return null; }
  }
  function useDeepScan() {
    try {
      if ((typeof gameActive !== 'undefined' ? gameActive : false) !== true) { toast('Deep Scan', 'Start a run first.'); return; }
      if (deepCharges <= 0) { toast('Deep Scan', 'No charges left this sector. Captures earn more.'); return; }
      const t = nearestUnfound();
      if (!t) { toast('Deep Scan', 'No hidden targets remain.'); return; }
      deepCharges--;
      run.deepUsed++;
      stats.deepScansUsed++;
      saveStats();
      t.revealed = true;
      try { t.mesh.visible = true; } catch (_) {}
      unlock('deep-1');
      checkScoreAch(read().score);
      try { if (typeof playCapture === 'function') playCapture(); } catch (_) { jingle('sector'); }
      toast('🛰 Deep Scan (' + deepCharges + ' left)', 'Target triangulated near row ' + (t.r + 1) + ', col ' + (t.c + 1) + '.');
      refreshPanel();
    } catch (_) {}
  }

  // -------------------------------------------------------- daily challenge
  function dailyInfo() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const day = Math.floor((now - start) / 86400000);
    const modes = [
      { key: 'low-battery', label: 'Low Battery: -4 scans/sector, scores x1.25', scansDelta: -4, mult: 1.25 },
      { key: 'static-storm', label: 'Static Storm: +2 decoys, captures +2 bonus scans', scansDelta: 0, mult: 1.1, decoys: 2 },
      { key: 'gold-rush', label: 'Gold Rush: captures worth +150 pts, no scan refund change', scansDelta: 0, mult: 1.0, bonus: 150 },
      { key: 'marathon', label: 'Marathon: +4 scans/sector, scores x0.9', scansDelta: 4, mult: 0.9 }
    ];
    return { day: day, mode: modes[day % modes.length] };
  }
  function applyChallengeDelta() {
    try {
      if (!challenge.active) return;
      if (challenge.scansDelta && typeof scansLeft !== 'undefined') {
        scansLeft = Math.max(1, scansLeft + challenge.scansDelta);
        if (typeof updateHUD === 'function') updateHUD();
      }
    } catch (_) {}
  }

  // ----------------------------------------------------------------- panel
  var panel = null; var deepBtn = null; var chalBtn = null; var helpBtn = null; var chalLabel = null;
  function buildPanel() {
    if (panel) return;
    try {
      panel = document.createElement('div');
      panel.className = 'scanner-dlc-panel';
      Object.assign(panel.style, {
        position: 'absolute', right: '12px', top: '12px', zIndex: '30',
        display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'stretch'
      });
      function mkBtn(text, title) {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = text; b.title = title;
        Object.assign(b.style, {
          minHeight: '36px', padding: '6px 10px', border: '1px solid #34d399',
          borderRadius: '8px', color: '#ecfdf5', background: 'rgba(2,6,23,0.85)',
          font: '600 12px system-ui', cursor: 'pointer'
        });
        panel.appendChild(b);
        return b;
      }
      deepBtn = mkBtn('🛰 Deep Scan (1)', 'Reveal the nearest hidden customer database');
      deepBtn.addEventListener('click', function (e) { e.stopPropagation(); useDeepScan(); });
      chalBtn = mkBtn('🎯 Daily: off', 'Toggle the seeded daily challenge modifier');
      chalBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        challenge.active = !challenge.active;
        if (challenge.active) {
          const info = dailyInfo();
          challenge.mult = info.mode.mult; challenge.label = info.mode.label;
          challenge.scansDelta = info.mode.scansDelta;
          applyChallengeDelta();
          toast('🎯 Daily Challenge ON', info.mode.label);
        } else {
          challenge.mult = 1; challenge.label = ''; challenge.scansDelta = 0;
          toast('🎯 Daily Challenge OFF', 'Standard survey rules restored.');
        }
        refreshPanel();
      });
      helpBtn = mkBtn('❓ Field Guide', 'Open the quick field guide overlay');
      helpBtn.addEventListener('click', function (e) { e.stopPropagation(); toggleGuide(true); });
      chalLabel = document.createElement('div');
      chalLabel.className = 'scanner-daily-label';
      Object.assign(chalLabel.style, { color: '#6ee7b7', font: '600 11px system-ui', textAlign: 'right' });
      panel.appendChild(chalLabel);
      const host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
      host.appendChild(panel);
      refreshPanel();
    } catch (_) {}
  }
  function refreshPanel() {
    try {
      if (deepBtn) deepBtn.textContent = '🛰 Deep Scan (' + deepCharges + ')';
      if (chalBtn) {
        const info = dailyInfo();
        chalBtn.textContent = challenge.active ? '🎯 Daily: ON' : ('🎯 Daily: ' + info.mode.key);
      }
      if (chalLabel) chalLabel.textContent = challenge.active ? challenge.label : dailyInfo().mode.label;
    } catch (_) {}
  }

  // ------------------------------------------------------------ field guide
  var guideEl = null;
  var GUIDE_HTML = [
    '<b>1 · Move</b> — click a tile, or steer with arrows/WASD and press Space.',
    '<b>2 · Read the heat</b> — orange = adjacent · teal = within 3 · slate = cold. Purple = decoy static, avoid it.',
    '<b>3 · Capture</b> — land directly on a database: +3 bonus scans and streak points.',
    '<b>4 · Deep Scan</b> — 1 charge per sector (+1 every 3 captures). Reveals the nearest database.',
    '<b>5 · Survive</b> — clear every database before scans run out. P pauses.'
  ];
  function toggleGuide(show) {
    try {
      if (!guideEl) {
        guideEl = document.createElement('div');
        guideEl.setAttribute('role', 'dialog');
        guideEl.setAttribute('aria-label', 'Field guide');
        Object.assign(guideEl.style, {
          position: 'absolute', inset: '0', zIndex: '40', display: 'none',
          alignItems: 'center', justifyContent: 'center', background: 'rgba(2,6,23,0.78)'
        });
        const card = document.createElement('div');
        Object.assign(card.style, {
          background: '#022c22', border: '1px solid #34d399', borderRadius: '12px',
          color: '#ecfdf5', padding: '18px 20px', maxWidth: 'min(440px, 88%)',
          font: '400 13px/1.65 system-ui'
        });
        const h = document.createElement('div');
        h.textContent = '❓ Field Guide — Customer Survey Protocol';
        h.style.cssText = 'font-weight:700;margin-bottom:8px;color:#6ee7b7';
        card.appendChild(h);
        GUIDE_HTML.forEach(function (line) {
          const p = document.createElement('div');
          p.innerHTML = line; // static strings owned by this module
          card.appendChild(p);
        });
        const close = document.createElement('button');
        close.type = 'button'; close.textContent = 'Close (H)';
        close.style.cssText = 'margin-top:12px;min-height:38px;padding:6px 14px;border-radius:8px;border:1px solid #34d399;background:#064e3b;color:#ecfdf5;cursor:pointer;font:600 13px system-ui';
        close.addEventListener('click', function (e) { e.stopPropagation(); toggleGuide(false); });
        card.appendChild(close);
        guideEl.appendChild(card);
        guideEl.addEventListener('click', function (e) { if (e.target === guideEl) toggleGuide(false); });
        const host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
        host.appendChild(guideEl);
      }
      guideEl.style.display = show ? 'flex' : 'none';
    } catch (_) {}
  }

  // --------------------------------------------------------------- tutorial
  function maybeTutorial() {
    try {
      if (storeGet(TUT_KEY, null)) return;
      const bar = document.createElement('div');
      bar.className = 'scanner-tutorial';
      Object.assign(bar.style, {
        position: 'absolute', left: '50%', bottom: '12px', transform: 'translateX(-50%)', zIndex: '31',
        background: 'rgba(2,6,23,0.92)', border: '1px solid #34d399', borderRadius: '10px',
        color: '#ecfdf5', padding: '10px 14px', font: '400 12px/1.5 system-ui', maxWidth: 'min(480px, 92%)',
        textAlign: 'center'
      });
      bar.textContent = '👋 New surveyor? Click any tile to ping it — orange means a database is adjacent. Captures refund +3 scans.';
      const ok = document.createElement('button');
      ok.type = 'button'; ok.textContent = 'Got it';
      ok.style.cssText = 'margin-left:10px;min-height:32px;padding:4px 12px;border-radius:8px;border:1px solid #34d399;background:#064e3b;color:#ecfdf5;cursor:pointer;font:600 12px system-ui';
      ok.addEventListener('click', function (e) {
        e.stopPropagation();
        storeSet(TUT_KEY, { seen: Date.now() });
        try { bar.remove(); } catch (_) {}
      });
      bar.appendChild(ok);
      const host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
      host.appendChild(bar);
      setTimeout(function () { try { if (bar.parentElement) bar.remove(); } catch (_) {} }, 20000);
    } catch (_) {}
  }

  // --------------------------------------------------------------- settings
  function applySettings() {
    try {
      const canvas = $('TEMPLATE-4weird-gameCanvas');
      if (canvas) {
        canvas.style.filter = settings.highContrast ? 'contrast(1.25) saturate(1.3)' : '';
      }
    } catch (_) {}
  }
  function buildSettings() {
    try {
      const bar = document.createElement('div');
      bar.className = 'scanner-settings';
      Object.assign(bar.style, {
        position: 'absolute', left: '12px', bottom: '12px', zIndex: '30',
        display: 'flex', gap: '6px'
      });
      function tgl(label, get, set) {
        const b = document.createElement('button');
        b.type = 'button';
        Object.assign(b.style, {
          minHeight: '32px', padding: '4px 10px', borderRadius: '8px',
          border: '1px solid #64748b', background: 'rgba(2,6,23,0.85)',
          color: '#e2e8f0', font: '600 11px system-ui', cursor: 'pointer'
        });
        function paint() { b.textContent = (get() ? '✓ ' : '') + label; }
        b.addEventListener('click', function (e) { e.stopPropagation(); set(!get()); saveSettings(); applySettings(); paint(); });
        paint();
        bar.appendChild(b);
        return b;
      }
      tgl('Reduce motion', function () { return settings.reducedMotion; }, function (v) { settings.reducedMotion = v; });
      tgl('High contrast', function () { return settings.highContrast; }, function (v) { settings.highContrast = v; });
      const host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
      host.appendChild(bar);
      applySettings();
    } catch (_) {}
  }

  // ------------------------------------------------------ run summary panel
  var summaryEl = null;
  function showSummary() {
    try {
      const over = $('TEMPLATE-4weird-game-over-screen');
      if (!over) return;
      if (!summaryEl) {
        summaryEl = document.createElement('div');
        summaryEl.style.cssText = 'margin:10px auto 0;max-width:420px;color:#d1fae5;font:400 12px/1.6 system-ui;text-align:center';
        over.appendChild(summaryEl);
      }
      const s = read();
      const acc = run.scans > 0 ? Math.round((100 * run.captures) / run.scans) : 0;
      const gains = ACHIEVEMENTS.filter(function (a) { return unlocked[a.id]; }).length;
      summaryEl.textContent = 'Run report — captures: ' + run.captures + ' · scans: ' + run.scans +
        ' · accuracy: ' + acc + '% · best streak: ' + run.maxStreak +
        ' · deep scans: ' + run.deepUsed + ' · achievements: ' + gains + '/' + ACHIEVEMENTS.length +
        ' · lifetime best: ' + stats.bestScore + ' (sector ' + stats.bestSector + ')';
    } catch (_) {}
  }

  // --------------------------------------------------- lifecycle wrappers
  function hook(name, fn) {
    try {
      const orig = window[name];
      if (typeof orig !== 'function') return;
      window[name] = function () {
        return fn.apply(null, [orig].concat([].slice.call(arguments)));
      };
    } catch (_) {}
  }
  function sectorAch(sec) {
    if (sec >= 2) unlock('sector-2');
    if (sec >= 3) unlock('sector-3');
    if (sec >= 5) unlock('sector-5');
    if (sec >= 8) unlock('sector-8');
    if (sec > stats.bestSector) { stats.bestSector = sec; saveStats(); }
  }
  function addStormDecoys() {
    try {
      if (typeof terrainTiles === 'undefined' || typeof targets === 'undefined') return;
      const taken = {};
      targets.forEach(function (t) { taken[t.r + ':' + t.c] = true; });
      const cands = terrainTiles.filter(function (tile) {
        return !tile.userData.decoy && !tile.userData.scanned && !taken[tile.userData.r + ':' + tile.userData.c];
      });
      for (let i = 0; i < 2 && cands.length; i++) {
        const pick = cands.splice(Math.floor(Math.random() * cands.length), 1)[0];
        pick.userData.decoy = true;
      }
    } catch (_) {}
  }

  hook('setupSector', function (orig, sec) {
    const prev = read();
    const cleared = prev.found >= prev.target && prev.target > 0;
    const result = orig(sec);
    // Previous-sector awards (this hook fires for the fresh sector).
    if (cleared && sec > 1) {
      jingle('sector');
      if (run.misses <= 0) unlock('perfect-sector');
      if (!decoyHitThisSector) unlock('decoy-dodge');
      if (prev.scansLeft <= 3) unlock('comeback');
      if (challenge.active) { unlock('challenge-1'); stats.challengesWon++; saveStats(); }
    }
    deepCharges = 1;
    run.scans = 0; run.captures = 0; run.misses = 0; run.maxStreak = 0;
    lastStreakToast = 0;
    decoyHitThisSector = false;
    if (challenge.active && dailyInfo().mode.key === 'static-storm') addStormDecoys();
    applyChallengeDelta();
    sectorAch(sec);
    refreshPanel();
    return result;
  });

  hook('scanTile', function (orig, tile) {
    const before = read();
    const result = orig(tile);
    try {
      const after = read();
      if (after.scansLeft === before.scansLeft && after.score === before.score && after.found === before.found) return result; // ignored click
      run.scans++; stats.scans++;
      if (after.found > before.found) {
        const gained = after.found - before.found;
        run.captures += gained; stats.captures += gained;
        unlock('first-capture');
        run.maxStreak = Math.max(run.maxStreak, after.streak);
        stats.bestStreak = Math.max(stats.bestStreak, after.streak);
        if (run.captures > 0 && run.captures % 3 === 0 && deepCharges < 3) {
          deepCharges++;
          toast('🛰 +1 Deep Scan charge', 'Awarded for 3 captures this sector.');
          refreshPanel();
        }
        if (challenge.active) {
          const mode = dailyInfo().mode;
          let extra = 0;
          if (mode.mult && mode.mult !== 1) {
            const delta = after.score - before.score;
            if (delta > 0) extra += Math.round(delta * (mode.mult - 1));
          }
          if (mode.bonus) extra += mode.bonus * gained;
          if (mode.key === 'static-storm') {
            scansLeft = Math.max(0, (typeof scansLeft !== 'undefined' ? scansLeft : 0) + 2 * gained);
          }
          if (extra !== 0 && typeof score !== 'undefined') {
            score += extra;
            if (typeof updateHUD === 'function') updateHUD();
          }
        }
        streakFeedback(after.streak);
        checkScoreAch(after.score);
      } else {
        run.misses++;
        if (before.scansLeft - after.scansLeft >= 2) decoyHitThisSector = true; // decoy drains 2
        if (after.streak === 0) lastStreakToast = 0;
      }
      if (after.score > stats.bestScore) { stats.bestScore = after.score; }
      saveStats();
    } catch (_) {}
    return result;
  });

  hook('resetGame', function (orig) {
    const result = orig();
    run = { scoreStart: read().score, scans: 0, captures: 0, misses: 0, deepUsed: 0, maxStreak: 0 };
    stats.runs++;
    saveStats();
    checkScoreAch(read().score);
    deepCharges = 1;
    challenge.mult = 1; challenge.label = ''; challenge.scansDelta = 0; challenge.active = false;
    refreshPanel();
    return result;
  });

  hook('endGame', function (orig) {
    const result = orig();
    try {
      const s = read();
      if (s.score > stats.bestScore) stats.bestScore = s.score;
      if (s.sector > stats.bestSector) stats.bestSector = s.sector;
      saveStats();
      checkScoreAch(s.score);
      showSummary();
    } catch (_) {}
    return result;
  });

  hook('spawnBurst', function (orig, pos, color, count) {
    if (settings.reducedMotion) return; // setting respected: skip particle spray
    return orig(pos, color, count);
  });

  // ------------------------------------------------ hidden-tab render pause
  function installRenderPause() {
    try {
      if (typeof renderer === 'undefined' || !renderer || typeof renderer.render !== 'function') return;
      const origRender = renderer.render.bind(renderer);
      renderer.render = function () {
        if (document.hidden) return; // tester perf finding: never paint hidden tabs
        return origRender.apply(null, arguments);
      };
    } catch (_) {}
  }

  // ------------------------------------------------------------------ boot
  try {
    window.addEventListener('keydown', function (e) {
      try {
        if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
        if (e.code === 'KeyH' && guideEl && guideEl.style.display === 'flex') { toggleGuide(false); return; }
        if (e.code === 'KeyH') toggleGuide(true);
      } catch (_) {}
    });
    buildPanel();
    buildSettings();
    maybeTutorial();
    installRenderPause();
    deepCharges = 1;
    sectorAch(read().sector);
    refreshPanel();
  } catch (_) {}
})();
