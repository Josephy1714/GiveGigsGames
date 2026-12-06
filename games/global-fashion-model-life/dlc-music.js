/* dlc-music.js for global-fashion-model-life. Loads AFTER dlc-systems.js.
 * IIFE, strict, defer-safe. Call-through wraps, silent bail. */
(function () {
'use strict';
var MUSIC_TAG = '[gfml-music] ';
var LS_MUSIC_SETTINGS = 'globalfashion-music-settings';
var LS_MUSIC_ENCORE = 'globalfashion-music-encore';
var LS_MUSIC_STATS = 'globalfashion-music-stats';
var POLL_MS = 600;
var SCHED_MS = 240;
var ENCORE_DAYS = 7;
var ENCORE_RATE = 0.25;
function musicLog(msg) {
  try { if (typeof console !== 'undefined' && console.log) console.log(MUSIC_TAG + msg); } catch (e) {}
}
function musicLoadJSON(key, fallback) {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    var raw = localStorage.getItem(key);
    if (!raw) return fallback;
    var parsed = JSON.parse(raw);
    return (parsed && typeof parsed === 'object') ? parsed : fallback;
  } catch (e) { return fallback; }
}
function musicSaveJSON(key, value) {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) { return false; }
}
function musicEscHtml(value) {
  try {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  } catch (e) { return ''; }
}
function musicClamp(n, lo, hi) {
  try {
    n = Number(n);
    if (!isFinite(n)) return lo;
    if (n < lo) return lo;
    if (n > hi) return hi;
    return n;
  } catch (e) { return lo; }
}
function musicBaseState() {
  try { if (typeof state !== 'undefined' && state) return state; } catch (e) {}
  return null;
}
function musicBaseWrap() {
  try { if (typeof wrap !== 'undefined' && wrap) return wrap; } catch (e) {}
  return null;
}
function musicBasePage() {
  try { if (typeof page !== 'undefined' && typeof page === 'string') return page; } catch (e) {}
  return '';
}
function musicBaseSession() {
  try { if (typeof session !== 'undefined') return session; } catch (e) {}
  return null;
}
function musicSay(text) {
  try { if (typeof say === 'function') { say(text); return true; } } catch (e) {}
  try {
    if (typeof document !== 'undefined') {
      var n = document.getElementById('notice');
      if (n) { n.textContent = String(text); return true; }
    }
  } catch (e2) {}
  return false;
}
function musicDefaultSettings() { return { enabled: true, loungeOn: true, careerOn: true, finaleOn: true }; }
var musicSettings = musicLoadJSON(LS_MUSIC_SETTINGS, musicDefaultSettings());
if (!musicSettings || typeof musicSettings !== 'object') musicSettings = musicDefaultSettings();
if (typeof musicSettings.enabled !== 'boolean') musicSettings.enabled = true;
if (typeof musicSettings.loungeOn !== 'boolean') musicSettings.loungeOn = true;
if (typeof musicSettings.careerOn !== 'boolean') musicSettings.careerOn = true;
if (typeof musicSettings.finaleOn !== 'boolean') musicSettings.finaleOn = true;
function musicPersistSettings() { try { musicSaveJSON(LS_MUSIC_SETTINGS, musicSettings); } catch (e) {} }
function musicDefaultEncore() {
  return { active: false, kind: null, startedDay: 0, daysTotal: ENCORE_DAYS, bonusEarned: 0, seasonsDone: 0, lastWrapKey: '' };
}
var encoreSeason = musicLoadJSON(LS_MUSIC_ENCORE, musicDefaultEncore());
if (!encoreSeason || typeof encoreSeason !== 'object') encoreSeason = musicDefaultEncore();
if (typeof encoreSeason.bonusEarned !== 'number') encoreSeason.bonusEarned = 0;
if (typeof encoreSeason.seasonsDone !== 'number') encoreSeason.seasonsDone = 0;
if (typeof encoreSeason.daysTotal !== 'number' || !(encoreSeason.daysTotal > 0)) encoreSeason.daysTotal = ENCORE_DAYS;
function musicPersistEncore() { try { musicSaveJSON(LS_MUSIC_ENCORE, encoreSeason); } catch (e) {} }
function musicDefaultStats() { return { loops: 0, finales: 0, flops: 0, accents: 0, ducks: 0, encoreHits: 0 }; }
var musicStats = musicLoadJSON(LS_MUSIC_STATS, musicDefaultStats());
if (!musicStats || typeof musicStats !== 'object') musicStats = musicDefaultStats();
function musicPersistStats() { try { musicSaveJSON(LS_MUSIC_STATS, musicStats); } catch (e) {} }
var musicEngine = {
  ctx: null, master: null, musicBus: null, loungeTimer: null,
  step: 0, nextNote: 0, lastMode: 'idle', duckUntil: 0, unlocked: false
};
var LOUNGE_CHORDS = [
  [130.81, 164.81, 196.00, 246.94],
  [116.54, 146.83, 174.61, 220.00],
  [98.00, 123.47, 146.83, 185.00],
  [110.00, 138.59, 164.81, 207.65]
];
var FINALE_ARP = [523.25, 659.25, 783.99, 1046.50, 1318.51];
var FLOP_DROP = [311.13, 261.63, 207.65, 155.56];
function musicCtxHealthy() {
  try {
    if (!musicEngine.ctx) return false;
    if (typeof musicEngine.ctx.state === 'string' && musicEngine.ctx.state === 'suspended') return false;
    return true;
  } catch (e) { return false; }
}
function musicEnsureGraph() {
  try {
    if (musicEngine.ctx && musicEngine.master && musicEngine.musicBus) return true;
    var AC = null;
    try {
      if (typeof window !== 'undefined') AC = window.AudioContext || window.webkitAudioContext;
    } catch (e) {}
    if (!AC) return false;
    if (!musicEngine.ctx) { try { musicEngine.ctx = new AC(); } catch (e2) { return false; } }
    var ctx = musicEngine.ctx;
    if (!ctx) return false;
    try {
      if (!musicEngine.master) {
        musicEngine.master = ctx.createGain();
        musicEngine.master.gain.value = 0.16;
        musicEngine.master.connect(ctx.destination);
      }
    } catch (e3) { return false; }
    try {
      if (!musicEngine.musicBus) {
        musicEngine.musicBus = ctx.createGain();
        musicEngine.musicBus.gain.value = 0.5;
        musicEngine.musicBus.connect(musicEngine.master);
      }
    } catch (e4) { return false; }
    return true;
  } catch (e) { return false; }
}
function musicGestureUnlock() {
  try {
    if (musicEngine.unlocked) return;
    if (!musicSettings.enabled) return;
    if (!musicEnsureGraph()) return;
    var ctx = musicEngine.ctx;
    if (!ctx) return;
    try {
      if (typeof ctx.state === 'string' && ctx.state === 'suspended') {
        var p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      }
    } catch (e) {}
    try {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      g.gain.value = 0.0001;
      osc.connect(g);
      g.connect(musicEngine.musicBus || musicEngine.master);
      try { osc.start(); } catch (e2) {}
      try { osc.stop(ctx.currentTime + 0.03); } catch (e3) {}
    } catch (e4) {}
    musicEngine.unlocked = true;
    musicEngine.nextNote = 0;
  } catch (e) {}
}
function musicAudible() {
  try {
    if (!musicSettings.enabled) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;
    if (!musicEngine.unlocked) return false;
    if (!musicCtxHealthy()) return false;
    return true;
  } catch (e) { return false; }
}
function musicTone(freq, when, dur, type, vol) {
  try {
    if (!musicAudible()) return false;
    var ctx = musicEngine.ctx;
    if (!ctx) return false;
    freq = Number(freq);
    if (!isFinite(freq) || freq <= 0) return false;
    dur = musicClamp(dur, 0.05, 1.6);
    vol = musicClamp(vol, 0.0001, 0.09);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'sine';
    try { osc.frequency.setValueAtTime(freq, when); } catch (e) { return false; }
    try {
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), when + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    } catch (e2) { return false; }
    try { osc.connect(g); g.connect(musicEngine.musicBus); } catch (e3) { return false; }
    try { osc.start(when); } catch (e4) { return false; }
    try { osc.stop(when + dur + 0.05); } catch (e5) {}
    return true;
  } catch (e) { return false; }
}
function musicDuck(ms) {
  try {
    if (!musicEngine.ctx || !musicEngine.musicBus) return false;
    ms = musicClamp(ms || 600, 100, 2500);
    var ctx = musicEngine.ctx;
    var now = 0;
    try { now = ctx.currentTime; } catch (e) { return false; }
    musicEngine.duckUntil = now + ms / 1000;
    try {
      musicEngine.musicBus.gain.cancelScheduledValues(now);
      musicEngine.musicBus.gain.setValueAtTime(0.16, now);
      musicEngine.musicBus.gain.linearRampToValueAtTime(0.5, now + ms / 1000 + 0.35);
    } catch (e2) {}
    try { musicStats.ducks += 1; musicPersistStats(); } catch (e3) {}
    return true;
  } catch (e) { return false; }
}
function musicCareerTier() {
  try {
    var st = musicBaseState();
    if (!st) return 0;
    var cash = Number(st.cash) || 0;
    var fame = Number(st.fame) || 0;
    var tier = 0;
    if (cash >= 800 || fame >= 45) tier = 1;
    if (cash >= 2000 || fame >= 105) tier = 2;
    if (cash >= 5000 || fame >= 230) tier = 3;
    return tier;
  } catch (e) { return 0; }
}
function musicCurrentMode() {
  try {
    var w = musicBaseWrap();
    if (w) return 'finale';
    var s = musicBaseSession();
    if (s) {
      try {
        if (s.type === 'flight') return 'lounge';
        if (s.type === 'social') return 'lounge';
        if (s.job && s.job[1] === 'Runway') return 'runway';
        if (s.job && (s.job[1] === 'Casting' || s.job[1] === 'Shoot')) return 'shoot';
      } catch (e) {}
      return 'session';
    }
    var pg = musicBasePage();
    if (pg === 'Camera') return 'shoot';
    if (pg === 'Career') return 'career';
    return 'lounge';
  } catch (e) { return 'lounge'; }
}
function musicLoungeTick() {
  try {
    if (!musicSettings.enabled || !musicSettings.loungeOn) return;
    if (!musicAudible()) return;
    var ctx = musicEngine.ctx;
    if (!ctx) return;
    var now = 0;
    try { now = ctx.currentTime; } catch (e) { return; }
    if (!musicEngine.nextNote || musicEngine.nextNote < now - 1.5) musicEngine.nextNote = now + 0.06;
    if (musicEngine.nextNote > now + 0.35) return;
    var mode = musicCurrentMode();
    musicEngine.lastMode = mode;
    var chord = LOUNGE_CHORDS[musicEngine.step % LOUNGE_CHORDS.length];
    var when = Math.max(now + 0.02, musicEngine.nextNote);
    var base = mode === 'runway' ? 0.045 : mode === 'shoot' ? 0.038 : 0.032;
    try {
      for (var i = 0; i < chord.length; i++) {
        musicTone(chord[i], when + i * 0.02, 0.9, 'sine', base * (i === 0 ? 1.0 : 0.7));
      }
      if (musicSettings.careerOn) {
        var tier = musicCareerTier();
        if ((mode === 'career' || mode === 'lounge') && tier > 0) {
          var sparkle = [1046.50, 1174.66, 1318.51, 1567.98][(musicEngine.step + tier) % 4];
          musicTone(sparkle, when + 0.28, 0.5, 'triangle', 0.018 + tier * 0.006);
        }
        if (mode === 'runway' && tier >= 1) {
          var hat = [659.25, 783.99, 880.00][musicEngine.step % 3];
          musicTone(hat, when + 0.5, 0.22, 'triangle', 0.02);
        }
      }
    } catch (e2) {}
    musicEngine.step += 1;
    musicEngine.nextNote = when + (mode === 'runway' ? 0.62 : 1.15);
    try { if (musicEngine.step % 8 === 0) { musicStats.loops += 1; musicPersistStats(); } } catch (e3) {}
  } catch (e) {}
}
function musicPhotoshootAccent() {
  try {
    if (!musicSettings.enabled || !musicSettings.finaleOn) return false;
    if (!musicEnsureGraph()) return false;
    if (!musicAudible()) return false;
    var ctx = musicEngine.ctx;
    var now = 0;
    try { now = ctx.currentTime; } catch (e) { return false; }
    musicTone(880.00, now + 0.02, 0.4, 'triangle', 0.035);
    musicTone(1174.66, now + 0.09, 0.5, 'sine', 0.03);
    musicTone(1567.98, now + 0.16, 0.6, 'sine', 0.022);
    try { musicDuck(500); } catch (e2) {}
    try { musicStats.accents += 1; musicPersistStats(); } catch (e3) {}
    return true;
  } catch (e) { return false; }
}
function musicFinaleFanfare(grade, score) {
  try {
    if (!musicSettings.enabled || !musicSettings.finaleOn) return false;
    if (!musicEnsureGraph()) return false;
    if (!musicAudible()) return false;
    var ctx = musicEngine.ctx;
    var now = 0;
    try { now = ctx.currentTime; } catch (e) { return false; }
    var g = String(grade || '');
    var hot = (g === 'S' || g === 'A' || Number(score) >= 80);
    try { musicDuck(hot ? 1400 : 900); } catch (eD) {}
    var i;
    if (hot) {
      for (i = 0; i < FINALE_ARP.length; i++) {
        musicTone(FINALE_ARP[i], now + 0.05 + i * 0.11, 0.55, 'triangle', 0.05);
      }
      try { musicStats.finales += 1; musicPersistStats(); } catch (eS) {}
    } else {
      for (i = 0; i < FLOP_DROP.length; i++) {
        musicTone(FLOP_DROP[i], now + 0.05 + i * 0.17, 0.5, 'sawtooth', 0.022);
      }
      try { musicStats.flops += 1; musicPersistStats(); } catch (eF) {}
    }
    return true;
  } catch (e) { return false; }
}
function musicFlopSting() {
  try { return musicFinaleFanfare('C', 40); } catch (e) { return false; }
}
function musicWrapKey(w) {
  try {
    if (!w) return '';
    return String(w.name || '') + '|' + String(w.score || 0) + '|' + String(w.grade || '');
  } catch (e) { return ''; }
}
function musicJobKindAt(city, index) {
  try {
    if (typeof jobs === 'undefined' || !jobs) return null;
    var list = jobs[city];
    if (!list || !list[index]) return null;
    var kind = list[index][1];
    return (typeof kind === 'string' && kind) ? kind : null;
  } catch (e) { return null; }
}
function musicBestKindForSeason() {
  try {
    var st = musicBaseState();
    if (!st || !st.record) return null;
    var byKind = {};
    try {
      var keys = Object.keys(st.record);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (!k || k.indexOf('social:') === 0) continue;
        var parts = k.split(':');
        if (parts.length < 2) continue;
        var city = parts[0];
        var idx = Number(parts[1]);
        if (!isFinite(idx)) continue;
        var kind = musicJobKindAt(city, idx);
        if (!kind) continue;
        var rec = st.record[k];
        var best = (rec && isFinite(Number(rec.best))) ? Number(rec.best) : 0;
        if (!byKind[kind] || best > byKind[kind].best) {
          byKind[kind] = { kind: kind, best: best, city: city, index: idx };
        }
      }
    } catch (e) {}
    var top = null;
    try {
      var names = Object.keys(byKind);
      for (var j = 0; j < names.length; j++) {
        var cand = byKind[names[j]];
        if (!top || cand.best > top.best) top = cand;
      }
    } catch (e2) {}
    return top;
  } catch (e) { return null; }
}
function musicEncoreDaysLeft() {
  try {
    if (!encoreSeason || !encoreSeason.active) return 0;
    var st = musicBaseState();
    if (!st) return 0;
    var day = Number(st.day) || 0;
    var start = Number(encoreSeason.startedDay) || 0;
    var total = Number(encoreSeason.daysTotal) || ENCORE_DAYS;
    var left = total - (day - start);
    if (!isFinite(left)) return 0;
    return Math.max(0, Math.min(total, left));
  } catch (e) { return 0; }
}
function musicEncoreExpired() {
  try {
    if (!encoreSeason || !encoreSeason.active) return true;
    return musicEncoreDaysLeft() <= 0;
  } catch (e) { return true; }
}
function musicStartEncoreSeason(kind) {
  try {
    var st = musicBaseState();
    if (!st) return false;
    if (typeof kind !== 'string' || !kind) return false;
    var allowed = ['Casting', 'Shoot', 'Fitting', 'Runway', 'Press'];
    if (allowed.indexOf(kind) === -1) return false;
    if (encoreSeason.active && !musicEncoreExpired()) return false;
    encoreSeason.active = true;
    encoreSeason.kind = kind;
    encoreSeason.startedDay = Number(st.day) || 0;
    encoreSeason.daysTotal = ENCORE_DAYS;
    musicPersistEncore();
    try { musicSay('Encore Season: ' + kind + ' bookings pay +25% for ' + ENCORE_DAYS + ' days.'); } catch (e2) {}
    try { musicDuck(700); } catch (e3) {}
    return true;
  } catch (e) { return false; }
}
function musicApplyEncoreBonus(jobKind) {
  try {
    if (!encoreSeason || !encoreSeason.active) return 0;
    if (!jobKind || encoreSeason.kind !== jobKind) return 0;
    if (musicEncoreExpired()) {
      try {
        encoreSeason.active = false;
        encoreSeason.seasonsDone += 1;
        musicPersistEncore();
      } catch (e) {}
      return 0;
    }
    var st = musicBaseState();
    var w = musicBaseWrap();
    if (!st || !w) return 0;
    if (typeof w.fee !== 'number' || !isFinite(w.fee) || w.fee <= 0) return 0;
    if (typeof st.cash !== 'number' || !isFinite(st.cash)) return 0;
    var bonus = Math.round(Number(w.fee) * ENCORE_RATE);
    if (!isFinite(bonus) || bonus <= 0) return 0;
    if (bonus > 5000) bonus = 5000;
    try {
      st.cash += bonus;
      w.fee += bonus;
      w.encoreBonus = bonus;
      w.encoreKind = jobKind;
      encoreSeason.bonusEarned += bonus;
      musicStats.encoreHits += 1;
      musicPersistEncore();
      musicPersistStats();
    } catch (e2) { return 0; }
    try {
      if (typeof persist === 'function') persist('Encore Season +' + bonus + ' on ' + jobKind + '.');
      else musicSay('Encore Season bonus: +$' + bonus + ' (' + jobKind + ').');
    } catch (e3) {
      try { musicSay('Encore Season bonus: +$' + bonus + ' (' + jobKind + ').'); } catch (e4) {}
    }
    return bonus;
  } catch (e) { return 0; }
}
function musicWrapGlobalChain(name, factory) {
  try {
    if (typeof window === 'undefined') return false;
    var orig = null;
    try { orig = window[name]; } catch (e) { orig = null; }
    if (typeof orig === 'undefined' || orig === null) {
      try {
        if (typeof eval === 'function') orig = (0, eval)('typeof ' + name + '!=="undefined"?' + name + ':null');
      } catch (e2) { orig = null; }
    }
    if (typeof orig !== 'function') return false;
    var replacement = null;
    try { replacement = factory(orig); } catch (e3) { return false; }
    if (typeof replacement !== 'function') return false;
    try { replacement.musicWrapped = name; } catch (e4) {}
    try { replacement.dlcWrapped = replacement.dlcWrapped || orig.dlcWrapped; } catch (e5) {}
    try { window[name] = replacement; } catch (e6) { return false; }
    return true;
  } catch (e) { return false; }
}
function musicEnsureCss() {
  try {
    if (typeof document === 'undefined') return false;
    if (document.getElementById('gfm-music-css')) return true;
    var s = document.createElement('style');
    s.id = 'gfm-music-css';
    s.textContent = '#gfm-music-toggle{position:fixed;right:12px;bottom:12px;z-index:9994;width:44px;height:44px;border-radius:50%;border:1px solid #7dd3fc;background:#0f172a;color:#e0f2fe;font-size:19px;cursor:pointer}' +
      '#gfm-music-toggle[aria-pressed="false"]{opacity:0.6}' +
      '#gfm-music-panel{position:fixed;right:12px;bottom:64px;z-index:9994;width:260px;max-width:86vw;background:#0f172a;color:#e0f2fe;border:1px solid #7dd3fc;border-radius:12px;padding:12px;font-size:13px}' +
      '#gfm-music-reportline{margin-top:10px;font-size:12px}' +
      '#gfm-music-encore{margin-top:10px;border:1px solid #7dd3fc;border-radius:10px;padding:10px}';
    document.head.appendChild(s);
    return true;
  } catch (e) { return false; }
}
function musicToggleEnabled() {
  try {
    musicSettings.enabled = !musicSettings.enabled;
    musicPersistSettings();
    try {
      if (!musicSettings.enabled && musicEngine.ctx) {
        try { musicEngine.musicBus.gain.value = 0.5; } catch (e) {}
      }
    } catch (e2) {}
    try { musicRefreshToggle(); } catch (e3) {}
    try {
      if (musicSettings.enabled) {
        musicGestureUnlock();
        musicSay('House music on: lounge loop, career layer, finale cues.');
      } else {
        musicSay('House music off. Game sound is unchanged.');
      }
    } catch (e4) {}
    return musicSettings.enabled;
  } catch (e) { return false; }
}
function musicRefreshToggle() {
  try {
    if (typeof document === 'undefined') return false;
    var b = document.getElementById('gfm-music-toggle');
    if (!b) return false;
    try {
      b.textContent = musicSettings.enabled ? '\u266A' : '\u266A\u0338';
      b.title = musicSettings.enabled ? 'Mute house music (keeps game sound)' : 'Unmute house music';
      b.setAttribute('aria-pressed', musicSettings.enabled ? 'true' : 'false');
      b.setAttribute('aria-label', 'Toggle house music');
    } catch (e) {}
    return true;
  } catch (e) { return false; }
}
function musicEnsureToggle() {
  try {
    if (typeof document === 'undefined') return false;
    if (document.getElementById('gfm-music-toggle')) { musicRefreshToggle(); return true; }
    musicEnsureCss();
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'gfm-music-toggle';
    b.addEventListener('click', function () {
      try { musicGestureUnlock(); } catch (e) {}
      try { musicToggleEnabled(); } catch (e2) {}
      try { musicInjectWrapExtras(); } catch (e3) {}
    });
    document.body.appendChild(b);
    musicRefreshToggle();
    return true;
  } catch (e) { return false; }
}
function musicReportLineHtml() {
  try {
    var st = musicBaseState();
    var cash = 0; var fame = 0;
    try { if (st) { cash = Number(st.cash) || 0; fame = Number(st.fame) || 0; } } catch (e) {}
    var tier = musicCareerTier();
    var layer = tier >= 3 ? 'Headliner strings' : tier === 2 ? 'Editorial sparkle' : tier === 1 ? 'Working-model lift' : 'New-face lounge';
    var encTxt = 'no encore season';
    try {
      if (encoreSeason.active) {
        encTxt = 'Encore ' + String(encoreSeason.kind) + ' +' + Math.round(ENCORE_RATE * 100) + '% · ' + musicEncoreDaysLeft() + 'd left · +$' + Number(encoreSeason.bonusEarned || 0);
      } else {
        var b = musicBestKindForSeason();
        if (b) encTxt = 'next encore: ' + b.kind + ' (' + b.best + '%)';
      }
    } catch (e2) {}
    var onTxt = musicSettings.enabled ? 'house music on' : 'house music off';
    return '<div id="gfm-music-reportline"><small>' + musicEscHtml(onTxt) + ' · ' + musicEscHtml(layer) + ' · $' + cash + ' / ' + fame + ' rep · ' + musicEscHtml(encTxt) + ' · <button type="button" id="gfm-music-report-toggle">toggle music</button></small></div>';
  } catch (e) { return ''; }
}
function musicInjectWrapExtras() {
  try {
    if (typeof document === 'undefined') return false;
    var panelEl = null;
    try { if (typeof panel !== 'undefined' && panel) panelEl = panel; } catch (eP) {}
    if (!panelEl) panelEl = document.getElementById('panel');
    if (!panelEl) return false;
    var holder = panelEl.querySelector('.fields');
    if (!holder) holder = panelEl;
    try {
      var old = document.getElementById('gfm-music-reportline');
      if (old && old.parentNode) old.parentNode.removeChild(old);
    } catch (eR) {}
    try {
      var oldE = document.getElementById('gfm-music-encore');
      if (oldE && oldE.parentNode) oldE.parentNode.removeChild(oldE);
    } catch (eE) {}
    var w = musicBaseWrap();
    if (!w) return false;
    try {
      var div = document.createElement('div');
      div.innerHTML = musicReportLineHtml();
      var node = div.firstChild;
      if (node) holder.appendChild(node);
      var tgl = document.getElementById('gfm-music-report-toggle');
      if (tgl) tgl.addEventListener('click', function () {
        try { musicGestureUnlock(); } catch (e) {}
        try { musicToggleEnabled(); } catch (e2) {}
        try { musicInjectWrapExtras(); } catch (e3) {}
      });
    } catch (eD) {}
    try {
      var offer = musicEncoreOfferHtml();
      if (offer) {
        var od = document.createElement('div');
        od.innerHTML = offer.html;
        var onode = od.firstChild;
        if (onode) holder.appendChild(onode);
        var btn = document.getElementById('gfm-music-encore-btn');
        if (btn) btn.addEventListener('click', function () {
          try {
            if (musicStartEncoreSeason(offer.kind)) { musicInjectWrapExtras(); }
          } catch (e) {}
        });
      } else if (encoreSeason.active) {
        var ad = document.createElement('div');
        ad.id = 'gfm-music-encore';
        ad.innerHTML = '<p class="eyebrow">Encore Season live</p><p class="muted">' + musicEscHtml(String(encoreSeason.kind)) + ' pays +' + Math.round(ENCORE_RATE * 100) + '% · ' + musicEncoreDaysLeft() + 'd left · earned $' + Number(encoreSeason.bonusEarned || 0) + '</p>';
        holder.appendChild(ad);
      }
    } catch (eO) {}
    return true;
  } catch (e) { return false; }
}
function musicEncoreOfferHtml() {
  try {
    if (encoreSeason.active && !musicEncoreExpired()) return null;
    var st = musicBaseState();
    if (!st) return null;
    var best = musicBestKindForSeason();
    if (!best || !best.kind) return null;
    if (typeof best.best !== 'number' || best.best < 55) return null;
    var key = '';
    try {
      var w = musicBaseWrap();
      key = musicWrapKey(w) + '>' + best.kind;
    } catch (e) {}
    if (encoreSeason.lastWrapKey === key) return null;
    return {
      kind: best.kind,
      html: '<div id="gfm-music-encore"><p class="eyebrow">Encore Season offer</p>' +
        '<h3 style="margin:4px 0">Replay your strength: ' + musicEscHtml(best.kind) + '</h3>' +
        '<p class="muted" style="margin:0">Season best ' + best.best + '% · opt-in encore week pays +' + Math.round(ENCORE_RATE * 100) + '% on every ' + musicEscHtml(best.kind) + ' booking for ' + ENCORE_DAYS + ' days. Score-safe: only the payout line changes.</p>' +
        '<div class="gfm-music-row"><button type="button" id="gfm-music-encore-btn">Start encore week: ' + musicEscHtml(best.kind) + ' +25%</button></div></div>'
    };
  } catch (e) { return null; }
}
var musicLastKind = null;
function musicCaptureKind() {
  try {
    var s = musicBaseSession();
    if (s && s.job && s.job[1]) { musicLastKind = String(s.job[1]); return musicLastKind; }
  } catch (e) {}
  return musicLastKind;
}
function musicWrapFinishJob() {
  try {
    var has = false;
    try { has = (typeof finishJob !== 'undefined' && typeof window !== 'undefined' && typeof window.finishJob === 'function') || (typeof finishJob === 'function'); } catch (e) { has = false; }
    if (!has && typeof window !== 'undefined') { try { has = typeof window.finishJob === 'function'; } catch (e2) {} }
    if (!has) return false;
    return musicWrapGlobalChain('finishJob', function (original) {
      return function () {
        var kindBefore = null;
        try { kindBefore = musicCaptureKind(); } catch (e) {}
        if (!kindBefore) {
          try {
            var wb = musicBaseWrap();
            if (wb && wb.encoreKind) kindBefore = String(wb.encoreKind);
          } catch (eW) {}
        }
        var heldKind = null;
        try {
          var s = musicBaseSession();
          if (s && s.job && s.job[1]) heldKind = String(s.job[1]);
          else if (kindBefore) heldKind = kindBefore;
          else if (musicLastKind) heldKind = musicLastKind;
        } catch (eS) {}
        var ret = null;
        try { ret = original.apply(this, arguments); } catch (eCall) { throw eCall; }
        try {
          var w = musicBaseWrap();
          var kind = heldKind;
          if (!kind && w && w.kind) kind = String(w.kind);
          if (!kind && w && w.encoreKind) kind = String(w.encoreKind);
          if (kind && encoreSeason.active) {
            var paid = musicApplyEncoreBonus(kind);
            if (paid > 0) {
              try {
                if (typeof render === 'function') render();
                else if (typeof wrapPanel === 'function') wrapPanel();
              } catch (eR) {}
              try { musicInjectWrapExtras(); } catch (eI) {}
            }
            try {
              if (musicEncoreExpired() && encoreSeason.active) {
                encoreSeason.active = false;
                encoreSeason.seasonsDone += 1;
                musicPersistEncore();
                try { musicSay('Encore Season closed. Total encore pay: $' + Number(encoreSeason.bonusEarned || 0) + '.'); } catch (eC) {}
              }
            } catch (eX) {}
          }
        } catch (eB) {}
        return ret;
      };
    });
  } catch (e) { return false; }
}
function musicWrapWrapPanelFn() {
  try {
    var has = false;
    try { has = (typeof wrapPanel !== 'undefined'); } catch (e) {}
    if (!has && typeof window !== 'undefined') { try { has = typeof window.wrapPanel === 'function'; } catch (e2) {} }
    if (!has) return false;
    return musicWrapGlobalChain('wrapPanel', function (original) {
      return function () {
        var ret = null;
        try { ret = original.apply(this, arguments); } catch (eCall) { throw eCall; }
        try {
          var w = musicBaseWrap();
          if (w && typeof w.score === 'number') {
            if (w.grade === 'S' || w.grade === 'A' || w.score >= 80) {
              try { musicFinaleFanfare(w.grade, w.score); } catch (eF) {}
            } else if (w.score < 55) {
              try { musicFlopSting(); } catch (eS) {}
            } else {
              try { musicFinaleFanfare(w.grade, w.score); } catch (eM) {}
            }
          }
          try {
            if (w && w.encoreBonus) musicDuck(900);
            else musicDuck(350);
          } catch (eD) {}
        } catch (eA) {}
        try { musicInjectWrapExtras(); } catch (eI) {}
        try {
          if (w) {
            var wk = null;
            try { wk = musicBaseWrap(); } catch (eW) {}
            if (wk) encoreSeason.lastWrapKey = encoreSeason.lastWrapKey || '';
          }
        } catch (eK) {}
        return ret;
      };
    });
  } catch (e) { return false; }
}
function musicWrapTakePhotoFn() {
  try {
    var has = false;
    try { has = (typeof takePhoto !== 'undefined'); } catch (e) {}
    if (!has && typeof window !== 'undefined') { try { has = typeof window.takePhoto === 'function'; } catch (e2) {} }
    if (!has) return false;
    return musicWrapGlobalChain('takePhoto', function (original) {
      return function () {
        var before = -1;
        try {
          var st = musicBaseState();
          if (st && st.photos) before = st.photos.length;
        } catch (e) {}
        var ret = null;
        try { ret = original.apply(this, arguments); } catch (eCall) { throw eCall; }
        try {
          var st2 = musicBaseState();
          if (st2 && st2.photos && st2.photos.length > before) {
            musicPhotoshootAccent();
          }
        } catch (e2) {}
        return ret;
      };
    });
  } catch (e) { return false; }
}
function musicNoteRenderKind() {
  try { musicCaptureKind(); } catch (e) {}
  return true;
}
function musicBindGestures() {
  try {
    if (typeof document === 'undefined') return false;
    var once = function () { try { musicGestureUnlock(); } catch (e) {} };
    try { document.addEventListener('pointerdown', once, { passive: true }); } catch (e) {
      try { document.addEventListener('pointerdown', once); } catch (e2) {}
    }
    try { document.addEventListener('keydown', function (ev) {
      try { musicGestureUnlock(); } catch (e) {}
      try {
        if (!ev || (ev.key !== 'm' && ev.key !== 'M')) return;
        var t = ev.target;
        if (t && t.closest && t.closest('input,select,textarea')) return;
        musicToggleEnabled();
        try { musicInjectWrapExtras(); } catch (eI) {}
      } catch (e2) {}
    }); } catch (e3) {}
    try { document.addEventListener('click', function () { try { musicGestureUnlock(); } catch (e) {} }, true); } catch (e4) {}
    return true;
  } catch (e) { return false; }
}
function musicBindVisibility() {
  try {
    if (typeof document === 'undefined') return false;
    document.addEventListener('visibilitychange', function () {
      try {
        if (document.hidden) {
          if (musicEngine.ctx && typeof musicEngine.ctx.suspend === 'function') {
            try { var p = musicEngine.ctx.suspend(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
          }
        } else {
          if (musicSettings.enabled && musicEngine.unlocked && musicEngine.ctx) {
            try {
              if (typeof musicEngine.ctx.state === 'string' && musicEngine.ctx.state === 'suspended') {
                var q = musicEngine.ctx.resume();
                if (q && q.catch) q.catch(function () {});
              }
            } catch (e2) {}
            musicEngine.nextNote = 0;
          }
        }
      } catch (e3) {}
    });
    return true;
  } catch (e) { return false; }
}
var musicLastPollDay = 0;
var musicLastPollWrap = '';
function musicPollOnce() {
  try {
    var st = musicBaseState();
    if (!st) return;
    try { musicCaptureKind(); } catch (e) {}
    try {
      var day = Number(st.day) || 0;
      if (musicLastPollDay && day !== musicLastPollDay && encoreSeason.active) {
        if (musicEncoreExpired()) {
          encoreSeason.active = false;
          encoreSeason.seasonsDone += 1;
          musicPersistEncore();
          try { musicSay('Encore Season closed at ' + ENCORE_DAYS + ' days. Total encore pay: $' + Number(encoreSeason.bonusEarned || 0) + '.'); } catch (eC) {}
        }
      }
      musicLastPollDay = day;
    } catch (eD) {}
    try {
      var w = musicBaseWrap();
      var key = w ? musicWrapKey(w) : '';
      if (key && key !== musicLastPollWrap) {
        musicLastPollWrap = key;
        try { musicInjectWrapExtras(); } catch (eI) {}
      } else if (!key) {
        musicLastPollWrap = '';
      }
    } catch (eW) {}
    try { musicNoteRenderKind(); } catch (eL) {}
  } catch (e) {}
}
var musicStarted = false;
function musicInit() {
  try {
    if (musicStarted) return false;
    musicStarted = true;
    if (typeof document === 'undefined') return false;
    if (typeof window === 'undefined') return false;
    var st = musicBaseState();
    var hooks = false;
    try {
      hooks = (typeof finishJob !== 'undefined') || (typeof wrapPanel !== 'undefined') || (typeof takePhoto !== 'undefined') || (typeof render !== 'undefined');
    } catch (e) { hooks = false; }
    try {
      if (typeof window !== 'undefined') {
        if (typeof window.finishJob === 'function' || typeof window.wrapPanel === 'function') hooks = true;
      }
    } catch (e2) {}
    if (!st && !hooks) { musicLog('base hooks missing; idle'); return false; }
    try { musicEnsureCss(); } catch (e) {}
    try { musicEnsureToggle(); } catch (e2) {}
    try { musicWrapFinishJob(); } catch (e3) {}
    try { musicWrapWrapPanelFn(); } catch (e4) {}
    try { musicWrapTakePhotoFn(); } catch (e5) {}
    try { musicNoteRenderKind(); } catch (e6) {}
    try { musicBindGestures(); } catch (e7) {}
    try { musicBindVisibility(); } catch (e8) {}
    try { musicLastPollDay = Number(st ? st.day : 0) || 0; } catch (e9) {}
    try {
      setInterval(function () { try { musicPollOnce(); } catch (eI) {} }, POLL_MS);
    } catch (eS) {}
    try {
      setInterval(function () { try { musicLoungeTick(); } catch (eL) {} }, SCHED_MS);
    } catch (eS2) {}
    try {
      if (typeof window !== 'undefined') {
        window.__globalFashionMusic = {
          settings: musicSettings,
          encore: encoreSeason,
          stats: musicStats,
          toggle: function () { try { return musicToggleEnabled(); } catch (e) { return false; } },
          startEncore: function (k) { try { return musicStartEncoreSeason(k); } catch (e) { return false; } },
          version: 1
        };
      }
    } catch (eX) {}
    musicLog('house music ready (lounge + career layer + finale cues, encore season armed)');
    return true;
  } catch (e) { return false; }
}
try {
  if (typeof document !== 'undefined' && document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { try { musicInit(); } catch (e) {} });
  } else {
    musicInit();
  }
} catch (e) {}
})();
