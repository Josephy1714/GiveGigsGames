// The MADI AI Universe - DLC Systems Module (v1)
// Additive systems: EMP overcharge meter, packet-streak bonus, warp log,
// threat forecast panel, achievements, run stats, daily challenge, tutorial,
// field guide, settings, run report and a hidden-tab render pause.
// Loads AFTER game.js; wraps globals only.
(function () {
  'use strict';
  if (window.__madiUniverseDLC) return;
  window.__madiUniverseDLC = { version: 1 };
  try {
    if (typeof window.damageGlitch !== 'function' || typeof window.resetRun !== 'function') return;
  } catch (_) { return; }

  function $(id) { try { return document.getElementById(id); } catch (_) { return null; } }
  function read() {
    try {
      return {
        wave: (typeof wave !== 'undefined') ? wave : 1,
        score: (typeof score !== 'undefined') ? score : 0,
        combo: (typeof combo !== 'undefined') ? combo : 1,
        integrity: (typeof integrity !== 'undefined') ? integrity : 100,
        progress: (typeof waveProgress !== 'undefined') ? waveProgress : 0,
        target: (typeof waveTarget !== 'undefined') ? waveTarget : 8,
        empCd: (typeof empCooldown !== 'undefined') ? empCooldown : 0,
        active: (typeof gameActive !== 'undefined') ? gameActive : false,
        explore: (typeof exploreMode !== 'undefined') ? exploreMode : false
      };
    } catch (_) { return { wave: 1, score: 0, combo: 1, integrity: 100, progress: 0, target: 8, empCd: 0, active: false, explore: false }; }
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

  var STATS_KEY = 'madiu-dlc-stats-v1';
  var ACH_KEY = 'madiu-dlc-achievements-v1';
  var TUT_KEY = 'madiu-dlc-tutorial-v1';
  var SET_KEY = 'madiu-dlc-settings-v1';

  var stats = Object.assign(
    { runs: 0, kills: 0, elites: 0, packets: 0, emps: 0, empKills: 0, warps: 0,
      bestWave: 1, bestScore: 0, overcharges: 0, challengesWon: 0 },
    storeGet(STATS_KEY, {})
  );
  var unlocked = storeGet(ACH_KEY, {});
  var settings = Object.assign({ reducedMotion: false, highContrast: false }, storeGet(SET_KEY, {}));
  function saveStats() { storeSet(STATS_KEY, stats); }
  function saveAch() { storeSet(ACH_KEY, unlocked); }
  function saveSettings() { storeSet(SET_KEY, settings); }

  var run = { kills: 0, elites: 0, packets: 0, packetChain: 0, emps: 0, warps: [],
    overcharge: 0, empWindowUntil: 0, empWindowKills: 0 };
  var challenge = { active: false, label: '', mult: 1, fastEmp: false };
  var OVERCHARGE_NEED = 6;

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
    { id: 'kill-1', name: 'First Contact', desc: 'Destroy your first glitch drone.' },
    { id: 'kill-25', name: 'Firewall', desc: 'Destroy 25 drones across runs.' },
    { id: 'kill-100', name: 'Botnet Buster', desc: 'Destroy 100 drones across runs.' },
    { id: 'elite-1', name: 'Big Game', desc: 'Destroy an elite drone.' },
    { id: 'elite-10', name: 'Apex Predator', desc: 'Destroy 10 elites across runs.' },
    { id: 'packet-1', name: 'Courier', desc: 'Collect a data packet.' },
    { id: 'packet-chain-3', name: 'Supply Line', desc: 'Collect 3 packets in a row.' },
    { id: 'emp-1', name: 'Discharge', desc: 'Fire an EMP pulse.' },
    { id: 'emp-triple', name: 'Chain Lightning', desc: 'Hit 3+ drones with one EMP.' },
    { id: 'overcharge-1', name: 'Overcharge', desc: 'Fill the EMP overcharge meter.' },
    { id: 'wave-3', name: 'Constellation', desc: 'Reach wave 3.' },
    { id: 'wave-5', name: 'Galaxy', desc: 'Reach wave 5.' },
    { id: 'wave-8', name: 'Universe', desc: 'Reach wave 8.' },
    { id: 'warp-1', name: 'Tourist', desc: 'Warp to another game from explore mode.' },
    { id: 'score-10k', name: 'Uplink Baron', desc: 'Score 10,000 in one run.' },
    { id: 'runs-5', name: 'Operator', desc: 'Start 5 defenses.' },
    { id: 'runs-25', name: 'Admiral', desc: 'Start 25 defenses.' },
    { id: 'challenge-1', name: 'Daily Orbit', desc: 'Clear a wave in Daily Challenge mode.' }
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
    if (stats.kills >= 25) unlock('kill-25');
    if (stats.kills >= 100) unlock('kill-100');
    if (stats.elites >= 10) unlock('elite-10');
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
      const seq = kind === 'overcharge' ? [440, 554, 659, 880, 1175] : kind === 'wave' ? [494, 587, 740] : [523, 784];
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

  function hook(name, fn) {
    try {
      const orig = window[name];
      if (typeof orig !== 'function') return;
      window[name] = function () {
        return fn.apply(null, [orig].concat([].slice.call(arguments)));
      };
    } catch (_) {}
  }

  hook('damageGlitch', function (orig, idx, originPos) {
    let victimElite = false; let victimHp = 0;
    try { const e = enemies[idx]; victimElite = !!(e && e.elite); victimHp = e ? e.hp : 0; } catch (_) {}
    const before = read().score;
    const result = orig(idx, originPos);
    try {
      if (victimHp <= 1) { // destroyed (each hit deals 1)
        run.kills++; stats.kills++;
        unlock('kill-1');
        if (victimElite) { run.elites++; stats.elites++; unlock('elite-1'); }
        if (Date.now() < run.empWindowUntil) {
          run.empWindowKills++;
          run.overcharge++;
          stats.empKills++;
          if (run.empWindowKills === 3) unlock('emp-triple');
          if (run.overcharge >= OVERCHARGE_NEED) {
            run.overcharge = 0;
            stats.overcharges++;
            try {
              integrity = Math.min(100, integrity + 15);
              score += 500;
              saveBest(score, wave);
              if (typeof updateHUD === 'function') updateHUD();
            } catch (_) {}
            unlock('overcharge-1');
            jingle('overcharge');
            toast('⚡ OVERCHARGE!', '+15% integrity and +500 for the EMP slaughter.');
          }
        }
        if (challenge.active && challenge.mult !== 1) {
          const after = read().score;
          const delta = after - before;
          if (delta > 0) {
            try {
              score += Math.round(delta * (challenge.mult - 1));
              saveBest(score, wave);
              if (typeof updateHUD === 'function') updateHUD();
            } catch (_) {}
          }
        }
        checkTotals(read().score);
        saveStats();
        refreshPanel();
      }
    } catch (_) {}
    return result;
  });

  hook('collectPacket', function (orig, idx) {
    const before = read().score;
    const result = orig(idx);
    try {
      run.packets++; stats.packets++;
      run.packetChain++;
      unlock('packet-1');
      if (run.packetChain >= 3) {
        unlock('packet-chain-3');
        try {
          score += 250;
          saveBest(score, wave);
          if (typeof updateHUD === 'function') updateHUD();
        } catch (_) {}
        toast('📦 Supply line!', '3 packets in a row: +250 bonded bonus.');
      }
      if (challenge.active && challenge.mult !== 1) {
        const after = read().score;
        const delta = after - before;
        if (delta > 0) {
          try {
            score += Math.round(delta * (challenge.mult - 1));
            saveBest(score, wave);
            if (typeof updateHUD === 'function') updateHUD();
          } catch (_) {}
        }
      }
      checkTotals(read().score);
      saveStats();
      refreshPanel();
    } catch (_) {}
    return result;
  });

  hook('fireEmpPulse', function (orig) {
    const result = orig();
    try {
      run.emps++; stats.emps++;
      run.empWindowUntil = Date.now() + 600;
      run.empWindowKills = 0;
      unlock('emp-1');
      if (challenge.active && challenge.fastEmp) {
        try { empCooldown = Math.min(empCooldown, 1.3); } catch (_) {}
      }
      saveStats();
      refreshPanel();
    } catch (_) {}
    return result;
  });

  hook('openWarpTarget', function (orig, slug) {
    try {
      run.warps.push(String(slug));
      stats.warps++;
      saveStats();
      unlock('warp-1');
      toast('🌀 Warp logged', 'Enjoy ' + slug + '! ' + stats.warps + ' warps logged.');
    } catch (_) {}
    return orig(slug);
  });

  function poll() {
    try {
      if (!read().active) return;
      const s = read();
      if (s.combo <= 1) run.packetChain = 0; // combo lapsed: streak over
      if (s.wave >= 3) unlock('wave-3');
      if (s.wave >= 5) unlock('wave-5');
      if (s.wave >= 8) unlock('wave-8');
      if (s.wave > stats.bestWave) { stats.bestWave = s.wave; saveStats(); }
      if (s.score > stats.bestScore) { stats.bestScore = s.score; saveStats(); }
      checkTotals(s.score);
    } catch (_) {}
  }

  function dailyInfo() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const day = Math.floor((now - start) / 86400000);
    const modes = [
      { key: 'overclock', label: 'Overclock: EMP recharges 2x, kills x1.3', mult: 1.3, fastEmp: true },
      { key: 'bounty', label: 'Bounty: all scores x1.5, standard EMP', mult: 1.5, fastEmp: false },
      { key: 'siege', label: 'Siege: kills x1.4, no overcharge bonus', mult: 1.4, fastEmp: false },
      { key: 'surplus', label: 'Surplus: packets +integrity already, kills x1.2', mult: 1.2, fastEmp: false }
    ];
    return { day: day, mode: modes[day % modes.length] };
  }

  var panel = null; var empBtn = null; var chalBtn = null; var chalLabel = null; var odLabel = null; var waveLabel = null; var helpBtn = null;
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
      empBtn = mkBtn('⚡ EMP', 'Discharge EMP pulse (2.6s cooldown)', function () {
        try { if (typeof fireEmpPulse === 'function') fireEmpPulse(); } catch (_) {}
      });
      chalBtn = mkBtn('🎯 Daily: off', 'Toggle the seeded daily challenge modifier', function () {
        challenge.active = !challenge.active;
        if (challenge.active) {
          const info = dailyInfo();
          challenge.label = info.mode.label;
          challenge.mult = info.mode.mult || 1;
          challenge.fastEmp = !!info.mode.fastEmp;
          toast('🎯 Daily Challenge ON', info.mode.label);
        } else {
          challenge.label = ''; challenge.mult = 1; challenge.fastEmp = false;
          toast('🎯 Daily Challenge OFF', 'Standard defense rules restored.');
        }
        refreshPanel();
      });
      helpBtn = mkBtn('❓ Field Guide', 'Open the quick field guide overlay', function () { toggleGuide(true); });
      waveLabel = document.createElement('div');
      waveLabel.style.cssText = 'color:#67e8f9;font:600 11px system-ui;text-align:right';
      panel.appendChild(waveLabel);
      odLabel = document.createElement('div');
      odLabel.style.cssText = 'color:#67e8f9;font:600 11px system-ui;text-align:right';
      panel.appendChild(odLabel);
      chalLabel = document.createElement('div');
      chalLabel.style.cssText = 'color:#67e8f9;font:600 11px system-ui;text-align:right';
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
      let elites = 0;
      try {
        if (typeof enemies !== 'undefined') elites = enemies.filter(function (e) { return e.elite; }).length;
      } catch (_) {}
      if (waveLabel) waveLabel.textContent = '🌊 Wave ' + s.wave + ' ' + s.progress + '/' + s.target + ' · 👾 elites: ' + elites + ' · 🛡 ' + Math.round(s.integrity) + '%';
      if (odLabel) odLabel.textContent = '⚡ Overcharge ' + Math.min(run.overcharge, OVERCHARGE_NEED) + '/' + OVERCHARGE_NEED + ' · 📦 chain x' + Math.max(1, run.packetChain);
      if (empBtn) empBtn.textContent = s.empCd > 0 ? ('⚡ EMP (' + s.empCd.toFixed(1) + 's)') : '⚡ EMP ready';
      if (chalBtn) chalBtn.textContent = challenge.active ? '🎯 Daily: ON' : ('🎯 Daily: ' + dailyInfo().mode.key);
      if (chalLabel) chalLabel.textContent = challenge.active ? challenge.label : dailyInfo().mode.label;
    } catch (_) {}
  }

  var guideEl = null;
  var GUIDE_HTML = [
    '<b>1 · Shoot</b> — click glitch drones (or steer the probe with WASD and press Space). Gold elites take more hits but pay more.',
    '<b>2 · EMP</b> — E (or the panel button) zaps everything near the probe. 6 EMP kills fill OVERCHARGE: +15% integrity, +500.',
    '<b>3 · Packets</b> — fly through gold packets: +score, +integrity, +combo. 3 in a row pays +250.',
    '<b>4 · Waves</b> — clear the quota to advance; each wave restores +15% integrity. Combo decays — keep killing.',
    '<b>5 · Explore</b> — explore mode warps to sister games. P pauses, H opens this guide.'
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
        h.textContent = '❓ Field Guide — Universe Defense Protocol';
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
      bar.textContent = '👋 New operator? Click drones to zap them, grab gold packets, and pulse EMP when surrounded. Elites pay 220 x combo.';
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
      summaryEl.textContent = 'Defense report — kills: ' + run.kills + ' (elites ' + run.elites + ')' +
        ' · packets: ' + run.packets + ' · EMPs: ' + run.emps + ' · warps: ' + run.warps.length +
        ' · achievements: ' + gains + '/' + ACHIEVEMENTS.length +
        ' · lifetime best: ' + stats.bestScore + ' (wave ' + stats.bestWave + ')';
    } catch (_) {}
  }

  hook('resetRun', function (orig) {
    const result = orig();
    run = { kills: 0, elites: 0, packets: 0, packetChain: 0, emps: 0, warps: [],
      overcharge: 0, empWindowUntil: 0, empWindowKills: 0 };
    stats.runs++;
    saveStats();
    checkTotals(read().score);
    challenge.label = ''; challenge.mult = 1; challenge.fastEmp = false; challenge.active = false;
    refreshPanel();
    return result;
  });

  hook('endGame', function (orig) {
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
        if (e.code === 'KeyE') { try { if (typeof fireEmpPulse === 'function') fireEmpPulse(); } catch (_) {} }
      } catch (_) {}
    });
    buildPanel();
    buildSettings();
    maybeTutorial();
    installRenderPause();
    setInterval(poll, 500);
    refreshPanel();
  } catch (_) {}
})();
