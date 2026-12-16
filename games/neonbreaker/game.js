// Neon Breaker — three.js edition (Breakout-style arcade).
// Orthographic neon arena rendered with WebGL: pooled particles, trails,
// shockwaves, scrolling grid, boss rounds, 7 power-ups, synth SFX + music.
// Offline-safe: loads only the vendored ../vendor/three.min.js (no CDN).

'use strict';

// ---------- Storage (private-mode safe) ----------
function neonReadRecord(key) {
  try {
    const value = Number(localStorage.getItem(key));
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  } catch (_) { return 0; }
}
function neonReadFloatRecord(key) {
  try {
    const value = Number(localStorage.getItem(key));
    return Number.isFinite(value) && value > 0 ? Math.round(value * 10) / 10 : 0;
  } catch (_) { return 0; }
}
function formatDuration(sec) {
  const s = Math.max(0, sec);
  if (s < 60) return s.toFixed(1) + 's';
  const m = Math.floor(s / 60);
  const rem = (s - m * 60).toFixed(1).padStart(4, '0');
  return m + 'm ' + rem + 's';
}
function neonWriteRecord(key, value) {
  try { localStorage.setItem(key, String(value)); } catch (_) { /* keep in-memory */ }
}
function neonReadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return Object.assign({}, fallback, JSON.parse(raw));
  } catch (_) { return Object.assign({}, fallback); }
}

// ---------- Settings ----------
const settings = neonReadJSON('neonBreakerSettings', {
  volume: 70, muted: false, reduceMotion: false, shake: true
});
if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
  settings.reduceMotion = true;
}

// ---------- Fixed-step clock: 60Hz sim on any display ----------
function createNeonClock() {
  const step = 1000 / 60;
  let previous = null;
  let accumulator = 0;
  return {
    reset() { previous = null; accumulator = 0; },
    advance(timestamp, updateStep, isActive) {
      if (!Number.isFinite(timestamp)) return;
      if (previous === null) { previous = timestamp; return; }
      accumulator += Math.min(100, Math.max(0, timestamp - previous));
      previous = timestamp;
      let steps = 0;
      while (accumulator + 0.00001 >= step && steps < 5 && isActive()) {
        accumulator -= step;
        updateStep();
        steps++;
      }
      if (steps === 5) accumulator = Math.min(accumulator, step);
    }
  };
}
const neonClock = createNeonClock();
let breakerShell;
const breakerDaily = window.GGGDaily?.forGame('neonbreaker', 'Neon Breaker');
const breakerRandom = breakerDaily?.random || Math.random;

// ---------- Constants & state ----------
const W = 800, H = 600;
const FLOOR_Y = 8, PADDLE_Y = 34, TOP_Y = H - 14;
const MAX_BALLS = 6, WIN_LEVEL = 8;
const RANK_STEP = 3;
const RANKS = [
  { title: 'PILOT',          prose: 'Pilot',          color: '#a5f3fc' }, // 0-2 cleared
  { title: 'ACE PILOT',      prose: 'Ace Pilot',      color: '#4ade80' }, // 3-5 cleared
  { title: 'WING COMMANDER', prose: 'Wing Commander', color: '#facc15' }, // 6-8 cleared
  { title: 'STAR CAPTAIN',   prose: 'Star Captain',   color: '#fb923c' }, // 9-11 cleared
  { title: 'FLEET ADMIRAL',  prose: 'Fleet Admiral',  color: '#f0abfc' }, // 12-14 cleared
  { title: 'GRAND MARSHAL',  prose: 'Grand Marshal',  color: '#c084fc' }, // 15-17 cleared
  { title: 'NEON OVERLORD',  prose: 'Neon Overlord',  color: '#f43f5e' }, // 18-20 cleared
  { title: 'GRID IMMORTAL',  prose: 'Grid Immortal',  color: '#ffffff' }  // 21+ cleared
];
function getRankInfo(cleared) {
  const tier = Math.min(RANKS.length - 1, Math.floor(Math.max(0, cleared) / RANK_STEP));
  return Object.assign({ tier: tier }, RANKS[tier]);
}
const MULTIBALL_MILESTONES = [
  { sec: 5,  msg: 'DOUBLE VISION!',       color: '#22d3ee' },
  { sec: 10, msg: 'MULTIBALL MASTER!',    color: '#4ade80' },
  { sec: 15, msg: 'CHAOS CONTROL!',       color: '#facc15' },
  { sec: 25, msg: 'UNSTOPPABLE JUGGLER!', color: '#f0abfc' },
  { sec: 40, msg: 'NEON OVERDRIVE!',      color: '#fb923c' },
  { sec: 60, msg: 'LEGENDARY JUGGLE!',    color: '#f43f5e' }
];

let demoMode = false; // query-param autopilot (?demo=1): AI paddle + godMode, for tests/demos.
let gameState = 'start'; // start | playing | levelClear | paused | gameOver | win
let score = 0, lives = 3, level = 1, combo = 0;
let highScore = neonReadRecord('neonBreakerHighScore');
let stagesCleared = 0;
let bestStagesCleared = neonReadRecord('neonBreakerBestStagesCleared');
let bestMultiBallTime = neonReadFloatRecord('neonBreakerMultiBallBest');
let multiBallTime = 0;
let runBestMultiBallTime = 0;
let multiBallMilestoneIdx = 0;
let multiBallNextRepeatSec = 80;
let multiBallStreakStartBest = 0;
let multiBallRecordBeaten = false;
let multiBallRecordFiredAt = -99;
let multiBallRunBeatRecord = false;
let multiBallLastSavedTenths = Math.round(bestMultiBallTime * 10);
let hypeTimer = 0;
let won = false;            // victory shown this run
let endless = false;        // continued past WIN_LEVEL
let timeScale = 1;          // slow-mo factor
let shakeTime = 0, shakeMag = 0;
let elapsed = 0;            // seconds of active play
let boss = null;            // boss entity or null
let toastTimer = 0;
let levelTransitionToken = 0;
let paddleMotion = 0;
let paddleHitGlow = 0;

// Power-up timers (seconds remaining, 0 = inactive)
const fx = { laser: 0, slow: 0, shield: 0, fire: 0, laserCd: 0 };

// DOM refs
const canvas = document.getElementById('TEMPLATE-4weird-gameCanvas');
const $ = (id) => document.getElementById(id);
const elStart = $('TEMPLATE-4weird-start-screen');
const elPause = $('TEMPLATE-4weird-pause-screen');
const elOver = $('TEMPLATE-4weird-game-over-screen');
const elWin = $('TEMPLATE-4weird-win-screen');
const elScore = $('nb-score'), elHi = $('nb-hi'), elLevel = $('nb-level');
const elCombo = $('nb-combo'), elLives = $('nb-lives'), elMuted = $('nb-muted');
const elRank = $('nb-rank'), elMbBest = $('nb-mb-best'), elHype = $('nb-hype');
const elStartRecords = $('nb-start-records');
const elWinMsg = $('nb-win-msg'), elWinStats = $('nb-win-stats');
const elOverRank = $('nb-over-rank'), elOverMultiBall = $('nb-over-multiball');
const elBossBar = $('nb-bossbar'), elBossFill = $('nb-bossfill'), elBossName = $('nb-bossname');
const elTimerBar = $('nb-timerbar'), elFloaters = $('nb-floaters'), elToast = $('nb-toast');

const hisEl = $('TEMPLATE-4weird-high-score');
if (hisEl) hisEl.textContent = highScore;
if (elHi) elHi.textContent = 'HI ' + highScore;

// ---------- Web Audio: synthesized SFX + music (no samples) ----------
const AudioSys = {
  ctx: null, master: null, sfxBus: null, musicBus: null, noiseBuf: null,
  musicTimer: null, step: 0, nextTime: 0,
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.connect(this.master);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.5;
      this.musicBus.connect(this.master);
      const len = this.ctx.sampleRate * 0.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.applySettings();
    } catch (_) { this.ctx = null; return false; }
    return true;
  },
  applySettings() {
    if (!this.ctx) return;
    const v = settings.volume / 100;
    const separate = Number.isFinite(settings.musicVol) || Number.isFinite(settings.sfxVol);
    this.master.gain.setTargetAtTime(settings.muted ? 0 : separate ? 1 : v * v, this.ctx.currentTime, 0.02);
    const sfx = (settings.sfxVol ?? settings.volume) / 100;
    const music = (settings.musicVol ?? settings.volume) / 100;
    this.sfxBus.gain.setTargetAtTime(separate ? sfx * sfx : 1, this.ctx.currentTime, 0.02);
    this.musicBus.gain.setTargetAtTime(separate ? 0.5 * music * music : 0.5, this.ctx.currentTime, 0.02);
    if (elMuted) elMuted.classList.toggle('hidden', !settings.muted);
    const mb = $('nb-mute-btn');
    if (mb) mb.textContent = settings.muted ? '🔇 Muted' : '🔊 Sound';
  },
  tone(freq, dur, type, vol, when, slideTo) {
    if (!this.ctx || settings.muted) return;
    const t = when || this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.connect(g); g.connect(this.sfxBus);
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol, filterFreq, when) {
    if (!this.ctx || settings.muted) return;
    const t = when || this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf; src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = filterFreq || 1200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol || 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(f); f.connect(g); g.connect(this.sfxBus);
    src.start(t); src.stop(t + dur + 0.02);
  }
};

function sfxPaddle() { AudioSys.tone(520, 0.07, 'square', 0.05); }
function sfxWall() { AudioSys.tone(300, 0.05, 'square', 0.035); }
function sfxBrick(hard) {
  const base = 660 + Math.min(combo * 30, 480);
  AudioSys.tone(base, 0.09, 'square', 0.07);
  if (hard) AudioSys.tone(base * 0.5, 0.08, 'sawtooth', 0.05);
}
function sfxPower() {
  if (!AudioSys.ctx || settings.muted) return;
  const t = AudioSys.ctx.currentTime;
  [523, 659, 784, 1046].forEach((f, i) => AudioSys.tone(f, 0.1, 'sine', 0.08, t + i * 0.05));
}
function sfxBad() { AudioSys.tone(220, 0.25, 'sawtooth', 0.07, 0, 90); }
function sfxLaser() { AudioSys.tone(1400, 0.09, 'sawtooth', 0.035, 0, 320); }
function sfxLose() { AudioSys.tone(330, 0.4, 'triangle', 0.09, 0, 110); }
function sfxClear() {
  if (!AudioSys.ctx || settings.muted) return;
  const t = AudioSys.ctx.currentTime;
  [523, 659, 784, 1046, 1318].forEach((f, i) => AudioSys.tone(f, 0.14, 'triangle', 0.09, t + i * 0.08));
}
function sfxBossDie() {
  AudioSys.noise(0.7, 0.22, 900);
  AudioSys.tone(120, 0.7, 'sawtooth', 0.12, 0, 30);
}
function sfxClick() { AudioSys.tone(700, 0.05, 'sine', 0.05); }
function sfxHype(isRecord) {
  if (!AudioSys.ctx || settings.muted) return;
  const t = AudioSys.ctx.currentTime;
  const notes = isRecord ? [523, 659, 784, 1046, 1568] : [587, 880, 1175];
  const dur = isRecord ? 0.12 : 0.09;
  notes.forEach((f, i) => AudioSys.tone(f, dur, isRecord ? 'triangle' : 'sine', 0.08, t + i * 0.055));
}
function sfxRankUp() {
  if (!AudioSys.ctx || settings.muted) return;
  const t = AudioSys.ctx.currentTime + 0.25;
  [440, 554, 659, 880].forEach((f, i) => AudioSys.tone(f, 0.18, 'triangle', 0.09, t + i * 0.08));
}

