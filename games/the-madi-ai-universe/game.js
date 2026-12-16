// The MADI AI Universe - 3D Orbital Recon Defense & Portable Sector Warp Hub
// Gameplay core (gameplay-builder owned): deep arcade defense loop.
// CONTRACT (do not break): three.js stays a global THREE r128-compatible API;
// all DOM element IDs referenced here must already exist in index.html;
// dlc-music.js wraps damageGlitch/collectPacket/fireEmpPulse/resetRun/endGame
// by name — keep those global function declarations with the same signatures;
// window.gameState/window.game and the GGGTestCheats block stay intact.
'use strict';

let scene, camera, renderer, clock;
let coreGlobe, coreInner, coreRingA, coreRingB, probeGroup, starPoints;
let regions = [];
let enemies = [];
let packets = [];
let beams = [];
let particles = [];
let mines = [];
let decoys = [];

let gameActive = false;
let exploreMode = false;
let isMuted = false;
let isVictory = false;
let score = 0;
let wave = 1;
let integrity = 100;
let integrityMax = 100;
let combo = 1;
let comboTimer = 0;
let comboWindow = 3.2;
let waveProgress = 0;
let waveTarget = 8;
let spawnTimer = 0;
let spawnQueue = [];
let packetTimer = 2.0;
let packetsThisWave = 0;
let quotaPaidWave = 0;
let quotaNeed = 2;
let empCooldown = 0;
let empRadius = 3.4;
let overdriveTimer = 0;
let overdriveCooldown = 0;
let decoyCooldown = 0;
let mineCooldown = 0;
let mineAmmo = 3;
let bossOnField = null;
let bossSpawnTimer = 0;
let lastKillAt = 0;
let shakeTime = 0;
let probeAngle = 0;
let probeRadius = 3.2;
let steerX = 0;
let steerY = 0;
let killScoreMult = 1;
let packetScoreMult = 1;
let repairBonus = 0;
let probeSpeedMult = 1;
let foeSpeedMult = 1;

const SAVE_KEY = 'the-madi-ai-universe:best';
const HOME_KEY = 'madiu-home-sector-v1';
const FINAL_WAVE = 10;
let bestScore = readBest();
let homeSectorSlug = readHomeSector();

const tooltip = document.getElementById('map-tooltip');
const startScreen = document.getElementById('TEMPLATE-4weird-start-screen');
const pauseScreen = document.getElementById('TEMPLATE-4weird-pause-screen');
const gameOverScreen = document.getElementById('TEMPLATE-4weird-game-over-screen');
const startBtn = document.getElementById('TEMPLATE-4weird-start-btn');
const exploreBtn = document.getElementById('explore-hub-btn');
const resumeBtn = document.getElementById('TEMPLATE-4weird-resume-btn');
const restartBtn = document.getElementById('TEMPLATE-4weird-restart-btn');
const playAgainBtn = document.getElementById('TEMPLATE-4weird-play-again-btn');
const waveSpan = document.getElementById('game-wave');
const scoreSpan = document.getElementById('game-score');
const integritySpan = document.getElementById('game-integrity');
const bestSpan = document.getElementById('game-best');
const finalScoreSpan = document.getElementById('final-score-val');
const finalWaveSpan = document.getElementById('final-wave-val');
const endTitle = document.getElementById('end-title');
const endDesc = document.getElementById('end-desc');

window.gameState = { title: 'the-madi-ai-universe', get active() { return gameActive; } };
window.game = window.gameState;
window.gameDebug = {
    version: 2,
    state: function () {
        return {
            active: gameActive, victory: isVictory, wave: wave, score: score,
            integrity: integrity, combo: combo, enemies: enemies.length,
            packets: packets.length, mines: mines.length, home: homeSectorSlug
        };
    }
};

// Sector warp-hub data: inspect/launch targets + per-run home-sector bonus.
// Slugs double as warp destinations (openWarpTarget) — never rename them.
var SECTOR_MODS = {
    'the-revenue-jungle': { label: 'Packets score +50%', bonus: 'packetScore', mult: 1.5 },
    'temple-of-lost-revenue': { label: 'Combo window +1.5s', bonus: 'comboWindow', add: 1.5 },
    'the-pipeline-mountain': { label: 'EMP radius +0.9', bonus: 'empRadius', add: 0.9 },
    'the-speed-portal': { label: 'Probe speed +35%', bonus: 'probeSpeed', mult: 1.35 },
    'the-revenue-dragon': { label: 'Kills +25%, foes +10% speed', bonus: 'killScore', mult: 1.25 },
    'treasure-hunters': { label: 'Packets repair +5 integrity', bonus: 'repair', add: 5 }
};
window.__madiSectors = Object.keys(SECTOR_MODS).map(function (slug) {
    return { slug: slug, mod: SECTOR_MODS[slug].label };
});

// Shared geometries/materials for dynamic objects (pooled; never per-kill allocs)
let glitchGeo, miteGeo, shieldGeo, splitterGeo, bossGeo, packetGeo, sparkGeo, mineGeo, decoyGeo;
let droneMat, weaverMat, diverMat, shieldMat, splitterMat, miteMat, bossMat;
let packetMats = {};
let mineMat, decoyMat, beamMats = {};
let tmpVecA = null;
let tmpVecB = null;

// Particle / beam / mine pools (perf discipline: no per-frame allocation)
const PARTICLE_POOL = 200;
const BEAM_POOL = 16;
const MINE_POOL = 6;
let particlePool = [];
let beamPool = [];
let minePool = [];
let abilityBar = null;

function prefersReducedMotion() {
    try {
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    } catch (_) {}
    try {
        const raw = localStorage.getItem('madiu-dlc-settings-v1');
        if (raw && JSON.parse(raw).reducedMotion) return true;
    } catch (_) {}
    return false;
}

// --- WebAudio Synth (local cues only; dlc-music.js owns adaptive music) ---
let audioCtx = null;
function initAudio() {
    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    } catch (_) {}
}
function playSfx(kind) {
    if (isMuted) return;
    initAudio();
    if (!audioCtx) return;
    try {
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        if (kind === 'zap') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(680, now);
            osc.frequency.exponentialRampToValueAtTime(190, now + 0.11);
            gain.gain.setValueAtTime(0.09, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            osc.start(now); osc.stop(now + 0.12);
        } else if (kind === 'emp') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(420, now);
            osc.frequency.exponentialRampToValueAtTime(95, now + 0.28);
            gain.gain.setValueAtTime(0.14, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
            osc.start(now); osc.stop(now + 0.3);
        } else if (kind === 'packet') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(523, now);
            osc.frequency.setValueAtTime(784, now + 0.06);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
            osc.start(now); osc.stop(now + 0.18);
        } else if (kind === 'surge') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(660, now);
            osc.frequency.setValueAtTime(990, now + 0.05);
            osc.frequency.setValueAtTime(1320, now + 0.1);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            osc.start(now); osc.stop(now + 0.22);
        } else if (kind === 'hit') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(160, now);
            osc.frequency.linearRampToValueAtTime(70, now + 0.2);
            gain.gain.setValueAtTime(0.12, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            osc.start(now); osc.stop(now + 0.22);
        } else if (kind === 'wave') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.setValueAtTime(554, now + 0.08);
            osc.frequency.setValueAtTime(659, now + 0.16);
            gain.gain.setValueAtTime(0.11, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
            osc.start(now); osc.stop(now + 0.32);
        } else if (kind === 'over') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(240, now);
            osc.frequency.exponentialRampToValueAtTime(55, now + 0.45);
            gain.gain.setValueAtTime(0.13, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
            osc.start(now); osc.stop(now + 0.46);
        } else if (kind === 'win') {
            const seq = [523, 659, 784, 1047];
            for (let i = 0; i < seq.length; i++) {
                const o2 = audioCtx.createOscillator();
                const g2 = audioCtx.createGain();
                o2.connect(g2); g2.connect(audioCtx.destination);
                o2.type = 'triangle';
                o2.frequency.setValueAtTime(seq[i], now + i * 0.12);
                g2.gain.setValueAtTime(0.11, now + i * 0.12);
                g2.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.3);
                o2.start(now + i * 0.12); o2.stop(now + i * 0.12 + 0.3);
            }
        } else if (kind === 'overdrive') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(220, now);
            osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
            osc.start(now); osc.stop(now + 0.25);
        } else if (kind === 'decoy') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, now);
            osc.frequency.exponentialRampToValueAtTime(440, now + 0.2);
            gain.gain.setValueAtTime(0.09, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            osc.start(now); osc.stop(now + 0.22);
        } else if (kind === 'mine') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(330, now);
            osc.frequency.exponentialRampToValueAtTime(60, now + 0.35);
            gain.gain.setValueAtTime(0.14, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
            osc.start(now); osc.stop(now + 0.38);
        } else if (kind === 'boss') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(110, now);
            osc.frequency.linearRampToValueAtTime(220, now + 0.3);
            gain.gain.setValueAtTime(0.13, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
            osc.start(now); osc.stop(now + 0.4);
        } else if (kind === 'select') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(740, now);
            gain.gain.setValueAtTime(0.07, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
            osc.start(now); osc.stop(now + 0.1);
        }
    } catch (_) {}
}

