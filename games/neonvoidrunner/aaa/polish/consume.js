/* Neon Void Runner — consume small/big polish banks at runtime. */
(function () {
  'use strict';
  const AAA = window.NeonVoidAAA;

  function applyAria() {
    const bank = window.NVRAriaBank || {};
    const map = [
      ['TEMPLATE-4weird-start-btn', 'r1'],
      ['TEMPLATE-4weird-resume-btn', 'r3'],
      ['TEMPLATE-4weird-restart-btn', 'r4'],
      ['nvr-pause-mute-btn', 'r5'],
      ['nvr-pause-assist-btn', 'r6'],
      ['nvr-pause-motion-btn', 'r7'],
      ['nvr-pause-look-btn', 'r8'],
      ['nvr-reroll-biome-btn', 'r9'],
      ['nvr-share-btn', 'r10'],
      ['TEMPLATE-4weird-play-again-btn', 'r18']
    ];
    for (let i = 0; i < map.length; i++) {
      const el = document.getElementById(map[i][0]);
      const label = bank[map[i][1]];
      if (el && label) el.setAttribute('aria-label', label);
    }
  }

  function tipOnGameOver() {
    const tips = window.NVRTipBank || [];
    if (!tips.length) return;
    let el = document.getElementById('nvr-gameover-tip');
    if (!el) {
      el = document.createElement('p');
      el.id = 'nvr-gameover-tip';
      el.className = 'nvr-tip-of-day';
      const host = document.querySelector('#TEMPLATE-4weird-game-over-screen .nvr-overlay-card');
      if (host) host.appendChild(el);
    }
    let cursor = 0;
    try { cursor = Number(localStorage.getItem('neonVoidRunnerTipCursor') || 0); } catch (_) {}
    const tip = tips[cursor % tips.length];
    if (el && tip) el.textContent = tip;
    try { localStorage.setItem('neonVoidRunnerTipCursor', String((cursor + 1) % tips.length)); } catch (_) {}
  }

  function onBiome(d) {
    const id = d && d.id;
    const polish = id && window.NVRBiomePolish && window.NVRBiomePolish[id];
    if (!polish) return;
    const root = document.documentElement;
    if (polish.footPitch != null) root.style.setProperty('--nvr-foot-pitch', String(polish.footPitch));
    if (polish.trimPulse != null) root.style.setProperty('--nvr-trim-pulse', String(polish.trimPulse));
    if (polish.banner) {
      const pill = document.getElementById('nvr-start-biome');
      if (pill && document.getElementById('TEMPLATE-4weird-start-screen') &&
          !document.getElementById('TEMPLATE-4weird-start-screen').classList.contains('hidden')) {
        /* leave start pill alone while title is up */
      }
      try {
        const api = window.__nvrApi;
        if (api && api.addTrickCallout && polish.banner) {
          /* soft announce only when playing */
          const st = api.getState && api.getState();
          if (st && st.gameState === 'playing') api.addTrickCallout(polish.banner, 'SECTOR POLISH', '#67e8f9');
        }
      } catch (_) {}
    }
  }

  function onTrick(d) {
    const names = window.NVRComboNames || [];
    const lex = window.NVRStyleLexicon || [];
    if (!names.length && !lex.length) return;
    const api = window.__nvrApi;
    if (!api || !d) return;
    const st = window.NVRBigState || {};
    st._comboN = (st._comboN || 0) + 1;
    if (st._comboN % 5 === 0 && names.length && api.addTrickCallout) {
      const name = names[st._comboN % names.length];
      try { api.addTrickCallout(name, (lex[st._comboN % Math.max(1, lex.length)] || 'style').toUpperCase(), '#f472b6'); } catch (_) {}
    }
  }

  function boot(api) {
    applyAria();
    if (AAA && AAA.on) {
      AAA.on('runEnd', tipOnGameOver);
      AAA.on('biome', onBiome);
      AAA.on('trick', onTrick);
    }
    try {
      if (api && api.getState) {
        const prev = api.getState.bind(api);
        api.getState = function () {
          const st = prev();
          st.smallPolish = window.NVRSmallPolish ? window.NVRSmallPolish.count() : 0;
          st.bigPolish = window.NVRBigPolish ? window.NVRBigPolish.count() : 0;
          return st;
        };
      }
    } catch (_) {}
  }

  if (AAA && AAA.ready) AAA.ready(boot);
  else setTimeout(function () { try { boot(window.__nvrApi); } catch (_) {} }, 180);
})();