// Tiny step-sequenced synthwave loop: bass + arp + hats.
const Music = {
  bpm: 116, playing: false,
  bass: [55, 0, 55, 65.4, 0, 55, 49, 0, 55, 0, 55, 65.4, 73.4, 0, 82.4, 73.4],
  arp: [220, 261.6, 329.6, 440, 329.6, 261.6, 220, 261.6, 196, 246.9, 293.7, 392, 293.7, 246.9, 196, 246.9],
  start() {
    if (!AudioSys.ensure() || this.playing || !AudioSys.ctx) return;
    this.playing = true;
    this.step = 0;
    this.nextTime = AudioSys.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 90);
  },
  stop() { this.playing = false; if (this.timer) { clearInterval(this.timer); this.timer = null; } },
  schedule() {
    if (!this.playing) return;
    const spb = 60 / this.bpm / 2; // 8th notes
    while (this.nextTime < AudioSys.ctx.currentTime + 0.25) {
      if (!settings.muted) this.playStep(this.step, this.nextTime);
      this.nextTime += spb;
      this.step = (this.step + 1) % 16;
    }
  },
  playStep(s, t) {
    const c = AudioSys.ctx;
    const mg = AudioSys.musicBus.gain.value;
    const b = this.bass[s];
    if (b) {
      const o = c.createOscillator(), g = c.createGain();
      o.connect(g); g.connect(AudioSys.musicBus);
      o.type = 'sawtooth'; o.frequency.value = b;
      g.gain.setValueAtTime(0.34 * mg + 0.001, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.start(t); o.stop(t + 0.25);
    }
    if (s % 2 === 0) {
      const o = c.createOscillator(), g = c.createGain();
      o.connect(g); g.connect(AudioSys.musicBus);
      o.type = 'triangle'; o.frequency.value = this.arp[s] * 2;
      g.gain.setValueAtTime(0.10 * mg + 0.001, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.start(t); o.stop(t + 0.18);
    }
    if (s % 4 === 2) {
      const src = c.createBufferSource();
      src.buffer = AudioSys.noiseBuf;
      const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6000;
      const g = c.createGain();
      g.gain.setValueAtTime(0.10 * mg + 0.001, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      src.connect(f); f.connect(g); g.connect(AudioSys.musicBus);
      src.start(t); src.stop(t + 0.07);
    }
  }
};

// ---------- three.js boot ----------
let renderer = null, scene = null, camera = null;
let webglOK = false;
try {
  if (!window.THREE) throw new Error('three.js missing');
  renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W, H, false);
  renderer.setClearColor(0x05050f, 1);
  scene = new THREE.Scene();
  camera = new THREE.OrthographicCamera(0, W, H, 0, -50, 50);
  camera.position.set(0, 0, 10);
  camera.lookAt(0, 0, 0);
  webglOK = true;
} catch (err) {
  webglOK = false;
}

// ---------- Canvas-texture helpers ----------
function makeCanvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  return t;
}
let glowTex = null, gridTex = null;
const brickTexCache = {}, letterTexCache = {};
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function glowTexture() {
  if (glowTex) return glowTex;
  glowTex = makeCanvas(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    r.addColorStop(0.6, 'rgba(255,255,255,0.12)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  });
  return glowTex;
}
function brickTexture(color) {
  if (brickTexCache[color]) return brickTexCache[color];
  const t = makeCanvas(128, 48, (g, w, h) => {
    const rgb = hexToRgb(color);
    const base = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
    g.fillStyle = '#0a0a1c'; g.fillRect(0, 0, w, h);
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, base); grad.addColorStop(1, '#0a0a1c');
    g.globalAlpha = 0.85; g.fillStyle = grad;
    g.fillRect(5, 5, w - 10, h - 10);
    g.globalAlpha = 1;
    g.strokeStyle = base; g.lineWidth = 4;
    g.shadowColor = base; g.shadowBlur = 10;
    g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(8, 8, w - 16, 5);
  });
  brickTexCache[color] = t;
  return t;
}
function letterTexture(text, color) {
  const key = text + color;
  if (letterTexCache[key]) return letterTexCache[key];
  const t = makeCanvas(64, 64, (g) => {
    g.fillStyle = 'rgba(5,5,18,0.92)';
    g.beginPath(); g.arc(32, 32, 28, 0, Math.PI * 2); g.fill();
    g.strokeStyle = color; g.lineWidth = 4;
    g.shadowColor = color; g.shadowBlur = 12;
    g.beginPath(); g.arc(32, 32, 26, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#fff';
    g.font = 'bold ' + (text.length > 1 ? 20 : 26) + 'px monospace';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 32, 34);
  });
  letterTexCache[key] = t;
  return t;
}

// ---------- Background: scrolling grid + parallax stars + rails ----------
let gridMesh = null;
const starLayers = [];
function buildBackground() {
  gridTex = makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#05050f'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(34,211,238,0.28)'; g.lineWidth = 2;
    g.shadowColor = '#22d3ee'; g.shadowBlur = 6;
    g.strokeRect(1, 1, w - 2, h - 2);
    g.strokeStyle = 'rgba(168,85,247,0.12)'; g.lineWidth = 1;
    g.shadowBlur = 0;
    g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
    g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  });
  gridTex.wrapS = gridTex.wrapT = THREE.RepeatWrapping;
  gridTex.repeat.set(3.125, 2.35);
  const gridMat = new THREE.MeshBasicMaterial({ map: gridTex });
  gridMesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), gridMat);
  gridMesh.position.set(W / 2, H / 2, -20);
  scene.add(gridMesh);

  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(W, H),
    new THREE.MeshBasicMaterial({ color: 0x05050f, transparent: true, opacity: 0.45, depthWrite: false })
  );
  veil.position.set(W / 2, H / 2, -19);
  scene.add(veil);

  const starSpecs = [
    { n: 130, size: 5, speed: 14, color: 0x9fd8ff },
    { n: 70, size: 7, speed: 30, color: 0xf0abfc }
  ];
  starSpecs.forEach((spec) => {
    const pos = new Float32Array(spec.n * 3);
    for (let i = 0; i < spec.n; i++) {
      pos[i * 3] = Math.random() * W;
      pos[i * 3 + 1] = Math.random() * H;
      pos[i * 3 + 2] = -18;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: spec.color, size: spec.size, sizeAttenuation: false,
      transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const pts = new THREE.Points(geo, mat);
    pts.userData.speed = spec.speed;
    scene.add(pts);
    starLayers.push(pts);
  });

  // Arena rails: left / right / top energy walls.
  const railMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  const railGlowMat = new THREE.SpriteMaterial({
    map: glowTexture(), color: 0x22d3ee, transparent: true,
    opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false
  });
  const mkRail = (w, h, x, y) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1), railMat);
    m.position.set(x, y, -2); scene.add(m);
    const s = new THREE.Sprite(railGlowMat);
    s.position.set(x, y, -3); s.scale.set(w * 2.2, h * 4, 1); scene.add(s);
  };
  mkRail(6, H, 3, H / 2);
  mkRail(6, H, W - 3, H / 2);
  mkRail(W, 6, W / 2, H - 3);
}
function updateBackground(dt) {
  if (gridTex && !settings.reduceMotion) gridTex.offset.y -= dt * 0.03;
  starLayers.forEach((pts, li) => {
    const arr = pts.geometry.attributes.position.array;
    const sp = pts.userData.speed * (settings.reduceMotion ? 0.25 : 1) * dt;
    for (let i = 0; i < arr.length; i += 3) {
      arr[i + 1] -= sp;
      if (arr[i + 1] < 0) { arr[i + 1] = H; arr[i] = Math.random() * W; }
    }
    pts.geometry.attributes.position.needsUpdate = true;
    pts.material.opacity = 0.65 + 0.2 * Math.sin(elapsed * 2 + li * 2);
  });
}

// ---------- Paddle ----------
const paddle = { x: W / 2, w: 104, h: 14, baseW: 104, speed: 12 };
let paddleMesh = null, paddleGlow = null, cannonL = null, cannonR = null, shieldMesh = null;
function buildPaddle() {
  const g = new THREE.Group();
  paddleMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: 0x00ffff })
  );
  paddleMesh.scale.set(paddle.w, paddle.h, 1);
  g.add(paddleMesh);
  const edge = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  edge.scale.set(paddle.w, 3, 1);
  edge.position.y = 3;
  g.add(edge);
  paddleMesh.userData.edge = edge;
  paddleGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color: 0x00ffff, transparent: true, opacity: 0.75,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  paddleGlow.scale.set(paddle.w * 1.5, 64, 1);
  paddleGlow.position.z = -2;
  g.add(paddleGlow);
  const cannonMat = new THREE.MeshBasicMaterial({ color: 0xff66ff });
  cannonL = new THREE.Mesh(new THREE.BoxGeometry(8, 18, 1), cannonMat);
  cannonR = new THREE.Mesh(new THREE.BoxGeometry(8, 18, 1), cannonMat);
  cannonL.visible = cannonR.visible = false;
  g.add(cannonL); g.add(cannonR);
  g.position.set(paddle.x, PADDLE_Y, 0);
  scene.add(g);
  paddle.group = g;

  shieldMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(W - 40, 10),
    new THREE.MeshBasicMaterial({
      color: 0x4ade80, transparent: true, opacity: 0.5,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    })
  );
  shieldMesh.position.set(W / 2, FLOOR_Y + 4, 0);
  shieldMesh.visible = false;
  scene.add(shieldMesh);
}
function syncPaddleMesh() {
  const g = paddle.group;
  g.position.x = paddle.x;
  paddleMesh.scale.x = paddle.w;
  paddleMesh.userData.edge.scale.x = paddle.w;
  paddleGlow.scale.set(paddle.w * 1.5, 64, 1);
  const on = fx.laser > 0;
  cannonL.visible = cannonR.visible = on;
  cannonL.position.set(-paddle.w / 2 + 6, 12, 0);
  cannonR.position.set(paddle.w / 2 - 6, 12, 0);
  const pulse = 1 + 0.06 * Math.sin(elapsed * 10);
  paddleGlow.material.opacity = Math.min(1, 0.65 + 0.15 * Math.sin(elapsed * 6) + paddleHitGlow * 0.35);
  g.scale.set(pulse, 1, 1);
  shieldMesh.visible = fx.shield > 0;
  if (shieldMesh.visible) shieldMesh.material.opacity = 0.35 + 0.2 * Math.sin(elapsed * 8);
}

