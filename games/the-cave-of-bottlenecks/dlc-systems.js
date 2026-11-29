// The Cave of Bottlenecks - DLC Systems Module (v1)
// Additive systems: second-wind revive, melt-streak bounty, wave forecast
// panel, status-driven event log, achievements, run stats, daily challenge,
// tutorial, field guide, settings, run report and a hidden-tab render pause.
// Loads AFTER game.js; wraps globals only.
(function () {
  'use strict';
  if (window.__caveBottlenecksDLC) return;
  window.__caveBottlenecksDLC = { version: 1 };
  try {
    if (typeof window.endGame !== 'function' || typeof window.resetGame !== 'function') return;
  } catch (_) { return; }

  function $(id) { try { return document.getElementById(id); } catch (_) { return null; } }
  function read() {
    try {
      return {
        wave: (typeof wave !== 'undefined') ? wave : 1,
        score: (typeof score !== 'undefined') ? score : 0,
        combo: (typeof combo !== 'undefined') ? combo : 1,
        shield: (typeof shield !== 'undefined') ? shield : 3,
        charge: (typeof overdriveCharge !== 'undefined') ? overdriveCharge : 0,
        odTimer: (typeof overdriveActiveTimer !== 'undefined') ? overdriveActiveTimer : 0,
        cleared: (typeof waveCleared !== 'undefined') ? waveCleared : 0,
        spawned: (typeof waveSpawned !== 'undefined') ? waveSpawned : 0,
        target: (typeof waveTargetCount !== 'undefined') ? waveTargetCount : 5,
        active: (typeof gameActive !== 'undefined') ? gameActive : false
      };
    } catch (_) { return { wave: 1, score: 0, combo: 1, shield: 3, charge: 0, odTimer: 0, cleared: 0, spawned: 0, target: 5, active: false }; }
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

  var STATS_KEY = 'cave-dlc-stats-v1';
  var ACH_KEY = 'cave-dlc-achievements-v1';
  var TUT_KEY = 'cave-dlc-tutorial-v1';
  var SET_KEY = 'cave-dlc-settings-v1';

  var stats = Object.assign(
    { runs: 0, melts: 0, crystals: 0, breaches: 0, overdrives: 0, revives: 0,
      bestWave: 1, bestScore: 0, streakBest: 0, challengesWon: 0 },
    storeGet(STATS_KEY, {})
  );
  var unlocked = storeGet(ACH_KEY, {});
  var settings = Object.assign({ reducedMotion: false, highContrast: false }, storeGet(SET_KEY, {}));
  function saveStats() { storeSet(STATS_KEY, stats); }
  function saveAch() { storeSet(ACH_KEY, unlocked); }
  function saveSettings() { storeSet(SET_KEY, settings); }

  var run = { lastStatus: '', lastScore: 0, lastShield: 3, lastCleared: 0, lastWave: 1,
    melts: 0, cleanChain: 0, breaches: 0, crystals: 0, overdrives: 0, revived: false, odWasActive: false };
  var challenge = { active: false, label: '', bountyMult: 1, fragile: false };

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
        background: 'rgba(2,6,23,0.92)', border: '1px solid #f472b6', borderRadius: '10px',
        color: '#fdf2f8', padding: '8px 12px', font: '600 12px/1.4 system-ui', pointerEvents: 'auto',
        boxShadow: '0 6px 24px rgba(0,0,0,0.45)'
      });
      const strong = document.createElement('div');
      strong.textContent = title;
      strong.style.color = '#f9a8d4';
      el.appendChild(strong);
      if (body) {
        const sub = document.createElement('div');
        sub.textContent = body;
        sub.style.fontWeight = '400';
        sub.style.color = '#fce7f3';
        el.appendChild(sub);
      }
      wrap.appendChild(el);
      while (wrap.children.length > 3) wrap.removeChild(wrap.firstChild);
      setTimeout(function () { try { el.remove(); } catch (_) {} }, ms || 3200);
    } catch (_) {}
  }

  var ACHIEVEMENTS = [
    { id: 'melt-1', name: 'First Melt', desc: 'Melt your first bottleneck stalactite.' },
    { id: 'melt-25', name: 'Furnace', desc: 'Melt 25 hostiles across runs.' },
    { id: 'melt-100', name: 'Magma Heart', desc: 'Melt 100 hostiles across runs.' },
    { id: 'chain-10', name: 'Clean Beam', desc: 'Melt 10 in a row without hitting a crystal.' },
    { id: 'chain-25', name: 'Surgical Light', desc: 'Melt 25 in a row without hitting a crystal.' },
    { id: 'wave-3', name: 'Spelunker', desc: 'Reach wave 3.' },
    { id: 'wave-5', name: 'Deep Delver', desc: 'Reach wave 5.' },
    { id: 'wave-8', name: 'Abyss Walker', desc: 'Reach wave 8.' },
    { id: 'od-1', name: 'Wide Beam', desc: 'Fire the overdrive wide-beam.' },
    { id: 'crystal-1', name: 'Crystal Friend', desc: 'Absorb an emerald crystal (+shield).' },
    { id: 'revive-1', name: 'Second Wind', desc: 'Survive death with the once-per-run revive.' },
    { id: 'flawless-1', name: 'Untouched', desc: 'Clear a wave with zero breaches.' },
    { id: 'score-10k', name: 'Cavern Baron', desc: 'Score 10,000 in one run.' },
    { id: 'score-30k', name: 'Underlord', desc: 'Score 30,000 in one run.' },
    { id: 'runs-5', name: 'Regular', desc: 'Start 5 descents.' },
    { id: 'runs-25', name: 'Troglobite', desc: 'Start 25 descents.' },
    { id: 'challenge-1', name: 'Daily Descent', desc: 'Clear a wave in Daily Challenge mode.' }
  ];
  function unlock(id) {
    if (unlocked[id]) return;
    const def = ACHIEVEMENTS.find(function (a) { return a.id === id; });
    unlocked[id] = Date.now();
    saveAch();
    toast('🏆 ' + (def ? def.name : id), def ? def.desc : '');
  }
  function checkTotals(s) {
    if (s >= 10000) unlock('score-10k');
    if (s >= 30000) unlock('score-30k');
    if (stats.melts >= 25) unlock('melt-25');
    if (stats.melts >= 100) unlock('melt-100');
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
      const seq = kind === 'revive' ? [330, 440, 554, 659, 880] : kind === 'wave' ? [392, 494, 587] : [440, 660];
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

  function poll() {
    try {
      if (!read().active) return;
      const s = read();
      const status = ($('cave-status') || {}).textContent || '';
      if (status !== run.lastStatus) {
        run.lastStatus = status;
        if (/OVERDRIVE READY/i.test(status)) { try { if (typeof playSfx === 'function') playSfx('wave'); } catch (_) {} refreshPanel(); }
        else if (/Careful! Avoid melting/i.test(status)) {
          run.cleanChain = 0; // friendly fire breaks the clean chain
        } else if (/Crystal absorbed/i.test(status)) {
          run.crystals++; stats.crystals++;
          unlock('crystal-1');
          saveStats();
        } else if (/breached floor/i.test(status)) {
          run.breaches++; stats.breaches++;
          run.cleanChain = 0;
          saveStats();
          refreshPanel();
        } else if (/Wave \d+ Cleared/i.test(status)) {
          const m = /Wave (\d+) Cleared/i.exec(status);
          const wv = m ? Number(m[1]) : s.wave;
          jingle('wave');
          if (run.breaches <= 0) unlock('flawless-1');
          if (challenge.active) { unlock('challenge-1'); stats.challengesWon++; saveStats(); }
          if (wv >= 3) unlock('wave-3');
          if (wv >= 5) unlock('wave-5');
          if (wv >= 8) unlock('wave-8');
          run.breaches = 0;
          refreshPanel();
        }
      }
      // Melt detection: hostile melts raise score+ccombo+cleared without shield loss.
      // (Bounty bonus applied here too.)
      if (s.cleared > run.lastCleared && s.shield >= run.lastShield && s.score > run.lastScore) {
        const n = s.cleared - run.lastCleared;
        run.melts += n; stats.melts += n;
        run.cleanChain += n;
        unlock('melt-1');
        if (run.cleanChain >= 10) unlock('chain-10');
        if (run.cleanChain >= 25) unlock('chain-25');
        if (run.cleanChain > 0 && run.cleanChain % 10 === 0) {
          try {
            if (typeof score !== 'undefined') {
              score += 100;
              if (typeof updateHUD === 'function') updateHUD();
            }
          } catch (_) {}
          toast('🎯 Clean-beam bounty!', run.cleanChain + ' melts without friendly fire: +100.');
          jingle('chain');
        }
        if (challenge.active && challenge.bountyMult !== 1) {
          try {
            const delta = s.score - run.lastScore;
            if (delta > 0 && typeof score !== 'undefined') {
              score += Math.round(delta * (challenge.bountyMult - 1));
              if (typeof updateHUD === 'function') updateHUD();
            }
          } catch (_) {}
        }
        checkTotals(s.score);
        saveStats();
        refreshPanel();
      }
      if (s.combo > stats.streakBest) { stats.streakBest = s.combo; saveStats(); }
      if (!run.odWasActive && s.odTimer > 0) {
        run.overdrives++; stats.overdrives++;
        unlock('od-1');
        saveStats();
      }
      run.odWasActive = s.odTimer > 0;
      if (s.wave > stats.bestWave) { stats.bestWave = s.wave; saveStats(); }
      if (s.score > stats.bestScore) { stats.bestScore = s.score; saveStats(); }
      run.lastScore = s.score; run.lastShield = s.shield; run.lastCleared = s.cleared;
    } catch (_) {}
  }

  function dailyInfo() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const day = Math.floor((now - start) / 86400000);
    const modes = [
      { key: 'bounty', label: 'Bounty: melts pay +50%, shields start at 2', mult: 1.5, shield: 2 },
      { key: 'fragile', label: 'Fragile: shields start at 1, melts pay +100%', mult: 2.0, shield: 1 },
      { key: 'guarded', label: 'Guarded: shields start at 5, normal pay', mult: 1.0, shield: 5 },
      { key: 'steady', label: 'Steady: standard shields, melts pay +25%', mult: 1.25, shield: 3 }
    ];
    return { day: day, mode: modes[day % modes.length] };
  }

  var panel = null; var odBtn = null; var chalBtn = null; var chalLabel = null; var waveLabel = null; var helpBtn = null;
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
          minHeight: '36px', padding: '6px 10px', border: '1px solid #f472b6',
          borderRadius: '8px', color: '#fdf2f8', background: 'rgba(2,6,23,0.85)',
          font: '600 12px system-ui', cursor: 'pointer'
        });
        b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
        panel.appendChild(b);
        return b;
      }
      odBtn = mkBtn('⚡ Overdrive', 'Fire the wide-beam (needs 100% charge)', function () {
        try { if (typeof triggerOverdrive === 'function') triggerOverdrive(); } catch (_) {}
      });
      chalBtn = mkBtn('🎯 Daily: off', 'Toggle the seeded daily challenge modifier', function () {
        challenge.active = !challenge.active;
        if (challenge.active) {
          const info = dailyInfo();
          challenge.label = info.mode.label;
          challenge.bountyMult = info.mode.mult || 1;
          try {
            if (typeof shield !== 'undefined') {
              shield = info.mode.shield;
              if (typeof updateHUD === 'function') updateHUD();
            }
          } catch (_) {}
          toast('🎯 Daily Challenge ON', info.mode.label);
        } else {
          challenge.label = ''; challenge.bountyMult = 1;
          toast('🎯 Daily Challenge OFF', 'Standard cavern rules restored.');
        }
        refreshPanel();
      });
      helpBtn = mkBtn('❓ Field Guide', 'Open the quick field guide overlay', function () { toggleGuide(true); });
      waveLabel = document.createElement('div');
      waveLabel.style.cssText = 'color:#f9a8d4;font:600 11px system-ui;text-align:right';
      panel.appendChild(waveLabel);
      chalLabel = document.createElement('div');
      chalLabel.style.cssText = 'color:#f9a8d4;font:600 11px system-ui;text-align:right';
      panel.appendChild(chalLabel);
      const host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
      host.appendChild(panel);
      refreshPanel();
    } catch (_) {}
  }
  function refreshPanel() {
    try {
      const s = read();
      const bars = '⬢'.repeat(Math.round(s.charge / 20)) + '⬡'.repeat(5 - Math.round(s.charge / 20));
      if (waveLabel) waveLabel.textContent = '🌊 Wave ' + s.wave + ' · 🛡 ' + Math.max(0, s.shield) + ' · ⚡ ' + bars;
      if (chalBtn) chalBtn.textContent = challenge.active ? '🎯 Daily: ON' : ('🎯 Daily: ' + dailyInfo().mode.key);
      if (chalLabel) chalLabel.textContent = challenge.active ? challenge.label : dailyInfo().mode.label;
    } catch (_) {}
  }

  var guideEl = null;
  var GUIDE_HTML = [
    '<b>1 · Aim</b> — steer the searchlight with mouse, touch, or arrows. Hold to melt.',
    '<b>2 · Choose</b> — melt red/purple bottlenecks. NEVER melt green emerald crystals.',
    '<b>3 · Crystals</b> — let green crystals reach the floor: +overdrive charge and shield.',
    '<b>4 · Overdrive</b> — at 100% charge press Space (or the panel button) for the wide-beam.',
    '<b>5 · Survive</b> — hostiles that reach the floor damage your shield. 3 hits ends the run. P pauses, H opens this guide.'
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
          background: '#500f28', border: '1px solid #f472b6', borderRadius: '12px',
          color: '#fdf2f8', padding: '18px 20px', maxWidth: 'min(440px, 88%)', font: '400 13px/1.65 system-ui'
        });
        const h = document.createElement('div');
        h.textContent = '❓ Field Guide — Cavern Defense Protocol';
        h.style.cssText = 'font-weight:700;margin-bottom:8px;color:#f9a8d4';
        card.appendChild(h);
        GUIDE_HTML.forEach(function (line) {
          const p = document.createElement('div');
          p.innerHTML = line; // static strings owned by this module
          card.appendChild(p);
        });
        const close = document.createElement('button');
        close.type = 'button'; close.textContent = 'Close (H)';
        close.style.cssText = 'margin-top:12px;min-height:38px;padding:6px 14px;border-radius:8px;border:1px solid #f472b6;background:#9d174d;color:#fdf2f8;cursor:pointer;font:600 13px system-ui';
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
        background: 'rgba(2,6,23,0.92)', border: '1px solid #f472b6', borderRadius: '10px',
        color: '#fdf2f8', padding: '10px 14px', font: '400 12px/1.5 system-ui', maxWidth: 'min(480px, 92%)', textAlign: 'center'
      });
      bar.textContent = '👋 New defender? Sweep your light over red rock to melt it — spare the green crystals, they heal you when they land.';
      const ok = document.createElement('button');
      ok.type = 'button'; ok.textContent = 'Got it';
      ok.style.cssText = 'margin-left:10px;min-height:32px;padding:4px 12px;border-radius:8px;border:1px solid #f472b6;background:#9d174d;color:#fdf2f8;cursor:pointer;font:600 12px system-ui';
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
        summaryEl.style.cssText = 'margin:10px auto 0;max-width:420px;color:#fce7f3;font:400 12px/1.6 system-ui;text-align:center';
        over.appendChild(summaryEl);
      }
      const gains = ACHIEVEMENTS.filter(function (a) { return unlocked[a.id]; }).length;
      summaryEl.textContent = 'Descent report — wave: ' + run.lastWave + ' · melts: ' + run.melts +
        ' · breaches: ' + run.breaches + ' · crystals: ' + run.crystals +
        ' · overdrives: ' + run.overdrives +
        ' · achievements: ' + gains + '/' + ACHIEVEMENTS.length +
        ' · lifetime best: ' + stats.bestScore + ' (wave ' + stats.bestWave + ')';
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

  hook('resetGame', function (orig) {
    const result = orig();
    run = { lastStatus: '', lastScore: 0, lastShield: 3, lastCleared: 0, lastWave: 1,
      melts: 0, cleanChain: 0, breaches: 0, crystals: 0, overdrives: 0, revived: false, odWasActive: false };
    stats.runs++;
    saveStats();
    checkTotals(read().score);
    challenge.label = ''; challenge.bountyMult = 1; challenge.fragile = false; challenge.active = false;
    refreshPanel();
    return result;
  });

  // Second Wind: once per run, wipe hostiles instead of dying.
  hook('endGame', function (orig) {
    try {
      if (!run.revived && read().wave >= 2 && typeof stalactites !== 'undefined') {
        run.revived = true;
        stats.revives++;
        saveStats();
        try {
          for (let i = stalactites.length - 1; i >= 0; i--) {
            const st = stalactites[i];
            if (st.kind !== 'crystal') {
              try { scene.remove(st.mesh); st.mesh.material.dispose(); } catch (_) {}
              stalactites.splice(i, 1);
            }
          }
          shield = 1;
          overdriveCharge = Math.min(100, overdriveCharge + 50);
          if (typeof updateHUD === 'function') updateHUD();
          statusEl.textContent = 'SECOND WIND! Hostiles vaporized — shield at 1. Make it count!';
        } catch (_) {}
        unlock('revive-1');
        jingle('revive');
        toast('💚 SECOND WIND!', 'The cavern grants one reprieve: hostiles cleared, shield at 1.');
        refreshPanel();
        return; // swallow the game over
      }
    } catch (_) {}
    run.lastWave = read().wave;
    const result = orig();
    try {
      const s = read();
      if (s.score > stats.bestScore) stats.bestScore = s.score;
      if (s.wave > stats.bestWave) stats.bestWave = s.wave;
      saveStats();
      checkTotals(s.score);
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
    setInterval(function () { try { refreshPanel(); } catch (_) {} }, 2000);
    refreshPanel();
  } catch (_) {}
})();