function readBest() {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return 0;
        const parsed = JSON.parse(raw);
        return Number.isFinite(parsed?.score) ? parsed.score : (Number(raw) || 0);
    } catch (_) { return 0; }
}
function saveBest(newScore, newWave) {
    if (newScore > bestScore) bestScore = newScore;
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ score: bestScore, wave: newWave }));
    } catch (_) {}
    if (bestSpan) bestSpan.textContent = String(bestScore);
}

function readHomeSector() {
    try {
        const raw = localStorage.getItem(HOME_KEY);
        if (raw && SECTOR_MODS[raw]) return raw;
        const ext = window.__madiHomeSector;
        if (typeof ext === 'string' && SECTOR_MODS[ext]) return ext;
    } catch (_) {}
    return null;
}
function setHomeSector(slug) {
    if (!SECTOR_MODS[slug]) return;
    homeSectorSlug = slug;
    try {
        localStorage.setItem(HOME_KEY, slug);
        window.__madiHomeSector = slug;
    } catch (_) {}
    playSfx('select');
}
function homeMod() {
    return (homeSectorSlug && SECTOR_MODS[homeSectorSlug]) || null;
}

function resolveWarpHref(slug) {
    try {
        if (location.protocol === 'http:' || location.protocol === 'https:') {
            return new URL('../../ggg/play/' + encodeURIComponent(slug), location.href).href;
        }
    } catch (_) {}
    return '../' + encodeURIComponent(slug) + '/index.html';
}

function openWarpTarget(slug) {
    const fallback = '../' + encodeURIComponent(slug) + '/index.html';
    try {
        if (window.top && window.top !== window && (location.protocol === 'http:' || location.protocol === 'https:')) {
            window.top.location.assign(resolveWarpHref(slug));
            return;
        }
    } catch (_) {}
    window.location.assign(fallback);
}

init();

(function () {
  'use strict';
  try {
    function fwRefit() {
      try { if (typeof onWindowResize === 'function') onWindowResize(); } catch (e) {}
      try {
        var fs = !!(document.fullscreenElement || document.webkitFullscreenElement);
        if (document.body) document.body.classList.toggle('is-fullscreen', fs);
        var f = document.querySelector('.TEMPLATE-4weird-game-frame');
        if (f) f.classList.toggle('is-fullscreen', fs);
      } catch (e) {}
    }
    document.addEventListener('fullscreenchange', fwRefit);
    document.addEventListener('webkitfullscreenchange', fwRefit);
    window.addEventListener('fourweird-fullscreen', fwRefit);
  } catch (e) {}
})();

function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05040d);
    scene.fog = new THREE.FogExp2(0x05040d, 0.025);

    camera = new THREE.PerspectiveCamera(56, 800 / 600, 0.1, 140);
    camera.position.set(0, 1.4, 13.5);
    camera.lookAt(0, 0.2, 0);

    const canvas = document.getElementById('TEMPLATE-4weird-gameCanvas');
    const isMobile = window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 640;
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !isMobile });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.2 : 2));
    clock = new THREE.Clock();
    tmpVecA = new THREE.Vector3();
    tmpVecB = new THREE.Vector3();

    const ambientLight = new THREE.AmbientLight(0xdbeafe, 0.55);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xa78bfa, 1.15);
    dirLight.position.set(6, 10, 8);
    scene.add(dirLight);
    const coreLight = new THREE.PointLight(0x38bdf8, 1.5, 25);
    coreLight.position.set(0, 0, 2);
    scene.add(coreLight);

    glitchGeo = new THREE.OctahedronGeometry(0.42, 0);
    miteGeo = new THREE.OctahedronGeometry(0.26, 0);
    shieldGeo = new THREE.OctahedronGeometry(0.56, 0);
    splitterGeo = new THREE.OctahedronGeometry(0.5, 0);
    bossGeo = new THREE.IcosahedronGeometry(1.0, 0);
    packetGeo = new THREE.TorusGeometry(0.3, 0.1, 8, 16);
    sparkGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    mineGeo = new THREE.SphereGeometry(0.22, 10, 10);
    decoyGeo = new THREE.OctahedronGeometry(0.34, 0);
    droneMat = new THREE.MeshPhongMaterial({ color: 0xef4444, emissive: 0x7f1d1d, shininess: 90 });
    weaverMat = new THREE.MeshPhongMaterial({ color: 0xfb923c, emissive: 0x7c2d12, shininess: 90 });
    diverMat = new THREE.MeshPhongMaterial({ color: 0xf472b6, emissive: 0x831843, shininess: 100 });
    shieldMat = new THREE.MeshPhongMaterial({ color: 0x22d3ee, emissive: 0x0e7490, shininess: 120 });
    splitterMat = new THREE.MeshPhongMaterial({ color: 0xa3e635, emissive: 0x365314, shininess: 90 });
    miteMat = new THREE.MeshPhongMaterial({ color: 0xfca5a5, emissive: 0x7f1d1d, shininess: 80 });
    bossMat = new THREE.MeshPhongMaterial({ color: 0xc084fc, emissive: 0x581c87, shininess: 110 });
    packetMats = {
        data: new THREE.MeshPhongMaterial({ color: 0xfacc15, emissive: 0x713f12, shininess: 120 }),
        surge: new THREE.MeshPhongMaterial({ color: 0x22d3ee, emissive: 0x0c4a6e, shininess: 130 }),
        repair: new THREE.MeshPhongMaterial({ color: 0x4ade80, emissive: 0x14532d, shininess: 120 })
    };
    mineMat = new THREE.MeshPhongMaterial({ color: 0xf97316, emissive: 0x7c2d12, shininess: 110 });
    decoyMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.85 });

    buildStarfield();
    buildCore();
    setupRegions();
    buildProbe();
    initPools();
    installRegionLinks();
    installSessionControls();
    installAbilityBar();

    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('click', onCanvasClick);
    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd, { passive: true });

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    startBtn.addEventListener('click', function () { initAudio(); exploreMode = false; resetRun(); });
    exploreBtn.addEventListener('click', function () {
        initAudio();
        exploreMode = true;
        gameActive = false;
        startScreen.classList.add('hidden');
        tooltip.textContent = 'Explore Mode: Click any sector island or use the warp hub to travel!';
    });
    resumeBtn.addEventListener('click', resumeGame);
    restartBtn.addEventListener('click', function () { exploreMode = false; resetRun(); });
    playAgainBtn.addEventListener('click', function () { exploreMode = false; resetRun(); });

    window.addEventListener('resize', onWindowResize);
    onWindowResize();
    updateHUD();
    refreshStartTip();
    const loadStatus = document.getElementById('madiu-load-status');
    if (loadStatus) loadStatus.classList.add('is-done');
    animate();

    // Headless/test harness autostart: ?autostart=1 begins a run immediately.
    try {
        if (new URLSearchParams(location.search).get('autostart') === '1') {
            exploreMode = false;
            resetRun();
        }
    } catch (_) {}
}