// ---------- Balls + trails ----------
const balls = [];
const ballGeo = webglOK ? new THREE.SphereGeometry(8, 18, 14) : null;
const TRAIL_N = 12;
function spawnBall(stuck) {
  if (balls.length >= MAX_BALLS) return null;
  const grp = new THREE.Group();
  const core = new THREE.Mesh(ballGeo, new THREE.MeshBasicMaterial({ color: 0xff2266 }));
  grp.add(core);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color: 0xff2266, transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  glow.scale.set(46, 46, 1);
  grp.add(glow);
  // Trail: one Points cloud per ball, ring-buffered.
  const tPos = new Float32Array(TRAIL_N * 3);
  const tCol = new Float32Array(TRAIL_N * 3);
  const tGeo = new THREE.BufferGeometry();
  tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
  tGeo.setAttribute('color', new THREE.BufferAttribute(tCol, 3));
  const trail = new THREE.Points(tGeo, new THREE.PointsMaterial({
    size: 9, sizeAttenuation: false, vertexColors: true,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  trail.frustumCulled = false;
  scene.add(trail);
  scene.add(grp);
  const speed = Math.min(9, 5.4 + level * 0.28);
  const ball = {
    grp: grp, core: core, glow: glow, trail: trail,
    tHead: 0,
    x: paddle.x, y: PADDLE_Y + 16, dx: (breakerRandom() < 0.5 ? -1 : 1) * speed * 0.55,
    dy: stuck ? 0 : speed, r: 8, stuck: !!stuck, fire: fx.fire > 0
  };
  if (stuck) { ball.dx = speed * 0.55; ball.dy = 0; }
  for (let i = 0; i < TRAIL_N; i++) {
    tPos[i * 3] = ball.x; tPos[i * 3 + 1] = ball.y; tPos[i * 3 + 2] = -1;
  }
  balls.push(ball);
  return ball;
}
function removeBall(i) {
  scene.remove(balls[i].grp);
  scene.remove(balls[i].trail);
  balls[i].trail.geometry.dispose();
  balls[i].trail.material.dispose();
  balls.splice(i, 1);
}
function ballSpeedSet(b, speed) {
  const cur = Math.hypot(b.dx, b.dy) || 1;
  b.dx = b.dx / cur * speed;
  b.dy = b.dy / cur * speed;
}
function updateBallTrail(b) {
  const p = b.trail.geometry.attributes.position.array;
  const c = b.trail.geometry.attributes.color.array;
  b.tHead = (b.tHead + 1) % TRAIL_N;
  p[b.tHead * 3] = b.x; p[b.tHead * 3 + 1] = b.y; p[b.tHead * 3 + 2] = -1;
  const hot = b.fire ? [1, 0.45, 0.1] : [1, 0.12, 0.4];
  for (let i = 0; i < TRAIL_N; i++) {
    const age = (b.tHead - i + TRAIL_N * 2) % TRAIL_N;
    const f = 1 - age / TRAIL_N;
    c[i * 3] = hot[0] * f * f; c[i * 3 + 1] = hot[1] * f * f; c[i * 3 + 2] = hot[2] * f * f;
  }
  // Reorder so index 0 is newest for a clean fade.
  const P = new Float32Array(TRAIL_N * 3), C = new Float32Array(TRAIL_N * 3);
  for (let i = 0; i < TRAIL_N; i++) {
    const src = (b.tHead - i + TRAIL_N * 2) % TRAIL_N;
    P[i * 3] = p[src * 3]; P[i * 3 + 1] = p[src * 3 + 1]; P[i * 3 + 2] = -1;
    C[i * 3] = c[src * 3]; C[i * 3 + 1] = c[src * 3 + 1]; C[i * 3 + 2] = c[src * 3 + 2];
  }
  p.set(P); c.set(C);
  b.trail.geometry.attributes.position.needsUpdate = true;
  b.trail.geometry.attributes.color.needsUpdate = true;
}

// ---------- Pooled particles (single draw call) ----------
const PMAX = 1400;
let pGeo = null, pPts = null;
const pX = new Float32Array(PMAX), pY = new Float32Array(PMAX);
const pVX = new Float32Array(PMAX), pVY = new Float32Array(PMAX);
const pLife = new Float32Array(PMAX), pMax = new Float32Array(PMAX);
const pR = new Float32Array(PMAX), pG = new Float32Array(PMAX), pB = new Float32Array(PMAX);
let pAlive = 0;
function buildParticles() {
  pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PMAX * 3), 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(PMAX * 3), 3));
  pPts = new THREE.Points(pGeo, new THREE.PointsMaterial({
    size: 7, sizeAttenuation: false, vertexColors: true,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  pPts.frustumCulled = false;
  scene.add(pPts);
}
function burst(x, y, hex, count, power) {
  if (settings.reduceMotion) count = Math.ceil(count * 0.3);
  const rgb = hexToRgb(hex);
  const pw = power || 260;
  for (let k = 0; k < count; k++) {
    if (pAlive >= PMAX) return;
    const i = pAlive++;
    const a = Math.random() * Math.PI * 2;
    const sp = (0.25 + Math.random() * 0.75) * pw;
    pX[i] = x; pY[i] = y;
    pVX[i] = Math.cos(a) * sp; pVY[i] = Math.sin(a) * sp;
    pLife[i] = pMax[i] = 0.35 + Math.random() * 0.5;
    const w = 0.6 + Math.random() * 0.4;
    pR[i] = rgb[0] / 255 * w; pG[i] = rgb[1] / 255 * w; pB[i] = rgb[2] / 255 * w;
  }
}
function updateParticles(dt) {
  const pos = pGeo.attributes.position.array;
  const col = pGeo.attributes.color.array;
  for (let i = pAlive - 1; i >= 0; i--) {
    pLife[i] -= dt;
    if (pLife[i] <= 0) {
      const l = --pAlive;
      pX[i] = pX[l]; pY[i] = pY[l]; pVX[i] = pVX[l]; pVY[i] = pVY[l];
      pLife[i] = pLife[l]; pMax[i] = pMax[l];
      pR[i] = pR[l]; pG[i] = pG[l]; pB[i] = pB[l];
      continue;
    }
    pVY[i] -= 320 * dt;
    pX[i] += pVX[i] * dt; pY[i] += pVY[i] * dt;
    const f = pLife[i] / pMax[i];
    pos[i * 3] = pX[i]; pos[i * 3 + 1] = pY[i]; pos[i * 3 + 2] = -1;
    col[i * 3] = pR[i] * f; col[i * 3 + 1] = pG[i] * f; col[i * 3 + 2] = pB[i] * f;
  }
  // Park dead vertices far away.
  for (let i = pAlive; i < Math.min(pAlive + 8, PMAX); i++) {
    pos[i * 3 + 2] = -100;
  }
  pGeo.attributes.position.needsUpdate = true;
  pGeo.attributes.color.needsUpdate = true;
  pGeo.setDrawRange(0, Math.max(pAlive, 1));
}

// ---------- Shockwave rings (pooled) ----------
const waves = [];
function buildWaves() {
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(8, 12, 40),
      new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      })
    );
    m.visible = false;
    scene.add(m);
    waves.push({ mesh: m, t: 0, dur: 0.4 });
  }
}
function shockwave(x, y, hex, dur) {
  if (settings.reduceMotion) return;
  const w = waves.find((v) => !v.mesh.visible) || waves[0];
  w.mesh.visible = true;
  w.mesh.position.set(x, y, 1);
  w.mesh.material.color.set(hex);
  w.t = 0; w.dur = dur || 0.4;
}
function updateWaves(dt) {
  waves.forEach((w) => {
    if (!w.mesh.visible) return;
    w.t += dt;
    const f = w.t / w.dur;
    if (f >= 1) { w.mesh.visible = false; return; }
    const s = 1 + f * 9;
    w.mesh.scale.set(s, s, 1);
    w.mesh.material.opacity = 0.8 * (1 - f);
  });
}

// ---------- DOM floaters + toast ----------
const floaterPool = [];
function buildFloaters() {
  for (let i = 0; i < 14; i++) {
    const d = document.createElement('div');
    d.className = 'nb-floater';
    d.style.display = 'none';
    elFloaters.appendChild(d);
    floaterPool.push({ el: d, t: 0, dur: 0.9, x: 0, y: 0 });
  }
}
function worldToScreen(x, y) {
  const r = canvas.getBoundingClientRect();
  return { x: (x / W) * r.width, y: (1 - y / H) * r.height };
}
function floater(x, y, text, color) {
  const f = floaterPool.find((v) => v.el.style.display === 'none') || floaterPool[0];
  const s = worldToScreen(x, y);
  f.x = s.x; f.y = s.y; f.t = 0;
  f.el.textContent = text;
  f.el.style.color = color || '#fff';
  f.el.style.display = 'block';
  f.el.style.left = s.x + 'px';
  f.el.style.top = s.y + 'px';
  f.el.style.opacity = '1';
}
function updateFloaters(dt) {
  floaterPool.forEach((f) => {
    if (f.el.style.display === 'none') return;
    f.t += dt;
    const k = f.t / f.dur;
    if (k >= 1) { f.el.style.display = 'none'; return; }
    f.el.style.top = (f.y - k * 60) + 'px';
    f.el.style.opacity = String(1 - k);
  });
}
function toast(text, dur) {
  elToast.textContent = text;
  elToast.classList.remove('hidden');
  toastTimer = dur || 1.6;
}
function updateToast(dt) {
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) elToast.classList.add('hidden');
  }
}
function showHype(title, sub, color, dur) {
  if (!elHype) return;
  elHype.style.setProperty('--hype-color', color || '#22d3ee');
  elHype.innerHTML = '';
  const strong = document.createElement('strong');
  strong.className = 'nb-hype-title';
  strong.textContent = title;
  elHype.appendChild(strong);
  if (sub) {
    const span = document.createElement('span');
    span.className = 'nb-hype-sub';
    span.textContent = sub;
    elHype.appendChild(span);
  }
  elHype.classList.remove('hidden');
  elHype.style.animation = 'none';
  void elHype.offsetWidth;
  elHype.style.animation = '';
  hypeTimer = dur || 2.1;
}
function hideHype() {
  hypeTimer = 0;
  if (elHype) elHype.classList.add('hidden');
}
function updateHype(dt) {
  if (hypeTimer > 0) {
    hypeTimer -= dt;
    if (hypeTimer <= 0) hideHype();
  }
}

