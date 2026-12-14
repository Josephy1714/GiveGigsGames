/* Neon Invaders 2.0 — three.js arcade rebuild.
 * Full 3D neon shooter: waves, divers/weavers/shielded/bosses, bunkers,
 * combos, powerups, bombs, particles, synth audio. Offline-safe (vendored three.js).
 */
'use strict';

/* ================= 1. Storage, settings, utils ================= */
function neonReadRecord(key) {
  try {
    const value = Number(localStorage.getItem(key));
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  } catch (_) { return 0; }
}
function neonWriteRecord(key, value) {
  try { localStorage.setItem(key, String(value)); } catch (_) { /* in-memory only */ }
}

const SETTINGS_KEY = 'neonInvadersSettingsV2';
const settings = { muted: false, volume: 0.7, reducedMotion: false, shake: true };
try {
  const mq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (mq) settings.reducedMotion = true;
} catch (_) {}
try {
  const raw = localStorage.getItem(SETTINGS_KEY);
  if (raw) Object.assign(settings, JSON.parse(raw));
} catch (_) {}
function saveSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (_) {}
}
function effectsAllowed() { return !settings.reducedMotion; }

function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function rand(a, b) { return a + Math.random() * (b - a); }
function choice(arr) { return arr[(Math.random() * arr.length) | 0]; }

// Fixed 60Hz simulation clock (rendering stays at native refresh).
function createNeonClock() {
  const step = 1000 / 60;
  let previous = null, accumulator = 0;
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
const DT = 1 / 60;
function scaledDT() { return DT * (Number(window.speedMultiplier) > 0 ? Number(window.speedMultiplier) : 1); }

/* ================= 2. Audio: synth SFX + music (no samples) ================= */
let audioCtx = null;
let masterGain = null;
let musicGain = null;
let gameShell;
function setMuted(m, fromShell = false) {
  settings.muted = !!m;
  if (!fromShell) gameShell?.setting("muted", settings.muted);
  saveSettings();
  applyAudioState();
  return settings.muted;
}
function toggleMute() { return setMuted(!settings.muted); }
function applyAudioState() {
  if (!audioCtx || !masterGain) return;
  try {
    const t = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(t);
    masterGain.gain.setTargetAtTime(settings.muted ? 0 : settings.volume, t, 0.02);
  } catch (_) {}
}
function initAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    if (!audioCtx) {
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = settings.muted ? 0 : settings.volume;
      masterGain.connect(audioCtx.destination);
      musicGain = audioCtx.createGain();
      musicGain.gain.value = 0.5;
      musicGain.connect(masterGain);
      startMusic();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  } catch (_) { /* gameplay continues without audio */ }
}
// One-shot synth voice with pitch slide + decay envelope.
function blip(freq, dur, type, vol, slideTo, when) {
  if (!audioCtx || !masterGain || settings.muted) return;
  try {
    const t = audioCtx.currentTime + (when || 0);
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.connect(g); g.connect(masterGain);
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(Math.max(20, freq), t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch (_) {}
}
function noiseBurst(dur, vol, lowpass, when) {
  if (!audioCtx || !masterGain || settings.muted) return;
  try {
    const t = audioCtx.currentTime + (when || 0);
    const len = Math.max(1, (dur * audioCtx.sampleRate) | 0);
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = audioCtx.createBufferSource(); src.buffer = buf;
    const f = audioCtx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lowpass || 1200;
    const g = audioCtx.createGain(); g.gain.value = vol || 0.15;
    src.connect(f); f.connect(g); g.connect(masterGain);
    src.start(t);
  } catch (_) {}
}
function playShootSound() { blip(880 + Math.random() * 120, 0.09, 'square', 0.05, 220); }
function playEnemyShootSound() { blip(320, 0.12, 'sawtooth', 0.03, 140); }
function playExplosionSound(big) {
  noiseBurst(big ? 0.5 : 0.25, big ? 0.3 : 0.16, big ? 900 : 1600);
  blip(big ? 120 : 170, big ? 0.4 : 0.22, 'sawtooth', 0.12, 45);
}
function playPowerUpSound() {
  blip(523, 0.09, 'sine', 0.12); blip(659, 0.09, 'sine', 0.12, null, 0.07); blip(784, 0.14, 'sine', 0.12, null, 0.14);
}
function playHitSound() { noiseBurst(0.3, 0.25, 700); blip(200, 0.3, 'sawtooth', 0.14, 50); }
function playWaveSound() { blip(440, 0.12, 'triangle', 0.12, 880); blip(660, 0.16, 'triangle', 0.1, 990, 0.1); }
function playBossSound() { blip(98, 0.5, 'sawtooth', 0.16, 65); blip(147, 0.5, 'sawtooth', 0.12, 98, 0.15); }
function playComboSound(tier) { blip(500 + tier * 90, 0.12, 'sine', 0.1, 900 + tier * 120); }
function playBombSound() { noiseBurst(0.8, 0.35, 500); blip(80, 0.7, 'sine', 0.2, 30); }
function playUiSound() { blip(660, 0.06, 'sine', 0.08, 880); }
/* ---- Procedural music: 16-step loop, bass + arp + hats, intensity-aware ---- */
const MUSIC = { step: 0, nextTime: 0, timer: null, bpm: 132, intensity: 0 };
const BASSLINE = [45, 0, 45, 0, 48, 0, 45, 0, 43, 0, 43, 0, 50, 0, 48, 0]; // A-ish groove (MIDI)
const ARPLINE = [69, 72, 76, 79, 76, 72, 69, 72, 67, 71, 74, 79, 74, 71, 67, 64];
function midiHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
function musicNote(freq, t, dur, type, vol, dest) {
  try {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    const f = audioCtx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 2400;
    osc.connect(f); f.connect(g); g.connect(dest || musicGain);
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.start(t); osc.stop(t + dur + 0.03);
  } catch (_) {}
}
function scheduleMusicStep(step, t) {
  const bass = BASSLINE[step % 16];
  if (bass) musicNote(midiHz(bass - 12), t, 0.22, 'triangle', 0.34);
  if (MUSIC.intensity > 0 || step % 2 === 0) {
    const arp = ARPLINE[step % 16] + (MUSIC.intensity > 1 ? 12 : 0);
    musicNote(midiHz(arp), t, 0.12, 'square', MUSIC.intensity > 1 ? 0.05 : 0.032);
  }
  try { // hat: tiny filtered noise tick on off-beats
    if (step % 2 === 1 && musicGain) {
      const len = (0.03 * audioCtx.sampleRate) | 0;
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = audioCtx.createBufferSource(); src.buffer = buf;
      const hp = audioCtx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000;
      const g = audioCtx.createGain(); g.gain.value = 0.05 + MUSIC.intensity * 0.02;
      src.connect(hp); hp.connect(g); g.connect(musicGain); src.start(t);
    }
  } catch (_) {}
}
function startMusic() {
  if (MUSIC.timer || !audioCtx) return;
  MUSIC.nextTime = audioCtx.currentTime + 0.1;
  MUSIC.timer = setInterval(() => {
    if (!audioCtx || settings.muted) { MUSIC.nextTime = Math.max(MUSIC.nextTime, audioCtx ? audioCtx.currentTime + 0.1 : 0); return; }
    const ahead = 0.18;
    while (MUSIC.nextTime < audioCtx.currentTime + ahead) {
      scheduleMusicStep(MUSIC.step, MUSIC.nextTime);
      MUSIC.step = (MUSIC.step + 1) % 64;
      MUSIC.nextTime += 60 / MUSIC.bpm / 4;
    }
  }, 60);
}

/* ================= 3. Game state ================= */
const canvas = document.getElementById('TEMPLATE-4weird-gameCanvas');
canvas.width = 800; canvas.height = 600;
let gameState = 'start'; // start | playing | paused | gameOver | victory
let score = 0;
let highScore = neonReadRecord('neonInvadersHighScore');
let bestCombo = neonReadRecord('neonInvadersBestCombo');
let wave = 1;
let lives = 3;
let bombs = 1;
let comboChain = 0;
let comboTimer = 0;
let comboMult = 1;
let shakeTime = 0;
let shakeMag = 0;
let flashTime = 0;
let slowmoTimer = 0;
let waveBannerTimer = 0;
let victoryShown = false;
let attractMode = false;
let animationId = null;
const hsEl = document.getElementById('TEMPLATE-4weird-high-score');
if (hsEl) hsEl.textContent = highScore;

const WORLD = { x: 400, top: 300, bottom: -300 };
const PLAYER_AREA = { minX: -350, maxX: 350, minY: -255, maxY: 60 };

/* ================= 4. three.js boot ================= */
let renderer = null, scene = null, camera = null, raycaster = null;
let webglOK = false;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(800, 600, false);
  renderer.setClearColor(0x05010f, 1);
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05010f, 0.0009);
  camera = new THREE.OrthographicCamera(-400, 400, 300, -300, 1, 2000);
  camera.position.set(0, -70, 380);
  camera.lookAt(0, 30, 0);
  scene.add(camera);
  raycaster = new THREE.Raycaster();
  webglOK = true;
} catch (err) {
  webglOK = false;
  const start = document.getElementById('TEMPLATE-4weird-start-screen');
  if (start) {
    const p = start.querySelector('p');
    if (p) p.textContent = 'WebGL is unavailable in this browser, so Neon Invaders cannot start. Try Chrome, Edge, or Firefox with hardware acceleration enabled.';
  }
}
// NDC -> world-on-z0-plane helper (created lazily; safe if THREE failed).
function screenToWorld(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const nx = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
  const ny = -(((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
  raycaster.setFromCamera({ x: nx, y: ny }, camera);
  const o = raycaster.ray.origin, d = raycaster.ray.direction;
  const t = -o.z / (d.z || -1e-6);
  return { x: o.x + d.x * t, y: o.y + d.y * t };
}

/* ---- Canvas-texture helpers ---- */
function makeGlowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c); tex.minFilter = THREE.LinearFilter; return tex;
}
let glowTex = null;
function makeBackgroundTexture() {
  const c = document.createElement('canvas'); c.width = 16; c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#020108');
  grad.addColorStop(0.35, '#0a0624');
  grad.addColorStop(0.62, '#160a38');
  grad.addColorStop(0.8, '#2b0f4d');
  grad.addColorStop(1, '#05010f');
  g.fillStyle = grad; g.fillRect(0, 0, 16, 256);
  return new THREE.CanvasTexture(c);
}
/* ================= 5. Background: gradient, sun, grid horizon, stars, nebulae ================= */
const bgGroup = { stars: [], nebulae: [], grid: null, sun: null };
function buildBackground() {
  glowTex = makeGlowTexture();
  const bgPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1100, 800),
    new THREE.MeshBasicMaterial({ map: makeBackgroundTexture(), depthWrite: false })
  );
  bgPlane.position.set(0, 0, -280);
  scene.add(bgPlane);

  // Synthwave sun: striped disc sprite.
  const sc = document.createElement('canvas'); sc.width = 256; sc.height = 256;
  const sg = sc.getContext('2d');
  const sunGrad = sg.createLinearGradient(0, 20, 0, 236);
  sunGrad.addColorStop(0, '#ffe259'); sunGrad.addColorStop(0.55, '#ff7518'); sunGrad.addColorStop(1, '#ff2fb3');
  sg.fillStyle = sunGrad;
  sg.beginPath(); sg.arc(128, 128, 110, 0, Math.PI * 2); sg.fill();
  sg.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 6; i++) { sg.fillRect(0, 150 + i * 16, 256, 4 + i * 2); }
  const sunTex = new THREE.CanvasTexture(sc); sunTex.minFilter = THREE.LinearFilter;
  bgGroup.sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
  bgGroup.sun.position.set(0, 168, -258);
  bgGroup.sun.scale.set(215, 215, 1);
  bgGroup.sun.material.opacity = 0.7;
  scene.add(bgGroup.sun);

  // Floor grid horizon (classic synthwave floor) tilted into the distance.
  const grid = new THREE.GridHelper(2400, 48, 0x00ffff, 0xff2fb3);
  grid.material.transparent = true; grid.material.opacity = 0.28;
  grid.position.set(0, -330, -500);
  scene.add(grid);
  bgGroup.grid = grid;

  // Parallax star layers (Points, additive).
  const layers = [
    { n: 220, z: -220, size: 3.2, speed: 6 },
    { n: 150, z: -140, size: 4.6, speed: 14 },
    { n: 90, z: -60, size: 6.0, speed: 26 }
  ];
  layers.forEach(L => {
    const pos = new Float32Array(L.n * 3);
    for (let i = 0; i < L.n; i++) {
      pos[i * 3] = rand(-520, 520); pos[i * 3 + 1] = rand(-330, 330); pos[i * 3 + 2] = L.z + rand(-12, 12);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      size: L.size, map: glowTex, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, color: 0xbfd9ff, opacity: 0.9, sizeAttenuation: false, fog: false
    });
    const pts = new THREE.Points(geo, mat);
    scene.add(pts);
    bgGroup.stars.push({ pts, speed: L.speed, n: L.n });
  });

  // Drifting nebula sprites.
  const nebCols = [0xff2fb3, 0x00e5ff, 0x7b2ff7, 0x00ff9d];
  for (let i = 0; i < 5; i++) {
    const col = nebCols[i % nebCols.length];
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: col, transparent: true, opacity: 0.10,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    }));
    sp.position.set(rand(-420, 420), rand(-260, 260), rand(-240, -180));
    const s = rand(260, 480);
    sp.scale.set(s, s * 0.7, 1);
    sp.userData.drift = rand(2, 7) * (Math.random() < 0.5 ? -1 : 1);
    scene.add(sp);
    bgGroup.nebulae.push(sp);
  }
}
function updateBackground(dt, fast) {
  const m = effectsAllowed() ? 1 : 0.4;
  bgGroup.stars.forEach(L => {
    const p = L.pts.geometry.attributes.position.array;
    const v = L.speed * (fast ? 3 : 1) * m * dt;
    for (let i = 0; i < L.n; i++) {
      p[i * 3 + 1] -= v;
      if (p[i * 3 + 1] < -335) { p[i * 3 + 1] = 335; p[i * 3] = rand(-520, 520); }
    }
    L.pts.geometry.attributes.position.needsUpdate = true;
  });
  bgGroup.nebulae.forEach(sp => {
    sp.position.x += sp.userData.drift * m * dt;
    if (sp.position.x > 520) sp.position.x = -520;
    if (sp.position.x < -520) sp.position.x = 520;
  });
  if (bgGroup.grid && m) bgGroup.grid.position.z += 24 * dt * (fast ? 3 : 1) % 50;
  if (bgGroup.sun) bgGroup.sun.material.opacity = 0.62 + Math.sin(performance.now() * 0.0006) * 0.08;
}