function refreshStartTip() {
    if (gameActive || !tooltip) return;
    const mod = homeMod();
    const touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    tooltip.textContent = touch
        ? (mod
            ? '★ Home: ' + sectorName(homeSectorSlug) + ' · Tap a sector to preview or warp. Tap Home to change your bonus.'
            : 'Tap a sector to preview or warp. Choose ★ Home to set your run bonus, then tap Start.')
        : (mod
            ? 'Home sector: ' + sectorName(homeSectorSlug) + ' (' + mod.label + '). Click a sector to inspect, double-click to warp, or press Start!'
            : 'Click a sector to inspect it (click again to warp). Keys 1-6 set a home-sector bonus. Press Start!');
}

function sectorName(slug) {
    const r = regions.find(function (x) { return x.slug === slug; });
    return r ? r.name : slug;
}

function buildStarfield() {
    const count = 420;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 44;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 32;
        positions[i * 3 + 2] = -6 - Math.random() * 28;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color: 0xc4b5fd, size: 0.14, transparent: true, opacity: 0.78 });
    starPoints = new THREE.Points(geo, mat);
    scene.add(starPoints);
}

function buildCore() {
    coreGlobe = new THREE.Mesh(
        new THREE.SphereGeometry(1.55, 24, 24),
        new THREE.MeshStandardMaterial({ color: 0x312e81, emissive: 0x1e1b4b, wireframe: true })
    );
    scene.add(coreGlobe);

    coreInner = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 20, 20),
        new THREE.MeshPhongMaterial({ color: 0x38bdf8, emissive: 0x0e7490, shininess: 110 })
    );
    scene.add(coreInner);

    coreRingA = new THREE.Mesh(
        new THREE.TorusGeometry(2.35, 0.035, 8, 64),
        new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.45 })
    );
    coreRingA.rotation.x = Math.PI / 2.6;
    scene.add(coreRingA);

    coreRingB = new THREE.Mesh(
        new THREE.TorusGeometry(4.75, 0.03, 8, 80),
        new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.28 })
    );
    coreRingB.rotation.x = Math.PI / 2.2;
    scene.add(coreRingB);
}

function buildProbe() {
    probeGroup = new THREE.Group();
    const hull = new THREE.Mesh(
        new THREE.ConeGeometry(0.28, 0.85, 6),
        new THREE.MeshPhongMaterial({ color: 0x22d3ee, emissive: 0x083344, shininess: 120 })
    );
    hull.rotation.x = Math.PI / 2;
    probeGroup.add(hull);
    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.36, 0.05, 6, 18),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    probeGroup.add(ring);
    scene.add(probeGroup);
}

function setupRegions() {
    const regionGeo = new THREE.CylinderGeometry(0.68, 0.84, 0.36, 6);
    const haloGeo = new THREE.RingGeometry(0.75, 0.92, 24);
    const data = [
        { slug: 'the-revenue-jungle', color: 0x10b981, name: 'Revenue Jungle' },
        { slug: 'temple-of-lost-revenue', color: 0xf59e0b, name: 'Temple of Automation' },
        { slug: 'the-pipeline-mountain', color: 0x38bdf8, name: 'Pipeline Peaks' },
        { slug: 'the-speed-portal', color: 0x06b6d4, name: 'Speed Portal' },
        { slug: 'the-revenue-dragon', color: 0xef4444, name: 'Revenue Dragon' },
        { slug: 'treasure-hunters', color: 0xfacc15, name: 'Treasure Hunters' }
    ];
    const radius = 4.65;
    data.forEach(function (d, idx) {
        const angle = (idx / data.length) * Math.PI * 2 + Math.PI / 6;
        const bx = Math.cos(angle) * radius;
        const by = Math.sin(angle) * 2.95 + 0.45;
        const mat = new THREE.MeshPhongMaterial({ color: d.color, emissive: 0x111827, shininess: 90 });
        const island = new THREE.Mesh(regionGeo, mat);
        island.position.set(bx, by, 0);
        island.rotation.x = 0.32;
        scene.add(island);

        const halo = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({ color: d.color, side: THREE.DoubleSide, transparent: true, opacity: 0.45 }));
        halo.position.set(bx, by - 0.16, 0);
        halo.rotation.x = Math.PI / 2 - 0.32;
        scene.add(halo);

        regions.push({ mesh: island, halo: halo, name: d.name, slug: d.slug, baseY: by, defaultColor: d.color });
    });
}

function initPools() {
    for (let i = 0; i < PARTICLE_POOL; i++) {
        const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 }));
        m.visible = false;
        scene.add(m);
        particlePool.push({ mesh: m, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.45, active: false });
    }
    for (let j = 0; j < BEAM_POOL; j++) {
        const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
        const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 }));
        line.visible = false;
        line.frustumCulled = false;
        scene.add(line);
        beamPool.push({ line: line, life: 0, active: false });
    }
    for (let k = 0; k < MINE_POOL; k++) {
        const m = new THREE.Mesh(mineGeo, mineMat);
        m.visible = false;
        scene.add(m);
        minePool.push({ mesh: m, active: false, x: 0, y: 0, arm: 0, fuse: 0 });
    }
}

function clearDynamicEntities() {
    for (const e of enemies) scene.remove(e.mesh);
    for (const p of packets) scene.remove(p.mesh);
    for (const d of decoys) scene.remove(d.mesh);
    for (const slot of particlePool) { slot.active = false; slot.mesh.visible = false; }
    for (const b of beamPool) { b.active = false; b.line.visible = false; }
    for (const s of minePool) { s.active = false; s.mesh.visible = false; }
    enemies = []; packets = []; beams = []; particles = []; mines = []; decoys = [];
    bossOnField = null;
}

function resetRun() {
    clearDynamicEntities();
    score = 0;
    wave = 1;
    integrityMax = 100;
    integrity = integrityMax;
    combo = 1;
    comboTimer = 0;
    comboWindow = 3.2;
    waveProgress = 0;
    packetsThisWave = 0;
    quotaPaidWave = 0;
    spawnTimer = 0.4;
    packetTimer = 2.0;
    empCooldown = 0;
    empRadius = 3.4;
    overdriveTimer = 0;
    overdriveCooldown = 0;
    decoyCooldown = 0;
    mineCooldown = 0;
    mineAmmo = 3;
    bossOnField = null;
    bossSpawnTimer = 0;
    lastKillAt = 0;
    killScoreMult = 1;
    packetScoreMult = 1;
    repairBonus = 0;
    probeSpeedMult = 1;
    foeSpeedMult = 1;
    isVictory = false;
    try {
        const ext = window.__madiHomeSector;
        if (typeof ext === 'string' && SECTOR_MODS[ext]) homeSectorSlug = ext;
    } catch (_) {}
    const mod = homeMod();
    if (mod) {
        if (mod.bonus === 'packetScore') packetScoreMult = mod.mult;
        else if (mod.bonus === 'comboWindow') comboWindow = 3.2 + mod.add;
        else if (mod.bonus === 'empRadius') empRadius = 3.4 + mod.add;
        else if (mod.bonus === 'probeSpeed') probeSpeedMult = mod.mult;
        else if (mod.bonus === 'killScore') { killScoreMult = mod.mult; foeSpeedMult = 1.1; }
        else if (mod.bonus === 'repair') repairBonus = mod.add;
    }
    buildWaveQueue();
    shakeTime = 0;
    probeAngle = 0;
    probeRadius = 3.2;
    steerX = 0;
    steerY = 0;
    startScreen.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    gameActive = true;
    clock.getDelta();
    updateHUD();
    const touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    tooltip.textContent = touch
        ? 'Tap drones and data · drag the left stick to steer · tap EMP to pulse.'
        : (mod
            ? 'Wave 1 — Home bonus: ' + mod.label + '. Click drones, steer (WASD), Space = EMP, Q/F/C = abilities!'
            : 'Wave 1: Click drones or steer probe (WASD + Space EMP, Q/F/C abilities)!');
}