// ---------- Bricks ----------
const bricks = [];
const brickGeo = webglOK ? new THREE.PlaneGeometry(1, 1) : null;
const brickMatCache = {};
const ROW_COLORS = ['#ff2d78', '#c724ff', '#22d3ee', '#4ade80', '#facc15', '#fb7185', '#60a5fa'];
const ROW_POINTS = [50, 40, 30, 25, 20, 15, 10];
function brickMaterial(color) {
  if (!brickMatCache[color]) {
    brickMatCache[color] = new THREE.MeshBasicMaterial({ map: brickTexture(color) });
  }
  return brickMatCache[color];
}
function addBrick(x, y, w, h, color, hp, points, weaver, angle) {
  const m = new THREE.Mesh(brickGeo, brickMaterial(color));
  m.position.set(x, y, 0);
  m.scale.set(w, h, 1);
  m.rotation.z = angle || 0;
  scene.add(m);
  const b = {
    mesh: m, x: x, y: y, w: w, h: h, color: color,
    hp: hp, maxHp: hp, points: points, alive: true,
    flash: 0, fireCd: 0, weaver: weaver || 0, baseX: x, angle: angle || 0
  };
  bricks.push(b);
  return b;
}
function clearBricks() {
  bricks.forEach((b) => scene.remove(b.mesh));
  bricks.length = 0;
}
function isBossLevel(lv) { return lv % 4 === 0; }
const LEVEL_PATTERNS = [
  ['...##....', '..####..', '.######.', '########', '##....##'],
  ['#.......#', '##.....##', '###...###', '####.####', '#########'],
  ['#..#..#..#', '.#..#..#..', '..#..#..#.', '...#..#..#', '..#..#..#.', '.#..#..#..'],
  ['##......##', '.##....##.', '..##..##..', '...####...', '..##..##..', '.##....##.'],
  ['#.#.#.#.#.', '.#.#.#.#.#', '#.#.#.#.#.', '.#.#.#.#.#', '#.#.#.#.#.', '.#.#.#.#.#'],
  ['##......##', '###....###', '####..####', '##########', '##.####.##', '##......##'],
  ['#.........', '###.......', '#####.....', '#######...', '#########.', '##########'],
  ['##########', '##......##', '##.####.##', '##.####.##', '##......##', '##########']
];
function buildLevel(lv) {
  clearBricks();
  if (boss) { scene.remove(boss.grp); boss = null; }
  if (elBossBar) elBossBar.classList.add('hidden');
  const cols = 10, bw = 68, bh = 24, gap = 6;
  const totalW = cols * (bw + gap) - gap;
  const x0 = (W - totalW) / 2;
  const yTop = H - 100;
  if (isBossLevel(lv)) {
    buildBoss(lv);
    buildPatternBricks(lv, x0, yTop - 120, bw, bh, gap, 1, 0, 2);
    toast('⚠ VOID WARDEN — SECTOR ' + lv + ' ⚠', 2.2);
  } else {
    const armored = lv <= 1 ? 2 : lv < 4 ? 2 : 3;
    buildPatternBricks(lv, x0, yTop, bw, bh, gap, armored, lv >= 5 && !settings.reduceMotion ? 18 + lv * 2 : 0);
    if (lv > 1) toast('SECTOR ' + lv, 1.4);
  }
  updateHUD(true);
}
function buildPatternBricks(lv, x0, yTop, bw, bh, gap, armored, weaver, rowOffset) {
  const offset = breakerDaily ? breakerDaily.entry.seed % LEVEL_PATTERNS.length : 0;
  const pattern = LEVEL_PATTERNS[(lv - 1 + offset) % LEVEL_PATTERNS.length];
  const rows = pattern.length;
  for (let r = 0; r < rows; r++) {
    const row = pattern[r];
    const rowInset = ((10 - row.length) * (bw + gap)) / 2;
    for (let c = 0; c < row.length; c++) {
      if (row[c] !== '#') continue;
      const x = x0 + rowInset + c * (bw + gap) + bw / 2;
      const y = yTop - (rowOffset || 0) - r * (bh + gap);
      const color = ROW_COLORS[(r + Math.floor((lv - 1) / 2)) % ROW_COLORS.length];
      const hp = r < armored ? (lv >= 6 ? 3 : 2) : (lv >= 7 && (c + r) % 4 === 0 ? 2 : 1);
      // Alternating slanted rows make the silhouette change from sector to sector.
      const slant = (r + lv) % 3 === 1 ? ((lv % 2 ? 1 : -1) * (0.12 + (lv % 3) * 0.035)) : 0;
      addBrick(x, y, bw, bh, color, hp, ROW_POINTS[r % ROW_POINTS.length] + lv * 5,
        weaver && r % 2 === 0 ? weaver : 0, slant);
    }
  }
}

// ---------- Boss: the Void Warden ----------
function buildBoss(lv) {
  const grp = new THREE.Group();
  const bw = 230, bh = 38;
  const tex = makeCanvas(256, 48, (g, w, h) => {
    g.fillStyle = '#16060f'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f43f5e'; g.lineWidth = 5;
    g.shadowColor = '#f43f5e'; g.shadowBlur = 14;
    g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#f43f5e';
    for (let i = 0; i < 6; i++) g.fillRect(18 + i * 38, h / 2 - 6, 18, 12);
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(w / 2, h / 2, 7, 0, Math.PI * 2); g.fill();
  });
  const core = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshBasicMaterial({ map: tex }));
  grp.add(core);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color: 0xf43f5e, transparent: true, opacity: 0.7,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  glow.scale.set(bw * 1.3, 130, 1);
  glow.position.z = -2;
  grp.add(glow);
  grp.position.set(W / 2, H - 150, 0);
  scene.add(grp);
  const hp = 8 + lv * 2;
  boss = {
    grp: grp, core: core, x: W / 2, y: H - 150, w: bw, h: bh,
    hp: hp, maxHp: hp, t: 0, dropT: 5, flash: 0, name: 'VOID WARDEN'
  };
  if (elBossBar) elBossBar.classList.remove('hidden');
  if (elBossName) elBossName.textContent = '👾 ' + boss.name + ' — SECTOR ' + lv;
  updateBossBar();
}
function updateBossBar() {
  if (!boss) return;
  elBossFill.style.width = Math.max(0, boss.hp / boss.maxHp * 100) + '%';
}
function damageBoss(amount, hx, hy) {
  if (!boss) return;
  boss.hp -= amount;
  boss.flash = 0.12;
  updateBossBar();
  burst(hx, hy, '#f43f5e', 10, 300);
  sfxBrick(true);
  addShake(2, 0.15);
  if (boss.hp <= 0) killBoss();
}
function killBoss() {
  const bx = boss.x, by = boss.y;
  burst(bx, by, '#f43f5e', 60, 420);
  burst(bx, by, '#ffffff', 30, 300);
  shockwave(bx, by, '#f43f5e', 0.6);
  addShake(7, 0.5);
  sfxBossDie();
  const bonus = 1000 + level * 100;
  addScore(bonus, bx, by, '#f43f5e');
  floater(bx, by + 30, 'WARDEN DOWN +' + bonus, '#f43f5e');
  scene.remove(boss.grp);
  boss = null;
  if (elBossBar) elBossBar.classList.add('hidden');
  // Detonate the escort for a satisfying finish.
  bricks.forEach((b) => {
    if (!b.alive) return;
    b.alive = false;
    scene.remove(b.mesh);
    burst(b.x, b.y, b.color, 8, 240);
  });
  for (let i = 0; i < 3; i++) spawnDrop(bx + (i - 1) * 60, by, false);
}

// ---------- Falling drops: power-ups (+) and hazards (X) ----------
const drops = [];
const POWER_DEFS = {
  multiball: { label: '3B', color: '#22d3ee', desc: 'MULTIBALL!' },
  wide: { label: 'W', color: '#4ade80', desc: 'WIDE PADDLE!' },
  laser: { label: 'L', color: '#ff2d78', desc: 'LASER CANNONS!' },
  slow: { label: 'S', color: '#facc15', desc: 'SLOW-MO!' },
  shield: { label: 'A', color: '#4ade80', desc: 'AEGIS SHIELD!' },
  fire: { label: 'F', color: '#fb923c', desc: 'FIREBALL!' },
  life: { label: '+', color: '#f0abfc', desc: 'EXTRA LIFE!' }
};
function spawnDrop(x, y, forceKind) {
  let kind = forceKind;
  if (!kind) {
    if (breakerRandom() > 0.24) return;
    const pool = ['multiball', 'multiball', 'wide', 'wide', 'laser', 'laser',
      'slow', 'shield', 'fire', 'fire', 'life'];
    kind = pool[Math.floor(breakerRandom() * pool.length)];
  }
  const hazard = kind === 'virus';
  const color = hazard ? '#f43f5e' : POWER_DEFS[kind].color;
  const label = hazard ? 'X' : POWER_DEFS[kind].label;
  const grp = new THREE.Group();
  const orb = new THREE.Sprite(new THREE.SpriteMaterial({
    map: letterTexture(label, color), transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  orb.scale.set(34, 34, 1);
  grp.add(orb);
  grp.position.set(x, y, 0);
  scene.add(grp);
  drops.push({ grp: grp, kind: kind, x: x, y: y, vy: hazard ? 150 : 120, t: 0, hazard: hazard });
}
function clearDrops() {
  drops.forEach((d) => scene.remove(d.grp));
  drops.length = 0;
}

// ---------- Lasers (pooled) ----------
const lasers = [];
function buildLasers() {
  const geo = new THREE.BoxGeometry(5, 20, 1);
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xff7bff }));
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture(), color: 0xff2d78, transparent: true, opacity: 0.8,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    glow.scale.set(30, 44, 1);
    m.add(glow);
    m.visible = false;
    scene.add(m);
    lasers.push({ mesh: m, x: 0, y: 0, active: false });
  }
}
function fireLasers() {
  let fired = false;
  for (let side = -1; side <= 1; side += 2) {
    const l = lasers.find((v) => !v.active);
    if (!l) break;
    l.active = true;
    l.x = paddle.x + side * (paddle.w / 2 - 6);
    l.y = PADDLE_Y + 22;
    l.mesh.position.set(l.x, l.y, 0);
    l.mesh.visible = true;
    fired = true;
  }
  if (fired) sfxLaser();
}

// ---------- Scoring / HUD / shake ----------
let hudCache = { score: -1, hi: -1, level: -1, lives: -1, combo: -1, rankTier: -1, mbBestTenths: -1, mbBeating: false };
function addShake(mag, dur) {
  if (!settings.shake || settings.reduceMotion) return;
  shakeMag = Math.min(9, Math.max(shakeMag, mag));
  shakeTime = Math.max(shakeTime, dur);
}
function multiplier() { return Math.min(8, 1 + Math.floor(combo / 4)); }
function addScore(base, x, y, color) {
  const pts = base * multiplier();
  score += pts;
  if (!breakerDaily && score > highScore) {
    highScore = score;
    neonWriteRecord('neonBreakerHighScore', highScore);
    if (hisEl) hisEl.textContent = highScore;
  }
  if (x !== undefined) floater(x, y, '+' + pts, color || '#fff');
  updateHUD();
}
function countActiveBalls() {
  let n = 0;
  for (let i = 0; i < balls.length; i++) if (!balls[i].stuck) n++;
  return n;
}
function updateHUD(force) {
  const rank = getRankInfo(stagesCleared);
  const mbTenths = Math.round(bestMultiBallTime * 10);
  const mbBeating = countActiveBalls() >= 2 && multiBallRecordBeaten;
  if (!force && hudCache.score === score && hudCache.level === level &&
      hudCache.lives === lives && hudCache.combo === combo && hudCache.hi === highScore &&
      hudCache.rankTier === rank.tier && hudCache.mbBestTenths === mbTenths &&
      hudCache.mbBeating === mbBeating) {
    updateTimers();
    return;
  }
  hudCache = {
    score: score, hi: highScore, level: level, lives: lives, combo: combo,
    rankTier: rank.tier, mbBestTenths: mbTenths, mbBeating: mbBeating
  };
  elScore.textContent = score;
  elHi.textContent = 'HI ' + highScore;
  elLevel.textContent = 'LV ' + level + (isBossLevel(level) ? ' 👾' : '');
  let hearts = '';
  for (let i = 0; i < Math.max(0, Math.min(lives, 5)); i++) hearts += '●';
  elLives.textContent = hearts || '—';
  if (elRank) {
    elRank.textContent = rank.title;
    elRank.style.color = rank.color;
  }
  if (elMbBest) {
    if (mbTenths > 0) {
      elMbBest.textContent = (mbBeating ? '★ MB ' : 'MB BEST ') + formatDuration(bestMultiBallTime);
      elMbBest.classList.toggle('is-record', mbBeating);
      elMbBest.classList.remove('hidden');
    } else {
      elMbBest.classList.add('hidden');
    }
  }
  if (combo >= 4) {
    elCombo.classList.remove('hidden');
    elCombo.textContent = 'COMBO ×' + multiplier() + ' (' + combo + ')';
  } else {
    elCombo.classList.add('hidden');
  }
  updateTimers();
}
function updateTimers() {
  const defs = [
    ['laser', fx.laser, '#ff2d78'],
    ['slow', fx.slow, '#facc15'],
    ['shield', fx.shield, '#4ade80'],
    ['fire', fx.fire, '#fb923c']
  ];
  let html = '';
  const activeBalls = countActiveBalls();
  if (activeBalls >= 2 && gameState === 'playing') {
    if (multiBallRecordBeaten) {
      html += '<span class="nb-timer nb-timer-record">★ ' + activeBalls + '× BALLS ' + formatDuration(multiBallTime) + ' NEW BEST</span>';
    } else if (bestMultiBallTime >= 1) {
      html += '<span class="nb-timer nb-timer-multi">' + activeBalls + '× BALLS ' + formatDuration(multiBallTime) + ' · BEST ' + formatDuration(bestMultiBallTime) + '</span>';
    } else {
      html += '<span class="nb-timer nb-timer-multi">' + activeBalls + '× BALLS ' + formatDuration(multiBallTime) + '</span>';
    }
  }
  defs.forEach((d) => {
    if (d[1] > 0) html += '<span class="nb-timer" style="color:' + d[2] + ';border-color:' + d[2] + '">' + d[0] + ' ' + Math.ceil(d[1]) + 's</span>';
  });
  if (elTimerBar._html !== html) { elTimerBar.innerHTML = html; elTimerBar._html = html; }
}
function updateStartRecords() {
  if (!elStartRecords) return;
  const parts = [];
  if (highScore > 0) parts.push('HI ' + highScore);
  if (bestMultiBallTime > 0) parts.push('MB RECORD ' + formatDuration(bestMultiBallTime));
  if (bestStagesCleared >= RANK_STEP) parts.push('TOP RANK: ' + getRankInfo(bestStagesCleared).title);
  if (parts.length > 0) {
    elStartRecords.textContent = parts.join(' · ');
    elStartRecords.classList.remove('hidden');
  } else {
    elStartRecords.classList.add('hidden');
  }
}

