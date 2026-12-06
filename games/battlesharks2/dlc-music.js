/* Battlesharks2 dlc-music.js: adaptive WebAudio + Blood Frenzy. IIFE strict.
 * Loads after dlc-systems.js. Namespace __battleSharks2Music, music-* keys. */
(function () {
'use strict';

/* 0 */
try {
  if (typeof document === 'undefined' || typeof window === 'undefined') { return; }
} catch (e) { return; }

function musicHasBaseHooks() {
  try {
    if (typeof state === 'undefined') { return false; }
    if (typeof player === 'undefined') { return false; }
    if (typeof resetGameState !== 'function') { return false; }
    if (typeof gameOver !== 'function') { return false; }
  } catch (e) { return false; }
  return true;
}
try {
  if (!musicHasBaseHooks()) { return; }
} catch (e) { return; }

/* 1 */
function m$(id) {
  try { return document.getElementById(id); } catch (e) { return null; }
}

function mMk(tag, cls, text) {
  try {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (typeof text === 'string') { n.textContent = text; }
    return n;
  } catch (e) { return null; }
}

function mNum(v, fb) {
  try {
    var n = Number(v);
    if (!isFinite(n)) { return fb; }
    return n;
  } catch (e) { return fb; }
}

function mClamp(v, lo, hi) {
  try {
    var n = mNum(v, lo);
    if (n < lo) { return lo; }
    if (n > hi) { return hi; }
    return n;
  } catch (e) { return lo; }
}

function mNow() {
  try {
    if (typeof performance !== 'undefined' && performance.now) { return performance.now(); }
    return Date.now();
  } catch (e) { return Date.now(); }
}

function mBaseMuted() {
  try {
    if (typeof sfx !== 'undefined' && sfx && typeof sfx.muted !== 'undefined') { return !!sfx.muted; }
  } catch (e) { }
  try {
    if (window.localStorage && window.localStorage.getItem('battlesharks2_muted') === 'true') { return true; }
  } catch (e2) { }
  return false;
}

function mRunning() {
  try {
    if (typeof state !== 'undefined' && state && state.running) { return true; }
  } catch (e) { }
  return false;
}

function mHealthFrac() {
  try {
    if (typeof player === 'undefined' || !player) { return 1; }
    var h = mNum(player.health, 100);
    var m = mNum(player.maxHealth, 100);
    if (!isFinite(m) || m <= 0) { return 1; }
    return mClamp(h / m, 0, 1);
  } catch (e) { return 1; }
}

/* 2 */
var LS_MUSIC_SET = 'battlesharks2-music-settings';

function mLoadJSON(key, fb) {
  try {
    var raw = null;
    try { raw = window.localStorage.getItem(key); } catch (e2) { return fb; }
    if (!raw) { return fb; }
    var v = JSON.parse(raw);
    return (v && typeof v === 'object') ? v : fb;
  } catch (e) { return fb; }
}

function mSaveJSON(key, val) {
  try {
    try { window.localStorage.setItem(key, JSON.stringify(val)); } catch (e2) { }
  } catch (e) { }
}

function mDefaultSettings() {
  return { musicOn: true, masterGain: 0.5, huntGain: 0.5, droneGain: 0.5, frenzies: 0 };
}

var musicSettings = mDefaultSettings();
try {
  var mLoaded = mLoadJSON(LS_MUSIC_SET, null);
  if (mLoaded && typeof mLoaded === 'object') {
    var mDef = mDefaultSettings();
    for (var msk in mDef) {
      if (Object.prototype.hasOwnProperty.call(mLoaded, msk)) {
        if (typeof mDef[msk] === 'boolean') { mDef[msk] = !!mLoaded[msk]; }
        else if (isFinite(Number(mLoaded[msk]))) { mDef[msk] = Number(mLoaded[msk]); }
      }
    }
    musicSettings = mDef;
  }
} catch (e) { musicSettings = mDefaultSettings(); }

function mPersistSettings() {
  try { mSaveJSON(LS_MUSIC_SET, musicSettings); } catch (e) { }
}

/* 3 */
var mCtx = null;
var mMaster = null;
var mMusicBus = null;
var mSfxBus = null;
var mDuckGain = null;
var mGestureArmed = false;
var mHiddenDuck = 1;

function mEnsureCtx() {
  try {
    if (mCtx) {
      try {
        if (mCtx.state === 'suspended') { mCtx.resume(); }
      } catch (e0) { }
      return mCtx;
    }
    var AC = null;
    try { AC = window.AudioContext || window.webkitAudioContext; } catch (e1) { return null; }
    if (!AC) { return null; }
    try { mCtx = new AC(); } catch (e2) { mCtx = null; return null; }
    try {
      mMaster = mCtx.createGain();
      mMaster.gain.value = 0.9;
      mMaster.connect(mCtx.destination);
    } catch (e3) { mCtx = null; return null; }
    try {
      /* Hidden duck node: everything musical passes through here so a tab
         hide or an SFX hit can dip music without touching base sfx. */
      mDuckGain = mCtx.createGain();
      mDuckGain.gain.value = 1;
      mDuckGain.connect(mMaster);
      mMusicBus = mCtx.createGain();
      mMusicBus.gain.value = 0.16 * mNum(musicSettings.masterGain, 0.5) * 2;
      mMusicBus.connect(mDuckGain);
      mSfxBus = mCtx.createGain();
      mSfxBus.gain.value = 0.5;
      mSfxBus.connect(mMaster);
    } catch (e4) { }
    try {
      if (mCtx.state === 'suspended') { mCtx.resume(); }
    } catch (e5) { }
    return mCtx;
  } catch (e) { return null; }
}

function mAudible() {
  try {
    if (!musicSettings.musicOn) { return false; }
    if (mBaseMuted()) { return false; }
    return true;
  } catch (e) { return false; }
}

function mApplyAudible() {
  try {
    if (!mCtx) { return; }
    var on = mAudible();
    try {
      if (on && mCtx.state === 'suspended') { mCtx.resume(); }
      if (!on && mCtx.state === 'running') { mCtx.suspend(); }
    } catch (e2) { }
  } catch (e) { }
}

/* Gesture start: browsers require a user gesture before audio.
   First pointer/key contact builds the graph; menu drone follows. */
function mGestureUnlock() {
  try {
    if (mGestureArmed) { return; }
    mGestureArmed = true;
    try { mEnsureCtx(); } catch (e2) { }
    try { mApplyAudible(); } catch (e3) { }
    try { mStartDrone(); } catch (e4) { }
    try { mRemoveGestureListeners(); } catch (e5) { }
  } catch (e) { }
}

function mAddGestureListeners() {
  try {
    document.addEventListener('pointerdown', mGestureUnlock, { passive: true });
    document.addEventListener('keydown', mGestureUnlock);
    document.addEventListener('touchstart', mGestureUnlock, { passive: true });
  } catch (e) { }
}

function mRemoveGestureListeners() {
  try { document.removeEventListener('pointerdown', mGestureUnlock); } catch (e) { }
  try { document.removeEventListener('keydown', mGestureUnlock); } catch (e2) { }
  try { document.removeEventListener('touchstart', mGestureUnlock); } catch (e3) { }
}

function mDuck(ms) {
  try {
    if (!mCtx || !mDuckGain) { return; }
    var dur = mClamp(mNum(ms, 180) / 1000, 0.05, 0.6);
    var t = mCtx.currentTime;
    try {
      mDuckGain.gain.cancelScheduledValues(t);
      mDuckGain.gain.setValueAtTime(mDuckGain.gain.value, t);
      mDuckGain.gain.linearRampToValueAtTime(0.35, t + 0.03);
      mDuckGain.gain.linearRampToValueAtTime(1, t + dur);
    } catch (e2) { }
  } catch (e) { }
}

/* 4 */
var mDroneNodes = null;

function mStartDrone() {
  try {
    return;
    if (mDroneNodes) { return; }
    if (!mEnsureCtx()) { return; }
    var t = mCtx.currentTime;
    var g = null, o1 = null, o2 = null, filt = null;
    try {
      g = mCtx.createGain();
      g.gain.value = 0;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.05 * (0.5 + mNum(musicSettings.droneGain, 0.5)), t + 4);
      filt = mCtx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 220;
      filt.Q.value = 0.7;
      o1 = mCtx.createOscillator();
      o1.type = 'sine';
      o1.frequency.value = 55;
      o2 = mCtx.createOscillator();
      o2.type = 'sine';
      o2.frequency.value = 55 * 1.007;
      o1.connect(filt);
      o2.connect(filt);
      filt.connect(g);
      g.connect(mMusicBus || mCtx.destination);
      o1.start(t);
      o2.start(t);
    } catch (e2) { return; }
    mDroneNodes = { gain: g, osc1: o1, osc2: o2, filt: filt };
  } catch (e) { }
}

function mSetDroneLevel(x) {
  try {
    if (!mDroneNodes || !mCtx) { return; }
    var t = mCtx.currentTime;
    var target = 0.028 + 0.03 * mClamp(x, 0, 1);
    try { mDroneNodes.gain.gain.cancelScheduledValues(t); } catch (e2) { }
    try {
      mDroneNodes.gain.gain.setValueAtTime(mDroneNodes.gain.gain.value, t);
      mDroneNodes.gain.gain.linearRampToValueAtTime(target, t + 1.2);
    } catch (e3) { }
  } catch (e) { }
}

function mStopDrone() {
  try {
    if (!mDroneNodes || !mCtx) { mDroneNodes = null; return; }
    var t = mCtx.currentTime;
    var d = mDroneNodes;
    mDroneNodes = null;
    try {
      d.gain.gain.cancelScheduledValues(t);
      d.gain.gain.setValueAtTime(d.gain.gain.value, t);
      d.gain.gain.linearRampToValueAtTime(0, t + 0.8);
    } catch (e2) { }
    window.setTimeout(function () {
      try { d.osc1.stop(); } catch (e3) { }
      try { d.osc2.stop(); } catch (e4) { }
      try { d.gain.disconnect(); } catch (e5) { }
    }, 900);
  } catch (e) { mDroneNodes = null; }
}

/* 5 */
var mHuntTimer = null;
var mHuntStep = 0;
var mHuntIntensity = 0;
var mHuntRoot = 82.4;

var M_HUNT_MINOR = [0, 3, 5, 7, 10, 12, 10, 7];
var M_HUNT_BASS = [0, 0, 5, 3];

function mScoreHeat() {
  try {
    if (typeof state === 'undefined' || !state) { return 0; }
    var s = mNum(state.score, 0);
    var b = mNum(state.biomass, 0);
    var heat = 0;
    try {
      if (typeof boss !== 'undefined' && boss && state.bossActive) { heat += 0.45; }
    } catch (e2) { }
    heat += mClamp(s / 15000, 0, 0.35);
    heat += mClamp(b / 220, 0, 0.2);
    return mClamp(heat, 0, 1);
  } catch (e) { return 0; }
}

function mSemiToFreq(root, semi) {
  try { return root * Math.pow(2, mNum(semi, 0) / 12); } catch (e) { return root; }
}

function mPluck(freq, when, dur, vol, type) {
  try {
    if (!mCtx) { return; }
    var o = mCtx.createOscillator();
    var g = mCtx.createGain();
    var f = mCtx.createBiquadFilter();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(freq, when);
    f.type = 'lowpass';
    f.frequency.setValueAtTime(900, when);
    f.frequency.exponentialRampToValueAtTime(180, when + dur);
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0008, when + dur);
    o.connect(f);
    f.connect(g);
    g.connect(mMusicBus || mCtx.destination);
    o.start(when);
    o.stop(when + dur + 0.05);
  } catch (e) { }
}