/* ================= 6. Pooled projectiles, particles, rings, floaters ================= */
function makePointsPool(count, size) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) pos[i * 3 + 1] = 9999;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.PointsMaterial({
    size, map: glowTex, vertexColors: true, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  scene.add(pts);
  return { pts, pos, col, count };
}
function setPoolDot(pool, i, x, y, z, r, g, b) {
  pool.pos[i * 3] = x; pool.pos[i * 3 + 1] = y; pool.pos[i * 3 + 2] = z;
  pool.col[i * 3] = r; pool.col[i * 3 + 1] = g; pool.col[i * 3 + 2] = b;
}
function hidePoolDot(pool, i) { pool.pos[i * 3 + 1] = 9999; pool.col[i * 3] = pool.col[i * 3 + 1] = pool.col[i * 3 + 2] = 0; }
function hexRgb(hex) { return { r: ((hex >> 16) & 255) / 255, g: ((hex >> 8) & 255) / 255, b: (hex & 255) / 255 }; }

// Player bolts (cyan/white) + enemy bolts (per-bullet color via vertex colors).
const playerShots = { pool: null, items: [], MAX: 160 };
const enemyShots = { pool: null, items: [], MAX: 260 };
function initShotPools() {
  playerShots.pool = makePointsPool(playerShots.MAX, 13);
  enemyShots.pool = makePointsPool(enemyShots.MAX, 12);
  for (let i = 0; i < playerShots.MAX; i++) { playerShots.items.push({ on: false, x: 0, y: 0, vx: 0, vy: 0 }); hidePoolDot(playerShots.pool, i); }
  for (let i = 0; i < enemyShots.MAX; i++) { enemyShots.items.push({ on: false, x: 0, y: 0, vx: 0, vy: 0 }); hidePoolDot(enemyShots.pool, i); }
}
let shotsFired = 0;
function firePlayerBolt(x, y, vx, vy, hex) {
  shotsFired++;
  for (let i = 0; i < playerShots.MAX; i++) {
    const s = playerShots.items[i];
    if (s.on) continue;
    s.on = true; s.x = x; s.y = y; s.vx = vx; s.vy = vy;
    const c = hexRgb(hex);
    setPoolDot(playerShots.pool, i, x, y, 6, Math.min(1, c.r + 0.5), Math.min(1, c.g + 0.5), Math.min(1, c.b + 0.5));
    return;
  }
}
function fireEnemyBolt(x, y, vx, vy, hex) {
  for (let i = 0; i < enemyShots.MAX; i++) {
    const s = enemyShots.items[i];
    if (s.on) continue;
    s.on = true; s.x = x; s.y = y; s.vx = vx; s.vy = vy;
    const c = hexRgb(hex);
    setPoolDot(enemyShots.pool, i, x, y, 6, c.r, c.g, c.b);
    return;
  }
}
function clearEnemyShots(sparkle) {
  for (let i = 0; i < enemyShots.MAX; i++) {
    const s = enemyShots.items[i];
    if (!s.on) continue;
    s.on = false;
    if (sparkle) spawnBurst(s.x, s.y, 0xffcc33, 4, 130);
    hidePoolDot(enemyShots.pool, i);
  }
  enemyShots.pool.pts.geometry.attributes.position.needsUpdate = true;
  enemyShots.pool.pts.geometry.attributes.color.needsUpdate = true;
}

// Explosion particles: two additive pools (small sparks + big embers).
const sparks = { pool: null, vel: null, life: null, max: null, MAX: 700 };
const embers = { pool: null, vel: null, life: null, max: null, MAX: 260 };
function initParticlePool(P, size) {
  P.pool = makePointsPool(P.MAX, size);
  P.vel = new Float32Array(P.MAX * 2); P.life = new Float32Array(P.MAX); P.max = new Float32Array(P.MAX);
  for (let i = 0; i < P.MAX; i++) hidePoolDot(P.pool, i);
}
function spawnBurst(x, y, hex, n, speed) {
  if (!effectsAllowed()) n = Math.ceil(n / 2);
  const c = hexRgb(hex);
  for (let k = 0; k < n; k++) {
    const P = Math.random() < 0.72 ? sparks : embers;
    let idx = -1;
    for (let i = 0; i < P.MAX; i++) { if (P.life[i] <= 0) { idx = i; break; } }
    if (idx < 0) return;
    const a = Math.random() * Math.PI * 2;
    const sp = (speed || 220) * rand(0.3, 1);
    P.life[idx] = P.max[idx] = rand(0.35, 0.9);
    P.vel[idx * 2] = Math.cos(a) * sp; P.vel[idx * 2 + 1] = Math.sin(a) * sp;
    const fade = 1;
    setPoolDot(P.pool, idx, x + rand(-4, 4), y + rand(-4, 4), 8, c.r * fade + 0.15, c.g * fade + 0.15, c.b * fade + 0.15);
  }
}
function updateParticlePool(P, dt) {
  let dirty = false;
  for (let i = 0; i < P.MAX; i++) {
    if (P.life[i] <= 0) continue;
    P.life[i] -= dt;
    dirty = true;
    if (P.life[i] <= 0) { hidePoolDot(P.pool, i); continue; }
    const f = P.life[i] / P.max[i];
    P.pool.pos[i * 3] += P.vel[i * 2] * dt;
    P.pool.pos[i * 3 + 1] += P.vel[i * 2 + 1] * dt;
    P.vel[i * 2] *= (1 - 2.2 * dt); P.vel[i * 2 + 1] *= (1 - 2.2 * dt);
    P.pool.col[i * 3] *= (0.92 + 0.08 * f); P.pool.col[i * 3 + 1] *= (0.92 + 0.08 * f); P.pool.col[i * 3 + 2] *= (0.92 + 0.08 * f);
  }
  if (dirty) {
    P.pool.pts.geometry.attributes.position.needsUpdate = true;
    P.pool.pts.geometry.attributes.color.needsUpdate = true;
  }
}

// Expanding shockwave rings (pooled meshes).
const rings = [];
function initRings() {
  const geo = new THREE.RingGeometry(9, 12, 48);
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    m.position.z = 10; m.visible = false;
    scene.add(m);
    rings.push({ mesh: m, t: 1, dur: 1, grow: 300 });
  }
}
function spawnRing(x, y, hex, grow, dur) {
  const r = rings.find(r => !r.mesh.visible) || rings[0];
  r.mesh.visible = true;
  r.mesh.position.x = x; r.mesh.position.y = y;
  r.mesh.material.color.setHex(hex);
  r.mesh.scale.set(1, 1, 1);
  r.t = 0; r.dur = dur || 0.5; r.grow = grow || 320;
}
function updateRings(dt) {
  rings.forEach(r => {
    if (!r.mesh.visible) return;
    r.t += dt;
    const f = r.t / r.dur;
    if (f >= 1) { r.mesh.visible = false; return; }
    const s = 1 + f * r.grow / 12;
    r.mesh.scale.set(s, s, 1);
    r.mesh.material.opacity = 0.85 * (1 - f);
  });
}