// ---- Wave structure & difficulty ramp ----
var ENEMY_SCORE = { drone: 100, weaver: 140, diver: 160, shield: 300, splitter: 200, mite: 50, boss: 1500 };
var ENEMY_BREACH = { drone: 12, weaver: 10, diver: 10, shield: 20, splitter: 12, mite: 6, boss: 30 };

function buildWaveQueue() {
    spawnQueue = [];
    const isBoss = (wave % 5 === 0);
    let count = 6 + wave * 2;
    if (wave >= 4) count += 2;
    if (wave >= 7) count += 3;
    for (let i = 0; i < count; i++) {
        const r = Math.random();
        let kind = 'drone';
        if (wave >= 6 && r < 0.14) kind = 'splitter';
        else if (wave >= 4 && r < 0.30) kind = 'shield';
        else if (wave >= 3 && r < 0.48) kind = 'diver';
        else if (wave >= 2 && r < 0.66) kind = 'weaver';
        spawnQueue.push(kind);
    }
    // Shuffle so elites mix through the wave.
    for (let i = spawnQueue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = spawnQueue[i]; spawnQueue[i] = spawnQueue[j]; spawnQueue[j] = t;
    }
    if (isBoss) {
        spawnQueue.push('boss');
        for (let k = 0; k < Math.min(4, 1 + Math.floor(wave / 3)); k++) spawnQueue.splice(Math.floor(spawnQueue.length / 2), 0, 'drone');
    }
    waveTarget = spawnQueue.length;
    waveProgress = 0;
    packetsThisWave = 0;
    quotaNeed = 2;
}

function advanceWave() {
    if (wave >= FINAL_WAVE) { winGame(); return; }
    wave++;
    waveProgress = 0;
    buildWaveQueue();
    integrity = Math.min(integrityMax, integrity + 15);
    mineAmmo = Math.min(5, mineAmmo + 1);
    playSfx('wave');
    tooltip.textContent = bossWave(wave)
        ? 'Wave ' + wave + ' — ⚠ SECTOR BOSS inbound! (+15% integrity, +1 mine)'
        : 'Wave ' + wave + ' Incoming! (+15% integrity, +1 mine)';
    updateHUD();
}

function bossWave(w) { return w % 5 === 0; }

function pauseGame() {
    if (!gameActive) return;
    gameActive = false;
    pauseScreen.classList.remove('hidden');
}

function resumeGame() {
    if (pauseScreen.classList.contains('hidden')) return;
    clock.getDelta();
    pauseScreen.classList.add('hidden');
    gameActive = true;
}

function endGame() {
    gameActive = false;
    isVictory = false;
    saveBest(score, wave);
    finalScoreSpan.textContent = String(score);
    finalWaveSpan.textContent = String(wave);
    endTitle.textContent = 'Universe Compromised';
    endDesc.textContent = 'Defended through Wave ' + wave + '. Score: ' + score + ' (Best: ' + bestScore + ').';
    gameOverScreen.classList.remove('hidden');
    playSfx('over');
}

function winGame() {
    gameActive = false;
    isVictory = true;
    score += 2000 + Math.round(integrity) * 10;
    saveBest(score, wave);
    finalScoreSpan.textContent = String(score);
    finalWaveSpan.textContent = String(wave);
    endTitle.textContent = 'Universe Secured — Victory!';
    endDesc.textContent = 'All ' + FINAL_WAVE + ' waves cleared! Final score: ' + score + ' (Best: ' + bestScore + ').';
    gameOverScreen.classList.remove('hidden');
    playSfx('win');
}

function updateHUD() {
    waveSpan.textContent = bossWave(wave) ? (wave + ' BOSS') : String(wave);
    scoreSpan.textContent = combo > 1 ? score + ' (x' + combo + ')' : String(score);
    integritySpan.textContent = Math.max(0, Math.round(integrity)) + '%';
    bestSpan.textContent = String(bestScore);
    updateAbilityBar();
}

function scoreMult() { return overdriveTimer > 0 ? 2 : 1; }

// ---- Enemy roster ----
function kindGeo(kind) {
    if (kind === 'mite') return miteGeo;
    if (kind === 'shield') return shieldGeo;
    if (kind === 'splitter') return splitterGeo;
    if (kind === 'boss') return bossGeo;
    return glitchGeo;
}
function kindMat(kind) {
    if (kind === 'weaver') return weaverMat;
    if (kind === 'diver') return diverMat;
    if (kind === 'shield') return shieldMat;
    if (kind === 'splitter') return splitterMat;
    if (kind === 'mite') return miteMat;
    if (kind === 'boss') return bossMat;
    return droneMat;
}
function kindHp(kind) {
    if (kind === 'shield') return 2;
    if (kind === 'splitter') return 2;
    if (kind === 'boss') return 10 + wave * 2;
    return 1;
}

function spawnEnemy(kind) {
    const angle = Math.random() * Math.PI * 2;
    const startDist = kind === 'boss' ? 8.6 : 7.8;
    const mesh = new THREE.Mesh(kindGeo(kind), kindMat(kind));
    mesh.position.set(Math.cos(angle) * startDist, Math.sin(angle) * 4.9 + 0.35, (Math.random() - 0.5) * 0.6);
    if (kind === 'mite') mesh.scale.setScalar(1);
    scene.add(mesh);
    const targetRegion = regions[Math.floor(Math.random() * regions.length)];
    const baseSpeed = (kind === 'boss' ? 0.55 : kind === 'mite' ? 1.7 : kind === 'shield' ? 0.8 : 1.05)
        + wave * (kind === 'boss' ? 0.03 : 0.14) + Math.random() * 0.3;
    const e = {
        mesh: mesh, kind: kind, hp: kindHp(kind), maxHp: kindHp(kind),
        elite: (kind === 'shield' || kind === 'boss'),
        shield: (kind === 'shield' ? 1 : 0),
        speed: baseSpeed * foeSpeedMult,
        target: targetRegion, age: Math.random() * 10, phase: Math.random() * Math.PI * 2,
        diveT: 0, spawnT: 0
    };
    enemies.push(e);
    if (kind === 'boss') {
        bossOnField = e;
        bossSpawnTimer = 3.0;
        playSfx('boss');
        tooltip.textContent = '⚠ SECTOR BOSS on the field! Shielded elites pay 300 x combo.';
    }
    return e;
}

function spawnGlitch() {
    const kind = spawnQueue.length ? spawnQueue.shift() : pickTrickleKind();
    return spawnEnemy(kind);
}

function pickTrickleKind() {
    const r = Math.random();
    if (wave >= 6 && r < 0.12) return 'splitter';
    if (wave >= 4 && r < 0.26) return 'shield';
    if (wave >= 3 && r < 0.42) return 'diver';
    if (wave >= 2 && r < 0.60) return 'weaver';
    return 'drone';
}

function spawnPacket(forcedKind) {
    const kinds = ['data', 'data', 'data', 'surge', 'repair'];
    const kind = forcedKind || kinds[Math.floor(Math.random() * kinds.length)];
    const mesh = new THREE.Mesh(packetGeo, packetMats[kind] || packetMats.data);
    const angle = Math.random() * Math.PI * 2;
    mesh.position.set(Math.cos(angle) * 4.2, Math.sin(angle) * 2.6 + 0.4, 0);
    scene.add(mesh);
    packets.push({ mesh: mesh, kind: kind, life: 9.0 });
}

