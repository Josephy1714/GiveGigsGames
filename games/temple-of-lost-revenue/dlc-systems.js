// Temple of Lost Revenue - DLC Systems Module (v1)
// Additive systems: lead radar, guardian proximity warning, lead-streak
// bounty, vault-blessing revive, daily challenge, event log, achievements,
// run stats, tutorial, field guide, settings, run report and a hidden-tab
// render pause. Loads AFTER game.js; wraps globals only.
(function () {
  'use strict';
  if (window.__templeRevenueDLC) return;
  window.__templeRevenueDLC = { version: 1 };
  try {
    if (typeof window.endGame !== 'function' || typeof window.resetGame !== 'function') return;
  } catch (_) { return; }

  function $(id) { try { return document.getElementById(id); } catch (_) { return null; } }
  function read() {
    try {
      return {
        floor: (typeof floorNum !== 'undefined') ? floorNum : 1,
        leads: (typeof collectedCount !== 'undefined') ? collectedCount : 0,
        revenue: (typeof revenue !== 'undefined') ? revenue : 0,
        hearts: (typeof hearts !== 'undefined') ? hearts : 3,
        timeLeft: (typeof timeLeft !== 'undefined') ? timeLeft : 60,
        pulseCd: (typeof pulseCooldown !== 'undefined') ? pulseCooldown : 0,
        active: (typeof gameActive !== 'undefined') ? gameActive : false
      };
    } catch (_) { return { floor: 1, leads: 0, revenue: 0, hearts: 3, timeLeft: 60, pulseCd: 0, active: false }; }
  }
  function storeGet(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object') ? parsed : fallback;
    } catch (_) { return fallback; }
  }
  function storeSet(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {} }

  var STATS_KEY = 'temple-dlc-stats-v1';
  var ACH_KEY = 'temple-dlc-achievements-v1';
  var TUT_KEY = 'temple-dlc-tutorial-v1';
  var SET_KEY = 'temple-dlc-settings-v1';

  var stats = Object.assign(
    { runs: 0, leads: 0, floors: 0, bestFloor: 1, bestRevenue: 0, pulses: 0,
      revives: 0, hitsTaken: 0, streakBest: 0, challengesWon: 0 },
    storeGet(STATS_KEY, {})
  );
  var unlocked = storeGet(ACH_KEY, {});
  var settings = Object.assign({ reducedMotion: false, highContrast: false }, storeGet(SET_KEY, {}));
  function saveStats() { storeSet(STATS_KEY, stats); }
  function saveAch() { storeSet(ACH_KEY, unlocked); }
  function saveSettings() { storeSet(SET_KEY, settings); }

  var run = { lastBanner: '', lastRevenue: 0, lastHearts: 3, streak: 0, revived: false,
    leads: 0, pulses: 0, hitsTaken: 0, floors: 0 };
  var challenge = { active: false, label: '', mult: 1, timeBonus: 0, swiftPulse: false };

  var toastWrap = null;
  function ensureToasts() {
    if (toastWrap) return toastWrap;
    toastWrap = document.createElement('div');
    toastWrap.setAttribute('aria-live', 'polite');
    Object.assign(toastWrap.style, {
      position: 'absolute', left: '12px', top: '12px', zIndex: '30',
      display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: 'min(320px, 70%)', pointerEvents: 'none'
    });
    const host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
    host.appendChild(toastWrap);
    return toastWrap;
  }
  function toast(title, body, ms) {
    try {
      const wrap = ensureToasts();
      const el = document.createElement('div');
      Object.assign(el.style, {
        background: 'rgba(2,6,23,0.92)', border: '1px solid #facc15', borderRadius: '10px',
        color: '#fefce8', padding: '8px 12px', font: '600 12px/1.4 system-ui', pointerEvents: 'auto',
        boxShadow: '0 6px 24px rgba(0,0,0,0.45)'
      });
      const strong = document.createElement('div');
      strong.textContent = title;
      strong.style.color = '#fde047';
      el.appendChild(strong);
      if (body) {
        const sub = document.createElement('div');
        sub.textContent = body;
        sub.style.fontWeight = '400';
        sub.style.color = '#fef9c3';
        el.appendChild(sub);
      }
      wrap.appendChild(el);
      while (wrap.children.length > 3) wrap.removeChild(wrap.firstChild);
      setTimeout(function () { try { el.remove(); } catch (_) {} }, ms || 3200);
    } catch (_) {}
  }

  var ACHIEVEMENTS = [
    { id: 'lead-1', name: 'First Lead', desc: 'Secure your first gold lead.' },
    { id: 'lead-25', name: 'Closer', desc: 'Secure 25 leads across runs.' },
    { id: 'lead-100', name: 'Rainmaker', desc: 'Secure 100 leads across runs.' },
    { id: 'streak-3', name: 'Hot Hand', desc: 'Grab 3 leads without a golem hit.' },
    { id: 'streak-5', name: 'Untouchable Closer', desc: 'Grab 5 leads without a golem hit.' },
    { id: 'floor-2', name: 'Second Vault', desc: 'Reach floor 2.' },
    { id: 'floor-4', name: 'Deep Vaults', desc: 'Reach floor 4.' },
    { id: 'floor-7', name: 'Sanctum', desc: 'Reach floor 7.' },
    { id: 'pulse-1', name: 'Decipher', desc: 'Fire the decipher pulse.' },
    { id: 'pulse-15', name: 'Cryptanalyst', desc: 'Fire 15 pulses across runs.' },
    { id: 'revive-1', name: 'Vault Blessing', desc: 'Revive with the once-per-run blessing.' },
    { id: 'flawless-1', name: 'Clean Audit', desc: 'Clear a floor with zero golem hits.' },
    { id: 'rev-10k', name: 'Profitable', desc: 'Bank $10,000 in one run.' },
    { id: 'rev-30k', name: 'Temple Tycoon', desc: 'Bank $30,000 in one run.' },
    { id: 'runs-5', name: 'Pilgrim', desc: 'Start 5 descents.' },
    { id: 'runs-25', name: 'High Priest', desc: 'Start 25 descents.' },
    { id: 'challenge-1', name: 'Daily Dig', desc: 'Clear a floor in Daily Challenge mode.' }
  ];
  function unlock(id) {
    if (unlocked[id]) return;
    const def = ACHIEVEMENTS.find(function (a) { return a.id === id; });
    unlocked[id] = Date.now();
    saveAch();
    toast('🏆 ' + (def ? def.name : id), def ? def.desc : '');
  }
  function checkTotals(s) {
    if (s >= 10000) unlock('rev-10k');
    if (s >= 30000) unlock('rev-30k');
    if (stats.leads >= 25) unlock('lead-25');
    if (stats.leads >= 100) unlock('lead-100');
    if (stats.pulses >= 15) unlock('pulse-15');
    if (stats.runs >= 5) unlock('runs-5');
    if (stats.runs >= 25) unlock('runs-25');
  }

  var jingleCtx = null;
  function jingle(kind) {
    try {
      if (typeof isMuted !== 'undefined' && isMuted) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!jingleCtx) jingleCtx = new AC();
      if (jingleCtx.state === 'suspended') jingleCtx.resume();
      const seq = kind === 'floor' ? [392, 494, 587, 784] : kind === 'revive' ? [330, 440, 554, 880] : [523, 784];
      seq.forEach(function (freq, i) {
        const now = jingleCtx.currentTime + i * 0.085;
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

  function nearestLead() {
    try {
      if (typeof items === 'undefined' || !items.length) return null;
      if (typeof playerGridPos === 'undefined') return null;
      let best = null; let bestD = 1e9;
      for (const it of items) {
        const d = Math.abs(it.gridR - playerGridPos.r) + Math.abs(it.gridC - playerGridPos.c);
        if (d < bestD) { bestD = d; best = it; }
      }
      if (!best) return null;
      const dr = best.gridR - playerGridPos.r;
      const dc = best.gridC - playerGridPos.c;
      const dir = (dr < 0 ? 'N' : dr > 0 ? 'S' : '') + (dc < 0 ? 'W' : dc > 0 ? 'E' : '') || 'here';
      return { dist: bestD, dir: dir, left: items.length };
    } catch (_) { return null; }
  }
  function nearestGolem() {
    try {
      if (typeof guardians === 'undefined' || !guardians.length) return null;
      if (typeof playerGridPos === 'undefined') return null;
      let bestD = 1e9;
      for (const g of guardians) {
        const d = Math.abs(g.r - playerGridPos.r) + Math.abs(g.c - playerGridPos.c);
        if (d < bestD) bestD = d;
      }
      return bestD;
    } catch (_) { return null; }
  }

  function poll() {
    try {
      if (!read().active) return;
      const s = read();
      const banner = $('temple-banner');
      const text = banner ? (banner.textContent || '') : '';
      if (text !== run.lastBanner) {
        run.lastBanner = text;
        if (/ALL 5 LEADS SECURED/i.test(text)) toast('💰 All leads secured!', 'Find the emerald Exit Portal.');
        else if (/Floor \d+ Entered/i.test(text)) {
          jingle('floor');
          if (run.hitsTaken <= 0) unlock('flawless-1');
          if (challenge.active) { unlock('challenge-1'); stats.challengesWon++; saveStats(); }
          run.hitsTaken = 0;
          refreshPanel();
        } else if (/Audit Golem hit/i.test(text)) { run.hitsTaken++; stats.hitsTaken++; run.streak = 0; saveStats(); }
      }
      if (s.hearts < run.lastHearts) { // damage safety net (banner may be overwritten)
        run.hitsTaken++; stats.hitsTaken++; run.streak = 0; saveStats();
      }
      run.lastHearts = s.hearts;
      if (s.revenue > run.lastRevenue) {
        const delta = s.revenue - run.lastRevenue;
        if (delta >= 400) { // lead pickup (+500 base)
          run.leads++; stats.leads++;
          run.streak++;
          stats.streakBest = Math.max(stats.streakBest, run.streak);
          unlock('lead-1');
          if (run.streak >= 3) unlock('streak-3');
          if (run.streak >= 5) unlock('streak-5');
          if (run.streak > 0 && run.streak % 3 === 0) {
            try {
              revenue += 150;
              if (typeof updateHUD === 'function') updateHUD();
            } catch (_) {}
            toast('🔥 Streak bounty!', run.streak + ' leads without a hit: +$150.');
            jingle('streak');
          }
          saveStats();
        }
        if (challenge.active && challenge.mult !== 1) {
          try {
            if (typeof revenue !== 'undefined') {
              revenue += Math.round(delta * (challenge.mult - 1));
              if (typeof updateHUD === 'function') updateHUD();
            }
          } catch (_) {}
        }
        checkTotals(s.revenue);
        saveStats();
        refreshPanel();
      }
      run.lastRevenue = Math.max(run.lastRevenue, read().revenue);
      if (s.revenue > stats.bestRevenue) { stats.bestRevenue = s.revenue; saveStats(); }
      if (s.floor > 1) unlock('floor-2');
      if (s.floor > 3) unlock('floor-4');
      if (s.floor > 6) unlock('floor-7');
      if (s.floor > stats.bestFloor) { stats.bestFloor = s.floor; saveStats(); }
    } catch (_) {}
  }

  function dailyInfo() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const day = Math.floor((now - start) / 86400000);
    const modes = [
      { key: 'bull', label: 'Bull Market: revenue x1.5, +10s extra per floor', mult: 1.5, time: 10 },
      { key: 'bear', label: 'Bear Market: revenue x2, no blessing', mult: 2.0, time: 0, noRevive: true },
      { key: 'volatile', label: 'Volatile: pulse cooldown halved, revenue x1.25, +5s extra', mult: 1.25, time: 5, swift: true },
      { key: 'steady', label: 'Steady: +14s extra per floor, revenue x1.2', mult: 1.2, time: 14 }
    ];
    return { day: day, mode: modes[day % modes.length] };
  }

  var panel = null; var pulseBtn = null; var chalBtn = null; var chalLabel = null; var radarLabel = null; var helpBtn = null;
  function buildPanel() {
    if (panel) return;
    try {
      panel = document.createElement('div');
      panel.id = 'temple-dlc-panel';
      Object.assign(panel.style, {
        position: 'absolute', right: '12px', top: '12px', zIndex: '30',
        display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'stretch'
      });
      function mkBtn(text, title, fn) {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = text; b.title = title;
        Object.assign(b.style, {
          minHeight: '36px', padding: '6px 10px', border: '1px solid #facc15',
          borderRadius: '8px', color: '#fefce8', background: 'rgba(2,6,23,0.85)',
          font: '600 12px system-ui', cursor: 'pointer'
        });
        b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
        panel.appendChild(b);
        return b;
      }
      pulseBtn = mkBtn('💥 Pulse', 'Fire the decipher pulse', function () {
        try { if (typeof triggerPulse === 'function') triggerPulse(); } catch (_) {}
      });
      chalBtn = mkBtn('🎯 Daily: off', 'Toggle the seeded daily challenge modifier', function () {
        challenge.active = !challenge.active;
        if (challenge.active) {
          const info = dailyInfo();
          challenge.label = info.mode.label;
          challenge.mult = info.mode.mult || 1;
          challenge.timeBonus = info.mode.time || 0;
          challenge.swiftPulse = !!info.mode.swift;
          challenge.noRevive = !!info.mode.noRevive;
          toast('🎯 Daily Challenge ON', info.mode.label);
        } else {
          challenge.label = ''; challenge.mult = 1; challenge.timeBonus = 0; challenge.swiftPulse = false; challenge.noRevive = false;
          toast('🎯 Daily Challenge OFF', 'Standard delve rules restored.');
        }
        refreshPanel();
      });
      helpBtn = mkBtn('❓ Field Guide', 'Open the quick field guide overlay', function () { toggleGuide(true); });
      radarLabel = document.createElement('div');
      radarLabel.style.cssText = 'color:#fde047;font:600 11px system-ui;text-align:right';
      panel.appendChild(radarLabel);
      chalLabel = document.createElement('div');
      chalLabel.style.cssText = 'color:#fde047;font:600 11px system-ui;text-align:right';
      panel.appendChild(chalLabel);
      const host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
      host.appendChild(panel);
      refreshPanel();
      setInterval(function () { try { refreshPanel(); } catch (_) {} }, 1000);
    } catch (_) {}
  }
  function refreshPanel() {
    try {
      const s = read();
      const lead = nearestLead();
      const golem = nearestGolem();
      let radar = '💰 ' + (lead ? (lead.left + ' leads · nearest ' + lead.dist + ' steps ' + lead.dir) : 'no leads left — find the exit');
      if (golem !== null && golem <= 2) radar += ' · ⚠ golem ' + golem + ' away';
      if (radarLabel) radarLabel.textContent = radar;
      if (pulseBtn) pulseBtn.textContent = s.pulseCd > 0 ? ('💥 Pulse (' + s.pulseCd.toFixed(1) + 's)') : '💥 Pulse ready';
      if (chalBtn) chalBtn.textContent = challenge.active ? '🎯 Daily: ON' : ('🎯 Daily: ' + dailyInfo().mode.key);
      if (chalLabel) chalLabel.textContent = challenge.active ? challenge.label : dailyInfo().mode.label;
    } catch (_) {}
  }

  var guideEl = null;
  var GUIDE_HTML = [
    '<b>1 · Move</b> — D-pad or WASD/arrows hop one cell. Collect all 5 gold leads, then step into the emerald Exit Portal.',
    '<b>2 · Golems</b> — red audit golems patrol. A hit costs a heart; 3 hits end the run. Pulse stuns them; they cannot be destroyed.',
    '<b>3 · Streaks</b> — every 3rd lead without a hit pays a +$150 bounty.',
    '<b>4 · Blessing</b> — once per run (floor 2+), fatal damage revives you at 1 heart and stuns every golem.',
    '<b>5 · Floors</b> — each floor pays $500 x floor and +14s. The radar tracks the nearest lead. P pauses, H opens this guide.'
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
          background: '#422006', border: '1px solid #facc15', borderRadius: '12px',
          color: '#fefce8', padding: '18px 20px', maxWidth: 'min(440px, 88%)', font: '400 13px/1.65 system-ui'
        });
        const h = document.createElement('div');
        h.textContent = '❓ Field Guide — Temple Delve Protocol';
        h.style.cssText = 'font-weight:700;margin-bottom:8px;color:#fde047';
        card.appendChild(h);
        GUIDE_HTML.forEach(function (line) {
          const p = document.createElement('div');
          p.innerHTML = line; // static strings owned by this module
          card.appendChild(p);
        });
        const close = document.createElement('button');
        close.type = 'button'; close.textContent = 'Close (H)';
        close.style.cssText = 'margin-top:12px;min-height:38px;padding:6px 14px;border-radius:8px;border:1px solid #facc15;background:#854d0e;color:#fefce8;cursor:pointer;font:600 13px system-ui';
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

  function maybeTutorial() {
    try {
      if (storeGet(TUT_KEY, null)) return;
      const bar = document.createElement('div');
      bar.id = 'temple-tutorial-bar';
      Object.assign(bar.style, {
        position: 'absolute', left: '50%', bottom: '12px', transform: 'translateX(-50%)', zIndex: '31',
        background: 'rgba(2,6,23,0.92)', border: '1px solid #facc15', borderRadius: '10px',
        color: '#fefce8', padding: '10px 14px', font: '400 12px/1.5 system-ui', maxWidth: 'min(480px, 92%)', textAlign: 'center'
      });
      bar.textContent = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
        ? '👋 New delver? Grab 5 gold leads, dodge red golems, then reach the green exit. Tap PULSE to stun golems around you.'
        : '👋 New delver? Grab 5 gold leads, dodge red golems, then reach the green exit. Space stuns golems around you.';
      const ok = document.createElement('button');
      ok.type = 'button'; ok.textContent = 'Got it';
      ok.style.cssText = 'margin-left:10px;min-height:32px;padding:4px 12px;border-radius:8px;border:1px solid #facc15;background:#854d0e;color:#fefce8;cursor:pointer;font:600 12px system-ui';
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

  function applySettings() {
    try {
      const canvas = $('TEMPLATE-4weird-gameCanvas');
      if (canvas) canvas.style.filter = settings.highContrast ? 'contrast(1.25) saturate(1.3)' : '';
    } catch (_) {}
  }
  function buildSettings() {
    try {
      const bar = document.createElement('div');
      bar.id = 'temple-settings-bar';
      Object.assign(bar.style, { position: 'absolute', left: '12px', bottom: '12px', zIndex: '30', display: 'flex', gap: '6px' });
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

  var summaryEl = null;
  function showSummary() {
    try {
      const over = $('TEMPLATE-4weird-game-over-screen');
      if (!over) return;
      if (!summaryEl) {
        summaryEl = document.createElement('div');
        summaryEl.style.cssText = 'margin:10px auto 0;max-width:420px;color:#fef9c3;font:400 12px/1.6 system-ui;text-align:center';
        over.appendChild(summaryEl);
      }
      const gains = ACHIEVEMENTS.filter(function (a) { return unlocked[a.id]; }).length;
      summaryEl.textContent = 'Delve report — floor: ' + run.lastFloor + ' · leads: ' + run.leads +
        ' · pulses: ' + run.pulses + ' · golem hits: ' + run.hitsTaken +
        ' · best streak: ' + stats.streakBest +
        ' · achievements: ' + gains + '/' + ACHIEVEMENTS.length +
        ' · lifetime best: $' + stats.bestRevenue + ' (floor ' + stats.bestFloor + ')';
    } catch (_) {}
  }

  function hook(name, fn) {
    try {
      const orig = window[name];
      if (typeof orig !== 'function') return;
      window[name] = function () {
        return fn.apply(null, [orig].concat([].slice.call(arguments)));
      };
    } catch (_) {}
  }

  hook('triggerPulse', function (orig) {
    const result = orig();
    try {
      run.pulses++; stats.pulses++;
      unlock('pulse-1');
      if (challenge.active && challenge.swiftPulse) {
        try { pulseCooldown = Math.min(pulseCooldown, 2.5); } catch (_) {}
        if (typeof updateHUD === 'function') updateHUD();
      }
      checkTotals(read().revenue);
      saveStats();
      refreshPanel();
    } catch (_) {}
    return result;
  });

  hook('buildFloorMaze', function (orig, fNum) {
    const result = orig(fNum);
    try {
      run.floors++;
      stats.floors++;
      if (fNum >= 2) unlock('floor-2');
      if (fNum >= 4) unlock('floor-4');
      if (fNum >= 7) unlock('floor-7');
      if (challenge.active && challenge.timeBonus) {
        try {
          timeLeft = Math.min(80, timeLeft + challenge.timeBonus);
          if (typeof updateHUD === 'function') updateHUD();
        } catch (_) {}
      }
      saveStats();
      refreshPanel();
    } catch (_) {}
    return result;
  });

  hook('resetGame', function (orig) {
    const result = orig();
    run = { lastBanner: '', lastRevenue: 0, lastHearts: 3, streak: 0, revived: false,
      leads: 0, pulses: 0, hitsTaken: 0, floors: 0 };
    stats.runs++;
    saveStats();
    checkTotals(read().revenue);
    challenge.label = ''; challenge.mult = 1; challenge.timeBonus = 0; challenge.swiftPulse = false; challenge.noRevive = false; challenge.active = false;
    refreshPanel();
    return result;
  });

  // Vault blessing: once per run (floor 2+), survive fatal damage.
  hook('endGame', function (orig, reason) {
    try {
      if (!run.revived && !(challenge.active && challenge.noRevive) && read().floor >= 2) {
        run.revived = true;
        stats.revives++;
        saveStats();
        try {
          hearts = 1;
          invulnTimer = 2.5;
          timeLeft = Math.min(80, timeLeft + 15);
          if (typeof guardians !== 'undefined') {
            for (const g of guardians) { try { g.stunTimer = 3; } catch (_) {} }
          }
          bannerEl.textContent = 'VAULT BLESSING! Revived at 1 heart — every golem stunned!';
          if (typeof playSfx === 'function') playSfx('floor');
          if (typeof updateHUD === 'function') updateHUD();
        } catch (_) {}
        unlock('revive-1');
        jingle('revive');
        toast('💚 VAULT BLESSING!', 'Death refused: 1 heart, +15s, golems stunned.');
        refreshPanel();
        return; // swallow the game over
      }
    } catch (_) {}
    run.lastFloor = read().floor;
    const result = orig(reason);
    try {
      const s = read();
      if (s.revenue > stats.bestRevenue) stats.bestRevenue = s.revenue;
      if (s.floor > stats.bestFloor) stats.bestFloor = s.floor;
      saveStats();
      checkTotals(s.revenue);
      showSummary();
    } catch (_) {}
    return result;
  });

  hook('spawnBurst', function (orig, pos, color, count) {
    if (settings.reducedMotion) return;
    return orig(pos, color, count);
  });

  function installRenderPause() {
    try {
      if (typeof renderer === 'undefined' || !renderer || typeof renderer.render !== 'function') return;
      const origRender = renderer.render.bind(renderer);
      renderer.render = function () {
        if (document.hidden) return;
        return origRender.apply(null, arguments);
      };
    } catch (_) {}
  }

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
    setInterval(poll, 400);
    refreshPanel();
  } catch (_) {}
})();