// ---------- Input: keyboard + mouse + touch ----------
const keys = {};
let pointerX = W / 2, usePointer = false;
document.addEventListener('keydown', (e) => {
  if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
  if (e.code === 'Space' && e.target?.closest?.('button, a[href]')) return;
  if (e.repeat && ['Space', 'KeyP', 'Escape', 'KeyM'].includes(e.code)) return;
  keys[e.code] = true;
  if (e.code === 'Space') {
    e.preventDefault();
    if (gameState === 'start') startGame();
    else if (gameState === 'gameOver' || gameState === 'win') restartGame();
    else if (gameState === 'playing') launchStuck();
  }
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (gameState === 'playing') pauseGame();
    else if (gameState === 'paused') resumeGame();
  }
  if (e.code === 'KeyM') setMuted(!settings.muted);
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
});
document.addEventListener('keyup', (e) => { keys[e.code] = false; });
function canvasToWorld(clientX) {
  const r = canvas.getBoundingClientRect();
  return (clientX - r.left) * (W / r.width);
}
canvas.addEventListener('mousemove', (e) => {
  pointerX = canvasToWorld(e.clientX);
  usePointer = true;
});
canvas.addEventListener('mousedown', (e) => {
  AudioSys.ensure();
  pointerX = canvasToWorld(e.clientX);
  usePointer = true;
  if (gameState === 'playing') {
    if (fx.laser > 0 && fx.laserCd <= 0) { fireLasers(); fx.laserCd = 0.3; }
    launchStuck();
  }
});
function setPaddleFromClientX(clientX) {
  usePointer = true;
  pointerX = canvasToWorld(clientX);
  paddle.x = Math.max(paddle.w / 2 + 6, Math.min(W - paddle.w / 2 - 6, pointerX));
}
canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  AudioSys.ensure();
  setPaddleFromClientX(e.touches[0].clientX);
  if (gameState === 'start') startGame();
  else if (gameState === 'gameOver' || gameState === 'win') restartGame();
  else if (gameState === 'playing') launchStuck();
}, { passive: false });
canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  setPaddleFromClientX(e.touches[0].clientX);
}, { passive: false });
canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  if (gameState === 'playing') launchStuck();
}, { passive: false });
(function () {
  const frame = document.querySelector('.TEMPLATE-4weird-game-frame');
  if (frame) frame.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
})();
function launchStuck() {
  const s = balls.find((b) => b.stuck);
  if (s) {
    if (!runInput && !demoMode) {
      runInput = true;
      trackNeon('first_input', { ms_since_interactive: Math.round(performance.now() - runStarted) });
    }
    s.stuck = false;
    const speed = Math.min(9, 5.4 + level * 0.28);
    s.dy = speed;
    s.dx = (breakerRandom() < 0.5 ? -1 : 1) * speed * 0.4;
    AudioSys.tone(700, 0.08, 'square', 0.06);
  } else if (fx.laser > 0 && fx.laserCd <= 0 && gameState === 'playing') {
    fireLasers();
    fx.laserCd = 0.3;
  }
}

// ---------- Menus / flow ----------
function hideAllOverlays() {
  [elStart, elPause, elOver, elWin].forEach((el) => el && el.classList.add('hidden'));
}
let runStartingBest = 0;
let runStarted = 0;
let runInput = false;
let runFrames = 0;
let scoreCard = null;
let scoreCardImage = null;
function trackNeon(event, data) {
  if (!demoMode) window.GGGArcadeEvent?.(event, 'neonbreaker', data);
}
function startGame() {
  breakerBoard?.start();
  breakerDaily?.start();
  levelTransitionToken++;
  neonClock.reset();
  AudioSys.ensure();
  Music.start();
  sfxClick();
  gameState = 'playing';
  breakerShell?.update("start");
  runStartingBest = highScore;
  runStarted = performance.now();
  runInput = false;
  runFrames = 0;
  trackNeon('game_start');
  score = 0; level = 1; lives = 3; combo = 0;
  stagesCleared = 0;
  runBestMultiBallTime = 0;
  multiBallRunBeatRecord = false;
  resetActiveMultiBallStreak(false);
  hideHype();
  const banner = $('nb-clear-banner');
  if (banner) banner.classList.add('hidden');
  toastTimer = 0;
  if (elToast) elToast.classList.add('hidden');
  won = false; endless = false;
  fx.laser = fx.slow = fx.shield = fx.fire = 0;
  timeScale = 1;
  resetEntities();
  buildLevel(1);
  hideAllOverlays();
  updateHUD(true);
  toast('SMASH THE GRID!', 1.4);
}
function restartGame() {
  trackNeon('replay', { from: gameState === 'paused' ? 'pause' : 'game_over' });
  hideAllOverlays();
  startGame();
}
function pauseGame() {
  if (gameState !== 'playing') return;
  gameState = 'paused';
  Music.stop();
  elPause.classList.remove('hidden');
  breakerShell?.update("pause");
}
function resumeGame() {
  if (gameState !== 'paused') return;
  neonClock.reset();
  gameState = 'playing';
  Music.start();
  elPause.classList.add('hidden');
  breakerShell?.update("resume");
}
function gameOver(dailyWon = false) {
  if (gameState === 'gameOver') return;
  gameState = 'gameOver';
  trackNeon('game_over', { score });
  if (!demoMode) neonWriteRecord('arcade:completed-game', 'yes');
  Music.stop();
  sfxLose();
  resetActiveMultiBallStreak(false);
  hideHype();
  if (!breakerDaily && score > highScore) {
    highScore = score;
    neonWriteRecord('neonBreakerHighScore', highScore);
  }
  if (!breakerDaily && stagesCleared > bestStagesCleared) {
    bestStagesCleared = stagesCleared;
    neonWriteRecord('neonBreakerBestStagesCleared', bestStagesCleared);
  }
  if (hisEl) hisEl.textContent = highScore;
  elOver.querySelector('h2').textContent = dailyWon ? 'Daily Sector cleared' : 'Game Over';
  $('TEMPLATE-4weird-final-score').textContent = score;
  $('TEMPLATE-4weird-final-level').textContent = level;
  $('nb-over-best').textContent = breakerDaily ? 'Daily challenge' :
    (score > runStartingBest ? 'New best! ' : 'Best: ') + highScore.toLocaleString();
  $('nb-share-status').textContent = '';
  const weekly = !demoMode && window.GGGProgress?.reportWeekly('neonbreaker', 'points', score,
    elOver.querySelector('.TEMPLATE-4weird-overlay-content'),
    !breakerDaily || !window.GGGDaily.read(breakerDaily.entry.date));
  scoreCard = {
    title: 'Neon Breaker',
    result: score.toLocaleString() + ' points',
    detail: 'Sector ' + level + ' · ' + getRankInfo(stagesCleared).title +
      (weekly?.done ? ' · Weekly challenge complete' : ''),
    url: 'https://games.givegigs.com/ggg/info/neonbreaker',
    filename: 'neon-breaker-score.png',
    accent: '#22d3ee'
  };
  scoreCardImage = null;
  const preparing = scoreCard;
  window.GGGResultShare.createCard(preparing).then((image) => {
    if (scoreCard === preparing) scoreCardImage = image;
  }).catch(() => {});
  if (elOverRank) elOverRank.textContent = 'Rank: ' + getRankInfo(stagesCleared).title;
  if (elOverMultiBall) {
    let mbText = '';
    if (runBestMultiBallTime > 0) {
      mbText = 'Multi-Ball Streak: ' + formatDuration(runBestMultiBallTime) +
        (multiBallRunBeatRecord ? ' ★ NEW RECORD!' : ' (Best: ' + formatDuration(bestMultiBallTime) + ')');
    } else if (bestMultiBallTime > 0) {
      mbText = 'Multi-Ball Record: ' + formatDuration(bestMultiBallTime);
    }
    elOverMultiBall.textContent = mbText;
    elOverMultiBall.classList.toggle('hidden', !mbText);
  }
  elOver.classList.remove('hidden');
  if (!demoMode) {
    breakerShell?.finished({
      score, legacyBest: runStartingBest, daily: Boolean(breakerDaily), won: dailyWon,
      detail: 'Sector ' + level + ' · ' + getRankInfo(stagesCleared).title
    });
    breakerShell?.update();
  }
  if (!demoMode) breakerBoard?.finish(score, elOver.querySelector('.TEMPLATE-4weird-overlay-content'), !breakerDaily || !window.GGGDaily.read(breakerDaily.entry.date));
  if (!demoMode) breakerDaily?.finish(score, score.toLocaleString() + ' points · ' + stagesCleared + '/4 sectors cleared');
  updateStartRecords();
  updateHUD(true);
}
function victory() {
  gameState = 'win';
  if (!demoMode) neonWriteRecord('arcade:completed-game', 'yes');
  won = true;
  Music.stop();
  resetActiveMultiBallStreak(false);
  hideHype();
  sfxClear();
  setTimeout(() => sfxClear(), 400);
  const rank = getRankInfo(stagesCleared);
  $('TEMPLATE-4weird-win-score').textContent = score;
  if (elWinMsg) {
    elWinMsg.textContent = 'You smashed the Void Warden and cleared ' + WIN_LEVEL + ' sectors, ' + rank.prose + '.';
  }
  if (elWinStats) {
    elWinStats.textContent = 'Rank: ' + rank.title +
      (bestMultiBallTime > 0 ? ' · Multi-Ball Record: ' + formatDuration(bestMultiBallTime) + (multiBallRunBeatRecord ? ' ★' : '') : '');
  }
  elWin.classList.remove('hidden');
  breakerShell?.update();
  if (!demoMode) window.GGGProgress?.reportWeekly('neonbreaker', 'points', score,
    elWin.querySelector('.TEMPLATE-4weird-overlay-content'));
  burst(W / 2, H / 2, '#22d3ee', 80, 420);
  burst(W / 2, H / 2, '#f0abfc', 60, 360);
  shockwave(W / 2, H / 2, '#22d3ee', 0.8);
  updateStartRecords();
  updateHUD(true);
}
function resetEntities() {
  paddleHitGlow = 0;
  balls.slice().forEach((_, i) => removeBall(0));
  clearBricks();
  clearDrops();
  lasers.forEach((l) => { l.active = false; l.mesh.visible = false; });
  if (boss) { scene.remove(boss.grp); boss = null; }
  if (elBossBar) elBossBar.classList.add('hidden');
  paddle.x = W / 2;
  paddle.w = paddle.baseW;
  combo = 0;
  spawnBall(true);
}
function levelComplete() {
  if (gameState !== 'playing') return;
  gameState = 'levelClear';
  breakerShell?.update();
  resetActiveMultiBallStreak(false);
  hideHype();
  const clearedLevel = level;
  const bonus = 250 + clearedLevel * 50;
  const prevRank = getRankInfo(stagesCleared);
  stagesCleared = Math.max(stagesCleared, clearedLevel);
  if (!breakerDaily && stagesCleared > bestStagesCleared) {
    bestStagesCleared = stagesCleared;
    neonWriteRecord('neonBreakerBestStagesCleared', bestStagesCleared);
  }
  const rank = getRankInfo(stagesCleared);
  const promoted = rank.tier > prevRank.tier;
  sfxClear();
  addScore(bonus, W / 2, H / 2, '#4ade80');
  if (breakerDaily && clearedLevel === 4) {
    gameOver(true);
    return;
  }
  floater(W / 2, H / 2 + 30, 'SECTOR CLEAR! +' + bonus, '#4ade80');
  const banner = $('nb-clear-banner');
  if (banner) {
    banner.innerHTML =
      '<strong>SECTOR ' + clearedLevel + ' CLEARED!</strong>' +
      '<span>+' + bonus + ' BONUS · NICE WORK, ' + rank.title + '</span>' +
      (promoted ? '<em class="nb-rank-up" style="color:' + rank.color + '">★ RANK UP: ' + rank.title + ' ★</em>' : '');
    banner.classList.remove('hidden');
  }
  if (promoted) {
    sfxRankUp();
    burst(W / 2, H / 2, rank.color, 45, 360);
    shockwave(W / 2, H / 2, rank.color, 0.65);
  }
  updateHUD(true);
  const token = ++levelTransitionToken;
  window.setTimeout(() => {
    if (token !== levelTransitionToken || gameState !== 'levelClear') return;
    if (banner) banner.classList.add('hidden');
    if (clearedLevel >= WIN_LEVEL && !won && !endless) { level = clearedLevel + 1; victory(); return; }
    level = clearedLevel + 1;
    if (level === WIN_LEVEL + 1 && won && !endless) endless = true;
    beginNextLevel();
  }, 2600);
}
function beginNextLevel() {
  fx.laser = fx.slow = fx.shield = fx.fire = 0;
  balls.slice().forEach((_, i) => removeBall(0));
  clearDrops();
  paddle.w = paddle.baseW;
  spawnBall(true);
  buildLevel(level);
  gameState = 'playing';
  breakerShell?.update();
  neonClock.reset();
  toast('SECTOR ' + level, 1.5);
}
function setMuted(m, fromShell = false) {
  settings.muted = !!m;
  if (!fromShell) breakerShell?.setting("muted", settings.muted);
  try { localStorage.setItem('neonBreakerSettings', JSON.stringify(settings)); } catch (_) {}
  AudioSys.ensure();
  AudioSys.applySettings();
}

