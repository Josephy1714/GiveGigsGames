// Treasure Hunters - DLC Systems Module (v1)
// Additive systems: feed-driven catch log, per-type stats, lucky-charm bonus,
// sonar ping charges, daily challenge, achievements, tutorial, field guide,
// settings, run report and a hidden-tab render pause. Loads AFTER game.js.
(function () {
  'use strict';
  if (window.__treasureHuntersDLC) return;
  window.__treasureHuntersDLC = { version: 1 };
  try {
    if (typeof window.spawnVaultRound !== 'function' || typeof window.advanceRound !== 'function') return;
  } catch (_) { return; }

  function $(id) { try { return document.getElementById(id); } catch (_) { return null; } }
  function read() {
    try {
      return {
        stage: (typeof stage !== 'undefined') ? stage : 1,
        value: (typeof value !== 'undefined') ? value : 0,
        quota: (typeof quota !== 'undefined') ? quota : 2500,
        timeLeft: (typeof timeLeft !== 'undefined') ? timeLeft : 0,
        active: (typeof gameActive !== 'undefined') ? gameActive : false
      };
    } catch (_) { return { stage: 1, value: 0, quota: 2500, timeLeft: 0, active: false }; }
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

  var STATS_KEY = 'thunters-dlc-stats-v1';
  var ACH_KEY = 'thunters-dlc-achievements-v1';
  var TUT_KEY = 'thunters-dlc-tutorial-v1';
  var SET_KEY = 'thunters-dlc-settings-v1';

  var stats = Object.assign(
    { runs: 0, grabs: 0, captures: 0, mines: 0, gold: 0, diamond: 0, lead: 0, crate: 0, rock: 0,
      bestValue: 0, bestStage: 1, charms: 0, sonars: 0, challengesWon: 0 },
    storeGet(STATS_KEY, {})
  );
  var unlocked = storeGet(ACH_KEY, {});
  var settings = Object.assign({ reducedMotion: false, highContrast: false }, storeGet(SET_KEY, {}));
  function saveStats() { storeSet(STATS_KEY, stats); }
  function saveAch() { storeSet(ACH_KEY, unlocked); }
  function saveSettings() { storeSet(SET_KEY, settings); }

  var run = { grabs: 0, captures: 0, mines: 0, charmChain: 0, sonarCharges: 1, lastFeed: '' };
  var challenge = { active: false, mult: 1, label: '', quotaDelta: 0, timeDelta: 0 };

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
        background: 'rgba(2,6,23,0.92)', border: '1px solid #c084fc', borderRadius: '10px',
        color: '#faf5ff', padding: '8px 12px', font: '600 12px/1.4 system-ui', pointerEvents: 'auto',
        boxShadow: '0 6px 24px rgba(0,0,0,0.45)'
      });
      const strong = document.createElement('div');
      strong.textContent = title;
      strong.style.color = '#d8b4fe';
      el.appendChild(strong);
      if (body) {
        const sub = document.createElement('div');
        sub.textContent = body;
        sub.style.fontWeight = '400';
        sub.style.color = '#f3e8ff';
        el.appendChild(sub);
      }
      wrap.appendChild(el);
      while (wrap.children.length > 3) wrap.removeChild(wrap.firstChild);
      setTimeout(function () { try { el.remove(); } catch (_) {} }, ms || 3200);
    } catch (_) {}
  }

  var ACHIEVEMENTS = [
    { id: 'first-haul', name: 'First Haul', desc: 'Secure your first treasure.' },
    { id: 'diamond-1', name: 'Blue Ice', desc: 'Secure a diamond.' },
    { id: 'diamond-5', name: 'Diamond Hands', desc: 'Secure 5 diamonds across runs.' },
    { id: 'lead-1', name: 'Live Catch', desc: 'Secure a moving lead critter.' },
    { id: 'crate-1', name: 'Jackpot Crate', desc: 'Crack open a crate.' },
    { id: 'stage-3', name: 'Deep Shaft', desc: 'Reach Stage 3.' },
    { id: 'stage-5', name: 'Motherlode', desc: 'Reach Stage 5.' },
    { id: 'stage-8', name: 'Core Diver', desc: 'Reach Stage 8.' },
    { id: 'charm-1', name: 'Lucky Charm', desc: 'Trigger the 5-grab lucky doubling bonus.' },
    { id: 'sonar-1', name: 'Treasure Sense', desc: 'Use a sonar ping.' },
    { id: 'acc-75', name: 'Steady Claw', desc: 'Finish a stage with 75%+ grab accuracy.' },
    { id: 'mine-dodge', name: 'Bomb Squad', desc: 'Clear a stage with zero detonations.' },
    { id: 'haul-25', name: 'Prospector', desc: 'Secure 25 treasures across runs.' },
    { id: 'haul-100', name: 'Tycoon', desc: 'Secure 100 treasures across runs.' },
    { id: 'score-25k', name: 'High Roller', desc: 'Hold $25,000 in one run.' },
    { id: 'runs-5', name: 'Shift Worker', desc: 'Start 5 shifts.' },
    { id: 'runs-25', name: 'Foreman', desc: 'Start 25 shifts.' },
    { id: 'challenge-1', name: 'Daily Double', desc: 'Clear a stage in Daily Challenge mode.' },
    { id: 'photo', name: 'Overtime', desc: 'Clear a stage with under 3s left.' }
  ];
  function unlock(id) {
    if (unlocked[id]) return;
    const def = ACHIEVEMENTS.find(function (a) { return a.id === id; });
    unlocked[id] = Date.now();
    saveAch();
    toast('🏆 ' + (def ? def.name : id), def ? def.desc : '');
  }
  function checkTotals(v) {
    if (v >= 25000) unlock('score-25k');
    if (stats.captures >= 25) unlock('haul-25');
    if (stats.captures >= 100) unlock('haul-100');
    if (stats.diamond >= 5) unlock('diamond-5');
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
      const seq = kind === 'charm' ? [523, 659, 784, 1047, 1319] : kind === 'stage' ? [392, 523, 659] : [440, 660];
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

  // ---------------------------------------------------------- feed observer
  // The base game announces every outcome in #hunters-feed:
  //   'Secured TYPE: +$payout!' and 'MINE DETONATED! -4s time penalty!'
  function pollFeed() {
    try {
      const feed = $('hunters-feed');
      if (!feed) return;
      const text = feed.textContent || '';
      if (text === run.lastFeed) return;
      run.lastFeed = text;
      if (!read().active && text.indexOf('Secured') === -1 && text.indexOf('MINE') === -1) return;
      let m = /Secured\s+([A-Z]+):\s+\+\$([\d,]+)/i.exec(text);
      if (m) { onCapture(m[1].toLowerCase(), Number(m[2].replace(/,/g, '')) || 0); return; }
      if (/MINE DETONATED/i.test(text)) onMine();
    } catch (_) {}
  }
  function onCapture(type, payout) {
    run.captures++; stats.captures++;
    run.charmChain++;
    if (stats[type] !== undefined) stats[type]++;
    unlock('first-haul');
    if (challenge.active && challenge.mult !== 1) {
      try {
        const extra = Math.round(payout * (challenge.mult - 1));
        if (extra !== 0 && typeof value !== 'undefined') {
          value += extra;
          if (typeof updateHUD === 'function') updateHUD();
        }
      } catch (_) {}
    }
    if (type === 'diamond') unlock('diamond-1');
    if (type === 'lead') unlock('lead-1');
    if (type === 'crate') unlock('crate-1');
    if (run.charmChain > 0 && run.charmChain % 5 === 0) {
      try {
        if (typeof value !== 'undefined') {
          value += payout; // lucky charm doubles this haul
          if (typeof updateHUD === 'function') updateHUD();
        }
      } catch (_) {}
      stats.charms++;
      unlock('charm-1');
      jingle('charm');
      toast('🍀 Lucky Charm x2!', '5 clean grabs — this haul doubled (+$' + payout + ').');
    }
    checkTotals(read().value);
    saveStats();
    refreshPanel();
  }
  function onMine() {
    run.mines++; stats.mines++;
    run.charmChain = 0;
    saveStats();
    refreshPanel();
  }

  // ------------------------------------------------------------ sonar ping
  function useSonar() {
    try {
      if (!read().active) { toast('Sonar', 'Start the shift first.'); return; }
      if (run.sonarCharges <= 0) { toast('Sonar', 'No pings left. Clear the stage for +1.'); return; }
      if (typeof treasures === 'undefined' || !treasures.length) { toast('Sonar', 'Nothing left to scan.'); return; }
      let best = null;
      for (const t of treasures) {
        if (!t || !t.mesh || t.type === 'mine') continue;
        if (!best || t.value > best.value) best = t;
      }
      if (!best) { toast('Sonar', 'Only mines remain. Careful.'); return; }
      run.sonarCharges--;
      stats.sonars++;
      saveStats();
      unlock('sonar-1');
      const mat = best.mesh.material;
      const origE = mat.emissive ? mat.emissive.getHex() : 0;
      const origC = mat.color ? mat.color.getHex() : 0xffffff;
      try {
        if (mat.emissive) mat.emissive.setHex(0xffffff);
        if (mat.color) mat.color.setHex(0xffffff);
        let pulses = 0;
        const iv = setInterval(function () {
          try {
            pulses++;
            const on = pulses % 2 === 1;
            if (mat.emissive) mat.emissive.setHex(on ? 0xffffff : origE);
            if (pulses >= 6) {
              clearInterval(iv);
              if (mat.emissive) mat.emissive.setHex(origE);
              if (mat.color) mat.color.setHex(origC);
            }
          } catch (_) { try { clearInterval(iv); } catch (_) {} }
        }, 450);
      } catch (_) {}
      try { if (typeof playSfx === 'function') playSfx('launch'); } catch (_) {}
      toast('📡 Sonar ping (' + run.sonarCharges + ' left)', 'Richest haul flashing: ' + best.type.toUpperCase() + ' ($' + best.value + ').');
      refreshPanel();
    } catch (_) {}
  }

  function dailyInfo() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const day = Math.floor((now - start) / 86400000);
    const modes = [
      { key: 'overtime', label: 'Overtime: +10s clock, quota +$1500, hauls x1.2', quotaDelta: 1500, timeDelta: 10, mult: 1.2 },
      { key: 'lean', label: 'Lean Shift: -8s clock, hauls x1.35', quotaDelta: 0, timeDelta: -8, mult: 1.35 },
      { key: 'motherlode', label: 'Motherlode: quota +$4000, crates always jackpot', quotaDelta: 4000, timeDelta: 0, mult: 1.0 },
      { key: 'steady', label: 'Steady: +5s clock, hauls x0.9', quotaDelta: 0, timeDelta: 5, mult: 0.9 }
    ];
    return { day: day, mode: modes[day % modes.length] };
  }
  function applyChallengeDelta() {
    try {
      if (!challenge.active) return;
      if (challenge.quotaDelta && typeof quota !== 'undefined') quota = Math.max(500, quota + challenge.quotaDelta);
      if (challenge.timeDelta && typeof timeLeft !== 'undefined') timeLeft = Math.max(5, timeLeft + challenge.timeDelta);
      if (typeof updateHUD === 'function') updateHUD();
    } catch (_) {}
  }

  var panel = null; var sonarBtn = null; var chalBtn = null; var chalLabel = null; var charmLabel = null; var helpBtn = null;
  function buildPanel() {
    if (panel) return;
    try {
      panel = document.createElement('div');
      Object.assign(panel.style, {
        position: 'absolute', right: '12px', top: '12px', zIndex: '30',
        display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'stretch'
      });
      function mkBtn(text, title, fn) {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = text; b.title = title;
        Object.assign(b.style, {
          minHeight: '36px', padding: '6px 10px', border: '1px solid #c084fc',
          borderRadius: '8px', color: '#faf5ff', background: 'rgba(2,6,23,0.85)',
          font: '600 12px system-ui', cursor: 'pointer'
        });
        b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
        panel.appendChild(b);
        return b;
      }
      sonarBtn = mkBtn('📡 Sonar (1)', 'Pulse the richest remaining haul', useSonar);
      chalBtn = mkBtn('🎯 Daily: off', 'Toggle the seeded daily challenge modifier', function () {
        challenge.active = !challenge.active;
        if (challenge.active) {
          const info = dailyInfo();
          challenge.mult = info.mode.mult; challenge.label = info.mode.label;
          challenge.quotaDelta = info.mode.quotaDelta || 0; challenge.timeDelta = info.mode.timeDelta || 0;
          applyChallengeDelta();
          toast('🎯 Daily Challenge ON', info.mode.label);
        } else {
          challenge.mult = 1; challenge.label = ''; challenge.quotaDelta = 0; challenge.timeDelta = 0;
          toast('🎯 Daily Challenge OFF', 'Standard shift rules restored.');
        }
        refreshPanel();
      });
      helpBtn = mkBtn('❓ Field Guide', 'Open the quick field guide overlay', function () { toggleGuide(true); });
      charmLabel = document.createElement('div');
      charmLabel.style.cssText = 'color:#d8b4fe;font:600 11px system-ui;text-align:right';
      panel.appendChild(charmLabel);
      chalLabel = document.createElement('div');
      chalLabel.style.cssText = 'color:#d8b4fe;font:600 11px system-ui;text-align:right';
      panel.appendChild(chalLabel);
      const host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
      host.appendChild(panel);
      refreshPanel();
    } catch (_) {}
  }
  function refreshPanel() {
    try {
      if (sonarBtn) sonarBtn.textContent = '📡 Sonar (' + run.sonarCharges + ')';
      if (charmLabel) charmLabel.textContent = '🍀 Charm chain: ' + run.charmChain + '/5';
      if (chalBtn) chalBtn.textContent = challenge.active ? '🎯 Daily: ON' : ('🎯 Daily: ' + dailyInfo().mode.key);
      if (chalLabel) chalLabel.textContent = challenge.active ? challenge.label : dailyInfo().mode.label;
    } catch (_) {}
  }

  var guideEl = null;
  var GUIDE_HTML = [
    '<b>1 · Aim</b> — the claw swings on its own. Press Space (or tap) to drop it.',
    '<b>2 · Choose</b> — diamonds pay most but are light; rocks pay little and are heavy; mines cost 4s.',
    '<b>3 · Charm</b> — every 5th consecutive grab without a mine DOUBLES that haul.',
    '<b>4 · Sonar</b> — 1 ping per stage (+1 per clear) flashes the richest haul.',
    '<b>5 · Quota</b> — bank the quota before the clock dies to advance. P pauses, H opens this guide.'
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
          background: '#2e1065', border: '1px solid #c084fc', borderRadius: '12px',
          color: '#faf5ff', padding: '18px 20px', maxWidth: 'min(440px, 88%)', font: '400 13px/1.65 system-ui'
        });
        const h = document.createElement('div');
        h.textContent = '❓ Field Guide — Vault Shift Protocol';
        h.style.cssText = 'font-weight:700;margin-bottom:8px;color:#d8b4fe';
        card.appendChild(h);
        GUIDE_HTML.forEach(function (line) {
          const p = document.createElement('div');
          p.innerHTML = line; // static strings owned by this module
          card.appendChild(p);
        });
        const close = document.createElement('button');
        close.type = 'button'; close.textContent = 'Close (H)';
        close.style.cssText = 'margin-top:12px;min-height:38px;padding:6px 14px;border-radius:8px;border:1px solid #c084fc;background:#5b21b6;color:#faf5ff;cursor:pointer;font:600 13px system-ui';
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
      Object.assign(bar.style, {
        position: 'absolute', left: '50%', bottom: '12px', transform: 'translateX(-50%)', zIndex: '31',
        background: 'rgba(2,6,23,0.92)', border: '1px solid #c084fc', borderRadius: '10px',
        color: '#faf5ff', padding: '10px 14px', font: '400 12px/1.5 system-ui', maxWidth: 'min(480px, 92%)', textAlign: 'center'
      });
      bar.textContent = '👋 New miner? The claw swings by itself — press Space to drop it on treasure. Diamonds pay most, mines cost 4 seconds.';
      const ok = document.createElement('button');
      ok.type = 'button'; ok.textContent = 'Got it';
      ok.style.cssText = 'margin-left:10px;min-height:32px;padding:4px 12px;border-radius:8px;border:1px solid #c084fc;background:#5b21b6;color:#faf5ff;cursor:pointer;font:600 12px system-ui';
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
        summaryEl.style.cssText = 'margin:10px auto 0;max-width:420px;color:#f3e8ff;font:400 12px/1.6 system-ui;text-align:center';
        over.appendChild(summaryEl);
      }
      const s = read();
      const acc = run.grabs > 0 ? Math.round((100 * run.captures) / run.grabs) : 0;
      const gains = ACHIEVEMENTS.filter(function (a) { return unlocked[a.id]; }).length;
      summaryEl.textContent = 'Shift report — grabs: ' + run.grabs + ' · secured: ' + run.captures +
        ' · accuracy: ' + acc + '% · detonations: ' + run.mines + ' · charms: ' + stats.charms +
        ' · achievements: ' + gains + '/' + ACHIEVEMENTS.length +
        ' · lifetime best: $' + stats.bestValue + ' (stage ' + stats.bestStage + ')';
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

  hook('spawnVaultRound', function (orig) {
    const result = orig();
    run.sonarCharges = Math.min(3, run.sonarCharges + 0); // charges persist; +1 granted on stage clear
    refreshPanel();
    return result;
  });

  hook('advanceRound', function (orig) {
    const prev = read();
    const cleared = prev.value >= prev.quota && prev.quota > 0;
    const grabs = run.grabs, caps = run.captures;
    const result = orig();
    if (cleared) {
      jingle('stage');
      if (run.mines <= 0) unlock('mine-dodge');
      if (grabs > 0 && caps / grabs >= 0.75) unlock('acc-75');
      if (prev.timeLeft <= 3) unlock('photo');
      if (challenge.active) { unlock('challenge-1'); stats.challengesWon++; saveStats(); }
      run.sonarCharges = Math.min(3, run.sonarCharges + 1);
    }
    if (read().stage >= 3) unlock('stage-3');
    if (read().stage >= 5) unlock('stage-5');
    if (read().stage >= 8) unlock('stage-8');
    run.grabs = 0; run.captures = 0; run.mines = 0; run.charmChain = 0;
    run.lastFeed = '';
    if (read().stage > stats.bestStage) { stats.bestStage = read().stage; saveStats(); }
    refreshPanel();
    return result;
  });

  hook('triggerExtend', function (orig) {
    const beforeActive = read().active;
    const result = orig();
    try {
      if (beforeActive) { run.grabs++; stats.grabs++; saveStats(); refreshPanel(); }
    } catch (_) {}
    return result;
  });

  hook('resetGame', function (orig) {
    const result = orig();
    run = { grabs: 0, captures: 0, mines: 0, charmChain: 0, sonarCharges: 1, lastFeed: '' };
    stats.runs++;
    saveStats();
    checkTotals(read().value);
    challenge.mult = 1; challenge.label = ''; challenge.quotaDelta = 0; challenge.timeDelta = 0; challenge.active = false;
    refreshPanel();
    return result;
  });

  hook('endGame', function (orig) {
    const result = orig();
    try {
      const s = read();
      if (s.value > stats.bestValue) stats.bestValue = s.value;
      if (s.stage > stats.bestStage) stats.bestStage = s.stage;
      saveStats();
      checkTotals(s.value);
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
        if (e.code === 'KeyQ') useSonar();
      } catch (_) {}
    });
    buildPanel();
    buildSettings();
    maybeTutorial();
    installRenderPause();
    setInterval(pollFeed, 300);
    refreshPanel();
  } catch (_) {}
})();