function mHuntTick() {
  try {
    if (!mCtx) { return; }
    if (!mAudible()) { return; }
    if (!mRunning()) {
      /* Menus / game-over: keep the drone breathing, rest the hunt. */
      try { mSetDroneLevel(0.25); } catch (e0) { }
      return;
    }
    var heat = 0, hf = 1;
    try { heat = mScoreHeat(); } catch (e1) { heat = 0; }
    try { hf = mHealthFrac(); } catch (e2) { hf = 1; }
    var bossOn = false;
    try { bossOn = !!(state.bossActive); } catch (e3) { bossOn = false; }
    if (bossOn) { heat = mClamp(heat + 0.3, 0, 1); }
    mHuntIntensity = heat;
    var stepDur = bossOn ? 0.24 : 0.34 - heat * 0.1;
    var t = mCtx.currentTime + 0.02;
    var vol = (0.05 + heat * 0.075) * (0.5 + mNum(musicSettings.huntGain, 0.5));
    if (hf < 0.35) {
      /* Low health: warning pulse — root throb + heartbeat kick. */
      var pulseRate = hf < 0.18 ? 2 : 1;
      for (var p = 0; p < pulseRate; p++) {
        try { mPluck(mHuntRoot / 2, t + p * 0.22, 0.3, vol * 1.15, 'sine'); } catch (e4) { }
      }
      try { mPluck(mHuntRoot * 2, t, 0.18, vol * 0.5, 'square'); } catch (e5) { }
    } else {
      var deg = M_HUNT_MINOR[mHuntStep % M_HUNT_MINOR.length];
      var bass = M_HUNT_BASS[Math.floor(mHuntStep / 2) % M_HUNT_BASS.length];
      try { mPluck(mSemiToFreq(mHuntRoot, deg), t, stepDur * 1.8, vol, 'triangle'); } catch (e6) { }
      if (mHuntStep % 2 === 0) {
        try { mPluck(mSemiToFreq(mHuntRoot / 2, bass), t, stepDur * 2.2, vol * 0.8, 'sine'); } catch (e7) { }
      }
      if (heat > 0.55 && mHuntStep % 4 === 3) {
        try { mPluck(mSemiToFreq(mHuntRoot * 2, deg + 12), t + stepDur / 2, 0.16, vol * 0.45, 'sawtooth'); } catch (e8) { }
      }
    }
    try { mSetDroneLevel(0.25 + heat * 0.5); } catch (e9) { }
    mHuntStep++;
    mScheduleHunt(stepDur);
  } catch (e) { }
}

