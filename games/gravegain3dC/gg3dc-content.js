/* GraveGain 3DC — gg3dc-content.js (community DLC draft v1)
 * Hollow Warden elite + bounty board, daily seeded modifier, 8 achievements.
 * Classic script, runs before main.js module. DOM/HUD layer only:
 * main.js is an ES module with closed scope, so hooks attach via
 * MutationObserver + polling on HUD ids (score-val, lives-val, mode-label,
 * campaign-briefing/objective). Never touches engine internals. Silent bail.
 */
(function () {
'use strict';

var DLC_TAG = '[gg3dc-content]';
var STORE_KEY = 'gg3dc_content_v1';
var FEED_ID = 'gg3dc-feed';
var MOD_CHIP_ID = 'gg3dc-mod-chip';
var BOUNTY_CHIP_ID = 'gg3dc-bounty-chip';
var STYLE_ID = 'gg3dc-style';

/* ---------- tiny utils (all guarded) ---------- */
function $(id) {
  try { return document.getElementById(id); } catch (e) { return null; }
}
function clamp(n, lo, hi) {
  n = Number(n);
  if (!isFinite(n)) return lo;
  return n < lo ? lo : (n > hi ? hi : n);
}
function hashStr(s) {
  var h = 2166136261 >>> 0;
  try {
    s = String(s);
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
  } catch (e) { /* ignore */ }
  return h >>> 0;
}
function mulberry32(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function todayKey(d) {
  try {
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  } catch (e) { return '1970-01-01'; }
}
function loadStore() {
  var s = { kills: 0, elites: 0, bounties: 0, deaths: 0, seen: {}, days: {}, best: 0 };
  try {
    var raw = null;
    try { raw = window.localStorage.getItem(STORE_KEY); } catch (e) { raw = null; }
    if (raw) {
      var p = JSON.parse(raw);
      if (p && typeof p === 'object') {
        if (isFinite(+p.kills)) s.kills = +p.kills;
        if (isFinite(+p.elites)) s.elites = +p.elites;
        if (isFinite(+p.bounties)) s.bounties = +p.bounties;
        if (isFinite(+p.deaths)) s.deaths = +p.deaths;
        if (isFinite(+p.best)) s.best = +p.best;
        if (p.seen && typeof p.seen === 'object') s.seen = p.seen;
        if (p.days && typeof p.days === 'object') s.days = p.days;
      }
    }
  } catch (e) { /* corrupted save: keep defaults */ }
  return s;
}
function saveStore(s) {
  try {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { /* private mode */ }
  } catch (e) { /* ignore */ }
}

/* ---------- (a) enemy variant + elite encounter data ---------- */
var WARDEN = {
  id: 'hollow-warden',
  name: 'HOLLOW WARDEN',
  flavor: 'A rogue simulator construct wearing a hollowed soldier shell. Taller silhouette, violet rim-light, slow deliberate strafe, fires paired bolts.',
  statline: { hpMul: 6, speedMul: 0.9, damageMul: 1.5, scoreValue: 5, scrapBonus: 4 },
  tells: ['violet rim-light flicker', 'paired-bolt volley', 'holds high ground', 'ignores cover routes'],
  // Manifestation rule (DOM-layer): the Nth tracked kill of each cycle is the Warden.
  baseEliteEvery: 12
};

var BOUNTY_BOARD = [
  { id: 'b-clear-deck', name: 'DECK SWEEP', need: 6, windowSec: 45, blurb: 'Drop 6 hostiles before the timer burns out.' },
  { id: 'b-warden-mark', name: 'MARK OF THE WARDEN', need: 10, windowSec: 75, blurb: 'Drop 10 hostiles; the Warden stalks the last one.' },
  { id: 'b-flawless', name: 'FLAWLESS PROTOCOL', need: 5, windowSec: 60, blurb: 'Drop 5 hostiles with no death during the window.' },
  { id: 'b-blitz', name: 'BLITZ', need: 8, windowSec: 40, blurb: 'Drop 8 hostiles fast. No room for cover.' }
];

/* ---------- (b) daily seeded modifier table ---------- */
var MODIFIERS = [
  { id: 'mod-warden-nest', name: 'WARDEN NEST', blurb: 'Elites manifest twice as often.', eliteEvery: 6, bountyEvery: 15, bountyNeedAdj: 0, bountyWindowAdj: 0 },
  { id: 'mod-bounty-frenzy', name: 'BOUNTY FRENZY', blurb: 'Bounties post often; windows run short.', eliteEvery: 12, bountyEvery: 10, bountyNeedAdj: -1, bountyWindowAdj: -10 },
  { id: 'mod-iron-sim', name: 'IRON SIM', blurb: 'Bounties demand more, but elites pay double credit.', eliteEvery: 12, bountyEvery: 15, bountyNeedAdj: 2, bountyWindowAdj: 15, eliteCredit: 2 },
  { id: 'mod-quiet-deck', name: 'QUIET DECK', blurb: 'Slow day: generous windows, rare elites.', eliteEvery: 18, bountyEvery: 20, bountyNeedAdj: -1, bountyWindowAdj: 20 },
  { id: 'mod-sniper-moon', name: 'SNIPER MOON', blurb: 'Standard flow under a bright moon. Trust the crosshair.', eliteEvery: 12, bountyEvery: 15, bountyNeedAdj: 0, bountyWindowAdj: 0 },
  { id: 'mod-scrap-tide', name: 'SCRAP TIDE', blurb: 'Salvage runs rich; bounties tick faster.', eliteEvery: 10, bountyEvery: 12, bountyNeedAdj: 0, bountyWindowAdj: 5 }
];
function dailyModifier(dateKey) {
  var idx = 0;
  try {
    var rng = mulberry32(hashStr('gg3dc-daily|' + dateKey));
    idx = Math.floor(rng() * MODIFIERS.length) % MODIFIERS.length;
  } catch (e) { idx = 0; }
  return MODIFIERS[idx] || MODIFIERS[0];
}

/* ---------- (c) achievements (8) ---------- */
var ACHIEVEMENTS = [
  { id: 'first-contact', name: 'FIRST CONTACT', desc: 'Register your first tracked kill.' },
  { id: 'dozen-down', name: 'DOZEN DOWN', desc: 'Track 12 kills in one session.' },
  { id: 'warden-slayer', name: 'WARDEN SLAYER', desc: 'Bring down the Hollow Warden elite.' },
  { id: 'bounty-hunter', name: 'BOUNTY HUNTER', desc: 'Complete a posted bounty.' },
  { id: 'flawless-op', name: 'FLAWLESS OP', desc: 'Complete a bounty with no death in its window.' },
  { id: 'century', name: 'CENTURY', desc: 'Track 100 kills in one session.' },
  { id: 'daily-drill', name: 'DAILY DRILL', desc: 'Track 10 kills under today\'s seeded modifier.' },
  { id: 'persistent', name: 'PERSISTENT', desc: 'Play on 3 different days (DLC active).' }
];

/* ---------- feed + HUD chips (announce layer) ---------- */
function ensureStyle() {
  try {
    if ($(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = '#' + FEED_ID + '{position:fixed;left:12px;bottom:76px;z-index:40;max-width:340px;' +
      'display:flex;flex-direction:column;gap:6px;pointer-events:none;font:12px/1.4 Verdana,sans-serif;}' +
      '#' + FEED_ID + ' .gg3dc-toast{background:rgba(8,10,18,.88);border:1px solid #5865f2;border-left:4px solid #5865f2;' +
      'color:#dfe4ff;padding:7px 10px;border-radius:6px;opacity:1;transition:opacity .6s;}' +
      '#' + FEED_ID + ' .gg3dc-toast.gg3dc-elite{border-color:#a06bff;border-left-color:#a06bff;}' +
      '#' + FEED_ID + ' .gg3dc-toast.gg3dc-gold{border-color:#e8b53a;border-left-color:#e8b53a;}' +
      '#' + FEED_ID + ' .gg3dc-toast.gg3dc-fade{opacity:0;}' +
      '#' + FEED_ID + ' .gg3dc-t{font-weight:700;letter-spacing:.06em;font-size:11px;}' +
      '#' + MOD_CHIP_ID + ',#' + BOUNTY_CHIP_ID + '{margin-left:8px;padding:1px 8px;border:1px solid #5865f2;' +
      'border-radius:10px;font-size:11px;color:#cfd6ff;white-space:nowrap;}';
    document.head.appendChild(st);
  } catch (e) { /* head missing: skip styling, feed still works */ }
}
function ensureFeed() {
  try {
    var feed = $(FEED_ID);
    if (feed) return feed;
    var hud = $('hud');
    feed = document.createElement('div');
    feed.id = FEED_ID;
    feed.setAttribute('aria-live', 'polite');
    if (hud && hud.parentNode) hud.parentNode.insertBefore(feed, hud.nextSibling);
    else if (document.body) document.body.appendChild(feed);
    else return null;
    return feed;
  } catch (e) { return null; }
}
function toast(title, body, cls) {
  try {
    var feed = ensureFeed();
    if (!feed) return;
    var el = document.createElement('div');
    el.className = 'gg3dc-toast' + (cls ? ' ' + cls : '');
    var t = document.createElement('div');
    t.className = 'gg3dc-t';
    t.textContent = String(title);
    el.appendChild(t);
    if (body) {
      var b = document.createElement('div');
      b.textContent = String(body);
      el.appendChild(b);
    }
    feed.appendChild(el);
    while (feed.children.length > 4) feed.removeChild(feed.firstChild);
    window.setTimeout(function () {
      try { el.classList.add('gg3dc-fade'); } catch (e) { /* ignore */ }
      window.setTimeout(function () { try { el.remove(); } catch (e) { /* ignore */ } }, 700);
    }, 5200);
  } catch (e) { /* feed must never throw into the game */ }
}
/* Headline mirror: also surface big events on the campaign briefing line
 * when that HUD block is visible; restore the game's own text afterwards. */
var briefingRestoreTimer = 0;
function announceHeadline(text) {
  try {
    var status = $('campaign-status');
    var briefing = $('campaign-briefing');
    if (!status || !briefing) return;
    if (status.classList.contains('hidden')) return;
    var prev = briefing.textContent;
    briefing.textContent = String(text);
    if (briefingRestoreTimer) window.clearTimeout(briefingRestoreTimer);
    briefingRestoreTimer = window.setTimeout(function () {
      try { if (briefing.textContent === String(text)) briefing.textContent = prev; } catch (e) { /* ignore */ }
    }, 6000);
  } catch (e) { /* ignore */ }
}
function ensureChips(mod) {
  try {
    var top = $('top-bar');
    if (top && !$(MOD_CHIP_ID)) {
      var m = document.createElement('span');
      m.id = MOD_CHIP_ID;
      m.title = mod ? mod.blurb : '';
      m.textContent = 'MOD: ' + (mod ? mod.name : '—');
      top.appendChild(m);
    }
    var bottom = $('bottom-bar');
    if (bottom && !$(BOUNTY_CHIP_ID)) {
      var c = document.createElement('span');
      c.id = BOUNTY_CHIP_ID;
      c.className = 'stat-box';
      c.textContent = 'BOUNTY —';
      bottom.appendChild(c);
    }
  } catch (e) { /* ignore */ }
}
function setBountyChip(text) {
  try {
    var c = $(BOUNTY_CHIP_ID);
    if (c) c.textContent = String(text);
  } catch (e) { /* ignore */ }
}

/* ---------- DLC state + achievement unlock ---------- */
var S = {
  store: loadStore(),
  mod: null,
  dateKey: todayKey(),
  sessionKills: 0,
  sessionElites: 0,
  sessionBounties: 0,
  dailyKills: 0,
  sinceBounty: 0,
  boardIdx: 0,
  bounty: null, // { def, need, have, endsAt, diedAtStart }
  lastScore: -1,
  lastLives: -1,
  deaths: 0,
  booted: false
};
function unlock(id) {
  try {
    var def = null;
    for (var i = 0; i < ACHIEVEMENTS.length; i++) {
      if (ACHIEVEMENTS[i].id === id) { def = ACHIEVEMENTS[i]; break; }
    }
    if (!def || S.store.seen[id]) return;
    S.store.seen[id] = S.dateKey;
    saveStore(S.store);
    toast('ACHIEVEMENT — ' + def.name, def.desc, 'gg3dc-gold');
    announceHeadline('Achievement unlocked: ' + def.name);
  } catch (e) { /* ignore */ }
}
function noteDaily() {
  try {
    if (!S.store.days[S.dateKey]) S.store.days[S.dateKey] = 0;
    S.store.days[S.dateKey]++;
    saveStore(S.store);
    var count = 0;
    for (var k in S.store.days) {
      if (Object.prototype.hasOwnProperty.call(S.store.days, k)) count++;
    }
    if (count >= 3) unlock('persistent');
  } catch (e) { /* ignore */ }
}

/* ---------- bounty engine ---------- */
function pickBountyDef(rngPick) {
  try {
    var idx = S.boardIdx % BOUNTY_BOARD.length;
    S.boardIdx++;
    return BOUNTY_BOARD[idx] || BOUNTY_BOARD[0];
  } catch (e) { return BOUNTY_BOARD[0]; }
}
function postBounty() {
  try {
    if (S.bounty) return;
    var def = pickBountyDef();
    if (!def) return;
    var need = clamp(def.need + (S.mod.bountyNeedAdj || 0), 2, 15);
    var windowSec = clamp(def.windowSec + (S.mod.bountyWindowAdj || 0), 25, 120);
    S.bounty = { def: def, need: need, have: 0, endsAt: Date.now() + windowSec * 1000, diedAtStart: S.deaths };
    toast('BOUNTY POSTED — ' + def.name, def.blurb + ' (' + need + ' kills, ' + windowSec + 's)', '');
    announceHeadline('Bounty posted: ' + def.name + ' — ' + need + ' kills');
    setBountyChip('BOUNTY ' + def.name + ' 0/' + need);
  } catch (e) { S.bounty = null; }
}
function resolveBounty(win) {
  try {
    var b = S.bounty;
    S.bounty = null;
    if (!b) { setBountyChip('BOUNTY —'); return; }
    if (win) {
      S.sessionBounties++;
      S.store.bounties++;
      saveStore(S.store);
      toast('BOUNTY COMPLETE — ' + b.def.name, 'Honorary board credit. Cosmetic — no score change.', 'gg3dc-gold');
      announceHeadline('Bounty complete: ' + b.def.name);
      unlock('bounty-hunter');
      if (S.deaths <= b.diedAtStart) unlock('flawless-op');
    } else {
      toast('BOUNTY EXPIRED — ' + b.def.name, 'The board withdraws the mark.', '');
      setBountyChip('BOUNTY —');
    }
  } catch (e) { try { S.bounty = null; } catch (e2) { /* ignore */ } }
}
function tickBounty() {
  try {
    if (!S.bounty) {
      if (S.sinceBounty >= (S.mod.bountyEvery || 15)) {
        S.sinceBounty = 0;
        postBounty();
      } else {
        setBountyChip('BOUNTY —');
      }
      return;
    }
    var left = Math.max(0, Math.ceil((S.bounty.endsAt - Date.now()) / 1000));
    if (S.bounty.have >= S.bounty.need) { resolveBounty(true); return; }
    if (left <= 0) { resolveBounty(false); return; }
    setBountyChip('BOUNTY ' + S.bounty.def.name + ' ' + S.bounty.have + '/' + S.bounty.need + ' ' + left + 's');
  } catch (e) { /* ignore */ }
}

/* ---------- kill / death hooks (score-val + lives-val polling) ---------- */
function readInt(id, fallback) {
  try {
    var el = $(id);
    if (!el) return fallback;
    var n = parseInt(String(el.textContent).replace(/[^0-9-]/g, ''), 10);
    return isFinite(n) ? n : fallback;
  } catch (e) { return fallback; }
}
function onKill() {
  try {
    S.sessionKills++;
    S.dailyKills++;
    S.sinceBounty++;
    S.store.kills++;
    if (S.sessionKills > S.store.best) S.store.best = S.sessionKills;
    saveStore(S.store);
    if (S.sessionKills === 1) unlock('first-contact');
    if (S.sessionKills === 12) unlock('dozen-down');
    if (S.sessionKills === 100) unlock('century');
    if (S.dailyKills === 10) unlock('daily-drill');
    // Elite manifestation: every eliteEvery-th tracked kill IS the Warden.
    var every = S.mod.eliteEvery || WARDEN.baseEliteEvery;
    if (S.sessionKills % every === 0) {
      S.sessionElites++;
      S.store.elites += (S.mod.eliteCredit || 1);
      saveStore(S.store);
      toast('ELITE DOWN — ' + WARDEN.name,
        'The hollow shell splits open (' + WARDEN.statline.scoreValue + 'x credit, +' +
        WARDEN.statline.scrapBonus + ' scrap myth). Tell: ' + WARDEN.tells[S.sessionElites % WARDEN.tells.length] + '.',
        'gg3dc-elite');
      announceHeadline('Elite down: ' + WARDEN.name + ' (' + S.sessionElites + ' this run)');
      unlock('warden-slayer');
    } else if (S.sessionKills % every === every - 1) {
      toast('WARDEN STIRS', 'Next hostile carries the hollow mark. Make it count.', 'gg3dc-elite');
    }
    if (S.bounty) {
      S.bounty.have++;
      if (S.bounty.have >= S.bounty.need) resolveBounty(true);
    }
  } catch (e) { /* ignore */ }
}
function onDeath() {
  try {
    S.deaths++;
    S.store.deaths++;
    saveStore(S.store);
  } catch (e) { /* ignore */ }
}
function pollCounters() {
  try {
    var score = readInt('score-val', -1);
    if (score >= 0) {
      if (S.lastScore < 0) { S.lastScore = score; }
      else if (score > S.lastScore) {
        var delta = Math.min(score - S.lastScore, 25); // clamp teleport/resets
        S.lastScore = score;
        for (var i = 0; i < delta; i++) onKill();
      } else if (score < S.lastScore) {
        S.lastScore = score; // new run: rebase, keep session totals
      }
    }
    var lives = readInt('lives-val', -1);
    if (lives >= 0) {
      if (S.lastLives < 0) { S.lastLives = lives; }
      else if (lives < S.lastLives) {
        S.lastLives = lives;
        onDeath();
      } else if (lives > S.lastLives) {
        S.lastLives = lives; // new run / extra life: rebase silently
      }
    }
  } catch (e) { /* ignore */ }
}

/* ---------- context watchers: mode / map / run summaries ---------- */
var lastMode = '';
var lastSummaryAt = 0;
function pollContext() {
  try {
    var modeEl = $('mode-label');
    var mode = modeEl ? String(modeEl.textContent) : '';
    if (mode && mode !== lastMode) {
      lastMode = mode;
      if (S.booted && /PLAYER|AUTO|RTS|CAMPAIGN/i.test(mode)) {
        toast('SIM RECONFIGURED', mode + ' · ' + S.mod.name + ' still applies.', '');
      }
    }
    if (S.sessionKills > 0 && S.sessionKills % 25 === 0 && S.sessionKills !== lastSummaryAt) {
      lastSummaryAt = S.sessionKills;
      var unlocked = 0;
      try {
        for (var k in S.store.seen) {
          if (Object.prototype.hasOwnProperty.call(S.store.seen, k)) unlocked++;
        }
      } catch (e) { /* ignore */ }
      toast('RUN SUMMARY — ' + S.sessionKills + ' KILLS',
        S.sessionElites + ' elites · ' + S.sessionBounties + ' bounties · ' +
        unlocked + '/' + ACHIEVEMENTS.length + ' achievements.', '');
    }
  } catch (e) { /* ignore */ }
}

/* ---------- codex overlay (J key): bestiary + board + achievements) ---------- */
var CODEX_ID = 'gg3dc-codex';
var WARDEN_TACTICS = [
  { tell: 'violet rim-light flicker', counter: 'Break line of sight for 2s; the flicker drops when it loses track.' },
  { tell: 'paired-bolt volley', counter: 'Strafe perpendicular, jump on the second muzzle flash.' },
  { tell: 'holds high ground', counter: 'Take the low lane and force it to descend to your crosshair.' },
  { tell: 'ignores cover routes', counter: 'It paths straight: pre-aim the corridor, not the cover.' }
];
function toggleCodex() {
  try {
    var ex = $(CODEX_ID);
    if (ex) { try { ex.remove(); } catch (e) { /* ignore */ } return; }
    var box = document.createElement('div');
    box.id = CODEX_ID;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'GraveGain 3DC content codex');
    var unlocked = 0;
    var achLines = [];
    for (var i = 0; i < ACHIEVEMENTS.length; i++) {
      var got = !!S.store.seen[ACHIEVEMENTS[i].id];
      if (got) unlocked++;
      achLines.push((got ? '[x] ' : '[ ] ') + ACHIEVEMENTS[i].name + ' — ' + ACHIEVEMENTS[i].desc);
    }
    var tacLines = [];
    for (var t = 0; t < WARDEN_TACTICS.length; t++) {
      tacLines.push('- ' + WARDEN_TACTICS[t].tell + ' => ' + WARDEN_TACTICS[t].counter);
    }
    var bountyLine = S.bounty
      ? S.bounty.def.name + ' ' + S.bounty.have + '/' + S.bounty.need
      : 'none posted (next in ' + Math.max(0, (S.mod.bountyEvery || 15) - S.sinceBounty) + ' kills)';
    box.textContent =
      'HOLLOW WARDEN BESTIARY — ' + WARDEN.flavor + ' ' +
      'Statline: HP x' + WARDEN.statline.hpMul + ', speed x' + WARDEN.statline.speedMul +
      ', damage x' + WARDEN.statline.damageMul + '. Tells/counters: ' + tacLines.join(' ') + ' ' +
      'TODAY — ' + S.mod.name + ': ' + S.mod.blurb + ' ' +
      'BOUNTY — ' + bountyLine + '. ' +
      'SESSION — ' + S.sessionKills + ' kills, ' + S.sessionElites + ' elites, ' +
      S.sessionBounties + ' bounties, ' + S.deaths + ' deaths. ' +
      'ACHIEVEMENTS ' + unlocked + '/' + ACHIEVEMENTS.length + ': ' + achLines.join(' ') +
      ' (press J to close)';
    try {
      box.style.cssText = 'position:fixed;right:12px;top:64px;z-index:41;max-width:360px;max-height:60vh;' +
        'overflow:auto;background:rgba(8,10,18,.94);border:1px solid #5865f2;border-radius:8px;' +
        'color:#dfe4ff;font:12px/1.5 Verdana,sans-serif;padding:10px 12px;white-space:pre-wrap;';
      var host = $('hud');
      if (host && host.parentNode) host.parentNode.insertBefore(box, host.nextSibling);
      else if (document.body) document.body.appendChild(box);
    } catch (e) { /* ignore */ }
  } catch (e) { /* ignore */ }
}

/* ---------- campaign-clear watcher ---------- */
var clearToastedFor = '';
function pollCampaignClear() {
  try {
    var obj = $('campaign-objective');
    if (!obj) return;
    var text = String(obj.textContent || '');
    if (/complete|cleared|planetfall|push clear|exercise clear/i.test(text) && text !== clearToastedFor) {
      clearToastedFor = text;
      toast('EXERCISE CLEAR', text + ' — DLC tally: ' + S.sessionKills + ' kills, ' +
        S.sessionElites + ' elites, ' + S.sessionBounties + ' bounties.', 'gg3dc-gold');
    }
  } catch (e) { /* ignore */ }
}

/* ---------- read-only debug status (inspects, never drives) ---------- */
function exposeStatus() {
  try {
    Object.defineProperty(window, '__gg3dc', {
      configurable: true,
      get: function () {
        try {
          return {
            variant: WARDEN.id, modifier: S.mod ? S.mod.id : null, date: S.dateKey,
            kills: S.sessionKills, elites: S.sessionElites, bounties: S.sessionBounties,
            bounty: S.bounty ? { name: S.bounty.def.name, have: S.bounty.have, need: S.bounty.need } : null,
            achievements: S.store.seen
          };
        } catch (e) { return null; }
      }
    });
  } catch (e) { /* redefine blocked: skip */ }
}

/* ---------- boot (retry until HUD exists, then stay silent on failure) ---------- */
var bootTries = 0;
function boot() {
  try {
    bootTries++;
    if (!$('hud') || !$('score-val')) {
      if (bootTries < 40) window.setTimeout(boot, 500); // ~20s of patience
      return; // silent bail afterwards: game DOM never appeared
    }
    S.mod = dailyModifier(S.dateKey);
    ensureStyle();
    ensureFeed();
    ensureChips(S.mod);
    noteDaily();
    pollCounters(); // rebase baselines without counting pre-DLC kills
    // Kill hook: MutationObserver on the score HUD id (safe wrapper layer),
    // plus a 1s polling fallback in case the node is replaced.
    try {
      var scoreEl = $('score-val');
      if (scoreEl && window.MutationObserver) {
        var obs = new MutationObserver(function () { try { pollCounters(); } catch (e) { /* ignore */ } });
        obs.observe(scoreEl, { childList: true, characterData: true, subtree: true });
      }
    } catch (e) { /* observer unavailable: polling covers it */ }
    window.setInterval(function () { try { pollCounters(); } catch (e) { /* ignore */ } }, 1000);
    window.setInterval(function () {
      try { tickBounty(); pollContext(); pollCampaignClear(); } catch (e) { /* ignore */ }
    }, 500);
    try {
      document.addEventListener('keydown', function (ev) {
        try {
          if (!ev || ev.code !== 'KeyJ' || ev.repeat) return;
          var tag = (ev.target && ev.target.tagName) || '';
          if (/INPUT|TEXTAREA/.test(tag)) return; // never steal typing
          toggleCodex();
        } catch (e) { /* ignore */ }
      });
    } catch (e) { /* ignore */ }
    exposeStatus();
    S.booted = true;
    toast('DLC ACTIVE — ' + WARDEN.name + ' STALKS THE DECK',
      'Today: ' + S.mod.name + ' — ' + S.mod.blurb + ' Elites manifest every ' +
      (S.mod.eliteEvery || WARDEN.baseEliteEvery) + ' kills. Bounties post every ' +
      (S.mod.bountyEvery || 15) + ' kills.', 'gg3dc-elite');
  } catch (e) { /* never break the host game */ }
}

try {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
} catch (e) { /* silent bail */ }

})();