function spawnBurst(pos, color, count) {
    if (prefersReducedMotion()) count = Math.min(count, 3);
    let made = 0;
    for (const slot of particlePool) {
        if (made >= count) break;
        if (slot.active) continue;
        slot.active = true;
        slot.mesh.visible = true;
        slot.mesh.material.color.setHex(color);
        slot.mesh.position.copy(pos);
        slot.mesh.scale.setScalar(0.7 + Math.random() * 0.8);
        slot.vx = (Math.random() - 0.5) * 6;
        slot.vy = (Math.random() - 0.5) * 6;
        slot.vz = (Math.random() - 0.5) * 3;
        slot.life = 0.45;
        slot.maxLife = 0.45;
        particles.push(slot);
        made++;
    }
}

function spawnBeam(fromPos, toPos, color) {
    for (const b of beamPool) {
        if (b.active) continue;
        b.active = true;
        b.line.visible = true;
        b.line.material.color.setHex(color);
        b.line.material.opacity = 1;
        const attr = b.line.geometry.getAttribute('position');
        attr.setXYZ(0, fromPos.x, fromPos.y, fromPos.z);
        attr.setXYZ(1, toPos.x, toPos.y, toPos.z);
        attr.needsUpdate = true;
        b.life = 0.18;
        beams.push(b);
        return;
    }
}

function damageGlitch(idx, originPos) {
    const e = enemies[idx];
    if (!e) return;
    if (e.shield > 0) {
        e.shield -= 1;
        e.mesh.scale.setScalar(1.25);
        spawnBeam(originPos || probeGroup.position, e.mesh.position, 0x22d3ee);
        spawnBurst(e.mesh.position, 0x22d3ee, 4);
        playSfx('zap');
        return;
    }
    e.hp -= 1;
    spawnBeam(originPos || probeGroup.position, e.mesh.position, e.elite ? 0xc084fc : 0x38bdf8);
    if (e.hp > 0) {
        e.mesh.scale.setScalar(1.2);
        playSfx('zap');
        spawnBurst(e.mesh.position, 0xc084fc, 4);
        return;
    }
    const pts = Math.round((ENEMY_SCORE[e.kind] || 100) * killScoreMult * scoreMult()) * combo;
    score += pts;
    combo = Math.min(8, combo + 1);
    comboTimer = comboWindow;
    lastKillAt = performance.now() * 0.001;
    waveProgress += (e.kind === 'boss' ? 4 : 1);
    spawnBurst(e.mesh.position, e.kind === 'boss' ? 0xc084fc : e.kind === 'shield' ? 0x22d3ee : 0xf97316, e.kind === 'boss' ? 22 : 8);
    if (e.kind === 'splitter') {
        for (let m = 0; m < 2; m++) {
            const mite = spawnEnemy('mite');
            mite.mesh.position.copy(e.mesh.position);
            mite.mesh.position.x += (Math.random() - 0.5) * 0.8;
            mite.mesh.position.y += (Math.random() - 0.5) * 0.8;
        }
        tooltip.textContent = 'Splitter burst! Mites incoming — zap them fast!';
    }
    if (e.kind === 'boss') {
        bossOnField = null;
        score += 500;
        integrity = Math.min(integrityMax, integrity + 10);
        tooltip.textContent = 'BOSS DOWN! +500 bounty, +10% integrity!';
    }
    scene.remove(e.mesh);
    enemies.splice(idx, 1);
    playSfx('zap');
    if (waveProgress >= waveTarget && !enemies.some(function (x) { return x.kind === 'boss'; })) {
        advanceWave();
    } else {
        saveBest(score, wave);
        updateHUD();
    }
}

function collectPacket(idx) {
    const p = packets[idx];
    if (!p) return;
    const mult = scoreMult();
    if (p.kind === 'surge') {
        score += Math.round(120 * packetScoreMult * mult) * combo;
        empCooldown = Math.max(0, empCooldown - 1.5);
        overdriveCooldown = Math.max(0, overdriveCooldown - 3);
        decoyCooldown = Math.max(0, decoyCooldown - 3);
        mineCooldown = Math.max(0, mineCooldown - 2);
        tooltip.textContent = 'Surge cell! Cooldowns cut + score burst.';
        playSfx('surge');
    } else if (p.kind === 'repair') {
        score += Math.round(100 * packetScoreMult * mult) * combo;
        integrity = Math.min(integrityMax, integrity + 15 + repairBonus);
        tooltip.textContent = 'Repair cache! +' + (15 + repairBonus) + '% integrity.';
        playSfx('packet');
    } else {
        score += Math.round(180 * packetScoreMult * mult) * combo;
        integrity = Math.min(integrityMax, integrity + 10 + repairBonus);
        playSfx('packet');
    }
    combo = Math.min(8, combo + 1);
    comboTimer = comboWindow;
    lastKillAt = performance.now() * 0.001;
    packetsThisWave++;
    if (packetsThisWave >= quotaNeed && quotaPaidWave !== wave) {
        quotaPaidWave = wave;
        score += 300;
        tooltip.textContent = 'Data quota met! +300 bonus. Keep the combo alive!';
        playSfx('surge');
    }
    spawnBurst(p.mesh.position, p.kind === 'surge' ? 0x22d3ee : p.kind === 'repair' ? 0x4ade80 : 0xfacc15, 8);
    scene.remove(p.mesh);
    packets.splice(idx, 1);
    saveBest(score, wave);
    updateHUD();
}

// ---- Player abilities: EMP + overdrive + decoy + mines ----
function empRadiusNow() { return empRadius + (overdriveTimer > 0 ? 0.6 : 0); }

function fireEmpPulse() {
    if (!gameActive || empCooldown > 0) return;
    empCooldown = overdriveTimer > 0 ? 1.3 : 2.6;
    playSfx('emp');
    spawnBurst(probeGroup.position, 0x22d3ee, 14);
    let hits = 0;
    for (let i = enemies.length - 1; i >= 0; i--) {
        if (enemies[i].mesh.position.distanceTo(probeGroup.position) < empRadiusNow()) {
            damageGlitch(i, probeGroup.position);
            hits++;
        }
    }
    if (!hits) tooltip.textContent = 'EMP discharged! Steer closer to drones to chain hits.';
}

function fireOverdrive() {
    if (!gameActive || overdriveCooldown > 0 || overdriveTimer > 0) return;
    overdriveTimer = 6;
    overdriveCooldown = 18;
    playSfx('overdrive');
    spawnBurst(probeGroup.position, 0xfacc15, 12);
    tooltip.textContent = 'OVERDRIVE! Double score, wider EMP, faster probe for 6s!';
    updateHUD();
}

function deployDecoy() {
    if (!gameActive || decoyCooldown > 0) return;
    if (decoys.length >= 2) return;
    decoyCooldown = 12;
    const mesh = new THREE.Mesh(decoyGeo, decoyMat);
    mesh.position.copy(probeGroup.position);
    scene.add(mesh);
    decoys.push({ mesh: mesh, life: 7 });
    playSfx('decoy');
    spawnBurst(probeGroup.position, 0x67e8f9, 8);
    tooltip.textContent = 'Decoy probe deployed! Enemies veer toward it for 7s.';
    updateHUD();
}

function dropMine() {
    if (!gameActive || mineCooldown > 0 || mineAmmo <= 0) {
        if (gameActive && mineAmmo <= 0) tooltip.textContent = 'No mines left! Clear a wave to restock.';
        return;
    }
    let slot = null;
    for (const s of minePool) { if (!s.active) { slot = s; break; } }
    if (!slot) return;
    mineCooldown = 4;
    mineAmmo--;
    slot.active = true;
    slot.mesh.visible = true;
    slot.mesh.position.copy(probeGroup.position);
    slot.arm = 0.5;
    slot.fuse = 12;
    mines.push(slot);
    playSfx('decoy');
    tooltip.textContent = 'Mine layered! Lure drones into it. (' + mineAmmo + ' left)';
    updateHUD();
}

