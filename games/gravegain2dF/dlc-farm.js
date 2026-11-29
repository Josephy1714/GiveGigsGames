// GraveGain 2dF - DLC Systems Module (v1)
// Additive systems for the DOM farm sim: seeded daily market board,
// fertilizer charges, raid-intel advisor, victory bounties, morning
// bonuses, achievements, lifetime stats, tutorial, field guide, settings
// and a season report. Loads AFTER game.js (defer); wraps globals only.
(function () {
  'use strict';
  if (window.__gravegain2dFDLC) return;
  window.__gravegain2dFDLC = { version: 1 };
  try {
    if (typeof window.commit !== 'function' || typeof window.render !== 'function') return;
  } catch (_) { return; }

  function $(id) { try { return document.getElementById(id); } catch (_) { return null; } }
  function read() {
    try {
      return {
        day: (state && state.day) || 1,
        coins: (state && state.coins) || 0,
        energy: (state && state.energy) || 0,
        wins: (state && state.wins ? state.wins.length : 0),
        selectedRace: (typeof selectedRace !== 'undefined') ? selectedRace : ''
      };
    } catch (_) { return { day: 1, coins: 0, energy: 0, wins: 0, selectedRace: '' }; }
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

  var STATS_KEY = 'gg2df-dlc-stats-v1';
  var ACH_KEY = 'gg2df-dlc-achievements-v1';
  var TUT_KEY = 'gg2df-dlc-tutorial-v1';
  var SET_KEY = 'gg2df-dlc-settings-v1';

  var stats = Object.assign(
    { harvests: 0, coinsEarned: 0, raidWins: 0, days: 1, fertilized: 0,
      bestCoins: 0, bounties: 0, challengesWon: 0, maxCrew: 0 },
    storeGet(STATS_KEY, {})
  );
  var unlocked = storeGet(ACH_KEY, {});
  var settings = Object.assign({ reducedMotion: false, highContrast: false }, storeGet(SET_KEY, {}));
  function saveStats() { storeSet(STATS_KEY, stats); }
  function saveAch() { storeSet(ACH_KEY, unlocked); }
  function saveSettings() { storeSet(SET_KEY, settings); }

  var run = { day: 1, lastFarmStatus: '', lastRaidStatus: '', fertDay: 0, maxCoins: 0, marketDay: 0 };
  var challenge = { active: false, label: '', volatility: 0.3, morningCoins: 0 };
  var basePrices = {};
  try {
    if (typeof crops !== 'undefined') {
      for (const k of Object.keys(crops)) basePrices[k] = crops[k].price;
    }
  } catch (_) {}

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------------------------------------------------------------- toasts
  var toastWrap = null;
  function ensureToasts() {
    if (toastWrap) return toastWrap;
    toastWrap = document.createElement('div');
    toastWrap.setAttribute('aria-live', 'polite');
    Object.assign(toastWrap.style, {
      position: 'fixed', left: '12px', bottom: '12px', zIndex: '60',
      display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: 'min(340px, 80%)', pointerEvents: 'none'
    });
    document.body.appendChild(toastWrap);
    return toastWrap;
  }
  function toast(title, body, ms) {
    try {
      const wrap = ensureToasts();
      const el = document.createElement('div');
      Object.assign(el.style, {
        background: 'rgba(12,13,16,0.94)', border: '1px solid #2ebd6b', borderRadius: '10px',
        color: '#eafbef', padding: '8px 12px', font: '600 12px/1.4 system-ui', pointerEvents: 'auto',
        boxShadow: '0 6px 24px rgba(0,0,0,0.45)'
      });
      const strong = document.createElement('div');
      strong.textContent = title;
      strong.style.color = '#7be3a8';
      el.appendChild(strong);
      if (body) {
        const sub = document.createElement('div');
        sub.textContent = body;
        sub.style.fontWeight = '400';
        el.appendChild(sub);
      }
      wrap.appendChild(el);
      while (wrap.children.length > 3) wrap.removeChild(wrap.firstChild);
      setTimeout(function () { try { el.remove(); } catch (_) {} }, ms || 3600);
    } catch (_) {}
  }

  var ACHIEVEMENTS = [
    { id: 'harvest-1', name: 'First Fruits', desc: 'Store your first harvest.' },
    { id: 'harvest-25', name: 'Bumper Crop', desc: 'Store 25 harvests across seasons.' },
    { id: 'harvest-100', name: 'Harvest Moon', desc: 'Store 100 harvests across seasons.' },
    { id: 'coins-100', name: 'Solvent', desc: 'Hold 100 coins at once.' },
    { id: 'coins-500', name: 'MoonRock Magnate', desc: 'Hold 500 coins at once.' },
    { id: 'raid-1', name: 'First Blood', desc: 'Win your first raid.' },
    { id: 'raid-all', name: 'Moon Unifier', desc: 'Defeat every rival farm with one people.' },
    { id: 'fert-1', name: 'Green Thumb', desc: 'Spread fertilizer.' },
    { id: 'market-1', name: 'Market Reader', desc: 'Sell on a day your crop is up 20%+.' },
    { id: 'day-10', name: 'Homesteader', desc: 'Reach day 10 in a season.' },
    { id: 'day-30', name: 'Elder', desc: 'Reach day 30 in a season.' },
    { id: 'crew-8', name: 'War Party', desc: 'Train 8 crew across both units.' },
    { id: 'bounty-1', name: 'Spoils of War', desc: 'Earn a victory bounty.' },
    { id: 'runs-race', name: 'Three Peoples', desc: 'Play a day as each of the three peoples.' },
    { id: 'challenge-1', name: 'Daily Harvest', desc: 'Collect a morning bonus in Daily Challenge mode.' }
  ];
  function unlock(id) {
    if (unlocked[id]) return;
    const def = ACHIEVEMENTS.find(function (a) { return a.id === id; });
    unlocked[id] = Date.now();
    saveAch();
    toast('🏆 ' + (def ? def.name : id), def ? def.desc : '');
  }
  function checkTotals() {
    if (stats.harvests >= 25) unlock('harvest-25');
    if (stats.harvests >= 100) unlock('harvest-100');
    if (stats.raidWins >= 1) unlock('raid-1');
    if (stats.days >= 30) unlock('day-30');
  }

  // ---------------------------------------------------------------- market
  function updateMarket(day) {
    try {
      if (typeof crops === 'undefined' || !Object.keys(basePrices).length) return;
      const rng = mulberry32(day * 2654435761 % 4294967296);
      const vol = challenge.active ? challenge.volatility : 0.3;
      for (const k of Object.keys(basePrices)) {
        const swing = 1 + (rng() * 2 - 1) * vol;
        crops[k].price = Math.max(1, Math.round(basePrices[k] * swing));
      }
      run.marketDay = day;
      renderMarket();
    } catch (_) {}
  }
  var marketEl = null;
  function renderMarket() {
    try {
      if (!marketEl) {
        marketEl = document.createElement('p');
        marketEl.id = 'dlc-market';
        const aside = document.querySelector('#farm aside.card');
        (aside || document.body).appendChild(marketEl);
      }
      const parts = Object.keys(basePrices).map(function (k) {
        const now = crops[k].price; const base = basePrices[k];
        const arrow = now > base ? '▲' : now < base ? '▼' : '•';
        return crops[k].name + ' $' + now + arrow;
      });
      marketEl.textContent = '📈 Market today: ' + parts.join(' · ');
    } catch (_) {}
  }

  // ------------------------------------------------------------- fertilizer
  function fertilize() {
    try {
      if (!read().selectedRace) { toast('Fertilizer', 'Choose your people first.'); return; }
      if (run.fertDay === read().day) { toast('Fertilizer', 'Already spread today. Sleep for a fresh spread.'); return; }
      let fed = 0;
      for (const plot of state.plots) {
        if (!plot || plot.rock) continue;
        if (plot.age < crops[plot.crop].nights && !plot.wet) { plot.wet = true; fed++; }
      }
      run.fertDay = read().day;
      stats.fertilized++;
      saveStats();
      unlock('fert-1');
      toast('🌱 Fertilizer spread', fed ? fed + ' thirsty plots tended.' : 'Nothing thirsty — everything is watered.');
      if (typeof commit === 'function') commit();
      refreshPanel();
    } catch (_) {}
  }

  // ------------------------------------------------------------ raid intel
  function intelReport() {
    try {
      if (typeof rivals === 'undefined' || typeof units === 'undefined') return 'Intel unavailable.';
      const rival = rivals[rivalIndex];
      if (!rival) return 'Pick a rival farm to scout.';
      const order = Object.keys(units);
      const lines = rival.defenses.map(function ([defense, strength], i) {
        const counter = order.find(function (u) { return units[u].counters === defense; });
        const need = counter ? Math.ceil(strength / 2) + 'x ' + units[counter].name : strength + ' raw power';
        return 'Lane ' + (i + 1) + ' (' + defense + ' ' + strength + '): ' + need;
      });
      return rival.name + ' — ' + lines.join(' · ');
    } catch (_) { return 'Intel unavailable.'; }
  }

  function dailyInfo() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const day = Math.floor((now - start) / 86400000);
    const modes = [
      { key: 'bountiful', label: 'Bountiful: +6 coins every morning, calm market', coins: 6, vol: 0.15 },
      { key: 'volatile', label: 'Volatile: wild prices (±60%), no bonus', coins: 0, vol: 0.6 },
      { key: 'lean', label: 'Lean: +2 coins every morning, calm market', coins: 2, vol: 0.15 },
      { key: 'trader', label: "Trader's day: ±45% prices, +4 coins mornings", coins: 4, vol: 0.45 }
    ];
    return { day: day, mode: modes[day % modes.length] };
  }

  // ----------------------------------------------------------------- panel
  var panel = null; var fertBtn = null; var intelBtn = null; var chalBtn = null; var chalLabel = null; var helpBtn = null;
  function buildPanel() {
    if (panel || !read().selectedRace) return;
    try {
      panel = document.createElement('div');
      panel.id = 'dlc-panel';
      Object.assign(panel.style, {
        display: 'flex', flexWrap: 'wrap', gap: '8px', margin: '10px 0', alignItems: 'center'
      });
      function mkBtn(text, title, fn) {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = text; b.title = title;
        b.style.cssText = 'min-height:36px;padding:6px 12px;border-radius:8px;border:1px solid #2ebd6b;background:#101a14;color:#eafbef;cursor:pointer;font:600 12px system-ui';
        b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
        panel.appendChild(b);
        return b;
      }
      fertBtn = mkBtn('🌱 Fertilize (1/day)', 'Tend every thirsty plot at once', fertilize);
      intelBtn = mkBtn('🔍 Raid intel', 'Cheapest counters for the scouted rival', function () { toast('🔍 Raid intel', intelReport(), 6000); });
      chalBtn = mkBtn('🎯 Daily: off', 'Seeded morning bonuses and market volatility', function () {
        challenge.active = !challenge.active;
        if (challenge.active) {
          const info = dailyInfo();
          challenge.label = info.mode.label;
          challenge.volatility = info.mode.vol;
          challenge.morningCoins = info.mode.coins;
          updateMarket(read().day);
          toast('🎯 Daily Challenge ON', info.mode.label);
        } else {
          challenge.label = ''; challenge.volatility = 0.3; challenge.morningCoins = 0;
          updateMarket(read().day);
          toast('🎯 Daily Challenge OFF', 'Standard farm rules restored.');
        }
        refreshPanel();
      });
      helpBtn = mkBtn('❓ Field Guide', 'Open the quick field guide overlay', function () { toggleGuide(true); });
      chalLabel = document.createElement('span');
      chalLabel.style.cssText = 'color:#7be3a8;font:600 11px system-ui';
      panel.appendChild(chalLabel);
      const farm = $('farm');
      (farm || document.body).appendChild(panel);
      refreshPanel();
    } catch (_) {}
  }
  function refreshPanel() {
    try {
      if (fertBtn) fertBtn.textContent = run.fertDay === read().day ? '🌱 Fertilized ✓' : '🌱 Fertilize (1/day)';
      if (chalBtn) chalBtn.textContent = challenge.active ? '🎯 Daily: ON' : ('🎯 Daily: ' + dailyInfo().mode.key);
      if (chalLabel) chalLabel.textContent = challenge.active ? challenge.label : dailyInfo().mode.label;
    } catch (_) {}
  }

  var guideEl = null;
  var GUIDE_HTML = [
    '<b>1 · Plant</b> — pick a seed tool, then a plot. Tend (water) crops before bed or they stall.',
    '<b>2 · Market</b> — prices swing daily (see the market board). Sell high; fertilizer keeps crops growing.',
    '<b>3 · Crew</b> — train scouts (beat Patrols) and breakers (beat Barricades). Countered units fight at double power.',
    '<b>4 · Raids</b> — win 2 of 3 lanes. One raid per day; losers in failed lanes are lost. Scout with 🔍 intel first.',
    '<b>5 · Sleep</b> — sleeping grows watered crops and resets energy. H opens this guide.'
  ];
  function toggleGuide(show) {
    try {
      if (!guideEl) {
        guideEl = document.createElement('div');
        guideEl.setAttribute('role', 'dialog');
        guideEl.setAttribute('aria-label', 'Field guide');
        Object.assign(guideEl.style, {
          position: 'fixed', inset: '0', zIndex: '70', display: 'none',
          alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.6)'
        });
        const card = document.createElement('div');
        Object.assign(card.style, {
          background: '#101a14', border: '1px solid #2ebd6b', borderRadius: '12px',
          color: '#eafbef', padding: '18px 20px', maxWidth: 'min(440px, 88%)', font: '400 13px/1.65 system-ui'
        });
        const h = document.createElement('div');
        h.textContent = '❓ Field Guide — Fight of Farms';
        h.style.cssText = 'font-weight:700;margin-bottom:8px;color:#7be3a8';
        card.appendChild(h);
        GUIDE_HTML.forEach(function (line) {
          const p = document.createElement('div');
          p.innerHTML = line; // static strings owned by this module
          card.appendChild(p);
        });
        const close = document.createElement('button');
        close.type = 'button'; close.textContent = 'Close (H)';
        close.style.cssText = 'margin-top:12px;min-height:38px;padding:6px 14px;border-radius:8px;border:1px solid #2ebd6b;background:#123322;color:#eafbef;cursor:pointer;font:600 13px system-ui';
        close.addEventListener('click', function (e) { e.stopPropagation(); toggleGuide(false); });
        card.appendChild(close);
        guideEl.appendChild(card);
        guideEl.addEventListener('click', function (e) { if (e.target === guideEl) toggleGuide(false); });
        document.body.appendChild(guideEl);
      }
      guideEl.style.display = show ? 'flex' : 'none';
    } catch (_) {}
  }

  function maybeTutorial() {
    try {
      if (storeGet(TUT_KEY, null) || !read().selectedRace) return;
      toast('👋 New farmer?', 'Plant seeds, Tend them before bed, Sell the harvest, then train a crew and raid. Prices change daily — check the market board.', 9000);
      storeSet(TUT_KEY, { seen: Date.now() });
    } catch (_) {}
  }

  function applySettings() {
    try {
      document.body.classList.toggle('dlc-high-contrast', !!settings.highContrast);
      const wrap = document.querySelector('.scene-wrap');
      if (wrap) wrap.style.display = settings.reducedMotion ? 'none' : '';
    } catch (_) {}
  }
  function buildSettings() {
    try {
      const bar = document.createElement('div');
      bar.id = 'dlc-settings';
      Object.assign(bar.style, { display: 'flex', gap: '6px', margin: '8px 0' });
      function tgl(label, get, set) {
        const b = document.createElement('button');
        b.type = 'button';
        Object.assign(b.style, {
          minHeight: '32px', padding: '4px 10px', borderRadius: '8px',
          border: '1px solid #4a5568', background: '#101a14',
          color: '#eafbef', font: '600 11px system-ui', cursor: 'pointer'
        });
        function paint() { b.textContent = (get() ? '✓ ' : '') + label; }
        b.addEventListener('click', function (e) { e.stopPropagation(); set(!get()); saveSettings(); applySettings(); paint(); });
        paint();
        bar.appendChild(b);
        return b;
      }
      tgl('Reduce motion (hide 3D scene)', function () { return settings.reducedMotion; }, function (v) { settings.reducedMotion = v; });
      tgl('High contrast', function () { return settings.highContrast; }, function (v) { settings.highContrast = v; });
      const style = document.createElement('style');
      style.textContent = '.dlc-high-contrast #game-content{filter:contrast(1.2) saturate(1.25)}';
      document.head.appendChild(style);
      const main = document.querySelector('main');
      (main || document.body).appendChild(bar);
      applySettings();
    } catch (_) {}
  }

  // ------------------------------------------------------------ observers
  function poll() {
    try {
      const s = read();
      if (!s.selectedRace) return;
      // New day: market refresh, morning bonus, fertilizer reset.
      if (s.day !== run.day) {
        run.day = s.day;
        updateMarket(s.day);
        if (challenge.active && challenge.morningCoins > 0) {
          try {
            state.coins += challenge.morningCoins;
            stats.bounties++;
            unlock('challenge-1');
            if (typeof commit === 'function') commit();
            toast('🎯 Morning bonus', '+' + challenge.morningCoins + ' coins for the working day.');
          } catch (_) {}
        } else if (typeof commit === 'function') {
          // re-render with fresh prices even without a bonus
          try { render(); } catch (_) {}
        }
        if (s.day >= 10) unlock('day-10');
        if (s.day >= 30) unlock('day-30');
        if (s.day > stats.days) { stats.days = s.day; saveStats(); }
        const races = storeGet('gg2df-dlc-races-v1', {});
        races[s.selectedRace] = true;
        storeSet('gg2df-dlc-races-v1', races);
        if (Object.keys(races).length >= 3) unlock('runs-race');
        refreshPanel();
      }
      // Harvest + victory detection from status lines.
      const farm = $('farm-status'); const raid = $('raid-status');
      const fs = farm ? (farm.textContent || '') : '';
      const rs = raid ? (raid.textContent || '') : '';
      if (fs !== run.lastFarmStatus) {
        run.lastFarmStatus = fs;
        if (/Harvest stored/i.test(fs)) {
          stats.harvests++;
          unlock('harvest-1');
          // Market timing: sold-crop day check happens at sell; reward selling high here is approximate.
          checkTotals();
          saveStats();
        } else if (/Sold your harvest for (\d+) coins/i.test(fs)) {
          const m = /Sold your harvest for (\d+) coins/i.exec(fs);
          const got = m ? Number(m[1]) : 0;
          stats.coinsEarned += got;
          saveStats();
        }
      }
      if (rs !== run.lastRaidStatus) {
        run.lastRaidStatus = rs;
        const m = /Victory! Earned (\d+) coins/i.exec(rs);
        if (m) {
          const won = Number(m[1]);
          stats.raidWins++;
          unlock('raid-1');
          if (state.wins.length >= 3) unlock('raid-all');
          try {
            const bonus = Math.round(won * 0.2);
            state.coins += bonus;
            stats.bounties++;
            if (typeof commit === 'function') commit();
            toast('🎖 Victory bounty!', '+' + bonus + ' coins on top of the spoils.');
            unlock('bounty-1');
          } catch (_) {}
          saveStats();
        }
      }
      if (s.coins > run.maxCoins) run.maxCoins = s.coins;
      if (run.maxCoins >= 100) unlock('coins-100');
      if (run.maxCoins >= 500) unlock('coins-500');
      if (s.coins > stats.bestCoins) { stats.bestCoins = s.coins; saveStats(); }
      try {
        const crew = (state.crew.scout || 0) + (state.crew.breaker || 0);
        if (crew > stats.maxCrew) { stats.maxCrew = crew; saveStats(); }
        if (crew >= 8) unlock('crew-8');
      } catch (_) {}
      // Season report in the footer.
      try {
        const foot = $('save-status');
        if (foot && !foot.dataset.dlc) {
          foot.dataset.dlc = '1';
          const span = document.createElement('span');
          span.id = 'dlc-report';
          span.style.cssText = 'display:block;margin-top:4px;color:#7be3a8;font:600 11px system-ui';
          foot.appendChild(span);
        }
        const rep = $('dlc-report');
        if (rep) {
          const gains = Object.keys(unlocked).length;
          rep.textContent = 'Season report — day ' + s.day + ' · harvests banked: ' + stats.harvests +
            ' · raid wins: ' + stats.raidWins + ' · best purse: ' + stats.bestCoins +
            ' · achievements: ' + gains + '/' + ACHIEVEMENTS.length;
        }
      } catch (_) {}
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

  hook('work', function (orig, index) {
    const result = orig(index);
    try { renderMarket(); refreshPanel(); } catch (_) {}
    return result;
  });

  hook('commit', function (orig) {
    const result = orig();
    try { renderMarket(); } catch (_) {}
    return result;
  });

  try {
    window.addEventListener('keydown', function (e) {
      try {
        if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
        if (e.code === 'KeyH' && guideEl && guideEl.style.display === 'flex') { toggleGuide(false); return; }
        if (e.code === 'KeyH') toggleGuide(true);
      } catch (_) {}
    });
    run.day = read().day;
    run.maxCoins = read().coins;
    buildSettings();
    updateMarket(run.day);
    setInterval(function () {
      try {
        poll();
        buildPanel(); // builds itself once a race is chosen
        maybeTutorial();
      } catch (_) {}
    }, 800);
    refreshPanel();
  } catch (_) {}
})();
