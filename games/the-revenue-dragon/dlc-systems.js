// The Revenue Dragon - DLC Systems Module (v1)
// Additive systems: breath forecast, orb radar, second-wind revive, daily
// challenge score engine, feed-driven event log, achievements, run stats,
// tutorial, field guide, settings, run report and a hidden-tab render pause.
// Loads AFTER game.js; wraps globals only.
(function () {
  'use strict';
  if (window.__revenueDragonDLC) return;
  window.__revenueDragonDLC = { version: 1 };
  try {
    if (typeof window.endBattle !== 'function' || typeof window.resetRun !== 'function') return;
  } catch (_) { return; }

  function $(id) { try { return document.getElementById(id); } catch (_) { return null; } }
  function read() {
    try {
      return {
        tier: (typeof tier !== 'undefined') ? tier : 1,
        score: (typeof score !== 'undefined') ? score : 0,
        hp: (typeof dragonHP !== 'undefined') ? dragonHP : 100,
        maxHp: (typeof dragonMaxHP !== 'undefined') ? dragonMaxHP : 100,
        hearts: (typeof hearts !== 'undefined') ? hearts : 3,
        phase: (typeof breathPhase !== 'undefined') ? breathPhase : 'idle',
        breathIn: (typeof breathTimer !== 'undefined') ? breathTimer : 0,
        active: (typeof gameActive !== 'undefined') ? gameActive : false
      };
    } catch (_) { return { tier: 1, score: 0, hp: 100, maxHp: 100, hearts: 3, phase: 'idle', breathIn: 0, active: false }; }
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

  var STATS_KEY = 'rdragon-dlc-stats-v1';
  var ACH_KEY = 'rdragon-dlc-achievements-v1';
  var TUT_KEY = 'rdragon-dlc-tutorial-v1';
  var SET_KEY = 'rdragon-dlc-settings-v1';

  var stats = Object.assign(
    { runs: 0, wins: 0, bestTier: 1, bestScore: 0, orbs: 0, triples: 0,
      megas: 0, breathDodges: 0, revives: 0, hitsTaken: 0, challengesWon: 0 },
    storeGet(STATS_KEY, {})
  );
  var unlocked = storeGet(ACH_KEY, {});
  var settings = Object.assign({ reducedMotion: false, highContrast: false }, storeGet(SET_KEY, {}));
  function saveStats() { storeSet(STATS_KEY, stats); }
  function saveAch() { storeSet(ACH_KEY, unlocked); }
  function saveSettings() { storeSet(SET_KEY, settings); }

  var run = { lastFeed: '', lastScore: 0, revived: false, breathWasFiring: false,
    orbs: 0, triples: 0, megas: 0, hitsTaken: 0, breathDodges: 0 };
  var challenge = { active: false, label: '', mult: 1 };

  var toastWrap = null;
  function ensureToasts() {
    if (toastWrap) return toastWrap;
    toastWrap = document.createElement('div');
    toastWrap.setAttribute('aria-live', 'polite');
    Object.assign(toastWrap.style, {
      position: 'absolute', left: '50%', top: '112px', transform: 'translateX(-50%)', zIndex: '35',
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
      maxWidth: 'min(320px, calc(100% - 24px))', pointerEvents: 'none'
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
        background: 'rgba(2,6,23,0.92)', border: '1px solid #f97316', borderRadius: '10px',
        color: '#fff7ed', padding: '8px 12px', font: '600 12px/1.4 system-ui', pointerEvents: 'auto',
        boxShadow: '0 6px 24px rgba(0,0,0,0.45)'
      });
      const strong = document.createElement('div');
      strong.textContent = title;
      strong.style.color = '#fdba74';
      el.appendChild(strong);
      if (body) {
        const sub = document.createElement('div');
        sub.textContent = body;
        sub.style.fontWeight = '400';
        sub.style.color = '#ffedd5';
        el.appendChild(sub);
      }
      wrap.appendChild(el);
      while (wrap.children.length > 3) wrap.removeChild(wrap.firstChild);
      setTimeout(function () { try { el.remove(); } catch (_) {} }, ms || 3200);
    } catch (_) {}
  }

  var ACHIEVEMENTS = [
    { id: 'hit-1', name: 'First Blood', desc: 'Land your first beam hit on the dragon.' },
    { id: 'orb-1', name: 'Power Up', desc: 'Collect a power orb.' },
    { id: 'orb-10', name: 'Charged', desc: 'Collect 10 orbs across runs.' },
    { id: 'triple-1', name: 'Triple Threat', desc: 'Activate the triple beam.' },
    { id: 'mega-1', name: 'Mega Surge', desc: 'Land a mega surge (-20 boss HP).' },
    { id: 'tier-2', name: 'Hydra Hunter', desc: 'Reach tier 2.' },
    { id: 'tier-3', name: 'Emperor Slayer', desc: 'Reach tier 3.' },
    { id: 'win-1', name: 'Dragon Slayer', desc: 'Win a boss battle.' },
    { id: 'win-3', name: 'Revenue Legend', desc: 'Win 3 boss battles across runs.' },
    { id: 'dodge-3', name: 'Fireproof', desc: 'Survive 3 flame breaths without a scratch.' },
    { id: 'revive-1', name: 'Hoard Blessing', desc: 'Revive with the once-per-fight second wind.' },
    { id: 'flawless-1', name: 'Untouched', desc: 'Win a battle without taking a hit.' },
    { id: 'score-10k', name: 'Profit', desc: 'Score 10,000 in one fight.' },
    { id: 'score-25k', name: 'Unicorn', desc: 'Score 25,000 in one fight.' },
    { id: 'runs-5', name: 'Challenger', desc: 'Start 5 fights.' },
    { id: 'runs-25', name: 'Arena Veteran', desc: 'Start 25 fights.' },
    { id: 'challenge-1', name: 'Daily Raid', desc: 'Win a battle in Daily Challenge mode.' }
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
    if (s >= 25000) unlock('score-25k');
    if (stats.orbs >= 10) unlock('orb-10');
    if (stats.wins >= 3) unlock('win-3');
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
      const seq = kind === 'win' ? [523, 659, 784, 1047, 1319] : kind === 'revive' ? [330, 440, 554, 880] : [440, 660];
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
      const feed = $('dragon-feed');
      const text = feed ? (feed.textContent || '') : '';
      if (text !== run.lastFeed) {
        run.lastFeed = text;
        if (/TRIPLE BEAM/i.test(text)) { run.triples++; stats.triples++; unlock('triple-1'); }
        else if (/SHIELD RESTORED/i.test(text)) { run.orbs++; stats.orbs++; unlock('orb-1'); }
        else if (/MEGA SURGE/i.test(text)) { run.megas++; stats.megas++; run.orbs++; stats.orbs++; unlock('mega-1'); unlock('orb-1'); }
        else if (/INCOMING FLAME BREATH/i.test(text)) { toast('🔥 Flame breath incoming!', 'Watch the yellow column — keep moving.'); }
        checkTotals(s.score);
        saveStats();
        refreshPanel();
      }
      // Breath dodge: firing phase ended with no new player damage since it began.
      if (s.phase === 'firing') run.breathWasFiring = true;
      if (run.breathWasFiring && s.phase === 'idle') {
        run.breathWasFiring = false;
        run.breathDodges++; stats.breathDodges++;
        if (stats.breathDodges >= 3) unlock('dodge-3');
        saveStats();
      }
      // Challenge score engine: multiply every gain.
      if (challenge.active && challenge.mult !== 1 && s.score > run.lastScore) {
        try {
          const delta = s.score - run.lastScore;
          if (delta > 0 && typeof score !== 'undefined') {
            score += Math.round(delta * (challenge.mult - 1));
            if (typeof updateHUD === 'function') updateHUD();
          }
        } catch (_) {}
      }
      if (s.score > 0 && run.lastScore === 0) unlock('hit-1');
      run.lastScore = Math.max(run.lastScore, read().score);
      if (s.score > stats.bestScore) { stats.bestScore = s.score; saveStats(); }
      if (s.tier > 1) unlock('tier-2');
      if (s.tier > 2) unlock('tier-3');
      if (s.tier > stats.bestTier) { stats.bestTier = s.tier; saveStats(); }
    } catch (_) {}
  }

  function dailyInfo() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const day = Math.floor((now - start) / 86400000);
    const modes = [
      { key: 'bounty', label: 'Bounty: all score gains x1.5', mult: 1.5 },
      { key: 'glass', label: 'Glass Cannon: gains x2.0, no revive', mult: 2.0, noRevive: true },
      { key: 'grind', label: 'Grind: gains x1.25, revive allowed', mult: 1.25 },
      { key: 'whale', label: 'Whale Hunt: gains x1.4', mult: 1.4 }
    ];
    return { day: day, mode: modes[day % modes.length] };
  }

  var panel = null; var orbBtn = null; var chalBtn = null; var chalLabel = null; var bossLabel = null; var helpBtn = null;
  function orbReport() {
    try {
      if (typeof powerOrbs === 'undefined' || !powerOrbs.length) return 'no orbs on field';
      const zones = powerOrbs.map(function (o) {
        const x = o.mesh.position.x;
        return x < -1.5 ? 'left' : x > 1.5 ? 'right' : 'center';
      });
      return powerOrbs.length + ' orb(s): ' + zones.join(', ');
    } catch (_) { return 'radar offline'; }
  }
  function buildPanel() {
    if (panel) return;
    try {
      const slot = $('drawer-tools-slot');
      panel = document.createElement('div');
      if (slot) {
        Object.assign(panel.style, { display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'stretch' });
      } else {
        Object.assign(panel.style, {
          position: 'absolute', right: '12px', top: '12px', zIndex: '30',
          display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'stretch'
        });
      }
      function mkBtn(text, title, fn) {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = text; b.title = title;
        if (slot) {
          b.className = 'rd-drawer-btn';
        } else {
          Object.assign(b.style, {
            minHeight: '36px', padding: '6px 10px', border: '1px solid #f97316',
            borderRadius: '8px', color: '#fff7ed', background: 'rgba(2,6,23,0.85)',
            font: '600 12px system-ui', cursor: 'pointer'
          });
        }
        b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
        panel.appendChild(b);
        return b;
      }
      orbBtn = mkBtn('🔮 Orb radar', 'Report power-orb positions', function () {
        if (typeof window.__rdCloseToolsDrawer === 'function') window.__rdCloseToolsDrawer();
        toast('🔮 Orb radar', orbReport());
      });
      chalBtn = mkBtn('🎯 Daily: off', 'Toggle the seeded daily challenge modifier', function () {
        challenge.active = !challenge.active;
        if (challenge.active) {
          const info = dailyInfo();
          challenge.label = info.mode.label;
          challenge.mult = info.mode.mult || 1;
          challenge.noRevive = !!info.mode.noRevive;
          toast('🎯 Daily Challenge ON', info.mode.label);
        } else {
          challenge.label = ''; challenge.mult = 1; challenge.noRevive = false;
          toast('🎯 Daily Challenge OFF', 'Standard duel rules restored.');
        }
        refreshPanel();
      });
      helpBtn = mkBtn('❓ Field Guide', 'Open the quick field guide overlay', function () {
        if (typeof window.__rdCloseToolsDrawer === 'function') window.__rdCloseToolsDrawer();
        toggleGuide(true);
      });
      if (!slot) {
        bossLabel = document.createElement('div');
        bossLabel.style.cssText = 'color:#fdba74;font:600 11px system-ui;text-align:right';
        panel.appendChild(bossLabel);
      }
      chalLabel = document.createElement('div');
      chalLabel.className = slot ? 'rd-drawer-note' : '';
      if (!slot) chalLabel.style.cssText = 'color:#fdba74;font:600 11px system-ui;text-align:right';
      panel.appendChild(chalLabel);
      const host = slot || ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
      host.appendChild(panel);
      refreshPanel();
      setInterval(function () { try { refreshPanel(); } catch (_) {} }, 1000);
    } catch (_) {}
  }
  function refreshPanel() {
    try {
      const s = read();
      const hpPct = s.maxHp > 0 ? Math.round((100 * s.hp) / s.maxHp) : 0;
      let breath = 'idle';
      if (s.phase === 'firing') breath = '🔥 FIRING — move!';
      else if (s.phase === 'telegraph') breath = '⚠ breath in ' + Math.max(0, s.breathIn).toFixed(1) + 's';
      if (bossLabel) bossLabel.textContent = '🐉 Boss ' + hpPct + '% · 💗 x' + Math.max(0, s.hearts) + ' · ' + breath;
      if (chalBtn) chalBtn.textContent = challenge.active ? '🎯 Daily: ON' : ('🎯 Daily: ' + dailyInfo().mode.key);
      if (chalLabel) chalLabel.textContent = challenge.active ? challenge.label : dailyInfo().mode.label;
      const badge = $('hud-status-badge');
      if (badge) {
        if (s.phase === 'firing') {
          badge.textContent = '🔥 BREATH — MOVE!';
          badge.classList.remove('hidden');
          badge.classList.add('is-danger');
        } else if (s.phase === 'telegraph') {
          badge.textContent = '⚠ Breath ' + Math.max(0, s.breathIn).toFixed(1) + 's';
          badge.classList.remove('hidden');
          badge.classList.add('is-danger');
        } else if (challenge.active) {
          badge.textContent = '🎯 Daily x' + challenge.mult;
          badge.classList.remove('hidden', 'is-danger');
        } else {
          badge.classList.add('hidden');
          badge.classList.remove('is-danger');
        }
      }
    } catch (_) {}
  }

  var guideEl = null;
  var GUIDE_HTML = [
    '<b>1 · Move & shoot</b> — drag the stick or A/D to strafe, hold Fire to shoot. Form toggles Tight/Wide formation.',
    '<b>2 · Zones</b> — the run moves from open Crater Exterior & Ash Ridge into enclosed Magma Tubes and the Heart Chamber.',
    '<b>3 · Lava hazards</b> — pools, lane seams, and yellow-telegraphed rising surges burn on contact. Strafe clear.',
    '<b>4 · Orbs & breath</b> — Triple/Shield/Mega orbs; yellow floor lanes telegraph Flame Breath.',
    '<b>5 · Second wind</b> — once per fight (tier 2+), fatal damage revives you at 1 heart. P pauses, H opens this guide.'
  ];
  function toggleGuide(show) {
    try {
      if (!guideEl) {
        guideEl = document.createElement('div');
        guideEl.setAttribute('role', 'dialog');
        guideEl.setAttribute('aria-label', 'Field guide');
        Object.assign(guideEl.style, {
          position: 'absolute', inset: '0', zIndex: '1100', display: 'none',
          alignItems: 'center', justifyContent: 'center', background: 'rgba(2,6,23,0.78)'
        });
        const card = document.createElement('div');
        Object.assign(card.style, {
          background: '#431407', border: '1px solid #f97316', borderRadius: '12px',
          color: '#fff7ed', padding: '18px 20px', maxWidth: 'min(440px, 88%)', font: '400 13px/1.65 system-ui'
        });
        const h = document.createElement('div');
        h.textContent = '❓ Field Guide — Dragon Duel Protocol';
        h.style.cssText = 'font-weight:700;margin-bottom:8px;color:#fdba74';
        card.appendChild(h);
        GUIDE_HTML.forEach(function (line) {
          const p = document.createElement('div');
          p.innerHTML = line; // static strings owned by this module
          card.appendChild(p);
        });
        const close = document.createElement('button');
        close.type = 'button'; close.textContent = 'Close (H)';
        close.style.cssText = 'margin-top:12px;min-height:38px;padding:6px 14px;border-radius:8px;border:1px solid #f97316;background:#9a3412;color:#fff7ed;cursor:pointer;font:600 13px system-ui';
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
      const isTouch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      const isShortLandscape = window.innerHeight <= 440;
      const bar = document.createElement('div');
      Object.assign(bar.style, {
        position: 'absolute',
        left: '50%',
        bottom: isShortLandscape ? '10px' : (isTouch ? '148px' : '58px'),
        transform: 'translateX(-50%)',
        zIndex: '31',
        background: 'rgba(2,6,23,0.92)',
        border: '1px solid #f97316',
        borderRadius: '10px',
        color: '#fff7ed',
        padding: isShortLandscape ? '6px 10px' : '10px 14px',
        font: '400 12px/1.4 system-ui',
        maxWidth: isShortLandscape ? 'min(420px, calc(100% - 260px))' : 'min(480px, 90%)',
        textAlign: 'center'
      });
      bar.textContent = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
        ? '👋 New slayer? Drag the stick, hold Fire, tap Form, grab orbs, and dodge yellow breath lanes.'
        : '👋 New slayer? Move with A/D, hold Space, toggle Form, grab orbs, and dodge yellow breath lanes.';
      const ok = document.createElement('button');
      ok.type = 'button'; ok.textContent = 'Got it';
      ok.style.cssText = 'margin-left:10px;min-height:32px;padding:4px 12px;border-radius:8px;border:1px solid #f97316;background:#9a3412;color:#fff7ed;cursor:pointer;font:600 12px system-ui';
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
      window.__rdReducedMotion = !!settings.reducedMotion;
      const canvas = $('TEMPLATE-4weird-gameCanvas');
      if (canvas) canvas.style.filter = settings.highContrast ? 'contrast(1.25) saturate(1.3)' : '';
    } catch (_) {}
  }
  function buildSettings() {
    try {
      const slot = $('drawer-settings-slot');
      const bar = slot || document.createElement('div');
      if (!slot) {
        Object.assign(bar.style, { position: 'absolute', left: '12px', bottom: '12px', zIndex: '30', display: 'flex', gap: '6px' });
      }
      function tgl(label, get, set) {
        const b = document.createElement('button');
        b.type = 'button';
        if (slot) {
          b.className = 'rd-drawer-btn rd-drawer-btn-setting';
        } else {
          Object.assign(b.style, {
            minHeight: '32px', padding: '4px 10px', borderRadius: '8px',
            border: '1px solid #64748b', background: 'rgba(2,6,23,0.85)',
            color: '#e2e8f0', font: '600 11px system-ui', cursor: 'pointer'
          });
        }
        function paint() { b.textContent = (get() ? '✓ ' : '') + label; }
        b.addEventListener('click', function (e) { e.stopPropagation(); set(!get()); saveSettings(); applySettings(); paint(); });
        paint();
        bar.appendChild(b);
        return b;
      }
      tgl('Reduce motion', function () { return settings.reducedMotion; }, function (v) { settings.reducedMotion = v; });
      tgl('High contrast', function () { return settings.highContrast; }, function (v) { settings.highContrast = v; });
      if (!slot) {
        const host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
        host.appendChild(bar);
      }
      applySettings();
    } catch (_) {}
  }

  var summaryEl = null;
  function showSummary(won) {
    try {
      const over = $('TEMPLATE-4weird-game-over-screen');
      if (!over) return;
      if (!summaryEl) {
        summaryEl = document.createElement('div');
        summaryEl.style.cssText = 'margin:10px auto 0;max-width:420px;color:#ffedd5;font:400 12px/1.6 system-ui;text-align:center';
        over.appendChild(summaryEl);
      }
      const gains = ACHIEVEMENTS.filter(function (a) { return unlocked[a.id]; }).length;
      summaryEl.textContent = (won ? 'Victory report' : 'Defeat report') + ' — tier ' + run.lastTier +
        ' · orbs: ' + run.orbs + ' · triples: ' + run.triples + ' · hits taken: ' + run.hitsTaken +
        ' · breath dodges: ' + run.breathDodges +
        ' · achievements: ' + gains + '/' + ACHIEVEMENTS.length +
        ' · lifetime wins: ' + stats.wins + ' (best tier ' + stats.bestTier + ')';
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

  hook('damagePlayer', function (orig, msg) {
    const result = orig(msg);
    try {
      run.hitsTaken++; stats.hitsTaken++;
      saveStats();
      refreshPanel();
    } catch (_) {}
    return result;
  });

  hook('resetRun', function (orig, newTier, keepScore) {
    const result = orig(newTier, keepScore);
    run = { lastFeed: '', lastScore: 0, revived: false, breathWasFiring: false,
      orbs: 0, triples: 0, megas: 0, hitsTaken: 0, breathDodges: 0 };
    stats.runs++;
    saveStats();
    checkTotals(read().score);
    challenge.label = ''; challenge.mult = 1; challenge.active = false;
    refreshPanel();
    return result;
  });

  // Second wind: once per fight (tier 2+), survive fatal damage at 1 heart.
  hook('endBattle', function (orig, won) {
    if (!won && !run.revived && !(challenge.active && challenge.noRevive) && read().tier >= 2 && typeof hearts !== 'undefined') {
      try {
        run.revived = true;
        stats.revives++;
        saveStats();
        hearts = 1;
        invulnTimer = 2.5;
        dragonHP = Math.min(dragonMaxHP, dragonHP + 25);
        if (typeof fireballs !== 'undefined') {
          for (let i = fireballs.length - 1; i >= 0; i--) {
            try { scene.remove(fireballs[i].mesh); } catch (_) {}
          }
          fireballs.length = 0;
        }
        feedEl.textContent = 'HOARD BLESSING! Revived at 1 heart — finish it!';
        if (typeof updateHUD === 'function') updateHUD();
      } catch (_) {}
      unlock('revive-1');
      jingle('revive');
      toast('💚 HOARD BLESSING!', 'Death refused: 1 heart, cleared skies, 2.5s of grace.');
      refreshPanel();
      return; // swallow the defeat
    }
    run.lastTier = read().tier;
    const result = orig(won);
    try {
      const s = read();
      if (won) {
        stats.wins++;
        jingle('win');
        if (run.hitsTaken <= 0) unlock('flawless-1');
        if (challenge.active) { unlock('challenge-1'); stats.challengesWon++; }
        saveStats();
      }
      if (s.score > stats.bestScore) stats.bestScore = s.score;
      if (s.tier > stats.bestTier) stats.bestTier = s.tier;
      saveStats();
      checkTotals(s.score);
      showSummary(!!won);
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