function mScheduleHunt(delaySec) {
  try {
    if (mHuntTimer) {
      try { window.clearTimeout(mHuntTimer); } catch (e2) { }
      mHuntTimer = null;
    }
    var ms = mClamp(mNum(delaySec, 0.3), 0.12, 0.6) * 1000;
    mHuntTimer = window.setTimeout(function () {
      try { mHuntTick(); } catch (e3) { }
    }, ms);
  } catch (e) { }
}

function mStartHunt() {
  try {
    if (!mEnsureCtx()) { return; }
    mHuntStep = 0;
    try { mHuntTick(); } catch (e2) { }
  } catch (e) { }
}

function mStopHunt() {
  try {
    if (mHuntTimer) {
      try { window.clearTimeout(mHuntTimer); } catch (e2) { }
      mHuntTimer = null;
    }
    mHuntStep = 0;
    mHuntIntensity = 0;
  } catch (e) { }
}

/* 6 */
function mNoiseBurst(dur, vol, fromFreq, toFreq, type) {
  try {
    if (!mCtx || !mAudible()) { return; }
    var t = mCtx.currentTime;
    var len = Math.floor(mCtx.sampleRate * mClamp(mNum(dur, 0.3), 0.05, 1.2));
    var buf = mCtx.createBuffer(1, len, mCtx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      try { d[i] = (Math.random() * 2 - 1) * (1 - i / len); } catch (e2) { d[i] = 0; }
    }
    var src = mCtx.createBufferSource();
    src.buffer = buf;
    var f = mCtx.createBiquadFilter();
    f.type = type || 'bandpass';
    f.frequency.setValueAtTime(mNum(fromFreq, 800), t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, mNum(toFreq, 3200)), t + dur);
    f.Q.value = 1.1;
    var g = mCtx.createGain();
    g.gain.setValueAtTime(mNum(vol, 0.12), t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(mSfxBus || mCtx.destination);
    src.start(t);
    src.stop(t + dur + 0.05);
  } catch (e) { }
}