function detonateMine(slot) {
    slot.active = false;
    slot.mesh.visible = false;
    const mi = mines.indexOf(slot);
    if (mi >= 0) mines.splice(mi, 1);
    playSfx('mine');
    spawnBurst(slot.mesh.position, 0xf97316, 16);
    spawnBeam(probeGroup.position, slot.mesh.position, 0xf97316);
    if (!prefersReducedMotion()) shakeTime = Math.max(shakeTime, 0.15);
    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (e.mesh.position.distanceTo(slot.mesh.position) < 2.3) {
            if (e.shield > 0) e.shield = 0;
            e.hp -= 2;
            if (e.hp <= 0) damageGlitch(i, slot.mesh.position);
            else { e.mesh.scale.setScalar(1.25); spawnBurst(e.mesh.position, 0xf97316, 4); }
        }
    }
    updateHUD();
}

function getRayHits(event, objects) {
    const canvas = renderer.domElement;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return [];
    const mouse = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);
    return raycaster.intersectObjects(objects);
}

function inspectText(reg) {
    const mod = SECTOR_MODS[reg.slug];
    let s = (gameActive ? 'Warp locked in combat — ' : '') + reg.name;
    if (mod) s += ' · ' + mod.label;
    if (homeSectorSlug === reg.slug) s += ' · ★ HOME';
    return s;
}

function onMouseMove(event) {
    const meshes = regions.map(function (r) { return r.mesh; });
    const hits = getRayHits(event, meshes);
    const hitObj = hits.length ? hits[0].object : null;
    regions.forEach(function (r) {
        const over = r.mesh === hitObj;
        r.mesh.material.color.setHex(over ? 0xffffff : r.defaultColor);
        r.mesh.scale.setScalar(over ? 1.18 : 1.0);
        if (over && !gameActive) tooltip.textContent = inspectText(r) + ' — click to inspect, again to warp';
    });
}

let lastInspectedSlug = null;
function onCanvasClick(event) {
    initAudio();
    if (gameActive) {
        const eMeshes = enemies.map(function (e) { return e.mesh; });
        const eHits = getRayHits(event, eMeshes);
        if (eHits.length) {
            const idx = enemies.findIndex(function (e) { return e.mesh === eHits[0].object; });
            if (idx >= 0) { damageGlitch(idx, coreGlobe.position); return; }
        }
        const pMeshes = packets.map(function (p) { return p.mesh; });
        const pHits = getRayHits(event, pMeshes);
        if (pHits.length) {
            const idx = packets.findIndex(function (p) { return p.mesh === pHits[0].object; });
            if (idx >= 0) { collectPacket(idx); return; }
        }
    }
    const rHits = getRayHits(event, regions.map(function (r) { return r.mesh; }));
    if (rHits.length) {
        const reg = regions.find(function (r) { return r.mesh === rHits[0].object; });
        if (!reg) return;
        if (gameActive || exploreMode) { openWarpTarget(reg.slug); return; }
        // Idle on start screen: first click inspects + sets home bonus, second warps.
        if (lastInspectedSlug === reg.slug) {
            lastInspectedSlug = null;
            openWarpTarget(reg.slug);
        } else {
            lastInspectedSlug = reg.slug;
            setHomeSector(reg.slug);
            tooltip.textContent = inspectText(reg) + ' — home bonus set! Click again to warp, or press Start.';
            updateHUD();
        }
    }
}

// Touch: tap = zap, drag = steer the probe.
let touchSteerId = null;
let touchLastX = 0;
let touchLastY = 0;
let touchMoved = false;
function onTouchStart(e) {
    e.preventDefault();
    initAudio();
    const t = e.changedTouches[0];
    if (!t) return;
    touchSteerId = t.identifier;
    touchLastX = t.clientX;
    touchLastY = t.clientY;
    touchMoved = false;
}
function onTouchMove(e) {
    e.preventDefault();
    for (const t of e.changedTouches) {
        if (t.identifier !== touchSteerId) continue;
        const dx = t.clientX - touchLastX;
        const dy = t.clientY - touchLastY;
        if (Math.abs(dx) + Math.abs(dy) > 6) touchMoved = true;
        steerX = Math.max(-1, Math.min(1, dx / 24));
        steerY = Math.max(-1, Math.min(1, -dy / 24));
        touchLastX = t.clientX;
        touchLastY = t.clientY;
    }
}
function onTouchEnd(e) {
    for (const t of e.changedTouches) {
        if (t.identifier !== touchSteerId) continue;
        touchSteerId = null;
        steerX = 0; steerY = 0;
        if (!touchMoved) onCanvasClick({ clientX: t.clientX, clientY: t.clientY });
    }
}

function onKeyDown(e) {
    if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') steerX = -1;
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') steerX = 1;
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') steerY = 1;
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') steerY = -1;
    else if (e.code === 'Space') { e.preventDefault(); fireEmpPulse(); }
    else if (e.code === 'KeyQ') fireOverdrive();
    else if (e.code === 'KeyF') deployDecoy();
    else if (e.code === 'KeyC' || e.code === 'KeyR') dropMine();
    else if (e.code === 'Enter') {
        if (!startScreen.classList.contains('hidden')) { initAudio(); exploreMode = false; resetRun(); }
        else if (!gameOverScreen.classList.contains('hidden')) { exploreMode = false; resetRun(); }
    } else if (e.code === 'KeyM') {
        isMuted = !isMuted;
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (gameActive) pauseGame();
        else if (!pauseScreen.classList.contains('hidden')) resumeGame();
    } else if (e.code && e.code.indexOf('Digit') === 0) {
        const n = Number(e.code.slice(5));
        if (n >= 1 && n <= regions.length && !gameActive) {
            setHomeSector(regions[n - 1].slug);
            tooltip.textContent = inspectText(regions[n - 1]) + ' — home bonus set! Press Start.';
            updateHUD();
        }
    }
}

function onKeyUp(e) {
    if ((e.code === 'ArrowLeft' || e.code === 'KeyA') && steerX === -1) steerX = 0;
    if ((e.code === 'ArrowRight' || e.code === 'KeyD') && steerX === 1) steerX = 0;
    if ((e.code === 'ArrowUp' || e.code === 'KeyW') && steerY === 1) steerY = 0;
    if ((e.code === 'ArrowDown' || e.code === 'KeyS') && steerY === -1) steerY = 0;
}

function onWindowResize() {
    const canvas = document.getElementById('TEMPLATE-4weird-gameCanvas');
    const w = canvas.clientWidth || 800;
    const h = canvas.clientHeight || 600;
    const ratio = renderer.getPixelRatio();
    if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio)) {
        renderer.setSize(w, h, false);
    }
    const aspect = w / h;
    if (camera.aspect !== aspect) {
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
    }
}

function breachCore(e) {
    const dmg = ENEMY_BREACH[e.kind] || 12;
    integrity -= dmg;
    combo = 1;
    comboTimer = 0;
    if (!prefersReducedMotion()) shakeTime = 0.25;
    spawnBurst(e.mesh.position, 0xef4444, 10);
    scene.remove(e.mesh);
    playSfx('hit');
    updateHUD();
    if (integrity <= 0) { endGame(); return true; }
    return false;
}