// ---------- Power-up effects ----------
function applyPowerUp(kind) {
  const def = POWER_DEFS[kind];
  floater(paddle.x, PADDLE_Y + 40, def.desc, def.color);
  toast(def.desc, 1.1);
  sfxPower();
  burst(paddle.x, PADDLE_Y + 10, def.color, 16, 260);
  switch (kind) {
    case 'multiball': {
      const src = balls.filter((b) => !b.stuck);
      if (src.length === 0) { spawnBall(false); break; }
      src.slice(0, 2).forEach((s) => {
        if (balls.length >= MAX_BALLS) return;
        const nb = spawnBall(false);
        if (!nb) return;
        nb.x = s.x; nb.y = s.y;
        const sp = Math.hypot(s.dx, s.dy);
        const ang = Math.atan2(s.dy, s.dx) + (breakerRandom() < 0.5 ? 0.5 : -0.5);
        nb.dx = Math.cos(ang) * sp;
        nb.dy = Math.sin(ang) * sp;
        nb.fire = s.fire;
      });
      break;
    }
    case 'wide':
      paddle.w = Math.min(paddle.w + 34, 210);
      break;
    case 'laser':
      fx.laser = 12;
      addScore(50, paddle.x, PADDLE_Y + 40, def.color);
      break;
    case 'slow':
      fx.slow = 8;
      break;
    case 'shield':
      fx.shield = 20;
      break;
    case 'fire':
      fx.fire = 10;
      balls.forEach((b) => { b.fire = true; });
      break;
    case 'life':
      lives = Math.min(lives + 1, 5);
      updateHUD(true);
      break;
  }
}
function applyHazard() {
  floater(paddle.x, PADDLE_Y + 40, 'VIRUS!', '#f43f5e');
  toast('☠ VIRUS — SYSTEMS HIT ☠', 1.2);
  sfxBad();
  burst(paddle.x, PADDLE_Y + 10, '#f43f5e', 18, 280);
  paddle.w = Math.max(64, paddle.w - 24);
  balls.forEach((b) => { if (!b.stuck) ballSpeedSet(b, Math.min(10.5, Math.hypot(b.dx, b.dy) * 1.15)); });
  combo = 0;
}

// ---------- Multi-ball streak & records ----------
function persistMultiBallBest(force) {
  if (breakerDaily) return;
  const rounded = Math.round(bestMultiBallTime * 10) / 10;
  const tenths = Math.round(rounded * 10);
  if (tenths > 0 && (force || tenths >= multiBallLastSavedTenths + 10)) {
    bestMultiBallTime = rounded;
    multiBallLastSavedTenths = tenths;
    neonWriteRecord('neonBreakerMultiBallBest', rounded.toFixed(1));
  }
}
function resetActiveMultiBallStreak(announceEnd) {
  if (multiBallTime > 0) {
    if (multiBallTime > bestMultiBallTime) bestMultiBallTime = multiBallTime;
    persistMultiBallBest(true);
    if (announceEnd && multiBallTime >= 5) {
      floater(
        paddle.x,
        PADDLE_Y + 46,
        (multiBallRecordBeaten ? 'NEW MB BEST ' : 'MULTIBALL ') + formatDuration(multiBallTime),
        multiBallRecordBeaten ? '#facc15' : '#22d3ee'
      );
    }
  }
  multiBallTime = 0;
  multiBallMilestoneIdx = 0;
  multiBallNextRepeatSec = 80;
  multiBallStreakStartBest = 0;
  multiBallRecordBeaten = false;
  multiBallRecordFiredAt = -99;
}
function updateMultiBallTracker(rawDt) {
  const active = countActiveBalls();
  if (active >= 2) {
    if (multiBallTime === 0) multiBallStreakStartBest = bestMultiBallTime;
    multiBallTime += rawDt;
    if (multiBallTime > runBestMultiBallTime) runBestMultiBallTime = multiBallTime;
    if (multiBallTime > bestMultiBallTime) {
      bestMultiBallTime = multiBallTime;
      persistMultiBallBest(false);
      if (multiBallStreakStartBest >= 1 && !multiBallRecordBeaten) {
        multiBallRecordBeaten = true;
        multiBallRunBeatRecord = true;
        multiBallRecordFiredAt = multiBallTime;
        persistMultiBallBest(true);
        showHype('★ NEW MULTIBALL RECORD! ★', active + ' BALLS · BEAT ' + formatDuration(multiBallStreakStartBest), '#facc15', 2.4);
        sfxHype(true);
        burst(paddle.x, PADDLE_Y + 18, '#facc15', 24, 300);
        shockwave(paddle.x, PADDLE_Y + 18, '#facc15', 0.45);
      }
    }
    while (multiBallMilestoneIdx < MULTIBALL_MILESTONES.length &&
           multiBallTime >= MULTIBALL_MILESTONES[multiBallMilestoneIdx].sec) {
      const m = MULTIBALL_MILESTONES[multiBallMilestoneIdx++];
      const sub = active + ' BALLS · ' + m.sec + 's STREAK' + (multiBallRecordBeaten ? ' · NEW RECORD!' : '');
      if (!multiBallRecordBeaten || (multiBallTime - multiBallRecordFiredAt) >= 0.3) {
        showHype(m.msg, sub, m.color, 2.0);
        sfxHype(false);
      }
      floater(paddle.x, PADDLE_Y + 48, m.sec + 's MULTIBALL!', m.color);
    }
    if (multiBallMilestoneIdx >= MULTIBALL_MILESTONES.length && multiBallTime >= multiBallNextRepeatSec) {
      const sec = multiBallNextRepeatSec;
      multiBallNextRepeatSec += 20;
      if (!multiBallRecordBeaten || (multiBallTime - multiBallRecordFiredAt) >= 0.3) {
        showHype('GODLIKE CONTROL!', active + ' BALLS · ' + sec + 's STREAK', '#f0abfc', 2.2);
        sfxHype(true);
      }
    }
  } else if (multiBallTime > 0) {
    resetActiveMultiBallStreak(true);
  }
}