function mDashWhoosh() {
  try {
    if (!mCtx || !mAudible() || !mRunning()) { return; }
    try { mDuck(160); } catch (e0) { }
    try { mNoiseBurst(0.28, 0.11, 500, 3800, 'bandpass'); } catch (e1) { }
    try {
      var t = mCtx.currentTime;
      var o = mCtx.createOscillator();
      var g = mCtx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(220, t);
      o.frequency.exponentialRampToValueAtTime(880, t + 0.22);
      g.gain.setValueAtTime(0.05, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.25);
      o.connect(g);
      g.connect(mSfxBus || mCtx.destination);
      o.start(t);
      o.stop(t + 0.3);
    } catch (e2) { }
  } catch (e) { }
}

function mDevourCrunch(big) {
  try {
    if (!mCtx || !mAudible() || !mRunning()) { return; }
    try { mDuck(120); } catch (e0) { }
    var v = big ? 0.16 : 0.1;
    try { mNoiseBurst(big ? 0.22 : 0.14, v, 2400, 300, 'lowpass'); } catch (e1) { }
    try {
      var t = mCtx.currentTime + 0.05;
      var o = mCtx.createOscillator();
      var g = mCtx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(big ? 160 : 200, t);
      o.frequency.exponentialRampToValueAtTime(70, t + 0.16);
      g.gain.setValueAtTime(big ? 0.14 : 0.09, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.2);
      o.connect(g);
      g.connect(mSfxBus || mCtx.destination);
      o.start(t);
      o.stop(t + 0.25);
    } catch (e2) { }
  } catch (e) { }
}

var mBossStingDone = false;
function mBossIntensify() {
  try {
    if (!mCtx || !mAudible()) { return; }
    mHuntRoot = 98;
    if (mBossStingDone) { return; }
    mBossStingDone = true;
    try { mDuck(300); } catch (e0) { }
    try {
      var t = mCtx.currentTime;
      var seq = [110, 110, 146.8, 130.8];
      for (var i = 0; i < seq.length; i++) {
        try { mPluck(seq[i], t + i * 0.16, 0.22, 0.09, 'sawtooth'); } catch (e2) { }
      }
    } catch (e3) { }
  } catch (e) { }
}

function mBossCalm() {
  try {
    mHuntRoot = 82.4;
    mBossStingDone = false;
  } catch (e) { }
}

function mVictoryFanfare() {
  try {
    if (!mCtx || !mAudible()) { return; }
    try { mDuck(400); } catch (e0) { }
    try {
      var t = mCtx.currentTime + 0.03;
      var run = [0, 5, 7, 12, 19, 24];
      for (var i = 0; i < run.length; i++) {
        try { mPluck(mSemiToFreq(110, run[i]), t + i * 0.15, 0.4, 0.08, 'triangle'); } catch (e2) { }
      }
      try { mPluck(55, t, 1.6, 0.1, 'sine'); } catch (e3) { }
      try { mPluck(mSemiToFreq(110, 24), t + run.length * 0.13, 1.1, 0.09, 'triangle'); } catch (e4) { }
    } catch (e5) { }
  } catch (e) { }
}

function mFrenzyRiser() {
  try {
    if (!mCtx || !mAudible()) { return; }
    try { mDuck(500); } catch (e0) { }
    try {
      var t = mCtx.currentTime;
      var o = mCtx.createOscillator();
      var g = mCtx.createGain();
      var f = mCtx.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(82.4, t);
      o.frequency.exponentialRampToValueAtTime(659.2, t + 0.5);
      f.type = 'lowpass';
      f.frequency.setValueAtTime(300, t);
      f.frequency.exponentialRampToValueAtTime(3600, t + 0.5);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.5);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.7);
      o.connect(f);
      f.connect(g);
      g.connect(mSfxBus || mCtx.destination);
      o.start(t);
      o.stop(t + 0.75);
    } catch (e1) { }
  } catch (e) { }
}