function updateEnemy(e, dt, t) {
    e.age += dt;
    e.mesh.rotation.x += dt * 2.1;
    e.mesh.rotation.y += dt * 2.6;
    if (e.mesh.scale.x > 1.01) {
        const s = Math.max(1, e.mesh.scale.x - dt * 2.5);
        e.mesh.scale.setScalar(s);
    }
    // Lure: active decoys pull nearby enemies off their sector run.
    let dest = null;
    let lured = false;
    if (decoys.length) {
        let best = 16;
        for (const d of decoys) {
            const dd = e.mesh.position.distanceTo(d.mesh.position);
            if (dd < best) { best = dd; dest = d.mesh.position; }
        }
        if (best > 4.5) dest = null;
        else lured = true;
    }
    if (e.kind === 'boss') {
        e.spawnT += dt;
        if (e.spawnT >= 4 && enemies.length < 14) {
            e.spawnT = 0;
            const mite = spawnEnemy(Math.random() < 0.5 ? 'mite' : 'drone');
            mite.mesh.position.copy(e.mesh.position);
        }
        // Boss strafes the core ring, periodically lunging.
        e.diveT += dt;
        const orbitR = 5.2;
        const oa = t * 0.35 + e.phase;
        tmpVecA.set(Math.cos(oa) * orbitR, Math.sin(oa) * 2.2 + 0.4, 0);
        if (e.diveT > 6) {
            if (e.diveT > 7.2) e.diveT = 0;
            tmpVecA.set(0, 0.3, 0);
        }
        tmpVecB.subVectors(tmpVecA, e.mesh.position);
        const dist = tmpVecB.length();
        if (dist < 1.0) {
            const idx = enemies.indexOf(e);
            if (idx >= 0) { enemies.splice(idx, 1); scene.remove(e.mesh); }
            bossOnField = null;
            integrity -= ENEMY_BREACH.boss;
            combo = 1;
            if (!prefersReducedMotion()) shakeTime = 0.4;
            spawnBurst(e.mesh.position, 0xef4444, 16);
            playSfx('hit');
            updateHUD();
            if (integrity <= 0) endGame();
            return;
        }
        tmpVecB.normalize();
        e.mesh.position.addScaledVector(tmpVecB, e.speed * 1.6 * dt);
        return;
    }
    if (e.kind === 'diver') {
        // Divers lock onto the probe and dive.
        dest = dest || probeGroup.position;
        tmpVecB.subVectors(dest, e.mesh.position);
        const dist = tmpVecB.length();
        const sp = e.speed * (dist < 2.5 ? 2.2 : 1.0);
        if (dist < 0.7 && lured) {
            spawnBurst(e.mesh.position, 0x67e8f9, 3);
            return;
        }
        if (dist < 0.7) {
            const idx = enemies.indexOf(e);
            if (idx >= 0) { enemies.splice(idx, 1); scene.remove(e.mesh); }
            integrity -= ENEMY_BREACH.diver;
            combo = 1;
            comboTimer = 0;
            spawnBurst(e.mesh.position, 0xf472b6, 8);
            playSfx('hit');
            updateHUD();
            if (integrity <= 0) endGame();
            return;
        }
        tmpVecB.normalize();
        e.mesh.position.addScaledVector(tmpVecB, sp * dt);
        return;
    }
    dest = dest || (e.target ? e.target.mesh.position : coreGlobe.position);
    tmpVecB.subVectors(dest, e.mesh.position);
    const dist = tmpVecB.length();
    if (dist < 0.5 && lured) {
        // Reached the decoy: chew on it instead of the core.
        spawnBurst(e.mesh.position, 0x67e8f9, 3);
        return;
    }
    if (dist < 0.72 && !lured) {
        const idx = enemies.indexOf(e);
        if (idx >= 0) { enemies.splice(idx, 1); }
        if (breachCore(e)) return;
        return;
    }
    tmpVecB.normalize();
    let sp = e.speed;
    if (e.kind === 'weaver') {
        // Weavers serpentine across their approach vector.
        const px = -tmpVecB.y;
        const py = tmpVecB.x;
        const sway = Math.sin(e.age * 5 + e.phase) * 1.4;
        e.mesh.position.x += (tmpVecB.x * sp + px * sway) * dt;
        e.mesh.position.y += (tmpVecB.y * sp + py * sway) * dt;
        e.mesh.position.z += tmpVecB.z * sp * dt;
    } else {
        e.mesh.position.addScaledVector(tmpVecB, sp * dt);
    }
    if (e.mesh.position.distanceTo(probeGroup.position) < (overdriveTimer > 0 ? 0.95 : 0.75)) {
        const idx = enemies.indexOf(e);
        if (idx >= 0) damageGlitch(idx, probeGroup.position);
    }
}

function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = performance.now() * 0.001;
    const reduced = prefersReducedMotion();
    const spin = reduced ? 0.12 : 1;

    coreGlobe.rotation.y += dt * 0.35 * spin;
    coreInner.rotation.y -= dt * 0.65 * spin;
    coreRingA.rotation.z += dt * 0.4 * spin;
    coreRingB.rotation.z -= dt * 0.25 * spin;
    if (starPoints) starPoints.rotation.z += dt * 0.012 * spin;

    regions.forEach(function (r, idx) {
        r.mesh.rotation.y += dt * 0.8 * spin;
        const bob = reduced ? 0 : Math.sin(t * 1.8 + idx) * 0.14;
        r.mesh.position.y = r.baseY + bob;
        r.halo.position.y = r.baseY - 0.16 + bob;
        const isHome = homeSectorSlug === r.slug;
        r.halo.material.opacity = isHome ? 0.85 : 0.45;
        r.halo.scale.setScalar(isHome ? 1.12 : 1.0);
    });

    if (gameActive) {
        if (empCooldown > 0) empCooldown = Math.max(0, empCooldown - dt);
        if (overdriveCooldown > 0) overdriveCooldown = Math.max(0, overdriveCooldown - dt);
        if (decoyCooldown > 0) decoyCooldown = Math.max(0, decoyCooldown - dt);
        if (mineCooldown > 0) mineCooldown = Math.max(0, mineCooldown - dt);
        if (overdriveTimer > 0) {
            overdriveTimer = Math.max(0, overdriveTimer - dt);
            if (overdriveTimer === 0) updateHUD();
        }
        // Combo decay: a quiet second costs one combo step, then the bar lapses.
        if (combo > 1) {
            comboTimer -= dt;
            if (comboTimer <= 0) {
                const quiet = t - lastKillAt;
                if (quiet > 1.0 && combo > 2) {
                    combo -= 1;
                    comboTimer = Math.min(comboWindow, 1.2);
                    lastKillAt = t;
                } else {
                    combo = 1;
                    comboTimer = 0;
                }
                updateHUD();
            }
        }

        // Orbiting/steerable defense probe
        const orbitBase = 1.15 * probeSpeedMult * (overdriveTimer > 0 ? 1.3 : 1);
        probeAngle += (steerX !== 0 ? steerX * 3.1 * probeSpeedMult : orbitBase) * dt;
        probeRadius = Math.max(1.8, Math.min(5.2, probeRadius + steerY * 2.8 * dt));
        probeGroup.position.set(Math.cos(probeAngle) * probeRadius, Math.sin(probeAngle) * (probeRadius * 0.66) + 0.35, 0.35);
        probeGroup.rotation.z = probeAngle + Math.PI / 2;

        // Probe collects nearby packets automatically
        const pickupR = overdriveTimer > 0 ? 1.6 : 0.95;
        for (let i = packets.length - 1; i >= 0; i--) {
            packets[i].mesh.rotation.y += dt * 2.4 * spin;
            packets[i].life -= dt;
            if (packets[i].mesh.position.distanceTo(probeGroup.position) < pickupR) {
                collectPacket(i);
            } else if (packets[i].life <= 0) {
                scene.remove(packets[i].mesh);
                packets.splice(i, 1);
            }
        }

        // Spawn glitches & packets
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
            if (enemies.length < 6 + wave * 2) spawnGlitch();
            spawnTimer = Math.max(0.42, 1.55 - wave * 0.11);
        }
        packetTimer -= dt;
        if (packetTimer <= 0) {
            if (packets.length < 3) spawnPacket();
            packetTimer = 3.8;
        }

        // Decoys tick
        for (let i = decoys.length - 1; i >= 0; i--) {
            decoys[i].life -= dt;
            decoys[i].mesh.rotation.y += dt * 3;
            decoys[i].mesh.position.y += Math.sin(t * 4 + i) * dt * 0.3;
            if (decoys[i].life <= 0) {
                spawnBurst(decoys[i].mesh.position, 0x67e8f9, 6);
                scene.remove(decoys[i].mesh);
                decoys.splice(i, 1);
            }
        }

        // Mines tick: arm, blink, trigger on proximity, expire on fuse.
        for (let i = mines.length - 1; i >= 0; i--) {
            const s = mines[i];
            if (s.arm > 0) s.arm -= dt;
            s.fuse -= dt;
            s.mesh.scale.setScalar(1 + Math.sin(t * 10) * 0.12);
            if (s.fuse <= 0) { detonateMine(s); continue; }
            if (s.arm <= 0) {
                let trip = false;
                for (const e of enemies) {
                    if (e.mesh.position.distanceTo(s.mesh.position) < 1.2) { trip = true; break; }
                }
                if (trip) { detonateMine(s); continue; }
            }
        }

        // Move enemies toward targets (iterate copy: kills splice during EMP chains)
        const snapshot = enemies.slice();
        for (const e of snapshot) {
            if (enemies.indexOf(e) < 0) continue;
            updateEnemy(e, dt, t);
            if (!gameActive) return;
        }
    } else {
        probeAngle += dt * 0.75 * spin;
        probeGroup.position.set(Math.cos(probeAngle) * 3.1, Math.sin(probeAngle) * 2.0 + 0.35, 0.35);
        probeGroup.rotation.z = probeAngle + Math.PI / 2;
    }

    // Update pooled beams & particles (swap-remove from active lists)
    for (let i = beams.length - 1; i >= 0; i--) {
        const b = beams[i];
        b.life -= dt;
        b.line.material.opacity = Math.max(0, b.life / 0.18);
        if (b.life <= 0) {
            b.active = false;
            b.line.visible = false;
            beams[i] = beams[beams.length - 1];
            beams.pop();
        }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
        const sp = particles[i];
        sp.life -= dt;
        sp.mesh.position.x += sp.vx * dt;
        sp.mesh.position.y += sp.vy * dt;
        sp.mesh.position.z += sp.vz * dt;
        sp.mesh.material.opacity = Math.max(0, sp.life / sp.maxLife);
        if (sp.life <= 0) {
            sp.active = false;
            sp.mesh.visible = false;
            particles[i] = particles[particles.length - 1];
            particles.pop();
        }
    }

    if (shakeTime > 0 && !reduced) {
        shakeTime = Math.max(0, shakeTime - dt);
        camera.position.x = (Math.random() - 0.5) * 0.32;
        camera.position.y = 1.4 + (Math.random() - 0.5) * 0.32;
    } else {
        camera.position.x = 0;
        camera.position.y = 1.4;
    }

    renderer.render(scene, camera);
}

