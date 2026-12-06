// The Speed Portal - DLC Systems Module (v1)
// Additive systems: ring-streak warp bonus, phase-dive save, milestone
// bonuses, daily challenge, feed-driven event log, achievements, run stats,
// tutorial, field guide, settings, run report and a hidden-tab render pause.
// Loads AFTER game.js; wraps globals only.
(function () {
  'use strict';
  if (window.__speedPortalDLC) return;
  window.__speedPortalDLC = { version: 1 };
  try {
    if (typeof window.endGame !== 'function' || typeof window.resetGame !== 'function') return;
  } catch (_) { return; }

  function $(id) { try { return document.getElementById(id); } catch (_) { return null; } }
  function read() {
    try {
      return {
        distance: (typeof distance !== 'undefined') ? distance : 0,
        boosts: (typeof boosts !== 'undefined') ? boosts : 0,
        shield: (typeof hasShield !== 'undefined') ? hasShield : false,
        ringCombo: (typeof ringCombo !== 'undefined') ? ringCombo : 0,
        speed: (typeof baseSpeed !== 'undefined') ? baseSpeed : 26,
        active: (typeof gameActive !== 'undefined') ? gameActive : false
      };
    } catch (_) { return { distance: 0, boosts: 0, shield: false, ringCombo: 0, speed: 26, active: false }; }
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

  var STATS_KEY = 'sportal-dlc-stats-v1';
  var ACH_KEY = 'sportal-dlc-achievements-v1';
  var TUT_KEY = 'sportal-dlc-tutorial-v1';
  var SET_KEY = 'sportal-dlc-settings-v1';

  var stats = Object.assign(
    { runs: 0, bestDist: 0, nearMiss: 0, recharges: 0, hyperRings: 0, ramps: 0,
      dives: 0, milestones: 0, challengesWon: 0 },
    storeGet(STATS_KEY, {})
  );
  var unlocked = storeGet(ACH_KEY, {});
  var settings = Object.assign({ reducedMotion: false, highContrast: false }, storeGet(SET_KEY, {}));
  function saveStats() { storeSet(STATS_KEY, stats); }
  function saveAch() { storeSet(ACH_KEY, unlocked); }
  function saveSettings() { storeSet(SET_KEY, settings); }

  var run = { lastFeed: '', lastDist: 0, lastCombo: 0, diveCharges: 1, dived: false,
    nearMiss: 0, recharges: 0, hyperRings: 0, ramps: 0, nextMilestone: 1000, maxCombo: 0 };
  var challenge = { active: false, label: '', milestoneMult: 1, ringBonus: 0 };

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
        background: 'rgba(2,6,23,0.92)', border: '1px solid #22d3ee', borderRadius: '10px',
        color: '#ecfeff', padding: '8px 12px', font: '600 12px/1.4 system-ui', pointerEvents: 'auto',
        boxShadow: '0 6px 24px rgba(0,0,0,0.45)'
      });
      const strong = document.createElement('div');
      strong.textContent = title;
      strong.style.color = '#67e8f9';
      el.appendChild(strong);
      if (body) {
        const sub = document.createElement('div');
        sub.textContent = body;
        sub.style.fontWeight = '400';
        sub.style.color = '#cffafe';
        el.appendChild(sub);
      }
      wrap.appendChild(el);
      while (wrap.children.length > 3) wrap.removeChild(wrap.firstChild);
      setTimeout(function () { try { el.remove(); } catch (_) {} }, ms || 3200);
    } catch (_) {}
  }

  var ACHIEVEMENTS = [
    { id: 'dist-2k', name: 'Breakaway', desc: 'Ride 2,000m in one run.' },
    { id: 'dist-5k', name: 'Cruiser', desc: 'Ride 5,000m in one run.' },
    { id: 'dist-10k', name: 'Hypersonic', desc: 'Ride 10,000m in one run.' },
    { id: 'dist-20k', name: 'Lightspeed', desc: 'Ride 20,000m in one run.' },
    { id: 'rings-5', name: 'Threader', desc: 'Thread 5 emerald rings in a row.' },
    { id: 'rings-10', name: 'Needle', desc: 'Thread 10 emerald rings in a row.' },
    { id: 'nearmiss-1', name: 'Close Shave', desc: 'Score a near miss (+25m).' },
    { id: 'nearmiss-15', name: 'Daredevil', desc: 'Score 15 near misses across runs.' },
    { id: 'recharge-1', name: 'Back Online', desc: 'Recharge a shattered shield.' },
    { id: 'hyper-5', name: 'Hyperloop', desc: 'Hit 5 hyper rings across runs.' },
    { id: 'dive-1', name: 'Phase Dive', desc: 'Survive a fatal hit with the phase dive.' },
    { id: 'mile-3', name: 'Miler', desc: 'Bank 3 distance milestone bonuses.' },
    { id: 'runs-5', name: 'Commuter', desc: 'Start 5 rides.' },
    { id: 'runs-25', name: 'Portal Master', desc: 'Start 25 rides.' },
    { id: 'challenge-1', name: 'Daily Warp', desc: 'Bank a milestone in Daily Challenge mode.' },
    { id: 'boost-10', name: 'Overdriver', desc: 'Collect 10 speed boosts across runs.' }
  ];
  function unlock(id) {
    if (unlocked[id]) return;
    const def = ACHIEVEMENTS.find(function (a) { return a.id === id; });
    unlocked[id] = Date.now();
    saveAch();
    toast('🏆 ' + (def ? def.name : id), def ? def.desc : '');
  }
  function checkTotals() {
    if (stats.nearMiss >= 15) unlock('nearmiss-15');
    if (stats.hyperRings >= 5) unlock('hyper-5');
    if (stats.milestones >= 3) unlock('mile-3');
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
      const seq = kind === 'dive' ? [330, 415, 554, 831] : kind === 'mile' ? [523, 659, 784] : [587, 880];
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
      const feed = $('portal-feed');
      const text = feed ? (feed.textContent || '') : '';
      if (text !== run.lastFeed) {
        run.lastFeed = text;
        if (/NEAR MISS/i.test(text)) { run.nearMiss++; stats.nearMiss++; unlock('nearmiss-1'); }
        else if (/SHIELD RECHARGED/i.test(text)) { run.recharges++; stats.recharges++; unlock('recharge-1'); }
        else if (/HYPER RING/i.test(text)) { run.hyperRings++; stats.hyperRings++; }
        else if (/RAMP LAUNCH/i.test(text)) { run.ramps++; stats.ramps++; }
        else if (/GATE THREAD/i.test(text)) { run.ramps++; stats.ramps++; }
        checkTotals();
        saveStats();
        refreshPanel();
      }
      // Ring streak warp bonus: +15m per ring beyond a streak of 3 (capped per frame).
      if (s.ringCombo > run.lastCombo) {
        if (s.ringCombo >= 5) unlock('rings-5');
        if (s.ringCombo >= 10) unlock('rings-10');
        if (s.ringCombo > 3) {
          try {
            const gain = (s.ringCombo - Math.max(3, run.lastCombo)) * (15 + challenge.ringBonus);
            if (gain > 0 && typeof distance !== 'undefined') {
              distance += gain;
              if (typeof updateHUD === 'function') updateHUD();
            }
          } catch (_) {}
          if (s.ringCombo % 5 === 0) {
            toast('🟢 Ring streak x' + s.ringCombo, 'Threading bonus warping you ahead.');
            jingle('rings');
          }
        }
      }
      if (s.ringCombo > run.maxCombo) run.maxCombo = s.ringCombo;
      run.lastCombo = s.ringCombo;
      if (s.boosts >= 10) unlock('boost-10');
      // Milestones every 1000m of new max distance.
      if (s.distance >= run.nextMilestone) {
        const bonus = Math.round(100 * challenge.milestoneMult);
        try {
          if (typeof distance !== 'undefined') {
            distance += bonus;
            if (typeof updateHUD === 'function') updateHUD();
          }
        } catch (_) {}
        stats.milestones++;
        toast('🏁 ' + run.nextMilestone + 'm milestone!', '+' + bonus + 'm banked.');
        jingle('mile');
        if (challenge.active) { unlock('challenge-1'); stats.challengesWon++; }
        if (run.nextMilestone >= 2000) unlock('dist-2k');
        if (run.nextMilestone >= 5000) unlock('dist-5k');
        if (run.nextMilestone >= 10000) unlock('dist-10k');
        if (run.nextMilestone >= 20000) unlock('dist-20k');
        checkTotals();
        saveStats();
        run.nextMilestone += 1000;
        refreshPanel();
      }
      if (s.distance > stats.bestDist) { stats.bestDist = Math.floor(s.distance); saveStats(); }
    } catch (_) {}
  }

  function dailyInfo() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const day = Math.floor((now - start) / 86400000);
    const modes = [
      { key: 'slipstream', label: 'Slipstream: milestones x2, rings +10m', mult: 2, ring: 10 },
      { key: 'debris', label: 'Debris field: no dive charge, milestones x3', mult: 3, ring: 0, noDive: true },
      { key: 'tailwind', label: 'Tailwind: milestones x1.5, rings +5m', mult: 1.5, ring: 5 },
      { key: 'cruise', label: 'Cruise: +1 dive charge, standard bonuses', mult: 1, ring: 0, dive: 1 }
    ];
    return { day: day, mode: modes[day % modes.length] };
  }

  var panel = null; var diveBtn = null; var chalBtn = null; var chalLabel = null; var mileLabel = null; var helpBtn = null;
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
          minHeight: '36px', padding: '6px 10px', border: '1px solid #22d3ee',
          borderRadius: '8px', color: '#ecfeff', background: 'rgba(2,6,23,0.85)',
          font: '600 12px system-ui', cursor: 'pointer'
        });
        b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
        panel.appendChild(b);
        return b;
      }
      diveBtn = mkBtn('🌀 Dive (1)', 'Phase through your next fatal hit', function () {
        toast('🌀 Phase Dive', run.diveCharges > 0 ? 'Armed: your next fatal hit becomes a near miss.' : 'Spent. Charges reset each ride.');
      });
      chalBtn = mkBtn('🎯 Daily: off', 'Toggle the seeded daily challenge modifier', function () {
        challenge.active = !challenge.active;
        if (challenge.active) {
          const info = dailyInfo();
          challenge.label = info.mode.label;
          challenge.milestoneMult = info.mode.mult || 1;
          challenge.ringBonus = info.mode.ring || 0;
          run.diveCharges = Math.max(0, 1 + (info.mode.dive || 0) + (info.mode.noDive ? -1 : 0));
          toast('🎯 Daily Challenge ON', info.mode.label);
        } else {
          challenge.label = ''; challenge.milestoneMult = 1; challenge.ringBonus = 0;
          toast('🎯 Daily Challenge OFF', 'Standard ride rules restored.');
        }
        refreshPanel();
      });
      helpBtn = mkBtn('❓ Field Guide', 'Open the quick field guide overlay', function () { toggleGuide(true); });
      mileLabel = document.createElement('div');
      mileLabel.style.cssText = 'color:#67e8f9;font:600 11px system-ui;text-align:right';
      panel.appendChild(mileLabel);
      chalLabel = document.createElement('div');
      chalLabel.style.cssText = 'color:#67e8f9;font:600 11px system-ui;text-align:right';
      panel.appendChild(chalLabel);
      const host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
      host.appendChild(panel);
      refreshPanel();
    } catch (_) {}
  }
  function refreshPanel() {
    try {
      if (diveBtn) diveBtn.textContent = '🌀 Dive (' + run.diveCharges + ')';
      if (mileLabel) mileLabel.textContent = '🏁 Next: ' + run.nextMilestone + 'm · 🟢 streak x' + read().ringCombo;
      if (chalBtn) chalBtn.textContent = challenge.active ? '🎯 Daily: ON' : ('🎯 Daily: ' + dailyInfo().mode.key);
      if (chalLabel) chalLabel.textContent = challenge.active ? challenge.label : dailyInfo().mode.label;
    } catch (_) {}
  }

  var guideEl = null;
  var GUIDE_HTML = [
    '<b>1 · Steer</b> — rotate around the tunnel with arrows/A-D; Space hops, hold to dive.',
    '<b>2 · Rings</b> — thread emerald rings: streaks beyond x3 warp you ahead (+15m each). 3 rings recharge a shattered shield.',
    '<b>3 · Near miss</b> — graze hazards for +25m warp bonuses. Cyan ramps launch you; hyper rings surge speed.',
    '<b>4 · Dive</b> — 1 phase dive per ride turns a fatal hit into a near miss with 2s of grace.',
    '<b>5 · Milestones</b> — every 1,000m banks bonus distance. P pauses, H opens this guide.'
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
          background: '#083344', border: '1px solid #22d3ee', borderRadius: '12px',
          color: '#ecfeff', padding: '18px 20px', maxWidth: 'min(440px, 88%)', font: '400 13px/1.65 system-ui'
        });
        const h = document.createElement('div');
        h.textContent = '❓ Field Guide — Tunnel Ride Protocol';
        h.style.cssText = 'font-weight:700;margin-bottom:8px;color:#67e8f9';
        card.appendChild(h);
        GUIDE_HTML.forEach(function (line) {
          const p = document.createElement('div');
          p.innerHTML = line; // static strings owned by this module
          card.appendChild(p);
        });
        const close = document.createElement('button');
        close.type = 'button'; close.textContent = 'Close (H)';
        close.style.cssText = 'margin-top:12px;min-height:38px;padding:6px 14px;border-radius:8px;border:1px solid #22d3ee;background:#0e7490;color:#ecfeff;cursor:pointer;font:600 13px system-ui';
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
        background: 'rgba(2,6,23,0.92)', border: '1px solid #22d3ee', borderRadius: '10px',
        color: '#ecfeff', padding: '10px 14px', font: '400 12px/1.5 system-ui', maxWidth: 'min(480px, 92%)', textAlign: 'center'
      });
      bar.textContent = '👋 New rider? Rotate with arrows or A/D. Thread green rings, graze hazards for near-miss bonuses, and never headbutt a barrier without a shield.';
      const ok = document.createElement('button');
      ok.type = 'button'; ok.textContent = 'Got it';
      ok.style.cssText = 'margin-left:10px;min-height:32px;padding:4px 12px;border-radius:8px;border:1px solid #22d3ee;background:#0e7490;color:#ecfeff;cursor:pointer;font:600 12px system-ui';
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
        summaryEl.style.cssText = 'margin:10px auto 0;max-width:420px;color:#cffafe;font:400 12px/1.6 system-ui;text-align:center';
        over.appendChild(summaryEl);
      }
      const gains = ACHIEVEMENTS.filter(function (a) { return unlocked[a.id]; }).length;
      summaryEl.textContent = 'Ride report — distance: ' + Math.floor(run.lastDist) + 'm · near miss: ' + run.nearMiss +
        ' · recharges: ' + run.recharges + ' · hyper rings: ' + run.hyperRings + ' · best streak x' + run.maxCombo +
        ' · achievements: ' + gains + '/' + ACHIEVEMENTS.length +
        ' · lifetime best: ' + stats.bestDist + 'm';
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
    run = { lastFeed: '', lastDist: 0, lastCombo: 0, diveCharges: 1, dived: false,
      nearMiss: 0, recharges: 0, hyperRings: 0, ramps: 0, nextMilestone: 1000, maxCombo: 0 };
    stats.runs++;
    saveStats();
    checkTotals();
    challenge.label = ''; challenge.milestoneMult = 1; challenge.ringBonus = 0; challenge.active = false;
    refreshPanel();
    return result;
  });

  // Phase dive: convert a fatal hit into a near miss with brief grace.
  hook('endGame', function (orig) {
    try {
      if (!run.dived && run.diveCharges > 0 && read().distance > 300 && typeof invulnTimer !== 'undefined') {
        run.diveCharges--;
        run.dived = true;
        stats.dives++;
        saveStats();
        try {
          invulnTimer = 2.0;
          distance += 25; // scored as a near miss
          feedEl.textContent = 'PHASE DIVE! Fatal hit phased through (+25m, 2s grace).';
          if (typeof playSfx === 'function') playSfx('graze');
          if (typeof updateHUD === 'function') updateHUD();
        } catch (_) {}
        unlock('dive-1');
        jingle('dive');
        toast('🌀 PHASE DIVE!', 'Fatal hit converted to a near miss. 2 seconds of grace.');
        refreshPanel();
        return; // swallow the game over
      }
    } catch (_) {}
    run.lastDist = read().distance;
    const result = orig();
    try {
      const s = read();
      if (s.distance > stats.bestDist) stats.bestDist = Math.floor(s.distance);
      saveStats();
      checkTotals();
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
