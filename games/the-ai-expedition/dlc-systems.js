// The AI Expedition - DLC Systems Module (v1)
// Additive systems: overdrive meter, firewall forecast, achievements,
// run stats, daily challenge, tutorial, field guide, settings, run report
// and a hidden-tab render pause. Loads AFTER game.js; wraps globals only.
(function () {
  'use strict';
  if (window.__aiExpeditionDLC) return;
  window.__aiExpeditionDLC = { version: 1 };
  try {
    if (typeof window.connectNode !== 'function' || typeof window.setupStageNodes !== 'function') return;
  } catch (_) { return; }

  function $(id) { try { return document.getElementById(id); } catch (_) { return null; } }
  function read() {
    try {
      return {
        stage: (typeof stage !== 'undefined') ? stage : 1,
        score: (typeof score !== 'undefined') ? score : 0,
        combo: (typeof combo !== 'undefined') ? combo : 1,
        maxCombo: (typeof maxCombo !== 'undefined') ? maxCombo : 1,
        connected: (typeof connectedCount !== 'undefined') ? connectedCount : 0,
        total: (typeof totalNodes !== 'undefined') ? totalNodes : 5,
        timeLeft: (typeof timeLeft !== 'undefined') ? timeLeft : 0,
        active: (typeof gameActive !== 'undefined') ? gameActive : false
      };
    } catch (_) { return { stage: 1, score: 0, combo: 1, maxCombo: 1, connected: 0, total: 5, timeLeft: 0, active: false }; }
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

  var STATS_KEY = 'aiex-dlc-stats-v1';
  var ACH_KEY = 'aiex-dlc-achievements-v1';
  var TUT_KEY = 'aiex-dlc-tutorial-v1';
  var SET_KEY = 'aiex-dlc-settings-v1';

  var stats = Object.assign(
    { runs: 0, links: 0, surges: 0, firewalls: 0, bestCombo: 1, bestScore: 0, bestStage: 1, overdrives: 0, challengesWon: 0 },
    storeGet(STATS_KEY, {})
  );
  var unlocked = storeGet(ACH_KEY, {});
  var settings = Object.assign({ reducedMotion: false, highContrast: false }, storeGet(SET_KEY, {}));
  function saveStats() { storeSet(STATS_KEY, stats); }
  function saveAch() { storeSet(ACH_KEY, unlocked); }
  function saveSettings() { storeSet(SET_KEY, settings); }

  var run = { links: 0, surges: 0, firewalls: 0, maxCombo: 1, overdrive: 0, overdriveReady: false };
  var challenge = { active: false, mult: 1, label: '', timeDelta: 0 };
  var OVERDRIVE_NEED = 4; // consecutive surge links to trigger overdrive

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
        background: 'rgba(2,6,23,0.92)', border: '1px solid #38bdf8', borderRadius: '10px',
        color: '#f0f9ff', padding: '8px 12px', font: '600 12px/1.4 system-ui', pointerEvents: 'auto',
        boxShadow: '0 6px 24px rgba(0,0,0,0.45)'
      });
      const strong = document.createElement('div');
      strong.textContent = title;
      strong.style.color = '#7dd3fc';
      el.appendChild(strong);
      if (body) {
        const sub = document.createElement('div');
        sub.textContent = body;
        sub.style.fontWeight = '400';
        sub.style.color = '#e0f2fe';
        el.appendChild(sub);
      }
      wrap.appendChild(el);
      while (wrap.children.length > 3) wrap.removeChild(wrap.firstChild);
      setTimeout(function () { try { el.remove(); } catch (_) {} }, ms || 3200);
    } catch (_) {}
  }

  var ACHIEVEMENTS = [
    { id: 'first-link', name: 'Handshake', desc: 'Link your first node.' },
    { id: 'combo-3', name: 'Mesh x3', desc: 'Reach a x3 combo.' },
    { id: 'combo-5', name: 'Full Mesh x5', desc: 'Reach the maximum x5 combo.' },
    { id: 'surge-1', name: 'Surge Rider', desc: 'Ride a gold surge route.' },
    { id: 'surge-chain-3', name: 'Overload Chain', desc: 'Link 3 surge nodes in one stage.' },
    { id: 'overdrive-1', name: 'Overdrive', desc: 'Trigger the overdrive bonus (+5s).' },
    { id: 'stage-3', name: 'Networked', desc: 'Reach Stage 3.' },
    { id: 'stage-5', name: 'Planetary Mesh', desc: 'Reach Stage 5.' },
    { id: 'stage-8', name: 'Interstellar', desc: 'Reach Stage 8.' },
    { id: 'dodge-1', name: 'Clean Routing', desc: 'Clear a stage with zero firewall hits.' },
    { id: 'links-50', name: 'Backbone', desc: 'Link 50 nodes across runs.' },
    { id: 'links-200', name: 'Internet', desc: 'Link 200 nodes across runs.' },
    { id: 'score-10k', name: 'Bandwidth Baron', desc: 'Score 10,000 in one run.' },
    { id: 'score-30k', name: 'Singularity', desc: 'Score 30,000 in one run.' },
    { id: 'runs-5', name: 'Persistent Ping', desc: 'Start 5 expeditions.' },
    { id: 'runs-25', name: 'Uptime Legend', desc: 'Start 25 expeditions.' },
    { id: 'challenge-1', name: 'Daily Deploy', desc: 'Clear a stage in Daily Challenge mode.' },
    { id: 'buzzer', name: 'Photo Finish', desc: 'Clear a stage with under 3s left.' },
    { id: 'pacifist', name: 'Firewall Whisperer', desc: 'Reach Stage 4 without ever hitting a firewall.' }
  ];
  var everFirewall = storeGet('aiex-dlc-everfirewall-v1', { hit: false });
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
    if (stats.links >= 50) unlock('links-50');
    if (stats.links >= 200) unlock('links-200');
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
      const seq = kind === 'overdrive' ? [440, 554, 659, 880, 1108] : kind === 'stage' ? [523, 659, 784] : [660, 880];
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

  function firewallCount() {
    try {
      if (typeof outerNodes === 'undefined') return 0;
      return outerNodes.filter(function (n) { return !n.connected && n.state === 'firewall'; }).length;
    } catch (_) { return 0; }
  }
  function surgeUnlinked() {
    try {
      if (typeof outerNodes === 'undefined') return 0;
      return outerNodes.filter(function (n) { return !n.connected && n.state === 'surge'; }).length;
    } catch (_) { return 0; }
  }

  function dailyInfo() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const day = Math.floor((now - start) / 86400000);
    const modes = [
      { key: 'rush-hour', label: 'Rush Hour: -6s clock, scores x1.3', timeDelta: -6, mult: 1.3 },
      { key: 'surge-day', label: 'Surge Day: +1 surge node, links +40 pts', timeDelta: 0, mult: 1.0, surgeBonus: 40, extraSurge: 1 },
      { key: 'minefield', label: 'Minefield: firewalls arm faster, scores x1.4', timeDelta: 0, mult: 1.4 },
      { key: 'cruise', label: 'Cruise: +8s clock, scores x0.85', timeDelta: 8, mult: 0.85 }
    ];
    return { day: day, mode: modes[day % modes.length] };
  }

  var panel = null; var odLabel = null; var fwLabel = null; var chalBtn = null; var chalLabel = null; var helpBtn = null;
  function buildPanel() {
    if (panel) return;
    try {
      panel = document.createElement('div');
      panel.id = 'aiex-dlc-panel';
      Object.assign(panel.style, {
        position: 'absolute', right: '12px', top: '12px', zIndex: '30',
        display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'stretch'
      });
      function mkBtn(text, title, fn) {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = text; b.title = title;
        Object.assign(b.style, {
          minHeight: '36px', padding: '6px 10px', border: '1px solid #38bdf8',
          borderRadius: '8px', color: '#f0f9ff', background: 'rgba(2,6,23,0.85)',
          font: '600 12px system-ui', cursor: 'pointer'
        });
        b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
        panel.appendChild(b);
        return b;
      }
      chalBtn = mkBtn('🎯 Daily: off', 'Toggle the seeded daily challenge modifier', function () {
        challenge.active = !challenge.active;
        if (challenge.active) {
          const info = dailyInfo();
          challenge.mult = info.mode.mult; challenge.label = info.mode.label;
          challenge.timeDelta = info.mode.timeDelta || 0;
          try {
            if (challenge.timeDelta && typeof timeLeft !== 'undefined') {
              timeLeft = Math.max(3, timeLeft + challenge.timeDelta);
              if (typeof updateHUD === 'function') updateHUD();
            }
            if (info.mode.extraSurge && typeof outerNodes !== 'undefined') {
              const cand = outerNodes.find(function (n) { return !n.connected && n.state === 'ready'; });
              if (cand) { cand.state = 'surge'; cand.stateTimer = 6.5; if (typeof refreshNodeColors === 'function') refreshNodeColors(); }
            }
          } catch (_) {}
          toast('🎯 Daily Challenge ON', info.mode.label);
        } else {
          challenge.mult = 1; challenge.label = ''; challenge.timeDelta = 0;
          toast('🎯 Daily Challenge OFF', 'Standard expedition rules restored.');
        }
        refreshPanel();
      });
      helpBtn = mkBtn('❓ Field Guide', 'Open the quick field guide overlay', function () { toggleGuide(true); });
      odLabel = document.createElement('div');
      odLabel.style.cssText = 'color:#7dd3fc;font:600 11px system-ui;text-align:right';
      panel.appendChild(odLabel);
      fwLabel = document.createElement('div');
      fwLabel.style.cssText = 'color:#fca5a5;font:600 11px system-ui;text-align:right';
      panel.appendChild(fwLabel);
      chalLabel = document.createElement('div');
      chalLabel.style.cssText = 'color:#7dd3fc;font:600 11px system-ui;text-align:right';
      panel.appendChild(chalLabel);
      const host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
      host.appendChild(panel);
      refreshPanel();
      setInterval(function () { try { refreshPanel(); } catch (_) {} }, 1000);
    } catch (_) {}
  }
  function refreshPanel() {
    try {
      const bars = '⬢'.repeat(Math.min(run.overdrive, OVERDRIVE_NEED)) + '⬡'.repeat(Math.max(0, OVERDRIVE_NEED - run.overdrive));
      if (odLabel) odLabel.textContent = 'Overdrive ' + bars + (run.overdriveReady ? ' READY' : '');
      if (fwLabel) fwLabel.textContent = '🧱 Firewall: ' + firewallCount() + ' · ⚡ Surge: ' + surgeUnlinked();
      if (chalBtn) chalBtn.textContent = challenge.active ? '🎯 Daily: ON' : ('🎯 Daily: ' + dailyInfo().mode.key);
      if (chalLabel) chalLabel.textContent = challenge.active ? challenge.label : dailyInfo().mode.label;
    } catch (_) {}
  }

  var guideEl = null;
  var GUIDE_HTML = [
    '<b>1 · Link</b> — click glowing nodes to route them to the core. Blue is safe, gold surge pays bonus time.',
    '<b>2 · Avoid red</b> — firewall nodes reset your combo and cost 3 seconds. They cycle, so time your clicks.',
    '<b>3 · Combo</b> — chain links without firewall hits to multiply points up to x5.',
    '<b>4 · Overdrive</b> — ' + OVERDRIVE_NEED + ' consecutive surge links trigger +5s overdrive.',
    '<b>5 · Sync</b> — link every node before the clock dies. P pauses, H opens this guide.'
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
          background: '#082f49', border: '1px solid #38bdf8', borderRadius: '12px',
          color: '#f0f9ff', padding: '18px 20px', maxWidth: 'min(440px, 88%)', font: '400 13px/1.65 system-ui'
        });
        const h = document.createElement('div');
        h.textContent = '❓ Field Guide — Expedition Routing Protocol';
        h.style.cssText = 'font-weight:700;margin-bottom:8px;color:#7dd3fc';
        card.appendChild(h);
        GUIDE_HTML.forEach(function (line) {
          const p = document.createElement('div');
          p.innerHTML = line; // static strings owned by this module
          card.appendChild(p);
        });
        const close = document.createElement('button');
        close.type = 'button'; close.textContent = 'Close (H)';
        close.style.cssText = 'margin-top:12px;min-height:38px;padding:6px 14px;border-radius:8px;border:1px solid #38bdf8;background:#0c4a6e;color:#f0f9ff;cursor:pointer;font:600 13px system-ui';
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
      bar.id = 'aiex-tutorial-bar';
      Object.assign(bar.style, {
        position: 'absolute', left: '50%', bottom: '12px', transform: 'translateX(-50%)', zIndex: '31',
        background: 'rgba(2,6,23,0.92)', border: '1px solid #38bdf8', borderRadius: '10px',
        color: '#f0f9ff', padding: '10px 14px', font: '400 12px/1.5 system-ui', maxWidth: 'min(480px, 92%)', textAlign: 'center'
      });
      bar.textContent = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
        ? '👋 New router? Drag the stick or tap NEXT to cycle nodes, then tap LINK. Gold surges grant +2s. Red firewalls cost 3s.'
        : '👋 New router? Click blue nodes to link them — gold surges grant +2s. Red firewalls cost 3s. Link them all before the clock dies.';
      const ok = document.createElement('button');
      ok.type = 'button'; ok.textContent = 'Got it';
      ok.style.cssText = 'margin-left:10px;min-height:32px;padding:4px 12px;border-radius:8px;border:1px solid #38bdf8;background:#0c4a6e;color:#f0f9ff;cursor:pointer;font:600 12px system-ui';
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
        summaryEl.style.cssText = 'margin:10px auto 0;max-width:420px;color:#e0f2fe;font:400 12px/1.6 system-ui;text-align:center';
        over.appendChild(summaryEl);
      }
      const gains = ACHIEVEMENTS.filter(function (a) { return unlocked[a.id]; }).length;
      summaryEl.textContent = 'Run report — links: ' + run.links + ' · surges: ' + run.surges +
        ' · firewall hits: ' + run.firewalls + ' · best combo: x' + run.maxCombo +
        ' · overdrives: ' + (run.overdriveReady ? 1 : 0) + ' · achievements: ' + gains + '/' + ACHIEVEMENTS.length +
        ' · lifetime best: ' + stats.bestScore + ' (stage ' + stats.bestStage + ')';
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

  hook('setupStageNodes', function (orig, stg) {
    const prev = read();
    const cleared = prev.connected >= prev.total && prev.total > 0;
    const result = orig(stg);
    if (cleared && stg > 1) {
      jingle('stage');
      if (run.firewalls <= 0) unlock('dodge-1');
      if (prev.timeLeft <= 3) unlock('buzzer');
      if (challenge.active) { unlock('challenge-1'); stats.challengesWon++; saveStats(); }
    }
    run.links = 0; run.surges = 0; run.firewalls = 0; run.overdrive = 0; run.overdriveReady = false;
    if (stg >= 3) unlock('stage-3');
    if (stg >= 5) unlock('stage-5');
    if (stg >= 8) unlock('stage-8');
    if (stg > stats.bestStage) { stats.bestStage = stg; saveStats(); }
    refreshPanel();
    return result;
  });

  hook('connectNode', function (orig, node) {
    const before = read();
    const wasSurge = !!(node && node.state === 'surge');
    const wasFirewall = !!(node && node.state === 'firewall');
    const result = orig(node);
    try {
      const after = read();
      if (after.connected === before.connected && after.score === before.score) return result; // ignored click
      if (wasFirewall) {
        run.firewalls++; stats.firewalls++;
        run.overdrive = 0;
        everFirewall.hit = true;
        try { storeSet('aiex-dlc-everfirewall-v1', everFirewall); } catch (_) {}
        toast('🧱 Firewall!', 'Combo reset, -3s. Time your clicks as nodes cycle.');
      } else {
        run.links++; stats.links++;
        unlock('first-link');
        if (wasSurge) {
          run.surges++; stats.surges++;
          unlock('surge-1');
          run.overdrive++;
          if (run.overdrive >= OVERDRIVE_NEED && !run.overdriveReady) {
            run.overdriveReady = true;
            stats.overdrives++;
            try {
              timeLeft += 5;
              if (typeof updateHUD === 'function') updateHUD();
            } catch (_) {}
            unlock('overdrive-1');
            jingle('overdrive');
            toast('⚡ OVERDRIVE!', '+5s on the clock. Keep chaining surges.');
          }
          const stageSurges = run.surges;
          if (stageSurges >= 3) unlock('surge-chain-3');
        } else {
          run.overdrive = 0; // only consecutive surges charge overdrive
        }
        run.maxCombo = Math.max(run.maxCombo, after.combo);
        stats.bestCombo = Math.max(stats.bestCombo, after.combo);
        if (after.combo >= 3) unlock('combo-3');
        if (after.combo >= 5) unlock('combo-5');
        if (!everFirewall.hit && after.stage >= 4) unlock('pacifist');
        if (challenge.active) {
          const mode = dailyInfo().mode;
          let extra = 0;
          if (mode.mult && mode.mult !== 1) {
            const delta = after.score - before.score;
            if (delta > 0) extra += Math.round(delta * (mode.mult - 1));
          }
          if (mode.surgeBonus && wasSurge) extra += mode.surgeBonus;
          if (extra !== 0 && typeof score !== 'undefined') {
            score += extra;
            if (typeof updateHUD === 'function') updateHUD();
          }
        }
        checkTotals(after.score);
      }
      if (after.score > stats.bestScore) stats.bestScore = after.score;
      saveStats();
      refreshPanel();
    } catch (_) {}
    return result;
  });

  hook('resetGame', function (orig) {
    const result = orig();
    run = { links: 0, surges: 0, firewalls: 0, maxCombo: 1, overdrive: 0, overdriveReady: false };
    stats.runs++;
    saveStats();
    checkTotals(read().score);
    challenge.mult = 1; challenge.label = ''; challenge.timeDelta = 0; challenge.active = false;
    refreshPanel();
    return result;
  });

  hook('endGame', function (orig) {
    const result = orig();
    try {
      const s = read();
      if (s.score > stats.bestScore) stats.bestScore = s.score;
      if (s.stage > stats.bestStage) stats.bestStage = s.stage;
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
    refreshPanel();
  } catch (_) {}
})();
