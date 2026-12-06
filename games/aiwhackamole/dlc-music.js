/* aiwhackamole dlc-music.js — adaptive WebAudio music + Combo DJ module.
 * Loads AFTER dlc-systems.js. All hooks guarded, call-through, try/catch,
 * silent bail. Zero assets. Own ns: window.__aiwhackamoleMusic;
 * storage: aiwhackamole-music-*; DOM: aiwm-* + aiwhackamole-music-*.
 */
(function () {
'use strict';
try {
if (typeof window === 'undefined' || typeof document === 'undefined') return;
if (window.__aiwhackamoleMusic) return;
window.__aiwhackamoleMusic = { version: '1.0.0', ready: false };

var PREFIX = 'aiwhackamole-music-';
var DETECT_MS = 250;
var MASTER_GAIN = 0.16;
var MUSIC_GAIN = 0.11;
var SFX_GAIN = 0.20;
var DUCK_DEPTH = 0.35;
var DUCK_MS = 180;

/* ---------- tiny utils (all guarded, never throw) ---------- */
function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
function $(id) { try { return document.getElementById(id) || null; } catch (e) { return null; } }
function clamp(v, lo, hi) { try { v = Number(v); if (!isFinite(v)) return lo; return v < lo ? lo : (v > hi ? hi : v); } catch (e) { return lo; } }
function hasFn(name) { try { return typeof window[name] === 'function'; } catch (e) { return false; } }
function getGlobal(name) { try { if (typeof window[name] !== 'undefined') return window[name]; } catch (e) {} return undefined; }
function numGlobal(name, fb) { try { var v = window[name]; if (typeof v === 'number' && isFinite(v)) return v; } catch (e) {} return fb; }
function isPlayingNow() { try { return !!window.isPlaying; } catch (e) { return false; } }
function dbg() { try { return window.gameDebug || null; } catch (e) { return null; } }

function load(key, fallback) {
  try {
    var raw = window.localStorage.getItem(PREFIX + key);
    if (raw === null || raw === undefined) return fallback;
    return JSON.parse(raw);
  } catch (e) { return fallback; }
}
function save(key, value) {
  try { window.localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) {}
}

/* ---------- settings (own keys only) ---------- */
var settings = { musicOn: true, volume: 0.8 };
try {
  var s0 = load('settings', {});
  if (s0 && typeof s0 === 'object') {
    if (typeof s0.musicOn === 'boolean') settings.musicOn = s0.musicOn;
    if (isFinite(Number(s0.volume))) settings.volume = clamp(Number(s0.volume), 0, 1);
  }
} catch (e) {}
function persistSettings() { try { save('settings', settings); } catch (e) {} }

/* ---------- per-run + lifetime state ---------- */
var life = { pulses: 0, bonus: 0, jingles: 0 };
try {
  var l0 = load('lifetime', {});
  if (l0 && typeof l0 === 'object') {
    if (isFinite(Number(l0.pulses))) life.pulses = Math.max(0, Math.floor(Number(l0.pulses)));
    if (isFinite(Number(l0.bonus))) life.bonus = Math.max(0, Math.floor(Number(l0.bonus)));
    if (isFinite(Number(l0.jingles))) life.jingles = Math.max(0, Math.floor(Number(l0.jingles)));
  }
} catch (e) {}
function persistLife() { try { save('lifetime', life); } catch (e) {} }
var run = { djStreak: 0, nextPulseAt: 10, pulses: 0, bonus: 0, lastScore: 0, lastCombo: 0, lastTime: 60, startedAt: 0 };
function resetRun() {
  try {
    run.djStreak = 0; run.nextPulseAt = 10; run.pulses = 0; run.bonus = 0;
    run.lastScore = cur_score(); run.lastCombo = cur_combo(); run.lastTime = cur_time();
    run.startedAt = Date.now();
  } catch (e) {}
}
function cur_score() { try { var d = dbg(); if (d && typeof d.getScore === 'function') { var v = Number(d.getScore()); if (isFinite(v)) return v; } } catch (e) {} return numGlobal('score', 0); }
function cur_combo() { try { var d = dbg(); if (d && typeof d.getCombo === 'function') { var v = Number(d.getCombo()); if (isFinite(v)) return Math.max(0, v); } } catch (e) {} return Math.max(0, numGlobal('combo', 0)); }
function cur_time() { try { var d = dbg(); if (d && typeof d.getTimeLeft === 'function') { var v = Number(d.getTimeLeft()); if (isFinite(v)) return v; } } catch (e) {} return numGlobal('timeLeft', 60); }
function cur_health() { try { var d = dbg(); if (d && typeof d.getHealth === 'function') { var v = Number(d.getHealth()); if (isFinite(v)) return v; } } catch (e) {} return numGlobal('health', 100); }

/* ---------- styles (aiwm-* only; never touches aiw-dlc-*) ---------- */
var cssText = [
  '.aiwm-dj-banner{position:absolute;top:44px;left:50%;transform:translateX(-50%) scale(1);z-index:1180;pointer-events:none;background:linear-gradient(135deg,rgba(20,8,40,.95),rgba(8,20,40,.95));border:1px solid rgba(251,191,36,.8);color:#fef3c7;font:800 14px/1.4 system-ui,sans-serif;padding:9px 18px;border-radius:12px;box-shadow:0 0 26px rgba(251,191,36,.55);opacity:0;transition:opacity .25s ease,transform .25s ease;text-align:center}',
  '.aiwm-dj-banner.show{opacity:1;transform:translateX(-50%) scale(1.04)}',
  '.aiwm-dj-banner small{display:block;font:600 10px/1.4 system-ui,sans-serif;color:#fcd34d}',
  '.aiwm-music-toggle{position:absolute;bottom:10px;right:10px;z-index:1160;font:700 11px system-ui,sans-serif;background:rgba(15,23,42,.92);color:#e2e8f0;border:1px solid rgba(251,191,36,.55);border-radius:8px;padding:6px 10px;cursor:pointer}',
  '.aiwm-music-toggle[aria-pressed="true"]{border-color:#fbbf24;color:#fef3c7;box-shadow:0 0 12px rgba(251,191,36,.35)}',
  '.aiwm-music-toggle[aria-pressed="false"]{opacity:.75}',
  '.aiwm-music-reportline{margin:8px auto 0;max-width:420px;text-align:left;font:400 12px/1.6 system-ui,sans-serif;color:#fcd34d;background:rgba(30,20,8,.85);border:1px solid rgba(251,191,36,.35);border-radius:10px;padding:8px 14px}',
  '.aiwm-music-reportline b{color:#fff}',
  '.aiwm-vol{position:absolute;bottom:44px;right:10px;z-index:1160;display:flex;gap:4px;align-items:center;background:rgba(15,23,42,.9);border:1px solid rgba(148,163,184,.4);border-radius:8px;padding:4px 8px;font:600 10px system-ui;color:#cbd5e1}',
  '.aiwm-vol button{font:700 11px system-ui;background:#1e293b;color:#fff;border:1px solid #475569;border-radius:6px;padding:2px 8px;cursor:pointer}',
  '@media (prefers-reduced-motion:reduce){.aiwm-dj-banner{transition:none}}'
].join('\n');
safe(function () {
  try {
    if ($('aiwhackamole-music-style')) return;
    var st = document.createElement('style');
    st.id = 'aiwhackamole-music-style';
    st.textContent = cssText;
    document.head.appendChild(st);
  } catch (e) {}
});

/* ---------- DOM: banner / toggle / volume / report line ---------- */
var djBanner = null, djBannerTimer = null;
function ensureBanner() {
  try {
    if (djBanner && djBanner.isConnected) return djBanner;
    var c = $('game-container');
    if (!c) return null;
    djBanner = document.createElement('div');
    djBanner.className = 'aiwm-dj-banner';
    djBanner.id = 'aiwhackamole-music-dj-banner';
    djBanner.setAttribute('aria-live', 'polite');
    c.appendChild(djBanner);
    return djBanner;
  } catch (e) { return null; }
}
function showBanner(title, sub, ms) {
  safe(function () {
    try {
      var b = ensureBanner();
      if (!b) return;
      b.innerHTML = '';
      var t = document.createElement('div');
      t.textContent = String(title).slice(0, 80);
      b.appendChild(t);
      if (sub) {
        var sm = document.createElement('small');
        sm.textContent = String(sub).slice(0, 120);
        b.appendChild(sm);
      }
      b.classList.add('show');
      if (djBannerTimer) { try { clearTimeout(djBannerTimer); } catch (e2) {} }
      djBannerTimer = setTimeout(function () { safe(function () { if (djBanner) djBanner.classList.remove('show'); }); }, ms || 2400);
    } catch (e) {}
  });
}
var musicToggleBtn = null, volBox = null;
function syncToggleBtn() {
  safe(function () {
    try {
      if (musicToggleBtn && musicToggleBtn.isConnected) {
        musicToggleBtn.textContent = settings.musicOn ? 'Music: ON [M]' : 'Music: OFF [M]';
        musicToggleBtn.setAttribute('aria-pressed', settings.musicOn ? 'true' : 'false');
      }
    } catch (e) {}
  });
}
function setMusicOn(on) {
  try {
    settings.musicOn = !!on;
    persistSettings();
    syncToggleBtn();
    try { applyAudibility(); } catch (e) {}
    if (settings.musicOn) { try { ensureEngine(); } catch (e) {} }
  } catch (e) {}
}
function buildMusicControls() {
  safe(function () {
    try {
      var c = $('game-container');
      if (!c || $('aiwhackamole-music-toggle')) return;
      musicToggleBtn = document.createElement('button');
      musicToggleBtn.type = 'button';
      musicToggleBtn.id = 'aiwhackamole-music-toggle';
      musicToggleBtn.className = 'aiwm-music-toggle';
      musicToggleBtn.title = 'Music (M)';
      musicToggleBtn.setAttribute('aria-label', 'Toggle adaptive music');
      musicToggleBtn.addEventListener('click', function () { safe(function () { setMusicOn(!settings.musicOn); toastNote(settings.musicOn ? 'Music on' : 'Music off'); }); });
      c.appendChild(musicToggleBtn);
      volBox = document.createElement('div');
      volBox.className = 'aiwm-vol';
      volBox.id = 'aiwhackamole-music-vol';
      var lab = document.createElement('span');
      lab.id = 'aiwhackamole-music-vol-label';
      lab.textContent = 'Vol ' + Math.round(settings.volume * 100) + '%';
      var minus = document.createElement('button');
      minus.type = 'button'; minus.textContent = '-';
      minus.setAttribute('aria-label', 'Music volume down');
      minus.addEventListener('click', function () { safe(function () { bumpVolume(-0.1); }); });
      var plus = document.createElement('button');
      plus.type = 'button'; plus.textContent = '+';
      plus.setAttribute('aria-label', 'Music volume up');
      plus.addEventListener('click', function () { safe(function () { bumpVolume(0.1); }); });
      volBox.appendChild(lab);
      volBox.appendChild(minus);
      volBox.appendChild(plus);
      c.appendChild(volBox);
      syncToggleBtn();
    } catch (e) {}
  });
}
function bumpVolume(d) {
  try {
    settings.volume = clamp(settings.volume + d, 0, 1);
    persistSettings();
    var lab = $('aiwhackamole-music-vol-label');
    if (lab) lab.textContent = 'Vol ' + Math.round(settings.volume * 100) + '%';
    try { applyAudibility(); } catch (e) {}
  } catch (e) {}
}
function toastNote(msg) {
  safe(function () {
    try {
      var host = null;
      try {
        var c = $('game-container');
        if (c) {
          host = c.querySelector('.aiw-dlc-toast');
          if (!host) {
            host = document.createElement('div');
            host.className = 'aiwm-note-host';
            host.id = 'aiwhackamole-music-notes';
            host.style.cssText = 'position:absolute;top:10px;left:50%;transform:translateX(-50%);z-index:1170;pointer-events:none;display:flex;flex-direction:column;gap:6px;align-items:center';
            c.appendChild(host);
          }
        }
      } catch (e) { host = null; }
      if (!host) return;
      var item = document.createElement('div');
      item.textContent = String(msg).slice(0, 120);
      item.style.cssText = 'background:rgba(8,12,24,.94);border:1px solid rgba(251,191,36,.7);color:#fef3c7;font:700 12px/1.4 system-ui,sans-serif;padding:8px 14px;border-radius:10px';
      host.appendChild(item);
      while (host.children.length > 3) host.removeChild(host.firstChild);
      setTimeout(function () { safe(function () { try { item.remove(); } catch (e) {} }); }, 2000);
    } catch (e) {}
  });
}
function hideMusicReport() {
  safe(function () { try { var r = $('aiwhackamole-music-reportline'); if (r) r.remove(); } catch (e) {} });
}
function renderMusicReport(reason) {
  safe(function () {
    try {
      hideMusicReport();
      var screen = $('TEMPLATE-4weird-game-over-screen');
      if (!screen) return;
      var box = null;
      try { box = screen.querySelector('.TEMPLATE-4weird-overlay-content'); } catch (e) { box = null; }
      if (!box) return;
      var d = document.createElement('div');
      d.className = 'aiwm-music-reportline';
      d.id = 'aiwhackamole-music-reportline';
      var secs = 0;
      try { secs = Math.max(0, Math.round((Date.now() - (run.startedAt || Date.now())) / 1000)); } catch (e) { secs = 0; }
      d.innerHTML = '';
      var b = document.createElement('b');
      b.textContent = 'Combo DJ set';
      d.appendChild(b);
      var sp = document.createElement('span');
      sp.textContent = ' · ' + (reason === 'time' ? 'time up' : 'integrity lost') +
        ' · Pulses: ' + run.pulses + ' (+' + run.bonus + ')' +
        ' · Lifetime: ' + life.pulses + ' pulses (+' + life.bonus + ')' +
        ' · Jingles: ' + life.jingles + ' · Set length: ' + secs + 's' +
        ' · Music: ' + (settings.musicOn ? 'ON' : 'OFF');
      d.appendChild(sp);
      var anchor = $('aiw-dlc-report');
      if (anchor && anchor.parentNode === box) {
        try { box.insertBefore(d, anchor.nextSibling); } catch (e) { box.appendChild(d); }
      } else {
        box.appendChild(d);
      }
    } catch (e) {}
  });
}

/* ---------- adaptive WebAudio engine (zero assets) ---------- */
var AC = null, master = null, musicBus = null, sfxBus = null, duckTimer = null;
var engineOn = false, gestureArmed = false, seqTimer = null, seqStep = 0;
function audioCtor() { try { return window.AudioContext || window.webkitAudioContext || null; } catch (e) { return null; } }
function baseMuted() {
  try {
    var cands = ['isMuted', 'muted', 'audioMuted', 'soundMuted', 'gameMuted'];
    for (var i = 0; i < cands.length; i++) {
      try { if (window[cands[i]] === true) return true; } catch (e) {}
    }
    try {
      var g = dbg();
      if (g && g.isMuted === true) return true;
      if (g && typeof g.muted === 'boolean' && g.muted) return true;
    } catch (e) {}
    try {
      var dlc = window.localStorage.getItem('aiwhackamole-dlc-settings');
      if (dlc && dlc.indexOf('"muted":true') !== -1) return true;
    } catch (e) {}
  } catch (e) {}
  return false;
}
function audible() { try { return settings.musicOn && !baseMuted(); } catch (e) { return false; } }
function ensureEngine() {
  try {
    if (AC) {
      try { if (AC.state === 'suspended') AC.resume().catch(function () {}); } catch (e) {}
      return AC;
    }
    var Ctor = audioCtor();
    if (!Ctor) return null;
    AC = new Ctor();
    master = AC.createGain();
    master.gain.value = MASTER_GAIN * settings.volume;
    try { master.connect(AC.destination); } catch (e) {}
    musicBus = AC.createGain();
    musicBus.gain.value = MUSIC_GAIN;
    try { musicBus.connect(master); } catch (e) {}
    sfxBus = AC.createGain();
    sfxBus.gain.value = SFX_GAIN;
    try { sfxBus.connect(master); } catch (e) {}
    try { if (AC.state === 'suspended') AC.resume().catch(function () {}); } catch (e) {}
    return AC;
  } catch (e) { return null; }
}
function applyAudibility() {
  try {
    if (!AC || !master) return;
    var target = audible() ? MASTER_GAIN * settings.volume : 0.0001;
    try {
      master.gain.cancelScheduledValues(AC.currentTime);
      master.gain.setTargetAtTime(target, AC.currentTime, 0.08);
    } catch (e) { try { master.gain.value = target; } catch (e2) {} }
  } catch (e) {}
}
/* Hidden duck: dip the music bus briefly under every SFX so hits stay clear. */
function duck() {
  safe(function () {
    try {
      if (!AC || !musicBus) return;
      var t = AC.currentTime;
      try {
        musicBus.gain.cancelScheduledValues(t);
        musicBus.gain.setTargetAtTime(MUSIC_GAIN * DUCK_DEPTH, t, 0.015);
      } catch (e) {}
      if (duckTimer) { try { clearTimeout(duckTimer); } catch (e) {} }
      duckTimer = setTimeout(function () {
        safe(function () {
          try {
            if (!AC || !musicBus) return;
            musicBus.gain.setTargetAtTime(MUSIC_GAIN, AC.currentTime, 0.09);
          } catch (e) {}
        });
      }, DUCK_MS);
    } catch (e) {}
  });
}
function armGestureStart() {
  try {
    if (gestureArmed) return;
    gestureArmed = true;
    var wake = function () { safe(function () { try { if (settings.musicOn) ensureEngine(); } catch (e) {} }); };
    try { window.addEventListener('pointerdown', wake, { once: false, passive: true }); } catch (e) { try { window.addEventListener('pointerdown', wake); } catch (e2) {} }
    try { window.addEventListener('keydown', wake, { once: false }); } catch (e) {}
    try { window.addEventListener('touchend', wake, { once: false, passive: true }); } catch (e) {}
  } catch (e) {}
}
/* One enveloped oscillator voice; returns false instead of throwing. */
function voice(dest, type, freq, t0, dur, vol, slideTo) {
  try {
    if (!AC || !dest) return false;
    freq = Number(freq); if (!isFinite(freq) || freq <= 0) return false;
    dur = clamp(Number(dur) || 0.2, 0.03, 2.5); vol = clamp(Number(vol) || 0.2, 0.001, 1);
    var o = AC.createOscillator(), g = AC.createGain();
    try { o.type = type || 'sine'; } catch (e) {}
    try { o.frequency.setValueAtTime(freq, t0); } catch (e) {}
    if (isFinite(Number(slideTo)) && Number(slideTo) > 0) {
      try { o.frequency.exponentialRampToValueAtTime(Number(slideTo), t0 + dur); } catch (e) {}
    }
    try {
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    } catch (e) { try { g.gain.value = vol; } catch (e2) {} }
    try { o.connect(g); g.connect(dest); } catch (e) { return false; }
    try { o.start(t0); o.stop(t0 + dur + 0.05); } catch (e) { return false; }
    return true;
  } catch (e) { return false; }
}
function noiseBurst(t0, dur, vol, hpFreq) {
  try {
    if (!AC || !sfxBus) return false;
    dur = clamp(Number(dur) || 0.12, 0.03, 0.6); vol = clamp(Number(vol) || 0.15, 0.001, 1);
    var len = Math.max(1, Math.floor(AC.sampleRate * dur));
    var buf = AC.createBuffer(1, len, AC.sampleRate);
    var ch = buf.getChannelData(0);
    for (var i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = AC.createBufferSource();
    src.buffer = buf;
    var f = AC.createBiquadFilter();
    try { f.type = 'highpass'; f.frequency.value = hpFreq || 1200; } catch (e) {}
    var g = AC.createGain();
    try { g.gain.value = vol; } catch (e) {}
    try { src.connect(f); f.connect(g); g.connect(sfxBus); } catch (e) { return false; }
    try { src.start(t0); } catch (e) { return false; }
    return true;
  } catch (e) { return false; }
}

/* ---------- patterns: arcade menu loop + adaptive round layer ---------- */
var MENU_CHORDS = [
  [220.00, 277.18, 329.63],
  [174.61, 220.00, 261.63],
  [196.00, 246.94, 293.66],
  [146.81, 174.61, 220.00]
];
var BASS_ROOTS = [55.00, 65.41, 73.42, 49.00];
var ARP_SCALE = [440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66];
var STEP_DUR = 0.22;
function menuChord(step) { try { return MENU_CHORDS[step % MENU_CHORDS.length]; } catch (e) { return MENU_CHORDS[0]; } }
function bassNote(step, urgent) {
  try {
    var r = BASS_ROOTS[step % BASS_ROOTS.length];
    if (urgent) r *= 1.059463;
    return r;
  } catch (e) { return 55; }
}
function arpNote(step, combo) {
  try {
    var bright = clamp(Math.floor(Number(combo) || 0), 0, 8);
    var idx = (step * (bright >= 4 ? 3 : 2) + bright) % ARP_SCALE.length;
    var oct = bright >= 6 ? 2 : 1;
    return ARP_SCALE[idx] * oct;
  } catch (e) { return 440; }
}
function seqTick() {
  safe(function () {
    try {
      if (!AC || !musicBus) return;
      if (!audible()) { seqStep++; return; }
      var playing = isPlayingNow();
      var tl = cur_time(), cb = cur_combo();
      var urgent = playing && tl <= 10;
      var t0 = AC.currentTime + 0.02;
      if (!playing) {
        var chord = menuChord(seqStep >> 3);
        var beat = seqStep % 8;
        if (beat === 0 || beat === 4) {
          try { voice(musicBus, 'triangle', chord[0] / 2, t0, 0.5, 0.5); } catch (e) {}
          try { voice(musicBus, 'sine', chord[1] / 2, t0, 0.5, 0.35); } catch (e) {}
        }
        if (beat % 2 === 0) {
          try { voice(musicBus, 'square', chord[beat % 3], t0, STEP_DUR, 0.10); } catch (e) {}
        }
        if (beat === 2 || beat === 6) {
          try { voice(musicBus, 'sine', chord[2] * 2, t0, 0.18, 0.08); } catch (e) {}
        }
      } else {
        var step = seqStep % 16;
        if (step % 4 === 0) {
          try { voice(musicBus, 'sawtooth', bassNote(step >> 2, urgent), t0, urgent ? 0.20 : 0.32, urgent ? 0.34 : 0.26); } catch (e) {}
        }
        if (step % 2 === 0) {
          try { voice(musicBus, 'triangle', arpNote(step >> 1, cb), t0, urgent ? 0.12 : 0.18, urgent ? 0.22 : 0.15); } catch (e) {}
        }
        if (urgent && step % 2 === 1) {
          try { noiseBurst(t0, 0.05, 0.10, 4000); } catch (e) {}
        }
        if (step === 0 || step === 8) {
          var ch2 = menuChord(step >> 3);
          try { voice(musicBus, 'sine', ch2[0], t0, 0.4, 0.10); } catch (e) {}
        }
      }
      seqStep++;
    } catch (e) { try { seqStep++; } catch (e2) {} }
  });
}
function startSequencer() {
  safe(function () {
    try {
      if (seqTimer || engineOn) return;
      engineOn = true;
      seqTimer = setInterval(function () { try { seqTick(); } catch (e) {} }, Math.round(STEP_DUR * 1000));
    } catch (e) {}
  });
}
function stopSequencer() {
  safe(function () {
    try {
      if (seqTimer) { clearInterval(seqTimer); seqTimer = null; }
      engineOn = false;
    } catch (e) {}
  });
}

/* ---------- synthesized SFX: good-whack pop / bad-whack buzz / round jingle ---------- */
function sfxPop(combo) {
  safe(function () {
    try {
      if (!ensureEngine()) return;
      if (!audible()) return;
      duck();
      var t0 = AC.currentTime + 0.01;
      var lift = 1 + clamp(Number(combo) || 0, 0, 8) * 0.06;
      try { voice(sfxBus, 'square', 520 * lift, t0, 0.09, 0.5, 980 * lift); } catch (e) {}
      try { voice(sfxBus, 'sine', 1040 * lift, t0 + 0.03, 0.12, 0.30); } catch (e) {}
      try { noiseBurst(t0, 0.06, 0.12, 2500); } catch (e) {}
    } catch (e) {}
  });
}
function sfxBuzz() {
  safe(function () {
    try {
      if (!ensureEngine()) return;
      if (!audible()) return;
      duck();
      var t0 = AC.currentTime + 0.01;
      try { voice(sfxBus, 'sawtooth', 160, t0, 0.28, 0.5, 90); } catch (e) {}
      try { voice(sfxBus, 'sawtooth', 113, t0 + 0.02, 0.26, 0.35, 70); } catch (e) {}
      try { noiseBurst(t0, 0.10, 0.08, 700); } catch (e) {}
    } catch (e) {}
  });
}
function sfxEscapeBlip() {
  safe(function () {
    try {
      if (!ensureEngine()) return;
      if (!audible()) return;
      duck();
      var t0 = AC.currentTime + 0.01;
      try { voice(sfxBus, 'sine', 620, t0, 0.3, 0.35, 210); } catch (e) {}
    } catch (e) {}
  });
}
function sfxJingle(won) {
  safe(function () {
    try {
      if (!ensureEngine()) return;
      var notes = won ? [523.25, 659.25, 783.99, 1046.50, 1318.51] : [392.00, 329.63, 261.63, 196.00];
      var t0 = AC.currentTime + 0.05;
      var doAud = audible();
      for (var i = 0; i < notes.length; i++) {
        (function (n, k) {
          try {
            setTimeout(function () {
              safe(function () {
                try {
                  if (!AC || !sfxBus) return;
                  if (!audible() && doAud) return;
                  if (!doAud && !audible()) return;
                  duck();
                  voice(sfxBus, 'triangle', n, AC.currentTime + 0.01, 0.34, 0.5);
                  voice(sfxBus, 'sine', n * 2, AC.currentTime + 0.01, 0.22, 0.18);
                } catch (e) {}
              });
            }, k * (won ? 130 : 200));
          } catch (e) {}
        })(notes[i], i);
      }
      try { life.jingles++; persistLife(); } catch (e) {}
    } catch (e) {}
  });
}
function sfxPulseFanfare() {
  safe(function () {
    try {
      if (!ensureEngine()) return;
      if (!audible()) return;
      duck();
      var t0 = AC.currentTime + 0.01;
      var seq = [659.25, 830.61, 987.77, 1318.51];
      for (var i = 0; i < seq.length; i++) {
        try { voice(sfxBus, 'square', seq[i], t0 + i * 0.07, 0.14, 0.28); } catch (e) {}
      }
      try { voice(sfxBus, 'sine', 164.81, t0, 0.4, 0.4); } catch (e) {}
    } catch (e) {}
  });
}

/* ---------- ONE content addition: Combo DJ ----------
 * Every 10th consecutive rogue-AI whack (guarded cumulative streak, since the
 * base combo caps at x5) triggers a +150 score pulse with a banner
 * announcement. Polls score/combo deltas as a second guarded path, so a
 * missed wrapper event still fires exactly once per 10-step.
 */
var DJ_STEP = 10, DJ_PULSE = 150;
var djFiredAt = {};
function addScorePulse(pts, label) {
  safe(function () {
    try {
      var d = dbg();
      if (d && typeof d.setScore === 'function') {
        try { d.setScore(cur_score() + pts); } catch (e) {}
      } else {
        try {
          var el = $('hud-score');
          if (el) el.textContent = String(cur_score() + pts);
        } catch (e) {}
      }
      try { run.bonus += pts; run.pulses++; } catch (e) {}
      try { life.bonus += pts; life.pulses++; persistLife(); } catch (e) {}
      try { showBanner(label + ' +' + pts, 'Combo DJ · streak ' + run.djStreak, 2400); } catch (e) {}
      try { sfxPulseFanfare(); } catch (e) {}
    } catch (e) {}
  });
}
function djHit() {
  safe(function () {
    try {
      if (!isPlayingNow()) return;
      run.djStreak++;
      if (run.djStreak >= run.nextPulseAt && run.nextPulseAt > 0) {
        var step = run.nextPulseAt;
        if (!djFiredAt[step]) {
          djFiredAt[step] = true;
          run.nextPulseAt += DJ_STEP;
          addScorePulse(DJ_PULSE, 'COMBO DJ PULSE x' + step);
        } else {
          run.nextPulseAt += DJ_STEP;
        }
      }
    } catch (e) {}
  });
}
function djMiss() {
  safe(function () {
    try {
      run.djStreak = 0;
      run.nextPulseAt = DJ_STEP;
      djFiredAt = {};
    } catch (e) {}
  });
}
function djPollGuard(comboNow, scoreNow) {
  safe(function () {
    try {
      if (!isPlayingNow()) return;
      var dCombo = comboNow - run.lastCombo;
      var dScore = scoreNow - run.lastScore;
      if (dCombo > 0 && dScore > 0) {
        for (var i = 0; i < dCombo; i++) {
          try {
            run.djStreak++;
            if (run.djStreak >= run.nextPulseAt && !djFiredAt[run.nextPulseAt]) {
              var step = run.nextPulseAt;
              djFiredAt[step] = true;
              run.nextPulseAt += DJ_STEP;
              addScorePulse(DJ_PULSE, 'COMBO DJ PULSE x' + step);
            }
          } catch (e) {}
        }
      } else if (dCombo < 0 && comboNow === 0) {
        try { djMiss(); } catch (e) {}
      }
    } catch (e) {}
  });
}

/* ---------- hooks: triggerWhack / startGame / endGame / updateHealthBar ---------- */
function hookTriggerWhack() {
  safe(function () {
    try {
      var orig = getGlobal('triggerWhack');
      if (typeof orig !== 'function' || window.__aiwhackamoleMusicWhackHooked) return;
      window.__aiwhackamoleMusicWhackHooked = true;
      window.triggerWhack = function (hole, sx, sy) {
        try {
          var type = hole && hole.type;
          orig(hole, sx, sy);
          try {
            if (type === 'bad') {
              try { sfxPop(cur_combo()); } catch (e) {}
              try { djHit(); } catch (e) {}
            } else {
              try { sfxBuzz(); } catch (e) {}
              try { djMiss(); } catch (e) {}
            }
          } catch (e) {}
        } catch (e) {
          try { orig(hole, sx, sy); } catch (e2) {}
        }
      };
    } catch (e) {}
  });
}
function hookLifecycle() {
  safe(function () {
    try {
      var origEnd = getGlobal('endGame');
      if (typeof origEnd === 'function' && !window.__aiwhackamoleMusicEndHooked) {
        window.__aiwhackamoleMusicEndHooked = true;
        window.endGame = function (reason) {
          try {
            var won = (reason === 'time');
            try { sfxJingle(won); } catch (e) {}
            try { stopSequencer(); } catch (e) {}
          } catch (e) {}
          try { origEnd(reason); } catch (e) {}
          try { renderMusicReport(reason); } catch (e) {}
        };
      }
    } catch (e) {}
    safe(function () {
      try {
        var origStart = getGlobal('startGame');
        if (typeof origStart === 'function' && !window.__aiwhackamoleMusicStartHooked) {
          window.__aiwhackamoleMusicStartHooked = true;
          window.startGame = function () {
            var r;
            try {
              r = origStart();
              try {
                resetRun();
                djFiredAt = {};
                hideMusicReport();
                try { ensureEngine(); } catch (e) {}
                try { startSequencer(); } catch (e) {}
                try { applyAudibility(); } catch (e) {}
              } catch (e) {}
              return r;
            } catch (e) {
              try { return origStart(); } catch (e2) {}
            }
          };
        }
      } catch (e) {}
    });
  });
}
function hookHealthDuck() {
  safe(function () {
    try {
      var orig = getGlobal('updateHealthBar');
      if (typeof orig !== 'function' || window.__aiwhackamoleMusicHpHooked) return;
      window.__aiwhackamoleMusicHpHooked = true;
      window.updateHealthBar = function () {
        try { orig(); } catch (e) {}
        try { duck(); } catch (e) {}
      };
    } catch (e) {}
  });
}
var lastEscapeHp = 100;
function detector() {
  safe(function () {
    try {
      var sc = cur_score(), cb = cur_combo(), tl = cur_time(), hp = cur_health();
      var playing = isPlayingNow();
      if (playing && hp < lastEscapeHp) {
        var drop = lastEscapeHp - hp;
        if (drop === 8 || (drop > 0 && cb === 0 && sc === run.lastScore)) {
          try { sfxEscapeBlip(); } catch (e) {}
          try { djMiss(); } catch (e) {}
        }
      }
      lastEscapeHp = hp;
      try { djPollGuard(cb, sc); } catch (e) {}
      if (playing && tl === 10 && run.lastTime !== 10) {
        try { toastNote('10 seconds — finale layer in'); } catch (e) {}
      }
      if (playing && cb >= 4 && run.lastCombo < 4) {
        try { toastNote('Arp brightened — streak x' + cb); } catch (e) {}
      }
      run.lastScore = sc; run.lastCombo = cb; run.lastTime = tl;
    } catch (e) {}
  });
}

/* ---------- low-time heartbeat (urgency layer under the round loop) ---------- */
function lowTimeHeartbeat() {
  safe(function () {
    try {
      if (!ensureEngine() || !audible()) return;
      if (!isPlayingNow() || cur_time() > 10) return;
      duck();
      var t0 = AC.currentTime + 0.01;
      try { voice(sfxBus, 'sine', 72, t0, 0.12, 0.5); } catch (e) {}
      try { voice(sfxBus, 'sine', 68, t0 + 0.16, 0.12, 0.45); } catch (e) {}
    } catch (e) {}
  });
}

/* ---------- keys: M music toggle ---------- */
function hookKeys() {
  safe(function () {
    try {
      if (window.__aiwhackamoleMusicKeysHooked) return;
      window.__aiwhackamoleMusicKeysHooked = true;
      window.addEventListener('keydown', function (e) {
        try {
          if (!e || e.repeat) return;
          if (e.ctrlKey || e.metaKey || e.altKey) return;
          var t = e.target;
          if (t && t.matches && t.matches('input, textarea, select, [contenteditable="true"]')) return;
          if (e.key === 'm' || e.key === 'M') {
            setMusicOn(!settings.musicOn);
            toastNote(settings.musicOn ? 'Music on' : 'Music off');
          }
        } catch (err) {}
      });
    } catch (e) {}
  });
}

/* ---------- tab-hide: suspend sequencer + context, resume on return ---------- */
function hookVisibility() {
  safe(function () {
    try {
      if (window.__aiwhackamoleMusicVisHooked) return;
      window.__aiwhackamoleMusicVisHooked = true;
      document.addEventListener('visibilitychange', function () {
        safe(function () {
          try {
            if (document.hidden) {
              try { if (AC && AC.state === 'running') AC.suspend().catch(function () {}); } catch (e) {}
            } else {
              try { if (AC && settings.musicOn) AC.resume().catch(function () {}); } catch (e) {}
              try { applyAudibility(); } catch (e) {}
            }
          } catch (e) {}
        });
      });
      window.addEventListener('blur', function () {
        safe(function () { try { duck(); } catch (e) {} });
      });
    } catch (e) {}
  });
}
function hookPauseResume() {
  safe(function () {
    try {
      var op = getGlobal('pauseRound');
      if (typeof op === 'function' && !window.__aiwhackamoleMusicPauseHooked) {
        window.__aiwhackamoleMusicPauseHooked = true;
        window.pauseRound = function () {
          try { op(); } catch (e) {}
          try { if (AC && AC.state === 'running') AC.suspend().catch(function () {}); } catch (e) {}
        };
      }
    } catch (e) {}
    safe(function () {
      try {
        var orr = getGlobal('resumeRound');
        if (typeof orr === 'function' && !window.__aiwhackamoleMusicResumeHooked) {
          window.__aiwhackamoleMusicResumeHooked = true;
          window.resumeRound = function () {
            try { orr(); } catch (e) {}
            try { if (AC && settings.musicOn && audible()) AC.resume().catch(function () {}); } catch (e) {}
          };
        }
      } catch (e) {}
    });
  });
}

/* ---------- init (deferred until base globals + container exist) ---------- */
var tries = 0;
function snapshot() {
  safe(function () {
    try {
      run.lastScore = cur_score(); run.lastCombo = cur_combo();
      run.lastTime = cur_time(); lastEscapeHp = cur_health();
    } catch (e) {}
  });
}
function init() {
  tries++;
  var ready = false;
  try {
    ready = (typeof getGlobal('startGame') === 'function') && !!$('game-container');
  } catch (e) { ready = false; }
  if (!ready) {
    if (tries < 120) { try { setTimeout(init, 250); } catch (e) {} }
    return;
  }
  safe(hookTriggerWhack);
  safe(hookLifecycle);
  safe(hookHealthDuck);
  safe(hookKeys);
  safe(hookVisibility);
  safe(hookPauseResume);
  safe(buildMusicControls);
  safe(ensureBanner);
  safe(armGestureStart);
  safe(snapshot);
  safe(function () {
    try {
      if (settings.musicOn) { ensureEngine(); startSequencer(); applyAudibility(); }
    } catch (e) {}
  });
  safe(function () {
    try { setTimeout(function () { safe(hookTriggerWhack); safe(hookLifecycle); safe(hookHealthDuck); safe(hookPauseResume); }, 3000); } catch (e) {}
  });
  try { setInterval(detector, DETECT_MS); } catch (e) {}
  try { setInterval(function () { safe(lowTimeHeartbeat); }, 1000); } catch (e) {}
  try { window.__aiwhackamoleMusic.ready = true; } catch (e) {}
}

/* ---------- public read-only API (own namespace only) ---------- */
try {
  window.__aiwhackamoleMusic.settings = settings;
  window.__aiwhackamoleMusic.toggle = function () { try { setMusicOn(!settings.musicOn); return settings.musicOn; } catch (e) { return false; } };
  window.__aiwhackamoleMusic.isOn = function () { try { return !!settings.musicOn; } catch (e) { return false; } };
  window.__aiwhackamoleMusic.volume = function (v) {
    try {
      if (v === undefined) return settings.volume;
      settings.volume = clamp(Number(v), 0, 1);
      persistSettings();
      try { applyAudibility(); } catch (e) {}
      return settings.volume;
    } catch (e) { return 0; }
  };
  window.__aiwhackamoleMusic.streak = function () { try { return run.djStreak; } catch (e) { return 0; } };
  window.__aiwhackamoleMusic.lifetime = function () { try { return { pulses: life.pulses, bonus: life.bonus, jingles: life.jingles }; } catch (e) { return {}; } };
  window.__aiwhackamoleMusic.heartbeat = function () { try { lowTimeHeartbeat(); } catch (e) {} };
} catch (e) {}

if (document.readyState === 'loading') {
  try { document.addEventListener('DOMContentLoaded', function () { try { setTimeout(init, 350); } catch (e) {} }); } catch (e) {}
} else {
  try { setTimeout(init, 350); } catch (e) {}
}

} catch (e) {}
})();