// Floating score texts (pooled canvas sprites).
const floaters = [];
function initFloaters() {
  for (let i = 0; i < 10; i++) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const tex = new THREE.CanvasTexture(c); tex.minFilter = THREE.LinearFilter;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
    sp.scale.set(150, 37.5, 1); sp.visible = false;
    scene.add(sp);
    floaters.push({ sp, canvas: c, tex, t: 0 });
  }
}
function spawnFloater(x, y, text, color) {
  const f = floaters.find(f => !f.sp.visible) || floaters[0];
  const g = f.canvas.getContext('2d');
  g.clearRect(0, 0, 256, 64);
  g.font = 'bold 34px Orbitron, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = color; g.shadowBlur = 14;
  g.fillStyle = color; g.fillText(text, 128, 32);
  f.tex.needsUpdate = true;
  f.sp.visible = true;
  f.sp.position.set(x, y, 20);
  f.sp.material.opacity = 1;
  f.t = 0;
}
function updateFloaters(dt) {
  floaters.forEach(f => {
    if (!f.sp.visible) return;
    f.t += dt;
    f.sp.position.y += 46 * dt;
    f.sp.material.opacity = Math.max(0, 1 - f.t / 0.9);
    if (f.t >= 0.9) f.sp.visible = false;
  });
}
/* ================= 7. Player ship ================= */
const player = {
  x: 0, y: -210, speed: 360, group: null, glow: null, flame: null, shieldBubble: null,
  hasShield: false, shieldTimer: 0, spreadShot: false, spreadTimer: 0,
  rapidFire: false, rapidTimer: 0, invuln: 0, bulletCooldown: 0, alive: true
};
function neonMat(hex) { return new THREE.MeshBasicMaterial({ color: hex }); }
function neonWire(hex, opacity) {
  return new THREE.MeshBasicMaterial({ color: hex, wireframe: true, transparent: true, opacity: opacity || 0.55 });
}
function buildPlayer() {
  const grp = new THREE.Group();
  const hullGeo = new THREE.ConeGeometry(16, 40, 6);
  const hull = new THREE.Mesh(hullGeo, neonMat(0x00eeff));
  grp.add(hull);
  const wire = new THREE.Mesh(hullGeo, neonWire(0x003a44, 0.7));
  wire.scale.set(1.02, 1.02, 1.02);
  grp.add(wire);
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(6, 12, 10), neonMat(0xffffff));
  cockpit.position.y = 6; cockpit.scale.set(1, 1.4, 0.7);
  grp.add(cockpit);
  const wingGeo = new THREE.ConeGeometry(9, 22, 4);
  const wingL = new THREE.Mesh(wingGeo, neonMat(0xff2fb3));
  wingL.position.set(-16, -10, 0); wingL.rotation.z = 0.5;
  const wingR = new THREE.Mesh(wingGeo, neonMat(0xff2fb3));
  wingR.position.set(16, -10, 0); wingR.rotation.z = -0.5;
  grp.add(wingL); grp.add(wingR);
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(8, 20, 8),
    new THREE.MeshBasicMaterial({ color: 0xff8800, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  flame.position.y = -28; flame.rotation.x = Math.PI;
  grp.add(flame);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0x00e5ff, transparent: true, opacity: 0.55,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  glow.scale.set(110, 110, 1);
  grp.add(glow);
  const shieldBubble = new THREE.Mesh(
    new THREE.SphereGeometry(34, 20, 14),
    new THREE.MeshBasicMaterial({ color: 0x00ff88, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  shieldBubble.visible = false;
  grp.add(shieldBubble);
  grp.position.set(player.x, player.y, 0);
  scene.add(grp);
  player.group = grp; player.glow = glow; player.flame = flame; player.shieldBubble = shieldBubble;
}

/* ================= 8. Bunkers ================= */
const bunkers = [];
const BUNKER_DEF = [
  { x: -270 }, { x: -90 }, { x: 90 }, { x: 270 }
];
function buildBunkers() {
  // Clear old.
  for (let i = bunkers.length - 1; i >= 0; i--) { scene.remove(bunkers[i].mesh); }
  bunkers.length = 0;
  const geo = new THREE.BoxGeometry(96, 26, 20);
  BUNKER_DEF.forEach(d => {
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x00ff9d }));
    mesh.position.set(d.x, -150, 0);
    const edge = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x023b2a, wireframe: true }));
    edge.scale.set(1.01, 1.02, 1.02);
    mesh.add(edge);
    scene.add(mesh);
    bunkers.push({ mesh, hp: 8, maxHp: 8, x: d.x, y: -150, w: 96, h: 26 });
  });
}
function damageBunker(b, dmg, hx, hy) {
  b.hp -= dmg;
  spawnBurst(hx, hy, 0x00ff9d, 6, 150);
  if (b.hp <= 0) {
    spawnBurst(b.x, b.y, 0x00ff9d, 40, 260);
    spawnRing(b.x, b.y, 0x00ff9d, 200, 0.4);
    scene.remove(b.mesh);
    bunkers.splice(bunkers.indexOf(b), 1);
    playExplosionSound(false);
  } else {
    const f = b.hp / b.maxHp;
    b.mesh.material.color.setHex(f > 0.6 ? 0x00ff9d : (f > 0.3 ? 0xffcc33 : 0xff4444));
    playHitSoundLight();
  }
}
function playHitSoundLight() { blip(240, 0.08, 'square', 0.05, 120); }

/* ================= 9. Power-ups ================= */
const POWER_TYPES = {
  spread: { color: 0x00e5ff, label: 'SPREAD', dur: 10 },
  shield: { color: 0x00ff88, label: 'SHIELD', dur: 10 },
  rapid: { color: 0xffe259, label: 'RAPID', dur: 8 },
  bomb: { color: 0xff7518, label: '+BOMB', dur: 0 },
  life: { color: 0xff2fb3, label: '+1 LIFE', dur: 0 }
};
const powerups = [];
function initPowerupPool() {
  const geo = new THREE.OctahedronGeometry(13);
  for (let i = 0; i < 12; i++) {
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: 0xffffff, transparent: true, opacity: 0.6,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    glow.scale.set(64, 64, 1);
    mesh.add(glow);
    mesh.visible = false;
    scene.add(mesh);
    powerups.push({ mesh, on: false, type: 'spread', vy: 0, sway: 0, t: 0 });
  }
}
function dropPowerup(x, y, forceType) {
  const p = powerups.find(p => !p.on);
  if (!p) return;
  const keys = ['spread', 'spread', 'shield', 'rapid', 'bomb', 'life', 'shield', 'rapid'];
  p.type = forceType || choice(keys);
  p.on = true; p.t = rand(0, 6); p.vy = -55;
  p.mesh.visible = true;
  p.mesh.position.set(clamp(x, -360, 360), y, 4);
  p.mesh.material.color.setHex(POWER_TYPES[p.type].color);
  p.mesh.children[0].material.color.setHex(POWER_TYPES[p.type].color);
}
function applyPowerUp(type) {
  const def = POWER_TYPES[type];
  spawnFloater(player.x, player.y + 46, def.label, '#' + def.color.toString(16).padStart(6, '0'));
  playPowerUpSound();
  if (type === 'spread') { player.spreadShot = true; player.spreadTimer = 10; }
  else if (type === 'shield') { player.hasShield = true; player.shieldTimer = 10; }
  else if (type === 'rapid') { player.rapidFire = true; player.rapidTimer = 8; }
  else if (type === 'bomb') { bombs = Math.min(3, bombs + 1); }
  else if (type === 'life') { lives = Math.min(5, lives + 1); }
  updateHUD();
}

/* ================= 10. Enemies + waves + boss ================= */
let enemies = [];
let enemyDir = 1;
let enemySpeed = 40;
let boss = null;
let ufo = null;
let ufoTimer = 18;
const ENEMY_STYLE = {
  basic: { color: 0xff2fb3, hp: 1, pts: 10, r: 17, geo: 'octa' },
  weaver: { color: 0x00ff66, hp: 2, pts: 20, r: 18, geo: 'tetra' },
  diver: { color: 0xff4444, hp: 2, pts: 30, r: 18, geo: 'cone' },
  tank: { color: 0xff9500, hp: 4, pts: 40, r: 21, geo: 'icosa' },
  mini: { color: 0xb44dff, hp: 1, pts: 15, r: 14, geo: 'octa' }
};
const geoCache = {};
function enemyGeo(kind) {
  if (geoCache[kind]) return geoCache[kind];
  let g;
  if (kind === 'tetra') g = new THREE.TetrahedronGeometry(20);
  else if (kind === 'cone') g = new THREE.ConeGeometry(15, 30, 5);
  else if (kind === 'icosa') g = new THREE.IcosahedronGeometry(21, 0);
  else g = new THREE.OctahedronGeometry(18);
  geoCache[kind] = g;
  return g;
}
const matCache = {};
function enemyMat(color) {
  if (!matCache[color]) matCache[color] = new THREE.MeshBasicMaterial({ color });
  return matCache[color];
}
function spawnEnemy(type, x, y) {
  const st = ENEMY_STYLE[type];
  const mesh = new THREE.Mesh(enemyGeo(st.geo), enemyMat(st.color));
  if (type === 'diver') mesh.rotation.x = Math.PI; // nose down
  const wire = new THREE.Mesh(enemyGeo(st.geo), neonWire(0x0a0a18, 0.6));
  wire.scale.set(1.03, 1.03, 1.03);
  mesh.add(wire);
  mesh.position.set(x, y, 0);
  scene.add(mesh);
  const e = {
    mesh, type, hp: st.hp + (wave >= 7 && type !== 'mini' ? 1 : 0), maxHp: st.hp,
    pts: st.pts, r: st.r, color: st.color,
    baseX: x, baseY: y, t: rand(0, 6), shootT: rand(0.6, 2.6),
    state: 'formation', diveT: 0, diveX: 0, flash: 0
  };
  if (type === 'tank') {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(30, 3, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffcc33, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    mesh.add(ring);
    e.shieldRing = ring;
  }
  e.maxHp = e.hp;
  enemies.push(e);
  return e;
}
function waveComposition(n) {
  // Returns rows of types. Difficulty ramps; new behaviours unlock over time.
  const rows = n >= 6 ? 5 : 4;
  const cols = Math.min(9, 6 + Math.floor(n / 2));
  const comp = [];
  for (let r = 0; r < rows; r++) {
    let type = 'basic';
    if (r === 0) type = 'tank';
    else if (r === 1) type = n >= 2 ? 'weaver' : 'basic';
    else if (r === 2) type = n >= 3 ? 'diver' : 'basic';
    else if (r === 4) type = n >= 4 ? 'weaver' : 'basic';
    comp.push(type);
  }
  return { rows, cols, comp };
}
function spawnWave() {
  // Remove leftovers.
  for (let i = enemies.length - 1; i >= 0; i--) scene.remove(enemies[i].mesh);
  enemies.length = 0;
  if (boss) { scene.remove(boss.group); boss = null; }
  const isBossWave = wave % 5 === 0;
  if (isBossWave) { spawnBoss(); spawnEscorts(); }
  else {
    const { rows, cols, comp } = waveComposition(wave);
    const sx = Math.min(84, 660 / Math.max(1, cols - 1 || 1));
    const x0 = -sx * (cols - 1) / 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        spawnEnemy(comp[r], x0 + c * sx, 250 - r * 46);
      }
    }
  }
  enemyDir = 1;
  enemySpeed = 34 + wave * 5;
  MUSIC.intensity = isBossWave ? 2 : (wave >= 4 ? 1 : 0);
  waveBannerTimer = 2.2;
  showWaveBanner(isBossWave ? '⚠ MOTHERSHIP WAVE ' + wave + ' ⚠' : 'WAVE ' + wave);
  if (isBossWave) playBossSound(); else playWaveSound();
  updateHUD();
}
function spawnEscorts() {
  for (let i = 0; i < 6; i++) spawnEnemy(i % 2 ? 'weaver' : 'mini', -250 + i * 100, 170);
}
function spawnBoss() {
  const group = new THREE.Group();
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(58), neonMat(0xff0055));
  group.add(core);
  const coreWire = new THREE.Mesh(new THREE.OctahedronGeometry(58), neonWire(0x2b0012, 0.8));
  coreWire.scale.set(1.02, 1.02, 1.02);
  group.add(coreWire);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(84, 5, 10, 40),
    new THREE.MeshBasicMaterial({ color: 0x00e5ff, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.9, depthWrite: false }));
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(104, 3, 10, 40),
    new THREE.MeshBasicMaterial({ color: 0xff2fb3, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.8, depthWrite: false }));
  group.add(ring1); group.add(ring2);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xff0055, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  glow.scale.set(300, 300, 1);
  group.add(glow);
  group.position.set(0, 195, 0);
  scene.add(group);
  const hp = 60 + wave * 14;
  boss = {
    group, core, ring1, ring2, hp, maxHp: hp, x: 0, y: 195, r: 62,
    t: 0, atkT: 2.2, spawnT: 6, pts: 500 + wave * 100, flash: 0
  };
  showBossBar(true);
}
function spawnUFO() {
  const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(22), neonMat(0xff2222));
  mesh.scale.set(1.7, 0.8, 0.8);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xff2222, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  glow.scale.set(120, 60, 1);
  mesh.add(glow);
  const dir = Math.random() < 0.5 ? 1 : -1;
  mesh.position.set(-dir * 460, 246, 0);
  scene.add(mesh);
  ufo = { mesh, dir, hp: 1, r: 26, t: 0 };
}
/* ================= 11. Scoring, combos ================= */
function addKill(e, hx, hy) {
  comboChain++;
  comboTimer = 2.5;
  const newMult = Math.min(8, 1 + Math.floor(comboChain / 4));
  if (newMult > comboMult) {
    comboMult = newMult;
    spawnFloater(hx, hy - 20, 'COMBO x' + comboMult, '#ffe259');
    playComboSound(comboMult);
  }
  const pts = e.pts * comboMult;
  score += pts;
  spawnFloater(hx, hy + 6, '+' + pts, '#00e5ff');
  if (comboChain > bestCombo) {
    bestCombo = comboChain;
    neonWriteRecord('neonInvadersBestCombo', bestCombo);
  }
  updateHUD();
}
function killEnemyAt(i, hx, hy) {
  const e = enemies[i];
  scene.remove(e.mesh);
  enemies.splice(i, 1);
  spawnBurst(hx, hy, e.color, e.type === 'tank' ? 34 : 20, 240);
  spawnRing(hx, hy, e.color, 130, 0.35);
  playExplosionSound(e.type === 'tank');
  addKill(e, hx, hy);
  if (Math.random() < 0.14) dropPowerup(hx, hy);
}
function damageEnemy(e, i, dmg, hx, hy) {
  e.hp -= dmg;
  e.flash = 0.09;
  spawnBurst(hx, hy, e.color, 5, 170);
  if (e.hp <= 0) killEnemyAt(i, hx, hy);
  else playHitSoundLight();
}
function addShake(t, mag) {
  if (!settings.shake || settings.reducedMotion) return;
  shakeTime = Math.max(shakeTime, t);
  shakeMag = Math.max(shakeMag, mag);
}