// ---------- Simulation (fixed 60Hz step) ----------
function update() {
  const rawDt = 1 / 60;
  paddleHitGlow = Math.max(0, paddleHitGlow - rawDt / 0.18);
  if (runInput && !demoMode && ++runFrames === 1800) trackNeon('alive_30s', { score });
  const speedMul = window.speedMultiplier && window.speedMultiplier > 0 ? window.speedMultiplier : 1;
  timeScale += ((fx.slow > 0 ? 0.55 : 1) - timeScale) * 0.12;
  const dt = rawDt * timeScale * speedMul;
  elapsed += dt;

  // Paddle movement (demo autopilot tracks the lowest live ball).
  const priorPaddleX = paddle.x;
  if (demoMode && gameState === 'playing') {
    let target = null;
    balls.forEach((b) => { if (!b.stuck && (target === null || b.y < target.y)) target = b; });
    if (balls.every((b) => b.stuck)) launchStuck();
    if (target) {
      const d = target.x - paddle.x;
      paddle.x += Math.max(-9, Math.min(9, d)) * timeScale * speedMul;
      usePointer = false;
    }
  }
  if (keys.ArrowLeft || keys.KeyA) { paddle.x -= paddle.speed * timeScale * speedMul; usePointer = false; }
  if (keys.ArrowRight || keys.KeyD) { paddle.x += paddle.speed * timeScale * speedMul; usePointer = false; }
  if (usePointer) paddle.x += (pointerX - paddle.x) * Math.min(1, 0.72 * timeScale * speedMul + 0.28);
  paddle.x = Math.max(paddle.w / 2 + 6, Math.min(W - paddle.w / 2 - 6, paddle.x));
  paddleMotion = Math.max(-12, Math.min(12, paddle.x - priorPaddleX));

  // Effect timers.
  ['laser', 'slow', 'shield', 'fire'].forEach((k) => { if (fx[k] > 0) fx[k] = Math.max(0, fx[k] - rawDt); });
  if (fx.laserCd > 0) fx.laserCd -= rawDt;
  if (fx.fire <= 0) balls.forEach((b) => { b.fire = false; });

  updateBalls(dt);
  updateMultiBallTracker(rawDt);
  updateLasers(dt);
  updateDrops(dt);
  updateBricks(dt);
  updateBoss(dt);

  // Level cleared?
  const anyBrick = bricks.some((b) => b.alive);
  if (!anyBrick && !boss && gameState === 'playing') levelComplete();

  updateHUD();
}
function updateBalls(dt) {
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    if (b.stuck) {
      b.x = paddle.x;
      b.y = PADDLE_Y + 16;
      b.grp.position.set(b.x, b.y, 0);
      updateBallTrail(b);
      continue;
    }
    // Integrate: dx/dy are px per 1/60s step, scaled by dt.
    b.x += b.dx * (dt * 60);
    b.y += b.dy * (dt * 60);
    b.fire = fx.fire > 0;

    // Walls.
    if (b.x - b.r <= 6) { b.x = 6 + b.r; b.dx = Math.abs(b.dx); sfxWall(); burst(b.x, b.y, '#22d3ee', 3, 120); }
    if (b.x + b.r >= W - 6) { b.x = W - 6 - b.r; b.dx = -Math.abs(b.dx); sfxWall(); burst(b.x, b.y, '#22d3ee', 3, 120); }
    if (b.y + b.r >= TOP_Y) { b.y = TOP_Y - b.r; b.dy = -Math.abs(b.dy); sfxWall(); }

    // Paddle bounce.
    const pTop = PADDLE_Y + paddle.h / 2, pBot = PADDLE_Y - paddle.h / 2;
    if (b.dy < 0 && b.y - b.r <= pTop && b.y > pBot - 14 &&
        b.x >= paddle.x - paddle.w / 2 - b.r && b.x <= paddle.x + paddle.w / 2 + b.r) {
      const hit = Math.max(-1, Math.min(1, (b.x - paddle.x) / (paddle.w / 2)));
      const sp = Math.min(8.6, Math.hypot(b.dx, b.dy) * 1.002);
      b.dx = Math.max(-sp * 0.78, Math.min(sp * 0.78, hit * sp * 0.72 + paddleMotion * 0.32));
      b.dy = Math.sqrt(Math.max(0, sp * sp - b.dx * b.dx));
      ballSpeedSet(b, sp);
      b.y = pTop + b.r;
      if (combo > 0) floater(b.x, b.y + 20, 'combo reset', '#64748b');
      combo = 0;
      sfxPaddle();
      paddleHitGlow = 1;
      burst(b.x, pTop, '#00ffff', 6, 160);
      addShake(1, 0.08);
    }

    // Floor: shield bounce or ball lost.
    if (b.y < FLOOR_Y - 6) {
      if (fx.shield > 0) {
        b.y = FLOOR_Y + b.r;
        b.dy = Math.abs(b.dy);
        sfxPaddle();
        burst(b.x, FLOOR_Y + 6, '#4ade80', 8, 200);
      } else {
        removeBall(i);
        combo = 0;
        addShake(4, 0.3);
        burst(Math.max(20, Math.min(W - 20, b.x)), 20, '#ff2d78', 22, 320);
        sfxLose();
        if (balls.length === 0) {
          if (!window.gameDebug || !window.gameDebug.godMode) lives -= 1;
          updateHUD(true);
          if (lives <= 0) { gameOver(); return; }
          paddle.w = paddle.baseW;
          spawnBall(true);
        }
        continue;
      }
    }

    // Brick collisions (one per step).
    collideBricks(b);
    // Boss collision.
    if (boss && b.y + b.r >= boss.y - boss.h / 2 && b.y - b.r <= boss.y + boss.h / 2 &&
        b.x >= boss.x - boss.w / 2 - b.r && b.x <= boss.x + boss.w / 2 + b.r) {
      const overlapY = (boss.h / 2 + b.r) - Math.abs(b.y - boss.y);
      const overlapX = (boss.w / 2 + b.r) - Math.abs(b.x - boss.x);
      if (!b.fire) {
        if (overlapX < overlapY) b.dx = (b.x < boss.x ? -1 : 1) * Math.abs(b.dx);
        else b.dy = (b.y < boss.y ? -1 : 1) * Math.abs(b.dy);
      }
      damageBoss(b.fire ? 2 : 1, b.x, b.y);
    }

    b.grp.position.set(b.x, b.y, 0);
    b.glow.material.color.set(b.fire ? 0xff8800 : 0xff2266);
    b.core.material.color.set(b.fire ? 0xff8800 : 0xff2266);
    updateBallTrail(b);
  }
}
function collideBricks(b) {
  for (let k = 0; k < bricks.length; k++) {
    const br = bricks[k];
    if (!br.alive) continue;
    if (br.fireCd > 0) continue;
    const ca = Math.cos(br.angle), sa = Math.sin(br.angle);
    const rx = b.x - br.x, ry = b.y - br.y;
    const lx = rx * ca + ry * sa, ly = -rx * sa + ry * ca;
    const qx = Math.max(-br.w / 2, Math.min(br.w / 2, lx));
    const qy = Math.max(-br.h / 2, Math.min(br.h / 2, ly));
    let nx = lx - qx, ny = ly - qy;
    const distance = Math.hypot(nx, ny);
    if (distance > b.r) continue;
    if (b.fire) {
      br.fireCd = 0.12;
      damageBrick(br, b.x, b.y, true);
      continue; // fireball pierces through
    }
    if (distance < 0.001) {
      const px = br.w / 2 - Math.abs(lx), py = br.h / 2 - Math.abs(ly);
      if (px < py) nx = lx < 0 ? -1 : 1;
      else ny = ly < 0 ? -1 : 1;
    } else { nx /= distance; ny /= distance; }
    const localDx = b.dx * ca + b.dy * sa;
    const localDy = -b.dx * sa + b.dy * ca;
    const dot = localDx * nx + localDy * ny;
    const outX = localDx - 2 * dot * nx;
    const outY = localDy - 2 * dot * ny;
    b.dx = outX * ca - outY * sa;
    b.dy = outX * sa + outY * ca;
    const push = b.r - distance + 0.2;
    b.x += (nx * ca - ny * sa) * push;
    b.y += (nx * sa + ny * ca) * push;
    damageBrick(br, b.x, b.y, false);
    return; // one brick per step
  }
}
function damageBrick(br, hx, hy, piercing) {
  br.hp -= 1;
  br.flash = 0.12;
  if (br.hp <= 0) {
    br.alive = false;
    scene.remove(br.mesh);
    combo += 1;
    const mult = multiplier();
    addScore(br.points, br.x, br.y, br.color);
    if (combo >= 4) floater(br.x, br.y + 22, '×' + mult, '#f0f');
    burst(br.x, br.y, br.color, 14, 300);
    burst(br.x, br.y, '#ffffff', 5, 180);
    shockwave(br.x, br.y, br.color, 0.35);
    if (combo >= 6) addShake(Math.min(5, 1 + combo / 3), 0.18);
    spawnDrop(br.x, br.y, null);
    sfxBrick(false);
  } else {
    combo = Math.max(0, combo - 1);
    burst(hx, hy, '#ffffff', 5, 160);
    sfxBrick(true);
  }
}
function updateBricks(dt) {
  const t = elapsed;
  bricks.forEach((br) => {
    if (!br.alive) return;
    if (br.fireCd > 0) br.fireCd -= dt;
    if (br.weaver) {
      br.x = br.baseX + Math.sin(t * 0.9 + br.y * 0.02) * br.weaver;
      br.mesh.position.x = br.x;
    }
    if (br.flash > 0) {
      br.flash -= dt;
      const k = Math.max(0, br.flash / 0.12);
      const s = 1 + k * 0.25;
      br.mesh.scale.set(br.w * s, br.h * s, 1);
      if (br.flash <= 0) br.mesh.scale.set(br.w, br.h, 1);
    } else if (br.maxHp > 1 && br.hp < br.maxHp) {
      // Cracked armor: shrink slightly + pulse to show damage.
      const s = 0.92 + 0.03 * Math.sin(t * 8 + br.x);
      br.mesh.scale.set(br.w * s, br.h * s, 1);
    }
  });
}
function updateLasers(dt) {
  lasers.forEach((l) => {
    if (!l.active) return;
    l.y += 720 * dt;
    l.mesh.position.set(l.x, l.y, 0);
    if (l.y > H) { l.active = false; l.mesh.visible = false; return; }
    // Hit bricks.
    for (let k = 0; k < bricks.length; k++) {
      const br = bricks[k];
      if (!br.alive) continue;
      if (l.x > br.x - br.w / 2 && l.x < br.x + br.w / 2 &&
          l.y + 10 > br.y - br.h / 2 && l.y - 10 < br.y + br.h / 2) {
        damageBrick(br, l.x, l.y, false);
        burst(l.x, l.y, '#ff7bff', 6, 200);
        l.active = false; l.mesh.visible = false;
        break;
      }
    }
    if (!l.active) return;
    if (boss && l.x > boss.x - boss.w / 2 && l.x < boss.x + boss.w / 2 &&
        l.y + 10 > boss.y - boss.h / 2 && l.y - 10 < boss.y + boss.h / 2) {
      damageBoss(1, l.x, l.y);
      burst(l.x, l.y, '#ff7bff', 6, 200);
      l.active = false; l.mesh.visible = false;
    }
  });
  // Auto-fire while lasers are up.
  if (fx.laser > 0 && fx.laserCd <= 0 && gameState === 'playing') {
    if (balls.some((b) => !b.stuck)) { fireLasers(); fx.laserCd = 0.34; }
  }
}
function updateDrops(dt) {
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    d.t += dt;
    d.y -= d.vy * dt;
    d.grp.position.set(d.x + Math.sin(d.t * 4) * 8, d.y, 0);
    d.grp.rotation.z = Math.sin(d.t * 3) * 0.25;
    // Caught?
    if (d.y <= PADDLE_Y + 10 && d.y >= PADDLE_Y - 16 &&
        d.x >= paddle.x - paddle.w / 2 - 10 && d.x <= paddle.x + paddle.w / 2 + 10) {
      scene.remove(d.grp);
      drops.splice(i, 1);
      if (d.hazard) applyHazard();
      else applyPowerUp(d.kind);
      continue;
    }
    if (d.y < -20) { scene.remove(d.grp); drops.splice(i, 1); }
  }
}
function updateBoss(dt) {
  if (!boss) return;
  boss.t += dt;
  if (boss.flash > 0) {
    boss.flash -= dt;
    const k = 1 + Math.max(0, boss.flash) * 2;
    boss.core.scale.set(k, k, 1);
  } else {
    boss.core.scale.set(1, 1, 1);
  }
  boss.x = W / 2 + Math.sin(boss.t * (0.7 + level * 0.03)) * (W / 2 - boss.w / 2 - 30);
  boss.y = (H - 150) + Math.sin(boss.t * 1.7) * 22;
  boss.grp.position.set(boss.x, boss.y, 0);
  // Periodically sows a virus (dodge it!) or drops loot.
  boss.dropT -= dt;
  if (boss.dropT <= 0) {
    boss.dropT = 5.5;
    if (breakerRandom() < 0.55) spawnDrop(boss.x + (breakerRandom() - 0.5) * 120, boss.y - 30, 'virus');
    else spawnDrop(boss.x, boss.y - 30, null);
    AudioSys.tone(180, 0.2, 'sawtooth', 0.05, 0, 90);
  }
}

