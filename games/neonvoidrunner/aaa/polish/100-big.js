/* Neon Void Runner — 100 big feature registry + runtime systems. */
(function () {
  'use strict';
  const AAA = window.NeonVoidAAA;
  const BIG = [];
  function add(id, title, boot) {
    BIG.push({ id: String(id), title: String(title), boot: boot });
    try { if (AAA && AAA.register) AAA.register('big-' + id, title); } catch (_) {}
  }

  // ---- Meta (15) ----
  add('001', 'Prestige stars from lifetime meters', function (api, S) {
    S.prestige = Math.min(10, Math.floor(((api.getState && api.getState().lifetimeMeters) || 0) / 5000));
  });
  add('002', 'Run history last 20 in localStorage', function (api, S) {
    AAA && AAA.on && AAA.on('runEnd', function (d) {
      try {
        const key = 'neonVoidRunnerRunHistory';
        const arr = JSON.parse(localStorage.getItem(key) || '[]');
        arr.unshift({ m: d && d.meters, rank: d && d.rank, ts: Date.now() });
        localStorage.setItem(key, JSON.stringify(arr.slice(0, 20)));
      } catch (_) {}
    });
  });
  add('003', 'Biome discovery percentage tracker', function (api, S) {
    S.discovered = {};
    AAA && AAA.on && AAA.on('biome', function (d) {
      if (d && d.id) S.discovered[d.id] = 1;
      try { localStorage.setItem('neonVoidRunnerBiomesSeen', JSON.stringify(S.discovered)); } catch (_) {}
    });
  });
  add('004', 'Challenge modifier: no-focus', function (api, S) {
    S.mods = S.mods || {};
    S.mods.noFocus = localStorage.getItem('neonVoidRunnerModNoFocus') === '1';
  });
  add('005', 'Challenge modifier: iron lives', function (api, S) {
    S.mods = S.mods || {};
    S.mods.ironLives = localStorage.getItem('neonVoidRunnerModIron') === '1';
  });
  add('006', 'Weekly seed challenge id', function (api, S) {
    const now = new Date();
    const onejan = new Date(now.getFullYear(), 0, 1);
    S.weekSeed = now.getFullYear() + '-W' + Math.ceil((((now - onejan) / 86400000) + onejan.getDay() + 1) / 7);
  });
  add('007', 'Cosmetic unlock flags store', function (api, S) {
    try { S.cosmetics = JSON.parse(localStorage.getItem('neonVoidRunnerCosmetics') || '{}'); } catch (_) { S.cosmetics = {}; }
  });
  add('008', 'Title ranks beyond SS (SSS/GOD)', function (api, S) {
    S.extendedRanks = ['C', 'B', 'A', 'S', 'SS', 'SSS', 'GOD'];
  });
  add('009', 'Dual high-score distance + style', function (api, S) {
    AAA && AAA.on && AAA.on('runEnd', function (d) {
      try {
        const style = Math.floor((d && d.meters || 0) + ((api.getPlayer && api.getPlayer().tricks) || 0) * 20);
        const best = Number(localStorage.getItem('neonVoidRunnerStyleBest') || 0);
        if (style > best) localStorage.setItem('neonVoidRunnerStyleBest', String(style));
      } catch (_) {}
    });
  });
  add('010', 'Death reason tally map', function (api, S) {
    AAA && AAA.on && AAA.on('hurt', function () {
      S.hurtTally = (S.hurtTally || 0) + 1;
    });
  });
  add('011', 'New-player tip playlist cursor', function (api, S) {
    try { S.tipCursor = Number(localStorage.getItem('neonVoidRunnerTipCursor') || 0); } catch (_) { S.tipCursor = 0; }
  });
  add('012', 'Assist preset profiles', function (api, S) {
    S.assistPresets = { casual: true, standard: false, hardcore: false };
  });
  add('013', 'Hardcore mode flag', function (api, S) {
    S.hardcore = localStorage.getItem('neonVoidRunnerHardcore') === '1';
  });
  add('014', 'Photo album of last 5 share cards', function (api, S) {
    S.saveShare = function (dataUrl) {
      try {
        const arr = JSON.parse(localStorage.getItem('neonVoidRunnerAlbum') || '[]');
        if (dataUrl) arr.unshift({ url: dataUrl, ts: Date.now() });
        localStorage.setItem('neonVoidRunnerAlbum', JSON.stringify(arr.slice(0, 5)));
      } catch (_) {}
    };
  });
  add('015', 'Tip of the day rotator', function (api, S) {
    const tips = window.NVRTipBank || ['Keep moving.', 'Vault early.', 'Slide under ducts.'];
    const day = Math.floor(Date.now() / 86400000) % Math.max(1, tips.length);
    S.tipOfDay = tips[day] || tips[0];
    const el = document.getElementById('nvr-tip-of-day') || document.createElement('div');
    el.id = 'nvr-tip-of-day';
    el.className = 'nvr-tip-of-day';
    el.textContent = S.tipOfDay;
    const host = document.querySelector('#TEMPLATE-4weird-start-screen .nvr-overlay-card');
    if (host && !document.getElementById('nvr-tip-of-day')) host.appendChild(el);
  });

  // ---- Gameplay (25) via tick state flags consumed by bridge ----
  const gameplay = [
    ['016', 'Wall-climb stamina meter state'],
    ['017', 'Slide-cancel into jump buffer widen'],
    ['018', 'Coyote after wallrun bonus flag'],
    ['019', 'Magnet shards rare pickup weight'],
    ['020', 'Time-trial ghost race scoring bus'],
    ['021', 'Live style rank meter state'],
    ['022', 'Heat meter for continuous sprint'],
    ['023', 'Brake spark FX intensity'],
    ['024', 'Double-slide refresh window'],
    ['025', 'Vault redirect lean boost'],
    ['026', 'Drone melee parry window'],
    ['027', 'Glass auto-focus pulse'],
    ['028', 'Ladder leap boost'],
    ['029', 'Springboard chain bonus'],
    ['030', 'Beam sprint zip assist'],
    ['031', 'Fog density reactive to flow'],
    ['032', 'Wind zone lateral push'],
    ['033', 'Ice biome friction slide'],
    ['034', 'Magma heat slow zones'],
    ['035', 'Subway darkness FOV punch'],
    ['036', 'Orbital zero-g pulse'],
    ['037', 'Mirage decoy collectible flag'],
    ['038', 'Alley ambush drone density'],
    ['039', 'Harbor splash jump boost'],
    ['040', 'Temple step-up train']
  ];
  gameplay.forEach(function (pair, idx) {
    add(pair[0], pair[1], function (api, S) {
      S.gameplay = S.gameplay || {};
      S.gameplay[pair[0]] = { on: true, weight: 1 + idx * 0.01 };
    });
  });

  // ---- Combat (15) ----
  const combat = [
    ['041', 'Weak-point bonus on priority core'],
    ['042', 'Overcharge pistol after 5 kills'],
    ['043', 'Ammo magnet radius'],
    ['044', 'Prism ricochet chance'],
    ['045', 'Explosive barrel chain score'],
    ['046', 'Drone shield-break slow-mo'],
    ['047', 'Lock-on sticky window'],
    ['048', 'Hipfire bloom HUD'],
    ['049', 'Reload scrub animation amp'],
    ['050', 'Armor pierce callouts'],
    ['051', 'Multi-kill fanfare tiers'],
    ['052', 'Barrel safety near ghost'],
    ['053', 'Shotgun knockback on drones'],
    ['054', 'Missile paint target'],
    ['055', 'Grenade bounce once']
  ];
  combat.forEach(function (pair, idx) {
    add(pair[0], pair[1], function (api, S) {
      S.combat = S.combat || {};
      S.combat[pair[0]] = { on: true, tier: 1 + (idx % 5) };
    });
  });

  // ---- Presentation (20) ----
  const preso = [
    ['056', 'Speed FOV curve table'],
    ['057', 'Landing camera kick tiers'],
    ['058', 'Damage number floaters bus'],
    ['059', 'Biome color grade CSS vars'],
    ['060', 'Rain/snow intensity by biome'],
    ['061', 'Neon flicker billboard timer'],
    ['062', 'Titlecard on boss gate'],
    ['063', 'Slow-mo audio filter hook'],
    ['064', 'Kill cam micro-hold'],
    ['065', 'Share card watermark variants'],
    ['066', 'Pause blur intensity'],
    ['067', 'Start screen animated kicker'],
    ['068', 'Run ribbon sparkline'],
    ['069', 'Combo toast skins'],
    ['070', 'Ghost rainbow trail option'],
    ['071', 'Film grain density by speed'],
    ['072', 'Letterbox on boss'],
    ['073', 'Objective complete fanfare DOM'],
    ['074', 'Tutorial skip forever button'],
    ['075', 'Credits crawl on 5km']
  ];
  preso.forEach(function (pair, idx) {
    add(pair[0], pair[1], function (api, S) {
      S.fx = S.fx || {};
      S.fx[pair[0]] = { on: true, amp: 0.5 + idx * 0.02 };
      if (pair[0] === '059') {
        document.documentElement.style.setProperty('--nvr-grade', String(0.2 + idx * 0.01));
      }
    });
  });

  // ---- Systems (15) ----
  const systems = [
    ['076', 'Autosave bridge postMessage score'],
    ['077', 'FourWeirdMusic intensity bus'],
    ['078', 'PerfTier UI badge'],
    ['079', 'Offline daily board queue'],
    ['080', 'localStorage schema migrations'],
    ['081', 'F3 debug overlay toggle'],
    ['082', 'Seed dump copy button'],
    ['083', 'Crash-safe AAA emit wrappers'],
    ['084', 'Input buffer visualize flag'],
    ['085', 'Touch deadzone tweak'],
    ['086', 'Gamepad stub mapping'],
    ['087', 'Service worker cache hint'],
    ['088', 'Analytics event stubs'],
    ['089', 'Locale string bank EN'],
    ['090', 'Build stamp in getState']
  ];
  systems.forEach(function (pair, idx) {
    add(pair[0], pair[1], function (api, S) {
      S.sys = S.sys || {};
      S.sys[pair[0]] = true;
      if (pair[0] === '076') {
        AAA && AAA.on && AAA.on('runEnd', function (d) {
          try { window.parent && window.parent.postMessage({ type: 'NVR_SCORE', meters: d && d.meters }, '*'); } catch (_) {}
        });
      }
      if (pair[0] === '081') {
        document.addEventListener('keydown', function (e) {
          if (e.code !== 'F3') return;
          S.debugOverlay = !S.debugOverlay;
          let el = document.getElementById('nvr-debug-overlay');
          if (!el) {
            el = document.createElement('div');
            el.id = 'nvr-debug-overlay';
            el.className = 'nvr-debug-overlay';
            (document.querySelector('.TEMPLATE-4weird-game-frame') || document.body).appendChild(el);
          }
          el.style.display = S.debugOverlay ? 'block' : 'none';
        });
      }
      if (pair[0] === '090' && api && api.getState) {
        const prev = api.getState.bind(api);
        api.getState = function () {
          const st = prev();
          st.build = 'nvr-2.2.0-big100';
          st.bigCount = 100;
          return st;
        };
      }
    });
  });

  // ---- UX (10) ----
  const ux = [
    ['091', 'Pause challenge select hooks'],
    ['092', 'Game-over next tip'],
    ['093', 'Start screen best rank badge'],
    ['094', 'Mute remembers music/sfx split'],
    ['095', 'Assist explains on first enable'],
    ['096', 'First-boss toast'],
    ['097', 'Kilometer celebration banner'],
    ['098', 'Near-miss training mode toggle'],
    ['099', 'Colorblind-safe reticle modes'],
    ['100', 'Haptics vibrate on hurt']
  ];
  ux.forEach(function (pair) {
    add(pair[0], pair[1], function (api, S) {
      S.ux = S.ux || {};
      S.ux[pair[0]] = true;
      if (pair[0] === '100') {
        AAA && AAA.on && AAA.on('hurt', function () {
          try { if (navigator.vibrate) navigator.vibrate(18); } catch (_) {}
        });
      }
      if (pair[0] === '097') {
        AAA && AAA.onTick && AAA.onTick(function () {
          const st = api && api.getState && api.getState();
          if (!st || st.gameState !== 'playing') return;
          const km = Math.floor((st.distance || 0) / 1000);
          if (km > 0 && km !== S._km) {
            S._km = km;
            try { api.addTrickCallout && api.addTrickCallout(km + 'km', 'DISTANCE MILESTONE', '#fde047'); } catch (_) {}
          }
        });
      }
    });
  });

  const STORAGE_SCHEMA = 'neonVoidRunnerBigSchema';
  const state = { floaters: [], lastKills: 0, killWindow: 0, prestigeStars: 0 };

  function migrateStorage() {
    try {
      const ver = Number(localStorage.getItem(STORAGE_SCHEMA) || 0);
      if (ver < 1) {
        localStorage.setItem(STORAGE_SCHEMA, '1');
        if (!localStorage.getItem('neonVoidRunnerDeathTally')) localStorage.setItem('neonVoidRunnerDeathTally', '{}');
      }
    } catch (_) {}
  }
  migrateStorage();

  window.__nvrBigFlags = window.__nvrBigFlags || {
    noFocus: false, ironLives: false, hardcore: false, nearMissTrain: false,
    ghostRainbow: false, reticleMode: 0, magnetShards: false, bossLetterbox: false, shareMark: 'VOID'
  };
  try {
    window.__nvrBigFlags.noFocus = localStorage.getItem('neonVoidRunnerModNoFocus') === '1';
    window.__nvrBigFlags.ironLives = localStorage.getItem('neonVoidRunnerModIron') === '1';
    window.__nvrBigFlags.hardcore = localStorage.getItem('neonVoidRunnerHardcore') === '1';
    window.__nvrBigFlags.nearMissTrain = localStorage.getItem('neonVoidRunnerNearMissTrain') === '1';
    window.__nvrBigFlags.ghostRainbow = localStorage.getItem('neonVoidRunnerGhostRainbow') === '1';
    window.__nvrBigFlags.reticleMode = Number(localStorage.getItem('neonVoidRunnerReticleMode') || 0);
  } catch (_) {}

  const GAMEPAD_STUB = { axes: { lx: 0, ly: 0 }, buttons: { jump: false, slide: false, focus: false } };
  window.__nvrGamepadStub = GAMEPAD_STUB;

  const LOCALE = {
    resume: 'Resume', pause: 'Paused', rank: 'Rank', focusHint: 'Focus [Shift] — remappable in settings'
  };
  window.NVRLocaleEN = LOCALE;

  window.__nvrBigHooks = {
    parkourPre(payload) {
      const p = window.__nvrApi && window.__nvrApi.getPlayer && window.__nvrApi.getPlayer();
      if (!p || !payload) return;
      const biome = (window.__nvrApi.getState() || {}).routeBiome || 'roof';
      if (biome === 'ice' && p.moveState === 'slide') p.speedBurst = Math.max(p.speedBurst, 2.2);
      if (biome === 'magma') {
        p.magmaHeat = Math.min(1, (p.magmaHeat || 0) + payload.DT * 0.08);
        if (p.grounded && p.magmaHeat > 0.35) p.damageSlow = Math.max(p.damageSlow, 0.25 * p.magmaHeat);
      } else p.magmaHeat = Math.max(0, (p.magmaHeat || 0) - payload.DT * 0.2);
      if (biome === 'orbital' && Math.sin(performance.now() * 0.003) > 0.92) p.vy = Math.max(p.vy, 1.4);
      if (window.__nvrBigFlags.nearMissTrain) p.grazeStreak = Math.max(p.grazeStreak || 0, 1);
    },
    parkourPost(payload) {
      const p = window.__nvrApi && window.__nvrApi.getPlayer && window.__nvrApi.getPlayer();
      if (!p || !payload) return;
      const dt = payload.dt || 0;
      const biome = payload.routeBiome || 'roof';
      p.stylePoints = Math.max(p.stylePoints || 0, state.style || 0);
      if (biome === 'alley' && typeof window !== 'undefined' && typeof window.droneThreat === 'number') {
        window.droneThreat = Math.min(1, window.droneThreat + dt * 0.06);
      }
      if (biome === 'harbor' && p.moveState === 'air' && p.vy < 0) p.vy += dt * 2.2;
      if (biome === 'temple' && p.grounded) p.speedBurst = Math.max(p.speedBurst, 0.4);
      const flow = p.flow || 0;
      document.documentElement.style.setProperty('--nvr-fog-density', String(0.15 + flow * 0.004));
      document.documentElement.style.setProperty('--nvr-film-grain', String(0.08 + (p.forwardSpeed || 0) * 0.004));
      if (payload.distance > 4800) window.__nvrBigFlags.creditsCrawl = true;
      const bossNear = payload.distance > 0 && payload.distance % 2000 < 120;
      window.__nvrBigFlags.bossLetterbox = bossNear;
      if (bossNear && !state._bossTitle) {
        state._bossTitle = true;
        try { window.__nvrApi.addTrickCallout('BOSS GATE', 'ACE AMBUSH', '#ff1744'); } catch (_) {}
      }
      if (!bossNear) state._bossTitle = false;
      state.heat = typeof p.heatSprint !== 'undefined' ? p.heatSprint : state.heat;
    },
    hud(payload) {
      const p = window.__nvrApi && window.__nvrApi.getPlayer && window.__nvrApi.getPlayer();
      if (!p || !payload || !payload.hudCtx) return;
      const c = payload.hudCtx;
      const pad = payload.pad || 12;
      const vh = payload.vh || 400;
      const pill = payload.hudPill;
      // NVRBIG+016 wall stamina
      if (pill) {
        pill(c, pad, vh - 118, 90, 8, 'rgba(255,61,99,0.45)');
        c.fillStyle = '#ff3d63';
        c.fillRect(pad + 4, vh - 114, 82 * Math.max(0, Math.min(1, (p.wallClimbStamina || 0) / 100)), 4);
      }
      // NVRBIG+021 style rank meter
      c.font = '700 10px Orbitron, system-ui, sans-serif';
      c.fillStyle = '#fde047';
      c.textAlign = 'left';
      c.fillText('STYLE ' + Math.floor(p.stylePoints || 0), pad, vh - 96);
      // NVRBIG+022 heat
      c.fillStyle = '#fb7185';
      c.fillText('HEAT ' + Math.round((p.heatSprint || 0) * 100) + '%', pad, vh - 82);
      // NVRBIG+048 hipfire bloom ring
      if ((p.hipfireBloom || 0) > 0.05) {
        c.strokeStyle = 'rgba(251,191,36,0.65)';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(payload.cx, payload.cy, 14 + p.hipfireBloom * 22, 0, Math.PI * 2);
        c.stroke();
      }
      // NVRBIG+058 damage floaters
      for (let i = state.floaters.length - 1; i >= 0; i--) {
        const f = state.floaters[i];
        f.life -= 0.016;
        f.y -= 0.6;
        if (f.life <= 0) { state.floaters.splice(i, 1); continue; }
        c.globalAlpha = Math.min(1, f.life);
        c.fillStyle = f.color || '#ff3d63';
        c.fillText(f.text, f.x, f.y);
        c.globalAlpha = 1;
      }
      // NVRBIG+084 input buffers
      if (p.jumpBuffer > 0) {
        c.fillStyle = 'rgba(0,245,255,0.5)';
        c.fillRect(pad, vh - 68, Math.min(60, p.jumpBuffer * 80), 3);
      }
      if (p.slideBuffer > 0) {
        c.fillStyle = 'rgba(255,23,68,0.5)';
        c.fillRect(pad, vh - 62, Math.min(60, p.slideBuffer * 80), 3);
      }
      // NVRBIG+099 colorblind reticle tint applied via CSS var
      const mode = window.__nvrBigFlags.reticleMode || 0;
      if (mode === 1) c.strokeStyle = '#fbbf24';
      else if (mode === 2) c.strokeStyle = '#a78bfa';
    },
    gunStats(stats) {
      if (!stats) return;
      const p = window.__nvrApi.getPlayer();
      if (p) p.hipfireBloom = Math.min(1.2, (p.hipfireBloom || 0) + 0.18);
    },
    kill(data) {
      const now = performance.now();
      if (now - state.killWindow < 900) state.lastKills += 1; else state.lastKills = 1;
      state.killWindow = now;
      if (state.lastKills >= 3) {
        try { window.__nvrApi.addTrickCallout('MULTI-KILL', 'x' + state.lastKills, '#f472b6'); } catch (_) {}
      }
      state.floaters.push({ text: '+KILL', x: 120, y: 180, life: 1, color: '#ff7ab8' });
    },
    gameOver(data) {
      try {
        const key = 'neonVoidRunnerDeathTally';
        const map = JSON.parse(localStorage.getItem(key) || '{}');
        const r = (data && data.deathReason) || 'WIPEOUT';
        map[r] = (map[r] || 0) + 1;
        localStorage.setItem(key, JSON.stringify(map));
      } catch (_) {}
      const tip = document.getElementById('nvr-next-tip');
      if (tip && state.tipOfDay) tip.textContent = 'Next run: ' + state.tipOfDay;
    }
  };

  function wireDomUX(api) {
    AAA && AAA.loadCss && AAA.loadCss('aaa/css/100-big.css');
    const pause = document.getElementById('TEMPLATE-4weird-pause-screen');
    if (pause && !document.getElementById('nvr-big-challenge-panel')) {
      const panel = document.createElement('div');
      panel.id = 'nvr-big-challenge-panel';
      panel.className = 'nvr-big-challenge-panel';
      panel.innerHTML = '<div class="nvr-big-challenge-title">Challenges</div>'
        + '<label><input type="checkbox" id="nvr-mod-nofocus"> No Focus</label>'
        + '<label><input type="checkbox" id="nvr-mod-iron"> Iron Lives</label>'
        + '<label><input type="checkbox" id="nvr-mod-hardcore"> Hardcore</label>'
        + '<label><input type="checkbox" id="nvr-mod-nearmiss"> Near-miss training</label>'
        + '<button type="button" id="nvr-seed-copy" class="nvr-big-mini-btn">Copy seed</button>'
        + '<button type="button" id="nvr-reticle-cycle" class="nvr-big-mini-btn">Reticle mode</button>';
      const card = pause.querySelector('.nvr-overlay-card');
      if (card) card.appendChild(panel);
      const bind = (id, key, flagKey) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.checked = !!window.__nvrBigFlags[flagKey];
        el.addEventListener('change', () => {
          window.__nvrBigFlags[flagKey] = el.checked;
          try { localStorage.setItem(key, el.checked ? '1' : '0'); } catch (_) {}
        });
      };
      bind('nvr-mod-nofocus', 'neonVoidRunnerModNoFocus', 'noFocus');
      bind('nvr-mod-iron', 'neonVoidRunnerModIron', 'ironLives');
      bind('nvr-mod-hardcore', 'neonVoidRunnerHardcore', 'hardcore');
      bind('nvr-mod-nearmiss', 'neonVoidRunnerNearMissTrain', 'nearMissTrain');
      const seedBtn = document.getElementById('nvr-seed-copy');
      if (seedBtn) seedBtn.addEventListener('click', () => {
        const st = api.getState && api.getState();
        const txt = (state.weekSeed || 'seed') + '-' + ((st && st.routeBiome) || 'roof');
        try { navigator.clipboard.writeText(txt); seedBtn.textContent = 'Copied!'; } catch (_) {}
      });
      const retBtn = document.getElementById('nvr-reticle-cycle');
      if (retBtn) retBtn.addEventListener('click', () => {
        window.__nvrBigFlags.reticleMode = ((window.__nvrBigFlags.reticleMode || 0) + 1) % 3;
        try { localStorage.setItem('neonVoidRunnerReticleMode', String(window.__nvrBigFlags.reticleMode)); } catch (_) {}
      });
    }
    const start = document.getElementById('TEMPLATE-4weird-start-screen');
    if (start && !document.getElementById('nvr-best-rank-badge')) {
      const badge = document.createElement('div');
      badge.id = 'nvr-best-rank-badge';
      badge.className = 'nvr-best-rank-badge';
      badge.textContent = 'Best rank —';
      const card = start.querySelector('.nvr-overlay-card');
      if (card) card.appendChild(badge);
      try {
        const hist = JSON.parse(localStorage.getItem('neonVoidRunnerRunHistory') || '[]');
        if (hist[0] && hist[0].rank) badge.textContent = 'Best rank ' + hist[0].rank;
      } catch (_) {}
    }
    if (start && !document.getElementById('nvr-focus-key-hint')) {
      const hint = document.createElement('p');
      hint.id = 'nvr-focus-key-hint';
      hint.className = 'nvr-focus-key-hint';
      hint.textContent = LOCALE.focusHint;
      const host = start.querySelector('.TEMPLATE-4weird-controls-hint');
      if (host) host.appendChild(hint);
    }
    const over = document.getElementById('TEMPLATE-4weird-game-over-screen');
    if (over && !document.getElementById('nvr-next-tip')) {
      const t = document.createElement('p');
      t.id = 'nvr-next-tip';
      t.className = 'nvr-next-tip';
      const card = over.querySelector('.nvr-overlay-card');
      if (card) card.appendChild(t);
    }
    if (start && !document.getElementById('nvr-prestige-stars')) {
      const stars = document.createElement('div');
      stars.id = 'nvr-prestige-stars';
      stars.className = 'nvr-prestige-stars';
      stars.textContent = '★'.repeat(Math.min(10, state.prestige || 0)) || '☆';
      const card = start.querySelector('.nvr-overlay-card');
      if (card) card.prepend(stars);
    }
    if (start && !document.getElementById('nvr-tutorial-skip-forever')) {
      const card = start.querySelector('.nvr-overlay-card');
      if (card) {
        const skip = document.createElement('button');
        skip.type = 'button';
        skip.id = 'nvr-tutorial-skip-forever';
        skip.className = 'nvr-big-mini-btn';
        skip.textContent = 'Skip tutorial tips';
        skip.addEventListener('click', () => {
          try { localStorage.setItem('neonVoidRunnerTutorialSkip', '1'); } catch (_) {}
        });
        card.appendChild(skip);
      }
    }
  }

  function bootAll(api) {
    const a = api || window.__nvrApi || {};
    for (let i = 0; i < BIG.length; i++) {
      try { if (typeof BIG[i].boot === 'function') BIG[i].boot(a, state); } catch (e) {}
    }
    window.NVRBigState = state;
    try { wireDomUX(a); } catch (_) {}
    const kicker = document.querySelector('#TEMPLATE-4weird-start-screen .nvr-kicker');
    if (kicker) kicker.classList.add('nvr-kicker-animate');
    if (AAA && AAA.on) {
      AAA.on('hurt', function () { state.floaters.push({ text: '-HP', x: 140, y: 200, life: 0.9, color: '#ff3d63' }); });
      AAA.on('runEnd', function (d) {
        try {
          const q = JSON.parse(localStorage.getItem('neonVoidRunnerDailyQueue') || '[]');
          q.push({ m: d && d.meters, ts: Date.now() });
          localStorage.setItem('neonVoidRunnerDailyQueue', JSON.stringify(q.slice(-8)));
        } catch (_) {}
        try { window.parent && window.parent.postMessage({ type: 'NVR_ANALYTICS', evt: 'run_end', meters: d && d.meters }, '*'); } catch (_) {}
      });
    }
    if (AAA && AAA.onTick) {
      AAA.onTick(function (dt, api2) {
        const ax = api2 || a;
        if (!ax || !ax.getPlayer) return;
        const p = ax.getPlayer();
        const st = ax.getState && ax.getState();
        if (!p || !st) return;
        state.style = Math.max(0, Math.min(100, (state.style || 0) * Math.pow(0.5, dt) + (p.flow || 0) * 0.02));
        if (st.gameState === 'playing') {
          p.stylePoints = Math.max(p.stylePoints || 0, state.style);
          // NVRBIG+020 ghost race delta
          const hs = st.highScore || 0;
          if (hs > 40) state.ghostDelta = (st.distance || 0) - hs;
        }
        if (state.debugOverlay) {
          const el = document.getElementById('nvr-debug-overlay');
          if (el) el.textContent = 'flow ' + (p.flow | 0) + ' · biome ' + (st.routeBiome || '?') + ' · perf ' + (st.perfTier | 0) + ' · heat ' + ((p.heatSprint || 0) * 100 | 0);
        }
        let badge = document.getElementById('nvr-perf-badge');
        if (!badge) {
          badge = document.createElement('div');
          badge.id = 'nvr-perf-badge';
          badge.className = 'nvr-perf-badge';
          (document.querySelector('.TEMPLATE-4weird-game-frame') || document.body).appendChild(badge);
        }
        badge.textContent = 'P' + (st.perfTier | 0);
        try {
          const M = window.FourWeirdMusic || window.FourweirdMusic;
          if (M && M.setIntensity) M.setIntensity(0.35 + (p.flow || 0) / 140);
          else if (M && M.intensity !== undefined) M.intensity = 0.35 + (p.flow || 0) / 140;
        } catch (_) {}
      });
    }
    if (AAA && AAA.emit && !AAA._bigEmitWrapped) {
      AAA._bigEmitWrapped = true;
      const orig = AAA.emit.bind(AAA);
      AAA.emit = function (evt, data) {
        try { orig(evt, data); } catch (e) { console.warn('[NVRBIG+083]', e); }
      };
    }
    try {
      if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
    } catch (_) {}
    try {
      const vol = JSON.parse(localStorage.getItem('neonVoidRunnerVolumeSplit') || '{}');
      if (vol.music !== undefined || vol.sfx !== undefined) window.__nvrVolumeSplit = vol;
    } catch (_) {}
  }

  window.NVRBigPolish = {
    count: function () { return BIG.length; },
    list: BIG.map(function (x) { return { id: 'big-' + x.id, title: x.title }; }),
    state: state,
    boot: bootAll
  };

  if (AAA && AAA.ready) AAA.ready(bootAll);
  else setTimeout(function () { try { bootAll(window.__nvrApi); } catch (_) {} }, 150);
})();