/* ================= 12. Bombs ================= */
function detonateBomb() {
  if (gameState !== 'playing' || bombs <= 0) return;
  bombs--;
  playBombSound();
  clearEnemyShots(true);
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    damageEnemy(e, i, 3, e.mesh.position.x, e.mesh.position.y);
  }
  if (boss) damageBoss(15);
  spawnRing(player.x, player.y, 0xffe259, 900, 0.7);
  spawnRing(player.x, player.y, 0xff7518, 600, 0.55);
  flashTime = settings.reducedMotion ? 0 : 0.25;
  addShake(22, 9);
  updateHUD();
}
function damageBoss(dmg) {
  if (!boss) return;
  boss.hp -= dmg;
  boss.flash = 0.09;
  if (boss.hp <= 0) {
    const bx = boss.x, by = boss.y;
    spawnBurst(bx, by, 0xff0055, 90, 340);
    spawnBurst(bx, by, 0xffe259, 50, 260);
    spawnRing(bx, by, 0xff0055, 700, 0.8);
    spawnRing(bx, by, 0xffffff, 450, 0.6);
    playExplosionSound(true);
    flashTime = settings.reducedMotion ? 0 : 0.3;
    addShake(30, 11);
    const fake = { pts: boss.pts };
    scene.remove(boss.group);
    boss = null;
    showBossBar(false);
    addKill(fake, bx, by);
    dropPowerup(bx - 30, by, 'life');
    dropPowerup(bx + 30, by, 'bomb');
    bombs = Math.min(3, bombs + 1);
    if (wave % 10 === 0 && !victoryShown) { doVictory(); return; }
    updateHUD();
  } else {
    updateBossBar();
    playHitSoundLight();
  }
}

/* ================= 13. Player damage / game flow ================= */
function hurtPlayer(hx, hy) {
  if (player.invuln > 0 || !player.alive) return;
  if (window.gameDebug && window.gameDebug.godMode) return;
  if (player.hasShield) {
    player.hasShield = false; player.shieldTimer = 0;
    spawnBurst(hx, hy, 0x00ff88, 22, 220);
    spawnRing(hx, hy, 0x00ff88, 200, 0.4);
    playExplosionSound(false);
    updateHUD();
    return;
  }
  lives--;
  comboChain = 0; comboMult = 1; comboTimer = 0;
  spawnBurst(player.x, player.y, 0x00e5ff, 46, 300);
  spawnBurst(player.x, player.y, 0xff2fb3, 26, 220);
  spawnRing(player.x, player.y, 0xff4444, 320, 0.5);
  playHitSound();
  addShake(20, 8);
  flashTime = settings.reducedMotion ? 0 : 0.18;
  slowmoTimer = 0.5;
  player.invuln = 2.2;
  updateHUD();
  if (lives <= 0) {
    player.alive = false;
    player.group.visible = false;
    spawnBurst(player.x, player.y, 0xffffff, 60, 320);
    gameOver('Your ship was destroyed.');
  }
}
function resetRun() {
  score = 0; wave = 1; lives = 3; bombs = 1;
  comboChain = 0; comboMult = 1; comboTimer = 0;
  victoryShown = false;
  player.x = 0; player.y = -210;
  player.hasShield = false; player.spreadShot = false; player.rapidFire = false;
  player.shieldTimer = 0; player.spreadTimer = 0; player.rapidTimer = 0;
  player.invuln = 0; player.bulletCooldown = 0; player.alive = true;
  player.group.visible = true;
  for (let i = 0; i < playerShots.MAX; i++) { playerShots.items[i].on = false; hidePoolDot(playerShots.pool, i); }
  for (let i = 0; i < enemyShots.MAX; i++) { enemyShots.items[i].on = false; hidePoolDot(enemyShots.pool, i); }
  for (let i = powerups.length - 1; i >= 0; i--) { powerups[i].on = false; powerups[i].mesh.visible = false; }
  if (ufo) { scene.remove(ufo.mesh); ufo = null; }
  ufoTimer = 18;
  showBossBar(false);
  buildBunkers();
}
function startGame() {
  if (!webglOK) return;
  neonClock.reset();
  if (animationId) cancelAnimationFrame(animationId);
  document.getElementById('TEMPLATE-4weird-pause-screen').classList.add('hidden');
  document.getElementById('TEMPLATE-4weird-start-screen').classList.add('hidden');
  document.getElementById('TEMPLATE-4weird-game-over-screen').classList.add('hidden');
  hideVictory();
  initAudio();
  playUiSound();
  attractMode = false;
  gameState = 'playing';
  resetRun();
  gameShell?.update('start');
  spawnWave();
  updateHUD();
  gameLoop();
}
function pauseGame() {
  if (gameState !== 'playing') return;
  gameState = 'paused';
  gameShell?.update('pause');
  document.getElementById('TEMPLATE-4weird-pause-screen').classList.remove('hidden');
  if (animationId) cancelAnimationFrame(animationId);
}
function resumeGame() {
  if (gameState !== 'paused') return;
  neonClock.reset();
  initAudio();
  playUiSound();
  gameState = 'playing';
  gameShell?.update('resume');
  document.getElementById('TEMPLATE-4weird-pause-screen').classList.add('hidden');
  gameLoop();
}
function gameOver(reason) {
  if (gameState === 'gameOver') return;
  gameState = 'gameOver';
  const previousBest = highScore;
  MUSIC.intensity = 0;
  showBossBar(false);
  const reasonDisplay = document.getElementById('invaders-game-over-reason');
  if (reasonDisplay) { reasonDisplay.textContent = reason || ''; reasonDisplay.hidden = !reason; }
  let newBest = false;
  if (score > highScore) { highScore = score; neonWriteRecord('neonInvadersHighScore', highScore); newBest = true; }
  if (hsEl) hsEl.textContent = highScore;
  document.getElementById('TEMPLATE-4weird-final-score').textContent = score;
  document.getElementById('TEMPLATE-4weird-final-wave').textContent = wave;
  const bestLine = document.getElementById('invaders-best-line');
  if (bestLine) bestLine.textContent = 'Best combo x' + Math.min(8, 1 + Math.floor(bestCombo / 4)) + ' (' + bestCombo + ' kills) • ' + (newBest ? 'NEW HIGH SCORE!' : 'Best: ' + highScore);
  document.getElementById('TEMPLATE-4weird-game-over-screen').classList.remove('hidden');
  if (animationId) cancelAnimationFrame(animationId);
  updateHUD();
  gameShell?.finished({ score, legacyBest: previousBest, detail: 'Wave ' + wave });
  gameShell?.update();
}
function restartGame() { hideVictory(); startGame(); }
function doVictory() {
  victoryShown = true;
  gameState = 'victory';
  MUSIC.intensity = 1;
  let newBest = false;
  if (score > highScore) { highScore = score; neonWriteRecord('neonInvadersHighScore', highScore); newBest = true; }
  if (hsEl) hsEl.textContent = highScore;
  document.getElementById('invaders-victory-score').textContent = score;
  document.getElementById('invaders-victory-sub').textContent =
    (newBest ? 'NEW HIGH SCORE! ' : '') + 'The sector is clear — endless mode continues if you dare.';
  document.getElementById('invaders-victory-screen').classList.remove('hidden');
  if (animationId) cancelAnimationFrame(animationId);
}
function hideVictory() {
  const v = document.getElementById('invaders-victory-screen');
  if (v) v.classList.add('hidden');
}
function continueEndless() {
  playUiSound();
  hideVictory();
  neonClock.reset();
  gameState = 'playing';
  gameShell?.update();
  wave++;
  spawnWave();
  updateHUD();
  gameLoop();
}
/* ================= 14. Per-frame update ================= */
const keys = {};
let fireHeld = false;
let mouseActive = false;
let mouseWorld = { x: 0, y: -210 };
let mouseFire = false;
let mouseSeen = 0;