/* 7 */
function mInstallVisibilityDuck() {
  try {
    var onVis = function () {
      try {
        if (!mCtx || !mDuckGain) { return; }
        var t = mCtx.currentTime;
        var hidden = false;
        try { hidden = !!document.hidden; } catch (e0) { hidden = false; }
        mHiddenDuck = hidden ? 0.4 : 1;
        try {
          mDuckGain.gain.cancelScheduledValues(t);
          mDuckGain.gain.setValueAtTime(mDuckGain.gain.value, t);
          mDuckGain.gain.linearRampToValueAtTime(hidden ? 0.4 : 1, t + 0.4);
        } catch (e1) { }
      } catch (e) { }
    };
    try { document.addEventListener('visibilitychange', onVis); } catch (e2) { }
    try { window.addEventListener('pagehide', onVis); } catch (e3) { }
  } catch (e) { }
}

var mLastMuteSeen = null;
function mWatchBaseMute() {
  try {
    var muted = false;
    try { muted = mBaseMuted(); } catch (e1) { muted = false; }
    if (mLastMuteSeen === null) {
      mLastMuteSeen = muted;
      try { mApplyAudible(); } catch (e2) { }
      return;
    }
    if (muted !== mLastMuteSeen) {
      mLastMuteSeen = muted;
      try { mApplyAudible(); } catch (e3) { }
      try { mUpdateMusicStrip(); } catch (e4) { }
    }
  } catch (e) { }
}

/* 8 */
var mFrenzy = {
  chain: 0,
  active: false,
  endsAt: 0,
  lastScore: -1,
  lastBiomass: -1,
  lastHealth: -1,
  lastDebris: -1,
  bossCrowned: false
};

function mFrenzyReset(reason) {
  try {
    mFrenzy.chain = 0;
    mFrenzy.active = false;
    mFrenzy.endsAt = 0;
    try { mHideMusicBanner(); } catch (e2) { }
    try { mUpdateMusicStrip(); } catch (e3) { }
  } catch (e) { }
}

function mFrenzySnapshot() {
  try {
    mFrenzy.lastScore = mNum(state.score, 0);
    mFrenzy.lastBiomass = mNum(state.biomass, 0);
    mFrenzy.lastDebris = mNum(state.debris, 0);
    try { mFrenzy.lastHealth = mNum(player.health, 100); } catch (e2) { mFrenzy.lastHealth = -1; }
    try { mFrenzy.bossCrowned = !!(state.bossDefeated); } catch (e3) { mFrenzy.bossCrowned = false; }
  } catch (e) { }
}

function mFrenzyIgnite() {
  try {
    if (mFrenzy.active) { return; }
    mFrenzy.active = true;
    mFrenzy.endsAt = mNow() + 10000;
    try { mFrenzyRiser(); } catch (e1) { }
    try {
      if (typeof showNotification === 'function') {
        showNotification('🩸 BLOOD FRENZY! +50% SCORE 10s');
      }
    } catch (e2) { }
    try { mShowMusicBanner('🩸 BLOOD FRENZY — +50% score for 10s!'); } catch (e3) { }
    try {
      musicSettings.frenzies = mNum(musicSettings.frenzies, 0) + 1;
      mPersistSettings();
    } catch (e4) { }
    try { mUpdateMusicStrip(); } catch (e5) { }
    try { mUpdateMusicReport(); } catch (e6) { }
  } catch (e) { }
}

function mFrenzyTick() {
  try {
    if (!mRunning()) { return; }
    var s = mNum(state.score, 0);
    var b = mNum(state.biomass, 0);
    var d = mNum(state.debris, 0);
    var h = -1;
    try { h = mNum(player.health, -1); } catch (e0) { h = -1; }
    if (mFrenzy.lastScore < 0) {
      mFrenzySnapshot();
      return;
    }
    /* Damage taken: health fell -> break the chain, thud already played. */
    var hurt = false;
    try {
      if (h >= 0 && mFrenzy.lastHealth >= 0 && h < mFrenzy.lastHealth) { hurt = true; }
    } catch (e1) { hurt = false; }
    if (hurt) {
      try { mFrenzyReset('hurt'); } catch (e2) { }
      mFrenzySnapshot();
      return;
    }
    var devoured = false;
    try {
      if (b > mFrenzy.lastBiomass) { devoured = true; }
      else if (s > mFrenzy.lastScore && d > mFrenzy.lastDebris) { devoured = true; }
      else if (s > mFrenzy.lastScore) { devoured = true; }
    } catch (e3) { devoured = false; }
    if (devoured && !mFrenzy.active) {
      mFrenzy.chain += 1;
      try { mDevourCrunch(mFrenzy.chain >= 4); } catch (e4) { }
      if (mFrenzy.chain >= 5) {
        try { mFrenzyIgnite(); } catch (e5) { }
      } else {
        try { mUpdateMusicStrip(); } catch (e6) { }
      }
    }
    /* Active window: pay +50% on every fresh score delta, then expire. */
    if (mFrenzy.active) {
      var fresh = s - mFrenzy.lastScore;
      if (fresh > 0) {
        var bonus = Math.floor(fresh * 0.5);
        if (bonus > 0) {
          try {
            state.score = s + bonus;
            s = state.score;
          } catch (e7) { }
          try {
            if (typeof updateStatsHUD === 'function') { updateStatsHUD(); }
          } catch (e8) { }
        }
      }
      if (mNow() >= mFrenzy.endsAt) {
        try { mFrenzyReset('expired'); } catch (e9) { }
        try {
          if (typeof showNotification === 'function') { showNotification('Blood Frenzy fades…'); }
        } catch (e10) { }
      }
    }
    mFrenzy.lastScore = s;
    mFrenzy.lastBiomass = b;
    mFrenzy.lastDebris = d;
    mFrenzy.lastHealth = h;
    /* Boss crowned mid-run -> victory fanfare once. */
    try {
      var crowned = false;
      if (typeof boss !== 'undefined' && boss && state.bossDefeated && !mFrenzy.bossCrowned) { crowned = true; }
      if (crowned) {
        mFrenzy.bossCrowned = true;
        try { mVictoryFanfare(); } catch (e11) { }
        try {
          if (typeof showNotification === 'function') { showNotification('👑 ROBO-KRAKEN SLAIN!'); }
        } catch (e12) { }
      }
    } catch (e13) { }
  } catch (e) { }
}

