// The Cave of Bottlenecks - DLC Systems Module (v2)
// Additive systems: second-wind revive, melt-streak bounty, unified options drawer,
// status-driven event log, achievements, run stats, daily challenge,
// tutorial, field guide, settings, run report and a hidden-tab render pause.
// Loads AFTER game.js; wraps globals only.
(function () {
  'use strict';
  if (window.__caveBottlenecksDLC) return;
  window.__caveBottlenecksDLC = { version: 2 };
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
  var autoPaused = false;
  var tutShown = false;

  var toastWrap = null;
  function ensureToasts() {
    if (toastWrap) return toastWrap;
    toastWrap = document.createElement('div');
    toastWrap.className = 'cave-toasts';
    toastWrap.setAttribute('aria-live', 'polite');
    const host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
    host.appendChild(toastWrap);
    return toastWrap;
  }
  function toast(title, body, ms) {
    try {
      const wrap = ensureToasts();
      const el = document.createElement('div');
      el.className = 'cave-toast';
      const strong = document.createElement('div');
      strong.className = 'cave-toast-title';
      strong.textContent = title;
      el.appendChild(strong);
      if (body) {
        const sub = document.createElement('div');
        sub.className = 'cave-toast-body';
        sub.textContent = body;
        el.appendChild(sub);
      }
      wrap.appendChild(el);
      while (wrap.children.length > 2) wrap.removeChild(wrap.firstChild);
      setTimeout(function () { try { el.remove(); } catch (_) {} }, ms || 2800);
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
  function checkWaveMilestones(wv) {
    if (wv >= 3) unlock('wave-3');
    if (wv >= 5) unlock('wave-5');
    if (wv >= 8) unlock('wave-8');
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
        if (/OVERDRIVE READY/i.test(status)) {
          try { if (typeof playSfx === 'function') playSfx('wave'); } catch (_) {}
          refreshUI();
        } else if (/Careful! Avoid melting/i.test(status)) {
          run.cleanChain = 0; // friendly fire breaks the clean chain
        } else if (/Crystal absorbed/i.test(status)) {
          run.crystals++; stats.crystals++;
          unlock('crystal-1');
          saveStats();
        } else if (/breached floor/i.test(status)) {
          run.breaches++; stats.breaches++;
          run.cleanChain = 0;
          saveStats();
          refreshUI();
        } else if (/Wave \d+ Cleared/i.test(status)) {
          jingle('wave');
          if (run.breaches <= 0) unlock('flawless-1');
          if (challenge.active) { unlock('challenge-1'); stats.challengesWon++; saveStats(); }
          checkWaveMilestones(s.wave);
          run.breaches = 0;
          refreshUI();
        }
      }
      if (s.wave > run.lastWave) {
        checkWaveMilestones(s.wave);
        run.lastWave = s.wave;
        refreshUI();
      }
      // Melt detection: hostile melts raise score+combo+cleared without shield loss.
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
        refreshUI();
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

  var drawerEl = null;
  var startDailyChip = null;
  var drawerDailyBtn = null;
  var drawerDailyNote = null;
  var drawerStatsEl = null;
  var guideEl = null;

  function pauseForModal() {
    if (read().active && typeof pauseGame === 'function') {
      autoPaused = true;
      pauseGame();
    }
  }
  function resumeFromModal() {
    const drawerOpen = drawerEl && drawerEl.classList.contains('open');
    const guideOpen = guideEl && guideEl.classList.contains('open');
    if (drawerOpen || guideOpen) return;
    if (autoPaused) {
      autoPaused = false;
      if (typeof resumeGame === 'function') resumeGame();
    }
  }

  function toggleDaily() {
    const inRun = read().active || autoPaused;
    challenge.active = !challenge.active;
    const info = dailyInfo();
    if (challenge.active) {
      challenge.label = info.mode.label;
      challenge.bountyMult = info.mode.mult || 1;
    } else {
      challenge.label = '';
      challenge.bountyMult = 1;
    }
    if (inRun) {
      autoPaused = false;
      toggleDrawer(false, true);
      if (typeof window.resetGame === 'function') window.resetGame();
      toast(
        challenge.active ? '🎯 Daily Challenge ON' : '🎯 Daily Challenge OFF',
        challenge.active ? ('Fresh descent: ' + info.mode.label) : 'Standard cavern rules restored.'
      );
    } else {
      toast(
        challenge.active ? '🎯 Daily Challenge Armed' : '🎯 Standard Rules Armed',
        challenge.active ? info.mode.label : 'Standard 3 shields & normal pay.'
      );
    }
    refreshUI();
  }

  function applySettings() {
    try {
      const canvas = $('TEMPLATE-4weird-gameCanvas');
      if (canvas) canvas.style.filter = settings.highContrast ? 'contrast(1.25) saturate(1.3)' : '';
    } catch (_) {}
  }

  function buildStartChips() {
    const host = $('start-secondary-actions');
    if (!host || startDailyChip) return;
    startDailyChip = document.createElement('button');
    startDailyChip.type = 'button';
    startDailyChip.className = 'cave-chip-btn';
    startDailyChip.addEventListener('click', function (e) { e.stopPropagation(); toggleDaily(); });
    host.appendChild(startDailyChip);

    const guideChip = document.createElement('button');
    guideChip.type = 'button';
    guideChip.className = 'cave-chip-btn';
    guideChip.textContent = '❓ Field Guide';
    guideChip.addEventListener('click', function (e) { e.stopPropagation(); toggleGuide(true); });
    host.appendChild(guideChip);
  }

  function buildDrawer() {
    if (drawerEl) return;
    const host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;

    const actions = $('cave-top-actions');
    if (actions && !$('cave-menu-btn')) {
      const menuBtn = document.createElement('button');
      menuBtn.type = 'button';
      menuBtn.id = 'cave-menu-btn';
      menuBtn.className = 'cave-icon-btn';
      menuBtn.textContent = '⚙';
      menuBtn.title = 'Options, Daily Challenge & Field Guide';
      menuBtn.setAttribute('aria-label', 'Open cavern options');
      menuBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        toggleDrawer(!(drawerEl && drawerEl.classList.contains('open')));
      });
      const pauseBtn = $('cave-pause-btn');
      if (pauseBtn && pauseBtn.parentElement === actions) actions.insertBefore(menuBtn, pauseBtn);
      else actions.appendChild(menuBtn);
    }

    drawerEl = document.createElement('div');
    drawerEl.id = 'cave-options-drawer';
    drawerEl.className = 'cave-drawer-backdrop';
    drawerEl.setAttribute('role', 'dialog');
    drawerEl.setAttribute('aria-label', 'Cavern options');

    const card = document.createElement('div');
    card.className = 'cave-drawer';

    const head = document.createElement('div');
    head.className = 'cave-drawer-head';
    const title = document.createElement('h3');
    title.textContent = '⚙ Cavern Options';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'cave-icon-btn';
    closeBtn.textContent = '✕';
    closeBtn.setAttribute('aria-label', 'Close options');
    closeBtn.addEventListener('click', function (e) { e.stopPropagation(); toggleDrawer(false); });
    head.appendChild(title);
    head.appendChild(closeBtn);
    card.appendChild(head);

    // Daily Challenge section
    const secDaily = document.createElement('div');
    secDaily.className = 'cave-drawer-section';
    const dailyTitle = document.createElement('div');
    dailyTitle.className = 'cave-drawer-section-title';
    dailyTitle.textContent = 'Daily Challenge';
    const dailyRow = document.createElement('div');
    dailyRow.className = 'cave-drawer-row';
    drawerDailyBtn = document.createElement('button');
    drawerDailyBtn.type = 'button';
    drawerDailyBtn.className = 'cave-drawer-btn';
    drawerDailyBtn.addEventListener('click', function (e) { e.stopPropagation(); toggleDaily(); });
    dailyRow.appendChild(drawerDailyBtn);
    drawerDailyNote = document.createElement('div');
    drawerDailyNote.className = 'cave-drawer-note';
    secDaily.appendChild(dailyTitle);
    secDaily.appendChild(dailyRow);
    secDaily.appendChild(drawerDailyNote);
    card.appendChild(secDaily);

    // Audio section (dlc-music.js mounts into #cave-drawer-audio-slot)
    const secAudio = document.createElement('div');
    secAudio.className = 'cave-drawer-section';
    const audioTitle = document.createElement('div');
    audioTitle.className = 'cave-drawer-section-title';
    audioTitle.textContent = 'Cave Audio & Crystal Bloom';
    const audioSlot = document.createElement('div');
    audioSlot.id = 'cave-drawer-audio-slot';
    audioSlot.className = 'cave-music-slot';
    secAudio.appendChild(audioTitle);
    secAudio.appendChild(audioSlot);
    card.appendChild(secAudio);

    // Accessibility section
    const secAcc = document.createElement('div');
    secAcc.className = 'cave-drawer-section';
    const accTitle = document.createElement('div');
    accTitle.className = 'cave-drawer-section-title';
    accTitle.textContent = 'Display & Accessibility';
    const accRow = document.createElement('div');
    accRow.className = 'cave-drawer-row';
    function mkToggle(label, get, set) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cave-drawer-btn';
      function paint() {
        const on = !!get();
        b.textContent = (on ? '✓ ' : '') + label;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      b.addEventListener('click', function (e) { e.stopPropagation(); set(!get()); saveSettings(); applySettings(); paint(); });
      paint();
      accRow.appendChild(b);
    }
    mkToggle('Reduce motion', function () { return settings.reducedMotion; }, function (v) { settings.reducedMotion = v; });
    mkToggle('High contrast', function () { return settings.highContrast; }, function (v) { settings.highContrast = v; });
    secAcc.appendChild(accTitle);
    secAcc.appendChild(accRow);
    card.appendChild(secAcc);

    // Field Guide section
    const secGuide = document.createElement('div');
    secGuide.className = 'cave-drawer-section';
    const guideBtn = document.createElement('button');
    guideBtn.type = 'button';
    guideBtn.className = 'cave-drawer-btn';
    guideBtn.textContent = '❓ Open Field Guide (H)';
    guideBtn.addEventListener('click', function (e) { e.stopPropagation(); toggleGuide(true); });
    secGuide.appendChild(guideBtn);
    card.appendChild(secGuide);

    // Career Stats section
    const secStats = document.createElement('div');
    secStats.className = 'cave-drawer-section';
    const statsTitle = document.createElement('div');
    statsTitle.className = 'cave-drawer-section-title';
    statsTitle.textContent = 'Career Record';
    drawerStatsEl = document.createElement('div');
    drawerStatsEl.className = 'cave-drawer-stats';
    secStats.appendChild(statsTitle);
    secStats.appendChild(drawerStatsEl);
    card.appendChild(secStats);

    drawerEl.appendChild(card);
    drawerEl.addEventListener('click', function (e) { if (e.target === drawerEl) toggleDrawer(false); });
    host.appendChild(drawerEl);
    applySettings();
  }

  function toggleDrawer(show, skipResume) {
    if (!drawerEl) return;
    if (show) {
      pauseForModal();
      refreshUI();
      drawerEl.classList.add('open');
    } else {
      drawerEl.classList.remove('open');
      if (!skipResume) resumeFromModal();
    }
  }

  function refreshUI() {
    try {
      const info = dailyInfo();
      const dailyBadge = $('cave-daily-badge');
      if (dailyBadge) {
        dailyBadge.classList.toggle('hidden', !challenge.active);
        dailyBadge.title = info.mode.label;
      }
      if (startDailyChip) {
        startDailyChip.textContent = challenge.active
          ? ('🎯 Daily: ON (' + info.mode.key + ')')
          : ('🎯 Daily: ' + info.mode.key);
        startDailyChip.classList.toggle('is-active', challenge.active);
        startDailyChip.title = info.mode.label;
      }
      if (drawerDailyBtn) {
        drawerDailyBtn.textContent = challenge.active ? '🎯 Daily Challenge: ON' : ('🎯 Daily: ' + info.mode.key + ' (OFF)');
        drawerDailyBtn.classList.toggle('is-on', challenge.active);
      }
      if (drawerDailyNote) {
        drawerDailyNote.textContent = info.mode.label + (challenge.active ? ' (active — toggling restarts run)' : '');
      }
      if (drawerStatsEl) {
        const gains = ACHIEVEMENTS.filter(function (a) { return unlocked[a.id]; }).length;
        drawerStatsEl.textContent = 'Achievements: ' + gains + '/' + ACHIEVEMENTS.length +
          ' · Best: ' + stats.bestScore + ' (Wave ' + stats.bestWave + ')' +
          ' · Melts: ' + stats.melts + ' · Crystals: ' + stats.crystals;
      }
    } catch (_) {}
  }

  var GUIDE_HTML = [
    '<b>1 · Aim</b> — tap/drag anywhere or use A/D &amp; Arrows to sweep the searchlight.',
    '<b>2 · Melt</b> — destroy Red Bottlenecks &amp; drifting Purple Spikes before they hit the floor.',
    '<b>3 · Crystals</b> — let green Emerald Crystals reach you for +Overdrive charge and +Shield.',
    '<b>4 · Overdrive</b> — at 100%, tap Overdrive or press Space for the 2.5× Wide-Beam.',
    '<b>5 · Shortcuts</b> — P/Esc pauses, M toggles cave music, H opens this Field Guide.'
  ];
  function toggleGuide(show) {
    try {
      if (!guideEl) {
        guideEl = document.createElement('div');
        guideEl.className = 'cave-guide-backdrop';
        guideEl.setAttribute('role', 'dialog');
        guideEl.setAttribute('aria-label', 'Field guide');
        const card = document.createElement('div');
        card.className = 'cave-guide-card';
        const h = document.createElement('h3');
        h.className = 'cave-guide-title';
        h.textContent = '❓ Field Guide — Cavern Defense';
        card.appendChild(h);
        const list = document.createElement('div');
        list.className = 'cave-guide-list';
        GUIDE_HTML.forEach(function (line) {
          const p = document.createElement('div');
          p.innerHTML = line; // static strings owned by this module
          list.appendChild(p);
        });
        card.appendChild(list);
        const close = document.createElement('button');
        close.type = 'button';
        close.className = 'cave-guide-close';
        close.textContent = 'Close (H)';
        close.addEventListener('click', function (e) { e.stopPropagation(); toggleGuide(false); });
        card.appendChild(close);
        guideEl.appendChild(card);
        guideEl.addEventListener('click', function (e) { if (e.target === guideEl) toggleGuide(false); });
        const host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
        host.appendChild(guideEl);
      }
      if (show) {
        pauseForModal();
        guideEl.classList.add('open');
      } else {
        guideEl.classList.remove('open');
        resumeFromModal();
      }
    } catch (_) {}
  }

  function maybeTutorial() {
    try {
      if (tutShown || storeGet(TUT_KEY, null)) return;
      tutShown = true;
      const bar = document.createElement('div');
      bar.className = 'cave-tutorial-banner';
      const txt = document.createElement('span');
      txt.textContent = '👋 Sweep your beam over red & purple spikes — spare green crystals so they heal you!';
      const ok = document.createElement('button');
      ok.type = 'button';
      ok.className = 'cave-tutorial-btn';
      ok.textContent = 'Got it';
      ok.addEventListener('click', function (e) {
        e.stopPropagation();
        storeSet(TUT_KEY, { seen: Date.now() });
        try { bar.remove(); } catch (_) {}
      });
      bar.appendChild(txt);
      bar.appendChild(ok);
      const host = ($('TEMPLATE-4weird-gameCanvas') || {}).parentElement || document.body;
      host.appendChild(bar);
      setTimeout(function () { try { if (bar.parentElement) bar.remove(); } catch (_) {} }, 14000);
    } catch (_) {}
  }

  var summaryEl = null;
  function showSummary() {
    try {
      const over = $('TEMPLATE-4weird-game-over-screen');
      if (!over) return;
      const card = over.querySelector('.TEMPLATE-4weird-overlay-content') || over;
      if (!summaryEl) {
        summaryEl = document.createElement('div');
        summaryEl.className = 'descent-report';
        const playAgain = $('TEMPLATE-4weird-play-again-btn');
        if (playAgain && playAgain.parentElement === card) card.insertBefore(summaryEl, playAgain);
        else card.appendChild(summaryEl);
      }
      const gains = ACHIEVEMENTS.filter(function (a) { return unlocked[a.id]; }).length;
      summaryEl.textContent = 'Descent report — Wave ' + run.lastWave + ' · Melts: ' + run.melts +
        ' · Breaches: ' + run.breaches + ' · Crystals: ' + run.crystals +
        ' · Overdrives: ' + run.overdrives +
        ' · Achievements: ' + gains + '/' + ACHIEVEMENTS.length +
        ' · Best: ' + stats.bestScore + ' (W' + stats.bestWave + ')';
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
    autoPaused = false;
    const result = orig();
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
    } else {
      challenge.label = '';
      challenge.bountyMult = 1;
    }
    const snap = read();
    run = { lastStatus: '', lastScore: snap.score, lastShield: snap.shield, lastCleared: 0, lastWave: snap.wave,
      melts: 0, cleanChain: 0, breaches: 0, crystals: 0, overdrives: 0, revived: false, odWasActive: false };
    stats.runs++;
    saveStats();
    checkTotals(snap.score);
    refreshUI();
    maybeTutorial();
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
          let vaporized = 0;
          for (let i = stalactites.length - 1; i >= 0; i--) {
            const st = stalactites[i];
            if (st.kind !== 'crystal') {
              try { scene.remove(st.mesh); st.mesh.material.dispose(); } catch (_) {}
              stalactites.splice(i, 1);
              vaporized++;
            }
          }
          if (typeof waveCleared !== 'undefined') waveCleared += vaporized;
          shield = 1;
          overdriveCharge = Math.min(100, overdriveCharge + 50);
          if (typeof updateHUD === 'function') updateHUD();
          statusEl.textContent = 'SECOND WIND! Hostiles vaporized — shield at 1. Make it count!';
        } catch (_) {}
        unlock('revive-1');
        jingle('revive');
        toast('💚 SECOND WIND!', 'The cavern grants one reprieve: hostiles cleared, shield at 1.');
        refreshUI();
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
      refreshUI();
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
        if (e.code === 'Escape') {
          if (guideEl && guideEl.classList.contains('open')) { toggleGuide(false); return; }
          if (drawerEl && drawerEl.classList.contains('open')) { toggleDrawer(false); return; }
        }
        if (e.code === 'KeyH') {
          toggleGuide(!(guideEl && guideEl.classList.contains('open')));
        }
      } catch (_) {}
    });
    buildStartChips();
    buildDrawer();
    installRenderPause();
    setInterval(poll, 400);
    setInterval(refreshUI, 2000);
    refreshUI();
  } catch (_) {}
})();
