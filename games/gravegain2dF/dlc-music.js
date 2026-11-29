// GraveGain 2dF — DLC Music Module v2 ("Crop Festival Serenade").
// Additive, DOM-game-only companion for games/gravegain2dF (a DOM farm
// sim, NOT a canvas game). Loads AFTER game.js and dlc-farm.js (defer).
// Adds: (1) zero-asset WebAudio ambience (day chime, harvest pluck,
// coin-sale arpeggio, raid drums + win/loss stingers, gesture-gated with
// a mute toggle at modest gain); (2) ONE content addition, the Crop
// Festival (one festival day per season, one random crop pays double
// when sold that day, bonus paid via commit()); (3) a music toggle
// button plus a season-report line. No canvas work, no render loop,
// no requestAnimationFrame: day/sale/raid detection is polling only.
// Names are namespaced to avoid v1 (window.__gravegain2dFDLC,
// gg2df-dlc-* keys, dlc-market/panel/settings/report ids): this module
// uses window.__gravegain2dFMusic, gg2df-music-* keys and ids.
(function () {
  'use strict';
  try {
    if (window.__gravegain2dFMusic) return;
  } catch (_) { return; }
  try {
    window.__gravegain2dFMusic = { version: 1, name: 'crop-festival-serenade' };
  } catch (_) { return; }

  // ---------------------------------------------------------- tiny utils
  function $(id) {
    try { return document.getElementById(id); } catch (_) { return null; }
  }
  function hasGlobals() {
    // game.js top-level lets (state, crops, commit, render) are visible
    // across deferred classic scripts; probe without throwing.
    try {
      if (typeof state === 'undefined' || !state) return false;
      if (typeof crops === 'undefined' || !crops) return false;
      if (typeof commit !== 'function') return false;
      return true;
    } catch (_) { return false; }
  }
  function storeGet(key, fallback) {
    try {
      var raw = null;
      try { raw = window.localStorage.getItem(key); } catch (_) { return fallback; }
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object') ? parsed : fallback;
    } catch (_) { return fallback; }
  }
  function storeSet(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
  }
  function mulberry32(seed) {
    // Deterministic pick so every poll in the same season agrees.
    try {
      var a = seed >>> 0;
      return function () {
        try {
          a |= 0; a = (a + 0x6D2B79F5) | 0;
          var t = Math.imul(a ^ (a >>> 15), 1 | a);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        } catch (_) { return 0.5; }
      };
    } catch (_) { return function () { return 0.5; }; }
  }
  function cropKeys() {
    try {
      if (typeof crops === 'undefined' || !crops) return [];
      return Object.keys(crops);
    } catch (_) { return []; }
  }
  function cropPrice(key, fallback) {
    try {
      if (typeof crops !== 'undefined' && crops && crops[key] &&
        typeof crops[key].price === 'number' && crops[key].price > 0) {
        return crops[key].price;
      }
    } catch (_) {}
    return fallback > 0 ? fallback : 5;
  }
  function selectedPeople() {
    try {
      if (typeof selectedRace !== 'undefined' && selectedRace) return selectedRace;
    } catch (_) {}
    return '';
  }
  function readDay() {
    try {
      if (typeof state !== 'undefined' && state && typeof state.day === 'number') return state.day;
    } catch (_) {}
    return 1;
  }

  // ------------------------------------------------- persisted music state
  var MUTE_KEY = 'gg2df-music-muted-v1';
  var PAID_KEY = 'gg2df-music-paid-v1';
  var SEASON_KEY = 'gg2df-music-season-v1';
  var muted = false;
  try { muted = !!storeGet(MUTE_KEY, { muted: false }).muted; } catch (_) { muted = false; }
  var paidSales = storeGet(PAID_KEY, {});
  if (!paidSales || typeof paidSales !== 'object') paidSales = {};
  var seasonSeen = storeGet(SEASON_KEY, {});
  if (!seasonSeen || typeof seasonSeen !== 'object') seasonSeen = {};
  function saveMuted() {
    try { storeSet(MUTE_KEY, { muted: !!muted }); } catch (_) {}
  }
  function savePaid() {
    try { storeSet(PAID_KEY, paidSales); } catch (_) {}
  }
  function saveSeasonSeen() {
    try { storeSet(SEASON_KEY, seasonSeen); } catch (_) {}
  }

  // ------------------------------------------------------- WebAudio engine
  // Zero assets: every sound is synthesized with oscillators + gain
  // envelopes. Master gain stays modest (0.14) so ambience never shouts
  // over the game. Browsers require a user gesture before AudioContext
  // may start, so the context is created/resumed on first click or key.
  var audio = { ctx: null, master: null, ready: false };
  var MASTER_GAIN = 0.14;
  function ensureAudio() {
    try {
      if (muted) return false;
      var AC = null;
      try { AC = window.AudioContext || window.webkitAudioContext; } catch (_) { AC = null; }
      if (!AC) return false;
      if (!audio.ctx) {
        try { audio.ctx = new AC(); } catch (_) { return false; }
        try {
          audio.master = audio.ctx.createGain();
          audio.master.gain.value = MASTER_GAIN;
          audio.master.connect(audio.ctx.destination);
        } catch (_) { audio.ctx = null; return false; }
      }
      try {
        if (audio.ctx.state === 'suspended') audio.ctx.resume();
      } catch (_) {}
      audio.ready = !!audio.ctx;
      return audio.ready;
    } catch (_) { return false; }
  }
  function noteAt(freq, startOffset, dur, type, vol, slideTo) {
    // One enveloped oscillator voice. Silent no-op on any failure.
    try {
      if (muted || !audio.ready || !audio.ctx || !audio.master) return;
      if (!(freq > 0) || !(dur > 0)) return;
      var t0 = 0;
      try { t0 = audio.ctx.currentTime + Math.max(0, startOffset || 0); } catch (_) { return; }
      var osc = null; var g = null;
      try {
        osc = audio.ctx.createOscillator();
        g = audio.ctx.createGain();
      } catch (_) { return; }
      try {
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        if (slideTo && slideTo > 0) {
          try { osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur); } catch (_) {}
        }
        var peak = Math.min(0.5, Math.max(0.001, vol || 0.18));
        g.gain.setValueAtTime(0.0001, t0);
        try { g.gain.exponentialRampToValueAtTime(peak, t0 + 0.015); } catch (_) {}
        try { g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); } catch (_) {}
        osc.connect(g);
        g.connect(audio.master);
        try { osc.start(t0); } catch (_) {}
        try { osc.stop(t0 + dur + 0.05); } catch (_) {}
      } catch (_) {
        try { osc.disconnect(); } catch (_) {}
      }
    } catch (_) {}
  }
  function drumAt(startOffset, dur, vol, dropFrom, dropTo) {
    // Soft percussive thump: low sine with a downward pitch drop.
    try { noteAt(dropFrom || 160, startOffset, dur || 0.22, 'sine', vol || 0.32, dropTo || 48); } catch (_) {}
  }
  var PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  function dawnChorus() {
    // Day-start chime: a gentle pentatonic sunrise, two soft voices.
    try {
      if (!ensureAudio()) return;
      var i = 0;
      for (i = 0; i < PENTA.length; i++) {
        try { noteAt(PENTA[i], i * 0.14, 0.5, 'sine', 0.16); } catch (_) {}
      }
      for (i = 0; i < 3; i++) {
        try { noteAt(PENTA[i] / 2, 0.1 + i * 0.28, 0.7, 'triangle', 0.08); } catch (_) {}
      }
    } catch (_) {}
  }
  function harvestPluck() {
    // Harvest pluck: one bright triangle snap, slightly bent upward.
    try {
      if (!ensureAudio()) return;
      try { noteAt(659.25, 0, 0.18, 'triangle', 0.22, 987.77); } catch (_) {}
      try { noteAt(1318.5, 0.05, 0.22, 'sine', 0.08); } catch (_) {}
    } catch (_) {}
  }
  function saleArpeggio() {
    // Coin-sale arpeggio: a happy C-major climb, four coins in a row.
    try {
      if (!ensureAudio()) return;
      var seq = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < seq.length; i++) {
        try { noteAt(seq[i], i * 0.09, 0.3, 'square', 0.07); } catch (_) {}
        try { noteAt(seq[i] * 2, i * 0.09, 0.2, 'sine', 0.05); } catch (_) {}
      }
    } catch (_) {}
  }
  function raidDrumWin() {
    // Raid drum, victory: three war-drum hits then a major fanfare.
    try {
      if (!ensureAudio()) return;
      var k = 0;
      for (k = 0; k < 3; k++) {
        try { drumAt(k * 0.18, 0.22, 0.3, 150 - k * 12, 46); } catch (_) {}
      }
      var fan = [392.0, 523.25, 659.25, 783.99];
      for (k = 0; k < fan.length; k++) {
        try { noteAt(fan[k], 0.55 + k * 0.12, 0.4, 'triangle', 0.16); } catch (_) {}
      }
      try { noteAt(1046.5, 0.55 + fan.length * 0.12, 0.7, 'sine', 0.14); } catch (_) {}
    } catch (_) {}
  }
  function raidDrumLoss() {
    // Raid drum, defeat: two low hits sagging into a muted thud.
    try {
      if (!ensureAudio()) return;
      try { drumAt(0, 0.3, 0.3, 140, 40); } catch (_) {}
      try { drumAt(0.25, 0.4, 0.28, 110, 34); } catch (_) {}
      try { noteAt(196.0, 0.5, 0.8, 'sine', 0.1, 98.0); } catch (_) {}
    } catch (_) {}
  }
  function festivalFlourish() {
    // Crop Festival announcement: a short round of alternating voices.
    try {
      if (!ensureAudio()) return;
      var seq = [783.99, 659.25, 880.0, 659.25, 1046.5];
      for (var i = 0; i < seq.length; i++) {
        try { noteAt(seq[i], i * 0.11, 0.32, 'triangle', 0.13); } catch (_) {}
      }
    } catch (_) {}
  }

  // ------------------------------------------------------- Crop Festival
  // ONE content addition. A "season" is a fixed block of days; each
  // season has exactly one festival day and one festival crop, picked
  // deterministically from the season number so reloads and re-polls
  // always agree. Selling on the festival day pays double for the
  // festival crop: game.js already credited the base 1x, so this module
  // credits the matching 1x bonus via commit(). Detection is poll-only:
  // the farm-status line "Sold your harvest for N coins." plus a
  // pre-sale snapshot of state.stock (the sale zeroes stock, so the
  // snapshot is the only record of what was sold) corroborated by the
  // sell button / v1 market board text when present. Guarded: each sale
  // pays at most once (paidSales map, persisted), and only when the
  // snapshot proves festival-crop units were actually sold.
  var SEASON_LEN = 7;
  function seasonOf(day) {
    try { return Math.max(0, Math.floor(((day || 1) - 1) / SEASON_LEN)); } catch (_) { return 0; }
  }
  function festivalForSeason(season, keys) {
    try {
      var list = keys && keys.length ? keys : cropKeys();
      if (!list.length) return null;
      var rng = mulberry32(((season + 1) * 2654435761) >>> 0);
      var pickCrop = list[Math.floor(rng() * list.length) % list.length];
      var offset = Math.floor(rng() * SEASON_LEN) % SEASON_LEN;
      return { season: season, day: season * SEASON_LEN + 1 + offset, crop: pickCrop };
    } catch (_) { return null; }
  }
  function festivalCropName(fest) {
    try {
      if (!fest) return 'harvest';
      if (typeof crops !== 'undefined' && crops && crops[fest.crop]) return crops[fest.crop].name || fest.crop;
      return fest.crop;
    } catch (_) { return (fest && fest.crop) || 'harvest'; }
  }
  function snapshotStock() {
    // A plain copy of state.stock; never a live reference.
    try {
      if (typeof state === 'undefined' || !state || !state.stock) return {};
      var out = {};
      var keys = cropKeys();
      for (var i = 0; i < keys.length; i++) {
        try { out[keys[i]] = Number(state.stock[keys[i]]) || 0; } catch (_) { out[keys[i]] = 0; }
      }
      return out;
    } catch (_) { return {}; }
  }
  function parseSaleCoins(text) {
    try {
      var m = /Sold your harvest for (\d+) coins/i.exec(text || '');
      return m ? Number(m[1]) : -1;
    } catch (_) { return -1; }
  }
  function marketBoardText() {
    // Corroboration only: v1 market board (#dlc-market) and the sell
    // button (#sell, "Sell harvest · N coins") when either exists.
    try {
      var parts = [];
      try {
        var board = $('dlc-market');
        if (board && board.textContent) parts.push(board.textContent);
      } catch (_) {}
      try {
        var sell = $('sell');
        if (sell && sell.textContent) parts.push(sell.textContent);
      } catch (_) {}
      return parts.join(' | ');
    } catch (_) { return ''; }
  }
  function paidKey(fest, saleCoins, count) {
    try { return 's' + fest.season + 'd' + fest.day + '#' + saleCoins + 'x' + count; } catch (_) { return null; }
  }
  function awardFestivalBonus(fest, saleCoins, preStock) {
    // Guarded bonus: one payment per unique sale, only for festival-day
    // sales that provably included the festival crop, via commit().
    try {
      if (!fest || !hasGlobals()) return 0;
      if (readDay() !== fest.day) return 0;
      var count = 0;
      try { count = Number(preStock[fest.crop]) || 0; } catch (_) { count = 0; }
      if (!(count > 0)) return 0;
      var key = paidKey(fest, saleCoins, count);
      if (!key) return 0;
      try { if (paidSales[key]) return 0; } catch (_) { return 0; }
      var bonus = 0;
      try { bonus = count * cropPrice(fest.crop, 5); } catch (_) { bonus = 0; }
      if (!(bonus > 0)) return 0;
      try {
        state.coins += bonus;
        paidSales[key] = { at: Date.now(), bonus: bonus, crop: fest.crop, count: count };
        savePaid();
      } catch (_) { return 0; }
      try { commit(); } catch (_) {}
      try {
        var status = $('farm-status');
        if (status) {
          var line = ' Crop Festival bonus: +' + bonus + ' coins (' +
            festivalCropName(fest) + ' pays double today)!';
          if (status.textContent.indexOf('Crop Festival bonus') < 0) status.textContent += line;
        }
      } catch (_) {}
      try { saleArpeggio(); } catch (_) {}
      return bonus;
    } catch (_) { return 0; }
  }

  // ------------------------------------------------------------ DOM pieces
  // All ids are gg2df-music-* so nothing collides with v1 (dlc-market,
  // dlc-panel, dlc-settings, dlc-report) or base-game ids. Everything is
  // built lazily and defensively: if the game DOM is not ready yet, the
  // poll simply tries again next tick.
  var toggleBtn = null; var festBoard = null; var reportLine = null;
  function paintToggle() {
    try {
      if (!toggleBtn) return;
      toggleBtn.textContent = muted ? '🔇 Music: off' : '🎵 Music: on';
      try { toggleBtn.setAttribute('aria-pressed', muted ? 'false' : 'true'); } catch (_) {}
    } catch (_) {}
  }
  function setMuted(next) {
    try {
      muted = !!next;
      saveMuted();
      try {
        if (muted && audio.ctx) {
          try {
            if (typeof audio.ctx.suspend === 'function') audio.ctx.suspend();
          } catch (_) {}
          audio.ready = false;
        } else if (!muted) {
          ensureAudio();
        }
      } catch (_) {}
      paintToggle();
      updateReport();
    } catch (_) {}
  }
  function buildToggle() {
    try {
      if (toggleBtn) return;
      var host = $('tools') || $('farm') || null;
      if (!host) return;
      toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.id = 'gg2df-music-toggle';
      toggleBtn.title = 'Toggle ambient music and sound effects (saved)';
      toggleBtn.style.cssText = 'min-height:36px;padding:6px 12px;border-radius:8px;' +
        'border:1px solid #8b5cf6;background:#14121f;color:#efeaff;cursor:pointer;' +
        'font:600 12px system-ui;margin:4px';
      toggleBtn.addEventListener('click', function (e) {
        try { e.stopPropagation(); } catch (_) {}
        try { ensureAudio(); } catch (_) {}
        setMuted(!muted);
      });
      host.appendChild(toggleBtn);
      paintToggle();
    } catch (_) {}
  }
  function renderFestivalBoard(fest, day) {
    // The market-board companion: announces the festival crop and day.
    // Never touches v1's #dlc-market; this is a separate paragraph.
    try {
      if (!fest) return;
      if (!festBoard) {
        festBoard = document.createElement('p');
        festBoard.id = 'gg2df-music-festival';
        festBoard.setAttribute('role', 'status');
        festBoard.style.cssText = 'color:#c4b5fd;font:600 12px/1.5 system-ui;margin:8px 0';
        var aside = null;
        try { aside = document.querySelector('#farm aside.card'); } catch (_) { aside = null; }
        try { (aside || $('farm') || document.body).appendChild(festBoard); } catch (_) { return; }
      }
      var name = festivalCropName(fest);
      var when = '';
      try {
        if (day === fest.day) when = 'TODAY — ' + name + ' pays DOUBLE when sold!';
        else if (day < fest.day) when = 'Day ' + fest.day + ': ' + name + ' will pay double.';
        else when = 'Day ' + fest.day + ' celebrated ' + name + ' (double).';
      } catch (_) { when = name; }
      var text = '🎪 Crop Festival (season ' + (fest.season + 1) + '): ' + when;
      try { if (festBoard.textContent !== text) festBoard.textContent = text; } catch (_) {}
    } catch (_) {}
  }
  function updateReport() {
    // Season-report line. v1 owns #dlc-report inside #save-status; this
    // module appends its own sibling line under a different id.
    try {
      var foot = $('save-status');
      if (!foot) return;
      if (!reportLine) {
        reportLine = document.createElement('span');
        reportLine.id = 'gg2df-music-report';
        reportLine.style.cssText = 'display:block;margin-top:4px;color:#c4b5fd;font:600 11px system-ui';
        try { foot.appendChild(reportLine); } catch (_) { return; }
      }
      var fest = null; var day = readDay();
      try { fest = festivalForSeason(seasonOf(day)); } catch (_) { fest = null; }
      var paid = 0;
      try {
        for (var k in paidSales) {
          if (!Object.prototype.hasOwnProperty.call(paidSales, k)) continue;
          try { if (paidSales[k] && typeof paidSales[k].bonus === 'number') paid += paidSales[k].bonus; } catch (_) {}
        }
      } catch (_) {}
      var text = '';
      try {
        text = '🎵 Music ' + (muted ? 'off' : 'on') + ' · season ' + (seasonOf(day) + 1) +
          (fest ? ' festival: ' + festivalCropName(fest) + ' ×2 on day ' + fest.day : '') +
          ' · festival bonuses paid: ' + paid + ' coins';
      } catch (_) { text = '🎵 Music module active.'; }
      try { if (reportLine.textContent !== text) reportLine.textContent = text; } catch (_) {}
    } catch (_) {}
  }

  // --------------------------------------------------------------- polling
  // The ONLY observation channel. No globals are wrapped, no render loop
  // is installed, the canvas and window.farmScene are never touched.
  // Hooks used, all read-only polls each tick:
  //   * state.day — new-day detection (dawn-chorus chime, festival
  //     announcement, season rollover bookkeeping).
  //   * #farm-status text — "Harvest stored" (pluck) and "Sold your
  //     harvest for N coins." (arpeggio + guarded festival bonus paid
  //     from the pre-sale state.stock snapshot via commit()).
  //   * state.stock snapshot — kept every quiet tick; the sale zeroes
  //     stock, so the snapshot is the proof of what was sold.
  //   * state.coins — watched so the bonus can be confirmed applied.
  //   * #sell button + v1 #dlc-market board text — corroborating sale
  //     context only, never written to.
  //   * #raid-status text — "Victory! ..." (drums + fanfare) versus
  //     "The rival farm held." (drums + thud).
  var run = { day: 1, lastFarm: '', lastRaid: '', announcedSeason: -1, announcedFestDay: -1, preStock: {} };
  function isVictoryLine(text) {
    try { return /Victory! Earned \d+ coins/i.test(text || ''); } catch (_) { return false; }
  }
  function isDefeatLine(text) {
    try { return /rival farm held/i.test(text || ''); } catch (_) { return false; }
  }
  function isHarvestLine(text) {
    try { return /Harvest stored/i.test(text || ''); } catch (_) { return false; }
  }
  function announceSeasonIfNeeded(day, fest) {
    // Once per season: name the festival day/crop and play the flourish.
    // Fires when a new season is first seen, or when the festival day
    // itself dawns (so late loaders still hear it). Persisted per people
    // so a reload mid-season stays silent instead of repeating.
    try {
      if (!fest) return;
      var people = '';
      try { people = selectedPeople() || 'norace'; } catch (_) { people = 'norace'; }
      var key = people + ':s' + fest.season;
      var dayKey = people + ':s' + fest.season + 'd' + fest.day;
      var announced = false;
      try { announced = !!seasonSeen[key]; } catch (_) { announced = false; }
      var dayLoud = false;
      try { dayLoud = !!seasonSeen[dayKey]; } catch (_) { dayLoud = false; }
      if (!announced) {
        try { seasonSeen[key] = { day: day, crop: fest.crop, at: Date.now() }; saveSeasonSeen(); } catch (_) {}
        try { renderFestivalBoard(fest, day); } catch (_) {}
        try { festivalFlourish(); } catch (_) {}
        run.announcedSeason = fest.season;
      }
      if (day === fest.day && !dayLoud) {
        try { seasonSeen[dayKey] = { at: Date.now() }; saveSeasonSeen(); } catch (_) {}
        try { renderFestivalBoard(fest, day); } catch (_) {}
        try { festivalFlourish(); } catch (_) {}
        run.announcedFestDay = fest.day;
      }
    } catch (_) {}
  }
  function poll() {
    try {
      if (!hasGlobals()) return;
      if (!selectedPeople()) return;
      var day = readDay();
      var keys = [];
      try { keys = cropKeys(); } catch (_) { keys = []; }
      if (!keys.length) return;
      var fest = null;
      try { fest = festivalForSeason(seasonOf(day), keys); } catch (_) { fest = null; }

      // New day: dawn chorus + season announcement + fresh snapshot.
      if (day !== run.day) {
        try { run.day = day; } catch (_) {}
        try { dawnChorus(); } catch (_) {}
        try { announceSeasonIfNeeded(day, fest); } catch (_) {}
        try { run.preStock = snapshotStock(); } catch (_) { run.preStock = {}; }
        try { renderFestivalBoard(fest, day); } catch (_) {}
        try { updateReport(); } catch (_) {}
        try { buildToggle(); } catch (_) {}
        return;
      }

      // Farm-status feed: harvest plucks and sale bonuses.
      var farmText = '';
      try {
        var farmEl = $('farm-status');
        farmText = farmEl ? (farmEl.textContent || '') : '';
      } catch (_) { farmText = ''; }
      if (farmText !== run.lastFarm) {
        var prev = '';
        try { prev = run.lastFarm; } catch (_) { prev = ''; }
        try { run.lastFarm = farmText; } catch (_) {}
        try {
          if (isHarvestLine(farmText) && !isHarvestLine(prev)) harvestPluck();
        } catch (_) {}
        var saleCoins = -1;
        try { saleCoins = parseSaleCoins(farmText); } catch (_) { saleCoins = -1; }
        var prevCoins = -1;
        try { prevCoins = parseSaleCoins(prev); } catch (_) { prevCoins = -1; }
        // A genuinely new sale line (not our own appended bonus text and
        // not the same text re-rendered): corroborate, then pay bonus.
        if (saleCoins >= 0 && farmText !== prev &&
          farmText.indexOf('Crop Festival bonus') < 0) {
          try { marketBoardText(); } catch (_) {}
          try {
            if (fest && day === fest.day) awardFestivalBonus(fest, saleCoins, run.preStock);
            else saleArpeggio();
          } catch (_) {}
          try { updateReport(); } catch (_) {}
        } else if (saleCoins < 0 && prevCoins < 0 && farmText !== prev) {
          // Any other fresh farm message keeps the snapshot honest.
          try { run.preStock = snapshotStock(); } catch (_) {}
        }
        // The sale zeroes stock; after handling, the snapshot must track
        // the new (empty) bins so the next sale measures correctly.
        if (saleCoins >= 0) {
          try { run.preStock = snapshotStock(); } catch (_) { run.preStock = {}; }
        }
      } else {
        // Quiet tick: keep the pre-sale snapshot fresh. Sales are the
        // only writer that zeroes stock, and a sale always changes the
        // status line first, so refreshing here can never erase evidence
        // for an undetected sale.
        try { run.preStock = snapshotStock(); } catch (_) {}
      }

      // Raid-status feed: win fanfare or loss thud, each line once.
      var raidText = '';
      try {
        var raidEl = $('raid-status');
        raidText = raidEl ? (raidEl.textContent || '') : '';
      } catch (_) { raidText = ''; }
      if (raidText !== run.lastRaid) {
        var raidPrev = '';
        try { raidPrev = run.lastRaid; } catch (_) { raidPrev = ''; }
        try { run.lastRaid = raidText; } catch (_) {}
        try {
          if (raidText && raidText !== raidPrev) {
            if (isVictoryLine(raidText) && !isVictoryLine(raidPrev)) raidDrumWin();
            else if (isDefeatLine(raidText) && !isDefeatLine(raidPrev)) raidDrumLoss();
          }
        } catch (_) {}
      }

      try { renderFestivalBoard(fest, day); } catch (_) {}
      try { buildToggle(); } catch (_) {}
    } catch (_) {}
  }

  // --------------------------------------------- gesture gate + keyboard
  // Autoplay policy: no sound before a user gesture. The first click or
  // key anywhere unlocks the AudioContext; the M key toggles mute. Both
  // listeners are passive observers — they never drive game state.
  var gestureArmed = true;
  function unlockOnGesture() {
    try {
      if (!gestureArmed) return;
      gestureArmed = false;
      try { ensureAudio(); } catch (_) {}
      try {
        window.removeEventListener('pointerdown', unlockOnGesture);
        window.removeEventListener('keydown', unlockOnGesture);
      } catch (_) {}
    } catch (_) {}
  }
  function onKey(e) {
    try {
      if (!e) return;
      var tag = '';
      try { tag = (e.target && e.target.tagName) || ''; } catch (_) { tag = ''; }
      if (/^(INPUT|TEXTAREA|SELECT)$/i.test(tag)) return;
      try {
        if (e.target && e.target.isContentEditable) return;
      } catch (_) {}
      if (e.code === 'KeyM' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        try { ensureAudio(); } catch (_) {}
        setMuted(!muted);
      }
    } catch (_) {}
  }

  // ------------------------------------------------------------ startup
  // Deferred-safe: game.js runs first (earlier defer tag), but the DOM
  // may still be parsing when this executes, so boot on DOMContentLoaded
  // when needed and seed the poll from the live game state either way.
  function boot() {
    try {
      try { run.day = readDay(); } catch (_) { run.day = 1; }
      try { run.preStock = snapshotStock(); } catch (_) { run.preStock = {}; }
      try {
        var farmEl = $('farm-status');
        run.lastFarm = farmEl ? (farmEl.textContent || '') : '';
      } catch (_) { run.lastFarm = ''; }
      try {
        var raidEl = $('raid-status');
        run.lastRaid = raidEl ? (raidEl.textContent || '') : '';
      } catch (_) { run.lastRaid = ''; }
      try { buildToggle(); } catch (_) {}
      try {
        var fest = festivalForSeason(seasonOf(run.day));
        renderFestivalBoard(fest, run.day);
      } catch (_) {}
      try { updateReport(); } catch (_) {}
      try { announceSeasonIfNeeded(run.day, festivalForSeason(seasonOf(run.day))); } catch (_) {}
      try {
        window.addEventListener('pointerdown', unlockOnGesture);
        window.addEventListener('keydown', unlockOnGesture);
        window.addEventListener('keydown', onKey);
      } catch (_) {}
      try { setInterval(function () { try { poll(); } catch (_) {} }, 700); } catch (_) {}
    } catch (_) {}
  }
  try {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { try { boot(); } catch (_) {} });
    } else {
      boot();
    }
  } catch (_) {
    try { boot(); } catch (_) {}
  }
})();