/* 9 */
function mWrapGlobal(name, before, after) {
  try {
    if (typeof window === 'undefined') { return; }
    var orig = null;
    try { orig = window[name]; } catch (e2) { return; }
    if (typeof orig !== 'function') { return; }
    try {
      if (orig.__musicWrapped) { return; }
    } catch (e3) { }
    var wrapped = function () {
      var args = arguments;
      var self = this;
      try { if (typeof before === 'function') { before(); } } catch (e4) { }
      var out = null;
      try { out = orig.apply(self, args); } catch (e5) { }
      try { if (typeof after === 'function') { after(); } } catch (e6) { }
      return out;
    };
    try { wrapped.__musicWrapped = true; } catch (e7) { }
    try {
      window[name] = wrapped;
      try {
        if (name === 'resetGameState' && typeof resetGameState === 'function') { resetGameState = wrapped; }
        if (name === 'gameOver' && typeof gameOver === 'function') { gameOver = wrapped; }
        if (name === 'triggerDash' && typeof triggerDash === 'function') { triggerDash = wrapped; }
        if (name === 'destroyEnemy' && typeof destroyEnemy === 'function') { destroyEnemy = wrapped; }
        if (name === 'dealPlayerDamage' && typeof dealPlayerDamage === 'function') { dealPlayerDamage = wrapped; }
      } catch (e8) { }
    } catch (e9) { }
  } catch (e) { }
}

var mWasBossActive = false;
function mBossEdgeTick() {
  try {
    var bossOn = false;
    try { bossOn = !!(typeof state !== 'undefined' && state && state.bossActive); } catch (e1) { bossOn = false; }
    if (bossOn && !mWasBossActive) {
      try { mBossIntensify(); } catch (e2) { }
    }
    if (!bossOn && mWasBossActive) {
      try { mBossCalm(); } catch (e3) { }
    }
    mWasBossActive = bossOn;
  } catch (e) { }
}

function mInstallLifecycleHooks() {
  try {
    mWrapGlobal('resetGameState', null, function () {
      try {
        try { mFrenzyReset('reset'); } catch (e0) { }
        mWasBossActive = false;
        try { mBossCalm(); } catch (e0) { }
        try { mFrenzySnapshot(); } catch (e1) { }
        try { mHideMusicBanner(); } catch (e2) { }
        try { mEnsureCtx(); } catch (e3) { }
        try { mApplyAudible(); } catch (e4) { }
        try { mStartDrone(); } catch (e5) { }
        try { mStartHunt(); } catch (e6) { }
        try { mUpdateMusicStrip(); } catch (e7) { }
        try { mUpdateMusicReport(); } catch (e8) { }
      } catch (e9) { }
    });

    mWrapGlobal('gameOver', null, function () {
      try {
        try { mFrenzyReset('gameover'); } catch (e0) { }
        try { mBossCalm(); } catch (e1) { }
        try { mStopHunt(); } catch (e2) { }
        try { mSetDroneLevel(0.2); } catch (e3) { }
        try { mUpdateMusicStrip(); } catch (e5) { }
        try { mUpdateMusicReport(); } catch (e6) { }
      } catch (e7) { }
    });

    mWrapGlobal('triggerDash', null, function () {
      try {
        var live = false;
        try { live = !!(typeof state !== 'undefined' && state && state.running); } catch (e0) { live = false; }
        if (live) {
          try { mDashWhoosh(); } catch (e1) { }
        }
      } catch (e2) { }
    });

    mWrapGlobal('destroyEnemy', null, function () {
      try {
        var live = false;
        try { live = !!(typeof state !== 'undefined' && state && state.running); } catch (e0) { live = false; }
        if (live) {
          /* Weapon kills crunch too; chain credit arrives via poll. */
          try { mDevourCrunch(true); } catch (e1) { }
        }
      } catch (e2) { }
    });

    mWrapGlobal('dealPlayerDamage', function () {
      try {
        /* before: break the frenzy chain immediately on any hit. */
        if (mFrenzy.chain > 0 || mFrenzy.active) {
          try { mFrenzyReset('hit'); } catch (e0) { }
        }
        try { mDuck(220); } catch (e1) { }
        try { mNoiseBurst(0.3, 0.14, 300, 60, 'lowpass'); } catch (e1) { }
      } catch (e2) { }
    }, null);

  } catch (e) { }
}