function installRegionLinks() {
    const nav = document.createElement('nav');
    nav.className = 'universe-dock';
    nav.setAttribute('aria-label', 'Warp to a MADI world');
    for (const region of regions) {
        const link = document.createElement('a');
        link.className = 'universe-warp-link';
        link.href = resolveWarpHref(region.slug);
        link.target = '_top';
        link.textContent = region.name;
        const color = '#' + region.defaultColor.toString(16).padStart(6, '0');
        link.style.border = '1px solid ' + color;
        link.addEventListener('click', function (ev) {
            if (location.protocol === 'file:') return;
            ev.preventDefault();
            openWarpTarget(region.slug);
        });
        nav.appendChild(link);
    }
    renderer.domElement.parentElement.appendChild(nav);
}

function fmtCd(v) { return v > 0 ? ' ' + v.toFixed(0) + 's' : ' READY'; }

function installAbilityBar() {
    const bar = document.createElement('div');
    bar.id = 'madiu-home-prompt';
    bar.setAttribute('role', 'button');
    bar.setAttribute('tabindex', '0');
    bar.setAttribute('aria-label', 'Choose a home sector bonus for your next run');
    bar.addEventListener('click', function () {
        const hub = document.getElementById('madiu-sector-hub-btn');
        if (hub) hub.click();
    });
    bar.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            bar.click();
        }
    });
    Object.assign(bar.style, {
        position: 'absolute', left: '12px', bottom: '84px', zIndex: '20',
        display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap',
        maxWidth: '70%', pointerEvents: 'none'
    });
    abilityBar = document.createElement('div');
    abilityBar.style.cssText = 'color:#fff7bf;font:700 12px system-ui;background:rgba(120,53,15,.92);border:1px solid rgba(250,204,21,.95);border-radius:8px;padding:6px 10px;pointer-events:auto;cursor:pointer';
    bar.appendChild(abilityBar);
    renderer.domElement.parentElement.appendChild(bar);
    updateAbilityBar();
}

function updateAbilityBar() {
    if (!abilityBar) return;
    const touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const mod = homeMod();
    abilityBar.textContent = mod
        ? ('★ HOME · ' + sectorName(homeSectorSlug) + ' · ' + mod.label + ' · ' + (touch ? 'Tap to change' : 'Click to change'))
        : ('★ HOME · Choose a sector bonus · ' + (touch ? 'Tap to choose' : 'Click to choose'));
}

function installSessionControls() {
    const wrap = document.createElement('div');
    Object.assign(wrap.style, {
        position: 'absolute', right: '12px', bottom: '12px', zIndex: '20',
        display: 'flex', gap: '8px', alignItems: 'center'
    });
    const muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.textContent = '🔊';
    muteBtn.title = 'Toggle sound';
    muteBtn.setAttribute('aria-label', 'Toggle sound');
    Object.assign(muteBtn.style, {
        minHeight: '40px', minWidth: '40px', padding: '7px 10px', border: '1px solid #64748b',
        borderRadius: '8px', color: '#f8fafc', background: '#0f172ae8', font: '600 14px system-ui', cursor: 'pointer'
    });
    muteBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        isMuted = !isMuted;
        muteBtn.textContent = isMuted ? '🔇' : '🔊';
    });

    const pause = document.createElement('button');
    pause.type = 'button';
    pause.textContent = 'Ⅱ';
    pause.title = 'Pause game';
    pause.setAttribute('aria-label', 'Pause game');
    Object.assign(pause.style, {
        minHeight: '40px', minWidth: '40px', padding: '7px 12px', border: '1px solid #64748b',
        borderRadius: '8px', color: '#f8fafc', background: '#0f172ae8', font: '600 13px system-ui', cursor: 'pointer'
    });
    pause.addEventListener('click', function (e) {
        e.stopPropagation();
        if (gameActive) { pauseGame(); resumeBtn.focus({ preventScroll: true }); }
    });
    wrap.appendChild(muteBtn);
    wrap.appendChild(pause);
    renderer.domElement.parentElement.appendChild(wrap);

    function refresh() { pause.style.display = gameActive ? 'inline-block' : 'none'; }
    const observer = new MutationObserver(refresh);
    for (const scr of [startScreen, pauseScreen, gameOverScreen]) {
        observer.observe(scr, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
    }
    refresh();
}

(function () {
    function suspend() {
        steerX = 0; steerY = 0;
        if (gameActive) { pauseGame(); }
    }
    window.addEventListener('blur', suspend);
    window.addEventListener('pagehide', suspend);
    document.addEventListener('visibilitychange', function () { if (document.hidden) suspend(); });
})();

if (window.frameElement?.id === "game-frame" && new URLSearchParams(location.search).get("ggTester") === "1") {
  window.parent.GGGTestCheats?.register(window, {
    heal: ["Restore core integrity", () => {
      if (!(gameActive)) throw new Error("Start a run first.");
      integrity = 100;
    }],
    emp: ["Reset EMP cooldown", () => {
      if (!(gameActive)) throw new Error("Start a run first.");
      empCooldown = 0;
    }],
  }, () => {
    if (gameActive) integrity = 100;
  });
}