function playerShoot() {
  if (player.spreadShot) {
    firePlayerBolt(player.x, player.y + 22, -90, 580, 0x00e5ff);
    firePlayerBolt(player.x, player.y + 24, 0, 640, 0xffffff);
    firePlayerBolt(player.x, player.y + 22, 90, 580, 0x00e5ff);
  } else {
    firePlayerBolt(player.x, player.y + 24, 0, 680, 0x66f6ff);
  }
  player.bulletCooldown = player.rapidFire ? 0.09 : 0.22;
  playShootSound();
}
function updatePlayer(dt) {
  if (!player.alive) return;
  // Keyboard.
  let mx = 0, my = 0;
  if (keys.ArrowLeft || keys.KeyA) mx -= 1;
  if (keys.ArrowRight || keys.KeyD) mx += 1;
  if (touchMoveLeft) mx -= 1;
  if (touchMoveRight) mx += 1;
  if (keys.ArrowUp || keys.KeyW) my += 1;
  if (keys.ArrowDown || keys.KeyS) my -= 1;
  // Attract-mode autopilot.
  if (attractMode) {
    const cmd = attractCommand();
    mx = cmd.mx; my = cmd.my;
    if (cmd.fire && player.bulletCooldown <= 0) playerShoot();
  }
  player.x += mx * player.speed * dt;
  player.y += my * player.speed * dt;
  // Mouse glide: drift toward pointer when it moved recently and no keys held.
  if (!attractMode && mouseActive && mx === 0 && my === 0) {
    const k = Math.min(1, 12 * dt);
    player.x += (clamp(mouseWorld.x, PLAYER_AREA.minX, PLAYER_AREA.maxX) - player.x) * k;
    player.y += (clamp(mouseWorld.y, PLAYER_AREA.minY, PLAYER_AREA.maxY) - player.y) * k;
  }
  // Touch drag sets player pos directly (see touch handlers).
  player.x = clamp(player.x, PLAYER_AREA.minX, PLAYER_AREA.maxX);
  player.y = clamp(player.y, PLAYER_AREA.minY, PLAYER_AREA.maxY);
  player.group.position.x = player.x;
  player.group.position.y = player.y;
  player.group.rotation.z = clamp(-mx * 0.22 + (mouseActive && mx === 0 ? (clamp(mouseWorld.x, -350, 350) - player.x) * 0.001 : 0), -0.4, 0.4);
  // Engine flame flicker.
  const fl = 1 + Math.sin(performance.now() * 0.04) * 0.25 + (mx !== 0 || my !== 0 ? 0.35 : 0);
  player.flame.scale.set(1, fl, 1);
  player.glow.material.opacity = 0.45 + Math.sin(performance.now() * 0.005) * 0.1;
  // Shield bubble.
  player.shieldBubble.visible = player.hasShield;
  if (player.hasShield) {
    player.shieldTimer -= dt;
    player.shieldBubble.rotation.y += 1.6 * dt;
    if (player.shieldTimer <= 0) { player.hasShield = false; player.shieldBubble.visible = false; }
  }
  if (player.spreadShot) { player.spreadTimer -= dt; if (player.spreadTimer <= 0) player.spreadShot = false; }
  if (player.rapidFire) { player.rapidTimer -= dt; if (player.rapidTimer <= 0) player.rapidFire = false; }
  if (player.invuln > 0) {
    player.invuln -= dt;
    player.group.visible = (player.invuln % 0.24) > 0.12; // blink
    if (player.invuln <= 0) player.group.visible = true;
  }
  // Firing.
  player.bulletCooldown -= dt;
  if (!attractMode && player.bulletCooldown <= 0) {
    if (keys.Space || fireHeld || mouseFire || (autoFire && isTouching)) playerShoot();
  }
}
function attractCommand() {
  // Simple demo bot: dodge nearest enemy bolt, align under nearest enemy, always fire.
  let mx = 0, my = 0;
  let threat = null, best = 1e9;
  for (let i = 0; i < enemyShots.MAX; i++) {
    const s = enemyShots.items[i];
    if (!s.on) continue;
    const dx = Math.abs(s.x - player.x);
    const dy = s.y - player.y;
    if (dy > -40 && dy < 220 && dx < best) { best = dx; threat = s; }
  }
  if (threat && best < 90) mx = threat.x > player.x ? -1 : 1;
  else if (enemies.length) {
    let tgt = enemies[0], bd = 1e12;
    enemies.forEach(e => {
      const d = Math.abs(e.mesh.position.x - player.x);
      if (d < bd) { bd = d; tgt = e; }
    });
    // Lead the target: aim where the formation will be when the bolt arrives.
    const flight = Math.max(0.1, (tgt.mesh.position.y - player.y) / 650);
    const aimX = tgt.mesh.position.x + (tgt.state === 'formation' ? enemyDir * enemySpeed * flight : 0);
    const dx = aimX - player.x;
    if (Math.abs(dx) > 20) mx = dx > 0 ? 1 : -1;
  }
  if (player.y < -220) my = 1;
  return { mx, my, fire: true };
}
function updateShots(dt) {
  let dirtyP = false, dirtyE = false;
  for (let i = 0; i < playerShots.MAX; i++) {
    const s = playerShots.items[i];
    if (!s.on) continue;
    dirtyP = true;
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.y > 310 || s.x < -420 || s.x > 420) { s.on = false; hidePoolDot(playerShots.pool, i); continue; }
    setPoolDot(playerShots.pool, i, s.x, s.y, 6,
      playerShots.pool.col[i * 3], playerShots.pool.col[i * 3 + 1], playerShots.pool.col[i * 3 + 2]);
  }
  for (let i = 0; i < enemyShots.MAX; i++) {
    const s = enemyShots.items[i];
    if (!s.on) continue;
    dirtyE = true;
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.y < -310 || s.x < -420 || s.x > 420) { s.on = false; hidePoolDot(enemyShots.pool, i); continue; }
    setPoolDot(enemyShots.pool, i, s.x, s.y, 6,
      enemyShots.pool.col[i * 3], enemyShots.pool.col[i * 3 + 1], enemyShots.pool.col[i * 3 + 2]);
  }
  if (dirtyP) playerShots.pool.pts.geometry.attributes.position.needsUpdate = true;
  if (dirtyE) enemyShots.pool.pts.geometry.attributes.position.needsUpdate = true;
}
function enemyFire(e, speedMul) {
  const ex = e.mesh.position.x, ey = e.mesh.position.y;
  const dx = player.x - ex, dy = player.y - ey;
  const d = Math.max(1, Math.hypot(dx, dy));
  const sp = (150 + wave * 9) * (speedMul || 1);
  const jitter = 0.12;
  const nx = dx / d + rand(-jitter, jitter), ny = dy / d;
  const nl = Math.max(0.2, Math.hypot(nx, ny));
  fireEnemyBolt(ex, ey - 14, nx / nl * sp, ny / nl * sp, e.color);
  playEnemyShootSound();
}
function dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
function countEnemyBolts() {
  let n = 0;
  for (let i = 0; i < enemyShots.MAX; i++) if (enemyShots.items[i].on) n++;
  return n;
}
function isFrontLine(e) {
  // No formation ally below within a narrow band = this enemy is the front.
  const ex = e.mesh.position.x, ey = e.mesh.position.y;
  for (let i = 0; i < enemies.length; i++) {
    const o = enemies[i];
    if (o === e || o.state !== 'formation') continue;
    const op = o.mesh.position;
    if (op.y < ey - 20 && Math.abs(op.x - ex) < 46) return false;
  }
  return true;
}
function updateEnemies(dt) {
  // Formation drift: bounce off edges and descend.
  let minX = 1e9, maxX = -1e9, maxY = -1e9;
  enemies.forEach(e => {
    if (e.state !== 'formation') return;
    const p = e.mesh.position;
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  });
  let drop = 0;
  if (enemies.length) {
    if (maxX >= 368 && enemyDir > 0) { enemyDir = -1; drop = 16; }
    else if (minX <= -368 && enemyDir < 0) { enemyDir = 1; drop = 16; }
  }
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    const p = e.mesh.position;
    e.t += dt;
    if (e.flash > 0) {
      e.flash -= dt;
      e.mesh.material.color.setHex(0xffffff);
      if (e.flash <= 0) e.mesh.material.color.setHex(e.color);
    }
    if (e.type === 'weaver' && e.state === 'formation') {
      p.x += (enemyDir * enemySpeed + Math.cos(e.t * 3.1) * 70) * dt;
      p.y = e.baseY + Math.sin(e.t * 4.2) * 10;
    } else if (e.state === 'formation') {
      p.x += enemyDir * enemySpeed * dt;
      e.baseX = p.x;
    }
    if (drop && e.state === 'formation') { p.y -= drop; e.baseY = p.y; }
    // Diver behaviour: periodically peel off and dive at the player.
    if (e.type === 'diver' && e.state === 'formation' && e.t > 2 && Math.random() < dt * (0.25 + wave * 0.03)) {
      e.state = 'diving'; e.diveT = 0; e.diveX = player.x;
      blip(200, 0.25, 'sawtooth', 0.06, 600);
    }
    if (e.state === 'diving') {
      e.diveT += dt;
      p.y -= (260 + wave * 12) * dt;
      p.x += clamp(e.diveX - p.x, -1, 1) * 200 * dt;
      e.mesh.rotation.z += 4 * dt;
      if (Math.random() < dt * 2.2) enemyFire(e, 0.9);
      if (p.y < -290) { // loop back to top
        p.y = 270; p.x = clamp(player.x + rand(-160, 160), -360, 360);
        e.baseX = p.x; e.baseY = p.y; e.state = 'formation'; e.t = 0; e.mesh.rotation.z = 0;
      }
    } else {
      e.mesh.rotation.y += (e.type === 'basic' ? 1.4 : 0.9) * dt;
    }
    // Tank shield ring spin.
    if (e.shieldRing) e.shieldRing.rotation.z += 1.2 * dt;
    // Shooting: front-line enemies only, capped volume so waves stay dodgeable.
    e.shootT -= dt;
    if (e.shootT <= 0 && e.state === 'formation' && p.y > -60) {
      e.shootT = rand(2.0, 4.2) * Math.max(0.5, 1 - wave * 0.04);
      if (Math.random() < 0.55 && countEnemyBolts() < 3 + Math.floor(wave / 2) && isFrontLine(e)) {
        enemyFire(e, 1);
      }
    }
    // Reached the bunkers line = game over pressure; bottom = death.
    if (p.y - e.r < PLAYER_AREA.minY - 60) {
      gameOver('The invaders broke through.');
      return;
    }
    // Ram the player.
    if (player.alive && dist2(p.x, p.y, player.x, player.y) < (e.r + 20) * (e.r + 20)) {
      hurtPlayer(p.x, p.y);
      killEnemyAt(i, p.x, p.y);
      return;
    }
  }
}
function updateBoss(dt) {
  if (!boss) return;
  boss.t += dt;
  boss.x = Math.sin(boss.t * (0.5 + wave * 0.02)) * 250;
  boss.group.position.x = boss.x;
  boss.group.position.y = boss.y + Math.sin(boss.t * 1.7) * 12;
  boss.ring1.rotation.z += 0.8 * dt;
  boss.ring2.rotation.z -= 0.55 * dt;
  boss.core.rotation.y += 1.1 * dt;
  if (boss.flash > 0) {
    boss.flash -= dt;
    boss.core.material.color.setHex(0xffffff);
    if (boss.flash <= 0) boss.core.material.color.setHex(0xff0055);
  }
  // Attacks: radial bursts + aimed spreads + minion spawns.
  boss.atkT -= dt;
  if (boss.atkT <= 0) {
    boss.atkT = Math.max(0.9, 2.4 - wave * 0.07);
    const kind = (Math.random() * 3) | 0;
    if (kind === 0) {
      const n = 10 + Math.min(8, wave);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + boss.t;
        fireEnemyBolt(boss.x, boss.y - 30, Math.cos(a) * 170, Math.sin(a) * 170 - 60, 0xff2fb3);
      }
      playEnemyShootSound();
    } else if (kind === 1) {
      for (let k = -2; k <= 2; k++) {
        const dx = player.x - boss.x, dy = player.y - boss.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        const sp = 210 + wave * 8;
        fireEnemyBolt(boss.x, boss.y - 30, (dx / d + k * 0.09) * sp, (dy / d) * sp, 0xffe259);
      }
      playEnemyShootSound();
    } else {
      spawnRing(boss.x, boss.y, 0xff0055, 300, 0.5);
      playBossSound();
    }
  }
  boss.spawnT -= dt;
  if (boss.spawnT <= 0 && enemies.length < 10) {
    boss.spawnT = 7;
    spawnEnemy('mini', boss.x + rand(-80, 80), boss.y - 40);
  }
  // Ram the player (rare; boss mostly stays high).
  if (player.alive && dist2(boss.x, boss.y, player.x, player.y) < (boss.r + 20) * (boss.r + 20)) {
    hurtPlayer(boss.x, boss.y - 40);
  }
}
function updateUFO(dt) {
  ufoTimer -= dt;
  if (!ufo && ufoTimer <= 0 && gameState === 'playing') {
    ufoTimer = rand(18, 30);
    spawnUFO();
    blip(1200, 0.4, 'sine', 0.05, 900);
  }
  if (ufo) {
    ufo.t += dt;
    ufo.mesh.position.x += ufo.dir * 130 * dt;
    ufo.mesh.position.y = 246 + Math.sin(ufo.t * 3) * 8;
    ufo.mesh.rotation.y += 3 * dt;
    if (Math.abs(ufo.mesh.position.x) > 480) { scene.remove(ufo.mesh); ufo = null; }
  }
}
function updatePowerups(dt) {
  powerups.forEach(p => {
    if (!p.on) return;
    p.t += dt;
    p.mesh.position.y += p.vy * dt;
    p.mesh.position.x += Math.sin(p.t * 3) * 30 * dt;
    p.mesh.rotation.y += 2.4 * dt;
    p.mesh.rotation.x += 1.1 * dt;
    if (p.mesh.position.y < -300) { p.on = false; p.mesh.visible = false; return; }
    if (player.alive && dist2(p.mesh.position.x, p.mesh.position.y, player.x, player.y) < 34 * 34) {
      p.on = false; p.mesh.visible = false;
      applyPowerUp(p.type);
    }
  });
}
/* ================= 15. Collisions ================= */
function bunkerAt(x, y) {
  for (let i = 0; i < bunkers.length; i++) {
    const b = bunkers[i];
    if (Math.abs(x - b.x) < b.w / 2 && Math.abs(y - b.y) < b.h / 2 + 4) return b;
  }
  return null;
}
function collideShots() {
  // Player bolts vs enemies / boss / UFO. (Own shots fly clean over bunkers;
  // only incoming fire chews through them.)
  for (let i = 0; i < playerShots.MAX; i++) {
    const s = playerShots.items[i];
    if (!s.on) continue;
    let consumed = false;
    if (ufo && dist2(s.x, s.y, ufo.mesh.position.x, ufo.mesh.position.y) < (ufo.r + 8) * (ufo.r + 8)) {
      const ux = ufo.mesh.position.x, uy = ufo.mesh.position.y;
      scene.remove(ufo.mesh); ufo = null;
      s.on = false; hidePoolDot(playerShots.pool, i);
      spawnBurst(ux, uy, 0xff2222, 26, 260);
      spawnRing(ux, uy, 0xff2222, 180, 0.4);
      playExplosionSound(false);
      addKill({ pts: 150 }, ux, uy);
      dropPowerup(ux, uy);
      continue;
    }
    if (boss && dist2(s.x, s.y, boss.x, boss.group.position.y) < (boss.r + 8) * (boss.r + 8)) {
      s.on = false; hidePoolDot(playerShots.pool, i);
      spawnBurst(s.x, s.y, 0xff0055, 6, 180);
      damageBoss(1);
      continue;
    }
    for (let j = enemies.length - 1; j >= 0; j--) {
      const e = enemies[j];
      const p = e.mesh.position;
      const rr = (e.r + 13) * (e.r + 13);
      if (dist2(s.x, s.y, p.x, p.y) < rr) {
        s.on = false; hidePoolDot(playerShots.pool, i);
        damageEnemy(e, j, 1, s.x, s.y);
        consumed = true;
        break;
      }
    }
    if (consumed) continue;
  }
  playerShots.pool.pts.geometry.attributes.position.needsUpdate = true;
  // Enemy bolts vs player / bunkers.
  for (let i = 0; i < enemyShots.MAX; i++) {
    const s = enemyShots.items[i];
    if (!s.on) continue;
    const b = bunkerAt(s.x, s.y);
    if (b) { s.on = false; hidePoolDot(enemyShots.pool, i); damageBunker(b, 2, s.x, s.y); continue; }
    if (player.alive && dist2(s.x, s.y, player.x, player.y) < 22 * 22) {
      s.on = false; hidePoolDot(enemyShots.pool, i);
      hurtPlayer(s.x, s.y);
    }
  }
  enemyShots.pool.pts.geometry.attributes.position.needsUpdate = true;
}