/* 10 */
function mInjectMusicCss() {
  try {
    if (m$('battlesharks2-music-style')) { return; }
    var css = [
      '.music-strip{display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:rgba(8,8,18,.72);border:1px solid rgba(0,242,254,.32);border-radius:8px;padding:6px 10px;margin:6px auto;max-width:1000px;color:#cbd5e1;font:12px/1.4 system-ui,sans-serif;}',
      '.music-strip-label{font-weight:800;color:#00f2fe;font-size:11px;}',
      '.music-strip-status{flex:1;min-width:200px;color:#94a3b8;}',
      '.music-strip-btn{background:#0b1626;border:1px solid rgba(0,242,254,.5);color:#a5f3fc;border-radius:6px;padding:4px 10px;font-size:11px;cursor:pointer;}',
      '.music-banner{position:fixed;top:54px;left:50%;transform:translateX(-50%);z-index:10001;background:rgba(40,4,10,.92);border:1px solid rgba(253,164,175,.7);color:#fecdd3;font:700 13px/1.4 system-ui,sans-serif;border-radius:10px;padding:8px 16px;pointer-events:none;}',
      '.music-report{background:rgba(8,8,18,.9);border:1px solid rgba(0,242,254,.4);border-radius:10px;padding:10px 14px;margin-top:12px;max-width:440px;color:#cbd5e1;font:12px/1.5 system-ui,sans-serif;}',
      '.music-report-title{color:#67e8f9;margin:0 0 6px;font-size:14px;}'
    ].join('');
    var el = document.createElement('style');
    el.id = 'battlesharks2-music-style';
    el.type = 'text/css';
    try {
      el.appendChild(document.createTextNode(css));
    } catch (e2) {
      try { el.styleSheet.cssText = css; } catch (e3) { return; }
    }
    var head = null;
    try { head = document.head || document.getElementsByTagName('head')[0]; } catch (e4) { head = null; }
    if (head) {
      try { head.appendChild(el); } catch (e5) { }
    } else {
      try { document.documentElement.appendChild(el); } catch (e6) { }
    }
  } catch (e) { }
}

function mFrenzyLabel() {
  try {
    if (mFrenzy.active) {
      var left = Math.max(0, Math.ceil((mFrenzy.endsAt - mNow()) / 1000));
      return 'FRENZY ' + left + 's';
    }
    if (mFrenzy.chain > 0) { return 'chain ' + mFrenzy.chain + '/5'; }
    return 'ready';
  } catch (e) { return 'ready'; }
}

function mUpdateMusicStrip() {
  try {
    var strip = m$('battlesharks2-music-strip');
    if (!strip) { return; }
    var status = null;
    try { status = strip.querySelector('[data-music-status]'); } catch (e1) { status = null; }
    var btn = null;
    try { btn = strip.querySelector('[data-music-toggle]'); } catch (e2) { btn = null; }
    var on = !!musicSettings.musicOn;
    if (status) {
      var label = on ? 'on' : 'off';
      var txt = 'Music: ' + label + ' · Frenzy: ' + mFrenzyLabel();
      try { status.textContent = (mFrenzy.active ? '🩸 ' : '') + txt; } catch (e4) { }
    }
    if (btn) {
      try {
        btn.textContent = on ? '🎵 Music: On' : '🎵 Music: Off';
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      } catch (e6) { }
    }
  } catch (e) { }
}

function mToggleMusic() {
  try {
    musicSettings.musicOn = !musicSettings.musicOn;
    try { mPersistSettings(); } catch (e1) { }
    try {
      if (!mEnsureCtx()) { }
    } catch (e2) { }
    try { mApplyAudible(); } catch (e3) { }
    if (musicSettings.musicOn) {
      try { mStartDrone(); } catch (e4) { }
      if (mRunning()) {
        try { mStartHunt(); } catch (e5) { }
      }
    } else {
      try { mStopHunt(); } catch (e6) { }
    }
    try { mUpdateMusicStrip(); } catch (e7) { }
    try { mUpdateMusicReport(); } catch (e8) { }
    return !!musicSettings.musicOn;
  } catch (e) { return !!musicSettings.musicOn; }
}