// ---------- Render ----------
function render(dt) {
  updateBackground(dt);
  syncPaddleMesh();
  updateParticles(dt);
  updateWaves(dt);
  updateFloaters(dt);
  updateToast(dt);
  updateHype(dt);
  if (shakeTime > 0) {
    shakeTime -= dt;
    const m = settings.reduceMotion || !settings.shake ? 0 : shakeMag * Math.min(1, shakeTime * 4);
    camera.position.set((Math.random() - 0.5) * 2 * m, (Math.random() - 0.5) * 2 * m, 10);
    if (shakeTime <= 0) { shakeMag = 0; camera.position.set(0, 0, 10); }
  }
  renderer.render(scene, camera);
}

// ---------- Main loop ----------
function frame(timestamp) {
  if (gameState !== 'playing') {
    // Idle menu animation behind overlays.
    if (['start', 'gameOver', 'win', 'levelClear'].includes(gameState)) {
      elapsed += 1 / 60;
      render(1 / 60);
    }
    requestAnimationFrame(frame);
    return;
  }
  neonClock.advance(timestamp, update, () => gameState === 'playing');
  render(1 / 60);
  requestAnimationFrame(frame);
}

// ---------- UI bindings ----------
function bindUI() {
  $('nb-share-score').addEventListener('click', async () => {
    if (!scoreCard) return;
    const card = scoreCard;
    trackNeon('share_click', { score });
    try {
      const status = await window.GGGResultShare.share(card, scoreCardImage);
      if (["Result shared.", "Score card downloaded."].includes(status)) {
        trackNeon('share_completed', { method: status === "Result shared." ? 'webshare' : 'download' });
      }
      if (scoreCard === card) $('nb-share-status').textContent = status;
    } catch {
      if (scoreCard === card) $('nb-share-status').textContent = card.result + ' · ' + card.url;
    }
  });
  const on = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', () => { AudioSys.ensure(); fn(); }); };
  on('TEMPLATE-4weird-start-btn', startGame);
  on('TEMPLATE-4weird-resume-btn', resumeGame);
  on('TEMPLATE-4weird-restart-btn', restartGame);
  on('TEMPLATE-4weird-play-again-btn', restartGame);
  on('TEMPLATE-4weird-continue-btn', () => {
    endless = true;
    resetActiveMultiBallStreak(false);
    hideHype();
    const banner = $('nb-clear-banner');
    if (banner) banner.classList.add('hidden');
    stagesCleared = Math.max(stagesCleared, WIN_LEVEL);
    elWin.classList.add('hidden');
    gameState = 'playing';
    breakerShell?.update();
    Music.start();
    neonClock.reset();
    level = WIN_LEVEL + 1;
    balls.slice().forEach((_, i) => removeBall(0));
    clearDrops();
    paddle.w = paddle.baseW;
    spawnBall(true);
    buildLevel(level);
    updateHUD(true);
  });
  on('TEMPLATE-4weird-win-restart-btn', restartGame);
  on('TEMPLATE-4weird-fullscreen-btn', () => {
    const frameEl = document.querySelector('.TEMPLATE-4weird-game-frame');
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      if (frameEl.requestFullscreen) frameEl.requestFullscreen().catch(() => {});
      else if (frameEl.webkitRequestFullscreen) frameEl.webkitRequestFullscreen();
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    } else if (document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
  });
  // Settings.
  const vol = $('nb-volume'), muteBtn = $('nb-mute-btn');
  const mot = $('nb-motion'), shk = $('nb-shake');
  if (vol) {
    vol.value = settings.volume;
    vol.addEventListener('input', () => {
      settings.volume = Number(vol.value);
      if (settings.volume > 0 && settings.muted) settings.muted = false;
      try { localStorage.setItem('neonBreakerSettings', JSON.stringify(settings)); } catch (_) {}
      AudioSys.ensure();
      AudioSys.applySettings();
    });
  }
  if (muteBtn) muteBtn.addEventListener('click', () => { setMuted(!settings.muted); sfxClick(); });
  if (mot) {
    mot.checked = !!settings.reduceMotion;
    mot.addEventListener('change', () => {
      settings.reduceMotion = mot.checked;
      breakerShell?.setting("reduceMotion", settings.reduceMotion);
      try { localStorage.setItem('neonBreakerSettings', JSON.stringify(settings)); } catch (_) {}
    });
  }
  if (shk) {
    shk.checked = !!settings.shake;
    shk.addEventListener('change', () => {
      settings.shake = shk.checked;
      breakerShell?.setting("screenShake", settings.shake);
      try { localStorage.setItem('neonBreakerSettings', JSON.stringify(settings)); } catch (_) {}
    });
  }
  // In-frame fullscreen orb + F key.
  const frameEl = document.querySelector('.TEMPLATE-4weird-game-frame');
  const toggleFS = () => {
    try {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        const el = document.documentElement;
        if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      } else if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    } catch (_) {}
  };
  let fsb = $('neon-fs-breaker');
  if (!fsb && frameEl) {
    fsb = document.createElement('button');
    fsb.id = 'neon-fs-breaker'; fsb.textContent = '⛶'; fsb.title = 'Toggle fullscreen (F)';
    fsb.addEventListener('click', (e) => { e.stopPropagation(); toggleFS(); });
    frameEl.appendChild(fsb);
  }
  document.addEventListener('keydown', (e) => { if (e.code === 'KeyF') toggleFS(); });
}

// ---------- External bridges ----------
window.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SET_GAME_SPEED') {
    const speed = parseFloat(event.data.speed);
    if (!isNaN(speed) && speed > 0) window.speedMultiplier = speed;
  }
  if (event.data && event.data.type === 'SET_MUTED') setMuted(!!event.data.muted);
});

// ---------- Developer debugging API ----------
window.gameDebug = {
  name: 'Neon Breaker',
  getScore: () => score,
  setScore: (s) => { score = s; updateHUD(true); },
  getHealth: () => lives,
  setHealth: (h) => { lives = h; updateHUD(true); },
  getLevel: () => level,
  setLevel: (lv) => { level = lv; stagesCleared = Math.max(0, lv - 1); buildLevel(lv); },
  getRank: () => getRankInfo(stagesCleared),
  getMultiBallStats: () => ({ current: multiBallTime, runBest: runBestMultiBallTime, best: bestMultiBallTime, activeBalls: countActiveBalls() }),
  triggerMultiball: () => applyPowerUp('multiball'),
  clearSector: () => {
    bricks.forEach((b) => { if (b.alive) { b.alive = false; scene.remove(b.mesh); } });
    if (boss) { scene.remove(boss.grp); boss = null; if (elBossBar) elBossBar.classList.add('hidden'); }
    levelComplete();
  },
  state: () => gameState,
  start: () => startGame(),
  win: () => { score += 1000; level++; updateHUD(true); },
  lose: () => { gameOver(); },
  skipToBoss: () => { if (gameState !== 'playing') startGame(); level = 4; buildLevel(4); balls.forEach((b) => { b.stuck = false; b.dy = Math.abs(b.dy) || 5; }); },
  godMode: false,
  toggleGodMode: function () { this.godMode = !this.godMode; return this.godMode; }
};

// ---------- Suspend on hide: never burn lives in background ----------
(function installSessionLifecycle() {
  function releaseControls() {
    Object.keys(keys).forEach((k) => { keys[k] = false; });
    usePointer = false;
  }
  function suspend() {
    releaseControls();
    if (gameState === 'playing') {
      pauseGame();
      const resume = $('TEMPLATE-4weird-resume-btn');
      if (resume) resume.focus({ preventScroll: true });
    }
  }
  window.addEventListener('blur', () => { if (breakerShell) releaseControls(); else suspend(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) suspend(); });
  window.addEventListener('pagehide', suspend);
})();

// ---------- Boot ----------
function boot() {
  if (!webglOK) {
    elStart.querySelector('p').textContent =
      'WebGL is unavailable in this browser, so the neon grid cannot start. Try a browser with hardware acceleration enabled.';
    return;
  }
  buildBackground();
  buildPaddle();
  buildParticles();
  buildWaves();
  buildLasers();
  buildFloaters();
  bindUI();
  AudioSys.applySettings();
  resetEntities();
  buildLevel(1);
  // Menu backdrop: show level 1 behind the start overlay.
  updateStartRecords();
  updateHUD(true);
  requestAnimationFrame(frame);
  const q = window.location.search || '';
  if (q.includes('autostart') || window.location.hash === '#play') {
    const params = new URLSearchParams(window.location.search);
    setTimeout(() => {
      if (gameState !== 'start') return;
      startGame();
      // Test/attract hooks (query only): ?lv=N start sector, ?demo=1 AI pilot, ?pause=1 freeze on pause menu.
      const lv = parseInt(params.get('lv') || '1', 10);
      if (lv > 1 && lv <= 12) { level = lv; stagesCleared = lv - 1; buildLevel(lv); updateHUD(true); }
      if (params.get('demo') === '1') {
        demoMode = true;
        window.gameDebug.godMode = true;
        launchStuck();
        toast('DEMO PILOT ENGAGED', 1.4);
      }
      if (params.get('pause') === '1') {
        setTimeout(() => { if (gameState === 'playing') pauseGame(); }, 800);
      }
    }, 400);
  }
}
boot();
if (webglOK) breakerShell = window.GGGShellAdapter?.connect('neonbreaker', {
  hint: 'Move the paddle, then press Space or tap to launch.',
  state: () => gameState,
  pause: pauseGame,
  resume: resumeGame,
  restart: restartGame,
  getScore: () => score,
  isMuted: () => settings.muted,
  mute: (muted) => setMuted(muted, true),
  preferences: () => ({
    musicVol: settings.musicVol ?? settings.volume,
    sfxVol: settings.sfxVol ?? settings.volume,
    reduceMotion: settings.reduceMotion,
    screenShake: settings.shake
  }),
  applySettings(next) {
    if (typeof next.musicVol === "number") settings.musicVol = next.musicVol;
    if (typeof next.sfxVol === "number") settings.sfxVol = next.sfxVol;
    if (typeof next.reduceMotion === "boolean") {
      settings.reduceMotion = next.reduceMotion;
      $('nb-motion').checked = settings.reduceMotion;
    }
    if (typeof next.screenShake === "boolean") {
      settings.shake = next.screenShake;
      $('nb-shake').checked = settings.shake;
    }
    AudioSys.applySettings();
  }
});

const breakerBoard = window.GGGLeaderboard?.forGame("neonbreaker");
