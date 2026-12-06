// The Pipeline Mountain - DLC Systems Module (v1)
// Additive systems: phase-shield saves, altitude milestone medals, challenge
// drone-swarm modifier, feed-driven event log, achievements, run stats,
// tutorial, field guide, settings, run report and a hidden-tab render pause.
// Loads AFTER game.js; wraps globals only.
(function () {
  'use strict';
  if (window.__pipelineMountainDLC) return;
  window.__pipelineMountainDLC = { version: 1 };
  try {
    if (typeof window.endGame !== 'function' || typeof window.resetGame !== 'function') return;
  } catch (_) { return; }

  function $(id) { try { return document.getElementById(id); } catch (_) { return null; } }
  function read() {
    try {
      return {
        altitude: (typeof altitude !== 'undefined') ? altitude : 0,
        medals: (typeof medals !== 'undefined') ? medals : 0,
        streak: (typeof medalStreak !== 'undefined') ? medalStreak : 0,
        active: (typeof gameActive !== 'undefined') ? gameActive : false
      };
    } catch (_) { return { altitude: 0, medals: 0, streak: 0, active: false }; }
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

  var STATS_KEY = 'pmount-dlc-stats-v1';
  var ACH_KEY = 'pmount-dlc-achievements-v1';
  var TUT_KEY = 'pmount-dlc-tutorial-v1';
  var SET_KEY = 'pmount-dlc-settings-v1';

  var stats = Object.assign(
    { runs: 0, bestAlt: 0, medals: 0, stomps: 0, jetpacks: 0, springs: 0, shieldsUsed: 0,
      milestones: 0, noHitRuns: 0, challengesWon: 0 },
    storeGet(STATS_KEY, {})
  );
  var unlocked = storeGet(ACH_KEY, {});
  var settings = Object.assign({ reducedMotion: false, highContrast: false }, storeGet(SET_KEY, {}));
  function saveStats() { storeSet(STATS_KEY, stats); }
  function saveAch() { storeSet(ACH_KEY, unlocked); }
  function saveSettings() { storeSet(SET_KEY, settings); }

  var run = { lastFeed: '', lastAlt: 0, lastMedals: 0, shields: 1, droneHits: 0, nextMilestone: 100, stomps: 0, jetpacks: 0, springs: 0 };
  var challenge = { active: false, label: '', milestoneMult: 1, swarm: false };

  var toastWrap = null;
  function ensureToasts() {
    if (toastWrap) return toastWrap;
    toastWrap = document.createElement('div');
    toastWrap.id = 'pm-dlc-toasts';
    toastWrap.className = 'pm-dlc-toasts';
    toastWrap.setAttribute('data-madi-managed', '1');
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
        color: '#e0f2fe', padding: '8px 12px', font: '600 12px/1.4 system-ui', pointerEvents: 'auto',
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
        sub.style.color = '#bae6fd';
        el.appendChild(sub);
      }
      wrap.appendChild(el);
      while (wrap.children.length > 3) wrap.removeChild(wrap.firstChild);
      setTimeout(function () { try { el.remove(); } catch (_) {} }, ms || 3200);
    } catch (_) {}
  }

  var ACHIEVEMENTS = [
    { id: 'alt-500', name: 'Base Camp', desc: 'Climb past 500m in one run.' },
    { id: 'alt-1500', name: 'Cloudline', desc: 'Climb past 1,500m in one run.' },
    { id: 'alt-3000', name: 'Thin Air', desc: 'Climb past 3,000m in one run.' },
    { id: 'alt-6000', name: 'Pipeline Summit', desc: 'Climb past 6,000m in one run.' },
    { id: 'stomp-1', name: 'Pest Control', desc: 'Stomp a bug drone.' },
    { id: 'stomp-10', name: 'Exterminator', desc: 'Stomp 10 drones across runs.' },
    { id: 'jet-1', name: 'Jet Setter', desc: 'Ride a rocket jetpack.' },
    { id: 'spring-10', name: 'Boing Brigade', desc: 'Hit 10 spring pads across runs.' },
    { id: 'medal-50', name: 'Medal Hunter', desc: 'Collect 50 medals across runs.' },
    { id: 'medal-200', name: 'Decorated', desc: 'Collect 200 medals across runs.' },
    { id: 'shield-1', name: 'Phased Out', desc: 'Survive a drone crash with the phase shield.' },
    { id: 'nohit-1', name: 'Untouchable', desc: 'Climb 1,000m with zero drone hits.' },
    { id: 'mile-5', name: 'Milestone Runner', desc: 'Bank 5 altitude milestone bonuses.' },
    { id: 'runs-5', name: 'Acclimatized', desc: 'Start 5 climbs.' },
    { id: 'runs-25', name: 'Sherpa', desc: 'Start 25 climbs.' },
    { id: 'challenge-1', name: 'Daily Ascent', desc: 'Bank a milestone in Daily Challenge mode.' },
    { id: 'streak-5', name: 'Medal Streak x5', desc: 'Chain 5 medal pickups without missing.' }
  ];
  function unlock(id) {
    if (unlocked[id]) return;
    const def = ACHIEVEMENTS.find(function (a) { return a.id === id; });
    unlocked[id] = Date.now();
    saveAch();
    toast('🏆 ' + (def ? def.name : id), def ? def.desc : '');
  }
  function checkTotals() {
    if (stats.stomps >= 10) unlock('stomp-10');
    if (stats.springs >= 10) unlock('spring-10');
    if (stats.medals >= 50) unlock('medal-50');
    if (stats.medals >= 200) unlock('medal-200');
    if (stats.milestones >= 5) unlock('mile-5');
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
      const seq = kind === 'shield' ? [392, 523, 659, 880] : kind === 'mile' ? [523, 659, 784] : [440, 587];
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
      const feed = $('mountain-feed');
      const text = feed ? (feed.textContent || '') : '';
      if (text !== run.lastFeed) {
        run.lastFeed = text;
        if (/BUG STOMPED/i.test(text)) {
          run.stomps++; stats.stomps++;
          unlock('stomp-1');
          if (run.droneHits <= 0 && read().altitude >= 1000) unlock('nohit-1');
        } else if (/ROCKET JETPACK/i.test(text)) { run.jetpacks++; stats.jetpacks++; unlock('jet-1'); }
        else if (/SPRING PAD/i.test(text)) { run.springs++; stats.springs++; }
        checkTotals();
        saveStats();
        refreshPanel();
      }
      // Medal pickups have no feed line: detect via counter.
      const s = read();
      if (s.medals > run.lastMedals) {
        const gained = s.medals - run.lastMedals;
        stats.medals += gained;
        if (s.streak >= 5) unlock('streak-5');
        saveStats();
      }
      run.lastMedals = s.medals;
      // Altitude milestones: bonus medals every 100m of new max.
      if (s.altitude >= run.nextMilestone) {
        const bonus = 2 * challenge.milestoneMult;
        try {
          medals += bonus;
          if (typeof updateHUD === 'function') updateHUD();
        } catch (_) {}
        stats.milestones++;
        toast('⛰ ' + run.nextMilestone + 'm milestone!', '+' + bonus + ' medals banked.');
        jingle('mile');
        if (challenge.active) { unlock('challenge-1'); stats.challengesWon++; }
        if (run.nextMilestone >= 500) unlock('alt-500');
        if (run.nextMilestone >= 1500) unlock('alt-1500');
        if (run.nextMilestone >= 3000) unlock('alt-3000');
        if (run.nextMilestone >= 6000) unlock('alt-6000');
        checkTotals();
        saveStats();
        run.nextMilestone += 100;
        refreshPanel();
      }
      if (s.altitude > stats.bestAlt) { stats.bestAlt = Math.floor(s.altitude); saveStats(); }
      // Challenge swarm: double the speed of unmarked drones.
      if (challenge.active && challenge.swarm && typeof drones !== 'undefined') {
        for (const d of drones) {
          if (d && !d._dlcBoosted) { d.vx *= 2; d._dlcBoosted = true; }
        }
      }
    } catch (_) {}
  }

  function dailyInfo() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const day = Math.floor((now - start) / 86400000);
    const modes = [
      { key: 'tailwind', label: 'Tailwind: milestone medals x2, +1 shield', mult: 2, shield: 1 },
      { key: 'swarm', label: 'Swarm: drones move 2x, milestones x3', mult: 3, swarm: true },
      { key: 'bare', label: 'Free Solo: no shield, milestones x3', mult: 3, shield: -1 },
      { key: 'steady', label: 'Steady: +1 shield, normal medals', mult: 1, shield: 1 }
    ];
    return { day: day, mode: modes[day % modes.length] };
  }

  var panel = null; var shieldBtn = null; var chalBtn = null; var chalLabel = null; var mileLabel = null; var helpBtn = null;
  function buildPanel() {
    if (panel) return;
    try {
      panel = document.createElement('div');
      panel.id = 'pm-dlc-panel';
      panel.className = 'pm-dlc-panel';
      panel.setAttribute('data-madi-managed', '1');
      Object.assign(panel.style, {
        position: 'absolute', right: '12px', top: '12px', zIndex: '30',
        display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'stretch'
      });
      function mkBtn(text, title, fn) {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = text; b.title = title;
        Object.assign(b.style, {
          minHeight: '36px', padding: '6px 10px', border: '1px solid #38bdf8',
          borderRadius: '8px', color: '#e0f2fe', background: 'rgba(2,6,23,0.85)',
          font: '600 12px system-ui', cursor: 'pointer'
        });
        b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
        panel.appendChild(b);
        return b;
      }
      shieldBtn = mkBtn('🛡 Shield (1)', 'Phase through your next fatal drone crash', function () {
        toast('🛡 Phase Shield', run.shields > 0 ? 'Armed: your next fatal crash becomes a stomp.' : 'Spent. Shields reset each climb.');
      });
      chalBtn = mkBtn('🎯 Daily: off', 'Toggle the seeded daily challenge modifier', function () {
        challenge.active = !challenge.active;
        if (challenge.active) {
          const info = dailyInfo();
          challenge.label = info.mode.label;
          challenge.milestoneMult = info.mode.mult || 1;
          challenge.swarm = !!info.mode.swarm;
          run.shields = Math.max(0, 1 + (info.mode.shield || 0));
          toast('🎯 Daily Challenge ON', info.mode.label);
        } else {
          challenge.label = ''; challenge.milestoneMult = 1; challenge.swarm = false;
          toast('🎯 Daily Challenge OFF', 'Standard climb rules restored.');
        }
        refreshPanel();
      });
      helpBtn = mkBtn('❓ Field Guide', 'Open the quick field guide overlay', function () { toggleGuide(true); });
      mileLabel = document.createElement('div');
      mileLabel.style.cssText = 'color:#7dd3fc;font:600 11px system-ui;text-align:right';
      panel.appendChild(mileLabel);
      chalLabel = document.createElement('div');
      chalLabel.style.cssText = 'color:#7dd3fc;font:600 11px system-ui;text-align:right';
      panel.appendChild(chalLabel);
      const host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
      host.appendChild(panel);
      refreshPanel();
    } catch (_) {}
  }
  function refreshPanel() {
    try {
      if (shieldBtn) shieldBtn.textContent = '🛡 Shield (' + run.shields + ')';
      if (mileLabel) mileLabel.textContent = '⛰ Next milestone: ' + run.nextMilestone + 'm';
      if (chalBtn) chalBtn.textContent = challenge.active ? '🎯 Daily: ON' : ('🎯 Daily: ' + dailyInfo().mode.key);
      if (chalLabel) chalLabel.textContent = challenge.active ? challenge.label : dailyInfo().mode.label;
    } catch (_) {}
  }

  var guideEl = null;
  var GUIDE_HTML = [
    '<b>1 · Bounce</b> — auto-jump on pads. Green springs launch; cyan rails drift; blue ice slides; red pads crumble; gold checkpoints bank medals.',
    '<b>2 · Loot</b> — medals (streaks pay double from x3; combo ≥6 adds +1) and jetpacks for free altitude.',
    '<b>3 · Drones</b> — stomp from above for medals + bounce. Side hits end the climb (unless shielded).',
    '<b>4 · Shield</b> — 1 phase shield per climb turns a fatal crash into a stomp.',
    '<b>5 · Milestones</b> — every 100m banks bonus medals. Combos, wind shear, and biomes escalate the climb. P pauses, H opens this guide.'
  ];
  function toggleGuide(show) {
    try {
      if (show && drawerEl) {
        drawerEl.classList.remove('is-open');
        if (drawerBtn) drawerBtn.setAttribute('aria-expanded', 'false');
      }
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
          background: '#0c1a2e', border: '1px solid #38bdf8', borderRadius: '12px',
          color: '#e0f2fe', padding: '18px 20px', maxWidth: 'min(440px, 88%)', font: '400 13px/1.65 system-ui'
        });
        const h = document.createElement('div');
        h.textContent = '❓ Field Guide — Ascent Protocol';
        h.style.cssText = 'font-weight:700;margin-bottom:8px;color:#7dd3fc';
        card.appendChild(h);
        GUIDE_HTML.forEach(function (line) {
          const p = document.createElement('div');
          p.innerHTML = line; // static strings owned by this module
          card.appendChild(p);
        });
        const close = document.createElement('button');
        close.type = 'button'; close.textContent = 'Close (H)';
        close.style.cssText = 'margin-top:12px;min-height:38px;padding:6px 14px;border-radius:8px;border:1px solid #38bdf8;background:#0e7490;color:#e0f2fe;cursor:pointer;font:600 13px system-ui';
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
      bar.id = 'pm-dlc-tutorial';
      bar.className = 'pm-dlc-tutorial';
      bar.setAttribute('data-madi-managed', '1');
      Object.assign(bar.style, {
        position: 'absolute', left: '50%', bottom: '12px', transform: 'translateX(-50%)', zIndex: '31',
        background: 'rgba(2,6,23,0.92)', border: '1px solid #38bdf8', borderRadius: '10px',
        color: '#e0f2fe', padding: '10px 14px', font: '400 12px/1.5 system-ui', maxWidth: 'min(480px, 92%)', textAlign: 'center'
      });
      var isTouchUi = (document.body && document.body.classList.contains('madi-touch-active')) ||
        (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      bar.textContent = isTouchUi
        ? '👋 New climber? Drag the left stick (or arrows / A/D) — you bounce automatically. Stomp drones from above; ice slides, checkpoints bank medals.'
        : '👋 New climber? Steer with arrows or A/D — you bounce automatically. Stomp drones from above; ice slides, checkpoints bank medals.';
      const ok = document.createElement('button');
      ok.type = 'button'; ok.textContent = 'Got it';
      ok.style.cssText = 'margin-left:10px;min-height:32px;padding:4px 12px;border-radius:8px;border:1px solid #38bdf8;background:#0e7490;color:#e0f2fe;cursor:pointer;font:600 12px system-ui';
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
  var settingsBar = null;
  function buildSettings() {
    try {
      const bar = document.createElement('div');
      settingsBar = bar;
      bar.id = 'pm-dlc-settings';
      bar.className = 'pm-dlc-settings';
      bar.setAttribute('data-madi-managed', '1');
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
        summaryEl.style.cssText = 'margin:10px auto 0;max-width:420px;color:#ffedd5;font:400 12px/1.6 system-ui;text-align:center';
        over.appendChild(summaryEl);
      }
      const gains = ACHIEVEMENTS.filter(function (a) { return unlocked[a.id]; }).length;
      summaryEl.textContent = 'Climb report — altitude: ' + Math.floor(run.lastAlt) + 'm · medals: ' + (read().medals) +
        ' · stomps: ' + run.stomps + ' · jetpacks: ' + run.jetpacks +
        ' · achievements: ' + gains + '/' + ACHIEVEMENTS.length +
        ' · lifetime best: ' + stats.bestAlt + 'm';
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
    run = { lastFeed: '', lastAlt: 0, lastMedals: 0, shields: 1, droneHits: 0, nextMilestone: 100, stomps: 0, jetpacks: 0, springs: 0 };
    stats.runs++;
    saveStats();
    checkTotals();
    challenge.label = ''; challenge.milestoneMult = 1; challenge.swarm = false; challenge.active = false;
    refreshPanel();
    return result;
  });

  // Phase shield: convert a fatal drone crash into a stomp.
  hook('endGame', function (orig, reason) {
    try {
      if (String(reason || '').indexOf('Bug Drone') !== -1 && run.shields > 0 && typeof drones !== 'undefined') {
        let doomed = -1; let doomedD = 1e9;
        for (let i = 0; i < drones.length; i++) {
          const d = drones[i];
          if (!d || !d.mesh) continue;
          const dist = Math.hypot(d.mesh.position.x - playerX, d.mesh.position.y - (playerY + 0.5));
          if (dist < doomedD) { doomedD = dist; doomed = i; }
        }
        if (doomed >= 0 && doomedD < 2.5) {
          run.shields--;
          stats.shieldsUsed++;
          saveStats();
          const gone = drones.splice(doomed, 1)[0];
          try { scene.remove(gone.mesh); } catch (_) {}
          try {
            velocityY = jumpForce * 1.45;
            spinTimer = 0.45;
            spawnBurst(player.position, 0x38bdf8, 14);
            medals += 1;
            if (typeof playSfx === 'function') playSfx('spring');
            feedEl.textContent = 'PHASE SHIELD! Crash converted to a stomp (' + run.shields + ' left).';
            if (typeof updateHUD === 'function') updateHUD();
          } catch (_) {}
          unlock('shield-1');
          jingle('shield');
          run.droneHits++;
          refreshPanel();
          return; // swallow the game over
        }
      }
    } catch (_) {}
    run.lastAlt = read().altitude;
    const result = orig(reason);
    try {
      const s = read();
      if (s.altitude > stats.bestAlt) stats.bestAlt = Math.floor(s.altitude);
      stats.medals = stats.medals; // lifetime medals already counted in poll
      saveStats();
      if (run.droneHits <= 0 && s.altitude >= 1000) { unlock('nohit-1'); stats.noHitRuns++; saveStats(); }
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

  var drawerEl = null;
  var drawerBtn = null;
  var drawerObserver = null;
  function isCompactUi() {
    try {
      if (document.body && document.body.classList.contains('madi-touch-active')) return true;
      if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return true;
      return window.innerWidth <= 640 || window.innerHeight <= 480;
    } catch (_) { return false; }
  }
  function setDrawerOpen(open) {
    if (!drawerEl) return;
    drawerEl.classList.toggle('is-open', !!open);
    if (drawerBtn) drawerBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function syncDrawer() {
    try {
      const host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
      if (!host) return;
      const musicBar = $('pmm-music-bar');
      const musicToasts = $('pmm-music-toasts');
      if (musicBar) musicBar.setAttribute('data-madi-managed', '1');
      if (musicToasts) musicToasts.setAttribute('data-madi-managed', '1');

      const compact = isCompactUi();
      if (drawerBtn) {
        drawerBtn.style.display = compact ? 'inline-flex' : 'none';
        const sessionWrap = host.querySelector('.pm-session-controls');
        if (sessionWrap && drawerBtn.parentElement !== sessionWrap) {
          sessionWrap.appendChild(drawerBtn);
        }
      }
      const items = [panel, musicBar, settingsBar];
      if (drawerObserver) drawerObserver.disconnect();
      try {
        if (compact && drawerEl) {
          for (var i = 0; i < items.length; i++) {
            var item = items[i];
            if (!item) continue;
            item.classList.add('pm-in-drawer');
            if (item.parentElement !== drawerEl) drawerEl.appendChild(item);
          }
        } else {
          setDrawerOpen(false);
          for (var j = 0; j < items.length; j++) {
            var desktopItem = items[j];
            if (!desktopItem) continue;
            desktopItem.classList.remove('pm-in-drawer');
            if (desktopItem.parentElement !== host) host.appendChild(desktopItem);
          }
        }
      } finally {
        if (drawerObserver) drawerObserver.observe(host, { childList: true });
      }
    } catch (_) {}
  }
  function buildDrawer() {
    try {
      const host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
      if (!host) return;
      if (!drawerEl) {
        drawerEl = document.createElement('div');
        drawerEl.id = 'pm-utility-drawer';
        drawerEl.className = 'pm-utility-drawer';
        drawerEl.setAttribute('data-madi-managed', '1');
        drawerEl.setAttribute('aria-label', 'Game options, shield, music and field guide');
        host.appendChild(drawerEl);
      }
      if (!drawerBtn) {
        drawerBtn = document.createElement('button');
        drawerBtn.type = 'button';
        drawerBtn.id = 'pm-drawer-toggle';
        drawerBtn.className = 'pm-session-btn pm-drawer-toggle';
        drawerBtn.textContent = '⚙';
        drawerBtn.title = 'Options, shield, music & field guide';
        drawerBtn.setAttribute('aria-label', 'Options, shield, music and field guide');
        drawerBtn.setAttribute('aria-expanded', 'false');
        drawerBtn.setAttribute('data-madi-managed', '1');
        Object.assign(drawerBtn.style, {
          minHeight: '40px', minWidth: '40px', padding: '7px 10px', border: '1px solid #64748b',
          borderRadius: '8px', color: '#f8fafc', background: '#0f172ae8', font: '600 14px system-ui',
          cursor: 'pointer', alignItems: 'center', justifyContent: 'center'
        });
        drawerBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          setDrawerOpen(!drawerEl.classList.contains('is-open'));
        });
        const sessionWrap = host.querySelector('.pm-session-controls');
        if (sessionWrap) {
          sessionWrap.appendChild(drawerBtn);
        } else {
          Object.assign(drawerBtn.style, { position: 'absolute', top: '10px', right: '10px', zIndex: '34' });
          host.appendChild(drawerBtn);
        }
      }
      const canvas = $('TEMPLATE-4weird-gameCanvas');
      if (canvas && !canvas.getAttribute('data-pm-drawer-bound')) {
        canvas.setAttribute('data-pm-drawer-bound', '1');
        canvas.addEventListener('pointerdown', function () { setDrawerOpen(false); });
      }
      if (typeof MutationObserver === 'function' && !drawerObserver) {
        drawerObserver = new MutationObserver(function () { syncDrawer(); });
        drawerObserver.observe(host, { childList: true });
      }
      syncDrawer();
      setTimeout(syncDrawer, 0);
      window.addEventListener('load', syncDrawer);
      window.addEventListener('resize', syncDrawer);
      window.addEventListener('fourweird-resize', syncDrawer);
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
    buildDrawer();
    maybeTutorial();
    installRenderPause();
    setInterval(poll, 400);
    refreshPanel();
  } catch (_) {}
})();