/* ================= 16. Master update + render ================= */
function update(dt) {
  updateBackground(dt, gameState === 'playing');
  if (gameState !== 'playing') return;
  // Slow-mo hit-stop juice after losing a life.
  let gdt = dt;
  if (slowmoTimer > 0) { slowmoTimer -= dt; gdt = dt * 0.35; }
  if (comboTimer > 0) {
    comboTimer -= gdt;
    if (comboTimer <= 0) { comboChain = 0; comboMult = 1; updateHUD(); }
  }
  updatePlayer(gdt);
  if (gameState !== 'playing') return; // hurtPlayer may have ended the run
  updateEnemies(gdt);
  if (gameState !== 'playing') return;
  updateBoss(gdt);
  updateUFO(gdt);
  updateShots(gdt);
  updatePowerups(gdt);
  collideShots();
  if (gameState !== 'playing') return;
  if (window.__niDbg && (window.__niTick = (window.__niTick || 0) + 1) % 600 === 0) {
    let pb = 0; for (let i = 0; i < playerShots.MAX; i++) if (playerShots.items[i].on) pb++;
    let eb = 0; for (let i = 0; i < enemyShots.MAX; i++) if (enemyShots.items[i].on) eb++;
    console.log('[NIDBG] score=' + score + ' foes=' + enemies.length + ' lives=' + lives + ' pshots=' + pb + ' eshots=' + eb + ' fired=' + shotsFired + ' px=' + Math.round(player.x) + ' py=' + Math.round(player.y));
  }
  // Wave cleared?
  if (enemies.length === 0 && !boss) {
    wave++;
    if (wave % 5 === 1 && wave > 1) bombs = Math.min(3, bombs + 1);
    if (lives < 5 && wave % 3 === 0) { lives++; spawnFloater(player.x, player.y + 50, '+1 LIFE', '#ff2fb3'); }
    spawnWave();
  }
  updateHUDCombo();
}
function applyCameraFX() {
  const baseX = 0, baseY = -70;
  if (shakeTime > 0) {
    shakeTime--;
    const m = settings.reducedMotion ? 0 : shakeMag * (shakeTime / 20);
    camera.position.x = baseX + (Math.random() - 0.5) * 2 * m;
    camera.position.y = baseY + (Math.random() - 0.5) * 2 * m;
    if (shakeTime <= 0) shakeMag = 0;
  } else {
    // Gentle idle drift while in menus.
    if (gameState !== 'playing' && effectsAllowed()) {
      const t = performance.now() * 0.0002;
      camera.position.x = Math.sin(t) * 14;
      camera.position.y = baseY + Math.cos(t * 0.7) * 8;
    } else {
      camera.position.x = baseX; camera.position.y = baseY;
    }
  }
  camera.lookAt(0, 30, 0);
}
function render() {
  updateParticlePool(sparks, DT);
  updateParticlePool(embers, DT);
  updateRings(DT);
  updateFloaters(DT);
  applyCameraFX();
  // Screen flash overlay decay.
  if (flashTime > 0) {
    flashTime -= DT;
    flashMesh.material.opacity = Math.max(0, flashTime * 2.2);
    flashMesh.visible = flashMesh.material.opacity > 0.01;
  } else if (flashMesh.visible) flashMesh.visible = false;
  if (waveBannerTimer > 0) waveBannerTimer -= DT;
  renderer.render(scene, camera);
}
let flashMesh = null;
function gameLoop(timestamp) {
  if (gameState !== 'playing' && gameState !== 'victory' && gameState !== 'gameOver' && gameState !== 'start' && gameState !== 'paused') return;
  if (gameState !== 'playing') {
    // Menus still animate behind overlays.
    updateBackground(DT, false);
    render();
    if (gameState === 'start' || gameState === 'victory' || gameState === 'gameOver') {
      animationId = requestAnimationFrame(gameLoop);
    }
    return;
  }
  neonClock.advance(timestamp, () => update(scaledDT()), () => gameState === 'playing');
  render();
  if (gameState === 'playing' || gameState === 'gameOver' || gameState === 'victory') animationId = requestAnimationFrame(gameLoop);
}
/* ================= 17. HUD + banners + overlays (DOM) ================= */
let hud = null;
function injectStyles() {
  const css = `
  #ni-hud{position:absolute;inset:0;pointer-events:none;z-index:40;font-family:Orbitron,system-ui,sans-serif;color:#cfefff}
  #ni-topbar{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;align-items:flex-start;padding:8px 12px;font-size:13px;letter-spacing:1px;text-shadow:0 0 8px #00e5ff}
  #ni-topbar .ni-mid{text-align:center;color:#ffe259;text-shadow:0 0 8px #ff9500}
  #ni-topbar .ni-right{text-align:right;color:#ff7ab8;text-shadow:0 0 8px #ff2fb3}
  #ni-topbar b{color:#fff}
  #ni-combo{position:absolute;top:52px;left:12px;font-size:12px;color:#ffe259;text-shadow:0 0 10px #ff9500;opacity:0;transition:opacity .2s}
  #ni-combo.on{opacity:1}
  #ni-powers{position:absolute;top:52px;right:12px;display:flex;gap:6px;justify-content:flex-end}
  .ni-chip{font-size:10px;padding:3px 8px;border-radius:20px;border:1px solid currentColor;background:rgba(0,0,0,.55);letter-spacing:1px}
  #ni-bossbar{position:absolute;top:34px;left:50%;transform:translateX(-50%);width:min(70%,420px);display:none}
  #ni-bossbar .ni-label{text-align:center;font-size:11px;letter-spacing:3px;color:#ff5c7a;text-shadow:0 0 8px #ff0055;margin-bottom:3px}
  #ni-bossbar .ni-track{height:10px;border:1px solid #ff0055;border-radius:6px;background:rgba(0,0,0,.6);overflow:hidden;box-shadow:0 0 12px rgba(255,0,85,.6)}
  #ni-bossfill{height:100%;width:100%;background:linear-gradient(90deg,#ff0055,#ff7518);transition:width .15s}
  #ni-banner{position:absolute;top:34%;left:0;right:0;text-align:center;font-size:clamp(22px,5vw,40px);font-weight:900;letter-spacing:4px;color:#fff;text-shadow:0 0 18px #00e5ff,0 0 46px #7b2ff7;opacity:0;transition:opacity .3s;pointer-events:none}
  #ni-banner.show{opacity:1}
  #ni-btns{position:absolute;bottom:12px;right:12px;display:flex;gap:8px;pointer-events:auto}
  .ni-btn{width:52px;height:52px;border-radius:50%;border:2px solid rgba(0,229,255,.7);background:rgba(0,20,30,.55);color:#aef;font-size:20px;cursor:pointer;touch-action:none}
  .ni-btn:active{background:rgba(0,229,255,.3)}
  #ni-bombbtn{border-color:rgba(255,149,24,.8);color:#ffd9a0}
  #ni-pausebtn{border-color:rgba(255,47,179,.7);color:#ffb3dd}
  #ni-settings{margin-top:14px;font-size:12px;color:#9fb3c8;display:flex;flex-direction:column;gap:8px;align-items:center}
  #ni-settings label{display:flex;gap:8px;align-items:center;cursor:pointer}
  #ni-settings input[type=range]{width:150px;accent-color:#00e5ff}
  #ni-best{margin-top:10px;font-size:12px;color:#ffe259;letter-spacing:1px}`;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);
}
function ensureHUD() {
  if (hud) return;
  injectStyles();
  const frame = document.querySelector('.TEMPLATE-4weird-game-frame') || document.body;
  if (getComputedStyle(frame).position === 'static') frame.style.position = 'relative';
  hud = document.createElement('div');
  hud.id = 'ni-hud';
  hud.innerHTML =
    '<div id="ni-topbar"><div class="ni-left">SCORE <b id="ni-score">0</b><br><span style="font-size:11px;opacity:.8">BEST <b id="ni-hi">' + highScore + '</b></span></div>' +
    '<div class="ni-mid">WAVE <b id="ni-wave">1</b><br><span id="ni-foes" style="font-size:11px"></span></div>' +
    '<div class="ni-right">LIVES <b id="ni-lives">▲▲▲</b><br><span style="font-size:11px">BOMBS <b id="ni-bombs">1</b></span></div></div>' +
    '<div id="ni-combo"></div><div id="ni-powers"></div>' +
    '<div id="ni-bossbar"><div class="ni-label">⚠ MOTHERSHIP ⚠</div><div class="ni-track"><div id="ni-bossfill"></div></div></div>' +
    '<div id="ni-banner"></div>' +
    '<div id="ni-btns"><button class="ni-btn" id="ni-bombbtn" title="Detonate bomb (B)">💥</button>' +
    '<button class="ni-btn" id="ni-mutebtn" title="Mute (M)">🔊</button>' +
    '<button class="ni-btn" id="ni-pausebtn" title="Pause (P)">⏸</button></div>';
  frame.appendChild(hud);
  document.getElementById('ni-bombbtn').addEventListener('click', e => { e.stopPropagation(); initAudio(); detonateBomb(); });
  document.getElementById('ni-mutebtn').addEventListener('click', e => { e.stopPropagation(); initAudio(); toggleMute(); syncMuteBtn(); });
  document.getElementById('ni-pausebtn').addEventListener('click', e => {
    e.stopPropagation();
    if (gameState === 'playing') pauseGame();
    else if (gameState === 'paused') resumeGame();
  });
  syncMuteBtn();
}
function syncMuteBtn() {
  const b = document.getElementById('ni-mutebtn');
  if (b) b.textContent = settings.muted ? '🔇' : '🔊';
}
function updateHUD() {
  if (!hud) return;
  document.getElementById('ni-score').textContent = score;
  document.getElementById('ni-hi').textContent = Math.max(highScore, score);
  document.getElementById('ni-wave').textContent = wave;
  document.getElementById('ni-foes').textContent = boss ? 'MOTHERSHIP + ' + enemies.length : enemies.length + ' LEFT';
  document.getElementById('ni-lives').textContent = '▲'.repeat(Math.max(0, lives)) || '—';
  document.getElementById('ni-bombs').textContent = bombs;
  const pw = document.getElementById('ni-powers');
  let chips = '';
  if (player.spreadShot) chips += '<span class="ni-chip" style="color:#00e5ff">SPREAD ' + Math.ceil(player.spreadTimer) + 's</span>';
  if (player.hasShield) chips += '<span class="ni-chip" style="color:#00ff88">SHIELD ' + Math.ceil(player.shieldTimer) + 's</span>';
  if (player.rapidFire) chips += '<span class="ni-chip" style="color:#ffe259">RAPID ' + Math.ceil(player.rapidTimer) + 's</span>';
  pw.innerHTML = chips;
  updateHUDCombo();
  if (boss) updateBossBar();
}
let comboHudCache = '';
function updateHUDCombo() {
  const el = document.getElementById('ni-combo');
  if (!el) return;
  if (comboMult > 1 && comboTimer > 0) {
    const txt = 'COMBO x' + comboMult + ' • ' + comboTimer.toFixed(1) + 's';
    if (txt !== comboHudCache) { el.textContent = txt; comboHudCache = txt; }
    el.classList.add('on');
  } else el.classList.remove('on');
}
function showWaveBanner(text) {
  const b = document.getElementById('ni-banner');
  if (!b) return;
  b.textContent = text;
  b.classList.add('show');
  clearTimeout(showWaveBanner._t);
  showWaveBanner._t = setTimeout(() => b.classList.remove('show'), 2000);
}
function showBossBar(on) {
  const b = document.getElementById('ni-bossbar');
  if (b) b.style.display = on && boss ? 'block' : 'none';
  if (on) updateBossBar();
}
function updateBossBar() {
  if (!boss) return;
  const f = document.getElementById('ni-bossfill');
  if (f) f.style.width = Math.max(0, boss.hp / boss.maxHp * 100) + '%';
}
function buildSettingsUI() {
  const mk = (screenId) => {
    const screen = document.getElementById(screenId);
    if (!screen || screen.querySelector('.ni-settings')) return;
    const box = document.createElement('div');
    box.className = 'ni-settings';
    box.id = 'ni-settings';
    box.innerHTML =
      '<label>🔊 Volume <input type="range" id="ni-vol-' + screenId + '" min="0" max="100" value="' + Math.round(settings.volume * 100) + '"></label>' +
      '<label><input type="checkbox" id="ni-motion-' + screenId + '"' + (settings.reducedMotion ? ' checked' : '') + '> Reduced motion</label>' +
      '<label><input type="checkbox" id="ni-shake-' + screenId + '"' + (settings.shake ? ' checked' : '') + '> Screen shake</label>';
    const hint = screen.querySelector('.TEMPLATE-4weird-controls-hint') || screen.querySelector('.TEMPLATE-4weird-overlay-content');
    if (hint) hint.appendChild ? screen.querySelector('.TEMPLATE-4weird-overlay-content').appendChild(box) : null;
    const vol = box.querySelector('input[type=range]');
    vol.addEventListener('input', () => { settings.volume = vol.value / 100; if (settings.volume > 0 && settings.muted) { settings.muted = false; syncMuteBtn(); } saveSettings(); applyAudioState(); });
    box.querySelectorAll('input[type=checkbox]')[0].addEventListener('change', e => { settings.reducedMotion = e.target.checked; saveSettings(); });
    box.querySelectorAll('input[type=checkbox]')[1].addEventListener('change', e => { settings.shake = e.target.checked; saveSettings(); });
  };
  mk('TEMPLATE-4weird-start-screen');
  mk('TEMPLATE-4weird-pause-screen');
}
function ensureVictoryScreen() {
  if (document.getElementById('invaders-victory-screen')) return;
  const frame = document.querySelector('.TEMPLATE-4weird-game-frame');
  const v = document.createElement('div');
  v.className = 'TEMPLATE-4weird-game-overlay hidden';
  v.id = 'invaders-victory-screen';
  v.innerHTML = '<div class="TEMPLATE-4weird-overlay-content"><h2>🏆 SECTOR CLEAR!</h2>' +
    '<p class="TEMPLATE-4weird-final-score">Score: <span id="invaders-victory-score">0</span></p>' +
    '<p id="invaders-victory-sub"></p>' +
    '<button class="btn btn-primary" id="invaders-continue-btn">Continue — Endless Mode</button></div>';
  frame.appendChild(v);
  document.getElementById('invaders-continue-btn').addEventListener('click', continueEndless);
}
function ensureBestLine() {
  const over = document.getElementById('TEMPLATE-4weird-game-over-screen');
  if (over && !document.getElementById('invaders-best-line')) {
    const p = document.createElement('p');
    p.id = 'invaders-best-line';
    p.style.cssText = 'margin:8px 0;color:#ffe259;font-size:.9em';
    const btn = over.querySelector('.btn');
    if (btn) over.querySelector('.TEMPLATE-4weird-overlay-content').insertBefore(p, btn);
  }
}
/* ================= 18. Input: keyboard + mouse + touch ================= */
let isTouching = false;
let autoFire = true;
let touchMoveLeft = false;
let touchMoveRight = false;
document.addEventListener('keydown', (e) => {
  if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
  if (e.repeat && ['Space', 'KeyP', 'Escape', 'KeyM', 'KeyB'].includes(e.code)) return;
  keys[e.code === 'Space' ? 'Space' : e.code] = true;
  if (e.code === 'Space' && gameState === 'start') startGame();
  else if (e.code === 'Space' && (gameState === 'gameOver' || gameState === 'victory')) restartGame();
  if ((e.code === 'KeyP' || e.code === 'Escape') && gameState === 'playing') pauseGame();
  else if ((e.code === 'KeyP' || e.code === 'Escape') && gameState === 'paused') resumeGame();
  if (e.code === 'KeyM') { initAudio(); toggleMute(); syncMuteBtn(); }
  if (e.code === 'KeyB') { initAudio(); detonateBomb(); }
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
});
document.addEventListener('keyup', (e) => { keys[e.code === 'Space' ? 'Space' : e.code] = false; });

