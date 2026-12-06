// DLC Music (v1): adaptive saloon-ambient WebAudio + Golden Vein. Loads AFTER dlc-systems.js.
// Additive: wraps triggerExtend/advanceRound/resetGame/endGame; polls base globals.
// Respects base `isMuted`, starts on user gesture, ducks when the tab is hidden.
// Namespace: window.__treasureHuntersMusic. Storage keys: thunters-music-*.
// DOM ids: thunters-music-* (no collisions with dlc-systems.js).
(function () {
  'use strict';
  try {
    if (window.__treasureHuntersMusic) return;
    window.__treasureHuntersMusic = { version: 1, engine: 'webaudio-saloon', vein: 'golden-vein' };
  } catch (_) { return; }

  // ------------------------------------------------------------ tiny helpers
  function $(id) { try { return document.getElementById(id); } catch (_) { return null; } }
  function num(v, fb) { try { return (typeof v === 'number' && isFinite(v)) ? v : fb; } catch (_) { return fb; } }
  function clamp(v, lo, hi) { try { v = Number(v); if (!isFinite(v)) return lo; return Math.min(hi, Math.max(lo, v)); } catch (_) { return lo; } }
  function pick(arr) { try { if (!arr || !arr.length) return null; return arr[(Math.random() * arr.length) | 0]; } catch (_) { return null; } }

  // Read-only snapshot of base globals (writes use guarded helpers).
  function snap() {
    var s = { stage: 1, value: 0, quota: 2500, timeLeft: 0, active: false, grab: 'swinging', treasures: 0, muted: false };
    try { if (typeof stage !== 'undefined') s.stage = num(stage, 1); } catch (_) {}
    try { if (typeof value !== 'undefined') s.value = num(value, 0); } catch (_) {}
    try { if (typeof quota !== 'undefined') s.quota = num(quota, 2500); } catch (_) {}
    try { if (typeof timeLeft !== 'undefined') s.timeLeft = num(timeLeft, 0); } catch (_) {}
    try { if (typeof gameActive !== 'undefined') s.active = !!gameActive; } catch (_) {}
    try { if (typeof grabberState !== 'undefined') s.grab = String(grabberState); } catch (_) {}
    try { if (typeof treasures !== 'undefined' && treasures && treasures.length) s.treasures = treasures.length; } catch (_) {}
    try { if (typeof isMuted !== 'undefined') s.muted = !!isMuted; } catch (_) {}
    return s;
  }
  function baseMuted() { try { return (typeof isMuted !== 'undefined') && !!isMuted; } catch (_) { return false; } }
  function refreshHUD() { try { if (typeof updateHUD === 'function') updateHUD(); } catch (_) {} }
  function feedText() { try { var f = $('hunters-feed'); return f ? (f.textContent || '') : ''; } catch (_) { return ''; } }
  function setFeed(t) { try { var f = $('hunters-feed'); if (f) f.textContent = t; } catch (_) {} }
  function storeGet(key, fb) {
    try {
      var raw = null;
      try { raw = localStorage.getItem(key); } catch (_) { return fb; }
      if (!raw) return fb;
      var p = JSON.parse(raw);
      return (p && typeof p === 'object') ? p : fb;
    } catch (_) { return fb; }
  }
  function storeSet(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {} }

  var SET_KEY = 'thunters-music-settings-v1';
  var VEIN_KEY = 'thunters-music-vein-v1';
  var settings = { musicOn: true };
  try { settings = Object.assign({ musicOn: true }, storeGet(SET_KEY, {})); } catch (_) {}
  function saveSettings() { try { storeSet(SET_KEY, { musicOn: !!settings.musicOn }); } catch (_) {} }
  var veinTotals = { veins: 0, bonus: 0 };
  try { veinTotals = Object.assign({ veins: 0, bonus: 0 }, storeGet(VEIN_KEY, {})); } catch (_) {}
  function saveVein() { try { storeSet(VEIN_KEY, veinTotals); } catch (_) {} }

  // Golden Vein state: one random remaining treasure is secretly marked per stage;
  // payout is a flat guarded +500 on the 4th capture via polled value deltas.
  var vein = { stage: -1, captures: 0, awarded: false, marked: null, lastValue: 0, lastFeed: '' };
  function veinReset(stageNow, valueNow) {
    try {
      vein.stage = num(stageNow, 1);
      vein.captures = 0;
      vein.awarded = false;
      vein.marked = null;
      vein.lastValue = num(valueNow, 0);
      try { vein.lastFeed = feedText(); } catch (_) { vein.lastFeed = ''; }
    } catch (_) {}
  }
  function veinMarkRandom() {
    try {
      if (vein.marked) return;
      if (typeof treasures === 'undefined' || !treasures || !treasures.length) return;
      var pool = [];
      try {
        for (var i = 0; i < treasures.length; i++) {
          var t = treasures[i];
          if (!t || !t.mesh || t.type === 'mine' || t.type === 'rock') continue;
          if (t.__thuntersVein) continue;
          pool.push(t);
        }
      } catch (_) { return; }
      var lucky = pick(pool);
      if (!lucky) return;
      try { lucky.__thuntersVein = true; } catch (_) {}
      try { lucky.__thuntersVeinAt = Date.now(); } catch (_) {}
      vein.marked = true;
    } catch (_) {}
  }

  // ------------------------------------------------------------ audio engine
  // One AudioContext, three buses (menu/game/sting). Master ~0.2 keeps SFX clear.
  var AC = null, master = null, menuBus = null, gameBus = null, stingBus = null;
  var ducked = false, started = false, noiseBuf = null;
  var MUSIC = { on: !!settings.musicOn, tempo: 92, urgency: 0, grabHeat: 0, bar: 0, step: 0 };
  try { MUSIC.on = settings.musicOn !== false; } catch (_) { MUSIC.on = true; }

  function ac() {
    try {
      if (AC) return AC;
      var Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      AC = new Ctor();
      master = AC.createGain();
      try { master.gain.value = 0.0; } catch (_) {}
      try { master.connect(AC.destination); } catch (_) {}
      menuBus = AC.createGain(); try { menuBus.gain.value = 0.5; menuBus.connect(master); } catch (_) {}
      gameBus = AC.createGain(); try { gameBus.gain.value = 0.0; gameBus.connect(master); } catch (_) {}
      stingBus = AC.createGain(); try { stingBus.gain.value = 0.8; stingBus.connect(master); } catch (_) {}
      try {
        var len = Math.floor(AC.sampleRate * 1.0);
        noiseBuf = AC.createBuffer(1, len, AC.sampleRate);
        var d = noiseBuf.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      } catch (_) { noiseBuf = null; }
      return AC;
    } catch (_) { return null; }
  }
  function resume() {
    try {
      var c = ac();
      if (!c) return;
      if (c.state === 'suspended') { try { c.resume(); } catch (_) {} }
      started = true;
    } catch (_) {}
  }
  // Audibility gate: user toggle ON, base game not muted, tab visible, ctx running.
  function audible() {
    try {
      if (!MUSIC.on) return false;
      if (baseMuted()) return false;
      if (document.hidden) return false;
      if (!AC || AC.state !== 'running') return false;
      return true;
    } catch (_) { return false; }
  }
  function masterTarget() {
    try {
      if (!MUSIC.on || baseMuted()) return 0.0;
      if (document.hidden || ducked) return 0.02; // hidden duck: near-silent bed
      return 0.2;
    } catch (_) { return 0.0; }
  }
  function glideMaster() {
    try {
      if (!AC || !master) return;
      var t = AC.currentTime, v = masterTarget();
      try { master.gain.cancelScheduledValues(t); } catch (_) {}
      try { master.gain.setTargetAtTime(v, t, 0.25); } catch (_) {}
    } catch (_) {}
  }
  function midi(m) { try { return 440 * Math.pow(2, (m - 69) / 12); } catch (_) { return 440; } }

  // Plucked string-ish voice: triangle + fast-decay lowpass, modest peak.
  function pluck(freq, t, dur, peak, dest, type) {
    try {
      if (!AC) return;
      freq = Number(freq); if (!isFinite(freq) || freq <= 0) return;
      var o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter();
      try { o.type = type || 'triangle'; o.frequency.setValueAtTime(freq, t); } catch (_) {}
      try { f.type = 'lowpass'; f.frequency.setValueAtTime(Math.min(5200, freq * 6), t); } catch (_) {}
      try { f.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.5), t + (dur || 0.35)); } catch (_) {}
      try {
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(peak || 0.16, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.35));
      } catch (_) {}
      try { o.connect(f); f.connect(g); g.connect(dest || gameBus); } catch (_) {}
      try { o.start(t); o.stop(t + (dur || 0.35) + 0.05); } catch (_) {}
    } catch (_) {}
  }
  function thump(freq, t, dur, peak, dest) {
    try {
      if (!AC) return;
      var o = AC.createOscillator(), g = AC.createGain();
      try { o.type = 'sine'; o.frequency.setValueAtTime(freq, t); } catch (_) {}
      try { o.frequency.exponentialRampToValueAtTime(Math.max(28, freq * 0.45), t + (dur || 0.22)); } catch (_) {}
      try {
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(peak || 0.22, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.22));
      } catch (_) {}
      try { o.connect(g); g.connect(dest || gameBus); } catch (_) {}
      try { o.start(t); o.stop(t + (dur || 0.22) + 0.05); } catch (_) {}
    } catch (_) {}
  }
  function brush(t, dur, peak, dest, hp) {
    try {
      if (!AC || !noiseBuf) return;
      var s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter();
      try { s.buffer = noiseBuf; s.loop = true; } catch (_) {}
      try { f.type = 'highpass'; f.frequency.value = hp || 5200; } catch (_) {}
      try {
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(peak || 0.05, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.09));
      } catch (_) {}
      try { s.connect(f); f.connect(g); g.connect(dest || gameBus); } catch (_) {}
      try { s.start(t); s.stop(t + (dur || 0.09) + 0.03); } catch (_) {}
    } catch (_) {}
  }

  // ------------------------------------------------------------ progressions
  // Parlour loop C-Am-Dm-G7 (MIDI); gameplay adds stride bass + chops by urgency.
  var SALOON = [
    [48, 52, 55, 59], // C major colour
    [45, 48, 52, 57], // Am7
    [50, 53, 57, 60], // Dm7
    [43, 47, 50, 53]  // G7 colour
  ];
  var LEAD_LICKS = [
    [72, 76, 79, 76, 72], [74, 77, 81, 77, 74], [71, 74, 79, 74, 71],
    [72, 79, 81, 79, 76], [76, 79, 84, 79, 76], [67, 71, 74, 71, 67]
  ];
  var BASSLINE = [36, 36, 33, 33, 38, 38, 31, 31];
  function chordAt(bar) { try { return SALOON[bar % SALOON.length]; } catch (_) { return SALOON[0]; } }
  function lickAt(bar) { try { return LEAD_LICKS[bar % LEAD_LICKS.length]; } catch (_) { return LEAD_LICKS[0]; } }

  // Urgency follows the clock: full time -> lounge (0), last 10s -> driving (1).
  function urgencyFromTime(t) {
    try {
      t = num(t, 35);
      if (t > 22) return 0.0;
      if (t > 14) return 0.35;
      if (t > 8) return 0.65;
      return 1.0;
    } catch (_) { return 0; }
  }
  function tempoFromUrgency(u) { try { return 84 + clamp(u, 0, 1) * 56 + clamp(MUSIC.grabHeat, 0, 1) * 10; } catch (_) { return 92; } }

  function crossfadeBuses(active) {
    try {
      if (!AC) return;
      var t = AC.currentTime;
      var mT = 0.5, gT = 0.0;
      try {
        if (!audible()) { mT = 0.0; gT = 0.0; }
        else if (active) { mT = 0.08; gT = 0.9; }
        else { mT = 0.5; gT = 0.0; }
      } catch (_) {}
      try { menuBus.gain.setTargetAtTime(mT, t, 0.6); } catch (_) {}
      try { gameBus.gain.setTargetAtTime(gT, t, 0.4); } catch (_) {}
    } catch (_) {}
  }

  // Saloon-ambient menu loop: soft parlour plucks + felt-piano-ish lead lick.
  function menuBar(t, bar, spb) {
    try {
      if (!AC || !audible()) return;
      var chord = chordAt(bar), lick = lickAt(bar + 1);
      for (var i = 0; i < chord.length; i++) {
        try { pluck(midi(chord[i]), t + i * 0.06, spb * 1.7, 0.055, menuBus, 'sine'); } catch (_) {}
      }
      try { thump(midi(chord[0] - 12), t, spb * 0.9, 0.07, menuBus); } catch (_) {}
      try { thump(midi(chord[0] - 12), t + spb * 2, spb * 0.9, 0.055, menuBus); } catch (_) {}
      var n = 3 + (bar % 2);
      for (var k = 0; k < n; k++) {
        try {
          var mnote = lick[(bar + k) % lick.length];
          pluck(midi(mnote), t + spb * (1 + k * 0.5), spb * 0.8, 0.038, menuBus, 'triangle');
        } catch (_) {}
      }
      try { brush(t + spb * 1.5, 0.12, 0.012, menuBus, 7000); } catch (_) {}
      try { brush(t + spb * 3.5, 0.12, 0.01, menuBus, 7000); } catch (_) {}
    } catch (_) {}
  }

  // Gameplay layer: stride bass, offbeat chops, urgency hats, grab-heat accents.
  function gameBar(t, bar, spb, urg) {
    try {
      if (!AC || !audible()) return;
      var chord = chordAt(bar);
      var heat = clamp(MUSIC.grabHeat, 0, 1);
      try { thump(midi(BASSLINE[(bar * 2) % BASSLINE.length]), t, spb * 0.42, 0.2, gameBus); } catch (_) {}
      try { thump(midi(BASSLINE[(bar * 2 + 1) % BASSLINE.length]), t + spb * 2, spb * 0.42, 0.17, gameBus); } catch (_) {}
      var chops = urg > 0.6 ? 4 : 2;
      for (var i = 0; i < chops; i++) {
        try {
          var tt = t + spb * (1 + i * (2 / chops) * 2);
          var nn = chord[(bar + i) % chord.length] + 12;
          pluck(midi(nn), tt, spb * 0.32, 0.075 + heat * 0.05, gameBus, 'square');
        } catch (_) {}
      }
      for (var h = 0; h < 4; h++) {
        try {
          var ht = t + spb * h;
          var peak = 0.014 + urg * 0.03 + (h === 1 || h === 3 ? 0.012 : 0);
          brush(ht, 0.07, peak, gameBus, urg > 0.5 ? 4200 : 6000);
        } catch (_) {}
      }
      if (heat > 0.25) {
        try {
          var lick = lickAt(bar);
          var ln = lick[bar % lick.length] + 12;
          pluck(midi(ln), t + spb * 3, spb * 0.5, 0.06 + heat * 0.05, gameBus, 'triangle');
        } catch (_) {}
      }
      if (urg > 0.75) {
        try { thump(58, t + spb * 0.5, 0.14, 0.1, gameBus); thump(58, t + spb * 2.5, 0.14, 0.1, gameBus); } catch (_) {}
      }
    } catch (_) {}
  }

  // ------------------------------------------------------------ one-shots
  // Diamond-capture sparkle arpeggio: bright pentatonic run, short and quiet.
  function stingSparkle() {
    try {
      if (!AC || !audible()) return;
      var t = AC.currentTime + 0.01;
      var run = [81, 84, 88, 91, 93, 96];
      for (var i = 0; i < run.length; i++) {
        try { pluck(midi(run[i]), t + i * 0.055, 0.4, 0.09, stingBus, 'sine'); } catch (_) {}
      }
      try { brush(t, 0.25, 0.02, stingBus, 8000); } catch (_) {}
    } catch (_) {}
  }
  // Mine-detonation boom: sub drop + filtered noise burst, ducked under SFX.
  function stingBoom() {
    try {
      if (!AC || !audible()) return;
      var t = AC.currentTime + 0.01;
      try { thump(110, t, 0.7, 0.26, stingBus); } catch (_) {}
      try {
        if (noiseBuf) {
          var s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter();
          s.buffer = noiseBuf; s.loop = true;
          try { f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); } catch (_) {}
          try { f.frequency.exponentialRampToValueAtTime(90, t + 0.6); } catch (_) {}
          try {
            g.gain.setValueAtTime(0.0001, t);
            g.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
          } catch (_) {}
          try { s.connect(f); f.connect(g); g.connect(stingBus); } catch (_) {}
          try { s.start(t); s.stop(t + 0.7); } catch (_) {}
        }
      } catch (_) {}
      try { MUSIC.grabHeat = 0; } catch (_) {}
    } catch (_) {}
  }
  // Stage-clear fanfare: I–V–I brass-ish triad stabs with a snare brush roll.
  function stingFanfare() {
    try {
      if (!AC || !audible()) return;
      var t = AC.currentTime + 0.01;
      var chords = [[48, 52, 55], [43, 47, 50], [48, 52, 55, 60]];
      for (var c = 0; c < chords.length; c++) {
        try {
          var ct = t + c * 0.22;
          for (var i = 0; i < chords[c].length; i++) {
            pluck(midi(chords[c][i] + 12), ct, 0.55, 0.085, stingBus, 'triangle');
          }
          thump(midi(chords[c][0] - 12), ct, 0.3, 0.14, stingBus);
          brush(ct, 0.1, 0.03, stingBus, 5000);
        } catch (_) {}
      }
      try { pluck(midi(72), t + 0.68, 0.8, 0.08, stingBus, 'sine'); } catch (_) {}
      try { pluck(midi(76), t + 0.78, 0.9, 0.07, stingBus, 'sine'); } catch (_) {}
    } catch (_) {}
  }
  // Grab-rhythm tick: tiny woody knock layered under the claw launch.
  function stingGrabTick(heat) {
    try {
      if (!AC || !audible()) return;
      var t = AC.currentTime + 0.01;
      try { pluck(midi(62 + ((MUSIC.bar % 3) * 2)), t, 0.16, 0.05 + clamp(heat, 0, 1) * 0.04, gameBus, 'square'); } catch (_) {}
      try { brush(t, 0.06, 0.025, gameBus, 6500); } catch (_) {}
    } catch (_) {}
  }
  function stingCaptureBlip(type) {
    try {
      if (!AC || !audible()) return;
      var t = AC.currentTime + 0.01;
      var seq = [67, 71, 74];
      try {
        if (type === 'gold') seq = [67, 72, 76];
        else if (type === 'lead') seq = [64, 67, 72];
        else if (type === 'crate') seq = [65, 69, 72];
        else if (type === 'rock') seq = [55, 58, 60];
      } catch (_) {}
      for (var i = 0; i < seq.length; i++) {
        try { pluck(midi(seq[i]), t + i * 0.06, 0.35, 0.06, stingBus, 'triangle'); } catch (_) {}
      }
    } catch (_) {}
  }

  // ------------------------------------------------------------ schedulers
  var schedTimer = null, nextBarT = 0;
  function ensureScheduler() {
    try {
      if (schedTimer) return;
      schedTimer = setInterval(function () {
        try {
          if (!AC || AC.state !== 'running') return;
          glideMaster();
          if (!audible()) return;
          var s = snap();
          var lookahead = 0.35;
          if (nextBarT < AC.currentTime) {
            try { nextBarT = AC.currentTime + 0.06; } catch (_) { return; }
          }
          while (nextBarT < AC.currentTime + lookahead) {
            try {
              MUSIC.urgency = urgencyFromTime(s.timeLeft);
              MUSIC.tempo = tempoFromUrgency(MUSIC.urgency);
              var spb = 60 / MUSIC.tempo;
              var barLen = spb * 4;
              if (s.active) gameBar(nextBarT, MUSIC.bar, spb, MUSIC.urgency);
              else menuBar(nextBarT, MUSIC.bar, spb);
              MUSIC.bar++;
              nextBarT += barLen;
            } catch (_) { try { nextBarT = AC.currentTime + 0.5; } catch (_) { break; } }
          }
          try { crossfadeBuses(s.active); } catch (_) {}
        } catch (_) {}
      }, 120);
    } catch (_) {}
  }
  // Grab heat decays so the gameplay layer breathes between drops.
  var heatTimer = null;
  function ensureHeatDecay() {
    try {
      if (heatTimer) return;
      heatTimer = setInterval(function () {
        try { MUSIC.grabHeat = clamp(MUSIC.grabHeat - 0.08, 0, 1); } catch (_) {}
      }, 250);
    } catch (_) {}
  }

  // ------------------------------------------------------------ feed observer
  // Feed routing only picks WHICH sting plays; the vein bonus keys off polled
  // `value` deltas + a capture counter, never parsed dollar amounts.
  var lastFeedSeen = '';
  function parseSecured(text) {
    try {
      var m = /Secured\s+([A-Z]+):\s+\+\$([\d,]+)/i.exec(text || '');
      if (!m) return null;
      return { type: String(m[1]).toLowerCase(), shown: Number(String(m[2]).replace(/,/g, '')) || 0 };
    } catch (_) { return null; }
  }
  function noteCapture(type) {
    try {
      vein.captures++;
      MUSIC.grabHeat = clamp(MUSIC.grabHeat + 0.22, 0, 1);
      try { stingCaptureBlip(type); } catch (_) {}
      if (type === 'diamond') { try { stingSparkle(); } catch (_) {} }
      try { updateMusicReport(); } catch (_) {}
      maybeVeinBonus();
    } catch (_) {}
  }
  function noteMine() {
    try {
      MUSIC.grabHeat = 0;
      try { stingBoom(); } catch (_) {}
      try { updateMusicReport(); } catch (_) {}
    } catch (_) {}
  }
  function noteCrateFeed(text) {
    try {
      MUSIC.grabHeat = clamp(MUSIC.grabHeat + 0.18, 0, 1);
      try { stingCaptureBlip('crate'); } catch (_) {}
      try { updateMusicReport(); } catch (_) {}
      maybeVeinBonus();
      // Count crate resolutions as captures too (they bank value/time/turbo).
      try { vein.captures++; } catch (_) {}
      maybeVeinBonus();
    } catch (_) {}
  }

  // Golden Vein: flat +500 on the 4th capture; once per stage, run-only, delta>0.
  function maybeVeinBonus() {
    try {
      if (vein.awarded) return;
      var s = snap();
      if (!s.active) return;
      if (vein.captures < 4) return;
      var delta = 0;
      try { delta = num(value, 0) - num(vein.lastValue, 0); } catch (_) { return; }
      if (!(delta > 0)) return;
      vein.awarded = true;
      var BONUS = 500, before = 0;
      try { before = num(value, 0); } catch (_) {}
      try {
        if (typeof value !== 'undefined') value = before + BONUS;
      } catch (_) { try { vein.awarded = false; return; } catch (_) { return; } }
      try { refreshHUD(); } catch (_) {}
      try { vein.lastValue = num(value, 0); } catch (_) {}
      try {
        veinTotals.veins++;
        veinTotals.bonus += BONUS;
        saveVein();
      } catch (_) {}
      try {
        var cur = feedText();
        setFeed(cur + '  ✨ Golden Vein +$' + BONUS + '!');
      } catch (_) {}
      try { toastVein(BONUS); } catch (_) {}
      try { stingSparkle(); } catch (_) {}
      try { updateMusicReport(); } catch (_) {}
    } catch (_) {}
  }
  function pollVeinAndFeed() {
    try {
      var s = snap();
      // Keep the secret mark present: one random remaining treasure per stage.
      try { if (s.active && !vein.marked) veinMarkRandom(); } catch (_) {}
      var text = '';
      try { text = feedText(); } catch (_) {}
      if (text !== lastFeedSeen) {
        try {
          var wasActive = s.active;
          var prev = lastFeedSeen;
          lastFeedSeen = text;
          vein.lastFeed = text;
          if (!wasActive && text.indexOf('Secured') === -1 && text.indexOf('MINE') === -1 && text.indexOf('Mystery Crate') === -1) {
            // idle chatter; still track value baseline below
          } else if (/MINE DETONATED/i.test(text)) {
            noteMine();
          } else if (text.indexOf('Mystery Crate') !== -1) {
            if (text !== prev) noteCrateFeed(text);
          } else {
            var got = parseSecured(text);
            if (got) noteCapture(got.type);
          }
        } catch (_) { try { lastFeedSeen = text; } catch (_) {} }
      }
      // Baseline tracks polled value so the vein bonus keys off real deltas.
      try { vein.lastValue = num(value, 0); } catch (_) {}
      // Slowly re-mark if the marked treasure was hauled away mid-stage.
      try {
        if (s.active && vein.marked) {
          var still = false;
          if (typeof treasures !== 'undefined' && treasures) {
            for (var i = 0; i < treasures.length; i++) {
              try { if (treasures[i] && treasures[i].__thuntersVein) { still = true; break; } } catch (_) {}
            }
          }
          if (!still && !vein.awarded && vein.captures < 2) {
            try { vein.marked = null; } catch (_) {}
            veinMarkRandom();
          }
        }
      } catch (_) {}
    } catch (_) {}
  }
  var pollTimer = null;
  function ensurePoll() {
    try {
      if (pollTimer) return;
      pollTimer = setInterval(function () {
        try { pollVeinAndFeed(); } catch (_) {}
        try { pollStageClear(); } catch (_) {}
        try { glideMaster(); } catch (_) {}
      }, 250);
    } catch (_) {}
  }

  // Fanfare on first #upgrade-screen sighting per stage (advanceRound re-arms).
  var fanfareStage = -1;
  function upgradeVisible() {
    try {
      var el = $('upgrade-screen');
      if (!el) return false;
      if (el.classList && el.classList.contains('hidden')) return false;
      var cs = null;
      try { cs = window.getComputedStyle(el); } catch (_) {}
      if (cs && cs.display === 'none') return false;
      return true;
    } catch (_) { return false; }
  }
  function pollStageClear() {
    try {
      var s = snap();
      if (!upgradeVisible()) return;
      if (fanfareStage === s.stage) return;
      fanfareStage = s.stage;
      try { stingFanfare(); } catch (_) {}
      try { MUSIC.grabHeat = clamp(MUSIC.grabHeat + 0.3, 0, 1); } catch (_) {}
    } catch (_) {}
  }

  // ------------------------------------------------------------ music UI
  var musicBtn = null, musicReport = null, veinToastWrap = null;
  function hostEl() {
    try {
      var c = $('TEMPLATE-4weird-gameCanvas');
      if (c && c.parentElement) return c.parentElement;
    } catch (_) {}
    try { return document.body; } catch (_) { return null; }
  }
  function toastVein(bonus) {
    try {
      var host = hostEl();
      if (!host) return;
      if (!veinToastWrap) {
        veinToastWrap = document.createElement('div');
        veinToastWrap.setAttribute('aria-live', 'polite');
        try {
          veinToastWrap.style.position = 'absolute';
          veinToastWrap.style.left = '12px';
          veinToastWrap.style.bottom = '52px';
          veinToastWrap.style.zIndex = '30';
          veinToastWrap.style.display = 'flex';
          veinToastWrap.style.flexDirection = 'column';
          veinToastWrap.style.gap = '8px';
          veinToastWrap.style.maxWidth = 'min(320px, 70%)';
          veinToastWrap.style.pointerEvents = 'none';
        } catch (_) {}
        try { host.appendChild(veinToastWrap); } catch (_) { return; }
      }
      var el = document.createElement('div');
      try {
        el.style.background = 'rgba(2,6,23,0.92)';
        el.style.border = '1px solid #facc15';
        el.style.borderRadius = '10px';
        el.style.color = '#fefce8';
        el.style.padding = '8px 12px';
        el.style.font = '600 12px/1.4 system-ui';
        el.style.pointerEvents = 'auto';
        el.style.boxShadow = '0 6px 24px rgba(0,0,0,0.45)';
      } catch (_) {}
      try { el.textContent = '✨ Golden Vein! +$' + bonus + ' seam bonus (4th capture).'; } catch (_) {}
      try { veinToastWrap.appendChild(el); } catch (_) {}
      try {
        while (veinToastWrap.children.length > 2) veinToastWrap.removeChild(veinToastWrap.firstChild);
      } catch (_) {}
      try { setTimeout(function () { try { el.remove(); } catch (_) {} }, 3600); } catch (_) {}
    } catch (_) {}
  }
  function reportText() {
    try {
      var s = snap();
      var mode = s.active ? (s.timeLeft <= 8 ? 'final-countdown' : (s.timeLeft <= 22 ? 'driving' : 'lounge')) : 'saloon-menu';
      var veinBit = vein.awarded ? ('vein paid (stage ' + vein.stage + ')') : ('vein ' + Math.min(vein.captures, 4) + '/4 (stage ' + vein.stage + ')');
      var muteBit = baseMuted() ? 'base-muted' : 'base-live';
      var onBit = MUSIC.on ? 'music-on' : 'music-off';
      return '🎵 Saloon radio: ' + onBit + ' · ' + mode + ' · ' + veinBit + ' · ' + muteBit +
        ' · lifetime veins ' + (veinTotals.veins || 0) + ' (+$' + (veinTotals.bonus || 0) + ')';
    } catch (_) { return '🎵 Saloon radio'; }
  }
  function updateMusicReport() {
    try { if (musicReport) musicReport.textContent = reportText(); } catch (_) {}
  }
  function paintMusicBtn() {
    try {
      if (!musicBtn) return;
      musicBtn.textContent = MUSIC.on ? '🎵 Music: on' : '🎵 Music: off';
      musicBtn.setAttribute('aria-pressed', MUSIC.on ? 'true' : 'false');
    } catch (_) {}
  }
  function setMusicOn(on) {
    try {
      MUSIC.on = !!on;
      settings.musicOn = !!on;
      saveSettings();
      try { paintMusicBtn(); } catch (_) {}
      try { updateMusicReport(); } catch (_) {}
      try {
        if (MUSIC.on) { resume(); ensureScheduler(); }
        glideMaster();
        crossfadeBuses(snap().active);
      } catch (_) {}
    } catch (_) {}
  }
  function buildMusicUI() {
    try {
      if (musicBtn || musicReport) return;
      var host = hostEl();
      if (!host) return;
      var bar = document.createElement('div');
      try {
        bar.style.position = 'absolute';
        bar.style.left = '12px';
        bar.style.bottom = '12px';
        bar.style.zIndex = '30';
        bar.style.display = 'flex';
        bar.style.gap = '6px';
        bar.style.alignItems = 'center';
        bar.style.maxWidth = 'min(460px, 92%)';
      } catch (_) {}
      musicBtn = document.createElement('button');
      try {
        musicBtn.type = 'button';
        musicBtn.id = 'thunters-music-toggle';
        musicBtn.title = 'Toggle adaptive saloon music (M)';
        musicBtn.setAttribute('aria-label', 'Toggle adaptive saloon music');
        musicBtn.style.minHeight = '32px';
        musicBtn.style.padding = '4px 10px';
        musicBtn.style.borderRadius = '8px';
        musicBtn.style.border = '1px solid #facc15';
        musicBtn.style.background = 'rgba(2,6,23,0.85)';
        musicBtn.style.color = '#fefce8';
        musicBtn.style.font = '600 11px system-ui';
        musicBtn.style.cursor = 'pointer';
      } catch (_) {}
      try {
        musicBtn.addEventListener('click', function (e) {
          try { if (e && e.stopPropagation) e.stopPropagation(); } catch (_) {}
          try { resume(); } catch (_) {}
          setMusicOn(!MUSIC.on);
        });
      } catch (_) {}
      musicReport = document.createElement('div');
      try {
        musicReport.id = 'thunters-music-report';
        musicReport.setAttribute('aria-live', 'polite');
        musicReport.style.color = '#fde68a';
        musicReport.style.font = '400 11px/1.5 system-ui';
        musicReport.style.textShadow = '0 1px 6px rgba(0,0,0,0.8)';
      } catch (_) {}
      try { bar.appendChild(musicBtn); } catch (_) {}
      try { bar.appendChild(musicReport); } catch (_) {}
      try { host.appendChild(bar); } catch (_) {}
      try { paintMusicBtn(); } catch (_) {}
      try { updateMusicReport(); } catch (_) {}
    } catch (_) {}
  }

  // ------------------------------------------------------------ hooks
  // Guarded wrappers returning the original result.
  function hook(name, fn) {
    try {
      var orig = null;
      try { orig = window[name]; } catch (_) { return; }
      if (typeof orig !== 'function') return;
      window[name] = function () {
        try { return fn.apply(null, [orig].concat([].slice.call(arguments))); }
        catch (_) {
          try { return orig.apply(window, arguments); } catch (_) { return undefined; }
        }
      };
    } catch (_) {}
  }
  hook('triggerExtend', function (orig) {
    var result = null, wasActive = false;
    try { wasActive = snap().active; } catch (_) {}
    try { result = orig(); } catch (_) {}
    try {
      if (wasActive) {
        MUSIC.grabHeat = clamp(MUSIC.grabHeat + 0.3, 0, 1);
        try { resume(); } catch (_) {}
        try { stingGrabTick(MUSIC.grabHeat); } catch (_) {}
        try { updateMusicReport(); } catch (_) {}
      }
    } catch (_) {}
    return result;
  });
  hook('advanceRound', function (orig) {
    var result = null;
    try { result = orig(); } catch (_) {}
    try {
      try { stingFanfare(); } catch (_) {}
      var s = snap();
      try { fanfareStage = s.stage; } catch (_) {}
      try { veinReset(s.stage, num((typeof value !== 'undefined') ? value : 0, 0)); } catch (_) {}
      try { veinMarkRandom(); } catch (_) {}
      try { MUSIC.grabHeat = clamp(MUSIC.grabHeat + 0.2, 0, 1); } catch (_) {}
      try { updateMusicReport(); } catch (_) {}
    } catch (_) {}
    return result;
  });
  hook('resetGame', function (orig) {
    var result = null;
    try { result = orig(); } catch (_) {}
    try {
      try { resume(); } catch (_) {}
      var s = snap();
      try { veinReset(s.stage, num((typeof value !== 'undefined') ? value : 0, 0)); } catch (_) {}
      try { veinMarkRandom(); } catch (_) {}
      try { lastFeedSeen = feedText(); } catch (_) {}
      try { crossfadeBuses(true); } catch (_) {}
      try { updateMusicReport(); } catch (_) {}
    } catch (_) {}
    return result;
  });
  hook('endGame', function (orig) {
    var result = null;
    try { result = orig(); } catch (_) {}
    try {
      try { MUSIC.grabHeat = 0; } catch (_) {}
      try { crossfadeBuses(false); } catch (_) {}
      try { updateMusicReport(); } catch (_) {}
    } catch (_) {}
    return result;
  });

  // ------------------------------------------------------------ boot
  function onGesture() {
    try {
      if (!MUSIC.on || baseMuted()) return;
      try { resume(); } catch (_) {}
      try { ensureScheduler(); } catch (_) {}
      try { ensureHeatDecay(); } catch (_) {}
      try { ensurePoll(); } catch (_) {}
      try { glideMaster(); } catch (_) {}
    } catch (_) {}
  }
  function onHiddenDuck() {
    try {
      if (document.hidden) { try { ducked = true; } catch (_) {} }
      else { try { ducked = false; } catch (_) {} }
      try { glideMaster(); } catch (_) {}
      try { crossfadeBuses(snap().active); } catch (_) {}
    } catch (_) {}
  }
  function onMusicKey(e) {
    try {
      if (!e) return;
      try {
        if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
      } catch (_) {}
      if (e.code === 'KeyM') {
        try { resume(); } catch (_) {}
        setMusicOn(!MUSIC.on);
      }
    } catch (_) {}
  }
  function boot() {
    try {
      var s = snap();
      try { veinReset(s.stage, s.value); } catch (_) {}
      try { lastFeedSeen = feedText(); } catch (_) {}
      try { buildMusicUI(); } catch (_) {}
      try { ensureHeatDecay(); } catch (_) {}
      try { ensurePoll(); } catch (_) {}
      try { ensureScheduler(); } catch (_) {}
      try { updateMusicReport(); } catch (_) {}
      try { setInterval(function () { try { updateMusicReport(); } catch (_) {} }, 2000); } catch (_) {}
      try {
        window.addEventListener('pointerdown', onGesture, { passive: true });
        window.addEventListener('keydown', onGesture, { passive: true });
        window.addEventListener('touchstart', onGesture, { passive: true });
      } catch (_) {
        try {
          window.addEventListener('pointerdown', onGesture);
          window.addEventListener('keydown', onGesture);
        } catch (_) {}
      }
      try { document.addEventListener('visibilitychange', onHiddenDuck); } catch (_) {}
      try { window.addEventListener('keydown', onMusicKey); } catch (_) {}
      try {
        var c = $('TEMPLATE-4weird-gameCanvas');
        if (c) {
          c.addEventListener('pointerdown', onGesture, { passive: true });
        }
      } catch (_) {}
      try {
        window.__treasureHuntersMusic.ready = true;
        window.__treasureHuntersMusic.setMusicOn = setMusicOn;
        window.__treasureHuntersMusic.report = reportText;
        window.__treasureHuntersMusic.sting = function (kind) {
          try {
            if (kind === 'diamond') stingSparkle();
            else if (kind === 'boom') stingBoom();
            else if (kind === 'fanfare') stingFanfare();
            else if (kind === 'grab') stingGrabTick(MUSIC.grabHeat);
          } catch (_) {}
        };
      } catch (_) {}
    } catch (_) {}
  }
  try {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot, { once: true });
      try { setTimeout(function () { try { boot(); } catch (_) {} }, 1500); } catch (_) {}
    } else {
      boot();
    }
  } catch (_) {
    try { boot(); } catch (_) {}
  }
})();