function mEnsureMusicStrip() {
  try {
    if (m$('battlesharks2-music-strip')) { mUpdateMusicStrip(); return; }
    var host = null;
    try { host = m$('pauseOptionsHost'); } catch (e0) { host = null; }
    var anchor = null;
    try { anchor = m$('battlesharks2-dlc-bar'); } catch (e1) { anchor = null; }
    var strip = mMk('div', 'music-strip', null);
    if (!strip) { return; }
    strip.id = 'battlesharks2-music-strip';
    var label = mMk('span', 'music-strip-label', '🎵 MUSIC DLC');
    var status = mMk('span', 'music-strip-status', 'Music: on');
    try { status.setAttribute('data-music-status', '1'); } catch (e3) { }
    var btn = mMk('button', 'music-strip-btn', '🎵 Music: On');
    try {
      btn.type = 'button';
      btn.setAttribute('data-music-toggle', '1');
      btn.setAttribute('aria-pressed', 'true');
    } catch (e4) { }
    try {
      btn.addEventListener('click', function () {
        try { mEnsureCtx(); } catch (e5) { }
        try { mToggleMusic(); } catch (e6) { }
      });
    } catch (e7) { }
    try {
      strip.appendChild(label);
      strip.appendChild(status);
      strip.appendChild(btn);
    } catch (e8) { return; }
    try {
      if (host) {
        host.appendChild(strip);
      } else if (anchor && anchor.parentNode) {
        anchor.parentNode.insertBefore(strip, anchor.nextSibling);
      } else if (document.body) {
        document.body.appendChild(strip);
      }
    } catch (e9) { }
    try { mUpdateMusicStrip(); } catch (e10) { }
  } catch (e) { }
}

var mBannerTimer = null;
function mShowMusicBanner(msg) {
  try {
    var old = m$('battlesharks2-music-banner');
    if (old) {
      try { old.parentNode.removeChild(old); } catch (e1) { }
    }
    if (mBannerTimer) {
      try { window.clearTimeout(mBannerTimer); } catch (e2) { }
      mBannerTimer = null;
    }
    var b = mMk('div', 'music-banner', String(msg));
    if (!b) { return; }
    b.id = 'battlesharks2-music-banner';
    try {
      if (document.body) { document.body.appendChild(b); }
      else { return; }
    } catch (e3) { return; }
    mBannerTimer = window.setTimeout(function () {
      try { mHideMusicBanner(); } catch (e4) { }
    }, 3000);
  } catch (e) { }
}

function mHideMusicBanner() {
  try {
    var b = m$('battlesharks2-music-banner');
    if (!b) { return; }
    try { if (b.parentNode) { b.parentNode.removeChild(b); } } catch (e1) { }
  } catch (e) { }
}

function mUpdateMusicReport() {
  try {
    var box = m$('battlesharks2-music-report');
    if (!box) { return; }
    var line = null;
    try { line = box.querySelector('[data-music-report-line]'); } catch (e1) { line = null; }
    if (!line) { return; }
    var txt = 'Music DLC: ' + (musicSettings.musicOn ? 'on' : 'off');
    txt += ' · Frenzies: ' + mNum(musicSettings.frenzies, 0);
    txt += ' · Hunt: ' + Math.round(mClamp(mHuntIntensity, 0, 1) * 100) + '%';
    try { line.textContent = txt; } catch (e3) { }
  } catch (e) { }
}

function mInjectMusicReport() {
  try {
    if (m$('battlesharks2-music-report')) { mUpdateMusicReport(); return; }
    var screen = m$('gameOverScreen');
    if (!screen) { return; }
    var box = mMk('div', 'music-report', null);
    if (!box) { return; }
    box.id = 'battlesharks2-music-report';
    var title = mMk('h3', 'music-report-title', '🎵 Music DLC');
    var line = mMk('p', 'music-report-line', 'Music DLC ready.');
    try { line.setAttribute('data-music-report-line', '1'); } catch (e1) { }
    try {
      box.appendChild(title);
      box.appendChild(line);
      screen.appendChild(box);
    } catch (e2) { return; }
    try { mUpdateMusicReport(); } catch (e3) { }
  } catch (e) { }
}

/* 11 */
var mPollTimer = null;
function mPollTick() {
  try { mFrenzyTick(); } catch (e1) { }
  try { mBossEdgeTick(); } catch (e2) { }
  try { mWatchBaseMute(); } catch (e3) { }
  try { mUpdateMusicStrip(); } catch (e4) { }
}

function mStartPoll() {
  try {
    if (mPollTimer) { return; }
    try { mFrenzySnapshot(); } catch (e1) { }
    mPollTimer = window.setInterval(function () {
      try { mPollTick(); } catch (e2) { }
    }, 250);
  } catch (e) { }
}

/* 12 */
function mBoot() {
  try {
    try { mInjectMusicCss(); } catch (e1) { }
    try { mEnsureMusicStrip(); } catch (e2) { }
    try { mInjectMusicReport(); } catch (e3) { }
    try { mAddGestureListeners(); } catch (e4) { }
    try { mInstallVisibilityDuck(); } catch (e5) { }
    try { mInstallLifecycleHooks(); } catch (e6) { }
    try { mStartPoll(); } catch (e7) { }
    try { mUpdateMusicStrip(); } catch (e8) { }
    try { mUpdateMusicReport(); } catch (e9) { }
  } catch (e) { }
}

try {
  window.__battleSharks2Music = {
    toggle: function () {
      try { return mToggleMusic(); } catch (e) { return false; }
    },
    audible: function () {
      try { return mAudible(); } catch (e) { return false; }
    }
  };
} catch (e) { }

try {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      try { mBoot(); } catch (e) { }
    });
  } else {
    mBoot();
  }
} catch (e) { }

})();