canvas.addEventListener('mousemove', (e) => {
  if (!webglOK) return;
  try {
    mouseWorld = screenToWorld(e.clientX, e.clientY);
    mouseActive = true;
    mouseSeen = performance.now();
  } catch (_) {}
});
canvas.addEventListener('mousedown', (e) => {
  initAudio();
  if (e.button !== 0) return;
  if (gameState === 'start') { startGame(); return; }
  if (gameState === 'gameOver' || gameState === 'victory') { restartGame(); return; }
  if (gameState !== 'playing') return;
  mouseFire = true;
  mouseActive = true;
  try { mouseWorld = screenToWorld(e.clientX, e.clientY); } catch (_) {}
});
window.addEventListener('mouseup', () => { mouseFire = false; });
setInterval(() => { // mouse glide expires so keyboard regains full control
  if (performance.now() - mouseSeen > 3000) mouseActive = false;
}, 1000);

function setupTouchControls() {
  if (!canvas) return;
  const frame = document.querySelector('.TEMPLATE-4weird-game-frame');
  let dragTouch = null, touchStartX = 0, touchStartY = 0, playerStartX = 0, playerStartY = 0;
  const worldPerPixel = () => {
    const rect = canvas.getBoundingClientRect();
    return { sx: 800 / Math.max(1, rect.width), sy: 600 / Math.max(1, rect.height) };
  };
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (dragTouch !== null) return;
    initAudio();
    if (gameState === 'start') startGame();
    else if (gameState === 'gameOver' || gameState === 'victory') restartGame();
    if (gameState !== 'playing') return;
    const touch = e.changedTouches[0];
    dragTouch = touch.identifier;
    touchStartX = touch.clientX; touchStartY = touch.clientY;
    playerStartX = player.x; playerStartY = player.y;
    isTouching = true;
    if (player.bulletCooldown <= 0 && (fireHeld || autoFire)) playerShoot();
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (gameState !== 'playing' || !isTouching) return;
    const touch = Array.from(e.changedTouches).find(t => t.identifier === dragTouch);
    if (!touch) return;
    const { sx, sy } = worldPerPixel();
    player.x = clamp(playerStartX + (touch.clientX - touchStartX) * sx, PLAYER_AREA.minX, PLAYER_AREA.maxX);
    // Screen drag down moves ship down: invert the world-Y axis for touch.
    player.y = clamp(playerStartY - (touch.clientY - touchStartY) * sy, PLAYER_AREA.minY, PLAYER_AREA.maxY);
    if (player.bulletCooldown <= 0 && (fireHeld || autoFire)) playerShoot();
  }, { passive: false });
  const clearDrag = () => { dragTouch = null; isTouching = false; };
  const endDrag = (e) => { if (Array.from(e.changedTouches).some(t => t.identifier === dragTouch)) clearDrag(); };
  canvas.addEventListener('touchend', endDrag);
  canvas.addEventListener('touchcancel', endDrag);
  window.addEventListener('blur', clearDrag);
  if (frame) frame.addEventListener('touchmove', (e) => { if (gameState === 'playing') e.preventDefault(); }, { passive: false });
  if (frame && !document.getElementById('neon-invaders-move-controls')) {
    const moveControls = document.createElement('div');
    moveControls.id = 'neon-invaders-move-controls';
    moveControls.setAttribute('role', 'group');
    moveControls.setAttribute('aria-label', 'Ship movement');
    const makeMoveButton = (direction, label, symbol) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'neon-invaders-move-button';
      button.textContent = symbol;
      button.setAttribute('aria-label', label);
      button.title = label;
      const setHeld = (held) => {
        if (direction === 'left') touchMoveLeft = held;
        else touchMoveRight = held;
        button.classList.toggle('moving', held);
      };
      button.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        if (gameState !== 'playing') return;
        initAudio();
        setHeld(true);
        try { button.setPointerCapture(e.pointerId); } catch (_) {}
      });
      const release = (e) => { e.preventDefault(); setHeld(false); };
      button.addEventListener('pointerup', release);
      button.addEventListener('pointercancel', release);
      button.addEventListener('lostpointercapture', () => setHeld(false));
      moveControls.appendChild(button);
    };
    makeMoveButton('left', 'Move ship left', '◀');
    makeMoveButton('right', 'Move ship right', '▶');
    frame.appendChild(moveControls);
  }
  if (frame && !document.getElementById('neon-invaders-fire')) {
    const fireBtn = document.createElement('button');
    fireBtn.id = 'neon-invaders-fire';
    fireBtn.textContent = 'FIRE';
    const startFire = (e) => {
      e.preventDefault(); e.stopPropagation(); initAudio(); fireHeld = true;
      fireBtn.classList.add('firing');
      if (gameState === 'playing' && player.bulletCooldown <= 0) playerShoot();
    };
    const stopFire = (e) => { e.preventDefault(); fireHeld = false; fireBtn.classList.remove('firing'); };
    fireBtn.addEventListener('touchstart', startFire, { passive: false });
    fireBtn.addEventListener('touchend', stopFire, { passive: false });
    fireBtn.addEventListener('touchcancel', stopFire, { passive: false });
    fireBtn.addEventListener('mousedown', startFire);
    fireBtn.addEventListener('mouseup', stopFire);
    frame.appendChild(fireBtn);
    const autoBtn = document.createElement('button');
    autoBtn.id = 'neon-invaders-autofire';
    autoBtn.textContent = 'AUTO: ON';
    autoBtn.classList.add('on');
    const toggleAuto = (e) => {
      e.preventDefault(); e.stopPropagation();
      autoFire = !autoFire;
      autoBtn.textContent = autoFire ? 'AUTO: ON' : 'AUTO: OFF';
      autoBtn.classList.toggle('on', autoFire);
    };
    autoBtn.addEventListener('touchstart', toggleAuto, { passive: false });
    autoBtn.addEventListener('click', (e) => { e.stopPropagation(); autoFire = !autoFire; autoBtn.textContent = autoFire ? 'AUTO: ON' : 'AUTO: OFF'; autoBtn.classList.toggle('on', autoFire); });
    frame.appendChild(autoBtn);
    const bombBtn = document.createElement('button');
    bombBtn.id = 'neon-invaders-bombbtn';
    bombBtn.textContent = '💥';
    bombBtn.title = 'Bomb';
    bombBtn.style.cssText = 'position:absolute;left:12px;bottom:104px;z-index:61;width:64px;height:64px;border-radius:50%;background:rgba(255,149,24,.12);border:2px solid rgba(255,149,24,.6);font-size:24px;touch-action:none';
    bombBtn.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); initAudio(); detonateBomb(); }, { passive: false });
    bombBtn.addEventListener('click', (e) => { e.stopPropagation(); initAudio(); detonateBomb(); });
    frame.appendChild(bombBtn);
  }
}

/* ================= 19. Buttons, bridge, lifecycle, debug ================= */
document.getElementById('TEMPLATE-4weird-start-btn').addEventListener('click', startGame);
document.getElementById('TEMPLATE-4weird-resume-btn').addEventListener('click', resumeGame);
document.getElementById('TEMPLATE-4weird-restart-btn').addEventListener('click', restartGame);
document.getElementById('TEMPLATE-4weird-play-again-btn').addEventListener('click', restartGame);

window.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SET_GAME_SPEED') {
    const speed = parseFloat(event.data.speed);
    if (!isNaN(speed) && speed > 0) window.speedMultiplier = speed;
  }
  if (event.data && event.data.type === 'SET_MUTED') {
    setMuted(!!event.data.muted); syncMuteBtn();
  }
});

(function installSessionLifecycle() {
  function releaseControls() {
    Object.keys(keys).forEach(k => { keys[k] = false; });
    fireHeld = false; mouseFire = false; touchMoveLeft = false; touchMoveRight = false;
  }
  function suspend() {
    releaseControls();
    if (gameState === 'playing') {
      pauseGame();
      const resume = document.getElementById('TEMPLATE-4weird-resume-btn');
      if (resume) resume.focus({ preventScroll: true });
    }
  }
  window.addEventListener('blur', () => { if (!gameShell) suspend(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) suspend(); });
  window.addEventListener('pagehide', suspend);
})();

(function installFullscreen() {
  const frame = document.querySelector('.TEMPLATE-4weird-game-frame') || document.body;
  function toggleFS() {
    try {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        const el = document.documentElement;
        if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      } else if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    } catch (_) {}
  }
  function fit() { canvas.style.width = '100%'; canvas.style.height = '100%'; canvas.style.objectFit = 'contain'; }
  if (!document.getElementById('neon-fs-invaders')) {
    const b = document.createElement('button');
    b.id = 'neon-fs-invaders'; b.textContent = '⛶'; b.title = 'Toggle fullscreen (F)';
    b.addEventListener('click', (e) => { e.stopPropagation(); toggleFS(); });
    frame.appendChild(b);
  }
  document.addEventListener('keydown', (e) => { if (e.code === 'KeyF') toggleFS(); });
  document.addEventListener('fullscreenchange', fit);
  document.addEventListener('webkitfullscreenchange', fit);
  window.addEventListener('resize', fit); fit();
})();

window.gameDebug = {
  name: 'Neon Invaders',
  getScore: () => score,
  setScore: (s) => { score = s; const el = document.getElementById('TEMPLATE-4weird-final-score'); if (el) el.textContent = score; updateHUD(); },
  getHealth: () => lives,
  setHealth: (h) => { lives = h; updateHUD(); },
  win: () => { score += 2000; wave++; if (gameState === 'playing') spawnWave(); updateHUD(); },
  lose: () => { gameOver(); },
  godMode: false,
  toggleGodMode: function () { this.godMode = !this.godMode; return this.godMode; }
};

/* ================= 20. Boot ================= */
function boot() {
  ensureHUD();
  ensureVictoryScreen();
  ensureBestLine();
  buildSettingsUI();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupTouchControls);
  else setupTouchControls();
  if (!webglOK) return;
  buildBackground();
  initShotPools();
  initParticlePool(sparks, 5);
  initParticlePool(embers, 11);
  initRings();
  initFloaters();
  buildPlayer();
  buildBunkers();
  // Screen flash overlay (fullscreen additive quad).
  flashMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 700),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
  );
  flashMesh.position.set(0, 0, 50);
  flashMesh.visible = false;
  camera.add(flashMesh);
  // Attract/autostart (?attract=1) used by demos and smoke screenshots.
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('attract') === '1') {
      if (q.get('dbg') === '1') window.__niDbg = true;
      startGame();
      attractMode = true; // set after startGame: it clears autopilot for human starts
      // Synchronous logic soak-test: run N fixed steps instantly (screenshots/DOM
      // then show true mid-game state even when headless rendering is slow).
      const simN = parseInt(q.get('sim') || '0', 10);
      if (simN > 0 && gameState === 'playing') {
        for (let k = 0; k < simN && gameState === 'playing'; k++) update(DT);
      }
      return;
    }
    // Deterministic self-test (?selftest=1): one enemy overhead, one aimed
    // bolt, fixed steps; reports kill/score/bomb/powerup/boss-bar outcomes.
    if (q.get('selftest') === '1') {
      window.__niTest = { fired: 0 };
      startGame();
      for (let i = enemies.length - 1; i >= 0; i--) scene.remove(enemies[i].mesh);
      enemies.length = 0;
      player.x = 0; player.y = -210;
      spawnEnemy('basic', 0, 60);
      enemies[0].shootT = 9999;
      const y0 = score;
      firePlayerBolt(0, player.y + 24, 0, 680, 0x66f6ff);
      window.__niTest.fired++;
      let steps = 0;
      while (enemies.length > 0 && steps < 300 && gameState === 'playing') { update(DT); steps++; }
      console.log('[NITEST] kill: foes=' + enemies.length + ' score=' + score + ' (was ' + y0 + ') steps=' + steps);
      // Bomb test: spawn ring of enemies, detonate, count.
      spawnEnemy('basic', -60, 100); spawnEnemy('basic', 60, 100);
      enemies.forEach(e => { e.shootT = 9999; });
      const before = enemies.length;
      bombs = 3;
      detonateBomb();
      console.log('[NITEST] bomb: foesBefore=' + before + ' foesAfter=' + enemies.length + ' bombsLeft=' + bombs);
      // Powerup tests.
      const l0 = lives;
      applyPowerUp('life'); applyPowerUp('spread'); applyPowerUp('shield'); applyPowerUp('rapid'); applyPowerUp('bomb');
      console.log('[NITEST] powerups: lives ' + l0 + '->' + lives + ' spread=' + player.spreadShot + ' shield=' + player.hasShield + ' rapid=' + player.rapidFire + ' bombs=' + bombs);
      // Wave/boss plumbing.
      const w0 = wave;
      wave = 4; spawnWave();
      const bossWaveFoes = enemies.length;
      wave = 5; spawnWave();
      console.log('[NITEST] waves: wave4foes=' + bossWaveFoes + ' wave5boss=' + (!!boss) + ' bossHp=' + (boss ? boss.hp : -1));
      if (boss) { const bhp = boss.hp; damageBoss(5); console.log('[NITEST] boss: hp ' + bhp + '->' + boss.hp); }
      wave = w0;
      console.log('[NITEST] done state=' + gameState);
      return;
    }
  } catch (_) {}
  gameLoop();
}
boot();






if (webglOK) gameShell = window.GGGShellAdapter?.connect('neoninvaders', {
  hint: 'Move sideways and shoot the invaders.',
  state: () => gameState, pause: pauseGame, resume: resumeGame, restart: restartGame,
  getScore: () => score, isMuted: () => settings.muted, mute: (value) => setMuted(value, true)
});
